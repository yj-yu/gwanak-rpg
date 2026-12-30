// node tests/ride-builder.cjs
// Simulate a late yard load and compare personal models with the original kit.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict"),T=require("../three.min.js");
const read=name=>fs.readFileSync(require.resolve("../"+name+".js"),"utf8");
const move=read("movement"),yard=read("kit-yard"),code=read("kit");
const st={ride:true},G={P:{obj:new T.Group()}},S={vehicle:"share"},window={THREE:T,KitYard:{}},noop=()=>{};
let placeholders=0;
const tick=Function("THREE","globalThis","G","st","S","free","riding",
  move.slice(move.indexOf("function buildVehicle("),move.indexOf("function setAuto("))+"return vehicleMesh;")(
    {...T,BoxGeometry:class extends T.BoxGeometry{constructor(...a){super(...a);placeholders++;}}},
    window,G,st,S,{},()=>st.ride);
tick();
assert(placeholders>0);
const first=st.vMesh;
let disposed=0;
first.children[0].geometry.addEventListener("dispose",()=>disposed++);
let tries=0;
window.KitYard.buildRide=()=>{tries++;return null;};
tick();tick();
assert.equal(tries,1,"try an available builder once, even if the kind didn't change");
assert.equal(disposed,1);
assert(!st.vMesh.userData.yard&&st.vMesh.visible);
Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch",code)(
  window,{href:"https://test.invalid/",search:"?gfx=low"},{},performance,noop,noop,noop,noop);
const {Kit}=window,OWN={};
const parse=Function(code.slice(code.indexOf("function parse(buf)"),code.indexOf("const qmul="))+"return parse;")();
for(const k of ["yard-ride","yard-moto"]){
  const raw=z.gunzipSync(fs.readFileSync(__dirname+"/../kit/"+k+".kit.gz")),D=parse(Uint8Array.from(raw).buffer);
  const parts=D.J.parts;
  Kit.families[k]={D,parts,idx:new Map(parts.map((p,i)=>[p.id,i]))};
  for(const p of parts)OWN[p.id]=k;
}
const rent=yard.slice(yard.indexOf("const RENT="),yard.indexOf(";",yard.indexOf("const RENT="))+1);
const lib=Function("T","Kit","OWN",rent+yard.slice(yard.indexOf("function buildRide("),yard.indexOf("let beat=0;"))+
  "return {RENT,buildRide};")(T,Kit,OWN);
st.ride=false;window.KitYard.buildRide=lib.buildRide;tick();assert(!st.vMesh.visible);
placeholders=0;st.ride=true;
let count=0;
for(const level of [1,0])for(const [kind,[id,tint]] of Object.entries(lib.RENT)){
  const name=OWN[id],f=Kit.families[name];f.low=!!level;S.vehicle=kind;tick();
  const model=st.vMesh;
  assert.equal(model.children.length,2);
  assert.equal(model.name,"mvVehicle");assert(model.userData.yard&&model.visible);
  assert.deepEqual(G.P.obj.children,[model]);
  const base=Kit.geometry(name,id,level),ix=base.index.array,L=f.parts[f.idx.get(id)].lods[level],refs=[[],[]];
  for(let i=0;i<ix.length;i+=3)refs[(f.D.P[4*(L[2]+ix[i])+3]&16384)?0:1].push(ix[i],ix[i+1],ix[i+2]);
  for(const [i,m] of model.children.entries()){
    assert(m.castShadow&&m.material.vertexColors);
    assert.equal(m.material.color.getHex(),i?0xffffff:tint);
    assert.deepEqual(m.geometry.index.array,new ix.constructor(refs[i]));
    assert.equal(m.geometry.index.array.byteLength,m.geometry.index.array.buffer.byteLength);
    for(const key of ["position","color","normal"])assert.deepEqual(m.geometry.attributes[key].array,base.attributes[key].array);
    count+=refs[i].length;
  }
  st.ride=false;tick();st.ride=true;tick();assert.equal(st.vMesh,model);
  assert.equal(placeholders,0);
}
console.log("PASS eight kit mounts, late builder, no intermediate body meshes",count);
