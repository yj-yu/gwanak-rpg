/* 우석경제관 (woosuk.js), 223동 절차 모델, 2026-11-29 매시간 개선 6회차
   campus.json 의 "우석경제관(223)" 외곽선(16꼭짓점)을 실제 건물 개요에 가깝게 다시 짓는다.
   - 근거:
     총동창신문 2018-07 '성기학 동문 100억 기부, 우석경제관 기공'(snua.or.kr/magazine?md=v&seqidx=8451): 2018-07-09 착공,
       지하 1층 지상 5층, 연면적 5,906㎡, 경제학부 첫 독립 건물(강의실, 연구실, 경제도서관).
     한국경제 2021-05-31 '기부금 113억 들였는데 7개월째 텅 빈 서울대 우석경제관'(제목): 2020년 가을 무렵 준공.
     국가미래전략원 안내(ifs.snu.ac.kr/en/about/directions): 223동 4층, 수의대 입구 보건대학원 정류장에서 정문 반대쪽으로 약 150m.
     tex/facades/facades.json "223" 메모(서울대 사진갤러리 3370, 참고만): 밝은 회색 석재 패널, 3m 간격 네모 창, 오른쪽 짙은 유리 상자 동.
   - 횡단보도 쪽에는 여섯 칸 연구실 창열과 물러난 연결부, 석재틀로 둘러싼 유리 강의실을 만들었다.
     반대편에는 강의실의 막힌 벽과 전층을 잇는 세로 차양이 있다. 입구 위치, 창 깊이와 옥상 설비는 비례 추정이다.
   - 충돌, 길찾기, 건물 카드, 내부 진입: b.p, b.door 그대로. b.mesh 의 지오메트리, 재질만 바꿈(클릭, 부수기 유지).
   - 그리기 호출: 본체(석재 외벽 아틀라스, 석재 마감, 유리) 3 + 세부(석재, 유리, 글자) 3 = 6.
     세부는 시야 거리(데스크톱 700m, 휴대폰 450m) 밖에서만 숨긴다. 휴대폰도 부품 수 같고 텍스처만 작게.
   - 텍스처는 모두 캔버스(내려받는 파일 없음). 외벽 512²(휴대폰 256²), 밤 불빛 128², 유리 128×256 두 장, 석재 128², 글자 512×128.
   - ?ws=0 이면 아무것도 안 한다(buildings.js 일반 생성).
   API: window.Woosuk = { ready, off, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.Woosuk={ready:false,off:QS.get("ws")==="0",stats:{}};
if(API.off)return;
const DONG="223";
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=223;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const FL=5,FH=3.85,PAR=.45,BAY=3.0,EXT=1.40;

/* ───────── 지오메트리 도우미 ───────── */
const {acc:Acc,tri,quad,addFillLight}=BuildingGeometry;
const toGeo=FacadeOpening.geometry;

function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function area(p){let a=0;for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length];a+=q[0]*r[1]-r[0]*q[1];}return a/2;}
/* 반평면 자르기(Sutherland-Hodgman): f(v) <= 0 인 쪽만 남김 */
function clipPoly(p,f){const out=[];for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length],fa=f(a),fc=f(c);
    if(fa<=0)out.push(a);if((fa<0&&fc>0)||(fa>0&&fc<0)){const t=fa/(fa-fc);out.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}}return out;}
function box(A,q,y0,w,h,d,ry,k,soffit=false){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]]];
  if(soffit)F.push([[0,-1,0],[[-w/2,0,-d/2],[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2]]]);
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];
    const L=vs.map(v=>{const p=P(v[0],v[1],v[2]);const uu=(v[0]+v[2])/4,vv=(y0+v[1])/4;return [p[0],p[1],p[2],nw[0],nw[1],nw[2],n[1]?p[0]/4:uu,n[1]?p[2]/4:vv,k*(n[1]>0?1:0.88)];});quad(A,L[0],L[1],L[2],L[3]);}}

/* ───────── 캔버스 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,clampV){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.wrapT=clampV?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=4;return t;}
/* 외벽 아틀라스: 위 절반 = 기준층 한 칸(3.0m × 3.8m), 아래 절반 = 1층과 드러난 아래층 한 칸.
   기준층: 밝은 회색 석재 패널(가로 줄눈 1.9m, 세로 줄눈 1.5m), 네모 창 폭 1.4m 0.9~2.9m(깊은 창 옆 그늘, 위 고정창 + 아래 여닫이).
   1층: 짙은 화강석 굽 0~0.35m, 석재, 큰 창 폭 2.2m 0.6~3.2m. u 0~0.2 는 창 없는 석재(짧은 벽에 씀) */
const UP_W0=0.9,UP_W1=2.9,UP_WW=1.4,GR_W0=0.6,GR_W1=3.2,GR_WW=2.2;
function stoneFill(g,x0,y0,w,h,px,py,k){g.fillStyle="#b9b8b2";g.fillRect(x0,y0,w,h);
  const pw=1.5*px,ph=1.9*py;
  for(let y=y0;y<y0+h;y+=ph)for(let x=x0;x<x0+w;x+=pw){const t=(0.95+rnd()*0.07)*(k||1);const r=200*t|0,gg=200*t|0,bb=195*t|0;
    g.fillStyle=`rgb(${r},${gg},${bb})`;g.fillRect(x+1,y+1,pw-2,ph-2);
    for(let i=0;i<pw*ph/60;i++){const v=rnd()<0.5?120:250;g.fillStyle=`rgba(${v},${v},${v},${0.05+rnd()*0.06})`;g.fillRect(x+rnd()*pw,y+rnd()*ph,1.2,1.2);}}
  g.fillStyle="rgba(70,70,68,0.35)";for(let y=y0;y<y0+h;y+=ph)g.fillRect(x0,y,w,1);for(let x=x0;x<x0+w;x+=pw)g.fillRect(x,y0,1,h);}
function facadeAtlas(S,lit){const [c,g]=cv(S,S);const H2=S/2,px=S/BAY,py=H2/FH;sd=lit?2232:223;
  const Y=(y,top)=>top+H2-y*py;
  if(lit){g.fillStyle="#000";g.fillRect(0,0,S,S);}
  const win=(top,w0,w1,ww,tr)=>{const xa=(BAY-ww)/2*px,xb=xa+ww*px,ya=Y(w1,top),yb=Y(w0,top);
    if(lit){if(rnd()<0.6){g.fillStyle=`rgb(${235+rnd()*20|0},${215+rnd()*30|0},${160+rnd()*50|0})`;g.fillRect(xa+3,ya+3,xb-xa-6,yb-ya-6);}return;}
    // 깊은 창 옆 그늘(왼쪽, 위), 유리, 블라인드, 반사
    g.fillStyle="#6d6c68";g.fillRect(xa-3,ya-3,xb-xa+6,yb-ya+6);
    g.fillStyle="#4a4946";g.fillRect(xa-3,ya-3,xb-xa+6,0.16*py);g.fillRect(xa-3,ya-3,0.14*px,yb-ya+6);
    const gr=g.createLinearGradient(0,ya,0,yb);gr.addColorStop(0,"#7b929e");gr.addColorStop(0.5,"#3e505c");gr.addColorStop(1,"#26313a");g.fillStyle=gr;g.fillRect(xa+3,ya+3,xb-xa-6,yb-ya-6);
    const dr=rnd();if(dr>0.35){g.fillStyle=`rgba(${228+rnd()*20|0},${224+rnd()*16|0},${210+rnd()*12|0},0.8)`;g.fillRect(xa+3,ya+3,xb-xa-6,(yb-ya)*(dr-0.3)*0.7);}
    g.fillStyle="rgba(255,255,255,0.13)";g.beginPath();g.moveTo(xa+(xb-xa)*0.15,ya+3);g.lineTo(xa+(xb-xa)*0.42,ya+3);g.lineTo(xa+(xb-xa)*0.2,yb-3);g.lineTo(xa+4,yb-3);g.fill();
    g.fillStyle="#3a3c3f";g.fillRect(xa,ya,xb-xa,3);g.fillRect(xa,yb-3,xb-xa,3);g.fillRect(xa,ya,3,yb-ya);g.fillRect(xb-3,ya,3,yb-ya);
    g.fillRect(xa,ya+(yb-ya)*tr,xb-xa,3);g.fillRect((xa+xb)/2-1.5,ya+(yb-ya)*tr,3,(yb-ya)*(1-tr));
    // 금속 창대와 빗물 얼룩
    g.fillStyle="#8d8f90";g.fillRect(xa-0.05*px,yb,xb-xa+0.1*px,0.05*py+1);g.fillStyle="rgba(0,0,0,0.22)";g.fillRect(xa-0.05*px,yb+0.05*py,xb-xa+0.1*px,2);
    for(let i=0;i<2;i++){const x=xa+rnd()*(xb-xa),w=2+rnd()*4;const sg=g.createLinearGradient(0,yb,0,yb+0.8*py);sg.addColorStop(0,"rgba(80,80,76,0.18)");sg.addColorStop(1,"rgba(80,80,76,0)");g.fillStyle=sg;g.fillRect(x,yb,w,0.8*py);}};
  // ── 기준층(위 절반)
  {const top=0;if(!lit){stoneFill(g,0,0,S,H2,px,py);g.fillStyle="rgba(0,0,0,0.12)";g.fillRect(0,Y(0.02,top)-1,S,2);}
    win(top,UP_W0,UP_W1,UP_WW,0.32);}
  // ── 1층(아래 절반)
  {const top=H2;if(!lit){stoneFill(g,0,top,S,H2,px,py,0.98);
      g.fillStyle="#57575a";g.fillRect(0,Y(0.35,top),S,0.35*py+1);for(let i=0;i<S*0.5;i++){g.fillStyle=`rgba(${rnd()<0.5?20:200},${rnd()<0.5?20:200},${rnd()<0.5?20:200},0.18)`;g.fillRect(rnd()*S,Y(0.35,top)+rnd()*0.35*py,1.5,1.5);}
      g.fillStyle="rgba(255,255,255,0.18)";g.fillRect(0,Y(0.35,top),S,1);}
    win(top,GR_W0,GR_W1,GR_WW,0.22);}
  return tx(c,true);}
function stoneTex(){const [c,g]=cv(128);sd=2018;g.fillStyle="#c9c8c2";g.fillRect(0,0,128,128);
  for(let i=0;i<2200;i++){const v=rnd()<0.5?90:255;g.fillStyle=`rgba(${v},${v},${v},${0.04+rnd()*0.07})`;g.fillRect(rnd()*128,rnd()*128,1+rnd()*1.5,1+rnd()*1.5);}
  g.fillStyle="rgba(80,80,76,0.3)";g.fillRect(0,0,128,1);g.fillRect(0,0,1,128);g.fillRect(0,64,128,1);return tx(c);}
/* 짙은 유리 상자: u 0..1 = 1.5m, v 0..1 = 한 층. 아래 0.12 = 층 사이 짙은 띠, 세로 멀리언, 짙은 회청색 반사 */
function glassTex(lit){const W=128,H=256,[c,g]=cv(W,H);sd=lit?2020:202;
  if(lit){g.fillStyle="#000";g.fillRect(0,0,W,H);if(true){g.fillStyle="#ffe0ae";g.fillRect(5,6,W-10,H*0.88-10);}g.fillStyle="#000";g.fillRect(0,H*0.45,W,3);return tx(c);}
  const gr=g.createLinearGradient(0,0,W*0.6,H);gr.addColorStop(0,"#889093");gr.addColorStop(0.4,"#596876");gr.addColorStop(0.75,"#38454d");gr.addColorStop(1,"#38474f");g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.fillStyle="rgba(255,255,255,0.12)";g.beginPath();g.moveTo(16,0);g.lineTo(52,0);g.lineTo(24,H*0.88);g.lineTo(6,H*0.88);g.fill();
  for(let i=0;i<5;i++){g.fillStyle=`rgba(${200+rnd()*40|0},${200+rnd()*40|0},${190+rnd()*40|0},${0.05+rnd()*0.07})`;g.fillRect(rnd()*W,H*0.3+rnd()*H*0.45,10+rnd()*30,6+rnd()*12);}
  g.fillStyle="#202427";g.fillRect(0,H*0.88,W,H*0.12);g.fillStyle="rgba(255,255,255,0.07)";g.fillRect(0,H*0.88,W,2);
  g.fillStyle="#2a2e31";g.fillRect(0,0,5,H);g.fillRect(W-5,0,5,H);g.fillRect(0,H*0.45,W,3);
  return tx(c);}
/* 글자판: 위 = 건물 이름(캐노피 앞면), 아래 오른쪽 = 동 번호 */
function signTex(){
  const [c,g]=cv(512,80);g.clearRect(0,0,512,80);
  g.font="700 57px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";g.textAlign="left";g.textBaseline="middle";
  g.fillStyle="#154477";g.fillText("우석경제관",8,42);
  const numberX=g.measureText("우석경제관").width+20;
  g.fillStyle="#538bbb";g.fillText("223",numberX,42);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
const U_FILL={value:new T.Color(0,0,0)};

/* ───────── 짓기 ───────── */
let G=null,b=null;
function build(){
  b=G.BYDONG&&G.BYDONG.get(DONG)||G.B.find(o=>o.dong===DONG);if(!b){console.warn("[WS] 223동 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const p=b.p.map(q=>[q[0],q[1]]);const s=area(p)>0?-1:1;
  const nOut=(a,c)=>{const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1e-6;return [(c[1]-a[1])/L*s,-(c[0]-a[0])/L*s,L];};
  {const [nx,nz]=nOut(p[0],p[1]);const mx=(p[0][0]+p[1][0])/2+nx*0.5,mz=(p[0][1]+p[1][1])/2+nz*0.5;if(pip(mx,mz,p))p.reverse();}
  const n=p.length;
  let gmin=1e9,gmax=-1e9;for(const v of p){const h=gh(v[0],v[1]);gmin=Math.min(gmin,h);gmax=Math.max(gmax,h);}
  const CX=b.c[0],CZ=b.c[1];

  // The two corners on the aerial mark the full width of the stone hood.
  const start=b.p[4],end=b.p[5],hallWidth=Math.hypot(end[0]-start[0],end[1]-start[1]);
  const AX=[(end[0]-start[0])/hallWidth,(end[1]-start[1])/hallWidth],NX=[-AX[1],AX[0]];
  const sOf=q=>(q[0]-start[0])*AX[0]+(q[1]-start[1])*AX[1];
  const dOf=q=>(q[0]-start[0])*NX[0]+(q[1]-start[1])*NX[1];
  const hallAt=(s,d)=>[start[0]+s*AX[0]+d*NX[0],start[1]+s*AX[1]+d*NX[1]];
  const smin=Math.min(...p.map(sOf)),smax=Math.max(...p.map(sOf));
  const entranceS=2.05; // Existing entrance landing on the crossing side.
  const ent=p.findIndex((a,i)=>{
    const c=p[(i+1)%n],normal=nOut(a,c);
    return normal[0]<-.5 && Math.min(sOf(a),sOf(c))<=entranceS && Math.max(sOf(a),sOf(c))>=entranceS;
  });
  const ei=ent<0?0:ent,EA=p[ei],EC=p[(ei+1)%n],[ENX,ENZ,EL]=nOut(EA,EC);
  const t=clamp((entranceS-sOf(EA))/(sOf(EC)-sOf(EA)||1),0,1);
  const EM=[EA[0]+(EC[0]-EA[0])*t,EA[1]+(EC[1]-EA[1])*t];
  const eFront=[EM[0]+ENX*8,EM[1]+ENZ*8];
  const sidewalkDatum=gh(...eFront);
  let landingY=sidewalkDatum+1.85;
  for(let d=0;d<=8;d+=1)for(const u of [-2.8,0,2.8]){
    const x=EM[0]+ENX*d+ENZ*u,z=EM[1]+ENZ*d-ENX*u;
    landingY=Math.max(landingY,gh(x,z)+.12+.18*Math.max(0,d-2));
  }
  // The courtyard entrance is one level above the downhill parking floor.
  // Window pitch and the auditorium roof were sighted from both road panoramas.
  const YT0=landingY-FH,YR=YT0+FL*FH-.32,YP=YR+PAR,YB=YP+EXT;
  const FMIN=-Math.max(0,Math.ceil((YT0-(gmin-0.6))/FH-0.02));

  // 남서쪽 벽(1213023869, 2026-08): 막힌 돌벽 상자가 안쪽 11.5m 까지 같은 높이로 이어지고, 그 밑은 모서리 4.2m 가 트인 통로,
  // 이어서 검은 유리 한 칸, 밝은 기둥, 짙은 유리 네 칸이다. 통로 바닥은 도로보다 2m 쯤 높고 검은 세로살 난간이 선다.
  const hallDepth=11.5,hallHeight=10.85,soffit=YB-hallHeight,glassDepth=2.45;
  const openCorner=4.2,porch=Math.max(soffit-5.4,gh(...hallAt(hallWidth-2,-1.5))+.5);
  const officeStart=.155,officeEnd=.574,linkS=smin+officeEnd*(smax-smin);
  const linkRoof=YT0+3.8*FH,terrace=YT0+4*FH,plantRoof=terrace+2.8;
  const linkDepth=12,plantDepth=26;
  const roofAt=(s,d)=>s<linkS?YP:s<0?(d<-linkDepth?YP:linkRoof):
    d>=-hallDepth?YB:d>=-plantDepth?terrace:plantRoof;

  const CW=Acc(),CC=Acc(),CG=Acc(),windowJobs=[];// 본체: 0 석재 외벽 아틀라스, 1 석재 마감, 2 유리
  const aoK=(y,g)=>clamp(0.74+0.26*(y-g)/2.2,0.74,1);
  const vGr=y0=>y=>clamp((y-y0)/FH*0.5,0.002,0.498);
  // 한 변 조각(a..c)을 높이 ya..yb 로. uf(점) = u
  const piece=(A,a,c,nx,nz,ya0,yc0,ya1,yc1,ua,uc,vf,kk,ga,gc)=>{const V=(x,z,y,u,g)=>[x,y,z,nx,0,nz,u,vf(y),kk*aoK(y,g)];
    quad(A,V(a[0],a[1],ya0,ua,ga),V(c[0],c[1],yc0,uc,gc),V(c[0],c[1],yc1,uc,gc),V(a[0],a[1],ya1,ua,ga));};
  const lerp2=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];
  // Photos 1–5 in SNU gallery 3370 face the crossing. Six office bays flank
  // the enclosed link and the box around the lecture-hall glass. Across the
  // building the auditorium walls are blind, with tall blades over the stair.
  const span=smax-smin;
  // The crossing is on the west side of the two long elevations.
  let physicalWindows=0;
  // September 2025 south panorama looks squarely onto original edge 5.
  // Stationing on the whole end keeps the central shaft aligned where the
  // stepped roof divides this single elevation into several clipped lengths.
  const capA=b.p[5],capB=b.p[6],capWidth=Math.hypot(capB[0]-capA[0],capB[1]-capA[1]);
  const capAxis=[(capB[0]-capA[0])/capWidth,(capB[1]-capA[1])/capWidth],capNormal=[-capAxis[1],capAxis[0]];
  function southEnd(a,c,nx,nz,y,h,f){
    if(nx*capNormal[0]+nz*capNormal[1]<.98)return false;
    const station=q=>(q[0]-capA[0])*capAxis[0]+(q[1]-capA[1])*capAxis[1];
    const offset=(a[0]-capA[0])*capNormal[0]+(a[1]-capA[1])*capNormal[1];
    if(Math.abs(offset)>1)return false;
    const u0=Math.min(station(a),station(c)),u1=Math.max(station(a),station(c));
    const angle=Math.atan2(capAxis[1],capAxis[0]),at=(s,d)=>[capA[0]+capAxis[0]*s+nx*d,capA[1]+capAxis[1]*s+nz*d];
    const panel=(left,right,low,high,d,glass,k)=>{
      const v=(s,height)=>{const q=at(s,d);return [q[0],height,q[1],nx,0,nz,s/(glass?capWidth:2.1),height/(glass?FH:1.49),k];};
      quad(glass?CG:CC,v(left,low),v(right,low),v(right,high),v(left,high));
    };
    const strips=[0,.349,.451,.562,.667,1];
    for(let j=0;j<strips.length-1;j++){
      const l=Math.max(u0,strips[j]*capWidth),r=Math.min(u1,strips[j+1]*capWidth);
      if(r-l<.01)continue;
      const center=j===2,side=j===0||j===4,lo=y+(center?.12:h*.24),hi=y+h-(center?.11:h*.27),
        d=f===0?-1.67:side?0:center?-.16:-.88;
      if(j===0&&y<soffit-.05){
        const e=Math.max(l,openCorner),top=Math.min(y+h,soffit),low=Math.max(y,porch);
        if(r-e<.01)continue;
        if(y<porch)panel(e,r,y,Math.min(top,porch),-.05,false,.56);
        if(top-low<.05)continue;
        panel(e,r,low,top,-.32,true,.5);
        const post=(s0,s1,k,t,o)=>{const m0=Math.max(e,s0),m1=Math.min(r,s1);if(m1-m0>.02)box(CC,at((m0+m1)/2,o),low,m1-m0,top-low,t,angle,k);};
        post(5.5,6.3,.86,.5,-.12);post(10.7,11.6,.86,.5,-.12);post(openCorner,openCorner+.12,.3,.4,-.12);
        for(const u of [7.35,8.4,9.45])post(u-.03,u+.03,.4,.16,-.25);
        for(const v of [soffit-3.1,soffit-.12])if(v>low&&v<top)box(CC,at((e+r)/2,-.25),v,r-e,.07,.14,angle,.4);
        continue;
      }
      if(side&&f>0){panel(l,r,y,y+h,d,false,.56);continue;}
      panel(l,r,y,y+h,d-.14,false,f===0?.31:center?.38:.59);panel(l,r,lo,hi,d,true,center?.78:.66);
      for(let u=Math.ceil(l/(center?.68:1.25))*(center?.68:1.25);u<r;u+=center?.68:1.25)
        box(CC,at(u,d+.03),lo,center?.115:.057,Math.max(.09,hi-lo),center?.35:.12,angle,center?.94:.51);
      for(const m of [.06,.54,.95])box(CC,at((l+r)/2,d+.05),y+h*m,r-l,.07,.16,angle,.81);
      if(f>0&&!center)box(CC,at((l+r)/2,-.45),y-.04,r-l,.42,.95,angle,.77);
      if(f===0)box(CC,at((l+r)/2,-.8),y+h-.17,r-l,.17,1.82,angle,.66);
    }
    return true;
  }
  function elevation(a,c,nx,nz,y0,f,fh) {
    if(southEnd(a,c,nx,nz,y0,fh,f))return;
    const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz);
    if(length<.004)return;
    const ux=dx/length,uz=dz/length;
    const long=Math.abs(ux*AX[0]+uz*AX[1])>.90;
    const street=long&&nx<-.5,rear=long&&nx>0.5;
    const splits=[0,length];
    const sa=(sOf(a)-smin)/span,sc=(sOf(c)-smin)/span;
    const breaks=street?[.091,.129,officeStart,officeEnd]:rear?[.56,.79]:[];
    // Align the six rows of office windows across survey-polygon edge splits.
    if(street&&f>=2)for(let column=1;column<6;column++)breaks.push(officeStart+column*(officeEnd-officeStart)/6);
    for(const fraction of breaks){
      const t=(fraction-sa)/(sc-sa);
      if(t>.002&&t<.998)splits.push(t*length);
    }
    splits.sort((a,b)=>a-b);
    for(let j=1;j<splits.length;j++){
      const x0=splits[j-1],len=splits[j]-x0,where=sa+(sc-sa)*(x0+len/2)/length;
      const link=street&&where>=officeEnd;
      const louver=rear&&where>.56&&where<.79;
      const office=street&&where>=officeStart&&where<officeEnd&&f>=2;
      const slit=street&&where>.091&&where<.129&&f>=2;
      const blind=rear&&!louver&&f>=2||street&&where<officeStart&&!slit&&f>1;
      const glazed=link||louver||f<=1;
      const count=blind||office||slit?1:Math.max(1,Math.round(len/(louver?.61:street&&f<2?2.30:glazed?1.54:3.35)));
      const pitch=len/count;
      for(let k=0;k<count;k++){
        const ySet=f===0?(street&&!link?-2.65:glazed?-1.75:-.5):link?-1.05:louver?-.32:0;
        const left=x0+k*pitch;
        const emit=(kind,points,normal,target)=>{
          const glass=kind==="glass",frame=kind==="frame";
          const normalX=ux*normal[0]+nx*normal[2],normalZ=uz*normal[0]+nz*normal[2];
          const v=points.map(([x,y,z])=>{
            const wx=a[0]+ux*(left+x)+nx*(z+ySet),wz=a[1]+uz*(left+x)+nz*(z+ySet);
            const u=glass?.18+.44*x/pitch:(left+x)/1.70;
            const tv=glass?.23+.47*y/FH:(f*FH+y)/1.7;
            const color=frame?(louver?.85:.25):kind==="reveal"?.78:
              link&&kind==="wall"?.22:1;
            return [wx,y+y0,wz,normalX,normal[1],normalZ,u,tv,color];
          });
          quad(target||(glass?CG:CC),...v);
        };
        if(blind||pitch<.4||fh<1.2){
          emit("wall",[[0,0,0],[pitch,0,0],[pitch,fh,0],[0,fh,0]],[0,0,1]);continue;
        }
        const ww=glazed?pitch-.065:slit?pitch*.74:pitch*.55;
        const o={left:(pitch-ww)/2,right:(pitch+ww)/2,
          bottom:glazed?(f===0?.05:louver?.035:street&&f===1?.78:.11):.73,top:fh-(glazed?(louver?.035:.15):.78),
          depth:louver?.47:glazed?.20:.31,frame:glazed?.05:.067,
          verticals:glazed?[]:[.49],horizontals:!glazed?[.38]:[],sillProjection:glazed?0:.07};
        FacadeOpening.surround(emit,pitch,fh,o);
        FacadeOpening.write(emit,o,"inset");
        windowJobs.push(A=>FacadeOpening.write((kind,points,normal)=>emit(kind,points,normal,A),o,"frame"));
        physicalWindows++;
        if(louver){
          const q=[a[0]+ux*(left+.03)+nx*.02,a[1]+uz*(left+.03)+nz*.02];
          box(CC,q,y0,.09,fh,.52,Math.atan2(uz,ux),.9);
        }
      }
      if(street&&!link&&f===1){
        const q=[a[0]+ux*(x0+len/2)-nx*1.35,a[1]+uz*(x0+len/2)-nz*1.35];
        box(CC,q,y0-.10,len,.74,2.85,Math.atan2(uz,ux),.93,true);
      }
      if(f===0&&len>1){
        // Close both reveals and the soffit at the recessed glazed ground floor.
        const offset=street&&!link?2.65:1.75;
        const q=[a[0]+ux*(x0+len/2)-nx*offset/2,a[1]+uz*(x0+len/2)-nz*offset/2];
        box(CC,q,y0+FH-.17,len,.17,offset,Math.atan2(uz,ux),.85,true);
        if(street||rear)for(let pi=0,npi=Math.max(1,Math.round(len/6));pi<npi;pi++){
          const x=x0+len*(pi+.5)/npi;box(CC,[a[0]+ux*x-nx*.27,a[1]+uz*x-nz*.27],y0,.34,FH,.46,Math.atan2(uz,ux),.78);
        }
      }
    }
  }


  // This curtain wall sits behind one continuous frame. Its mullions cross
  // the auditorium independently of the floors in the adjoining office.
  const angle=Math.atan2(AX[1],AX[0]);
  const panel=(A,s0,s1,y0,y1,d,k,u0,u1,v0,v1)=>{
    const v=(s,y,u,v)=>{const [x,z]=hallAt(s,d);return [x,y,z,NX[0],0,NX[1],u,v,k];};
    quad(A,v(s0,y0,u0,v0),v(s1,y0,u1,v0),v(s1,y1,u1,v1),v(s0,y1,u0,v1));
  };
  const hallBox=(s,d,y,w,h,depth,k)=>box(CC,hallAt(s,d),y,w,h,depth,angle,k,true);
  const rim=.43,sill=.45,lintel=.52,inner=hallWidth-2*rim,panes=14;
  hallBox(hallWidth/2,-hallDepth/2,soffit,hallWidth,sill,hallDepth,.79);
  hallBox(hallWidth/2,-hallDepth/2,YB-lintel,hallWidth,lintel,hallDepth,.83);
  for(const s of [rim/2,hallWidth-rim/2])hallBox(s,-hallDepth/2,soffit+sill,rim,hallHeight-sill-lintel,hallDepth,.77);
  // The deep roof lining and side returns are dark behind the thin stone rim.
  hallBox(hallWidth/2,-glassDepth/2-.04,YB-lintel-.03,inner,.03,glassDepth-.04,.27);
  for(const s of [rim+.012,hallWidth-rim-.012]){
    hallBox(s,-glassDepth/2-.04,soffit+sill,.024,hallHeight-sill-lintel,glassDepth-.04,.38);
  }
  const paneLow=soffit+sill,paneHigh=YB-lintel;
  for(let i=0;i<panes;i++){
    const left=rim+i*inner/panes,right=rim+(i+1)*inner/panes;
    panel(CG,left,right,paneLow,paneHigh,-glassDepth,.96,.22,.49,.20,.78);
    if(i)hallBox(left,-glassDepth+.055,paneLow,.062,paneHigh-paneLow,.10,.48);
  }
  for(const v of [.17,.43,.69,.87]){
    hallBox(hallWidth/2,-glassDepth+.035,paneLow+v*(paneHigh-paneLow),inner,.055,.07,.46);
  }
  // Recessed glazing and slender columns support the suspended hall above the slope.
  const podiumBack=-4.2,podiumBottom=YT0+FMIN*FH;
  for(let i=0;i<10;i++){
    const l=i*hallWidth/10,r=(i+1)*hallWidth/10;
    panel(CG,l,r,podiumBottom,soffit,podiumBack,.69,.52,.71,.22,.74);
    hallBox(l+.035,podiumBack+.06,podiumBottom,.068,soffit-podiumBottom,.11,.33);
  }
  for(const s of [.7,hallWidth-.7]){
    const q=hallAt(s,-1.6),ground=gh(...q)-.14;
    hallBox(s,-1.6,ground,.41,soffit-ground,.52,.46);
  }
  hallBox(hallWidth/2,podiumBack+.03,soffit-.93,hallWidth,.13,.14,.30);
  // 상자 밑 통로 바닥과 검은 난간
  hallBox(hallWidth/2,-openCorner/2,porch-.35,hallWidth,.35,openCorner,.74);
  hallBox(hallWidth/2,.02,porch-1.5,hallWidth,1.2,.16,.62);hallBox(hallWidth+.02,-openCorner/2,porch-1.5,.16,1.2,openCorner,.62);
  for(const h of [.12,1.04])hallBox(hallWidth*.62,-.05,porch+h,hallWidth*.76,.05,.05,.12),hallBox(hallWidth-.05,-openCorner/2,porch+h,.05,.05,openCorner,.12);
  for(let u=hallWidth*.24;u<hallWidth;u+=.16)hallBox(u,-.05,porch+.12,.022,.94,.022,.12);
  for(let u=.1;u<openCorner;u+=.16)hallBox(hallWidth-.05,-u,porch+.12,.022,.94,.022,.12);
  // A pale sill sits below the double-height dark glazing behind the planted bank.
  hallBox(hallWidth/2,podiumBack+.01,YT0-.15,hallWidth,1.36,.26,.82);

  const cutS=q=>sOf(q),cutLink=q=>sOf(q)-linkS;
  const cutFront=q=>dOf(q)+hallDepth,cutBack=q=>dOf(q)+plantDepth,cutBridge=q=>dOf(q)+linkDepth,cutCorner=q=>dOf(q)+openCorner;
  for(let i=0;i<n;i++){
    const a=p[i],c=p[(i+1)%n],[nx,nz,L]=nOut(a,c),cuts=[0,1];
    for(const plane of [cutS,cutLink,cutFront,cutBack,cutBridge,cutCorner]){
      const f=plane(a),g=plane(c);
      if(f*g<0){const t=f/(f-g);if(t>.0001&&t<.9999)cuts.push(t);}
    }
    cuts.sort((a,b)=>a-b);
    for(let j=1;j<cuts.length;j++){
      const t0=cuts[j-1],t1=cuts[j],a0=lerp2(a,c,t0),a1=lerp2(a,c,t1),mid=lerp2(a0,a1,.5);
      const station=sOf(mid),depth=dOf(mid),underHall=station>=-.01&&depth>=-hallDepth+.01;
      const front=underHall&&nx*NX[0]+nz*NX[1]>.95;
      if(front||t1-t0<.0001)continue;
      const corner=underHall&&depth>-openCorner&&nx*capNormal[0]+nz*capNormal[1]>.98;
      // The upper masonry returns are already closed by the two jambs.
      const top=underHall?soffit:roofAt(station,depth)-.28;
      const ga=gh(...a0),gc=gh(...a1);
      for(let f=FMIN;YT0+f*FH<top-.02;f++){
        const y=YT0+f*FH,end=Math.min(y+FH,top);
        if(ga-.6>=end&&gc-.6>=end)continue;
        if(f>=0){elevation(a0,a1,nx,nz,y,f,end-y);continue;}
        if(corner)continue;
        const ya=clamp(ga-.6,y,end),yc=clamp(gc-.6,y,end);
        const A=station>=0&&f<0?CC:CW,tiles=Math.max(1,Math.round(L/BAY));
        piece(A,a0,a1,nx,nz,ya,yc,end,end,t0*tiles,t1*tiles,vGr(y),.93,ga,gc);
      }
    }
  }
  // Each roof patch has its own parapet. Only the seven-metre-deep hood
  // reaches the top of the lecture wing; behind it are a terrace and plant.
  const keep=(poly,plane,positive)=>clipPoly(poly,q=>plane(q)*(positive?-1:1));
  const pS=keep(p,cutLink,false),bridge=keep(keep(p,cutLink,true),cutS,false),south=keep(p,cutS,true);
  const roofs=[
    [pS,YP,.68],[keep(bridge,cutBridge,true),linkRoof,.67],[keep(bridge,cutBridge,false),YP,.68],
    [keep(keep(south,cutFront,false),cutBack,true),terrace,.59],[keep(south,cutBack,false),plantRoof,.56]
  ];
  for(const [poly,h,k] of roofs){
    if(poly.length<3)continue;
    const deck=h-.28,points=poly.map(q=>new T.Vector2(...q)),first=CC.c.length;
    const v=q=>[q[0],deck,q[1],0,1,0,q[0]/4,q[1]/4,k];
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(points,[]))tri(CC,v(poly[a]),v(poly[b]),v(poly[c]));
    if(h===terrace){
      for(let i=first;i<CC.c.length;i+=3){CC.c[i]*=.89;CC.c[i+1]*=.64;CC.c[i+2]*=.52;}
    }
    for(let j=0;j<poly.length;j++){
      const a=poly[j],c=poly[(j+1)%poly.length],[nx,nz,L]=nOut(a,c),mid=lerp2(a,c,.5);
      if(L<.04)continue;
      const next=[mid[0]+nx*.09,mid[1]+nz*.09],adjacent=pip(...next,p)?roofAt(sOf(next),dOf(next)):0;
      if(adjacent>=h-.01)continue;
      const base=adjacent||deck,ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
      box(CC,[mid[0]-nx*.10,mid[1]-nz*.10],base,L,h-base,.20,ry,.9);
    }
  }
  // Aerial view: low raised beds on the terrace, ventilation rows at the back.
  for(const s of [2.7,13.7])hallBox(s,-17.0,terrace-.28,1.16,.28,11.0,.54);
  for(const s of [2.8,5.4,8.0,10.6,13.2]){
    hallBox(s,-29.2,plantRoof-.28,1.85,.63,2.1,.71);
    hallBox(s,-29.2,plantRoof+.35,1.30,.09,1.40,.40);
  }
  // Close the high shell where its west-facing glass hall meets the terrace.
  const rearHall=hallAt(hallWidth/2,-hallDepth+.10);
  box(CC,rearHall,terrace,hallWidth,YB-terrace,.20,angle,.79);
  /* 세부(시야 거리 밖에서만 숨김): 캐노피, 앞마당 포장과 계단, 글자, 옥상 설비, 유리 상자 세로 핀 */
  const XC=Acc(),XG=Acc(),XS=Acc();
  const EU=[(EC[0]-EA[0])/EL,(EC[1]-EA[1])/EL],ery=Math.atan2(EU[1],EU[0]);
  const atEntry=(along,out)=>[EM[0]+EU[0]*along+ENX*out,EM[1]+EU[1]*along+ENZ*out];
  const stairW=5.5,landing=2.25,run=6;
  box(XC,atEntry(0,.60),landingY-.24,stairW,.24,3.3,ery,.88);
  const bottom=gh(...atEntry(0,landing+run)),rise=Math.max(.25,landingY-bottom);
  const steps=Math.max(2,Math.round(rise/.16)),tread=run/steps;
  for(let step=0;step<steps;step++){
    const d=landing+(step+.5)*tread,y=landingY-(step+1)*rise/steps;
    box(XC,atEntry(0,d),y-.23,stairW,.23,tread+.018,ery,.86);
    for(const side of [-1,1])box(XC,atEntry(side*(stairW/2+.12),d),y-.21,.24,.60,tread+.018,ery,.78);
  }
  // Continue the entrance paving to the public footway. A coarse DEM slopes
  // behind the kerb here, so tessellate and drape the paving on the walk surface.
  const approach=(u,d)=>{
    const [x,z]=atEntry(u,d),g=gh(x,z),surface=window.Roads?.surfaceH?.(x,z);
    return [x,Math.max(g,Number.isFinite(surface)?surface:g)+.085,z,0,1,0,u/3,d/3,.85];
  };
  for(let d=landing+run;d<24;d+=1){
    for(let u=-3;u<3;u+=1)quad(XC,approach(u,d),approach(u+1,d),approach(u+1,d+1),approach(u,d+1));
    const q=atEntry(0,d+1);if(window.Roads?.isRoad?.(...q))break;
  }
  // The office roof projects in front of a dark recess. Slender steel posts
  // carry its outer edge. The adjoining glass hall has its own deeper frame.
  for(let i=0;i<n;i++){
    const a=p[i],c=p[(i+1)%n],[nx,nz,L]=nOut(a,c),sa=(sOf(a)-smin)/span,sc=(sOf(c)-smin)/span;
    if(nx>-.50||Math.abs(sa-sc)<.015)continue;
    const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
    const faceAt=(t,d)=>{
      const v=lerp2(a,c,(t-sa)/(sc-sa));return [v[0]+nx*d,v[1]+nz*d];
    };
    const l=Math.max(officeStart-.02,Math.min(sa,sc)),r=Math.min(officeEnd,Math.max(sa,sc));if(l>=r)continue;
    const len=L*(r-l)/Math.abs(sc-sa);
    box(XC,faceAt((l+r)/2,.36),YP+.68,len,.30,2.12,ry,.94,true);
    box(XC,faceAt((l+r)/2,-.69),YP-.08,len,.79,.15,ry,.34);
    const posts=Math.max(1,Math.round(len/2.3));
    for(let j=0;j<posts;j++)box(XC,faceAt(l+(j+.5)*(r-l)/posts,.97),YP,.10,.68,.12,ry,.43);
  }
  // The gallery close-up places the blue name and pale-blue number together
  // above the last office bays, just below the upper overhang.
  const signAt=smin+(officeEnd-.09)*span;
  for(let i=0;i<n;i++){
    const a=p[i],c=p[(i+1)%n],[nx,nz]=nOut(a,c),sa=sOf(a),sc=sOf(c);
    if(nx>-.50||Math.abs(sc-sa)<8||signAt<Math.min(sa,sc)||signAt>Math.max(sa,sc))continue;
    const m=lerp2(a,c,(signAt-sa)/(sc-sa)),rx=nz,rz=-nx;
    const v=(x,y,u,t)=>[m[0]+nx*.025+rx*x,y,m[1]+nz*.025+rz*x,nx,0,nz,u,t,1];
    quad(XS,v(-3.65,YR-.68,0,0),v(3.65,YR-.68,1,0),v(3.65,YR+.46,1,1),v(-3.65,YR+.46,0,1));
    break;
  }
  // 옥상(석재 쪽): 계단실 겸 기계실, 루버 가림벽 상자, 실외기, 태양광 줄
  const RY=YP-.28;const roofSpots=[];
  {const xs=pS.map(v=>v[0]),zs=pS.map(v=>v[1]);const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);sd=2233;
    const ins=(x,z,r)=>{if(!pip(x,z,pS))return false;for(let i=0;i<pS.length;i++){const A=pS[i],B=pS[(i+1)%pS.length];const dx=B[0]-A[0],dz=B[1]-A[1],L2=dx*dx+dz*dz||1;const t=clamp(((x-A[0])*dx+(z-A[1])*dz)/L2,0,1);if(Math.hypot(A[0]+dx*t-x,A[1]+dz*t-z)<r+1.4)return false;}return true;};
    const tryPut=r=>{for(let k=0;k<80;k++){const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0);if(!ins(x,z,r))continue;if(roofSpots.some(s2=>Math.hypot(s2[0]-x,s2[1]-z)<s2[2]+r+0.8))continue;roofSpots.push([x,z,r]);return [x,z];}return null;};
    const ry0=Math.atan2(AX[1],AX[0]);
    if(!window.RoofKit?.own("223")){{const v=tryPut(4.2);if(v){box(XC,v,RY,7.2,3.4,4.8,ry0,0.94);box(XC,v,RY+3.4,7.5,0.18,5.1,ry0,0.7);}}
    {const v=tryPut(3.6);if(v){// 루버 가림벽: 석재 틀 + 유리 텍스처 아래 띠(짙은 루버 느낌)
      box(XC,v,RY,6.0,2.2,4.0,ry0,0.72);}}
    for(let k=0;k<4;k++){const v=tryPut(1.6);if(!v)break;for(let j=-1;j<=1;j++)box(XC,[v[0]+Math.cos(ry0)*j*1.15,v[1]+Math.sin(ry0)*j*1.15],RY,0.95,0.9,0.7,ry0,0.84);}
    // 태양광: 남쪽으로 기운 패널 줄(유리 텍스처 짙은 띠 v 0.9~1)
    for(let k=0;k<3;k++){const v=tryPut(2.6);if(!v)break;const w=5.0,d=1.6,h0=0.4,h1=1.1;const cs=Math.cos(ry0),sn=Math.sin(ry0);
      const P=(lx,lz,y)=>[v[0]+lx*cs-lz*sn,y,v[1]+lx*sn+lz*cs];const a=P(-w/2,-d/2,RY+h1),c=P(w/2,-d/2,RY+h1),e=P(w/2,d/2,RY+h0),f=P(-w/2,d/2,RY+h0);
      quad(XG,[...a,0,1,0,0,0.9,0.8],[...c,0,1,0,3,0.9,0.8],[...e,0,1,0,3,0.99,0.8],[...f,0,1,0,0,0.99,0.8]);
      box(XC,[(a[0]+e[0])/2,(a[2]+e[2])/2],RY,w*0.9,h0,0.12,ry0,0.6);}}}

  /* 재질, 메시 */
  const S=MOBILE?256:512;
  const MW=addFillLight(new T.MeshLambertMaterial({color:"#ffffff",map:facadeAtlas(S,false),vertexColors:true,emissive:0xffd59a,emissiveMap:facadeAtlas(128,true),emissiveIntensity:0}),U_FILL);
  const MC=addFillLight(new T.MeshLambertMaterial({color:"#ffffff",map:stoneTex(),vertexColors:true}),U_FILL);
  const MG=addFillLight(new T.MeshPhongMaterial({color:"#ffffff",map:glassTex(false),vertexColors:true,specular:0x6a7a88,shininess:70,emissive:0xffd59a,emissiveMap:glassTex(true),emissiveIntensity:0}),U_FILL);
  const MS=new T.MeshLambertMaterial({map:signTex(),transparent:true,alphaTest:0.25,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const geo=toGeo([[CW,0],[CC,1],[CG,2]]);
  if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=[MW,MC,MG];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.woosuk=1;m.updateMatrixWorld(true);
  const det=new T.Mesh(toGeo([[XC,0],[XG,1],[XS,2]]),[MC,MG,MS]);det.name="woosuk-detail";det.castShadow=true;det.receiveShadow=true;m.add(det);

  b.fl=FL;b.h=window.CampusRegister?.[DONG]?.height??26.7;b.ground=gmin;b.top=YB;b.H=YB-gmin;if(b.labelS)b.labelS.position.y=b.top+5;
  b.woosuk={YT0,YR};

  /* 매 0.3초: 세부 거리 숨김, 밤 창문, 채움빛 */
  function* frames(){
    const A=Acc();
    for(const add of windowJobs){add(A);yield;}
    windowJobs.length=0;return toGeo([[A,1]]);
  }
  const updateWindows=FacadeOpening.streamFacade(b,geo,geo.index.count,MOBILE?140:240,
    ()=>Math.hypot(G.camera.position.x-CX,G.camera.position.z-CZ),frames,
    count=>{API.stats.tris=count+det.geometry.index.count/3;});
  const NEAR=MOBILE?450:700;let hemi=null;
  const tick=()=>{try{updateWindows();const c=G.camera.position,d=Math.hypot(c.x-CX,c.z-CZ);det.visible=d<NEAR&&m.visible&&!b.collapsed;
    const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;MW.emissiveIntensity=e*1.1;MG.emissiveIntensity=e*0.85;
    if(!hemi)G.scene.traverse(o=>{if(o.isHemisphereLight&&!hemi)hemi=o;});
    if(hemi){const fk=(window.BUILDINGS&&BUILDINGS.fillK)||1.4;U_FILL.value.copy(hemi.color).lerp(hemi.groundColor,0.35).multiplyScalar(hemi.intensity*fk);}
    API.stats.draws=(m.visible?3:0)+(det.visible?3:0);}catch(err){}};
  setInterval(tick,300);tick();
  API.mesh=m;API.detail=det;
  API.stats=Object.assign(API.stats,{YT0:+YT0.toFixed(2),lower:-FMIN,YR:+YR.toFixed(2),ground:[+gmin.toFixed(2),+gmax.toFixed(2)],ent,entMid:[+EM[0].toFixed(1),+EM[1].toFixed(1)],
    axis:[+AX[0].toFixed(2),+AX[1].toFixed(2)],glassLen:+hallWidth.toFixed(2),windows:physicalWindows,roofKit:roofSpots.length,tris:(geo.index.count+det.geometry.index.count)/3,tex:S});
  API.ready=true;console.log("[WS]",JSON.stringify(API.stats));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=window.BuildQueue?BuildQueue.wrap("WS",{dong:"223"},()=>{try{build();}catch(e){console.warn("[WS]",e);API.error=String(e);}}):()=>{try{build();}catch(e){console.warn("[WS]",e);API.error=String(e);}};
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
