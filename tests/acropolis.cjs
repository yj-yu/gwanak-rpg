// node tests/acropolis.cjs
// Use the production builders, first with the fallback grid, then the mountain survey.
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const assert=require("node:assert/strict");
const THREE=require("../three.min.js"),campus=require("../campus.json");
const build=require("./landmark-water-init.cjs");
const script=name=>fs.readFileSync(path.join(__dirname,"..",name),"utf8");

function check(survey){
  // The library also wraps Roads.surfaceH for its tunnel and nearby stairs.
  // Check that the wrapper uses the same landing profile as the visible treads.
  const box=build(false),{Landmarks:lm,__g:g}=box,{scene}=g;
  const mapped=(x,z)=>lm.stairFloor(x,z)??lm.plazaFloor(x,z)??lm._dbg.gH(x,z);
  g.hAt=g.campusHeight=lm._dbg.gH;
  g.P={x:0,z:0};
  g.B=campus.b.filter(b=>["62","62-1"].includes(b.d)).map(b=>({
    ...b,dong:b.d,mesh:new THREE.Mesh(),bb:[0,225,175,415]
  }));
  box.Roads={surfaceH:mapped,groundHeight:lm._dbg.gH};
  box.BuildQueue={add:(key,fn)=>fn(),slices(){}};
  box.setInterval=()=>{};
  for(const name of ["building-geometry.js","facade-opening.js","central-library.js"]){
    vm.runInContext(script(name),box,{filename:name});
  }
  assert.ok(box.CentralLib.surfaceHooked,box.CentralLib.error);
  const floor=box.Roads.surfaceH;
  const stairs=scene.getObjectByName("lm-steps");
  const grass=scene.getObjectByName("acro-garden");
  const flights=campus.r.filter(r=>r.t==="steps"&&lm.acroStair(...r.p));
  assert.equal(flights.length,2);
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));

  let rays=0,peak=0,edging=0;
  const lanes=[];
  for(const {p} of flights){
    const [b,a]=p;
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
    const at=(t,w)=>[a[0]+ux*t-uz*w,a[1]+uz*t+ux*w];
    lanes.push((s,w)=>at(s*length,w));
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
  console.log("PASS Acropolis",survey?"mountain":"fallback",{rays,peak,edging});
}

check(false);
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
  check(true);
}
withMountains().catch(e=>{console.error(e);process.exitCode=1;});
