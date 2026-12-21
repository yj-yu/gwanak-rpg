// node tests/moa-court.cjs
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const D=require("../campus.json"),THREE=require("../three.min.js");
function mesh151(mobile,height){
  const vm=require("node:vm");
  const B=D.b.filter(b=>b.d==='151').map(b=>{
    const x=b.p.map(q=>q[0]), z=b.p.map(q=>q[1]);
    return {...b,dong:b.d,mesh:new THREE.Mesh(),bb:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]};
  });
  const camera=new THREE.PerspectiveCamera(), scene=new THREE.Scene();
  const g={B,camera,scene,D,buildingAt:()=>null,hAt:height,campusHeight:height,hourOf:()=>12,P:{x:0,z:0}};
  const jobs=[],timers=[];
  const paint=new Proxy({},{get:()=>()=>paint});
  const ctx=vm.createContext({Int8Array,Uint8Array,Int16Array,Uint16Array,Float32Array,THREE,__g:g,location:{search:''},innerWidth:mobile?390:1280,innerHeight:800,
    navigator:{userAgent:'node'},performance,URLSearchParams,console,addEventListener(){},
    document:{createElement:()=>({getContext:()=>paint})},
    setTimeout(){},setInterval(fn){timers.push(fn);},BuildQueue:{wrap:(name,fn)=>fn,slices(name,step){jobs.push(step);}}});
  ctx.window=ctx;ctx.Roads={groundHeight:height};
  const tick=()=>timers.forEach(fn=>fn());
  camera.position.set(-99,32,-474);
  for(const file of ['building-geometry.js','facade-opening.js','sign-lettering.js','moa.js'])vm.runInContext(read(file),ctx,{filename:file});
  const a=ctx.MoA,b=B[0];
  assert.equal(a.error,undefined);assert.equal(a.ready,true);
  const distant=b.mesh.geometry;
  for(const job of jobs)assert(job(Infinity));
  tick();
  const near=b.mesh.geometry;
  assert.notEqual(near,distant);assert.equal(b.fl,3);
  return {a,b,near,distant,ctx,plan:ctx.BuildingGeometry.artMuseum(b.p),tick};
}

const roads=read("roads.js");
const surface=roads.slice(roads.indexOf("function entranceFloor("),roads.indexOf("API.lift=(x,z)=>"));
function ready(mobile,height){
  const {a,b,near,distant,ctx,plan,tick}=mesh151(mobile,height);
  const {W,uOf,wOf,LU,LW,front,west,east,tunnel,walkEntry,walkThrough}=plan;
  const profile=ctx.BuildingGeometry.shellProfile({d:b.d,p:b.p},25,29,height);
  const floor=new Function("window",surface+";return entranceFloor")(ctx);
  assert.equal(profile.fl,3);
  assert.equal(profile.parts.length,3);
  assert.deepEqual(profile.walkEntry,walkEntry);
  assert.deepEqual(b.walkEntry,walkEntry);
  assert.ok(Math.abs(b.top-25-profile.H)<1e-6);
  assert.ok(Math.abs(b.top-a.stats.lobby-17.5)<1e-6);
  assert.ok(Math.abs(floor(...walkEntry)-a.stats.lobby)<.005);
  assert.ok(uOf(...walkEntry)>front&&wOf(...walkEntry)>LW/2);
  assert.ok(LU>59&&LU<61&&LW>23&&LW<25);
  assert.equal(near.groups.length,3);
  assert.equal(distant.groups.length,2);
  assert.equal(a.stats.channels,644);
  for(const m of [near,distant,a.sign.geometry]){
    assert.ok(m.index.count>0);
    for(const attr of Object.values(m.attributes))assert.ok(attr.array.every(Number.isFinite));
    m.computeBoundingSphere();assert.ok(Number.isFinite(m.boundingSphere.radius));
  }
  for(const test of [profile.walkThrough,b.walkThrough]){
    for(let i=0;i<300;i++){
      const u=.1+LU*i/300;
      assert.ok(test(...W(u,1.96),.31),"west walk");
      assert.ok(test(...W(u,east+1.1),.31),"east passage");
    }
    assert.equal(test(...W(front-.25,plan.door)),false);
    assert.equal(test(...W(plan.UC,west+.1)),false);
    assert.equal(test(...W(plan.UC,tunnel.side+.1)),false);
    assert.ok(test(...walkEntry));
    for(const {u,w} of plan.seats)assert.equal(test(...W(u+.18,w+.17)),false);
    assert.equal(test(...W(plan.rail.u+.1,plan.rail.w)),false);
  }
  // Compare both halves of each real paving quad, including the skewed
  // edge along the road. No ground-truth height comes from the floor API.
  const shape=a.sign.geometry;
  const get=i=>new THREE.Vector3().fromBufferAttribute(shape.attributes.position,shape.index.getX(i));
  let worst=0,count=0;
  for(let i=0;i<shape.index.count;i+=3){
    const t=new THREE.Triangle(get(i),get(i+1),get(i+2));
    if(t.getNormal(new THREE.Vector3()).y<.2)continue;
    for(const [u,v] of [[.28,.34],[.1,.19],[.09,.8],[.76,.04]]){
      const p=t.a.clone().multiplyScalar(u).addScaledVector(t.b,v).addScaledVector(t.c,1-u-v);
      if(!walkThrough(p.x,p.z))continue;
      const h=floor(p.x,p.z);
      assert.ok(h>height(p.x,p.z)-.005);
      worst=Math.max(worst,Math.abs(h-p.y));count++;
    }
  }
  assert.ok(count>4500);
  assert.ok(worst<.001,"wrong triangle "+worst);
  assert.ok(Math.abs(tunnel.side-east-2.2)<1e-6&&Math.abs(tunnel.b-tunnel.a-20)<1e-6);
  b.mesh.updateMatrixWorld();
  for(let u=tunnel.a+.27;u<tunnel.b;u+=.72){
    const [x,z]=W(u,east+1.1);
    const y=floor(x,z);
    const ray=new THREE.Raycaster(new THREE.Vector3(x,y+.1,z),new THREE.Vector3(0,1,0));
    const hit=ray.intersectObject(b.mesh,false)[0];
    assert.ok(hit&&Math.abs(hit.point.y-y-2.8)<.002,"east soffit at "+u);
  }
  for(const u of [-.1,100])assert.equal(a.floorAt(...W(u,12)),undefined);
  b.collapsed=true;assert.equal(a.floorAt(...walkEntry),undefined);
  b.collapsed=false;
  ctx.__g.camera.position.set(850,40,860);tick();
  assert.equal(b.mesh.geometry,distant);assert.equal(a.sign.visible,false);
  assert.ok(Number.isFinite(floor(...walkEntry)));
  console.log(mobile?"compact":"desktop",count,"paving points, max error",worst);
}
ready(false,()=>25);
ready(true,(x,z)=>25+Math.max(0,x+131)*.045+Math.max(0,z+500)*.018);
for(const flag of ["moa","bld"]){
  const w={location:{search:"?"+flag+"=0"}};
  new Function("window",read("building-geometry.js"))(w);
  assert.equal(w.BuildingGeometry.artMuseum(D.b.find(b=>b.d==="151").p),null);
}
