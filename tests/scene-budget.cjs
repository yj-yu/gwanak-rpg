// node tests/scene-budget.cjs
// Run the production memory pass, including the time consumed before geometry.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const block=src.slice(src.indexOf("const built="),src.indexOf("API.stats="));
function create(scene){
  return new Function("T","G",`
    const document={hidden:false},requestAnimationFrame=()=>{},window={},gl={isContextLost:()=>false};
    const filling=false,LEAN=true,on=k=>k==="geo",V={q:[]},foldQ=[],still=()=>true;
    const visits=[],attrs=[],API={squeeze:g=>visits.push(g.tag)},lookA=a=>{if(a)attrs.push(a);};
    const now=()=>time,boot=()=>warm,unload=()=>{},ease=()=>{time+=cost;};
    let fast=false,warm=false,early=0,offN=0,arrS=0,arrB=0,time=5000,cost;
    ${block}
    calm=10;
    return {visits,attrs,go(other=0,loading=false){cost=other;warm=loading;turn();},budget(ms){time+=ms;},
      size:()=>list.length,done:()=>!list.length,getRound:()=>round};
  `)(T,{scene});
}
function check(){
  const root=new T.Scene(),expected=[],attrs=[];
  let reads=0,step=.01;
  const h=create(root);
  function add(parent,i){
    const o=new T.Object3D(),g={tag:i,attributes:{position:{count:20},normal:{}},index:{}};
    if(i%39===0){o.isInstancedMesh=true;o.instanceMatrix={};o.instanceColor={};}
    Object.defineProperty(o,"geometry",{get(){reads++;h.budget(step);return g;}});
    parent.add(o);expected.push(i);attrs.push(g.attributes.position,g.attributes.normal,g.index);
    if(o.isInstancedMesh)attrs.push(o.instanceMatrix,o.instanceColor);
    return o;
  }
  for(let i=0;i<96;i++){
    const parent=new T.Group();root.add(parent);
    for(let j=0;j<50;j++)add(parent,50*i+j);
  }
  // StaticBatch hides its GPU-only group from normal traversals.
  const batches=new T.Group();root.add(batches);batches.traverse=()=>{};
  const hidden=new T.Object3D();batches.add(hidden);
  Object.defineProperty(hidden,"geometry",{get(){throw Error("inspected GPU-only group");}});
  h.go(2);
  console.log("geometry reads when other work spent the budget",reads,"held slots",h.size());
  assert.equal(reads,0);assert(!h.done());
  for(const [start,limit] of [[false,150],[true,1600]]){
    const begin=reads;h.go(0,start);
    assert(reads>begin&&reads-begin<=limit+1,"honor the remaining time");
  }
  step=0;
  const count=h.visits.length;h.go();assert(h.visits.length-count<=1500);
  let turns=0,depth=h.size();
  while(!h.done()&&++turns<30){h.go();depth=Math.max(depth,h.size());}
  assert(h.done()&&depth<20);assert.deepEqual(h.visits,expected);assert.deepEqual(h.attrs,attrs);
  console.log("PASS",expected.length,"meshes, attributes",attrs.length,"retained slots at frame boundaries",depth);
  h.go();assert.equal(h.getRound(),1);
  h.budget(3500);h.go();assert.equal(h.getRound(),2);
  // The player moves and the group is replaced between frames.
  root.clear();expected.length=attrs.length=0;add(root,9999);
  for(let i=0;i<30&&!h.done();i++)h.go();
  assert(h.done());h.visits.length=h.attrs.length=0;
  h.budget(3500);h.go();
  assert.deepEqual(h.visits,expected);assert.deepEqual(h.attrs,attrs);
}
check();
