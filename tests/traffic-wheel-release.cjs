// node --expose-gc tests/traffic-wheel-release.cjs
// Local hour messages only. Reproduce both temporary bodies and a kit handle.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const ROOT = path.resolve(__dirname, "..");
global.window = global;
const stubCtx = new Proxy({}, { get: () => () => {} });
global.document = {
  baseURI: "http://127.0.0.1/",
  currentScript: null,
  createElement: () => ({ width: 0, height: 0, getContext: () => stubCtx }),
  head: { append() {} }
};
global.THREE = require(path.join(ROOT, "three.min.js"));
global.FleetShuttle = {
  share() {},
  gates: [[2, 3], [-1, 0]],
  sill: 0.4,
  lintel: 2.3,
  ready: Promise.resolve(false),
  textured: false
};

for (const file of [
  "fleet-specs.js",
  "fleet-roadster.js",
  "fleet-details.js",
  "fleet-police-model.js",
  "fleet-generic.js",
  "fleet-models.js",
  "fleet-drive-ext.js"
]) {
  new Function(fs.readFileSync(path.join(ROOT, file), "utf8"))();
}


let update;
Function("setInterval",fs.readFileSync(path.join(ROOT,"campus-cars.js"),"utf8"))(fn=>{update=fn;});
const slot=FleetSpawn.rareSlot,scene=new THREE.Scene();
const choice=h=>FleetSpawn.trafficModels(h)[slot];
const t={o:FleetModels.create(choice(1),undefined,true)};
global.ASSETS={traffic:[]};
ASSETS.traffic[slot]=t;
t.o.name=choice(1);scene.add(t.o);
t.o.position.set(2,3,4);t.o.rotation.y=.61;
const heading=t.o.quaternion.clone();
const refs=[];
let freed=0;
function cover(hour,guard){
  const old=t.o,body=old.getObjectByName("body"),orig=body.geometry;
  const wheel=t._wheels||=FleetDriveExt.wheelRig(old);
  assert.ok(wheel);
  wheel.update(1,.21);
  const g=body.geometry;
  assert.notEqual(g,orig);
  assert(g.attributes.position.array.some((v,i)=>v!==orig.attributes.position.array[i]),"current wheels did not turn");
  let disposed=0;
  g.addEventListener("dispose",()=>disposed++);
  refs.push(new WeakRef(old),new WeakRef(g));
  CampusCars.syncTraffic(hour);
  assert.equal(t.o,old);assert.equal(t._wheels,wheel);
  do hour++;while(choice(hour)===old.name);
  if(guard){
    t[guard]=true;
    CampusCars.syncTraffic(hour);update();
    assert.equal(t.o,old);assert.equal(t._wheels,wheel);assert.equal(disposed,0);
    t[guard]=false;update();
  }else CampusCars.syncTraffic(hour);
  assert.notEqual(t.o,old);assert.equal(old.parent,null);
  assert.equal(scene.children.length,1);assert.equal(scene.children[0],t.o);
  assert.equal(t.o.name,choice(hour));
  assert.deepEqual(t.o.position.toArray(),[2,3,4]);assert(t.o.quaternion.equals(heading));
  assert.equal(disposed,1,"old wheel geometry was not disposed");
  assert.equal(t._wheels,null,"stale rig would animate the removed car");
  assert.equal(body.geometry,orig);
  freed+=g.index?.array.byteLength||0;
  for(const a of Object.values(g.attributes))freed+=a.array.byteLength;
  return hour;
}
// Drive the real ambient loop past every traffic model. The camera supplies only
// distance, leaving the route and speed independent of the memory policy.
function checkDistantTraffic() {
  const code=fs.readFileSync(path.join(ROOT,"assets.js"),"utf8");
  const loop=code.slice(code.indexOf("API.ambient=function(dt)"),code.indexOf("const day=h>=6.5"));
  assert.ok(loop.includes("WEXT"));
  const models=FleetSpawn.trafficModels(1),API={};
  const traffic=models.map(id=>({o:FleetModels.create(id,undefined,true),s:0,v:10,dir:1,lane:0}));
  const camera={position:new THREE.Vector3()}, player={x:30,z:5};
  const G={speed:1,hourOf:()=>12,hAt:()=>0,camera,P:player};
  const route={len:10000,at:s=>({x:s,z:0,dx:1,dz:0})};
  Function("API","G","traffic","route",loop+"};")(API,G,traffic,route);
  function drive(d) {
    camera.position.z=d; camera.position.x=traffic[0].s+1;
    API.ambient(.1);
  }
  const bodies=traffic.map(t=>t.o.getObjectByName("body"));
  const base=bodies.map(b=>b.geometry);
  window.__lean=true;
  drive(5);
  let disposed=0,bytes=0;
  const copies=bodies.map((b,i)=>{
    const g=b.geometry;
    assert.notEqual(g,base[i]);
    g.addEventListener("dispose",()=>disposed++);
    const arrays=new Set([g.index,...Object.values(g.attributes)].filter(Boolean).map(a=>a.array.buffer));
    for(const buf of arrays)bytes+=buf.byteLength;
    return new WeakRef(g);
  });
  drive(61);drive(100);drive(59);
  assert.equal(disposed,0,"reallocated around the animation boundary");
  traffic[0].taken=true;traffic[1].skidding=true;
  drive(180);
  assert.equal(disposed,models.length-2,"distant traffic retained dedicated wheel copies");
  assert.equal(traffic[0].s,4);
  assert.equal(traffic[1].s,4);
  traffic[0].taken=traffic[1].skidding=false;
  drive(180);drive(180);
  assert.equal(disposed,models.length);
  for(const [i,t] of traffic.entries()){
    assert.equal(t._wheels,null);
    assert.equal(bodies[i].geometry,base[i]);
    assert.equal(t.s,i<2?6:7);
  }
  drive(40);
  for(const [i,b] of bodies.entries()){
    assert.notEqual(b.geometry,copies[i].deref());
    assert.ok(b.geometry.attributes.position.array.some((v,k)=>v!==base[i].attributes.position.array[k]));
  }
  traffic[0].o.userData.kit=true;
  drive(180);
  assert.ok(traffic[0]._wheels,"kit handles do not own wheel copies");
  assert.equal(traffic[1]._wheels,null);
  drive(40);
  window.__lean=false;
  drive(180);
  assert.ok(traffic.every(t=>t._wheels),"desktop keeps the rigs");
  for(const t of traffic)t._wheels.release();
  refs.push(...copies);
  console.log("PASS distant traffic round trip",models.length,"models,",bytes,"temporary geometry bytes");
}
(async()=>{
  checkDistantTraffic();
  let hour=1;
  for(let i=0;i<20;i++)hour=cover(hour,[null,"taken","skidding"][i%3]);
  if(global.gc){
    for(let i=0;i<3;i++){await new Promise(r=>setImmediate(r));global.gc();}
    assert.equal(refs.filter(r=>r.deref()).length,0,"retired bodies or wheel copies still reachable");
  }
  let count=0;
  t._wheels={release(){count++;}};
  do hour++;while(choice(hour)===t.o.name);
  CampusCars.syncTraffic(hour);CampusCars.syncTraffic(hour);
  assert.equal(count,1);assert.equal(t._wheels,null);
  console.log("PASS 20 swaps, driving and skid guards, kit handle, cumulative clone bytes",freed);
})().catch(err=>{console.error(err);process.exitCode=1;});
