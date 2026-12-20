// 직업 이야기 자료 검사 (Node만): node tests/jobquestscheck.js
// 모든 신분에 이야기(3~5걸음), 날마다 할 일(2~3), 칭호, 이전 꾸미기 기록, 기념품, 성장 방식, 롤플레이가 있는지,
// 걸음과 할 일의 자리(at)와 값(c)이 실제로 있는 키인지, 영어(en)가 같은 모양으로 있는지, 가운뎃점이 없는지 본다.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const rd = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const D = JSON.parse(rd("jobquests.json"));
const js = rd("jobquests.js"), jx = rd("jobs-ext.js");
const campus = JSON.parse(rd("campus.json"));
const errs = [];
const bad = (r, m) => errs.push(r + ": " + m);

// 신분 목록: rpg.js, rpg-jobs.js, rpg-ids.js NEWROLES, jobs-ext ROLES + fun(), president.js
const roles = new Set(["student", "grad", "prof", "staff", "hiker", "rider", "guard", "duck", "cook", "exchange", "gosi", "alum", "visitor", "resident", "pungsu", "cat", "driver", "rotc", "president"]);
for (const m of jx.matchAll(/^ ([a-z]+):\{name:L\(/gm)) roles.add(m[1]);
for (const m of jx.matchAll(/^fun\("([a-z]+)"/gm)) roles.add(m[1]);
// 자리 키
const keys = new Set((js.match(/const KEYS=\[([^\]]*)\]/)[1].match(/"([a-z]+)"/g) || []).map(s => s.slice(1, -1)));
for (const k of (js.match(/const EX=\{([\s\S]*?)\n\};?/) || ["", ""])[1].matchAll(/^ ([a-z]+):/gm)) keys.add(k[1]);
const dongs = new Set(campus.b.filter(b => b.d).map(b => String(b.d)));
// 값 키
const cv = new Set(["study", "paper", "prop", "met", "gig", "lect", "desk", "fix", "guide", "climb", "walk", "serve", "board", "still",
  "pt", "mil", "lead", "dawn", "sweep", "tea", "calm", "listen", "counsel", "club", "kind", "feed", "check", "shelve", "seat", "help", "arch", "stash", "refuse", "videos", "subs", "consent"]);
for (const m of jx.matchAll(/R_\("[a-z]+","[a-z0-9]+","([a-z]+)"/g)) cv.add(m[1]);
const gv = new Set([...[...jx.matchAll(/C\.gv\("([a-z]+)"/g)].map(m => m[1]), "prTp", "prPatrol", "prGreet", "prLm"]);
const jj = new Set([...jx.matchAll(/C\.jj\("([a-z]+)"/g)].map(m => m[1]));
// The current wardrobe has no cosmetics.js catalog. Preserve the old
// story references for existing saves without treating them as wearable parts.
const legacyCos = {
  hiker: "hikeboot", monk: "fxleaf", pastor: "knitvest", rotc: "loafer", grad: "labgown",
  prof: "monocle", student: "topglass", staff: "clipboard", rider: "ledshoe", guard: "headlamp",
  driver: "earmuff", cook: "tray", exchange: "snutee", gosi: "darkcircle", alum: "album",
  visitor: "pinwheel", resident: "petmagpie", pungsu: "gat", cat: "trcat", duck: "trduck",
  butler: "overall", librarian: "bookpile", squirrel: "trleaf", creator: "dronepack", clicker: "fxbulb",
  clubpres: "janggu", gardener: "rainboot", catphoto: "heartglass", stargazer: "petowl", menuchef: "traypack",
  tourguide: "visor", tutor: "pointer", reporter: "magnifier", cheer: "sparkler", lostfound: "turtle",
  busker: "mic", yaksuman: "hikepants", president: "gradgown",
};
const keep = new Set([...js.matchAll(/^ ?(?: )?([a-z]+):\["/gm)].map(m => m[1]));
const okAt = (at) => at && (at.startsWith("b:") ? dongs.has(at.slice(2)) : keys.has(at));
const okC = c => c && (c.startsWith("gv:") ? gv.has(c.slice(3)) : c.startsWith("jj:") ? jj.has(c.slice(3)) : cv.has(c));
const WIN = new Set(["dawn", "morn", "day", "eve", "night", "late"]);

for (const r of roles) {
  const j = D.jobs[r];
  if (!j) { bad(r, "이야기 없음"); continue; }
  for (const f of ["n", "title", "end", "pitch"]) if (!j[f]) bad(r, f + " 없음");
  for (const f of ["n", "title", "end", "pitch"]) if (!j.en || !j.en[f]) bad(r, "en." + f + " 없음");
  if (legacyCos[r] !== j.cos) bad(r, "이전 꾸미기 연결이 바뀜");
  if (!new RegExp("\\b" + r + ":\\[\"").test(js)) bad(r, "기념품(KEEP) 없음");
  for (const f in (j.ev || {})) if (!j.en.ev || !j.en.ev[f]) bad(r, "en.ev." + f + " 없음");
  const st = j.steps || [];
  if (st.length < 3 || st.length > 5) bad(r, "걸음 수 " + st.length);
  let prev = 0;
  st.forEach((s, i) => {
    const w = r + "#" + i;
    if ((s.st || 0) < prev) bad(w, "단계가 줄어듦");
    prev = s.st || 0;
    if (!s.d || !s.t || !s.en || !s.en.d || !s.en.t) bad(w, "문구나 영어 없음");
    if (s.k === "cnt") { if (!okC(s.c)) bad(w, "없는 값 " + s.c); if (!(s.g > 0)) bad(w, "목표 없음"); }
    else if (!okAt(s.at)) bad(w, "없는 자리 " + s.at);
    if (s.w && !WIN.has(s.w)) bad(w, "없는 시간대 " + s.w);
    if (s.c && Array.isArray(s.c)) {
      if (!s.en.c || s.en.c.length !== s.c.length) bad(w, "선택지 영어 수가 다름");
      s.c.forEach((c, k) => { if (!c.l || !c.r || !s.en.c || !s.en.c[k] || !s.en.c[k].l || !s.en.c[k].r) bad(w, "선택지 " + k + " 문구"); if (c.f && !(j.ev || {})[c.f] && !st.some(x => x.v)) { /* 깃발은 끝맺음에 없어도 됨 */ } });
    }
    if (s.x) { if (!roles.has(s.x.r)) bad(w, "없는 교차 신분 " + s.x.r); if (!s.en.x || !s.en.x.t) bad(w, "교차 영어 없음"); }
  });
  if (!st.some(s => (s.st || 0) >= 2)) bad(r, "마지막 걸음이 2단계 이상과 이어지지 않음");
  const dl = j.daily || [];
  if (dl.length < 2 || dl.length > 3) bad(r, "할 일 수 " + dl.length);
  const ids = new Set();
  for (const d of dl) {
    if (ids.has(d.id)) bad(r, "할 일 id 겹침 " + d.id); ids.add(d.id);
    if (!d.d || !d.t || !d.en || !d.en.d || !d.en.t) bad(r + ":" + d.id, "문구나 영어 없음");
    if (d.k === "cnt") { if (!okC(d.c)) bad(r + ":" + d.id, "없는 값 " + d.c); if (!(d.g > 0)) bad(r + ":" + d.id, "목표 없음"); }
    else if (!okAt(d.at)) bad(r + ":" + d.id, "없는 자리 " + d.at);
    else if (d.g && (d.g.xp > 80 || (d.g.money || 0) > 6000)) bad(r + ":" + d.id, "보상이 큼");
  }
  if (!j.grow || !j.grow.how || !(j.grow.src || []).length || !j.en.grow) bad(r, "성장 방식 없음");
  else for (const [c, w] of j.grow.src) if (!okC(c) || !(w > 0)) bad(r, "성장 값 " + c);
  const p = j.rp;
  if (!p || !p.hi || !p.act || !p.act.e || !p.act.l || !p.act.s || !(p.npc || []).length || !p.re || !p.morn) bad(r, "롤플레이 없음");
  else if (!j.en.rp || !j.en.rp.act || !j.en.rp.act.l || (j.en.rp.npc || []).length !== p.npc.length) bad(r, "롤플레이 영어 없음");
  else if (!["wave", "bow", "dance", "sit", "clap", "vee", "doze", "heart"].includes(p.act.p)) bad(r, "없는 몸짓 " + p.act.p);
}
for (const r in legacyCos) if (D.jobs[r]?.cos !== legacyCos[r]) bad(r, "기존 직업 이야기 보상 누락");
for (const r in D.jobs) if (!roles.has(r)) bad(r, "목록에 없는 신분");
const raw = rd("jobquests.json");
if (raw.includes("·")) errs.push("가운뎃점(·)이 있음");
if (/[가-힣]/.test(JSON.stringify(Object.values(D.jobs).map(j => j.en)))) errs.push("영어 칸에 한글이 있음");
console.log("신분 " + roles.size + ", 이야기 " + Object.keys(D.jobs).length + ", 걸음 " + Object.values(D.jobs).reduce((a, j) => a + j.steps.length, 0) + ", 할 일 " + Object.values(D.jobs).reduce((a, j) => a + j.daily.length, 0));
if (errs.length) { console.log("실패 " + errs.length + "\n" + errs.join("\n")); process.exit(1); }
console.log("ok");
