/* 컴퓨터연구소 138동 (b138.js), 2026-11-29
   campus.json 의 138동(OSM 외곽선 8점, 4층 상자)을 실제 모습에 가까운 절차 모델로 다시 짓는다.
   - 근거: 사용자 사진 2장(도로에서 올려다본 실제 사진, 조감도 렌더). 참고만, 텍스처로 쓰지 않는다.
   - 배치 해석(추정): 외곽선은 남서로 뻗은 날개(정면 P3-P4, 26.7m, 동남쪽 길을 봄)와 북쪽 별동(동쪽 면 P1-P2, 21.4m)이
     꺾여 이어진 모양. 꺾인 변 P2-P3(12.6m)에 세 면의 파란 유리 코너. 길(동쪽 서비스 도로)에서 보면 왼쪽이 본관 정면,
     가운데 유리탑, 오른쪽이 뒤로 꺾여 들어가는 별동. 입구 캐노피는 별동 동쪽 면의 유리탑 바로 옆.
   - 지상 5층(층고 3.9m) + 옥상 흰 철골 퍼골라. 도로 쪽 유리 코너는 꺾인 세 면으로, 주동보다 약 반 층 높다. 북측 끝은 반원형 난간 세 단과 차양으로 마감한다.
   - 1층은 0.7m 들인 기단(석재 기둥 사이 짙은 유리), 땅이 낮은 쪽은 화강석 기단이 드러난다.
   - 외벽은 석재에서 창을 절개하고 리빌·창틀·창턱과 계단 코어를 만든다. 석재와 유리 표면에 절차 아틀라스 1장을 사용한다.
     MeshStandard + 거칠기/금속 맵. 유리탑은 파란 반사유리 MeshStandard(Render.envMap 반사). 마감(캐노피, 퍼골라, 소나무, 안내판, '138')은 Lambert 아틀라스.
   - 그리기 호출 3(b.mesh 재질 그룹 셋). 시야 거리 안에서 숨기는 부품 없음.
   - 충돌, 길찾기 외곽(b.p), 건물 카드, 내부 진입(b.door), 이름표는 그대로. 본관 날개 5층, 높은 부분 6층. b.top 은 유리탑 꼭대기.
   - 밤: 창을 모두 켜 그려 두고 NightLights.patch 가 칸마다 켜고 끈다. 세기는 G.MATS.brick[1].emissiveIntensity.
   - ?b138=0 이면 아무것도 안 한다(buildings.js 가 일반 상자로 짓는다).
   API: window.B138 = { ready, off, stats, mesh } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.B138={ready:false,off:QS.get("b138")==="0",stats:{}};
if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=138;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 외곽선(campus.json 138) ───────── */
const P=[[322.1,662.1],[339.8,663.9],[338.4,685.3],[332.7,696.5],[312.5,714.0],[301.9,701.4],[316.9,689.8],[321.0,679.9]];
const E_NB=0,E_EAST=1,E_TOWER=2,E_FRONT=3,E_SIDE=4;
const NF=5,FH=3.9,REC=0.7;

/* ───────── 지오메트리 도우미 ───────── */
function Acc(){return BuildingGeometry.acc(true);}
const {tri,quad}=BuildingGeometry;
const toGeo=FacadeOpening.geometry;

function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function segDist(px,pz,a,c){const dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
function polyDist(x,z,Q){let d=1e9;for(let i=0;i<Q.length;i++)d=Math.min(d,segDist(x,z,Q[i],Q[(i+1)%Q.length]));return d;}
function normRaw(a,c){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return [(c[1]-a[1])/L,-(c[0]-a[0])/L];}
function outN(a,c,Q){const n=normRaw(a,c);const m=[(a[0]+c[0])/2+n[0]*0.2,(a[1]+c[1])/2+n[1]*0.2];return pip(m[0],m[1],Q)?[-n[0],-n[1]]:n;}
// 바깥으로 d 만큼 민 다각형(변마다 바깥 법선, 꼭짓점은 두 변 직선의 교점)
function offsetPoly(Q,d){const n=Q.length,L=[];
  for(let i=0;i<n;i++){const a=Q[i],c=Q[(i+1)%n];const no=outN(a,c,Q);L.push({p:[a[0]+no[0]*d,a[1]+no[1]*d],v:[c[0]-a[0],c[1]-a[1]]});}
  const out=[];for(let i=0;i<n;i++){const l1=L[(i-1+n)%n],l2=L[i];const den=l1.v[0]*l2.v[1]-l1.v[1]*l2.v[0];
    if(Math.abs(den)<1e-6){out.push(l2.p.slice());continue;}const t=((l2.p[0]-l1.p[0])*l2.v[1]-(l2.p[1]-l1.p[1])*l2.v[0])/den;out.push([l1.p[0]+l1.v[0]*t,l1.p[1]+l1.v[1]*t]);}
  return out;}
const lerp2=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];
const add2=(a,v,s)=>[a[0]+v[0]*s,a[1]+v[1]*s];

/* ───────── 텍스처(모두 절차 캔버스) ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb,rep){const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;}t.anisotropy=4;return t;}
/* 외벽 아틀라스 4열 × 2행, 한 칸 = 한 층(3.9m) × 칸 폭(칸마다 다름) */
const TILE={RIB:0,VERT:1,PUNCH:2,G1:3,STONE:4,PLINTH:5,ENTR:6,SIDE:7};
const TW_M={0:6.68,1:3.4,2:3.6,3:3.3,4:3.6,5:3.6,6:3.3,7:3.6};// 칸이 나타내는 폭(m), 그림 비율용
function tileUV(t,fu,fv){const col=t&3,row=t>>2;return [(col+0.004+fu*0.992)/4,1-(row+1)/2+(0.004+fv*0.992)/2];}
function facadeAtlas(SW,SH){
  const [c,g]=cv(SW,SH),[ce,ge]=cv(SW/2,SH/2),[cr,gr]=cv(SW/4,SH/4);
  ge.fillStyle="#000";ge.fillRect(0,0,SW/2,SH/2);gr.fillStyle="rgb(0,235,0)";gr.fillRect(0,0,SW/4,SH/4);
  const TW=SW/4,TH=SH/2,my=TH/FH;
  const em=(x,y,w,h,col)=>{ge.fillStyle=col;ge.fillRect(x/2,y/2,w/2,h/2);};
  const rm=(x,y,w,h,rough,metal)=>{gr.fillStyle=`rgb(0,${rough},${metal})`;gr.fillRect(x/4,y/4,w/4,h/4);};
  const each=(t,fn)=>{const x0=(t&3)*TW,y0=(t>>2)*TH,mx=TW/TW_M[t];g.save();g.beginPath();g.rect(x0,y0,TW,TH);g.clip();fn(x0,y0,mx,(m)=>y0+TH-m*my);g.restore();};
  // 석재 패널: 1.2 × 0.65m, 줄눈, 패널마다 미세한 색 차이, 아래로 흐른 얼룩
  const stone=(x0,y0,mx,Y,base,dark)=>{const pw=1.2*mx,ph=0.65*my;g.fillStyle=dark||"#a8a6a1";g.fillRect(x0,y0,TW,TH);
    for(let y=y0+TH;y>y0-ph;y-=ph)for(let x=x0;x<x0+TW;x+=pw){const k=0.986+rnd()*0.032;const b=base;g.fillStyle=`rgb(${b[0]*k|0},${b[1]*k|0},${b[2]*k|0})`;g.fillRect(x+1.2,y-ph+1.2,pw-2.4,ph-2.4);}
    for(let i=0;i<TW*TH/90;i++){const v=rnd()<0.5?70:250;g.fillStyle=`rgba(${v},${v},${v},${0.03+rnd()*0.05})`;g.fillRect(x0+rnd()*TW,y0+rnd()*TH,1+rnd()*2,1+rnd()*2);}};
  const STN=[202,183,177];
  // 청록 유리(창살 n칸), 짙은 프레임, 들인 그늘. lit = 발광맵에 켜 그림
  const glassWin=(x,y,w,h,n,tint)=>{const f=0.1*my;g.fillStyle="#2c3134";g.fillRect(x-f*0.2,y-f*0.2,w+f*0.4,h+f*0.4);
    const gx=x+f,gy=y+f,gw=w-2*f,gh=h-2*f;const gd=g.createLinearGradient(0,gy,0,gy+gh);
    const T0=tint||["#b1cbca","#688e92","#405f67"];gd.addColorStop(0,T0[0]);gd.addColorStop(0.5,T0[1]);gd.addColorStop(1,T0[2]);g.fillStyle=gd;g.fillRect(gx,gy,gw,gh);
    for(let k=0;k<n;k++){const px=gx+gw*k/n;g.fillStyle=`rgba(230,248,250,${0.06+rnd()*0.12})`;g.beginPath();g.moveTo(px+gw/n*0.15,gy);g.lineTo(px+gw/n*0.45,gy);g.lineTo(px+gw/n*0.25,gy+gh);g.lineTo(px,gy+gh);g.closePath();g.fill();}
    g.fillStyle="#2c3134";for(let k=1;k<n;k++)g.fillRect(gx+gw*k/n-f*0.35,gy,f*0.7,gh);
    g.fillStyle="rgba(0,0,0,0.35)";g.fillRect(gx,gy,gw,f*0.9);
    rm(gx,gy,gw,gh,35,120);
    for(let k=0;k<n;k++)em(gx+gw*k/n+f*0.4,gy+f*0.6,gw/n-f*0.8,gh-f*1.2,rnd()<0.5?"#ffe2b4":"#fff1d8");
    g.fillStyle="#e7e5df";g.fillRect(x-f*0.4,y+h+f*0.2,w+f*0.8,f*0.6);g.fillStyle="rgba(60,60,60,0.12)";g.fillRect(x+f,y+h+f*0.8,w-2*f,f*2.4);};
  // 0 RIB: 6.68m 칸 = 양옆 석재 0.84m + 5.0m 가로 띠창(4칸)
  each(TILE.RIB,(x0,y0,mx,Y)=>{sd=1380;stone(x0,y0,mx,Y,STN);glassWin(x0+0.84*mx,Y(2.75),5.0*mx,1.8*my,4);});
  // 1 VERT: 별동 세로 창 띠(폭 1.25m, 위아래 짙은 스팬드럴로 이어짐)
  each(TILE.VERT,(x0,y0,mx,Y)=>{sd=1381;stone(x0,y0,mx,Y,STN);const x=x0+(3.4-1.25)/2*mx,w=1.25*mx;
    g.fillStyle="#3b4247";g.fillRect(x,y0,w,TH);g.fillStyle="#4c565c";g.fillRect(x+0.08*mx,Y(3.9),w-0.16*mx,0.55*my);g.fillRect(x+0.08*mx,Y(0.5),w-0.16*mx,0.5*my);
    glassWin(x,Y(3.35),w,2.75*my,1,["#94cdd6","#4795a3","#2a6874"]);rm(x,y0,w,TH,60,90);});
  // 2 PUNCH: 뒷면 창 1.8 × 1.6m
  each(TILE.PUNCH,(x0,y0,mx,Y)=>{sd=1382;stone(x0,y0,mx,Y,STN);glassWin(x0+0.9*mx,Y(2.6),1.8*mx,1.6*my,2);});
  // 3 G1: 1층 들인 짙은 유리(석재 낮은 띠, 2.8m 가로대, 위 짙은 보)
  const g1=(t,door)=>each(t,(x0,y0,mx,Y)=>{sd=1383+t;const gd=g.createLinearGradient(0,Y(3.9),0,Y(0));gd.addColorStop(0,"#5f7d86");gd.addColorStop(0.6,"#2f454d");gd.addColorStop(1,"#1e2c31");g.fillStyle=gd;g.fillRect(x0,y0,TW,TH);
    for(let k=0;k<5;k++){g.fillStyle=`rgba(${200+rnd()*50|0},${210+rnd()*40|0},${200+rnd()*40|0},${0.06+rnd()*0.1})`;g.fillRect(x0+rnd()*TW,Y(0.6+rnd()*2),6+rnd()*18,4+rnd()*12);}
    rm(x0,y0,TW,TH,30,110);
    const nm=4;for(let k=0;k<nm;k++)em(x0+k*TW/nm+4,Y(2.75),TW/nm-8,2.3*my,"#ffeccc");
    g.fillStyle="#32373a";for(let k=0;k<=nm;k++)g.fillRect(x0+k*TW/nm-3,y0,6,TH);g.fillRect(x0,Y(2.85),TW,6);
    g.fillStyle="#3a3d3f";g.fillRect(x0,y0,TW,(3.9-3.05)*my);rm(x0,y0,TW,(3.9-3.05)*my,200,20);
    g.fillStyle="#8d8b86";g.fillRect(x0,Y(0.35),TW,0.35*my);rm(x0,Y(0.35),TW,0.35*my,230,0);
    if(door){const dw=1.9*mx,dx=x0+TW/2-dw/2;g.fillStyle="#1b2428";g.fillRect(dx,Y(2.5),dw,2.5*my);g.fillStyle="#9aa3a6";g.fillRect(dx,Y(2.5),dw,5);g.fillRect(dx+dw/2-3,Y(2.5),6,2.5*my);g.fillRect(dx,Y(2.5),5,2.5*my);g.fillRect(dx+dw-5,Y(2.5),5,2.5*my);
      g.fillStyle="#c9ced0";g.fillRect(dx+dw/2-14,Y(1.25),9,0.3*my);g.fillRect(dx+dw/2+5,Y(1.25),9,0.3*my);em(dx+6,Y(2.4),dw-12,2.3*my,"#fff4de");}});
  g1(TILE.G1,false);g1(TILE.ENTR,true);
  // 4 STONE: 창 없는 석재 면
  each(TILE.STONE,(x0,y0,mx,Y)=>{sd=1384;stone(x0,y0,mx,Y,STN);});
  // 5 PLINTH: 화강석 기단(짙은 회색 큰 돌)
  each(TILE.PLINTH,(x0,y0,mx,Y)=>{sd=1385;const pw=1.8*mx,ph=0.6*my;g.fillStyle="#5d5c59";g.fillRect(x0,y0,TW,TH);
    for(let y=y0+TH,r=0;y>y0-ph;y-=ph,r++)for(let x=x0-(r%2)*pw/2;x<x0+TW;x+=pw){const k=0.9+rnd()*0.18;g.fillStyle=`rgb(${128*k|0},${126*k|0},${121*k|0})`;g.fillRect(x+1.5,y-ph+1.5,pw-3,ph-3);}
    for(let i=0;i<TW*TH/40;i++){const v=rnd()<0.5?40:220;g.fillStyle=`rgba(${v},${v},${v},${0.05+rnd()*0.08})`;g.fillRect(x0+rnd()*TW,y0+rnd()*TH,1+rnd()*2,1+rnd()*2);}});
  // 7 SIDE: 옆면(남서) 좁은 창 하나(조감도 왼쪽 면)
  each(TILE.SIDE,(x0,y0,mx,Y)=>{sd=1387;stone(x0,y0,mx,Y,STN);glassWin(x0+1.15*mx,Y(2.75),1.3*mx,1.8*my,1);});
  return {map:tx(c,true),emi:tx(ce,true),rmt:tx(cr,false)};}
/* 유리탑: 반복 1장 = 1.5m 패널 4칸 × 2개 층. 파란 반사유리, 짙은 줄눈, 층마다 슬래브 띠 */
const TG_W=6.0;
function towerTex(S){const [c,g]=cv(S,S),[ce,ge]=cv(S/2,S/2);sd=1390;ge.fillStyle="#000";ge.fillRect(0,0,S/2,S/2);
  const pw=S/4,fh=S/2;
  for(let f=0;f<2;f++)for(let k=0;k<4;k++)for(let r=0;r<3;r++){const x=k*pw,y=f*fh+r*fh/3;const kk=0.88+rnd()*0.22;
    const gd=g.createLinearGradient(x,y,x+pw,y+fh/3);gd.addColorStop(0,`rgb(${112*kk|0},${161*kk|0},${185*kk|0})`);gd.addColorStop(0.55,`rgb(${79*kk|0},${137*kk|0},${165*kk|0})`);gd.addColorStop(1,`rgb(${64*kk|0},${117*kk|0},${146*kk|0})`);g.fillStyle=gd;g.fillRect(x,y,pw,fh/3);
    if(rnd()<0.5){g.fillStyle=`rgba(220,235,255,${0.08+rnd()*0.14})`;g.fillRect(x+pw*rnd()*0.6,y,pw*0.25,fh/3);}
    ge.fillStyle=rnd()<0.5?"#e8f0ff":"#fff2dc";ge.fillRect((x+6)/2,(y+6)/2,(pw-12)/2,(fh/3-12)/2);}
  g.fillStyle="#1d2631";for(let k=0;k<=4;k++)g.fillRect(k*pw-4,0,8,S);for(let f=0;f<2;f++){for(let r=1;r<3;r++)g.fillRect(0,f*fh+r*fh/3-3,S,6);g.fillStyle="#1a222b";g.fillRect(0,f*fh,S,16);g.fillStyle="#1d2631";}
  ge.fillStyle="#000";for(let f=0;f<2;f++)ge.fillRect(0,(f*fh)/2,S/2,12);
  return {map:tx(c,true,true),emi:tx(ce,true,true)};}
/* 마감 아틀라스 4 × 2: 0 석재, 1 짙은 회색, 2 흰 철골, 3 옥상, 4 솔잎, 5 소나무 껍질, 6 '138', 7 안내판 */
const TR={STONE:0,DARK:1,WHITE:2,ROOF:3,PINE:4,SIGN:6,BOARD:7};
function trimUV(r,fu,fv){const col=r&3,row=r>>2;return [(col+0.02+fu*0.96)/4,1-(row+1)/2+(0.02+fv*0.96)/2];}
function trimAtlas(S){const [c,g]=cv(S,S/2);const H=S/4;sd=1395;
  const fill=(r,col)=>{g.fillStyle=col;g.fillRect((r&3)*H,(r>>2)*H,H,H);};
  fill(0,"#cdcbc6");fill(1,"#4a4e52");fill(2,"#f1f1ee");fill(3,"#8e8f8b");fill(4,"#2f4a2a");fill(5,"#7a4d36");fill(6,"#cdcbc6");fill(7,"#1f4e8c");
  for(let i=0;i<S*S/30;i++){const x=rnd()*S,y=rnd()*S/2;const v=rnd()<0.5?60:255;g.fillStyle=`rgba(${v},${v},${v},${0.03+rnd()*0.06})`;g.fillRect(x,y,1+rnd()*2,1+rnd()*2);}
  // Clip the foliage to its tile: leaf crowns otherwise cross the granite UVs
  // and stretch up the full height of the courtyard stair jambs.
  g.save();g.beginPath();g.rect(0,H,H,H);g.clip();
  for(let i=0;i<500;i++){g.fillStyle=`rgba(${40+rnd()*40|0},${70+rnd()*50|0},${30+rnd()*30|0},0.7)`;g.beginPath();g.arc(rnd()*H,H+rnd()*H,1+rnd()*5,0,7);g.fill();}
  g.restore();
  // '138' 짙은 금속 글자
  g.fillStyle="#555a5e";g.textAlign="center";g.textBaseline="middle";g.font=`700 ${H*0.48|0}px Arial,sans-serif`;SignLettering.line(g,"138",H*2.5,H*1.5,H*.83,(1.7/.75)/(.97/.50));
  // 안내판: 파란 판, 흰 글줄, 위 흰 띠
  g.fillStyle="#eef2f6";g.fillRect(H*3+6,H+8,H-12,H*0.18);g.fillStyle="#1f4e8c";g.font=`700 ${H*0.12|0}px 'Noto Sans KR',Arial,sans-serif`;SignLettering.line(g,"컴퓨터연구소",H*3.5,H+8+H*.09,H*.92,1.24/.91);
  g.fillStyle="rgba(240,245,250,0.85)";for(let k=0;k<6;k++)g.fillRect(H*3+14,H*1.34+k*H*0.1,(H-28)*(0.5+rnd()*0.45),H*0.04);
  return tx(c,true);}

/* ───────── 짓기 ───────── */
let G=null,gh=null;
function box(A,q,y0,w,h,d,ry,r,k){const cs=Math.cos(ry),sn=Math.sin(ry);const Pp=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]],[[0,-1,0],[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]]]];
  const UVQ=[[0,0],[1,0],[1,1],[0,1]];
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];
    const L=vs.map((v,i)=>{const p=Pp(v[0],v[1],v[2]);const t=trimUV(r,UVQ[i][0],UVQ[i][1]);return [p[0],p[1],p[2],nw[0],nw[1],nw[2],t[0],t[1],(k||1)*(n[1]>0?1:n[1]<0?0.6:0.9)];});quad(A,L[0],L[1],L[2],L[3]);}}
// 팔각 기둥(소나무 줄기, 잎 덩어리)
function prism(A,c,y0,h,r0,r1,r,k,seg){seg=seg||8;for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2,b=(i+1)/seg*Math.PI*2,am=(a+b)/2;const n=[Math.cos(am),0,Math.sin(am)];
    const V=(ang,rr,y,fu,fv)=>{const t=trimUV(r,fu,fv);return [c[0]+Math.cos(ang)*rr,y,c[1]+Math.sin(ang)*rr,n[0],0.25,n[2],t[0],t[1],k];};
    quad(A,V(a,r0,y0,0,0),V(b,r0,y0,1,0),V(b,r1,y0+h,1,1),V(a,r1,y0+h,0,1));
    const tt=trimUV(r,0.5,0.5);tri(A,[c[0],y0+h,c[1],0,1,0,tt[0],tt[1],k*1.05],[c[0]+Math.cos(a)*r1,y0+h,c[1]+Math.sin(a)*r1,0,1,0,tt[0],tt[1],k*1.05],[c[0]+Math.cos(b)*r1,y0+h,c[1]+Math.sin(b)*r1,0,1,0,tt[0],tt[1],k*1.05]);
    tri(A,[c[0],y0,c[1],0,-1,0,tt[0],tt[1],k*0.6],[c[0]+Math.cos(b)*r0,y0,c[1]+Math.sin(b)*r0,0,-1,0,tt[0],tt[1],k*0.6],[c[0]+Math.cos(a)*r0,y0,c[1]+Math.sin(a)*r0,0,-1,0,tt[0],tt[1],k*0.6]);}}
/* 벽 띠: 다각형 Q 의 변마다 칸으로 쪼개 y0~y1 을 그린다. 칸 아래는 지면 - 0.6m 까지만
   o: {y0,y1,bay(i)->m, tile(i,k,nb)->아틀라스 칸 또는 -1, base: 텍스처 세로 기준 y, k: 음영} */
// Bay sizes follow the four lights in each street ribbon, the narrow tower-side
// strips and the smaller paired casements on the two courtyard wings.
function windowBay(A,pa,pc,n,tile,base,shade,height,detail={}) {
  const width=Math.hypot(pc[0]-pa[0],pc[1]-pa[1]);
  const ux=(pc[0]-pa[0])/width,uz=(pc[1]-pa[1])/width;
  const street=tile===TILE.RIB,strip=tile===TILE.VERT,lobby=tile===TILE.G1||tile===TILE.ENTR;
  const door=tile===TILE.ENTR,side=tile===TILE.SIDE;
  const ratio=detail.ratio??(street?.76:strip?.38:lobby?.96:side?.36:.72);
  const opening={left:width*(1-ratio)/2,right:width*(1+ratio)/2,
    bottom:door?.04:lobby?.32:strip?.54:.88,top:lobby?3.48:strip?3.34:2.82,
    depth:lobby?.36:strip?.23:.26,frame:lobby?.064:.059,
    verticals:street?(width<5?[.50]:[.25,.5,.75]):lobby?[.33,.67]:side||strip?[]:[.64],
    horizontals:lobby?[.76]:strip?[.27,.71]:[],sillProjection:lobby?0:.095,...detail};
  const emit=(kind,points,local)=>{
    const glass=kind==="glass",frame=kind==="frame";
    const nx=local[0]*ux+local[2]*n[0],nz=local[0]*uz+local[2]*n[1];
    const vertices=points.map(([x,y,z])=>{
      const u=x/width,v=y/height;
      const uv=glass?tileUV(lobby||detail.shadowGlass?TILE.G1:TILE.RIB,.401+.055*u,.32+.32*v):
        tileUV(TILE.STONE,u,v);
      const k=kind==="louvre"?.085:frame?.16:kind==="reveal"?.74:glass?(detail.glassShade??.86):1;
      return [pa[0]+ux*x+n[0]*z,base+y,pa[1]+uz*x+n[1]*z,nx,local[1],nz,...uv,shade*k];
    });
    quad(A,...vertices);
  };
  FacadeOpening.surround(emit,width,height,opening);
  if(detail.openAir){
    FacadeOpening.write((kind,points,normal)=>{
      if(kind==="reveal")emit(kind,points,normal);
    },opening,"inset");
    return;
  }
  FacadeOpening.write(emit,opening);
  // The street photograph shows a dark ventilator at the end of each ribbon.
  if(detail.vent){
    const {left,right,frame,bottom,top,depth}=opening,glassWidth=right-left;
    const x0=left+frame,x1=left+glassWidth*.14-frame*.5,z=-depth+.016;
    emit("louvre",[[x0,bottom+frame,z],[x1,bottom+frame,z],[x1,top-frame,z],[x0,top-frame,z]],[0,0,1]);
    for(let y=bottom+.19;y<top-.08;y+=.19){
      emit("frame",[[x0,y,z+.012],[x1,y,z+.012],[x1,y+.021,z+.012],[x0,y+.021,z+.012]],[0,0,1]);
    }
  }
}


function band(A,Q,o){let n=0;
  for(let i=0;i<Q.length;i++){const a=Q[i],c=Q[(i+1)%Q.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.3)continue;const nn=outN(a,c,Q);
    const nb=Math.max(1,Math.round(L/o.bay(i)));
    for(let k=0;k<nb;k++){const pa=lerp2(a,c,k/nb),pc=lerp2(a,c,(k+1)/nb);
      const ga=gh(pa[0]+nn[0]*0.8,pa[1]+nn[1]*0.8),gc=gh(pc[0]+nn[0]*0.8,pc[1]+nn[1]*0.8);
      const ba=o.noclip?o.y0:Math.max(o.y0,ga-0.6),bc=o.noclip?o.y0:Math.max(o.y0,gc-0.6);if(ba>=o.y1-0.02&&bc>=o.y1-0.02)continue;
      const tl=o.tile(i,k,nb);if(tl<0)continue;const base=o.base!=null?o.base:o.y0;
      const shade=(o.k||1)*(0.86+0.14*Math.abs(nn[0]));
      const hasWindow=tl!==TILE.STONE&&tl!==TILE.PLINTH&&ba<=o.y0+.01&&bc<=o.y0+.01;
      if(hasWindow)A.windowJobs.push([pa,pc,nn,tl,base,shade,o.y1-o.y0,o.detail?.(i,k,nb)]);
      const V=(p,y,fu)=>{const uv=tileUV(tl,fu,clamp((y-base)/FH,0,1));return [p[0],y,p[1],nn[0],0,nn[1],uv[0],uv[1],shade*clamp(0.75+0.25*(y-Math.min(ga,gc))/3,0.75,1)];};
      quad(hasWindow?A.flat:A,V(pa,Math.min(ba,o.y1),0),V(pc,Math.min(bc,o.y1),1),V(pc,o.y1,1),V(pa,o.y1,0));n++;}}
  return n;}
// 수평 다각형 면(삼각분할), 마감 칸 r
function flat(A,Q,y,r,k,down){const ix=T.ShapeUtils.triangulateShape(Q.map(v=>new T.Vector2(v[0],v[1])),[]);
  for(const [i,j,l] of ix){const V=v=>{const t=trimUV(r,((v[0]%6)+6)%6/6,((v[1]%6)+6)%6/6);return [v[0],y,v[1],0,down?-1:1,0,t[0],t[1],k||0.9];};tri(A,V(Q[i]),V(Q[j]),V(Q[l]));}}
// 두 다각형(같은 꼭짓점 수) 사이 수평 띠(처마 밑면, 파라펫 윗면)
function ring(A,Qa,Qb,y,r,k,down,skip){for(let i=0;i<Qa.length;i++){if(skip&&skip(i))continue;const j=(i+1)%Qa.length;const t=trimUV(r,0.5,0.5);const V=p=>[p[0],y,p[1],0,down?-1:1,0,t[0],t[1],k];quad(A,V(Qa[i]),V(Qa[j]),V(Qb[j]),V(Qb[i]));}}

function useMesh(b,geo,mats){if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=mats;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.b138=1;m.updateMatrixWorld(true);return m;}

function build(){
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const b=G.BYDONG&&G.BYDONG.get("138")||G.B.find(o=>o.dong==="138");if(!b){console.warn("[B138] 138동 없음");return;}
  const isRoad=(x,z)=>{try{return !!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z));}catch(e){return false;}};
  const F=Acc(),GL=Acc(),Tm=Acc();F.windowJobs=[];F.flat=Acc();// 0 외벽, 1 유리탑, 2 마감
  const N=P.map((a,i)=>outN(a,P[(i+1)%P.length],P));
  const eDir=i=>{const a=P[i],c=P[(i+1)%P.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);return [(c[0]-a[0])/L,(c[1]-a[1])/L,L];};
  const nE=N[E_EAST],dE=eDir(E_EAST),nF=N[E_FRONT],dF0=eDir(E_FRONT),dF=[-dF0[0],-dF0[1],dF0[2]];// dF: P4(남서 끝) → P3(유리탑 쪽)
  // 입구: 동쪽 면, P2 에서 5.5m 북쪽. 1층 바닥 = 입구 앞과 정면 앞 지면 중 높은 쪽 + 0.25
  const CE=add2(P[2],dE,-5.5);
  const fr=[add2(CE,nE,3),add2(add2(P[3],dF,-2),nF,2),add2(add2(P[4],dF,2),nF,2),add2(lerp2(P[3],P[4],0.5),nF,2)];
  const YF=Math.max(...fr.map(q=>gh(q[0],q[1])))+0.25;
  let gmin=1e9;for(const v of P)gmin=Math.min(gmin,gh(v[0],v[1]));
  const FMIN=-Math.max(0,Math.ceil((YF-(gmin-0.6))/FH-0.02));
  const YTOP=YF+NF*FH,YR=YTOP+0.15,YPAR=YTOP+1.05;
  const BAY={[E_NB]:3.6,[E_EAST]:4.28,[E_TOWER]:3.3,[E_FRONT]:6.68,[E_SIDE]:3.6,5:3.1,6:3.6,7:3.6};
  const bay=i=>BAY[i]||3.6;
  /* 1. 위 층(2~5층): 외곽선 그대로. 유리탑 변은 비움 */
  const middle=(k,nb)=>k===Math.floor(nb/2);
  // In the campus-map courtyard photo, five office windows precede a narrow
  // corner with three open landings. Both the courtyard and end wall are cut.
  const atLanding=(i,k,nb)=>(i===5&&k===0)||(i===E_SIDE&&k===nb-1);
  const upTile=(i,k,nb)=>{
    if(atLanding(i,k,nb))return -1;
    if(i===E_TOWER)return -1;
    if(i===E_NB)return middle(k,nb)?TILE.SIDE:TILE.STONE;
    if(i===E_FRONT)return TILE.RIB;
    if(i===E_EAST)return k===0?TILE.PUNCH:TILE.RIB;
    if(i===E_SIDE)return k===0?TILE.SIDE:TILE.STONE;
    return -1; // The three courtyard edges share their own floor levels below.
  };
  const upperOpening=i=>{
    if(i===E_NB)return {ratio:.62,bottom:.17,top:FH-.17,verticals:[.5],depth:.25,glassShade:.85,shadowGlass:true};
    if(i===E_FRONT)return {ratio:.89,verticals:[.14,.52,.87],vent:true};
  };
  let nWall=0;
  for(let f=1;f<NF;f++)nWall+=band(F,P,{y0:YF+f*FH,y1:YF+(f+1)*FH,bay,tile:upTile,detail:upperOpening});
  // At the court the first sill sits just below the door lintel. Four rows
  // run from this low plinth to the same parapet as the road-facing wing.
  const courtBase=YF+1.42,courtFH=(YTOP-courtBase)/4;
  for(let f=0;f<4;f++){
    const y=courtBase+f*courtFH;
    nWall+=band(F,P,{y0:y,y1:y+courtFH,bay,tile:(i,k,nb)=>{
      if(i<5||atLanding(i,k,nb)||i===6&&middle(k,nb))return -1;
      return TILE.PUNCH;
    },detail:(i,k)=>i===6?{ratio:.37,bottom:1.31,top:2.35,verticals:[.52]}:
      {ratio:.83,bottom:.88,top:2.98,verticals:[k%2?.22:.76]}});
  }
  nWall+=band(F,P,{y0:courtBase,y1:YF+FH,bay,tile:(i,k)=>i===5&&k===0?TILE.STONE:-1});
  {
    const endOfBay=edge=>{
      const count=Math.round(eDir(edge)[2]/bay(edge));
      return lerp2(P[5],P[edge===5?6:4],1/count);
    };
    const corner=P[5],court=endOfBay(5),end=endOfBay(E_SIDE);
    const inner=[court[0]+end[0]-corner[0],court[1]+end[1]-corner[1]];
    const floor=YF+FH,rise=(YTOP-floor)/3;
    function trimBetween(a,b,y,height,depth,material,shade){
      const dx=b[0]-a[0],dz=b[1]-a[1];
      box(Tm,lerp2(a,b,.5),y,Math.hypot(dx,dz),height,depth,Math.atan2(dz,dx),material,shade);
    }
    trimBetween(court,inner,floor,YTOP-floor,.12,TR.STONE,.64);
    trimBetween(inner,end,floor,YTOP-floor,.12,TR.STONE,.64);
    const slab=[corner,court,inner,end];
    for(let level=0;level<3;level++){
      const y=floor+level*rise;
      flat(Tm,slab,y+.25,TR.STONE,.70);
      flat(Tm,slab,y+rise-.15,TR.STONE,.55,true);
      for(const [edge,a,b] of [[5,corner,court],[E_SIDE,end,corner]]){
        const outward=N[edge],opening={openAir:true,ratio:.76,bottom:.61,top:rise-1.22,depth:.24};
        windowBay(F,a,b,outward,TILE.PUNCH,y,.91,rise,opening);
        const left=add2(lerp2(a,b,.11),outward,-.20),right=add2(lerp2(a,b,.89),outward,-.20);
        for(const rail of [.90,1.25])trimBetween(left,right,y+rail,.045,.055,TR.DARK,.75);
        for(const t of [.05,.50,.95])box(Tm,lerp2(left,right,t),y+.59,.045,.70,.045,0,TR.DARK,.75);
      }
    }
  }
  /* 2. Sheltered street lobby and solid courtyard plinth. The campus-map photo
     shows four window courses, small square lights beside the stair, and a
     single door under its canopy. The north end has no glazed colonnade. */
  const IN=offsetPoly(P,-REC);
  nWall+=band(F,IN,{y0:YF,y1:YF+FH,bay,tile:(i,k,nb)=>{
    if(i===E_NB||i>=5)return -1;
    if(i===E_TOWER||i===E_EAST&&k>=nb-2)return TILE.ENTR;
    return i===E_FRONT||i===E_EAST?TILE.G1:TILE.PUNCH;
  }});
  nWall+=band(F,P,{y0:YF,y1:YF+FH,bay,tile:(i,k,nb)=>{
    if(i===6&&middle(k,nb))return TILE.ENTR;
    return i===E_NB?TILE.STONE:-1;
  },detail:()=>({ratio:.73,bottom:.04,top:2.64,verticals:[.50],horizontals:[.82]})});
  nWall+=band(F,P,{y0:YF,y1:courtBase,bay,tile:(i,k,nb)=>i>=5&&!(i===6&&middle(k,nb))?TILE.STONE:-1});
  for(let f=FMIN;f<0;f++){
    const level={y0:YF+f*FH,y1:YF+(f+1)*FH,bay};
    nWall+=band(F,IN,{...level,tile:i=>i===E_NB||i>=5?-1:TILE.PLINTH});
    nWall+=band(F,P,{...level,tile:i=>i===E_NB||i>=5?TILE.PLINTH:-1});
  }
  // 1층 위 처마 밑면(2층 바닥 슬래브), 석재 기둥(칸 경계마다), 2층 바닥 띠
  ring(Tm,P,IN,YF+FH,TR.STONE,0.62,true);
  let nPier=0;
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);const nb=Math.max(1,Math.round(L/bay(i)));const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);const n=N[i];
    if(i===E_NB||i>=5)continue;
    for(let k=0;k<=nb;k++){if(i===E_TOWER&&k>0&&k<nb)continue;const t=k/nb;const q0=lerp2(a,c,t);const sh=(k===0?0.3:k===nb?-0.3:0);const q=add2(add2(q0,[(c[0]-a[0])/L,(c[1]-a[1])/L],sh),n,-REC/2);
      const g0=Math.min(gh(q[0]+n[0],q[1]+n[1]),gh(q0[0],q0[1]))-0.5;if(g0>YF+FH-0.3)continue;box(Tm,q,g0,0.6,YF+FH-g0,REC+0.02,ry,TR.STONE,0.95);nPier++;}}
  /* 3. 파라펫, 옥상 */
  nWall+=band(F,P,{y0:YTOP,y1:YPAR,bay,base:YTOP,tile:i=>i===E_TOWER?-1:TILE.STONE,noclip:true});
  const PI_=offsetPoly(P,-0.3);
  ring(Tm,P,PI_,YPAR,TR.STONE,1.0,false,i=>i===E_TOWER);
  for(let i=0;i<PI_.length;i++){if(i===E_TOWER)continue;const a=PI_[i],c=PI_[(i+1)%PI_.length];const n=outN(a,c,PI_);const t=trimUV(TR.STONE,0.5,0.5);
    const V=(p,y)=>[p[0],y,p[1],-n[0],0,-n[1],t[0],t[1],0.8];quad(Tm,V(a,YR),V(c,YR),V(c,YPAR),V(a,YPAR));}
  flat(Tm,P,YR,TR.ROOF,0.92);
  // Both north road views show three semicircular granite balconies and a
  // shallow roof hood. The glazing stays in the wall behind the open railings.
  {
    const center=lerp2(P[0],P[1],.50),[ux,uz]=eDir(E_NB),normal=N[E_NB];
    const pt=(u,d)=>[center[0]+ux*u+normal[0]*d,center[1]+uz*u+normal[1]*d];
    const radius=1.83,depth=1.48,segments=14;
    const vertex=(a,y,scale,tile,light,up=0,facing=1)=>{
      const cs=-Math.cos(a),sn=Math.sin(a),q=pt(cs*radius*scale,.022+sn*depth*scale);
      const nx=facing*cs/radius,nz=facing*sn/depth,len=Math.hypot(nx,nz);
      const stone=tile===TR.STONE,uv=stone?tileUV(TILE.STONE,.49,.60):trimUV(tile,.46,.54);
      return [q[0],y,q[1],up?0:(ux*nx+normal[0]*nz)/len,up,up?0:(uz*nx+normal[1]*nz)/len,...uv,stone?light*1.11:light,stone?light*.94:light,stone?light*.95:light];
    };
    function shell(bottom,top,outer,inner,tile,solid){
      const batch=tile===TR.STONE?F:Tm;
      for(let k=0;k<segments;k++){
        const a=Math.PI*k/segments,b=Math.PI*(k+1)/segments;
        quad(batch,vertex(a,bottom,outer,tile,.89),vertex(b,bottom,outer,tile,.89),vertex(b,top,outer,tile,1),vertex(a,top,outer,tile,1));
        if(solid){
          tri(batch,vertex(0,top,0,tile,.95,1),vertex(a,top,outer,tile,.95,1),vertex(b,top,outer,tile,.95,1));
          tri(batch,vertex(0,bottom,0,tile,.67,-1),vertex(b,bottom,outer,tile,.67,-1),vertex(a,bottom,outer,tile,.67,-1));
        }else{
          quad(batch,vertex(a,top,inner,tile,.92,1),vertex(b,top,inner,tile,.92,1),vertex(b,top,outer,tile,1,1),vertex(a,top,outer,tile,1,1));
          quad(batch,vertex(a,bottom,inner,tile,.76,0,-1),vertex(b,bottom,inner,tile,.76,0,-1),vertex(b,top,inner,tile,.86,0,-1),vertex(a,top,inner,tile,.86,0,-1));
          quad(batch,vertex(a,bottom,inner,tile,.72,-1),vertex(b,bottom,inner,tile,.72,-1),vertex(b,bottom,outer,tile,.72,-1),vertex(a,bottom,outer,tile,.72,-1));
        }
      }
    }
    for(let f=2;f<NF;f++){
      const y=YF+f*FH;
      shell(y-.36,y-.12,1,0,TR.STONE,true);
      shell(y-.12,y+1.38,1,.92,TR.STONE,false);
      for(const h of [1.50,1.70])shell(y+h,y+h+.045,.93,.905,TR.DARK,false);
      for(const a of [0,Math.PI*.25,Math.PI*.50,Math.PI*.75,Math.PI]){
        const q=pt(-radius*.918*Math.cos(a),.022+depth*.918*Math.sin(a));
        box(Tm,q,y+1.37,.044,.39,.044,0,TR.DARK,.9);
      }
    }
    shell(YPAR-.42,YPAR-.08,1.03,0,TR.STONE,true);
  }
  // The courtyard photograph looks into the re-entrant corner. A raised stone
  // stair core, a single narrow stack of glazing and a sheltered door break
  // the horizontal runs of the two flanking wings.
  {
    const edge=6,va=P[edge],vb=P[edge+1],normal=N[edge];
    const [ux,uz,L]=eDir(edge),bays=Math.max(1,Math.round(L/bay(edge)));
    const cx=lerp2(va,vb,(Math.floor(bays/2)+.5)/bays);
    const pt=(u,d)=>[cx[0]+ux*u+normal[0]*d,cx[1]+uz*u+normal[1]*d];
    const ry=Math.atan2(uz,ux),w=L/bays+.10,head=YPAR+1.55,glassW=w*.41;
    // The stair head and its jambs share the same stone finish as the wings.
    for(const sign of [-1,1]){
      const pier=(w-glassW)/2;
      box(Tm,pt(sign*(w-pier)/2,.52),YF+FH,pier,head-YF-FH,1.04,ry,TR.STONE,.96);
    }
    box(Tm,pt(0,.49),YTOP-.06,w,head-YTOP+.06,1.12,ry,TR.STONE,.96);
    box(Tm,pt(0,-1.47),YR,4.35,head-YR+1.12,3.95,ry,TR.STONE,.96);
    const aGlass=pt(-glassW/2,.81),cGlass=pt(glassW/2,.81);
    const v=(p,y,u,shade)=>[p[0],y,p[1],normal[0],0,normal[1],...tileUV(TILE.VERT,.48+.032*u,.32+.22*((y-YF)%FH)/FH),shade];
    for(let f=1;f<NF;f++){
      const y=YF+f*FH;
      quad(F,v(aGlass,y,0,.71),v(cGlass,y,1,.71),v(cGlass,y+FH,1,.8),v(aGlass,y+FH,0,.8));
      for(const h of [0,FH*.54])box(Tm,pt(0,.85),y+h,glassW,.07,.10,ry,TR.DARK,.83);
    }
    box(Tm,pt(0,.48),YF+FH-.09,w,.10,1.06,ry,TR.STONE,.96);
    box(Tm,pt(0,.85),YF+FH,.062,(NF-1)*FH,.10,ry,TR.DARK,.86);
    box(Tm,pt(0,1.05),YF+2.68,w+.9,.30,2,ry,TR.DARK,.8);
    // The low service vents sit in the stone plinth below the four office rows.
    for(const wing of [5,7]){
      const [dx,dz,len]=eDir(wing),out=N[wing],ry=Math.atan2(dz,dx);
      for(const t of [.18,.46,.78]){
        const q=add2(lerp2(P[wing],P[(wing+1)%P.length],t),out,.025);
        box(Tm,q,YF+.28,Math.min(1.3,len*.08),.40,.06,ry,TR.DARK,.83);
      }
    }
  }

  /* 4. The College of Engineering photograph shows three flat runs of curtain
     wall around the street corner and a cap about half a storey above the parapet. */
  const A2=P[2],B3=P[3];const ch=Math.hypot(B3[0]-A2[0],B3[1]-A2[1]);const SAG=1.85;const R=(ch*ch/4+SAG*SAG)/(2*SAG);
  const nT=N[E_TOWER],M=lerp2(A2,B3,0.5);const CT=add2(M,nT,-(R-SAG));
  const aA=Math.atan2(A2[1]-CT[1],A2[0]-CT[0]);let aB=Math.atan2(B3[1]-CT[1],B3[0]-CT[0]);
  // 바깥(nT) 쪽을 지나도록 각도 방향 맞춤
  let span=aB-aA;while(span>Math.PI)span-=2*Math.PI;while(span<-Math.PI)span+=2*Math.PI;
  const SEG=3,YT0=YF+FH,YFL0=YF+3*FH,YTT=YPAR+2.15,DFL=.12;
  const rAt=y=>R+DFL*clamp((y-YFL0)/(YTOP-YFL0),0,1);
  const LEV=[YT0,YFL0,YF+4*FH,YTOP,YTT];
  const arcP=(s,r)=>{
    const i=Math.min(SEG-1,Math.floor(s*SEG)),lo=aA+span*i/SEG,hi=lo+span/SEG,t=s*SEG-i;
    const x=Math.cos(lo)*(1-t)+Math.cos(hi)*t,z=Math.sin(lo)*(1-t)+Math.sin(hi)*t;
    return [CT[0]+x*r,CT[1]+z*r,Math.cos((lo+hi)/2),Math.sin((lo+hi)/2)];
  };
  const arcLength=Math.abs(span)*R;
  const panelCount=SEG*Math.max(1,Math.round(arcLength/(SEG*TG_W/4)));
  const uOf=s=>s*panelCount/4;
  for(let l=0;l<LEV.length-1;l++){const y0=LEV[l],y1=LEV[l+1],r0=rAt(y0),r1=rAt(y1);const dr=(r1-r0)/(y1-y0);
    for(let i=0;i<SEG;i++){const s0=i/SEG,s1=(i+1)/SEG;const p00=arcP(s0,r0),p10=arcP(s1,r0),p01=arcP(s0,r1),p11=arcP(s1,r1);
      const ny=-dr/Math.hypot(1,dr),nh=1/Math.hypot(1,dr);
      const mid=aA+span*(s0+s1)/2;
      const V=(p,y,s)=>[p[0],y,p[1],Math.cos(mid)*nh,ny,Math.sin(mid)*nh,uOf(s),(y-YT0)/(2*FH),1];
      quad(GL,V(p00,y0,s0),V(p10,y0,s1),V(p11,y1,s1),V(p01,y1,s0));}
    // 퍼진 부분 양 끝을 막는 옆판(반지름 R 선에서 퍼진 선까지)
    if(r1>R+0.01||r0>R+0.01)for(const s of [0,1]){const q0=arcP(s,R),qa=arcP(s,r0),qb=arcP(s,r1);const tg=[-Math.sin(aA+span*s),Math.cos(aA+span*s)];const sg=(s===0?-1:1)*Math.sign(span);const nn=[tg[0]*sg,0,tg[1]*sg];
      const V=(p,y,u)=>[p[0],y,p[1],nn[0],0,nn[2],u,(y-YT0)/(2*FH),0.85];quad(GL,V(q0,y0,0),V(qa,y0,(r0-R)/TG_W),V(qb,y1,(r1-R)/TG_W),V(q0,y1,0));}}
  // Aluminium caps follow the conical stair glazing, including the changing
  // radius above the third floor. Project their noses off the glass surface.
  const capUV=trimUV(TR.DARK,.5,.5);
  function cover(s0,s1,low,high,depth){
    const V=(s,y,d)=>{const q=arcP(s,rAt(y)+d);return [q[0],y,q[1],q[2],0,q[3],...capUV,.88];};
    quad(Tm,V(s0,low,depth),V(s1,low,depth),V(s1,high,depth),V(s0,high,depth));
    for(const side of [s0,s1])quad(Tm,V(side,low,.002),V(side,low,depth),V(side,high,depth),V(side,high,.002));
  }
  for(let i=0;i<=panelCount;i++){
    const u=i/panelCount,half=(i%(panelCount/SEG)===0?.042:.027)/arcLength;
    const a=Math.max(0,u-half),b=Math.min(1,u+half);
    for(let j=1;j<LEV.length;j++)cover(a,b,LEV[j-1],LEV[j],.068);
  }
  for(let y=YT0+FH/3;y<YTT-.05;y+=FH/3){
    const h=Math.abs((y-YT0)/FH-Math.round((y-YT0)/FH))<.01?.063:.028;
    for(let i=0;i<SEG;i++)cover(i/SEG,(i+1)/SEG,y-h,y+h,.05);
  }
  // 지붕 위 한 층: 뒤쪽 닫기(퍼진 끝에서 안쪽으로 7m)
  const RT=R+DFL,eA=arcP(0,RT),eB=arcP(1,RT),bA=add2(eA,nT,-7),bB=add2(eB,nT,-7);
  for(const [p,q] of [[eB,bB],[bB,bA],[bA,eA]]){const nn=normRaw(p,q);const mid=[(p[0]+q[0])/2+nn[0],(p[1]+q[1])/2+nn[1]];const s=(Math.hypot(mid[0]-CT[0],mid[1]-CT[1])>Math.hypot((p[0]+q[0])/2-CT[0],(p[1]+q[1])/2-CT[1]))?1:-1;
    const L=Math.hypot(q[0]-p[0],q[1]-p[1]);const V=(pp,y,u)=>[pp[0],y,pp[1],nn[0]*s,0,nn[1]*s,u,(y-YT0)/(2*FH),0.8];quad(GL,V(p,YR,0),V(q,YR,L/TG_W),V(q,YTT,L/TG_W),V(p,YTT,0));}
  // 탑 지붕(짙은 회색 판 + 테두리), 탑 밑면
  const TOPP=[];for(let i=0;i<=SEG;i++){const p=arcP(i/SEG,RT+0.25);TOPP.push([p[0],p[1]]);}TOPP.push(add2(bB,nT,-0.25),add2(bA,nT,-0.25));
  if(span<0)TOPP.reverse();
  flat(Tm,TOPP,YTT+0.45,TR.DARK,0.9);
  {const tt=trimUV(TR.DARK,0.5,0.5);for(let i=0;i<TOPP.length;i++){const a=TOPP[i],c=TOPP[(i+1)%TOPP.length];const n=outN(a,c,TOPP);const V=(p,y)=>[p[0],y,p[1],n[0],0,n[1],tt[0],tt[1],0.85];quad(Tm,V(a,YTT),V(c,YTT),V(c,YTT+0.45),V(a,YTT+0.45));}}
  {const BOT=[];for(let i=0;i<=SEG;i++){const p=arcP(i/SEG,R);BOT.push([p[0],p[1]]);}if(span<0)BOT.reverse();flat(Tm,BOT,YT0,TR.DARK,0.55,true);}
  /* 5. 입구: 석재 문틀 상자(2층 높이), 얇은 캔틸레버 캐노피, 석재 기둥, 넓은 계단 */
  const ryE=Math.atan2(dE[1],dE[0]);
  // The upper stone surround is an open portal, with the glazing visible
  // through it above the projecting dark-edged metal awning.
  const portal=(u,d)=>add2(add2(CE,dE,u),nE,d),portalHead=YF+6.25;
  box(Tm,portal(.15,1.72),portalHead,10.65,.84,.88,ryE,TR.STONE,.96);
  for(const side of [-4.83,5.13]){
    const foot=portal(side,1.72),base=Math.min(gh(...foot)-.18,YF-.08);
    box(Tm,foot,base,.7,portalHead-base,.88,ryE,TR.STONE,.95);
    box(Tm,portal(side,.64),portalHead,.70,.84,1.32,ryE,TR.STONE,.95);
  }
  const CC=portal(-.65,3.53);
  box(Tm,CC,YF+FH-.02,11.8,.38,6.3,ryE,TR.DARK,.90);
  box(Tm,CC,YF+FH-.08,11.51,.07,6.04,ryE,TR.STONE,.83);
  for(let v=1.12;v<=6.11;v+=.72)box(Tm,portal(-.65,v),YF+FH-.105,11.4,.033,.041,ryE,TR.DARK,.83);
  // 계단: 입구 앞 단(폭 11m, 4m) + 길 쪽으로 내려가는 계단
  let nStep=0;{const W0=11,LD=4.2;const cL=add2(add2(CE,dE,-1.2),nE,LD/2);const gL=Math.min(gh(cL[0],cL[1]),YF)-0.6;box(Tm,cL,gL,W0,YF-gL,LD,ryE,TR.STONE,0.9);
    const gf=gh(...add2(cL,nE,LD/2+2));const drop=YF-gf;if(drop>0.12){const n=Math.min(14,Math.ceil(drop/0.16)),rise=drop/n;for(let k=0;k<n;k++){const q=add2(cL,nE,LD/2+0.2+k*0.36);const top=YF-(k+1)*rise;const g0=Math.min(gh(q[0],q[1]),top)-0.4;box(Tm,q,g0,W0,top-g0,0.4,ryE,TR.STONE,k%2?0.86:0.92);nStep++;}}}
  /* 6. '138' 숫자: 정면 왼쪽(남서 끝) 맨 위 */
  {const q=add2(add2(P[4],dF,1.5),nF,0.04);const rr=[nF[1],-nF[0]];const t0=trimUV(TR.SIGN,0.015,0.25),t1=trimUV(TR.SIGN,0.985,0.75);
    const y=YTOP-1.05,w=1.7,h=0.75;const V=(dx,dy,u,v)=>[q[0]+rr[0]*dx,y+dy,q[1]+rr[1]*dx,nF[0],0,nF[1],u,v,1];
    quad(Tm,V(-w/2,0,t0[0],t0[1]),V(w/2,0,t1[0],t0[1]),V(w/2,h,t1[0],t1[1]),V(-w/2,h,t0[0],t1[1]));}
  /* 7. 옥상 흰 철골 퍼골라(정면 날개 위, 별동 위 작은 것) + 설비 */
  const ryF=Math.atan2(dF[1],dF[0]);let nPerg=0;
  const pergola=(O,du,dv,u0,u1,v0,v1,ry,h)=>{const pt=(u,v)=>[O[0]+du[0]*u+dv[0]*v,O[1]+du[1]*u+dv[1]*v];const H=h||3.6,y1=YR+H;
    const nu=Math.max(1,Math.round((u1-u0)/4.6)),nv=Math.max(1,Math.round((v1-v0)/4.4));
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){if(i>0&&i<nu&&j>0&&j<nv)continue;box(Tm,pt(u0+(u1-u0)*i/nu,v0+(v1-v0)*j/nv),YR,0.22,H,0.22,ry,TR.WHITE,0.95);nPerg++;}
    for(const v of [v0,v1])box(Tm,pt((u0+u1)/2,v),y1-0.35,u1-u0+0.3,0.35,0.25,ry,TR.WHITE,1);
    for(let i=0;i<=nu;i++)box(Tm,pt(u0+(u1-u0)*i/nu,(v0+v1)/2),y1-0.3,0.25,0.3,v1-v0,ry,TR.WHITE,1);
    for(let u=u0+0.9;u<u1-0.4;u+=0.9){box(Tm,pt(u,(v0+v1)/2),y1,0.08,0.12,v1-v0+0.4,ry,TR.WHITE,1);nPerg++;}
    // 사선 가새(양 끝 칸)
    for(const v of [v0,v1]){const a=pt(u0,v),c=pt(u0+(u1-u0)/nu,v);const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const m=lerp2(a,c,0.5);box(Tm,m,YR+H*0.5-0.06,L,0.12,0.12,ry,TR.WHITE,0.9);}};
  // 정면 날개: 원점 P4, u = 정면 방향, v = 안쪽
  pergola(P[4],[dF[0],dF[1]],[-nF[0],-nF[1]],3.5,20.2,4.4,11.8,ryF,1.35);
  pergola(P[1],[dE[0],dE[1]],[-nE[0],-nE[1]],3.0,13.0,3.3,9.4,ryE,1.25);
  if(!window.RoofKit?.own("138"))for(let k=0;k<4;k++){const q=add2(add2(P[5],[(P[6][0]-P[5][0])/19,(P[6][1]-P[5][1])/19],4+k*2.6),[-N[5][0],-N[5][1]],2.2);box(Tm,q,YR,1.6,1.2,1.2,ryF,TR.ROOF,0.75);}
  /* 8. 앞 정원: 소나무(줄기 + 납작한 잎 층), 키 낮은 회양목, 안내판 2개 */
  const okG=(x,z,r)=>!isRoad(x,z)&&!pip(x,z,P)&&polyDist(x,z,P)>r&&!(G.buildingAt&&G.buildingAt(x,z,0));
  sd=13800;
  const gardenPines=[];
  const pine=([x,z],s)=>gardenPines.push({
    x,y:gh(x,z)-.2,z,height:(6.5+rnd()*2.5)*s,width:4.7*s,yaw:rnd()*Math.PI*2
  });
  const fpt=(u,o)=>add2(add2(P[4],dF,u),nF,o);
  // The stone edging wraps the pines along the street; seat its short runs
  // in the existing slope without changing the walking surface or entrance.
  const border=[[.6,2.2],[.6,6.4],[3.2,8.5],[18.8,8.5],[22,7.8],[24.9,5.6],[24.9,2.2]];
  for(let i=1;i<border.length;i++){
    const a=fpt(...border[i-1]),b=fpt(...border[i]),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const count=Math.ceil(len/1.4),ry=Math.atan2(b[1]-a[1],b[0]-a[0]);
    for(let j=0;j<count;j++){
      const q=lerp2(a,b,(j+.5)/count);
      if(!okG(q[0],q[1],.35))continue;
      const y=gh(q[0],q[1]);
      box(Tm,q,y-.23,len/count-.018,.54,.28,ry,TR.STONE,.88);
    }
  }
  for(const [u,o,s] of [[2.5,5.5,1.0],[8.5,7.5,1.15],[14.5,5.2,0.95],[20,7.8,1.05],[24.5,5,0.9]]){const c=fpt(u,o);if(okG(c[0],c[1],2.5))pine(c,s);}
  {const c=add2(add2(P[1],dE,4),nE,6);if(okG(c[0],c[1],2.5))pine(c,0.9);}
  let nShrub=0;for(let u=1.5;u<25.5;u+=1.7){const c=fpt(u,1.6+rnd()*0.5);if(!okG(c[0],c[1],0.6))continue;const g0=gh(c[0],c[1]);prism(Tm,c,g0-0.2,0.75,0.75,0.55,TR.PINE,0.9+rnd()*0.15,7);nShrub++;}
  let nBoard=0;for(const [u,o] of [[17.5,10.5],[20.5,10.8]]){const c=fpt(u,o);if(!okG(c[0],c[1],0.3))continue;const g0=gh(c[0],c[1]);
    box(Tm,add2(c,dF,-0.6),g0-0.2,0.08,1.6,0.08,ryF,TR.DARK,0.8);box(Tm,add2(c,dF,0.6),g0-0.2,0.08,1.6,0.08,ryF,TR.DARK,0.8);
    const q=add2(c,nF,0.06);const t0=trimUV(TR.BOARD,0,0),t1=trimUV(TR.BOARD,1,1);const V=(dx,y,u2,v2)=>[q[0]+dF[0]*dx,y,q[1]+dF[1]*dx,nF[0],0,nF[1],u2,v2,1];
    box(Tm,c,g0+0.6,1.3,0.95,0.06,ryF,TR.DARK,0.85);quad(Tm,V(-0.62,g0+0.62,t0[0],t0[1]),V(0.62,g0+0.62,t1[0],t0[1]),V(0.62,g0+1.53,t1[0],t1[1]),V(-0.62,g0+1.53,t0[0],t1[1]));nBoard++;}
  // 정원 앞 낮은 석재 표지석
  {const c=fpt(11.5,10.5);if(okG(c[0],c[1],0.5)){const g0=gh(c[0],c[1]);box(Tm,c,g0-0.3,2.4,1.0,0.6,ryF,TR.STONE,0.88);}}
  /* 재질 */
  const SW=MOBILE?512:2048,SH=SW/2;const fa=facadeAtlas(SW,SH);const tt=towerTex(MOBILE?256:512);
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const MF=new T.MeshStandardMaterial({color:"#ffffff",map:fa.map,roughness:1,metalness:1,roughnessMap:fa.rmt,metalnessMap:fa.rmt,vertexColors:true,emissive:0xffffff,emissiveMap:fa.emi,emissiveIntensity:0,envMap:env(),envMapIntensity:0.9});
  const MG=new T.MeshStandardMaterial({color:"#ffffff",map:tt.map,roughness:0.1,metalness:env()?0.4:0.1,vertexColors:true,emissive:0xffffff,emissiveMap:tt.emi,emissiveIntensity:0,envMap:env(),envMapIntensity:1.1});
  const MT=new T.MeshLambertMaterial({color:"#ffffff",map:trimAtlas(MOBILE?256:512),vertexColors:true});
  if(window.NightLights){try{NightLights.patch(MF,{kind:"lab",cells:[4,2],base:1,seed:138});NightLights.patch(MG,{kind:"general",cells:[4,2],base:1,seed:1381});}catch(e){}}
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){MF.envMap=em;MG.envMap=em;MG.metalness=0.4;MF.needsUpdate=MG.needsUpdate=true;}});
  const geo=toGeo([[GL,1],[Tm,2],[F,0],[F.flat,0]]);
  geo.groups[2].count+=geo.groups.pop().count;
  const m=useMesh(b,geo,[MF,MG,MT]);
  const permanent=geo.index.count-F.flat.indices.length;
  const jobs=F.windowJobs;
  function* windows(){
    const A=Acc();
    for(const args of jobs){windowBay(A,...args);yield;}
    jobs.length=0;
    return yield* FacadeOpening.geometrySteps([[A,0]]);
  }
  const updateWindows=FacadeOpening.streamFacade(b,geo,permanent,MOBILE?140:240,
    ()=>Math.hypot(G.camera.position.x-b.c[0],G.camera.position.z-b.c[1]),windows,
    count=>{API.stats.tris=count;});
  const pines=WoodlandTrees.instances("pine",gardenPines);
  pines.name="b138-garden-pines";pines.castShadow=!MOBILE;pines.receiveShadow=true;m.add(pines);
  b.fl=NF+1;b.h=YTT+.45-YF;b.ground=gmin;b.top=YTT+0.45;b.H=b.top-gmin;if(b.labelS)b.labelS.position.y=b.top+5;
  const tick=()=>{try{updateWindows();const e=G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;MF.emissiveIntensity=e;MG.emissiveIntensity=e*0.8;
      MF.envMapIntensity=0.25+0.65*clamp(1-e/0.8,0,1);MG.envMapIntensity=0.35+0.8*clamp(1-e/0.8,0,1);
      const re=window.Render&&Render.envMap;if(re&&MG.envMap!==re){MG.envMap=MF.envMap=re;MG.metalness=0.4;MG.needsUpdate=MF.needsUpdate=true;}
      API.stats.draws=m.visible?3+Number(gardenPines.length>0):0;}catch(err){}};
  setInterval(tick,300);tick();
  API.mesh=m;
  API.stats={YF:+YF.toFixed(2),lower:-FMIN,top:+b.top.toFixed(2),walls:nWall,piers:nPier,steps:nStep,pergola:nPerg,pines:gardenPines.length,shrubs:nShrub,boards:nBoard,towerR:+R.toFixed(2),
    tris:geo.index.count/3,tex:SW,draws:3+Number(gardenPines.length>0),front:[+(lerp2(P[3],P[4],0.5)[0]).toFixed(1),+(lerp2(P[3],P[4],0.5)[1]).toFixed(1)],nF:nF.map(v=>+v.toFixed(3)),nE:nE.map(v=>+v.toFixed(3))};
  API.ready=true;console.log("[B138]",JSON.stringify(API.stats));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("B138",f,{dong:"138"}):f)(()=>{try{build();}catch(e){console.warn("[B138]",e);API.error=String(e&&e.stack||e);}});
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
