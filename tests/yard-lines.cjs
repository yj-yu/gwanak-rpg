// node tests/yard-lines.cjs
// Segments progress monotonically along both axes. A run may visit the same
// bin twice in a row, but it cannot leave a bin and then come back.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const i=src.indexOf("class Lines"),j=src.indexOf("const WALL=",i);
assert(i>=0&&j>i);
let sets=0;
const key=(x,z)=>x*8192+z;
const Lines=Function("Set","key",`
 const {floor,max,min,hypot,abs}=Math;
 ${src.slice(i,j)}
 return Lines;
`)(class extends Set{constructor(){super();sets++;}},key);
const map=new Lines(8),reference=new Map();
function add(a,b,w,id){
  map.add(a,b,w,id);
  const steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8));
  const bins=new Set();
  for(let t=0;t<=steps;t++){
    const xy=a.map((v,k)=>Math.floor((v+(b[k]-v)*t/steps)/8));
    bins.add(key(...xy));
  }
  for(const k of bins){
    if(!reference.has(k))reference.set(k,[]);
    reference.get(k).push(id);
  }
}
add([0,0],[0,0],2,"point");
add([-6,4],[-4,4],3,"first");
add([-6,6],[-4,6],2,"second");
add([-8,8],[-7.5,8],0,"short");
for(const x of [-1,1])for(const z of [-1,1]){
  add([x*83,z*47],[-x*94,-z*68],0,"slope"+x+z);
  add([x*48,z*40],[-x*48,z*40],1,"row"+x+z);
}
assert.deepEqual([...map.m.keys()],[...reference.keys()]);
for(const [k,row] of map.m)assert.deepEqual(row.map(v=>v.o),reference.get(k));
assert.equal(map.near(-5,5,1),null,"open radius");
assert.deepEqual(map.near(-5,5,2),{x:-5,z:4,d:1,tx:1,tz:0,w:3,o:"first"});
assert.equal(map.near(0,0,1).o,"point");
assert.equal(map.near(500,800,16),null);
assert.equal(sets,0,"temporary set per segment");
console.log("PASS yard line bins, all windings, strict distance and placement order");
