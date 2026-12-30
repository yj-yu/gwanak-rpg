/* 길거리 풍경 (streetscape.js) — 2026-11-30 길거리 소품 스레드
   사용자: "길거리랑 asset 배치도 실제처럼 잘 해야돼"
   흩뿌리지 않고 규칙으로 놓는다. 자리는 모두 roads.js 가 만든 차도, 인도, 횡단보도, 과속방지턱 자료와 건물 출입구에서 나온다.
   - 가로등: 인도 줄(Roads.runs)의 연석 쪽 0.5m 안, 주요 도로 30m(그 밖 26m) 간격, 양쪽은 반 간격 엇갈림. 팔이 차도 쪽.
            인도가 없는 학교 안 길은 한쪽(진행 방향 오른쪽) 길가 34m 간격의 낮은 등. 횡단보도, 가로수, 출입구, 건물은 비킨다.
   - 횡단보도: 양 끝 인도에 볼라드 2개씩, 차가 다가오는 쪽 연석에 파란 사각 횡단보도 표지(한국 표지 모양, 글자 없음).
   - 과속방지턱: 앞 25m 양 방향 오른쪽에 노란 세모 과속방지턱 표지. 학교 안 주요 도로는 350m마다 제한속도 30 원형 표지.
   - 가드레일: 인도 없는 길에서 길가 3m 밖 땅이 1.1m 넘게 꺼지는 곳(산비탈 길). 4m 마디, 기둥은 땅까지.
   - 정류장: 쉼터(assets.js, 자리는 placement-fix.js) 옆 쓰레기통과 버스 정류장 표지.
   - 건물 출입구(OSM 출입 노드에서 가장 가까운 외벽): 출입구 앞 3.5m는 비우고, 쓰레기통과 분리수거함 한 쌍, 금연 표지,
     강의동, 도서관, 기숙사, 학생회관 옆 자전거 거치대(자전거 몇 대), 붐비는 건물 벽에 자판기 둘, 학생회관과 단과대 앞 게시판,
     기숙사 앞 배달 오토바이 자리, OSM 카페 앞 입간판(A형).
   - 주차장(OSM amenity=parking): roads.js 가 그린 주차 칸(10m 넘는 변, 2.5m 간격, 깊이 5m)마다 차를 65%(낮음 40%) 세운다.
     차도와 겹치는 칸, 다른 모듈이 차를 세운 주차장(303동 서쪽, 102동 옆)은 건너뛴다.
   모두 땅(Roads.surfaceH)에 붙이고, 1m 칸 공간 해시로 서로, 그리고 이미 씬에 있는 소품(InstancedMesh 인스턴스, 작은 메시)과 겹치지 않게 한다.
   성능: 종류마다 InstancedMesh 하나(그리기 호출 약 20). 자전거, 거치대, 배달 스쿠터는 42m, 가로등은 75m 밖에서 싼 모양으로 바꾼다. 모양과 재질은 street-props.js. 0.5초마다 카메라가 15m 넘게 움직였으면 종류별 거리(가로등 600m, 차 420m,
   작은 소품 260m, 낮음은 줄임) 안의 인스턴스만 앞으로 모아 count 를 줄인다(DistVis 와 같은 거리 숨김을 인스턴스 단위로).
   그림자는 품질 '낮음'이 아닐 때 가로등과 차만. 텍스처는 표지 아틀라스 캔버스 한 장(512x256).
   2026-12-26: 가로등, 볼라드, 표지와 기둥, 시선유도봉은 자리 규칙은 그대로 두고 블렌더 부품(kit/street, kit.js)으로 그린다.
   묶음을 못 받으면(?kit=0, WebGL1) 아래 옛 모양이 나온다. 맨홀, 분전함 같은 나머지 설비는 kit-street.js 가 이 모듈 뒤에 놓는다.
   ?street=0 끄기(assets.js 의 셔틀 노선 가로등이 대신 나온다).
   API window.Streetscape { off, ready, stats, layers, ok(x,z,r,옵션), use(x,z,r), lamps, doors, stalls, rails, kit } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.Streetscape={off:QS.get("street")==="0",ready:false,stats:{},layers:{}};
if(API.off)return;
/* 부품 상자의 거리 묶음. undefined 받는 중, null 못 씀 */
let KIT;(window.Kit&&!Kit.off?Kit.load("street"):Promise.resolve(null)).then(f=>{KIT=f||null;},()=>{KIT=null;});
const MOBILE=!!window.__isMobile||/Android|iPhone|iPad/i.test(navigator.userAgent);
let LOW=QS.get("gfx")==="low"||MOBILE;

/* ───────── 작은 도구 ───────── */
let seed=20261130;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
const hash=(x,z)=>{let h=(Math.round(x*7)*73856093)^(Math.round(z*7)*19349663);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};
const col=new T.Color();
function part(geo,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){const g=geo.index?geo.toNonIndexed():geo.clone();
  g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)));
  col.set(color);const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b;}
  g.setAttribute("color",new T.BufferAttribute(c,3));for(const k of Object.keys(g.attributes))if(!["position","normal","color"].includes(k))g.deleteAttribute(k);return g;}
function merge(parts){let n=0;for(const p of parts)n+=p.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),cc=new Float32Array(n*3);let o=0;
  for(const p of parts){pos.set(p.attributes.position.array,o*3);nor.set(p.attributes.normal.array,o*3);cc.set(p.attributes.color.array,o*3);o+=p.attributes.position.count;p.dispose();}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));g.setAttribute("color",new T.BufferAttribute(cc,3));g.computeBoundingSphere();g.computeBoundingBox();return g;}
const BOX=new T.BoxGeometry(1,1,1),CYL=new T.CylinderGeometry(0.5,0.5,1,8),CYL6=new T.CylinderGeometry(0.5,0.5,1,6),ICO=new T.IcosahedronGeometry(0.5,1),TOR=new T.TorusGeometry(0.31,0.028,4,12);
const box=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>part(BOX,c,x,y,z,rx,ry,rz,w,h,d);
const cyl=(c,x,y,z,r,h,rx=0,ry=0,rz=0,g=CYL6)=>part(g,c,x,y,z,rx,ry,rz,r*2,h,r*2);

/* ───────── 모양(바닥 y=0, 앞 +Z, 정점색) ───────── */
const POLE="#8b9298",POLED="#5d646a";
const SHAPES={
  // 주요 도로 가로등: 8m 회색 기둥, 1.6m 팔, LED 등기구(앞 +Z 가 차도)
  lampTall:()=>merge([cyl(POLED,0,0.35,0,0.16,0.7),cyl(POLE,0,4,0,0.085,8),box(POLE,0,7.86,0.8,0.08,0.08,1.6,-0.08),box("#3c4247",0,7.78,1.72,0.34,0.1,0.78),box("#f4f1e6",0,7.72,1.72,0.26,0.02,0.62)]),
  // 작은 길 가로등: 6m, 짧은 팔
  lampShort:()=>merge([cyl(POLED,0,0.25,0,0.13,0.5),cyl(POLE,0,3,0,0.07,6),box(POLE,0,5.9,0.5,0.07,0.07,1.0),box("#3c4247",0,5.84,1.05,0.28,0.09,0.6),box("#f4f1e6",0,5.79,1.05,0.2,0.02,0.48)]),
  delineator:()=>merge([
    cyl("#913e2d",0,.025,0,.125,.05),cyl("#cf4c32",0,.365,0,.046,.68),
    cyl("#ddd9c8",0,.50,0,.047,.045),cyl("#ddd9c8",0,.60,0,.047,.045)
  ]),
  bollard:()=>merge([cyl("#4c5257",0,0.42,0,0.1,0.84,0,0,0,CYL),box("#e8e3cf",0,0.7,0,0.205,0.07,0.205),cyl("#3a3f43",0,0.86,0,0.07,0.05)]),
  pole:()=>merge([cyl(POLE,0,0.5,0,0.035,1)]),
  // 가드레일 4m 마디: W빔 두 줄 무늬(밝은 아연 도금), 기둥 둘(밑으로 0.9m 더 내려가 비탈에서도 땅에 닿음)
  rail:()=>merge([box("#c9d0d5",0,0.62,0,4.02,0.3,0.05),box("#aeb6bc",0,0.56,0.01,4.02,0.05,0.06),box("#aeb6bc",0,0.7,0.01,4.02,0.05,0.06),
    box("#7f878d",-1,-0.12,-0.08,0.1,1.6,0.1),box("#7f878d",1,-0.12,-0.08,0.1,1.6,0.1),box("#8c9399",-1,0.62,-0.05,0.08,0.18,0.08),box("#8c9399",1,0.62,-0.05,0.08,0.18,0.08)]),
  // 자전거 거치대(길이 3.2m, X축): 은색 고리 6개 + 바닥 레일
  rack:()=>{const p=[box("#9aa3a9",0,0.03,0,3.2,0.05,0.12)];for(let i=0;i<6;i++){const x=-1.35+i*0.54;p.push(box("#b8c0c6",x,0.42,-0.3,0.04,0.04,0.04),part(TOR,"#b8c0c6",x,0.36,0,0,Math.PI/2,0,1.1,1.1,1.1));}return merge(p);},
  // 자전거(앞 +Z, 길이 1.7m): 틀은 흰색(인스턴스 색으로 칠함), 바퀴는 짙은 회색
  bike:()=>merge([part(TOR,"#2a2d30",0,0.34,0.55,0,Math.PI/2,0),part(TOR,"#2a2d30",0,0.34,-0.52,0,Math.PI/2,0),
    box("#ffffff",0,0.55,0.05,0.04,0.04,0.95,0.35),box("#ffffff",0,0.5,-0.25,0.04,0.42,0.04,-0.3),box("#ffffff",0,0.62,0.45,0.04,0.5,0.04,0.25),
    box("#222",0,0.82,-0.33,0.12,0.04,0.22),box("#555",0,0.95,0.52,0.5,0.03,0.03),box("#ffffff",0,0.38,-0.38,0.03,0.03,0.32)]),
  // 쓰레기통(회색, 일반) + 분리수거함(파랑) 한 쌍, 폭 1.3m
  bins:()=>merge([box("#7d858b",-0.36,0.45,0,0.55,0.9,0.5),box("#5b6268",-0.36,0.93,0,0.58,0.06,0.53),box("#1e1e1e",-0.36,0.75,0.256,0.3,0.08,0.01),
    box("#2f6db5",0.36,0.45,0,0.55,0.9,0.5),box("#245a96",0.36,0.93,0,0.58,0.06,0.53),box("#1e1e1e",0.36,0.75,0.256,0.12,0.12,0.01),box("#f0f0f0",0.36,0.55,0.256,0.3,0.2,0.01)]),
  bin:()=>merge([cyl("#7d858b",0,0.42,0,0.25,0.84,0,0,0,CYL),cyl("#4e555a",0,0.86,0,0.27,0.05,0,0,0,CYL)]),
  // 자판기(앞 +Z): 몸통은 흰색 정점색 → 인스턴스 색(빨강, 파랑, 흰색)
  vend:()=>merge([box("#ffffff",0,0.92,0,0.98,1.84,0.78),box("#dfe9ee",0,1.3,0.395,0.82,0.7,0.02),box("#2b2f33",0,0.35,0.395,0.6,0.16,0.02),box("#c8c8c8",0.33,0.85,0.395,0.12,0.22,0.02),box("#9aa0a4",0,1.86,0,1.0,0.04,0.8)]),
  // 게시판(학생회관, 단과대 앞): 기둥 둘, 판 2.4x1.2m, 작은 지붕, 색 종이
  board:()=>{const p=[box("#4a4f54",-1.25,1.1,0,0.08,2.2,0.08),box("#4a4f54",1.25,1.1,0,0.08,2.2,0.08),box("#6b5a45",0,1.6,0,2.5,1.25,0.06),box("#c9b08a",0,1.6,0.035,2.36,1.12,0.01),box("#3d4348",0,2.32,0.05,2.7,0.05,0.4,0.15)];
    const cs=["#fff8dc","#ffffff","#ffd7c2","#d8ecff","#e5ffd8","#fff2a8","#f6d6f0"];let k=0;for(let r=0;r<2;r++)for(let i=0;i<5;i++){const w=0.3+((i*7+r*3)%4)*0.04,h=0.38+((i+r)%3)*0.05;p.push(box(cs[k++%7],-0.95+i*0.47,1.33+r*0.52,0.045,w,h,0.006));}return merge(p);},
  // 배달 오토바이(앞 +Z): 빨강 몸통, 뒤 배달통
  moto:()=>merge([part(TOR,"#222",0,0.3,0.62,0,Math.PI/2,0,0.95,0.95,1.6),part(TOR,"#222",0,0.3,-0.55,0,Math.PI/2,0,0.95,0.95,1.6),box("#ffffff",0,0.48,0,0.32,0.28,1.0),box("#ffffff",0,0.72,0.42,0.3,0.5,0.2,-0.3),
    box("#202020",0,0.74,-0.18,0.3,0.08,0.55),box("#555",0,1.02,0.55,0.6,0.04,0.04),box("#e8e8e8",0,0.95,-0.6,0.48,0.42,0.46),box("#bbb",0,1.17,-0.6,0.5,0.03,0.48)]),
  // 입간판(A형, 카페 앞): 검은 칠판 두 장, 나무 틀
  aframe:()=>merge([box("#7a5a3a",0,0.48,0.17,0.62,0.98,0.035,-0.33),box("#7a5a3a",0,0.48,-0.17,0.62,0.98,0.035,0.33),box("#22272a",0,0.5,0.19,0.5,0.8,0.01,-0.33),box("#22272a",0,0.5,-0.19,0.5,0.8,0.01,0.33),
    box("#f3efe2",0,0.68,0.25,0.36,0.05,0.005,-0.33),box("#f3efe2",0,0.52,0.3,0.28,0.04,0.005,-0.33),box("#f0b04a",0,0.38,0.35,0.22,0.06,0.005,-0.33)]),
  glow:()=>new T.BoxGeometry(0.24,0.035,0.52)
};

/* ───────── 표지 아틀라스(512x256, 128 칸): 위 줄 앞면, 아래 줄 같은 모양의 회색 뒷면. 글자 없이 한국 교통안전표지 모양 ───────── */
const SIGN={cross:0,bump:1,limit:2,nosmoke:3,bus:4};
function atlas(){const cv=document.createElement("canvas");cv.width=640;cv.height=256;const c=cv.getContext("2d");c.clearRect(0,0,640,256);
  const shape=(i,row,fn)=>{c.save();c.translate(i*128+64,row*128+64);fn();c.restore();};
  const sq=(r)=>{c.beginPath();c.moveTo(-r+10,-r);c.arcTo(r,-r,r,r,10);c.arcTo(r,r,-r,r,10);c.arcTo(-r,r,-r,-r,10);c.arcTo(-r,-r,r,-r,10);c.closePath();};
  const tri=(r)=>{c.beginPath();c.moveTo(0,-r);c.lineTo(r*0.95,r*0.68);c.lineTo(-r*0.95,r*0.68);c.closePath();};
  const circ=r=>{c.beginPath();c.arc(0,0,r,0,Math.PI*2);};
  const silh=[()=>sq(58),()=>tri(60),()=>circ(58),()=>circ(58),()=>sq(58)];
  // 0 횡단보도(파란 사각, 흰 세모 안에 걷는 사람과 줄무늬)
  shape(0,0,()=>{sq(58);c.fillStyle="#1d5fb4";c.fill();c.lineWidth=4;c.strokeStyle="#fff";c.stroke();tri(42);c.fillStyle="#fff";c.fill();
    c.fillStyle="#111";for(let k=0;k<4;k++)c.fillRect(-26+k*14,24,8,6);c.beginPath();c.arc(2,-14,5,0,7);c.fill();c.lineWidth=5;c.strokeStyle="#111";c.beginPath();c.moveTo(0,-8);c.lineTo(-3,6);c.lineTo(-10,18);c.moveTo(-3,6);c.lineTo(6,18);c.moveTo(-1,-3);c.lineTo(-10,4);c.moveTo(-1,-3);c.lineTo(9,2);c.stroke();});
  // 1 과속방지턱(노란 세모, 빨간 테, 둔덕 그림)
  shape(1,0,()=>{tri(60);c.fillStyle="#c8102e";c.fill();tri(46);c.fillStyle="#f6c700";c.fill();c.fillStyle="#111";c.beginPath();c.moveTo(-30,24);c.quadraticCurveTo(0,-6,30,24);c.closePath();c.fill();c.fillRect(-34,24,68,5);});
  // 2 제한속도 30(흰 원, 빨간 테)
  shape(2,0,()=>{circ(58);c.fillStyle="#c8102e";c.fill();circ(45);c.fillStyle="#fff";c.fill();c.fillStyle="#111";c.font="bold 50px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText("30",0,3);});
  // 3 금연(흰 원, 담배, 빨간 빗금)
  shape(3,0,()=>{circ(58);c.fillStyle="#fff";c.fill();c.fillStyle="#333";c.fillRect(-34,-6,50,12);c.fillStyle="#e07a2a";c.fillRect(16,-6,10,12);c.strokeStyle="#999";c.lineWidth=3;c.beginPath();c.moveTo(30,-12);c.quadraticCurveTo(36,-24,30,-34);c.stroke();
    c.lineWidth=10;c.strokeStyle="#c8102e";circ(50);c.stroke();c.beginPath();c.moveTo(-35,-35);c.lineTo(35,35);c.stroke();});
  // 4 버스 정류장(파란 사각, 흰 버스 그림)
  shape(4,0,()=>{sq(58);c.fillStyle="#1d5fb4";c.fill();c.fillStyle="#fff";c.fillRect(-32,-30,64,46);c.fillStyle="#1d5fb4";c.fillRect(-26,-24,52,18);c.fillStyle="#fff";c.beginPath();c.arc(-18,22,8,0,7);c.arc(18,22,8,0,7);c.fill();c.fillRect(-32,10,64,6);});
  for(let i=0;i<5;i++)shape(i,1,()=>{silh[i]();c.fillStyle="#8d959b";c.fill();c.fillStyle="#7a8187";c.fillRect(-4,-40,8,80);});
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace||t.colorSpace;t.anisotropy=4;return t;}
function signGeo(i,size){// 앞면(+Z) 과 뒷면(-Z) 두 장, UV 는 아틀라스 칸
  const W=640,u0=i*128/W,u1=(i+1)*128/W;const g=new T.BufferGeometry(),h=size/2,z=0.012;
  const P=[-h,-h,z, h,-h,z, h,h,z, -h,-h,z, h,h,z, -h,h,z,  h,-h,-z, -h,-h,-z, -h,h,-z, h,-h,-z, -h,h,-z, h,h,-z];
  const N=[];for(let k=0;k<6;k++)N.push(0,0,1);for(let k=0;k<6;k++)N.push(0,0,-1);
  const UV=[u0,0.5, u1,0.5, u1,1, u0,0.5, u1,1, u0,1,  u0,0, u1,0, u1,0.5, u0,0, u1,0.5, u0,0.5];
  g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("normal",new T.Float32BufferAttribute(N,3));g.setAttribute("uv",new T.Float32BufferAttribute(UV,2));g.computeBoundingSphere();return g;}

/* ───────── 층(종류마다 InstancedMesh 하나, 카메라 거리로 앞쪽에 모으기) ───────── */
const LAYERS=[];
function layer(name,geo,mat,o){const L={name,geo,mat,far:o.far||260,shadow:!!o.shadow,items:[],mesh:null,colors:!!o.colors,keep:!!o.keep,near:o.near||0,farGeo:o.farGeo||null,farMat:o.farMat||null};LAYERS.push(L);API.layers[name]=L;return L;}
const _M=new T.Matrix4(),_Q=new T.Quaternion(),_V=new T.Vector3(),_S=new T.Vector3(),_E=new T.Euler(),UP=new T.Vector3(0,1,0);
function add(L,x,y,z,ry,s,c,sy){_Q.setFromAxisAngle(UP,ry||0);_S.set(s||1,sy||s||1,s||1);_M.compose(_V.set(x,y,z),_Q,_S);L.items.push({x,z,e:_M.elements.slice(),c:c==null?null:c});}
// 배치가 끝난 뒤에는 각 물체의 행렬과 색은 고정이고, 보이는 거리와 taken만 바뀐다.
// 0은 범위 밖, 1은 가까운 모양, 2는 먼 모양이다. 각 목록은 바뀐 첫 자리부터 쓴다.
function compactLayer(L,camera){
  const im=L.mesh,far=L.farMesh,reach=far?L.near:L.far,near2=reach*reach,far2=L.far*L.far;
  // KitYard가 두 모양을 모두 교체한 뒤에는 이동해도 이전 소품을 깨우지 않는다.
  if(im.layers.mask===0&&(!far||far.layers.mask===0))return;
  const shown=L.shown??=new Uint8Array(L.items.length);
  let n=0,m=0,dirty=0,first=-1,farFirst=-1,mat,colors,farMat,farColors;
  for(let i=0;i<L.items.length;i++){
    const it=L.items[i];let next=0;
    if(!it.taken){
      if(!camera||L.keep)next=1;
      else{
        const dx=it.x-camera.position.x,dz=it.z-camera.position.z,d=dx*dx+dz*dz;
        next=d<=near2?1:far&&d<=far2?2:0;
      }
    }
    if(shown[i]!==next){dirty|=shown[i]|next;shown[i]=next;}
    if(!next)continue;
    const k=next===1?n++:m++;
    if(!(dirty&next))continue;
    if(next===1){
      if(!mat){first=k;mat=im.instanceMatrix.array;}
      mat.set(it.e,k*16);
    }else{
      if(!farMat){farFirst=k;farMat=far.instanceMatrix.array;}
      farMat.set(it.e,k*16);
    }
    if(L.colors){
      const c=next===1?(colors??=im.instanceColor.array):(farColors??=far.instanceColor.array);
      col.set(it.c==null?0xffffff:it.c);col.toArray(c,k*3);
    }
  }
  publish(im,n,first);
  if(far)publish(far,m,farFirst);
}
function publish(im,n,first){
  if(first>=0||im.count!==n)im.boundingSphere=null;
  im.count=n;im.visible=n>0;
  if(first<0)return;
  uploadChanges(im.instanceMatrix,first,n);
  if(im.instanceColor)uploadChanges(im.instanceColor,first,n);
}
function uploadChanges(a,first,n){
  // 첫 업로드는 버퍼 전체를 만든다. 그 뒤에는 가까운 것과 먼 것의 변경 구간이 다르다.
  if(a.version){
    const start=first*a.itemSize,end=n*a.itemSize,pending=a.updateRanges[0];
    // 화면 밖에서 여러 번 이동해도 그리기 전에 쌓인 앞부분을 놓치지 않는다.
    if(pending){
      const last=Math.max(end,pending.start+pending.count);
      pending.start=Math.min(start,pending.start);pending.count=last-pending.start;
    }else a.addUpdateRange(start,end-start);
  }
  a.needsUpdate=true;
}
function mountLayer(root,L,camera){
  if(!L.items.length)return;
  const n=L.items.length,im=L.mesh=new T.InstancedMesh(L.geo,L.mat,n);
  im.name="street-"+L.name;im.castShadow=L.shadow&&!LOW;im.receiveShadow=true;im.userData.__pfDone=1;
  if(L.colors)im.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);
  if(L.farGeo){
    const far=L.farMesh=new T.InstancedMesh(L.farGeo,L.farMat,n);
    far.name="street-far-"+L.name;far.castShadow=im.castShadow;far.receiveShadow=true;far.userData.__pfDone=1;
    if(L.colors)far.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);
    root.add(far);
  }
  compactLayer(L,camera);root.add(im);
  if(L.name.startsWith("car-")||L.name.startsWith("sign-"))window.Render?.prepareDetail?.(im);
}
let lastCX=1e9,lastCZ=1e9;
function compact(){
  // 복구 중에는 임시 배열이 반환될 수 있으므로 직전 위치와 목록을 그대로 둔다.
  if(window.__gwCtxLost)return;
  const camera=window.__g?.camera;if(!camera)return;
  const {x,z}=camera.position;if(Math.hypot(x-lastCX,z-lastCZ)<15)return;
  lastCX=x;lastCZ=z;
  for(const L of LAYERS)if(L.mesh&&!L.keep)compactLayer(L,camera);
}
function advance(steps,deadline){
  do{if(steps.next().done)return true;}while(performance.now()<deadline);
  return false;
}

// Paths, signs and prop templates depend only on the loaded campus survey.
// KitStreet and KitYard reserve space after this pass. For each 32 m tile
// keep only the flag planes that are in use. Each row is 32 one-metre bits.
function propGrid(width,height){
  const cols=Math.ceil(width/32),count=cols*Math.ceil(height/32)*5;
  const slots=count>65535?new Uint32Array(count):new Uint16Array(count);
  const pages=[];
  let used=0;
  const first=(x,z)=>((z>>5)*cols+(x>>5))*5;
  const row=(id,z)=>((id&511)<<5)|(z&31); // 512 planes per 64 KiB page
  return {
    mark(x,z,bits){
      for(let k=first(x,z);bits;bits>>>=1,k++)if(bits&1){
        let id=slots[k];
        if(!id){
          id=slots[k]=++used;
          if(!pages[id>>9])pages.push(new Uint32Array(16384));
        }
        pages[id>>9][row(id,z)]|=1<<(x&31);
      }
    },
    read(x,z){
      let bits=0,k=first(x,z);
      for(let flag=1;flag<=16;flag<<=1,k++){
        const id=slots[k];
        if(id&&(pages[id>>9][row(id,z)]&(1<<(x&31))))bits|=flag;
      }
      return bits;
    },
    get bytes(){return slots.byteLength+pages.length*65536;}
  };
}
let preparation=null;
function* prepareStatic(D,prepared){
  const [X0,Z0,X1,Z1]=D.bounds,OW=Math.ceil(X1-X0),OH=Math.ceil(Z1-Z0);
  const OCC=prepared.occupancy=propGrid(OW,OH);
  /* 보행로: 보행로, 계단 가운데는 비움(건물 앞 소품용) */
  const stamp=(ax,az,bx,bz,middle,walk)=>{const r=Math.max(middle,walk),x0=Math.max(0,Math.floor(Math.min(ax,bx)-r-X0)),x1=Math.min(OW-1,Math.ceil(Math.max(ax,bx)+r-X0)),z0=Math.max(0,Math.floor(Math.min(az,bz)-r-Z0)),z1=Math.min(OH-1,Math.ceil(Math.max(az,bz)+r-Z0));
    const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz||1e-9;for(let j=z0;j<=z1;j++){const pz=Z0+j+0.5;for(let i=x0;i<=x1;i++){const px=X0+i+0.5;let t=((px-ax)*dx+(pz-az)*dz)/L;t=t<0?0:t>1?1:t;const ex=px-ax-dx*t,ez=pz-az-dz*t;const d2=ex*ex+ez*ez,bits=(d2<=middle*middle?8:0)|(walk&&d2<=walk*walk?16:0);if(bits)OCC.mark(i,j,bits);}}};
  for(const [i,r] of D.r.entries()){
    if(!/^(footway|path|pedestrian|steps|cycleway|track)$/.test(r.t)||!r.p)continue;
    const tag=window.CampusRoadSurvey?.ways[i]||{};
    // Keep lamp bases (16 cm radius) off the full surveyed path. Half a raster-cell
    // diagonal covers the difference between a candidate position and its cell centre.
    const ground=!r.tu&&(!tag.bridge||tag.bridge==="no")&&tag.area!=="yes";
    const walk=ground?window.CampusWalkways.width(r,i)/2+.16+Math.SQRT1_2:0;
    for(let k=1;k<r.p.length;k++){
      yield;
      stamp(...r.p[k-1],...r.p[k],r.t==="track"?0:r.t==="steps"?2.0:1.1,walk);
    }
  }
  const detailed=window.StreetProps?.shapes||{};
  for(const [name,shape] of Object.entries(SHAPES)){yield;prepared.shapes[name]=(detailed[name]||shape)();}
  // 삼각형이 많거나 멀리까지 보이는 것은 멀리서 옛 상자 모양을 쓴다.
  prepared.far={};
  for(const name of ["lampTall","lampShort","rack","bike","moto"])if(detailed[name]){yield;prepared.far[name]=SHAPES[name]();}
  yield;prepared.atlas=atlas();
  prepared.done=true;
}
function prepare(D){
  const prepared={shapes:{},far:{},done:false,ms:0};
  const steps=prepareStatic(D,prepared);
  prepared.step=deadline=>{
    const start=performance.now();
    advance(steps,deadline);
    prepared.ms+=performance.now()-start;
    return prepared.done;
  };
  return prepared;
}

// Adjacent edges of a parking polygon can claim the same corner.
// Compare the two rectangles along both local axes of each car.
function parkedOverlap(a,b){
  const x=a.x-b.x,z=a.z-b.z;
  const s=Math.abs(a.s*b.c-a.c*b.s),c=Math.abs(a.c*b.c+a.s*b.s);
  return Math.abs(x*a.c-z*a.s)<a.w+b.w*c+b.l*s&&Math.abs(x*a.s+z*a.c)<a.l+b.l*c+b.w*s&&
         Math.abs(x*b.c-z*b.s)<b.w+a.w*c+a.l*s&&Math.abs(x*b.s+z*b.c)<b.l+a.l*c+a.w*s;
}
function* parkedCars(lots,low,mark){
  const cells=new Map(),keep=new Uint8Array(lots.length);
  // Give the common set priority, then fill the extra stalls on high.
  for(let pass=0;pass<=(low?0:1);pass++){
    slot:for(let i=0;i<lots.length;i++){
      if(i%24===0)yield;
      const {x,z,ry}=lots[i],h=hash(x+.5,z-.5);
      if(pass===0?h>=.4:h<.4||h>=.65)continue;
      mark(x,z,1.3,1); // preserve reservations used by later street props
      const spec=FleetSpecs[FleetSpawn.parkedModel(x,z)];
      const box={x,z,s:Math.sin(ry),c:Math.cos(ry),w:spec.width/2,l:spec.length/2};
      // The longest diagonal in the parked fleet is under 6 m.
      const key=Math.floor(x/6)*4096+Math.floor(z/6);
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
        for(let p=cells.get(key+a*4096+b);p;p=p.next)if(parkedOverlap(box,p))continue slot;
      }
      box.next=cells.get(key);
      cells.set(key,box);
      keep[i]=1;
    }
  }
  return lots.filter((_,i)=>keep[i]);
}

/* ───────── 본체 ───────── */
function* build(G,prepared){const R=window.Roads,A=window.ASSETS||{};
  if(window.Render&&Render.tier==="low")LOW=true;
  const D=G.D,[X0,Z0,X1,Z1]=D.bounds;
  const surf=(x,z)=>R.surfaceH?R.surfaceH(x,z):G.hAt(x,z);
  const gnd=(x,z)=>R.groundHeight?R.groundHeight(x,z):G.hAt(x,z);
  /* 공간 해시(1m 칸): 1 내 소품, 2 비워 둘 곳(출입구 앞), 4 이미 있는 소품, 8 보행로 가운데, 16 지상 보행로의 조사 폭(가로등 기초용) */
  const OW=Math.ceil(X1-X0),OH=Math.ceil(Z1-Z0),OCC=prepared.occupancy;
  const flags=(x,z)=>{const i=Math.floor(x-X0),j=Math.floor(z-Z0);return i<0||j<0||i>=OW||j>=OH?0:OCC.read(i,j);};
  const mark=(x,z,r,bit)=>{
    const reach=Math.ceil(r),limit=(r+.5)*(r+.5);
    for(let j=-reach;j<=reach;j++){
      const row=Math.floor(z+j-Z0);if(row<0||row>=OH)continue;
      for(let i=-reach;i<=reach;i++){
        if(i*i+j*j>limit)continue;
        const xCell=Math.floor(x+i-X0);
        if(xCell>=0&&xCell<OW)OCC.mark(xCell,row,bit);
      }
    }
  };
  const busy=(x,z,r,bits)=>{
    const reach=Math.ceil(r),limit=r*r+.25;
    for(let j=-reach;j<=reach;j++){
      if(j*j>limit)continue;
      const row=Math.floor(z+j-Z0);if(row<0||row>=OH)return true;
      for(let i=-reach;i<=reach;i++){
        if(i*i+j*j>limit)continue;
        const xCell=Math.floor(x+i-X0);
        if(xCell<0||xCell>=OW||(OCC.read(xCell,row)&bits))return true;
      }
    }
    return false;
  };
  const onPath=(x,z)=>(flags(x,z)&8)>0;
  /* 물(연못 등) */
  const WATER=D.a.filter(a=>/water|pond|reservoir/.test(a.t)&&a.p&&a.p.length>2).map(a=>{let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of a.p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}return {p:a.p,bb:[x0-2,z0-2,x1+2,z1+2]};});
  const pip=(x,z,P)=>{let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const xi=P[i][0],zi=P[i][1],xj=P[j][0],zj=P[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;};
  const inWater=(x,z)=>WATER.some(w=>x>w.bb[0]&&x<w.bb[2]&&z>w.bb[1]&&z<w.bb[3]&&pip(x,z,w.p));
  /* 다른 모듈이 따로 지은 주차장, 광장 상자(여기엔 차를 세우지 않음) */
  const SKIPBOX=[[-12,1250,64,1360]];// 303동 서쪽 주차장(b303.js)
  try{const lot=window.CampusFill&&CampusFill.lot;if(lot&&lot.poly){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of lot.poly){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}SKIPBOX.push([x0-4,z0-4,x1+4,z1+4]);}}catch(e){}
  const inSkip=(x,z)=>SKIPBOX.some(b=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]);
  /* 이미 있는 소품을 해시에 찍기: InstancedMesh 인스턴스(움직이는 것 빼고), 작은 메시와 그룹 */
  const root=new T.Group();root.name="streetscape";root.userData.__pfDone=1;
  {const skip=new Set();const markObj=o=>{if(o)skip.add(o);};for(const n of G.npcs||[])markObj(n.obj);for(const b of G.buses||[])markObj(b.mesh);for(const b of G.B||[]){markObj(b.mesh);if(b.ch)markObj(b.ch.im);}
    if(R.root)markObj(R.root);for(const t of A.traffic||[])markObj(t.o);
    // The survey runs in the background. A passing character must not
    // reserve a permanent spot or require a pose-dependent bounding box.
    markObj(G.P?.obj);
    for(const h of A.hikers||[])markObj(h.o);
    for(const c of G.CATS||[])markObj(c.obj);
    // Only groups smaller than ten metres are marked as a whole. Once
    // either span reaches that limit, visit the individual props below.
    class PropBounds extends T.Box3{
      expandByObject(o,precise){
        if(this.max.x-this.min.x>=10||this.max.z-this.min.z>=10)return this;
        return super.expandByObject(o,precise);
      }
    }
    const v=new T.Vector3(),bx=new PropBounds();let n=0;
    let visited=0;
    function* visit(o){
      if(++visited%32===0)yield;
      if(skip.has(o)||!o.visible)return;
      o.updateWorldMatrix(false,false);
      if(o.isInstancedMesh){if(o.instanceMatrix.usage===T.DynamicDrawUsage||o.userData.gwGrass)return;const gb=o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere);if(!gb||gb.radius>8)return;
        if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const bb=o.geometry.boundingBox;if(bb.max.y-bb.min.y<0.2)return;// 납작한 것(노면 그림, 화단 흙)은 막지 않음
        const e=o.instanceMatrix.array,w=o.matrixWorld.elements;
        for(let i=0;i<o.count;i++){if(i%64===0)yield;const k=i*16,sc=Math.hypot(e[k],e[k+1],e[k+2]);if(sc<1e-4)continue;
          const x=e[k+12],y=e[k+13],z=e[k+14],a=e[k+15];
          const wx=w[0]*x+w[4]*y+w[8]*z+w[12]*a,wz=w[2]*x+w[6]*y+w[10]*z+w[14]*a;
          const r=Math.min(3,Math.max(0.4,gb.radius*sc*0.6));mark(wx,wz,r,4);n++;}return;}
      if(o.isMesh&&!o.children.length){if(!o.geometry)return;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const bs=o.geometry.boundingSphere;if(!bs)return;const sc=o.getWorldScale(_S).x;
        if(bs.radius*sc<6&&bs.radius*sc>0.15){v.copy(bs.center).applyMatrix4(o.matrixWorld);mark(v.x,v.z,Math.max(0.4,bs.radius*sc*0.6),4);n++;}return;}
      if((o.isGroup||o.type==="Object3D")&&o!==G.scene&&o.children.length&&o.children.length<40){bx.setFromObject(o);const w=bx.max.x-bx.min.x,d=bx.max.z-bx.min.z;if(isFinite(w)&&w<10&&d<10){mark((bx.min.x+bx.max.x)/2,(bx.min.z+bx.max.z)/2,Math.max(0.5,Math.hypot(w,d)*0.35),4);n++;return;}}
      for(const c of o.children.slice())yield* visit(c);
    }
    // Exclude large skipped roots before updating their descendants' transforms.
    G.scene.updateWorldMatrix(false,false);
    for(const c of G.scene.children.slice())yield* visit(c);
    API.stats.prescan=n;}
  let trees=0;
  for(const [x,z] of (R.treeSpots?R.treeSpots():[])){
    if(++trees%64===0)yield;
    mark(x,z,1.2,4);
  }
  /* 출입구: 건물 외벽에서 가장 가까운 변, 바깥 법선 */
  const doors=[];for(const b of G.NAMED||[]){yield;if(b.door==null||!G.NODES[b.door]||!b.p)continue;const d=G.NODES[b.door];let best=null,bd=1e9;
    for(let i=0;i<b.p.length;i++){const a=b.p[i],c=b.p[(i+1)%b.p.length];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<3)continue;let t=((d[0]-a[0])*dx+(d[1]-a[1])*dz)/(L*L);t=Math.max(0.1,Math.min(0.9,t));
      const px=a[0]+dx*t,pz=a[1]+dz*t,dd=Math.hypot(px-d[0],pz-d[1]);if(dd<bd){bd=dd;best={px,pz,tx:dx/L,tz:dz/L,L};}}
    if(!best||bd>25)continue;let nx=-best.tz,nz=best.tx;if(pip(best.px+nx*0.8,best.pz+nz*0.8,b.p)){nx=-nx;nz=-nz;}
    doors.push({b,x:best.px,z:best.pz,nx,nz,tx:best.tx,tz:best.tz,L:best.L});mark(best.px+nx*2,best.pz+nz*2,2.6,2);mark(d[0],d[1],1.6,2);}
  const notRoad=(x,z,r)=>{if(R.isRoad(x,z)||R.isCrosswalk(x,z))return false;if(r>0.3){for(const [ox,oz] of [[r,0],[-r,0],[0,r],[0,-r]])if(R.isRoad(x+ox,z+oz)||R.isCrosswalk(x+ox,z+oz))return false;}return true;};
  const inside=(x,z)=>x>X0+2&&x<X1-2&&z>Z0+2&&z<Z1-2;
  // 일반 소품 자리: 차도, 횡단보도, 건물, 물, 보행로 가운데, 출입구 앞, 다른 소품이 아니고 비탈이 심하지 않은 곳
  const flatOK=(x,z,r)=>{const h=gnd(x,z);return Math.abs(gnd(x+r,z)-h)<0.45&&Math.abs(gnd(x-r,z)-h)<0.45&&Math.abs(gnd(x,z+r)-h)<0.45&&Math.abs(gnd(x,z-r)-h)<0.45;};
  const ok=(x,z,r,o={})=>inside(x,z)&&!window.KYUJANGGAK?.inForecourt?.(x,z)&&notRoad(x,z,r)&&!G.buildingAt(x,z,r*0.5+0.15)&&!busy(x,z,r,1|(o.door?0:2)|(o.free?0:4))&&(o.path||!onPath(x,z))&&!inWater(x,z)&&(o.slope||flatOK(x,z,Math.max(0.5,r)));
  API.ok=(x,z,r,o)=>ok(x,z,r||0.6,o);API.use=(x,z,r)=>mark(x,z,r,1);
  Object.assign(API,{doors,lamps:[],stalls:[],rails:[],kit:null});
  const ST=API.stats;const cnt=k=>{ST[k]=(ST[k]||0)+1;};

  /* 재질, 층 */
  const LMAT=new T.MeshLambertMaterial({vertexColors:true}),MAT=window.StreetProps?.material||LMAT;
  const lod=(name,near=LOW?28:42)=>prepared.far[name]?{near,farGeo:prepared.far[name],farMat:LMAT}:{};
  const SMAT=new T.MeshLambertMaterial({map:prepared.atlas,alphaTest:0.5,side:T.FrontSide});
  const FAR_S=LOW?150:260,FAR_L=LOW?420:600,FAR_C=LOW?280:420;
  const L_lampT=layer("lampTall",prepared.shapes.lampTall,MAT,{far:FAR_L,shadow:true,...lod("lampTall",LOW?40:75)}),L_lampS=layer("lampShort",prepared.shapes.lampShort,MAT,{far:FAR_L,shadow:true,...lod("lampShort",LOW?40:75)});
  const glowMat=A.lampGlow||new T.MeshBasicMaterial({color:0xfff1b8,transparent:true,opacity:0});const L_glow=layer("glow",prepared.shapes.glow,glowMat,{keep:true});
  const L_boll=layer("bollard",prepared.shapes.bollard,MAT,{far:FAR_S}),L_pole=layer("pole",prepared.shapes.pole,MAT,{far:FAR_S+60});
  const L_sign={};for(const [k,i] of Object.entries(SIGN))L_sign[k]=layer("sign-"+k,signGeo(i,k==="nosmoke"?0.45:k==="bus"?0.55:0.72),SMAT,{far:FAR_S+60});
  const L_rail=layer("rail",prepared.shapes.rail,MAT,{far:FAR_S+140}),L_rack=layer("rack",prepared.shapes.rack,MAT,{far:FAR_S,...lod("rack")}),L_bike=layer("bike",prepared.shapes.bike,MAT,{far:FAR_S-40,colors:true,...lod("bike")});
  const L_bins=layer("bins",prepared.shapes.bins,MAT,{far:FAR_S}),L_bin=layer("bin",prepared.shapes.bin,MAT,{far:FAR_S}),L_vend=layer("vend",prepared.shapes.vend,MAT,{far:FAR_S,colors:true});
  const L_board=layer("board",prepared.shapes.board,MAT,{far:FAR_S}),L_moto=layer("moto",prepared.shapes.moto,MAT,{far:FAR_S-40,colors:true,...lod("moto")}),L_af=layer("aframe",prepared.shapes.aframe,MAT,{far:FAR_S-60});
  const ryOf=(dx,dz)=>Math.atan2(dx,dz);// 앞(+Z)을 (dx,dz)로
  /* 부품 상자: 자리마다 방향과 기울기를 아주 조금씩 다르게(자리에서 뽑은 해시라 늘 같다) */
  const kit=KIT&&Kit.has("street","lamp-8m")?Kit.batch("street"):null;API.kit=kit;
  const wob=(x,z,k)=>(hash(x+k*1.7,z-k*2.3)-.5)*2;
  const PLATE={cross:["sign-cross",.36],bump:["sign-bump",.44],limit:["sign-speed30",.33],nosmoke:["sign-nosmoke",.25]};// 판, 판 가운데에서 기둥 끝까지
  const sign=(k,x,z,fx,fz,hp)=>{
    const move=edgeSigns.get(rampKey(x,z));
    let y;
    if(move&&move[0]===k){
      if(move.length<=4)y=R.fixtureH?.(x,z,move[3]??"ground");
      else{
        x=move[3];z=move[4];
        if(R.isRoad(x,z)||R.isCrosswalk(x,z)||shut(x,z)||G.buildingAt(x,z,.3)||busy(x,z,.6,1|2|4)||inWater(x,z))return false;
        y=R.fixtureH?.(x,z,move[5]??19);
      }
    }
    y??=surf(x,z);
    const yaw=ryOf(fx,fz);
    if(kit&&k==="bus")kit.put("sign-bus",x,y,z,{yaw,far:320});
    else if(kit){const [id,top]=PLATE[k],o={yaw:yaw+wob(x,z,1)*.04,wall:1,far:300};
      kit.put("sign-post",x,y,z,{size:[.1,hp+top,1],far:300});kit.put(id,x,y+hp,z,o);kit.put("sign-back",x,y+hp,z,o);}
    else{add(L_pole,x,y,z,0,1,null,hp+0.32);add(L_sign[k],x+fx*0.05,y+hp,z+fz*0.05,yaw);}
    mark(x,z,0.5,1);cnt("sign_"+k);};
  const bollard=(x,y,z)=>{if(kit)kit.put("bollard-steel",x,y,z,{far:170,yaw:hash(x,z)*6.28,tilt:[wob(x,z,2)*.008,wob(x,z,3)*.008]});else add(L_boll,x,y,z,0);};

  /* ── 1. 가로등 ── */
  const CH=R.chains?R.chains():[],RUNS=R.runs?R.runs():[],CW=R.crossings?R.crossings():[];
  // 원래 배치 순서는 유지하고, 가까운 가로등과 횡단보도만 비교한다.
  const nearSites=sites=>{
    sites.sort((a,b)=>a[0]-b[0]);
    let reach=0;for(const p of sites)reach=Math.max(reach,p[2]);
    return (x,z,r)=>{
      const range=r+reach;
      let lo=0,hi=sites.length;
      while(lo<hi){const mid=(lo+hi)>>1;if(x-sites[mid][0]>=range)lo=mid+1;else hi=mid;}
      for(let i=lo;i<sites.length;i++){
        const p=sites[i],dx=p[0]-x;if(dx>=range)break;
        const limit=r+p[2],dz=p[1]-z;
        if(Math.abs(dx)<limit&&Math.abs(dz)<limit&&Math.hypot(dx,dz)<limit)return true;
      }
      return false;
    };
  };
  const nearCW=nearSites(CW.map(o=>[o.x,o.z,o.length/2]));
  // 답사로 적은 등: 부품은 campus-dressing.js 가 놓고 여기서는 밤 불빛만 맡는다. 그 둘레와 답사가 비운 자리에는 규칙 등을 세우지 않는다
  const SL=window.Survey?.lamps||[];for(const [x,z,h] of SL){const y=surf(x,z);API.lamps.push({x,y,z,ux:0,uz:1,ry:0,tall:false});add(L_glow,x,y+h,z,0,.4);}
  const nearLamp=nearSites(SL.map(l=>[l[0],l[1],0]));
  // 보도 칸이 실제 턱을 넘어선 자리. 부품의 기초 12cm 중 7cm를 지면에 묻는다.
  const lampKey=(x,z)=>Math.round(x*10)*1e5+Math.round(z*10),vergeLamps=new Set();
  for(const [x,z] of [
    [-1087.764,-942.784],[-121.505,1407.465],[-131.683,1435.252],
    [-166.634,1530.809],[-119.287,1634.259],[41.472,-773.631],
    [620.488,-299.62],[585.483,-486.565],[36.585,-761.015],[-110.366,-614.549]
  ])vergeLamps.add(lampKey(x,z));
  const lamp=(tall,x,z,ux,uz)=>{// ux,uz: 차도 쪽 단위 벡터(팔 방향)
    if(window.Survey?.cut("prop",x,z)||nearLamp(x,z,16)){cnt("lampSeen");return;}
    const y=R.fixtureH&&vergeLamps.has(lampKey(x,z))?R.fixtureH(x,z,kit?5:0):surf(x,z);
    const ry=ryOf(ux,uz);API.lamps.push({x,y,z,ux,uz,ry,tall});
    // 주요 도로는 밝은 회색, 학교 안 길은 짙은 회색, 자하연 둘레는 밤색(사진 기록)
    if(kit)kit.put(tall?"lamp-8m":"lamp-6m",x,y,z,{far:620,yaw:ry+wob(x,z,1)*.02,tilt:[wob(x,z,2)*.005,wob(x,z,3)*.005],c:Math.hypot(x-95,z-150)<85?0x5d4838:tall?0x8b9296:0x444b50});
    else add(tall?L_lampT:L_lampS,x,y,z,ry);
    const al=tall?1.72:1.05,hy=tall?7.71:5.78;add(L_glow,x+ux*al,y+hy,z+uz*al,ry);mark(x,z,0.6,1);cnt(tall?"lampTall":"lampShort");};
  // 정문 광장, 운동장, 랜드마크 광장은 그 모듈이 옛 InstancedMesh 의 행렬을 지워 비운다. 부품 상자 인스턴스에는 그 치우기가 닿지 않아 처음부터 놓지 않는다
  const PADS=(window.SportsPads?.pads||[]).filter(p=>p.P).map(p=>{const X=p.P.map(q=>q[0]),Z=p.P.map(q=>q[1]);return {P:p.P,b:[Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z)]};});
  const shut=(x,z)=>!!window.GatePlaza?.onPaving?.(x,z,.2)||PADS.some(p=>x>p.b[0]&&x<p.b[2]&&z>p.b[1]&&z<p.b[3]&&pip(x,z,p.P))||window.Landmarks?.plazaFloor?.(x,z)!=null;
  // The 917 garage apron has its own driving surface outside the road mask.
  const lampOK=(x,z)=>inside(x,z)&&!shut(x,z)&&window.Parking917?.surface(x,z)==null&&!R.animalStair?.contains(x,z,.60)&&!G.buildingAt(x,z,0.6)&&!R.isRoad(x,z)&&!R.isCrosswalk(x,z)&&!(flags(x,z)&16)&&!busy(x,z,1.2,1|2|4)&&!inWater(x,z)&&!nearCW(x,z,2.5);
  const covered=new Map();// 사슬 id → 인도가 있는 s 구간들
  for(const Rn of RUNS){const P=Rn.pts;if(!P||P.length<2)continue;const cid=Rn.c.id;(covered.get(cid)||covered.set(cid,[]).get(cid)).push([P[0].s,P[P.length-1].s]);
    const major=P.filter(q=>q.major).length>P.length/2,SP=major?30:26,ph=Rn.side>0?0:SP/2;
    let s=Math.ceil((P[0].s+3-ph)/SP)*SP+ph;
    for(;s<=P[P.length-1].s-3;s+=SP){yield;let done=false;
      for(const ds of [0,3,-3,6,-6]){// 막히면 실제 보도의 반대 가장자리나 인접한 구간에 놓는다
        const q=at2(P,s+ds);if(!q)continue;
        for(const edge of [.5,q.ws+.35]){
          const px=q.x+q.ux*(q.h+edge)*q.mit,pz=q.z+q.uz*(q.h+edge)*q.mit;
          if(lampOK(px,pz)&&(edge===.5||Math.abs(surf(px,pz)-R.vehH(q.x,q.z))<.8)){lamp(major,px,pz,-q.ux,-q.uz);done=true;break;}
        }
        if(done)break;
      }
      if(!done)cnt("lampSkip");}}
  function at2(P,s){if(s<P[0].s||s>P[P.length-1].s)return null;let k=0,hi=P.length-1;while(hi-k>1){const mid=(k+hi)>>1;if(P[mid].s<s)k=mid;else hi=mid;}const a=P[k],b=P[k+1],f=Math.max(0,Math.min(1,(s-a.s)/((b.s-a.s)||1)));
    const ux=a.ux+(b.ux-a.ux)*f,uz=a.uz+(b.uz-a.uz)*f,ul=Math.hypot(ux,uz)||1;return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,ux:ux/ul,uz:uz/ul,h:a.h+(b.h-a.h)*f,ws:a.ws+(b.ws-a.ws)*f,mit:a.mit+(b.mit-a.mit)*f};}
  // 체인 위 거리 s 의 점
  const atC=(c,s)=>{const S=c.S;s=Math.max(0,Math.min(c.len,s));let lo=0,hi=S.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(S[m].s<=s)lo=m;else hi=m;}const a=S[lo],b=S[hi],f=b.s>a.s?(s-a.s)/(b.s-a.s):0;
    const nx=a.nx+(b.nx-a.nx)*f,nz=a.nz+(b.nz-a.nz)*f,nl=Math.hypot(nx,nz)||1;return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,nx:nx/nl,nz:nz/nl,tx:a.tx,tz:a.tz,a:a.a};};
  const covAt=(c,s,pad)=>(covered.get(c.id)||[]).some(([a,b])=>s>a-pad&&s<b+pad);
  for(const c of CH){if(c.len<25)continue;const a0=c.S[Math.floor(c.S.length/2)].a;if(a0.park||!a0.camp&&!a0.major)continue;
    for(let s=10;s<c.len-8;s+=34){yield;if(covAt(c,s,8))continue;const p=atC(c,s);if(p.a.park)continue;let done=false;
      for(const side of [1,-1]){const d=p.a.h+0.75,x=p.x+p.nx*d*side,z=p.z+p.nz*d*side;if(lampOK(x,z)&&Math.abs(gnd(x,z)-R.vehH(p.x,p.z))<0.8){lamp(false,x,z,-p.nx*side,-p.nz*side);done=true;break;}}
      if(!done)cnt("lampSkip");}}

  vergeLamps.clear();
  // The lamp positions are final. Show them while the smaller props are still being placed.
  G.scene.add(root);API.root=root;
  for(const L of [L_lampT,L_lampS,L_glow]){yield;mountLayer(root,L,G.camera);}
  if(L_glow.mesh){L_glow.mesh.frustumCulled=false;A.lampGlowMesh=L_glow.mesh;}
  setInterval(()=>{try{compact();if(L_glow.mesh)L_glow.mesh.visible=glowMat.opacity>0.01;}catch(e){}},500);

  /* ── 2. 횡단보도: 볼라드, 횡단보도 표지 ── */
  // tests/crossing-feet.cjs --print 로 두 지도의 완성된 보도 윗면에서 측정.
  // 각 줄은 지면 위 높이(cm), 이어서 x, z 쌍(m). 차도 기둥과 보행 높이는 그대로 둔다.
  const rampKey=(x,z)=>Math.round(x*100)*1e6+Math.round(z*100),rampFeet=new Map();
  // 차도에 걸치는 표지는 두 지도에서 받침 전체를 확인한 쪽으로 옮긴다.
  // 새 x, z 뒤의 값은 땅 위 받침 높이(cm). 보도 19cm가 기본이고 풀밭은 0이다.
  const edgeSigns=new Map();
  for(const p of [
    ["cross",348.38,-408.88,348.78,-408.78,0],
    ["cross",-192.94,-301.97,-194.84,-303.17],
    ["cross",-183.22,416.09,-183.42,415.69],
    ["bump",491.84,78.57,492.44,78.57],
    ["bump",456.3,71.21,456.3,70.61],
    ["bump",240.06,-456.35,240.56,-455.75],
    ["bump",244.96,-457.65,245.26,-456.65],
    ["bump",87.92,889.58,87.62,890.88],
    // 낮아지는 보도의 두 표지는 제자리에서 보도 윗면 높이(cm)만 맞춘다.
    ["bump",-182.91,170.18,9],
    ["bump",-157.06,471.2,11],
    // 세 값만 있는 곳은 받침 전체가 포장 밖이라 원래 자리에서 땅에 맞춘다.
    ["cross",99.71,1270.3],
    ["cross",-994.04,-931.74],
    ["cross",-599.44,-871.85],
    ["cross",-544.6,-794.84],
    ["cross",-497.33,-844.35],
    ["cross",554.22,-20.89],
    ["cross",-154.15,-85.4],
    ["cross",-188.38,425.31],
    ["cross",-88.85,755.3],
    ["bump",-158.73,542.04],
    ["bump",-4.04,753.6]
  ])edgeSigns.set(rampKey(p[1],p[2]),p);
  for(const row of [
    [0,-1001.86,-931.93,100.3,1517.9,-154.49,-76.51,266.71,829.44,361.22,661.77],
    [8,311.34,-464.87,606.97,-519.47],
    [9,494.48,110.15,-195.56,-210.84,-200.15,-389,3.63,-672.18,-440.41,-712.91,628.04,-288.32,-117.35,-421.64,627.54,-728.92],
    [10,432.22,74.28,-205.49,-269.73,42.43,-426.18,33.77,-421.62,68.54,-433.99,-194.6,-205.22,91.08,-448.32,-75.35,1643.48,98.56,1270.84,-1003.46,-934.92,199.58,-463.42,212.51,-464.28,210.29,-450.12,159.7,-438.06,-57.51,-436.46,-48.49,-424.74,605.84,-537.38,588.3,-504.77,610.07,-390.37,596.81,-638.59,612.56,-637.22,673.81,-711.99,-156.92,474.97,-162.35,516.78,-80.24,872.77,-132.34,-584.01,-134.46,-596.99,-39.15,892.7,359.13,-213.83],
    [11,-111.16,748.22,-98.74,744.72,498.56,56.61,482.96,115.98,-147.73,595.23,-247.9,-503.68,-248.36,-509.56,-181.24,-207.16,-182.2,-212.78,87.12,-434.68,96.24,1278.36,-994.31,-932.98,-603.69,-882.09,-419.08,-724.56,-842.35,-963.14,627.33,-298.62,349.22,-409.83,-118.05,-407.56,652.11,-292.79,649.86,-302.85,599.57,-314.26,594.44,-384.1,675.16,-720.18,624.53,-175.34,619.09,-713.34,-171.08,473.23,-149.07,514.35,-67.36,874.43],
    [12,359.52,-403.88,-204.62,-264.6,-133.07,599.97,29.01,-444.22,64.56,-447.27,-222.13,-421.69,-224.24,-427.2,-176.75,-100.87,70.83,-451.61,-598.17,-877.25,-543.63,-800.31,-401.78,-739.64,-141.75,-606.09,-501.13,-840.29,-496.92,-835.88,535.88,-6.5,524,-15.82,-174.62,147.75,-172.98,142.29,-107.83,164.14,-51.58,-437.89,-54.42,-423.31,364.95,664.09,512.81,192.47,516,189.59,598.76,-318.48,625.2,-182.09,604.06,-718.49,622.06,-721.48,-94.49,197.98,-170.2,477.44,-184.41,416.53,-182.98,424,-42.61,757.96,-94.04,757.29,-91.83,765.31,114.33,-874.14,-32.85,892.73,612.24,-355.28],
    [13,357.18,-407.49,-207.76,287.83,-208.35,282.16,-97.66,748.88,22.21,-443.91,21.79,-430.38,33.91,-425.92,-261.88,-509.32,-175.75,-95.26,-162.45,-97.53,-163.45,-103.14,-197.25,-403,-195.88,-389.56,9.17,-681.02,-428.92,-721.84,-436.6,-710.91,-432.39,-714.69,539.4,-10.98,527.52,-20.3,551.01,-25.43,208.28,-463.48,-138.67,10.78,-113.88,-408.6,590.2,-538,588.39,-499.47,603.19,-504.44,614.46,-320.09,610.42,-385.08,679.39,-719.41,605.98,-510.58,619.4,-717.63,-173.59,391.35,-174.73,385.77,-47.08,758.47,102.75,-877.66,156.33,1120.22,154.3,1125.77,597.68,-337.77],
    [14,588.88,-72.38,585.27,-67.72,-110.06,752.48,-192.17,-271.9,500.1,52.17,492.24,106.02,-134.45,592.8,28.49,-430.68,60.26,-447.01,-261.44,-503.64,-236.16,-420.6,-201.52,-402.44,91.42,-434.83,-71.17,1644.51,-425.63,-718.77,-436.29,-716.73,-574.93,-854.63,-566.07,-858.17,-142.05,-618.51,623.77,-287.8,-160.19,146.64,-104.76,161.13,-156.58,12.83,-157.53,7.21,589.91,-532.9,605.46,-532.3,654.39,-303.67,614.62,-315.8,594.07,-389.39,626.39,-720.69,-157.8,470.76,-163.11,512.55,-186.87,393.83,-188.01,388.25,-146.58,609.65,-68.39,870.26,115.62,-878.24],
    [15,577.01,-81.72,484.06,52.33,-146.35,602.4,42.29,-421.88,64.24,-433.73,-238.2,-425.92,86.78,-448.17,69.8,-447.43,-411.6,-736.95,-547.51,-879.08,-842.13,-985.74,-999.56,-970.19,-144.62,2.57,-121.52,-420.6,603.31,-499.34,656.34,-293.55,597.11,-643.28,612.91,-641.91,678.04,-711.22,617.32,-644.9,611.02,-518.02,619.03,-164.74,617.91,-159.15,604.29,-168.05,603.17,-162.46,603.65,-714.21,623.21,-729.71,-182.54,174.88,-180.92,169.21,-169.62,178.8,-168.03,173.22,-79.21,876.94,612,-359.18,597.95,-333.88],
    [16,-194.24,287.34,-194.84,281.57,573.52,-77.22,-191.27,-266.68,622.96,-298.08,214.52,-450.92,100.38,928.33,-87.67,763.88],
    [17,361.04,-218.13]
  ])for(let i=1;i<row.length;i+=2)rampFeet.set(rampKey(row[i],row[i+1]),row[0]);
  // 굽은 모서리에서는 1m 보도 칸이 차도까지 넘어간다. 원래 x,z에서 인도 안쪽 x,z와 받침 높이(cm)로.
  // 정문 동쪽 모서리 한 자리는 둥근 턱과 횡단보도 사이에 기둥을 세울 폭이 없다.
  const cornerPosts=new Map();
  for(const p of [
    [-161.05,164.79,-161.05,165.19,0],
    [-193.51,-300.84,-195.21,-302.04,19],
    [-138.45,-397.63,-137.25,-396.23,0],
    [226.89,907.33,226.59,907.73,14],
    [227.11,899.87,227.26,899.82,0],
    [79.57,-447.39],
    [80.6,-451.57,81.7,-451.37,16],
    [-852.87,-952.68,-854.27,-952.58,15],
    [-845.29,-953.21,-844.59,-953.31,15],
    [-1003.04,-961.41,-1003.34,-960.61,19],
    [352.54,-412.56,353.04,-411.96,16],
    [193.05,-461.98,192.65,-462.08,10],
    [369.1,658.78,369.1,658.4,10],
    [610.03,-509.13,610.03,-508.63,17],
    [-93.52,-428.01,-92.92,-428.21,14],
    // 경사로가 끝난 뒤에도 보도 칸이 남는 곳은 밑판을 턱 바깥 땅에 내린다.
    [-191.16,-292.84,-191.16,-292.89,0],
    [-125.64,613.84,-125.64,613.89,0],
    [223.45,904.75,223.4,904.7,0],
    [100.37,1277.18,100.47,1277.18,0],
    [-909.5,-984.39,-909.55,-984.44,0],
    [-844.93,-948.92,-844.93,-948.82,0],
    [-604.83,-877.95,-604.83,-877.85,0],
    [-599.31,-873.11,-599.31,-873.01,0],
    [-544.53,-796.1,-544.53,-796,0],
    [-498.08,-843.32,-498.03,-843.42,0],
    [-493.87,-838.91,-493.82,-838.96,0],
    [553.36,-21.83,553.36,-21.73,0],
    [166.3,-438.84,166.3,-438.79,0],
    [-155.41,-85.27,-155.31,-85.27,0],
    [-138.05,20.58,-137.95,20.73,0],
    [-95.44,-431.86,-95.44,-431.96,0],
    [628.8,-175.91,628.9,-175.91,0],
    [629.47,-182.66,629.57,-182.66,0],
    [-96.73,201.65,-96.73,201.75,0],
    [-149.72,493.26,-149.67,493.16,0],
    [-166.66,407.51,-166.56,407.51,0],
    [-188.62,417.4,-188.72,417.4,0],
    [-187.19,424.87,-187.29,424.87,0],
    [-89.97,755.89,-89.87,755.89,0],
    // 보행 신호등 지지대와 겹친 기둥은 받침이 놓일 만큼 옆으로 비킨다.
    [-405.13,-742.8,-404.88,-743,13],
    [-408.47,-734,-408.67,-733.75,12],
    [-422.22,-727.49,-422.02,-727.74,13],
    [-571.84,-851.65,-572.09,-851.55,9],
    [-569.16,-861.15,-568.91,-861.3,12],
    [-550.66,-882,-550.41,-882.2,9],
    [-553.54,-872.8,-553.79,-872.6,13],
    [-840.68,-954.58,-840.53,-954.28,15],
    [-846.41,-985.34,-846.56,-985.54,10],
    [-843.59,-976.86,-843.44,-976.66,14],
    [-1003.86,-970.1,-1003.76,-970.35,12],
    [-146.21,-617.43,-146.21,-617.68,12],
    [-137.59,-607.17,-137.54,-606.92,12],
    [-128.62,-586.36,-128.37,-586.26,16],
    [-138.09,-594.69,-138.19,-594.99,16]
  ])cornerPosts.set(rampKey(p[0],p[1]),p);
  for(const o of CW){
    yield;
    if(o.site==="301")continue; // Street-view posts are set out separately below.
    const tl=Math.hypot(o.dir[0],o.dir[1])||1,tx=o.dir[0]/tl,tz=o.dir[1]/tl,nx=-tz,nz=tx;
    for(const side of [1,-1]){
      // At an oblique zebra the two kerb landings lie at different stations along the road.
      const [bankX,bankZ]=o.banks[side>0?1:0];
      const ex=bankX+nx*side*.55,ez=bankZ+nz*side*.55;
      // 1m 보도 칸이 비스듬한 횡단보도의 끝과 겹치면 연석을 따라 조금 비켜 세운다.
      for(const k of [1,-1]){
        for(let i=0;i<=4;i++){
          const d=k*(o.width/2+.35+i*.1),bx=ex+tx*d,bz=ez+tz*d;
          if(!R.isSidewalk(bx,bz)||R.isRoad(bx,bz)||shut(bx,bz)||busy(bx,bz,.3,1|4)||G.buildingAt(bx,bz,.2))break;
          if(R.isCrosswalk(bx,bz))continue;
          const key=rampKey(bx,bz),move=cornerPosts.get(key);
          let x=bx,z=bz,cm=rampFeet.get(key);
          if(move){
            if(move.length===2)break;
            x=move[2];z=move[3];cm=move[4];
            if(R.isRoad(x,z)||R.isCrosswalk(x,z)||shut(x,z)||busy(x,z,.3,1|4)||G.buildingAt(x,z,.2))break;
          }
          const y=cm!==undefined&&R.fixtureH?R.fixtureH(x,z,cm):surf(x,z);
          bollard(x,y,z);mark(x,z,.35,1);cnt("bollard");break;
        }
      }
      // 표지: 이 쪽 차로(진행 방향 오른쪽 = +n 쪽은 +t 방향으로 달림)로 다가오는 차가 보도록, 횡단보도 앞쪽 연석
      const dirT=side;const sx=ex+nx*side*0.2-tx*dirT*(o.width/2+1.6),sz=ez+nz*side*0.2-tz*dirT*(o.width/2+1.6);
      if(!R.isRoad(sx,sz)&&!R.isCrosswalk(sx,sz)&&!shut(sx,sz)&&!G.buildingAt(sx,sz,0.3)&&!busy(sx,sz,0.6,1|4))sign("cross",sx,sz,-tx*dirT,-tz*dirT,2.45);}}

  rampFeet.clear();cornerPosts.clear();
  for(const [x,z] of R.libraryArrivalBollards||[]){
    bollard(x,R.vehH(x,z),z);
    mark(x,z,.20,1);cnt("bollard");
  }
  // The east parking strip and the west edge of the zebra are both protected
  // by red flexible posts in the August 2026 drive-through (panoramas 3441/3443).
  const posts=layer("delineator",prepared.shapes.delineator,MAT,{far:FAR_S});
  const post=(x,z)=>{const y=R.vehH(x,z);if(kit)kit.put("delineator",x,y,z,{far:210,yaw:hash(x,z)*6.28,c:0xd8431f,tilt:[wob(x,z,2)*.03,wob(x,z,3)*.03]});else add(posts,x,y,z,0);};
  for(const [x,z] of [[129.1,-438.3],[133.1,-438.5],[137.1,-438.7],[141.1,-439.3],[145.1,-440.0]]){
    post(x,z);mark(x,z,.14,1);
  }
  const engineeringCrossing=CW.find(o=>o.site==="301");
  if(engineeringCrossing){
    const {banks,dir,x,z}=engineeringCrossing;
    for(const [bx,bz] of banks){
      const east=bx>x,bankDistance=Math.hypot(bx-x,bz-z);
      for(let i=0;i<8;i++){
        const along=(i-3.5)*1.35+(east ? .3 : 0);
        const t=east ? .5+Math.max(0,along-2.6)*.5/bankDistance : .85;
        const px=x+t*(bx-x)+dir[0]*along,pz=z+t*(bz-z)+dir[1]*along;
        post(px,pz);
        mark(px,pz,.15,1);
      }
    }
    // The planted strip separates the brick sidewalk and the 301 hillside stairs.
    // Leave the approach to the entrance open at the south end.
    const crown=window.WoodlandTrees?.bushGeometry?WoodlandTrees.bushGeometry().clone():new T.IcosahedronGeometry(1,1);
    const hedge=layer("301-hedge",merge([part(crown,"#47703d",0,.69,0,0,.12,0,1.32,.88,1.7),
      part(crown,"#557d40",.45,.7,.55,0,.6,0,.95,.64,1.36)]),LMAT,{far:FAR_S});
    crown.dispose();
    for(let i=0;i<19;i++){
      const z=1327+i*2.42,x=97.55+.025*(z-1330)+.16*Math.sin(i*2);
      add(hedge,x,gnd(x,z),z,.13*Math.sin(i),.94+.08*Math.cos(i),null,.93+.09*Math.sin(i*1.6));
    }
  }

  /* ── 3. 과속방지턱 표지, 제한속도 표지 ── */
  const roadSign=(k,c0x,c0z,tx,tz,h,dirT,back)=>{// 진행 방향 dirT(+1/-1) 차로의 오른쪽 길가, 대상에서 back m 앞
    const nx=-tz,nz=tx;for(const extra of [0.7,1.4,2.2]){const x=c0x-tx*dirT*back+nx*dirT*(h+extra),z=c0z-tz*dirT*back+nz*dirT*(h+extra);
      if(inside(x,z)&&!R.isRoad(x,z)&&!R.isCrosswalk(x,z)&&!G.buildingAt(x,z,0.3)&&!busy(x,z,0.6,1|2|4)&&!inWater(x,z)){if(sign(k,x,z,-tx*dirT,-tz*dirT,2.3)!==false)return true;}}return false;};
  // 기록된 방지턱과 고원식 횡단보도(Roads.trafficCalming). 일방통행은 차가 오는 쪽만
  for(const b of (R.trafficCalming?R.trafficCalming():[])){yield;const a=R.roadAt(b.x,b.z);if(!a||!inside(b.x,b.z))continue;const l=Math.hypot(a.tx,a.tz)||1;
    for(const d of [1,-1])if(!a.oneway||Math.sign(a.oneway)===d)for(const back of [25,20,30])if(roadSign("bump",b.x,b.z,a.tx/l,a.tz/l,a.half,d,back))break;}
  for(const c of CH){const a0=c.S[Math.floor(c.S.length/2)].a;if(!a0.major||!a0.camp||c.len<120)continue;
    for(let s=60,i=0;s<c.len-40;s+=350,i++){yield;const p=atC(c,s);if(nearCW(p.x,p.z,10))continue;roadSign("limit",p.x,p.z,p.tx,p.tz,p.a.h,i%2?-1:1,0);}}

  edgeSigns.clear();
  /* ── 4. 가드레일: 인도 없는 길, 길가 밖 땅이 꺼지는 곳 ── */
  for(const c of CH){if(c.len<20)continue;const a0=c.S[Math.floor(c.S.length/2)].a;if(a0.park)continue;
    for(const side of [1,-1]){let run=0;for(let s=8;s<c.len-8;s+=4){yield;if(covAt(c,s,4)){run=0;continue;}const p=atC(c,s+2),h=p.a.h;
      const ex=p.x+p.nx*side*(h+0.35),ez=p.z+p.nz*side*(h+0.35),road=R.vehH(p.x+p.nx*side*(h-0.3),p.z+p.nz*side*(h-0.3));
      const drop=road-gnd(p.x+p.nx*side*(h+3),p.z+p.nz*side*(h+3));
      if(drop<1.1||R.animalStair?.contains(ex,ez,2.1)||nearCW(ex,ez,3)||G.buildingAt(ex,ez,0.5)||R.isRoad(p.x+p.nx*side*(h+0.9),p.z+p.nz*side*(h+0.9))){run=0;continue;}
      add(L_rail,ex,road,ez,Math.atan2(-p.tz,p.tx));API.rails.push([ex,ez]);mark(ex,ez,1.0,1);cnt("rail");run++;}}}

  /* ── 5. 정류장: 쉼터 옆 쓰레기통, 정류장 표지 ── */
  for(const sh of A.shelters||[]){yield;const ry=sh.rotation.y,fx=Math.sin(ry),fz=Math.cos(ry),tx=Math.cos(ry),tz=-Math.sin(ry),x0=sh.position.x,z0=sh.position.z;mark(x0,z0,2.2,1);
    {const x=x0-tx*2.5,z=z0-tz*2.5;if(ok(x,z,0.35,{path:true,slope:true,free:true})){add(L_bin,x,surf(x,z),z,ry);mark(x,z,0.4,1);cnt("stopBin");}}
    {const x=x0+tx*3.0+fx*0.6,z=z0+tz*3.0+fz*0.6;if(!R.isRoad(x,z)&&!G.buildingAt(x,z,0.2)&&!busy(x,z,0.4,1))sign("bus",x,z,tx,tz,2.6);}}

  /* ── 6. 건물 출입구 ── */
  const kind=b=>b.k||"";const SU=G.SU;const isSU=b=>b===SU||/학생회관/.test(b.name||"");
  const LECT=new Set(G.LECTS||[]),LIB=new Set(G.LIBS||[]),DORM=new Set(G.DORMS||[]);
  const area=b=>{let s=0;for(let i=0,j=b.p.length-1;i<b.p.length;j=i++)s+=(b.p[j][0]+b.p[i][0])*(b.p[j][1]-b.p[i][1]);return Math.abs(s/2);};
  const bigLect=new Set([...LECT].sort((a,b)=>area(b)-area(a)).slice(0,18));
  const bikeCols=[0x2b2b2b,0xe8e8e8,0x2f5fa8,0xc0392b,0x7f8c8d,0x1e824c,0xf0c419,0x34495e];
  const at=(d,f,s)=>[d.x+d.nx*f+d.tx*s,d.z+d.nz*f+d.tz*s];
  const tryAt=(d,f,list,r,o,fn)=>{for(const s of list){const [x,z]=at(d,f,s);if(ok(x,z,r,o)){fn(x,z,s);return true;}}return false;};
  // Flatter sites for the full row on both terrain grids, in metres from the door.
  const binPads={"20":[2.6,-3.4],"72":[1,-3.4],"203":[3.4,10.6],"125-1":[3.4,-5.8]};
  for(const d of doors){yield;const b=d.b,busyB=isSU(b)||LIB.has(b)||DORM.has(b)||bigLect.has(b),face=ryOf(d.nx,d.nz),along=ryOf(d.tx,d.tz);
    // 쓰레기통 + 분리수거함: 출입구 옆 벽 가까이
    // The 7.2 m landing at 57 loads later. The east side is inside its
    // return wing, so leave room for the full 1.5 m row on the west.
    const pad=binPads[b.dong];
    const putBins=(x,z)=>{add(L_bins,x,surf(x,z),z,face);mark(x,z,0.8,1);cnt("bins");};
    // At 64 the ordinary row is behind the exterior stairs. The row
    // at 14 crosses a steep bank. Use the clear edge at each site.
    if(b.dong==="64")tryAt(d,13.4,[4.2,7],.75,{door:false},putBins);
    else if(b.dong==="14")tryAt(d,1.8,[-5.8,-8.2],.75,{door:false},putBins);
    else if(!pad||!tryAt(d,pad[0],[pad[1]],.75,{door:false},putBins))
      tryAt(d,1,b.dong==="57"?[4.6,5.8]:[3.4,-3.4,4.6,-4.6],.75,{door:false},putBins);
    // 금연 표지(건물 출입구 앞 10m 금연 구역): 절반의 건물
    if(hash(b.c[0],b.c[1])<0.55)tryAt(d,3.4,[-3.0,3.0,-4.2,4.2],0.4,{},(x,z)=>{sign("nosmoke",x,z,d.nx,d.nz,1.55);});
    // 자판기 둘: 붐비는 건물 벽에 등을 대고
    if(busyB){const s0=[5.5,-5.5,7.5,-7.5];for(const s of s0){const [x1,z1]=at(d,0.55,s),[x2,z2]=at(d,0.55,s+(s>0?1.05:-1.05));
        if(ok(x1,z1,0.55,{door:true})&&ok(x2,z2,0.55,{door:true})&&G.buildingAt(x1-d.nx*1.3,z1-d.nz*1.3,0.2)){const cs=[0xd33a2c,0x2c63b8,0xf2f2f2];
          add(L_vend,x1,surf(x1,z1),z1,face,1,cs[Math.floor(hash(x1,z1)*3)]);add(L_vend,x2,surf(x2,z2),z2,face,1,cs[Math.floor(hash(x2,z2)*3)]);mark(x1,z1,0.6,1);mark(x2,z2,0.6,1);cnt("vend");cnt("vend");break;}}}
    // 자전거 거치대: 강의동, 도서관, 학생회관, 기숙사 옆(출입구에서 6~10m 옆, 벽에서 3m)
    if(LECT.has(b)||LIB.has(b)||DORM.has(b)||isSU(b)||kind(b)==="lab"){const n=isSU(b)||LIB.has(b)?2:1;let placed=0;
      for(const s of [7.5,-7.5,10.5,-10.5,13.5,-13.5]){if(placed>=n)break;const [x,z]=at(d,3.0,s);let fine=ok(x,z,1.2,{});
        if(fine)for(const o of [-1.6,1.6]){const [qx,qz]=[x+d.tx*o,z+d.tz*o];if(!ok(qx,qz,0.8,{})){fine=false;break;}}
        if(!fine)continue;add(L_rack,x,surf(x,z),z,Math.atan2(-d.tz,d.tx));mark(x,z,1.9,1);placed++;cnt("rack");
        const nb=LOW?2:3+Math.floor(hash(x,z)*3),st0=Math.floor(hash(x*3,z)*6);for(let i=0;i<nb;i++){const o=-1.35+((st0+[0,3,1,4,2,5][i])%6)*0.54;
          const bx=x+d.tx*o,bz=z+d.tz*o,flip=hash(bx,bz)<0.5?1:-1;add(L_bike,bx+d.nx*0.1,surf(bx,bz),bz+d.nz*0.1,ryOf(d.nx*flip,d.nz*flip)+(hash(bz,bx)-0.5)*0.12,1,bikeCols[Math.floor(hash(bx+1,bz)*bikeCols.length)]);cnt("bike");}}}
    // 게시판: 학생회관과 단과대 강의동 앞, 보행로를 보게
    if(isSU(b)||bigLect.has(b))tryAt(d,4.5,[-6,6,-9,9],1.3,{},(x,z)=>{add(L_board,x,surf(x,z),z,face);mark(x,z,1.4,1);cnt("board");});
    // 배달 오토바이 자리: 기숙사 앞 길가 쪽, 2~4대 나란히
    if(DORM.has(b)){const nm=2+Math.floor(hash(b.c[0],b.c[1])*3);tryAt(d,7.0,[8,-8,11,-11],1.8,{},(x,z)=>{for(let i=0;i<nm;i++){const o=(i-(nm-1)/2)*0.95,mx=x+d.tx*o,mz=z+d.tz*o;
        add(L_moto,mx,surf(mx,mz),mz,face+Math.PI+(hash(mx,mz)-0.5)*0.1,1,[0xc0392b,0xe8e8e8,0x2c3e50,0xf39c12][i%4]);cnt("moto");}mark(x,z,2.2,1);});}}
  // 카페 입간판: OSM 카페 노드에서 가장 가까운 건물 밖 1.5m
  for(const p of D.poi){if(p.t!=="cafe")continue;yield;const [px,pz]=p.c;if(!inside(px,pz))continue;const b=G.buildingAt(px,pz,2);let x=px,z=pz,fx=0,fz=1;
    if(b){const dx=px-b.c[0],dz=pz-b.c[1],l=Math.hypot(dx,dz)||1;fx=dx/l;fz=dz/l;for(let k=0;k<30&&G.buildingAt(x,z,0.3);k++){x+=fx;z+=fz;}x+=fx*1.5;z+=fz*1.5;}
    for(const [ox,oz] of [[0,0],[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]])if(ok(x+ox,z+oz,0.45,{path:true,door:true})){add(L_af,x+ox,surf(x+ox,z+oz),z+oz,ryOf(fx,fz)+0.3);mark(x+ox,z+oz,0.5,1);cnt("aframe");break;}}

  /* ── 7. 주차장의 차 ── */
  const lots=[];for(const ar of D.a){if(ar.t!=="parking"||!ar.p||ar.p.length<3)continue;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of ar.p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}
    if(x1<X0||x0>X1||z1<Z0||z0>Z1||(x1-x0)*(z1-z0)>40000)continue;const P=ar.p.slice();if(P.length>3&&Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1])<0.1)P.pop();
    const ar2=P.reduce((s2,p,i)=>{const q=P[(i+1)%P.length];return s2+p[0]*q[1]-q[0]*p[1];},0),ccw=ar2>0?1:-1;
    for(let i=0;i<P.length;i++){const Aq=P[i],Bq=P[(i+1)%P.length];const L=Math.hypot(Bq[0]-Aq[0],Bq[1]-Aq[1]);if(L<10)continue;const tx=(Bq[0]-Aq[0])/L,tz=(Bq[1]-Aq[1])/L;let nx=-tz*ccw,nz=tx*ccw;
      if(!pip(Aq[0]+tx*L/2+nx*2,Aq[1]+tz*L/2+nz*2,P)){nx=-nx;nz=-nz;}
      const ends=R.cornerPaint?.[P[0]]?.[i];
      for(let s=1.2;s+2.5<=L-1.2+1e-6;s+=2.5){yield;// 칸 = 주차선 s 와 s+2.5 사이(roads.js 와 같은 선)
        const cx=Aq[0]+tx*(s+1.25)+nx*2.75,cz=Aq[1]+tz*(s+1.25)+nz*2.75;const ex=Aq[0]+tx*(s+1.25)+nx*5.3,ez=Aq[1]+tz*(s+1.25)+nz*5.3;
        if(!pip(cx,cz,P)||!pip(ex,ez,P)||inSkip(cx,cz)||G.buildingAt(cx,cz,1.2))continue;
        const ra=R.roadAt&&R.roadAt(cx,cz);if(ra&&(ra.major||ra.half>2.9))continue;// 주차통로(폭 5m)가 아닌 차도 위 칸
        if(busy(cx,cz,1.3,1|2))continue;lots.push({x:cx,z:cz,ry:ryOf(nx,nz)+(hash(cx,cz)<0.5?0:Math.PI)});
        // Keep reservations and car ordering intact at unmarked corners.
        const stall={x:cx,z:cz,nx,nz,lot:ar},j=Math.floor(s/2.5);
        if(ends&&(ends[j]!=null||ends[j+1]!=null)){
          stall.corner=true;
          if(ends[j]===0&&ends[j+1]===0)stall.unlined=true;
        }
        API.stalls.push(stall);}}}
  const cars=yield* parkedCars(lots,LOW,mark);
  ST.stalls=lots.length;ST.cars=cars.length;

  for(const L of LAYERS)if(!L.mesh){yield;mountLayer(root,L,G.camera);}
  ST.low=LOW;ST.draw=LAYERS.filter(L=>L.mesh).length;
  // The painted stalls sit on asphalt. Fit a 1.5 by 2.7 m wheel footprint
  // once, before either the simple body or the detailed car is instantiated.
  for(const p of cars){
    yield;
    const {x,z,ry}=p,h=R.vehH,y=surf(x,z);
    p.y=y+.02;
    if(!h)continue;
    const s=Math.sin(ry),c=Math.cos(ry),fx=1.35*s,fz=1.35*c,ux=.75*c,uz=-.75*s;
    const br=h(x-fx+ux,z-fz+uz),bl=h(x-fx-ux,z-fz-uz);
    const fr=h(x+fx+ux,z+fz+uz),fl=h(x+fx-ux,z+fz-uz);
    const level=(fr+fl+br+bl)/4,d=(fr+fl-br-bl)/5.4,t=(fr-fl+br-bl)/3;
    // Do not span separate decks or tip the body across a discontinuity.
    if(!(Math.abs(level-y)<.3&&d*d+t*t<.16&&Math.abs(fr-fl-br+bl)<.6))continue;
    p.y=level+.02;
    p.rx=-Math.atan(d);
    p.rz=Math.atan(t*Math.cos(p.rx)); // local roll follows pitch in YXZ
  }
  yield* CampusCars.placeSteps(root,cars,!LOW,FAR_C);
  ST.gridBytes=OCC.bytes;
}

/* 기다리기: 본체, 에셋(정류장 쉼터, 불빛 재질), 도로, 랜드마크와 구역 소품(먼저 놓인 것을 피하려고, 최대 25초) */
let waited=0;
(function wait(){const G=window.__g,R=window.Roads,A=window.ASSETS;waited++;
  if(!preparation&&G?.D&&window.CampusWalkways&&window.BuildQueue?.slices&&!BuildQueue.off){
    preparation=prepare(G.D);
    BuildQueue.slices("STREET.templates",preparation.step);
  }
  if(!G||!G.scene||!G.D||!G.NODES||!A||!A.ready||!R||(!R.ready&&!R.off)){if(waited<1200)return setTimeout(wait,250);return;}
  if(R.off||R.error||!R.chains){API.error="roads";return;}
  const others=(!window.Landmarks||Landmarks.ready||Landmarks.off)&&(!window.ZoneAssets||ZoneAssets.ready||ZoneAssets.off);
  if((!others||KIT===undefined)&&waited<100)return setTimeout(wait,250);
  const go=()=>{
    const prepared=preparation||prepare(G.D),steps=build(G,prepared);
    let placementMs=0;
    const step=deadline=>{try{
      if(!prepared.done&&(!prepared.step(deadline)||performance.now()>=deadline))return false;
      const start=performance.now(),done=advance(steps,deadline);
      placementMs+=performance.now()-start;
      if(done){
        preparation=null;API.stats.ms=Math.round(prepared.ms+placementMs);API.ready=true;
        console.log("[STREET] ready",JSON.stringify(API.stats));
      }
      return done;
    }catch(e){console.warn("[STREET]",e);API.error=String(e);return true;}};
    if(window.BuildQueue?.slices)BuildQueue.slices("STREET.placement",step);
    else step(Infinity);
  };
  if(window.BuildQueue?.wrap)BuildQueue.wrap("STREET",go)();else go();})();
})();
