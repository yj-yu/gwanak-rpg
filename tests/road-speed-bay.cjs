// node tests/road-speed-bay.cjs [--high]
// Check the rendered limit signs against the actual parking and lane stripes.
// Use the centre of the 30 cell (column 2 of 4), not a chosen decal offset.
"use strict";
const assert=require("node:assert/strict");
(async()=>{
  const low=!process.argv.includes("--high");
  const w=await require("./_campus.cjs")({low,before:["building-geometry.js","sports-pad.js","mountain-terrain.js","pond-terrain.js","parking-917.js","parking-220.js","engineering-falls.js","road-survey.js","survey-data.js","survey.js","road-east-details.js","road-engineering-details.js","road-wear.js"],mountSports:true});
  const R=w.Roads,T=w.THREE;assert(R.ready&&!R.error);
  R.root.updateMatrixWorld(true);
  const find=name=>{const meshes=[];R.root.traverse(o=>{if(o.isMesh&&o.name===name)meshes.push(o);});return meshes;};
  const decals=find("roads-decal"),paint=find("roads-plain");
  assert(decals.length&&paint.length);
  for(const [x,z,name] of [[265.52,322.97,"13"],[73.827,510.126,"377"]]){
    const vertices=[],v=new T.Vector3();
    for(const o of decals){
      const {index,attributes:{position:p,uv}}=o.geometry;
      for(let i=0;i<index.count;i+=3){
        // Corners lie exactly on shared cell borders. Classify by the triangle centre.
        const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
        const u=(uv.getX(a)+uv.getX(b)+uv.getX(c))/3;
        if(u<=.5||u>=.75||uv.getY(a)+uv.getY(b)+uv.getY(c)<=1.5)continue;
        for(const k of [a,b,c]){
          v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld);
          if(Math.hypot(v.x-x,v.z-z)<5)vertices.push(v.clone());
        }
      }
    }
    assert(vertices.length>=4,name+" missing 30");
    const center=new T.Box3().setFromPoints(vertices).getCenter(v);
    assert(Math.abs(center.y-R.surfaceH(center.x,center.z))<.08,name+" height");
    assert(Math.hypot(center.x-x,center.z-z)<(name==="13"?1.5:.05),name+" moved too far");
    assert(!R.bayAt(center.x,center.z),name+" parking");
    const tri=new T.Triangle(),near=new T.Vector3();
    const level=center.y;center.y=0;
    let dist=10;
    for(const o of paint){
      const {index,attributes:{position:p}}=o.geometry;
      const point=(q,i)=>q.fromBufferAttribute(p,index.getX(i)).applyMatrix4(o.matrixWorld);
      for(let i=0;i<index.count;i+=3){
        const a=point(tri.a,i);
        if(Math.abs(a.x-center.x)>16||Math.abs(a.z-center.z)>16||Math.abs(a.y-level)>2)continue;
        point(tri.b,i+1);point(tri.c,i+2);
        tri.a.y=tri.b.y=tri.c.y=0;
        tri.closestPointToPoint(center,near);
        const d=near.distanceTo(center);
        if(d<dist)dist=d;
      }
    }
    // Atlas radius 100 px, stroke width 14 px, 256 px cell on a 2.4 m quad.
    const gap=dist-107/256*2.4;
    if(name==="13")assert(dist<2,"missing parking paint");
    assert(gap>.08,name+" road paint overlaps 30, gap "+gap);
    console.log("PASS",name,center.x,center.z,gap);
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
