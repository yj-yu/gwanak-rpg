// node tests/street-parking-space.cjs
// Run the actual occupancy step with the same placement records as CampusCars.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
require("../fleet-specs.js");
const src=fs.readFileSync(require.resolve("../streetscape.js"),"utf8");
const start=src.indexOf("\n",src.indexOf("API.stalls.push(")),end=src.indexOf("  for(const L of LAYERS)if(!L.mesh)",start);
const helpers=src.indexOf("function parkedOverlap("),build=src.indexOf("function* build(");
assert(start>0&&end>start&&build>0);
const choose=Function("lots","LOW","hash","mark","ST",
  (helpers<0?"":src.slice(helpers,build))+"\nreturn (function*(){"+src.slice(start,end)+"\nreturn cars;})();");
const realHash=Function(src.match(/^const hash=.*$/m)[0]+"return hash;")();
const key=(x,z)=>x.toFixed(6)+":"+z.toFixed(6);
function run(lots,low,hash=realHash){
  const st={},reserved=[],seq=choose(lots,low,hash,(x,z)=>reserved.push(key(x,z)),st);
  let steps=0,a=seq.next();
  while(!a.done){steps++;a=seq.next();}
  assert.equal(st.stalls,lots.length);assert.equal(st.cars,a.value.length);
  assert.deepEqual(reserved.sort(),lots.filter(p=>hash(p.x+.5,p.z-.5)<(low?.4:.65)).map(p=>key(p.x,p.z)).sort());
  assert.deepEqual(a.value,lots.filter(p=>a.value.includes(p)));
  if(lots.length>50)assert(steps>=lots.length/32);
  return a.value;
}
const slot=(x,z,ry=0)=>Object.freeze({x,z,ry});
const truck=slot(49.4527876603965,1206.3116690660277,1.4235188475540863);
const suv=slot(49.32304530421669,1207.2937159771814,2.434532142186754);
assert.deepEqual(run([truck,suv],true),[truck],"overlapping stalls on adjacent edges");
const extra=slot(-.25,5.8,Math.PI/2),common=slot(.1,6.2),side=slot(2.6,6.2,Math.PI);
const tier=(x,z)=>x<.5?.51:.1;
for(const low of [true,false])assert.deepEqual(run([extra,side,common],low,tier),[side,common]);

// Independent reference: project the eight corners, without using spatial bins.
function axes(p){const c=Math.cos(p.ry),s=Math.sin(p.ry);return [[c,-s],[s,c]];}
function corners(p){
  const [[ax,az],[bx,bz]]=axes(p),m=FleetSpecs[FleetSpawn.parkedModel(p.x,p.z)],out=[];
  for(const w of [-m.width/2,m.width/2])for(const l of [-m.length/2,m.length/2])
    out.push([p.x+ax*w+bx*l,p.z+az*w+bz*l]);
  return out;
}
function overlap(a,b){
  if(Math.hypot(a.x-b.x,a.z-b.z)>6)return false;
  const A=corners(a),B=corners(b);
  return [...axes(a),...axes(b)].every(([u,v])=>{
    const project=([x,z])=>x*u+z*v,L=A.map(project),R=B.map(project);
    return Math.max(...L)>Math.min(...R)&&Math.max(...R)>Math.min(...L);
  });
}
const lots=Array.from({length:720},(_,i)=>slot((i%30-15)*2.42,((i/30|0)-12)*3.18,i*.39));
const base=run(lots,true),full=run(lots,false);
for(const [arr,limit] of [[base,.4],[full,.65]]){
  assert(arr.length>100);
  for(let i=0;i<arr.length;i++)for(let j=0;j<i;j++)assert(!overlap(arr[i],arr[j]));
  for(const p of lots)if(realHash(p.x+.5,p.z-.5)<limit&&!arr.includes(p))
    assert(arr.some(q=>overlap(p,q)),"a free eligible stall was removed");
}
assert(base.every(p=>full.includes(p)));
assert.deepEqual(run(lots,false),full);
console.log("ok parking corners, model dimensions, tier consistency and original order");
