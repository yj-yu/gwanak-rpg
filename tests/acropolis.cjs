// node tests/acropolis.cjs
// Use the production builders, first with the fallback grid, then the mountain survey.
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const assert=require("node:assert/strict");
const THREE=require("../three.min.js"),campus=require("../campus.json");
const build=require("./landmark-water-init.cjs");
const script=name=>fs.readFileSync(path.join(__dirname,"..",name),"utf8");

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

async function verifyStructure(scene,porch,g,box,floor){
  const body=scene.getObjectByName("library-structure");
  assert.ok(body);
  const before=body.instanceMatrix.array.slice();
  const placements=new THREE.Scene();
  // A loose item at the same gate should still be moved out of the wall.
  const loose=new THREE.InstancedMesh(new THREE.BoxGeometry(.16,.92,1.09),new THREE.MeshBasicMaterial(),1);
  const [x,z]=porch.at(porch.door,2.56);
  loose.setMatrixAt(0,new THREE.Matrix4().makeTranslation(x,floor(x,z)+.46,z));
  placements.add(body,loose);
  const game=script("index.html");
  const buildingAt=vm.runInNewContext(game.slice(game.indexOf("function pip("),game.indexOf("let TREES="))+"\nbuildingAt;",{B:g.B,window:box});
  const BuildQueue={slices:(name,fn)=>fn(Infinity)};
  const Roads={ready:true,isRoad:()=>false,isCrosswalk:()=>false,lift:()=>0};
  const win={BuildQueue,Roads,ASSETS:{ready:true},__g:{scene:placements,B:g.B,standingHeight:floor,buildingAt}};
  vm.runInNewContext(script("placement-fix.js"),{window:win,BuildQueue,THREE,Roads,performance,URLSearchParams,location:{search:""},
    innerWidth:1440,innerHeight:900,setTimeout:(fn,ms)=>{if(ms===900)setImmediate(fn);}});
  const place=win.PlacementFix;
  await place.sweep();
  assert.equal(place.stats.passes,1);
  assert.ok(place.stats.moved>0);
  const moved=loose.instanceMatrix.array;
  assert.ok(Math.hypot(moved[12]-x,moved[14]-z)>1);
  assert.deepEqual(body.instanceMatrix.array,before,"fixed columns and gate bases must not move");
}

// The same nominal door is used for graph routing. It is seven metres
// downhill of the porch and cannot also be the origin for loose props.
function verifyApron(g,box,lm,flights) {
  const b=g.B.find(q=>q.dong==="62");
  assert.equal(b._clibP.length,13);
  assert.notEqual(b.p.length,b._clibP.length,"the tunnel has been cut");
  const active={...b,door:0},early={...active,p:b._clibP,_clibP:null};
  const door=flights.flatMap(r=>r.p).find(q=>Math.hypot(q[0]-58.2,q[1]-281.9)<.1);
  const world={THREE,location:{search:""},URLSearchParams,performance,BuildingGeometry:box.BuildingGeometry,
    navigator:{userAgent:"node"},document:{currentScript:{hasAttribute:name=>name==="data-preview"}}};
  world.window=world;
  vm.runInNewContext(script("assets.js"),world,{filename:"assets.js"});
  const prop=q=>world.ASSETS.propDoor({NODES:[door]},q);
  const front=prop(active),before=prop(early);
  assert(!!front.porch&&!!before.porch);
  assert.deepEqual([front.x,front.z],[before.x,before.z]);
  const slot=(point,r)=>{
    for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){
      const x=point.x+dx,z=point.z+dz;
      assert(lm.stairFloor(x,z)==null,"prop overlaps a flight at "+x+", "+z);
      assert(Number.isFinite(lm.plazaFloor(x,z)),"prop outside the plaza");
    }
  };
  assert.equal(world.BuildingGeometry.libraryApron({...b,dong:"99"}),null);
  for(const name of ["marker","rack"]){
    assert.deepEqual(front.porch[name],before.porch[name]);
    slot(front.porch[name],name==="rack"?2:.66);
  }
  for(const f of flights)assert.equal(lm.acroWidth(...f.p),18);
  assert.equal(lm.acroWidth([0,0],[0,37]),null);
  const {x,z,nx,nz}=front;
  for(const [f,s,r] of [[2.2,-3.2,.55],[4,3,.8],[4,4.6,.45],[1.6,-2.2,.32],[1.6,2.2,.32],
      [6,-1.2,1.4],[6,2.3,1.4],[6,5.8,1.4]]){
    slot({x:x+nx*f+nz*s,z:z+nz*f-nx*s},r);
  }
}

// The library installs a temporary floor on nearby stairs before the campus
// meshes arrive. The two flights by Jahayeon bend at the same landing.
function checkDiningStairs(box,stairs,way){
  const {Landmarks:lm,CentralLib:lib,Roads,__g:g}=box;
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
  stairs.updateMatrixWorld(true);
  for(let j=1;j<way.p.length;j++){
    const [x,z]=way.p[j-1],[u,v]=way.p[j],a=u-x,b=v-z,l=Math.hypot(a,b);
    const at=(t,s)=>[x+a*t-b*s/l,z+b*t+a*s/l];
    const mid=at(.5,0);
    box.Landmarks=undefined;
    try{assert.ok(Number.isFinite(lib.walkTop(...mid)),"early floor before the staircase loads");}
    finally{box.Landmarks=lm;}
    for(let i=0;i<17;i++)for(const s of [-.6,0,.6]){
      const p=at((i+.37)/17,s);
      ray.ray.origin.set(p[0],120,p[1]);
      const y=ray.intersectObject(stairs,true)[0]?.point.y;
      assert.ok(Math.abs(y-lm.stairFloor(...p))<.001,"drawn tread at "+p);
      assert.ok(Math.abs(y-Roads.surfaceH(...p))<.001,"library floor at "+p);
      assert.ok(Math.abs(y-g.hAt(...p)-Roads.lift(...p))<.001,"lift at "+p);
    }
    for(const side of [-1.26,1.26]){
      const p=at(.5,side);
      assert.ok(lm.stairFloor(...p)==null);
      assert.equal(lib.walkTop(...p),null,"invisible step beside the railing");
    }
  }
}
async function check(survey){
  const world={THREE}; world.window=world;
  vm.runInNewContext(script("building-geometry.js"),world);
  const values=campus.hm.v.slice();
  world.BuildingGeometry.prepareLibraryCourt(campus,siteHeight,40);
  const porch=world.BuildingGeometry.libraryPorch(campus.b.find(b=>b.d==="62").p);
  // The library also wraps Roads.surfaceH for its tunnel and nearby stairs.
  // Check that the wrapper uses the same landing profile as the visible treads.
  const way=campus.r.find(r=>r.t==="steps"&&r.p[0][0]===114.1&&r.p[0][1]===87.2);
  assert.equal(way.p.length,3);
  const box=build(false,w=>{
    const width=w.CampusWalkways.width;
    w.CampusWalkways.width=(r,i)=>r===way?2.2:width(r,i);
  }),{Landmarks:lm,__g:g}=box,{scene}=g;
  const mapped=(x,z)=>lm.stairFloor(x,z)??lm.plazaFloor(x,z)??lm._dbg.gH(x,z);
  g.hAt=g.campusHeight=lm._dbg.gH;
  g.P={x:0,z:0};
  g.B=campus.b.filter(b=>["62","62-1"].includes(b.d)).map(b=>({
    ...b,dong:b.d,mesh:new THREE.Mesh(),bb:[0,225,175,415]
  }));
  box.Roads={surfaceH:mapped,groundHeight:lm._dbg.gH,lift:(x,z)=>mapped(x,z)-g.hAt(x,z)};
  box.RPGX={};
  box.BuildQueue={add:(key,fn)=>fn(),slices(){}};
  box.setInterval=()=>{};
  for(const name of ["building-geometry.js","facade-opening.js","central-library.js"]){
    vm.runInContext(script(name),box,{filename:name});
  }
  assert.ok(box.CentralLib.surfaceHooked,box.CentralLib.error);
  const floor=box.Roads.surfaceH;
  const stairs=scene.getObjectByName("lm-steps");
  checkDiningStairs(box,stairs,way);
  const paved=stairs.children.filter(m=>m.material.map?.isDataTexture);
  assert.equal(paved.length,1,'both flights share their existing campus chunk');
  const tile=paved[0].material.map.image,{position,uv}=paved[0].geometry.attributes;
  assert.deepEqual([tile.width,tile.height],[128,128]);
  assert.equal(position.count,uv.count);
  assert.ok(uv.array.every(Number.isFinite));
  // Check that stairs sharing the chunk sample white instead of granite.
  const sample=8.5/128;
  let plain=0;
  for(let i=0;i<uv.count;i++)if(uv.getX(i)===sample&&uv.getY(i)===sample)plain++;
  assert.ok(plain>0&&plain<uv.count);
  const offset=(8*tile.width+8)*4;
  assert.deepEqual(Array.from(tile.data.slice(offset,offset+4)),[255,255,255,255]);
  const grass=scene.getObjectByName("acro-garden");
  const flights=campus.r.filter(r=>r.t==="steps"&&lm.acroStair(...r.p));
  assert.equal(flights.length,2);
  verifyApron(g,box,lm,flights);
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));

  let rays=0,peak=0,edging=0;
  const lanes=[];
  for(const {p} of flights){
    const [b,a]=p;
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
    const at=(t,w)=>[a[0]+ux*t-uz*w,a[1]+uz*t+ux*w];
    lanes.push((s,w)=>at(s*length,w));
    for(const endpoint of [a,b]){
      const top=lm.stairFloor(...endpoint);
      assert.ok(Number.isFinite(top)&&Math.abs(top-floor(...endpoint))<.001,"Mapped endpoint uses the last tread");
    }
    let gaps=0;
    for(let j=-36;j<=36;j++){
      const w=j*.25;
      let prev=floor(...at(-.01,w)),last=0;
      for(let k=0;k<Math.ceil(length*20);k++){
        const t=k*.05+.001;
        if(t>=length)break;
        const [x,z]=at(t,w),height=lm.stairFloor(x,z);
        assert.ok(Math.abs(floor(x,z)-height)<.001,"Doorway and terrain overrides must use the drawn treads");
        assert.ok(Number.isFinite(height),"No tread at "+[x,z]);
        assert.ok(height>=prev-.0001,"Reverse riser at "+[x,z]);
        assert.ok(height-prev<=.18,"Step of "+(height-prev)+" at "+[x,z]);
        if(j===0&&height-prev>.015){
          if(t-last>1.9)gaps++;
          last=t;
        }
        peak=Math.max(peak,height-prev);
        if(Math.abs(w)<9)assert.ok(height>lm.plazaFloor(x,z)+.004,"Covered at "+[x,z]);
        prev=height;
      }
      for(let k=0;k<=56;k++){
        const [x,z]=at(length+.001+k*.1,w),height=floor(x,z);
        assert.ok(Math.abs(height-prev)<.18,"Edge at the upper promenade "+[x,z]);
        prev=height;
      }
    }
    if(survey)assert.equal(gaps,4);
    for(let t=.11;t<length;t+=.31)for(const sign of [-1,1]){
      let prev=floor(...at(t,sign*8.93));
      for(let j=0;j<62;j++){
        const height=floor(...at(t,sign*(9.035+j*.12)));
        edging=Math.max(edging,Math.abs(height-prev));
        prev=height;
      }
    }
    for(const w of [-8.7,-3,0,3,8.7])for(let t=.137;t<length;t+=2.29){
      const [x,z]=at(t,w);
      ray.ray.origin.set(x,180,z);
      const h=ray.intersectObject(stairs,true)[0]?.point.y;
      assert.ok(Math.abs(h-floor(x,z))<.001,"Rendered step at "+[x,z]);rays++;
    }
  }
  assert.ok(edging<.18,"Garden edge "+edging);
  for(let i=1;i<30;i++){
    const a=lanes[0](i/30,0),b=lanes[1](i/30,0),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
    ray.ray.origin.set(x,180,z);
    const y=ray.intersectObject(grass)[0]?.point.y;
    assert.ok(Math.abs(y-floor(x,z))<.001,"Median at "+[x,z]);rays++;
  }
  const geom=world.BuildingGeometry,cl=box.CentralLib;
  const {at,bay,door,mid,side,front,walkEntry}=porch;
  const b=campus.b.find(b=>b.d==="62");
  const early=geom.shellProfile(b,49,74,siteHeight,siteHeight);
  assert.equal(bay,7.5);
  assert.deepEqual(early.walkEntry,walkEntry,"Same destination before the facade streams in");
  assert.ok(campus.hm.v.filter((v,i)=>v!==values[i]).length<=12);
  assert.equal(geom.libraryPorch(b.p.slice(1)),null);
  const foot=floor(...walkEntry);
  const slabs=scene.getObjectByName("library-paving"),posts=scene.getObjectByName("library-structure");
  assert.ok(slabs&&posts);
  const cast=(mesh,[x,z],y)=>{
    ray.ray.origin.set(x,y,z);
    return ray.intersectObject(mesh)[0]?.point.y;
  };
  const approach=flights.flatMap(r=>r.p).find(p=>Math.hypot(p[0]-58.2,p[1]-281.9)<.1);
  let edge=0,previous=floor(...approach);
  for(let j=0;j<=180;j++){
    const [x,z]=approach.map((v,i)=>v+(walkEntry[i]-v)*j/180);
    assert.ok(!early.postAt(x,z,.33),"Leave a clear path under the canopy");
    const h=floor(x,z);
    edge=Math.max(edge,Math.abs(h-previous));previous=h;
  }
  assert.ok(edge<.075,"Last stair to front door "+edge);
  for(const dir of [-1,1]){
    const post=at(door+dir*side,front);
    assert.ok(early.postAt(...post));
    assert.ok(!early.postAt(...at(door+dir*side,front-.7)));
    const q=at(door+dir*side,front-.7);
    ray.ray.origin.set(q[0],floor(...post)+.08,q[1]);
    ray.ray.direction.set(Math.cos(porch.yaw),0,-Math.sin(porch.yaw));
    assert.ok(Math.abs(ray.intersectObject(posts)[0]?.distance-(.7-porch.post/2))<.002,"A post reaches the ground");
    ray.ray.direction.set(0,-1,0);
  }
  for(let u=mid-19;u<=mid+19;u+=.47){
    const q=at(u,-1.32);
    assert.ok(Math.abs(cast(slabs,q,foot+1)-floor(...q))<.001,"Threshold at "+u);
  }
  const [x,z]=walkEntry,under=cast(posts,walkEntry,foot+4);
  assert.ok(under>foot+2.55&&under<foot+3.45);
  const target={x,z,y:foot+1.4},limit=cl.tunnel.cameraLimit;
  assert.equal(limit(target,0,1,0,9),9);
  const cam=limit(target,-Math.cos(porch.yaw)*.8,Math.sin(porch.yaw)*.8,.6,9);
  assert.ok(target.y+.6*cam<under-.28&&cam>1,"Canopy must not hide the avatar");
  console.log("Door",edge,foot);
  // Test the same E action that runs after leaving the admin hall or
  // climbing the two flights in front of the library.
  const near=(x,z)=>{g.P.x=x;g.P.z=z;return box.RPGX.hint();};
  const saved=cl.S(),seen=[];
  saved.ssit=4;
  g.P.st=42;g.toast=t=>seen.push(t);
  assert.match(near(-14.15,210.6),/계단에 앉아 쉬기/);
  assert.equal(box.RPGX.interact(),true);
  assert.doesNotMatch(seen.at(-1),/중도|아크로/);
  assert.equal(g.P.st,50);
  assert.equal(saved.ssit,4,"A remote flight must not complete the library title");
  for(const r of flights){
    const [p,q]=r.p;
    assert.match(near((p[0]+q[0])/2,(p[1]+q[1])/2),/중도 계단/);
  }
  assert.equal(box.RPGX.interact(),true);
  assert.match(seen.at(-1),/중도 계단/);
  assert.equal(saved.ssit,5);
  assert.equal(g.P.st,58);
  g.facing=b;
  assert.equal(box.RPGX.hint(),undefined,"Let the building prompt through");
  g.facing=null;
  await verifyStructure(scene,porch,g,box,floor);
  campus.hm.v=values;
  console.log("PASS Acropolis",survey?"mountain":"fallback",{rays,peak,edging});
}

async function withMountains() {
  await check(false);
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
  await check(true);
}
withMountains().catch(e=>{console.error(e);process.exitCode=1;});
