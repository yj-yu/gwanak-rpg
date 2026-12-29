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
const roadMask=require("./road-mask.cjs")(32,32);
const mask=roadMask.inspect().fill(4);
mask[21*32+12]=1;
const near=Function("RAS","nearestSample",`
const API={},RW_=32,RH_=32,X0=0,Z0=0;
const ras=(x,z)=>x>=0&&x<32&&z>=0&&z<32?RAS.cell(Math.floor(x),Math.floor(z)):0;
${roads.match(/const pavedHalf=[^;]+;/)[0]}
${roads.slice(start,roads.indexOf("\n};",start)+3)}
return API.nearAsphalt`)(roadMask,(x,z)=>{
  reads++;
  if(x<12)return null;
  return {d:x-10,a:{h:3}};
});
assert.equal(near(9.8,21.2),false,"sidewalk only");
assert.equal(near(-.1,21.2),false);
mask[20*32+31]=1;
assert.equal(near(.2,21.2),false,"no wrap across lines");
assert.equal(reads,0);
assert.equal(near(13.51,22.2),true,"diagonal neighbour");
assert.equal(near(13.9,22.5),false,"open verge");
assert.equal(near(11.8,21.3),false,"missing road");
assert.equal(reads,3);
assert.equal(near(13.86,21.2),false,"thin verge with room for leaves");
for(const i of [20*32+12,20*32+13,21*32+14])mask[i]=1;
assert.equal(near(13.86,21.2),true,"drawn asphalt shoulder and leaf cluster");
assert.equal(near(12.8,23.1),true,"one clipped cell on the road edge");
console.log("PASS road edges, nearby grass, stones and raster early out");
