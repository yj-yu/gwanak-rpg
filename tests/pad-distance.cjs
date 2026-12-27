// node tests/pad-distance.cjs
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require.resolve("../sports-pad.js"),"utf8");
const start=source.indexOf("function pip("),end=source.indexOf("const cen=",start);
assert(start>0&&end>start);
let oldChecks=0,newChecks=0;
const math=Object.create(Math);
math.hypot=(x,z)=>{newChecks++;return Math.hypot(x,z);};
const {edgeDist,padDistance}=new Function("Math",source.slice(start,end)+"return {edgeDist,padDistance};")(math);
function before(x,z,P){
  let result=1e9;
  for(let i=0,j=P.length-1;i<P.length;j=i++){
    const a=P[j],b=P[i],dx=b[0]-a[0],dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
    result=Math.min(result,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));
    oldChecks++;
  }
  return result;
}
let seed=11211,n=0;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const pads=require("../campus.json").a.filter(p=>["stadium","pitch","track"].includes(p.t));
for(const {p} of pads){
  for(const [x,z] of p)assert.equal(edgeDist(x,z,p),before(x,z,p));
  const [x0,z0]=p[0];
  for(let i=0;i<2500;i++){
    const x=x0+rnd()*120-60,z=z0+rnd()*70-35;
    assert.equal(edgeDist(x,z,p),before(x,z,p));n++;
  }
}
const measured=newChecks;
const a=[[0,0],[0,5],[6,5],[6,0]],b=[[10,0],[12,0],[12,3],[10,3],[10,0]];
assert.equal(padDistance(2,3,[a,b]),0);
assert.equal(padDistance(11,1,[a,b]),0);
assert.equal(padDistance(9,1,[a,b]),1);
assert.equal(padDistance(8,1,[a,b]),2);
assert(measured<oldChecks/2);
console.log("PASS checked positions",n,"hypot calls",oldChecks,measured);