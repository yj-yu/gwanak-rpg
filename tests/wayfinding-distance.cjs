// node tests/wayfinding-distance.cjs
// Furniture, a sign already placed, a campus landmark and a sports pad
// have different radii. Keep the original open boundary exactly.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const s=fs.readFileSync(require.resolve("../landmarks2.js"),"utf8");
const from=s.indexOf("const LMS="),to=s.indexOf("/* 도형",from);
assert.ok(from>0&&to>from);
let calls=0;
const m=Object.assign(Object.create(Math),{hypot(x,z){calls++;return Math.hypot(x,z);}});
const foreground=[[0,0],[20,0],[5,10]],items=Array.from({length:200},(_,i)=>[i*7-750,300+i]);
const land=[{x:11,z:18}],pad={P:[[40,5],[44,5],[44,7],[40,7]]};
const window={Landmarks:{list:()=>land},SportsPads:{pads:[pad]}};
const {clear,use}=new Function("A","window","Landmarks","SportsPads","inB","bAt","onRoad","Math",
  s.slice(from,to)+"return {clear,use};")({spots:{rack:items,bench:{list:foreground}}},window,window.Landmarks,window.SportsPads,
    ()=>true,x=>x===51,z=>z===52,m);
use(8,-8,1.1);
assert.equal(clear(1.5,0,.9),true);
assert.equal(clear(1.49999,0,.9),false);
assert.equal(clear(20,1.5,.9),true);
assert.equal(clear(20,-1.49,.9),false);
assert.equal(clear(10,-8,.9),true);
assert.equal(clear(8.5,-8,.9),false);
assert.equal(clear(11,23),false);
assert.equal(clear(11,23,1,{lm:5}),true);
assert.equal(clear(11,18,1,{lm:false}),true);
assert.equal(clear(42,6),false);
assert.equal(clear(51,0),false);assert.equal(clear(52,0),false);assert.equal(clear(52,0,1,{road:true}),true);
const refs=[...[...items,...foreground].map(q=>[...q,.6]),[8,-8,1.1]];
calls=0;
for(let i=0;i<1200;i++){
  const x=i*37%410-205,z=i*19%340-9,r=[.8,.9,1.2,1.8][i%4];
  if(x===51||x===52||x>=40&&x<=44&&z>=5&&z<=7)continue;
  const ok=Math.hypot(x-11,z-18)>=6&&!refs.some(([a,b,t])=>Math.hypot(x-a,z-b)<r+t);
  assert.equal(clear(x,z,r),ok,JSON.stringify([x,z,r]));
}
console.log("distance calls",calls);
assert.ok(calls<1000,"distant objects should not require a radial check");
console.log("PASS sign clearance, mixed prop lists and boundary cases");
