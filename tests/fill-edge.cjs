// node tests/fill-edge.cjs
// The parking mesh is extended on the south by a second asphalt polygon
// from zone 7. PlacementFix checks roads but cannot see the zone decal.
"use strict";
const assert=require("node:assert/strict"),T=require("../three.min.js"),fs=require("node:fs");
const {lot}=require("../fill.js");
const src=fs.readFileSync(require.resolve("../fill.js"),"utf8");
const i=src.indexOf("function lot(G)"),j=src.indexOf("    const ok=window.PlacementFix",i);
assert(i>0&&j>i);
const build=Function("LOT","G","T","MOBILE",`
const ST={},API={},setInterval=()=>{},CampusCars={place(){}};
let points;
const window={AssetLib:{near(x,z,r,fn){points=fn();}}};
${src.slice(i,j)}return bl;});}lot(G);return points;`);
const surfaces=[lot.poly,...require("../dressing/src/z07.json").ground.filter(r=>r.t==="asphalt").map(r=>r.p)];
function edge([x,z],P){
  let d=Infinity,inside=false;
  for(let i=0,j=P.length-1;i<P.length;j=i++){
    const [a,b]=P[j],[c,e]=P[i],u=c-a,v=e-b;
    if((b>z)!==(e>z)&&x<a+u*(z-b)/v)inside=!inside;
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
    d=Math.min(d,Math.hypot(x-a-t*u,z-b-t*v));
  }
  return inside?-d:d;
}
for(const mobile of [false,true]){
  const p=build(lot,{hAt:()=>43,scene:new T.Scene()},T,mobile);
  const bad=p.filter(x=>surfaces.some(a=>edge(x,a)<.7));
  assert.equal(bad.length,0,"shrubs on asphalt "+JSON.stringify(bad));
  assert.equal(p.length,54);
  for(let i=0;i<p.length;i++)for(let j=0;j<i;j++){
    assert(Math.hypot(p[i][0]-p[j][0],p[i][1]-p[j][1])>1.2);
  }
}
console.log("OK 102 lot perimeter follows the adjoining asphalt edge, both planting patterns");
