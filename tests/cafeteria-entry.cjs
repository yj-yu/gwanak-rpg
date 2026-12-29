// node tests/cafeteria-entry.cjs
// Both the drawn staircase and the foot height must end before the avenue.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js"),D=require("../campus.json");
const src=fs.readFileSync(require.resolve("../zone-arts.js"),"utf8");
const fixture={THREE:T};
Function("window",fs.readFileSync(require.resolve("../building-geometry.js"),"utf8"))(fixture);
function cut(start,end){
  const i=src.indexOf(start),j=src.indexOf(end,i);assert(i>=0&&i<j);
  return src.slice(i,j);
}
const build=Function("footprint","BuildingGeometry","gh","surface","level",`
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),API={},K={},tileUV=()=>[0,0],{quad,acc:Acc}=BuildingGeometry;
  const G={scene:{add(){}}},WoodlandTrees={instances:(kind,trees)=>({kind,trees})};
  const window={Roads:{surfaceH:surface},WoodlandTrees};
  ${cut("function appendRail(","function pip(")}
  ${cut("function segDist(","function offsetPoly(")}
  ${cut("function edgeAt(","\n")}
  ${cut("function along(","\n")}
  ${cut("function shadeK(","\n")}
  ${cut("function box(","\n//")}
  ${cut("function cafeteriaTerrace(","\n/*")}
  const P=clean(footprint),front=0,edge=edgeAt(P,front),at=(w,d)=>along(edge,.5+w/edge.L,d);
  let grove;
  const b={mesh:{attach:o=>{grove=o;}}},A=Acc(),Y0=level??gh(...at(0,0))+2.48;
  cafeteriaTerrace(A,{P,front,b,Y0,FH:4.715});
  return {A,b,Y0,at,grove,edge,segDist,height:API.cafeteriaSteps};
`);
const hall=D.b.find(b=>b.d==="76"),lane=D.r.find(r=>r.t==="service"&&r.p[0][0]===393.5);
const gh=(x,z)=>78.16-.018*(x-409)-.015*(z-152.25);
module.exports=(ground=gh,surface=ground,level)=>build(hall.p,fixture.BuildingGeometry,ground,surface,level);
if(require.main!==module)return;
const {A,b,Y0,at,height}=module.exports();
assert(A.indices.every(i=>Number.isInteger(i)&&i>=0&&i<A.p.length/3));
const g=new T.BufferGeometry();g.setIndex(A.indices);
g.setAttribute("position",new T.Float32BufferAttribute(A.p,3));
const mesh=new T.Mesh(g,new T.MeshBasicMaterial()),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
const floor=(p,y)=>{ray.set(new T.Vector3(p[0],y,p[1]),down);return ray.intersectObject(mesh,false)[0]?.point.y;};
let probes=0;
for(let i=1;i<lane.p.length;i++){
  const [x,z]=lane.p[i-1],[u,v]=lane.p[i],l=Math.hypot(u-x,v-z);
  for(let j=0;j<=24;j++)for(const w of [-2.7,0,2.7]){
    const p=[x+(u-x)*j/24-(v-z)*w/l,z+(v-z)*j/24+(u-x)*w/l];
    assert.equal(height(...p),null,"walk height overrides the service road at "+p);
    assert.equal(floor(p,Y0+3),undefined,"a stair, bank or rail crosses the road at "+p);
    probes++;
  }
}
for(const side of [-1,1])for(const d of [.4,.8,1.05]){
  let last=gh(...at(8.25*side,d));
  for(let i=14;i>=-1;i--){
    const p=at(side*(3.1+.34*(i+.5)),d),y=height(...p);
    assert(y-last>.1&&y-last<.2,"riser "+(y-last));
    assert(Math.abs(floor(p,y+.1)-y)<.003,"tread matches walk height");
    last=y;
  }
  assert(Math.abs(last-Y0-.04)<.001);
}
assert.equal(height(...at(0,1.5)),null);
b.mesh.visible=false;assert.equal(height(...at(0,.8)),null);
b.mesh.visible=true;b.collapsed=true;assert.equal(height(...at(0,.8)),null);
assert(A.p.every(Number.isFinite)&&A.n.every(Number.isFinite));
console.log("PASS road probes",probes,"entry triangles",A.indices.length/3);
