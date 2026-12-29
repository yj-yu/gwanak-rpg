// node tests/sw-install.cjs
// Install the actual pages through the worker. No network or user cache.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const base="https://game.invalid/campus/",version="abcd1234";
const tick=()=>new Promise(ok=>setImmediate(ok));
function stamp(f){
  return read(f).replace(/(<script\b[^>]*\bsrc=")(?!https?:|\/\/|data:)([^"?#]+\.(?:js|css))"/g,'$1$2?v='+version+'"')
    .replace(/(<link\b[^>]*\bhref=")(?!https?:|\/\/|data:)([^"?#]+\.(?:js|css|json))"/g,'$1$2?v='+version+'"')
    .replace(/\b(fetch|jf)\("((?:photos\/)?[a-z-]+\.json)"\)/g,'$1("$2?v='+version+'")');
}
async function install(dev,fail){
  const script=read("sw.js"),src=dev?script:script.replace('const BUILD = "dev";','const BUILD = "'+version+'";');
  const pages=new Map(["index.html","field.html"].map(k=>[k,dev?read(k):stamp(k)]));
  const listeners={},calls=[],saved=new Map(),copies=[],errors=[];
  const broken=["x-missing.js","x-rejected.js","x-full.js"];
  if(fail)pages.set("index.html",broken.map(f=>'<script src="'+f+'"></script>').join("")+pages.get("index.html"));
  let live=0,peak=0,skipped=0;
  const body=u=>pages.get(u)??"body "+u;
  function track(response,key){
    const clone=response.clone.bind(response);
    response.clone=()=>{copies.push(key);return track(clone(),key);};
    return response;
  }
  const cache={async put(url,r){
    const u=url.slice(base.length);
    try{
      await tick();
      if(u===broken[2])throw Error("cache full");
      const s=await r.text();
      if(s!==body(u))errors.push(u);
      saved.set(u,s);
    }finally{live--;}
  }};
  const ctx={URL,Request,Response,location:new URL("sw.js",base),
    addEventListener(type,cb){listeners[type]=cb;},
    skipWaiting(){skipped++;if(live)errors.push("early install");},
    caches:{async open(k){if(k!==ctx.__sw.SHELL)errors.push(k);return cache;}},
    async fetch(req){
      const u=req.url.slice(base.length);
      if(!req.url.startsWith(base))errors.push(req.url);
      if(pages.has(u)&&req.cache!=="no-cache")errors.push("page cache");
      calls.push(u);peak=Math.max(peak,++live);
      await tick();
      if(u===broken[0]){live--;return new Response("",{status:404});}
      if(u===broken[1]){live--;throw Error("network");}
      return track(new Response(body(u)),u);
    }
  };
  ctx.self=ctx;vm.runInNewContext(src,ctx);
  let done;
  listeners.install({waitUntil(p){done=p;}});
  assert(done);await done;
  assert.equal(skipped,1);assert.equal(live,0);assert.deepEqual(errors,[]);
  const core=["","index.html","field.html","manifest.webmanifest","app-icons/icon-192.png",
    "app-icons/icon-512.png","app-icons/apple-touch-icon.png","gltf-loader.js"];
  const more=dev?[]:[...new Set([...pages.values()].flatMap(s=>ctx.__sw.shellList(s)))];
  const wanted=[...core,...more];
  assert.deepEqual(calls.sort(),wanted.sort());
  assert.deepEqual([...saved.keys()].sort(),[...new Set(wanted.filter(u=>!broken.includes(u)))].sort());
  if(!dev){
    assert(more.length>100);
    assert(saved.has("taxi-ui.js?v="+version));
    assert(!calls.some(u=>/^i18n-en/.test(u)));
  }
  console.log(dev?"dev":"production",fail?"partial":"ok",calls.length,"peak",peak,"copies",copies.length);
  assert(peak<=6&&peak>=2,"do not start every asset at once");
  assert.deepEqual(copies.sort(),dev?[]:[...pages.keys()].sort(),"only HTML needs two readers");
}
(async()=>{
  await install(false,false);
  await install(false,true);
  await install(true,false);
})().catch(e=>{console.error(e);process.exitCode=1;});
