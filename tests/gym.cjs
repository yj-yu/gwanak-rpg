// node tests/gym.cjs — use the actual room builder and track scoreboard writes.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=name=>fs.readFileSync(path.join(__dirname,"..",name),"utf8");
const THREE=require("../three.min.js");
const scores=[],messages=[];
const Rooms={defs:{},register(id,def){this.defs[id]=def;},note(msg){messages.push(msg);}};
const window={Rooms,THREE};
window.RoomLook=require("./room-tools.cjs")(window);
const PlayKit=window.PlayKit={L:(_,en)=>en,hour:()=>14,rain:()=>false};
for(const f of ["room-arts.js","room-gym.js"])new Function("window","Rooms","PlayKit",read(f))(window,Rooms,PlayKit);
const noop=()=>{};
const ctx=new Proxy({
  createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop}),
  fillText(s){if(/^\d+ \/ \d+$/.test(s))scores.push(s);}
},{get:(o,k)=>o[k]||noop});
const engine=read("rooms.js");
const build=new Function("window","document",`
  const LOW=()=>true,ro=null,buildAvatar=()=>({grp:new window.THREE.Group()});
  ${engine.slice(engine.indexOf("function batchStatic("),engine.indexOf("function dispose("))}
  return build;
`)(window,{createElement:()=>({getContext:()=>ctx})});
const room=build(Rooms.defs["gw-gym"]);
assert.equal(room.walls.length,6);// 두 문 옆벽과 탁구장 유리문 사이 벽
assert(room.saved>500);
const use=id=>room.spots.find(s=>s.id===id).fn();
let time=0;
function advance(n){
  for(let i=0;i<n;i++){
    time+=.01;
    for(const fn of room.anims)fn(time,.01);
  }
}
scores.length=0;
advance(2);use("shot");use("shot");
advance(106);
assert.deepEqual(scores,["1 / 1"]);
assert.deepEqual(messages,["Swish!"]);
// A hit is counted only once, and input after the ball is gone never scores.
use("rally");use("rally");
assert.deepEqual(scores,["1 / 1","1 / 1"]);
advance(32);use("rally");
assert.equal(scores.length,2);
advance(78);
use("rally");assert.match(messages.at(-1),/Too early/);
advance(96);use("rally");
assert.equal(scores.at(-1),"0 / 1");
advance(130);use("shot");
advance(110);
assert.equal(scores.at(-1),"1 / 2");
console.log("PASS: gym batching, free throws, early, late and repeated returns");
