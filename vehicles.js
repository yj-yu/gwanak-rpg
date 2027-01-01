// Player-controlled fleet, garage, shared seats and campus racing.
(function(){
"use strict";
if(window.Vehicles)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pk=a=>a[Math.floor(Math.random()*a.length)];
const won=n=>Math.round(n).toLocaleString()+"원";
const KMH=1.2;              // 화면 속도 = m/s × 1.2 (걷기 8m/s 기준 게임 축척)
const RENT_MIN=120;         // 빌리는 시간: 게임 2시간 = 실제 20분
const L=(k,e,...a)=>{let s=window.I18N&&I18N.L?I18N.L(k,e):k;if(a.length){let i=0;s=s.replace(/\{[s#]\}/g,()=>a[i]==null?"":String(a[i++]));}return s;};
const num=n=>Math.round(n).toLocaleString();

/* ───────── 카탈로그 ───────── */
const ORDER=["rover","quadruped","drone","pcx","ray","sl63","roadster"];
const rover={name:"관악 탐사 로봇 R-01",icon:"🤖",kind:"car",price:180000,rent:1500,code:7,len:2.8,wid:1.65,acc:9,brake:12,vFree:17,vRace:25,hill:.25,steer:.68,wb:1.65,upkeep:500,fuel:15,desc:"가상의 연구용 4륜 탑승 로봇. 언덕에 강하고 저렴하게 체험할 수 있어요.",seats:4,mass:1.48};
const quadruped={name:L("관악 보행 로봇 Q-02","Gwanak Q-02 quadruped"),icon:"🤖",kind:"car",price:420000,rent:3200,code:10,len:2.9,wid:1.72,acc:6,brake:12,vFree:10,vRace:14,hill:.15,steer:.76,wb:1.65,upkeep:700,fuel:20,desc:L("가상의 1인승 4족 보행 연구 로봇. 저속 탐사와 언덕 주행용입니다.","A fictional single-seat walking research robot for slow exploration and hills."),seats:1,mass:1.15};
const drone={name:L("관악 탑승 드론 D-03","Gwanak D-03 drone"),icon:"🚁",kind:"car",price:780000,rent:6000,code:9,len:4.8,wid:4.8,acc:6,brake:12,vFree:18,vRace:18,hill:0,steer:1.4,wb:2.4,upkeep:1000,fuel:35,seats:1,mass:1.3,desc:L("가상의 1인승 연구용 탑승 드론. 평탄하고 비어 있는 곳에서 이착륙합니다.","A fictional single-seat research drone. Take off and land on clear, level ground.")};
const shop={
  rover,quadruped,drone,
  pcx:{price:320000,rent:3000,upkeep:1200,fuel:30,code:2},
  ray:{price:2000000,rent:15000,upkeep:4000,fuel:90,code:4},
  sl63:{price:6500000,rent:39000,upkeep:9000,fuel:180,code:5},
  roadster:{price:12000000,rent:90000,upkeep:18000,fuel:350,code:8}
};
const CAT=Object.fromEntries(Object.entries(FleetSpecs).map(([id,f])=>{
  const bike=f.kind==="moto";
  return [id,{...f,icon:bike?"🛵":id==="shuttle"?"🚌":"🚘",len:f.length,wid:f.width,
    wb:f.length*(bike?.66:.61),vFree:25,vRace:bike?30:id==="roadster"?50:42,
    acc:bike?9:id==="roadster"?15:id==="shuttle"?5:10,brake:bike?10:13,hill:.7,steer:bike?.56:.46,
    code:bike?2:5,...shop[id],desc:id==="roadster"?"비행 보조 팬과 냉가스 추진 노즐을 갖춘 2인승 전기 로드스터":id==="sl63"?"교수님의 2인승 소프트탑 로드스터":f.seats+"인승"}];
}));
CAT.rover=rover;CAT.quadruped=quadruped;CAT.drone=drone;
const legacy={kei:"ray",sedan:"sl63",scooter:"pcx",classic:"pcx",sadalla:"pcx"};
const modelId=id=>Object.hasOwn(CAT,id)?id:Object.hasOwn(legacy,id)?legacy[id]:"avante";
const BY_CODE={10:"quadruped",9:"drone",8:"roadster",7:"rover",2:"pcx",3:"pcx",4:"ray",5:"sl63",6:"pcx"};

/* ───────── 상태 ───────── */
// 저장(ext.vehicles): own{id:{at,km,paid}}, sel, upDay, rec{course:{best,veh,at}}, rewDay{course:day}, rewAt, tickets
const S={v:2,own:{},sel:null,upDay:-1,rec:{},rewDay:{},rewAt:0,tickets:0,tried:[],roverReward:false};
let GOV=null;/* 도전장(duel.js)이 잠시 끼워 넣는 남의 고스트 {cid,g} */const GH_KEY="gwanak.vehghost.v1";let GHOST={};try{GHOST=JSON.parse(localStorage.getItem(GH_KEY)||"{}")||{};}catch(_){GHOST={};}
const saveGhost=()=>{try{localStorage.setItem(GH_KEY,JSON.stringify(GHOST));}catch(_){}};
let G=null;
const D={on:false,id:null,source:null,campus:null,spec:null,x:0,z:0,yaw:0,v:0,steer:0,steerRad:0,dynPitch:0,dynRoll:0,drift:0,brakeVis:0,wheels:null,mesh:null,pitch:0,roll:0,alt:0,thrust:0,boost:false,fuelAcc:0,kmAcc:0,msg:{}};
const EXT=()=>window.FleetDriveExt;
let cockpit=null,mobDrive=null;
function attachDriveMesh(mesh){
  if(!mesh)return;
  if(D.wheels){D.wheels.release();D.wheels=null;}
  try{FleetModels.setActiveLights?.(mesh,true);}catch(_){}
  try{D.wheels=EXT()?.wheelRig?.(mesh)||null;}catch(_){D.wheels=null;}
}
function detachDriveMesh(mesh){
  if(D.wheels){try{D.wheels.release();}catch(_){}D.wheels=null;}
  try{cockpit?.leave?.();}catch(_){}
  if(mesh)try{FleetModels.setActiveLights?.(mesh,false);}catch(_){}
  D.brakeVis=0;
}
function toggleCockpit(force){
  if(!D.on)return false;
  cockpit||=EXT()?.createCockpit?.()||null;
  if(!cockpit)return false;
  const on=force===undefined?cockpit.toggle():cockpit.set(!!force);
  CAM.init=false;
  toast(on?L("👁️ 1인칭 운전석 시점 (C 키 또는 시점 버튼으로 복귀)","👁️ First-person driver view (Press C or View to return)"):L("🎥 3인칭 운전 시점","🎥 Third-person driving view"));
  mobDrive?.syncView?.();hud();
  return on;
}
const rides=()=>window.__net?.rides;
// Independent Pages/Workers deployments: don't charge for an unsupported online model.
function quadAvailable(){return !(window.GwanakMode?.isMulti?.()||rides()?.enabled())||!!(rides()?.enabled()&&window.__net?.supportsQuadruped?.());}
function droneReady(){return !!(window.DroneClient&&window.DroneFlight&&window.DroneModel);}
function checkQuad(id){
  if(id==="drone"){
    if(droneReady()&&DroneClient.available(!!(window.GwanakMode?.isMulti?.()||rides()?.enabled()),rides()?.enabled(),window.__net?.supportsDrone?.()))return true;
    toast(L("탑승 드론은 클라이언트와 온라인 서버 업데이트 후 이용할 수 있어요.","The drone requires the client and online server updates."));return false;
  }
  if(id!=="quadruped"||quadAvailable())return true;toast(L("온라인 보행 로봇은 서버 업데이트 후 이용할 수 있어요.","Online quadrupeds require the server update."));return false;
}
const ownKey=id=>rides()?.ownId(id);
const ownRide=()=>!D.campus&&(!D.shared||D.shared.id===ownKey(D.id));
const carType=car=>modelId(car.model);
const ownedParks=new Map(),coasting=new Map();
const selectedPark=()=>ownedParks.get(S.sel)||null;
const toast=t=>{try{G.toast(t);}catch(_){}};
const isPres=()=>{try{return !!(window.President&&President.on)||(window.__rpg&&__rpg.role)==="president"||!!(window.Cheat&&Cheat.free);}catch(_){return false;}};   // 총장, 치트(혼자 하기): 돈 안 냄
const started=()=>{try{return !!(window.__rpg&&__rpg.started);}catch(_){return false;}};
const day=()=>{try{return G.dayIdx();}catch(_){return 0;}};
const owned=()=>Object.keys(S.own).filter(k=>CAT[k]);
const isRent=id=>!!(S.own[id]&&S.own[id].rent);
const rentId=()=>owned().find(isRent)||null;
const say1=(k,msg,ms)=>{const t=performance.now();if(D.msg[k]&&t-D.msg[k]<(ms||5000))return;D.msg[k]=t;toast(msg);};
function payN(n){n=Math.round(n);if(!(n>0))return true;const P=G.P;if(P.pay<n)return false;P.pay-=n;try{G.markSide&&G.markSide();}catch(_){}return true;}
function payUpTo(n){const P=G.P;const had=Math.max(0,Math.min(P.pay,Math.round(n)));P.pay-=had;try{G.markSide&&G.markSide();}catch(_){}return had;}
function saveSoon(){try{window.RPGSave&&RPGSave.save&&RPGSave.save("auto",true);}catch(_){}try{window.__net&&__net.saveNow&&__net.saveNow();}catch(_){}}

// Body condition belongs to this car, not to its current driver.
function condition(car){return Number.isFinite(car?.hp)?clamp(Math.round(car.hp),0,100):100;}
function severity(deltaV){return Math.min(100,Math.round(Math.max(0,deltaV-1.2)**1.28*1.45));}
function mass(model){return CAT[modelId(model)].mass;}
const finishes=new WeakMap();
let burned,smokeShape,smokeMat;
function paintCondition(mesh,hp){
  if(!mesh)return;
  mesh.userData.conditionHP=hp;
  const stage=hp<=0?3:hp<=35?2:hp<=70?1:0,old=finishes.get(mesh);
  if(stage===(old?.stage||0))return;
  const reattach=D.on&&D.mesh===mesh;
  if(reattach)detachDriveMesh(mesh);
  try{
  if(old){
    for(const [part,geometry,material] of old.parts){
      part.geometry.dispose();part.geometry=geometry;part.material=material;
    }
    if(old.smoke){old.smoke.removeFromParent();old.smoke.dispose();}
    finishes.delete(mesh);
  }
  FleetModels.batchDoorDamage(mesh,stage>0);
  if(!stage)return;
  // Deform a private copy in body coordinates so the bonnet, glass and lamps
  // stay together. Parked instances, dealership models and other players can share the originals.
  mesh.updateWorldMatrix(true,true);
  const parts=[],frame=mesh.matrixWorld.clone().invert(),box=new THREE.Box3(),local=new THREE.Box3();
  const point=new THREE.Vector3(),toBody=new THREE.Matrix4(),fromBody=new THREE.Matrix4();
  mesh.traverse(part=>{
    if(!part.isMesh||part.isInstancedMesh||!part.geometry?.attributes.position)return;
    for(let parent=part;parent&&parent!==mesh;parent=parent.parent)if(parent.userData.pillion||parent.name==="driver-cabin")return;
    const geometry=part.geometry;if(!geometry.boundingBox)geometry.computeBoundingBox();
    toBody.multiplyMatrices(frame,part.matrixWorld);
    box.union(local.copy(geometry.boundingBox).applyMatrix4(toBody));
    parts.push([part,geometry,part.material]);
  });
  const length=box.max.z-box.min.z,hood=box.max.z-length*.32;
  for(const [part,base] of parts){
    const geometry=part.geometry=base.clone(),vertices=geometry.attributes.position;
    toBody.multiplyMatrices(frame,part.matrixWorld);fromBody.copy(toBody).invert();
    for(let i=0;i<vertices.count;i++){
      point.fromBufferAttribute(vertices,i).applyMatrix4(toBody);
      const f=clamp((point.z-hood)/Math.max(.1,length*.32),0,1);
      if(!f)continue;
      point.z-=length*.035*stage*f*f;
      point.y+=Math.sin(f*Math.PI)*.044*stage;
      point.applyMatrix4(fromBody);vertices.setXYZ(i,point.x,point.y,point.z);
    }
    vertices.needsUpdate=true;geometry.computeBoundingBox();geometry.computeBoundingSphere();
    if(stage===3){
      burned??=new THREE.MeshLambertMaterial({color:0x393739});
      part.material=burned;
    }
  }
  if(stage===1){finishes.set(mesh,{stage,parts});return;}
  smokeShape??=new THREE.SphereGeometry(1,5,4);
  smokeMat??=new THREE.MeshBasicMaterial({color:0x646367,transparent:true,opacity:.55,depthWrite:false});
  const smoke=new THREE.InstancedMesh(smokeShape,smokeMat,5);smoke.name="vehicle-engine-smoke";
  smoke.frustumCulled=false;
  const matrix=new THREE.Matrix4();
  for(let i=0;i<5;i++){
    const r=.11+i*.043;matrix.makeScale(r,r*1.35,r);
    matrix.setPosition(.2+Math.sin(i*1.7)*.14,.95+i*.32,1.25-i*.13);
    smoke.setMatrixAt(i,matrix);
  }
  smoke.onBeforeRender=()=>{if(G?.speed>0)smoke.rotation.z=Math.sin(performance.now()*.0019)*.075;};
  mesh.add(smoke);finishes.set(mesh,{stage,parts,smoke});
  }finally{if(reattach&&D.on&&D.mesh===mesh&&hp>0)attachDriveMesh(mesh);}
}
// Keep tyre/contact coordinates on the road. Only the rendered body lifts;
// remote interpolation, parking and the local camera can all reuse a ground pose.
const bounces=new Map();
function bumpBody(mesh,yaw,vx,vz){
  const speed=Math.hypot(vx,vz);
  if(!mesh||!Number.isFinite(speed)||!Number.isFinite(yaw)||speed<=5.4)return;
  const old=bounces.get(mesh),fx=Math.sin(yaw),fz=Math.cos(yaw);
  bounces.set(mesh,{height:old?.height||0,vy:Math.max(old?.vy||0,Math.min(8,(speed-5.4)*.45)),
    pitch:-(vx*fx+vz*fz)/speed*.43,roll:(vx*fz-vz*fx)/speed*.55});
}
function stepBounce(dt){
  for(const [mesh,p] of bounces){
    p.height=Math.max(0,p.height+(p.vy-9.5*dt)*dt);p.vy-=19*dt;
    if(!p.height&&p.vy<=0)bounces.delete(mesh);
  }
}
function beginBouncePose(){
  for(const [mesh,p] of bounces){
    const bank=Math.min(1,p.height*1.8);
    p.baseY=mesh.position.y;p.basePitch=mesh.rotation.x;p.baseRoll=mesh.rotation.z;
    mesh.position.y+=p.height;mesh.rotation.x+=p.pitch*bank;mesh.rotation.z+=p.roll*bank;
  }
}
function endBouncePose(){
  for(const [mesh,p] of bounces){
    mesh.position.y=p.baseY;mesh.rotation.x=p.basePitch;mesh.rotation.z=p.baseRoll;
    mesh.updateWorldMatrix(true,false);
  }
}
function driverInjury(loss,disabled){
  const vitals=window.Vitals;
  if(!vitals||(!disabled&&loss<6))return;
  vitals.hurt(disabled?vitals.max:Math.round(loss*.55),{src:"crash",why:L("차량 충돌","Vehicle collision")});
}
function setCondition(hp){
  if(!D.on||!Number.isFinite(hp))return;
  const before=condition(D);D.hp=clamp(Math.round(hp),0,100);
  if(D.campus)D.campus.hp=D.hp;
  if(D.shared)D.shared.hp=D.hp;
  if(ownRide()&&S.own[D.id])S.own[D.id].hp=D.hp;
  paintCondition(D.mesh,D.hp);
  if(D.hp===0&&before>0){
    window.FleetTransit?.wreckEffect(D.mesh);
    driverInjury(0,true);
    toast(L("🚧 차가 파손되어 운행을 멈췄어요.","🚧 The vehicle is wrecked and can no longer be driven."));
    dismount(true);
  }
}
function loseCondition(loss){
  if(!loss)return;
  const hp=Math.max(0,condition(D)-loss);
  if(hp>0)driverInjury(loss,false);
  setCondition(hp);
}
function repair(id){
  const car=S.own[id],net=rides(),shared=net?.enabled()&&net.get(ownKey(id));
  if(!car||condition(shared||car)>=100||D.on||shared?.coast||ownedParks.get(id)?.coast)return false;
  function complete(){
    car.hp=100;
    paintCondition(ownedParks.get(id)?.mesh,100);
    saveSoon();toast(L("🔧 수리를 마쳤어요.","🔧 Repairs complete."));
    if(!document.getElementById("card")?.hidden)open();
  }
  if(shared){
    if(shared.driver||shared.passengers?.length||Math.hypot(shared.x-G.P.x,shared.z-G.P.z)>8){
      toast(L("세워 둔 차 옆에서 수리할 수 있어요.","Stand next to the empty parked vehicle to repair it."));return false;
    }
    return net.request("repair",{id:shared.id},complete);
  }
  complete();return true;
}
function recoil(vx,vz,spin=0){
  const fx=Math.sin(D.yaw),fz=Math.cos(D.yaw);
  D.v+=vx*fx+vz*fz;
  D.sideV=(D.sideV||0)+vx*fz-vz*fx;D.spin=clamp((D.spin||0)+spin,-2.5,2.5);
}
function networkImpact(id,vx,vz,hp,loss){
  if(!D.on||D.shared?.id!==id||![vx,vz].every(Number.isFinite))return;
  if(D.role==="driver"){
    for(const [key,value] of contacts)if(value!==Infinity)contacts.set(key,Infinity);
    recoil(vx,vz);if(D.id==="drone"){D.v=clamp(D.v,0,18);D.sideV=0;D.spin=0;}
  }
  if(hp>0)driverInjury(loss,false);
  setCondition(hp);
}

/* ───────── 높이: Roads와 같은 땅 함수 ───────── */
function RG(x,z){try{if(window.Roads&&Roads.groundHeight)return Roads.groundHeight(x,z);}catch(_){}return G.hAt(x,z);}
const hasRoads=()=>!!(window.Roads&&Roads.ready&&!Roads.off&&Roads.isRoad);
const onRoad=(x,z)=>!hasRoads()||Roads.isRoad(x,z)||Roads.isCrosswalk(x,z);
const onWalk=(x,z)=>hasRoads()&&Roads.isSidewalk(x,z)&&!Roads.isCrosswalk(x,z);
// 노면 높이: vehicle-pose.js(VehPose.h = Roads.vehH, 도로 메시와 같은 식)를 쓰고, 인도는 VehPose.hs(연석 위)
const VP=()=>window.VehPose&&VehPose.pose?VehPose:null;
function surfY(x,z){const V=VP();if(V)return onWalk(x,z)?V.hs(x,z):V.h(x,z);try{if(window.Roads&&Roads.ready&&Roads.vehH)return Roads.vehH(x,z);}catch(_){}return RG(x,z)+(hasRoads()?(Roads.isRoad(x,z)?0.05:Roads.isSidewalk(x,z)?0.2:0):0);}

function geoBox(c,x,y,z,sx,sy,sz,rx){const g=new THREE.BoxGeometry(sx,sy,sz);if(rx)g.rotateX(rx);g.translate(x,y,z);return [g,c];}
function geoCyl(c,x,y,z,r,w,seg){const g=new THREE.CylinderGeometry(r,r,w,seg||10);g.rotateZ(Math.PI/2);g.translate(x,y,z);return [g,c];}
function geoBall(c,x,y,z,r){const g=new THREE.SphereGeometry(r,8,6);g.translate(x,y,z);return [g,c];}
function merge(parts){let n=0;const arr=parts.map(([g,c])=>{const q=g.index?g.toNonIndexed():g;g!==q&&g.dispose();n+=q.attributes.position.count;return [q,new THREE.Color(c)];});
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);let o=0;
  for(const [q,c] of arr){const p=q.attributes.position.array,nn=q.attributes.normal.array;pos.set(p,o*3);nor.set(nn,o*3);for(let i=0;i<q.attributes.position.count;i++){col[(o+i)*3]=c.r;col[(o+i)*3+1]=c.g;col[(o+i)*3+2]=c.b;}o+=q.attributes.position.count;q.dispose();}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setAttribute("normal",new THREE.BufferAttribute(nor,3));g.setAttribute("color",new THREE.BufferAttribute(col,3));g.computeBoundingSphere();return g;}
function rider(p,y,z,helm){const sk="#f1d2b3",cl="#3f6fb5",dk="#2b3036";
  p.push(geoBox(cl,0,y+0.35,z,0.42,0.6,0.28,-0.25),geoBox(dk,0.13,y,z+0.22,0.14,0.16,0.5),geoBox(dk,-0.13,y,z+0.22,0.14,0.16,0.5),
    geoBox(cl,0.24,y+0.45,z+0.25,0.1,0.1,0.45,0.3),geoBox(cl,-0.24,y+0.45,z+0.25,0.1,0.1,0.45,0.3),geoBox(sk,0,y+0.8,z+0.05,0.2,0.1,0.2),geoBall(helm,0,y+0.95,z+0.03,0.19));}
let roverGeometry,roverMaterial;
function makeRover(){
  if(!roverGeometry){
    const p=[];
    const wheels=(xs,zs,r,w)=>{for(const z of zs)for(const x of xs){
      p.push(geoCyl("#151515",x,r,z,r,w,12));
      // 허브의 안쪽 면과 둘레는 타이어 속에 있다. 바깥 면만 남긴다.
      const side=Math.sign(x),hub=new THREE.CircleGeometry(r*.5,8);
      hub.rotateY(side*Math.PI/2);hub.translate(x+side*w*.53,r,z);p.push([hub,"#9aa3aa"]);
    }};
    p.push(geoBox("#e9eef3",0,.55,0,1.52,.48,2.65),geoBox("#29445a",0,.93,-.25,1.12,.42,1.0),geoBox("#5ec2b7",0,1.15,.47,.78,.22,.54),geoBox("#21384b",0,1.30,.55,.62,.12,.04),geoBox("#78efff",0,1.30,.58,.44,.06,.035),geoBox("#34404b",0,1.65,-.64,.05,.62,.05),geoBall("#f2b956",0,1.99,-.64,.09));wheels([-.73,.73],[-.91,.91],.36,.26);rider(p,.94,-.24,"#e6edf4");
    roverGeometry=merge(p);roverMaterial=new THREE.MeshLambertMaterial({vertexColors:true});
  }
  const mesh=new THREE.Mesh(roverGeometry,roverMaterial);
  mesh.name="veh-rover";mesh.castShadow=true;mesh.rotation.order="YXZ";return mesh;
}
// Original low-poly Q-02: shared geometry; independent hip/knee transforms.
let quadGeometry,quadMaterial;
function makeQuadruped(){
  if(!quadGeometry){
    quadGeometry={
      body:merge([geoBox("#d3dce4",0,1.03,0,1.31,.39,2.23),geoBox("#26394a",0,1.28,-.24,.83,.18,.82),geoBox("#253845",0,1.28,.65,.86,.32,.57),geoBox("#79e6d4",0,1.32,.944,.63,.09,.035),geoBox("#eead43",0,1.14,-1.14,.8,.12,.035)]),
      upper:merge([geoCyl("#2d4352",0,0,0,.15,.28,12),geoBox("#c1cdd6",0,-.23,0,.22,.48,.26)]),
      lower:merge([geoCyl("#344a57",0,0,0,.115,.25,10),geoBox("#728b99",0,-.22,0,.15,.44,.2),geoBox("#26353d",0,-.43,.045,.27,.14,.31)]),
      rider:(()=>{const p=[];rider(p,1.37,-.23,"#e8bc63");return merge(p);})()
    };
    quadMaterial=new THREE.MeshLambertMaterial({vertexColors:true});
  }
  const root=new THREE.Group();root.name="veh-quadruped";root.rotation.order="YXZ";
  const part=(g,parent)=>{const m=new THREE.Mesh(g,quadMaterial);m.castShadow=true;parent.add(m);return m;};
  part(quadGeometry.body,root);
  const seat=part(quadGeometry.rider,root);seat.name="quad-rider";seat.visible=false;
  const legs=[];
  for(const x of [-.68,.68])for(const z of [-.88,.88]){
    const hip=new THREE.Group();hip.position.set(x,.98,z);root.add(hip);part(quadGeometry.upper,hip);
    const knee=new THREE.Group();knee.position.y=-.46;hip.add(knee);part(quadGeometry.lower,knee);
    hip.name="quad-hip";knee.name="quad-knee";legs.push({hip,knee,offset:x*z>0?0:Math.PI});
  }
  root.userData.quad={legs,seat,phase:0,x:null,z:null};
  return root;
}
function quadStance(mesh){const q=mesh?.userData.quad;if(!q)return;for(const {hip,knee} of q.legs){hip.rotation.x=0;knee.rotation.x=0;}}
function quadRider(mesh,on){const q=mesh?.userData.quad;if(q)q.seat.visible=!!on;const d=mesh?.userData.droneRider;if(d)d.visible=!!on;const r=mesh?.userData.ride;if(r)r.rider.visible=!!on;}
// 탐사 로봇의 바퀴와 조향: 옮겨 간 거리와 돈 각도에서 셈한다. 다른 사람의 차도 같은 길로 움직인다
function rideMotion(m,x,z,yaw){const r=m.userData.ride;if(!r||r.id!=="rover")return;const t=performance.now(),dt=(t-(r.at||t))/1000;r.at=t;const dx=x-(r.x??x),dz=z-(r.z??z),turn=Math.atan2(Math.sin(yaw-(r.yaw??yaw)),Math.cos(yaw-(r.yaw??yaw)));r.x=x;r.z=z;r.yaw=yaw;
  if(!(dt>0)||dt>3||Math.hypot(dx,dz)>9)return;const go=dx*Math.sin(yaw)+dz*Math.cos(yaw),steer=Math.abs(go)>.004?clamp(Math.atan(1.84*turn/go)/.42,-1,1):0;RideModels.update(m,dt,{speed:go/dt,steer,active:r.rider.visible});}
function quadGait(mesh,x,z){
  const q=mesh.userData.quad;if(!q)return;
  const distance=q.x===null?0:Math.hypot(x-q.x,z-q.z);q.x=x;q.z=z;
  if(!Number.isFinite(distance)||distance<.0001||distance>4){quadStance(mesh);if(distance>4)q.phase=0;return;}
  q.phase=(q.phase+distance*Math.PI*1.6)%(Math.PI*2);
  for(const {hip,knee,offset} of q.legs){const swing=Math.sin(q.phase+offset);hip.rotation.x=.35*swing;knee.rotation.x=.25*Math.max(0,swing);}
}
let droneRiderGeo,droneRiderMat;
function makeDrone(){const root=DroneModel.create(THREE);if(!droneRiderGeo){const p=[];rider(p,1.08,-.13,"#e4a63b");droneRiderGeo=merge(p);droneRiderMat=new THREE.MeshLambertMaterial({vertexColors:true});}const m=new THREE.Mesh(droneRiderGeo,droneRiderMat);m.name="d03-rider";m.visible=false;root.add(m);root.userData.droneRider=m;return root;}
let ghostMaterial;
function makeMesh(id,ghost){
  const mesh=window.RideModels?.has(id)?RideModels.create(id):id==="rover"?makeRover():id==="quadruped"?makeQuadruped():id==="drone"&&droneReady()?makeDrone():FleetModels.create(modelId(id),undefined,!ghost);
  mesh.userData.vid=modelId(id);
  if(ghost){
    quadRider(mesh,true);
    ghostMaterial ||=new THREE.MeshBasicMaterial({color:0x9bb8c4,transparent:true,opacity:.32,depthWrite:false});
    mesh.traverse(part=>{if(part.isMesh)part.material=ghostMaterial;});
  }
  return mesh;
}

// 새 모양(ride-models.js)은 게임이 뜬 뒤에 받는다. 그 전에 세워 둔 것은 자리 그대로 바꿔 끼운다
function restyle(){for(const p of ownedParks.values()){const a=p.mesh;if(!a||a.userData.ride||!window.RideModels?.has(p.id)||coasting.has(a)||a===D.mesh)continue;const b=makeMesh(p.id);b.position.copy(a.position);b.rotation.copy(a.rotation);b.visible=a.visible;(a.parent||G.scene).add(b);a.removeFromParent();p.mesh=b;}}

/* ───────── 소환, 탑승, 주차 ───────── */
function findRoadSpot(x,z,accept=()=>true){if(!hasRoads())return G.buildingAt(x,z)||!accept(x,z)?null:[x,z];
  for(let r=0;r<=15;r+=1.5){const n=r?Math.max(8,Math.round(r*3)):1;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
    if(Roads.isRoad(px,pz)&&!Roads.isSidewalk(px,pz)&&!G.buildingAt(px,pz)&&!G.buildingAt(px+2,pz)&&!G.buildingAt(px-2,pz)&&!G.buildingAt(px,pz+2)&&!G.buildingAt(px,pz-2)&&accept(px,pz))return [px,pz];}}return null;}
function roadYaw(x,z,pref){let yaw=pref;try{const r=hasRoads()&&Roads.roadAt(x,z);if(r){yaw=Math.atan2(r.tx,r.tz);let d=yaw-pref;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;if(Math.abs(d)>Math.PI/2)yaw+=Math.PI;}}catch(_){}return yaw;}
function canDrive(){const P=G.P;if(!started()){toast("게임을 시작한 뒤에 탈 수 있어요");return false;}
  if(window.VehicleEntry?.pulling(P.obj)||window.Vitals?.fainting())return false;
  if(P.role==="cat"||(window.__rpg&&/^(cat|duck)$/.test(__rpg.role))){toast("앞발로는 운전대가 안 잡혀요. 냥.");return false;}
  if(P.inside){toast("건물 안에서는 탈것을 부를 수 없어요");return false;}if(P.riding){toast("셔틀에서 내린 뒤에 불러 주세요");return false;}
  if(window.Taxi&&Taxi.riding&&Taxi.riding()){toast("택시에서 내린 뒤에 불러 주세요");return false;}if(G.SM&&G.SM.on)return false;return true;}
function pickId(id){if(id&&S.own[id])return id;if(S.sel&&S.own[S.sel])return S.sel;const o=owned();if(!o.length)return null;return o.sort((a,b)=>CAT[b].price-CAT[a].price)[0];}
function summon(id){if(!G)return false;if(D.on)return true;if(!canDrive())return false;id=pickId(id);
  if(!id){toast("탈것이 없어요. 🚗 메뉴의 '관악 중고 탈것 상회'에서 살 수 있어요");return false;}
  if(!checkQuad(id))return false;
  const P=G.P;
  const online=rides()?.enabled(),existing=online&&rides().get(ownKey(id));
  if(existing&&(existing.driver||existing.passengers?.length)){toast(L("이미 사람이 타고 있어요.","Someone is already in this vehicle."));return false;}
  if(condition(existing||S.own[id])<=0){toast(L("차고에서 먼저 수리해 주세요.","Repair this vehicle in the garage first."));return false;}
  const parked=existing||ownedParks.get(id);
  if(parked?.coast){toast(L("차가 멈춘 뒤에 탈 수 있어요.","Wait for the vehicle to stop."));return false;}
  const close=parked&&Math.hypot(parked.x-P.x,parked.z-P.z)<(online?7:10);
  const env=id==="drone"?droneEnvironment(P,online?ownKey(id):id):null;
  const accept=(x,z)=>id!=="drone"||DroneClient.canSpawn(x,z,P.yaw,env);
  const usePark=close&&accept(parked.x,parked.z);
  const sp=usePark?[parked.x,parked.z]:findRoadSpot(P.x,P.z,accept);
  if(!sp){toast(id==="drone"?L("드론을 띄울 평평하고 비어 있는 장소가 필요해요.","Find a clear, level launch area."): "🚗 차도 가까이(15m 안)에서만 부를 수 있어요, 인도, 건물 안, 잔디에는 세울 수 없어요");return false;}
  const yaw=usePark?parked.yaw:roadYaw(sp[0],sp[1],P.yaw);
  if(online)return rides().request(existing&&!usePark?"summon":"drive",{id:ownKey(id),source:"owned",roof:!!S.own[id]?.roof,kind:CAT[id].kind,model:id,x:sp[0],z:sp[1],yaw,hp:condition(existing||S.own[id])});
  const mounted=mount(id,sp[0],sp[1],yaw);
  if(mounted)transition(D.mesh,{x:D.x,z:D.z,yaw:D.yaw,model:id},P.obj,0);
  return mounted;}
function mount(id,x,z,yaw,car=null,shared=null,sharedMesh=null,role="driver"){const P=G.P;
  const hp=condition(shared||car||S.own[id]);if(hp<=0)return false;
  const mesh=sharedMesh||(car?CampusCars.claim(car):makeMesh(id));if(!mesh)return false;
  if(!car&&(!shared||shared.id===ownKey(id))){dropPark(id);S.sel=id;}
  window.Move?.ride?.(false);window.Move?.autorun?.(false);
  const spec=CAT[id];
  Object.assign(D,{on:true,id,spec,role,shared,source:shared?.source??car?.source??null,campus:car,x,z,yaw,hp,sideV:0,spin:0,v:shared?.v||0,steer:0,steerRad:0,dynPitch:0,dynRoll:0,drift:0,brakeVis:0,mesh,noFuel:false,fuelAcc:0,kmAcc:0});
  D.alt=shared?.alt||0;D.thrust=0;D.boost=false;D.roofOpen=!!(shared?.roof??mesh.userData.roofOpen??(!car&&S.own[id]?.roof));D.roofFraction=Number(D.roofOpen);
  D.seatIndex=0;
  mesh.userData.vid=id;mesh.visible=true;delete mesh.userData.vp;
  if(mesh.parent!==G.scene)G.scene.add(mesh);placeMesh(mesh,x,z,yaw,0);if(id==="drone")mesh.position.y+=D.alt;
  attachDriveMesh(mesh);
  if(!shared&&role==="driver"&&car?.source==="traffic"&&id==="shuttle")reportWanted("shuttle");
  if(!shared){
    quadRider(mesh,true);
    FleetModels.occupant(mesh,0,true);
    if(id==="sl63")VehicleEntry.seatAvatar(mesh,0,P.obj);
  }
  if(id==="sl63")FleetModels.roof(mesh,D.roofFraction);
  P.x=x;P.z=z;P.yaw=yaw;P.mt=null;P.route=[];P.mtB=null;P.walkFlag=false;CAM.init=false;
  for(const k in KS)KS[k]=false;
  try{window.__audio?.play("open");}catch(_){}hud();syncBtns();return true;
}
function localPoint(x,z,yaw,side,forward){
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  return [x+cs*side+sn*forward,z-sn*side+cs*forward];
}
function doorPath(x,z,ex,ez,height){
  const count=Math.max(1,Math.ceil(Math.hypot(ex-x,ez-z)/.55));
  for(let i=1;i<=count;i++){
    const a=i/count,px=x+(ex-x)*a,pz=z+(ez-z)*a;
    if(!G.walkable(px,pz)||G.buildingAt(px,pz,.2))return false;
    const bridge=window.Roads?.tennisBridge;
    if(bridge?.blocks(x+(ex-x)*(i-1)/count,z+(ez-z)*(i-1)/count,px,pz,height))return false;
    const y=bridge?.walkHeight(px,pz,height)??G.standingHeight(px,pz);if(Math.abs(y-height)>1.15)return false;height=y;
  }
  return true;
}
function nearby(){
  const P=G?.P;
  if(!P||!started()||D.on||P.contactActive||P.inside||P.riding||G.SM?.on||window.Taxi?.riding()||
    window.Vitals?.fainting?.()||/^(cat|duck)$/.test(window.__rpg?.role)||!window.CampusCars)return null;
  let foot,best=null,dist=4.8;
  const net=rides(),other=net?.enabled()&&net.nearby(P.x,P.z);
  const candidates=CampusCars.candidates(P.x,P.z,9);
  for(const c of (other?[other,...candidates]:candidates)){
    if(c.held||c.coast||condition(c)<=0||Math.abs(c.v||0)>4&&(c.driver||c.npcDriver)||Math.hypot(c.x-P.x,c.z-P.z)>6.5)continue;
    const yaw=c.ry??c.yaw;
    if(!Number.isFinite(yaw))continue;
    foot??=window.Roads?.tennisBridge?.walkHeight(P.x,P.z,P.obj.position.y)??G.standingHeight(P.x,P.z);
    if(Math.abs((c.y??foot)-foot)>2.2)continue;
    for(const side of [-1,1]){
      const spec=FleetSpecs[c.model],gate=c.model==="shuttle"&&window.FleetShuttle?.gates[0];
      const along=gate?(gate[0]+gate[1])/2:.28;
      const [x,z]=localPoint(c.x,c.z,yaw,side*((spec?.width||1.8)/2+.22),along),d=Math.hypot(x-P.x,z-P.z);
      if(d>=dist||!doorPath(P.x,P.z,x,z,foot))continue;
      dist=d;best=c;
    }
  }
  if(best&&best.ry!=null)best.yaw=best.ry;
  return best;
}
function landing(preferred=1){
  const {x,z,yaw,spec}=D,nearCars=obstacles();
  // Try each front door, then the rear doors and the two bumpers (parallel parking).
  const off=spec.wid/2+.69,end=spec.len/2+.76;
  const door=FleetModels.entry(D.mesh,D.seatIndex);
  const poses=[...(door?[[door.x+Math.sign(door.x)*.42,door.z]]:[]),[preferred*off,.3],[-preferred*off,.3],[off,-.9],[-off,-.9],[0,end],[0,-end]];
  for(const [side,along] of poses){
    const [px,pz]=localPoint(x,z,yaw,side,along);
    if(!doorPath(x,z,px,pz,D.mesh.position.y))continue;
    if(nearCars.some(o=>circles(o.x,o.z,o.yaw,o.h,o.r).some(([cx,cz,r])=>Math.hypot(px-cx,pz-cz)<r+.28)))continue;
    return [px,pz];
  }
  return null;
}
function toggleNearby(passenger=false){
  if(!G||R.on)return false;
  if(D.on)return dismount();
  if(window.VehicleEntry?.pulling(G.P.obj))return true;
  const c=nearby();if(!c)return false;
  const type=carType(c),source=c.source;
  if(type==="drone"&&(!checkQuad(type)||c.driver||passenger||!DroneClient.canSpawn(c.x,c.z,c.yaw,droneEnvironment(G.P,c.id))))return true;
  if(type==="cybercab"){if(window.Taxi?.hailAmbient?.(c))return true;toast(L("자율주행 택시는 직접 운전할 수 없어요.","The autonomous taxi drives itself."));return true;}
  if(rides()?.enabled()){
    const known=rides().get(c.id);
    if(passenger&&!known?.driver)return false;
    const car=known||{id:CampusCars.id(c),source,model:c.model,kind:CAT[type].kind,x:c.x,z:c.z,yaw:c.ry,hp:condition(c)};
    if(rides().request(passenger?"ride":known?.driver?"take":"drive",car)){say1("seat-request",L("🚘 탑승 요청 중…","🚘 Requesting seat…"),1500);return true;}toast(L("차량 연결을 확인해 주세요.","Check the vehicle connection."));return true;
  }
  if(passenger)return false;
  const officerSeated=source==="patrol"&&c.npcDriver;
  if(!mount(type,c.x,c.z,c.ry,c))return false;
  if(source==="patrol")reportWanted("patrol");
  if(source==="traffic"||officerSeated)ejectNPC({id:c.id,x:c.x,z:c.z,yaw:c.ry,model:c.model,kind:CAT[type].kind},D.mesh,G.P.obj);
  else transition(D.mesh,c,G.P.obj,0);
  toast(source==="traffic"||source==="patrol"?L("🚘 운전대를 넘겨받았어요.","🚘 You took the wheel."):L("🚘 주차된 차에 탔어요.","🚘 You got into the parked car."));return true;
}
function enterSharedWorld(){
  clearWanted();
  window.VehicleEntry?.cancelBoarding(G.P.obj,true);
  if(D.on&&!D.shared)dismount(true);
  dropPark();stopSkids();window.CampusCars?.reset();
}
function sharedModel(car){return makeMesh(carType(car));}
function sharedPillion(mesh,car){
  const model=carType(car||{model:mesh.userData.vid});
  quadRider(mesh,!!car?.driver);if(!car?.v)quadStance(mesh);
  FleetModels.occupant(mesh,0,!!car?.driver&&!window.VehicleEntry?.seatBusy(mesh,0));
  const count=car?.passengers?.length||0,previous=mesh.userData.passengerCount||0;
  for(let seat=1;seat<=Math.max(count,previous);seat++)FleetModels.occupant(mesh,seat,seat<=count&&!window.VehicleEntry?.seatBusy(mesh,seat));
  mesh.userData.passengerCount=count;
  if(model==="sl63"&&(mesh!==D.mesh||D.role!=="driver"))FleetModels.roof(mesh,Number(!!car?.roof));
  if(model==="roadster"&&(mesh!==D.mesh||D.role!=="driver"))FleetModels.thrust(mesh,car?.thrust||0,!!car?.boost,car?undefined:1);
}
function transition(mesh,car,body,seat,leaving=false,dest=null,exitSpeed){
  if(!mesh||!body)return;
  const pose={...car,yaw:car.yaw??car.ry};
  const kmh=Math.round(Math.abs(exitSpeed)*KMH);
  if(leaving&&dest&&Number.isFinite(kmh)&&kmh>0){
    const land=()=>{
      if(kmh<=12)return false;
      if(body!==G.P.obj)return kmh>=100;
      const vitals=window.Vitals;if(!vitals)return false;
      const max=vitals.max;
      const damage=kmh>=100?max:clamp(Math.round(max*((kmh-12)/88)**2),1,max-1);
      return vitals.hurt(damage,{src:"vehicle-exit",why:L("주행 중 하차","Jumped from a moving vehicle")}).fainted;
    };
    if(!window.VehicleEntry?.bail?.(G,pose,mesh,seat,body,dest,Math.sign(exitSpeed)*kmh,land))land();
    return;
  }
  window.VehicleEntry?.transition(G,pose,mesh,body,seat,leaving,dest);
}
function sharedPlace(mesh,car){
  mesh.userData.vid=carType(car);placeMesh(mesh,car.x,car.z,car.yaw,0);
  mesh.position.y+=car.alt||0;
}
function rememberCondition(car){
  if(car.source==="owned"&&car.id===ownKey(car.model)&&S.own[car.model])Object.assign(S.own[car.model],{hp:condition(car),roof:!!car.roof});
}
function sharedCorrection(car){
  if(!D.on||D.role!=="driver"||D.shared?.id!==car.id)return;
  D.x=G.P.x=car.x;D.z=G.P.z=car.z;D.yaw=G.P.yaw=car.yaw;D.v=car.v;
  D.alt=car.alt||0;D.roofOpen=!!car.roof;D.sideV=0;D.spin=0;D.steer=0;sharedPlace(D.mesh,car);CAM.init=false;
}
function sharedSeat(role,car,mesh,reason,newBody,seatIndex=0,exitSpeed){
  if(!G)return;
  if(!role){
    if(!D.on||!D.shared||D.shared.id!==car.id)return;
    const expelled=reason==="take"&&D.role==="driver";
    const dest=landing(expelled?-1:1);
    finishExit(true,dest,reason==="leave"?exitSpeed:undefined);
    if(expelled){
      showPull(car,G.P.obj,-1,{x:G.P.x,z:G.P.z},newBody);
      toast(L("운전석에서 끌려 나왔어요.","You were pulled out of the driver's seat."));
    }
    return;
  }
  if(D.on&&D.shared?.id===car.id&&D.role===role)return;
  if(D.on)finishExit(true,landing());
  const campus=window.CampusCars?.resolve(car.id)||null;
  if(!mount(carType(car),car.x,car.z,car.yaw,campus,car,mesh,role))return;
  D.seatIndex=seatIndex;
  if(role==="driver"&&["npc","patrol","take"].includes(reason)){
    if(car.model==="ioniq5police")reportWanted("patrol");
    else if(car.model==="shuttle")reportWanted("shuttle");
    else if(reason==="take")reportWanted("theft");
  }
  if(reason!=="take"&&reason!=="npc")transition(mesh,car,G.P.obj,seatIndex);
  toast(role==="passenger"?L("동승했어요. E로 내릴 수 있어요.","You're riding along. Press E to get out."):L("운전석에 탔어요.","You're in the driver's seat."));
}
function followPassenger(){const c=rides()?.mine()?.car;if(!c||c.id!==D.shared?.id)return;
  if(G.P.inside||G.P.riding||window.Vitals?.fainting?.()){dismount(true);return;}
  D.x=G.P.x=c.x;D.z=G.P.z=c.z;D.yaw=G.P.yaw=c.yaw;D.v=c.v;D.hp=c.hp;
  D.alt=c.alt||0;D.thrust=c.thrust||0;D.boost=!!c.boost;D.roofOpen=!!c.roof;
}
function showPull(car,body,side,target,newBody){
  if(!target)return;
  const offset=(target.x-car.x)*Math.cos(car.yaw)-(target.z-car.z)*Math.sin(car.yaw);
  window.VehicleEntry?.start(G,car,body,Math.sign(offset)||side,target,newBody,rides()?.meshOf(car.id)||D.mesh);
}
// Local campus pursuit: shared vehicle ownership remains server-authoritative.
const wanted={level:0,unseen:0,searching:false,reported:{},dispatch:0,x:0,z:0,sightClock:0,seen:false};
function clearWanted(){
  window.FleetTransit?.clearPatrol();
  Object.assign(wanted,{level:0,unseen:0,searching:false,reported:{},dispatch:0,sightClock:0,seen:false});
}
function dispatchWanted(){
  const patrol=window.FleetTransit;if(!patrol)return;
  const {cars,units}=patrol.status(),needed=Math.min(3,wanted.level);
  if(cars<needed&&(units<3||cars===0))wanted.dispatch=patrol.dispatch(wanted)?3:.8;
}
function reportWanted(kind,point){
  if(!G||R.on||window.Vitals?.fainting?.())return;
  const now=performance.now();if(now-(wanted.reported[kind]??-Infinity)<2500)return;
  wanted.reported[kind]=now;wanted.level=Math.min(5,wanted.level+1);wanted.unseen=0;wanted.searching=false;
  wanted.x=G.P.x;wanted.z=G.P.z;wanted.yaw=D.on?D.yaw:G.P.yaw;wanted.sightClock=0;
  if(point)rides()?.reportCrime(kind,point);
  dispatchWanted();
  toast(kind==="shuttle"?L("셔틀 탈취 신고가 접수되어 경찰이 출동합니다.","Police have been dispatched for the stolen shuttle."):
    kind==="patrol"?L("🚨 순찰차 탈취 신고가 접수됐어요.","🚨 The stolen police car has been reported."):
    L("🚨 경찰 순찰차가 출동합니다.","🚨 Campus police dispatched."));
}
function stepWanted(dt){
  if(!wanted.level||!G)return;
  if(window.Vitals?.fainting?.()){clearWanted();return;}
  if(G.speed<=0)return;
  dt=Math.min(.1,Math.max(0,dt));const P=G.P,patrol=window.FleetTransit;
  wanted.dispatch-=dt;if(wanted.dispatch<=0&&!wanted.searching)dispatchWanted();
  wanted.sightClock-=dt;
  if(wanted.sightClock<=0){wanted.sightClock=.23;wanted.seen=!!patrol?.seen(P);}
  if(wanted.seen){wanted.unseen=0;wanted.x=P.x;wanted.z=P.z;}
  else wanted.unseen+=dt;
  wanted.searching=wanted.unseen>=5;
  if(wanted.unseen>=25){clearWanted();toast(L("수배 해제","Wanted cleared"));return;}
  const taxi=window.Taxi?.riding(),ride=D.on||!!P.riding||taxi;
  // An officer stays with the vehicle while the suspect is out of sight.
  patrol?.update(dt,wanted,wanted.seen,wanted.level,{on:!!ride,body:D.on?D.mesh:null,moving:!wanted.seen||!!ride&&(Math.abs(D.v)>2.5||taxi||P.riding?.wait<=0)});
}
function ejectNPC(car,mesh,newBody){
  if(G&&newBody===G.P.obj&&car.model!=="shuttle"&&car.model!=="ioniq5police")reportWanted("theft");
  if(!G||!mesh)return;
  const width=CAT[carType(car)].wid/2+1.1;
  const entry=FleetModels.entry(mesh,0),preferred=Math.sign(entry?.x)||1;
  for(const side of [preferred,-preferred]){
    const [x,z]=localPoint(car.x,car.z,car.yaw,side*width,entry?.z||.2);
    if(doorPath(car.x,car.z,x,z,mesh.position.y)){
      showPull(car,window.FleetTransit?.officerOf(car.id),side,{x,z},newBody);return;
    }
  }
  const [dx,dz]=localPoint(car.x,car.z,car.yaw,-width,.2),[x,z]=G.freeSpot(dx,dz,car.x,car.z);
  showPull(car,window.FleetTransit?.officerOf(car.id),-1,{x,z},newBody);
}
function dismount(force){if(!D.on)return false;
  if(!force&&D.id==="drone"&&!DroneFlight.canExit(D,droneEnvironment(D))){startDroneLanding();return true;}
  if(!force&&D.alt>.4){toast(L("착지한 뒤에 내릴 수 있어요.","Land before getting out."));return true;}
  const dest=landing()||(D.id==="drone"?G.freeSpot(D.x+2.8,D.z,D.x,D.z):null);
  if(!dest&&!force){toast(L("차 옆에 내릴 공간이 필요해요.","Leave room beside the vehicle to get out."));return true;}
  if(D.shared){
    rides()?.request("leave",D.shared,undefined,!force);
    if(!force)return true;
  }
  return finishExit(force,dest,force?undefined:D.v);
}
function finishExit(force,dest,exitSpeed){
  window.VehicleEntry?.cancelBoarding(G.P.obj);
  const P=G.P,s=D.spec,car=D.campus,shared=D.shared;
  if(R.on)stopRace(true);
  const [px,pz]=dest||G.freeSpot(D.x,D.z,D.x+1,D.z);
  if(D.id==="roadster"&&D.role==="driver"){FleetModels.thrust(D.mesh,0,false,1);if(D.alt)placeMesh(D.mesh,D.x,D.z,D.yaw,0);}
  if(D.id==="drone"&&D.alt)placeMesh(D.mesh,D.x,D.z,D.yaw,0);
  if(!shared){
    quadRider(D.mesh,false);quadStance(D.mesh);
    FleetModels.occupant(D.mesh,0,false);
    if(D.id==="sl63")VehicleEntry.seatAvatar(D.mesh,0,null);
  }
  const exitMesh=D.mesh,exitPose={x:D.x,z:D.z,yaw:D.yaw,model:D.id};
  detachDriveMesh(exitMesh);mobDrive?.show?.(false);
  D.alt=0;D.thrust=0;
  if(!shared){
    let parked=car;
    if(car)CampusCars.leave(car,D.x,D.z,D.yaw);
    else{
      parked={id:D.id,x:D.x,z:D.z,yaw:D.yaw,t0:G.t,ticket:false,mesh:D.mesh};
      ownedParks.set(D.id,parked);
    }
    if(D.id!=="drone"&&!force&&D.role==="driver"&&condition(D)>0&&Math.abs(exitSpeed)>.1){
      parked.v=exitSpeed;parked.coast=true;
      coasting.set(D.mesh,{...exitPose,id:car?.id??D.id,mesh:D.mesh,parked,campus:!!car,v:exitSpeed,startSpeed:exitSpeed,age:0,distance:0});
    }
  }
  D.landing=null;D.landed=false;D.on=false;D.shared=null;D.role=null;D.mesh=null;D.source=null;D.campus=null;D.v=0;D.steer=0;D.steerRad=0;D.dynPitch=0;D.dynRoll=0;D.drift=0;
  if(!P.inside&&!P.riding&&(!force||Math.hypot(P.x-D.x,P.z-D.z)<5)){P.x=px;P.z=pz;P.mt=null;P.route=[];P.mtB=null;}
  if(P.obj&&!P.inside&&!P.riding)P.obj.visible=true;
  if(!force||shared)transition(exitMesh,exitPose,P.obj,D.seatIndex,true,{x:px,z:pz},exitSpeed);
  if(!force&&!shared&&Math.abs(exitSpeed)<=.1)toast(car?L("🚘 내렸어요. 이 자리에서 다시 탈 수 있어요.","🚘 You got out. The car will stay here."):`${s.icon} 내렸어요, 세워 둔 곳 근처에서 V로 다시 타요${inParking(D.x,D.z)?" (주차장 ✓)":", 주차장이 아니면 단속될 수 있어요"}`);
  hud();syncBtns();return true;
}
function parkState(){const p=selectedPark();return p&&{id:p.id,x:p.x,z:p.z,v:p.v||0,ticket:p.ticket};}
function dropPark(id){
  if(id==null){for(const key of ownedParks.keys())dropPark(key);return;}
  const parked=ownedParks.get(id);if(!parked)return;
  coasting.delete(parked.mesh);paintCondition(parked.mesh,100);parked.mesh.removeFromParent();ownedParks.delete(id);
}
function toggle(){if(D.on)dismount();else summon();}
const PSPEC={};
function poseSpec(id,walk){const k=id+(walk?"w":"");if(PSPEC[k])return PSPEC[k];const s=CAT[id],car=s.kind==="car";
  return PSPEC[k]={wb:s.wb,tr:car?s.wid*0.85:0.2,y0:0,rate:car?8:9,rk:car?1:0,pmax:0.4,walk:!!walk};}
// 언덕 자세: VehPose.pose(앞뒤, 좌우 바퀴 노면 높이로 pitch, roll, 연석 흡수). 오토바이는 그 위에 조향 기울기만 더한다
function placeMesh(m,x,z,yaw,leanExtra){const id=m.userData.vid,s=CAT[id];const V=VP();
  if(id==="drone"&&droneReady()){DroneClient.place(m,{x,z,yaw,alt:0},surfY);return 0;}
  if(id==="quadruped")quadGait(m,x,z);else if(id==="rover")rideMotion(m,x,z,yaw);
  if(V){const r=V.pose(m,x,z,yaw,poseSpec(id,onWalk(x,z)));if(leanExtra)m.rotation.z+=leanExtra;return r?-r.pitch:0;}
  const L=s.len*0.42,W=s.kind==="car"?s.wid*0.45:0.25;
  const fx=Math.sin(yaw),fz=Math.cos(yaw),lx=Math.cos(yaw),lz=-Math.sin(yaw);
  const hf=RG(x+fx*L,z+fz*L),hb=RG(x-fx*L,z-fz*L),hl=RG(x+lx*W,z+lz*W),hr=RG(x-lx*W,z-lz*W);
  const pitch=Math.atan2(hf-hb,2*L),roll=s.kind==="car"?Math.atan2(hl-hr,2*W):0;
  m.rotation.order="YXZ";m.position.set(x,Math.max((hf+hb)/2,(hl+hr)/2)+(surfY(x,z)-RG(x,z)),z);m.rotation.set(-pitch,yaw,roll+(leanExtra||0));return pitch;}

/* ───────── 주차장, 단속 ───────── */
let PARKS=null;
function inParking(x,z){if(!PARKS){PARKS=[];for(const a of (G.D&&G.D.a)||[]){if(!/^parking/.test(a.t)||!a.p||a.p.length<3)continue;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of a.p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}PARKS.push({p:a.p,bb:[x0-3,z0-3,x1+3,z1+3]});}}
  for(const g of PARKS){if(x<g.bb[0]||x>g.bb[2]||z<g.bb[1]||z>g.bb[3])continue;let c=false;const p=g.p;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}if(c)return true;
    if(Math.hypot(x-(g.bb[0]+g.bb[2])/2,z-(g.bb[1]+g.bb[3])/2)<6)return true;}return false;}
const TICKETS=["단속원 아저씨가 와이퍼에 노란 딱지를 끼워 두셨다. 뒷면에 '주차는 주차장에' 삼행시가 적혀 있다.","캠퍼스 지킴이가 '여기 셔틀 다니는 길이에요~' 스티커를 붙이고 갔다.",
  "딱지 위에 고양이 발자국이 찍혀 있다. 단속원이 고양이였나…?","'학생 차 아니죠? 학생 차면 더 혼나요' — 주차 단속 메모","딱지와 함께 '교내 주차 정기권 안내' 전단지가 끼워져 있다. 친절하다."];
function parkTick(){for(const park of ownedParks.values())if(!park.coast)checkTicket(park);}
function checkTicket(park){const P=G.P;const h=G.hourOf();const mins=G.t-park.t0;
  if(!park.ticket&&mins>25&&h>=8&&h<21&&!inParking(park.x,park.z)&&Math.hypot(P.x-park.x,P.z-park.z)>40&&!isPres()){park.ticket=true;const s=CAT[park.id];const fine=s.kind==="car"?4000:2000;
    const got=payUpTo(fine);S.tickets=(S.tickets||0)+1;
    try{G.cardOpen("🚨 캠퍼스 주차 단속!",s.name,`<p>${E(pk(TICKETS))}</p><p class="note">과태료 ${won(got)}${got<fine?" (가진 돈이 모자라 일부만)":""}, 지금까지 딱지 ${S.tickets}장, 주차장(P)에 세우면 단속되지 않아요</p>`);G.act("반성합니다",G.closeCard,true);}catch(_){toast("🚨 주차 단속 −"+won(got));}}}

/* ───────── 유지비 ───────── */
function upkeepTick(){if(!started())return;const d=day();if(S.upDay<0){S.upDay=d;return;}if(d<=S.upDay)return;S.upDay=d;const o=owned().filter(k=>!isRent(k));if(!o.length||isPres())return;
  const sum=o.reduce((a,k)=>a+CAT[k].upkeep,0);const got=payUpTo(sum);
  toast(got<sum?`🧾 탈것 보험, 주차 정기권 ${won(sum)} 중 ${won(got)}만 냈어요. 돈을 모으거나 탈것을 팔아 보세요`:`🧾 탈것 유지비 −${won(sum)} (보험, 주차 정기권 ${o.length}대)`);}
function fuelTick(m){if(!ownRide())return;D.kmAcc+=m;if(S.own[D.id])S.own[D.id].km=(S.own[D.id].km||0)+m/1000;D.fuelAcc+=m;if(D.fuelAcc>=1000){D.fuelAcc-=1000;if(!isPres()){const f=D.spec.fuel;if(!payN(f)){say1("fuel","⛽ 주유비가 없어요! 돈을 벌 때까지 느리게만 갈 수 있어요",15000);D.noFuel=true;}else D.noFuel=false;}}}
function resale(id){const s=CAT[id],o=S.own[id];if(!o||o.rent)return 0;if(o.cheat||(id==="rover"&&S.roverReward&&o.paid===0))return 0;const days=Math.max(0,day()-(o.at||0)),km=o.km||0;
  return Math.round(s.price*Math.max(0.3,0.7-0.01*days-0.004*km)/1000)*1000;}

/* ───────── 구매, 판매 (클라이언트 잔액 검증, 중복 구매 막기) ───────── */
let busy=false;
// The lab reward uses the existing garage and ride protocol, not a second vehicle registry.
function roverRewardStatus(){
  if(!G||!started())return "unavailable";
  if(S.roverReward)return "claimed";
  const demos=window.__5f?.S?.n?.demo;
  if(!Number.isSafeInteger(demos)||demos<5)return "locked";
  if(S.own.rover)return isRent("rover")?"rented":"owned";
  if(busy)return "unavailable";
  return "ready";
}
function claimRoverReward(){
  if(roverRewardStatus()!=="ready")return false;
  S.own.rover={at:day(),km:0,paid:0,hp:100};
  S.roverReward=true;
  // Don't change the selected vehicle underneath an active drive.
  if(!D.on&&!window.VehicleEntry?.boarding(G.P.obj))S.sel="rover";
  syncBtns();
  saveSoon();
  return true;
}
function buy(id){const s=CAT[id];if(!Object.hasOwn(shop,id)||busy||!checkQuad(id))return false;
  if(S.own[id]){toast("이미 가지고 있어요");return false;}
  if(!started()){toast("게임을 시작한 뒤에 살 수 있어요");return false;}
  busy=true;try{const P=G.P,price=isPres()?0:s.price,before=P.pay;
    if(!(typeof before==="number"&&isFinite(before))||before<price){toast(`관악페이가 모자라요 (${won(price)} 필요, 가진 돈 ${won(Math.max(0,before))})`);return false;}
    if(price>0){P.pay=before-price;if(Math.abs(P.pay-(before-price))>0.5){P.pay=before;toast("결제에 실패했어요");return false;}}
    S.own[id]={at:day(),km:0,paid:price};if(window.Cheat&&Cheat.free)S.own[id].cheat=1;S.sel=id;
    try{G.markSide&&G.markSide();}catch(_){}try{G.badge&&G.badge("veh-"+id,`${s.icon} ${s.name} 오너`);}catch(_){}
    saveSoon();return true;}finally{busy=false;}}
function recallEmpty(id,after){
  if(id==="drone"&&D.on&&D.id===id&&!DroneFlight.canExit(D,droneEnvironment(D))){toast(L("착륙한 뒤 드론을 회수할 수 있어요.","Land before recalling the drone."));return false;}
  const net=rides(),car=net?.enabled()&&net.get(ownKey(id));
  if(ownedParks.get(id)?.coast||car?.coast){toast(L("차가 멈춘 뒤에 회수할 수 있어요.","Wait for the vehicle to stop before recalling it."));return false;}
  if(!car)return after();
  const atWheel=D.shared?.id===car.id&&D.role==="driver";
  if(car.passengers.length||car.driver&&!atWheel){
    say1("occupied",L("모두 내린 뒤에 차를 회수할 수 있어요.","Wait for everyone to get out before recalling the vehicle."),5000);return false;
  }
  const remove=()=>net.request("despawn",car,()=>{if(S.own[id])after();});
  return atWheel?net.request("leave",car,remove,id==="drone"):remove();
}
function sell(id,recalled=false){const s=CAT[id];if(!s||!S.own[id]||busy)return false;if(isRent(id))return giveBack(id);if(!recalled)return recallEmpty(id,()=>sell(id,true));busy=true;try{if(D.on&&ownRide()&&D.id===id)dismount(true);dropPark(id);
  const v=resale(id);delete S.own[id];if(S.sel===id)S.sel=null;
  const give=()=>{G.P.pay+=v;};if(window.Balance&&Balance.pass)Balance.pass(give);else give();   // 산 값의 일부를 돌려받는 것이라 보상 상한에 넣지 않는다
  try{G.markSide&&G.markSide();}catch(_){}toast(`${s.icon} ${s.name}을(를) ${won(v)}에 팔았어요`);saveSoon();return true;}finally{busy=false;}}

/* ───────── 빌리기 ───────── */
function rent(id){const s=CAT[id];if(!s||!s.rent||busy||!checkQuad(id))return false;if(S.own[id]){toast(L("이미 가지고 있어요","You already have it"));return false;}
  if(rentId()){toast(L("한 번에 한 대만 빌릴 수 있어요","You can rent only one at a time"));return false;}
  if(!started()){toast(L("게임을 시작한 뒤에 빌릴 수 있어요","Start the game first to rent"));return false;}
  const fee=isPres()?0:s.rent;if(!payN(fee)){toast(L("관악페이가 모자라요 ({s}원 필요)","Not enough Gwanak Pay (₩{s} needed)",num(fee)));return false;}
  S.own[id]={at:day(),km:0,paid:0,rent:G.t+RENT_MIN};S.sel=id;
  if(!S.tried.includes(id)){S.tried.push(id);if(ORDER.every(k=>S.tried.includes(k)))try{G.badge&&G.badge("veh-tryall",L("🔑 시승 전문가","🔑 Test-drive pro"));}catch(_){}}
  saveSoon();return true;}
function giveBack(id,late,recalled=false){if(!isRent(id))return false;if(!recalled)return recallEmpty(id,()=>giveBack(id,late,true));if(D.on&&ownRide()&&D.id===id)dismount(true);dropPark(id);
  const km=(S.own[id].km||0);delete S.own[id];if(S.sel===id)S.sel=null;syncBtns();
  toast(late?L("🔑 빌린 시간이 끝나 {s}을(를) 반납했어요 ({s}km)","🔑 Rental time is up, {s} returned ({s} km)",CAT[id].name,km.toFixed(1))
    :L("🔑 {s} 반납 완료 ({s}km)","🔑 {s} returned ({s} km)",CAT[id].name,km.toFixed(1)));saveSoon();return true;}
const rentLeft=id=>isRent(id)?Math.max(0,Math.ceil(S.own[id].rent-G.t)):0;
let rentWarn=0;
function rentTick(){const id=rentId();if(!id||!started())return;const o=S.own[id];
  if(o.rent-G.t>RENT_MIN+5)o.rent=G.t+RENT_MIN;   // 다른 저장을 불러와 시계가 뒤로 간 경우
  const left=o.rent-G.t;
  if(left<=10&&left>0&&rentWarn!==1){rentWarn=1;toast(L("🔑 {s} 반납까지 게임 10분 남았어요","🔑 10 game minutes left on your {s} rental",CAT[id].name));}
  if(left>0){if(left>10)rentWarn=0;return;}
  if(D.on&&ownRide()&&D.id===id){if(R.on)return;if(left>-5){if(rentWarn!==2){rentWarn=2;toast(L("🔑 빌린 시간이 끝났어요. 곧 세우고 반납해요","🔑 Rental time is up. Pull over soon to return it"));}return;}}
  rentWarn=0;giveBack(id,true);}

/* ───────── 입력 ───────── */
const KS={};const DRV=["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"," "];
addEventListener("keydown",e=>{const t=e.target;if(e.isComposing||t?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName))return;const k=(e.key||"").toLowerCase();
  if(k==="e"&&e.shiftKey&&!D.on&&$("card")?.hidden&&passengerAvailable()&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)toggleNearby(true);return;
  }
  if(D.on&&D.role==="driver"&&D.id==="sl63"&&k==="r"){
    e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)toggleRoof();return;
  }
  if(D.on&&!e.repeat&&(k==="c"||e.key==="ㅊ")&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&typeof toggleCockpit==="function"){
    e.stopImmediatePropagation();e.preventDefault();toggleCockpit();return;
  }
  if(D.on&&(DRV.includes(k)||(k==="control"&&(D.id==="roadster"||D.id==="drone")))){KS[k]=true;e.stopImmediatePropagation();if(k===" "||k.startsWith("arrow")||e.ctrlKey||k==="control")e.preventDefault();return;}
  if(k==="escape"&&R.on){stopRace();return;}
  if(k==="v"&&!e.repeat&&wantsV(e)){e.preventDefault();toggle();}},true);
addEventListener("keyup",e=>{const k=(e.key||"").toLowerCase();if(k in KS)KS[k]=false;},true);
function resetVehicleKeys(){for(const k in KS)KS[k]=false;}
addEventListener("blur",resetVehicleKeys);
addEventListener("pagehide",resetVehicleKeys);
document.addEventListener("visibilitychange",()=>{if(document.hidden)resetVehicleKeys();});
function wantsV(e){if(!G||!started())return false;if(e&&(e.shiftKey||e.ctrlKey||e.metaKey||e.altKey))return false;
  if((window.GameMenu&&GameMenu.isOpen)||$("gm-pause")||$("gm-title"))return false;if(window.Custom&&Custom.isOpen)return false;
  if(D.on)return true;return owned().length>0&&!G.P.inside&&!G.P.riding;}

/* ───────── 운전 물리 ───────── */
function people(origin=D){
  const out=[];
  function add(x,z,person,kind){
    if(Math.abs(x-origin.x)<16&&Math.abs(z-origin.z)<16&&(kind==="pl"||!R.on||!R.near(x,z)))out.push([x,z,person,kind]);
  }
  for(const n of G.npcs)if(n.vis&&n.obj?.visible!==false&&!n.inside)add(n.x,n.z,n);
  for(const c of G.CATS||[])add(c.x,c.z,null,"cat");
  for(const k of window.ASSETS?.hikers||[])if(k.o.visible)add(k.o.position.x,k.o.position.z);
  for(const a of AVS.values())if(!a.r)add(a.x,a.z,null,"pl");
  return out;
}
const skids=new Map(),contacts=new Map(),damagedTraffic=new Map();
function obstacles(origin=D){
  const out=[],near=(x,z)=>Math.abs(x-origin.x)<27&&Math.abs(z-origin.z)<27,traffic=new Set();
  const rides=window.__net?.rides,shared=rides?.cars?.()||[],ids=new Set(),drivers=new Set();
  function car(key,x,z,yaw,model,speed,extra={}){
    if(!near(x,z))return;
    const y=extra.c?.y??(surfY(x,z)+(extra.shared?.alt||0));
    if(origin===D&&Math.abs(y-D.mesh.position.y)>3.5)return;
    const spec=CAT[modelId(model)];
    const skid=skids.get(key);
    out.push({key,x,z,y,yaw,h:(spec.len-spec.wid)*.5,r:spec.wid*.5+.08,mass:mass(model),
      vx:skid?.vx??Math.sin(yaw)*speed,vz:skid?.vz??Math.cos(yaw)*speed,...extra});
  }
  for(const row of shared){
    ids.add(row.id);if(row.driver)drivers.add(row.driver);for(const p of row.passengers||[])drivers.add(p);
    if(row.id!==(origin===D?D.shared?.id:origin.id))car(row.id,row.x,row.z,row.yaw,row.model||row.kind,row.v||0,{shared:row});
  }
  if(!R.on&&window.CampusCars)for(const c of CampusCars.candidates(origin.x,origin.z,27)){
    if(c.model==="cybercab")continue;
    if(c.t)traffic.add(c.t);
    if(c.held||ids.has(c.id)||origin!==D&&origin.id===c.id)continue;
    car(c.id||c,c.x,c.z,c.ry,c.model,c.t&&!c.lease?c.t.v:c.v||0,{c,t:c.lease?null:c.t});
  }
  for(const t of window.ASSETS?.traffic||[]){
    const m=t.o;
    if(t.taken||traffic.has(t)||!m.visible||R.on&&R.near(m.position.x,m.position.z))continue;
    car(t,m.position.x,m.position.z,m.rotation.y,m.name,t.v,{t,fixed:m.name==="cybercab"});
  }
  for(const b of G.buses||[])if(!b.taken&&b.mesh?.visible&&near(b.x,b.z)&&!(R.on&&R.near(b.x,b.z))){
    car(b,b.x,b.z,b.mesh.rotation.y,"shuttle",0,{h:4.2,r:1.45,fixed:true});
  }
  const taxi=window.Taxi?.state();
  if(taxi&&taxi.st!=="idle"&&taxi.st!=="riding")car("taxi",taxi.x,taxi.z,taxi.yaw||0,taxi.model||"sonata",0,{fixed:true});
  for(const [id,a] of AVS)if(a.r&&!drivers.has(id)&&BY_CODE[a.r])car(a,a.x,a.z,a.yaw,BY_CODE[a.r],0,{fixed:true});
  for(const p of ownedParks.values())if(!ids.has(ownKey(p.id))&&(origin===D||p.id!==origin.id))
    car(p,p.x,p.z,p.yaw,p.id,p.v||0,{park:p,owner:S.own[p.id]});
  if(origin!==D&&D.on&&!D.shared&&D.mesh&&origin.id!==(D.campus?.id??D.id))
    car(D.mesh,D.x,D.z,D.yaw,D.id,D.v,{fixed:true});
  return out;
}
// Sweep the same three tyre-to-bumper circles as the driving solver. Each query
// covers a short part of the path so long run-outs need only nearby parked cars.
function coastClearance(car,signedDistance){
  if(!G||!Number.isFinite(signedDistance)||!signedDistance)return 0;
  const length=Math.abs(signedDistance),dir=Math.sign(signedDistance);
  const spec=CAT[modelId(car.model)],side=spec.wid*.46,front=spec.len*.5*dir;
  const sin=Math.sin(car.yaw),cos=Math.cos(car.yaw),dx=sin*dir,dz=cos*dir;
  const heights=[];
  const ends=[[0,0],[sin*front+cos*side,cos*front-sin*side],[sin*front-cos*side,cos*front+sin*side]];
  const h=(spec.len-spec.wid)*.5,r=spec.wid*.5+.08,bounds=G.D.bounds;
  let clear=0,lastQuery=-Infinity,nearCars=[];
  while(clear<length){
    const step=Math.min(.48,length-clear),next=clear+step;
    const x=car.x+dx*next,z=car.z+dz*next;
    if(clear-lastQuery>=14){
      nearCars=obstacles({x,z,id:car.id});
      lastQuery=clear;
    }
    for(let i=0;i<ends.length;i++){
      const [ox,oz]=ends[i],px=x+ox,pz=z+oz,bx=px-dx*step,bz=pz-dz*step;
      if(px<bounds[0]+1||px>bounds[2]-1||pz<bounds[1]+1||pz>bounds[3]-1||
        !G.walkable(px,pz)||G.buildingAt(px,pz)||window.EngineeringFalls?.crossesFace?.(bx,bz,px,pz))return clear;
      const ground=surfY(px,pz);
      if(Math.abs(ground-(heights[i]??surfY(bx,bz)))>.48+step*.60)return clear;
      heights[i]=ground;
    }
    let after,before;
    for(const o of nearCars){
      const reach=h+r+o.h+o.r;
      if(Math.abs(x-o.x)>reach||Math.abs(z-o.z)>reach||Math.abs(heights[0]-o.y)>3.5)continue;
      after??=circles(x,z,car.yaw,h,r);
      o.shape??=circles(o.x,o.z,o.yaw,o.h,o.r);
      const gap=contact(after,o.shape).gap;
      if(gap<=0){
        before??=circles(car.x+dx*clear,car.z+dz*clear,car.yaw,h,r);
        if(gap<contact(before,o.shape).gap-1e-5)return clear;
      }
    }
    clear=next;
  }
  return clear;
}
function stopCoast(c){
  c.v=c.parked.v=0;delete c.parked.coast;coasting.delete(c.mesh);quadStance(c.mesh);
  if(!c.campus)c.parked.t0=G.t;
}
function stepCoasts(dt){
  if(!(dt>0))return;
  for(const c of coasting.values()){
    const p=c.parked,record=c.campus?p:S.own[c.model];
    if(!record||condition(record)<=0||c.campus&&(!p.lease||p.held)){stopCoast(c);continue;}
    c.age+=dt;
    const next=FleetCoast.sample(c.startSpeed,c.age),delta=next.distance-c.distance;
    const clear=coastClearance(c,delta),travel=Math.sign(delta)*clear;
    c.distance+=travel;c.v=p.v=next.speed;
    c.x+=Math.sin(c.yaw)*travel;c.z+=Math.cos(c.yaw)*travel;
    placeMesh(c.mesh,c.x,c.z,c.yaw,0);
    p.x=c.x;p.z=c.z;p.y=c.mesh.position.y;
    if(!next.speed||clear+1e-7<Math.abs(delta))stopCoast(c);
  }
}
function circles(x,z,yaw,h,r){const fx=Math.sin(yaw),fz=Math.cos(yaw);return h>0.05?[[x+fx*h,z+fz*h,r],[x,z,r],[x-fx*h,z-fz*h,r]]:[[x,z,r]];}
function contact(A,B){
  let gap=Infinity,nx=0,nz=1;
  for(const a of A)for(const b of B){
    const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),g=d-a[2]-b[2];
    if(g<gap){gap=g;if(d>.0001){nx=dx/d;nz=dz/d;}}
  }
  return {gap,nx,nz};
}
// Detached parked bodies keep their new parking spot. Working traffic cars
// merge back onto their own route after their tyres stop sliding.
function pushCar(o,vx,vz,spin,loss){
  const {c,t,park}=o;let mesh=t?.o||park?.mesh;
  if(!mesh&&c){
    mesh=c.lease?.mesh||CampusCars.claim(c);if(!mesh)return;
    if(!mesh.parent)G.scene.add(mesh);
    mesh.userData.vid=carType(c);
    placeMesh(mesh,o.x,o.z,o.yaw,0);CampusCars.leave(c,o.x,o.z,o.yaw);
  }
  if(!mesh)return;
  const coast=coasting.get(mesh);if(coast)stopCoast(coast);
  const record=c||o.owner||t,before=condition(record),hp=Math.max(0,before-loss);record.hp=hp;
  if(before>0&&!hp)window.FleetTransit?.wreckEffect(mesh);
  if(t){t.hp=hp;damagedTraffic.set(t,c);}
  paintCondition(mesh,hp);
  bumpBody(mesh,o.yaw,vx-o.vx,vz-o.vz);
  if(t)t.skidding=true;
  skids.set(o.key,{c,t,park,mesh,startX:o.x,startZ:o.z,x:o.x,z:o.z,yaw:o.yaw,vx,vz,spin,record});
}
function stopSkids(){
  for(const [t,c] of damagedTraffic){t.skidding=false;delete t.hp;if(c)delete c.hp;paintCondition(t.o,100);}
  damagedTraffic.clear();skids.clear();coasting.clear();contacts.clear();bounces.clear();
}
function mergePoint(q){
  const t=q.t,curve=window.ASSETS?._route;if(!curve)return null;
  // The impact may push traffic several car lengths past its previous position.
  // Resume ahead of the closest point on its original lane, without reversing.
  function lane(s){
    const p=curve.at(s),fx=p.dx*t.dir,fz=p.dz*t.dir;
    return {x:p.x-fz*t.lane,z:p.z+fx*t.lane,yaw:Math.atan2(fx,fz)};
  }
  let best=t.s,dist=Infinity;
  const travel=Math.hypot(q.x-q.startX,q.z-q.startZ)+10;
  for(let s=Math.max(0,t.s-travel);s<=Math.min(curve.len,t.s+travel);s+=1.5){
    const p=lane(s),d=Math.hypot(p.x-q.x,p.z-q.z);if(d<dist){dist=d;best=s;}
  }
  t.s=clamp(best+t.dir*6,0,curve.len);return lane(t.s);
}
function clearSkid(x,z,yaw,body){
  const b=G.D.bounds,half=body.t?.lane>3?.85:1.95,side=body.t?.lane>3?.38:.85;
  if(x<b[0]+half||x>b[2]-half||z<b[1]+half||z>b[3]-half||G.buildingAt(x,z))return false;
  const fx=Math.sin(yaw),fz=Math.cos(yaw);
  for(const front of [-half,half])for(const edge of [-side,side])
    if(G.buildingAt(x+fx*front+fz*edge,z+fz*front-fx*edge))return false;
  return true;
}
function moveSkids(dt){
  if(!skids.size||!(dt>0))return;
  for(const [key,q] of skids){
    if(q.c?.held||q.t?.taken||q.park&&ownedParks.get(q.park.id)!==q.park){if(q.t)q.t.skidding=false;skids.delete(key);continue;}
    const speed=Math.hypot(q.vx,q.vz),airborne=(bounces.get(q.mesh)?.height||0)>.01;
    const slow=Math.max(0,1-(airborne?.22:5.5)*dt/(speed||1)),travel=(1+slow)*dt*.5;
    let dx=q.vx*travel,dz=q.vz*travel,yaw=q.yaw+q.spin*travel,done=false;
    q.vx*=slow;q.vz*=slow;q.spin*=Math.exp(-(airborne?.5:3)*dt);
    if(speed<.25){
      if(!q.t)done=true;
      else if(condition(q.record)===0)continue;
      else{
        const p=q.rejoin??=mergePoint(q);
        if(!p){q.t.skidding=false;skids.delete(key);continue;}
        const d=Math.hypot(p.x-q.x,p.z-q.z),k=Math.min(1,4*dt/Math.max(.001,d));
        dx=(p.x-q.x)*k;dz=(p.z-q.z)*k;
        const angle=(d>1?Math.atan2(dx,dz):p.yaw)-q.yaw;
        yaw=q.yaw+clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-2.4*dt,2.4*dt);
        done=d<.08;

      }
    }
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.45));
    for(let i=0;i<steps;i++){
      const x=q.x+dx/steps,z=q.z+dz/steps;
      if(!clearSkid(x,z,yaw,q)){q.vx=q.vz=q.spin=0;break;}
      q.x=x;q.z=z;q.yaw=yaw;
    }
    if(q.t){VP()?.pose(q.mesh,q.x,q.z,q.yaw,q.t.lane>3?VP().MOTO:VP().CAR);}
    else placeMesh(q.mesh,q.x,q.z,q.yaw,0);
    if(q.c&&!q.t)CampusCars.leave(q.c,q.x,q.z,q.yaw);
    if(q.park)Object.assign(q.park,{x:q.x,z:q.z,yaw:q.yaw});
    if(done){if(q.t){q.t.skidding=false;q.t.yaw=q.yaw;}skids.delete(key);}
  }
}
function collide(o,nx,nz,closing){
  const incoming=closing+o.vx*nx+o.vz*nz;
  if(closing>=6&&incoming>=4.5&&!o.shared?.pursuit&&o.c?.source!=="patrol"&&!R.on)reportWanted("collision");
  if(D.shared&&(o.shared||o.c?.id)){
    const id=o.shared?.id||o.c.id,source=o.c?.home?.source||o.c?.source;
    const row=o.shared?undefined:{id,source,kind:CAT[carType(o.c)].kind,model:o.c.model,x:o.x,z:o.z,yaw:o.yaw,v:o.t?.v||0};
    return rides()?.hit(D.shared.id,id,row)?performance.now()+800:performance.now()+250;
  }
  const m=mass(D.campus?.model||D.id),n=o.mass;
  const j=1.37*closing/(1/m+(o.fixed||o.shared?0:1/n)),dv=j/m;
  const side=clamp(((D.x-o.x)*nz-(D.z-o.z)*nx)/(o.h+o.r),-1,1);
  bumpBody(D.mesh,D.yaw,-nx*dv,-nz*dv);
  recoil(-nx*dv,-nz*dv,-side*dv*.12);
  if(!o.fixed&&!o.shared){const kick=j/n;if(o.c?.patrolImpact&&!o.c.lease)o.c.patrolImpact(severity(kick));
    else pushCar(o,o.vx+nx*kick,o.vz+nz*kick,side*kick*.18,severity(kick));}
  loseCondition(severity(dv));return Infinity;
}
// The NPC moves before the player's driving substeps. Use the same tyre-to-bumper
// colliders and impulse solver even when the suspect has stopped accelerating.
function patrolContact(c,x,z,yaw,v){
  if(!D.on||D.role!=="driver"||D.alt>2.4||Math.abs(c.y-D.mesh.position.y)>3)return false;
  const spec=CAT.ioniq5police,target=D.spec;
  const shape=(px,pz,a,s)=>circles(px,pz,a,(s.len-s.wid)*.5,s.wid*.5+.08);
  const touch=contact(shape(D.x,D.z,D.yaw,target),shape(x,z,yaw,spec));
  if(touch.gap>0)return false;
  const vx=Math.sin(yaw)*v,vz=Math.cos(yaw)*v;
  const forward=Math.sin(D.yaw)*touch.nx+Math.cos(D.yaw)*touch.nz;
  const side=Math.cos(D.yaw)*touch.nx-Math.sin(D.yaw)*touch.nz;
  const closing=D.v*forward+(D.sideV||0)*side-vx*touch.nx-vz*touch.nz;
  if(closing<1.5)return true;
  if(D.shared){rides()?.patrolHit(c.id,{x,z,yaw,v});return true;}
  const other={key:c.id,c,x,z,yaw,vx,vz,mass:mass(c.model),h:(spec.len-spec.wid)*.5,r:spec.wid*.5};
  contacts.set(c.id,collide(other,touch.nx,touch.nz,closing));return true;
}
function flightFloor(x,z,yaw){
  const ground=surfY(x,z);let altitude=0;
  // Check the whole Roadster footprint, not just its centre: keep the chassis
  // above roofs when a wingtip or bumper crosses a taller campus building.
  for(const along of [-.49,0,.49])for(const side of [-.49,0,.49]){
    const [px,pz]=localPoint(x,z,yaw,side*D.spec.wid,along*D.spec.len);
    const building=G.buildingAt(px,pz);
    if(building&&Number.isFinite(building.top))altitude=Math.max(altitude,building.top-ground+.12);
  }
  return altitude;
}
function blocksVehicle(x,z){
  const building=G.buildingAt(x,z);
  return building&&(!D.alt||!Number.isFinite(building.top)||surfY(x,z)+D.alt<=building.top);
}
function droneEnvironment(origin,ignoreId){
  const id=ignoreId??(origin===D?(D.shared?.id??D.id):null);
  const cars=obstacles({x:origin.x,z:origin.z,id});
  return DroneClient.environment(G,surfY,(x,z)=>!!G.walkable(x,z),people(origin),cars);
}
/* 내리기를 누르면 공중이어도 알아서 내려앉은 뒤 내린다. 바로 아래에 못 앉으면 12m 안에서 가까운 빈자리를 찾는다. 조종 키를 누르면 그만둔다 */
function startDroneLanding(){
  if(D.landing){D.landing=null;toast(L("자동 착륙을 멈췄어요.","Automatic landing stopped."));return;}
  const to=DroneFlight.landingSpot(D,droneEnvironment(D));
  if(!to){toast(L("가까이에 내려앉을 빈자리가 없어요. 조금 옮겨서 다시 눌러 주세요.","No clear spot nearby. Move a little and try again."));return;}
  D.landing=to;D.landTry=0;toast(L("착륙한 뒤 내릴게요.","Landing, then getting out."));
}
function autoLand(dt){// 이번 프레임을 자동 착륙이 맡았으면 true
  if(!D.landing)return false;if(!(dt>0))return true;const env=droneEnvironment(D),next=DroneFlight.stepLanding(D,D.landing,dt,env);
  if(next){Object.assign(D,next,{thrust:next.alt>.15?1:0,boost:false});if(D.alt<=0&&DroneFlight.canExit(D,env)){D.landing=null;D.landed=true;}}
  else{D.v=0;D.landing=++D.landTry<20?DroneFlight.landingSpot(D,env):null;if(!D.landing)toast(L("착륙할 자리가 막혔어요. 조금 옮겨서 다시 눌러 주세요.","The landing spot is blocked. Move a little and try again."));}
  return true;}
function driveDrone(dt,th,st){
  if(D.landing&&(Math.abs(th)>.2||Math.abs(st)>.2||KS[" "]||KS.control))D.landing=null;
  if(autoLand(dt)){
    const P=G.P;P.x=D.x;P.z=D.z;P.yaw=D.yaw;P.mt=null;P.route=[];P.mtB=null;D.pitch=0;DroneClient.place(D.mesh,D,surfY);DroneModel.update(D.mesh,dt,D.thrust>0);droneLook(dt,0);
    if(D.landed){D.landed=false;dismount();}
    return;
  }
  const next=DroneClient.step(D,{throttle:D.noFuel?Math.min(.25,th):th,steer:st,ascend:!!KS[" "],descend:!!KS.control,brake:!!window.__mobBrake||th<0},dt,droneEnvironment(D));
  if(next){const distance=Math.hypot(next.x-D.x,next.z-D.z);Object.assign(D,next);fuelTick(distance);}
  else if(dt>0)D.v=0;
  const P=G.P;P.x=D.x;P.z=D.z;P.yaw=D.yaw;P.mt=null;P.route=[];P.mtB=null;
  D.pitch=0;DroneClient.place(D.mesh,D,surfY);DroneModel.update(D.mesh,dt,D.thrust>0);
  droneLook(dt,st);
}
// 보이는 자세만: 가속하면 앞으로 숙이고, 돌면 기울고, 떠 있으면 살짝 출렁인다. 높이 계단(차도, 인도 턱)은 부드럽게.
function droneLook(dt,st){
  const m=D.mesh,air=D.alt>.15,k=Math.min(1,dt*6),acc=dt>0?(D.v-(D.lookV??D.v))/dt:0;D.lookV=D.v;
  D.lookP=(D.lookP||0)+(clamp(air?D.v*.011+acc*.03:0,-.22,.3)-(D.lookP||0))*k;
  D.lookR=(D.lookR||0)+(clamp(air?st*Math.min(1,.3+D.v/12)*.24:0,-.26,.26)-(D.lookR||0))*k;
  D.bobT=(D.bobT||0)+dt;const y=m.position.y;D.visY=D.visY==null||Math.abs(D.visY-y)>3?y:D.visY+(y-D.visY)*Math.min(1,dt*10);
  m.position.y=D.visY+(air?Math.sin(D.bobT*2.3)*.07:0);m.rotation.x=D.lookP;m.rotation.z=D.lookR;
}
function drive(rdt){const P=G.P,s=D.spec;
  if(P.inside||P.riding||(window.Taxi&&Taxi.riding&&Taxi.riding())){dismount(true);return;}
  const sp=G.speed||0;let dt=sp>0?rdt:0;
  if(R.on&&R.phase==="count")dt=0;
  mobDrive?.update?.(rdt);
  // 입력
  let th=0,st=0,brkPress=0;
  if(KS.w||KS.arrowup)th+=1;if(KS.s||KS.arrowdown)th-=1;if(KS.a||KS.arrowleft)st-=1;if(KS.d||KS.arrowright)st+=1;
  let hb=(D.id!=="roadster"&&!!KS[" "])||!!window.__mobBrake;
  const td=window.__gwTouchDrive;
  if(td){
    if(td.steer)st+=td.steer;
    if(td.gas)th+=td.throttle??1;
    if(td.brake){
      if(td.reverse&&D.v<=.3)th-=td.brakePressure??1;
      else{th=Math.min(0,th);brkPress=Math.max(brkPress,td.brakePressure??1);}
    }
  }else if(G.joy&&G.joy.on){const jy=-G.joy.y,jx=G.joy.x;th+=clamp(Math.sign(jy)*Math.pow(Math.abs(jy),1.08)*1.2,-1,1);st+=clamp(Math.sign(jx)*Math.pow(Math.abs(jx),1.18)*1.2,-1,1);}
  th=clamp(th,-1,1);st=clamp(st,-1,1);

  if(D.id==="drone"){driveDrone(dt,th,st);return;}
  const roadster=D.id==="roadster",boost=roadster&&!!KS.control;
  const lift=roadster&&!!KS[" "];
  const flightFloorAlt=roadster&&D.alt>0?flightFloor(D.x,D.z,D.yaw):0;
  D.alt=roadster?clamp(D.alt+dt*(lift?8:-5),flightFloorAlt,42):0;
  D.thrust=lift?1:D.alt>0?.33:0;D.boost=boost;
  if(roadster)FleetModels.thrust(D.mesh,D.thrust,boost,dt);
  if(D.id==="sl63"){
    const target=Number(D.roofOpen);
    D.roofFraction+=clamp(target-D.roofFraction,-dt,dt);
    FleetModels.roof(D.mesh,D.roofFraction);
  }
  const gearing=boost?2:1,vmax=(R.on?s.vRace:s.vFree)*gearing;
  const n=Math.max(1,Math.ceil(dt/0.02)),h=dt/n;let hitMsg=null,travel=0,autoBraked=false;
  const airborne=D.alt>2.4,ppl=airborne?[]:people(),obs=obstacles();
  const ext=EXT(),useExtSteer=!!(ext?.steerRoad&&D.id!=="rover"&&D.id!=="quadruped");
  for(const k of contacts.keys())if(!obs.some(o=>o.key===k))contacts.delete(k);
  for(let i=0;i<n&&dt>0;i++){const fx=Math.sin(D.yaw),fz=Math.cos(D.yaw);let a=0;
    if(th>0)a=D.v<-0.3?s.brake:s.acc*th*gearing*(.58+.42*condition(D)/100)*Math.max(0,1-D.v/(s.vRace*1.05*gearing))*(D.noFuel?0.3:1);
    else if(th<0)a=D.v>0.3?-s.brake*(-th):-s.acc*0.5*(-th);
    if(brkPress>0)a-=Math.sign(D.v)*Math.min(Math.abs(D.v)/h,s.brake*1.2*brkPress);
    if(!th&&!hb&&!brkPress)a-=Math.sign(D.v)*Math.min(Math.abs(D.v)/h,0.8);
    a-=D.v*0.035;
    const slope=(RG(D.x+fx*1.5,D.z+fz*1.5)-RG(D.x-fx*1.5,D.z-fz*1.5))/3;if(!airborne)a-=9.8*slope*0.55*s.hill;
    const road=onRoad(D.x,D.z),walk=onWalk(D.x,D.z);const offMax=airborne?1e9:walk?5:road?1e9:8;
    if(Math.abs(D.v)>offMax){a-=(Math.abs(D.v)-offMax)*3*Math.sign(D.v);say1("off",walk?"🚶 인도는 보행자 공간이에요. 천천히 차도로 돌아가요":"🌱 차도를 벗어나 속도가 줄었어요",6000);}
    if(D.v>vmax){a=Math.min(a,-(D.v-vmax)*2.5);if(!R.on&&!boost&&th>0)say1("lim","🚸 캠퍼스 안 제한속도 30km/h, 빠른 주행은 🏁 레이싱(도로 폐쇄 이벤트)에서만",20000);}
    if(hb)a=-Math.sign(D.v)*Math.min(Math.abs(D.v)/h,s.brake*1.3);
    let nv=D.v+a*h;if(D.v>0&&nv<0&&th>=0)nv=0;if(D.v<0&&nv>0&&th<=0)nv=0;if(brkPress>0&&!td?.reverse&&Math.abs(nv)<.3)nv=0;
    // Tyres limit powered reverse to 5 m/s, but a head-on impulse can
    // send the car backwards faster until friction (or the brake) slows it.
    D.v=clamp(nv,Math.min(-5,D.v),Math.max(s.vRace*1.05*gearing,D.v));
    // 서행 중에는 사람에게 양보한다. 고양이 앞에서는 속도에 관계없이 정지한다.
    let stopAt=1e9,who=null;const look=2.4+Math.abs(D.v)*0.35;
    for(const q of ppl){if(window.CampusContact&&q[3]!=="cat"&&Math.abs(D.v)>2.5)continue;const dx=q[0]-D.x,dz=q[1]-D.z;const f=(dx*fx+dz*fz)*Math.sign(D.v||1),lat=Math.abs(-dx*fz+dz*fx);if(f>-0.5&&f<look+s.len/2&&lat<s.wid/2+0.9){if(f<stopAt){stopAt=f;who=q;}}}
    if(who&&Math.abs(D.v)>0.01){let allow=Math.max(0,(stopAt-s.len/2-1.4)*2.4);if(allow<1.2)allow=0;if(Math.abs(D.v)>allow){D.v=Math.sign(D.v)*allow;autoBraked=true;
        if(performance.now()-(D.msg.ped||0)>5000){D.msg.ped=performance.now();toast(pk(["🚶 보행자 우선! 사람이 지나갈 때까지 멈췄어요","🚸 자동 브레이크: 사람을 먼저 보내요","🐾 사람, 고양이가 먼저예요. 천천히!"]));
          try{if(who[2])G.say(who[2],pk(["고마워요!","양보 감사해요 🙇","천천히 가 주셔서 고마워요"]));}catch(_){}}}}
    // 조향
    const previousYaw=D.yaw;
    if(useExtSteer){
      const slide=hb&&Math.abs(D.v)>9;
      const yr=ext.steerRoad(D,s,st,h,slide);
      D.yaw-=yr*h;
      const tgtD=slide?clamp(D.steerRad*Math.min(1,Math.abs(D.v)/24)*.56,-.44,.44):0;
      D.drift=(D.drift||0)+(tgtD-(D.drift||0))*Math.min(1,h*(slide?6.5:st*(D.drift||0)<0?9.5:5.5));
      if(Math.abs(D.v)<2)D.drift*=.8;
    }else{
      D.steer+=(st-D.steer)*Math.min(1,h*6);D.steerRad=D.steer*s.steer;
      const yr=D.v*Math.tan(D.steerRad/(1+Math.abs(D.v)/22))/s.wb;D.yaw-=yr*h;D.drift=0;
    }
    D.yaw+=(D.spin||0)*h;D.spin=(D.spin||0)*Math.exp(-4*h);
    D.sideV=(D.sideV||0)*Math.exp(-3.5*h);
    const moveYaw=D.yaw-(D.drift||0)*.55;
    const vx=Math.sin(moveYaw)*D.v+Math.cos(D.yaw)*D.sideV,vz=Math.cos(moveYaw)*D.v-Math.sin(D.yaw)*D.sideV;
    const nx=D.x+vx*h,nz=D.z+vz*h;
    // 건물, 경계
    const half=s.len/2,fx2=Math.sin(D.yaw),fz2=Math.cos(D.yaw),dir=Math.sign(D.v)||1,lx=Math.cos(D.yaw)*s.wid*0.45,lz=-Math.sin(D.yaw)*s.wid*0.45;
    const tx=nx+fx2*half*dir,tz=nz+fz2*half*dir;const b=G.D.bounds;
    const rail=D.alt<1.07&&window.Roads?.tennisBridge?.blocks(D.x,D.z,nx,nz,undefined,s.wid/2,Math.max(0,half-s.wid/2),D.yaw);
    if(rail)D.yaw=previousYaw;
    // 나무, 담, 울타리, 기둥(solids.js). 공중에 떠 있으면 넘어간다
    const solid=!(D.alt>1)&&!!window.Solids?.sweep&&[1,0,-1].some(k=>Solids.sweep(D.x+fx2*half*dir+lx*k,D.z+fz2*half*dir+lz*k,tx+lx*k,tz+lz*k,D.mesh.position.y));
    if(rail||solid||blocksVehicle(tx+lx,tz+lz)||blocksVehicle(tx-lx,tz-lz)||blocksVehicle(nx,nz)||nx<b[0]+5||nx>b[2]-5||nz<b[1]+5||nz>b[3]-5){
      const loss=severity(Math.hypot(D.v,D.sideV));
      bumpBody(D.mesh,D.yaw,-1.23*vx,-1.23*vz);
      D.v*=-.23;D.sideV*=-.23;D.spin*=.3;D.drift=0;
      if(loss){loseCondition(loss);if(!D.on)return;hitMsg=L("🧱 벽과 충돌했어요.","🧱 You hit a wall.");}
      continue;
    }
    const mh=Math.max(0,half-s.wid/2),mr=s.wid/2+.1;
    let after,before,blocked=false;
    for(const o of obs){
      // Even the outside bumper circles cannot be within the .38 m contact margin.
      const reach=mh+mr+o.h+o.r+.38;
      if(Math.abs(nx-o.x)>reach||Math.abs(nz-o.z)>reach){contacts.delete(o.key);continue;}
      after??=circles(nx,nz,D.yaw,mh,mr);
      const shape=o.shape??=circles(o.x,o.z,o.yaw,o.h,o.r),touch=contact(after,shape);
      if(touch.gap>.38){contacts.delete(o.key);continue;}
      if(touch.gap>0)continue;
      const closing=(vx-o.vx)*touch.nx+(vz-o.vz)*touch.nz;
      if(closing>.3&&(contacts.get(o.key)??0)<=performance.now()){
        contacts.set(o.key,collide(o,touch.nx,touch.nz,closing));
        if(!D.on)return;
        if(closing>2)hitMsg=L("💥 차량과 충돌했어요.","💥 Vehicle collision.");
      }
      before??=circles(D.x,D.z,D.yaw,mh,mr);
      if(touch.gap<contact(before,shape).gap-.00001){blocked=true;break;}
    }
    if(blocked)continue;
    const dx=nx-D.x,dz=nz-D.z,m=Math.hypot(dx,dz);
    travel+=dx*fx2+dz*fz2;
    D.x=nx;D.z=nz;fuelTick(m);}
  if(hitMsg)say1("hit",hitMsg,3000);
  const braking=hb||brkPress>0||autoBraked||(th<0&&D.v>.3);
  D.brakeVis+=(Number(braking)-D.brakeVis)*Math.min(1,rdt*12);
  const sky=window.GFX&&GFX._sky;
  const nightLvl=sky?clamp(1-sky.day*1.5,0,1)+clamp(sky.k*.35*sky.day,0,.35):((G.hourOf?G.hourOf():12)<6.2||(G.hourOf?G.hourOf():12)>18.6?1:0);
  FleetModels.setLights?.(clamp(nightLvl,0,1),D.brakeVis);
  D.wheels?.update(travel,D.steerRad||D.steer*s.steer);
  P.x=D.x;P.z=D.z;P.yaw=D.yaw;P.mt=null;P.route=[];P.mtB=null;
  const dyn=ext?.bodyDynamics?.(D,s,th>0?th:0,braking?1:0,D.drift||0,dt);
  const lean=dyn?dyn.roll:(s.kind==="moto"?clamp(-D.steer*Math.min(1,Math.abs(D.v)/15)*0.35,-0.4,0.4):0);
  D.pitch=placeMesh(D.mesh,D.x,D.z,D.yaw,lean);
  if(dyn?.pitch&&D.mesh)D.mesh.rotation.x+=dyn.pitch;
  D.mesh.position.y+=D.alt;
}

/* ───────── 카메라(그리기 직전) ───────── */
const CAM={x:0,y:0,z:0,yaw:0,init:false,tx:0,ty:0,tz:0};
function camStep(cam,dt){
  if(cockpit?.on&&cockpit.update(cam,D,dt,KMH,G.renderer?.domElement))return;
  const v=Math.abs(D.v),s=D.spec;const base=clamp((G.camDist||30)*0.3,s.kind==="car"?9:7,24);const dist=base+v*0.22,ht=base*0.38+2+v*0.03;
  let d=D.yaw-CAM.yaw;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;if(!CAM.init){CAM.yaw=D.yaw;}else CAM.yaw+=d*Math.min(1,dt*3.5);
  const gy=surfY(D.x,D.z)+(D.alt||0);const fx=Math.sin(CAM.yaw),fz=Math.cos(CAM.yaw);
  const wx=D.x-fx*dist,wz=D.z-fz*dist;let wy=gy+ht;wy=Math.max(wy,G.hAt(wx,wz)+2);const tx=D.x+fx*4,tz=D.z+fz*4,ty=gy+1.4;
  if(!CAM.init){CAM.x=wx;CAM.y=wy;CAM.z=wz;CAM.tx=tx;CAM.ty=ty;CAM.tz=tz;CAM.init=true;}
  const k=Math.min(1,dt*6);CAM.x+=(wx-CAM.x)*k;CAM.y+=(wy-CAM.y)*k;CAM.z+=(wz-CAM.z)*k;CAM.tx+=(tx-CAM.tx)*k;CAM.ty+=(ty-CAM.ty)*k;CAM.tz+=(tz-CAM.tz)*k;
  cam.position.set(CAM.x,CAM.y,CAM.z);cam.lookAt(CAM.tx,CAM.ty,CAM.tz);}

/* ───────── 레이싱 ───────── */
const COURSES=[{id:"hill",name:"정문→공대 언덕 힐클라임",desc:"정문에서 법대, 자연대, 신소재를 지나 302동까지 오르막 약 2.4km",from:0,to:"302동",loop:false},
  {id:"loop",name:"순환도로 한 바퀴",desc:"셔틀 순환로를 따라 캠퍼스 한 바퀴(약 5.1km, 출발=도착)",loop:true},
  {id:"down",name:"기숙사 다운힐",desc:"기숙사삼거리에서 국제대학원, 수의대, 경영대를 지나 정문까지 내리막 약 1.3km",from:"기숙사삼거리",to:null,loop:false}];
const R={on:false,phase:"",c:null,t:0,cp:0,cps:[],rec:[],recT:0,offT:0,rings:[],line:null,ghost:null,gdata:null,idx:0,grid:null,countT:0,near:()=>false,hideT:0,hidden:[]};
let CDATA=null;
function buildCourses(){if(CDATA)return CDATA;const bp=G.busPts;if(!bp||bp.length<10)return null;
  const stopIdx=name=>{const st=(G.SH&&G.SH.LINES[0].stops||[]).find(s=>s.name===name);if(!st)return -1;let bi=-1,bd=1e9;bp.forEach((q,i)=>{const d=Math.hypot(q[0]-st.c[0],q[1]-st.c[1]);if(d<bd){bd=d;bi=i;}});return bi;};
  CDATA={};for(const c of COURSES){let a=0,b=bp.length-1;if(c.id==="hill"){b=stopIdx(c.to);if(b<5)b=Math.floor(bp.length*0.4);}if(c.id==="down"){a=stopIdx(c.from);if(a<0)a=Math.floor(bp.length*0.65);}
    const raw=bp.slice(a,b+1).map(q=>[q[0],q[1]]);const pts=[];// 6m 간격으로 다시 고르기
    for(let i=1;i<raw.length;i++){const p=raw[i-1],q=raw[i],L=Math.hypot(q[0]-p[0],q[1]-p[1]);const k=Math.max(1,Math.ceil(L/6));for(let j=0;j<k;j++)pts.push([p[0]+(q[0]-p[0])*j/k,p[1]+(q[1]-p[1])*j/k]);}
    pts.push(raw[raw.length-1].slice());const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    const len=cum[cum.length-1];const cps=[];const step=Math.max(120,len/14);for(let s=step;s<len-step*0.4;s+=step){let i=0;while(i<cum.length-1&&cum[i]<s)i++;cps.push(i);}cps.push(pts.length-1);
    CDATA[c.id]={...c,pts,cum,len,cps,minT:len/(Math.max(...Object.values(CAT).map(v=>v.vRace))*1.08)};}
  return CDATA;}
function courses(){const C=buildCourses();return COURSES.map(c=>({id:c.id,name:c.name,desc:c.desc,len:C&&C[c.id]?Math.round(C[c.id].len):null,best:S.rec[c.id]||null,ghost:!!GHOST[c.id]}));}
function mkGrid(c){const g=new Map();for(const p of c.pts){const k=Math.floor(p[0]/20)+","+Math.floor(p[1]/20);if(!g.has(k))g.set(k,[]);g.get(k).push(p);}
  return (x,z)=>{const gx=Math.floor(x/20),gz=Math.floor(z/20);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=g.get((gx+i)+","+(gz+j));if(l)for(const p of l)if(Math.abs(p[0]-x)<13&&Math.abs(p[1]-z)<13)return true;}return false;};}
function ringMesh(col){const m=new THREE.Mesh(new THREE.TorusGeometry(6.5,0.32,6,28),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.85,depthWrite:false}));m.renderOrder=3;G.scene.add(m);return m;}
function lineMesh(){const c=document.createElement("canvas");c.width=64;c.height=8;const g=c.getContext("2d");for(let i=0;i<16;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?"#111":"#f4f4f4";g.fillRect(i*4,j*4,4,4);}
  const tx=new THREE.CanvasTexture(c);tx.magFilter=THREE.NearestFilter;const grp=new THREE.Group();const m=new THREE.Mesh(new THREE.PlaneGeometry(13,1.6),new THREE.MeshBasicMaterial({map:tx}));m.rotation.x=-Math.PI/2;m.position.y=0.09;grp.add(m);
  const lab=G.makeLabel("🏁 캠퍼스 도로 폐쇄 이벤트","통제된 코스에서만 달려요");lab.scale.multiplyScalar(0.55);lab.position.y=6.2;grp.add(lab);grp.userData.lab=lab;
  for(const sx of [-7,7]){const pole=new THREE.Mesh(new THREE.BoxGeometry(0.25,5.5,0.25),new THREE.MeshLambertMaterial({color:"#e8b04a"}));pole.position.set(sx,2.75,0);grp.add(pole);}G.scene.add(grp);return grp;}
function placeRing(m,c,i,y){const p=c.pts[i],q=c.pts[Math.min(c.pts.length-1,i+1)],o=c.pts[Math.max(0,i-1)];const yaw=Math.atan2(q[0]-o[0],q[1]-o[1]);m.position.set(p[0],surfY(p[0],p[1])+(y||3.6),p[1]);m.rotation.set(0,yaw,0);m.visible=true;}
function startRace(cid,recalled=false){if(!G)return false;if(D.role==="passenger"||!ownRide()){toast(L("레이스에는 내 차나 대여차로 참가해요.","Enter the race in an owned or rented vehicle."));return false;}const C=buildCourses();const c=C&&C[cid];if(!c){toast("코스를 만들 수 없어요");return false;}
  if(!owned().length){toast("🏁 레이싱은 탈것을 가진 사람만 나갈 수 있어요");return false;}if(!checkQuad(D.on?D.id:pickId()))return false;if((D.on?D.id:pickId())==="drone"){toast(L("드론은 도로 레이스에 참가할 수 없어요.","Drones cannot enter road races."));return false;}if(!recalled&&rides()?.enabled()){
    const id=D.on?D.id:pickId();return recallEmpty(id,()=>startRace(cid,true));
  }
  if(R.on)stopRace(true);
  if(!D.on){if(!canDrive())return false;const id=pickId();if(!mount(id,c.pts[0][0],c.pts[0][1],0))return false;}
  try{G.closeCard();}catch(_){}
  const p0=c.pts[0],p1=c.pts[3];D.x=p0[0];D.z=p0[1];D.yaw=Math.atan2(p1[0]-p0[0],p1[1]-p0[1]);D.v=0;D.steer=0;CAM.init=false;
  Object.assign(R,{on:true,phase:"count",c,t:0,cp:0,rec:[],recT:0,offT:0,countT:3.2,idx:0,veh:D.id});R.near=mkGrid(c);
  if(!R.rings.length)R.rings=[ringMesh("#f0b33a"),ringMesh("#9fd0e8")];if(!R.line)R.line=lineMesh();
  const yaw=D.yaw;R.line.position.set(p0[0]+Math.sin(yaw)*3,surfY(p0[0],p0[1]),p0[1]+Math.cos(yaw)*3);R.line.rotation.y=yaw;R.line.visible=true;
  R.gdata=(GOV&&GOV.cid===cid&&GOV.g&&Array.isArray(GOV.g.p)?GOV.g:null)||GHOST[cid]||null;if(R.ghost){G.scene.remove(R.ghost);R.ghost=null;}if(R.gdata&&CAT[modelId(R.gdata.veh)]){R.ghost=makeMesh(R.gdata.veh,true);G.scene.add(R.ghost);R.ghost.visible=false;}
  showRings();toast(`🚧 캠퍼스 도로 폐쇄 이벤트, ${c.name}, 코스의 차량, 보행자는 잠시 비켜 있어요`);hud();return true;}
function showRings(){const c=R.c;if(!c)return;const a=c.cps[R.cp],b=c.cps[R.cp+1];placeRing(R.rings[0],c,a);if(b!=null)placeRing(R.rings[1],c,b);else R.rings[1].visible=false;}
function stopRace(quiet){if(!R.on)return;R.on=false;R.phase="";for(const m of R.rings)m.visible=false;if(R.line)R.line.visible=false;if(R.ghost){G.scene.remove(R.ghost);R.ghost=null;}
  if(!quiet)toast("🏁 레이스를 그만뒀어요, 도로 통제 해제");hud();
  if(D.on&&!D.shared&&rides()?.enabled()){
    const mesh=D.mesh;
    // finishExit and a restarted race can both run in the current turn.
    queueMicrotask(()=>{if(!R.on&&D.on&&D.mesh===mesh&&!D.shared)
      rides().request("drive",{id:ownKey(D.id),source:"owned",model:D.id,kind:D.spec.kind,x:D.x,z:D.z,yaw:D.yaw,hp:condition(D)});
    });
  }
}
function raceTick(rdt){const c=R.c;if((G.speed||0)<=0)return;
  if(R.phase==="count"){const prev=Math.ceil(R.countT);R.countT-=rdt;const now=Math.ceil(R.countT);if(now!==prev&&now>0)toast(`🏁 ${now}…`);if(R.countT<=0){R.phase="run";toast("🏁 출발! 안전하게, 코스 안에서만");try{window.__audio&&__audio.play("open");}catch(_){}}hud();return;}
  R.t+=rdt;R.recT-=rdt;if(R.recT<=0){R.recT=0.5;R.rec.push(Math.round(D.x*10),Math.round(D.z*10),Math.round(D.yaw*100));}
  // 진행, 이탈
  let bi=R.idx,bd=1e9;for(let i=Math.max(0,R.idx-20);i<Math.min(c.pts.length,R.idx+40);i++){const d=Math.hypot(c.pts[i][0]-D.x,c.pts[i][1]-D.z);if(d<bd){bd=d;bi=i;}}R.idx=bi;
  if(bd>35){R.offT+=rdt;if(R.offT>4){R.offT=0;const back=R.cp>0?c.cps[R.cp-1]:0;const p=c.pts[back],q=c.pts[Math.min(c.pts.length-1,back+2)];D.x=p[0];D.z=p[1];D.yaw=Math.atan2(q[0]-p[0],q[1]-p[1]);D.v=0;R.idx=back;CAM.init=false;R.t+=3;toast("↩️ 코스를 벗어나 마지막 체크포인트로 돌아왔어요 (+3초)");}}else R.offT=0;
  const cp=c.pts[c.cps[R.cp]];if(Math.hypot(cp[0]-D.x,cp[1]-D.z)<10&&(R.cp>0||!c.loop||R.t>5)){R.cp++;try{window.__audio&&__audio.play("coin");}catch(_){}
    if(R.cp>=c.cps.length){finish();return;}showRings();}
  // 고스트
  if(R.ghost&&R.gdata){const g=R.gdata,p=g.p,f=R.t/g.dt,i=Math.floor(f),k=f-i;const nS=p.length/3;if(i<nS-1){const x=(p[i*3]+(p[i*3+3]-p[i*3])*k)/10,z=(p[i*3+1]+(p[i*3+4]-p[i*3+1])*k)/10;let y0=p[i*3+2]/100,y1=p[i*3+5]/100;let dy=y1-y0;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;
      placeMesh(R.ghost,x,z,y0+dy*k,0);R.ghost.visible=true;}else R.ghost.visible=false;}
  for(const m of R.rings)if(m.visible)m.rotation.z+=rdt*0.8;
  hudAcc+=rdt;if(hudAcc>0.1){hudAcc=0;hud();}}
const fmtT=t=>{const m=Math.floor(t/60),s=t-m*60;return (m?m+":":"")+(m&&s<10?"0":"")+s.toFixed(2);};
function finish(){const c=R.c,t=R.t,veh=R.veh;R.rec.push(Math.round(D.x*10),Math.round(D.z*10),Math.round(D.yaw*100));const rec=R.rec.slice();stopRace(true);
  const valid=t>=c.minT;const old=S.rec[c.id];const pb=valid&&(!old||t<old.best);
  try{dispatchEvent(new CustomEvent("gwanak:race",{detail:{course:c.id,t,valid,veh,rec}}));}catch(_){}/* 도전장, 랭킹이 듣는다 */
  if(pb){S.rec[c.id]={best:Math.round(t*100)/100,veh,at:day()};GHOST[c.id]={veh,dt:0.5,p:rec};saveGhost();}
  // 보상: 코스마다 하루 한 번 + 실제 3분 간격 + Balance 하루 상한
  let rw=null;const d=day();
  if(valid&&S.rewDay[c.id]!==d&&Date.now()-(S.rewAt||0)>180000){S.rewDay[c.id]=d;S.rewAt=Date.now();const money=3000+(pb?2000:0)+(c.id==="loop"?1000:0),xp=25+(pb?15:0);
    try{rw=window.Balance&&Balance.grant?Balance.grant("event","race:"+c.id,{money,xp,why:"레이싱 완주"}):(G.P.pay+=money,window.RPG&&RPG._&&RPG._.xp&&RPG._.xp(xp,"레이싱 완주"),{money,xp});}catch(_){rw=null;}}
  saveSoon();
  try{G.cardOpen(pb?"🏆 새 최고 기록!":"🏁 완주!",c.name,`<p style="font-size:22px;margin:4px 0"><b>${fmtT(t)}</b></p>
    <p>${old?`이전 최고 ${fmtT(old.best)} (${pb?"−"+fmtT(old.best-t):"+"+fmtT(t-old.best)})`:"첫 기록이에요"}, ${E(CAT[veh].name)}</p>
    ${valid?"":`<p class="note">⚠ 기록이 너무 빨라 인정되지 않았어요</p>`}
    <p class="note">${rw?`보상: ${rw.money?won(rw.money):"0원"}${rw.xp?", "+rw.xp+" XP":""} (코스마다 하루 한 번)`:"오늘 이 코스 보상은 이미 받았어요 (또는 3분 간격), 기록은 계속 남아요"}${pb?", 👻 다음엔 이 기록이 고스트로 달려요":""}</p>
    <p class="note">🚧 캠퍼스 도로 폐쇄 이벤트 기록이에요. 평소 도로에서는 제한속도를 지켜 주세요.</p>`);
    G.act("다시 달리기",()=>startRace(c.id),true);G.act("코스 고르기",openRace);G.act("닫기",G.closeCard);}catch(_){}
  hud();}
function records(){return courses().map(c=>({id:c.id,name:c.name,best:c.best&&c.best.best,veh:c.best&&c.best.veh}));}

/* 레이스 중 코스 근처 NPC, 차량 숨기기(그리기 동안만) */
function hideForRace(){R.hidden.length=0;if(!R.on)return;const H=o=>{if(o&&o.visible){o.visible=false;R.hidden.push(o);}};
  for(const n of G.npcs)if(n.vis&&n.obj&&R.near(n.x,n.z))H(n.obj);for(const c of G.CATS||[])if(c.obj&&R.near(c.x,c.z))H(c.obj);
  for(const b of G.buses||[])if(b.mesh&&R.near(b.x,b.z)){H(b.mesh);if(b.label)H(b.label);}
  try{for(const t of ASSETS.traffic||[])if(R.near(t.o.position.x,t.o.position.z))H(t.o);for(const k of ASSETS.hikers||[])if(R.near(k.o.position.x,k.o.position.z))H(k.o);}catch(_){}}
function unhide(){for(const o of R.hidden)o.visible=true;R.hidden.length=0;}

/* ───────── 메뉴(가상 상점, 차고, 레이싱) ───────── */
const vehicleScript=document.currentScript?.src;
let garageView=null,garageLoading=false;
function showGarage(tab){
  if(!G)return;
  if(window.createVehicleGarage){
    garageView??=window.createVehicleGarage({G,S,D,R,ownedParks,ORDER,KMH,$,E,L,num,won,isPres,rentId,
      healthOf:id=>condition(rides()?.get(ownKey(id))||S.own[id]),fmtT,day,pickId});
    garageView[tab]();return;
  }
  // A cold click may precede the idle queue. Keep the requested tab only while its card is open.
  G.cardOpen(tab==="openRace"?L("🏁 레이싱","🏁 Racing"):L("🚗 내 차고","🚗 My garage"),"",`<p class="note" id="vh-garage-loading" data-tab="${tab}">${L("불러오는 중…","Loading…")}</p>`);
  G.act(L("닫기","Close"),G.closeCard);
  if(garageLoading)return;
  garageLoading=true;
  const script=document.createElement("script"),base=new URL(vehicleScript||document.baseURI);
  script.src=new URL("vehicle-garage.js"+base.search,base).href;
  script.onload=script.onerror=()=>{
    garageLoading=false;
    const wait=$("vh-garage-loading");if(!wait||$("card").hidden)return;
    if(window.createVehicleGarage){showGarage(wait.dataset.tab);return;}
    wait.textContent=L("차고를 불러오지 못했어요.","The garage could not load.");
    G.act(L("다시 시도","Retry"),()=>showGarage(wait.dataset.tab),true);
  };
  document.head.appendChild(script);
}
function open(){showGarage("open");}
function openRace(){showGarage("openRace");}

/* ───────── 화면 ───────── */
function css(){if($("vh-css"))return;const s=document.createElement("style");s.id="vh-css";s.textContent=`
#vh-hud{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--hud-bar-h,62px) + 64px + env(safe-area-inset-bottom,0px));z-index:5;display:flex;gap:5px;align-items:center;padding:4px 8px;font-size:12px;box-shadow:0 4px 12px #0005;border:1px solid #9fd0e880;max-width:94vw;flex-wrap:wrap;justify-content:center}
#vh-hud b{color:#9fd0e8;font-variant-numeric:tabular-nums}#vh-hud .spd{font-size:16px;font-weight:700;color:#f3ecd9;min-width:52px;text-align:right;font-variant-numeric:tabular-nums}#vh-hud button{font-size:12px;padding:4px 8px}
#vh-hud .race{color:#f0b33a}body.phone #vh-hud [data-h="off"]{display:none}
#vh-passenger{display:none;position:fixed;z-index:8;right:calc(108px + env(safe-area-inset-right,0px));bottom:calc(var(--hud-bar-h,62px) + 22px + env(safe-area-inset-bottom,0px));min-height:48px;padding:0 12px;border-radius:16px}
body.touch:not(.ph-sheet):not(.smash):has(#hint[data-passenger="1"]:not([hidden])) #vh-passenger{display:block}
#vh-btn{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(306px + env(safe-area-inset-bottom,0px));display:none;width:48px;height:48px;border-radius:50%;font-size:22px;padding:0;background:#1b2733b3;border:1px solid #9fd0e899;z-index:3;box-shadow:0 4px 12px #0005}
#vh-special{display:none}body.touch #vh-special:not([hidden]){display:flex;gap:5px;position:fixed;z-index:8;right:12px;bottom:calc(var(--hud-bar-h,62px) + 88px + env(safe-area-inset-bottom,0px))}#vh-special button{touch-action:none;min-height:44px}
body.touch #vh-btn.has{display:block}#vh-btn.on{background:#9fd0e8}
body.smash #vh-btn,body.smash #vh-hud,body.ui-typing #vh-btn{display:none!important}body.ui-clean #vh-hud{opacity:.85}`;document.head.appendChild(s);}
function buildUI(){css();
  const special=document.createElement("div");special.id="vh-special";special.hidden=true;
  for(const [key,label] of [[" ",L("상승","Ascend")],["control",L("부스트","Boost")]]){
    const button=document.createElement("button");button.type="button";button.textContent=label;
    button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);KS[key]=true;};
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>{KS[key]=false;};
    special.append(button);
  }
  document.body.append(special);
  mobDrive||=EXT()?.createMobileDrive?.({getSpeed:()=>D.v||0,isCockpit:()=>!!cockpit?.on,onToggleView:()=>toggleCockpit()})||null;
  const passenger=document.createElement("button");passenger.type="button";passenger.id="vh-passenger";passenger.textContent=seatLabel;
  passenger.onclick=()=>toggleNearby(true);document.body.appendChild(passenger);
  const b=document.createElement("button");b.type="button";b.id="vh-btn";b.textContent="🚗";b.setAttribute("aria-label","내 탈것 타기/내리기");b.onclick=()=>toggle();document.body.appendChild(b);
  const add=()=>{const btns=document.querySelector("#hud .btns");if(!btns){setTimeout(add,400);return;}if($("vhHudBtn"))return;const x=document.createElement("button");x.type="button";x.id="vhHudBtn";x.textContent="🚗 탈것";x.title="내 탈것, 관악 중고 탈것 상회, 레이싱 (V로 타기/내리기)";x.onclick=()=>open();btns.appendChild(x);};add();syncBtns();}
function syncBtns(){const special=$("vh-special");if(special){special.hidden=!(D.on&&D.role==="driver"&&(D.id==="roadster"||D.id==="drone"));const b=special.children[1];const label=D.id==="drone"?L("하강","Descend"):L("부스트","Boost");if(b&&b.textContent!==label)b.textContent=label;}
  mobDrive?.show?.(D.on&&D.role==="driver"&&D.id!=="drone");mobDrive?.syncView?.();
  const b=$("vh-btn");if(b){b.classList.toggle("has",owned().length>0);b.classList.toggle("on",D.on);}}
let hudAcc=0,hudKey="";
const enterAction=L("차량 타기","Enter vehicle"),takeAction=L("차량 탈취","Take vehicle");
const exitAction=L("차에서 내리기","Exit vehicle"),exitButton=L("내리기","Get out");
const seatLabel=L("동승하기","Ride along");
function passengerAvailable(c=nearby()){
  return !!(c?.driver&&rides()?.enabled()&&(c.passengers?.length||0)<(CAT[carType(c)].seats-1));
}
function actionLabel(){
  const car=nearby(),hint=$("hint");
  if(hint)hint.dataset.passenger=passengerAvailable(car)?"1":"0";
  if(!G||R.on)return "";
  if(D.on)return exitAction;
  if(!car)return "";if(car.model==="cybercab")return L("자율주행 택시 타기","Ride autonomous taxi");
  return car.npcDriver||car.driver||(!rides()?.get(car.id)&&car.source==="traffic")?takeAction:enterAction;
}
function toggleRoof(){
  if(D.id!=="sl63"||!D.on||D.role!=="driver")return;
  D.roofOpen=!D.roofOpen;D.mesh.userData.roofOpen=D.roofOpen;
  if(ownRide()&&S.own[D.id]){S.own[D.id].roof=D.roofOpen;saveSoon();}
  hud();
}
function hud(){let el=$("vh-hud");if(!D.on&&!R.on&&!wanted.level){if(el)el.hidden=true;return;}css();
  if(!el){el=document.createElement("div");el.id="vh-hud";el.className="panel";
    document.body.append(el);el.addEventListener("click",e=>{const a=e.target.closest("[data-h]");if(!a)return;const k=a.dataset.h;if(k==="roof")toggleRoof();else if(k==="view")toggleCockpit();else if(k==="off")dismount();else if(k==="stop")stopRace();else if(k==="menu")open();else if(k==="race")openRace();});}
  el.classList.toggle("passenger",D.role==="passenger");
  const s=D.spec||CAT.pcx;let h=`<span>${s.icon} ${E(s.name)}</span><span class="spd">${Math.round(Math.abs(D.v)*KMH)}<small style="font-size:11px"> km/h</small></span>`;
  if(D.on)h+=`<button type="button" data-h="view">${cockpit?.on?L("🎥 3인칭","🎥 3rd"):L("👁 운전석","👁 Cabin")} (C)</button>`;
  if(D.role==="driver"&&D.id==="sl63")h+=`<button type="button" data-h="roof">${D.roofOpen?L("지붕 닫기","Close roof"):L("지붕 열기","Open roof")} (R)</button>`;
  if(D.role==="driver"&&D.id==="roadster"&&!document.body.classList.contains("touch"))h+=`<span>${L("Space 상승, Ctrl 부스트","Space to ascend, Ctrl to boost")} (${Math.round(D.alt)}m)</span>`;
  if(D.role==="driver"&&D.id==="drone")h+=`<span>${L("Space 상승, Ctrl 하강","Space to ascend, Ctrl to descend")} (${Math.round(D.alt)}m)</span>`;
  if(D.role==="passenger"&&D.id==="roadster"&&D.alt>.4)h+=`<span>▲ ${Math.round(D.alt)} m</span>`;
  if(D.shared&&s.seats>1){
    const n=D.shared.passengers.length,max=s.seats-1;
    h+=`<span>${L("동승 {s}명","Passengers {s}",n+"/"+max)}</span>`;
  }
  h+=`<span class="vh-condition">${L("내구도","Condition")} <b>${condition(D)}%</b></span>`;
  if(D.role==="passenger")h+=`<span>${L("동승석","Passenger")}</span><button type="button" data-h="off">${exitButton} (E)</button>`;
  else if(R.on){const c=R.c;const best=S.rec[c.id];h+=R.phase==="count"?`<span class="race">🏁 ${Math.max(1,Math.ceil(R.countT))}</span>`:`<span class="race">⏱ <b>${fmtT(R.t)}</b></span><span>체크 ${R.cp}/${c.cps.length}</span>${best?`<span>🏆 ${fmtT(best.best)}</span>`:""}`;h+=`<button type="button" data-h="stop">포기</button>`;}
  else{if(!D.alt&&!onRoad(D.x,D.z))h+=`<span>🌱 차도 밖</span>`;if(D.role==="driver"&&D.id!=="drone"&&ownRide()&&owned().length)h+='<button type="button" data-h="race">🏁</button>';h+=`<button type="button" data-h="off">${exitButton} (E)</button>`;}
  if(!D.on)h="";if(wanted.level)h+=`<span>🚨 ${"★".repeat(wanted.level)}${"☆".repeat(5-wanted.level)} ${wanted.searching?L("수색 중","Searching"):L("수배","Wanted")}</span>`;
  if(h!==hudKey){hudKey=h;el.innerHTML=h;}el.hidden=false;}

/* ───────── 멀티: 다른 플레이어 아바타에 탈것 붙이기 (net.js 루프에서 부름) ───────── */
const AVS=new Map();
function forgetAvatar(a){
  const e=AVS.get(a.id);if(!e)return;
  // 탈것 지오메트리와 재질은 makeMesh의 캐시가 소유한다.
  if(e.mesh)e.mesh.removeFromParent();
  if(a.body)a.body.visible=true;
  AVS.delete(a.id);
}
function avatar(a,dt){
  if(!a||!a.body)return;
  if(!a.root.visible||!a.c.online||a.c.inside){forgetAvatar(a);return;}
  let e=AVS.get(a.id);if(!e){e={mesh:null,code:0};AVS.set(a.id,e);}
  const code=a.r|0,id=BY_CODE[code];
  e.x=a.x;e.z=a.z;e.yaw=a.yaw;e.r=id?code:0;
  if(e.code!==code){if(e.mesh)e.mesh.removeFromParent();e.code=code;e.mesh=id?makeMesh(id):null;if(e.mesh){quadRider(e.mesh,true);a.root.add(e.mesh);}}
  a.body.visible=!e.mesh;
  // 월드 기준 자세(VehPose)를 구한 뒤 아바타 root 기준으로 옮긴다
  if(e.mesh){placeMesh(e.mesh,a.x,a.z,a.yaw,0);const rp=a.root.position;e.mesh.position.x-=rp.x;e.mesh.position.y-=rp.y;e.mesh.position.z-=rp.z;
    if(a.root.rotation.y)e.mesh.rotation.y-=a.root.rotation.y;}}
function netCode(){return D.on&&D.role==="driver"&&D.spec?D.spec.code:0;}

/* ───────── 저장 ───────── */
function collect(){return {v:2,own:JSON.parse(JSON.stringify(S.own)),sel:S.sel,upDay:S.upDay,rec:JSON.parse(JSON.stringify(S.rec)),rewDay:{...S.rewDay},rewAt:S.rewAt||0,tickets:S.tickets||0,tried:S.tried.slice(),roverReward:S.roverReward===true};}
function applyExt(o){clearWanted();if(G)window.VehicleEntry?.cancelBoarding(G.P.obj,true);const fin=(v,d)=>typeof v==="number"&&isFinite(v)?v:d;if(D.on)dismount(true);dropPark();stopSkids();window.CampusCars?.reset();
  S.own={};S.sel=null;S.upDay=-1;S.rec={};S.rewDay={};S.rewAt=0;S.tickets=0;S.tried=[];S.roverReward=false;
  if(o&&(o.v===1||o.v===2)){S.roverReward=o.roverReward===true;for(const [old,v] of Object.entries(o.own||{})){
    const k=modelId(old);if(!Object.hasOwn(shop,k)||!v||typeof v!=="object")continue;
    if(S.own[k]&&(!S.own[k].rent&&v.rent||S.own[k].paid>=fin(v.paid,0)&&!!S.own[k].rent===!!v.rent)){S.own[k].km+=Math.max(0,fin(v.km,0));continue;}
    S.own[k]={roof:!!v.roof,cheat:!!v.cheat,at:fin(v.at,0)|0,km:(S.own[k]?.km||0)+Math.max(0,fin(v.km,0)),paid:Math.max(0,fin(v.paid,0)),hp:condition(v)};if(fin(v.rent,0)>0)S.own[k].rent=fin(v.rent,0);}
    S.sel=S.own[modelId(o.sel)]?modelId(o.sel):null;S.upDay=fin(o.upDay,-1)|0;S.rewAt=Math.min(Date.now(),fin(o.rewAt,0));S.tickets=Math.max(0,fin(o.tickets,0)|0);if(Array.isArray(o.tried))S.tried=[...new Set(o.tried.map(modelId).filter(k=>ORDER.includes(k)))];
    for(const c of COURSES){const r=o.rec&&o.rec[c.id];if(r&&fin(r.best,0)>20&&(CAT[r.veh]||legacy[r.veh]))S.rec[c.id]={best:r.best,veh:modelId(r.veh),at:fin(r.at,0)};const d=o.rewDay&&o.rewDay[c.id];if(typeof d==="number")S.rewDay[c.id]=d;}}
  syncBtns();}
function regSave(){const RS=window.RPGSave;if(!RS||!RS.register){setTimeout(regSave,500);return;}RS.register("vehicles",{collect,apply:applyExt});}regSave();

/* ───────── 훅: 프레임, 힌트, 그리기 ───────── */
const MINE={frame(rdt){if(!G)return;try{stepWanted(rdt);if(G.speed>0){stepBounce(rdt);moveSkids(rdt);stepCoasts(rdt);}window.VehicleEntry?.step(rdt);if(D.on){if(D.role==="passenger")followPassenger();else if(!window.VehicleEntry?.boarding(G.P.obj)&&!window.VehicleEntry?.seatBusy(D.mesh))drive(rdt);}if(R.on)raceTick(rdt);else{hudAcc+=rdt;if(hudAcc>0.25){hudAcc=0;hud();}}}catch(e){console.warn("Vehicles frame",e);}},
  hint(h){if(R.on&&document.body.classList.contains("phone"))return undefined;if(R.on)return `🏁 ${R.c.name}, <kbd>W</kbd>/<kbd>S</kbd> 가속, 브레이크, <kbd>A</kbd>/<kbd>D</kbd> 조향, <kbd>Esc</kbd> 포기`;
    const park=selectedPark();if(park&&!park.coast&&G&&Math.hypot(park.x-G.P.x,park.z-G.P.z)<8&&!G.P.inside)return h||`${CAT[park.id].icon} 내 탈것, <kbd>V</kbd>로 타기`;return undefined;}};
const prevD=Object.getOwnPropertyDescriptor(window,"RPG");let baseVal=window.RPG||{};
const getBase=()=>prevD&&prevD.get?prevD.get():baseVal;
function compose(k){const b=getBase()[k];const mine=MINE[k];if(!mine)return b;
  return function(...a){let r;if(b){try{r=b(...a);}catch(e){console.warn("RPG "+k,e);}}
    if(k==="hint"){const h=r!==undefined?r:a[0];let r2;try{r2=mine(h);}catch(e){}return r2!==undefined?r2:r;}
    try{mine(...a);}catch(e){console.warn("Vehicles "+k,e);}return r;};}
const px=new Proxy({},{get(t,k){return k in MINE?compose(k):getBase()[k];},set(t,k,v){getBase()[k]=v;return true;},has(t,k){return k in MINE||k in getBase();}});
try{Object.defineProperty(window,"RPG",{configurable:true,get(){return px;},set(v){if(prevD&&prevD.set)prevD.set(v);else baseVal=v||{};}});}catch(e){}

function init(g){G=g;buildUI();
  const r=G.renderer;if(r&&!r.__vhHook){r.__vhHook=1;const orig=r.render.bind(r);let lt=performance.now();
    r.render=function(sc,cam){const now=performance.now(),dt=Math.min(0.1,(now-lt)/1000);lt=now;let hid=false;
      if(cam===G.camera){
        if(D.on||window.VehicleEntry?.pulling(G.P.obj))G.P.obj.visible=false;
        if(window.VehicleEntry?.camera(cam,G,G.P.obj)){
          CAM.init=true;CAM.x=cam.position.x;CAM.y=cam.position.y;CAM.z=cam.position.z;CAM.yaw=D.yaw;
          CAM.tx=G.P.x;CAM.ty=G.P.obj.position.y+1;CAM.tz=G.P.z;
        }else if(D.on)camStep(cam,dt);else CAM.init=false;if(R.on){hideForRace();hid=true;}}
      const bumped=cam===G.camera&&bounces.size>0;if(bumped)beginBouncePose();
      try{return orig(sc,cam);}finally{if(bumped)endBouncePose();if(hid)unhide();}};}
  setInterval(()=>{if(!G)return;try{upkeepTick();rentTick();parkTick();syncBtns();}catch(e){console.warn("Vehicles tick",e);}},1000);}
const wait=setInterval(()=>{const g=window.__g;if(g&&g.P&&g.D&&g.scene&&g.renderer&&window.THREE){clearInterval(wait);init(g);}},250);

window.Vehicles={sharedReady:()=>!!G,restyle,_drone(x,z){if(D.on&&D.id==="drone"){D.x=x;D.z=z;D.v=0;}},droneReady,coastClearance,coastingCars:()=>coasting.values(),reportWanted,patrolContact,wanted:()=>({level:wanted.level,searching:wanted.searching,units:window.FleetTransit?.status().units||0}),CAT,condition,paintCondition,bumpBody,repair,networkImpact,setCondition,open,openRace,actionLabel,seatLabel,enterSharedWorld,sharedModel,sharedPillion,transition,sharedPlace,rememberCondition,sharedCorrection,sharedSeat,showPull,ejectNPC,pulling:body=>!!window.VehicleEntry?.pulling(body),nearby,toggleNearby,toggle,summon,dismount,driving:()=>D.on&&D.role==="driver",riding:()=>D.on,setCockpit:v=>toggleCockpit(v),cockpit:()=>!!cockpit?.on,roverRewardStatus,claimRoverReward,buy,sell,rent,giveBack,rentLeft,owned,startRace,stopRace,courses,records,netCode,avatar,forgetAvatar,wantsV,resale,
  state:()=>({on:D.on,hp:D.on?condition(D):null,role:D.role||null,id:D.id,alt:D.alt||0,thrust:D.thrust||0,boost:!!D.boost,roof:!!D.roofOpen,cockpit:!!cockpit?.on,source:D.source,x:D.x,z:D.z,yaw:D.yaw,v:D.v,kmh:Math.round(Math.abs(D.v)*KMH),pitch:D.pitch,onRoad:D.on?onRoad(D.x,D.z):null,park:parkState(),
    race:R.on?{course:R.c.id,phase:R.phase,t:R.t,cp:R.cp,n:R.c.cps.length}:null,own:owned()}),
  setGhost:(cid,g)=>{GOV=cid&&g?{cid,g}:null;},ghostOf:cid=>GHOST[cid]||null,
  _S:S,_D:D,_R:R,_keys:KS};
})();
