// node --expose-gc tests/pad-lifetime.cjs
// The temporary edge weights span the mount and road pass only. Regrading
// later should rebuild the same weights, not retain a second grid forever.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),THREE=require("../three.min.js");
const input=fs.readFileSync(require.resolve("../sports-pad.js"),"utf8");
const i=input.indexOf("function gradeTerrain("),j=input.indexOf("let firstHV",i);
assert(i>0&&j>i);
const src=input.slice(i,j).replace("const H=new Float32Array(pos.count);",
  "pad.work=()=>[weights,drops].filter(Boolean); const H=new Float32Array(pos.count);");
const API={overpassKeep:()=>0,overpassUnder:()=>0},win={};
Function("window","location","THREE",fs.readFileSync(require.resolve("../pond-terrain.js"),"utf8"))(win,{search:"?lm=0"},THREE);
const grade=Function("window","THREE","API",src+"return gradeTerrain;")(win,THREE,API);
const data={bounds:[-32,-32,32,32],hm:{n:9}};
const checks=[],retired=[];
for(const stairs of [false,true]){
  let edges=0;
  const pad={id:"test",bounds:[-10,-10,10,10],edge(x,z){edges++;return Math.hypot(x,z)-7;}};
  if(stairs)pad.dropFraction=(x,z)=>z>0?.25:0;
  grade(data,pad,4,5,3,r=>{pad.drop=2;return r(1,0);},true);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(64,64,8,8));
  pad.mount(ground,()=>12,0);
  assert.equal(pad.work().length,stairs?2:1);
  const count=edges;
  retired.push(...pad.work().map(v=>new WeakRef(v)));
  const dataAt=()=>Array.from(ground.children[0].geometry.attributes.position.array);
  const raw=(x,z)=>20+Math.sin(x*.2)+Math.cos(z*.15);
  pad.resample(raw);
  assert.equal(edges,count,"the first road pass should reuse the mount weights");
  const first=dataAt(),level=pad.heightAt(0,2);
  assert.equal(pad.work().length,0,"grading arrays retained after the road pass");
  for(let k=0;k<100;k++)pad.heightAt(k*.1,1);
  assert.equal(edges,count);
  pad.resample(()=>9);
  assert.notEqual(level,pad.heightAt(0,2));
  pad.resample(raw);
  assert.deepEqual(dataAt(),first);
  assert.equal(pad.heightAt(0,2),level);
  assert.equal(pad.work().length,0);
  checks.push([pad,level]);
}
setImmediate(()=>{
  if(global.gc){
    global.gc();
    assert(retired.every(s=>!s.deref()),"obsolete arrays are still reachable");
  }
  for(const [pad,level] of checks)assert.equal(pad.heightAt(0,2),level);
  console.log("OK pad lifetime, initial road pass, stairs, later regrading and walking heights");
});
