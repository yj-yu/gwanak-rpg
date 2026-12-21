// node tests/student-center.cjs
// The real Student Center shell and its district use the same roof levels.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const assert=require("node:assert/strict");
const T=require("../three.min.js"),D=require("../campus.json");
const source=D.b.find(b=>b.d==="63"),keep=JSON.stringify(source);
const close=(a,b,t=.0002)=>assert.ok(Math.abs(a-b)<t,a+" vs "+b);
const read=f=>fs.readFileSync(path.join(__dirname,"..",f+".js"),"utf8");
function build(low){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  camera.position.set(-15,52,281);
  const hAt=(x,z)=>50+(x+21.8)*.016+(z-309.5)*.024;
  const paint=new Proxy({measureText:()=>({width:46}),getImageData(){return {data:new Uint8ClampedArray(16)};}},
    {get:(t,k)=>t[k]||(()=>paint)});
  const warnings=[];
  const g={scene,camera,D,hAt,campusHeight:hAt,buildingAt:()=>null,NODES:[[-21.8,306.7]],
    BYDONG:new Map(),P:{x:-25,z:299}};
  const v=vm.createContext({Int8Array,Uint8Array,Uint16Array,Int16Array,Float32Array,Uint32Array,
    THREE:T,__g:g,innerWidth:low?390:1366,innerHeight:856,URLSearchParams,
    navigator:{userAgent:"node"},location:{search:low?"?gfx=low":""},
    document:{body:{dataset:{}},createElement:()=>({style:{},getContext:()=>paint})},
    console:{warn:(tag,who,e)=>warnings.push(e?.stack||who?.stack||String(e||who||tag)),log(){}},
    performance,addEventListener(){},setInterval(){},setTimeout(){},
    BuildQueue:{slices:(name,step)=>{assert.ok(step(Infinity),name);}}
  });
  v.window=v;
  const run=f=>vm.runInContext(read(f),v,{filename:f+".js"});
  for(const f of ["building-geometry","sign-lettering","facade-opening","facade-instances"])run(f);
  const B=v.BuildingGeometry,p=source.p,heights=p.map(q=>hAt(...q));
  const ground=Math.min(...heights),high=Math.max(...heights);
  const profile=B.shellProfile(source,ground,high,hAt);
  assert.ok(profile?.walkEntry?.every(Number.isFinite),"door exists before loading the district");
  const early=profile.walkEntry.slice();
  const geo=B.shell(p,(profile?.H??source.h+high-ground)+.3,false,profile);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial());
  mesh.position.y=ground-.3;mesh.updateMatrixWorld();
  const b={i:0,dong:"63",bb:[-79.6,256.6,5.5,345.6],p,ground,c:source.c,name:source.n,door:0,mesh,labelS:new T.Object3D(),
    fl:profile?.fl||source.fl,h:profile?.h||source.h,H:profile?.H||source.h+high-ground};
  g.B=[b];g.BYDONG.set("63",b);
  run("zone-arts");
  assert.deepEqual(warnings,[]);
  const art=v.ZoneArts;
  assert.ok(art.ready&&!art._terr,art._terr);
  const detailed=art.meshes.su.m;
  detailed.updateMatrixWorld();
  const ray=new T.Raycaster();
  const hit=(m,x,z)=>{
    ray.set(new T.Vector3(x,160,z),new T.Vector3(0,-1,0));
    return ray.intersectObject(m,false)[0]?.point.y;
  };
  assert.equal(art.stats.draws,1);
  assert.equal(b.fl,6);close(b.h,26.7);close(b.labelS.position.y,b.top+5);
  close(b.top,ground+profile.H);
  const datum=50.12;
  for(const [x,z,floor] of [[-13,335,6],[-30,325,6],[-46,323,6],[-48,309,6],
        [-52,267,4],[-24,284,4],[-41,278,4],[-30,300,4],[-73,286,2],[-6,320,2],[-68,289,2]]){
    close(hit(mesh,x,z),datum+floor*3.9+1);
    close(hit(detailed,x,z),datum+floor*3.9+.15);
  }
  close(hit(detailed,-41,315),b.top);
  const [lower,middle,upper]=profile.parts;
  assert.equal(lower.p,p);
  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  close(length(middle.p[8],middle.p[9]),47.6);
  close(length(upper.p[0],upper.p[1]),54.4);
  close(length(upper.p[0],upper.p[3]),20.4);
  // The recess beside the bookshop still extends past the footprint.
  const a=p[4],c=p[5],width=length(a,c),bays=Math.round(width/3.6);
  const ux=(c[0]-a[0])/width,uz=(c[1]-a[1])/width;
  const at=(t,depth)=>[a[0]+ux*t*width-uz*depth,a[1]+uz*t*width+ux*depth];
  const center=1-2.5/bays;
  close(length(early,at(1-(4-1.5*.43)/bays,.24)),0);
  assert.equal(b.door,0);
  assert.ok(b.walkThrough(...at(center,-.45),.15));
  assert.ok(!b.walkThrough(...at(center,-1.45)));
  assert.ok(!b.walkThrough(...at(1-.5/bays,-.55)));
  for(const dist of [-.45,.6,1.9]){
    const [x,z]=at(center,dist);
    ray.set(new T.Vector3(x,datum+1.37,z),new T.Vector3(0,-1,0));
    const hit=ray.intersectObject(detailed,false)[0];
    close(hit.point.y,hAt(x,z)+.035);
  }
  const cost={calls:0,tris:0};
  scene.traverseVisible(o=>{
    if(!o.isMesh)return;
    const geo=o.geometry;
    for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite));
    const count=Math.min(geo.index?.count??geo.attributes.position.count,geo.drawRange.count);
    cost.calls+=Array.isArray(o.material)?geo.groups.length:1;
    cost.tris+=count/3*(o.isInstancedMesh?o.count:1);
  });
  assert.equal(art.windows.builtDetails,1);
  assert.ok(cost.calls<=6&&cost.tris<=22000,JSON.stringify(cost));
  assert.ok(art.windows.openings>=250&&art.windows.openings<400);
  assert.equal(JSON.stringify(source),keep);
  console.log("PASS",low?"mobile":"desktop","Student Center levels, entrance and windows",cost);
}
build(false);
build(true);
