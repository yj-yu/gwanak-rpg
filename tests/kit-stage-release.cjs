// node tests/kit-stage-release.cjs
// Exercise the real room stage at every async boundary of its atlas upload.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),z=require("node:zlib"),T=require("../three.min.js");
const campus=require("./_room-uploads.cjs")(T);
const code=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const bytes=z.gunzipSync(fs.readFileSync(require.resolve("../kit/indoor.kit.gz")));
const turn=()=>new Promise(done=>setImmediate(done)),noop=()=>{};
async function scenario(at){
  const uploads=[],bitmaps=[],late=[],disposed=[],idle=[],lost=at==="lost";
  let unblock,decodes=0,downloads=0;
  const wait=name=>at===name?new Promise(ok=>{unblock=ok;}):Promise.resolve();
  class Texture extends T.Texture{
    dispose(){disposed.push(this);super.dispose();}
  }
  class TextureLoader{
    load(url,done){
      assert.match(url,/indoor-atlas\.webp/);
      const t=new Texture({width:256,height:288});
      late.push(()=>{t.needsUpdate=true;done(t);});
      return t;
    }
  }
  const fetch=async url=>{
    if(url.includes(".kit.gz"))return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
    assert.match(url,/indoor-atlas\.webp/);
    downloads++;
    await wait("fetch");
    return {blob:async()=>{await wait("blob");return {};}};
  };
  const decode=async()=>{
    decodes++;
    await wait(at==="fail-late"?"fail-late":"decode");
    if(at.startsWith("fail"))throw Error("no bitmap");
    const im={width:256,height:288,closed:0,close(){this.closed++;}};
    bitmaps.push(im);return im;
  };
  const r={getContext:()=>({getExtension:()=>null,isContextLost:()=>lost}),initTexture:t=>{uploads.push(t);}};
  const w={THREE:{...T,Texture,TextureLoader},requestIdleCallback:f=>idle.push(f)};
  Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch","createImageBitmap","requestIdleCallback",code)(
    w,{href:"https://local.invalid/",search:"?gfx=low"},{},performance,noop,noop,noop,fetch,decode,w.requestIdleCallback);
  const s=w.Kit.stage(r,new T.Scene(),{low:true}),f=await s.load("indoor");
  s.batch("indoor").put("chair-mesh",0,0,0,{});s.mount();await turn();
  const stamp=f.stamp;
  assert.equal(downloads,1,at);
  const live=["visible","lost","fail-visible"].includes(at);
  if(!live)s.dispose();
  if(unblock){unblock();await turn();}
  for(const fn of idle)fn();
  for(const fn of late)fn();
  await turn();
  assert.equal(uploads.length,at==="visible"?1:0,at+" uploads");
  assert.equal(decodes,at==="fetch"||at==="blob"?0:1,at+" decodes");
  assert.equal(late.length,at==="fail-visible"||at==="fail-idle"?1:0,at+" fallback");
  assert.equal(!!f.uA.value,live,at+" binding");
  assert.equal(f.stamp-stamp,+live,at+" revision");
  if(live){
    assert.equal(campus.tries(f.uA.value),0,at+" indoor atlas in outdoor queue");
    assert.equal(disposed.length,0,at);
    assert.ok(bitmaps.every(b=>!b.closed),at+" live bitmap");
    if(at==="visible")assert.equal(f.uA.value,uploads[0]);
  }
  s.dispose();s.dispose();
  assert.ok(bitmaps.every(b=>b.closed===1),at+" bitmap release");
  if(live||at==="fail-idle")assert.equal(disposed.length,1,at+" texture release");
  assert.equal(f.uA.value,null,at+" retained texture");
}
(async()=>{
  let failures=0;
  for(const at of ["idle","fetch","blob","decode","fail-late","fail-idle","fail-visible","visible","lost"]){
    try{await scenario(at);console.log("PASS",at);}
    catch(e){console.error("FAIL",at,e.message);failures++;}
  }
  assert.equal(failures,0);
})().catch(e=>{console.error(e);process.exitCode=1;});
