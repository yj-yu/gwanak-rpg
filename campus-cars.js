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
    const car={id,x:p.x,y:p.y,z:p.z,ry:p.ry,model:p.model,visible:()=>visible(i),take:()=>take(i),source:"parked",row:p.row};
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
  t._wheels?.release?.();t._wheels=null;
  t.o=mesh;traffic.delete(t);
}
const patches=[];
// 차 밑 접지 그림자: 묶음마다 인스턴스 하나. 그림자맵이 없는 저사양에서도 차가 바닥에 붙어 보인다.
let contactGeo,contactMat;
function contactShadow(items){
  if(!contactGeo){
    contactGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    contactMat=new T.MeshBasicMaterial({color:0x000000,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4});
    contactMat.onBeforeCompile=sh=>{
      sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec4 vUnder;")
        .replace("#include <begin_vertex>","#include <begin_vertex>\nvec2 underSize=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));vUnder=vec4(position.xz*underSize,underSize*.5);");
      // 차체 아래는 짙고 바퀴 바깥으로 35cm 에 걸쳐 풀린다
      sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec4 vUnder;")
        .replace("#include <color_fragment>",`#include <color_fragment>
vec2 under=abs(vUnder.xy)-(vUnder.zw-vec2(.62));
float away=length(max(under,0.))+min(max(under.x,under.y),0.);
diffuseColor.a=.80*pow(1.-smoothstep(-.30,.60,away),1.6);`);
    };
    contactMat.customProgramCacheKey=()=>"car-contact-1";
  }
  const im=new T.InstancedMesh(contactGeo,contactMat,items.length);
  im.name="parked-contact";im.userData.__pfDone=true;im.renderOrder=1;im.raycast=()=>{};
  return im;
}
// 세워 둔 차의 도장 색은 자리로 정해진다. 문을 열어 몰고 나가도 같은 색이다.
// 블렌더로 만든 차(fleet-kit.js)는 모양, 바퀴, 튼 앞바퀴도 자리에서 정해진다.
const lookOf=(model,p)=>window.FleetKit?.look?.(model,p.x,p.z)||undefined;
function paintOf(model,p){
  const paint=window.FleetGeneric?.has(model)?FleetGeneric.colour(model,FleetSpawn.parkedPaint(p.x,p.z)):undefined;
  return window.FleetKit?.paint?FleetKit.paint(model,lookOf(model,p),paint):paint;
}
// 현장 사진에서 버스가 서 있던 자리(dressing/*.json 의 bus). 승용차 대신 서 있기만 하는 중형 버스를 놓는다. 블렌더 차를 껐으면 그냥 승용차다.
const COACH=[[-157.5,-49],[-85,32],[-129,35],[-109,35],[-55.7,100.3],[-80,131.7],[-97,138.5],[-50.5,67.5],[-44,76],[-151.5,103.3],[-154.3,115.8],[-92.3,1118.5],[-99,1153],[-111,1322.5],[86,1444],[89.5,1493]];
// 서 있기만 하는 큰 차: coach 중형 버스, liner 10m 셔틀버스. 답사 자료(cars 의 bus, bigbus)는 자리에 still 로 적혀 온다
const STILL={coach:{width:2.08,length:7.1},liner:{width:2.5,length:10}};
const stillOf=p=>window.Kit&&!window.Kit.off&&!/[?&]kitcars=0\b/.test(window.location?.search||"")?p.still||(COACH.some(([x,z])=>Math.abs(p.x-x)<.12&&Math.abs(p.z-z)<.12)?"coach":null):null;
// 부품 상자(kit.js)로 그리는 묶음. 옛 묶음을 대신하고, 묶음 물체(im)는 거리와 보임을 재는 표로만 남는다.
const lots=[],kitHas=model=>!!window.FleetKit?.has(model);
function showCar(lot,i,on){const c=lot.cars[i];for(let k=0;k<c.length;k+=2)c[k].hide(c[k+1],!on);}
function* dress(lot){
  const {model,items,reach}=lot,batches={},cars=[];
  for(const [i,p] of items.entries()){
    if(i%3===2)yield;
    cars.push(FleetKit.place(batches,model,lookOf(model,p),p,paintOf(model,p),reach));
    lot.cars=cars;showCar(lot,i,false);
  }
  yield;
  if(STILL[model]){// 버스는 다 놓인 뒤에 바닥 그림자를 깐다(받지 못하면 그림자만 남지 않게)
    const im=contactShadow(items),d=new T.Object3D();
    items.forEach((p,i)=>{d.position.set(p.x,p.y+.012,p.z);d.rotation.set(p.rx||0,p.ry||0,p.rz||0,"YXZ");d.scale.set(STILL[model].width+.78,1,STILL[model].length+.70);d.updateMatrix();im.setMatrixAt(i,d.matrix);});
    lot.im.add(im);
  }
  // 자리가 다 놓이면 한 번에 바꾼다
  if(lot.im.isInstancedMesh){lot.im.layers.mask=0;lot.im.dispose();}
  lot.kit=true;lot.on=shown(lot.im);
  items.forEach((p,i)=>{if(p.row){p.row.kit=true;detailed.delete(p.row);}if(lot.on&&!p.row?.taken)showCar(lot,i,true);});
  stale=true;
}
function run(name,steps,distance){
  const advance=deadline=>{do{if(steps.next().done)return true;}while(performance.now()<deadline);return false;};
  if(window.BuildQueue?.slices)BuildQueue.slices(name,advance,BuildQueue.off?undefined:distance);else advance(Infinity);
}
function kitReady(ids){
  const own=new Set(ids),eye=window.__g?.camera?.position,todo=lots.filter(l=>!l.kit&&own.has(l.model));
  if(!todo.length)return;
  if(eye)todo.sort((a,b)=>Math.hypot(a.x-eye.x,a.z-eye.z)-Math.hypot(b.x-eye.x,b.z-eye.z));
  run("kit-cars",(function*(){
    for(const lot of todo)yield* dress(lot);
    // 옛 자세한 묶음은 더 쓰지 않는다
    for(const id of ids){const pool=pools.get(id);if(pool&&!lots.some(l=>l.model===id&&!l.kit)){pool.removeFromParent();pool.dispose();pools.delete(id);}}
  })());
}
// 묶음(160m)은 늘 성긴 차체로 그리고, 카메라 둘레의 차만 차종마다 하나뿐인 자세한 묶음으로 옮겨 그린다.
// 차가 몇 대 늘어도 자세한 차체는 화면 앞 몇십 대로 묶이고 그리기 호출은 차종 수만큼만 는다.
const LITE=/[?&]gfx=low\b/.test(window.location?.search||"")||Math.min(window.innerWidth||1e4,window.innerHeight||1e4)<760;
const NEAR=LITE?34:58,POOL=LITE?20:56,hollow=new T.Matrix4().makeScale(0,0,0);
const pools=new Map(),nearby=[];
let detailed=new Set(),eyeX=NaN,eyeZ=NaN,stale=true;
function poolOf(row,scene){
  let pool=pools.get(row.model);
  if(!pool){
    const rest=FleetModels.parked(row.model);
    pool=new T.InstancedMesh(rest.geometry,rest.material,POOL);
    pool.name="parked-near-"+row.model;pool.userData.__pfDone=true;pool.receiveShadow=true;pool.count=0;pool.visible=false;
    pool.instanceColor=new T.InstancedBufferAttribute(new Float32Array(POOL*3).fill(1),3);
    pool.instanceMatrix.setUsage(T.DynamicDrawUsage);pool.instanceColor.setUsage(T.DynamicDrawUsage);
    pool.raycast=()=>{};
    pools.set(row.model,pool);scene.add(pool);
  }
  return pool;
}
function refine(camera,scene){
  const {x,z}=camera.position;
  if(!stale&&Math.hypot(x-eyeX,z-eyeZ)<4)return;
  stale=false;eyeX=x;eyeZ=z;nearby.length=0;
  for(let i=cell(x-NEAR);i<=cell(x+NEAR);i++)for(let j=cell(z-NEAR);j<=cell(z+NEAR);j++)for(const car of cells.get(i+","+j)||[]){
    const row=car.row;if(!row||row.taken||row.kit||!shown(row.im))continue;
    row.gap=Math.hypot(row.x-x,row.z-z);if(row.gap<NEAR)nearby.push(row);
  }
  nearby.sort((a,b)=>a.gap-b.gap);
  const next=new Set(),used=new Map();let built=0;
  for(const row of nearby){
    const n=used.get(row.model)||0;if(n===POOL)continue;
    // 처음 보는 차종은 가까운 것부터 한 번에 둘까지만 만든다
    if(!pools.has(row.model)){if(kitHas(row.model))continue;if(built===2){stale=true;continue;}built++;}// 곧 부품 상자로 옮길 차종은 새로 만들지 않는다
    const pool=poolOf(row,scene);
    pool.setMatrixAt(n,row.matrix);if(row.paint)pool.setColorAt(n,row.paint);
    pool.castShadow=pool.castShadow||row.im.castShadow;
    used.set(row.model,n+1);next.add(row);
  }
  for(const row of detailed)if(!next.has(row)&&!row.taken&&!row.kit){row.im.setMatrixAt(row.i,row.matrix);row.im.instanceMatrix.needsUpdate=true;}
  for(const row of next)if(!detailed.has(row)){row.im.setMatrixAt(row.i,hollow);row.im.instanceMatrix.needsUpdate=true;}
  detailed=next;
  for(const [model,pool] of pools){
    pool.count=used.get(model)||0;pool.visible=pool.count>0;
    if(!pool.visible)continue;
    pool.instanceMatrix.needsUpdate=true;pool.instanceColor.needsUpdate=true;pool.computeBoundingSphere();
  }
}
setInterval(()=>{
  if(pendingTraffic)syncTraffic(fleetHour);
  const g=window.__g,camera=g?.camera;if(!camera)return;
  for(const b of patches){
    const distance=Math.hypot(camera.position.x-b.x,camera.position.z-b.z)-b.radius,visible=distance<b.far;
    if(b.mesh.visible!==visible){b.mesh.visible=visible;stale=true;}
  }
  for(const lot of lots){
    if(!lot.kit)continue;
    const on=shown(lot.im);if(on===lot.on)continue;
    lot.on=on;lot.items.forEach((p,i)=>{if(!p.row?.taken)showCar(lot,i,on);});
  }
  if(g.scene)refine(camera,g.scene);
},350);
function* placeSteps(parent,poses,shadow=true,reach=420,root=new T.Group()){
  const batches=new Map(),floors=new Map();
  root.userData.__pfDone=true;parent.add(root);
  for(const [i,p] of poses.entries()){
    if(i%64===0)yield;
    const model=stillOf(p)||FleetSpawn.parkedModel(p.x,p.z),cx=Math.floor(p.x/160),cz=Math.floor(p.z/160);
    const key=cx+","+cz+":"+model;
    if(!batches.has(key))batches.set(key,{model,items:[]});
    const item={...p,model},cell=cx+","+cz;
    batches.get(key).items.push(item);
    if(STILL[model])continue;
    if(!floors.has(cell))floors.set(cell,[]);
    item.floor=floors.get(cell);item.slot=item.floor.push(item)-1;
  }
  const dummy=new T.Object3D(),zero=new T.Matrix4().makeScale(0,0,0),paint=new T.Color();
  for(const items of floors.values()){
    yield;
    const im=items.mesh=contactShadow(items);
    items.forEach((p,i)=>{
      const spec=FleetModels.specs[p.model];
      dummy.position.set(p.x,p.y+.012,p.z);dummy.rotation.set(p.rx||0,p.ry||0,p.rz||0,"YXZ");
      dummy.scale.set(spec.width+.78,1,spec.length+.70);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);
    });
    dummy.scale.set(1,1,1);im.computeBoundingSphere();root.add(im);
    const {center,radius}=im.boundingSphere;
    patches.push({mesh:im,x:center.x,z:center.z,far:FleetModels.carFx===false?-Infinity:Math.min(reach,190),radius});
  }
  for(const {model,items} of batches.values()){
    yield;
    const coach=!!STILL[model],ready=coach||kitHas(model),far=ready?null:FleetModels.parkedFar?.(model),rest=ready?null:far?FleetModels.parkedSurface:FleetModels.parked(model);
    const im=ready?new T.Object3D():new T.InstancedMesh(far||rest.geometry,far?rest:rest.material,items.length);
    im.name="parked-"+model;im.userData.__pfDone=true;
    im.castShadow=shadow;im.receiveShadow=true;
    const ground=new T.Box3();
    items.forEach((p,i)=>{
      dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx||0,p.ry||0,p.rz||0,"YXZ");
      dummy.updateMatrix();ground.expandByPoint(dummy.position);
      if(ready){p.row={im,i,model,x:p.x,z:p.z,taken:false,kit:true};return;}
      im.setMatrixAt(i,dummy.matrix);
      const finish=paintOf(model,p);if(finish!==undefined)im.setColorAt(i,paint.set(finish));
      if(far)p.row={im,i,model,x:p.x,z:p.z,matrix:dummy.matrix.clone(),paint:finish===undefined?null:paint.clone(),taken:false};
    });
    if(!ready)im.computeBoundingSphere();
    root.add(im);
    const {center,radius}=ready?ground.expandByScalar(3).getBoundingSphere(new T.Sphere()):im.boundingSphere;
    patches.push({mesh:im,x:center.x,z:center.z,far:reach,radius});stale=true;
    const lot={model,items,reach,im,x:center.x,z:center.z,kit:false,on:false,cars:null};
    lots.push(lot);if(kitHas(model))yield* dress(lot);
    if(coach)continue;// 타거나 빌릴 수 없으므로 차 목록에 올리지 않는다
    register(items,()=>shown(im),i=>{
      const row=items[i].row,matrix=new T.Matrix4();
      if(row){if(row.matrix)matrix.copy(row.matrix);row.taken=true;}else im.getMatrixAt(i,matrix);
      const {floor,slot}=items[i],under=floor.mesh,shade=new T.Matrix4();under.getMatrixAt(slot,shade);
      const mesh=FleetModels.create(model,paintOf(model,items[i]),true,lookOf(model,items[i]));
      const old=m=>{if(!im.isInstancedMesh||lot.kit)return;im.setMatrixAt(i,m);im.instanceMatrix.needsUpdate=true;};
      if(lot.kit)showCar(lot,i,false);else old(zero);
      under.setMatrixAt(slot,zero);under.instanceMatrix.needsUpdate=true;
      if(row&&detailed.has(row)){stale=true;refine(window.__g.camera,window.__g.scene);}
      return {mesh,restore(){
        mesh.removeFromParent();if(row)row.taken=false;
        if(lot.kit)showCar(lot,i,lot.on);else old(matrix);
        if(row){detailed.delete(row);stale=true;}
        under.setMatrixAt(slot,shade);under.instanceMatrix.needsUpdate=true;
      }};
    });
  }
  return root;
}
function place(parent,poses,shadow,far,distance){
  const root=new T.Group(),steps=placeSteps(parent,poses,shadow,far,root);
  // Attach the lot immediately. Wait until the next slice for its first model.
  if(!steps.next().done)run("PARKED-CARS",steps,distance);
  return root;
}
window.CampusCars={kitReady,placeSteps,register,registerDynamic:provider=>providers.add(provider),place,syncTraffic,trafficModels,parked,candidates,id:c=>c?.id,resolve,claim,leave,release,reset};
})();
