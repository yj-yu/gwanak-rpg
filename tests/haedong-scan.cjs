// node tests/haedong-scan.cjs
// A read-only inspection should not unfold the rest of campus. Placement
// can replace the array while the cleanup coroutine is between frames.
"use strict";
const T=require("../three.min.js"),assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../b303.js"),"utf8");
function setup(){
  const scene=new T.Scene(),G={scene,B:[]},building={mesh:null};
  const window={THREE:T,__isMobile:true};
  const marker="(function wait(n)";
  assert(src.includes(marker));
  Function("window","location","G0","building",src.slice(0,src.indexOf(marker))+
    "G=G0;b=building;Y0=148;API.ready=true;API.scan=clearSite;})();")(window,{search:""},G,building);
  function add(n,x=0,z=0){
    const m=new T.InstancedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial(),n);
    m.position.set(x,0,z);scene.add(m);return m;
  }
  return {G,building,window,api:window.B303,add};
}
const pose=(x,z)=>new T.Matrix4().makeTranslation(x,132,z);
const inside=pose(16,1275),outside=pose(-230,-438);
{
  const {G,building,window,api,add}=setup(),saved=new WeakMap(),wakes=[];
  const fold=m=>{
    const a=m.instanceMatrix,backup=a.array;
    saved.set(a,backup);
    Object.defineProperty(a,"array",{configurable:true,get(){
      wakes.push(m);saved.delete(a);
      const v=backup.slice();
      Object.defineProperty(a,"array",{configurable:true,writable:true,value:v});
      return v;
    }});
  };
  window.MemDiet={batchView:a=>saved.get(a)??a.array};
  const far=add(530),hit=add(259,16,1275);
  hit.setMatrixAt(128,outside);
  const skip=[add(1),add(1),add(1),add(1),add(1)];
  skip[0].instanceMatrix.setUsage(T.DynamicDrawUsage);
  skip[1].userData.sports=true;skip[2].userData.b303=true;
  G.B.push({ch:{im:skip[3]}});building.mesh=skip[4];
  for(const m of skip)m.setMatrixAt(0,inside);
  for(const m of [far,hit,...skip])fold(m);
  api.clearSite();
  assert.equal(api.cleared.inst,258);
  assert.equal(wakes.length,1,"only a mesh edited on the site should wake");
  assert.equal(wakes[0],hit);
  assert.equal(hit.instanceMatrix.version,1);
  assert.equal(hit.instanceMatrix.array[0],0);
  assert.equal(hit.instanceMatrix.array[128*16],1);
  api.clearSite();
  assert.equal(api.cleared.inst,258);
  assert.equal(wakes.length,1);
}
for(const entered of [false,true]){
  const {api,add}=setup(),m=add(257),a=m.instanceMatrix;
  m.setMatrixAt(256,entered?outside:inside);
  const it=api.scan();
  assert.equal(it.next().done,false);
  assert.equal(it.next().done,false);
  const old=a.array;
  a.array=old.slice();m.setMatrixAt(256,entered?inside:outside);
  while(!it.next().done){}
  assert.equal(api.cleared.inst,+entered,"read the new backing array after yielding");
  assert.equal(a.array[256*16],entered?0:1);
  assert.equal(old[256*16],1);
}
console.log("OK 303 cleanup: folded matrices, scene transforms, skips, writes and a new array between slices");
