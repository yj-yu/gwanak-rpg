// node tests/fill-cars.cjs
// Pitch and roll belong to the individual stall, never to the previous car.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const {lot}=require("../fill.js");
const src=fs.readFileSync(require.resolve("../fill.js"),"utf8");
const i=src.indexOf("function lot(G)"),j=src.indexOf("  ST.cars=",i);
assert(i>0&&j>i);
const build=Function("LOT","T","G","window","MOBILE","setInterval",
  "const ST={},API={};"+src.slice(i,j)+"return picks;}return lot(G)");
const pose=Function("window",fs.readFileSync(require.resolve("../vehicle-pose.js"),"utf8"));
for(const mobile of [false,true]){
  let expected;
  for(const mode of ["flat","slope","offline"]){
    let calls=0;
    const h=mode==="slope"?(x,z)=>44+.055*(z-205)+.077*(x+110)+.004*(z-205)*(x+110):()=>44;
    const w=mode==="offline"?{}:{Roads:{ready:true,vehH(x,z){calls++;return h(x,z);},surfaceH:h}};
    pose(w);
    const rows=build(lot,T,{scene:new T.Scene(),hAt:h},w,mobile,()=>{});
    assert.equal(rows.length,mobile?7:13);
    const positions=rows.map(p=>[p.x,p.z,p.ry]);
    expected??=positions;
    assert.deepEqual(positions,expected);
    for(const p of rows){
      const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(p.rx||0,p.ry,p.rz||0,"YXZ"));
      m.setPosition(p.x,p.y,p.z);
      for(const side of [-.8,.8])for(const axle of [-1.3,1.3]){
        const v=new T.Vector3(side,0,axle).applyMatrix4(m);
        assert(Math.abs(v.y-h(v.x,v.z))<.02,"wheel at "+[v.x,v.z]+" off by "+(v.y-h(v.x,v.z)));
      }
    }
    if(mode==="offline")assert.equal(calls,0);
  }
}
console.log("OK 102 lot parked cars on flat and sloped ground + fallback");
