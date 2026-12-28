// node tests/tennis-deck.cjs [high]
// The western bays used to pull the parked cars down towards the court.
"use strict";
const assert=require("node:assert/strict");
(async()=>{
  const low=process.argv[2]!=="high";
  const {Roads:R,SportsPads:S,THREE:T}=await require("./_campus.cjs")({low,mountSports:true});
  assert(R.ready&&R.tennisBridge&&!R.error);
  const [a,b]=S.overpass.bridge,L=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
  const at=(s,d)=>[a[0]+s*ux-d*uz,a[1]+s*uz+d*ux];
  const meshes=[],root=R._dbg.root;
  root.updateWorldMatrix(true,true);
  root.traverse(m=>{
    if(m.name==="roads-asphalt"&&m.isMesh&&!m.isInstancedMesh)meshes.push(m);
  });
  assert(meshes.length);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,8);
  let ground=0,drawn=0,gap=0,lower=0;
  for(const s of [7,12,16,24,30,36,40,44,46,48,49,50,52,53]){
    const mid=R.vehH(...at(s,0));
    assert(Math.abs(mid-(65.91+s*.0726))<.055,"centre grade "+s);
    for(const d of [-5.75,-5,-4,0,4,5,5.75]){
      const [x,z]=at(s,d),h=R.vehH(x,z);
      ray.ray.origin.set(x,mid+3,z);
      const top=ray.intersectObjects(meshes,false)[0]?.point.y;
      assert(Number.isFinite(top),"missing asphalt "+[s,d]);
      ground=Math.max(ground,Math.abs(h-mid));
      drawn=Math.max(drawn,Math.abs(top-mid));
      gap=Math.max(gap,Math.abs(top-h));
      const floor=R.tennisBridge.walkHeight(x,z,62.56);
      lower=Math.max(lower,Math.abs(floor-62.56));
      assert.equal(R.tennisBridge.walkHeight(x,z,mid),undefined);
    }
  }
  console.log(low?"low":"high","deck, asphalt, mismatch, underpass (mm)",
    ...[ground,drawn,gap,lower].map(v=>Math.round(v*1000)));
  assert(ground<.06&&drawn<.06,"parking strip sinks towards the court");
  assert(gap<.05,"wheel contact does not match asphalt");
  assert(lower<.01,"court floor moved");
})().catch(e=>{console.error(e);process.exitCode=1;});
