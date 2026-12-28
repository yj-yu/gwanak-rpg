// node tests/fill-planting.cjs
// The two driveways extend beyond the first row of stalls, into the planting strip.
"use strict";
const assert=require("node:assert/strict"),L=require("../fill.js").lot;
const src=require("../dressing/src/z07.json"),data=require("../dressing/z07.json");
const zone=require("../dressing/index.json").zones.find(p=>p.id===src.zone);
const shrubs=src.kit.filter(([id])=>id==="boxwood");
assert.equal(zone.n.kit,src.kit.length);
assert.deepEqual(data.kit.green.boxwood,shrubs.map(([,x,z,yaw,o])=>[Math.round(x*10),Math.round(z*10),yaw,Math.round(o.s*100)]));
const {o,u,w,SL,SA,T0,T1,T2}=L;
const strip=[],hits=[];
for(const [X,Z] of data.kit.green.boxwood){
  const [s,t]=[u,w].map(v=>v[0]*(X/10-o[0])+v[1]*(Z/10-o[1]));
  if(s<0||s>SL||t<T0||t>T2)continue;
  if(s<SA+.45||s>SL-SA-.45||t<T0+.45||t>T1-.45)hits.push([X/10,Z/10]);
  strip.push(s);
}
assert.equal(hits.length,0,"shrub in the 102 lot, kerb or driveway: "+hits.join("; "));
assert(strip.length>=12,"keep the planted strip on the road side");
strip.sort((a,b)=>a-b);
for(let i=1;i<strip.length;i++)assert(strip[i]-strip[i-1]>1);
console.log("OK 102 parking strip:",strip.length,"boxwoods, both entrances clear");
