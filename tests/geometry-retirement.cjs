// node --expose-gc tests/geometry-retirement.cjs
// Campus facade layers and parked vehicles share only some attributes.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const text=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const body=text.slice(text.indexOf("const owner=new WeakMap()"),text.indexOf("/* ───────── 돌리기"));
assert(body.includes("function unload("));
const api=new Function("T",`
  const slim=new WeakMap(),G={camera:{position:new T.Vector3()}},gone=new WeakSet();
  const DrawGate={forget(g){gone.add(g);}},window={DrawGate};
  let round=0,t=0;const ST={};
  const now=()=>t;
  ${body}
  return {start(n,time){round=n;t=time;offN=0;},scan:o=>unload(o,o.geometry),gone,slim};
`)(T);
let reads=0;
function make(attr,index=false){
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.BufferAttribute(new Float32Array(300),3));
  const color=new T.BufferAttribute(new Uint8Array(300),3),v=color.array;
  Object.defineProperty(color,"array",{get(){reads++;return v;}});
  g.setAttribute("color",color);g.boundingSphere=new T.Sphere(new T.Vector3(500,0,0),1);
  if(attr){if(index)g.setIndex(attr);else g.setAttribute("normal",attr);}
  return new T.Mesh(g);
}
function visit(keep,attribute,index){
  const a=make(attribute,index);
  api.scan(a);
  if(keep)api.scan(keep);
  return new WeakRef(a.geometry);
}
const tick=()=>new Promise(done=>setImmediate(done));
(async()=>{
  const attr=new T.BufferAttribute(new Float32Array(300),3);
  const ix=new T.BufferAttribute(new Uint16Array([0,1,2]),1);
  const next=make(attr),other=make(ix,true),loose=new T.BufferAttribute(new Float32Array(3),3);
  const refs=[visit(next,attr),visit(other,ix,true),visit(null,loose)];
  console.log("reads for unseen geometry",reads);
  if(global.gc){
    for(let i=0;i<6;i++){await tick();global.gc();await tick();}
    const held=refs.filter(r=>r.deref()).length;
    console.log("retired geometries held by live attributes",held);
    assert.equal(held,0);
  }
  assert.equal(reads,0,"new geometry only requires ownership checks");
  assert.equal(loose.count,1);
  const alone=make(),third=make(attr),near=make(),large=make(),fresh=make();
  near.geometry.boundingSphere.center.x=5;
  large.geometry.setAttribute("normal",new T.BufferAttribute(new Float32Array(30000),3));
  for(const m of [alone,third,other,next,near,large,fresh])m.geometry.__seen=1;
  fresh.geometry.__seen=9999;
  api.start(5,25000);
  for(const m of [third,other,next,near,large,fresh]){
    api.scan(m);assert(!api.gone.has(m.geometry),"still in use or too close");
  }
  let releases=0;alone.geometry.addEventListener("dispose",()=>releases++);
  api.scan(alone);api.scan(alone);assert.equal(releases,1);
  api.slim.set(large.geometry.attributes.normal,{packed:1});
  api.scan(large);assert(api.gone.has(large.geometry));
  console.log("PASS share, index, last sighting, distance and recovery rules");
})().catch(e=>{console.error(e);process.exitCode=1;});
