// node tests/detail-assembly.cjs
// Repeated handrail pieces, a planted bed and a two-colour yard prototype.
"use strict";
const assert=require("node:assert/strict"),T=require("../three.min.js");
const code=require("node:fs").readFileSync(require.resolve("../real-details.js"),"utf8");
const start=code.indexOf("const M4=new T.Matrix4()"),end=code.indexOf("const ITEMS=[]",start);
assert(start>=0&&end>start);
const kit=Function("T","A","API","Y",code.slice(start,end)+
  "return {part,box,cyl,merge,put,chunk,yardCell,YARD,slices:typeof mergeSlices==='function'?mergeSlices:null};")(T,null,{},()=>7);
const source=new T.BoxGeometry(1,1,1),rock=new T.IcosahedronGeometry(.5,1);
const transform=(x,y,z,rx,ry,rz,sx,sy,sz,order="XYZ")=>new T.Matrix4().compose(
  new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,order)),new T.Vector3(sx,sy,sz));
const ref=(shape,c,m)=>{
  const g=(shape.index?shape.toNonIndexed():shape.clone()).applyMatrix4(m);
  const paint=new T.Color(c),p=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<p.length;i+=3)paint.toArray(p,i);
  return g.setAttribute("color",new T.BufferAttribute(p,3));
};
const a=ref(source,"#725a39",transform(1,2,3,.4,.9,-.2,.14,.18,2.7,"YXZ"));
const b=ref(rock,"#aad582",transform(-4,-2,1,-.2,.6,.3,1.8,.35,2));
const geom=T.BufferGeometry.prototype;
let copies=0;
for(const k of ["toNonIndexed","clone"]){
  const old=geom[k];geom[k]=function(){copies++;return old.call(this);};
}
function make(){
  return [kit.box("#725a39",1,2,3,.14,.18,2.7,.9,.4,-.2),kit.part(rock,"#aad582",-4,-2,1,-.2,.6,.3,1.8,.35,2)];
}
const gen=Array.from({length:32},make).flat();
const refs=Array.from({length:32},()=>[a,b]).flat();
let it=kit.slices?.(gen),ticks=0;
if(it){it=it.next.bind(it);}
let result=it?it():{done:true,value:kit.merge(gen)};
while(!result.done){
  // Another small merge can use the scratch matrices between slices.
  kit.merge([kit.cyl("#fcfcef",7,3,-4,.6,2.2)]);ticks++;result=it();
}
function compare(g,parts){
  assert(g.isBufferGeometry&&g.index===null&&g.boundingSphere?.radius>0);
  assert.deepEqual(Object.keys(g.attributes),["position","normal","color"]);
  for(const k of Object.keys(g.attributes)){
    let i=0;
    for(const p of parts){
      const expected=p.attributes[k].array;
      assert.deepEqual(g.attributes[k].array.subarray(i,i+expected.length),expected);
      i+=expected.length;
    }
    assert.equal(i,g.attributes[k].array.length);
  }
}
compare(result.value,refs);
kit.put("benchN",make,-1,-2,.5,{s:1.5,dy:.25});
kit.put("benchN",()=>assert.fail("rebuilt prototype"),-5,-6,-.25,{y:4});
const yard=kit.merge(kit.yardCell(-1,-2).parts);
assert.deepEqual(kit.YARD.at,[["benchN",-1,7.25,-2,.5],["benchN",-5,4,-6,-.25]]);
console.log("temporary geometry copies",copies,"slice breaks",ticks);
assert.equal(copies,0,"copied an entire shape for a single placement");
assert(ticks>0,"a long run of handrails blocked the build queue");
const poses=[[-1,7.25,-2,.5,1.5],[-5,4,-6,-.25,1]];
compare(yard,poses.flatMap(([x,y,z,ry,s])=>[a,b].map(g=>g.clone().applyMatrix4(transform(x,y,z,0,ry,0,s,s,s)))));
