/* 관악 상주 월드 — 멀티플레이 클라이언트 (window.__net)
   - 서버(server/world.js)에 이름 있는 캐릭터를 만들고, 진행을 서버에 저장한다(RPGSave.collect + 다른 모듈의 localStorage).
   - 다른 접속자는 실시간으로 걸어 다니고, 접속하지 않은 캐릭터도 자기 일정(sched)대로 캠퍼스를 오간다.
     부재중 캐릭터의 위치는 일정과 게임 시각만으로 정해지는 결정적 계산이라 모두의 화면에서 같다.
   - 부재중 캐릭터에게 인사, 쪽지, 하트를 남기면, 주인이 돌아왔을 때 "부재중 일기"로 받는다.
   - 공동 이벤트: 매시 :20/:50 공동 보스(모두 같이 때린다), :00/:30 번개 모임.
   - 서버 주소가 없거나 연결이 안 되면 조용히 혼자 하기로 돌아간다.
   - 서버 요금은 "들어오는 메시지 수"와 "저장 횟수"로 정해진다. 그래서 움직일 때만 위치를 보내고(속도를 같이 실어
     받는 쪽이 이어 그린다: 곧게 걸으면 0.6초에 한 번, 방향이나 속도가 바뀌면 바로, 근처에 아무도 없으면 2.5초에 한 번),
     멈춰 있거나 탭이 가려져 있으면 아무것도 보내지 않으며, 진행이 바뀌었을 때만 저장한다.
   서버 주소: ?server=wss://... 또는 config.js의 window.GWANAK_SERVER
   - 채널: 실시간(위치, 채팅, 보스)은 채널별. channels()/channel()/switchChannel(n).
   - 운영: 차단(서버 저장, block(id,on)), 신고(report(id,why,m)), 공지, 이름/학번 바꾸기, 캐릭터 삭제.
   - 학번: 서버가 발급하거나, 입학 때 '내 학번 직접 입력'(다른 사람에게는 2023-1****로 가려 보임).
   외부 API: __net.on(ev,fn) ev=players|chat|status|board|channels|notice|event({t:bossUp|bossDown|bossEnd|meetup|meetupEnd|join,...}), players(), say(t,scope), emote(e), openLobby(), status(), board(), saveNow(),
             channels(), channel(), switchChannel(n), block(id,on), blocked(id), report(id,why,m), notice() */
(function boot(tries) {
"use strict";
// 게임(index.html)은 campus.json을 받은 뒤에 window.__g를 만든다: 준비될 때까지 기다린다
if (!window.__g || !window.THREE || !window.__g.P || !window.__g.P.obj) { if ((tries || 0) < 600) setTimeout(() => boot((tries || 0) + 1), 250); return; }
const G = window.__g;
const $ = id => document.getElementById(id);
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LS = "gwanak.net.v1", PENDING = "gwanak.net.pending";
const QS = new URLSearchParams(location.search);
const IL = { L: (k, e) => window.I18N && I18N.L ? I18N.L(k, e) : k };
const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BAD_RE = /(?:시발|씨발|씨바|씨빨|시빨|시바|쉬발|슈발|썅|병신|븅신|빙신|좆|존나|졸라|개새|미친놈|미친년|니미|엠창|느금|지랄|꺼져|닥쳐|보지|자지|꼬추|고추|유두|강간|성폭행|야동|포르노|변태|섹스|셕스|색스|쌕스|쎅스|쎅쓰|섹쓰|색쓰|성교|자위|딸딸이|창녀|걸레|일베|운지|이기야|노무현|김일성|김정은|fuck|shit|bitch|cunt|dick|cock|pussy|penis|vagina|porn|rape|nigger|faggot|[섹셕색쌕쎅섻][스쓰ㅅxX*×○●□■♡♥?~_-]|[sS][._\-*]*[eE3][._\-*]*[xX]|[fF][._\-*]*[uU*][._\-*]*[cC][._\-*]*[kK]|ㅅ[._\-*]*ㅂ|ㅂ[._\-*]*ㅅ|ㅈ[._\-*]*ㄹ|ㅅ[._\-*]*ㄲ|ㅈ[._\-*]*같|보[._\-*]*지|자[._\-*]*지|강[._\-*]*간|성[._\-*]*교)/i;
const BAD_NAME_RE = /(?:관리자|운영자|admin|gm|운영|system|시스템|총장|(?:^|[^a-z])sex(?:$|[^a-z])|[쎅섻]|^섹$|[섹셕색쌕쎅][스쓰ㅅxX0-9*×○●□■♡♥?~_.-]|ㅅㅅ|야스|조건만남|오피|키스방|토토|바카라)/i;
function isBadName(raw) {
  const s = String(raw || "").trim();
  if (!s || !/^[가-힣A-Za-z0-9_ .-]+$/.test(s)) return true;
  const low = s.toLowerCase().replace(/\s/g, ""), st = low.replace(/[._-]/g, "");
  return BAD_RE.test(low) || BAD_RE.test(st) || BAD_NAME_RE.test(low) || BAD_NAME_RE.test(st);
}
function validNameLocal(raw) {
  const n = String(raw || "").trim().replace(/\s+/g, " ").slice(0, 12);
  if (n.length < 2) return [null, IL.L("이름은 2~12자로 지어 주세요.", "Name must be 2 to 12 characters.")];
  if (!/^[가-힣A-Za-z0-9_ .-]+$/.test(n)) return [null, IL.L("이름에는 완성된 한글, 영문, 숫자, _ . - 만 쓸 수 있어요.", "Only complete Hangul, English, digits, and _ . - are allowed.")];
  if (isBadName(n)) return [null, IL.L("그 이름은 쓸 수 없어요.", "That name is not allowed.")];
  return [n, null];
}
// 이름은 겹칠 수 있다: 같은 이름이 있으면 '이름#꼬리표'로 보여 준다(꼬리표는 서버가 줌)
const dname = c => c ? (c.dup && c.tag ? `${c.name}#${c.tag}` : c.name) : "";
let ST = {}; try { ST = JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) {}
const saveST = () => { try { localStorage.setItem(LS, JSON.stringify(ST)); } catch (e) {} };
ST.muted = ST.muted || []; ST.hf = ST.hf || 0;
if (ST.name && isBadName(ST.name)) { delete ST.name; saveST(); }
if (Array.isArray(ST.chars)) { const b4 = ST.chars.length; ST.chars = ST.chars.filter(x => x && !isBadName(x.name)); if (ST.chars.length !== b4) saveST(); }
let blocks = new Set(ST.muted);   // 서버에 저장되는 차단 목록(옛 기기별 '채팅 숨기기'도 합침)
const isBlocked = id => blocks.has(id);
// dev = 이 기기의 표시(서버 세이브를 어느 기기가 올렸는지 알아보려고), cur = 이 기기에 들어 있는 진행이 누구(캐릭터 id) 것인지
if (!ST.dev) { ST.dev = "d" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); if (ST.cur === undefined && ST.tok) ST.cur = String(ST.tok).split(".")[0]; saveST(); }

function serverURL() {
  if (QS.get("server") === "off") return "";
  if (window.GwanakMode && !window.GwanakMode.isMulti()) return "";      // 혼자 하기(또는 아직 고르기 전)에는 서버에 붙지 않는다
  // 자동화 테스트(webdriver)는 ?server=를 직접 주지 않으면 실서버에 붙지 않는다(실서버 오염, 입학 창이 클릭을 가로채는 것 방지)
  if (navigator.webdriver && !QS.get("server")) return "";
  let u = QS.get("server") || ST.server || window.GWANAK_SERVER || "";
  if (u && !/^wss?:\/\//.test(u)) u = (location.protocol === "https:" ? "wss://" : "ws://") + u.replace(/^https?:\/\//, "");
  if (u && !/\/ws$/.test(u)) u = u.replace(/\/$/, "") + "/ws";
  return u;
}

/* ───────── 이벤트 버스 ───────── */
const L = { players: [() => renderChip()] }; const on = (k, f) => { (L[k] = L[k] || []).push(f); return () => { L[k] = L[k].filter(x => x !== f); }; };
const fire = (k, v) => { for (const f of (L[k] || [])) try { f(v); } catch (e) { console.warn("net " + k, e); } };

/* ───────── 장소 찾기 ───────── */
const placeCache = new Map();
function centroid(p) { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; }
function place(name) {
  if (!name) return null;
  if (placeCache.has(name)) return placeCache.get(name);
  let r = null; const s = String(name).trim(), ns = s.replace(/\s+/g, "");
  const door = b => { const n = b.door != null && G.NODES[b.door]; return n ? [n[0], n[1]] : [b.c[0], b.c[1]]; };
  const fixed = { "중앙도서관": G.LIB, "학생회관": G.SU, "행정관": G.ADMIN };
  if (fixed[s]) r = door(fixed[s]);
  else if (s === "정문") r = [G.GATE[0], G.GATE[1]];
  else if (s === "자하연" && G.JAHA) r = centroid(G.JAHA.p);
  else if (s === "버들골" && G.BUDLE) r = centroid(G.BUDLE.p);
  else if (ns === "관악산") { const t = window.ASSETS && ASSETS.spots && ASSETS.spots.trail; r = t && t[0] ? [t[0][0], t[0][1]] : [414, 972]; }
  else if (ns === "공대폭포") { try { const l = window.Landmarks && Landmarks.list && Landmarks.list().find(x => x.id === "fall"); if (l) r = [l.x, l.z]; } catch (e) {} if (!r) r = [171, 695]; }
  else if (ns === "자운암") { try { const p = G.poiBy && G.poiBy(/^자운암$/); if (p) r = [p.c[0], p.c[1]]; } catch (e) {} if (!r) r = [278, 1452]; }
  else if (ns === "약수정" || ns === "약수정쉼터") { try { const p = G.poiBy && G.poiBy(/^약수정/); if (p) r = [p.c[0], p.c[1]]; } catch (e) {} if (!r) r = [-342, 1446]; }
  else if (ns === "학군단" && G.BYDONG) { const b = G.BYDONG.get("66") || G.BYDONG.get(66); if (b) r = door(b); }
  else if (ns === "규장각" && G.BYDONG) { const b = G.BYDONG.get("103") || G.BYDONG.get(103); if (b) r = door(b); }
  if (!r) { const b = G.B.find(b => b.name === s || b.label === s || (b.name || "").replace(/\s+/g, "") === ns || (b.label || "").replace(/\s+/g, "") === ns) || G.B.find(b => b.inCampus && (((b.label || "").replace(/\s+/g, "")).includes(ns) || ((b.name || "").replace(/\s+/g, "")).includes(ns))); if (b) r = door(b); }
  if (!r) { const a = (G.D.a || []).find(a => a.n && a.n.replace(/\s+/g, "").includes(ns)); if (a) r = centroid(a.p); }
  if (!r) { try { const p = G.poiBy(new RegExp(ns.split("").map(c => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*"))); if (p) r = [p.c[0], p.c[1]]; } catch (e) {} }
  if (!r && s === "관악사" && G.DORMS[0]) r = door(G.DORMS[0]);
  if (!r && /잔디/.test(s)) r = G.JAHA ? centroid(G.JAHA.p).map((v, i) => v + (i ? 40 : -30)) : [46, 184];
  if (r) placeCache.set(name, r);
  return r;
}

/* ───────── 부재중 캐릭터의 하루 (모두의 화면에서 같은 결정적 일정) ─────────
   게임 속 시각은 사람마다 다르게 흐르므로(배속, 잠자기), 부재중 캐릭터는 실제 한국 시각을 따른다.
   서버가 쓰는 부재중 일기도 같은 시계라서 "지금 중앙도서관에 있다"가 모두에게 같다. */
let skew = 0;   // 서버 시각 - 이 기기 시각(ms)
const srvNow = () => Date.now() + skew;
/* 온라인 공동 시계: 게임 1분 = 실제 10초 (고정 ×1, 낮과 밤 동일). */
const CLOCK = { ms: 10000 };
const worldMin = () => srvNow() / CLOCK.ms;
let clockOn = false, clockT = 0;
function clockStart() {
  if (clockOn) return; clockOn = true;
  window.__mclock = Object.seal(Object.defineProperties({st0:0},Object.fromEntries(Object.entries({ ms:10000,speed:1,night:false,solo:false,x:1,boost:()=>1 }).map(([k,v])=>[k,{value:v,enumerable:true,writable:false}]))));
  try {
    G.setSpeed(1);
    for (const id of ["sp0","spDn","spv","spUp"]) { const el = $(id); if (el) el.disabled = true; }
    const n = $("spNote"); if (n) n.textContent = IL.L("함께하기: ×1 고정. 게임 1분 = 실제 10초, 배속 조절 불가.", "Together: fixed x1. One game minute = 10 real seconds; speed adjustment disabled.");
  } catch (e) {}
  clockSync();
}
function clockSync() {
  if (!clockOn) return;
  try {
    if (G.speed !== 1) G.setSpeed(1);
    const cur = G.t, tod = worldMin() % 1440; let nt = Math.floor(cur / 1440) * 1440 + tod, d = nt - cur;
    if (d > 720) { nt -= 1440; d -= 1440; } else if (d < -720) { nt += 1440; d += 1440; }     // 가까운 쪽 날짜로
    if (nt < 0) { nt += 1440; d += 1440; }
    if (Math.abs(d) < 0.5) return;
    if (d > 0 && d <= 20) G.simStep(d, true, 0); else G.t = nt;    // 조금 뒤처졌으면 따라잡고, 많이 다르면 맞춘다
  } catch (e) { console.warn("net clock", e); }
}   // 한국 시각 기준 분(날짜 포함: 1440으로 나눈 몫이 날짜, 나머지가 하루 중 시각)
function defaultSched(c) {
  const h = hash(c.id), pick = (arr, k) => arr && arr.length ? (arr[(h >>> k) % arr.length].label || arr[(h >>> k) % arr.length].name) : "학생회관";
  const L1 = pick(G.LECTS, 1), L2 = pick(G.LECTS, 5), LAB = pick(G.LABS, 3), DORM = pick(G.DORMS, 2), CLUB = pick(G.CLUBS, 4), FOOD = pick(G.FOODS, 6);
  switch (c.role) {
    case "prof": return [{ h: 9, m: 0, b: LAB, what: "연구" }, { h: 11, m: 0, b: L1, what: "강의" }, { h: 12, m: 10, b: FOOD, what: "점심" }, { h: 14, m: 0, b: LAB, what: "면담" }, { h: 17, m: 0, b: "행정관", what: "회의" }, { h: 19, m: 0, b: "정문", what: "퇴근" }];
    case "grad": return [{ h: 10, m: 0, b: LAB, what: "실험" }, { h: 12, m: 30, b: FOOD, what: "점심" }, { h: 13, m: 30, b: LAB, what: "논문" }, { h: 18, m: 30, b: "학생회관", what: "저녁" }, { h: 19, m: 30, b: LAB, what: "야간 실험" }, { h: 23, m: 30, b: DORM, what: "귀가" }];
    case "staff": return [{ h: 8, m: 40, b: "행정관", what: "근무" }, { h: 12, m: 0, b: FOOD, what: "점심" }, { h: 13, m: 0, b: "행정관", what: "민원 처리" }, { h: 18, m: 0, b: "정문", what: "퇴근" }];
    case "hiker": return [{ h: 7, m: 0, b: "정문", what: "출발" }, { h: 8, m: 0, b: "버들골", what: "쉬는 중" }, { h: 10, m: 0, b: "공대폭포", what: "등산" }, { h: 11, m: 0, b: "관악산", what: "등산" }, { h: 13, m: 0, b: "학생회관", what: "학식" }, { h: 15, m: 0, b: "정문", what: "하산" }];
    case "cat": return [{ h: 7, m: 0, b: "자하연", what: "산책" }, { h: 11, m: 0, b: FOOD, what: "밥 기다림" }, { h: 14, m: 0, b: "버들골", what: "낮잠" }, { h: 19, m: 0, b: "중앙도서관", what: "순찰" }];
    case "cook": return [{ h: 7, m: 30, b: FOOD, what: "아침 준비" }, { h: 11, m: 0, b: FOOD, what: "배식" }, { h: 15, m: 0, b: "자하연", what: "휴식" }, { h: 16, m: 30, b: FOOD, what: "저녁 배식" }, { h: 20, m: 0, b: "정문", what: "퇴근" }];
    case "rider": return [{ h: 11, m: 30, b: "정문", what: "점심 배달" }, { h: 14, m: 0, b: "학생회관", what: "콜 대기" }, { h: 18, m: 0, b: "정문", what: "저녁 배달" }, { h: 22, m: 0, b: LAB, what: "야식 배달" }];
    case "guard": return [{ h: 6, m: 0, b: "정문", what: "교대" }, { h: 7, m: 0, b: DORM, what: "취침" }, { h: 21, m: 0, b: "정문", what: "출근" }, { h: 22, m: 0, b: "중앙도서관", what: "순찰" }, { h: 23, m: 30, b: "버들골", what: "순찰" }];
    case "duck": return [{ h: 6, m: 0, b: "자하연", what: "아침 수영" }, { h: 10, m: 0, b: "버들골", what: "산책" }, { h: 13, m: 0, b: "자하연", what: "낮잠" }, { h: 17, m: 0, b: "자하연", what: "노을 구경" }];
    case "exchange": return [{ h: 9, m: 30, b: L1, what: "수업" }, { h: 12, m: 0, b: "학생회관", what: "학식 체험" }, { h: 14, m: 0, b: "자하연", what: "언어교환" }, { h: 17, m: 0, b: "버들골", what: "버킷리스트" }, { h: 22, m: 0, b: DORM, what: "귀가" }];
    case "gosi": return [{ h: 8, m: 0, b: "중앙도서관", what: "순공" }, { h: 12, m: 0, b: "학생회관", what: "컵밥" }, { h: 13, m: 0, b: "중앙도서관", what: "순공" }, { h: 22, m: 30, b: "정문", what: "귀가" }];
    case "alum": return [{ h: 10, m: 0, b: "정문", what: "추억 여행" }, { h: 12, m: 0, b: "학생회관", what: "후배 밥 사는 중" }, { h: 14, m: 0, b: "자하연", what: "나 때는…" }, { h: 17, m: 0, b: "정문", what: "귀가" }];
    case "visitor": return [{ h: 10, m: 0, b: "정문", what: "인증샷" }, { h: 10, m: 30, b: "학생회관", what: "집합" }, { h: 14, m: 0, b: "중앙도서관", what: "견학" }, { h: 16, m: 0, b: "정문", what: "버스 탑승" }];
    case "resident": return [{ h: 7, m: 0, b: "정문", what: "강아지 산책" }, { h: 7, m: 40, b: "자하연", what: "강아지 산책" }, { h: 8, m: 20, b: "버들골", what: "강아지 산책" }, { h: 9, m: 0, b: "정문", what: "귀가" }];
    case "pungsu": return [{ h: 9, m: 0, b: "정문", what: "지맥 살피는 중" }, { h: 13, m: 0, b: "자하연", what: "수기 읽는 중" }, { h: 18, m: 0, b: "버들골", what: "봉인 보강" }];
    case "driver": return [{ h: 8, m: 0, b: "정문", what: "셔틀 운행" }, { h: 12, m: 0, b: "학생회관", what: "점심" }, { h: 13, m: 0, b: "정문", what: "셔틀 운행" }, { h: 19, m: 0, b: "정문", what: "퇴근" }];
    case "monk": return [{ h: 5, m: 0, b: "자운암", what: "새벽 예불" }, { h: 8, m: 0, b: "자운암", what: "산길 쓸기" }, { h: 11, m: 0, b: "약수정", what: "쉼터 차 공양" }, { h: 15, m: 0, b: "자운암", what: "좌선" }, { h: 19, m: 0, b: "자운암", what: "저녁 예불" }];
    case "pastor": return [{ h: 8, m: 30, b: "학생회관", what: "아침 나눔" }, { h: 12, m: 0, b: "학생회관", what: "고민 상담" }, { h: 16, m: 0, b: "버들골", what: "산책 상담" }, { h: 19, m: 0, b: "학생회관", what: "동아리 모임" }];
    case "rotc": return [{ h: 6, m: 30, b: "학군단", what: "체력 단련" }, { h: 9, m: 0, b: "학군단", what: "군사학 수업" }, { h: 13, m: 0, b: "중앙도서관", what: "전공 공부" }, { h: 17, m: 0, b: "버들골", what: "리더십 훈련" }];
    case "butler": return [{ h: 7, m: 30, b: "자하연", what: "급식소 순회" }, { h: 12, m: 0, b: "학생회관", what: "물그릇 갈기" }, { h: 17, m: 0, b: "버들골", what: "급식소 순회" }];
    case "librarian": return [{ h: 9, m: 0, b: "중앙도서관", what: "반납 책 꽂기" }, { h: 13, m: 0, b: "중앙도서관", what: "자료 찾기 상담" }, { h: 16, m: 0, b: "규장각", what: "고문헌 손질" }, { h: 20, m: 0, b: "중앙도서관", what: "열람실 정리" }];
    case "squirrel": return [{ h: 6, m: 30, b: "자운암", what: "도토리 줍기" }, { h: 12, m: 0, b: "약수정", what: "낮잠" }, { h: 16, m: 0, b: "버들골", what: "도토리 묻기" }];
    case "creator": return [{ h: 10, m: 0, b: "정문", what: "촬영" }, { h: 13, m: 0, b: "자하연", what: "촬영" }, { h: 16, m: 0, b: "학생회관", what: "영상 편집" }, { h: 20, m: 0, b: "버들골", what: "야경 촬영" }];
    case "clicker": return [{ h: 9, m: 0, b: "중앙도서관", what: "수강신청 연습" }, { h: 13, m: 0, b: "학생회관", what: "시간표 상담" }, { h: 17, m: 0, b: "중앙도서관", what: "모의 연습" }];
    case "clubpres": return [{ h: 10, m: 0, b: "학생회관", what: "연합 회의" }, { h: 14, m: 0, b: "버들골", what: "홍보 부스" }, { h: 18, m: 0, b: "학생회관", what: "동아리 모임" }];
    case "gardener": return [{ h: 7, m: 30, b: "자하연", what: "화단 손질" }, { h: 13, m: 0, b: "버들골", what: "잔디 정리" }, { h: 16, m: 30, b: "정문", what: "화분 물 주기" }];
    case "catphoto": return [{ h: 9, m: 30, b: "자하연", what: "고양이 촬영" }, { h: 14, m: 0, b: "중앙도서관", what: "사진 고르기" }, { h: 17, m: 0, b: "버들골", what: "엽서 나눔" }];
    case "stargazer": return [{ h: 14, m: 0, b: "학생회관", what: "성도 모임" }, { h: 20, m: 0, b: "버들골", what: "별 관측" }, { h: 22, m: 0, b: "자운암", what: "능선 관측" }];
    case "menuchef": return [{ h: 10, m: 0, b: FOOD, what: "신메뉴 시식회" }, { h: 14, m: 0, b: "학생회관", what: "메뉴 설문" }, { h: 17, m: 0, b: FOOD, what: "저녁 준비" }];
    case "tourguide": return [{ h: 10, m: 0, b: "정문", what: "투어 모으기" }, { h: 13, m: 0, b: "자하연", what: "명소 해설" }, { h: 15, m: 30, b: "규장각", what: "규장각 해설" }];
    case "tutor": return [{ h: 10, m: 0, b: "중앙도서관", what: "수업 준비" }, { h: 14, m: 0, b: "학생회관", what: "후배 문제 봐 주기" }, { h: 17, m: 30, b: "정문", what: "저녁 과외" }];
    case "reporter": return [{ h: 10, m: 0, b: "자하연", what: "현장 취재" }, { h: 14, m: 0, b: "학생회관", what: "인터뷰" }, { h: 18, m: 0, b: "학생회관", what: "기사 마감" }];
    case "cheer": return [{ h: 8, m: 0, b: "정문", what: "등교 응원" }, { h: 14, m: 0, b: "버들골", what: "응원 연습" }, { h: 18, m: 0, b: "학생회관", what: "응원가 맞추기" }];
    case "lostfound": return [{ h: 9, m: 30, b: "학생회관", what: "분실물 정리" }, { h: 14, m: 0, b: "중앙도서관", what: "습득물 수거" }, { h: 17, m: 0, b: "학생회관", what: "주인 찾아 주기" }];
    case "busker": return [{ h: 13, m: 0, b: "자하연", what: "자하연 버스킹" }, { h: 15, m: 30, b: "학생회관", what: "새 곡 연습" }, { h: 17, m: 30, b: "버들골", what: "노을 공연" }];
    case "yaksuman": return [{ h: 6, m: 30, b: "약수정", what: "약수 받기" }, { h: 10, m: 0, b: "약수정", what: "쉼터 청소" }, { h: 14, m: 0, b: "버들골", what: "산책" }];
    default: return [{ h: 9, m: 0, b: L1, what: "수업" }, { h: 10, m: 30, b: L2, what: "수업" }, { h: 12, m: 0, b: "학생회관", what: "학식" }, { h: 13, m: 0, b: L2, what: "수업" }, { h: 15, m: 0, b: "중앙도서관", what: "공부" }, { h: 18, m: 0, b: FOOD, what: "저녁" }, { h: 19, m: 30, b: CLUB, what: "동아리" }, { h: 22, m: 30, b: DORM, what: "귀가" }];
  }
}
const pathCache = new Map();
function pathBetween(a, b) {
  const k = a.join() + ">" + b.join(); if (pathCache.has(k)) return pathCache.get(k);
  let pts = [a, b];
  try { if (G.astar && G.nearestNode) { const p = G.astar(G.nearestNode(a[0], a[1]), G.nearestNode(b[0], b[1])); if (p && p.length > 1) pts = [a, ...p.map(i => [G.NODES[i][0], G.NODES[i][1]]), b]; } } catch (e) {}
  let len = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); cum.push(len); }
  const r = { pts, cum, len }; if (pathCache.size > 300) pathCache.clear(); pathCache.set(k, r); return r;
}
function along(p, f) { const d = p.len * clamp(f, 0, 1); let i = 1; while (i < p.cum.length - 1 && p.cum[i] < d) i++; const s = p.cum[i] - p.cum[i - 1] || 1, t = (d - p.cum[i - 1]) / s;
  return [p.pts[i - 1][0] + (p.pts[i][0] - p.pts[i - 1][0]) * t, p.pts[i - 1][1] + (p.pts[i][1] - p.pts[i - 1][1]) * t, Math.atan2(p.pts[i][0] - p.pts[i - 1][0], p.pts[i][1] - p.pts[i - 1][1])]; }
/* 부재중 캐릭터가 한곳에 몰리지 않게: 날마다 바뀌는 고정 난수(모든 화면에서 같음)로
   일정 시각을 ±20분 흔들고, 일정 일부를 캠퍼스 아무 건물로 바꾸고, 머무는 자리도 넓게 흩는다. */
let spotPool = null;
function randomSpot(seed) {
  if (!spotPool) { spotPool = []; for (const b of G.B || []) { if (!b.inCampus) continue; const n = b.door != null && G.NODES[b.door]; spotPool.push({ at: n ? [n[0], n[1]] : [b.c[0], b.c[1]], b: b.label || b.name || "캠퍼스" }); } if (!spotPool.length) spotPool.push({ at: [G.GATE[0], G.GATE[1]], b: "정문" }); }
  return spotPool[seed % spotPool.length];
}
function poolOf(list) { const out = []; for (const b of list || []) { if (!b) continue; const n = b.door != null && G.NODES[b.door]; out.push({ at: n ? [n[0], n[1]] : [b.c[0], b.c[1]], b: b.label || b.name || "캠퍼스" }); } return out; }
let altPools = null;
function altSpot(name, role, r) {
  if (!altPools) altPools = { food: poolOf(G.FOODS), lib: poolOf(G.LIBS), lect: poolOf(G.LECTS), club: poolOf(G.CLUBS) };
  const pick = a => a && a.length ? a[(r >>> 4) % a.length] : null;
  if (name === "학생회관") return pick(altPools.food.length ? altPools.food : null);
  if (name === "중앙도서관") return pick(altPools.lib.length > 1 ? altPools.lib : altPools.lect);
  if (name === "행정관" && role !== "staff" && role !== "prof") return pick(altPools.lect);
  return null;
}
const ACRO = [45, 262];   // 아크로폴리스 광장 가운데(landmarks.js)
const WANDER = ["산책", "구경", "친구 기다리는 중", "사진 찍는 중", "쉬는 중", "길 찾는 중", "간식 먹는 중"];
let routeNodes = G.NODES, routeNodeCount = routeNodes?.length, roadsReady = window.Roads?.ready, routeMap = 0;
function wanderPoint(c, day, i, j, at) {
  if (j <= 0) return at;
  const q = hash(c.id + ":" + day + ":" + i + ":" + j);
  const angle = (q % 628) / 100, dist = 30 + (q >>> 10) % 80;
  let x = at[0] + Math.cos(angle) * dist, z = at[1] + Math.sin(angle) * dist;
  try {
    if (G.nearestNode) {
      const node = G.NODES[G.nearestNode(x, z)];
      if (node) [x, z] = node;
    }
  } catch (e) {}
  return Math.hypot(x - ACRO[0], z - ACRO[1]) < 60 ? at : [x, z];
}
function offlineState(c, tmin) {
  // roads.js가 부팅 중 인도와 횡단보도를 추가하면 새 그래프의 출입구와 보행로를 쓴다.
  if (routeNodes !== G.NODES || routeNodeCount !== G.NODES?.length || roadsReady !== window.Roads?.ready) {
    routeNodes = G.NODES; routeNodeCount = routeNodes?.length; roadsReady = window.Roads?.ready; routeMap++;
    pathCache.clear(); placeCache.clear(); spotPool = altPools = null;
  }
  const day = Math.floor(tmin / 1440);
  if (c._sday !== day || c._map !== routeMap || c._scheduleSource !== c.sched || c._scheduleRole !== c.role) {
    const base = c.sched && c.sched.length ? c.sched : defaultSched(c);
    c._sday = day; c._map = routeMap; c._scheduleSource = c.sched; c._scheduleRole = c.role;
    c._route = null;
    c._sch = base.map((s, i) => { const r = hash(c.id + ":" + day + ":" + i), jit = (r % 41) - 20;
      let at = place(s.b), b = s.b, what = s.what;
      // 학생회관, 중앙도서관, 행정관(아크로폴리스 둘레)으로 몰리지 않게: 같은 종류의 다른 건물로 날마다 흩는다
      const alt = altSpot(s.b, c.role, r);
      if (alt && (r % 100 < 92 || !at)) { at = alt.at; b = alt.b; }
      // 아크로폴리스(중앙도서관, 학생회관, 행정관 사이 광장) 70m 안에 모이지 않게: 교직원의 행정관 근무 말고는 다른 건물로
      if (at && Math.hypot(at[0] - ACRO[0], at[1] - ACRO[1]) < 70 && !(c.role === "staff" && s.b === "행정관")) { const sp = randomSpot(hash(c.id + "/a/" + day + "/" + i)); if (Math.hypot(sp.at[0] - ACRO[0], sp.at[1] - ACRO[1]) >= 70) { at = sp.at; b = sp.b; } }
      if (!at || r % 100 < 30) { const sp = randomSpot(hash(c.id + "/" + day + "/" + i)); at = sp.at; b = sp.b; what = WANDER[(r >>> 8) % WANDER.length]; }
      return { ...s, b, what, t: ((s.h * 60 + s.m + jit) + 1440) % 1440, at }; }).filter(s => s.at).sort((p, q) => p.t - q.t);
  }
  const sched = c._sch;
  if (!sched.length) { const sp = randomSpot(hash(c.id + "/" + day)); return { x: sp.at[0], z: sp.at[1], yaw: 0, mv: false, what: "산책" }; }
  const now = ((tmin % 1440) + 1440) % 1440;
  let i = -1; for (let k = 0; k < sched.length; k++) if (sched[k].t <= now) i = k;
  if (i < 0) i = sched.length - 1;
  const cur = sched[i];
  let route = c._route;
  if (!route || route.stop !== cur) {
    const prev = sched[(i - 1 + sched.length) % sched.length];
    route = c._route = { stop: cur, approach: pathBetween(prev.at, cur.at), seed: hash(c.id + ":" + day) };
  }
  const hh = route.seed, el = ((now - cur.t) + 1440) % 1440;
  const p = route.approach, travel = clamp(p.len / 75, 2, 25);   // 분당 75m
  if (el < travel && p.len > 8) { const [x, z, yaw] = along(p, el / travel); return { x, z, yaw, mv: true, what: cur.b + "로 가는 중" }; }
  const sleep = i === sched.length - 1 && (now >= 24 * 60 - 30 || now < sched[0].t) && /귀가|퇴근/.test(cur.what || "");
  if (sleep) { const ang = (hh % 628) / 100, r = 6 + (hh % 27); return { x: cur.at[0] + Math.cos(ang) * r, z: cur.at[1] + Math.sin(ang) * r, yaw: ang, mv: false, what: "💤 자는 중", sleep }; }
  // 머무는 동안에도 NPC처럼 돌아다닌다: 8~14분마다 근처(30~110m) 길 위의 다른 자리로 걸어갔다 잠깐 서 있다를 되풀이(모든 화면에서 같은 결정적 경로)
  const seg = 8 + (hh % 7), k = Math.floor(el / seg), into = el - k * seg;
  if (route.step !== k) {
    const from = route.step === k - 1 ? route.end : wanderPoint(c, day, i, k, cur.at);
    route.end = wanderPoint(c, day, i, k + 1, cur.at);
    route.walk = pathBetween(from, route.end);
    route.step = k;
  }
  const pw = route.walk, B = route.end, walkT = clamp(pw.len / 60, 0.5, seg * 0.7);
  if (into < walkT && pw.len > 3) { const [x, z, yaw] = along(pw, into / walkT); return { x, z, yaw, mv: true, what: `${cur.b} 근처에서 ${cur.what || "산책"}` }; }
  const ang = (hh % 628) / 100 + k;
  return { x: B[0] + Math.cos(ang) * 2, z: B[1] + Math.sin(ang) * 2, yaw: ang, mv: false, what: `${cur.b}에서 ${cur.what || "시간 보내는 중"}` };
}

/* ───────── 아바타 ───────── */
const AV = new Map();   // id -> avatar
const frameAvatars = new Set(), speakingAvatars = new Set();
const PEER_BODY_GRACE_MS = 30000;
let me = null;          // 내 공개 정보
const RING = new THREE.RingGeometry(0.55, 0.8, 24); RING.rotateX(-Math.PI / 2);
const RING_ON = new THREE.MeshBasicMaterial({ color: "#5ed37a", transparent: true, opacity: 0.85, depthWrite: false });
const RING_OFF = new THREE.MeshBasicMaterial({ color: "#9aa6b2", transparent: true, opacity: 0.45, depthWrite: false });
const ROLE_NAME = {
  student: "학부생", grad: "대학원생", prof: "교수", staff: "교직원", hiker: "등산객", driver: "셔틀 기사", cat: "고양이", cook: "학관 조리원", rider: "배달 라이더", guard: "캠퍼스 지킴이", duck: "자하연 오리", president: "총장", exchange: "교환학생", gosi: "고시생", alum: "동문", visitor: "견학생", resident: "동네 주민", pungsu: "풍수사",
  monk: "스님", pastor: "목사", rotc: "학군 사관후보생", butler: "캠퍼스 고양이 집사", librarian: "도서관 사서", squirrel: "관악산 다람쥐", creator: "캠퍼스 크리에이터", clicker: "광클의 달인", clubpres: "동아리 연합회장", gardener: "캠퍼스 정원사", catphoto: "길고양이 사진가", stargazer: "별 관측 동아리장", menuchef: "학식 메뉴 개발 셰프", tourguide: "캠퍼스 투어 가이드", tutor: "과외 선생", reporter: "관악당 기자", cheer: "응원단원", lostfound: "분실물 센터 지킴이", busker: "캠퍼스 버스커", yaksuman: "약수터 할아버지"
};
function subOf(c, st) { const r = c.roleName || ROLE_NAME[c.role] || ""; const yr = c.sid && /student|grad/.test(c.role) ? c.sid.slice(2, 4) + "학번 " : ""; return c.online ? `${yr}Lv ${c.lv || 1} ${r}${c.title && !(window.UIOpt && !UIOpt.titleOn()) ? ", " + c.title : ""}` : `💤 ${st && st.what ? st.what : "부재중"}`; }
// 역할에 맞는 몸: 고양이는 고양이 모델(앞 +x → +z로 돌려 감쌈), 사람은 꾸미기(custom.js) 차림이 있으면 그 모습, 없으면 색만 입힌 기본 몸
const lookKey = l => JSON.stringify(l || null);
function mkBody(c) {
  const A = window.ASSETS, nh = A && A.NONHUMAN && A.NONHUMAN[c.role];
  let g = null;
  if (nh) { g = new THREE.Group(); const m = nh.build(); m.rotation.y = nh.rotY || 0; m.scale.setScalar(nh.size); g.add(m); g.userData.disposePeer = nh.dispose; }
  else { try { g = window.Custom && Custom.avatar(c.look); } catch (e) {}
    if (!g) { g = G.person((c.look && c.look.body) || "#3f6fb5"); g.userData.basicPeer = true; } }
  g.userData.role = c.role; g.userData.lk = lookKey(c.look); return g;
}
function mkAvatar(c) {
  const root = new THREE.Group();
  const ring = new THREE.Mesh(RING, c.online ? RING_ON : RING_OFF); ring.position.y = 0.05; root.add(ring);
  root.visible = false;
  const a = { id: c.id, c, root, body: null, ring, label: null, labelKey: "", hideAt: 0, bub: null, bubText: "", bubUntil: 0, x: c.pos ? c.pos.x : 0, z: c.pos ? c.pos.z : 0, tx: 0, tz: 0, yaw: 0, ty: 0, mv: false, seen: 0, st: null };
  a.tx = a.x; a.tz = a.z; AV.set(c.id, a); return a;
}
function discardBody(body) {
  body.removeFromParent();
  if (body.userData.basicPeer) {
    // person()의 지오메트리는 전역에서 공유하고 재질만 이 사람 소유다.
    body.children.forEach(o => o.material.dispose());
  } else if (body.userData.rig) window.ASSETS.disposeCharacter(body);
  else body.userData.disposePeer?.(body);
}
function syncBody(a) {
  if (a.body && a.body.userData.role === a.c.role && a.body.userData.lk === lookKey(a.c.look)) return;
  if (a.body) discardBody(a.body);
  a.body = mkBody(a.c); a.body.rotation.y = a.yaw; a.root.add(a.body);
}
// 목록과 지도에는 모두 남긴다. 상세 모델은 가까이 왔을 때 만들고, 시야 밖에서는 장면 순회에서도 뺀다.
function releaseModel(a) {
  if (a.body) { discardBody(a.body); a.body = null; }
  if (a.label) { disposeLabel(a.label); a.label = null; a.labelKey = ""; }
}
function showAvatar(a, visible) {
  if (a.root.visible === visible) {
    if (!visible && a.body && performance.now() - a.hideAt >= PEER_BODY_GRACE_MS) releaseModel(a);
    return;
  }
  a.root.visible = visible;
  if (visible) {
    syncBody(a); G.scene.add(a.root); window.ASSETS?.resumePerson?.(a.body);
    if (a.label) G.updatePhotoLabel?.(a.label);
    if (a.bub) G.updatePhotoLabel?.(a.bub);
    if (a.bubText && a.bubUntil > performance.now() && !a.bub) drawBubble(a);
  } else {
    a.hideAt = performance.now(); window.Vehicles?.forgetAvatar?.(a);
    G.scene.remove(a.root); window.ASSETS?.forget?.(a.body);
  }
}
function disposeLabel(label) {
  window.Labels?.unregister?.("player",label);
  // 칭호 스프라이트의 재질과 텍스처는 Titles의 캐시가 소유한다.
  label.removeFromParent(); label.clear(); label.material.map.dispose(); label.material.dispose();
}
// 칭호는 titles.js가 등급 색 패로 이름표 위나 아래(look.acc의 칭호 자리)에 따로 단다(이름표의 자식이라 함께 숨고 보인다)
function setLabel(a) {
  const TT = window.Titles, tt = TT && TT.attach && a.c.online && a.c.title && !(window.UIOpt && !UIOpt.titleOn()) ? a.c.title : "", tp = tt ? TT.posOf(a.c.look) : "";
  const key = dname(a.c) + "|" + subOf(a.c, a.st) + "|" + tp + "|" + (tt ? 1 : 0); if (key === a.labelKey) return; a.labelKey = key;
  if (a.label) disposeLabel(a.label);
  const s = G.makeLabel(dname(a.c), tt ? subOf({ ...a.c, title: "" }, a.st) : subOf(a.c, a.st)); s.scale.multiplyScalar(0.42); s.position.y = 3.0; a.root.add(s); a.label = s;
  if (tt) try { TT.attach(s, tt, tp, true); } catch (e) {}
  window.Labels && Labels.register("player", s);
}
function drawBubble(a) {
  const s = G.makeLabel(a.bubText); s.scale.multiplyScalar(0.5); s.position.y = 4.4; a.root.add(s); a.bub = s;
}
function bubble(a, text, sec = 5) {
  if (!a) return;
  if (a.bub) { disposeLabel(a.bub); a.bub = null; }
  a.bubText = String(text).slice(0, 40); a.bubUntil = performance.now() + sec * 1000;
  speakingAvatars.add(a);
  if (a.root.visible) drawBubble(a);
}
function upsert(c) {
  if (!c || !c.id || (me && c.id === me.id)) return null;
  if (isBadName(c.name)) { removeAv(c.id); ghostForget(c.id); return null; }
  let a = AV.get(c.id); if (!a) a = mkAvatar(c); else a.c = { ...a.c, ...c };
  if (a.c.online) a.c._route = null;
  if (a.root.visible) syncBody(a);
  a.ring.material = a.c.online ? RING_ON : RING_OFF;
  if (c.pos && a.c.online) { a.tx = c.pos.x; a.tz = c.pos.z; if (!a.root.visible) { a.x = a.tx; a.z = a.tz; } }
  return a;
}
function removeAv(id) {
  const a = AV.get(id); if (!a) return; G.scene.remove(a.root); AV.delete(id);
  frameAvatars.delete(a); speakingAvatars.delete(a);
  window.Vehicles?.forgetAvatar?.(a); releaseModel(a);
  if (a.bub) disposeLabel(a.bub);
}
// 오래 켜 두면 다녀간 사람이 계속 쌓인다: 500명을 넘으면 오래전에 다녀간 부재중 캐릭터부터 지운다
function prune() {
  if (AV.size <= 500) return;
  const off = [...AV.values()].filter(a => !a.c.online).sort((a, b) => (a.c.lastSeen || 0) - (b.c.lastSeen || 0));
  for (const a of off.slice(0, AV.size - 400)) removeAv(a.id);
}

/* ───────── 연결 ───────── */
let ws = null, status = "off", backoff = 1500, retryT = 0, connT = 0, wakeT = 0, welcomed = false, lastSendP = 0, lastP = null, boss = null, meetup = null, board = [], total = 0;
let myCh = 0, chans = [], notice = null, switching = false, presOk = false, presWait = null;
let viewUpdates = false, requestedSaveId = null;
let SV = 1, lastRecv = 0, pingAt = 0, reauthAt = 0, sentMv = 0, holdSave = false, wantToast = false, pendingDiary = null;
const chatLog = [], asked = new Map();
function setStatus(s) { status = s; fire("status", s); renderChip(); }
function send(o) { if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(o)); return true; } catch (e) {} } return false; }
// The rest of the game can query shared seats before a supported multiplayer login.
const noRide=()=>null,noAction=()=>false;
const rides={enabled:noAction,cars:()=>[],get:noRide,mine:noRide,ownId:noRide,seatOf:noRide,meshOf:noRide,nearby:noRide,
  request:noAction,hit:noAction,reportCrime:noAction,patrolSpawn:noRide,patrolPose:noAction,patrolRemove:noAction,patrolHit:noAction};
const rideContext={G,send,hidden:()=>gpsHidden(),invalidate:()=>{lastP=null;},
  actor:id=>id&&(id===me?.id?G.P.obj:AV.get(id)?.body),
  exitAvatar(id,car,side){
    const a=AV.get(id),x=car.x+side*2*Math.cos(car.yaw),z=car.z-side*2*Math.sin(car.yaw);
    if(a){Object.assign(a,{x,z,tx:x,tz:z,r:0,mv:false,vx:0,vz:0});}
    return {x,z};
  }};
let rideSupport=false,loadingRides=false,rideRetryMs=1500,quadrupedSupport=false,droneSupport=false;
function syncRideSession(supported){
  rideSupport=supported&&!!me?.id;
  if(!rides.connect&&rideSupport&&window.createNetworkRides)Object.assign(rides,window.createNetworkRides(rideContext));
  if(rides.connect){rides.connect(rideSupport,me?.id,myCh);return;}
  if(!rideSupport||loadingRides)return;
  loadingRides=true;
  const script=document.createElement("script");
  script.src="net-rides.js";
  // A cold download may finish after a reconnect or channel switch. Sync the current session.
  script.onload=()=>{
    if(!window.createNetworkRides){script.onerror();return;}
    script.remove();loadingRides=false;rideRetryMs=1500;syncRideSession(rideSupport);
  };
  script.onerror=()=>{
    script.remove();
    setTimeout(()=>{loadingRides=false;syncRideSession(rideSupport);},rideRetryMs);
    rideRetryMs=Math.min(30000,rideRetryMs*2);
  };
  document.head.append(script);
}
function connect() {
  clearTimeout(retryT);
  if (ws) return;
  const url = serverURL(); if (!url) { setStatus("off"); return; }
  if (document.hidden) { setStatus("retry"); return; }      // 가려진 탭은 다시 붙지 않는다. 돌아오면 붙는다(visibilitychange)
  setStatus("connecting");
  let sock; try { sock = new WebSocket(url); } catch (e) { setStatus("off"); return; }
  ws = sock;
  clearTimeout(connT);
  connT = setTimeout(() => { if (ws === sock && !welcomed) lost(sock); }, 10000);   // 10초 안에 welcome이 안 오면 끊고 다시 시도(모바일 먹통 소켓 방지)
  sock.onopen = () => { if (ws !== sock) return; lastRecv = performance.now(); pingAt = 0; send({ t: "hello", v: 4, view: 1, cars: 1, tok: ST.tok || null, ch: ST.ch || 0 }); };
  sock.onmessage = ev => { if (ws !== sock) return; lastRecv = performance.now(); if (ev.data === "pong") return; let m; try { m = JSON.parse(ev.data); } catch (e) { return; } try { handle(m); } catch (e) { console.warn("net", m && m.t, e); } fire("msg", m); };   // "msg": 덧붙인 모듈(net-fun.js)이 서버 메시지를 같이 받는다
  sock.onclose = () => lost(sock);
  sock.onerror = () => {};
}
function lost(sock) {
  if (ws !== sock) return;
  clearTimeout(connT); clearTimeout(wakeT);
  ws = null; welcomed = false; syncRideSession(false); sock.onclose = sock.onmessage = null; try { sock.close(); } catch (e) {}
  for (const a of AV.values()) if (a.c.online) { a.c.online = false; a.ring.material = RING_OFF; }
  fire("players", players());
  if (switching) { switching = false; clearTimeout(retryT); retryT = setTimeout(connect, 200); return; }   // 채널을 옮기는 중
  if (status === "kicked" || status === "off") return;
  setStatus("retry");
  // 다시 붙기: 1.5초부터 점점 늘려 최대 5분, 모두가 한꺼번에 몰리지 않게 조금씩 어긋나게
  retryT = setTimeout(connect, backoff * (0.7 + Math.random() * 0.6)); backoff = Math.min(300000, backoff * 1.8);
}
// 살아 있는지 확인: 30초마다 "ping". 지난번 ping 뒤로 아무 소식이 없으면 끊긴 것으로 보고 다시 붙는다.
// (Cloudflare에서는 이 ping에 서버를 깨우지 않고 답한다. 옛 서버(v1, v2)는 ping을 모르므로 보내지 않는다.)
setInterval(() => {
  if (!ws) return;
  if (ws.readyState !== 1 || !welcomed) { if (performance.now() - (lastRecv || 0) > 12000) lost(ws); return; }
  if (SV < 3) return;
  if (pingAt && lastRecv < pingAt) return lost(ws);
  pingAt = performance.now(); try { ws.send("ping"); } catch (e) { lost(ws); }
}, 30000);
function wakeCheck() {
  if (document.hidden || status === "kicked" || status === "off") return;
  if (!ws) { if (status === "retry") { backoff = 1500; clearTimeout(retryT); retryT = setTimeout(connect, 200); } return; }
  if (ws.readyState > 1) { lost(ws); backoff = 1500; clearTimeout(retryT); retryT = setTimeout(connect, 200); return; }
  if (ws.readyState === 1 && welcomed && SV >= 3 && performance.now() - lastRecv > 10000) {
    const sock = ws, p0 = performance.now(); pingAt = p0;
    try { sock.send("ping"); } catch (e) { lost(sock); return; }
    clearTimeout(wakeT);
    wakeT = setTimeout(() => { if (ws === sock && lastRecv < p0) { backoff = 1200; lost(sock); } }, 3500);
  }
}
addEventListener("visibilitychange", () => { if (!document.hidden) wakeCheck(); });
addEventListener("pageshow", () => wakeCheck());
addEventListener("online", () => { backoff = 1500; wakeCheck(); });
function reconnectHere() { if (ws) return; backoff = 1500; status = "retry"; connect(); }

function handle(m) {
  switch (m.t) {
    case "car": rides.receive?.(m); break;
    case "welcome": {
      clearTimeout(connT); welcomed = true; backoff = 1500; viewUpdates = m.view === 1;
      for (const a of AV.values()) a.outOfView = false;
      SV = m.v || 1; if (m.now) skew = m.now - Date.now();
      clockSync();
      const changedIdentity = me && me.id !== m.you?.id;
      if (changedIdentity || (myCh && myCh !== (m.ch || 1))) { chatLog.length = 0; renderChat(); }
      if (changedIdentity) { presOk = false; requestedSaveId = null; }
      me = m.you || null; // 명단을 갱신할 때 방금 떠난 캐릭터도 분신으로 등록한다.
      total = m.total; board = m.top || []; boss = m.boss; meetup = m.meetup; myCh = m.ch || 1; chans = m.chans || []; setNotice(m.notice); lastP = null; sentMv = 0;
      if (m.you) { if (m.you.presOk) presOk = true; blocks = new Set(m.you.blocks || []); for (const id of ST.muted) if (!blocks.has(id)) { blocks.add(id); send({ t: "block", id }); } ST.muted = []; saveST(); }
      for (const c of m.chars || []) upsert(c);
      ghostSync(m.chars || []);
      for (const x of m.chat || []) if (!chatLog.some(y => !y.sys && y.id === x.id && y.at === x.at)) pushChat(x, true);
      prune();
      if (me) { removeAv(me.id); remember(me); setStatus("online"); closeLobby(); afterLogin(m); ghostFlush(); }
      else { setStatus("guest"); if (!ST.dismissed) lobbyWhenReady(); }
      quadrupedSupport=m.cars===1&&m.quadruped===1;droneSupport=m.cars===1&&m.drone===1;
      syncRideSession(m.cars===1);
      fire("players", players()); fire("board", board); fire("channels", { ch: myCh, list: chans }); renderEvent(); break;
    }
    case "login": ST.tok = m.tok; ST.lastUp = 0; ST.dismissed = 0; saveST(); G.toast(`${m.name}(${m.sid}) 불러오는 중…`);
      if (!send({ t: "hello", v: 4, view: 1, cars: 1, tok: m.tok, ch: ST.ch || myCh || 0 })) setTimeout(() => { if (!send({ t: "hello", v: 4, view: 1, cars: 1, tok: m.tok, ch: ST.ch || myCh || 0 })) connect(); }, 800);
      break;
    case "created": ST.tok = m.tok; ST.name = m.you.name; ST.lastUp = 0; ST.cur = m.you.id; saveST(); me = m.you; holdSave = false;
      if (m.ch && m.ch !== myCh) {
        myCh = m.ch; boss = m.boss || null; chatLog.length = 0; renderChat();
        for (const line of m.chat || []) pushChat(line, true);
        renderEvent();
      } else if (m.boss) boss = m.boss;
      if (m.chans) { chans = m.chans; fire("channels", { ch: myCh, list: chans }); }
      syncRideSession(m.cars===1);
      remember(me, m.tok);
      for (const c of m.chars || []) upsert(c); if (m.total) total = m.total;
      setStatus("online"); closeLobby(); G.toast(`${me.name}(으)로 관악 월드에 들어왔어요`); saveNow(true); recoveryCard(true); fire("players", players()); break;
    case "kicked": syncRideSession(false); setStatus("kicked"); G.toast("다른 탭이나 기기에서 접속해서 이 화면의 연결을 쉬어요. 🌐를 누르면 여기서 다시 접속해요."); break;
    case "conflict": onConflict(m); break;
    case "sidCheck": { const el = $("net-sidhint"); if (el && m.sid === ($("net-ownsid") || {}).value) { el.textContent = m.ok ? "쓸 수 있는 학번이에요" : (m.err || "쓸 수 없는 학번이에요"); el.className = m.ok ? "ok" : "bad"; } break; }
    case "names": { const el = $("net-namehint"); if (el && m.name === ($("net-name") || {}).value) { el.textContent = m.ok ? (m.dup ? `같은 이름이 ${m.dup}명 있어요. 학번으로 구분되니 써도 돼요` : "쓸 수 있는 이름이에요") : (m.err || "쓸 수 없는 이름이에요"); el.className = m.ok ? "ok" : "bad"; } break; }
    case "err":
      if (m.code === "bad_token" || m.code === "banned") { ST.chars = (ST.chars || []).filter(x => x.tok !== ST.tok); delete ST.tok; saveST(); }
      if (m.code === "no_char" && ST.tok && Date.now() - reauthAt > 5000) { reauthAt = Date.now(); send({ t: "hello", v: 4, view: 1, cars: 1, tok: ST.tok, ch: ST.ch || myCh || 0 }); break; }
      if (m.code === "bye" || m.code === "full") backoff = Math.max(backoff, 20000);
      { const sh = /sid/.test(m.code) && $("net-sidhint"), el = sh || $("net-namehint") || $("net-mehint"); if (el && $("net-lobby") && !$("net-lobby").hidden) { el.textContent = m.msg; el.className = "bad"; } else if (m.code !== "slow" && m.code !== "no_char") G.toast(m.msg); else if (wantToast) { wantToast = false; G.toast(m.msg); } }
      break;
    case "join": { fire("event", { t: "join", name: m.char.name, fresh: !!m.fresh, sameCh: (m.char.ch || 1) === myCh, at: Date.now() }); const a = upsert(m.char); if (a) { a.c.online = true; a.outOfView = viewUpdates; a.ring.material = RING_ON; } if (m.char.id !== (me && me.id) && (m.char.ch || 1) === myCh && !isBlocked(m.char.id)) sys(`${m.char.name}님이 ${m.fresh ? "처음 " : ""}접속했어요`, true); bumpChan(m); fire("players", players()); break; }
    case "leave": { const a = upsert(m.char); if (a) { a.c.online = false; a.c.ch = 0; a.ring.material = RING_OFF; } bumpChan(m); fire("players", players()); break; }
    case "char": upsert(m.char); fire("players", players()); break;
    case "p": onPos(m.id, m.x, m.z, m.y, m.mv, m.r, m.in, m.vx, m.vz); break;
    case "ps":
      // 휴면 복귀 때는 근처 목록을 다시 맞춘다. 시야를 떠나도 접속 상태와 마지막 위치는 명단에 남긴다.
      if (viewUpdates && m.sync) for (const a of AV.values()) if (a.c.online) a.outOfView = true;
      if (viewUpdates && m.out) for (const id of m.out) { const a = AV.get(id); if (a) a.outOfView = true; }
      for (const q of m.a || []) if (Array.isArray(q)) onPos(q[0], q[1], q[2], q[3], q[4], q[5], q[6] || null, q[7], q[8]);
      break;
    case "chat": if (isBlocked(m.id)) return; pushChat(m); bubble(AV.get(m.id), m.m); break;
    case "chatClear": chatLog.length = 0; renderChat(); sys("🧹 2시간 정기 채팅창 새로고침이 완료되었어요."); break;
    case "emote": onEmote(m); break;
    case "visit": if (m.k === "note") G.toast(`✉️ ${m.by}님의 쪽지: ${m.m}`); else if (m.k === "like") G.toast(`♥ ${m.by}님이 하트를 보냈어요`); else if (m.k === "hi") G.toast(`👋 ${m.by}님이 인사했어요`); break;
    case "ok": G.toast(m.msg); break;
    case "saved": if (m.at) { ST.lastUp = m.at; saveST(); } if (wantToast) { wantToast = false; G.toast("☁️ 서버에 저장했어요"); } break;
    case "board": board = m.top; fire("board", board); break;
    case "boss": boss = m.boss; renderEvent(); sys(`⚔️ 공동 보스 '${boss.name}' 출현! ${boss.spot}로 모여라`); fire("event", { t: "bossUp", name: boss.name, k: boss.k, spot: boss.spot, at: Date.now() }); break;
    case "bossHp": if (boss && boss.id === m.id) { boss.hp = m.hp; boss.max = m.max; renderEvent(); if (m.by && m.by !== (me && me.name) && bossAv && BFX()) try { BFX().hit(bossAv, m.d || 1); } catch (e) {} } break;
    case "bossDown": onBossDown(m); break;
    case "bossEnd": if (boss && boss.id === m.id) { sys(`'${boss.name}'이(가) 사라졌다…`); fire("event", { t: "bossEnd", name: boss.name, spot: boss.spot, at: Date.now() }); boss = null; renderEvent(); } break;
    case "meetup": meetup = m.meetup; renderEvent(); sys(`⚡ 번개 모임: ${meetup.spot}에서 10분 동안!`); fire("event", { t: "meetup", spot: meetup.spot, at: Date.now() }); break;
    case "meetupEnd": onMeetupEnd(m); break;
    case "notice": setNotice(m.notice, true); break;
    case "blocks": blocks = new Set(m.blocks || []); if (m.msg) G.toast(m.msg); nearKey = ""; fire("players", players()); break;
    case "reported": G.toast(m.msg); break;
    case "presKey": { if (m.ok) { presOk = true; if (me) me.presOk = true; } const w = presWait; presWait = null; if (w) w(m); else G.toast(m.msg); fire("president", { ok: !!m.ok, msg: m.msg }); break; }
    case "renamed": me = { ...me, ...m.you }; ST.name = me.name; remember(me); G.toast(`이름을 '${me.name}'(으)로 바꿨어요`); if (!lob.hidden) lobbyMe(); break;
    case "sidSet": me = { ...me, ...m.you }; remember(me); G.toast(`${sidLabel(me)}을 ${me.sid}(으)로 바꿨어요`); if (!lob.hidden) lobbyMe(); break;
    case "deleted": { const id = me && me.id; delete ST.tok; ST.chars = (ST.chars || []).filter(x => x.id !== id); ST.dismissed = 0; saveST(); G.toast(m.msg || "캐릭터를 지웠어요"); setTimeout(() => location.reload(), 1200); break; }
    case "gone": removeAv(m.id); ghostForget(m.id); fire("players", players()); break;
    case "chans": chans = m.list || chans; fire("channels", { ch: myCh, list: chans }); if (!lob.hidden && me) lobbyMe(); break;
  }
}

/* 다른 사람 위치 받기. 속도(vx, vz)가 오면 그대로, 없으면(옛 서버) 지난 위치와의 차이로 어림해서
   다음 위치가 올 때까지 이어 그린다(데드 레코닝, loop의 a.tx + a.vx * 지난 시간, 최대 1초). */
function onPos(id, x, z, y, mv, r, inside, vx, vz) {
  const a = AV.get(id), t = performance.now();
  if (!a) { // 목록에 없던 사람: 누구인지 한 번 물어본다
    if (me && id !== me.id && t - (asked.get(id) || -1e9) > 10000) { if (asked.size > 200) asked.clear(); asked.set(id, t); send({ t: "who", id }); }
    return; }
  if (typeof x !== "number" || typeof z !== "number") return;
  if (!a.c.online) { a.c.online = true; a.c._route = null; a.ring.material = RING_ON; fire("players", players()); }
  a.outOfView = false;
  mv = !!mv;
  if (mv && typeof vx === "number") { a.vx = vx; a.vz = vz || 0; }
  else if (mv && a.mv && a.pAt) { const dt = (t - a.pAt) / 1000; if (dt > 0.08 && dt < 3) { a.vx = clamp((x - a.tx) / dt, -40, 40); a.vz = clamp((z - a.tz) / dt, -40, 40); } }
  else { a.vx = 0; a.vz = 0; }
  if (!mv) { a.vx = 0; a.vz = 0; }
  a.tx = x; a.tz = z; a.pAt = t; a.mv = mv; a.r = r | 0; if (y != null) a.ty = y; a.c.inside = inside || null; a.seen = t; a.c.pos = { x, z };
  if (!a.root.visible) { a.x = x; a.z = z; }
}

/* ───────── 로그인 뒤: 세이브 동기화, 부재중 일기 ───────── */
const RS = () => window.RPGSave || null;
// 서버 세이브에 넣지 않는 것. field-v: 현장(GPS) 모드 기록에는 실제로 걸은 좌표가 들어 있어 서버로 보내지 않는다(이 기기에만 둔다).
const LS_SKIP = /claude|net|audio|key|field-v\d/i;
const lsMine = k => /^gwanak/.test(k) && !LS_SKIP.test(k);
function lsBundle() {
  const o = {}; let full = true;
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!lsMine(k)) continue; o[k] = localStorage.getItem(k); } } catch (e) { full = false; }
  // 너무 크면 큰 것부터 뺀다
  let s = JSON.stringify(o); while (s.length > 80000) { const big = Object.keys(o).sort((a, b) => o[b].length - o[a].length)[0]; if (!big) break; delete o[big]; full = false; s = JSON.stringify(o); }
  return { o, full };
}
function myLook() { let cl = null, av = null; try { cl = window.Custom && Custom.pub(); } catch (e) {} try { av = window.CampusAvatar && CampusAvatar.netLook(); } catch (e) {} return (cl || av) ? Object.assign({}, ST.look || {}, cl || {}, av || {}) : (ST.look || null); }
/* 실제 위치 연동(field-link.js, GPS로 아바타가 움직임) 중에는 게임 속 위치가 곧 진짜 위치다.
   그래서 연동 중에는 위치를 서버로 보내지 않는다(다른 사람에게는 연동을 켜기 전 자리에 서 있는 것으로 보인다).
   본인이 로비에서 「실제 위치 보이기」를 켰을 때만 보낸다(ST.shareGps). */
const gpsOn = () => { try { return !!(window.FieldLink && window.FieldLink.gps && window.FieldLink.gps.on); } catch (e) { return false; } };
const gpsHidden = () => gpsOn() && !ST.shareGps;
let gpsTold = false, gpsWas = false;
const shownPos = () => { const P = G.P; if (!gpsHidden()) return { x: P.x, z: P.z }; const q = lastP || (me && me.pos) || null; return q ? { x: q.x, z: q.z } : null; };
// 랭킹 1위(scores.js Scores.crown())면 공개 칭호 앞에 👑. 서버는 칭호 글자만 받으므로 바꿀 것이 없다
function crownT(t) { let c = false; try { c = !!(window.Scores && Scores.crown && Scores.crown()); } catch (e) {} t = String(t || "").replace(/^👑 ?/, ""); return c ? ("👑 " + t).trim() : t; }
function myPub() {
  let pr = {}; try { pr = (RS() && RS().presence()) || {}; } catch (e) {}
  const P = G.P;
  return { role: pr.role, roleName: pr.roleName, rank: pr.rank, level: pr.level, title: crownT(pr.title), sched: pr.sched, xp: (window.__rpg || {}).xp,
    pos: shownPos() || undefined, look: myLook() };
}
/* 서버에 저장. force = 사용자가 직접 누른 저장(바뀐 게 없어도, 서버 것이 더 새로워도 덮어쓴다).
   자동 저장은 (1) 탭이 보이고 (2) 최근에 조작이 있었고 (3) 진행이 실제로 바뀌었을 때만 보낸다. */
let saveSig = "", lastAct = Date.now(), lastSaveAt = 0;
for (const t of ["keydown", "pointerdown", "touchstart"]) addEventListener(t, () => { lastAct = Date.now(); }, { passive: true, capture: true });
function saveNow(force) {
  if (!me || !welcomed) return false;
  if (holdSave && !force) return false;
  if (holdSave && force && localStorage.getItem(PENDING)) { G.toast(IL.L("서버 세이브 복구 후 저장해 주세요", "Finish restoring your server save before saving")); return false; }
  const started = !window.__rpg || window.__rpg.started !== false;
  if (!started && !force) return false;
  let rpg = null; try { rpg = RS() ? RS().collect() : null; } catch (e) {}
  if (started && (!rpg || !rpg.character)) { if (force) G.toast(IL.L("진행을 읽지 못해 저장하지 않았어요", "Couldn't read your progress, so nothing was saved")); return false; }
  // 실제 위치를 숨기는 중이면 세이브 안의 위치도 마지막으로 보낸 자리로 바꿔 넣는다(진짜 좌표를 서버에 남기지 않는다)
  if (rpg && rpg.character && gpsHidden()) { const q = shownPos(); if (q) rpg = { ...rpg, character: { ...rpg.character, pos: { x: +q.x.toFixed(1), z: +q.z.toFixed(1) } } }; else return false; }
  const ls = lsBundle();
  const blob = { kind: "bundle", v: 1, at: Date.now(), dev: ST.dev, rpg, ls: ls.o, lsFull: ls.full };
  // 바뀐 게 있는지: 저장 시각, 게임 시계처럼 저절로 변하는 값은 빼고 비교한다
  let sig = ""; try { sig = String(hash(JSON.stringify([rpg && { ...rpg, savedAt: 0, game: 0 }, ls.o]))); } catch (e) {}
  if (!force && sig && sig === saveSig) return false;
  if (!force && saveDelay() > 0) return false;
  let s = JSON.stringify(blob); if (s.length > 92000) { blob.ls = {}; blob.lsFull = false; s = JSON.stringify(blob); }
  // 아직 역할을 고르지 않았으면(게임 시작 전) 공개 정보만 보낸다. 빈 진행으로 서버 세이브를 덮지 않는다.
  const ok = send(started ? { t: "save", blob: s, pub: myPub(), base: ST.lastUp || 0, force: force ? 1 : 0 } : { t: "save", pub: myPub() });
  if (ok) {
    saveSig = sig; lastSaveAt = Date.now();
    // 탭을 닫거나 새로 고칠 때(pagehide, visibilitychange) 보낸 저장은 서버의 "saved" 응답을 받기 전에 창이 닫히므로,
    // 이 기기에서 방금 올린 시각과 캐릭터를 먼저 기록해 두어 다시 열었을 때 가짜 세이브 충돌이 뜨지 않게 한다.
    if (started) { ST.lastUp = srvNow(); ST.cur = me.id; saveST(); }
    if (force) { holdSave = false; wantToast = true; }
  }
  else if (force) G.toast("서버에 연결돼 있지 않아요");
  return ok;
}
function saveDelay() { return 8500 - (Date.now() - lastSaveAt); }
function autoSave() { if (document.hidden || Date.now() - lastAct > 3 * 60e3 || document.getElementById("gm-title")) return false; return saveNow(); }   // 시작 화면에서는 올리지 않는다(뒤에서 시작된 판이 서버 세이브를 덮지 않게)
function applyBlob(str, at) {
  let b; try { b = JSON.parse(str); } catch (e) { return G.toast("세이브를 읽지 못했어요"); }
  try {
    // 이 기기에 남아 있던 다른 캐릭터의 진행이 섞이지 않게, 서버 세이브에 없는 것은 지운다(세이브가 온전할 때만)
    if (b.lsFull) { const drop = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (lsMine(k) && !(k in (b.ls || {}))) drop.push(k); } for (const k of drop) localStorage.removeItem(k); }
    for (const [k, v] of Object.entries(b.ls || {})) if (lsMine(k)) localStorage.setItem(k, v);
    if (b.rpg) { const j = JSON.stringify(b.rpg); localStorage.setItem(PENDING, j); localStorage.setItem("gwanak.rpg.v2.auto", j); }
  } catch (e) {}
  holdSave = true;              // 새로 고침 전에 옛 진행을 다시 올리지 않게
  ST.lastUp = at || ST.lastUp || Date.now(); if (me) ST.cur = me.id; saveST();
  // 페이지 전체 새로 고침 없이 바로 적용할 수 있으면 그 자리에서 불러온다(로딩 화면 튕김 방지)
  if (b.rpg) {
    const tryApply = (n) => {
      if (RS() && RS().apply) {
        try {
          if (RS().apply(b.rpg, { keepTime: true }) === true) {
            try { localStorage.removeItem(PENDING); } catch (e) {}
            holdSave = false;
            // 페이지가 유지돼도 칭호 수치와 착용 외형은 불러온 캐릭터를 따른다.
            try { globalThis.Titles?.restoreLedger?.(b.ls, b.lsFull); } catch (e) { console.warn("[Titles]", e); }
            try { globalThis.CampusAvatar?.restoreLook?.(b.lsFull ? null : Object.keys(b.ls || {})); } catch (e) { console.warn("[CampusAvatar]", e); }
            G.toast("☁️ 서버 세이브를 불러왔어요"); return;
          }
        } catch (e) {}
      }
      if (n < 12) { setTimeout(() => tryApply(n + 1), 250); return; }
      G.toast(IL.L("☁️ 서버 세이브 적용 실패: 자동 서버 저장을 멈췄어요. 관악에서 다시 불러와 주세요.", "☁️ Couldn't apply your server save, so auto-save is paused. Please reload in Gwanak."));
    };
    tryApply(0); return;
  }
  holdSave = false;
}
/* 새로 고침 뒤, 서버에서 받아 둔 진행을 게임에 넣는다.
   RPG 모듈이 준비되기 전에는 apply가 실패하므로(예외) 될 때까지 다시 해 본다. 실패했다고 받아 둔 진행을 버리지 않는다.
   끝내 안 되면 로컬 자동 저장 칸에 같은 진행이 들어 있으므로 역할 고르기 화면의 "이어하기"로 이어 갈 수 있다. */
function applyPending() {
  let p = null; try { p = JSON.parse(localStorage.getItem(PENDING) || "null"); } catch (e) {}
  if (!p) return; holdSave = true;
  const done = () => { try { localStorage.removeItem(PENDING); } catch (e) {} };
  const release = () => { if (window.__rpg && window.__rpg.started) holdSave = false; else setTimeout(release, 1000); };   // 게임이 시작돼야 저장을 다시 연다
  const tryIt = (n) => {
    let r; try { r = RS() && RS().apply ? RS().apply(p, { keepTime: true }) : undefined; } catch (e) { r = undefined; if (n === 0 || n === 239) console.warn("net: 세이브 적용 대기", e && e.message); }
    if (r === true) { done(); G.toast("☁️ 서버 세이브를 불러왔어요"); return release(); }
    if (r === false || n >= 240) { G.toast("☁️ 서버 세이브 적용 실패: 자동 서버 저장을 멈췄어요. 관악에서 다시 불러와 주세요."); return; }
    setTimeout(() => tryIt(n + 1), 500);
  };
  tryIt(0);
}
// 게임 카드(역할 고르기 등)를 덮어쓰지 않게, 게임을 시작했고 카드가 닫혀 있을 때 실행한다
function whenPlaying(fn, wait = 2500) {
  const epoch = loginN, go = n => { if (epoch !== loginN) return; const st = !window.__rpg || window.__rpg.started !== false;
    if (st && $("card").hidden) fn(); else if (n < 900) setTimeout(() => go(n + 1), 1000); };
  setTimeout(() => go(0), wait);
}
let loginN = 0;
function afterLogin(m) {
  const you = m.you; pendingDiary = m.diary || null; loginN++;
  if (requestedSaveId === you.id) {
    requestedSaveId = null;
    if (you.save) { applyBlob(you.save, you.saveAt); return; }
  }
  const diarySoon = () => whenPlaying(() => { const d = pendingDiary; pendingDiary = null; showDiary(d); });
  // 서버 세이브와 이 기기의 진행 중 어느 쪽을 쓸지 정한다.
  //  - 이 기기가 올린 세이브면(탭을 닫으며 올린 마지막 저장 포함) 그대로 이어 간다. 묻지 않는다.
  //  - 다른 기기에서 더 새로 저장했으면 묻는다. 고르기 전에는 자동 저장을 멈춘다(새 진행을 옛 진행으로 덮지 않게).
  //  - 이 기기에 이 캐릭터의 진행이 없으면(새 기기, 다른 캐릭터를 하던 기기) 묻지 않고 서버 것을 불러온다.
  let sb = null; if (you.save) try { sb = JSON.parse(you.save); } catch (e) {}
  const pending = !!localStorage.getItem(PENDING), mineHere = ST.cur === you.id || (!ST.cur && !!(sb && sb.dev && sb.dev === ST.dev));
  const ours = !!(sb && sb.dev && sb.dev === ST.dev);
  let local = false; try { local = !!(window.__rpg && window.__rpg.started) || !!(RS() && RS().list().some(x => !x.empty)); } catch (e) {}
  if (sb && !pending && !ours && (!mineHere || you.saveAt > (ST.lastUp || 0) + 5000)) {
    holdSave = true;
    if (!local || (!mineHere && ST.cur)) { G.toast("☁️ 서버에 저장된 진행을 불러와요…"); setTimeout(() => applyBlob(you.save, you.saveAt), 600); }
    else whenPlaying(() => {
      const lv = sb.rpg && sb.rpg.character ? sb.rpg.character.level : (you.lv || "?"), d = new Date(you.saveAt);
      G.cardOpen("☁️ 서버 세이브", you.name, `<p>${E(d.toLocaleString("ko-KR"))}에 저장된 진행(Lv ${E(lv)})이 서버에 있어요. ${mineHere ? "이 기기의 진행보다 새로워요." : "이 기기에서 하던 진행과 달라요."}</p><p>고르기 전까지는 서버에 자동 저장하지 않아요.</p>`);
      G.act("서버 세이브 불러오기", () => { G.closeCard(); applyBlob(you.save, you.saveAt); }, true);
      G.act("이 기기 진행 유지", () => { G.closeCard(); ST.lastUp = you.saveAt; ST.cur = you.id; saveST(); saveNow(true); diarySoon(); });
    }, 800);
  } else {
    if (!pending) holdSave = false;
    if (ST.cur !== you.id || (you.saveAt && (ours || !ST.lastUp || you.saveAt > ST.lastUp))) { ST.cur = you.id; if (you.saveAt) ST.lastUp = you.saveAt; saveST(); }
    setTimeout(() => saveNow(), 4000); diarySoon();
  }
  G.toast(`🌐 ${you.name}님 접속, 지금 ${m.online}명`);
}
function onConflict(m) {
  if (holdSave) return; holdSave = true;
  G.cardOpen("☁️ 서버 세이브", me && me.name, `<p>다른 기기에서 더 새로 저장한 진행이 서버에 있어요. 어느 쪽을 남길까요?</p>`);
  G.act("서버 것 불러오기", () => {
    G.closeCard(); requestedSaveId = me?.id;
    if (viewUpdates && send({ t: "hello", v: 4, view: 1, cars: 1, tok: ST.tok, ch: ST.ch || myCh || 0 })) return;
    if (ws) lost(ws); else reconnectHere();
  }, true);
  G.act("이 기기 진행으로 덮어쓰기", () => { G.closeCard(); ST.lastUp = m.saveAt || ST.lastUp; saveST(); const wait = Math.max(200, 8200 - (Date.now() - lastSaveAt)); setTimeout(() => saveNow(true), wait); });
}
function showDiary(d) {
  if (!d || !me) return;
  // 한 번 받은 일기는 다시 받지 않는다. 받았다고 서버에 알려야 서버가 인사, 쪽지를 지운다.
  ST.dz = ST.dz || {}; const got = ST.dz[me.id] || 0;
  ST.dz[me.id] = d.to; saveST(); send({ t: "diaryAck", to: d.to });
  if (d.from < got) return;
  const lines = d.lines.map(l => ", " + l.m), rw = d.reward || {};
  const note = `${d.hours || rw.hours}시간 동안 비운 사이, 내 캐릭터는 캠퍼스에서 이렇게 지냈어요.\n` + lines.join("\n") + `\n걸음 ${rw.steps || 0}보`;
  if (RS() && RS().grant) { try { RS().grant({ xp: rw.xp || 0, money: rw.money || 0, note, title: "부재중 일기" }); return; } catch (e) { console.warn(e); } }
  G.cardOpen("📔 부재중 일기", me && me.name, `<p>${E(rw.hours)}시간 동안 비운 사이 내 캐릭터의 하루</p><ul style="margin:6px 0 0 16px;padding:0">${d.lines.map(l => `<li>${E(l.m)}</li>`).join("")}</ul><p>보상: 경험치 +${rw.xp || 0}, 용돈 +${(rw.money || 0).toLocaleString()}원</p>`);
  G.act("받기", () => { try { const A = window.RPG && window.RPG._; if (A) { A.xp(rw.xp || 0, "부재중"); A.pay(rw.money || 0); } else G.P.pay += rw.money || 0; } catch (e) {} G.closeCard(); G.markSide(); }, true);
}

/* ───────── 채팅, 이모트 ───────── */
let nextChatPeek = 0;
function pushChat(m, quiet) {
  chatLog.push(m); if (chatLog.length > 60) chatLog.shift(); renderChat();
  const now = Date.now();
  if (quiet || m.quiet || (me && m.id === me.id) || (m.at && now - m.at > 20000))
    return fire("chat", { ...m, quiet: true });
  // Every line reaches the chat. A burst gets one preview and one sound.
  const preview = !window.Notify?.quiet && now >= nextChatPeek;
  if (preview) nextChatPeek = now + 10000;
  fire("chat", { ...m, preview });
  if (preview && window.__audio) try { __audio.play("chat"); } catch (e) {}
}
function sys(t, quiet) { pushChat({ sys: true, m: t, at: Date.now() }, quiet); }
/* 공지, 채널, 차단, 신고 */
function setNotice(n, fresh) {
  notice = n && n.m ? n : null; fire("notice", notice);
  let el = $("net-notice");
  if (!notice) { if (el) el.remove(); return; }
  if (ST.noticeSeen === notice.at && !fresh) return;
  if (!el) { el = document.createElement("div"); el.id = "net-notice"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.innerHTML = `<b>📢 공지</b> <span>${E(notice.m)}</span> <button type="button" aria-label="공지 닫기">✕</button>`;
  el.querySelector("button").onclick = () => { ST.noticeSeen = notice.at; saveST(); el.remove(); };
  if (fresh) sys("📢 " + notice.m);
}
// 채널 인원: 새 서버(v3)는 접속, 퇴장 알림에 채널 인원을 같이 실어 준다(묻는 메시지를 아끼려고). 옛 서버에는 물어본다.
function bumpChan(m) {
  if (m && m.chans) { chans = m.chans; fire("channels", { ch: myCh, list: chans }); renderChip(); return; }
  if (SV >= 3) return;
  clearTimeout(bumpChan.t); bumpChan.t = setTimeout(() => send({ t: "chans" }), 800);
}
function switchChannel(n) {
  n = Math.max(1, Math.min(30, n | 0)); if (n === myCh && welcomed) return;
  ST.ch = n; saveST(); saveNow();
  if (ws) { switching = true; G.toast(`${n}채널로 옮기는 중…`); try { ws.close(); } catch (e) {} } else connect();
}
/* 총장 비밀번호: 서버가 확인한다. 서버가 없으면(혼자 하기) config.js의 GWANAK_PRESIDENT(PBKDF2 해시)와 비교 */
async function presidentAuth(key) {
  key = String(key || "");
  if (status === "online" || status === "guest") return new Promise(res => { presWait = m => res({ ok: !!m.ok, msg: m.msg }); if (!send({ t: "presKey", key })) { presWait = null; res({ ok: false, msg: "서버에 연결돼 있지 않아요." }); } setTimeout(() => { if (presWait) { presWait = null; res({ ok: false, msg: "응답이 없어요." }); } }, 8000); });
  const P = window.GWANAK_PRESIDENT; if (!P || !P.h) return { ok: false, msg: "혼자 하기에서는 총장 비밀번호가 설정되지 않았어요(config.js GWANAK_PRESIDENT)." };
  try { const te = new TextEncoder(), k = await crypto.subtle.importKey("raw", te.encode(key), "PBKDF2", false, ["deriveBits"]);
    const h = [...new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: te.encode(P.salt), iterations: P.it }, k, 256))].map(b => b.toString(16).padStart(2, "0")).join("");
    presOk = h === P.h; return { ok: presOk, msg: presOk ? "총장 권한이 확인됐어요." : "총장 비밀번호가 맞지 않아요." }; } catch (e) { return { ok: false, msg: "이 브라우저에서는 확인할 수 없어요(https 필요)." }; }
}
function block(id, on) { if (!me) { if (on === false) blocks.delete(id); else blocks.add(id); ST.muted = [...blocks]; saveST(); nearKey = ""; return; } if (on === false) blocks.delete(id); else blocks.add(id); send({ t: "block", id, on: on !== false }); nearKey = ""; }
const REASONS = [["abuse", "욕설, 괴롭힘"], ["spam", "도배"], ["name", "불쾌한 이름"], ["cheat", "부정행위"], ["privacy", "개인정보 노출"], ["etc", "기타"]];
function report(id, why, m) { if (!me) { sendQ({ t: "report", id, why: why || "etc", m: m || "" }); return; } send({ t: "report", id, why: why || "etc", m: m || "" }); }
function reportForm(host, id, name) {
  host.innerHTML = `<select id="net-repwhy" aria-label="신고 이유">${REASONS.map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select><input id="net-repmsg" maxlength="120" placeholder="자세히 (선택)" style="flex:1;min-width:0;border-radius:9px;border:1px solid #ffffff33;background:#101921;color:#f3ecd9;padding:5px 8px;font:inherit"><button type="button" data-k="repgo">🚩 신고</button>`;
  host.querySelector("[data-k=repgo]").onclick = ev => { ev.stopPropagation(); report(id, $("net-repwhy").value, $("net-repmsg").value); nearKey = ""; };
}
function say(text, scope) { text = String(text || "").trim(); if (!text) return; if (!me) { openLobby(); return; } if (!send({ t: "chat", m: text, scope: scope || "all" })) G.toast("서버에 연결돼 있지 않아요"); }
const EMOTES = ["👋", "🙇", "🎉", "😂", "❤️", "🔥", "🙌", "📚"];
let myHF = null;
function emote(e, to) {
  if (!me) return openLobby();
  send({ t: "emote", e, to: to || null });
  if (e === "🙌") { myHF = { to, at: Date.now() }; }
  showMyBubble(e);
}
let myBub = null, myBubT = 0;
function showMyBubble(t) { if (myBub) disposeLabel(myBub); myBub = G.makeLabel(String(t).slice(0, 40)); myBub.scale.multiplyScalar(0.5 / 1.25); myBub.position.y = 3.6; G.P.obj.add(myBub); myBubT = 4; }
function onEmote(m) {
  if (me && m.id === me.id) return;
  const a = AV.get(m.id); bubble(a, m.e, 3);
  // 하이파이브: 서로 5초 안에 🙌, 4m 안
  if (m.e === "🙌" && a && me && Math.hypot(a.x - G.P.x, a.z - G.P.z) < 5) {
    if (myHF && Date.now() - myHF.at < 5000 && (!myHF.to || myHF.to === m.id)) { highFive(a); myHF = null; }
    else if (m.to === me.id) G.toast(`${a.c.name}님이 하이파이브를 기다려요! 🙌`);
  }
}
function highFive(a) {
  ST.hf++; saveST(); G.toast(`🙌 ${a.c.name}님과 하이파이브! (+8 XP)`); try { window.RPG._.xp(8, "하이파이브"); } catch (e) {}
  if (ST.hf === 10 && RS() && RS().grant) try { RS().grant({ title: "하이파이브 장인", note: "하이파이브 10번!", silent: true }); } catch (e) {}
}

/* ───────── 공동 이벤트 ───────── */
let bossAv = null, lastHit = 0, meetAv = null;
const BFX = () => (window.GwanakBoss && typeof window.GwanakBoss.make === "function") ? window.GwanakBoss : null;
// 보스 자리: 장소 좌표 둘레 8~45m를 boss.id 해시로 정한 순서로 훑어, 건물(패딩 8m+보스 반경), 랜드마크 중심, 자하연 물, 횡단보도, 급경사를 피한
// 첫 자리. 첫 바퀴는 큰길도 피한다. Math.random 없이 지도 데이터만 써서 모든 화면에서 같은 자리(장소 좌표 = 번개 모임 깃발 자리는 8m 넘게 비켜 남)
const BOSS_R = { midterm: 4.5, deadline: 4.5, queue: 7, shuttle: 7.5, storm: 6, wifi: 4.5 };
const LM_R = { chongjang: 0, budle: 0, fall: 20, mtgate: 16, m419: 16, gateplaza: 15 };   // 0 = 넓은 잔디라 서도 됨
let bossPos = null;
function pip2(x, z, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function bossSpotCalc(a, id, k) {
  const R = BOSS_R[k] || 5, pad = Math.max(8, R + 3.5);
  const bs = (G.B || []).filter(b => b.bb && b.bb[0] - pad < a[0] + 60 && b.bb[2] + pad > a[0] - 60 && b.bb[1] - pad < a[1] + 60 && b.bb[3] + pad > a[1] - 60);
  let lms = []; try { lms = (window.Landmarks && Landmarks.list ? Landmarks.list() : []).filter(l => LM_R[l.id] !== 0 && Math.hypot(l.x - a[0], l.z - a[1]) < 90); } catch (e) {}
  const RD = window.Roads && Roads.ready && Roads.isCrosswalk ? Roads : null, W = G.JAHA && G.JAHA.p;
  const h = hash(id + ":spot"), a0 = (h % 360) * Math.PI / 180, dir = h & 1 ? 1 : -1;
  const bad = (x, z, strict) => {
    for (const b of bs) if (x > b.bb[0] - pad && x < b.bb[2] + pad && z > b.bb[1] - pad && z < b.bb[3] + pad) return true;
    for (const l of lms) if (Math.hypot(l.x - x, l.z - z) < (LM_R[l.id] || 13) + R) return true;
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < 9; i++) { const q = i * Math.PI / 4, r = i < 8 ? R + 1 : 0, sx = x + Math.cos(q) * r, sz = z + Math.sin(q) * r, y = G.hAt(sx, sz);
      lo = Math.min(lo, y); hi = Math.max(hi, y);
      if (W && pip2(sx, sz, W)) return true;
      if (RD && (RD.isCrosswalk(sx, sz) || (strict && RD.isRoad && RD.isRoad(sx, sz, true)))) return true; }
    return hi - lo > Math.max(1.8, R * 0.32);
  };
  for (const strict of [true, false]) for (let r = 8; r <= 45; r += 3.5) for (let i = 0; i < 14; i++) {
    const q = a0 + dir * (i * Math.PI * 2 / 14 + r * 0.37), x = a[0] + Math.cos(q) * r, z = a[1] + Math.sin(q) * r;
    if (!bad(x, z, strict)) return [x, z]; }
  return [a[0] + 6, a[1]];
}
function bossSpot() {
  if (!boss) return null; const a = place(boss.spot); if (!a) return null;
  const t = performance.now(); if (bossPos && bossPos.id === boss.id && (bossPos.fin || t - bossPos.at < 1500)) return bossPos.p;
  bossPos = { id: boss.id, p: bossSpotCalc(a, boss.id, boss.k), fin: !window.Roads || !!(Roads.ready || Roads.off), at: t }; return bossPos.p;
}
// 보스 스킬, 패널티(boss-skills.js, window.BossSkills): index.html 태그 없이 여기서 붙인다
try { if (!window.BossSkills && !document.querySelector('script[src*="boss-skills"]')) { const s = document.createElement("script"); s.src = "boss-skills.js"; s.onerror = () => {}; document.head.appendChild(s); } } catch (e) {}
const BSK = () => window.BossSkills || null;
function nearBoss() { const p = bossSpot(); return p && Math.hypot(p[0] - G.P.x, p[1] - G.P.z) < 45; }
function hitBoss() {
  if (!boss || !me || boss.hp <= 0) return; if (!nearBoss()) return G.toast(`${boss.spot}(으)로 가야 때릴 수 있어요`);
  if (BSK() && BSK().blocked && BSK().blocked()) return G.toast("쓰러져서 공격할 수 없어요…");
  const t = Date.now(); if (t - lastHit < 450) return; lastHit = t;
  let lv = 1; try { lv = (window.__rpg || {}).lv || 1; } catch (e) {}
  const d = clamp(4 + Math.floor(lv / 3) + Math.floor(Math.random() * 5), 1, 40);
  boss.myDmg = (boss.myDmg || 0) + d; send({ t: "hit", id: boss.id, d });
  if (bossAv) { if (bossAv.userData.fx && BFX()) { try { BFX().hit(bossAv, d); } catch (e) {} } else bossAv.position.x += (Math.random() - .5) * .6; }
  try { __audio.play("hit"); } catch (e) {}
}
function onBossDown(m) {
  let mine = m.mine != null ? m.mine : (boss && boss.id === m.id ? boss.myDmg || 0 : 0);
  fire("event", { t: "bossDown", name: m.name, k: m.k, spot: boss && boss.spot, n: m.n, mvp: m.rank[0] ? m.rank[0].name : "", mine, at: Date.now() });
  if (ST.bossGot === m.id) mine = 0; else if (mine > 0) { ST.bossGot = m.id; saveST(); }   // 보상은 보스마다 한 번
  const top = m.rank.slice(0, 5).map((r, i) => `${i + 1}. ${r.name} (${r.dmg})`).join("<br>");
  if (mine > 0) {
    const myRank = m.rank.findIndex(r => me && r.id === me.id);
    const km = BSK() && BSK().rewardMul ? BSK().rewardMul(m.id) : 1;   // 보스 스킬에 쓰러진 만큼 보상 감소
    let pm = 1; try { const NW = window.NetWho, bp = (boss && boss.id === m.id && bossSpot()) || [G.P.x, G.P.z]; if (NW && NW.partyMul) pm = NW.partyMul(bp[0], bp[1]); } catch (e) {}   // 파티원과 같이 잡으면 +10% (net-who.js)
    const pmTxt = pm > 1 ? " " + (window.I18N && I18N.L ? I18N.L("(파티 보너스 +10%)", "(party bonus +10%)") : "(파티 보너스 +10%)") : "";
    const xp = Math.round((30 + (myRank === 0 ? 30 : myRank > 0 && myRank < 3 ? 15 : 0)) * km * pm), money = Math.round((3000 + (myRank === 0 ? 5000 : 0)) * km * pm / 10) * 10;
    G.cardOpen(`🏆 '${m.name}' 격파!`, `${m.n}명이 함께 싸웠다`, `<p>${top}</p><p>내 피해 ${mine}${myRank === 0 ? ", MVP!" : ""}</p><p>보상: 경험치 +${xp}, 용돈 +${money.toLocaleString()}원${km < 1 ? ` (쓰러져서 −${Math.round((1 - km) * 100)}%)` : ""}${pmTxt}</p>`);
    G.act("받기", () => { try { if (RS() && RS().grant) RS().grant({ xp, money, silent: true, note: `${m.name} 격파`, title: myRank === 0 ? "보스 MVP" : undefined }); else { window.RPG._.xp(xp, "보스"); window.RPG._.pay(money); } } catch (e) {} G.closeCard(); }, true);
  } else sys(`🏆 '${m.name}' 격파! (${m.n}명 참가) MVP ${m.rank[0] ? m.rank[0].name : ""}`);
  if (bossAv && bossAv.userData.fx && BFX()) { const g = bossAv; bossAv = null; try { Promise.resolve(BFX().down(g)).then(() => { G.scene.remove(g); try { BFX().dispose(g); } catch (e) {} }); } catch (e) { G.scene.remove(g); } }
  boss = null; renderEvent();
}
function onMeetupEnd(m) {
  const p = place(m.spot); meetup = null; renderEvent(); if (!p || !me) { fire("event", { t: "meetupEnd", spot: m.spot, n: 0, at: Date.now() }); return; }
  let n = 1; for (const a of AV.values()) if (a.c.online && Math.hypot(a.x - p[0], a.z - p[1]) < 40) n++;
  const here = Math.hypot(p[0] - G.P.x, p[1] - G.P.z) <= 40;
  fire("event", { t: "meetupEnd", spot: m.spot, n: here ? n : n - 1, joined: here, at: Date.now() });
  if (!here) return;
  const xp = 8 + 6 * Math.min(10, n);
  G.toast(`⚡ 번개 모임 성공! ${n}명 모임, +${xp} XP`); try { if (RS() && RS().grant) RS().grant({ xp, silent: true, note: "번개 모임" }); else window.RPG._.xp(xp, "번개"); } catch (e) {}
}

/* ───────── 화면 ───────── */
const css = document.createElement("style");
css.textContent = `
#net-chip{font-weight:600}
#net-box{position:fixed;left:196px;bottom:58px;width:min(320px,calc(100vw - 24px));z-index:30;font:13px/1.45 'IBM Plex Sans KR',system-ui,sans-serif;color:#f3ecd9;pointer-events:none}
#net-box>*{pointer-events:auto}
#net-chat{background:rgba(27,39,51,.72);border-radius:12px;padding:6px 8px;max-height:150px;overflow:auto;display:flex;flex-direction:column;gap:1px;backdrop-filter:blur(4px)}
#net-chat:empty{display:none}
#net-chat .sys{color:#f0b33a}#net-chat b{color:#9fd3ff;font-weight:600}#net-chat .near b{color:#a7e8b4}
#net-chat.dim{opacity:.55}
#net-input{display:flex;gap:4px;margin-top:4px}
#net-input input{flex:1;min-width:0;border-radius:9px;border:1px solid #ffffff33;background:rgba(27,39,51,.85);color:#f3ecd9;padding:6px 8px;font:inherit}
#net-input select,#net-input button,.net-emote button,#net-near button,#net-event button{border-radius:9px;border:1px solid #ffffff2a;background:rgba(27,39,51,.85);color:#f3ecd9;padding:5px 8px;font:inherit;cursor:pointer}
.net-emote{display:flex;gap:3px;margin-top:4px;flex-wrap:wrap}.net-emote button{padding:3px 6px;font-size:16px}
#net-near{margin-top:6px;background:rgba(27,39,51,.82);border-radius:12px;padding:7px 9px}#net-near[hidden]{display:none}
#net-near .who{font-weight:600}#net-near .say{margin-top:3px;font-style:italic;color:#ffe6a8}#net-near .say::before{content:"“"}#net-near .say::after{content:"”"}#net-near .priv{opacity:.7;margin-top:2px}#net-near .row{display:flex;gap:4px;margin-top:5px;flex-wrap:wrap}
#net-event{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:31;background:rgba(27,39,51,.85);color:#f3ecd9;border-radius:12px;padding:6px 12px;font:13px 'IBM Plex Sans KR',system-ui,sans-serif;display:flex;gap:8px;align-items:center;max-width:calc(100vw - 24px)}
#net-event[hidden]{display:none}#net-event .bar{width:110px;height:8px;border-radius:5px;background:#ffffff22;overflow:hidden}#net-event .bar i{display:block;height:100%;background:#e5534b}
#net-lobby{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(10,16,22,.55)}#net-lobby[hidden]{display:none}
#net-lobby .pane{width:min(420px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;background:#1b2733;color:#f3ecd9;border-radius:16px;padding:18px;font:14px/1.5 'IBM Plex Sans KR',system-ui,sans-serif;box-shadow:0 12px 40px #0008}
#net-lobby h2{margin:0 0 4px;font-size:19px}#net-lobby p{margin:6px 0;color:#d5cdb8}
#net-lobby input,#net-lobby select{width:100%;box-sizing:border-box;border-radius:10px;border:1px solid #ffffff33;background:#101921;color:#f3ecd9;padding:8px 10px;font:inherit;margin-top:4px}
#net-lobby .cols{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}#net-lobby .cols button{width:30px;height:30px;border-radius:50%;border:2px solid transparent;cursor:pointer}
#net-lobby .cols button.on{border-color:#f3ecd9}
#net-lobby .acts{display:flex;gap:6px;margin-top:14px;flex-wrap:wrap}#net-lobby .acts button{border-radius:10px;border:1px solid #ffffff33;background:#26394b;color:#f3ecd9;padding:8px 12px;font:inherit;cursor:pointer}
#net-lobby .acts .pri{background:#f0b33a;color:#1b2733;border-color:#f0b33a;font-weight:700}
#net-namehint.ok{color:#8fe0a0}#net-namehint.bad{color:#ff9a8f}#net-namehint{font-size:12px;min-height:16px}
#net-lobby .tabs{display:flex;gap:4px;margin:8px 0 4px}#net-lobby .tabs button{flex:1;border-radius:10px;border:1px solid #ffffff33;background:#101921;color:#d5cdb8;padding:7px;font:inherit;cursor:pointer}#net-lobby .tabs button.on{background:#26394b;color:#f3ecd9;border-color:#f0b33a}
#net-lobby label{display:block;margin-top:8px}
.net-id{margin:8px 0;border-radius:14px;padding:10px 12px;background:linear-gradient(135deg,#f6f1e4,#e4dccb);color:#1b2733;box-shadow:0 2px 10px #0004;font:13px/1.4 'IBM Plex Sans KR',system-ui,sans-serif;max-width:340px}
.net-id .top{display:flex;justify-content:space-between;font-weight:700;font-size:12px;color:#123f78;border-bottom:2px solid #123f78;padding-bottom:4px}
.net-id .mid{display:flex;gap:10px;align-items:center;margin-top:8px}.net-id .ph{width:48px;height:60px;border-radius:8px;display:grid;place-items:center;color:#fff;font-size:24px;font-weight:700;flex:none}
.net-id .nm{font-size:17px;font-weight:700}.net-id .sid{margin-top:6px;font-size:15px;letter-spacing:.5px}.net-id .sid b{font-family:ui-monospace,monospace}
.net-id .bc{display:flex;height:22px;margin-top:4px}.net-id .bc i{display:block;background:#1b2733;height:100%}.net-id .ft{font-size:10px;color:#5b6570;margin-top:3px}
/* S-card 느낌 학생증(앞, 뒤). 실제 은행, 카드사 로고와 교표는 쓰지 않고 분위기만 */
.scard-wrap{display:flex;gap:10px;margin:8px 0;flex-wrap:wrap;perspective:900px}
.scard{position:relative;width:186px;height:294px;border-radius:14px;overflow:hidden;flex:none;box-shadow:0 6px 18px #0007,inset 0 0 0 1px #ffffff14;font:11px/1.35 'IBM Plex Sans KR',system-ui,sans-serif}
.scard.front{background:radial-gradient(120% 80% at 20% 0%,#1d3a7a 0%,#0c1f4f 55%,#081638 100%);color:#e8ecf6}
.scard.front .brand{position:absolute;left:12px;top:10px;font-weight:700;font-size:11px;letter-spacing:.3px;display:flex;gap:5px;align-items:center}
.scard.front .brand i{width:14px;height:14px;border-radius:50%;background:linear-gradient(135deg,#f2f5fb,#9fb0d6);display:inline-block}
.scard.front .sc{position:absolute;right:12px;top:10px;font-weight:700;font-size:11px;letter-spacing:.6px}
.scard.front .caret{position:absolute;left:50%;top:9px;transform:translateX(-50%);font-size:12px;opacity:.8}
.scard.front .chip{position:absolute;left:18px;top:48px;width:40px;height:30px;border-radius:6px;background:linear-gradient(135deg,#f4e3a6,#c9a24a 45%,#f0d98c 70%,#b88c33);box-shadow:inset 0 0 0 1px #0003}
.scard.front .chip:before{content:"";position:absolute;inset:7px 9px;border:1px solid #0003;border-radius:3px}
.scard.front .wm{position:absolute;right:-26px;top:86px;width:190px;height:190px;opacity:.16}
.scard.front .uni{position:absolute;left:14px;bottom:52px;font-size:15px;font-weight:800;letter-spacing:1px}
.scard.front .uni small{display:block;font-size:7.5px;font-weight:600;letter-spacing:.8px;opacity:.85;margin-top:1px}
.scard.front .rib{position:absolute;left:0;right:0;bottom:0;height:40px;background:linear-gradient(90deg,#0a1a44,#13306b);border-top:1px solid #ffffff1c;display:flex;align-items:center;padding:0 12px;gap:6px;font-size:9px;opacity:.95}
.scard.back{background:linear-gradient(180deg,#eef1f7,#dde3ee);color:#1b2733}
.scard.back .stripe{position:absolute;right:0;top:0;bottom:0;width:26px;background:linear-gradient(180deg,#c8ced9,#b4bccb)}
.scard.back .ph{position:absolute;left:14px;top:14px;width:62px;height:78px;border-radius:6px;background:#9aa5b6;overflow:hidden}
.scard.back .info{position:absolute;left:14px;top:98px;right:34px}
.scard.back .info b{display:block;font-size:13px}.scard.back .info .en{font-size:9px;letter-spacing:.6px;color:#3a4656;margin-bottom:3px}
.scard.back .info .ln{font-size:9.5px;color:#2b3645}
.scard.back .info .sid{font:700 10.5px ui-monospace,monospace;margin-top:2px}
.scard.back .mark{position:absolute;right:34px;top:96px;width:44px;height:26px;border-radius:4px;background:linear-gradient(135deg,#0c1f4f,#25488f);color:#fff;font:700 6.5px/1.2 'IBM Plex Sans KR',sans-serif;display:grid;place-items:center;text-align:center;padding:2px}
.scard.back .num{position:absolute;left:14px;top:178px;font:700 13.5px ui-monospace,monospace;letter-spacing:1px}
.scard.back .num small{display:block;font:600 7px 'IBM Plex Sans KR',sans-serif;color:#5b6570;letter-spacing:0}
.scard.back .sig{position:absolute;left:14px;right:34px;top:214px;height:18px;border-radius:3px;background:repeating-linear-gradient(135deg,#f6f7fa 0 4px,#e3e7ee 4px 8px);font:italic 600 9px 'IBM Plex Sans KR',sans-serif;color:#2b3645;padding:2px 6px}
.scard.back .foot{position:absolute;left:14px;right:34px;bottom:12px;display:flex;justify-content:space-between;align-items:flex-end;font-size:7px;color:#5b6570}
.scard.back .nfc{width:18px;height:18px;opacity:.7}
.scard.back .gw{width:34px;height:22px;border-radius:5px;background:linear-gradient(135deg,#0c1f4f,#25488f);color:#fff;font:800 8px/22px sans-serif;text-align:center}
@media (max-width:420px){.scard{width:150px;height:238px}.scard.back .info{top:84px}.scard.back .num{top:150px;font-size:11px}.scard.back .sig{top:180px}.scard.front .uni{font-size:13px}}
#net-players{margin-top:8px}#net-players li{display:flex;justify-content:space-between;gap:6px;padding:3px 0;border-bottom:1px solid #ffffff12}
#net-players .on{color:#8fe0a0}
#net-notice{position:fixed;left:50%;top:48px;transform:translateX(-50%);z-index:32;background:#f0b33a;color:#1b2733;border-radius:12px;padding:6px 10px;font:13px/1.4 'IBM Plex Sans KR',system-ui,sans-serif;display:flex;gap:8px;align-items:center;max-width:calc(100vw - 24px);box-shadow:0 4px 16px #0005}
#net-notice button{border:0;background:transparent;font:inherit;cursor:pointer;color:#1b2733}
body.ui-clean #net-notice{display:none}
#net-lobby .chans{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}#net-lobby .chans button{border-radius:9px;border:1px solid #ffffff33;background:#101921;color:#f3ecd9;padding:5px 9px;font:inherit;cursor:pointer}#net-lobby .chans button.on{border-color:#f0b33a;background:#26394b}
#net-lobby details{margin-top:10px;border-top:1px solid #ffffff1a;padding-top:6px}#net-lobby summary{cursor:pointer;color:#f0b33a}
#net-lobby .chk{display:flex;gap:6px;align-items:center;margin-top:8px}#net-lobby .chk input{width:auto;margin:0}
@media (max-width:720px){#net-box{left:auto;bottom:150px;right:8px;width:min(260px,calc(100vw - 120px))}#net-chat{max-height:90px}}
`;
document.head.appendChild(css);

const box = document.createElement("div"); box.id = "net-box";
box.innerHTML = `<div id="net-chat" aria-live="polite"></div>
<div id="net-input" hidden><select id="net-scope" aria-label="채팅 범위"><option value="all">전체</option><option value="near">근처</option></select><input id="net-msg" maxlength="90" placeholder="말하기 (Enter)" autocomplete="off"><button type="button" id="net-send">보내기</button></div>
<div class="net-emote" hidden>${EMOTES.map(e => `<button type="button" data-e="${e}" aria-label="이모트 ${e}">${e}</button>`).join("")}</div>
<div id="net-near" hidden></div>`;
document.body.appendChild(box);
const ev = document.createElement("div"); ev.id = "net-event"; ev.hidden = true; document.body.appendChild(ev);
const stop = e => { e.stopPropagation(); };
for (const t of ["keydown", "keyup", "keypress"]) box.addEventListener(t, e => { if (e.target.tagName === "INPUT") stop(e); });
const msg = $("net-msg");
msg.addEventListener("keydown", e => { if (e.key === "Enter") { say(msg.value, $("net-scope").value); msg.value = ""; msg.blur(); } else if (e.key === "Escape") msg.blur(); });
$("net-send").onclick = () => { say(msg.value, $("net-scope").value); msg.value = ""; };
box.querySelector(".net-emote").onclick = e => { const b = e.target.closest("button[data-e]"); if (b) emote(b.dataset.e, nearOnline && nearOnline.id); };
addEventListener("keydown", e => {
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === "Enter" && !e.defaultPrevented && me && $("card").hidden) { e.preventDefault(); msg.focus(); }
  if ((e.key === "f" || e.key === "F") && boss && nearBoss()) { e.preventDefault(); hitBoss(); }
});

function renderChat() {
  const el = $("net-chat"); if (!el) return;
  el.innerHTML = chatLog.slice(-8).map(m => m.sys ? `<div class="sys">${E(m.m)}</div>` : `<div class="${m.scope === "near" ? "near" : ""}"><b>${E(dname(m))}</b> ${E(m.m)}</div>`).join("");
  el.scrollTop = el.scrollHeight;
}
function renderChip() {
  let b = $("net-chip");
  if (!b) {
    b = document.createElement("button"); b.type = "button"; b.id = "net-chip"; b.className = "ui-ico"; b.title = "함께하기"; b.onclick = openLobby;
    const host = document.querySelector("#hud .ui-quick") && matchMedia("(max-width:720px)").matches ? document.querySelector("#hud .ui-quick") : document.querySelector("#hud .btns");
    if (host) host.appendChild(b); else return;
  }
  let n = me ? 1 : 0;
  if (status === "online") for (const a of AV.values()) if (a.c.online && (a.c.ch || myCh) === myCh && !isBlocked(a.id)) n++;
  b.textContent = status === "online" ? `🌐 ${n}${chans.length > 1 ? ", " + myCh + "ch" : ""}` : status === "guest" ? "🌐 입장" : status === "off" ? "🌐" : status === "kicked" ? "🌐 쉬는 중" : "🌐 …";
  b.style.opacity = status === "off" ? .5 : 1;
  const on = status === "online"; $("net-input").hidden = !on; box.querySelector(".net-emote").hidden = !on;
}
let eventHTML = "";
function renderEvent() {
  const parts = [];
  if (boss && boss.hp > 0) { const near = nearBoss(); parts.push(`⚔️ <b>${E(boss.name)}</b> @ ${E(boss.spot)} <span class="bar"><i style="width:${Math.round(100 * boss.hp / boss.max)}%"></i></span>${near ? `<button type="button" id="net-hit">공격 (F)</button>` : ""}`); }
  if (meetup && !meetup.done && meetup.until > srvNow()) { const left = Math.max(0, Math.ceil((meetup.until - srvNow()) / 60000)); parts.push(`⚡ 번개 모임 @ ${E(meetup.spot)}, ${left}분`); }
  const hidden = !parts.length || status !== "online";
  if (ev.hidden !== hidden) ev.hidden = hidden;
  const html = parts.join(" &nbsp;|&nbsp; ");
  if (html === eventHTML) return;
  ev.innerHTML = eventHTML = html;
  const h = $("net-hit"); if (h) h.onclick = hitBoss;
}

/* 로비: 새로 입학(캐릭터 만들기) / 학번으로 불러오기 / 학생증 / 접속자 */
const COLORS = ["#3f6fb5", "#c0504d", "#4f9a5a", "#8064a2", "#e0a030", "#2a9d9b", "#d46a9f", "#333d47"];
const lob = document.createElement("div"); lob.id = "net-lobby"; lob.hidden = true; document.body.appendChild(lob);
for (const t of ["keydown", "keyup", "keypress"]) lob.addEventListener(t, stop);
lob.addEventListener("click", e => { if (e.target === lob) closeLobby(); });
let nameT = 0, lobTab = (ST.chars && ST.chars.length) ? "login" : "new";
const pane = (h) => { lob.innerHTML = `<div class="pane" role="dialog" aria-label="함께하기">${h}</div>`; lob.hidden = false; const c = $("net-close"); if (c) c.onclick = closeLobby;
  // 함께하기 중이면 어느 창에서든 혼자 하기로 돌아갈 수 있게 한다(진행은 모드별로 따로 남는다)
  const acts = lob.querySelector(".acts:last-of-type") || lob.querySelector(".acts");
  if (acts && window.GwanakMode && window.GwanakMode.isMulti() && !$("net-tosingle") && !$("net-tomulti")) { const b = document.createElement("button"); b.type = "button"; b.id = "net-tosingle"; b.textContent = "혼자 하기로"; b.title = "혼자 하기 진행으로 바꿔요. 함께하기 진행은 서버와 이 기기에 그대로 남아요";
    b.onclick = () => { try { saveNow(); } catch (e) {} setTimeout(() => window.GwanakMode.switchTo("single"), 400); }; acts.appendChild(b); } };
function remember(c, tok) {
  ST.chars = (ST.chars || []).filter(x => x.id !== c.id); ST.chars.unshift({ id: c.id, sid: c.sid, name: c.name, tok: tok || ST.tok, col: c.look && c.look.body });
  ST.chars = ST.chars.slice(0, 5); saveST();
}
function myDept() { try { const ch = RS() && RS().collect().character; return (ch && (ch.dept || ch.major)) || ""; } catch (e) { return ""; } }
function sidLabel(c) { return c.sidLabel || (c.role === "president" ? "임명번호" : c.role === "prof" ? "교번" : c.role === "monk" ? "수행 번호" : c.role === "rotc" ? "후보생 번호" : c.role === "reporter" ? "기자증 번호" : /staff|driver|cook|rider|guard|librarian|gardener|menuchef|lostfound/.test(c.role) ? "사번" : /hiker|visitor|resident|gosi|pastor|creator|catphoto|yaksuman/.test(c.role) ? "방문증" : c.role === "alum" ? "동문 번호" : /cat|duck|squirrel/.test(c.role) ? "명찰" : c.role === "pungsu" ? "부적 번호" : "학번"); }
// 학부, 대학원생: S-card 느낌의 앞, 뒤 학생증 (교표, 은행, 카드사 로고 없이, 비공식 게임 신분증)
function sCard(c) {
  const sid = c.sid || "----------", grad = c.role === "grad", body = E((c.look && c.look.body) || "#3f6fb5"), hair = E((c.look && c.look.hair) || "#2b2118");
  const h = hash(String(c.id || c.name)), dig = (String(h) + String(hash(h + ":gw")) + "000000000000").slice(0, 12);   // 학번과 무관한 게임 번호(직접 넣은 학번이 드러나지 않게)
  const num = `GW ${dig.slice(0, 4)} ${dig.slice(4, 8)} ${dig.slice(8, 12)}`;
  const since = c.created ? new Date(c.created) : new Date(), ym = `${String(since.getFullYear()).slice(2)}/${String(since.getMonth() + 1).padStart(2, "0")}`;
  const course = grad ? "석박사과정" : c.role === "student" ? "학사과정" : (c.roleName || ROLE_NAME[c.role] || "학생");
  const enCourse = grad ? "GRADUATE" : "UNDERGRADUATE";
  const wm = `<svg class="wm" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-width="3"/><circle cx="50" cy="50" r="38" fill="none" stroke="#fff" stroke-width="1.2"/><path d="M16 62 L32 44 L42 52 L55 34 L70 50 L84 62 Z" fill="#fff"/><path d="M30 70 Q50 62 50 74 Q50 62 70 70 L70 76 Q50 70 50 80 Q50 70 30 76 Z" fill="#fff"/><text x="50" y="22" font-size="7" text-anchor="middle" fill="#fff" font-family="sans-serif" letter-spacing="2">GWANAK</text></svg>`;
  const face = `<svg viewBox="0 0 62 78" width="62" height="78" aria-hidden="true"><rect width="62" height="78" fill="#a9b3c3"/><circle cx="31" cy="29" r="14" fill="#f1d3b8"/><path d="M17 27 Q31 8 45 27 Q44 17 31 14 Q18 17 17 27Z" fill="${hair}"/><path d="M6 78 Q8 50 31 48 Q54 50 56 78Z" fill="${body}"/></svg>`;
  return `<div class="scard-wrap" aria-label="학생증 앞뒤">
<div class="scard front"><div class="brand"><i></i>관악 월드</div><div class="caret">^</div><div class="sc">S-CARD</div><div class="chip"></div>${wm}
<div class="uni">서울대학교<small>SEOUL NATIONAL UNIVERSITY</small></div><div class="rib">GWANAK WORLD, STUDENT ID</div></div>
<div class="scard back"><div class="stripe"></div><div class="ph">${face}</div>
<div class="mark">관악 월드<br>${grad ? "대학원" : "학부"}</div>
<div class="info"><b>${E(c.name)}${c.tag && c.dup ? ` <small style="font-weight:400">#${E(c.tag)}</small>` : ""}</b><div class="en">${enCourse}</div>
<div class="ln">${E(course)}</div><div class="ln">${E(c.dept || "소속 미정")}</div><div class="sid">${E(sid)}</div></div>
<div class="num"><small>GAME ID, ${E(ym)}</small>${E(num)}</div>
<div class="sig">${E(c.name)}</div>
<div class="foot"><span>비공식 게임 학생증<br>실제 결제, 출입 불가</span><svg class="nfc" viewBox="0 0 24 24"><path d="M8 5c3 4 3 10 0 14M12 3c4 5 4 13 0 18M16 6c2 3 2 9 0 12" fill="none" stroke="#1b2733" stroke-width="1.8" stroke-linecap="round"/></svg><div class="gw">GW</div></div></div></div>`;
}
function idCard(c) {
  if (/^(student|grad|exchange|rotc|butler|clicker|clubpres|stargazer|tourguide|tutor|cheer|busker)$/.test(c.role || "student")) return sCard(c);
  const sid = c.sid || "----------", bars = sid.replace(/\D/g, "").split("").map((d, i) => `<i style="width:${1 + (+d % 3)}px;margin-right:${1 + ((+d + i) % 2)}px"></i>`).join("");
  const since = c.created ? new Date(c.created).toLocaleDateString("ko-KR") : "";
  const kind = c.role === "president" ? "총장 임명장" : c.role === "prof" ? "교원증" : c.role === "monk" ? "수행증" : c.role === "reporter" ? "관악당 기자증" : /staff|driver|cook|rider|guard|librarian|gardener|menuchef|lostfound/.test(c.role) ? "직원증" : /hiker|visitor|resident|gosi|pastor|creator|catphoto|yaksuman/.test(c.role) ? "방문증" : c.role === "alum" ? "동문증" : c.role === "pungsu" ? "풍수사 부적" : c.role === "cat" ? "고양이 명찰" : c.role === "duck" ? "오리 발목 밴드" : c.role === "squirrel" ? "다람쥐 도토리표" : "학생증";
  return `<div class="net-id"><div class="top"><span>관악 월드 ${kind}</span><span>GWANAK</span></div>
<div class="mid"><div class="ph" style="background:${E((c.look && c.look.body) || "#3f6fb5")}">${E((c.name || "?").slice(0, 1))}</div>
<div><div class="nm">${E(c.name)}${c.tag ? ` <small style="font-weight:400;color:#5b6570">#${E(c.tag)}</small>` : ""}</div><div>${E(c.dept || "소속 미정")}</div><div>${E(c.roleName || ROLE_NAME[c.role] || "")}, Lv ${E(c.lv || 1)}${c.title ? ", " + E(c.title) : ""}</div></div></div>
<div class="sid"><small>${E(sidLabel(c))}</small> <b>${E(sid)}</b></div><div class="bc">${bars}</div><div class="ft">발급 ${E(since)}, 비공식 게임 신분증</div></div>`;
}
function openLobby() {
  const url = serverURL();
  if (!url && window.GwanakMode && window.GwanakMode.isSingle() && QS.get("server") !== "off") { pane(`<h2>🌐 함께하기</h2><p>지금은 <b>혼자 하기</b>예요. 함께하기로 바꾸면 다른 학생들과 같은 캠퍼스에서 같은 시각으로 지내요(×1 고정, 시간 건너뛰기 없음).</p><p>두 모드의 진행은 따로 저장돼요. 지금 하던 혼자 하기 진행은 그대로 남고, 다시 돌아오면 이어져요.</p><div class="acts"><button type="button" class="pri" id="net-tomulti">함께하기로 바꾸기</button><button type="button" id="net-close">닫기</button></div>`); $("net-tomulti").onclick = () => window.GwanakMode.switchTo("multi"); return; }
  if (!url) return pane(`<h2>🌐 함께하기</h2><p>아직 연결할 서버가 없어서 혼자 하기로 진행 중이에요. 공개 주소에서 열면 다른 학생들과 같은 캠퍼스에서 만납니다.</p><div class="acts"><button type="button" id="net-close">닫기</button></div>`);
  if (status === "kicked") { pane(`<h2>🌐 함께하기</h2><p>같은 캐릭터가 다른 탭이나 기기에서 접속해서, 이 화면은 연결을 쉬고 있어요. 진행이 서로 덮어쓰이지 않게 한 곳에서만 접속돼요.</p><div class="acts"><button type="button" class="pri" id="net-here">여기서 다시 접속</button><button type="button" id="net-close">닫기</button></div>`); $("net-here").onclick = () => { closeLobby(); reconnectHere(); }; return; }
  if (status !== "online" && status !== "guest") return pane(`<h2>🌐 함께하기</h2><p>서버에 연결하는 중이에요… 연결되지 않아도 혼자 하기는 그대로 됩니다.</p><div class="acts"><button type="button" id="net-close">닫기</button></div>`);
  if (me) return lobbyMe();
  const mine = (ST.chars || []).filter(x => x.tok);
  const tabs = `<div class="tabs"><button type="button" data-t="new" class="${lobTab === "new" ? "on" : ""}">🎓 새로 입학</button><button type="button" data-t="login" class="${lobTab === "login" ? "on" : ""}">🔑 학번으로 불러오기</button></div>`;
  const quick = mine.length ? `<p style="margin-top:10px">이 기기에서 쓰던 캐릭터</p><div class="acts" style="margin-top:4px">${mine.map((x, i) => `<button type="button" data-q="${i}">${E(x.name)} <small>${E(x.sid || "")}</small></button>`).join("")}</div>` : "";
  if (lobTab === "login") {
    pane(`<h2>관악 월드</h2>${tabs}<p>입학할 때 받은 학번(교번, 사번)과 비밀번호를 넣으면 어느 기기에서든 내 캐릭터와 진행을 불러와요.</p>
<label>학번<input id="net-sid" inputmode="numeric" maxlength="10" placeholder="2026-12345" autocomplete="username"></label>
<label>비밀번호 (숫자 4~6자리)<input id="net-pin" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"></label><div id="net-namehint"></div>
<div class="acts"><button type="button" class="pri" id="net-login">불러오기</button><button type="button" id="net-restore">복구 코드로</button><button type="button" id="net-close">닫기</button></div>${quick}`);
    const sidI = $("net-sid"); sidI.focus();
    sidI.oninput = () => { const d = sidI.value.replace(/\D/g, "").slice(0, 9); sidI.value = d.length > 4 ? d.slice(0, 4) + "-" + d.slice(4) : d; };
    const go = () => send({ t: "login", sid: sidI.value, pin: $("net-pin").value });
    $("net-login").onclick = go; $("net-pin").onkeydown = e => { if (e.key === "Enter") go(); };
    $("net-restore").onclick = restoreForm;
  } else {
    let role = "student", rn = ""; try { const p = RS() && RS().presence(); if (p && p.role) { role = p.role; rn = p.roleName || ""; } } catch (e) {}
    const col = ST.look && ST.look.body || COLORS[hash(Date.now()) % COLORS.length], dept = myDept();
    pane(`<h2>관악 월드</h2>${tabs}
<p>이름과 비밀번호를 정하면 <b>학번</b>이 발급되고, 캐릭터와 진행이 서버에 저장돼요. 내가 없는 동안에도 캐릭터는 자기 일정대로 캠퍼스를 다니고, 다른 학생이 남긴 인사, 쪽지는 돌아왔을 때 일기로 받아요.</p>
<label>이름 (2~12자)<input id="net-name" maxlength="12" value="${E(ST.name || "")}" placeholder="예: 자하연오리" autocomplete="off"></label>
<label>비밀번호 (숫자 4~6자리)<input id="net-pin" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label><div id="net-namehint"></div>
<label class="chk"><input type="checkbox" id="net-ownchk" ${ST.ownSid ? "checked" : ""}> 내 학번 직접 입력하기</label>
<div id="net-ownbox" ${ST.ownSid ? "" : "hidden"}><input id="net-ownsid" inputmode="numeric" maxlength="10" placeholder="2023-12345" autocomplete="off"><div id="net-sidhint" style="font-size:12px;min-height:16px"></div>
<p style="font-size:12px;margin:2px 0">내 학번이 로그인 아이디가 돼요. 다른 사람에게는 <b>2023-1****</b>처럼 뒷자리를 가려서 보여 줘요. 비워 두면 서버가 겹치지 않는 게임 학번을 발급해요.</p></div>
<p style="margin-top:8px">옷 색깔</p><div class="cols">${COLORS.map(c => `<button type="button" data-c="${c}" style="background:${c}" class="${c === col ? "on" : ""}" aria-label="색 ${c}"></button>`).join("")}</div>
${jobsHTML(role, rn, dept)}
<p style="font-size:12px">이름에 실명, 연락처는 넣지 마세요. 채팅은 같은 채널 모두에게 보입니다.</p>
<div class="acts"><button type="button" class="pri" id="net-make">입학하기</button><button type="button" id="net-later">나중에</button></div>${quick}`);
    let pickCol = col; ST.look = { body: pickCol };
    const jb = lob.querySelector(".jobs"), onBtn = jb && jb.querySelector("button.on"); let pickRole = (onBtn && onBtn.dataset.r) || role;
    if (jb) jb.onclick = e => { const b = e.target.closest("button[data-r]"); if (!b || b.disabled) return; pickRole = b.dataset.r; jb.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); const h = $("net-jobhint"); if (h) h.textContent = b.title || ""; };
    lob.querySelector(".cols").onclick = e => { const b = e.target.closest("button[data-c]"); if (!b) return; pickCol = b.dataset.c; lob.querySelectorAll(".cols button").forEach(x => x.classList.toggle("on", x === b)); };
    const oc = $("net-ownchk"), ob = $("net-ownbox"), os = $("net-ownsid"); let sidT = 0;
    oc.onchange = () => { ST.ownSid = oc.checked ? 1 : 0; saveST(); ob.hidden = !oc.checked; if (oc.checked) os.focus(); };
    os.oninput = () => { const d = os.value.replace(/\D/g, "").slice(0, 9); os.value = d.length > 4 ? d.slice(0, 4) + "-" + d.slice(4) : d; clearTimeout(sidT); if (d.length === 9) sidT = setTimeout(() => send({ t: "sidCheck", sid: os.value }), 300); else { $("net-sidhint").textContent = ""; } };
    const nm = $("net-name"); nm.focus();
    nm.oninput = () => { clearTimeout(nameT); const [okN, errN] = validNameLocal(nm.value); if (!okN) { const h = $("net-namehint"); if (h) { h.textContent = errN; h.className = "bad"; } return; } nameT = setTimeout(() => send({ t: "names", name: nm.value }), 350); };
    const make = () => { const [okN, errN] = validNameLocal(nm.value); if (!okN) { const h = $("net-namehint"); if (h) { h.textContent = errN; h.className = "bad"; } return; }
      const pin = $("net-pin").value; if (!/^\d{4,6}$/.test(pin)) { const h = $("net-namehint"); h.textContent = "비밀번호는 숫자 4~6자리예요"; h.className = "bad"; return; }
      ST.look = { body: pickCol }; ST.name = nm.value; saveST();
      // 입학 화면에서 고른 신분으로 실제 게임 역할도 맞춘다 (예전엔 역할 카드를 못 고른 채 입학하면 무조건 새내기가 됐다)
      try { const JB = window.RPGJobs; if (JB && pickRole && (!JB.started() || JB.current() !== pickRole)) JB.begin(pickRole, { quiet: true }); } catch (e) { console.warn("net jobs", e); }
      let pr = {}; try { pr = (RS() && RS().presence()) || {}; } catch (e) {}
      const own = oc.checked ? os.value.trim() : ""; if (oc.checked && !/^\d{4}-\d{5}$/.test(own)) { const h = $("net-sidhint"); h.textContent = "학번은 2023-12345 모양으로 넣어 주세요"; h.className = "bad"; return; }
      send({ t: "create", channelAck: 1, name: nm.value, pin, sid: own || undefined, role: pr.role || pickRole || role, roleName: pr.roleName, rank: pr.rank, dept, look: ST.look, sched: pr.sched, x: G.P.x, z: G.P.z }); };
    $("net-make").onclick = make; $("net-pin").onkeydown = e => { if (e.key === "Enter") make(); };
    $("net-later").onclick = () => { ST.dismissed = 1; saveST(); closeLobby(); };
  }
  lob.querySelector(".tabs").onclick = e => { const b = e.target.closest("button[data-t]"); if (b) { lobTab = b.dataset.t; openLobby(); } };
  lob.querySelectorAll("button[data-q]").forEach(b => b.onclick = () => { const x = mine[+b.dataset.q]; ST.tok = x.tok; ST.lastUp = 0; saveST(); if (!send({ t: "hello", v: 4, view: 1, cars: 1, tok: x.tok, ch: ST.ch || myCh || 0 })) location.reload(); });
}
/* 입학 화면의 신분 고르기: RPGJobs가 있으면 열린 신분을 칩으로 보여 준다 */
function jobsHTML(role, rn, dept) {
  const JB = window.RPGJobs; let list = []; try { list = JB ? JB.list() : []; } catch (e) {}
  if (!list.length) return `<p>신분: <b>${E(rn || ROLE_NAME[role] || role)}</b>${dept ? `, ${E(dept)}` : ""} <small>(게임에서 고른 역할을 따라가요)</small></p>`;
  const cur0 = (JB.started() && JB.current()) || role;
  const cur = list.some(j => j.id === cur0 && j.open) ? cur0 : "student";
  return `<p style="margin-top:8px">어떤 신분으로 들어갈까요? <small>(정문에서 내미는 물건이 신분이 돼요. 잠긴 신분은 지내다 보면 열립니다)</small></p>
<div class="jobs">${list.map(j => `<button type="button" data-r="${E(j.id)}" class="${j.id === cur ? "on" : ""}" ${j.open ? "" : "disabled"} title="${E(j.open ? j.hand + "을(를) 내민다" : "🔒 " + j.lock)}">${j.open ? j.icon : "🔒"} ${E(j.open || !/cat|duck|pungsu|squirrel/.test(j.id) ? j.name : "???")}</button>`).join("")}</div>
<div id="net-jobhint" style="font-size:12px;min-height:1.2em"></div>`;
}
function lobbyMe() {
  const list = players().sort((a, b) => (b.online - a.online) || (b.lastSeen || 0) - (a.lastSeen || 0)).slice(0, 40);
  pane(`<h2>🌐 관악 월드</h2>${idCard({ ...me, lv: (window.__rpg || {}).lv || me.lv })}
<p>지금 접속 ${list.filter(p => p.online).length + 1}명, 등록된 캐릭터 ${total}명${me.hasPin === false ? ", <b style='color:#f0b33a'>비밀번호를 정해 두면 학번으로 어디서든 불러올 수 있어요</b>" : ""}</p>
<h3 style="margin:10px 0 2px;font-size:15px">📡 채널 <small style="font-weight:400">지금 ${myCh}채널, 채널마다 위치, 채팅, 공동 보스가 따로예요</small></h3>
<div class="chans">${chanButtons()}</div>
<h3 style="margin:10px 0 2px;font-size:15px">🏅 순위</h3><ol style="margin:0 0 0 18px;padding:0">${board.map(b => `<li>${E(dname(b))}, Lv ${E(b.lv)} ${E(b.roleName || "")}${b.title ? ", " + E(b.title) : ""}${b.likes ? " ♥" + E(b.likes) : ""}</li>`).join("")}</ol>
<h3 style="margin:10px 0 2px;font-size:15px">사람들</h3><ul id="net-players" style="list-style:none;margin:0;padding:0">${list.map(p => `<li><span class="${p.online ? "on" : ""}">${p.online ? "●" : "○"} ${E(p.label)}</span><span>${E(p.online ? (p.sameCh ? "접속 중" : `${p.ch}채널`) : p.what || "부재중")}</span></li>`).join("") || "<li>아직 아무도 없어요</li>"}</ul>
<div class="acts"><button type="button" class="pri" id="net-save">지금 서버에 저장</button><button type="button" id="net-pinset">${me.hasPin === false ? "비밀번호 정하기" : "비밀번호 바꾸기"}</button><button type="button" id="net-code">복구 코드</button><button type="button" id="net-out">다른 캐릭터로</button><button type="button" id="net-close">닫기</button></div>
<details><summary>⚙️ 내 캐릭터 관리</summary>
<label>이름 바꾸기 (7일에 한 번)<input id="net-newname" maxlength="12" placeholder="${E(me.name)}"></label>
<label>${E(sidLabel(me))} 바꾸기 ${me.sidOwn ? "(직접 넣은 학번, 30일에 한 번)" : "(지금은 게임 학번)"}<input id="net-newsid" inputmode="numeric" maxlength="10" placeholder="내 학번 2023-12345, 'auto'는 게임 학번으로"></label>
<label>확인용 비밀번호<input id="net-mepin" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"></label><div id="net-mehint" style="font-size:12px;min-height:16px"></div>
<div class="acts" style="margin-top:6px"><button type="button" id="net-dorename">이름 바꾸기</button><button type="button" id="net-dosid">학번 바꾸기</button><button type="button" id="net-dodel" style="border-color:#e5534b;color:#ff9a8f">캐릭터 삭제</button></div>
${blocks.size ? `<p style="margin-top:8px">차단한 사람 ${blocks.size}명</p><div class="acts" style="margin-top:2px">${[...blocks].map(id => { const a = AV.get(id); return `<button type="button" data-unb="${E(id)}">🚫 ${E(a ? a.c.name : id.slice(0, 6))} 풀기</button>`; }).join("")}</div>` : ""}
<p style="font-size:12px">불편한 사람은 가까이 가서 ⋯ → 차단, 신고할 수 있어요. 여러 사람의 신고가 모이면 그 사람의 채팅이 잠시 막혀요.</p></details>`);
  lob.querySelector(".chans").onclick = e => { const b = e.target.closest("button[data-ch]"); if (b) { closeLobby(); switchChannel(+b.dataset.ch); } };
  const mepin = () => $("net-mepin").value;
  $("net-dorename").onclick = () => { const [okN, errN] = validNameLocal($("net-newname").value); if (!okN) { const h = $("net-mehint"); if (h) { h.textContent = errN; h.className = "bad"; } return; } send({ t: "rename", name: $("net-newname").value, pin: mepin() }); };
  $("net-dosid").onclick = () => { const v = $("net-newsid").value.trim(); send({ t: "setSid", sid: v === "auto" ? "auto" : v, pin: mepin() }); };
  $("net-dodel").onclick = () => { const h = $("net-mehint"); if (!$("net-dodel").dataset.sure) { $("net-dodel").dataset.sure = 1; $("net-dodel").textContent = "정말 지우기 (되돌릴 수 없음)"; h.textContent = me.hasPin === false ? "확인용 비밀번호 칸에 캐릭터 이름을 넣고 한 번 더 누르세요." : "비밀번호를 넣고 한 번 더 누르면 캐릭터와 서버 세이브가 지워져요."; h.className = "bad"; return; }
    send({ t: "delete", pin: mepin(), confirm: mepin() }); };
  lob.querySelectorAll("button[data-unb]").forEach(b => b.onclick = () => { block(b.dataset.unb, false); setTimeout(lobbyMe, 300); });
  // A fresh automatic save also starts the server cooldown. Never send a
  // rejected manual save or advance its local timestamp. A timer only restores
  // the button, since a delayed forced write could replace a newer save.
  const saveButton = $("net-save");
  const refreshSave = () => {
    const wait = Date.now() < lastSaveAt ? 0 : saveDelay();
    saveButton.disabled = wait > 0;
    saveButton.textContent = wait > 0 ? IL.L("잠시 후 저장 가능","Save available soon") : IL.L("지금 서버에 저장","Save to server now");
    if (wait > 0) setTimeout(() => { if (saveButton.isConnected) refreshSave(); }, wait);
    return wait <= 0;
  };
  saveButton.onclick = () => { if (refreshSave() && saveNow(true)) refreshSave(); };
  refreshSave();
  { const a = lob.querySelector(".acts"), b = document.createElement("button"); b.type = "button"; b.id = "net-sharegps";
    const lab = () => { b.textContent = ST.shareGps ? "📍 실제 위치 보이기: 켬" : "📍 실제 위치 보이기: 끔"; }; lab();
    b.title = "실제 위치 연동(📍 GPS)을 켰을 때, 내 아바타 위치(진짜 내 위치)를 다른 사람에게 보일지 정해요. 끄면 연동을 켜기 전 자리에 서 있는 것으로 보여요";
    b.onclick = () => { if (!ST.shareGps && !confirm("실제 위치 연동 중에 내 진짜 위치가 근처의 다른 사람들에게 보이게 됩니다. 켤까요?")) return; ST.shareGps = ST.shareGps ? 0 : 1; saveST(); lab(); gpsTold = false; };
    if (a) a.appendChild(b); }
  $("net-code").onclick = () => recoveryCard(false);
  $("net-out").onclick = () => { saveNow(); setTimeout(() => { delete ST.tok; ST.dismissed = 0; lobTab = "login"; saveST(); location.reload(); }, 400); };
  $("net-pinset").onclick = () => { const a = lob.querySelector(".acts"); a.insertAdjacentHTML("beforebegin", `<label>새 비밀번호 (숫자 4~6자리)<input id="net-pin2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></label>`);
    const i = $("net-pin2"); i.focus(); i.onkeydown = e => { if (e.key === "Enter") { send({ t: "pin", pin: i.value, old: me.hasPin && $("net-mepin") && $("net-mepin").value ? $("net-mepin").value : undefined }); me.hasPin = true; i.parentNode.remove(); } }; };
  send({ t: "board" });
}
function closeLobby() { lob.hidden = true; }
// 처음 온 사람에게 입학 안내를 띄우되, 역할을 고르고 게임을 시작한 뒤에 띄운다(역할 고르기 화면을 가리지 않게)
let lobbyWait = 0;
function lobbyWhenReady() {
  clearTimeout(lobbyWait);
  const go = n => { if (me || ST.dismissed || status !== "guest") return; const st = !window.__rpg || window.__rpg.started !== false;
    if (!lob.hidden) return;                                   // 이미 열려 있으면(입력 중일 수 있다) 다시 그리지 않는다
    if (st && $("card").hidden) openLobby(); else if (n < 600) lobbyWait = setTimeout(() => go(n + 1), 1500); };
  lobbyWait = setTimeout(() => go(0), 1500);
}
function chanButtons() {
  const list = chans.length ? chans.slice() : [{ ch: myCh || 1, n: 1, cap: 40 }];
  if (!list.some(c => c.ch === myCh)) list.push({ ch: myCh, n: 1, cap: 40 });
  let free = 1; while (list.some(c => c.ch === free)) free++;
  return list.sort((a, b) => a.ch - b.ch).map(c => `<button type="button" data-ch="${c.ch}" class="${c.ch === myCh ? "on" : ""}" ${c.n >= (c.cap || 40) && c.ch !== myCh ? "disabled" : ""}>${c.ch}채널, ${c.n}명</button>`).join("") + `<button type="button" data-ch="${free}">＋ ${free}채널 (새로)</button>`;
}
function restoreForm() {
  pane(`<h2>복구 코드로 불러오기</h2><p>예전 기기의 함께하기 → 복구 코드에서 나온 코드를 넣어 주세요.</p><input id="net-tok" placeholder="c1234….abcd…" autocomplete="off"><div class="acts"><button type="button" class="pri" id="net-tokgo">불러오기</button><button type="button" id="net-close">취소</button></div>`);
  $("net-tokgo").onclick = () => { const v = $("net-tok").value.trim(); if (!/^c[0-9a-f]{12}\.[0-9a-f]{32}$/.test(v)) return G.toast("코드 모양이 달라요"); ST.tok = v; ST.lastUp = 0; saveST(); location.reload(); };
}
function recoveryCard(first) {
  if (!ST.tok || !me) return;
  closeLobby();
  G.cardOpen(first ? "🎓 입학을 축하해요!" : "🔑 복구 코드", me.name, `${idCard({ ...me, lv: (window.__rpg || {}).lv || me.lv })}
<p>${first ? `${E(sidLabel(me))} <b>${E(me.sid)}</b>와 정한 비밀번호로 어느 기기에서든 불러올 수 있어요. 학번을 꼭 적어 두세요.` : "학번, 비밀번호를 잊었을 때 쓰는 예비 코드예요."} 비밀번호를 잊으면 아래 복구 코드로 들어갈 수 있어요. 남에게 보여 주지 마세요.</p>
<details><summary>복구 코드 보기</summary><p style="user-select:all;word-break:break-all;font-family:monospace;background:#0003;padding:6px;border-radius:8px">${E(ST.tok)}</p></details>`);
  G.act("학번 복사", () => { try { navigator.clipboard.writeText(me.sid); G.toast("학번을 복사했어요"); } catch (e) {} }, true);
  G.act("복구 코드 복사", () => { try { navigator.clipboard.writeText(ST.tok); G.toast("복사했어요"); } catch (e) {} }); G.act("닫기", G.closeCard);
}

/* 가까이 있는 사람과 하기 */
let nearOnline = null, nearOff = null, nearKey = "";
const metToday = new Map();
function nearPanel() {
  const el = $("net-near"); if (!me && !ghostSolo) { el.hidden = true; return; }
  let best = null, bd = 6;
  for (const a of frameAvatars) { if (!a.root.visible) continue; const d = Math.hypot(a.x - G.P.x, a.z - G.P.z); if (d < bd) { bd = d; best = a; } }
  const key = best ? best.id + (best.c.online ? "1" : "0") : "";
  if (key === nearKey) return; nearKey = key; nearOnline = best && best.c.online ? best : null; nearOff = best && !best.c.online ? best : null;
  if (!best) { el.hidden = true; return; }
  const c = best.c, where = (G.nearbyBuilding && (G.nearbyBuilding(40) || {}).label) || "캠퍼스";
  if (!c.online) {
    const k = c.id; if (me && (!metToday.has(k) || Date.now() - metToday.get(k) > 20 * 60e3)) { metToday.set(k, Date.now()); send({ t: "meet", id: c.id, where }); }
    const line = CR() && CR().ghostLine ? CR().ghostLine(c) : "";
    el.innerHTML = `<div class="who">💤 ${E(dname(c))} <small>${E(c.roleName || ROLE_NAME[c.role] || "")} Lv ${E(c.lv || 1)}${c.title ? ", " + E(c.title) : ""}</small></div><div>${E(best.st ? best.st.what : "부재중")}, 주인은 지금 접속해 있지 않아요</div>${line ? `<div class="say">${E(line)}</div>` : ""}<div class="priv"><small>${E(GH_PRIV)}</small></div>
<div class="row"><button type="button" data-k="hi">👋 인사</button><button type="button" data-k="note">✉️ 쪽지</button><button type="button" data-k="like">♥ 하트</button><button type="button" data-k="more" aria-label="더 보기">⋯</button></div>`;
  } else {
    el.innerHTML = `<div class="who">● ${E(dname(c))} <small>${E(c.roleName || ROLE_NAME[c.role] || "")} Lv ${E(c.lv || 1)}${c.title ? ", " + E(c.title) : ""}</small></div>
<div class="row"><button type="button" data-k="hf">🙌 하이파이브</button><button type="button" data-k="wave">👋 손 흔들기</button><button type="button" data-k="like">♥</button><button type="button" data-k="more" aria-label="더 보기">⋯</button></div>`;
  }
  el.hidden = false;
  el.onclick = e => { const b = e.target.closest("button[data-k]"); if (!b) return; const k = b.dataset.k;
    if (k === "hi") { sendQ({ t: "like", hi: 1, id: c.id, where }); bubble(best, "👋", 2); showMyBubble("👋 안녕!"); }
    else if (k === "like") sendQ({ t: "like", id: c.id, where });
    else if (k === "note") { const row = b.parentNode; row.innerHTML = `<input id="net-note" maxlength="80" placeholder="쪽지 (80자)" style="flex:1;min-width:0;border-radius:9px;border:1px solid #ffffff33;background:#101921;color:#f3ecd9;padding:5px 8px;font:inherit"><button type="button" data-k="notego">남기기</button>`; const i = $("net-note"); i.focus(); i.onkeydown = ev => { if (ev.key === "Enter") row.querySelector("[data-k=notego]").click(); }; }
    else if (k === "notego") { const i = $("net-note"); if (i && i.value.trim()) sendQ({ t: "note", id: c.id, m: i.value.trim(), where }); nearKey = ""; }
    else if (k === "hf") emote("🙌", c.id);
    else if (k === "wave") emote("👋", c.id);
    else if (k === "more") { b.parentNode.innerHTML = `<button type="button" data-k="block">🚫 차단</button><button type="button" data-k="report">🚩 신고</button><button type="button" data-k="back">↩</button>`; }
    else if (k === "block") { block(c.id, true); }
    else if (k === "report") reportForm(b.parentNode, c.id, c.name);
    else if (k === "back") nearKey = "";
  };
}

/* ───────── 분신: 마지막으로 받은 캐릭터 목록을 이 기기에 두고, 혼자 하기에서도 걷게 한다 ─────────
   - 함께하기로 접속할 때 서버가 주는 최근 캐릭터 목록(서버가 이미 정지 캐릭터를 뺀다)을 gwanak.net.ghosts에 줄여 담는다(학번은 담지 않는다).
     키에 net이 들어 있어 서버 세이브 묶음(lsBundle)에는 실리지 않는다.
   - 혼자 하기(또는 아직 연결 전)에는 이 목록을 부재중 캐릭터로 올린다. 위치는 일정과 시각으로 정해지는 가상 위치라 실제 위치가 아니다.
   - 내 캐릭터, 차단한 사람은 빼고, 서버가 '사라짐(gone)'을 알려 준 캐릭터는 지운다. 연결되면 서버 목록에 없는 옛 캐시는 내린다.
   - 혼자 하기에서 남긴 인사, 하트, 쪽지, 신고는 기다렸다가 다음에 함께하기로 들어오면 보낸다(최대 20개). */
const GH_KEY = "gwanak.net.ghosts", GQ_KEY = "gwanak.net.ghostq", CR = () => window.Crowd || null, LODS = [];
const GH_PRIV = IL.L("가상 일정을 따라 걷는 분신이에요. 실제 위치가 아니에요.", "A stand-in walking a made-up schedule, not where they really are.");
let ghostSolo = false;
function ghostSync(list) {
  const mine = new Set((ST.chars || []).map(x => x.id)); if (ST.cur) mine.add(ST.cur);
  const keep = list.filter(c => c && c.id && !mine.has(c.id) && !isBadName(c.name)).slice(0, 120).map(c => ({ id: c.id, name: c.name, tag: c.tag, dup: c.dup, role: c.role, roleName: c.roleName, lv: c.lv, title: c.title, look: c.look, sched: c.sched, lastSeen: c.lastSeen }));
  try { localStorage.setItem(GH_KEY, JSON.stringify({ at: Date.now(), list: keep })); } catch (e) {}
  const ids = new Set(keep.map(c => c.id));
  for (const a of [...AV.values()]) if (a.c._cached && !ids.has(a.id)) removeAv(a.id);
  for (const a of AV.values()) if (ids.has(a.id)) a.c._cached = false;
  ghostSolo = false;
}
function ghostLoad() {
  if (QS.get("ghosts") === "0") return;
  let o = null; try { o = JSON.parse(localStorage.getItem(GH_KEY) || "null"); } catch (e) {}
  if (!o || !Array.isArray(o.list) || !o.list.length) return;
  const b4 = o.list.length; o.list = o.list.filter(c => c && !isBadName(c.name));
  if (o.list.length !== b4) { try { localStorage.setItem(GH_KEY, JSON.stringify(o)); } catch (e) {} }
  const mine = new Set((ST.chars || []).map(x => x.id)); if (ST.cur) mine.add(ST.cur);
  for (const c of o.list) { if (!c || !c.id || mine.has(c.id) || isBlocked(c.id) || AV.has(c.id)) continue; const a = upsert({ ...c, online: false, _cached: true }); if (a) a.c._cached = true; }
  ghostSolo = !me; fire("players", players());
}
function ghostForget(id) { try { const o = JSON.parse(localStorage.getItem(GH_KEY) || "null"); if (o && o.list) { o.list = o.list.filter(c => c.id !== id); localStorage.setItem(GH_KEY, JSON.stringify(o)); } } catch (e) {} }
function sendQ(o) {
  if (me && send(o)) return true;
  let q = []; try { q = JSON.parse(localStorage.getItem(GQ_KEY) || "[]") || []; } catch (e) {}
  q.push(o); q = q.slice(-20); try { localStorage.setItem(GQ_KEY, JSON.stringify(q)); } catch (e) {}
  G.toast(IL.L("함께하기로 접속하면 전해져요", "It will be delivered when you join Together mode")); return false;
}
function ghostFlush() {
  let q = []; try { q = JSON.parse(localStorage.getItem(GQ_KEY) || "[]") || []; localStorage.removeItem(GQ_KEY); } catch (e) {}
  q.filter(o => o && /^(like|note|report)$/.test(o.t)).slice(0, 20).forEach((o, i) => setTimeout(() => send(o), 1500 + i * 700));
}

/* ───────── 매 프레임 ───────── */
let last = performance.now(), slow = 0, bossT = 0;
/* 내 위치 보내기 정책(들어오는 메시지 = 서버 요금). 서버의 시뮬레이션 tests/loadsim.mjs에 같은 규칙이 있다(바꾸면 같이).
   - 걷는 중: 속도를 같이 보내고, 받는 쪽이 그 속도로 이어 그린 자리와 실제 자리가 1.2m 넘게 벌어질 때(방향, 속도 바뀜)만 바로(0.2초 간격 이상),
     곧게 걸으면 0.6초에 한 번. 걷기 시작, 멈춤, 건물 드나듦, 탈것 바뀜은 바로.
   - 근처(350m)에 같은 채널 접속자가 없으면 2.5초에 한 번만(서버가 내 자리를 대충 알면 된다. 누가 다가오면 서버가 서로 알려 준다).
   - 멈춰 있으면 보내지 않는다(제자리에서 돌기만 하면 1초에 한 번). 탭이 가려지면 loop가 돌지 않으니 보내지 않는다. */
const SEND = { beat: 600, fix: 200, err: 1.2, alone: 2500, turn: 1000, near: 350, stopMs: 120 };
let sv = { vx: 0, vz: 0, px: 0, pz: 0, still: 0, init: false }, aloneAt = 0, alone = false;
function sendPos(now, dt, P) {
  const inside = P.inside ? P.inside.label || P.inside.name || "안" : null, riding = P.riding ? 1 : (window.Vehicles && Vehicles.netCode ? Vehicles.netCode() : 0), gap = now - lastSendP;   // r: 0 걷기, 1 셔틀, 2~10 내 탈것(vehicles.js)
  // 내 속도(프레임 차이, 부드럽게). 순간이동(택시, 빠른 이동)은 큰 오차로 잡혀 바로 보낸다
  if (!sv.init) { sv.px = P.x; sv.pz = P.z; sv.init = true; }
  if (dt > 0) { const ix = clamp((P.x - sv.px) / dt, -60, 60), iz = clamp((P.z - sv.pz) / dt, -60, 60), k = Math.min(1, dt * 8); sv.vx += (ix - sv.vx) * k; sv.vz += (iz - sv.vz) * k;
    sv.still = Math.hypot(P.x - sv.px, P.z - sv.pz) < 0.3 * dt ? sv.still + dt * 1000 : 0; }
  sv.px = P.x; sv.pz = P.z;
  const moving = sv.still < SEND.stopMs && Math.hypot(sv.vx, sv.vz) > 0.3;
  // 근처에 같은 채널 접속자가 있는지(1초에 한 번 다시 본다)
  if (now - aloneAt > 1000) {
    aloneAt = now; alone = true;
    for (const a of AV.values()) {
      if (!a.c.online || (a.c.ch || myCh) !== myCh || (viewUpdates && a.outOfView)) continue;
      if (Math.hypot(a.x - P.x, a.z - P.z) < SEND.near) { alone = false; break; }
    }
  }
  let go = false;
  if (!lastP || SV < 3 && gap > 3000) go = true;                                     // 처음 / 옛 서버(v1, v2)는 3초마다
  else if (lastP.in !== inside || lastP.r !== riding) go = gap > 100;
  else if (moving) {
    const age = (now - lastP.t) / 1000, ex = lastP.x + lastP.vx * Math.min(age, 1), ez = lastP.z + lastP.vz * Math.min(age, 1), err = Math.hypot(ex - P.x, ez - P.z);
    if (!lastP.mv) go = gap > 100;                                                   // 걷기 시작
    else if (alone) go = gap > SEND.alone || err > 40;
    else go = (err > SEND.err && gap > SEND.fix) || gap > SEND.beat;
  } else if (lastP.mv) go = true;                                                    // 멈춤: 마지막 자리를 정확히 한 번
  else go = gap > (alone ? SEND.alone : SEND.turn) && (Math.hypot(lastP.x - P.x, lastP.z - P.z) > 0.3 || Math.abs(lastP.yaw - P.yaw) > 0.5);
  if (!go) return;
  const vx = moving ? Math.round(sv.vx * 10) / 10 : 0, vz = moving ? Math.round(sv.vz * 10) / 10 : 0;
  lastSendP = now; lastP = { x: P.x, z: P.z, yaw: P.yaw, in: inside, r: riding, mv: moving ? 1 : 0, vx, vz, t: now };
  sentMv = moving ? 2 : 0;
  const o = { t: "p", x: Math.round(P.x * 10) / 10, z: Math.round(P.z * 10) / 10, y: Math.round(P.yaw * 100) / 100, mv: moving ? 1 : 0, in: inside, r: riding };
  if (moving) { o.vx = vx; o.vz = vz; }
  send(o);
}
function loop(now) {
  if (document.hidden) { last = now; requestAnimationFrame(loop); return; }
  if (!AV.size && !me && !boss && !meetup && !myBub) { last = now; requestAnimationFrame(loop); return; }
  const dt = Math.min(0.1, (now - last) / 1000); last = now; slow -= dt;
  const P = G.P;
  rides.tick?.(now,dt);
  // 보이는 아바타 고르기: 접속자 전부 + 부재중 가까운 40명
  if (slow <= 0) {
    slow = 0.4;
    const offs = [], ons = [], wm = ghostSolo && !clockOn ? G.t : worldMin();   // 혼자 하기의 분신은 내 게임 시계를 따른다(화면 시각과 일정이 맞게)
    const GC = CR() ? CR().ghostCaps() : { full: 40, fullR: 300, lod: 0, r: 300 }, NH = window.ASSETS && window.ASSETS.NONHUMAN;
    frameAvatars.clear();
    for (const a of AV.values()) {
      a.lod = false;
      if (!a.c.online) {
        a.st = offlineState(a.c, wm); a.tx = a.st.x; a.tz = a.st.z; a.mv = a.st.mv;
        if (Math.abs(a.x - a.tx) + Math.abs(a.z - a.tz) > 60) { a.x = a.tx; a.z = a.tz; }
        a.dist = Math.hypot(a.tx - P.x, a.tz - P.z);
        if (a.dist < GC.r) { offs.push(a); frameAvatars.add(a); } else showAvatar(a, false);
      } else {
        a.st = null;
        if (!(viewUpdates && a.outOfView) && !a.c.inside && (a.c.ch || myCh) === myCh && !isBlocked(a.id)) {
          a.dist = Math.hypot(a.tx - P.x, a.tz - P.z);
          if (a.dist < 320) { ons.push(a); frameAvatars.add(a); continue; }
        }
        showAvatar(a, false);
      }
    }
    // 상세 모델과 인스턴스로 그리는 분신만 다음 거리 검사까지 매 프레임 움직인다.
    ons.sort((p, q) => p.dist - q.dist);
    ons.forEach((a, i) => {
      showAvatar(a, i < 60);
      if (a.root.visible) setLabel(a); else frameAvatars.delete(a);
    });
    offs.sort((p, q) => p.dist - q.dist);
    offs.forEach((a, i) => {
      const ok = i < GC.full + GC.lod && !isBlocked(a.id), full = ok && i < GC.full && a.dist < GC.fullR;
      showAvatar(a, full);
      a.lod = ok && !full && !(NH && NH[a.c.role]);
      if (full) setLabel(a); else if (!a.lod) frameAvatars.delete(a);
    });
    nearPanel(); renderEvent();
    if (clockOn && now - clockT > 2000) { clockT = now; clockSync(); }
  }
  // 내 위치 보내기: 움직이는 동안만 초당 3번. 멈추면 "멈췄다"를 두 번(바로, 1.5초 뒤) 보내고 조용히 있는다.
  // 가만히 있는 사람의 위치는 서버가 기억했다가 지나가는 사람에게 알려 준다. (옛 서버(v1, v2)에는 3초마다 계속 보낸다)
  // 숨기던 연동이 꺼지면(직접 끄거나 권한 오류), 아바타가 진짜 위치에 서 있는 채로 다시 보내지게 된다 → 연동 전 자리로 돌려놓는다
  // (새로 고침으로 연동이 끊긴 경우도 같다: 숨기기 시작할 때 돌아갈 자리를 ST.gpsBack에 적어 둔다)
  if (me && welcomed) {
    const hid = gpsHidden();
    if (hid && !gpsWas) { const q = shownPos(); if (q) { ST.gpsBack = { x: q.x, z: q.z }; saveST(); } }
    if (!hid && !gpsOn() && (gpsWas || ST.gpsBack)) { const q = ST.gpsBack || lastP; if (q) { P.x = q.x; P.z = q.z; G.toast("📍 실제 위치 연동이 꺼져서, 함께하기에서는 연동 전 자리로 돌아왔어요"); } }
    if (!hid && ST.gpsBack) { delete ST.gpsBack; saveST(); }
    gpsWas = hid;
  }
  if (me && welcomed && gpsHidden()) { if (!gpsTold) { gpsTold = true; G.toast("📍 실제 위치 연동 중에는 내 위치를 다른 사람에게 보내지 않아요. 바꾸려면 🌐 로비에서"); } 
    if (sentMv > 0 && lastP) { sentMv = 0; lastSendP = now; lastP = { ...lastP, mv: 0, vx: 0, vz: 0, t: now }; send({ t: "p", x: Math.round(lastP.x * 10) / 10, z: Math.round(lastP.z * 10) / 10, y: Math.round(lastP.yaw * 100) / 100, mv: 0, in: lastP.in, r: 0 }); } }   // 걷던 모습으로 남지 않게 "멈췄다"만 한 번
  else if (me && welcomed) sendPos(now, dt, P);
  LODS.length = 0;
  for (const a of speakingAvatars) {
    if (now < a.bubUntil) continue;
    if (a.bub) disposeLabel(a.bub);
    a.bub = null; a.bubText = ""; a.bubUntil = 0; speakingAvatars.delete(a);
  }
  for (const a of frameAvatars) {
    if (!a.root.visible && !a.lod) continue;
    const k = Math.min(1, dt * (a.c.online ? 8 : 3)), ox = a.x, oz = a.z;
    // 접속자가 걷는 중이면 받은 속도로 앞을 내다본 자리를 따라간다(최대 1초, 1초 넘게 소식이 없으면 받은 자리에 선다)
    let gx = a.tx, gz = a.tz;
    if (a.c.online && a.mv && (a.vx || a.vz) && a.pAt) { const age = Math.min(1, (now - a.pAt) / 1000); gx += a.vx * age; gz += a.vz * age; }
    if (Math.abs(gx - a.x) + Math.abs(gz - a.z) > 80) { a.x = gx; a.z = gz; }
    a.x += (gx - a.x) * k; a.z += (gz - a.z) * k;
    const sp = Math.hypot(a.x - ox, a.z - oz);
    if (sp > 0.004) a.yaw = Math.atan2(a.x - ox, a.z - oz); else if (a.c.online) a.yaw = a.ty || a.yaw;
    if (!a.root.visible) { LODS.push(a); continue; }   // 먼 분신: 자리만 계산해서 crowd.js에 넘긴다
    const bob = (a.r >= 2) ? 0 : (a.mv || sp > 0.01) ? Math.abs(Math.sin(now / 130 + a.id.length)) * 0.12 : 0;
    a.root.position.set(a.x, G.hAt(a.x, a.z) + bob, a.z); a.body.rotation.y = a.yaw;
    if (a.st && a.st.sleep) a.body.rotation.z = 0;
    const seat=rides?.seatOf(a.id);
    if(seat&&a.c.online){
      if(!a.sharedSeat)window.Vehicles?.forgetAvatar?.(a);
      a.sharedSeat=true;a.body.visible=false;a.ring.visible=false;
      a.x=seat.car.x;a.z=seat.car.z;a.root.position.set(a.x,seat.car.y??G.hAt(a.x,a.z),a.z);
    }else{
      if(a.sharedSeat){a.sharedSeat=false;a.body.visible=true;a.ring.visible=true;}
      if(window.Vehicles)Vehicles.avatar(a,dt);
      if(window.Vehicles?.pulling?.(a.body))a.body.visible=false;
    }   // 다른 사람의 탈것 모습
  }
  if (CR()) CR().setGhosts(LODS);
  if (myBub) { myBubT -= dt; if (myBubT <= 0) { disposeLabel(myBub); myBub = null; } }
  // 공동 보스 모형
  if (boss && boss.hp > 0) {
    const p = bossSpot();
    if (p) { if (!bossAv || bossAv.userData.id !== boss.id) { if (bossAv) G.scene.remove(bossAv); bossAv = makeBossAv(); }
      bossT += dt; const fx = bossAv.userData.fx;
      bossAv.position.set(p[0], G.hAt(p[0], p[1]) + (fx ? 0 : Math.abs(Math.sin(bossT * 2)) * 0.6), p[1]);
      if (fx) { try { BFX().update(bossAv, dt, boss.hp / boss.max); } catch (e) {} const yaw = Math.atan2(P.x - bossAv.position.x, P.z - bossAv.position.z); bossAv.rotation.y += ((yaw - bossAv.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 2); }
      else bossAv.rotation.y = bossT * 0.6;
      bossAv.visible = Math.hypot(p[0] - P.x, p[1] - P.z) < 400; }
  } else if (bossAv && !bossAv.userData.dying) { G.scene.remove(bossAv); if (bossAv.userData.fx && BFX()) try { BFX().dispose(bossAv); } catch (e) {} bossAv = null; }
  // 번개 모임 장소 표시
  if (meetup && !meetup.done) {
    const p = place(meetup.spot);
    if (p) { if (!meetAv || meetAv.userData.id !== meetup.id) { if (meetAv) G.scene.remove(meetAv); meetAv = makeMeetAv(); meetAv.userData.id = meetup.id; }
      meetAv.position.set(p[0], G.standingHeight(p[0], p[1]) + 0.05, p[1]); meetAv.visible = Math.hypot(p[0] - P.x, p[1] - P.z) < 500;
      if (meetAv.userData.spin) meetAv.userData.spin.rotation.y += dt * 1.2; if (BFX() && BFX().updateMarker) try { BFX().updateMarker(meetAv, dt); } catch (e) {} }
  } else if (meetAv) { G.scene.remove(meetAv); meetAv = null; }
  requestAnimationFrame(loop);
}

function makeBossAv() {
  let g = null;
  if (BFX()) try { g = BFX().make(boss.k, boss.name); if (g) g.userData.fx = true; } catch (e) { console.warn("boss fx", e); g = null; }
  if (!g) { g = new THREE.Group(); const b = G.person("#a8322d"); b.scale.setScalar(3.2); g.add(b); }
  const lab = G.makeLabel("⚔️ " + boss.name, "다 같이 때리자! (F)"); lab.position.y = (g.userData.labelY || 9) + 0.8; g.add(lab);
  g.userData.id = boss.id; G.scene.add(g); return g;
}
function makeMeetAv() {
  let g = null;
  if (BFX() && BFX().meetMarker) try { g = BFX().meetMarker("⚡ 번개 모임, " + meetup.spot, "10분 안에 40m 안으로 모여라", { radius: 40 }); if (g) { G.scene.add(g); return g; } } catch (e) { g = null; }
  if (!g) { g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.RingGeometry(36, 40, 48), new THREE.MeshBasicMaterial({ color: "#f0b33a", transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; g.add(ring);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 7, 6), new THREE.MeshLambertMaterial({ color: "#ddd" })); pole.position.y = 3.5; g.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), new THREE.MeshLambertMaterial({ color: "#f0b33a", side: THREE.DoubleSide })); flag.position.set(1.2, 6.2, 0); const spin = new THREE.Group(); spin.add(pole, flag); g.add(spin); g.userData.spin = spin; }
  const lab = G.makeLabel("⚡ 번개 모임", "40m 안에 모이세요"); lab.position.y = 8.5; lab.scale.multiplyScalar(.6); g.add(lab);
  G.scene.add(g); return g;
}

/* ───────── 공개 API ───────── */
function players() { return [...AV.values()].filter(a => !isBlocked(a.id)).map(a => ({ id: a.id, name: a.c.name, label: dname(a.c), tag: a.c.tag, dup: !!a.c.dup, role: a.c.role, roleName: a.c.roleName, lv: a.c.lv, title: a.c.title, online: !!a.c.online, ch: a.c.online ? (a.c.ch || myCh) : 0, sameCh: !a.c.online || (a.c.ch || myCh) === myCh, x: a.x, z: a.z, inside: a.c.online ? a.c.inside || null : null, age: a.c.online && a.seen ? Math.round(performance.now() - a.seen) : null, what: a.st && a.st.what, lastSeen: a.c.lastSeen, likes: a.c.likes, look: a.c.look })); }
window.__net = { on, rides, supportsQuadruped:()=>welcomed&&quadrupedSupport,supportsDrone:()=>welcomed&&droneSupport, players, avatars: () => [...AV.values()], say, emote, openLobby, closeLobby, saveNow, reconnect: reconnectHere, worldMin, now: srvNow, serverVersion: () => SV, status: () => status, me: () => me, board: () => board, chat: () => chatLog.slice(), offlineState, place, defaultSched,
  presidentAuth, presidentOk: () => presOk || !!(me && me.presOk),
  channels: () => chans.slice(), channel: () => myCh, switchChannel, block, blocked: isBlocked, report, notice: () => notice,
  get boss() { return boss; }, get meetup() { return meetup; }, _handle: handle, _send: send,
  bossXZ: () => { const p = bossSpot(); return p ? { x: p[0], z: p[1], h: (bossAv && bossAv.userData.height) || 9, k: boss.k } : null; } };

// 자동 저장: 90초마다(바뀐 게 있고, 탭이 보이고, 최근에 조작했을 때만), 그리고 탭을 떠날 때
setInterval(autoSave, 90000);
addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") saveNow(); });
addEventListener("pagehide", () => saveNow());

applyPending();
renderChip();
requestAnimationFrame(loop);
// 모드를 고른 뒤에 시작한다: 함께하기면 공동 시계를 켜고 서버에 붙는다. 혼자 하기면 아무것도 하지 않는다.
const startNet = () => { ghostLoad(); if (!window.GwanakMode || window.GwanakMode.isMulti()) { if (window.GwanakMode) clockStart(); setTimeout(connect, 600); } else setStatus("off"); };
if (window.GwanakMode) window.GwanakMode.ready.then(startNet); else startNet();
})(0);
