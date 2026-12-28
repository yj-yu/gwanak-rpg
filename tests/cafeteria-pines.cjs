// node tests/cafeteria-pines.cjs
// Keep the stair planting off the 5.5 m service lane in front of 76.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const data=require("../campus.json");
const src=fs.readFileSync(require.resolve("../zone-arts.js"),"utf8");
function code(start,end){
  const i=src.indexOf(start),j=src.indexOf(end,i);
  assert(i>0&&j>i);return src.slice(i,j);
}
const sample=Function("footprint","road",`
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  ${code("function segDist(","function offsetPoly(")}
  ${code("function edgeAt(","\n")}
  ${code("function along(","\n")}
  ${code("function cafeteriaTerrace(","\n/*")}
  const P=clean(footprint),front=0;
  const G={scene:{add(){}}},API={},K={},box=()=>{},quad=()=>{},tileUV=()=>[];
  const gh=(x,z)=>.35*x-.12*z,street=(x,z)=>gh(x,z)+.05;
  const WoodlandTrees={instances:(kind,trees)=>({kind,trees})};
  const window={WoodlandTrees,Roads:{surfaceH:street}};
  let grove;
  const b={mesh:{attach:o=>{grove=o;}}};
  cafeteriaTerrace({p:[],n:[]},{P,front,Y0:129,FH:4.715,b});
  const edge=edgeAt(P,front),center=along(edge,.5);
  const pines=grove.trees.map(({x,y,z,height,width})=>{
    const lateral=(x-center[0])*Math.cos(edge.ry)+(z-center[1])*Math.sin(edge.ry);
    const distance=Math.min(...road.slice(1).map((p,i)=>segDist(x,z,road[i],p)));
    return {x,z,height,width,lateral,distance,seat:street(x,z)-y,step:API.cafeteriaSteps(x,z)};
  });
  return {pines,kind:grove.kind};
`);
const lane=data.r.find(r=>r.t==="service"&&r.p.some(([x,z])=>x===421.9&&z===166.2));
assert(lane);
const {pines,kind}=sample(data.b.find(b=>b.d==="76").p,lane.p);
assert.equal(kind,"pine");
assert.deepEqual(pines.map(p=>p.height),[7.8,9.4,8.4,7.8]);
assert.equal(pines.filter(p=>p.lateral>0).length,3);
for(const [i,p] of pines.entries()){
  assert(p.distance>=2.75+1,"pine over the service lane at "+p.x+", "+p.z);
  assert(Math.abs(p.lateral)>12&&p.step===null);
  assert.equal(p.width,p.height*.57);
  assert(Math.abs(p.seat-.08)<1e-6);
  for(const q of pines.slice(0,i))assert(Math.hypot(p.x-q.x,p.z-q.z)>2.7);
}
console.log("PASS cafeteria pine clearance and planting depth");
