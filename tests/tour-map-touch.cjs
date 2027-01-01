// node tests/tour-map-touch.cjs
// Replay cancellation at the map's pointer handlers. No renderer or network.
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"..","tour.js"),"utf8");
const section=(a,b)=>{
  const first=src.indexOf(a),last=src.indexOf(b,first);
  assert.ok(first>=0 && last>first);
  return src.slice(first,last);
};
const nothing=()=>{};
const ctx={fillRect:nothing,beginPath:nothing,arc:nothing,fill:nothing,stroke:nothing};
const map={getContext:()=>ctx,setPointerCapture:nothing,
  getBoundingClientRect:()=>({left:0,top:0,width:340,height:300})};
const go={disabled:true}, controls={"tg-map":map,"tg-go":go,"tg-zi":{},"tg-zo":{}};
const state={view:{cx:150,cz:420,s:1},guess:null};
const close=Function("$","GEO","G","POS","devicePixelRatio","snd",
  section("function dropGeoMap()","function geoClose()")+
  section("function mapSetup(R)","const geoPts=")+
  "\nmapSetup({}); return dropGeoMap;"
)(id=>controls[id],state,{D:{a:[],r:[]},B:[]},{},2,nothing);
const at=(id,x)=>({pointerId:id,clientX:x,clientY:150});
const before=state.view.s;
for(let i=1;i<=64;i++){
  const e=at(i,100);
  map.onpointerdown(e);
  if(i%2)map.onpointercancel?.(e);
  else map.onlostpointercapture?.(e);
}
assert.equal(state.guess,null);
assert.ok(go.disabled);
map.onpointerdown(at(71,40));map.onpointerdown(at(72,120));
map.onpointermove(at(72,200));
assert.ok(Math.abs(state.view.s-before*2)<1e-8,"stale pointer IDs blocked pinch");
map.onpointerup(at(72,200));map.onpointerup(at(71,40));
assert.equal(state.guess,null);
map.onpointerdown(at(73,170));map.onpointerup(at(73,170));
map.onlostpointercapture?.(at(73,170));
assert.deepEqual(state.guess,[150,420]);
assert.equal(go.disabled,false);
close();
for(const name of ["pointerdown","pointermove","pointerup","pointercancel","lostpointercapture","wheel"])
  assert.equal(map["on"+name],null);
assert.ok(!state.pick&&!state.draw&&!map.width&&!map.height);
console.log("Geo: cancelled contacts, pinch, tap and map disposal OK");
