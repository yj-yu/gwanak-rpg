// node --expose-gc tests/geometry-scan.cjs
// Actual WebGL hooks and scanner, including the check after asynchronous storage.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
function part(start,end){
  const i=src.indexOf(start),j=src.indexOf(end,i);
  assert(i>=0&&j>i);return src.slice(i,j);
}
class GL{
  constructor(){this.active=new Set();this.checks=this.deletes=0;this.canvas={id:"c"};}
  bufferData(){this.active.add(this.bound);}
  getParameter(){return this.bound;}
  isBuffer(b){this.checks++;return this.active.has(b);}
  deleteBuffer(b){this.deletes++;this.active.delete(b);}
  deleteTexture(){this.deletes++;}
}
const listeners={},gl=new GL();
const run=new Function("gl","C2","addEventListener",`
  const worker=null,window={CompressionStream,pako:{Inflate:true}},T={StaticDrawUsage:35044},on=k=>k==="geo",fast=false,SMALL=4096;
  let LEAN=true;
  const foldQ=[],inQ=new WeakSet(),seenA=new WeakMap(),slim=new WeakMap(),pend=new WeakMap();
  const zOf=new WeakMap();let round=1,arrB=0,t=0,next;
  const readBuf=(buf,at,n,K)=>new K(n);
  const now=()=>t,keepA=(o,v,how)=>{next=how;};
  ${part("const bufOf=", "const hold=")}
  ${part("const hold=","\n/*").split("\n")[0]}
  ${part("const PAKO=","function foldNext(")}
  ${part("function lookA(","API.adopt=")}
  return {pin:b=>hold(backB,b),pinTexture:t=>hold(backT,t),scan:(a,rough=true)=>lookA(a,5000,rough),later:()=>t+=10000,
          release:()=>{const job=next;next=null;return job?.();},foldQ:inQ,queue:foldQ,stuck,desktop:()=>{LEAN=false;}};`)(gl,GL.prototype,(e,fn)=>listeners[e]=fn);
function upload(a){
  gl.bound={};gl.bufferData(0x8892,a.array,35044);return gl.bound;
}
function item(){return {array:new Float32Array(3072),version:0,usage:35044};}
const live=item(),removed=item(),far=item(),gone=item();
const b=upload(live),deleted=upload(removed);
upload(gone);
for(const q of [live,removed,far,gone])run.scan(q);
gl.deleteBuffer(deleted);run.later();
for(let i=0;i<100;i++)run.scan(live);
assert.equal(gl.checks,0,"rough scans must not synchronize the graphics thread");
for(const q of [removed,far]){run.scan(q);assert(run.foldQ.has(q));}
assert(!run.foldQ.has(live));
assert.deepEqual(run.queue.map(ref=>ref.deref()),[removed,far]);
run.scan(live,false);
assert.equal(gl.checks,0,"wait for storage before the driver check");
const handle=run.release();
assert.equal(gl.checks,1);assert.equal(typeof handle.read,"function");
gl.deleteBuffer(b);assert(gl.active.has(b),"keep until last data owner releases");
assert.equal(run.stuck.length,1,"mobile can move a retained buffer to a compressed copy");
gl.deleteBuffer(b);
assert.equal(run.stuck.length,1,"a second dispose must not queue the same buffer twice");
handle.drop();assert(!gl.active.has(b));
upload(live);
run.scan(live,false);upload(live);
assert(!run.release(),"an earlier upload cannot release the replacement");
run.scan(live,false);gl.active.delete(gl.bound);
assert(!run.release(),"an invalid driver handle leaves the original in memory");
listeners.webglcontextlost({target:{id:"interior"}});
run.scan(gone);assert(!run.foldQ.has(gone));
listeners.webglcontextlost({target:gl.canvas});
run.scan(gone);assert(run.foldQ.has(gone),"drop stale handles only for the outdoor context");
assert.equal(run.stuck.length,0,"a restored context must not read retired handles");
run.desktop();
for(let i=0;i<120;i++){
  const a=item(),buffer=upload(a);
  run.scan(a);run.later();run.scan(a,false);
  const h=run.release();gl.deleteBuffer(buffer);
  assert(gl.active.has(buffer));h.drop();assert(!gl.active.has(buffer));
}
assert.equal(run.stuck.length,0,"the desktop profile never drains the mobile compression queue");
console.log("PASS: no synchronous checks while building, validate before release, keep deferred deletes and survive replacement");

// A release queued before loss must not delete its handle from the next
// context. This also covers late disposal by a canvas or finalizer.
for(const after of [false,true]){
  const buffer={},tex={};
  const releases=[run.pin(buffer),run.pinTexture(tex)];
  const forget=()=>{gl.deleteBuffer(buffer);gl.deleteTexture(tex);};
  if(!after)forget();
  listeners.webglcontextlost({target:gl.canvas});
  if(after)forget();
  const count=gl.deletes;
  releases.forEach(f=>f());
  assert.equal(gl.deletes,count,"deferred delete used an earlier context");
  forget();
  assert.equal(gl.deletes,count,"later dispose used an earlier context");
}
{
  const tex={},release=run.pinTexture(tex),n=gl.deletes;
  gl.deleteTexture(tex);listeners.webglcontextlost({target:{id:"preview"}});release();release();
  assert.equal(gl.deletes,n+1,"an unrelated context cannot cancel a live delete");
}
console.log("PASS: retired buffers and textures are released only by their own context");

// Once the backup job completes, the retained read callback must capture only
// the GL handle, count and element type, never the source typed array.
if(global.gc)(async()=>{
  function handoff(){
    const a=item();upload(a);run.scan(a);run.later();run.scan(a,false);
    const source=new WeakRef(a.array),reader=run.release();a.array=undefined;
    return {source,reader};
  }
  const {source,reader}=handoff();
  for(let i=0;i<5;i++){await new Promise(done=>setImmediate(done));global.gc();}
  assert(!source.deref(),"retained the CPU copy through a readback closure");
  assert.equal(reader.read().length,3072);
  reader.drop();
  console.log("PASS: an active readback handle allows the source array to be collected");
})().catch(e=>{console.error(e);process.exitCode=1;});
