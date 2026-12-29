// node tests/road-coverage.cjs
// A curb candidate needs four adjacent road cells, including at the map edge.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const lanes=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const dress=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
function cut(src,a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i+1);
  assert(i>0&&j>i);return src.slice(i,j);
}
const bounds=[-1148.7,-1105.7,-1132.05,-1084.2];
const [X,Z,U,V]=bounds,W=Math.ceil(U-X),H=Math.ceil(V-Z);
const data=Uint8Array.from({length:W*H},(_,k)=>((k*29)^(k>>3))&63);
let calls=0;
const math=Object.create(Math);
math.floor=x=>{calls++;return Math.floor(x);};
const roadMask=require("./road-mask.cjs")(W,H);
for(let i=0;i<data.length;i++)roadMask.stamp(i%W,Math.floor(i/W),data[i]);
const {weigh,older}=Function("G","Math","RAS",`
  const [X0,Z0,X1,Z1]=G.D.bounds,RW_=Math.ceil(X1-X0),RH_=Math.ceil(Z1-Z0),API={},R=API;
  ${cut(lanes,"const ras=(x,z)=>","\n")}
  ${cut(lanes,"API.isRoad=","API.trafficCalming=")}
  ${cut(dress,"const onRoad=","const onWalk=")}
  return {weigh:onRoad,older(){delete R.roadCoverage;}};
`)({D:{bounds}},math,roadMask);
function expected(x,z){
  const i=Math.floor(x-X-.5),j=Math.floor(z-Z-.5),a=x-X-.5-i,b=z-Z-.5-j;
  const test=(i,j)=>+(i>=0&&i<W&&j>=0&&j<H&&(data[j*W+i]&5)===1);
  return (test(i,j)*(1-a)+test(i+1,j)*a)*(1-b)+(test(i,j+1)*(1-a)+test(i+1,j+1)*a)*b;
}
let count=0;
for(let i=-12;i<=(W+2)*6;i++)for(let j=-12;j<=(H+2)*6;j++){
  const x=X+i/6,z=Z+j/6;
  assert.equal(weigh(x,z),expected(x,z));count++;
}
console.log("samples",count,"grid conversions",calls);
assert.equal(calls,count*2,"repeated conversion for the four neighbouring cell centres");
older();
for(const [x,z] of [[X,Z],[U,V],[X+1.9,Z+3.45],[X+.15,Z+5.5]])
  assert.equal(weigh(x,z),expected(x,z));
