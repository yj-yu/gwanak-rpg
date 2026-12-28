// node tests/footprint-edges.cjs
// The two exterior builders share edge normals when expanding roof outlines.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../building-geometry.js"),"utf8");
const env={calls:0};
new Function("window",src.replace("function outN(a,c,P){","function outN(a,c,P){ window.calls++;"))(env);
const F=env.BuildingGeometry.footprint;
assert(F,"missing shared footprint math");
const {outN,clean,area,frame,offsetPoly}=F;
function expected(P,d){
  return P.map((p,i)=>{
    const a=outN(P[(i+P.length-1)%P.length],p,P),b=outN(p,P[(i+1)%P.length],P);
    let x=a[0]+b[0],z=a[1]+b[1];
    const L=Math.hypot(x,z);
    if(L<.001)[x,z]=a;else{x/=L;z/=L;}
    const scale=Math.min(2.5,Math.max(1,1/Math.max(.35,x*a[0]+z*a[1])));
    return [p[0]+x*d*scale,p[1]+z*d*scale];
  });
}
const rect=[[0,0],[9,0],[9,4],[0,4]];
assert.equal(area(rect),36);assert.equal(area([...rect].reverse()),-36);
assert.deepEqual(frame(rect).at(0,0),[4.5,2]);
assert.deepEqual(offsetPoly([],1),[]);
const lots=require("../campus.json").b.map(b=>b.p);
assert(lots.length>350);
lots.push(rect,[...rect].reverse(),[[0,0],[0,3],[1,2],[1,4],[4,4],[4,0]],[[0,0],[1,0],[0,0],[0,1]]);
for(const polygon of lots){
  const saved=JSON.stringify(polygon);
  const P=clean(polygon);
  if(P.length<3)continue;
  for(const d of [.04,-.25,1]){
    const want=expected(P,d);
    env.calls=0;
    assert.deepEqual(offsetPoly(P,d),want);
    assert.equal(env.calls,P.length,"each wall edge must only be tested once");
  }
  assert.equal(JSON.stringify(polygon),saved);
}
console.log("PASS shared exterior outlines,",lots.length,"footprints");
