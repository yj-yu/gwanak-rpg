// node tests/horizon-slices.cjs
// Exercise both caps on a deterministic slope, without a browser or wall-clock thresholds.
"use strict";
const assert=require("node:assert/strict");
const {createHash}=require("node:crypto");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const THREE=require("../three.min.js");
const source=fs.readFileSync(path.join(__dirname,"..","mountain-horizon.js"),"utf8");
const idle=[],scene=new THREE.Scene(),tier={tier:"high"};
const data={bounds:[-80,-80,80,80],campus:[[[-45,-45],[-45,45],[45,45],[45,-45]]]};
const samples=new Set();
const h=(x,z)=>{
  if(Math.abs(x%20)===10&&Math.abs(z%20)===10){
    const key=x+","+z;
    assert(!samples.has(key),"sample the same grid location only once");
    samples.add(key);
  }
  return 270+x/50+z/40+Math.floor(Math.abs(x+z)/60);
};
let now=0,change,ops=0,largest=0,slices=0;
const math=Object.create(Math);
math.imul=(a,b)=>{ops++;return Math.imul(a,b);};
const ctx=vm.createContext({
  THREE,location:{search:""},URLSearchParams,console,Math:math,
  MountainTerrain:{heightAt:h,landCover:x=>x<100?10:50,bounds:[-2800,-1800,2800,2000],mesh:{},ecology:{uniforms:{}}},
  Forest:{masks:{ok:true},campAt:()=>1,roadAt:()=>30},GFX:tier,
  __g:{D:data,scene,hAt:h,buildingAt:()=>false},
  setInterval(fn){change=fn;},requestIdleCallback(fn){idle.push(fn);},
  performance:{now:()=>now+=.5}
});
ctx.window=ctx;
vm.runInContext(`
  const sort=Array.prototype.sort;
  globalThis.biggest=0;
  Array.prototype.sort=function(...args){
    biggest=Math.max(biggest,this.length);
    return sort.apply(this,args);
  };`,ctx);
vm.runInContext(source,ctx,{filename:"mountain-horizon.js"});
const api=ctx.MountainHorizon;
while(idle.length){
  assert(!api.ready&&!scene.children.length,"do not publish partial rows");
  assert(++slices<5000,"finish even on expired idle deadlines");
  ops=0;
  idle.shift()({timeRemaining:()=>slices%2?0:4});
  largest=Math.max(largest,ops);
}
assert.equal(api.error,undefined);
assert(api.ready);
assert.equal(scene.children.length,2);
const {forest,town}=api;
const digest=createHash("sha256");
for(const [mesh,key] of [[forest,"iN"],[town,"iS"]]){
  for(const k of ["iP",key])digest.update(mesh.geometry.getAttribute(k).array);
  const shader={uniforms:{},vertexShader:"",fragmentShader:""};
  mesh.material.onBeforeCompile(shader);
  digest.update(shader.uniforms[mesh===forest?"gwClump":"gwWin"].value.image.data);
}
const result=digest.digest("hex");
for(const [level,trees,blocks] of [["low",9000,2200],["ultralow",5000,1500],["mid",11000,5000],["high",22000,9000]]){
  tier.tier=level;change();
  assert.equal(forest.geometry.instanceCount,trees);
  assert.equal(town.geometry.instanceCount,blocks);
}
// Baseline instance attributes and both maps before time slicing.
assert.equal(result,"e0768639f55b14d57e9e69ce05ffa550aefd53ef8b1e3970fe02d45bf4c3030f");
console.log("ridge samples",samples.size);
assert(samples.size>0&&samples.size<30000,"skip the non-forest half of the landscape");
assert(ctx.biggest<=512,"a single call must not sort a whole hillside");
assert(largest<100000,"placement and painting must share the same idle budget");
// Once a slot is reused, equal scores must still follow the original map
// order. Compare with an unbounded stable sort, even across the last tie.
const start=source.indexOf("function shortlist("),end=source.indexOf("function* place(",start);
assert(start>=0&&end>start);
const shortlist=new Function(source.slice(start,end)+"return shortlist;")();
function check(limit,total,buckets){
  const picker=shortlist(limit),rows=[],slots=[];
  for(let i=0;i<total;i++){
    const cost=(Math.imul(i,2654435761)>>>0)%buckets-9;
    const eligible=picker.accepts(cost);
    const slot=picker.offer(cost);
    assert.equal(eligible,slot>=0,"precheck must match heap tie and replacement rules");
    assert(slot<limit);if(slot!==-1)slots[slot]=i;
    rows.push({i,cost});
  }
  assert.equal(slots.length,Math.min(limit,total));
  const gen=picker.order();let part=gen.next(),steps=0;
  while(!part.done){steps++;part=gen.next();}
  assert(steps>=Math.floor((Math.min(limit,total)-1)/256));
  assert.deepEqual(Array.from(part.value,k=>slots[k]),rows.sort((a,b)=>a.cost-b.cost).slice(0,limit).map(v=>v.i));
}
for(const size of [0,1,24,33,34,3103])check(33,size,9);
check(1,1200,120);check(200,10000,1);check(9000,28929,111);check(22000,94616,10003);
console.log("PASS horizon order, map bytes, quality settings and slices", {largest,sort:ctx.biggest,slices});
