// node tests/wayfinding-shapes.cjs
// Compare every drawn triangle of the road signs, including flat edges and caps.
"use strict";
const fs=require("node:fs"),T=require("../three.min.js"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../landmarks2.js"),"utf8");
const start=src.indexOf("const M4=new T.Matrix4()"),end=src.indexOf("const MAT=",start);
assert(start>0&&end>start);
const {part,merge,xf}=Function("T",src.slice(start,end)+"return {part,merge,xf};")(T);
const shapes=[new T.CylinderGeometry(.5,.5,1,6),new T.BoxGeometry(1,1,1),
  new T.ConeGeometry(.13,.2,3),new T.RingGeometry(.06,.085,14),new T.CircleGeometry(.05,10)];
const make=(geo,i)=>part(geo,0x2c3136,i+.5,2.8,-i,.17,.05,.01,1+.24*i,.16,.31);
const xyz=[14.75,18.2,-65.31,2.1];
const before=shapes.map(g=>[g.attributes.position.array.slice(),g.attributes.normal.array.slice()]);
const flat=merge(xf(shapes.map((g,i)=>make(g.toNonIndexed(),i)),...xyz));
const joined=merge(xf(shapes.map(make),...xyz));
assert(joined.index&&joined.index.array instanceof Uint16Array,"do not expand indexed solids");
assert.equal(joined.index.count,flat.attributes.position.count);
const expanded=joined.toNonIndexed();
for(const k of ["position","normal","color"])assert.deepEqual(expanded.attributes[k].array,flat.attributes[k].array,k);
for(const [i,g]of shapes.entries()){
  assert.deepEqual(g.attributes.position.array,before[i][0]);
  assert.deepEqual(g.attributes.normal.array,before[i][1]);
}
assert(!joined.attributes.uv);
const bytes=g=>Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)+(g.index?.array.byteLength||0);
assert(bytes(joined)<bytes(flat));
const plate=new T.PlaneGeometry(1,1).toNonIndexed(),face=merge([plate],true);
assert.deepEqual(face.attributes.uv.array,plate.attributes.uv.array);
assert.equal(face.index,null);
// A mixed, large batch must not wrap the first index after vertex 65535.
const g=new T.BufferGeometry();
for(const k of ["position","normal","color"])g.setAttribute(k,new T.BufferAttribute(new Float32Array(65535*3),3));
const wide=merge([g,make(shapes[1],1)]);
assert.equal(wide.index.array.BYTES_PER_ELEMENT,4);
assert.equal(wide.index.getX(65534),65534);
for(let i=0;i<shapes[1].index.count;i++)assert.equal(wide.index.getX(65535+i),65535+shapes[1].index.getX(i));
console.log("PASS indexed street furniture",bytes(flat),bytes(joined));
