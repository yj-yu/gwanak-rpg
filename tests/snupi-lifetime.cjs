// node tests/snupi-lifetime.cjs
// Two indoor scenes own their lights. The same desk geometry, material
// and image may occur on several meshes, including in the other room.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const T=require("../three.min.js"),code=fs.readFileSync(require.resolve("../snupi-lab.js"),"utf8");
const start=code.indexOf("API.open=open;"),end=code.indexOf("API.close=close;",start);
assert(start>0&&end>start);
const queue=new Map(),events=[],released=new Map();
let last=0;
function track(v){
  released.set(v,0);
  v.addEventListener("dispose",()=>released.set(v,released.get(v)+1));
  return v;
}
const texture=track(new T.Texture()),geometry=track(new T.BoxGeometry());
const paints=[new T.MeshBasicMaterial({map:texture}),new T.MeshStandardMaterial({map:texture})].map(track);
const built={},targets=[];
for(const key of ["512","hall"]){
  const scene=new T.Scene(),sun=new T.DirectionalLight();
  sun.castShadow=true;
  targets.push(sun.shadow.map=track(new T.WebGLRenderTarget(1024,1024)));
  scene.add(sun,new T.Mesh(geometry,paints[0]),new T.Mesh(geometry,paints));
  built[key]={scene};
}
const renderer={setSize:(...args)=>events.push(args),renderLists:{dispose:()=>events.push("lists")}};
const host=Function("built","renderer","setTimeout","clearTimeout",`
  let openFlag=true,rafId=0,ov={hidden:false};
  const API={},open=()=>{},K={snd(){}},window={},unbindKeys=()=>{};
  ${code.slice(start,end)}
  return {close,reopen(){openFlag=true;},rooms:()=>Object.keys(built)};
`)(built,renderer,(fn,ms)=>{assert.equal(ms,4000);queue.set(++last,fn);return last;},id=>queue.delete(id));
function flush(){for(const [id,fn] of queue){queue.delete(id);fn();}}
host.close();host.reopen();flush();
assert.deepEqual(events,[],"no work in a reopened room");
assert([...released.values()].every(n=>!n));
host.close();host.reopen();host.close();
assert.equal(host.rooms().length,2);
flush();
for(const t of targets)assert.equal(released.get(t),1,"shadow target");
for(const [item,n] of released)assert.equal(n,1,item.type+" disposed once");
assert.deepEqual(events,["lists",[1,1,false]]);
assert.deepEqual(host.rooms(),[]);
console.log("ok indoor shadows, shared resources and rapid return");
