// node tests/parking-131.cjs [high]
// Use both parking directions and the outside of the jitter range, even when
// a space is unoccupied for a particular camera route.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const a=src.indexOf("const AXLES="),b=src.indexOf("function park(g)",a);
const row=require("../dressing/z12.json").carRows.find(([x,z])=>x===-482&&z===9370);
assert(a>0&&b>a&&row);
(async()=>{
  const low=process.argv[2]!=="high",w=await require("./_campus.cjs")({low});
  const R=w.Roads,T=w.THREE;
  assert(R.ready&&R.terrain&&!R.error);
  const {parkedPose,AXLES}=Function("R",src.slice(a,b)+"return {parkedPose,AXLES};")(R);
  const [ax,az,bx,bz,yaw,n]=row;
  assert.equal(n,9);
  let worst=0,tilt=0,poses=0;
  for(let i=0;i<n;i++){
    const f=i/(n-1),x0=(ax+(bx-ax)*f)/10,z0=(az+(bz-az)*f)/10;
    assert(!R.isRoad(x0,z0)&&!R.isSidewalk(x0,z0)&&!R.isCrosswalk(x0,z0));
    for(const id of ["g_sedan","g_large","g_suv","g_kei"])for(const turn of [0,180]){
      const [rear,front,half]=AXLES[id];
      for(const dx of [-.475,0,.475])for(const dz of [-.525,0,.525])for(const angle of [-1.5,1.5]){
        const x=x0+dx,z=z0+dz,p=parkedPose(x,z,null,yaw+turn+angle,id);
        const rot=new T.Euler(p.rx,p.ry,p.rz,"YXZ");
        tilt=Math.max(tilt,Math.hypot(p.rx,p.rz));
        for(const u of [-half,half])for(const v of [-rear,front]){
          const c=new T.Vector3(u,0,v).applyEuler(rot);
          worst=Math.max(worst,Math.abs(c.y+p.y-R.groundHeight(x+c.x,z+c.z)));
        }
        poses++;
      }
    }
  }
  console.log(low?"low":"high",poses,"poses, max wheel difference",Math.round(worst*1000),"mm, tilt",+(tilt*180/Math.PI).toFixed(2));
  assert(worst<.055&&tilt<.174,"parking space on the embankment");
  // Four concrete plinths behind 131 stand at the uphill end of this bank.
  // Each corner of the 98 x 42 cm pad must remain on the ground.
  let gap=-Infinity,lip=Infinity;
  for(const [x,z,y,top] of [[-41.281,956.644,92.45,92.71],[-40.006,956.529,92.58,92.85],[-38.731,956.414,92.72,92.99],[-37.456,956.299,92.85,93.11]]){
    for(const dx of [-.49,0,.49])for(const dz of [-.21,0,.21]){
      const surface=R.groundHeight(x+dx*.996+dz*.09,z-dx*.09+dz*.996);
      gap=Math.max(gap,y-surface);lip=Math.min(lip,top-surface);
    }
  }
  console.log("plinth depth and clearance (mm)",Math.round(-gap*1000),Math.round(lip*1000));
  assert(gap<.005&&lip>=0,"exposed plinth or buried condenser on the south wall");
  const bld=w.__g.BYDONG.get("131");
  assert(Math.abs(bld.ground-89.609)<.01);
  for(let i=0;i<=32;i++){
    const x=-44.9+2.1*i/32,z=933.8+22.7*i/32;
    assert(R.groundHeight(x,z)>bld.ground-.3,"exposed foundation on the west wall");
  }
  for(const [z,y] of [[937,87.85],[947,88.38],[956,88.87]])
    assert(Math.abs(R.surfaceH(-64,z)-y)<.025,"service road grade");
})().catch(e=>{console.error(e);process.exitCode=1;});
