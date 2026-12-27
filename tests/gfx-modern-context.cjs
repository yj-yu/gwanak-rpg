// node tests/gfx-modern-context.cjs
// The native device comes back before the saved vertex data. During this
// interval Three still holds the previous device's texture handles.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const T=require("../three.min.js");
const source=fs.readFileSync(path.resolve(__dirname,"..","gfx-modern.js"),"utf8");
function install(){
  let lost=false,read=0,filters=0,scan,now=0;
  const old={},fresh={},bound=[];
  const gl={isContextLost:()=>lost,getExtension:()=>({}),texParameterf(){filters++;}};
  const tex=new T.Texture(),shader=new T.MeshStandardMaterial({map:tex});
  const scene=new T.Scene();scene.add(new T.Mesh(new T.BoxGeometry(),shader));
  let handle=old;
  const renderer={capabilities:{getMaxAnisotropy:()=>8},getContext:()=>gl,
    properties:{get:t=>{read++;return t===tex?{__webglTexture:handle}:{currentProgram:{}};}},
    state:{bindTexture:(target,x)=>bound.push(x)}};
  const window={__g:{scene,renderer,camera:{}},GFX:{off:false},THREE:T};
  new Function("window","location","innerWidth","innerHeight","navigator","document","setTimeout","setInterval","performance",source)(
    window,{search:""},360,740,{}, {},()=>{},(fn,ms)=>{if(ms===4000)scan=fn;},{now:()=>now});
  assert(window.GfxModern.ready&&scan);
  return {window,tex,bound,old,fresh,shader,scene,renderer,
    loss(){lost=true;},replace(){handle=fresh;},
    scan(){now+=4000;scan();},
    reads:()=>read,filters:()=>filters};
}
for(const phase of ["loss","backup"]){
  const h=install();
  if(phase==="loss")h.loss();else h.window.__gwCtxLost=true;
  h.scan();
  console.log(phase,"lookups",h.reads(),"stale binds",h.bound.filter(b=>b===h.old).length);
  assert.equal(h.reads(),0);
  assert.equal(h.tex.anisotropy,1);
  assert.equal(h.window.GfxModern.stats().specAAPatched,0);
  if(phase==="loss")continue;
  h.replace();h.window.__gwCtxLost=false;h.scan();
  assert.equal(h.filters(),1);assert.equal(h.bound.length,1);assert.equal(h.bound[0],h.fresh);
  assert.equal(h.window.GfxModern.stats().specAAPatched,1);
  assert.equal(h.window.GfxModern.stats().errors,0);
}
console.log("PASS no texture filtering before the renderer is ready");
