/* 구역별 장소 소품 (zone-assets.js) — 2026-11-29 구역 에셋 스레드
   사용자 요청: "공대 로봇이나 인문대쪽 꽃 많은거나 암튼 여러가지 에셋도 무리 없을 정도면 다 추가해"
   캠퍼스 구역마다 그 장소다운 소품을 놓는다. 거의 전부 코드 도형(정점색, assets.js 의 MAT 공유),
   Higgsfield 생성물은 공대 상징 로봇 조형물 하나(models/hf/eng-robot.glb, 가까이 갈 때만 받음, models/hf/props.json).
   구역(동 번호 기준)
   - eng  공대 신공학관(301, 302, 303동 일대): 상징 로봇 조형물, 로봇 팔 시연 셀(움직임), 자율주행 배달 로봇(보행로를 돌아다님),
          드론(공중 선회)과 착륙장, 실험 장비 상자, 태양광 패널, 학생 제작 차량(포뮬러, 태양광차), 공학 동아리 부스, 가스통 보관함, 공사 펜스
   - eng2 공학관(31~44동): 같은 계열 소품을 조금
   - hum  인문대(1~14동): 화단, 둥근 화단(계절 꽃), 철쭉, 개나리 덤불, 벚나무, 등나무 쉼터(퍼걸러), 나무 벤치, 시 게시판(창작 시)
   - sci  자연대 / agr 농생대: 비닐하우스, 실험 텃밭(계절 작물), 기상 관측 장비, 가스통 보관함
   - art  음대, 미대: 야외 조각, 이젤과 그림, 악기 케이스, 보면대, 거리 피아노
   - biz  경영, 사회대: 자전거 거치대(자전거 가득), 카페 테라스(파라솔, 메뉴판)
   - wx   기상관측소(47동): 관측 장비
   공통: 자판기(커피, 캔), 분리수거 정류장, 자전거, 우산 꽂이, 게시판, 현수막(가상 문구), 구역별 가로등(LED, 등롱형, 구형, 밤에 불빛)
   계절: document.body.dataset.season(tour.js) → 없으면 게임 날짜. 봄 철쭉, 벚꽃, 개나리, 등나무 꽃, 여름 초록, 수국 색, 가을 단풍, 국화, 겨울 꽃양배추, 눈.
   배치 규칙: 건물(__g.buildingAt 둘레까지), 차도, 횡단보도, 인도(Roads), OSM 보행로(campus.json r), 운동장, 주차장, 물(campus.json a),
          랜드마크 주변(Landmarks.list), 이미 씬에 있는 소품, 나무(한 번 훑어 1m 격자에 표시)와 겹치지 않게. 바닥은 땅 메시와 같은 삼각형 보간 높이.
          체육시설, 랜드마크 표지물은 다른 스레드 몫이라 놓지 않는다.
   성능: 구역마다 그리기 호출 4~5개(정적 병합 1 + 작은 소품 1 + 계절 식물 1 + 비닐 1 + 글씨판 1), 공대만 움직이는 InstancedMesh 4개 더,
        가로등 불빛은 전체에 InstancedMesh 1개(밤에만). 카메라와의 거리로 구역째 숨김(작은 소품은 더 가까이서만).
        저사양(GFX 낮음, 휴대폰, 코어 4 이하)은 개수 55%, 보이는 거리 줄임, 그림자 끔. 글씨는 1024² 캔버스 아틀라스 한 장(다운로드 0).
   API: window.ZoneAssets = {ready, off, stats, zones:[{id,name,c,R,n}], hero:{id:{x,z,yaw}}, spots:{kind:[[x,z,yaw]]}, season(), rebuild()}
   ?zassets=0 이면 끈다, ?zglb=0 이면 로봇 조형물도 코드 모델만. 이벤트 "zoneassets:ready".
   문구는 모두 지어낸 것(실존 인물, 기업, 노래 가사 없음).
*/
(function(){
"use strict";
const QS=location.search;
if(/[?&]zassets=0/.test(QS)){window.ZoneAssets={off:true,ready:true,stats:{}};return;}
const API=window.ZoneAssets={ready:false,off:false,stats:{},zones:[],hero:{},spots:{}};
const t0=performance.now();
function boot(){const G=window.__g,A=window.ASSETS,R=window.Roads,LM=window.Landmarks,el=performance.now()-t0;
  if(!G||!G.scene||!G.NODES||!G.hAt||!G.D||!A||!A.ready||!A._lib)return setTimeout(boot,400);
  if(R ? !R.ready&&!R.off&&!R.error : el<30000)return setTimeout(boot,400);
  if(!(LM&&(LM.ready||LM.off))&&el<30000&&!/[?&]lm=0/.test(QS))return setTimeout(boot,400);
  build(G,A).catch(e=>{console.warn("[ZONE-ASSETS]",e);API.error=String(e&&e.stack||e);API.ready=true;});}
setTimeout(boot,600);
const yieldF=()=>new Promise(r=>setTimeout(r,0));

async function build(G,A){
const T=THREE,Lb=A._lib,{part,merge,box,cyl,BOX,CYL,CYL6,CONE,MAT}=Lb;
const scene=G.scene,D=G.D,tb=performance.now();
const R=(window.Roads&&Roads.ready&&!Roads.off&&!Roads.error&&Roads.isRoad)?window.Roads:null;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const LOW=(window.GFX&&GFX.tier==="low")||MOBILE||(navigator.hardwareConcurrency||8)<=4||/[?&]gfx=low/.test(QS);
const DENS=LOW?0.55:1,VIS=LOW?260:430,VIS_SM=LOW?110:175,VIS_FL=LOW?210:360,DYN=LOW?130:210;
const ICO0=new T.IcosahedronGeometry(0.5,0),PYR=new T.ConeGeometry(0.5,1,4),TRI=new T.CylinderGeometry(0.5,0.5,1,3);
const ico=(c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>part(ICO0,c,x,y,z,rx,ry,rz,sx,sy==null?sx:sy,sz==null?sx:sz);
const TOR={};const tor=(c,x,y,z,R0,r0,rx,ry,rz,arc)=>{const k=R0+"|"+r0+"|"+(arc||0);const g=TOR[k]||(TOR[k]=new T.TorusGeometry(R0,r0,4,12,arc||Math.PI*2));return part(g,c,x,y,z,rx||0,ry||0,rz||0);};

/* ───────── 땅 높이: 바닥 메시와 같은 삼각형 보간(landmarks.js, roads.js 와 같은 식) ───────── */
const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,BASE=G.BASE||40;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function gH(x,z){if(R?.groundHeight)return R.groundHeight(x,z);const u=clamp((x-X0)/(X1-X0),0,1)*(GN-1),v=clamp((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;
  const a=HV[r*GN+c],d=HV[r*GN+c+1],b=HV[(r+1)*GN+c],cc=HV[(r+1)*GN+c+1];return (fu+fv<=1?a+(d-a)*fu+(b-a)*fv:cc+(b-cc)*(1-fu)+(d-cc)*(1-fv))-BASE;}
// 실제로 보이는 바닥: 인도, 차도면 roads.js 면(연석 포함), 아니면 땅 삼각형
const groundY=(x,z)=>R?.lift?G.standingHeight(x,z):gH(x,z);
const hour=()=>{try{return G.hourOf();}catch(e){return 12;}};
const seasonNow=()=>{const s=document.body.dataset.season;if(s)return s;try{const m=new Date(2026,2,2+G.dayIdx()).getMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}catch(e){return "spring";}};

/* ───────── 구역 정의 (동 번호) ───────── */
const ZDEF=[
 {id:"eng",name:"공대 신공학관(301, 302, 303동)",d:["301","302","303","310","311","312","313","314","300"],lamp:"led",robots:5,drones:4,anchor:{armCell:"301",booth:"302"},
  items:[["armCell",3,"open"],["booth",2,"open"],["vehicle",3,"wall"],["solar",3,"open"],["crates",9,"wall"],["dronePad",2,"open"],["gasCage",2,"wall"],["construct",1,"open"],["bed",4,"wall"],["azalea",8,"path"],["bench",6,"path"]],
  banner:"eng",board:"eng"},
 {id:"eng2",name:"공학관(31~44동)",d:["31","32","33","34","35","36","37","38","39","43","43-1","43-2","44","44-1","41","42"],lamp:"led",robots:3,drones:2,
  items:[["armCell",1,"open"],["crates",8,"wall"],["solar",2,"open"],["vehicle",1,"wall"],["gasCage",3,"wall"],["booth",1,"open"],["dronePad",1,"open"],["bed",3,"wall"],["azalea",10,"path"],["bench",5,"path"]],
  banner:"eng2",board:"eng"},
 {id:"hum",name:"인문대(1~14동)",d:["1","2","3","4","5","6","7","8","9","10","11","12","13","14","61"],lamp:"classic",
  items:[["pergola",2,"open"],["poem",5,"path"],["bed",24,"wall"],["roundBed",8,"open"],["cherry",24,"open"],["azalea",44,"path"],["fors",24,"path"],["azalea",16,"wall"],["bench",14,"path"]],
  banner:"hum",board:"hum"},
 {id:"sci",name:"자연대",d:["18","19","22","23","24","25","25-1","26","27","28","56"],lamp:"globe",
  items:[["tunnel",2,"open"],["plot",2,"open"],["weather",1,"open"],["gasCage",3,"wall"],["crates",3,"wall"],["cherry",8,"open"],["bed",6,"wall"],["azalea",12,"path"],["bench",6,"path"]],
  banner:"sci",board:"sci"},
 {id:"agr",name:"농생대",d:["200","201","203","500"],lamp:"globe",
  items:[["tunnel",4,"open"],["plot",5,"open"],["weather",1,"open"],["crates",3,"wall"],["bed",4,"wall"],["fors",10,"path"],["cherry",4,"open"],["bench",4,"path"]],
  banner:"agr",board:"sci"},
 {id:"art",name:"음대, 미대",d:["49","50","51","52","52-1","53","54","55","74"],lamp:"classic",
  items:[["sculpt",7,"open"],["easel",8,"wall"],["instr",4,"wall"],["piano",1,"open"],["bed",6,"wall"],["cherry",6,"open"],["azalea",12,"path"],["bench",8,"path"]],
  banner:"art",board:"art"},
 {id:"biz",name:"경영, 사회대",d:["58","59","16","83","57","57-1","223","222","220"],lamp:"led",
  items:[["cafe",2,"wall"],["rack6",6,"wall"],["bed",6,"wall"],["azalea",12,"path"],["bench",8,"path"],["construct",1,"open"]],
  banner:"biz",board:"biz"},
 {id:"wx",name:"기상관측소(47동)",d:["47"],lamp:null,items:[["weather",1,"open"],["plot",1,"open"]],common:false}
];
const ZONES=[];
for(const zd of ZDEF){const bs=[];for(const d of zd.d){const b=G.BYDONG&&G.BYDONG.get(d);if(b&&!bs.includes(b))bs.push(b);}if(!bs.length)continue;
  const cx=bs.reduce((s,b)=>s+b.c[0],0)/bs.length,cz=bs.reduce((s,b)=>s+b.c[1],0)/bs.length;let Rm=0;for(const b of bs)for(const p of b.p)Rm=Math.max(Rm,Math.hypot(p[0]-cx,p[1]-cz));
  ZONES.push({...zd,bs,c:[cx,cz],R:Rm+30,st:[],sm:[],gl:[],fl:[],sg:{p:[],n:[],uv:[]},yd:[],ys:{p:[],n:[],uv:[]},glow:[],n:{},want:{},dyn:{}});}
if(!ZONES.length){API.ready=true;API.stats={zones:0};return;}

/* ───────── 1m 격자: 1 보행로 2 금지 면 4 기존 물체 8 이 모듈 16 랜드마크 ───────── */
let rx0=1e9,rz0=1e9,rx1=-1e9,rz1=-1e9;for(const z of ZONES){rx0=Math.min(rx0,z.c[0]-z.R-20);rz0=Math.min(rz0,z.c[1]-z.R-20);rx1=Math.max(rx1,z.c[0]+z.R+20);rz1=Math.max(rz1,z.c[1]+z.R+20);}
const RX0=Math.floor(rx0),RZ0=Math.floor(rz0),RW=Math.ceil(rx1-rx0),RH=Math.ceil(rz1-rz0);
let RAS=new Uint8Array(RW*RH);
const rget=(x,z)=>{const i=Math.floor(x-RX0),j=Math.floor(z-RZ0);return (i<0||j<0||i>=RW||j>=RH)?255:RAS[j*RW+i];};
function disc(x,z,r,bit){
  const i0=Math.max(0,Math.floor(x-r-RX0)),i1=Math.min(RW-1,Math.floor(x+r-RX0));
  const j0=Math.max(0,Math.floor(z-r-RZ0)),j1=Math.min(RH-1,Math.floor(z+r-RZ0)),r2=r*r+0.25;
  for(let j=j0;j<=j1;j++){
    const dz=RZ0+j+0.5-z,row=j*RW;
    for(let i=i0;i<=i1;i++){const dx=RX0+i+0.5-x;if(dx*dx+dz*dz<=r2)RAS[row+i]|=bit;}
  }
}
function rect(x0,z0,x1,z1,bit){
  const i0=Math.max(0,Math.floor(x0-RX0)),i1=Math.min(RW-1,Math.floor(x1-RX0));
  const j0=Math.max(0,Math.floor(z0-RZ0)),j1=Math.min(RH-1,Math.floor(z1-RZ0));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)RAS[j*RW+i]|=bit;
}
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
// 보행로, (roads.js 가 꺼져 있으면) 차도
const PATHW={footway:1.4,path:1.3,steps:1.9,pedestrian:3.2,cycleway:1.6,track:1.8,living_street:3,construction:3};
const CARW={service:3.2,residential:3.6,secondary:6,secondary_link:4,tertiary:5,primary:7,primary_link:4,trunk:8,trunk_link:4,unclassified:3.5};
for(const r of D.r){const hw=PATHW[r.t]||(!R&&CARW[r.t]);if(!hw||!r.p||r.p.length<2)continue;
  // Door stands may use a footway (1). Keep surface steps off limits (2) even before landmarks load.
  const mask=r.t==="steps"&&!r.tu?1|2:1;
  for(let k=1;k<r.p.length;k++){const a=r.p[k-1],b=r.p[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]);const n=Math.max(1,Math.ceil(l/0.7));
    if(Math.max(a[0],b[0])<RX0-5||Math.min(a[0],b[0])>RX0+RW+5||Math.max(a[1],b[1])<RZ0-5||Math.min(a[1],b[1])>RZ0+RH+5)continue;
    for(let s=0;s<=n;s++){const t=s/n;disc(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,hw,mask);}}}
// 금지 면: 물, 운동장, 주차장, 트랙(체육시설은 다른 스레드 몫이라 비워 둔다)
const NOAREA=new Set(["water","pitch","parking","parking_space","swimming_pool","square","track","stadium","bare_rock","rock","sand"]);
// Same half-open ray test as pip. Reuse sorted crossings for all centres in a row.
const cuts=[];
for(const a of D.a||[]){if(!NOAREA.has(a.t)||!a.p||a.p.length<3)continue;let ax0=1e9,az0=1e9,ax1=-1e9,az1=-1e9;for(const p of a.p){ax0=Math.min(ax0,p[0]);az0=Math.min(az0,p[1]);ax1=Math.max(ax1,p[0]);az1=Math.max(az1,p[1]);}
  ax0-=2;az0-=2;ax1+=2;az1+=2;if(ax1<RX0||az1<RZ0||ax0>RX0+RW||az0>RZ0+RH)continue;
  const i0=Math.max(0,Math.floor(ax0-RX0)),i1=Math.min(RW-1,Math.floor(ax1-RX0));
  const j0=Math.max(0,Math.floor(az0-RZ0)),j1=Math.min(RH-1,Math.floor(az1-RZ0));
  for(let j=j0;j<=j1;j++){
    const z=RZ0+j+0.5;
    let n=0;
    for(let k=0,h=a.p.length-1;k<a.p.length;h=k++){
      const p=a.p[k],q=a.p[h];
      if((p[1]>z)===(q[1]>z))continue;
      const u=(q[0]-p[0])*(z-p[1])/(q[1]-p[1])+p[0];
      let t=n++;while(t&&cuts[t-1]>u){cuts[t]=cuts[t-1];t--;}cuts[t]=u;
    }
    for(let i=i0,t=0;i<=i1&&t<n;i++){
      const x=RX0+i+0.5;
      while(t<n&&cuts[t]<=x)t++;
      if(t&1)RAS[j*RW+i]|=2;
    }
  }
}
// 랜드마크, 정류장 둘레
const LMR={chongjang:62,acro:46,libsteps:30,circle:30,jaha:46,ojak:22,gateplaza:46,artpark:36,m419:36,budle:72,fall:56,park615:36,museumstone:16,mtgate:32};
try{if(window.Landmarks&&Landmarks.list)for(const l of Landmarks.list())disc(l.x,l.z,LMR[l.id]||30,16);}catch(e){}
for(const st of G.STOPS||[])if(st.c)disc(st.c[0],st.c[1],7,16);
for(const p of D.poi||[])if(/^(information|clock|artwork|fountain|attraction)$/.test(p.t)&&p.c)disc(p.c[0],p.c[1],4,16);
// 이미 놓인 물체(다른 모듈 소품, 나무): 한 번 훑는다
await yieldF();
{const skip=new Set(),mk=o=>{if(o&&o.traverse)o.traverse(c=>skip.add(c));};for(const n of G.npcs||[])mk(n.obj);for(const b of G.buses||[])mk(b.mesh);for(const b of G.B||[]){mk(b.mesh);if(b.ch)mk(b.ch.im);}
  for(const t of A.traffic||[])mk(t.o);for(const h of A.hikers||[])mk(h.o);try{if(G.P&&G.P.obj)mk(G.P.obj);}catch(e){}try{if(R&&R._dbg&&R._dbg.root)mk(R._dbg.root);}catch(e){}
  const m4=new T.Matrix4(),v=new T.Vector3(),bb=new T.Box3();scene.updateMatrixWorld(true);let nObj=0;
  const inReg=(x,z)=>x>RX0-10&&z>RZ0-10&&x<RX0+RW+10&&z<RZ0+RH+10;
  const visit=(o,dep)=>{if(skip.has(o)||o.isLight||o.isCamera||o.isSprite||o.isPoints||o.isLine)return;
    if(o.isInstancedMesh){const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const r0=g.boundingSphere.radius,c0=g.boundingSphere.center;
      for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);m4.premultiply(o.matrixWorld);const e=m4.elements;const sc=Math.hypot(e[0],e[1],e[2]);if(sc<1e-4)continue;v.copy(c0).applyMatrix4(m4);if(!inReg(v.x,v.z))continue;
        const rr=r0*sc;if(rr>9)continue;const gy=gH(v.x,v.z);if(v.y-rr>gy+2.5||v.y<gy-3)continue;disc(v.x,v.z,Math.min(rr*0.8,2.2)+0.3,4);nObj++;}return;}
    if(o.isMesh&&o.geometry){const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();bb.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
      const w=bb.max.x-bb.min.x,dd=bb.max.z-bb.min.z;if(isFinite(w)&&w<=14&&dd<=14){const cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2;if(inReg(cx,cz)&&bb.min.y<gH(cx,cz)+2.5){rect(bb.min.x-0.3,bb.min.z-0.3,bb.max.x+0.3,bb.max.z+0.3,4);nObj++;}return;}}
    if(dep<7)for(const c of o.children)visit(c,dep+1);};
  for(const c of scene.children)visit(c,0);API.stats.scannedObjects=nObj;}
await yieldF();

/* ───────── 빈자리 검사 ───────── */
function ok(x,z,r,o){
  o=o||{};
  if(window.EngTowers?.inDoorWalk?.(x,z,r))return false;
  const forb=(o.allowPath?0:1)|2|4|8|16|(o.door?0:32);
  // Outside the grid is 255, already caught by every mask. Check the centre once.
  if(rget(x,z)&forb||G.buildingAt(x,z,0))return false;
  if(R?.isParkingApron?.(x,z,r))return false;
  const rr=r+0.2,end=Math.floor(rr),limit=rr*rr+0.3;
  for(let dz=-end;dz<=end;dz++)for(let dx=-end;dx<=end;dx++){
    if(dx*dx+dz*dz>limit)continue;
    const px=x+dx,pz=z+dz,outer=dx||dz;
    if(outer&&(rget(px,pz)&forb))return false;
    if(R&&(R.isRoad(px,pz)||R.isCrosswalk(px,pz)||(!o.allowWalk&&R.isSidewalk(px,pz))))return false;
    if(outer&&G.buildingAt(px,pz,0))return false;
  }
  const bp=r+(o.bpad!=null?o.bpad:0.9);
  for(let k=0;k<rim.length;k+=2)if(G.buildingAt(x+rim[k]*bp,z+rim[k+1]*bp,0))return false;
  if(r>0.5){
    const h=gH(x,z),d=r*.7;
    const mx=Math.max(Math.abs(gH(x+r,z)-h),Math.abs(gH(x-r,z)-h),
      Math.abs(gH(x,z+r)-h),Math.abs(gH(x,z-r)-h),
      Math.abs(gH(x+d,z+d)-h),Math.abs(gH(x-d,z-d)-h));
    if(mx>Math.max(0.32,r*0.16))return false;
  }
  // The one-metre mask can miss a paved edge under a doorway or a vending cabinet.
  return !((o.door||o.clearLane)&&R?.nearAsphalt?.(x,z));
}
const rim=[];
for(let k=0;k<10;k++){const a=k/10*6.2832;rim.push(Math.cos(a),Math.sin(a));}
const claim=(x,z,r)=>disc(x,z,r+0.35,8);

/* ───────── 도형 굽기 ───────── */
const M4=new T.Matrix4(),Q=new T.Quaternion(),UP=new T.Vector3(0,1,0),V3=new T.Vector3(),S3=new T.Vector3();
// Keep the shared prototype until the final array sizes are known. Only the
// loose geometry (the statue plinth) belongs to this list and needs disposal.
function bake(list,geo,x,y,z,yaw,s){const p={geo,x,y,z,yaw:yaw||0,s:s||1};list.push(p);return p;}
const normalMatrix=new T.Matrix3();
// Store each prototype corner once when position, normal and paint match.
// A bucket miss only costs an extra vertex. Compare the exact Float32 bits.
const layouts=new WeakMap(),recent=new Uint32Array(2048);
const floatBits=a=>new Int32Array(a.buffer,a.byteOffset,a.length);
const equal3=(a,i,j)=>a[i]===a[j]&&a[i+1]===a[j+1]&&a[i+2]===a[j+2];
function layout(geo){
  let plan=layouts.get(geo);if(plan)return plan;
  const a=geo.attributes,p=a.position.array,n=a.normal.array;
  const pos=floatBits(p),nor=floatBits(n),col=floatBits(a.color.array),size=a.position.count;
  const Type=size<=65535?Uint16Array:Uint32Array,id=new Type(size),first=new Type(size);
  let count=0;recent.fill(0);
  // Spread nearby positions and face directions over a small scratch table.
  for(let i=0,j=0;i<size;i++,j+=3){
    const h=(p[j]*7491+p[j+1]*3109+p[j+2]*2137+n[j]*611+n[j+1]*379+n[j+2]*557)&2047;
    const k=recent[h]-1;recent[h]=i+1;
    if(k>=0&&equal3(pos,j,k*3)&&equal3(nor,j,k*3)&&equal3(col,j,k*3))id[i]=id[k];
    else{first[count]=i;id[i]=count++;}
  }
  plan={id,first,count};layouts.set(geo,plan);return plan;
}
function mergeBaked(list){
  let raw=0,unique=0;
  for(const p of list){
    const n=(p.geo||p).attributes.position.count;
    raw+=n;unique+=p.geo?layout(p.geo).count:n;
  }
  const Type=unique<=65535?Uint16Array:Uint32Array;
  // Three Float32 triples per vertex. Keep flat geometry if indexing would cost more.
  const index=(raw-unique)*36>raw*Type.BYTES_PER_ELEMENT?new Type(raw):null;
  const size=3*(index?unique:raw);
  const pos=new Float32Array(size),nor=new Float32Array(size),col=new Float32Array(size);
  let start=0,cursor=0;
  for(const p of list){
    const a=(p.geo||p).attributes,plan=index&&p.geo?layout(p.geo):null;
    const end=start+3*(plan?plan.count:a.position.count);
    if(index){
      const base=start/3;
      if(plan)for(let i=0;i<plan.id.length;i++)index[cursor++]=base+plan.id[i];
      else for(let i=0;i<a.position.count;i++)index[cursor++]=base+i;
    }
    if(p.geo){
      M4.compose(V3.set(p.x,p.y,p.z),Q.setFromAxisAngle(UP,p.yaw),S3.setScalar(p.s));
      normalMatrix.getNormalMatrix(M4);
      const color=a.color.array,point=a.position.array,normal=a.normal.array;
      for(let j=0,k=start;k<end;j++,k+=3){
        const i=plan?plan.first[j]:j,t=i*3;
        col[k]=color[t];col[k+1]=color[t+1];col[k+2]=color[t+2];
        V3.fromArray(point,t).applyMatrix4(M4).toArray(pos,k);
        V3.fromArray(normal,t).applyNormalMatrix(normalMatrix).toArray(nor,k);
      }
      // Extend vertical sides only in the final buffer, never on a shared prototype.
      if(p.foot!=null)for(let k=start+1;k<end;k+=3)if(pos[k]<p.y+.0001&&pos[k]>p.foot)pos[k]=p.foot;
    }else{
      col.set(a.color.array,start);pos.set(a.position.array,start);nor.set(a.normal.array,start);p.dispose();
    }
    start=end;
  }
  const g=new T.BufferGeometry();
  if(index)g.setIndex(new T.BufferAttribute(index,1));
  g.setAttribute("position",new T.BufferAttribute(pos,3));
  g.setAttribute("normal",new T.BufferAttribute(nor,3));
  g.setAttribute("color",new T.BufferAttribute(col,3));
  g.computeBoundingSphere();return g;
}
const lw=(x,y,z,yaw,lx,ly,lz)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return [x+lx*c+lz*s,y+ly,z-lx*s+lz*c];};
/* 글씨 아틀라스 (1024², 캔버스로 그림 — 다운로드 없음) */
const AW=1024;
let acv=document.createElement("canvas");acv.translate=false;acv.width=acv.height=AW;const ag=acv.getContext("2d");ag.fillStyle="#d8d4cc";ag.fillRect(0,0,AW,AW);
let ax=0,ay=0,arow=0;const CELL={};
const FF="'IBM Plex Sans KR','Noto Sans KR','Noto Sans CJK KR','Do Hyeon',sans-serif";
function cell(id,w,h,draw){if(CELL[id])return CELL[id];if(ax+w>AW){ax=0;ay+=arow+3;arow=0;}if(ay+h>AW){return CELL[id]=CELL.__fallback||{u0:0,u1:0.01,vt:1,vb:0.99};}
  const x=ax,y=ay;ax+=w+3;arow=Math.max(arow,h);ag.save();ag.beginPath();ag.rect(x,y,w,h);ag.clip();ag.translate(x,y);try{draw(ag,w,h);}catch(e){}ag.restore();
  return CELL[id]={u0:(x+0.5)/AW,u1:(x+w-0.5)/AW,vt:1-(y+0.5)/AW,vb:1-(y+h-0.5)/AW};}
function fit(g,t,max,size,weight){let s=size;do{g.font=`${weight||"bold"} ${s}px ${FF}`;if(g.measureText(t).width<=max)break;s-=1;}while(s>8);return s;}
function txt(g,t,x,y,max,size,color,weight,align){g.fillStyle=color;g.textAlign=align||"center";g.textBaseline="middle";fit(g,t,max,size,weight);g.fillText(t,x,y);}
let SR=777;const srnd=()=>{SR=(SR*16807)%2147483647;return (SR-1)/2147483646;};
const BANNERS={eng:["2026 관악 공학 페스티벌","로봇 경진대회, 12.3(수) 301동 앞 광장","#123a6b","#ffd23f"],
  eng2:["공대 졸업작품 전시회","12.8 ~ 12.12, 누구나 환영, 입장 무료","#2d2d2d","#f39c12"],
  hum:["인문대 학술제 「말과 글」","12.5(금) 오후 2시, 시 낭독과 토론","#6b2d3c","#f6e7c8"],
  sci:["자연대 별 보기 모임","매주 목요일 저녁 8시, 망원경 빌려 드립니다","#14284b","#9fd3ff"],
  agr:["농생대 텃밭 나눔 장터","직접 기른 채소, 12.6(토) 오전 10시","#2f5d2a","#f3e9a6"],
  art:["미대 졸업 전시 「여백」, 음대 정기연주회","12.10 ~ 12.14, 예술관 일대","#1b1b1b","#ff6f61"],
  biz:["창업 아이디어 경진대회","접수 마감 12.15, 팀원도 찾아 드려요","#0f4c5c","#ffffff"]};
const POSTERS={eng:["스터디원 구함: 회로이론","동아리 신입 모집","분실물: 남색 텀블러","3D 프린터 예약 안내","캡스톤 팀원 구해요"],
  hum:["독서 모임 「한 문장」","고전 강독 신청","분실물: 파란 우산","중고 교재 팝니다","외국어 교환 회화"],
  sci:["세미나: 별의 일생","실험 안전 교육 안내","분실물: 실험 가운","튜터링 신청","관측 동아리 모집"],
  art:["합주 단원 모집","크로키 모임 매주 화","작업실 정리의 날","분실물: 붓 세트","소품 나눔합니다"],
  biz:["사례 연구 스터디","창업 팀원 구함","분실물: 계산기","면접 스터디 모집","중고 정장 나눔"]};
const POEMS=[["관악의 봄",["철쭉이 먼저","시험 범위를 읽는다","우리는 아직","1장에 있다"]],
  ["자하연",["연못은 대답 대신","하늘을 한 장 접어","내 발밑에","놓아 둔다"]],
  ["오후 네 시",["도서관 창가에","햇빛이 출석한다","나는","오늘도 지각이다"]],
  ["셔틀",["기다림에도","노선이 있다면","나는 매일 같은","정류장에 내린다"]],
  ["개나리",["노랗게 웃는 건","울타리의 일","오래 서 있던 자리가","먼저 봄이 된다"]]];
function drawBanner(k){const b=BANNERS[k]||BANNERS.eng;return cell("ban_"+k,512,98,(g,w,h)=>{g.fillStyle=b[2];g.fillRect(0,0,w,h);g.fillStyle=b[3];g.fillRect(0,h-8,w,8);g.fillRect(0,0,w,4);
  txt(g,b[0],w/2,h*0.36,w-30,34,b[3]);txt(g,b[1],w/2,h*0.72,w-30,20,"#ffffff","600");});}
function drawPosters(k){const L=POSTERS[k]||POSTERS.eng;return cell("pst_"+k,256,164,(g,w,h)=>{g.fillStyle="#b48a5a";g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=`rgba(${srnd()<.5?90:200},${srnd()<.5?60:150},40,0.25)`;g.fillRect(srnd()*w,srnd()*h,2,2);}
  const C=["#fff7d6","#ffd6e0","#d6f0ff","#e2ffd6","#ffffff","#ffe0c2"];const box=[[8,8,118,70],[132,6,116,58],[10,84,96,72],[112,70,70,86],[188,70,60,86]];
  box.forEach((r,i)=>{g.save();g.translate(r[0]+r[2]/2,r[1]+r[3]/2);g.rotate((srnd()-0.5)*0.08);g.fillStyle=C[i%C.length];g.fillRect(-r[2]/2,-r[3]/2,r[2],r[3]);
    g.fillStyle="#c0392b";g.beginPath();g.arc(0,-r[3]/2+5,3,0,7);g.fill();
    const t=L[i%L.length];g.fillStyle="#222";g.textAlign="center";g.textBaseline="middle";const words=t.split(/[: ]/).filter(Boolean);let lines=[];let cur="";for(const wd of words){if((cur+" "+wd).trim().length>7){if(cur)lines.push(cur);cur=wd;}else cur=(cur+" "+wd).trim();}if(cur)lines.push(cur);lines=lines.slice(0,3);
    lines.forEach((ln,j)=>{fit(g,ln,r[2]-10,15,"bold");g.fillText(ln,0,-r[3]/2+20+j*17);});g.fillStyle="rgba(0,0,0,0.25)";for(let j=0;j<2;j++)g.fillRect(-r[2]/2+8,r[3]/2-16+j*6,r[2]-16,2);g.restore();});});}
function drawPoem(i){const p=POEMS[i%POEMS.length];return cell("poem_"+i,192,250,(g,w,h)=>{g.fillStyle="#f4ecd8";g.fillRect(0,0,w,h);g.strokeStyle="#7a5a3a";g.lineWidth=4;g.strokeRect(6,6,w-12,h-12);
  txt(g,"이달의 시",w/2,24,w-30,14,"#8a6a4a","600");txt(g,p[0],w/2,54,w-30,24,"#3a2a1a");p[1].forEach((l,j)=>txt(g,l,w/2,92+j*30,w-26,18,"#2b2b2b","500"));txt(g,"— 인문대 익명 투고",w/2,h-20,w-30,12,"#8a6a4a","500");});}
const C_RECYC=()=>cell("recyc",256,44,(g,w,h)=>{const L=[["일반","#6b7378"],["플라스틱","#d9a400"],["캔, 병","#2e6fb5"],["종이","#3b8a4c"]];L.forEach((l,i)=>{g.fillStyle=l[1];g.fillRect(i*w/4+2,0,w/4-4,h);txt(g,l[0],i*w/4+w/8,h/2,w/4-10,18,"#fff");});});
const C_BOOTH=k=>cell("booth_"+k,384,64,(g,w,h)=>{g.fillStyle=k?"#0b5d8a":"#e8742c";g.fillRect(0,0,w,h);txt(g,k?"드론 비행 시연, 오후 2시 / 4시":"로봇 동아리 체험 부스, 직접 조종해 보세요",w/2,h/2,w-24,26,"#fff");});
const C_MENU=()=>cell("menu",150,214,(g,w,h)=>{g.fillStyle="#24352b";g.fillRect(0,0,w,h);g.strokeStyle="#a0805a";g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);txt(g,"오늘의 커피",w/2,26,w-20,20,"#fdf6e3");
  [["아메리카노","2,000"],["카페라테","2,800"],["유자차","2,500"],["시험기간","샷 추가 0원"]].forEach((m,i)=>{g.textAlign="left";txt(g,m[0],14,64+i*36,80,14,"#e8e1c8","500","left");txt(g,m[1],w-14,64+i*36+14,90,13,"#ffd479","600","right");});});
const C_SMALL=(id,t1,t2,bg,fg)=>cell("sm_"+id,256,96,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.fillRect(0,0,w,6);txt(g,t1,w/2,h*0.4,w-20,28,fg);if(t2)txt(g,t2,w/2,h*0.75,w-20,16,fg,"500");});
const C_PAINT=i=>cell("paint_"+i,128,160,(g,w,h)=>{const P=[["#f6d55c","#3caea3","#ed553b","#20639b"],["#2d3047","#e0a458","#ffdbb5","#c04abc"],["#8ecae6","#219ebc","#023047","#ffb703"],["#f2e8cf","#a7c957","#6a994e","#bc4749"]][i%4];
  g.fillStyle=P[0];g.fillRect(0,0,w,h);for(let k=0;k<9;k++){g.fillStyle=P[1+k%3];g.globalAlpha=0.75;g.beginPath();if(k%2)g.arc(srnd()*w,srnd()*h,10+srnd()*30,0,7);else g.rect(srnd()*w-20,srnd()*h-20,20+srnd()*50,10+srnd()*40);g.fill();}g.globalAlpha=1;});
const C_FENCE=()=>cell("fence",256,128,(g,w,h)=>{g.fillStyle="#f4f4f0";g.fillRect(0,0,w,h);g.fillStyle="#2f8f5b";g.fillRect(0,h-26,w,26);g.fillStyle="#f1c40f";g.fillRect(0,0,w,14);
  txt(g,"공사 중, 안전 제일",w/2,44,w-20,28,"#1f6f45");txt(g,"보행자는 펜스 바깥으로 다녀 주세요",w/2,80,w-20,15,"#444","500");});
function quad(z,c,x,y,zz,yaw,lx,ly,lz,w,h,tilt){const ct=Math.cos(tilt||0),st=Math.sin(tilt||0);const Pp=[[lx-w/2,-h/2],[lx+w/2,-h/2],[lx+w/2,h/2],[lx-w/2,h/2]].map(q=>lw(x,y,zz,yaw,q[0],ly+q[1]*ct,lz+q[1]*st));const nx=Math.sin(yaw)*ct,nz=Math.cos(yaw)*ct;
  const U=[[c.u0,c.vb],[c.u1,c.vb],[c.u1,c.vt],[c.u0,c.vt]];for(const k of [0,1,2,0,2,3]){z.sg.p.push(...Pp[k]);z.sg.n.push(nx,0,nz);z.sg.uv.push(...U[k]);}}

/* ───────── 원형(앞이 +z, 바닥 y=0) ───────── */
const P_={};const proto=(k,f)=>P_[k]||(P_[k]=f());
const WOOD="#9c6b43",DKW="#5e3f28",STEEL="#9aa3ad",DARK="#2b2f36",STONE="#b9b2a5",ORANGE="#e8742c",WHITE="#f1f2f0";
const G_={
 vendCoffee:()=>merge([box("#5b3a29",0,0.92,0,0.85,1.84,0.72),box("#efe3cf",0,1.3,0.365,0.68,0.58,0.02),box("#c8a165",0,1.75,0.365,0.8,0.14,0.02),box("#141414",0,0.62,0.37,0.36,0.3,0.02),box("#888",0.3,1.0,0.37,0.08,0.12,0.02),box("#3a2518",0,0.04,0,0.9,0.08,0.76)]),
 vendCan:()=>{const p=[box("#2a5ca8",0,0.92,0,0.9,1.84,0.74),box("#dfe9f1",0,1.28,0.375,0.72,0.84,0.02),box("#ffffff",0,1.78,0.375,0.82,0.12,0.02),box("#141414",0,0.32,0.38,0.6,0.2,0.02),box("#888",0.32,0.75,0.38,0.08,0.14,0.02)];
   const C=["#e74c3c","#f1c40f","#27ae60","#ecf0f1","#8e44ad","#e67e22"];for(let r=0;r<3;r++)for(let c=0;c<6;c++)p.push(box(C[(r*2+c)%6],-0.28+c*0.112,1.0+r*0.26,0.39,0.07,0.15,0.02));return merge(p);},
 recyc:()=>{const p=[box("#7d858c",0,0.04,0,2.5,0.08,0.8),box("#4b5d52",0,1.05,-0.34,2.5,1.9,0.06),box("#3a4a40",0,2.05,-0.05,2.7,0.07,0.95,0.12),box("#3a4a40",-1.22,1.0,-0.05,0.06,2.0,0.06),box("#3a4a40",1.22,1.0,-0.05,0.06,2.0,0.06)];
   ["#6b7378","#d9a400","#2e6fb5","#3b8a4c"].forEach((c,i)=>{const x=-0.9+i*0.6;p.push(box(c,x,0.5,0,0.52,0.92,0.56),box("#2a2a2a",x,0.98,0,0.54,0.05,0.58),box("#111",x,0.85,0.285,0.28,0.06,0.01));});return merge(p);},
 bike:c=>{const p=[tor("#1b1b1b",0,0.34,0.52,0.32,0.03,0,Math.PI/2,0),tor("#1b1b1b",0,0.34,-0.52,0.32,0.03,0,Math.PI/2,0),box(c,0,0.55,0.05,0.04,0.04,0.95,-0.12),box(c,0,0.45,-0.22,0.04,0.45,0.04,0.5),box(c,0,0.62,0.42,0.04,0.5,0.04,-0.35),
   box("#222",0,0.85,-0.3,0.12,0.05,0.24),box("#555",0,0.9,0.5,0.55,0.03,0.03),box("#888",0,0.34,0,0.03,0.12,0.12)];return merge(p);},
 umb:()=>{const p=[cyl("#9aa3ad",0,0.3,0,0.17,0.6),cyl("#5a6168",0,0.61,0,0.18,0.03)];["#1d3557","#e63946","#2a9d8f","#111111"].forEach((c,i)=>{const a=i*1.57,x=Math.cos(a)*0.07,z=Math.sin(a)*0.07;p.push(part(CONE,c,x,0.62,z,Math.PI+Math.sin(a)*0.12,0,Math.cos(a)*0.12,0.1,0.75,0.1),box("#3a2a1a",x,1.02,z,0.03,0.12,0.03));});return merge(p);},
 board:()=>merge([box(DKW,-0.95,0.9,-0.02,0.08,1.8,0.08),box(DKW,0.95,0.9,-0.02,0.08,1.8,0.08),box("#4a3424",0,1.45,-0.02,2.0,1.3,0.06),box(DKW,0,2.17,0,2.2,0.07,0.3,0.12)]),
 banner:()=>merge([cyl("#5f6a72",-2.2,1.6,0,0.05,3.2),cyl("#5f6a72",2.2,1.6,0,0.05,3.2),box("#e9e9e9",0,2.62,0,4.25,0.82,0.02),box("#5f6a72",0,3.06,0,4.5,0.04,0.04)]),
 lamp_led:()=>merge([box("#5f6a72",0,2.25,0,0.12,4.5,0.12),box("#5f6a72",0,4.5,0.25,0.22,0.08,0.7),box("#fffbe8",0,4.45,0.3,0.18,0.02,0.55),box("#4b555c",0,0.15,0,0.26,0.3,0.26)]),
 lamp_classic:()=>merge([cyl("#1f2326",0,1.8,0,0.055,3.6,0,0,0,CYL6),cyl("#1f2326",0,0.2,0,0.14,0.4,0,0,0,CYL6),box("#1f2326",0,3.72,0,0.34,0.05,0.34),box("#fff1c8",0,3.93,0,0.27,0.36,0.27),part(PYR,"#1f2326",0,4.22,0,0,Math.PI/4,0,0.5,0.24,0.5)]),
 lamp_globe:()=>merge([cyl("#e9ecef",0,1.7,0,0.05,3.4,0,0,0,CYL6),cyl("#c9ced3",0,0.15,0,0.13,0.3,0,0,0,CYL6),ico("#fffaf0",0,3.58,0,0.46)]),
 bench:()=>{const p=[];for(let i=0;i<4;i++)p.push(box(WOOD,0,0.45,-0.16+i*0.11,1.7,0.04,0.09));for(let i=0;i<3;i++)p.push(box(WOOD,0,0.62+i*0.12,-0.25-i*0.02,1.7,0.08,0.03,-0.12));
   for(const x of [-0.72,0.72])p.push(box("#22262a",x,0.24,0,0.06,0.48,0.46),box("#22262a",x,0.62,0.08,0.06,0.04,0.36),box("#22262a",x,0.7,-0.28,0.06,0.5,0.05,-0.12));return merge(p);},
 poem:()=>merge([box(DKW,-0.55,0.9,0,0.1,1.8,0.1),box(DKW,0.55,0.9,0,0.1,1.8,0.1),box("#5a3d28",0,1.35,-0.03,1.1,1.42,0.05),part(PYR,"#3c3a38",0,2.02,0,0,Math.PI/4,0,1.75,0.35,0.6)]),
 // 공대
 armBase:()=>{const p=[];for(const s of [-1,1]){p.push(box("#f1c40f",s*1.55,0.115,0,0.1,0.01,3.2),box("#f1c40f",0,0.115,s*1.55,3.2,0.01,0.1));}
   for(const [x,z] of [[-1.55,-1.55],[1.55,-1.55],[-1.55,1.55],[1.55,1.55]])p.push(box("#f1c40f",x,0.55,z,0.07,1.0,0.07));
   p.push(box("#d0d4d8",0,0.95,-1.55,3.1,0.05,0.05),box("#d0d4d8",-1.55,0.95,0,0.05,0.05,3.1),box("#d0d4d8",1.55,0.95,0,0.05,0.05,3.1),box("#d0d4d8",0,0.55,-1.55,3.1,0.04,0.04));
   p.push(box("#c9ced3",1.05,0.75,-1.1,0.55,1.4,0.45),box("#1d4f7a",1.05,1.15,-0.87,0.4,0.3,0.02),box("#e74c3c",0.92,0.85,-0.87,0.06,0.06,0.03),box("#27ae60",1.05,0.85,-0.87,0.06,0.06,0.03));
   p.push(cyl(ORANGE,0,0.42,0,0.3,0.6),cyl("#3a3f44",0,0.74,0,0.24,0.08),box("#6b7378",-0.6,0.2,0.6,0.5,0.3,0.4),box("#e9c46a",-0.6,0.4,0.6,0.18,0.12,0.18));return merge(p);},
 armA:()=>merge([ico("#3a3f44",0,0,0,0.42),box(ORANGE,0,0.55,0,0.24,1.1,0.24),box(WHITE,0,0.55,0.13,0.16,0.7,0.02)]),
 armB:()=>merge([ico("#3a3f44",0,0,0,0.32),box(WHITE,0,0.45,0,0.17,0.9,0.17),box("#3a3f44",0,0.93,0,0.22,0.08,0.22),box("#22262a",0.07,1.05,0,0.04,0.18,0.08),box("#22262a",-0.07,1.05,0,0.04,0.18,0.08)]),
 robot:()=>{const p=[box("#2a2d31",0,0.17,0,0.56,0.14,0.74),box("#f4f5f6",0,0.42,0,0.54,0.36,0.7),box("#e2e4e6",0,0.61,0,0.5,0.04,0.66),box("#7fd3ff",0,0.47,0.355,0.42,0.06,0.01),box("#222",0,0.36,0.356,0.2,0.05,0.01)];
   for(const x of [-0.3,0.3])for(const z of [-0.26,0,0.26])p.push(cyl("#111",x,0.1,z,0.1,0.08,0,0,Math.PI/2));p.push(cyl("#888",-0.18,1.0,-0.28,0.012,0.8),box("#ff6b1a",-0.12,1.32,-0.28,0.12,0.1,0.01));return merge(p);},
 drone:()=>{const p=[box(DARK,0,0,0,0.34,0.1,0.34),box("#e5e7ea",0,0.06,0,0.22,0.04,0.22),box(DARK,0,0,0,0.9,0.04,0.05,0,Math.PI/4),box(DARK,0,0,0,0.9,0.04,0.05,0,-Math.PI/4)];
   for(const [x,z] of [[0.32,0.32],[-0.32,0.32],[0.32,-0.32],[-0.32,-0.32]])p.push(cyl("#cfd5db",x,0.05,z,0.17,0.01),cyl("#111",x,0.03,z,0.04,0.05));p.push(box("#e74c3c",0.1,-0.03,0.18,0.04,0.03,0.03),box("#2ecc71",-0.1,-0.03,0.18,0.04,0.03,0.03),box("#111",0,-0.09,0.12,0.08,0.07,0.08));return merge(p);},
 crates:()=>{const p=[box("#2b2e33",0,0.35,0,1.0,0.7,0.6),box("#b5bcc4",0,0.35,0.305,1.02,0.06,0.02),box("#b5bcc4",-0.5,0.35,0,0.03,0.72,0.62),box("#b5bcc4",0.5,0.35,0,0.03,0.72,0.62),box("#2b2e33",0.05,0.92,0,0.8,0.44,0.5,0,0.2),box("#f1c40f",0.05,0.92,0.255,0.3,0.08,0.01,0,0.2),
   box("#505457",0,-.02,0,1.07,.04,.67)];return merge(p).translate(0,.04,0);},
 woodCrate:()=>merge([box("#a9824f",0,.32,0,.66,.64,.66),box("#7d5c36",0,.32,.335,.66,.08,.01),
   box("#7d5c36",0,.5,.335,.66,.06,.01),box("#7d5c36",0,.14,.335,.66,.06,.01),
   box("#544631",0,-.02,0,.7,.04,.7)]).translate(0,.04,0),
 solar:()=>{const p=[],tilt=Math.tan(.55),front=1-.2*tilt,rear=1.45+.15*tilt;
   for(let c=-1;c<=1;c++){const x=c*1.08;p.push(box("#9aa3ad",x,front/2,.55,.06,front,.06),box("#9aa3ad",x,rear/2,-.55,.06,rear,.06));
   for(let r=0;r<2;r++){const zz=0.35-r*0.75,yy=1.0+r*0.45;p.push(box("#1f3a68",x,yy,zz,1.0,0.04,0.72,0.55),box("#c9d6e8",x,yy+0.025,zz,0.02,0.01,0.7,0.55),box("#c9d6e8",x,yy+0.025,zz,0.98,0.01,0.02,0.55));}}
   p.push(box("#c9ced3",1.7,0.5,0,0.45,1.0,0.35),box("#2ecc71",1.7,0.82,0.18,0.08,0.06,0.01));return merge(p);},
 formula:()=>{const C="#c0392b",p=[box(C,0,0.35,0.1,0.75,0.3,2.6),part(CONE,C,0,0.33,1.75,Math.PI/2,0,0,0.42,1.0,0.32),box(C,-0.5,0.33,-0.2,0.35,0.26,1.1),box(C,0.5,0.33,-0.2,0.35,0.26,1.1),
   box("#111",0,0.52,0.0,0.45,0.1,0.6),ico("#f1c40f",0,0.66,-0.05,0.28),box("#333",0,0.75,-0.4,0.05,0.42,0.05),box("#333",0,0.95,-0.4,0.45,0.05,0.05),box("#222",0,0.25,2.15,1.5,0.05,0.35),box(C,0,0.9,-1.35,1.2,0.05,0.4),box("#222",-0.58,0.65,-1.35,0.04,0.5,0.3),box("#222",0.58,0.65,-1.35,0.04,0.5,0.3)];
   for(const [x,z] of [[-0.78,1.15],[0.78,1.15],[-0.8,-1.05],[0.8,-1.05]])p.push(cyl("#111",x,0.38,z,0.27,0.3,0,0,Math.PI/2),cyl("#888",x*1.12,0.38,z,0.12,0.04,0,0,Math.PI/2));
   // Centre the two wings (-1.55 to 2.325 m) on the four-metre stand.
   return merge(p).translate(0,0,-.3875);},
 solarCar:()=>{const p=[box(WHITE,0,0.5,0,1.7,0.22,3.8),box("#1f3a68",0,0.62,-0.2,1.55,0.02,3.0),ico("#9fc9e8",0,0.75,0.9,0.6,0.42,0.9),box("#e74c3c",0,0.42,1.95,1.6,0.08,0.06)];
   for(const [x,z] of [[-0.6,1.3],[0.6,1.3],[0,-1.5]])p.push(cyl("#111",x,0.3,z,0.25,0.12,0,0,Math.PI/2));return merge(p);},
 booth:k=>{const c=k?"#0b5d8a":ORANGE,p=[];for(const [x,z] of [[-1.45,-1.45],[1.45,-1.45],[-1.45,1.45],[1.45,1.45]])p.push(cyl("#cfd5db",x,1.1,z,0.035,2.2));
   p.push(part(PYR,WHITE,0,2.5,0,0,Math.PI/4,0,4.2,0.65,4.2),box(c,0,2.18,1.47,3.0,0.24,0.02),box(c,0,2.18,-1.47,3.0,0.24,0.02),box(c,1.47,2.18,0,0.02,0.24,3.0),box(c,-1.47,2.18,0,0.02,0.24,3.0));
   p.push(box(WHITE,0,0.72,0.6,2.0,0.05,0.7),box(c,0,0.38,0.94,2.0,0.7,0.02),box("#888",-0.9,0.36,0.6,0.04,0.72,0.6),box("#888",0.9,0.36,0.6,0.04,0.72,0.6));
   p.push(box("#2b2e33",-0.5,0.8,0.55,0.35,0.02,0.25),box("#1d4f7a",-0.5,0.92,0.44,0.35,0.22,0.02,-0.2),box(ORANGE,0.3,0.83,0.6,0.22,0.16,0.22),ico("#dfe6ec",0.3,0.97,0.6,0.16),box("#3a3f44",0.75,0.8,0.55,0.25,0.06,0.2));
   p.push(box("#333",0,2.18,1.5,2.7,0.42,0.03));return merge(p);},
 dronePad:()=>merge([cyl("#2c3238",0,0.02,0,1.3,0.06,0,0,0,new T.CylinderGeometry(0.5,0.5,1,16)),box("#f5f5f5",-0.32,0.055,0,0.12,0.01,0.9),box("#f5f5f5",0.32,0.055,0,0.12,0.01,0.9),box("#f5f5f5",0,0.055,0,0.64,0.01,0.12),tor("#f1c40f",0,0.055,0,1.1,0.03,Math.PI/2,0,0)]),
 gasCage:()=>{const p=[box("#7d858c",0,0.04,0,1.5,0.08,0.7),box("#5f6a72",0,2.0,0,1.6,0.06,0.8)];for(const [x,z] of [[-0.75,-0.35],[0.75,-0.35],[-0.75,0.35],[0.75,0.35]])p.push(box("#5f6a72",x,1.0,z,0.05,2.0,0.05));
   for(let i=0;i<5;i++)p.push(box("#9aa3ad",0,0.3+i*0.38,0.35,1.5,0.02,0.02));["#2e8b57","#8a9199","#1e5aa8","#2a2a2a"].forEach((c,i)=>{const x=-0.5+i*0.33;p.push(cyl(c,x,0.8,0,0.12,1.45),ico(c,x,1.55,0,0.24,0.14,0.24),cyl("#c9a227",x,1.68,0,0.035,0.14));});
   p.push(box("#c9a227",0,1.1,0.37,1.4,0.02,0.02));return merge(p);},
 statue:()=>{const p=[box("#b8b3aa",0,0.25,0,1.8,0.5,1.8),box(WHITE,0,1.75,0,0.95,0.9,0.6),box(ORANGE,0,1.4,0.31,0.6,0.15,0.02),box("#8a9199",0,1.15,0,0.7,0.3,0.5),
   box(WHITE,-0.25,0.85,0,0.3,0.7,0.35),box(WHITE,0.25,0.85,0,0.3,0.7,0.35),ico(ORANGE,-0.25,0.75,0.05,0.22),ico(ORANGE,0.25,0.75,0.05,0.22),box("#8a9199",-0.25,0.55,0.05,0.38,0.12,0.5),box("#8a9199",0.25,0.55,0.05,0.38,0.12,0.5),
   ico(ORANGE,-0.62,2.05,0,0.25),box(WHITE,-0.75,2.45,0,0.22,0.6,0.22,0,0,0.3),ico(WHITE,-0.85,2.85,0,0.26),ico(ORANGE,0.62,2.05,0,0.25),box(WHITE,0.7,1.7,0.05,0.22,0.6,0.22,0,0,-0.15),box("#8a9199",0.78,1.3,0.2,0.08,0.5,0.08,0.4),
   ico(WHITE,0,2.55,0,0.62,0.55,0.55),box("#1f2328",0,2.55,0.22,0.48,0.22,0.12),box("#7fd3ff",0,2.55,0.285,0.3,0.05,0.01),cyl("#555",-0.18,2.95,0,0.015,0.35),cyl("#555",0.18,2.95,0,0.015,0.35),ico(ORANGE,-0.18,3.14,0,0.07),ico(ORANGE,0.18,3.14,0,0.07)];return merge(p);},
 construct:()=>{const p=[];const W2=6,H2=4;const seg=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/2),ry=Math.atan2(x1-x0,z1-z0)+Math.PI/2;for(let i=0;i<n;i++){const t=(i+0.5)/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;
     p.push(part(BOX,"#f4f4f0",x,1.0,z,0,ry,0,l/n-0.04,2.0,0.05),part(BOX,"#2f8f5b",x,0.25,z,0,ry,0,l/n-0.04,0.3,0.07),part(BOX,"#7d858c",x,0.06,z,0,ry,0,0.3,0.12,0.5));}};
   seg(-W2,H2,W2,H2);seg(W2,H2,W2,-H2);seg(W2,-H2,-W2,-H2);seg(-W2,-H2,-W2,H2);
   p.push(part(CONE,"#c9a66b",-2.5,0.6,-1,0,0,0,3.2,1.3,2.6));for(let i=0;i<2;i++)p.push(cyl("#7f8c8d",1.8,0.2+i*0.34,-2.2,0.17,3.4,Math.PI/2,0,0));
   p.push(box("#2b2b2b",1.0,0.24,1.2,1.4,0.42,2.0),box("#f1c40f",1.0,0.75,1.4,1.3,0.6,1.3),box("#3a4a5a",1.0,1.3,1.1,0.9,0.7,0.8),box("#f1c40f",1.0,1.15,2.55,0.2,0.2,1.6,-0.6),box("#f1c40f",1.0,0.95,3.2,0.18,0.9,0.18,0.5),box("#333",1.0,0.4,3.4,0.6,0.3,0.4));
   return merge(p);},
 workCone:()=>merge([part(CONE,"#e8742c",0,0.35,0,0,0,0,0.38,0.7,0.38),box("#fff",0,0.4,0,0.26,0.08,0.26)]),
 // 인문대
 bedRim:()=>merge([box(STONE,0,0.2,0.62,3.2,0.4,0.16),box(STONE,0,0.2,-0.62,3.2,0.4,0.16),box(STONE,1.52,0.2,0,0.16,0.4,1.1),box(STONE,-1.52,0.2,0,0.16,0.4,1.1),box("#4f3a2b",0,0.12,0,2.9,0.5,1.1)]),
 roundRim:()=>merge([cyl(STONE,0,0.18,0,1.3,0.36,0,0,0,new T.CylinderGeometry(0.5,0.5,1,14)),cyl("#4f3a2b",0,0.37,0,1.16,0.04,0,0,0,new T.CylinderGeometry(0.5,0.5,1,14))]),
 trunk:()=>merge([cyl("#5a4433",0,1.2,0,0.17,2.4,0,0,0,CYL6),box("#5a4433",0.45,2.6,0,0.1,1.3,0.1,0,0,-0.7),box("#5a4433",-0.4,2.7,0.2,0.09,1.2,0.09,0.4,0,0.6),box("#5a4433",0,2.8,-0.45,0.09,1.1,0.09,-0.6,0,0)]),
 pergola:()=>{const p=[];for(const [x,z] of [[-1.9,-1.3],[1.9,-1.3],[-1.9,1.3],[1.9,1.3]])p.push(box("#7a5236",x,1.25,z,0.18,2.5,0.18));
   p.push(box("#7a5236",0,2.5,-1.3,4.6,0.16,0.14),box("#7a5236",0,2.5,1.3,4.6,0.16,0.14));for(let i=0;i<8;i++)p.push(box("#8a6040",-2.0+i*0.57,2.62,0,0.08,0.1,3.2));
   for(const z of [-0.85,0.85]){for(let i=0;i<3;i++)p.push(box(WOOD,0,0.45,z-0.12+i*0.12,2.4,0.04,0.1));p.push(box("#5a4433",-1.0,0.22,z,0.1,0.44,0.36),box("#5a4433",1.0,0.22,z,0.1,0.44,0.36));}return merge(p);},
 // 자연대, 농생대
 tunnel:()=>{const p=[];for(let i=0;i<=6;i++){const z=-3.6+i*1.2;p.push(tor("#e8ecef",0,0,z,1.9,0.035,0,0,0,Math.PI));}
   p.push(box("#e8ecef",0,1.9,0,0.05,0.05,7.2));for(const x of [-0.9,0.9])p.push(box("#5c4333",x,0.14,0,0.8,0.22,6.6));
   for(let i=0;i<14;i++)p.push(ico(i%5?"#4f8f3a":"#7bb661",(i%2?0.9:-0.9),0.42,-3.0+(i>>1)*0.92,0.5,0.45,0.5));p.push(box("#e8ecef",-0.5,1.0,3.62,0.05,2.0,0.05),box("#e8ecef",0.5,1.0,3.62,0.05,2.0,0.05),box("#e8ecef",0,2.0,3.62,1.0,0.05,0.05));return merge(p);},
 tunnelSkin:()=>{const g1=new T.CylinderGeometry(1.9,1.9,7.2,12,1,true,-Math.PI/2,Math.PI);g1.rotateX(-Math.PI/2);const cap=new T.CircleGeometry(1.9,12,0,Math.PI);const c1=cap.clone();c1.translate(0,0,3.6);const c2=cap.clone();c2.rotateY(Math.PI);c2.translate(0,0,-3.6);
   return merge([part(g1,"#ffffff"),part(c1,"#ffffff"),part(c2,"#ffffff")]);},
 plotBase:()=>{const p=[];for(const x of [-1.15,0,1.15])p.push(box("#5c4333",x,0.14,0,0.85,0.26,4.2));
   for(const [x0,z0,x1,z1] of [[-1.9,-2.5,1.9,-2.5],[-1.9,2.5,1.9,2.5],[-1.9,-2.5,-1.9,2.5],[1.9,-2.5,1.9,2.5]]){const l=Math.hypot(x1-x0,z1-z0),ry=Math.atan2(x1-x0,z1-z0);p.push(part(BOX,"#c8b08a",(x0+x1)/2,0.42,(z0+z1)/2,0,ry,0,0.04,0.05,l));
     // End rails already have posts at both corners.
     const inset=x0===x1?.25:0;
     for(let t=inset;t<=1-inset;t+=.25)p.push(box("#a68a62",x0+(x1-x0)*t,0.3,z0+(z1-z0)*t,0.06,0.6,0.06));}
   for(const x of [-1.15,0,1.15])p.push(box("#a68a62",x,0.35,-2.05,0.03,0.42,0.03),box(WHITE,x,0.52,-2.05,0.16,0.1,0.01));return merge(p);},
 weather:()=>{const p=[box("#5e8f45",0,0.03,0,4.2,0.06,4.2)];for(const [x0,z0,x1,z1] of [[-2,-2,2,-2],[-2,2,2,2],[-2,-2,-2,2],[2,-2,2,2]]){const l=Math.hypot(x1-x0,z1-z0),ry=Math.atan2(x1-x0,z1-z0);
     p.push(part(BOX,WHITE,(x0+x1)/2,0.55,(z0+z1)/2,0,ry,0,0.04,0.05,l),part(BOX,WHITE,(x0+x1)/2,0.25,(z0+z1)/2,0,ry,0,0.04,0.05,l));for(let t=0;t<=1;t+=.25)if(x0!==x1||t>0&&t<1)p.push(box(WHITE,x0+(x1-x0)*t,0.35,z0+(z1-z0)*t,0.07,0.7,0.07));}
   for(const [x,z] of [[-0.9,0.4],[-0.3,0.4],[-0.9,0.9],[-0.3,0.9]])p.push(box(WHITE,x,0.6,z,0.05,1.2,0.05));p.push(box(WHITE,-0.6,1.45,0.65,0.85,0.62,0.62));for(let i=0;i<4;i++)p.push(box("#d8dcdf",-0.6,1.25+i*0.13,0.97,0.82,0.03,0.02,0.4));p.push(box(WHITE,-0.6,1.82,0.65,1.0,0.06,0.8,0.08));
   p.push(cyl("#9aa3ad",1.0,3.0,-1.0,0.05,6.0,0,0,0,CYL6),box("#9aa3ad",1.0,5.8,-1.0,1.2,0.04,0.04),cyl("#9aa3ad",1.5,6.0,-1.0,0.02,0.4),cyl("#9aa3ad",0.5,6.0,-1.0,0.02,0.4));
   for(let i=0;i<3;i++){const a=i*2.094;p.push(box("#9aa3ad",1.5+Math.cos(a)*0.15,6.2,-1.0+Math.sin(a)*0.15,0.3,0.015,0.015,0,-a,0),ico("#e9ecef",1.5+Math.cos(a)*0.3,6.2,-1.0+Math.sin(a)*0.3,0.1));}
   p.push(box("#2b2f36",0.5,6.22,-1.0,0.5,0.03,0.03),box("#e74c3c",0.28,6.22,-1.0,0.02,0.16,0.14),cyl("#c9ced3",0.8,0.3,1.0,0.1,0.6),cyl("#111",0.8,0.61,1.0,0.11,0.02),box("#c9ced3",0.78,0.8,-1.0,0.4,0.5,0.25),box("#1f3a68",1.0,1.6,-0.8,0.5,0.02,0.4,0.6));return merge(p);},
 // 음대, 미대
 sculptRings:()=>merge([box("#d9d4c9",0,0.3,0,1.2,0.6,1.2),part(new T.TorusGeometry(0.5,0.12,6,14),"#9c6b3c",0,1.1,0,0,0,0),part(new T.TorusGeometry(0.45,0.11,6,14),"#a8763f",0,1.75,0,0,Math.PI/2,0),part(new T.TorusGeometry(0.4,0.1,6,14),"#8d5d33",0,2.3,0,Math.PI/2,0,0.4)]),
 sculptTwist:()=>{const p=[box("#d9d4c9",0,0.25,0,1.0,0.5,1.0)];for(let i=0;i<9;i++)p.push(box("#c0392b",0,0.68+i*0.36,0,0.62,0.34,0.62,0,i*0.21,0));return merge(p);},
 sculptCube:()=>merge([box("#d9d4c9",0,0.2,0,1.3,0.4,1.3),part(BOX,"#2c3e50",0,1.25,0,Math.atan(1/Math.SQRT2),Math.PI/4,0,1.2,1.2,1.2),box("#e8e2d4",0.0,0.6,0,0.18,0.4,0.18)]),
 sculptFigure:()=>merge([box("#d9d4c9",0,0.35,0,0.9,0.7,0.9),ico("#e8e2d4",0,1.3,0,0.8,1.3,0.55),ico("#e8e2d4",0.08,2.15,0.05,0.42),part(new T.TorusGeometry(0.22,0.07,5,10),"#cfc8b8",0,1.35,0.25,0,0,0)]),
 easel:()=>{
   // Front legs follow the back of the canvas. The third leg opens away from it.
   const h=1.7/(Math.cos(.12)*Math.cos(.065));
   return merge([box(WOOD,-.25,.84,.071,.04,h,.04,-.12,0,-.065),box(WOOD,.25,.84,.071,.04,h,.04,-.12,0,.065),
     box(WOOD,0,.82,-.309,.04,Math.hypot(1.66,.57),.04,Math.atan2(.57,1.66)),
     box(WOOD,0,.827,.10,.73,.045,.10),box("#fbfbf6",0,1.3,.05,.72,.92,.03,-.12)]);},
 paintStool:()=>merge([cyl("#7a5236",0,.3,0,.17,.6),box("#c0392b",0,.63,0,.3,.05,.2)]),
 paintCase:()=>box("#3a3f44",0,.1,0,.35,.2,.22),
 instr:()=>{const p=[];for(let i=0;i<3;i++)p.push(box(WOOD,0,0.45,-0.12+i*0.12,1.6,0.04,0.1));p.push(box("#22262a",-0.68,0.22,0,0.06,0.44,0.36),box("#22262a",0.68,0.22,0,0.06,0.44,0.36));
   p.push(ico("#1f4d3a",-0.95,0.75,0.0,0.48,1.35,0.26,0,0,0.12),box("#1f4d3a",-1.0,1.45,0,0.14,0.4,0.12,0,0,0.12),ico("#111",0.2,0.56,0.0,0.7,0.12,0.36),box("#111",0.6,0.56,0,0.5,0.1,0.14),box("#5a2d1e",-0.3,0.52,0.05,0.62,0.12,0.22));
   p.push(cyl("#22262a",1.2,0.6,0.3,0.015,1.2),box("#22262a",1.2,1.22,0.32,0.45,0.32,0.02,-0.35),box("#fafafa",1.2,1.24,0.335,0.38,0.26,0.005,-0.35));for(let i=0;i<3;i++){const a=i*2.094;p.push(box("#22262a",1.2+Math.cos(a)*0.15,0.06,0.3+Math.sin(a)*0.15,0.32,0.015,0.015,0,-a,0));}return merge(p);},
 piano:()=>{const p=[box("#151515",0,0.65,0,1.45,1.3,0.58),box("#151515",0,0.72,0.37,1.45,0.08,0.3),box("#f6f6f0",0,0.78,0.38,1.3,0.03,0.24)];for(let i=0;i<14;i++)if(i%7!==2&&i%7!==6)p.push(box("#111",-0.6+i*0.092,0.805,0.33,0.04,0.02,0.13));
   p.push(box("#2b1d14",0,0.25,0.37,1.35,0.04,0.04),box("#151515",0,0.45,0.95,0.8,0.06,0.36),box("#151515",-0.35,0.22,0.95,0.05,0.44,0.3),box("#151515",0.35,0.22,0.95,0.05,0.44,0.3),box("#8a6a4a",0,1.32,0,1.5,0.04,0.6));return merge(p);},
 // 경영, 사회대
 rack6:()=>{const p=[box("#6b7378",0,0.02,0,4.2,0.04,0.3)];const C=["#2e86de","#222","#e74c3c","#27ae60","#f1f1f1","#8e44ad"];for(let i=0;i<6;i++){const x=(i-2.5)*0.7;p.push(tor("#9aa3ad",x,0,0,0.38,0.03,0,Math.PI/2,0,Math.PI));}
   return merge(p);},
 cafeDeck:()=>{const p=[];for(let i=0;i<10;i++)p.push(box("#8c6544",-3.0+i*0.67,0.165,0,0.02,0.01,4.2));return merge(p);},
 cafe:()=>{const p=[];
   for(const [x,z] of [[-1.8,-0.6],[0.2,0.6],[2.0,-0.7]]){p.push(cyl("#3a3f44",x,0.4,z,0.04,0.75),cyl("#eae4d8",x,0.78,z,0.42,0.04),cyl("#3a3f44",x,0.18,z,0.2,0.03));
     for(const s of [-1,1])p.push(box("#3a3f44",x+s*0.6,0.45,z,0.4,0.04,0.4),box("#3a3f44",x+s*0.78,0.7,z,0.04,0.5,0.4),box("#3a3f44",x+s*0.6,0.22,z,0.36,0.44,0.03));
     p.push(cyl("#f5f5f5",x+0.1,0.84,z,0.05,0.1),box("#c49a6c",x-0.12,0.81,z+0.05,0.12,0.02,0.12));}
   for(const [x,z] of [[-1.0,0.2],[1.6,0.1]])p.push(cyl("#d8d8d8",x,1.2,z,0.03,2.3),part(PYR,"#e8dcc2",x,2.4,z,0,Math.PI/4,0,3.0,0.5,3.0),box("#cdbf9f",x,2.17,z,2.1,0.06,2.1));
   for(const x of [-2.9,2.9])p.push(box("#6e6e6e",x,0.35,-1.6,0.5,0.5,0.9),ico("#3f7a3a",x,0.8,-1.6,0.55,0.5,0.85));p.push(box("#6e6e6e",0,0.35,-1.95,2.0,0.5,0.4),ico("#4f8a3f",0,0.75,-1.95,1.9,0.45,0.42));
   p.push(box("#3a2a1a",2.6,0.55,1.85,0.62,1.1,0.05,-0.2),box("#3a2a1a",2.6,0.55,1.65,0.62,1.1,0.05,0.2));return merge(p);}
};
// 자전거 거치대에 꽂힌 자전거(6대): 거치대 원형과 따로 합쳐 둔다
const BIKEC=["#2e86de","#222","#e74c3c","#27ae60","#f1f1f1","#e67e22","#8e44ad","#16a085"];
const bikeGeo=i=>proto("bike"+i,()=>G_.bike(BIKEC[i%BIKEC.length]));

/* ───────── 계절 식물(원형은 계절마다 따로, 같은 자리에 다시 굽는다) ───────── */
const PAL={spring:{bed:["#e74c3c","#f4d03f","#9b59b6","#ffffff","#ff8fb1","#ff7f50"],leaf:"#6aa84f",azalea:["#b8688b","#c98ca6","#a65c7b","#d8b3c2","#e6dcdf"],fors:["#f4d03f","#f7dc6f","#f1c40f"],cherry:["#f7c6d9","#f3b3cc","#fbe3ec","#f0a8c4"],wist:["#9b7fd1","#b39ddb","#8e6cc8"]},
  summer:{bed:["#5d6dd8","#8e7cc3","#f06292","#ffffff","#64b5f6","#ff5252"],leaf:"#3d7a35",azalea:["#3f7a3a","#4a8a3f","#356b31"],fors:["#4f8f3a","#5a9a45"],cherry:["#4f8a3f","#5b9447","#467d38"],wist:["#4f8a3f"]},
  autumn:{bed:["#f1c40f","#e67e22","#8e2b3a","#d35400","#f5e6a8","#ffffff"],leaf:"#6d7a3a",azalea:["#a0412d","#8a5a2b","#b5562f"],fors:["#a3a13a","#8a6d3a","#9b7d2f"],cherry:["#d0643a","#c9862f","#b8452c","#e0a03a"],wist:["#c9b04a","#b39a3a"]},
  winter:{bed:["#c9a3c9","#efe9ef","#8e5d8e","#d8c8e0"],leaf:"#4e5a3e",azalea:["#4f5a3a","#46503a"],fors:[],cherry:[],wist:[]}};
let FR=1;const frnd=()=>{FR=(FR*16807)%2147483647;return (FR-1)/2147483646;};const fpick=a=>a[Math.floor(frnd()*a.length)];
const SNOW="#f4f7fb";
const FLORA={
 bed:(s,v)=>{FR=101+v*17;const P=PAL[s],p=[];for(let i=0;i<5;i++)p.push(ico(P.leaf,-1.1+i*0.55,0.42,(frnd()-0.5)*0.4,0.6,0.28,0.7));
   if(s==="winter"){for(let i=0;i<8;i++)p.push(ico(fpick(P.bed),-1.15+(i%4)*0.75,0.48,i<4?-0.25:0.25,0.32,0.22,0.32));p.push(box(SNOW,0,0.55,0,2.6,0.04,0.8));}
   else for(let i=0;i<22;i++)p.push(ico(fpick(P.bed),-1.3+frnd()*2.6,0.5+frnd()*0.14,-0.42+frnd()*0.84,0.2+frnd()*0.08));return merge(p);},
 roundBed:(s,v)=>{FR=211+v*13;const P=PAL[s],p=[ico(P.leaf,0,0.45,0,1.6,0.3,1.6)];const n=s==="winter"?7:18;for(let i=0;i<n;i++){const a=frnd()*6.28,r=frnd()*0.95;p.push(ico(fpick(P.bed),Math.cos(a)*r,0.56+frnd()*0.12,Math.sin(a)*r,s==="winter"?0.32:0.22));}
   if(s!=="winter")p.push(ico(fpick(P.bed),0,0.85,0,0.34));else p.push(ico(SNOW,0,0.6,0,1.9,0.1,1.9));return merge(p);},
 azalea:(s,v)=>{FR=307+v*11;const P=PAL[s],p=[];const n=3+v%2;for(let i=0;i<n;i++){const x=(frnd()-0.5)*1.0,z=(frnd()-0.5)*0.8,sc=0.75+frnd()*0.45;p.push(ico(s==="spring"&&frnd()<0.45?"#4f8a3f":fpick(P.azalea),x,0.42*sc+0.05,z,sc*1.1,sc*0.8,sc));
     if(s==="spring")for(let k=0;k<3;k++)p.push(ico(fpick(P.azalea),x+(frnd()-0.5)*sc*0.8,0.5*sc+0.25,z+(frnd()-0.5)*sc*0.7,0.22));}
   if(s==="winter")p.push(ico(SNOW,0,0.9,0,1.2,0.18,1.0));return merge(p);},
 fors:(s,v)=>{FR=401+v*7;const P=PAL[s],p=[];for(let i=0;i<7;i++){const a=i/7*6.28+frnd()*0.5,lean=0.5+frnd()*0.45,l=1.3+frnd()*0.5;const ex=Math.sin(a)*Math.sin(lean)*l*0.5,ez=Math.cos(a)*Math.sin(lean)*l*0.5,ey=Math.cos(lean)*l*0.5;
     p.push(part(BOX,"#7a6a4a",ex,ey,ez,Math.cos(a)*lean,0,-Math.sin(a)*lean,0.04,l,0.04));if(P.fors.length)for(let k=1;k<=3;k++){const t=k/3.3;p.push(ico(fpick(P.fors),ex*2*t,ey*2*t+0.05,ez*2*t,0.3,0.22,0.3));}}
   if(s==="winter")p.push(ico(SNOW,0,0.25,0,1.4,0.1,1.4));return merge(p);},
 cherry:(s,v)=>{const p=[];FR=503+v*19;
   if(s==="spring")for(let i=0;i<10;i++)p.push(box("#f7c6d9",(frnd()-0.5)*4,0.02,(frnd()-0.5)*4,0.25,0.01,0.25,0,frnd()*3,0));
   if(s==="winter")p.push(ico(SNOW,0.45,3.15,0,0.25,0.06,0.18),ico(SNOW,-0.4,3.2,0.2,0.22,0.06,0.18));return merge(p);},
 wist:(s,v)=>{const P=PAL[s];if(!P.wist.length)return merge([box(SNOW,0,2.7,0,4.4,0.04,3.0)]);FR=601;const p=[];for(let i=0;i<7;i++)p.push(ico(s==="autumn"?fpick(P.wist):"#4f8a3f",-1.9+i*0.63,2.82,(frnd()-0.5)*1.5,0.9,0.3,1.6));
   if(s==="spring")for(let i=0;i<26;i++)p.push(part(CONE,fpick(P.wist),-1.9+frnd()*3.8,2.35,-1.2+frnd()*2.4,Math.PI,0,0,0.22,0.6,0.22));return merge(p);},
 plot:(s,v)=>{FR=701+v*5;const p=[];for(const x of [-1.15,0,1.15])for(let i=0;i<7;i++){const z=-1.8+i*0.6+(frnd()-0.5)*0.1;
     if(s==="spring")p.push(ico("#7bb661",x+(frnd()-0.5)*0.3,0.32,z,0.18,0.14,0.18));
     else if(s==="summer"){p.push(ico("#3f7f35",x,0.55,z,0.5,0.6,0.5),box("#a68a62",x,0.6,z,0.025,0.9,0.025));if(frnd()<0.7)p.push(ico(x<0?"#e74c3c":x>0?"#f1c40f":"#7d3c98",x+0.15,0.6,z+0.1,0.11));}
     else if(s==="autumn")p.push(ico(x>0?"#a3c585":"#2f6b2a",x,0.42,z,x>0?0.46:0.4,0.36,x>0?0.46:0.4),...(x<0&&frnd()<0.6?[ico("#c0392b",x+0.12,0.48,z,0.09,0.2,0.09)]:[]));
     else p.push(box("#c9b07a",x,0.3,z,0.75,0.05,0.55),box(SNOW,x,0.34,z,0.7,0.02,0.5));}return merge(p);}
};
const fCache=new Map();const floraGeo=(k,s,v)=>{const key=k+"|"+s+"|"+v;if(!fCache.has(key))fCache.set(key,FLORA[k](s,v));return fCache.get(key);};

/* ───────── 아이템 놓기 ───────── */
const ITEM={// r 반경, bp 건물 거리, w 작은 소품 층(sm), f(z,x,y,zz,yaw,i)
 vend:{r:0.65,f:(z,x,y,zz,yaw,i)=>bake(z.st,proto(i%2?"vendCan":"vendCoffee",G_[i%2?"vendCan":"vendCoffee"]),x,y,zz,yaw)},
 recyc:{r:1.4,f:(z,x,y,zz,yaw)=>{bake(z.st,proto("recyc",G_.recyc),x,y,zz,yaw);quad(z,C_RECYC(),x,y,zz,yaw,0,1.62,-0.305,2.3,0.38);}},
 bike:{r:0.7,sm:1,f:(z,x,y,zz,yaw,i)=>{bake(z.sm,bikeGeo(i),x,y,zz,yaw+Math.PI/2+(i%3-1)*0.25);if(i%2)bake(z.sm,bikeGeo(i+3),x+Math.cos(yaw)*0.7,y,zz-Math.sin(yaw)*0.7,yaw+Math.PI/2+0.15);}},
 umb:{r:0.3,sm:1,f:(z,x,y,zz,yaw)=>bake(z.sm,proto("umb",G_.umb),x,y,zz,yaw).foot=groundRange(x,y,zz,yaw,.18,.18)[0]},
 board:{r:1.15,f:(z,x,y,zz,yaw)=>{bake(z.st,proto("board",G_.board),x,y,zz,yaw);quad(z,drawPosters(z.board||"eng"),x,y,zz,yaw,0,1.45,0.022,1.88,1.18);}},
 banner:{r:2.4,f:(z,x,y,zz,yaw)=>{bake(z.st,proto("banner",G_.banner),x,y,zz,yaw).foot=groundRange(x,y,zz,yaw,2.25,.05)[0];quad(z,drawBanner(z.banner||"eng"),x,y,zz,yaw,0,2.62,0.022,4.2,0.8);quad(z,drawBanner(z.banner||"eng"),x,y,zz,yaw+Math.PI,0,2.62,0.022,4.2,0.8);}},
 bench:{r:1.0,f:(z,x,y,zz,yaw)=>bake(z.st,proto("bench",G_.bench),x,y,zz,yaw)},
 poem:{r:0.8,f:(z,x,y,zz,yaw,i)=>{bake(z.st,proto("poem",G_.poem),x,y,zz,yaw);quad(z,drawPoem(i),x,y,zz,yaw,0,1.35,0.012,0.92,1.2);}},
 statue:{r:1.5,f:(z,x,y,zz,yaw)=>{z.statue={x,y,z:zz,yaw};}},
 armCell:{r:2.3,f:(z,x,y,zz,yaw)=>{
   y=terrace(z,x,y+.05,zz,yaw,1.6,1.6,.06,"#3a3f44")-.05;
   bake(z.st,proto("armBase",G_.armBase),x,y,zz,yaw);(z.dyn.arms=z.dyn.arms||[]).push({x,y:y+0.76,z:zz,yaw,ph:z.dyn.arms.length*1.7});}},
 booth:{r:2.1,f:(z,x,y,zz,yaw,i)=>{const k=i%2;bake(z.st,proto("booth"+k,()=>G_.booth(k)),x,y,zz,yaw).foot=groundRange(x,y,zz,yaw,1.49,1.49)[0];quad(z,C_BOOTH(k),x,y,zz,yaw,0,2.18,1.53,2.6,0.4);}},
 vehicle:{r:2.4,f:(z,x,y,zz,yaw,i)=>{
   const solar=i%3===1,k=solar?"solarCar":"formula";
   const top=terrace(z,x,y+.06,zz,yaw,solar?1.3:1.2,solar?2.2:2,.06,"#55595e")+.06;
   bake(z.st,proto(k,G_[k]),x,top-(solar?.05:.11),zz,yaw);}},
 solar:{r:2.5,f:(z,x,y,zz,yaw)=>bake(z.st,proto("solar",G_.solar),x,y,zz,yaw).foot=groundRange(x,y,zz,yaw,1.925,.58)[0]},
 crates:{r:1.15,sm:1,f:(z,x,y,zz,yaw)=>{
   // Each stack sits on its own level support, in the same small-prop mesh.
   const [u,,v]=lw(x,y,zz,yaw,-.95,0,.15);
   // Leave another 25 mm below grade for a dip between corner and midpoint.
   const [lo,hi]=groundRange(x,y,zz,yaw,.535,.335);
   const [a,b]=groundRange(u,groundY(u,v),v,yaw,.35,.35);
   bake(z.sm,proto("crates",G_.crates),x,hi-.025,zz,yaw).foot=lo-.025;
   bake(z.sm,proto("woodCrate",G_.woodCrate),u,b-.025,v,yaw).foot=a-.025;}},
 dronePad:{r:1.4,f:(z,x,y,zz,yaw)=>{
   const [lo,hi]=groundRange(x,y,zz,yaw,1.3,0,16),base=Math.max(y,hi-.05);
   bake(z.st,proto("dronePad",G_.dronePad),x,base,zz,yaw).foot=lo;
   (z.dyn.pads=z.dyn.pads||[]).push([x,base,zz]);
 }},
 gasCage:{r:1.0,f:(z,x,y,zz,yaw)=>{
   const [lo,hi]=groundRange(x,y,zz,yaw,.775,.375);
   bake(z.st,proto("gasCage",G_.gasCage),x,Math.max(y,hi-.08),zz,yaw).foot=lo;
 }},
 construct:{r:7.6,bp:1.5,f:(z,x,y,zz,yaw)=>{
   y=terrace(z,x,y-.03,zz,yaw,6.25,4.25,.03,"#91775d")+.03;
   bake(z.st,proto("construct",G_.construct),x,y-.03,zz,yaw);
   for(let i=-2;i<=2;i++){
     const [u,,v]=lw(x,y,zz,yaw,i*1.6,0,5.2);
     bake(z.st,proto("workCone",G_.workCone),u,groundRange(u,groundY(u,v),v,yaw,.19,.19)[0],v,yaw);
   }
   const c=C_FENCE();for(const [lx,lz,ry] of [[-2,4.05,0],[2,4.05,0],[6.05,0,Math.PI/2],[-2,-4.05,Math.PI],[-6.05,0,-Math.PI/2]]){const q=lw(x,y,zz,yaw,lx,0,lz);quad(z,c,q[0],y,q[2],yaw+ry,0,1.1,0,1.9,0.95);}}},
 bed:{r:1.75,f:(z,x,y,v,a)=>flowerBed(z,x,y,v,a,false)},
 roundBed:{r:1.4,f:(z,x,y,v,a)=>flowerBed(z,x,y,v,a,true)},
 azalea:{r:0.85,f:(z,x,y,zz,yaw)=>z.fl.push(["azalea",x,y-0.05,zz,yaw,z.fl.length%4])},
 fors:{r:1.0,f:(z,x,y,zz,yaw)=>z.fl.push(["fors",x,y-0.03,zz,yaw,z.fl.length%3])},
 cherry:{r:1.3,bp:2.8,f:(z,x,y,zz,yaw)=>{if(window.Survey?.cut("tree",x,zz))return;bake(z.st,proto("trunk",G_.trunk),x,y-0.05,zz,yaw);z.fl.push(["cherry",x,y-0.05,zz,yaw,z.fl.length%4]);}},
 pergola:{r:2.8,f:(z,x,y,zz,yaw)=>{bake(z.st,proto("pergola",G_.pergola),x,y-0.03,zz,yaw);z.fl.push(["wist",x,y-0.03,zz,yaw,0]);}},
 tunnel:{r:4.0,f:(z,x,y,zz,yaw)=>{
   y=terrace(z,x,y+.01,zz,yaw,1.94,3.65,.03,"#4b3b2e")-.03;
   bake(z.st,proto("tunnel",G_.tunnel),x,y,zz,yaw);bake(z.gl,proto("tunnelSkin",G_.tunnelSkin),x,y,zz,yaw);}},
 plot:{r:2.9,f:(z,x,y,zz,yaw)=>{
   y=terrace(z,x,y+.01,zz,yaw,1.93,2.58,.05,"#6b5240")-.04;
   bake(z.st,proto("plotBase",G_.plotBase),x,y,zz,yaw);z.fl.push(["plot",x,y,zz,yaw,z.fl.length%2]);quad(z,C_SMALL("plot","실험 텃밭","작물 시험 중, 밟지 마세요","#ffffff","#2f5d2a"),x,y,zz,yaw,0,0.75,2.56,0.9,0.34);
   bake(z.st,proto("plotSign",()=>merge([box("#a68a62",-0.35,0.4,2.55,0.05,0.8,0.05),box("#a68a62",0.35,0.4,2.55,0.05,0.8,0.05),box(WHITE,0,0.75,2.54,0.96,0.4,0.02)])),x,y,zz,yaw);}},
 weather:{r:2.9,f:(z,x,y,zz,yaw)=>{
   const [lo,hi]=groundRange(x,y,zz,yaw,2.1,2.1),base=Math.max(y-.03,hi-.06);
   bake(z.st,proto("weather",G_.weather),x,base,zz,yaw).foot=lo;
   bake(z.st,proto("wxSign",()=>merge([box(WHITE,1.2,0.45,2.08,0.05,0.9,0.05),box(WHITE,1.2,0.9,2.07,0.9,0.36,0.02)])),x,base,zz,yaw).foot=lo;
   quad(z,C_SMALL("wx","기상 관측 장비","만지지 마세요, 자동 기록 중","#ffffff","#14284b"),x,base,zz,yaw,1.2,0.9,2.085,0.86,0.32);}},
 sculpt:{r:0.95,f:(z,x,y,zz,yaw,i)=>{const k=["sculptRings","sculptTwist","sculptCube","sculptFigure"][i%4];bake(z.st,proto(k,G_[k]),x,y-0.05,zz,yaw);}},
 easel:{r:.8,sm:1,f:(z,x,y,zz,yaw,i)=>{
   // Keep the frame behind the painting beyond the small-prop cutoff.
   const [cx,,cz]=lw(x,y,zz,yaw,0,0,-.22);
   bake(z.st,proto("easel",G_.easel),x,y,zz,yaw).foot=groundRange(cx,y,cz,yaw,.34,.44)[0]-.035;
   quad(z,C_PAINT(i),x,y,zz,yaw,0,1.3,.072,.62,.8,-.12);
   const [a,,b]=lw(x,y,zz,yaw,.6,0,.45),h=groundY(a,b);
   bake(z.sm,proto("paintStool",G_.paintStool),a,h,b,yaw).foot=groundRange(a,h,b,yaw,.17,0,8)[0];
   const [u,,v]=lw(x,y,zz,yaw,-.6,0,.3),t=groundY(u,v);
   const [lo,hi]=groundRange(u,t,v,yaw,.175,.11);
   bake(z.sm,proto("paintCase",G_.paintCase),u,Math.max(t,hi-.14),v,yaw).foot=lo;}},
 instr:{r:1.3,sm:1,f:(z,x,y,zz,yaw)=>bake(z.sm,proto("instr",G_.instr),x,y,zz,yaw)},
 piano:{r:1.1,f:(z,x,y,zz,yaw)=>bake(z.st,proto("piano",G_.piano),x,y,zz,yaw)},
 rack6:{r:2.2,f:(z,x,y,zz,yaw,i)=>{bake(z.st,proto("rack6",G_.rack6),x,y,zz,yaw);for(let k=0;k<6;k++){if((k+i)%5===4)continue;const q=lw(x,y,zz,yaw,(k-2.5)*0.7,0,0.05);bake(z.sm,bikeGeo(k+i),q[0],y,q[2],yaw);}}},
 cafe:{r:3.8,f:(z,x,y,zz,yaw)=>{bake(z.base||z.st,proto("cafeDeck",G_.cafeDeck),x,y-0.06,zz,yaw);bake(z.st,proto("cafe",G_.cafe),x,y-0.06,zz,yaw);quad(z,C_MENU(),x,y-0.06,zz,yaw,2.6,0.55,1.884,0.5,0.86,-0.2);}}
};
// 램프 유형별 불빛 위치(앞 +z 기준)
const GLOW={led:[0,4.38,0.3],classic:[0,3.93,0],globe:[0,3.58,0]};

/* ───────── 구역마다 자리 후보(벽 앞, 길가, 빈 땅) ───────── */
function shuffle(a,rn){for(let i=a.length-1;i>0;i--){const j=Math.floor(rn()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function inZone(z,x,y){
  const dx=x-z.c[0],dy=y-z.c[1],edge=dx*dx+dy*dy-z.R*z.R;
  // Preserve the original inclusion rule at either radius after rounding.
  if(Math.abs(edge)<1e-7?Math.hypot(dx,dy)>z.R:edge>0)return false;
  for(const b of z.bs){
    const a=x-b.c[0],c=y-b.c[1],d=a*a+c*c-6400;
    if(Math.abs(d)<1e-7?Math.hypot(a,c)<80:d<0)return true;
  }
  return false;
}
function pools(z,rn){
  const wall=[],path=[],open=[],door=[],wallOffsets=[2.4,3.6,5.5,8],pathOffsets=[1,1.8,3];
  // Door discs only add bit 32, which this first pass deliberately ignores.
  function usable(x,y){
    if(rget(x,y)&(1|2|16)||G.buildingAt(x,y,0))return false;
    return !R||!(R.isRoad(x,y)||R.isCrosswalk(x,y)||R.isSidewalk(x,y));
  }
  for(const b of z.bs){const P=b.p;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<2)continue;let nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l;
      const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;if(pip(mx+nx*0.6,mz+nz*0.6,P)){nx=-nx;nz=-nz;}
      let yaw;
      for(let t=1.5;t<l-1.5;t+=3)for(const off of wallOffsets){
        const x=a[0]+(c[0]-a[0])*t/l+nx*off,y=a[1]+(c[1]-a[1])*t/l+nz*off;
        if(!inZone(z,x,y)||!usable(x,y))continue;
        if(yaw==null)yaw=Math.atan2(nx,nz);
        wall.push({x,z:y,yaw});
      }
    }
    if(b.door!=null&&G.NODES[b.door]){const d=G.NODES[b.door],dx=d[0]-b.c[0],dz=d[1]-b.c[1],l=Math.hypot(dx,dz)||1,yaw=Math.atan2(dx,dz);for(const s of [-1.8,1.8,-2.6,2.6])door.push({x:d[0]+dx/l*0.9+dz/l*s,z:d[1]+dz/l*0.9-dx/l*s,yaw});
      disc(d[0],d[1],2.2,32);}}
  for(const r of D.r){const hw=PATHW[r.t];if(!hw||r.t==="steps"||!r.p)continue;let acc=0;for(let k=1;k<r.p.length;k++){const a=r.p[k-1],c=r.p[k],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<0.5)continue;const tx=(c[0]-a[0])/l,tz=(c[1]-a[1])/l;
      let left,right;
      for(let t=6-acc%6;t<l;t+=6){
        const px=a[0]+tx*t,pz=a[1]+tz*t;
        if(!inZone(z,px,pz))continue;
        for(let sd=-1;sd<=1;sd+=2){
          for(const delta of pathOffsets){
            const off=hw+delta,x=px-tz*sd*off,y=pz+tx*sd*off;
            if(!usable(x,y))continue;
            if(sd<0){if(left==null)left=Math.atan2(-tz,tx);}
            else if(right==null)right=Math.atan2(tz,-tx);
            path.push({x,z:y,yaw:sd<0?left:right,px,pz,t:tx,tt:tz});
          }
        }
      }
      acc+=l;
    }
  }
  for(let gx=z.c[0]-z.R;gx<=z.c[0]+z.R;gx+=4.5)for(let gz=z.c[1]-z.R;gz<=z.c[1]+z.R;gz+=4.5){
    const x=gx+(rn()-.5)*2,y=gz+(rn()-.5)*2;
    if(!inZone(z,x,y))continue;
    const yaw=rn()*6.283; // Even a rejected site advances the seeded sequence.
    if(usable(x,y))open.push({x,z:y,yaw});
  }
  return {wall:shuffle(wall,rn),path:shuffle(path,rn),open:shuffle(open,rn),door:shuffle(door,rn)};
}
function take(pool,r,o){if(!pool.length)return null;pool.i=pool.i||0;const lim=Math.min(pool.length,(o&&o.tries)||1500);for(let n=0;n<lim;n++){const s=pool[pool.i];pool.i=(pool.i+1)%pool.length;if(s.used)continue;
  if(ok(s.x,s.z,r,o)){s.used=1;claim(s.x,s.z,r);return s;}}return null;}
/* 건물 앞 물건은 kit-yard.js 가 블렌더 부품으로 바꿔 끼운다. 자리는 at 에 적고 옛 모양은 구역마다 따로 묶었다가 그때 hide() 로 치운다(부품을 못 받으면 그대로) */
const YARD=API.yard={names:new Set(["vend","recyc","bike","board","bench","rack6","pergola","cafe"]),at:[],hide(){for(const z of ZONES)for(const k of ["mYd","mYs"]){const m=z[k];if(m){m.visible=false;m.removeFromParent();m.geometry.dispose();z[k]=null;}}}};
// Keep the footprint and level top. Sample the grade at most 55 cm apart.
// Return the new centre line for the original model and any replacement.
function groundRange(x,y,v,yaw,w,d,sides=14){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  let lo=y,hi=y;
  function sample(a,b){
    const h=groundY(x+c*a+s*b,v+c*b-s*a);
    lo=Math.min(lo,h);hi=Math.max(hi,h);
  }
  if(d){
    const nx=Math.ceil(w/.55),nz=Math.ceil(d/.55);
    for(let i=-nx;i<=nx;i++)for(let j=-nz;j<=nz;j++)sample(i*w/nx,j*d/nz);
  }else{
    // Sample corners, edges and interior of the actual round base.
    const mid=w*Math.cos(Math.PI/sides);
    for(let i=0;i<2*sides;i++){
      const a=i*Math.PI/sides,r=i%2?mid:w;
      const u=r*Math.sin(a),b=r*Math.cos(a);sample(u,b);sample(u*.5,b*.5);
    }
  }
  return [lo-.025,hi+.025];
}
function terrace(z,x,y,v,yaw,w,d,r,color){
  const [a,b]=groundRange(x,y,v,yaw,w,d),lo=Math.min(y-r,a),hi=Math.max(y+r,b);
  z.st.push(box(color,x,(lo+hi)/2,v,2*w,hi-lo,2*d,0,yaw));
  return hi-r;
}
function flowerBed(z,x,y,v,yaw,round){
  const [lo,hi]=groundRange(x,y,v,yaw,round?1.3:1.6,round?0:.7);
  const key=round?"roundRim":"bedRim",base=Math.max(y-.02,hi-.30);
  bake(z.st,proto(key,G_[key]),x,base,v,yaw).foot=lo;
  z.fl.push([round?"roundBed":"bed",x,base,v,yaw,z.fl.length%3]);
}
function lay(z,kind,x,y,zz,yaw,i){const f=ITEM[kind].f;if(!YARD.names.has(kind))return f(z,x,y,zz,yaw,i);
  if(kind==="pergola")y=terrace(z,x,y,zz,yaw,2.2,1.6,.04,"#b9b2a5");
  if(kind==="cafe")y=terrace(z,x,y,zz,yaw,3.1,2.1,.1,"#a47b55");
  YARD.at.push([kind,x,y,zz,yaw,i]);const {st,sm,sg}=z;z.base=st;z.st=z.sm=z.yd;z.sg=z.ys;f(z,x,y,zz,yaw,i);z.st=st;z.sm=sm;z.sg=sg;z.base=null;}
function placeItem(z,P,kind,n,mode){const it=ITEM[kind];if(!it)return 0;let got=0;z.want[kind]=(z.want[kind]||0)+n;
  if(z.anchor&&z.anchor[kind]){const b=G.BYDONG.get(z.anchor[kind]);if(b){const d=b.door!=null&&G.NODES[b.door]?G.NODES[b.door]:b.c;const near=P.open.concat(P.wall).filter(s=>!s.used&&Math.hypot(s.x-d[0],s.z-d[1])<45).sort((a,c)=>Math.hypot(a.x-d[0],a.z-d[1])-Math.hypot(c.x-d[0],c.z-d[1]));
    const s=take(near,it.r,{bpad:it.bp,clearLane:kind==="vend"});if(s){s.yaw=Math.atan2(d[0]-s.x,d[1]-s.z)+Math.PI;const y=groundY(s.x,s.z);lay(z,kind,s.x,y,s.z,s.yaw,0);got=1;(API.spots[kind]=API.spots[kind]||[]).push([+s.x.toFixed(1),+s.z.toFixed(1),+s.yaw.toFixed(2)]);}}}const order=mode==="door"?["door"]:mode==="path"?["path","wall","open"]:mode==="wall"?["wall","open"]:["open","wall"];
  const door=mode==="door",options={bpad:it.bp,allowPath:door,allowWalk:door,door,clearLane:kind==="vend"};
  for(let i=got;i<n;i++){let s=null;for(const m of order){s=take(P[m],it.r,options);if(s)break;}if(!s)break;
    const y=groundY(s.x,s.z);lay(z,kind,s.x,y,s.z,s.yaw,got);got++;(API.spots[kind]=API.spots[kind]||[]).push([+s.x.toFixed(1),+s.z.toFixed(1),+s.yaw.toFixed(2)]);}
  z.n[kind]=(z.n[kind]||0)+got;return got;}
function lamps(z,P){
  if(!z.lamp)return 0;
  const geo=proto("lamp_"+z.lamp,G_["lamp_"+z.lamp]),g=GLOW[z.lamp];
  const last=[],max=LOW?14:26,opt={bpad:.5};
  const cand=P.path.filter(s=>!s.used);cand.sort((a,b)=>a.px-b.px||a.pz-b.pz);
  shuffle(cand,mkR(z.id+"L"));
  // Fill gaps within 1 m along the path only if the usual samples run out.
  for(const step of [0,1,-1])pick:for(const s of cand){
    if(last.length>=max)break;
    const x=s.x+step*s.t,v=s.z+step*s.tt;
    for(const p of last)if((p[0]-x)**2+(p[1]-v)**2<400)continue pick;
    if(!ok(x,v,.3,opt)||R?.nearAsphalt?.(x,v))continue;
    // The rotated 26 cm base reaches 18.4 cm. Check every touched cell.
    const y=groundY(x,v);
    let lo=y,hi=y;
    for(let i=0;i<4;i++){
      const a=x+(i&1 ? .19:-.19),b=v+(i&2 ? .19:-.19);
      if(R&&(R.isRoad(a,b)||R.isCrosswalk(a,b)||R.isSidewalk(a,b)))continue pick;
      const h=groundY(a,b);lo=Math.min(lo,h);hi=Math.max(hi,h);
      if(hi-lo>.12)continue pick;
    }
    claim(x,v,.3);bake(z.st,geo,x,y,v,s.yaw);
    z.glow.push(lw(x,y,v,s.yaw,g[0],g[1],g[2]));last.push([x,v]);
  }
  return z.n.lamp=last.length;
}
function mkR(seed){let s=0;for(const ch of String(seed))s=(s*31+ch.charCodeAt(0))%2147483647;s=s||7;return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};}

/* ───────── 짓기 ───────── */
const root=new T.Group();root.name="zone-assets";root.userData.__pfDone=1;// placement-fix.js 일괄 검사 제외(이 모듈이 직접 빈자리를 고른다)
scene.add(root);
const signMat=new T.MeshLambertMaterial({map:null,side:T.FrontSide});
const glassMat=new T.MeshLambertMaterial({color:0xeef6f2,transparent:true,opacity:0.38,depthWrite:false,side:T.DoubleSide,emissive:0x182018});
let KITFL=null;// 부품 상자가 대신 그리는 꽃 종류
const SEA0=seasonNow();
function cherrySeason(zone,s){
  const leaves=zone.cherryLeaves;if(!leaves)return;
  const palette=PAL[s].cherry;
  leaves.count=palette.length?leaves.instanceMatrix.count:0;
  const color=new T.Color();
  for(let i=0;i<leaves.count;i++)leaves.setColorAt(i,WoodlandTrees.tint(color.set(palette[i%palette.length])));
  if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true;
}
function floraMesh(z,s){const L=[];
  for(const f of z.fl){
    // Surveyed paved landing of the 43-2 exterior stair from the upper lane.
    if(f[0]==="azalea"&&Math.hypot(f[1]-29.0,f[3]-536.2)<3.2)continue;
    if(f[0]==="cherry"&&s!=="spring"&&s!=="winter")continue;
    if(KITFL&&KITFL.has(f[0]))continue;// 부품(kit-nature.js flora)이 대신 심었다
    bake(L,floraGeo(f[0],s,f[5]),f[1],f[2],f[3],f[4]);
  }
  return L.length?mergeBaked(L):new T.BufferGeometry();
}
const dc=()=>{let n=0;root.traverse(o=>{if(o.isMesh)n++;});return n;};
for(const z of ZONES){await yieldF();const rn=mkR(z.id);const P=pools(z,rn);
  // Preserve the existing main-world statue placement for each prop density.
  if(z.id==="eng"){
    const [x,zz,yaw]=LOW
      ? [179.50775168863998,1365.0998590392912,0.7171756542112452]
      : [67.043965068027,1491.738126113666,4.973009752492896];
    claim(x,zz,ITEM.statue.r);
    // The GLB has a level base. Extend it into the surveyed slope under all four corners.
    const halfWidth=1.2,halfDepth=.98,heights=[groundY(x,zz)];
    for(const u of [-halfWidth,halfWidth])for(const v of [-halfDepth,halfDepth]){
      const [px,,pz]=lw(x,0,zz,yaw,u,0,v);
      heights.push(groundY(px,pz));
    }
    const top=Math.max(...heights)+.02,bottom=Math.min(...heights)-.08;
    z.st.push(box("#77736e",x,(top+bottom)/2,zz,2*halfWidth,top-bottom,2*halfDepth,0,yaw));
    ITEM.statue.f(z,x,top+.04,zz,yaw);
    z.n.statue=z.want.statue=1;
    API.spots.statue=[[+x.toFixed(1),+zz.toFixed(1),+yaw.toFixed(2)]];
  }
  const items=z.items.slice();
  if(z.common!==false)items.push(["banner",1,"path"],["board",2,"path"],["vend",2,"wall"],["recyc",2,"wall"],["bike",4,"wall"],["umb",Math.min(6,z.bs.length*2),"door"],["rack6",1,"wall"]);
  // 큰 것 먼저(빈자리를 먼저 잡게)
  items.sort((a,b)=>(ITEM[b[0]]?ITEM[b[0]].r:0)-(ITEM[a[0]]?ITEM[a[0]].r:0));
  for(const [k,n,m] of items){const nn=n<=2||YARD.names.has(k)&&window.Kit&&!Kit.off?n:Math.max(1,Math.round(n*DENS));placeItem(z,P,k,nn,m);}
  lamps(z,P);
  const g=new T.Group();g.name="zone-"+z.id;g.userData.zone=z.id;root.add(g);z.group=g;
  if(z.st.length){const m=new T.Mesh(mergeBaked(z.st),MAT);m.castShadow=!LOW;m.receiveShadow=true;m.name="za-static";g.add(m);z.mSt=m;}
  if(z.sm.length){const m=new T.Mesh(mergeBaked(z.sm),MAT);m.castShadow=false;m.receiveShadow=true;m.name="za-small";g.add(m);z.mSm=m;}
  if(z.gl.length){const m=new T.Mesh(mergeBaked(z.gl),glassMat);m.renderOrder=2;m.name="za-glass";g.add(m);z.mGl=m;}
  const cherries=z.fl.filter(f=>f[0]==="cherry");
  if(cherries.length){
    const mesh=WoodlandTrees.instances("cherry",cherries.map(([,x,y,z,yaw])=>({
      x,y:y+3.85,z,yaw,width:5.3,height:3.3
    })),true);
    mesh.name="zone-cherry-crowns";mesh.receiveShadow=true;g.add(mesh);z.cherryLeaves=mesh;cherrySeason(z,SEA0);
  }
  if(z.fl.length){const m=new T.Mesh(floraMesh(z,SEA0),MAT);m.castShadow=false;m.receiveShadow=true;m.name="za-flora";g.add(m);z.mFl=m;}
  if(z.yd.length){const m=new T.Mesh(mergeBaked(z.yd),MAT);m.receiveShadow=true;m.name="za-yard";g.add(m);z.mYd=m;}
  for(const [sg,k] of [[z.sg,"mSg"],[z.ys,"mYs"]])if(sg.p.length){const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(sg.p,3));geo.setAttribute("normal",new T.Float32BufferAttribute(sg.n,3));geo.setAttribute("uv",new T.Float32BufferAttribute(sg.uv,2));geo.computeBoundingSphere();
    const m=new T.Mesh(geo,signMat);m.name=k==="mSg"?"za-signs":"za-yard-signs";g.add(m);z[k]=m;}
  z.st=z.sm=z.gl=z.yd=null;z.sg=z.ys=null;
  if(z.statue){const s=z.statue;const m=new T.Mesh(proto("statue",G_.statue),MAT);m.position.set(s.x,s.y-0.05,s.z);m.rotation.y=s.yaw;m.castShadow=!LOW;m.name="za-statue";g.add(m);z.mStatue=m;API.hero[z.id]={x:s.x,z:s.z,yaw:s.yaw};}
  if(!API.hero[z.id]){const k=Object.keys(z.n).find(k=>z.n[k]&&/armCell|pergola|tunnel|sculpt|cafe|weather|cherry|bed/.test(k));const sp=k&&API.spots[k]&&API.spots[k].find(p=>inZone(z,p[0],p[1]));if(sp)API.hero[z.id]={x:sp[0],z:sp[1],yaw:sp[2],kind:k};}
}
// 아틀라스 텍스처(한 장)
const atex=new T.CanvasTexture(acv);atex.anisotropy=4;if("colorSpace" in atex)atex.colorSpace=T.SRGBColorSpace;signMat.map=atex;signMat.needsUpdate=true;
// All lettering is complete. Inspect the installed image even on a phone.
if(atex.image&&atex.image!==acv){acv.width=acv.height=0;acv=atex.image;acv.translate=false;}

/* ───────── 움직이는 것: 배달 로봇, 드론, 로봇 팔 (공대 구역만) ───────── */
const ZERO=new T.Matrix4().makeScale(0,0,0);
function imesh(geo,n,name){const im=new T.InstancedMesh(geo,MAT,Math.max(1,n));im.count=n;im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.frustumCulled=false;im.castShadow=false;im.name=name;for(let i=0;i<n;i++)im.setMatrixAt(i,ZERO);return im;}
const walkOK=(z,i,e)=>{if(e[2])return false;const a=G.NODES[i],b=G.NODES[e[0]];if(!a||!b)return false;const d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<0.3)return false;
  if(Math.abs(gH(b[0],b[1])-gH(a[0],a[1]))/d>0.13)return false;if(Math.hypot(b[0]-z.c[0],b[1]-z.c[1])>z.R+15)return false;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
  if(R&&R.isRoad(mx,mz,true)&&!R.isCrosswalk(mx,mz))return false;if(G.buildingAt(mx,mz,0)||G.buildingAt(b[0],b[1],0))return false;return true;};
for(const z of ZONES){const dy=z.dyn;
  if(z.robots){const nodes=[];for(let i=0;i<G.NODES.length;i++){const p=G.NODES[i];if(!p||Math.hypot(p[0]-z.c[0],p[1]-z.c[1])>z.R)continue;if(G.ADJ[i]&&G.ADJ[i].some(e=>walkOK(z,i,e)))nodes.push(i);}
    const n=Math.min(nodes.length,Math.max(1,Math.round(z.robots*DENS)));if(n){const rn=mkR(z.id+"rb");dy.robots=[];const im=imesh(proto("robot",G_.robot),n,"za-robots");z.group.add(im);dy.robotIM=im;
      for(let k=0;k<n;k++){const a=nodes[Math.floor(rn()*nodes.length)];dy.robots.push({a,b:a,t:1,len:1,prev:-1,wait:rn()*3,yaw:0,rn});}z.n.robot=n;}}
  if(z.drones){const n=Math.max(1,Math.round(z.drones*DENS));const rn=mkR(z.id+"dr");const pads=dy.pads||[];const base=pads.length?pads:[[z.c[0],gH(z.c[0],z.c[1]),z.c[1]]];
    dy.drones=[];for(let k=0;k<n;k++){const b=base[k%base.length];dy.drones.push({c:[b[0],b[1],b[2]],r:5+rn()*8,alt:6+rn()*5,w:(0.25+rn()*0.25)*(k%2?1:-1),ph:rn()*6.28});}
    const im=imesh(proto("drone",G_.drone),n,"za-drones");z.group.add(im);dy.droneIM=im;z.n.drone=n;}
  if(dy.arms&&dy.arms.length){dy.armA=imesh(proto("armA",G_.armA),dy.arms.length,"za-armA");dy.armB=imesh(proto("armB",G_.armB),dy.arms.length,"za-armB");z.group.add(dy.armA,dy.armB);}}

// Dynamic meshes keep their own references. Dropping the construction
// caches must not dispose the geometry used by a live statue or drone.
for(const cache of [P_,TOR])for(const k of Object.keys(cache))delete cache[k];

// 가로등 불빛: 전체에 InstancedMesh 하나, 밤에만 보인다
const allGlow=[];for(const z of ZONES)for(const q of z.glow)allGlow.push(q);
const glowMat=new T.MeshBasicMaterial({color:0xfff1c4,transparent:true,opacity:0.95,depthWrite:false});
const glowIM=new T.InstancedMesh(new T.SphereGeometry(0.2,6,4),glowMat,Math.max(1,allGlow.length));glowIM.count=allGlow.length;allGlow.forEach((q,i)=>{M4.makeTranslation(q[0],q[1],q[2]);glowIM.setMatrixAt(i,M4);});glowIM.name="za-glow";glowIM.visible=false;root.add(glowIM);

/* ───────── 상징 로봇 GLB(Higgsfield, 가까이 갈 때만 받음) ───────── */
const HF={state:0};
function loadStatue(z){if(HF.state||/[?&]zglb=0/.test(QS))return;HF.state=1;
  const loader=()=>T.GLTFLoader?Promise.resolve():new Promise(res=>{const s=document.createElement("script");s.src="gltf-loader.js";s.onload=res;s.onerror=res;document.head.appendChild(s);});
  fetch("models/hf/props.json",{cache:"no-cache"}).then(r=>r.ok?r.json():{}).catch(()=>({})).then(js=>{const e=js&&js.engRobot;if(!e)throw 0;return loader().then(()=>new Promise((res,rej)=>{if(!T.GLTFLoader)return rej(0);new T.GLTFLoader().load("models/"+e.file,gl=>res([gl.scene,e]),undefined,rej);}));})
   .then(([sc,e])=>{const s=z.statue,bb=new T.Box3().setFromObject(sc),h=bb.max.y-bb.min.y||1,k=(e.height||3.4)/h;sc.scale.setScalar(k);bb.setFromObject(sc);
     sc.position.set(s.x-(bb.min.x+bb.max.x)/2,s.y-0.04-bb.min.y,s.z-(bb.min.z+bb.max.z)/2);const wrap=new T.Group();wrap.position.set(s.x,0,s.z);sc.position.x-=s.x;sc.position.z-=s.z;wrap.add(sc);wrap.rotation.y=s.yaw+(e.rotY||0);
     sc.traverse(o=>{if(o.isMesh){o.castShadow=!LOW;o.receiveShadow=true;if(o.material&&window.Render&&Render.envMap&&"envMap" in o.material){o.material.envMap=Render.envMap;o.material.envMapIntensity=0.6;}}});
     wrap.name="za-statue-glb";z.group.add(wrap);if(z.mStatue)z.mStatue.visible=false;z.mStatueGLB=wrap;HF.state=2;API.stats.statueGLB=true;})
   .catch(()=>{HF.state=3;API.stats.statueGLB=false;});}

/* ───────── 계절 바꾸기 ───────── */
let SEA=SEA0;
function rebuild(s){
  SEA=s||seasonNow();
  for(const key of fCache.keys()){
    const [kind,season]=key.split("|");
    if(season!==SEA||KITFL?.has(kind))fCache.delete(key);
  }
  for(const z of ZONES){
    cherrySeason(z,SEA);
    if(!z.mFl)continue;
    z.mFl.geometry.dispose();z.mFl.geometry=floraMesh(z,SEA);
  }
  API.stats.season=SEA;
}

/* ───────── 매 프레임 ───────── */
const mA=new T.Matrix4(),mB=new T.Matrix4(),mT=new T.Matrix4(),E=new T.Euler();
let last=performance.now(),acc=0,accS=0;
function lod(){const c=G.camera.position;const night=(()=>{const h=hour();return h<6.2||h>=18.4;})();glowIM.visible=night;
  const inside=!!(G.P&&G.P.inside);
  for(const z of ZONES){const d=Math.max(0,Math.hypot(c.x-z.c[0],c.z-z.c[1])-z.R);z.d=d;z.group.visible=!inside&&d<VIS;if(!z.group.visible){z.active=false;continue;}
    if(z.mSm)z.mSm.visible=d<VIS_SM;if(z.mSg)z.mSg.visible=d<VIS_SM+40;if(z.mYd)z.mYd.visible=d<VIS_SM+40;if(z.mYs)z.mYs.visible=d<VIS_SM+40;if(z.mFl)z.mFl.visible=d<VIS_FL;if(z.cherryLeaves)z.cherryLeaves.visible=d<VIS_FL;if(z.mGl)z.mGl.visible=d<VIS_SM+70;
    z.active=d<DYN;for(const k of ["robotIM","droneIM","armA","armB"])if(z.dyn[k])z.dyn[k].visible=z.active;
    if(z.statue&&d<260)loadStatue(z);}}
function stepRobot(z,r,run){const N=G.NODES;if(r.wait>0){r.wait-=run;return;}r.t+=run*1.05/r.len;
  if(r.t>=1){r.prev=r.a;r.a=r.b;const opts=(G.ADJ[r.a]||[]).filter(e=>walkOK(z,r.a,e));let nx=opts.filter(e=>e[0]!==r.prev);if(!nx.length)nx=opts;
    if(!nx.length){r.b=r.a;r.t=0;r.len=1;r.wait=2;return;}const e=nx[Math.floor(r.rn()*nx.length)];r.b=e[0];const a=N[r.a],b=N[r.b];r.len=Math.max(0.5,Math.hypot(b[0]-a[0],b[1]-a[1]));r.t=0;if(r.rn()<0.12)r.wait=1.5+r.rn()*3;}}
function animate(dt,tn){const sp=G.speed||0,run=Math.min(dt*Math.max(0,sp),0.5);
  for(const z of ZONES){if(!z.active)continue;const dy=z.dyn;
    if(dy.robots){const N=G.NODES;dy.robots.forEach((r,i)=>{stepRobot(z,r,run);const a=N[r.a],b=N[r.b];const t=clamp(r.t,0,1);let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
      const x=a[0]+(b[0]-a[0])*t+dz*0.7,zz=a[1]+(b[1]-a[1])*t-dx*0.7;if(l>0.3){let tg=Math.atan2(dx,dz),df=tg-r.yaw;df=Math.atan2(Math.sin(df),Math.cos(df));r.yaw+=df*Math.min(1,dt*6);}
      const bob=r.wait>0?0:Math.sin(tn*14+i)*0.008;M4.compose(V3.set(x,groundY(x,zz)+bob,zz),Q.setFromAxisAngle(UP,r.yaw),S3.set(1,1,1));dy.robotIM.setMatrixAt(i,M4);});dy.robotIM.instanceMatrix.needsUpdate=true;}
    if(dy.drones){dy.drones.forEach((d,i)=>{const t=tn*d.w+d.ph;const x=d.c[0]+Math.cos(t)*d.r,zz=d.c[2]+Math.sin(t*1.0)*d.r*0.7;const y=d.c[1]+d.alt+Math.sin(tn*1.3+d.ph)*0.5;
      const vx=-Math.sin(t)*d.r*d.w,vz=Math.cos(t)*d.r*0.7*d.w;E.set(clamp(vz*0.05,-0.25,0.25),Math.atan2(vx,vz),clamp(-vx*0.05,-0.25,0.25),"YXZ");Q.setFromEuler(E);M4.compose(V3.set(x,y,zz),Q,S3.set(1.2,1.2,1.2));dy.droneIM.setMatrixAt(i,M4);});dy.droneIM.instanceMatrix.needsUpdate=true;}
    if(dy.armA){const k=sp>0?tn:0;dy.arms.forEach((a,i)=>{const th=0.9*Math.sin(k*0.55+a.ph),ph=-0.45+0.5*Math.sin(k*0.8+a.ph*1.3),ps=1.1+0.6*Math.sin(k*1.2+a.ph*0.7);
      mA.makeTranslation(a.x,a.y,a.z);mT.makeRotationY(a.yaw+th);mA.multiply(mT);mT.makeRotationX(ph);mA.multiply(mT);dy.armA.setMatrixAt(i,mA);
      mB.copy(mA);mT.makeTranslation(0,1.1,0);mB.multiply(mT);mT.makeRotationX(ps);mB.multiply(mT);dy.armB.setMatrixAt(i,mB);});dy.armA.instanceMatrix.needsUpdate=true;dy.armB.instanceMatrix.needsUpdate=true;}}}
function tick(now){if(document.hidden){last=now;requestAnimationFrame(tick);return;}
  const dt=Math.min(0.1,(now-last)/1000);last=now;acc+=dt;accS+=dt;
  try{if(acc>0.4){acc=0;lod();}if(accS>3){accS=0;const s=seasonNow();if(s!==SEA)rebuild(s);}animate(dt,now/1000);}catch(e){if(!API._err){API._err=String(e);console.warn("[ZONE-ASSETS] tick",e);}}
  requestAnimationFrame(tick);}
lod();requestAnimationFrame(tick);

/* ───────── API ───────── */
const counts={};for(const z of ZONES)for(const k in z.n)counts[k]=(counts[k]||0)+z.n[k];
API.zones=ZONES.map(z=>({id:z.id,name:z.name,c:[+z.c[0].toFixed(1),+z.c[1].toFixed(1)],R:Math.round(z.R),n:z.n,want:z.want,meshes:z.group.children.length}));
// Only the inspector uses the placement grid after construction. Yield
// between chunks and abandon packing if an inspector takes the live array.
let packed,inspected=false;
async function parkGrid(){
  if(inspected)return;
  const tmp=new Uint8Array(RAS.length>>>3);
  let n=0;
  for(let i=0;i<RAS.length;){
    await yieldF();
    if(inspected)return;
    const stop=Math.min(RAS.length,i+131072);
    while(i<stop){
      if(n+2>tmp.length)return;
      const from=i,value=RAS[i++],end=Math.min(from+255,stop);
      while(i<end&&RAS[i]===value)i++;
      tmp[n++]=i-from;tmp[n++]=value;
    }
  }
  packed=tmp.slice(0,n);RAS=null;
}
function inspectGrid(){
  inspected=true;
  if(packed){
    RAS=new Uint8Array(RW*RH);
    let offset=0;
    for(let i=0;i<packed.length;i+=2){
      const end=offset+packed[i];RAS.fill(packed[i+1],offset,end);offset=end;
    }
    packed=null;
  }
  return RAS;
}
API.season=()=>SEA;API.rebuild=s=>rebuild(s);
API._dbg={ZONES,get ok(){inspectGrid();return ok;},get RAS(){return inspectGrid();},RX0,RZ0,RW,RH,root,CELL,atlas:acv};
API.stats={zones:ZONES.length,counts,meshes:dc(),drawCallsPerZone:Object.fromEntries(ZONES.map(z=>[z.id,z.group.children.length])),glow:allGlow.length,low:LOW,season:SEA,
  verts:ZONES.reduce((s,z)=>s+["mSt","mSm","mFl","mGl","mSg","mYd","mYs"].reduce((a,k)=>a+(z[k]?z[k].geometry.attributes.position.count:0),0),0),atlasUsedPx:ay+arow,scannedObjects:API.stats.scannedObjects,ms:Math.round(performance.now()-tb)};
API.ready=true;console.log("[ZONE-ASSETS]",JSON.stringify(API.stats));
(function kitFlora(n){const N=window.KitNature;if(!N){if(n<400)setTimeout(()=>kitFlora(n+1),500);return;}
  N.loaded.then(ok=>{if(!ok||!N.flora)return;const kinds=new Set(["azalea","fors","bed","roundBed","wist"]),list=[];
    for(const z of ZONES)for(const f of z.fl)if(kinds.has(f[0])&&!(f[0]==="azalea"&&Math.hypot(f[1]-29.0,f[3]-536.2)<3.2))list.push(f);
    N.flora(list,()=>{KITFL=kinds;rebuild(SEA);});});})(0);
try{dispatchEvent(new CustomEvent("zoneassets:ready",{detail:API.stats}));}catch(e){}
await parkGrid();
}
})();
