/* 75동 융합관(옛 복지관, 대학신문) + 75-1동 제3학생식당(전망대) 절차 모델 (b75.js), 2026-11-29
   campus.json 의 "복지관"(d 75, OSM 외곽선 약 34x50m, 6층 24m)과 "제3학생식당"(d 75-1, 8각 외곽선, 5층 20.2m)을 사진에 가깝게 다시 짓는다.
   - 근거: 사용자 사진 3장(참고만, 텍스처로 쓰지 않음. 75-1 실사 1장, 75 실사 1장, 75 완공 조감도 4장 모음),
     대학신문 2024-11-03 '75동, 공사 3년 만에 융합관으로 돌아오다'(지상 3층 복지관을 헐고 지하 2층 지상 6층으로, 2024-10 준공식,
     기록관 B2~1층, 총동창회 2층, 대학신문 2~3층, 농생대 4층부터), 총동창신문 '역사연구기록관 첫삽'(2021-11-17 착공, 연면적 10,890㎡,
     설계 유선엔지니어링건축사사무소), 서울대 편의시설 안내(제3식당은 전망대(75-1동) 3층, 4층 편의점과 푸드코트, 5층 두레미담).
   - 75동(지역 좌표 u = 앞면을 따라 동쪽에서 서쪽(사진 왼쪽에서 오른쪽), v = 앞면(북쪽)에서 남쪽 안으로):
     아래 2개 층은 붉은 벽돌 기단(가운데 들인 곳에 좁은 세로창, 서쪽 덩어리에 흰 테두리 가로 띠창, 서쪽 길 쪽 면 북쪽 절반은 크림 석재와
     세로창 4개, 위 모서리에 '75'), 동쪽 앞은 원기둥 2개 필로티 입구 위로 크림 석재 액자 안 2층 높이 유리 박스가 튀어나옴,
     위 4개 층은 크림 석재 세로 핀 격자 상자(층마다 가로 띠, 꼭대기 두꺼운 띠, 왼쪽 위 '75', 앞면 오른쪽 위 2개 층 유리 커튼월 큰 창,
     뒷면 가운데도 큰 창). 앞은 넓은 계단 광장(가운데 화단), 테라스 위에서 입구로 들어간다.
   - 75-1동: 베이지 사각 석재 패널 + 줄눈, 동쪽 입구면 가운데 녹색 유리 커튼월, 입구 위 석재 캐노피 상자, 5층 석재 띠 왼쪽 위 '75-1',
     남쪽 낮은 덩어리(3개 층), 다른 면은 층마다 펀칭 창과 5층 전망 띠창. 입구 앞은 들어 올린 판석 데크(다리처럼 밑이 비어 보임),
     장식 무늬 철제 난간, 회양목 생울타리, 앙상한 나무. 사진 속 현수막 글자는 넣지 않았다.
   - 그리기 호출(두 동 합계 8): 75-1 본체(b.mesh: 석재, 유리) 2 + 75 본체(b.mesh: 석재, 유리, 벽돌) 3 + 장식 InstancedMesh 1
     (석재 줄눈, 핀 격자, 가로 띠, 창 테두리, 난간 기둥과 손잡이, 생울타리, 나뭇가지) + 바닥(데크, 테라스, 계단, 화단) 1 + 글자와 난간 무늬 1.
     보이는 거리(700m, 휴대폰 450m) 안에서는 다 그린다. 그 밖에서만 장식, 바닥, 글자를 숨긴다(본체 5 유지). 저사양도 모양은 같고 그림자만 끔.
   - 면 방향: 모든 면을 바깥 법선 쪽으로 감아 한 면만 그린다(FrontSide). 난간 무늬 판은 등을 맞댄 두 장.
   - 벽돌은 절차 캔버스 텍스처, 유리는 MeshStandard + Render.envMap 반사(gwanak:env 따라감). 밤 창 불빛은 window.NightLights 가 있으면 그 값(0~1),
     없으면 buildings.js 와 같은 G.MATS.brick[1].emissiveIntensity 기준.
   - 충돌, 길찾기 외곽(b.p), 건물 카드, 내부 진입은 그대로(b.mesh 재사용). 실내는 카드 방식이라 조감도의 옛 사진 전시 복도는 넣지 않았다(메모만).
   - ?b75=0 이면 아무것도 안 한다(buildings.js 의 일반 생성으로 돌아감).
   API: window.B75 = { ready, off, stats, f75:{O,EU,EV,L,D,Y0}, f751:{Y1,...}, P75(u,y,v), P751(s,y,d) } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.B75={ready:false,off:QS.get("b75")==="0",stats:{}};
if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
let sd=75;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 절차 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb!==false)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
// 석재 패널: 4x4 판(판마다 밝기 조금씩 다름, 테두리 살짝 어둡게: 멀리서 줄눈이 부드럽게 보이게). 색은 정점색으로 건물마다
function stoneTex(){const [c,g]=cv(256,256);sd=7501;
  for(let r=0;r<4;r++)for(let q=0;q<4;q++){const k=0.9+rnd()*0.1;g.fillStyle=`rgb(${255*k|0},${252*k|0},${246*k|0})`;g.fillRect(q*64,r*64,64,64);
    for(let i=0;i<160;i++){const v=rnd();g.fillStyle=v<0.5?`rgba(110,100,90,${0.03+rnd()*0.05})`:`rgba(255,255,255,${0.1*rnd()})`;g.fillRect(q*64+rnd()*64,r*64+rnd()*64,1+rnd()*2,1);}
    g.fillStyle="rgba(90,82,72,0.22)";g.fillRect(q*64,r*64,64,2);g.fillRect(q*64,r*64,2,64);}
  return tx(c);}
// 붉은 벽돌: 256px = 1.8m x 1.8m, 24줄, 줄마다 반 장 엇갈림, 장마다 색 차이, 줄눈 밝은 회색
function brickTex(){const [c,g]=cv(256,256);sd=7575;g.fillStyle="#cbbfae";g.fillRect(0,0,256,256);
  const rh=256/24,bw=32;
  for(let r=0;r<24;r++){const off=(r%2)*bw/2;for(let q=-1;q<9;q++){const x=q*bw+off,y=r*rh;const k=rnd(),dk=k<0.12?0.78:k<0.2?1.1:0.9+rnd()*0.16;
      g.fillStyle=`rgb(${clamp(177*dk,0,255)|0},${clamp(127*dk*(0.95+rnd()*0.1),0,255)|0},${clamp(106*dk,0,255)|0})`;g.fillRect(x+.76,y+.76,bw-1.52,rh-1.6);
      g.fillStyle=`rgba(60,25,15,${0.08*rnd()})`;g.fillRect(x+1.2,y+rh-3,bw-2.4,1.5);}}
  for(let i=0;i<2500;i++){g.fillStyle=`rgba(${rnd()<0.5?"40,20,10":"255,230,210"},${rnd()*0.07})`;g.fillRect(rnd()*256,rnd()*256,1,1);}
  return tx(c);}
// 유리: 4x4 판(1.5m x 1.95m), 짙은 틀, 판마다 안쪽 그림(천장 조명 띠, 블라인드 조금). lit=밤 불빛 마스크
function glassTex(lit){const [c,g]=cv(256,256);sd=lit?7909:7808;
  for(let r=0;r<4;r++)for(let q=0;q<4;q++){const x=q*64,y=r*64;
    if(lit){g.fillStyle="#000";g.fillRect(x,y,64,64);const on=rnd();if(on<0.62){const w=on<0.3;g.fillStyle=w?`rgb(255,${222+rnd()*25|0},${170+rnd()*40|0})`:`rgb(${225+rnd()*25|0},${235+rnd()*20|0},255)`;g.fillRect(x+3,y+3,58,58);}}
    else{const gr=g.createLinearGradient(x,y,x+24,y+64);const b=0.85+rnd()*0.2;gr.addColorStop(0,`rgb(${178*b|0},${196*b|0},${204*b|0})`);gr.addColorStop(0.55,`rgb(${120*b|0},${138*b|0},${148*b|0})`);gr.addColorStop(1,`rgb(${92*b|0},${108*b|0},${118*b|0})`);
      g.fillStyle=gr;g.fillRect(x,y,64,64);g.fillStyle="rgba(240,246,250,0.18)";g.fillRect(x+8,y+3,9,58);
      if(rnd()<0.35){const dr=8+rnd()*30;for(let yy=y+3;yy<y+3+dr;yy+=3){g.fillStyle="rgba(232,232,226,0.6)";g.fillRect(x+3,yy,58,1.5);}}
      g.fillStyle="rgba(255,255,240,0.25)";g.fillRect(x+6,y+6,52,2);}
    g.fillStyle=lit?"#000":"#3a4146";g.fillRect(x,y,64,3);g.fillRect(x,y,3,64);g.fillRect(x+62,y,2,64);g.fillRect(x,y+62,64,2);}
  return tx(c);}
// 판석 포장: 256px = 4m, 0.5m 판(색 섞임, 줄눈)
function paveTex(){const [c,g]=cv(256,256);sd=7777;g.fillStyle="#8f8c86";g.fillRect(0,0,256,256);
  for(let r=0;r<8;r++)for(let q=0;q<8;q++){const k=rnd();const t=k<0.2?[196,188,172]:k<0.35?[150,150,150]:[176+rnd()*20,172+rnd()*18,162+rnd()*16];
    g.fillStyle=`rgb(${t[0]|0},${t[1]|0},${t[2]|0})`;g.fillRect(q*32+1,r*32+1,30,30);
    for(let i=0;i<40;i++){g.fillStyle=`rgba(0,0,0,${rnd()*0.06})`;g.fillRect(q*32+1+rnd()*30,r*32+1+rnd()*30,1,1);}}
  return tx(c);}
// 글자와 난간 무늬: 위 왼쪽 '75-1'(짙은 금속), 위 오른쪽 '75'(검정), 아래 절반 철제 난간 장식 판(타원 고리 + 세로 살, 투명 배경)
function signTex(){const [c,g]=cv(512,256);g.clearRect(0,0,512,256);g.textAlign="center";g.textBaseline="middle";
  const fit=(s,font,cx,cy,maxW,col)=>{g.font=font;g.fillStyle=col;SignLettering.line(g,s,cx,cy,maxW);};
  fit("75-1","600 104px 'Helvetica Neue',Arial,sans-serif",128,66,236,"#4d5156");
  fit("75","bold 112px 'Helvetica Neue',Arial,sans-serif",384,66,200,"#1d1e20");
  g.strokeStyle="#3c4044";g.lineWidth=5;const y0=136,y1=252;
  g.strokeRect(4,y0,504,y1-y0);
  for(let i=0;i<8;i++){const cx=32+i*64;g.beginPath();g.ellipse(cx,(y0+y1)/2,22,44,0,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(cx+32,y0);g.lineTo(cx+32,y1);g.stroke();
    g.beginPath();g.ellipse(cx,(y0+y1)/2,8,16,0,0,Math.PI*2);g.stroke();}
  g.beginPath();g.moveTo(4,(y0+y1)/2);g.lineTo(508,(y0+y1)/2);g.stroke();
  const t=tx(c);t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return t;}

/* ───────── 지오메트리 누적기: 면마다 바깥 법선 n 으로 감는 방향을 맞춘다 ───────── */
function Acc(){return {p:[],u:[],c:[]};}
function tri(A,a,b,c,ua,ub,uc,k,n){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];if(cx*n[0]+cy*n[1]+cz*n[2]<0){let t=b;b=c;c=t;t=ub;ub=uc;uc=t;}
  A.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);A.u.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1]);for(let i=0;i<3;i++)A.c.push(k[0],k[1],k[2]);}
function quad(A,a,b,c,d,ua,ub,uc,ud,k,n){tri(A,a,b,c,ua,ub,uc,k,n);tri(A,a,c,d,ua,uc,ud,k,n);}
const geoOf=parts=>BuildingGeometry.flatParts(parts);
const UP=[0,1,0],DN=[0,-1,0];

/* ───────── 장식 인스턴스(상자 1종, 밑면 중심 기준, 축 벡터로 크기와 방향) ───────── */
const INST=[];
function ibox(px,py,pz,ax,ay,az,col){// ax, ay, az = 크기를 곱한 축 벡터 [x,y,z]
  INST.push({px,py,pz,ax,ay,az,col});}

/* ───────── 벽 프레임: 직선 벽 a→b, 바깥 법선 n(수평). pos(s, y, d) ───────── */
function frame(a,b,nOut){const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);const t=[dx/L,dz/L];let n=[t[1],-t[0]];if(nOut&&n[0]*nOut[0]+n[1]*nOut[1]<0)n=[-n[0],-n[1]];
  return {a,b,t,n,L,pos:(s,y,d)=>[a[0]+t[0]*s+n[0]*(d||0),y,a[1]+t[1]*s+n[1]*(d||0)],N:[n[0],0,n[1]],Tn:[t[0],0,t[1]]};}

/* 파사드: 벽 한 면을 단단한 부분(석재 또는 벽돌)과 창(들인 유리)으로 나눠 짓는다.
   o = {acc, col, ybot(s), ytop(s), wins:[{s0,s1,y0,y1,tint,rec,uv:"grid"|"fit",rv:[아래,위,왼,오],frame}], joints:{PW,PH,yref,col}|null,
        uvS(s,y), glass, glassUV(s,y), sOff} */
function facade(E,o){const L=E.L,wins=(o.wins||[]).filter(w=>w.s1>w.s0+0.05&&w.y1>w.y0+0.05);
  const br=new Set([0,L]);for(const w of wins){br.add(clamp(w.s0,0,L));br.add(clamp(w.s1,0,L));}for(let s=3.1;s<L;s+=3.1)br.add(s);
  const bs=[...br].sort((a,b)=>a-b);const solid=[];
  const uvS=o.uvS||((s,y)=>[s,y]);
  for(let i=0;i+1<bs.length;i++){const a=bs[i],c=bs[i+1];if(c-a<0.005)continue;const mid=(a+c)/2;
    const ws=wins.filter(w=>w.s0<=mid&&w.s1>=mid).sort((p,q)=>p.y0-q.y0);
    let ya=o.ybot(a),yc=o.ybot(c);const ta=o.ytop(a),tc=o.ytop(c);
    const put=(y0a,y0c,y1a,y1c)=>{if(y1a-y0a<0.01&&y1c-y0c<0.01)return;
      quad(o.acc,E.pos(a,y0a),E.pos(c,y0c),E.pos(c,y1c),E.pos(a,y1a),uvS(a,y0a),uvS(c,y0c),uvS(c,y1c),uvS(a,y1a),o.col,E.N);
      solid.push([a,c,Math.max(y0a,y0c),Math.min(y1a,y1c)]);};
    for(const w of ws){if(w.y0>Math.min(ya,yc)+0.01)put(ya,yc,Math.max(ya,w.y0),Math.max(yc,w.y0));ya=Math.max(ya,w.y1);yc=Math.max(yc,w.y1);}
    put(ya,yc,Math.max(ya,ta),Math.max(yc,tc));}
  // 창: 들인 유리 + 둘레 면(위, 아래, 양옆)
  for(const w of wins){const s0=clamp(w.s0,0,L),s1=clamp(w.s1,0,L),r=w.rec==null?0.18:w.rec,k=w.tint||[1,1,1],G=o.glass;
    let uv;if(w.uv==="fit"){const pi=(rnd()*4|0)*0.25,pj=(rnd()*4|0)*0.25,fx=Math.max(1,Math.round((s1-s0)/1.6)),fy=Math.max(1,Math.round((w.y1-w.y0)/2.0));
        uv=(s,y)=>[pi+(s-s0)/(s1-s0)*0.25*Math.min(fx,4),pj+(y-w.y0)/(w.y1-w.y0)*0.25*Math.min(fy,4)];}
    else uv=o.glassUV||((s,y)=>[s/6,y/7.8]);
    quad(G,E.pos(s0,w.y0,-r),E.pos(s1,w.y0,-r),E.pos(s1,w.y1,-r),E.pos(s0,w.y1,-r),uv(s0,w.y0),uv(s1,w.y0),uv(s1,w.y1),uv(s0,w.y1),k,E.N);
    const rv=w.rv||[1,1,1,1],RK=o.revealCol||o.col,ru=(a,b)=>[a,b];
    if(r>0.01){
      if(rv[0])quad(o.acc,E.pos(s0,w.y0,0),E.pos(s1,w.y0,0),E.pos(s1,w.y0,-r),E.pos(s0,w.y0,-r),ru(s0,0),ru(s1,0),ru(s1,r),ru(s0,r),RK,UP);
      if(rv[1])quad(o.acc,E.pos(s0,w.y1,0),E.pos(s1,w.y1,0),E.pos(s1,w.y1,-r),E.pos(s0,w.y1,-r),ru(s0,0),ru(s1,0),ru(s1,r),ru(s0,r),RK,DN);
      if(rv[2]&&s0>0.01)quad(o.acc,E.pos(s0,w.y0,0),E.pos(s0,w.y1,0),E.pos(s0,w.y1,-r),E.pos(s0,w.y0,-r),ru(0,w.y0),ru(0,w.y1),ru(r,w.y1),ru(r,w.y0),RK,E.Tn);
      if(rv[3]&&s1<L-0.01)quad(o.acc,E.pos(s1,w.y0,0),E.pos(s1,w.y1,0),E.pos(s1,w.y1,-r),E.pos(s1,w.y0,-r),ru(0,w.y0),ru(0,w.y1),ru(r,w.y1),ru(r,w.y0),RK,[-E.Tn[0],0,-E.Tn[2]]);}
    if(w.screen){
      const dark=[.16,.22,.22],base=o.screenBase,sx=o.screenStart;
      // The green entrance spans multiple wall sections. Keep shared mullions
      // and transoms on the same grid on both sides of the recessed door.
      for(let j=Math.ceil((s0-sx+.025)/1.5);sx+j*1.5<s1-.025;j++){
        const p=E.pos(sx+j*1.5,w.y0,-r+.048);
        ibox(p[0],p[1],p[2],[E.t[0]*.074,0,E.t[1]*.074],[0,w.y1-w.y0,0],[E.n[0]*.095,0,E.n[1]*.095],dark);
      }
      for(let j=Math.ceil((w.y0-base+.025)/1.95);base+j*1.95<w.y1-.025;j++){
        const p=E.pos((s0+s1)/2,base+j*1.95-.031,-r+.033);
        ibox(p[0],p[1],p[2],[E.t[0]*(s1-s0),0,E.t[1]*(s1-s0)],[0,.062,0],[E.n[0]*.066,0,E.n[1]*.066],dark);
      }
    }
    if(w.frame){const fw=0.11,fd=0.07,FC=w.frameCol||[0.95,0.95,0.93],tt=E.t,nn=E.n,ax=(l)=>[tt[0]*l,0,tt[1]*l],az=[nn[0]*fd,0,nn[1]*fd];
      const pb=(s,y)=>{const p=E.pos(s,y,fd/2-0.005);return p;};
      let p=pb((s0+s1)/2,w.y0-fw);ibox(p[0],p[1],p[2],ax(s1-s0+2*fw),[0,fw,0],az,FC);
      p=pb((s0+s1)/2,w.y1);ibox(p[0],p[1],p[2],ax(s1-s0+2*fw),[0,fw,0],az,FC);
      p=pb(s0-fw/2,w.y0);ibox(p[0],p[1],p[2],ax(fw),[0,w.y1-w.y0,0],az,FC);
      p=pb(s1+fw/2,w.y0);ibox(p[0],p[1],p[2],ax(fw),[0,w.y1-w.y0,0],az,FC);
      if(w.mull){const n=Math.max(1,Math.round((s1-s0)/w.mull));for(let i=1;i<n;i++){const s=lerp(s0,s1,i/n);p=E.pos(s,w.y0,-r+0.04);ibox(p[0],p[1],p[2],ax(0.07),[0,w.y1-w.y0,0],[nn[0]*0.08,0,nn[1]*0.08],FC);}}}}
  // 줄눈(석재만): 같은 높이의 가로 줄눈은 이어 붙여 인스턴스 하나로
  if(o.joints){const J=o.joints,hs=new Map(),tt=E.t,nn=E.n,th=0.03,jw=0.035;
    for(const [a,c,y0,y1] of solid){if(y1-y0<0.1)continue;
      for(let k=Math.ceil((y0+0.05-J.yref)/J.PH);J.yref+k*J.PH<y1-0.05;k++){if(!hs.has(k))hs.set(k,[]);hs.get(k).push([a,c]);}
      const so=o.sOff||0;for(let k=Math.ceil((a+so-1e-6)/J.PW);k*J.PW-so<c-1e-6;k++){const s=k*J.PW-so;if(s<0.08||s>L-0.08)continue;const p=E.pos(s,y0,0.006);
        ibox(p[0],p[1],p[2],[tt[0]*jw,0,tt[1]*jw],[0,y1-y0,0],[nn[0]*th,0,nn[1]*th],J.col);}}
    for(const [k,segs] of hs){segs.sort((p,q)=>p[0]-q[0]);const m=[];for(const sg of segs){const l=m[m.length-1];if(l&&sg[0]<=l[1]+1e-4)l[1]=Math.max(l[1],sg[1]);else m.push(sg.slice());}
      const y=J.yref+k*J.PH;for(const [a,c] of m){const p=E.pos((a+c)/2,y-jw/2,0.006);ibox(p[0],p[1],p[2],[tt[0]*(c-a),0,tt[1]*(c-a)],[0,jw,0],[nn[0]*th,0,nn[1]*th],J.col);}}}
  return solid;}

/* 다각형 도우미 */
const pip=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
function outN(poly,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);let n=[dz/L,-dx/L];const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(pip(m[0]+n[0]*0.3,m[1]+n[1]*0.3,poly))n=[-n[0],-n[1]];return n;}
function clipZ(poly,zc,keepLess){const out=[],inn=p=>keepLess?p[1]<=zc:p[1]>=zc;
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];const ia=inn(a),ib=inn(b);if(ia)out.push(a);
    if(ia!==ib){const t=(zc-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*t,zc]);}}
  return out;}
function roofPoly(A,poly,y,col,uvk){const sh=poly.map(p=>new T.Vector2(p[0],p[1]));const tris=T.ShapeUtils.triangulateShape(sh,[]);
  for(const t of tris){const a=poly[t[0]],b=poly[t[1]],c=poly[t[2]];tri(A,[a[0],y,a[1]],[b[0],y,b[1]],[c[0],y,c[1]],[a[0]/uvk,a[1]/uvk],[b[0]/uvk,b[1]/uvk],[c[0]/uvk,c[1]/uvk],col,UP);}}
function clean(p){const o=[];for(const q of p){const l=o[o.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.4)o.push(q);}if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.4)o.pop();return o;}

/* ───────── 짓기 ───────── */
let G=null;
function build(){
  const b1=G.B.find(o=>o.dong==="75-1"),b5=G.B.find(o=>o.dong==="75");if(!b1||!b5){console.warn("[B75] 건물 없음");API.error="no building";return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const LOW=MOBILE||QS.get("gfx")==="low"||!!(window.GFX&&GFX.tier==="low");
  const roadAt=(x,z)=>{try{return !!(window.Roads&&Roads.roadAt&&Roads.roadAt(x,z));}catch(e){return false;}};
  const other=(x,z,own)=>{const o=G.buildingAt&&G.buildingAt(x,z,0);return o&&!own.includes(o);};
  const OWN=[b1,b5];
  // 색
  const BEIGE=[.95,.94,.90],BEIGE_J=[0.6,0.58,0.54],CREAM=[0.96,0.92,0.83],CREAM_J=[0.74,0.7,0.62],FIN=[0.95,0.91,0.82],ROOF=[0.6,0.6,0.59],
    WHITE=[0.96,0.96,0.94],STEEL=[0.27,0.29,0.31],SOFF=[0.84,0.81,0.75],BR=[1,1,1],G751=[.24,.57,.48],G75=[0.86,0.94,1],DOOR=[0.32,0.38,0.38],KIT=[0.72,0.73,0.74];
  const S1=Acc(),GL1=Acc(),S5=Acc(),GL5=Acc(),BK5=Acc(),PV=Acc(),SG=Acc();
  const deckTrees=[];
  const surf=[];// 걷는 면 [판별(x,z)→높이|null]

  /* ================= 75-1동 제3학생식당 ================= */
  const p1=clean(b1.p);
  // 동쪽 입구면 기준선: 남북으로 긴 가장 동쪽 변(사진 정면)
  let eI=0,eBest=-1e9;for(let i=0;i<p1.length;i++){const a=p1[i],c=p1[(i+1)%p1.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);const n=outN(p1,a,c);const sc=n[0]*L;if(sc>eBest){eBest=sc;eI=i;}}
  const EA=p1[eI],EB=p1[(eI+1)%p1.length];
  const F1=frame(EA,EB,outN(p1,EA,EB));// t ≈ 남쪽, n ≈ 동쪽
  const zOf=(s)=>F1.pos(s,0,0)[2];
  // 입구 데크 범위(F1 의 s): 보행로가 닿는 곳(z≈605) 둘레
  const sEnt=(605-EA[1])/F1.t[1];
  const DS0=sEnt-9,DS1=sEnt+12;
  let gMax=-1e9,gFac=-1e9;for(let s=DS0;s<=DS1;s+=1.5)for(let d=0;d<=5;d+=1){const q=F1.pos(s,0,d);gMax=Math.max(gMax,gh(q[0],q[2]));}
  for(let s=DS0;s<=DS1;s+=1.5){const q=F1.pos(s,0,0.3);gFac=Math.max(gFac,gh(q[0],q[2]));}
  const Y1=Math.max(gMax+0.3,gFac+0.45);
  const FH1=3.9,HB=Y1+20.2,HA=Y1+13.0;
  const zc=EA[1]+(sEnt+20)*F1.t[1];// 남쪽 낮은 덩어리 경계(z)
  const PB=clipZ(p1,zc,true),PA=clipZ(p1,zc,false);
  const J1={PW:1.2,PH:0.8,yref:Y1,col:BEIGE_J};
  const uv1=(off)=>(s,y)=>[(s+off)/4.8,(y-Y1)/3.2];
  const ybot=(E)=>(s)=>{const q=E.pos(s,0,0);return gh(q[0],q[2])-0.6;};
  const gUV1=(off)=>(s,y)=>[(s+off)/6,(y-Y1)/7.8];
  let perim=0;
  function mass1(poly,top,isB){
    for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length];if(Math.hypot(c[0]-a[0],c[1]-a[1])<0.3)continue;
      const cut=Math.abs(a[1]-zc)<0.01&&Math.abs(c[1]-zc)<0.01;
      const E=frame(a,c,outN(poly,a,c));const off=perim;perim+=E.L;
      const east=E.n[0]>0.85;const wins=[];
      let yb=ybot(E);if(cut){if(!isB)continue;yb=()=>HA-0.85;}
      const floors=isB?5:3;
      if(east&&isB){// 입구면: 녹색 커튼월(문 부분은 짙게), 커튼월 위 석재 띠, 북쪽 끝 석재
        const sz=z=>(z-a[1])/E.t[1];const cz0=EA[1]+(sEnt-7.5)*F1.t[1],cz1=zc-1.5,dz0=EA[1]+(sEnt-3.6)*F1.t[1],dz1=EA[1]+(sEnt+3.6)*F1.t[1];
        const s0=clamp(sz(cz0),0,E.L),s1=clamp(sz(cz1),0,E.L),d0=clamp(sz(dz0),0,E.L),d1=clamp(sz(dz1),0,E.L);const yG=Y1+15.6;
        const cw=(x0,x1,y0,y1,tint)=>{if(x1>x0+0.05)wins.push({s0:x0,s1:x1,y0,y1,tint,screen:true,rec:0.14,rv:[1,1,x0>s0-0.01&&x0<s0+0.01,x1>s1-0.01&&x1<s1+0.01]});};
        cw(s0,Math.min(d0,s1),Y1,yG,G751);cw(Math.max(d1,s0),s1,Y1,yG,G751);
        if(d1>d0+0.05){wins.push({s0:Math.max(d0,s0),s1:Math.min(d1,s1),y0:Y1,y1:Y1+3.0,tint:DOOR,screen:true,rec:0.14,rv:[1,0,0,0]});wins.push({s0:Math.max(d0,s0),s1:Math.min(d1,s1),y0:Y1+3.0,y1:yG,tint:G751,screen:true,rec:0.14,rv:[0,1,0,0]});}
        // 5층 석재 띠의 작은 창(사진 오른쪽 위)
        const zw=EA[1]+(sEnt-11.5)*F1.t[1],sw=sz(zw);if(sw>0.5&&sw<E.L-2)wins.push({s0:sw,s1:sw+1.4,y0:Y1+16.6,y1:Y1+17.9,tint:[0.4,0.45,0.46],rec:0.2,uv:"fit"});
        // 남쪽 낮은 덩어리 쪽으로 커튼월이 닿지 않는 곳(북쪽 끝)에는 펀칭 창 몇 개
        for(let f=0;f<4;f++){const y=Y1+f*FH1+1.0;for(let s=0.9;s+1.6<Math.min(s0,E.L)-0.7;s+=3.2)wins.push({s0:s,s1:s+1.6,y0:y,y1:y+1.6,uv:"fit",tint:G751});}
      }else if(!cut&&east&&!isB){
        // The low dining wing has two continuous, shallow ribbons in the official elevation.
        for(const f of [1,2])wins.push({s0:.7,s1:E.L-.7,y0:Y1+f*FH1+.88,y1:Y1+f*FH1+1.98,frame:true,mull:1.45,tint:G751,rec:.24});
      }else if(!cut&&isB&&(E.n[1]<-.89||E.n[0]<-.94)){
        const west=E.n[0]<-.94,corner=west?E.L:Math.min(E.L,11.5);
        const middle=E.pos(corner/2,0,.15),service=gh(middle[0],middle[2])+.12;
        if(service<Y1-.46)wins.push({s0:.12,s1:corner,y0:service,y1:Y1-.07,tint:G751,screen:true,rec:.19});
        for(let f=0;f<5;f++){
          const y=Y1+f*FH1;
          wins.push({s0:.12,s1:corner,y0:y+.08,y1:y+FH1-.12,tint:G751,screen:true,rec:.19});
          if(!west){
            for(let u=corner+4.8;u+1.6<E.L;u+=8.8)wins.push({s0:u,s1:u+(f===0?1.75:1.12),y0:y+.94,y1:y+(f===0?3.15:2.45),rec:.24,uv:"fit",tint:DOOR});
          }
        }
      }else if(!cut){// 펀칭 창(층마다), 5층은 전망 띠창
        const bay=3.4,ww=2.0,n=Math.floor((E.L-1.4)/bay);const st=(E.L-n*bay)/2;
        for(let f=0;f<floors;f++){const y=Y1+f*FH1+1.0;
          if(isB&&f===4){if(E.L>3)wins.push({s0:0.9,s1:E.L-0.9,y0:Y1+f*FH1+0.7,y1:Y1+f*FH1+3.1,tint:G751,rec:0.16});continue;}
          for(let k=0;k<n;k++){const s=st+k*bay+(bay-ww)/2;const q=E.pos(s+ww/2,0,0);if(gh(q[0],q[2])>y-0.3)continue;wins.push({s0:s,s1:s+ww,y0:y,y1:y+1.6,uv:"fit",tint:G751});}}}
      facade(E,{acc:S1,col:BEIGE,ybot:yb,ytop:()=>top,wins,joints:J1,uvS:uv1(off),glass:GL1,glassUV:gUV1(off),screenBase:Y1,screenStart:-off,sOff:off,revealCol:SOFF});
      // 위 두겁(장식 인스턴스) + 안쪽 파라펫 면 + 지붕
      if(!cut||isB){const q=E.pos(E.L/2,top-0.02,-0.15);ibox(q[0],q[1],q[2],[E.t[0]*(E.L+0.3),0,E.t[1]*(E.L+0.3)],[0,0.16,0],[E.n[0]*0.5,0,E.n[1]*0.5],[0.8,0.78,0.73]);}
      if(!cut){const n=[-E.N[0],0,-E.N[2]];quad(S1,E.pos(0,top-0.8,-0.05),E.pos(E.L,top-0.8,-0.05),E.pos(E.L,top,-0.05),E.pos(0,top,-0.05),[0,0],[E.L/4.8,0],[E.L/4.8,0.25],[0,0.25],SOFF,n);}
    }
    roofPoly(S1,poly,top-0.8,ROOF,4.8);}
  mass1(PA,HA,false);mass1(PB,HB,true);
  // A narrow maintenance walk follows the west glass corner down the wooded slope.
  const westAccess=frame([-252.5,579.1],[-241.4,594.2],[1,-1]);
  for(let u=0;u<westAccess.L;u+=.74){
    const end=Math.min(westAccess.L,u+.74);
    const v=(s,d)=>{const p=westAccess.pos(s,0,d);p[1]=gh(p[0],p[2])+.067;return p;};
    const a=v(u,-1.28),b=v(end,-1.28),c=v(end,1.28),d=v(u,1.28);
    quad(PV,a,b,c,d,[0,u/4],[0,end/4],[.64,end/4],[.64,u/4],[.77,.78,.72],UP);
  }

  // 옥상 설비(75-1): 계단실, 실외기
  function boxW(A,cx,cz,hx,hz,y0,y1,col,ang){const c=Math.cos(ang||0),s=Math.sin(ang||0);const P=(u,v,y)=>[cx+u*c-v*s,y,cz+u*s+v*c];
    const fc=[[[hx,-hz],[hx,hz],[1,0]],[[hx,hz],[-hx,hz],[0,1]],[[-hx,hz],[-hx,-hz],[-1,0]],[[-hx,-hz],[hx,-hz],[0,-1]]];
    for(const [p,q,nn] of fc){const n=[nn[0]*c-nn[1]*s,0,nn[0]*s+nn[1]*c];quad(A,P(p[0],p[1],y0),P(q[0],q[1],y0),P(q[0],q[1],y1),P(p[0],p[1],y1),[0,0],[1,0],[1,1],[0,1],col,n);}
    quad(A,P(-hx,-hz,y1),P(hx,-hz,y1),P(hx,hz,y1),P(-hx,hz,y1),[0,0],[1,0],[1,1],[0,1],col,UP);}
  {const cB=PB.reduce((s,p)=>[s[0]+p[0]/PB.length,s[1]+p[1]/PB.length],[0,0]);const ang=Math.atan2(F1.t[1],F1.t[0]);
    if(!window.RoofKit?.own("75-1"))boxW(S1,cB[0]-4,cB[1],3.2,2.4,HB-0.8,HB+2.6,BEIGE,ang);if(!window.RoofKit?.own("75-1"))for(let i=0;i<4;i++)boxW(S1,cB[0]+5,cB[1]-6+i*1.6,0.6,0.5,HB-0.8,HB+0.1,KIT,ang);}
  // 입구 캐노피: 석재 상자(바깥으로 2.6m, 두께 1.2m) + 밑면
  {const c0=sEnt-5.2,c1=sEnt+5.2,ya=Y1+4.0,yb=Y1+5.2,d0=-0.3,d1=2.6,E=F1,uvq=[[0,0],[1,0],[1,0.4],[0,0.4]];
    const P=(s,y,d)=>E.pos(s,y,d),nT=E.Tn,nN=E.N;
    quad(S1,P(c0,ya,d1),P(c1,ya,d1),P(c1,yb,d1),P(c0,yb,d1),[c0/4.8,0],[c1/4.8,0],[c1/4.8,0.4],[c0/4.8,0.4],BEIGE,nN);
    quad(S1,P(c0,ya,d0),P(c0,ya,d1),P(c0,yb,d1),P(c0,yb,d0),...uvq,BEIGE,[-nT[0],0,-nT[2]]);
    quad(S1,P(c1,ya,d0),P(c1,ya,d1),P(c1,yb,d1),P(c1,yb,d0),...uvq,BEIGE,nT);
    quad(S1,P(c0,yb,d0),P(c1,yb,d0),P(c1,yb,d1),P(c0,yb,d1),...uvq,[0.8,0.78,0.73],UP);
    quad(S1,P(c0,ya,d0),P(c1,ya,d0),P(c1,ya,d1),P(c0,ya,d1),...uvq,SOFF,DN);
    // 캐노피 줄눈(앞면 세로)
    for(let s=c0+1.2;s<c1-0.1;s+=1.2){const q=P(s,ya,d1+0.006);ibox(q[0],q[1],q[2],[nT[0]*0.035,0,nT[2]*0.035],[0,yb-ya,0],[nN[0]*0.03,0,nN[2]*0.03],BEIGE_J);}
    {const q=P((c0+c1)/2,ya+0.58,d1+0.006);ibox(q[0],q[1],q[2],[nT[0]*(c1-c0),0,nT[2]*(c1-c0)],[0,0.035,0],[nN[0]*0.03,0,nN[2]*0.03],BEIGE_J);}}
  // '75-1' 글자: 5층 석재 띠 왼쪽(남쪽) 위
  {const zt=zc-2.2,s=(zt-EA[1])/F1.t[1],w=3.0,h=w/2,y0=Y1+16.5;const d=0.03;
    const pA=F1.pos(s,y0,d),pB=F1.pos(s-w,y0,d),pC=F1.pos(s-w,y0+h,d),pD=F1.pos(s,y0+h,d);
    // 바깥(동쪽)에서 볼 때 왼쪽이 남쪽(+s). 글자 왼쪽 = s 큰 쪽
    quad(SG,pA,pB,pC,pD,[0,0.5],[0.5,0.5],[0.5,1],[0,1],[1,1,1],F1.N);}

  /* 75-1 입구 데크(들어 올린 판석, 밑은 어둡게 비어 보임) + 계단 + 장식 난간 + 생울타리 + 앙상한 나무 */
  let DW=5.2;// 바깥 폭: 차도에 닿으면 줄인다
  const stepsN1=Math.max(1,Math.min(5,Math.ceil((Y1-gMax+0.15)/0.16)));const RUN1=0.36;
  for(;DW>2.2;DW-=0.3){let hit=false;for(let s=DS0;s<=DS1&&!hit;s+=1)for(let d=0;d<=DW+stepsN1*RUN1;d+=0.7){const q=F1.pos(s,0,d);if(roadAt(q[0],q[2])||other(q[0],q[2],OWN)){hit=true;break;}}if(!hit)break;}
  const PVC=[1,1,1],EDGE=[0.92,0.9,0.86],SKIRT=[0.28,0.28,0.29];
  const pvUV=q=>[q[0]/4,q[2]/4];
  {const E=F1,P=(s,y,d)=>E.pos(s,y,d);
    // The deck is planar. World-space UVs repeat the paving across one quad.
    const deck=[P(DS0,Y1,-.3),P(DS1,Y1,-.3),P(DS1,Y1,DW),P(DS0,Y1,DW)];
    quad(PV,...deck,...deck.map(pvUV),PVC,UP);
    // 슬래브 가장자리(0.28m) + 안쪽으로 들인 어두운 밑단(다리 밑처럼)
    const edge=(s0,s1,d,n,isS)=>{const m=Math.max(1,Math.ceil(Math.abs(s1-s0)/1.5));for(let i=0;i<m;i++){const a=lerp(s0,s1,i/m),c=lerp(s0,s1,(i+1)/m);
        const A=isS?P(d,0,a):P(a,0,d),C=isS?P(d,0,c):P(c,0,d);
        quad(PV,[A[0],Y1-0.28,A[2]],[C[0],Y1-0.28,C[2]],[C[0],Y1,C[2]],[A[0],Y1,A[2]],[0,0],[1,0],[1,0.07],[0,0.07],EDGE,n);
        const di=isS?null:d-0.45;const A2=isS?P(d+(n===E.Tn?-0.45:0.45),0,a):P(a,0,di),C2=isS?P(d+(n===E.Tn?-0.45:0.45),0,c):P(c,0,di);
        quad(S1,[A2[0],gh(A2[0],A2[2])-0.3,A2[2]],[C2[0],gh(C2[0],C2[2])-0.3,C2[2]],[C2[0],Y1-0.28,C2[2]],[A2[0],Y1-0.28,A2[2]],[0,0],[.32,0],[.32,.58],[0,.58],[.64,.63,.61],n);
        // 밑면(슬래브 내민 부분)
        quad(PV,[A[0],Y1-0.28,A[2]],[C[0],Y1-0.28,C[2]],[C2[0],Y1-0.28,C2[2]],[A2[0],Y1-0.28,A2[2]],[0,0],[1,0],[1,1],[0,1],SKIRT,DN);}};
    edge(DS0,DS1,DW,E.N,false);
    // 남쪽, 북쪽 끝: s 고정 면
    const sideS=(s,nn,inward)=>{const m=Math.ceil((DW+0.3)/1.3);for(let i=0;i<m;i++){const d0=lerp(-0.3,DW,i/m),d1=lerp(-0.3,DW,(i+1)/m);const A=P(s,0,d0),C=P(s,0,d1);
        quad(PV,[A[0],Y1-0.28,A[2]],[C[0],Y1-0.28,C[2]],[C[0],Y1,C[2]],[A[0],Y1,A[2]],[0,0],[1,0],[1,0.07],[0,0.07],EDGE,nn);
        const A2=P(s+inward*0.45,0,d0),C2=P(s+inward*0.45,0,Math.min(d1,DW-0.45));
        quad(S1,[A2[0],gh(A2[0],A2[2])-0.3,A2[2]],[C2[0],gh(C2[0],C2[2])-0.3,C2[2]],[C2[0],Y1-0.28,C2[2]],[A2[0],Y1-0.28,A2[2]],[0,0],[1,0],[1,0.1],[0,0.1],SKIRT,nn);
        quad(PV,[A[0],Y1-0.28,A[2]],[C[0],Y1-0.28,C[2]],[C2[0],Y1-0.28,C2[2]],[A2[0],Y1-0.28,A2[2]],[0,0],[1,0],[1,1],[0,1],SKIRT,DN);}};
    sideS(DS1,E.Tn,-1);
    // 받침 기둥(어두운 밑 안쪽)
    for(let s=DS0+2;s<DS1-1;s+=4.2){const q=P(s,0,DW-1.0);const g0=gh(q[0],q[2])-0.3;ibox(q[0],g0,q[2],[E.t[0]*0.4,0,E.t[1]*0.4],[0,Y1-0.28-g0,0],[E.n[0]*0.4,0,E.n[1]*0.4],[0.55,0.55,0.54]);}
    // 계단: 북쪽 끝(보행로 쪽)과 동쪽 가운데(인도 쪽)
    const stepRun=(isNorth)=>{for(let k=0;k<stepsN1;k++){const yt=Y1-(k+1)*(Y1-gMax+0.05)/stepsN1,yp=Y1-k*(Y1-gMax+0.05)/stepsN1;
        if(isNorth){const s0=DS0-(k+1)*RUN1,s1=DS0-k*RUN1;const a=P(s0,yt,-0.3),bq=P(s1,yt,-0.3),c=P(s1,yt,DW),e=P(s0,yt,DW);quad(PV,a,bq,c,e,pvUV(a),pvUV(bq),pvUV(c),pvUV(e),PVC,UP);
          const r0=P(s1,yt-0.5,-0.3),r1=P(s1,yt-0.5,DW);quad(PV,r0,r1,[r1[0],yp,r1[2]],[r0[0],yp,r0[2]],[0,0],[1,0],[1,0.05],[0,0.05],EDGE,[-E.Tn[0],0,-E.Tn[2]]);
          const q0=P(s0,0,DW),q1=P(s1,0,DW);quad(PV,[q0[0],gh(q0[0],q0[2])-0.3,q0[2]],[q1[0],gh(q1[0],q1[2])-0.3,q1[2]],[q1[0],yt,q1[2]],[q0[0],yt,q0[2]],[0,0],[1,0],[1,0.05],[0,0.05],EDGE,E.N);}
        else{const s0=sEnt-3,s1=sEnt+3,d0=DW+k*RUN1,d1=DW+(k+1)*RUN1;const a=P(s0,yt,d0),bq=P(s1,yt,d0),c=P(s1,yt,d1),e=P(s0,yt,d1);quad(PV,a,bq,c,e,pvUV(a),pvUV(bq),pvUV(c),pvUV(e),PVC,UP);
          const r0=P(s0,yt-0.5,d0),r1=P(s1,yt-0.5,d0);quad(PV,r0,r1,[r1[0],yp,r1[2]],[r0[0],yp,r0[2]],[0,0],[1,0],[1,0.05],[0,0.05],EDGE,E.N);
          for(const [ss,nn] of [[s0,[-E.Tn[0],0,-E.Tn[2]]],[s1,E.Tn]]){const q0=P(ss,0,d0),q1=P(ss,0,d1);quad(PV,[q0[0],gh(q0[0],q0[2])-0.3,q0[2]],[q1[0],gh(q1[0],q1[2])-0.3,q1[2]],[q1[0],yt,q1[2]],[q0[0],yt,q0[2]],[0,0],[1,0],[1,0.05],[0,0.05],EDGE,nn);}}}};
    stepRun(true);stepRun(false);
    // 마지막 디딤판 앞면(땅까지)
    {const k=stepsN1-1,yt=Y1-(k+1)*(Y1-gMax+0.05)/stepsN1;const s0=DS0-stepsN1*RUN1;const r0=P(s0,0,-0.3),r1=P(s0,0,DW);
      quad(PV,[r0[0],gh(r0[0],r0[2])-0.3,r0[2]],[r1[0],gh(r1[0],r1[2])-0.3,r1[2]],[r1[0],yt,r1[2]],[r0[0],yt,r0[2]],[0,0],[1,0],[1,0.05],[0,0.05],EDGE,[-E.Tn[0],0,-E.Tn[2]]);
      const d0=DW+stepsN1*RUN1,a0=P(sEnt-3,0,d0),a1=P(sEnt+3,0,d0);quad(PV,[a0[0],gh(a0[0],a0[2])-0.3,a0[2]],[a1[0],gh(a1[0],a1[2])-0.3,a1[2]],[a1[0],yt,a1[2]],[a0[0],yt,a0[2]],[0,0],[1,0],[1,0.05],[0,0.05],EDGE,E.N);}
    // 장식 철제 난간: 동쪽 가장자리(계단 자리 빼고), 남쪽 끝. 기둥, 위 손잡이, 아래 띠는 인스턴스, 무늬 판은 등을 맞댄 두 장
    const RH=1.1;
    const rail=(pa,pb,nOut)=>{const dx=pb[0]-pa[0],dz=pb[2]-pa[2],L=Math.hypot(dx,dz);if(L<0.5)return;const tt=[dx/L,dz/L],m=Math.max(1,Math.round(L/1.8));
      for(let i=0;i<=m;i++){const x=lerp(pa[0],pb[0],i/m),z=lerp(pa[2],pb[2],i/m);ibox(x,Y1,z,[0.07,0,0],[0,RH,0],[0,0,0.07],STEEL);}
      const mx=(pa[0]+pb[0])/2,mz=(pa[2]+pb[2])/2;ibox(mx,Y1+RH-0.02,mz,[tt[0]*L,0,tt[1]*L],[0,0.06,0],[-tt[1]*0.08,0,tt[0]*0.08],STEEL);ibox(mx,Y1+0.1,mz,[tt[0]*L,0,tt[1]*L],[0,0.05,0],[-tt[1]*0.05,0,tt[0]*0.05],STEEL);
      for(let i=0;i<m;i++){const x0=lerp(pa[0],pb[0],i/m),z0=lerp(pa[2],pb[2],i/m),x1=lerp(pa[0],pb[0],(i+1)/m),z1=lerp(pa[2],pb[2],(i+1)/m);const ya=Y1+0.15,yb=Y1+RH-0.05;
        for(const sgn of [1,-1]){const o=0.012*sgn,n=[nOut[0]*sgn,0,nOut[2]*sgn];
          quad(SG,[x0+nOut[0]*o,ya,z0+nOut[2]*o],[x1+nOut[0]*o,ya,z1+nOut[2]*o],[x1+nOut[0]*o,yb,z1+nOut[2]*o],[x0+nOut[0]*o,yb,z0+nOut[2]*o],[0,0],[1,0],[1,0.47],[0,0.47],[1,1,1],n);}}};
    const RD=DW-0.12;rail(P(DS0+0.2,0,RD),P(sEnt-3.1,0,RD),E.N);rail(P(sEnt+3.1,0,RD),P(DS1-0.15,0,RD),E.N);rail(P(DS1-0.15,0,RD),P(DS1-0.15,0,0.2),E.Tn);
    // 생울타리(회양목): 데크 남쪽 끝 바깥, 동쪽 계단 양옆 바깥
    const HEDGE=(x,z,len,tt)=>{const m=Math.max(1,Math.round(len/0.9));for(let i=0;i<m;i++){const s=(i+0.5)/m*len-len/2;const px=x+tt[0]*s,pz=z+tt[1]*s;if(roadAt(px,pz)||other(px,pz,OWN))continue;
        const h=0.7+rnd()*0.25,w=0.9+rnd()*0.2,k=0.85+rnd()*0.3;ibox(px,gh(px,pz)-0.1,pz,[tt[0]*w,0,tt[1]*w],[0,h,0],[-tt[1]*(0.85+rnd()*0.2),0,tt[0]*(0.85+rnd()*0.2)],[0.2*k,0.34*k,0.15*k]);}};
    {const q=P(DS1+1.0,0,DW*0.5);HEDGE(q[0],q[2],DW,[E.n[0],E.n[1]]);}
    // 앙상한 나무 두 그루(데크 남쪽, 사진 앞)
    const tree=(x,z,seed)=>{
      const y=gh(x,z)-.1, height=4.8+seed*.025, bark=[.36,.32,.28];
      ibox(x,y,z,[.20,0,0],[0,height*.84,0],[0,0,.20],bark);
      // Leave a bare trunk and its main forks visible in winter.
      for(let j=0;j<4;j++){
        const angle=seed+j*2.4,dx=Math.cos(angle),dz=Math.sin(angle);
        ibox(x,y+height*(.38+j*.08),z,[dz*.065,0,-dx*.065],[dx*.85,1.3,dz*.85],[dx*.065,0,dz*.065],bark);
      }
      deckTrees.push({x,y:y+height*.69,z,height:height*.72,width:3.1,yaw:seed});
    };
    for(const [s,d,seed] of [[DS1+4.5,DW*0.6,11],[DS1+12,DW*0.55,23]]){let q=P(s,0,d);let dd=d;while(dd>1.6&&(roadAt(q[0],q[2])||other(q[0],q[2],OWN))){dd-=0.5;q=P(s,0,dd);}if(!roadAt(q[0],q[2])&&!other(q[0],q[2],OWN)&&dd>1.6)tree(q[0],q[2],seed);}
    // 걷는 면
    const toF=(x,z)=>{const dx=x-EA[0],dz=z-EA[1];return [dx*F1.t[0]+dz*F1.t[1],dx*F1.n[0]+dz*F1.n[1]];};
    surf.push((x,z)=>{const q=toF(x,z),s=q[0],d=q[1];if(d<-0.3||s>DS1)return null;
      if(s>=DS0&&d<=DW)return Y1;
      if(s<DS0&&s>=DS0-stepsN1*RUN1&&d<=DW){const k=Math.min(stepsN1-1,Math.floor((DS0-s)/RUN1));return Y1-(k+1)*(Y1-gMax+0.05)/stepsN1;}
      if(d>DW&&d<=DW+stepsN1*RUN1&&s>=sEnt-3&&s<=sEnt+3){const k=Math.min(stepsN1-1,Math.floor((d-DW)/RUN1));return Y1-(k+1)*(Y1-gMax+0.05)/stepsN1;}
      return null;});
  }

  // Limestone retaining walls alongside the lower service road run beneath the
  // survey's existing bridge. Match their coping to the upper sidewalk or deck.
  for(const direction of [-1,1]){
    const point=z=>[-191.7+.047*(z-604.5)+direction*4.02,z],n=[-direction,0,.047*direction];
    const existing=z=>{const p=point(z);return Math.min(Y1+.04,gh(p[0]+direction*3.6,p[1])+.16);};
    // The west retaining wall rises above the lower service road before the
    // bridge. Its planted cap slopes back into the bank against the dining wing.
    const rise=z=>direction<0?1.25*clamp((z-602)/5,0,1)*clamp((635-z)/5,0,1):0;
    const vergeTop=z=>existing(z)+rise(z);
    const bank=(z,d)=>{const p=point(z),x=p[0]+direction*d,t=clamp(d/2.72,0,1);
      return [x,lerp(vergeTop(z),gh(x,z)+.05,t),z];};
    for(let z=577;z<635;z+=1){
      const a=point(z),b=point(z+1),lowA=gh(a[0]-direction*.9,a[1])-.38,lowB=gh(b[0]-direction*.9,b[1])-.38;
      const hiA=vergeTop(z),hiB=vergeTop(z+1);
      if(Math.max(hiA-lowA,hiB-lowB)<.30)continue;
      quad(S1,[a[0],lowA,a[1]],[b[0],lowB,b[1]],[b[0],hiB,b[1]],[a[0],hiA,a[1]],
        [z/4,lowA/3],[(z+1)/4,lowB/3],[(z+1)/4,hiB/3],[z/4,hiA/3],direction<0?[.81,.66,.56]:[.82,.83,.78],n);
      if(rise(z)||rise(z+1)){
        const top=[bank(z,.20),bank(z+1,.20),bank(z+1,2.72),bank(z,2.72)];
        quad(PV,...top,...top.map(pvUV),[.51,.55,.42],UP);
        surf.push((x,zz)=>{
          if(zz<z||zz>=z+1)return null;
          const d=(x-point(zz)[0])*direction;return d>.2&&d<2.72?bank(zz,d)[1]:null;
        });
      }
      const crown=(p,h,v)=>[p[0]+direction*v,h,p[1]];
      quad(S1,crown(a,hiA,-.06),crown(b,hiB,-.06),crown(b,hiB,.27),crown(a,hiA,.27),[0,0],[.26,0],[.26,.09],[0,.09],CREAM,UP);
    }
  }

  /* ================= 75동 융합관 ================= */
  const trimEnd751=INST.length;
  const p5=clean(b5.p);
  // 틀: 동쪽 긴 변 방향 = v(남쪽), u = 서쪽
  let iE=0,iEL=-1;for(let i=0;i<p5.length;i++){const a=p5[i],c=p5[(i+1)%p5.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]),n=outN(p5,a,c);if(n[0]>0.9&&L>iEL){iEL=L;iE=i;}}
  let ev=[p5[(iE+1)%p5.length][0]-p5[iE][0],p5[(iE+1)%p5.length][1]-p5[iE][1]];{const l=Math.hypot(ev[0],ev[1]);ev=[ev[0]/l,ev[1]/l];if(ev[1]<0)ev=[-ev[0],-ev[1]];}
  let eu=[-ev[1],ev[0]];if(eu[0]>0)eu=[-eu[0],-eu[1]];
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of p5){const u=q[0]*eu[0]+q[1]*eu[1],v=q[0]*ev[0]+q[1]*ev[1];u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  const O=[eu[0]*u0+ev[0]*v0,eu[1]*u0+ev[1]*v0];const L5=u1-u0,D5=v1-v0;
  const W2=(u,v)=>[O[0]+eu[0]*u+ev[0]*v,O[1]+eu[1]*u+ev[1]*v];
  const P5=(u,y,v)=>{const w=W2(u,v);return [w[0],y,w[1]];};
  const gL=(u,v)=>{const w=W2(u,v);return gh(w[0],w[1]);};
  const toL=(x,z)=>{const dx=x-O[0],dz=z-O[1];return [dx*eu[0]+dz*eu[1],dx*ev[0]+dz*ev[1]];};
  // 외곽선에서 앞면 들인 곳 찾기(없으면 비율)
  let uN0=0.285*L5,uN1=0.455*L5,vN=6.6,vW=2.0;
  {const lp=p5.map(q=>toL(q[0],q[1]));const deep=lp.filter(q=>q[1]>3&&q[1]<12&&q[0]>2&&q[0]<L5-2);if(deep.length>=2){uN0=Math.min(...deep.map(q=>q[0]));uN1=Math.max(...deep.map(q=>q[0]));vN=deep.reduce((s,q)=>s+q[1],0)/deep.length;}
    const wf=lp.filter(q=>q[0]>uN1+1&&q[1]<6);if(wf.length)vW=wf.reduce((s,q)=>s+q[1],0)/wf.length;}
  const NU=[eu[0],0,eu[1]],NV=[ev[0],0,ev[1]],neg=n=>[-n[0],-n[1],-n[2]];
  // 바닥 높이: 앞 테라스 자리 지면 최고 + 0.12
  // The low western forecourt meets the brick wing. Do not lift the entire
  // terrace to the isolated high bank at its far eastern edge.
  const courtGround=[];
  for(let u=2;u<L5-2;u+=2)for(let v=-9;v<=-1;v+=2) courtGround.push(gL(u,v));
  courtGround.sort((a,b)=>a-b);
  const Y0=Math.min(courtGround.at(-1)+.12,courtGround[Math.floor(courtGround.length*.25)]+1.14,gh(-180.3,604.2)+.46);
  const FB=4.2,BTOP=Y0+2*FB,BPAR=BTOP+1.0;// 벽돌 기단 2개 층, 파라펫
  const UPF=3.75,UTOP=BTOP+4*UPF,UBAND=UTOP+0.8;// 위 4개 층(3~6층), 꼭대기 띠
  const GB={u0:0,u1:uN0,v1:8.0,yA:Y0+FB,yS:Y0+FB+1.2,yG:Y0+12.8,yT:Y0+14.0};// 유리 박스
  const UB={u0:Math.max(GB.u1-4.6,4.5),u1:L5-5.2,v0:8.0,v1:Math.min(D5-10,40)};// 핀 상자
  const J5={PW:1.5,PH:0.75,yref:Y0,col:CREAM_J};
  const ef=(a,b,nOut)=>frame(W2(a[0],a[1]),W2(b[0],b[1]),[nOut[0],nOut[2]]);
  const bUV=(off)=>(s,y)=>[(s+off)/1.8,y/1.8];
  const sUV5=(off)=>(s,y)=>[(s+off)/6,(y-Y0)/3];
  const gUV5=(off,yr)=>(s,y)=>[(s+off)/6,(y-(yr==null?Y0:yr))/7.8];
  const yb5=E=>s=>{const q=E.pos(s,0,0);return gh(q[0],q[2])-0.6;};
  /* 1. 벽돌 기단 */
  // 필로티 안쪽 입구 벽(v=5)
  {const E=ef([0,5],[uN0,5],neg(NV));facade(E,{acc:BK5,col:BR,ybot:yb5(E),ytop:()=>GB.yA,wins:[{s0:2.4,s1:Math.min(7.8,uN0-1.2),y0:Y0,y1:Y0+3.2,tint:DOOR,rec:0.15,frame:true,frameCol:[0.3,0.32,0.33],mull:1.3}],uvS:bUV(0),glass:GL5,glassUV:gUV5(0)});}
  // 필로티 옆(동쪽 u=0, 들인 곳 쪽 u=uN0): 벽돌
  {const E=ef([0,5],[0,0],neg(NU));facade(E,{acc:BK5,col:BR,ybot:yb5(E),ytop:()=>GB.yA,uvS:bUV(0),glass:GL5});}
  {const E=ef([uN0,0],[uN0,vN],NU);facade(E,{acc:BK5,col:BR,ybot:yb5(E),ytop:()=>GB.yA,uvS:bUV(0),glass:GL5});}
  // 들인 곳 뒤 벽(v=vN): 좁은 세로창 3개 x 2개 층(흰 테두리)
  {const E=ef([uN0,vN],[uN1,vN],neg(NV));const W=[];const w=E.L;for(let f=0;f<2;f++)for(let i=0;i<3;i++){const s=w*(0.2+i*0.27);W.push({s0:s-0.36,s1:s+0.36,y0:Y0+f*FB+(f?0.9:0.7),y1:Y0+f*FB+(f?3.4:3.0),uv:"fit",tint:G75,frame:true});}
    facade(E,{acc:BK5,col:BR,ybot:yb5(E),ytop:()=>BPAR,wins:W,uvS:bUV(0),glass:GL5});}
  {const E=ef([uN1,vN],[uN1,vW],neg(NU));facade(E,{acc:BK5,col:BR,ybot:yb5(E),ytop:()=>BPAR,uvS:bUV(0),glass:GL5});}
  // 서쪽 덩어리 앞(v=vW): 2층 흰 테두리 가로 띠창
  {const E=ef([uN1,vW],[L5,vW],neg(NV));const s0=Math.max(1.5,E.L*0.22),s1=E.L-0.8;facade(E,{acc:BK5,col:BR,ybot:yb5(E),ytop:()=>BPAR,wins:[{s0,s1,y0:Y0+FB+0.8,y1:Y0+FB+2.95,tint:G75,frame:true,mull:1.25,rec:0.2}],uvS:bUV(0),glass:GL5,glassUV:gUV5(0,Y0+FB+0.8)});}
  // 서쪽 면(길 쪽): 북쪽 절반 크림 석재(세로창 4개, 위 모서리 '75'), 남쪽 절반 벽돌(가로 띠창)
  const vSplit=Math.min(26,D5*0.5);
  {const E=ef([L5,vW],[L5,vSplit],NU);const W=[];for(let i=0;i<4;i++){const s=E.L*(0.14+i*0.17);W.push({s0:s-0.55,s1:s+0.55,y0:Y0+0.9,y1:Y0+FB+3.2,uv:"fit",tint:G75,rec:0.25});}
    facade(E,{acc:S5,col:CREAM,ybot:yb5(E),ytop:()=>BPAR,wins:W,joints:J5,uvS:sUV5(0),glass:GL5,revealCol:SOFF});
    // '75': 바깥(서쪽, 길)에서 볼 때 오른쪽 위 = 남쪽 끝(+s) 쪽 위
    const w=2.2,h=w*128/(512*.4),s1=E.L-0.9,y0=BPAR-0.35-h;quad(SG,E.pos(s1-w,y0,0.03),E.pos(s1,y0,0.03),E.pos(s1,y0+h,0.03),E.pos(s1-w,y0+h,0.03),[0.55,0.5],[0.95,0.5],[0.95,1],[0.55,1],[1,1,1],E.N);}
  {const E=ef([L5,vSplit],[L5,D5],NU);facade(E,{acc:BK5,col:BR,ybot:yb5(E),ytop:()=>BPAR,wins:[{s0:2,s1:E.L-1.6,y0:Y0+FB+0.9,y1:Y0+FB+2.9,tint:G75,frame:true,mull:1.25}],uvS:bUV(0),glass:GL5,glassUV:gUV5(0,Y0+FB+0.9)});}
  // The south brick plinth has low white-framed windows in two bands.
  {const E=ef([L5,D5],[0,D5],NV),wins=[];
    for(let f=0;f<2;f++){
      const y=Y0+f*FB+(f?1.52:.87);
      for(const [s0,s1] of [[1.8,.49*E.L],[.55*E.L,E.L-1.5]])
        wins.push({s0,s1,y0:y,y1:y+1.40,tint:G75,frame:true,mull:1.38,rec:.32});
    }
    facade(E,{acc:BK5,col:BR,ybot:yb5(E),ytop:()=>BPAR,wins,uvS:bUV(0),glass:GL5,glassUV:gUV5(0)});
    for(const u of [8.3,19.5,24.6]){
      const p=E.pos(u,0,1.3),y=gh(p[0],p[2]);
      ibox(p[0],y-.06,p[2],[.13,0,0],[0,1.8,0],[0,0,.13],[.36,.30,.24]);
      deckTrees.push({x:p[0],y:y+1.65,z:p[2],height:2.1,width:2.46,yaw:u});
    }
  }
  // The east road looks into a tall glazed bay inside a pale stone frame.
  // 로드뷰 1213023131(2026-08): 유리벽 북쪽은 막힌 크림 석재에 큰 루버 네 개, 그 아래로 가로 띠창이 북쪽 끝까지, 맨 아래는 붉은 벽돌.
  // 북쪽 끝 위 모서리에 '75'.
  {const E=ef([0,D5],[0,5],neg(NU)),wins=[],lo=.38*E.L,hi=.60*E.L;
    wins.push({s0:lo,s1:hi,y0:Y0+.45,y1:BPAR-.62,tint:[.47,.64,.65],frame:true,frameCol:CREAM,mull:1.43,rec:.50,screen:true});
    wins.push({s0:hi+.7,s1:E.L,y0:Y0+FB+.10,y1:Y0+FB+1.15,tint:[.55,.66,.70],frame:true,mull:1.6,rec:.18,rv:[1,1,1,0]});
    for(let j=0;j<4;j++){
      const u=.75+j*3.48;
      for(const f of [0,1])wins.push({s0:u,s1:u+1.78,y0:Y0+f*FB+.40,y1:Y0+(f+1)*FB-.25,tint:G75,frame:true,rec:.25});
    }
    facade(E,{acc:S5,col:CREAM,ybot:yb5(E),ytop:()=>BPAR,wins,joints:J5,uvS:sUV5(0),glass:GL5,glassUV:gUV5(0)});
    const pitch=(E.L-hi-1.2)/4;
    for(let j=0;j<4;j++)for(let k=0;k<8;k++){
      const q=E.pos(hi+1.2+(j+.44)*pitch,Y0+FB+2.0+k*.26,.05);
      ibox(q[0],q[1],q[2],[E.t[0]*pitch*.72,0,E.t[1]*pitch*.72],[0,k%2?.19:.09,0],[E.n[0]*(k%2?.10:.18),0,E.n[1]*(k%2?.10:.18)],k%2?[.62,.64,.66]:STEEL);
    }
    // 벽돌 밑단과 유리 상자 옆면의 띠창, 동 번호
    const S=ef([0,5],[0,0],neg(NU)),dado=Y0+1.25;
    for(const [W5,from,to] of [[E,hi+.3,E.L],[S,0,S.L]])for(let s=from;s<to-.01;s+=3){
      const e=Math.min(to,s+3),a=W5.pos(s,0,.05),c=W5.pos(e,0,.05),ya=gh(a[0],a[2])-.4,yc=gh(c[0],c[2])-.4;if(Math.min(ya,yc)>dado)continue;
      quad(BK5,[a[0],ya,a[2]],[c[0],yc,c[2]],[c[0],dado,c[2]],[a[0],dado,a[2]],[s/1.8,ya/1.8],[e/1.8,yc/1.8],[e/1.8,dado/1.8],[s/1.8,dado/1.8],BR,E.N);
    }
    {const ya=Y0+FB+.10,yb=ya+1.05;quad(GL5,S.pos(0,ya,.03),S.pos(S.L-.5,ya,.03),S.pos(S.L-.5,yb,.03),S.pos(0,yb,.03),[0,0],[S.L/6,0],[S.L/6,.13],[0,.13],[.55,.66,.70],S.N);
      for(let x=.3;x<S.L;x+=1.4){const q=S.pos(x,ya,.05);ibox(q[0],q[1],q[2],[E.t[0]*.07,0,E.t[1]*.07],[0,1.05,0],[E.n[0]*.06,0,E.n[1]*.06],STEEL);}
      const w=3.3,h=w*128/(512*.4),x1=S.L-.45,y0=GB.yT-.5-h;
      quad(SG,S.pos(x1-w,y0,.04),S.pos(x1,y0,.04),S.pos(x1,y0+h,.04),S.pos(x1-w,y0+h,.04),[.55,.5],[.95,.5],[.95,1],[.55,1],[1,1,1],S.N);}
  }
  // 기단 두겁(크림), 안쪽 파라펫, 지붕
  const baseRoof=[[0,GB.v1],[uN0,GB.v1],[uN0,vN],[uN1,vN],[uN1,vW],[L5,vW],[L5,D5],[0,D5]];
  {const RW=baseRoof.map(q=>W2(q[0],q[1]));roofPoly(S5,RW,BTOP,ROOF,4);
    for(let i=0;i<baseRoof.length;i++){const a=baseRoof[i],c=baseRoof[(i+1)%baseRoof.length];if(i===0||i===1)continue;// 유리 박스와 닿는 변
      const E=frame(W2(a[0],a[1]),W2(c[0],c[1]),outN(RW,W2(a[0],a[1]),W2(c[0],c[1])));
      quad(S5,E.pos(0,BTOP,-0.05),E.pos(E.L,BTOP,-0.05),E.pos(E.L,BPAR,-0.05),E.pos(0,BPAR,-0.05),[0,0],[E.L/6,0],[E.L/6,0.3],[0,0.3],SOFF,neg(E.N));
      const q=E.pos(E.L/2,BPAR-0.02,-0.12);ibox(q[0],q[1],q[2],[E.t[0]*(E.L+0.25),0,E.t[1]*(E.L+0.25)],[0,0.22,0],[E.n[0]*0.5,0,E.n[1]*0.5],CREAM);}
    // 필로티 앞 동쪽 벽(u=0, v0..5) 위 두겁은 유리 박스가 덮음. 기단 지붕 위 철제 난간(사진: 서쪽 덩어리 앞 파라펫 위)
    const ra=P5(uN1+0.4,0,vW+0.35),rb=P5(L5-0.4,0,vW+0.35);const m=Math.round((L5-uN1)/1.6);for(let i=0;i<=m;i++){const x=lerp(ra[0],rb[0],i/m),z=lerp(ra[2],rb[2],i/m);ibox(x,BPAR,z,[0.05,0,0],[0,1.0,0],[0,0,0.05],STEEL);}
    const mx=(ra[0]+rb[0])/2,mz=(ra[2]+rb[2])/2,L=Math.hypot(rb[0]-ra[0],rb[2]-ra[2]);ibox(mx,BPAR+0.97,mz,[eu[0]*L,0,eu[1]*L],[0,0.05,0],[ev[0]*0.06,0,ev[1]*0.06],STEEL);ibox(mx,BPAR+0.5,mz,[eu[0]*L,0,eu[1]*L],[0,0.03,0],[ev[0]*0.03,0,ev[1]*0.03],STEEL);}
  /* 2. 필로티 + 유리 박스(크림 석재 액자) */
  {const Q=(A,a,b,c,d,n,col,uvk)=>{uvk=uvk||6;quad(A,a,b,c,d,[0,0],[1,0],[1,1],[0,1].map(x=>x),col,n);};
    const sq=(A,u0_,u1_,y0,y1,v,n,col)=>{const E=n[0]*NV[0]+n[2]*NV[2]<0?ef([u0_,v],[u1_,v],neg(NV)):ef([u0_,v],[u1_,v],NV);
      facade(E,{acc:A,col,ybot:()=>y0,ytop:()=>y1,joints:J5,uvS:sUV5(u0_),glass:GL5,sOff:u0_});};
    const sv=(A,u,v0_,v1_,y0,y1,n,col)=>{const E=ef([u,v0_],[u,v1_],n);facade(E,{acc:A,col,ybot:()=>y0,ytop:()=>y1,joints:J5,uvS:sUV5(v0_),glass:GL5,sOff:v0_});};
    // 바닥판(앞면) + 액자 양옆 + 위
    sq(S5,0,GB.u1,GB.yA,GB.yS,0,neg(NV),CREAM);
    sq(S5,0,0.8,GB.yS,GB.yG,0,neg(NV),CREAM);sq(S5,GB.u1-0.8,GB.u1,GB.yS,GB.yG,0,neg(NV),CREAM);sq(S5,0,GB.u1,GB.yG,GB.yT,0,neg(NV),CREAM);
    // 들인 큰 유리(0.4m) + 둘레 면
    {const E=ef([0.8,0],[GB.u1-0.8,0],neg(NV));const r=0.4;
      quad(GL5,E.pos(0,GB.yS,-r),E.pos(E.L,GB.yS,-r),E.pos(E.L,GB.yG,-r),E.pos(0,GB.yG,-r),[0,0],[E.L/8,0],[E.L/8,(GB.yG-GB.yS)/7.8],[0,(GB.yG-GB.yS)/7.8],G75,E.N);
      quad(S5,E.pos(0,GB.yS,0),E.pos(E.L,GB.yS,0),E.pos(E.L,GB.yS,-r),E.pos(0,GB.yS,-r),[0,0],[1,0],[1,0.1],[0,0.1],SOFF,UP);
      quad(S5,E.pos(0,GB.yG,0),E.pos(E.L,GB.yG,0),E.pos(E.L,GB.yG,-r),E.pos(0,GB.yG,-r),[0,0],[1,0],[1,0.1],[0,0.1],SOFF,DN);
      quad(S5,E.pos(0,GB.yS,0),E.pos(0,GB.yG,0),E.pos(0,GB.yG,-r),E.pos(0,GB.yS,-r),[0,0],[1,0],[1,0.1],[0,0.1],SOFF,E.Tn);
      quad(S5,E.pos(E.L,GB.yS,0),E.pos(E.L,GB.yG,0),E.pos(E.L,GB.yG,-r),E.pos(E.L,GB.yS,-r),[0,0],[1,0],[1,0.1],[0,0.1],SOFF,neg(E.Tn));
      // 4x4 창살(짙은 회색)
      const MC=[0.3,0.32,0.34];for(let i=1;i<4;i++){const q=E.pos(E.L*i/4,GB.yS,-r+0.06);ibox(q[0],q[1],q[2],[E.t[0]*0.09,0,E.t[1]*0.09],[0,GB.yG-GB.yS,0],[E.n[0]*0.12,0,E.n[1]*0.12],MC);
        const q2=E.pos(E.L/2,lerp(GB.yS,GB.yG,i/4)-0.045,-r+0.06);ibox(q2[0],q2[1],q2[2],[E.t[0]*E.L,0,E.t[1]*E.L],[0,0.09,0],[E.n[0]*0.12,0,E.n[1]*0.12],MC);}}
    // 옆면: 동쪽(u=0), 들인 곳 쪽(u=uN0, 기단 지붕 위까지)
    sv(S5,0,0,GB.v1,GB.yA,GB.yT,neg(NU),CREAM);
    sv(S5,GB.u1,0,vN,GB.yA,GB.yT,NU,CREAM);sv(S5,GB.u1,vN,GB.v1,BPAR-0.05,GB.yT,NU,CREAM);
    // 뒤(핀 상자 앞으로 드러난 곳), 지붕, 필로티 천장
    if(UB.u0>0.1)sq(S5,0,UB.u0,BPAR-0.05,GB.yT,GB.v1,NV,CREAM);
    quad(S5,P5(0,GB.yT,0),P5(GB.u1,GB.yT,0),P5(GB.u1,GB.yT,GB.v1),P5(0,GB.yT,GB.v1),[0,0],[2,0],[2,1.4],[0,1.4],[0.82,0.8,0.76],UP);
    quad(S5,P5(0,GB.yA,0),P5(GB.u1,GB.yA,0),P5(GB.u1,GB.yA,5),P5(0,GB.yA,5),[0,0],[2,0],[2,1],[0,1],SOFF,DN);
    // 원기둥 2개
    const cyl=(cu,cv_,r,y0,y1)=>{const n=18;for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2;const pa=P5(cu+Math.cos(a0)*r,0,cv_+Math.sin(a0)*r),pb=P5(cu+Math.cos(a1)*r,0,cv_+Math.sin(a1)*r);
        const am=(a0+a1)/2,nl=[Math.cos(am),Math.sin(am)],nw=[eu[0]*nl[0]+ev[0]*nl[1],0,eu[1]*nl[0]+ev[1]*nl[1]];
        quad(S5,[pa[0],y0,pa[2]],[pb[0],y0,pb[2]],[pb[0],y1,pb[2]],[pa[0],y1,pa[2]],[i/n*2,0],[(i+1)/n*2,0],[(i+1)/n*2,(y1-y0)/3],[i/n*2,(y1-y0)/3],CREAM,nw);}};
    for(const cu of [2.2,GB.u1-1.0]){const g=gL(cu,0.9);cyl(cu,0.9,0.45,Math.min(g,Y0)-0.5,GB.yA);}}
  /* 3. 핀 격자 상자(3~6층) */
  {const fu0=UB.u0,fu1=UB.u1,fv0=UB.v0,fv1=UB.v1,y0=BTOP-0.05;
    const faces=[{a:[fu0,fv0],b:[fu1,fv0],n:neg(NV),name:"front"},{a:[fu1,fv0],b:[fu1,fv1],n:NU,name:"west"},{a:[fu1,fv1],b:[fu0,fv1],n:NV,name:"back"},{a:[fu0,fv1],b:[fu0,fv0],n:neg(NU),name:"east"}];
    let off=0;
    for(const F of faces){const E=ef(F.a,F.b,F.n);const W=[];let big=null;
      if(F.name==="front")big={s0:E.L-8.0,s1:E.L-0.9,y0:BTOP+2*UPF,y1:UTOP};
      if(F.name==="back")big={s0:E.L*0.4,s1:E.L*0.4+6.5,y0:BTOP+UPF,y1:UTOP};
      for(let f=0;f<4;f++){const ya=BTOP+f*UPF+1.0,yb=BTOP+(f+1)*UPF-0.15;
        if(big&&ya>=big.y0-0.01){if(big.s0>1)W.push({s0:0.35,s1:big.s0-0.6,y0:ya,y1:yb,tint:G75,rec:0.12});if(big.s1<E.L-1)W.push({s0:big.s1+0.6,s1:E.L-0.35,y0:ya,y1:yb,tint:G75,rec:0.12});}
        else W.push({s0:0.35,s1:E.L-0.35,y0:ya,y1:yb,tint:G75,rec:0.12});}
      if(big)W.push({s0:big.s0,s1:big.s1,y0:big.y0,y1:big.y1,tint:G75,rec:0.3});
      facade(E,{acc:S5,col:CREAM,ybot:()=>y0,ytop:()=>UBAND,wins:W,joints:J5,uvS:sUV5(off),glass:GL5,glassUV:gUV5(off,BTOP),sOff:off,revealCol:SOFF});
      // Red perforated screens sit between the stone uprights above the glass
      // meeting room on the east road. The window remains visible through the slots.
      if(F.name==="east"){
        const l=E.L*.43,r=E.L*.68,z=E.n,axis=E.t;
        for(let f=0;f<4;f++){
          const lo=BTOP+f*UPF+.53,hi=BTOP+(f+1)*UPF-.25,span=hi-lo;
          for(let x=l+.26;x+.54<r;x+=.30){
            const q=E.pos(x,lo,.11);
            ibox(q[0],lo,q[2],[axis[0]*.17,0,axis[1]*.17],[axis[0]*.48,span,axis[1]*.48],[z[0]*.09,0,z[1]*.09],[.52,.31,.24]);
          }
        }
      }
      // 핀: 0.75/1.5m 엇갈림, 큰 창 앞은 그 아래까지만, 유리 박스 안쪽은 박스 위에서부터
      let s=0.25,k=0;sd=751+off|0;
      while(s<E.L-0.1){let ya=y0,yb=UTOP;const q0=E.pos(s,0,0),lu=toL(q0[0],q0[2]);
        if(F.name==="front"&&lu[0]<GB.u1+0.4)ya=GB.yT;
        if(big&&s>big.s0-0.35&&s<big.s1+0.35)yb=Math.min(yb,big.y0);
        if(yb>ya+0.3){const p=E.pos(s,ya,0);ibox(p[0],p[1],p[2],[E.t[0]*0.34,0,E.t[1]*0.34],[0,yb-ya,0],[E.n[0]*1.12,0,E.n[1]*1.12],FIN);}
        s+=(k%2?1.5:0.75)+(rnd()-0.5)*0.12;k++;}
      // 층마다 가로 띠 + 꼭대기 두꺼운 띠, 큰 창 둘레 두꺼운 액자
      for(let f=0;f<=4;f++){const y=f===4?UTOP:BTOP+f*UPF-0.2;const h=f===4?UBAND-UTOP+0.02:0.42;let sa=-0.6,sb=E.L+0.6;
        if(F.name==="front"&&y<GB.yT+0.1){sa=Math.max(sa,GB.u1-UB.u0+0.3);}
        if(big&&f>0&&f<4&&y>big.y0+0.1&&y<big.y1-0.1){// 큰 창 앞에서는 끊음
          const pa=E.pos((sa+big.s0)/2,y,0.28);ibox(pa[0],pa[1],pa[2],[E.t[0]*(big.s0-sa),0,E.t[1]*(big.s0-sa)],[0,h,0],[E.n[0]*0.62,0,E.n[1]*0.62],FIN);
          const pb=E.pos((big.s1+sb)/2,y,0.28);ibox(pb[0],pb[1],pb[2],[E.t[0]*(sb-big.s1),0,E.t[1]*(sb-big.s1)],[0,h,0],[E.n[0]*0.62,0,E.n[1]*0.62],FIN);continue;}
        if(sb-sa<0.3)continue;const p=E.pos((sa+sb)/2,y,0.28);ibox(p[0],p[1],p[2],[E.t[0]*(sb-sa),0,E.t[1]*(sb-sa)],[0,h,0],[E.n[0]*0.62,0,E.n[1]*0.62],FIN);}
      if(big){const fr=0.55,D=0.75;for(const sx of [big.s0-fr/2,big.s1+fr/2]){const p=E.pos(sx,big.y0,0.35);ibox(p[0],p[1],p[2],[E.t[0]*fr,0,E.t[1]*fr],[0,big.y1-big.y0,0],[E.n[0]*D,0,E.n[1]*D],FIN);}
        const p=E.pos((big.s0+big.s1)/2,big.y0-0.5,0.35);ibox(p[0],p[1],p[2],[E.t[0]*(big.s1-big.s0+2*fr),0,E.t[1]*(big.s1-big.s0+2*fr)],[0,0.5,0],[E.n[0]*D,0,E.n[1]*D],FIN);
        // 큰 창 창살
        for(let x=big.s0+1.8;x<big.s1-0.3;x+=1.8){const q=E.pos(x,big.y0,-0.3+0.05);ibox(q[0],q[1],q[2],[E.t[0]*0.08,0,E.t[1]*0.08],[0,big.y1-big.y0,0],[E.n[0]*0.1,0,E.n[1]*0.1],[0.3,0.32,0.34]);}
        for(let y=big.y0+UPF;y<big.y1-0.3;y+=UPF){const q=E.pos((big.s0+big.s1)/2,y,-0.3+0.05);ibox(q[0],q[1],q[2],[E.t[0]*(big.s1-big.s0),0,E.t[1]*(big.s1-big.s0)],[0,0.1,0],[E.n[0]*0.1,0,E.n[1]*0.1],[0.3,0.32,0.34]);}}
      // 안쪽 파라펫 면
      quad(S5,E.pos(0,UTOP-0.6,-0.05),E.pos(E.L,UTOP-0.6,-0.05),E.pos(E.L,UBAND,-0.05),E.pos(0,UBAND,-0.05),[0,0],[E.L/6,0],[E.L/6,0.4],[0,0.4],SOFF,neg(E.N));
      if(F.name==="front"){// '75': 꼭대기 띠 왼쪽(동쪽)
        const w=1.9,h=w*128/(512*.4),sa=1.0,yy=UTOP+(UBAND-UTOP-h)/2+0.02;quad(SG,E.pos(sa,yy,0.93),E.pos(sa+w,yy,0.93),E.pos(sa+w,yy+h,0.93),E.pos(sa,yy+h,0.93),[0.55,0.5],[0.95,0.5],[0.95,1],[0.55,1],[1,1,1],E.N);}
      off+=E.L;}
    const RW=[[fu0,fv0],[fu1,fv0],[fu1,fv1],[fu0,fv1]].map(q=>W2(q[0],q[1]));roofPoly(S5,RW,UTOP-0.6,ROOF,4);
    // 옥상 설비
    const ang=Math.atan2(eu[1],eu[0]);const c=W2((fu0+fu1)/2,(fv0+fv1)/2);if(!window.RoofKit?.own("75"))boxW(S5,c[0],c[1],3.5,2.6,UTOP-0.6,UTOP+2.6,CREAM,ang);
    if(!window.RoofKit?.own("75"))for(let i=0;i<5;i++){const q=W2(fu0+3+i*1.5,fv1-4);boxW(S5,q[0],q[1],0.55,0.5,UTOP-0.6,UTOP+0.3,KIT,ang);}}

  /* 4. 앞 테라스(입구 높이) + 넓은 계단 광장 + 가운데 화단 + 생울타리 */
  const TV=-8.5,TU0=0,TU1=Math.min(L5-5.5,26.5);
  const frontV=u=>u<uN0?5:u<uN1?vN:vW;// 테라스가 닿는 건물 앞(필로티 안은 입구 벽까지)
  const okCell=(u,v)=>{const w=W2(u,v);return !roadAt(w[0],w[1])&&!other(w[0],w[1],OWN);};
  const run5=0.4,rise5=0.15;
  // 계단 길이: 서쪽(가장 낮은 쪽) 기준
  let n5=0;{let gm=1e9;for(let k=0;k<4;k++){gm=1e9;for(let u=3;u<=TU1-3;u+=2)gm=Math.min(gm,gL(u,TV-n5*run5-0.3));n5=clamp(Math.ceil((Y0-gm)/rise5),1,18);}}
  const SU0=3,SU1=TU1-3,PU0=(SU0+SU1)/2-2.2,PU1=(SU0+SU1)/2+2.2;// 계단 폭, 가운데 화단
  // 계단이 차도, 다른 건물에 닿으면 계단 수를 줄이고 테라스 앞 가장자리를 물린다
  let tv=TV;{for(let it=0;it<8;it++){let hit=false;for(let u=SU0;u<=SU1;u+=1.5)for(let k=0;k<n5;k++)if(!okCell(u,tv-(k+0.5)*run5))hit=true;if(!hit)break;tv+=1;if(tv>-3)break;}}
  const okT=[];// 테라스 칸
  const CS=1.5;const tIn=(u,v)=>u>=TU0&&u<=TU1&&v>=tv&&v<=frontV(u);
  {const yT=Y0;for(let u=TU0;u<TU1-1e-6;u+=CS){const u2=Math.min(TU1,u+CS);for(let v=tv;v<frontV(u+0.01)-1e-6;v+=CS){const v2=Math.min(frontV(u+0.01),v+CS);if(!okCell((u+u2)/2,(v+v2)/2))continue;
        const a=P5(u,yT,v),bq=P5(u2,yT,v),c=P5(u2,yT,v2),e=P5(u,yT,v2);quad(PV,a,bq,c,e,pvUV(a),pvUV(bq),pvUV(c),pvUV(e),PVC,UP);okT.push([u,v,u2,v2]);}}}
  // 테라스 가장자리 옹벽(지면이 낮은 곳): 동, 서, 앞(계단 아닌 곳)
  const RET=[0.8,0.78,0.74];
  const wallL=(pa,pb,n,top)=>{
    const len=Math.hypot(pb[0]-pa[0],pb[2]-pa[2]),m=Math.max(1,Math.ceil(len/1.5));
    for(let i=0;i<m;i++){
      const a=[lerp(pa[0],pb[0],i/m),0,lerp(pa[2],pb[2],i/m)],c=[lerp(pa[0],pb[0],(i+1)/m),0,lerp(pa[2],pb[2],(i+1)/m)];
      const ga=gh(a[0],a[2])-.28,gc=gh(c[0],c[2])-.28;
      if(ga>top-.02&&gc>top-.02)continue;
      const u=i*len/m/1.8,v=(i+1)*len/m/1.8;
      quad(BK5,[a[0],ga,a[2]],[c[0],gc,c[2]],[c[0],top,c[2]],[a[0],top,a[2]],[u,ga/1.8],[v,gc/1.8],[v,top/1.8],[u,top/1.8],BR,n);
    }
  };
  wallL(P5(TU0,0,tv),P5(TU0,0,5),neg(NU),Y0);
  wallL(P5(TU0,0,tv),P5(SU0,0,tv),neg(NV),Y0);wallL(P5(SU1,0,tv),P5(TU1,0,tv),neg(NV),Y0);
  const verge=4.70,vergeEnd=frontV(TU1-.1);
  const sideY=(u,v)=>lerp(Y0,gL(TU1+verge,v)+.08,clamp((u-TU1)/verge,0,1));
  for(let v=tv;v<vergeEnd;v+=.85){
    const end=Math.min(vergeEnd,v+.85),q=(u,d)=>P5(u,sideY(u,d),d),a=q(TU1,v),b=q(TU1+verge,v),c=q(TU1+verge,end),d=q(TU1,end);
    quad(PV,a,b,c,d,pvUV(a),pvUV(b),pvUV(c),pvUV(d),PVC,UP);
  }
  surf.push((x,z)=>{const [u,v]=toL(x,z);return u>TU1&&u<TU1+verge&&v>=tv&&v<=vergeEnd?sideY(u,v):null;});
  // 계단
  const stepY=k=>Y0-(k+1)*rise5;
  for(const [ua,ub] of [[SU0,PU0],[PU1,SU1]])for(let k=0;k<n5;k++){const va=tv-(k+1)*run5,vb=tv-k*run5,y=stepY(k);
    const a=P5(ua,y,va),bq=P5(ub,y,va),c=P5(ub,y,vb),e=P5(ua,y,vb);quad(PV,a,bq,c,e,pvUV(a),pvUV(bq),pvUV(c),pvUV(e),PVC,UP);
    quad(PV,P5(ua,y,vb),P5(ub,y,vb),P5(ub,y+rise5,vb),P5(ua,y+rise5,vb),[0,0],[1,0],[1,0.04],[0,0.04],EDGE,neg(NV));}
  {const k=n5-1,va=tv-n5*run5,y=stepY(k);wallL(P5(SU0,0,va),P5(PU0,0,va),neg(NV),y);wallL(P5(PU1,0,va),P5(SU1,0,va),neg(NV),y);
    // 계단 옆 볼(양끝): 계단 윤곽을 따라 내려가는 옆벽
    for(const [uu,nn] of [[SU0,neg(NU)],[SU1,NU]])for(let k=0;k<n5;k++){const va2=tv-(k+1)*run5,vb2=tv-k*run5;wallL(P5(uu,0,vb2),P5(uu,0,va2),nn,stepY(k)+rise5);}}
  // 화단(가운데): 계단 위로 0.45m, 석재 테두리, 흙, 관목
  const PT=Y0+0.45,PVA=tv-n5*run5*0.75;
  {const sides=[[P5(PU0,0,PVA),P5(PU0,0,tv),neg(NU)],[P5(PU1,0,tv),P5(PU1,0,PVA),NU],[P5(PU0,0,PVA),P5(PU1,0,PVA),neg(NV)]];for(const [a,c,n] of sides)wallL(a,c,n,PT);
    quad(PV,P5(PU0,Y0,tv),P5(PU1,Y0,tv),P5(PU1,PT,tv),P5(PU0,PT,tv),[0,0],[1,0],[1,0.1],[0,0.1],RET,NV);
    quad(PV,P5(PU0,PT-0.05,PVA),P5(PU1,PT-0.05,PVA),P5(PU1,PT-0.05,tv),P5(PU0,PT-0.05,tv),[0,0],[0.2,0],[0.2,0.2],[0,0.2],[0.3,0.24,0.18],UP);
    for(let u=PU0+0.6;u<PU1-0.3;u+=0.9)for(let v=PVA+0.6;v<tv-0.3;v+=0.9){const q=P5(u+(rnd()-0.5)*0.2,0,v+(rnd()-0.5)*0.2);const h=0.5+rnd()*0.4,k=0.8+rnd()*0.35;ibox(q[0],PT-0.1,q[2],[0.8,0,0],[0,h,0],[0,0,0.8],[0.22*k,0.36*k,0.16*k]);}}
  // 생울타리: 테라스 서쪽 가장자리 안쪽, 동쪽 가장자리(필로티 앞 빼고)
  for(let v=tv+0.6;v<vW-0.6;v+=0.95){const q=P5(TU1-0.55,0,v);if(!okCell(TU1-0.55,v))continue;const h=0.65+rnd()*0.2,k=0.85+rnd()*0.3;ibox(q[0],Y0-0.05,q[2],[eu[0]*0.95,0,eu[1]*0.95],[0,h,0],[ev[0]*0.85,0,ev[1]*0.85],[0.2*k,0.34*k,0.15*k]);}
  // 테라스 서쪽 끝 난간(지면이 낮아 떨어지는 곳)
  {const ra=P5(TU1-0.08,0,tv+0.1),rb=P5(TU1-0.08,0,vW-0.1);const L=Math.hypot(rb[0]-ra[0],rb[2]-ra[2]);if(gL(TU1+0.5,(tv+vW)/2)<Y0-0.6){const m=Math.max(1,Math.round(L/1.8));
      for(let i=0;i<=m;i++){ibox(lerp(ra[0],rb[0],i/m),Y0,lerp(ra[2],rb[2],i/m),[0.06,0,0],[0,1.05,0],[0,0,0.06],STEEL);}ibox((ra[0]+rb[0])/2,Y0+1.02,(ra[2]+rb[2])/2,[ev[0]*L,0,ev[1]*L],[0,0.05,0],[eu[0]*0.07,0,eu[1]*0.07],STEEL);}}
  // 걷는 면
  surf.push((x,z)=>{const q=toL(x,z),u=q[0],v=q[1];if(u<TU0-0.05||u>TU1+0.05||v>8||v<tv-n5*run5-0.05)return null;
    if(v>=tv&&tIn(u,v)&&!(u<uN0&&v>5))return Y0;
    if(v<tv&&u>=SU0&&u<=SU1){if(u>=PU0&&u<=PU1&&v>=PVA)return PT;const k=Math.min(n5-1,Math.floor((tv-v)/run5));return stepY(k);}
    return null;});

  /* ───── 재질, 메시 ───── */
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const STM=new T.MeshLambertMaterial({color:"#ffffff",map:stoneTex(),vertexColors:true});
  const BKM=new T.MeshLambertMaterial({color:"#ffffff",map:brickTex(),vertexColors:true});
  const GLM=new T.MeshStandardMaterial({color:"#ffffff",map:glassTex(false),vertexColors:true,emissive:"#ffe2b0",emissiveMap:glassTex(true),emissiveIntensity:0,
    roughness:0.14,metalness:env()?0.35:0,envMap:env(),envMapIntensity:1});
  addEventListener("gwanak:env",e=>{const m=e&&e.detail&&e.detail.envMap;if(m){GLM.envMap=m;GLM.metalness=0.35;GLM.needsUpdate=true;}});
  const PVM=new T.MeshLambertMaterial({color:"#ffffff",map:paveTex(),vertexColors:true});
  const SGM=new T.MeshLambertMaterial({map:signTex(),transparent:true,alphaTest:0.45,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  // gwTree: 정점이 24개인 상자 인스턴스를 gfx-plus.js 가 수관으로 넘겨짚어 잎 무늬(대리석 얼룩)를 씌우지 않게
  const TRM=new T.MeshLambertMaterial({color:"#ffffff"});TRM.userData.gwTree=1;
  const setBody=(b,geo,mats)=>{const m=b.mesh;if(m.geometry)m.geometry.dispose();m.geometry=geo;m.material=mats;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=true;m.receiveShadow=true;m.userData.b75=1;return m;};
  const g1=geoOf([S1,GL1]),g5g=geoOf([S5,GL5,BK5]);
  const m1=setBody(b1,g1,[STM,GLM]),m5=setBody(b5,g5g,[STM,GLM,BKM]);
  const grp=new T.Group();grp.name="b75";grp.userData.__pfDone=1;/* 핀 몇 개가 placement-fix.js 에 밀려 건물 밖에 따로 서던 것 */G.scene.add(grp);
  const pave=new T.Mesh(geoOf([PV]),PVM);pave.name="b75-pave";pave.receiveShadow=true;pave.castShadow=!LOW;
  const sign=new T.Mesh(geoOf([SG]),SGM);sign.name="b75-sign";
  const UB_=new T.BoxGeometry(1,1,1);UB_.translate(0,0.5,0);
  const trim=new T.Group();trim.name="b75-trim";
  const details=[],owners=[],trimCount=INST.length;
  let allocatedTrim=0;
  function* instances(records,name){
    const mesh=new T.InstancedMesh(UB_,TRM,records.length);mesh.name=name;
    const m=new T.Matrix4(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3(),t=new T.Color();
    for(let i=0;i<records.length;i++){
      const {px,py,pz,ax,ay,az,col}=records[i];
      m.makeBasis(x.fromArray(ax),y.fromArray(ay),z.fromArray(az));m.setPosition(px,py,pz);
      mesh.setMatrixAt(i,m);mesh.setColorAt(i,t.fromArray(col));
      if(i%128===127)yield;
    }
    mesh.castShadow=!LOW;mesh.receiveShadow=true;mesh.computeBoundingSphere();allocatedTrim+=mesh.count;return mesh;
  }
  for(const [building,start,end] of [[b1,0,trimEnd751],[b5,trimEnd751,trimCount]]){
    const fine=[],structure=[];
    for(let i=start;i<end;i++){
      const v=INST[i],lengths=[v.ax,v.ay,v.az].map(a=>Math.hypot(...a)).sort((a,b)=>a-b);
      (lengths[1]<.16?fine:structure).push(v);
    }
    if(structure.length){
      const batch=instances(structure,"b75-structure-"+building.dong);let part;
      do{part=batch.next();}while(!part.done);
      trim.add(part.value);owners.push([building,part.value]);
    }
    if(fine.length)details.push(BuildingGeometry.nearObject("B75/trim/"+building.dong,trim,building,G.camera,MOBILE?85:145,function*(){
      const part=yield* instances(fine,"b75-trim-"+building.dong);fine.length=0;return part;
    }));
  }
  INST.length=0;
  const crowns=WoodlandTrees.instances("broad",deckTrees,true);
  crowns.name="b75-deck-crowns";crowns.castShadow=!LOW;crowns.receiveShadow=true;
  grp.add(pave,sign,trim,crowns);

  /* 포장, 계단, 데크 자리를 '포장된 곳'으로(풀, 소품이 뚫고 나오지 않게) + 걷는 높이 */
  const surfAt=(x,z)=>{for(const f of surf){const y=f(x,z);if(y!=null)return y;}return null;};
  API.walkingSurface=surfAt;
  if(window.Roads&&Roads.blocked&&!Roads.blocked._b75){const orig=Roads.blocked;const f=function(x,z,pad){if(surfAt(x,z)!=null)return true;return orig.apply(this,arguments);};f._b75=1;Roads.blocked=f;}
  if(window.Roads&&Roads.lift&&!Roads.lift._b75){const orig=Roads.lift;const f=(x,z)=>{const s=surfAt(x,z);if(s==null)return orig(x,z);const h=G.hAt(x,z);return s>h-0.05?s-h:orig(x,z);};f._b75=1;Roads.lift=f;}

  /* 높이, 이름표 */
  b1.top=HB;b1.H=HB-b1.ground;if(b1.labelS)b1.labelS.position.y=b1.top+5;
  b5.top=UBAND;b5.H=UBAND-b5.ground;if(b5.labelS)b5.labelS.position.y=b5.top+5;
  const C=[(b1.c[0]+b5.c[0])/2,(b1.c[1]+b5.c[1])/2],FARV=MOBILE?450:700;
  API.f75={O,EU:eu,EV:ev,L:L5,D:D5,Y0,uN0,uN1,vN,vW,UB,GB,tv,n5};API.P75=P5;
  API.f751={EA,EB,t:F1.t,n:F1.n,Y1,sEnt,DS0,DS1,DW,zc,HA,HB};API.P751=(s,y,d)=>F1.pos(s,y,d);
  API.meshes={m1,m5,pave,sign,trim,group:grp};
  API.stats={Y0:+Y0.toFixed(2),Y1:+Y1.toFixed(2),DW:+DW.toFixed(1),steps75:n5,steps751:stepsN1,inst:trimCount,low:LOW,far:FARV,
    tris:{b751:g1.index.count/3,b75:g5g.index.count/3,pave:PV.p.length/9,sign:SG.p.length/9,trim:allocatedTrim*12},draws:8};
  /* 매 0.3초: 먼 곳 숨김(보이는 거리 밖만), 밤 불빛, 반사 */
  const night=()=>{
    const dusk=clamp((G.MATS?.brick?.[1]?.emissiveIntensity||0)/.8,0,1);
    return dusk*(window.NightLights?.level?.('general',.6)??1);
  };
  let lastK=-1;
  const tick=()=>{try{const c=G.camera.position,d=Math.hypot(c.x-C[0],c.z-C[1]);const near=d<FARV;
    for(const [building,mesh] of owners)mesh.visible=building.mesh.visible&&!building.collapsed;
    crowns.visible=near&&m1.visible&&document.body.dataset.season!=="winter";
    trim.visible=near&&(m1.visible||m5.visible);pave.visible=near;sign.visible=near&&(m1.visible||m5.visible);
    for(const update of details)update();
    API.stats.tris.trim=allocatedTrim*12;
    const k=night();if(Math.abs(k-lastK)>0.005){lastK=k;GLM.emissiveIntensity=k*0.85;GLM.envMapIntensity=0.35+0.75*(1-k);}
    const re=window.Render&&Render.envMap;if(re&&GLM.envMap!==re){GLM.envMap=re;GLM.metalness=0.35;GLM.needsUpdate=true;}
    API.stats.draws=(m1.visible?2:0)+(m5.visible?3:0)+(trim.visible?trim.children.filter(o=>o.visible).length:0)+(pave.visible?1:0)+(sign.visible?1:0)+(crowns.visible&&deckTrees.length?1:0);}catch(e){}};
  tick();setInterval(tick,300);
  API.ready=true;console.log("[B75]",JSON.stringify(API.stats));
}

/* ───────── 시작: buildings.js 가 두 동을 건너뛰므로 순서 무관. 지면 높이는 Roads 준비 뒤가 정확 ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("B75",f,{dong:"75"}):f)(()=>{try{build();}catch(e){console.warn("[B75]",e);API.error=String(e&&e.stack||e);}}); /* 첫 화면 뒤 가까운 것부터 짓기(perf.js BuildQueue) */
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
