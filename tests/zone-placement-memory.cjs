// node tests/zone-placement-memory.cjs
// Exercise the production generator, camera and season callbacks on campus paths.
"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),T=require("../three.min.js");
const D=require("../campus.json"),source=require("node:fs").readFileSync(require.resolve("../zone-match.js"),"utf8");
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),BYDONG=new Map(D.b.map(b=>[b.d,b]));
const post=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1);
post.setMatrixAt(0,new T.Matrix4().makeTranslation(93,50,152));scene.add(post);
const w={
  THREE:T,performance,Event,location:{search:"?gfx=low"},navigator:{},document:{body:{dataset:{season:"spring"}}},
  Roads:{off:true},RealDetails:{ready:true},ZoneAssets:{ready:true},ASSETS:{spots:{bin:[[85,168]]}},
  WoodlandTrees:{geometry:()=>new T.BoxGeometry(),material:()=>new T.MeshLambertMaterial(),tint(){}},
  __g:{D,BYDONG,scene,camera,hAt(){return 0;}},
  setTimeout(fn){fn();},requestAnimationFrame(fn){w.tick=fn;},dispatchEvent(e){w.ready=e.type;},
};
w.window=w;
// Keep counts only. Taking a reference to the arrays would itself retain them.
const counts="[PG.size,PATHS.length,OTHER.length,OCC.size,USED.length]";
vm.runInNewContext(source.replace("const JA=","window.start="+counts+";const JA=")
  .replace("const root=new T.Group();","window.finished="+counts+";const root=new T.Group();"),w);
const a=w.ZoneMatch;
assert.equal(w.ready,"zonematch:ready",a.error);
assert(a.zones.length&&a.zones.every(z=>!z.err));
assert(w.start.slice(0,4).every(n=>n>0)&&w.start[4]===0);
assert.deepEqual([...w.finished],[0,0,0,0,0],"placement storage still live before upload");
let t=performance.now();
const visit=([x,z],season)=>{
  w.document.body.dataset.season=season;camera.position.set(x,60,z);
  for(let i=0;i<7;i++)w.tick(t+=105);
  a.season(season);assert(!a._err,a._err);
  return scene.getObjectByName("zone-match").children.filter(o=>o.visible).map(o=>[
    o.name,o.count,o.instanceMatrix.array.slice(0,o.count*16),
    o.instanceColor?.array.slice(0,o.count*3)
  ]);
};
const first=visit(a.zones[0].c,"spring");assert(first.length);
assert.deepEqual(visit([3200,3200],"winter"),[]);
assert.deepEqual(visit(a.zones[0].c,"spring"),first);
console.log("PASS zone placement released before upload, camera and season round trip");
