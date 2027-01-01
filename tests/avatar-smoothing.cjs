// node tests/avatar-smoothing.cjs
// Two faces being fitted at once must keep separate smoothing state.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), {join} = require("node:path"), T = require("../three.min.js");
const src = fs.readFileSync(join(__dirname, "..", "koop/avatar/avatar.js"), "utf8");
const from = src.indexOf("function* beautifyG("), end = src.indexOf("function mainMat(", from);
assert.ok(from > 0 && end > from);
const snapshots = [];
class Snapshot extends Float64Array {
  constructor(n) { super(n); snapshots.push(n); }
}
const fit = Function("THREE", "Mr", "Mf", "Float64Array", src.slice(from, end) + "\nreturn beautifyG;")
  (T, Math.round, Math.floor, Snapshot);

// The centre has a duplicate seam vertex. Include one collapsed triangle.
function fan(z) {
  const g = new T.BufferGeometry();
  const points = [-1,-1,0, 1,-1,0, 1,1,0, -1,1,0, 0,0,z, 0,0,z];
  const bones = [], weights = [];
  for (const i of [0,1,2,3,4,4]) {
    bones.push(i,0,0,0);
    weights.push(1,0,0,0);
  }
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(bones, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  g.setIndex([0,1,4, 1,2,4, 2,3,5, 3,0,5, 4,5,0]);
  return g;
}
const a = fan(1), b = fan(-2), ga = fit(a), gb = fit(b);
let goA = true, goB = true;
while (goA || goB) {
  if (goA) goA = !ga.next().done;
  if (goB) goB = !gb.next().done;
}
// The float32 positions below come from the original six passes.
for (const [g, z] of [[a, 1], [b, -2]]) {
  assert.equal(g.index.array.BYTES_PER_ELEMENT, 2);
  assert.deepEqual(Array.from(g.index.array), [
    0,5,7, 5,1,6, 7,6,4, 5,6,7,
    1,8,6, 8,2,9, 6,9,4, 8,9,6,
    2,10,9, 10,3,11, 9,11,4, 10,11,9,
    3,12,11, 12,0,7, 11,7,4, 12,7,11
  ]);
  assert.deepEqual(Array.from(g.userData.bnd), [1,1,1,1,0,1,0,0,1,0,1,0,1]);
  const {position, normal, skinIndex, skinWeight} = g.attributes;
  assert.equal(position.count, 13);
  assert.equal(position.getZ(4), 0.8311235308647156 * z);
  assert.equal(position.getZ(6), 0.48083221912384033 * z);
  for (let i = 0; i < position.count; ++i) if (g.userData.bnd[i]) assert.equal(position.getZ(i), 0);
  assert.equal(normal.getZ(4), 1);
  assert.deepEqual(Array.from(skinIndex.array.slice(24,28)), [1,4,0,0]);
  assert.deepEqual(Array.from(skinWeight.array.slice(24,28)), [.5,.5,0,0]);
  for (const _ of fit(g)) assert.fail("a fitted face must not run again");
}
assert.deepEqual(snapshots, [39,39], "one reusable coordinate snapshot per mesh");
console.log("PASS face boundary, indices, weights and independent smoothing buffers");
