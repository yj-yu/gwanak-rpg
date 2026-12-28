// Run with node tests/fleet-parkingtest.js. Placement, paint, contact shadows, distance meshes and leases without a browser.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const T=require("../three.min.js");
global.window=global;global.THREE=T;
require("../fleet-specs.js");require("../fleet-details.js");require("../fleet-generic.js");require("../fleet-models.js");
const source=fs.readFileSync(require.resolve("../campus-cars.js"),"utf8");
const poses=new Map();
for(let x=0;poses.size<FleetGeneric.ids.length&&x<5000;x++){
  const id=FleetSpawn.parkedModel(x,0);
  if(!poses.has(id))poses.set(id,{x:poses.size*3,y:0,z:0,ry:0,at:x});
}
assert.equal(poses.size,FleetGeneric.ids.length);
for(const [id,p] of poses)p.x=p.at;
// 비율: 흰색, 검정, 회색, 은색이 대부분이고 유채색은 열에 하나 안팎
let vivid=0;const share={},N=20000;
for(let i=0;i<N;i++){
  const x=i*2.5,z=(i%97)*5,id=FleetSpawn.parkedModel(x,z);share[id]=(share[id]||0)+1;
  const c=new T.Color(FleetGeneric.colour("g_sedan",FleetSpawn.parkedPaint(x,z))).getHSL({});
  if(c.s>.2)vivid++;
}
assert(vivid/N>.05&&vivid/N<.15,"vivid paint share "+vivid/N);
assert((share.g_sedan+share.g_large)/N>.36&&share.g_suv/N>.27&&share.g_truck/N>.02,JSON.stringify(share));
function run(queued,distance,off=false){
  const calls=[],jobs=[],scene=new T.Scene();let tick;
  const context={
    THREE:T,FleetSpawn,FleetGeneric,performance,
    __g:{scene,camera:{position:new T.Vector3(0,2,-4000)}},
    location:{search:""},innerWidth:1400,innerHeight:900,
    FleetModels:{...FleetModels,parkedFar(id){calls.push(id);return FleetModels.parkedFar(id);}},
    setInterval:fn=>{tick=fn;}
  };
  if(queued)context.BuildQueue={off,slices:(name,fn,rank)=>{
    if(name==="PARKED-CARS")assert.equal(rank,off?undefined:distance);
    jobs.push(fn);
  }};
  context.window=context;
  vm.runInNewContext(source,context);
  const lot=context.CampusCars.place(scene,[...poses.values()],true,420,distance);
  assert.equal(lot.parent,scene);
  if(queued){
    assert.equal(lot.children.length,0);
    let done;
    do{
      const before=calls.length;
      done=jobs[0](0); // expire the slice after one step
      assert(calls.length-before<=1,"multiple cold models in one expired slice");
    }while(!done);
  }
  const cars=lot.children.filter(m=>m.name!=="parked-contact"),floors=lot.children.filter(m=>m.name==="parked-contact");
  assert.equal(calls.length,cars.length);
  assert.equal(floors.reduce((n,m)=>n+m.count,0),poses.size);
  assert.equal(cars.reduce((n,m)=>n+m.count,0),poses.size);
  const pools=()=>scene.children.filter(m=>m.name.startsWith("parked-near-"));
  const drawn=()=>{let n=0;const m=new T.Matrix4();for(const mesh of cars)for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,m);if(m.determinant()!==0)n++;}return n;};
  for(const mesh of cars){
    const id=mesh.name.slice("parked-".length);
    assert(mesh.instanceColor,id+" has no paint");
    assert.equal(mesh.geometry,FleetModels.parkedFar(id));
  }
  // Walk past every car: the detailed copy replaces exactly the cars around the camera, never both.
  for(const pose of poses.values()){
    context.__g.camera.position.set(pose.x,2,6);
    for(let k=0;k<FleetGeneric.ids.length+1;k++)tick();
    const near=[...poses.values()].filter(p=>Math.hypot(p.x-pose.x,6)<58).length;
    assert.equal(pools().reduce((n,m)=>n+m.count,0),near);
    assert.equal(drawn(),poses.size-near);
  }
  for(const mesh of pools())assert.equal(mesh.geometry,FleetModels.parkedGeometry(mesh.name.slice(12)));
  context.__g.camera.position.set(0,2,-4000);tick();
  assert.equal(pools().reduce((n,m)=>n+m.count,0),0);assert.equal(drawn(),poses.size);
  for(const [id,pose] of poses){
    const record=context.CampusCars.resolve("p:"+pose.x.toFixed(1)+":0.0");
    const mesh=cars.find(m=>m.name==="parked-"+id),original=new T.Matrix4(),leased=new T.Matrix4();
    let slot=0;for(;slot<mesh.count;slot++){mesh.getMatrixAt(slot,original);if(Math.abs(original.elements[12]-pose.x)<.01)break;}
    if(slot===mesh.count)continue; // another 160 m cell holds this one
    const hidden=()=>floors.reduce((n,f)=>{for(let i=0;i<f.count;i++){f.getMatrixAt(i,leased);if(leased.determinant()===0)n++;}return n;},0);
    assert.equal(context.CampusCars.claim(record).userData.fleetId,id);
    mesh.getMatrixAt(slot,leased);assert.equal(leased.determinant(),0);assert.equal(hidden(),1);
    context.CampusCars.release(record);
    mesh.getMatrixAt(slot,leased);assert(leased.equals(original));assert.equal(hidden(),0);
    // Taking a car that is drawn in detail removes the detailed copy at once.
    context.__g.camera.position.set(pose.x,2,6);for(let k=0;k<9;k++)tick();
    const before=pools().reduce((n,m)=>n+m.count,0);
    context.CampusCars.claim(record);assert.equal(pools().reduce((n,m)=>n+m.count,0),before-1);
    context.CampusCars.release(record);tick();assert.equal(pools().reduce((n,m)=>n+m.count,0),before);
    context.__g.camera.position.set(0,2,-4000);tick();
  }
}
run(true);run(false);run(true,()=>300);run(true,()=>560,true);
console.log("PASS generic parked cars: mix, paint, sliced and synchronous placement, contact shadows, near/far swaps and leases",share);
