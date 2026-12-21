// node tests/library-scale.cjs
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
const length = (p,i,j) => Math.hypot(p.getX(i)-p.getX(j),p.getZ(i)-p.getZ(j));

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

function checkPortico(g,lib,geo){
  const {ck,position:p}=geo.attributes,idx=geo.index;
  let flat=0;
  for(let i=0;i<idx.count;i+=3){
    const a=idx.getX(i);
    if(ck.getX(a)!==15)continue;
    close(p.getY(a),p.getY(idx.getX(i+1)));close(p.getY(a),p.getY(idx.getX(i+2)));
    flat++;
  }
  assert.ok(flat>0,'covered walkway has a horizontal soffit');
  const cols=g.scene.children.find(o=>o.isInstancedMesh&&o.count===lib.stats.cols);
  const mat=new THREE.Matrix4(),pt=new THREE.Vector3();
  let tested=0;
  for(let i=0;i<cols.count;i++){
    cols.getMatrixAt(i,mat);
    if(Math.abs(Math.hypot(mat.elements[0],mat.elements[2])-.95)>.001)continue;
    for(const x of [-.5,0,.5])for(const z of [-.5,0,.5]){
      pt.set(x,0,z).applyMatrix4(mat);
      const level=g.campusHeight(pt.x,pt.z,undefined,true);
      assert.ok(pt.y<=level+.002,'post above terrain at '+pt.x+', '+pt.z);
    }
    tested++;
  }
  assert.ok(tested>=40);
  return tested;
}

function checkPassage(mesh,lib){
  const tn=lib.tunnel;
  // Check the full interior width against the triangles that are actually drawn.
  // On the mountain grid the old centre sample missed a wedge of grass near s=53.
  let last=tn.floorAt(0);
  for(let s=0;s<tn.L;s+=.1){
    const y=tn.floorAt(s);
    assert.ok(Math.abs(y-last)<=.16001,'single riser at '+s);
    last=y;
    if(s<tn.sIn||s>tn.sOut)continue;
    for(let k=-8;k<=8;k++){
      const [x,z]=tn.at(s,k*tn.hw/8);
      const grade=siteHeight(x,z,undefined,true);
      assert.ok(y>grade+.005,'terrain through the tread at '+s+' / '+k);
      assert.ok(lib.walkTop(x,z)>=y-.001,'lost tread at the side wall '+s+' / '+k);
    }
  }
  // Test actual geometry, including the outer bays where a supporting slab
  // could extend into the pedestrian opening.
  const block=rayMesh(mesh,THREE.DoubleSide);
  const ray=new THREE.Raycaster();
  for(let s=tn.sIn+.25;s<tn.sOut;s+=4){
    for(const dx of [-2.8,0,2.8]){
      const [x,z]=tn.at(s,dx);
      ray.ray.origin.set(x,tn.floorAt(s)+.02,z);
      ray.ray.direction.set(0,1,0);
      const hit=ray.intersectObject(block,false)[0];
      assert.ok(hit&&hit.distance>3.5,'passage height at '+s+' / '+dx);
    }
  }
  block.geometry.dispose();block.material.dispose();
}

function rayMesh(mesh,side) {
  const shape=new THREE.BufferGeometry();
  shape.setAttribute('position',mesh.geometry.attributes.position);
  shape.setIndex(mesh.geometry.index);
  const block=new THREE.Mesh(shape,new THREE.MeshBasicMaterial({side}));
  block.position.copy(mesh.position);block.updateMatrixWorld();
  return block;
}

function checkCamera(ctx,main){
  const target=rayMesh(main.mesh,main.mesh.material.side);
  // Use the game's third-person follow function. Positions are on the centreline
  // so the ordinary 2D building check leaves the entire tunnel clear.
  const page=script('index.html');
  const f=page.slice(page.indexOf('function followCamera('),page.indexOf('function setFpv('));
  const t=ctx.CentralLib.tunnel,g=ctx.__g;
  const cam=vm.runInContext(`(()=>{
    let followDistance,camDist;
    const {camera,buildingAt,hAt}=__g;
    ${f}
    return (target,x,z,y,dist,free)=>{
      followDistance=camDist=dist;
      followCamera(target,x,z,y,.033,free);
      return [followDistance,camDist];
    }
  })()`,ctx);
  const pos=new THREE.Vector3(),ray=new THREE.Raycaster(),v=new THREE.Vector3();
  const pitch=.43,dx=Math.cos(pitch)*t.t[0],dz=Math.cos(pitch)*t.t[1],dy=Math.sin(pitch);
  main.mesh.updateMatrixWorld();
  for(const sign of [-1,1])for(const s of [t.sIn+12,(t.sIn+t.sOut)*.5,t.sOut-12]){
    const [x,z]=t.at(s,0);
    pos.set(x,t.floorAt(s)+1.65,z);
    const [actual,chosen]=cam(pos,sign*dx,sign*dz,dy,19,false);
    assert.ok(actual>=1.15&&actual<19&&chosen===19,'limit the view without changing the zoom setting');
    const eye=g.camera.position;
    const [at]=t.sd(eye.x,eye.z);
    assert.ok(eye.y<t.ceilAt(at)+.1,'eye under the ceiling');
    v.copy(pos).sub(eye);ray.far=v.length()-.05;ray.set(eye,v.normalize());
    assert.equal(ray.intersectObject(target,false).length,0,'unobstructed view of the player');
    assert.equal(cam(pos,sign*dx,sign*dz,dy,19,true)[0],19,'free camera');
    assert.equal(cam(pos,sign*dx,sign*dz,dy,42,false)[0],42,'wide overview');
  }
  // 30 cm from the entry wall the normal wall check has already pulled
  // the camera in to 1.15 m. The glass behind the jamb must not cross the view.
  const s=t.sIn+3.85,[x,z]=t.at(s,t.hw-.3);
  pos.set(x,t.floorAt(s)+1.65,z);
  const across=i=>Math.cos(pitch)*(-t.t[i]*Math.cos(.4)+t.l[i]*Math.sin(.4));
  cam(pos,across(0),across(1),dy,1.15,false);
  v.copy(pos).sub(g.camera.position);ray.far=v.length()-.05;
  ray.set(g.camera.position,v.normalize());
  assert.equal(ray.intersectObject(target,false).length,0,'glass across the entry corner');
  target.geometry.dispose();target.material.dispose();
  assert.equal(cam(pos.set(-219,18,-438),dx,dz,dy,19,false)[0],19,'outside the library');
  g.camera.position.set(33,80,315);
}

function check(mobile,sloped=false) {
  const B = campus.b.filter(b=>b.d==='62'||b.d==='62-1').map(b=>{
    const x=b.p.map(q=>q[0]), z=b.p.map(q=>q[1]);
    return {...b,dong:b.d,mesh:new THREE.Mesh(),bb:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]};
  });
  const camera=new THREE.PerspectiveCamera(), scene=new THREE.Scene();
  const height=sloped?siteHeight:()=>65;
  const g={B,camera,scene,D:campus,buildingAt:()=>null,hAt:height,campusHeight:height,hourOf:()=>12,P:{x:0,z:0}};
  const jobs=[],timers=[];
  const paint=new Proxy({},{get:()=>()=>paint});
  const ctx=vm.createContext({THREE,__g:g,location:{search:''},innerWidth:mobile?390:1280,innerHeight:800,
    navigator:{userAgent:'node'},performance,URLSearchParams,console,addEventListener(){},
    document:{createElement:()=>({getContext:()=>paint})},
    setTimeout(){},setInterval(fn){timers.push(fn);},BuildQueue:{add(name,fn){fn();},slices(name,step){jobs.push(step);}}});
  ctx.window=ctx;
  const tick=()=>timers.forEach(fn=>fn());
  camera.position.set(33,80,315);
  for(const file of ['building-geometry.js','facade-opening.js','central-library.js'])vm.runInContext(script(file),ctx,{filename:file});
  assert.equal(ctx.CentralLib.error,undefined);
  assert.equal(ctx.CentralLib.ready,true);
  const main=B.find(b=>b.dong==='62'),wing=B.find(b=>b.dong==='62-1');
  for(const b of B){
    // Reuse the original footprint. The final model has already cut out its passage.
    const row=campus.b.find(r=>r.d===b.d);
    const grades=row.p.map(([x,z])=>height(x,z));
    const p=ctx.BuildingGeometry.shellProfile(row,Math.min(...grades),Math.max(...grades),height);
    assert.ok(p,'missing library preview at '+b.d);
    close(p.H+b.ground,b.top);
    assert.equal(p.fl,b.fl);
    close(p.h,b.h);
  }
  const far=[main.mesh.geometry,wing.mesh.geometry];
  assert.equal(jobs.length,2);
  const widths=[];
  const a=far[1].attributes;
  for(let i=0;i<a.ck.count;i++)if(a.ck.getX(i)===0){
    close(a.fuv.getX(i),0);
    widths.push(a.fuv.getX(i+1));
    close(length(a.position,i,i+1),1.25*a.fuv.getX(i+1));
    i+=3;
  }
  assert.deepEqual(widths.sort((a,b)=>a-b),[24,24,132,132]);
  close(wing.top-wing.ground,42.75);
  for(const step of jobs)assert.equal(step(Infinity),true);
  tick();
  const near=[main.mesh.geometry,wing.mesh.geometry];
  for(const [i,geo] of near.entries()){
    assert.notEqual(geo,far[i]);
    assert.ok(geo.index.array.every(j=>j<geo.attributes.position.count));
    for(const attr of new Set(Object.values(geo.attributes)))assert.ok(attr.array.every(Number.isFinite));
  }
  const {ck,position:p}=near[0].attributes;
  if(sloped)checkPassage(main.mesh,ctx.CentralLib);
  checkCamera(ctx,main);
  const posts=checkPortico(g,ctx.CentralLib,near[0]);
  let windows=0;
  for(let i=0;i<ck.count;i++)if(ck.getX(i)===24){
    const w=length(p,i,i+1);
    if(w>1.5){ // The narrow return walls have separate vertical fins.
      close(w,2.44);close(p.getY(i+2)-p.getY(i),1.95);windows++;
    }
    i+=3;
  }
  assert.ok(windows>100);
  const folded=near[1].attributes;
  let leaves=0;
  for(let i=0;i<folded.ck.count;i++)if(folded.ck.getX(i)===18){
    close(folded.fuv.getX(i+1)-folded.fuv.getX(i),.5);
    const h=folded.position.getY(i+2)-folded.position.getY(i);
    if(Math.abs(h-2.25)<.001)leaves++;
    i+=3;
  }
  assert.ok(leaves>500);
  // Returning to a facade must reuse its geometry and respect both cutoffs.
  const cutoff=mobile?180:260;
  for(const [i,b] of [main,wing].entries()){
    camera.position.set(b.bb[0]-cutoff-1,80,b.c[1]);tick();
    assert.equal(b.mesh.geometry,far[i]);
    camera.position.x+=2;tick();assert.equal(b.mesh.geometry,near[i]);
  }
  console.log('PASS',mobile?'mobile':'desktop',{windows,leaves,posts,sloped});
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
