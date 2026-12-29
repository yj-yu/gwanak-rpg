// node tests/rail-line.cjs
// Test the depth classification performed by stairs before generating real rails.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../kit-rail.js"),"utf8");
function between(a,b){
  const x=src.indexOf(a),y=src.indexOf(b,x);
  assert(x>=0&&y>x);return src.slice(x,y);
}
const code=between("const pt=(f,t,o)","/* 디딤판:")+
  between("/* 손잡이가 지날 높이:","// 산길 계단인가:");
const start="if(!rock)treads(f);";
const classify=Function(code+"\nlet calls=0;const plot=line;line=(...args)=>{calls++;return plot(...args);};"+
  "\nreturn f=>{"+between(start,"if(f.acro)continue;").slice(start.length)+"return calls;};")();
let cases=0,calls;
for(const widths of [[.7],[.2,.7,.8],[1,.7],[.7,1],[.2,.8,.6,1],[.3,.6,.8],[.71,.71],[.25],[2,2,3]]){
  let t=0;
  const steps=widths.map((d,i)=>({t0:t,t1:t+=d,y:[i*.15,i*.15]}));
  const f={steps,a:[0,0],L:t,ux:1,uz:0,W:2.2};
  calls=classify(f);
  assert.equal(f.deep,steps.map(p=>p.t1-p.t0).sort((a,b)=>a-b)[steps.length>>1]>.7);
  cases++;
}
assert.equal(calls,0,"do not compute a throwaway rail just to classify the steps");
console.log("ok",cases,"stair depths");
