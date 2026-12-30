// node tests/scene-lists.cjs
// Run the main renderer wrapper with real Three.js objects and a recording draw.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
let draw,seen;
class Recorder {
  constructor(){
    this.render=s=>{
      seen=s.children.slice();
      s.updateMatrixWorld();
      if(draw)draw(s);
    };
  }
  getContext(){return {isContextLost:()=>false};}
}
const w={THREE:{...T,WebGLRenderer:Recorder}};
Function("window","location",fs.readFileSync(require.resolve("../scene-rest.js"),"utf8"))(w,{search:""});
const api=w.SceneRest,renderer=new w.THREE.WebGLRenderer(),camera=new T.PerspectiveCamera(),scene=new T.Scene();
camera.layers.__view=true;api.main=camera;
const full=scene.children,light=new T.AmbientLight(),branch=new T.Group(),batched=new T.Mesh();
const kept=new T.Mesh(),hidden=new T.Mesh(),detail=new T.Mesh();
batched.layers.__veiled=true;branch.add(batched);
light.visible=hidden.visible=false;
scene.add(hidden,light,branch,kept);
const ids=a=>a.map(o=>o.id);
function check(a,b,h){
  renderer.render(scene,camera);
  assert(scene.children===full);
  assert.deepEqual(ids(seen),ids(a));
  assert.deepEqual(ids(scene.__left),ids(b));
  assert.deepEqual(ids(scene.__hid),ids(h));
  assert.deepEqual([api.kept,api.left,api.hidden],[a.length,b.length,h.length]);
}
check([light,kept],[branch],[hidden]);
const lists=[scene.__short,scene.__left,scene.__hid];
hidden.visible=true;
check([hidden,light,kept],[branch],[]);
branch.add(detail);
check([hidden,light,branch,kept],[],[]);
branch.remove(detail);kept.visible=false;
for(let i=0;i<13;i++)renderer.render(scene,camera);
check([hidden,light],[branch],[kept]);

// During a draw, changes must target the full scene, including when the draw throws.
draw=s=>{s.remove(hidden);s.add(detail);throw Error("interrupted draw");};
assert.throws(()=>renderer.render(scene,camera),/interrupted draw/);
draw=null;
assert(scene.children===full);
assert.deepEqual(ids(full),ids([light,branch,kept,detail]));
check([light,detail],[branch],[kept]);
renderer.render(scene,new T.PerspectiveCamera());
assert.deepEqual(ids(seen),ids(full));
const next=new T.Scene();
renderer.render(next,camera);
assert(next.__short!==lists[0]&&next.__left!==lists[1]&&next.__hid!==lists[2]);
scene.clear();check([],[],[]);
assert(scene.__short===lists[0]&&scene.__left===lists[1]&&scene.__hid===lists[2],
  "do not replace the three arrays when rebuilding the same scene");
console.log("PASS main list order, wakeup, normal and interrupted edits, camera and scene isolation, reuse");

// A shared starting pose must survive another object's first move.
const idle=new T.Object3D();
idle.updateMatrixWorld();
const neutral=[0,0,0,0,0,0,1,1,1,1,1,1];
for(const move of [
  o=>o.position.set(714+1e-10,6.25,-210.2),
  o=>o.rotation.set(.07,-.84,.55),
  o=>o.scale.set(-1,1+1e-10,.75)
]){
  const o=new T.Object3D();
  o.updateMatrixWorld();assert(o.__rest===idle.__rest,"share the identity pose");
  move(o);o.updateMatrixWorld();
  assert(o.__rest!==idle.__rest);
  const privatePose=o.__rest;
  assert.deepEqual(Array.from(idle.__rest),neutral);
  assert.deepEqual(o.matrixWorld.elements,new T.Matrix4().compose(o.position,o.quaternion,o.scale).elements);
  const compose=o.matrix.compose;
  let updates=0;
  o.matrix.compose=function(...args){updates++;return compose.apply(this,args);};
  o.updateMatrixWorld();
  assert.equal(updates,0,"stationary transforms keep double precision");
  o.position.x+=1e-10;
  o.updateMatrixWorld();
  assert.equal(updates,1);assert.equal(o.matrixWorld.elements[12],o.position.x);
  o.matrix.elements[5]=.1;
  o.updateMatrixWorld();
  assert.equal(updates,2);assert(o.__rest===privatePose);
  assert.deepEqual(o.matrixWorld.elements,new T.Matrix4().compose(o.position,o.quaternion,o.scale).elements);
}
console.log("PASS independent position, rotation, scale, subpixel movement and direct matrix writes");
