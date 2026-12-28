// node tests/forest-aprons.cjs
// Rebuild the low-tier tree ring at 310. This pavement is intentionally
// outside the drive mask, so the two checks cannot stand in for one another.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const forest=read("forest.js"),road=read("roads.js");
function part(src,a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i);return src.slice(i,j);
}
const blocked=()=>false;
const load=Function("API",part(road,"const pavedLots=[];","function drawParking(")+"return pavedLots;");
const R={blocked,ready:true},lots=load(R);
const points=JSON.parse("["+part(road,"[9.4,1454]","]},true)")+"]");
const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
lots.push({x0:Math.min(...xs),z0:Math.min(...zs),x1:Math.max(...xs),z1:Math.max(...zs),
  pts:points.map(([x,y])=>({x,y}))});
const ring=Function("T","window","document","GFX",`
  const API={},MOBILE=true;
  ${part(forest,"const TIER=","const sstep=")}
  const M={ok:true,dens:[255],road:[4]},mIdx=()=>0;
  ${part(forest,"const OFFS={","/* ───────── 4)")}
  return API.fillNear;
`);
function generate(roads){
  const tree={},w={Roads:roads,GFX:{tier:"low"},__g:{campusTrees:{pine:{geometry:{}}},hAt:()=>170,buildingAt:()=>null}};
  const fill=ring(T,w,{body:{dataset:{season:"spring"}}},w.GFX);
  const m=new Float32Array(960*16),c=new Float32Array(960*3);
  const n=fill(tree,m,c,0,960,26.7,1458,1);
  return Array.from({length:n},(_,i)=>[...m.subarray(i*16,i*16+16),...c.subarray(i*3,i*3+3)]);
}
const before=generate({ready:true,blocked}),after=generate(R);
const onLot=q=>R.isParkingApron(q[12],q[14]);
const removed=before.filter(onLot);
for(const [x,z]of [[29.02813,1445.9375],[32.09063,1437.8219]]){
  assert(removed.some(p=>Math.hypot(p[12]-x,p[14]-z)<.001),"reproduce tree at "+[x,z]);
}
assert(!after.some(onLot),"tree trunk on paved parking aisle");
assert(after.length>20);
assert.deepEqual(after,before.filter(q=>!onLot(q)),"preserve every other transform and tint");
console.log("PASS tree ring at 310, removed",removed.length,"preserved",after.length);
