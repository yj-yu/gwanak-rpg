/* NH농협두레문예관 (dure.js) — 67동 절차 모델, 2026-11-29
   campus.json 의 건물 "NH농협두레문예관"(d 67, OSM 외곽선 14꼭짓점, 3층 12.6m)을 사진에 가깝게 다시 짓는다.
   - 근거: 사용자 사진 2장(참고만, 텍스처로 쓰지 않음). 서울대뉴스 2020-12-18(1999년 건축, 2020-11-30 리모델링 공개, 외관과 기본 기능은 보존,
     로비 거울벽과 탄성 매트, 소극장 흡음재와 객석 교체), 서울대뉴스 2008-08-12 '두레문예관 탐색기'(1층 공연장, 2층 학생지원,
     3, 4층 세미나실, 연극, 풍물, 무용, 음악 연습실과 동아리 활동 공간, 전통 찻집 다향만당), 문화예술원 공간 안내(학생 전용 블랙박스 극장,
     가변형 객석, 연극, 밴드, 음악 동아리 공연). 설계자, 연면적은 공개 자료에서 못 찾음. 서울대 사진갤러리 2637의 2020년 출입구 사진에서 금동색 NH농협두레문예관을 확인했다.
   - 배치(추정): 남쪽 모서리 S(-121,-150.8)에서 동쪽 모서리 E 로 가는 변이 u 축, 건물 안쪽(북서)이 v 축. 서쪽 변은 OSM 에서도 바깥으로
     불룩한 곡선(약 4.6m)이라 세 점을 지나는 원호(반지름 약 46m)로 매끈하게 만들고, 이 곡면이 사진의 녹청색 유리 커튼월 띠다.
     지면은 서쪽(앞, 약 39.5m)이 높고 동쪽(약 34~36m)이 낮아 동쪽으로 지하 1층이 드러난다(영문명 B1).
     앞(서쪽) 광장은 북쪽 아래 광장 + 남쪽 위 테라스, 그 사이 넓은 화강석 계단(사진 2처럼 오른쪽으로 오름). 입구는 곡면 북쪽의 평평한 돌 틀 상자.
     위층은 곡면에서 6m 물러난 3층 석재 띠창 상자, 그 위 4층 옥상 높이 유리창 띠 상자, 계단실 탑(계단식 매스).
   - 재질: 석재는 Lambert + 절차 줄눈 텍스처(1.2x0.8m 판) + 셰이더 창(정점 속성 wk: 0 판, 1 좁은 세로창, 2 지하 높은 창, 3 단색, 4 넓은 창),
     층마다 수평 띠(4m), 밤 창 불빛은 셰이더 해시. 유리는 MeshStandard + Render.envMap 반사(gwanak:env 따라감), 흰 멀리언 격자 텍스처.
   - 그리기 호출: 본체(b.mesh, 석재 + 유리 그룹) 2 + 광장(포장, 계단, 화단, 가로등 기둥, 나무 줄기) 1 + 등 갓과 나무 잎 1 + 현판 글자 1 = 5.
     시야 거리(700m, 휴대폰 450m) 안에서는 모두 그린다. 그 밖에서만 광장, 등, 글자를 숨긴다. 저사양도 부품 수 같고 그림자만 줄임.
   - 지형: 벽은 꼭짓점마다 지면 아래 0.6m까지. 광장은 max(설계 높이, 지면+6cm), 지면보다 뜬 가장자리는 화강석 옹벽.
     Roads.lift 를 감싸 광장, 계단 위를 딛고, Roads.blocked 를 감싸 풀이 안 뚫고 나온다. 64동(ibk-center.js) 포장 자리는 건너뛴다.
   - 밤: window.NightLights 가 있으면 그 값(level() 또는 k), 없으면 buildings.js 와 같은 G.MATS.brick[1].emissiveIntensity.
   - 충돌, 길찾기, 건물 카드, 내부 진입: b.p, b.door 그대로. b.mesh 를 다시 써서(지오메트리, 재질만 바꿈) 클릭, 부수기 유지.
   - ?dure=0 이면 아무것도 안 한다(buildings.js 의 일반 생성으로 돌아감).
   API: window.Dure = { ready, off, stats, frame:{O,EU,EV,Y0}, P(u,y,v), local(x,z), surf(x,z), meshes } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.Dure={ready:false,off:QS.get("dure")==="0",stats:{}};
if(API.off)return;
const DONG="67";
const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
let sd=67;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 절차 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb!==false)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
// 밝은 회색 석재 판: 512x384 = 4.8m x 2.4m, 판 1.2 x 0.8m(128px). 판마다 밝기 차, 화강 반점, 줄눈, 빗물 자국 조금
function stoneTex(){const [c,g]=cv(512,384);sd=671;g.fillStyle="#cfd0cc";g.fillRect(0,0,512,384);
  for(let r=0;r<3;r++)for(let q=0;q<4;q++){const k=rnd();g.fillStyle=k<0.5?`rgba(110,112,110,${0.03+rnd()*0.06})`:`rgba(255,255,252,${0.06+rnd()*0.12})`;g.fillRect(q*128,r*128,128,128);
    const gr=g.createLinearGradient(q*128,r*128,q*128+128,r*128+128);gr.addColorStop(0,"rgba(255,255,255,0.05)");gr.addColorStop(1,"rgba(90,90,88,0.05)");g.fillStyle=gr;g.fillRect(q*128,r*128,128,128);}
  for(let i=0;i<14000;i++){const v=rnd();g.fillStyle=v<0.5?`rgba(70,72,72,${0.05+rnd()*0.1})`:v<0.8?`rgba(255,255,255,${0.1+rnd()*0.15})`:`rgba(150,140,128,${0.08+rnd()*0.08})`;g.fillRect(rnd()*512,rnd()*384,1+rnd()*1.6,1+rnd()*1.6);}
  for(let i=0;i<10;i++){const x=rnd()*512,y=rnd()*384,h=30+rnd()*90;const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,"rgba(80,82,82,0.08)");gr.addColorStop(1,"rgba(80,82,82,0)");g.fillStyle=gr;g.fillRect(x,y,2+rnd()*5,h);}
  g.fillStyle="rgba(78,80,80,0.55)";for(let r=0;r<=3;r++)g.fillRect(0,r*128-1,512,3);for(let q=0;q<=4;q++)g.fillRect(q*128-1,0,3,384);
  g.fillStyle="rgba(255,255,255,0.35)";for(let r=0;r<3;r++)g.fillRect(0,r*128+2,512,1);
  return tx(c);}
// 녹청색 유리 커튼월: 256x256 = 4.8m x 4.0m(한 층), 세로 멀리언 1.2m, 가로 1.0m, 층 슬래브 띠는 흰 굵은 선
function glassTex(lit){const [c,g]=cv(256,256);sd=lit?6767:676;
  for(let r=0;r<4;r++)for(let q=0;q<4;q++){const x=q*64,y=256-(r+1)*64;
    if(lit){g.fillStyle="#000";g.fillRect(x,y,64,64);const on=rnd()<0.55;if(on){const k=0.6+rnd()*0.4;g.fillStyle=`rgb(${255*k|0},${(205+rnd()*30)*k|0},${(140+rnd()*40)*k|0})`;g.fillRect(x+3,y+3,58,58);}}
    else{const gr=g.createLinearGradient(x,y,x+40,y+64);const t=rnd()*0.12;gr.addColorStop(0,`rgb(${118+t*90|0},${170+t*60|0},${162+t*60|0})`);gr.addColorStop(0.6,"#5d958d");gr.addColorStop(1,"#3f7470");g.fillStyle=gr;g.fillRect(x,y,64,64);
      g.fillStyle="rgba(230,248,245,0.13)";g.fillRect(x+6,y+4,10,56);if(rnd()<0.3){g.fillStyle="rgba(240,240,236,0.5)";g.fillRect(x+3,y+3,58,10+rnd()*20);}}}
  g.fillStyle=lit?"#000":"#f1f2ef";for(let q=0;q<=4;q++)g.fillRect(q*64-2,0,4,256);for(let r=0;r<=4;r++)g.fillRect(0,r*64-2,256,4);
  g.fillRect(0,248,256,8);// 층 슬래브(아래 끝)
  if(!lit){g.fillStyle="rgba(150,155,152,0.6)";for(let q=0;q<4;q++)g.fillRect(q*64+2,0,1,256);}
  return tx(c);}
// 화강석 판석: 256px = 4m, 0.5 x 0.5m 판(32px), 회백, 베이지 섞임. 왼쪽 위 16px 는 줄눈 없는 단색(잔디, 금속, 회양목용)
function paveTex(){const [c,g]=cv(256);sd=6700;g.fillStyle="#c9c7c1";g.fillRect(0,0,256,256);
  for(let r=0;r<8;r++)for(let q=0;q<8;q++){const k=rnd();const t=k<0.14?[206,198,184]:k<0.26?[170,170,168]:[186+rnd()*22,186+rnd()*20,180+rnd()*18];g.fillStyle=`rgb(${t[0]|0},${t[1]|0},${t[2]|0})`;g.fillRect(q*32+1,r*32+1,30,30);}
  for(let i=0;i<7000;i++){g.fillStyle=rnd()<0.55?`rgba(40,40,40,${0.04+rnd()*0.07})`:`rgba(255,255,255,${0.18*rnd()})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*1.5,1+rnd()*1.5);}
  g.fillStyle="rgba(80,80,78,0.5)";for(let r=0;r<=8;r++)g.fillRect(0,r*32,256,1);for(let q=0;q<=8;q++)g.fillRect(q*32,0,1,256);
  g.fillStyle="#ffffff";g.fillRect(0,0,16,16);
  return tx(c);}
const PPLAIN=[8/256,1-8/256];
// 2020년 12월 1일 학교 사진갤러리의 정면 사진. 한글과 NH는 같은 현판 안에 있다.
function signTex(){const [c,g]=cv(1024,192);g.clearRect(0,0,1024,192);g.textAlign="center";g.textBaseline="middle";
  g.font="600 122px 'Noto Serif KR','AppleMyungjo','Batang',serif";const s="NH농협두레문예관";
  g.fillStyle="rgba(40,40,40,0.55)";SignLettering.line(g,s,515,104,900);
  g.fillStyle="#805e30";SignLettering.line(g,s,512,100,900);
  const t=tx(c);t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return t;}

/* ───────── 지오메트리 누적기(바깥 법선 n 으로 감는 방향을 맞춤, FrontSide) ───────── */
function Acc(){return {p:[],u:[],c:[],w:[]};}
function tri(A,a,b,c,ua,ub,uc,k,n,wk){if(n){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];if(cx*n[0]+cy*n[1]+cz*n[2]<0){let t=b;b=c;c=t;t=ub;ub=uc;uc=t;}}
  A.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);A.u.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1]);for(let i=0;i<3;i++){A.c.push(k[0],k[1],k[2]);A.w.push(wk||0);}}
function quad(A,a,b,c,d,ua,ub,uc,ud,k,n,wk){tri(A,a,b,c,ua,ub,uc,k,n,wk);tri(A,a,c,d,ua,uc,ud,k,n,wk);}
const geoOf=(parts,withW)=>BuildingGeometry.flatParts(parts,{windowKey:withW});
const area=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;};
function pip(x,z,P){let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])ins=!ins;}return ins;}
function nrm(a,b,s){const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [dz/L*s,-dx/L*s];}
function inset(P,d){const n=P.length,s=Math.sign(area(P))||1,out=[];
  for(let i=0;i<n;i++){const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n];const n1=nrm(a,b,s),n2=nrm(b,c,s);let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const cosA=Math.max(0.35,mx*n1[0]+mz*n1[1]||1);
    out.push([b[0]-mx*d/cosA,b[1]-mz*d/cosA]);}return out;}

/* ───────── 석재 셰이더: 창, 층 띠, 밤 불빛 ───────── */
const UNI={uNight:{value:0}};
function patchStone(m){m.customProgramCacheKey=()=>"dure-stone-1";
  m.onBeforeCompile=sh=>{sh.uniforms.uNight=UNI.uNight;
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute float wk;\nvarying float vWk;").replace("#include <begin_vertex>","#include <begin_vertex>\nvWk=wk;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying float vWk;\nuniform float uNight;\nfloat dHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}")
    .replace("#include <map_fragment>",`#include <map_fragment>
  float dLit=0.0;
  { vec2 m=vec2(vMapUv.x*4.8,vMapUv.y*2.4);float fy=mod(m.y,4.0);float wk=vWk;
    if(wk>2.5&&wk<3.5){diffuseColor.rgb=diffuse;}
    else{
      if(fy<0.4)diffuseColor.rgb*=1.07;
      if(fy<0.04||abs(fy-0.4)<0.025)diffuseColor.rgb*=0.7;
      if(wk>0.5){float bw=3.6;float bx=mod(m.x,bw);float x0=1.2,x1=2.4,y0=0.8,y1=3.2;
        if(wk>1.5&&wk<2.5){x0=0.6;x1=3.0;y0=2.4;y1=3.25;}else if(wk>3.5){x0=0.6;x1=3.0;y0=0.75;y1=3.25;}
        float w=x1-x0,h=y1-y0,fx=bx-x0,fz=fy-y0;
        if(fx>0.0&&fx<w&&fz>0.0&&fz<h){
          vec3 gl=mix(vec3(0.035,0.07,0.075),vec3(0.17,0.27,0.29),smoothstep(0.0,h,fz));
          float fr=0.06;bool frame=fx<fr||fx>w-fr||fz<fr||fz>h-fr||abs(fx-w*0.5)<0.03||(wk>3.5&&abs(fz-h*0.72)<0.03);
          if(frame)gl=vec3(0.62,0.64,0.64);else if(fz>h-0.2||fx<0.14)gl*=0.55;
          diffuseColor.rgb=gl;
          vec2 cell=vec2(floor(m.x/bw),floor(m.y/4.0));if(!frame&&dHash(cell)>0.4)dLit=0.45+0.55*dHash(cell+3.1);
        }else if(fx>-0.06&&fx<w+0.06&&fz>-0.1&&fz<=0.0)diffuseColor.rgb*=1.12;
      }
    }
  }`).replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n  totalEmissiveRadiance+=vec3(1.0,0.78,0.5)*dLit*uNight;");};}

/* ───────── 짓기 ───────── */
let G=null,b=null,gh=null;
function build(){
  b=G.B.find(o=>o.dong===DONG);if(!b){console.warn("[DURE] 건물 없음");return;}
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const LOW=MOBILE||QS.get("gfx")==="low"||!!(window.Render&&Render.tier==="low");
  /* 틀: S 모서리(남), E 모서리(동), N 모서리(곡선 북쪽 끝) */
  const pts=b.p;const near=(x,z)=>{let bi=0,bd=1e9;pts.forEach((q,i)=>{const d=Math.hypot(q[0]-x,q[1]-z);if(d<bd){bd=d;bi=i;}});return bi;};
  const iS=near(-121.0,-150.8),iE=near(-96.9,-172.5),iN=near(-145.7,-182.4),iNE=near(-117.2,-192.5);
  const O=pts[iS];let eu=[pts[iE][0]-O[0],pts[iE][1]-O[1]];const lu=Math.hypot(eu[0],eu[1])||1;eu=[eu[0]/lu,eu[1]/lu];
  let ev=[eu[1],-eu[0]];if(ev[0]*(b.c[0]-O[0])+ev[1]*(b.c[1]-O[1])<0)ev=[-ev[0],-ev[1]];
  const W2=(u,v)=>[O[0]+eu[0]*u+ev[0]*v,O[1]+eu[1]*u+ev[1]*v];
  const P=(u,y,v)=>{const w=W2(u,v);return [w[0],y,w[1]];};
  const L2=(x,z)=>{const dx=x-O[0],dz=z-O[1];return [dx*eu[0]+dz*eu[1],dx*ev[0]+dz*ev[1]];};
  const gL=(u,v)=>{const w=W2(u,v);return gh(w[0],w[1]);};
  const NU=[eu[0],0,eu[1]],NV=[ev[0],0,ev[1]],UP=[0,1,0],DN=[0,-1,0],neg=n=>[-n[0],-n[1],-n[2]];
  const loc=pts.map(q=>L2(q[0],q[1]));
  /* 곡면: S, 곡선 중 가장 불룩한 점, N 을 지나는 원호 */
  const A0=loc[iS],B0=loc[iN];let M0=null;{let k=iN;while(k!==iS){if(!M0||loc[k][0]<M0[0])M0=loc[k];k=(k+1)%pts.length;}}
  let arcU=v=>lerp(A0[0],B0[0],clamp((v-A0[1])/(B0[1]-A0[1]),0,1));
  {const [ax,ay]=A0,[bx,by]=M0,[cx,cy]=B0;const d=2*(ax*(by-cy)+bx*(cy-ay)+cx*(ay-by));
    if(Math.abs(d)>1e-6){const ux=((ax*ax+ay*ay)*(by-cy)+(bx*bx+by*by)*(cy-ay)+(cx*cx+cy*cy)*(ay-by))/d,uy=((ax*ax+ay*ay)*(cx-bx)+(bx*bx+by*by)*(ax-cx)+(cx*cx+cy*cy)*(bx-ax))/d;
      const R=Math.hypot(ax-ux,ay-uy);if(R<200&&ux>M0[0])arcU=v=>{const dv=clamp(v,Math.min(A0[1],B0[1])-1,Math.max(A0[1],B0[1])+1)-uy;return ux-Math.sqrt(Math.max(0,R*R-dv*dv));};API._arc={R:+R.toFixed(1)};}}
  const VA=A0[1],VB=B0[1],NARC=20;
  const arcPts=[];for(let i=0;i<=NARC;i++){const v=lerp(VB,VA,i/NARC);arcPts.push([arcU(v),v]);}// N → S (b.p 와 같은 방향)
  const polyL=arcPts.slice();{let k=(iS+1)%pts.length;while(k!==iN){polyL.push(loc[k]);k=(k+1)%pts.length;}}
  const isArcEdge=i=>i<NARC;// polyL[i]→polyL[i+1] 가 원호
  // 북쪽 짧은 변(N 바로 앞 꼭짓점 → N)도 유리(곡면이 꺾여 감기는 부분)
  const nGlassFrom=polyL.length-1;
  /* 높이 */
  const FH=4.0;
  const YP1=Math.max(gL(-6,30),gL(-10,22))+0.1;// 아래 광장(입구 앞)
  const Y0=YP1+0.15;// 1층 바닥
  const RISE=0.15,NST=6,YP2=YP1+NST*RISE;// 남쪽 위 테라스
  const YA=Y0+2*FH,YAP=YA+0.8;// 저층부 지붕, 파라펫
  const YB=Y0+3*FH,YBP=YB+0.8;// 3층 상자
  const YC=Y0+3*FH+3.4,YCP=YC+0.9;// 4층 유리띠 상자
  /* 누적기 */
  const S=Acc(),GZ=Acc(),PZ=Acc(),SG=Acc();
  const WH=[1,1,1],AO=[0.82,0.82,0.8],CAP=[0.93,0.93,0.91],ROOF=[0.5,0.51,0.5],GRAN=[0.78,0.77,0.74],SIGNB=[0.33,0.34,0.35],KIT=[0.72,0.73,0.73];
  const sUV=(s,y)=>[s/4.8,(y-Y0)/2.4],gUV=(s,y)=>[s/4.8,(y-Y0)/4.0];
  /* 벽: 지역 꺾은선 pl(바깥 법선은 다각형 방향으로), 띠 bands=[{y0|null(지면-0.6), y1, g(유리), wk, k(색)}], 창 칸은 run 마다 3.6m 정수로 맞춤 */
  // The lower gallery glazing follows the curve, while the upper gallery has
  // broad punched openings between pale stone piers (SNU reopening photo, 2020).
  // https://www.snu.ac.kr/snunow/snu_story?bbsidx=130405&md=v
  let modeledOpenings=0;
  const galleryFrames=[];
  function galleryBand(pl,nOut,B,total){
    if(B.y0==null||(!B.g&&!(B.wk===1||B.wk===4)))return false;
    const spans=[];let length=0;
    for(let i=1;i<pl.length;i++){
      const a=pl[i-1],b=pl[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<.001)continue;
      spans.push({a,b,start:length,d});length+=d;
    }
    const at=s=>{const seg=spans.find(v=>s<=v.start+v.d+.0001)||spans[spans.length-1];
      const f=clamp((s-seg.start)/seg.d,0,1);return [lerp(seg.a[0],seg.b[0],f),lerp(seg.a[1],seg.b[1],f)];};
    const count=Math.max(1,Math.round(total/(B.g?2.05:3.75)));
    for(let bay=0;bay<count;bay++){
      const a=at(total*bay/count),b=at(total*(bay+1)/count),wa=W2(...a),wb=W2(...b),n=nOut(a,b);
      const width=Math.hypot(wb[0]-wa[0],wb[1]-wa[1]);if(width<.28)continue;
      const tangent=[(wb[0]-wa[0])/width,(wb[1]-wa[1])/width];
      const pos=([x,y,z],base)=>[wa[0]+tangent[0]*x+n[0]*z,base+y,wa[1]+tangent[1]*x+n[2]*z];
      for(let lo=B.y0;lo<B.y1-.02;){
        const cap=Y0+(Math.floor((lo-Y0+.01)/FH)+1)*FH,hi=Math.min(B.y1,cap),h=hi-lo;
        const left=B.g?0:B.wk===4?.095*width:.34*width;
        const o={left,right:width-left,bottom:B.g?0:.70,top:B.g?h:Math.min(3.48,h-.24),
          depth:B.g?.14:.30,frame:B.g?.082:.075,frameDepth:.092,
          verticals:B.g?[]:[.50],horizontals:B.g?[.50]:B.wk===4?[.72]:[]};
        const floor=lo;
        const emit=(target,kind,corners,normal)=>{
          const v=corners.map(c=>pos(c,floor)),norm=[normal[0]*tangent[0]+normal[2]*n[0],normal[1],normal[0]*tangent[1]+normal[2]*n[2]];
          const t=kind==='glass'?corners.map(c=>[.024+((bay%4)+.78*c[0]/width)*.25,.028+(((Math.abs(Math.round((floor-Y0)/FH))+bay)%4)+.76*c[1]/h)*.25]):
            corners.map(c=>sUV(total*bay/count+c[0],floor+c[1]));
          const stone=kind==='wall',color=stone?WH:kind==='reveal'?AO:kind==='frame'?(B.g?[.72,.76,.72]:[.50,.54,.53]):WH;
          quad(target,...v,...t,color,norm,stone?0:3);
        };
        if(h>1&&o.top>o.bottom+.1){
          const fixed=(kind,c,n)=>emit(kind==='glass'?GZ:S,kind,c,n);
          FacadeOpening.surround(fixed,width,h,o);FacadeOpening.write(fixed,o,"inset");
          galleryFrames.push([o,emit]);modeledOpenings++;
        }else emit(S,'wall',[[0,0,0],[width,0,0],[width,h,0],[0,h,0]],[0,0,1]);
        lo=hi;
      }
    }
    return true;
  }
  function wallRun(pl,nOut,bands,seed){let tot=0;for(let i=0;i+1<pl.length;i++)tot+=Math.hypot(pl[i+1][0]-pl[i][0],pl[i+1][1]-pl[i][1]);if(tot<0.05)return;
    bands=bands.filter(B=>!galleryBand(pl,nOut,B,tot));if(!bands.length)return;
    const k=Math.max(1,Math.round(tot/3.6))*3.6/tot,off=3.6*Math.floor((seed==null?rnd():seed)*12);let s=0;
    for(let i=0;i+1<pl.length;i++){const a=pl[i],c=pl[i+1],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.02)continue;const n=nOut(a,c);const m=Math.max(1,Math.ceil(L/2.5));
      for(let j=0;j<m;j++){const t0=j/m,t1=(j+1)/m,p0=[lerp(a[0],c[0],t0),lerp(a[1],c[1],t0)],p1=[lerp(a[0],c[0],t1),lerp(a[1],c[1],t1)],s0=s+L*t0,s1=s+L*t1;
        for(const B of bands){const b0=B.y0==null?Math.min(gL(p0[0],p0[1])-0.6,B.y1):B.y0,b1=B.y0==null?Math.min(gL(p1[0],p1[1])-0.6,B.y1):B.y0;if(B.y1-Math.min(b0,b1)<0.01)continue;
          const A=B.g?GZ:S,uv=B.g?gUV:(q,y)=>sUV(off+q*k,y),kk=B.k||WH,kb=B.y0==null?AO:kk;
          quad(A,P(p0[0],b0,p0[1]),P(p1[0],b1,p1[1]),P(p1[0],B.y1,p1[1]),P(p0[0],B.y1,p0[1]),uv(s0,b0),uv(s1,b1),uv(s1,B.y1),uv(s0,B.y1),kk,n,B.wk||0);
}}
      s+=L;}}
  // 다각형(지역) 프리즘: 바깥벽은 edgeBands(i) 로, 파라펫 안쪽 + 윗면 + 지붕
  function prism(poly,edgeBands,roofY,parTop,opt){opt=opt||{};const wp=poly.map(q=>W2(q[0],q[1]));const s=Math.sign(area(wp))||1;
    const nOut=(a,c)=>{const wa=W2(a[0],a[1]),wc=W2(c[0],c[1]);const q=nrm(wa,wc,s);return [q[0],0,q[1]];};
    // 같은 띠 종류가 이어지는 변끼리 한 run(창 칸 맞춤)
    let i=0;const n=poly.length;while(i<n){const key=opt.runKey?opt.runKey(i):i;let j=i;while(j+1<n&&opt.runKey&&opt.runKey(j+1)===key)j++;
      const pl=[];for(let t=i;t<=j+1;t++)pl.push(poly[t%n]);wallRun(pl,nOut,edgeBands(i),opt.seed);i=j+1;}
    if(parTop!=null){const I=inset(wp,opt.par||0.32);const IL=I.map(q=>L2(q[0],q[1]));
      for(let e=0;e<n;e++){const a=poly[e],c=poly[(e+1)%n],ia=IL[e],ic=IL[(e+1)%n];const no=nOut(a,c);
        quad(S,P(ia[0],roofY,ia[1]),P(ic[0],roofY,ic[1]),P(ic[0],parTop,ic[1]),P(ia[0],parTop,ia[1]),[0,0],[1,0],[1,1],[0,1],CAP,neg(no),3);
        quad(S,P(a[0],parTop,a[1]),P(c[0],parTop,c[1]),P(ic[0],parTop,ic[1]),P(ia[0],parTop,ia[1]),[0,0],[1,0],[1,1],[0,1],CAP,UP,3);}
      const tr=T.ShapeUtils.triangulateShape(IL.map(q=>new T.Vector2(q[0],q[1])),[]);
      for(const [a,c,d] of tr)tri(S,P(IL[a][0],roofY,IL[a][1]),P(IL[c][0],roofY,IL[c][1]),P(IL[d][0],roofY,IL[d][1]),[0,0],[1,0],[0,1],opt.roofCol||ROOF,UP,3);}
    else{const tr=T.ShapeUtils.triangulateShape(poly.map(q=>new T.Vector2(q[0],q[1])),[]);
      for(const [a,c,d] of tr)tri(S,P(poly[a][0],roofY,poly[a][1]),P(poly[c][0],roofY,poly[c][1]),P(poly[d][0],roofY,poly[d][1]),[0,0],[1,0],[0,1],opt.roofCol||CAP,UP,3);}
    return nOut;}
  // 축 정렬(지역) 상자: 옥상 설비, 화단 등
  function boxL(A,u0,u1,v0,v1,y0,y1,k,wk,uvp,top){const U=uvp||[0,0],kt=top||k;
    quad(A,P(u0,y0,v0),P(u1,y0,v0),P(u1,y1,v0),P(u0,y1,v0),U,U,U,U,k,neg(NV),wk);quad(A,P(u0,y0,v1),P(u1,y0,v1),P(u1,y1,v1),P(u0,y1,v1),U,U,U,U,k,NV,wk);
    quad(A,P(u0,y0,v0),P(u0,y0,v1),P(u0,y1,v1),P(u0,y1,v0),U,U,U,U,k,neg(NU),wk);quad(A,P(u1,y0,v0),P(u1,y0,v1),P(u1,y1,v1),P(u1,y1,v0),U,U,U,U,k,NU,wk);
    quad(A,P(u0,y1,v0),P(u1,y1,v0),P(u1,y1,v1),P(u0,y1,v1),U,U,U,U,kt,UP,wk);}

  /* 1. 저층부(지하 1층 + 1, 2층): 곡면은 유리 커튼월 + 화강석 걸레받이 + 석재 처마띠, 나머지는 석재 + 창 */
  const ENT={v0:27,v1:35};let uMinE=1e9;for(let v=ENT.v0;v<=ENT.v1;v+=0.5)uMinE=Math.min(uMinE,arcU(v));const UF=uMinE-3.6;
  const curveBands=[{y0:null,y1:Y0+0.25,k:GRAN,wk:0},{y0:Y0+0.25,y1:YA-0.3,g:1},{y0:YA-0.3,y1:YAP,wk:0}];
  const stoneBands=[{y0:null,y1:Y0,wk:2},{y0:Y0,y1:YAP,wk:1}];
  prism(polyL,i=>(isArcEdge(i)||i===nGlassFrom)?curveBands:stoneBands,YA+0.05,YAP,{runKey:i=>(isArcEdge(i)||i===nGlassFrom)?"arc":"e"+i,seed:0.3});
  // 남쪽 위 테라스 쪽 옆문(사진 2 계단 위 오른쪽 문): 유리 + 돌 틀
  {const ua=3.2,ub=6.0,vf=Math.min(loc[(iS+1)%pts.length][1],0)-0.07;const yb=Math.max(Y0,gL(4.6,vf-1)+0.05);
    quad(GZ,P(ua,yb,vf),P(ub,yb,vf),P(ub,yb+3.0,vf),P(ua,yb+3.0,vf),gUV(0,yb),gUV(2.8,yb),gUV(2.8,yb+3),gUV(0,yb+3),WH,neg(NV));
    boxL(S,ua-0.35,ub+0.35,vf-0.5,vf,yb+3.0,yb+3.45,CAP,3);}
  /* 2. 입구 상자(곡면 북쪽, 평평한 돌 틀): 위 유리 격자, 현판 띠, 들인 유리문 */
  {const v0=ENT.v0,v1=ENT.v1,YT=YAP+0.35,uA=arcU(v0)+0.4,uB=arcU(v1)+0.4,pw=0.7;
    const sideB=v=>[{y0:null,y1:YT,wk:0}];
    // 옆면(곡면까지)
    wallRun([[UF,v0],[uA,v0]],()=>neg(NV),sideB(),0.1);wallRun([[uB,v1],[UF,v1]],()=>NV,sideB(),0.2);
    const F=neg(NU);
    // 기둥 두 개 + 윗띠 + 현판 띠 + 걸레받이
    wallRun([[UF,v1],[UF,v1-pw]],()=>F,[{y0:null,y1:YT,wk:0}],0.4);wallRun([[UF,v0+pw],[UF,v0]],()=>F,[{y0:null,y1:YT,wk:0}],0.5);
    wallRun([[UF,v1-pw],[UF,v0+pw]],()=>F,[{y0:YA-0.2,y1:YT,wk:0},{y0:Y0+3.3,y1:Y0+4.5,wk:3,k:SIGNB}],0.6);
    wallRun([[UF,v1-pw],[UF,v0+pw]],()=>F,[{y0:null,y1:Y0-0.12,k:GRAN,wk:0}],0.6);
    // 위 유리 격자(0.25 들임) + 테두리 면
    const ug=UF+0.25;quad(GZ,P(ug,Y0+4.5,v1-pw),P(ug,Y0+4.5,v0+pw),P(ug,YA-0.2,v0+pw),P(ug,YA-0.2,v1-pw),gUV(0,Y0+4.5),gUV(v1-v0-2*pw,Y0+4.5),gUV(v1-v0-2*pw,YA-0.2),gUV(0,YA-0.2),WH,F);
    quad(S,P(UF,YA-0.2,v0+pw),P(ug,YA-0.2,v0+pw),P(ug,YA-0.2,v1-pw),P(UF,YA-0.2,v1-pw),[0,0],[1,0],[1,1],[0,1],AO,DN,3);
    quad(S,P(UF,Y0+4.5,v0+pw),P(ug,Y0+4.5,v0+pw),P(ug,Y0+4.5,v1-pw),P(UF,Y0+4.5,v1-pw),[0,0],[1,0],[1,1],[0,1],CAP,UP,3);
    for(const [v,n] of [[v0+pw,NV],[v1-pw,neg(NV)]])quad(S,P(UF,Y0+4.5,v),P(ug,Y0+4.5,v),P(ug,YA-0.2,v),P(UF,YA-0.2,v),[0,0],[1,0],[1,1],[0,1],AO,n,3);
    // 들인 유리문(0.9m) + 천장, 옆, 바닥
    const ud=UF+0.9;quad(GZ,P(ud,Y0-0.1,v1-pw),P(ud,Y0-0.1,v0+pw),P(ud,Y0+3.3,v0+pw),P(ud,Y0+3.3,v1-pw),gUV(0,Y0+0.3),gUV(v1-v0-2*pw,Y0+0.3),gUV(v1-v0-2*pw,Y0+3.7),gUV(0,Y0+3.7),WH,F);
    quad(S,P(UF,Y0+3.3,v0+pw),P(ud,Y0+3.3,v0+pw),P(ud,Y0+3.3,v1-pw),P(UF,Y0+3.3,v1-pw),[0,0],[1,0],[1,1],[0,1],[0.6,0.6,0.58],DN,3);
    quad(S,P(UF,Y0-0.12,v0+pw),P(ud,Y0-0.12,v0+pw),P(ud,Y0-0.12,v1-pw),P(UF,Y0-0.12,v1-pw),[0,0],[1,0],[1,1],[0,1],GRAN,UP,3);
    for(const [v,n] of [[v0+pw,NV],[v1-pw,neg(NV)]])quad(S,P(UF,Y0-0.12,v),P(ud,Y0-0.12,v),P(ud,Y0+3.3,v),P(UF,Y0+3.3,v),[0,0],[1,0],[1,1],[0,1],AO,n,3);
    // Fixed glazing above the sign and the transom of the entrance doors.
    for(let i=0;i<=4;i++){const v=lerp(v0+pw+.04,v1-pw-.04,i/4);
      boxL(S,ug-.095,ug,v-.035,v+.035,Y0+4.5,YA-.2,[.64,.68,.65],3);}
    for(const y of [Y0+5.48,Y0+6.55])boxL(S,ug-.078,ug,v0+pw,v1-pw,y-.035,y+.035,[.64,.68,.65],3);
    boxL(S,ud-.08,ud,v0+pw,v1-pw,Y0+2.40,Y0+2.49,[.32,.36,.37],3);
    // 문틀(어두운 세로 띠 4개)
    for(let i=0;i<=4;i++){const v=lerp(v0+pw+0.05,v1-pw-0.05,i/4);boxL(S,ud-0.08,ud,v-0.05,v+0.05,Y0-0.1,Y0+3.3,[0.25,0.27,0.28],3);}
    // 윗면
    quad(S,P(UF,YT,v0),P(uA,YT,v0),P(uB,YT,v1),P(UF,YT,v1),[0,0],[1,0],[1,1],[0,1],CAP,UP,3);
    // 현판 글자
    const sa=v1-pw-0.35,sb=v0+pw+0.35,sh=(sa-sb)*192/1024,yc=Y0+3.9,us=UF-0.03;
    quad(SG,P(us,yc-sh/2,sa),P(us,yc-sh/2,sb),P(us,yc+sh/2,sb),P(us,yc+sh/2,sa),[0,0],[1,0],[1,1],[0,1],WH,F);
    API._ent={UF:+UF.toFixed(2),v0,v1};}
  /* 3. 3층 상자: 곡면에서 6m 물러남, 석재 + 넓은 창(앞), 좁은 창(나머지) */
  const eA=loc[iE],eB=loc[iNE];const uE=v=>lerp(eA[0],eB[0],(v-eA[1])/(eB[1]-eA[1]))-1.5;
  const V2A=Math.max(VA,0)+1.2,V2B=27;
  const poly2=[];for(let i=0;i<=12;i++){const v=lerp(V2B,V2A,i/12);poly2.push([arcU(v)+6,v]);}poly2.push([uE(V2A),V2A],[uE(V2B),V2B]);
  prism(poly2,i=>i<12?[{y0:YA,y1:YBP,wk:4}]:[{y0:YA,y1:YBP,wk:1}],YB+0.05,YBP,{runKey:i=>i<12?"arc":"e"+i,seed:0.55});
  /* 4. 4층 옥상 높이 유리창 띠 상자 + 계단실 탑 */
  const poly3=[[12,21],[12,4],[27,4],[27,21]];
  prism(poly3,()=>[{y0:YB,y1:YB+0.45,wk:0},{y0:YB+0.45,y1:YC-0.1,g:1},{y0:YC-0.1,y1:YCP,wk:0}],YC+0.05,YCP,{seed:0.7});
  {const tw=[[25.4,26.4],[25.4,21.4],[28.9,21.4],[28.9,26.4]];prism(tw,()=>[{y0:YB,y1:YCP+1.1,wk:0}],YCP+1.1,null,{seed:0.8,roofCol:CAP});
    const ut=25.37;quad(GZ,P(ut,YB+0.6,23.3),P(ut,YB+0.6,24.5),P(ut,YCP+0.4,24.5),P(ut,YCP+0.4,23.3),gUV(0,YB+0.6),gUV(1.2,YB+0.6),gUV(1.2,YCP+0.4),gUV(0,YCP+0.4),WH,neg(NU));}
  /* 5. 옥상 설비(저층부 북쪽 지붕, 3층 지붕) */
  for(let i=0;i<4;i++){const u=12.5+i*2.2;boxL(S,u,u+1.4,30.2,32.0,YA+0.05,YA+1.0,KIT,3);}
  boxL(S,14,19.5,33.0,34.4,YA+0.05,YA+0.5,[0.6,0.61,0.6],3);
  boxL(S,8,10.5,9,13,YB+0.05,YB+1.3,KIT,3);boxL(S,8,10.5,15,17.5,YB+0.05,YB+0.9,KIT,3);
  boxL(S,15,20,8,10,YC+0.05,YC+0.7,KIT,3);

  /* 6. 앞 광장(아래 광장 + 넓은 화강석 계단 + 위 테라스), 화단 담, 회양목, 가로등 기둥, 나무 줄기 */
  const UMIN=-15,VMIN=-6,VMAX=44,SV0=8.6,SV1=12.5,RUN=(SV1-SV0)/NST,UMAXS=1.5,UMAXN=B0[0]+6.8;
  const entPoly=[[UF,ENT.v0],[UF,ENT.v1],[arcU(ENT.v1)+0.4,ENT.v1],[arcU(ENT.v0)+0.4,ENT.v0]];
  const inBldL=(u,v)=>pip(u,v,polyL)||pip(u,v,entPoly);
  const IB=window.IBKCenter&&IBKCenter.frame;const ibkPave=(x,z)=>{if(!IB)return false;const dx=x-IB.O[0],dz=z-IB.O[1];const u=dx*IB.EU[0]+dz*IB.EU[1],v=dx*IB.EV[0]+dz*IB.EV[1];return u>-8&&u<IB.L+7.5&&v>-12&&v<IB.D+2;};
  const otherB=(x,z)=>{const o=G.buildingAt&&G.buildingAt(x,z,0);return !!o&&o!==b;};
  const carRoad=(x,z)=>{try{return !!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z,false));}catch(e){return false;}};
  const zoneBox=(u,v,pd)=>{pd=pd||0;if(u<UMIN-pd||v<VMIN-pd||v>VMAX+pd)return false;if(v<-0.5&&u>UMAXS+pd)return false;if(v>VB-0.2&&u>UMAXN+pd)return false;if(v>=-0.5&&v<=VB-0.2&&u>arcU(v)+8)return false;return true;};
  const designY=(u,v)=>v<=SV0?YP2:v<SV1?YP1+RISE*Math.min(NST,Math.floor((SV1-v)/RUN)+1):YP1-Math.max(0,v-34)*0.16;
  const sY=(u,v)=>Math.max(designY(u,v),gL(u,v)+0.06);
  let skipIbk=0,skipOther=0,skipRoad=0;const skipCell=(u,v)=>{const w=W2(u,v);if(ibkPave(w[0],w[1])){skipIbk++;return true;}if(otherB(w[0],w[1])){skipOther++;return true;}if(carRoad(w[0],w[1])){skipRoad++;return true;}return false;};
  const pu=(u,v)=>[u/4,v/4];
  const cellRow=(va,vb)=>{const m=Math.max(1,Math.round((vb-va)/1));for(let j=0;j<m;j++){const v0=lerp(va,vb,j/m),v1=lerp(va,vb,(j+1)/m);
      for(let u0=UMIN;u0<UMAXN-1e-6;u0+=1){const u1=u0+1,uc=u0+0.5,vc=(v0+v1)/2;if(!zoneBox(uc,vc))continue;
        const allIn=inBldL(uc,vc)&&inBldL(u0,v0)&&inBldL(u1,v0)&&inBldL(u0,v1)&&inBldL(u1,v1);if(allIn)continue;if(skipCell(uc,vc))continue;
        const ya=sY(u0,v0),yb=sY(u1,v0),yc=sY(u1,v1),yd=sY(u0,v1);
        quad(PZ,P(u0,ya,v0),P(u1,yb,v0),P(u1,yc,v1),P(u0,yd,v1),pu(u0,v0),pu(u1,v0),pu(u1,v1),pu(u0,v1),WH,UP);}}};
  cellRow(VMIN,SV0);cellRow(SV1,VMAX);
  // 계단: 디딤판 + 챌판(아래 광장 쪽 +v 를 봄)
  {const RIS=[0.7,0.69,0.66];for(let k=0;k<NST;k++){const va=SV1-(k+1)*RUN,vb=SV1-k*RUN,yt=YP1+(k+1)*RISE,yl=YP1+k*RISE;
      for(let u0=UMIN;u0<UMAXN;u0+=1){const u1=u0+1,uc=u0+0.5;if(uc>arcU(vb)+0.9)break;if(skipCell(uc,(va+vb)/2))continue;
        const ta=Math.max(yt,gL(u0,va)+0.06),tb=Math.max(yt,gL(u1,va)+0.06),tc=Math.max(yt,gL(u1,vb)+0.06),td=Math.max(yt,gL(u0,vb)+0.06);
        quad(PZ,P(u0,ta,va),P(u1,tb,va),P(u1,tc,vb),P(u0,td,vb),pu(u0,va),pu(u1,va),pu(u1,vb),pu(u0,vb),k%2?WH:[0.95,0.95,0.94],UP);
        const la=Math.min(Math.max(yl,gL(u0,vb)+0.06),td),lb=Math.min(Math.max(yl,gL(u1,vb)+0.06),tc);if(Math.max(td-la,tc-lb)>0.01)
          quad(PZ,P(u0,la-0.02,vb),P(u1,lb-0.02,vb),P(u1,tc,vb),P(u0,td,vb),[u0/4,la/4],[u1/4,lb/4],[u1/4,tc/4],[u0/4,td/4],RIS,NV);}}}
  // 가장자리 옹벽(광장이 지면보다 뜬 곳)
  const edgeW=(ua,va,ub,vb,n)=>{const L=Math.hypot(ub-ua,vb-va),m=Math.max(1,Math.ceil(L/1));
    for(let i=0;i<m;i++){const u0=lerp(ua,ub,i/m),v0=lerp(va,vb,i/m),u1=lerp(ua,ub,(i+1)/m),v1=lerp(va,vb,(i+1)/m);const um=(u0+u1)/2,vm=(v0+v1)/2;if(!zoneBox(um+n[0]*-0.3,vm+n[1]*-0.3)||inBldL(um,vm))continue;
      const y0=sY(u0,v0),y1=sY(u1,v1),g0=gL(u0,v0)-0.4,g1=gL(u1,v1)-0.4;if(Math.max(y0-g0,y1-g1)<0.55)continue;const w=W2(um,vm);if(skipCell(um,vm))continue;
      const N=[NU[0]*n[0]+NV[0]*n[1],0,NU[2]*n[0]+NV[2]*n[1]];
      quad(PZ,P(u0,g0,v0),P(u1,g1,v1),P(u1,y1+0.12,v1),P(u0,y0+0.12,v0),[(u0+v0)/4,g0/4],[(u1+v1)/4,g1/4],[(u1+v1)/4,(y1+0.12)/4],[(u0+v0)/4,(y0+0.12)/4],GRAN,N);
      const ua2=u0-n[0]*0.3,va2=v0-n[1]*0.3,ub2=u1-n[0]*0.3,vb2=v1-n[1]*0.3;
      quad(PZ,P(u0,y0+0.12,v0),P(u1,y1+0.12,v1),P(ub2,y1+0.12,vb2),P(ua2,y0+0.12,va2),PPLAIN,PPLAIN,PPLAIN,PPLAIN,[0.86,0.85,0.82],UP);}};
  edgeW(UMIN,VMIN,UMIN,VMAX,[-1,0]);edgeW(UMIN,VMAX,UMAXN,VMAX,[0,1]);edgeW(UMIN,VMIN,UMAXS,VMIN,[0,-1]);edgeW(UMAXS,VMIN,UMAXS,-0.5,[1,0]);edgeW(UMAXN,VB-0.2,UMAXN,VMAX,[1,0]);
  // 흰 낮은 화단 담 + 회양목
  const BOX=[0.27,0.42,0.2],BOX2=[0.33,0.5,0.24],WALLW=[0.95,0.95,0.93];
  const beds=[[UMIN+0.2,UMIN+2.6,15,29.5],[UMIN+0.2,UMIN+2.6,32.5,39.5],[-6.6,-4.9,14.5,22],[UMIN+0.2,UMIN+4.2,-5,5.5],[-12,-6.5,41,43.2]];
  const bedsUsed=[];
  for(const [u0,u1,v0,v1] of beds){const c=W2((u0+u1)/2,(v0+v1)/2);if(ibkPave(c[0],c[1])||otherB(c[0],c[1]))continue;bedsUsed.push([u0,u1,v0,v1]);
    let ymax=-1e9,ymin=1e9;for(const [u,v] of [[u0,v0],[u1,v0],[u0,v1],[u1,v1],[(u0+u1)/2,(v0+v1)/2]]){ymax=Math.max(ymax,sY(u,v));ymin=Math.min(ymin,gL(u,v));}
    const yt=ymax+0.55,yb=ymin-0.3,t=0.22;
    boxL(PZ,u0,u1,v0,v0+t,yb,yt,WALLW,0,PPLAIN);boxL(PZ,u0,u1,v1-t,v1,yb,yt,WALLW,0,PPLAIN);boxL(PZ,u0,u0+t,v0+t,v1-t,yb,yt,WALLW,0,PPLAIN);boxL(PZ,u1-t,u1,v0+t,v1-t,yb,yt,WALLW,0,PPLAIN);
    quad(PZ,P(u0+t,yt-0.08,v0+t),P(u1-t,yt-0.08,v0+t),P(u1-t,yt-0.08,v1-t),P(u0+t,yt-0.08,v1-t),PPLAIN,PPLAIN,PPLAIN,PPLAIN,[0.3,0.24,0.18],UP);
    // 회양목: 둥글게 다듬은 덩이(낮은 상자 두 겹)를 1.1m 간격으로
    const nu=Math.max(1,Math.round((u1-u0-2*t)/1.1)),nv=Math.max(1,Math.round((v1-v0-2*t)/1.1));sd=Math.floor((u0+v0)*100)+9999;
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const ua=lerp(u0+t,u1-t,i/nu)+0.04,ub=lerp(u0+t,u1-t,(i+1)/nu)-0.04,va=lerp(v0+t,v1-t,j/nv)+0.04,vb=lerp(v0+t,v1-t,(j+1)/nv)-0.04;const h=0.38+rnd()*0.18;
      boxL(PZ,ua,ub,va,vb,yt-0.1,yt+h,rnd()<0.5?BOX:BOX2,0,PPLAIN);boxL(PZ,ua+0.12,ub-0.12,va+0.12,vb-0.12,yt+h-0.02,yt+h+0.14,BOX2,0,PPLAIN);}}
  /* 가로등: 검은 기둥(광장 메시) + 둥근 구형 갓(등 메시) */
  const LAMPS=[[-13.8,13.8],[-13.8,23],[-13.8,31.5],[-13.8,40.6],[-5.8,43.2],[-13.8,-4.6],[-4.6,-4.6],[-6.2,25.2]];const lampTop=[];
  const POLE=[0.2,0.21,0.22];
  for(const [u,v] of LAMPS){const w=W2(u,v);if(ibkPave(w[0],w[1])||otherB(w[0],w[1])||inBldL(u,v)||carRoad(w[0],w[1]))continue;const y=sY(u,v);
    boxL(PZ,u-0.16,u+0.16,v-0.16,v+0.16,y-0.1,y+0.45,POLE,0,PPLAIN);boxL(PZ,u-0.07,u+0.07,v-0.07,v+0.07,y+0.45,y+3.55,POLE,0,PPLAIN);boxL(PZ,u-0.11,u+0.11,v-0.11,v+0.11,y+3.55,y+3.7,POLE,0,PPLAIN);
    lampTop.push(P(u,y+3.98,v));}
  /* 낙엽수: 겨울에도 보이는 가지는 광장 메시, 수관은 사진 인스턴스 */
  const TREES=[[-18.5,6],[-18.5,24],[-18,37],[-13.2,0.3],[-9,46.2],[36,8],[36.5,21],[17,-5.5]];const crowns=[];
  const BARK=[0.33,0.29,0.25];
  const beam=(p0,p1,w)=>{const d=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],L=Math.hypot(d[0],d[1],d[2])||1;const dn=[d[0]/L,d[1]/L,d[2]/L];
    let a=Math.abs(dn[1])<0.9?[0,1,0]:[1,0,0];let x=[dn[1]*a[2]-dn[2]*a[1],dn[2]*a[0]-dn[0]*a[2],dn[0]*a[1]-dn[1]*a[0]];const xl=Math.hypot(...x);x=x.map(q=>q/xl);const z=[dn[1]*x[2]-dn[2]*x[1],dn[2]*x[0]-dn[0]*x[2],dn[0]*x[1]-dn[1]*x[0]];
    const h=w/2,cs=[[h,h],[-h,h],[-h,-h],[h,-h]];const at=(p,c,s)=>[p[0]+(x[0]*c[0]+z[0]*c[1])*s,p[1]+(x[1]*c[0]+z[1]*c[1])*s,p[2]+(x[2]*c[0]+z[2]*c[1])*s];
    for(let i=0;i<4;i++){const c0=cs[i],c1=cs[(i+1)%4];const nm=[(x[0]*(c0[0]+c1[0])+z[0]*(c0[1]+c1[1])),(x[1]*(c0[0]+c1[0])+z[1]*(c0[1]+c1[1])),(x[2]*(c0[0]+c1[0])+z[2]*(c0[1]+c1[1]))];
      quad(PZ,at(p0,c0,1),at(p0,c1,1),at(p1,c1,0.6),at(p1,c0,0.6),PPLAIN,PPLAIN,PPLAIN,PPLAIN,BARK,nm);}};
  sd=6767;let nTree=0;
  for(const [u,v] of TREES){const w=W2(u,v);if(ibkPave(w[0],w[1])||otherB(w[0],w[1])||inBldL(u,v)||carRoad(w[0],w[1]))continue;
    const inPlaza=zoneBox(u,v)&&!bedsUsed.some(q=>u>q[0]&&u<q[1]&&v>q[2]&&v<q[3]);const y=(zoneBox(u,v)?sY(u,v):gL(u,v))+(bedsUsed.some(q=>u>q[0]&&u<q[1]&&v>q[2]&&v<q[3])?0.4:0);
    if(inPlaza){boxL(PZ,u-0.7,u+0.7,v-0.7,v+0.7,y-0.05,y+0.03,[0.42,0.42,0.42],0,PPLAIN);}// 나무 보호 덮개
    const H=2.6+rnd()*0.8,top=[w[0]+(rnd()-0.5)*0.4,y+H,w[1]+(rnd()-0.5)*0.4];beam([w[0],y-0.3,w[1]],top,0.34);
    const nb=5,ph=rnd()*6.28;for(let i=0;i<nb;i++){const a=ph+i*6.28/nb+(rnd()-0.5)*0.5,el=0.85+rnd()*0.4,len=3.0+rnd()*1.4;
      const e=[top[0]+Math.cos(a)*Math.cos(el)*len,top[1]+Math.sin(el)*len,top[2]+Math.sin(a)*Math.cos(el)*len];beam(top,e,0.16);
      for(let j=0;j<2;j++){const t=0.55+rnd()*0.3,s0=[lerp(top[0],e[0],t),lerp(top[1],e[1],t),lerp(top[2],e[2],t)],a2=a+(j?0.7:-0.7)+(rnd()-0.5)*0.4,l2=1.4+rnd()*1.0;
        beam(s0,[s0[0]+Math.cos(a2)*l2*0.7,s0[1]+l2*0.75,s0[2]+Math.sin(a2)*l2*0.7],0.07);}
    }
    crowns.push({x:top[0],y:top[1]+2.85,z:top[2],yaw:ph,width:5.5+rnd(),height:4.9});nTree++;}

  // The western road photograph shows staggered clipped shrubs on the lawn
  // between the plaza steps and the sidewalk. Reuse the existing foliage batch.
  for(const [j,[x,z]] of [[-162,-174],[-159.7,-171.9],[-157.4,-169.8],[-155,-167.7],[-152.6,-165.7],[-149.9,-163.9],[-146.2,-161.7],[-144.3,-159.4],[-157.8,-174.2],[-153.4,-170.9],[-148.6,-167.3],[-170.1,-160.7],[-167.4,-158.2],[-164.8,-155.8],[-162.7,-153.6],[-159.9,-151.1]].entries()){
    if(ibkPave(x,z)||otherB(x,z)||carRoad(x,z))continue;
    crowns.push({x,z,y:gh(x,z)+.68,height:1.37+(j%2)*.19,width:2.12+(j%3)*.28,yaw:j*1.34,color:0xabbf8c});
  }

  /* 재질 */
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const STM=new T.MeshLambertMaterial({color:"#ffffff",map:stoneTex(),vertexColors:true});patchStone(STM);
  const GLM=new T.MeshStandardMaterial({color:"#ffffff",map:glassTex(false),emissive:"#ffd9a0",emissiveMap:glassTex(true),emissiveIntensity:0,
    roughness:0.14,metalness:env()?0.35:0,envMap:env(),envMapIntensity:1});
  addEventListener("gwanak:env",e=>{const m=e&&e.detail&&e.detail.envMap;if(m){GLM.envMap=m;GLM.metalness=0.35;GLM.needsUpdate=true;}});
  const PZM=new T.MeshLambertMaterial({color:"#ffffff",map:paveTex(),vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const SGT=signTex();const SGM=new T.MeshLambertMaterial({map:SGT,transparent:true,alphaTest:0.4,emissive:"#fff1d0",emissiveMap:SGT,emissiveIntensity:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  /* 본체 = b.mesh 재사용 */
  const body=geoOf([S,GZ],true);const m=b.mesh;if(m.geometry)m.geometry.dispose();m.geometry=body;m.material=[STM,GLM];
  m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=true;m.receiveShadow=true;m.userData.dure=1;
  const grp=new T.Group();grp.name="dure";G.scene.add(grp);
  const plaza=new T.Mesh(geoOf([PZ]),PZM);plaza.name="dure-plaza";plaza.receiveShadow=true;plaza.castShadow=!LOW;
  const sign=new T.Mesh(geoOf([SG]),SGM);sign.name="dure-sign";
  const lg=new T.SphereGeometry(.3,8,5);
  const LMM=new T.MeshLambertMaterial({color:"#fbfbf9",emissive:"#fff0cc",emissiveIntensity:0});
  const lamps=new T.InstancedMesh(lg,LMM,lampTop.length);
  lamps.name="dure-lamps";lamps.castShadow=!LOW;
  const transform=new T.Object3D();
  lampTop.forEach(([x,y,z],i)=>{transform.position.set(x,y,z);transform.updateMatrix();lamps.setMatrixAt(i,transform.matrix);});
  const leaves=WoodlandTrees.instances("broad",crowns,true);
  leaves.name="dure-crowns";leaves.castShadow=!LOW;leaves.receiveShadow=true;
  const SEAC={spring:[[0.55,0.75,0.35],[0.62,0.8,0.4]],summer:[[0.3,0.5,0.2],[0.36,0.56,0.24]],autumn:[[0.85,0.52,0.18],[0.78,0.36,0.14]],winter:null};
  const season=()=>{const s=document.body&&document.body.dataset.season;if(s&&s in SEAC)return s;try{if(window.ASSETS&&ASSETS.season&&ASSETS.season.cur in SEAC)return ASSETS.season.cur;}catch(e){}return "spring";};
  let seaNow="";const applySeason=()=>{const s=season();if(s===seaNow)return;seaNow=s;const cs=SEAC[s];
    leaves.count=cs?crowns.length:0;
    if(cs){const color=new T.Color();for(let i=0;i<crowns.length;i++){
      leaves.setColorAt(i,WoodlandTrees.tint(color.fromArray(cs[i%cs.length])));
    }if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true;}
  };
  applySeason();
  grp.add(plaza,sign,lamps,leaves);

  /* 걷는 높이, 포장된 곳 */
  const inZoneW=(x,z,pd)=>{const q=L2(x,z);return zoneBox(q[0],q[1],pd)&&!inBldL(q[0],q[1]);};
  const surf=(x,z)=>{const q=L2(x,z);if(!zoneBox(q[0],q[1])||inBldL(q[0],q[1]))return null;return sY(q[0],q[1]);};
  API.surf=surf;
  if(window.Roads&&Roads.lift&&!Roads.lift._dure){const orig=Roads.lift;const f=function(x,z){const s=surf(x,z);if(s==null)return orig.apply(this,arguments);return s-G.hAt(x,z);};f._dure=1;Roads.lift=f;}
  if(window.Roads&&Roads.blocked&&!Roads.blocked._dure){const orig=Roads.blocked;const f=function(x,z,pad){if(inZoneW(x,z,pad||0))return true;return orig.apply(this,arguments);};f._dure=1;Roads.blocked=f;}

  /* 높이 정보, 이름표 */
  const TOP=YCP+1.1;b.fl=4;b.floorSource="서울시 건축물대장 표제부, 지상4층 지하1층";b.top=YCP;b.H=YCP-b.ground;if(b.labelS)b.labelS.position.y=TOP+5;
  b.bld={roofY:YB+0.05,wallTop:YB,floorH:FH,anchor:Y0};
  const CX=b.c[0],CZ=b.c[1],FARV=MOBILE?450:700;
  API.frame={O,EU:eu,EV:ev,Y0,YP1,YP2};API.P=P;API.local=L2;API.meshes={body:m,plaza,sign,lamps,group:grp};
  API.stats={modeledOpenings,low:LOW,Y0:+Y0.toFixed(2),YP1:+YP1.toFixed(2),YP2:+YP2.toFixed(2),top:+YCP.toFixed(2),arc:API._arc,ent:API._ent,lamps:lampTop.length,trees:nTree,beds:bedsUsed.length,
    skip:{ibk:skipIbk,other:skipOther,road:skipRoad},tris:{body:body.index.count/3,frames:0,plaza:PZ.p.length/9,sign:SG.p.length/9,lamps:lg.index.count/3*lampTop.length,crowns:leaves.geometry.index.count/3*crowns.length},far:FARV,draws:5};
  /* 밤 세기: NightLights 가 있으면 따르고 없으면 buildings.js 기준 */
  const night=()=>(G.MATS?.brick?.[1]?.emissiveIntensity||0)*(window.NightLights?.level?.('general',.6)??1);
  const showFrames=BuildingGeometry.nearObject("Dure/frames/67",m,b,G.camera,MOBILE?85:145,function*(){
    const a=Acc();
    for(let i=0;i<galleryFrames.length;i++){
      const [opening,emit]=galleryFrames[i];
      FacadeOpening.write((kind,p,n)=>emit(a,kind,p,n),opening,"frame");
      if(i%6===5)yield;
    }
    const mesh=new T.Mesh(geoOf([a],true),STM);mesh.name="dure-gallery-frames";mesh.castShadow=mesh.receiveShadow=true;
    API.stats.tris.frames=mesh.geometry.index.count/3;
    galleryFrames.length=0;return mesh;
  });
  const tick=()=>{try{const c=G.camera.position,d=Math.hypot(c.x-CX,c.z-CZ);const on=m.visible&&!b.collapsed,nearV=d<FARV;
    plaza.visible=nearV;sign.visible=lamps.visible=leaves.visible=on&&nearV;
    const e=night(),k=clamp(e/0.8,0,1);UNI.uNight.value=e*1.1;GLM.emissiveIntensity=e*0.9;GLM.envMapIntensity=0.35+0.8*(1-k);SGM.emissiveIntensity=k*0.5;LMM.emissiveIntensity=k*1.3;
    const re=window.Render&&Render.envMap;if(re&&GLM.envMap!==re){GLM.envMap=re;GLM.metalness=0.35;GLM.needsUpdate=true;}
    applySeason();
    API.stats.draws=(showFrames()?1:0)+(m.visible?2:0)+(plaza.visible?1:0)+(sign.visible?1:0)+(lamps.visible?1:0)+(leaves.visible&&leaves.count?1:0);}catch(err){}};
  tick();setInterval(tick,300);
  try{const NL=window.NightLights;if(NL&&typeof NL.register==="function")NL.register("dure",{mats:[STM,GLM,SGM,LMM]});}catch(e){}
  API.ready=true;console.log("[DURE]",JSON.stringify(API.stats));
}

/* ───────── 시작: buildings.js 가 이 건물을 건너뛰므로 순서 무관. 지면 높이는 Roads 준비 뒤가 정확(64동 다음에 지어 포장 겹침 검사) ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("DURE",f,{dong:"67"}):f)(()=>{try{build();}catch(e){console.warn("[DURE]",e);API.error=String(e&&e.stack||e);}});
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;setTimeout(go,0);}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
