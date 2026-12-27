// node --expose-gc tests/texture-recovery.cjs
// The game may repaint a facade or replace a sign while a disk read is pending.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i,a);
  return src.slice(i,j);
}
function fixture(){
  return new Function(`
    const reg=new FinalizationRegistry(run=>run());
    const drops=[],lazies=new Set(),pics=new Set(),recs=[],all=new Set(),slim=new WeakMap(),window={};
    const backT=new WeakMap(),ST={data:0,image:0,wake:0},gl={isContextLost:()=>false};
    const hold=(m,token)=>()=>drops.push(token),note=()=>{};
    const blobs=new Map(),reads=[],req=v=>Promise.resolve(v);
    const V={bad:0,back:0,db:{transaction:()=>({objectStore:()=>({get(k){reads.push(k);return blobs.get(k);}})})}};
    let list=[],li=0;
    class HTMLCanvasElement{}
    class HTMLVideoElement{}
    ${part('const live=','/* 원본을 놓기')}
    ${part('function drop1(','let cursor=')}
    ${part('let filling=', 'if(on("geo")||on("canvas"))addEventListener')}
    function drop(o,key){drop1({}, {source:{data:o}},key,{f:0x8058,w:128,h:64,d:1},key);}
    return {ST,V,blobs,reads,lazies,drops,drop,restore:()=>refill({dispatchEvent(){}})};
  `)();
}
const image=n=>new Uint8Array(32768).fill(n);
async function replace(direct=false){
  const h=fixture(),a=image(13),b=image(24);
  const o={data:a};
  h.drop(o,"before");
  if(direct)Object.defineProperty(o,"data",{value:b,configurable:true});else o.data=b;
  h.drop(o,"after");
  await h.restore();
  assert.equal(o.data[4],24,"a second upload of the same texture must win");
  assert.equal(h.ST.data,0);assert.deepEqual(h.drops,["before","after"]);
  assert.equal(h.V.bad,0);assert.equal(h.lazies.size,0);
}
async function replaceDuring(){
  const h=fixture(),o={data:image(12)},b=image(32);
  h.drop(o,"old");
  for(let i=0;i<5;i++){await new Promise(done=>setImmediate(done));global.gc();}
  let resolve;
  h.blobs.set("old",new Promise(f=>resolve=f));
  const recovery=h.restore();
  assert.deepEqual(h.reads,["old"]);
  o.data=b;h.drop(o,"new");
  resolve(image(12));await recovery;
  assert.equal(o.data[4],32,"a slow read must not replace a newer upload");
  assert.equal(h.V.bad,0);assert.deepEqual(h.drops,["old","new"]);
}
async function collect(){
  const h=fixture();
  function make(){const o={data:image(17)};h.drop(o,"unused");return new WeakRef(o);}
  const ref=make();
  for(let i=0;i<12;i++){await new Promise(done=>setImmediate(done));global.gc();}
  assert(!ref.deref(),"a pending cleanup kept the source texture alive");
  assert.equal(h.lazies.size,0);
  assert.equal(h.ST.data,0);
  assert.deepEqual(h.drops,["unused"]);
}
(async()=>{
  await replace();await replace(true);
  if(global.gc){await collect();await replaceDuring();}
  console.log("PASS: replaced textures"+(global.gc?", late disk reads and collection":""));
})().catch(e=>{console.error(e);process.exitCode=1;});
