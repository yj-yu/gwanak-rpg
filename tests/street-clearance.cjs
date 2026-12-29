// node tests/street-clearance.cjs
// Roadside placement against a group of existing fixtures and two long rails.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../kit-street.js"),"utf8");
function source(code){
 const from=code.indexOf("  const OTH=new Map()"),to=code.indexOf("  const free=(x,z,r,o)=>",from);
 assert(from>=0&&to>from);
 return Function("Kit","B","Math","return function*(){"+code.slice(from,to)+";return {OTH,clash}}()")
}
function ready(ctor,fams,M=Math){
 const iterator=ctor({families:fams},{street:true,"street-util":true},M);
 let q,n=0;while(!(q=iterator.next()).done)n++;
 return {...q.value,n};
}

const make=source(src);
const parts=[
  {mode:0,box:[-.5,0,-.25,.5,1,.25]},
  {mode:3,box:[]}
];
const f={parts,n:0,on:[],part:[],rows:[],ball:[]};
function add(x,z,l,h,k=0,angle=0,visible=1){
  f.n++;f.on.push(visible);f.part.push(k);
  f.ball.push(x,0,z,1);f.rows.push(x,0,z,0,0,Math.sin(angle/2),0,0,l,h,.5,0);
}
const sites=[];
for(let i=-8;i<=8;i++)for(let j=-6;j<=6;j++){
  const x=i*.75,z=j*1.25;
  add(x,z,1,.8);sites.push([x,z,.5]);
}
add(-16,4,6,1,1);add(20,-4,6,1,1,Math.PI/2);
for(const d of [-2.4,-1.2,0,1.2,2.4]){
  sites.push([-16+d,4,.6],[20,-4-d,.6]);
}
add(31,1,1,.34);add(35,1,1,1,0,0,0);
const e=ready(make,{street:f,"street-util":f});
assert.equal(e.OTH.size,0);assert(!e.clash(0,0,.7));
let calls=0;
const g=ready(make,{yard:f,skipped:{}},{__proto__:Math,hypot(x,z){calls++;return Math.hypot(x,z);}});
assert.equal(g.n,2);
const query=(x,z,r)=>{
  const v=sites.some(([a,b,s])=>Math.hypot(a-x,b-z)<s+r);
  assert.equal(g.clash(x,z,r),v,"wrong overlap at "+[x,z,r]);
};
for(let i=-50;i<=78;i++)for(let j=-24;j<=24;j++)query(i*.45,j*.41,.3);
for(const x of [6.9999999,7,7.0000001])query(x,0,.5);
assert(!g.clash(31,1,.5));assert(!g.clash(35,1,.5));
const prior=calls;
query(8.5,0,.15);
assert.equal(calls,prior,"separate x ranges need no distance calculation");
let values=0;
for(const arr of g.OTH.values()){
  assert(arr.every(Number.isFinite),"the grid should not retain a subarray per sample");
  values+=arr.length;
}
assert.equal(values,sites.length*3);
console.log("PASS fixture positions",sites.length,"distance calculations",calls);
