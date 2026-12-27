// node tests/shore-distance.cjs
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const w={};
new Function("window","location",fs.readFileSync(require.resolve("../pond-terrain.js"),"utf8"))(w,{search:"?lm=0"});
const sample=w.PondTerrain.shoreDistance;
const sites=require("../campus.json").a.filter(a=>["공대폭포","자하연","옛 관악풀장 쉼터"].includes(a.n));
assert.equal(sites.length,3);
function reference(x,z,ring){
  let within=false,nearest=Infinity;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[j],[c,d]=ring[i],dx=c-a,dz=d-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    nearest=Math.min(nearest,(x-a-t*dx)**2+(z-b-t*dz)**2);
    if((b>z)!==(d>z)&&x<a+(z-b)*dx/dz)within=!within;
  }
  return (within?1:-1)*Math.sqrt(nearest);
}
let samples=0;
for(const {p} of sites){
  const closed=p.concat([p[0]]);
  const [xmin,zmin]=[0,1].map(i=>Math.min(...p.map(q=>q[i]))-4);
  const [xmax,zmax]=[0,1].map(i=>Math.max(...p.map(q=>q[i]))+4);
  function check(x,z){
    const d=reference(x,z,p);
    assert(Number.isFinite(d));assert.equal(sample(x,z,p),d);
    assert.equal(sample(x,z,closed),d);
    samples++;
  }
  for(const pt of p)check(...pt);
  for(let z=zmin;z<zmax;z+=.61)for(let x=xmin;x<xmax;x+=.41)check(x,z);
}
console.log("PASS open and closed shore rings",samples);