// node tests/commonstest.js
// Exercise the real room builder without WebGL or a network connection.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const window={
  THREE:require("../three.min.js"),
  PlayKit:{L:(ko,en,arg)=>en.replace("{s}",arg)}
};
new Function("window",read("room-commons.js"))(window);
const source=read("rooms.js"),start=source.indexOf("function batchStatic("),end=source.indexOf("function prepareActor(");
assert(start>0&&end>start);
const gradient=()=>({addColorStop(){}});
const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},{get:(o,k)=>o[k]||(()=>{})});
const {build,dispose}=new Function("window","document",`
  const LOW=()=>true,ro=null,buildAvatar=()=>({grp:new window.THREE.Group()});
  ${source.slice(start,end)}
  return {build,dispose};
`)(window,{createElement:()=>({getContext:()=>ctx})});
function open(id){
  const def=window.CommonsRoom.create(id,id||"919D","commons");
  const room=build(def);
  const stop=id=>room.spots.find(s=>s.id===id);
  const use=id=>stop(id).fn();
  for(const cam of def.cams)assert(stop(cam.walk).hitBox);
  const exit=stop("exit");
  assert(Math.hypot(exit.x-def.spawn.x,exit.z-def.spawn.z)>exit.r+.32,"Avoid accidental exit");
  assert(room.person&&room.saved>500);
  const steam=room.scene.children.find(o=>o.isGroup&&o.userData.live);
  const maps=new Set();
  room.scene.traverse(o=>{if(o.material?.map)maps.add(o.material.map);});
  const versions=()=>[...maps].map(tex=>tex.version);
  const tick=t=>room.anims.forEach(fn=>fn(t,1/30));
  return {room,steam,use,tick,stop,versions};
}
const sides=new Set(),hours=new Set();
for(const id of ["919","918","923",""]){
  const {room,steam,use,tick,stop,versions}=open(id);
  sides.add(Math.sign(stop("brew").x));
  assert(stop("brew").x*stop("book").x<0);
  assert(!steam.visible);
  assert.match(use("sip"),/first/);
  assert.match(use("brew"),/Citron/);
  assert(steam.visible);tick(1);
  const before=steam.children[0].position.clone(),v=versions();
  tick(1.25);
  assert(steam.children[0].position.distanceTo(before)>.01);
  assert.deepEqual(versions(),v,"Steam must not redraw the panorama or labels.");
  assert.match(use("brew"),/Omija/);
  assert.match(use("sip"),/tart/);assert(!steam.visible);
  assert.match(use("sip"),/first/);
  assert.match(use("brew"),/Green/);assert.match(use("sip"),/toasted/);
  assert.match(use("brew"),/Citron/);
  for(const action of ["sky","book"]){
    const prev=versions(),first=use(action);
    if(action==="sky")hours.add(first);
    assert.equal(versions().filter((v,i)=>v!==prev[i]).length,1);
    assert.equal(new Set([first,use(action),use(action)]).size,3);
    assert.equal(use(action),first);
  }
  dispose(room);
}
assert.equal(sides.size,2);assert.equal(hours.size,3);
const fresh=open("919");assert.match(fresh.use("sip"),/first/);dispose(fresh.room);
console.log("PASS residence lounge layouts, tea, steam, panorama, guestbook and visit reset");
