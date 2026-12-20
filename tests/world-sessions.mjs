import assert from "node:assert/strict";
import { World } from "../server/world.js";

function makeWorld(opts) {
  const data = new Map();
  return new World({
    async get(key) { return data.get(key); },
    async put(key, value) { data.set(key, structuredClone(value)); },
    async list(prefix) { return [...data].filter(([key]) => key.startsWith(prefix)); },
  }, opts);
}

function connect(world, kept) {
  const socket = {
    inbox: [],
    send(data) { this.inbox.push(JSON.parse(data)); },
    close() {},
    keep(state) { this.kept = state; },
    say(msg) { return world.message(this, msg); },
  };
  assert.equal(world.open(socket, kept), true);
  return socket;
}

// Two applicants can both see the last place in the same channel before either submits.
async function checkEnrollment(channelAck) {
  const world = makeWorld();
  for (let i = 0; i < 39; i++) connect(world, { id: "online-" + i, ch: 1, v: 4 });
  const guests = [connect(world), connect(world)];
  await Promise.all(guests.map(g => g.say({ t: "hello", v: 4, ch: 1 })));
  world.chatLogs.set(2, [
    { id: "other", m: "이전 채팅", at: Date.now() - 3 * 3600e3 },
    { id: "other", m: "두 번째 채널", at: Date.now() },
  ]);
  assert.ok(guests.every(g => g.inbox.find(m => m.t === "welcome").ch === 1));
  await Promise.all(guests.map((g, i) => g.say({ t: "create", name: "입학" + i, pin: "7391", channelAck })));
  assert.deepEqual(world.channels().map(({ ch, n }) => [ch, n]), [[1, 40], [2, 1]]);
  for (const g of guests) {
    const result = g.inbox.find(m => m.t === "created"), welcomes = g.inbox.filter(m => m.t === "welcome");
    assert.equal(result.ch, g.st.ch);
    assert.equal(result.you.ch, result.ch);
    assert.equal(world.members.get(result.ch).has(g), true);
    if (result.ch === 2) {
      assert.deepEqual(result.chat.map(row => row.m), ["두 번째 채널"]);
      assert.deepEqual(result.chans, world.channels());
      assert.deepEqual(welcomes.map(m => m.ch), channelAck ? [1] : [1, 2]);
      if (!channelAck) assert.ok(g.inbox.indexOf(welcomes[1]) < g.inbox.indexOf(result));
    } else assert.equal(welcomes.length, 1);
  }
  const moved = guests.find(g => g.st.ch === 2);
  await world.close(moved);
  assert.equal(world.members.has(2), false);
}

const originalNow = Date.now;
try {
  let time = Date.UTC(2026, 10, 30, 3, 19, 59);
  Date.now = () => time;
  for (const ack of [undefined, 1]) await checkEnrollment(ack);
  const timers = [];
  const world = makeWorld({ defer: fn => timers.push(fn) });
  const a = connect(world, { id: "a", ch: 1, v: 4 });
  const b = connect(world, { id: "b", ch: 1, v: 4 });
  const other = connect(world, { id: "other", ch: 2, v: 4 });
  await world.init();
  for (const k of [a, b, other]) world.chars.set(k.st.id, { id: k.st.id, name: k.st.id });
  await a.say({ t: "ping" });
  let ensured = 0;
  const ensure = world.ensureBoss.bind(world);
  world.ensureBoss = (...args) => { ensured++; return ensure(...args); };
  time += 1000;
  await a.say({ t: "ping" });
  for (let i = 0; i < 10; i++) await a.say({ t: "ping" });
  assert.equal(ensured, 2, "Dispatch the boss boundary once for each active channel");
  assert.equal(world.bossPub(2).ch, 2);
  world.notice = { m: "임시", until: time + 1 };
  time += 2;
  await a.say({ t: "ping" });
  assert.equal(world.notice, null, "Notice expiry can fall inside a ten-minute period");

  await a.say({ t: "p", x: 1, z: 0, mv: 1 });
  b.inbox = [];
  time += 50;
  await a.say({ t: "p", x: 2, z: 0, mv: 1 });
  time += 200; // Another input arrived before the overdue flush callback ran.
  await a.say({ t: "p", x: 3, z: 0, mv: 1 });
  assert.deepEqual(b.inbox.map(m => m.a[0][1]), [3]);
  time += 10;
  await a.say({ t: "p", x: 4, z: 0, mv: 1 });
  assert.equal(timers.length, 2);
  timers.shift()();
  assert.deepEqual(b.inbox.map(m => m.a[0][1]), [3], "The outdated timer does not flush the next batch");
  time += 140;
  timers.shift()();
  assert.deepEqual(b.inbox.map(m => m.a[0][1]), [3, 4]);
  assert.ok(!other.inbox.some(m => m.t === "ps"), "Hibernated sockets still receive only their own channel");

  // Mixed v3/v4 observers get the same ordered movement and stationary rows.
  // Exercise first, middle and last exclusions even when a row has escapes or a surrogate pair.
  const packetWorld = makeWorld(), roster = [];
  for (const [id, x, v] of [["a", 0, 4], ["b", 10, 4], ["c", 20, 4], ["d", 15, 4], ["old", 12, 3]]) {
    roster.push(connect(packetWorld, { id, ch: 1, v, x, z: 0 }));
  }
  const [aa, bb, cc, idle, old] = roster;
  aa.st.inside = '"건물🎓"'; bb.st.mv = 1; bb.st.vx = 2; bb.st.vz = 1;
  function flushPacket(movers) {
    for (const s of roster) s.inbox = [];
    packetWorld.pq.set(1, { q: new Set(movers), last: 0, due: 0 });
    packetWorld.flushP(1);
  }
  const ps = (socket, peers, stationary = []) => {
    const a = peers.map(p => packetWorld.parr(p, false)).concat(stationary.map(p => packetWorld.parr(p, true)));
    assert.deepEqual(socket.inbox, a.length ? [{ t: "ps", a }] : []);
  };
  flushPacket([aa, bb, cc]);
  for (const mover of [aa, bb, cc]) ps(mover, [aa, bb, cc].filter(s => s !== mover), [idle, old]);
  ps(idle, [aa, bb, cc]);
  assert.deepEqual(old.inbox, [aa, bb, cc].map(p => packetWorld.pmsg(p, false)));
  const duplicate = connect(packetWorld, { id: "b", ch: 1, v: 2, x: 10, z: 0 });
  roster.push(duplicate);
  flushPacket([duplicate, cc, bb, aa]);
  ps(idle, [duplicate, cc, bb, aa]); ps(bb, [cc, aa]); ps(aa, [duplicate, cc, bb]);
  assert.deepEqual(duplicate.inbox, [cc, aa].map(p => packetWorld.pmsg(p, false)).concat([idle, old].map(p => packetWorld.pmsg(p, true))));
  bb.st.x = 600; time += 6000;
  flushPacket([bb, aa]);
  ps(bb, []); ps(idle, [aa]); ps(aa, [], [cc, idle, old, duplicate]);
  flushPacket([aa]); ps(aa, []); ps(idle, [aa]);

  const area = makeWorld();
  async function enroll(name, x, view) {
    const c = connect(area);
    await c.say({ t: "hello", v: 4, view });
    assert.equal(c.inbox.find(m => m.t === "welcome").view, view);
    await c.say({ t: "create", name, x, z: 0, pin: "7391" });
    return c;
  }
  const viewer = await enroll("관찰자", 0, 1), mover = await enroll("산책자", 5, 1);
  const legacy = await enroll("옛이웃", 5);
  const vid = viewer.st.id, mid = mover.st.id;
  assert.deepEqual(viewer.inbox.find(m => m.sync).a, []);
  assert.deepEqual(mover.inbox.find(m => m.sync).a.map(row => row[0]), [vid]);
  assert.ok(viewer.inbox.some(m => m.t === "ps" && m.a.some(row => row[0] === mid)), "A stationary join is visible");
  const out = (c, id) => c.inbox.filter(m => m.out?.includes(id));
  const sees = (c, id, x) => c.inbox.some(m => m.a?.some(row => row[0] === id && row[1] === x));
  for (const c of [viewer, mover, legacy]) c.inbox = [];
  async function move(c, x) { time += 180; await c.say({ t: "p", x, z: 0, mv: 1 }); }
  await move(mover, 259);
  assert.ok(sees(viewer, mid, 259));
  await move(mover, 261);
  assert.deepEqual(out(viewer, mid), [{ t: "ps", a: [], out: [mid] }], "No coordinates in an exit");
  assert.equal(out(mover, vid).length, 1, "Moving observer loses stationary peer");
  await move(mover, 600);
  assert.equal(out(viewer, mid).length, 1, "One crossing produces one exit");
  assert.ok(!legacy.inbox.some(m => m.out || m.sync), "Legacy clients retain their wire format");
  viewer.inbox = []; mover.inbox = [];
  await move(mover, 258);
  assert.ok(sees(viewer, mid, 258), "Re-entering inside the far-update throttle window is visible");
  assert.ok(sees(mover, vid, 0), "Re-entering observer rediscovers an idle player immediately");
  assert.ok(sees(mover, legacy.st.id, 5), "Re-entering observer also rediscovers an idle legacy player");

  // A fresh World has lost the per-recipient discovery map. Only the small capability bit is in the attachment.
  const awake = new World(area.store);
  const v2 = connect(awake, viewer.kept), m2 = connect(awake, mover.kept);
  await v2.say({ t: "ping" });
  assert.equal(v2.inbox.filter(m => m.sync).length, 1);
  assert.ok(m2.inbox.find(m => m.sync).a.some(row => row[0] === vid));
  await v2.say({ t: "ping" });
  assert.equal(v2.inbox.filter(m => m.sync).length, 1);
  await move(m2, 700);
  assert.equal(out(v2, mid).length, 1, "Exits still work after a quiet period and hibernation");

  for (const nextCh of [1, 2]) {
    const deferred = [], w = makeWorld({ defer: fn => deferred.push(fn) });
    async function enter(name, ch, x) {
      const s = connect(w);
      await s.say({ t: "hello", v: 4, view: 1, ch });
      await s.say({ t: "create", name, x, z: 0, pin: "7391" });
      return s;
    }
    const first = await enter("첫캐릭터", 1, 2), next = await enter("둘째캐릭터", nextCh, 100);
    const friend = await enter("친구", 1, 0), other = await enter("옆채널", 2, 105);
    const firstId = first.st.id, nextId = next.st.id, tok = next.inbox.find(m => m.t === "created").tok;
    await w.close(next);
    await first.say({ t: "p", x: 4, z: 0, mv: 1, r: 2 });
    time += 40;
    await first.say({ t: "p", x: 6, z: 0, mv: 1, r: 2, y: 4, vx: 8, in: "기숙사" });
    assert.ok(w.pq.get(1).q.has(first));
    for (const s of [first, friend, other]) s.inbox = [];
    await first.say({ t: "hello", v: 4, view: 1, tok, ch: nextCh });
    const nearby = nextCh === 1 ? friend : other, remote = nextCh === 1 ? other : friend;
    assert.ok(!w.online(firstId) && w.online(nextId));
    assert.equal(w.members.get(nextCh).has(first), true);
    assert.equal(w.members.get(1).has(first), nextCh === 1);
    assert.equal(w.chars.get(firstId).pos.x, 6);
    for (const s of [friend, other]) {
      const lifecycle = s.inbox.filter(m => m.t === "join" || m.t === "leave");
      assert.deepEqual(lifecycle.map(m => [m.t, m.char.id]), [["leave", firstId], ["join", nextId]]);
      assert.equal(lifecycle[0].char.online, false);
    }
    assert.ok(sees(nearby, nextId, 100) && !sees(remote, nextId, 100));
    assert.deepEqual(first.inbox.find(m => m.sync).a.map(r => r[0]), [nearby.st.id]);
    assert.equal(first.st.r, 0);
    assert.equal(first.st.inside, null);
    nearby.inbox = [];
    for (const fn of deferred) fn();
    assert.ok(!nearby.inbox.some(m => m.t === "ps"), "Old queued position cannot be sent as the new character");
    await nearby.say({ t: "pal", k: "wave", to: nextId });
    assert.ok(first.inbox.some(m => m.t === "pal" && m.byId === nearby.st.id));
    await remote.say({ t: "pal", k: "wave", to: nextId });
    assert.ok(remote.inbox.some(m => m.t === "pal" && m.k === "miss"));

    await first.say({ t: "save", blob: "account-save" });
    await first.say({ t: "p", x: 106, z: 0, mv: 0 });
    for (const s of [first, friend, other]) s.inbox = [];
    await first.say({ t: "hello", v: 4, view: 1, tok: nextId + ".wrong" });
    assert.ok(first.inbox.some(m => m.code === "bad_token") && !first.inbox.some(m => m.you));
    time += 1600;
    await first.say({ t: "hello", v: 4, view: 1, tok, ch: nextCh === 1 ? 2 : 1 });
    const refresh = first.inbox.find(m => m.t === "welcome");
    assert.equal(refresh.you.save, "account-save");
    assert.equal(refresh.ch, nextCh);
    assert.equal(refresh.you.pos.x, 106);
    assert.ok(first.inbox.some(m => m.sync));
    for (const s of [friend, other]) assert.ok(!s.inbox.some(m => ["join", "leave", "char"].includes(m.t)));
  }
} finally {
  Date.now = originalNow;
}

console.log("world sessions OK");
