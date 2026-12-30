// node --expose-gc tests/kit-room-suspend.cjs
// Reclaim inactive room packs only when the current offline copy exists.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const full=["indoor","indoor-desk","indoor-fix","indoor-door","indoor-floor","in-show-stage","indoor-store","indoor-small","in-art","in-art-upright"];
const tick=()=>new Promise(r=>setImmediate(r));
const url=k=>"https://example.invalid/game/kit/"+k+".kit.gz?v=phone";
function env({lean=true,ver="?v=phone",worker=true,match=()=>({status:200})}={}){
  const w={THREE:T,__lean:lean},noop=()=>{},seen=[],loads=[],ev={};
  const r={getContext:()=>({getExtension:()=>null})};
  const doc={hidden:false,currentScript:{src:"https://example.invalid/game/kit.js"+ver},addEventListener(k,f){ev[k]=f;}};
  const nav={serviceWorker:{controller:worker?{}:null}};
  const store={match(key){seen.push(key);return match(key);}};
  const fetch=async u=>{
    const k=new URL(u).pathname.split("/").at(-1).split(".")[0];
    loads.push(k);
    const d=z.gunzipSync(fs.readFileSync(__dirname+"/../kit/"+k+".kit.gz"));
    return {ok:true,arrayBuffer:async()=>d.buffer.slice(d.byteOffset,d.byteOffset+d.length)};
  };
  Function("window","document","navigator","caches","location","setTimeout","setInterval","addEventListener","fetch",src)(
    w,doc,nav,store,{search:"?gfx=low"},noop,noop,noop,fetch);
  return {open:()=>w.Kit.stage(r,new T.Scene(),{low:true}),seen,loads,doc,
    fire:(hidden=true)=>{doc.hidden=hidden;return ev.visibilitychange?.();}};
}
async function visit(c,keys){
  const s=c.open(),refs=[];
  for(const k of keys){
    const f=await s.load(k),d=f.D;
    refs.push([new WeakRef(d),[d.P,d.N,d.C,d.X,d.idx].reduce((v,x)=>v+x.byteLength,0)]);
  }
  s.dispose();return refs;
}
async function alive(refs){
  for(let i=0;i<5;i++){await tick();global.gc();}
  return refs.reduce((sum,[ref,n])=>sum+(ref.deref()?n:0),0);
}
async function test(){
  const c=env(),refs=await visit(c,full);
  await c.fire(false);
  const before=await alive(refs);
  assert(before>0);
  await c.fire();
  const after=await alive(refs);
  console.log("room cache bytes",before,after);
  assert.equal(after,0);assert.deepEqual(c.seen,full.map(url));
  for(const opt of [{worker:false},{lean:false},{ver:""},{match(){throw Error("denied");}},{match:()=>null},{match:()=>({status:206})}]){
    const q=env(opt);
    await visit(q,["in-eng-lab"]);await q.fire();await q.fire(false);
    await visit(q,["in-eng-lab"]);assert.equal(q.loads.length,1);
    if(!opt.match)assert.equal(q.seen.length,0);
  }
  for(const cause of ["foreground","active","opened"]){
    let go;
    const q=env({match:()=>new Promise(r=>go=r)});
    await visit(q,["indoor"]);
    const s=q.open();
    if(cause==="active")await s.load("indoor");
    const pending=q.fire();
    if(cause==="opened")await s.load("indoor");
    if(cause==="foreground")await q.fire(false);
    if(cause==="active")assert.equal(q.seen.length,0);
    else go({status:200});
    await pending;s.dispose();await q.fire(false);
    await visit(q,["indoor"]);assert.equal(q.loads.length,1,cause);
  }
  console.log("PASS active, returning, plain, offline and incomplete responses");
}
assert(global.gc,"run with --expose-gc");
test().catch(e=>{console.error(e);process.exitCode=1;});
