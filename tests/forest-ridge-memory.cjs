// node tests/forest-ridge-memory.cjs
// Both the walking survey and the legacy fallback use the real regional grid.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs");
const T = require("../three.min.js"), D = require("../campus.json");
const src = fs.readFileSync(require.resolve("../forest.js"), "utf8");
const start = src.indexOf("const RIDGE="), end = src.indexOf("// Use one atmosphere", start);
assert(start >= 0 && end > start);
const file = fs.readFileSync(require.resolve("../terrain/gwanak-relief.bin"));
const survey = file.buffer.slice(file.byteOffset, file.byteOffset + file.length);
const build = Function("T", "window", "TIER", "tierNow", "sstep", "Uint32Array",
  src.slice(start,end) + "\nreturn {RIDGE,reliefGeometry,setReliefDetail};");
const G = {D, BASE:40, hAt:(x,z)=>x*.007-z*.014};
function smooth(a,b,x) {
  const t = Math.max(0, Math.min(1, (x-a)/(b-a)));
  return t*t*(3-2*t);
}
function make(withMountains, q) {
  const sizes=[];
  class Index extends Uint32Array {
    constructor(n) { super(n); sizes.push(this.byteLength); }
  }
  const window = withMountains ? {MountainTerrain:{mesh:{}}} : {};
  const api = build(T,window,[{q:0},{q:1}],()=>q,smooth,Index);
  const sectors = api.reliefGeometry(G,survey);
  return {...api,sizes,sectors,g:sectors[0].geometry};
}
function validate(r) {
  let end=0;
  const v=new T.Vector3();
  for (const {geometry:g} of r.sectors) {
    assert.equal(g.index,r.g.index);
    assert.equal(g.attributes.position,r.g.attributes.position);
    assert.equal(g.drawRange.start,end);
    assert.ok(g.drawRange.count>0);
    end+=g.drawRange.count;
    for (let i=g.drawRange.start;i<end;i++) {
      v.fromBufferAttribute(g.attributes.position,g.index.getX(i));
      assert.ok(g.boundingBox.containsPoint(v));
    }
  }
  assert.equal(end,r.g.index.count);
}
function same(a,b) {
  assert.equal(a.length,b.length);
  assert.ok(Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(
    Buffer.from(b.buffer,b.byteOffset,b.byteLength)), "different terrain bytes");
}
for (const withMountains of [true,false]) {
  const low=make(withMountains,0), high=make(withMountains,1);
  const compact=low.g.index, full=high.g.index;
  assert.deepEqual(low.sizes,[compact.array.byteLength],"unused fine index built at low quality");
  assert.ok(!low.RIDGE.indices[1]);
  validate(low); validate(high);
  // Keep the original full surface for reflection samples. Its normals must
  // also match Three's full-grid result exactly, including the inner seam.
  const ref=new T.BufferGeometry();
  ref.setAttribute("position",high.g.attributes.position);
  ref.setIndex(full);
  ref.computeVertexNormals();
  same(low.g.attributes.normal.array,ref.attributes.normal.array);
  for (const attr of ["position","uv","normal"]) same(low.g.attributes[attr].array,high.g.attributes[attr].array);
  high.setReliefDetail(0);
  same(compact.array,high.g.index.array);
  low.setReliefDetail(1);
  same(low.g.index.array,full.array);
  validate(low);
  for (let i=0;i<10;i++) low.setReliefDetail(i%2);
  low.setReliefDetail(0);
  assert.equal(low.g.index,compact);
  assert.deepEqual(low.sizes,[compact.array.byteLength,full.array.byteLength]);
  validate(low);
  console.log("PASS",withMountains?"survey":"fallback",low.sectors.length,"sectors, low index",
    compact.array.byteLength,"bytes, deferred",full.array.byteLength);
}
