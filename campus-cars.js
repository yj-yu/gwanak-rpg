// Keep parked cars batched until a player opens a door. The same body then
// stays where the driver leaves it, even if its original lot leaves the LOD.
(function(){
"use strict";
const T=window.THREE,cells=new Map(),byId=new Map(),moved=new Set(),traffic=new WeakMap();
const providers=new Set();
const cell=v=>Math.floor(v/32);
const close=(x,z,p,r)=>Math.abs(p.x-x)<=r&&Math.abs(p.z-z)<=r;
function shown(mesh){for(let o=mesh;o;o=o.parent){if(!o.visible)return false;if(o.isScene)return true;}return false;}
function register(poses,visible,take){
  poses.forEach((p,i)=>{
    const key=cell(p.x)+","+cell(p.z);
    if(!cells.has(key))cells.set(key,[]);
    const id="p:"+p.x.toFixed(1)+":"+p.z.toFixed(1);
    const car={id,x:p.x,y:p.y,z:p.z,ry:p.ry,model:p.model,visible:()=>visible(i),take:()=>take(i),source:"parked"};
    cells.get(key).push(car);byId.set(id,car);
  });
}
function* parked(x=0,z=0,r=Infinity){
  function* inCell(cars){for(const c of cars)if(!c.lease&&close(x,z,c,r)&&c.visible())yield c;}
  if(Number.isFinite(r)){
    for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(z-r);j<=cell(z+r);j++){
      const cars=cells.get(i+","+j);if(cars)yield* inCell(cars);
    }
  }else for(const cars of cells.values())yield* inCell(cars);
  for(const c of moved)if(!c.held&&close(x,z,c,r)&&shown(c.lease.mesh))yield c;
}
function trafficCar(t,index){
  const mesh=t.o;
  let c=traffic.get(t);
  if(!c){
    c={id:"t:"+index,t,model:mesh.name,source:"traffic",take(){
      const pos=mesh.position.clone(),rotation=mesh.quaternion.clone(),parent=mesh.parent,visible=mesh.visible;
      t.taken=true;t._wheels?.release?.();t._wheels=null;
      return {mesh,restore(){
        FleetModels.occupant(mesh,0,c.model!=="cybercab");
        t._wheels?.release?.();t._wheels=null;
        t.taken=false;t.yaw=null;mesh.position.copy(pos);mesh.quaternion.copy(rotation);mesh.visible=visible;
        if(parent&&mesh.parent!==parent)parent.add(mesh);
        delete mesh.userData.vp;delete mesh.userData.vid;
      }};
    }};
    traffic.set(t,c);
  }
  if(!c.lease)Object.assign(c,{x:mesh.position.x,y:mesh.position.y,z:mesh.position.z,ry:mesh.rotation.y});
  return c;
}
function resolve(id){
  if(byId.has(id))return byId.get(id);
  for(const c of moved)if(c.id===id)return c;
  for(const entries of providers)for(const c of entries())if(c.id===id)return c;
  if(typeof id!=="string"||!/^t:\d+$/.test(id))return null;
  const i=Number(id.slice(2)),t=window.ASSETS?.traffic?.[i];
  return t?trafficCar(t,i):null;
}
function* candidates(x,z,r){
  yield* parked(x,z,r);
  for(const entries of providers)for(const c of entries())if(!c.lease&&close(x,z,c,r)&&c.visible())yield c;
  for(const [i,t] of (window.ASSETS?.traffic||[]).entries()){
    if(t.taken||!close(x,z,t.o.position,r)||!shown(t.o))continue;
    const c=trafficCar(t,i);if(c)yield c;
  }
}
function claim(c,network=false){
  if(c.held||c.coast)return;
  if(!c.lease){
    const lease=c.take();if(!lease?.mesh)return;
    c.home={x:c.x,y:c.y,z:c.z,ry:c.ry,source:c.source,v:c.v};
    c.lease=lease;moved.add(c);
  }
  c.network=network;c.held=true;return c.lease.mesh;
}
function leave(c,x,z,yaw){
  Object.assign(c,{held:false,source:"parked",v:0,x,z,y:c.lease.mesh.position.y,ry:yaw});
}
function release(c){
  if(!c?.lease)return;
  window.Vehicles?.paintCondition?.(c.lease.mesh,100);delete c.hp;delete c.coast;
  c.lease.restore();Object.assign(c,c.home);c.lease=null;c.held=false;c.network=false;c.home=null;moved.delete(c);
}
function reset(){for(const c of moved)if(!c.network)release(c);}
// Use the same coordinate hash for parking in every district and on every client.
let fleetHour=Math.floor(Date.now()/3600000),pendingTraffic=false;
const trafficModels=(hour=fleetHour)=>FleetSpawn.trafficModels(hour);
function syncTraffic(hour){
  if(!Number.isSafeInteger(hour))return;
  fleetHour=hour;
  const slot=FleetSpawn.rareSlot,t=window.ASSETS?.traffic?.[slot],desired=trafficModels()[slot];
  pendingTraffic=false;
  if(!t||t.o.name===desired)return;
  if(t.taken||t.skidding){pendingTraffic=true;return;}
  const old=t.o,mesh=FleetModels.create(desired,undefined,true);mesh.name=desired;
  mesh.position.copy(old.position);mesh.quaternion.copy(old.quaternion);mesh.visible=old.visible;
  FleetModels.occupant(mesh,0,true);old.parent?.add(mesh);old.removeFromParent();
  t.o=mesh;traffic.delete(t);
}
const patches=[],distant=new Map();
let indexRequest;
function loadDistanceModels(){
  if(indexRequest)return;
  indexRequest=fetch("models/fleet-distance.json").then(r=>r.ok?r.json():{}).then(rows=>{
    for(const [id,row] of Object.entries(rows)){
      const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(row.indices):Uint8Array.from(atob(row.indices),c=>c.charCodeAt(0));
      const index=new T.BufferAttribute(new Uint16Array(bytes.buffer),1);
      distant.set(id,{vertices:row.vertices,index,geometry:null});
    }
  }).catch(()=>{}); // The full model is already available offline.
}
function distanceGeometry(model,full){
  // The index can arrive before any parking lot. Bind it to an existing batch's
  // attributes when used, without creating every full-detail rig in the fetch callback.
  const row=distant.get(model);
  if(!row||row.vertices!==full.attributes.position.count)return full;
  if(!row.geometry){
    const geo=new T.BufferGeometry();
    for(const [key,attribute] of Object.entries(full.attributes))geo.setAttribute(key,attribute);
    geo.setIndex(row.index);geo.boundingSphere=full.boundingSphere;row.geometry=geo;
  }
  return row.geometry;
}
setInterval(()=>{
  if(pendingTraffic)syncTraffic(fleetHour);
  const camera=window.__g?.camera;if(!camera)return;
  for(const b of patches){
    const distance=Math.hypot(camera.position.x-b.x,camera.position.z-b.z)-b.radius;
    b.mesh.visible=distance<b.far;
    b.mesh.geometry=distance>45?distanceGeometry(b.model,b.full):b.full;
  }
},700);
function* placeSteps(parent,poses,shadow=true,far=420,root=new T.Group()){
  loadDistanceModels();
  const batches=new Map();
  root.userData.__pfDone=true;parent.add(root);
  for(const [i,p] of poses.entries()){
    if(i%64===0)yield;
    const model=FleetSpawn.parkedModel(p.x,p.z),cx=Math.floor(p.x/160),cz=Math.floor(p.z/160);
    const key=cx+","+cz+":"+model;
    if(!batches.has(key))batches.set(key,{model,items:[]});
    batches.get(key).items.push({...p,model});
  }
  const dummy=new T.Object3D(),zero=new T.Matrix4().makeScale(0,0,0);
  for(const {model,items} of batches.values()){
    yield;
    const rest=FleetModels.parked(model);
    const im=new T.InstancedMesh(rest.geometry,rest.material,items.length);
    im.name="parked-"+model;im.userData.__pfDone=true;
    im.castShadow=shadow;im.receiveShadow=true;
    items.forEach((p,i)=>{
      dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx||0,p.ry||0,p.rz||0,"YXZ");
      dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);
    });
    im.computeBoundingSphere();root.add(im);
    const {center,radius}=im.boundingSphere;
    patches.push({mesh:im,x:center.x,z:center.z,far,radius,model,full:rest.geometry});
    register(items,()=>shown(im),i=>{
      const matrix=new T.Matrix4();im.getMatrixAt(i,matrix);
      const mesh=FleetModels.create(model,undefined,true);
      im.setMatrixAt(i,zero);im.instanceMatrix.needsUpdate=true;
      return {mesh,restore(){
        mesh.removeFromParent();im.setMatrixAt(i,matrix);im.instanceMatrix.needsUpdate=true;
      }};
    });
  }
  return root;
}
function place(parent,poses,shadow,far){
  const root=new T.Group(),steps=placeSteps(parent,poses,shadow,far,root);
  // Attach the lot immediately. Wait until the next slice for its first model.
  if(!steps.next().done){
    const advance=deadline=>{
      do{if(steps.next().done)return true;}while(performance.now()<deadline);
      return false;
    };
    if(window.BuildQueue?.slices)BuildQueue.slices("PARKED-CARS",advance);else advance(Infinity);
  }
  return root;
}
window.CampusCars={placeSteps,register,registerDynamic:provider=>providers.add(provider),place,syncTraffic,trafficModels,parked,candidates,id:c=>c?.id,resolve,claim,leave,release,reset};
})();
