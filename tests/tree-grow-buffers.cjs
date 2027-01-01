// node tests/tree-grow-buffers.cjs
// Build the shipped skeletons, including the mobile pair and winter variants.
// Count bytes allocated by typed arrays. Views do not allocate another buffer.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const packed=fs.readFileSync(require.resolve("../trees/trees.bin.gz"));
const bin=require("node:zlib").gunzipSync(packed);
const file=bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength);
const source=fs.readFileSync(require.resolve("../tree-grow.js"),"utf8");
// One tree source is kept between season changes by the worker or fallback.
function checkSkeleton(d){
  const buffers=new Set();
  for(const a of Object.values(d).flat()){
    if(ArrayBuffer.isView(a))buffers.add(a.buffer);
  }
  const live=[...buffers].reduce((sum,b)=>sum+b.byteLength,0);
  console.log("resident tree source",live);
  assert(!buffers.has(file),"small lanes pin the whole input");
  assert(live<=file.byteLength-4-bin.readUInt32LE(0),"expanded coordinate lanes");
  for(const key of ["x","y","z","px","py","pz"])assert(d[key] instanceof Int16Array);
  assert(d.len instanceof Uint16Array);
}
function make(s){
  const self={},ctors=[Int8Array,Int16Array,Uint8Array,Uint16Array,Uint32Array,Int32Array,Float32Array,Float64Array];
  let bytes=0;
  const tracers=ctors.map(T=>class extends T{
    constructor(...args){super(...args);if(!(args[0] instanceof ArrayBuffer))bytes+=this.byteLength;}
  });
  new Function("self","fetch",...ctors.map(A=>A.name),s.replace("const JOBS={","self.skeleton=()=>data;const JOBS={"))(self,async()=>({ok:true,arrayBuffer:async()=>file}),...tracers);
  return {jobs:self.TreeGrow.jobs,skeleton:self.skeleton,bytes:()=>bytes};
}
const sizes=[[[1,2],false,291937,166920],[[1,2],true,322166,182225],[[0,1,2],false,649450,445764],[[0,1,2],true,679679,461069]];
(async()=>{
  const {jobs,bytes,skeleton}=make(source),heads=await jobs.open("trees");
  assert.equal(heads.length,32);
  checkSkeleton(skeleton());
  for(const [levels,winter,vertices,triangles] of sizes){
    const bare=heads.map(h=>winter&&!/pine|fir|juniper/.test(h.sp));
    const before=bytes(),B=jobs.build(levels,bare),total=bytes()-before;
    const arrays=[B.P,B.A,B.N,B.U,B.I],used=arrays.reduce((n,a)=>n+a.byteLength,0);
    console.log(levels.length,winter?"winter":"leaves",B.P.length/4,B.I.length/3,total,used,total-used);
    for(const a of arrays)assert.equal(a.byteLength,a.buffer.byteLength);
    assert.equal(B.P.length,vertices*4);assert.equal(B.I.length,triangles*3);
    assert.equal(B.A.length,B.P.length);assert.equal(B.N.length,B.P.length);assert.equal(B.U.length,vertices*2);
    let start=0;
    for(const [offset,count,trunk] of B.parts.flat()){
      assert.equal(start,offset);assert(trunk>0&&trunk<=count);start+=count;
    }
    assert.equal(start,B.I.length);
    for(let i=0;i<start;i++)assert(B.I[i]<vertices);
    assert(total-used<2*1024*1024,"temporary typed arrays exceed 2 MiB");
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
