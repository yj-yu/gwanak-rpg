// 👥 접속자 탭(net-who.js) 빠른 검사. 브라우저 없이 node만: 가짜 DOM, 가짜 __net, __g로 돌린다.
// 실행: node tests/netwhonode.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const R = path.resolve(__dirname, "..");
const res = []; const ok = (n, c, i = "") => res.push([c ? "PASS" : "FAIL", n, i]);

// ── 가짜 DOM: querySelector는 선택자마다 같은 요소를 돌려준다(onclick을 눌러 볼 수 있게) ──
const made = [];
function el(tag) {
  const q = new Map();
  const e = { tagName: (tag || "div").toUpperCase(), style: {}, dataset: {}, hidden: false, isConnected: true, innerHTML: "", title: "", value: "",
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, on) { if (on === undefined ? !this._s.has(c) : on) this._s.add(c); else this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    setAttribute(k, v) { this["@" + k] = v; }, appendChild(c) { return c; }, prepend() {}, insertBefore(c) { return c; }, addEventListener() {}, remove() {},
    querySelector(s) { if (!q.has(s)) q.set(s, el()); return q.get(s); }, querySelectorAll() { return []; }, closest() { return null; }, contains() { return false; }, focus() {},
    getBoundingClientRect() { return { width: 0, height: 0, left: 0, top: 0 }; }, getClientRects() { return []; }, getContext() { return null; } };
  made.push(e); return e;
}
const body = el("body");
const document = { body, head: el("head"), createElement: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], activeElement: null };
const toasts = [], sent = [], handled = [], listeners = {};
let players = [];
const N = {
  status: () => "online", me: () => ({ id: "c-me", name: "나" }), channel: () => 3, channels: () => [{ ch: 3, n: 4, cap: 40 }, { ch: 5, n: 2, cap: 40 }],
  players: () => players, on(k, f) { (listeners[k] = listeners[k] || []).push(f); }, _send(o) { sent.push(o); return true; }, _handle(m) { handled.push(m); },
  blocked: id => id === "c-bad", emote() {}, switchChannel() {}, block() {}, report() {}, saveNow() {}, openLobby() {}, bossXZ: () => null,
};
const G = { P: { x: 0, z: 0 }, B: [{ c: [100, 0], dong: "301", label: "301동 제1공학관" }, { c: [-400, 0], label: "중앙도서관" }], D: { a: [{ n: "버들골", p: [[500, 500], [600, 500], [600, 600], [500, 600]] }] },
  toast: t => toasts.push(t), cardOpen() {}, act() {}, closeCard() {} };
const ctx = { console, Math, Date, JSON, Map, Set, Array, Object, String, Number, Promise, setTimeout: (f) => 0, clearTimeout() {}, setInterval() { return 0; },
  document, localStorage: { _d: {}, getItem(k) { return this._d[k] || null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } },
  matchMedia: () => ({ matches: false }), addEventListener() {}, getComputedStyle: () => ({ display: "block" }), devicePixelRatio: 1 };
// Browser default-off contract: no storage reads/writes, timers, subscriptions or DOM.
for (const search of ["", "?mode=multi", "?who=0", "?who=10", "?other=1"]) {
  const touches=[];
  const trap=()=>{touches.push("side effect");throw Error("disabled NetWho touched a dependency");};
  const off={location:{search},setTimeout:trap,setInterval:trap};
  for (const key of ["__net","__g","localStorage","document"]) Object.defineProperty(off,key,{get:trap});
  off.window=off;
  vm.createContext(off);
  vm.runInContext(fs.readFileSync(R + "/net-who.js", "utf8"),off);
  const api=off.NetWho;
  ok("default-off API "+search,api.off===true && api.party()===null && api.partyNear(0,0,40)===0 && api.partyMul(0,0)===1 && !api.isFriend("c-a") && Object.keys(api.friends()).length===0 && api.placeOf(0,0)==="");
  api.open();api.toggle();api.close();
  ok("default-off has no side effects "+search,touches.length===0);
}
ctx.location={search:"?mode=multi&who=1"};
ctx.window = ctx; ctx.__net = N; ctx.__g = G;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(R + "/net-who.js", "utf8"), ctx, { filename: "net-who.js" });
const W = ctx.NetWho;
ok("NetWho 준비 (explicit opt-in)", !!W && W.off!==true && typeof W.open === "function");
const msg = m => (listeners.msg || []).forEach(f => f(m));

// 위치를 말로
ok("동 근처", W.placeOf(110, 20) === "301동 근처", W.placeOf(110, 20));
ok("이름 있는 곳 근처", W.placeOf(550, 550) === "버들골 근처", W.placeOf(550, 550));
ok("건물 안", W.placeOf(0, 0, "중앙도서관") === "중앙도서관 안");
ok("좌표 없음은 비공개", W.placeOf(null, null) === "위치 비공개");
ok("멀면 캠퍼스 바깥쪽", W.placeOf(5000, 5000) === "캠퍼스 바깥쪽");

// 목록, 정렬, roster(먼 사람), GPS 숨김
players = [
  { id: "c-a", name: "가", label: "가", online: true, sameCh: true, ch: 3, x: 50, z: 0, lv: 3, role: "student", age: 500 },
  { id: "c-b", name: "나비", label: "나비", online: true, sameCh: true, ch: 3, x: 20, z: 0, lv: 9, role: "grad", age: 100 },
  { id: "c-far", name: "멀리", label: "멀리", online: true, sameCh: true, ch: 3, x: 0, z: 0, lv: 1, role: "cat" },
  { id: "c-gps", name: "현장", label: "현장", online: true, sameCh: true, ch: 3, x: 5, z: 5, lv: 1, role: "hiker" },
  { id: "c-other", name: "딴채널", label: "딴채널", online: true, sameCh: false, ch: 5, x: 0, z: 0, lv: 1 },
  { id: "c-off", name: "부재", label: "부재", online: false, sameCh: true, ch: 0, x: 0, z: 0 },
];
msg({ t: "welcome", pal: 1, you: { id: "c-me" } });
ok("welcome pal:1", W._state().palOk === true);
msg({ t: "roster", ch: 3, a: [["c-far", 900, 0, null, "battle", 0], ["c-gps", null, null, null, "", 1], ["c-a", 300, 300, null, "gig", 0]] });
let pp = W._people();
const far = pp.list.find(p => p.id === "c-far"), gps = pp.list.find(p => p.id === "c-gps"), a = pp.list.find(p => p.id === "c-a");
ok("접속자만, 같은 채널만", pp.list.length === 4 && !pp.list.some(p => p.id === "c-off" || p.id === "c-other"));
ok("먼 사람은 roster 위치", far.x === 900 && Math.round(far.d) === 900 && far.act === "battle");
ok("가까운 사람은 실시간 자리", a.x === 50 && a.act === "gig");
ok("GPS 사람은 위치 없음", gps.hidden && gps.x == null && gps.d == null);
let rows = W._sortRows(pp.list, "near"); ok("가까운 순", rows[0].id === "c-b" && rows[rows.length - 1].id === "c-gps", rows.map(r => r.id).join());
rows = W._sortRows(pp.list, "lv"); ok("레벨 순", rows[0].id === "c-b");
W._setFriend("c-far", "멀리", true); pp = W._people(); rows = W._sortRows(pp.list, "near");
ok("친구는 맨 위", rows[0].id === "c-far" && rows[0].friend);
ok("다른 채널 친구는 따로", (W._setFriend("c-other", "딴채널", true), W._people().far.length === 1));

// 패널 그리기: 위치 없는 사람에게는 길 안내, 따라가기 버튼이 없다
W.open(); const bd = W._box.querySelector(".bd");
ok("패널 열림, 이름과 동 근처", /나비/.test(bd.innerHTML) && /근처/.test(bd.innerHTML) && /몬스터와 겨루는 중/.test(bd.innerHTML));
ok("채널 이동 버튼", /data-ch="5"/.test(bd.innerHTML));
W._select("c-gps"); ok("GPS 사람: 길 안내 없음", !/data-a="nav"/.test(bd.innerHTML) && /data-a="wave"/.test(bd.innerHTML) && /현장 모드라 위치 비공개/.test(bd.innerHTML));
W._select("c-a"); ok("보통 사람: 길 안내, 따라가기, 파티 초대", /data-a="nav"/.test(bd.innerHTML) && /data-a="follow"/.test(bd.innerHTML) && /data-a="pinv"/.test(bd.innerHTML));

// 같이 놀자 초대 → 받은 쪽 카드 → 수락하면 acc
sent.length = 0; W._act("inv", "c-a"); ok("초대 보냄", sent.some(o => o.t === "pal" && o.k === "inv" && o.to === "c-a" && o.where));
msg({ t: "pal", k: "inv", by: "가", byId: "c-a", where: "버들골" });
const inv = made.find(e => e.id === "who-inv"); ok("초대 카드", inv && /가님이 버들골에서 같이 놀자고 해요/.test(inv.innerHTML));
sent.length = 0; inv.querySelector("[data-k=yes]").onclick(); ok("수락하면 acc", sent.some(o => o.k === "acc" && o.to === "c-a"));
msg({ t: "pal", k: "inv", by: "나쁜", byId: "c-bad" }); ok("차단한 사람 초대는 무시", !/나쁜/.test(inv.innerHTML));

// 파티: 초대받아 들어가기 → pset, 파티 채팅, 보너스, 나가기
msg({ t: "pal", k: "pinv", by: "가", byId: "c-a", p: ["c-a", "c-b"] });
sent.length = 0; inv.querySelector("[data-k=yes]").onclick();
const ps = sent.find(o => o.k === "pset"); ok("파티 들어가기 pset", ps && ps.p.length === 3 && ps.to.length === 2 && !ps.to.includes("c-me"), JSON.stringify(ps));
ok("파티 상태", W.party() && W.party().m.length === 3);
ok("보스 보너스: 파티원 곁", W.partyMul(30, 0) === 1.1 && W.partyMul(3000, 0) === 1);
msg({ t: "pal", k: "pchat", by: "나비", byId: "c-b", m: "여기로 와" }); ok("파티 채팅은 채팅 창에도", handled.some(m => m.t === "chat" && /\[파티\] 여기로 와/.test(m.m)));
msg({ t: "pal", k: "pchat", by: "멀리", byId: "c-far", m: "끼어들기" }); ok("파티 밖 사람 채팅 무시", !handled.some(m => /끼어들기/.test(m.m)));
msg({ t: "leave", char: { id: "c-b", name: "나비" } }); ok("나간 파티원 빠짐", W.party().m.length === 2);
sent.length = 0; W._act("pleave"); ok("파티 나가기", !W.party() && sent.some(o => o.k === "pleave"));

// 친구 접속 알림, 현장 모드 상태 알리기
toasts.length = 0; msg({ t: "join", char: { id: "c-far", name: "멀리", ch: 3 } }); ok("친구 접속 알림", toasts.some(t => /친구 멀리님이 접속/.test(t)));
sent.length = 0; ctx.FieldLink = { gps: { on: true } }; W._sendSt(); ok("현장 모드면 g:1 바로", sent.some(o => o.k === "st" && o.g === 1));

const txt = fs.readFileSync(R + "/net-who.js", "utf8"); ok("가운뎃점 없음", txt.indexOf("·") < 0);
for (const r of res) console.log(r[0], r[1], r[2] || "");
const bad = res.filter(r => r[0] === "FAIL").length; console.log(`netwho: ${res.length - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
