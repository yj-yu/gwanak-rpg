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
(async()=>{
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
