// node tests/rail-917.cjs
// The generated sidewalk curves across both lanes of 917's paved entrance.
// Exercise registration and near placement, including the far side of the road.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../kit-rail.js"),"utf8");
const window={};
Function("window","location","PondTerrain",fs.readFileSync(require.resolve("../parking-917.js"),"utf8"))(
  window,{search:""},{refine:()=>({heightAt:()=>42})});
const garage=window.Parking917;
function cut(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);
  return src.slice(i,j);
}
const build=Function("window","R","group",`
 const ST={},cnt=()=>{},hard=()=>false,onWalk=()=>false;
 let B=null;
 ${cut("const gy=","/*")}
 ${cut("function lay(","// 밀기")}
 ${cut("const side=","const shift=")}
 ${cut("function along(","const turn=")}
 ${cut("const NC=32","/* ───────── 9)")}
 for(const _ of kerbs()){}
 for(const cell of cells.values())for(const job of cell.jobs)job(group);
`);
function place(offset,env){
  const D=[];
  for(let k=0;k<9;k++)D.push(591.8253+offset+1.3825*k/8,-429.5408+19.8252*k/8,-.9976,.0696,.15,3.2);
  const result=[];
  build(env,{kerbs:()=>[[0,Float32Array.from(D)]],vehH:(x,z)=>env.Parking917?.surface(x,z)??42,roadAt:()=>({major:true})},
    {put(id,x,y,z,o){result.push({id,x,y,z,o});}});
  return result;
}
const plain=place(0,{});
assert(plain.length>50);
assert.deepEqual(place(0,window),plain,"garage without terrain");
garage.mount({},null,()=>42);
const open=place(0,window);
assert.deepEqual(place(14,window),place(14,{}),"other side of the road");
const nearLane=p=>Math.abs(p.z-garage.centre)<garage.halfWidth(p.x);
assert(plain.filter(nearLane).length>=20,"missing fixture");
assert.deepEqual(open.filter(nearLane).map(p=>p.id),[],"raised pieces across the driveway");
for(const side of [-1,1]){
  const outside=p=>side*(p.z-garage.centre)>7.5;
  assert(plain.some(outside));
  assert.deepEqual(open.filter(outside),plain.filter(outside));
}
console.log("PASS 917 front ramp, adjacent sidewalk and inactive garage");
