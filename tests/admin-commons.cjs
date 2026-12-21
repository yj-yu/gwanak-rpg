// node tests/admin-commons.cjs
// Inspect the real building generators on the campus footprints, without a WebGL context.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THREE = require('../three.min.js');
const campus = require('../campus.json');
const script = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const close = (a,b) => assert.ok(Math.abs(a-b)<.0002, a+' != '+b);

// Use the supplied height grid for the sloped run. The terrain mesh splits each
// square along its diagonal, whereas an actor can use the bilinear sample.
function siteHeight(x,z,values=campus.hm.v,mesh=false) {
  const [x0,z0,x1,z1]=campus.bounds,n=campus.hm.n;
  const u=(x-x0)/(x1-x0)*(n-1),v=(z-z0)/(z1-z0)*(n-1);
  const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j,k=j*n+i;
  const a=values[k],b=values[k+n],c=values[k+1],d=values[k+n+1];
  if(mesh)return (s+t<=1 ? a+(c-a)*s+(b-a)*t : d+(b-d)*(1-s)+(c-d)*(1-t))-40;
  return (a*(1-s)+c*s)*(1-t)+(b*(1-s)+d*s)*t-40;
}

function check(mobile,sloped=false) {
  const B = campus.b.filter(b=>b.d==='60').map(b=>{
    const x=b.p.map(q=>q[0]), z=b.p.map(q=>q[1]);
    return {...b,dong:b.d,mesh:new THREE.Mesh(),bb:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]};
  });
  const camera=new THREE.PerspectiveCamera(), scene=new THREE.Scene();
  const height=sloped?siteHeight:()=>65;
  const g={B,camera,scene,D:campus,buildingAt:()=>null,hAt:height,campusHeight:height,hourOf:()=>12,P:{x:0,z:0}};
  const jobs=[],timers=[];
  const paint=new Proxy({},{get:()=>()=>paint});
  const ctx=vm.createContext({Int8Array,Uint8Array,Int16Array,Uint16Array,Float32Array,THREE,__g:g,location:{search:''},innerWidth:mobile?390:1280,innerHeight:800,
    navigator:{userAgent:'node'},performance,URLSearchParams,console,addEventListener(){},
    document:{createElement:()=>({getContext:()=>paint})},
    setTimeout(){},setInterval(fn){timers.push(fn);},BuildQueue:{wrap:(name,fn)=>fn,slices(name,step){jobs.push(step);}}});
  ctx.window=ctx;
  const tick=()=>timers.forEach(fn=>fn());
  camera.position.set(33,80,315);
  for(const file of ['building-geometry.js','facade-opening.js','admin-hall.js'])vm.runInContext(script(file),ctx,{filename:file});
  const a=ctx.AdminHall,b=B[0];
  assert.equal(a.error,undefined);assert.equal(a.ready,true);
  const preview=ctx.BuildingGeometry.shellProfile({d:'60',p:b.p},45,60,height);
  assert(preview);
  const distant=b.mesh.geometry;
  for(const job of jobs)assert(job(Infinity));
  tick();
  const near=b.mesh.geometry;
  assert.notEqual(near,distant);assert.equal(b.fl,5);
  const [A,C,,D]=b.p;
  const LU=Math.hypot(D[0]-A[0],D[1]-A[1]),LW=Math.hypot(C[0]-A[0],C[1]-A[1]);
  const E=A.map((v,i)=>(D[i]-v)/LU),N=A.map((v,i)=>(C[i]-v)/LW);
  const pt=(u,w)=>A.map((v,i)=>v+u*E[i]+w*N[i]);
  const h=(u,w)=>a.floorAt(...pt(u,w)),open=(u,w)=>b.walkThrough(...pt(u,w));
  const center=LU/2,axis=center-18,entry=center+14.4;
  const shell=new THREE.Mesh(near,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  shell.updateMatrixWorld();
  const ray=new THREE.Raycaster();
  const vertical=new THREE.Vector3(0,-1,0);
  const eye=new THREE.Vector3();
  let hits=0,max=0,slope=0;
  function contact(x,z){
    const y=a.floorAt(x,z);
    assert(Number.isFinite(y));
    eye.set(x,y+.6,z);
    ray.set(eye,vertical);
    const q=ray.intersectObject(shell,false)[0];
    assert(q,"no visible ground");
    max=Math.max(max,Math.abs(q.point.y-y));hits++;
    close(q.point.y,y);
  }
  for(const u of [center,entry]){
    let prior=h(u,-6.28),risers=0;
    for(let i=1;i<=137;i++){
      const w=-6.28+i*.05,p=h(u,w);
      assert(open(u,w));
      if(p-prior>.08)risers++;
      assert(Math.abs(p-prior)<.181);
      if(i%4===0)contact(...pt(u,w));
      prior=p;
    }
    assert.equal(risers,4);
    for(let i=0;i<4;i++){
      const w=-2.48+i*.34;
      const rise=h(u,w+.0001)-h(u,w-.0001);
      assert(rise>.08&&rise<=.166);
    }
  }
  assert(!open(entry,1.52)&&!open(center,1.03));
  assert(!open(entry-3.6,.92)&&!open(54.4,11));
  assert(!open(axis,8.24)&&!open(axis,10.98)&&!open(axis,LW-.63));
  assert(open(center,.045)&&open(entry,.04));
  assert.deepEqual(Array.from(b.walkEntry),pt(center,.045));
  assert.deepEqual(Array.from(preview.walkEntry),Array.from(b.walkEntry));
  const ref=campus.r.find(r=>r.tu&&r.p[0][0]===-3.3&&r.p[0][1]===221.9);
  assert(ref);
  const [start,end]=ref.p;
  const len=Math.hypot(end[0]-start[0],end[1]-start[1]);
  let offset=-1,peak;
  for(let u=0;u<85.7;u+=.33)for(let w=-6.335;w<LW+3.2;w+=.21){
    const [x,z]=pt(u,w),p=a.floorAt(x,z);
    for(const pad of [0,.33])assert.equal(preview.walkThrough(x,z,pad),b.walkThrough(x,z,pad));
    if(p==null||w>=0&&!b.walkThrough(x,z))continue;
    if(siteHeight(x,z)-p>offset){offset=siteHeight(x,z)-p;peak=[u,w,offset];}
  }
  if(sloped)assert(offset<=.001,"terrain through paving at "+peak);
  let previous;
  for(let i=0;i<=376;i++){
    const [x,z]=start.map((v,j)=>v+(end[j]-v)*i/376);
    assert(b.walkThrough(x,z,.33),"doorway route at "+i);
    const y=a.floorAt(x,z);
    if(y!=null){
      if(i%5===0)contact(x,z);
      if(previous!=null)slope=Math.max(slope,Math.abs(y-previous)/(len/376));
    }
    previous=y;
  }
  assert(max<.0002&&slope<.15,"walk surface joins both ends of the footway");
  assert(hits>126);
  const [cx,cz]=pt(axis-1.37,10.67);
  const target=new THREE.Vector3(cx,a.floorAt(cx,cz)+1.5,cz);
  for(const angle of [.16,.43,1.17]){
    const dir=new THREE.Vector3(N[0]*Math.cos(angle),Math.sin(angle),N[1]*Math.cos(angle));
    const limit=a.cameraLimit(target,dir.x,dir.z,dir.y,10);
    assert(angle===.16?limit===10:true);
    ray.set(target,dir);ray.far=limit;
    assert.equal(ray.intersectObject(shell,false).length,0);
  }
  ctx.GwanakMode={isSingle:()=>true};
  const left=pt(entry,.54),lobby=pt(center,.06);
  assert(a.atCommons(b,left));assert(!a.atCommons(b,lobby));
  assert(!a.atCommons({},left));
  assert(!a.atCommons(b,pt(entry,LW+1)));
  assert.equal(a.exitAt(b,left),null);assert.equal(a.exitAt(b,null,"exit"),null);
  assert.equal(a.exitAt(b,pt(center,-7.1),"exit"),null);
  for(const [start,id,u,w] of [[left,"exit",center,-.92],[lobby,"lounge",entry,-.515]]){
    const out=a.exitAt(b,start,id);
    assert(out);
    assert(a.floorAt(...out)!=null);
    close(out[0],pt(u,w)[0]);close(out[1],pt(u,w)[1]);
  }
  ctx.GwanakMode.isSingle=()=>false;
  assert.equal(a.exitAt(b,left,"exit"),null);
  b.collapsed=true;
  assert.equal(a.floorAt(cx,cz),null);assert.equal(a.cameraLimit(target,0,0,1,10),10);
  console.log("PASS",mobile?"narrow":"wide",sloped?"slope":"level",near.index.count/3);
}
check(false);
check(true);
check(false,true);

// Apply the production terrain correction as well as testing the original map.
// Only the land-cover image is stubbed. Heights come from the full local grid.
async function withMountains() {
  const paint={drawImage(){},getImageData(){return {data:new Uint8Array(4)};}};
  const world={THREE,innerWidth:1280,innerHeight:800,navigator:{userAgent:'node'},
    document:{createElement:()=>({getContext:()=>paint})},
    Image:class{ naturalWidth=1;naturalHeight=1;async decode(){} },
    async fetch(name){
      const file=path.resolve(__dirname,'..',name);
      const bytes=require('node:zlib').gunzipSync(fs.readFileSync(file));
      return {ok:true,arrayBuffer:async()=>Uint8Array.from(bytes).buffer};
    }};
  world.window=world;
  vm.runInNewContext(script('mountain-terrain.js'),world);
  await world.MountainTerrain.load();
  world.MountainTerrain.applyCampus(campus);
  check(true,true);
}
withMountains().catch(e=>{console.error(e);process.exitCode=1;});
