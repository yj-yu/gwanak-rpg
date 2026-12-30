// node tests/draw-gate-reset.cjs
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,500);
const f=new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix),player=new T.Group();
scene.add(player);
const world={THREE:T,__isMobile:!!process.env.DG_MOBILE,__g:{P:{obj:player}}},events={},canvas={id:"c"};
let clock=200,props=new WeakMap(),compiled=0;
const renderer={
  domElement:canvas,properties:{get(m){if(!props.has(m))props.set(m,{});return props.get(m);}},
  getContext:()=>({isContextLost:()=>false}),getRenderTarget(){},setRenderTarget(){},
  compile(list){list.traverse(o=>{compiled++;this.properties.get(o.material).currentProgram={isReady:()=>true};});}
};
new Function("window","location","performance","document","setInterval","addEventListener",
  fs.readFileSync(require.resolve("../draw-gate.js"),"utf8"))(
  world,{search:""},{now:()=>clock},{getElementById:()=>null},()=>0,(name,fn)=>events[name]=fn);
const gate=world.DrawGate;
function make(z,parent=scene){
  const m=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
  m.position.z=-z;parent.add(m);m.updateMatrixWorld();return m;
}
function draw(...list){
  clock+=17;gate.begin(renderer,scene,camera);
  const v=list.map(o=>f.intersectsObject(o));gate.end();return v;
}
const a=make(80),near=make(3),self=make(90,player),b=make(120);
assert.deepEqual(draw(a,near,self),[false,true,true]);
assert.deepEqual(draw(a),[true]);
assert.equal(compiled,1);
assert.deepEqual(draw(b),[false]);
clock+=6000;
props=new WeakMap();
events.webglcontextrestored({target:canvas});
assert.deepEqual(draw(a,b,near,self),[false,false,true,true],"expired admission and timeout both start over after graphics recovery");
assert.equal(compiled,4);
assert.deepEqual(draw(a,b),[true,false],"warm programs enter over separate frames");
assert.deepEqual(draw(a,b),[true,true]);
events.webglcontextrestored({target:{id:"preview"}});
assert.deepEqual(draw(make(140)),[false]);
const c=make(80);c.material=a.material;
assert.deepEqual(draw(c),[true],"a secondary canvas cannot discard the main shader cache");
a.material=new T.MeshBasicMaterial();
assert.deepEqual(draw(a),[false]);
assert.deepEqual(draw(a),[true]);
gate.reset();
assert.deepEqual(draw(a),[false]);
assert.deepEqual(draw(a),[true]);
// Multiple street props can share one geometry. Only one mesh is passed to
// mem-diet's unload(), even though dispose invalidates every copy's buffer.
const one=make(245),other=make(265),last=make(285);
one.material=other.material=last.material=a.material;
last.geometry=other.geometry=one.geometry;
assert.deepEqual(draw(one,other,last),[true,true,true]);
const text=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const body=text.slice(text.indexOf("const owner=new WeakMap()"),text.indexOf("/* ───────── 돌리기"));
assert(body.includes("function unload("));
const unload=new Function("T","G","window","DrawGate","now",`
  const slim=new WeakMap(),ST={},round=5;
  ${body}
  return o=>{offN=0;unload(o,o.geometry);};
`)(T,{camera},world,gate,()=>clock);
let retired=0;
one.geometry.addEventListener("dispose",()=>retired++);
const full=make(180);
full.material=a.material;
// First submission exhausts the per-frame budget.
full.geometry.setAttribute("pad",new T.BufferAttribute(new Float32Array(world.__isMobile?625000:1500000),1));
for(const [i,copy] of [other,last].entries()){
  clock+=21000;
  unload(one);assert.equal(retired,i+1);
  draw();
  const first=full.clone();first.geometry=full.geometry.clone();
  scene.add(first);first.updateMatrixWorld();
  const frame=draw(first,near,copy);
  console.log("after retirement",i,frame);
  assert.deepEqual(frame,[true,true,false],"a second copy bypassed the upload budget");
  assert.deepEqual(draw(copy,one),[true,true],"both copies enter after the buffer is ready");
}
console.log("PASS: restored canvas, shared geometry, player and ground admission");
