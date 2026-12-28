// node tests/dressing-packed.cjs
// A previously distant decal may have gone through the memory pass before
// its next neighbour arrives. Joining it must not turn slopes into cliffs.
"use strict";
const assert=require("node:assert/strict"),T=require("../three.min.js"),fs=require("node:fs");
const read=file=>fs.readFileSync(require.resolve("../"+file),"utf8");
const mem=read("mem-diet.js"),start=mem.indexOf("const squeezed="),stop=mem.indexOf("/* 아직 그린 적 없는",start);
const src=read("campus-dressing.js"),a=src.indexOf("function joinGround("),b=src.indexOf("function mergeGround(",a);
assert(a>0&&b>a&&start>0&&stop>start);
const squeeze=Function("T","const on=()=>true,API={},ST={},slim=new WeakMap(),bufOf=new WeakMap();"+
  mem.slice(start,stop)+"return API.squeeze;")(T);
const join=Function("T",src.slice(a,b)+"return joinGround;")(T);
function part(tilt){
  const g=new T.PlaneGeometry(18,16,15,13).rotateX(-Math.PI/2+tilt);
  g.setAttribute("aG",new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.8),3));
  g.setAttribute("aUv",g.attributes.uv);g.deleteAttribute("uv");
  return g;
}
const slopes=[.03,-.62,.15];
const reference=join(slopes.map(part));
squeeze(reference);
for(const early of [1,2,3,4,5,6,7]){
  const parts=slopes.map(part);
  for(let i=0;i<3;i++)if((1<<i)&early)squeeze(parts[i]);
  let g=join(parts.slice(0,2));squeeze(g);
  g=join([g,parts[2]]);
  const n=g.attributes.normal;
  const restored=new T.Vector3().fromBufferAttribute(n,0);
  assert(Math.abs(restored.length()-1)<.008,"not a unit normal: "+restored.length());
  squeeze(g);
  for(const k of ["position","normal","aG","aUv"]){
    const attr=g.attributes[k],want=reference.attributes[k];
    assert.equal(attr.normalized,want.normalized);
    assert.equal(Buffer.from(attr.array.buffer).compare(Buffer.from(want.array.buffer)),0,k+" changed in pass "+early);
  }
  assert.deepEqual(g.index.array,reference.index.array);
}
console.log("PASS joining compressed and untouched slopes across three updates");
