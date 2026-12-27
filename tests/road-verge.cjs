// node tests/road-verge.cjs
// A one metre mask can miss the edge of a sloping or diagonal strip.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=name=>fs.readFileSync(require.resolve("../"+name+".js"),"utf8");
const nature=source("kit-nature");
const small=Function("R","zone",`
const Q={small:25},FK=1,season=2,GREENS=[[],[],[]],G={buildingAt:()=>false};
const wall=()=>2,vn=()=>0,pick=()=>0,tint=()=>0,slope=()=>0,
gy=()=>2,lift=()=>0,rockFor=()=>["rock",1];
${nature.slice(nature.indexOf("function small("),nature.indexOf("function* feet("))}
return small`);
function scatter(zt,roll,road){
  const ids=[],run=small({nearAsphalt:road},()=>zt);
  run({put:(_,id)=>ids.push(id)},12.8,21.3,()=>roll,true);
  return ids;
}
for(const [terrain,dice,id] of [[2,.12,"turf-a"],[1,.51,"rock"]]){
  assert.deepEqual(scatter(terrain,dice,()=>false),[id]);
  assert.deepEqual(scatter(terrain,dice,()=>true),[],id+" overlaps the road");
  assert.deepEqual(scatter(terrain,dice),[id]);
}
const unused=()=>assert.fail("no lookup before choosing an object");
assert.deepEqual(scatter(0,.1,unused),[]);
assert.deepEqual(scatter(2,.7,unused),[]);
const roads=source("roads"),start=roads.indexOf("API.nearAsphalt=");
assert(start>0);
let reads=0;
const near=Function("ras","nearestSample",`
const API={};
${roads.slice(start,roads.indexOf("\n};",start)+3)}
return API.nearAsphalt`)((x,z)=>Math.floor(x)===12&&Math.floor(z)===21?1:4,(x,z)=>{
  reads++;
  if(x<12)return null;
  return {d:x-10,a:{h:3}};
});
assert.equal(near(10.8,21.2),false,"sidewalk only");
assert.equal(reads,0);
assert.equal(near(13.51,22.2),true,"diagonal neighbour");
assert.equal(near(13.9,22.5),false,"open verge");
assert.equal(near(11.8,21.3),false,"missing road");
assert.equal(reads,3);
console.log("PASS road edges, nearby grass, stones and raster early out");
