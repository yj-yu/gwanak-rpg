// node tests/duck-memory.cjs
// Exercise the job hooks without WebGL, saved data, or a network connection.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const noop = () => {};
let xp = 0;
const env = vm.createContext({
  console: {log: noop, warn: noop}, performance: {now: () => 1000},
  document: {getElementById: () => null}, localStorage: {getItem: () => null, setItem: noop},
  RPG: {_: {ROLES: {}, xp: n => { xp += n; }, st: noop}},
  ASSETS: {NONHUMAN: {}}, RPGX: {_more: {}}, __rpg: {role: "student", started: true}
});
env.window = env;
const run = f => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), env);
run("three.min.js");
const scene = new env.THREE.Scene(), P = {quests: []};
const G = env.__g = {P, scene, npcs: [], NODES: [], markSide: noop, post: noop, toast: noop, hAt: () => 1,
  JAHA: {p: [[-4,-4], [-4,4], [4,4], [4,-4]]}, BUDLE: {p: [[100,100]]},
  LIB: {c: [200,200]}, SU: {c: [300,300]}, GATE: [400,400], DORMS: [{c: [500,500]}]};
run("rpg-jobs.js");
const X = env.RPGX, {DK, J} = X._jobs;
function start(role) { env.__rpg.role = role; X.start(role); }

let owned = 0, disposed = 0;
const adult = env.ASSETS.NONHUMAN.duck.build();
scene.add(adult);
adult.traverse(c => {
  if (c.isMesh) for (const x of [c.geometry, c.material])
    x.addEventListener("dispose", () => assert.fail("disposed the adult"));
});
for (let i = 0; i < 20; i++) {
  start("duck");
  assert.equal(DK.babies.length, 5);
  assert.equal(scene.children.length, 6);
  const resources = new Set();
  for (const b of DK.babies) {
    assert.equal(b.m.children.length, 5);
    assert.equal(b.m.scale.x, 1.6);
    for (const m of b.m.children) { resources.add(m.geometry); resources.add(m.material); }
  }
  for (const x of resources) {
    let done = false;
    owned++;
    x.addEventListener("dispose", () => { assert(!done); done = true; disposed++; });
  }
  X.frame(0.1, 0.1);
  assert.equal(new Set(DK.babies.map(b => b.m.position.x)).size, 5);
  const baby = DK.babies[1];
  P.x = baby.x; P.z = baby.z;
  assert(X.interact());
  assert.equal(baby.state, "follow");
  assert.equal(DK.babies[0].state, "lost");
  P.x = 0; P.z = 0;
  X.frame(0.1, 0.1);
  assert.equal(baby.state, "home");
  assert.equal(J.ducklings, i + 1);
  if (i % 2) start("student");
}
console.log("Ducklings, distinct resources / disposed", owned, disposed);
assert.equal(xp, 800);
assert.equal(scene.children.length, 1);
assert.equal(scene.children[0], adult);
assert.equal(disposed, owned);
assert.equal(owned, 200);
assert.equal(DK.trail.length, 0);
G.BUDLE = G.LIB = null;
start("duck");
assert.equal(DK.babies.length, 3);
start("student");
assert.equal(scene.children.length, 1);
console.log("Ducklings: restart, follow, home, role exit, adult and missing spots OK");
