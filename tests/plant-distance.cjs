// node tests/plant-distance.cjs
// The planting grid may return a long trail well beyond the current verge.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const source=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
let expensive=0;
const math=Object.create(Math);
math.hypot=(a,b)=>{expensive++;return Math.hypot(a,b);};
const distance=Function("Math",source.slice(source.indexOf("const segd="),source.indexOf("const pip="))+"\nreturn segd;")(math);
function check(x,z,a,b,bound){
  const u=b[0]-a[0],v=b[1]-a[1],len=u*u+v*v;
  let t=len?((x-a[0])*u+(z-a[1])*v)/len:0;
  t=t<0?0:t>1?1:t;
  const d=Math.hypot(x-a[0]-u*t,z-a[1]-v*t);
  const found=distance(x,z,a,b,bound);
  assert.equal(Math.min(bound,found),Math.min(bound,d));
  assert.equal(found<bound,d<bound);
}
for(const [x,z] of [[1,8],[-16,0],[6,0],[0,-7]]){
  check(x,z,[2,0],[-1,-1],.8);
  check(x,z,[-1,-1],[2,0],.8);
}
assert.equal(expensive,0,"out-of-range segments still use the full distance calculation");
for(const a of [[0,0],[-3,5],[2,-8]])for(const b of [[0,0],[1,0],[-3,5],[2,-8]])
  for(const d of [0,.28,1,1.1,2.6,4])
    for(let x=-9;x<=9;x+=.5)for(let z=-8;z<=8;z+=.5)check(x,z,a,b,d);
assert(expensive>0);
console.log("PASS exact wall, trail and stream cutoffs including endpoints and zero-length edges");
