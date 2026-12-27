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

// Repeated map and zone lookups can reject candidates outside the current best radius.
{
  function body(start,stop){
    const i=source.indexOf(start),j=source.indexOf(stop,i);
    assert(i>0&&j>i);return source.slice(i,j);
  }
  const spots=require("../shared-parking.json").spots.slice();
  const near=new Function("SPOTS","Math",body("function nearest(","function inZone(")+"return nearest;")(spots,math);
  const closest=new Function("PLACED","Math",body("function closest(","function pickPlaced(")+"return closest;")(placed,math);
  let work=0,calls=0;distances=0;
  function check(x,z){
    calls++;
    for(const k of [null,"pm","rack","rental","missing"]){
      let ref=null,best=Infinity;
      for(const s of spots)if(!k||s.k===k){
        const d=Math.hypot(s.x-x,s.z-z);work++;
        if(d<best){ref={spot:s,dist:d};best=d;}
      }
      assert.deepEqual(near(x,z,k),ref);
    }
    let ref=null,best=1e9;
    for(const s of placed){
      const d=Math.hypot(s.x-x,s.z-z);work++;
      if(d<best){best=d;ref={kind:s.kind,name:s.name,id:s.id,dist:d,x:s.x,z:s.z};}
    }
    assert.deepEqual(closest(x,z),ref);
  }
  placed.length=0;
  for(const s of spots)for(const j of [-1,0,1])placed.push({x:s.x+j*.8,z:s.z,kind:s.k,id:s.id,name:"row"+j});
  for(const s of spots){
    for(const offset of [-260,-24,-12,0,5,12,24,260])check(s.x+offset,s.z);
    check(s.x,s.z+12);check(s.x,s.z-12);
  }
  const pair=[{id:"L",x:-3,z:4,k:"pm"},{id:"R",x:5,z:0,k:"pm"}];
  spots.splice(0,spots.length,...pair);placed.splice(0,placed.length,...pair);
  check(0,0);check(1e-14,0);check(1e9+6,0);
  spots.length=placed.length=0;check(0,0);
  console.log("nearest and closest",calls,work,distances);
  assert(distances<work*.45);
}

// Starting near a station, distant markers and local fallback draws use strict
// radii. Loading a model must not reorder ties or change the public spot data.
{
  const spots=require("../shared-parking.json").spots.map(s=>Object.freeze({...s}));
  const i=source.indexOf("function rackDistance("),j=source.indexOf("function refresh(",i);
  assert(i>=0&&j>i);
  const {visible,any}=new Function("SPOTS","Math","SHOW",source.slice(i,j)+
    "return {visible:P=>orderRacks(P).map(i=>SPOTS[i]),any:rackNearby};")(spots,math,165);
  let exact=0,samples=0;
  distances=0;
  function sample(x,z){
    samples++;
    const P={x,z},d=s=>{exact++;return Math.hypot(s.x-x,s.z-z);};
    const rank=spots.filter(s=>d(s)<165).sort((a,b)=>d(a)-d(b));
    assert.deepEqual(visible(P),rank);
    for(const radius of [24,260])assert.equal(any(P,radius),spots.some(s=>d(s)<radius));
  }
  for(const s of spots){
    for(const r of [-260,-165,-24,0,24,165,260])sample(s.x+r,s.z);
    sample(s.x,s.z+165);sample(s.x,s.z-165);
  }
  spots.splice(0,spots.length,{x:-3,z:4},{x:3,z:4},{x:0,z:-5});
  sample(0,0);sample(1e-14,0);sample(1e6,2e6);
  spots.length=0;sample(0,0);
  console.log("fallback and paint",samples,exact,distances);
  assert(distances<exact/5);
}
