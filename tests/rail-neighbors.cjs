// node tests/rail-neighbors.cjs
// Keep the order and strict radius used when clipping adjoining handrails.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../kit-rail.js"),"utf8");
function between(a,b){
  const x=src.indexOf(a),y=src.indexOf(b,x);
  assert(x>=0&&y>x);return src.slice(x,y);
}
let checks=0;
const math=Object.create(Math);
math.hypot=(x,z)=>{checks++;return Math.hypot(x,z);};
const pair=Function("Math",between("function meet(","/* 찻길")+
  "\nreturn function* (fl){"+between("    fl.push(...set);}","  for(const f of fl){yield;const wi=").split("\n").slice(1).join("\n")+"}")(math);
function test(flights){
  const center=f=>[(f.a[0]+f.b[0])/2,(f.a[1]+f.b[1])/2];
  const expected=flights.map(f=>flights.filter(g=>{
    if(f===g)return false;
    const [x,z]=center(f),[u,w]=center(g);
    return Math.hypot(u-x,w-z)<(f.L+g.L)/2+4;
  }).map(p=>p.id));
  checks=0;
  const slices=[...pair(flights)].length;
  for(const [i,f] of flights.entries())assert.deepEqual(f.near.map(p=>p.id),expected[i]);
  return {checks,slices};
}
let id=0;
const make=(a,b)=>({a,b,L:Math.hypot(a[0]-b[0],a[1]-b[1]),id:id++});
const sample=require("../campus.json").r.filter(r=>r.t==="steps"&&!r.tu)
  .flatMap(r=>r.p.slice(1).map((b,i)=>make(r.p[i],b)));
const n=sample.length;
const {checks:count,slices}=test(sample);
console.log({n,all:n*(n-1),count,slices});
assert(count<n*(n-1)/2,"avoid full pairwise distance scans");
assert(slices>0,"return control while building the campus");
test([]);test([make([-1,0],[1,0])]);
test([0,6,6-1e-10,6+1e-10,-6,0].map(x=>make([x-1,0],[x+1,0])));
