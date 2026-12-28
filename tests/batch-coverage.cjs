// node tests/batch-coverage.cjs
// Exercise the actual hand-off to MemDiet. Count temporary vertex flags
// separately from arrays returned by the recovery readers.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../static-batch.js"),"utf8");
const start=src.indexOf("function adopt(r)"),end=src.indexOf("function fetch(it,",start);
assert(start>0&&end>start);
let copied=0,readIndex=0,readers;
class Flags extends Uint8Array{constructor(n){super(n);copied+=n;}}
const D={adopt(g,m){readers=m;},readBuf(arr,offset,n,K){return new K(arr);}};
const uses=new WeakMap();
const adopt=Function("Uint8Array","window","uses","fetch","AR",
  src.slice(start,end)+"return adopt;")(Flags,{MemDiet:D},uses,it=>it.xyz,
  a=>{if(a.index)readIndex++;return a.arr;});
function shape(n,indices){
  return {attributes:{position:{count:n,itemSize:3,arr:{constructor:Float32Array}}},
    index:indices?{index:true,count:indices,arr:new Uint16Array(indices)}:null};
}
function part(map,nv,indices,start=0){
  const xyz=new Float32Array(nv*3);
  for(let j=0;j<nv;j++)xyz.fill((typeof map==="number"?map+j:map[j])+1,3*j,3*j+3);
  return {map,nv,start,xyz,vb:8,ib:0,count:indices?.length||nv,
    g:{names:["position"],ready:true,isz:2,ib:indices?.map(i=>i+8)}};
}
function run(g,...parts){
  copied=readIndex=0;readers=undefined;adopt({g,parts});return readers;
}
const direct=part(0,4,[0,2,1,2,3,0]),g=shape(4,6);
let r=run(g,direct);
assert.deepEqual(r.position(),direct.xyz);
assert.deepEqual([...r.index()],[0,2,1,2,3,0]);
assert.equal(copied,0,"a single full contiguous slice needs no coverage flags");
assert.equal(readIndex,1,"read index metadata only once");
uses.set(g,2);
assert.equal(run(g,direct).index,undefined);
assert.equal(readIndex,0);
assert.deepEqual(run(shape(3),part(0,3)).position(),new Float32Array([1,1,1,2,2,2,3,3,3]));
// One small face in a large terrain attribute cannot replace the other owners.
assert.equal(run(shape(150000,3),part([2,7,100],3,[0,1,2])),undefined);
assert.equal(copied,0,"no full-size scratch for a proven partial slice");
const shared=shape(4,6);
assert.equal(run(shared,part(0,3,[0,1,2]),part(0,3,[0,1,2],3)),undefined);
assert.equal(run(shared,part([0,1,1,3],4,[0,1,2,2,3,0])),undefined);
assert.equal(run(shared,part(0,4,[0,1,2])),undefined);
assert.equal(run(shared,{...direct,g:{ready:false}}),undefined);
assert.equal(run(shared,{...direct,map:undefined}),undefined);
r=run(shared,part([2,0,1],3,[1,0,2]),part(1,3,[1,0,2],3));
assert.deepEqual(r.position(),direct.xyz);
assert.deepEqual([...r.index()],[0,2,1,2,1,3]);
console.log("PASS static batch coverage, direct, partial, shared, remapped and restored indices");
