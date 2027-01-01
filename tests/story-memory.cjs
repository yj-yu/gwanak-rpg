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
const options = read("ui-options.js");
env.get = () => true;
run(options.slice(options.indexOf("const KINDS="),options.indexOf("\n",options.indexOf("window.Labels="))));
const labelDisposals = [];
const makeLabel = G.makeLabel;
G.makeLabel = (...args) => {
  const s = makeLabel(...args);
  labelDisposals.push(watch(s.material),watch(s.material.map));
  return s;
};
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

// The story, title selection and role chooser all replace the same private name label.
run(read("titles.js"));
const {Titles, Labels} = env;
env.UIOpt = {titleOn: () => true};
X._story.giveTitle("test");
Titles.retag(true);
const tag = () => P.obj.children.find(x => x.isSprite);
const shared = tag().children[0].material;
const titleMaterial = watch(shared), titleMap = watch(shared.map);
const geometry = watch(tag().geometry);
const game = read("rpg.js");
const start = new Function("window","Labels","G","RPG","ROLES","R","X","renderUI","rr",
  game.slice(game.indexOf("function startRole("),game.indexOf("function addHikeQuest(")) +
  "\nreturn startRole;")(env,Labels,G,env.RPG,{student: {tag: "student"}},{},noop,noop,() => 0.5);
G.newDayClasses = noop;
for(let i=0;i<64;i++){
  X._story.setTag();
  Titles.retag(false);
  const current = tag();
  assert.equal(current.children[0].material,shared);
  Titles.retag(false);
  assert.equal(tag(),current);
  if(i % 4 === 0) start("student");
}
const stale = labelDisposals.slice(0,-2);
console.log("Player labels registered", Labels.count("me"), "released", stale.filter(n=>n()===1).length, "of", stale.length);
assert.equal(Labels.count("me"),1);
for (const count of stale) assert.equal(count(),1);
for (const count of labelDisposals.slice(-2)) assert.equal(count(),0);
assert.equal(titleMaterial(),0);
assert.equal(titleMap(),0);
assert.equal(geometry(),0);

const attached = tag();
assert.equal(Labels.releaseMe(attached),false);
assert.equal(Labels.count("me"),1);
const unrelated = makeLabel("other");
const unrelatedMaterial = watch(unrelated.material);
assert.equal(Labels.releaseMe(unrelated),false);
assert.equal(unrelatedMaterial(),0);
env.UIOpt.titleOn = () => false;
Titles.retag(false);
assert.equal(tag().children.length,0);
env.UIOpt.titleOn = () => true;
Titles.retag(false);
assert.equal(tag().children[0].material,shared);
assert.equal(titleMaterial(),0);
assert.equal(titleMap(),0);
assert.equal(geometry(),0);
assert.equal(Labels.count("me"),1);
console.log("Current tag, unrelated labels and cached title artwork OK");
