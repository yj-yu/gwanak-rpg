// node tests/parking-lines.cjs
// Run the map's actual bay painter with the campus building exclusions.
// Count rectangles before the terrain fitter subdivides them.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
require("../fleet-specs.js");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const from=src.indexOf("const pavedLots=[];"),to=src.indexOf("// Use the actual bends",from);
assert(from>0&&to>from);
function overlaps(a,b){
  const x=a.x-b.x,z=a.z-b.z;
  for(const [u,v] of [[a.c,-a.s],[a.s,a.c],[b.c,-b.s],[b.s,b.c]]){
    const radius=q=>Math.abs(u*q.c-v*q.s)*q.w+Math.abs(u*q.s+v*q.c)*q.l;
    if(Math.abs(x*u+z*v)>=radius(a)+radius(b))return false;
  }
  return true;
}
(async()=>{
  const w=await require("./_campus.cjs")({mountSports:true,low:true,roadsSource:"window.Roads={ready:true};"});
  const lines=[];
  const mrk={v:(x,y,z)=>({x,z}),quad(a,b,c,d){
    const dx=c.x-b.x,dz=c.z-b.z,len=Math.hypot(dx,dz);
    assert(len>=2.4&&len<=5.001);
    lines.push({x:(a.x+c.x)/2,z:(a.z+c.z)/2,s:dx/len,c:dz/len,l:len/2,w:Math.hypot(a.x-b.x,a.z-b.z)/2});
  }};
  Function("T","G","API","MRK",`
    const D=G.D,[X0,Z0,X1,Z1]=D.bounds,B=(x,z)=>G.buildingAt(x,z,.3);
    const ASP={v(){},tri(){}},UP={},WH=[],gH=()=>0,MLIFT=0,LIFT=0,AU=1;
    const RAS={stamp(){}},RW_=0,RH_=0;
    const libraryParking={},computerApron={},computerBays={},lectureParking={};
    let nPark=0;
    ${src.slice(from,to)}
    for(const lot of D.a)drawParking(lot);
  `)(w._T,w.__g,{},mrk);
  assert(lines.length>550,"preserve the rest of the bays");
  for(const [x,z,ry] of [[49.45279,1206.31167,1.423519],[48.33514,1159.44915,6.038207]]){
    const spec=FleetSpecs[FleetSpawn.parkedModel(x,z)];
    const car={x,z,c:Math.cos(ry),s:Math.sin(ry),l:spec.length/2,w:spec.width/2};
    assert(!lines.some(p=>overlaps(p,car)),"line underneath car at "+x);
    assert.equal(lines.filter(p=>Math.hypot(p.x-x,p.z-z)<1.3&&Math.abs(p.s*car.c-p.c*car.s)<.001).length,2);
  }
  let cross=0;
  for(let i=0;i<lines.length;i++)for(let j=0;j<i;j++)if(overlaps(lines[i],lines[j]))cross++;
  assert.equal(cross,0,"crossed stripes");
  console.log("ok",lines.length,"campus stripes, corner stalls and no overlaps");
})().catch(e=>{console.error(e);process.exitCode=1;});
