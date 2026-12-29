// node tests/street-parts.cjs
// A builder can use a template more than once. It must not change or dispose the template.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../street-props.js"),"utf8");
const i=src.indexOf("const F="),j=src.indexOf("const vertexHead=",i);
assert(i>0&&j>i);
const {kit,BOX,PL,PZ}=Function("T",src.slice(i,j)+"return {kit,BOX,PL,PZ};")(T);
const cylinder=new T.CylinderGeometry(.17,.098,1.4,9);
const geometries=[BOX,PL,PZ,cylinder,new T.IcosahedronGeometry(.5,1)];
const original=geometries.map(g=>g.attributes.position.array.slice());
const pos=[],nor=[],list=[];
for(let i=0;i<80;i++){
  const source=geometries[i%geometries.length];
  const m=i%6===0?undefined:new T.Matrix4().compose(new T.Vector3(-11,i,-i*.5),
    new T.Quaternion().setFromEuler(new T.Euler(.2*i,-1,.3)),new T.Vector3(.11,1.2,i%2?-2:1));
  const g=source.index?source.toNonIndexed():source.clone();
  if(m)g.applyMatrix4(m);
  pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);
  list.push([source,m]);g.dispose();
}
let copies=0,bytes=0,released=0;
for(const g of geometries)g.addEventListener("dispose",()=>released++);
for(const k of ["clone","toNonIndexed"]){
  const prev=T.BufferGeometry.prototype[k];
  T.BufferGeometry.prototype[k]=function(...args){
    const g=prev.apply(this,args);copies++;
    for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;
    return g;
  };
}
const b=kit();
for(const [g,m] of list)b.add(g,"#838587","coat",m);
const out=b.done();
assert.deepEqual(out.attributes.position.array,Float32Array.from(pos));
assert.deepEqual(out.attributes.normal.array,Float32Array.from(nor));
geometries.forEach((g,k)=>assert.deepEqual(g.attributes.position.array,original[k]));
assert.equal(released,0);assert.equal(out.index,null);
const sample=copies;
for(const mobile of [true,false]){
  const w={THREE:T,__isMobile:mobile};
  new Function("window","location","navigator",src)(w,{search:""},{userAgent:""});
  const P=w.StreetProps;
  for(const make of [...Object.values(P.shapes),P.bench,P.shelter,P.shelterGlass,P.rackBikes,P.vend]){
    const model=make();
    assert(model.boundingSphere.radius>0);
    for(const key of ["position","normal","color","aSurf"]){
      const a=model.attributes[key];
      assert.equal(a.count,model.attributes.position.count);
      assert(a.array.every(Number.isFinite));
    }
    model.dispose();
  }
}
console.log({sample,modelCopies:copies-sample,bytes});
assert.equal(copies,0,"write street triangles into the output without cloning or expanding a second geometry");
