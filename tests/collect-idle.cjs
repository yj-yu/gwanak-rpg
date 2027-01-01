// node tests/collect-idle.cjs
// Run the actual pickup loop and compass with a controlled clock.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../collect.js"),"utf8");
function part(start,stop){
  const i=src.indexOf(start),j=src.indexOf(stop,i);assert(i>=0 && j>i,start);
  return src.slice(i,j);
}
let reads=0,sets=0,writes=0,t=500,hour=12,pct=0;
const card={hidden:true},el={};
for(const [key,initial] of [["hidden",true],["textContent",""]]){
  let val=initial;
  Object.defineProperty(el,key,{get:()=>val,set:v=>{writes++;val=v;}});
}
const S={claimed:[]},P={x:0,z:0},camera=new T.PerspectiveCamera();
camera.position.set(0,20,20);camera.lookAt(0,0,0);camera.updateMatrixWorld();
const G={P,camera,hourOf:()=>hour,hAt:()=>0};
const EX={ZONES:[["A"],["B"]],zoneOfPt:x=>x<60?0:1,zonePct:()=>pct};
const SEEDS=[[-12,"day"],[6,"night"],[22,"sleep"],[65,"day"],[245,"day"]]
  .map(([x,kind],i)=>({i,id:i,x,z:0,ph:0,zi:EX.zoneOfPt(x),kind}));
class Spatial extends Map{get(k){reads++;return super.get(k);}}
class Logged extends Set{constructor(...a){super(...a);sets++;}}
const run=Function("T","G","EX","SEEDS","S","buckets","$","performance","Set",[
  "const BK=60,R={started:true},zoneTot=[3,2],BALLS=[],got=new Set();",
  part("const bk=","\n"),part("const zoneGot=","\n"),part("const isNight=","\n"),part("const awake=","\n"),
  part("let IM=null,","\n"),part("function nearSeeds(","/*"),part("const has=n=>","\n"),
  part("const ARROW=","function claim("),
  "const pick=s=>{got.add(s.id);chip(true);};",
  "for(const s of SEEDS){let k=bk(s.x,s.z);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(s);}",
  "IM=BM={instanceMatrix:{},setMatrixAt(){}};dummy=new T.Object3D();ready=true;",
  "return {frame,chip,got,visible:()=>[...shown].map(s=>s.i).sort()};"
].join("\n"))(T,G,EX,SEEDS,S,new Spatial(),id=>id==="card"?card:el,{now:()=>t},Logged);
function frame(){t+=500;run.frame();}
frame();
assert.deepEqual(run.visible(),[0]);
assert(!el.hidden && el.textContent.includes("A 0/3"));
for(let i=0;i<10;i++)frame();
assert(el.hidden);
writes=reads=sets=0;
for(let i=0;i<1000;i++)frame();
console.log({reads,sets,writes});
assert.deepEqual([reads,sets,writes],[0,0,0],"idle play rebuilt the same neighbourhood or chip");
hour=21;frame();assert.deepEqual(run.visible(),[0,1]);
pct=50;frame();assert.deepEqual(run.visible(),[0,1,2]);
S.claimed.push(50);frame();assert(!el.hidden && el.textContent.includes("아주 가깝다"));
S.claimed.push(120);frame();assert.match(el.textContent,/6m/);
writes=reads=sets=0;
for(let i=0;i<100;i++)frame();
assert.deepEqual([reads,sets,writes],[0,0,0]);
P.x=6;frame();assert(run.got.has(1));assert.deepEqual(run.visible(),[0,2]);
card.hidden=false;frame();assert(el.hidden);
card.hidden=true;P.x=62;frame();assert.deepEqual(run.visible(),[3]);
assert(!el.hidden && el.textContent.includes("3m") && el.textContent.includes("B"));
P.riding=true;P.x=65;frame();assert(!run.got.has(3));
P.riding=false;frame();assert(run.got.has(3));assert.deepEqual(run.visible(),[]);
P.x=140;frame();assert.match(el.textContent,/105m/);
P.x=240;frame();assert.deepEqual(run.visible(),[4]);
P.inside=true;frame();assert.deepEqual(run.visible(),[]);
P.inside=false;hour=12;P.x=-12;frame();assert(run.got.has(0));assert.deepEqual(run.visible(),[2]);
console.log("PASS distance, night, exploration, nested pickup, travel, interior and compass");
