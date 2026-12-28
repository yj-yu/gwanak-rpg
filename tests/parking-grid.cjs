// node tests/parking-grid.cjs
// Broad phase only. A prop can reach over a cell edge or a very thin apron.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const code=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const start=code.indexOf("const pavedLots=[];"),end=code.indexOf("function drawParking(",start);
assert(start>0&&end>start);
const {pavedLots,API}=Function("API",code.slice(start,end)+"return {pavedLots,API};")({});
let reads=0;
const boxes=[];
function add(x0,z0,x1,z1){
  boxes.push([x0,z0,x1,z1]);
  const pts=[{x:x0,y:z0},{x:x0,y:z1},{x:x1,y:z1},{x:x1,y:z0}];
  pavedLots.push({get x0(){reads++;return x0;},z0,x1,z1,pts});
}
function check(x,z,r){
  const found=boxes.some(([x0,z0,x1,z1])=>r?
    Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1))<=r:
    x>=x0&&x<x1&&z>=z0&&z<z1);
  assert.equal(API.isParkingApron(x,z,r),found,[x,z,r].join(","));
}
check(0,0);
add(130,129,137,129.2);
check(128,127,4);
check(-128,-128,1);
// New parking surfaces can be registered after a first query.
add(-132,-130,-129,-129);
check(-128,-128,2);
add(-170,0,0,.125);
check(8,0,8);
check(8.5,0,8.5);
check(12,1,8);
check(0,.05);
for(let j=-7;j<=6;j++){
  add(92*j+3,157*j-17,92*j+81,157*j+32);
  check(92*j+63,157*j,0);
}
for(const r of [0,.1,1,7.6,8,8.1,75,205]){
  for(let z=-1200;z<=1200;z+=16)for(let x=-800;x<=800;x+=16)check(x,z,r);
}
reads=0;
for(let n=0;n<1000;n++)check(-1200+n*.1,-1070,1.4);
assert(reads<1000,"repeated full scan of distant lots: "+reads);
console.log("PASS apron footprint, negative coordinates, additions, tangency, fallback and distant queries");
