// node tests/geometry-ownership.cjs
// A distant attribute can be offered to a batch during compression, or while
// its backup write is still pending. Exercise the real compressor and handoff.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
function part(start,end){
  const i=src.indexOf(start),j=src.indexOf(end,i);
  assert(i>=0&&j>i,start);return src.slice(i,j);
}
const d=new Function("pako",`
  "use strict";
  const API={},window={pako,CompressionStream},ST={geo:0},on=()=>true,now=()=>0;
  const bufOf=new WeakMap(),slim=new WeakMap(),seenA=new WeakMap(),uploaded=()=>null,reg=null;
  let resident=new WeakSet(),completed;
  const fast=false,QS=new URLSearchParams();
  // Use the game's worker code and byte transform. Only the message transport
  // is in process, so this test does not need a browser to run.
  class Worker {
    constructor(url){
      URL.revokeObjectURL(url);
      this.handle=new Function("postMessage","let onmessage;("+squash+")();return onmessage;")(
        data=>{this.onmessage({data});completed();});
    }
    postMessage(data){this.handle({data});}
    terminate(){}
  }
  ${part("function slimA(","const req=")}
  V.db={};
  ${part("function keepA(","function letA(")}
  ${part("let folding=","function lookA(")}
  ${part("API.adopt=","\n/*")}
  return {fold:(o,v)=>new Promise(done=>{completed=done;fold(o,v);}),slim,pend,adopt:API.adopt,lose:()=>{resident=new WeakSet();}};
`)(require("../vendor/pako-inflate.min.js"));
const attr=()=>({array:Float32Array.from({length:49152},(_,i)=>(i&15)/16),version:0});
const offer=(a,read)=>d.adopt({attributes:{position:a}},{position:read});
const invalid=()=>{throw Error("read from retired buffer");};
(async()=>{
  const a=attr(),before=a.array.slice(),task=d.fold(a,a.array);
  assert(d.pend.has(a));
  assert.doesNotThrow(()=>offer(a,invalid));
  await task;
  assert(!d.pend.has(a));
  const backup=d.slim.get(a);assert(backup);
  offer(a,invalid);
  assert.deepEqual(backup.read(),before,"the compressed copy must survive adoption");
  const b=attr();offer(b,invalid);
  const pending=d.pend.get(b);assert(pending);
  d.lose();assert(!pending.how(),"an upload from a lost context cannot discard the original");
  assert.deepEqual(b.array,before);
  const c=attr(),live=()=>before;
  offer(c,invalid);offer(c,live);
  assert.equal(d.pend.get(c).how().read,live,"pending storage writes can still switch to a live batch");
  console.log("PASS: compression and batch handoff keep a recoverable copy, including delayed writes");
})().catch(e=>{console.error(e);process.exitCode=1;});
