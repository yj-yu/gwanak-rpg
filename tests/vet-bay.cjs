// node tests/vet-bay.cjs [high]
// Raycast the rendered ground between the hospital drive and the exterior stairs.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
require("../fleet-specs.js");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const a=src.indexOf("const AXLES="),b=src.indexOf("function park(g)",a);
assert(a>0&&b>a);
(async()=>{
  const low=process.argv[2]!=="high",w=await require("./_campus.cjs")({low});
  const R=w.Roads,T=w.THREE;
  assert(R.ready&&R.terrain&&!R.error);
  const ground=w.__g.scene.children.find(o=>o.geometry?.type==="PlaneGeometry"&&o.geometry.parameters.width>800);
  assert(ground);
  const bay=require("../dressing/z17.json").cars.find(([x,z])=>x===1825&&z===-7033);
  assert(bay);
  const x=182.1,z=-703.6,model=FleetSpawn.parkedModel(x,z);
  assert.equal(model,"g_large");
  assert(!R.isRoad(x,z)&&!R.isSidewalk(x,z)&&!R.isCrosswalk(x,z));
  const pose=Function("R",src.slice(a,b)+"return parkedPose;")(R)(x,z,null,bay[2],model);
  const rot=new T.Euler(pose.rx,pose.ry,pose.rz,"YXZ"),down=new T.Vector3(0,-1,0);
  const offsets=[];
  // Wheel pivots from the car-mid variant at this spot. The rear axle
  // is slightly narrower than the front in both detail levels.
  for(const [half,along] of [[.7763,-1.33],[.7814,1.51]])for(const side of [-1,1]){
    const p=new T.Vector3(side*half,0,along).applyEuler(rot);
    p.x+=x;p.y+=pose.y;p.z+=z;
    const hit=new T.Raycaster(new T.Vector3(p.x,180,p.z),down).intersectObject(ground,false)[0];
    assert(hit,"ground under axle");
    assert(Math.abs(hit.point.y-R.groundHeight(p.x,p.z))<.002,"rendered ground matches walking height");
    offsets.push(p.y-hit.point.y);
  }
  console.log(low?"low":"high","wheel contact (mm)",offsets.map(d=>Math.round(d*1000)));
  // Keep the drive and staircase on their original grades. The stair base
  // is the northwest return in centralVetHospital, at point(0,.71,1.6).
  assert(Math.abs(R.surfaceH(172,-703)-58.43)<.05,"hospital driveway datum");
  assert(Math.abs(R.groundHeight(186.0482,-701.896)-60.665)<.01,"stair footing");
  assert(offsets.every(d=>Math.abs(d)<.045),"a wheel floats over or cuts into the bank");
  assert(Math.hypot(pose.rx,pose.rz)<.15,"parked on the bank instead of the bay");
})().catch(e=>{console.error(e);process.exitCode=1;});
