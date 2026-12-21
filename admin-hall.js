/* 행정관 (admin-hall.js) — 60동 본부 전용 절차 모델, 2026-11-29
   campus.json 의 "행정관"(d 60, OSM 외곽선 약 86x22m 긴 직사각형, 5층 20.2m)을 실제 모습에 가깝게 다시 짓는다.
   근거(공개 자료, 거리뷰와 3D 지도 화면은 보지 않음):
     - 정림건축 프로젝트 페이지 'Administration Building, Seoul National University'(junglim.com/en/administration-building-snu/):
       1973년 설계, 1975년 준공, 지하 1층 지상 5층, 연면적 10,047㎡, 건축면적 1,793.4㎡, 철근콘크리트, 복도 양쪽 기둥 줄,
       1, 2층은 검은 돌 기둥과 브론즈 알루미늄 커튼월, 2층까지 트인 로비, 가로 보와 세로 루버가 외벽을 가로지르며 그늘을 만들어 무거운 덩어리를 가볍게 함,
       가운데 낮은 필로티가 중앙도서관 쪽 축으로 안팎을 잇는다. 2020 한국건축가협회상 특별상.
     - 위키미디어 공용 'The 61st Seoul National University student council "Neil" ... (1).jpg'(CC BY 4.0, buildings.js 표에 이미 기록):
       흰 콘크리트 격자 차양(층 슬래브 + 세로 핀), 1층 들인 유리벽과 검은 화강석 사각 기둥, 앞 계단.
     - landmarks.js 총장잔디(1975년부터) 위치: 행정관 정면(남서쪽)이 잔디를 본다.
     - 서울대 2025 행정관 60동 공모 1층 도면과 2026 개관 배치도, 개관식 현관 사진.
       https://health.snu.ac.kr/일반공지/?mod=document&uid=5891
       https://www.snu.ac.kr/about/president/news?bbsidx=177272&md=v
   도면의 기둥 간격을 외곽선과 맞춰 7.2m로 추정. 주출입구 1과 2, 도서관 방면 필로티는 별개의 입구다.
   앞마당과 필로티에 그리는 화강석의 표면을 걸을 수 있다. 건물의 원래 외곽선과 카드, 도감은 유지한다.
   그리기 호출: 가까이 5(콘크리트, 위층 유리, 브론즈 커튼월, 검은 화강석, 국기), 멀리(시야 거리 700m, 휴대폰 450m 밖) 3(콘크리트, 유리, 브론즈). 텍스처는 모두 캔버스.
   ?admin=0 이면 아무것도 안 한다(buildings.js 가 예전처럼 LANDMARK 60 으로 짓는다). API: window.AdminHall = { ready, off, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const DONG="60";
const API=window.AdminHall={ready:false,off:QS.get("admin")==="0"||QS.get("bld")==="0",stats:{}};
if(API.off)return;
const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=60;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

const {acc:Acc,tri,quad}=BuildingGeometry;
const toGeo=FacadeOpening.geometry;

function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h;return [c,c.getContext("2d")];}
function canvasTex(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;return t;}

/* ───────── 배치: 외곽선 꼭짓점(campus.json, 6점 중 정면 쪽 두 점은 일직선 위라 직사각형 네 모서리만) ─────────
   A 정면 북서 끝, D 정면 남동 끝, B 뒤 북서 끝. u: A → D (약 86m), w: A → B (약 22m, 정면에서 안쪽) */
const PA=[-14.4,243.8],PD=[47.6,184.4],PB=[0.7,259.5];
const FH=3.8,NF=5,LOWF=2;              // 층고, 층수, 아래 커튼월 층수
const RECESS=3.4,COLW=1.0,FIN=1.5,BEAMD=0.85,EAVE=1.6,EAVEH=1.4;
const GT_W=18,GT_H=FH*3;               // 위층 유리 텍스처 한 장 = 12칸(1.5m) x 3층
const BT_W=6,BT_H=FH*LOWF;             // 브론즈 커튼월 한 장 = 4칸 x 2층

/* ───────── 텍스처 ───────── */
function concreteTex(W){const [c,g]=cv(W,W);g.fillStyle="#e4e1da";g.fillRect(0,0,W,W);sd=61;
  for(let i=0;i<W*W/30;i++){const v=190+rnd()*60|0;g.fillStyle=`rgba(${v},${v-3},${v-8},0.2)`;g.fillRect(rnd()*W,rnd()*W,1+rnd()*2,1+rnd()*2);}
  for(let i=0;i<18;i++){const x=rnd()*W,w=2+rnd()*8;const gr=g.createLinearGradient(0,0,0,W);gr.addColorStop(0,"rgba(90,88,80,0.12)");gr.addColorStop(1,"rgba(90,88,80,0)");g.fillStyle=gr;g.fillRect(x,0,w,W*(0.3+rnd()*0.5));}
  g.strokeStyle="rgba(120,116,108,0.25)";for(let k=1;k<4;k++){g.beginPath();g.moveTo(0,k*W/4);g.lineTo(W,k*W/4);g.stroke();}
  return canvasTex(c);}
// 위층 유리: 짙은 유리에 하늘 기운, 1.5m 칸 창틀, 층마다 스팬드럴(보 뒤 어두운 띠). 발광 맵은 칸, 층마다 켜짐 무작위
function glassTex(W,H,emis){const [c,g]=cv(W,H);const px=W/GT_W,py=H/GT_H;sd=emis?67:62;
  if(emis){g.fillStyle="#000";g.fillRect(0,0,W,H);for(let f=0;f<3;f++)for(let i=0;i<12;i++){if(rnd()<0.42){const k=0.7+rnd()*0.3;g.fillStyle=`rgba(255,${215*k|0},${150*k|0},1)`;g.fillRect(i*FIN*px+1,(f*FH+0.35)*py,FIN*px-2,(FH-1.3)*py);}}return canvasTex(c);}
  for(let f=0;f<3;f++){const y0=f*FH*py;const gr=g.createLinearGradient(0,y0,0,y0+FH*py);gr.addColorStop(0,"#3f4c56");gr.addColorStop(0.3,"#71879a");gr.addColorStop(1,"#36434e");g.fillStyle=gr;g.fillRect(0,y0,W,FH*py);
    g.fillStyle="#3b3f42";g.fillRect(0,y0+(FH-0.9)*py,W,0.9*py);g.fillStyle="#6b6d6c";g.fillRect(0,y0+(FH-0.9)*py,W,1);}// 바닥선 스팬드럴(보 뒤)
  g.fillStyle="#2a2d30";for(let i=0;i<=12;i++)g.fillRect(i*FIN*px-1,0,2,H);
  for(let i=0;i<12;i++)for(let f=0;f<3;f++)if(rnd()<0.3){g.fillStyle=`rgba(230,225,210,${0.25+rnd()*0.3})`;g.fillRect(i*FIN*px+2,(f*FH+0.1)*py,FIN*px-4,(0.4+rnd()*1.2)*py);}// 블라인드
  return canvasTex(c);}
// 아래층 브론즈 알루미늄 커튼월: 1.5m 멀리언, 2층 바닥선 가로재, 짙은 유리
function bronzeTex(W,H,emis){const [c,g]=cv(W,H);const px=W/BT_W,py=H/BT_H;
  if(emis){g.fillStyle="#ffdfae";g.fillRect(0,0,W,H);g.fillStyle="#000";for(let i=0;i<=4;i++)g.fillRect(i*FIN*px-2,0,4,H);g.fillRect(0,H-(FH+0.05)*py,W,0.5*py);g.fillRect(0,0,W,0.3*py);return canvasTex(c);}
  const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,"#4f5860");gr.addColorStop(0.5,"#71808a");gr.addColorStop(1,"#434b52");g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.fillStyle="rgba(255,255,255,0.1)";g.beginPath();g.moveTo(W*0.2,0);g.lineTo(W*0.45,0);g.lineTo(W*0.25,H);g.lineTo(0,H);g.closePath();g.fill();
  g.fillStyle="#6a4e33";for(let i=0;i<=4;i++)g.fillRect(i*FIN*px-3,0,6,H);g.fillRect(0,H-(FH+0.05)*py,W,0.45*py);g.fillRect(0,0,W,0.25*py);g.fillRect(0,H-0.12*py,W,0.12*py);
  g.fillStyle="#8a6a48";for(let i=0;i<=4;i++)g.fillRect(i*FIN*px-1,0,1,H);
  return canvasTex(c);}
function graniteTex(W){const [c,g]=cv(W,W);g.fillStyle="#3c3d40";g.fillRect(0,0,W,W);sd=63;
  for(let i=0;i<W*W/6;i++){const v=rnd()<0.7?20+rnd()*30|0:120+rnd()*90|0;g.fillStyle=`rgba(${v},${v},${v+3},0.55)`;g.fillRect(rnd()*W,rnd()*W,1,1);}
  g.fillStyle="rgba(10,10,10,0.6)";g.fillRect(0,0,W,1);g.fillRect(0,W/2,W,1);g.fillRect(0,0,1,W);
  return canvasTex(c);}
// 국기 그림판: 왼쪽 위 태극기, 오른쪽 위 남색 깃발(글자만), 아래 줄 흰 칸(깃대)
function flagAtlas(){const W=512,H=512,[c,g]=cv(W,H);g.fillStyle="#f2f2ee";g.fillRect(0,0,W,H);
  // 태극기(0~256 x 0~170, 3:2)
  {const fw=255,fh=170,cx=fw/2,cy=fh/2,r=fh/4;g.fillStyle="#ffffff";g.fillRect(0,0,fw,fh);
    const ang=Math.atan2(2,3);g.save();g.translate(cx,cy);g.rotate(ang);
    g.fillStyle="#cd2e3a";g.beginPath();g.arc(0,0,r,Math.PI,0);g.fill();g.fillStyle="#0047a0";g.beginPath();g.arc(0,0,r,0,Math.PI);g.fill();
    g.fillStyle="#cd2e3a";g.beginPath();g.arc(-r/2,0,r/2,0,Math.PI*2);g.fill();g.fillStyle="#0047a0";g.beginPath();g.arc(r/2,0,r/2,0,Math.PI*2);g.fill();g.restore();
    // 4괘: 건(왼쪽 위) 곤(오른쪽 아래) 감(오른쪽 위) 리(왼쪽 아래). 막대 3개, 끊긴 막대는 가운데 틈
    const gua=(dx,dy,pat)=>{g.save();g.translate(cx+dx,cy+dy);g.rotate(Math.atan2(dy,dx)+Math.PI/2);g.fillStyle="#000";const bw=r*1.0,bh=r/6;
      for(let i=0;i<3;i++){const y=(i-1)*bh*1.5-bh/2;if(pat[i])g.fillRect(-bw/2,y,bw,bh);else{g.fillRect(-bw/2,y,bw*0.45,bh);g.fillRect(bw*0.05,y,bw*0.45,bh);}}g.restore();};
    const d=r*1.75,ux=Math.cos(ang),uy=Math.sin(ang);
    gua(-d*ux,-d*uy,[1,1,1]);gua(d*ux,d*uy,[0,0,0]);gua(d*uy,-d*ux,[0,1,0]);gua(-d*uy,d*ux,[1,0,1]);}
  // 남색 깃발(글자)
  {const x0=257,fw=255,fh=170;g.fillStyle="#1b2f5e";g.fillRect(x0,0,fw,fh);g.fillStyle="#f4f1e6";g.textAlign="center";g.textBaseline="middle";
    g.font="700 34px 'IBM Plex Sans KR','Noto Sans KR',sans-serif";g.fillText("서울대학교",x0+fw/2,fh/2-14);g.font="600 18px 'IBM Plex Sans KR',sans-serif";g.fillText("SEOUL NATIONAL UNIVERSITY",x0+fw/2,fh/2+22);}
  g.fillStyle="#d9dad6";g.fillRect(0,180,W,76);g.fillStyle="#3a3b3c";g.fillRect(0,230,W,26);
  // Keep the central strip clear for the pole bases. Reuse the two
  // unused margins below the flags for lettering over the doors.
  for(const [x,title] of [[10,"SNU COMMONS"],[296,"서울대학교 행정관"]]){
    g.fillStyle="#342f2c";g.fillRect(x-5,179,216,54);
    g.fillStyle="#fff8df";g.font="600 24px sans-serif";g.textAlign="center";g.textBaseline="middle";
    g.fillText(title,x+103,205,193);
  }
  // The lower half holds two small views through the vestibules. These
  // share the flag material and contain no photographs or runtime lights.
  for(const main of [true,false]){
    g.save();g.translate(main?0:256,256);
    const rect=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h);};
    const light=(y1,y2,a,b)=>{
      const s=g.createLinearGradient(0,y1,0,y2);s.addColorStop(0,a);s.addColorStop(1,b);return s;
    };
    rect(0,0,256,256,light(0,154,"#453d39","#c7b68f"));
    rect(0,69,256,88,light(64,157,"#6d6761","#9f927b"));
    for(let i=0;i<5;i++){
      const x=i*62;
      rect(x,69,23,89,light(68,159,"#344048","#516566"));
      rect(x,113,23,2,"#252b2c");
    }
    rect(0,157,256,99,light(157,238,"#c7bfa5","#6d6559"));
    for(const d of [-1,1])for(let j=1;j<=3;j++){
      const x=128+d*(j*38-14);
      rect(x-6,35,12,128,"#e2d7bd");rect(x+5,35,4,128,"#908374");
      rect(x-6,158,15,5,"#514740");
    }
    for(const y of [9,26,42,55,65]){
      for(const x of [56,129,202]){
        rect(x-12,y,24,2,"#fff8dd");
        rect(x-9,y+163,16,5,"#f9f2dc38");
      }
    }
    if(main){
      rect(78,30,100,124,"#6e4734");
      for(let i=81;i<178;i+=4)rect(i,30,2,124,"#a6825d");
      rect(85,71,86,41,"#172f44");rect(90,77,76,2,"#c1945e");
      g.fillStyle="#f4d394";g.font="bold 14px serif";g.fillText("60",100,92);
      rect(112,87,51,7,"#e6daba");
      g.fillStyle="#fff6da";g.beginPath();g.arc(128,50,13,0,2*Math.PI);g.fill();
      rect(127,41,2,10,"#182938");rect(128,49,6,2,"#182938");
      rect(79,141,98,24,"#634637");rect(75,136,106,6,"#f6e6cd");
      rect(83,126,18,11,"#1b2c39");
    }else{
      rect(80,67,96,84,"#27292f");rect(86,74,84,66,"#314659");
      rect(92,88,34,6,"#e9d6b9");rect(92,99,41,4,"#a6baae");
      rect(141,83,19,36,"#859b91");
      for(const x of [20,91,179]){
        rect(x+11,143,18,37,"#948975");rect(x,147,42,5,"#fff8e8");
        rect(x-3,142,14,24,"#c7bfae");rect(x+32,141,14,21,"#c7bfae");
      }
    }
    // A band of reflected trees below the sky, interrupted by the
    // inner jambs. The outer door rails and handles are actual geometry.
    rect(0,0,256,256,light(0,223,"rgba(19,36,47,.75)","rgba(29,43,46,.36)"));
    rect(0,103,256,37,"#758b8724");
    for(let i=0;i<47;i++){
      const x=i*5.5,y=103+8*Math.sin(i*1.33)+11*Math.cos(i*.47);
      g.fillStyle=i%3?"#1e39354a":"#4f65634e";
      g.beginPath();g.arc(x,y,9+i%5,0,Math.PI*2);g.fill();
    }
    for(const x of [18,73,185,227])rect(x,5,2,248,"#1e232564");
    rect(0,169,256,4,"#e6c79345");rect(0,174,256,2,"#f9d9a33b");
    g.restore();
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}

/* ───────── 짓기 ───────── */
let G=null,b=null;
function build(){
  b=G.BYDONG&&G.BYDONG.get(DONG)||G.B.find(o=>o.dong===DONG);if(!b){console.warn("[AdminHall] 60동 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const LU=Math.hypot(PD[0]-PA[0],PD[1]-PA[1]),LW=Math.hypot(PB[0]-PA[0],PB[1]-PA[1]);
  const eU=[(PD[0]-PA[0])/LU,(PD[1]-PA[1])/LU],eW=[(PB[0]-PA[0])/LW,(PB[1]-PA[1])/LW];
  const W=(u,w)=>[PA[0]+eU[0]*u+eW[0]*w,PA[1]+eU[1]*u+eW[1]*w];
  const g=(u,w)=>{const q=W(u,w);return gh(q[0],q[1]);};
  const P3=(u,w,y)=>{const q=W(u,w);return [q[0],y,q[1]];};
  const V=(p,n,uu,vv,k)=>[p[0],p[1],p[2],n[0],n[1],n[2],uu,vv,k];
  const NF0=[-eW[0],0,-eW[1]],NBK=[eW[0],0,eW[1]],NU0=[-eU[0],0,-eU[1]],NU1=[eU[0],0,eU[1]],UP=[0,1,0],DN=[0,-1,0];
  // Twelve front piers. The two-bay through route on the 1F plan is
  // 2.5 bays to the right of the lobby when seen from the lawn.
  const UC=LU/2,bay=7.2,nB=12,PIL=bay,passage=UC-2.5*bay;
  const west=passage-PIL,east=passage+PIL,commons=UC+2*bay;
  const doors=[
    {id:"exit",u:UC,half:3.277,w:.98},
    {id:"lounge",u:commons,half:1.775,w:1.385}
  ];
  const det=eU[0]*eW[1]-eU[1]*eW[0];
  const uOf=(x,z)=>((x-PA[0])*eW[1]-(z-PA[1])*eW[0])/det;
  const wOf=(x,z)=>((z-PA[1])*eU[0]-(x-PA[0])*eU[1])/det;
  // Datum from the four steps below entrance 2. The lawn slopes
  // across the frontage. Keep the western and eastern margins at grade.
  let gMin=Infinity;
  for(let j=0;j<=nB;j++)for(let k=0;k<=4;k++)gMin=Math.min(gMin,g(j*LU/nB,k*LW/4));
  const Y0=Math.max(g(commons,-2.48)+.665,g(UC,0)+.27,g(passage,0)+.28);
  const YL=Y0+FH*LOWF,YW=Y0+FH*NF,YE=YW+EAVEH;

  const CA=Acc(),GA=Acc(),BA=Acc(),SA=Acc();// 콘크리트, 위층 유리, 브론즈, 화강석
  const CAf=Acc(),GAf=Acc(),BAf=Acc();
  // 벽 한 면(u,w 직선 a→c), 높이 y0~y1, 텍스처 칸 tw x th, v 기준 yRef
  const wall=(A,a,c,y0f,y1,n,tw,th,yRef,k0,k1)=>{const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const steps=Math.max(1,Math.ceil(L/6));
    for(let i=0;i<steps;i++){const t0=i/steps,t1=(i+1)/steps;const ua=a[0]+(c[0]-a[0])*t0,wa=a[1]+(c[1]-a[1])*t0,ub=a[0]+(c[0]-a[0])*t1,wb=a[1]+(c[1]-a[1])*t1;
      const ya=typeof y0f==="function"?y0f(ua,wa):y0f,yb=typeof y0f==="function"?y0f(ub,wb):y0f;const s0=L*t0/tw,s1=L*t1/tw;
      quad(A,V(P3(ua,wa,ya),n,s0,(ya-yRef)/th,k0),V(P3(ub,wb,yb),n,s1,(yb-yRef)/th,k0),V(P3(ub,wb,y1),n,s1,(y1-yRef)/th,k1),V(P3(ua,wa,y1),n,s0,(y1-yRef)/th,k1));}};
  // 상자(u0..u1, w0..w1, y0..y1), 면 고르기
  const boxUW=(A,u0,u1,w0,w1,y0,y1,k,faces,uvs)=>{const s=uvs||4;faces=faces||"fbluts";
    if(faces.includes("f"))quad(A,V(P3(u0,w0,y0),NF0,u0/s,y0/s,k*0.95),V(P3(u1,w0,y0),NF0,u1/s,y0/s,k*0.95),V(P3(u1,w0,y1),NF0,u1/s,y1/s,k),V(P3(u0,w0,y1),NF0,u0/s,y1/s,k));
    if(faces.includes("b"))quad(A,V(P3(u0,w1,y0),NBK,u0/s,y0/s,k*0.95),V(P3(u1,w1,y0),NBK,u1/s,y0/s,k*0.95),V(P3(u1,w1,y1),NBK,u1/s,y1/s,k),V(P3(u0,w1,y1),NBK,u0/s,y1/s,k));
    if(faces.includes("l"))quad(A,V(P3(u0,w0,y0),NU0,w0/s,y0/s,k*0.88),V(P3(u0,w1,y0),NU0,w1/s,y0/s,k*0.88),V(P3(u0,w1,y1),NU0,w1/s,y1/s,k*0.92),V(P3(u0,w0,y1),NU0,w0/s,y1/s,k*0.92));
    if(faces.includes("r"))quad(A,V(P3(u1,w0,y0),NU1,w0/s,y0/s,k*0.88),V(P3(u1,w1,y0),NU1,w1/s,y0/s,k*0.88),V(P3(u1,w1,y1),NU1,w1/s,y1/s,k*0.92),V(P3(u1,w0,y1),NU1,w0/s,y1/s,k*0.92));
    if(faces.includes("t"))quad(A,V(P3(u0,w0,y1),UP,u0/s,w0/s,k),V(P3(u1,w0,y1),UP,u1/s,w0/s,k),V(P3(u1,w1,y1),UP,u1/s,w1/s,k),V(P3(u0,w1,y1),UP,u0/s,w1/s,k));
    if(faces.includes("s"))quad(A,V(P3(u0,w0,y0),DN,u0/s,w0/s,k*0.7),V(P3(u1,w0,y0),DN,u1/s,w0/s,k*0.7),V(P3(u1,w1,y0),DN,u1/s,w1/s,k*0.7),V(P3(u0,w1,y0),DN,u0/s,w1/s,k*0.7));};

  // Junglim's lawn façade: deep pale concrete bays above the recessed,
  // double-height bronze screen. Retain the old atlas only on the far mesh.
  function* curtain(u0,u1,w,sign,ground,lobby){
    const N=[sign*eW[0],0,sign*eW[1]];
    const count=lobby?Math.max(1,Math.round((u1-u0)/1.63)):34;
    const pitch=(u1-u0)/count,stories=lobby?2:3;
    for(let f=0;f<stories;f++)for(let i=0;i<count;i++){
      const ua=u0+i*pitch,yFloor=ground+f*FH;
      const opening={left:lobby?.043:.125,right:pitch-(lobby?.043:.125),
        bottom:lobby?(f===0?.12:.34):.48,top:FH-(lobby?.05:.30),
        depth:lobby?.15:.86,frame:lobby?.044:.071,
        horizontals:lobby?(f===0?[.68]:[]):[.78],verticals:!lobby&&(i===0||i===count-1)?[.50]:[]};
      const emit=(kind,points,normal)=>{
        const pane=kind==="glass",bronze=lobby&&kind!=="glass";
        const target=pane?(lobby?BA:GA):bronze?BA:CA;
        const norm=[eU[0]*normal[0]+N[0]*normal[2],normal[1],eU[1]*normal[0]+N[2]*normal[2]];
        const vs=points.map(([x,y,z])=>{
          const point=P3(ua+x,w+sign*z,yFloor+y);
          if(pane){
            // Sample a single pane from the colour/night atlas. All frame
            // lines and dividers lie on the profiled metal around it.
            const cell=(i*3+f)%12;
            const u=lobby?((i%4)+.18+.64*x/pitch)/4:(cell+.16+.68*x/pitch)/12;
            const v=lobby?(f+.14+.69*y/FH)/2:(f+.29+.62*y/FH)/3;
            return V(point,norm,u,v,.90+(i%4)*.045);
          }
          if(bronze)return V(point,norm,.002,.51,.80);
          const tone=kind==="frame"?.25:kind==="reveal"?.88:1;
          return V(point,norm,(ua+x)/4,(yFloor+y)/4,tone);
        });
        quad(target,...vs);
      };
      window.FacadeOpening.surround(emit,pitch,FH,opening);
      window.FacadeOpening.write(emit,opening);
      yield;
    }
  }

  /* 위 3개 층: 유리 뒷면(외곽선 그대로) */
  for(const A of [GAf]){wall(A,[0,0],[LU,0],YL,YW,NF0,GT_W,GT_H,YL,0.95,1);wall(A,[LU,LW],[0,LW],YL,YW,NBK,GT_W,GT_H,YL,0.95,1);}
  for(const w of [-.76,LW]){
    for(const [u,N] of [[0,NU0],[LU,NU1]])wall(CA,[u,w],[u,w+.76],YL,YW,N,4,4,YL,.90,1);
  }
  // 끝 벽(짧은 면)은 콘크리트 판벽
  const gEnd=(u,w)=>g(u,w)-0.6;
  for(const A of [CA,CAf]){wall(A,[0,LW],[0,0],YL,YW,NU0,4,4,0,0.9,0.96);wall(A,[LU,0],[LU,LW],YL,YW,NU1,4,4,0,0.9,0.96);}
  /* 처마: 1.6m 내민 1.4m 두께 판(앞, 뒤, 양끝 띠 + 밑면 + 윗면) */
  for(const A of [CA,CAf]){const u0=-EAVE,u1=LU+EAVE,w0=-EAVE,w1=LW+EAVE;boxUW(A,u0,u1,w0,w1,YW,YE,1.0,"fblrt",4);
    // 밑면: 외곽선 밖 띠(위층 벽과 처마 끝 사이), 그늘져 어둡게
    const sf=(a0,a1,b0,b1)=>quad(A,V(P3(a0,b0,YW),DN,a0/4,b0/4,0.62),V(P3(a1,b0,YW),DN,a1/4,b0/4,0.62),V(P3(a1,b1,YW),DN,a1/4,b1/4,0.62),V(P3(a0,b1,YW),DN,a0/4,b1/4,0.62));
    sf(u0,u1,w0,0);sf(u0,u1,LW,w1);sf(u0,0,0,LW);sf(LU,u1,0,LW);
    // 처마 위 얇은 두겁(밝게)
    boxUW(A,u0-0.05,u1+0.05,w0-0.05,w1+0.05,YE,YE+0.12,1.08,"fblrt",4);}
  /* 가로 보(층마다, 위층 시작선 포함)와 세로 루버(1.5m): 앞뒤 긴 면 */
  for(let f=0;f<3;f++){const y=YL+f*FH;for(const [w,n] of [[0,-1],[LW,1]]){const wo=w+n*BEAMD;const a=Math.min(w,wo),c=Math.max(w,wo);
      boxUW(CA,-0.1,LU+0.1,a,c,y-0.35,y+0.55,1,(n<0?"f":"b")+"lrts",4);}}
  /* 아래 2개 층: 정면을 3.4m 들인 브론즈 커튼월(뒤는 외곽선 그대로), 필로티 두 칸은 비움 */
  const lowGround=(u,w)=>Math.min(Y0,g(u,w))-0.4;
  for(const A of [BA,BAf]){
    for(const [ua,ub] of [[0.0,west],[east,LU]]){
      if(A===BA){

        wall(A,[ub,LW],[ua,LW],lowGround,Y0,NBK,BT_W,BT_H,Y0,.84,.90);
        continue;
      }
      wall(A,[ua,RECESS],[ub,RECESS],Y0,YL,NF0,BT_W,BT_H,Y0,0.92,1);// 들인 정면
      wall(A,[ub,LW],[ua,LW],lowGround,YL,NBK,BT_W,BT_H,Y0,0.92,1);}// 뒷면(낮은 쪽은 땅까지)
    // 필로티 양옆 벽(통로를 향함)
    wall(A,[west,RECESS],[west,LW],Y0,YL,NU1,BT_W,BT_H,Y0,0.85,0.95);wall(A,[east,LW],[east,RECESS],Y0,YL,NU0,BT_W,BT_H,Y0,0.85,0.95);}
  // 아래층 양끝 벽: 콘크리트(지하층이 드러나는 낮은 쪽은 땅까지)
  for(const A of [CA,CAf]){wall(A,[0,LW],[0,RECESS],(u,w)=>lowGround(u,w),YL,NU0,4,4,0,0.86,0.92);wall(A,[LU,RECESS],[LU,LW],(u,w)=>lowGround(u,w),YL,NU1,4,4,0,0.86,0.92);
    // 열주 위 위층 밑면(들인 부분), 필로티 천장
    quad(A,V(P3(0,0,YL),DN,0,0,0.66),V(P3(LU,0,YL),DN,LU/4,0,0.66),V(P3(LU,RECESS,YL),DN,LU/4,RECESS/4,0.66),V(P3(0,RECESS,YL),DN,0,RECESS/4,0.66));
    quad(A,V(P3(west,RECESS,YL),DN,0,0,0.6),V(P3(east,RECESS,YL),DN,1,0,0.6),V(P3(east,LW,YL),DN,1,1,0.6),V(P3(west,LW,YL),DN,0,1,0.6));
    // 위층 앞 면 아래 보(들인 부분 위 테두리)
    boxUW(A,0,LU,-0.1,0.0,YL-0.6,YL,0.98,"f",4);}
  // Use the same two triangles for each drawn slab and the sole of
  // the walking avatar. Separate risers don't get averaged into a ramp.
  const strips=[];
  function strip(us,w0,w1,lo,hi,shade){
    const p=us.map(lo),q=us.map(hi);
    const v=(u,w,y)=>V(P3(u,w,y),UP,u*.625,w*.625,shade);
    for(let j=1;j<us.length;j++){
      const a=us[j-1],c=us[j];
      quad(SA,v(a,w0,p[j-1]),v(c,w0,p[j]),v(c,w1,q[j]),v(a,w1,q[j-1]));
    }
    strips.push({us,w0,w1,p,q});
  }
  function floor(u,w){
    for(const r of strips){
      const {us,w0,w1,p,q}=r;
      if(w<w0||w>=w1||u<us[0]||u>us[us.length-1])continue;
      let j=1;
      while(u>us[j])j++;
      const x=(u-us[j-1])/(us[j]-us[j-1]),z=(w-w0)/(w1-w0),a=p[j-1],d=q[j];
      return z<=x?a+(p[j]-a)*x+(d-p[j])*z:a+(d-q[j-1])*x+(q[j-1]-a)*z;
    }
    return null;
  }
  const us=[-2.5,0];
  for(let j=-11;j<=11;j++)us.push(UC+bay*j*.5);
  us.push(LU,LU+2.5);
  const weight=u=>clamp(1+Math.min(u,LU-u)/2.5,0,1);
  const landing=u=>Math.max(Y0,g(u,RECESS)+.08);
  // The paved footway enters from the top of the lawn stair. Spread
  // its approach through the colonnade instead of adding another stair.
  const flat=(u,w)=>{
    const lane=clamp(1-Math.max(0,west-u,u-east)/bay,0,1);
    const plain=g(u,w)+.013;
    const top=landing(u)-lane*(landing(u)-g(u,-6.4)-.013)*(RECESS-w)/(RECESS+6.4);
    return plain+weight(u)*(Math.max(plain,top)-plain);
  };
  const foot=-2.48;
  const rise=u=>clamp(Math.min((u-east)/bay,(commons+bay-u)/bay*2),0,1)*
    clamp(landing(u)-g(u,foot)-.022,0,.66);
  const bottom=u=>flat(u,foot)-rise(u);
  strip(us,-6.4,foot,u=>g(u,-6.4)+.013,bottom,2.24);
  for(let j=0;j<4;j++){
    const w=foot+j*.34;
    const top=(u,t)=>flat(u,t)-rise(u)*(3-j)*.25;
    const next=foot+(j+1)*.34;
    strip(us,w,next,u=>top(u,w),u=>top(u,next),j%2?2.14:2.28);
    const riser=(u,f)=>V(P3(u,w,top(u,w)-rise(u)*f),NF0,u/2,f,1.47);
    for(let k=1;k<us.length;k++){
      const a=us[k-1],c=us[k];
      if(rise(a)||rise(c))quad(SA,riser(a,.25),riser(c,.25),riser(c,0),riser(a,0));
    }
  }
  const lip=foot+4*.34;
  strip(us,lip,0,u=>flat(u,lip),u=>flat(u,0),2.18);
  strip(us,0,RECESS,u=>flat(u,0),u=>flat(u,RECESS),1.98);
  const aisle=Array.from({length:17},(_,i)=>west+bay*i/8);
  const rear=u=>Math.max(landing(u)-.31,g(u,LW)+.094);
  const grade=(u,w)=>Math.max(g(u,w)+.072,
    landing(u)+(rear(u)-landing(u))*(w-RECESS)/(LW-RECESS));
  for(let i=0;i<6;i++){
    const from=RECESS+i*(LW-RECESS)/6,to=RECESS+(i+1)*(LW-RECESS)/6;
    strip(aisle,from,to,u=>grade(u,from),u=>grade(u,to),1.78);
  }
  const end=u=>g(u,LW+3.2)+.027;
  const bend=u=>Math.max((rear(u)+end(u))/2,g(u,LW+1.6)+.09);
  strip(aisle,LW,LW+1.6,rear,bend,2.05);
  strip(aisle,LW+1.6,LW+3.2,bend,end,2.05);
  API.stats.steps=4;
  // Black stone columns continue right up to the soffit. From the
  // lawn, route 504 passes just to the right of the central pier.
  const columns=[];
  const column=(u,w)=>{
    const r=COLW/2;
    boxUW(SA,u-r,u+r,w-r,w+r,g(u,w)-.21,YL,1.18,"fblr",1.4);
    columns.push([u,w]);
  };
  for(let i=0;i<nB;i++)column(UC+(i-5.5)*bay,.9);
  for(const w of [8.24,10.98,LW-.63])column(passage,w);
  // Original bronze vestibules. Align the windows and their handles
  // with the two interior thresholds. Set the Commons name above the left leaf.
  for(const {u,half,w,id} of doors){
    const d=2*half,a=u-half,c=u+half;
    const jamb=(x,z1,z2,width,y,h,shade=1.1)=>boxUW(SA,x-width/2,x+width/2,z1,z2,Y0+y,Y0+y+h,shade,"fblrts",2);
    const dark=(x1,x2,z,y,h)=>boxUW(SA,x1,x2,z-.052,z+.052,Y0+y,Y0+y+h,1.09,"fblrts",2);
    jamb(u,w-.159,RECESS,d+.18,2.708,.118,1.36);
    jamb(u,w-.038,RECESS,d,2.664,.047,2.58);
    for(const sign of [-1,1]){
      const x=u+sign*half;
      jamb(x,w-.064,w+.233,.075,0,2.72);
      wall(BA,[x,w],[x,RECESS],Y0,Y0+2.66,sign>0?NU1:NU0,BT_W,BT_H,Y0,1,1.06);
      for(const h of [.055,2.525])jamb(x,w,RECESS,.089,h,.095);
      const mid=(w+RECESS)*.5;
      jamb(x,mid-.028,mid+.028,.087,0,2.71);
      jamb(u+.198*sign,w-.139,w-.084,.053,.759,.82,3.161);
      for(const h of [.812,1.528])jamb(u+.198*sign,w-.107,w,.042,h,.046,2.718);
    }
    const n=id==="exit"?8:4;
    for(let i=0;i<n;i++){
      const r=a+(i+1)*d/n;
      jamb(r,w-.056,w+.057,.055,0,2.729);
    }
    dark(a,c,w,.032,.12);dark(a,c,w,2.549,.176);
    for(const h of [1.112,1.182])jamb(u,w-.059,w+.021,d,h,.019,3.544);
    // A pair of small reflected ceiling lights, recessed behind the canopy.
    for(const offset of [-.72,.72])jamb(u+offset,w+.297,w+.918,.104,2.639,.024,3.2);
  }

  // The aerial record shows a long mechanical strip, one bright plant room
  // toward the north-east and smaller equipment banks on the south-west end.
  // The tall parapet hides most of this assembly from the lawn.
  boxUW(CA,9,LU-8,LW*.53,LW*.86,YE+.12,YE+.46,.73,"fblrt");
  boxUW(CA,LU*.54,LU*.74,LW*.53,LW*.84,YE+.45,YE+2.10,.82,"fblrt");
  boxUW(CA,LU*.54-.16,LU*.74+.16,LW*.53-.16,LW*.84+.16,YE+2.10,YE+2.25,1.04,"fblrt");
  for(const u of [17,20,23,29,32,35]){
    boxUW(CA,u,u+1.72,LW*.56,LW*.80,YE+.46,YE+1.41,.70,"fblrt");
    for(let rib=0;rib<7;rib++)boxUW(CA,u+.1+rib*.23,u+.19+rib*.23,LW*.55,LW*.81,YE+1.41,YE+1.48,.92,"fblrt");
  }
  // Bronze mullions continue down the two sides of the double-height passage.
  for(const [u,sign] of [[west,1],[east,-1]]){
    const xa=Math.min(u,u+sign*.11),xb=Math.max(u,u+sign*.11);
    const bays=Math.max(2,Math.round((LW-RECESS)/1.54));
    for(let i=0;i<=bays;i++){
      const w=RECESS+i*(LW-RECESS)/bays;
      boxUW(BA,xa,xb,w-.035,w+.035,Y0,YL-.08,.55,"fblrt");
    }
    for(const h of [2.43,FH,FH+2.42])boxUW(BA,xa,xb,RECESS,LW,Y0+h,Y0+h+.075,.59,"fblrt");
  }
  /* 재질 */
  const cT=concreteTex(MOBILE?256:512),gT=glassTex(MOBILE?256:512,MOBILE?160:320,false),gE=glassTex(128,80,true),bT=bronzeTex(MOBILE?128:256,MOBILE?160:320,false),bE=bronzeTex(32,40,true),sT=graniteTex(MOBILE?128:256);
  const env=(window.Render&&Render.envMap)||(window.BUILDINGS&&BUILDINGS._env)||null;
  const MC=new T.MeshLambertMaterial({color:"#ffffff",map:cT,vertexColors:true});
  const MG=new T.MeshStandardMaterial({color:"#ffffff",map:gT,vertexColors:true,roughness:0.2,metalness:0.35,envMap:env,envMapIntensity:0.9,emissive:0xffd08a,emissiveMap:gE,emissiveIntensity:0});
  const MB=new T.MeshLambertMaterial({color:"#ffffff",map:bT,vertexColors:true,emissive:0xffd8a0,emissiveMap:bE,emissiveIntensity:0});
  if(window.NightLights&&!NightLights.off){try{NightLights.patch(MG,{kind:"general",cells:[12,3],base:0.42,seed:60});}catch(e){}}
  const MS=new T.MeshLambertMaterial({color:"#ffffff",map:sT,vertexColors:true});
  const far=toGeo([[CAf,0],[GAf,1],[BAf,2]]);
  function* detailed(){
    yield* curtain(0,LU,-.76,-1,YL,false);
    yield* curtain(0,LU,LW+.76,1,YL,false);
    for(const [l,r] of [[0,west],[east,LU]]){
      yield* curtain(l,r,RECESS,-1,Y0,true);
      yield* curtain(l,r,LW,1,Y0,true);
    }
    return toGeo([[CA,0],[GA,1],[BA,2],[SA,3]]);
  }
  if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry)m.geometry.dispose();m.geometry=far;m.material=[MC,MG,MB,MS];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.adminHall=1;m.updateMatrixWorld(true);

  /* 국기 게양대 3개: 정면 가운데에서 잔디 쪽으로, 계단 앞 마당. 길(차도) 위면 건물 쪽으로 당긴다 */
  const flags=(()=>{const A=Acc();const isRoad=(x,z)=>!!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z));
    let off=16;for(;off>8;off-=1){const q=W(UC,-off);if(!isRoad(q[0],q[1])&&!isRoad(...W(UC-6,-off))&&!isRoad(...W(UC+6,-off)))break;}
    const poleUV=[0.5,(256-200)/256],baseUV=[0.5,(256-243)/256];const HP=12;
    const poleAt=(u,kind)=>{const w=-off;const q=W(u,w),y0=gh(q[0],q[1])-0.1;
      // 받침(화강석 색 정점색 + 흰 칸), 기둥(8각), 꼭대기 공
      const seg=8,r0=0.09,r1=0.055;for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2;const n0=[Math.cos(a0),0,Math.sin(a0)],n1=[Math.cos(a1),0,Math.sin(a1)];
        quad(A,[q[0]+n0[0]*r0,y0+0.5,q[1]+n0[2]*r0,n0[0],0,n0[2],poleUV[0],poleUV[1],1],[q[0]+n1[0]*r0,y0+0.5,q[1]+n1[2]*r0,n1[0],0,n1[2],poleUV[0],poleUV[1],1],
          [q[0]+n1[0]*r1,y0+HP,q[1]+n1[2]*r1,n1[0],0,n1[2],poleUV[0],poleUV[1],1],[q[0]+n0[0]*r1,y0+HP,q[1]+n0[2]*r1,n0[0],0,n0[2],poleUV[0],poleUV[1],1]);}
      const bx=0.6;const P=(dx,dy,dz)=>[q[0]+eU[0]*dx+eW[0]*dz,y0+dy,q[1]+eU[1]*dx+eW[1]*dz];
      for(const [n,a,c,d,e] of [[NF0,P(-bx,0,-bx),P(bx,0,-bx),P(bx,0.5,-bx),P(-bx,0.5,-bx)],[NBK,P(-bx,0,bx),P(bx,0,bx),P(bx,0.5,bx),P(-bx,0.5,bx)],[NU0,P(-bx,0,-bx),P(-bx,0,bx),P(-bx,0.5,bx),P(-bx,0.5,-bx)],[NU1,P(bx,0,-bx),P(bx,0,bx),P(bx,0.5,bx),P(bx,0.5,-bx)],[UP,P(-bx,0.5,-bx),P(bx,0.5,-bx),P(bx,0.5,bx),P(-bx,0.5,bx)]])
        quad(A,[...a,...n,baseUV[0],baseUV[1],1],[...c,...n,baseUV[0],baseUV[1],1],[...d,...n,baseUV[0],baseUV[1],1],[...e,...n,baseUV[0],baseUV[1],1]);
      {const t=y0+HP+0.1,s=0.12;for(const [n,a,c,d,e] of [[NF0,P(-s,-0.12,-s),P(s,-0.12,-s),P(s,0.12,-s),P(-s,0.12,-s)],[NBK,P(-s,-0.12,s),P(s,-0.12,s),P(s,0.12,s),P(-s,0.12,s)],[NU0,P(-s,-0.12,-s),P(-s,-0.12,s),P(-s,0.12,s),P(-s,0.12,-s)],[NU1,P(s,-0.12,-s),P(s,-0.12,s),P(s,0.12,s),P(s,0.12,-s)]])
          quad(A,[a[0],t+a[1]-y0,a[2],...n,0.5,0.25,0.95],[c[0],t+c[1]-y0,c[2],...n,0.5,0.25,0.95],[d[0],t+d[1]-y0,d[2],...n,0.5,0.25,0.95],[e[0],t+e[1]-y0,e[2],...n,0.5,0.25,0.95]);}
      // 깃발: 깃대에서 u 방향으로 2.1m x 1.4m, 바람에 살짝 물결(정적), 앞뒤 양면
      const fw=2.1,fh=1.4,top=y0+HP-0.25,nS=8,u0=kind?257/512:0,u1=kind?512/512:255/512,v0=(256-170)/256,v1=1;
      for(let i=0;i<nS;i++){const t0=i/nS,t1=(i+1)/nS;const wv=t=>Math.sin(t*Math.PI*1.6)*0.18*t;
        const a=P(-0.08-fw*t0,top-fh-y0,wv(t0)),c=P(-0.08-fw*t1,top-fh-y0,wv(t1)),d=P(-0.08-fw*t1,top-y0,wv(t1)),e=P(-0.08-fw*t0,top-y0,wv(t0));// 정면에서 보아 깃대 오른쪽으로(깃대 쪽이 그림 왼쪽)
        const uu0=u0+(u1-u0)*t0,uu1=u0+(u1-u0)*t1;
        for(const n of [NF0,NBK])quad(A,[...a,...n,uu0,v0,1],[...c,...n,uu1,v0,1],[...d,...n,uu1,v1,1],[...e,...n,uu0,v1,1]);}};
    for(const d of doors){
      const first=d.id==="exit",cx=d.u+(first?0:.757),half=first?1.16:.92;
      const i=(first?296:10)/512;
      const point=(u,y,s,t)=>V(P3(u,d.w-.175,Y0+y),NF0,i+s*206/512,1-t/256,1.35);
      quad(A,point(cx+half,2.842,0,227),point(cx-half,2.842,1,227),
        point(cx-half,3.207,1,184),point(cx+half,3.207,0,184));
    }
    for(let k=1;k<A.u.length;k+=2)A.u[k]=.5+.5*A.u[k];
    for(const d of doors){
      const x=d.id==="exit"?0:256;
      const pane=(u,y,s,t)=>V(P3(u,d.w+.164,Y0+y),NF0,(x+s)/512,1-t/512,1.13);
      quad(A,pane(d.u+d.half,.042,4,505),pane(d.u-d.half,.042,252,505),
        pane(d.u-d.half,2.682,252,260),pane(d.u+d.half,2.682,4,260));
    }
    poleAt(UC-5,1);poleAt(UC,0);poleAt(UC+5,1);
    const mm=new T.Mesh(toGeo([[A,0]]),new T.MeshLambertMaterial({map:flagAtlas(),vertexColors:true,side:T.DoubleSide}));mm.geometry.clearGroups();mm.name="admin-flags";mm.castShadow=!MOBILE;
    API.stats.flagOffset=off;return mm;})();
  m.add(flags);

  /* 높이 정보, 이름표 */
  b.fl=NF;b.floorSource="정림건축 준공기록 · 지상 5층, 지하 1층";b.ground=gMin;b.H=YE-gMin;b.h=YE-Y0;b.top=YE;
  if(b.labelS)b.labelS.position.set(b.c[0],b.top+5,b.c[1]);

  /* 0.3초마다: 거리 LOD(루버, 보, 기둥, 기단, 계단, 국기는 가까이만), 밤 불빛(행정동이라 일찍 꺼지는 편) */
  const NEAR=MOBILE?450:700;/* 일반 시야 거리 안에서는 부품을 숨기지 않는다(사용자 지시 2026-11-29) */const MBk=G.MATS&&G.MATS.brick&&G.MATS.brick[1];const cx=b.c[0],cz=b.c[1];const updateFacade=BuildingGeometry.nearModel(b,far,NEAR,detailed,m=>{API.stats.tris=m.index.count/3;});let cur="far";
  const tick=()=>{try{cur=updateFacade()?"near":"far";flags.visible=cur==="near";
      const e=MBk?MBk.emissiveIntensity:0;const nl=window.NightLights&&!NightLights.off?NightLights.level("general",0.5):0.5;MG.emissiveIntensity=e*0.85;MB.emissiveIntensity=e*0.48*nl;const re=window.Render&&Render.envMap;if(re&&MG.envMap!==re){MG.envMap=re;MG.needsUpdate=true;}
      MG.envMapIntensity=0.25+0.75*clamp(1-e/0.8,0,1);API.stats.draws=cur==="near"?5:3;}catch(err){}};
  setInterval(tick,300);tick();
  // Keep the campus polygon for selection and discovery. Only the
  // colonnade and the opening drawn above are clear below the slab.
  b.walkThrough=(x,z,pad=0)=>{
    const u=uOf(x,z),w=wOf(x,z),r=Math.max(.19,pad);
    if(w>=RECESS-.16-r&&(u<west+.13+r||u>east-.13-r))return false;
    if(w<RECESS)for(const d of doors)if(Math.abs(u-d.u)<d.half+.06+r&&w>=d.w-.085-r)return false;
    for(const [a,c] of columns)if(Math.abs(a-u)<COLW*.5+r&&Math.abs(c-w)<COLW*.5+r)return false;
    return true;
  };
  b.walkEntry=W(UC,.045);
  API.floorAt=(x,z)=>b.collapsed?null:floor(uOf(x,z),wOf(x,z));
  // At high pitch the ordinary 2D wall test cannot see the ceiling.
  API.cameraLimit=(p,dx,dz,dy,limit)=>{
    if(b.collapsed||dy<=0||p.y>=YL||p.y+dy*limit<YL-1)return limit;
    const u=uOf(p.x,p.z),w=wOf(p.x,p.z);
    if(u< -4||u>LU+4||w< -7||w>LW+5)return limit;
    let near=Math.max(0,(YL-1-p.y)/dy),far=limit;
    const clip=(x,t,a,c)=>{
      if(Math.abs(t)<1e-7)return x>=a&&x<=c;
      const left=(a-x)/t,right=(c-x)/t;
      near=Math.max(near,Math.min(left,right));far=Math.min(far,Math.max(left,right));
      return near<=far;
    };
    return clip(u,(dx*eW[1]-dz*eW[0])/det,-.3,LU+.3)&&
      clip(w,(dz*eU[0]-dx*eU[1])/det,-1.18,LW+1.18)?Math.max(1.15,near-.23):limit;
  };
  const frontDoor=(owner,origin)=>{
    if(owner!==b||b.collapsed||!origin)return null;
    const u=uOf(...origin),w=wOf(...origin);
    if(w< -5||w>RECESS)return null;
    return doors.find(d=>Math.abs(d.u-u)<d.half+1.65&&w<d.w+.35);
  };
  API.atCommons=(owner,o)=>frontDoor(owner,o)?.id==="lounge";
  // Explicit exit from a door in a single-player visit. Closing with
  // Escape, a menu visit, and networked visits keep their normal return.
  API.exitAt=(owner,origin,id)=>{
    if(!id||!window.GwanakMode?.isSingle?.()||!frontDoor(owner,origin))return null;
    const door=doors.find(d=>d.id===id);
    return door?W(door.u,door.w-1.9):null;
  };
  API.mesh=m;API.flags=flags;
  API.stats=Object.assign(API.stats,{LU:+LU.toFixed(1),LW:+LW.toFixed(1),Y0:+Y0.toFixed(2),YE:+YE.toFixed(2),gMin:+gMin.toFixed(2),bays:nB,
    tris:far.index.count/3,trisFar:far.index.count/3,center:[cx,cz],axis:eU,front:[-eW[0],-eW[1]]});
  API.ready=true;console.log("[AdminHall]",JSON.stringify(API.stats));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("AdminHall",f,{dong:"60"}):f)(()=>{(function bw(k){const BL=window.BUILDINGS;if(!BL||BL.off||BL.ready||k>80){try{build();}catch(e){console.warn("[AdminHall]",e);API.error=String(e);}}else setTimeout(()=>bw(k+1),150);})(0);});
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
