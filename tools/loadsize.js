#!/usr/bin/env node
// 첫 화면 내려받기 크기 재기와 예산 검사 (tools/loadsize.js)
// 사용:
//   node tools/loadsize.js                 한국어, 영어 첫 화면 목록(원본, gzip), 합계, 큰 파일 20개, 예산 검사
//   node tools/loadsize.js --probe /tmp/loadout/loadprobe.json [--at ready|boot]   headless 부팅의 실제 요청 목록으로 재기(tests/loadprobe.js 결과)
//     ready = 게임이 뜰 때(window.__g)까지, boot = 그 뒤 8초까지
//   node tools/loadsize.js --update-budget  지금 값보다 10% 위로 예산(tools/loadbudget.json)을 다시 잡는다(줄였을 때만 쓴다)
//   node tools/loadsize.js --all           모든 파일 목록 출력(기본은 큰 것 20개)
// 예산을 넘으면 exit 1. 한국어 첫 화면에 i18n-en*.js 가 끼어도 exit 1.
// 목록 만드는 법: index.html의 <script src>, <link href>(css, json, manifest), 안쪽 jf("..")/fetch("..") + 아래 BOOT_DATA(모듈이 부팅 때 바로 받는 파일).
// IDLE은 첫 화면 뒤 쉬는 틈(requestIdleCallback)에 받는 것, LAZY는 그 기능을 쓸 때만 받는 것(첫 화면 합계에 안 넣고 참고로 보여 준다).
// 새 모듈이 부팅 때 큰 파일을 fetch하면 BOOT_DATA에 적고, 가능하면 IDLE이나 LAZY로 미룬다(project/memory/gwanak-loadsize.md).
"use strict";
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const ROOT = path.resolve(__dirname, "..");
const BUDGET_FILE = path.join(__dirname, "loadbudget.json");
const args = process.argv.slice(2), flag = n => args.includes("--" + n), opt = n => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : null; };

// 모듈이 부팅 때 바로 받는 데이터(텍스처, 모델은 장면 따라 달라서 --probe로 본다)
const BOOT_DATA = ["photos/photos.json", "models/manifest.json",
  "terrain/gwanak-mountain-v3.bin.gz", "terrain/campus-landcover.png", "terrain/campus-sentinel.jpg"];
// 첫 화면 뒤 쉬는 틈에 받는 것(+ index.html의 idle-mods.js data-idle 모듈)
const IDLE = ["legends/index.json", "legends/*.json", "academia.json", "jobquests.json", "special-npcs.json", "campus-life.json"];
// 쓸 때만 받는 것
const LAZY = ["room-library.js","room-heritage.js","room-mediahall.js","room-kwanjeong.js","kwanjeong-vista.js","room-admin.js","room-museum.js","room-pungsan.js","room-moa.js","room-dure.js","room-gym.js","room-jahayeon.js","room-slab.js","room-observatory.js","room-lookout.js","room-studio.js","room-pool.js","room-design.js","room-agorium.js","room-broadcast.js","room-tank.js","room-pharmacy.js","room-physics.js","room-pottery.js","room-bloom.js","room-commons.js","room-culture.js","room-law.js","room-haedong.js","room-music.js","room-kyujanggak.js","room-studygarden.js","room-cafeteria.js","room-lecture.js","room-atrium.js","tex/facades/facades.json", "lectures.json", "lecture-links.json", "suggest-hall.json", "field-map.json", "field-lore.json", "boss-fx.js", "boss-skills.js", "gltf-loader.js", "details.js", "fun.js", "student-hall.js", "fleet-police-model.js", "fleet-intercept.js", "net-rides.js", "shared-parking.json"];

const read = f => { try { return fs.readFileSync(path.join(ROOT, f)); } catch (_) { return null; } };
const TEXT = /\.(js|json|css|html|svg|webmanifest|txt)$/i;
const sizeCache = new Map();
function sizes(f) {
  if (sizeCache.has(f)) return sizeCache.get(f);
  const b = read(f); let r = null;
  if (b) r = { raw: b.length, gz: TEXT.test(f) ? zlib.gzipSync(b, { level: 6 }).length : b.length };
  sizeCache.set(f, r); return r;
}
const clean = u => decodeURIComponent(u.split("#")[0].split("?")[0].replace(/^\.?\//, ""));
const local = u => u && !/^(https?:|\/\/|data:|blob:)/.test(u);
function expand(list) {
  const out = [];
  for (const p of list) {
    if (!p.includes("*")) { out.push(p); continue; }
    const dir = path.dirname(p), re = new RegExp("^" + path.basename(p).replace(/[.]/g, "\\.").replace(/\*/g, ".*") + "$");
    try { for (const f of fs.readdirSync(path.join(ROOT, dir)).sort()) if (re.test(f)) out.push(dir + "/" + f); } catch (_) {}
  }
  return [...new Set(out)];
}

function staticBoot() {
  const html = read("index.html").toString("utf8"), files = ["index.html"];
  const res = [/<script\b[^>]*\bsrc="([^"]+)"/g, /<link\b[^>]*\brel="(?:stylesheet|preload|manifest)"[^>]*\bhref="([^"]+)"/g, /\b(?:jf|fetch)\("([^"]+\.json[^"]*)"\)/g];
  for (const re of res) { let m; while ((m = re.exec(html))) if (local(m[1])) files.push(clean(m[1])); }
  const ko = [...new Set(files.concat(BOOT_DATA))];
  // 영어 사전: i18n.js 의 FILES 목록
  const i18n = read("i18n.js").toString("utf8"), fm = /var FILES=\[([^\]]*)\]/.exec(i18n);
  const dict = fm ? fm[1].match(/"([^"]+)"/g).map(s => s.slice(1, -1)) : ["i18n-en.js", "i18n-en-2.js"];
  return { ko, en: ko.concat(dict.filter(f => !ko.includes(f))), dict };
}
function probeBoot(file) {
  const j = JSON.parse(fs.readFileSync(file, "utf8"));
  const at = opt("at") || "ready"; // ready: window.__g 가 생길 때까지(첫 화면), boot: 그 뒤 8초까지
  const pick = k => [...new Set((j[k] && (j[k][at] || j[k].boot) || []).map(clean).filter(f => f && !f.endsWith("/")))];
  return { ko: pick("ko"), en: pick("en"), dict: ["i18n-en.js", "i18n-en-2.js"] };
}

const kind = f => /^legends\//.test(f) ? "legends" : /^models\//.test(f) ? "model" : (path.extname(f).slice(1).toLowerCase() || "?");
const KB = n => (n / 1024).toFixed(n < 10240 ? 1 : 0) + "K";
const MB = n => (n / 1048576).toFixed(2) + "MB";
function summarize(list) {
  const rows = [], missing = [];
  for (const f of list) { const s = sizes(f); if (!s) { missing.push(f); continue; } rows.push(Object.assign({ f, k: kind(f) }, s)); }
  const tot = { raw: 0, gz: 0, n: rows.length }, by = {};
  for (const r of rows) { tot.raw += r.raw; tot.gz += r.gz; const b = by[r.k] = by[r.k] || { raw: 0, gz: 0, n: 0 }; b.raw += r.raw; b.gz += r.gz; b.n++; }
  const jsjson = rows.filter(r => r.k === "js" || r.k === "json").reduce((a, r) => (a.raw += r.raw, a.gz += r.gz, a), { raw: 0, gz: 0 });
  return { rows, missing, tot, by, jsjson };
}
function print(name, s) {
  console.log(`\n== ${name}: ${s.tot.n}개, 원본 ${MB(s.tot.raw)}, gzip ${MB(s.tot.gz)} (JS+JSON gzip ${MB(s.jsjson.gz)}) ==`);
  console.log("  종류별: " + Object.entries(s.by).sort((a, b) => b[1].gz - a[1].gz).map(([k, v]) => `${k} ${v.n}개 ${KB(v.raw)}/${KB(v.gz)}`).join(", "));
  const top = s.rows.slice().sort((a, b) => b.gz - a.gz).slice(0, flag("all") ? 1e9 : 20);
  console.log(`  큰 파일${flag("all") ? "" : " 20개"} (원본 / gzip):`);
  for (const r of top) console.log(`    ${KB(r.raw).padStart(7)} ${KB(r.gz).padStart(7)}  ${r.f}`);
  if (s.missing.length) console.log("  없는 파일(404): " + s.missing.join(", "));
}

const B = opt("probe") ? probeBoot(opt("probe")) : staticBoot();
const ko = summarize(B.ko), en = summarize(B.en);
console.log(opt("probe") ? "실제 요청 목록(" + opt("probe") + ")" : "정적 목록(index.html + BOOT_DATA). 텍스처, 모델까지 보려면 --probe");
print("한국어 첫 화면", ko);
print("English 첫 화면", en);
const dictS = summarize(B.dict.filter(f => read(f)));
console.log(`\n영어 사전(English를 고른 사람만): ${B.dict.join(", ")} 원본 ${MB(dictS.tot.raw)}, gzip ${MB(dictS.tot.gz)}`);
const idleMods = ((/\bdata-idle="([^"]+)"/.exec(read("index.html").toString("utf8")) || [])[1] || "").split(/\s+/).filter(Boolean);
const idle = summarize(expand(IDLE.concat(idleMods)).filter(f => !B.ko.includes(f))), lazy = summarize(expand(LAZY).filter(f => !B.ko.includes(f)));
console.log(`첫 화면 뒤 쉬는 틈(IDLE): ${idle.tot.n}개 원본 ${MB(idle.tot.raw)}, gzip ${MB(idle.tot.gz)}`);
console.log(`쓸 때만(LAZY): ${lazy.tot.n}개 원본 ${MB(lazy.tot.raw)}, gzip ${MB(lazy.tot.gz)}`);

// 검사
let fail = 0;
const enInKo = B.ko.filter(f => /(^|\/)i18n-en[^/]*\.js$/.test(f));
if (enInKo.length) { console.log("\n실패: 한국어 첫 화면에 영어 사전이 있습니다: " + enInKo.join(", ")); fail = 1; }
const miss = ko.missing.concat(en.missing.filter(f => !ko.missing.includes(f)), idle.missing, lazy.missing);
if (miss.length && !opt("probe")) { console.log("\n실패: 목록의 파일이 없습니다(배포하면 404): " + [...new Set(miss)].join(", ")); fail = 1; }
if (!opt("probe")) {
  let bud = null; try { bud = JSON.parse(fs.readFileSync(BUDGET_FILE, "utf8")); } catch (_) {}
  const cur = { koJsJsonGz: ko.jsjson.gz, enDictGz: dictS.tot.gz };
  if (flag("update-budget") || !bud) {
    bud = { note: "node tools/loadsize.js 예산. 지금 값보다 10% 위. 줄인 뒤에만 --update-budget 으로 낮춘다(늘리려고 올리지 않기)", koJsJsonGz: Math.round(cur.koJsJsonGz * 1.1), enDictGz: Math.round(cur.enDictGz * 1.25), measured: cur };
    fs.writeFileSync(BUDGET_FILE, JSON.stringify(bud, null, 1) + "\n"); console.log("\n예산을 다시 잡았습니다: " + BUDGET_FILE);
  }
  const chk = (label, v, max) => { const ok = v <= max; console.log(`  ${ok ? "통과" : "실패"} ${label}: ${KB(v)} / 예산 ${KB(max)} (${(v / max * 100).toFixed(0)}%)`); if (!ok) fail = 1; };
  console.log("\n예산 검사 (gzip):");
  chk("한국어 첫 화면 JS+JSON", cur.koJsJsonGz, bud.koJsJsonGz);
  chk("영어 사전", cur.enDictGz, bud.enDictGz);
  if (fail) console.log("  줄이는 법: 부팅 때 안 쓰는 데이터는 쉬는 틈(requestIdleCallback)이나 쓸 때 fetch, 큰 모듈은 나눠서 늦게. project/memory/gwanak-loadsize.md");
}
process.exit(fail);
