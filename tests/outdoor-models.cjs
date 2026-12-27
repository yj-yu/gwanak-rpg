// node tests/outdoor-models.cjs
// Exercise the actual asset placement block without loading character models.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const assets=fs.readFileSync(require.resolve("../assets.js"),"utf8");
const manifest=require("../models/manifest.json");
function section(begin,end){
  const i=assets.indexOf(begin),j=assets.indexOf(end,i);
  assert(i>=0&&j>i,begin);return assets.slice(i,j);
}
const draw=new Function("G","API","GLB","window","setTimeout","glbInstanced",
  section("function polyline(","// Fitting by height")+
  "const scene=G.scene,route=polyline(G.busPts);let seed=613;"+
  "const rnd=()=>{seed=seed*16807%2147483647;return (seed-1)/2147483646;};"+
  section("  const NAT=GLB.nature","  // 출처 표기 (CC0")+"return ()=>seed;");
const packs={};
for(const family of ["city","nature"]){
  const byName={};
  for(const file of manifest[family].files){
    const model=file.split(".")[0];byName[model]={model,family};
  }
  packs[family]={byName};
}
const raw=(x,z)=>.03*x-.018*z;
const ground=(x,z)=>raw(x,z)+7;
const top=(x,z)=>ground(x,z)+.2;
function check(mode){
  const jobs=[],items=[],labels=[];
  const api={spots:{},propDoor:()=>({x:3,z:4,nx:0,nz:1})};
  const w={Roads:{ready:mode==="ready",off:mode==="off",error:mode==="error"?"failed":null,
    groundHeight:ground,surfaceH:top,blocked:x=>x>100}};
  if(mode==="absent")delete w.Roads;
  const g={scene:{add(o){labels.push(o);}},buildingAt:()=>false,hAt:raw,standingHeight:top,NAMED:[{}],
    makeLabel:()=>({scale:{multiplyScalar(){}},position:{set(x,y,z){this.xyz=[x,y,z];}}}),
    GATE:[-237.8,-398.1],busPts:[[-230.2,-423.9],[-220.2,-394.6],[-212.5,-346.5],[-201.8,-287.9],[-198.4,-268.3],
      [-170,880],[250,910],[440,200],[110,-50],[-230.2,-423.9]]};
  const put=(scene,object,rows)=>{
    for(const p of rows)items.push([object.model,object.family,...p]);
    return rows.length;
  };
  const readSeed=draw(g,api,packs,w,f=>jobs.push(f),put);
  assert.equal(api.spots.trail.length,1);
  if(mode==="late"){
    assert.equal(items.length,0,"decorations built against the old hillside");
    assert.equal(labels.length,0);assert.equal(jobs.length,1);
    jobs.shift()();assert.equal(jobs.length,1);
    w.Roads.ready=true;jobs.shift()();
  }
  assert.equal(jobs.length,0);assert.equal(readSeed(),613);
  const ready=mode==="late"||mode==="ready";
  assert.equal(api.construction.length,2);assert.equal(api.stats.kenney.traffic_light,2);
  assert(items.length>100);assert.equal(labels.length,1);
  const found=new Set();
  for(const [model,family,x,y,z] of items){
    const plant=family==="nature"&&model!=="sign";
    const pad=model==="rock_largeA"?.2:0;
    const height=ready?plant?ground:top:raw;
    assert(Math.abs(y+pad-height(x,z))<1e-6,model+" misplaced by "+(y+pad-height(x,z)));
    if(plant&&ready)assert(x<=100);
    if(model==="sign"){
      assert.deepEqual([x,z],api.spots.trail[0]);assert.deepEqual(labels[0].position.xyz,[x,y+4,z]);
    }
    found.add(model);
  }
  for(const name of ["sign","flower_redA","rock_largeA","traffic-light","construction-fence"])assert(found.has(name),name);
  const lights=items.filter(p=>p[0]==="traffic-light");
  assert.equal(lights.length,2);
  // The main gate point of interest is west of both carriageways.
  // A signal belongs on each sidewalk of road 333.
  assert(lights.every(p=>Math.abs(p[2]<-217?p[2]+224.10:p[2]+208.89)<.05));
  assert(lights.some(p=>p[2]<-217)&&lights.some(p=>p[2]>-217));
  const panels=items.filter(p=>p[0]==="construction-fence");
  assert.equal(panels.length,10);
  for(let i=0;i<panels.length;i++){
    const [,,x,y,z,a,s,tilt]=panels[i];
    assert.equal(s,1);
    if(i%5)assert(Math.abs(Math.hypot(x-panels[i-1][2],z-panels[i-1][4])-4)<1e-6);
    for(const side of [-1,1]){
      const d=1.595*side;
      const H=(ready?top:raw)(x+d*Math.sin(a)*Math.cos(tilt),z+d*Math.cos(a)*Math.cos(tilt));
      assert(Math.abs(y-d*Math.sin(tilt)-H)<.001,"fence foot off grade");
    }
  }
  return items;
}
assert.deepEqual(check("late"),check("ready"));
assert.deepEqual(check("off"),check("absent"));
assert.deepEqual(check("error"),check("off"));
console.log("PASS finished roadside heights, trail marker, deterministic late loading and fallbacks");
