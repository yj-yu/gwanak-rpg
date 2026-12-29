// node tests/sw-storage.cjs
// A usable network response must survive private or full browser storage.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(require.resolve("../sw.js"),"utf8").replace('const BUILD = "dev";','const BUILD = "qa";');
const base="https://game.invalid/campus/";
async function request(path,storage,offline=false,mode="cors"){
  let response,release,started=0,ready=0;
  const gate=new Promise(ok=>{release=ok;}),pending=[],listeners={},writes=[];
  const match=async(req,opt)=>{
    if(storage==="denied")throw Error("private");
    if(storage==="cache"&&!opt)return new Response("cache");
    if(storage==="older"&&opt?.ignoreSearch)return new Response("older");
    if(storage==="home"&&req===base+"index.html")return new Response("home");
  };
  const ctx={URL,Response,location:new URL("sw.js",base),
    addEventListener(k,fn){listeners[k]=fn;},
    async fetch(){started++;if(offline)throw TypeError("offline");return new Response("live");},
    caches:{match,async open(bucket){
      if(storage==="denied"||storage==="no-open")throw Error("storage");
      return {match,async put(req,r){
        await gate;
        if(storage==="full")throw Error("quota");
        writes.push([bucket,await r.text()]);
      }};
    }}
  };
  ctx.self=ctx;vm.runInNewContext(src,ctx);
  listeners.fetch({request:{url:base+path,method:"GET",mode},
    respondWith(r){response=r;},waitUntil(p){pending.push(p);}});
  assert(response);
  const r=await response;
  const body=await r.text();
  const saved=Promise.all(pending).then(()=>{ready++;});
  await new Promise(ok=>setImmediate(ok));
  const busy=!ready;
  release();await saved;
  return {status:r.status,body,started,busy,writes};
}
(async()=>{
  for(const path of ["index.html","kit.js?v=qa","kit.js","campus.json","tree.webp"]){
    for(const storage of ["denied","no-open","full"]){
      const result=await request(path,storage);
      assert.equal(result.body,"live",path+" with "+storage);
      assert.equal(result.started,1);
      assert.deepEqual(result.writes,[]);
    }
  }
  for(const [path,bucket] of [["index.html","shell-qa"],["kit.js?v=qa","shell-qa"],["kit.js","rt-v1"]]){
    const x=await request(path,"slow");
    assert(x.busy,"waitUntil for "+path);
    assert.deepEqual(x.writes,[[bucket,"live"]]);
  }
  const cached=await request("kit.js?v=qa","cache");
  assert.equal(cached.started,0);assert.equal(cached.body,"cache");
  assert.equal((await request("kit.js?lang=en","older",true)).body,"older");
  assert.equal((await request("?server=off","home",true,"navigate")).body,"home");
  for(const storage of ["denied","empty"]){
    assert.equal((await request("?server=off",storage,true,"navigate")).status,503);
    await assert.rejects(request("kit.js",storage,true),/offline/);
  }
  console.log("PASS: storage denial, write failure, offline fallback and slow writes");
})().catch(e=>{console.error(e);process.exitCode=1;});
