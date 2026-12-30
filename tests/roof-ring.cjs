// node tests/roof-ring.cjs
// Independent two-edge reference for the general, library and southern roof trims.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),campus=require("../campus.json");
const w={},math=Object.create(Math);
let calls=0;
math.hypot=(x,y)=>{calls++;return Math.hypot(x,y);};
Function("window","Math",fs.readFileSync(require.resolve("../building-geometry.js"),"utf8"))(w,math);
const {offsetRaw,cleanRing,ringArea,edgeDist,segDist,pip}=w.BuildingGeometry.footprint;
assert.equal(typeof offsetRaw,"function");
function area(p){
  let a=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];
  return a/2;
}
function reference(p,d){
  const sign=Math.sign(area(p))||1;
  function normal(a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)||1;
    return [-dz/length*sign,dx/length*sign];
  }
  return p.map((b,i)=>{
    const u=normal(p[(i+p.length-1)%p.length],b),v=normal(b,p[(i+1)%p.length]);
    const m=[u[0]+v[0],u[1]+v[1]],l=Math.hypot(...m);
    const [x,z]=l<.001?u:m.map(v=>v/l);
    const k=Math.sign(d)*Math.min(Math.abs(d)/Math.max(.3,x*u[0]+z*u[1]),Math.abs(d)*2.5);
    return [b[0]+x*k,b[1]+z*k];
  });
}
const box=[[0,0],[6,0],[6,4],[0,4]];
assert.deepEqual(cleanRing([...box.slice(0,1),[.05,0],...box.slice(1),[0,.03]]),box);
assert.deepEqual(cleanRing([...box,[0,.05]]),[...box,[0,.05]]);
assert.equal(edgeDist(4,1,box),1);
assert.equal(segDist(3,4,[0,0],[0,0]),5);
assert.equal(segDist(9,4,box[0],box[1]),5);
assert(pip(0,0,box)&&!pip(6,1,box));
const samples=[[],[[0,0]],[[3,3],[7,9]],box,[...box,box[0]],[[1,2],[1,2],[1,5],[2,5],[2,2]],
  ...campus.b.map(b=>b.p).filter(Array.isArray)];
calls=0;
let points=0;
for(const p of samples)for(const q of [p,p.slice().reverse()]){
  assert.equal(ringArea(q),area(q));
  for(const d of [-1.16,0,.35,2.2]){
    const start=calls;
    assert.deepEqual(offsetRaw(q,d),reference(q,d));
    assert.equal(calls-start,q.length*2,"each edge and each miter once");
    points+=q.length;
  }
}
console.log("PASS",samples.length,"rings in both directions,",points,"corners,",calls,"lengths");
