// node --expose-gc tests/placement-lifetime.cjs
// Keep the placement editor alive but retire the instance batches it visited.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const {isWeakMap}=require("node:util").types;
const T=require("../three.min.js");
const source=fs.readFileSync(require.resolve("../placement-fix.js"),"utf8");
const scene=new T.Scene();
const Roads={ready:true,isRoad:()=>false,isCrosswalk:()=>false,lift:()=>0};
const w={Roads,ASSETS:{ready:true},__g:{scene,B:[],standingHeight:()=>0,buildingAt:()=>false}};
vm.runInNewContext(source,{window:w,THREE:T,Roads,performance,URLSearchParams,location:{search:""},
  setTimeout(fn,ms){if(ms===900)setImmediate(fn);}});
const editor=w.PlacementFix;
const refs=[];
async function visit(){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(.2,1,.2),new T.MeshBasicMaterial(),4096);
  const matrix=new T.Matrix4();
  mesh.count=6;
  for(let i=0;i<mesh.count;i++)mesh.setMatrixAt(i,matrix.makeTranslation(0,.5,i*2));
  const end=new T.Matrix4().makeTranslation(-123,67,-890);
  mesh.setMatrixAt(3569,end);
  scene.add(mesh);
  let [probe]=editor._dbg.collect(w.__g,new Set(),new WeakMap());
  assert.equal(probe.snap.length,16*mesh.count,"should only snapshot the six active placements");
  probe=null;
  await editor.sweep();
  assert(editor._seen.has(mesh));
  assert.equal(editor._seen.get(mesh),mesh.count);
  assert.equal(editor._dbg.collect(w.__g,new Set(),editor._seen).length,0);
  mesh.getMatrixAt(3569,matrix);
  assert.deepEqual(matrix.elements,end.elements);
  scene.remove(mesh);
  refs.push(new WeakRef(mesh),new WeakRef(mesh.instanceMatrix.array));
}
(async()=>{
  await visit();
  assert(isWeakMap(editor._seen),"placement history should not own removed meshes");
  if(global.gc){
    for(let i=0;i<6;i++){await new Promise(resolve=>setImmediate(resolve));global.gc();}
    assert(refs.every(ref=>ref.deref()===undefined),"retired mesh or matrix still reachable");
  }
  assert.equal(editor.stats.passes,1);
  console.log("PASS placement history"+(global.gc?" and matrix collection":""));
})().catch(e=>{console.error(e);process.exitCode=1;});
