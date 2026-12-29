// node tests/street-manhole.cjs [high]
// Check contact with the actual road surface across round lids and rectangular drains.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const sites=[[-1037,-324.7],[-996.63,-1105.76],[-1105.64,-522.44],
  [310.85,-347.48],[971.92,-636.92],[-625.97,-892.31]];
const drains=[[166.31,-1179.82],[-111.1,155.64],[735.58,-629.91]];
const low=process.argv[2]!=="high";
const src=fs.readFileSync(require.resolve("../kit-street.js"),"utf8");
function section(from,to){
  const i=src.indexOf(from),j=src.indexOf(to,i);
  assert(i>0&&j>i);return src.slice(i,j);
}
const fit=Function("window","G","R","flush","put",`
  const T=window.THREE,UP=new T.Vector3(0,1,0),_n=new T.Vector3(),_q=new T.Quaternion(),_y=new T.Quaternion();
  const API={flush:0},cnt=()=>{},holes={add(){}},yawOf=Math.atan2,road=R.vehH,surf=R.surfaceH;
  ${section("function* decals()","function* covers()")}
  ${section("function* settle(list)","API.flush=0")}
  return {decals,settle};
`);
async function main(){
  const w=await require("./_campus.cjs")({low,mountSports:true,before:[
    "building-geometry.js","sports-pad.js","mountain-terrain.js","pond-terrain.js",
    "parking-917.js","parking-220.js","engineering-falls.js","road-survey.js",
    "survey-data.js","survey.js","road-east-details.js","road-engineering-details.js","road-wear.js"]});
  const R=w.Roads,T=w.THREE,slots=[],placed=[];
  assert(R.ready&&!R.error);
  const {decals,settle}=fit(w,w.__g,R,(id,x,z,yaw,rx,rz,kind,o={})=>{
    if(id==="manhole-round"&&sites.some(([a,b])=>Math.hypot(x-a,z-b)<.8)||
       id==="gully"&&drains.some(([a,b])=>Math.hypot(x-a,z-b)<1.02))slots.push({id,x,z,yaw,rx,rz,kind,...o});
  },(id,x,y,z,o)=>placed.push({id,x,y,z,s:o.s,q:new T.Quaternion().fromArray(o.q)}));
  for(const _ of decals()){}
  for(const _ of settle(slots)){}
  assert.equal(placed.length,sites.length+drains.length);
  const road=[];
  R.root.updateMatrixWorld(true);
  R.root.traverse(o=>{
    if(o.isMesh&&/^roads-(asphalt|sidewalk|plain|walkway-)/.test(o.name))road.push([o,new T.Box3().setFromObject(o)]);
  });
  const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),p=new T.Vector3();
  for(const [id,list] of [["manhole-round",sites],["gully",drains]]){
    const drain=id==="gully",points=[];
    if(drain){
      // The frame is 420 by 840 mm, scaled to its original road marking.
      for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)points.push([.21*i/4,.42*j/4]);
    }else{
      points.push([0,0]);
      for(const radius of [.386,.5])for(let i=0;i<32;i++){
        const angle=i*Math.PI/16;
        points.push([radius*Math.cos(angle),radius*Math.sin(angle)]);
      }
    }
    let misses=0,max=0;
    for(const [a,b] of list){
      const m=placed.find(q=>q.id===id&&Math.hypot(a-q.x,b-q.z)<(drain?1.02:.8));assert(m,"missing "+[a,b]);
      if(drain){
        const edge=R.roadAt(m.x,m.z);
        assert(edge&&Math.abs(edge.half-edge.dist-.23)<.09,"moved away from kerb at "+[a,b]);
      }
      const targets=road.filter(([o,s])=>(drain||o.name==="roads-asphalt")&&
        m.x>=s.min.x-.6&&m.x<=s.max.x+.6&&m.z>=s.min.z-.6&&m.z<=s.max.z+.6).map(([o])=>o);
      for(const [dx,dz] of points){
        p.set(dx,0,dz).multiplyScalar(m.s||1).applyQuaternion(m.q);
        const y=p.y+m.y;
        p.set(p.x+m.x,y+1,p.z+m.z);ray.set(p,down);
        const hit=ray.intersectObjects(targets,false)[0];
        if(!hit)misses++;else max=Math.max(max,Math.abs(y-hit.point.y));
      }
    }
    console.log(low?"low":"high",id,list.length*points.length,"samples",misses,"unsupported, max gap",max);
    assert.equal(misses,0);assert(max<.018);
  }
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
