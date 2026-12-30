// node tests/mountain-view.cjs
// Consecutive view changes must submit exactly the ranges of the current camera.
// The separate picking surface keeps all fine tiles, including hidden ones.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const world={THREE:{...T,TextureLoader:class{load(){return new T.Texture();}}},Forest:{},DecompressionStream};
const source=fs.readFileSync(require.resolve("../mountain-terrain.js"),"utf8");
const fetch=async f=>new Response(fs.readFileSync(require.resolve("../"+f)));
Function("window","location","matchMedia","Image","fetch","console",source)(
  world,{search:""},()=>({matches:true}),class{async decode(){throw Error("no images");}},fetch,{warn(){}});
(async()=>{
  const camera=new T.PerspectiveCamera(61,560/360,.1,12500),scene=new T.Scene(),terrain=world.MountainTerrain;
  const gl={TRIANGLES:4,UNSIGNED_INT:5125},stats={calls:0,triangles:0};
  let kind,active,submitted=[],draws=0,merged=0;
  function record(start,count){
    submitted.push([kind,start,count].join("/"));
  }
  function extension(){
    const ext={multiDrawElementsWEBGL(mode,counts,first,type,offsets,from,n){
      assert.equal(ext,active,"stale extension after context replacement");
      assert.equal(mode,gl.TRIANGLES);assert.equal(type,gl.UNSIGNED_INT);
      assert(n>0);draws++;
      for(let i=0;i<n;i++){
        const b=offsets[from+i];assert.equal(b%4,0);
        record(b/4,counts[first+i]);merged++;
      }
    }};
    return ext;
  }
  const renderer={getContext:()=>gl,info:{render:stats},extensions:{
    has:k=>k==="WEBGL_multi_draw"&&!!active,get:()=>active
  },capabilities:{getMaxAnisotropy:()=>1}};
  const game=world.__g={camera,scene,renderer,D:{bounds:require("../campus.json").bounds},BASE:40};
  await terrain.load();
  const root=terrain.mount(game),lod=root.children[0];
  scene.updateMatrixWorld(true);
  assert(lod.userData.dynamic,"deferred static visibility would skip newly visible slopes");
  // Height and path queries own the fine arrays for the lifetime of the world.
  // Only the distant index and shading data can release their CPU copies.
  const fine=root.geometry,coarse=lod.children.find(o=>!o.receiveShadow).geometry;
  assert.equal(fine.attributes.position.cpuResident,true);
  assert.equal(fine.index.cpuResident,true);
  assert.equal(coarse.attributes.position,fine.attributes.position);
  for(const attr of [coarse.index,fine.attributes.normal,fine.attributes.uv])assert(!attr.cpuResident);
  assert.equal(terrain.mount(game),root);
  const probe=camera.clone(),ray=new T.Raycaster(new T.Vector3(1100,1600,1470),new T.Vector3(0,-1,0));
  const pick=()=>ray.intersectObject(root,false).map(h=>[h.faceIndex,h.point.y,h.object===root]);
  const before=pick();assert(before.length&&before[0][2]);
  function view(c){
    submitted=[];stats.calls=stats.triangles=0;draws=merged=0;
    lod.update(c);
    for(const o of lod.children)if(o.visible){
      kind=o.receiveShadow;
      const {start,count}=o.geometry.drawRange;
      stats.calls++;stats.triangles+=count/3;record(start,count);
      o.onAfterRender(renderer,scene,c,o.geometry,o.material);
    }
    return {ranges:submitted.sort(),tris:stats.triangles,calls:stats.calls,draws,merged};
  }
  let n=0;
  for(const ext of [extension(),null,extension()]){
    active=ext;
    for(const [x,y,z] of [[-220,170,-441],[1100,807,1470],[420,457,1200]]){
      for(let i=0;i<12;i++){
        const a=i*5*Math.PI/6;
        camera.position.set(x,y,z);camera.lookAt(x+Math.sin(a),y-.17,z+Math.cos(a));camera.updateMatrixWorld();
        const reference=view(probe.copy(camera)),got=view(camera);
        assert.deepEqual(got.ranges,reference.ranges);
        assert.equal(got.tris,reference.tris);
        assert(got.tris>0);n++;
        if(active){assert(got.calls<=4);assert(got.merged>0);}
        else assert.deepEqual(got,reference);
        assert.equal(reference.merged,0);
      }
    }
    assert.deepEqual(pick(),before);
  }
  scene.overrideMaterial=new T.MeshBasicMaterial();
  assert.deepEqual(view(camera),view(probe.copy(camera)));
  console.log("ok",n,"turns, extension replacement, ordinary views and picking");
})().catch(e=>{console.error(e);process.exitCode=1;});
