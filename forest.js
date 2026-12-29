/* forest.js — 관악산 숲을 메모리 적게 빽빽하게 (2026-11-29, 숲 스레드)
   사용자: "메모리 덜 잡아먹는 방법으로 숲을 표현할수 있을까? 산이라 나무가 많아야 되는데 듬성듬성한데"
           → 수정 지시 "산은 텍스쳐로 나무가 많은거처럼 하게 하고, 길에 있는 나무만 object로 넣어"
   ① 산, 숲(주력): 지형 재질 셰이더가 숲 마스크와 생태 자료(mountain-terrain.js 의 ecology)를 읽어 가까이는 낙엽 바닥, 멀리는
      위에서 본 수관을 그린다. 소나무와 참나무류의 분포, 암릉, 골짜기 그늘은 Sentinel-2 와 실측 표고에서 온다. 지오메트리 추가 없음.
   ② 3D 나무는 길가만: index.html 이 뿌리던 숲 나무(최대 8000)는 길(차도, 인도, 계단)에서 12m 안 것만 남긴다(Forest.thin).
      공원과 잔디의 나무, 가로수, 숲 나무가 같은 사진 아틀라스를 공유한다. 줄기와 잎을 한 메시로 그린다.
   ③ 보통, 높음은 플레이어 둘레 고리(90/130m) 안의 길가 숲 띠(길에서 14~34m)를 격자+해시 위치의 진짜 나무로 촘촘히 채운다.
      render.js '가까운 나무 복사본'(고정 크기 InstancedMesh) 빈칸에 넣으므로 그리기 호출, 버퍼 0 추가. 차도, 인도(Roads.blocked), 건물 2.5m, 
      체육시설, 잔디, 광장(마스크에서 뺌)은 피한다. 낮음은 반경과 밀도를 줄여 길가 나무를 표시한다.
   ④ 지도 밖 산: Copernicus GLO-30 지표고와 Sentinel-2 자연색 영상으로 관악산과 주변 시가지를 잇는다.
   ?forest=0은 숲 지형과 나무 솎기를 끈다. window.Forest {off, stats(), masks}. 측정 tests/forestshots.js. */
(function(){
"use strict";
const T=window.THREE;const QS=new URLSearchParams(location.search);
// 배포가 스크립트 주소에 붙이는 ?v= 를 나중에 받는 모듈에도 붙인다
const VERSION=(document.currentScript?.src||"").match(/\?v=[^#]*/)?.[0]||"";
const API=window.Forest={off:!T||QS.get("forest")==="0",stats:()=>({off:true})};
if(API.off)return;
const MOBILE=window.__isMobile??(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||Math.min(screen.width,screen.height)<760);
const GFXOFF=/^(0|off)$/.test(QS.get("gfx")||"");
// 품질별: 근경 고리 반경, 격자 간격, 지붕 들어 올림 높이, 세포 잡음 쓰기
// band: 근경 고리에서 진짜 나무를 채우는 길가 띠 폭(m, 0 = 고리 안 씀). 낮음은 셰이더와 작은 고리를 쓴다.
// 정점 들어 올림(lift)은 거친 ground 칸과 잘게 나눈 roads-terrain/국소 지형 타일 경계에 T-접합 갈라짐(산 사면 틈)을
// 만들므로 0으로 둔다. 프래그먼트 셰이더의 수관 텍스처, 가짜 노멀, 화강암, 계절 색은 그대로 유지한다.
const TIER={low:{ring:55,cell:5.6,fill:0.90,band:14,lift:0,q:0},mid:{ring:90,cell:4.6,fill:0.95,band:22,lift:0,q:1},high:{ring:130,cell:4.0,fill:1,band:34,lift:0,q:1}};
API.quality=()=>TIER[tierNow()].q;
const tierNow=()=>{const t=window.GFX&&GFX.tier;return t==="ultralow"?"low":TIER[t]?t:(MOBILE?"low":"mid");};
const ST={thin:null,ring:[0,0],fills:0,ringMs:0,canopy:false,ridge:false,season:"",maskBytes:0,errors:0};
function season(){const s=document.body&&document.body.dataset.season;if(s)return s;try{if(window.ASSETS&&ASSETS.season&&ASSETS.season.cur)return ASSETS.season.cur;}catch(e){}return "spring";}
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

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
    return d;
  }
  function roadMask(g,withPaths){
    g.lineJoin="round";g.lineCap="round";g.strokeStyle="#000";
    for(const [i,r] of D.r.entries()){if(r.tu)continue;const car=CAR.test(r.t);if(!car&&!withPaths)continue;g.lineWidth=((window.CampusWalkways?.width(r,i)||RW[r.t]||3)+(car?4:2))/CS;g.beginPath();(r.displayPath||r.p).forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.stroke();}
    return g.getImageData(0,0,W,H).data;}
  const wrf={willReadFrequently:true},ca=mk(),cb=mk(),ga=ca.getContext("2d",wrf),gb=cb.getContext("2d",wrf);
  // putImageData copied the land colors. Reuse its RGBA storage as four independent byte grids.
  const painted=drawLand(ga),N=W*H;gb.drawImage(ca,0,0);
  const grid=i=>new Uint8Array(painted.buffer,painted.byteOffset+i*N,N);
  const red=(id,index)=>{const o=grid(index);for(let i=0;i<N;i++)o[i]=id[i*4];return o;};
  const A=red(roadMask(ga,false),0),pixels=roadMask(gb,true),Bm=red(pixels,1);cb.width=cb.height=0;
  // 가장자리 거리: A 에서 밀도 0.35 미만을 0 으로 두고 두 번 훑는 근사 거리(칸 단위 → m)
  // The last RGBA readback is no longer used. Its four bytes per cell fit one distance.
  const E=new Float32Array(pixels.buffer,pixels.byteOffset,N),D1=CS,D2=CS*1.4142;
  function distance(out){
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;let v=E[k];if(!v)continue;if(i>0)v=Math.min(v,E[k-1]+D1);if(j>0){v=Math.min(v,E[k-W]+D1);if(i>0)v=Math.min(v,E[k-W-1]+D2);if(i<W-1)v=Math.min(v,E[k-W+1]+D2);}E[k]=v;}
    for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){const k=j*W+i;let v=E[k];if(!v)continue;if(i<W-1)v=Math.min(v,E[k+1]+D1);if(j<H-1){v=Math.min(v,E[k+W]+D1);if(i<W-1)v=Math.min(v,E[k+W+1]+D2);if(i>0)v=Math.min(v,E[k+W-1]+D2);}E[k]=v;}
    for(let i=0;i<N;i++)out[i]=Math.min(255,E[i]);
    return out;
  }
  for(let i=0;i<N;i++)E[i]=A[i]<90?0:1e6;
  const EG=distance(A); // 밀도값을 다 읽었으니 같은 칸에 거리(m)를 적는다.
  // 길까지 거리(m): 차도·보도·계단·산책로 가장자리의 실제 수림만 근거리 나무로 표시한다. 3D 나무는 이 띠에만.
  // 두 번 다 처음에 검정으로 전부 덮으므로 첫 캔버스를 길과 경계에도 다시 쓴다.
  const gr=ga;gr.fillStyle="#000";gr.fillRect(0,0,W,H);gr.strokeStyle="#fff";gr.lineCap="round";gr.lineJoin="round";
  for(const [i,r] of D.r.entries()){if(r.tu)continue;gr.lineWidth=Math.max(1,(window.CampusWalkways?.width(r,i)||RW[r.t]||3)/CS);gr.beginPath();(r.displayPath||r.p).forEach((q,i)=>i?gr.lineTo(X(q[0]),Z(q[1])):gr.moveTo(X(q[0]),Z(q[1])));gr.stroke();}
  const rd=gr.getImageData(0,0,W,H).data;for(let i=0;i<N;i++)E[i]=rd[i*4]>60?0:1e6;
  const RDm=distance(grid(2));
  // 캠퍼스 안(경계 고리 안): 밝은 숲 색, 비탈 나무 더 심기(사용자 2026-11-29 "학교 내부 산이 너무 까만 느낌")
  {const gc=ga;gc.fillStyle="#000";gc.fillRect(0,0,W,H);gc.fillStyle="#fff";if(D.campus)for(const ring of D.campus){gc.beginPath();ring.forEach((q,i)=>i?gc.lineTo(X(q[0]),Z(q[1])):gc.moveTo(X(q[0]),Z(q[1])));gc.closePath();gc.fill();}
   M.camp=red(gc.getImageData(0,0,W,H).data,3);ca.width=ca.height=0;}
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
  // 길까지 거리는 0~255m 정수다. 같은 거리에서는 원래 순서를 지킨다.
  const bins=[],set=new Set();let park=0,nb=0,roadMax=0;
  for(const p of pts){
    const k=mIdx(p[0],p[1]);
    if(k<0||M.dens[k]<128){set.add(p);park++;continue;}
    const d=M.road[k];
    if(d<=ROADBAND){set.add(p);nb++;roadMax=Math.max(roadMax,d);}
    else{
      (bins[d]??=[]).push(p);
      if(M.camp[k]>=128)set.add(p);
    }
  }
  const room=(MOBILE?920:1920)-park;
  let kept=nb;
  for(let d=ROADBAND+1;kept<room&&d<bins.length;d++){
    const row=bins[d];if(!row)continue;
    for(let j=0;j<row.length&&kept<room;j++){set.add(row[j]);kept++;roadMax=d;}
  }
  const out=pts.filter(p=>set.has(p));
  // 캠퍼스 안 숲 비탈(밀도 0.5 이상, 길에서 4m, 건물 둘레는 마스크가 이미 뺌)에 격자+해시로 더 심는다. 휴대폰은 절반
  const ADD=MOBILE?700:1400,step=MOBILE?9:6.5,xs=[],zs=[],cand=[];
  for(let x=M.X0;x<M.X1;x+=step)xs.push(x);
  for(let z=M.Z0;z<M.Z1;z+=step)zs.push(z);
  const cols=xs.length,cells=cols*zs.length;
  const jitter=n=>((n&255)/256-.5)*step*.8;
  const hash=(x,z)=>h32(Math.round(x/step),Math.round(z/step),31);
  // 같은 해시 안에서는 위에서부터 왼쪽 순서다. 뽑힌 좌표만 배열을 만든다.
  for(let j=0;j<zs.length;j++)for(let i=0;i<cols;i++){
    const x=xs[i],z=zs[j],h=hash(x,z),k=mIdx(x+jitter(h),z+jitter(h>>>8));
    if(k>=0&&M.camp[k]>=128&&M.dens[k]>=128&&M.road[k]>=4)cand.push((h>>>16)*cells+j*cols+i);
  }
  cand.sort((a,b)=>a-b);
  const added=Math.min(ADD,cand.length);
  for(let j=0;j<added;j++){
    const k=cand[j]%cells,x=xs[k%cols],z=zs[Math.floor(k/cols)],h=hash(x,z);
    out.push([x+jitter(h),z+jitter(h>>>8)]);
  }
  ST.thin={before:pts.length,after:out.length,campusAdded:added,park,forestKept:kept,roadBand:nb,forestDropped:pts.length-park-kept,roadMax,maskMs:M.ms};return out;};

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
    // The deck at 142 and paved parking aisles such as 310 can lie outside the drive mask.
    if(window.RetainingWalls?.onDeck?.(x,z)||RD?.isParkingApron?.(x,z))continue;
    const r1=((h2>>>10)&1023)/1024,r2=((h2>>>20)&1023)/1024,r3=(h32(gx,gz,23)&1023)/1024;
    const sc=0.72+r1*0.62;_s.set(sc,sc*(0.85+r2*0.45),sc);_q.setFromAxisAngle(_y,r3*6.283);_p.set(x,(RD?.groundHeight||G.hAt)(x,z)-0.2,z);_m.compose(_p,_q,_s);_m.toArray(dm,n*16);
    _c.setHSL(0.25+r2*0.06,0.2,0.85+r1*0.15);seaTint(_c,pine,gx*7+gz,r3,sea);dc[n*3]=_c.r;dc[n*3+1]=_c.g;dc[n*3+2]=_c.b;n++;}
  ST.ring[idx?1:0]=n-n0;ST.fills++;ST.ringMs=Math.round((performance.now()-t0)*10)/10;return n;};

/* ───────── 4) 숲 지붕(지형 셰이더) ───────── */
const CAN={tex:null,U:null,mat:null,fn:null};
// 구름 띠 세기: 맑음 0.35(옅은 띠), 비 0.85, 폭우 1. 바뀌면 천천히 따라감
const WXF={rain:false,heavy:false,k:0.12};addEventListener("gwanak:weather",e=>{const d=e.detail||{};WXF.rain=!!d.rain;WXF.heavy=!!d.heavy;});
function cloudK(){const t=WXF.heavy?1:WXF.rain?0.85:0.12;WXF.k+=(t-WXF.k)*0.01;return WXF.k;}
/* 마스크 텍스처 하나(8m 칸 RGBA8): R 지붕 색 무게, G 들어 올림 무게, B 지형 곡률(128 = 평평, 밝음 = 능선, 어두움 = 골짜기),
   A 화강암 노출 무게(높고 가파른 곳 + OSM bare_rock/rock 면). 참고 사진(공대 뒤 관악산, 윗공대 항공): 빽빽한 혼합림 얼룩,
   골짜기 어둡고 능선 밝음, 위쪽 비탈에 길쭉한 회백색 바위 패치, 중턱에 걸린 구름. */
function canopyTex(R){const W2=Math.ceil(M.W/2),H2=Math.ceil(M.H/2),ch=4,G=window.__g,hAt=G.hAt,BASE=G.BASE||40,C2=M.CS*2;
  const rc=document.createElement("canvas");rc.width=W2;rc.height=H2;const g=rc.getContext("2d",{willReadFrequently:true});g.fillStyle="#fff";
  for(const ar of G.D.a)if(/^(bare_rock|rock|cliff|scree)$/.test(ar.t)){g.beginPath();ar.p.forEach((q,i)=>{const x=(q[0]-M.X0)/C2,z=(q[1]-M.Z0)/C2;i?g.lineTo(x,z):g.moveTo(x,z);});g.closePath();g.fill();}
  // Read a rock pixel, then write the mask over it.
  const rp=g.getImageData(0,0,W2,H2).data,a=new Uint8Array(rp.buffer,rp.byteOffset,rp.length);rc.width=rc.height=0;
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
  {const b1=new Float32Array(W2*H2),b2=H0; // blur overwrites all of H0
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
const VS_HEAD=`uniform sampler2D gwFM;uniform vec4 gwFB;uniform vec4 gwFCam;uniform vec4 gwFL;varying vec3 vGwNw;varying vec4 vGwFW;\n`;
const VS_BODY=`
{ vec4 gwW4 = modelMatrix * vec4( transformed, 1.0 );
  vec4 gwM = texture2D( gwFM, ( gwW4.xz - gwFB.xy ) * gwFB.zw );
  float gwD = distance( gwW4.xz, gwFCam.xy );
  float gwL = gwM.g * smoothstep( gwFCam.z, gwFCam.w, gwD ) * gwFL.x;
  transformed.y += gwL; vGwNw = normalize( mat3( modelMatrix ) * objectNormal ); vGwFW = vec4( gwW4.x, gwL, gwW4.z, gwW4.y + gwL ); }`;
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
/* 화강암 노두 타일 gwFR(항공 스캔, CC0, 출처 tex/SOURCES.md). 숲 색과 수관, 숲 바닥은 mountain-terrain.js 의 ecology 를 같이 쓴다.
   gwFX.y 화강암 무게(로드 전 0), gwFY: 화강암 타일 두 크기(1/m). */
const TEXU={gwFR:{value:null},gwFX:{value:new T.Vector4(0,0,0,0)},gwFY:{value:new T.Vector4(1/70,1/33,0,0)}};
const TEX_FN=`uniform sampler2D gwFR;uniform vec4 gwFX;uniform vec4 gwFY;
vec4 gwGranite( vec2 p ){ vec3 a = texture2D( gwFR, p * gwFY.x ).rgb;
#if GW_FQ > 0
  a = mix( a, texture2D( gwFR, p * gwFY.y + vec2( 0.21, 0.73 ) ).rgb, smoothstep( 0.4, 0.6, gwFVN( p * 0.017 + 1.7 ) ) );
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
  gl_FragColor.rgb = mix( gl_FragColor.rgb, gwPreFog, fogFactor * 0.50 * gwClr * smoothstep( 250.0, 1100.0, gwAd ) );
  float gwAp = smoothstep( 700.0, 5200.0, gwAd ) * ( 0.34 - 0.14 * gwClr );
  float gwLu = dot( gl_FragColor.rgb, vec3( 0.3, 0.59, 0.11 ) );
  vec3 gwBl = mix( vec3( gwLu ), gwHz * vec3( 0.80, 0.92, 1.10 ), 0.55 );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, gwBl, gwAp ); }
`;
const FOG_PRE="#ifdef USE_FOG\nvec3 gwPreFog = gl_FragColor.rgb;\n#endif\n";
const fsDefs=()=>"#define GW_FQ "+(TIER[tierNow()].q)+"\n"+((T.ShaderChunk.fog_fragment||"").indexOf("gwFC")>=0?"#define GW_RFOG 1\n":"");
/* 화강암 타일 지연 로딩: 지형 셰이더가 붙고 몇 초 뒤(첫 화면 내려받기에 끼지 않게). 낮음은 받지 않고 색 잡음으로 그린다. */
const PLACE=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1,T.RGBAFormat);PLACE.needsUpdate=true;TEXU.gwFR.value=PLACE;
const FT={gr:null,grBusy:false,g0:0,start:0,err:0};
function texLoad(url,cb){new T.TextureLoader().load(url,t=>{const R=window.__g&&__g.renderer,lo=tierNow()==="low";
    t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.anisotropy=Math.min(R&&R.capabilities?R.capabilities.getMaxAnisotropy():1,lo?2:8);t.needsUpdate=true;cb(t);},undefined,()=>{FT.err++;cb(null);});}
const texPx=t=>t&&t.image?t.image.width*t.image.height*4*4/3:0;
function texTick(){if(!FT.start||performance.now()<FT.start)return;const lo=tierNow()==="low";
  if(!lo&&!FT.gr&&!FT.grBusy&&FT.err<4){FT.grBusy=true;texLoad("tex/granite.jpg",t=>{FT.grBusy=false;if(!t)return;if(tierNow()==="low"){t.dispose();return;}FT.gr=t;TEXU.gwFR.value=t;FT.g0=performance.now();});}
  if(lo&&FT.gr){TEXU.gwFR.value=PLACE;FT.gr.dispose();FT.gr=null;FT.g0=0;TEXU.gwFX.value.y=0;}
  ST.texGpuKB=Math.round(texPx(FT.gr)/1024);}
// 매 프레임: 로드 뒤 1.2초에 걸쳐 무게를 올린다(갑자기 바뀌지 않게)
function texFade(){TEXU.gwFX.value.y=FT.gr&&FT.g0?Math.min(1,(performance.now()-FT.g0)/1200):0;}
const groundScan=()=>!!window.GroundDetail&&!GroundDetail.off;
const ECO=()=>window.MountainTerrain.ecology;
const FS_HEAD=()=>`uniform sampler2D gwFM;uniform sampler2D gwFCm;uniform vec4 gwFB;uniform vec4 gwFCam;uniform vec4 gwFL;varying vec3 vGwNw;varying vec4 vGwFW;
`+NOISE+CLOUD_FN+TEX_FN+ECO().glsl+`float gwCanK = 0.0; vec2 gwSlope = vec2( 0.0 );
`;
/* 숲 바닥과 수관: 가까이는 낙엽과 흙, 멀리는 위에서 본 수관. 캠퍼스 안은 나무를 실제로 세우므로 바닥을 더 멀리까지 보인다.
   gwFM: R 숲 무게, B 지형 곡률, A 지도에 표시된 바위. 가장자리는 잡음으로 들쭉날쭉하게 풀어 잔디와 섞는다. */
const FS_COLOR=`
{ vec3 gwS = pow( max( sampledDiffuseColor.rgb, vec3( 0.0 ) ), vec3( 1.0 / 2.2 ) );
  float gwGreen = smoothstep( 0.0, 0.06, gwS.g - max( gwS.r, gwS.b ) * 0.97 );
#ifdef GW_GROUND
  // ground-detail.js 가 있으면 바닥 캔버스의 알파가 자연 지면(약 0.88)과 포장(1)을 가른다
  gwGreen = 1.0 - smoothstep( 0.92, 0.97, sampledDiffuseColor.a );
#endif
  vec2 gwP = vGwFW.xz, gwMu = ( gwP - gwFB.xy ) * gwFB.zw;
  vec4 gwM = texture2D( gwFM, gwMu );
  float gwCm = texture2D( gwFCm, gwMu ).r;
  float gwD = distance( gwP, gwFCam.xy ), gwPix = ecPx( gwP );
  vec3 gwNrm = normalize( vGwNw ), eco = ecAt( gwP );
  // 가파른 사면에서 무늬가 세로로 늘어나지 않게 높이만큼 비켜 읽는다
  vec2 gwQ = gwP + ( vGwFW.w + gwFL.w ) * vec2( 0.50, 0.65 );
  float gwCrownH = ecCrown( gwQ );
  float gwEdge = mix( 0.5, ecN( gwP / 2.7 ) * 0.45 + ecN( gwP / 8.5 + 3.0 ) * 0.55, 1.0 - smoothstep( 3.0, 9.0, gwPix ) );
  gwCanK = smoothstep( 0.36, 0.62, gwM.r + ( gwEdge - 0.5 ) * 0.62 ) * gwGreen;
  float gwNear = ( 1.0 - smoothstep( mix( 70.0, 170.0, gwCm ), mix( 210.0, 430.0, gwCm ), gwD ) ) * mix( 1.0, 0.70, smoothstep( 60.0, 200.0, gwD ) );
  if ( gwCanK > 0.001 ) {
    float gwLum = dot( sampledDiffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
    vec3 gwFloor = diffuseColor.rgb, gwCol = vec3( 0.0 );
    // 무게가 0 인 쪽은 계산하지 않는다(휴대폰)
    if ( gwNear > 0.004 ) {
      gwFloor = ecFloor( gwQ, eco );
#ifdef GW_GROUND
      gwFloor = mix( diffuseColor.rgb, gwFloor, smoothstep( 35.0, 110.0, gwD ) ); // 발밑은 지면 스캔의 낙엽을 그대로 쓴다
#endif
    }
    if ( gwNear < 0.996 ) gwCol = ecWood( gwP, gwNrm, eco, gwLum, gwCrownH, gwPix, gwD );
    gwCol = mix( gwCol, gwFloor, gwNear );
    diffuseColor.rgb = mix( diffuseColor.rgb, gwCol, gwCanK );
#if GW_FQ > 0
    if ( gwPix < 14.0 ) gwSlope = ecSlope( gwQ, gwCrownH, gwPix ) * gwCanK * ( 1.0 - gwNear ) * ( 1.0 - smoothstep( 5.0, 14.0, gwPix ) ) * 6.0;
#endif
  }
  // 암릉: 여름 식생 지수가 낮은 숲 화소와 지도의 바위 면. 교내에서는 옹벽, 지붕을 바위로 읽지 않게 지도 바위만 쓴다.
  float gwRock = max( ecRock( gwP, gwNrm, eco, vGwFW.w + gwFL.w, gwPix ) * smoothstep( 0.45, 0.8, gwM.r ) * ( 1.0 - smoothstep( 0.1, 0.6, gwCm ) ),
    smoothstep( 0.42, 0.66, gwM.a + ( gwEdge - 0.5 ) * 0.5 ) * step( 0.02, gwM.a ) );
  vec4 gwG = gwGranite( gwP );
  gwRock = mix( gwRock, clamp( gwRock * 1.6 - ( 1.0 - gwG.a ) * 0.7, 0.0, 1.0 ), gwFX.y );
  if ( gwRock > 0.001 ) {
    // 회백색 화강암: 결(한 방향 줄무늬)과 얼룩, 테두리는 어둡게(수관 그늘)
    float gwGrain = gwFVN( vec2( gwP.x * 0.9 + gwP.y * 0.35, gwP.y * 0.12 ) ) * 0.6 + gwFVN( gwP * 0.6 ) * 0.4;
    vec3 gwRc = mix( vec3( 0.58, 0.55, 0.5 ), vec3( 0.80, 0.77, 0.70 ), gwGrain ) * mix( 0.7, 1.05, smoothstep( 0.0, 0.6, gwRock ) );
    vec3 gwRl = mix( pow( gwRc, vec3( 2.2 ) ), gwG.rgb * 1.25, gwFX.y ) * mix( 0.62, 1.06, smoothstep( 0.44, 0.90, eco.g ) );
    // 겨울엔 판석 위에도 눈이 조금
    gwRl = mix( gwRl, vec3( 0.86, 0.9, 0.95 ), gwEcoS.z * 0.45 * smoothstep( 0.5, 0.9, gwG.a ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, gwRl, gwRock );
    gwSlope *= 1.0 - gwRock; } }`;
const FS_NORMAL=`
#if GW_FQ > 0
normal = normalize( normal - mat3( viewMatrix ) * vec3( gwSlope.x, 0.0, gwSlope.y ) );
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
// The recovery event reaches the canvas after the saved mask has been restored.
function applyCarve(){const tx=CAN.tex;if(!tx||!CARVE.length||!M.ok||window.__gwCtxLost)return;const a=tx.image.data,W2=tx.image.width,H2=tx.image.height,C2=M.CS*2;
  for(const list of CARVE.splice(0))for(const q of list){const x=q[0],z=q[1],r=q[2]||4,R2=r+C2;
    const i0=Math.max(0,Math.floor((x-R2-M.X0)/C2)),i1=Math.min(W2-1,Math.ceil((x+R2-M.X0)/C2)),j0=Math.max(0,Math.floor((z-R2-M.Z0)/C2)),j1=Math.min(H2-1,Math.ceil((z+R2-M.Z0)/C2));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(M.X0+(i+.5)*C2-x,M.Z0+(j+.5)*C2-z),k=sstep(r,R2+C2*0.5,d),o=(j*W2+i)*4+1;if(k<1)a[o]=Math.min(a[o],Math.round(a[o]*k));}}
  tx.needsUpdate=true;ST.carved=(ST.carved||0)+1;}
function canopyPatch(G){const R=G.renderer;let gm=null;G.scene.traverse(o=>{if(gm||!o.isMesh||!o.geometry||!o.geometry.parameters)return;const p=o.geometry.parameters;if(o.geometry.type==="PlaneGeometry"&&p.width>800&&p.height>800&&o.material&&o.material.map)gm=o;});
  if(!gm)return false;CAN.mesh=gm;const mat=gm.material;if(!CAN.tex){CAN.tex=canopyTex(R);applyCarve();}
  const W2=CAN.tex.image.width,H2=CAN.tex.image.height;
  if(!CAN.U)CAN.U=Object.assign({gwFM:{value:CAN.tex},gwFCm:{value:CAN.campTex},gwFB:{value:new T.Vector4(M.X0,M.Z0,1/(W2*M.CS*2),1/(H2*M.CS*2))},gwFCam:{value:new T.Vector4(0,0,100,200)},gwFL:{value:new T.Vector4(0,0,0,G.BASE||40)}},TEXU,ECO().uniforms);
  const prev=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey;
  const fn=function(sh,r){if(prev&&prev!==T.Material.prototype.onBeforeCompile)prev.call(this,sh,r);Object.assign(sh.uniforms,CAN.U);
    sh.vertexShader=VS_HEAD+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>"+VS_BODY);
    sh.fragmentShader=fsDefs()+(groundScan()?"#define GW_GROUND 1\n":"")+FS_HEAD()+sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>"+FS_COLOR).replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>"+FS_NORMAL).replace("#include <fog_fragment>",FOG_PRE+"#include <fog_fragment>"+FS_FOG);};
  fn.gwForest=1;mat.onBeforeCompile=fn;const k0=prevKey&&!prevKey.gwForest?prevKey:null;
  const key=function(){return (k0?k0.call(this):"")+"|gwForestEco"+TIER[tierNow()].q+(groundScan()?"g":"");};key.gwForest=1;mat.customProgramCacheKey=key;mat.needsUpdate=true;CAN.mat=mat;CAN.fn=fn;CAN.q=TIER[tierNow()].q;
  gm.onBeforeRender=function(r,s,cam){CAN.U.gwFCam.value.set(cam.position.x,cam.position.z,22,95);CAN.U.gwFL.value.y=performance.now()/1000;CAN.U.gwFL.value.z=cloudK();texFade();/* 들어 올림: 카메라 22m 안 0 → 95m 에서 다(플레이어가 지붕 아래 묻히지 않게) */};
  if(!FT.start)FT.start=performance.now()+(navigator.webdriver?500:3000);ST.canopy=true;return true;}
function canopySeason(){if(CAN.U)CAN.U.gwFL.value.x=TIER[tierNow()].lift;}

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
    mat.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,ECO().uniforms);
      sh.vertexShader="varying vec3 vGwRN;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvGwRN=normalize(mat3(modelMatrix)*objectNormal);");
      sh.fragmentShader="varying vec3 vGwRN;\n"+ECO().glsl+
        sh.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
#ifdef USE_MAP
  float leaf=smoothstep(0.05,0.30,(diffuseColor.g-max(diffuseColor.r,diffuseColor.b))/max(diffuseColor.g,0.01));
  float ecoLum=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
  ${API.mountainImageGrade}
  // Only the near regional mosaic has 10 m RGB. Fade to the atmospheric
  // colour of the outer, more coarsely sampled skyline beyond its edges.
  float edge=min(min(vMapUv.x,1.0-vMapUv.x),min(vMapUv.y,1.0-vMapUv.y));
  vec2 ridgeP=vGwRW.xz;
  vec3 ridgeN=normalize(vGwRN),eco=ecAt(ridgeP);
  float ridgePx=ecPx(ridgeP);
  vec3 wood=ecWood(ridgeP,ridgeN,eco,ecoLum,ecCrown(ridgeP+vGwRW.y*vec2(0.50,0.65)),ridgePx,distance(ridgeP,cameraPosition.xz));
  diffuseColor.rgb=mix(diffuseColor.rgb,wood,leaf);
  float rock=smoothstep(0.24,0.50,1.0-abs(ridgeN.y)+0.16*(ecN(ridgeP/31.0)-0.5))*smoothstep(200.0,380.0,vGwRW.y)*(1.0-leaf*0.8);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(0.34),vec3(0.52,0.50,0.46),ecN(ridgeP/17.0)),rock*0.7);
  diffuseColor.rgb=mix(vec3(0.08,0.13,0.10),diffuseColor.rgb,smoothstep(0.0,0.04,edge));
#endif`);
      API.mountainAtmosphere(sh);
    };
    mat.customProgramCacheKey=()=>"gwGlo30Eco"+TIER[tierNow()].q;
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
    RIDGE.mesh=group.children[0];ridgeSeason();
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

function ridgeSeason(){ECO().setSeason(season());}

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
    if(RIDGE.mesh&&RIDGE.q!==TIER[tierNow()].q){setReliefDetail(TIER[tierNow()].q);RIDGE.mesh.material.needsUpdate=true;window.MountainTerrain.refresh?.();reliefTexture(G);}
    texTick();
    const s=season();if(s!==ST.season){ST.season=s;canopySeason();ridgeSeason();}else if(CAN.U)canopySeason();
    clearOccupiedTrees(G);}catch(e){if(ST.errors++<5)console.warn("[forest]",e);}};
  G.renderer.domElement?.addEventListener?.("webglcontextrestored",applyCarve);
  setInterval(tick,1000);tick();
  // 능선 나무 요철과 먼 동네는 첫 화면 뒤에 받는다(그리기 호출 2)
  if(!/^(0|off)$/.test(QS.get("horizon")||""))setTimeout(()=>{const js=document.createElement("script");js.src="mountain-horizon.js"+VERSION;js.onerror=()=>console.warn("[forest] mountain-horizon.js");document.head.appendChild(js);},navigator.webdriver?300:3500);
  API.stats=()=>({tier:tierNow(),season:season(),thin:ST.thin,ring:ST.ring.slice(),ringMs:ST.ringMs,fills:ST.fills,canopy:ST.canopy,ridge:ST.ridge,ridgeVerts:ST.ridgeVerts,maskBytes:ST.maskBytes,maskSize:ST.maskSize,maskMs:M.ms,errors:ST.errors,ecology:ECO().ready,granite:!!FT.gr,texGpuKB:ST.texGpuKB||0,texErr:FT.err});
  API.ready=true;}
(function wait(n){const G=window.__g;if(G&&G.scene&&G.D&&G.hAt&&G.renderer){try{install(G);}catch(e){console.warn("[forest] install",e);API.error=String(e);}}else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
