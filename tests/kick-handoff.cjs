// node tests/kick-handoff.cjs
// Count the actual kit row updates when the player rights one scooter.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const start=src.indexOf("let FALL=null;"),end=src.indexOf("function* swapStreet()",start);
assert(start>0&&end>start);
for(const fit of [false,true]){
  const count=43,rows=[],updates=[],im=new T.InstancedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial(),count);
  function save(i,x,y,z,opt){rows[i]={x,y,z,opt};}
  const kit={set(i,...args){updates.push(i);save(i,...args);}};
  const A={spots:{kickDown:{upright:fit?()=>{}:undefined}}};
  const refresh=new Function("A","T","B","put",`
    const {sin,cos,atan2}=Math,OWN={"kick-a":0},SHELL=[1];
    const hash=()=>0,pick=s=>s[0],roll=t=>t,lean=()=>[0,0],H=(x,z)=>x+z,yawOf=e=>atan2(e[8],e[0]);
    ${src.slice(start,end)}
    return fallen;
  `)(A,T,[kit],(key,...args)=>{assert.equal(key,"kick-a");const i=rows.length;save(i,...args);return i;});
  function place(i,a,down){
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(.03,a,down?1.406:0,"YXZ"));
    im.setMatrixAt(i,m.setPosition(i,4+i*.1,2*i));
  }
  for(let i=0;i<count;i++)place(i,i*.1,true);
  refresh(im);assert.equal(rows.length,count);
  for(let i=0;i<60;i++)refresh(im);
  assert.equal(updates.length,0);
  place(27,.41,false);im.instanceMatrix.needsUpdate=true;refresh(im);
  assert.deepEqual(updates,[27],"leave other scooters alone");
  im.instanceMatrix.needsUpdate=true;refresh(im);assert.deepEqual(updates,[27]);
  place(13,-.5,false);place(27,.9,false);im.instanceMatrix.needsUpdate=true;refresh(im);
  assert.deepEqual(updates,[27,13,27]);
  for(let i=0;i<count;i++){
    const {x,y,z,opt}=rows[i],m=new T.Matrix4();im.getMatrixAt(i,m);
    assert(x===i&&z===i*2);
    if(fit){
      assert.equal(y,m.elements[13]);
      const actual=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().fromArray(opt.q));
      for(const j of [0,1,2,4,5,6,8,9,10])assert(Math.abs(m.elements[j]-actual.elements[j])<1e-5);
    }else assert(Math.abs(y-x-z-(i===13||i===27?0:.09))<1e-5);
  }
}
console.log("PASS one changed kit row, simultaneous righting, fresh poses and legacy models");
