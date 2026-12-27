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

function checkFront(ctx,main,far,near){
  const porch=ctx.BuildingGeometry.libraryPorch(main._clibP||main.p);
  const [ox,oz]=porch.at(0,0),ca=Math.cos(porch.yaw),sa=Math.sin(porch.yaw);
  const span=(geo,kind)=>{
    // The near and far views share vertex attributes, but use different indices.
    const {position:p,ck}=geo.attributes;
    const depths=[],heights=new Set();
    let min=Infinity,max=-Infinity;
    for(const i of new Set(geo.index.array)){
      if(ck.getX(i)!==kind)continue;
      const x=p.getX(i)-ox,z=p.getZ(i)-oz;
      const d=ca*x-sa*z,u=sa*x+ca*z;
      depths.push(d);
      min=Math.min(u,min);max=Math.max(u,max);
      heights.add(Math.round(p.getY(i)*100));
    }
    return {depths,heights,width:max-min};
  };
  const wall=span(near,33),sills=span(near,34),flat=span(far,35);
  assert.ok(!span(near,35).depths.length&&!span(far,34).depths.length);
  for(const face of [flat,wall,sills])close(face.width,Math.hypot(65.4,60.1));
  for(const face of [flat,wall])assert.ok(face.depths.every(d=>Math.abs(d)<.005));
  close(Math.min(...sills.depths),-.52);
  assert.ok(Math.max(...sills.depths)<.066);
  assert.equal(sills.heights.size,4*4);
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

// Run the game's own pedestrian graph, including the nearest-node lookup.
// This needs to work before the detailed mesh and its colliders are ready.
function graph(g,ctx) {
  const page=script('index.html');
  const roads=page.slice(page.indexOf('const NODES=[],NIDX='),page.indexOf('/* ───────── 장소 고르기'));
  const grid=page.match(/^const GRID=.*$/m)[0],car=page.match(/^const CAR=.*$/m)[0];
  assert.ok(roads.includes('function astar(')&&roads.includes('nearestNode('));
  return vm.runInContext(`(()=>{
    const {hAt,B,D}=__g;
    ${grid}
    ${car}
    ${roads}
    return {NODES,ADJ,nearestNode,astar};
  })()`,ctx);
}

function checkLink(g,lib,wing) {
  const stop=g.NODES[wing.door],gate=lib.gate5;
  const plaza=g.nearestNode(51.8,354.5),junction=g.nearestNode(44.1,373.1);
  const offset=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  assert.ok(offset(stop,gate.glass)<2.3,'walk target should be at the public doors');
  assert.equal(g.nearestNode(...gate.front),wing.door);
  const walk=g.astar(plaza,wing.door);
  assert.deepEqual(Array.from(walk),[plaza,junction,wing.door]);
  assert.deepEqual(Array.from(g.astar(wing.door,plaza)),[wing.door,junction,plaza]);
  assert.equal(g.astar(junction,wing.door,true),null,'the pavement is not a vehicle shortcut');
  assert.equal(g.ADJ[wing.door].length,1);
  // Outdoor furnishings keep their previous entrance. Putting the paired
  // planters on the navigation point would put one in front of the glass.
  const props=script("assets.js").split("API.propDoor=")[1].split("API.forget=")[0];
  const propDoor=new Function("renewedCafeteria","return "+props)(true);
  const d=propDoor(g,wing);
  assert.deepEqual([d.x,d.z],Array.from(g.NODES[g.nearestNode(...wing.c)].slice(0,2)));
  for(const s of [-2.2,2.2]){
    const pot=[d.x+d.nx*1.6+d.nz*s,d.z+d.nz*1.6-d.nx*s];
    assert.ok(offset(pot,gate.glass)>4,"a planter should not protrude from the stone at the glass");
  }
  const through=offset(g.NODES[plaza],g.NODES[junction])+offset(g.NODES[junction],stop);
  assert.ok(through>29&&through<30.5);
  const [a,b]=campus.r[290].p;
  assert.equal(g.NODES[plaza][0],a[0]);assert.equal(g.NODES[junction][0],b[0]);
  const visitors=require('../special-npcs.json').npcs.flatMap(n=>n.haunts.filter(h=>h.at==='b:62-1'));
  assert.equal(visitors.length,3);
  for(const {off} of visitors){
    const spot=[stop[0]+off[0],stop[1]+off[1]];
    for(const point of [stop,gate.glass])assert.ok(offset(point,spot)>7.3,'keep E clear for the doors');
  }
}

function checkGate(g,lib,wing) {
  const gate=lib.gate5,F=lib.frame;
  assert.equal(wing.en,"Kwanjeong Library");
  close(F.roof-gate.threshold,42);
  close(F.roof-6.75-gate.threshold,35.25);
  assert.ok(F.yT>F.roof);
  close(F.legU-F.U0,30);
  close(F.roof-F.legY,33.75);
  close(F.roof-F.yB,13.5);
  const n=F.nn,u=F.ax;
  const onStone=(a,b)=>lib.inForecourt(gate.front[0]+u[0]*a+n[0]*b,gate.front[1]+u[1]*a+n[1]*b);
  assert.equal(lib.inForecourt(50.92,373.62),true,"tree obscured Gate 5 on approach");
  for(const side of [-1,1]){
    assert.ok(onStone(side*13.99,-18.19));
    assert.ok(!onStone(side*14.01,-9));
    assert.ok(!onStone(side*5,-18.21));
    assert.ok(!onStone(side*5,.1));
  }
  const bushes=g.scene.children.find(o=>o.isInstancedMesh&&o.count===lib.stats.topiary&&o.geometry.type==="IcosahedronGeometry");
  assert.ok(bushes,"garden plants remain outside the entrance");
  const m=new THREE.Matrix4();
  for(let i=0;i<bushes.count;i++){
    bushes.getMatrixAt(i,m);
    const [x,,z]=m.elements.slice(12),dx=x-gate.front[0],dz=z-gate.front[1];
    const across=u[0]*dx+u[1]*dz,depth=n[0]*dx+n[1]*dz;
    assert.ok(Math.abs(across)>14.9||depth<-19.1||depth>2.7,
      "shrub in the forecourt at "+x+", "+z);
  }
  const pt=(along,across=0)=>[0,1].map(i=>gate.front[i]+n[i]*along+u[i]*across);
  const inside=(x,z)=>{
    let v=false;
    for(let i=0,j=wing.p.length-1;i<wing.p.length;j=i++){
      const a=wing.p[i],b=wing.p[j];
      if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])v=!v;
    }
    return v;
  };
  for(const side of [-1,1])assert.ok(inside(...pt(.3,side*3.1)),'solid jamb');
  const block=rayMesh(wing.mesh,THREE.DoubleSide);
  const ray=new THREE.Raycaster();
  ray.ray.direction.set(0,-1,0);
  // A 68 degree first-person frustum at 16:9 reaches 0.85 m from the
  // player. Leave room in the recess to turn around without clipping.
  for(const offset of [-1.6,0,1.6]){
    assert.ok(inside(...pt(gate.depth-.87,offset)),"keep glass behind the near plane");
    assert.ok(!inside(...pt(.72,offset)),"allow a step into the entrance");
    const exit=lib.exitStep(wing,pt(.72,offset));
    assert.ok(exit);
    for(let k=0;k<2;k++)close(exit[k],-n[k]);
    assert.ok(!inside(...pt(.72-1.5,offset)));
  }
  assert.equal(lib.exitStep(wing,pt(-35)),null);
  assert.equal(lib.exitStep({dong:"62"},pt(.7)),null);
  for(const offset of [-2,0,2]){
    let prev=null;
    for(let i=-95;i<=17;i++){
      const [x,z]=pt(i/10,offset);
      if(i<0||i<=7&&!offset)assert.ok(!inside(x,z),'clear approach');
      const y=lib.walkTop(x,z);
      assert.ok(Number.isFinite(y));
      const ground=g.campusHeight(x,z,undefined,true);
      assert.ok(y>=ground-.005,'stone under ground at '+i+', '+offset);
      if(prev!=null)assert.ok(Math.abs(y-prev)<.11,'landing step at '+i+', '+offset);
      prev=y;
      ray.ray.origin.set(x,y+2,z);
      const hit=ray.intersectObject(block,false)[0];
      assert.ok(hit);
      close(hit.distance,2);
    }
    const [x,z]=pt(-2,offset);
    ray.ray.origin.set(x,gate.threshold+1.5,z);
    ray.ray.direction.set(n[0],0,n[1]);
    const glass=ray.intersectObject(block,false)[0];
    close(glass.distance,2+gate.depth);
    assert.ok(inside(...pt(gate.depth+.01,offset)),'glass limits the walk');
    ray.ray.direction.set(0,-1,0);
  }
  block.geometry.dispose();block.material.dispose();
  // Limit steps where the mapped path meets the new forecourt. The
  // campus stair at the far edge of the circular plaza has its own treads.
  {
    const [plaza,turn]=campus.r[290].p;
    for(const [a,b,from] of [[plaza,turn,.38],[turn,gate.glass,0]]){
      let last=null;
      for(let i=Math.round(from*300);i<=300;i++){
        const x=a[0]+(b[0]-a[0])*i/300,z=a[1]+(b[1]-a[1])*i/300;
        const ground=g.campusHeight(x,z,undefined,true),y=lib.walkTop(x,z)??ground;
        assert.ok(y>=ground-.006,'grass exposed at '+x+', '+z);
        if(last!==null)assert.ok(Math.abs(y-last)<.09,'step to forecourt at '+x+', '+z);
        last=y;
      }
    }
  }
  checkLink(g,lib,wing);
  for(const [index,count] of [[290,2],[292,1],[412,2]]){
    const route=campus.r[index].p;
    for(let k=0;k<count;k++){
      const a=route[k],b=route[k+1];
      for(let j=0;j<=150;j++){
        const x=a[0]+(b[0]-a[0])*j/150,z=a[1]+(b[1]-a[1])*j/150;
        assert.ok(!inside(x,z),'blocked path '+index+' at '+x+', '+z);
      }
    }
  }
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
  const ctx=vm.createContext({THREE,__g:g,__isMobile:mobile,location:{search:''},innerWidth:mobile?390:1280,innerHeight:800,
    navigator:{userAgent:'node'},performance,URLSearchParams,console,addEventListener(){},
    document:{createElement:()=>({getContext:()=>paint})},
    setTimeout(){},setInterval(fn){timers.push(fn);},BuildQueue:{add(name,fn){Object.assign(g,graph(g,ctx));fn();},slices(name,step){jobs.push(step);}}});
  ctx.window=ctx;
  const tick=()=>timers.forEach(fn=>fn());
  camera.position.set(33,80,315);
  vm.runInContext(script('building-geometry.js'),ctx,{filename:'building-geometry.js'});
  // Use the boot loop with the real tree location before the library and roads load.
  const boot=script('index.html'),start=boot.indexOf('  pts.forEach(([x,z],i)=>{');
  const loop=boot.slice(start,boot.indexOf('  if(window.Forest&&Forest.thin){seed=',start));
  assert.ok(start>=0&&loop.includes('setMatrixAt(j,o3.matrix)'));
  const artCourt=ctx.BuildingGeometry.artMuseum(campus.b.find(b=>b.d==="151").p);
  const pts=[[50.9156265,373.618744],[13.5,378.6],artCourt.W(49,2.1),
             [46.53,382.17],[42.2,336.7],artCourt.W(50,19)];
  let calls=0;
  const batch=()=>new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),3);
  const pine=batch(),broad=batch();
  vm.runInNewContext(loop,{window:ctx,pts,half:3,pine,broad,artCourt,o3:new THREE.Object3D(),col:new THREE.Color(),hAt:height,
    rnd:()=>{calls++;return .65;},BuildingGeometry:ctx.BuildingGeometry});
  assert.equal(calls,6*pts.length);
  for(const m of [pine,broad]){
    const matrix=new THREE.Matrix4();
    m.getMatrixAt(0,matrix);assert.equal(matrix.elements[5],0);
    m.getMatrixAt(1,matrix);assert.ok(matrix.elements[5]>1);
    m.getMatrixAt(2,matrix);assert.equal(matrix.elements[5],0,"trees outside the museum paving only");
  }
  for(const file of ['facade-opening.js','central-library.js'])vm.runInContext(script(file),ctx,{filename:file});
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
  close(main.top-1,ctx.CentralLib.gate5.threshold+18);
  const garden=ctx.CentralLib.garden,plan=ctx.BuildingGeometry.libraryGarden();
  close(garden.floor,ctx.CentralLib.gate5.threshold+18);
  assert.ok(garden.trees>=24);
  const roofMesh=(mesh,mainRoof)=>{
    const {ck,position:p,normal:n}=mesh.geometry.attributes;
    let lawn=0;
    for(let i=0;i<p.count;i++){
      if(ck.getX(i)!==6)continue;
      assert.ok(mainRoof,"no lawn on 8A");
      assert.equal(n.array[i*3+1],127);
      const y=p.getY(i)+mesh.position.y-garden.floor-.024;
      close(y>.5?plan.deck:0,y);
      lawn++;
    }
    assert.equal(lawn,mainRoof?12:0);
  };
  roofMesh(main.mesh,true);roofMesh(wing.mesh,false);
  const far=[main.mesh.geometry,wing.mesh.geometry];
  assert.equal(jobs.length,2);
  const surfaces=[];
  const a=far[1].attributes;
  for(let i=0;i<a.ck.count;i++)if([0,28,29].includes(a.ck.getX(i))){
    close(a.fuv.getX(i),0);
    const width=Math.round(a.fuv.getX(i+1));
    close(length(a.position,i,i+1),1.25*width);
    const rows=(a.position.getY(i+2)-a.position.getY(i))/2.25;
    close(rows,Math.round(rows));
    assert.equal(Math.round(rows),({0:6,28:15,29:9})[a.ck.getX(i)]);
    surfaces.push(width+'x'+Math.round(rows));
    i+=3;
  }
  // Two long faces are each 108+24 bays (165 m). The two ends
  // and the inside return are each 24 bays (30 m).
  assert.deepEqual(surfaces.sort(),['108x6','108x6','24x15','24x15','24x15','24x6','24x9']);
  checkGate(g,ctx.CentralLib,wing);
  close(wing.top-wing.ground,42.75);
  // A complete recessed facade can contain tens of thousands of vertices.
  // Bound the last conversion step as well as the individual window jobs.
  const read=THREE.Vector3.prototype.fromBufferAttribute;
  let reads=0,peak=0;
  THREE.Vector3.prototype.fromBufferAttribute=function(a,i){reads++;return read.call(this,a,i);};
  try{
    for(const step of jobs){
      let done=false,turns=0;
      while(!done){
        reads=0;done=step(-Infinity);peak=Math.max(peak,reads);
        assert(++turns<20000,"unfinished library facade");
      }
    }
  }finally{THREE.Vector3.prototype.fromBufferAttribute=read;}
  assert(peak>0&&peak<=8192,"library position reads per slice "+peak);
  tick();
  roofMesh(main.mesh,true);roofMesh(wing.mesh,false);
  const near=[main.mesh.geometry,wing.mesh.geometry];
  for(const [i,geo] of near.entries()){
    assert.notEqual(geo,far[i]);
    assert.equal(geo.attributes.fuv,geo.attributes.uv,"shared library UV");
    assert.equal(geo.attributes.normal.array.BYTES_PER_ELEMENT,1);
    assert.equal(geo.attributes.ck.array.BYTES_PER_ELEMENT,1);
    assert.ok(geo.index.array.every(j=>j<geo.attributes.position.count));
    for(const attr of new Set(Object.values(geo.attributes)))assert.ok(attr.array.every(Number.isFinite));
  }
  const {ck,position:p}=near[0].attributes;
  if(sloped)checkPassage(main.mesh,ctx.CentralLib);
  checkCamera(ctx,main);
  checkFront(ctx,main,far[0],near[0]);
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
  checkGate(g,ctx.CentralLib,wing);
  const folded=near[1].attributes;
  let leaves=0;
  for(let i=0;i<folded.ck.count;i++)if(folded.ck.getX(i)===18){
    const fold=folded.fuv.getX(i+1)-folded.fuv.getX(i);
    assert.ok(Math.abs(fold-.5)<.001||Math.abs(fold-.4)<.001,`fold ${fold}`);
    const h=folded.position.getY(i+2)-folded.position.getY(i);
    if(Math.abs(h-2.25)<.001)leaves++;
    i+=3;
  }
  assert.ok(leaves>500);
  // Returning to a facade must reuse its geometry and respect both cutoffs.
  const cutoff=mobile?180:260;
  for(const [i,b] of [main,wing].entries()){
    camera.position.set(b.bb[0]-cutoff-1,80,b.c[1]);tick();
    assert.ok(b.mesh.geometry===far[i],"far facade past cutoff");
    camera.position.x+=2;tick();assert.ok(b.mesh.geometry===near[i],"reuse near facade inside cutoff");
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
