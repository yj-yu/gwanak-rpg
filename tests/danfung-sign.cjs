// node tests/danfung-sign.cjs
// 36: visible asphalt continues beyond the service road's query radius.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const THREE=require("../three.min.js"),init=require("./_playstub");
const sources=["rooms","room-danfung"].map(n=>fs.readFileSync(require.resolve("../"+n+".js"),"utf8"));

function setup(mode){
  const {window:w,g,P}=init(["play-kit.js"]);
  w.THREE=THREE;w.navigator={userAgent:""};
  g.scene=new THREE.Scene();g.BYDONG=new Map([["36",{c:[28.6,716.8],door:0}]]);
  const x0=mode==="different"?28.8:8.8;
  g.NODES=[[x0,736.8]];g.hAt=()=>75.017;
  g.buildingAt=()=>mode==="blocked";
  const queued=[];
  const roads=w.Roads={off:mode==="off",ready:mode!=="early",
    whenReady(fn){if(this.off)throw Error("disabled");if(this.ready)fn(this);else queued.push(fn);},
    isRoad:()=>mode==="paved",
    groundHeight:(x,z)=>mode!=="invalid"&&x===11.3&&z===739.3?75.03:NaN};
  for(const s of sources)vm.runInContext(s,w);
  const sign=g.scene.getObjectByName("pk-sign"),def=w.Rooms.defs.danfung;
  assert(sign&&w.Rooms.ready);
  const original=[x0+2,75.017,738.8];
  const spot=w.PlayKit._spots.find(t=>t.hint().includes("B102"));
  assert(spot);
  if(mode==="early"){
    assert.deepEqual(sign.position.toArray(),original);
    assert.equal(queued.length,1);
    roads.ready=true;queued.shift()(roads);
  }
  if(["off","different","blocked","paved","invalid"].includes(mode)){
    assert.deepEqual(sign.position.toArray(),original);
    assert.equal(def.signPos.x,x0+2);return;
  }
  assert.equal(def.signPos.x,11.3);assert.equal(def.signPos.z,739.3);
  sign.updateMatrixWorld(true);
  // Lane radius 2.75 m, end cap (2.75 + .25) * 1.03 = 3.09 m.
  const point=new THREE.Vector3();
  for(const mesh of sign.children){
    const a=mesh.geometry.getAttribute("position");
    for(let i=0;i<a.count;i++){
      point.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
      assert(Math.hypot(point.x-8.8,point.z-736.8)>3.3,"clear of asphalt");
    }
  }
  const y=new THREE.Box3().setFromObject(sign).min.y;
  assert(75.03-y>=.012&&75.03-y<.02,"post in grass");
  assert.equal(g.scene.children.length,1);
  for(const [x,z,near] of [[8.8,736.8,true],[11.3,739.3,true],[5.4,738.8,true],[16.4,738.8,false]]){
    Object.assign(P,{x,z});assert.equal(spot.test(),near,"original interaction range");
  }
  Object.assign(P,{x:8.8,z:736.8,riding:true});assert(!spot.test());
  Object.assign(P,{riding:false,inside:true});assert(!spot.test());
}
for(const mode of ["late","early","off","different","blocked","paved","invalid"])setup(mode);
console.log("ok Danfung sign, grading order, fallback and entrance");
