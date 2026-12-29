// node tests/label-fit-cost.cjs
// Count work on the live Three.js callbacks while comparing against the old projection.
"use strict";
const fs=require("node:fs"),T=require("../three.min.js"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../polish.js"),"utf8");
const fit=Function("T0","innerHeight",`
  ${src.slice(src.indexOf("const CAP="),src.indexOf("function css()"))}
  T=T0;V=new T.Vector3();WS=new T.Vector3();G={camDist:6};
  return fit;
`)(T,720);
const cam=new T.PerspectiveCamera(55,.5,.1,1000);
const world=new T.Scene(),rig=new T.Group(),root=new T.Group();
world.add(rig);rig.add(root);
rig.rotation.z=.4;rig.scale.set(-1.5,.92,2);root.rotation.x=.16;root.scale.set(.86,1.4,1.2);
const vec=new T.Vector3();
let samples=0,updates=0,arrays=0,updatesByLabel=0;
const update=root.updateWorldMatrix;
root.updateWorldMatrix=function(...args){updates++;return update.apply(this,args);};
for(const me of [false,true])for(const frozen of [false,true]){
  const s=new T.Sprite();root.add(s);
  s.material.opacity=.72;
  s.matrixAutoUpdate=!frozen;
  let last=null,lastBase=null,width=4.6,height=3.1;
  s.scale.set(width,height,1);
  for(let i=0;i<240;i++){
    if(i===80||i===160){width=i===80?48:9;height=i===80?.9:4;s.scale.set(width,height,1);}
    cam.position.z=3+i%120;cam.updateMatrixWorld();
    s.position.set(.35,.8,-.3*(i%13));root.rotation.z=.5*Math.sin(i/21);
    if(frozen)s.updateMatrix();
    const old=root.getWorldScale(vec).y;
    const d=Math.max(.5,-s.getWorldPosition(vec).applyMatrix4(cam.matrixWorldInverse).z);
    const vh=2*Math.tan(cam.fov*Math.PI/360)*d;
    const k=Math.min(1,(me?22:30)/720*vh/(height*old),(me?.42:.6)*vh*cam.aspect/(width*old));
    const count=updates;
    fit(s,cam,me);
    samples++;
    if(last!==s.userData.plA)arrays++;
    if(lastBase!==s.userData.pl0)arrays++;
    last=s.userData.plA;lastBase=s.userData.pl0;
    updatesByLabel+=updates-count;
    assert(Math.abs(s.scale.x-width*k)<1e-10&&Math.abs(s.scale.y-height*k)<1e-10);
    assert.equal(s.material.opacity,me?.36:.72);
    assert.deepEqual(last,[s.scale.x,s.scale.y]);
    assert.deepEqual(lastBase,[width,height]);
    const expected=new T.Matrix4().multiplyMatrices(root.matrixWorld,s.matrix);
    assert.deepEqual(s.matrixWorld.elements,expected.elements);
  }
  root.remove(s);
}
console.log({samples,updatesByLabel,arrays});
assert.equal(arrays,8,"one original pair and one applied pair per label");
assert.equal(updatesByLabel,samples,"one parent update per label");
