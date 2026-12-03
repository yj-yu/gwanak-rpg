/* IBK커뮤니케이션센터 (ibk-center.js) — 64동 절차 모델, 2026-11-29 (2차: 면 방향 정리, 생략 없는 거리 처리, 사진 맞춤)
   campus.json 의 64동 외곽선을 따라 지상 4층, 높이 17.4m로 짓는다.
   - 근거: 사용자가 보낸 사진 3장(참고만, 텍스처로 쓰지 않음), 설계 개요(VOID architects 이구상 장기욱, 설계 2012, 준공 2014.3,
     지하1 지상4층 17.4m, 레드시더 세로 루버와 노출 콘크리트, 서쪽 면 루버 각도를 바꿔 햇빛을 거름, 경사지에 캠퍼스 길을 건물 안으로 잇는 콘크리트 단).
     모양은 모두 코드로 만든 절차 지오메트리와 작은 캔버스 텍스처(외부 모델, Higgsfield 0). 은행 로고는 넣지 않고 건물 이름만 글자로.
   - 배치: 외곽선을 기울어진 직사각형으로 보고 앞면 = 북서쪽 긴 변(왼쪽 북쪽 모서리가 낮고 오른쪽 서쪽 모서리가 높다).
     u = 앞면을 따라 왼쪽에서 오른쪽(m), v = 앞면에서 건물 안쪽(m). 왼쪽 아래 들어간 유리 로비와 문, 가운데 바깥 계단이
     오른쪽 테라스로 올라가고, 위층 상자의 밑면이 계단을 따라 지그재그로 오르는 흰 콘크리트 띠. 오른쪽 끝(남서쪽)은 루버 없는
     흰 노출 콘크리트 벽이 위로 갈수록 바깥으로 기운 사다리꼴 측면. 테라스 아래 기단 벽에 건물 이름 글자.
   - 면 방향: 모든 면을 바깥 법선 쪽으로 감아서(FrontSide) 조명이 뒤집히거나 그림자 줄무늬(양면 그림자 여드름)가 생기지 않게 한다.
   - 지형: 벽 아랫변은 꼭짓점마다 지면(Roads.groundHeight, 없으면 hAt) 아래 0.6m까지 내려가 뜨지 않고, 광장 포장은 지면 +7cm.
     포장, 계단, 테라스 자리는 Roads.blocked 를 감싸 '포장된 곳'으로 알려 풀, 소품이 뚫고 나오지 않게 한다.
   - 충돌, 길찾기: b.p 그대로. b.mesh 를 다시 써서(지오메트리, 재질만 바꿈) 클릭, 건물 카드, 이름표, 부수기 유지.
   - 그리기 호출: 본체(b.mesh, 콘크리트 + 유리 커튼월 그룹) 2 + 나무 루버 InstancedMesh 1 + 유리 난간 1 + 이름 글자 1 + 광장 포장 1 = 6.
     보이는 거리(700m, 휴대폰 450m) 안에서는 모두 그린다. 그 밖에서는 루버를 같은 자리의 '루버 무늬 면' 1장(알파 텍스처)으로 바꾸고
     난간, 글자, 포장만 숨긴다(본체 2 + 루버 면 1 = 3). 저사양도 루버 수와 모양은 같다(인스턴스 1회 호출이라 가벼움), 그림자만 끔.
   - ?ibk=0 이면 아무것도 안 한다(buildings.js 의 일반 생성으로 돌아감).
   서향 적삼목과 구조: https://www.aurum.re.kr/Bits/BuildingDoc.aspx?mm=4&num=5182&ss=1
   API: window.IBKCenter = { ready, off, stats, frame:{O,EU,EV,L,D,Y0,YT}, P(u,y,v) } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.IBKCenter={ready:false,off:QS.get("ibk")==="0",stats:{}};
if(API.off)return;
const DONG="64";
const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
let sd=64;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 작은 절차 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb!==false)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
// 흰 노출 콘크리트: 256x128 = 3.6m x 1.8m, 거푸집 판 1.8x0.9m 4장, 판마다 폼타이 구멍 6개
function concreteTex(){const [c,g]=cv(256,128);sd=101;g.fillStyle="#f2f0eb";g.fillRect(0,0,256,128);
  for(let py=0;py<2;py++)for(let px=0;px<2;px++){const k=rnd();g.fillStyle=k<0.5?`rgba(120,116,108,${0.02+rnd()*0.04})`:`rgba(255,255,255,${0.08+rnd()*0.1})`;g.fillRect(px*128,py*64,128,64);}
  for(let i=0;i<3000;i++){const v=rnd();g.fillStyle=v<0.55?`rgba(90,88,84,${0.015+rnd()*0.045})`:`rgba(255,255,255,${0.12*rnd()})`;g.fillRect(rnd()*256,rnd()*128,1+rnd()*3,1+rnd()*2);}
  g.fillStyle="rgba(120,116,110,0.32)";g.fillRect(0,0,256,1);g.fillRect(0,64,256,1);g.fillRect(0,0,1,128);g.fillRect(128,0,1,128);
  g.fillStyle="rgba(95,92,88,0.45)";for(let py=0;py<2;py++)for(let px=0;px<2;px++)for(let i=0;i<3;i++)for(let j=0;j<2;j++){g.beginPath();g.arc(px*128+(i+0.5)*128/3,py*64+(j+0.5)*32,1.8,0,Math.PI*2);g.fill();}
  return tx(c);}
// 유리 커튼월 + 흰 줄무늬 블라인드(사진처럼 밝은 회청색 유리에 블라인드가 많이 내려옴): 256x256 = 4칸(1.5m) x 2층(3.8m)
function glassTex(lit){const [c,g]=cv(256,256);sd=lit?909:808;
  for(let f=0;f<2;f++)for(let k=0;k<4;k++){const x=k*64,y=f*128;
    if(lit){g.fillStyle="#000";g.fillRect(x,y,64,128);if(rnd()<0.6){g.fillStyle=`rgb(${230+rnd()*25|0},${195+rnd()*30|0},${130+rnd()*40|0})`;g.fillRect(x+3,y+3,58,108);}}
    else{const gr=g.createLinearGradient(x,y,x+40,y+128);gr.addColorStop(0,"#a9bec6");gr.addColorStop(0.5,"#7f97a1");gr.addColorStop(1,"#647c86");g.fillStyle=gr;g.fillRect(x,y,64,128);
      g.fillStyle="rgba(235,245,250,0.16)";g.fillRect(x+8,y+4,12,104);}
    const drop=0.35+rnd()*0.62;// 블라인드: 위에서부터 내린 길이
    for(let yy=y+4;yy<y+4+drop*104;yy+=4){g.fillStyle=lit?"rgba(255,236,200,0.55)":"rgba(244,244,238,0.9)";g.fillRect(x+3,yy,58,2);if(!lit){g.fillStyle="rgba(200,200,194,0.5)";g.fillRect(x+3,yy+2,58,1);}}
    g.fillStyle=lit?"#000":"#4c5458";g.fillRect(x,y+114,64,14);// 층 슬래브 띠
    g.fillStyle=lit?"#000":"#3b4246";g.fillRect(x,y,3,128);g.fillRect(x+61,y,3,128);g.fillRect(x,y,64,3);}
  // Clear lobby glazing under the terrace. Reserve one atlas light for it, so
  // the narrow office blinds do not continue across the exhibition entrance.
  const clear=g.createLinearGradient(194,132,250,252);
  clear.addColorStop(0,lit?"#d8c9a2":"#7b969e");clear.addColorStop(.60,lit?"#d5c196":"#536a70");
  clear.addColorStop(1,lit?"#ad9569":"#3a5057");
  g.fillStyle=clear;g.fillRect(193,129,62,126);
  return tx(c);}
// 판석 포장: 128px = 2m, 0.5x0.25m 블록, 회색과 베이지 섞임
function paveTex(){const [c,g]=cv(128,128);sd=4242;g.fillStyle="#86888a";g.fillRect(0,0,128,128);
  for(let r=0;r<16;r++)for(let q=0;q<5;q++){const x=q*32-(r%2?16:0),y=r*8;const k=rnd();const t=k<0.15?[186,180,166]:k<0.3?[140,144,148]:[166+rnd()*22,166+rnd()*20,160+rnd()*18];
    g.fillStyle=`rgb(${t[0]|0},${t[1]|0},${t[2]|0})`;g.fillRect(x+1,y+1,30,6);}
  for(let i=0;i<900;i++){g.fillStyle=`rgba(0,0,0,${rnd()*0.05})`;g.fillRect(rnd()*128,rnd()*128,1,1);}
  return tx(c);}
// 레드시더 나무 결: 32x256 세로 결, 옹이 몇 개(색 차이는 인스턴스 색으로)
function woodTex(){const [c,g]=cv(32,256);sd=3131;g.fillStyle="#d8b38e";g.fillRect(0,0,32,256);
  for(let i=0;i<80;i++){const x=rnd()*32,y=rnd()*256,h=30+rnd()*200,d=rnd()<0.6;g.fillStyle=d?`rgba(129,88,59,${0.12+rnd()*0.25})`:`rgba(240,218,178,${0.1+rnd()*0.2})`;g.fillRect(x,y,1,h);g.fillRect(x,y+h-256,1,h);}
  for(let i=0;i<400;i++){g.fillStyle=`rgba(80,40,15,${rnd()*0.07})`;g.fillRect(rnd()*32,rnd()*256,2,1);}
  for(let i=0;i<3;i++){const x=4+rnd()*24,y=rnd()*256;g.fillStyle="rgba(100,50,22,0.5)";g.beginPath();g.ellipse(x,y,2.2,3.4,0,0,Math.PI*2);g.fill();}
  g.fillStyle="rgba(70,35,12,0.3)";g.fillRect(0,0,1,256);g.fillRect(31,0,1,256);
  return tx(c);}
// 먼 거리용 루버 무늬 면: 256x128 = 가로 6m, 세로 한 면 전체. 폭, 밝기가 다른 나무 띠 + 틈은 투명(뒤 유리가 보임)
function skinTex(){const [c,g]=cv(256,128);sd=5150;g.clearRect(0,0,256,128);let x=0;
  while(x<256){const w=Math.max(5,8+rnd()*8),k=0.75+rnd()*0.35,sh=rnd()<0.5?0.82:1;g.fillStyle=`rgb(${200*k*sh|0},${128*k*sh|0},${78*k*sh|0})`;
    g.fillRect(x,0,w,128);g.clearRect(x,rnd()*126,w,2);g.fillStyle="rgba(255,255,255,0.12)";g.fillRect(x,0,1,128);x+=w+4+rnd()*6;}
  return tx(c);}
// 벽 글자: 위 160px 한글 이름, 아래 96px 영문 이름. 로고 없음
function signTex(){const [c,g]=cv(1024,256);g.clearRect(0,0,1024,256);g.fillStyle="#2c2e30";g.textAlign="center";g.textBaseline="middle";
  const fit=(s,font,y,maxW)=>{g.font=font;SignLettering.line(g,s,512,y,maxW);};
  fit("IBK커뮤니케이션센터","bold 118px 'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif",84,990);
  fit("IBK Communication Center","600 54px 'Noto Sans','Helvetica Neue',Arial,sans-serif",205,760);
  const t=tx(c);t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return t;}

/* ───────── 지오메트리 누적기: 면마다 바깥 법선 n 을 받아 감는 방향을 맞춘다(FrontSide) ───────── */
function Acc(){return {p:[],u:[],c:[]};}
function tri(A,a,b,c,ua,ub,uc,k,n){if(n){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];if(cx*n[0]+cy*n[1]+cz*n[2]<0){let t=b;b=c;c=t;t=ub;ub=uc;uc=t;}}
  A.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);A.u.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1]);for(let i=0;i<3;i++)A.c.push(k[0],k[1],k[2]);}
function quad(A,a,b,c,d,ua,ub,uc,ud,k,n){tri(A,a,b,c,ua,ub,uc,k,n);tri(A,a,c,d,ua,uc,ud,k,n);}
const geoOf=parts=>BuildingGeometry.flatParts(parts);

/* ───────── 짓기 ───────── */
let G=null;
function build(){
  const b=G.B.find(o=>o.dong===DONG);if(!b){console.warn("[IBK] 건물 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const LOW=MOBILE||QS.get("gfx")==="low"||!!(window.GFX&&GFX.tier==="low");
  // The plaza faces southwest. Along this face the stairs rise towards the
  // south corner. The northwest edge is the short glazed return of the lobby.
  const pts=b.p,north=pts.reduce((a,p)=>p[1]<a[1]?p:a),west=pts.reduce((a,p)=>p[0]<a[0]?p:a);
  const diagonal=Math.hypot(north[0]-west[0],north[1]-west[1]);
  const ev=[(north[0]-west[0])/diagonal,(north[1]-west[1])/diagonal],eu=[-ev[1],ev[0]];
  const project=(p,axis)=>(p[0]-west[0])*axis[0]+(p[1]-west[1])*axis[1];
  const U=pts.map(p=>project(p,eu)),V=pts.map(p=>project(p,ev));
  const u0=Math.min(...U),u1=Math.max(...U),v0=Math.min(...V),v1=Math.max(...V);
  const O=[west[0]+eu[0]*u0+ev[0]*v0,west[1]+eu[1]*u0+ev[1]*v0];
  const L=u1-u0,D=v1-v0;// 앞면 길이(약 24m), 깊이(약 28m)
  const W2=(u,v)=>[O[0]+eu[0]*u+ev[0]*v,O[1]+eu[1]*u+ev[1]*v];
  const P=(u,y,v)=>{const w=W2(u,v);return [w[0],y,w[1]];};
  const gL=(u,v)=>{const w=W2(u,v);return gh(w[0],w[1]);};
  const toLocal=(x,z)=>{const dx=x-O[0],dz=z-O[1];return [dx*eu[0]+dz*eu[1],dx*ev[0]+dz*ev[1]];};
  // 바깥 법선(월드)
  const NU=[eu[0],0,eu[1]],NV=[ev[0],0,ev[1]],UP=[0,1,0],DN=[0,-1,0],neg=n=>[-n[0],-n[1],-n[2]];
  /* 높이 */
  const Y0=gL(3,-1)+0.05;// 로비 바닥(앞면 왼쪽, 낮은 쪽)
  const YT=Y0+17.45;// 보이드의 준공 자료에 명시한 지상 4층, 높이 17.4m
  const LB=Y0+4.6,REC=2.2,LEAN=2.4,TX=5,YTR=Y0+5;// 위층 상자 밑(뒤쪽), 로비 들임 깊이, 측벽 기울기, 테라스 연장, 테라스 높이
  const uB1=0.39*L,uB2=0.74*L;// 앞면 상자 밑면: 평평 → 대각선으로 오름 → 평평
  const B=u=>u<=uB1?LB:u>=uB2?Y0+10.2:lerp(LB,Y0+10.2,(u-uB1)/(uB2-uB1));
  const uS0=0.31*L,uS1=0.66*L;// 바깥 계단 시작, 끝(테라스)
  const Ys=Math.max(Y0,gL(uS0,0)+0.02);
  const S=u=>u<=uS0?Ys:u>=uS1?YTR:lerp(Ys,YTR,(u-uS0)/(uS1-uS0));
  const lean=y=>LEAN*clamp((y-LB)/(YT-LB),0,1);

  const C=Acc(),GZ=Acc(),RL=Acc(),SG=Acc(),PV=Acc(),SK=Acc();
  const W=[1,1,1],SOF=[0.86,0.85,0.83],TOP=[0.9,0.9,0.88],DARK=[0.3,0.32,0.34],TREAD=[0.95,0.94,0.92],RISER=[0.82,0.81,0.79],RAILT=[0.62,0.64,0.66];
  const cu=(s,y)=>[s/3.6,y/1.8];// 콘크리트 UV
  const gu=(s,y)=>[s/6,(y-Y0)/7.6];// 유리 UV
  // 앞, 뒤면(v 고정, u 방향 벽). yb, yt 는 u 의 함수. 지형 따라가게 잘게 나눔
  function wallU(A,v,ua,ub,yb,yt,k,n,uvf,step){const m=Math.max(1,Math.ceil(Math.abs(ub-ua)/(step||1.2)));uvf=uvf||cu;
    for(let i=0;i<m;i++){const a=lerp(ua,ub,i/m),c=lerp(ua,ub,(i+1)/m);const a0=yb(a),c0=yb(c),a1=Math.max(a0,yt(a)),c1=Math.max(c0,yt(c));if(a1-a0<0.01&&c1-c0<0.01)continue;
      quad(A,P(a,a0,v),P(c,c0,v),P(c,c1,v),P(a,a1,v),uvf(a,a0),uvf(c,c0),uvf(c,c1),uvf(a,a1),k,n);}}
  // 옆면(u 고정, v 방향 벽)
  function wallV(A,u,va,vb,yb,yt,k,n,uvf,step){const m=Math.max(1,Math.ceil(Math.abs(vb-va)/(step||1.2)));uvf=uvf||cu;
    for(let i=0;i<m;i++){const a=lerp(va,vb,i/m),c=lerp(va,vb,(i+1)/m);const a0=yb(a),c0=yb(c),a1=Math.max(a0,yt(a)),c1=Math.max(c0,yt(c));if(a1-a0<0.01&&c1-c0<0.01)continue;
      quad(A,P(u,a0,a),P(u,c0,c),P(u,c1,c),P(u,a1,a),uvf(a,a0),uvf(c,c0),uvf(c,c1),uvf(a,a1),k,n);}}
  // 수평(또는 u 방향으로 기운) 면
  function flat(A,ua,ub,va,vb,yf,k,n,step){const y=typeof yf==="function"?yf:()=>yf;const m=Math.max(1,Math.ceil(Math.abs(ub-ua)/(step||1.2)));
    for(let i=0;i<m;i++){const a=lerp(ua,ub,i/m),c=lerp(ua,ub,(i+1)/m);quad(A,P(a,y(a),va),P(c,y(c),va),P(c,y(c),vb),P(a,y(a),vb),[a/3.6,va/3.6],[c/3.6,va/3.6],[c/3.6,vb/3.6],[a/3.6,vb/3.6],k,n||UP);}}
  // 상자(밑면 없음), 지역 좌표, 바깥 법선
  function box(A,ua,ub,va,vb,ya,yb,k,kt,bot){if(bot)flat(A,ua,ub,va,vb,ya,SOF,DN,99);const f=()=>ya,t=()=>yb;wallU(A,va,ua,ub,f,t,k,neg(NV),null,99);wallU(A,vb,ua,ub,f,t,k,NV,null,99);wallV(A,ua,va,vb,f,t,k,neg(NU),null,99);wallV(A,ub,va,vb,f,t,k,NU,null,99);flat(A,ua,ub,va,vb,yb,kt||k,UP,99);}
  const gnd=v=>u=>gL(u,v)-0.6,gndV=u=>v=>gL(u,v)-0.6,cst=y=>()=>y;

  let upperUnits=0,lobbyUnits=0;
  // Aluminium curtain-wall frame behind the timber veil, and a different clear
  // tall shopfront below it. Slopes remain connected along the terrace edge.
  function curtain(start,end,low,high,side,offset,lobby){
    const count=Math.max(1,Math.round((end-start)/(lobby?2.1:2.8)));
    for(let i=0;i<count;i++){
      const a=lerp(start,end,i/count),b=lerp(start,end,(i+1)/count),width=b-a;
      const base=Math.max(low(a),low(b)),cap=Math.max(base+.01,high);
      const point=(x,y,z)=>side?P(offset-z,y,a+x):P(a+x,y,offset-z);
      const across=side?NV:NU,out=neg(side?NU:NV);
      const emit=(kind,corners,n)=>{
        const pos=corners.map(([x,y,z])=>point(x,y,z));
        const glass=kind==="glass";
        const uv=corners.map(([x,y])=>glass&&lobby?[.77+.19*x/width,.05+.40*clamp((y-base)/(cap-base),0,1)]:
          glass?gu(a+x,y):cu(a+x,y));
        const normal=[across[0]*n[0]+out[0]*n[2],n[1],across[2]*n[0]+out[2]*n[2]];
        quad(glass?GZ:C,...pos,...uv,glass?W:kind==="reveal"?[.20,.22,.23]:lobby?[.62,.67,.68]:[.25,.28,.30],normal);
      };
      if(base>Math.min(low(a),low(b))+.001){
        const vs=[[0,low(a),-.14],[width,low(b),-.14],[width,base,-.14],[0,base,-.14]];
        emit("glass",vs,[0,0,1]);
      }
      if(high-base<.2)continue;
      const bands=[base];
      if(!lobby)for(let storey=1;storey<=2;storey++){
        const sill=LB+(YT-.45-LB)*storey/3;
        if(sill>base+.4&&sill<high-.4)bands.push(sill);
      }
      bands.push(high);
      for(let row=0;row+1<bands.length;row++){
        const bottom=bands[row],top=bands[row+1];
        const door=lobby&&!side&&a>=.09*L-.01&&b<=.25*L+.01;
        const rail=lobby?[(door?Y0+2.62:Y0+3.00)-bottom].filter(v=>v>.45&&v<top-bottom-.45).map(v=>v/(top-bottom)):[.20];
        FacadeOpening.write(emit,{left:0,right:width,bottom,top,depth:lobby?.22:.12,frame:lobby?.060:.043,
          frameDepth:.068,verticals:door||!lobby?[.5]:[],horizontals:rail});
        if(lobby)lobbyUnits++;else upperUnits++;
      }
    }
  }
  if(window.FacadeOpening){
    curtain(0,L,u=>B(u)+.6,YT-.45,false,0,false);
    curtain(0,D,cst(LB),YT-.45,true,0,false);
  }else{
    wallU(GZ,0,0,L,u=>B(u)+0.6,cst(YT-0.45),W,neg(NV),gu);
    wallV(GZ,0,0,D,cst(LB),cst(YT-0.45),W,neg(NU),gu);
  }
  wallU(GZ,D,0,L,u=>Math.max(LB,gL(u,D)),cst(YT-0.45),W,NV,gu);// 뒤(남동)
  wallU(C,0,0,L,cst(YT-0.45),cst(YT),W,neg(NV));wallV(C,0,0,D,cst(YT-0.45),cst(YT),W,neg(NU));wallU(C,D,0,L,cst(YT-0.45),cst(YT),W,NV);
  const ROOF=[0.66,0.67,0.66],KIT=[0.78,0.79,0.8],KIT2=[0.55,0.57,0.58];
  flat(C,0.5,L+LEAN-0.5,0.5,D-0.5,YT-0.25,ROOF,UP,6);// 평지붕 마감(파라펫 안쪽으로 25cm 낮게)
  wallU(C,0.5,0.5,L+LEAN-0.5,cst(YT-0.25),cst(YT+0.12),TOP,NV);wallU(C,D-0.5,0.5,L+LEAN-0.5,cst(YT-0.25),cst(YT+0.12),TOP,neg(NV));
  wallV(C,0.5,0.5,D-0.5,cst(YT-0.25),cst(YT+0.12),TOP,NU);wallV(C,L+LEAN-0.5,0.5,D-0.5,cst(YT-0.25),cst(YT+0.12),TOP,neg(NU));
  // 루버 윗단 테두리: 상자 둘레를 루버 바깥까지 덮는 얇은 흰 콘크리트 판(파라펫 겸)
  box(C,-0.62,L,-0.62,0.5,YT-0.12,YT+0.12,W,TOP,1);box(C,-0.62,0.5,0.5,D+0.62,YT-0.12,YT+0.12,W,TOP,1);box(C,0.5,L,D-0.5,D+0.62,YT-0.12,YT+0.12,W,TOP,1);
  box(C,L,L+LEAN+0.62,-0.62,D+0.62,YT-0.12,YT+0.12,W,TOP,1);
  // 옥상 설비: 계단실, 승강기 기계실, 실외기 줄, 환기구
  box(C,3,7.4,D-9.5,D-4.5,YT-0.25,YT+3.0,W,TOP);box(C,7.4,9.6,D-7.5,D-4.5,YT-0.25,YT+3.6,W,TOP);
  for(let i=0;i<5;i++){const u=11+i*1.35;box(C,u,u+1.05,D-6,D-5.2,YT-0.25,YT+0.75,KIT,KIT);}
  for(let i=0;i<3;i++){const u=4+i*5.5;box(C,u,u+0.8,6,6.8,YT-0.25,YT+0.6,KIT2,KIT2);}
  // The aerial shows a broad, dark glazed centre surrounded by a light raised frame.
  // Keep the glazing below the curb so it reads as a recess from above.
  const su0=.35*L,su1=.68*L,sv0=.32*D,sv1=.64*D;
  flat(GZ,su0,su1,sv0,sv1,YT-.18,[.46,.53,.50],UP,8);
  for(const u of [su0,su1])box(C,u-.13,u+.13,sv0-.15,sv1+.15,YT-.24,YT+.24,W,TOP);
  for(const v of [sv0,sv1])box(C,su0-.13,su1+.13,v-.13,v+.13,YT-.24,YT+.24,W,TOP);
  for(let j=1;j<4;j++){const u=lerp(su0,su1,j/4);box(C,u-.038,u+.038,sv0,sv1,YT-.18,YT-.08,DARK);}

  /* 2. 기울어진 흰 측벽(남서): 바깥면 + 앞뒤 쐐기 + 들인 곳 끝 벽 */
  {const sl=Math.hypot(LEAN,YT-LB),nl=[NU[0]*(YT-LB)/sl,-LEAN/sl,NU[2]*(YT-LB)/sl];
    // 앞, 뒤 끝은 루버 없는 흰 콘크리트 띠(사진 1의 매끈한 기운 끝벽), 그 사이는 유리 커튼월 + 루버(사진 2처럼 감쌈), 맨 위는 콘크리트 테두리
    const yG=YT-0.45,lG=lean(yG),EA=1.2,EB=D-0.6;
    const lq=(A,a,c,ya,yb,k,uvf)=>quad(A,P(L+lean(ya),ya,a),P(L+lean(ya),ya,c),P(L+lean(yb),yb,c),P(L+lean(yb),yb,a),uvf(a,ya),uvf(c,ya),uvf(c,yb),uvf(a,yb),k,nl);
    const lcu=(v,y)=>[v/3.6,(y-LB)/1.8*sl/(YT-LB)],lgu=(v,y)=>[v/6,(y-Y0)/7.6*sl/(YT-LB)];
    lq(C,0,EA,LB,YT,W,lcu);lq(C,EB,D,LB,YT,W,lcu);lq(C,EA,EB,yG,YT,W,lcu);
    {const n=6;for(let i=0;i<n;i++){const a=lerp(EA,EB,i/n),c=lerp(EA,EB,(i+1)/n);lq(GZ,a,c,LB,yG,W,lgu);}}
    for(const [v,n] of [[0,neg(NV)],[D,NV]]){const ys=[LB,LB+2,LB+5,LB+9,YT];for(let i=0;i+1<ys.length;i++){const ya=ys[i],yb=ys[i+1];quad(C,P(L,ya,v),P(L+lean(ya),ya,v),P(L+lean(yb),yb,v),P(L,yb,v),cu(L,ya),cu(L+lean(ya),ya),cu(L+lean(yb),yb),cu(L,yb),W,n);}}
    wallV(C,L,-0.7,REC,cst(LB),cst(B(L)+0.6),SOF,neg(NU));}
  /* 3. 지그재그 콘크리트 띠(상자 밑면 앞 가장자리) + 들인 곳 천장 */
  wallU(C,-0.7,0,L,B,u=>B(u)+0.6,W,neg(NV),null,0.6);
  flat(C,0,L,-0.7,0,u=>B(u)+0.6,TOP,UP,0.6);
  flat(C,0,L,-0.7,REC,B,SOF,DN,0.6);
  wallV(C,0,-0.7,0,cst(LB),cst(LB+0.6),W,neg(NU));
  /* 4. 1층: 들인 유리벽(로비, 계단 뒤), 왼쪽 옆 아래, 뒤 기단, 측벽 아래 */
  if(window.FacadeOpening){
    const ends=[0,.09*L,.25*L,uB1];
    for(let i=0;i+1<ends.length;i++)curtain(ends[i],ends[i+1],u=>gL(u,REC)-.30,LB,false,REC,true);
    curtain(REC,9,v=>gL(0,v)-.30,LB,true,0,true);
    wallU(GZ,REC,uB1,L,u=>gL(u,REC)-.3,B,W,neg(NV),gu,.8);
  }else{
    wallU(GZ,REC,0,L,u=>gL(u,REC)-.3,B,W,neg(NV),gu,.8);
    wallV(GZ,0,REC,9,v=>gL(0,v)-.3,cst(LB),W,neg(NU),gu);
  }
  wallV(C,0,9,D,gndV(0),cst(LB),W,neg(NU));
  wallU(C,D,0,L,gnd(D),cst(LB),W,NV);
  wallV(C,L,REC,D,gndV(L),cst(LB),W,NU);wallV(C,L,-1.35,REC,gndV(L),cst(LB),SOF,neg(NU));
  // 로비 문: 어두운 문틀(기둥 5개 + 상인방 + 문턱), 유리문은 뒤 유리벽
  {const ua=0.09*L,ub=0.25*L;for(let i=0;i<=4;i++){const u=lerp(ua,ub,i/4);box(C,u-0.06,u+0.06,REC-0.14,REC-0.02,gL(u,REC)-0.3,Y0+2.75,DARK);}
    box(C,ua-0.06,ub+0.06,REC-0.16,REC-0.02,Y0+2.62,Y0+2.8,DARK);box(C,ua-0.06,ub+0.06,REC-0.16,REC-0.02,Y0-0.3,Y0+0.08,DARK);}
  /* 5. 바깥 계단: 디딤판 + 챌판 + 경사 밑면, 앞 띠(난간 벽), 테라스 판, 테라스 연장 블록(기단 벽) */
  {const rise=0.17,n=Math.max(4,Math.round((YTR-Ys)/rise)),run=(uS1-uS0)/n,bot=Math.min(Ys,gL(uS0,0))-0.6;
    for(let k=0;k<n;k++){const ua=uS0+k*run,ub=ua+run,yt=Ys+(k+1)*(YTR-Ys)/n;
      quad(C,P(ua,yt,-1.35),P(ub,yt,-1.35),P(ub,yt,1.9),P(ua,yt,1.9),[ua/1.2,0],[ub/1.2,0],[ub/1.2,2.7],[ua/1.2,2.7],TREAD,UP);
      const yp=k?Ys+k*(YTR-Ys)/n:bot;quad(C,P(ua,yp,-1.35),P(ua,yp,1.9),P(ua,yt,1.9),P(ua,yt,-1.35),[0,yp],[2.7,yp],[2.7,yt],[0,yt],RISER,neg(NU));}
    // 계단 안쪽 옆판(들인 유리벽 앞)과 경사 밑면
    wallU(C,1.9,uS0,uS1,u=>S(u)-0.4,u=>S(u)+0.02,SOF,NV,null,0.8);
    quad(C,P(uS0,Ys-0.4,-1.35),P(uS1,YTR-0.4,-1.35),P(uS1,YTR-0.4,1.9),P(uS0,Ys-0.4,1.9),[0,0],[3,0],[3,1],[0,1],SOF,DN);}
  const bandT=u=>S(u)+0.15,bandB=u=>Math.max(S(u)-0.45,gL(u,-1.6)-0.3);
  wallU(C,-1.6,uS0,L+TX,bandB,bandT,W,neg(NV),null,0.7);wallU(C,-1.35,uS0,uS1,bandB,bandT,W,NV,null,0.7);
  flat(C,uS0,L+TX,-1.6,-1.35,bandT,TOP,UP,0.7);flat(C,uS0,L,-1.6,-1.35,bandB,SOF,DN,0.7);
  wallV(C,uS0,-1.6,-1.35,()=>bandB(uS0),()=>bandT(uS0),W,neg(NU));
  box(C,uS1,L,-1.35,REC,YTR-0.35,YTR,SOF,TOP);flat(C,uS1,L,-1.35,REC,YTR-0.35,SOF,DN,2);// 테라스 판 + 밑면
  // 테라스 연장(측벽 바깥): 앞 기단 벽(이름 글자), 옆, 뒤, 윗면
  const VB=7;
  wallU(C,-1.6,L,L+TX,gnd(-1.6),cst(YTR+0.15),W,neg(NV));wallV(C,L+TX,-1.6,VB,gndV(L+TX),cst(YTR+0.15),W,NU);wallU(C,VB,L,L+TX,gnd(VB),cst(YTR+0.15),W,NV);
  flat(C,L,L+TX,-1.6,VB,YTR,TOP,UP,2.5);
  /* 6. 유리 난간(+ 얇은 금속 손잡이): 계단 띠 위, 테라스 앞, 테라스 연장 옆 */
  {const rk=[1,1,1],RH=1.0;const n=Math.ceil((L+TX-uS0)/1.4);for(let i=0;i<n;i++){const a=lerp(uS0,L+TX,i/n),c=lerp(uS0,L+TX,(i+1)/n);
      quad(RL,P(a,bandT(a),-1.47),P(c,bandT(c),-1.47),P(c,bandT(c)+RH,-1.47),P(a,bandT(a)+RH,-1.47),[0,0],[1,0],[1,1],[0,1],rk);}
    flat(C,uS0,L+TX,-1.51,-1.43,u=>bandT(u)+RH,RAILT,UP,0.7);wallU(C,-1.51,uS0,L+TX,u=>bandT(u)+RH-0.05,u=>bandT(u)+RH,RAILT,neg(NV),null,0.7);
    const m=Math.ceil((VB+1.6)/1.4),y=YTR+0.15,ur=L+TX-0.12;for(let i=0;i<m;i++){const a=lerp(-1.6,VB,i/m),c=lerp(-1.6,VB,(i+1)/m);
      quad(RL,P(ur,y,a),P(ur,y,c),P(ur,y+RH,c),P(ur,y+RH,a),[0,0],[1,0],[1,1],[0,1],rk);}
    box(C,ur-0.04,ur+0.04,-1.6,VB,y+RH-0.05,y+RH,RAILT);}
  /* 7. 이름 글자: 테라스 기단 벽 앞(큰 판) + 로비 위 콘크리트 띠(한글만) */
  {const ua=L+0.25,ub=L+TX-0.25,w=ub-ua,h=w/4;let gm=-1e9;for(let u=ua;u<=ub;u+=0.5)gm=Math.max(gm,gL(u,-1.6));
    const yc=Math.min(Math.max(Y0+3.4,gm+0.35+h/2),YTR-0.1-h/2),y0=yc-h/2,y1=yc+h/2,v=-1.63;
    quad(SG,P(ua,y0,v),P(ub,y0,v),P(ub,y1,v),P(ua,y1,v),[0,0],[1,0],[1,1],[0,1],W,neg(NV));
    const fa=0.03*L,fy0=LB+0.12,fy1=LB+0.5,fb=fa+(fy1-fy0)*1024/(256*.61),fv=-0.73;// 한글 줄만(텍스처 위쪽 0.39~1)
    quad(SG,P(fa,fy0,fv),P(fb,fy0,fv),P(fb,fy1,fv),P(fa,fy1,fv),[0,0.39],[1,0.39],[1,1],[0,1],W,neg(NV));}
  // The free-standing lawn letters sit on one short level footing beside the return.
  const lawnU=L+TX+1.52,lawnV=-2.60,marker=W2(lawnU,lawnV);
  const grades=[-1.55,-.8,0,.8,1.55].map(offset=>{
    const q=W2(lawnU+offset,lawnV-.15);
    return Math.max(gh(...q),window.Roads?.surfaceH?.(...q)||0);
  });
  const lawnY=Math.max(...grades)+.09;
  box(C,lawnU-1.62,lawnU+1.62,lawnV-.20,lawnV+.16,Math.min(...grades)-.08,lawnY,RAILT);
  /* 8. 광장 포장(지면 +7cm): 앞, 왼쪽 옆, 로비 앞 들인 곳. 다른 건물, 차도 위는 건너뜀 */
  const PU0=-7,PU1=L+TX+1.5,PV0=-11,PV1=14,VB2=VB;
  const plazaIn=(u,v)=>(u>=PU0&&u<=PU1&&v>=PV0&&v<=-1.6)||(u>=PU0&&u<0&&v>-1.6&&v<=PV1)||(u>=0&&u<uS0&&v>-1.6&&v<=REC);
  {const cell=1.5;const other=(x,z)=>{const o=G.buildingAt&&G.buildingAt(x,z,0);return o&&o!==b;};
    const road=(x,z)=>{try{return !!(window.Roads&&Roads.roadAt&&Roads.roadAt(x,z));}catch(e){return false;}};
    for(let u=PU0;u<PU1;u+=cell)for(let v=PV0;v<PV1;v+=cell){const uc=u+cell/2,vc=v+cell/2;if(!plazaIn(uc,vc))continue;const w=W2(uc,vc);if(other(w[0],w[1])||road(w[0],w[1]))continue;
      const pa=P(u,gL(u,v)+0.07,v),pb=P(u+cell,gL(u+cell,v)+0.07,v),pc=P(u+cell,gL(u+cell,v+cell)+0.07,v+cell),pd=P(u,gL(u,v+cell)+0.07,v+cell);
      quad(PV,pa,pb,pc,pd,[pa[0]/2,pa[2]/2],[pb[0]/2,pb[2]/2],[pc[0]/2,pc[2]/2],[pd[0]/2,pd[2]/2],W,UP);}}

  /* 재질 */
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const CONC=new T.MeshLambertMaterial({color:"#ffffff",map:concreteTex(),vertexColors:true});
  const GLM=new T.MeshStandardMaterial({color:"#ffffff",map:glassTex(false),emissive:"#ffd9a0",emissiveMap:glassTex(true),emissiveIntensity:0,
    roughness:0.2,metalness:env()?0.3:0,envMap:env(),envMapIntensity:1});
  window.NightLights&&NightLights.patch(GLM,{cells:[4,2],base:0.55});// 밤 창 공통 조절(night-lights.js)
  addEventListener("gwanak:env",e=>{const m=e&&e.detail&&e.detail.envMap;if(m){GLM.envMap=m;GLM.metalness=0.3;GLM.needsUpdate=true;}});
  const RLM=new T.MeshLambertMaterial({color:"#d8eaef",transparent:true,opacity:0.24,depthWrite:false,side:T.DoubleSide});
  const SGM=new T.MeshLambertMaterial({map:signTex(),transparent:true,alphaTest:0.4,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const PVM=new T.MeshLambertMaterial({color:"#ffffff",map:paveTex(),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const WOOD=new T.MeshLambertMaterial({color:"#ffffff",map:woodTex()});
  const SKM=new T.MeshLambertMaterial({color:"#ffffff",map:skinTex(),alphaTest:0.5,side:T.DoubleSide});

  /* 본체 = b.mesh 재사용(클릭, 건물 카드, 부수기, 여행 계절이 그대로) */
  const body=geoOf([C,GZ]);const m=b.mesh;if(m.geometry)m.geometry.dispose();m.geometry=body;m.material=[CONC,GLM];
  m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=true;m.receiveShadow=true;m.userData.ibk=1;
  const grp=new T.Group();grp.name="ibk-center";G.scene.add(grp);
  const lawn={};
  window.CampusInscriptions?.place(lawn,"64-lawn",marker,[-ev[0],-ev[1]],lawnY+.015,2.85,.55);
  window.CampusInscriptions?.mount(m,lawn);
  const rail=new T.Mesh(geoOf([RL]),RLM);rail.name="ibk-rail";rail.renderOrder=2;
  const sign=new T.Mesh(geoOf([SG]),SGM);sign.name="ibk-sign";
  const pave=new T.Mesh(geoOf([PV]),PVM);pave.name="ibk-pave";pave.receiveShadow=true;
  grp.add(rail,sign,pave);

  /* 9. 나무 루버: InstancedMesh 1개. 사진처럼 폭 0.3~0.55m 판을 0.5~0.8m 간격으로, 한 줄을 1~4토막(1~2개 층 높이)으로 끊어
        토막마다 각도를 엇갈려(서쪽 앞면은 더 크게) 톱니 리듬. 저사양도 같은 수(1회 호출), 그림자만 끔 */
  const OFF=.46,detailRadius=MOBILE?95:150;
  let lou=null,louverSteps;
  function* buildLouvers(){
  const LV=[];sd=6464;
  const put=(u,v,y0,y1,w,t,ry)=>{if(y1-y0>0.3)LV.push([u,v,y0,y1,w,t,ry]);};
  const face=(len,at,ya,yb,tang,minS,maxS,twMax)=>{let s=0.18,col=0;const t0=Math.atan2(-tang[1],tang[0]);
    while(s<len-0.12){const y0=ya(s),y1=yb(s);if(y1-y0>1){const span=y1-y0,nseg=clamp(Math.round(span/(3.4+rnd()*2.4)),1,4);const cuts=[y0];
        const ph=rnd()*0.5;for(let i=1;i<nseg;i++)cuts.push(y0+span*clamp((i+ph-0.25)/nseg,0.12,0.92));cuts.push(y1);
        for(let i=0;i<nseg;i++){const sg=((col+i)%2?1:-1);const tw=.98+sg*(.12+rnd()*twMax);const w=.38+rnd()*.13;const pq=at(s);put(pq[0],pq[1],cuts[i]+(i?.035:0),cuts[i+1],w,.085,t0+tw);}}
      s+=lerp(minS,maxS,rnd());col++;}};
  face(L,s=>[s,-OFF],s=>B(s)+0.65,()=>YT+0.02,eu,0.43,0.57,0.45);// 앞면(서쪽 햇빛, 각도 크게)
  yield;
  face(D,s=>[-OFF,s],()=>LB+0.05,()=>YT+0.02,ev,0.47,0.60,0.3);// 왼쪽 옆
  yield;
  face(L,s=>[s,D+OFF],s=>Math.max(LB+0.05,gL(s,D)+0.1),()=>YT+0.02,eu,0.47,0.60,0.3);// 뒤
  // 기운 남서 측면: 루버도 면을 따라 기울여(사진 2) 끝 콘크리트 띠 사이에. 행렬을 직접 만든다
  yield;
  const LVX=[];{const H=YT-LB,sl=Math.hypot(LEAN,H),up=new T.Vector3(NU[0]*LEAN/sl,H/sl,NU[2]*LEAN/sl),nO=new T.Vector3(NU[0]*H/sl,-LEAN/sl,NU[2]*H/sl),tv=new T.Vector3(NV[0],0,NV[2]);
    let s=1.2+0.3,col=0;const x=new T.Vector3(),z=new T.Vector3(),p0=new T.Vector3();
    while(s<D-0.6-0.25){const a0=0.15,a1=sl+0.02,nseg=clamp(Math.round((a1-a0)/(3.4+rnd()*2.4)),1,4),cuts=[a0];const ph=rnd()*0.5;for(let i=1;i<nseg;i++)cuts.push(a0+(a1-a0)*clamp((i+ph-0.25)/nseg,0.12,0.92));cuts.push(a1);
      for(let i=0;i<nseg;i++){const tw=.98+((col+i)%2?1:-1)*(.12+rnd()*.30),w=.38+rnd()*.13,h=cuts[i+1]-cuts[i]-(i?0.08:0);
        x.copy(tv).multiplyScalar(Math.cos(tw)).addScaledVector(nO,Math.sin(tw));z.crossVectors(x,up);
        const q=P(L,LB,s);p0.set(q[0],q[1],q[2]).addScaledVector(up,cuts[i]+(i?0.08:0)).addScaledVector(nO,OFF);
        const M=new T.Matrix4().makeBasis(x.clone().multiplyScalar(w),up.clone().multiplyScalar(h),z.clone().multiplyScalar(.085));M.setPosition(p0);LVX.push(M);}
      s+=lerp(.47,.60,rnd());col++;}}
  {const t0=Math.atan2(-eu[1],eu[0]);let s=uS0+0.3;// 계단, 테라스 아래 나무 살
    while(s<L-0.2){const yb=gL(s,-1.47)-0.15,yt=s<uS1?S(s)-0.45:YTR-0.35;const sw=0.16+rnd()*0.06;put(s,-1.47,yb,yt,sw,0.08,t0);s+=0.4;}}
  yield;
  const LG=new T.BoxGeometry(1,1,1);LG.translate(0,0.5,0);
  lou=new T.InstancedMesh(LG,WOOD,LV.length+LVX.length);lou.name="ibk-louvers";
  {const o=new T.Object3D(),col=new T.Color();LV.forEach((q,i)=>{const [u,v,y0,y1,w,t,ry]=q;const p=W2(u,v);o.position.set(p[0],y0,p[1]);o.rotation.set(0,ry,0);o.scale.set(w,y1-y0,t);o.updateMatrix();lou.setMatrixAt(i,o.matrix);
      // 레드시더: 주황 갈색이 대부분, 일부는 비바람에 바랜 황갈색
      const k=0.82+rnd()*0.26,wx=rnd()<0.22;if(wx)col.setRGB(k*.89,k*.95,k*1.03);else col.setRGB(k,k*(.91+rnd()*.07),k*(.86+rnd()*.11));lou.setColorAt(i,col);});
    LVX.forEach((M,j)=>{const i=LV.length+j;lou.setMatrixAt(i,M);const k=0.82+rnd()*0.26;col.setRGB(k,k*(.92+rnd()*.07),k*(.87+rnd()*.11));lou.setColorAt(i,col);});
    lou.instanceMatrix.needsUpdate=true;if(lou.instanceColor)lou.instanceColor.needsUpdate=true;}
  lou.castShadow=!LOW;lou.receiveShadow=true;lou.computeBoundingSphere();
  grp.add(lou);API.meshes.louvers=lou;
  API.stats.louvers=lou.count;API.stats.tris.louvers=lou.count*12;
  }
  function stepLouvers(deadline){
    louverSteps??=buildLouvers();
    do{if(louverSteps.next().done){louverSteps=null;tick();return true;}}while(performance.now()<deadline);
    return false;
  }
  /* 10. 먼 거리용 루버 무늬 면(같은 자리, 1장) */
  {const yf=YT+0.02;const sk=(n,pa,cuts,ybf)=>{for(let i=1;i<cuts.length;i++){const s0=cuts[i-1],s1=cuts[i],a=pa(s0),c=pa(s1);
        quad(SK,P(a[0],ybf(s0),a[1]),P(c[0],ybf(s1),c[1]),P(c[0],yf,c[1]),P(a[0],yf,a[1]),[s0/6,0],[s1/6,0],[s1/6,1],[s0/6,1],W,n);}};
    // Keep the two corners of the access ramp; flat side walls interpolate the repeating UV directly.
    sk(neg(NV),s=>[s,-OFF],[0,uB1,uB2,L],s=>B(s)+0.65);
    sk(neg(NU),s=>[-OFF,s],[0,D],()=>LB+0.05);
    const segments=Math.ceil(L/1.5),back=Array.from({length:segments+1},(_,i)=>i*L/segments);
    sk(NV,s=>[s,D+OFF],back,s=>Math.max(LB+0.05,gL(s,D)+0.1));
    const H=YT-LB,sl=Math.hypot(LEAN,H),ox=OFF*H/sl,oy=-OFF*LEAN/sl,nl2=[NU[0]*H/sl,-LEAN/sl,NU[2]*H/sl];
    const a=1.2,c=D-.6;
    quad(SK,P(L+ox,LB+oy,a),P(L+ox,LB+oy,c),P(L+LEAN+ox,YT+oy,c),P(L+LEAN+ox,YT+oy,a),[a/6,0],[c/6,0],[c/6,1],[a/6,1],W,nl2);}
  const skin=new T.Mesh(geoOf([SK]),SKM);skin.name="ibk-louver-skin";skin.visible=false;grp.add(skin);

  /* 포장, 계단, 테라스 자리를 '포장된 곳'으로: 풀(render.js), 꽃밭, 소품이 뚫고 나오지 않게 */
  if(window.Roads&&Roads.blocked&&!Roads.blocked._ibk){const orig=Roads.blocked;const f=function(x,z,pad){const q=toLocal(x,z),pd=pad||0;
      if(plazaIn(q[0],q[1])||(q[0]>=uS0-pd&&q[0]<=L+TX+pd&&q[1]>=-1.6-pd&&q[1]<=REC+pd)||(q[0]>=L-pd&&q[0]<=L+TX+pd&&q[1]>=-1.6-pd&&q[1]<=VB2+pd))return true;return orig.apply(this,arguments);};
    f._ibk=1;Roads.blocked=f;}

  /* 높이 정보, 이름표 */
  b.fl=4;b.h=17.45;b.floorSource="서울시 건축물대장 지상 4층·17.45m, 보이드건축사사무소 준공 자료";
  b.top=YT;b.H=YT-b.ground;if(b.labelS)b.labelS.position.y=b.top+5;
  b.ibk={Y0,YT,terrace:YTR};
  const CX=b.c[0],CZ=b.c[1],FARV=MOBILE?450:700;
  API.frame={O,EU:eu,EV:ev,L,D,Y0,YT};API.P=P;API.meshes={body:m,louvers:lou,skin,rail,sign,pave,group:grp};
  API.stats={upperUnits,lobbyUnits,louvers:0,low:LOW,Y0:+Y0.toFixed(2),L:+L.toFixed(1),D:+D.toFixed(1),far:FARV,tris:{body:body.index.count/3,louvers:0,rail:RL.p.length/9,sign:SG.p.length/9,pave:PV.p.length/9,skin:SK.p.length/9},draws:6};
  /* 매 0.3초: 거리 단순화(먼 곳만), 밤 불빛, 반사 */
  const distance=()=>Math.hypot(G.camera.position.x-CX,G.camera.position.z-CZ);
  const tick=()=>{try{const d=distance();const on=m.visible&&!b.collapsed,near=d<FARV;
    if(!lou&&on&&d<detailRadius&&!window.BuildQueue?.slices)stepLouvers(Infinity);
    if(lou)lou.visible=on&&d<detailRadius;
    skin.visible=on&&!lou?.visible;rail.visible=sign.visible=on&&near;pave.visible=near;
    const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;GLM.emissiveIntensity=e*0.9;GLM.envMapIntensity=0.3+0.8*clamp(1-e/0.8,0,1);
    const re=window.Render&&Render.envMap;if(re&&GLM.envMap!==re){GLM.envMap=re;GLM.metalness=0.3;GLM.needsUpdate=true;}
    API.stats.draws=(m.visible?2:0)+(lou?.visible?1:0)+(skin.visible?1:0)+(rail.visible?1:0)+(sign.visible?1:0)+(pave.visible?1:0);}catch(e){}};
  window.BuildQueue?.slices?.("IBK/detail/64",stepLouvers,()=>m.visible&&!b.collapsed&&distance()<detailRadius?distance():Infinity);
  tick();setInterval(tick,300);
  API.ready=true;console.log("[IBK]",JSON.stringify(API.stats));
}

/* ───────── 시작: buildings.js 가 이 건물을 건너뛰므로 순서 무관. 지면 높이는 Roads 준비 뒤가 정확 ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("IBK",f,{dong:"64"}):f)(()=>{try{build();}catch(e){console.warn("[IBK]",e);API.error=String(e);}});
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
