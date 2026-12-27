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
const h=(x,z)=>270+x/50+z/40+Math.floor(Math.abs(x+z)/60);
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
assert(ctx.biggest<=512,"a single call must not sort a whole hillside");
assert(largest<100000,"placement and painting must share the same idle budget");
console.log("PASS horizon order, map bytes, quality settings and slices", {largest,sort:ctx.biggest,slices});
