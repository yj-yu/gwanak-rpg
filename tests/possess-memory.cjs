// node tests/possess-memory.cjs
// Exercise the real possession controls and Three.js scene without a renderer.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const noop = () => {};
const element = () => ({
  style: {}, hidden: true, classList: { add: noop, remove: noop, toggle: noop },
  append: noop, appendChild: noop, getContext: () => ({
    createRadialGradient: () => ({ addColorStop: noop }),
    fillRect: noop, measureText: () => ({ width: 60 }), beginPath: noop,
    rect: noop, fill: noop, stroke: noop, fillText: noop
  })
});
let frame, now = 0;
const env = vm.createContext({
  document: { currentScript: { hasAttribute: k => k === "data-preview" },
    body: element(), head: element(), createElement: element, getElementById: element },
  URLSearchParams: class { get() { return null; } has() { return false; } },
  location: { search: "" }, performance: { now: () => now }, addEventListener: noop,
  requestAnimationFrame: cb => { frame = cb; }, setTimeout: noop,
  console: { log: noop, warn(msg, e) { if (e) throw e; }, error: console.error }
});
env.window = env;
const run = file => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), env, {filename:file});
run("three.min.js");
const T = env.THREE, scene = new T.Scene(), P = {obj: new T.Group(), x: 1, z: 2, yaw: 0};
const G = env.__g = {scene, P, npcs: [], CATS: [], hAt: () => 0, standingHeight: () => 0};
scene.add(P.obj);
env.PlayKit = {
  ready: fn => fn(G), L: s => s, E: s => s, T: (fn, fallback) => {try {return fn();} catch {return fallback;}},
  store: (_, init) => ({ S: init(), save: noop }), cap: noop, spot: noop, X: noop, entry: noop,
  hour: () => 10, day: () => 1, grant: noop, gotTxt: noop, snd: noop, toast: noop
};
run("assets.js");
const A = env.ASSETS;
A.setPlayerLook("fresh");
run("npc-possess.js");
const api = env.NpcPossess;
assert.ok(api.ready);
const host = {obj: new T.Group(), x: 3, z: 4, name: "A", arch: "fresh", id: 1, vis: true};
const cat = {obj: new T.Group(), x: 5, z: 6, name: "B", isCat: true, id: 2};
const step = (n=1) => { for (let i=0; i<n; i++) frame(now += 100); };

function captureEffect() {
  // The shell ring lives inside the shell. The animated ring is a direct scene child.
  const rings = scene.children.filter(o => o.geometry?.type === "RingGeometry");
  const clouds = scene.children.filter(o => o.isGroup && o.children.length === 8 &&
    o.children.every(c => c.geometry?.type === "SphereGeometry"));
  assert.equal(rings.length, 1, "only the current leap ring may remain");
  assert.equal(clouds.length, 1);
  const [ring] = rings, [cloud] = clouds;
  const freed = new Map();
  for (const m of [ring, ...cloud.children]) for (const r of [m.geometry, m.material]) {
    freed.set(r, 0);
    r.addEventListener("dispose", () => freed.set(r, freed.get(r) + 1));
  }
  return { ring, cloud, check(count) {
    for (const n of freed.values()) assert.equal(n, count, "each private effect resource must be released once");
  }};
}
for (let round=0; round<12; round++) {
  assert.ok(api.possess(host));
  const fx = captureEffect();
  step();
  assert.ok(fx.ring.scale.x > 1);
  assert.ok(api.doSpecial());
  assert.equal(captureEffect().ring, fx.ring);
  step();
  assert.ok(api.release());
  const back = captureEffect();
  assert.equal(back.cloud, fx.cloud);
  assert.equal(back.ring, fx.ring);
  assert.equal(back.ring.material.color.getHex(), 0xa78bfa);
  assert.equal(back.cloud.children[0].material.color.getHex(), 0xa78bfa);
  assert.equal(back.ring.scale.x, 1);
  assert.equal(back.ring.material.opacity, 0.85);
  assert.equal(back.ring.position.x, P.x);
  assert.equal(back.ring.position.z, P.z);
  step(4);
  fx.check(0);
  step(2);
  fx.check(1);
  assert.equal(scene.children.length, 1);
  assert.equal(scene.children[0], P.obj);
  assert.equal(host.obj.visible, true);
}
assert.ok(api.possess(cat));
const first = captureEffect();
step(6);
first.check(1);
assert.ok(api.release());
const second = captureEffect();
assert.notEqual(first.ring, second.ring);
step(6);
first.check(1);
second.check(1);
assert.equal(scene.children.length, 1);
assert.equal(api.isPossessing(), false);
console.log("Possession effects: rapid restarts and completed leaps OK");

// Use the real registration and selection code. No skin downloads or renderer.
G.camera = { position: new T.Vector3() };
const campus = fs.readFileSync(path.join(__dirname, "..", "koop/campus.js"), "utf8");
const start = campus.indexOf("const extra = new Set()");
const end = campus.indexOf("function valid(r)", start);
assert.ok(start > 0 && end > start);
const {extra, sweep, candidates} = Function("window", "G", "P", "T", "low", "banish", "hidePlaceholders",
  campus.slice(start, end) + "\nwrapMakePerson(); return {extra, sweep, candidates};"
)(env, G, P, T, () => true, noop, noop);

function watch(...resources) {
  const seen = new Map();
  for(const r of new Set(resources)){
    seen.set(r, 0);
    r.addEventListener("dispose", () => seen.set(r, seen.get(r)+1));
  }
  return n => {for(const count of seen.values()) assert.equal(count, n, "resource disposal count");};
}
function watchModel(model) {
  const own = [];
  model.traverse(m => {
    if(!m.isMesh) return;
    own.push(m.geometry);
    if(!m.material.userData.sharedProp) own.push(m.material);
  });
  assert.ok(own.length);
  return watch(...own);
}
const shared = watch(P.obj.userData.model.children[0].material);
function shell() {
  const root = scene.children.find(o => o.isGroup && o!==P.obj && o.children.some(c => c.isSprite));
  assert.ok(root, "waiting shell");
  const [body, ring, tag] = root.children;
  return { body, own:watchModel(body), badge:watch(tag.material, tag.material.map),
    ring:watch(ring.material,ring.geometry) };
}
for (const rescan of [false, true]) {
  for(let i=0;i<8;i++){
    const replaced = watchModel(P.obj.userData.model);
    assert.ok(api.possess(host));
    replaced(1);
    const waiting = shell(), inside = watchModel(P.obj.userData.model);
    if(rescan){sweep();candidates();}
    assert.ok(api.refreshBody(host));
    const changed = watchModel(P.obj.userData.model);
    assert.ok(api.possess(cat));
    const animal = watchModel(P.obj.userData.model);
    assert.ok(api.release());
    assert.equal(waiting.body.parent, null, "detach obsolete bodies even before the next avatar scan");
    sweep();candidates();
    assert.equal(extra.size,0,"no stale player or shell retained by avatar candidates");
    inside(1);changed(1);animal(1);waiting.own(1);waiting.badge(1);
    shared(0);waiting.ring(0);
    assert.equal(P.obj.userData.kind,"fresh");
    assert.equal(P.obj.scale.x,1);
    assert.equal(P.obj.userData.model.parent, P.obj);
    step(6);
  }
}
// An animal can have a custom owner. Use the disposer belonging to the builder.
const retired = [];
const disposeCat = A.NONHUMAN.cat.dispose;
A.NONHUMAN.cat.dispose = model => { retired.push(model); disposeCat(model); };
const oldHuman = watchModel(P.obj.userData.model);
A.setPlayerLook("cat");
oldHuman(1);
const firstCat = P.obj.userData.model;
const oldCat = watchModel(firstCat);
assert.ok(api.possess(host));
oldCat(1);
const waiting = shell();
assert.ok(api.release());
assert.equal(retired.length,2);
assert.equal(retired[0],firstCat);
assert.equal(retired[1],waiting.body);
waiting.own(1);waiting.ring(0);shared(0);
assert.equal(A.stats.player,"cat");
assert.equal(P.obj.scale.x,0.5);
assert.equal(api.release(),false);
assert.equal(retired.length,2);

// Fallback shapes are shared with other scene actors and have no private disposer.
const secondCat = P.obj.userData.model;
const catBuilder = A.NONHUMAN.cat.build;
A.NONHUMAN.cat.build = () => null;
const sharedGeo = new T.BoxGeometry(), sharedMat = new T.MeshBasicMaterial();
const fallback = watch(sharedGeo, sharedMat);
G.person = () => new T.Group().add(new T.Mesh(sharedGeo,sharedMat));
assert.ok(api.possess(host));
const dummy = shell();
A.NONHUMAN.cat.build = catBuilder;
assert.ok(api.release());
assert.equal(dummy.body.parent, null);
assert.equal(retired.length,3);
assert.equal(retired[2],secondCat);
fallback(0);shared(0);dummy.badge(1);dummy.ring(0);
step(6);
assert.equal(scene.children.length,1);
console.log("Possession bodies: avatar scan timing, refresh, chain, restore, animal and shared resources OK");

// Replacing a normal player model must follow the same lifetime rules.
const current = P.obj.userData.model, currentOwn = watchModel(current);
const halo = P.obj.userData.halo, haloOwn = watch(halo.geometry,halo.material);
A.NONHUMAN.failed = {objScale: 0.75, build() { throw Error("no model"); }};
assert.throws(() => A.setPlayerLook("failed"), /no model/);
assert.equal(P.obj.userData.model,current);
assert.equal(P.obj.scale.x,0.5);
assert.equal(A.releasePlayerLook(current),false);
currentOwn(0);
// Reconfiguring a builder must not change who owns its existing models.
A.NONHUMAN.cat.dispose = () => assert.fail("wrong disposer");
A.setPlayerLook("fresh");
currentOwn(1);
assert.equal(retired.length,4);
assert.equal(retired[3],current);
assert.equal(A.releasePlayerLook(current),false);
A.NONHUMAN.cat.dispose = disposeCat;
for(let i=0;i<32;i++){
  const previous = watchModel(P.obj.userData.model);
  A.setPlayerLook(i%2 ? "fresh" : "cat");
  previous(1);
  assert.equal(P.obj.userData.model.parent,P.obj);
}
A.NONHUMAN.borrowed = {objScale:1, size:1, build:G.person};
A.setPlayerLook("borrowed");
A.setPlayerLook("fresh");
fallback(0);shared(0);haloOwn(0);
assert.equal(halo.parent,P.obj);
console.log("Player replacement: builder failure, original owner, shared and borrowed resources OK");
