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
  const meshes=[],walks=[],root=R._dbg.root;
  root.updateWorldMatrix(true,true);
  root.traverse(m=>{
    if(m.name==="roads-asphalt"&&m.isMesh&&!m.isInstancedMesh)meshes.push(m);
    if(m.name==="roads-sidewalk"&&m.isMesh&&!m.isInstancedMesh)walks.push(m);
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
  // Just beyond the south abutment the west pavement starts again.
  // Compare its rendered top and the outer parking strip with the centre.
  let bay=0,edge=0,path=0,seen=0;
  for(const s of [56.5,57.5,58.25,59.5,60.75,61.5,62.5,63.5,64,65]){
    const mid=R.groundHeight(...at(s,0));
    for(const d of [5,5.5,5.75,6.65,7.2,7.65]){
      const walk=d>6;
      if(walk&&s<L+.5)continue;
      const [x,z]=at(s,d);
      ray.ray.origin.set(x,mid+3,z);
      const top=ray.intersectObjects(walk?walks:meshes,false)[0]?.point.y;
      assert(Number.isFinite(top),"missing approach surface "+[s,d]);
      edge=Math.max(edge,Math.abs(R.groundHeight(x,z)-mid));
      if(walk){path=Math.max(path,Math.abs(top-mid-.2));seen++;}
      else bay=Math.max(bay,Math.abs(top-mid-.05));
    }
  }
  console.log("south approach ground, asphalt, walk (mm)",...[edge,bay,path].map(h=>Math.round(h*1000)));
  assert(seen===18&&edge<.06&&bay<.06&&path<.08,"west pavement dips towards court A");
})().catch(e=>{console.error(e);process.exitCode=1;});
