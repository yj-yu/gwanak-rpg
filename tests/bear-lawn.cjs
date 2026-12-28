// node tests/bear-lawn.cjs
// Build the real photo zone after the lawn has already been indexed.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const box=require("./landmark-water-init.cjs")(false),{THREE:T,__g:g,Landmarks:lm}=box;
const src=fs.readFileSync(require.resolve("../snu-bear.js"),"utf8");
const lawn=g.scene.getObjectByName("lm-chongjang");
const paving=lawn.children.filter(m=>m.isMesh&&m.renderOrder===-1);
assert(paving.length);
const grid=lm.plazaFloor,queries=[];
g.hAt=lm._dbg.gH;
g.renderer={capabilities:{getMaxAnisotropy:()=>2}};
box.setInterval=()=>0;
let reads=0;
for(const m of paving){
  m.updateWorldMatrix(true,false);
  for(const attr of [m.geometry.attributes.position,m.geometry.index]){
    if(!attr)continue;
    const array=attr.array;
    Object.defineProperty(attr,"array",{get(){reads++;return array;},configurable:true});
  }
}
lm.plazaFloor=(x,z)=>{
  const y=grid(x,z);
  queries.push([x,z,y]);
  return y;
};
vm.runInNewContext(src,box,{filename:"snu-bear.js"});
assert.equal(reads,0,"position and index buffers read twice");
assert(queries.length>500);
const ray=new T.Raycaster();
for(const [x,z,y] of queries){
  const ground=g.hAt(x,z);
  ray.set(new T.Vector3(x,ground+3,z),new T.Vector3(0,-1,0));
  const hit=ray.intersectObjects(paving,false)[0];
  assert(hit&&Math.abs(hit.point.y-y)<1e-6,"lawn height at "+x+", "+z);
}
for(const name of ["snu-bear","snu-80-photozone"]){
  const root=g.scene.getObjectByName(name);
  assert(root);
  root.updateWorldMatrix(true,true);
  root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
}
// Keep the ordinary terrain fallback and ignore platforms above the ray origin.
const floor=Function("window","g",
  src.slice(src.indexOf("function lawnHeight("),src.indexOf("function addAnniversaryLetters("))+
  "return lawnHeight(g);");
assert.equal(floor({},{hAt:()=>-4})(0,0),-4);
const y=floor({Roads:{groundHeight:()=>5},Landmarks:{plazaFloor:x=>x}},{});
for(const [x,expected] of [[null,5],[4,5],[7.5,7.5],[8,8],[8.1,5]])assert.equal(y(x,0),expected);
console.log("PASS photo zone contacts match lawn mesh without reading its buffers again",queries.length);
