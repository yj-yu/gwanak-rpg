// node tests/ground-pick-rows.cjs
// Exercise the actual terrain builder, including previously installed pickers.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const i=src.indexOf("if(PCELL&&gm){const t2="),j=src.indexOf("let gStat={};",i);
assert(i>0&&j>i);
const build=Function("T","gm","API","G","PCELL",`
  const GP=gm.geometry.parameters,N=2,X0=0,Z0=0,X1=GP.widthSegments,Z1=GP.heightSegments;
  const PN=N,PNX=N*X1+1,PH=new Float32Array(PNX*(Z1*N+1)),clock=()=>0;
  const SMS={stats:{},cwx:1/N,cwz:1/N};
  const researchGarage=null,garage917=null,practice=null,falls=null,pond=null,formerPool=null,stadium=null,courts=null,sections=null,terrace=null;
  let installTerrain;
  for(const _ of (function*(){${src.slice(i,j)} installTerrain();})()){}
`);
for(const [w,h] of [[10,16],[131,52],[180,180]]){
  const g=new T.PlaneGeometry(w,h,w,h),scene=new T.Scene();
  g.rotateX(-Math.PI/2);g.translate(w/2,0,h/2);
  const p=g.attributes.position;
  for(let z=0;z<=h;z++)for(let x=0;x<=w;x++)p.setY(z*(w+1)+x,Math.sin(x*.23)*Math.cos(z*.64)*2);
  const plane=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));
  scene.add(plane);
  const cells=new Uint8Array(w*h),api={};
  cells[w+2]=1;cells[2*w+2]=1;
  let vertices=0,patches=0,interrupt=false;
  const cast=plane.raycast,vertex=plane.getVertexPosition;
  plane.getVertexPosition=function(...args){vertices++;return vertex.apply(this,args);};
  plane.raycast=function(rc,out){
    if(interrupt)throw Error("cancelled");
    cast.call(this,rc,out);patches++;
  };
  build(T,plane,api,{scene},cells);
  assert(api.terrain);
  const A=new T.Vector3(),B=new T.Vector3(),rc=new T.Raycaster();
  let work=0,reference=0;
  function shoot(x,y,z,dx,dy,dz,full=false){
    const r=g.drawRange,saved={...r};
    A.set(x,y,z).applyMatrix4(plane.matrixWorld);
    B.set(dx,dy,dz).transformDirection(plane.matrixWorld);
    rc.set(A,B);
    const read=hits=>hits.map(k=>[k.distance,k.point.toArray(),k.faceIndex,k.uv?.toArray(),k.normal?.toArray()]);
    const expected=[];
    vertices=0;cast.call(plane,rc,expected);
    const n=vertices;
    api.terrain.raycast(rc,expected);
    vertices=0;const got=[],count=patches;
    plane.raycast(rc,got);
    assert.equal(patches,count+1,"other ground surfaces must always be tested");
    assert.deepEqual(read(got),read(expected));
    assert(got.every(k=>k.object===plane));
    assert.deepEqual(g.drawRange,saved);
    if(full)assert.equal(vertices,n);
    else{work+=vertices;reference+=n;}
  }
  scene.updateMatrixWorld();
  for(const z of [0,.3,1,1.15,1.9999999,2,2.0000001,h/2,h-.1,h,h+.02]){
    shoot(2.3,10,z,0,-1,0);
    shoot(w*.4,8,z,.3,-.7,.65);
    shoot(w*.3,-4,z,-.1,.5,-.34);
  }
  shoot(-10,.05,h/2,1,0,0);
  shoot(-11,17,-10,-1,0,0);
  rc.near=12;rc.far=25;shoot(w*.65,8,h/3,.4,-1,.3);
  rc.near=0;rc.far=Infinity;
  plane.position.set(4,-1,8);plane.rotation.set(.19,.58,-.22);plane.scale.set(1.9,1.8,.65);scene.updateMatrixWorld();
  shoot(w*.74,5,h*.42,.12,-1,.04);
  g.setDrawRange(w*6,12);
  shoot(1.25,4,1.12,0,-1,0,true);
  g.setDrawRange(0,Infinity);
  interrupt=true;assert.throws(()=>plane.raycast(rc,[]),/cancelled/);interrupt=false;
  assert.deepEqual(g.drawRange,{start:0,count:Infinity});
  p.needsUpdate=true;shoot(3.8,4,2.4,0,-1,0,true);
  assert(work<reference*.4,"the original grid is still scanned in full");
  console.log("PASS",w,h,"base triangles",reference/3,work/3);
}
