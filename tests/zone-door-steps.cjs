// node tests/zone-door-steps.cjs
// The entrance of Humanities 8 meets a flight of steps at a mapped node.
// Door props can use ordinary paths. Test the actual grid and candidate order.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),campus=require("../campus.json");
const src=fs.readFileSync(require.resolve("../zone-assets.js"),"utf8");
const clip=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length));
const grid=Function("D","R",`
  const window={},G={buildingAt:()=>false},RX0=248,RZ0=208,RW=36,RH=36;
  ${clip("let RAS=","const NOAREA=")}
  ${clip("function ok(","/* ───────── 도형")}
  ${clip("function take(","/* 건물 앞 물건")}
  return {ok,take,rget};
`);
const stair=campus.r.find(r=>r.t==="steps"&&r.p.some(([x,z])=>x===263.3&&z===225.5));
const [x,z]=stair.p.find(([x,z])=>x===263.3&&z===225.5);
const b=campus.b.find(b=>b.d==="8"),dx=x-b.c[0],dz=z-b.c[1],l=Math.hypot(dx,dz);
const spot=t=>({x:x+dx/l*.9+dz/l*t,z:z+dz/l*.9-dx/l*t});
const door={allowPath:true,allowWalk:true,door:true};
const no=()=>false;
for(const R of [null,{isRoad:no,isSidewalk:no,isCrosswalk:no,isParkingApron:no,nearAsphalt:no}]){
  const {ok,take}=grid(campus,R),step=spot(1.8);
  assert(!ok(step.x,step.z,.3,door),"umbrella stand on the treads by building 8");
  const alternate={x:x+8,z:z-9};
  const line={t:"footway",p:[[x+5,z-9],[x+11,z-9]]};
  const pool=grid({r:[stair,line]},R);
  assert(!pool.ok(alternate.x,alternate.z,.3,{}));
  assert.equal(pool.take([step,alternate],.3,door),alternate);
  assert(!step.used);
  assert.equal(take([step],.3,door),null);
  const below=grid({r:[{...stair,tu:1}]},R);
  assert(below.ok(step.x,step.z,.3,door));
  assert(!below.ok(step.x,step.z,.3,{}));
}
console.log("PASS stair outside building 8, ordinary footway, underground path and next door site");
