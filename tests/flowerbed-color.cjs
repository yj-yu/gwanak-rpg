// node tests/flowerbed-color.cjs
// Run the real mound colour sampler with MemDiet's transient read path.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
function part(file,a,b){
  const s=fs.readFileSync(require.resolve("../"+file),"utf8"),i=s.indexOf(a),j=s.indexOf(b,i+1);
  assert(i>0&&j>i);return s.slice(i,j);
}
const code=part("flowerbeds.js","const colorAverages=","const SKIPN=");
const diet=part("mem-diet.js","API.batchView=","/* 아직 올라가지");
const plain=Function("window",code+"return averageColor")({});
const API={},slim=new WeakMap();
let lost=false,reads=0,wakes=0,bytes=0,expectedBytes=0;
Function("API","slim","LEAN","gl",diet)(API,slim,true,{isContextLost:()=>lost});
const sample=Function("window",code+"return averageColor")({MemDiet:API});
const n=2401;
const rgba=Float32Array.from({length:n*4},(_,i)=>(i*17%255)/255);
const packed=(items,stride)=>new T.InterleavedBufferAttribute(new T.InterleavedBuffer(items,stride),3,1,true);
const cases=[
  new T.BufferAttribute(rgba.slice(),4),
  new T.Uint8BufferAttribute(rgba.map(x=>255*x),4,true),
  new T.Float16BufferAttribute(Uint16Array.from(rgba,T.DataUtils.toHalfFloat),4),
  new T.Uint16BufferAttribute(rgba.map(x=>65535*x),4,true),
  packed(Uint8Array.from(rgba,x=>255*x),4),packed(rgba.slice(),4)
];
for(const a of cases){
  const o=a.data||a,v=o.array,initial=plain(a),before=reads;
  expectedBytes+=v.byteLength;
  const read=()=>{reads++;return v;};
  slim.set(o,{packed:1,read,ref:{deref(){}}});
  Object.defineProperty(o,"array",{configurable:true,get(){
    wakes++;bytes+=v.byteLength;slim.delete(o);
    Object.defineProperty(o,"array",{configurable:true,value:v,writable:true});
    return v;
  }});
  for(let i=0;i<5;i++)assert.deepEqual(sample(a),initial);
  assert.equal(reads,before+1);
  o.needsUpdate=true;v.fill(0);
  assert.deepEqual(sample(a),[0,0,0]);
  assert.equal(o.version,1);
}
console.log(JSON.stringify({cases:cases.length,expectedBytes,wakes,bytes,reads}));
assert.equal(wakes,0,"colour inspection must not restore the original attribute");
assert.equal(reads,cases.length);
for(const a of cases)assert(API.slim(a.data||a));
// No packed copy, or no current WebGL context. Let the existing reader decide.
for(const off of [true,false]){
  const a=new T.BufferAttribute(rgba.slice(),4),v=a.array;
  lost=off;
  slim.set(a,{packed:+off,ref:{deref(){}},read(){throw Error("unavailable")}});
  assert.deepEqual(sample(a),plain(a));assert.equal(a.array,v);
}
console.log("PASS colour averages, version changes, fallback and interleaved offsets");
