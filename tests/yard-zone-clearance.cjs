// node tests/yard-zone-clearance.cjs
// Replay the zone wall and path candidates and the first planter position.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const kit=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const {fix}=require("../kit/yard-spots.json");
const {cos,sin,abs,hypot}=Math;
const clip=(a,b)=>kit.slice(kit.indexOf(a),kit.indexOf(b,kit.indexOf(a)+a.length));
const site=Function("G","window","fix",`
  const {min,max,floor,abs,hypot,sin,cos,PI,atan2}=Math,R=null,ST={moved:0,dropped:0},QS=new URLSearchParams();
  ${clip("const hash=","function kitBusy")}
  ${clip("let FIX=","API.face=")}
  FIX=fix;
  for(const step of index())void step;
  return {seat,WALL};
`)({B:require("../campus.json").b,D:{},buildingAt:()=>false},{},fix);
const gaps=[];
function check(id,x,z,r,a,u,v,extent){
  const [p,q]=site.seat(x,z,r);
  assert(hypot(x-p,z-q)<1.15,id+" moved too far");
  if(a==null){
    const w=site.WALL.near(x,z,6);
    a=Math.atan2(p-w.x,q-w.z);
  }
  gaps.push([id,abs((p-u)*cos(a)-(q-v)*sin(a))-extent]);
}
// Half widths include the full bin row, the lamp's foot and the planter rim.
check("222",205.89273,-261.35363,1,1.060308,206.1165,-262.16254,1.01+.29);
check("14",357.63442,140.27379,.9,-.563316,358.09247,140.73535,.75+.18);
check("28",-85.72157,499.92096,.57,null,-85.23438,499.73672,.45+.31);
assert.deepEqual(gaps.filter(([id,d])=>d<.045).map(([id])=>id),[],"frontage overlaps a sign or lamp");
console.log("PASS 222 bins, 14 bench and 28 planter");
