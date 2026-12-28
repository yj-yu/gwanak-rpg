// node tests/room-lifetime.cjs
// Exercise the real preparation and disposal paths without WebGL.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require.resolve("../rooms.js"),"utf8");
function part(from,to){
  const a=source.indexOf(from),b=source.indexOf(to,a);
  assert(a>=0&&b>a);return source.slice(a,b);
}
const released=[],API={};
const window={THREE:{},RoomLook:{
  prepare:async ()=>({}),reflect:async ()=>{},release:r=>released.push(r)
}};
const dispose=Function("window","API",[
  "const overlay=()=>{},ensureRenderer=()=>{},LOW=()=>true,renderer={},camera={};",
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
  console.log("ok room preparation lifetime");
})().catch(e=>{console.error(e);process.exitCode=1;});
