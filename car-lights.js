/* car-lights.js — 밤 자동차 불빛 (2026-11-29, 렌더 품질 스레드) window.CarLights
   사용자: "밤에 자동차 플래쉬도 있으니 업데이트"
   - 대상: 도로 교통 차와 스쿠터(ASSETS.traffic), 셔틀버스(__g.buses), 내 탈것(Vehicles._D.mesh), 택시(Taxi.obj()). 주차된 차는 끔.
   - 앞: 흰 전조등 램프 둘(오토바이는 하나), 뒤: 빨간 미등 둘. 속도가 줄면 브레이크로 미등이 밝아진다.
   - 도로에 비치는 전조등 빛: 차 앞 지면에 붙인 가산 혼합 판(부채꼴 그라데이션). 비탈은 앞뒤 높이로 기울인다.
   - 실제 SpotLight 는 데스크톱 내 탈것 하나만(처음부터 장면에 두고 낮엔 세기 0: 조명 수가 바뀌어 셰이더가 다시 컴파일되지 않게).
   - 셔틀버스 실내등: 창 띠 재질에 따뜻한 발광.
   - 밝기: 해 진 뒤 1, 비, 흐린 낮엔 약하게. NightLights.bright(기본 0.55)에 비례. 낮(꺼짐)에는 개수 0 이라 그리기 비용 없음.
   그리기 호출: 램프 InstancedMesh 1 + 빛 웅덩이 InstancedMesh 1 (+ 데스크톱 SpotLight 1). ?carlights=0 끔. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;const QS=new URLSearchParams(location.search);
const API=window.CarLights={off:QS.get("carlights")==="0",ready:false,stats:()=>({off:true})};if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const MAXV=28,clamp=(v,a,b)=>v<a?a:v>b?b:v;
let G=null,LAMP=null,POOL=null,SPOT=null,lit=0;const ST={cars:0,lamps:0,pools:0,lit:0,spot:false};
const LAYOUT=new WeakMap(),lightStates=new WeakMap();
const visibleVehicles=[],nose=new T.Vector3(),forward=new T.Vector3();
let frameNumber=0;
const _m=new T.Matrix4(),_m2=new T.Matrix4(),_v=new T.Vector3(),_q=new T.Quaternion(),_s=new T.Vector3(),_e=new T.Euler(),_c=new T.Color();
// Endpoints on the right-hand lenses, in body-local metres. Mirror for the left lens.
// Each row is [inner X, Y, Z, outer X, Y, Z, lens height]. Closed/open doors, wings,
// riders, labels and thrust effects do not change these fixed mounting points.
const lenses={
  avante:[[.40,.64,2.43,.64,.64,2.38,.026],[.57,.78,-2.38,.70,.76,-2.31,.038]],
  tucson:[[.12,.89,2.42,.60,.89,2.38,.029],[.63,.94,-2.36,.75,.92,-2.32,.039]],
  grandeur:[[0,.70,2.61,.76,.72,2.47,.024],[0,.67,-2.60,.76,.70,-2.47,.029]],
  ray:[[.62,.57,1.84,.64,.70,1.82,.033],[.62,.58,-1.82,.62,.80,-1.82,.033]],
  sorento:[[.41,.93,2.50,.75,.94,2.44,.033],[.77,.64,-2.43,.77,.93,-2.43,.036]],
  sonata:[[0,.63,2.55,.77,.67,2.41,.022],[0,.69,-2.54,.77,.72,-2.40,.028]],
  bongo:[[.55,.76,2.61,.64,.90,2.57,.067],[.56,.65,-2.568,.72,.65,-2.568,.080]],
  modely:[[.58,.58,2.39,.70,.58,2.32,.025],[0,.90,-2.44,.67,.92,-2.36,.027]],
  cybertruck:[[0,1.02,2.88,.96,1.04,2.82,.031],[0,1.10,-2.89,.94,1.12,-2.83,.030]],
  cybercab:[[0,.58,2.24,.68,.60,2.16,.021],[0,.71,-2.25,.68,.73,-2.17,.028]],
  roadster:[[0,.465,2.323,.736,.467,2.289,.016],[0,.732,-2.327,.795,.736,-2.288,.020]],
  sl63:[[.37,.55,2.37,.60,.59,2.31,.025],[.26,.62,-2.39,.64,.67,-2.30,.024]],
  ioniq5police:[[.55,.794,2.337,.77,.789,2.291,.032],[.57,.913,-2.330,.81,.911,-2.299,.035]],
  shuttle:[[.82,.93,5.006,1.01,.94,4.982,.10],[.98,1.08,-5.012,1.12,1.08,-5.012,.088]],
  pcx:[[.06,.84,.832,.16,.88,.767,.024],[.016,.63,-.91,.14,.64,-.84,.036]]
};
const X_AXIS=new T.Vector3(1,0,0);
function fixtures(front,rear){
  const matrices=[];
  for(const [a,b,c,d,e,f,h] of [front,rear]){
    for(const side of [-1,1]){
      const dir=new T.Vector3(side*(d-a),e-b,f-c);
      const size=new T.Vector3(dir.length(),h,.016);
      const q=new T.Quaternion().setFromUnitVectors(X_AXIS,dir.normalize());
      matrices.push(new T.Matrix4().compose(new T.Vector3(side*(a+d)/2,(b+e)/2,(c+f)/2),q,size));
    }
  }
  return {matrices,y:(front[1]+front[4])/2,z:(front[2]+front[5])/2};
}
const fixed=new Map(Object.entries(lenses).map(([id,pair])=>[id,fixtures(...pair)]));
const mounts=new WeakMap();// 블렌더로 만든 차: 모양마다 등 자리가 함께 온다(fleet-kit.js)
function lampLayout(vehicle){
  const {o,id}=vehicle,lens=o.userData.kit&&window.FleetKit?.lens?.(o);
  if(lens?.[0]&&lens[1]){if(!mounts.has(lens))mounts.set(lens,fixtures(...lens));return mounts.get(lens);}
  if(fixed.has(id))return fixed.get(id);
  if(LAYOUT.has(o))return LAYOUT.get(o);
  // Accessories on a legacy vehicle must be measured in its own local frame.
  o.updateWorldMatrix(true,true);
  const box=new T.Box3(),inverse=o.matrixWorld.clone().invert(),local=new T.Matrix4();
  o.traverseVisible(c=>{
    if(!c.isMesh||!c.geometry)return;
    if(!c.geometry.boundingBox)c.geometry.computeBoundingBox();
    local.multiplyMatrices(inverse,c.matrixWorld);
    box.union(c.geometry.boundingBox.clone().applyMatrix4(local));
  });
  if(box.isEmpty())box.set(new T.Vector3(-0.9,0,-2.2),new T.Vector3(0.9,1.5,2.2));
  const x=(box.max.x-box.min.x)*.33,y=box.min.y+Math.min(.75,(box.max.y-box.min.y)*.38);
  const legacyEnd=(z,h)=>[x-.12,y,z,x+.12,y,z,h];
  const result=fixtures(legacyEnd(box.max.z+.02,.12),legacyEnd(box.min.z-.02,.10));
  LAYOUT.set(o,result);return result;
}
function shown(o){for(let q=o;q;q=q.parent){if(!q.visible)return false;if(q===G.scene)return true;}return false;}
// The same body can appear in the traffic, player and network lists in one frame.
function addVehicle(root,driver){
  if(!root||visibleVehicles.length===MAXV)return;
  const data=root.userData;
  const o=data.fleetBody||data.body||(data.model?.isObject3D?data.model:root);
  if(!o.isObject3D)return;
  let state=lightStates.get(o);
  if(state?.frame===frameNumber||!shown(o))return;
  o.updateWorldMatrix(true,false);
  _v.setFromMatrixPosition(o.matrixWorld);
  if(_v.distanceToSquared(G.camera.position)>320*320)return;
  if(!state){state={o};lightStates.set(o,state);}
  state.frame=frameNumber;
  state.id=o.userData.fleetId||o.userData.vid||(typeof data.model==="string"?data.model:driver?.id);
  state.me=!!driver&&driver.role!=="passenger";
  state.v=driver?.v;
  visibleVehicles.push(state);
}
function vehicles(){
  frameNumber++;
  visibleVehicles.length=0;
  const D=window.Vehicles?._D;
  if(D?.on)addVehicle(D.mesh,D);
  for(const car of window.Vehicles?.coastingCars?.()||[])addVehicle(car.mesh);
  for(const car of window.FleetTransit?.patrolCars()||[])if(car.npcDriver)addVehicle(car.mesh);
  const rides=window.__net?.rides;
  if(rides?.enabled())for(const car of rides.cars())if(car.driver||car.npcDriver||car.coast)addVehicle(rides.meshOf(car.id));
  for(const t of window.ASSETS?.traffic||[])if(t&&!t.taken)addVehicle(t.o);
  for(const b of G.buses||[])if(b&&!b.taken)addVehicle(b.mesh);
  addVehicle(window.Taxi?.obj?.());
  return visibleVehicles;
}
function poolTex(){const c=document.createElement("canvas");c.width=64;c.height=128;const g=c.getContext("2d");const im=g.createImageData(64,128),d=im.data;
  // Dual-beam LED pattern: sharper paired headlamps with slightly longer right-curb reach.
  for(let j=0;j<128;j++)for(let i=0;i<64;i++){const v=j/127,u=(i/63-0.5)*2;const w=0.26+0.68*Math.sqrt(v);
    const b1=Math.max(0,1-Math.abs(u-0.22)/w),b2=Math.max(0,1-Math.abs(u+0.22)/w);
    const reach=clamp(1-Math.max(0,v-(u<0?0.05:-0.05)*0.4),0,1);
    const k=(Math.pow(b1,1.6)+Math.pow(b2,1.6))*0.62*Math.min(1,v*7)*Math.pow(reach,1.25);
    const o=((127-j)*64+i)*4;d[o]=d[o+1]=d[o+2]=255;d[o+3]=Math.round(255*clamp(k*1.35,0,1));}
  g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function init(){
  const lg=new T.BoxGeometry(1,1,1);const lm=new T.MeshBasicMaterial({color:0xffffff,toneMapped:true,fog:true});
  LAMP=new T.InstancedMesh(lg,lm,MAXV*4);LAMP.count=0;LAMP.frustumCulled=false;LAMP.instanceColor=new T.InstancedBufferAttribute(new Float32Array(MAXV*4*3),3);LAMP.name="car-lamps";G.scene.add(LAMP);
  const pg=new T.PlaneGeometry(1,1);pg.rotateX(-Math.PI/2);pg.translate(0,0,0.5);// 판의 뒤 끝(z=0)이 차 앞
  const pm=new T.MeshBasicMaterial({map:poolTex(),color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:1,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,fog:true});
  POOL=new T.InstancedMesh(pg,pm,MAXV*2);POOL.count=0;POOL.instanceColor=new T.InstancedBufferAttribute(new Float32Array(MAXV*2*3),3);POOL.frustumCulled=false;POOL.renderOrder=3;POOL.name="car-light-pools";G.scene.add(POOL);
  if(!MOBILE){SPOT=new T.SpotLight(0xfff0d8,0,45,0.5,0.6,1.2);SPOT.castShadow=false;G.scene.add(SPOT);G.scene.add(SPOT.target);}
  // Sample the exact pose used for this render, including temporary suspension bounce.
  const previous=G.scene.onBeforeRender;
  G.scene.onBeforeRender=function(renderer,scene,camera){
    if(previous)previous.apply(this,arguments);
    if(camera===G.camera)tick();
  };
  API.ready=true;}
const hAt=(x,z)=>{const R=window.Roads;return R&&R.ready&&!R.error&&R.groundHeight?R.groundHeight(x,z):G.hAt(x,z);};
function nightK(){const s=window.GFX&&GFX._sky;if(s){return clamp(1-s.day*1.5,0,1)+clamp(s.k*0.35*s.day,0,0.35);}const h=G.hourOf?G.hourOf():12;return h<6.2||h>18.6?1:0;}
let lastT=performance.now(),wasDayOff=false;
function tick(){if(document.hidden||!G||!LAMP)return;const now=performance.now(),dt=Math.max(0.016,(now-lastT)/1000);lastT=now;
  const tgt=clamp(nightK(),0,1);lit+=(tgt-lit)*Math.min(1,dt*1.5);ST.lit=+lit.toFixed(2);
  window.FleetModels?.setLights?.(lit,null);
  if(lit<0.02&&tgt<0.02&&wasDayOff)return;
  const NL=window.NightLights,br=NL&&!NL.off&&NL.bright?NL.bright/0.55:1;
  // 셔틀 실내등
  if(G.buses)for(const b of G.buses){const m=b.mesh;if(!m)continue;for(const c of m.children){const mt=c.material;if(!mt||!mt.emissive||Array.isArray(mt))continue;if(mt.userData.clBus==null){_c.copy(mt.color);mt.userData.clBus=_c.g>0.8&&_c.r>0.6?1:0;}if(mt.userData.clBus)mt.emissive.setRGB(1,0.82,0.55).multiplyScalar(0.32*(lit<0.02?0:lit)*br);}}
  if(lit<0.02){wasDayOff=true;LAMP.count=0;POOL.count=0;if(SPOT)SPOT.intensity=0;ST.cars=ST.lamps=ST.pools=0;ST.spot=false;return;}
  wasDayOff=false;
  let nl=0,np=0,nc=0,spotOn=false;
  for(const V of vehicles()){
    const W=V.o.matrixWorld,e=W.elements,x=e[12],z=e[14];
    nc++;
    const layout=lampLayout(V);
    let sp=0,brake=0;
    if(V.prevSpeed!==undefined){
      sp=Math.hypot(x-V.x,z-V.z)/dt;
      brake=(V.prevSpeed-sp)/dt>3?1:Math.max(0,V.brake-dt*2);
    }
    if(V.me&&V.v!=null){
      sp=Math.abs(V.v);
      const keys=window.Vehicles?._keys,td=window.__gwTouchDrive;
      const pressed=(V.id!=="roadster"&&keys?.[" "])||keys?.s||keys?.arrowdown||window.__mobBrake||(!!td?.brake&&!td.reverse);
      const decel=V.prevSpeed===undefined?0:(Math.abs(V.prevDriveSpeed||0)-sp)/dt;
      const target=pressed&&sp>.2?1:clamp((decel-1.5)/4,0,1);
      const previous=V.brake||0;
      brake=previous+(target-previous)*(1-Math.exp(-dt*9));
    }
    V.x=x;V.z=z;V.prevSpeed=sp;V.brake=brake;V.prevDriveSpeed=V.v;
    for(let i=0;i<layout.matrices.length;i++){
      _m2.multiplyMatrices(W,layout.matrices[i]);LAMP.setMatrixAt(nl,_m2);
      if(i<2)_c.setRGB(.91,.96,1).multiplyScalar((.65+3.3*lit)*br);
      else _c.setRGB(1,.055,.035).multiplyScalar((.35+.95*lit+2.4*brake)*br);
      LAMP.setColorAt(nl++,_c);
    }
    nose.set(0,layout.y,layout.z).applyMatrix4(W);
    if(V.me&&SPOT&&window.GFX?.tier!=="low"){
      SPOT.position.copy(nose);
      SPOT.target.position.set(0,layout.y-1.2,layout.z+14).applyMatrix4(W);
      spotOn=true;
    }
    forward.setFromMatrixColumn(W,2);forward.y=0;
    if(forward.lengthSq()<1e-6)continue;forward.normalize();
    const L=V.id==="pcx"?9.5:V.id==="shuttle"?18:15,PW=V.id==="pcx"?3.2:V.id==="shuttle"?6.4:5.4,fx=nose.x,fz2=nose.z;
    const h0=hAt(fx,fz2),h1=hAt(fx+forward.x*L,fz2+forward.z*L);
    const poolStrength=clamp(1-Math.max(0,nose.y-h0-1.5)/4,0,1);
    if(!poolStrength)continue;
    const yaw=Math.atan2(forward.x,forward.z),pitch=-Math.atan2(h1-h0,L);
    _e.set(pitch,yaw,0,"YXZ");_q.setFromEuler(_e);_m.compose(_v.set(fx,h0+0.18,fz2),_q,_s.set(PW,1,L));POOL.setMatrixAt(np,_m);
    _c.setRGB(.91,.96,1).multiplyScalar(0.58*lit*br*poolStrength);POOL.setColorAt(np,_c);np++;
    // Rear red taillight and braking reflection on road pavement behind vehicle.
    const rx=x-forward.x*(layout.z||2.2),rz=z-forward.z*(layout.z||2.2),hr0=hAt(rx,rz),hr1=hAt(rx-forward.x*3.6,rz-forward.z*3.6);
    const rPitch=-Math.atan2(hr1-hr0,3.6);
    _e.set(rPitch,yaw+Math.PI,0,"YXZ");_q.setFromEuler(_e);_m.compose(_v.set(rx,hr0+0.16,rz),_q,_s.set(PW*.62,1,3.6));POOL.setMatrixAt(np,_m);
    _c.setRGB(1,.055,.03).multiplyScalar((0.14+0.34*brake)*lit*br*poolStrength);POOL.setColorAt(np,_c);np++;}
  visibleVehicles.length=0;
  uploadInstances(LAMP,nl);uploadInstances(POOL,np);
  if(SPOT){
    SPOT.intensity=spotOn?18*lit*br:0;
    if(spotOn){SPOT.updateMatrixWorld();SPOT.target.updateMatrixWorld();}
    ST.spot=spotOn;
  }
  ST.cars=nc;ST.lamps=nl;ST.pools=np;}
// Only the active prefix is drawn. Inactive slots will be filled when they become visible.
function uploadInstances(mesh,count){
  mesh.count=count;
  if(!count)return;
  uploadPrefix(mesh.instanceMatrix,count);
  uploadPrefix(mesh.instanceColor,count);
}
function uploadPrefix(attribute,count){
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0,count*attribute.itemSize);
  attribute.needsUpdate=true;
}
API.stats=()=>Object.assign({mobile:MOBILE,drawCalls:ST.lamps?2:0},ST);
(function wait(n){const g=window.__g;if(g&&g.scene&&g.camera&&g.hAt){G=g;try{init();}catch(e){console.warn("[car-lights]",e);}}else if(n<2400)setTimeout(()=>wait(n+1),100);})(0);
})();
