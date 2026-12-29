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

// Interpolated values are also the error estimates used during splitting.
// A long straight handrail must not search ahead for every sample.
let lookups=0;
const mask=class extends Uint8Array{
  constructor(n){
    super(n);
    return new Proxy(this,{get(a,k){lookups++;return a[k];}});
  }
};
const heights=Function("Uint8Array",code+"\nreturn straight;")(mask);
const flat=Array.from({length:120},(_,i)=>[i*.5,4+i*.25]);
assert.deepEqual(Array.from(heights(flat,.1)),flat.map(q=>q[1]));
assert(lookups<=flat.length*3,"repeated scans for the same endpoint: "+lookups);
for(const [p,t,want] of [
  [[[0,2]],.05,[2]],
  [[[0,1],[1,2],[2,4]],.5,[1,2.5,4]],
  [[[0,1],[1,2],[2,4]],.49,[1,2,4]],
  [[[0,0],[1,.48],[2,1],[3,2.01],[4,3],[6,3]],.05,[0,.5,1,2,3,3]]
])assert.deepEqual(Array.from(heights(p,t)),want);

const trim=Function("R",code+between("function clean(f,P","const bothSides=")+"\nreturn clean;")({
  isRoad:x=>x<1,isSidewalk:x=>x>15,nearAsphalt:x=>x<2,roadCoverage:x=>x<3 ? .25 : 0
});
function row(values){
  const a=values.map(x=>[x,0,1]);a.rail=a.map(([x])=>[x,.02,1]);return a;
}
const f={a:[0,0],ux:1,uz:0,end:[{own:true},{own:true}]};
const P=row([0,1,2,3,5,7,11,16]),Q=trim(f,P);
assert.deepEqual(Array.from(Q),P.slice(3,-1),"do not place posts on a road margin or sidewalk");
assert.deepEqual(Q.rail,P.rail.slice(3,-1));
assert.deepEqual(Q.end,[null,null]);
assert.deepEqual(trim(f,row([5,7,10])).end,f.end);
assert.deepEqual(trim(f,row([0,1,2,3])),[],"no isolated post");
const dorm=trim({...f,wi:955},row([4.51,5.96,7.41,8.86,10.31]));
assert.deepEqual(dorm.map(q=>q[0]),[7.41,8.86,10.31],"leave the concrete walkway outside the dorm clear");
assert.equal(dorm.end[0],null);assert.equal(dorm.end[1],f.end[1]);
assert.deepEqual(trim(f,row([4,8,14.8])).map(p=>p[0]),[4,8],"leave room for the rounded end");
const short={a:[0,0],ux:1,uz:0,L:5,W:2.2,deep:true,steps:[{t0:0,t1:5,y:[1,1]}]};
const support=trim(short,row([2,4]),0);
assert(support.length>=2&&support.every(p=>p[0]>=3&&p[1]===1),"resample the usable part of a short flight");
assert.deepEqual(trim({...short,steps:[{t0:0,t1:2,y:[1,1]}]},row([1.1,1.9]),0),[],"no retry loop over a road");
