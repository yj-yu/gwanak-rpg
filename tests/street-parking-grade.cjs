// node tests/street-parking-grade.cjs
// Test the static car poses passed to both the fallback and detailed renderers.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../streetscape.js"),"utf8");
const start=src.indexOf("  for(const p of cars){"),end=src.indexOf("  yield* CampusCars.placeSteps(",start);
assert(start>0&&end>start);
const fit=Function("R","surf","cars","return (function*(){"+src.slice(start,end)+"})();");
const x=-72.29,z=-525.7;
let reads=0;
const poses=Array.from({length:32},(_,i)=>({x:x+i*.05,z:z-i*.07,ry:i*Math.PI/13-.92}));
const original=poses.map(p=>({...p}));
const road=(a,b)=>34.7+(a-x)*.214-(b-z)*.113;
const steps=fit({vehH(a,b){reads++;return road(a,b);}},(a,b)=>road(a,b)+.12,poses);
for(let i=0;i<poses.length;i++){
  assert(!steps.next().done);
  assert(reads<=4*i,"keep one yield per car");
}
assert(steps.next().done);
for(const [i,p] of poses.entries()){
  const {x,z,ry}=p;
  assert.deepEqual({x,z,ry},original[i],"preserve parking station and heading");
  const rotation=new T.Euler(p.rx||0,ry,p.rz||0,"YXZ");
  for(const u of [-.77,.77])for(const d of [-1.34,1.4]){
    const q=new T.Vector3(u,0,d).applyEuler(rotation);
    assert(Math.abs(p.y+q.y-road(x+q.x,z+q.z)-.02)<1e-8,"wheel left the inclined pavement");
  }
}
assert.equal(reads,poses.length*4);
for(const h of [undefined,()=>NaN,()=>8,(a,b)=>a>x?4:5,(a,b)=>(a>x)===(b>z)?4.25:3.75]){
  const p={x,z,ry:0};
  for(const _ of fit({vehH:h},()=>4,[p])){}
  assert.deepEqual(p,{x,z,ry:0,y:4.02},"keep the original pose across separate decks");
}

// Exercise the normal registration, pickup and restore path. Only the body
// and its material are stubs. The instance and shadow matrices are real.
{
  const vm=require("node:vm"),ctx={THREE:T,location:{search:"?gfx=low"},setInterval(){}};
  ctx.window=ctx;vm.createContext(ctx);
  const run=file=>vm.runInContext(fs.readFileSync(require.resolve("../"+file),"utf8"),ctx,{filename:file});
  run("fleet-specs.js");
  ctx.FleetModels={specs:ctx.FleetSpecs,parked:()=>({geometry:new T.BoxGeometry(),material:new T.MeshBasicMaterial()}),create:()=>new T.Group()};
  run("campus-cars.js");
  const api=ctx.CampusCars,p=poses[0],scene=new T.Scene();
  for(const _ of api.placeSteps(scene,[p],false,170)){}
  const id="p:"+x.toFixed(1)+":"+z.toFixed(1),car=api.resolve(id);
  assert.equal(car.model,ctx.FleetSpawn.parkedModel(x,z));
  assert.equal(car.ry,p.ry);assert.equal(car.y,p.y);
  const nearby=()=>[...api.parked(x,z,1)];
  assert.equal(nearby()[0],car);
  const matrix=mesh=>{const m=new T.Matrix4();mesh.getMatrixAt(0,m);return m;};
  const body=scene.getObjectByName("parked-"+car.model);
  const shadow=body.parent.children.find(o=>o.isInstancedMesh&&o!==body);
  const original=matrix(body),shade=matrix(shadow);
  const up=new T.Vector3(0,1,0),expected=up.clone().applyEuler(new T.Euler(p.rx,p.ry,p.rz,"YXZ"));
  for(const m of [original,shade])assert(up.clone().transformDirection(m).distanceTo(expected)<1e-6);
  assert(api.claim(car));assert.equal(nearby().length,0);
  for(const mesh of [body,shadow])assert.equal(matrix(mesh).determinant(),0);
  api.release(car);
  assert.equal(nearby()[0],car);
  assert(matrix(body).equals(original)&&matrix(shadow).equals(shade));
}
console.log("PASS uphill, downhill, crossfall, discontinuous and unavailable parking surfaces");
