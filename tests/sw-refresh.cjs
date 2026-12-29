// node tests/sw-refresh.cjs
// Cached textures must display immediately. The worker must stay alive for
// the write, and an unused copy of the new file must not be buffered.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../sw.js"),"utf8").replace('const BUILD = "dev";','const BUILD = "qa";');
const base="https://game.invalid/campus/";
const tick=()=>new Promise(done=>setImmediate(done));
async function run({hit=true,blocked=false,offline=false,code=200,font=false,trim=false}={}){
  const listeners={},tasks=[],writes=[],deleted=[];
  let release,clones=0,reply,finished=false;
  const slow=new Promise(ok=>{release=ok;});
  const cache={
    match:async()=>hit?new Response("old"):undefined,
    async put(_,r){
      await slow;
      if(blocked)throw Error("quota");
      writes.push(await r.text());
    },
    async keys(){return Array.from({length:400+writes.length},(_,j)=>j);},
    async delete(key){deleted.push(key);}
  };
  const ctx={URL,Response,location:new URL("sw.js",base),caches:{open:async()=>cache},
    addEventListener(k,fn){listeners[k]=fn;},
    async fetch(){
      await tick();
      if(offline)throw TypeError("offline");
      const r=new Response("new",{status:code}),clone=r.clone.bind(r);
      r.clone=()=>{clones++;return clone();};return r;
    }
  };
  ctx.self=ctx;vm.runInNewContext(src,ctx);
  if(trim)vm.runInNewContext("puts=24;",ctx);
  const url=font?"https://fonts.gstatic.com/example.woff2":base+"texture.webp";
  listeners.fetch({request:new Request(url),respondWith(p){reply=p;},waitUntil(p){tasks.push(p);}});
  assert(reply);
  const result=await reply;
  assert.equal(await result.text(),hit?"old":"new");
  assert.equal(result.status,hit?200:code);
  assert.deepEqual(writes,[]);
  await tick();
  const pending=Promise.all(tasks).then(()=>{finished=true;});
  await tick();
  const live=!finished;
  release();await pending;await tick();
  const saves=!offline&&code===200;
  assert.deepEqual(writes,saves&&!blocked?["new"]:[]);
  console.log(hit?"hit":"miss","copies",clones,"pending",live,"writes",writes.length);
  assert.equal(clones,saves&&!hit?1:0,"do not duplicate a background-only response");
  if(saves)assert(live,"keep the worker alive until the cache write settles");
  assert.deepEqual(deleted,trim&&saves&&!blocked&&!font?[0]:[]);
}
(async()=>{
  for(const hit of [true,false]){
    await run({hit});
    await run({hit,trim:true});
    await run({hit,trim:true,font:true});
    await run({hit,blocked:true,trim:true});
    await run({hit,code:404});
  }
  await run({offline:true});
})().catch(e=>{console.error(e);process.exitCode=1;});
