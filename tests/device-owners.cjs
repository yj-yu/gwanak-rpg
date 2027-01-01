// node --expose-gc tests/device-owners.cjs
// Exercise the disposal index without WebGL. Use graphics-owners.cjs for
// the actual r160 callback order, framebuffer and second renderer.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../scene-rest.js"),"utf8");
const start=code.indexOf("function watchDevice("),end=code.indexOf("class Renderer extends",start);
assert(start>0&&end>start);
const P=T.Object3D.prototype,API={},shadow=P.onBeforeShadow;
const install=new Function("T","P","API",code.slice(start,end)
  .replace("let bags;","let bags;API.count=f=>bags.get(f)?.length||0;")+"\nreturn watchDevice;")(T,P,API);
const cv=new EventTarget(),fb=new WeakSet(),other={},sentinel=()=>{},events=[];
let owner;
const r={domElement:cv,properties:{get:t=>({__webglFramebuffer:fb.has(t)})},
  setRenderTarget(t){
    if(t){t.addEventListener("dispose",owner.rt);fb.add(t);}
    return 24;
  }};
const set=r.setRenderTarget;
const callbacks=()=>({geo:()=>{},inst:()=>{},rt:()=>{},mat:()=>{}});
const bind=(o,f)=>o.addEventListener("dispose",f);
const has=(o,f)=>o.hasEventListener("dispose",f);
const user=()=>events.push(1);
const next=()=>new Promise(ok=>setImmediate(ok));
install(r);
const geo=new T.BoxGeometry(),map=new T.Texture(),face=()=>new T.MeshBasicMaterial({map,alphaTest:.2});
const o=new T.InstancedMesh(geo,face(),1),alt=callbacks(),rt=new T.WebGLRenderTarget(4,4);
const actors=[geo,o,rt,o.material],names=["geo","inst","rt","mat"];
const invoke=(renderer,object,group=null)=>object.onBeforeShadow(renderer,object,null,null,object.geometry,new T.MeshDepthMaterial(),group);
for(let i=0;i<actors.length;i++){bind(actors[i],user);bind(actors[i],alt[names[i]]);}
const shared=()=>{},
  mask=new T.Mesh(geo,[face(),face()]),t=new T.WebGLRenderTarget(4,4);
async function test(){
  for(let n=0;n<12;n++){
    owner=callbacks();
    bind(geo,owner.geo);bind(o,owner.inst);
    bind(o.material,owner.mat);invoke(other,o);
    // A custom depth material has no r160 clone on the visible source.
    const special=new T.Mesh(geo,face());
    special.customDepthMaterial=new T.MeshDepthMaterial();
    bind(special.material,sentinel);invoke(r,special);
    assert.notEqual(P.onBeforeShadow,shadow);
    assert.equal(r.setRenderTarget(null),24);
    assert.equal(r.setRenderTarget(rt),24);
    assert.equal(r.setRenderTarget(t),24);
    bind(mask.material[1],owner.mat);invoke(r,mask,{materialIndex:1});
    bind(mask.material[1],shared);
    assert.equal(P.onBeforeShadow,shadow,"stop sampling shadows after one exact match");
    assert.equal(r.setRenderTarget,set);
    assert.equal(API.count(owner.geo),1);
    for(let k=0;k<10000;k++){
      bind(geo,owner.geo);
      const temp=new T.BufferGeometry();
      bind(temp,owner.geo);temp.removeEventListener("dispose",owner.geo);
    }
    assert(API.count(owner.geo)<=256,"retired entries must be compacted");
    let discard=new T.BufferGeometry();
    bind(discard,owner.geo);const weak=new WeakRef(discard);discard=null;
    if(global.gc){
      for(let k=0;k<3;k++){await next();global.gc();}
      assert.equal(weak.deref(),undefined,"registration must not pin a hidden object");
    }
    cv.dispatchEvent(new Event("webglcontextlost"));
    API.detach(owner.geo);API.detach(owner.inst);API.detach(undefined);
    for(let i=0;i<actors.length;i++){
      const item=actors[i],kind=names[i];
      assert(has(item,user)&&has(item,alt[kind]),"shared "+kind);
      assert(!has(item,owner[kind]),"retired "+kind);
    }
    assert(has(special.material,sentinel)&&has(mask.material[1],shared));
    assert(!has(mask.material[1],owner.mat)&&!has(t,owner.rt));
    assert.equal(events.length,0);
    cv.dispatchEvent(new Event("webglcontextrestored"));
  }
  for(const a of actors)a.dispose();
  assert.equal(events.length,actors.length);
  console.log("12 contexts, foreign callbacks preserved, transient geometry index bounded, GC",!!global.gc);
}
test().catch(e=>{console.error(e);process.exitCode=1;});
