/* 내 탈것, 레이싱 (vehicles.js) — window.Vehicles
   돈을 많이 모으면 오토바이, 차를 사서(가상 상점 '관악 중고 탈것 상회') 차도를 직접 달리고, 차가 있으면 '캠퍼스 도로 폐쇄 이벤트' 레이싱에 나간다.
   이름은 모두 지어낸 것(실제 브랜드, 로고, 인물 없음). 모델은 절차적 로우폴리(탈것 하나 = 메시 1개, 재질 1개 공유).

   ── 가격 근거 (balance.js) ──
   하루 돈 상한 합계 = 소품 5,000 + 대화 6,000 + 사건 15,000 + 부탁 40,000 + 공부 10,000 + 일 60,000 + 탐험 20,000 + 전투 20,000 + 멀티 12,000 + 하루 25,000 + 기타 20,000
                     = 233,000원/게임일(소프트 상한, 넘으면 20%).
   정상 플레이는 모든 종류를 다 채우지 않으므로 상한 합계의 약 1/4 ≈ 58,000원을 벌고, 생활비(학부 6,000), 식비(학식 5,000×1~2) ≈ 13,000원을 써서
   하루 순저축 ≈ 45,000원으로 본다. 탈것 유지비가 붙으면 그만큼 더 늦어진다.
     관악모터스 스쿠터 50   320,000원 ≈ 7일(약 1주)
     샤로수 클래식 바이크   850,000원 ≈ 19일(2~3주, 스쿠터 유지비 포함)
     중고 경차 '봉천 미니' 2,000,000원 ≈ 44일(1~2개월)
     교수님 세단           6,500,000원 ≈ 144일(약 5개월)
     (상한을 매일 다 채우는 극단적 파밍 227,000원/일이어도 1.4일, 3.7일, 8.8일, 29일)
     gigs.js(캠퍼스 알바, 배달, 장학금)를 성실히 하면 하루 +100,000~130,000원(Balance "gig" 상한 130,000) → 약 155,000원/일:
     스쿠터 2일, 클래식 6일, 경차 13일, 세단 42일(6주). 상점 카드에 두 추정치를 같이 보여 준다.
   사딸라 스페셜: 가끔 정문 앞에 오는 '중고 오토바이 아저씨'와 흥정해서 4달러(= 5,400원)에 산다. 캐릭터당 한 번(팔아도 다시 못 삼). 성능은 가장 낮고 시동이 가끔 꺼진다.

   ── 빌리기 (건의함 2026-11-29 "차가 너무 비싸요, 렌트해서 타 보고 싶어요") ──
   상회 카드에서 상점 탈것을 게임 2시간(실제 20분) 빌린다. 한 번에 한 대, 요금은 CAT.rent(정상 플레이 하루 저축의 1/15~5/6),
   주유비와 주차 단속은 내 차와 같고 보험, 주차 정기권, 감가는 없다. S.own[id].rent = 반납 시각(G.t, 게임 분).
   빌린 차로 레이싱도 나갈 수 있다. 시간이 다 되면 운전 중이면 5분 더 주고(레이스 중엔 끝날 때까지) 내려서 반납한다.

   ── 유지비 ──
   게임 하루가 바뀔 때 가진 탈것마다 보험, 주차 정기권(스쿠터 1,200, 바이크 2,000, 경차 4,000, 세단 9,000, 사딸라 300),
   달린 거리 1km마다 주유비(30~180원). 차도, 주차장이 아닌 곳에 세워 두고 멀리 가면 캠퍼스 주차 단속(웃긴 딱지, 2,000~4,000원).
   팔면 감가: 값 × max(0.3, 0.7 − 하루 1% − 1km당 0.4%). 사딸라는 고물상 1,000원.

   ── 조작 ──
   V(또는 HUD 🚗) : 차도 근처에서 소환, 탑승 / 타고 있으면 내리기(그 자리에 주차). Shift+V는 원래대로 옷장.
   W/↑ 가속, S/↓ 브레이크, 후진, A/D 조향, Space 핸드브레이크. 휴대폰은 조이스틱(위 가속, 좌우 조향).
   평소 주행은 캠퍼스 제한속도(화면 30km/h)로 묶인다. 빠르게 달리는 건 통제된 레이싱 코스에서만.
   차도를 벗어나면 느려지고(인도는 더 느림), 언덕은 지형(Roads.groundHeight)을 따라 앞뒤, 좌우로 기운다.
   사람(NPC, 플레이어, 고양이) 앞에서는 자동으로 제동한다. 차끼리 부딪히면 질량과 상대속도에 따라 양쪽에 충격과 손상을 적용한다.
   벽과 차량 충돌은 내구도와 탑승자 체력에 영향을 준다. 체력이 바닥나면 vitals.js에서 과로 상태로 전환한다.

   ── 레이싱 ──
   탈것을 가진 사람만. 코스 3개(본체 셔틀 순환로 busPts 위): 정문→공대 언덕 힐클라임, 순환도로 한 바퀴, 기숙사 다운힐.
   출발선, 카운트다운, 체크포인트 링, 랩 타임, 고스트(내 최고 기록 재생). 레이스 중엔 코스 근처 NPC, 차량, 셔틀을 숨긴다(비켜 줌).
   기록은 저장(ext.vehicles), 고스트는 localStorage gwanak.vehghost.v1. 순위판은 로컬 기록(서버 수정 없이).
   보상: 코스마다 게임 하루 한 번, 실제 3분 간격, Balance.grant('event', 'race:코스')로 하루 상한을 지킨다.

   ── 멀티 ──
   net-rides.js와 월드 서버가 채널별 차량 하나에 운전자와 동승자를 연결한다. E로 운전석을 차지하고 Shift+E로 동승한다.
   공유 좌석을 지원하기 전 버전과는 기존 위치 메시지의 탈것 번호 r로 운전 모습을 표시한다.

   API window.Vehicles = { open(), openRace(), toggle(), summon(id?), dismount(), driving(), state(), buy(id), sell(id), owned(),
     startRace(courseId), stopRace(), courses(), records(), netCode(), avatar(a,dt), wantsV(e), uncle(), CAT, _S } */
(function(){
"use strict";
if(window.Vehicles)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pk=a=>a[Math.floor(Math.random()*a.length)];
const won=n=>Math.round(n).toLocaleString()+"원";
const KMH=1.2;              // 화면 속도 = m/s × 1.2 (걷기 8m/s 기준 게임 축척)
const DAILY_SAVE=45000;     // 정상 플레이 하루 순저축 추정(위 주석)
const RENT_MIN=120;         // 빌리는 시간: 게임 2시간 = 실제 20분
const L=(k,e,...a)=>{let s=window.I18N&&I18N.L?I18N.L(k,e):k;if(a.length){let i=0;s=s.replace(/\{[s#]\}/g,()=>a[i]==null?"":String(a[i++]));}return s;};
const num=n=>Math.round(n).toLocaleString();

/* ───────── 카탈로그 ───────── */
const CAT={
  sadalla:{name:"사딸라 스페셜",icon:"🛵",kind:"moto",price:5400,code:6,len:1.9,wid:0.8,acc:4.5,brake:9,vFree:15,vRace:21,hill:1.4,steer:0.6,wb:1.3,upkeep:300,fuel:20,hidden:true,
    desc:"정문 앞 중고 오토바이 아저씨에게 4달러에 산 전설의 고물. 느리고 시동이 가끔 꺼지고 연기가 퐁퐁 난다."},
  scooter:{name:"관악모터스 스쿠터 50",icon:"🛵",kind:"moto",price:320000,rent:3000,code:2,len:1.8,wid:0.75,acc:7,brake:10,vFree:21,vRace:27,hill:1.1,steer:0.62,wb:1.25,upkeep:1200,fuel:30,
    desc:"50cc 입문용. 언덕에서 숨이 차지만 학관 앞 골목도 쏙쏙."},
  classic:{name:"샤로수 클래식 바이크",icon:"🏍️",kind:"moto",price:850000,rent:7000,code:3,len:2.1,wid:0.8,acc:11,brake:12,vFree:25,vRace:38,hill:0.8,steer:0.56,wb:1.45,upkeep:2000,fuel:60,
    desc:"동그란 헤드라이트의 클래식. 공대 언덕도 거뜬하다."},
  kei:{name:"중고 경차 '봉천 미니'",icon:"🚙",kind:"car",price:2000000,rent:15000,code:4,len:3.6,wid:1.6,acc:8,brake:11,vFree:25,vRace:34,hill:0.9,steer:0.52,wb:2.4,upkeep:4000,fuel:90,
    desc:"주인이 세 번 바뀐 민트색 경차. 주차가 쉽고 비 와도 안 젖는다."},
  sedan:{name:"교수님 세단",icon:"🚘",kind:"car",price:6500000,rent:39000,code:5,len:4.8,wid:1.85,acc:10,brake:13,vFree:25,vRace:42,hill:0.6,steer:0.46,wb:2.9,upkeep:9000,fuel:180,
    desc:"정년 퇴임하신 (가상의) 교수님이 내놓은 짙은 남색 세단. 조용하고 묵직하다."}};
const ORDER=["scooter","classic","kei","sedan"];
const BY_CODE={};for(const [k,v] of Object.entries(CAT))BY_CODE[v.code]=k;

/* ───────── 상태 ───────── */
// 저장(ext.vehicles): own{id:{at,km,paid}}, sel, sadalla(한 번 산 적 있음), upDay, rec{course:{best,veh,at}}, rewDay{course:day}, rewAt, tickets
const S={v:1,own:{},sel:null,sadalla:false,upDay:-1,rec:{},rewDay:{},rewAt:0,tickets:0,tried:[]};
let GOV=null;/* 도전장(duel.js)이 잠시 끼워 넣는 남의 고스트 {cid,g} */const GH_KEY="gwanak.vehghost.v1";let GHOST={};try{GHOST=JSON.parse(localStorage.getItem(GH_KEY)||"{}")||{};}catch(_){GHOST={};}
const saveGhost=()=>{try{localStorage.setItem(GH_KEY,JSON.stringify(GHOST));}catch(_){}};
let G=null;
const D={on:false,id:null,source:null,campus:null,spec:null,x:0,z:0,yaw:0,v:0,steer:0,mesh:null,pitch:0,roll:0,stallT:0,nextStall:40,fuelAcc:0,kmAcc:0,smokeT:0,msg:{}};
const rides=()=>window.__net?.rides;
const ownKey=id=>rides()?.ownId(id);
const ownRide=()=>!D.campus&&(!D.shared||D.shared.id===ownKey(D.id));
const carType=car=>Object.hasOwn(CAT,car.model)?car.model:/hatchback/i.test(car.model)?"kei":"sedan";
let PARK=null;   // {id,x,z,yaw,t0,ticket}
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
function mass(model){
  if(/bus|shuttle/i.test(model))return 7.2;
  if(/moto|scooter|classic|sadalla/i.test(model))return .25;
  if(/suv|van|wagon|truck/i.test(model))return 1.98;
  return /compact|hatch|kei/i.test(model)?.98:1.48;
}
const finishes=new WeakMap();
let burned,smokeShape,smokeMat;
function paintCondition(mesh,hp){
  if(!mesh)return;
  const stage=hp<=0?3:hp<=35?2:hp<=70?1:0,old=finishes.get(mesh);
  if(stage===(old?.stage||0))return;
  if(old){
    for(const [part,geometry,material] of old.parts){
      part.geometry.dispose();part.geometry=geometry;part.material=material;
    }
    if(old.smoke){old.smoke.removeFromParent();old.smoke.dispose();}
    finishes.delete(mesh);
  }
  if(!stage)return;
  // Deform a private copy in body coordinates so the bonnet, glass and lamps
  // stay together. Parked instances, dealership models and other players can share the originals.
  mesh.updateWorldMatrix(true,true);
  const parts=[],frame=mesh.matrixWorld.clone().invert(),box=new THREE.Box3(),local=new THREE.Box3();
  const point=new THREE.Vector3(),toBody=new THREE.Matrix4(),fromBody=new THREE.Matrix4();
  mesh.traverse(part=>{
    if(!part.isMesh||part.isInstancedMesh||part.userData.pillion||!part.geometry?.attributes.position)return;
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
  if(!car||condition(shared||car)>=100||D.on)return false;
  function complete(){
    car.hp=100;
    if(PARK?.id===id)paintCondition(PARK.mesh,100);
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
    recoil(vx,vz);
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

/* ───────── 모델(절차적 로우폴리, 메시 1개) ───────── */
let MAT=null,GMAT=null;
function mats(){if(!MAT){MAT=new THREE.MeshLambertMaterial({vertexColors:true});GMAT=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.32,depthWrite:false});}}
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
const GEO={};
function buildGeo(id){if(GEO[id])return GEO[id];const p=[],K="#1d2227",GL="#2f3e4c",LT="#fff4c4",RD="#c0392b",CH="#c8d0d6";
  const wheels=(xs,zs,r,w)=>{for(const z of zs)for(const x of xs){
    p.push(geoCyl("#151515",x,r,z,r,w,12));
    // 허브의 안쪽 면과 둘레는 타이어 속에 있다. 바깥 면만 남긴다.
    const side=Math.sign(x),hub=new THREE.CircleGeometry(r*.5,8);
    hub.rotateY(side*Math.PI/2);hub.translate(x+side*w*.53,r,z);p.push([hub,"#9aa3aa"]);
  }};
  if(id==="kei"){const c="#7fd1c0";p.push(geoBox(c,0,0.62,0,1.58,0.62,3.5),geoBox(c,0,1.25,-0.25,1.5,0.7,2.3),geoBox(GL,0,1.28,-0.25,1.53,0.48,2.0),geoBox(GL,0,1.25,0.92,1.36,0.5,0.06,-0.35),
      geoBox("#e9ecef",0,0.36,0,1.62,0.14,3.56),geoBox(LT,0.55,0.72,1.76,0.3,0.16,0.03),geoBox(LT,-0.55,0.72,1.76,0.3,0.16,0.03),geoBox(RD,0.6,0.75,-1.76,0.22,0.2,0.03),geoBox(RD,-0.6,0.75,-1.76,0.22,0.2,0.03),
      geoBox("#f3f3f3",0,0.55,1.77,0.5,0.14,0.02));wheels([0.72,-0.72],[1.15,-1.15],0.3,0.22);}
  else if(id==="sedan"){const c="#1f2a44";p.push(geoBox(c,0,0.6,0,1.84,0.58,4.75),geoBox(c,0,1.12,-0.3,1.66,0.5,2.5),geoBox(GL,0,1.14,-0.3,1.69,0.36,2.2),geoBox(GL,0,1.1,0.98,1.5,0.42,0.06,-0.6),geoBox(GL,0,1.1,-1.58,1.5,0.4,0.06,0.6),
      geoBox(CH,0,0.62,2.39,1.0,0.22,0.03),geoBox(LT,0.68,0.66,2.38,0.34,0.12,0.03),geoBox(LT,-0.68,0.66,2.38,0.34,0.12,0.03),geoBox(RD,0.7,0.7,-2.38,0.36,0.12,0.03),geoBox(RD,-0.7,0.7,-2.38,0.36,0.12,0.03),
      geoBox(CH,0,0.34,0,1.88,0.06,4.78),geoBox("#f3f3f3",0,0.45,-2.39,0.5,0.14,0.02));wheels([0.84,-0.84],[1.55,-1.5],0.34,0.24);}
  else if(id==="classic"){const c="#7b2d26";p.push(geoBox(c,0,0.82,0.15,0.34,0.26,0.6),geoBox("#3a3f45",0,0.55,0.05,0.34,0.34,0.5),geoBox(K,0,0.88,-0.35,0.3,0.1,0.6),geoBox(CH,0,0.5,-0.55,0.08,0.08,0.7),
      geoBox(CH,0,0.75,0.75,0.06,0.6,0.06,-0.4),geoBox(K,0,1.05,0.78,0.7,0.05,0.05),geoCyl(LT,0,0.95,0.88,0.11,0.08,10),geoBox(c,0,0.7,-0.85,0.22,0.06,0.35));
    for(const z of [0.72,-0.72])p.push(geoCyl("#151515",0,0.33,z,0.33,0.13,14),geoCyl(CH,0,0.33,z,0.14,0.15,8));rider(p,0.85,-0.3,"#d94b3d");}
  else{const c=id==="sadalla"?"#8a6d3b":"#e8eef2",c2=id==="sadalla"?"#5b4a2e":"#5ec2b7";
    p.push(geoBox(c,0,0.48,0.05,0.34,0.3,1.15),geoBox(c,0,0.9,0.58,0.32,0.62,0.14,-0.2),geoBox(K,0,1.22,0.64,0.68,0.05,0.05),geoBox(K,0,0.72,-0.25,0.32,0.12,0.6),geoBox(c2,0,0.62,0.66,0.36,0.2,0.2),geoCyl(LT,0,1.0,0.68,0.08,0.06,8));
    if(id==="sadalla")p.push(geoBox("#6e5a33",0,0.95,-0.62,0.46,0.34,0.4),geoBox("#b7462f",0.17,0.5,0.3,0.05,0.18,0.3),geoBox("#c9c1a6",-0.17,0.45,-0.2,0.05,0.14,0.22),geoCyl("#555",0.12,0.32,-0.62,0.05,0.4,6));
    for(const z of [0.6,-0.58])p.push(geoCyl("#151515",0,0.24,z,0.24,0.12,12),geoCyl("#9aa3aa",0,0.24,z,0.1,0.13,8));rider(p,0.75,-0.18,id==="sadalla"?"#d8c96a":"#f2f2f2");}
  return GEO[id]=merge(p);}
function makeMesh(id,ghost){mats();const m=new THREE.Mesh(buildGeo(id),ghost?GMAT:MAT);m.castShadow=!ghost;m.rotation.order="YXZ";m.name=ghost?"veh-ghost":"veh-"+id;m.userData.vid=id;return m;}

/* 사딸라 연기: Points 하나 */
let SMOKE=null;const SM_N=14,smk=[];
function smokeObj(){if(SMOKE)return SMOKE;const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(new Float32Array(SM_N*3),3));
  SMOKE=new THREE.Points(g,new THREE.PointsMaterial({color:"#b9b6ae",size:0.9,transparent:true,opacity:0.55,depthWrite:false}));SMOKE.frustumCulled=false;SMOKE.visible=false;G.scene.add(SMOKE);
  for(let i=0;i<SM_N;i++)smk.push({x:0,y:-999,z:0,life:0});return SMOKE;}
function smokeStep(dt,emit,x,y,z){const o=smokeObj();if(emit){D.smokeT-=dt;if(D.smokeT<=0){D.smokeT=D.stallT>0?0.06:0.18;const s=smk.find(q=>q.life<=0)||smk[0];s.x=x;s.y=y;s.z=z;s.life=1.4;}}
  let any=false;const a=o.geometry.attributes.position;for(let i=0;i<SM_N;i++){const s=smk[i];if(s.life>0){s.life-=dt;s.y+=dt*1.1;s.x+=dt*0.2;any=true;}a.setXYZ(i,s.x,s.life>0?s.y:-999,s.z);}a.needsUpdate=true;o.visible=any;}

/* ───────── 소환, 탑승, 주차 ───────── */
function findRoadSpot(x,z){if(!hasRoads())return G.buildingAt(x,z)?null:[x,z];
  for(let r=0;r<=15;r+=1.5){const n=r?Math.max(8,Math.round(r*3)):1;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
    if(Roads.isRoad(px,pz)&&!Roads.isSidewalk(px,pz)&&!G.buildingAt(px,pz)&&!G.buildingAt(px+2,pz)&&!G.buildingAt(px-2,pz)&&!G.buildingAt(px,pz+2)&&!G.buildingAt(px,pz-2))return [px,pz];}}return null;}
function roadYaw(x,z,pref){let yaw=pref;try{const r=hasRoads()&&Roads.roadAt(x,z);if(r){yaw=Math.atan2(r.tx,r.tz);let d=yaw-pref;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;if(Math.abs(d)>Math.PI/2)yaw+=Math.PI;}}catch(_){}return yaw;}
function canDrive(){const P=G.P;if(!started()){toast("게임을 시작한 뒤에 탈 수 있어요");return false;}
  if(P.role==="cat"||(window.__rpg&&/^(cat|duck)$/.test(__rpg.role))){toast("앞발로는 운전대가 안 잡혀요. 냥.");return false;}
  if(P.inside){toast("건물 안에서는 탈것을 부를 수 없어요");return false;}if(P.riding){toast("셔틀에서 내린 뒤에 불러 주세요");return false;}
  if(window.Taxi&&Taxi.riding&&Taxi.riding()){toast("택시에서 내린 뒤에 불러 주세요");return false;}if(G.SM&&G.SM.on)return false;return true;}
function pickId(id){if(id&&S.own[id])return id;if(S.sel&&S.own[S.sel])return S.sel;const o=owned();if(!o.length)return null;return o.sort((a,b)=>CAT[b].price-CAT[a].price)[0];}
function summon(id){if(!G)return false;if(D.on)return true;if(!canDrive())return false;id=pickId(id);
  if(!id){toast("탈것이 없어요. 🚗 메뉴의 '관악 중고 탈것 상회'에서 살 수 있어요");return false;}
  const P=G.P;
  const online=rides()?.enabled(),existing=online&&rides().get(ownKey(id));
  if(existing&&(existing.driver||existing.passengers?.length)){toast(L("이미 사람이 타고 있어요.","Someone is already in this vehicle."));return false;}
  if(condition(existing||S.own[id])<=0){toast(L("차고에서 먼저 수리해 주세요.","Repair this vehicle in the garage first."));return false;}
  const parked=existing||(PARK?.id===id&&PARK);
  const close=parked&&Math.hypot(parked.x-P.x,parked.z-P.z)<(online?7:10);
  const sp=close?[parked.x,parked.z]:findRoadSpot(P.x,P.z);
  if(!sp){toast("🚗 차도 가까이(15m 안)에서만 부를 수 있어요, 인도, 건물 안, 잔디에는 세울 수 없어요");return false;}
  const yaw=close?parked.yaw:roadYaw(sp[0],sp[1],P.yaw);
  if(online)return rides().request(existing&&!close?"summon":"drive",{id:ownKey(id),source:"owned",kind:CAT[id].kind,model:id,x:sp[0],z:sp[1],yaw,hp:condition(existing||S.own[id])});
  return mount(id,sp[0],sp[1],yaw);}
function trafficName(model){
  if(/hatchback/.test(model))return L("해치백","Hatchback");
  if(/wagon/.test(model))return L("왜건","Wagon");
  if(/suv/i.test(model))return L("SUV","SUV");
  if(/van/.test(model))return L("승합차","Van");
  return L("승용차","Sedan");
}
function mount(id,x,z,yaw,car=null,shared=null,sharedMesh=null,role="driver"){const P=G.P;
  const hp=condition(shared||car||S.own[id]);if(hp<=0)return false;
  const mesh=sharedMesh||(car?CampusCars.claim(car):makeMesh(id));if(!mesh)return false;
  if(!car&&(!shared||shared.id===ownKey(id))){dropPark();S.sel=id;}
  window.Move?.ride?.(false);window.Move?.autorun?.(false);
  const spec=car?{...CAT[id],name:trafficName(car.model)}:CAT[id];
  if(car){
    // Measure the actual model before placing it in its driving pose.
    mesh.position.set(0,0,0);mesh.rotation.set(0,0,0);mesh.updateMatrixWorld(true);
    const size=new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3());
    if(size.x>0&&size.z>0){spec.wid=clamp(size.x,1.35,2.6);spec.len=clamp(size.z,2.8,6);}
  }
  Object.assign(D,{on:true,id,spec,role,shared,source:shared?.source??car?.source??null,campus:car,x,z,yaw,hp,sideV:0,spin:0,v:shared?.v||0,steer:0,mesh,stallT:0,noFuel:false,fuelAcc:0,nextStall:30+Math.random()*40});
  mesh.userData.vid=id;mesh.visible=true;delete mesh.userData.vp;
  if(mesh.parent!==G.scene)G.scene.add(mesh);placeMesh(mesh,x,z,yaw,0);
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
    const y=G.standingHeight(px,pz);if(Math.abs(y-height)>1.15)return false;height=y;
  }
  return true;
}
function nearby(){
  const P=G?.P;
  if(!P||!started()||D.on||P.inside||P.riding||G.SM?.on||window.Taxi?.riding()||
    window.Vitals?.fainting?.()||/^(cat|duck)$/.test(window.__rpg?.role)||!window.CampusCars)return null;
  const foot=G.standingHeight(P.x,P.z);let best=null,dist=3.05;
  const net=rides(),other=net?.enabled()&&net.nearby(P.x,P.z);
  const candidates=CampusCars.candidates(P.x,P.z,6);
  for(const c of (other?[other,...candidates]:candidates)){
    if(condition(c)<=0||Math.abs(c.v||0)>4&&c.driver)continue;
    const yaw=c.ry??c.yaw;
    if(Math.abs((c.y??foot)-foot)>1.7)continue;
    for(const side of [-1,1]){
      const [x,z]=localPoint(c.x,c.z,yaw,side*1.10,.28),d=Math.hypot(x-P.x,z-P.z);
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
  const poses=[[preferred*off,.3],[-preferred*off,.3],[off,-.9],[-off,-.9],[0,end],[0,-end]];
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
  if(rides()?.enabled()){
    const known=rides().get(c.id);
    if(passenger&&!known?.driver)return false;
    const car=known||{id:CampusCars.id(c),source,model:c.model,kind:CAT[type].kind,x:c.x,z:c.z,yaw:c.ry,hp:condition(c)};
    rides().request(passenger?"ride":known?.driver?"take":"drive",car);return true;
  }
  if(passenger)return false;
  if(!mount(type,c.x,c.z,c.ry,c))return false;
  if(source==="traffic")ejectNPC({x:c.x,z:c.z,yaw:c.ry,model:c.model},D.mesh,G.P.obj);
  toast(source==="traffic"?L("🚘 운전대를 넘겨받았어요.","🚘 You took the wheel."):L("🚘 주차된 차에 탔어요.","🚘 You got into the parked car."));return true;
}
function enterSharedWorld(){
  if(D.on&&!D.shared)dismount(true);
  dropPark();stopSkids();window.CampusCars?.reset();
}
function sharedModel(car){return makeMesh(carType(car));}
let pillionGeometry=null;
const pillions=new WeakMap();
function sharedPillion(mesh,car){
  if(!mesh)return;
  const seat=pillions.get(mesh),occupied=car?.kind==="moto"&&car.passengers.length>0;
  if(!occupied){if(seat){seat.removeFromParent();pillions.delete(mesh);}return;}
  if(seat)return;
  if(!pillionGeometry){const parts=[];rider(parts,.79,-.83,"#8ac3b2");pillionGeometry=merge(parts);}
  mats();const person=new THREE.Mesh(pillionGeometry,MAT);
  person.name="vehicle-pillion";person.userData.pillion=true;person.castShadow=true;
  mesh.add(person);pillions.set(mesh,person);
}
function sharedPlace(mesh,car){mesh.userData.vid=carType(car);placeMesh(mesh,car.x,car.z,car.yaw,0);}
function rememberCondition(car){
  if(car.source==="owned"&&car.id===ownKey(car.model)&&S.own[car.model])
    S.own[car.model].hp=condition(car);
}
function sharedCorrection(car){
  if(!D.on||D.role!=="driver"||D.shared?.id!==car.id)return;
  D.x=G.P.x=car.x;D.z=G.P.z=car.z;D.yaw=G.P.yaw=car.yaw;D.v=car.v;
  D.sideV=0;D.spin=0;D.steer=0;sharedPlace(D.mesh,car);CAM.init=false;
}
function sharedSeat(role,car,mesh,reason,newBody){
  if(!G)return;
  if(!role){
    if(!D.on||!D.shared||D.shared.id!==car.id)return;
    const expelled=reason==="take"&&D.role==="driver";
    const dest=landing(expelled?-1:1);
    finishExit(true,dest);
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
  toast(role==="passenger"?L("동승했어요. E로 내릴 수 있어요.","You're riding along. Press E to get out."):L("운전석에 탔어요.","You're in the driver's seat."));
}
function followPassenger(){const c=rides()?.mine()?.car;if(!c||c.id!==D.shared?.id)return;
  if(G.P.inside||G.P.riding||window.Vitals?.fainting?.()){dismount(true);return;}
  D.x=G.P.x=c.x;D.z=G.P.z=c.z;D.yaw=G.P.yaw=c.yaw;D.v=c.v;D.hp=c.hp;
}
function showPull(car,body,side,target,newBody){
  if(!target)return;
  const offset=(target.x-car.x)*Math.cos(car.yaw)-(target.z-car.z)*Math.sin(car.yaw);
  window.VehicleEntry?.start(G,car,body,Math.sign(offset)||side,target,newBody);
}
function ejectNPC(car,mesh,newBody){
  if(!G||!mesh)return;
  const width=CAT[carType(car)].wid/2+1.1;
  for(const side of [-1,1]){
    const [x,z]=localPoint(car.x,car.z,car.yaw,side*width,.2);
    if(doorPath(car.x,car.z,x,z,mesh.position.y)){
      showPull(car,null,side,{x,z},newBody);return;
    }
  }
  const [dx,dz]=localPoint(car.x,car.z,car.yaw,-width,.2),[x,z]=G.freeSpot(dx,dz,car.x,car.z);
  showPull(car,null,-1,{x,z},newBody);
}
function dismount(force){if(!D.on)return false;
  const dest=landing();
  if(!dest&&!force){toast(L("차 옆에 내릴 공간이 필요해요.","Leave room beside the vehicle to get out."));return true;}
  if(D.shared){
    rides()?.request("leave",D.shared);
    if(!force)return true;
  }
  return finishExit(force,dest);
}
function finishExit(force,dest){
  window.VehicleEntry?.cancelBoarding(G.P.obj);
  const P=G.P,s=D.spec,car=D.campus,shared=D.shared;
  if(R.on)stopRace(true);
  const [px,pz]=dest||G.freeSpot(D.x,D.z,D.x+1,D.z);
  if(!shared&&car)CampusCars.leave(car,D.x,D.z,D.yaw);
  else if(!shared)PARK={id:D.id,x:D.x,z:D.z,yaw:D.yaw,t0:G.t,ticket:false,mesh:D.mesh};
  D.on=false;D.shared=null;D.role=null;D.mesh=null;D.source=null;D.campus=null;D.v=0;D.steer=0;
  if(!P.inside&&!P.riding&&(!force||Math.hypot(P.x-D.x,P.z-D.z)<5)){P.x=px;P.z=pz;P.mt=null;P.route=[];P.mtB=null;}
  if(P.obj&&!P.inside&&!P.riding)P.obj.visible=true;
  if(!force&&!shared)toast(car?L("🚘 내렸어요. 이 자리에서 다시 탈 수 있어요.","🚘 You got out. The car will stay here."):`${s.icon} 내렸어요, 세워 둔 곳 근처에서 V로 다시 타요${inParking(PARK.x,PARK.z)?" (주차장 ✓)":", 주차장이 아니면 단속될 수 있어요"}`);
  hud();syncBtns();return true;
}
function dropPark(){if(PARK&&PARK.mesh){paintCondition(PARK.mesh,100);G.scene.remove(PARK.mesh);}PARK=null;}
function toggle(){if(D.on)dismount();else summon();}
const PSPEC={};
function poseSpec(id,walk){const k=id+(walk?"w":"");if(PSPEC[k])return PSPEC[k];const s=CAT[id],car=s.kind==="car";
  return PSPEC[k]={wb:s.wb,tr:car?s.wid*0.85:0.2,y0:0,rate:car?8:9,rk:car?1:0,pmax:0.4,walk:!!walk};}
// 언덕 자세: VehPose.pose(앞뒤, 좌우 바퀴 노면 높이로 pitch, roll, 연석 흡수). 오토바이는 그 위에 조향 기울기만 더한다
function placeMesh(m,x,z,yaw,leanExtra){const id=m.userData.vid,s=CAT[id];const V=VP();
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
function parkTick(){if(!PARK||!PARK.mesh)return;const P=G.P;const h=G.hourOf();const mins=G.t-PARK.t0;
  if(!PARK.ticket&&mins>25&&h>=8&&h<21&&!inParking(PARK.x,PARK.z)&&Math.hypot(P.x-PARK.x,P.z-PARK.z)>40&&!isPres()){PARK.ticket=true;const s=CAT[PARK.id];const fine=s.kind==="car"?4000:2000;
    const got=payUpTo(fine);S.tickets=(S.tickets||0)+1;
    try{G.cardOpen("🚨 캠퍼스 주차 단속!",s.name,`<p>${E(pk(TICKETS))}</p><p class="note">과태료 ${won(got)}${got<fine?" (가진 돈이 모자라 일부만)":""}, 지금까지 딱지 ${S.tickets}장, 주차장(P)에 세우면 단속되지 않아요</p>`);G.act("반성합니다",G.closeCard,true);}catch(_){toast("🚨 주차 단속 −"+won(got));}}}

/* ───────── 유지비 ───────── */
function upkeepTick(){if(!started())return;const d=day();if(S.upDay<0){S.upDay=d;return;}if(d<=S.upDay)return;S.upDay=d;const o=owned().filter(k=>!isRent(k));if(!o.length||isPres())return;
  const sum=o.reduce((a,k)=>a+CAT[k].upkeep,0);const got=payUpTo(sum);
  toast(got<sum?`🧾 탈것 보험, 주차 정기권 ${won(sum)} 중 ${won(got)}만 냈어요. 돈을 모으거나 탈것을 팔아 보세요`:`🧾 탈것 유지비 −${won(sum)} (보험, 주차 정기권 ${o.length}대)`);}
function fuelTick(m){if(!ownRide())return;D.kmAcc+=m;if(S.own[D.id])S.own[D.id].km=(S.own[D.id].km||0)+m/1000;D.fuelAcc+=m;if(D.fuelAcc>=1000){D.fuelAcc-=1000;if(!isPres()){const f=D.spec.fuel;if(!payN(f)){say1("fuel","⛽ 주유비가 없어요! 돈을 벌 때까지 느리게만 갈 수 있어요",15000);D.noFuel=true;}else D.noFuel=false;}}}
function resale(id){const s=CAT[id],o=S.own[id];if(!o||o.rent)return 0;if(id==="sadalla")return 1000;if(o.cheat)return 0;const days=Math.max(0,day()-(o.at||0)),km=o.km||0;
  return Math.round(s.price*Math.max(0.3,0.7-0.01*days-0.004*km)/1000)*1000;}

/* ───────── 구매, 판매 (클라이언트 잔액 검증, 중복 구매 막기) ───────── */
let busy=false;
function buy(id,opt){opt=opt||{};const s=CAT[id];if(!s||busy)return false;if(s.hidden&&!opt.deal){toast("이건 상점에서 팔지 않아요");return false;}
  if(S.own[id]){toast("이미 가지고 있어요");return false;}if(id==="sadalla"&&S.sadalla){toast("사딸라 스페셜은 캐릭터당 한 번만 살 수 있어요");return false;}
  if(!started()){toast("게임을 시작한 뒤에 살 수 있어요");return false;}
  busy=true;try{const P=G.P,price=isPres()?0:s.price,before=P.pay;
    if(!(typeof before==="number"&&isFinite(before))||before<price){toast(`관악페이가 모자라요 (${won(price)} 필요, 가진 돈 ${won(Math.max(0,before))})`);return false;}
    if(price>0){P.pay=before-price;if(Math.abs(P.pay-(before-price))>0.5){P.pay=before;toast("결제에 실패했어요");return false;}}
    S.own[id]={at:day(),km:0,paid:price};if(window.Cheat&&Cheat.free)S.own[id].cheat=1;if(id==="sadalla")S.sadalla=true;S.sel=id;
    try{G.markSide&&G.markSide();}catch(_){}try{G.badge&&G.badge("veh-"+id,`${s.icon} ${s.name} 오너`);}catch(_){}
    saveSoon();return true;}finally{busy=false;}}
function recallEmpty(id,after){
  const net=rides(),car=net?.enabled()&&net.get(ownKey(id));
  if(!car)return after();
  const atWheel=D.shared?.id===car.id&&D.role==="driver";
  if(car.passengers.length||car.driver&&!atWheel){
    say1("occupied",L("모두 내린 뒤에 차를 회수할 수 있어요.","Wait for everyone to get out before recalling the vehicle."),5000);return false;
  }
  const remove=()=>net.request("despawn",car,()=>{if(S.own[id])after();});
  return atWheel?net.request("leave",car,remove):remove();
}
function sell(id,recalled=false){const s=CAT[id];if(!s||!S.own[id]||busy)return false;if(isRent(id))return giveBack(id);if(!recalled)return recallEmpty(id,()=>sell(id,true));busy=true;try{if(D.on&&ownRide()&&D.id===id)dismount(true);if(PARK&&PARK.id===id)dropPark();
  const v=resale(id);delete S.own[id];if(S.sel===id)S.sel=null;
  const give=()=>{G.P.pay+=v;};if(window.Balance&&Balance.pass)Balance.pass(give);else give();   // 산 값의 일부를 돌려받는 것이라 보상 상한에 넣지 않는다
  try{G.markSide&&G.markSide();}catch(_){}toast(`${s.icon} ${s.name}을(를) ${won(v)}에 팔았어요${id==="sadalla"?" (고물상 시세)":""}`);saveSoon();return true;}finally{busy=false;}}

/* ───────── 빌리기 ───────── */
function rent(id){const s=CAT[id];if(!s||s.hidden||!s.rent||busy)return false;if(S.own[id]){toast(L("이미 가지고 있어요","You already have it"));return false;}
  if(rentId()){toast(L("한 번에 한 대만 빌릴 수 있어요","You can rent only one at a time"));return false;}
  if(!started()){toast(L("게임을 시작한 뒤에 빌릴 수 있어요","Start the game first to rent"));return false;}
  const fee=isPres()?0:s.rent;if(!payN(fee)){toast(L("관악페이가 모자라요 ({s}원 필요)","Not enough Gwanak Pay (₩{s} needed)",num(fee)));return false;}
  S.own[id]={at:day(),km:0,paid:0,rent:G.t+RENT_MIN};S.sel=id;
  if(!S.tried.includes(id)){S.tried.push(id);if(ORDER.every(k=>S.tried.includes(k)))try{G.badge&&G.badge("veh-tryall",L("🔑 시승 전문가","🔑 Test-drive pro"));}catch(_){}}
  saveSoon();return true;}
function giveBack(id,late,recalled=false){if(!isRent(id))return false;if(!recalled)return recallEmpty(id,()=>giveBack(id,late,true));if(D.on&&ownRide()&&D.id===id)dismount(true);if(PARK&&PARK.id===id)dropPark();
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
  if(D.on&&DRV.includes(k)){KS[k]=true;e.stopImmediatePropagation();if(k===" "||k.startsWith("arrow"))e.preventDefault();return;}
  if(k==="escape"&&R.on){stopRace();return;}
  if(k==="v"&&!e.repeat&&wantsV(e)){e.preventDefault();toggle();}},true);
addEventListener("keyup",e=>{const k=(e.key||"").toLowerCase();if(k in KS)KS[k]=false;},true);
addEventListener("blur",()=>{for(const k in KS)KS[k]=false;});
function wantsV(e){if(!G||!started())return false;if(e&&(e.shiftKey||e.ctrlKey||e.metaKey||e.altKey))return false;
  if((window.GameMenu&&GameMenu.isOpen)||$("gm-pause")||$("gm-title"))return false;if(window.Custom&&Custom.isOpen)return false;
  if(D.on)return true;return owned().length>0&&!G.P.inside&&!G.P.riding;}

/* ───────── 운전 물리 ───────── */
function people(){const out=[];const P=G.P;const near=(x,z)=>Math.abs(x-D.x)<16&&Math.abs(z-D.z)<16;
  for(const n of G.npcs){if(!n.vis||(n.obj&&n.obj.visible===false)||n.inside)continue;if(near(n.x,n.z)&&!(R.on&&R.near(n.x,n.z)))out.push([n.x,n.z,n]);}
  for(const c of G.CATS||[])if(near(c.x,c.z)&&!(R.on&&R.near(c.x,c.z)))out.push([c.x,c.z,null,"cat"]);
  try{for(const k of (window.ASSETS&&ASSETS.hikers)||[])if(k.o.visible&&near(k.o.position.x,k.o.position.z)&&!(R.on&&R.near(k.o.position.x,k.o.position.z)))out.push([k.o.position.x,k.o.position.z]);}catch(_){}
  for(const a of AVS.values())if(!a.r&&near(a.x,a.z))out.push([a.x,a.z,null,"pl"]);return out;}
const skids=new Map(),contacts=new Map(),damagedTraffic=new Map();
function obstacles(){
  const out=[],near=(x,z)=>Math.abs(x-D.x)<27&&Math.abs(z-D.z)<27,traffic=new Set();
  const rides=window.__net?.rides,shared=rides?.cars?.()||[],ids=new Set(),drivers=new Set();
  function car(key,x,z,yaw,model,speed,extra={}){
    if(!near(x,z)||Math.abs(surfY(x,z)-D.mesh.position.y)>3.5)return;
    const spec=CAT[model]||(/moto|scooter/.test(model)?CAT.scooter:/kei|compact|hatch/.test(model)?CAT.kei:CAT.sedan);
    const skid=skids.get(key);
    out.push({key,x,z,yaw,h:(spec.len-spec.wid)*.5,r:spec.wid*.5+.08,mass:mass(model),
      vx:skid?.vx??Math.sin(yaw)*speed,vz:skid?.vz??Math.cos(yaw)*speed,...extra});
  }
  for(const row of shared){
    ids.add(row.id);if(row.driver)drivers.add(row.driver);for(const p of row.passengers||[])drivers.add(p);
    if(row.id!==D.shared?.id)car(row.id,row.x,row.z,row.yaw,row.model||row.kind,row.v||0,{shared:row});
  }
  if(!R.on&&window.CampusCars)for(const c of CampusCars.candidates(D.x,D.z,27)){
    if(c.t)traffic.add(c.t);
    if(c.held||ids.has(c.id)||Math.abs(c.y-D.mesh.position.y)>3.5)continue;
    car(c.id||c,c.x,c.z,c.ry,c.model,c.t&&!c.lease?c.t.v:0,{c,t:c.lease?null:c.t});
  }
  for(const t of window.ASSETS?.traffic||[]){
    const m=t.o;
    if(t.taken||traffic.has(t)||!m.visible||R.on&&R.near(m.position.x,m.position.z))continue;
    car(t,m.position.x,m.position.z,m.rotation.y,t.lane>3?"scooter":m.name,t.v,{t});
  }
  for(const b of G.buses||[])if(b.mesh?.visible&&near(b.x,b.z)&&!(R.on&&R.near(b.x,b.z))){
    car(b,b.x,b.z,b.mesh.rotation.y,"shuttle",0,{h:4.2,r:1.45,fixed:true});
  }
  const taxi=window.Taxi?.state();
  if(taxi&&taxi.st!=="idle"&&taxi.st!=="riding")car("taxi",taxi.x,taxi.z,taxi.yaw||0,"sedan",0,{fixed:true});
  for(const [id,a] of AVS)if(a.r&&!drivers.has(id)&&BY_CODE[a.r])car(a,a.x,a.z,a.yaw,BY_CODE[a.r],0,{fixed:true});
  if(PARK){const row=S.own[PARK.id];if(!ids.has(ownKey(PARK.id)))car(PARK,PARK.x,PARK.z,PARK.yaw,PARK.id,0,{park:PARK,owner:row});}
  return out;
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
    mesh.userData.vid=/hatch|compact/.test(c.model)?"kei":"sedan";
    placeMesh(mesh,o.x,o.z,o.yaw,0);CampusCars.leave(c,o.x,o.z,o.yaw);
  }
  if(!mesh)return;
  const record=c||o.owner||t, hp=Math.max(0,condition(record)-loss);record.hp=hp;
  if(t){t.hp=hp;damagedTraffic.set(t,c);}
  paintCondition(mesh,hp);
  bumpBody(mesh,o.yaw,vx-o.vx,vz-o.vz);
  if(t)t.skidding=true;
  skids.set(o.key,{c,t,park,mesh,startX:o.x,startZ:o.z,x:o.x,z:o.z,yaw:o.yaw,vx,vz,spin,record});
}
function stopSkids(){
  for(const [t,c] of damagedTraffic){t.skidding=false;delete t.hp;if(c)delete c.hp;paintCondition(t.o,100);}
  damagedTraffic.clear();skids.clear();contacts.clear();bounces.clear();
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
    if(q.c?.held||q.t?.taken||q.park&&q.park!==PARK){if(q.t)q.t.skidding=false;skids.delete(key);continue;}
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
  if(D.shared&&(o.shared||o.c?.id)){
    const id=o.shared?.id||o.c.id,source=o.c?.home?.source||o.c?.source;
    const row=o.shared?undefined:{id,source,kind:"car",model:o.c.model,x:o.x,z:o.z,yaw:o.yaw,v:o.t?.v||0};
    return rides()?.hit(D.shared.id,id,row)?performance.now()+800:performance.now()+250;
  }
  const m=mass(D.campus?.model||D.id),n=o.mass;
  const j=1.37*closing/(1/m+(o.fixed||o.shared?0:1/n)),dv=j/m;
  const side=clamp(((D.x-o.x)*nz-(D.z-o.z)*nx)/(o.h+o.r),-1,1);
  bumpBody(D.mesh,D.yaw,-nx*dv,-nz*dv);
  recoil(-nx*dv,-nz*dv,-side*dv*.12);
  if(!o.fixed&&!o.shared){const kick=j/n;pushCar(o,o.vx+nx*kick,o.vz+nz*kick,side*kick*.18,severity(kick));}
  loseCondition(severity(dv));return Infinity;
}
function drive(rdt){const P=G.P,s=D.spec;
  if(P.inside||P.riding||(window.Taxi&&Taxi.riding&&Taxi.riding())){dismount(true);return;}
  const sp=G.speed||0;let dt=sp>0?rdt:0;
  if(R.on&&R.phase==="count")dt=0;
  // 입력
  let th=0,st=0;if(KS.w||KS.arrowup)th+=1;if(KS.s||KS.arrowdown)th-=1;if(KS.a||KS.arrowleft)st-=1;if(KS.d||KS.arrowright)st+=1;const hb=!!(KS[" "]||KS.touchBrake);
  if(G.joy&&G.joy.on){th+=clamp(-G.joy.y*1.4,-1,1);st+=clamp(G.joy.x*1.3,-1,1);}th=clamp(th,-1,1);st=clamp(st,-1,1);
  if(D.stallT>0){D.stallT-=dt;th=Math.min(th,0);}
  if(D.id==="sadalla"&&dt>0&&Math.abs(D.v)>2){D.nextStall-=dt;if(D.nextStall<=0){D.nextStall=(R.on?22:35)+Math.random()*40;D.stallT=1.6+Math.random()*0.8;
      toast(pk(["🛵 푸드득… 시동 꺼짐! 발로 툭 차서 다시 건다","🛵 사딸라의 한계… 잠깐 숨 고르는 중","🛵 퐁! 연기 한 번 뿜고 다시 출발","🛵 털털털… 엔진이 잠깐 낮잠을 잔대요"]));}}
  const vmax=R.on?s.vRace:s.vFree;const n=Math.max(1,Math.ceil(dt/0.02)),h=dt/n;let hitMsg=null;
  const ppl=people(),obs=obstacles();
  const visibleKeys=new Set(obs.map(o=>o.key));for(const k of contacts.keys())if(!visibleKeys.has(k))contacts.delete(k);
  for(let i=0;i<n&&dt>0;i++){const fx=Math.sin(D.yaw),fz=Math.cos(D.yaw);let a=0;
    if(th>0)a=D.v<-0.3?s.brake:s.acc*th*(.58+.42*condition(D)/100)*Math.max(0,1-D.v/(s.vRace*1.05))*(D.noFuel?0.3:1);
    else if(th<0)a=D.v>0.3?-s.brake*(-th):-s.acc*0.5*(-th);
    if(!th&&!hb)a-=Math.sign(D.v)*Math.min(Math.abs(D.v)/h,0.8);
    a-=D.v*0.035;
    const slope=(RG(D.x+fx*1.5,D.z+fz*1.5)-RG(D.x-fx*1.5,D.z-fz*1.5))/3;a-=9.8*slope*0.55*s.hill;
    const road=onRoad(D.x,D.z),walk=onWalk(D.x,D.z);const offMax=walk?5:road?1e9:8;
    if(Math.abs(D.v)>offMax){a-=(Math.abs(D.v)-offMax)*3*Math.sign(D.v);say1("off",walk?"🚶 인도는 보행자 공간이에요. 천천히 차도로 돌아가요":"🌱 차도를 벗어나 속도가 줄었어요",6000);}
    if(D.v>vmax){a=Math.min(a,-(D.v-vmax)*2.5);if(!R.on&&th>0)say1("lim","🚸 캠퍼스 안 제한속도 30km/h, 빠른 주행은 🏁 레이싱(도로 폐쇄 이벤트)에서만",20000);}
    if(hb)a=-Math.sign(D.v)*Math.min(Math.abs(D.v)/h,s.brake*1.3);
    let nv=D.v+a*h;if(D.v>0&&nv<0&&th>=0)nv=0;if(D.v<0&&nv>0&&th<=0)nv=0;// Tyres limit powered reverse to 5 m/s, but a head-on impulse can
    // send the car backwards faster until friction (or the brake) slows it.
    D.v=clamp(nv,Math.min(-5,D.v),Math.max(s.vRace*1.05,D.v));
    // 보행자 우선: 앞에 사람이 있으면 자동 정지
    let stopAt=1e9,who=null;const look=2.4+Math.abs(D.v)*0.35;
    for(const q of ppl){const dx=q[0]-D.x,dz=q[1]-D.z;const f=(dx*fx+dz*fz)*Math.sign(D.v||1),lat=Math.abs(-dx*fz+dz*fx);if(f>-0.5&&f<look+s.len/2&&lat<s.wid/2+0.9){if(f<stopAt){stopAt=f;who=q;}}}
    if(who&&Math.abs(D.v)>0.01){let allow=Math.max(0,(stopAt-s.len/2-1.4)*2.4);if(allow<1.2)allow=0;if(Math.abs(D.v)>allow){D.v=Math.sign(D.v)*allow;
        if(performance.now()-(D.msg.ped||0)>5000){D.msg.ped=performance.now();toast(pk(["🚶 보행자 우선! 사람이 지나갈 때까지 멈췄어요","🚸 자동 브레이크: 사람을 먼저 보내요","🐾 사람, 고양이가 먼저예요. 천천히!"]));
          try{if(who[2])G.say(who[2],pk(["고마워요!","양보 감사해요 🙇","천천히 가 주셔서 고마워요"]));}catch(_){}}}}
    // 조향
    D.steer+=(st-D.steer)*Math.min(1,h*6);const yr=D.v*Math.tan(D.steer*s.steer/(1+Math.abs(D.v)/22))/s.wb;D.yaw-=yr*h;
    D.yaw+=(D.spin||0)*h;D.spin=(D.spin||0)*Math.exp(-4*h);
    D.sideV=(D.sideV||0)*Math.exp(-3.5*h);
    const vx=Math.sin(D.yaw)*D.v+Math.cos(D.yaw)*D.sideV,vz=Math.cos(D.yaw)*D.v-Math.sin(D.yaw)*D.sideV;
    const nx=D.x+vx*h,nz=D.z+vz*h;
    // 건물, 경계
    const half=s.len/2,fx2=Math.sin(D.yaw),fz2=Math.cos(D.yaw),dir=Math.sign(D.v)||1,lx=Math.cos(D.yaw)*s.wid*0.45,lz=-Math.sin(D.yaw)*s.wid*0.45;
    const tx=nx+fx2*half*dir,tz=nz+fz2*half*dir;const b=G.D.bounds;
    if(G.buildingAt(tx+lx,tz+lz)||G.buildingAt(tx-lx,tz-lz)||G.buildingAt(nx,nz)||nx<b[0]+5||nx>b[2]-5||nz<b[1]+5||nz>b[3]-5){
      const loss=severity(Math.hypot(D.v,D.sideV));
      bumpBody(D.mesh,D.yaw,-1.23*vx,-1.23*vz);
      D.v*=-.23;D.sideV*=-.23;D.spin*=.3;
      if(loss){loseCondition(loss);if(!D.on)return;hitMsg=L("🧱 벽과 충돌했어요.","🧱 You hit a wall.");}
      continue;
    }
    const mh=Math.max(0,half-s.wid/2),mr=s.wid/2+.1;
    const after=circles(nx,nz,D.yaw,mh,mr),before=circles(D.x,D.z,D.yaw,mh,mr);
    let blocked=false;
    for(const o of obs){
      const shape=circles(o.x,o.z,o.yaw,o.h,o.r),touch=contact(after,shape);
      if(touch.gap>.38){contacts.delete(o.key);continue;}
      if(touch.gap>0)continue;
      const closing=(vx-o.vx)*touch.nx+(vz-o.vz)*touch.nz;
      if(closing>.3&&(contacts.get(o.key)??0)<=performance.now()){
        contacts.set(o.key,collide(o,touch.nx,touch.nz,closing));
        if(!D.on)return;
        if(closing>2)hitMsg=L("💥 차량과 충돌했어요.","💥 Vehicle collision.");
      }
      if(touch.gap<contact(before,shape).gap-.00001){blocked=true;break;}
    }
    if(blocked)continue;
    const m=Math.hypot(nx-D.x,nz-D.z);D.x=nx;D.z=nz;fuelTick(m);}
  if(hitMsg)say1("hit",hitMsg,3000);
  P.x=D.x;P.z=D.z;P.yaw=D.yaw;P.mt=null;P.route=[];P.mtB=null;
  const lean=s.kind==="moto"?clamp(-D.steer*Math.min(1,Math.abs(D.v)/15)*0.35,-0.4,0.4):0;D.pitch=placeMesh(D.mesh,D.x,D.z,D.yaw,lean);
  if(D.id==="sadalla"){const fx=Math.sin(D.yaw),fz=Math.cos(D.yaw);smokeStep(rdt,sp>0,D.x-fx*1.1+Math.cos(D.yaw)*0.12,surfY(D.x,D.z)+0.45,D.z-fz*1.1-Math.sin(D.yaw)*0.12);}else if(SMOKE&&SMOKE.visible)smokeStep(rdt,false);}

/* ───────── 카메라(그리기 직전) ───────── */
const CAM={x:0,y:0,z:0,yaw:0,init:false,tx:0,ty:0,tz:0};
function camStep(cam,dt){const v=Math.abs(D.v),s=D.spec;const base=clamp((G.camDist||30)*0.3,s.kind==="car"?9:7,24);const dist=base+v*0.22,ht=base*0.38+2+v*0.03;
  let d=D.yaw-CAM.yaw;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;if(!CAM.init){CAM.yaw=D.yaw;}else CAM.yaw+=d*Math.min(1,dt*3.5);
  const gy=surfY(D.x,D.z);const fx=Math.sin(CAM.yaw),fz=Math.cos(CAM.yaw);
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
  if(!owned().length){toast("🏁 레이싱은 탈것을 가진 사람만 나갈 수 있어요");return false;}if(!recalled&&rides()?.enabled()){
    const id=D.on?D.id:pickId();return recallEmpty(id,()=>startRace(cid,true));
  }
  if(R.on)stopRace(true);
  if(!D.on){if(!canDrive())return false;const id=pickId();if(!mount(id,c.pts[0][0],c.pts[0][1],0))return false;}
  try{G.closeCard();}catch(_){}
  const p0=c.pts[0],p1=c.pts[3];D.x=p0[0];D.z=p0[1];D.yaw=Math.atan2(p1[0]-p0[0],p1[1]-p0[1]);D.v=0;D.steer=0;D.stallT=0;CAM.init=false;
  Object.assign(R,{on:true,phase:"count",c,t:0,cp:0,rec:[],recT:0,offT:0,countT:3.2,idx:0,veh:D.id});R.near=mkGrid(c);
  if(!R.rings.length)R.rings=[ringMesh("#f0b33a"),ringMesh("#9fd0e8")];if(!R.line)R.line=lineMesh();
  const yaw=D.yaw;R.line.position.set(p0[0]+Math.sin(yaw)*3,surfY(p0[0],p0[1]),p0[1]+Math.cos(yaw)*3);R.line.rotation.y=yaw;R.line.visible=true;
  R.gdata=(GOV&&GOV.cid===cid&&GOV.g&&Array.isArray(GOV.g.p)?GOV.g:null)||GHOST[cid]||null;if(R.ghost){G.scene.remove(R.ghost);R.ghost=null;}if(R.gdata&&CAT[R.gdata.veh]){R.ghost=makeMesh(R.gdata.veh,true);G.scene.add(R.ghost);R.ghost.visible=false;}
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

/* ───────── 사딸라: 중고 오토바이 아저씨 ───────── */
const U={obj:null,near:false,asked:false,H:null};
function unclePresent(){if(!G||!started()||S.sadalla)return false;const d=day(),h=G.hourOf();return (d%4===1)&&h>=10&&h<19;}
function uncleSpot(){const g=G.GATE;let x=g[0]+16,z=g[1]-12;if(G.buildingAt(x,z)){const f=G.freeSpot(x,z,x+1,z);x=f[0];z=f[1];}return [x,z];}
function uncleTick(){const P=G.P;const show=unclePresent()&&Math.hypot(P.x-G.GATE[0],P.z-G.GATE[1])<500;
  if(show&&!U.obj){const [x,z]=uncleSpot();const g=new THREE.Group();let man=null;try{man=window.ASSETS&&ASSETS.makePerson?ASSETS.makePerson("hiker"):null;}catch(_){}if(!man)man=G.person("#7a5c3a");g.add(man);
    const bike=makeMesh("sadalla");bike.position.set(1.4,0,0.2);bike.rotation.y=0.9;g.add(bike);const lab=G.makeLabel("🛵 중고 오토바이 아저씨","오늘만 특가! 가까이 가서 흥정");lab.scale.multiplyScalar(0.45);lab.position.y=3.3;g.add(lab);
    g.position.set(x,G.hAt(x,z),z);g.rotation.y=Math.atan2(P.x-x,P.z-z);G.scene.add(g);U.obj=g;U.x=x;U.z=z;}
  if(!show&&U.obj){G.scene.remove(U.obj);U.obj=null;}
  if(U.obj&&!D.on){const d=Math.hypot(P.x-U.x,P.z-U.z);if(d<5&&!U.near){U.near=true;if($("card").hidden)haggle(true);}if(d>12)U.near=false;}}
const ASK=["사딸라!","10만 원이면 살게요","5만 원에 주세요","그냥 구경만 할게요"];
const UP=[[200000,"사…뭐? 사십만? 아니 그건 더 비싸잖아. 이십만!"],[100000,"학생, 장난하지 말고. 십만!"],[50000,"…오만. 이게 최선이야."],[20000,"삼만… 아니, 이만! 진짜 마지막이야."],[10000,"사딸라는 너무하잖아… 만 원!"]];
function haggle(fresh){if(!G)return;if(S.sadalla){toast("아저씨: 또 왔어? 사딸라는 한 사람에 한 대야!");return;}
  if(fresh||!U.H)U.H={price:300000,streak:0,line:"이거 명품이야. 연식은 묻지 마. 삼십만 원!"};const H=U.H;
  const opts=ASK.slice().sort(()=>Math.random()-0.5);
  G.cardOpen("🛵 중고 오토바이 아저씨","오늘만 정문 앞",`<p>아저씨: “${E(H.line)}”</p><p class="note">지금 부르는 값: <b>${won(H.price)}</b>, 사딸라 스페셜 (느림, 시동 꺼짐 주의), 관악페이 ${won(G.P.pay)}</p><p class="note">소문: 이 아저씨는 한 단어에 약하다던데…</p>`);
  for(const o of opts)G.act(o,()=>pickHaggle(o),o==="사딸라!"&&H.streak>=3);}
function pickHaggle(o){const H=U.H;
  if(o==="그냥 구경만 할게요"){G.closeCard();toast("아저씨: 다음에 또 와. 근데 사딸라는 안 돼!");U.H=null;return;}
  if(o==="사딸라!"){H.streak++;if(H.streak>UP.length){G.closeCard();const P=G.P;
      if(P.pay<CAT.sadalla.price&&!isPres()){toast("아저씨: 에잇, 내가 졌다! …근데 그 돈도 없어? 다음에 와.");H.streak=UP.length;return;}
      if(buy("sadalla",{deal:true})){G.cardOpen("🤝 거래 성립!","사딸라 스페셜 구입",`<p>아저씨: “에잇, 내가 졌다! 가져가, 가져가.” 악수 한 번에 ${won(CAT.sadalla.price)}(4달러)를 냈다.</p><p>아저씨는 “고장 나도 환불은 없어!” 하고 휘파람을 불며 떠났다.</p><p class="note">캐릭터당 한 번만 살 수 있어요, V로 소환, 느리고 시동이 가끔 꺼져요, 레이싱도 나갈 수 있어요(핸디캡)</p>`);
        G.act("타 보기",()=>{G.closeCard();summon("sadalla");},true);G.act("닫기",G.closeCard);if(U.obj){G.scene.remove(U.obj);U.obj=null;}}
      return;}
    const [p,l]=UP[H.streak-1];H.price=p;H.line=l;}
  else{const offer=o.startsWith("10만")?100000:50000;H.streak=0;const np=Math.min(450000,Math.round(Math.max(H.price,offer*2)*1.3/10000)*10000);
    H.line=`${won(offer)}? 그 돈이 있으면 ${won(np)}도 있겠네! 값 올라간다~`;H.price=np;}
  haggle(false);}

/* ───────── 메뉴(가상 상점, 차고, 레이싱) ───────── */
function daysFor(price){return Math.max(1,Math.round(price/DAILY_SAVE));}
function open(){if(!G)return;const P=G.P,o=owned();const row=(id)=>{const s=CAT[id],ow=S.own[id];const sp=`최고 ${Math.round(s.vRace*KMH)}km/h(레이싱), 가속 ${s.acc}, 유지비 하루 ${won(s.upkeep)}`;
    return ow?`<div style="border:1px solid #ffffff30;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${s.icon} ${E(s.name)}</b>${D.on&&D.id===id?", 🟢 타는 중":PARK&&PARK.id===id?", 🅿️ 주차 중":""}<br><small class="note">${L("내구도","Condition")} ${condition(ow)}%, ${sp}, ${(ow.km||0).toFixed(1)}km 주행, 지금 팔면 ${won(resale(id))}</small><br>
      ${condition(ow)<100?`<button type="button" data-v="repair:${id}">${L("수리","Repair")}</button> `:""}<button type="button" data-v="ride:${id}" ${condition(ow)===0?"disabled":""}>타기 (V)</button> ${ow.rent?`<button type="button" data-v="back:${id}">${L("반납하기","Return")}</button> <small class="note">🔑 ${L("빌린 탈것, 게임 {#}분 남음","Rental, {#} game min left",rentLeft(id))}</small>`:`<button type="button" data-v="sell:${id}">팔기</button>`}</div>`
     :`<div style="border:1px solid #ffffff20;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${s.icon} ${E(s.name)}</b> — <b>${won(s.price)}</b> <small class="note">(정상 플레이 약 ${daysFor(s.price)}일치 저축${window.Gigs?`, 알바를 성실히 하면 약 ${Gigs.est(s.price).gig}일`:""})</small><br><small class="note">${E(s.desc)}<br>${sp}</small><br>
      <button type="button" data-v="buy:${id}" ${P.pay>=s.price||isPres()?"":"disabled"}>${P.pay>=s.price||isPres()?"사기":"돈이 모자라요"}</button>${s.rent?` <button type="button" data-v="rent:${id}" ${(P.pay>=s.rent||isPres())&&!rentId()?"":"disabled"}>${L("🔑 2시간 빌리기 {s}원","🔑 Rent 2 h ₩{s}",num(s.rent))}</button>`:""}</div>`;};
  const mine=Object.keys(CAT).filter(k=>S.own[k]),shop=ORDER.filter(k=>!S.own[k]);
  G.cardOpen("🚗 내 탈것, 관악 중고 탈것 상회","관악페이 "+won(P.pay),`${unclePresent()?'<p class="note">📢 오늘 정문 앞에 수상한 중고 오토바이 아저씨가 왔대요!</p>':""}
    <h4 style="margin:6px 0 2px">🅿️ 내 차고</h4>${mine.length?mine.map(row).join(""):'<p class="note">아직 탈것이 없어요.</p>'}
    <h4 style="margin:8px 0 2px">🛒 관악 중고 탈것 상회 (가상 상점)</h4>${shop.map(row).join("")||'<p class="note">다 샀어요! 부자시네요.</p>'}
    <p class="note">보험, 주차 정기권은 게임 하루마다, 주유비는 1km마다 빠져요. 주차장이 아닌 곳에 세워 두면 단속돼요. 평소 주행은 제한속도 30km/h.</p>
    <p class="note">${L("🔑 사기 전에 빌려 타 볼 수 있어요. 게임 2시간(실제 약 20분), 한 번에 한 대, 주유비는 따로, 보험은 요금에 들어 있어요. 빌린 차로 레이싱도 나갈 수 있어요.","🔑 Try before you buy: rent for 2 game hours (about 20 real minutes), one at a time. Fuel is extra, insurance is included. Rentals can enter races too.")}</p>`);
  const cb=$("cbody");cb.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>{const [a,id]=b.dataset.v.split(":");if(a==="buy")confirmBuy(id);else if(a==="repair"){repair(id);}else if(a==="sell")confirmSell(id);else if(a==="back"){giveBack(id);open();}else if(a==="rent"){if(rent(id)){const s=CAT[id];G.cardOpen(L("🔑 대여 완료!","🔑 Rental ready!"),s.name,`<p>${L("{s} {s}을(를) 게임 2시간 빌렸어요. 차도 근처에서 V 키나 🚗 버튼으로 불러 타세요.","{s} {s} is yours for 2 game hours. Call it near a road with the V key or the 🚗 button.",s.icon,E(s.name))}</p>`);G.act(L("바로 타기","Ride now"),()=>{G.closeCard();summon(id);},true);G.act(L("차고","Garage"),open);}else open();}else if(a==="ride"){G.closeCard();if(D.on&&D.id!==id)dismount(true);summon(id);}});
  if(window.Gigs)G.act("💰 돈 벌기",()=>Gigs.open());if(o.length)G.act("🏁 레이싱",openRace,true);if(D.on)G.act("내리기",()=>{G.closeCard();dismount();});G.act("닫기",G.closeCard);}
function confirmBuy(id){const s=CAT[id];if(window.UIOpt&&UIOpt.get("fewConfirm")&&s.price<=G.P.pay*0.1){buyNow(id);return;}/* 설정 › 확인 창 줄이기: 가진 돈의 10% 이하는 바로 */G.cardOpen("🛒 정말 살까요?",s.name,`<p><b>${won(s.price)}</b>, 관악페이 ${won(G.P.pay)} → ${won(G.P.pay-s.price)}</p><p class="note">매일 보험, 주차 정기권 ${won(s.upkeep)}, 1km마다 주유 ${won(s.fuel)}. 되팔면 감가돼요.</p>`);
  G.act("사기",()=>buyNow(id),true);G.act("취소",open);}
function buyNow(id){const s=CAT[id];if(buy(id)){G.cardOpen("🎉 계약 완료!",s.name,`<p>${s.icon} ${E(s.name)}의 주인이 됐어요! 차도 근처에서 <kbd>V</kbd>(또는 🚗 버튼)로 불러 타세요.</p><p class="note">🏁 레이싱 모드도 열렸어요.</p>`);G.act("바로 타기",()=>{G.closeCard();summon(id);},true);G.act("차고",open);}else open();}
function confirmSell(id){const s=CAT[id];G.cardOpen("💸 팔까요?",s.name,`<p>지금 팔면 <b>${won(resale(id))}</b> (산 값 ${won((S.own[id]||{}).paid||0)})</p>${id==="sadalla"?'<p class="note">사딸라 스페셜은 다시 살 수 없어요.</p>':""}`);
  G.act("팔기",()=>{sell(id);open();},true);G.act("취소",open);}
function openRace(){if(!G)return;if(!owned().length){G.cardOpen("🏁 레이싱","캠퍼스 도로 폐쇄 이벤트","<p>탈것을 가진 사람만 나갈 수 있어요. 🚗 메뉴의 관악 중고 탈것 상회에서 사 보세요.</p>");G.act("상점",open,true);G.act("닫기",G.closeCard);return;}
  const cs=courses(),d=day();
  G.cardOpen("🏁 캠퍼스 도로 폐쇄 이벤트","레이싱 코스",`<p class="note">정해진 코스만 잠시 통제하고 달리는 이벤트예요. 코스의 차량, 보행자는 비켜 있어요. 평소 도로에서는 제한속도를 지켜요.</p>
    ${cs.map(c=>`<div style="border:1px solid #ffffff30;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${E(c.name)}</b> <small class="note">${c.len?(c.len/1000).toFixed(1)+"km":""}</small><br><small class="note">${E(COURSES.find(x=>x.id===c.id).desc)}</small><br>
      <small>🏆 내 최고: ${c.best?fmtT(c.best.best)+" ("+E(CAT[c.best.veh]?CAT[c.best.veh].name:"?")+")":"없음"}${c.ghost?", 👻 고스트":""}, 오늘 보상 ${S.rewDay[c.id]===d?"받음":"남음"}</small><br>
      <button type="button" class="pri" data-r="${c.id}">출발</button></div>`).join("")}
    <p class="note">탈 것: ${E(CAT[pickId()].name)}${pickId()==="sadalla"?" (핸디캡: 느리고 시동이 꺼져요)":""}, 순위판은 이 기기의 내 기록이에요, Esc로 포기</p>`);
  $("cbody").querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>startRace(b.dataset.r));if(R.on)G.act("레이스 포기",()=>{stopRace();G.closeCard();});G.act("차고",open);G.act("닫기",G.closeCard);}

/* ───────── 화면 ───────── */
function css(){if($("vh-css"))return;const s=document.createElement("style");s.id="vh-css";s.textContent=`
#vh-hud{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--hud-bar-h,62px) + 64px + env(safe-area-inset-bottom,0px));z-index:5;display:flex;gap:8px;align-items:center;padding:6px 12px;font-size:13px;box-shadow:0 6px 20px #0007;border:1px solid #9fd0e880;max-width:94vw;flex-wrap:wrap;justify-content:center}
#vh-hud b{color:#9fd0e8;font-variant-numeric:tabular-nums}#vh-hud .spd{font-size:20px;font-weight:700;color:#f3ecd9;min-width:64px;text-align:right;font-variant-numeric:tabular-nums}#vh-hud button{font-size:12.5px;padding:4px 9px}
#vh-hud .race{color:#f0b33a}body.phone #vh-hud [data-h="off"]{display:none}
#vh-brake{display:none;position:fixed;z-index:8;right:calc(108px + env(safe-area-inset-right,0px));bottom:calc(var(--hud-bar-h,62px) + 22px + env(safe-area-inset-bottom,0px));min-width:60px;height:48px;border-radius:16px;border:2px solid var(--amber);background:#17222ce8;color:var(--ink);font-weight:700;touch-action:none;user-select:none}
body.touch:not(.ph-sheet):not(.smash) #vh-hud:not([hidden]):not(.passenger) + #vh-brake{display:block}#vh-brake:active{background:var(--amber);color:#17222c}
#vh-passenger{display:none;position:fixed;z-index:8;right:calc(108px + env(safe-area-inset-right,0px));bottom:calc(var(--hud-bar-h,62px) + 22px + env(safe-area-inset-bottom,0px));min-height:48px;padding:0 12px;border-radius:16px}
body.touch:not(.ph-sheet):not(.smash):has(#hint[data-passenger="1"]:not([hidden])) #vh-passenger{display:block}
#vh-btn{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(306px + env(safe-area-inset-bottom,0px));display:none;width:48px;height:48px;border-radius:50%;font-size:22px;padding:0;background:#1b2733b3;border:1px solid #9fd0e899;z-index:3;box-shadow:0 4px 12px #0005}
body.touch #vh-btn.has{display:block}#vh-btn.on{background:#9fd0e8}
body.smash #vh-btn,body.smash #vh-hud,body.ui-typing #vh-btn{display:none!important}body.ui-clean #vh-hud{opacity:.85}`;document.head.appendChild(s);}
function buildUI(){css();
  const passenger=document.createElement("button");passenger.type="button";passenger.id="vh-passenger";passenger.textContent=seatLabel;
  passenger.onclick=()=>toggleNearby(true);document.body.appendChild(passenger);
  const b=document.createElement("button");b.type="button";b.id="vh-btn";b.textContent="🚗";b.setAttribute("aria-label","내 탈것 타기/내리기");b.onclick=()=>toggle();document.body.appendChild(b);
  const add=()=>{const btns=document.querySelector("#hud .btns");if(!btns){setTimeout(add,400);return;}if($("vhHudBtn"))return;const x=document.createElement("button");x.type="button";x.id="vhHudBtn";x.textContent="🚗 탈것";x.title="내 탈것, 관악 중고 탈것 상회, 레이싱 (V로 타기/내리기)";x.onclick=()=>open();btns.appendChild(x);};add();syncBtns();}
function syncBtns(){const b=$("vh-btn");if(b){b.classList.toggle("has",owned().length>0);b.classList.toggle("on",D.on);}}
let hudAcc=0,hudKey="";
const enterAction=L("차량 타기","Enter vehicle"),takeAction=L("차량 탈취","Take vehicle");
const exitAction=L("차에서 내리기","Exit vehicle"),exitButton=L("내리기","Get out");
const seatLabel=L("동승하기","Ride along");
function passengerAvailable(c=nearby()){
  return !!(c?.driver&&rides()?.enabled()&&(c.passengers?.length||0)<(c.kind==="moto"?1:3));
}
function actionLabel(){
  const car=nearby(),hint=$("hint");
  if(hint)hint.dataset.passenger=passengerAvailable(car)?"1":"0";
  if(!G||R.on)return "";
  if(D.on)return exitAction;
  if(!car)return "";
  return car.driver||(!rides()?.get(car.id)&&car.source==="traffic")?takeAction:enterAction;
}
function hud(){let el=$("vh-hud");if(!D.on&&!R.on){KS.touchBrake=false;if(el)el.hidden=true;return;}css();
  if(!el){el=document.createElement("div");el.id="vh-hud";el.className="panel";
    const brake=document.createElement("button");brake.type="button";brake.id="vh-brake";brake.textContent=L("제동","Brake");
    let brakePointer=null;
    brake.onpointerdown=e=>{
      if(e.button!==0||brakePointer!==null)return;
      brakePointer=e.pointerId;KS.touchBrake=true;brake.setPointerCapture(e.pointerId);e.preventDefault();
    };
    brake.onpointerup=brake.onpointercancel=brake.onlostpointercapture=e=>{
      if(e.pointerId===brakePointer){brakePointer=null;KS.touchBrake=false;}
    };
    document.body.append(el,brake);el.addEventListener("click",e=>{const a=e.target.closest("[data-h]");if(!a)return;const k=a.dataset.h;if(k==="off")dismount();else if(k==="stop")stopRace();else if(k==="menu")open();else if(k==="race")openRace();});}
  el.classList.toggle("passenger",D.role==="passenger");
  const s=D.spec||CAT.scooter;let h=`<span>${s.icon} ${E(s.name)}</span><span class="spd">${Math.round(Math.abs(D.v)*KMH)}<small style="font-size:11px"> km/h</small></span>`;
  if(D.shared?.passengers?.length){
    const n=D.shared.passengers.length,max=s.kind==="moto"?1:3;
    h+=`<span>${L("동승 {s}명","Passengers {s}",n+"/"+max)}</span>`;
  }
  h+=`<span class="vh-condition">${L("내구도","Condition")} <b>${condition(D)}%</b></span>`;
  if(D.role==="passenger")h+=`<span>${L("동승석","Passenger")}</span><button type="button" data-h="off">${exitButton} (E)</button>`;
  else if(R.on){const c=R.c;const best=S.rec[c.id];h+=R.phase==="count"?`<span class="race">🏁 ${Math.max(1,Math.ceil(R.countT))}</span>`:`<span class="race">⏱ <b>${fmtT(R.t)}</b></span><span>체크 ${R.cp}/${c.cps.length}</span>${best?`<span>🏆 ${fmtT(best.best)}</span>`:""}`;h+=`<button type="button" data-h="stop">포기</button>`;}
  else{if(D.stallT>0)h+=`<span>💨 시동 거는 중…</span>`;else if(!onRoad(D.x,D.z))h+=`<span>🌱 차도 밖</span>`;if(D.role==="driver"&&ownRide()&&owned().length)h+='<button type="button" data-h="race">🏁</button>';h+=`<button type="button" data-h="off">${exitButton} (E)</button>`;}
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
  if(e.code!==code){if(e.mesh)e.mesh.removeFromParent();e.code=code;e.mesh=id?makeMesh(id):null;if(e.mesh)a.root.add(e.mesh);}
  a.body.visible=!e.mesh;
  // 월드 기준 자세(VehPose)를 구한 뒤 아바타 root 기준으로 옮긴다
  if(e.mesh){placeMesh(e.mesh,a.x,a.z,a.yaw,0);const rp=a.root.position;e.mesh.position.x-=rp.x;e.mesh.position.y-=rp.y;e.mesh.position.z-=rp.z;
    if(a.root.rotation.y)e.mesh.rotation.y-=a.root.rotation.y;}}
function netCode(){return D.on&&D.role==="driver"&&D.spec?D.spec.code:0;}

/* ───────── 저장 ───────── */
function collect(){return {v:1,own:JSON.parse(JSON.stringify(S.own)),sel:S.sel,sadalla:!!S.sadalla,upDay:S.upDay,rec:JSON.parse(JSON.stringify(S.rec)),rewDay:{...S.rewDay},rewAt:S.rewAt||0,tickets:S.tickets||0,tried:S.tried.slice()};}
function applyExt(o){const fin=(v,d)=>typeof v==="number"&&isFinite(v)?v:d;if(D.on)dismount(true);if(PARK&&G)dropPark();stopSkids();window.CampusCars?.reset();
  S.own={};S.sel=null;S.sadalla=false;S.upDay=-1;S.rec={};S.rewDay={};S.rewAt=0;S.tickets=0;S.tried=[];
  if(o&&o.v===1){for(const [k,v] of Object.entries(o.own||{})){if(!CAT[k]||!v||typeof v!=="object")continue;S.own[k]={at:fin(v.at,0)|0,km:Math.max(0,fin(v.km,0)),paid:Math.max(0,fin(v.paid,0)),hp:condition(v)};if(fin(v.rent,0)>0)S.own[k].rent=fin(v.rent,0);}
    S.sel=CAT[o.sel]&&S.own[o.sel]?o.sel:null;S.sadalla=!!o.sadalla||!!S.own.sadalla;S.upDay=fin(o.upDay,-1)|0;S.rewAt=Math.min(Date.now(),fin(o.rewAt,0));S.tickets=Math.max(0,fin(o.tickets,0)|0);if(Array.isArray(o.tried))S.tried=o.tried.filter(k=>ORDER.includes(k));
    for(const c of COURSES){const r=o.rec&&o.rec[c.id];if(r&&fin(r.best,0)>20&&CAT[r.veh])S.rec[c.id]={best:r.best,veh:r.veh,at:fin(r.at,0)};const d=o.rewDay&&o.rewDay[c.id];if(typeof d==="number")S.rewDay[c.id]=d;}}
  syncBtns();}
function regSave(){const RS=window.RPGSave;if(!RS||!RS.register){setTimeout(regSave,500);return;}RS.register("vehicles",{collect,apply:applyExt});}regSave();

/* ───────── 훅: 프레임, 힌트, 그리기 ───────── */
const MINE={frame(rdt){if(!G)return;try{if(G.speed>0){stepBounce(rdt);moveSkids(rdt);}window.VehicleEntry?.step(rdt);if(D.on){if(D.role==="passenger")followPassenger();else if(!window.VehicleEntry?.boarding(G.P.obj))drive(rdt);}if(R.on)raceTick(rdt);else{hudAcc+=rdt;if(hudAcc>0.25){hudAcc=0;hud();}}}catch(e){console.warn("Vehicles frame",e);}},
  hint(h){if(R.on)return `🏁 ${R.c.name}, <kbd>W</kbd>/<kbd>S</kbd> 가속, 브레이크, <kbd>A</kbd>/<kbd>D</kbd> 조향, <kbd>Esc</kbd> 포기`;
    if(PARK&&G&&Math.hypot(PARK.x-G.P.x,PARK.z-G.P.z)<8&&!G.P.inside)return h||`${CAT[PARK.id].icon} 내 탈것, <kbd>V</kbd>로 타기`;return undefined;}};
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
  setInterval(()=>{if(!G)return;try{upkeepTick();rentTick();parkTick();uncleTick();syncBtns();}catch(e){console.warn("Vehicles tick",e);}},1000);}
const wait=setInterval(()=>{const g=window.__g;if(g&&g.P&&g.D&&g.scene&&g.renderer&&window.THREE){clearInterval(wait);init(g);}},250);

window.Vehicles={CAT,condition,paintCondition,bumpBody,repair,networkImpact,setCondition,open,openRace,actionLabel,seatLabel,enterSharedWorld,sharedModel,sharedPillion,sharedPlace,rememberCondition,sharedCorrection,sharedSeat,showPull,ejectNPC,pulling:body=>!!window.VehicleEntry?.pulling(body),nearby,toggleNearby,toggle,summon,dismount,driving:()=>D.on&&D.role==="driver",riding:()=>D.on,buy,sell,rent,giveBack,rentLeft,owned,startRace,stopRace,courses,records,netCode,avatar,forgetAvatar,wantsV,haggle,
  uncle:()=>({present:unclePresent(),x:U.x,z:U.z,shown:!!U.obj}),resale,
  state:()=>({on:D.on,hp:D.on?condition(D):null,role:D.role||null,id:D.id,source:D.source,x:D.x,z:D.z,yaw:D.yaw,v:D.v,kmh:Math.round(Math.abs(D.v)*KMH),pitch:D.pitch,onRoad:D.on?onRoad(D.x,D.z):null,park:PARK&&{id:PARK.id,x:PARK.x,z:PARK.z,ticket:PARK.ticket},
    race:R.on?{course:R.c.id,phase:R.phase,t:R.t,cp:R.cp,n:R.c.cps.length}:null,own:owned(),sadalla:S.sadalla}),
  setGhost:(cid,g)=>{GOV=cid&&g?{cid,g}:null;},ghostOf:cid=>GHOST[cid]||null,
  _S:S,_D:D,_R:R,_keys:KS};
})();
