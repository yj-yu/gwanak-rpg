/* 자전거 거치대와 공유 탈것 주차구역 (bike-rack.js) — window.BikeRack

   캠퍼스에 실제로 있는 주차 지점을 그대로 쓴다. 자료는 shared-parking.json, 만드는 법은
   tools/build_shared_parking.py 머리말에 적어 두었다. 86곳이고 그중 70곳이 캠퍼스 안이다.
     - 자전거 거치대 49곳 (서울대 캠퍼스맵 + 행정안전부 자전거보관소정보)
     - 개인형 이동장치 주차구역 30곳 (서울대 캠퍼스맵)
     - 따릉이 대여소 7곳 (OpenStreetMap)

   하는 일
   - 바닥 표시: 주차구역은 파란 사각 페인트, 거치대는 회색 띠. InstancedMesh 하나라 그리기 호출 +1.
     땅 높이에 맞춰 살짝 띄운다. 멀면 숨긴다(기본 260m).
   - 거치대에는 AssetLib 의 bike_rack 을, 탈것은 movement.js 의 buildVehicle 을 그대로 쓴다.
     세워 둔 것과 타는 것이 같은 모양이라야 뭘 빌리는지 눈으로 안다.
   - 개인형 이동장치 주차구역에는 공유 전기자전거를 세워 둔다. 타는 것과 같은 모양을 쓰려고
     movement.js 의 buildVehicle("ebike")를 받아 기하 하나로 합쳐 인스턴스로 찍는다.
     캠퍼스 전체가 아니라 가까운 165m 안만, 인스턴스 통 세 개를 돌려 쓴다. 그리기 호출 +3으로 고정.
   - 대여, 반납 규칙(gate): 공유 탈것은 주차구역이나 거치대 12m 안에서만 빌린다. 반납도 거기서만.
     구역 밖에서 내리려 하면 한 번 막고, 6초 안에 다시 누르면 견인료를 물고 두고 간다.
     movement.js 는 Move.on("ride")로 알림을 받고, 규칙은 여기 gate()에 묻는다.
   - 빌린 자리에서는 세워 둔 전기자전거가 한 대 줄고, 반납하면 그 구역에 다시 선다.
   - 2026-12-26: 부품 상자가 켜져 있으면 거치대와 탈것은 kit-yard.js 가 블렌더 부품으로 놓는다(API.kit). 자리마다 한 번만 놓고
     빌린 한 대만 숨겼다 다시 보인다. 부품을 못 받으면(?kit=0, WebGL1) 위의 인스턴스 통이 그대로 나온다.

   API: window.BikeRack = { ready, spots(), nearest(x,z,kind), inZone(x,z,kind), count(), props(),
                            gate(phase,x,z,kind), took(x,z,kind), FEE, ZONE } */
(function(){
"use strict";
if(window.BikeRack)return;

const L=(k,e,...a)=>{let s=window.I18N&&I18N.L?I18N.L(k,e):k;
  if(a.length){let i=0;s=s.replace(/\{[s#]\}/g,()=>{const v=a[i++];return v==null?"":String(v);});}return s;};
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const toast=t=>{try{window.__g.toast(t);}catch(_){}};

const ZONE=12;      // 이 거리 안이면 주차구역에 세운 것으로 본다(m)
const REACH=5;      // 이 거리 안에 선 탈것만 "내 앞"으로 본다. 버튼과 B 가 쓴다(m)
const FACE=1.6;     // 바라보는 쪽에 있는 탈것을 이만큼 당겨 준다(m)
const GAP=1.7;      // 한 자리에 여러 대를 세울 때 사이 간격(m). 좁으면 어느 걸 고르는지 알 수 없다
const FEE=2000;     // 구역 밖에 버리고 갔을 때 견인료(원)
const TIP=1000;     // 구역에 제대로 세우면 돌려주는 보증금(원)
const FAR=260;      // 이보다 멀면 바닥 표시를 숨긴다(m)

const API=window.BikeRack={ready:false,FEE,ZONE,REACH,
  spots:()=>SPOTS.slice(),count:()=>SPOTS.length,
  nearest,inZone,gate,took,at,offer,front,closest,stock,
  props:()=>Y?kitCount():({rack:rackIM?rackIM.count:0,bike:bikeIM?bikeIM.count:0,ebike:ebIM?ebIM.count:0,
              share:shIM?shIM.count:0,placed:PLACED.length})};

let G=null,SPOTS=[],mesh=null,lastPay=0;

/* ───────── 자료 ───────── */
async function load(){
  try{
    const r=await fetch("shared-parking.json",{cache:"force-cache"});
    if(!r.ok)throw new Error("HTTP "+r.status);
    const d=await r.json();
    SPOTS=(d.spots||[]).filter(s=>isFinite(s.x)&&isFinite(s.z));
    // Compare the unmodified survey before separating neighbouring stations.
    for(const s of SPOTS){
      const b=BAYS[s.id];
      if(b&&s.x===b[0]&&s.z===b[1])s._bay=b;
    }
    spread();
    for(const s of SPOTS)if(s._bay)s._c=[s._bay[2],s._bay[3]];
    API.attr=d.attr||"";
  }catch(e){console.warn("[BIKERACK] shared-parking.json",e);SPOTS=[];}
  return SPOTS.length;
}

/* kind: "pm"(킥보드 주차구역), "rack"(자전거 거치대), "rental"(따릉이), 생략하면 아무 데나 */
function nearest(x,z,kind){
  let best=null,bd=Infinity;
  for(const s of SPOTS){
    if(kind&&s.k!==kind)continue;
    const dx=s.x-x;if(dx>=bd||dx<=-bd)continue;
    const dz=s.z-z;if(dz>=bd||dz<=-bd)continue;
    const d=Math.hypot(dx,dz);
    if(d<bd){bd=d;best=s;}
  }
  return best?{spot:best,dist:bd}:null;
}
function inZone(x,z,kind){const n=nearest(x,z,kind);return !!(n&&n.dist<=ZONE);}

/* 킥보드와 전기자전거는 킥보드 주차구역, 공유 자전거는 거치대와 대여소에 세운다 */
function parkable(x,z,kind){
  const ks=(kind&&ZONES[kind])||["pm","rack","rental"];
  let best=null;
  for(const k of ks){const n=nearest(x,z,k);if(n&&n.dist<=ZONE&&(!best||n.dist<best.dist))best=n;}
  return best;
}

/* 실제 자료에는 거치대와 킥보드 주차구역이 2m 거리로 겹친 곳이 있다(경영대 58동).
   그대로 두면 소품이 포개지고 한 걸음에 버튼이 🚲 와 🚴 사이를 오간다. 조금씩 떼어 놓는다. */
function spread(){
  const MIN=11;
  for(let i=0;i<SPOTS.length;i++)for(let j=i+1;j<SPOTS.length;j++){
    const a=SPOTS[i],b=SPOTS[j];
    if((a.k==="pm")===(b.k==="pm"))continue;      // 같은 쪽(둘 다 공유 자전거 자리)은 둔다
    let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(d>=MIN)continue;
    if(d<0.01){dx=1;dz=0;d=1;}
    const k=(MIN-d)/2/d;
    a.x-=dx*k;a.z-=dz*k;b.x+=dx*k;b.z+=dz*k;
    a._c=b._c=null;
  }
}

/* 이 자리에 세워 둔 공유 탈것. 자리 id 로 정해지니 갈 때마다 같다 */
function stock(sp){
  if(sp._st)return sp._st;
  const R=seeded(hash(sp.id)+7);
  if(sp.k==="pm"){const a=1+Math.floor(R()*2),b=Math.floor(R()*2);
    sp._st=R()<0.5?{share:a,ebike:b}:{share:b,ebike:a};}   // 킥보드와 전기자전거가 섞여 선다
  else sp._st={cycle:2+Math.floor(R()*4)};                 // 거치대, 대여소는 공유 자전거
  return sp._st;
}
/* 가장 가까이 세워 둔 공유 탈것 한 대(거리 제한 없이) */
function closest(x,z){
  let best=null,bd=1e9;
  for(const p of PLACED){
    const dx=p.x-x;if(dx>=bd||dx<=-bd)continue;
    const dz=p.z-z;if(dz>=bd||dz<=-bd)continue;
    const d=Math.hypot(dx,dz);if(d<bd){bd=d;best=p;}
  }
  return best?{kind:best.kind,name:best.name,id:best.id,dist:bd,x:best.x,z:best.z}:null;
}
/* 지금 내 앞(REACH 안)에 서 있는 공유 탈것. 버튼이 보여 주고 B 가 이걸 탄다.
   여러 대가 나란히 서 있으면 거리만으로는 어느 걸 고르는지 알 수 없다.
   바라보는 쪽에 있는 것을 FACE 만큼 당겨 준다. 보고 있는 걸 탄다. */
function pickPlaced(x,z,yaw){
  let best=null,bs=1e9;
  for(const p of PLACED){
    const dx=p.x-x;if(dx>REACH||dx< -REACH)continue;
    const dz=p.z-z;if(dz>REACH||dz< -REACH)continue;
    const d=Math.hypot(dx,dz);if(d>REACH)continue;
    let sc=d;
    if(yaw!=null&&d>0.3)sc-=((dx*Math.sin(yaw)+dz*Math.cos(yaw))/d)*FACE;
    if(sc<bs){bs=sc;best=p;}
  }
  return best;
}
function offer(x,z,yaw){
  const best=pickPlaced(x,z,yaw);
  return best?{kind:best.kind,name:best.name,id:best.id,x:best.x,z:best.z,
               dist:Math.hypot(best.x-x,best.z-z)}:null;
}
/* 플레이어가 보고 있는 쪽으로 고른 한 대 */
function front(){const P=G&&G.P;return P?offer(P.x,P.z,P.yaw):null;}

/* 지금 선 자리가 거치대인지 킥보드 주차구역인지. UI 와 movement.js 가 쓴다 */
function at(x,z){
  const pm=nearest(x,z,"pm"),rk=nearest(x,z,"rack");
  const n=(pm&&pm.dist<=ZONE)?pm:((rk&&rk.dist<=ZONE)?rk:null);   // 둘 다 가까우면 주차구역이 먼저
  return n?{k:n.spot.k,id:n.spot.id,dist:n.dist,name:spotName(n.spot)}:null;
}

/* ───────── 바닥 표시 ───────── */
// Fitted footprints for traffic, walls and hillside parking.
// Anchor each correction to this revision of shared-parking.json. Keep x,z
// unchanged for returns and rental checks.
// [original x, z, display x, z, yaw in degrees, width, depth, optional hoop spacing]
const BAYS={
  p04:[578.2,-350.6,576.52,-350.12,87.6,2.66,1.49],
  p08:[180.3,-272.8,178.86,-274.24,-0.9,4.36,1.96],
  p11:[74.8,-154.9,80.8,-159.46,-90.6,4.36,1.96],
  p14:[7.8,-47.7,4.712,-48.469,-177.7,2.66,1.49],
  p20:[-198.4,411.7,-196.96,410.02,-96,4.36,1.96],
  p26:[6.8,724.4,3.44,730.64,178.9,4.36,1.96],
  p29:[112.2,1480.9,100.68,1481.14,89.5,2.66,1.96],
  r65:[122.5,257.1,121.78,256.14,89.9,3.9,1.16],
  r71:[-53.5,533.2,-50.86,529.84,-0.5,3.9,1.16],
  r73:[-169.6,609.6,-169.36,608.88,80.6,4.4,1.26],
  p01:[102.5,-536.8,102.5,-536.8,0,4.36,1.96],
  p06:[225.4,-305.2,225.4,-305.2,153.5172,2.66,1.96],
  p10:[-139,-159.1,-139,-159.1,123.0239,4.36,1.96],
  p12:[634.2,-120.2,634.2,-120.2,5.1413,2.66,1.96],
  p13:[606.7,-58.3,606.7,-58.3,99.0579,2.66,1.96],
  p15:[273.7,18.6,273.7,18.6,0,0.96,1.49],
  p19:[17.8,271,17.8,271,42.0318,2.66,1.96],
  p23:[41.4,544.6,41.4,544.6,86.668,2.66,1.96],
  p25:[-41.1,653.8,-41.1,653.8,-174.4069,0.96,1.49],
  p28:[105.3,1333.6,106.45,1333.6,1.5,0.96,1.96],
  r30:[739.7,-1102.7,739.7,-1102.7,-164.5839,3.9,1.16],
  r34:[120.1,-712.4,120.1,-712.4,50.2869,3.9,1.16],
  r36:[-483.4,-688.5,-483.4,-688.5,0,3.9,1.16],
  r37:[-541.6,-619,-541.6,-619,0,3.9,1.16],
  r44:[630.2,-322.2,630.2,-317.2,-178.4378,3.9,1.16],
  r46:[28.6,-231.8,28.6,-231.8,-105.7642,4.4,1.26],
  r47:[670.2,-170.6,670.2,-170.6,4.2142,3.9,1.16],
  r51:[632.1,-51.7,632.1,-51.7,-169.992,3.9,1.16],
  r52:[14.5,-48.3,16.6281,-48.4906,-135.1697,4.4,1.26],
  r55:[638.5,67.7,638.5,67.7,-64.7761,3.9,1.16],
  r58:[650.4,132.8,650.4,132.8,-168.6901,3.9,1.16],
  r61:[363.1,178.1,363.1,178.1,-121.8953,3.9,1.16],
  r76:[7,919.2,7,919.2,0,3.9,1.16],
  r82:[-573.3,-818.9,-573.3,-818.9,0,4.7,1.16],
  r83:[631.3,-780.1,631.3,-780.1,82.4316,4.7,1.16],
  r84:[594.3,-770.2,594.3,-770.2,-96.3189,4.7,1.16],
  p03:[-239.1,-400.3,-236.22,-403.42,-98.7,2.66,1.96],
  p09:[703.4,-195.7,702.2,-192.82,167.4,2.66,1.96],
  r32:[-1013.6,-933,-1013.6,-933.72,-1.3,3.9,1.16],
  r35:[166,-694.4,167.44,-690.08,-38.2,3.9,1.16],
  r41:[-247.4,-422.9,-243.32,-423.38,-88.1,3.9,1.16],
  r57:[595.8,122.3,594.12,127.82,-69.8,3.9,1.16],
  r59:[-92.2,153.3,-94.84,152.82,50,3.9,1.16],
  r60:[610.5,159,610.5,159.72,-1,3.9,1.16],
  r62:[201.2,191.2,203.36,191.68,-128.9,3.9,1.16],
  r75:[68.4,759.1,71.76,759.58,-89,3.9,1.16],
  r78:[112.7,1357.1,108.62,1355.18,53.7,3.9,1.16],
  r79:[681.9,-1089.7,678.78,-1089.94,75.7,4.7,1.16],
  r81:[-1091.1,-936.2,-1088.94,-941.48,-18.4,4.7,1.16],
  p16:[643.5,146.3,639.66,149.18,87.9,2.66,1.96],
  r85:[-148,-563.3,-151.12,-564.74,23.9,4.7,1.16],
  p22:[6.2,540.2,7.88,536.84,88.1,2.56,1.86],
  r68:[-181.3,393.8,-187.3,398.84,108.7,3.9,1.16],
  p00:[165.5,-565.3,165.5,-565.3,9.7,2.66,1.96],
  p17:[315.3,213.5,313.14,216.86,58.2,4.36,1.96],
  p18:[171.6,228.2,171.72,227.36,-87.5,2.66,1.96],
  r49:[709.6,-159.6,709.84,-159.6,-88.6,3.9,1.16],
  r80:[-777.6,-961.5,-777.6,-961.02,179.3,4.7,1.16],
  p05:[81.4,-344,75.649,-341.424,-110,0.96,1.96],
  p07:[268.5,-278,262.02,-272.72,178.4,0.96,1.49],
  p24:[42.4,615.9,42.4,616.38,-178.2,0.96,1.49],
  r33:[-1136,-928.6,-1141.04,-923.8,89.4,3.9,1.16],
  r42:[83.6,-343.6,92.471,-343.056,-100,3.9,1.16],
  r45:[578.7,-316,578.7,-310.96,115.3,3.9,1.16],
  r50:[671.7,-116.2,666.18,-120.28,116.3,3.9,1.16],
  r53:[607,7.2,612.52,2.64,-1,3.9,1.16],
  r64:[406.2,237.4,405.48,241.72,88,3.9,1.16],
  r67:[-52.3,359.9,-44.38,361.58,-109.7,3.9,1.16],
  r69:[123.7,398.1,122.5,400.02,88.6,3.9,1.16],
  r70:[-80.6,494.6,-90.92,491.72,-127.7,3.9,1.16],
  r74:[-38.8,667.5,-39.76,667.5,96.8,3.9,1.16],
  r77:[70.6,1285.3,74.68,1286.02,-91.2,3.9,1.16],
  r63:[295.1,219,296.78,219.96,-126,3.9,1.16],
  r38:[704.9,-552.6,707.3,-552.6,84.7,4.4,1.26],
  r39:[727.8,-551.1,727.56,-551.58,-92.3,4.4,1.26],
  r40:[647.4,-532.3,647.47,-541.35,90,4.4,1.04],
  r54:[568.5,43.7,572.58,44.18,-89.45,4.4,1.26],
  r56:[621.7,118.2,623.48,117.2,115,3.9,1.16],
  r48:[736,-165.3,728.8,-165.78,2.9,3.9,1.16],
  r31:[-994.1,-952.5,-994.34,-959.46,46,3.9,1.16],
  r43:[127.6,-336.3,128.08,-346.38,175,3.9,1.16],
  // 학생회관 옆은 폭이 좁아 같은 다섯 칸을 66cm 간격으로 놓는다.
  r66:[-69.6,267,-63.69,257.99,205.6,3.12,1.12,0.66],
  r72:[7.9,551.4,1.66,551.4,95.5,3.9,1.16],
  p02:[84.6,-436.1,83.2,-433.68,180,4.24,1.52],
  p21:[136,428.3,133.2,431.4,180,1.06,1.52],
  p27:[81.6,772.7,83,772.7,90,2.62,1.96],
};
function fitPaint(m,s,sc){
  const [,,x,z,degrees,w,d]=s._bay,angle=degrees*Math.PI/180;
  const height=(u,v)=>G.standingHeight(x+u,z+v);
  m.makeRotationY(angle).scale(sc.set(w,1,d)).setPosition(x,height(0,0)+.015,z);
  const e=m.elements;
  // Sample once along each axis of the stripe. Keep horizontal dimensions.
  const rise=(u,v)=>height(u/2,v/2)-height(-u/2,-v/2);
  e[1]=rise(e[0],e[2]);e[9]=rise(e[8],e[10]);
  e[4]=-e[0]*e[1]/(w*w)-e[8]*e[9]/(d*d);
  e[6]=-e[2]*e[1]/(w*w)-e[10]*e[9]/(d*d);
  s._y=e[13];s._gx=-e[4];s._gz=-e[6];
}
function build(){
  const THREE=window.THREE;if(!THREE||!G||!G.scene||!SPOTS.length)return;
  const geo=new THREE.PlaneGeometry(1,1);
  geo.rotateX(-Math.PI/2);
  const mat=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.78,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  // 노면 도색: 흰 테두리 10cm 안쪽에 색칠, 바퀴에 닳아 아스팔트가 비친다
  mat.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec4 vPad;varying vec2 vPadAt;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvec2 padSize=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));vPad=vec4(position.xz*padSize,padSize*.5);vPadAt=instanceMatrix[3].xz+position.xz*padSize;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>",`#include <common>
varying vec4 vPad;varying vec2 vPadAt;
float padHash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float padNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(padHash(i),padHash(i+vec2(1,0)),f.x),mix(padHash(i+vec2(0,1)),padHash(i+vec2(1,1)),f.x),f.y);}`)
      .replace("#include <color_fragment>",`#include <color_fragment>
vec2 padIn=vPad.zw-abs(vPad.xy);float padEdge=min(padIn.x,padIn.y),padAA=max(fwidth(padEdge),.004);
float padLine=1.-smoothstep(.10-padAA,.10+padAA,padEdge);
float padWear=smoothstep(.30,.78,padNoise(vPadAt*3.1)*.55+padNoise(vPadAt*23.)*.45);
diffuseColor.rgb=mix(diffuseColor.rgb*.78,vec3(.62,.63,.60),padLine);
diffuseColor.a*=(1.-padWear*.62)*smoothstep(0.,padAA*2.,padEdge);`);
  };
  mat.customProgramCacheKey=()=>"bike-pad-1";
  mesh=new THREE.InstancedMesh(geo,mat,SPOTS.length);
  mesh.name="bikeRackPaint";
  mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(SPOTS.length*3),3);
  mesh.frustumCulled=false;
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),pos=new THREE.Vector3();
  const col=new THREE.Color();
  SPOTS.forEach((s,i)=>{
    const y=T(()=>G.standingHeight(s.x,s.z),0)+0.03;
    // 주차구역은 넓은 사각, 거치대는 가늘고 긴 띠, 대여소는 가장 넓게
    const w=s.k==="pm"?3.2:s.k==="rental"?3.6:3.4, d=s.k==="pm"?2.0:s.k==="rental"?2.2:1.1;
    pos.set(s.x,y,s.z);sc.set(w,1,d);
    m.compose(pos,q,sc);
    if(s._bay)fitPaint(m,s,sc);
    mesh.setMatrixAt(i,m);
    col.set(s.k==="pm"?0x3d7bd6:s.k==="rental"?0x2e9e6b:0x9aa3a9);
    mesh.setColorAt(i,col);
    if(!s._bay)s._y=y;
  });
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  G.scene.add(mesh);
  // Idle loading can run before the roads finish grading the ground.
  const R=window.Roads;
  if(R&&!R.ready&&!R.off)R.whenReady?.(()=>{
    SPOTS.forEach((s,i)=>{if(s._bay){fitPaint(m,s,sc);mesh.setMatrixAt(i,m);}});
    mesh.instanceMatrix.needsUpdate=true;
    if(!Y&&rackIM)refresh(true);
  });
}

/* ───────── 실제 거치대와 자전거 ─────────
   가까운 곳만 인스턴스 통(거치대 16, 자전거 40)에 담아 돌려 쓴다. 멀어지면 count를 줄여 그리지 않는다. */
const RACK_MAX=16,BIKE_MAX=40,EB_MAX=20,SH_MAX=20,SHOW=165,MOVED=25;
let rackIM=null,bikeIM=null,ebIM=null,shIM=null,lastAt=null,timer=0;
const PLACED=[];    // 지금 그려 둔 공유 탈것 한 대 한 대. 버튼과 B가 이걸 본다
/* 탈것마다 빌리고 반납할 수 있는 자리 종류 */
const ZONES={share:["pm"],ebike:["pm"],cycle:["rack","rental"]};

function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function seeded(n){let s=(n%2147483646)+1;return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};}

/* 좌표가 건물이나 찻길 위에 떨어지면 몇 m 옆의 빈자리로 옮긴다 */
function clearAt(x,z){
  const free=(a,b)=>{if(T(()=>G.buildingAt(a,b,1.4),null))return false;
    const R=window.Roads;if(R&&R.ready&&T(()=>R.isRoad(a,b),false))return false;return true;};
  if(free(x,z))return [x,z];
  for(let r=2.5;r<=9;r+=2.5)for(let i=0;i<8;i++){const q=i*Math.PI/4,a=x+Math.cos(q)*r,b=z+Math.sin(q)*r;if(free(a,b))return [a,b];}
  return [x,z];
}

/* 메시 여럿짜리 그룹을 정점색 기하 하나로 합친다. 인스턴스로 찍으려면 재질이 하나여야 한다 */
function flatten(grp){
  const TH=window.THREE;grp.updateMatrixWorld(true);
  let vertices=0,indices=0;
  const parts=[];
  grp.traverse(o=>{
    const g=o.geometry,p=g?.attributes?.position;
    if(!o.isMesh||!p)return;
    parts.push(o);vertices+=p.count;indices+=g.index?g.index.count:p.count;
  });
  // Keep indexed wheels and tubes. Transform each source vertex once.
  const pos=new Float32Array(vertices*3),nor=new Float32Array(vertices*3),col=new Float32Array(vertices*3);
  const order=vertices>65535?new Uint32Array(indices):new Uint16Array(indices);
  const v=new TH.Vector3(),c=new TH.Color(),nm=new TH.Matrix3();
  let base=0,offset=0;
  for(const o of parts){
    const {index,attributes:{position:p,normal:n}}=o.geometry;
    nm.getNormalMatrix(o.matrixWorld);c.set(o.material?.color||0xffffff);
    for(let i=0;i<p.count;i++){
      const at=(base+i)*3;
      v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(pos,at);
      if(n)v.fromBufferAttribute(n,i).applyNormalMatrix(nm).normalize().toArray(nor,at);
      else nor[at+1]=1;
      c.toArray(col,at);
    }
    const count=index?index.count:p.count;
    for(let i=0;i<count;i++)order[offset++]=base+(index?index.getX(i):i);
    base+=p.count;
  }
  const geo=new TH.BufferGeometry();
  geo.setIndex(new TH.BufferAttribute(order,1));
  geo.setAttribute("position",new TH.BufferAttribute(pos,3));
  geo.setAttribute("normal",new TH.BufferAttribute(nor,3));
  geo.setAttribute("color",new TH.BufferAttribute(col,3));
  geo.computeBoundingSphere();return geo;
}

/* 주차구역에 세워 둘 공유 탈것. 타는 것과 같은 모양(movement.js) */
function vehMesh(kind,max){
  const TH=window.THREE;
  const mk=T(()=>window.Move.buildVehicle,null);
  if(!mk)return null;
  const geo=flatten(mk(kind));
  if(!geo.attributes.position.count)return null;
  // The riding mesh includes the tyre below the nominal wheel radius.
  geo.computeBoundingBox();geo.translate(0,-geo.boundingBox.min.y,0);
  const im=new TH.InstancedMesh(geo,new TH.MeshLambertMaterial({vertexColors:true}),max);
  im.name="bikeRack:"+kind;im.count=0;im.castShadow=true;im.frustumCulled=false;
  im.instanceMatrix.setUsage(TH.DynamicDrawUsage);im.userData.__pfDone=1;
  G.scene.add(im);return im;
}

/* ───────── 부품 상자로 그리기 ─────────
   yard 는 kit-yard.js 가 넘겨주는 도구: face(x,z) 가까운 벽을 보는 방향, park(종류,x,z,yaw) 탈것 하나, rack(x,z,yaw,{...}) 거치대 줄.
   park 와 rack 은 {x,z,show(bool)} 을 돌려준다. 거치대에는 공유 자전거 옆에 개인 자전거도 섞어 세운다 */
let Y=null,ownRack=false;
// Fallback vehicle batches own their flattened geometry and material.
// AssetLib models and the street material are shared with other objects.
function retireFallback(){
  if(!rackIM)return;
  clearInterval(timer);timer=0;
  for(const im of [rackIM,bikeIM,ebIM,shIM])if(im){
    im.removeFromParent();im.dispose();
    if(im!==rackIM||ownRack)im.geometry.dispose();
    if(im!==rackIM)im.material.dispose();
  }
  rackIM=bikeIM=ebIM=shIM=null;
  PLACED.length=0;
}
const COVER={r38:0x4d8a68,r39:0x4d8a68,r40:0x4d8a68,r46:0x9fb0b8,r54:0x9fb0b8,r73:0x9fb0b8,r52:0x8c979d};// 지붕 있는 거치대(로드뷰와 OSM 기록): 933동 녹색 덮개, 902동 차양
API.kit=function*(yard){
  const swap=rackIM&&yard.stageRacks?.(),batch=swap||yard;
  if(!swap){Y=yard;retireFallback();}
  for(const sp of SPOTS){
    const st=stock(sp),R=seeded(hash(sp.id)+29),[cx,cz]=sp._c||(sp._c=clearAt(sp.x,sp.z)),yaw=sp._yaw=sp._bay?sp._bay[4]*Math.PI/180:yard.face(cx,cz);
    sp._v=[];
    if(sp.k==="pm"){
      const list=[];for(const k of ["share","ebike"])for(let j=0;j<(st[k]||0);j++)list.push(k);
      list.forEach((kind,k)=>{const lx=(k-(list.length-1)/2)*GAP,x=cx+lx*Math.cos(yaw),z=cz-lx*Math.sin(yaw);sp._v.push({kind,...batch.park(kind,x,z,yaw+(R()-.5)*.16)});});
    }else for(const v of batch.rack(cx,cz,yaw,{n:sp.k==="rental"?6:5,share:st.cycle||0,pitch:sp._bay?.[7],fill:sp.k==="rental"?.12:.35+R()*.35,roof:COVER[sp.id]}))sp._v.push({kind:"cycle",...v});
    yield;
  }
  // Keep the old offer alive through the last yield. A player may have
  // borrowed a vehicle in the meantime, so apply the current slot last.
  if(swap){Y=yard;retireFallback();swap.reveal();}
  kitRefresh();clearInterval(timer);timer=setInterval(()=>{try{hint();}catch(e){console.warn("[BIKERACK]",e);}},600);
};
// 같은 종류가 여러 대여도 고른 자리 한 곳만 비운다. 반납할 때 나머지는 그대로 둔다.
function missing(id){return rented&&rented.id===id?rented.slot:-1;}
function kitRefresh(){
  PLACED.length=0;
  for(const sp of SPOTS){
    if(!sp._v)continue;
    const gone=missing(sp.id),name=spotName(sp);
    for(let slot=0;slot<sp._v.length;slot++){
      const v=sp._v[slot],away=slot===gone;
      if(v.away!==away&&(away||v.away)){v.show(!away);v.away=away;}
      if(!away){v.id=sp.id;v.slot=slot;v.name=name;PLACED.push(v);}
    }
  }
}
function kitCount(){
  const P=G&&G.P,o={rack:0,bike:0,ebike:0,share:0,placed:PLACED.length,kit:true};if(!P)return o;
  for(const s of SPOTS)if(s._v&&s.k!=="pm"&&rackDistance(s,P,SHOW)<SHOW)o.rack++;
  for(const p of PLACED)if(rackDistance(p,P,SHOW)<SHOW)o[p.kind==="cycle"?"bike":p.kind]++;
  return o;
}

function props(old){
  // 부품 상자가 켜져 있으면 kit-yard.js 를 기다린다. 부품을 못 받았다고 하면 옛 모양으로
  if(!old&&window.Kit&&!Kit.off){
    let n=0;
    const iv=setInterval(()=>{
      if(Y){clearInterval(iv);return;}
      // A loaded KitYard may still be queued behind distant buildings.
      const P=G.P;
      if(window.KitYard?.state==="off"||++n>90||
         (window.__rpg?.started&&P&&!P.inside&&rackNearby(P,ZONE*2))){
        clearInterval(iv);props(true);
      }
    },1000);
    return;
  }
  const AL=window.AssetLib,TH=window.THREE;
  if(!AL||!AL.get||!TH)return;
  // 거치대 모양은 street-props.js 의 스테인리스 U자관을 쓰고, 꺼져 있으면 예전 모델을 받는다
  const SP=window.StreetProps;
  Promise.all([SP?{id:"props",geometry:SP.shapes.rack(),material:SP.material}:AL.get("bike_rack")]).then(([ra])=>{
    if(Y){if(SP)ra.geometry.dispose();return;}
    ownRack=!!SP;
    const im=new TH.InstancedMesh(ra.geometry,ra.material,RACK_MAX);im.name="bikeRack:"+ra.id;im.count=0;
    im.instanceMatrix.setUsage(TH.DynamicDrawUsage);im.userData.__pfDone=1;im.frustumCulled=false;G.scene.add(im);
    rackIM=im;
    // 세워 둔 것과 타는 것이 같은 모양이어야 한다. 셋 다 movement.js 가 만든 그 탈것이다
    try{bikeIM=vehMesh("cycle",BIKE_MAX);ebIM=vehMesh("ebike",EB_MAX);shIM=vehMesh("share",SH_MAX);}
    catch(e){console.warn("[BIKERACK] 공유 탈것",e);}
    if(!bikeIM)return;
    refresh(true);
    // 프레임 수로 세면 느린 기기에서 몇 초에 한 번밖에 안 돈다. 시간으로 센다
    clearInterval(timer);timer=setInterval(()=>{try{refresh(false);hint();}catch(e){console.warn("[BIKERACK]",e);}},600);
  }).catch(e=>console.warn("[BIKERACK] 모델",e));
}

function rackDistance(s,P,r){
  const dx=s.x-P.x;if(dx>=r||dx<=-r)return r;
  const dz=s.z-P.z;if(dz>=r||dz<=-r)return r;
  return Math.hypot(dx,dz);
}
function rackNearby(P,r){
  for(const s of SPOTS)if(rackDistance(s,P,r)<r)return true;
  return false;
}
// 재사용하는 목록에는 번호만 둔다. 거리 동점이면 원래 순서대로 그린다.
const rackOrder=[],rackRanges=[];
function orderRacks(P){
  rackOrder.length=0;
  for(let i=0;i<SPOTS.length;i++){
    const d=rackDistance(SPOTS[i],P,SHOW);
    if(d<SHOW){rackRanges[i]=d;rackOrder.push(i);}
  }
  return rackOrder.sort((a,b)=>rackRanges[a]-rackRanges[b]);
}
function refresh(force){
  if(Y)return kitRefresh();
  if(!rackIM||!G||!G.P)return;
  const TH=window.THREE,P=G.P;
  if(!force&&lastAt&&Math.hypot(P.x-lastAt[0],P.z-lastAt[1])<MOVED)return;
  lastAt=[P.x,P.z];
  const m=new TH.Matrix4(),a=m.elements;
  const put=(im,i,x,y,z,ry,sp)=>{
    const gx=sp._gx||0,gz=sp._gz||0;
    m.makeRotationY(ry).setPosition(x,y,z);
    const rise=gx*a[8]+gz*a[10];
    if(im===rackIM){
      // Follow both rails across the bay while keeping the uprights vertical.
      a[1]=gx*a[0]+gz*a[2];a[9]=rise;
    }else if(rise){
      // Pitch the rigid vehicle along its axle line without leaning sideways.
      const c=1/Math.sqrt(1+rise*rise),s=rise*c;
      a[4]=-s*a[8];a[5]=c;a[6]=-s*a[10];
      a[8]*=c;a[9]=s;a[10]*=c;
    }
    im.setMatrixAt(i,m);
  };
  let ri=0,bi=0,ei=0,si=0;PLACED.length=0;
  for(const i of orderRacks(P)){
    const sp=SPOTS[i];
    if(ri>=RACK_MAX&&ei>=EB_MAX&&si>=SH_MAX)break;
    const st=stock(sp),R=seeded(hash(sp.id)+29);
    const [cx,cz]=sp._c||(sp._c=clearAt(sp.x,sp.z));
    const y=T(()=>G.standingHeight(cx,cz),null);   // 포장면 위에 세운다. hAt 은 지형이라 길 밑으로 묻힌다
    const gy=(y==null||!isFinite(y))?T(()=>G.hAt(cx,cz),0):y;
    const gone=missing(sp.id);
    const nm=spotName(sp);
    if(sp.k==="pm"){                       // 킥보드 주차구역: 킥보드와 전기자전거가 섞여 선다
      const angle=R()*Math.PI*2,ry=sp._bay?sp._bay[4]*Math.PI/180:angle,c=Math.cos(ry),sn=Math.sin(ry);
      const list=[];
      for(const k of ["share","ebike"])for(let j=0;j<(st[k]||0);j++)list.push(k);
      for(let k=0;k<list.length;k++){
        const kind=list[k],lx=(k-(list.length-1)/2)*GAP;
        const x=cx+lx*c,z=cz-lx*sn,ry2=ry+(R()-0.5)*0.2;
        if(k===gone)continue;
        const h=sp._bay?G.standingHeight(x,z):gy;
        if(kind==="ebike"){if(!ebIM||ei>=EB_MAX)continue;put(ebIM,ei++,x,h,z,ry2,sp);}
        else{if(!shIM||si>=SH_MAX)continue;put(shIM,si++,x,h,z,ry2,sp);}
        PLACED.push({kind,x,z,id:sp.id,name:nm,slot:k});
      }
      continue;
    }
    if(ri>=RACK_MAX)continue;              // 거치대, 대여소: 공유 자전거
    const angle=R()*Math.PI,ry=sp._bay?sp._bay[4]*Math.PI/180:angle,c=Math.cos(ry),sn=Math.sin(ry);
    put(rackIM,ri++,cx,gy,cz,ry,sp);
    const n=st.cycle||0;
    for(let k=0;k<n&&bi<BIKE_MAX;k++){
      const lx=(k-(n-1)/2)*(sp._bay?.[7]||.8),x=cx+lx*c,z=cz-lx*sn;
      const yaw=ry+(R()-0.5)*0.14;
      if(k===gone)continue;
      put(bikeIM,bi++,x,sp._bay?G.standingHeight(x,z):gy,z,yaw,sp);
      PLACED.push({kind:"cycle",x,z,id:sp.id,name:nm,slot:k});
    }
  }
  rackIM.count=ri;bikeIM.count=bi;if(ebIM)ebIM.count=ei;if(shIM)shIM.count=si;
  const hide=!!P.inside;
  for(const im of [rackIM,bikeIM,ebIM,shIM])if(im){im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();im.visible=!hide;}
}

/* 멀면 숨겨서 그리기 비용을 아낀다. 몇 프레임에 한 번만 본다 */
let tick=0;
function frame(){
  if(!G||!G.P)return;
  if((tick++&31)!==0)return;
  const P=G.P;
  if(mesh)mesh.visible=!P.inside&&rackNearby(P,FAR);
}

/* ───────── 대여, 반납 규칙 ─────────
   movement.js 가 타기 직전과 내리기 직전에 gate()에 묻는다. 막을 이유가 있으면 안내 글을 돌려준다. */
let askedAt=0,rented=null,hintAt=0,hintId="";
/* 그 탈것을 세울 수 있는 가장 가까운 자리 */
function zoneNear(x,z,kind){
  let best=null;
  for(const k of (ZONES[kind]||["pm","rack","rental"])){const n=nearest(x,z,k);if(n&&(!best||n.dist<best.dist))best=n;}
  return best;
}
function gate(phase,x,z,kind){
  if(!SPOTS.length)return null;
  const V=T(()=>window.Move.VEH[kind],null);
  if(!V||!V.share)return null;                 // 내 자전거는 아무 데서나
  const near=parkable(x,z,kind);
  if(near){askedAt=0;
    if(phase==="start"&&!offer(x,z,T(()=>G.P.yaw,null))){
      const c=closest(x,z);
      const V2=c&&T(()=>window.Move.VEH[c.kind],null);
      return (c&&c.dist<=ZONE*2)
        ? L("{s} 세워 둔 {s} 옆까지 가서 B ({#}m)","{s} Walk up to the parked {s} and press B ({#}m)",
            (V2&&V2.icon)||"🚲",(V2&&V2.name)||L("공유 자전거","Shared Bike"),Math.round(c.dist))
        : L("🅿️ {s}에 지금 세워 둔 게 없어요","🅿️ Nothing is parked at {s} right now",spotName(near.spot));}
    return null;}
  const n=zoneNear(x,z,kind);
  const where=n?L(" 가장 가까운 곳은 {s}, {#}m","Nearest: {s}, {#}m away",spotName(n.spot),Math.round(n.dist)):"";
  if(phase==="start")
    return L("🅿️ {s}은(는) 주차구역에서만 빌릴 수 있어요.","🅿️ You can only rent the {s} at a parking zone.",V.name)+where;
  const now=Date.now();
  if(now-askedAt>6000){askedAt=now;
    return L("🅿️ 여기는 주차구역이 아니에요. 한 번 더 누르면 견인료 {#}원을 물고 두고 갑니다.",
             "🅿️ Not a parking zone. Press again to leave it here and pay the {#} won towing fee.",FEE)+where;}
  askedAt=0;return null;                       // 두 번째는 통과(견인료는 onRide에서)
}
/* 주차구역에 들어서면 한 번 알려 준다. 세워 둔 걸 보고도 어떻게 타는지 몰랐다는 이야기가 있었다 */
function hint(){
  if(!G||!G.P||!SPOTS.length)return;
  const P=G.P;
  if(P.inside||P.riding||T(()=>window.Move.scooterState().riding,false))return;
  const o=front();
  if(!o){const f=nearest(P.x,P.z);if(f&&f.dist>ZONE*2.5)hintId="";return;}
  const now=Date.now();
  if(hintId===o.id&&now-hintAt<120000)return;
  hintId=o.id;hintAt=now;
  const V=T(()=>window.Move.VEH[o.kind],null);
  toast(L("{s} {s}, 여기서 {s}를 빌릴 수 있어요 (B)","{s} {s}. You can rent the {s} here (B)",
    (V&&V.icon)||"🚲",o.name,(V&&V.name)||L("공유 자전거","Shared Bike")));
}

/* 빌린 자리를 기억해 둔다. 그 자리에 세워 둔 전기자전거가 한 대 사라진다 */
function took(x,z,kind){
  const V=T(()=>window.Move.VEH[kind],null);
  if(!V||!V.share){rented=null;return;}
  const p=G?.P,o=(p&&pickPlaced(p.x,p.z,p.yaw))||pickPlaced(x,z);
  rented=(o&&o.kind===kind)?{id:o.id,kind,slot:o.slot}:null;
  lastAt=null;
  lastPay=0;   // 새로 빌렸으니 중복 방지 창을 푼다(짧게 두 번 타도 각각 견인료를 문다)
  try{refresh(true);}catch(_){}   // 빌린 한 대를 자리에서 바로 뺀다
}

/* ───────── 반납 규칙 ───────── */
function pay(n){
  if(!n)return;
  try{if(window.RPG&&RPG._&&RPG._.pay)RPG._.pay(n);else G.P.pay+=n;}catch(_){try{G.P.pay+=n;}catch(__){}}
  try{G.markSide&&G.markSide();}catch(_){}
}

function onRide(on){
  if(!G||!G.P)return;
  const P=G.P,kind=T(()=>window.Move.S.vehicle,"");
  // 내릴 때만, 공유 탈것만 본다. 내 자전거는 어디 세워도 벌금이 없다
  if(on||!T(()=>window.Move.VEH[kind].share,false))return;
  const near=parkable(P.x,P.z,kind);
  if(near){
    rented=null;lastAt=null;try{refresh(true);}catch(_){}
    pay(TIP);
    toast(L("🅿️ {s}에 잘 세웠어요. 보증금 {#}원 돌려받았어요",
      "🅿️ Parked properly at {s}. {#} won deposit refunded",spotName(near.spot),TIP));
    return;
  }
  const now=Date.now();
  if(now-lastPay<3000)return;   // 토글을 빨리 누를 때 두 번 물리지 않게
  lastPay=now;rented=null;lastAt=null;
  const fee=Math.max(0,Math.min(FEE,T(()=>P.pay,0)));   // 관악페이가 모자라면 있는 만큼만
  pay(-fee);
  const n=zoneNear(P.x,P.z,kind);
  toast(fee>=FEE
    ? L("🚨 주차구역 밖이라 견인됐어요. 견인료 {#}원","🚨 Towed: parked outside a zone. {#} won fee",FEE)
    : L("🚨 주차구역 밖이라 견인됐어요. 관악페이가 모자라 {#}원만 냈어요",
        "🚨 Towed: parked outside a zone. Only {#} won could be charged",fee));
  if(n)toast(L("🅿️ 가장 가까운 주차구역은 {s}, {#}m","🅿️ Nearest parking zone: {s}, {#}m away",
    spotName(n.spot),Math.round(n.dist)));
}

function spotName(s){
  const en=window.I18N&&I18N.lang==="en";
  return (en&&s.en)||s.n||L("이름 없는 주차구역","unnamed parking zone");
}

/* ───────── 시작 ───────── */
function boot(){
  G=window.__g;
  if(!G||!G.P||!G.scene||!window.THREE||!G.standingHeight){setTimeout(boot,300);return;}
  load().then(n=>{
    if(!n)return;
    build();
    props();
    API.ready=true;
    try{if(window.Move&&Move.on)Move.on("ride",onRide);}catch(_){}
    let bad=0;const f=()=>{try{frame();}catch(e){if(bad++<3)console.warn("[BIKERACK] frame",e);}requestAnimationFrame(f);};
    requestAnimationFrame(f);
    console.log("[BIKERACK] ready",SPOTS.length);
  });
}
// 첫 화면을 늦추지 않게 한가할 때 받는다
if(window.requestIdleCallback)requestIdleCallback(()=>boot(),{timeout:8000});
else setTimeout(boot,4000);
})();
