/* 200동 농업생명과학대학과 203동 SPC 연구동의 외관. 지도 외곽선, 충돌, 진입점은 게임과 공유한다.
   근거리 창호는 입체 개구부, 원거리는 같은 위치의 창 아틀라스를 쓴다. 두 건물은 재질을 공유한다.
   200동은 9층 연구동 두 채와 저층 유리 현관, 203동은 5층 건물 중 광장 쪽 연구실과 유리 홀이 보인다.
   ?b200=0 은 기본 건물을 사용한다. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.B200={ready:false,off:QS.get("b200")==="0",stats:{}};
if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=200;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hash=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};

/* ───────── 배치: u, v 축(미터). 원점 = 외곽선 꼭짓점 0(북동 모서리) ───────── */
const O=[-191.1,426.4],UX=0.98106,UZ=-0.19385,VX=0.19385,VZ=0.98106;
const W=(u,v)=>[O[0]+u*UX+v*VX,O[1]+u*UZ+v*VZ];
const L2U=(x,z)=>{const dx=x-O[0],dz=z-O[1];return [dx*UX+dz*UZ,dx*VX+dz*VZ];};
const OUT_UV=[[0,0],[0,93.7],[-66.4,93.7],[-66.4,62.6],[-52,62.6],[-52,32.8],[-67.6,32.8],[-67.6,0]];
// Roof photograph and street elevation show two parallel bars on the podium.
// Use the OSM corners for the footprint; the apparent displacement of a tall
// roof in the oblique source is not a horizontal offset of its foundation.
const WING_SPANS=[[0,32.8],[62.6,93.7]];
const NF=9,FH=4.0,BAY=3.6,PODF=2,EAVE=0.7;

/* ───────── 지오메트리 도우미 ───────── */
const {acc:Acc,tri,quad}=BuildingGeometry;
const toGeo=FacadeOpening.geometry;

function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function segDist(px,pz,a,c){const dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
function polyDist(x,z,P){let d=1e9;for(let i=0;i<P.length;i++)d=Math.min(d,segDist(x,z,P[i],P[(i+1)%P.length]));return d;}
// 바깥으로 d 만큼 민 다각형(직교 다각형용 마이터)
function offsetPoly(p,d){const n=p.length,out=[];const s=pip(...mid(p[0],p[1],normRaw(p[0],p[1]),0.05),p)?-1:1;
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];const n1=normRaw(a,b).map(v=>v*s),n2=normRaw(b,c).map(v=>v*s);
    let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const k=clamp(1/Math.max(0.35,mx*n1[0]+mz*n1[1]),1,2.5);out.push([b[0]+mx*d*k,b[1]+mz*d*k]);}
  return out;}
function normRaw(a,c){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return [(c[1]-a[1])/L,-(c[0]-a[0])/L];}
function mid(a,c,n,d){return [(a[0]+c[0])/2+n[0]*d,(a[1]+c[1])/2+n[1]*d];}
// 바깥 법선(외곽선 안팎 검사로 확정)
function outN(a,c,P){const n=normRaw(a,c);const m=mid(a,c,n,0.2);return pip(m[0],m[1],P)?[-n[0],-n[1]]:n;}

/* ───────── 텍스처(모두 절차 캔버스) ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb,rep){const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;}t.anisotropy=4;return t;}
/* 외벽 아틀라스 4열 × 3행, 한 칸 = 3.6m × 4.0m(한 층 한 칸)
   0 벽돌(밤 불 켜짐) 1 벽돌(꺼짐) 2 녹색 커튼월(켜짐) 3 녹색 커튼월(꺼짐) 4 맨 위층 유리 띠 5 저층 유리 격자(켜짐) 6 저층 유리 격자(꺼짐) 7 스테인리스 */
const TILE={BR:0,BRd:1,GR:2,GRd:3,TOP:4,POD:5,PODd:6,STEEL:7,SPC_BAND:8,SPC_PIER:9,PANE_LIT:10,PANE_DARK:11,LOGGIA:12};
function tileUV(t,fu,fv){const col=t&3,row=t>>2;return [(col+0.006+fu*0.988)/4,1-(row+1)/3+(0.006+fv*0.988)/3];}
function facadeAtlas(S){
  const [c,g]=cv(S,S),[ce,ge]=cv(S/2,S/2),[cr,gr]=cv(S/4,S/4);// 낮 색, 밤 불빛, 거칠기(G)/금속(B)
  ge.fillStyle="#000";ge.fillRect(0,0,ce.width,ce.height);gr.fillStyle="rgb(0,235,0)";gr.fillRect(0,0,cr.width,cr.height);
  const TW=S/4,TH=S/3,mx=TW/BAY,my=TH/FH;
  const each=(t,fn)=>{const x0=(t&3)*TW,y0=(t>>2)*TH;fn(x0,y0,(m)=>y0+TH-m*my);};
  const R=(gc,x,y,w,h,s)=>{gc.fillRect(x*s,y*s,w*s,h*s);};
  const em=(x,y,w,h,col)=>{ge.fillStyle=col;R(ge,x,y,w,h,0.5);};
  const rm=(x,y,w,h,rough,metal)=>{gr.fillStyle=`rgb(0,${rough},${metal})`;R(gr,x,y,w,h,0.25);};
  // 벽돌 칸
  const brick=(t,lit)=>each(t,(x0,y0,Y)=>{sd=900+t;
    g.fillStyle="#cbbcaa";g.fillRect(x0,y0,TW,TH);// 줄눈
    const ch=0.075*my,cw=0.23*mx;
    for(let r=0,y=y0+TH-ch;y>y0-ch;r++,y-=ch){for(let x=x0-(r%2)*cw/2;x<x0+TW;x+=cw){const k=0.86+rnd()*0.26,q=rnd();
        const col=q<0.1?[124,68,52]:q<0.22?[180,118,92]:q<0.3?[150,94,76]:[168,102,78];g.fillStyle=`rgb(${col[0]*k|0},${col[1]*k|0},${col[2]*k|0})`;
        const xa=Math.max(x,x0),xb=Math.min(x+cw-1,x0+TW);if(xb>xa)g.fillRect(xa+0.5,y+0.6,xb-xa-0.5,ch-1.1);}}
    for(let i=0;i<TW*TH/60;i++){const v=rnd()<0.5?50:240;g.fillStyle=`rgba(${v},${v*0.9|0},${v*0.8|0},${0.04+rnd()*0.06})`;g.fillRect(x0+rnd()*TW,y0+rnd()*TH,1+rnd()*2,1+rnd()*2);}
    // 층마다 흰 띠(바닥선) + 아래 그늘
    g.fillStyle="#ece9e2";g.fillRect(x0,Y(0.2),TW,0.2*my);g.fillStyle="rgba(60,40,30,0.28)";g.fillRect(x0,Y(0.2)-2,TW,2);
    // 창: 폭 1.5m, 1.05~2.75m. 들인 깊이: 위, 왼쪽 깊은 그늘, 아래 창대
    const wx0=x0+(BAY-1.5)/2*mx,ww=1.5*mx,wy1=Y(2.75),wy0=Y(1.05),wh=wy0-wy1;
    g.fillStyle="#e4e0d6";g.fillRect(wx0-3,wy0,ww+6,0.09*my);// 창대
    g.fillStyle="#3c3a36";g.fillRect(wx0,wy1,ww,wh);// 들인 면(측벽)
    const ins=0.12*mx,gx=wx0+ins,gy=wy1+0.14*my,gw=ww-ins*1.6,gh=wh-0.14*my-0.04*my;
    const gd=g.createLinearGradient(0,gy,0,gy+gh);gd.addColorStop(0,"#7f97a3");gd.addColorStop(0.45,"#3f5560");gd.addColorStop(1,"#223038");g.fillStyle=gd;g.fillRect(gx,gy,gw,gh);
    if(rnd()<0.7){g.fillStyle=`rgba(${225+rnd()*25|0},${220+rnd()*20|0},${205+rnd()*15|0},0.8)`;g.fillRect(gx,gy,gw,gh*(0.15+rnd()*0.45));}// 블라인드
    g.fillStyle="rgba(255,255,255,0.16)";g.fillRect(gx+gw*0.12,gy+2,gw*0.18,gh*0.6);
    g.fillStyle="#5b6a66";g.fillRect(gx+gw/2-1.5,gy,3,gh);g.fillRect(gx,gy+gh*0.62,gw,2.5);// 창살
    g.fillStyle="rgba(0,0,0,0.45)";g.fillRect(wx0,wy1,ww,0.14*my);g.fillRect(wx0,wy1,ins,wh);// 깊이 그늘
    g.fillStyle="rgba(255,255,255,0.12)";g.fillRect(wx0+ww-3,wy1,3,wh);
    rm(gx,gy,gw,gh,40,110);
    if(lit)em(gx,gy+gh*0.3,gw,gh*0.7,"#ffd9a0");});
  brick(TILE.BR,true);brick(TILE.BRd,false);
  // 녹색 유리 커튼월 칸: 0.9m 멀리언, 바닥선 0~0.55 불투명 띠, 2.6m 가로대
  const green=(t,lit)=>each(t,(x0,y0,Y)=>{sd=700+t;
    const gd=g.createLinearGradient(x0,y0,x0+TW,y0+TH);gd.addColorStop(0,"#86b8a8");gd.addColorStop(0.5,"#55897a");gd.addColorStop(1,"#3d6a5e");g.fillStyle=gd;g.fillRect(x0,y0,TW,TH);
    g.fillStyle="rgba(210,235,230,0.18)";for(let k=0;k<3;k++)g.fillRect(x0+rnd()*TW,y0,6+rnd()*10,TH);
    rm(x0,y0,TW,TH,30,105);
    g.fillStyle="#58776d";g.fillRect(x0,Y(0.55),TW,0.55*my);rm(x0,Y(0.55),TW,0.55*my,120,60);
    g.fillStyle="#d4ddd8";for(let k=0;k<=4;k++)g.fillRect(x0+k*0.9*mx-2,y0,4,TH);g.fillRect(x0,Y(0.55),TW,3);g.fillRect(x0,Y(2.6),TW,3);g.fillRect(x0,y0,TW,3);
    if(lit)for(let k=0;k<4;k++)if(rnd()<0.7)em(x0+k*0.9*mx+3,Y(3.9),0.9*mx-6,(3.9-0.6)*my,"#e8f0e0");});
  green(TILE.GR,true);green(TILE.GRd,false);
  // 맨 위층 유리 띠: 흰 멀리언 1.2m, 아래 0.5m 흰 띠
  each(TILE.TOP,(x0,y0,Y)=>{const gd=g.createLinearGradient(0,y0,0,y0+TH);gd.addColorStop(0,"#9cb9c0");gd.addColorStop(0.6,"#4e6e72");gd.addColorStop(1,"#3a5558");g.fillStyle=gd;g.fillRect(x0,y0,TW,TH);
    rm(x0,y0,TW,TH,26,110);g.fillStyle="#eeeeea";g.fillRect(x0,Y(0.5),TW,0.5*my);rm(x0,Y(0.5),TW,0.5*my,220,0);
    for(let k=0;k<=3;k++)g.fillRect(x0+k*1.2*mx-3,y0,6,TH);g.fillRect(x0,Y(2.4),TW,3);
    for(let k=0;k<3;k++)em(x0+k*1.2*mx+4,Y(3.8),1.2*mx-8,3.2*my,"#ffe6bd");});
  // 저층 유리 격자: 흰 틀 1.2m × (0.4, 2.2, 4.0)
  const pod=(t,lit)=>each(t,(x0,y0,Y)=>{sd=500+t;const gd=g.createLinearGradient(0,y0,0,y0+TH);gd.addColorStop(0,"#a6c6c3");gd.addColorStop(0.5,"#6a9491");gd.addColorStop(1,"#4b7270");g.fillStyle=gd;g.fillRect(x0,y0,TW,TH);
    for(let k=0;k<8;k++){g.fillStyle=`rgba(${200+rnd()*50|0},${200+rnd()*40|0},${180+rnd()*40|0},${0.08+rnd()*0.12})`;g.fillRect(x0+rnd()*TW,Y(0.6+rnd()*2.6),6+rnd()*20,4+rnd()*10);}
    rm(x0,y0,TW,TH,28,95);g.fillStyle="#f0f1ee";
    for(let k=0;k<=3;k++){g.fillRect(x0+k*1.2*mx-3,y0,6,TH);rm(x0+k*1.2*mx-3,y0,6,TH,200,0);}
    for(const h of [0.4,2.2,3.92]){g.fillRect(x0,Y(h)-3,TW,6);}g.fillStyle="#c9ccc8";g.fillRect(x0,Y(0.4),TW,0.4*my);
    if(lit)for(let k=0;k<3;k++)em(x0+k*1.2*mx+4,Y(3.8),1.2*mx-8,3.3*my,"#fff0d0");});
  pod(TILE.POD,true);pod(TILE.PODd,false);
  // 203동의 긴 외벽은 벽돌 허리벽과 연속창이다. 출입구 기둥에도 같은 벽돌을 쓴다.
  for(const tile of [TILE.SPC_BAND,TILE.SPC_PIER])each(tile,(x,y,Y)=>{
    sd=201;
    g.save();g.beginPath();g.rect(x,y,TW,TH);g.clip();
    g.fillStyle="#9f8270";g.fillRect(x,y,TW,TH);
    const brickH=TH/51,brickW=TW/15.5;
    for(let row=0;row<51;row++)for(let i=-1;i<=16;i++){
      const shade=.94+rnd()*.12;
      g.fillStyle=`rgb(${170*shade|0},${108*shade|0},${84*shade|0})`;
      g.fillRect(x+(i+(row%2)*.5)*brickW,y+row*brickH,brickW-.48,brickH-.52);
    }
    g.restore();
    if(tile===TILE.SPC_PIER)return;
    const top=Y(3.48),h=2.12*my,glass=g.createLinearGradient(0,top,0,top+h);
    glass.addColorStop(0,"#9daeb0");glass.addColorStop(0.42,"#71898a");glass.addColorStop(1,"#38494a");
    g.fillStyle=glass;g.fillRect(x,top,TW,h);rm(x,top,TW,h,42,85);
    g.fillStyle="#384446";
    for(const u of [0,0.5,1])g.fillRect(x+u*(TW-2),top,2,h);
    g.fillRect(x,top,TW,3);g.fillStyle="#b8b7aa";g.fillRect(x,top+h,TW,0.08*my);
    em(x+TW*0.52,top+h*0.14,TW*0.46,h*0.82,"#ffe4b8");
  });
  // Unframed glass used only by the panes of the close mesh. PBR maps and
  // night light are isolated from the brick reveals and the metal profiles.
  for(const tile of [TILE.PANE_LIT,TILE.PANE_DARK])each(tile,(x,y)=>{
    for(const [i,colors] of [["#8aaba2","#435b52"],["#afbbb8","#637a76"]].entries()){
      const at=x+i*TW*.5,gx=g.createLinearGradient(0,y,0,y+TH);
      gx.addColorStop(0,colors[0]);gx.addColorStop(1,colors[1]);
      g.fillStyle=gx;g.fillRect(at,y,TW*.5,TH);
    }
    rm(x,y,TW,TH,142,13);
    if(tile===TILE.PANE_LIT)em(x,y,TW,TH,"#ffe5ba");
  });
  each(TILE.STEEL,(x0,y0)=>{const gd=g.createLinearGradient(x0,y0,x0+TW,y0+TH);gd.addColorStop(0,"#eef0f2");gd.addColorStop(0.5,"#b9bec4");gd.addColorStop(1,"#e2e5e8");g.fillStyle=gd;g.fillRect(x0,y0,TW,TH);rm(x0,y0,TW,TH,55,255);});
  const map=tx(c,true),emi=tx(ce,true),rmt=tx(cr,false);return {map,emi,rmt};}
/* 마감 아틀라스 2 × 2: 0 흰 콘크리트, 1 옥상 회색, 2 옥상 정원, 3 농생대 현관 현수막 */
function trimUV(r,fu,fv){const col=r&1,row=r>>1;return [(col+0.01+fu*0.98)/2,1-(row+1)/2+(0.01+fv*0.98)/2];}
const BANNER_WIDTH=9.8,BANNER_RISE=1,BANNER_LEAN=.28;
const BANNER_ASPECT=BANNER_WIDTH/Math.hypot(BANNER_RISE,BANNER_LEAN);
function trimAtlas(S){const [c,g]=cv(S*2,S);g.scale(2,1);const H=S/2;sd=31;
  g.fillStyle="#eceae4";g.fillRect(0,0,H,H);g.fillStyle="#9c9d99";g.fillRect(H,0,H,H);g.fillStyle="#6c8a46";g.fillRect(0,H,H,H);
  for(let i=0;i<S*S/40;i++){const x=rnd()*S,y=rnd()*S;const v=rnd()<0.5?60:255;g.fillStyle=`rgba(${v},${v},${v},${0.04+rnd()*0.08})`;g.fillRect(x,y,1+rnd()*2,1+rnd()*2);}
  for(let i=0;i<400;i++){g.fillStyle=`rgba(${60+rnd()*60|0},${110+rnd()*60|0},${40+rnd()*30|0},0.5)`;g.beginPath();g.arc(rnd()*H,H+rnd()*H,1+rnd()*4,0,7);g.fill();}
  // The horizontal banner hangs above the set of glazed doors, under the east canopy.
  g.save();g.translate(H,H);g.scale(H,H);
  g.fillStyle="#f5f7f4";g.fillRect(0,0,1,1);
  g.fillStyle="#368c9e";g.beginPath();g.moveTo(0,0);g.lineTo(.055,1);g.lineTo(0,1);g.fill();
  g.fillStyle="#78b1b0";g.beginPath();g.moveTo(.021,0);g.lineTo(.071,1);g.lineTo(.052,1);g.lineTo(0,0);g.fill();
  g.restore();
  g.textBaseline="middle";g.textAlign="left";g.fillStyle="#254c6a";
  const line=(text,u,v,width)=>SignLettering.line(g,text,H*(1+u),H*(1+v),H*width,BANNER_ASPECT);
  g.font=`600 ${H*.46}px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif`;
  g.letterSpacing=(H*.092)+"px";
  line("농업생명과학대학",.18,.40,.54);
  g.letterSpacing="0px";g.font=`italic ${H*.43}px Georgia,serif`;g.fillStyle="#477980";
  line("CALS",.77,.40,.20);
  g.fillStyle="#496770";g.font=`500 ${H*.114}px Arial,sans-serif`;
  line("College of Agriculture and Life Sciences",.18,.68,.55);
  line("Seoul National University",.18,.82,.55);
  const texture=tx(c,true),emblem=new Image();
  emblem.onload=()=>{
    const [stamp,ink]=cv(96,96);ink.drawImage(emblem,0,0,96,96);ink.globalCompositeOperation="source-in";
    ink.fillStyle="#265777";ink.fillRect(0,0,96,96);
    g.drawImage(stamp,H+H*.065,H+H*.13,H*.69/BANNER_ASPECT,H*.69);texture.needsUpdate=true;
  };
  emblem.src="tex/snu-emblem-96.png";
  return texture;}
function paveTex(){const S=256,[c,g]=cv(S,S);sd=77;g.fillStyle="#9c6d5c";g.fillRect(0,0,S,S);// 2m 칸, 벽돌 포장 0.2 × 0.1m 엇갈림
  const pw=S/10,ph=S/20;for(let r=0;r<20;r++)for(let k=-1;k<10;k++){const x=k*pw+(r%2)*pw/2,q=rnd(),kk=0.85+rnd()*0.25;const col=q<0.15?[150,84,66]:q<0.3?[188,118,92]:[170,98,78];
    g.fillStyle=`rgb(${col[0]*kk|0},${col[1]*kk|0},${col[2]*kk|0})`;g.fillRect(x+1,r*ph+1,pw-2,ph-2);}
  for(let i=0;i<1500;i++){const v=rnd()<0.5?40:230;g.fillStyle=`rgba(${v},${v},${v},${0.05+rnd()*0.07})`;g.fillRect(rnd()*S,rnd()*S,1+rnd()*2,1+rnd()*2);}
  return tx(c,true,true);}

/* ───────── 밤 불빛 세기 ───────── */
function nightK(G){
  const daylightFade=G.MATS.brick[1].emissiveIntensity;
  const occupancy=window.NightLights?.level?.("lab")??1;
  return daylightFade*occupancy;
}

/* ───────── 공통 짓기 ───────── */
let G=null,gh=null;
// 상자(마감 재질): 아랫면 중심 q, 바닥 y0, 크기 w×h×d, ry 회전, 마감 칸 r
function box(A,q,y0,w,h,d,ry,r,k){
  BuildingGeometry.boxPanels(A,q,y0,w,h,d,ry,6,quad,n=>{
    return (x,y,z,u,v)=>{
      const t=trimUV(r,u,v);
      return [x,y,z,n[0],n[1],n[2],t[0],t[1],(k||1)*(n[1]>0?1:n[1]<0?0.6:0.9)];
    };
  });
}
// The photographed front of No. 200 alternates square sash windows with
// pairs of deep glazed loggias. No. 203 has continuous strip windows and a
// flush aluminium entrance screen between the brick blades.
function detailedBay(A, a, c, n, y0, tile, shade, seed, floorHeight=FH, singlePane=false, aluminium=false){
  const length=Math.hypot(c[0]-a[0],c[1]-a[1]);
  const axis=[(c[0]-a[0])/length,(c[1]-a[1])/length];
  const square=tile===TILE.BR||tile===TILE.BRd, band=tile===TILE.SPC_BAND;
  const loggia=tile===TILE.LOGGIA;
  const curtain=!(square||band||loggia||tile===TILE.SPC_PIER);
  const lit=[TILE.BR,TILE.GR,TILE.POD,TILE.TOP].includes(tile)||((band||loggia)&&seed>.52);
  const glassTile=lit?TILE.PANE_LIT:TILE.PANE_DARK;
  const darkFrame=square||band||loggia;
  function emit(kind,points,normal){
    const pane=kind==="glass";
    const N=[axis[0]*normal[0]+n[0]*normal[2],normal[1],axis[1]*normal[0]+n[1]*normal[2]];
    const points3=points.map(([u,v,z])=>{
      let t=tileUV(TILE.SPC_PIER,clamp(u/length,0,1),clamp(v/FH,0,1)),tone=shade;
      if(kind==="back"||pane){
        // The glass tile contains shades of glazing only; the projecting sash
        // and head/side reveals cast their own shadows. Vary reflection per bay.
        const offset=square||loggia?0.04:0.55;
        t=tileUV(glassTile,offset+0.36*clamp(u/length,0,1),.05+.9*v/FH);
        tone*=.83+.32*seed;
      }else if(kind==="frame"||kind==="sill"||kind==="trim"||kind==="blind"||curtain&&kind!=="back"){
        t=aluminium?tileUV(TILE.TOP,.17,.06):tileUV(TILE.STEEL,.76,.5);
        if(kind==="frame"&&darkFrame)tone*=.21;
        if(kind==="blind")tone*=.77;
        if(curtain&&kind==="wall")tone*=.78;
      }else if(kind==="reveal")tone*=.78;
      return [a[0]+axis[0]*u+n[0]*z,y0+v*floorHeight/FH,a[1]+axis[1]*u+n[1]*z,...N,...t,tone];
    });
    quad(pane?A.panes:A,...points3);
    if(pane){
      const x0=points[0][0],x1=points[1][0],y0=points[0][1],y1=points[2][1],z=points[0][2];
      // A reading of the room through the glass: the lining and blind sit on
      // different planes. Only the front lite is blended with sky reflection.
      const rear=z-(curtain?1.40:.77);
      front("back",x0,x1,y0,y1,rear);
      for(const [x,sign] of [[x0,1],[x1,-1]])
        emit("back",[[x,y0,z],[x,y1,z],[x,y1,rear],[x,y0,rear]],[sign,0,0]);
      for(const [y,sign] of [[y0,1],[y1,-1]])
        emit("back",[[x0,y,z],[x1,y,z],[x1,y,rear],[x0,y,rear]],[0,sign,0]);
      if(seed>.57){
        const drop=(y1-y0)*(.18+.57*(seed-.57)/.43);
        const blindWidth=curtain&&seed<.84?(x1-x0)*.49:x1-x0-.04;
        front("blind",x0+.02,x0+blindWidth,y1-drop,y1-.015,z-.16);
      }
    }
  }
  const front=(kind,left,right,bottom,top,z=0)=>emit(kind,[[left,bottom,z],[right,bottom,z],[right,top,z],[left,top,z]],[0,0,1]);
  if(tile===TILE.SPC_PIER||length<.70){front("wall",0,length,0,FH);return;}
  const jamb=square?length*.218:loggia?.14:band?.025:.035;
  const opening={left:jamb,right:length-jamb,bottom:square?1.03:band?1.18:loggia?.44:.15,
    top:square?3.10:band?3.59:loggia?3.68:3.93,
    depth:square?.29:band?.27:loggia?1.18:.17,frame:curtain?.073:.060,
    verticals:square||singlePane?[]:[.5],horizontals:square?[.74]:band?[]:[.64],
    sillProjection:square?.095:band?.075:0};
  window.FacadeOpening.surround(emit,length,FH,opening);
  window.FacadeOpening.write(emit,opening);
  if(square||loggia||tile===TILE.TOP){
    // Pale continuous slab nose, especially deep at the open loggias.
    const lip=loggia?.45:.105, h=loggia?.23:.12;
    front("trim",0,length,0,h,lip);
    emit("trim",[[0,h,0],[0,h,lip],[length,h,lip],[length,h,0]],[0,1,0]);
    emit("trim",[[0,0,lip],[0,0,0],[length,0,0],[length,0,lip]],[0,-1,0]);
  }
}


/* 벽: 다각형 P(월드)의 변마다 칸(약 3.6m) × 층 쪼개기. 칸 아래는 칸 양 끝 지면 - 0.6m 까지만(땅에 묻힌 부분 생략, 뜨지 않음)
   opt: {Y0, f0(변)->시작 층, f1 끝 층(포함 안 함), tile(e,mid,f)->아틀라스 칸 또는 -1(건너뜀)} */
function walls(A,P,opt){let n=0;const floorHeight=opt.floorHeight||FH;
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.3)continue;const nn=outN(a,c,P);
    const nb=opt.bays?opt.bays(i,L):Math.max(1,Math.round(L/BAY));const e={a,c,L,n:nn,i};const f0=opt.f0(e);
    for(let k=0;k<nb;k++){const t0=k/nb,t1=(k+1)/nb;const pa=[a[0]+(c[0]-a[0])*t0,a[1]+(c[1]-a[1])*t0],pc=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
      const md=[(pa[0]+pc[0])/2,(pa[1]+pc[1])/2];const ga=gh(pa[0]+nn[0]*0.8,pa[1]+nn[1]*0.8),gc=gh(pc[0]+nn[0]*0.8,pc[1]+nn[1]*0.8);
      for(let f=f0;f<opt.f1;f++){const y0=opt.Y0+f*floorHeight,y1=y0+floorHeight;const ba=Math.max(y0,ga-0.6),bc=Math.max(y0,gc-0.6);if(ba>=y1-0.02&&bc>=y1-0.02)continue;
        const tl=opt.tile(e,md,f,k,nb);if(tl<0)continue;
        const shade=(opt.k||1)*(0.86+0.14*Math.abs(nn[0]))*(f<=0?0.9:1);
        const single=opt.singlePane?.(i)??false;
        const V=(p,y)=>{const u=p===pa?0:1;const uv=tileUV(tl===TILE.LOGGIA?TILE.GRd:tl,single ? .04+.42*u : u,clamp((y-y0)/floorHeight,0,1));return [p[0],y,p[1],nn[0],0,nn[1],uv[0],uv[1],shade*clamp(0.72+0.28*(y-Math.min(ga,gc))/3,0.72,1)];};
        quad(A.far,V(pa,Math.min(ba,y1)),V(pc,Math.min(bc,y1)),V(pc,y1),V(pa,y1));
        A.windowJobs.push([pa,pc,nn,y0,tl,shade,hash(i+7,k+2,f+20),floorHeight,single,opt.aluminium]);n++;}}}
  return n;}
// 처마(흰 테두리): 다각형 바깥으로 d 내민 판 y0~y1, 안쪽은 옥상(yr)까지 파라펫
function eaveRing(A,P,d,y0,y1,yr){const Q=offsetPoly(P,d);
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const a=P[i],c=P[j],qa=Q[i],qc=Q[j];const no=outN(a,c,P);
    const TV=(p,y,nx,ny,nz,fu,fv,k)=>{const t=trimUV(0,fu,fv);return [p[0],y,p[1],nx,ny,nz,t[0],t[1],k];};
    quad(A,TV(qa,y0,no[0],0,no[1],0,0,0.95),TV(qc,y0,no[0],0,no[1],1,0,0.95),TV(qc,y1,no[0],0,no[1],1,1,0.95),TV(qa,y1,no[0],0,no[1],0,1,0.95));// 바깥 면
    quad(A,TV(a,y1,0,1,0,0,0,1),TV(c,y1,0,1,0,1,0,1),TV(qc,y1,0,1,0,1,1,1),TV(qa,y1,0,1,0,0,1,1));// 윗면(벽 선까지)
    quad(A,TV(a,y0,0,-1,0,0,0,0.6),TV(qa,y0,0,-1,0,0,1,0.6),TV(qc,y0,0,-1,0,1,1,0.6),TV(c,y0,0,-1,0,1,0,0.6));// 밑면
    if(yr<y1-0.05){const ii=offsetPoly(P,-0.35);quad(A,TV(ii[i],yr,-no[0],0,-no[1],0,0,0.78),TV(ii[j],yr,-no[0],0,-no[1],1,0,0.78),TV(ii[j],y1,-no[0],0,-no[1],1,1,0.78),TV(ii[i],y1,-no[0],0,-no[1],0,1,0.78));
      quad(A,TV(ii[i],y1,0,1,0,0,0,1),TV(ii[j],y1,0,1,0,1,0,1),TV(c,y1,0,1,0,1,1,1),TV(a,y1,0,1,0,0,1,1));}}}
function roof(A,P,y,r,k,normalY=1){const ix=T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[]);
  for(const [i,j,l] of ix){const V=v=>{const t=trimUV(r,((v[0]%8)+8)%8/8,((v[1]%8)+8)%8/8);return [v[0],y,v[1],0,normalY,0,t[0],t[1],k||0.9];};tri(A,V(P[i]),V(P[j]),V(P[l]));}}
function calsBanner(A,baseY){
  const vertex=(v,y,u,t)=>{const p=W(2.72+BANNER_LEAN*(1-t),v);
    return [p[0],baseY+y,p[1],UX,0,UZ,...trimUV(3,u,t),1];};
  quad(A,vertex(50.9,3.25,0,0),vertex(50.9-BANNER_WIDTH,3.25,1,0),vertex(50.9-BANNER_WIDTH,3.25+BANNER_RISE,1,1),vertex(50.9,3.25+BANNER_RISE,0,1));
}

// The white 203 above the entrance is three raised metal characters mounted directly on brick.
function spcNumber(A,center,n,baseY){
  const two=new T.Shape();
  two.moveTo(.02,.03);two.lineTo(.02,.19);two.lineTo(.31,.48);
  two.quadraticCurveTo(.55,.69,.48,.79);two.quadraticCurveTo(.4,.94,.17,.78);
  two.lineTo(.035,.92);two.quadraticCurveTo(.34,1.14,.57,.97);
  two.quadraticCurveTo(.85,.75,.57,.44);two.lineTo(.31,.19);two.lineTo(.69,.19);two.lineTo(.69,.03);two.closePath();
  const zero=new T.Shape();zero.absellipse(.35,.52,.34,.50,0,Math.PI*2,false);
  const opening=new T.Path();opening.absellipse(.35,.52,.145,.315,0,Math.PI*2,true);zero.holes.push(opening);
  const three=new T.Shape();three.moveTo(.03,.91);three.quadraticCurveTo(.35,1.15,.59,.96);
  three.quadraticCurveTo(.81,.77,.57,.54);three.quadraticCurveTo(.87,.36,.63,.12);
  three.quadraticCurveTo(.40,-.07,.02,.11);three.lineTo(.11,.29);
  three.quadraticCurveTo(.45,.13,.52,.30);three.quadraticCurveTo(.58,.48,.24,.46);
  three.lineTo(.24,.62);three.quadraticCurveTo(.58,.60,.51,.78);
  three.quadraticCurveTo(.44,.91,.13,.77);three.closePath();
  const scale=.72,uv=trimUV(0,.42,.4);
  [two,zero,three].forEach((shape,i)=>{
    const geo=new T.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1,curveSegments:8});
    const pos=geo.attributes.position,norm=geo.attributes.normal,face=[];
    for(let j=0;j<pos.count;j++){
      const dx=(i*.79+pos.getX(j)-1.13)*scale,dy=pos.getY(j)*scale,dz=pos.getZ(j)*scale;
      const h=norm.getZ(j);
      face.push([center[0]+n[1]*dx+n[0]*dz,baseY+dy,center[1]-n[0]*dx+n[1]*dz,
        n[1]*norm.getX(j)+n[0]*h,norm.getY(j),-n[0]*norm.getX(j)+n[1]*h,...uv,h>.8?1.0:.56]);
      if(face.length===3){tri(A,...face);face.length=0;}
    }
    geo.dispose();
  });
}

// Record only the heights of the quads that were built. The street kit can
// fit its feet without reading the whole mesh back from the GPU.
function spcPaving(origin,right,first,width){
  const cols=Math.ceil((width-1-first)/1.6),rows=Math.ceil(22/1.6);
  const heights=new Float32Array(4*cols*rows).fill(NaN);
  return {
    put(u,d,p){
      const k=(Math.round((d-1)/1.6)*cols+Math.round((u-first)/1.6))*4;
      for(let j=0;j<4;j++)heights[k+j]=p[j][1];
    },
    at(x,z){
      const a=x-origin[0],b=z-origin[1];
      const u=(a*right[0]+b*right[1]-first)/1.6,v=(b*right[0]-a*right[1]-1)/1.6;
      const i=Math.floor(u),j=Math.floor(v);
      if(i<0||j<0||i>=cols||j>=rows)return null;
      const k=4*(i+cols*j),h=heights[k],s=u-i,t=v-j;
      if(!Number.isFinite(h))return null;
      // BuildingGeometry.quad splits along the first-to-third diagonal.
      return h*(1-Math.max(s,t))+heights[k+2]*Math.min(s,t)+heights[k+(s>t?1:3)]*Math.abs(s-t);
    }
  };
}

// Metres from the southeast OSM corner: u runs north across the entrance, d east towards the plaza.
// The aerial separates the 16.4 m entrance roof from the 33.9 m long southern laboratory wing.
function buildSpc(F,Tm,P,Y,lowest,apron){
  const origin=P[3],end=P[5],width=Math.hypot(end[0]-origin[0],end[1]-origin[1]);
  const right=[(end[0]-origin[0])/width,(end[1]-origin[1])/width],n=[-right[1],right[0]],ry=Math.atan2(right[1],right[0]);
  const at=(u,d)=>[origin[0]+right[0]*u+n[0]*d,origin[1]+right[1]*u+n[1]*d];
  const block=(left,right,back,front)=>[at(left,back),at(right,back),at(right,front),at(left,front)];
  const slab=(left,right,back,front,y,h,material,tone)=>box(Tm,at((left+right)/2,(back+front)/2),y,right-left,h,front-back,ry,material,tone);
  let count=0;
  const wall=(poly,options)=>{count+=walls(F,poly,options);};

  const south=1.95,north=23.35,lobbyLeft=4.75,lobbyRight=21.15,labFace=-5.35,joint=-39.25;
  const lab=[at(south,labFace),at(lobbyLeft,labFace),at(lobbyRight,labFace),at(north,labFace),at(north,joint),at(south,joint)];
  const soffit=Y+4.15,labFloor=4.85,parapet=soffit+3*labFloor,labRoof=parapet+.65;
  // Three ribbons turn around the glass corner. The narrow return has one large pane on each level.
  const labTile=e=>e.i===1||e.i===4?-1:TILE.SPC_BAND;
  wall(lab,{Y0:soffit,f0:()=>0,f1:3,floorHeight:labFloor,tile:labTile,singlePane:i=>i===0||i===2});
  wall(lab,{Y0:parapet,f0:()=>0,f1:1,floorHeight:.65,tile:e=>labTile(e)<0?-1:TILE.SPC_PIER});
  roof(Tm,lab,soffit,0,.71,-1);
  for(let j=0;j<3;j++){
    const head=soffit+(j+3.59/FH)*labFloor;
    eaveRing(Tm,lab,.18,head,head+.17,head+.17);
  }
  eaveRing(Tm,lab,.085,labRoof,labRoof+.09,labRoof+.09);roof(Tm,lab,labRoof,1,.84);
  // The east end sits over recessed glazing. Farther west the covered ground floor opens towards the court.
  const ground=[at(south+1.18,labFace-1.15),at(north,labFace-1.15),at(north,joint),at(south+9.2,joint),
    at(south+9.2,-24.5),at(south+1.18,-24.5)];
  wall(ground,{Y0:Y,f0:()=>lowest,f1:1,floorHeight:soffit-Y,tile:()=>TILE.PODd});
  slab(south+.32,south+.72,joint,joint+.42,Y-FH,soffit-Y+FH,0,.81);
  const west=block(.25,22.5,-70.7,joint);
  wall(west,{Y0:Y,f0:()=>lowest,f1:5,tile:(e,m,f)=>e.i===3&&f>=0?-1:f<0?TILE.PODd:TILE.SPC_BAND});
  // South parking-lane panorama: a grey panel and dark recessed ribbon on
  // the west wing meet the brick classroom bays at the vertical return.
  const matte=(u,d,y,a,h,depth,shade)=>box(Tm,at(u,d),y,depth,h,a,ry,0,shade);
  for(let f=0;f<5;f++){
    const floor=Y+f*FH,bottom=floor+FH*.39,top=floor+FH-.26;
    const bays=9,span=(-39.25+70.7)/bays;
    for(let k=0;k<bays;k++){
      const d=-70.7+(k+.5)*span;
      matte(.20,d,floor,span-.02,bottom-floor,.18,.71+(k%3)*.025);
      matte(.20,d,top,span-.02,floor+FH-top,.18,.73);
      matte(.29,d-span*.5,bottom,.084,top-bottom,.26,.64);
      const glass=(v,y,u,uv)=>{const p=at(.46,v);return [p[0],y,p[1],-right[0],0,-right[1],...tileUV(TILE.PANE_DARK,u,uv),.91];};
      const pane=[glass(d-span/2,bottom,0,0),glass(d+span/2,bottom,1,0),glass(d+span/2,top,1,1),glass(d-span/2,top,0,1)];
      quad(F.panes,...pane);quad(F.far,...pane);
      matte(.71,d,bottom,span,top-bottom,.08,.18);
      matte(.41,d,bottom+(top-bottom)*.75,span,.06,.08,.58);
      matte(.41,d,bottom,.055,top-bottom,.09,.63);
    }
  }
  const westRoof=Y+5*FH;
  eaveRing(Tm,west,.14,westRoof,westRoof+.22,westRoof+.12);roof(Tm,west,westRoof+.12,1,.88);
  slab(8,14,-58,-50,westRoof+.12,1.82,0,1);

  const lobbyFloor=4.8,glassTop=Y+4*lobbyFloor,roofLine=Y+22.2,front=-.45,rear=-8.85;
  const doorGlass=front+.76,centerLeft=14.05,centerRight=16.18;
  const glazing=(poly,base,first,levels,height)=>wall(poly,{Y0:base,f0:()=>first,f1:levels,floorHeight:height,aluminium:true,
    bays:(i,length)=>Math.max(1,Math.round(length/3)),tile:(e,m,f,k)=>e.i===0?-1:k%4===1?TILE.POD:TILE.PODd});
  // The broad screen wraps past the face of the brick. Its terrace is open beneath the slats;
  // the narrow northern screen rises to the underside of the solid roof.
  glazing(block(lobbyLeft+.40,centerLeft,front,doorGlass),Y,lowest,4,lobbyFloor);
  const northGlass=block(centerRight,lobbyRight,labFace,front);
  glazing(northGlass,Y,lowest,4,lobbyFloor);
  glazing(northGlass,glassTop,0,1,roofLine-.18-glassTop);
  slab(lobbyLeft+.40,centerLeft,rear,doorGlass+.06,glassTop,.15,1,.87);
  const terraceBack=block(lobbyLeft+.4,centerLeft,rear,rear+.26);
  wall(terraceBack,{Y0:glassTop,f0:()=>0,f1:1,floorHeight:roofLine-glassTop-.18,tile:e=>e.i===2?TILE.SPC_PIER:-1});
  slab(10.9,11.9,rear+.23,rear+.30,glassTop+.16,2.06,1,.58);
  const blades=[[lobbyLeft,lobbyLeft+.40],[centerLeft,centerRight]];
  for(const [left,right] of blades){
    const blade=block(left,right,rear,-.32);
    wall(blade,{Y0:Y,f0:()=>lowest,f1:4,floorHeight:lobbyFloor,tile:()=>TILE.SPC_PIER});
    wall(blade,{Y0:glassTop,f0:()=>0,f1:1,floorHeight:roofLine-glassTop-.18,tile:()=>TILE.SPC_PIER});
  }
  // Open slats cover the terrace above the broad left glass bay. The northern bay has a solid roof.
  const eaveLeft=lobbyLeft-.17,eaveRight=lobbyRight+.17;
  slab(centerLeft,eaveRight,rear-.18,.05,roofLine-.18,.18,0,.89);
  for(const d of [rear-.18,-.15])slab(eaveLeft,centerLeft,d,d+.2,roofLine-.18,.18,0,.89);
  for(let u=eaveLeft;u<centerLeft;u+=.22){
    const start=Tm.c.length;
    slab(u,u+.095,rear-.12,0,roofLine-.23,.16,0,1);
    for(let j=start;j<Tm.c.length;j+=3){Tm.c[j]*=.61;Tm.c[j+1]*=.34;Tm.c[j+2]*=.16;}
  }
  // Keep the plaza entrance at its established position within the glazing.
  const door=.34*width,base=gh(...at(door,0));
  const awning=base+3.12;
  for(let i=0;i<=6;i++){
    const u=door-2.85+.95*i;
    slab(u-.04,u+.04,doorGlass,2.24,awning-.10,.10,0,.95);
    if(i<6)roof(F.panes,block(u,u+.95,doorGlass,2.24),awning,0,.88);
  }
  slab(door-2.89,door+2.89,2.18,2.25,awning-.08,.08,0,.96);
  for(const s of [-2.45,0,2.45])box(Tm,at(door+s,doorGlass+.03),base-.14,.09,3.26,.09,ry,0,.92);
  for(const dx of [-1.42,1.42])box(Tm,at(door+dx,doorGlass+.11),base+.80,.045,.50,.13,ry,1,.78);
  slab(door-2.57,door+2.57,doorGlass-.02,doorGlass+.65,base+.02,.09,1,.76);
  spcNumber(Tm,at((centerLeft+centerRight)/2,-.29),n,roofLine-1.04);
  // East approach. Metal bicycle stands run down the south side of the
  // brick path and turn along the road edge; leave the central entrance axis clear.
  for(const d of [5.2,6.5,7.8,9.1,10.4,11.7,13.0,14.3,15.6,16.9]){
    const u=lobbyLeft-2.35,p=at(u,d),y=window.Roads?.surfaceH?.(...p)??gh(...p);
    for(const offset of [-.49,.49])box(Tm,at(u+offset,d),y+.05,.064,.78,.065,ry,1,.83);
    box(Tm,p,y+.79,1.02,.067,.065,ry,1,.83);
  }
  // East plaza. The brick paving reaches the roadside kerb with a grey
  // stone strip along the approach axis. Both follow the playable ground.
  const paving=spcPaving(origin,right,lobbyLeft-4,width);
  for(let u=lobbyLeft-4;u<width-1;u+=1.6)for(let d=1;d<23;d+=1.6){
    const test=at(u+.8,d+.8);if(window.Roads?.isRoad?.(...test)||G.buildingAt?.(...test))continue;
    const grey=Math.abs(u-door)<1.42;
    const pts=[[u,d],[u+1.6,d],[u+1.6,d+1.6],[u,d+1.6]].map(([s,t],i)=>{
      const q=at(s,t),h=window.Roads?.surfaceH?.(...q)??gh(...q);
      return [q[0],h+.083,q[1],0,1,0,...(grey?trimUV(0,i===1||i===2?1:0,i>=2?1:0):[s/2,t/2]),grey?.59:.92];
    });
    quad(grey?Tm:apron,...pts);
    paving.put(u,d,pts);
  }
  API.spcPavingAt=paving.at;
  return count;
}
// 초승달 조형물: 바깥 반지름 2.4m 원호, 두께는 가운데 0.85m → 끝 0.06m, 앞뒤 두께 0.35m. 마천석 좌대 위
function crescent(F,Tm,c,ry,yb){const R0=2.4,DZ=0.35,N=40,a0=0.62,a1=2*Math.PI-0.62;box(Tm,c,yb-0.4,1.6,1.4,0.9,ry,1,0.55);
  const cy=yb+1.0+R0,cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[c[0]+lx*cs-lz*sn,cy+ly,c[1]+lx*sn+lz*cs];const Nw=(lx,ly,lz)=>[lx*cs-lz*sn,ly,lx*sn+lz*cs];
  const st=TILE.STEEL;const V=(p,n,fu,fv)=>{const t=tileUV(st,fu,fv);return [p[0],p[1],p[2],n[0],n[1],n[2],t[0],t[1],1];};
  const pts=[];for(let i=0;i<=N;i++){const s=i/N,a=a0+(a1-a0)*s;const w=0.06+0.79*Math.sin(s*Math.PI);const ca=Math.cos(a+Math.PI),sa=Math.sin(a+Math.PI);pts.push({o:[ca*R0,sa*R0],i:[ca*(R0-w),sa*(R0-w)],ca,sa,s});}
  for(let i=0;i<N;i++){const p=pts[i],q=pts[i+1];
    for(const z of [DZ/2,-DZ/2]){const n=Nw(0,0,Math.sign(z));quad(F,V(P(p.o[0],p.o[1],z),n,p.s,1),V(P(q.o[0],q.o[1],z),n,q.s,1),V(P(q.i[0],q.i[1],z),n,q.s,0),V(P(p.i[0],p.i[1],z),n,p.s,0));}
    const no=Nw(p.ca,p.sa,0),ni=Nw(-p.ca,-p.sa,0);
    quad(F,V(P(p.o[0],p.o[1],DZ/2),no,p.s,1),V(P(q.o[0],q.o[1],DZ/2),no,q.s,1),V(P(q.o[0],q.o[1],-DZ/2),no,q.s,0),V(P(p.o[0],p.o[1],-DZ/2),no,p.s,0));
    quad(F,V(P(p.i[0],p.i[1],DZ/2),ni,p.s,1),V(P(q.i[0],q.i[1],DZ/2),ni,q.s,1),V(P(q.i[0],q.i[1],-DZ/2),ni,q.s,0),V(P(p.i[0],p.i[1],-DZ/2),ni,p.s,0));}
}

function useMesh(b,geo,mats){if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=mats;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.b200=1;m.updateMatrixWorld(true);return m;}

/* ───────── 200동 ───────── */
function build(){
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const b=G.BYDONG&&G.BYDONG.get("200")||G.B.find(o=>o.dong==="200");if(!b){console.warn("[B200] 200동 없음");return;}
  const OUT=OUT_UV.map(q=>W(...q));
  const wing=(u0,u1,v0,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(q=>W(...q));
  const bars=WING_SPANS.map(([v0,v1])=>wing(-52,-7.5,v0,v1));
  const ends=WING_SPANS.map(([v0,v1],i)=>wing(i?-66.4:-67.6,-52,v0,v1));
  const entryFoot=W(3.5,46),YF1=Math.max(gh(...entryFoot),G.hAt(...entryFoot))+.10;// 북동 모서리보다 높은 주출입구 보도에서 1층을 센다.
  let gmin=1e9;for(const v of OUT)gmin=Math.min(gmin,gh(v[0],v[1]));
  const FMIN=-Math.max(0,Math.ceil((YF1-(gmin-0.6))/FH-0.02));
  const YPOD=YF1+PODF*FH,YTOP=YF1+NF*FH;
  const F=Acc(),Tm=Acc();F.far=Acc();F.panes=Acc();F.windowJobs=[];// 0 외벽 아틀라스, 1 흰 마감
  const lit=(f,k,i)=>hash(f+20,k,i)<0.55;
  const pane=(f,k,edge)=>lit(f,k,edge)?TILE.GR:TILE.GRd;
  const towTile=(e,md,f,k,nb)=>{
    if(f<0)return TILE.PODd;
    if(f===NF-1)return TILE.TOP;
    if(e.i===0||e.i===2){
      const bay=e.i===0?k:nb-1-k;
      if(bay<4||(bay>=8&&bay<10))return TILE.LOGGIA;
    }else if(k===0||k===nb-1||k===Math.floor(nb/2))return pane(f,k,e.i);
    return lit(f,k,e.i)?TILE.BR:TILE.BRd;
  };
  const masses=[...bars,...ends];
  const onTower=(md,n)=>{
    const q=[md[0]-n[0]*.18,md[1]-n[1]*.18];
    return masses.some(poly=>pip(...q,poly));
  };
  let nWall=0;
  for(let i=0;i<bars.length;i++){
    // The narrower west end stops below the roof level and has a glazed stair bay.
    const lowerLevels=NF-1;
    nWall+=walls(F,bars[i],{Y0:YF1,f0:e=>e.i===3?lowerLevels:FMIN,f1:NF,
      bays:(edge,L)=>edge===0||edge===2?18:Math.max(1,Math.round(L/BAY)),tile:towTile});
    nWall+=walls(F,ends[i],{Y0:YF1,f0:()=>FMIN,f1:lowerLevels,
      tile:(e,md,f,k)=>e.i===1?-1:e.i===3||f===lowerLevels-1?pane(f,k,e.i):lit(f,k,e.i)?TILE.BR:TILE.BRd});
  }
  // 외곽선을 판상 동 꼭짓점에서 쪼갬(칸 경계가 판상 동 모서리와 맞게)
  const OUTS=[];for(let i=0;i<OUT.length;i++){const a=OUT[i],c=OUT[(i+1)%OUT.length];OUTS.push(a);
    const cut=masses.flat().filter(t=>segDist(t[0],t[1],a,c)<0.05&&Math.hypot(t[0]-a[0],t[1]-a[1])>0.3&&Math.hypot(t[0]-c[0],t[1]-c[1])>0.3).sort((p,q)=>Math.hypot(p[0]-a[0],p[1]-a[1])-Math.hypot(q[0]-a[0],q[1]-a[1]));
    for(let j=0;j<cut.length;j++){
      if(!j||Math.hypot(cut[j][0]-cut[j-1][0],cut[j][1]-cut[j-1][1])>.05)OUTS.push(cut[j]);
    }
  }
  nWall+=walls(F,OUTS,{Y0:YF1,f0:()=>FMIN,f1:PODF,tile:(e,md,f,k)=>onTower(md,e.n)?-1:(lit(f,k,e.i+40)?TILE.POD:TILE.PODd)});
  /* 저층 처마 캐노피(흰 테두리 평지붕): 판상 동과 겹치지 않는 변만, 바깥으로 1.4m, 두께 0.85m. 지붕 = 외곽선 전체(판상 동 안은 가려짐) */
  for(let i=0;i<OUTS.length;i++){const a=OUTS[i],c=OUTS[(i+1)%OUTS.length];const n=outN(a,c,OUTS);const md=mid(a,c,[0,0],0);if(onTower(md,n))continue;
    const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);const d=1.4;
    box(Tm,[md[0]+n[0]*(d/2-0.05),md[1]+n[1]*(d/2-0.05)],YPOD,L+d*2-0.1,0.85,d+0.1,ry,0,1);}
  roof(Tm,OUT,YPOD+0.3,1,0.85);
  // The court between bars has a circular paved bed and two narrow planted strips.
  const ryU=Math.atan2(UZ,UX);
  const oval=(ru,rv)=>Array.from({length:40},(_,i)=>W(-16+ru*Math.cos(i*Math.PI/20),47.5+rv*Math.sin(i*Math.PI/20)));
  roof(Tm,oval(8.1,6.2),YPOD+.36,0,.87);roof(Tm,oval(3.4,2.65),YPOD+.39,2,.84);
  for(const u of [-39,-36.5])box(Tm,W(u,47.5),YPOD+.31,.85,.19,24,ryU,2,.81);
  // 1층 입구 캐노피(동쪽, 큰길) + 기둥 2개
  {const canopy=W(1.36,46);box(Tm,canopy,YF1+4.25,2.72,.19,11,ryU,0,.92);
    for(const dv of [-5.15,5.15]){
      const p=W(2.43,46+dv);box(Tm,p,YF1+.78,.12,3.48,.12,ryU,1,.94);
    }
    const step=YF1+.89,head=YF1+3.20;
    for(let j=0;j<6;j++){
      const v0=41.4+j*1.53,v1=v0+1.53;
      const glass=(v,y,u,t)=>{const p=W(1.0,v);return [p[0],y,p[1],UX,0,UZ,...tileUV(TILE.PANE_DARK,u,t),.90];};
      quad(F.panes,glass(v1,step,0,0),glass(v0,step,.48,0),glass(v0,head,.48,.96),glass(v1,head,0,.96));
      box(Tm,W(1.045,v0),step,.11,head-step,.068,ryU,1,.75);
      if(j%3!==0)box(Tm,W(1.12,v0+.16),step+.77,.065,.42,.029,ryU,0,.89);
    }
    box(Tm,W(1.05,50.58),step,.11,head-step,.068,ryU,1,.75);
    box(Tm,W(1.05,46),head-.1,.12,.12,9.26,ryU,1,.83);
    box(Tm,W(1.05,46),step-.06,.28,.07,9.26,ryU,1,.78);
  }
  // The road-facing lobby has a continuous metal-and-glass band, a broad
  // stair landing and a shallow entrance canopy between the two research bars.
  const front=0.02;
  for(let i=0;i<32;i++){
    const v=(i+.5)*93.7/32;
    box(Tm,W(front,v),YF1+.14,.19,PODF*FH-.14,.083,ryU,0,.78);
  }
  for(const h of [2.65,4.02,6.62])
    box(Tm,W(front,46.85),YF1+h,.26,.115,93.7,ryU,0,.82);
  for(let n=0;n<7;n++){
    const u=1.20+n*.38,top=YF1+.89-.14*n;
    box(Tm,W(u,46),top-.20,.40,.20,15.6,ryU,1,.90);
  }
  // 로드뷰에서 현관 계단 앞은 회색 화강석이고, 왼쪽에는 돌로 두른 식재대가 있다.
  for(let row=0;row<6;row++)for(let col=0;col<18;col++){
    const u=3.5+row*.76,v=36.1+col*1.13,shade=.74+.12*hash(row,col,200);
    const pave=(u,v)=>{const p=W(u,v);return [p[0],Math.max(gh(...p),G.hAt(...p),window.Roads?.surfaceH?.(...p)??-Infinity)+.095,p[1],0,1,0,...trimUV(0,.5,.5),shade];};
    const c=W(u+.38,v+.56);if(window.Roads?.isRoad?.(...c))continue;
    quad(Tm,pave(u,v),pave(u,v+1.13),pave(u+.76,v+1.13),pave(u+.76,v));
  }
  const planter=W(2.55,55.35),planterY=Math.max(gh(...planter),G.hAt(...planter));
  for(const v of [54.05,56.65])box(Tm,W(2.55,v),planterY-.08,4.1,.94,.16,ryU,1,.72);
  for(const u of [.58,4.52])box(Tm,W(u,55.35),planterY-.08,.16,.94,2.60,ryU,1,.72);
  box(Tm,planter,planterY+.55,3.80,.09,2.43,ryU,1,.49);
  if(window.Roads&&Roads.lift){
    const previousLift=Roads.lift,center=W(2.34,46);
    Roads.lift=function(x,z){
      const base=previousLift.call(this,x,z);
      if(!b.mesh.visible||b.collapsed||b.ch||Math.abs(x-center[0])>9||Math.abs(z-center[1])>9)return base;
      const [u,v]=L2U(x,z);
      if(Math.abs(v-46)>7.8||u<1.00||u>3.68)return base;
      const tread=clamp(Math.floor((u-1.00)/.38),0,6);
      return Math.max(base,YF1+.89-.14*tread-G.hAt(x,z));
    };
  }
  /* 판상 동 꼭대기: 흰 테두리 처마, 옥상, 펜트하우스(엘리베이터, 계단실, 설비) */
  for(let i=0;i<bars.length;i++){
    const [v0,v1]=WING_SPANS[i],vc=(v0+v1)/2,stepTop=YTOP-FH;
    eaveRing(Tm,bars[i],EAVE,YTOP,YTOP+.9,YTOP+.25);roof(Tm,bars[i],YTOP+.25,1,.82);
    eaveRing(Tm,ends[i],.38,stepTop,stepTop+.64,stepTop+.12);roof(Tm,ends[i],stepTop+.12,1,.74);
    // Each photographed roof has two parallel plant runs and a transverse service housing.
    if(window.RoofKit?.own("200"))continue;// 설비동, 덕트, 실외기는 kit-roof.js
    for(const dv of [-7.1,5.3]){
      for(const u of [-39,-18]){
        const y=YTOP+.26,v=vc+dv;
        box(Tm,W(u,v),y,17.2,3.65,4.6,ryU,1,.83);
        box(Tm,W(u,v),y+3.65,17.5,.16,4.9,ryU,0,.88);
        for(let n=0;n<7;n++)box(Tm,W(u-6+n*2.0,v-2.38),y+.55,1.27,2.48,.12,ryU,1,.55);
      }
    }
    box(Tm,W(-41,vc),YTOP+.25,7.2,4.60,6.5,ryU,0,.97);
    for(const u of [-62,-59,-56])box(Tm,W(u,vc+5),stepTop+.16,1.4,.95,3.65,ryU,0,.81);
  }
  calsBanner(Tm,YF1);
  /* 길가 초승달 조형물: 1동 북동 모서리 앞 인도(차도면 남쪽으로 비킴) */
  const isRoad=(x,z)=>{try{return !!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z));}catch(e){return false;}};
  let sv=5;while(sv<20){const p=W(4.2,sv);if(!isRoad(p[0],p[1])&&!isRoad(p[0]+UX*1.5,p[1]+UZ*1.5))break;sv+=1;}
  const sc=W(4.2,sv);const sculpture=Acc();crescent(sculpture,Tm,sc,ryU+0.35,gh(sc[0],sc[1])+0.05);
  /* 자전거 거치대: 캐노피 남쪽 앞, 1.1m 간격 역U자 */
  let nBike=0;for(let k=0;k<12;k++){const p=W(4.6,57+k*1.1);if(isRoad(p[0],p[1]))continue;const g0=gh(p[0],p[1]);
    box(Tm,W(4.6,57+k*1.1-0.3),g0,0.05,0.85,0.05,ryU,1,0.7);box(Tm,W(4.6,57+k*1.1+0.3),g0,0.05,0.85,0.05,ryU,1,0.7);box(Tm,p,g0+0.8,0.05,0.05,0.65,ryU,1,0.7);nBike++;}
  /* 재질 */
  const S=MOBILE?512:1024;const fa=facadeAtlas(S);
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const MF=new T.MeshStandardMaterial({color:"#ffffff",map:fa.map,roughness:1,metalness:1,roughnessMap:fa.rmt,metalnessMap:fa.rmt,vertexColors:true,emissive:0xffffff,emissiveMap:fa.emi,emissiveIntensity:0,envMapIntensity:0.9});
  if(env())MF.envMap=env();
  const glazing=new T.MeshStandardMaterial({color:0xa9c0bd,roughness:.19,metalness:.20,
    transparent:true,opacity:.28,depthWrite:false,envMap:env(),envMapIntensity:.65});
  const MT=new T.MeshLambertMaterial({color:"#ffffff",map:trimAtlas(MOBILE?512:1024),vertexColors:true});
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){MF.envMap=glazing.envMap=em;MF.needsUpdate=glazing.needsUpdate=true;}});
  function installWindows(b,F,Tm,decoration,center,range){
    const far=toGeo(decoration?[[Tm,1],[decoration,0],[F.far,0]]:[[Tm,1],[F.far,0]]);
    if(decoration){far.groups[1].count+=far.groups.pop().count;}
    const permanent=Tm.indices.length+(decoration?.indices.length||0);
    const m=useMesh(b,far,[MF,MT,glazing]);
    F.far=null;
    function* windows(){
      for(const args of F.windowJobs){detailedBay(F,...args);yield;}
      F.windowJobs.length=0;
      const geo=toGeo([[F,0],[F.panes,2]]);
      F=null;return geo;
    }
    const update=FacadeOpening.streamFacade(b,far,permanent,range,
      ()=>Math.hypot(G.camera.position.x-center[0],G.camera.position.z-center[1]),windows,
      count=>{API.stats["b"+b.dong].tris=count;});
    return {m,update};
  }
  const CC=W(-34,47);
  const {m,update:update200}=installWindows(b,F,Tm,sculpture,CC,MOBILE?185:320);
  b.fl=NF;b.h=40.85;b.ground=gmin;b.top=YF1+b.h;b.H=b.top-gmin;if(b.labelS)b.labelS.position.y=b.top+5;
  API.stats.b200={YF1:+YF1.toFixed(2),lower:-FMIN,top:+b.top.toFixed(2),walls:nWall,bikes:nBike,sculpture:sv,tris:m.geometry.index.count/3};

  /* ───────── 203동: 붉은 벽돌 + 모서리 유리 커튼월, 지상 5층, 흰 처마 ───────── */
  const apron=Acc(),b3=G.BYDONG&&G.BYDONG.get("203");let m3=null,update203=null;
  if(b3){const P=b3.p.map(q=>[q[0],q[1]]);let gmx=-1e9,gmn=1e9;for(const v of P){const h=gh(v[0],v[1]);gmx=Math.max(gmx,h);gmn=Math.min(gmn,h);}
    const N3=5,Y3=gmx+0.1,FM3=-Math.max(0,Math.ceil((Y3-(gmn-0.6))/FH-0.02));const F3=Acc(),T3=Acc();F3.far=Acc();F3.panes=Acc();F3.windowJobs=[];
    const w3=buildSpc(F3,T3,P,Y3,FM3,apron);
    const installed=installWindows(b3,F3,T3,null,b3.c,MOBILE?150:270);
    m3=installed.m;update203=installed.update;
    b3.fl=N3;b3.h=22.2;b3.ground=gmn;b3.top=Y3+b3.h;b3.H=b3.top-gmn;if(b3.labelS)b3.labelS.position.y=b3.top+5;
    API.stats.b203={Y:+Y3.toFixed(2),lower:-FM3,walls:w3,tris:m3.geometry.index.count/3};}

  /* ───────── 벽돌 포장 광장: 외곽선 둘레 10m 안, 차도, 다른 건물 위는 건너뜀 ───────── */
  const PV=apron;const cell=2;const paved=new Set();const others=(x,z)=>{const o=G.buildingAt&&G.buildingAt(x,z,0);return !!o;};
  const outDist=(u,v)=>polyDist(u,v,OUT_UV);
  for(let u=-80;u<16;u+=cell)for(let v=-18;v<104;v+=cell){const uc=u+cell/2,vc=v+cell/2;if(pip(uc,vc,OUT_UV))continue;if(outDist(uc,vc)>10)continue;
    const w=W(uc,vc);if(isRoad(w[0],w[1])||others(w[0],w[1]))continue;
    const C=[W(u,v),W(u+cell,v),W(u+cell,v+cell),W(u,v+cell)].map(p=>[p[0],gh(p[0],p[1])+0.06,p[1],0,1,0,p[0]/2,p[1]/2,1]);quad(PV,C[0],C[1],C[2],C[3]);paved.add(Math.floor(u/cell)+","+Math.floor(v/cell));}
  const MP=new T.MeshLambertMaterial({map:paveTex(),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const pave=new T.Mesh(toGeo([[PV,0]]),MP);pave.geometry.clearGroups();pave.name="b200-plaza";pave.receiveShadow=true;pave.castShadow=false;G.scene.add(pave);
  if(window.Roads&&Roads.blocked&&!Roads.blocked._b200){const orig=Roads.blocked;const f=function(x,z,pad){const q=L2U(x,z);if(paved.has(Math.floor(q[0]/cell)+","+Math.floor(q[1]/cell)))return true;return orig.apply(this,arguments);};f._b200=1;Roads.blocked=f;}

  /* 매 0.3초: 밤 창문, 먼 거리(시야 밖)에서만 포장 숨김 */
  const NEAR=MOBILE?450:700;
  const tick=()=>{try{const c=G.camera.position,d=Math.hypot(c.x-CC[0],c.z-CC[1]);pave.visible=d<NEAR+150;
    update200();update203?.();
    MF.emissiveIntensity=nightK(G)*1.15;
    API.stats.draws=(m.visible?m.geometry.groups.length:0)+(m3&&m3.visible?m3.geometry.groups.length:0)+(pave.visible?1:0);}catch(err){}};
  setInterval(tick,300);tick();
  API.mesh=m;API.mesh203=m3;API.plaza=pave;API.stats.paveCells=paved.size;API.stats.tex=S;
  API.ready=true;console.log("[B200]",JSON.stringify(API.stats));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("B200",f,{dong:"200"}):f)(()=>{try{build();}catch(e){console.warn("[B200]",e);API.error=String(e);}});
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
