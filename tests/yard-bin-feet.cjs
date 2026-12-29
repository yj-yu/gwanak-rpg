// node tests/yard-bin-feet.cjs
// Replay the measured station directions on sloped ground. A bin's four
// 72 mm feet are at (+/- .215, +/- .215) in tools/blender/kit/yard.py.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const helpers=src.slice(src.indexOf("const hash="),src.indexOf("const low="));
const sort=src.slice(src.indexOf("  sort(x,z,a,o="),src.indexOf("  wheel(x,z,a,o="));
const setup=new Function("G","R","put",`
  const {PI,sin,cos,atan2,hypot,min,max,abs,floor}=Math;
  ${helpers}
  return { ${sort} };
`);
function station(x,z,a,n,surface,terrain=surface){
  const out=[];
  setup({standingHeight:surface},{groundHeight:terrain},(id,p,y,q,o)=>out.push({id,p,y,q,o})).sort(x,z,a,{n});
  assert.equal(out.length,n);
  assert.equal(out[0].id,"sort-gen");assert.equal(out[n-1].id,"sort-pap");
  for(const [i,b] of out.entries()){
    const u=(i-(n-1)/2)*.5;
    assert.equal(b.p,x+u*Math.cos(a));assert.equal(b.q,z-u*Math.sin(a));assert.equal(b.o.yaw,a);
    assert.deepEqual(b.o.tilt,out[0].o.tilt);
    assert(Number.isFinite(b.y));
  }
  return out;
}
for(const [x,z,a,n,h] of [
  [-200.4002,404.0049,1.738223,4,(u,v)=>49.359+.0557*u+.211*v],
  [-3.9134,1450.0895,3.118479,4,(u,v)=>168.864+.134*u-.016*v],
  [-189.8,-528.8,-3.002473,3,(u,v)=>18.81+.153*u+.145*v],
  [49.2098,-205.1573,2.892241,4,(u,v)=>44.454+Math.max(0,u-.063)*.216+.004*v]
]){
  const ground=(p,q)=>h(p-x,q-z);
  for(const {id,p,y,q,o} of station(x,z,a,n,ground)){
    const rot=new T.Quaternion().setFromEuler(new T.Euler(o.tilt[0],a,o.tilt[1],"XZY"));
    for(const u of [-.215,.215])for(const v of [-.215,.215]){
      const d=new T.Vector3(u,0,v).applyQuaternion(rot);
      const gap=y+d.y-ground(p+d.x,q+d.z);
      assert(gap<=.006&&gap>-.06,`${id} near ${x},${z} foot ${u},${v} gap ${gap}`);
    }
  }
}
// Ordinary slopes keep the original fit. A raised walk crossing the row
// must not cause a bin to lean over the kerb or sink into the earth.
const simple=(x,z)=>3+.04*x;
for(const b of station(0,0,0,4,simple))assert(Math.abs(b.y-simple(b.p,b.q))<1e-9);
for(const b of station(0,0,0,4,x=>x<-.55?7:7.2,()=>7)){
  assert.equal(b.y,7.2);assert(b.o.tilt.every(v=>v===0));
}
console.log("PASS bin feet on continuous and changing slopes, original kerb support");
