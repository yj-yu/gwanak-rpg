/* jaunam.js — 관악산 자운암 (2026-11-30, 자운암 스레드)
   사용자: "자운암 에셋을 하나 집어넣어줘. 이 두개가 잘 버무려지면 돼" (참고 사진 둘: 화강암 절벽에 새긴 서 있는 부처님(마애불)과 그 앞 작은 촛불 단,
   기와 맞배지붕의 작은 법당(단청, 격자 문살, 돌 기단, 옆벽은 다듬은 화강암 돌), 둘레의 바위와 소나무). 사진은 참고만, 텍스처는 모두 캔버스로 그린다.
   자리: campus.json POI '자운암'(place_of_worship, x 278 z 1452). 관악산 자운암 능선길(trails.js C) 바로 동쪽, 서쪽으로 내려가는 비탈.
   구성(앞 = 서쪽, 능선길 쪽):
   - 마당: POI 둘레 높이 격자 꼭짓점 3×3(약 24m × 33m)을 평균 높이로 고른다(본문 start() 전, pavilion.js 와 같은 고리). 다진 흙 마당, 박석 길.
   - 법당: 정면 3칸 맞배지붕. 돌 기단과 계단, 붉은 갈색 기둥, 정면은 격자 문살 문 여섯 짝, 창방 단청 띠, 현판, 옆벽과 뒷벽은 다듬은 화강암 돌,
     박공 아래 붉은 풍판, 회색 기와(수키와 줄, 막새), 처마 밑 서까래. 밤에는 문살 사이로 불빛.
   - 마애불: 법당 남쪽 옆 화강암 절벽(뒤는 비탈에 묻힘) 앞면을 평평하게 다듬고 서 있는 부처님을 돋을새김(캔버스 음영)으로, 머리 위 돌 갓(보개).
     발아래 작은 촛불 집(초 셋), 향로, 복전함, 돌 상. 촛불은 늘 켜져 있고 밤에는 더 밝게 흔들린다.
   - 석축(법당 뒤 비탈, 마당 서쪽 가장자리), 석등, 마당에서 능선길까지 내려가는 돌계단(지형 따라 마흔두 단 안팎), 능선길 옆 표지석, 소나무, 화강암 바위.
   존중: 지금도 기도하러 오는 실제 암자다. 웃음거리로 쓰지 않고 실제 건물 이름(전각 이름)은 쓰지 않는다. 현판과 표지석은 '자운암'만.
   그리기 호출 3: 본체(정점색 + 캔버스 아틀라스 한 장), 촛불(늘), 불빛 번짐(밤). 데스크톱 800m, 휴대폰 520m 밖이면 숨김(DistVis).
   충돌: __g.buildingAt 감싸기. pad 0(걷기)은 법당 기단, 절벽, 촛불 단, 석등, 큰 바위, 석축을 막는다. 0<pad<=3(나무, 소품 배치)은 터 전체를 막는다.
     pad 가 큰 질의(걸어가기 목표 pad 6)에는 끼어들지 않는다(가짜 건물에 문이 없어서). 막힌 곳에서 E 는 자운암 카드(RPGX.interact 사슬, 앞 고리가 먼저).
   걷는 높이: 돌계단 위는 Roads.lift 감싸기로 디딤판 높이.
   ?jaunam=0 끄기. API: window.Jaunam = {off, ready, stats, plan(D), flat(D), solidAt(x,z), siteAt(x,z,pad), spawn(), O} . Node 검사: tests/jaunamnode.js */
(function(){
"use strict";
const QS=(typeof location!=="undefined")?new URLSearchParams(location.search):new URLSearchParams("");
const API={off:QS.get("jaunam")==="0",ready:false,stats:{}};
if(typeof window!=="undefined")window.Jaunam=API;
const L=(k,e)=>(typeof window!=="undefined"&&window.I18N&&I18N.L)?I18N.L(k,e):k;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pip=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;};
const rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];

/* ───────── 1) 자리 (Node 에서도 쓴다) ───────── */
const POI0=[278.1,1451.8];
function poiOf(D){const p=((D&&D.poi)||[]).find(q=>q&&q.n==="자운암"&&q.c);return p?[p.c[0],p.c[1]]:POI0.slice();}
function grid(D){const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n;return {X0,Z0,X1,Z1,GN,CW:(X1-X0)/(GN-1),CH:(Z1-Z0)/(GN-1)};}
// 높이 격자의 삼각형 보간(지형 메시와 같은 대각선): landmarks2.js gH 와 같다
function triH(D,x,z){const g=grid(D),HV=D.hm.v;const u=clamp((x-g.X0)/(g.X1-g.X0),0,1)*(g.GN-1),v=clamp((z-g.Z0)/(g.Z1-g.Z0),0,1)*(g.GN-1);
  const c=Math.min(g.GN-2,Math.floor(u)),r=Math.min(g.GN-2,Math.floor(v)),fu=u-c,fv=v-r;const a=HV[r*g.GN+c],d=HV[r*g.GN+c+1],b=HV[(r+1)*g.GN+c],cc=HV[(r+1)*g.GN+c+1];
  return (fu+fv<=1?a+(d-a)*fu+(b-a)*fv:cc+(b-cc)*(1-fu)+(d-cc)*(1-fv))-40;}
// 터 배치: 고르는 꼭짓점 3×3 의 가운데(FC) 기준. 앞(서쪽) = -x
function plan(D){const g=grid(D),O=poiOf(D);const cu=Math.round((O[0]-g.X0)/g.CW),cv=Math.round((O[1]-g.Z0)/g.CH);
  const FC=[g.X0+cu*g.CW,g.Z0+cv*g.CH];const W=(dx,dz)=>[FC[0]+dx,FC[1]+dz];
  const flat=[g.X0+(cu-1)*g.CW,g.Z0+(cv-1)*g.CH,g.X0+(cu+1)*g.CW,g.Z0+(cv+1)*g.CH];
  const verts=[];for(let r=cv-1;r<=cv+1;r++)for(let c=cu-1;c<=cu+1;c++)verts.push(r*g.GN+c);
  const P={O,FC,flat,verts,cu,cv};
  // 법당(몸채 x 6.5~11.1, z -10.1~-2.1), 기단은 그보다 넓게
  P.hall={x0:FC[0]+6.5,x1:FC[0]+11.1,z0:FC[1]-10.1,z1:FC[1]-2.1};
  P.base={x0:FC[0]+5.1,x1:FC[0]+11.7,z0:FC[1]-10.8,z1:FC[1]-1.4};
  P.baseStep={x0:FC[0]+4.3,x1:FC[0]+5.1,z0:FC[1]-7.4,z1:FC[1]-4.8};
  // 마애불 절벽: 앞면 x = FC+12.6, 가운데 z = FC+8
  P.cliff={fx:FC[0]+12.6,cz:FC[1]+8,hw:6.2};
  P.cliffPoly=[[P.cliff.fx-0.2,P.cliff.cz-6.4],[P.cliff.fx+9,P.cliff.cz-7.5],[P.cliff.fx+9,P.cliff.cz+7.5],[P.cliff.fx-0.2,P.cliff.cz+6.4]];
  P.shrine={x0:FC[0]+10.3,x1:FC[0]+12.5,z0:FC[1]+6.6,z1:FC[1]+9.4};
  P.box={x0:FC[0]+10.6,x1:FC[0]+11.2,z0:FC[1]+10.0,z1:FC[1]+10.7};
  P.lantern=W(3.2,-8.6);
  P.wallBack={x:FC[0]+13.0,z0:FC[1]-12.5,z1:FC[1]+1.2};
  P.yard=[FC[0]-10.9,FC[1]-15.2,FC[0]+5.0,FC[1]+15.2];
  // 마당 서쪽 석축(계단 자리는 비운다)
  P.stepZ=FC[1]+1.5;P.wallW={x:FC[0]-11.3,z0:FC[1]-15.6,z1:FC[1]+15.6,gap:[P.stepZ-1.4,P.stepZ+1.4]};
  // 돌계단: 마당 끝에서 서쪽 능선길(자운암능선)의 가장 가까운 점까지
  const s0=[FC[0]-11.0,P.stepZ];let best=null;
  for(const r of (D.r||[])){if(r.n!=="자운암능선"&&r.t!=="path")continue;const p=r.p;for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1;
    const t=clamp(((s0[0]-a[0])*dx+(s0[1]-a[1])*dz)/l2,0,1),q=[a[0]+dx*t,a[1]+dz*t],d=Math.hypot(q[0]-s0[0],q[1]-s0[1]);if(q[0]<s0[0]-6&&d<45&&(!best||d<best[0]))best=[d,q];}}
  const s1=best?best[1]:[s0[0]-19,s0[1]];P.steps={a:s0,b:s1,w:1.7};
  P.marker=[s1[0]+1.2,s1[1]-1.9];
  P.spawn=W(-2.2,1.6);
  P.pines=[[-14,-12],[-15.5,9.5],[16,-14.5],[19,15],[-6,18.5],[4,-18.8],[-20,-5],[-21.5,7.5],[20.5,1],[14.5,21],[-12,-19],[24,-6]].map(q=>W(q[0],q[1]));
  P.rocks=[[13.8,-13.6,1.7],[-9,-16.2,1.2],[7.5,16.4,1.4],[-13.2,-4.2,0.9],[16.2,4.2,1.9],[-12.8,12.4,1.1],[1.8,-15.9,0.8],[17.5,-7.2,2.3],[-16.5,1.2+4.6,0.8],[11.5,17.2,1.0]].map(q=>[FC[0]+q[0],FC[1]+q[1],q[2]]);
  // 걷기를 막는 것(pad 0)
  P.solids=[rect(P.base.x0,P.base.z0,P.base.x1,P.base.z1),P.cliffPoly,rect(P.shrine.x0,P.shrine.z0,P.shrine.x1,P.shrine.z1),rect(P.box.x0,P.box.z0,P.box.x1,P.box.z1),
    rect(P.lantern[0]-0.45,P.lantern[1]-0.45,P.lantern[0]+0.45,P.lantern[1]+0.45),rect(P.wallBack.x-0.3,P.wallBack.z0,P.wallBack.x+6,P.wallBack.z1),
    rect(P.wallW.x-0.35,P.wallW.z0,P.wallW.x+0.35,P.wallW.gap[0]),rect(P.wallW.x-0.35,P.wallW.gap[1],P.wallW.x+0.35,P.wallW.z1)];
  for(const r of P.rocks)if(r[2]>=1.2){const k=r[2]*0.8;P.solids.push(rect(r[0]-k,r[1]-k,r[0]+k,r[1]+k));}
  // 터(나무, 소품을 비울 자리): 마당 + 법당 + 절벽 앞 + 계단 띠
  P.site=[[FC[0]-12.2,FC[1]-17],[FC[0]+14,FC[1]-17],[FC[0]+14,FC[1]+16.5],[FC[0]-12.2,FC[1]+16.5]];
  return P;}
// 계단 띠 안인지(가운데 선에서의 거리, 진행 t)
function stepT(P,x,z){const a=P.steps.a,b=P.steps.b,dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;const t=((x-a[0])*dx+(z-a[1])*dz)/l,s=(-(x-a[0])*dz+(z-a[1])*dx)/l;return [t,s,l];}
function solidAt(P,x,z){if(Math.abs(x-P.FC[0])>40||Math.abs(z-P.FC[1])>40)return false;for(const s of P.solids)if(pip(x,z,s))return true;return false;}
function siteAt(P,x,z,pad){if(Math.abs(x-P.FC[0])>48||Math.abs(z-P.FC[1])>48)return false;if(pip(x,z,P.site))return true;const [t,s,l]=stepT(P,x,z);return t>-0.5&&t<l+0.8&&Math.abs(s)<P.steps.w/2+(pad||0)+0.4;}
// 고르기: 3×3 꼭짓점을 평균으로(원래 값과 바뀐 양을 돌려준다)
function flat(D){if(!D||!D.hm||!D.bounds||D.__jaunFlat)return null;D.__jaunFlat=1;const P=plan(D),HV=D.hm.v;let s=0;for(const i of P.verts)s+=HV[i];const Lv=Math.round(s/P.verts.length*10)/10;let mx=0;
  for(const i of P.verts){mx=Math.max(mx,Math.abs(HV[i]-Lv));HV[i]=Lv;}return {level:+(Lv-40).toFixed(1),verts:P.verts.length,maxChange:+mx.toFixed(1)};}
Object.assign(API,{plan,flat,triH,poiOf,stepT,solidAt:(x,z)=>API.P?solidAt(API.P,x,z):false,siteAt:(x,z,pad)=>API.P?siteAt(API.P,x,z,pad):false,_solidAt:solidAt,_siteAt:siteAt});
if(API.off||typeof window==="undefined"||!window.THREE)return;

/* ───────── 2) 지형 고르기 (본문 start() 전) ───────── */
function tryFlat(){try{if(window.__g)return;const DD=(typeof D!=="undefined")?D:null;if(!DD)return;const r=flat(DD);if(r){API.stats.flat=r;console.log("[JAUNAM] flat",JSON.stringify(r));}}catch(e){}}
if(window.fetch){const of=window.fetch;window.fetch=function(u){try{const s=typeof u==="string"?u:(u&&u.url)||"";if(/photos\.json|courses\.json/.test(s))tryFlat();}catch(e){}return of.apply(this,arguments);};}
tryFlat();

/* ───────── 3) 캔버스 아틀라스 ───────── */
const T=window.THREE;
function rnd(seed){let s=(seed>>>0)%2147483647||1;return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};}
function speckle(g,X,Y,w,h,n,cols,r,seed){const R=rnd(seed);for(let i=0;i<n;i++){g.fillStyle=cols[Math.floor(R()*cols.length)];const s=r*(0.5+R());g.fillRect(X+R()*w,Y+R()*h,s,s);}}
function makeAtlas(K,S){const A=K.atlas(1024*S,1024*S),U={};const k=S;
  // 마애불(돋을새김 음영)을 먼저(가장 큰 칸). 둘레는 절벽 색과 이어지게 화강암 결
  U.buddha=A.draw(256*k,512*k,(g,X,Y,w,h)=>{drawBuddha(g,X,Y,w,h,k);});
  // 화강암 다듬은 돌(옆벽, 기단, 석축)
  U.stone=A.draw(256*k,256*k,(g,X,Y,w,h)=>{g.fillStyle="#8d877c";g.fillRect(X,Y,w,h);const R=rnd(11);const rows=6;let y=Y;
    for(let r=0;r<rows;r++){const rh=h/rows;let x=X-(r%2)*w*0.17;while(x<X+w){const bw=w*(0.24+R()*0.16);const t=0.86+R()*0.18;g.fillStyle=`rgb(${Math.round(196*t)},${Math.round(190*t)},${Math.round(176*t)})`;g.fillRect(x+2*k,y+2*k,bw-4*k,rh-4*k);
      g.fillStyle="rgba(255,255,255,0.18)";g.fillRect(x+2*k,y+2*k,bw-4*k,2*k);g.fillStyle="rgba(0,0,0,0.16)";g.fillRect(x+2*k,y+rh-5*k,bw-4*k,3*k);x+=bw;}y+=rh;}
    speckle(g,X,Y,w,h,1600*k,["rgba(60,55,50,0.35)","rgba(255,255,255,0.3)","rgba(120,110,95,0.3)"],1.4*k,5);});
  // 격자 문살 문 한 짝(종이 바탕 + 빗살)
  U.door=A.draw(128*k,256*k,(g,X,Y,w,h)=>{g.fillStyle="#5a3220";g.fillRect(X,Y,w,h);const m=9*k;g.fillStyle="#d9c9a4";g.fillRect(X+m,Y+m,w-2*m,h*0.72-m);g.fillStyle="#4a2a1a";g.fillRect(X+m,Y+h*0.72,w-2*m,h*0.28-m);
    g.save();g.beginPath();g.rect(X+m,Y+m,w-2*m,h*0.72-m);g.clip();g.strokeStyle="#6b3b22";g.lineWidth=3.2*k;const st=13*k;
    for(let d=-h;d<w+h;d+=st){g.beginPath();g.moveTo(X+d,Y);g.lineTo(X+d+h,Y+h);g.stroke();g.beginPath();g.moveTo(X+d,Y+h);g.lineTo(X+d+h,Y);g.stroke();}
    g.strokeStyle="#7a4429";g.lineWidth=2*k;for(let x=X+m;x<X+w-m;x+=st*1.5){g.beginPath();g.moveTo(x,Y);g.lineTo(x,Y+h);g.stroke();}g.restore();
    g.fillStyle="#3d2214";g.fillRect(X+m+6*k,Y+h*0.78,w-2*m-12*k,3*k);g.fillRect(X+m+6*k,Y+h*0.88,w-2*m-12*k,3*k);});
  // 기와(수키와 줄)
  U.tile=A.draw(256*k,256*k,(g,X,Y,w,h)=>{g.fillStyle="#4f5257";g.fillRect(X,Y,w,h);const n=10,cw=w/n;
    for(let i=0;i<n;i++){const x=X+i*cw;const gr=g.createLinearGradient(x,0,x+cw,0);gr.addColorStop(0,"#3c3f44");gr.addColorStop(0.35,"#6a6e74");gr.addColorStop(0.6,"#5c6066");gr.addColorStop(1,"#35383c");g.fillStyle=gr;g.fillRect(x+cw*0.18,Y,cw*0.64,h);}
    g.fillStyle="rgba(0,0,0,0.22)";for(let y=Y;y<Y+h;y+=h/8)g.fillRect(X,y,w,2*k);speckle(g,X,Y,w,h,500*k,["rgba(255,255,255,0.08)","rgba(0,0,0,0.12)"],1.5*k,7);});
  // 단청 띠(창방): 녹청 바탕, 머리초(양 끝 둥근 무늬), 가운데 비단 무늬
  U.dan=A.draw(512*k,64*k,(g,X,Y,w,h)=>{g.fillStyle="#2f7d6b";g.fillRect(X,Y,w,h);g.fillStyle="#1f4f8a";g.fillRect(X,Y,w,h*0.16);g.fillRect(X,Y+h*0.84,w,h*0.16);g.fillStyle="#f2efe4";g.fillRect(X,Y+h*0.16,w,2*k);g.fillRect(X,Y+h*0.84-2*k,w,2*k);
    const cy=Y+h/2;const head=(cx,dir)=>{for(const [r,c] of [[h*0.38,"#c0392b"],[h*0.3,"#f2efe4"],[h*0.24,"#1f4f8a"],[h*0.15,"#f2c94c"],[h*0.07,"#c0392b"]]){g.fillStyle=c;g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.fill();}
      for(let i=0;i<3;i++){g.fillStyle=i%2?"#f2efe4":"#c0392b";g.fillRect(cx+dir*(h*0.42+i*7*k),Y+h*0.18,5*k,h*0.64);}};
    head(X+h*0.5,1);head(X+w-h*0.5,-1);g.fillStyle="#c0392b";for(let x=X+w*0.3;x<X+w*0.7;x+=16*k){g.beginPath();g.moveTo(x,cy-h*0.2);g.lineTo(x+8*k,cy);g.lineTo(x,cy+h*0.2);g.lineTo(x-8*k,cy);g.closePath();g.fill();}
    g.fillStyle="#f2c94c";for(let x=X+w*0.3+8*k;x<X+w*0.7;x+=16*k){g.fillRect(x-2*k,cy-2*k,4*k,4*k);}});
  // 막새(처마 끝 기와 마구리)
  U.eave=A.draw(256*k,32*k,(g,X,Y,w,h)=>{g.fillStyle="#2c2e31";g.fillRect(X,Y,w,h);const n=10,cw=w/n;for(let i=0;i<n;i++){const cx=X+(i+0.5)*cw;g.fillStyle="#55595f";g.beginPath();g.arc(cx,Y+h*0.55,h*0.4,0,Math.PI*2);g.fill();g.strokeStyle="#3a3d41";g.lineWidth=1.5*k;g.beginPath();g.arc(cx,Y+h*0.55,h*0.22,0,Math.PI*2);g.stroke();}});
  // 서까래(처마 밑): 녹색 서까래, 붉은 바탕, 끝 둥근 무늬
  U.raft=A.draw(256*k,64*k,(g,X,Y,w,h)=>{g.fillStyle="#8a2f23";g.fillRect(X,Y,w,h);const n=10,cw=w/n;for(let i=0;i<n;i++){const x=X+i*cw;g.fillStyle="#2f7d6b";g.fillRect(x+cw*0.2,Y,cw*0.6,h);g.fillStyle="#f2c94c";g.fillRect(x+cw*0.2,Y+h-8*k,cw*0.6,3*k);g.fillStyle="#1f4f8a";g.fillRect(x+cw*0.2,Y+h-5*k,cw*0.6,5*k);}});
  // 풍판(박공 아래 붉은 갈색 널)
  U.board=A.draw(128*k,128*k,(g,X,Y,w,h)=>{g.fillStyle="#8b3f26";g.fillRect(X,Y,w,h);for(let x=X;x<X+w;x+=w/7){g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(x,Y,2*k,h);g.fillStyle="rgba(255,255,255,0.07)";g.fillRect(x+3*k,Y,3*k,h);}g.fillStyle="rgba(40,20,10,0.35)";g.fillRect(X,Y+h*0.5,w,4*k);});
  // 박석(마당 길)
  U.pave=A.draw(128*k,128*k,(g,X,Y,w,h)=>{g.fillStyle="#7d776c";g.fillRect(X,Y,w,h);const R=rnd(31);for(let i=0;i<26;i++){const cx=X+R()*w,cy=Y+R()*h,r=(10+R()*14)*k;const t=0.85+R()*0.25;g.fillStyle=`rgb(${Math.round(170*t)},${Math.round(165*t)},${Math.round(152*t)})`;
      g.beginPath();for(let a=0;a<6;a++){const an=a/6*Math.PI*2+R()*0.4,rr=r*(0.75+R()*0.3);a?g.lineTo(cx+Math.cos(an)*rr,cy+Math.sin(an)*rr):g.moveTo(cx+Math.cos(an)*rr,cy+Math.sin(an)*rr);}g.closePath();g.fill();}});
  // 현판, 표지석 글자
  U.plaque=A.draw(192*k,64*k,(g,X,Y,w,h)=>{g.fillStyle="#2b1d14";g.fillRect(X,Y,w,h);g.strokeStyle="#c9a24a";g.lineWidth=4*k;g.strokeRect(X+3*k,Y+3*k,w-6*k,h-6*k);K.text(g,[{t:L("자운암","Jaunam"),c:"#f0d58a",k:0.66}],X,Y,w,h);});
  U.marker=A.draw(128*k,192*k,(g,X,Y,w,h)=>{g.fillStyle="#9c968a";g.fillRect(X,Y,w,h);speckle(g,X,Y,w,h,500*k,["rgba(60,55,50,0.35)","rgba(255,255,255,0.3)"],1.4*k,9);
    g.save();g.translate(X+w/2,Y+h/2);const ch=L("자운암","Jaunam");g.fillStyle="#3a332b";g.textAlign="center";g.textBaseline="middle";
    if(/[가-힣]/.test(ch)){g.font=`700 ${Math.round(42*k)}px 'Noto Serif KR','Noto Sans KR',serif`;[...ch].forEach((c,i)=>g.fillText(c,0,(i-1)*h*0.27));}
    else{g.rotate(-Math.PI/2);g.font=`700 ${Math.round(30*k)}px serif`;g.fillText(ch,0,0);}g.restore();});
  return {A,U};}
function drawBuddha(g,X,Y,w,h,k){
  // 바탕: 화강암
  g.fillStyle="#a7a196";g.fillRect(X,Y,w,h);speckle(g,X,Y,w,h,2600*k,["rgba(70,64,58,0.3)","rgba(255,255,255,0.25)","rgba(130,120,105,0.3)"],1.5*k,13);
  const R=rnd(17);for(let i=0;i<5;i++){const x=X+R()*w;const gr=g.createLinearGradient(x,0,x+12*k,0);gr.addColorStop(0,"rgba(60,58,52,0)");gr.addColorStop(0.5,"rgba(60,58,52,0.22)");gr.addColorStop(1,"rgba(60,58,52,0)");g.fillStyle=gr;g.fillRect(x,Y+R()*h*0.3,12*k,h*(0.4+R()*0.5));}
  // 다듬은 면(감실): 약간 밝게, 둥근 위
  const cx=X+w/2;g.fillStyle="rgba(255,250,240,0.10)";g.beginPath();g.moveTo(X+w*0.08,Y+h);g.lineTo(X+w*0.08,Y+h*0.16);g.quadraticCurveTo(cx,Y-h*0.02,X+w*0.92,Y+h*0.16);g.lineTo(X+w*0.92,Y+h);g.closePath();g.fill();
  // 돋을새김: 채움 + 빛(왼쪽 위 밝게) + 그늘(오른쪽 아래 어둡게)
  const rel=(path,fill)=>{g.save();g.translate(2.2*k,2.6*k);path();g.fillStyle="rgba(40,36,30,0.55)";g.fill();g.restore();g.save();g.translate(-1.2*k,-1.2*k);path();g.fillStyle="rgba(255,252,244,0.45)";g.fill();g.restore();path();g.fillStyle=fill;g.fill();};
  const line=(pts,dark,lw)=>{g.lineCap="round";g.lineJoin="round";g.lineWidth=(lw||2)*k;g.strokeStyle=dark?"rgba(45,40,34,0.6)":"rgba(255,252,244,0.5)";g.beginPath();pts.forEach((p,i)=>i?g.lineTo(X+p[0]*w+(dark?0:-1*k),Y+p[1]*h+(dark?0:-1*k)):g.moveTo(X+p[0]*w+(dark?0:-1*k),Y+p[1]*h+(dark?0:-1*k)));g.stroke();};
  const P=(x,y)=>[X+x*w,Y+y*h];
  // 광배(새긴 선)
  g.lineWidth=2.2*k;g.strokeStyle="rgba(50,45,38,0.45)";g.beginPath();g.ellipse(cx,Y+h*0.17,w*0.22,h*0.11,0,0,Math.PI*2);g.stroke();
  g.strokeStyle="rgba(255,250,240,0.35)";g.beginPath();g.ellipse(cx-1*k,Y+h*0.17-1*k,w*0.22,h*0.11,0,0,Math.PI*2);g.stroke();
  // 몸(법의): 어깨에서 발목까지
  const body=()=>{g.beginPath();g.moveTo(...P(0.5,0.235));g.bezierCurveTo(...P(0.33,0.24),...P(0.24,0.27),...P(0.25,0.34));g.bezierCurveTo(...P(0.24,0.55),...P(0.27,0.78),...P(0.31,0.88));
    g.lineTo(...P(0.69,0.88));g.bezierCurveTo(...P(0.73,0.78),...P(0.76,0.55),...P(0.75,0.34));g.bezierCurveTo(...P(0.76,0.27),...P(0.67,0.24),...P(0.5,0.235));g.closePath();};
  rel(body,"#b3ada2");
  // 옷주름: 가슴과 다리에 U 자 주름
  for(let i=0;i<6;i++){const y=0.42+i*0.07,s=0.17-i*0.008;line([[0.5-s,y-0.03],[0.5-s*0.5,y+0.02],[0.5,y+0.03],[0.5+s*0.5,y+0.02],[0.5+s,y-0.03]],true,2.2);line([[0.5-s,y-0.03],[0.5-s*0.5,y+0.02],[0.5,y+0.03],[0.5+s*0.5,y+0.02],[0.5+s,y-0.03]],false,1.4);}
  line([[0.3,0.3],[0.33,0.5],[0.31,0.7],[0.33,0.86]],true,2);line([[0.7,0.3],[0.67,0.5],[0.69,0.7],[0.67,0.86]],true,2);
  // 두 손(가슴 앞, 배 앞)
  const hand=(x,y,rx,ry)=>()=>{g.beginPath();g.ellipse(X+x*w,Y+y*h,rx*w,ry*h,0,0,Math.PI*2);};
  rel(hand(0.44,0.36,0.05,0.022),"#b8b2a6");rel(hand(0.56,0.42,0.05,0.022),"#b8b2a6");line([[0.41,0.355],[0.47,0.355]],true,1.2);line([[0.53,0.415],[0.59,0.415]],true,1.2);
  // 목(세 줄), 머리
  rel(()=>{g.beginPath();g.rect(X+w*0.455,Y+h*0.205,w*0.09,h*0.035);},"#b5afa3");line([[0.46,0.22],[0.54,0.22]],true,1.2);line([[0.46,0.232],[0.54,0.232]],true,1.2);
  rel(()=>{g.beginPath();g.ellipse(cx,Y+h*0.165,w*0.1,h*0.052,0,0,Math.PI*2);},"#bab4a8");
  // 육계(정수리 살상투), 나발(곱슬 점)
  rel(()=>{g.beginPath();g.ellipse(cx,Y+h*0.108,w*0.055,h*0.022,0,0,Math.PI*2);},"#b0aa9e");
  g.fillStyle="rgba(50,45,38,0.4)";for(let i=0;i<22;i++){const a=Math.PI*(1.05+i/21*0.9),r=w*0.085;g.fillRect(cx+Math.cos(a)*r*(0.6+(i%3)*0.15)-1*k,Y+h*0.15+Math.sin(a)*h*0.04*(0.6+(i%3)*0.15),2*k,2*k);}
  // 긴 귀, 감은 눈, 코, 입, 백호
  rel(()=>{g.beginPath();g.ellipse(cx-w*0.105,Y+h*0.172,w*0.018,h*0.03,0,0,Math.PI*2);},"#b5afa3");rel(()=>{g.beginPath();g.ellipse(cx+w*0.105,Y+h*0.172,w*0.018,h*0.03,0,0,Math.PI*2);},"#b5afa3");
  g.globalAlpha=0.7;line([[0.445,0.162],[0.465,0.167],[0.483,0.163]],true,1.1);line([[0.517,0.163],[0.535,0.167],[0.555,0.162]],true,1.1);line([[0.497,0.176],[0.494,0.186],[0.506,0.187]],true,0.9);line([[0.488,0.197],[0.5,0.2],[0.512,0.197]],true,1.0);
  line([[0.44,0.152],[0.465,0.148],[0.485,0.152]],false,1);line([[0.515,0.152],[0.535,0.148],[0.56,0.152]],false,1);g.globalAlpha=1;
  g.fillStyle="rgba(50,45,38,0.5)";g.beginPath();g.arc(cx,Y+h*0.152,1.6*k,0,Math.PI*2);g.fill();
  // 두 발과 연꽃 대좌
  rel(()=>{g.beginPath();g.ellipse(cx-w*0.07,Y+h*0.895,w*0.05,h*0.012,0,0,Math.PI*2);g.ellipse(cx+w*0.07,Y+h*0.895,w*0.05,h*0.012,0,0,Math.PI*2);},"#b5afa3");
  for(let i=0;i<7;i++){const x=0.26+i*0.08;rel(()=>{g.beginPath();g.moveTo(X+(x-0.045)*w,Y+h*0.95);g.quadraticCurveTo(X+x*w,Y+h*0.895,X+(x+0.045)*w,Y+h*0.95);g.closePath();},"#aaa498");}
  g.fillStyle="rgba(45,40,34,0.35)";g.fillRect(X+w*0.2,Y+h*0.95,w*0.6,2*k);
  // 비에 씻긴 얼룩(세로 줄), 아래쪽 이끼
  for(let i=0;i<4;i++){const x=X+w*(0.15+i*0.23)+R()*8*k;g.fillStyle="rgba(70,66,58,0.12)";g.fillRect(x,Y+h*0.25,5*k,h*0.7);}
  const mg=g.createLinearGradient(0,Y+h*0.9,0,Y+h);mg.addColorStop(0,"rgba(90,110,70,0)");mg.addColorStop(1,"rgba(90,110,70,0.35)");g.fillStyle=mg;g.fillRect(X,Y+h*0.9,w,h*0.1);
}

/* ───────── 4) 도형 도우미 ───────── */
const CC=new T.Color();
function colOf(c){if(Array.isArray(c))return c;CC.set(c);return [CC.r,CC.g,CC.b];}
// 앞(보는 쪽)에서 A 왼아래, B 오른아래, C 오른위, D 왼위. 법선은 보는 쪽
function quad(b,A,B,C,D,col,uv,WU){const e1=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],e2=[D[0]-A[0],D[1]-A[1],D[2]-A[2]];let nx=e1[1]*e2[2]-e1[2]*e2[1],ny=e1[2]*e2[0]-e1[0]*e2[2],nz=e1[0]*e2[1]-e1[1]*e2[0];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
  const cs=Array.isArray(col)&&Array.isArray(col[0])?col.map(colOf):null;const c0=cs?null:colOf(col);const P=[A,B,C,A,C,D],I=[0,1,2,0,2,3];
  const ux=uv?[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]]:null;
  for(let k=0;k<6;k++){const q=P[k];b.p.push(q[0],q[1],q[2]);b.n.push(nx,ny,nz);const c=cs?cs[I[k]]:c0;b.c.push(c[0],c[1],c[2]);if(ux)b.u.push(ux[I[k]][0],ux[I[k]][1]);else b.u.push(WU[0],WU[1]);b.l.push(0);}}
function tri(b,A,B,C,col,WU,uvs){const e1=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],e2=[C[0]-A[0],C[1]-A[1],C[2]-A[2]];let nx=e1[1]*e2[2]-e1[2]*e2[1],ny=e1[2]*e2[0]-e1[0]*e2[2],nz=e1[0]*e2[1]-e1[1]*e2[0];const nl=Math.hypot(nx,ny,nz)||1;
  const c=colOf(col);[A,B,C].forEach((q,i)=>{b.p.push(q[0],q[1],q[2]);b.n.push(nx/nl,ny/nl,nz/nl);b.c.push(c[0],c[1],c[2]);if(uvs)b.u.push(uvs[i][0],uvs[i][1]);else b.u.push(WU[0],WU[1]);b.l.push(0);});}
// 바위: 모서리를 흔든 이십면체(같은 꼭짓점은 같이 움직임), 각진 면
// K.add copies the triangles immediately. Reuse one scratch geometry per
// detail level and always deform the pristine positions, never a previous rock.
function rockTemplate(detail){
  const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position;
  const corner=new Uint16Array(p.count),unique=new Map();
  for(let i=0;i<p.count;i++){
    const key=p.getX(i).toFixed(3)+","+p.getY(i).toFixed(3)+","+p.getZ(i).toFixed(3);
    if(!unique.has(key))unique.set(key,unique.size);
    corner[i]=unique.get(key);
  }
  return {g,base:p.array.slice(),corner,scale:new Float64Array(unique.size)};
}
function rockGeo(cache,r,detail,seed,sx,sy,sz){
  const {g,base,corner,scale}=cache[detail]??=rockTemplate(detail);
  const p=g.attributes.position,R=rnd(seed);
  for(let i=0;i<scale.length;i++)scale[i]=.78+R()*.4;
  for(let i=0;i<corner.length;i++){
    const d=scale[corner[i]],j=i*3;
    p.setXYZ(i,base[j]*d*r*sx,base[j+1]*d*r*sy,base[j+2]*d*r*sz);
  }
  g.computeVertexNormals();return g;
}
const hash=(x,z)=>{let h=(Math.round(x*7)*73856093)^(Math.round(z*7)*19349663);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967295;};

/* ───────── 5) 짓기 ───────── */
const t0=performance.now();
function boot(){const G=window.__g,K=window.NatureKit,el=performance.now()-t0;
  if(!G||!G.scene||!G.camera||!G.D||!G.hAt||!G.buildingAt||!K||!K.Buf)return setTimeout(boot,400);
  if(!(window.Roads&&(Roads.ready||Roads.off))&&el<40000)return setTimeout(boot,400);
  const run=()=>{try{build(G,K);}catch(e){console.warn("[JAUNAM]",e);API.error=String(e&&e.stack||e);API.ready=true;}};
  const P0=plan(G.D);if(window.BuildQueue)BuildQueue.add("JAUNAM",run,{x:P0.FC[0],z:P0.FC[1]});else run();}
setTimeout(boot,1500);

function build(G,K){const tb=performance.now();const P=plan(G.D);API.P=P;API.O=P.O;
  const D=G.D,gH=(x,z)=>triH(D,x,z);const MOBILE=K.MOBILE,LOW=K.LOW,S=MOBILE?0.5:1;
  const {A,U}=makeAtlas(K,S);API.stats.atlasMiss=Object.keys(U).filter(k=>U[k][0]===U[k][2]);const WU=K.WHITE_UV;const b=K.Buf();const FC=P.FC;
  const Lv=gH(FC[0],FC[1]);// 고른 마당 높이
  const box=(cx,cy,cz,sx,sy,sz,col,ry)=>K.box(b,cx,cy,cz,sx,sy,sz,ry||0,colOf(col));
  const Q=(A_,B_,C_,D_,col,uv)=>quad(b,A_,B_,C_,D_,col,uv,WU);
  // uv 칸을 가로 nu, 세로 nv 로 잘라 반복(아틀라스라 래핑 대신 면을 나눈다)
  const tiled=(o,ux,uy,W,H,nu,nv,uv,col)=>{for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a0=i/nu,a1=(i+1)/nu,b0=j/nv,b1=(j+1)/nv;
      const p=(s,t)=>[o[0]+ux[0]*W*s+uy[0]*H*t,o[1]+ux[1]*W*s+uy[1]*H*t,o[2]+ux[2]*W*s+uy[2]*H*t];Q(p(a0,b0),p(a1,b0),p(a1,b1),p(a0,b1),col||"#ffffff",uv);}};
  const n=(v)=>Math.max(1,Math.round(v));

  /* 마당: 다진 흙(마사토) 면, 박석 길 */
  {const [x0,z0,x1,z1]=P.yard,y=Lv+0.07;const C1=colOf("#b3a086"),C2=colOf("#ab9a80");
    for(let i=0;i<8;i++)for(let j=0;j<10;j++){const a=x0+(x1-x0)*i/8,c=x0+(x1-x0)*(i+1)/8,d=z0+(z1-z0)*j/10,e=z0+(z1-z0)*(j+1)/10;const h_=hash(a,d),k0=h_>0.5?C1:C2,kk=0.95+0.08*hash(d,a),k=[k0[0]*kk,k0[1]*kk,k0[2]*kk];
      // 위에서 보는 면: 보는 쪽(위)에서 반시계 = x 증가, z 감소 방향
      Q([a,y,e],[c,y,e],[c,y,d],[a,y,d],k);}
    // 박석 길: 계단 머리에서 법당 앞, 갈래는 마애불 앞
    const path=(xa,za,xb,zb,w)=>{const dx=xb-xa,dz=zb-za,l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,px=-uz*w/2,pz=ux*w/2,N=n(l/1.6);
      for(let i=0;i<N;i++){const s0=l*i/N,s1=l*(i+1)/N,ya=y+0.03;const a=[xa+ux*s0+px,ya,za+uz*s0+pz],c=[xa+ux*s1+px,ya,za+uz*s1+pz],d=[xa+ux*s1-px,ya,za+uz*s1-pz],e=[xa+ux*s0-px,ya,za+uz*s0-pz];
        const up=(A_,B_,C_,D_)=>{const cr=(B_[2]-A_[2])*(D_[0]-A_[0])-(B_[0]-A_[0])*(D_[2]-A_[2]);if(cr>0)Q(A_,B_,C_,D_,"#ffffff",U.pave);else Q(A_,D_,C_,B_,"#ffffff",U.pave);};up(a,c,d,e);}};
    path(FC[0]-10.8,P.stepZ,P.baseStep.x0-0.1,(P.baseStep.z0+P.baseStep.z1)/2,1.6);
    path(FC[0]+1.0,P.stepZ-0.6,P.shrine.x0-0.2,P.cliff.cz,1.2);}

  /* 석축: 마당 서쪽(계단 자리 비움), 법당 뒤 비탈 */
  const wallRun=(xa,za,xb,zb,top,thick,face)=>{// face: 보는 쪽 방향(+1 이면 -x 쪽에서 봄 등은 호출에서 맞춤)
    const dx=xb-xa,dz=zb-za,l=Math.hypot(dx,dz),N=n(l/1.4);
    for(let i=0;i<N;i++){const s0=i/N,s1=(i+1)/N,x0=xa+dx*s0,z0=za+dz*s0,x1=xa+dx*s1,z1=za+dz*s1;const g0=Math.min(gH(x0,z0),gH(x0-face[0]*0.6,z0-face[1]*0.6))-0.4,g1=Math.min(gH(x1,z1),gH(x1-face[0]*0.6,z1-face[1]*0.6))-0.4;
      const t0_=typeof top==="function"?top(x0,z0):top,t1=typeof top==="function"?top(x1,z1):top;
      // 앞면(보는 쪽 = face 반대 방향에서): 왼아래부터
      const ox=-face[0]*thick/2,oz=-face[1]*thick/2;
      Q([x1+ox,g1,z1+oz],[x0+ox,g0,z0+oz],[x0+ox,t0_,z0+oz],[x1+ox,t1,z1+oz],"#ffffff",U.stone);
      Q([x0-ox,Math.min(g0,t0_-0.5),z0-oz],[x1-ox,Math.min(g1,t1-0.5),z1-oz],[x1-ox,t1,z1-oz],[x0-ox,t0_,z0-oz],"#d8d2c6",U.stone);
      // 갓돌
      K.box(b,(x0+x1)/2,(t0_+t1)/2+0.07,(z0+z1)/2,Math.hypot(x1-x0,z1-z0)+0.04,0.16,thick+0.16,-Math.atan2(z1-z0,x1-x0),colOf("#b9b3a7"));}};
  {const W=P.wallW;wallRun(W.x,W.z1,W.x,W.gap[1],Lv+0.55,0.55,[1,0]);wallRun(W.x,W.gap[0],W.x,W.z0,Lv+0.55,0.55,[1,0]);
    const B=P.wallBack;wallRun(B.x,B.z0,B.x,B.z1,(x,z)=>Math.max(Lv+1.6,Math.min(Lv+3.2,gH(x+1.2,z)+0.2)),0.7,[-1,0]);}

  /* 법당 */
  const H=P.hall,BS=P.base,FY=Lv+0.62,CT=FY+2.6;API.stats.floor=+FY.toFixed(2);
  {// 기단: 윗면, 옆면(돌)
    const y0=Lv-0.35;Q([BS.x0,FY,BS.z1],[BS.x1,FY,BS.z1],[BS.x1,FY,BS.z0],[BS.x0,FY,BS.z0],"#a49d90");
    const side=(ax,az,bx,bz)=>{const l=Math.hypot(bx-ax,bz-az);tiled([ax,y0,az],[(bx-ax)/l,0,(bz-az)/l],[0,1,0],l,FY-y0,n(l/1.6),1,U.stone);};
    side(BS.x0,BS.z0,BS.x0,BS.z1);// 앞(-x 에서 봄: 왼쪽 = z 작은 쪽)
    side(BS.x0,BS.z1,BS.x1,BS.z1);side(BS.x1,BS.z1,BS.x1,BS.z0);side(BS.x1,BS.z0,BS.x0,BS.z0);
    K.box(b,BS.x0+0.12,FY-0.05,(BS.z0+BS.z1)/2,0.26,0.12,BS.z1-BS.z0+0.06,0,colOf("#bdb6a9"));
    // 기단 앞 돌계단 두 단
    const s=P.baseStep,cz=(s.z0+s.z1)/2,w=s.z1-s.z0;box(s.x0+0.6,Lv+0.12,cz,0.8,0.5,w,"#a8a194");box(s.x0+0.2,Lv-0.02,cz,0.8,0.3,w+0.2,"#9d968a");}
  const zs=[H.z0,H.z0+(H.z1-H.z0)/3,H.z0+2*(H.z1-H.z0)/3,H.z1];
  {// 기둥(앞, 뒤): 붉은 갈색 둥근 기둥, 주춧돌
    const CYL=new T.CylinderGeometry(0.14,0.15,1,8);const M4=new T.Matrix4();
    for(const x of [H.x0,H.x1])for(const z of zs){M4.makeScale(1,CT-FY,1);M4.setPosition(x,(FY+CT)/2,z);K.add(b,CYL,M4,colOf("#6e3420"));box(x,FY+0.06,z,0.42,0.12,0.42,"#b0a99c");}
    // 정면 문: 칸마다 두 짝, 문지방(하인방), 상인방
    const xf=H.x0+0.03,yb=FY+0.32,yt=FY+2.18;
    for(let i=0;i<3;i++){const za=zs[i]+0.15,zb=zs[i+1]-0.15,zm=(za+zb)/2;
      Q([xf,yb,za],[xf,yb,zm],[xf,yt,zm],[xf,yt,za],"#ffffff",U.door);Q([xf,yb,zm],[xf,yb,zb],[xf,yt,zb],[xf,yt,zm],"#ffffff",U.door);
      box(xf+0.02,FY+0.16,(zs[i]+zs[i+1])/2,0.16,0.32,zs[i+1]-zs[i]-0.24,"#4a2a1a");box(xf+0.02,yt+0.1,(zs[i]+zs[i+1])/2,0.16,0.2,zs[i+1]-zs[i]-0.24,"#4a2a1a");}
    // 문설주 사이 판벽(기둥 옆 좁은 틈)
    // 창방(단청 띠): 앞, 뒤
    const by0=CT-0.38,by1=CT-0.04;Q([H.x0-0.16,by0,H.z0-0.2],[H.x0-0.16,by0,H.z1+0.2],[H.x0-0.16,by1,H.z1+0.2],[H.x0-0.16,by1,H.z0-0.2],"#ffffff",U.dan);
    Q([H.x1+0.16,by0,H.z1+0.2],[H.x1+0.16,by0,H.z0-0.2],[H.x1+0.16,by1,H.z0-0.2],[H.x1+0.16,by1,H.z1+0.2],"#ffffff",U.dan);
    box(H.x0-0.04,(by0+by1)/2,(H.z0+H.z1)/2,0.22,by1-by0-0.02,H.z1-H.z0+0.36,"#2f7d6b");box(H.x1+0.04,(by0+by1)/2,(H.z0+H.z1)/2,0.22,by1-by0-0.02,H.z1-H.z0+0.36,"#2f7d6b");
    // 주두(기둥머리 받침), 평방
    for(const x of [H.x0,H.x1])for(const z of zs)box(x,CT+0.08,z,0.34,0.16,0.34,"#2f7d6b");
    box(H.x0+0.08,CT+0.62,(H.z0+H.z1)/2,0.12,0.6,H.z1-H.z0+0.1,"#2f7d6b");box(H.x1-0.08,CT+0.62,(H.z0+H.z1)/2,0.12,0.6,H.z1-H.z0+0.1,"#2f7d6b");// 포벽
    box(H.x0,CT+0.24,(H.z0+H.z1)/2,0.3,0.16,H.z1-H.z0+0.5,"#1f4f8a");box(H.x1,CT+0.24,(H.z0+H.z1)/2,0.3,0.16,H.z1-H.z0+0.5,"#1f4f8a");
    // 옆벽, 뒷벽: 다듬은 화강암(사진의 오른쪽 돌벽)
    const wall=(ax,az,bx,bz)=>{const l=Math.hypot(bx-ax,bz-az);tiled([ax,FY,az],[(bx-ax)/l,0,(bz-az)/l],[0,1,0],l,CT-FY,n(l/1.5),2,U.stone);};
    wall(H.x0+0.05,H.z0,H.x1-0.05,H.z0);// 북쪽 벽(-z 에서 봄: 왼쪽 = +x? 보는 쪽 오른쪽이 -x) → 아래에서 양쪽 다 그림
    wall(H.x1-0.05,H.z1,H.x0+0.05,H.z1);wall(H.x1,H.z0+0.05,H.x1,H.z1-0.05);
    // 현판(가운데 칸 위)
    const pz=(zs[1]+zs[2])/2;Q([H.x0-0.3,CT+0.38,pz-0.75],[H.x0-0.3,CT+0.38,pz+0.75],[H.x0-0.3,CT+0.92,pz+0.75],[H.x0-0.3,CT+0.92,pz-0.75],"#ffffff",U.plaque);
    box(H.x0-0.24,CT+0.65,pz,0.08,0.62,1.62,"#2b1d14");}
  {// 맞배지붕: 용마루는 z 방향, 앞(서) 뒤(동)로 흘러내림. 처마는 살짝 오목하게
    const xm=(H.x0+H.x1)/2,RY=CT+2.05,zA=H.z0-0.95,zB=H.z1+0.95;
    const prof=s=>{// s 0 = 용마루, 1 = 처마 끝 (앞쪽) → [바깥 x 거리, y]
      const reach=(H.x1-H.x0)/2+1.35;const x=reach*s,y=RY-(RY-(CT+0.22))*(s*0.82+0.18*s*s*s);return [x,y-0.25*Math.sin(Math.PI*s)*0.35];};
    const NS=4;for(const dir of [-1,1]){for(let i=0;i<NS;i++){const [a0,y0]=prof(i/NS),[a1,y1]=prof((i+1)/NS);const xa=xm+dir*a0,xb=xm+dir*a1;
        const nz=n((zB-zA)/2.6);for(let j=0;j<nz;j++){const z0=zA+(zB-zA)*j/nz,z1=zA+(zB-zA)*(j+1)/nz;
          // 윗면(기와): 바깥(처마 쪽)에서 보면 아래가 처마
          if(dir<0)Q([xb,y1,z0],[xb,y1,z1],[xa,y0,z1],[xa,y0,z0],"#ffffff",U.tile);else Q([xb,y1,z1],[xb,y1,z0],[xa,y0,z0],[xa,y0,z1],"#ffffff",U.tile);
          // 아랫면(서까래 그림): 0.28 아래
          const d=0.28;if(i>=NS-2){if(dir<0)Q([xa,y0-d,z0],[xa,y0-d,z1],[xb,y1-d,z1],[xb,y1-d,z0],"#ffffff",U.raft);else Q([xa,y0-d,z1],[xa,y0-d,z0],[xb,y1-d,z0],[xb,y1-d,z1],"#ffffff",U.raft);}
          else{if(dir<0)Q([xa,y0-d,z0],[xa,y0-d,z1],[xb,y1-d,z1],[xb,y1-d,z0],"#6b3a26");else Q([xa,y0-d,z1],[xa,y0-d,z0],[xb,y1-d,z0],[xb,y1-d,z1],"#6b3a26");}}}
      // 처마 끝 막새 띠
      const [ae,ye]=prof(1),xe=xm+dir*ae;const ne=n((zB-zA)/2.6);for(let j=0;j<ne;j++){const z0=zA+(zB-zA)*j/ne,z1=zA+(zB-zA)*(j+1)/ne;
        if(dir<0)Q([xe,ye-0.3,z0],[xe,ye-0.3,z1],[xe,ye+0.02,z1],[xe,ye+0.02,z0],"#ffffff",U.eave);else Q([xe,ye-0.3,z1],[xe,ye-0.3,z0],[xe,ye+0.02,z0],[xe,ye+0.02,z1],"#ffffff",U.eave);}
      // 박공 끝(옆) 마감 띠: 지붕 두께를 덮는 판
      for(const zz of [zA,zB]){for(let i=0;i<NS;i++){const [a0,y0]=prof(i/NS),[a1,y1]=prof((i+1)/NS);const xa=xm+dir*a0,xb=xm+dir*a1;          const P1=[xa,y0+0.04,zz],P2=[xb,y1+0.04,zz],P3=[xb,y1-0.32,zz],P4=[xa,y0-0.32,zz];
          if((zz===zA)===(dir<0))Q(P4,P3,P2,P1,"#3f4246");else Q(P3,P4,P1,P2,"#3f4246");}}}
    // 용마루
    box(xm,RY+0.16,(zA+zB)/2,0.5,0.38,zB-zA+0.2,"#3a3d41");box(xm,RY+0.4,(zA+zB)/2,0.32,0.14,zB-zA+0.1,"#4a4d52");
    for(const z of [zA-0.05,zB+0.05])box(xm,RY+0.52,z,0.42,0.46,0.38,"#3a3d41");
    // 풍판(박공 아래 붉은 널): 벽 위 삼각형 + 아래 띠, 옆 끝에서 조금 안쪽
    for(const [zz,s] of [[zA+0.12,-1],[zB-0.12,1]]){const yb=CT-0.25;const [ae]=prof(1);const xl=xm-ae*0.86,xr=xm+ae*0.86;const yl=prof(0.86)[1]-0.3;
      // 보는 쪽: s=-1 은 -z 에서 봄(오른쪽 = -x)
      const pts=[[xr,yb],[xl,yb],[xl,yl],[xm,RY-0.3],[xr,yl]];// 다각형
      const uvOf=(x,y)=>[U.board[0]+(U.board[2]-U.board[0])*((x-xl)/(xr-xl)),U.board[1]+(U.board[3]-U.board[1])*clamp((y-yb)/(RY-yb),0,1)];
      const tr=(p,q,r)=>{const A_=[p[0],p[1],zz],B_=[q[0],q[1],zz],C_=[r[0],r[1],zz];if(s<0)tri(b,A_,B_,C_,"#ffffff",WU,[uvOf(...p),uvOf(...q),uvOf(...r)]);else tri(b,A_,C_,B_,"#ffffff",WU,[uvOf(...p),uvOf(...r),uvOf(...q)]);};
      tr(pts[0],pts[1],pts[2]);tr(pts[0],pts[2],pts[4]);tr(pts[4],pts[2],pts[3]);}}

  const rocks=[];
  /* 마애불 절벽 */
  {const C=P.cliff;const g=rockGeo(rocks,1,3,77,3.8,8.6,6.8);const M4=new T.Matrix4().makeTranslation(C.fx+4.0,Lv+5.0,C.cz);g.applyMatrix4(M4);
    const Pp=g.attributes.position;// 앞면을 평평하게 다듬는다(마애불 면)
    for(let i=0;i<Pp.count;i++){const x=Pp.getX(i),y=Pp.getY(i),z=Pp.getZ(i);if(x<C.fx+0.25&&y>Lv-0.5){const t=hash(y,z);Pp.setX(i,C.fx+t*0.18);}if(y<Lv-0.6)Pp.setY(i,Math.min(y,gH(x,z)-0.6));}
    g.computeVertexNormals();
    K.add(b,g,new T.Matrix4(),(lx,ly,lz)=>{const t=0.82+0.18*hash(lz*0.3,ly*0.5),s=hash(lz*0.9,1)>0.82?0.8:1,mo=ly>Lv+9?0.92:1;const st_=hash(Math.round(lz*1.3),7)>0.7?0.72:1;return [0.34*t*s*mo*st_,0.33*t*s*st_,0.31*t*s*st_*(ly>Lv+9?0.9:1)];});
    // 마애불 돋을새김 면(앞면 바로 앞)
    const w=3.5,hgt=7.0,y0=Lv+1.35,x=C.fx-0.06;Q([x,y0,C.cz-w/2],[x,y0,C.cz+w/2],[x,y0+hgt,C.cz+w/2],[x,y0+hgt,C.cz-w/2],"#ffffff",U.buddha);
    // 돌 갓(보개): 머리 위로 내민 납작한 지붕돌
    const yc=y0+hgt+0.15;box(x-0.35,yc,C.cz,0.9,0.22,1.9,"#4a4744");box(x-0.32,yc+0.2,C.cz-0.45,0.8,0.12,0.95,"#57534f",0);box(x-0.32,yc+0.2,C.cz+0.45,0.8,0.12,0.95,"#57534f",0);
    K.box(b,x-0.3,yc+0.3,C.cz-0.42,0.78,0.1,1.0,0,colOf("#3f3c39"),0.35);K.box(b,x-0.3,yc+0.3,C.cz+0.42,0.78,0.1,1.0,0,colOf("#3f3c39"),-0.35);
    // 촛불 단: 돌 상, 작은 촛불 집(흰 벽, 기와 모양 지붕, 앞이 열림), 향로, 복전함
    const S_=P.shrine,sx=(S_.x0+S_.x1)/2,sz=(S_.z0+S_.z1)/2;box(sx,Lv+0.35,sz,S_.x1-S_.x0,0.7,S_.z1-S_.z0,"#9d968a");box(sx,Lv+0.72,sz,S_.x1-S_.x0+0.1,0.06,S_.z1-S_.z0+0.1,"#b3ac9f");
    const hx=sx+0.25,hz=sz,hw=1.3,hd=0.7,hh=0.8,yb=Lv+0.75;
    box(hx+hd/2-0.03,yb+hh/2,hz,0.06,hh,hw,"#ecebe4");box(hx,yb+hh/2,hz-hw/2+0.03,hd,hh,0.06,"#ecebe4");box(hx,yb+hh/2,hz+hw/2-0.03,hd,hh,0.06,"#ecebe4");box(hx,yb+0.03,hz,hd,0.06,hw,"#d8d6cc");
    box(hx-hd/2+0.02,yb+hh-0.06,hz,0.05,0.12,hw,"#ecebe4");
    K.box(b,hx-0.18,yb+hh+0.13,hz,0.62,0.06,hw+0.3,0,colOf("#55585c"),0,0.5);K.box(b,hx+0.25,yb+hh+0.13,hz,0.62,0.06,hw+0.3,0,colOf("#55585c"),0,-0.5);box(hx+0.03,yb+hh+0.3,hz,0.12,0.08,hw+0.34,"#3f4246");
    API.candles=[];for(const dz of [-0.38,0,0.38]){const cx=hx-0.05,cz=hz+dz,ch=dz===0?0.32:0.24;box(cx,yb+0.06+ch/2,cz,0.07,ch,0.07,"#f6f3e8");API.candles.push([cx,yb+0.06+ch+0.06,cz]);}
    // 향로(놋쇠), 촛대
    box(sx-0.55,Lv+0.8,sz,0.26,0.16,0.26,"#8a6a35");box(sx-0.55,Lv+0.9,sz,0.3,0.04,0.3,"#9c7a40");for(const dz of [-0.06,0.06])box(sx-0.55,Lv+1.02,sz+dz,0.012,0.22,0.012,"#5a3a2a");
    const B_=P.box,bx=(B_.x0+B_.x1)/2,bz=(B_.z0+B_.z1)/2;box(bx,Lv+0.32,bz,0.5,0.64,0.62,"#6b3b22");box(bx,Lv+0.66,bz,0.56,0.06,0.68,"#4a2a1a");box(bx-0.26,Lv+0.45,bz,0.02,0.05,0.3,"#1a120c");box(bx-0.255,Lv+0.32,bz,0.01,0.14,0.18,"#c9a24a");
    // 절벽 아래 작은 돌들
    for(let i=0;i<6;i++){const zz=C.cz-5+i*2+hash(i,3)*0.8,xx=C.fx-0.4-hash(i,9)*0.6;const rg=rockGeo(rocks,0.35+hash(i,5)*0.3,0,100+i,1,0.6,1);rg.translate(xx,gH(xx,zz)+0.05,zz);K.add(b,rg,new T.Matrix4(),colOf("#8f8a80"));}}

  /* 석등(마당): 받침, 기둥, 화사석(불창), 지붕돌, 보주 */
  {const [x,z]=P.lantern,y=Lv;box(x,y+0.12,z,0.8,0.24,0.8,"#a8a194");box(x,y+0.36,z,0.5,0.24,0.5,"#b3ac9f");box(x,y+0.9,z,0.22,0.84,0.22,"#b3ac9f");box(x,y+1.38,z,0.6,0.14,0.6,"#aaa396");
    box(x,y+1.72,z,0.5,0.54,0.5,"#b8b1a4");for(const [dx,dz] of [[-0.252,0],[0.252,0],[0,-0.252],[0,0.252]])box(x+dx,y+1.72,z+dz,dx?0.012:0.18,0.3,dz?0.012:0.18,"#2a2522");
    K.box(b,x,y+2.08,z,0.95,0.16,0.95,0.785,colOf("#9c968a"));box(x,y+2.24,z,0.45,0.16,0.45,"#a59f93");box(x,y+2.4,z,0.14,0.16,0.14,"#a59f93");API.lanternLight=[x,y+1.72,z];}

  /* 돌계단: 마당 끝에서 능선길까지(지형 따라) */
  const ST=P.steps;const stepList=[];
  {const [ax,az]=ST.a,[bx,bz]=ST.b,l=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/l,uz=(bz-az)/l,ry=-Math.atan2(uz,ux);const yA=Lv,yB=gH(bx,bz);
    const N=clamp(Math.round(l/0.46),6,90),run=l/N;let prev=yA+0.02;// 디딤판은 지형을 따라(늘 내려가게), 아래는 땅까지 메운다
    for(let i=0;i<N;i++){const s0=i*run,s1=(i+1)*run,xm=ax+ux*(s0+s1)/2,zm=az+uz*(s0+s1)/2;const top=Math.min(prev-0.04,Math.max(gH(xm,zm),gH(ax+ux*s1,az+uz*s1))+0.14,Math.max(yB+0.12,prev-0.42));prev=top;const g0=Math.min(gH(ax+ux*s0,az+uz*s0),gH(ax+ux*s1,az+uz*s1),top)-0.45;
      const sh=(i%3===0)?"#a39c8f":(i%3===1?"#ada699":"#9b9488");box(xm,(top+g0)/2,zm,run+0.04,top-g0,ST.w,sh,ry);stepList.push({s0,s1,top});
      // 옆 볼 돌(사이사이)
      if(i%2===0)for(const sd of [-1,1]){const ox=-uz*sd*(ST.w/2+0.25),oz=ux*sd*(ST.w/2+0.25);const rg=rockGeo(rocks,0.3+hash(i,sd)*0.15,0,300+i*2+(sd>0?1:0),1.1,0.7,1);rg.translate(xm+ox,Math.max(top-0.1,gH(xm+ox,zm+oz)),zm+oz);K.add(b,rg,new T.Matrix4(),colOf("#8a857b"));}}
    API.stats.steps=N;API.stepList=stepList;
    // 표지석(능선길 옆)
    const [mx,mz]=P.marker,mg=gH(mx,mz);box(mx,mg+0.08,mz,0.9,0.3,0.6,"#8f897e");const mt=mg+0.23,mh=1.3;
    Q([mx-0.2,mt,mz-0.3],[mx-0.2,mt,mz+0.3],[mx-0.2,mt+mh,mz+0.3],[mx-0.2,mt+mh,mz-0.3],"#ffffff",U.marker);box(mx+0.02,mt+mh/2,mz,0.4,mh,0.6,"#9c968a");K.box(b,mx+0.02,mt+mh+0.05,mz,0.42,0.12,0.62,0,colOf("#8f897e"));}

  /* 바위(사진처럼 마당 둘레에 큰 화강암) */
  for(const [x,z,r] of P.rocks){const rg=rockGeo(rocks,r,1,Math.round(x*13+z*7),1.25,0.8,1.05);const gy=Math.min(gH(x-r,z),gH(x+r,z),gH(x,z-r),gH(x,z+r));rg.translate(x,gy+r*0.25,z);
    K.add(b,rg,new T.Matrix4(),(lx,ly,lz)=>{const t=0.8+0.2*hash(lx*2,lz*2),m=ly>gy+r*0.7&&hash(lx,lz)>0.6;return m?[0.3*t,0.36*t,0.24*t]:[0.48*t,0.46*t,0.42*t];});}

  for(const part of rocks)part?.g.dispose();
  rocks.length=0;
  const pineSpots=LOW?P.pines.filter((_,i)=>i%3!==2):P.pines;
  const grove=WoodlandTrees.instances("pine",pineSpots.map(([x,z],i)=>{
    const R=rnd(400+i);
    return {x,y:gH(x,z)-.3,z,height:7+R()*4,width:4+R()*2,yaw:R()*Math.PI*2};
  }));
  grove.name="jaunam-pines";grove.castShadow=!LOW;grove.receiveShadow=true;
  /* 본체 메시 */
  const atlasTex=A.finish();const mat=new T.MeshStandardMaterial({vertexColors:true,map:atlasTex,roughness:0.86,metalness:0.02,side:T.DoubleSide});mat.customProgramCacheKey=()=>"jaunam-ds";
  const mesh=new T.Mesh(K.geo(b),mat);mesh.name="jaunam";mesh.castShadow=!LOW;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.updateMatrix();mesh.add(grove);G.scene.add(mesh);API.mesh=mesh;

  /* 촛불, 불빛 번짐(가산 혼합, 둥근 번짐 텍스처) */
  const glowTex=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(0.35,"rgba(255,255,255,0.55)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace||t.colorSpace;return t;})();
  const fb={p:[],n:[],c:[],u:[],l:[]},hb={p:[],n:[],c:[],u:[],l:[]};
  const bill=(B_,x,y,z,w,h,col)=>{for(const a of [0,Math.PI/2]){const cx=Math.cos(a)*w/2,cz=Math.sin(a)*w/2;quad(B_,[x-cx,y-h/2,z-cz],[x+cx,y-h/2,z+cz],[x+cx,y+h/2,z+cz],[x-cx,y+h/2,z-cz],col,[0,0,1,1],[0.5,0.5]);}};
  for(const c of API.candles){bill(fb,c[0],c[1],c[2],0.09,0.18,"#ffd27a");bill(hb,c[0],c[1],c[2],0.9,0.9,"#ff9a3c");}
  {const [x,y,z]=API.lanternLight;bill(fb,x,y,z,0.22,0.22,"#ffcc70");bill(hb,x,y,z,2.4,2.0,"#ff9a3c");}
  // 밤: 문살 사이로 새는 불빛(문 바로 앞 얇은 면)
  {const H_=P.hall,xf=H_.x0-0.01;for(let i=0;i<3;i++){const za=zs[i]+0.2,zb=zs[i+1]-0.2;quad(hb,[xf,FY+0.45,za],[xf,FY+0.45,zb],[xf,FY+2.05,zb],[xf,FY+2.05,za],"#a8642a",[0.45,0.45,0.55,0.55],[0.5,0.5]);}}
  const mk=(B_,op)=>{const m=new T.MeshBasicMaterial({vertexColors:true,map:glowTex,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});const me=new T.Mesh(K.geo(B_),m);me.matrixAutoUpdate=false;me.updateMatrix();me.renderOrder=3;G.scene.add(me);return me;};
  const flames=mk(fb,0.9),halo=mk(hb,0);API.flames=flames;API.halo=halo;

  /* 거리 숨김(데스크톱 800m, 휴대폰 520m 밖) */
  const FAR=MOBILE?520:800;
  if(window.DistVis){for(const o of [mesh,flames])DistVis.add(o,{x:FC[0],z:FC[1],far:FAR,near:120});}
  // 밤 불빛과 촛불 흔들림(가까울 때만 계산)
  const night=()=>{const h=+((G.hourOf&&G.hourOf())||12);return h<5?1:h<6.6?(6.6-h)/1.6:h<17.6?0:h<19.2?(h-17.6)/1.6:1;};
  let ph=0;API._flick=setInterval(()=>{try{const c=G.camera.position,d=Math.hypot(c.x-FC[0],c.z-FC[1]);if(d>420){halo.visible=false;return;}const nf=night();ph+=0.9;
      const f=0.82+0.1*Math.sin(ph*1.7)+0.08*Math.sin(ph*4.3+1.1);flames.material.opacity=(0.55+0.45*nf)*f;halo.material.opacity=nf*0.85*f;halo.visible=nf>0.02;}catch(e){}},110);

  /* 숲 지붕(멀리서 보이는 가짜 수관)을 터 위에서 파낸다 */
  try{if(window.Forest&&Forest.carve){const Lc=[[FC[0],FC[1],26],[FC[0]+14,FC[1]+8,10]];for(const s of stepList.filter((_,i)=>i%4===0)){const t=(s.s0+s.s1)/2,[ax,az]=ST.a,[bx,bz]=ST.b,l=Math.hypot(bx-ax,bz-az);Lc.push([ax+(bx-ax)*t/l,az+(bz-az)*t/l,5]);}Forest.carve(Lc);}}catch(e){}

  /* 충돌, 배치 질의 */
  const PSEUDO={p:P.site,c:[P.O[0],P.O[1]],name:"자운암",label:L("자운암","Jaunam"),dong:"",h:0,H:0,top:Lv+12,ground:Lv,_jaun:1,bb:[FC[0]-13,FC[1]-18,FC[0]+15,FC[1]+18]};API.pseudo=PSEUDO;
  if(!G.buildingAt._jaun){const ob=G.buildingAt;const f=function(x,z,pad){const r=ob.apply(this,arguments);if(r)return r;if(Math.abs(x-FC[0])>50||Math.abs(z-FC[1])>50)return null;
      if(pad>0){if(pad<=3&&siteAt(P,x,z,pad))return PSEUDO;return null;}return solidAt(P,x,z)?PSEUDO:null;};
    for(const k in ob)if(!(k in f))f[k]=ob[k];f._jaun=1;G.buildingAt=f;}
  /* 걷는 높이: 돌계단 디딤판 */
  const stepY=(x,z)=>{const [t,s,l]=stepT(P,x,z);if(t<0||t>l||Math.abs(s)>ST.w/2+0.05)return null;for(const st of stepList)if(t>=st.s0&&t<st.s1)return st.top;return null;};API.stepY=stepY;
  const liftHook=()=>{if(!window.Roads||!Roads.lift||Roads.lift._jaun)return !!(window.Roads&&Roads.lift&&Roads.lift._jaun);const orig=Roads.lift;const fl=function(x,z){if(Math.abs(x-FC[0])<45&&Math.abs(z-FC[1])<45){const y=stepY(x,z);if(y!=null)return y-G.hAt(x,z);}return orig.apply(this,arguments);};
    for(const k in orig)if(!(k in fl))fl[k]=orig[k];fl._jaun=1;Roads.lift=fl;return true;};
  if(!liftHook()){let n=0;const iv=setInterval(()=>{if(liftHook()||++n>60)clearInterval(iv);},1000);}
  /* 남이 뿌린 나무, 덤불(인스턴스)이 터 안에 있으면 숨긴다(늦게 생기는 것도 몇 번 더) */
  const ZERO=new T.Matrix4().makeScale(0,0,0),m4=new T.Matrix4(),bx3=new T.Box3();const MINE=new Set([mesh,flames,halo]);
  const checked=new WeakMap(),center=new T.Vector3(),point=new T.Vector3();
  const sweep=()=>{try{
    G.scene.updateMatrixWorld(true);let k=0;
    G.scene.traverse(o=>{
      if(!o.isInstancedMesh||MINE.has(o)||!o.visible)return;
      const attr=o.instanceMatrix,g=o.geometry;
      if(attr.usage===T.DynamicDrawUsage||!g)return;
      if(!g.boundingBox)g.computeBoundingBox();
      const box=g.boundingBox;
      if(!box||box.isEmpty())return;
      // Reading a static instance array can wake its compressed backup. A
      // new attribute, upload, count, parent transform or box invalidates it.
      const cache=o.count>=128&&attr.usage===T.StaticDrawUsage;
      const last=cache&&checked.get(attr);
      if(last&&last.version===attr.version&&last.count===o.count&&
         last.world.equals(o.matrixWorld)&&last.box.equals(box))return;
      let ch=false;
      box.getCenter(center);
      const {x:cx,y:cy,z:cz}=center;
      const a=o.count&&o.getMatrixAt===T.InstancedMesh.prototype.getMatrixAt&&attr.itemSize===16?
        (window.MemDiet?.batchView?.(attr)??attr.array):null;
      for(let i=0;i<o.count;i++){
        if(!a)o.getMatrixAt(i,m4);
        const e=a||m4.elements,j=a?i*16:0;
        if(Math.abs(e[j])+Math.abs(e[j+5])+Math.abs(e[j+10])<1e-6)continue;
        // Test only the midpoint before copying a complete matrix. Use the
        // same homogeneous divide as Vector3.applyMatrix4 for custom data.
        const w=1/(e[j+3]*cx+e[j+7]*cy+e[j+11]*cz+e[j+15]);
        point.set((e[j]*cx+e[j+4]*cy+e[j+8]*cz+e[j+12])*w,
          (e[j+1]*cx+e[j+5]*cy+e[j+9]*cz+e[j+13])*w,
          (e[j+2]*cx+e[j+6]*cy+e[j+10]*cz+e[j+14])*w).applyMatrix4(o.matrixWorld);
        if(Math.abs(point.x-FC[0])>49||Math.abs(point.z-FC[1])>49)continue;
        if(a)m4.fromArray(a,j);
        m4.premultiply(o.matrixWorld);bx3.copy(box).applyMatrix4(m4);
        if(bx3.max.x-bx3.min.x>16||bx3.max.z-bx3.min.z>16)continue;
        const x=(bx3.min.x+bx3.max.x)/2,z=(bx3.min.z+bx3.max.z)/2;
        if(!siteAt(P,x,z,0.6))continue;
        o.setMatrixAt(i,ZERO);ch=true;k++;
      }
      if(ch)attr.needsUpdate=true;
      if(cache){
        const entry=last||{world:new T.Matrix4(),box:new T.Box3()};
        entry.world.copy(o.matrixWorld);entry.box.copy(box);
        entry.version=attr.version;entry.count=o.count;
        if(!last)checked.set(attr,entry);
      }
    });
    API.stats.zeroed=(API.stats.zeroed||0)+k;
  }catch(e){}};
  sweep();for(const ms of [3000,9000,20000,45000])setTimeout(sweep,ms);
  wireE(G,P);
  API.stats=Object.assign(API.stats,{verts:b.p.length/3,drawCalls:3,ms:Math.round(performance.now()-tb),level:+Lv.toFixed(2),atlas:1024*S});
  API.ready=true;console.log("[JAUNAM]",JSON.stringify(API.stats));}

/* ───────── 6) E: 자운암 카드 (막힌 곳, 법당 앞, 마애불 앞) ───────── */
function nearSolid(G,P,r){const p=G.P;if(!p||p.inside||p.riding)return false;if(Math.abs(p.x-P.FC[0])>30||Math.abs(p.z-P.FC[1])>30)return false;
  const yaw=p.yaw||0;for(const d of [0.6,1.6,r||2.6])if(solidAt(P,p.x+Math.sin(yaw)*d,p.z+Math.cos(yaw)*d))return true;for(let a=0;a<8;a++)if(solidAt(P,p.x+Math.cos(a*0.785)*1.2,p.z+Math.sin(a*0.785)*1.2))return true;return false;}
API.card=()=>{const G=window.__g;if(!G||!G.cardOpen)return;const nf=(()=>{const h=+(G.hourOf&&G.hourOf())||12;return h<5||h>=19;})();
  G.cardOpen("⛰️ "+L("자운암","Jaunam Hermitage"),L("관악산 자락의 작은 암자","A small hermitage on the slopes of Gwanaksan"),
    `<p>${nf?L("어둠 속에서 마애불 앞 촛불 셋이 흔들린다. 법당 문살 사이로 불빛이 새어 나온다.","In the dark, three candles flicker before the rock-carved Buddha. Light seeps through the lattice doors of the hall."):
      L("화강암 절벽에 새긴 부처님이 마당을 내려다본다. 기와지붕 위로 소나무 그림자가 흔들리고, 촛불 단 앞에는 누가 두고 간 귤 두 개가 있다.","A Buddha carved into the granite cliff looks down over the courtyard. Pine shadows sway on the tiled roof, and someone has left two tangerines at the candle stand.")}</p>`+
    `<p class="note">${L("지금도 기도하러 오는 곳이에요. 조용히 둘러봐 주세요.","People still come here to pray. Please look around quietly.")}</p>`);
  G.act(L("🙏 합장하고 조용히 둘러보기 (10분)","🙏 Bow and look around quietly (10 min)"),()=>{G.skipMinutes(10);try{window.Vitals&&Vitals.restoreMP&&Vitals.restoreMP(10,L("자운암","Jaunam"));}catch(e){}
    const d=G.dayIdx?G.dayIdx():0;if(API._visit!==d){API._visit=d;try{window.RPG._.xp(3,L("자운암 둘러보기","Visiting Jaunam"));}catch(e){}}
    G.closeCard();G.toast(L("🙏 바람 소리와 풍경 소리만 들렸다. 마음이 조금 가라앉는다.","🙏 Only the wind and a wind chime. Your mind settles a little."));},true);
  if(API.extraActs)for(const f of API.extraActs){try{f(G);}catch(e){}}
  G.act(L("닫기","Close"),()=>G.closeCard());};
function wireE(G,P){const WX=window.RPGX;if(!WX){setTimeout(()=>wireE(G,P),500);return;}if(WX.interact&&WX.interact._jaun)return;
  const bi=WX.interact,bh=WX.hint;
  const fi=function(...a){const r=bi?bi.apply(this,a):undefined;if(r)return r;if(nearSolid(G,P)){API.card();return true;}return r;};fi._jaun=1;WX.interact=fi;
  WX.hint=function(...a){const r=bh?bh.apply(this,a):undefined;if(r)return r;if(nearSolid(G,P))return "<kbd>E</kbd> "+L("자운암 둘러보기","Look around Jaunam");return r;};}
API.spawn=()=>{const G=window.__g;const P=API.P||(G&&G.D?plan(G.D):null);return P?P.spawn.slice():null;};
})();
