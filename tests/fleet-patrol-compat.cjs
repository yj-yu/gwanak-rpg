// A patrol must be playable during a failed first download, including on older mobile engines.
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const T=require("../three.min.js");
async function check(WeakRef,online){
  const scripts=[],timers=[],network=[],ctx2d=new Proxy({},{get:()=>()=>{}});
  const w=vm.createContext({THREE:T,WeakRef,URL,navigator:{onLine:online},
    addEventListener(name,fn,o){assert.equal(name,"online");assert(o.once);network.push(fn);},
    document:{baseURI:"https://example.invalid/game/",head:{append(s){scripts.push(s);}},
      createElement:()=>({getContext:()=>ctx2d,remove(){}})},
    setTimeout(fn){timers.push(fn);}});
  w.window=w;
  const run=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,"..",file+".js"),"utf8"),w,{filename:file});
  for(const file of ["fleet-specs","fleet-roadster","fleet-details","fleet-generic","fleet-models"])run(file);
  const m=w.FleetModels,id="ioniq5police",scene=new T.Group(),other=new T.Group();
  const added=r=>r.getObjectByName("patrol-print"),listeners=r=>r._listeners?.removed?.length||0;
  assert.equal(scripts.length,0);
  const live=m.create(id),copy=m.create(id);
  const lamp=live.getObjectByName("patrol-blue"),door=live.getObjectByName("door-1");
  scene.add(live);other.add(live); // changing parents must not retire the car
  lamp.visible=true;m.door(live,1,.64);m.occupant(live,1,true);
  const parked=m.parked(id).geometry;
  assert.equal(scripts.length,1);
  assert.match(scripts[0].src.href,/\/game\/fleet-police-model\.js$/);
  assert(!added(live));assert.equal(live.userData.seats.length,5);
  scripts[0].onerror();
  assert.deepEqual([timers.length,network.length],online?[1,0]:[0,1]);
  w.navigator.onLine=true;(online?timers:network).shift()();
  const removed=m.create(id);scene.add(removed);scene.remove(removed);
  await Promise.resolve();
  assert.equal(listeners(removed),0);
  assert.equal(scripts.length,2);
  run("fleet-police-model");scripts[1].onload();
  assert.equal(listeners(live)+listeners(copy),0);
  assert(added(live)&&added(copy)&&added(door));
  if(!WeakRef)assert(!added(removed),"a retired car was kept through the retry");
  assert.equal(live.getObjectByName("patrol-blue"),lamp);assert(lamp.visible);
  assert.equal(live.getObjectByName("door-1"),door);assert(door.rotation.y>.6);
  assert(live.getObjectByName("occupant-1").visible);
  assert.equal(m.parkedGeometry(id),parked);assert(added(m.create(id)));
  assert.equal(scripts.length,2);
}
(async()=>{
  for(const weak of [global.WeakRef,undefined])for(const online of [true,false])await check(weak,online);
  console.log("ok patrol dispatch, timer, reconnect, transfer and retirement with and without WeakRef");
})()
  .catch(e=>{console.error(e);process.exitCode=1;});
