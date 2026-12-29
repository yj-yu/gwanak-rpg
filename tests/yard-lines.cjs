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
// A closer wall can be found many times during a single search. Do not
// normalize the direction of every temporary match.
{
  let normals=0;
  const source=Function("Math","key",`
    const {floor,max,min,hypot,abs}=Math;
    ${src.slice(i,j)}
    return new Lines(8);
  `)(Object.assign(Object.create(Math),{sqrt(v){normals++;return Math.sqrt(v);}}),key);
  for(let n=0;n<48;n++)source.add([0,n/8],[6,n/8],.5,n);
  assert.deepEqual(source.near(3,6,8),{x:3,z:47/8,d:1/8,tx:1,tz:0,w:.5,o:47});
  assert(source.near(8,17,1)===null);
  assert.equal(normals,1,"only the final tangent is needed");
  source.add([9,9],[9,9],0,"point");
  assert.deepEqual(source.near(9,9,.2),{x:9,z:9,d:0,tx:0,tz:0,w:0,o:"point"});
}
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

// Preserve the ray test on concave shores, polygon boundaries and real map data.
// Far-away furniture must not walk every shoreline vertex.
let reads=0;
const areas=require("../campus.json").a.filter(a=>/water|pond|reservoir|swimming_pool/.test(a.t)&&a.p?.length>2);
areas.push({t:"pond",p:[[0,0],[5,0],[5,5],[3,2],[0,5]]});
const G={buildingAt:()=>false,B:[],D:{r:[],a:areas.map(a=>({t:a.t,p:a.p.map(([x,z])=>({
  get 0(){reads++;return x;},get 1(){reads++;return z;}
}))}))}};
const stop=src.indexOf("function kitBusy(",j);assert(stop>j);
const R={isRoad:()=>false,isCrosswalk:()=>false};
const {bad,inside}=Function("key","G","R","window",`
  const {floor,max,min,hypot,abs}=Math;
  ${src.slice(i,stop)}
  for(const step of index()){}
  return {bad,inside};
`)(key,G,R,{});
reads=0;
assert.equal(bad(5000,5000,.5),false);
assert.equal(reads,0,"unrelated placement scanned water polygons");
for(const a of areas)for(const [x,z] of a.p)for(const d of [-.1,0,.1]){
  const X=x+d,Z=z-d;
  assert.equal(bad(X,Z,.3),areas.some(q=>inside(X,Z,q.p)));
}
R.isRoad=(x,z)=>x===5000.8&&z===5000;
assert(bad(5000,5000,1));
R.isRoad=()=>false;
R.isCrosswalk=(x,z)=>x===5000&&z===4999.2;
assert(bad(5000,5000,1));
assert(!bad(5000,5000,.25));
console.log("PASS water edges, distant shores and offset road probes");
