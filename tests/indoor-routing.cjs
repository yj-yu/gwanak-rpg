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
  const API={},K={snd(){}},av={yaw:0,...cur.spawn,bob:0},stick={x:0,z:0},keys={};
  let freeCam=null,route=[],waitSpot=null,camYaw=cur.spawn.cam??0,camPitch=cur.spawn.pitch??0,hintT=0,dragging=false;
  av.bodyYaw=av.yaw;
  const $=()=>({classList:{remove(){}}});
  function resume(){}
  ${part("function stopWalk(","function releaseInput(")}
  ${part("const PAD=","function tap(")}
  ${part("API.check=","API.state=")}
  ${part("function setCam(","API.setCam=")}
  ${part("function walkStep(","function tick(now)")}
  function step(elapsed){
    ${part("  const walkTime=","  if(freeCam?.draw){")}
    return moving;
  }
  return {get yaw(){return camYaw;},get pitch(){return camPitch;},pickProp,check:API.check,av,blocked,step,segmentLimit,setCam,stick,go:s=>walkTo(s.x,s.z,s)};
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

// Equal distance under keyboard/analog input and automatic navigation.
for(const fps of [8,10,15,20,30,60]){
  for(const mode of ["stick","analog","guide"]){
    const goal=action("goal",3,0);
    const sim=make({bounds,spawn,cams:[{id:"route",walk:"goal"}]},{colliders:[],spots:[goal]});
    if(mode==="guide")sim.setCam("route");
    else sim.stick.x=mode==="analog"?.5:1;
    for(let i=0;i<fps;i++)sim.step(1/fps);
    assert(Math.abs(sim.av.x-spawn.x-(mode==="analog"?1.3:2.6))<1e-6,mode+" "+fps);
  }
}
{
  const sim=make({bounds,spawn},{colliders:[],spots:[]});
  sim.stick.x=1;sim.step(4);
  assert(Math.abs(sim.av.x-spawn.x-.325)<1e-6,"bound movement after a stall");
}
// Prop hits do not require a floor behind the target. A nearer floor or
// partition must still prevent walking to an item hidden behind it.
{
  const {Ray,Vector3,Box3}=require("../three.min.js");
  const line=new Ray(new Vector3(0,1.5,3),new Vector3(0,0,-1));
  const item=z=>({hitBox:new Box3(new Vector3(-1,0,z-.1),new Vector3(1,2,z+.1))});
  const near=item(0),far=item(-2),walls=[];
  const room=make({bounds,spawn},{spots:[far,{},near],walls});
  assert.equal(room.pickProp(line,Infinity),near);
  assert.equal(room.pickProp(line,1),null);
  walls.push({x0:-2,x1:2,z0:1,z1:1.5});
  assert.equal(room.pickProp(line,Infinity),null);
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
for(const dt of [1/60,.05,.125]){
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

// When moving along a short console, the user should not have to look
// sideways and back. Turning around on arrival is still rate-limited.
for(const dt of [1/60,.05,.125]){
  const next=action("next",.9,0),door=action("door",.9,.45);
  const cams=[{id:"next",walk:"next"},{id:"door",walk:"door",yaw:Math.PI}];
  const sim=make({bounds,spawn,cams},{colliders:[],spots:[next,door]});
  sim.setCam("next");
  for(let i=0;i<120&&sim.av.tx!=null;i++){sim.step(dt);assert.equal(sim.yaw,0);}
  sim.setCam("door");finish(sim,dt);
  assert(sim.av.aim&&door.hits===0);
  sim.stick.x=1;sim.step(dt);sim.stick.x=0;
  const heading=sim.yaw;
  for(let i=0;i<100;i++)sim.step(dt);
  assert.equal(sim.yaw,heading);assert(!sim.av.aim);
  assert.equal(door.hits,0);
}

// Pushing diagonally into a wall must turn the actor along the wall.
{
  const sim=make({bounds,spawn:{x:-.25,z:0}},{colliders:[{x0:0,x1:1,z0:-4,z1:4}],spots:[]});
  sim.stick.x=sim.stick.z=1;
  for(let i=0;i<20;i++)sim.step(.05);
  assert.equal(sim.av.x,-.25);
  assert(sim.av.z<-1&&Math.cos(sim.av.bodyYaw)<-.999);
  assert(Math.abs(sim.av.bob+sim.av.z*3.86)<1e-6);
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
for(const dt of [1/60,.05,.125]){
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

// Test every guided leg in the interiors below, including the two
// arrivals and trips between side rooms that have to go through two doors.
{
  const window={THREE:require("../three.min.js"),KwanjeongVista(){}};
  const Rooms=window.Rooms={defs:{},register(id,d){this.defs[id]=d;}};
  const kit=window.PlayKit={L:(_,en,...args)=>en.replace(/\{[s#]\}/g,()=>args.shift()),hour:()=>12,rain:()=>false,season:()=>"autumn"};
  window.RoomLook=require("./room-tools.cjs")(window);
  for(const file of ["room-arts.js","room-lecture.js","room-atrium.js","room-bloom.js","room-culture.js","room-commons.js","room-haedong.js","room-music.js","room-law.js","room-slab.js","room-observatory.js","room-lookout.js","room-studio.js","room-pool.js","room-design.js","room-agorium.js","room-broadcast.js","room-tank.js","room-pharmacy.js","room-physics.js","room-pottery.js","room-studygarden.js","building-geometry.js","room-roofwalk.js","room-cafeteria.js","room-library.js","room-heritage.js","room-mediahall.js","room-admin.js","room-moa.js","room-kyujanggak.js","room-museum.js","room-vmth.js","room-pungsan.js"]){
    new Function("window","Rooms","PlayKit",fs.readFileSync(path.join(__dirname,"..",file),"utf8"))(
      window,Rooms,kit);
  }
  for(const id of ["919","918","923"]){
    Rooms.register("gw-commons-"+id,window.CommonsRoom.create(id,"Residence","commons"));
  }
  const examples=[];
  for(const [id,kind] of [["2","lecture"],["302","lecture"],["201","lecture"],["23","lecture"],
      ["138","science"],["50","gallery"],["111","social"],["331","general"]]){
    const def=(kind==="lecture"?window.LectureRoom:window.AtriumRoom).create(id,"Campus",kind);
    const key="gw-"+kind+"-"+id;Rooms.register(key,def);examples.push(key);
  }
  window.THREE.TextureLoader.prototype.load=()=>{};
  const g=new Proxy({getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
  const build=new Function("window","document",`
    const LOW=()=>true,ro=null,buildAvatar=()=>({grp:new window.THREE.Group()});
    ${part("function batchStatic(","function prepareActor(")}
    return build;
  `)(window,{createElement:()=>({getContext:()=>g})});
  // The score is shared by the lift, including rests. Ensure a playing pin
  // stays inside its 0.4 by 0.38 cell even with shared unit cylinders.
  {
    const data={};
    function floor(id){
      const def=Rooms.defs[id];
      const room=build({...def,build(c){return def.build({...c,visitData:data});}});
      const use=key=>room.spots.find(s=>s.id===key).fn();
      return {room,use};
    }
    const downstairs=floor("gw-dain");
    assert.match(downstairs.use("show"),/C E G D A G E C/);
    assert.equal(downstairs.use("lights"),"Sunset");
    data.notes[1]=-1;
    const {room,use}=floor("gw-agorium");
    assert.match(use("play"),/C – G D A G E C/);
    for(const fn of room.anims)fn(.1,.1);
    const pins=room.scene.children.filter(m=>m.userData.live&&m.isMesh);
    assert.equal(pins.filter(m=>m.visible).length,7);
    assert(pins.every(m=>m.scale.x<.19));
    const again=floor("gw-dain");
    assert.equal(again.use("lights"),"Forest");
    assert.match(again.use("show"),/C – G D A G E C/);
    data.notes.fill(-1);
    assert.match(again.use("show"),/Set a pin/);
    Rooms.defs["gw-dain"].onClose();
  }
  // Museum stamps survive rebuilding a floor but never cross visits.
  // Try every starting floor and order, including an incorrect first try.
  const museum=["gw-pharmacy","gw-exchange","gw-balance"];
  function enterGallery(i,data){
    const def=Rooms.defs[museum[i]];
    const r=build({...def,build(c){return def.build({...c,visitData:data});}});
    return key=>r.spots.find(s=>s.id===key).fn();
  }
  for(const first of [0,1,2])for(const second of [0,1,2]){
    if(first===second)continue;
    const data={},order=[first,second,3-first-second];
    for(const [j,f] of order.entries()){
      const use=enterGallery(f,data);
      assert(use("card").includes(j+"/3"));
      if(f===0){assert.match(use("b"),/centennial/);use("a");use("b");use("b");}
      if(f===1){assert.match(use("b"),/star/);use("a");use("a");use("b");}
      if(f===2){
        for(let k=0;k<3;k++)use("b");
        assert.match(use("a"),/heavier/);
        use("b");use("b");assert.match(use("b"),/Balanced/);
      }
      assert(enterGallery(f,data)("card").includes((j+1)+"/3"));
    }
    assert.equal(data.seals,7);assert(enterGallery(first,{})("card").includes("0/3"));
  }
  // Drive the real activity at several frame rates without waiting on WebGL.
  // A late cancellation cannot replace a completed swim or its replay.
  function swimAt(rate){
    const def=Rooms.defs["gw-pool"];
    const cam=new window.THREE.PerspectiveCamera();
    let action,step;
    Rooms.note=()=>{};
    const room=build({...def,build(c){
      c.follow=(a,t,stop)=>{action=a;step=t;return stop;};
      return def.build(c);
    }});
    const lane=room.spots.find(s=>s.id==="lane");
    const swim=taps=>{
      lane.fn();
      for(let i=0;i<rate*21;i++){
        if(taps&&i%(rate/2)===0)action.fn(action);
        step(1/rate,cam);
        if(action.n==="Back to deck")break;
      }
      assert.equal(action.n,"Back to deck");
      action.fn(action);
      return room.visitData.last;
    };
    const fast=swim(true),slow=swim(false);
    assert(fast.time<fast.goal&&slow.time>slow.goal);
    assert.equal(room.visitData.best,fast.time);
    assert(Math.abs(slow.half-12.5/1.28)<1e-6);
    assert.equal(slow.samples.at(-1),25);
    assert(slow.samples.length<205&&slow.samples.every((x,i,a)=>!i||x>a[i-1]));
    lane.fn();step(.05,cam);
    assert.equal(room.visitData.last,slow);
    return fast.time;
  }
  const results=[10,30,60,120].map(swimAt);
  // The carriage accelerates for one second. At 5 m/s a brake at 4.5 s
  // should stop at 25 m, even when the last frame crosses the stop time.
  for(const rate of [10,30,60,120]){
    const def=Rooms.defs["gw-tank"],cam=new window.THREE.PerspectiveCamera();
    let action,step,cancel;
    const room=build({...def,build(c){
      c.follow=(a,t,stop)=>{action=a;step=t;cancel=stop;return stop;};
      return def.build(c);
    }});
    const use=id=>room.spots.find(s=>s.id===id).fn(),d=room.visitData;
    const advance=secs=>{for(let i=0;i<secs*rate;i++)step(1/rate,cam);};
    assert.match(use("replay"),/first/);
    use("speed");use("wave");use("start");advance(4.5);action.fn();advance(3);
    const record=d.last;
    assert.equal(record.v,5);assert(record.rough);
    assert(Math.abs(record.distance-25)<1e-8&&Math.abs(record.time-6.5)<1e-8);
    assert.equal(action.n,"Back to deck");action.fn();
    use("speed");use("wave");use("replay");advance(2);action.fn();
    const z=cam.position.z;advance(1);assert.equal(cam.position.z,z);
    action.fn();advance(5);assert.equal(action.n,"Back to deck");
    assert(Math.abs(cam.position.z-25.9)<1e-8);action.fn();
    use("start");advance(2);action.fn();advance(.3);cancel();
    assert.equal(d.last,record);
    use("start");advance(14);
    assert.equal(d.last.v,3);assert(!d.last.rough);
    assert(Math.abs(d.last.distance-30.8)<1e-8);assert.equal(d.best,record);
    action.fn();use("start");advance(.5);action.fn();advance(1);
    assert(Math.abs(d.last.distance-.825)<1e-8);
  }
  assert(Math.max(...results)-Math.min(...results)<.08);
  {
    const {Raycaster,Vector3}=window.THREE;
    const def=Rooms.defs["gw-maru"],room=build(def),sim=make(def,room);
    assert.deepEqual(sim.check().unreachable,[],"upstairs from Gate 5");
    const upper=Rooms.defs["gw-studygarden"];
    assert.deepEqual(make(upper,room).check().unreachable,[],"down from the lounge");
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    const at=(x,z)=>{
      ray.ray.origin.set(x,10,z);
      const hits=ray.intersectObjects(room.floors,false);
      assert(hits.length,"missing floor "+[x,z]);
      const y=hits[0].point.y;
      assert(Math.abs(y-def.level(x,z))<.00001,"wrong floor "+[x,z,y]);
      return Number(y.toFixed(5));
    };
    assert.equal(at(.32,14.15),0);
    assert.equal(at(-39,.411),4.5);
    const stone=new Set(),wood=new Set();
    for(let i=0;i<409;i++){
      const x=-24-i*.035;
      stone.add(at(x,1.485));wood.add(at(x,-2.11));
      const prev=def.level(x+.035,1.485,true),eye=def.level(x,1.485,true);
      assert(eye>=prev&&eye-prev<=.014001,"camera follows the slope");
    }
    assert.equal(stone.size,28);assert.equal(wood.size,10);
    const use=id=>room.spots.find(s=>s.id===id).fn();
    const views=[];Rooms.setCam=id=>views.push(id);
    assert.match(use("notebook"),/first inspect/i);
    assert.match(use("leaves"),/leaf/);assert.match(use("notebook"),/sketched/);
    assert.deepEqual(views,["journal"]);
    assert.match(use("lamps"),/off/);assert.match(use("lamps"),/on/);
    console.log("PASS: 27 stone steps, nine wooden risers, 4.5 m rise, walkable targets, field journal");
  }
  let legs=0,turns=0;
  // Exercise the actual switcher clock, including late cuts and a repeated
  // cue. Returning to the floor mid-take must not publish a partial score.
  for(const fps of [8,30,60]){
    const def=Rooms.defs["gw-broadcast"],cam=new window.THREE.PerspectiveCamera();
    let action,step,stop;
    Rooms.note=()=>{};
    const room=build({...def,build(c){
      c.follow=(a,t,cancel)=>{action=a;step=t;stop=cancel;return cancel;};
      return def.build(c);
    }});
    const use=id=>room.spots.find(s=>s.id===id).fn(),data=room.visitData;
    const frames=n=>{for(let j=0;j<n;j++)step(1/fps,cam);};
    assert.match(use("report"),/first/);
    assert.match(use("weather"),/Shower/);
    assert.match(use("weather"),/Night/);
    assert.match(use("weather"),/Clear/);
    use("a");frames(1);assert.equal(cam.position.x,-2.65);action.fn();
    use("b");frames(1);assert.equal(cam.position.x,2.65);action.fn();
    use("direct");
    action.fn();frames(4*fps);action.fn();frames(8*fps);action.fn();frames(4*fps);
    assert.deepEqual(data.last,[true,true,true,true]);assert.equal(data.best,4);
    assert.equal(action.n,"Back to floor");action.fn();
    use("direct");frames(10*fps);stop();
    assert.deepEqual(data.last,[true,true,true,true]);assert.equal(data.round,1);
    use("direct");frames(12*fps-1);action.fn();frames(1);action.fn();frames(4*fps);
    assert.deepEqual(data.last,[true,true,false,true]);assert.equal(data.best,4);
    assert.match(use("report"),/3\/4.*4\/4/);
  }
  {
    const {Raycaster,Vector3}=window.THREE;
    const def=Rooms.defs["gw-roofwalk"],room=build(def),q=window.BuildingGeometry.libraryGarden();
    assert.deepEqual(make(def,room).check().unreachable,[],"all seats and both doors on the roof");
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    for(const x of q.stairs)for(let k=-1;k<=q.rises;k++){
      const z=q.lip+(k+.5)*q.run;
      ray.ray.origin.set(x,12,z);
      const hits=ray.intersectObjects(room.floors,false);
      assert(hits.length,"tread "+x+" "+k);
      const h=hits[0].point.y;
      assert(Math.abs(def.level(x,z)-h)<.0001);
      assert(Math.abs(Math.max(0,Math.min(k+1,q.rises))*q.step-h)<.0001);
    }
    assert.equal(room.spots.filter(s=>s.id.startsWith("bench")).length,q.benches.length);
    assert.equal(room.floors.length,3,"one pick mesh for each surface material");
    for(const [x,z] of [[0,23],[30.8,12],[26.25,26.84],[1,35]]){
      ray.ray.origin.set(x,12,z);
      const hits=ray.intersectObjects(room.floors,false);
      assert(hits.length&&hits.every(h=>Math.abs(h.point.y-def.level(x,z))<.0001));
    }
    for(const x of q.stairs){
      // The first-person eye eases onto the initial riser without a jump.
      for(let i=-6;i<q.rises*10+6;i++){
        const z=q.lip+i*q.run/10;
        const rise=def.level(x,z+q.run/10,true)-def.level(x,z,true);
        assert(rise>=-1e-9&&rise<=q.step/10+1e-9);
        assert(Math.abs(def.level(x,z,true)-def.level(x,z))<=q.step/2+.0001);
      }
    }
    const screen=room.scene.getObjectByName("kw-roof-screen");
    assert(screen);
    const {position,normal}=screen.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const n=new Vector3().fromBufferAttribute(normal,i);
      assert(Math.abs(n.length()-1)<.0001,"all canopy and facade faces have a normal");
    }
    room.scene.traverse(part=>{
      if(!part.isMesh)return;
      assert(part.matrixWorld.elements.every(Number.isFinite));
      if(part.instanceMatrix)assert(part.instanceMatrix.array.every(Number.isFinite));
    });
    console.log("PASS: Gate 9, seats, lawn and four flights of six steps");
  }
  for(const id of [...examples,"gw-agorium","gw-dain","gw-broadcast","gw-tank","gw-pharmacy","gw-exchange","gw-balance","gw-physics","gw-pottery","gw-bloom","gw-law","gw-lawstacks","gw-music","gw-haedong","gw-council","gw-culture",
    "gw-commons-919","gw-commons-918","gw-commons-923","gw-slab","gw-seminar","gw-observatory","gw-dome","gw-lookout","gw-foodcourt","gw-duremidam","gw-studio","gw-woosuk","gw-pool","gw-poolview","gw-design","gw-printroom","gw-maru","gw-studygarden","gw-roofwalk","gw-dining","gw-library","gw-heritage","gw-mediahall","gw-admin","gw-moalobby","gw-moa","gw-moalight","gw-kyujanggak","gw-museum","gw-vmth","gw-pungsan"]){
    const def=Rooms.defs[id],room=build(def);
    if(id.startsWith("gw-lecture-")){
      const use=id=>room.spots.find(s=>s.id===id).fn();
      const title=use("slides");
      assert.match(title,new RegExp({"2":"pond","302":"cable-stayed","201":"Pinnate","23":"Frequency"}[def.dong],"i"));
      use("board");use("board");use("slides");use("slides");assert.equal(use("slides"),title);
    }
    if(def.dong==="151"){
      const sim=make(def,room),entry=sim.check();
      assert.equal(entry.spawnBlocked,false);
      assert.deepEqual(entry.unreachable,[],id);
      const T=window.THREE,ray=new T.Raycaster(),meshes=[];
      room.scene.updateMatrixWorld(true);
      room.scene.traverse(o=>{
        if(!o.isMesh)return;
        if(o.material.colorWrite)meshes.push(o);
        assert(o.matrixWorld.elements.every(Number.isFinite));
        if(o.instanceMatrix)assert(o.instanceMatrix.array.every(Number.isFinite));
      });
      const near=(a,b)=>assert(Math.abs(a-b)<1e-5,a+" vs "+b);
      const lobby=id==="gw-moalobby",middle=id==="gw-moa";
      near(def.bounds.x1-def.bounds.x0,lobby?23.5:60);
      near(def.bounds.z1-def.bounds.z0,lobby?16.7:24.2);
      for(const start of [...Object.values(def.stairsFrom||{}),...Object.values(def.liftFrom||{})]){
        const arriving=make({...def,spawn:start},room);
        assert(!arriving.blocked(start.x,start.z),id+" landing");
        assert.deepEqual(arriving.check().unreachable,[]);
        for(const key of def.cams.filter(b=>b.walk)){
          const s=room.spots.find(o=>o.id===key.walk);
          if(Math.hypot(start.x-s.x,start.z-s.z)<.32)continue;
          const cur=make({...def,spawn:start},room);
          cur.setCam(key.id);
          for(let i=0;i<1800&&cur.av.tx!=null;i++){
            const h=def.level?.(cur.av.x,cur.av.z,true)||0;
            cur.step(.05);
            assert(!cur.blocked(cur.av.x,cur.av.z));
            assert(Math.abs((def.level?.(cur.av.x,cur.av.z,true)||0)-h)<.18,id+" step height");
          }
          near(cur.av.x,s.x);near(cur.av.z,s.z);
        }
      }
      // Sample the real rendered treads from the centre of each path.
      // An opaque ceiling through the stairs is invisible to the 2D router.
      function step(x,z,height){
        near(def.level(x,z),height);
        assert(!sim.blocked(x,z),id+" blocked flight");
        ray.near=0;ray.far=2;
        ray.set(new T.Vector3(x,height+.025,z),new T.Vector3(0,1,0));
        assert(!ray.intersectObjects(meshes,false).length,id+" headroom "+[x,z]);
        ray.ray.direction.y=-1;
        const floor=ray.intersectObjects(meshes,false)[0];
        assert(floor,id+" missing floor");
        near(floor.point.y,height);
      }
      if(lobby){
        for(let i=0;i<32;i++)step(-5.56,-2.68+.25125*(i+.5)+(i>=16?.74:0),5.32*(i+1)/32);
        assert(sim.blocked(0,0));
      }else if(middle){
        for(let i=0;i<34;i++)step(20.6-4.25+(i+.5)*9.6/34+(i>=17?.96:0),7.21,5.78*(i+1)/34);
        for(let i=0;i<20;i++)step(20.6+15.18+.58*(i+.5),0,.142*(i+1));
        assert(sim.blocked(20.6,0)&&sim.blocked(42,3));
      }else{
        assert(sim.blocked(20.6,0)&&sim.blocked(43.5,0));
        assert(!sim.blocked(20.6+13.67,0));
      }
      console.log("PASS: "+id+" landings, floor geometry and clearance");
    }
    if(id==="gw-museum"){
      const {Vector3,PerspectiveCamera,Raycaster}=window.THREE;
      const sim=make(def,room),base=room.spots;
      assert.deepEqual(sim.check().unreachable,[]);
      for(const spot of base){
        assert(!sim.blocked(spot.x,spot.z),"walk to "+spot.id);
        if(spot.id!=="exit")assert(spot.hitBox,spot.id+" pick volume");
      }
      const exit=base.find(s=>s.id==="exit");
      assert(Math.hypot(def.spawn.x-exit.x,def.spawn.z-exit.z)>exit.r+.5);
      for(const key of def.cams.slice(0,3))assert(base.some(s=>s.id===key.viewSpot()));
      for(const [x,z] of [[-17,-4],[-22,4.1],[-15,-12],[-44.31,8],[-35.3,-23.9],
        [-26.51,-3.1],[-7.35,1.77],[4,4.6],[0,-1.28],[-4.36,-3.75],[11.833,12.7],
        [0,-14.592],[-44.31,-8.46],[-44.38,16.15]]){
        assert(sim.blocked(x,z),"garden, case, wall or desk "+[x,z]);
      }
      for(const [x,z] of [[-26.564,11.484],[-26.564,-7.98],[-7.373,4.179],[-24.98,-11],
        [-8.69,-1.45],[1.62,8.3],[-20,18.94],[-16.21,-16],[5.84,-7.343],[.556,-12.15]]){
        assert(!sim.blocked(x,z),"open visitor aisle "+[x,z]);
      }
      const counter=base.find(s=>s.id==="map");
      const door=def.spawn;
      for(let i=1;i<=122;i++){
        const x=door.x-.1*i*Math.sin(door.cam),z=door.z-.1*i*Math.cos(door.cam);
        assert(!sim.blocked(x,z),"walk up to the plan");
        if(i>117)assert.deepEqual(base.filter(s=>Math.hypot(x-s.x,z-s.z)<s.r).map(s=>s.id),["map"]);
      }
      assert.equal(counter.x,-19.46);
      const plans=[];
      let closing=0;
      window.document={createElement:name=>{assert.equal(name,"canvas");return {getContext:()=>g};}};
      const reception=build({...def,build(c){
        c.inspect=(image,action)=>{plans.push({image,action});return ()=>closing++;};
        def.build(c);
      }});
      for(let i=0;i<2;i++){
        assert.equal(reception.spots.find(s=>s.id==="map").fn(),false);
        const {image,action}=plans[i];
        assert.deepEqual([image.width,image.height],[780,960]);
        assert.match(action.n,/close map/i);
        action.fn();assert.equal(closing,i+1);
      }
      assert.equal(plans[0].image,plans[1].image);
      delete window.document;
      let step,detail,back=false;
      const viewing=build({...def,build(c){
        c.follow=(a,fn)=>{step=fn;detail=a;return ()=>{back=true;};};
        def.build(c);
      }});
      viewing.scene.updateMatrixWorld(true);
      assert.match(viewing.spots.find(s=>s.id==="painting").fn(),/six panels/);
      // The frames fill the width in the narrowest view. The foreground
      // display cases must not obscure the bottom of the painting.
      for(const [w,h] of [[1280,800],[320,568],[390,844],[568,320],[375,812],[360,800],[1366,768]]){
        window.innerWidth=w;window.innerHeight=h;
        const cam=new PerspectiveCamera(w/h<.8?74:60,w/h,.08,92);
        step(1/60,cam);cam.updateMatrixWorld(true);
        let mx=0,my=0,miss=0;
        for(let j=0;j<6;j++)for(const z of [-.592,0,.592])for(const y of [-1.08,-.58,0,.72,1.08]){
          const p=new Vector3(-44.300,1.80+y,4.27+1.613*j+z);
          const q=p.clone().project(cam);
          mx=Math.max(mx,Math.abs(q.x));my=Math.max(my,Math.abs(q.y));
          const eye=cam.position;
          const ray=new Raycaster(eye,p.clone().sub(eye).normalize(),0,eye.distanceTo(p)+.002);
          const hit=ray.intersectObjects(viewing.scene.children,true).find(h=>h.object.material?.colorWrite);
          if(!hit||hit.point.distanceTo(p)>.002)miss++;
        }
        assert(mx<(w===568?.649:.89)&&my<.59,"frame all panels at "+w+"x"+h);
        assert.equal(miss,0,"no obstructions in front of the art");
      }
      delete window.innerWidth;delete window.innerHeight;
      detail.fn();assert(back);
    }
    if(id==="gw-vmth"){
      const sim=make(def,room),entry=sim.check();
      assert.equal(entry.spawnBlocked,false);
      assert.deepEqual(entry.unreachable,[]);
      for(const z of [-1.3,-.75,-.2])assert(!sim.blocked(-3.5,z),"left sliding door");
      for(const [x,z] of [[-3.5,1.4],[-3.5,-3.3],[-8,-.6],[-11,.64],[-7.1,-4.48],[-4,3.5]])assert(sim.blocked(x,z));
      const use=id=>room.spots.find(s=>s.id===id).fn(),cat=room.scene.getObjectByName("visitor");
      const z=cat.position.z;
      assert.match(use("bell"),/Ding/);assert.match(use("bell"),/Meow/);
      assert.match(use("cat"),/Walnut/);assert(cat.position.z>z);
      use("cat");assert.equal(cat.position.z,z);
      assert.equal(room.anims.length,0);
      console.log("PASS: old veterinary hospital door, seats, desk, bell and carrier");
    }
    if(id==="gw-pungsan"){
      const sim=make(def,room),check=sim.check();
      assert(!check.spawnBlocked);
      assert.deepEqual(check.unreachable,[]);
      assert.equal(def.dong,"100");assert.equal(def.floor,1);
      // Fourteen 1.05 m bays and the off-centre doors share the street elevation.
      const glass=room.scene.getObjectByName("pungsan-glass");
      glass.geometry.computeBoundingBox();
      const bounds=glass.geometry.boundingBox;
      assert(Math.abs(bounds.max.x-7.35)<1e-4&&Math.abs(bounds.min.x+7.35)<1e-4);
      assert.equal(def.spawn.x,2.1);
      assert.equal(room.spots.find(q=>q.id==="exit").x,def.spawn.x);
      const T=window.THREE;
      room.scene.updateMatrixWorld(true);
      room.scene.traverse(o=>{
        if(!o.isMesh)return;
        assert(o.matrixWorld.elements.every(Number.isFinite));
        if(o.instanceMatrix)assert(o.instanceMatrix.array.every(Number.isFinite));
      });
      const ray=new T.Raycaster(),lid=room.scene.getObjectByName("pungsan-vault");
      const up=new T.Vector3(0,1,0);
      for(const p of [def.spawn,...room.spots]){
        ray.set(new T.Vector3(p.x,0,p.z),up);
        const ceiling=ray.intersectObject(lid,false)[0];
        assert(ceiling&&ceiling.distance>2.25,"headroom at "+(p.id||"entrance"));
      }
      // Controls and visual feedback work without Web Audio in a Node run.
      const use=id=>room.spots.find(s=>s.id===id).fn();
      const meters=[];
      room.scene.traverse(o=>{if(o.isGroup&&o.userData.live&&o.scale.z===.018)meters.push(o);});
      assert.equal(meters.length,3);
      for(const [i,name] of ["Start with drums","Add the bass","Full band","Stopped"].entries()){
        assert.equal(use("rack"),name);
        assert.equal(meters.filter(o=>o.scale.z>.018).length,(i+1)%4);
      }
      assert.equal(use("drum"),"Playing a one-bar drum fill");
      assert.equal(meters.filter(o=>o.scale.z>.018).length,1);
      def.onClose();
      assert(meters.every(o=>o.scale.z===.018));
      assert.match(use("program"),/2015/);
      console.log("PASS: Pungsan 1F curtain wall, clearance, muted mixer and stop");
    }
    if(id==="gw-kyujanggak"){
      const sim=make(def,room);
      const exit=room.spots.find(s=>s.id==="exit");
      assert(Math.hypot(def.spawn.x-exit.x,def.spawn.z-exit.z)>exit.r+.32,"E on entry must not send visitors outside");
      for(const [x,z] of [[-16.52,-11.01],[-12,-5],[-20.2,-2],[10,1],[0,-2.2]]){
        assert(sim.blocked(x,z),"info desk, projection room, glazed cases and folio table");
      }
      for(const key of ["folio","screen","seal"]){
        const s=room.spots.find(q=>q.id===key);
        assert(s.hitBox&&!sim.blocked(s.x,s.z),key+" can be reached and tapped");
      }
      assert.deepEqual(sim.check().unreachable,[]);
      const {Raycaster,Vector3,PerspectiveCamera}=window.THREE;
      room.scene.updateMatrixWorld(true);
      // Both ends of the seal and the book must fit, including after rotation.
      const views=[[0,1.56,-.694]];
      const book=def.cams.find(s=>s.id==="book");
      for(const [w,h] of [[1230,760],[320,568],[568,320],[390,844],[720,720],[790,970],[896,414]]){
        window.innerWidth=w;window.innerHeight=h;
        const pos=book.pos,eye=new PerspectiveCamera(w/h<.8?74:60,w/h,.08,60);
        eye.position.set(...pos);eye.lookAt(...book.look);eye.updateMatrixWorld(true);
        views.push(pos);
        assert(pos[1]<def.h);
        for(const x of [-.775,.775])for(const v of [-.393,.393]){
          const q=new Vector3(x,v,.061).applyAxisAngle(new Vector3(1,0,0),-1.076)
            .add(new Vector3(0,1.227,-2.2)).project(eye);
          assert(Math.abs(q.x)<.94&&Math.abs(q.y)<.84&&q.z<1,"page fits "+w+" x "+h);
          if(w===568){
            const px=w*(1+q.x)/2;
            assert(px>110&&px<w-132,"page clears landscape controls");
          }
        }
      }
      delete window.innerWidth;delete window.innerHeight;
      // Cast to the actual painted page. A support crossing its face can
      // cover the illustration or the visitor's stamp only at certain angles.
      for(const pos of views){
        const eye=new Vector3(...pos);
        for(const x of [-.724,-.596,-.494,-.083,.083,.494,.596,.724]){
          for(const v of [-.359,-.30,-.22,-.15,-.06,.033,.15,.358]){
            const p=new Vector3(x,v,.061).applyAxisAngle(new Vector3(1,0,0),-1.076).add(new Vector3(0,1.227,-2.2));
            const ray=new Raycaster(eye,p.clone().sub(eye).normalize(),0,eye.distanceTo(p)+.002);
            const page=ray.intersectObjects(room.scene.children,true).find(h=>{
              for(let o=h.object;o;o=o.parent)if(!o.visible)return false;
              return true;
            });
            assert(page&&page.point.distanceTo(p)<.002,"clear folio at "+x+","+v);
          }
        }
      }
      // Holding W from the spawn should first bring the actual guide,
      // not the side gallery, to the middle of the interaction view.
      const {person}=room,{x,z,cam}=def.spawn;
      for(let i=1;i<=71;i++){
        const px=x-i*.1*Math.sin(cam),pz=z-i*.1*Math.cos(cam);
        assert(!sim.blocked(px,pz),"straight approach to the information desk");
        if(i<69)continue;
        const dx=person.x-px,dz=person.z-pz;
        assert(Math.hypot(px-person.tx,pz-person.tz)<.46,"guide prompt in reach");
        assert(-(dx*Math.sin(cam)+dz*Math.cos(cam))/Math.hypot(dx,dz)>.995,"guide centered");
      }
      // Follow the gallery plan counterclockwise from the entrance hall.
      let metres=0;
      for(const [x,z] of [[-17.69,-10.11],[-17.7,6.95],[7.27,7.51],[6.69,-1.19],[0,-.98],[6.69,-1.19],[6.91,-9.63],[-17.68,-9.73],[exit.x,exit.z]]){
        const end=action("visit",x,z),from={x:sim.av.x,z:sim.av.z};
        sim.go(end);finish(sim,.05);assert.equal(end.hits,1);
        assert(Math.hypot(x-sim.av.x,z-sim.av.z)<.01,"continuous B1 visitor loop");
        metres+=Math.hypot(x-from.x,z-from.z);
      }
      console.log("PASS: 103 B1 visitor circuit",metres.toFixed(2),"m between waypoints");
    }
    if(id==="gw-admin"){
      const sim=make(def,room),use=k=>room.spots.find(s=>s.id===k).fn();
      assert.deepEqual(sim.check().unreachable,[]);
      // Along the pillars from the far lounge door, round the front of the
      // desk, up the middle of the lecture hall, and in by the Commons doors.
      for(const [a,b,c,d,n] of [[-35.4,.1,-9.5,.1,130],[-9.5,.1,-4,1.224,30],[-4,1.224,7.85,1.224,60],[-28.8,-9.089,-28.8,1.117,103],[-14.4,-3.01,-14.4,5.56,50]]){
        for(let i=0;i<=n;i++){
          assert(!sim.blocked(a+(c-a)*i/n,b+(d-b)*i/n),"clear Commons aisle from "+[a,b]+" at "+i);
        }
      }
      for(const [x,z] of [[-14.4,-6.54],[-28.8,-10.3],[2.98,.49],[-10.8,-1.211],[-7.2,3.2]]){
        assert(sim.blocked(x,z),"wall or furniture at "+[x,z]);
      }
      for(const s of room.spots){
        assert(!sim.blocked(s.x,s.z),"stand at "+s.id);
        assert(s.hitBox,"tap "+s.id);
        assert(Math.hypot(s.x-def.spawn.x,s.z-def.spawn.z)>s.r+(s.id==="exit"?.32:.9),"clear arrival by "+s.id);
      }
      assert(!sim.blocked(room.person.tx,room.person.tz));
      assert.match(use("counter"),/ticket/);
      assert.match(use("ticket"),/A060/);assert.match(use("ticket"),/A060/);
      assert.match(use("counter"),/stamped/);assert.match(use("counter"),/Building 60/);
      assert.match(use("guide"),/stepped plaza/);
      assert.match(use("meeting"),/12 people/);
      assert.match(use("screen"),/stepped plaza/);assert.match(use("screen"),/120/);assert.match(use("screen"),/Acropolis/);
    }
    if(id==="gw-mediahall"){
      const sim=make(def,room);
      assert.deepEqual(sim.check().unreachable,[]);
      for(const s of room.spots){
        assert(!sim.blocked(s.x,s.z),"stand at "+s.id);assert(s.hitBox);
      }
      for(const [x,z] of [[-.592,-4.695],[3.75,-7.05],[11.25,-7.05],[18.75,-7.05],
        [8.602,-5.314],[16.959,-6.342],[4.848,-6.044],[24.903,-7.241],[4.02,-4],[25.903,-7.88]]){
        assert(sim.blocked(x,z),"respect seats, screens, gates and columns");
      }
      for(let i=0;i<=235;i++)assert(!sim.blocked(.274+i*.1,-9.3),"gallery aisle");
      for(let i=0;i<=99;i++)assert(!sim.blocked(0,-1-i*.09),"open entrance lane");
      const screen=room.scene.getObjectByName("commons-media-wall");
      const image=room.scene.getObjectByName("commons-media-reflection");
      assert.equal(screen.geometry,image.geometry);
      assert.equal(image.scale.y,-1);
      const {position,uv}=screen.geometry.attributes;
      assert.equal(position.count,8);assert.equal(screen.geometry.index.count,18);
      for(let i=0;i<8;i++){
        assert(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)===i%2);
        if(i>1)assert(uv.getX(i)>uv.getX(i-2));
      }
      const art=screen.material.map,blur=image.material.map,version=art.version;
      const use=name=>room.spots.find(s=>s.id===name).fn();
      assert.match(use("show"),/Gwanak/);assert.match(use("end"),/Ginkgo/);
      assert.match(use("show"),/Jahayeon/);
      assert.equal(screen.material.map,art);assert.equal(image.material.map,blur);
      assert.equal(art.version,version+3);
      assert.deepEqual(room.anims,[]);
    }
    if(id==="gw-heritage"){
      const sim=make(def,room);
      assert.deepEqual(sim.check().unreachable,[]);
      assert(!sim.blocked(def.passageSpawn.x,def.passageSpawn.z));
      for(const [x,z] of [[-31.6,-5.4],[16,-7.5],[-25.5,-12.01],[12.5,-2.4],[-25,-2.4]]){
        assert(sim.blocked(x,z),"no walking through raised displays, glass or columns");
      }
      for(let i=0;i<=312;i++){
        const x=-28.6+i*.25;
        assert(!sim.blocked(x,x<0?-5.57:-4.61),"clear public gallery at "+x);
      }
      for(const s of room.spots){
        assert(!sim.blocked(s.x,s.z),"stand at "+s.id);
        assert(s.hitBox,"touch target for "+s.id);
      }
      for(let i=0;i<=220;i++){
        const x=-28.49+i*.1;
        assert(!sim.blocked(x,-1.724),"window aisle clear at "+x);
      }
      for(const p of [def.spawn,def.passageSpawn]){
        for(const q of room.spots){
          assert(Math.hypot(q.x-p.x,q.z-p.z)>=q.r+(q.id==="exit"?.32:.9),"stand clear of "+q.id);
        }
      }
      const sheet=room.spots.find(s=>s.id==="fold");
      assert.match(sheet.fn(),/1975/);assert.match(sheet.fn(),/Same level/);
      assert.deepEqual(room.anims,[]);
    }
    if(id==="gw-dining"){
      const {Ray,Vector3}=window.THREE;
      const sim=make(def,room),use=k=>room.spots.find(s=>s.id===k).fn();
      const seats=room.parts.filter(p=>p.id==="chair-snuco"),locations=[];
      for(const {x,z} of seats){
        assert(locations.every(([a,b])=>Math.hypot(x-a,z-b)>.42),"overlapping chairs");
        assert(!room.walls.some(w=>x>w.x0-.15&&x<w.x1+.15&&z>w.z0-.15&&z<w.z1+.15&&w.x1-w.x0<.5&&w.z1-w.z0<.5),"seat inside a pillar");
        locations.push([x,z]);
      }
      assert(Math.abs(seats.length-384)<=6,"about 380 seats: "+seats.length);
      assert(locations.filter(([,z])=>z< -3.9).length>=100,"both dining wings furnished");
      assert(!sim.check().spawnBlocked);
      assert.deepEqual(sim.check().unreachable,[]);
      // The deep end and mouth of the back wing, then the serving aisle and
      // the window end of the first and last aisle in the front wing.
      for(const [x,z] of [[-22,-18.1],[-9,-16],[-9,-3.3],[13,-1.84],[12,5.2],[-22.5,5]]){
        const walk=make(def,room),target=action("visit",x,z);
        walk.go(target);finish(walk,.05);assert.equal(target.hits,1);
        assert(Math.hypot(x-walk.av.x,z-walk.av.z)<.01,"approach either arm of the L");
      }
      for(const cam of def.cams.filter(k=>k.walk)){
        const s=room.spots.find(q=>q.id===cam.walk),from=new Vector3(s.x,1.56,s.z);
        const dir=s.hitBox.getCenter(new Vector3()).sub(from).normalize();
        assert.equal(sim.pickProp(new Ray(from,dir),Infinity)?.id,s.id,"tap "+s.id);
      }
      for(const key of ["bibimbap","gimbap"]){
        assert.match(use(key),/tray/);assert.match(use("eat"),/tray/);
        assert.match(use("tray"),/counter A.*counter B/);assert.match(use(key),/63/);
        assert.match(use("return"),/63/);assert.match(use("eat"),new RegExp(key,"i"));
        assert.match(use("eat"),/station on the right/);assert.match(use("return"),/tray on the belt/);
      }
      assert.match(use("eat"),/tray/);
      console.log("PASS: 380 seats, both dining wings, tray, two meals, tap and tray return");
    }
    if(id==="gw-physics"){
      const use=key=>room.spots.find(s=>s.id===key).fn();
      const rig=room.scene.children.find(m=>m.isInstancedMesh&&m.instanceColor);
      assert.equal(rig.count,12);
      const start=rig.instanceMatrix.array.slice();
      function advance(n){
        for(let i=0;i<n;i++)for(const f of room.anims)f(i*.05,.05);
      }
      advance(600);
      const a=rig.instanceMatrix.array;
      // Halfway through a cycle the even and odd bobs oppose each other.
      for(let i=0;i<12;i++){
        const j=i*16,y=a[j+13]-1.78,z=a[j+14]+3.35;
        assert.equal(Math.sign(z),i%2?1:-1);
        assert(Math.abs(Math.hypot(y,z)-9.81*(60/(2*Math.PI*(36+i)))**2)<1e-6);
      }
      advance(600);
      assert(a.every((x,i)=>Math.abs(x-start[i])<1e-6));
      use("wave");advance(20);use("wave");const paused=a.slice();
      advance(20);assert.deepEqual(a,paused);use("wave");assert.deepEqual(a,start);
      assert.match(use("read"),/Too narrow/);
      assert.match(use("light"),/530 nm/);use("gap");assert.match(use("gap"),/5.30 mm/);
      assert.match(use("read"),/1\/3/);assert.match(use("read"),/Too wide/);
      use("light");assert.match(use("gap"),/4.20 mm/);assert.match(use("read"),/2\/3/);
      use("light");assert.match(use("gap"),/2.25 mm/);assert.match(use("read"),/3\/3/);
      assert.match(use("read"),/new round/);assert.match(use("read"),/Too narrow/);
    }
    if(id==="gw-pottery"){
      const use=key=>room.spots.find(s=>s.id===key).fn();
      const shelf=[],messages=[];
      Rooms.note=s=>messages.push(s);
      assert.match(use("glaze"),/first/);
      const clay=room.scene.children.find(o=>o.morphTargetInfluences);
      for(let j=0;j<9;j++){
        const shape=j%3,color=Math.floor(j/3);
        for(let i=0;i<=shape;i++)use("wheel");
        for(let n=0;n<16;n++)for(const f of room.anims)f(n*.05,.05);
        assert.equal(clay.morphTargetInfluences[shape],1);
        assert.match(use("kiln"),/glaze/);
        for(let i=0;i<=color;i++)use("glaze");
        const piece=["Celadon","Indigo","Porcelain white"][color]+"  "+["Moon jar","Long-neck vase","Bowl"][shape];
        assert(use("kiln").includes(piece));
        for(const key of ["wheel","glaze","kiln"])assert.match(use(key),/cooling/);
        for(let n=0;n<50;n++)for(const f of room.anims)f(n*.05,.05);
        assert.equal(messages.length,j+1);assert(messages[j].includes(piece));
        shelf.push(piece);assert.equal(use("show"),shelf.slice(-3).join("  /  "));
      }
      delete Rooms.note;
    }
    if(id==="gw-design"){
      const sheets=room.scene.children.filter(m=>m.isMesh&&m.userData.live);
      assert.equal(sheets.length,2);
      const pos=sheets[0].geometry.attributes.position;
      const toggle=room.spots.find(s=>s.id==="wall");
      assert.equal(pos.getZ(1),0);
      toggle.fn();
      for(let i=0;i<16;i++)for(const f of room.anims)f(i/20,.05);
      assert(pos.getZ(1)>.09);
      const version=pos.version;
      for(const f of room.anims)f(1,.05);
      assert.equal(pos.version,version,"stationary wall must not upload new vertices");
      toggle.fn();
      for(let i=0;i<16;i++)for(const f of room.anims)f(1+i/20,.05);
      assert.equal(pos.getZ(1),0);
    }
    if(id==="gw-printroom"){
      const use=id=>room.spots.find(s=>s.id===id).fn();
      use("print");use("ink");use("print");use("print");use("motif");
      assert.deepEqual(room.visitData.editions,[{no:2,scene:2,ink:0},{no:1,scene:2,ink:2}]);
      assert.match(use("frame"),/#2/);
    }
    if(id==="gw-seminar"){
      const model=room.spots.find(s=>s.id==="model");
      const shuttle=room.scene.children.find(o=>o.isGroup&&o.userData.live&&o.children.length>1);
      let t=0;
      function tick(n){
        while(n-->0){
          t+=.05;
          const prev=shuttle.position.clone();
          for(const f of room.anims)f(t,.05);
          if(t>.05)assert(shuttle.position.distanceTo(prev)<.08,"no jump on parking");
        }
      }
      tick(1);
      const park=shuttle.position.clone();
      model.fn(model);tick(27);
      assert(shuttle.position.distanceTo(park)>.45);
      model.fn(model);tick(200);
      assert(shuttle.position.distanceTo(park)<1e-5,"returns to the near stop");
    }
    const stops=def.cams.filter(s=>s.walk).map(cam=>({cam,spot:room.spots.find(s=>s.id===cam.walk)}));
    assert(stops.every(s=>s.spot),id+" walking destinations");
    const arrivals=[def.spawn,...def.liftSpawn?[def.liftSpawn]:[],...def.passageSpawn?[def.passageSpawn]:[],...stops.map(s=>s.spot)];
    for(const spawn of arrivals){
      for(const {cam,spot} of stops){
        if(spawn===spot)continue;
        const prev=stops.find(s=>s.spot===spawn)?.cam;
        const startYaw=prev?.yaw??spawn.cam??0;
        const sim=make({...def,spawn:{x:spawn.x,z:spawn.z,cam:startYaw,yaw:startYaw+Math.PI,pitch:prev?.pitch??spawn.pitch}},room);
        const a=sim.av;
        assert(!sim.blocked(a.x,a.z));
        sim.setCam(cam.id);
        let angle;
        const dt=Number(process.env.ROOM_STEP)||.05;
        for(let i=0;i<Math.ceil(80/dt)&&a.tx!=null;i++){
          const x=a.x,z=a.z;
          const yaw=sim.yaw,body=a.bodyYaw;
          sim.step(dt);
          assert(Math.abs(sim.yaw-yaw)<=5*dt+1e-7,"camera turn rate");
          assert(Math.abs(Math.atan2(Math.sin(a.bodyYaw-body),Math.cos(a.bodyYaw-body)))<=8*dt+1e-7,"avatar turn rate");
          assert(!sim.blocked(a.x,a.z));
          if(Math.hypot(a.x-x,a.z-z)<1e-6)continue;
          if(id==="gw-physics"&&spawn.id==="light"&&cam.id==="gap"){
            assert(Math.abs(sim.yaw)<.3,"keep screen visible between optical controls");
          }
          if(id==="gw-design"&&spawn.id==="left"&&cam.id==="right"&&Math.abs(a.x)<4){
            const target=Math.atan2(a.x,a.z+6.03);
            assert(Math.cos(sim.yaw-target)>.99,"keep both prints in view on a lateral walk");
          }
          const heading=Math.atan2(a.x-x,a.z-z);
          if(angle!=null&&Math.cos(heading-angle)<.999)turns++;
          angle=heading;
        }
        assert.equal(a.tx,null);
        assert(Math.hypot(a.x-spot.x,a.z-spot.z)<1e-6,id+" "+cam.id);
        for(let i=0;i<Math.ceil(1.6/dt)&&a.aim;i++)sim.step(dt);
        assert(!a.aim,id+" camera settles");
        assert(Math.cos(sim.yaw-(cam.yaw??0))>.99999,id+" arrival heading");
        assert(Math.abs(sim.pitch-(cam.pitch??0))<.001,id+" arrival pitch");
        legs++;
      }
    }
  }
  assert.equal(legs,1397);
  assert(turns<2*legs,"avoid grid zigzags on open stretches");
  console.log("PASS: guided walks across campus",legs,"routes,",turns,"turns");
}
