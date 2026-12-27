// node tests/landmark-water-init.cjs
// A pond material can be used as soon as the mesh is attached. Exercise the
// real builder, both during publication and once the other landmarks exist.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const path=require("node:path");
const Three=require("../three.min.js"),D=require("../campus.json");
const code=fs.readFileSync(path.join(__dirname,"..","landmarks.js"),"utf8");

function exercise(withLight,configure,runBoot){
  const scene=new Three.Scene(),camera=new Three.PerspectiveCamera();
  const sun=new Three.DirectionalLight(0xfcdb93,1.2);
  if(withLight)scene.add(sun);
  const notices=[],jobs=[],early=[];
  class Group extends Three.Group{
    add(...objects){
      const result=super.add(...objects);
      for(const o of objects)if(o.name==="lm-jaha-water"){
        try{ o.onBeforeRender(); early.push(null); }
        catch(e){ early.push(String(e)); }
      }
      return result;
    }
  }
  const paint=new Proxy({},{get:(t,k)=>t[k]||(()=>paint)});
  const box={
    THREE:{...Three,Group},performance,innerWidth:1424,innerHeight:880,navigator:{userAgent:"test"},
    __g:{scene,camera,D,dayIdx:()=>0,GATE:[-219,-438],hourOf:()=>12,buildingAt:()=>null},
    ASSETS:{ready:true},CampusWalkways:{width:()=>3.6},SignLettering:{line(){},contain(w,h){return [w,h];}},
    WoodlandTrees:{
      geometry:()=>new Three.BoxGeometry(),material:()=>new Three.MeshBasicMaterial(),tint:c=>c
    },
    console:{log(){},warn:(s,e)=>notices.push([s,e?.stack||String(e)])},
    location:{search:""},URLSearchParams,addEventListener(){},requestAnimationFrame(){},
    setTimeout(fn){jobs.push(fn);},
    document:{body:{dataset:{season:"spring"},classList:{contains:()=>false}},
      createElement:()=>({getContext:()=>paint})}
  };
  box.window=box;configure?.(box);
  vm.runInNewContext(code,box,{filename:"landmarks.js"});
  const boot=jobs.find(f=>f.name==="boot");
  assert.ok(boot);
  if(runBoot)runBoot(boot,box,jobs);else boot();
  assert.deepEqual(notices,[]);
  assert.equal(box.Landmarks.ready,true);
  const water=scene.getObjectByName("lm-jaha-water");
  assert.ok(water);
  assert.deepEqual(early,[null],"water should be renderable even during scene construction");
  water.onBeforeRender();
  if(withLight){
    assert.equal(water.material.uniforms.uLight.value.getHex(),sun.color.getHex());
    sun.color.setHex(0xd0d9eb);
    water.onBeforeRender();
    assert.equal(water.material.uniforms.uLight.value.getHex(),sun.color.getHex());
  }
  return box;
}

module.exports=exercise;
if(require.main===module){
  exercise(false);
  exercise(true);
  console.log("PASS pond initialization, immediate draw and subsequent sunlight changes");
}
