// node tests/street-road-samples.cjs
// A street fixture may be off the asphalt. It needs the nearest sample,
// then its own projection and side rule, even when roadAt would return null.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const roads=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const street=fs.readFileSync(require.resolve("../kit-street.js"),"utf8");
const slice=(src,start,end)=>{
  const a=src.indexOf(start),b=src.indexOf(end,a);assert(a>=0&&b>a);return src.slice(a,b);
};
const lines=[[-1,-28,1,0,56],[1,-28,1,0,56],[-24,-24,0,1,48],[36,9,0,0,1]];
const CH=lines.map(([z,x,dx,dz,n],i)=>({i,S:Array.from({length:n+1},(_,k)=>({
  x:x+dx*k,z:z+dz*k,nx:-dz,nz:dx,s:k,a:{h:2+i,major:!i}
}))}));
const impl=slice(street,"  // 가장 가까운 차도.","  const FLUSH=");
const init=Function("R","CH","return function*(){"+impl+";return roadNear;}();");
const take=it=>{let n=0;for(;;){const a=it.next();if(a.done)return {near:a.value,yields:n};n++;}};
const old=take(init({},CH)); // mixed cache with an older road script
const find=Function("CH",slice(roads,"const sampleColumns=","function at(c,s)")+";return nearestSample;")(CH);
const call=roads.match(/API\.nearestRoadVertex=([^;]+);/);
const R=call?Function("nearestSample","return "+call[1])(find):null;
let queries=0;
const api=R?{nearestRoadVertex(...a){queries++;return R(...a);}}:{};
const shared=take(init(api,CH));
assert.equal(shared.yields,0,"the street kit built a second index over all road chains");
for(const x of [-50,-28,-24,-18,-12,-.5,0,1,9,12,14,24,30,50]){
  for(const z of [-36,-24,-12,-1,0,1,12,24,35,36,100]){
    for(const d of [1,2,5,12,20,45]){
      const a=old.near(x,z,d),b=shared.near(x,z,d);
      assert.deepEqual(b,a);
      if(b)assert.equal(b.c,a.c);
    }
  }
}
assert.equal(queries,14*11*6);
assert.equal(shared.near(0,0,1),null,"maximum distance is exclusive");
assert.equal(shared.near(0,0,2).c,CH[0],"tie order at the origin");
assert.equal(shared.near(500,500),null,"no stale sample after a hit");
console.log("PASS road samples",queries,old.yields,shared.yields);
