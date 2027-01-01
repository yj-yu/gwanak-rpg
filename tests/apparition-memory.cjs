// node tests/apparition-memory.cjs
// Run the real label registry and Three.js without a renderer or a player profile.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const noop = () => {};
const ctx = { beginPath: noop, rect: noop, fill: noop, fillText: noop, measureText: () => ({width: 80}) };
let now = 0, sweep;
const env = {
  console: {log: noop, warn: noop, error: e => { throw e; }},
  document: {addEventListener: noop, createElement: () => ({getContext: () => ctx})},
  navigator: {webdriver: true}, location: {search: ""}, performance: {now: () => now},
  setInterval(fn, ms) { if(ms === 12000) sweep = fn; }, setTimeout: noop, addEventListener: noop,
  localStorage: {getItem: () => null, setItem: noop}, get: () => true
};
env.window = env;
vm.createContext(env);
const run = code => vm.runInContext(code, env);
run(read("three.min.js"));
function block(source, start, last) {
  const i = source.indexOf(start), j = source.indexOf(last, i);
  assert(i >= 0 && j > i, start);
  return source.slice(i, source.indexOf("\n", j));
}
run(block(read("ui-options.js"), "const KINDS=", "window.Labels="));
const html = read("index.html");
run(block(html, "function labelTexture(", "function makeLabel(") + "\nwindow.makeLabel = makeLabel;");
const {THREE: T, Labels, makeLabel} = env;
const scene = new T.Scene();

// Preloaded packs and an offline index exercise the normal init and frame hooks.
const pack = file => JSON.parse(read("legends/" + file + ".json"));
const fixtures = ["p03-roles-and-mountain", "p05-underground-and-ruins"]
  .flatMap(f => pack(f).apparitions).filter(a => ["ap_admin", "ap_tower_cat"].includes(a.id));
assert.equal(fixtures.length, 2);
env.LEGEND_PACKS = [{id: "test", apparitions: fixtures}];
env.fetch = () => { throw Error("offline"); };
let h = 12, day = 0, xp = 0;
const P = {x: 999, z: 999, quests: [], rep: 0};
env.RPG = {_: {xp(n) { xp += n; }}};
run(read("legends.js"));
const {Legends, RPG} = env;
Legends.load();
assert(Legends.loaded);
RPG.init({P, scene, makeLabel, hourOf: () => h, dayIdx: () => day, hAt: () => 0,
  ADMIN: [0, 0], BYDONG: new Map([["74", {c: [40, 40]}]])});
function tick(hour, ms = 300) { h = hour; now += ms; RPG.frame(ms / 1000); }

const shared = new Set();
let disposed = 0, releasedShared = 0, owned = 0;
function watch(resource) {
  owned++;
  let done = false;
  resource.addEventListener("dispose", () => { assert(!done); done = true; disposed++; });
}
function protect(resource) {
  if (shared.has(resource)) return;
  shared.add(resource);
  resource.addEventListener("dispose", () => releasedShared++);
}
function night() {
  day++;
  tick(22.5);
  assert.equal(Legends.AP.size, 2);
  assert.equal(scene.children.length, 2);
  for (const m of scene.children) for (const c of m.children) {
    if (c.isSprite) {
      protect(c.geometry);
      watch(c.material.map);
      watch(c.material);
    } else if (!c.material.transparent) {
      protect(c.geometry);
      protect(c.material);
    } else {
      watch(c.geometry);
      watch(c.material);
    }
  }
  tick(22.5, 16);
  assert.equal(releasedShared, 0);
}

for (let i = 0; i < 100; i++) {
  night();
  tick(6);
  assert.equal(Legends.AP.size, 0);
  assert.equal(scene.children.length, 0);
}
for (let i = 0; i < 4; i++) sweep();
console.log("After 100 nights: labels", Labels.count("npc"), "disposed", disposed, "of", owned);
assert.equal(Labels.count("npc"), 0);
assert.equal(disposed, owned);
assert.equal(owned, 1200);
assert.equal(shared.size, 5);

night();
const cat = Legends.AP.get("ap_tower_cat");
P.x = cat.x; P.z = cat.z;
tick(22.5, 16);
assert.equal(Labels.count("npc"), 1);
assert.equal(disposed, owned - 6);
assert(Legends.S.seen["ap_tower_cat@" + day]);
tick(22.5);
assert.equal(Legends.AP.size, 1);
assert.equal(xp, 10);
assert.equal(P.rep, 1);
Legends.reset();
assert.equal(Labels.count("npc"), 0);
assert.equal(disposed, owned);
assert.equal(scene.children.length, 0);
assert.equal(releasedShared, 0);
console.log("Apparitions: expiry, encounter, rewards, reset and shared eyes OK");

// Short-lived point labels can be emitted many times before the next registry sweep.
env.scene = scene;
env.fx = [];
run(block(html, "function floatText(", "fx.splice(i,1);") +
  "\nwindow.points = floatText; window.step = fxStep;");
for (let k = 0; k < 10; k++) {
  for (let i = 0; i < 20; i++) env.points({x: i, y: 0, z: k}, "+10", "#ffffff");
  env.step(0.5);
  assert.equal(Labels.count("damage"), 20);
  env.step(1);
  assert.equal(scene.children.length, 0);
  assert.equal(Labels.count("damage"), 0);
}
console.log("Point labels: 200 expired before the first registry sweep OK");
