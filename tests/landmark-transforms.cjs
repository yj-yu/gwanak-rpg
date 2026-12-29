// node tests/landmark-transforms.cjs
// A template can appear in multiple places, with a different vertical scale.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../landmarks.js"),"utf8");
const start=src.indexOf("const UP=new T.Vector3(0,1,0),M4="),end=src.indexOf("function shadeY(",start);
assert(start>0&&end>start);
const {box,rockGeo,merge,xf}=Function("T",src.slice(start,end)+"return {box,rockGeo,merge,xf};")(T);
const bench=merge([box("#806842",.75,.45,.1,1.8,.1,.31,.15)]),stone=rockGeo("#718f93",7,1.25);
const foot=()=>box("#172237",0,0,0,.12,.06,.12);
const poses=[[bench,12.1,1.3,6.4],[stone,-68,28.2,59.3,1.08,.9,.54],[bench,3,2,4,-.3,.8,1.1],[stone,1.8,5,7,.9,1.15]];
function original([g,x,y,z,ry=0,s=1,sy=s]){
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),ry),new T.Vector3(s,sy,s));
  return g.clone().applyMatrix4(m);
}
const reference=merge([foot(),...poses.map(original)]);
let copies=0,disposed=0;
for(const g of [bench,stone]){
  g.addEventListener("dispose",()=>disposed++);
  g.clone=function(){copies++;return T.BufferGeometry.prototype.clone.call(this);};
}
for(let i=0;i<3;i++){
  const result=merge([foot(),...poses.map(args=>xf(...args))]);
  assert.deepEqual(result.index.array,reference.index.array);
  for(const k of ["position","color","normal"])
    assert.deepEqual(result.attributes[k].array,reference.attributes[k].array,k);
  assert.deepEqual(result.boundingSphere,reference.boundingSphere);
  result.attributes.position.array.fill(0);
}
assert.equal(disposed,0,"keep the templates alive");
assert.equal(copies,0,"do not clone the entire geometry for each placement");
console.log("PASS shared landmark templates, positions, normals, colours and indices");
