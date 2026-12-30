// node tests/yard-cafe.cjs
// Replay the two campus decks and vary the seeded chair offsets.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
function section(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i);
  return src.slice(i,j);
}
const setup=new Function("put",`
  const {sin,cos,PI,min,max,floor}=Math,TOP=[0],SHADE=[0],LOG=null;
  ${section("const hash=","const low=")}
  ${section("function planter(","/* 탈것")}
  const SET={${section("  table(x,z,a,o=","  picnic(")}};
  ${section("const ZONE=","function* swapZone(")}
  return {cafe:ZONE.cafe[1],table:SET.table,hash};
`);
const {abs,sin,cos,hypot,max,PI}=Math;
const parts=[],get=id=>parts.filter(p=>p.id===id);
const {cafe,table,hash}=setup((id,x,y,z,o)=>parts.push({id,x,y,z,...o}));
// Half extents from yard-green.kit. The chair bounds are asymmetric in z.
function extent(p,a){
  const c=abs(cos(p.yaw-a)),s=abs(sin(p.yaw-a));
  return .278*c+.29*s;
}
function check(x,z,a){
  parts.length=0;
  cafe(x,z,a,0,21);
  const chairs=get("chair-out"),boxes=get("planter-mobile"),tables=get("table-round");
  assert.deepEqual([tables.length,chairs.length,get("parasol").length,boxes.length,get("plant-ball").length,get("sign-aboard").length],[3,8,2,3,8,1]);
  for(const p of chairs){
    assert.equal(p.y,21.1);
    const u=(q,t)=>(p.x-q.x)*cos(t)-(p.z-q.z)*sin(t);
    for(const q of boxes){
      const t=q.yaw;
      assert(abs(u(q,t))>q.size[0]/2+extent(p,t)||abs(u(q,t+PI/2))>.215+extent(p,t+PI/2),"chair in planter");
    }
    // zone-assets.js creates a 6.2 x 4.2 m terrace. Keep all four feet inside.
    assert(abs(u({x,z},a))+extent(p,a)<3.1&&abs(u({x,z},a+PI/2))+extent(p,a+PI/2)<2.1,"chair off terrace");
    for(const q of chairs)if(q!==p)assert(hypot(q.x-p.x,q.z-p.z)>.804,"chairs overlap");
    for(const q of tables){
      const t=Math.atan2(q.z-p.z,p.x-q.x);
      assert(hypot(q.x-p.x,q.z-p.z)>.375+extent(p,t),"chair hits table");
    }
  }
}
check(26.167976,-160.60411,-1.8248962);
check(289.057478,-252.728096,1.0498865);
for(let i=0;i<256;i++)check(i*.91,-i*1.07,i*PI/32);
// Tables away from the cafe keep the original four-chair spread.
parts.length=0;
table(3,5,.4,{y:2,shade:0});
assert.equal(get("chair-out").length,4);
get("chair-out").forEach(({x,z},i)=>assert(abs(hypot(x-3,z-5)-.74-hash(3+i,5-i,2)*.24)<1e-12));
console.log("PASS 258 cafe layouts, planter and deck clearance, standalone tables");
