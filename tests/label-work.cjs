// node tests/label-work.cjs
// Run the production building timer and verify the real campus labels without a GPU.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const THREE=require("../three.min.js"),campus=require("../campus.json");
const source=fs.readFileSync(require.resolve("../ui-options.js"),"utf8");
const timers=[],noop=()=>{},world={
 document:{readyState:"loading",addEventListener:noop},localStorage:{getItem:()=>null},
 addEventListener:noop,setInterval:(fn,ms)=>{if(ms===400)timers.push(fn);},setTimeout:noop,clearTimeout:noop
};
world.window=world;
vm.runInNewContext(source,world);
assert.equal(timers.length,1);
const tick=timers[0],opt=world.UIOpt;
let traversals=0,writes=0;
function sprite(){
 const s=new THREE.Sprite();s.layers.enable(3);
 const go=s.traverse;s.traverse=function(f){traversals++;go.call(s,f);};
 let value=s.layers.mask;
 Object.defineProperty(s.layers,"mask",{get(){return value;},set(v){writes++;value=v;}});
 return s;
}
const list=campus.b.filter(b=>b.in&&b.n&&!b.wingOf).map(b=>({c:b.c,labelS:sprite()}));
const [x,z]=list[0].c,P={x,z};
world.__g={P,NAMED:list};
function verify(){
 const mode=opt.get("lbBuilding"),radius=opt.get("lbNear");
 for(const b of list){
  const hidden=mode==="off"||(mode==="near"&&Math.hypot(P.x-b.c[0],P.z-b.c[1])>radius);
  assert.equal(b.labelS.layers.mask,hidden?1<<30:9);
 }
}
const costs=[];
for(const mode of ["near","off","on"]){
 opt.set("lbBuilding",mode);verify();
 traversals=writes=0;
 for(let i=0;i<25;i++)tick();
 costs.push([mode,traversals,writes]);verify();
}
console.log(list.length,"labels, 25 ticks, traversals and writes",costs);
opt.set("lbNear",150);opt.set("lbBuilding","near");
for(const p of list){P.x=p.c[0];P.z=p.c[1];tick();verify();}
P.x=x;P.z=z;
const pair={c:[x+150,z],labelS:sprite()};
list.push(pair);tick();verify();P.x-=0.01;tick();verify();
opt.set("lbNear",250);verify();opt.set("lbBuilding","off");verify();
pair.labelS=sprite();tick();verify();
const child=sprite();pair.labelS.add(child);tick();
assert.equal(child.layers.mask,1<<30);
opt.set("lbBuilding","on");verify();
assert.equal(child.layers.mask,9);
for(const [mode,t,w] of costs)assert.equal(t+w,0,mode+" kept updating unchanged labels");
