// node --expose-gc tests/kit-room-cache.cjs
// Replay actual indoor packs with the game's room stage. A checked-out room,
// a concurrent read, and the parts for a quick return must remain available.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict"),T=require("../three.min.js");
assert(global.gc,"run with --expose-gc");
const code=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const all=fs.readdirSync(__dirname+"/../kit").filter(n=>/^in.+\.kit\.gz$/.test(n)).map(n=>n.slice(0,-7));
const full=["indoor","indoor-desk","indoor-fix","indoor-door","indoor-floor","in-show-stage","indoor-store","indoor-small","in-art","in-art-upright"];
const tick=()=>new Promise(r=>setImmediate(r));
function context(lean){
  const requests=[],w={THREE:T,__lean:lean},noop=()=>{},r={getContext:()=>({getExtension:()=>null})};
  let release,fail=true;
  const fetch=async url=>{
    const k=new URL(url).pathname.split("/").pop().split(".")[0];
    requests.push(k);
    if(k==="in-eng-lab"&&fail){fail=false;return {ok:false,status:503};}
    if(k==="in-lib-roof"&&!release)await new Promise(res=>{release=res;});
    const b=z.gunzipSync(fs.readFileSync(__dirname+"/../kit/"+k+".kit.gz"));
    return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
  };
  Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch","console",code)(
    w,{href:"https://local.invalid/",search:"?gfx=low"},{},performance,noop,noop,noop,fetch,{log:noop,warn:noop});
  return {make:()=>w.Kit.stage(r,new T.Scene(),{low:true}),requests,complete:()=>release()};
}
async function use(s,k,refs){
  const f=await s.load(k);
  assert(f?.D?.idx?.length,k);
  assert.equal(s.family(k),f);
  const D=f.D;
  refs.set(k,{weak:new WeakRef(D),size:[D.P,D.N,D.C,D.X,D.idx].reduce((a,b)=>a+b.byteLength,0)});
}
async function visit(c,keys,refs){
  const s=c.make();
  for(const k of keys)await use(s,k,refs);
  s.dispose();assert.equal(s.fams.size,0);
}
async function tour(lean){
  const c=context(lean),refs=new Map(),s=c.make(),pending=c.make();
  const key="in-lib-roof",first=pending.load(key);
  pending.dispose();
  assert.equal(await s.load("in-eng-lab"),null);
  await use(s,"in-eng-lab",refs);
  const both=await Promise.all([s.load("in-show"),s.load("in-show")]);
  assert(both[0]&&both[0]===both[1]);
  for(const name of all)if(!full.includes(name)&&name!==key)await visit(c,[name],refs);
  const shared=c.make(),lease=shared.load(key);
  c.complete();
  assert.equal(await first,null);
  assert(await lease);
  assert.equal(c.requests.filter(k=>k===key).length,1,"pending read was duplicated");
  await use(shared,key,refs);shared.dispose();
  assert.equal(c.requests.filter(k=>k==="in-eng-lab").length,2,"active family dropped or request could not retry");
  assert.equal(s.family("in-eng-lab").geo.getIndex().array.length,s.family("in-eng-lab").D.idx.length);
  s.dispose();
  await visit(c,full,refs);
  const before=c.requests.length;
  await visit(c,full,refs);
  assert.equal(c.requests.length,before,"reopening the ten-pack room should be a cache hit");
  return {c,refs};
}
async function check(lean){
  const {c,refs}=await tour(lean);
  for(let i=0;i<6;i++){await tick();global.gc();}
  assert.equal(refs.size,all.length);
  const live=[...refs].filter(([,v])=>v.weak.deref());
  const bytes=live.reduce((n,[,v])=>n+v.size,0);
  console.log("room cache",lean?"lean":"standard",live.length,"of",refs.size,bytes,"typed bytes");
  assert.deepEqual(live.map(([k])=>k).sort(),(lean?full:all).slice().sort());
  const before=c.requests.length;
  await visit(c,["in-eng-lab","in-lib-roof"],refs);
  assert.equal(c.requests.length-before,lean?2:0);
}
(async()=>{await check(false);await check(true);})().catch(e=>{console.error(e);process.exitCode=1;});
