// node tests/road-apron-lock.cjs
// Full local-axis distance is authoritative at rotated apron corners.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const begin=src.indexOf("function gradeApron("),end=src.indexOf("if(fine)",begin);
const a=src.indexOf("const vertices=new Map()",src.indexOf("function* settleCrossfalls()"));
const b=src.indexOf("function bound(a,b,limit",a);
assert(begin>0&&end>begin&&a>end&&b>a);
const aprons=[],grade=Function("aprons",src.slice(begin,end)+"}\nreturn gradeApron;")(aprons);
grade(30,20,1,0,3.75,2,1);
grade(42,43,.335,.942,4.4,1.87,2);
grade(12,38,-.16,-.12,1.8,1.15,1);
grade(36,17,1.1,-.7,3.2,2.1,2);
for(let j=0;j<37;j++)grade(180+j*3,-60,0,-1,8,4,1);
const scan=aprons.map(x=>x.distance);
let reads=0;
for(const p of aprons){
  const fn=p.distance;
  p.distance=(x,z)=>{reads++;return fn(x,z);};
}
const sections={nx:8,cw:8,ch:8,sub:8,tiles:Array(64).fill({changed:true}),
  sharedVertex:()=>({boundary:false,n:1,levels:[[]],indices:[0]})};
const make=Function("sections","aprons","terrace","gH",
  "const X0=0,Z0=0,X1=64,Z1=64;"+src.slice(a,b)+"return point;");
const point=make(sections,aprons,null,()=>3.5);
let held=0,full=0;
for(let z=1;z<64;z++)for(let x=1;x<64;x++){
  const locked=scan.some(fn=>{full++;return fn(x,z)<.25;});
  const p=point(x,z);
  if(locked)held++;
  assert.equal(p.fixed,locked?3.5:0);
  assert.equal(p.terms.length,locked?0:1);
}
assert(held>100&&full>100000);
assert(reads>0&&reads<full/6,"broad-phase test should skip distant aprons: "+reads+" of "+full);
console.log("PASS rotated and non-unit aprons",held,"locked, exact distance calls",reads,"of",full);
