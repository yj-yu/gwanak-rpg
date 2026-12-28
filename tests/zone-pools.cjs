// Run with node tests/zone-pools.cjs. Same samples and seed on both sides of a path.
"use strict";
const assert=require("node:assert/strict"),src=require("node:fs").readFileSync(require.resolve("../zone-assets.js"),"utf8");
const line=tag=>src.split("\n").find(l=>l.startsWith(tag));
const pool=src.slice(src.indexOf("function shuffle("),src.indexOf("function take("));
const build=Function("D","G","R","rget","disc","Math",`
  ${line("const PATHW=")}
  ${line("function pip(")}
  ${line("function mkR(")}
  ${pool}
  return {pools,inZone,mkR};
`);
const b={door:0,c:[0,0],p:[[-7,-6],[7,-6],[7,6],[-7,6]]};
const z={bs:[b],R:19,c:b.c},D={r:[
  {t:"path",p:[[-24,0],[-14,0],[-14,.1],[14,.1],[39,12]]},
  {t:"footway",p:[[0,-25],[0,25]]},
  {t:"steps",p:[[0,-25],[0,25]]}
]};
function sample(mask,roads=true){
  const G={NODES:[[0,7]],buildingAt:(x,y)=>Math.abs(x)<7&&Math.abs(y)<6};
  const R=roads?{isRoad:x=>x<-11,isCrosswalk:(x,y)=>y>13,isSidewalk:x=>x>12}:null;
  let bits=mask,angles=0;
  const math=Object.create(Math);math.atan2=(x,y)=>{angles++;return Math.atan2(x,y);};
  const {pools,inZone,mkR}=build(D,G,R,()=>bits,(x,y,r,k)=>{bits|=k;},math);
  assert(inZone(z,19,0)&&!inZone(z,19+1e-9,0));
  assert(inZone({...z,R:90},80-1e-9,0)&&!inZone({...z,R:90},80,0));
  const rn=mkR("test"),a=pools(z,rn);
  assert.equal(bits,mask|32);
  for(const f of ["wall","open","path"])for(const s of a[f]){
    assert(!G.buildingAt(s.x,s.z));
    if(roads)assert(!(R.isRoad(s.x)||R.isCrosswalk(s.x,s.z)||R.isSidewalk(s.x)));
  }
  return {a,angles,next:rn()};
}
const normal=sample(0),plain=sample(0,false);
const summary=r=>[r.a.wall.length,r.a.path.length,r.a.open.length,r.a.door.length,
  Math.round(1e8*r.next),...["wall","path","open","door"].map(k=>r.a[k].reduce((s,p,i)=>s+(i+1)*Math.round(1e5*(p.x+3*p.z+p.yaw)),0))];
// Keep the shuffled order, offsets and next draw of the shipped sampler.
assert.deepEqual(summary(normal),[40,30,28,4,43732860,-146541158,-1121288400,-145137029,23540000]);
assert.deepEqual(summary(plain),[56,54,47,4,18106068,240021977,-598625682,-220395380,22740000]);
for(const mask of [1,2,16]){
  const r=sample(mask);
  assert.deepEqual(summary(r).slice(0,5),[0,0,0,4,89639182]);
  assert.equal(r.angles,1,"only the door needs an angle when every other candidate is blocked");
}
assert.deepEqual(normal,sample(32));

// At a doorway the centre can be marked as a walkable cell even though
// the umbrella holder overlaps the wider paved edge of a service road.
{
  const code=src.slice(src.indexOf("function ok("),src.indexOf("const claim="));
  const line=src.slice(src.indexOf("function take("),src.indexOf("/*",src.indexOf("function take(")));
  const used=[],seen=[],R={
    isRoad:()=>false,isSidewalk:()=>true,isCrosswalk:x=>x===4,isParkingApron:x=>x===5,
    nearAsphalt:x=>{seen.push(x);return x===2;}
  };
  const take=Function("R","claim",`
    const window={},G={buildingAt:()=>null},rget=()=>0;
    ${code}
    ${line}
    return take;`)(R,x=>used.push(x));
  const spots=[1,2,4,5,6].map(x=>({x,z:0}));
  const door={door:true,allowPath:true,allowWalk:true};
  assert.equal(take(spots,.3,door).x,1);
  assert.equal(take(spots,.3,door).x,6,"skip asphalt, crossings and parking");
  assert.deepEqual(used,[1,6]);
  assert(!spots[1].used);
  assert.equal(take(spots,.3,door),null);
  assert.equal(take([{x:8,z:0}],.3,{}),null,"ordinary sites still reject sidewalk");
  assert(!seen.includes(8));
  assert.equal(take([{x:2,z:0}],.3,{allowWalk:true}).x,2,"do not change unrelated pools");
}
console.log("PASS zone sampling, seeded ordering, building and road exclusions");
