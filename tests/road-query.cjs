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

// A cell stores just an offset. Neither a cell array nor one array per
// sample should stay alive for the lifetime of the road index.
const from=source.indexOf("const sampleColumns="),until=source.indexOf("function at(c,s)",from);
assert(from>0&&until>from);
const chain=(id,z)=>({id,S:Array.from({length:73},(_,i)=>
  ({x:i-36,z,nx:0,nz:1,s:i,a:{id,k:i}}))});
const chains=[chain(0,-1),chain(1,1),chain(2,1)];
const make=Function("CH",source.slice(from,until)+
    "return {near:nearestSample,grid:sampleColumns};");
const {near,grid}=make(chains);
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
let cells=0;
for(const col of grid.values())for(const head of col.values()){
  assert(Number.isInteger(head)&&head>0,"expected a numeric head per road cell");cells++;
}
assert(cells>0);
// The public array may be reordered after the index is built.
chains.reverse();
const vertex={};
assert.equal(near(.25,0,3,null,null,vertex),vertex);
assert.equal(vertex.c.id,0);assert.equal(vertex.k,36);
// The offset into a three-word record can exceed 16 bits before the
// sample count does. Keep both ends of a crowded cell and their order.
const wide={S:Array.from({length:22000},(_,i)=>({x:i/22000,z:0}))};
const big=make([wide]);let count=0;
big.near(.75,0,2,(c,k)=>{assert.equal(c,wide);assert.equal(k,count++);return false;});
assert.equal(count,wide.S.length);
assert.equal(big.near(.75,0,2,null,null,{}).k,16500);
console.log("road index offsets",cells,"wide samples",count);
