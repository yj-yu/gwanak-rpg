// node tests/road-run-search.cjs
// Reconnect kerbs, corners and crossings. Sibling chains and the opposite
// sidewalk can be closer; a tie on the same side keeps the earlier run.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const end=src.indexOf("// 교차로 모서리: 두 갈래");
const start=src.lastIndexOf("const sideRuns=",end),find=src.lastIndexOf("const runEnd=",end);
assert(find>0&&find<end);
const code=src.slice(start>0?start:find,end);
const N=[],runs=[],c={},parallel={},missing={};let reads=0,calls=0;
function add(chain,side,points){
  const ids=points.map(([s,x,z])=>({s,id:N.push([x,z,0])-1}));
  runs.push({get c(){reads++;return chain;},side,ids});return ids;
}
const other=add(parallel,1,[[0,0,0]]);
const left=add(c,-1,[[3,.1,0],[5,.2,0]]);
const a=add(c,1,[[2,0,-2],[5,100,80]]);
const b=add(c,1,[[1,0,2],[7,-95,37]]);
add(c,1,[[1,0,5],[7,0,9]]);
for(let i=0;i<300;i++)add({},1,[[0,0,.2]]);
const math=Object.assign(Object.create(Math),{hypot(...v){calls++;return Math.hypot(...v);}});
const {runEnd,nearRun}=Function("Math","N","RUNS",`
  const runNodes=RUNS;
  ${code}
  return {runEnd,nearRun};
`)(math,N,runs);
reads=0;
assert.equal(runEnd(c,0,true),b[0]);
assert.equal(runEnd(c,0,false),b[1]);
assert.equal(runEnd(c,1,false),left[1]);
assert.equal(runEnd(missing,0,true),null);
assert.equal(nearRun(0,0,2,1,c),null,"radius is exclusive");
assert.equal(nearRun(0,0,9,1,c),a[0].id);
assert.equal(nearRun(0,0,1,-1,c),left[0].id);
assert.equal(nearRun(0,0,1,1,missing),null);
assert.equal(nearRun(0,0,1,0,c),null);
assert.equal(nearRun(0,.2,9,1,c),b[0].id);
assert(reads<10,"do not rescan unrelated chains on each link: "+reads);
assert(calls<10,"do not measure distant points: "+calls);
assert.equal(nearRun(0,0,1,-1,null),other[0].id,"unrestricted search");
console.log("PASS sidewalk search, strict radius, chain, side, ends and ties");
