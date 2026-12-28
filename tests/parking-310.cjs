// node tests/parking-310.cjs
// Check the planted strip behind 310 using the normal parking models and bay markings.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const g={};g.window=g;
vm.runInNewContext(read("fleet-specs.js"),g);
vm.runInNewContext(read("road-engineering-details.js"),g);
const {parkingLines,stalls310}=g.EngineeringRoads;
const J=require("../dressing/z14.json"),source=require("../dressing/src/z14.json");
function points(f,step=2){
  const a=[];let x=0,z=0;
  for(let i=0;i<f.length;i+=step)a.push([(x+=f[i])/10,(z+=f[i+1])/10]);
  return a;
}
const nearby=([x,z])=>x>29&&x<44&&z>1435&&z<1476;
const row=points(J.trees.cherry,3).filter(nearby);
assert.equal(row.length,5);
assert.deepEqual(row,source.trees.filter(p=>p[0]==="cherry").map(p=>p.slice(1,3)).filter(nearby));
assert.deepEqual(row.map(p=>p[1]),[1446,1452,1458,1464,1470]);
const cars=stalls310.filter(({x,z})=>nearby([x,z]));
assert(cars.length>=6);
let margin=Infinity;
for(const {x,z,ry} of cars){
  const spec=g.FleetSpecs[g.FleetSpawn.parkedModel(x,z)];
  for(const [a,b] of row){
    const s=Math.sin(ry),c=Math.cos(ry);
    const length=Math.abs((a-x)*s+(b-z)*c)-spec.length/2;
    const side=Math.abs((a-x)*c-(b-z)*s)-spec.width/2;
    margin=Math.min(margin,Math.max(length,side));
  }
}
assert(margin>1,"310 tree to parked car clearance "+margin.toFixed(3));
const end=Math.max(...parkingLines.flat().map(p=>p[0]));
const strip=p=>p.some(([x,z])=>x>29&&x<44&&z>=1430&&z<=1483);
const soil=J.ground.filter(([k])=>k===0).map(([,f])=>points(f)).find(strip);
const grove=J.groves.map(r=>points(r.at(-1))).find(strip);
for(const p of [soil,grove]){
  assert(p&&p.length===4&&p.every(([x,z])=>x>end+.5&&x<43&&z<=1481.5));
  for(const [x,z]of row)assert(x>p[0][0]&&x<p[2][0]&&z>p[0][1]&&z<p[2][1]);
}
console.log("PASS 310 cherry trees, soil, grove, bay paint and",cars.length,"parked cars",margin.toFixed(3));
