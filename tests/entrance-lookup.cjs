// node tests/entrance-lookup.cjs
// Probe the boundaries between groups, with late, absent and overlapping floors.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const i=src.indexOf("function entranceFloor("),j=src.indexOf("API.lift=",i);
assert(i>0&&j>i);
const w={},surface=()=>42;
const stair={plan:true,contains:(x,z)=>x===121&&z===528,distance:()=>2,floor:t=>100+t};
const floor=Function("window","animalStair","roadSurface",`
  const ras=()=>1,vetApronHeight=null,garage917=null,researchGarage=null;
  ${src.slice(i,j)}
  return entranceFloor;
`)(w,stair,surface);
for(const [x,z,area,method] of [
  [810,-349.01,"ZoneSouth","cowayFloor"],[760,-337.99,"ZoneSouth","vaccineFloor"],
  [230,-160,"ZoneArts","musicPath"],[606,-96,"ZoneSouth","stair906"],
  [405,121.99,"ZoneArts","junctionFloor"],[138,126.01,"ZoneHumSoc","jahaSteps"],
  [320,308.99,"ZoneArts","educationPlazaFloor"],[370,358.01,"Pungsan","surf"],
  [236,694.99,"ZoneNatsci","steps141"],[242,708.01,"ZoneNatsci","southSteps141"],
  [85,1266,"EngTowers","surf301"],[146,1498,"EngTowers","surf301"]
]){
  assert.equal(floor(x,z),undefined);
  w[area]={ready:true,[method]:(a,b)=>{assert.equal(a,x);assert.equal(b,z);return 0;}};
  assert.equal(floor(x,z),0,method);
  delete w[area];
}
assert.equal(floor(121,528),102);
w.B75={walkingSurface:()=>75};
w.CampusWalkways={groundDeckHeight:(x,z,base)=>base()-.1};
assert.equal(floor(-190,604),41.9);
w.CampusWalkways.groundDeckHeight=()=>null;
assert.equal(floor(-190,604),75);
w.CampusWalkways.groundDeckHeight=()=>33;
assert.equal(floor(810,-349),33);
assert.equal(floor(55,-2),33);
console.log("ok entrance bounds, exact edges, late loading and overlapping deck");
