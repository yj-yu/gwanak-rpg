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
vm.runInNewContext(source.replace("window.Mind={", "window.Mind={rumorLine,"), env);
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
