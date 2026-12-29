// node tests/parking-hoam.cjs [high]
// The bank between the parking aisle and Nakseongdae-ro 15-gil must not
// cross the painted bays. Sample the same road surface as the parked cars.
"use strict";
const assert=require("node:assert/strict");
(async()=>{
  const low=process.argv[2]!=="high";
  const {Roads:R}=await require("./_campus.cjs")({low,mountSports:true});
  assert(R.ready&&R.terrain&&!R.error);
  // Origin and direction of the service road in the lot.
  const length=Math.hypot(53.9,8.1),dx=53.9/length,dz=8.1/length;
  const h=(u,v)=>R.groundHeight(729+dx*u-dz*v,-719.7+dz*u+dx*v);
  let steepest=0;
  for(let u=1;u<=67;u++)for(let v=-10;v<=5+.023*u;v++){
    if(u>1)steepest=Math.max(steepest,Math.abs(h(u,v)-h(u-1,v)));
    if(v>-10)steepest=Math.max(steepest,Math.abs(h(u,v)-h(u,v-1)));
  }
  // Along the 1.8 m stop the centre and both ends need the same tangent.
  const at=t=>R.vehH(755.18+.98493*t,-710.57+.17295*t);
  const gap=Math.abs(at(0)-(at(-.9)+at(.9))/2);
  console.log(low?"low":"high",{gap,steepest});
  assert(gap<.015,"wheel stop straddles the bank");
  assert(steepest<.13,"bank runs through the stalls");
  for(const [x,z,y] of [[726.7,-706.4,26.27],[741.4,-703.42,27.21],
    [756.1,-700.45,28.14],[770.81,-697.47,29.15],[785.51,-694.5,30.12],[793.84,-692.81,30.7]])
    assert(Math.abs(R.groundHeight(x,z)-y)<.055,"upper street lost its grade");
  for(const [x,z,a,b] of [[729,-719.7,782.9,-711.6],[782.9,-711.6,784.5,-722.7]]){
    const n=Math.ceil(Math.hypot(a-x,b-z)*4);
    for(let side=-2;side<=2;side++){
      let last;
      for(let i=0;i<=n;i++){
        const px=x+(a-x)*i/n-(b-z)*side/(n/4),pz=z+(b-z)*i/n+(a-x)*side/(n/4);
        const y=R.vehH(px,pz);
        assert(Number.isFinite(y)&&(!i||Math.abs(y-last)<.035),"step in the parking aisle");
        last=y;
      }
    }
  }
  console.log("PASS Ho-Am lot, both parking approaches and the upper road");
})().catch(e=>{console.error(e);process.exitCode=1;});
