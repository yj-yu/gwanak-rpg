// node tests/room-lifetime.cjs
// Exercise the real preparation and disposal paths without WebGL.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require.resolve("../rooms.js"),"utf8");
function part(from,to){
  const a=source.indexOf(from),b=source.indexOf(to,a);
  assert(a>=0&&b>a);return source.slice(a,b);
}
const released=[],API={defs:{}};
const window={THREE:{},RoomLook:{
  prepare:async ()=>({}),reflect:async ()=>{},release:r=>released.push(r)
}};
const dispose=Function("window","API",[
  "const DEFS=API.defs,openFlag=true,overlay=()=>{},ensureRenderer=()=>{},LOW=()=>true,renderer={},camera={};",
  "function* assemble(def){return {def,scene:{traverse(){}}};}",
  part("function dispose(r)","function prepareActor("),
  part("const breathe=","function visit(def,building)"),
  "return dispose;"
].join("\n"))(window,API);
(async()=>{
  const library={id:"gw-studygarden"};
  const def=await API.prepare(library);
  assert.equal(def,library);
  const first=def._pre;
  first.used=true;
  // Leaving for a different floor calls dispose without closing the overlay.
  dispose(first.room);
  assert.equal(def._pre,null,"the old floor still owns its disposed scene");
  assert.equal(released[0],first.room);
  await API.prepare(def);
  const second=def._pre;
  assert.notEqual(second,first);
  second.used=true;
  await API.prepare(def);
  const pending=def._pre;
  assert.notEqual(pending,second);
  dispose(second.room);
  assert.equal(def._pre,pending,"keep the replacement prepared for another entrance");
  dispose(pending.room);
  assert.equal(def._pre,null);
  assert.equal(released.length,3);
  // Multiple visits can arrive together while the model files are loading.
  let requests=0;
  const load=window.RoomLook.prepare;
  window.RoomLook.prepare=async d=>{requests++;return load(d);};
  const other={...def},both=await Promise.all([API.prepare(def),API.prepare(def),API.prepare(other)]);
  assert.equal(requests,2,"only one scene per destination while work is pending");
  assert.equal(both[0],def);assert.equal(both[1],def);assert.equal(both[2],other);
  assert.notEqual(def._pre,other._pre,"different entrances are independent");
  const ready=def._pre;
  await API.prepare(def);
  assert.equal(def._pre,ready);
  assert.equal(requests,2);
  dispose(ready.room);dispose(other._pre.room);
  // A failed attempt cannot lock out the next visit.
  window.RoomLook.prepare=async ()=>{throw Error("no kit");};
  await assert.rejects(API.prepare(def),/no kit/);
  window.RoomLook.prepare=load;
  await API.prepare(def);
  assert.ok(def._pre?.room);dispose(def._pre.room);
  const registered=API.defs[def.id]=def;
  await API.prepare(registered);
  API.discard(registered);
  assert.ok(registered._pre?.room,"keep a shared destination for another request");
  API.discard({...registered});
  assert.ok(registered._pre?.room,"a borrowed record has a different owner");
  const privateDoor={...registered,_pre:null};
  await API.prepare(privateDoor);
  const unused=privateDoor._pre.room,n=released.length;
  API.discard(privateDoor);API.discard(privateDoor);
  assert.equal(privateDoor._pre,null);
  assert.equal(released.length,n+1);assert.equal(released.at(-1),unused);
  await API.prepare(privateDoor);
  privateDoor._pre.used=true;
  API.discard(privateDoor);
  assert.ok(!privateDoor._pre.room.disposed,"never discard the active room");
  dispose(privateDoor._pre.room);dispose(registered._pre.room);
  console.log("ok room preparation lifetime");
})().catch(e=>{console.error(e);process.exitCode=1;});
