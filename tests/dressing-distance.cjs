// node tests/dressing-distance.cjs
// Distances decide which side of a walkway receives trees, shrubs or parked cars.
// Measure full distance calls independently of the machine's clock speed.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const source=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
let count=0;
const math=Object.create(Math);
math.hypot=(x,y)=>{count++;return Math.hypot(x,y);};
const a=source.indexOf("const seg="),b=source.indexOf("const box2=",a);
assert(a>=0&&b>a);
const {edge,within:inside}=Function("Math",source.slice(a,b)+
  "return {edge,within};")(math);
const reference=(x,z,a,b)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1e-9)));
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
};
const polies=[[[0,0],[4,0],[4,2],[0,2]],[[599.3,104.7],[602.3,111.1],[605.2,117.6],[608.2,124]],
  [[-1.1,.5],[-1.1,.5],[2,0],[3,4.5],[1,5]],[[0,0]]];
for(const P of polies)for(let i=-16;i<=16;i++)for(let j=-16;j<=16;j++){
  const x=P[0][0]+i/2,z=P[0][1]+j/2;
  const real=P.map((a,t)=>reference(x,z,a,P[(t+1)%P.length])),minimum=Math.min(...real);
  assert.equal(edge(x,z,P),minimum);
  for(const w of [-.1,0,.4,.7,.8,1,1.1,2,3,6]){
    if(w>=0)assert.equal(edge(x,z,P,w),Math.min(minimum,w));
    for(let k=0;k<P.length;k++)assert.equal(inside(x,z,P[k],P[(k+1)%P.length],w),real[k]<w);
  }
}
count=0;
for(let x=50;x<150;x++){
  assert(!inside(x,11,[0,1],[3,4],3));
  assert.equal(edge(x,11,polies[0],3),3);
}
console.log("distant projections",count);
assert.equal(count,0);
