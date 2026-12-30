// node tests/road-kerb-buffer.cjs
// Export both types of curb before the rail, plant and queue readers take them.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
function slice(a,b){
  const i=src.indexOf(a), j=src.indexOf(b,i+1);
  assert(i>=0&&j>i);
  return src.slice(i,j);
}
const {walk,edge,rows}=Function(`
  const API={},edgeStrip=()=>{};
  ${slice("let KERBS=[]","  let prev=null,last=pts[0],along=0;")}}
  ${slice("  function emitEdge(pts){","  for(const [i,pts] of strips.entries()")}
  return {walk:sidewalkStrip,edge:emitEdge,rows:API.kerbs};
`)();
const points=[
  {inX:-11.25,inZ:4.03,outX:-9.25,outZ:2.93,x:-4.8,z:0,ux:-.8,uz:.6,top:.15},
  {inX:17.2,inZ:-3,outX:17.2,outZ:-3,x:3,z:8,ux:1,uz:-0,top:.015}
];
const pair=(q,k)=>[k?q.x:q.inX,k?q.z:q.inZ,q.ux,q.uz,q.top,
  k?0:Math.hypot(q.outX-q.inX,q.outZ-q.inZ)];
const expected=[0,1].map(k=>[k,Float32Array.from(points.flatMap(q=>pair(q,k)))]);
points.flatMap=()=>assert.fail("do not stage a second copy of the kerb samples");
edge([points[0]]);
assert.equal(rows().length,0);
walk(points,true);
edge(points);
points[1].top=0;
assert.deepEqual(rows(),expected);
console.log("PASS kerb buffers, corner width, low lip and trimmed edge");
