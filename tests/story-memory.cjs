// node tests/story-memory.cjs
// Drive actual role, day and title hooks with an in-memory scene.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const T = require("../three.min.js");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const noop = () => {};
let day = 0, badges = 0;
const P = {obj: new T.Group(), x: 0, z: 0, pay: 0, rep: 0, dexB: new Set(), quests: []};
const scene = new T.Scene();
const G = {P, scene, npcs: [], NAMED: [{door: 0}], NODES: [[200,200]], dayIdx: () => day,
  buildingAt: () => false, hAt: () => 0, toast: noop, post: noop, markSide: noop,
  badge(k) { if(k === "shiny3") badges++; }};
const ITEMS = Object.fromEntries(["coupon","goldtray","americano","kimbap","energy"].map(n => [n,{n}]));
const env = vm.createContext({ __g: G, THREE: T, location: {search: ""}, navigator: {webdriver: true},
  console, performance: {now: () => 1000}, setInterval: noop, addEventListener: noop,
  RPGX: {_: {W: {bag: [], eq: {}}, ITEMS, give: noop}},
  RPG: {_: {roleOf: () => ({tag: "test"}), xp: noop, st: noop}},
  localStorage: {getItem: () => null, setItem: noop},
  document: { getElementById: () => null, createElement: () => ({getContext: () => ({
    measureText: () => ({width: 96}), beginPath: noop, rect: noop, fill: noop, stroke: noop, fillText: noop
  })})}
});
env.window = env;
const run = code => vm.runInContext(code, env);
function watch(resource) {
  let count = 0;
  resource.addEventListener("dispose", () => count++);
  return () => count;
}
const html = read("index.html");
const labels = html.slice(html.indexOf("function labelTexture("),html.indexOf("\n",html.indexOf("function makeLabel(")));
run(labels + "\nwindow.__g.makeLabel=makeLabel;");
run(read("rpg-story.js"));
const X = env.RPGX;
X.start("duck");

// Each day replaces an unopened treasure or follows a pickup.
const resources = [];
for(let i = 0; i < 100; i++){
  if(i) { day++; X.newDay(); }
  assert.equal(scene.children.length, 1);
  const box = scene.children[0];
  assert.equal(box.children.length, 2);
  for(const m of box.children) resources.push(watch(m.geometry),watch(m.material));
  const {S} = X._story;
  assert.equal(S.shinyDay, day);
  [P.x, P.z] = S.shiny;
  P.riding = true;
  X.frame();
  assert(S.shiny);
  P.riding = false;
  if(i % 2) {
    X.frame();
    assert.equal(S.shiny, null);
    assert.equal(scene.children.length, 0);
  }
}
const released = resources.filter(n => n() === 1).length;
console.log("Daily treasure: released", released, "of", resources.length);
assert.equal(X._story.S.found, 50);
assert.equal(badges, 1);
assert.equal(released, 400);
