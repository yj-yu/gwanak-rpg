// node tests/zone-cache.cjs
// Read the real cache boundaries. A statue or drone may still use a prototype.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const z=fs.readFileSync(require.resolve("../zone-assets.js"),"utf8");
const slice=(a,b)=>{
  const i=z.indexOf(a),j=z.indexOf(b,i);assert(i>0&&j>i);return z.slice(i,j);
};
const end=z.indexOf("const allGlow=[]"),start=z.lastIndexOf("}}",end)+2;
assert(start>1&&end>start&&z.slice(0,start).endsWith("dy.armB);}}"));
const P_={},TOR={},owner={geometry:{dispose(){throw Error("live instance");}}};
P_.drone=owner.geometry;P_.bike={};TOR.handle={};
Function("P_","TOR",z.slice(start,end))(P_,TOR);
assert.deepEqual(Object.keys(P_),[],"do not pin the prototypes once zones own their geometry");
assert.deepEqual(Object.keys(TOR),[]);
assert.equal(typeof owner.geometry.dispose,"function");

const {rebuild,plant,handoff,keys}=Function(`
 const SEA0="spring",API={stats:{}},ZONES=[];
 const FLORA={bed:(s,v)=>({s,v}),plot:(s,v)=>({s,v})};
 let KITFL=null;
 ${slice("const fCache=","\n")}
 ${slice("let SEA=SEA0;","/*")}
 return {rebuild,plant:floraGeo,keys:()=>[...fCache.keys()],
  handoff(){KITFL=new Set(["bed"]);rebuild(SEA);}};
`)();
const p=plant("plot","spring",2);
plant("bed","spring",0);
rebuild("spring");
assert.equal(plant("plot","spring",2),p);
handoff();
assert.deepEqual(keys(),["plot|spring|2"]);
assert.equal(plant("plot","spring",2),p);
for(const s of ["summer","autumn","winter","spring"]){
  rebuild(s);assert.deepEqual(keys(),[]);
  const q=plant("plot",s,2);
  assert.deepEqual(q,{s,v:2});assert.equal(plant("plot",s,2),q);
}
console.log("PASS zone prototypes, active ownership, seasons, late garden handoff");
