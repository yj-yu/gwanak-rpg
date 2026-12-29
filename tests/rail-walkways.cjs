// node tests/rail-walkways.cjs
// Compare a rail's clearance with a direct scan, including the ignored path
// and both sides of negative cell and tile boundaries.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../kit-rail.js"),"utf8");
const a=src.indexOf("let WALK=null;"),b=src.indexOf("const inLib=",a);
assert(a>0&&b>a);
const build=Function("G","window","Math",src.slice(a,b)+"return {walkways,onWalk,grid:()=>WALK};");
function check(roads,points){
  const width=r=>r.width||2.2,math=Object.create(Math);
  let calls=0;
  math.hypot=(x,z)=>{calls++;return Math.hypot(x,z);};
  const {walkways,onWalk,grid}=build({D:{r:roads}},{CampusWalkways:{width}},math);
  const segments=[];
  for(const [i,r] of roads.entries()){
    if(r.tu||!["footway","path","pedestrian","steps","cycleway","track","service","residential"].includes(r.t))continue;
    const p=r.displayPath||r.p,w=["service","residential"].includes(r.t)?2.6:width(r)/2;
    for(let j=1;j<p.length;j++)segments.push([p[j-1],p[j],w,i]);
  }
  let waits=0;
  for(const _ of walkways())waits++;
  assert.equal(waits,Math.floor(segments.length/80));calls=0;
  let hits=0;
  for(const [x,z,pad,not] of points){
    const expected=segments.some(([a,b,r,i])=>{
      if(i===not)return false;
      const dx=b[0]-a[0],dz=b[1]-a[1],u=x-a[0],v=z-a[1];
      const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(dx*dx+dz*dz||1e-9)));
      return Math.hypot(u-dx*t,v-dz*t)<r+pad;
    });
    assert.equal(onWalk(x,z,pad,not),expected,[x,z,pad,not].join(","));
    if(expected)hits++;
  }
  assert(hits&&hits<points.length);
  return {segments:segments.length,calls,checks:points.length,hits,cells:grid().size||grid().tiles.size};
}
const routes=[
  {t:"footway",p:[[-205,0],[-190,0],[-170,0]],width:2},
  {t:"cycleway",tu:true,p:[[-192,-5],[-192,5]]},
  {t:"steps",p:[[0,0],[1,1]],displayPath:[[180,-192],[191,-192],[191,-192],[207,-192]]},
  {t:"service",p:[[-12,-15],[-12,0]]},{t:"track",p:[[-12,-15],[-12,0]]},
  {t:"primary",p:[[24,0],[28,0]]}
];
check(routes,[[-192,1,0,-1],[-192,.999,0,-1],[-192,0,0,0],[-192,-1,.2,-1],
  [191,-192,0,-1],[192,-192,0,2],[-12,-12,.3,3],[-12,-12,-.3,4],[-9.4,-9,0,-1],
  [0,0,0,-1],[24,0,0,-1],[4096,4096,.3,-1]]);
const roads=require("../campus.json").r;
const points=[];
for(let i=0;i<roads.length;i+=47){
  const [x,z]=roads[i].p[0];
  points.push([x,z,.2,-1],[x+.1,z-.4,-.1,i],[x+3,z+4,.3,-1]);
}
const stats=check(roads,points);console.log(stats);
assert(stats.cells<1000,"avoid a separate local array per 12 m cell");
assert(stats.calls<stats.checks,"reject out-of-reach segments before taking distances");
