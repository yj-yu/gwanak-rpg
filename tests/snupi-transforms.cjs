// node tests/snupi-transforms.cjs
// Compare the scene graph's cached transforms to a full rebuild from the current pose.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const T=require("../three.min.js"),{window:w}=require("./_playstub")(["play-kit.js"]);
const noop=()=>{},events={},draw={fillRect:noop,strokeRect:noop,fillText:noop,beginPath:noop,moveTo:noop,
  lineTo:noop,quadraticCurveTo:noop,arc:noop,ellipse:noop,stroke:noop,fill:noop,createLinearGradient:()=>({addColorStop:noop})};
const make=w.document.createElement,get=w.document.getElementById;
w.document.getElementById=id=>Object.assign(get(id),{classList:{remove:noop,add:noop}});
w.document.createElement=()=>Object.assign(make(),{getContext:()=>draw,classList:{remove:noop,add:noop}});
let raf,now=0,frames=0,checked=0;
w.requestAnimationFrame=f=>{raf=f;return 1;};
w.addEventListener=(k,f)=>{events[k]=f;};
w.performance.now=()=>now;
w.innerWidth=360;w.innerHeight=720;
w.THREE={...T,WebGLRenderer:class{
  constructor(){this.shadowMap={};}
  setPixelRatio(){}setSize(){}
  render(scene){
    assert(scene.matrixWorldAutoUpdate);
    scene.updateMatrixWorld();
    let active=0,n=0;
    scene.traverse(o=>{
      const expected=new T.Matrix4().compose(o.position,o.quaternion,o.scale);
      if(o.parent)expected.premultiply(o.parent.matrixWorld);
      assert(expected.equals(o.matrixWorld),"stale "+o.type+" matrix in frame "+frames);
      active+=Number(o.matrixAutoUpdate);n++;
    });
    assert(active<n/3,"most furniture should keep its transform");
    checked+=n;frames++;
  }
}};
vm.runInContext(fs.readFileSync(require.resolve("../snupi-lab.js"),"utf8"),w);
const lab=w.SnupiLab,step=()=>raf(now+=33);
assert(lab.open("512","day"));
const key={key:"w",preventDefault:noop,stopImmediatePropagation:noop};
for(const id of ["512","hall","512"]){
  lab.switchRoom(id);step();step();
  for(const mood of ["mist","sunset","night","day"]){lab.setMood(mood);step();}
  events.keydown(key);step();step();events.keyup(key);step();
  for(const c of lab.ROOMS[id].cams){lab.setCam(c.id);step();}
}
lab.close();assert(frames>30);
console.log("PASS indoor world transforms",frames,checked);
