// node tests/lexicon-tree.cjs
// Use the gate path node selected in the campus start scene, including
// both load orders for road grading and the full tree model.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js"),d=require("../campus.json");
const src=fs.readFileSync(require.resolve("../lexicon.js"),"utf8");
const gate=d.poi.find(a=>a.n==="서울대정문").c;
const park=d.a.find(a=>a.n==="서울대 정문 예술 공원").p;
function inside(x,z){
  let odd=false;
  for(let i=0,j=park.length-1;i<park.length;j=i++){
    const [a,b]=park[i],[c,e]=park[j];
    if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)odd=!odd;
  }
  return odd;
}
const ground=(x,z)=>.02*x-.05*z+8;
function run(order){
  const scene=new T.Scene(),treeList=new Map(),delayed=[],callbacks=[];
  const G={scene,P:{},GATE:gate,NODES:[[-132.34327075027616,-418.7730830011045]],BYDONG:new Map(),
    freeSpot:(x,z)=>[x,z],dayIdx:()=>1,hAt:(x,z)=>ground(x,z)-1.2};
  const trees={set:(k,v)=>treeList.set(k,v)};
  const roads={ready:order==="ready",off:order==="off",whenReady:f=>callbacks.push(f)};
  if(roads.ready)roads.groundHeight=ground;
  const w={__g:G,THREE:T,RPGX:{_story:{}},RPG:{_:{}},__rpg:{started:true},Roads:roads,
    Trees:order==="late"?null:order==="off"?{off:true}:trees,
    MiniGames:{spot(){}},GameMenu:{_lexicon:true}};
  const doc={querySelector:()=>null,getElementById:()=>({hidden:true})};
  new Function("window","document","setTimeout","addEventListener",src)(w,doc,f=>delayed.push(f),()=>{});
  const l=w.Lexicon,{c:[x,z],g}=l.TREE;
  for(let i=0;i<16;i++)assert(inside(x+.8*Math.cos(i*Math.PI/8),z+.8*Math.sin(i*Math.PI/8)),"keep the trunk inside the gate park");
  assert(Math.hypot(gate[0]-x,gate[1]-z)<=110);
  if(order==="roads"||order==="late"){
    roads.ready=true;roads.groundHeight=ground;
    for(const f of callbacks)f(roads);
    if(order==="late"){w.Trees=trees;for(const f of delayed.splice(0))f();}
  }
  const y=order==="off"?G.hAt(x,z):ground(x,z);
  assert.deepEqual(g.position.toArray(),[x,y,z]);
  if(order!=="off"){
    const rows=treeList.get("lexicon");assert.equal(rows.length,1);
    const t=rows[0];assert.deepEqual([t.x,t.y,t.z,t.h,t.w,t.sp],[x,y-.05,z,11.5,10.5,"zelkova"]);
  }else assert.equal(treeList.size,0);
  G.P={x:x+2,z:z+3};assert.match(l.find().hint,/느티나무/);
  G.P={x:x+10,z};assert.equal(l.find(),null);
  G.P={x,z,riding:true};assert.equal(l.find(),null);
  G.P={x,z};l.S.treeDay=1;assert.equal(l.find(),null);
}
for(const order of ["ready","roads","late","off"])run(order);
console.log("PASS gate tree, ground, model and resting spot");
