// node tests/bike-reach.cjs
// Match the original distance and facing rules. Count exact distance calls.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const source=fs.readFileSync(require.resolve("../bike-rack.js"),"utf8");
const a=source.indexOf("function pickPlaced("),b=source.indexOf("function offer(",a);
assert(a>0&&b>a);
const placed=[],math=Object.create(Math);
let distances=0;
math.hypot=(x,z)=>{distances++;return Math.hypot(x,z);};
const pick=new Function("PLACED","Math","REACH","FACE",source.slice(a,b)+"return pickPlaced;")(placed,math,5,1.6);
function baseline(x,z,yaw){
  let best=null,cost=1e9;
  for(const item of placed){
    const dx=item.x-x,dz=item.z-z,d=Math.hypot(dx,dz);
    if(d>5)continue;
    let score=d;
    if(yaw!=null&&d>.3)score-=((dx*Math.sin(yaw)+dz*Math.cos(yaw))/d)*1.6;
    if(score<cost){cost=score;best=item;}
  }
  return best;
}
function compare(x,z,yaw){
  assert.equal(pick(x,z,yaw),baseline(x,z,yaw));
}
for(const [x,z] of [[3,4],[5,0],[-5,0],[0,5],[0,-5],[3.00000001,4],[-.3,0],[.3,0]]){
  placed.length=0;placed.push({x,z},{x:-x,z:-z});
  for(const yaw of [null,0,Math.PI,Math.PI/2,-Math.PI/2])compare(0,0,yaw);
}
placed.length=0;
for(const p of require("../shared-parking.json").spots){
  for(const i of [-1,0,1])placed.push({x:p.x+i*.8,z:p.z});
}
distances=0;
for(const p of placed)for(const yaw of [0,1.1,-2.8,null]){
  compare(p.x,p.z,yaw);compare(p.x+3,p.z+4,yaw);compare(p.x+6,p.z-.2,yaw);
}
const all=placed.length**2*12;
assert(distances<all/10,"rental UI still checks the exact distance to every parked vehicle");
console.log("PASS facing, ties, reach and outside",distances,"/",all);
