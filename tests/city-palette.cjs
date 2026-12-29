// node tests/city-palette.cjs
// Parse the actual signal and construction models. Only the browser image decoder is replaced.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const spec=require("../models/manifest.json").city,base="models/"+spec.dir;
const js=read("assets.js"),start=js.indexOf("let GLB={}"),end=js.indexOf("/* ───────── 게임에 붙이기",start);
assert(start>0&&end>start);
let decoded=0,failFirst=false;
const ctx={console,URL,ArrayBuffer,TextDecoder,setTimeout,clearTimeout,Blob,performance,
  Request,Headers,Response,AbortController,ProgressEvent:class{},fetch(req){
    assert(["blob:","data:"].includes(new URL(req.url||req).protocol));
    return fetch(req);
  },async createImageBitmap(blob){
    assert.equal(blob.type,"image/png");decoded++;
    if(failFirst&&decoded===1)throw Error("test decoder failure");
    return {width:512,height:512};
  }};
ctx.window=ctx.self=ctx;vm.createContext(ctx);
for(const f of ["three.min.js","gltf-loader.js"])vm.runInContext(read(f),ctx);
const T=ctx.THREE;
const manifest=async()=>({ok:true,json:async()=>({city:spec})});
const run=Function("window","T","fetch",js.slice(start,end)+"return async()=>{await loadGLBs();return GLB.city;};");
async function check(changed,fail=false){
  failFirst=fail;
  const errors=[];
  ctx.console={...console,error:(...args)=>errors.push(args[0])};
  const raw=spec.files.map(file=>JSON.parse(read(base+file)));
  if(changed){
    // A different sampler and an equally long but different byte sequence
    // must both fall back to normal per-model loading.
    raw[1].samplers[0].wrapS=33071;
    const d=raw[2],v=d.bufferViews[d.images[0].bufferView],b=d.buffers[v.buffer];
    const [prefix,str]=b.uri.split(","),bytes=Buffer.from(str,"base64");
    bytes[(v.byteOffset||0)+23]^=1;
    b.uri=prefix+","+bytes.toString("base64");
  }
  decoded=0;
  T.GLTFLoader.prototype.loadAsync=function(url){
    const i=spec.files.findIndex(file=>base+file===url);
    return this.parseAsync(JSON.stringify(raw[i]),"");
  };
  const models=await run(ctx,T,manifest)();
  assert.equal(models?.list.length,spec.files.length);
  const textures=models.list.map(model=>{
    let map;
    model.traverse(m=>{if(m.isMesh)map=m.material.map;});
    if(fail&&!map)return null;
    assert(map?.isTexture);assert.equal(map.flipY,false);
    assert.equal(map.colorSpace,T.SRGBColorSpace);
    return map;
  });
  if(fail){
    assert.equal(errors.length,1);assert.match(errors[0],/load texture/);
    assert.equal(textures.filter(Boolean).length,spec.files.length-1,"the other models can still load");
    return;
  }
  assert.deepEqual(errors,[]);
  assert.equal(new Set(textures).size,textures.length);
  if(changed){
    assert.equal(textures[1].wrapS,T.ClampToEdgeWrapping);
    assert.notEqual(textures[1].source,textures[0].source);
    assert.notEqual(textures[2].source,textures[0].source);
  }
  textures[3].offset.x=.25;assert.equal(textures[0].offset.x,0);
  const sources=new Set(textures.map(t=>t.source)).size;
  console.log({changed,models:models.list.length,sources,decoded});
  assert.equal(decoded,changed?3:1,"decode an identical embedded palette once");
  assert.equal(sources,decoded);
}
(async()=>{
  await check(false);await check(true);await check(false,true);
  // Also exercise the image-element path used on older browsers.
  delete ctx.createImageBitmap;
  T.TextureLoader.prototype.load=function(url,done){
    decoded++;const map=new T.Texture({width:512,height:512});map.needsUpdate=true;
    queueMicrotask(()=>done(map));return map;
  };
  await check(false);await check(true);
})().catch(e=>{console.error(e);process.exitCode=1;});
