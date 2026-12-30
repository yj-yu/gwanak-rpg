// node tests/snupi-sign.cjs
// The 138 approach is graded after the building data is available.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const THREE=require("../three.min.js"),lab=fs.readFileSync(require.resolve("../snupi-lab.js"),"utf8");
const init=require("./_playstub");
function setup(mode){
  const {window:w,g,P}=init(["play-kit.js"]);
  w.THREE=THREE;
  g.scene=new THREE.Scene();g.BYDONG=new Map([["138",{c:[323.2,686.6],door:0}]]);
  g.NODES=[[337.3,706.4,119.238]];g.hAt=()=>119.057;
  const queued=[];
  const roads=w.Roads={off:mode==="off",ready:mode==="late",
    whenReady(fn){if(this.off)throw Error("disabled");if(this.ready)fn(this);else queued.push(fn);},
    groundHeight:(x,z)=>x===339.05&&z===706.9?116.674:116.649};
  vm.runInContext(lab,w);
  const sign=g.scene.getObjectByName("pk-sign");
  assert(sign&&w.SnupiLab.ready);
  if(mode==="early"||mode==="off")assert.equal(sign.position.y,119.057);
  if(mode==="early"){
    assert.equal(queued.length,1);
    roads.ready=true;queued.shift()(roads);
  }
  if(mode==="off"){
    assert.equal(queued.length,0);
    assert.deepEqual(sign.position.toArray(),[340.3,119.057,708.4]);return;
  }
  sign.updateMatrixWorld(true);
  const base=new THREE.Box3().setFromObject(sign);
  assert.equal(sign.position.x,339.05);assert.equal(sign.position.z,706.9);
  assert.equal(w.SnupiLab.signPos.x,sign.position.x);assert.equal(w.SnupiLab.signPos.z,sign.position.z);
  assert(116.674-base.min.y>=.004&&116.674-base.min.y<=.015,"post in grass");
  assert.equal(g.scene.children.length,1);
  const spot=w.PlayKit._spots.find(t=>t.hint().includes("512"));
  for(const [x,z,near] of [[337.3,706.4,true],[339.05,706.9,true],[346.7,708.4,true],[333.7,708.4,false]]){
    Object.assign(P,{x,z});assert.equal(spot.test(),near,"original interaction radius");
  }
  P.x=337.3;P.z=706.4;P.riding=true;assert(!spot.test());
}
for(const mode of ["late","early","off"])setup(mode);
console.log("ok lab sign before and after grading, roads off and interaction range");
