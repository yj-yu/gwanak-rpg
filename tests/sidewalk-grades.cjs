// node tests/sidewalk-grades.cjs
// Compare optimized sampling with a full profile across each sidewalk.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const code=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const start=code.indexOf("// The smoothed sidewalk width");
const end=code.indexOf("const clampTo=",start);
assert(start>0&&end>start);
const build=Function("RUNS","gH","point","bound","sidewalks",
  "return (function*(){"+code.slice(start,end)+"})();");
const runs=[{pts:[]},{pts:[]},{pts:[]}];
for(let i=0;i<270;i++){
  const side=i%2?1:-1;
  runs[i%3].pts.push({h:2.5,mit:1+i%5*.22,ws:1.2+i%8*.35,
    x:40*i,z:20-i,ux:.6*side,uz:.8*side});
}
const grade=(x,z)=>{
  const i=Math.round(x/40),d=Math.hypot(x-i*40,z-20+i);
  if(i%4===0)return d*.04;
  if(i%4===1)return d*-.11;
  if(i%4===2)return d>6?1:0;
  return d*.02+.2*Math.floor(d);
};
const expected=[],observed=[];
let needed=0,all=0,reads=0;
for(const {pts} of runs)for(const q of pts){
  const a=q.h*q.mit+.20,b=(q.h+q.ws)*q.mit-.08,n=Math.max(2,Math.ceil((b-a)/.8));
  const line=Array.from({length:n+1},(_,j)=>{
    const w=a+(b-a)*j/n;
    return [q.x+q.ux*w,q.z+q.uz*w];
  });
  const heights=line.map(p=>grade(...p));
  const at=heights.findIndex((h,j)=>j&&Math.abs(h-heights[j-1])>.09*(b-a)/n);
  needed+=at<0?n+1:at+1;
  all+=n+1;
  if(at>=0)for(let j=1;j<=n;j++)expected.push([line[j-1],line[j],.065*(b-a)/n]);
}
function bound(a,b,v,list){assert.equal(list,observed);list.push([a,b,v]);}
const steps=build(runs,(x,z)=>{reads++;return grade(x,z);},(x,z)=>[x,z],bound,observed);
assert.equal([...steps].length,3);
assert.deepEqual(observed,expected);
assert(needed<all&&observed.length>0);
assert.equal(reads,needed,"reading beyond the first out-of-range slope");
console.log("PASS sidewalk grade pairs",observed.length,"height samples",reads,"of",all);
