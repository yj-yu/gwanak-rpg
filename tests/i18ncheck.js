// 영어판 누락 검사 (Node만, 브라우저 없음): node tests/i18ncheck.js [--list] [--all] [--json out.json] [--file wild.js]
// 게임 코드(*.js, index.html)와 데이터(legends/*.json, campus-life.json, field-lore.json, campus.json 건물 이름)에서
// 사람 눈에 보일 한글 문구를 뽑아, 실제 i18n.js 번역기(사전 i18n-en.js + i18n-en-2.js + 코드의 I18N.L 짝 + 데이터의 en 필드)에
// 넣어 보고 한글이 남는 것을 센다.
//   - 기준선 tests/i18n-baseline.json 에 없는 새 누락이 있으면 실패(종료 코드 1)하고 목록을 보여 준다.
//   - --list: 기준선에 있는 것까지 전부 보여 준다. --update-baseline: 지금 누락을 기준선으로 저장(줄이기만, 늘리지 말 것).
//   - 화면에 안 나오는 한글(로그, 내부 키, 정규식)은 IGNORE 규칙이나 문구 앞뒤 주석 /*i18n-skip*/ 로 뺀다.
// 고치는 법: 코드는 I18N.L("한국어","English"), 데이터는 항목에 en:{필드:"English"}, 묶음은 i18n-en-2.js 의 I18N.add({...}).
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const flag = n => args.includes("--" + n);
const opt = n => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : null; };
const HANGUL = /[가-힣]/;
const BASE = path.join(__dirname, "i18n-baseline.json");

/* ───────── 1. 번역기: i18n.js 를 가짜 브라우저에서 영어판으로 돌린다 ───────── */
function makeTranslator(extraPairs) {
  const store = {};
  const ctx = {
    console, URL, URLSearchParams, Map, Set,
    location: { search: "?lang=en", href: "http://x/?lang=en", replace() {} },
    localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
    document: { readyState: "complete", documentElement: { lang: "" }, write() {}, getElementById: () => ({}), addEventListener() {},
      createTreeWalker: () => ({ nextNode: () => null }), body: { appendChild() {} } },
    MutationObserver: function () { this.observe = () => {}; },
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 },
  };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  const run = f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f });
  run("i18n.js");
  for (const f of dictFiles()) run(f);
  ctx.I18N.add(extraPairs);
  return { t: s => ctx.I18N.t(s), I18N: ctx.I18N };
}
function dictFiles() { return fs.readdirSync(ROOT).filter(f => /^i18n-en(-\d+)?\.js$/.test(f)).sort((a, b) => (a === "i18n-en.js" ? -1 : b === "i18n-en.js" ? 1 : a.localeCompare(b, "en", { numeric: true }))); }

/* ───────── 2. 자바스크립트에서 글자 뽑기 (주석, 정규식 제외, 의존성 없는 간단한 토크나이저) ───────── */
// 결과: {s, line, ctx} . 템플릿 `${}` 자리는 "7"로 채운다({#}과 {s} 양쪽 틀에 다 맞는다).
function scanJS(src, file, out, pairsOut) {
  let i = 0, line = 1; const n = src.length;
  let lastSig = ""; // 마지막 의미 있는 토큰(정규식/나눗셈 구분용)
  const toks = []; // 최근 토큰 몇 개 (I18N.L 짝, console 판단)
  const push = t => { toks.push(t); if (toks.length > 12) toks.shift(); };
  const regexOK = () => !lastSig || /^[(,=:[!&|?{};+\-*%<>~^]$|^(return|typeof|case|do|else|in|of|new|delete|void|throw|yield|await|=>)$/.test(lastSig);
  function readStr(q) { // i 는 따옴표 다음
    let s = ""; while (i < n) { const c = src[i];
      if (c === "\\") { const d = src[i + 1]; i += 2;
        if (d === "n") s += "\n"; else if (d === "t") s += "\t"; else if (d === "u") { if (src[i] === "{") { const e = src.indexOf("}", i); s += String.fromCodePoint(parseInt(src.slice(i + 1, e), 16)); i = e + 1; } else { s += String.fromCharCode(parseInt(src.substr(i, 4), 16)); i += 4; } }
        else if (d === "x") { s += String.fromCharCode(parseInt(src.substr(i, 2), 16)); i += 2; }
        else if (d === "\n") line++; else s += d; continue; }
      if (c === q) { i++; return s; } if (c === "\n") { line++; if (q !== "`") { return s; } } s += c; i++; }
    return s; }
  function readTemplate(depth) { // i 는 ` 다음. 돌려주는 값: 식 자리를 "7"로 채운 글자
    let s = "";
    while (i < n) { const c = src[i];
      if (c === "\\") { const d = src[i + 1]; i += 2; if (d === "n") s += "\n"; else if (d === "u" || d === "x") { s += "?"; } else if (d === "\n") line++; else s += d; continue; }
      if (c === "`") { i++; return s; }
      if (c === "$" && src[i + 1] === "{") { i += 2; s += "\u0001"; scanCode(depth + 1, "}"); continue; }
      if (c === "\n") line++; s += c; i++; }
    return s; }
  function emit(s, l) {
    // I18N.L("ko","en") 짝: 토큰 L ( "ko" , 지금 (영어 쪽에는 한글이 없으므로 한글 검사보다 먼저 본다)
    const tk = toks.slice(-4);
    if (tk.length === 4 && tk[0].v === "L" && tk[1].v === "(" && tk[2].t === "str" && tk[3].v === ",") { pairsOut[tk[2].s] = s; return; }
    if (!HANGUL.test(s)) return;
    const t2 = toks.slice(-2).map(t => t.v).join(" ");
    const isConsole = t2 === "Error (" || toks.some((t, j) => t.v === "console" || (t.v === "warn" || t.v === "error") && toks[j - 1] && toks[j - 1].v === ".");
    out.push({ s, line: l, file, console: isConsole });
  }
  // ── "글자" + 식 + "글자" 이어 붙이기를 하나로 본다 (앞을 보기만 하고 i 는 안 움직인다)
  const consumed = new Set();
  function laStr(j) { const q = src[j]; let s = ""; j++; while (j < n) { const c = src[j]; if (c === "\\") { const d = src[j + 1]; s += d === "n" ? "\n" : d === "u" || d === "x" ? "?" : d; j += 2; continue; } if (c === q || c === "\n") return [s, j + 1]; s += c; j++; } return [s, j]; }
  function laTpl(j) { let s = ""; j++; while (j < n) { const c = src[j]; if (c === "\\") { s += src[j + 1] === "n" ? "\n" : src[j + 1]; j += 2; continue; } if (c === "`") return [s, j + 1]; if (c === "$" && src[j + 1] === "{") { s += "\u0001"; j = skipBal(j + 1); continue; } s += c; j++; } return [s, j]; }
  function skipBal(j) { // src[j] 는 여는 괄호. 닫는 괄호 다음 위치
    let d = 0; while (j < n) { const c = src[j];
      if (c === "'" || c === '"') { j = laStr(j)[1]; continue; } if (c === "`") { j = laTpl(j)[1]; continue; }
      if (c === "(" || c === "[" || c === "{") d++; else if (c === ")" || c === "]" || c === "}") { d--; if (d === 0) return j + 1; }
      j++; } return j; }
  function ws(j) { while (j < n && /\s/.test(src[j])) j++; return j; }
  function chainFrom(j, first) { // j: 첫 글자 다음
    let text = first, k = ws(j), parts = 0;
    while (src[k] === "+" && src[k + 1] !== "+" && src[k + 1] !== "=") {
      k = ws(k + 1); const c = src[k];
      if (c === "'" || c === '"') { const [t, e] = laStr(k); consumed.add(k); text += t; k = ws(e); parts++; continue; }
      if (c === "`") { const [t, e] = laTpl(k); consumed.add(k); text += t; k = ws(e); parts++; continue; }
      // 식 하나: 이름, 숫자, .a, [..], (..) 이어진 것
      let m = k; let ok = false;
      while (m < n) { const d = src[m];
        if (/[\w$.À-￿]/.test(d)) { m++; ok = true; continue; }
        if (d === "(" || d === "[") { m = skipBal(m); ok = true; continue; }
        if (d === "!" || d === "-" ) { m++; continue; }
        break; }
      if (!ok) break; text += "\u0001"; k = ws(m); parts++;
    }
    return parts ? text : null;
  }
  function scanCode(depth, until) {
    let br = 0;
    while (i < n) {
      const c = src[i];
      if (c === "\n") { line++; i++; continue; }
      if (c === " " || c === "\t" || c === "\r") { i++; continue; }
      if (c === "/" && src[i + 1] === "/") { const e = src.indexOf("\n", i); i = e < 0 ? n : e; continue; }
      if (c === "/" && src[i + 1] === "*") { const e = src.indexOf("*/", i + 2); const body = src.slice(i, e < 0 ? n : e); line += (body.match(/\n/g) || []).length; i = e < 0 ? n : e + 2; continue; }
      if (c === "'" || c === '"' || c === "`") { const l = line, at = i, prevPlus = lastSig === "+"; i++; const s = c === "`" ? readTemplate(depth) : readStr(c);
        if (!consumed.has(at)) { const ch = chainFrom(i, s); emit((prevPlus ? "\u0001" : "") + (ch || s), l); }
        push({ t: "str", s, v: "\u0000str" }); lastSig = "str"; continue; }
      if (c === "/" ) { if (regexOK()) { // 정규식 건너뛰기
          i++; let cls = false; while (i < n) { const d = src[i]; if (d === "\\") { i += 2; continue; } if (d === "\n") break; if (d === "[") cls = true; else if (d === "]") cls = false; else if (d === "/" && !cls) { i++; break; } i++; }
          while (i < n && /[a-z]/i.test(src[i])) i++; lastSig = "re"; push({ t: "re", v: "re" }); continue; }
        i++; lastSig = "/"; push({ t: "p", v: "/" }); continue; }
      if (/[A-Za-z_$À-￿]/.test(c)) { let j = i + 1; while (j < n && /[\w$À-￿]/.test(src[j])) j++; const w = src.slice(i, j); i = j; lastSig = w; push({ t: "id", v: w }); continue; }
      if (/[0-9]/.test(c)) { let j = i + 1; while (j < n && /[\w.]/.test(src[j])) j++; i = j; lastSig = "num"; push({ t: "num", v: "num" }); continue; }
      if (until && c === "{") br++;
      if (until && c === "}") { if (br === 0) { i++; return; } br--; }
      if (c === "=" && src[i + 1] === ">") { i += 2; lastSig = "=>"; push({ t: "p", v: "=>" }); continue; }
      if ((c === ")" || c === "]")) { i++; lastSig = ")"; push({ t: "p", v: c }); continue; }
      i++; lastSig = c; push({ t: "p", v: c });
    }
  }
  scanCode(0, null);
}

/* ───────── 3. 데이터 ───────── */
// 데이터에서 화면에 안 나오는 필드(장소 지정, 조건, id 등)는 빼고 본다
const DATA_SKIP_KEYS = new Set(["id", "place", "places", "at", "where_id", "cond", "need", "bld", "b", "zone", "k", "key", "icon", "_pack", "note", "about_dev", "dev", "src", "img", "sprite", "model", "tag", "tags", "aka"]);
function scanData(v, file, out, keyPath) {
  if (typeof v === "string") { if (HANGUL.test(v)) out.push({ s: v, line: keyPath, file }); return; }
  if (Array.isArray(v)) { v.forEach((x, j) => scanData(x, file, out, keyPath + "[" + j + "]")); return; }
  if (v && typeof v === "object") for (const k of Object.keys(v)) { if (k === "en" || DATA_SKIP_KEYS.has(k)) continue; scanData(v[k], file, out, keyPath ? keyPath + "." + k : k); }
}

/* ───────── 4. 화면 조각으로 나누기 (i18n.js 가 DOM 글자 마디별로 번역하는 것과 맞춘다) ───────── */
function decode(s) { return s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&middot;/g, "·"); }
function pieces(s) {
  const res = [];
  // 태그 속성(title, aria-label, placeholder, alt)
  for (const m of s.matchAll(/(?:title|aria-label|placeholder|alt)=\\?["']([^"'<>]*)\\?["']/g)) if (HANGUL.test(m[1])) res.push(decode(m[1]).trim());
  for (let part of s.replace(/<[^>]*>/g, "\u0002").split("\u0002")) {
    part = decode(part);
    if (!HANGUL.test(part)) continue;
    res.push(part.trim());
  }
  return res;
}

/* ───────── 화면에 안 나오는 한글 ───────── */
const SKIP_FILES = new Set(["three.min.js", "gltf-loader.js", "i18n.js", "cheat.js", "landmarkshots.js", "perf.js"]);
const IGNORE = [
  /^[가-힣]$/,                         // 글자 한 개짜리(초성 표, 성씨 표 등)
  /^[가-힣ㄱ-ㅎㅏ-ㅣ]{0,1}[,|\s]*$/,
  /^[ㄱ-ㅎㅏ-ㅣ\s,]+$/,                // 자모 표
  /^\(?[가-힣]{1,2}\)?\/\(?[가-힣]{1,2}\)?$/, // 조사 짝 "이/가"
  /^김이박최정강조윤장임한오서신권황안송류홍/, // 성씨 표
];
// 셰이더, CSS 글자 안의 한글 주석은 화면에 안 나온다
function codeish(s) { return s.length > 120 && (s.match(/[;{}]/g) || []).length > 8; }
const IGNORE_TEXT = [/NPC 대사 엔진/];
// 영어판에도 일부러 한글을 그대로 두는 표현(1981년 면접 실화의 원래 답, legends/p30). 번역 결과에서 이 부분은 빼고 본다
const KEEP_KO = [/Kwanak mountain 노루 jumping/g, /노루 jumping/g, /teacher of 법대/g, /노루 is 노루/g];
function ignored(e) {
  if (e.console) return true;
  if (codeish(e.s)) { e.s = e.s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, ""); if (!HANGUL.test(e.s)) return true; }
  const s = e.s.trim();
  if (IGNORE_TEXT.some(r => r.test(s))) return true;
  if (IGNORE.some(r => r.test(s))) return true;
  return false;
}

/* ───────── 실행 ───────── */
const items = [], codePairs = {};
const onlyFile = opt("file");
for (const f of fs.readdirSync(ROOT).sort()) {
  if (!f.endsWith(".js") || SKIP_FILES.has(f) || /^i18n-en/.test(f)) continue;
  const src = fs.readFileSync(path.join(ROOT, f), "utf8");
  // /*i18n-skip*/ 가 붙은 줄은 건너뛴다
  scanJS(src.replace(/^.*\/\*i18n-skip\*\/.*$/mg, ""), f, items, codePairs);
}
{ // index.html: 안쪽 스크립트 + 본문 글자
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  for (const m of html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)) scanJS(m[1].replace(/^.*\/\*i18n-skip\*\/.*$/mg, ""), "index.html", items, codePairs);
  const rest = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<!--[\s\S]*?-->/g, "");
  items.push({ s: rest, line: 0, file: "index.html(html)" });
}
const dataPairs = {};
const tr0 = makeTranslator({});
const dataFiles = [...fs.readdirSync(path.join(ROOT, "legends")).filter(f => f.endsWith(".json") && f !== "index.json").map(f => "legends/" + f), "campus-life.json", "field-lore.json", "academia.json", "jobquests.json", "special-npcs.json"];
for (const f of dataFiles) {
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
  Object.assign(dataPairs, tr0.I18N.pairsOf(j));
  scanData(j, f, items, "");
}
{ // 건물 이름: 지도 라벨, 이름표
  const c = JSON.parse(fs.readFileSync(path.join(ROOT, "campus.json"), "utf8"));
  (c.b || []).forEach((b, j) => { if (b.n && HANGUL.test(b.n)) items.push({ s: b.n, line: "b[" + j + "].n", file: "campus.json" }); });
  (c.a || []).forEach((b, j) => { if (b.n && HANGUL.test(b.n)) items.push({ s: b.n, line: "a[" + j + "].n", file: "campus.json" }); });
}
const T = makeTranslator(Object.assign({}, dataPairs, codePairs));

const miss = new Map(); let checked = 0;
for (const e of items) {
  if (onlyFile && e.file !== onlyFile) continue;
  if (ignored(e)) continue;
  for (const p of pieces(e.s)) {
    if (!p || !HANGUL.test(p)) continue;
    if (IGNORE.some(r => r.test(p))) continue;
    checked++;
    // {o는} {o가} {club} 같은 이름 자리(npc-mind.js 인연 대사)는 실행 때 이름으로 바뀐다(영어판은 조사 없이) → 자리로 본다
    const r = T.t(p.replace(/\{(?!s\})[A-Za-z_]\w*[가-힣]{0,2}\}/g, "7").replace(/\u0001/g, "7"));
    if (HANGUL.test(KEEP_KO.reduce((a, k) => a.replace(k, ""), r))) { const k = p.replace(/\u0001/g, "{s}"); if (!miss.has(k)) miss.set(k, { s: k, at: [], left: r }); const m = miss.get(k); if (m.at.length < 3) m.at.push(e.file + ":" + e.line); }
  }
}
// "{s}쪽", "{s}의 길" 처럼 한글이 두 글자 이하인 조각 틀은 사전에 넣으면 다른 문장을 망가뜨리기 쉬워서 실패로 치지 않는다(경고만)
const weakFrag = k => k.includes("{s}") && (k.replace(/\{s\}/g, "").match(/[가-힣]/g) || []).length <= 2;
const weak = [...miss.values()].filter(m => weakFrag(m.s));
const list = [...miss.values()].filter(m => !weakFrag(m.s));
let base = {}; try { base = JSON.parse(fs.readFileSync(BASE, "utf8")); } catch (_) {}
const baseSet = new Set(base.keys || []);
const fresh = list.filter(m => !baseSet.has(m.s));
if (flag("update-baseline")) { fs.writeFileSync(BASE, JSON.stringify({ note: "영어판 누락 기준선: 아직 번역 못 한 옛 문구. 줄이기만 하고 새 문구를 여기 넣지 말 것 (node tests/i18ncheck.js --update-baseline)", keys: list.map(m => m.s).sort() }, null, 0).replace(/","/g, '",\n"')); console.log("기준선 저장:", list.length); }
if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify(list, null, 1));
const byFile = {}; for (const m of list) { const f = m.at[0].split(":")[0]; byFile[f] = (byFile[f] || 0) + 1; }
const show = flag("list") || flag("all") ? list : fresh;
for (const m of show.slice(0, flag("all") ? 1e9 : 300)) console.log(m.at[0].padEnd(28), JSON.stringify(m.s.length > 140 ? m.s.slice(0, 140) + "…" : m.s));
console.log(`\n검사한 조각 ${checked}, 영어 없는 문구 ${list.length} (기준선 ${baseSet.size}, 새로 생긴 것 ${fresh.length}), 짧은 조각 틀(경고만) ${weak.length}`);
console.log("파일별:", Object.entries(byFile).sort((a, b) => b[1] - a[1]).slice(0, 25).map(x => x.join(" ")).join(", "));
if (fresh.length && !flag("update-baseline")) { console.log("\n실패: 영어가 없는 새 문구가 있습니다. I18N.L(\"한국어\",\"English\"), 데이터는 en:{...}, 묶음은 i18n-en-2.js 에 넣으세요."); process.exit(1); }
