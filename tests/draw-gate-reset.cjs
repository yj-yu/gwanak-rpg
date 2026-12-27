// node tests/draw-gate-reset.cjs
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,500);
const f=new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix),player=new T.Group();
scene.add(player);
const world={THREE:T,__g:{P:{obj:player}}},events={},canvas={id:"c"};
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
console.log("PASS: restored canvas rechecks distant scenery, leaving the player and the ground visible");
