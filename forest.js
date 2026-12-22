/* forest.js — 관악산 숲을 메모리 적게 빽빽하게 (2026-11-29, 숲 스레드)
   사용자: "메모리 덜 잡아먹는 방법으로 숲을 표현할수 있을까? 산이라 나무가 많아야 되는데 듬성듬성한데"
           → 수정 지시 "산은 텍스쳐로 나무가 많은거처럼 하게 하고, 길에 있는 나무만 object로 넣어"
   ① 산, 숲(주력): 지형 재질 셰이더가 숲 마스크(작은 RG8 텍스처 하나)를 읽어 숲 안쪽 지면을 몇 m 들어 올리고(카메라 22m 안은 0),
      세포 잡음으로 수관 덩어리 색, 틈 그늘, 가짜 노멀을 그린다. 지오메트리 추가 없음. 계절 색(봄 연두, 꽃, 여름 짙은 녹색, 가을 단풍, 겨울 앙상+눈).
   ② 3D 나무는 길가만: index.html 이 뿌리던 숲 나무(최대 8000)는 길(차도, 인도, 계단)에서 12m 안 것만 남긴다(Forest.thin).
      공원과 잔디의 나무, 가로수, 숲 나무가 같은 사진 아틀라스를 공유한다. 줄기와 잎을 한 메시로 그린다.
   ③ 보통, 높음은 플레이어 둘레 고리(90/130m) 안의 길가 숲 띠(길에서 9~10m)를 격자+해시 위치의 진짜 나무로 촘촘히 채운다.
      render.js '가까운 나무 복사본'(고정 크기 InstancedMesh) 빈칸에 넣으므로 그리기 호출, 버퍼 0 추가. 차도, 인도(Roads.blocked), 건물 2.5m, 
      체육시설, 잔디, 광장(마스크에서 뺌)은 피한다. 낮음은 반경과 밀도를 줄여 길가 나무를 표시한다.
   ④ 지도 밖 산: Copernicus GLO-30 지표고와 Sentinel-2 자연색 영상으로 관악산과 주변 시가지를 잇는다.
   ?forest=0은 숲 지형과 나무 솎기를 끈다. window.Forest {off, stats(), masks}. 측정 tests/forestshots.js. */
(function(){
"use strict";
const T=window.THREE;const QS=new URLSearchParams(location.search);
const API=window.Forest={off:!T||QS.get("forest")==="0",stats:()=>({off:true})};
if(API.off)return;
const MOBILE=window.__isMobile??(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||Math.min(screen.width,screen.height)<760);
const GFXOFF=/^(0|off)$/.test(QS.get("gfx")||"");
// 품질별: 근경 고리 반경, 격자 간격, 지붕 들어 올림 높이, 세포 잡음 쓰기
// band: 근경 고리에서 진짜 나무를 채우는 길가 띠 폭(m, 0 = 고리 안 씀). 낮음은 셰이더와 작은 고리를 쓴다.
// 정점 들어 올림(lift)은 거친 ground 칸과 잘게 나눈 roads-terrain/국소 지형 타일 경계에 T-접합 갈라짐(산 사면 틈)을
// 만들므로 0으로 둔다. 프래그먼트 셰이더의 수관 텍스처, 가짜 노멀, 화강암, 계절 색은 그대로 유지한다.
const TIER={low:{ring:55,cell:5.6,fill:0.90,band:12,lift:0,q:0},mid:{ring:90,cell:4.6,fill:0.95,band:9,lift:0,q:1},high:{ring:130,cell:4.0,fill:1,band:10,lift:0,q:1}};
const tierNow=()=>{const t=window.GFX&&GFX.tier;return t==="ultralow"?"low":TIER[t]?t:(MOBILE?"low":"mid");};
const ST={thin:null,ring:[0,0],fills:0,ringMs:0,canopy:false,ridge:false,season:"",maskBytes:0,errors:0};
function season(){const s=document.body&&document.body.dataset.season;if(s)return s;try{if(window.ASSETS&&ASSETS.season&&ASSETS.season.cur)return ASSETS.season.cur;}catch(e){}return "spring";}
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}

/* ───────── 1) 숲 마스크 (CPU 4m 칸, GPU 8m 칸 RG8) ─────────
   dens: ESA WorldCover 수목·관목 분류에 지도상의 작은 수림과 공터, 건물, 도로를 반영한 밀도.
   edge: 숲 가장자리(건물, 차도, 숲 아닌 면)까지 거리(m). 오솔길은 가장자리로 치지 않는다(산속 등산로마다 띠가 생기지 않게). */
const M={};
function buildMask(D,hAt,BASE){if(M.ok)return M;const t0=performance.now();
  const [X0,Z0,X1,Z1]=D.bounds,CS=4,W=Math.ceil((X1-X0)/CS),H=Math.ceil((Z1-Z0)/CS);Object.assign(M,{X0,Z0,X1,Z1,CS,W,H});
  const mk=()=>{const c=document.createElement("canvas");c.width=W;c.height=H;return c;};
  const X=x=>(x-X0)/CS,Z=z=>(z-Z0)/CS;
  const RW={trunk:12,trunk_link:8,primary:11,primary_link:7,secondary:10,secondary_link:7,tertiary:9,residential:7,living_street:6,unclassified:6,service:5,pedestrian:5,footway:2.6,path:2.2,track:3,cycleway:2.4,steps:3,construction:4};
  const CAR=/trunk|primary|secondary|tertiary|residential|living|unclassified|service|pedestrian|construction/;
  const NOTF=/^(grass|meadow|village_green|pitch|parking|parking_space|water|swimming_pool|construction|sand|track|stadium|square|bare_rock|rock|brownfield|playground)$/;
  const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=(p[j][0]+p[i][0])*(p[j][1]-p[i][1]);return Math.abs(s/2);};
  function drawLand(g){
    const img=g.createImageData(W,H),d=img.data;
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const x=X0+(i+.5)*CS,z=Z0+(j+.5)*CS;
      const cover=D.landCover?D.landCover(x,z):0;
      const density=D.landCover?(cover===10?1:cover===20 ? .6 : 0):Math.max(0,Math.min(.85,(hAt(x,z)+BASE-125)/80));
      const k=(j*W+i)*4;d[k]=d[k+1]=d[k+2]=density*255;d[k+3]=255;
    }
    g.putImageData(img,0,0);
    const poly=p=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.closePath();g.fill();};
    for(const a of D.a){
      if(!/^(scrub|shrubbery|wood|forest)$/.test(a.t))continue;
      if(D.landCover&&area(a.p)>15000)continue;
      g.fillStyle=/^(wood|forest)$/.test(a.t)?"#fff":"#999";poly(a.p);
    }
    g.fillStyle="#000";for(const a of D.a)if(NOTF.test(a.t))poly(a.p);
    for(const apron of [D.daycareApron,D.hoamGuestApron])if(apron)poly(apron);
    try{const SP=window.SportsPads;if(SP&&SP.pads)for(const p of SP.pads)if(p.P)poly(p.P);}catch(e){}
    g.lineJoin="round";g.lineCap="round";g.strokeStyle="#000";g.lineWidth=10/CS;for(const b of D.b){g.beginPath();b.p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.closePath();g.fill();g.stroke();}
  }
  function roadMask(g,withPaths){
    g.lineJoin="round";g.lineCap="round";g.strokeStyle="#000";
    for(const [i,r] of D.r.entries()){if(r.tu)continue;const car=CAR.test(r.t);if(!car&&!withPaths)continue;g.lineWidth=((window.CampusWalkways?.width(r,i)||RW[r.t]||3)+(car?4:2))/CS;g.beginPath();(r.displayPath||r.p).forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.stroke();}
    const id=g.getImageData(0,0,W,H).data,o=new Uint8Array(W*H);for(let i=0;i<W*H;i++)o[i]=id[i*4];return o;}
  const wrf={willReadFrequently:true},ca=mk(),cb=mk(),ga=ca.getContext("2d",wrf),gb=cb.getContext("2d",wrf);
  drawLand(ga);gb.drawImage(ca,0,0);
  const A=roadMask(ga,false),Bm=roadMask(gb,true);ca.width=ca.height=cb.width=cb.height=0;
  // 가장자리 거리: A 에서 밀도 0.35 미만을 0 으로 두고 두 번 훑는 근사 거리(칸 단위 → m)
  const N=W*H,E=new Float32Array(N);for(let i=0;i<N;i++)E[i]=A[i]<90?0:1e6;const D1=CS,D2=CS*1.4142;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;let v=E[k];if(!v)continue;if(i>0)v=Math.min(v,E[k-1]+D1);if(j>0){v=Math.min(v,E[k-W]+D1);if(i>0)v=Math.min(v,E[k-W-1]+D2);if(i<W-1)v=Math.min(v,E[k-W+1]+D2);}E[k]=v;}
  for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){const k=j*W+i;let v=E[k];if(!v)continue;if(i<W-1)v=Math.min(v,E[k+1]+D1);if(j<H-1){v=Math.min(v,E[k+W]+D1);if(i<W-1)v=Math.min(v,E[k+W+1]+D2);if(i>0)v=Math.min(v,E[k+W-1]+D2);}E[k]=v;}
  const EG=new Uint8Array(N);for(let i=0;i<N;i++)EG[i]=Math.min(255,E[i]);// m, 255 = 255m 이상
  // 길까지 거리(m): 차도·보도·계단·산책로 가장자리의 실제 수림만 근거리 나무로 표시한다. 3D 나무는 이 띠에만.
  const cr=mk(),gr=cr.getContext("2d",wrf);gr.fillStyle="#000";gr.fillRect(0,0,W,H);gr.strokeStyle="#fff";gr.lineCap="round";gr.lineJoin="round";
  for(const [i,r] of D.r.entries()){if(r.tu)continue;gr.lineWidth=Math.max(1,(window.CampusWalkways?.width(r,i)||RW[r.t]||3)/CS);gr.beginPath();(r.displayPath||r.p).forEach((q,i)=>i?gr.lineTo(X(q[0]),Z(q[1])):gr.moveTo(X(q[0]),Z(q[1])));gr.stroke();}
  const rd=gr.getImageData(0,0,W,H).data;cr.width=cr.height=0;for(let i=0;i<N;i++)E[i]=rd[i*4]>60?0:1e6;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;let v=E[k];if(!v)continue;if(i>0)v=Math.min(v,E[k-1]+D1);if(j>0){v=Math.min(v,E[k-W]+D1);if(i>0)v=Math.min(v,E[k-W-1]+D2);if(i<W-1)v=Math.min(v,E[k-W+1]+D2);}E[k]=v;}
  for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){const k=j*W+i;let v=E[k];if(!v)continue;if(i<W-1)v=Math.min(v,E[k+1]+D1);if(j<H-1){v=Math.min(v,E[k+W]+D1);if(i<W-1)v=Math.min(v,E[k+W+1]+D2);if(i>0)v=Math.min(v,E[k+W-1]+D2);}E[k]=v;}
  const RDm=new Uint8Array(N);for(let i=0;i<N;i++)RDm[i]=Math.min(255,E[i]);
  // 캠퍼스 안(경계 고리 안): 밝은 숲 색, 비탈 나무 더 심기(사용자 2026-11-29 "학교 내부 산이 너무 까만 느낌")
  {const cc=mk(),gc=cc.getContext("2d",wrf);gc.fillStyle="#000";gc.fillRect(0,0,W,H);gc.fillStyle="#fff";if(D.campus)for(const ring of D.campus){gc.beginPath();ring.forEach((q,i)=>i?gc.lineTo(X(q[0]),Z(q[1])):gc.moveTo(X(q[0]),Z(q[1])));gc.closePath();gc.fill();}
   const cd=gc.getImageData(0,0,W,H).data,CMm=new Uint8Array(N);for(let i=0;i<N;i++)CMm[i]=cd[i*4];M.camp=CMm;cc.width=cc.height=0;}
  M.dens=Bm;M.edge=EG;M.road=RDm;M.ok=true;M.ms=Math.round(performance.now()-t0);return M;}
const mIdx=(x,z)=>{const i=Math.floor((x-M.X0)/M.CS),j=Math.floor((z-M.Z0)/M.CS);if(i<0||j<0||i>=M.W||j>=M.H)return -1;return j*M.W+i;};
const densAt=(x,z)=>{const k=mIdx(x,z);return k<0?0:M.dens[k]/255;};
const edgeAt=(x,z)=>{const k=mIdx(x,z);return k<0?0:M.edge[k];};
const roadAt=(x,z)=>{const k=mIdx(x,z);return k<0?255:M.road[k];};
const campAt=(x,z)=>{const k=mIdx(x,z);return k<0||!M.camp?0:M.camp[k]/255;};API.campAt=campAt;
API.prepareDensity=(data,height,base)=>{buildMask(data,height,base);return densAt;};
API.masks=M;API.densAt=densAt;API.edgeAt=edgeAt;API.roadAt=roadAt;

/* ───────── 2) index.html 숲 나무 솎기: 길가 띠만 오브젝트, 숲 안쪽은 지붕 셰이더가 맡는다 ─────────
   (사용자 2026-11-29: "산은 텍스쳐로 나무가 많은거처럼 하게 하고, 길에 있는 나무만 object로")
   공원, 잔디의 드문 나무(밀도 < 0.5)는 그대로, 숲 나무는 길까지 ROADBAND m 안의 것만 길에서 가까운 순으로 남긴다.
   종별 근경 인스턴스 버퍼를 위한 최소 개수는 길에서 가까운 순서로 보충한다. */
const ROADBAND=12;
const NEARCAP=m=>m?420:900;API.nearCap=NEARCAP;
API.thin=function(pts,o){if(GFXOFF)return pts;try{buildMask(o.D,o.hAt,o.BASE);}catch(e){console.warn("[forest] mask",e);return pts;}
  const MINS=MOBILE?460:960;const keep=[],forest=[];
  for(const p of pts){const d=densAt(p[0],p[1]);if(d<0.5){keep.push(p);continue;}forest.push([roadAt(p[0],p[1]),p]);}
  forest.sort((a,b)=>a[0]-b[0]);let nb=0;while(nb<forest.length&&forest[nb][0]<=ROADBAND)nb++;
  const room=Math.max(nb,2*MINS-keep.length);const fk=forest.slice(0,Math.max(0,room));
  const set=new Set(fk.map(f=>f[1]));for(const p of keep)set.add(p);for(const f of forest)if(campAt(f[1][0],f[1][1])>0.5)set.add(f[1]);const out=pts.filter(p=>set.has(p));// 원래 순서(종 배분) 유지
  // 캠퍼스 안 숲 비탈(밀도 0.5 이상, 길에서 4m, 건물 둘레는 마스크가 이미 뺌)에 격자+해시로 더 심는다. 휴대폰은 절반
  const ADD=MOBILE?700:1400,CSx=MOBILE?9:6.5;let added=0;const cand=[];
  for(let z=M.Z0;z<M.Z1;z+=CSx)for(let x=M.X0;x<M.X1;x+=CSx){const gx=Math.round(x/CSx),gz=Math.round(z/CSx);const h=h32(gx,gz,31);const px=x+((h&255)/256-0.5)*CSx*0.8,pz=z+(((h>>>8)&255)/256-0.5)*CSx*0.8;
    if(campAt(px,pz)<0.5||densAt(px,pz)<0.5||roadAt(px,pz)<4)continue;cand.push([((h>>>16)&65535),px,pz]);}
  cand.sort((a,b)=>a[0]-b[0]);for(const c of cand){if(added>=ADD)break;out.push([c[1],c[2]]);added++;}
  ST.thin={before:pts.length,after:out.length,campusAdded:added,park:keep.length,forestKept:fk.length,roadBand:nb,forestDropped:forest.length-fk.length,roadMax:fk.length?fk[fk.length-1][0]:0,maskMs:M.ms};return out;};

/* The lower stem is solid and continues underground on sloping ground. Bent
   crown planes preserve fine twig and leaf cut-outs when viewed along the trail. */
/* ───────── 3) 근경 고리: render.js impTick 이 원래 나무를 복사한 뒤 남은 칸을 채운다 ───────── */
const OFFS={};function offsets(t){if(OFFS[t])return OFFS[t];const P=TIER[t],r=Math.ceil(P.ring/P.cell),a=[];for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=Math.hypot(i,j)*P.cell;if(d<=P.ring+P.cell)a.push([i,j,d]);}a.sort((p,q)=>p[2]-q[2]);return OFFS[t]=a;}
function h32(a,b,c){let h=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791))>>>0;h=Math.imul(h^(h>>>15),2246822507)>>>0;h=Math.imul(h^(h>>>13),3266489909)>>>0;return (h^(h>>>16))>>>0;}
const PAL={spring:["#ffd1e0","#ffc2d6","#fbe3ec","#f7a8c4"],autumn:["#e2742b","#c9471f","#f0b32f","#a8551e","#d98c2b"]};// details.js 와 같은 값
const _c=new T.Color(),_c2=new T.Color(),_m=new T.Matrix4(),_q=new T.Quaternion(),_p=new T.Vector3(),_s=new T.Vector3(),_y=new T.Vector3(0,1,0);
function seaTint(c,pine,i,r,s){if(pine){if(s==="winter")c.lerp(_c2.set("#f2f6fa"),r<0.7?0.55:0.25);else if(s==="autumn")c.lerp(_c2.set("#6b6a2a"),0.12);return;}
  if(s==="spring"&&r<0.025)c.lerp(_c2.set(PAL.spring[Math.abs(i)%4]),0.85);else if(s==="spring")c.lerp(_c2.set("#9fd36a"),0.3);
  else if(s==="autumn"&&r<0.82)c.lerp(_c2.set(PAL.autumn[Math.abs(i)%5]),0.78);else if(s==="winter")c.lerp(_c2.set(r<0.6?"#eef3f7":"#8a7a68"),r<0.6?0.7:0.55);}
let DIRTY=true,LASTSEA="",LASTTIER="";
let lastRoadMask,lastBuildingMask,pendingTreeClear=false;
API.dirty=()=>{const s=season(),t=tierNow();if(s!==LASTSEA||t!==LASTTIER)DIRTY=true;return DIRTY;};
// Keep near copies out of unfinished plazas while their buildings are streaming.
function filterNearTrees(matrix,color,count){
  if(!pendingTreeClear)return count;
  let next=0;
  for(let i=0;i<count;i++){
    const j=i*16,x=matrix[j+12],z=matrix[j+14];
    if(lastRoadMask(x,z,0)||lastBuildingMask(x,z,0))continue;
    if(next!==i){matrix.copyWithin(next*16,j,j+16);color.copyWithin(next*3,i*3,i*3+3);}
    next++;
  }
  return next;
}
API.fillNear=function(geo,dm,dc,n,cap,cx,cz,idx){n=filterNearTrees(dm,dc,n);if(!M.ok||!TIER[tierNow()].band){ST.ring[idx?1:0]=0;LASTSEA=season();LASTTIER=tierNow();if(idx>0)DIRTY=false;return n;}const G=window.__g,RD=window.Roads;if(!G)return n;const t0=performance.now();
  const t=tierNow(),P=TIER[t],sea=season(),pine=geo===G.campusTrees.pine.geometry;LASTSEA=sea;LASTTIER=t;if(idx>0)DIRTY=false;
  const blk=RD&&RD.ready&&!RD.error&&RD.blocked?RD.blocked:null,cs=P.cell,gx0=Math.round(cx/cs),gz0=Math.round(cz/cs),n0=n;
  for(const o of offsets(t)){if(n>=cap)break;const gx=gx0+o[0],gz=gz0+o[1];const h=h32(gx,gz,7);const hp=(h&1023)/1024;
    if((hp<0.36)!==pine)continue;// 침엽 36%, 활엽 64%
    const x=(gx+((h>>>10)&255)/256-0.5)*cs,z=(gz+((h>>>18)&255)/256-0.5)*cs;const dx=x-cx,dz=z-cz;if(dx*dx+dz*dz>P.ring*P.ring)continue;
    const k=mIdx(x,z);if(k<0||M.dens[k]<128||M.road[k]<3||M.road[k]>P.band)continue;
    const h2=h32(gx,gz,11);if((h2&1023)/1024>M.dens[k]/255*P.fill*(1-M.road[k]/(P.band+4)))continue;// 길가 숲 띠만
    if(blk&&blk(x,z,1.3))continue;if(G.buildingAt&&G.buildingAt(x,z,2.5))continue;
    // The upper car park at 142 sits outside the road mask.
    if(window.RetainingWalls?.onDeck?.(x,z))continue;
    const r1=((h2>>>10)&1023)/1024,r2=((h2>>>20)&1023)/1024,r3=(h32(gx,gz,23)&1023)/1024;
    const sc=0.72+r1*0.62;_s.set(sc,sc*(0.85+r2*0.45),sc);_q.setFromAxisAngle(_y,r3*6.283);_p.set(x,(RD?.groundHeight||G.hAt)(x,z)-0.2,z);_m.compose(_p,_q,_s);_m.toArray(dm,n*16);
    _c.setHSL(0.25+r2*0.06,0.2,0.85+r1*0.15);seaTint(_c,pine,gx*7+gz,r3,sea);dc[n*3]=_c.r;dc[n*3+1]=_c.g;dc[n*3+2]=_c.b;n++;}
  ST.ring[idx?1:0]=n-n0;ST.fills++;ST.ringMs=Math.round((performance.now()-t0)*10)/10;return n;};

/* ───────── 4) 숲 지붕(지형 셰이더) ───────── */
const CAN={tex:null,U:null,mat:null,fn:null};
// 구름 띠 세기: 맑음 0.35(옅은 띠), 비 0.85, 폭우 1. 바뀌면 천천히 따라감
const WXF={rain:false,heavy:false,k:0.12};addEventListener("gwanak:weather",e=>{const d=e.detail||{};WXF.rain=!!d.rain;WXF.heavy=!!d.heavy;});
function cloudK(){const t=WXF.heavy?1:WXF.rain?0.85:0.12;WXF.k+=(t-WXF.k)*0.01;return WXF.k;}
const SEA_CAN={// [밝은 활엽(연두), 짙은 활엽, 강조(꽃, 단풍), 침엽, 강조 비율, 앙상(겨울 회갈색) 0~1, 눈]
  spring:["#7d9c58","#3a5f37","#d9c3c9",  "#2c4630",0.02,0,0],
  summer:["#6c8848","#2c4829","#87a05c",  "#283f2d",0.12,0,0],
  autumn:["#998052","#5d4a33","#b3603d",  "#34502e",0.32,0,0],// 15회차: 가까운 비탈이 아직 주황이라 채도 한 단계 더(갈색 참나무 숲에 붉은 점)
 // 13회차: 산 전체가 주황 융단처럼 보여 채도를 낮춤(실제 관악산 가을은 신갈나무 적갈색에 소나무 초록, 단풍 붉은 점)
  winter:["#8a7c6a","#6f6455","#9a8e7e",  "#2f452c",0.1,1,0.55]};
/* 마스크 텍스처 하나(8m 칸 RGBA8): R 지붕 색 무게, G 들어 올림 무게, B 지형 곡률(128 = 평평, 밝음 = 능선, 어두움 = 골짜기),
   A 화강암 노출 무게(높고 가파른 곳 + OSM bare_rock/rock 면). 참고 사진(공대 뒤 관악산, 윗공대 항공): 빽빽한 혼합림 얼룩,
   골짜기 어둡고 능선 밝음, 위쪽 비탈에 길쭉한 회백색 바위 패치, 중턱에 걸린 구름. */
function canopyTex(R){const W2=Math.ceil(M.W/2),H2=Math.ceil(M.H/2),ch=4,a=new Uint8Array(W2*H2*ch),G=window.__g,hAt=G.hAt,BASE=G.BASE||40,C2=M.CS*2;
  const rc=document.createElement("canvas");rc.width=W2;rc.height=H2;const g=rc.getContext("2d",{willReadFrequently:true});g.fillStyle="#fff";
  for(const ar of G.D.a)if(/^(bare_rock|rock|cliff|scree)$/.test(ar.t)){g.beginPath();ar.p.forEach((q,i)=>{const x=(q[0]-M.X0)/C2,z=(q[1]-M.Z0)/C2;i?g.lineTo(x,z):g.moveTo(x,z);});g.closePath();g.fill();}
  const rp=g.getImageData(0,0,W2,H2).data;rc.width=rc.height=0;
  // 높이 격자 1회 선계산(hAt 호출 9배 절감)
  const H0=new Float32Array(W2*H2);
  for(let j=0;j<H2;j++){const z=M.Z0+(j+.5)*C2,row=j*W2;for(let i=0;i<W2;i++)H0[row+i]=hAt(M.X0+(i+.5)*C2,z);}
  const hAtG=(i,j)=>H0[(j<0?0:j>=H2?H2-1:j)*W2+(i<0?0:i>=W2?W2-1:i)];
  for(let j=0;j<H2;j++)for(let i=0;i<W2;i++){let r=0,gg=0,n=0;for(let b=0;b<2;b++)for(let c=0;c<2;c++){const ii=Math.min(M.W-1,i*2+c),jj=Math.min(M.H-1,j*2+b),k=jj*M.W+ii;const dd=M.dens[k];r+=dd;gg+=dd*sstep(12,40,M.edge[k])*sstep(20,44,M.road[k]);n++;}
    const x=M.X0+(i+.5)*C2,z=M.Z0+(j+.5)*C2,h0=H0[j*W2+i];
    const lap=((hAtG(i+3,j)+hAtG(i-3,j)+hAtG(i,j+3)+hAtG(i,j-3))/4-h0)*(28/24);// + 골짜기, − 능선
    const gx=(hAtG(i+2,j)-hAtG(i-2,j))/(C2*4),gz=(hAtG(i,j+2)-hAtG(i,j-2))/(C2*4),sl=Math.hypot(gx,gz),e=h0+BASE;
    const nat=r/n/255,poly=rp[(j*W2+i)*4]/255;
    const rock=G.D.landCover?Math.max(poly,G.D.landCover(x,z)===60?sstep(.28,.65,sl):0):
      Math.max(poly,Math.min(1,nat*1.4)*Math.min(1,sstep(0.38,0.85,sl)*sstep(250,380,e)+sstep(400,480,e)*0.7));
    const k=(j*W2+i)*ch;a[k]=r/n;a[k+1]=gg/n*(1-rock*0.8)*sstep(8,38,Math.min(x-M.X0,M.X1-x,z-M.Z0,M.Z1-z));a[k+2]=Math.max(0,Math.min(255,128-lap*14));a[k+3]=rock*255;}
  const tx=new T.DataTexture(a,W2,H2,T.RGBAFormat,T.UnsignedByteType);tx.minFilter=T.LinearFilter;tx.magFilter=T.LinearFilter;tx.generateMipmaps=false;tx.wrapS=tx.wrapT=T.ClampToEdgeWrapping;tx.needsUpdate=true;
  // 캠퍼스 무게 텍스처(분리형 박스 블러 2회 = canvas filter blur(3px) 동등 품질, ~1.5ms로 수초 멈춤 제거)
  {const b1=new Float32Array(W2*H2),b2=new Float32Array(W2*H2);
   if(M.camp)for(let j=0;j<H2;j++)for(let i=0;i<W2;i++){let s=0;for(let b=0;b<2;b++)for(let c=0;c<2;c++)s+=M.camp[Math.min(M.H-1,j*2+b)*M.W+Math.min(M.W-1,i*2+c)];b1[j*W2+i]=s*0.25;}
   const blur=(src,dst,rad)=>{const inv=1/(rad*2+1);
     for(let j=0;j<H2;j++){const row=j*W2;let acc=src[row]*(rad+1);for(let i=1;i<=rad;i++)acc+=src[row+Math.min(W2-1,i)];
       for(let i=0;i<W2;i++){dst[row+i]=acc*inv;acc+=src[row+Math.min(W2-1,i+rad+1)]-src[row+Math.max(0,i-rad)];}}
     for(let i=0;i<W2;i++){let acc=dst[i]*(rad+1);for(let j=1;j<=rad;j++)acc+=dst[Math.min(H2-1,j)*W2+i];
       for(let j=0;j<H2;j++){src[j*W2+i]=acc*inv;acc+=dst[Math.min(H2-1,j+rad+1)*W2+i]-dst[Math.max(0,j-rad)*W2+i];}}};
   blur(b1,b2,3);blur(b1,b2,3);
   // Only the red channel is sampled. WebGL 1 uses luminance instead of R8.
   const cdat=new Uint8Array(W2*H2);
   for(let i=0;i<cdat.length;i++)cdat[i]=Math.max(0,Math.min(255,Math.round(b1[i])));
   const format=R.capabilities.isWebGL2?T.RedFormat:T.LuminanceFormat;
   const ct=new T.DataTexture(cdat,W2,H2,format,T.UnsignedByteType);
   ct.minFilter=ct.magFilter=T.LinearFilter;ct.generateMipmaps=false;ct.needsUpdate=true;CAN.campTex=ct;
   ST.maskBytes=a.byteLength+cdat.byteLength;ST.maskSize=W2+"x"+H2+" RGBA8 + 8 bit";}
  return tx;}
const VS_HEAD=`uniform sampler2D gwFM;uniform sampler2D gwFCm;varying float vGwCm;uniform vec4 gwFB;uniform vec4 gwFCam;uniform vec4 gwFL;varying vec4 vGwFM;varying vec4 vGwFW;\n`;
const VS_BODY=`
{ vec4 gwW4 = modelMatrix * vec4( transformed, 1.0 );
  vec4 gwM = texture2D( gwFM, ( gwW4.xz - gwFB.xy ) * gwFB.zw );
  float gwD = distance( gwW4.xz, gwFCam.xy );
  float gwL = gwM.g * smoothstep( gwFCam.z, gwFCam.w, gwD ) * gwFL.x;
  transformed.y += gwL; vGwFM = gwM; vGwCm = texture2D( gwFCm, ( gwW4.xz - gwFB.xy ) * gwFB.zw ).r; vGwFW = vec4( gwW4.x, gwL, gwW4.z, gwW4.y + gwL ); }`;
// 중턱 구름 띠(지형, 원경 능선 띠가 같이 씀): 세계 높이 band 안에서 흐르는 잡음, 카메라에서 멀수록 짙게. gwFL.y 시간, gwFL.z 세기(맑음 낮음, 비 짙음)
const CLOUD_FN=`
float gwCloud( vec2 p, float y, float d, float t, float k ){
  if ( y <= 190.0 || y >= 430.0 || d <= 180.0 || k <= 0.0 ) return 0.0;
  float n = gwFVN( p * 0.004 + vec2( t * 0.004, t * 0.0015 ) ) * 0.6 + gwFVN( p * 0.011 - vec2( t * 0.006, 0.0 ) ) * 0.4;
  float band = smoothstep( 190.0, 280.0, y ) * ( 1.0 - smoothstep( 330.0, 430.0, y ) );
  return clamp( band * smoothstep( 0.35, 0.75, n ) * smoothstep( 180.0, 700.0, d ) * k, 0.0, 0.92 ); }
`;
const NOISE=`vec2 gwFH2( vec2 p ){ p = vec2( dot( p, vec2( 127.1, 311.7 ) ), dot( p, vec2( 269.5, 183.3 ) ) ); return fract( sin( p ) * 43758.5453 ); }
// The same four corner samples yield both the stand colour and the local
// gradient. A world-space gradient stays still when the camera moves.
vec3 gwForestNoise( vec2 p ){
  vec2 i = floor( p ), t = fract( p ), f = t * t * ( 3.0 - 2.0 * t );
  float a = gwFH2( i ).x, b = gwFH2( i + vec2( 1.0, 0.0 ) ).x;
  float c = gwFH2( i + vec2( 0.0, 1.0 ) ).x, d = gwFH2( i + vec2( 1.0, 1.0 ) ).x;
  vec2 slope = vec2( mix( b-a, d-c, f.y ), mix( c-a, d-b, f.x ) );
  return vec3( mix( mix( a,b,f.x ), mix( c,d,f.x ), f.y ), slope * 6.0 * t * (1.0-t) );
}
float gwFVN( vec2 p ){ return gwForestNoise(p).x; }
`;
/* 실사 타일(2026-11-29 사용자: "관악산 텍스쳐 좋긴 한데, 실제 산 사진 가져와서 해.. 자연스럽게 해줘.")
   gwFT 숲 지붕 사진 타일(드론 수직 사진, CC0), gwFR 화강암 노두 타일(항공 스캔, CC0). 출처 tex/SOURCES.md.
   gwFX: x 사진 무게(로드 전 0 → 지금 절차 셰이더 그대로, 로드 뒤 1초에 걸쳐 1), y 화강암 무게, z, w 숲 타일 두 크기(1/m).
   gwFY: x, y 화강암 타일 두 크기(1/m). 사진은 '세부 비율'로만 쓴다: 사진 / 사진 평균(GW_TM) 을 계절, 얼룩 색에 곱해서
   계절 색, 곡률, 골짜기 그늘은 그대로 두고 잎 덩어리, 틈 그늘만 사진에서 온다. */
const TEXU={gwFT:{value:null},gwFR:{value:null},gwFX:{value:new T.Vector4(0,0,1/52,1/29)},gwFY:{value:new T.Vector4(1/70,1/33,0,0)}};
// 사진 타일의 선형 평균색(tools 없이 만든 값, tex/canopy.jpg 를 바꾸면 같이 바꾼다)
const GW_TM="vec3( 0.085, 0.126, 0.053 )";
const TEX_FN=`uniform sampler2D gwFT;uniform sampler2D gwFR;uniform vec4 gwFX;uniform vec4 gwFY;
// Explicit gradients keep the correct mip on the edge of masked areas.
#if __VERSION__ >= 300
  #define GW_TILE(tex, uv, scale) textureGrad(tex, uv, gwDx * scale, gwDy * scale)
#else
  #define GW_TILE(tex, uv, scale) texture2D(tex, uv)
#endif
vec3 gwPhoto( vec2 p, vec2 gwDx, vec2 gwDy ){
  vec3 a = GW_TILE( gwFT, p * gwFX.z, gwFX.z ).rgb;
#if GW_FQ > 0
  // Mirror the second repeat to break up parallel rows of crowns.
  vec2 other = vec2( -gwFX.w, gwFX.w );
  vec3 b = GW_TILE( gwFT, p * other + vec2( 0.37, 0.61 ), other ).rgb;
  a = mix( a, b, smoothstep( 0.35, 0.65, gwFVN( p * 0.011 + 5.3 ) ) );
#endif
  vec3 r = min( pow( a, vec3( 2.2 ) ) / ${GW_TM}, vec3( 3.0 ) );
  return mix( vec3( dot( r, vec3( 0.3, 0.59, 0.11 ) ) ), r, 0.35 ); }
vec4 gwGranite( vec2 p, vec2 gwDx, vec2 gwDy ){ vec3 a = GW_TILE( gwFR, p * gwFY.x, gwFY.x ).rgb;
#if GW_FQ > 0
  a = mix( a, GW_TILE( gwFR, p * gwFY.y + vec2( 0.21, 0.73 ), gwFY.y ).rgb, smoothstep( 0.4, 0.6, gwFVN( p * 0.017 + 1.7 ) ) );
#endif
  return vec4( pow( a, vec3( 2.2 ) ), smoothstep( 0.3, 0.6, dot( a, vec3( 0.333 ) ) ) ); }
`;
// 대기 원근(지형, 원경 띠 공통): 멀수록 푸르스름하게 바래고, 맑은 날(구름 세기 낮음)은 안개를 조금 걷어 능선 바위가 또렷하게.
// render.js 안개 조각(main 안 gwFC, fogFactor)이 있으면 그 안개색 기준, 없으면 fogColor. gwPreFog 는 안개 전 색.
const AP_FN=(dist,k)=>`
{ float gwAd = ${dist}; float gwClr = 1.0 - smoothstep( 0.4, 0.8, ${k} );
#ifdef GW_RFOG
  vec3 gwHz = gwFC;
#else
  vec3 gwHz = fogColor;
#endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, gwPreFog, fogFactor * 0.22 * gwClr * smoothstep( 250.0, 1100.0, gwAd ) );
  float gwAp = smoothstep( 400.0, 3500.0, gwAd ) * ( 0.34 - 0.08 * gwClr );
  float gwLu = dot( gl_FragColor.rgb, vec3( 0.3, 0.59, 0.11 ) );
  vec3 gwBl = mix( vec3( gwLu ), gwHz * vec3( 0.80, 0.92, 1.10 ), 0.55 );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, gwBl, gwAp ); }
`;
const FOG_PRE="#ifdef USE_FOG\nvec3 gwPreFog = gl_FragColor.rgb;\n#endif\n";
const fsDefs=()=>"#define GW_FQ "+(TIER[tierNow()].q)+"\n"+((T.ShaderChunk.fog_fragment||"").indexOf("gwFC")>=0?"#define GW_RFOG 1\n":"");
/* 사진 타일 지연 로딩: 지형 셰이더가 붙고 몇 초 뒤(첫 화면 내려받기에 끼지 않게). 낮음은 256 숲 타일 하나만(화강암 없음, 한 크기),
   보통, 높음은 512 숲 + 512 화강암, 두 크기 섞기. 품질이 바뀌면 맞는 것으로 바꾸고 예전 것은 dispose. 실패하면 절차 셰이더 그대로. */
const PLACE=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1,T.RGBAFormat);PLACE.needsUpdate=true;TEXU.gwFT.value=PLACE;TEXU.gwFR.value=PLACE;
const FT={key:"",busy:"",gr:null,grBusy:false,t0:0,g0:0,start:0,err:0,bytes:0};
function texLoad(url,cb){new T.TextureLoader().load(url,t=>{const R=window.__g&&__g.renderer,lo=tierNow()==="low";
    t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.anisotropy=Math.min(R&&R.capabilities?R.capabilities.getMaxAnisotropy():1,lo?2:8);t.needsUpdate=true;cb(t);},undefined,()=>{FT.err++;cb(null);});}
const texPx=t=>t&&t.image?t.image.width*t.image.height*4*4/3:0;
function texTick(){if(!FT.start||performance.now()<FT.start)return;const lo=tierNow()==="low",key=lo?"tex/canopy-256.jpg":"tex/canopy.jpg";
  if(FT.key!==key&&FT.busy!==key&&FT.err<4){FT.busy=key;texLoad(key,t=>{if(FT.busy===key)FT.busy="";if(!t)return;if(lo!==(tierNow()==="low")){t.dispose();return;}const old=TEXU.gwFT.value;TEXU.gwFT.value=t;FT.key=key;if(!FT.t0)FT.t0=performance.now();if(old&&old!==PLACE)old.dispose();
    TEXU.gwFX.value.z=lo?1/40:1/52;ST.tex=key;});}
  if(!lo&&!FT.gr&&!FT.grBusy&&FT.err<4){FT.grBusy=true;texLoad("tex/granite.jpg",t=>{FT.grBusy=false;if(!t)return;if(tierNow()==="low"){t.dispose();return;}FT.gr=t;TEXU.gwFR.value=t;FT.g0=performance.now();});}
  if(lo&&FT.gr){TEXU.gwFR.value=PLACE;FT.gr.dispose();FT.gr=null;FT.g0=0;TEXU.gwFX.value.y=0;}
  ST.texGpuKB=Math.round((texPx(FT.key?TEXU.gwFT.value:null)+texPx(FT.gr))/1024);}
// 매 프레임: 로드 뒤 1.2초에 걸쳐 사진 무게를 올린다(갑자기 바뀌지 않게)
function texFade(){const n=performance.now();TEXU.gwFX.value.x=FT.t0?Math.min(1,(n-FT.t0)/1200):0;TEXU.gwFX.value.y=FT.gr&&FT.g0?Math.min(1,(n-FT.g0)/1200):0;}
const FS_HEAD=`varying float vGwCm;uniform vec4 gwFCam;uniform vec4 gwFL;uniform vec3 gwCa;uniform vec3 gwCb;uniform vec3 gwCc;uniform vec3 gwCp;uniform vec4 gwFS;varying vec4 vGwFM;varying vec4 vGwFW;
`+NOISE+CLOUD_FN+TEX_FN+`float gwCanK = 0.0; float gwCanNW = 0.85; vec3 gwCanN = vec3( 0.0, 1.0, 0.0 ); vec2 gwSlope = vec2(0.0);
`;
// 수관: 4.6m 세포의 가장 가까운 점까지 거리로 둥근 지붕(가짜 노멀), 틈 그늘, 세포마다 색(침엽, 활엽, 강조), 큰 얼룩(연두~짙은 녹색),
// 곡률로 골짜기 어둡게, 능선 밝게, 바위 노출(A)은 잡음으로 길쭉한 패치. 낮음(GW_FQ 0)은 값 잡음만
const FS_COLOR=`
{ vec3 gwS = pow( max( sampledDiffuseColor.rgb, vec3( 0.0 ) ), vec3( 1.0 / 2.2 ) );
  float gwGreen = smoothstep( 0.0, 0.06, gwS.g - max( gwS.r, gwS.b ) * 0.97 );
  float gwD = distance( vGwFW.xz, gwFCam.xy );
  vec2 gwP = vGwFW.xz;
  float gwCurv = ( vGwFM.b - 0.5 ) * 2.0; // + 능선, − 골짜기
  gwCanK = clamp( vGwFM.r * 1.25 - 0.15, 0.0, 1.0 ) * gwGreen;
  vec3 gwPhD = vec3(1.0);
  vec4 gwG = vec4(0.0);
#if __VERSION__ >= 300
  vec2 gwDx = dFdx(gwP), gwDy = dFdy(gwP);
  if ( gwCanK > 0.001 && gwFX.x > 0.001 ) gwPhD = gwPhoto( gwP, gwDx, gwDy );
  if ( vGwFM.a >= 0.02 && gwFX.y > 0.001 ) gwG = gwGranite( gwP, gwDx, gwDy );
#else
  // WebGL 1 requires implicit derivatives outside non-uniform branches.
  if ( gwFX.x > 0.001 ) gwPhD = gwPhoto( gwP, vec2(0.0), vec2(0.0) );
  if ( gwFX.y > 0.001 ) gwG = gwGranite( gwP, vec2(0.0), vec2(0.0) );
#endif
  if ( gwCanK > 0.001 ) {
    float gwStand = gwFVN( gwP * 0.018 ) * 0.6 + gwFVN( gwP * 0.071 ) * 0.4;
    float gwFar = smoothstep( 900.0, 2600.0, gwD );
    float gwPh = gwFX.x; // 사진 타일 무게(로드 전 0)
    vec3 gwCol; float gwAO = 1.0;
    vec3 gwCluster = gwForestNoise( gwP * 0.175 );
    float gwSel = gwCluster.x;
    if ( gwPh < 0.999 ) {
#if GW_FQ > 0
    vec2 gwQ = gwP / 4.6, gwI = floor( gwQ ), gwF = fract( gwQ ); float gwF1 = 8.0, gwF2 = 8.0; vec2 gwRel = vec2( 0.0 ), gwId = vec2( 0.0 );
    for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) { vec2 o = vec2( float( i ), float( j ) ); vec2 h = gwFH2( gwI + o ); vec2 r = o + 0.15 + h * 0.7 - gwF; float d = dot( r, r );
      if ( d < gwF1 ) { gwF2 = gwF1; gwF1 = d; gwRel = r; gwId = h; } else if ( d < gwF2 ) gwF2 = d; }
    float gwR = 0.62 + gwId.y * 0.25; float gwDome = clamp( 1.0 - gwF1 / ( gwR * gwR ), 0.0, 1.0 );
    gwAO = mix( 0.55, 1.0, smoothstep( 0.0, 0.55, gwDome ) ) * mix( 0.78, 1.0, smoothstep( 0.0, 0.25, sqrt( gwF2 ) - sqrt( gwF1 ) ) );
    gwAO = mix( gwAO, 0.82, smoothstep( 250.0, 700.0, gwD ) ); // 멀면 세포가 화소보다 작아 반짝임 → 평균
    gwCanN = normalize( vec3( -gwRel.x * 1.1, sqrt( max( gwDome, 0.05 ) ) * 1.3, -gwRel.y * 1.1 ) );
    gwSel = gwId.x;
#else
    gwAO = 0.7 + 0.3 * gwFVN( gwP * 0.43 + 7.0 );
#endif
    }
    gwAO = mix( gwAO, 1.0, gwPh ); gwAO = mix( gwAO, 1.0, 0.35 * vGwCm * gwFS.w ); // 캠퍼스 안: 틈 그늘 옅게
    float gwDetail = 1.0 - smoothstep( 220.0, 760.0, gwD );
    gwCanNW = 0.85 * (1.0 - gwPh) * gwDetail;
    gwSlope = -gwCluster.yz * (.30 * gwPh * gwDetail);
    // Blend the two masks, not the random seed. A threshold on a changing
    // seed would flash the flowers on and off while the texture arrives.
    float gwPine = step( gwSel, 0.18 + 0.25 * smoothstep( 0.45, 0.8, gwStand ) );
    float gwAcc = step( 1.0 - gwFS.x * ( 0.6 + gwStand * 0.8 ), fract( gwSel * 7.13 ) );
    float gwVar = fract( gwSel * 3.7 );
    if ( gwPh > 0.0 ) {
      float grove = gwFVN( gwP * 0.11 + 2.3 ) + 0.2 * ( gwStand - 0.5 );
      gwPine = mix( gwPine, 0.65 * (1.0 - smoothstep(0.42, 0.62, grove)), gwPh );
      gwAcc = mix( gwAcc, smoothstep( 0.86 - gwFS.x * 0.5, 0.9 - gwFS.x * 0.5, gwFVN( gwP * 0.035 + 9.1 ) ), gwPh );
      gwVar = mix( gwVar, gwCluster.x, gwPh );
    }
    float gwBlob = smoothstep( 0.3, 0.75, gwStand * 0.75 + gwVar * 0.25 );
    vec3 gwBroad = mix( mix( gwCb, gwCa, 0.18 + gwBlob * 0.55 ), gwCc, gwAcc );
    gwCol = mix( gwBroad, gwCp, gwPine );
    vec3 gwAvg = mix( mix( gwCb, gwCa, 0.25 + 0.5 * gwStand ), gwCp, 0.3 ) * 0.85;
    gwCol = mix( gwCol * gwAO, gwAvg, gwFar * mix( 0.7, 0.3, gwPh ) );
    gwCol *= clamp( 1.0 + gwCurv * 0.7, 0.55, 1.3 ); // 골짜기 어둡게, 능선 밝게
    { float gwCm = clamp( vGwCm * 1.3, 0.0, 1.0 ) * gwFS.w; // 캠퍼스 안 숲: 밝고 생기 있게(사용자 2026-11-29 "학교 내부 산이 너무 까만 느낌")
      gwCol = mix( gwCol, mix( gwCol, mix( gwCa, gwCb, 0.3 ), 0.3 ) * vec3( 1.04, 1.07, 1.0 ), gwCm ); // 계절 색 이중 선형화를 고친 뒤(2026-11-30) 보정은 조금만
      float gwLu = dot( gwCol, vec3( 0.3, 0.59, 0.11 ) ); gwCol = mix( vec3( gwLu ), gwCol, mix( 0.8, 0.86, gwCm ) ); // 형광 초록 줄이기(QA 2026-11-29), 캠퍼스는 채도 조금 회복
      gwCol = mix( gwCol, mix( vec3( gwLu ), gwCol, 0.55 ) * vec3( 0.93, 0.99, 1.08 ), smoothstep( 300.0, 1600.0, gwD ) * 0.45 ); }
    // 발밑(카메라 18m 안)만 조금 숲 바닥(낙엽, 그늘) 쪽으로. 숲 안쪽은 가까이서도 지붕 무늬 그대로(나무 오브젝트 없음)
    float gwNear = 0.4 * ( 1.0 - smoothstep( 4.0, 18.0, gwD ) );
    vec3 gwFloor = mix( diffuseColor.rgb * vec3( 0.78, 0.76, 0.66 ), pow( gwCb, vec3( 2.2 ) ) * 0.7 + vec3( 0.06, 0.045, 0.03 ), 0.5 ) * mix( 1.0, 1.25, vGwCm * gwFS.w );
    // 사진 세부: 평균이 1 인 비율이라 계절, 얼룩 색은 유지. 사진의 노란 잎 끝, 검은 틈이 그대로 산다
    // The base map already contains the observed stand colour in linear RGB.
    // The repeated fine detail fades to this geographically fixed colour at distance.
    float seasonal = 0.13 + gwFS.x * 0.55 + gwFS.z * 0.34;
    vec3 gwLin = mix( sampledDiffuseColor.rgb, pow( gwCol, vec3( 2.2 ) ), seasonal );
    float canopyDetail = gwPh * mix( 0.46, 0.06, smoothstep( 25.0, 850.0, gwD ) );
    gwLin *= mix( vec3( 1.0 ), clamp( gwPhD, vec3(0.45), vec3(1.8) ), canopyDetail );
    // 겨울 눈: 위를 향한 면(사진일 땐 밝은 수관 끝), 침엽 아닌 곳에
    float gwUp = mix( smoothstep( 0.55, 0.95, gwCanN.y ), smoothstep( 0.9, 1.7, dot( gwPhD, vec3( 0.33 ) ) ), gwPh );
    gwLin = mix( gwLin, vec3( 0.86, 0.9, 0.95 ), gwFS.z * gwUp * ( 1.0 - gwPine * 0.6 ) * ( 1.0 - gwNear ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, mix( gwLin, gwFloor, gwNear ), gwCanK );
    gwCanK *= 1.0 - gwNear; }
  if ( vGwFM.a >= 0.02 ) {
  // 바위: 비탈 아래로 길쭉한(이방성) 잡음 패치, 높을수록, 가파를수록 넓게
  float gwRockN = gwFVN( gwP * vec2( 0.045, 0.02 ) ) * 0.55 + gwFVN( gwP * vec2( 0.02, 0.05 ) + 3.1 ) * 0.3 + gwFVN( gwP * 0.17 ) * 0.15;
  float gwRock = smoothstep( 1.02 - vGwFM.a * 0.75, 1.1 - vGwFM.a * 0.75, gwRockN + gwCurv * 0.12 );
  // 화강암 타일: 패치 테두리를 넓게 잡고 타일의 밝은 판석만 드러나게(어두운 틈은 숲이 비침) → 사진처럼 들쭉날쭉한 노두
  float gwRockW = smoothstep( 0.93 - vGwFM.a * 0.75, 1.1 - vGwFM.a * 0.75, gwRockN + gwCurv * 0.12 );
  if ( gwFX.y > 0.001 ) {
    gwRock = mix( gwRock, clamp( gwRockW * 1.5 - ( 1.0 - gwG.a ) * 0.85, 0.0, 1.0 ), gwFX.y ); }
  if ( gwRock > 0.001 ) {
    // 회백색 화강암: 결(한 방향 줄무늬)과 얼룩, 테두리는 어둡게(수관 그늘)
    float gwGrain = gwFVN( vec2( gwP.x * 0.9 + gwP.y * 0.35, gwP.y * 0.12 ) ) * 0.6 + gwFVN( gwP * 0.6 ) * 0.4;
    vec3 gwRc = mix( vec3( 0.58, 0.55, 0.5 ), vec3( 0.80, 0.77, 0.70 ), gwGrain ) * mix( 0.7, 1.05, smoothstep( 0.0, 0.6, gwRock ) );
    vec3 gwRl = mix( pow( gwRc, vec3( 2.2 ) ), gwG.rgb * 1.15, gwFX.y );
    // 겨울엔 판석 위에도 눈이 조금
    gwRl = mix( gwRl, vec3( 0.86, 0.9, 0.95 ), gwFS.z * 0.35 * smoothstep( 0.5, 0.9, gwG.a ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, gwRl, gwRock );
    gwCanK *= 1.0 - gwRock; } } }`;
const FS_NORMAL=`
#if GW_FQ > 0
if ( gwCanK > 0.001 ) {
  vec3 bend = gwCanN * gwCanNW + vec3(gwSlope.x, 0.0, gwSlope.y);
  normal = normalize( normal * (1.0 - gwCanK * gwCanNW) + mat3(viewMatrix) * bend * gwCanK );
}
#endif`;
const FS_FOG=`
#ifdef USE_FOG
`+AP_FN("distance( vGwFW.xz, gwFCam.xy )","gwFL.z")+`
{ float gwCl = gwCloud( vGwFW.xz, vGwFW.w, distance( vGwFW.xz, gwFCam.xy ), gwFL.y, gwFL.z );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor * 1.12 + vec3( 0.03 ), gwCl ); }
#endif`;
/* 숲 지붕 파내기: 다른 모듈(trails.js 계곡 물줄기, 등산로)이 [x,z,r] 원 목록을 주면 그 둘레의 들어 올림(G)을 0 쪽으로 낮춘다.
   멀리서 볼 때 물과 길이 가짜 지붕 밑에 묻히지 않게. CAN.tex 가 아직 없으면 모아 두었다가 만들 때 적용. */
const CARVE=[];API.carve=function(list){if(list&&list.length)CARVE.push(list);if(CAN.tex)applyCarve();};
function applyCarve(){const tx=CAN.tex;if(!tx||!CARVE.length||!M.ok)return;const a=tx.image.data,W2=tx.image.width,H2=tx.image.height,C2=M.CS*2;
  for(const list of CARVE.splice(0))for(const q of list){const x=q[0],z=q[1],r=q[2]||4,R2=r+C2;
    const i0=Math.max(0,Math.floor((x-R2-M.X0)/C2)),i1=Math.min(W2-1,Math.ceil((x+R2-M.X0)/C2)),j0=Math.max(0,Math.floor((z-R2-M.Z0)/C2)),j1=Math.min(H2-1,Math.ceil((z+R2-M.Z0)/C2));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(M.X0+(i+.5)*C2-x,M.Z0+(j+.5)*C2-z),k=sstep(r,R2+C2*0.5,d),o=(j*W2+i)*4+1;if(k<1)a[o]=Math.min(a[o],Math.round(a[o]*k));}}
  tx.needsUpdate=true;ST.carved=(ST.carved||0)+1;}
function canopyPatch(G){const R=G.renderer;let gm=null;G.scene.traverse(o=>{if(gm||!o.isMesh||!o.geometry||!o.geometry.parameters)return;const p=o.geometry.parameters;if(o.geometry.type==="PlaneGeometry"&&p.width>800&&p.height>800&&o.material&&o.material.map)gm=o;});
  if(!gm)return false;CAN.mesh=gm;const mat=gm.material;if(!CAN.tex){CAN.tex=canopyTex(R);applyCarve();}
  const W2=CAN.tex.image.width,H2=CAN.tex.image.height;
  if(!CAN.U)CAN.U=Object.assign({gwFM:{value:CAN.tex},gwFCm:{value:CAN.campTex},gwFB:{value:new T.Vector4(M.X0,M.Z0,1/(W2*M.CS*2),1/(H2*M.CS*2))},gwFCam:{value:new T.Vector4(0,0,100,200)},gwFL:{value:new T.Vector4(0,0,0,0)},
    gwCa:{value:new T.Color()},gwCb:{value:new T.Color()},gwCc:{value:new T.Color()},gwCp:{value:new T.Color()},gwFS:{value:new T.Vector4()}},TEXU);
  const prev=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey;
  const fn=function(sh,r){if(prev&&prev!==T.Material.prototype.onBeforeCompile)prev.call(this,sh,r);Object.assign(sh.uniforms,CAN.U);
    sh.vertexShader=VS_HEAD+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>"+VS_BODY);
    sh.fragmentShader=fsDefs(sh.fragmentShader)+FS_HEAD+sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>"+FS_COLOR).replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>"+FS_NORMAL).replace("#include <fog_fragment>",FOG_PRE+"#include <fog_fragment>"+FS_FOG);};
  fn.gwForest=1;mat.onBeforeCompile=fn;const k0=prevKey&&!prevKey.gwForest?prevKey:null;
  const key=function(){return (k0?k0.call(this):"")+"|gwForest"+TIER[tierNow()].q;};key.gwForest=1;mat.customProgramCacheKey=key;mat.needsUpdate=true;CAN.mat=mat;CAN.fn=fn;CAN.q=TIER[tierNow()].q;
  gm.onBeforeRender=function(r,s,cam){CAN.U.gwFCam.value.set(cam.position.x,cam.position.z,22,95);CAN.U.gwFL.value.y=performance.now()/1000;CAN.U.gwFL.value.z=cloudK();{const sk=window.GFX&&GFX._sky;CAN.U.gwFS.value.w=sk?Math.max(0,Math.min(1,sk.day*1.2)):1;}texFade();/* 들어 올림: 카메라 22m 안 0 → 95m 에서 다(플레이어가 지붕 아래 묻히지 않게) */};
  if(!FT.start)FT.start=performance.now()+(navigator.webdriver?500:3000);ST.canopy=true;return true;}
// 계절 색은 셰이더가 sRGB 값으로 보고 pow(2.2)로 선형화한다. three r160 의 Color.set('#..')은 이미 선형으로 바꿔 두므로
// 두 번 어두워져 숲이 거의 까맣게 보였다(호수공원 서쪽 비탈 화소 8,19,6). sRGB 숫자 그대로 넣는다. ?fsrgb=0 이면 예전처럼(비교용)
const CS_RAW=QS.get("fsrgb")==="0"?undefined:T.LinearSRGBColorSpace;
function canopySeason(){if(!CAN.U)return;const s=season(),c=SEA_CAN[s]||SEA_CAN.summer;CAN.U.gwCa.value.setStyle(c[0],CS_RAW);CAN.U.gwCb.value.setStyle(c[1],CS_RAW);CAN.U.gwCc.value.setStyle(c[2],CS_RAW);CAN.U.gwCp.value.setStyle(c[3],CS_RAW);
  // 겨울 활엽은 앙상해 지붕이 낮아 보인다
  CAN.U.gwFS.value.set(c[4],c[5],c[6],0);CAN.U.gwFL.value.x=TIER[tierNow()].lift*(c[5]?0.7:1);}

/* ───────── 5) 캠퍼스 둘레의 관악산과 서울 남부 ─────────
   Copernicus GLO-30 지표고와 같은 좌표의 Sentinel-2 영상. terrain/README.md 참조. */
const RIDGE={mesh:null,indices:[],q:null};

// Divide each side of the survey into sectors and range bands. Align their
// boundaries with both index strides so the two quality levels keep the same seam.
function reliefSectors(offsets,start,side){
  const last=offsets.length-start-1,cuts=[0];
  for(const distance of [6000,12000]){
    const ring=offsets.findIndex(d=>d>=distance)-start;
    const cut=ring-ring%2;
    if(cut>cuts[cuts.length-1]&&cut<last)cuts.push(cut);
  }
  cuts.push(last);
  const sectors=[],half=2*Math.ceil(side/4);
  for(let r=1;r<cuts.length;r++)for(let edge=0;edge<4;edge++){
    for(let j=0;j<side;j+=half)sectors.push({
      inner:cuts[r-1],outer:cuts[r],left:edge*side+j,right:edge*side+Math.min(j+half,side),ranges:[]
    });
  }
  return sectors;
}
function reliefIndices(sectors,rings,side,q){
  const perimeter=4*side,stride=q?1:2,cells=perimeter/stride;
  const indices=new Uint32Array((Math.ceil((rings-1)/stride)*6+(q?0:3))*cells);
  let write=0;
  for(const sector of sectors){
    const first=write;
    for(let inner=sector.inner;inner<sector.outer;inner+=stride){
      const outer=Math.min(sector.outer,inner+stride);
      for(let j=sector.left;j<sector.right;j+=stride){
        const next=(j+stride)%perimeter;
        const a=inner*perimeter+j,c=inner*perimeter+next,b=outer*perimeter+j,d=outer*perimeter+next;
        if(!q&&inner===0){
          const mid=a+1;  // Keep every sample on the inner seam at low detail.
          indices[write++]=a;indices[write++]=mid;indices[write++]=b;
          indices[write++]=mid;indices[write++]=d;indices[write++]=b;
          indices[write++]=mid;indices[write++]=c;indices[write++]=d;
        }else{
          indices[write++]=a;indices[write++]=c;indices[write++]=b;
          indices[write++]=c;indices[write++]=d;indices[write++]=b;
        }
      }
    }
    sector.ranges[q]={start:first,count:write-first};
  }
  return new T.BufferAttribute(indices,1);
}

function reliefGeometry(G,buffer){
  const header=new DataView(buffer);
  if(header.getUint32(0)!==0x47574b32)throw Error('Invalid GWK2 terrain header');
  const side=header.getUint16(4,true),allRings=header.getUint16(6,true),perimeter=4*side;
  if(side!==G.D.hm.n-1||side%2||allRings<2||buffer.byteLength!==10+2*allRings*(1+perimeter))
    throw Error('Regional relief does not match the campus grid');
  const offsets=new Uint16Array(buffer,10,allRings),height=new Int16Array(buffer,10+allRings*2);
  // The walkable survey replaces these inner rings right up to their 3 km rim.
  const start=window.MountainTerrain?.mesh?offsets.indexOf(3000):0;
  if(start<0)throw Error('Missing mountain seam in regional relief');
  const rings=allRings-start,count=rings*perimeter;
  const [x0,z0,x1,z1]=G.D.bounds,extent=header.getUint16(8,true),base=G.BASE;
  const pos=new Float32Array(count*3),uv=new Float32Array(count*2),join=new Float32Array(perimeter);
  for(let r=0;r<rings;r++){
    const offset=offsets[start+r],left=x0-offset,right=x1+offset,top=z0-offset,bottom=z1+offset;
    const corners=[[left,top],[right,top],[right,bottom],[left,bottom]];
    // Match both datasets exactly on the seam and ease onto the DSM over 120 m.
    const blend=1-sstep(0,120,offset);
    for(let edge=0;edge<4;edge++){
      const a=corners[edge],b=corners[(edge+1)%4];
      for(let j=0;j<side;j++){
        const t=j/side,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
        const k=edge*side+j,i=r*perimeter+k,h=height[start*perimeter+i]/10-base;
        if(r===0 && start===0)join[k]=G.hAt(x,z)-h;
        pos[3*i]=x;pos[3*i+1]=h+blend*join[k];pos[3*i+2]=z;
        uv[2*i]=(x-x0+extent)/(x1-x0+2*extent);
        uv[2*i+1]=(z1+extent-z)/(z1-z0+2*extent);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.BufferAttribute(pos,3));
  geo.setAttribute("uv",new T.BufferAttribute(uv,2));
  const sectors=reliefSectors(offsets,start,side);
  RIDGE.sectors=sectors;RIDGE.rings=rings;RIDGE.side=side;
  RIDGE.indices[1]=reliefIndices(sectors,rings,side,1);
  geo.setIndex(RIDGE.indices[1]);geo.computeVertexNormals();
  const point=new T.Vector3();
  for(const sector of sectors){
    // All sector meshes share position, normal, UV and index buffers. Only their
    // draw ranges and bounds differ. Compute each bound from the actual DSM.
    const tile=new T.BufferGeometry();
    for(const name of ["position","normal","uv"])tile.setAttribute(name,geo.getAttribute(name));
    const box=new T.Box3();
    for(let r=sector.inner;r<=sector.outer;r++)for(let k=sector.left;k<=sector.right;k++){
      point.fromArray(pos,3*(r*perimeter+k%perimeter));box.expandByPoint(point);
    }
    tile.boundingBox=box;tile.boundingSphere=box.getBoundingSphere(new T.Sphere());
    sector.geometry=tile;
  }
  setReliefDetail(TIER[tierNow()].q);
  return sectors;
}
function setReliefDetail(q){
  if(!RIDGE.indices[q])RIDGE.indices[q]=reliefIndices(RIDGE.sectors,RIDGE.rings,RIDGE.side,q);
  for(const sector of RIDGE.sectors){
    const range=sector.ranges[q];
    sector.geometry.setIndex(RIDGE.indices[q]);sector.geometry.setDrawRange(range.start,range.count);
  }
  RIDGE.q=q;
}

// Use one atmosphere for the walkable mountains and the horizon beyond them.
// Sentinel TCI already includes the August sun and deep canopy shadows. Open
// its shadow range before applying in-game light, keeping the RGB ratios intact.
API.mountainImageGrade=`
#ifdef USE_MAP
  float gwReflectance=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
  float gwShadow=1.0-smoothstep(0.045,0.32,gwReflectance);
  diffuseColor.rgb*=1.0+2.6*gwShadow;
  diffuseColor.rgb+=vec3(0.016,0.022,0.017)*gwShadow;
#endif`;
const ridgeWeather={value:new T.Vector2()};
API.mountainAtmosphere=sh=>{
  sh.uniforms.gwRWx=ridgeWeather;
  sh.vertexShader="varying vec3 vGwRW;\n"+sh.vertexShader.replace("#include <begin_vertex>",
    "#include <begin_vertex>\nvGwRW=(modelMatrix*vec4(transformed,1.0)).xyz;");
  sh.fragmentShader=fsDefs()+"varying vec3 vGwRW;uniform vec2 gwRWx;\n"+NOISE+CLOUD_FN+
    sh.fragmentShader.replace("#include <fog_fragment>",FOG_PRE+"#include <fog_fragment>\n#ifdef USE_FOG\n"+
      AP_FN("distance(vGwRW.xz,cameraPosition.xz)","gwRWx.y")+`
        float dist=distance(vGwRW.xz,cameraPosition.xz);
        float cloud=gwCloud(vGwRW.xz,vGwRW.y,dist,gwRWx.x,gwRWx.y*0.55);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*1.12+vec3(0.03),cloud);
#endif`);
};

// Three's spheres extend kilometres above these thin slopes. Check the sector
// boxes in terrain space with the camera actually rendering this scene.
function cullRidge(scene,group){
  const before=scene.onBeforeRender,after=scene.onAfterRender,parts=group.children;
  const screens=[],project=new T.Matrix4(),states=[];
  let depth=0;
  scene.onBeforeRender=function(renderer,sc,camera,target){
    before.call(this,renderer,sc,camera,target);
    const views=camera.isArrayCamera?camera.cameras:null,n=views?views.length:1;
    for(let i=0;i<n;i++){
      const eye=views?views[i]:camera;
      const frustum=screens[i]||(screens[i]=new T.Frustum());
      project.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse).multiply(group.matrixWorld);
      frustum.setFromProjectionMatrix(project);
    }
    // A reflection pass can render the same scene from inside another render.
    // Test against original visibility in every pass, then restore its caller.
    const saved=states[depth]||(states[depth]=[]);depth++;
    for(let i=0;i<parts.length;i++){
      const part=parts[i];saved[i]=part.visible;
      let visible=false;
      if(states[0][i])for(let j=0;j<n;j++)if(screens[j].intersectsBox(part.geometry.boundingBox)){visible=true;break;}
      part.visible=visible;
    }
  };
  scene.onAfterRender=function(renderer,sc,camera){
    const saved=states[--depth];
    for(let i=0;i<parts.length;i++)parts[i].visible=saved[i];
    after.call(this,renderer,sc,camera);
  };
}

async function buildRidge(G){
  try{
    const response=await fetch("terrain/gwanak-relief.bin");
    if(!response.ok)throw Error("Regional terrain HTTP "+response.status);
    const sectors=reliefGeometry(G,await response.arrayBuffer());
    const mat=new T.MeshLambertMaterial({color:0x566f55});
    const light={value:new T.Vector4(1,1,1,0)};
    mat.onBeforeCompile=sh=>{
      sh.uniforms.gwLeaf=light;
      sh.vertexShader="varying vec3 vGwRN;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvGwRN=normalize(mat3(modelMatrix)*objectNormal);");
      sh.fragmentShader="uniform vec4 gwLeaf;varying vec3 vGwRN;\n"+
        sh.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
#ifdef USE_MAP
  float leaf=smoothstep(0.05,0.30,(diffuseColor.g-max(diffuseColor.r,diffuseColor.b))/max(diffuseColor.g,0.01));
  // Only the near regional mosaic has 10 m RGB. Fade to the atmospheric
  // colour of the outer, more coarsely sampled skyline beyond its edges.
  float edge=min(min(vMapUv.x,1.0-vMapUv.x),min(vMapUv.y,1.0-vMapUv.y));
  diffuseColor.rgb = mix(vec3(0.08,0.13,0.10),diffuseColor.rgb,smoothstep(0.0,0.04,edge));
  diffuseColor.rgb *= mix(vec3(1.0),gwLeaf.rgb,leaf);
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.38,0.41,0.40),leaf*gwLeaf.a);
  // 원경 능선: 미세 수관 알갱이 + 소나무/참나무 군락 톤 + 급경사 화강암 암반
  float rDist=distance(vGwRW.xz,cameraPosition.xz);
  float rDet=1.0-smoothstep(2600.0,9500.0,rDist);
  if(rDet>0.01){
    float f1=gwFVN(vGwRW.xz*0.075),f2=gwFVN(vGwRW.xz*0.18+vec2(4.1,2.7));
    float grain=f1*0.58+f2*0.42;
    float gRel=clamp((dFdx(grain)+dFdy(grain))*2.6,-0.12,0.13);
    float stnd=gwFVN(vGwRW.xz*0.012+vec2(1.9,6.3));
    vec3 spTint=mix(vec3(0.86,0.94,0.90),vec3(1.07,1.03,0.88),smoothstep(0.28,0.78,stnd));
    diffuseColor.rgb*=mix(vec3(1.0),spTint*(0.88+0.24*grain+gRel),leaf*rDet);
    float rSlope=1.0-abs(vGwRN.y);
    float rRock=smoothstep(0.22,0.48,rSlope)*smoothstep(200.0,380.0,vGwRW.y)*(1.0-leaf*0.75)*rDet;
    if(rRock>0.01){
      float rj=abs(gwFVN(vGwRW.xz*0.045+vec2(vGwRW.y*0.04,-vGwRW.y*0.03))*2.0-1.0);
      vec3 gCol=mix(vec3(0.46,0.46,0.45),vec3(0.68,0.66,0.62),grain)*mix(0.62,1.08,smoothstep(0.04,0.28,rj))*(1.0+gRel);
      diffuseColor.rgb=mix(diffuseColor.rgb,gCol,rRock*0.62);
    }
  }
#endif`);
      sh.fragmentShader=sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n"+API.mountainImageGrade);
      API.mountainAtmosphere(sh);
    };
    mat.customProgramCacheKey=()=>"gwGlo30"+TIER[tierNow()].q;
    const group=new T.Group();group.name="regional-terrain";group.matrixAutoUpdate=false;
    const updateWeather=()=>{ridgeWeather.value.set(performance.now()/1000,WXF.k);};
    for(const sector of sectors){
      const mesh=new T.Mesh(sector.geometry,mat);
      mesh.name="forest-ridge";mesh.userData.gwForest="ridge";mesh.renderOrder=-5;
      mesh.matrixAutoUpdate=false;mesh.updateMatrix();
      mesh.onBeforeRender=updateWeather;
      group.add(mesh);
    }
    group.updateMatrix();
    RIDGE.mesh=group.children[0];RIDGE.leaf=light.value;ridgeSeason();
    G.camera.far=Math.max(G.camera.far,40000);G.camera.updateProjectionMatrix();
    G.scene.add(group);cullRidge(G.scene,group);ST.ridge=true;ST.ridgeVerts=RIDGE.mesh.geometry.attributes.position.count;
    reliefTexture(G);
  }catch(error){ST.errors++;console.warn("[forest] Regional terrain",error);}
}

function reliefTexture(G){
  const url=tierNow()==="low"?"terrain/gwanak-sentinel-small.jpg":"terrain/gwanak-sentinel.jpg";
  if(RIDGE.image===url)return;
  RIDGE.image=url;
  new T.TextureLoader().load(url,tex=>{
    if(RIDGE.image!==url){tex.dispose();return;}
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=Math.min(4,G.renderer.capabilities.getMaxAnisotropy());
    const mat=RIDGE.mesh.material,old=mat.map;
    mat.map=tex;mat.color.set(0xffffff);mat.needsUpdate=true;
    window.MountainTerrain?.setMosaic(tex);
    if(old)old.dispose();
  },undefined,()=>{if(RIDGE.image===url){ST.errors++;console.warn("[forest] Missing regional satellite image",url);}});
}

const SEA_RIDGE={spring:[1.08,1.07,0.96,0],summer:[1,1,1,0],autumn:[1.52,0.86,0.70,0],winter:[0.98,0.85,0.80,0.22]};
function ridgeSeason(){
  const color=SEA_RIDGE[season()]||SEA_RIDGE.summer;
  if(RIDGE.leaf)RIDGE.leaf.fromArray(color);
  window.MountainTerrain?.tint?.fromArray(color);
}

// Plaza paving and custom building footprints can install after Roads graded
// the tree sources. Check the full map once the building queue drains, then
// mark the source matrices for both near and distant impostor copies.
const hiddenTree=new T.Matrix4().makeScale(0,0,0);
function clearOccupiedTrees(G){
  const roads=window.Roads,trees=G.campusTrees;
  if(!trees||!roads?.ready||roads.error)return;
  const road=roads.blocked,building=G.buildingAt;
  if(road!==lastRoadMask||building!==lastBuildingMask){
    lastRoadMask=road;lastBuildingMask=building;pendingTreeClear=true;DIRTY=true;
  }
  if(!pendingTreeClear||window.BuildQueue?.pending)return;
  pendingTreeClear=false;
  for(const mesh of [trees.pine,trees.broad]){
    const matrix=mesh.instanceMatrix.array;
    let changed=false;
    for(let i=0;i<mesh.count;i++){
      const j=i*16,x=matrix[j+12],z=matrix[j+14];
      if(matrix[j+5]===0||!(road(x,z,0)||building(x,z,0)))continue;
      mesh.setMatrixAt(i,hiddenTree);changed=true;
    }
    if(changed)mesh.instanceMatrix.needsUpdate=true;
  }
}

/* ───────── 설치 ───────── */
function install(G){if(!M.ok)buildMask(G.D,G.hAt,G.BASE||40);buildRidge(G);ridgeSeason();
  let tries=0;const tick=()=>{try{
    if(!CAN.mat){const tx=window.TEXTURES;if(tries++>16||!tx||tx.ready||tx.stats&&tx.stats.ground===false&&tries>4){if(canopyPatch(G))canopySeason();}}
    else{// 다른 모듈이 지형 재질 onBeforeCompile 을 다시 바꾸면 다시 감싼다, 품질(세포 잡음 켜기)이 바뀌면 다시 컴파일
      {let f=CAN.mat.onBeforeCompile,has=false;for(let i=0;f&&i<8;i++){if(f===CAN.fn){has=true;break;}f=f.gwWraps;}/* gfx-plus.js 가 감싼 경우(gwWraps) 다시 붙이지 않는다 */if(!has)canopyPatch(G);}if(CAN.q!==TIER[tierNow()].q){CAN.q=TIER[tierNow()].q;CAN.mat.needsUpdate=true;}}
    if(RIDGE.mesh&&RIDGE.q!==TIER[tierNow()].q){setReliefDetail(TIER[tierNow()].q);RIDGE.mesh.material.needsUpdate=true;reliefTexture(G);}
    texTick();
    const s=season();if(s!==ST.season){ST.season=s;canopySeason();ridgeSeason();}else if(CAN.U)CAN.U.gwFL.value.x=TIER[tierNow()].lift*((SEA_CAN[s]||[])[5]?0.7:1);
    clearOccupiedTrees(G);}catch(e){if(ST.errors++<5)console.warn("[forest]",e);}};
  setInterval(tick,1000);tick();
  API.stats=()=>({tier:tierNow(),season:season(),thin:ST.thin,ring:ST.ring.slice(),ringMs:ST.ringMs,fills:ST.fills,canopy:ST.canopy,ridge:ST.ridge,ridgeVerts:ST.ridgeVerts,maskBytes:ST.maskBytes,maskSize:ST.maskSize,maskMs:M.ms,errors:ST.errors,tex:ST.tex||"",granite:!!FT.gr,texW:+TEXU.gwFX.value.x.toFixed(2),texGpuKB:ST.texGpuKB||0,texErr:FT.err});
  API.ready=true;}
(function wait(n){const G=window.__g;if(G&&G.scene&&G.D&&G.hAt&&G.renderer){try{install(G);}catch(e){console.warn("[forest] install",e);API.error=String(e);}}else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
