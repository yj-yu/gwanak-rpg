/* 👥 접속자 탭과 같이 놀기 (net-who.js, window.NetWho) — net.js 위에 얹는다.
   - 미니맵 머리에 👥 버튼과 같은 채널 인원 배지. 누르면 데스크톱은 끌어 옮기는 패널(Panels id "who"), 휴대폰은 아래에서 올라오는 시트.
   - 같은 채널 접속자 목록: 이름, 신분 아이콘, 레벨, 칭호, '○○동 근처'(정확한 좌표는 보이지 않는다), 거리, 상태(겨루는 중, 알바 중, 쉬는 중…).
     정렬(가까운 순, 레벨, 이름), 다른 채널 인원 요약과 채널 옮기기. 혼자 하기면 '함께하기 들어가기' 안내.
   - 사람을 누르면: 지도에서 보기, 길 안내(QuestNav), 따라가기, 손 흔들기, 인사, 쪽지, 친구(⭐, 이 기기와 서버 세이브에 저장, 접속 알림),
     같이 놀자 초대(받은 사람에게 알림 카드, 수락하면 길 안내), 파티 초대, 프로필, 차단, 신고.
   - 파티(2~4명): 미니맵에 색 점, 파티 채팅(채팅 창에도 [파티]로), 파티원과 같이 몬스터 겨루기, 공동 보스를 잡으면 보상 조금 더.
   서버(server/world.js "pal"): roster(같은 채널 대략 위치 5m 단위, 4초에 한 번), st(내 상태), 그 밖은 같은 채널 상대에게 전달만. 저장소에 쓰지 않는다.
   개인정보: 위치는 같은 채널에서만, 동 이름으로만. 현장 모드(실제 GPS 연동)를 켠 사람은 서버가 위치를 빼고(g), 여기서도 길 안내, 따라가기를 막는다.
   외부 API: window.NetWho = {open(), close(), toggle(), friends(), isFriend(id), party(), partyNear(x,z,r), partyMul(x,z), placeOf(x,z), _sortRows, _state} */
(function boot(n) {
"use strict";
if (window.NetWho) return;
if (typeof location !== "undefined" && !/[?&]who=1\b/.test(location.search || "")) {
  window.NetWho = { off: true, open() {}, close() {}, toggle() {}, friends: () => ({}), isFriend: () => false, party: () => null, partyNear: () => 0, partyMul: () => 1, placeOf: () => "" };
  return;
}
if (!window.__net || !window.__g || !window.__g.P) { if ((n || 0) < 800) setTimeout(() => boot((n || 0) + 1), 300); return; }
const N = window.__net, G = window.__g, $ = id => document.getElementById(id);
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const L = (ko, en) => { try { return window.I18N && I18N.L ? I18N.L(ko, en) : ko; } catch (e) { return ko; } };
const fill = (s, ...a) => { let i = 0; return String(s).replace(/\{[s#]\}/g, () => (a[i] != null ? a[i++] : "")); };
const T = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch (e) { return d; } };
const toast = t => T(() => G.toast(t));
const send = o => T(() => N._send(o), false);
const me = () => T(() => N.me(), null);
const online = () => T(() => N.status(), "off") === "online";
const phone = () => document.body.classList.contains("phone") || matchMedia("(max-width:760px)").matches;

/* ───────── 저장: 친구(캐릭터마다), 설정 ─────────
   "gwanak.pals.v1"은 net.js가 서버 세이브 묶음에 넣는 키라서(이름에 net이 없음) 다른 기기에서도 친구 목록이 이어진다. */
const LS = "gwanak.pals.v1", LSP = "gwanak.net.party";
let S = {}; try { S = JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) {}
S.f = S.f || {}; if (S.alert == null) S.alert = 1; if (!S.sort) S.sort = "near";
const saveS = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} };
const myF = () => { const m = me(); if (!m) return {}; return S.f[m.id] || (S.f[m.id] = {}); };
const isFriend = id => !!myF()[id];
function setFriend(id, name, on) { const f = myF(); if (on) f[id] = { n: String(name || "").slice(0, 16), at: Date.now() }; else delete f[id]; saveS(); }

/* ───────── 상태 ───────── */
const roster = new Map();      // id -> {x, z, in, a, g, at}   (서버 roster)
let palOk = false, rosterAt = 0, open = false, sel = null, mode = "", tab = "who";
let party = null;              // {m:[id...], names:{id:name}}
const pchat = [];              // 파티 채팅 [{by, byId, m, at}]
const navIds = new Set();      // 길 안내 / 따라가기 중인 사람
let follow = null, selfStop = false;
try { const p = JSON.parse(localStorage.getItem(LSP) || "null"); if (p && p.at > Date.now() - 15 * 60e3 && Array.isArray(p.m)) party = { m: p.m.slice(0, 4), names: p.names || {}, me: p.me }; } catch (e) {}
const saveParty = () => { try { if (party) localStorage.setItem(LSP, JSON.stringify({ ...party, at: Date.now() })); else localStorage.removeItem(LSP); } catch (e) {} };

const ROLE_I = {
  student: "🎓", grad: "🔬", prof: "👩‍🏫", staff: "🗂️", hiker: "🥾", driver: "🚌", cat: "🐱", cook: "🍳", rider: "🛵", guard: "🛡️", duck: "🦆", president: "👑", exchange: "🌏", gosi: "📚", alum: "🏛️", visitor: "📸", resident: "🐕", pungsu: "🧭",
  monk: "📿", pastor: "🕊️", rotc: "🎖️", butler: "🥫", librarian: "🔖", squirrel: "🐿️", creator: "🎥", clicker: "⌨️", clubpres: "📣", gardener: "🌷", catphoto: "📷", stargazer: "🔭", menuchef: "👨‍🍳", tourguide: "🚩", tutor: "✏️", reporter: "📰", cheer: "📯", lostfound: "🧳", busker: "🎸", yaksuman: "🫖"
};
const ACT = {
  battle: () => L("⚔️ 몬스터와 겨루는 중", "⚔️ Battling a monster"), boss: () => L("🐉 공동 보스와 싸우는 중", "🐉 Fighting the raid boss"),
  gig: () => L("💼 알바 중", "💼 At a part-time job"), fish: () => L("🎣 낚시 중", "🎣 Fishing"), ride: () => L("🛴 타고 이동 중", "🛴 Riding"),
  rest: () => L("☕ 쉬는 중", "☕ Taking a break"), party: () => L("🎉 파티 중", "🎉 In a party"),
};

/* ───────── 위치를 말로: '○○동 근처'(정확한 좌표는 쓰지 않는다) ───────── */
function pip(x, z, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
const placeCache = new Map();
function placeOf(x, z, inside) {
  if (inside) return fill(L("{s} 안", "Inside {s}"), String(inside).slice(0, 20));
  if (x == null || z == null) return L("위치 비공개", "Location hidden");
  const k = Math.round(x / 20) + "," + Math.round(z / 20); if (placeCache.has(k)) return placeCache.get(k);
  let r = null;
  for (const a of (G.D && G.D.a) || []) if (a.n && a.p && a.p.length > 2 && /버들골|자하연|잔디|광장|운동장|숲|공원|정원/.test(a.n) && pip(x, z, a.p)) { r = fill(L("{s} 근처", "Near {s}"), a.n); break; }
  if (!r) { let best = null, bd = 140; for (const b of G.B || []) { if (!b.c || b.hidden) continue; const d = Math.hypot(b.c[0] - x, b.c[1] - z); if (d < bd) { bd = d; best = b; } }
    if (best) r = fill(L("{s} 근처", "Near {s}"), best.dong ? best.dong + /*i18n-skip*/"동" : (best.label || best.name || "")); }
  if (!r) r = L("캠퍼스 바깥쪽", "Edge of campus");
  if (placeCache.size > 400) placeCache.clear(); placeCache.set(k, r); return r;
}
const myPlace = () => placeOf(G.P.x, G.P.z, G.P.inside ? (G.P.inside.label || G.P.inside.name) : null).replace(/ 근처$| 안$/, "");

/* ───────── 사람 목록 만들기 ─────────
   위치: 가까운 사람(관심 반경 안)은 실시간 아바타 자리, 먼 사람은 서버 roster(10초 안의 것). GPS(현장 모드) 사람은 위치 없음. */
function people() {
  const L0 = T(() => N.players(), []) || [], ch = T(() => N.channel(), 0), t = Date.now(), P = G.P, out = [], far = [];
  for (const p of L0) {
    if (!p.online) continue;
    if (!p.sameCh) { if (isFriend(p.id)) far.push(p); continue; }
    const r = roster.get(p.id), fresh = r && t - r.at < 12000;
    let x = p.x, z = p.z, inside = p.inside || null, hidden = false;
    const live = p.age != null && p.age < 4000;   // 방금 위치를 받은 아바타(관심 반경 안)는 그 자리가 가장 정확하다
    if (fresh) { if (r.g) hidden = true; else if (!live && r.x != null) { x = r.x; z = r.z; inside = r.in; } }
    if (hidden) { x = z = null; inside = null; }
    const d = x != null ? Math.hypot(x - P.x, z - P.z) : null;
    out.push({ ...p, x, z, inside, hidden, d, act: fresh ? r.a : "", friend: isFriend(p.id), inParty: !!(party && party.m.includes(p.id)) });
  }
  return { list: out, far, ch };
}
function sortRows(list, how) {
  const by = how === "lv" ? (a, b) => (b.lv || 1) - (a.lv || 1) || String(a.label || a.name).localeCompare(String(b.label || b.name), "ko")
    : how === "name" ? (a, b) => String(a.label || a.name).localeCompare(String(b.label || b.name), "ko")
    : (a, b) => (a.d == null ? 1e9 : a.d) - (b.d == null ? 1e9 : b.d);
  return list.slice().sort((a, b) => (b.inParty - a.inParty) || (b.friend - a.friend) || by(a, b));
}
const distTxt = d => d == null ? "" : d < 15 ? L("바로 옆", "Right here") : d < 1000 ? fill(L("약 {#}m", "about {#} m"), Math.round(d / 10) * 10) : fill(L("약 {s}km", "about {s} km"), (d / 1000).toFixed(1));
function posOf(id) { const r = people().list.find(p => p.id === id); return r && r.x != null ? r : null; }

/* ───────── CSS ───────── */
const css = document.createElement("style");
css.textContent = `
#who-btn{position:relative;min-width:40px;min-height:30px;padding:0 6px;font-size:15px}
#who-btn .nb{position:absolute;top:-5px;right:-6px;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:#2f9e5b;color:#fff;font:700 10.5px/17px var(--body,system-ui);text-align:center}
#who-btn .nb:empty{display:none}#who-btn.off .nb{background:#6b7782}
#who{position:fixed;z-index:31;right:calc(var(--hud-right-w,196px) + 18px);top:calc(10px + env(safe-area-inset-top,0px));width:min(340px,calc(100vw - 24px));max-height:calc(100vh - var(--hud-bar-h,64px) - 40px);display:flex;flex-direction:column;background:#17222cf2;border:1px solid var(--line,#3a4b5c);border-radius:14px;padding:8px 10px;color:var(--ink,#f3ecd9);font:13px/1.45 var(--body,'IBM Plex Sans KR',system-ui);box-shadow:0 10px 32px #0009}
#who[hidden]{display:none}
#who .wh{display:flex;align-items:center;gap:6px}#who .wh .ttl{font-family:var(--display,system-ui);font-size:16px;color:var(--amber,#f0b33a)}
#who .wx{margin-left:auto;min-width:30px;min-height:30px}
#who .tabs{display:flex;gap:4px;margin:6px 0 4px}#who .tabs button{flex:1;min-height:32px;border-radius:9px;background:#101921;border:1px solid #ffffff22;color:var(--muted,#c9c0aa)}
#who .tabs button.on{background:#26394b;color:var(--ink,#f3ecd9);border-color:var(--amber,#f0b33a)}
#who .bar{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--muted,#c9c0aa);margin:2px 0 4px}#who .bar select{margin-left:auto;border-radius:8px;background:#101921;color:var(--ink,#f3ecd9);border:1px solid #ffffff2a;padding:3px 6px;font:inherit}
#who .ls{overflow:auto;flex:1;min-height:60px;display:flex;flex-direction:column;gap:3px;padding-right:2px}
#who .pr{border-radius:10px;background:#ffffff08;border:1px solid transparent;padding:6px 8px;cursor:pointer}
#who .pr:hover{background:#ffffff12}#who .pr.sel{border-color:var(--amber,#f0b33a);background:#26394b}
#who .pr .l1{display:flex;gap:6px;align-items:baseline}#who .pr .nm{font-weight:600}#who .pr .lv{font-size:11.5px;color:var(--muted,#c9c0aa)}
#who .pr .d{margin-left:auto;font-size:11.5px;color:#9fd3ff;white-space:nowrap}
#who .pr .l2{font-size:12px;color:var(--muted,#c9c0aa);display:flex;gap:8px;flex-wrap:wrap}
#who .pr .st{color:#a7e8b4}#who .pr .pt{color:#ff9ed8}
#who .acts{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}#who .acts button{min-height:32px;padding:0 8px;border-radius:9px;font-size:12.5px}
#who .acts input,#who .acts select,#who .pc input{flex:1;min-width:0;border-radius:9px;border:1px solid #ffffff33;background:#101921;color:var(--ink,#f3ecd9);padding:5px 8px;font:inherit}
#who .ft{margin-top:6px;border-top:1px solid #ffffff1a;padding-top:6px;font-size:12px;color:var(--muted,#c9c0aa)}
#who .ft .chs{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}#who .ft button{min-height:30px;padding:0 8px;border-radius:9px;font-size:12px}
#who .empty{padding:12px 4px;color:var(--muted,#c9c0aa);text-align:center}
#who .pcl{display:flex;flex-direction:column;gap:2px;overflow:auto;flex:1;min-height:80px;background:#0003;border-radius:10px;padding:6px 8px}
#who .pcl b{color:#ff9ed8;font-weight:600}#who .pc{display:flex;gap:4px;margin-top:6px}
#who-inv{position:fixed;z-index:58;left:50%;top:calc(64px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(360px,calc(100vw - 20px));background:#1d2c3a;border:1px solid var(--amber,#f0b33a);border-radius:14px;padding:10px 12px;color:var(--ink,#f3ecd9);font:14px/1.45 var(--body,system-ui);box-shadow:0 10px 30px #000a}
#who-inv .r{display:flex;gap:6px;margin-top:8px;justify-content:flex-end}#who-inv button{min-height:36px;padding:0 12px;border-radius:10px}
#who-inv .pri{background:var(--amber,#f0b33a);color:#1b2733;border-color:var(--amber,#f0b33a);font-weight:700}
#who-miniov{position:fixed;pointer-events:none;z-index:3}
body.ui-clean #who-miniov,body.ui-clean #who{display:none!important}
body.phone #who:not(.pn-moved){left:0!important;right:0!important;top:auto!important;bottom:var(--ui-kb,0px)!important;width:auto!important;max-height:calc(100% - var(--ui-kb,0px) - env(safe-area-inset-top,0px) - 24px)!important;border-radius:18px 18px 0 0;padding:6px 12px calc(10px + env(safe-area-inset-bottom,0px));z-index:62}
body.phone #who::before{content:"";display:block;width:42px;height:5px;border-radius:3px;background:#ffffff40;margin:0 auto 4px;flex:none}
body.phone #who .pr{padding:9px 10px}body.phone #who .acts button,body.phone #who .tabs button{min-height:42px}
body.phone #who input,body.phone #who select{font-size:16px}
html body.phone #who-btn{min-width:calc(36px / var(--ui-scale,1));min-height:calc(36px / var(--ui-scale,1))}`;
document.head.appendChild(css);

/* ───────── 👥 버튼 ───────── */
let btn = null;
function placeBtn() {
  const host = document.querySelector("#pn-mini .mh");
  // 미니맵 머리가 늦게 생기면 임시로 띄워 둔 버튼(오른쪽 210px)을 그 안으로 옮긴다(휴대폰에서 상태판을 가리던 문제)
  if (btn && btn.isConnected && (!host || host.contains(btn))) return;
  if (!host) { if (!btn) { btn = document.createElement("button"); btn.type = "button"; btn.id = "who-btn"; btn.style.cssText = "position:fixed;right:210px;top:10px;z-index:9"; btn.onclick = e => { e.stopPropagation(); toggle(); }; document.body.appendChild(btn); } return; }
  if (!btn) { btn = document.createElement("button"); btn.type = "button"; btn.id = "who-btn"; btn.onclick = e => { e.stopPropagation(); toggle(); }; }
  btn.style.cssText = ""; const bell = host.querySelector(".nt-bell"); host.insertBefore(btn, bell || null);
}
function badge() {
  placeBtn(); if (!btn) return;
  const on = online(), n = on ? people().list.length + 1 : 0;
  const html = `<span aria-hidden="true">👥</span><span class="nb">${on ? n : ""}</span>`; if (btn.innerHTML !== html) btn.innerHTML = html;
  btn.classList.toggle("off", !on);
  const t = on ? fill(L("접속자 {#}명, 같이 놀기", "{#} online, play together"), n) : L("접속자, 같이 놀기", "Who's online, play together"); if (btn.title !== t) { btn.title = t; btn.setAttribute("aria-label", t); }
}

/* ───────── 패널 ───────── */
const box = document.createElement("div"); box.id = "who"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", L("접속자", "Who's online"));
box.innerHTML = `<div class="wh"><span class="ttl">👥 ${L("접속자", "Who's online")}</span><button type="button" class="wx" aria-label="${L("닫기", "Close")}">✕</button></div><div class="bd"></div>`;
document.body.appendChild(box);
for (const t of ["keydown", "keyup", "keypress"]) box.addEventListener(t, e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { e.stopPropagation(); if (t === "keydown" && e.key === "Escape") e.target.blur(); } });
box.querySelector(".wx").onclick = e => { e.stopPropagation(); close(); };
let pnl = null;
function ensurePanel() { if (pnl || !window.Panels) return; pnl = Panels.make(box, { id: "who", title: L("접속자", "Who's online"), icon: "👥", handle: box.querySelector(".wh"), min: true, close: false, defMin: { desk: false, phone: false } }); }
function openP() { ensurePanel(); open = true; box.hidden = false; if (pnl && box.classList.contains("pn-min")) pnl.minimize(false); askRoster(true); key = ""; render(); T(() => __audio.play("open")); }
function close() { open = false; box.hidden = true; sel = null; mode = ""; }
function toggle() { if (open) close(); else openP(); }
addEventListener("keydown", e => { if (e.key === "Escape" && open && !/INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || "")) close(); });

let key = "";
function render(force) {
  if (!open) return;
  const bd = box.querySelector(".bd"), ae = document.activeElement;
  if (!force && ae && box.contains(ae) && /INPUT|SELECT/.test(ae.tagName)) return;   // 쓰는 중에는 다시 그리지 않는다
  const st = T(() => N.status(), "off"), m = me();
  let html = "", sig = st + "|" + tab + "|" + sel + "|" + mode + "|" + S.sort;
  if (st === "off" || (st !== "online" && T(() => GwanakMode.isSingle(), false))) {
    const single = T(() => GwanakMode.isSingle(), false);
    html = `<p>${single ? L("지금은 혼자 하기예요. 함께하기에 들어가면 같은 캠퍼스에 있는 사람들이 여기 보이고, 길 안내, 따라가기, 파티로 같이 놀 수 있어요.", "You're playing solo right now. Join Play Together to see everyone on campus here and team up with guides, follow and parties.") : L("서버에 연결돼 있지 않아요.", "Not connected to the server.")}</p>
<div class="acts"><button type="button" class="pri" data-a="multi">🌐 ${L("함께하기 들어가기", "Join Play Together")}</button></div>`;
  } else if (st !== "online" || !m) {
    html = `<p>${st === "guest" ? L("입학(캐릭터 만들기)을 하면 접속자와 인사하고 같이 놀 수 있어요.", "Enroll (make a character) to greet and play with others.") : L("연결하는 중이에요…", "Connecting…")}</p>${st === "guest" ? `<div class="acts"><button type="button" class="pri" data-a="lobby">🎓 ${L("입학하기", "Enroll")}</button></div>` : ""}`;
  } else if (tab === "party") {
    html = tabs() + partyHTML(); sig += "|" + pchat.length + "|" + (party ? party.m.join() : "");
  } else {
    const { list, far, ch } = people(), rows = sortRows(list, S.sort);
    const chans = (T(() => N.channels(), []) || []).filter(c => c.ch !== ch);
    html = tabs() + `<div class="bar"><span>${fill(L("{#}채널, 나 포함 {#}명", "Channel {#}, {#} incl. you"), ch, rows.length + 1)}</span>
<select data-a="sort" aria-label="${L("정렬", "Sort")}"><option value="near"${S.sort === "near" ? " selected" : ""}>${L("가까운 순", "Nearest")}</option><option value="lv"${S.sort === "lv" ? " selected" : ""}>${L("레벨 순", "Level")}</option><option value="name"${S.sort === "name" ? " selected" : ""}>${L("이름 순", "Name")}</option></select></div>
<div class="ls">${rows.map(rowHTML).join("") || `<div class="empty">${L("이 채널에는 아직 나뿐이에요. 다른 채널로 가 보거나 친구를 불러 보세요.", "Just you in this channel so far. Try another channel or bring a friend.")}</div>`}</div>
<div class="ft">${far.length ? `<div>⭐ ${L("다른 채널의 친구", "Friends in other channels")}: ${far.map(p => `${E(p.label)} (${fill(L("{#}채널", "Ch {#}"), p.ch)}) <button type="button" data-ch="${p.ch}">${L("그 채널로", "Go there")}</button>`).join(" ")}</div>` : ""}
<div>${chans.length ? fill(L("다른 채널: {s}", "Other channels: {s}"), chans.map(c => fill(L("{#}채널 {#}명", "Ch {#}: {#}"), c.ch, c.n)).join(", ")) : L("다른 채널에는 아무도 없어요.", "No one in other channels.")}</div>
<div class="chs">${chans.slice(0, 6).map(c => `<button type="button" data-ch="${c.ch}" ${c.n >= (c.cap || 40) ? "disabled" : ""}>📡 ${fill(L("{#}채널로 이동", "Move to ch {#}"), c.ch)}</button>`).join("")}<button type="button" data-a="alert">${S.alert ? "🔔 " + L("친구 접속 알림 켬", "Friend alerts on") : "🔕 " + L("친구 접속 알림 끔", "Friend alerts off")}</button></div></div>`;
    sig += "|" + rows.map(r => [r.id, r.lv, r.title, r.d == null ? "-" : Math.round(r.d / 10), r.inside, r.act, r.friend, r.inParty, r.hidden].join(",")).join(";") + "|" + far.map(p => p.id + p.ch).join() + "|" + chans.map(c => c.ch + ":" + c.n).join() + S.alert;
  }
  if (!force && sig === key) return; key = sig;
  bd.innerHTML = html; wire(bd);
}
const tabs = () => `<div class="tabs"><button type="button" data-tab="who" class="${tab === "who" ? "on" : ""}">👥 ${L("접속자", "Online")}</button><button type="button" data-tab="party" class="${tab === "party" ? "on" : ""}">🎉 ${L("파티", "Party")}${party ? " " + party.m.length + "/4" : ""}</button></div>`;
function rowHTML(p) {
  const status = p.act && ACT[p.act] ? ACT[p.act]() : "", where = p.hidden ? "📍 " + L("현장 모드라 위치 비공개", "Location hidden (field mode)") : "📍 " + placeOf(p.x, p.z, p.inside);
  let h = `<div class="pr${sel === p.id ? " sel" : ""}" data-id="${E(p.id)}"><div class="l1">${p.inParty ? "🎉" : p.friend ? "⭐" : ""}<span>${ROLE_I[p.role] || "🙂"}</span><span class="nm">${E(p.label || p.name)}</span><span class="lv">Lv ${E(p.lv || 1)}${p.title ? ", " + E(p.title) : ""}</span><span class="d">${E(distTxt(p.d))}</span></div>
<div class="l2"><span>${E(where)}</span>${status ? `<span class="st">${E(status)}</span>` : ""}${p.inParty ? `<span class="pt">${L("파티원", "Party member")}</span>` : ""}</div>`;
  if (sel === p.id) h += actsHTML(p);
  return h + "</div>";
}
function actsHTML(p) {
  if (mode === "note") return `<div class="acts"><input data-in="note" maxlength="80" placeholder="${L("쪽지 (80자)", "Note (80 chars)")}"><button type="button" data-a="notego">✉️ ${L("보내기", "Send")}</button><button type="button" data-a="back">↩</button></div>`;
  if (mode === "report") return `<div class="acts"><select data-in="why" aria-label="${L("신고 이유", "Report reason")}"><option value="abuse">${L("욕설, 괴롭힘", "Abuse, harassment")}</option><option value="spam">${L("도배", "Spam")}</option><option value="name">${L("불쾌한 이름", "Offensive name")}</option><option value="cheat">${L("부정행위", "Cheating")}</option><option value="privacy">${L("개인정보 노출", "Privacy leak")}</option><option value="etc">${L("기타", "Other")}</option></select><input data-in="rep" maxlength="120" placeholder="${L("자세히 (선택)", "Details (optional)")}"><button type="button" data-a="repgo">🚩 ${L("신고", "Report")}</button><button type="button" data-a="back">↩</button></div>`;
  if (mode === "more") return `<div class="acts"><button type="button" data-a="block">🚫 ${L("차단", "Block")}</button><button type="button" data-a="report">🚩 ${L("신고", "Report")}</button><button type="button" data-a="back">↩</button></div>`;
  const loc = !p.hidden && p.x != null, inP = !!(party && party.m.includes(p.id)), full = party && party.m.length >= 4;
  return `<div class="acts">${loc ? `<button type="button" data-a="map">🗺️ ${L("지도에서 보기", "Show on map")}</button><button type="button" data-a="nav">🧭 ${L("길 안내", "Guide me")}</button><button type="button" data-a="follow">${follow === p.id ? "⏹ " + L("따라가기 멈춤", "Stop following") : "👣 " + L("따라가기", "Follow")}</button>` : ""}
<button type="button" data-a="wave">👋 ${L("손 흔들기", "Wave")}</button><button type="button" data-a="hi">🙇 ${L("인사", "Greet")}</button><button type="button" data-a="note">✉️ ${L("쪽지", "Note")}</button>
<button type="button" data-a="friend">${p.friend ? "★ " + L("친구 끊기", "Unfriend") : "⭐ " + L("친구 추가", "Add friend")}</button>
${palOk ? `<button type="button" data-a="inv">🤝 ${L("같이 놀자", "Hang out?")}</button>${inP ? "" : `<button type="button" data-a="pinv" ${full ? "disabled" : ""}>🎉 ${L("파티 초대", "Invite to party")}</button>`}` : ""}
<button type="button" data-a="prof">🪪 ${L("프로필", "Profile")}</button><button type="button" data-a="more" aria-label="${L("더 보기", "More")}">⋯</button></div>`;
}
function partyHTML() {
  if (!palOk) return `<div class="empty">${L("서버가 아직 파티를 지원하지 않아요. 근처 채팅으로 이야기해 보세요.", "The server doesn't support parties yet. Try nearby chat.")}</div>`;
  if (!party) return `<div class="empty">${L("아직 파티가 없어요. 접속자 탭에서 사람을 누르고 🎉 파티 초대를 보내 보세요. 2~4명이 같이 다니면 미니맵에 서로 보이고, 같이 몬스터를 겨루거나 보스를 잡으면 보상이 조금 더 붙어요.", "No party yet. Tap someone in the Online tab and send a party invite. With 2 to 4 people you see each other on the minimap, and battling or raiding together gives a small bonus.")}</div>`;
  const ps = people().list, cols = partyCols();
  const mem = party.m.map(id => { const m0 = me(); if (m0 && id === m0.id) return `<span style="color:#e9776b">● ${E(m0.name)} (${L("나", "me")})</span>`; const p = ps.find(q => q.id === id); return `<span style="color:${cols[id] || "#ccc"}">● ${E(p ? p.label : party.names[id] || "?")}${p && p.d != null ? " " + E(distTxt(p.d)) : p ? "" : " (" + L("다른 곳", "away") + ")"}</span>`; }).join(" ");
  return `<div class="bar" style="flex-wrap:wrap;gap:8px">${mem}</div><div class="pcl">${pchat.slice(-40).map(c => `<div><b>${E(c.by)}</b> ${E(c.m)}</div>`).join("") || `<div style="color:var(--muted,#c9c0aa)">${L("파티원에게만 보이는 채팅이에요.", "Chat only your party can see.")}</div>`}</div>
<div class="pc"><input data-in="pc" maxlength="90" placeholder="${L("파티에게 말하기 (Enter)", "Say to party (Enter)")}" autocomplete="off"><button type="button" data-a="pcgo">${L("보내기", "Send")}</button></div><div class="acts"><button type="button" data-a="pleave">🚪 ${L("파티 나가기", "Leave party")}</button></div>`;
}
function wire(bd) {
  bd.onclick = e => {
    const t = e.target.closest("[data-tab],[data-a],[data-ch],.pr"); if (!t) return; e.stopPropagation();
    if (t.dataset.tab) { tab = t.dataset.tab; render(true); return; }
    if (t.dataset.ch) { const c = +t.dataset.ch; close(); T(() => N.switchChannel(c)); return; }
    const a = t.dataset.a;
    if (!a && t.classList.contains("pr")) { sel = sel === t.dataset.id ? null : t.dataset.id; mode = ""; render(true); return; }
    if (a === "sort") return;
    act(a, sel, bd);
  };
  const so = bd.querySelector("[data-a=sort]"); if (so) so.onchange = () => { S.sort = so.value; saveS(); render(true); };
  const ni = bd.querySelector("[data-in=note]"); if (ni) { ni.focus(); ni.onkeydown = e => { if (e.key === "Enter") act("notego", sel, bd); }; }
  const pc = bd.querySelector("[data-in=pc]"); if (pc) pc.onkeydown = e => { if (e.key === "Enter") act("pcgo", null, bd); };
}

/* ───────── 행동 ───────── */
const pName = id => { const p = (T(() => N.players(), []) || []).find(q => q.id === id); return p ? p.label || p.name : (party && party.names[id]) || (myF()[id] || {}).n || "?"; };
function act(a, id, bd) {
  const p = id && people().list.find(q => q.id === id);
  switch (a) {
    case "multi": T(() => N.saveNow()); T(() => GwanakMode.switchTo("multi")); return;
    case "lobby": close(); T(() => N.openLobby()); return;
    case "alert": S.alert = S.alert ? 0 : 1; saveS(); render(true); return;
    case "back": mode = ""; render(true); return;
    case "note": case "more": case "report": mode = a; render(true); return;
    case "map": if (p && p.x != null) { navStart(p.id, false); close(); T(() => { __ui.openMap(); __ui.focusAt(p.x, p.z); }); } return;
    case "nav": if (p && p.x != null) { navStart(p.id, false); toast(fill(L("{s}님에게 가는 길을 안내해요", "Guiding you to {s}"), p.label)); } return;
    case "follow": if (!p) return; if (follow === p.id) stopFollow(true); else startFollow(p.id); render(true); return;
    case "wave": if (!p) return; T(() => N.emote("👋", p.id)); if (p.d == null || p.d > 200) send({ t: "pal", k: "wave", to: p.id }); toast(fill(L("{s}님에게 손을 흔들었어요", "You waved at {s}"), p.label)); return;
    case "hi": if (!p) return; send({ t: "like", hi: 1, id: p.id, where: myPlace() }); return;
    case "notego": { const i = bd.querySelector("[data-in=note]"); const v = i && i.value.trim(); if (p && v) send({ t: "note", id: p.id, m: v, where: myPlace() }); mode = ""; render(true); return; }
    case "friend": if (!p) return; setFriend(p.id, p.name, !p.friend); toast(p.friend ? fill(L("{s}님을 친구에서 뺐어요", "Removed {s} from friends"), p.label) : fill(L("⭐ {s}님을 친구로 추가했어요", "⭐ Added {s} as a friend"), p.label)); render(true); return;
    case "inv": if (!p) return; send({ t: "pal", k: "inv", to: p.id, where: myPlace() }); toast(fill(L("{s}님에게 같이 놀자고 했어요", "Asked {s} to hang out"), p.label)); return;
    case "pinv": if (!p) return; { const m0 = me(); const mem = party ? party.m : [m0.id]; if (mem.length >= 4) return toast(L("파티는 4명까지예요", "Parties are up to 4 people")); send({ t: "pal", k: "pinv", to: p.id, p: mem, where: myPlace() }); toast(fill(L("{s}님에게 파티 초대를 보냈어요", "Sent {s} a party invite"), p.label)); } return;
    case "prof": if (p) profile(p); return;
    case "block": if (!p) return; T(() => N.block(p.id, true)); if (follow === p.id) stopFollow(); partyDrop(p.id); sel = null; mode = ""; toast(fill(L("{s}님을 차단했어요", "Blocked {s}"), p.label)); render(true); return;
    case "repgo": if (!p) return; T(() => N.report(p.id, bd.querySelector("[data-in=why]").value, bd.querySelector("[data-in=rep]").value)); mode = ""; render(true); return;
    case "pcgo": { const i = bd.querySelector("[data-in=pc]"); const v = i && i.value.trim(); if (!v || !party) return; i.value = ""; sayParty(v); return; }
    case "pleave": leaveParty(); render(true); return;
  }
}
/* 프로필: 다른 모듈의 프로필 카드(자랑하기 스레드)가 있으면 그것을, 없으면 간단한 카드 */
function profile(p) {
  const PC = window.ProfileCard || (window.Brag && (Brag.profile || Brag.profileCard));
  if (PC) { try { if (typeof PC === "function") return PC(p.id, p); if (PC.open) return PC.open(p.id, p); } catch (e) {} }
  const status = p.act && ACT[p.act] ? ACT[p.act]() : "";
  G.cardOpen(`${ROLE_I[p.role] || "🙂"} ${p.label || p.name}`, `${p.roleName || ""} Lv ${p.lv || 1}`, `<p>${p.title ? "🏷️ " + E(p.title) + "<br>" : ""}${p.likes ? "♥ " + E(p.likes) + "<br>" : ""}📍 ${E(p.hidden ? L("위치 비공개", "Location hidden") : placeOf(p.x, p.z, p.inside))}${status ? "<br>" + E(status) : ""}</p>${isFriend(p.id) ? `<p>⭐ ${L("내 친구", "My friend")}</p>` : ""}`);
  G.act(L("닫기", "Close"), () => G.closeCard(), true);
}

/* ───────── 길 안내, 따라가기 (QuestNav 목표 'pal:<id>', 위치는 1초마다 다시 읽는다) ───────── */
const QN = () => window.QuestNav || null;
let qnHooked = false;
function hookQN() {
  const Q = QN(); if (!Q || qnHooked) return !!Q; qnHooked = true;
  Q.register(() => { const out = []; for (const id of navIds) { const p = posOf(id); if (!p) continue; out.push({ id: "pal:" + id, title: "👥 " + (p.label || p.name), sub: placeOf(p.x, p.z, p.inside), kind: "event", x: p.x, z: p.z, priority: 300, r: 5 }); } return out; }, /*i18n-skip*/"접속자");
  Q.on("cancel", () => { if (!selfStop && follow && Date.now() - lastInput < 1500) stopFollow(true); });   // 직접 움직였을 때만 멈춘다(길을 다시 짜느라 멈춘 것은 followTick이 다시 출발)
  Q.on("arrive", it => { const id = it && String(it.id || ""); if (id.startsWith("pal:") && id.slice(4) !== follow) { navIds.delete(id.slice(4)); toast(fill(L("{s}님 곁에 왔어요", "You reached {s}"), pName(id.slice(4)))); } });
  return true;
}
function navStart(id, auto) {
  navIds.add(id); askRoster(true);
  if (!hookQN()) return toast(L("길 안내를 쓸 수 없어요", "Navigation isn't available"));
  const Q = QN(); T(() => Q.refresh()); T(() => Q.track("pal:" + id)); if (auto) T(() => Q.autoTo("pal:" + id));
}
function startFollow(id) {
  if (follow && follow !== id) stopFollow(); follow = id; navStart(id, true);
  toast(fill(L("👣 {s}님을 따라가요. 움직이면 멈춰요", "👣 Following {s}. Move to stop"), pName(id)));
}
function stopFollow(say) {
  const id = follow; follow = null; if (!id) return; navIds.delete(id);
  const Q = QN(); if (Q && Q.auto && String(Q.auto.id || "").startsWith("pal:")) { selfStop = true; T(() => Q.stop()); selfStop = false; }
  if (say) toast(L("따라가기를 멈췄어요", "Stopped following"));
}
function followTick() {
  if (!follow) return; const Q = QN(), p = posOf(follow);
  if (!p) { toast(fill(L("{s}님의 위치를 알 수 없어서 따라가기를 멈췄어요", "Lost track of {s}, stopped following"), pName(follow))); return stopFollow(); }
  if (p.d < 6) { if (Q && Q.auto) { selfStop = true; T(() => Q.stop(true)); selfStop = false; } }
  else if (p.d > 10 && Q && !Q.auto) { selfStop = true; T(() => Q.autoTo("pal:" + follow)); selfStop = false; }
}

/* ───────── 초대 카드 ───────── */
let invEl = null, invT = 0;
function invCard(text, yes, no, yesLabel) {
  if (!invEl) { invEl = document.createElement("div"); invEl.id = "who-inv"; invEl.setAttribute("role", "alertdialog"); document.body.appendChild(invEl); }
  clearTimeout(invT); invEl.hidden = false;
  invEl.innerHTML = `<div>${E(text)}</div><div class="r"><button type="button" data-k="no">${L("나중에", "Later")}</button><button type="button" class="pri" data-k="yes">${E(yesLabel || L("수락", "Accept"))}</button></div>`;
  const done = () => { invEl.hidden = true; clearTimeout(invT); };
  invEl.querySelector("[data-k=yes]").onclick = () => { done(); yes(); };
  invEl.querySelector("[data-k=no]").onclick = () => { done(); no && no(); };
  invT = setTimeout(done, 40000); T(() => __audio.play("chat"));
  T(() => window.Notify && Notify.push({ type: "social", title: text, icon: "👥", logOnly: true }));
}

/* ───────── 파티 ───────── */
const PCOL = ["#ff8fd0", "#7fd3ff", "#ffd36b", "#9be38a"];
function partyCols() { const o = {}; if (!party) return o; let i = 0; const m0 = me(); for (const id of party.m) if (!m0 || id !== m0.id) o[id] = PCOL[i++ % PCOL.length]; return o; }
function setParty(list, names) {
  const m0 = me(); if (!m0) return;
  const m = [...new Set(list)].filter(id => id === m0.id || !T(() => N.blocked(id), false)).slice(0, 4);
  if (!m.includes(m0.id) || m.length < 2) { party = null; saveParty(); return; }
  party = { m, names: Object.assign({}, party && party.names, names || {}), me: m0.id };
  for (const id of m) if (!party.names[id]) party.names[id] = pName(id);
  saveParty(); key = ""; render();
}
const others = () => { const m0 = me(); return party ? party.m.filter(id => !m0 || id !== m0.id) : []; };
function sayParty(v) {
  const to = others(); if (!to.length) return;
  send({ t: "pal", k: "pchat", to, m: v }); const m0 = me(); addPchat(m0 ? m0.name : "", m0 && m0.id, v);
}
function addPchat(by, byId, m) {
  pchat.push({ by, byId, m, at: Date.now() }); if (pchat.length > 60) pchat.shift();
  // 채팅 창(net.js, 휴대폰 시트)에도 [파티]로 보인다
  T(() => N._handle({ t: "chat", id: byId, name: by, m: L("[파티]", "[Party]") + " " + m, scope: "party", at: Date.now() }));
  if (open && tab === "party") render(true);
}
function leaveParty() { const to = others(); if (to.length) send({ t: "pal", k: "pleave", to }); party = null; saveParty(); toast(L("파티에서 나왔어요", "You left the party")); }
function partyDrop(id, say) {
  if (!party || !party.m.includes(id)) return; const nm = party.names[id] || pName(id);
  party.m = party.m.filter(x => x !== id); if (party.m.length < 2) { party = null; if (say) toast(fill(L("{s}님이 나가서 파티가 끝났어요", "{s} left, the party ended"), nm)); }
  else if (say) toast(fill(L("{s}님이 파티에서 나갔어요", "{s} left the party"), nm));
  saveParty(); key = ""; render();
}
function partyNear(x, z, r) {
  if (!party) return 0; let n = 0; const ps = people().list;
  for (const id of others()) { const p = ps.find(q => q.id === id); if (p && p.x != null && Math.hypot(p.x - x, p.z - z) <= (r || 60)) n++; }
  return n;
}
const partyMul = (x, z) => partyNear(x, z, 60) > 0 ? 1.1 : 1;     // 공동 보스: 파티원이 같이 있으면 +10%

/* ───────── 서버 메시지 ───────── */
function askRoster(now) { if (!palOk || !online()) return; const t = Date.now(); if (!now && t - rosterAt < 6000) return; if (t - rosterAt < 4100) return; rosterAt = t; send({ t: "pal", k: "roster" }); }
function onMsg(m) {
  if (!m || !m.t) return;
  if (m.t === "welcome") { palOk = !!m.pal; lastSt = null; roster.clear(); if (m.you) setTimeout(() => { sendSt(true); friendsOnline(); if (party && party.me && party.me !== m.you.id) { party = null; saveParty(); } if (party) setParty(party.m.filter(id => id === m.you.id || (T(() => N.players(), []) || []).some(p => p.id === id && p.online && p.sameCh))); }, 1500); return; }
  if (m.t === "roster") { const t = Date.now(); roster.clear(); for (const q of m.a || []) if (Array.isArray(q)) roster.set(q[0], { x: q[1], z: q[2], in: q[3], a: q[4], g: !!q[5], at: t }); key = ""; render(); return; }
  if (m.t === "join" && m.char && S.alert && isFriend(m.char.id) && !T(() => N.blocked(m.char.id), false)) {
    const same = (m.char.ch || 1) === T(() => N.channel(), 0); myF()[m.char.id].n = m.char.name; saveS();
    toast(same ? fill(L("⭐ 친구 {s}님이 접속했어요", "⭐ Your friend {s} is online"), m.char.name) : fill(L("⭐ 친구 {s}님이 {#}채널에 접속했어요", "⭐ Your friend {s} is online in ch {#}"), m.char.name, m.char.ch || 1));
    return;
  }
  if (m.t === "leave" && m.char) { if (follow === m.char.id) stopFollow(true); navIds.delete(m.char.id); partyDrop(m.char.id, true); return; }
  if (m.t !== "pal" || T(() => N.blocked(m.byId), false)) return;
  const who = m.dup && m.tag ? `${m.by}#${m.tag}` : m.by;
  switch (m.k) {
    case "inv": invCard(m.where ? fill(L("{s}님이 {s}에서 같이 놀자고 해요", "{s} wants to hang out at {s}"), who, m.where) : fill(L("{s}님이 같이 놀자고 해요", "{s} wants to hang out"), who),
      () => { send({ t: "pal", k: "acc", to: m.byId }); navStart(m.byId, false); toast(fill(L("{s}님에게 가는 길을 안내해요", "Guiding you to {s}"), who)); },
      () => send({ t: "pal", k: "no", to: m.byId }), L("가 볼게요", "On my way")); break;
    case "acc": toast(fill(L("🤝 {s}님이 수락했어요. 오고 있어요!", "🤝 {s} accepted and is on the way!"), who)); break;
    case "no": toast(fill(L("{s}님은 지금은 어렵대요", "{s} can't right now"), who)); break;
    case "wave": toast(fill(L("👋 {s}님이 손을 흔들어요", "👋 {s} waves at you"), who)); break;
    case "pinv": {
      const mem = (m.p || []).slice(0, 4); if (party && party.m.length > 1) { invCard(fill(L("{s}님이 파티에 초대했어요. 지금 파티를 나가고 들어갈까요?", "{s} invited you to a party. Leave yours and join?"), who), () => { leaveParty(); joinParty(mem, m.byId, who); }, null, L("들어가기", "Join")); break; }
      invCard(fill(L("🎉 {s}님이 파티에 초대했어요 ({#}/4)", "🎉 {s} invited you to a party ({#}/4)"), who, mem.length + 1), () => joinParty(mem, m.byId, who), null, L("들어가기", "Join")); break;
    }
    case "pset": { const m0 = me(); if (m0 && (m.p || []).includes(m0.id)) { const had = party ? party.m.length : 0; setParty(m.p, { [m.byId]: who }); if (party && party.m.length > had && had) toast(L("🎉 파티에 새 사람이 들어왔어요", "🎉 Someone joined your party")); } break; }
    case "pleave": partyDrop(m.byId, true); break;
    case "pchat": if (party && party.m.includes(m.byId)) addPchat(who, m.byId, m.m); break;
    case "miss": toast(fill(L("{s}님은 지금 같은 채널에 없어요", "{s} isn't in this channel now"), pName(m.id))); break;
  }
}
function joinParty(mem, by, byName) {
  const m0 = me(); if (!m0) return; const list = [...new Set([...mem, by, m0.id])];
  if (list.length > 4) return toast(L("파티가 이미 꽉 찼어요", "That party is already full"));
  setParty(list, { [by]: byName }); send({ t: "pal", k: "pset", to: others(), p: party ? party.m : list });
  toast(L("🎉 파티에 들어왔어요. 미니맵에 파티원이 색 점으로 보여요", "🎉 You joined the party. Members show as colored dots on the minimap"));
}
function friendsOnline() {
  if (!S.alert) return; const f = myF(), on = (T(() => N.players(), []) || []).filter(p => p.online && f[p.id]);
  if (on.length) toast(fill(L("⭐ 친구 {#}명이 접속해 있어요: {s}", "⭐ {#} friends online: {s}"), on.length, on.slice(0, 3).map(p => p.label || p.name).join(", ")));
}

/* ───────── 내 상태 알리기(바뀔 때만, 3초 간격) ───────── */
let lastSt = null, stAt = 0, lastInput = Date.now();
for (const t of ["keydown", "pointerdown", "touchstart"]) addEventListener(t, () => { lastInput = Date.now(); }, { passive: true, capture: true });
const shown = el => !!(el && !el.hidden && el.getClientRects().length);
function myAct() {
  const W = window.Wild, P = G.P;
  if (T(() => W.mons.some(m => m.st === "fight"), false) || shown($("wl-bar"))) return "battle";
  const bx = T(() => N.bossXZ(), null); if (bx && Math.hypot(bx.x - P.x, bx.z - P.z) < 45) return "boss";
  if (T(() => window.Gigs._game() || (Gigs.delivery && Gigs.delivery()), null)) return "gig";
  if (T(() => window.Fishing._game(), null)) return "fish";
  if (P.riding || T(() => Vehicles.netCode(), 0)) return "ride";
  if (Date.now() - lastInput > 60000) return "rest";
  if (party) return "party";
  return "";
}
const gpsOn = () => T(() => !!(window.FieldLink && FieldLink.gps && FieldLink.gps.on), false);
function sendSt(force) {
  if (!palOk || !online()) return; const a = myAct(), g = gpsOn() ? 1 : 0, sig = a + g;
  const gChanged = lastSt != null && lastSt.slice(-1) !== String(g);   // 현장 모드를 켜고 끈 것은 바로 알린다(위치 숨기기)
  if (!force && sig === lastSt) return; if (!force && !gChanged && Date.now() - stAt < 3000) return;
  lastSt = sig; stAt = Date.now(); send({ t: "pal", k: "st", a, g });
}

/* ───────── 미니맵: 파티원 색 점 ───────── */
let ov = null;
function drawMini() {
  const mini = $("mini"), cols = partyCols(), ids = Object.keys(cols);
  if (!mini || !ids.length || getComputedStyle(mini).display === "none" || document.body.classList.contains("ui-clean")) { if (ov) ov.style.display = "none"; return; }
  if (!ov) { ov = document.createElement("canvas"); ov.id = "who-miniov"; ov.setAttribute("aria-hidden", "true"); document.body.appendChild(ov); }
  const r = mini.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); if (!r.width) { ov.style.display = "none"; return; }
  ov.style.display = "block"; Object.assign(ov.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
  const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr); if (ov.width !== W || ov.height !== H) { ov.width = W; ov.height = H; }
  const c = ov.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height);
  const P = G.P, k = r.width / (mini.width * 2.2), ps = people().list;
  for (const id of ids) { const p = ps.find(q => q.id === id); if (!p || p.x == null) continue;
    let x = (p.x - P.x) * k + r.width / 2, y = (p.z - P.z) * k + r.height / 2; const inside = x > 5 && x < r.width - 5 && y > 5 && y < r.height - 5;
    x = Math.max(5, Math.min(r.width - 5, x)); y = Math.max(5, Math.min(r.height - 5, y));
    c.fillStyle = cols[id]; c.strokeStyle = "#1b2733"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, inside ? 5 : 3.5, 0, 7); c.fill(); c.stroke(); }
}

/* ───────── 파티 보너스: 파티원 곁에서 몬스터 겨루기 이기기, 친해지기 ───────── */
function wildTick() {
  if (!party) return; const t = T(() => window.Wild.target, null);
  if (!t || t._pb || (t.result !== "win" && t.result !== "reg")) return; t._pb = 1;
  if (partyNear(G.P.x, G.P.z, 40) < 1) return;
  const xp = 6; let ok = false;
  try { if (window.RPGSave && RPGSave.grant) { RPGSave.grant({ xp, silent: true, note: L("파티 보너스", "Party bonus") }); ok = true; } } catch (e) {}
  if (!ok) T(() => window.RPG._.xp(xp, L("파티 보너스", "Party bonus")));
  toast(fill(L("🎉 파티 보너스 +{#} XP", "🎉 Party bonus +{#} XP"), xp));
}

/* ───────── 돌리기 ───────── */
T(() => N.on("msg", onMsg));
T(() => N.on("players", () => { badge(); render(); }));
T(() => N.on("channels", () => { badge(); render(); }));
setInterval(() => { badge(); render(); sendSt(); followTick(); if (open || party || follow || navIds.size) askRoster(); wildTick(); if (!qnHooked) hookQN(); }, 1000);
setInterval(drawMini, 250);
badge();
T(() => window.HUD && HUD.register("who", { icon: "👥", name: L("접속자, 같이 놀기", "Who's online"), fn: toggle, top: true, title: L("같은 채널 접속자 보기, 길 안내, 따라가기, 파티", "See who's online, guide, follow, party") }));

window.NetWho = { open: openP, close, toggle, friends: () => Object.assign({}, myF()), isFriend, party: () => party ? { m: party.m.slice(), names: Object.assign({}, party.names) } : null,
  partyNear, partyMul, placeOf, _sortRows: sortRows, _state: () => ({ palOk, roster: roster.size, follow, nav: [...navIds], open, tab, sel }), _onMsg: onMsg, _act: (a, id) => act(a, id, box.querySelector(".bd")), _setFriend: setFriend, _people: people, _sendSt: sendSt, _select: id => { sel = id; mode = ""; render(true); }, _box: box };
})(0);
