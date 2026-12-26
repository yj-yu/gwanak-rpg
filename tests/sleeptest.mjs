/* 서버 테스트 2: 휴면(잠들었다 깨기), 비용, 경합 관련. 실행: node tests/sleeptest.mjs  (네트워크 없이 World만 돌린다)
   "서버가 잠들었다 깨는" 상황은 같은 저장소로 World를 새로 만들어 흉내 낸다. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { World } from "../server/world.js";

let T = Date.UTC(2026, 10, 29, 3, 2, 0);          // KST 12:02
const realNow = Date.now; Date.now = () => T;
const adv = ms => { T += ms; };

function mkStore(init = {}) {
  const db = new Map(Object.entries(init)); const st = { puts: 0, lists: 0 };
  return { db, st, async get(k) { return structuredClone(db.get(k)); }, async put(k, v) { st.puts++; db.set(k, structuredClone(v)); }, async list(p) { st.lists++; return [...db].filter(([k]) => k.startsWith(p)).map(([k, v]) => [k, structuredClone(v)]); } };
}
function mkConn(w, kept) {
  const c = { out: [], closed: null, kept: kept || null, send(s) { c.out.push(JSON.parse(s)); }, close(code) { c.closed = code || 1000; }, keep(o) { c.kept = o; } };
  c.ok = w.open(c, kept); c.say = m => w.message(c, JSON.stringify(m)); c.of = t => c.out.filter(m => m.t === t); c.last = t => c.of(t).pop(); c.clear = () => { c.out.length = 0; };
  return c;
}
async function mkChar(w, name, extra = {}) {
  const c = mkConn(w); await c.say({ t: "hello", v: 3 }); adv(3100);
  await c.say({ t: "create", name, pin: "2468", role: "student", x: 0, z: 0, ...extra });
  const m = c.last("created"); assert.ok(m, "created " + name + " " + JSON.stringify(c.out.slice(-1)));
  c.tok = m.tok; c.id = m.you.id; c.sid = m.you.sid; return c;
}
const tests = [];
const test = (n, f) => tests.push([n, f]);

test("입학: 학번 발급, 손님으로 있다 입학하면 목록을 다시 받는다", async () => {
  const w = new World(mkStore());
  const g = mkConn(w); await g.say({ t: "hello", v: 3 });
  assert.equal(g.last("welcome").you, null); assert.equal(g.last("welcome").v, 4);
  const a = await mkChar(w, "자하연오리");
  assert.match(a.sid, /^2026-1\d{4}$/);
  adv(3100); await g.say({ t: "create", name: "버들골", pin: "2468" });
  const cr = g.last("created"); assert.ok(cr.chars.some(c => c.id === a.id && c.online), "손님으로 기다리는 동안 들어온 사람이 목록에 있어야");
});

test("위치 묶음: 150ms 안에 온 위치는 한 번에, 새 클라이언트는 ps 한 통, 옛 클라이언트는 p 여러 통, 먼 사람은 덜 자주", async () => {
  const timers = []; const w = new World(mkStore(), { defer: (f, ms) => timers.push([T + ms, f]) });
  const run = () => { timers.sort((p, q) => p[0] - q[0]); while (timers.length && timers[0][0] <= T) timers.shift()[1](); };
  const a = await mkChar(w, "새클라", { x: 0, z: 0 }), b = await mkChar(w, "옛클라", { x: 5, z: 0 }), c = await mkChar(w, "걷기1", { x: 10, z: 0 }), d = await mkChar(w, "걷기2", { x: 20, z: 0 });
  w.conns.forEach(k => { if (k.st.id === a.id) k.st.v = 4; });       // a만 새 클라이언트(hello v:4)인 셈
  adv(1000); [a, b, c, d].forEach(k => k.clear());
  await c.say({ t: "p", x: 11, z: 0, mv: 1, vx: 3, vz: 0 });       // 오래 조용했으니 바로 나간다
  assert.equal(a.of("ps").length, 1); assert.deepEqual(a.last("ps").a[0], [c.id, 11, 0, 0, 1, 0, 0, 3, 0]);
  assert.equal(b.of("p").length, 1); assert.equal(b.last("p").vx, 3);
  [a, b, c, d].forEach(k => k.clear());
  adv(40); await c.say({ t: "p", x: 12, z: 0, mv: 1 }); adv(40); await d.say({ t: "p", x: 21, z: 0, mv: 1 }); adv(30); await c.say({ t: "p", x: 13, z: 0, mv: 0 });
  assert.equal(a.of("ps").length + b.of("p").length, 0, "150ms가 안 됐으면 모은다");
  assert.equal(timers.length, 1, "미뤄 둔 보내기는 하나");
  adv(60); run();
  assert.equal(a.of("ps").length, 1); const ids = a.last("ps").a.map(x => x[0]).sort(); assert.deepEqual(ids, [c.id, d.id].sort());
  assert.deepEqual(a.last("ps").a.find(x => x[0] === c.id), [c.id, 13, 0, 0], "사람마다 마지막 것만, 멈춤(mv 0)");
  assert.equal(b.of("p").length, 2, "옛 클라이언트는 p 하나씩");
  // 먼 사람(130m 넘게): 걷는 위치는 1초에 한 번, 멈추면 바로
  [a, b, c, d].forEach(k => k.clear());
  adv(1000); await d.say({ t: "p", x: 200, z: 0, mv: 1 }); assert.equal(a.of("ps").length, 1);
  adv(200); await d.say({ t: "p", x: 201, z: 0, mv: 1 }); assert.equal(a.of("ps").length, 1, "먼 사람은 덜 자주");
  adv(200); await d.say({ t: "p", x: 202, z: 0, mv: 0 }); assert.equal(a.of("ps").length, 2, "멈춤은 바로");
  assert.equal(timers.length, 0);
});

test("같은 학번(직접 입력)을 동시에 넣으면 하나만 된다", async () => {
  const w = new World(mkStore());
  const a = mkConn(w), b = mkConn(w); await a.say({ t: "hello" }); await b.say({ t: "hello" }); adv(3100);
  await Promise.all([a.say({ t: "create", name: "쌍둥이", pin: "2468", sid: "2023-12345" }), b.say({ t: "create", name: "쌍둥이", pin: "2468", sid: "2023-12345" })]);
  assert.equal(a.of("created").length + b.of("created").length, 1);
  assert.equal([...w.chars.values()].filter(c => c.sid === "2023-12345").length, 1);
});

test("위치: 멈춰 있는 사람은 보내지 않아도, 다가온 사람이 그 위치를 받는다", async () => {
  const w = new World(mkStore());
  const a = await mkChar(w, "가만이", { x: 100, z: 100 }), b = await mkChar(w, "걷는이", { x: 900, z: 900 });
  adv(200); await a.say({ t: "p", x: 100, z: 100, y: 1.5, mv: 0 }); a.clear(); b.clear();
  adv(200); await b.say({ t: "p", x: 880, z: 880, mv: 1 });
  assert.equal(a.of("p").length, 0, "멀리 있으면 안 온다");
  adv(200); await b.say({ t: "p", x: 150, z: 120, mv: 1 });
  assert.equal(a.last("p").id, b.id);
  const got = b.last("p"); assert.ok(got && got.id === a.id && got.x === 100 && got.mv === 0 && got.y === 1.5, "가만히 있는 사람의 위치");
  b.clear(); adv(200); await b.say({ t: "p", x: 151, z: 120, mv: 1 }); assert.equal(b.of("p").length, 0, "5초 안에는 다시 안 보낸다");
  adv(5100); await b.say({ t: "p", x: 152, z: 120, mv: 1 }); assert.equal(b.of("p").length, 1);
  // 새로 들어온 사람은 접속 중인 사람의 '지금' 위치를 받는다
  const c = mkConn(w); await c.say({ t: "hello", v: 3 });
  assert.deepEqual(c.last("welcome").chars.find(x => x.id === b.id).pos, { x: 152, z: 120 });
});

test("세이브: 기록과 따로 저장, 공개 정보가 안 바뀌면 알리지 않음, 충돌 감지", async () => {
  const s = mkStore(), w = new World(s);
  const a = await mkChar(w, "저장이"), b = await mkChar(w, "구경꾼");
  adv(9000); b.clear(); await a.say({ t: "save", blob: "{\"x\":1}", base: 0, pub: { level: 3, title: "새내기" } });
  const at1 = a.last("saved").at; assert.ok(at1);
  assert.equal(s.db.get("s:" + a.id).s, "{\"x\":1}"); assert.ok(!("save" in s.db.get("c:" + a.id)));
  assert.equal(b.of("char").length, 1);
  adv(9000); b.clear(); const puts = s.st.puts; await a.say({ t: "save", blob: "{\"x\":2}", base: at1, pub: { level: 3, title: "새내기", pos: { x: 5, z: 5 } } });
  assert.equal(b.of("char").length, 0, "레벨, 칭호가 같으면 모두에게 알리지 않는다");
  assert.equal(s.st.puts - puts, 1, "쓰기 한 번");
  adv(9000); await a.say({ t: "save", blob: "{\"x\":3}", base: at1, pub: {} });
  assert.ok(a.last("conflict"), "옛 기준으로 저장하면 충돌"); assert.equal(s.db.get("s:" + a.id).s, "{\"x\":2}");
  adv(9000); await a.say({ t: "save", blob: "{\"x\":4}", base: at1, force: 1, pub: {} });
  assert.equal(s.db.get("s:" + a.id).s, "{\"x\":4}");
  adv(9000); await a.say({ t: "save", blob: "x".repeat(97 * 1024), pub: {} }); assert.equal(a.last("err").code, "too_big");
  // 다시 접속하면 세이브가 온다
  const a2 = mkConn(w); await a2.say({ t: "hello", v: 3, tok: a.tok });
  assert.equal(a2.last("welcome").you.save, "{\"x\":4}"); assert.equal(a2.last("welcome").you.sid, a.sid);
});

test("같은 캐릭터로 또 접속하면 앞 연결을 내보낸다 (퇴장 알림 없이)", async () => {
  const w = new World(mkStore());
  const a = await mkChar(w, "두탭"), b = await mkChar(w, "이웃"); b.clear();
  const a2 = mkConn(w); await a2.say({ t: "hello", v: 3, tok: a.tok });
  assert.ok(a.last("kicked")); assert.equal(a.closed, 4001); assert.ok(a2.last("welcome").you);
  await w.close(a);
  assert.equal(b.of("leave").length, 0); assert.equal(b.of("join").length, 0); assert.equal(b.of("char").length, 1);
  assert.equal(w.onlineCount(), 2);
  // 옛 클라이언트(v1)끼리는 내보내지 않는다(서로 다시 붙으며 싸우지 않게)
  const o1 = mkConn(w); await o1.say({ t: "hello", tok: b.tok }); assert.equal(b.closed, null); assert.equal(w.onlineCount(), 2);
  await w.close(o1); assert.equal(w.onlineCount(), 2);
});

test("부재중 일기: 받았다는 확인이 올 때까지 사라지지 않는다", async () => {
  const s = mkStore(), w = new World(s);
  const a = await mkChar(w, "집순이", { sched: [{ h: 13, m: 0, b: "중앙도서관", what: "공부" }] }), b = await mkChar(w, "방문객");
  await w.close(a); adv(3 * 3600e3);
  await b.say({ t: "note", id: a.id, m: "밥 먹자", where: "학생회관" }); adv(5000); await b.say({ t: "like", id: a.id });
  adv(5000); await b.say({ t: "like", id: a.id }); assert.match(b.last("ok").msg, /이미/);
  let c = mkConn(w); await c.say({ t: "hello", v: 3, tok: a.tok });
  let d = c.last("welcome").diary; assert.ok(d && d.lines.some(l => /밥 먹자/.test(l.m)) && d.lines.some(l => /하트/.test(l.m)) && d.reward.hours >= 3, JSON.stringify(d));
  await w.close(c); adv(60e3);                       // 일기를 보기 전에 새로 고침
  c = mkConn(w); await c.say({ t: "hello", v: 3, tok: a.tok });
  const d2 = c.last("welcome").diary; assert.ok(d2 && d2.lines.some(l => /밥 먹자/.test(l.m)) && d2.from === d.from, "확인 전에는 다시 온다");
  await c.say({ t: "diaryAck", to: d2.to });
  assert.equal(s.db.get("c:" + a.id).notes.length, 0); assert.equal(s.db.get("c:" + a.id).since, 0);
  await w.close(c); adv(60e3); c = mkConn(w); await c.say({ t: "hello", v: 3, tok: a.tok });
  assert.equal(c.last("welcome").diary, null, "확인 뒤에는 없다");
  // 옛 클라이언트는 확인을 못 보내므로 바로 지운다
  await w.close(c); adv(2 * 3600e3); c = mkConn(w); await c.say({ t: "hello", tok: a.tok }); assert.ok(c.last("welcome").diary);
  await w.close(c); adv(60e3); c = mkConn(w); await c.say({ t: "hello", tok: a.tok }); assert.equal(c.last("welcome").diary, null);
});

test("학번 로그인: 5번 틀리면 잠기고, 서버가 잠들었다 깨도 잠금이 남는다", async () => {
  const s = mkStore(); let w = new World(s);
  const a = await mkChar(w, "비번이"); await w.close(a);
  let c = mkConn(w); await c.say({ t: "hello", v: 3 });
  for (let i = 0; i < 5; i++) { adv(1600); await c.say({ t: "login", sid: a.sid, pin: "1111" + i }); assert.equal(c.last("err").code, "bad_login"); }
  adv(1600); await c.say({ t: "login", sid: a.sid, pin: "2468" }); assert.equal(c.last("err").code, "locked");
  w = new World(s); c = mkConn(w); await c.say({ t: "hello", v: 3 });
  adv(1600); await c.say({ t: "login", sid: a.sid, pin: "2468" }); assert.equal(c.last("err").code, "locked", "깨어나도 잠금 유지");
  adv(11 * 60e3); await c.say({ t: "login", sid: a.sid.replace("-", ""), pin: "2468" });
  const l = c.last("login"); assert.ok(l && l.sid === a.sid);
  const c2 = mkConn(w); await c2.say({ t: "hello", v: 3, tok: l.tok }); assert.equal(c2.last("welcome").you.name, "비번이");
  // 동시에 여러 번 찔러도 5번을 넘기지 못한다
  const cs = []; for (let i = 0; i < 20; i++) { const k = mkConn(w); await k.say({ t: "hello", v: 3 }); cs.push(k); }
  adv(1600); await Promise.all(cs.map((k, i) => k.say({ t: "login", sid: a.sid, pin: "13" + String(i).padStart(2, "0") })));
  assert.ok(cs.filter(k => k.last("err").code === "bad_login").length <= 5);
});

test("공동 보스: 잡은 뒤 서버가 잠들었다 깨도 다시 나오지 않는다, 각자 피해량을 받는다", async () => {
  const s = mkStore(); let w = new World(s);
  const a = await mkChar(w, "용사");            // 혼자일 때는 한 사람이 끝까지 잡을 수 있다(여럿이면 한 사람 몫은 25%)
  T = Date.UTC(2026, 10, 29, 3, 21, 0); await a.say({ t: "board" });
  const boss = a.last("boss").boss; assert.ok(boss && boss.hp === boss.max, JSON.stringify(a.out.map(m => m.t)));
  let n = 0; while (!a.last("bossDown") && n++ < 400) { adv(500); await a.say({ t: "hit", id: boss.id, d: 40 }); }
  const down = a.last("bossDown"); assert.ok(down, "보스를 잡았다"); assert.equal(down.mine, down.rank[0].dmg); assert.ok(down.mine >= boss.max);
  await new Promise(r => setTimeout(r, 5));
  w = new World(s); const a2 = mkConn(w, a.kept); assert.equal(a2.st.id, a.id);
  adv(30e3); await a2.say({ t: "board" }); assert.equal(a2.of("boss").length, 0, "다시 나오지 않는다");
  const g = mkConn(w); await g.say({ t: "hello", v: 3 }); assert.equal(g.last("welcome").boss.hp, 0);
  T = Date.UTC(2026, 10, 29, 3, 31, 0); adv(2500); await a2.say({ t: "board" }); assert.equal(a2.of("bossEnd").length, 0); assert.equal(w.bosses.size, 0);
});

test("번개 모임: 서버가 잠들었다 알람으로 깨어나도 마감을 알린다", async () => {
  const s = mkStore(); let w = new World(s);
  const a = await mkChar(w, "모임이");
  T = Date.UTC(2026, 10, 29, 4, 1, 0); adv(2500); await a.say({ t: "board" }); const m = a.last("meetup").meetup; assert.ok(m.spot);
  await new Promise(r => setTimeout(r, 5));
  assert.equal(w.nextTick(), Date.UTC(2026, 10, 29, 4, 10, 1, 500));
  T = w.nextTick(); w = new World(s); const a2 = mkConn(w, a.kept);
  await w.initEv(); w.tick();                       // alarm()이 하는 일
  assert.equal(a2.last("meetupEnd").id, m.id);
  w.tick(); assert.equal(a2.of("meetupEnd").length, 1);
});

test("옛 저장 형식(기록 안의 세이브)을 옮긴다, 깨어난 연결은 hello 없이 이어진다", async () => {
  const s = mkStore(); let w = new World(s);
  const a = await mkChar(w, "옛사람"), b = await mkChar(w, "새사람");
  const rec = s.db.get("c:" + a.id); rec.save = "{\"old\":1}"; rec.saveAt = 1234; s.db.set("c:" + a.id, rec);
  w = new World(s); const b2 = mkConn(w, b.kept), a2 = mkConn(w);
  await a2.say({ t: "hello", v: 3, tok: a.tok });
  assert.equal(a2.last("welcome").you.save, "{\"old\":1}"); assert.equal(a2.last("welcome").you.saveAt, 1234);
  assert.ok(!("save" in s.db.get("c:" + a.id))); assert.equal(s.db.get("s:" + a.id).s, "{\"old\":1}");
  assert.ok(b2.last("join"), "깨어난 연결도 알림을 받는다");
  adv(2000); await b2.say({ t: "chat", m: "안녕 <b>" }); assert.equal(a2.last("chat").m, "안녕 <b>");
  w = new World(s); const g = mkConn(w); await g.say({ t: "hello", v: 3 }); assert.equal(g.last("welcome").chat.length, 1, "최근 채팅도 남는다");
  await w.close(mkConn(w, b.kept)); assert.ok(s.db.get("c:" + b.id).since > 0);
});

test("도배하면 끊는다, 꽉 차면 받지 않는다", async () => {
  const w = new World(mkStore());
  const a = await mkChar(w, "도배꾼");
  for (let i = 0; i < 320; i++) await a.say({ t: "ping" });
  assert.equal(a.closed, 1008); assert.equal(w.onlineCount(), 0);
  const cs = []; for (let i = 0; i < 400; i++) cs.push(mkConn(w));
  const x = mkConn(w); assert.equal(x.ok, false); assert.equal(x.out[0].code, "full");
});

test("요청 수 집계와 오래 안 온 캐릭터 정리", async () => {
  const init = {}; const old = T - 90 * 864e5;
  for (let i = 0; i < 5100; i++) { const id = "cx" + i; init["c:" + id] = { id, name: "옛" + i, sid: "2020-1" + String(i).padStart(4, "0"), role: "student", lv: i < 100 ? 5 : 1, lastSeen: old + i, created: old, saveAt: i < 100 ? 1 : 0 }; }
  init["c:cnew"] = { id: "cnew", name: "요즘", sid: "2026-19999", role: "student", lv: 1, lastSeen: T - 864e5, created: T - 864e5 };
  const s = mkStore(init), w = new World(s);
  const a = mkConn(w); await a.say({ t: "hello", v: 3 }); await a.say({ t: "ping" });
  const u = w.usagePub(); assert.equal(u.conns, 1); assert.equal(u.msgs, 2); assert.equal(u.req, 2); assert.equal(u.limit, 100000);
  assert.equal(await w.maintain(), 300); assert.equal(w.chars.size, 4801);
  assert.ok(w.chars.has("cnew") && w.chars.has("cx5"), "최근 캐릭터와 키운 캐릭터는 남는다"); assert.ok(!w.chars.has("cx100") && s.db.get("c:cx100") == null);
  assert.equal(await w.maintain(), 0, "하루에 한 번만");
  adv(864e5 + 1000); await a.say({ t: "ping" }); assert.equal(w.usagePub().prev.req, 2); assert.equal(w.usagePub().msgs, 1);
});

test("공동 목표: 걸음을 서버가 합치고, 채우면 모두에게 알린다. 포스트잇: 붙이기, 하트, 지우기, 잠든 뒤에도 남기", async () => {
  const s = mkStore(); let w = new World(s);
  const a = await mkChar(w, "걷는이", { x: 0, z: 0 }), b = await mkChar(w, "읽는이", { x: 5, z: 5 });
  const g = w.ensureGoal(); g.k = "walk"; g.target = 50; g.val = 0; g.by = {}; g.done = false;
  for (let i = 1; i <= 12; i++) { adv(300); await a.say({ t: "p", x: i * 5, z: 0, mv: 1 }); }
  const d = a.last("goalDone"); assert.ok(d && d.goal.done && d.goal.mine >= 50, JSON.stringify(a.out.slice(-2)));
  assert.equal(b.last("goalDone").goal.mine, 0);
  adv(300); await a.say({ t: "p", x: 2000, z: 0, mv: 1 });     // 순간이동은 세지 않는다
  adv(9000); await b.say({ t: "save", pub: {} }); assert.ok(b.last("saved").goal.done);
  // 포스트잇
  adv(1000); await a.say({ t: "mark", m: "여기 노을 맛집 http://x.com 010-1234-5678" });
  const mk = b.last("mark").mark; assert.ok(mk && /노을 맛집/.test(mk.m) && !/x\.com|1234/.test(mk.m), JSON.stringify(mk));
  adv(1000); await a.say({ t: "mark", m: "또" }); assert.equal(a.last("err").code, "mark");
  adv(2000); await b.say({ t: "markLike", id: mk.id }); assert.equal(a.last("markLike").likes, 1);
  adv(2000); await b.say({ t: "markLike", id: mk.id }); assert.equal(w.marks[0].likes, 1, "하트는 한 번");
  await b.say({ t: "markDel", id: mk.id }); assert.equal(w.marks.length, 1, "남의 글은 못 지운다");
  await new Promise(r => setTimeout(r, 5));
  w = new World(s); const c = mkConn(w); await c.say({ t: "hello", v: 3 });
  assert.equal(c.last("welcome").marks.length, 1); assert.ok(c.last("welcome").goal.done);
  const a2 = mkConn(w, a.kept); await a2.say({ t: "markDel", id: mk.id }); assert.equal(w.marks.length, 0); assert.ok(c.out.length);
});

test("랭킹: 점수 보고, 범위와 증가 속도 검사, 순위, 주간, 차단, 휴면 뒤에도 남기, 옛 키는 그대로", async () => {
  const s = mkStore(); let w = new World(s);
  const a = await mkChar(w, "랭커가"), b = await mkChar(w, "랭커나"), c = await mkChar(w, "랭커다");
  assert.equal(a.last("welcome") ? a.last("welcome").lb : 1, 1);
  const lists0 = s.st.lists;
  // 처음 보고: 캐릭터 나이 하루치까지만(도감 하루 60)
  await a.say({ t: "score", s: { dex: 500, "race.hill": 10, "race.loop": 130.456, "mg.seat": 30, "mg.nope": 5, "bad kind": 1, legend: 3 } });
  assert.equal(s.st.lists, lists0 + 1, "r: 를 한 번만 훑는다");
  let r = s.db.get("r:" + a.id); assert.ok(r, "기록 저장");
  assert.equal(r.a.dex, 60, "처음 값은 하루치로 자른다"); assert.ok(!("race.hill" in r.a), "너무 빠른 레이스 기록은 버린다"); assert.equal(r.a["race.loop"], 130.46);
  assert.equal(r.a["mg.seat"], 30); assert.ok(!("mg.nope" in r.a) && !("bad kind" in r.a)); assert.ok(r.sus >= 2); assert.equal(r.a.lv, 1);
  // 25초 안에 또 보내면 받지 않는다
  await a.say({ t: "score", s: { legend: 9 } }); assert.equal(s.db.get("r:" + a.id).a.legend, 3);
  adv(30e3);
  await a.say({ t: "score", s: { legend: 9, dex: 1000 } }); r = s.db.get("r:" + a.id);
  assert.equal(r.a.legend, 9); assert.ok(r.a.dex <= 91, "처음 날은 하루치 반만 더 " + r.a.dex);
  adv(864e5); await a.say({ t: "score", s: { dex: 1000 } }); r = s.db.get("r:" + a.id); assert.ok(r.a.dex >= 145 && r.a.dex <= 152, "하루 지나면 하루치만큼 " + r.a.dex);
  await b.say({ t: "score", s: { "race.loop": 120, "mg.seat": 50, dex: 10 } });
  await c.say({ t: "score", s: { "race.loop": 125, "mg.seat": 10 } });
  adv(1300);
  await c.say({ t: "rank", k: "race.loop", s: "all" }); let rk = c.last("rank");
  assert.deepEqual(rk.top.map(x => x.name), ["랭커나", "랭커다", "랭커가"], "시간은 짧을수록 위"); assert.equal(rk.me.r, 2); assert.equal(rk.n, 3);
  await c.say({ t: "block", id: b.id }); adv(1300);
  await c.say({ t: "rank", k: "mg.seat", s: "all" }); rk = c.last("rank");
  assert.ok(!rk.top.some(x => x.id === b.id), "차단한 사람은 숨긴다"); assert.equal(rk.me.r, 3, "내 순위는 그대로");
  adv(1300); await c.say({ t: "rank", k: "lv", s: "all" }); assert.equal(c.last("rank").n, 3);
  adv(1300); await c.say({ t: "rank", k: "dex", s: "week" }); rk = c.last("rank"); assert.ok(rk.top.length === 1 && rk.top[0].id === a.id, "주간은 이번 주 늘어난 양");
  adv(1300); await c.say({ t: "rank", k: "dex", s: "ch" }); assert.ok(c.last("rank").top.length >= 1);
  adv(1300); await c.say({ t: "rank", k: "what.ever" }); assert.equal(c.last("rank").bad, 1);
  w.chars.get(a.id).dept = "물리천문학부"; w.chars.get(c.id).dept = "물리천문학부";
  adv(1300); await c.say({ t: "rank", k: "race.loop", s: "dept" }); rk = c.last("rank");
  assert.deepEqual(rk.top.map(x => x.id), [c.id, a.id], "같은 학과만"); assert.equal(rk.me.r, 1); assert.equal(rk.me.up, null); assert.ok(rk.end > Date.now());
  adv(1300); await a.say({ t: "rank", k: "race.loop", s: "dept" }); assert.equal(a.last("rank").me.up, 125, "다음 순위 값");
  // 잠들었다 깨도 남는다, 다음 주에는 지난주 상위가 보상 안내로 온다
  adv(8 * 864e5);
  w = new World(s); const a2 = mkConn(w, a.kept); await a2.say({ t: "rank", k: "mg.seat", s: "week" });
  rk = a2.last("rank"); assert.equal(rk.n, 0, "새 주에는 주간이 비어 있다"); assert.ok(s.db.get("lb:prev"));
  adv(1300); await a2.say({ t: "rank", k: "mg.seat", s: "all" }); rk = a2.last("rank"); assert.equal(rk.top.length, 3);
  assert.ok(Array.isArray(rk.aw));
  adv(30e3); await a2.say({ t: "score", s: { shiny: 2, mats: 30, badges: 12, titles: 5 } }); r = s.db.get("r:" + a.id);
  assert.ok(r.a.shiny === 2 && r.a.mats === 30 && r.a.badges === 12 && r.a.titles === 5, "수집 종류 " + JSON.stringify(r.a));
  for (const k of s.db.keys()) assert.ok(/^(c:|s:|ev:|meta:|r:|lb:prev$)/.test(k), "모르는 키 " + k);
  // 캐릭터를 지우면 기록도 지운다
  await w.removeChar(w.chars.get(b.id)); assert.ok(!s.db.has("r:" + b.id) || s.db.get("r:" + b.id) == null);
});

const carMsg=(c,op,id,more={})=>c.say({t:"car",op,id,...more});
const lastCar=(c,op)=>c.out.findLast(m=>m.t==="car"&&m.op===op);
const roadCar={id:"p:1.3:1.0",source:"parked",model:FleetSpawn.parkedModel(1.3,1),kind:"car",x:1.3,z:1,yaw:0,hp:100};
async function carClients(w,names){
  const clients=[];
  for (const name of names) {
    const c=await mkChar(w,name);
    assert.equal(c.last("created").cars,1);
    await c.say({t:"p",x:1,z:1});await carMsg(c,"sync");clients.push(c);
  }
  return clients;
}
test("one driver reservation per channel, independent passengers and explicit nearby takeover",async()=>{
  const w=new World(mkStore()),[a,b,c]=await carClients(w,["운전자갑","운전자을","동승학생"]);
  const guest=mkConn(w);await guest.say({t:"hello",v:4});
  await carMsg(guest,"drive",roadCar.id,roadCar);assert.equal(guest.last("err").code,"no_char");
  await Promise.all([a,b].map(k=>carMsg(k,"drive",roadCar.id,roadCar)));
  const [driver,other]=lastCar(a,"ack").ok?[a,b]:[b,a];
  assert.equal(lastCar(other,"ack").reason,"occupied");
  await carMsg(c,"ride",roadCar.id);assert.deepEqual(lastCar(c,"state").car.passengers,[c.id]);
  await carMsg(driver,"pose",roadCar.id,{x:1,z:3,v:15,yaw:0,hp:95});
  await carMsg(other,"take",roadCar.id);assert.equal(lastCar(other,"ack").reason,"moving");
  adv(280);await carMsg(driver,"pose",roadCar.id,{x:1,z:4,v:0,yaw:0});
  await carMsg(other,"take",roadCar.id);
  const seat=lastCar(other,"state").car;
  assert.equal(seat.driver,other.id);assert.deepEqual(seat.passengers,[c.id]);assert.equal(driver.st.carId,null);
  await carMsg(driver,"pose",roadCar.id,{x:5,z:6,v:0,yaw:1,hp:1});
  await carMsg(c,"pose",roadCar.id,{x:5,z:6,v:0,yaw:1,hp:1});
  await c.say({t:"p",x:2000,z:2000});assert.equal(c.st.z,4);
  assert.equal(w.vehicles.car(other).hp,95);
  await carMsg(other,"pose",roadCar.id,{x:2000,z:1,v:0,yaw:0,hp:99});
  assert.equal(lastCar(other,"correct").car.z,4);
  const d=mkConn(w);await d.say({t:"hello",v:4,ch:2});adv(3100);
  await d.say({t:"create",name:"다른채널",pin:"2468",role:"student",ch:2});await carMsg(d,"sync");
  assert.deepEqual(lastCar(d,"sync").cars,[]);
  await d.say({t:"p",x:1,z:1});
  await carMsg(d,"drive",roadCar.id,roadCar);assert.equal(lastCar(d,"state").car.driver,d.st.id);
});
test("a voluntary dismount carries only the departing occupant's accepted speed, once",async()=>{
  const w=new World(mkStore()),[driver,passenger]=await carClients(w,["운전하차","동승하차"]);
  const id=roadCar.id;
  await carMsg(driver,"drive",id,roadCar);
  await carMsg(passenger,"ride",id);
  await carMsg(driver,"pose",id,{x:1,z:1,yaw:0,v:32});
  await carMsg(passenger,"leave",id,{voluntary:true,x:1,z:1,yaw:0,v:0});
  const first=lastCar(driver,"state");
  assert.deepEqual(first.exit,{id:passenger.id,speed:32});
  assert.equal(first.car.v,32);assert.equal(first.car.driver,driver.id);
  await carMsg(passenger,"leave",id,{voluntary:true});
  assert.equal(lastCar(passenger,"ack").reason,"seat");assert.equal(lastCar(driver,"state"),first);
  await carMsg(driver,"leave",id,{voluntary:true,x:1,z:1,yaw:0,v:-18});
  const last=lastCar(passenger,"state");
  assert.deepEqual(last.exit,{id:driver.id,speed:-18});
  assert.equal(last.car.v,-18);assert.equal(last.car.driver,null);
  adv(1000);await carMsg(driver,"sync");
  const reverse=lastCar(driver,"sync").cars[0];
  assert.equal(reverse.exit,undefined);assert(reverse.v<0&&reverse.v>-18&&reverse.z<1);
  adv(5000);await carMsg(driver,"sync");
  const stop=lastCar(driver,"sync").cars[0];assert.equal(stop.v,0);assert.equal(stop.coast,undefined);
  for(const p of [driver,passenger])await p.say({t:"p",x:stop.x,z:stop.z});

  await carMsg(driver,"drive",id);await carMsg(passenger,"ride",id);
  await carMsg(driver,"pose",id,{x:stop.x,z:stop.z,yaw:0,v:32});
  await carMsg(passenger,"leave",id);assert.equal(lastCar(driver,"state").exit,undefined);
  await carMsg(driver,"leave",id,{voluntary:true,x:stop.x,z:stop.z,yaw:0,v:32,hp:0});
  assert.equal(lastCar(passenger,"state").exit,undefined);
  assert.equal(lastCar(passenger,"state").car.hp,0);
});
test("driverless coasting restores mid-roll, carries passengers and parks once at the bounded endpoint",async()=>{
  const store=mkStore(),w=new World(store),[driver,pax,peer]=await carClients(w,["관성운전","관성동승","관성확인"]);
  const id=roadCar.id;
  await carMsg(driver,"drive",id,roadCar);await carMsg(pax,"ride",id);
  await carMsg(driver,"leave",id,{voluntary:true,x:1,z:1,yaw:0,v:25,coastLimit:12});
  const release=lastCar(peer,"state").car;
  assert.equal(release.v,25);assert.deepEqual(release.passengers,[pax.id]);assert.equal(release.coast.limit,12);
  assert.equal(store.db.get("cars:1")[0].z,13);
  await carMsg(peer,"drive",id);assert.equal(lastCar(peer,"ack").reason,"moving");
  adv(200);
  const timers=[],restored=new World(store,{defer:(f,ms)=>timers.push([T+ms,f])});
  const rider=mkConn(restored,pax.kept),viewer=mkConn(restored,peer.kept);
  await carMsg(viewer,"sync");
  const moving=lastCar(viewer,"sync").cars[0];
  assert(moving.z>1&&moving.z<13&&moving.v>0&&moving.v<25);assert.equal(moving.z,rider.st.z);
  assert.deepEqual(moving.passengers,[pax.id]);
  adv(80);await carMsg(rider,"leave",id,{voluntary:true,v:0});
  const left=lastCar(viewer,"state");
  assert(left.exit.speed<moving.v&&left.exit.speed>0);assert.equal(left.car.coast.at,release.coast.at);
  assert.deepEqual(left.car.passengers,[]);
  adv(2000);for(const [at,run] of timers)if(at<=T)run();
  const stop=lastCar(viewer,"state").car;assert.equal(stop.z,13);assert.equal(stop.v,0);assert.equal(stop.coast,undefined);
  await restored.vehicles.room(viewer.st.ch).write;
  assert.equal(store.db.get("cars:1")[0].coast,undefined);
  const next=new World(store),late=mkConn(next,peer.kept);await carMsg(late,"sync");
  const parked=lastCar(late,"sync").cars[0];assert.equal(parked.z,13);assert.equal(parked.v,0);assert.equal(parked.coast,undefined);
  await viewer.say({t:"p",x:stop.x,z:stop.z});await carMsg(viewer,"drive",id);assert.equal(lastCar(viewer,"ack").ok,1);
});
test("a driver cannot extend a coast through a shared car or recall a rolling personal vehicle",async()=>{
  const store=mkStore(),w=new World(store),[driver,peer]=await carClients(w,["관성차주","앞차운전"]);
  const car=(owner,z)=>({id:"own:"+owner.id+":ray",source:"owned",model:"ray",kind:"car",x:1,z,yaw:0});
  const own=car(driver,1),ahead=car(peer,11);
  await carMsg(driver,"summon",own.id,own);
  await carMsg(peer,"summon",ahead.id,ahead);await carMsg(peer,"leave",ahead.id);
  await carMsg(driver,"leave",own.id,{voluntary:true,x:1,z:1,yaw:0,v:25,coastLimit:99999});
  const q=lastCar(peer,"state").car.coast;
  assert(q.limit>0&&q.limit<10-FleetSpecs.ray.length);
  adv(210);await carMsg(driver,"summon",own.id,own);assert.equal(lastCar(driver,"ack").reason,"moving");
  await carMsg(driver,"despawn",own.id);assert.equal(lastCar(driver,"ack").reason,"moving");
  const parked=store.db.get("cars:1").find(c=>c.id===own.id);
  assert.equal(parked.z,own.z+q.limit);
});
test("capacity, proximity and authenticated personal vehicle creation are enforced independently",async()=>{
  const w=new World(mkStore()),[driver,...others]=await carClients(w,["야간기사","학생하나","학생둘","학생셋","학생넷"]);
  const carId=roadCar.id,moto={id:"t:18",source:"traffic",model:"pcx",kind:"moto",x:1,z:1,yaw:0};
  await carMsg(driver,"drive",carId,roadCar);
  for (const passenger of others.slice(0,3)){
    await carMsg(passenger,"ride",carId);assert.equal(lastCar(passenger,"ack").ok,1);
  }
  const last=others[3];
  await carMsg(last,"ride",carId);assert.equal(lastCar(last,"ack").reason,"full");
  await carMsg(last,"drive",moto.id,moto);assert.equal(lastCar(last,"ack").ok,1);
  await carMsg(others[0],"leave",carId);adv(300);await carMsg(others[0],"ride",moto.id);
  await carMsg(others[1],"leave",carId);adv(300);await carMsg(others[1],"ride",moto.id);
  assert.equal(lastCar(others[1],"ack").reason,"full");
  await others[1].say({t:"p",x:40,z:40});await carMsg(others[1],"take",carId);
  assert.equal(lastCar(others[1],"ack").reason,"far");
  const owner="own:"+others[1].id+":sl63";
  await carMsg(others[1],"summon",owner,{source:"owned",model:"sl63",kind:"car",x:56,z:40,yaw:0});
  assert.equal(lastCar(others[1],"ack").ok,1);
  await carMsg(others[1],"leave",owner);adv(300);
  await carMsg(others[1],"summon",owner,{x:448,z:435,yaw:0});assert.equal(lastCar(others[1],"ack").reason,"invalid");
  await carMsg(others[1],"drive","p:0.0:0.0",{...roadCar,id:"p:0.0:0.0",x:40,z:40});
  assert.equal(lastCar(others[1],"ack").reason,"invalid");
});
test("occupied vehicles survive hibernation; disconnect and reconnect recover the empty seat and final parking spot",async()=>{
  const store=mkStore(),w=new World(store),[a,b]=await carClients(w,["늦은기사","기숙사생"]);
  await carMsg(a,"drive",roadCar.id,roadCar);await carMsg(b,"ride",roadCar.id);
  for(let i=1;i<=12;i++){
    adv(210);await carMsg(a,"pose",roadCar.id,{x:1,z:1+i,v:5,yaw:0,hp:84});
  }
  assert.equal(store.db.has("cars:1"),false,"active movement performs no vehicle storage writes");
  const next=new World(store),b2=mkConn(next,b.kept),a2=mkConn(next,a.kept);
  await carMsg(a2,"sync");const restored=lastCar(a2,"sync").cars[0];
  assert.equal(restored.z,13);assert.deepEqual(restored.passengers,[b.id]);assert.equal(restored.driver,a.id);
  adv(220);await carMsg(a2,"pose",roadCar.id,{x:1,z:14,yaw:0,v:5,hp:84});
  await next.close(a2);const parked=lastCar(b2,"state").car;
  assert.equal(parked.driver,null);assert.deepEqual(parked.passengers,[b.id]);assert.equal(parked.z,14);assert.equal(parked.v,0);
  const back=mkConn(next);await back.say({t:"hello",v:4,tok:a.tok});await carMsg(back,"sync");
  assert.equal(lastCar(back,"sync").cars[0].driver,null);
  await next.close(b2);const cold=new World(store),r=mkConn(cold);await r.say({t:"hello",v:4,tok:a.tok});await carMsg(r,"sync");
  const old=lastCar(r,"sync").cars[0];assert.equal(old.z,14);assert.deepEqual(old.passengers,[]);assert.equal(old.hp,84);
});
test("negotiated vehicle motion preserves old clients, view changes, seat ownership and restored sockets",async()=>{
  const store=mkStore(),w=new World(store),[driver,rider,legacy,far]=await carClients(w,["동작차주","동작동승","옛운전자","먼운전자"]);
  const scripts={window:{},performance};
  runInNewContext(readFileSync(new URL("../net-rides.js",import.meta.url),"utf8"),scripts);
  let subscribe;
  const rides=scripts.window.createNetworkRides({G:{P:{x:0,z:0}},send:m=>{subscribe=m;return true;},
    hidden:()=>false,actor:()=>null,exitAvatar:()=>null,invalidate(){}});
  rides.connect(1,rider.id,1);assert.equal(subscribe.motion,1);
  adv(800);
  for(const c of [driver,rider,far])await c.say(subscribe);
  rides.receive(lastCar(rider,"sync"));
  await far.say({t:"p",x:900,z:900});
  const car={...roadCar,id:"own:"+driver.id+":sl63",model:"sl63",source:"owned"};
  await carMsg(driver,"summon",car.id,car);await carMsg(rider,"ride",car.id);
  const seatSnapshot=lastCar(rider,"state");rides.receive(seatSnapshot);assert.equal(rides.mine().role,"passenger");
  const input=(z,v=3,extra={})=>({x:1,z,v,yaw:.2,hp:99,roof:true,...extra});
  for(const c of [driver,rider,legacy,far])c.clear();
  adv(225);await carMsg(driver,"pose",car.id,input(2));
  const short=lastCar(rider,"motion");assert(short);assert.equal(short.car.roof,true);
  assert.equal(lastCar(legacy,"motion"),undefined);assert.equal(lastCar(legacy,"state").car.passengers[0],rider.id);
  assert.equal(far.of("car").length,0);assert.equal(short.car.passengers,undefined);
  rides.receive(short);assert.equal(rides.get(car.id).hp,99);assert.equal(rides.get(car.id).roof,true);
  const reserved=rides.mine();assert.equal(reserved.role,"passenger");
  adv(225);await carMsg(driver,"pose",car.id,input(3,4,{roof:false}));
  rides.receive(lastCar(rider,"motion"));rides.receive(short);
  assert.equal(rides.get(car.id).v,4);assert.equal(rides.get(car.id).roof,false);assert.equal(rides.mine(),reserved);
  assert.equal(seatSnapshot.car.v,0);
  assert.equal(rides.seatOf(driver.id).role,"driver");
  // A client with a missing model repairs it at the periodic all-viewer snapshot.
  rides.receive({op:"gone",id:car.id});rides.receive(short);assert.equal(rides.get(car.id),null);
  adv(2100);await carMsg(driver,"pose",car.id,input(4));
  rides.receive(lastCar(far,"state"));assert.equal(rides.mine().role,"passenger");
  adv(250);await far.say({t:"p",x:1,z:3});await carMsg(driver,"pose",car.id,input(5));
  assert.equal(lastCar(far,"motion").car.z,5);
  const restored=new World(store),r2=mkConn(restored,rider.kept),d2=mkConn(restored,driver.kept),l2=mkConn(restored,legacy.kept);
  adv(225);await carMsg(d2,"pose",car.id,input(6)); // first global refresh after waking
  adv(225);await carMsg(d2,"pose",car.id,input(7));rides.receive(lastCar(r2,"motion"));
  assert.equal(lastCar(l2,"state").car.z,7);assert.equal(lastCar(l2,"motion"),undefined);
  adv(225);await carMsg(d2,"pose",car.id,input(7,0));
  assert.equal(lastCar(r2,"state").car.v,0);
  adv(225);await carMsg(r2,"leave",car.id);rides.receive(lastCar(r2,"state"));assert.equal(rides.mine(),null);
  assert.equal(rides.seatOf(driver.id).role,"driver");assert.equal(lastCar(l2,"state").car.passengers.length,0);
});
test("parked collision impulses, destruction, stationary repair and ownership of remote summon/sale",async()=>{
  const s=mkStore(),w=new World(s),[a,b]=await carClients(w,["차고주인","조수석"]);
  const own={id:"own:"+a.id+":sl63",source:"owned",kind:"car",model:"sl63",x:1,z:1,yaw:0};
  await carMsg(b,"summon",own.id,own);assert.equal(lastCar(b,"ack").ok,0);
  await carMsg(a,"summon",own.id,own);await carMsg(b,"ride",own.id);assert.equal(lastCar(b,"ack").ok,1);
  await carMsg(a,"pose",own.id,{x:1,z:1.1,yaw:0,v:18,hp:89});
  const other={...roadCar,id:"p:1.0:4.0",x:1,z:4,model:FleetSpawn.parkedModel(1,4)};
  await carMsg(a,"hit",own.id,{other:other.id,otherVehicle:other});
  const hit=lastCar(a,"impact");assert.ok(hit.vz<0&&hit.damage>0);assert.deepEqual(lastCar(b,"impact"),hit);
  assert.equal(lastCar(b,"bump").id,other.id);
  const cars=w.vehicles.room(a.st.ch).cars;
  assert.ok(cars.get(own.id).hp<89);assert.ok(cars.get(other.id).hp<100&&cars.get(other.id).z>4);
  const hp=cars.get(own.id).hp;adv(120);await carMsg(a,"hit",own.id,{other:other.id});assert.equal(cars.get(own.id).hp,hp);
  await carMsg(a,"leave",own.id,{x:1,z:2,v:0,yaw:0,hp:0});
  assert.equal(cars.get(own.id).hp,0);assert.equal(b.st.carId,null);assert.equal(a.st.carId,null);
  await carMsg(a,"repair",own.id);assert.equal(cars.get(own.id).hp,100);
  await a.say({t:"p",x:300,z:300});
  adv(400);await carMsg(a,"summon",own.id,{x:310,z:301,yaw:2});assert.equal(cars.get(own.id).x,310);
  await carMsg(a,"despawn",own.id);assert.equal(lastCar(a,"ack").ok,0);
  await carMsg(a,"leave",own.id);await carMsg(b,"despawn",own.id);assert.equal(lastCar(b,"ack").ok,0);
  adv(300);await carMsg(a,"despawn",own.id);assert.ok(!cars.has(own.id));assert.equal(lastCar(b,"gone").id,own.id);
});

test("old parked personal cars retain their owner, condition and position after fleet replacement",async()=>{
  const storage=mkStore(),first=new World(storage),[owner]=await carClients(first,["오래된차주"]);
  const old={...roadCar,id:"own:"+owner.id+":sedan",source:"owned",model:"sedan",x:8,z:9,
    hp:71,rev:T,passengers:[],driver:null,v:0};
  await storage.put("cars:1",[old]);
  const cold=new World(storage),conn=mkConn(cold);
  await conn.say({t:"hello",v:4,tok:owner.tok});await carMsg(conn,"sync");
  const car=lastCar(conn,"sync").cars[0];
  assert.deepEqual([car.id,car.model,car.x,car.z,car.hp],["own:"+owner.id+":sl63","sl63",8,9,71]);
  await conn.say({t:"p",x:8,z:9});await carMsg(conn,"drive",car.id);
  assert.equal(lastCar(conn,"state").car.driver,owner.id);
});
test("campus traffic keeps 18 cars and two PCXs, shared IDs and the separate owned research rover",async()=>{
  const w=new World(mkStore()),[a,b]=await carClients(w,["연구로버","순환기사"]);
  const hour=lastCar(a,"sync").fleetHour,models=FleetSpawn.trafficModels(hour);
  assert.equal(models.length,20);assert.equal(models.filter(id=>id==="pcx").length,2);
  adv(3600000);const newcomer=mkConn(w);
  await newcomer.say({t:"hello",v:4,ch:1});await newcomer.say({t:"create",name:"늦은동승",pin:"2468",role:"student",ch:1});
  await carMsg(newcomer,"sync");assert.equal(lastCar(newcomer,"sync").fleetHour,hour);
  for(const i of [11,17,18,19]){
    const id="t:"+i,model=models[i];adv(600);
    await carMsg(b,"drive",id,{...roadCar,id,source:"traffic",model,kind:FleetSpecs[model].kind});
    assert.equal(lastCar(b,"ack").ok,1);await carMsg(b,"leave",id);
  }
  adv(600);await carMsg(b,"drive","t:20",{...roadCar,id:"t:20",source:"traffic",model:"pcx",kind:"moto"});
  assert.equal(lastCar(b,"ack").ok,0);
  const id="own:"+a.id+":rover",rover={...roadCar,id,model:"rover",kind:"car",source:"owned"};
  await carMsg(a,"summon",id,rover);assert.equal(lastCar(a,"ack").ok,1);
  await carMsg(b,"ride",id);assert.equal(lastCar(b,"ack").ok,1);
  assert.equal(lastCar(b,"state").car.model,"rover");
  adv(400);await carMsg(b,"leave",id);adv(400);
  await carMsg(b,"drive","t:1",{...rover,id:"t:1",source:"traffic"});assert.equal(lastCar(b,"ack").ok,0);
});
test("fleet capabilities are authoritative across passengers and sessions",async()=>{
  while(FleetSpawn.trafficModels(Math.floor(T/3600000))[7]!=="roadster")adv(3600000);
  const w=new World(mkStore()),[a,b,c,observer]=await carClients(w,["교수운전","탑승학생","두번째손님","지상관찰"]);
  adv(800);await carMsg(observer,"sync",undefined,{motion:1});
  await carMsg(a,"drive","t:10",{...roadCar,id:"t:10",source:"traffic",model:"cybercab"});
  assert.equal(lastCar(a,"ack").ok,0);adv(500);
  await carMsg(a,"drive","t:10",{...roadCar,id:"t:10",source:"traffic",model:"roadster"});
  assert.equal(lastCar(a,"ack").ok,0);
  adv(600);
  const owned={...roadCar,source:"owned",id:"own:"+a.id+":sl63",model:"sl63"};
  await carMsg(a,"summon",owned.id,owned);
  await carMsg(b,"ride",owned.id);
  await carMsg(c,"ride",owned.id);assert.equal(lastCar(c,"ack").reason,"full");
  await carMsg(a,"pose",owned.id,{x:1,z:1,yaw:0,v:0,roof:true});
  assert.equal(lastCar(b,"state").car.roof,true);
  adv(250);await carMsg(a,"pose",owned.id,{x:1,z:1,yaw:0,v:0,alt:2});
  assert.equal(lastCar(a,"correct").car.alt,0);
  await carMsg(a,"leave",owned.id);
  const car={...roadCar,source:"traffic",id:"t:7",model:"roadster"};
  adv(8*3600000); // An existing session keeps the fleet it saw at login.
  await carMsg(b,"leave",owned.id);
  adv(600);await carMsg(a,"drive",car.id,car);
  await carMsg(b,"ride",car.id);assert.equal(lastCar(b,"ack").ok,1);
  await carMsg(c,"ride",car.id);assert.equal(lastCar(c,"ack").reason,"full");
  adv(1000);await carMsg(a,"pose",car.id,{x:1,z:12,yaw:0,v:84,alt:7,thrust:1,boost:true});
  const flying=lastCar(c,"state").car;assert.equal(flying.alt,7);assert.equal(flying.thrust,1);assert.equal(flying.v,84);assert.equal(flying.boost,true);
  const airborne=lastCar(observer,"motion").car;assert.deepEqual([airborne.alt,airborne.thrust,airborne.boost],[7,1,true]);
  for (const occupant of [a,b]) {
    await carMsg(occupant,"leave",car.id,{voluntary:true});
    assert.equal(lastCar(occupant,"ack").reason,"airborne");assert.equal(occupant.st.carId,car.id);
  }
  await c.say({t:"p",x:1,z:12});
  await carMsg(c,"take",car.id,{from:a.id});assert.equal(lastCar(c,"ack").reason,"unavailable");
  await carMsg(c,"ride",car.id);assert.equal(lastCar(c,"ack").reason,"unavailable");
  assert.equal(lastCar(b,"state").car.alt,7);assert.equal(lastCar(b,"state").car.boost,true);
  adv(1000);await carMsg(a,"pose",car.id,{x:1,z:13,yaw:0,v:8,alt:2,thrust:.33,boost:false});
  const landing=lastCar(c,"state").car;assert.equal(landing.thrust,.33);assert.equal(landing.boost,false);
  assert.equal(lastCar(b,"state").car.alt,2);
  adv(500);await carMsg(a,"pose",car.id,{x:1,z:13,yaw:0,v:0,alt:0,thrust:0});
  assert.deepEqual(lastCar(b,"state").car.passengers,[b.id]);assert.equal(lastCar(b,"state").car.alt,0);
  await w.close(a);assert.equal(lastCar(c,"state").car.alt,0);
});
test("dispatch tickets bind a patrol NPC to one owner until it becomes a shared five-seat vehicle",async()=>{
  const store=mkStore(),w=new World(store),[a,b,c,d,e,f]=await carClients(w,["출동신고","순찰탈취","동승첫째","동승둘째","동승셋째","동승넷째"]);
  const city={...roadCar,id:"t:0",model:"avante",source:"traffic"},pose={x:1,z:2,yaw:0};
  await carMsg(a,"patrolSpawn","p:"+a.id+":fake",pose);assert.equal(lastCar(a,"ack").reason,"dispatch");
  await carMsg(a,"drive",city.id,city);
  const ticket=lastCar(a,"dispatch").ticket;
  await carMsg(b,"patrolSpawn",ticket,pose);assert.equal(lastCar(b,"ack").reason,"dispatch");
  await carMsg(a,"patrolSpawn",ticket,{...pose,x:599});assert.equal(lastCar(a,"ack").ok,0);
  await carMsg(a,"patrolSpawn",ticket,pose);assert.equal(lastCar(a,"ack").ok,1);
  let row=lastCar(b,"state").car;assert.equal(row.pursuit,a.id);assert.equal(row.npcDriver,true);assert.equal(row.model,"ioniq5police");
  await carMsg(a,"patrolSpawn",ticket,pose);assert.equal(lastCar(a,"ack").ok,0);
  await carMsg(c,"patrolRemove",ticket);assert(w.vehicles.room(a.st.ch).cars.has(ticket));
  adv(500);await carMsg(a,"patrolPose",ticket,{...pose,z:3,v:0,npcDriver:false});
  assert.equal(lastCar(b,"state").car.npcDriver,false);
  await carMsg(c,"patrolPose",ticket,{...pose,z:4,v:1,npcDriver:true});
  assert.equal(w.vehicles.room(a.st.ch).cars.get(ticket).z,3);
  await carMsg(c,"ride",ticket);assert.equal(lastCar(c,"ack").reason,"unavailable");
  // The owner can be on foot and the Worker can hibernate without losing the responding car.
  await carMsg(a,"leave",city.id);
  const again=new World(store),restore=k=>{const q=mkConn(again,k.kept);q.id=q.kept.id;return q;};
  const [host,driver,...passengers]=[a,b,c,d,e,f].map(restore);
  await carMsg(driver,"sync");row=lastCar(driver,"sync").cars.find(c=>c.id===ticket);assert.equal(row.pursuit,host.id);
  await carMsg(driver,"drive",ticket);assert.equal(lastCar(driver,"ack").ok,1);
  assert.equal(lastCar(host,"state").car.pursuit,undefined);
  adv(250);await carMsg(host,"patrolPose",ticket,{...pose,z:20,v:2,npcDriver:true});
  await carMsg(host,"patrolRemove",ticket);
  for(const p of passengers)await carMsg(p,"ride",ticket);
  assert.equal(lastCar(driver,"state").car.passengers.length,4);
  await carMsg(host,"ride",ticket);assert.equal(lastCar(host,"ack").reason,"full");
  await again.close(host);assert.equal(again.vehicles.car(driver).z,3);
  await carMsg(driver,"leave",ticket);
  assert.equal(store.db.get("cars:"+driver.st.ch).find(c=>c.id===ticket).model,"ioniq5police");
  adv(750);await carMsg(passengers[0],"drive",ticket);assert.equal(lastCar(passengers[0],"ack").ok,1);
});

test("nearby civilian incidents dispatch patrols and intercepts damage the suspect's occupied vehicle",async()=>{
  const w=new World(mkStore()),[driver,passenger]=await carClients(w,["시민신고","추격동승"]);
  await carMsg(driver,"incident","assault",{x:250,z:300});assert.equal(lastCar(driver,"dispatch"),undefined);
  await carMsg(driver,"incident","assault",{x:1,z:1});
  const id=lastCar(driver,"dispatch").ticket;
  await carMsg(driver,"patrolSpawn",id,{x:1,z:-5,yaw:0});
  const foot={x:2,z:-5,yaw:1,swing:.27};
  adv(300);await carMsg(driver,"patrolPose",id,{x:1,z:-5,yaw:0,v:0,npcDriver:false,officer:foot});
  assert.deepEqual(lastCar(passenger,"state").car.officer,foot);
  adv(300);await carMsg(driver,"patrolPose",id,{x:1,z:-5,yaw:0,v:0,npcDriver:true});
  assert.equal(lastCar(passenger,"state").car.officer,undefined);
  await carMsg(driver,"drive",roadCar.id,roadCar);
  await carMsg(passenger,"ride",roadCar.id);
  adv(500);await carMsg(driver,"patrolHit",id,{x:1,z:-2.9,yaw:0,v:16});
  const car=w.vehicles.car(driver),officer=w.vehicles.room(driver.st.ch).cars.get(id);
  assert(car.hp>0&&car.hp<100&&officer.hp<100);
  assert.equal(lastCar(passenger,"impact").hp,car.hp);
  assert.equal(lastCar(driver,"impact").hp,car.hp);
  const policeHP=officer.hp;
  await carMsg(driver,"patrolHit",id,{x:1,z:-2.9,yaw:0,v:16});
  assert.equal(officer.hp,policeHP,"continuous bumper contact applies one impulse");
  adv(3000);await carMsg(driver,"pose",roadCar.id,{x:car.x,z:car.z,yaw:0,v:6,hp:car.hp});
  await carMsg(driver,"incident","pedestrian",{x:car.x,z:car.z+1});
  assert.notEqual(lastCar(driver,"dispatch").ticket,id);
});

let fail = 0;
for (const [n, f] of tests) { try { await f(); console.log("ok   " + n); } catch (e) { fail++; console.log("FAIL " + n + "\n     " + (e.stack || e).split("\n").slice(0, 4).join("\n     ")); } }
Date.now = realNow;
console.log(fail ? `\n${fail}개 실패` : `\n모두 통과 (${tests.length})`);
process.exit(fail ? 1 : 0);

