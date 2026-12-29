// node tests/road-query.cjs
// Major-road checks and ordinary vehicle checks must use a single sample.
// A sidewalk overrides both even where a crossing also occupies the cell.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const a=source.indexOf("API.isRoad="),b=source.indexOf("API.trafficCalming=",a);
assert(a>0&&b>a);
let samples=0;
const r=Function("ras","const API={};"+source.slice(a,b)+"return API;")((x,z)=>{
  samples++;assert.equal(z,1.25);return x;
});
for(let mask=0;mask<256;mask++){
  const foot=!!(mask&4);
  assert.equal(r.isRoad(mask,1.25),!!(mask&1)&&!foot);
  assert.equal(r.isRoad(mask,1.25,false),!!(mask&1)&&!foot);
  assert.equal(r.isRoad(mask,1.25,true),!!(mask&2)&&!foot);
  assert.equal(r.isSidewalk(mask,1.25),foot);
  assert.equal(r.isCrosswalk(mask,1.25),!!(mask&8));
}
console.log("road samples",samples);
assert.equal(samples,5*256);

// One bucket per occupied cell. Keeping a two-element array for every
// road sample leaves thousands of extra objects alive for the whole game.
const from=source.indexOf("const sampleColumns="),until=source.indexOf("function at(c,s)",from);
assert(from>0&&until>from);
const chain=(id,z)=>({id,S:Array.from({length:73},(_,i)=>
  ({x:i-36,z,nx:0,nz:1,s:i,a:{id,k:i}}))});
const chains=[chain(0,-1),chain(1,1),chain(2,1)];
const {near,grid}=Function("CH",source.slice(from,until)+
    "return {near:nearestSample,grid:sampleColumns};")(chains);
function check(n,id,k,s,d,side){
  assert.equal(n.c,chains[id]);assert.equal(n.k,k);assert.equal(n.a,n.c.S[k].a);
  assert.equal(n.s,s);assert.equal(n.d,d);assert.equal(n.side,side);
}
for(const x of [-35.25,-24.25,-23.75,-12.25,-11.75,-.25,.25,11.75,12.25,23.75,24.25,35.75]){
  const s=x+36,k=Math.floor(s);
  check(near(x,0,3),0,k,s,1,1);
  check(near(x,0,3,c=>c.id!==0),1,k,s,1,-1);
  check(near(x,0,3,(c,i)=>c.id===2&&i===k+1),2,k,s,1,-1);
  check(near(x,0,3,null,(c,i)=>c.id===1&&i===k),1,k,s,1,-1);
}
check(near(-37,-1,2),0,0,0,1,1);
check(near(37,1,2),1,71,72,1,1);
assert.equal(near(0,0,1),null);
assert.equal(near(0,0,3,null,()=>false),null);
assert.equal(near(999,999,9),null);
let pairs=0;
for(const col of grid.values())for(const cell of col.values())
  for(const v of cell)if(Array.isArray(v))pairs++;
console.log("sample pair arrays",pairs);
assert.equal(pairs,0,"road index retained a nested array per sample");
