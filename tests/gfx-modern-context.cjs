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
    properties:{get:t=>{read++;return t.isTexture?{__webglTexture:handle}:{currentProgram:{}};}},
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
// A patched facade can be referenced by hundreds of walls. Check its new
// maps on later passes, without reopening the shader's compiled state.
{
  const h=install(),root=h.scene.children[0];
  for(let i=1;i<1024;i++)h.scene.add(new T.Mesh(root.geometry,root.material));
  h.scan();
  const initial=h.reads();
  h.window.DrawGate={still:()=>false};
  h.replace();
  // A texture introduced after the program was patched still needs filtering.
  h.shader.map=new T.Texture();
  // A new material, compiled while we were moving, must wait for a stop.
  h.scene.add(new T.Mesh(root.geometry,new T.MeshStandardMaterial()));
  h.scan();
  const moving=h.reads()-initial;
  assert.equal(h.window.GfxModern.stats().specAAPatched,1);
  assert.equal(h.filters(),2);
  assert.equal(h.bound[1],h.fresh);
  h.window.DrawGate.still=()=>true;
  h.scan();
  assert.equal(h.window.GfxModern.stats().specAAPatched,2);
  const before=h.reads();
  for(let i=0;i<8;i++)h.scan();
  console.log("1,024 walls. Lookups for first, moving and settled passes:",initial,moving,h.reads()-before);
  assert.equal(initial,2);
  assert.equal(moving,2);
  assert.equal(h.reads(),before);
  assert.equal(h.window.GfxModern.stats().errors,0);
}
console.log("PASS no stale texture filtering or repeated shader work");
