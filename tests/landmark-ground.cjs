// node tests/landmark-ground.cjs
// Inspect the bases of the merged signs, including on a low-end phone where
// the road grade can finish after the original 25-second cutoff.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm");
const THREE=require("../three.min.js"),D=require("../campus.json");
const src=fs.readFileSync(require.resolve("../landmarks2.js"),"utf8");
const sign=fs.readFileSync(require.resolve("../sign-lettering.js"),"utf8");
const height=(x,z)=>19+.031*x+.041*z;
function build(mode){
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
  assert.deepEqual(warn,[]);assert(w.Landmarks2.ready);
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
const fallback=build("off");
assert.deepEqual(build("error"),fallback);
assert.notDeepEqual(ready,fallback);
console.log("PASS grounded signs",ready.length,"ready, late, disabled and failed roads");