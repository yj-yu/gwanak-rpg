/* 자연과학대학 500동 단지 (b500.js) — 절차 모델, 2026-11-29
   campus.json 의 500 '대학원연구동(2단계)'과 꼭짓점을 나누는 이름 없는 자연과학대학 외곽선들(502 날개, 남쪽 날개, 동쪽 긴 동, 북쪽 동)을
   한 단지로 묶어 다시 짓는다. 묶음은 '동 번호가 없거나 500~509'인 외곽선 중 꼭짓점이 0.6m 안에서 겹치는 것을 따라가며 찾는다.
   - 근거: 사용자 사진 3장(위에서 본 전경, 'SCIENCE 자연과학대학' 입구, 측면과 캐노피). 참고만 하고 텍스처로 쓰지 않음(모두 캔버스 절차 생성, Higgsfield 0).
     서울대 2009년 공식 보도와 전경 사진: 2007년 준공, 4개 건물 연결, 지상 6층·지하 2층.
     https://www.snu.ac.kr/snunow/snu_story?bbsidx=75745&md=v
   - 배치: 대지·도로 윤곽과 항공사진의 동측 회랑을 대조했다. 촬영 방위와 노대·창의 정확한 치수는 미상이다.
   - 형태: 붉은 벽돌 + 가로 띠창(흰 창틀, 흰 창대) 외벽, 흰 파라펫과 내민 처마, 옥상 흰 펜트하우스와 실외기, 날개 서쪽 끝과
     동쪽 이음부의 사선 지붕 유리 계단실, 북쪽 날개 모서리의 둥근 기둥 콘크리트 입구 캐노피, 길 쪽 2층 띠창 회랑(1층 필로티, 기운 흰 살)과 북쪽 유리 아트리움,
     'SCIENCE 자연과학대학' 사인 벽, 붉은 벽돌 포장 광장, 원형 화단과 소나무, 은행나무, 북쪽 포장 마당과 목재 루버.
   - 높이: 날개와 북쪽 동은 가장 낮은 지면 + 6개 층(3.9m) + 1.2m, 동쪽은 저층 회랑을 지면 단차에 맞추고 동 번호 500은 공식 층수로 표시한다.
   - 그리기 호출 최대 7: 본체(벽돌과 흰 마감) 2, 유리 계단실 1, 기둥과 나무줄기 1, 광장과 회랑 1, 사인 1, 가로수 수관 1.
     묶음의 다른 동 b.mesh 는 보이지 않는 재질(클릭, 카드용).
     700m(휴대폰 450m) 안에서는 하나도 숨기지 않고, 그 밖에서만 바닥, 기둥, 사인을 숨긴다.
   - 충돌, 길찾기 외곽 b.p 는 그대로. 광장과 북쪽 마당, 회랑은 Roads.blocked에서 포장된 곳으로 처리한다.
   - ?b500=0 이면 끔(buildings.js 일반 생성으로 돌아감).
   API: window.B500 = { ready, off, owns(b), members, stats, court, plaza } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.B500={ready:false,off:QS.get("b500")==="0",stats:{},members:null,owns:()=>false};
if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const FH=3.9,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
let sd=500;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 묶음 찾기 ───────── */
function cluster(B){const root=B.find(o=>o.dong==="500");const S=new Set();if(!root)return S;S.add(root);
  const ok=o=>!o.dong||/^50\d$/.test(o.dong);const near=(a,b)=>a.p.some(p=>b.p.some(q=>Math.abs(p[0]-q[0])<0.6&&Math.abs(p[1]-q[1])<0.6));
  let grew=true;while(grew){grew=false;for(const o of B){if(S.has(o)||!ok(o)||!o.p)continue;for(const s of S){if(near(o,s)){S.add(o);grew=true;break;}}}}
  return S;}
API.owns=b=>{if(!API.members){const G=window.__g;if(!G||!G.B)return false;API.members=cluster(G.B);}return API.members.has(b);};

/* ───────── 절차 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb!==false)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
// 벽돌 + 띠창: 512x384 = 가로 12m(3m 칸 4개) x 세로 2개 층(7.8m). 창대 0.9m, 창 위 2.75m, 창 폭 2.4m(벽돌 기둥 0.6m)
const WTEX={w:12,h:2*FH};
function wallTex(){const [c,g]=cv(512,384),[e,ge]=cv(512,384),[r,gr]=cv(512,384);sd=501;
  g.fillStyle="#b7a698";g.fillRect(0,0,512,384);
  for(let row=0;row<96;row++){const y=row*4,off=(row%2)*4;for(let x=-off;x<512;x+=8){const k=rnd();
      const R=146+rnd()*30,Gc=64+rnd()*18,Bc=50+rnd()*14,d=k<0.08?0.8:k>0.95?1.12:1;g.fillStyle=`rgb(${R*d|0},${Gc*d|0},${Bc*d|0})`;g.fillRect(x+0.5,y+0.5,7,3);}}
  for(let i=0;i<2500;i++){g.fillStyle=`rgba(${rnd()<0.5?"40,20,15":"255,235,220"},${rnd()*0.06})`;g.fillRect(rnd()*512,rnd()*384,1+rnd()*2,1);}
  ge.fillStyle="#000";ge.fillRect(0,0,512,384);gr.fillStyle="rgb(0,235,0)";gr.fillRect(0,0,512,384);
  const px=192/FH;
  for(let f=0;f<2;f++){const yb=384-f*192;const y0=yb-2.75*px,y1=yb-0.9*px,h=y1-y0;
    for(let k=0;k<4;k++){const x0=k*128+13,w=102;
      g.fillStyle="#d8d3ca";g.fillRect(x0-4,y0-7,w+8,5);// 창 위 인방
      g.fillStyle="#f3f2ee";g.fillRect(x0-4,y0-3,w+8,h+6);
      const gd=g.createLinearGradient(x0,y0,x0+w*0.6,y1);gd.addColorStop(0,"#9fb4bf");gd.addColorStop(0.45,"#5f7682");gd.addColorStop(1,"#3e4f59");g.fillStyle=gd;g.fillRect(x0,y0,w,h);
      g.fillStyle="rgba(230,240,245,0.18)";g.fillRect(x0+6,y0+2,10,h-4);
      g.fillStyle="#f3f2ee";g.fillRect(x0+w/2-1.5,y0,3,h);g.fillRect(x0+w/4-1,y0+h*0.3,2,h*0.7);g.fillRect(x0+3*w/4-1,y0+h*0.3,2,h*0.7);g.fillRect(x0,y0+h*0.3-1,w,2);
      g.fillStyle="#ebe8e1";g.fillRect(x0-7,y1+2,w+14,5);g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(x0-7,y1+7,w+14,2);// 창대
      // 밤 불빛: 창 전체를 켜 그려 두고 NightLights 가 칸마다 끈다
      ge.fillStyle=f?"#fff3dc":"#ffe9c4";ge.fillRect(x0+2,y0+2,w-4,h-4);ge.fillStyle="#000";ge.fillRect(x0+w/2-1.5,y0,3,h);
      gr.fillStyle="rgb(0,40,140)";gr.fillRect(x0,y0,w,h);}}
  const m=tx(c),em=tx(e),rm=tx(r,false);return {m,em,rm};}
// 유리 계단실: 256x256 = 6m x 7.8m(2개 층). 1.5m 멀리언, 1.3m 가로살, 층 슬래브 띠, 안쪽 계단 사선
function glassTex(){const [c,g]=cv(256,256),[e,ge]=cv(256,256);sd=502;
  const gd=g.createLinearGradient(0,0,256,256);gd.addColorStop(0,"#a9c3c9");gd.addColorStop(0.5,"#6f8f99");gd.addColorStop(1,"#557480");g.fillStyle=gd;g.fillRect(0,0,256,256);
  ge.fillStyle="#000";ge.fillRect(0,0,256,256);
  for(let f=0;f<2;f++){const y=f*128;g.strokeStyle="rgba(235,240,240,0.35)";g.lineWidth=3;g.beginPath();g.moveTo(20,y+118);g.lineTo(236,y+20);g.stroke();
    ge.fillStyle="rgba(255,240,210,0.85)";ge.fillRect(4,y+12,248,100);}
  g.fillStyle="#e9ecec";for(let x=0;x<=256;x+=64){g.fillRect(x-2,0,4,256);}for(let y=0;y<256;y+=42.67){g.fillRect(0,y-1.5,256,3);}
  g.fillStyle="#3c4448";g.fillRect(0,0,256,7);g.fillRect(0,128,256,7);ge.fillStyle="#000";ge.fillRect(0,0,256,10);ge.fillRect(0,126,256,10);
  return {m:tx(c),em:tx(e)};}
// 바닥: 128px = 1.6m 붉은 벽돌 포장(0.2x0.1m). (8,4) 벽돌은 밝은 회색 = 무늬 없는 면(정점색만)용
const PV_PLAIN=[8/128,4/128];
function paveTex(){const [c,g]=cv(128,128);sd=503;g.fillStyle="#7e6a60";g.fillRect(0,0,128,128);
  for(let r=0;r<16;r++)for(let q=-1;q<9;q++){const x=q*16+(r%2?8:0),y=r*8,k=rnd();const R=168+rnd()*30,Gc=88+rnd()*22,Bc=70+rnd()*16,d=k<0.12?0.82:1;
    g.fillStyle=`rgb(${R*d|0},${Gc*d|0},${Bc*d|0})`;g.fillRect(x+1,y+1,14,6);}
  g.fillStyle="rgb(183,99,78)";g.fillRect(1,1,14,6);
  const t=tx(c);t.flipY=false;return t;}
// 사인과 펜스 철망: 1024x512. 위 0~300px = 'SCIENCE 자연과학대학' 판, 아래 왼쪽 192x192 = 철망 무늬(알파)
function signTex(){const [c,g]=cv(1024,512);g.clearRect(0,0,1024,512);
  g.fillStyle="#fbfbfa";g.fillRect(0,0,1024,300);g.fillStyle="#d0d2d4";g.fillRect(0,288,1024,12);
  g.textAlign="center";g.textBaseline="middle";
  const fit=(s,font,col,y,maxW)=>{g.font=font;g.fillStyle=col;SignLettering.line(g,s,512,y,maxW,(6.6/1.9)/(1024/300));};
  fit("SCIENCE","900 150px 'Noto Sans','Helvetica Neue',Arial,sans-serif","#1f4f9e",120,900);
  fit("자연과학대학","700 64px 'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif","#24324a",238,520);
  g.strokeStyle="#4a5a52";g.lineWidth=2.2;const s=16;
  for(let i=-12;i<24;i++){g.beginPath();g.moveTo(i*s,320);g.lineTo(i*s+192,512);g.stroke();g.beginPath();g.moveTo(i*s+192,320);g.lineTo(i*s,512);g.stroke();}
  g.clearRect(192,300,832,212);g.clearRect(0,300,1024,20);
  g.fillStyle="#e9eae8";g.fillRect(208,328,810,174);
  const bladeAspect=((2*FH+.11)/1.78)/((1024*.77)/(512*.30));
  g.textAlign="center";g.fillStyle="#263f83";g.font="700 129px Arial,sans-serif";SignLettering.line(g,"SCIENCE",609,392,764,bladeAspect);
  g.font="600 27px 'Apple SD Gothic Neo',sans-serif";SignLettering.line(g,"자 연 과 학 대 학",613,474,764,bladeAspect);
  const t=tx(c);t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return t;}

/* ───────── 지오메트리 누적기(면마다 바깥 법선으로 감음, FrontSide) ───────── */
function Acc(){return {p:[],u:[],c:[]};}
function tri(A,a,b,c,ua,ub,uc,k,n){if(n){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const x=e1[1]*e2[2]-e1[2]*e2[1],y=e1[2]*e2[0]-e1[0]*e2[2],z=e1[0]*e2[1]-e1[1]*e2[0];if(x*n[0]+y*n[1]+z*n[2]<0){let t=b;b=c;c=t;t=ub;ub=uc;uc=t;}}
  A.p.push(...a,...b,...c);A.u.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1]);for(let i=0;i<3;i++)A.c.push(k[0],k[1],k[2]);}
function quad(A,a,b,c,d,ua,ub,uc,ud,k,n){tri(A,a,b,c,ua,ub,uc,k,n);tri(A,a,c,d,ua,uc,ud,k,n);}
const geoOf=parts=>BuildingGeometry.flatParts(parts);
const hex=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
const UP=[0,1,0],DN=[0,-1,0];

/* ───────── 다각형 도우미 ───────── */
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
function clean(P){const o=[];for(const p of P){const l=o[o.length-1];if(!l||Math.hypot(p[0]-l[0],p[1]-l[1])>0.05)o.push([p[0],p[1]]);}
  if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.05)o.pop();return o;}
function area(P){let s=0;for(let i=0,j=P.length-1;i<P.length;j=i++)s+=(P[j][0]*P[i][1]-P[i][0]*P[j][1]);return s/2;}
function obb(P){let best=null;for(let i=0;i<P.length;i++){const a=P[(i+P.length-1)%P.length],b=P[i];const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),ca=Math.cos(ang),sa=Math.sin(ang);
    let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const p of P){const u=p[0]*ca+p[1]*sa,v=-p[0]*sa+p[1]*ca;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
    const ar=(u1-u0)*(v1-v0);if(!best||ar<best.ar)best={ar,ang,L:u1-u0,W:v1-v0,cu:(u0+u1)/2,cv:(v0+v1)/2};}
  if(best.L<best.W){const t=best.L;best.L=best.W;best.W=t;best.ang+=Math.PI/2;const ca=Math.cos(best.ang),sa=Math.sin(best.ang);
    let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const p of P){const u=p[0]*ca+p[1]*sa,v=-p[0]*sa+p[1]*ca;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}best.cu=(u0+u1)/2;best.cv=(v0+v1)/2;}
  let U=[Math.cos(best.ang),Math.sin(best.ang)];if(U[0]<0)U=[-U[0],-U[1]];// u 는 동쪽으로
  let V=[-U[1],U[0]];if(V[1]<0)V=[-V[0],-V[1]];// v 는 남쪽으로
  let cx=0,cz=0;for(const p of P){cx+=p[0];cz+=p[1];}cx/=P.length;cz/=P.length;
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const p of P){const dx=p[0]-cx,dz=p[1]-cz,u=dx*U[0]+dz*U[1],v=dx*V[0]+dz*V[1];u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  const O=[cx+U[0]*(u0+u1)/2+V[0]*(v0+v1)/2,cz+U[1]*(u0+u1)/2+V[1]*(v0+v1)/2];
  return {U,V,O,L:u1-u0,W:v1-v0,w:(u,v)=>[O[0]+U[0]*u+V[0]*v,O[1]+U[1]*u+V[1]*v],l:(x,z)=>{const dx=x-O[0],dz=z-O[1];return [dx*U[0]+dz*U[1],dx*V[0]+dz*V[1]];}};}
// 반평면 자르기(Sutherland–Hodgman): f(p) >= 0 인 쪽만
function clipHalf(P,f){const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],fa=f(a),fb=f(b);
    if(fa>=0)o.push(a);if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return clean(o);}
// 바깥(+d) / 안쪽(-d) 평행 이동. 꺾인 곳은 마이터, 길이는 3d 까지
function offsetPoly(P,d){const s=area(P)>0?1:-1,n=P.length,N=[];
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;N.push([s*(b[1]-a[1])/l,-s*(b[0]-a[0])/l]);}
  // s 부호: area>0(시계 반대, x 오른쪽 z 아래 좌표에서)일 때 (dz,-dx) 가 바깥. 아래에서 한 번 더 확인해 뒤집는다
  const test=()=>{const a=P[0],b=P[1],m=[(a[0]+b[0])/2+N[0][0]*0.05,(a[1]+b[1])/2+N[0][1]*0.05];return !pip(m[0],m[1],P);};
  if(!test())for(const v of N){v[0]=-v[0];v[1]=-v[1];}
  return P.map((p,i)=>{const n1=N[(i+n-1)%n],n2=N[i];let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const dt=1+n1[0]*n2[0]+n1[1]*n2[1];
    if(dt<1e-3){mx=n2[0];mz=n2[1];return [p[0]+mx*d,p[1]+mz*d];}let k=d/dt*1;const L=Math.hypot(mx*k,mz*k);if(L>Math.abs(d)*3){k*=Math.abs(d)*3/L;}return [p[0]+mx*k,p[1]+mz*k];});}

/* ───────── 짓기 ───────── */
let G=null;
function build(){
  if(!API.members)API.members=cluster(G.B);
  const MEM=[...API.members];const root=MEM.find(o=>o.dong==="500");if(!root){console.warn("[B500] 500동 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const LOW=MOBILE||QS.get("gfx")==="low"||!!(window.GFX&&GFX.tier==="low");
  const R=window.Roads,onRoad=(x,z)=>{try{return !!(R&&((R.isRoad&&R.isRoad(x,z))||(R.roadAt&&R.roadAt(x,z))));}catch(e){return false;}};
  const inMem=(x,z,pad)=>{const o=G.buildingAt&&G.buildingAt(x,z,pad||0);return o&&API.members.has(o);};
  const other=(x,z,pad)=>{const o=G.buildingAt&&G.buildingAt(x,z,pad||0);return o&&!API.members.has(o);};

  /* 1. 덩어리: 동서 날개(wing), 동쪽 긴 동 토막(chunk), 그 밖(block) */
  const MASS=[];
  for(const b of MEM){const P=clean(b.p);if(P.length<3)continue;const F=obb(P);
    const ew=Math.abs(F.U[0])>0.8;
    if(F.L/F.W>=2.8){const n=Math.max(1,Math.round(F.L/38));for(let i=0;i<n;i++){const a=-F.L/2+F.L*i/n-(i?0:1),c=-F.L/2+F.L*(i+1)/n+(i===n-1?1:0);
        let Q=clipHalf(P,p=>F.l(p[0],p[1])[0]-a);Q=clipHalf(Q,p=>c-F.l(p[0],p[1])[0]);if(Q.length>=3&&Math.abs(area(Q))>20)MASS.push({b,P:Q,kind:"chunk"});}}
    else MASS.push({b,P,kind:ew&&F.L>45?"wing":"block",F});}
  for(const M of MASS){let mn=1e9,mx=-1e9;const P=M.P;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.max(1,Math.ceil(l/4));
      for(let k=0;k<n;k++){const h=gh(lerp(a[0],c[0],k/n),lerp(a[1],c[1],k/n));mn=Math.min(mn,h);mx=Math.max(mx,h);}}
    M.g0=mn;M.g1=mx;M.top=M.kind==="chunk"?Math.max(mn+5*FH+1.2,mx+2*FH+1.2):mn+6*FH+1.2;M.top=Math.round(M.top*10)/10;
    if(!M.F)M.F=obb(P);}
  const massAt=(x,z,self)=>{for(const M of MASS)if(M!==self&&pip(x,z,M.P))return M;return null;};

  const BR=Acc(),WH=Acc(),GL=Acc(),SI=Acc(),SG=Acc();
  const W=[1,1,1],TRIM=hex("#f1f0ec"),TRIMD=hex("#d6d4ce"),ROOF=hex("#a9aaa6"),KIT=hex("#c9ccce"),KIT2=hex("#8d9294"),BASEC=hex("#8b7f78");

  // The road-side head has a six-storey stair screen and open balconies. Its
  // orientation is inferred from the street/roof footprint; dimensions follow the photo.
  const head=MASS.reduce((a,m)=>m.b.c[1]<a.b.c[1]?m:a);
  // The DEM drops below the east sidewalk at the rear of this wing. Its main
  // lobby meets the street, not the lowest corner of the entire footprint.
  const eastFace=head.P.map((a,i)=>{
    const c=head.P[(i+1)%head.P.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]);
    let nx=(c[1]-a[1])/len,nz=(a[0]-c[0])/len;
    const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2;
    if(pip(x+nx*.2,z+nz*.2,head.P)){nx=-nx;nz=-nz;}
    return {a,c,x,z,nx,nz,len,score:len*Math.max(0,nx)**3};
  }).sort((a,b)=>b.score-a.score)[0];
  const surface=R&&R.surfaceH?R.surfaceH:gh;
  const eastGrade=surface(eastFace.x+eastFace.nx*4,eastFace.z+eastFace.nz*4);
  head.top=Math.max(head.top,eastGrade+6*FH+1.2);
  for(const M of MASS)if(M.kind==="chunk"&&M!==head){
    const east=M.P.reduce((best,p)=>p[0]>best[0]?p:best);
    const grade=surface(east[0]+2,east[1]);
    M.top=Math.max(grade+9.5,M.g1+FH+1.2);
  }
  const PAVE=new Set(),pkey=(x,z)=>Math.floor(x/2)+","+Math.floor(z/2);
  const cols500=[],darkFrame=hex("#465457"),aluminum=hex("#a9b6b5"),stone=hex("#c8c9c5");
  let windows500=0;
  const framesByBuilding=new Map();
  function researchElevation(M,start,end,nx,nz,length,entrance){
    // Local x grows to the viewer's right on the road. The facade is open whenever
    // it is stepped back, with side returns and a ledge at the change of plane.
    let a=start,c=end;
    if((c[0]-a[0])*nz-(c[1]-a[1])*nx<0){a=end;c=start;}
    const u=[(c[0]-a[0])/length,(c[1]-a[1])/length];
    const at=(x,y,z=0)=>[a[0]+u[0]*x+nx*z,y,a[1]+u[1]*x+nz*z];
    const norm=([x,y,z])=>[u[0]*x+nx*z,y,u[1]*x+nz*z];
    const face=(A,points,normal,color,uv)=>quad(A,...points.map(p=>at(...p)),...uv,color,norm(normal));
    const neutral=[[0,0],[1,0],[1,1],[0,1]];
    const panel=(a,b,y0,y1,z,brick,k)=>{
      if(b-a<.002||y1-y0<.002)return;
      const strips=brick?Math.ceil((y1-y0)/.64):1;
      for(let j=0;j<strips;j++){
        const lo=lerp(y0,y1,j/strips),hi=lerp(y0,y1,(j+1)/strips);
        const uv=brick?[[a/12,.014],[b/12,.014],[b/12,.014+(hi-lo)/WTEX.h],[a/12,.014+(hi-lo)/WTEX.h]]:neutral;
        face(brick?BR:WH,[[a,lo,z],[b,lo,z],[b,hi,z],[a,hi,z]],[0,0,1],k,uv);
      }
    };
    const deck=(a,b,back,project,y,rail)=>{
      const r=Math.min(1.15,(b-a)/3),edge=[[a,back],[a,project-r]];
      for(let j=1;j<=6;j++){const theta=Math.PI-j*Math.PI/12;edge.push([a+r+Math.cos(theta)*r,project-r+Math.sin(theta)*r]);}
      for(let j=0;j<=6;j++){const theta=Math.PI/2-j*Math.PI/12;edge.push([b-r+Math.cos(theta)*r,project-r+Math.sin(theta)*r]);}
      edge.push([b,back]);
      const center=[(a+b)/2,(back+project)/2];
      for(let i=0;i<edge.length;i++){
        const p=edge[i],q=edge[(i+1)%edge.length],dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz)||1;
        for(const [h,nn,col] of [[y,UP,TRIM],[y-.30,DN,TRIMD]])
          tri(WH,at(center[0],h,center[1]),at(p[0],h,p[1]),at(q[0],h,q[1]),...neutral.slice(0,3),col,nn);
        face(WH,[[p[0],y-.30,p[1]],[q[0],y-.30,q[1]],[q[0],y,q[1]],[p[0],y,p[1]]],[-dz/len,0,dx/len],TRIM,neutral);
        if(rail&&i>0&&i<edge.length-2){
          for(const h of [.36,.68,.98])face(WH,[[p[0],y+h-.025,p[1]],[q[0],y+h-.025,q[1]],[q[0],y+h+.025,q[1]],[p[0],y+h+.025,p[1]]],[-dz/len,0,dx/len],aluminum,neutral);
          if(i%3===0)panel(p[0]-.028,p[0]+.028,y,y+1.02,p[1],false,aluminum);
        }
      }
    };
    const arcade=M.kind==="chunk",floors=arcade?2:6,cap=M.top-CAP,y=cap-floors*FH;
    const bays=Math.max(4,Math.round(length/4.45)),bay=length/bays;
    const glassStart=entrance?Math.round(bays*.53):bays,balconyStart=entrance?Math.max(glassStart+1,Math.round(bays*.77)):bays;
    for(let j=0;j<bays;j++){
      const x0=j*bay,x1=(j+1)*bay,core=j>=glassStart&&j<balconyStart,balcony=j>=balconyStart;
      const mid=at((x0+x1)/2,y);
      const grade=gh(mid[0],mid[2])-.45;
      panel(x0,x1,Math.min(grade,y),y,0,false,BASEC);
      for(let fl=0;fl<floors;){
        const tall=fl===0&&!arcade,brick=fl>=2&&fl<=4&&!core&&!balcony,lo=y+fl*FH,hi=lo+(tall?2:1)*FH;
        const back=balcony?-1.30:fl===5&&!core?-.72:arcade&&fl===0?-.46:0;
        const jamb=brick?.21:tall?.16:fl===5&&!core?.12:.055;
        const left=x0+jamb,right=x1-jamb;
        const bot=lo+(brick?.84:tall?.18:arcade&&fl===1?.84:fl===5&&!core?.58:.16);
        const top=hi-(brick?.79:tall?.13:arcade&&fl===1?.65:fl===5&&!core?.48:.18);
        panel(x0,x1,lo,bot,back,brick,brick?W:TRIM);
        panel(x0,x1,top,hi,back,brick,brick?W:TRIM);
        panel(x0,left,bot,top,back,brick,brick?W:TRIM);
        panel(right,x1,bot,top,back,brick,brick?W:TRIM);
        const depth=brick?.32:balcony?.18:core?.12:.16;
        const storey=fl;
        const emit=(target,kind,points,normal)=>{
          const glass=kind==="glass",frame=kind==="frame";
          const uv=glass?points.map(([x,yy])=>[j%4*.25+.035+.145*(x-left)/(right-left),storey%2*.5+.038+.097*(yy-bot)/(top-bot)]):neutral;
          const color=glass?W:frame?(core||tall?aluminum:darkFrame):kind==="sill"?TRIM:stone;
          face(target,points.map(([x,yy,z])=>[x,yy,back+z]),normal,color,uv);
        };
        const opening={left,right,bottom:bot,top,depth,frame:core?.066:.092,
          verticals:tall&&balcony?[.17,.50,.83]:tall||brick?[.31,.67]:[.50],
          horizontals:tall&&balcony?[.28,.50,.67,.83]:tall?[.16,.33,.50,.67,.83]:brick?[.73]:[.38],
          sillProjection:brick?.13:0,sillThickness:.07};
        FacadeOpening.write((kind,p,n)=>emit(kind==="glass"?GL:WH,kind,p,n),opening,"inset");
        if(!framesByBuilding.has(M.b))framesByBuilding.set(M.b,[]);
        framesByBuilding.get(M.b).push([opening,emit]);
        windows500++;
        fl+=tall?2:1;
      }
      if(!core&&!balcony&&!arcade){
        face(WH,[[x0,y+5*FH,0],[x1,y+5*FH,0],[x1,y+5*FH,-.72],[x0,y+5*FH,-.72]],[0,1,0],TRIM,neutral);
        for(const [x,sg] of [[x0,-1],[x1,1]])if(j===0||j===bays-1||j===glassStart-1)
          face(WH,[[x,y+5*FH,0],[x,y+5*FH,-.72],[x,cap,-.72],[x,cap,0]],[sg,0,0],TRIM,neutral);
      }
      if(!balcony&&!arcade&&j%2===0){
        const w=at(x0+.15,0,.13);cols500.push([w[0],Math.min(y,grade),w[2],.22,y+2*FH-Math.min(y,grade),stone]);
      }
    }
    if(entrance){
      const left=balconyStart*bay,right=length,blade=1.15;
      for(const [x,side] of [[left,1],[right,-1]]){
        face(WH,[[x,y,-1.30],[x,y,.05],[x,cap,.05],[x,cap,-1.30]],[side,0,0],TRIMD,neutral);
      }
      for(let f=2;f<=6;f++)deck(left,right,-1.32,2.05,y+f*FH,f<6);
      panel(right-blade,right+.08,y-.2,cap+.50,.09,false,TRIM);
      const origin=at(right-blade/2,0,.12);
      // Separate street-facing sign blade, vertical blue wordmark with its Korean subtitle.
      const w=1.78,x=right-w/2;
      panel(x-.25,x+w+.15,y,y+2*FH+.65,.19,false,TRIM);
      face(SG,[[x,y+.34,.22],[x+w,y+.34,.22],[x+w,y+2*FH+.45,.22],[x,y+2*FH+.45,.22]],
        [0,0,1],W,[[.98,.97],[.98,.67],[.21,.67],[.21,.97]]);
      API.entrance={center:at(length*.57,y+2.8*FH),normal:[nx,nz],sign:[origin[0],origin[2]]};
    }
  }

  /* 길 쪽 2층 회랑(2026-08 카카오 로드뷰 1213023058): 2층 띠창이 1층 위로 내밀고, 창 사이마다 남쪽으로 기운 흰 금속 살.
     1층은 3m 들인 유리벽과 둥근 콘크리트 기둥. 북쪽 20m 남짓은 두 층을 통으로 쓴 유리벽이다. 칸 2.45m, 기둥 5.6m 는 사진 비례로 잰 값. */
  const ATRIUM_Z=259;
  function corridorElevation(M,start,end,nx,nz,length){
    let a=start,c=end;if((c[0]-a[0])*nz-(c[1]-a[1])*nx<0){a=end;c=start;}
    const u=[(c[0]-a[0])/length,(c[1]-a[1])/length];
    const at=(x,y,z=0)=>[a[0]+u[0]*x+nx*z,y,a[1]+u[1]*x+nz*z],norm=([x,y,z])=>[u[0]*x+nx*z,y,u[1]*x+nz*z];
    const neutral=[[0,0],[1,0],[1,1],[0,1]],GREY=hex("#c3c7c8"),BLADE=hex("#eceeed"),MULL=hex("#dfe3e2"),SOFF=hex("#8f9394"),CONCR=hex("#b9b5ac");
    const face=(A,p,n,k,uv)=>quad(A,...p.map(q=>at(...q)),...(uv||neutral),k,norm(n));
    const cap=M.top-CAP,head=cap,sill=cap-2.55,soffit=cap-3.35,REC=-3;
    const zOf=x=>a[1]+u[1]*x,grade=(x,z)=>{const q=at(x,0,z);return Math.min(gh(q[0],q[2]),surface(q[0],q[2]));};
    const glassUV=(x0,x1,y0,y1,j,fl)=>([x,y])=>[j%4*.25+.035+.145*(x-x0)/(x1-x0),fl%2*.5+.038+.097*(y-y0)/(y1-y0)];
    const pane=(x0,x1,y0,y1,z,j,fl)=>{const uv=glassUV(x0,x1,y0,y1,j,fl),p=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];face(GL,p,[0,0,1],W,p.map(uv));};
    const bar=(x0,x1,y0,y1,z,d,k)=>{face(WH,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],[0,0,1],k);
      if(d>.01){face(WH,[[x0,y0,z-d],[x0,y0,z],[x0,y1,z],[x0,y1,z-d]],[-1,0,0],k);face(WH,[[x1,y0,z],[x1,y0,z-d],[x1,y1,z-d],[x1,y1,z]],[1,0,0],k);
        if(x1-x0>1)face(WH,[[x0,y0,z-d],[x1,y0,z-d],[x1,y0,z],[x0,y0,z]],[0,-1,0],k);}};
    (API.soffits||(API.soffits=[])).push([soffit,Math.min(a[1],c[1]),Math.max(a[1],c[1])]);
    const bays=Math.max(2,Math.round(length/2.45)),bay=length/bays;
    // 유리 아트리움이 시작되는 칸(at 의 x 는 북쪽으로 커진다)
    let split=bays;for(let j=0;j<bays;j++)if(zOf((j+.5)*bay)<ATRIUM_Z){split=j;break;}
    const X=split*bay;
    if(split>0){
      face(WH,[[0,soffit,0],[X,soffit,0],[X,sill,0],[0,sill,0]],[0,0,1],GREY);
      face(WH,[[0,soffit,REC],[X,soffit,REC],[X,soffit,0],[0,soffit,0]],[0,-1,0],SOFF);
      for(const [x,s] of [[0,-1],[X,1]])face(WH,[[x,soffit,REC],[x,soffit,0],[x,cap,0],[x,cap,REC]],[s,0,0],GREY);
    }
    for(let j=0;j<split;j++){
      const x0=j*bay,x1=x0+bay,left=x0+.07,right=x1-.07;
      const emit=(target,kind,p,n)=>{const g=kind==="glass";face(target,p,n,g?W:kind==="reveal"?GREY:MULL,g?p.map(glassUV(left,right,sill,head,j,1)):neutral);};
      const opening={left,right,bottom:sill,top:head,depth:.14,frame:.07,verticals:[.34],horizontals:j%2?[.40]:[]};
      for(const [e0,e1] of [[x0,left],[right,x1]])face(WH,[[e0,sill,0],[e1,sill,0],[e1,head,0],[e0,head,0]],[0,0,1],MULL);
      FacadeOpening.write((kind,p,n)=>emit(kind==="glass"?GL:WH,kind,p,n),opening,"inset");
      if(!framesByBuilding.has(M.b))framesByBuilding.set(M.b,[]);framesByBuilding.get(M.b).push([opening,emit]);windows500++;
      // 기운 살: 아래보다 위가 0.45m 남쪽
      const lean=-.45,w=.075,d=.5,b0=x0+.14,lo=sill-.42,hi=cap+.5;
      const L=[[b0-w,lo],[b0+w,lo],[b0+w+lean,hi],[b0-w+lean,hi]];
      face(WH,L.map(([x,y])=>[x,y,d]),[0,0,1],BLADE);
      face(WH,[[L[0][0],lo,0],[L[0][0],lo,d],[L[3][0],hi,d],[L[3][0],hi,0]],[-1,0,0],BLADE);
      face(WH,[[L[1][0],lo,d],[L[1][0],lo,0],[L[2][0],hi,0],[L[2][0],hi,d]],[1,0,0],BLADE);
      face(WH,[[b0-w,lo,0],[b0+w,lo,0],[b0+w,lo,d],[b0-w,lo,d]],[0,-1,0],GREY);
      // 1층 들인 유리벽
      const g=Math.min(grade(x0,REC),grade(x1,REC))-.35,door=g+.45+2.35;
      pane(x0,x1,g,soffit,REC,j,0);
      for(let k=0;k<2;k++)bar(x0+k*bay/2-.035,x0+k*bay/2+.035,g,soffit,REC+.09,.09,MULL);
      for(const y of [door,(door+soffit)/2])if(y<soffit-.2)bar(x0,x1,y-.035,y+.035,REC+.08,0,MULL);
      // 유리벽까지 이어지는 벽돌 바닥
      for(let k=0;k<2;k++){const z0=REC*k/2,z1=REC*(k+1)/2,p=[[x0,z1],[x1,z1],[x1,z0],[x0,z0]].map(([x,z])=>{const q=at(x,0,z);return [q[0],gh(q[0],q[2])+.075,q[2]];});
        quad(SI,...p,...p.map(q=>[q[0]/1.6,q[2]/1.6]),W,UP);PAVE.add(pkey((p[0][0]+p[2][0])/2,(p[0][2]+p[2][2])/2));}
    }
    const posts=Math.max(1,Math.round(X/5.6));
    if(split>0)for(let k=0;k<posts;k++){const x=(k+.5)*X/posts,g=grade(x,-.75)-.3,q=at(x,0,-.75);cols500.push([q[0],g,q[2],.37,soffit-g,CONCR]);}
    if(split>0&&split<bays){const g=Math.min(grade(X,REC),grade(X,0))-.4;
      face(GL,[[X,g,REC],[X,g,0],[X,soffit,0],[X,soffit,REC]],[-1,0,0],W,[[.04,.04],[.18,.04],[.18,.13],[.04,.13]]);}
    for(let j=split;j<bays;j++){
      const x0=j*bay,x1=x0+bay,g=Math.min(grade(x0,0),grade(x1,0))-.4,rows=Math.max(2,Math.round((cap-g)/1.05));
      pane(x0,x1,g,cap,0,j,j);
      bar(x0-.055,x0+.055,g,cap,.16,.16,BLADE);bar(x0+bay/2-.022,x0+bay/2+.022,g,cap,.06,0,MULL);
      for(let r=1;r<rows;r++){const y=lerp(g,cap,r/rows);bar(x0,x1,y-.022,y+.022,.05,0,MULL);}
    }
  }

  /* 2. 외벽: 변마다 3m 칸 정수, 지형 따라 아랫변(지면 0.6m 아래), 위 1.2m 는 흰 파라펫 띠. 이웃 덩어리와 맞닿은 변은 이웃보다 높은 부분만 */
  const CAP=1.2;
  for(const M of MASS){const P=M.P,n=P.length,y0f=M.g0,yT=M.top;
    for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<0.2)continue;
      let nx=(c[1]-a[1])/len,nz=-(c[0]-a[0])/len;const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;if(pip(mx+nx*0.1,mz+nz*0.1,P)){nx=-nx;nz=-nz;}
      const nb=massAt(mx+nx*0.7,mz+nz*0.7,M);let yb=null;if(nb){if(nb.top>=yT-0.05)continue;yb=nb.top-0.3;}
      const entrance=M===head&&a===eastFace.a;
      const researchWing=M.kind==="wing"&&(Math.abs(nz)>.82&&len>35||nx<-.85&&len>18);
      const arcade=M.kind==="chunk"&&nx>.75&&len>7;
      const sculpture=window.FacadeOpening&&!nb&&(entrance||researchWing||arcade);
      if(sculpture)(arcade&&!entrance?corridorElevation:researchElevation)(M,a,c,nx,nz,len,entrance);
      const N=[nx,0,nz],bays=Math.max(1,Math.round(len/3)),seg=Math.max(1,Math.ceil(len/3));
      for(let k=0;k<seg;k++){const t0=k/seg,t1=(k+1)/seg,pa=[lerp(a[0],c[0],t0),lerp(a[1],c[1],t0)],pc=[lerp(a[0],c[0],t1),lerp(a[1],c[1],t1)];
        const ba=yb!=null?yb:gh(pa[0],pa[1])-0.6,bc=yb!=null?yb:gh(pc[0],pc[1])-0.6,u0=t0*bays*3/WTEX.w,u1=t1*bays*3/WTEX.w,yt=yT-CAP;
        if(!sculpture&&yt>Math.min(ba,bc))quad(BR,[pa[0],ba,pa[1]],[pc[0],bc,pc[1]],[pc[0],yt,pc[1]],[pa[0],yt,pa[1]],[u0,(ba-y0f)/WTEX.h],[u1,(bc-y0f)/WTEX.h],[u1,(yt-y0f)/WTEX.h],[u0,(yt-y0f)/WTEX.h],W,N);
        const yc=Math.max(yt,Math.min(ba,bc));quad(WH,[pa[0],yc,pa[1]],[pc[0],yc,pc[1]],[pc[0],yT,pc[1]],[pa[0],yT,pa[1]],[0,0],[1,0],[1,1],[0,1],TRIM,N);
        // 1층 아래 짙은 화강석 띠(지면 위 0.5m)
        if(yb==null&&!(arcade&&!entrance&&sculpture))quad(WH,[pa[0]+nx*0.02,ba,pa[1]+nz*0.02],[pc[0]+nx*0.02,bc,pc[1]+nz*0.02],[pc[0]+nx*0.02,bc+1.1,pc[1]+nz*0.02],[pa[0]+nx*0.02,ba+1.1,pa[1]+nz*0.02],[0,0],[1,0],[1,1],[0,1],BASEC,N);}}
    /* 지붕: 안쪽 0.35m 띠 위 캡 + 안쪽 파라펫 면 + 0.7m 낮은 옥상, 바깥 0.45m 내민 흰 처마 */
    const IN=offsetPoly(P,-0.35),OUT=offsetPoly(P,0.45),yR=yT-0.7;
    for(let i=0;i<n;i++){const j=(i+1)%n;
      quad(WH,[OUT[i][0],yT+0.08,OUT[i][1]],[OUT[j][0],yT+0.08,OUT[j][1]],[IN[j][0],yT+0.08,IN[j][1]],[IN[i][0],yT+0.08,IN[i][1]],[0,0],[1,0],[1,1],[0,1],TRIM,UP);
      const ox=(OUT[i][0]+OUT[j][0])/2-(P[i][0]+P[j][0])/2,oz=(OUT[i][1]+OUT[j][1])/2-(P[i][1]+P[j][1])/2,ol=Math.hypot(ox,oz)||1,NO=[ox/ol,0,oz/ol];
      quad(WH,[OUT[i][0],yT-0.42,OUT[i][1]],[OUT[j][0],yT-0.42,OUT[j][1]],[OUT[j][0],yT+0.08,OUT[j][1]],[OUT[i][0],yT+0.08,OUT[i][1]],[0,0],[1,0],[1,1],[0,1],TRIM,NO);
      quad(WH,[OUT[i][0],yT-0.42,OUT[i][1]],[OUT[j][0],yT-0.42,OUT[j][1]],[P[j][0],yT-0.42,P[j][1]],[P[i][0],yT-0.42,P[i][1]],[0,0],[1,0],[1,1],[0,1],TRIMD,DN);
      quad(WH,[IN[i][0],yR,IN[i][1]],[IN[j][0],yR,IN[j][1]],[IN[j][0],yT+0.08,IN[j][1]],[IN[i][0],yT+0.08,IN[i][1]],[0,0],[1,0],[1,1],[0,1],TRIMD,[-NO[0],0,-NO[2]]);}
    {const ct=IN.map(p=>new T.Vector2(p[0],p[1]));let tris=[];try{tris=T.ShapeUtils.triangulateShape(ct,[]);}catch(e){}
      for(const t of tris){const a=IN[t[0]],b=IN[t[1]],c=IN[t[2]];tri(WH,[a[0],yR,a[1]],[b[0],yR,b[1]],[c[0],yR,c[1]],[0,0],[1,0],[0,1],ROOF,UP);}}
    /* 옥상 설비: 흰 펜트하우스(계단실, 기계실), 실외기 줄 */
    const F=M.F,A=Math.abs(area(P));if(A>350&&!window.RoofKit?.own(M.b)){sd=Math.round(M.g0*100)%9973+11;
      const cuv=F.l(...P.reduce((s,p)=>[s[0]+p[0]/P.length,s[1]+p[1]/P.length],[0,0]));
      // The centre wing has a long, narrow, set-back upper roof strip in the
      // aerial. Keep the six full floors on the photographed street elevation.
      const seventh=M.b===root, pw=seventh?F.L*.55:Math.min(14,F.L*.25),pd=Math.min(8,F.W*.4);
      const pu=seventh?cuv[0]-F.L*.04:cuv[0]+(rnd()-.5)*F.L*.2,pv=cuv[1];
      boxF(WH,F,pu-pw/2,pu+pw/2,pv-pd/2,pv+pd/2,yR,yR+3.4,TRIM,TRIM);boxF(WH,F,pu-pw/2-0.3,pu+pw/2+0.3,pv-pd/2-0.3,pv+pd/2+0.3,yR+3.4,yR+3.7,TRIM,TRIM);
      if(seventh){
        const count=Math.max(3,Math.round(pw/3.3));
        for(let k=0;k<count;k++){
          const u=pu-pw/2+(k+.5)*pw/count;
          boxF(GL,F,u-pw/count*.39,u+pw/count*.39,pv-pd/2-.035,pv-pd/2+.015,yR+1.05,yR+2.54,W,W);
        }
      }
      const ku=pu+(rnd()<0.5?-1:1)*(pw/2+5);for(let k=0;k<4;k++){const u=ku-3+k*1.6;if(Math.abs(u-cuv[0])>F.L/2-2)continue;boxF(WH,F,u,u+1.2,pv+pd/2+1,pv+pd/2+1.9,yR,yR+1.1,KIT,KIT);}
      if(A>900)boxF(WH,F,cuv[0]-F.L*0.3,cuv[0]-F.L*0.3+3,pv-1.5,pv+1.5,yR,yR+1.6,KIT2,KIT);}}
  // 덩어리 틀(F) 기준 상자: u, v 범위, 아래 위 y (밑면 없음)
  function boxF(A,F,u0,u1,v0,v1,y0,y1,k,kt){const P=(u,y,v)=>{const w=F.w(u,v);return [w[0],y,w[1]];};const NU=[F.U[0],0,F.U[1]],NV=[F.V[0],0,F.V[1]],ng=n=>[-n[0],0,-n[2]];
    quad(A,P(u0,y0,v0),P(u1,y0,v0),P(u1,y1,v0),P(u0,y1,v0),[0,0],[1,0],[1,1],[0,1],k,ng(NV));quad(A,P(u0,y0,v1),P(u1,y0,v1),P(u1,y1,v1),P(u0,y1,v1),[0,0],[1,0],[1,1],[0,1],k,NV);
    quad(A,P(u0,y0,v0),P(u0,y0,v1),P(u0,y1,v1),P(u0,y1,v0),[0,0],[1,0],[1,1],[0,1],k,ng(NU));quad(A,P(u1,y0,v0),P(u1,y0,v1),P(u1,y1,v1),P(u1,y1,v0),[0,0],[1,0],[1,1],[0,1],k,NU);
    quad(A,P(u0,y1,v0),P(u1,y1,v0),P(u1,y1,v1),P(u0,y1,v1),[0,0],[1,0],[1,1],[0,1],kt||k,UP);}

  /* 3. 유리 계단실: 날개 서쪽 끝 가운데(밖으로 3m), 날개 동쪽 이음부 북쪽 면. 지붕은 바깥으로 내려가는 사선 */
  const WINGS=MASS.filter(M=>M.kind==="wing").sort((a,b)=>a.F.O[1]-b.F.O[1]);
  function tower(F,u0,u1,v0,v1,hiSide,y0,yHi,yLo){const P=(u,y,v)=>{const w=F.w(u,v);return [w[0],y,w[1]];};
    // hiSide: "u0"|"u1"|"v0"|"v1" 가 높은 쪽
    const top=(u,v)=>{const t=hiSide==="u0"?(u-u0)/(u1-u0):hiSide==="u1"?(u1-u)/(u1-u0):hiSide==="v0"?(v-v0)/(v1-v0):(v1-v)/(v1-v0);return lerp(yHi,yLo,t);};
    const NU=[F.U[0],0,F.U[1]],NV=[F.V[0],0,F.V[1]],ng=n=>[-n[0],0,-n[2]],gu=(s,y)=>[s/6,(y-y0)/WTEX.h];
    const side=(pa,pb,ua,ub,n,s0,s1)=>{const ya=top(ua[0],ua[1]),yb=top(ub[0],ub[1]);quad(GL,P(ua[0],y0,ua[1]),P(ub[0],y0,ub[1]),P(ub[0],yb,ub[1]),P(ua[0],ya,ua[1]),gu(s0,y0),gu(s1,y0),gu(s1,yb),gu(s0,ya),W,n);
      // 흰 테두리 띠(위)
      quad(WH,P(ua[0],ya,ua[1]),P(ub[0],yb,ub[1]),P(ub[0],yb+0.35,ub[1]),P(ua[0],ya+0.35,ua[1]),[0,0],[1,0],[1,1],[0,1],TRIM,n);};
    side(0,0,[u0,v0],[u1,v0],ng(NV),0,u1-u0);side(0,0,[u0,v1],[u1,v1],NV,0,u1-u0);side(0,0,[u0,v0],[u0,v1],ng(NU),0,v1-v0);side(0,0,[u1,v0],[u1,v1],NU,0,v1-v0);
    const c=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(q=>P(q[0],top(q[0],q[1])+0.35,q[1]));
    const e1=[c[1][0]-c[0][0],c[1][1]-c[0][1],c[1][2]-c[0][2]],e2=[c[3][0]-c[0][0],c[3][1]-c[0][1],c[3][2]-c[0][2]];
    let nn=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];if(nn[1]<0)nn=nn.map(v=>-v);
    quad(WH,c[0],c[1],c[2],c[3],[0,0],[1,0],[1,1],[0,1],TRIMD,nn);}
  let nTower=0;
  for(const M of WINGS){const F=M.F,uW=-F.L/2,uE=F.L/2;
    {const w=F.w(uW-1.5,0),y0=gh(w[0],w[1])-0.6;tower(F,uW-3,uW+0.5,-3.6,3.6,"u1",y0,M.top+3.2,M.top+0.6);nTower++;}
    // 길에서 회랑 지붕 위로 보이는 동쪽 끝의 유리 계단실(로드뷰 1213023058)
    tower(F,uE-.6,uE+2.1,-5,6.4,"u0",M.top-19,M.top+2.2,M.top+2.0);nTower++;
    {const u=uE-9,w=F.w(u,-F.W/2-1.5),y0=gh(w[0],w[1])-0.6;if(!other(w[0],w[1],0.5)&&!inMem(w[0],w[1],0)){tower(F,u-3.2,u+3.2,-F.W/2-3,-F.W/2+0.4,"v1",y0,M.top+2.8,M.top+0.4);nTower++;}}}

  /* 4. 바닥 쪽(SI): 회랑, 입구 캐노피, 광장, 북쪽 마당, 화단, 사인 벽, 나무 머리 */
  const COLS=cols500;// 둥근 기둥, 나무줄기: [x,y0,z,r,h,color]
  const paveQ=(x0,z0,x1,z1,k,yOff)=>{const ys=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(p=>gh(p[0],p[1])+(yOff||0.07));
    quad(SI,[x0,ys[0],z0],[x1,ys[1],z0],[x1,ys[2],z1],[x0,ys[3],z1],[x0/1.6,z0/1.6],[x1/1.6,z0/1.6],[x1/1.6,z1/1.6],[x0/1.6,z1/1.6],k||W,UP);};
  // 벽돌 한 장(rgb 183,99,78) 자리의 색을 나눠, 무늬 없는 면은 정점색이 예전처럼 밝은 회색 바탕으로 보이게
  const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;},UNB=[183,99,78].map(v=>lin(226)/lin(v)),plainK=k=>k.map((v,i)=>v*UNB[i]);
  const flatQ=(a,b,c,d,k,n)=>quad(SI,a,b,c,d,PV_PLAIN,PV_PLAIN,PV_PLAIN,PV_PLAIN,plainK(k),n||UP);
  const boxW=(A,cx,cz,ang,w,d,y0,y1,k,kt)=>{const F={U:[Math.cos(ang),Math.sin(ang)],V:[-Math.sin(ang),Math.cos(ang)],w:(u,v)=>[cx+Math.cos(ang)*u-Math.sin(ang)*v,cz+Math.sin(ang)*u+Math.cos(ang)*v]};
    if(A===SI){const P=(u,y,v)=>{const q=F.w(u,v);return [q[0],y,q[1]];};const NU=[F.U[0],0,F.U[1]],NV=[F.V[0],0,F.V[1]],ng=n=>[-n[0],0,-n[2]];const u0=-w/2,u1=w/2,v0=-d/2,v1=d/2;
      flatQ(P(u0,y0,v0),P(u1,y0,v0),P(u1,y1,v0),P(u0,y1,v0),k,ng(NV));flatQ(P(u0,y0,v1),P(u1,y0,v1),P(u1,y1,v1),P(u0,y1,v1),k,NV);
      flatQ(P(u0,y0,v0),P(u0,y0,v1),P(u0,y1,v1),P(u0,y1,v0),k,ng(NU));flatQ(P(u1,y0,v0),P(u1,y0,v1),P(u1,y1,v1),P(u1,y1,v0),k,NU);
      flatQ(P(u0,y1,v0),P(u1,y1,v0),P(u1,y1,v1),P(u0,y1,v1),kt||k,UP);}
    else boxF(A,F,-w/2,w/2,-d/2,d/2,y0,y1,k,kt);};
  const TRUNK=hex("#7a5a45"),POST=hex("#e9e9e6"),COLC=hex("#efeeea");
  const pines=[];
  const pine=(x,z,s)=>pines.push({x,y:gh(x,z),z,width:6.4*s,height:8.2*s});
  const avenue=[];
  const ginkgo=(x,z,s)=>{if(window.Survey?.cut("tree",x,z))return;const y=gh(x,z);// 로드뷰에 없던 나무는 줄기도 세우지 않는다
    COLS.push([x,y-0.3,z,0.17*s,4.2*s,TRUNK]);avenue.push({x,y:y+5.4*s,z,width:3.8*s,height:6.4*s});};
  const okGround=(x,z,pad)=>!onRoad(x,z)&&!(G.buildingAt&&G.buildingAt(x,z,pad||0));

  /* 동쪽 차도변 회랑: 날개 끝과 동쪽 연결동 사이를 관통하지 않도록 실제 외곽까지 따라간다. */
  const LINE=[];
  const eastEdge=z=>{
    let outer=-Infinity;
    for(const {P} of MASS)for(let i=0;i<P.length;i++){
      const a=P[i],b=P[(i+1)%P.length];
      if((a[1]>z)===(b[1]>z))continue;
      outer=Math.max(outer,lerp(a[0],b[0],(z-a[1])/(b[1]-a[1])));
    }
    return outer;
  };
  for(const M of WINGS){
    for(const side of [-1,1]){
      const z=M.F.w(M.F.L/2,side*(M.F.W/2-1))[1];
      const x=eastEdge(z);if(Number.isFinite(x))LINE.push([x+.10,z]);
    }
  }
  LINE.sort((a,b)=>a[1]-b[1]);
  let walkLen=0;
  if(LINE.length>=2){
    for(let i=0;i+1<LINE.length;i++){const a=LINE[i],c=LINE[i+1],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<1)continue;walkLen+=len;
      let nx=-(c[1]-a[1])/len,nz=(c[0]-a[0])/len;if(nx<0){nx=-nx;nz=-nz;}// 차도 쪽(동쪽)으로
      const m=Math.ceil(len/2);for(let k=0;k<m;k++){const t0=k/m,t1=(k+1)/m,p0=[lerp(a[0],c[0],t0),lerp(a[1],c[1],t0)],p1=[lerp(a[0],c[0],t1),lerp(a[1],c[1],t1)];
        const q=(p,o)=>[p[0]+nx*o,p[1]+nz*o];const g0=Math.max(gh(...p0),gh(...q(p0,5))),g1=Math.max(gh(...p1),gh(...q(p1,5)));
        // 바닥 포장
        for(let o=0;o<5;o+=2.5){const c0=q(p0,o),c1=q(p1,o),c2=q(p1,o+2.5),c3=q(p0,o+2.5);if(onRoad((c0[0]+c2[0])/2,(c0[1]+c2[1])/2)||c0[1]>257&&c0[1]<305)continue;
          const ys=[c0,c1,c2,c3].map(p=>gh(p[0],p[1])+0.07);quad(SI,[c0[0],ys[0],c0[1]],[c1[0],ys[1],c1[1]],[c2[0],ys[2],c2[1]],[c3[0],ys[3],c3[1]],[c0[0]/1.6,c0[1]/1.6],[c1[0]/1.6,c1[1]/1.6],[c2[0]/1.6,c2[1]/1.6],[c3[0]/1.6,c3[1]/1.6],hex("#c9c2bb"),UP);
          PAVE.add(pkey((c0[0]+c2[0])/2,(c0[1]+c2[1])/2));}}
      // 은행나무 가로수: 회랑 바깥 2.5m
      const nt=Math.floor(len/9);for(let k=0;k<nt;k++){const t=(k+0.5)/nt,p=[lerp(a[0],c[0],t)+nx*8,lerp(a[1],c[1],t)+nz*8];if(p[1]>236&&p[1]<300)continue;if(okGround(p[0],p[1],1))ginkgo(p[0],p[1],0.9+rnd()*0.25);}}}

  /* 현관 앞(로드뷰 1213023058, 2026-08): 연석까지 주황 벽돌 헤링본, 짙은 벽돌 낮은 벽을 두른 화단과 SCIENCE 판, 현관 위 가는 흰 살 차양 */
  {const face=z=>eastEdge(z),pave=[.84,1.18,1.34],CP=.75;// 실제는 빛바랜 주황이라 붉은 기를 줄인다
    for(let z=259;z<304;z+=CP){const x0=face(z+CP/2);if(!Number.isFinite(x0))continue;
      for(let k=0;k<18;k++){const xa=x0+.05+k*CP,xb=xa+CP,mx=(xa+xb)/2,mz=z+CP/2;if(onRoad(mx,mz)||onRoad(xb+.1,mz))break;
        const xc=face(z)+.05+k*CP,xd=face(z+CP)+.05+k*CP,ys=[[xc,z],[xc+CP,z],[xd+CP,z+CP],[xd,z+CP]].map(p=>[p[0],Math.max(gh(p[0],p[1]),surface(p[0],p[1]))+.11,p[1]]);
        quad(SI,...ys,...ys.map(q=>[q[0]/1.6,q[2]/1.6]),pave,UP);PAVE.add(pkey(mx,mz));}}
    // 화단: 길과 나란한 앞벽 9.6m, 뒤는 유리벽까지
    const DARKB=hex("#4b423f"),COPE=hex("#8d8780"),z0=262.6,z1=273.4,fx=z=>face(z)+5.6;
    const g0=gh(fx(z0),z0),g1=gh(fx(z1),z1),top=Math.max(g0,g1)+.95;
    const run=(p,q)=>{const len=Math.hypot(q[0]-p[0],q[1]-p[1]),c=[(p[0]+q[0])/2,(p[1]+q[1])/2],ang=Math.atan2(q[1]-p[1],q[0]-p[0]),lo=Math.min(gh(...p),gh(...q))-.4;
      boxW(SI,...c,ang,len,.32,lo,top,DARKB,DARKB);boxW(SI,...c,ang,len+.1,.42,top,top+.07,COPE,COPE);};
    const c0=[fx(z0),z0],c1=[fx(z1),z1],b0=[face(z0)+.4,z0],b1=[face(z1)+.4,z1];run(c0,c1);run(b0,c0);run(b1,c1);
    flatQ([b0[0],top-.12,b0[1]],[c0[0],top-.12,c0[1]],[c1[0],top-.12,c1[1]],[b1[0],top-.12,b1[1]],hex("#4d5a33"),UP);
    const bed=[];for(let i=0;i<9;i++)for(let k=0;k<3;k++){const z=z0+1+(z1-z0-2)*i/8+(k%2)*.5;bed.push({x:face(z)+1.4+k*1.6,z,y:top+.35,width:1.7,height:1.0+rnd()*.35,yaw:i*2.3+k});}
    API.bed=bed;pines.push({x:face(265)+3,y:top-.2,z:265,width:4.6,height:5.6});
    // 표지판은 화단 앞벽 남쪽 끝 위에 길을 보고 선다
    const sz=z1-1.3,sx=fx(sz)+.2,sy=top+.12;boxW(SI,sx-.09,sz,Math.PI/2,2.3,.14,sy,sy+.92,hex("#e9ebea"),hex("#e9ebea"));
    quad(SG,[sx+.02,sy+.05,sz+1.1],[sx+.02,sy+.05,sz-1.1],[sx+.02,sy+.87,sz-1.1],[sx+.02,sy+.87,sz+1.1],[0,300/512],[1,300/512],[1,0],[0,0],W,[1,0,0]);
    // 차양
    const LOUV=hex("#e6e9e9");const za=276,zb=290,xa=face(za),xb=face(zb),cy=(API.soffits||[]).reduce((m,q)=>q[1]<zb&&q[2]>za?Math.min(m,q[0]):m,1e9)-.55,ang=Math.atan2(zb-za,xb-xa),cl=Math.hypot(zb-za,xb-xa);
    if(cy<1e8){const at=(t,o)=>[xa+(xb-xa)*t+Math.sin(ang)*o,za+(zb-za)*t-Math.cos(ang)*o];
      for(let k=0;k<=30;k++)boxW(SI,...at(k/30,1.6),ang,.09,3.2,cy,cy+.14,LOUV,LOUV);
      for(const o of [.1,3.15])boxW(SI,...at(.5,o),ang,cl+.2,.14,cy-.04,cy+.18,LOUV,LOUV);
      for(const t of [.12,.5,.88])boxW(SI,...at(t,1.6),ang,.12,3.2,cy-.12,cy,LOUV,LOUV);}
  }

  /* 4-2. 북쪽 날개 앞: 입구 캐노피, 사인 벽, 광장, 포장 마당 */
  let plazaBox=null,nCells=0;
  const NW=WINGS[0];
  if(NW){const F=NW.F,vF=-F.W/2,uW=-F.L/2,uE=F.L/2,P=(u,y,v)=>{const w=F.w(u,v);return [w[0],y,w[1]];};
    const NU=[F.U[0],0,F.U[1]],NV=[F.V[0],0,F.V[1]],ng=n=>[-n[0],0,-n[2]];
    /* 입구 캐노피: 북서 모서리, 13x9m 콘크리트 판(두께 0.8m) + 둥근 기둥 4 */
    {const u0=uW-2.5,u1=uW+13,v0=vF-9,v1=vF+0.3;const gC=gh(...F.w(uW+5,vF-4));const y1=gC+6.4,y0=y1-0.8;
      flatQ(P(u0,y1,v0),P(u1,y1,v0),P(u1,y1,v1),P(u0,y1,v1),TRIM,UP);flatQ(P(u0,y0,v0),P(u1,y0,v0),P(u1,y0,v1),P(u0,y0,v1),TRIMD,DN);
      flatQ(P(u0,y0,v0),P(u1,y0,v0),P(u1,y1,v0),P(u0,y1,v0),COLC,ng(NV));flatQ(P(u0,y0,v0),P(u0,y0,v1),P(u0,y1,v1),P(u0,y1,v0),COLC,ng(NU));flatQ(P(u1,y0,v0),P(u1,y0,v1),P(u1,y1,v1),P(u1,y1,v0),COLC,NU);
      for(const [u,v] of [[u0+1.2,v0+1.2],[u1-1.4,v0+1.2],[(u0+u1)/2,v0+1.2]]){const w=F.w(u,v),g=gh(w[0],w[1]);COLS.push([w[0],g-0.3,w[1],0.42,y0-g+0.35,COLC]);}
      // 입구 유리문 면(캐노피 밑 벽 앞)
      quad(GL,P(uW+2,gC-0.2,vF-0.08),P(uW+9,gC-0.2,vF-0.08),P(uW+9,gC+3.2,vF-0.08),P(uW+2,gC+3.2,vF-0.08),[0,0],[7/6,0],[7/6,3.4/WTEX.h],[0,3.4/WTEX.h],W,ng(NV));}
    // The September 2025 panorama from the northern service court shows a
    // paved yard leading toward 502, with a timber screen against the slope.
    const courtX=-256, courtZ=229, yaw=-.18;
    const local=(u,v)=>[courtX+u*Math.cos(yaw)-v*Math.sin(yaw),courtZ+u*Math.sin(yaw)+v*Math.cos(yaw)];
    const inServiceCourt=(x,z)=>{
      const dx=x-courtX,dz=z-courtZ;
      return Math.abs(dx*Math.cos(yaw)+dz*Math.sin(yaw))<19.5&&Math.abs(-dx*Math.sin(yaw)+dz*Math.cos(yaw))<15;
    };
    const pavement=(u,v)=>{
      const [x,z]=local(u,v);return [x,surface(x,z)+.065,z];
    };
    for(let row=0;row<12;row++)for(let col=0;col<13;col++){
      const u=-19.5+col*3,v=-15+row*2.5,center=local(u+1.5,v+1.25);
      if(inMem(...center,.24)||onRoad(...center))continue;
      flatQ(pavement(u,v),pavement(u+3,v),pavement(u+3,v+2.5),pavement(u,v+2.5),hex("#77746e"),UP);
      PAVE.add(pkey(...center));
    }
    const screenBase=surface(...local(1,-5.2)),slats=hex("#675d50"),foot=hex("#bab7ae");
    const facade=(u,v,w,h,d,y,col)=>{const [x,z]=local(u,v);boxW(SI,x,z,yaw,w,d,y,y+h,col,col);};
    facade(1,-5.2,13.6,.52,6.0,screenBase-.14,foot);
    // Horizontal louvres below the upright facade boards. They are shallow,
    // so the public lane in front of the structure remains continuous.
    for(const side of [-1,1]){
      for(let row=0;row<8;row++)facade(1,-5.2+side*2.90,13.5,.095,.11,screenBase+.43+row*.22,slats);
      facade(1,-5.2+side*2.82,13.56,1.65,.16,screenBase+2.18,slats);
      for(let j=0;j<=21;j++)facade(-5.69+j*.638,-5.2+side*2.92,.055,1.66,.09,screenBase+2.17,hex("#847667"));
      for(let row=0;row<8;row++)facade(1+side*6.71,-5.2,.13,.095,5.84,screenBase+.43+row*.22,slats);
      facade(1+side*6.68,-5.2,.18,1.63,5.80,screenBase+2.18,slats);
    }
    /* 북쪽 출입 광장과 원형 화단 */
    {const pu0=uW-16,pu1=uE,pv0=vF-30,pv1=vF-0.15;plazaBox={pu0,pu1,pv0,pv1};const cell=2;
      for(let u=pu0;u<pu1;u+=cell)for(let v=pv0;v<pv1;v+=cell){const uc=u+cell/2,vc=v+cell/2,w=F.w(uc,vc);if(!okGround(w[0],w[1],0.2)||inServiceCourt(...w))continue;
        const cs=[P(u,0,v),P(u+cell,0,v),P(u+cell,0,v+cell),P(u,0,v+cell)].map(p=>[p[0],gh(p[0],p[2])+0.07,p[2]]);
        quad(SI,cs[0],cs[1],cs[2],cs[3],[cs[0][0]/1.6,cs[0][2]/1.6],[cs[1][0]/1.6,cs[1][2]/1.6],[cs[2][0]/1.6,cs[2][2]/1.6],[cs[3][0]/1.6,cs[3][2]/1.6],W,UP);PAVE.add(pkey(w[0],w[1]));nCells++;}
      /* 원형 화단 3개(벽돌 테두리 0.5m, 잔디, 소나무) */
      const BRIM=hex("#a65a44"),LAWN=hex("#5d8a3e");
      for(const [u,v,r] of [[uW+4,vF-14,3.2],[uW+16,vF-20,2.6],[pu1-8,vF-11,2.8]]){const c=F.w(u,v);if(!okGround(c[0],c[1],r)||inServiceCourt(...c))continue;const g=gh(c[0],c[1]),n=18;
        for(let k=0;k<n;k++){const a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2;const p0=[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r],p1=[c[0]+Math.cos(b)*r,c[1]+Math.sin(b)*r];
          const ga=gh(...p0)-0.2,gb=gh(...p1)-0.2;flatQ([p0[0],ga,p0[1]],[p1[0],gb,p1[1]],[p1[0],g+0.55,p1[1]],[p0[0],g+0.55,p0[1]],BRIM,[Math.cos((a+b)/2),0,Math.sin((a+b)/2)]);
          tri(SI,[c[0],g+0.5,c[1]],[p0[0],g+0.5,p0[1]],[p1[0],g+0.5,p1[1]],PV_PLAIN,PV_PLAIN,PV_PLAIN,plainK(LAWN),UP);
          const q0=[c[0]+Math.cos(a)*(r+0.3),c[1]+Math.sin(a)*(r+0.3)],q1=[c[0]+Math.cos(b)*(r+0.3),c[1]+Math.sin(b)*(r+0.3)];
          flatQ([p0[0],g+0.55,p0[1]],[q0[0],g+0.55,q0[1]],[q1[0],g+0.55,q1[1]],[p1[0],g+0.55,p1[1]],TRIMD,UP);
          flatQ([q0[0],gh(...q0)-0.2,q0[1]],[q1[0],gh(...q1)-0.2,q1[1]],[q1[0],g+0.55,q1[1]],[q0[0],g+0.55,q0[1]],BRIM,[Math.cos((a+b)/2),0,Math.sin((a+b)/2)]);}
        pine(c[0],c[1],0.9+rnd()*0.3);}
      for(const [u,v] of [[pu0+4,vF-26],[uW+24,vF-27],[uW-10,vF-6]]){const c=F.w(u,v);if(okGround(c[0],c[1],1.5)&&!inServiceCourt(...c))pine(c[0],c[1],1+rnd()*0.3);}
      /* 사인 벽: 입구 캐노피 북서쪽, 길 쪽을 보는 낮은 콘크리트 벽(7x2.4m) + 'SCIENCE 자연과학대학' 판 */
      {const su=uW-7,sv=vF-12,c=F.w(su,sv);if(okGround(c[0],c[1],0.5)){const g=gh(c[0],c[1]);
          // 벽 앞면은 -u(서쪽, 길 쪽)
          const ang=Math.atan2(F.U[1],F.U[0]);boxW(SI,c[0],c[1],ang,0.6,7.4,g-0.4,g+2.5,hex("#8a8784"),hex("#7a7774"));
          const fu=su-0.32,a=P(fu,g+0.55,sv+3.3),b=P(fu,g+0.55,sv-3.3),d=P(fu,g+2.45,sv-3.3),e=P(fu,g+2.45,sv+3.3);
          quad(SG,a,b,d,e,[1,300/512],[0,300/512],[0,0],[1,0],W,ng(NU));
          API.sign=[c[0],g,c[1]];API.signFace={c:F.w(fu,sv),normal:[-F.U[0],-F.U[1]],y:g+.55,w:6.6,h:1.90};}}}}

  /* 5. 재질 */
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const wt=wallTex();
  const wallM=new T.MeshStandardMaterial({color:"#ffffff",map:wt.m,emissive:"#ffd9a8",emissiveMap:wt.em,emissiveIntensity:0,roughness:1,metalness:1,roughnessMap:wt.rm,metalnessMap:wt.rm,envMap:env(),envMapIntensity:0.9});
  const whiteM=new T.MeshLambertMaterial({color:"#ffffff",vertexColors:true});
  const gt=glassTex();
  const glassM=new T.MeshStandardMaterial({color:"#ffffff",map:gt.m,emissive:"#fff1d8",emissiveMap:gt.em,emissiveIntensity:0,roughness:0.12,metalness:env()?0.45:0.1,envMap:env(),envMapIntensity:1});
  const siteM=new T.MeshLambertMaterial({color:"#ffffff",vertexColors:true,map:paveTex(),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const signM=new T.MeshLambertMaterial({map:signTex(),transparent:false,alphaTest:0.4,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  if(window.NightLights){try{NightLights.patch(wallM,{kind:"lab",cells:[4,2],base:1,seed:500});NightLights.patch(glassM,{kind:"general",cells:[4,2],base:1,seed:501});}catch(e){}}
  addEventListener("gwanak:env",e=>{const m=e&&e.detail&&e.detail.envMap;if(m){for(const M of [wallM,glassM]){M.envMap=m;M.needsUpdate=true;}glassM.metalness=0.45;}});

  /* 6. 메시: 500동 b.mesh 재사용, 묶음의 다른 동은 보이지 않는 재질 */
  const body=geoOf([BR,WH]);const m=root.mesh;if(m.geometry)m.geometry.dispose();m.geometry=body;m.material=[wallM,whiteM];
  m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=true;m.receiveShadow=true;m.userData.b500=1;
  const HIDE=new T.MeshBasicMaterial({visible:false});for(const b of MEM)if(b!==root&&b.mesh){b.mesh.material=HIDE;b.mesh.castShadow=false;b.mesh.receiveShadow=false;}
  const grp=new T.Group();grp.name="b500";grp.userData.__pfDone=1;/* placement-fix.js 가 건물 안에 선 기둥을 밖으로 옮기지 않게 */G.scene.add(grp);
  const glass=new T.Mesh(geoOf([GL]),glassM);glass.name="b500-glass";glass.castShadow=true;glass.receiveShadow=true;
  const site=new T.Mesh(geoOf([SI]),siteM);site.name="b500-site";site.receiveShadow=true;site.castShadow=!LOW;
  const sign=new T.Mesh(geoOf([SG]),signM);sign.name="b500-sign";
  const CG=new T.CylinderGeometry(1,1,1,12);CG.translate(0,0.5,0);
  const cols=new T.InstancedMesh(CG,new T.MeshLambertMaterial({color:"#ffffff"}),Math.max(1,COLS.length));
  cols.material.userData.gwTree=1;/* gfx-plus.js 가 기둥에 잎 무늬를 씌우지 않게 */cols.name="b500-columns";
  {const o=new T.Object3D(),col=new T.Color();COLS.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.rotation.set(0,0,0);o.scale.set(q[3],q[4],q[3]);o.updateMatrix();cols.setMatrixAt(i,o.matrix);col.setRGB(q[5][0],q[5][1],q[5][2]);cols.setColorAt(i,col);});
    cols.count=COLS.length;cols.instanceMatrix.needsUpdate=true;if(cols.instanceColor)cols.instanceColor.needsUpdate=true;cols.computeBoundingSphere();}
  cols.castShadow=!LOW;cols.receiveShadow=true;
  grp.add(glass,site,sign,cols);
  // Ginkgo trunks also stand in winter. The separate crown batch follows the season.
  const leaves=WoodlandTrees.instances("broad",avenue,true);
  leaves.name="b500-avenue-crowns";leaves.castShadow=!LOW;leaves.receiveShadow=true;
  const plazaPines=WoodlandTrees.instances("pine",pines);
  plazaPines.name="b500-plaza-pines";plazaPines.castShadow=!LOW;plazaPines.receiveShadow=true;
  grp.add(leaves,plazaPines);
  const bed=WoodlandTrees.instances("broad",API.bed,true);bed.name="b500-entrance-bed";bed.receiveShadow=true;grp.add(bed);

  /* 7. 포장된 곳에서 걷기 */
  if(window.Roads&&Roads.blocked&&!Roads.blocked._b500){const orig=Roads.blocked;const f=function(x,z){if(PAVE.has(pkey(x,z)))return true;return orig.apply(this,arguments);};f._b500=1;Roads.blocked=f;}


  /* 8. 높이 정보, 이름표 */
  for(const b of MEM){let top=-1e9;for(const M of MASS)if(M.b===b)top=Math.max(top,M.top);if(top>-1e9){b.top=top;b.H=top-b.ground;if(b.labelS)b.labelS.position.y=b.top+5;}}
  root.fl=7;root.h=27.1;root.top=Math.max(root.top,root.ground+root.h);root.H=root.top-root.ground;
  if(root.labelS)root.labelS.position.y=root.top+5;
  root.floorSource="서울시 건축물대장 지상 7층·27.1m, 2009년 서울대 소개의 정면은 6층";
  const CX=root.c[0],CZ=root.c[1],FARV=MOBILE?450:700;
  API.court=null;API.plaza=plazaBox;API.wings=WINGS.map(M=>({O:M.F.O,U:M.F.U,V:M.F.V,L:M.F.L,W:M.F.W,top:M.top,g0:+M.g0.toFixed(1)}));
  API.meshes={body:m,glass,site,sign,cols,leaves,group:grp};
  API.stats={members:MEM.map(b=>b.dong||b.name),masses:MASS.map(M=>({k:M.kind,top:M.top,g0:+M.g0.toFixed(1),g1:+M.g1.toFixed(1)})),towers:nTower,openings:windows500,cols:COLS.length,plazaCells:nCells,walk:+walkLen.toFixed(1),
    tris:{body:body.index.count/3,frames:0,glass:GL.p.length/9,site:SI.p.length/9,sign:SG.p.length/9},low:LOW,draws:8};
  const updateFrames=[];
  for(const [building,frames] of framesByBuilding){
    const name="B500/frames/"+(building.dong||building.i);
    updateFrames.push(BuildingGeometry.nearObject(name,m,building,G.camera,MOBILE?85:145,function*(){
      const a=Acc();
      for(let i=0;i<frames.length;i++){
        const [opening,emit]=frames[i];FacadeOpening.write((kind,p,n)=>emit(a,kind,p,n),opening,"frame");
        if(i%6===5)yield;
      }
      const mesh=new T.Mesh(geoOf([a]),whiteM);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
      API.stats.tris.frames+=mesh.geometry.index.count/3;
      frames.length=0;return mesh;
    }));
  }
  const tick=()=>{try{const c=G.camera.position,d=Math.hypot(c.x-CX,c.z-CZ),near=d<FARV,on=m.visible&&!root.collapsed;
    glass.visible=on;site.visible=near;cols.visible=near;sign.visible=near;
    plazaPines.visible=near;bed.visible=d<260;leaves.visible=near&&document.body.dataset.season!=="winter";
    const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;wallM.emissiveIntensity=e;glassM.emissiveIntensity=e*0.8;
    wallM.envMapIntensity=0.25+0.7*clamp(1-e/0.8,0,1);glassM.envMapIntensity=0.3+0.8*clamp(1-e/0.8,0,1);
    const re=window.Render&&Render.envMap;if(re&&glassM.envMap!==re){glassM.envMap=re;wallM.envMap=re;glassM.metalness=0.45;glassM.needsUpdate=wallM.needsUpdate=true;}
    let details=0;for(const update of updateFrames)if(update())details++;
    API.stats.draws=details+(m.visible?2:0)+(glass.visible?1:0)+(site.visible?1:0)+(cols.visible?1:0)+(sign.visible?1:0)+(leaves.visible?1:0)+(plazaPines.visible&&pines.length?1:0);}catch(e){}};
  tick();setInterval(tick,300);
  API.ready=true;console.log("[B500]",JSON.stringify(API.stats));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("B500",f,{dong:"500"}):f)(()=>{try{build();}catch(e){console.warn("[B500]",e);API.error=String(e&&e.stack||e);}});
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
