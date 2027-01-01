// node tests/mind-memory.cjs
// NPC events only: no network, timers or persistent player profile.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "..", "npc-mind.js"), "utf8");
const noop = () => {};
let day = 12, saved;
const env = {
  console: {warn: (...a) => { throw Error(a.join(" ")); }, log: noop},
  localStorage: {getItem: () => null, setItem: (_, v) => { saved = JSON.parse(v); }},
  document: {getElementById: id => id === "mindStyle" ? {} : null, body: {classList: {toggle: noop}}},
  dispatchEvent: noop, addEventListener: noop, CustomEvent: function () {}
};
env.window = env;
const npcs = Array.from({length: 24}, (_, id) => ({id, arch: "fresh", name: "test" + id}));
const g = {npcs, P: {quests: []}, t: 0, dayIdx: () => day, wday: () => 1, hourOf: () => 11,
  post: noop, markSide: noop};
// Expose private helpers in the test context, leaving the production API untouched.
vm.runInNewContext(source.replace("window.Mind={", "window.Mind={rumorLine,hotPosts,seenPost,pDone,"), env);
env.RPG.init(g);
const M = env.Mind;
assert.equal(M.minds.size, npcs.length);
function event(i) { M.onNetEvent({t: "bossDown", name: "boss" + i, n: 2}); }

const first = M.mindOf(npcs[0]);
first.aff = 17;
first.lastTalk = 12;
first.mem.push({text: "keep", d: day});
for (let i = 0; i < 1000; i++) {
  event(i);
  const r = M.RUM.at(-1);
  const n = npcs.find(p => M.mindOf(p).heard.has(r.id));
  assert(n);
  assert.equal(M.rumorLine(n, M.mindOf(n)).r, r);
}
const current = new Set(M.RUM.map(r => r.id));
const stale = ids => Array.from(ids).filter(id => !current.has(id)).length;
const orphaned = Array.from(M.minds.values()).reduce((s,m) => s + stale(m.heard), 0);
console.log("After 1000 events, stale NPC/player entries", orphaned, stale(M.PK));
assert.equal(current.size, 40);
assert.equal(orphaned, 0);
assert.equal(stale(M.PK), 0);
assert.equal(M.PK.size, 40);
for (const r of M.RUM) {
  assert(M.PK.has(r.id));
  assert(M.rumorPct(r) > 0);
}
assert.equal(M.liveRumors().length, 40);
M.save();
assert.equal(saved.v, 1);
assert.equal(saved.pk.join(), Array.from(current).join());
assert.equal(saved.rum.length, 40);
assert.equal(saved.minds[0].aff, 17);
assert.equal(saved.minds[0].mem[0].text, "keep");
day += 2;
assert.equal(M.liveRumors().length, 0);
console.log("Current rumors, expiry, relationships and memories OK");

// Generate board activity through the public boss event handler, not a live server.
env.MIND_BOARD_LIVE = {bossDown: [{t: "{boss}", c: ["{n}"]}]};
const history = new Map();
for (let i = 0; i < 512; i++) {
  g.t = Math.floor(i / 3);
  event(i);
  assert(M.seenPost.size <= 26);
  const p = i % 41 < 10 ? M.pickPost(null) : null; // gaps longer than the 24-post feed
  if (p) history.set(p, g.t);
  const top = Array.from(history).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([p]) => p.t);
  assert.equal(M.hotPosts().join(), top.join());
}
console.log("Live posts", M.LIVE.length, "seen", M.seenPost.size, "selected", history.size);
assert.equal(M.LIVE.length, 24);
assert(M.seenPost.size <= 26);

env.__net = {players: () => Array.from({length: 4}, (_, i) =>
  ({id: "p" + i, name: "guest" + i, online: true, lv: i + 1, likes: 3, what: ""}))};
for (let d = 1; d <= 365; d++) {
  day++;
  assert.equal(M.seedPlayerRumors(false), 8);
  const latest = M.RUM.at(-1);
  assert.equal(M.seedPlayerRumors(false), 0);
  assert.equal(M.RUM.at(-1), latest);
}
console.log("Daily checks after 365 days", M.pDone.size);
assert.equal(M.pDone.size, 16);
day--;
assert.equal(M.seedPlayerRumors(false), 0);
day++;
assert.equal(M.seedPlayerRumors(true), 0);
console.log("Day boundary and repeated player updates OK");
