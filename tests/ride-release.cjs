// node tests/ride-release.cjs
// Only the personal model is replaced. Dismounting keeps the same bike.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),THREE=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../movement.js"),"utf8");
const part=src.slice(src.indexOf("function buildVehicle("),src.indexOf("function setAuto("));
const P={obj:new THREE.Group()},st={ride:true},S={vehicle:"share"},free={fly:false};
const tick=Function("THREE","G","st","S","free","riding",part+"return vehicleMesh;")(THREE,{P},st,S,free,()=>st.ride);
function assets(v){
  const refs=new Set();
  for(const o of v.children){refs.add(o.geometry);refs.add(o.material);}
  return refs;
}
function watch(v){
  const calls=new Map();
  for(const a of assets(v)){
    calls.set(a,0);
    a.addEventListener("dispose",()=>calls.set(a,calls.get(a)+1));
  }
  return n=>{for(const [a,value] of calls)assert.equal(value,n,a.type+" disposal count");};
}
let old,verify;
const parked=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial());
const parkedSafe=watch({children:[parked]});
for(const kind of ["share","ebike","cycle","bike","share","bike","cycle","share"]){
  S.vehicle=kind;
  const previous=P.obj;
  if(kind==="cycle")P.obj=new THREE.Group();
  P.obj.add(parked);
  tick();
  const active=st.vMesh;
  assert(active.visible&&active.parent===P.obj&&active.name==="mvVehicle");
  if(old){
    assert(!old.parent&&!previous.children.includes(old));
    verify(1);
    assert.notEqual(active,old);
  }
  old=active;verify=watch(active);
  for(const flag of [false,true]){
    st.ride=flag;tick();tick();
    assert.equal(st.vMesh,active);assert.equal(active.visible,flag);
    verify(0);
  }
  free.fly=true;tick();assert(!active.visible);free.fly=false;
  P.obj=new THREE.Group();P.obj.scale.setScalar(2);tick();
  assert.equal(st.vMesh,active);assert.equal(active.parent,P.obj);
  assert.equal(active.scale.x,.5);verify(0);parkedSafe(0);
}
console.log("PASS vehicle replacements, shared materials, dismount and avatar change");
