// node tests/landmark-ground.cjs
// Inspect the bases of the merged signs, including on a low-end phone where
// the road grade can finish after the original 25-second cutoff.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm");
const THREE=require("../three.min.js"),D=require("../campus.json");
const src=fs.readFileSync(require.resolve("../landmarks2.js"),"utf8");
const sign=fs.readFileSync(require.resolve("../sign-lettering.js"),"utf8");
const height=(x,z)=>19+.031*x+.041*z;
function build(mode,yard){
  const jobs=[],warn=[];
  const ctx={save(){},restore(){},scale(){},translate(){},fillRect(){},fillText(){},measureText:s=>({width:s.length*12})};
  let now=0;
  const g={D,scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(),B:[],P:{x:999,z:999}};
  g.camera.position.set(999,20,999);
  const roads={ready:mode==="ready",off:mode==="off",error:mode==="error"?"interrupted":null};
  if(roads.ready)roads.surfaceH=height;
  const w={THREE,location:{search:"?server=off"},performance:{now:()=>now},URLSearchParams,
    setTimeout:f=>jobs.push(f),setInterval(){},document:{createElement:()=>({getContext:()=>ctx})},
    console:{warn:(...args)=>warn.push(args.join(" ")),log(){}},ASSETS:{ready:true},
    Roads:roads,RPGX:{},Landmarks:{ready:true},__g:g};
  if(yard){
    g.B=[{dong:"80",inCampus:true,c:[3,0],door:0}];g.NODES=[[3,10]];
    w.ASSETS.furnitureReady=yard==="ready";
    w.ASSETS.spots={bin:yard==="ready"?[[6.6,12.6]]:[]};
    if(yard==="error")w.ASSETS.furnitureError="interrupted";
  }
  w.window=w;
  vm.runInNewContext(sign,w);
  vm.runInNewContext(src,w);
  now=41000;jobs.shift()();
  if(mode==="late"){
    assert(!w.Landmarks2.ready,"assembled signs before the road grade was available");
    assert.equal(g.scene.children.length,0);
    roads.ready=true;roads.surfaceH=height;
    jobs.shift()();
  }
  if(yard==="late"){
    assert(!w.Landmarks2.ready,"placed markers before the initial furniture was known");
    assert.equal(g.scene.children.length,0);
    w.ASSETS.spots.bin.push([6.6,12.6]);
    w.ASSETS.furnitureReady=true;
    jobs.shift()();
  }
  assert.deepEqual(warn,[]);assert(w.Landmarks2.ready);
  if(yard){
    const [stone]=w.Landmarks2.stones;
    assert(stone&&Math.abs(stone.z-12.6)<1e-6);
    assert(Math.abs(stone.x-(yard==="error"?6.6:-.6))<1e-6,"use the free side of the door");
  }
  const root=g.scene.getObjectByName("landmarks2");
  const stops=w.Landmarks2.list().filter(s=>s.id==="bus");
  const result=[];
  assert(stops.length>20);
  for(const stop of stops){
    let base=Infinity,top=-Infinity;
    root.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh||o.material.map)return;
      const p=o.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        if(Math.hypot(p.getX(i)-stop.x,p.getZ(i)-stop.z)>.3)continue;
        base=Math.min(base,p.getY(i));top=Math.max(top,p.getY(i));
      }
    });
    assert(Math.abs(top-base-2.8)<.0001);
    if(roads.ready)assert(Math.abs(base-height(stop.x,stop.z))<.0001,stop.name+" base "+base);
    result.push([stop.x,stop.z,base]);
  }
  return result;
}
const ready=build("ready");
assert.deepEqual(build("late"),ready);
assert.deepEqual(build("ready","ready"),build("ready","late"));
assert.deepEqual(build("late","late"),ready);
assert.deepEqual(build("ready","error"),ready);
const fallback=build("off");
assert.deepEqual(build("error"),fallback);
assert.notDeepEqual(ready,fallback);
console.log("PASS grounded signs",ready.length,"ready, late, disabled and failed roads");