// node tests/number-stone-sites.cjs [--map [--high]]
// Replay number stones with unobstructed, fallback and fully occupied sites.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const campus=require("../campus.json"),src=fs.readFileSync(require.resolve("../landmarks2.js"),"utf8");
const start=src.indexOf("const stones=[];"),end=src.indexOf("const SGEO=",start);
assert(start>0&&end>start);
const place=Function("G","clear","window",`
  const numSlot=()=>0,use=()=>{};
  ${src.slice(start,end)}
  return stones;
`);
// Door nodes and confirmed centres of three-bin rows. The first and last
// bins reach a further half metre from the row centre in each direction.
const sites=[
  ["57",[183.9,-415.9],[179.3423,-416.6689]],
  ["11",[392,236.7],[393.1601,233.4195]],
  ["7",[321.5,180.9]]
];
function first(id,point,skip=0){
  const b=campus.b.find(row=>row.d===id);
  const d=campus.r.flatMap(r=>r.p).find(p=>p[0]===point[0]&&p[1]===point[1]);
  assert(b&&d,id);
  return place({B:[{...b,dong:id,inCampus:true,door:0}],NODES:[d]},()=>skip--<=0,{})[0];
}
const checks=[];
for(const [id,door,bins] of sites){
  const a=first(id,door),b=first(id,door,1);
  assert(a&&b&&a.dong===id&&b.dong===id,id);
  for(const s of [a,b]){
    if(bins)assert(Math.hypot(s.x-bins[0],s.z-bins[1])>1.65,id+" overlaps the bins");
    assert(Math.hypot(s.x-door[0],s.z-door[1])<11,id);
    if(id==="7")assert(Math.hypot(s.x-322.52,s.z-176.58)>1.15,"stone on the terrain break");
    checks.push(s);
  }
  assert(Math.hypot(a.x-b.x,a.z-b.z)>1.5,id+" fallback needs separate space");
  assert.equal(first(id,door,100),undefined);
}
// Keep normal offsets and the central library's separate entrance datum.
const G={B:[{dong:"62",inCampus:true,door:0,c:[3,0]}],NODES:[[3,10]]};
const [ordinary]=place(G,()=>true,{});
assert.deepEqual([ordinary.x,ordinary.z],[6.6,12.6]);
const marker={x:5,z:8,nx:0,nz:-1};
const [library]=place(G,()=>true,{BuildingGeometry:{libraryApron:()=>({marker})}});
assert.deepEqual([library.x,library.z],[5,8]);
console.log("PASS number stones",checks.length,"sites with occupied alternatives");

async function map(low){
  const before=["building-geometry.js","sports-pad.js","mountain-terrain.js","pond-terrain.js","parking-917.js","parking-220.js","engineering-falls.js","road-survey.js","survey-data.js","survey.js","road-east-details.js","road-engineering-details.js","road-wear.js"];
  const w=await require("./_campus.cjs")({low,mountSports:true,before}),R=w.Roads,g=w.__g;
  assert(R.ready&&!R.error);
  let samples=0,lo=Infinity,hi=-Infinity;
  for(const {x,z,ry,dong} of checks){
    const c=Math.cos(ry),s=Math.sin(ry),base=R.surfaceH(x,z)-.04;
    for(const u of [-.5,0,.5])for(const v of [-.25,0,.25]){
      const X=x+c*u+s*v,Z=z-s*u+c*v,gap=base-R.surfaceH(X,Z);
      assert(!R.isRoad(X,Z)&&!R.isCrosswalk(X,Z)&&!R.isSidewalk(X,Z)&&
        !R.isParkingApron(X,Z)&&!g.buildingAt(X,Z,.1),dong+" occupied");
      assert(gap<=0&&gap>=-.08,dong+" unsupported at "+[X,Z,gap]);
      lo=Math.min(lo,gap);hi=Math.max(hi,gap);samples++;
    }
  }
  console.log("PASS",low?"low":"high",samples,"points",lo,hi);
}
if(process.argv.includes("--map"))map(!process.argv.includes("--high"))
  .then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1);});
