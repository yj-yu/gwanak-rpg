// node tests/footway-rocks.cjs
// Fit a real, quantized, two-material model on either side of path 764.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const source=read("assets.js"),spec=require("../models/manifest.json").nature;
const ctx={console,URL,ArrayBuffer,TextDecoder,setTimeout,clearTimeout,Blob,performance,
  Request,Headers,Response,AbortController,ProgressEvent:class{},fetch(req){
    assert(new URL(req.url||req).protocol==="data:");
    return fetch(req);
  }};
ctx.window=ctx.self=ctx;
vm.createContext(ctx);
for(const f of ["three.min.js","gltf-loader.js"])vm.runInContext(read(f),ctx);
const T=ctx.THREE;
const code=(start,end)=>{
  const a=source.indexOf(start),b=source.indexOf(end,a);
  assert(a>=0&&b>a,start);return source.slice(a,b);
};
(async()=>{
  const file="rock_largeA",raw=read("models/"+spec.dir+file+".json");
  const {scene:o}=await new T.GLTFLoader().parseAsync(raw,"");
  o.userData.fname=file;
  const fit=new Function("T",code("  const fit=(o,v)=>","  const ents=Object.entries(man)")+"return fit;")(T);
  const model=fit(o,spec);
  const {fitBoulders,glbInstanced}=new Function("T",code("function fitBoulders(","/* ───────── GLB 교체")+"return {fitBoulders,glbInstanced};")(T);
  const rock=[-109.66589,26.4,-431.75757,.53,2.44];
  const placements=[rock,[rock[0]-9,27,rock[2],-.35,2.44],[rock[0],27,rock[2],1.11,.33]];
  const batches=[];
  glbInstanced(new T.Scene(),model,placements,false,batches);
  assert.equal(batches.length,2);
  const originals=batches.map(m=>m.instanceMatrix.array.slice());
  vm.runInContext(read("road-survey.js"),ctx);
  const html=read("index.html");
  const a=html.indexOf("const walkwayWidths="),b=html.indexOf("window.CampusWalkways=",a);
  assert(a>=0&&b>a);ctx.RW={};
  vm.runInContext(html.slice(a,html.indexOf(";",b)+1),ctx);
  const ways=require("../campus.json").r,walk=ctx.CampusWalkways;
  const [[x,z],[u,v]]=ways[764].p,half=walk.width(ways[764],764)/2;
  assert.equal(walk.pavedSurface(ways[764],764),"paving_stones");
  const away=(a,b)=>Math.abs((a-x)*(v-z)-(b-z)*(u-x))/Math.hypot(u-x,v-z);
  // Ordinary footpaths are absent from the traffic mask.
  const roads={blocked(){return false;}};
  assert(!roads.blocked(rock[0],rock[2],1.2));
  const p=new T.Vector3(),m=new T.Matrix4();
  function gap(){
    let reach=Infinity;
    for(const part of batches){
      const a=part.geometry.attributes.position;
      part.getMatrixAt(0,m);
      for(let j=0;j<a.count;j++){
        p.fromBufferAttribute(a,j).applyMatrix4(m);
        reach=Math.min(reach,away(p.x,p.z)-half);
      }
    }
    return reach;
  }
  assert(gap()<0,"centre-only check lets the outside edge cover paving");
  fitBoulders(roads,model,placements,batches,1.2,ways,walk);
  assert(gap()>0,"keep the entire path clear");
  for(const [j,b] of batches.entries()){
    b.getMatrixAt(0,m);
    const scale=m.elements[5]/originals[j][5];
    assert(scale>.15&&scale<.6,"the boulder must still be visible");
    assert(Math.abs(m.elements[12]-rock[0])<.0001&&Math.abs(m.elements[14]-rock[2])<.0001);
    assert.deepEqual(b.instanceMatrix.array.slice(16),originals[j].slice(16),"small or distant rock moved");
  }
  assert.deepEqual(batches[0].instanceMatrix.array,batches[1].instanceMatrix.array,"two materials stay together");
  const street={blocked(a,b,r){return away(a,b)<half+r;}};
  const nearRoad=[];
  glbInstanced(new T.Scene(),model,placements,false,nearRoad);
  fitBoulders(street,model,placements,nearRoad,1.2,[],walk);
  nearRoad[0].getMatrixAt(0,m);
  assert(m.elements[5]/originals[0][5]<.6,"traffic mask alone protects a street");
  console.log("PASS: full rock footprint clears path 764, material registration and distant placements preserved");
})().catch(e=>{console.error(e);process.exitCode=1;});
