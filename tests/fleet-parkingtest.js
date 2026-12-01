// Run with node tests/fleet-parkingtest.js. The clock and index response are controlled independently.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const T=require("../three.min.js");
const indices=require("../models/fleet-distance.json");
global.window=global;global.THREE=T;
require("../fleet-specs.js");require("../fleet-details.js");require("../fleet-models.js");
const source=fs.readFileSync(require.resolve("../campus-cars.js"),"utf8");
const poses=new Map();
for(let x=0;poses.size<Object.keys(indices).length;x++){
  const id=FleetSpawn.parkedModel(x,0);
  if(!poses.has(id))poses.set(id,{x,y:0,z:0,ry:0});
}
async function run(arrival,queued){
  const calls=[],jobs=[],scene=new T.Scene();
  let reply,tick;
  const context={
    THREE:T,FleetSpawn,performance,atob,
    __g:{camera:{position:new T.Vector3()}},
    FleetModels:{...FleetModels,
      parked(id){calls.push(id);return FleetModels.parked(id);},
      parkedGeometry(id){throw Error("Index fetch requested an unplaced rig "+id);}
    },
    fetch:()=>new Promise(resolve=>{reply=()=>resolve({ok:true,json:async()=>indices});}),
    setInterval:fn=>{tick=fn;}
  };
  if(queued)context.BuildQueue={slices:(name,fn)=>jobs.push(fn)};
  context.window=context;
  vm.runInNewContext(source,context);
  const deliver=async()=>{reply();await new Promise(resolve=>setImmediate(resolve));};
  const lot=context.CampusCars.place(scene,[...poses.values()]);
  assert.equal(lot.parent,scene);
  if(queued)assert.equal(lot.children.length,0);
  if(arrival==="before"){await deliver();if(queued)assert.equal(calls.length,0);}
  if(queued){
    let done;
    do{
      const before=calls.length;
      done=jobs[0](0); // expire the slice after one step
      assert(calls.length-before<=1,"multiple cold models in one expired slice");
    }while(!done);
  }
  assert.equal(lot.children.length,poses.size);
  assert.equal(calls.length,poses.size);
  const full=new Map(lot.children.map(mesh=>[mesh,mesh.geometry]));
  context.__g.camera.position.set(120,0,120);tick();
  if(arrival==="after"){
    for(const [mesh,geo] of full)assert.equal(mesh.geometry,geo);
    await deliver();tick();
  }
  for(const [mesh,geo] of full){
    const id=mesh.name.slice("parked-".length),row=indices[id],far=mesh.geometry;
    assert.notEqual(far,geo);
    for(const [key,attribute] of Object.entries(geo.attributes))assert.equal(far.attributes[key],attribute);
    assert.equal(far.boundingSphere,geo.boundingSphere);
    assert.deepEqual(Buffer.from(far.index.array.buffer),Buffer.from(row.indices,"base64"));
    context.__g.camera.position.copy(mesh.boundingSphere.center);tick();
    assert.equal(mesh.geometry,geo);
    context.__g.camera.position.set(120,0,120);tick();assert.equal(mesh.geometry,far);
    const pose=poses.get(id),record=context.CampusCars.resolve("p:"+pose.x.toFixed(1)+":0.0");
    const original=new T.Matrix4(),leased=new T.Matrix4();
    mesh.getMatrixAt(0,original);
    assert.equal(context.CampusCars.claim(record).userData.fleetId,id);
    mesh.getMatrixAt(0,leased);assert.equal(leased.determinant(),0);
    context.CampusCars.release(record);
    mesh.getMatrixAt(0,leased);assert(leased.equals(original));
  }
}
(async()=>{
  await run("before",true);await run("after",true);await run("after",false);
  console.log("PASS seven parked models, sliced and synchronous placement, early/late distance indices, shared attributes and near/far swaps");
})().catch(e=>{console.error(e);process.exitCode=1;});
