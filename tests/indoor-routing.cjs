// node tests/indoor-routing.cjs
// Exercise actual indoor tap routing, frame motion and diagnostics without WebGL.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"..","rooms.js"),"utf8");
function part(start,end){
  const a=source.indexOf(start),b=source.indexOf(end,a);
  assert(a>=0&&b>a,start);return source.slice(a,b);
}
const make=new Function("cur","ro",`
  const API={},K={snd(){}},av={...cur.spawn,bob:0},stick={x:0,z:0},keys={};
  let route=[],waitSpot=null,camYaw=0,camPitch=0,hintT=0,dragging=false;
  const $=()=>({classList:{remove(){}}});
  function resume(){}
  ${part("function stopWalk(","function releaseInput(")}
  ${part("const PAD=","function tap(")}
  ${part("API.check=","API.state=")}
  ${part("function setCam(","API.setCam=")}
  function step(dt){
    ${part("  let ix=stick.x","  if(freeCam){camera.position.lerp")}
    return moving;
  }
  return {check:API.check,av,blocked,step,segmentLimit,setCam,stick,go:s=>walkTo(s.x,s.z,s)};
`);
const bounds={x0:-4,x1:4,z0:-4,z1:4};
const spawn={x:-2,z:0};
const action=(id,x,z,r=.4)=>({id,x,z,r,hits:0,fn(s){s.hits++;return false;}});
function finish(room,dt){
  for(let i=0;i<1200&&room.av.tx!=null;i++){
    room.step(dt);
    assert(!room.blocked(room.av.x,room.av.z),"entered a solid");
  }
  assert.equal(room.av.tx,null,"walk must terminate");
}

// No grid allocation, no cell snapping or extra turns on a clear segment.
for(const [x,z] of [[2.17,1.41],[-2,2.2],[1.11,0]]){
  const goal=action("direct",x,z),ro={colliders:[],spots:[goal]};
  const walk=make({bounds,spawn},ro);
  walk.go(goal);
  assert.equal(ro.grid,undefined);finish(walk,1/60);
  assert.equal(walk.av.x,x);assert.equal(walk.av.z,z);assert.equal(goal.hits,1);
}

// A guided walk crosses an open door, stops before firing, and can be
// interrupted by manual input. Keep the camera on its side of the jamb.
for(const dt of [1/60,.05]){
  const walls=[{x0:.8,x1:1,z0:-4,z1:1},{x0:.8,x1:1,z0:3,z1:4}];
  const target=action("rally",2.55,.18),out=action("exit",-2,0);
  const cams=[{id:"ping",walk:"rally"},{id:"out",walk:"exit",yaw:Math.PI}];
  const room=make({bounds,spawn,cams},{colliders:walls,spots:[target,out]});
  assert(Math.abs(room.segmentLimit(3,0,walls,.16)-.528)<1e-8);
  room.av.z=2;
  assert.equal(room.segmentLimit(3,2,walls,.16),Infinity);
  room.av.z=1.09;
  assert(room.segmentLimit(3,1.09,walls,.16)<1);
  room.av.z=0;
  room.setCam("ping");finish(room,dt);
  assert.equal(target.hits,0);
  assert(Math.hypot(room.av.x-target.x,room.av.z-target.z)<.32);
  room.setCam("ping");assert.equal(target.hits,1);
  room.setCam("out");room.step(dt);
  room.stick.x=1;room.step(dt);room.stick.x=0;
  assert.equal(room.av.tx,null);
  room.setCam("out");finish(room,dt);assert.equal(out.hits,0);
  room.setCam("out");assert.equal(out.hits,1);
}

// Free space around a spot across a sealed partition does not imply reachability.
const wall={x0:-.1,x1:.1,z0:-4,z1:4};
const left=action("left",-2,2),right=action("right",2,1),door=action("exit",.55,-1,.3);
const split=make({bounds,spawn},{colliders:[wall],spots:[left,right,door]});
assert.deepEqual(split.check(),{spawnBlocked:false,unreachable:["right","exit"],colliders:1});
split.go(right);finish(split,.05);
assert.equal(right.hits,0);
assert(split.av.x<0);
assert.deepEqual(make({bounds,spawn:{x:0,z:0}},{colliders:[wall],spots:[left]}).check(),
  {spawnBlocked:true,unreachable:["left"],colliders:1});

// Two padded corners overlap between diagonally adjacent samples. Neither
// cardinal side is open. Check each of the four diagonal directions.
for(const sx of [-1,1])for(const sz of [-1,1]){
  const mirror=(x0,x1,z0,z1)=>({x0:sx>0?x0:-x1,x1:sx>0?x1:-x0,z0:sz>0?z0:-z1,z1:sz>0?z1:-z0});
  const colliders=[mirror(.2,.4,-4,-.25),mirror(-4,-.25,.2,.4)];
  const spot=action("corner",2*sx,2*sz);
  const room=make({bounds,spawn:{x:-1.89*sx,z:-1.89*sz}},{colliders,spots:[spot]});
  assert.deepEqual(room.check().unreachable,["corner"]);
  room.go(spot);finish(room,.05);assert.equal(spot.hits,0);
}

// Allow a spot on a counter. Checking from spawn mid-walk must not consume or
// overwrite the compressed turning points, even if the walker has moved.
for(const dt of [1/60,.05]){
  const desk=action("desk",2.5,0);
  const ro={colliders:[{...wall,z1:1.5},{x0:2.2,x1:3.1,z0:-.4,z1:.4}],spots:[desk]};
  const room=make({bounds,spawn},ro);
  room.go(desk);
  const grid=ro.grid;
  for(let i=0;i<12;i++)room.step(dt);
  const before={...room.av};
  assert.deepEqual(room.check().unreachable,[]);
  assert.equal(grid,ro.grid);
  assert.deepEqual(before,room.av);
  finish(room,dt);
  assert.equal(desk.hits,1);
  assert(room.av.x>1.2);
}

// A blocked straight step must cancel rather than walking in place forever.
const ro={colliders:[],spots:[right]};
const interrupted=make({bounds,spawn},ro);
const goal=action("goal",2,0);
interrupted.go(goal);
ro.colliders.push(wall);
finish(interrupted,.05);
assert.equal(goal.hits,0);
console.log("PASS: indoor connectivity, corner clearance, counter access and interruption");
