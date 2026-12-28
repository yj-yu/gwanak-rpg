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
  const API={},window={pako,CompressionStream},ST={geo:0,wake:0},on=()=>true,now=()=>time;
  let time=0,round=1,arrB=0,filling=false;
  let lost=false;
  const LEAN=true,TIGHT=true,T={StaticDrawUsage:35044},gl={isContextLost:()=>lost,isBuffer:()=>false},note=()=>{};
  const bufOf=new WeakMap(),slim=new WeakMap(),seenA=new WeakMap(),uploaded=v=>bufOf.get(v),reg=null;
  let resident=new WeakSet(),completed;
  const fast=false,QS=new URLSearchParams();
  // Use the game's worker code and byte transform. Only the message transport
  // is in process, so this test does not need a browser to run.
  class Worker {
    constructor(url){
      this.handle=new Function("postMessage","let onmessage;("+squash+")();return onmessage;")(
        data=>{this.onmessage({data});completed();});
    }
    postMessage(data){this.handle({data});}
    terminate(){}
  }
  ${part("function wakeA(","for(const P of [BA,IB]")}
  ${part("function unpackA(","const req=")}
  const tx={objectStore:()=>({put(){}})};
  V.db={transaction:()=>tx};
  ${part("function keepA(","/* 그래픽이 되살아날 때")}
  ${part("API.peek=","API.slim=")}
  ${part("let folding=","API.adopt=")}
  ${part("API.adopt=","\n/*")}
  const scan=o=>{bufOf.set(o.array,{});lookA(o,2000,false);time+=5000;round++;lookA(o,2000,false);};
  return {scan,ST,batchView:API.batchView||(a=>a.array),lost:b=>{lost=b;},uploaded(o){bufOf.set(o.array,{});},offline(){V.open=false;V.db=null;window.__lean=true;},foldQ,next:()=>new Promise(done=>{completed=done;foldNext();}),fill:v=>{filling=v;},flush:()=>{flushV();tx.oncomplete();},fold:(o,v)=>new Promise(done=>{completed=done;fold(o,v);}),slim,pend,adopt:API.adopt,unadopt:a=>API.unadopt({attributes:{position:a}}),tracked:()=>all.size,lose:()=>{resident=new WeakSet();}};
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

  // Reading a cold vertex stream for a static upload doesn't give it back
  // to the owning mesh. Re-use the same view while a reader still has it.
  const packed=attr(),expected=packed.array.slice();
  await d.fold(packed,packed.array);
  const cold=d.slim.get(packed);assert(cold?.packed);
  const hot=d.ST.wake,bytes=d.ST.geo,unfold=d.ST.unfold||0;
  cold.ref={deref:()=>undefined};
  const v=d.batchView(packed);
  assert.deepEqual(v,expected);
  assert.equal(d.slim.get(packed),cold,"read-only upload retained the expanded vertex array");
  assert.equal(d.batchView(packed),v);
  assert.equal(d.ST.unfold,unfold+1);
  assert.equal(d.ST.wake,hot);assert.equal(d.ST.geo,bytes);
  offer(packed,invalid);
  cold.ref={deref:()=>undefined};
  d.lost(true);assert.equal(d.batchView(packed)[5],0);
  assert.equal(d.slim.get(packed),cold);
  d.lost(false);
  assert.deepEqual(d.batchView(packed),expected);
  const v2=packed.array;
  assert(!d.slim.has(packed));
  assert.deepEqual(v2,expected);v2[3]=77;
  assert.equal(d.batchView(packed)[3],77);
  const deferred=attr();offer(deferred,invalid);d.flush();
  const deferredBackup=d.slim.get(deferred);
  deferredBackup.ref={deref:()=>undefined};
  d.fill(true);
  assert.equal(deferred.array[5],0,"no access to a retired vertex buffer during refill");
  assert.equal(d.slim.get(deferred),deferredBackup,"keep waiting for backup");
  backup.ref={deref:()=>undefined};
  assert.deepEqual(a.array,before,"compressed bytes need no GPU");
  d.fill(false);
  deferred.array=before.slice();
  assert.deepEqual(deferred.array,before);
  const disk=attr();offer(disk,invalid);d.flush();
  const key=d.slim.get(disk).key;
  assert.deepEqual(disk.array,before);
  offer(disk,invalid);
  assert.equal(d.slim.get(disk).key,key,"unchanged vertices reuse their stored copy");
  disk.array=before.slice();disk.array[20]=57;offer(disk,invalid);
  assert(d.pend.has(disk),"the replacement needs its own backup");
  d.flush();assert.notEqual(d.slim.get(disk).key,key);
  // An equal-size replacement may have the same version. Force the
  // cold read path without relying on the timing of the garbage collector.
  const road=attr(),exact=road.array.slice();
  await d.fold(road,road.array);
  for(let i=0;i<3;i++){
    const s=d.slim.get(road);assert(s?.packed);
    s.ref={deref:()=>undefined};
    assert.deepEqual(road.array,exact);
    d.scan(road);
  }
  const changed=exact.slice();changed[20]=57;
  road.array=changed;d.scan(road);
  assert(!d.slim.has(road),"a replacement must never reuse a different array's compressed copy");
  assert(d.ST.foldTo>=0&&d.ST.fold>=0,"revisiting the same building must not double-count decompression");
  const b=attr();offer(b,invalid);
  const pending=d.pend.get(b);assert(pending);
  d.lose();assert(!pending.how(),"an upload from a lost context cannot discard the original");
  assert.deepEqual(b.array,before);
  const c=attr(),live=()=>before;
  offer(c,invalid);offer(c,live);
  assert.equal(d.pend.get(c).how().read,live,"pending storage writes can still switch to a live batch");
  d.unadopt(c);
  assert.equal(d.pend.get(c).how(),null,"cancel a handoff to a retired batch");
  d.flush();assert(!d.slim.has(c));
  const copy=attr(),base=d.tracked();let reads=0;
  offer(copy,()=>{reads++;return before.slice();});d.flush();
  assert.equal(d.tracked(),base+1);
  d.slim.get(copy).ref={deref:()=>undefined};
  d.unadopt(copy);d.unadopt(copy);
  assert.equal(reads,1);assert.deepEqual(copy.array,before);
  assert.equal(d.tracked(),base,"retirement unregisters recovery callbacks");
  assert.equal(d.foldQ.filter(w=>w.deref()===copy).length,1);
  await d.next();
  assert(d.slim.get(copy)?.packed,"keep a recoverable copy after the batch leaves");
  d.offline();
  const privateRoad=attr();d.uploaded(privateRoad);offer(privateRoad,invalid);
  assert(!d.slim.has(privateRoad),"do not discard the only copy when storage is unavailable");
  assert(d.foldQ.some(w=>w.deref()===privateRoad));
  await d.next();
  const compressed=d.slim.get(privateRoad);
  assert(compressed?.packed,"save a lossless copy of an uploaded object");
  compressed.ref={deref:()=>undefined};d.lose();
  assert.deepEqual(privateRoad.array,before);
  console.log("PASS: compression and batch handoff keep a recoverable copy, including delayed writes");
})().catch(e=>{console.error(e);process.exitCode=1;});
