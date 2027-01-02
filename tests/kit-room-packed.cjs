// node --expose-gc tests/kit-room-packed.cjs
// Use the shipped files. A return visit may be offline after collection.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const script=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const packs=["indoor","indoor-desk","indoor-fix","indoor-door","indoor-floor","in-show-stage","indoor-store","indoor-small","in-art","in-art-upright"];
const settle=async()=>{for(let n=0;n<5;n++){await new Promise(done=>setImmediate(done));global.gc();}};
const views=d=>[d.P,d.N,d.C,d.X,d.idx];
function fixture({lean=true,stream=true,weak=true,noTransfer=false}={}){
  const reads=[],bytes=[],staged=[],noop=()=>{};
  const w={THREE:T,__lean:lean,pako:require("../vendor/pako-inflate.min.js"),DecompressionStream:stream};
  let offline=false,decodes=0,corrupt=false;
  const fetch=async url=>{
    const k=new URL(url).pathname.split("/").at(-1).split(".")[0];
    reads.push(k);
    assert(!offline,"unexpected fetch on return");
    return {ok:true,arrayBuffer:async()=>{
      const b=Uint8Array.from(fs.readFileSync(require.resolve("../kit/"+k+".kit.gz"))).buffer;
      if(corrupt){corrupt=false;return b.slice(0,20);}
      bytes.push([new WeakRef(b),b.byteLength]);return b;
    }};
  };
  class Decoder extends DecompressionStream{constructor(k){super(k);decodes++;}}
  class Body extends Response{
    async arrayBuffer(){
      const b=await super.arrayBuffer();
      if(noTransfer)Object.defineProperty(b,"transfer",{value:undefined});
      staged.push(b);
      return b;
    }
  }
  const r={getContext:()=>({getExtension:()=>null})};
  Function("window","location","document","setTimeout","setInterval","addEventListener","fetch","console",
    "WeakRef","DecompressionStream","pako","Response",script)(w,{href:"https://local.invalid/",search:"?gfx=low"},{},
      noop,noop,noop,fetch,{log:noop,warn:noop},weak?WeakRef:undefined,Decoder,w.pako,Body);
  return {open:()=>w.Kit.stage(r,new T.Scene(),{low:true}),reads,bytes,staged,get decodes(){return decodes;},
    offline(){offline=true;},breakNext(){corrupt=true;}};
}
const checksum=d=>views(d).map(a=>{
  let n=123;
  for(const v of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))n=Math.imul(n,31)+v|0;
  return n;
});
async function visit(c){
  const s=c.open(),a=await Promise.all(packs.map(k=>s.load(k)));
  const hot=c.open();
  const refs=a.map(f=>{
    const d=f.D;
    return {ref:new WeakRef(d),hash:checksum(d),v:views(d).map(x=>[new WeakRef(x.buffer),x.byteLength])};
  });
  assert.equal((await hot.load(packs[0])).D,a[0].D);
  s.dispose();
  assert.equal(hot.family(packs[0]).D,a[0].D);
  assert.equal(c.reads.length,packs.length);
  hot.dispose();return refs;
}
const size=refs=>refs.reduce((v,[w,n])=>v+(w.deref()?n:0),0);
async function check(options,packed){
  const c=fixture(options),refs=await visit(c),raw=refs.flatMap(o=>o.v);
  c.offline();
  if(options.stream!==false){
    assert.equal(c.staged.length,packs.length);
    const release=options.lean!==false&&!options.noTransfer&&typeof ArrayBuffer.prototype.transfer==="function";
    for(const b of c.staged)assert.equal(b.byteLength===0,release);
    c.staged.length=0;
  }
  await settle();
  const all=raw.reduce((v,[,n])=>v+n,0),held=size(raw),gz=size(c.bytes);
  console.log(options,{all,held,gz});
  if(packed){
    assert.equal(held,0,"decoded room geometry survived collection");
    assert(refs.every(o=>!o.ref.deref()));
    assert(gz>0&&gz<all/2);
  }else{
    assert.equal(held,all);assert.equal(gz,0);
  }
  const a=c.open(),b=c.open(),n=c.decodes;
  for(let i=0;i<packs.length;i++){
    const [one,two]=await Promise.all([a.load(packs[i]),b.load(packs[i])]);
    assert(one&&two);assert.equal(one.D,two.D);
    assert.deepEqual(checksum(one.D),refs[i].hash,packs[i]);
  }
  if(options.stream!==false)assert.equal(c.decodes-n,packed?packs.length:0);
  assert.equal(c.reads.length,packs.length);
  a.dispose();b.dispose();
}
async function rotate(){
  const c=fixture(),gone=c.open();
  c.breakNext();
  assert.equal(await gone.load("in-lib"),null);
  const pending=gone.load("in-lib");
  gone.dispose();
  assert.equal(await pending,null);
  await settle();
  const active=c.open(),f=await active.load("in-lib");
  assert(f);assert.equal(c.reads.length,2,"late load lost the cached source");
  const s=c.open();
  for(const k of packs)assert(await s.load(k));
  await settle();
  assert.equal(active.family("in-lib"),f);
  assert.equal((await s.load("in-lib")).D,f.D);
  active.dispose();s.dispose();
  assert.equal(c.reads.length,packs.length+2);
  await settle();
  assert(size(c.bytes)<c.bytes.reduce((v,[,n])=>v+n,0),"more than ten closed packs kept");
  const extra=c.open();
  assert(await extra.load(packs[0]));
  assert.equal(c.reads.length,packs.length+3,"oldest inactive family must be evicted");
  extra.dispose();
}
(async()=>{
  assert(global.gc);
  await check({lean:false},false);await check({weak:false},false);
  await check({},true);await check({stream:false},true);await check({noTransfer:true},true);
  await rotate();
  console.log("PASS room source cache, exact copies, active stages, offline returns and eviction");
})().catch(e=>{console.error(e);process.exitCode=1;});
