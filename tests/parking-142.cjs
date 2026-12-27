// node tests/parking-142.cjs
// Use the real parking builder. Only the texture canvas and the upstream road
// elevation are stubbed. Parking paint and walking heights come from the mesh.
"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm");
const fs=require("node:fs"),path=require("node:path"),T=require("../three.min.js");
const paint=new Proxy({},{get(){return ()=>paint;}});
const g={scene:new T.Scene(),camera:new T.PerspectiveCamera(),buildingAt:()=>null};
const context={THREE:T,location:{search:""},console,URLSearchParams,performance,
  matchMedia:()=>({matches:false}),setInterval(){},document:{createElement:()=>({getContext:()=>paint})},__g:g};
context.window=context;
const load=name=>vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,"..",name),"utf8"),context,{filename:name});
load("retaining-walls.js");
const r=context.RetainingWalls,lot=r.SITES[0];
const ground=(x,z)=>lot.lv(x)+(x>226.7&&z<581 ? .195-.083*(z-577.8) : -1.42);
context.Roads={ready:true,surfaceH:ground};
load("retaining-walls-build.js");
assert.equal(r.error,undefined);
const mesh=g.scene.getObjectByName("rwall-misc"),{position:p,color,normal}=mesh.geometry.attributes;
// The upper corner rises above the stored parking plane. The threshold
// stays flush and the walking surface agrees with both triangles.
const down=new T.Vector3(0,-1,0),ray=new T.Raycaster();
for(const [x,z] of [[231.1,577.8],[232.6,577.93],[231,579.15],[232.45,580.9],[231.05,582.89]]){
  const y=context.Roads.surfaceH(x,z);
  assert(y>ground(x,z)+.005,"hillside pokes through "+[x,z]);
  ray.set(new T.Vector3(x,y+1,z),down);
  const top=ray.intersectObject(mesh,false)[0];
  assert(top&&Math.abs(top.point.y-y)<.0001,"drawn and standing height differ");
}
assert(Math.abs(context.Roads.surfaceH(231.05,582.89)-lot.lv(231.05)-.03)<1e-6);
const white=new T.Color(0xe6e4dc),marks=[],near=(v,t)=>Math.abs(v-t)<.0001;
const point=i=>new T.Vector3().fromBufferAttribute(p,i);
const span=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
for(let i=0;i<p.count;i++){
  if(!near(color.getX(i),white.r)||normal.getY(i)<.95)continue;
  const corners=[0,1,2,3].map(k=>point(i+k));
  for(const {x,y,z} of corners){
    assert(r.onDeck(x,z),"paint leaves deck");
    const clearance=y-context.Roads.surfaceH(x,z);
    assert(clearance>.004&&clearance<.016,"paint off parking surface by "+clearance);
  }
  const [a,b,c,d]=corners;
  assert(near(span(a,b),.12)&&near(span(c,d),.12));
  assert(near(span(b,c),5)&&near(span(a,d),5));
  assert(b.clone().sub(a).cross(c.clone().sub(a)).y>0);
  marks.push(corners);i+=3;
}
assert.equal(marks.length,5);
for(let i=1;i<marks.length;i++)for(let j=0;j<4;j++)
  assert(near(span(marks[i-1][j],marks[i][j]),2.5),"uniform bay width at both ends");
console.log("PASS: four parallel 2.5 m bays on sloping deck, triangles",mesh.geometry.index.count/3);
