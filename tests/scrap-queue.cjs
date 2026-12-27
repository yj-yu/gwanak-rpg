// node tests/scrap-queue.cjs
// Replay the production array hooks. The clock and dead references are explicit.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const start=src.indexOf("const spy=QS.has("),end=src.indexOf("\n/*",start);
assert(start>0&&end>start);
function fixture(lean=false,debug=false){
  class Attribute{constructor(a){this.array=new Float32Array(a);}}
  const T={Float32BufferAttribute:Attribute,Uint16BufferAttribute:Attribute,Uint32BufferAttribute:Attribute,
    BufferGeometry:class{setIndex(a){this.index=new Uint32Array(a);return this;}}};
  const state={t:0,loading:false,boots:0,shifts:0},API={log:[]},ST={scrap:0,woke:{}};
  const hook=new Function("T","API","ST","LEAN","QS","state",`
    const now=()=>state.t,boot=()=>{state.boots++;return state.loading;},on=()=>true,caller=()=>"mesh";
    ${src.slice(start,end)}
    return {heap,sweepHeap};
  `)(T,API,ST,lean,new URLSearchParams(debug?"dietlog=1":""),state);
  const {heap,sweepHeap}=hook;
  heap.splice=function(i,n){state.shifts+=this.length-i-n;return Array.prototype.splice.call(this,i,n);};
  return {state,T,API,ST,sweepHeap,heap};
}
const array=n=>Array(n).fill(7);
for(const lean of [true,false])for(const loading of [true,false]){
  const {state,T,API,ST,sweepHeap,heap}=fixture(lean);
  const c=500,due=lean||loading?6000:15000;
  state.loading=loading;
  const a=Array.from({length:c},()=>array(401));
  const pos=new T.Float32BufferAttribute(a[0]),mesh=new T.BufferGeometry().setIndex(a[1]);
  new T.Uint16BufferAttribute(a[2]);
  new T.Uint32BufferAttribute(a[3]);
  API.scrap(...a.slice(4));
  const kept=array(511),resized=array(512),small=array(400),gone=array(513);
  API.scrap({kept,resized,small,gone,other:["tree"]});
  assert.equal(heap.length,c+3);
  heap[c+2].r={deref:()=>undefined};
  API.keep(kept);resized.push(2);
  state.t=due-1;
  const fresh=Array.from({length:128},(_,i)=>array(i+415));API.scrap(...fresh);
  sweepHeap();
  assert.equal(heap.length,c+fresh.length);
  assert.equal(ST.scrap,0);
  state.t=due;state.boots=0;
  sweepHeap();
  assert.equal(ST.scrap,401*401*8);
  assert.deepEqual(a.map(v=>v.length),a.map((_,i)=>i<99?401:0));
  const expected=a.slice(0,99).concat(fresh);
  assert.equal(heap.length,expected.length);
  for(const [i,h] of heap.entries())assert.equal(h.r.deref(),expected[i]);
  assert.equal(pos.array[0],7);assert.equal(mesh.index[0],7);
  assert.deepEqual([kept.length,resized.length,small.length,gone.length],[511,513,400,513]);
  assert(state.shifts<=c+fresh.length,"repeated removal shifts "+state.shifts+" entries");
  assert(state.boots<=(lean?0:1));
  sweepHeap();
  assert.equal(ST.scrap,c*401*8);
  assert.equal(heap.length,fresh.length);
  state.t=2*due-1;sweepHeap();
  assert.equal(heap.length,0);
  assert.equal(ST.scrap,8*(c*401+128*415+127*64));
}
{
  const {state,API,sweepHeap,heap}=fixture(false);
  const held=array(405),left=array(409),right=array(450),grown=array(404);
  state.t=1;API.keep(held);API.scrap(left,held,right,grown);
  grown.push(4);
  state.t=6001;sweepHeap();
  assert.equal(heap.length,2);
  assert.equal(heap[0].r.deref(),left);
  assert.equal(heap[1].r.deref(),right);
  state.loading=true;sweepHeap();
  assert.equal(heap.length,0);
  assert.equal(held.length,405);assert.equal(grown.length,405);
}
{
  const {state,API,sweepHeap,ST,heap}=fixture(false,true);
  const a=array(412),b=array(463),c=array(472);
  API.scrap(a,b,a,c);
  state.loading=true;state.t=6000;sweepHeap();
  assert.deepEqual(API.log.map(r=>r[1]),[472,412,463]);
  assert.equal(heap.length,0);
  assert.equal(ST.scrap,(412+463+472)*8);
  API.scrap(a);
  assert.equal(ST.woke["repack-after-scrap mesh"],1);
}
console.log("PASS array retirement order, limits, diagnostic mode and work per sweep");
