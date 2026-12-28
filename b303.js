/* 303동 해동첨단공학관 (b303.js), 신축 건물 스레드 2026-11-29 (2차: 사진 수준으로 다시 다듬음)
   OSM에 아직 없는 2024년 신축 연구동을 사용자 항공 사진(수직, 비스듬, 밤, 윗공대 전경)과 공개 자료에 맞춰 절차 모델로 짓는다.
   사진은 모양과 색 참고만 하고 텍스처로 쓰지 않는다. 텍스처는 모두 캔버스 절차 생성(내려받는 파일 0, Higgsfield 0).
   - 근거: Canada Wood(IDS, IARC 설계, 9,997㎡, 낙엽송 글루램, 중앙 아트리움, 창과 마감 일체 모듈 외벽), 뉴데일리 2024-04-29(지상 7층, 30m),
     서울공대 소개(2022-03 착공, 2024-04-25 준공), OSM steps '윗공대 구름다리'(303동과 312동을 잇는 다리). 자세한 것은 project/memory/gwanak-buildings.md 303 절.
   - 평면(수직 항공 사진을 캠퍼스 좌표로 옮김, x 동쪽 z 남쪽): 북쪽 날개(NW 5층 + NE 6층, NE는 26도 꺾임), 남쪽 날개(SE 7층 + SW 6층, SW는 21도 꺾임),
     서쪽 낮은 동(WP 2층, 옥상 운동 마당), 가운데 C(동쪽 면 경사 유리 아트리움, 지붕은 북쪽 금속, 유리 경사면과 남쪽 태양광 경사면이 용마루에서 만남).
   - 외벽: 흰 OSC 모듈 패널(3m 칸, 층마다 이음선) + 날개별로 묶인 좁은 창과 넓은 창(창틀과 개구부 측면), 1층 일부 통유리. MeshStandard + 거칠기, 금속도 지도라 창만 하늘(Render.envMap)을 비춘다.
   - 지붕: 태양광 모듈(1.05 x 1.7m, 평지붕은 남쪽으로 8도, 경사 지붕은 붙임) 모듈마다 사각형, 금속 골판 지붕, 실외기 줄, 계단실.
   - 대지: 동쪽 광장(바닥 높이 Y0, 북쪽은 땅이 낮아 옹벽), 잔디 화단, 광장 가장자리의 지주목, 코르텐 곡면 담, 북쪽 나무 데크 지그재그 계단,
     도로 위 데크 다리(광장에서 동쪽 301동 쪽 착지까지, 아래 도로 높이 + 5m), 착지의 엘리베이터 타워와 계단,
     312동으로 가는 검은 철골 트러스 다리(유리 지붕, 유리 옆면), 서쪽 주차장(약 55면, 흰 주차선, 화단 띠, 가로등, 차량 출입구와 차단기, 주차된 차).
   - 걷기: Roads.lift 를 감싸 광장, 계단, 착지 위를 딛는다. 도로 위 데크와 트러스는 '붙는 면'이라 바로 전 높이가 다리 높이 근처일 때만 위를 걷는다
     (아래 도로의 사람, 차는 그대로). 엘리베이터 칸에 1.5초 서 있으면 위아래 층이 바뀐다.
   - 정리: 광장, 다리, 주차장, 건물 자리 안에 다른 모듈이 놓은 나무, 소품, OSM 계단(구름다리를 땅 계단으로 그린 것)은 숨긴다(clearSite).
   - 그리기 호출 7: 날개동(b.mesh 재사용) 1 + 유리 1 + 태양광과 금속 지붕 1 + 목구조 InstancedMesh 1 + 대지(광장, 계단, 다리, 주차장) 1 + 조명 1 + 주차된 차(합친 메시) 1.
     시야 거리(데스크톱 700m, 휴대폰 450m) 안에서는 아무것도 숨기지 않는다. 그 밖에서는 날개동, 유리, 태양광만 남긴다(실루엣과 색 유지).
   - ?b303=0 이면 아무것도 안 한다(buildings.js 의 일반 생성으로 돌아감).
   API: window.B303 = { ready, off, Y0, zone:{x,z,r}, surf(x,z), stats, meshes, clearSite() } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.B303={ready:false,off:QS.get("b303")==="0",stats:{},zone:{x:55,z:1295,r:62}};
if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;

/* ───────── 평면 (campus.json, tools/extra_buildings.json 의 303 외곽과 같은 좌표) ───────── */
const BL={
  NW:{P:[[27.9,1269.7],[49.2,1269.7],[53.7,1279.9],[38.1,1280.2],[38.1,1284.8],[27.9,1284.8]],fl:5,ang:0},
  NE:{P:[[49.2,1269.7],[67.5,1260.9],[72.7,1272.2],[53.7,1279.9]],fl:6,ang:Math.atan2(-8.8,18.3),store:true},
  SE:{P:[[58.3,1304.4],[78.8,1304.4],[78.8,1317.5],[58.3,1317.5]],fl:7,ang:0,store:true},
  SW:{P:[[32.8,1314.2],[53.7,1306.3],[59.0,1317.1],[36.7,1326.9]],fl:6,ang:Math.atan2(-7.9,20.9)},
  WP:{P:[[27.9,1284.8],[38.1,1284.8],[38.1,1297.2],[43.9,1296.8],[44.3,1308.3],[32.8,1314.2],[27.6,1298.5]],fl:2,ang:0}};
const CP=[[38.1,1280.2],[53.7,1279.9],[67.5,1274.3],[70.4,1286.1],[70.9,1295.0],[71.4,1304.4],[58.3,1304.4],[53.7,1306.3],[44.3,1308.3],[43.9,1296.8],[38.1,1297.2]];
const FACADE_E=[2,3,4];// CP 의 유리 아트리움 변(시작 꼭짓점 번호)
const CN=[[38.1,1280.2],[53.7,1279.9],[67.5,1274.3],[70.4,1286.1],[70.9,1295.0],[43.9,1296.8],[38.1,1297.2]];
const CS=[[43.9,1296.8],[70.9,1295.0],[71.4,1304.4],[58.3,1304.4],[53.7,1306.3],[44.3,1308.3]];
const AG=[[53.1,1279.92],[53.7,1279.9],[67.5,1274.3],[70.4,1286.1],[70.9,1295.0],[53.1,1296.19]];// 아트리움(유리 지붕 아래)
const UNION=[[67.5,1260.9],[72.7,1272.2],[67.5,1274.3],[70.4,1286.1],[70.9,1295.0],[71.4,1304.4],[78.8,1304.4],[78.8,1317.5],[58.8,1317.5],[36.7,1326.9],[32.8,1314.2],[27.6,1298.5],[27.9,1269.7],[49.2,1269.7]];
const RIDGE0=[38.1,1297.2],RN=(()=>{const dx=70.9-38.1,dz=1295.0-1297.2,L=Math.hypot(dx,dz);return [-dz/L,dx/L];})();// 용마루 법선(남쪽)
const FH=4.1,PAR=1.2,HR=28.6,KN=0.38,KS=0.36;
// 대지
const PLZ=[[66.0,1257.6],[68.5,1254.0],[88.5,1254.0],[87.7,1259.0],[85.0,1265.0],[82.0,1271.0],[79.5,1276.0],[79.0,1279.0],[79.0,1304.4],[71.4,1304.4],[70.9,1295.0],[70.4,1286.1],[67.5,1274.3],[72.7,1272.2],[67.5,1260.9]];
const TERR=[[57.0,1265.95],[67.5,1260.9],[66.0,1257.6],[55.8,1263.0]];// NE 북쪽 면 테라스(트러스 다리 착지)
const LAWN=[[72.5,1257.0],[84.0,1257.0],[82.6,1262.0],[80.5,1266.5],[73.5,1265.0]];
const CROSS=[[88.46,1254.2],[104.56,1254.2],[103.95,1258.8],[87.73,1258.8]];// 도로 위 데크 다리(301동 쪽)
const LAND=[[104.8,1252.4],[112.0,1251.0],[113.0,1262.5],[103.6,1264.6]];// 동쪽 착지
const ELEV={x:108.4,z:1249.3,w:3.0};
const ESTAIR={x0:112.3,z0:1253.6,z1:1258.4};
const TRUSS={s:[69.0,1242.9],e:[62.8,1261.6],w:3.4,h:3.3};
const LOT=[[3,1265.5],[26.0,1265.5],[26.0,1298.5],[30.9,1314.6],[34.8,1328.0],[41.0,1328.0],[48.5,1340.2],[38.0,1344.2],[32.0,1337.6],[3,1337.6]];
const LOT_GATE=[40.5,1336.5];
API.parkingExit=(x,z)=>pip(x,z,LOT)?LOT_GATE:null;
const DRIVE=[27.5,1326,50,1346];// 출입로(주차면을 두지 않는 곳)

/* ───────── 작은 수학 ───────── */
const area=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;};
function pip(x,z,P){let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])ins=!ins;}return ins;}
function nrm(a,b,s){const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [dz/L*s,-dx/L*s];}
function inset(P,d){const n=P.length,s=Math.sign(area(P))||1,out=[];
  for(let i=0;i<n;i++){const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n];const n1=nrm(a,b,s),n2=nrm(b,c,s);let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const cosA=mx*n1[0]+mz*n1[1]||1;
    out.push([b[0]-mx*d/cosA,b[1]-mz*d/cosA]);}return out;}
function zRange(P,x){let lo=1e9,hi=-1e9;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];if(a[0]===b[0])continue;if((a[0]-x)*(b[0]-x)<=0){const t=(x-a[0])/(b[0]-a[0]);const z=a[1]+t*(b[1]-a[1]);lo=Math.min(lo,z);hi=Math.max(hi,z);}}return hi>lo?[lo,hi]:null;}
function xRange(P,z){let lo=1e9,hi=-1e9;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];if(a[1]===b[1])continue;if((a[1]-z)*(b[1]-z)<=0){const t=(z-a[1])/(b[1]-a[1]);const x=a[0]+t*(b[0]-a[0]);lo=Math.min(lo,x);hi=Math.max(hi,x);}}return hi>lo?[lo,hi]:null;}
function clipRect(P,x0,z0,x1,z1){let out=P;
  const pl=[[p=>p[0]>=x0,(a,b)=>{const t=(x0-a[0])/(b[0]-a[0]);return [x0,a[1]+t*(b[1]-a[1])];}],[p=>p[0]<=x1,(a,b)=>{const t=(x1-a[0])/(b[0]-a[0]);return [x1,a[1]+t*(b[1]-a[1])];}],
    [p=>p[1]>=z0,(a,b)=>{const t=(z0-a[1])/(b[1]-a[1]);return [a[0]+t*(b[0]-a[0]),z0];}],[p=>p[1]<=z1,(a,b)=>{const t=(z1-a[1])/(b[1]-a[1]);return [a[0]+t*(b[0]-a[0]),z1];}]];
  for(const [ins,cut] of pl){const inp=out;out=[];if(!inp.length)break;for(let i=0;i<inp.length;i++){const cur=inp[i],prev=inp[(i+inp.length-1)%inp.length];const ic=ins(cur),ip=ins(prev);
      if(ic){if(!ip)out.push(cut(prev,cur));out.push(cur);}else if(ip)out.push(cut(prev,cur));}}return out;}
const roofH=(x,z)=>{const d=(x-RIDGE0[0])*RN[0]+(z-RIDGE0[1])*RN[1];return Y0+(d<0?HR+KN*d:HR-KS*d);};
const bb=P=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const q of P){a=Math.min(a,q[0]);b=Math.min(b,q[1]);c=Math.max(c,q[0]);d=Math.max(d,q[1]);}return [a,b,c,d];};

/* ───────── 텍스처(캔버스) ───────── */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
let sd=303;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const mkT=(c,srgb,rep)=>{const t=new T.CanvasTexture(c);if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
const TW=12,ROWS=6,FR_=128;// 외벽 타일: 가로 12m(3m 패널 4칸), 한 줄 = 한 층. 줄 0~3 창 층, 4 통유리 층, 5 단색 견본
const rowV=r=>[1-(r+1)/ROWS+1/768,1-r/ROWS-1/768];
const SW_=v=>[v/512,1-(5*128+64)/768];
const PLAIN=SW_(64),ROOFG=SW_(192),DARKS=SW_(320),LGRAY=SW_(448);
function facadeTex(){const W=512,H=768,R=FR_;const [c,g]=cv(W,H),[ce,ge]=cv(W,H),[cr,gr]=cv(W,H);
  g.fillStyle="#eceeec";g.fillRect(0,0,W,H);ge.fillStyle="#000";ge.fillRect(0,0,W,H);gr.fillStyle="rgb(0,185,0)";gr.fillRect(0,0,W,H);
  const win=(wx,wy,ww,wh)=>{g.fillStyle="#a4a9ab";g.fillRect(wx-3,wy-3,ww+6,wh+6);g.fillStyle="#3b4045";g.fillRect(wx,wy,ww,wh);
    const gd=g.createLinearGradient(0,wy,0,wy+wh);gd.addColorStop(0,"#a9bccb");gd.addColorStop(0.45,"#5f7586");gd.addColorStop(1,"#2d3a45");g.fillStyle=gd;g.fillRect(wx+3,wy+3,ww-6,wh-6);
    g.fillStyle="rgba(255,255,255,0.13)";g.beginPath();g.moveTo(wx+ww*0.55,wy+3);g.lineTo(wx+ww-3,wy+3);g.lineTo(wx+ww-3,wy+wh*0.35);g.closePath();g.fill();
    g.fillStyle="rgba(0,0,0,0.45)";g.fillRect(wx+3,wy+3,ww-6,7);g.fillStyle="rgba(0,0,0,0.28)";g.fillRect(wx+3,wy+3,4,wh-6);// 깊은 창틀 그늘(해는 오른쪽 위)
    g.fillStyle="#3b4045";g.fillRect(wx+3,wy+Math.round(wh*0.32),ww-6,2);
    g.fillStyle="#f8f9f8";g.fillRect(wx-4,wy+wh+3,ww+8,3);g.fillStyle="rgba(70,70,70,0.06)";g.fillRect(wx+4,wy+wh+6,ww-8,18);
    gr.fillStyle="rgb(0,110,110)";gr.fillRect(wx,wy,ww,wh);gr.fillStyle="rgb(0,14,170)";gr.fillRect(wx+3,wy+3,ww-6,wh-6);
    const on=rnd()<0.62,k=on?0.55+rnd()*0.45:0.04;ge.fillStyle=`rgb(${255*k|0},${(198+rnd()*30)*k|0},${(125+rnd()*40)*k|0})`;ge.fillRect(wx+3,wy+3,ww-6,wh-6);};
  for(let r=0;r<4;r++){const y0=r*R;
    for(let p=0;p<4;p++){const x0=p*R,k=(rnd()-0.5)*7;g.fillStyle=`rgb(${236+k|0},${238+k|0},${236+k|0})`;g.fillRect(x0,y0,R,R);
      const gd=g.createLinearGradient(x0,0,x0+R,0);gd.addColorStop(0,"rgba(0,0,0,0.035)");gd.addColorStop(0.5,"rgba(255,255,255,0.04)");gd.addColorStop(1,"rgba(0,0,0,0.045)");g.fillStyle=gd;g.fillRect(x0,y0,R,R);
      const nw=rnd()<0.12?0:rnd()<0.8?1:2,used=[];const ww=36,wh=55;
      for(let i=0;i<nw;i++){let wx=0,tries=0;do{wx=x0+10+Math.floor(rnd()*(R-20-ww));tries++;}while(used.some(u=>Math.abs(u-wx)<ww+10)&&tries<12);if(tries>=12)continue;used.push(wx);win(wx,y0+R-30-wh,ww,wh);}
      g.fillStyle="#c6cac9";g.fillRect(x0,y0,2,R);g.fillStyle="#fafbfa";g.fillRect(x0+2,y0,1,R);gr.fillStyle="rgb(0,205,0)";gr.fillRect(x0,y0,3,R);}
    g.fillStyle="#bcc0bf";g.fillRect(0,y0+R-3,W,2);g.fillStyle="#fafbfa";g.fillRect(0,y0+R-1,W,1);g.fillStyle="rgba(0,0,0,0.05)";g.fillRect(0,y0+Math.round(R*0.5),W,1);}
  {const y0=4*R;g.fillStyle="#eef0ee";g.fillRect(0,y0,W,R);// 통유리 층(1층 로비)
    const gy=y0+20,gh2=R-28;const gd=g.createLinearGradient(0,gy,0,gy+gh2);gd.addColorStop(0,"#94a9b7");gd.addColorStop(0.5,"#55697a");gd.addColorStop(1,"#2e3a44");g.fillStyle=gd;g.fillRect(0,gy,W,gh2);
    g.fillStyle="rgba(255,255,255,0.10)";for(let i=0;i<5;i++){const x=rnd()*W;g.beginPath();g.moveTo(x,gy);g.lineTo(x+40,gy);g.lineTo(x+10,gy+gh2);g.lineTo(x-30,gy+gh2);g.closePath();g.fill();}
    g.fillStyle="#30353a";for(let x=0;x<W;x+=64)g.fillRect(x,gy,4,gh2);g.fillRect(0,gy+30,W,3);g.fillStyle="#3c4146";g.fillRect(0,y0+R-8,W,8);
    gr.fillStyle="rgb(0,14,170)";gr.fillRect(0,gy,W,gh2);ge.fillStyle="rgb(220,175,110)";ge.fillRect(0,gy+4,W,gh2-4);ge.fillStyle="#000";for(let x=0;x<W;x+=64)ge.fillRect(x,gy,4,gh2);}
  {const y0=5*R;g.fillStyle="#f1f2f0";g.fillRect(0,y0,128,R);g.fillStyle="#8d8f8c";g.fillRect(128,y0,128,R);g.fillStyle="#3d4145";g.fillRect(256,y0,128,R);g.fillStyle="#c4c7c6";g.fillRect(384,y0,128,R);
    gr.fillStyle="rgb(0,210,0)";gr.fillRect(0,y0,W,R);gr.fillStyle="rgb(0,150,60)";gr.fillRect(256,y0,128,R);}
  return [mkT(c,true,true),mkT(ce,true,true),mkT(cr,false,true)];}
function glassTex(){const [c,g]=cv(256);g.clearRect(0,0,256,256);g.fillStyle="rgba(149,174,183,0.38)";g.fillRect(0,0,256,256);
  const gd=g.createLinearGradient(0,0,0,256);gd.addColorStop(0,"rgba(230,240,248,0.14)");gd.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=gd;g.fillRect(0,0,256,256);
  g.fillStyle="rgba(36,40,44,1)";g.fillRect(0,0,4,256);g.fillRect(128,0,3,256);g.fillRect(0,0,256,4);g.fillRect(0,86,256,2);
  g.fillStyle="rgba(222,217,206,0.95)";g.fillRect(0,246,256,10);return mkT(c,true,true);}
function solarTex(){const [c,g]=cv(512),[cr,gr]=cv(512);
  g.fillStyle="#b8bcbf";g.fillRect(0,0,512,512);gr.fillStyle="rgb(0,90,200)";gr.fillRect(0,0,512,512);
  g.fillStyle="#c9cdd1";g.fillRect(0,0,256,416);g.fillStyle="#18284a";g.fillRect(6,6,244,404);
  const cw=244/6,ch=404/10;for(let i=0;i<6;i++)for(let j=0;j<10;j++){const k=rnd()*10;g.fillStyle=`rgb(${24+k|0},${40+k|0},${78+k*1.5|0})`;g.fillRect(6+i*cw+1,6+j*ch+1,cw-2,ch-2);
    g.fillStyle="rgba(150,165,190,0.35)";g.fillRect(6+i*cw+cw*0.33,6+j*ch+1,1,ch-2);g.fillRect(6+i*cw+cw*0.66,6+j*ch+1,1,ch-2);}
  gr.fillStyle="rgb(0,40,90)";gr.fillRect(6,6,244,404);
  for(let x=256;x<512;x++){const t=(x-256)/256;const v=150+Math.round(18*Math.sin(t*Math.PI));g.fillStyle=`rgb(${v},${v+4},${v+7})`;g.fillRect(x,0,1,256);}
  g.fillStyle="#6f7478";g.fillRect(256,0,8,256);g.fillStyle="#d3d7da";g.fillRect(264,0,3,256);gr.fillStyle="rgb(0,110,170)";gr.fillRect(256,0,256,256);
  g.fillStyle="#2a2e33";g.fillRect(256,256,256,256);gr.fillStyle="rgb(0,160,40)";gr.fillRect(256,256,256,256);
  return [mkT(c,true,false),mkT(cr,false,false)];}
const uvMod=(s,t)=>[s*0.5,1-t*416/512],uvSeam=s=>[0.5+s*0.5,0.75],UVD=[0.75,0.25],UVP=[0.25,0.094];
function* paveTex(){const [c,g]=cv(256);g.fillStyle="#fff";g.fillRect(0,0,256,256);
  for(let y=0;y<8;y++)for(let x=0;x<4;x++){const k=232+rnd()*20;g.fillStyle=`rgb(${k|0},${(k-2)|0},${(k-6)|0})`;g.fillRect(x*64+((y%2)*32),y*32,64,32);g.fillRect(x*64+((y%2)*32)-256,y*32,64,32);}
  for(let i=0;i<6000;i++){if(i%128===0)yield;g.fillStyle=rnd()<0.5?`rgba(40,40,40,${0.05+rnd()*0.07})`:`rgba(255,255,255,${0.2*rnd()})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2);}
  g.fillStyle="rgba(70,70,70,0.45)";for(let y=0;y<8;y++){g.fillRect(0,y*32,256,1);for(let x=0;x<5;x++)g.fillRect(x*64+((y%2)*32),y*32,1,32);}
  return mkT(c,true,true);}
const PP=[20/256,1-20/256];// 판석 텍스처의 줄눈 없는 점

/* ───────── 기하 누적 ───────── */
function Acc(){return {p:[],u:[],c:[]};}
const col=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
const sc=(k,f)=>[k[0]*f,k[1]*f,k[2]*f];
function tri(A,a,b,c,ua,ub,uc,ka,kb,kc,n){if(n){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];if(cx*n[0]+cy*n[1]+cz*n[2]<0){[b,c]=[c,b];[ub,uc]=[uc,ub];[kb,kc]=[kc,kb];}}
  A.p.push(...a,...b,...c);A.u.push(...ua,...ub,...uc);A.c.push(...ka,...kb,...kc);}
function quad(A,a,b,c,d,ua,ub,uc,ud,k,n,k2){
  const kb=k2||k;
  // The precast panels are planar. Share their diagonal while keeping each mitre's own normals.
  if(A.indices){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],cx=c[0]-a[0],cy=c[1]-a[1],cz=c[2]-a[2];
    const reverse=(dy*cz-dz*cy)*n[0]+(dz*cx-dx*cz)*n[1]+(dx*cy-dy*cx)*n[2]<0;
    const i=A.p.length/3;
    A.p.push(...a,...b,...c,...d);A.u.push(...ua,...ub,...uc,...ud);A.c.push(...kb,...kb,...k,...k);
    A.faceNormals.push(...n);
    if(reverse)A.indices.push(i,i+2,i+1,i,i+3,i+2);else A.indices.push(i,i+1,i+2,i,i+2,i+3);
    return;
  }
  tri(A,a,b,c,ua,ub,uc,kb,kb,k,n);tri(A,a,c,d,ua,uc,ud,kb,k,k,n);
}
function toGeo(A){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(A.p,3));g.setAttribute("uv",new T.Float32BufferAttribute(A.u,2));
  g.setAttribute("color",new T.Float32BufferAttribute(A.c,3));if(A.indices)g.setIndex(A.indices);g.computeVertexNormals();g.computeBoundingSphere();return g;}
// Precast jambs, sills and panes each own four vertices and already supply a
// unit face normal. Pack them in slices while the distant wings are still drawn.
function* precastGeometry(field){
  const geometry=new T.BufferGeometry(),box=new T.Box3(),point=new T.Vector3();
  const vertices=field.p.length/3;
  for(const [key,name,width] of [["p","position",3],["u","uv",2],["c","color",3],["indices","index",1]]){
    const source=field[key],Type=name==="index"?(vertices>65535?Uint32Array:Uint16Array):Float32Array;
    const data=new Type(source.length);
    for(let i=0;i<data.length;i+=8192){
      const end=Math.min(i+8192,data.length);
      for(let j=i;j<end;j++)data[j]=source[j];
      yield;
    }
    const attribute=new T.BufferAttribute(data,width);
    if(name==="index")geometry.setIndex(attribute);else geometry.setAttribute(name,attribute);
    field[key]=null;
  }
  const positions=geometry.attributes.position.array,normals=new Float32Array(positions.length);
  for(let i=0;i<vertices;i++){
    if((i&2047)===0)yield;
    const start=i*3,face=(i>>2)*3;
    normals[start]=field.faceNormals[face];normals[start+1]=field.faceNormals[face+1];normals[start+2]=field.faceNormals[face+2];
    box.expandByPoint(point.fromArray(positions,start));
  }
  geometry.setAttribute("normal",new T.BufferAttribute(normals,3));
  geometry.boundingBox=box;
  const sphere=new T.Sphere(box.getCenter(new T.Vector3()),0);
  let radius2=0;
  for(let i=0;i<vertices;i++){
    if((i&2047)===0)yield;
    radius2=Math.max(radius2,sphere.center.distanceToSquared(point.fromArray(positions,i*3)));
  }
  sphere.radius=Math.sqrt(radius2);geometry.boundingSphere=sphere;
  return geometry;
}
function box(A,x,y0,z,w,d,h,ry,k,uv){const c=Math.cos(ry),s=Math.sin(ry);const P=(lx,lz,y)=>[x+lx*c+lz*s,y,z-lx*s+lz*c];const U=uv||PP;
  const hw=w/2,hd=d/2,y1=y0+h;const cs=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]];
  for(let i=0;i<4;i++){const a=cs[i],b=cs[(i+1)%4];const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;const n=[mx*c+mz*s,0,-mx*s+mz*c];
    quad(A,P(a[0],a[1],y0),P(b[0],b[1],y0),P(b[0],b[1],y1),P(a[0],a[1],y1),U,U,U,U,k,n);}
  quad(A,P(-hw,-hd,y1),P(hw,-hd,y1),P(hw,hd,y1),P(-hw,hd,y1),U,U,U,U,k,[0,1,0]);}
// 두 점 사이 각재(트러스 부재, 난간)
function beam(A,p0,p1,w,h,k,uv){const dx=p1[0]-p0[0],dy=p1[1]-p0[1],dz=p1[2]-p0[2],L=Math.hypot(dx,dy,dz)||1;const u=[dx/L,dy/L,dz/L];
  let s=[u[1]*0-u[2]*1,u[2]*0-u[0]*0,u[0]*1-u[1]*0];// u x up
  let sl=Math.hypot(s[0],s[1],s[2]);if(sl<1e-3){s=[1,0,0];sl=1;}s=[s[0]/sl,s[1]/sl,s[2]/sl];
  const v=[s[1]*u[2]-s[2]*u[1],s[2]*u[0]-s[0]*u[2],s[0]*u[1]-s[1]*u[0]];const U=uv||PP;
  const C=(p,a,b)=>[p[0]+s[0]*a*w/2+v[0]*b*h/2,p[1]+s[1]*a*w/2+v[1]*b*h/2,p[2]+s[2]*a*w/2+v[2]*b*h/2];
  const F=[[1,1,1,-1,s],[-1,-1,-1,1,s.map(q=>-q)],[1,-1,-1,-1,v.map(q=>-q)],[-1,1,1,1,v]];
  for(const [a1,b1,a2,b2,n] of F)quad(A,C(p0,a1,b1),C(p0,a2,b2),C(p1,a2,b2),C(p1,a1,b1),U,U,U,U,k,n);}
function flat(A,P,y,k,uvf,n){const tr=T.ShapeUtils.triangulateShape(P.map(q=>new T.Vector2(q[0],q[1])),[]);const U=uvf||(()=>PP);
  for(const [i0,i1,i2] of tr){const a=P[i0],b=P[i1],c=P[i2];tri(A,[a[0],y,a[1]],[b[0],y,b[1]],[c[0],y,c[1]],U(a[0],a[1]),U(b[0],b[1]),U(c[0],c[1]),k,k,k,n||[0,1,0]);}}
// 땅을 따라 까는 면(격자로 잘라 붙임)
function drape(A,P,cell,yf,k,uvf,kf){const [x0,z0,x1,z1]=bb(P);const U=uvf||(()=>PP);
  for(let x=x0;x<x1;x+=cell)for(let z=z0;z<z1;z+=cell){const q=clipRect(P,x,z,Math.min(x1,x+cell),Math.min(z1,z+cell));if(q.length<3)continue;
    const V=q.map(p=>[p[0],yf(p[0],p[1]),p[1]]);for(let i=1;i<V.length-1;i++){const kk=kf?kf(x,z):k;tri(A,V[0],V[i],V[i+1],U(q[0][0],q[0][1]),U(q[i][0],q[i][1]),U(q[i+1][0],q[i+1][1]),kk,kk,kk,[0,1,0]);}}}

/* ───────── 짓기 ───────── */
let G=null,b=null,gh=null,Y0=0;
const inBld=(x,z)=>pip(x,z,UNION);
const FLIGHTS=[],LANDS=[],STICKY=[];let ELEVR=null;
function surf(x,z){if(!API.ready)return null;
  for(const f of FLIGHTS){const dx=x-f.o[0],dz=z-f.o[1];const t=dx*f.u[0]+dz*f.u[1],s=dx*f.u[1]*-1+dz*f.u[0];if(t>=0&&t<=f.len&&Math.abs(s)<=f.w/2){const k=Math.min(f.n-1,Math.floor(t/f.len*f.n));return f.yT-(f.yT-f.yB)*(k+1)/f.n;}}
  for(const l of LANDS)if(pip(x,z,l.p))return l.y;
  if(pip(x,z,PLZ)||pip(x,z,TERR)){if(pip(x,z,LAWN))return Y0+0.45;return Y0;}
  return null;}
API.surf=surf;

// Keep the model behind the 300 m entry queue, but ahead of unrelated
// background work while the mobile camera is in range of the windows.
const C0=[60,1295],wingRange=MOBILE?180:300;
function modelRank(){
  const p=G.camera.position,x=p.x-C0[0],z=p.z-C0[1];
  return x*x+z*z<wingRange*wingRange?300:Number.MAX_VALUE;
}
// Keep the original shell and walkable surface active until every part is ready.
function scheduleSteps(name,steps,onError){
  const advance=deadline=>{
    try{do{if(steps.next().done)return true;}while(performance.now()<deadline);}
    catch(err){if(!onError)throw err;onError(err);return true;}
    return false;
  };
  if(window.BuildQueue?.slices){
    const rank=MOBILE&&!BuildQueue.off&&name==="B303.model"?modelRank:undefined;
    BuildQueue.slices(name,advance,rank);
  }
  else advance(Infinity);
}
function* build(){
  b=G.B.find(o=>o.dong==="303");if(!b){console.warn("[B303] 건물 없음");return;}
  API._building=true;
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const R=window.Roads;const isRoad=(x,z)=>!!(R&&R.isRoad&&R.isRoad(x,z));const vh=(x,z)=>R&&R.vehH?R.vehH(x,z):gh(x,z);
  let roadTop=-1e9;for(let x=88;x<=105;x+=0.5)for(let z=1254.2;z<=1258.8;z+=1.15)if(isRoad(x,z))roadTop=Math.max(roadTop,vh(x,z));
  if(roadTop<-1e8)for(let x=90;x<=101;x+=1)roadTop=Math.max(roadTop,gh(x,1256.5));
  Y0=Math.max(gh(74,1290)+0.9,roadTop+5.0);API.Y0=Y0;
  sd=303;const [FT,FE,FR]=facadeTex();
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;

  /* ── 1) 날개동(외벽, 파라펫, 옥상, 설비, 아트리움 안쪽 벽) ── */
  const W=Acc(),wingSides=[],flatWings=Acc();const KW=[1,1,1],KAO=[0.84,0.84,0.83],KCAP=col("#f2f3f1"),KIN=col("#d9dbd8"),KAC=col("#9fa4a6"),KACD=col("#7c8184");
  let hs=7;const hsh=()=>{hs=(hs*48271)%2147483647;return hs/2147483647;};
  const groundMin=(a,c)=>{let m=1e9;for(let t=0;t<=1.001;t+=0.25)m=Math.min(m,gh(lerp(a[0],c[0],t),lerp(a[1],c[1],t)));return m-0.6;};
  // 변 하나의 외벽: 층마다 무늬 줄과 가로 위치를 바꿔 불규칙한 창
  function wall(A,a,c,yb,tA,tC,N,opt){const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.05)return;const nseg=Math.abs(tA-tC)<0.01?1:Math.max(1,Math.ceil(L/1.5));
    const kLo=Math.floor((yb-Y0)/FH),kHi=Math.ceil((Math.max(tA,tC)-Y0)/FH)-1;const rows=[],offs=[];
    for(let k=kLo;k<=kHi;k++){rows.push(opt.store&&k===0?4:Math.floor(hsh()*4));offs.push(Math.floor(hsh()*4)*0.25+(opt.u0||0));}
    for(let s=0;s<nseg;s++){const t0=s/nseg,t1=(s+1)/nseg;const pa=[lerp(a[0],c[0],t0),lerp(a[1],c[1],t0)],pc=[lerp(a[0],c[0],t1),lerp(a[1],c[1],t1)];const ta=lerp(tA,tC,t0),tc=lerp(tA,tC,t1);
      for(let k=kLo;k<=kHi;k++){const fb=Y0+k*FH,ft=fb+FH;const y0=Math.max(fb,yb);const ya=clamp(Math.min(ft,ta),y0,ft),yc=clamp(Math.min(ft,tc),y0,ft);if(ya<=y0+0.01&&yc<=y0+0.01)continue;
        const r=rows[k-kLo],[vb,vt]=rowV(r),V=y=>vb+(y-fb)/FH*(vt-vb),u0=offs[k-kLo]+L*t0/TW,u1=offs[k-kLo]+L*t1/TW;
        quad(A,[pa[0],y0,pa[1]],[pc[0],y0,pc[1]],[pc[0],yc,pc[1]],[pa[0],ya,pa[1]],[u0,V(y0)],[u1,V(y0)],[u1,V(yc)],[u0,V(ya)],KW,N,k===kLo?KAO:KW);}}}
  // Storey-height OSC panels on the two research wings. The short elevations
  // bracketing the glass atrium have different sets of openings in the completion photo.
  function* precastFace(A,a,c,N,ground,block,edge){
    const length=Math.hypot(c[0]-a[0],c[1]-a[1]);
    const axis=[(c[0]-a[0])/length,(c[1]-a[1])/length];
    const northEnd=block===BL.NE&&edge===1,southEnd=block===BL.SE&&edge===1;
    const centers=northEnd?[.12,.28,.50,.72,.87]:southEnd?[.13,.34,.58,.84]:null;
    const count=centers?centers.length:Math.max(1,Math.round(length/2.75));
    for(let f=Math.floor((ground-Y0)/FH);f<block.fl;f++){
      const base=Y0+f*FH;
      for(let i=0;i<count;i++){
        const left=centers?(i===0?0:(centers[i-1]+centers[i])/2)*length:i*length/count;
        const right=centers?(i===count-1?1:(centers[i]+centers[i+1])/2)*length:(i+1)*length/count;
        const width=right-left,center=centers?centers[i]*length-left:width*.50;
        const lobby=block.store&&f===0;
        const type=northEnd&&i===2||southEnd&&i===(f%2?0:1)||!centers&&(i%5===3||i%7===2);
        const half=Math.min(width*.46,lobby?width*.47:type?.88:.49);
        const op={left:center-half,right:center+half,bottom:lobby?.20:.96,top:lobby?3.95:3.18,
          depth:lobby?.17:.30,frame:lobby?.062:.060,verticals:lobby?[.5]:[],
          horizontals:lobby?[]:[.71],sillProjection:lobby?0:.070,sillThickness:.055};
        const x=a[0]+axis[0]*left,z=a[1]+axis[1]*left;
        const emit=(kind,points,normal)=>{
          const world=points.map(([u,v,d])=>[x+axis[0]*u+N[0]*d,base+v,z+axis[1]*u+N[2]*d]);
          const norm=[axis[0]*normal[0]+N[0]*normal[2],normal[1],axis[1]*normal[0]+N[2]*normal[2]];
          const uv=points.map(([u,v])=>{
            if(kind==="glass"){
              const pick=(i+f+12)%4,gu=(pick+.25+.43*u/width)/4;
              return [gu,1-(4*FR_+28+(FH-v)/FH*36)/(ROWS*FR_)];
            }
            return kind==="frame"||kind==="joint"?DARKS:PLAIN;
          });
          const color=kind==="reveal"?KIN:KW;
          quad(A,...world,...uv,color,norm);
        };
        const front=(kind,x0,x1,y0,y1,d)=>emit(kind,[[x0,y0,d],[x1,y0,d],[x1,y1,d],[x0,y1,d]],[0,0,1]);
        if(f<0||block===BL.WP||width<.6)front("wall",0,width,0,FH,0);
        else{
          window.FacadeOpening.surround(emit,width,FH,op);
          window.FacadeOpening.write(emit,op);
        }
        // Narrow joint between individual off-site wall units. Do not cut through glazing.
        front("joint",0,.017,0,FH,.006);
        front("joint",0,width,0,.016,.006);
        yield;
      }
    }
  }


  const roofProps=[];
  function block(B){const P=B.P,s=Math.sign(area(P))||1,n=P.length,WT=Y0+B.fl*FH,TOP=WT+PAR,ROOF=TOP-0.45;B.top=TOP;B.roof=ROOF;const I=inset(P,0.3);
    for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n];const [nx,nz]=nrm(a,c,s);const N=[nx,0,nz];
      const floor=groundMin(a,c);
      wall(flatWings,a,c,floor,WT,WT,N,{store:B.store});
      wingSides.push([a,c,N,floor,B,i]);
      quad(W,[a[0],WT,a[1]],[c[0],WT,c[1]],[c[0],TOP,c[1]],[a[0],TOP,a[1]],PLAIN,PLAIN,PLAIN,PLAIN,KCAP,N);
      const ia=I[i],ic=I[(i+1)%n];quad(W,[ia[0],ROOF,ia[1]],[ic[0],ROOF,ic[1]],[ic[0],TOP,ic[1]],[ia[0],TOP,ia[1]],PLAIN,PLAIN,PLAIN,PLAIN,KIN,[-nx,0,-nz]);
      quad(W,[a[0],TOP,a[1]],[c[0],TOP,c[1]],[ic[0],TOP,ic[1]],[ia[0],TOP,ia[1]],PLAIN,PLAIN,PLAIN,PLAIN,KCAP,[0,1,0]);}
    flat(W,I,ROOF,col("#ffffff"),()=>ROOFG);}
  for(const k in BL){yield;block(BL[k]);}
  // 가운데 C: 유리 아트리움 변을 뺀 외벽(위는 지붕면을 따라 비스듬)
  for(let i=0;i<CP.length;i++){if(FACADE_E.includes(i))continue;const a=CP[i],c=CP[(i+1)%CP.length];const [nx,nz]=nrm(a,c,Math.sign(area(CP))||1);
    wall(W,a,c,groundMin(a,c),roofH(a[0],a[1]),roofH(c[0],c[1]),[nx,0,nz],{});}
  // 아트리움 안쪽 벽(유리 너머로 보이는 연구실 복도 창), 안쪽을 본다
  {const s=Math.sign(area(AG));for(const [i,j] of [[5,0],[0,1],[1,2],[4,5]]){const a=AG[i],c=AG[j];const [nx,nz]=nrm(a,c,s);wall(W,a,c,Y0,roofH(a[0],a[1])-0.05,roofH(c[0],c[1])-0.05,[-nx,0,-nz],{u0:0.5});}}
  // 옥상 설비: 계단실, 실외기 줄(블록 축 기준 비율)
  const loc=(B,fu,fv)=>{const c=Math.cos(B.ang),s=Math.sin(B.ang);if(!B.lb){let a=1e9,bq=1e9,cc=-1e9,d=-1e9;for(const q of B.P){const u=q[0]*c+q[1]*s,v=-q[0]*s+q[1]*c;a=Math.min(a,u);cc=Math.max(cc,u);bq=Math.min(bq,v);d=Math.max(d,v);}B.lb=[a,bq,cc,d];}
    const [u0,v0,u1,v1]=B.lb;const u=lerp(u0,u1,fu),v=lerp(v0,v1,fv);return [u*c-v*s,u*s+v*c];};
  const acRow=(B,fu0,fu1,fv)=>{const n=Math.max(2,Math.round((fu1-fu0)*Math.hypot(B.lb?B.lb[2]-B.lb[0]:20,0)/1.4));for(let i=0;i<n;i++){const p=loc(B,lerp(fu0,fu1,(i+0.5)/n),fv);box(W,p[0],B.roof,p[1],1.1,1.0,1.0,-B.ang,i%2?KAC:KACD,PLAIN);box(W,p[0],B.roof+1.0,p[1],0.7,0.7,0.05,-B.ang,col("#55595c"),PLAIN);}};
  if(!window.RoofKit?.own("303")){const B=BL.NW;let p=loc(B,0.6,0.35);box(W,p[0],B.roof,p[1],4.2,5.0,3.0,-B.ang,KCAP,PLAIN);acRow(B,0.62,0.95,0.62);acRow(B,0.62,0.95,0.78);}
  if(!window.RoofKit?.own("303")){const B=BL.NE;let p=loc(B,0.18,0.6);box(W,p[0],B.roof,p[1],4.0,4.6,3.0,-B.ang,KCAP,PLAIN);acRow(B,0.08,0.34,0.25);acRow(B,0.08,0.34,0.4);}
  if(!window.RoofKit?.own("303")){const B=BL.SE;let p=loc(B,0.9,0.18);box(W,p[0],B.roof,p[1],3.6,4.4,3.0,-B.ang,KCAP,PLAIN);acRow(B,0.08,0.75,0.12);acRow(B,0.08,0.75,0.24);}
  if(!window.RoofKit?.own("303")){const B=BL.SW;let p=loc(B,0.08,0.5);box(W,p[0],B.roof,p[1],3.4,4.0,2.6,-B.ang,KCAP,PLAIN);}
  // 1층 일부: 북쪽 아래층 주차장 진입구(어두운 필로티 구멍)
  {const a=[33,1269.7],c=[40,1269.7],y=Math.min(gh(33,1269.7),gh(40,1269.7));quad(W,[a[0],y-0.2,a[1]-0.06],[c[0],y-0.2,c[1]-0.06],[c[0],y+3.0,c[1]-0.06],[a[0],y+3.0,a[1]-0.06],DARKS,DARKS,DARKS,DARKS,col("#ffffff"),[0,0,-1]);}
  const permanent=W.p.length/3;
  for(const key of Object.keys(W))W[key]=W[key].concat(flatWings[key]);
  const distantWings=toGeo(W);
  for(const key of Object.keys(W)){W[key].length=0;flatWings[key].length=0;}
  function* closeWings(){
    const field=Acc();field.indices=[];field.faceNormals=[];
    for(const side of wingSides)yield* precastFace(field,...side);
    return yield* precastGeometry(field);
  }
  const wingM=new T.MeshStandardMaterial({color:"#ffffff",map:FT,emissive:0xffcf73,emissiveMap:FE,emissiveIntensity:0,roughnessMap:FR,metalnessMap:FR,roughness:1,metalness:1,vertexColors:true,envMapIntensity:0.75});
  window.NightLights&&NightLights.patch(wingM,{kind:"lab",cells:[4,4],base:0.64});// 밤 창: 공통 밝기, 켜진 비율, 색(night-lights.js)
  yield;

  /* ── 2) 유리(아트리움 동쪽 면, 유리 지붕, 트러스 옆면과 지붕, 엘리베이터 타워) ── */
  const GA=Acc(),gw=[1,1,1];const GV=y=>(y-Y0)/FH;
  {const s=Math.sign(area(CP));for(const i of FACADE_E){const a=CP[i],c=CP[i+1];const [nx,nz]=nrm(a,c,s);const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const ta=roofH(a[0],a[1]),tc=roofH(c[0],c[1]);const yb=Y0-0.05;
    quad(GA,[a[0],yb,a[1]],[c[0],yb,c[1]],[c[0],tc,c[1]],[a[0],ta,a[1]],[.14,.40],[.43,.40],[.43,.61],[.14,.61],gw,[nx,0,nz]);}}
  for(let x=53.1;x<70.9-1e-6;x+=1.5){const x1=Math.min(70.9,x+1.5);const r0=zRange(CN,x+1e-4),r1=zRange(CN,x1-1e-4);if(!r0||!r1)continue;
    quad(GA,[x,roofH(x,r0[0]),r0[0]],[x1,roofH(x1,r1[0]),r1[0]],[x1,roofH(x1,r1[1]),r1[1]],[x,roofH(x,r0[1]),r0[1]],[x/3,r0[0]/3],[x1/3,r1[0]/3],[x1/3,r1[1]/3],[x/3,r0[1]/3],gw,[0,1,0]);}
  const glassM=new T.MeshStandardMaterial({color:"#ffffff",map:glassTex(),transparent:true,depthWrite:false,side:T.DoubleSide,metalness:0.6,roughness:0.08,envMapIntensity:1.25,emissive:"#ffb366",emissiveIntensity:0});

  yield;
  /* ── 3) 태양광과 금속 지붕 ── */
  const SA=Acc(),sw=[1,1,1],SDK=[0.9,0.9,0.9];let nMod=0;
  const seamBand=(P,xa,xb,off)=>{for(let x=xa;x<xb-1e-6;x+=0.6){const x1=Math.min(xb,x+0.6);const r0=zRange(P,x+1e-4),r1=zRange(P,x1-1e-4);if(!r0||!r1)continue;
    quad(SA,[x,roofH(x,r0[0])+off,r0[0]],[x1,roofH(x1,r1[0])+off,r1[0]],[x1,roofH(x1,r1[1])+off,r1[1]],[x,roofH(x,r0[1])+off,r0[1]],uvSeam(0),uvSeam(1),uvSeam(1),uvSeam(0),sw,[0,1,0]);}};
  seamBand(CN,38.1,53.1,0.02);seamBand(CS,43.9,71.4,0.02);
  // 모듈 한 장(네 귀 높이 h00..h11, 아래 옆면 포함)
  const module=(c0,c1,c2,c3)=>{quad(SA,c0,c1,c2,c3,uvMod(0,0),uvMod(1,0),uvMod(1,1),uvMod(0,1),sw,[0,1,0]);
    const drop=(p)=>[p[0],p[1]-0.12,p[2]];for(const [p,q] of [[c0,c1],[c1,c2],[c2,c3],[c3,c0]]){const mx=(p[0]+q[0])/2,mz=(p[2]+q[2])/2,cx=(c0[0]+c2[0])/2,cz=(c0[2]+c2[2])/2;quad(SA,drop(p),drop(q),q,p,UVD,UVD,UVD,UVD,SDK,[mx-cx,0,mz-cz]);}nMod++;};
  // 평지붕 배열: 블록 축으로 줄을 세우고 남쪽(+v)으로 8도
  const array=(B,fu0,fu1,fv0,fv1)=>{const c=Math.cos(B.ang),s=Math.sin(B.ang);loc(B,0,0);const [u0,v0,u1,v1]=B.lb;const I=inset(B.P,1.1);
    const U0=lerp(u0,u1,fu0),U1=lerp(u0,u1,fu1),V0=lerp(v0,v1,fv0),V1=lerp(v0,v1,fv1);const MW=1.05,ML=1.7,GAP=0.55;
    for(let v=V0;v+ML<=V1;v+=ML+GAP)for(let u=U0;u+MW<=U1;u+=MW+0.03){const cs=[[u,v],[u+MW,v],[u+MW,v+ML],[u,v+ML]].map(([a,bq])=>[a*c-bq*s,a*s+bq*c]);if(!cs.every(q=>pip(q[0],q[1],I)))continue;
      const y=B.roof;module([cs[0][0],y+0.5,cs[0][1]],[cs[1][0],y+0.5,cs[1][1]],[cs[2][0],y+0.26,cs[2][1]],[cs[3][0],y+0.26,cs[3][1]]);}};
  if(window.RoofKit?.own("303"))array(BL.NW,0.55,0.98,0.02,0.98);// 항공사진: 북서동은 동쪽 절반에만 패널이 있다(서쪽 절반의 작은 환기구는 kit-roof.js)
  else{array(BL.NW,0.02,0.55,0.02,0.98);array(BL.NW,0.55,0.98,0.02,0.33);}
  array(BL.NE,0.36,0.99,0.02,0.98);array(BL.SE,0.02,0.98,0.32,0.98);array(BL.SW,0.02,0.98,0.02,0.98);array(BL.WP,0.6,0.97,0.1,0.92);
  // 남쪽 경사면(CS): 경사에 붙여서
  {const I=inset(CS,0.7);const ux=-RN[1],uz=RN[0];// 용마루 방향(동쪽)
    for(let v=0.6;v<14;v+=1.74)for(let u=6;u<34;u+=1.08){const P0=[RIDGE0[0]+ux*u+RN[0]*v,RIDGE0[1]+uz*u+RN[1]*v];const cs=[[0,0],[1.05,0],[1.05,1.7],[0,1.7]].map(([a,bq])=>[P0[0]+ux*a+RN[0]*bq,P0[1]+uz*a+RN[1]*bq]);
      if(!cs.every(q=>pip(q[0],q[1],I)))continue;const Y=q=>roofH(q[0],q[1])+0.16;module([cs[0][0],Y(cs[0]),cs[0][1]],[cs[1][0],Y(cs[1]),cs[1][1]],[cs[2][0],Y(cs[2]),cs[2][1]],[cs[3][0],Y(cs[3]),cs[3][1]]);}}
  // 서쪽 낮은 동 옥상 운동 마당(파랑, 분홍 바닥)
  {const B=BL.WP;const c=Math.cos(B.ang),s=Math.sin(B.ang);const [u0,v0,u1,v1]=B.lb;for(const [fu0,fu1,fv0,fv1,h] of [[0.12,0.5,0.38,0.6,"#3d8fd6"],[0.12,0.5,0.66,0.88,"#e07aa0"]]){
    const cs=[[fu0,fv0],[fu1,fv0],[fu1,fv1],[fu0,fv1]].map(([a,bq])=>{const u=lerp(u0,u1,a),v=lerp(v0,v1,bq);return [u*c-v*s,B.roof+0.06,u*s+v*c];});
    const k=col(h);quad(SA,cs[0],cs[1],cs[2],cs[3],UVP,UVP,UVP,UVP,k,[0,1,0]);}}
  const [ST1,ST2]=solarTex();
  const solarM=new T.MeshStandardMaterial({color:"#ffffff",map:ST1,roughnessMap:ST2,metalnessMap:ST2,roughness:1,metalness:1,vertexColors:true,envMapIntensity:1.0});
  const solar=new T.Mesh(toGeo(SA),solarM);solar.name="b303-solar";solar.receiveShadow=true;

  yield;
  /* ── 4) 낙엽송 글루램 격자(InstancedMesh) ── */
  const inst=[];const WOOD=new T.Color("#c98d50"),SLAB=new T.Color("#dcd8cf"),DARKW=new T.Color("#a4703f");
  const put=(x,y,z,sx,sy,sz,rx,c)=>inst.push({x,y,z,sx,sy,sz,rx:rx||0,c});
  const XS=[56.0,60.5,65.0],ZS=[1283.0,1288.0,1293.0];
  for(const x of XS)for(const z of ZS){if(!pip(x,z,AG))continue;const h=roofH(x,z)-0.35-Y0;put(x,Y0+h/2,z,0.55,h,0.55,0,WOOD);}
  {const a=AG[2],c=AG[4];for(let t=0.15;t<0.95;t+=0.2){const x=lerp(a[0],c[0],t)-1.2,z=lerp(a[1],c[1],t);const h=roofH(x,z)-0.35-Y0;put(x,Y0+h/2,z,0.45,h,0.45,0,WOOD);}}
  for(let k=1;k<7;k++){const y=Y0+k*FH-0.4;
    for(const z of ZS){const r=xRange(AG,z);if(!r)continue;if(y>roofH((r[0]+r[1])/2,z)-0.8)continue;put((r[0]+r[1])/2,y,z,r[1]-r[0]-0.3,0.7,0.4,0,WOOD);}
    for(const x of XS){const r=zRange(AG,x);if(!r)continue;if(y>roofH(x,r[0])-0.8)continue;put(x,y,(r[0]+r[1])/2,0.4,0.7,r[1]-r[0]-0.3,0,DARKW);}
    if(k%2){const r=zRange(AG,55);if(r&&y<roofH(55,r[0])-1)put(55.8,y-0.4,(r[0]+r[1])/2,5.0,0.3,r[1]-r[0]-0.4,0,SLAB);}}
  for(let x=54.3;x<70;x+=2.4){const r=zRange(AG,x);if(!r)continue;const ya=roofH(x,r[0])-0.4,yb2=roofH(x,r[1])-0.4;const dz=r[1]-r[0],dh=yb2-ya;put(x,(ya+yb2)/2,(r[0]+r[1])/2,0.3,0.55,Math.hypot(dz,dh),-Math.atan2(dh,dz),WOOD);}
  const woodM=new T.MeshLambertMaterial({color:"#ffffff",emissive:0xff9440,emissiveIntensity:0});
  const timber=new T.InstancedMesh(new T.BoxGeometry(1,1,1),woodM,inst.length);timber.name="b303-timber";
  {const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),S=new T.Vector3();
    inst.forEach((o,i)=>{E.set(o.rx,0,0);Q.setFromEuler(E);M.compose(V.set(o.x,o.y,o.z),Q,S.set(o.sx,o.sy,o.sz));timber.setMatrixAt(i,M);timber.setColorAt(i,o.c);});
    timber.instanceMatrix.needsUpdate=true;if(timber.instanceColor)timber.instanceColor.needsUpdate=true;timber.computeBoundingSphere();}

  yield;
  /* ── 5) 대지: 광장, 옹벽, 난간, 화단, 계단, 데크 다리, 착지, 엘리베이터, 트러스, 주차장 ── */
  const ST=Acc(),LH=Acc();
  const K={pave:[1,1,1],pave2:[0.94,0.94,0.93],conc:col("#d4cfc6"),cort:col("#8a4a2a"),cort2:col("#7a4024"),grass:col("#7fa75a"),grass2:col("#6f9a4c"),curb:col("#bdb7ab"),
    rail:col("#2c3135"),steel:col("#1f2326"),wood:col("#b07a45"),wood2:col("#9c6a3a"),asph:col("#55585a"),asph2:col("#4d5052"),line:col("#f2f2ee"),led:col("#ffd9a0"),
    leaf:col("#5f8f45"),leaf2:col("#77a656"),cyp:col("#3f6a3a"),deckG:col("#c9c6bf"),soff:col("#6e6c68")};
  const PU=(x,z)=>[x/4,z/4];
  const railSeg=(p0,y0,p1,y1,glass)=>{const L=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);if(L<0.05)return;
    beam(ST,[p0[0],y0+1.05,p0[1]],[p1[0],y1+1.05,p1[1]],0.07,0.06,K.rail);beam(LH,[p0[0],y0+0.98,p0[1]],[p1[0],y1+0.98,p1[1]],0.05,0.03,K.led);
    const n=Math.max(1,Math.round(L/1.5));for(let i=0;i<=n;i++){const t=i/n,x=lerp(p0[0],p1[0],t),z=lerp(p0[1],p1[1],t),y=lerp(y0,y1,t);box(ST,x,y,z,0.06,0.06,1.05,0,K.rail);}
    if(glass){const ux=(p1[0]-p0[0])/L,uz=(p1[1]-p0[1])/L;quad(GA,[p0[0],y0+0.08,p0[1]],[p1[0],y1+0.08,p1[1]],[p1[0],y1+1.0,p1[1]],[p0[0],y0+1.0,p0[1]],[0,0.02],[L/3,0.02],[L/3,0.2],[0,0.2],gw,[-uz,0,ux]);}};
  // IDS completion photos show a transparent screen with independent pressure
  // caps, angled steel footings, half-storey links and the laminated AI Wave.
  const mullion=col("#4b5050"),laminate=col("#b98752"),railSteel=col("#575c5c");
  for(const edge of FACADE_E){
    yield;
    const a=CP[edge],b=CP[edge+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const [nx,nz]=nrm(a,b,Math.sign(area(CP)));
    const at=(t,y)=>[lerp(a[0],b[0],t)+nx*.07,y,lerp(a[1],b[1],t)+nz*.07];
    const count=Math.max(1,Math.round(len/1.65));
    for(let j=0;j<=count;j++){
      if(edge!==FACADE_E[0]&&j===0)continue;
      const t=j/count,p=at(t,Y0);beam(ST,p,at(t,roofH(p[0],p[2])),.095,.145,mullion);
    }
    const ya=roofH(...a),yb=roofH(...b);
    for(let y=Y0+2.03;y<Math.max(ya,yb)-.10;y+=2.05){
      const cut=Math.abs(yb-ya)>.01?clamp((y-ya)/(yb-ya),0,1):0;
      const t0=y>ya?cut:0,t1=y>yb?cut:1;
      if(t1>t0+.003)beam(ST,at(t0,y),at(t1,y),.12,.087,mullion);
    }
    beam(ST,at(0,ya),at(1,yb),.22,.30,mullion);
    // IDS courtyard photograph: a continuous opaque transom above the glazed entrance.
    const panel=(t,h,setback)=>[lerp(a[0],b[0],t)+nx*setback,Y0+h,lerp(a[1],b[1],t)+nz*setback];
    for(let j=0;j<count;j++){
      const left=(j+.023)/count,right=(j+.977)/count,shade=col(j%3===0?"#879490":"#929d99");
      quad(ST,panel(left,2.88,.11),panel(right,2.88,.11),panel(right,3.96,.11),panel(left,3.96,.11),PP,PP,PP,PP,shade,[nx,0,nz]);
    }
    if(edge===3){
      const left=.09,right=.75,frame=col("#383b38"),bronze=col("#9a8f76");
      for(let j=0;j<=4;j++){
        const t=lerp(left,right,j/4);
        beam(ST,panel(t,.05,.19),panel(t,2.76,.19),j%2?.052:.095,.13,frame);
      }
      beam(ST,panel(left,2.71,.19),panel(right,2.71,.19),.23,.16,frame);
      beam(ST,panel(left,.07,.19),panel(right,.07,.19),.16,.07,bronze);
      for(const t of [.27,.31,.57,.61])
        beam(ST,panel(t,.83,.245),panel(t,1.34,.245),.033,.039,bronze);
      beam(LH,panel(left,2.78,-.20),panel(right,2.78,-.20),.11,.045,K.led);
    }
  }
  // Each gallery returns along the atrium wall and leaves a full-height void at the glazing.
  const galleryEdge=col("#9e7651"),fascia=col("#514c46");
  for(let level=1;level<=5;level++){
    const front=level%2?58.3:57.5,ends=zRange(AG,front),y=Y0+level*FH;
    if(!ends)continue;
    const z0=ends[0]+.45,z1=ends[1]-.32,span=z1-z0;
    if(y+1.1>Math.min(roofH(front,z0),roofH(front,z1)))continue;
    box(ST,front-1.9,y-.47,(z0+z1)/2,3.8,span,.46,0,fascia);
    box(ST,front-.07,y-.34,(z0+z1)/2,.16,span,.34,0,galleryEdge);
    railSeg([front-.18,z0],y,[front-.18,z1],y,true);
  }
  // South of the ridge the hall meets the occupied wing. Its floor edges and
  // recessed partitions are visible behind the two-storey glazing modules.
  const partition=col("#b2a692"),door=col("#4d5452");
  for(let level=0;level<6;level++){
    const y=Y0+level*FH,z0=1295.22,z1=1304.17;
    const front=66.3+level%2*.43,span=z1-z0;
    if(y+1.25>=roofH(front,z1))continue;
    box(ST,front-5.55,y-.40,(z0+z1)/2,11.1,span,.40,0,fascia);
    box(ST,front-.11,y-.38,(z0+z1)/2,.22,span,.36,0,galleryEdge);
    const h=Math.min(FH-.38,roofH(front-4.2,z1)-y-.10);
    box(ST,front-4.2,y,(z0+z1)/2,.19,span,h,0,partition);
    for(let bay=0;bay<3;bay++){
      const z=z0+1.55+bay*2.91;
      box(ST,front-4.08,y+.12,z,.10,1.60,2.22,0,door);
      box(ST,front-4.02,y+.95,z,.065,.07,1.39,0,K.rail);
      box(ST,front-.37,y,z,.26,.30,h,0,laminate);
    }
    if(level>0)railSeg([front-.21,z0],y,[front-.21,z1],y,true);
  }
  for(const z of [1282.4,1288.0,1292.8]){
    const joint=[64,Y0+1.2,z];
    beam(ST,joint,[60.8,Y0+8.1,z],.33,.46,laminate);
    beam(ST,joint,[66.5,Y0+8.1,z],.33,.46,laminate);
  }
  for(let j=0;j<14;j++){
    yield;
    const z=1281.15+j*.96;
    const r=xRange(AG,z);if(!r)continue;
    const loft=t=>{
      const crest=.30+.24*j/13,curve=Math.exp(-Math.pow((t-crest)/.22,2));
      const x=lerp(r[0]+.45,r[1]-.52,t),y=Y0+6.45+2.84*curve+.22*Math.sin(2*Math.PI*t);
      const depth=.45+.27*curve;
      return [[x,y,z-.098],[x,y,z+.098],[x,y+depth,z+.098],[x,y+depth,z-.098]];
    };
    let old=loft(0);
    for(let k=1;k<=24;k++){
      const row=loft(k/24);
      for(let side=0;side<4;side++){
        const next=(side+1)%4;
        const normal=[[0,-1,0],[0,0,1],[0,1,0],[0,0,-1]][side];
        quad(ST,old[side],old[next],row[next],row[side],PP,PP,PP,PP,laminate,normal);
      }
      old=row;
    }
  }
  for(let level=2;level<6;level++){
    yield;
    const x=level%2?58.9:63.3,range=zRange(AG,x);if(!range)continue;
    const z0=range[0]+.18,z1=range[1]-.20,low=Y0+level*FH,high=low+FH*.5;
    if(high>Math.min(roofH(x,z0),roofH(x,z1))-.9)continue;
    const start=[x,low,z0],end=[x,high,z1];
    beam(ST,start,end,1.93,.29,railSteel);
    for(const sign of [-1,1]){
      const xr=x+sign*.91;
      for(let j=0;j<=7;j++){
        const t=j/7,y=lerp(low,high,t),z=lerp(z0,z1,t);
        beam(ST,[xr,y+.12,z],[xr,y+1.12,z],.046,.05,railSteel);
      }
      beam(ST,[xr,low+1.12,z0],[xr,high+1.12,z1],.06,.062,railSteel);
    }
  }

  // 다각형 단(top 높이), 옹벽(땅까지), 난간(낙차 1m 넘는 곳, skip 영역 제외)
  const CONNECT=[CROSS,TERR,PLZ];
  const terrace=(P,top,face,skip,uvT)=>{flat(ST,P,top,K.pave,uvT||PU);const s=Math.sign(area(P))||1;
    for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]),N=Math.max(1,Math.ceil(L/2));const [nx,nz]=nrm(a,c,s);
      const fc=face?face(nx,nz):K.conc;
      for(let j=0;j<N;j++){const t0=j/N,t1=(j+1)/N;const p0=[lerp(a[0],c[0],t0),lerp(a[1],c[1],t0)],p1=[lerp(a[0],c[0],t1),lerp(a[1],c[1],t1)];const g0=gh(p0[0],p0[1])-0.4,g1=gh(p1[0],p1[1])-0.4;
        const mx=(p0[0]+p1[0])/2+nx*0.6,mz=(p0[1]+p1[1])/2+nz*0.6;if(inBld(mx,mz))continue;
        if(Math.max(top-g0,top-g1)>0.25)quad(ST,[p0[0],Math.min(g0,top),p0[1]],[p1[0],Math.min(g1,top),p1[1]],[p1[0],top+0.12,p1[1]],[p0[0],top+0.12,p0[1]],[L*t0/4,g0/4],[L*t1/4,g1/4],[L*t1/4,(top+0.12)/4],[L*t0/4,(top+0.12)/4],fc,[nx,0,nz]);
        const drop=top-Math.min(gh(p0[0],p0[1]),gh(p1[0],p1[1]));if(drop<1.0)continue;if(skip&&skip(mx,mz))continue;
        railSeg([p0[0]-nx*0.15,p0[1]-nz*0.15],top,[p1[0]-nx*0.15,p1[1]-nz*0.15],top,true);}}};
  const otherDeck=P=>(x,z)=>{for(const Q of [PLZ,TERR,CROSS,LAND,...LANDS.map(l=>l.p)])if(Q!==P&&pip(x,z,Q))return true;for(const f of FLIGHTS){const dx=x-f.o[0],dz=z-f.o[1];const t=dx*f.u[0]+dz*f.u[1],s=-dx*f.u[1]+dz*f.u[0];if(t>=-0.3&&t<=f.len+0.3&&Math.abs(s)<=f.w/2+0.3)return true;}return false;};
  // 계단(직선 한 줄): o=위 끝 가운데, u=내려가는 방향
  const flight=(o,u,len,w,yT,yB,side)=>{const n=Math.max(1,Math.round((yT-yB)/0.165));const f={o,u,len,w,yT,yB,n};FLIGHTS.push(f);const px=-u[1],pz=u[0];
    for(let k=0;k<n;k++){const t0=k*len/n,t1=(k+1)*len/n,y=yT-(yT-yB)*(k+1)/n;const c=(t)=>[o[0]+u[0]*t,o[1]+u[1]*t];const a=c(t0),e=c(t1);
      const P4=[[a[0]-px*w/2,a[1]-pz*w/2],[e[0]-px*w/2,e[1]-pz*w/2],[e[0]+px*w/2,e[1]+pz*w/2],[a[0]+px*w/2,a[1]+pz*w/2]];
      quad(ST,[P4[0][0],y,P4[0][1]],[P4[1][0],y,P4[1][1]],[P4[2][0],y,P4[2][1]],[P4[3][0],y,P4[3][1]],PP,PP,PP,PP,k%2?K.wood:K.wood2,[0,1,0]);
      const yp=yT-(yT-yB)*k/n;quad(ST,[P4[0][0],y,P4[0][1]],[P4[3][0],y,P4[3][1]],[P4[3][0],yp,P4[3][1]],[P4[0][0],yp,P4[0][1]],PP,PP,PP,PP,sc(K.wood2,0.7),[-u[0],0,-u[1]]);
      for(const sg of [-1,1]){const q0=[a[0]+sg*px*w/2,a[1]+sg*pz*w/2],q1=[e[0]+sg*px*w/2,e[1]+sg*pz*w/2];const g0=gh(q0[0],q0[1])-0.4,g1=gh(q1[0],q1[1])-0.4;
        quad(ST,[q0[0],Math.min(g0,y),q0[1]],[q1[0],Math.min(g1,y),q1[1]],[q1[0],y+0.12,q1[1]],[q0[0],y+0.12,q0[1]],PP,PP,PP,PP,side||K.cort,[sg*px,0,sg*pz]);}}
    for(const sg of [-1,1]){if(f.noRail===sg)continue;const q0=[o[0]+sg*px*(w/2-0.1),o[1]+sg*pz*(w/2-0.1)],q1=[o[0]+u[0]*len+sg*px*(w/2-0.1),o[1]+u[1]*len+sg*pz*(w/2-0.1)];railSeg(q0,yT,q1,yB,false);}
    return f;};
  const landing=(P,y)=>{LANDS.push({p:P,y});};
  yield;
  // 광장 + 테라스
  const faceN=(nx,nz)=>nz<-0.6?K.cort:K.conc;
  // 북쪽 지그재그 데크 계단(먼저 등록해야 광장 난간이 열린다)
  {const gEnd=gh(80.5,1248);const D=Math.max(0.6,Y0-gEnd);const nF=D>6.5?3:D>3?2:1;const dh=D/nF;let y=Y0;
    const L0=[[86.4,1251.6],[88.8,1251.6],[88.8,1254.0],[86.4,1254.0]];landing(L0,Y0);
    const plan=[[[86.4,1252.8],[-1,0],[[78.0,1249.2],[80.4,1249.2],[80.4,1254.0],[78.0,1254.0]]],[[80.4,1250.4],[1,0],[[86.4,1246.8],[88.8,1246.8],[88.8,1251.6],[86.4,1251.6]]],[[86.4,1248.0],[-1,0],null]];
    for(let i=0;i<nF;i++){const [o,u,L]=plan[i];const yB=y-dh;flight(o,u,6.0,2.4,y,i===nF-1?gEnd+0.05:yB,null);y=yB;if(L&&i<nF-1)landing(L,y);}
    for(const l of LANDS)if(l.p!==L0||true)terraceSolid(l.p,l.y);}
  function terraceSolid(P,y){flat(ST,P,y,K.wood,()=>PP);const s=Math.sign(area(P))||1;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const [nx,nz]=nrm(a,c,s);const g0=gh(a[0],a[1])-0.4,g1=gh(c[0],c[1])-0.4;
      quad(ST,[a[0],Math.min(g0,y),a[1]],[c[0],Math.min(g1,y),c[1]],[c[0],y+0.12,c[1]],[a[0],y+0.12,a[1]],PP,PP,PP,PP,K.cort2,[nx,0,nz]);}}
  terrace(PLZ,Y0,faceN,otherDeck(PLZ));terrace(TERR,Y0,faceN,otherDeck(TERR));
  yield;
  // 잔디 화단(45cm, 화강석 테두리) + 나무 한 그루
  {const P=LAWN,s=Math.sign(area(P))||1;flat(ST,P,Y0+0.45,K.grass,()=>PP);for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const [nx,nz]=nrm(a,c,s);quad(ST,[a[0],Y0-0.05,a[1]],[c[0],Y0-0.05,c[1]],[c[0],Y0+0.5,c[1]],[a[0],Y0+0.5,a[1]],PP,PP,PP,PP,K.curb,[nx,0,nz]);}
  }
  const plazaTrees=[{x:78,y:Y0+.45,z:1261,width:2.8,height:4.5}];
  const bed=[[79.15,1304.9],[81.06,1305.2],[81.87,1316.2],[82.08,1318.1],
    [78.35,1320.0],[70.8,1319.35],[66.2,1318.35],[66.2,1317.8],[79.15,1317.8]];
  const bedY=(x,z)=>Math.max(gh(x,z),G.hAt(x,z))+.13;
  drape(ST,bed,.85,bedY,K.grass2,()=>PP);
  // An irregular row of pale stones separates the planted strip from the south approach.
  for(const [a,b] of [[bed[1],bed[2]],[bed[3],bed[4]],[bed[4],bed[5]]]){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.ceil(len/.91);
    for(let j=0;j<count;j++){
      const t=(j+.48)/count,x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t),y=bedY(x,z),h=.28+.17*(j%3);
      const color=col(["#94958b","#7f857c","#a7a99e"][j%3]);
      const base=Array.from({length:6},(_,k)=>{const a=(k+.21*j)*Math.PI/3;return [x+.49*Math.cos(a),y-.10,z+.36*Math.sin(a)];});
      for(let k=0;k<6;k++){
        const l=base[k],r=base[(k+1)%6],a=(k+.5+.21*j)*Math.PI/3;
        const crown=v=>[x+.15+(v[0]-x)*.62,y+h*.77+.055*Math.sin(7*v[2]),z-.07+(v[2]-z)*.58];
        const lc=crown(l),rc=crown(r),tip=[x+.12,y+h*.81,z-.055];
        quad(ST,l,r,rc,lc,PP,PP,PP,PP,color,[.82*Math.cos(a),.56,.82*Math.sin(a)]);
        quad(ST,lc,rc,tip,tip,PP,PP,PP,PP,color,[0,1,0]);
      }
    }
  }
  for(const [x,z,height,width] of [[80.0,1306.3,3.05,1.6],[80.7,1310.0,3.9,2.1],[80.7,1314.4,3.4,1.9],
    [78.2,1318.4,2.7,1.55],[74.6,1318.15,2.1,1.35],[70.7,1318.25,2.55,1.4]]){
    plazaTrees.push({x,z,y:bedY(x,z),height,width,yaw:x%2.6});
  }
  for(let i=0;i<9;i++){
    const z=1305.4+1.30*i,x=79.67+.055*i;
    plazaTrees.push({x,z,y:bedY(x,z),height:.61+.12*(i%3),width:1.09+.13*(i%4),yaw:i*.91});
  }
  for(const [x,z,turn] of [[77.4,1278.2,.45],[77.4,1285.3,2.2],[77.4,1300.0,1.1]]){
    box(ST,x,Y0+.015,z,1.25,1.25,.04,0,K.curb);
    plazaTrees.push({x,y:Y0+.035,z,height:4.5,width:2.4,yaw:turn});
    // Short tripod stakes remain at the bases of the newly planted trees.
    for(let j=0;j<3;j++){
      const a=turn+j*Math.PI*2/3;
      beam(ST,[x+.57*Math.cos(a),Y0+.05,z+.57*Math.sin(a)],[x+.07*Math.cos(a),Y0+1.30,z+.07*Math.sin(a)],.047,.05,K.wood2);
    }
  }
  for(const z of [1284.6,1294.2])box(ST,77.2,Y0,z,0.7,2.4,0.45,0,K.curb);
  for(const [x,z] of [[70,1257],[76,1255],[84,1255],[78.2,1270],[76.5,1278],[76.5,1302]]){box(ST,x,Y0,z,0.18,0.18,0.75,0,K.rail);box(LH,x,Y0+0.62,z,0.2,0.2,0.12,0,col("#fff0cc"));}
  // 아트리움 로비 바닥, 입구 불빛
  flat(ST,AG,Y0+0.02,K.pave2,PU);
  // 코르텐 곡면 담: NE 동쪽 모서리 아래를 감싼다
  {const C=[72.7,1272.2],Rr=3.4,a0=-0.75,a1=1.45,N=12,h=3.0;for(let i=0;i<N;i++){const t0=lerp(a0,a1,i/N),t1=lerp(a0,a1,(i+1)/N);const p0=[C[0]+Math.cos(t0)*Rr,C[1]+Math.sin(t0)*Rr],p1=[C[0]+Math.cos(t1)*Rr,C[1]+Math.sin(t1)*Rr];
      const tm=(t0+t1)/2,n=[Math.cos(tm),0,Math.sin(tm)];const k=i%2?K.cort:K.cort2;
      quad(ST,[p0[0],Y0-0.05,p0[1]],[p1[0],Y0-0.05,p1[1]],[p1[0],Y0+h,p1[1]],[p0[0],Y0+h,p0[1]],PP,PP,PP,PP,k,n);
      const q0=[C[0]+Math.cos(t0)*(Rr-0.2),C[1]+Math.sin(t0)*(Rr-0.2)],q1=[C[0]+Math.cos(t1)*(Rr-0.2),C[1]+Math.sin(t1)*(Rr-0.2)];
      quad(ST,[q1[0],Y0-0.05,q1[1]],[q0[0],Y0-0.05,q0[1]],[q0[0],Y0+h,q0[1]],[q1[0],Y0+h,q1[1]],PP,PP,PP,PP,k,[-n[0],0,-n[2]]);
      quad(ST,[p0[0],Y0+h,p0[1]],[p1[0],Y0+h,p1[1]],[q1[0],Y0+h,q1[1]],[q0[0],Y0+h,q0[1]],PP,PP,PP,PP,k,[0,1,0]);}}
  // 도로 위 데크 다리(광장 → 동쪽 착지): 나무 데크, 코르텐 옆판, 유리 난간, 아래 조명
  {const P=CROSS;const x0=88.0,x1=104.6;for(let x=x0;x<x1-1e-6;x+=0.6){const xa=x,xb=Math.min(x1,x+0.6);const q=clipRect(P,xa,1254.2,xb,1258.8);if(q.length<3)continue;
      for(let i=1;i<q.length-1;i++)tri(ST,[q[0][0],Y0,q[0][1]],[q[i][0],Y0,q[i][1]],[q[i+1][0],Y0,q[i+1][1]],PP,PP,PP,(Math.round(x/0.6)%2)?K.wood:K.wood2,(Math.round(x/0.6)%2)?K.wood:K.wood2,(Math.round(x/0.6)%2)?K.wood:K.wood2,[0,1,0]);}
    for(const [z,n] of [[1254.2,-1],[1258.8,1]]){const r=xRange(P,z+(n<0?0.01:-0.01));if(!r)continue;const a=[r[0],z],c=[r[1],z];
      quad(ST,[a[0],Y0-1.0,z],[c[0],Y0-1.0,z],[c[0],Y0+0.15,z],[a[0],Y0+0.15,z],PP,PP,PP,PP,K.cort,[0,0,n]);
      railSeg([a[0],z-n*0.15],Y0,[c[0],z-n*0.15],Y0,true);}
    flat(ST,P,Y0-1.0,K.soff,()=>PP,[0,-1,0]);
    for(let x=91;x<103;x+=3)box(LH,x,Y0-1.03,1256.5,0.6,0.25,0.02,0,col("#fff2d6"));
    STICKY.push({p:P,y:Y0,x0:88.9,x1:103.4});}
  yield;
  // 동쪽 착지, 엘리베이터 타워, 계단
  {landing(LAND,Y0);
    const e=ELEV,gb=gh(e.x,e.z)-0.3,top=Y0+4.2,hw=e.w/2;
    for(const [dx,dz] of [[-1,-1],[1,-1],[1,1],[-1,1]])box(ST,e.x+dx*(hw-0.12),gb,e.z+dz*(hw-0.12),0.24,0.24,top-gb,0,K.steel);
    for(let y=gb+3;y<top;y+=3)for(const [a,c] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]])beam(ST,[e.x+a[0]*hw,y,e.z+a[1]*hw],[e.x+c[0]*hw,y,e.z+c[1]*hw],0.14,0.2,K.steel);
    box(ST,e.x,top,e.z,e.w+0.4,e.w+0.4,0.35,0,K.steel);
    for(const [a,c,n] of [[[-1,-1],[1,-1],[0,0,-1]],[[1,-1],[1,1],[1,0,0]],[[1,1],[-1,1],[0,0,1]],[[-1,1],[-1,-1],[-1,0,0]]]){const pa=[e.x+a[0]*hw,e.z+a[1]*hw],pc=[e.x+c[0]*hw,e.z+c[1]*hw];
      quad(GA,[pa[0],gb+0.3,pa[1]],[pc[0],gb+0.3,pc[1]],[pc[0],top,pc[1]],[pa[0],top,pa[1]],[0,0],[1,0],[1,(top-gb)/FH],[0,(top-gb)/FH],gw,n);}
    box(LH,e.x,Y0+0.1,e.z,1.5,1.5,2.3,0,col("#fff4dd"));box(ST,e.x,Y0-0.25,e.z,1.6,1.6,0.25,0,K.deckG);
    ELEVR={x0:e.x-hw,x1:e.x+hw,z0:e.z-hw,z1:e.z+hw,lo:gh(e.x,e.z),hi:Y0,level:null,t:0,flip:false};
    // 계단: 착지 동쪽 끝에서 동쪽으로 내려간다(301동 앞 계단길 쪽)
    let foot=gh(ESTAIR.x0+5,(ESTAIR.z0+ESTAIR.z1)/2);for(let it=0;it<3;it++){const n=Math.max(1,Math.round((Y0-foot)/0.165));const run=n*0.31;foot=gh(ESTAIR.x0+run+0.3,(ESTAIR.z0+ESTAIR.z1)/2);}
    if(Y0-foot>0.3){const n=Math.round((Y0-foot)/0.165);flight([ESTAIR.x0,(ESTAIR.z0+ESTAIR.z1)/2],[1,0],n*0.31,ESTAIR.z1-ESTAIR.z0,Y0,foot+0.03,K.conc);}
    terrace(LAND,Y0,()=>K.conc,(x,z)=>otherDeck(LAND)(x,z)||(x>ELEVR.x0-0.4&&x<ELEVR.x1+0.4&&z>ELEVR.z0-0.4&&z<ELEVR.z1+0.4));}
  yield;
  // 312동으로 가는 검은 철골 트러스 다리(유리 지붕, 유리 옆면)
  {const [sx,sz]=TRUSS.s,[ex,ez]=TRUSS.e;const L0=Math.hypot(ex-sx,ez-sz),ux=(ex-sx)/L0,uz=(ez-sz)/L0,px=-uz,pz=ux;let tEnd=L0;
    for(let t=0;t<=L0;t+=0.2){if(pip(sx+ux*t,sz+uz*t,TERR)||pip(sx+ux*t,sz+uz*t,PLZ)){tEnd=t+0.5;break;}}
    const P=t=>[sx+ux*t,sz+uz*t],w=TRUSS.w/2,H=TRUSS.h,t0=-0.4;const at=(t,o,y)=>{const p=P(t);return [p[0]+px*o,y,p[1]+pz*o];};
    const deck=[[...P(t0)],[...P(tEnd)]];
    quad(ST,at(t0,-w,Y0),at(tEnd,-w,Y0),at(tEnd,w,Y0),at(t0,w,Y0),PP,PP,PP,PP,K.deckG,[0,1,0]);
    quad(ST,at(t0,-w,Y0-0.55),at(tEnd,-w,Y0-0.55),at(tEnd,w,Y0-0.55),at(t0,w,Y0-0.55),PP,PP,PP,PP,K.soff,[0,-1,0]);
    for(const o of [-w,w]){beam(ST,at(t0,o,Y0-0.3),at(tEnd,o,Y0-0.3),0.3,0.5,K.steel);beam(ST,at(t0,o,Y0+H),at(tEnd,o,Y0+H),0.3,0.35,K.steel);
      const nb=Math.max(2,Math.round((tEnd-t0)/2.5));for(let i=0;i<=nb;i++){const t=lerp(t0,tEnd,i/nb);beam(ST,at(t,o,Y0-0.3),at(t,o,Y0+H),0.22,0.22,K.steel);
        if(i<nb){const t2=lerp(t0,tEnd,(i+1)/nb);if(i%2)beam(ST,at(t,o,Y0-0.2),at(t2,o,Y0+H-0.1),0.16,0.16,K.steel);else beam(ST,at(t,o,Y0+H-0.1),at(t2,o,Y0-0.2),0.16,0.16,K.steel);}}
      const n=[px*Math.sign(o),0,pz*Math.sign(o)];const a=at(t0,o*0.98,Y0+0.05),c=at(tEnd,o*0.98,Y0+0.05),c2=at(tEnd,o*0.98,Y0+H-0.15),a2=at(t0,o*0.98,Y0+H-0.15);
      quad(GA,a,c,c2,a2,[0,0],[(tEnd-t0)/3,0],[(tEnd-t0)/3,(H-0.2)/FH],[0,(H-0.2)/FH],gw,n);}
    {const nb=Math.max(2,Math.round((tEnd-t0)/2.5));for(let i=0;i<=nb;i++){const t=lerp(t0,tEnd,i/nb);beam(ST,at(t,-w,Y0+H),at(t,w,Y0+H),0.16,0.2,K.steel);}}
    quad(GA,at(t0,-w,Y0+H+0.2),at(tEnd,-w,Y0+H+0.2),at(tEnd,w,Y0+H+0.2),at(t0,w,Y0+H+0.2),[0,0],[(tEnd-t0)/3,0],[(tEnd-t0)/3,2*w/3],[0,2*w/3],gw,[0,1,0]);
    beam(LH,at(t0,0,Y0+H-0.05),at(tEnd,0,Y0+H-0.05),0.12,0.04,col("#fff2d6"));
    const SP=[at(0.2,-w,0),at(tEnd-0.6,-w,0),at(tEnd-0.6,w,0),at(0.2,w,0)].map(q=>[q[0],q[2]]);STICKY.push({p:SP,y:Y0});
    API.truss={len:+L0.toFixed(1),tEnd:+tEnd.toFixed(1),deck:+Y0.toFixed(2),under:+(Y0-gh(P(tEnd/2)[0],P(tEnd/2)[1])).toFixed(1)};
    void deck;}
  yield;
  // 주차장: 아스팔트, 주차선, 화단 띠, 가로등, 출입 차단기
  const lotY=(x,z)=>Math.max(gh(x,z),G.hAt(x,z))+0.1;const stalls=[];
  drape(ST,LOT,3,lotY,K.asph,()=>PP,(x,z)=>((Math.floor(x/3)+Math.floor(z/3))%2)?K.asph:K.asph2);
  {const LI=inset(LOT,0.25);const inDrive=(x,z)=>x>DRIVE[0]&&x<DRIVE[2]&&z>DRIVE[1]&&z<DRIVE[3];
    const rows=[[1266.0,1271.0,-1],[1277.0,1282.0,1],[1283.2,1288.2,-1],[1294.2,1299.2,1],[1300.4,1305.4,-1],[1311.4,1316.4,1],[1317.6,1322.6,-1],[1328.6,1333.6,1]];
    const ln=(x0,z0,x1,z1)=>{const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz),nx=-dz/L*0.06,nz=dx/L*0.06;quad(ST,[x0-nx,lotY(x0,z0)+0.03,z0-nz],[x1-nx,lotY(x1,z1)+0.03,z1-nz],[x1+nx,lotY(x1,z1)+0.03,z1+nz],[x0+nx,lotY(x0,z0)+0.03,z0+nz],PP,PP,PP,PP,K.line,[0,1,0]);};
    for(const [za,zb,face] of rows){let xs=[];for(let x=9.5;x+2.5<=40;x+=2.5){const ok=[[x,za],[x+2.5,za],[x+2.5,zb],[x,zb]].every(q=>pip(q[0],q[1],LI)&&!inDrive(q[0],q[1]));if(!ok)break;xs.push(x);}
      if(!xs.length)continue;const xe=xs[xs.length-1]+2.5;for(const x of xs){ln(x,za,x,zb);stalls.push({x:x+1.25,z:(za+zb)/2,face});}ln(xe,za,xe,zb);
      const zl=face>0?za:zb;ln(9.5,zl,xe,zl);}
    // 화단 띠(서로 등을 댄 두 줄 사이)
    for(const [za,zb] of [[1282.0,1283.2],[1299.2,1300.4],[1316.4,1317.6]]){const xr=xRange(LI,za),xr2=xRange(LI,zb);if(!xr||!xr2)continue;const r=[9.5,za,9.5+2.5*Math.floor((Math.min(xr[1],xr2[1])-9.5)/2.5),zb];if(r[2]<=r[0])continue;
      const yb=(x,z)=>lotY(x,z)+0.18;for(let x=r[0];x<r[2]-1e-6;x+=2.5){const x1=Math.min(r[2],x+2.5);quad(ST,[x,yb(x,za),za],[x1,yb(x1,za),za],[x1,yb(x1,zb),zb],[x,yb(x,zb),zb],PP,PP,PP,PP,K.grass2,[0,1,0]);
        for(const [z,n] of [[za,-1],[zb,1]])quad(ST,[x,lotY(x,z)-0.05,z],[x1,lotY(x1,z)-0.05,z],[x1,yb(x1,z),z],[x,yb(x,z),z],PP,PP,PP,PP,K.curb,[0,0,n]);
        box(ST,x+1.25,yb(x+1.25,(za+zb)/2),(za+zb)/2,0.9,0.7,0.55,x,(x/2.5)%2?K.leaf:K.leaf2);}
      quad(ST,[r[0],lotY(r[0],za)-0.05,za],[r[0],lotY(r[0],zb)-0.05,zb],[r[0],yb(r[0],zb),zb],[r[0],yb(r[0],za),za],PP,PP,PP,PP,K.curb,[-1,0,0]);
      const lx=r[0]+0.6,lz=(za+zb)/2,ly=yb(lx,lz);box(ST,lx,ly,lz,0.16,0.16,6.5,0,K.rail);box(ST,lx+0.5,ly+6.4,lz,1.2,0.3,0.12,0,K.rail);box(LH,lx+0.6,ly+6.36,lz,0.9,0.22,0.04,0,col("#fff4e0"));}
    // 출입 차단기와 부스
    {const [x,z]=LOT_GATE,y=lotY(x,z);box(ST,x-2.6,y,z,1.8,1.8,2.5,0.5,K.conc);box(ST,x-2.6,y+2.5,z,2.2,2.2,0.15,0.5,K.steel);box(ST,x-1.2,y,z,0.3,0.3,1.0,0.5,col("#e0b020"));
      beam(ST,[x-1.2,y+0.95,z],[x+3.4,y+0.95,z-2.3],0.08,0.08,col("#e6e6e0"));box(LH,x-2.6+0.92,y+1.2,z,0.04,1.0,0.6,0.5,col("#ffe3b0"));}
    API.lot={stalls:stalls.length};}
  /* ── 재질, 메시 ── */
  const PT=yield* paveTex();
  const STM=new T.MeshLambertMaterial({color:"#ffffff",map:PT,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const LHM=new T.MeshBasicMaterial({color:"#8a8e91",vertexColors:true});
  const grp=new T.Group();grp.name="b303";
  const glass=new T.Mesh(toGeo(GA),glassM);glass.renderOrder=2;glass.name="b303-glass";
  yield;
  const site=new T.Mesh(toGeo(ST),STM);site.receiveShadow=true;site.castShadow=!MOBILE;site.name="b303-site";
  yield;
  const lights=new T.Mesh(toGeo(LH),LHM);lights.name="b303-lights";
  const near=new T.Group();near.name="b303-near";near.add(timber,site,lights);
  const trees=WoodlandTrees.instances("broad",plazaTrees);trees.castShadow=!MOBILE;trees.receiveShadow=true;near.add(trees);
  grp.add(glass,solar,near);
  const m=b.mesh;if(m.geometry)m.geometry.dispose();m.geometry=distantWings;m.material=wingM;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=true;m.receiveShadow=true;m.userData.b303=1;
  G.scene.add(grp);
  for(const o of [glass,solar,timber,site,lights])o.userData.b303=1;
  const setEnv=em=>{if(!em)return;for(const mm of [wingM,glassM,solarM]){mm.envMap=em;mm.needsUpdate=true;}};setEnv(env());
  for(const detail of [solar,glass,lights])window.Render?.prepareDetail?.(detail);
  addEventListener("gwanak:env",e=>setEnv(e&&e.detail&&e.detail.envMap));
  // 이름표, 높이 정보(다른 모듈이 b.bld.roofY 등을 읽는다)
  const TOP=BL.SE.top;b.h=TOP-Y0;b.H=TOP-b.ground;b.top=TOP;b.fl=7;b.floorSource="IDS 준공 자료 · 지상 7층";if(b.labelS)b.labelS.position.y=b.top+5;
  b.bld={roofY:BL.SE.roof,wallTop:Y0+7*FH,floorH:FH,anchor:Y0};
  API.meshes={wings:m,glass,solar,timber,site,lights,cars:null,group:grp};
  API.stats={Y0:+Y0.toFixed(2),roadTop:+roadTop.toFixed(2),clear:+(Y0-1.0-roadTop).toFixed(2),modules:nMod,timber:inst.length,stalls:stalls.length,
    tris:{wings:distantWings.attributes.position.count/3,glass:GA.p.length/9,solar:SA.p.length/9,site:ST.p.length/9,lights:LH.p.length/9},draws:7};
  sd=909;
  const parking=stalls.filter(()=>rnd()<(MOBILE?.45:.62)).map(s=>{
    const ry=(s.face>0?Math.PI:0)+(rnd()-.5)*.06,dx=Math.sin(ry)*2,dz=Math.cos(ry)*2;
    const rx=-Math.atan2(lotY(s.x+dx,s.z+dz)-lotY(s.x-dx,s.z-dz),4);
    return {x:s.x,z:s.z,rx,ry,y:lotY(s.x,s.z)};
  });
  API.meshes.cars=yield* CampusCars.placeSteps(near,parking,!MOBILE);
  API.stats.cars=parking.length;API.stats.draws+=API.meshes.cars.children.length;
  /* 걷는 높이: Roads.lift 감싸기(붙는 면, 엘리베이터 포함) */
  if(window.Roads&&Roads.lift&&!Roads.lift._b303){const orig=Roads.lift;let pY=null;
    const inSt=(sr,x,z)=>pip(x,z,sr.p)&&(sr.x0==null||(x>sr.x0&&x<sr.x1));
    const f=(x,z)=>{const P=G.P,isP=!!P&&x===P.x&&z===P.z;let s=surf(x,z);
      if(s==null)for(const sr of STICKY){if(inSt(sr,x,z)){if(isP&&pY!=null&&Math.abs(pY-sr.y)<1.6)s=sr.y;break;}}
      if(s==null&&isP&&ELEVR){const e=ELEVR;if(x>e.x0&&x<e.x1&&z>e.z0&&z<e.z1){const now=performance.now();if(e.level==null){e.level=pY!=null&&Math.abs(pY-e.hi)<Math.abs(pY-e.lo)?e.hi:e.lo;e.t=now;}
          else if(!e.flip&&now-e.t>1500){e.level=e.level===e.hi?e.lo:e.hi;e.flip=true;}s=e.level===e.hi?e.hi:null;}else{e.level=null;e.flip=false;}}
      const y=s==null?G.hAt(x,z)+orig(x,z):s;if(isP)pY=y;return y-G.hAt(x,z);};
    f._b303=1;Roads.lift=f;}
  /* 매 0.3초: 시야 밖 숨김, 밤 불빛 */
  const FAR=MOBILE?450:700;let lastE=-1;const dayC=new T.Color("#8a8e91"),nightC=new T.Color("#ffffff");
  const updateWings=FacadeOpening.streamFacade(b,distantWings,permanent,wingRange,
    ()=>Math.hypot(G.camera.position.x-C0[0],G.camera.position.z-C0[1]),closeWings,
    count=>{API.stats.tris.wings=count;});
  setInterval(()=>{try{const c=G.camera.position,d=Math.hypot(c.x-C0[0],c.z-C0[1]);const v=b.mesh.visible;updateWings();grp.visible=v;near.visible=v&&d<FAR;
    const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;if(Math.abs(e-lastE)>0.01){lastE=e;const k=clamp(e/0.8,0,1);
      const nb=window.NightLights&&!NightLights.off?Math.min(1,NightLights.bright*1.3):1;wingM.emissiveIntensity=e*1.05;woodM.emissiveIntensity=(0.015+k*0.1)*nb;/* 목재 틀이 밤에 통째로 주황으로 빛나던 것: 은은한 반사광만(렌더 2차) */glassM.emissiveIntensity=k*0.45*nb;LHM.color.copy(dayC).lerp(nightC,k);}}catch(err){}},300);
  API.ready=true;API._building=false;
  [0,4000,15000,45000].forEach(t=>setTimeout(scheduleClear,t));
  console.log("[B303]",JSON.stringify(API.stats));
}

/* ───────── 다른 모듈이 둔 것 정리: 광장, 다리 밑, 주차장, 건물 자리 ───────── */
function* clearSite(){if(!G||!API.ready)return;const C=[];const add=(P,ymax)=>C.push({p:P,b:bb(P),ymax});
  add(PLZ,Y0-0.3);add(TERR,Y0-0.3);add(CROSS,Y0-0.6);add(LAND,Y0-0.3);add(LOT,1e9);add(UNION,1e9);add([[77.5,1246.3],[89.3,1246.3],[89.3,1254.3],[77.5,1254.3]],Y0);
  {const [sx,sz]=TRUSS.s,[ex,ez]=TRUSS.e,L=Math.hypot(ex-sx,ez-sz),px=-(ez-sz)/L*2.6,pz=(ex-sx)/L*2.6;add([[sx-px,sz-pz],[ex-px,ez-pz],[ex+px,ez+pz],[sx+px,sz+pz]],Y0-0.3);}
  const bounds=bb(C.flatMap(c=>c.p));
  const hit=(x,y,z)=>{
    if(x<bounds[0]||z<bounds[1]||x>bounds[2]||z>bounds[3])return false;
    for(const c of C)if(y<=c.ymax&&x>=c.b[0]&&x<=c.b[2]&&z>=c.b[1]&&z<=c.b[3]&&pip(x,z,c.p))return true;
    return false;
  };
  const buildings=new Set(G.B.map(building=>building.ch?.im));
  const selectedRoots=new Set(),merged=new Set(),targets=[];
  G.scene.traverse(o=>{
    if(merged.has(o.parent))merged.add(o);
    if((o.name==="lm-steps"||o.name==="real-details")&&!selectedRoots.has(o.name)){
      selectedRoots.add(o.name);merged.add(o);
    }
    if(o.userData.b303||o===b.mesh||buildings.has(o))return;
    if(o.isInstancedMesh){
      if(o.instanceMatrix.usage!==T.DynamicDrawUsage&&!o.userData.sports)targets.push(o);
    }else if(o.isMesh&&merged.has(o))targets.push(o);
  });

  const A=new T.Vector3(),B=new T.Vector3(),D=new T.Vector3(),zero=new T.Matrix4().makeScale(0,0,0);
  let ni=0,nt=0;
  for(const o of targets){
    yield;
    o.updateMatrixWorld();
    if(o.isInstancedMesh){
      let dirty=false;
      for(let start=0;start<o.count;start+=256){
        // A slice only borrows the current data. setMatrixAt wakes actual edits.
        const a=o.instanceMatrix,matrices=window.MemDiet?.batchView?.(a)??a.array;
        for(let i=start,end=Math.min(o.count,start+256);i<end;i++){
          const k=i*16;
          if(matrices[k]===0&&matrices[k+5]===0)continue;
          A.fromArray(matrices,k+12).applyMatrix4(o.matrixWorld);
          if(hit(A.x,A.y,A.z)){o.setMatrixAt(i,zero);ni++;dirty=true;}
        }
        yield;
      }
      if(dirty)o.instanceMatrix.needsUpdate=true;
      continue;
    }
    const g=o.geometry,P=g.getAttribute("position"),idx=g.index;
    if(!P)continue;
    // Merged campus chunks already carry a geometry sphere. A triangle centroid
    // is inside it. Row norms also cover rotated, non-uniform parent scales.
    const sphere=g.boundingSphere;
    if(sphere&&P.version===0){
      const m=o.matrixWorld.elements,r=sphere.radius;
      A.copy(sphere.center).applyMatrix4(o.matrixWorld);
      const rx=r*Math.hypot(m[0],m[4],m[8]),rz=r*Math.hypot(m[2],m[6],m[10]);
      if(A.x+rx<bounds[0]||A.z+rz<bounds[1]||A.x-rx>bounds[2]||A.z-rz>bounds[3])continue;
    }
    const n=idx?idx.count:P.count;
    let dirty=false;
    for(let start=0;start<n;start+=3*256){
      for(let i=start,end=Math.min(n,start+3*256);i<end;i+=3){
        const a=idx?idx.getX(i):i,b1=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
        if(a===b1&&b1===c)continue;
        A.fromBufferAttribute(P,a).applyMatrix4(o.matrixWorld);
        B.fromBufferAttribute(P,b1).applyMatrix4(o.matrixWorld);
        D.fromBufferAttribute(P,c).applyMatrix4(o.matrixWorld);
        if(!hit((A.x+B.x+D.x)/3,(A.y+B.y+D.y)/3,(A.z+B.z+D.z)/3))continue;
        if(idx){idx.setX(i+1,a);idx.setX(i+2,a);}
        else{P.setXYZ(b1,P.getX(a),P.getY(a),P.getZ(a));P.setXYZ(c,P.getX(a),P.getY(a),P.getZ(a));}
        dirty=true;nt++;
      }
      yield;
    }
    if(dirty)(idx||P).needsUpdate=true;
  }
  API.cleared={inst:(API.cleared?.inst||0)+ni,tris:(API.cleared?.tris||0)+nt};
}
let activeClear=null,clearAgain=false;
function scheduleClear(){
  if(activeClear){clearAgain=true;return;}
  function* passes(){
    try{do{clearAgain=false;yield* clearSite();}while(clearAgain);}
    finally{activeClear=null;}
  }
  activeClear=passes();
  scheduleSteps("B303.clearSite",activeClear);
}
API.clearSite=()=>{
  if(activeClear){clearAgain=true;while(!activeClear.next().done){}}
  else{const pass=clearSite();while(!pass.next().done){}}
};

/* ───────── 시작 ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("B303",f,{dong:"303"}):f)(()=>scheduleSteps("B303.model",build(),e=>{console.warn("[B303]",e);API.error=String(e&&e.stack||e);API._building=false;})); /* 첫 화면 뒤 가까운 것부터 짓기(perf.js BuildQueue) */
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
