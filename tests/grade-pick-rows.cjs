// node tests/grade-pick-rows.cjs
// Compare the actual paved tiles against unrestricted Three raycasts, even on seams.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const i=src.indexOf("if(PCELL&&gm){const t2="),j=src.indexOf("let gStat={};",i);
assert(i>0&&j>i);
const build=Function("T","gm","API","G","PCELL","PN","PH",`
  const GP=gm.geometry.parameters,X0=0,Z0=0,X1=GP.widthSegments,Z1=GP.heightSegments;
  const PNX=PN*X1+1,clock=()=>0,SMS={stats:{},cwx:1/PN,cwz:1/PN};
  const researchGarage=null,garage917=null,practice=null,falls=null,pond=null,formerPool=null,stadium=null,courts=null,sections=API.sections,terrace=null;
  let installTerrain;
  for(const _ of (function*(){${src.slice(i,j)} installTerrain();})()){}
`);
for(const n of [3,6]){
  const w=67,h=37,scene=new T.Scene(),base=new T.PlaneGeometry(w,h,w,h);
  base.rotateX(-Math.PI/2);base.translate(w/2,0,h/2);
  const plane=new T.Mesh(base,new T.MeshBasicMaterial({side:T.DoubleSide}));scene.add(plane);
  const a=new Uint8Array(w*h).fill(1),ph=new Float32Array((w*n+1)*(h*n+1));
  for(let j=0;j<ph.length;j++)ph[j]=Math.sin(j*.003)*.3;
  ph[32*n*(w*n+1)+32*n]=7;
  const tiles=[];
  for(let k=0;k<a.length;k++)if(k%19===3)a[k]=0;
  for(const k of [31,32,w*16+65,33*w+4]){
    a[k]=1;
    const levels=Float32Array.from({length:100},(_,r)=>k===31?1:Math.cos(r*.05));
    tiles[k]={changed:true,levels,offset:0};
  }
  const api={sections:{sub:9,tiles}};
  build(T,plane,api,{scene},a,n,ph);
  const top=api.terrain,pieces=[top,...top.children],p=top.geometry.attributes.position;
  const id=top.geometry.index.array,order=[],original=[];
  // The unsplit surface emits cells in row order, keeping triangle order inside each cell.
  for(let k=0;k<id.length;k+=3){
    const [a,b,c]=[id[k],id[k+1],id[k+2]];
    const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;
    order.push({key:Math.floor(z)*w+Math.floor(x),face:k/3});
  }
  order.sort((a,b)=>a.key-b.key).forEach((q,k)=>original[q.face]=k);
  let count=0,ref=0,total=0;
  for(const mesh of pieces){
    const old=mesh.getVertexPosition;
    mesh.getVertexPosition=function(...args){count++;return old.apply(this,args);};
  }
  const rc=new T.Raycaster(),view=hits=>hits.map(r=>[r.faceIndex,r.distance,r.point.toArray(),r.uv.toArray(),r.normal.toArray()]);
  function probe(x,y,z,dx=0,dy=-1,dz=0,full=false){
    const m=top.matrixWorld,ranges=pieces.map(v=>({...v.geometry.drawRange}));
    rc.set(new T.Vector3(x,y,z).applyMatrix4(m),new T.Vector3(dx,dy,dz).transformDirection(m));
    const expect=[],got=[];
    count=0;
    for(const tile of pieces)T.Mesh.prototype.raycast.call(tile,rc,expect);
    for(const hit of expect)hit.faceIndex=original[hit.faceIndex];
    const all=count;
    count=0;top.raycast(rc,got);
    assert.deepEqual(view(got),view(expect));assert(got.every(h=>h.object===top));
    assert.deepEqual(pieces.map(v=>v.geometry.drawRange),ranges);
    if(full)assert.equal(count,all);
    else{total+=count;ref+=all;}
  }
  for(const z of [0,.2,.95,1,5,16.5,30.2,31.999999,32,32.000001,33.04,36.98,37]){
    probe(32,9,z);probe(65.25,4,z);probe(4.7,-9,z,0,1,0);probe(16,2,z,.86,-.06,.15);
  }
  probe(28,3,31.9,1,0,0);
  top.position.set(3,-11,2);top.rotation.set(0,.23,.27);top.scale.set(.73,1.1,1.7);scene.updateMatrixWorld(true);
  probe(31.5,5,.3);probe(64.01,9,34.6,.03,-1,-.36);
  const geo=top.geometry,{start,count:size}=geo.drawRange;
  geo.setDrawRange(start+6,12);probe(.25,6,.2,0,-1,0,true);geo.setDrawRange(start,size);
  const saved=top.getVertexPosition;
  top.getVertexPosition=()=>{throw Error("test");};
  rc.set(new T.Vector3(.3,4,.3).applyMatrix4(top.matrixWorld),new T.Vector3(0,-1,0).transformDirection(top.matrixWorld));
  assert.throws(()=>top.raycast(rc,[]),/test/);
  top.getVertexPosition=saved;assert.deepEqual(geo.drawRange,{start,count:size});
  p.needsUpdate=true;probe(12.2,8,6.4,0,-1,0,true);
  assert(ref>10000&&total<ref*.3,"paved tiles are scanned in full");
  console.log("PASS",id.BYTES_PER_ELEMENT,"byte indices, triangles",ref/3,total/3);
}
