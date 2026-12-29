// node tests/trail-colors.cjs
// Run the actual trail builders, including a removed tree and rock in the middle.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
function section(file,a,b){
  const s=fs.readFileSync(require.resolve("../"+file),"utf8"),i=s.indexOf(a),j=s.indexOf(b,i);
  assert(i>=0&&j>i,a);
  return s.slice(i,j);
}
const K=Function("T","const K={};"+section("nature-kit.js","K.cellInstancer=","K.traceStreamSteps=")+"return K;")(T);
const G={camera:{position:new T.Vector3()}},road={EngTowers:{inDoorWalk:x=>x===2}};
const root=new T.Group(),kind=i=>[i/11,i/13,i/17];
let season=1;
Object.assign(K,{season:()=>season,rng:()=>()=>.5,rockGeo:()=>new T.BufferGeometry(),
  treeColor:(sp,r,c)=>c.fromArray(kind(sp+season))});
const trees=[],rocks=[];
for(let i=1;i<=5;i++){
  trees.push({x:i,z:1,r:0,kind:i,s:1});
  rocks.push({x:i,z:3,y:10,r:0,s:[1,1,1],c:kind(10+i)});
}
const run=Function("T","K","G","root","window","TREES","ROCKS",`
  const mLeaf=new T.MeshBasicMaterial(),WoodlandTrees={geometry:K.rockGeo,material:()=>mLeaf};
  const MOB=true,LOW=true,gH=()=>20,rr=()=>.5,bb=[0,0,50,50];
  return (function*(){
    ${section("trails.js","const C1=new T.Color(),tc=K.rng(99);","// 숲 지붕 파내기")}
    ${section("trails.js","let lastSea=K.season();","tick();API._tick=")}
    return {CIT,CIR,imT,imR,tick};
  })();
`);
const job=run(T,K,G,root,road,trees,rocks);
let result;do{result=job.next();}while(!result.done);
const {CIT,CIR,imT,imR,tick}=result.value;
for(season of [1,3,2]){
  tick();
  for(const [im,group,offset] of [[imT,CIT,season],[imR,CIR,10]]){
    assert.equal(im.count,4);
    const colors=im.instanceColor.array,poses=im.instanceMatrix.array;
    for(const [n,id] of [1,3,4,5].entries()){
      assert.equal(poses[16*n+12],id);
      assert.deepEqual(colors.slice(3*n,3*n+3),Float32Array.from(kind(id+offset)));
    }
    assert.equal(group.items.filter(it=>Array.isArray(it.c)||ArrayBuffer.isView(it.c)).length,0,
      "separate RGB allocation for every trail item");
  }
}
console.log("PASS trail colors, entrance filtering and season changes");
