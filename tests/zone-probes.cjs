// node tests/zone-probes.cjs
// Clearing a centre must not skip the road check there or change any rim positions.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../zone-assets.js"),"utf8");
const body=src.slice(src.indexOf("function ok("),src.indexOf("const claim="));
const hits=[],roads=[],heights=[],grid=[];
let bits=0,block=false,slope=0,trig=0,wall=0;
const m=Object.create(Math);
for(const k of ["sin","cos"])m[k]=v=>{trig++;return Math[k](v);};
const ok=Function("G","R","Math","rget","gH","window",body+";return ok;")(
  {buildingAt:(x,z)=>{hits.push([x,z]);return wall&&x===wall;}},
  {isRoad:(x,z)=>{roads.push([x,z]);return block&&x===3&&z===4;},isCrosswalk:()=>false,isSidewalk:()=>false},
  m,(x,z)=>{grid.push([x,z]);return bits;},(x,z)=>{heights.push([x,z]);return slope*x;},{});
for(const r of [.3,.5,.51,.8,2,7.6]){
  hits.length=roads.length=heights.length=grid.length=0;
  assert(ok(3,4,r,{bpad:.1}));
  const edge=Array.from({length:10},(_,i)=>{
    const a=i/10*6.2832;
    return [3+Math.cos(a)*(r+.1),4+Math.sin(a)*(r+.1)];
  });
  assert.deepEqual(hits.slice(-10),edge);
  const mid=a=>a.filter(([x,z])=>x===3&&z===4).length;
  assert.equal(mid(roads),1);
  assert.equal(mid(grid),1,"read centre mask once");
  assert.equal(mid(hits),1,"test centre building once");
  assert.equal(heights.length,r>.5?7:0);
  block=true;assert(!ok(3,4,r));block=false;
  wall=3+r+.5;assert(!ok(3,4,r,{bpad:.5}));wall=0;
}
for(const mask of [2,4,8,16,255]){
  bits=mask;assert(!ok(3,4,.3,{door:true,allowPath:true,allowWalk:true}));
}
bits=33;assert(ok(3,4,.3,{door:true,allowPath:true}));assert(!ok(3,4,.3));
bits=0;slope=.31;assert(ok(3,4,1));slope=.33;assert(!ok(3,4,1));
assert(trig<=20,"reuse the ten fixed directions");
console.log("PASS zone centres, road guard, exact rim positions and slope");
