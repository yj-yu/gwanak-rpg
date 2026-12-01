/* fill.js — 캠퍼스 빈 잔디 공터를 숲으로 채우기, 102동(정보화본부) 옆 주차장 (2026-11-29, 빈터 채우기 스레드)
   사용자: "여기 중앙전산원 근처 너무 휑한데, 실제 보고 나무 빽빽히 넣고 주차장 넣고 해서 채워. 너무 휑하게 빈 곳은 나무를 넣자."
   ① 빈터 찾기(plan, 순수 함수라 Node 에서도 돈다): 캠퍼스 경계 안을 2m 칸으로 나눠 건물(둘레 7m, 광장을 따로 짓는 전용 모듈 동은 18m),
      모든 길(차도 폭 + 인도와 가로수 자리, 보행로 폭 + 2.5m), OSM 면(잔디, 공원, 운동장, 주차장, 물, 숲 등 university 를 뺀 전부),
      숲 지붕 셰이더 자리(해발 125m 위, Forest.densAt), 정류장, 횡단보도, 건물 입구(건물에 닿는 길 끝 10m), 이름 있는 광장(총장잔디,
      아크로, 자하연, 버들골, 정문 광장 등 EXCL)을 막는다. 남은 칸에서 지름 25m 원이 통째로 들어가는 곳만(모폴로지 열림) 채울 터로 본다.
   ② 나무: 4.6m 격자 + 해시 흔들림. 막힌 곳까지 거리로 밀도(가장자리 3~7m 성기게, 11m 안쪽 빽빽), 잡음 등고선으로 구불구불한
      빈 통로(산책로처럼), 군데군데 작은 빈터. 휴대폰은 절반.
      나무는 새 메시를 만들지 않고 index.html 의 숲 나무 목록(Forest.thin 뒤)에 덧붙인다. 그래서 Kenney 나무 모델, 계절 색(details.js),
      바람, 먼 나무 임포스터와 가까운 나무 복사본(render.js), 도로 위 나무 숨기기(roads.js)를 그대로 받고 그리기 호출은 0 늘어난다.
      목록은 앞 절반이 침엽, 뒤 절반이 활엽이라 활엽 위주(침엽 25%)로 넣으려고 침엽 쪽 남는 칸은 지도 밖 표시 좌표에 두었다가 곧바로 0 크기로 숨긴다.
   ③ 주차장: 102동 북쪽, 자연대 셔틀 정류장 옆 서비스 도로(OSM 471) 서쪽 잔디에 56면. 바닥은 campus.json 면 목록에 parking 으로 넣어
      roads.js 가 아스팔트, 식생 마스크(Roads.blocked), 걷는 높이를 맡게 하고(변을 10m 미만으로 잘라 roads.js 자동 주차 칸은 안 그림),
      주차선, 바퀴 멈춤턱, 주차된 차는 여기서 메시 하나로 합친다(그리기 호출 +1). 도로 쪽 화단 띠와 둘레 관목은 AssetLib bush InstancedMesh(+1, 가까이 갈 때 받음).
      위치는 캠퍼스 안내도와 OSM(정보화본부 102동, 자연대.행정관입구 정류장)을 참고한 대략 자리다.
   ?fill=0 이면 아무것도 하지 않는다. API window.CampusFill {off, stats, plan(D,o), lot}. 점검 tests/fillplan.js(Node), tests/filltest.js(브라우저). */
(function(){
"use strict";
const NODE=typeof window==="undefined";
/* ───────── 이름 있는 공간(채우지 않음): [x, z, 반경 m, 이름]. 좌표는 landmarks.js 와 같은 campus.json 미터 ───────── */
const EXCL=[[-45,160,60,"총장잔디"],[45,262,55,"아크로폴리스"],[53,257,40,"중도 앞 계단"],[51,355,30,"원형 광장"],[95,150,55,"자하연"],
  [-228,-468,70,"정문 광장"],[-165,-470,55,"정문 예술 공원"],[-123,-9,50,"4·19 기념탑"],[440,430,170,"버들골"],[172,918,60,"공대폭포"],
  [-141,713,40,"6·15 기념공원"],[35,97,75,"문화관 잔디광장"],[51,1282,80,"303동 광장"],[119,1356,70,"301동 광장"],[-254,314,60,"500동 광장"],
  [-46,-255,140,"대운동장"]];
// 광장, 계단, 데크를 따로 짓는 전용 모듈 동(둘레를 넓게 비운다)
// 집중 구역: 102동(정보화본부) 북쪽, 서쪽 공터(자연대 셔틀 정류장과 OSM 471 서비스 도로 사이), 24동 북쪽 잔디, 102동 남서쪽 길가 잔디
const FOCUS=[[[-194,168],[-122,170],[-96,193],[-103,236],[-125,240],[-160,246],[-181,302],[-198,302]],[[-97,200],[-50,242],[-70,246],[-104,240]],
  [[-198,300],[-160,300],[-150,330],[-130,365],[-140,398],[-192,398]]];
const PLAZA_DONG=new Set(["62","62-1","63","64","67","73","75","75-1","200","203","301","302","303","500","129","138","223","58","60"]);
const RW={trunk:12,trunk_link:8,primary:11,primary_link:7,secondary:10,secondary_link:7,tertiary:9,residential:7,living_street:6,unclassified:6,service:5,pedestrian:5,footway:2.6,path:2.2,track:3,cycleway:2.4,steps:3,construction:4};
const CAR=/trunk|primary|secondary|tertiary|residential|living|unclassified|service|construction/;

/* ───────── 주차장: 102동 북쪽, OSM 471 서비스 도로 서쪽 ─────────
   도로 축 u(북북동), 도로에서 멀어지는 쪽 w(서북서). 지역 좌표 (s: u 방향 0~48m, t: 도로 중심에서 w 방향 m).
   t 3.2~7 도로 쪽 화단 띠(양 끝 6.5m 는 진입로), t 7~23.5 아스팔트: 주차 열 A(5m) 통로(6.5) 열 B(5), 열마다 12면, s 0~6.5, 38.5~45 는 가로 통로 */
const LOT=(()=>{const A=[-107,232],Bp=[-89,195],L=Math.hypot(Bp[0]-A[0],Bp[1]-A[1]);const u=[(Bp[0]-A[0])/L,(Bp[1]-A[1])/L],w=[u[1],-u[0]];// u=(0.44,-0.90) w=(-0.90,-0.44)
  const S0=-2,o=[A[0]+u[0]*S0,A[1]+u[1]*S0];// 102동 북동쪽 모서리(약 z 230) 옆에서 북쪽으로
  const P=(s,t)=>[+(o[0]+u[0]*s+w[0]*t).toFixed(2),+(o[1]+u[1]*s+w[1]*t).toFixed(2)];
  const T0=3.2,T1=7,T2=23.5,SL=45,SA=6.5,NS=12;
  // 아스팔트 외곽(진입로 두 갈래 포함). 변은 10m 미만으로 잘라 roads.js 자동 주차 칸을 끈다
  const corners=[[0,T0],[SA,T0],[SA,T1],[SL-SA,T1],[SL-SA,T0],[SL,T0],[SL,T2],[0,T2]];const poly=[];
  for(let i=0;i<corners.length;i++){const a=corners[i],b=corners[(i+1)%corners.length];const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8));for(let k=0;k<n;k++)poly.push(P(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n));}
  // 주차 칸: [s 시작, t 시작, 깊이 방향(+1 = t 증가 쪽이 안쪽)]
  const rows=[[T1,1],[T1+11.5,-1]].map(([t0,dir])=>({t0,dir}));
  const stalls=[];for(const r of rows)for(let i=0;i<NS;i++){const s=SA+(SL-2*SA-NS*2.5)/2+1.25+i*2.5;stalls.push({s,t:r.dir>0?r.t0+2.5:r.t0+2.5,dir:r.dir,row:r.t0});}
  return {o,u,w,P,poly,rows,stalls,T0,T1,T2,SL,SA,NS,ref:"OSM 471 서비스 도로, 102동, 자연대.행정관입구 정류장"};})();/*i18n-skip*/

/* ───────── 빈터 찾기 + 나무 자리(순수 함수) ─────────
   D: campus.json, o: {hAt(x,z)→세계 높이(BASE 뺀), BASE, dens(x,z)→숲 지붕 밀도 0~1(없으면 해발로), mobile, cell} */
function plan(D,o){o=o||{};const t0=Date.now();const CS=o.cell||2;const ring=D.campus&&D.campus[0];if(!ring)return {trees:[],regions:[],stats:{err:"no campus"}};
  let X0=1e9,Z0=1e9,X1=-1e9,Z1=-1e9;for(const q of ring){X0=Math.min(X0,q[0]);X1=Math.max(X1,q[0]);Z0=Math.min(Z0,q[1]);Z1=Math.max(Z1,q[1]);}
  X0-=4;Z0-=4;const W=Math.ceil((X1-X0)/CS)+2,H=Math.ceil((Z1-Z0)/CS)+2,N=W*H;
  const blk=new Uint8Array(N).fill(1);// 1 = 막힘
  const cx=i=>X0+(i+0.5)*CS,cz=j=>Z0+(j+0.5)*CS;
  // 다각형 채우기(짝홀 주사선). v 값을 칸에 쓴다
  function fillPoly(p,v){let a=1e9,b=-1e9;for(const q of p){a=Math.min(a,q[1]);b=Math.max(b,q[1]);}const j0=Math.max(0,Math.floor((a-Z0)/CS)),j1=Math.min(H-1,Math.ceil((b-Z0)/CS));
    for(let j=j0;j<=j1;j++){const z=cz(j),xs=[];for(let i=0,k=p.length-1;i<p.length;k=i++){const A=p[i],B=p[k];if((A[1]>z)!==(B[1]>z))xs.push(A[0]+(z-A[1])*(B[0]-A[0])/(B[1]-A[1]));}
      xs.sort((m,n)=>m-n);for(let k=0;k+1<xs.length;k+=2){const i0=Math.max(0,Math.ceil((xs[k]-X0)/CS-0.5)),i1=Math.min(W-1,Math.floor((xs[k+1]-X0)/CS-0.5));for(let i=i0;i<=i1;i++)blk[j*W+i]=v;}}}
  // 굵은 선분(반경 r)
  function seg(a,b,r){const x0=Math.min(a[0],b[0])-r,x1=Math.max(a[0],b[0])+r,z0=Math.min(a[1],b[1])-r,z1=Math.max(a[1],b[1])+r;const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1e-9,r2=r*r;
    const i0=Math.max(0,Math.floor((x0-X0)/CS)),i1=Math.min(W-1,Math.floor((x1-X0)/CS)),j0=Math.max(0,Math.floor((z0-Z0)/CS)),j1=Math.min(H-1,Math.floor((z1-Z0)/CS));
    for(let j=j0;j<=j1;j++){const z=cz(j);for(let i=i0;i<=i1;i++){const x=cx(i);let t=((x-a[0])*dx+(z-a[1])*dz)/l2;t=t<0?0:t>1?1:t;const ex=a[0]+dx*t-x,ez=a[1]+dz*t-z;if(ex*ex+ez*ez<=r2)blk[j*W+i]=1;}}}
  const disc=(x,z,r)=>seg([x,z],[x,z],r);
  const polyPad=(p,r)=>{fillPoly(p,1);if(r>0)for(let i=0,k=p.length-1;i<p.length;k=i++)seg(p[k],p[i],r);};
  fillPoly(ring,0);// 캠퍼스 안만 연다
  for(let r=1;r<D.campus.length;r++)fillPoly(D.campus[r],1);
  // 숲 지붕 셰이더 자리(forest.js 마스크: 캠퍼스 안은 작은 숲 조각만). 마스크가 없으면(Node) 아래 OSM 숲 조각으로 대신
  if(o.dens)for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;if(blk[k])continue;if(o.dens(cx(i),cz(j))>=0.3)blk[k]=1;}
  // OSM 면: 큰 숲 면(관악산, 4e5 m² 이상)은 캠퍼스 안에서 숲 지붕을 지우므로(forest.js) 막지 않고, 작은 숲 조각, 잔디, 공원, 운동장 등은 막는다
  const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=(p[j][0]+p[i][0])*(p[j][1]-p[i][1]);return Math.abs(s/2);};
  for(const a of D.a){if(a.t==="university"||!a.p||a.p.length<3)continue;const wd=/^(wood|forest|scrub|shrubbery)$/.test(a.t);if(wd&&area(a.p)>=4e5)continue;polyPad(a.p,wd?1:3);}
  for(const b of D.b)polyPad(b.p,PLAZA_DONG.has(b.d)?18:7);
  for(const r of D.r){if(r.tu)continue;const car=CAR.test(r.t);const rr=(RW[r.t]||3)/2+(car?5:2.5);for(let i=1;i<r.p.length;i++)seg(r.p[i-1],r.p[i],rr);}
  for(const p of D.poi){const c=p.c;if(!c)continue;const r={bus_stop:14,crossing:8,platform:10,shelter:8,parking:16,fountain:10,bench:4,information:4,toilets:6,bicycle_parking:6,bicycle_rental:6}[p.t];if(r)disc(c[0],c[1],r);}
  for(const e of EXCL)disc(e[0],e[1],e[2]);
  // 건물 입구: 건물 외곽 4m 안에서 끝나는 길(보행로, 서비스, 계단)의 끝 10m
  {const near=(x,z,b)=>{if(x<b.bb[0]-4||x>b.bb[2]+4||z<b.bb[1]-4||z>b.bb[3]+4)return false;for(let i=0,k=b.p.length-1;i<b.p.length;k=i++){const A=b.p[k],B=b.p[i],dx=B[0]-A[0],dz=B[1]-A[1],l2=dx*dx+dz*dz||1e-9;let t=((x-A[0])*dx+(z-A[1])*dz)/l2;t=t<0?0:t>1?1:t;if(Math.hypot(A[0]+dx*t-x,A[1]+dz*t-z)<4)return true;}return false;};
    const BB=D.b.map(b=>{let a=1e9,c=1e9,d=-1e9,e=-1e9;for(const q of b.p){a=Math.min(a,q[0]);d=Math.max(d,q[0]);c=Math.min(c,q[1]);e=Math.max(e,q[1]);}return {p:b.p,bb:[a,c,d,e]};});
    for(const r of D.r){if(r.tu)continue;for(const q of [r.p[0],r.p[r.p.length-1]])for(const b of BB)if(near(q[0],q[1],b)){disc(q[0],q[1],10);break;}}}
  // 주차장(아래에서 따로 그림) 둘레 3m
  polyPad(LOT.poly,3);
  if(o.extraBlock)for(const p of o.extraBlock)polyPad(p,2);
  // 막힌 곳까지 거리(m), 두 번 훑는 근사
  function dist(src){const E=new Float32Array(N);for(let k=0;k<N;k++)E[k]=src(k)?0:1e6;const D1=CS,D2=CS*1.4142;
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;let v=E[k];if(!v)continue;if(i>0)v=Math.min(v,E[k-1]+D1);if(j>0){v=Math.min(v,E[k-W]+D1);if(i>0)v=Math.min(v,E[k-W-1]+D2);if(i<W-1)v=Math.min(v,E[k-W+1]+D2);}E[k]=v;}
    for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){const k=j*W+i;let v=E[k];if(!v)continue;if(i<W-1)v=Math.min(v,E[k+1]+D1);if(j<H-1){v=Math.min(v,E[k+W]+D1);if(i<W-1)v=Math.min(v,E[k+W+1]+D2);if(i>0)v=Math.min(v,E[k+W-1]+D2);}E[k]=v;}return E;}
  const DB=dist(k=>blk[k]===1);const R0=o.minSide?o.minSide/2:12.5;
  const DC=dist(k=>DB[k]>=R0);// 지름 25m 원 중심 칸까지 거리
  // 집중 구역(FOCUS): 사용자가 짚은 102동 둘레 공터는 25m 기준 없이 빈 칸을 모두 채운다
  const foc=new Uint8Array(N);{const save=blk.slice();blk.fill(0);for(const f of FOCUS)fillPoly(f,2);for(let k=0;k<N;k++){foc[k]=blk[k]===2?1:0;blk[k]=save[k];}}
  const fil=new Uint8Array(N);let nf=0;for(let k=0;k<N;k++)if(!blk[k]&&(DC[k]<=R0||(foc[k]&&DB[k]>=2.5))){fil[k]=1;nf++;}
  // 구역 묶기
  const lab=new Int32Array(N).fill(-1),regions=[];const st=[];
  for(let k0=0;k0<N;k0++){if(!fil[k0]||lab[k0]>=0)continue;const id=regions.length;let n=0,sx=0,sz=0,x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;st.push(k0);lab[k0]=id;
    while(st.length){const k=st.pop();const i=k%W,j=(k-i)/W,x=cx(i),z=cz(j);n++;sx+=x;sz+=z;x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
      for(const q of [k-1,k+1,k-W,k+W]){if(q<0||q>=N||!fil[q]||lab[q]>=0)continue;if((q===k-1&&i===0)||(q===k+1&&i===W-1))continue;lab[q]=id;st.push(q);}}
    regions.push({id,area:n*CS*CS,c:[+(sx/n).toFixed(1),+(sz/n).toFixed(1)],bb:[x0,z0,x1,z1].map(v=>Math.round(v)),trees:0});}
  // 나무: 4.6m 격자 + 흔들림, 거리로 밀도, 잡음 통로
  const h32=(a,b,c)=>{let h=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791))>>>0;h=Math.imul(h^(h>>>15),2246822507)>>>0;h=Math.imul(h^(h>>>13),3266489909)>>>0;return ((h^(h>>>16))>>>0)/4294967296;};
  const vn=(x,z,s)=>{const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,ux=fx*fx*(3-2*fx),uz=fz*fz*(3-2*fz);const a=h32(i,j,s),b=h32(i+1,j,s),c=h32(i,j+1,s),d=h32(i+1,j+1,s);return a+(b-a)*ux+(c-a)*uz+(a-b-c+d)*ux*uz;};
  const G=o.grid||4.6,trees=[];let trail=0,clear=0;
  const gi0=Math.floor(X0/G),gi1=Math.ceil((X0+W*CS)/G),gj0=Math.floor(Z0/G),gj1=Math.ceil((Z0+H*CS)/G);
  for(let gj=gj0;gj<=gj1;gj++)for(let gi=gi0;gi<=gi1;gi++){const x=(gi+0.15+h32(gi,gj,1)*0.7)*G,z=(gj+0.15+h32(gi,gj,2)*0.7)*G;
    const i=Math.floor((x-X0)/CS),j=Math.floor((z-Z0)/CS);if(i<0||j<0||i>=W||j>=H)continue;const k=j*W+i;if(!fil[k])continue;const d=DB[k];
    let p=d<3?0:d<5?0.3:d<8?0.55:d<11?0.75:0.93;if(foc[k])p=d<2.5?0:d<4?0.55:0.95;if(!p)continue;
    const n=vn(x/34,z/34,5);if(Math.abs(n-0.5)<0.045&&d>5){trail++;continue;}// 구불구불한 빈 통로(산책로)
    if(vn(x/26+3.1,z/26,9)>0.83){p*=0.15;clear++;}// 작은 빈터
    if(h32(gi,gj,3)>p)continue;if(o.mobile&&h32(gi,gj,4)<0.5)continue;
    trees.push([+x.toFixed(2),+z.toFixed(2),h32(gi,gj,6)<0.25?1:0]);regions[lab[k]].trees++;}
  regions.sort((a,b)=>b.area-a.area);
  return {trees,regions,stats:{cells:W+"x"+H,fillHa:+(nf*CS*CS/1e4).toFixed(2),regions:regions.length,trees:trees.length,pine:trees.filter(t=>t[2]).length,trail,clear,ms:Date.now()-t0}};}

const API={off:false,plan,lot:LOT,EXCL,stats:{}};
if(NODE){module.exports=API;return;}
const QS=new URLSearchParams(location.search);API.off=QS.get("fill")==="0";window.CampusFill=API;if(API.off)return;
const T=window.THREE;const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const ST=API.stats;const SENT=-1e4;// 지도 밖 표시 좌표(침엽 쪽 남는 칸)
/* ───────── 1) Forest.thin 고리: 원래 솎기 뒤 채우기 나무를 덧붙인다(앞 절반 침엽, 뒤 절반 활엽 순서 유지) ───────── */
const F=window.Forest||(window.Forest={off:true});const orig=F.thin||(p=>p);
F.thin=function(pts,o){let out=orig.call(F,pts,o);try{const t0=performance.now();const D=o.D;
    // 주차장 바닥: roads.js 가 OSM 주차장처럼 그리게 면 목록에 넣는다
    if(!D.a.some(a=>a._fill))D.a.push({t:"parking",n:"정보화본부 주차장",p:LOT.poly.map(q=>q.slice()),_fill:1});
    const dens=F.densAt&&F.masks&&F.masks.ok?F.densAt:null;
    const P=plan(D,{hAt:o.hAt,BASE:o.BASE,dens,mobile:MOBILE});API.regions=P.regions;Object.assign(ST,P.stats);
    const pine=P.trees.filter(t=>t[2]),broad=P.trees.filter(t=>!t[2]);
    const L=out.length,h=Math.ceil(L/2);const A=out.slice(0,h),B=out.slice(h);
    // 최종 길이 L+F 의 앞 절반 = A + 침엽 + 표시 칸. 표시 칸 수 s: h+np+s = ceil((L+np+nb+s)/2)
    let s=Math.max(0,broad.length-pine.length+(L-2*h));while(h+pine.length+s<Math.ceil((L+pine.length+broad.length+s)/2))s++;
    const mk=t=>[t[0],t[1]];const sent=[];for(let i=0;i<s;i++)sent.push([SENT-i*0.5,SENT]);
    out=A.concat(pine.map(mk),sent,B,broad.map(mk));
    ST.sentinel=s;ST.before=L;ST.after=out.length;ST.thinMs=Math.round(performance.now()-t0);API.trees=P.trees;
    console.log("[FILL]",JSON.stringify(ST));}catch(e){console.warn("[FILL] plan",e);ST.err=String(e);}
  return out;};

/* ───────── 2) 표시 칸 숨기기, 늦게 생긴 것(인도, 주차장, 건물)과 겹친 채우기 나무 숨기기 ───────── */
function treeMeshes(G){return G.campusTrees?[G.campusTrees.pine,G.campusTrees.broad]:[];}
function hideSentinels(G){const Z=new T.Matrix4().makeScale(0,0,0),m4=new T.Matrix4();let n=0;
  for(const m of treeMeshes(G)){let ch=false;for(let i=0;i<m.count;i++){m.getMatrixAt(i,m4);const e=m4.elements;if(e[12]<SENT+1e3&&e[14]<SENT+1e3&&(e[0]||e[5])){m.setMatrixAt(i,Z);ch=true;n++;}}if(ch)m.instanceMatrix.needsUpdate=true;}ST.hiddenSent=(ST.hiddenSent||0)+n;}
function sweep(G){if(!API.trees)return;const R=window.Roads,keys=new Set(API.trees.map(t=>Math.round(t[0]*4)+","+Math.round(t[1]*4)));const Z=new T.Matrix4().makeScale(0,0,0),m4=new T.Matrix4();let n=0;
  for(const m of treeMeshes(G)){let ch=false;for(let i=0;i<m.count;i++){m.getMatrixAt(i,m4);const e=m4.elements;if(!e[0]&&!e[5])continue;if(!keys.has(Math.round(e[12]*4)+","+Math.round(e[14]*4)))continue;
      if((R&&R.ready&&!R.error&&R.blocked(e[12],e[14],2.5))||(G.buildingAt&&G.buildingAt(e[12],e[14],3))){m.setMatrixAt(i,Z);ch=true;n++;}}if(ch)m.instanceMatrix.needsUpdate=true;}ST.swept=(ST.swept||0)+n;}
(function wait(k){const G=window.__g;if(G&&G.scene){try{hideSentinels(G);}catch(e){console.warn("[FILL] sent",e);}setTimeout(()=>{try{hideSentinels(G);}catch(e){}},3000);
    const later=()=>{const R=window.Roads;if(R&&!R.ready&&!R.off)return setTimeout(later,1000);try{sweep(G);lot(G);}catch(e){console.warn("[FILL] lot",e);ST.lotErr=String(e);}setTimeout(()=>{try{sweep(G);}catch(e){}},20000);};later();return;}
  if(k<3000)setTimeout(()=>wait(k+1),30);})(0);

/* ───────── 3) 주차장: 주차선, 멈춤턱, 차(메시 하나), 화단 관목(AssetLib bush) ───────── */
function lot(G){if(API.lotDone)return;API.lotDone=true;const R=window.Roads;
  const surf=(x,z)=>R&&R.surfaceH&&!R.off?R.surfaceH(x,z):G.hAt(x,z);const {P,u,w}=LOT;
  // 정점색 사각형 모으기
  const pos=[],col=[];const quad=(a,b,c,d,y,cl)=>{for(const q of [a,b,c,a,c,d]){pos.push(q[0],surf(q[0],q[1])+y,q[1]);col.push(cl[0],cl[1],cl[2]);}};
  const box=(s,t,ls,lt,hy,y0,cl)=>{// 지역 좌표 상자(윗면 + 옆 네 면)
    const c=[P(s-ls/2,t-lt/2),P(s+ls/2,t-lt/2),P(s+ls/2,t+lt/2),P(s-ls/2,t+lt/2)],g=surf(...P(s,t));
    const v=(q,y)=>[q[0],g+y,q[1]];const top=c.map(q=>v(q,y0+hy)),bot=c.map(q=>v(q,y0));
    const f=(a,b,cc,d)=>{for(const q of [a,b,cc,a,cc,d]){pos.push(q[0],q[1],q[2]);col.push(cl[0],cl[1],cl[2]);}};
    f(top[0],top[1],top[2],top[3]);for(let i=0;i<4;i++){const j=(i+1)%4;f(bot[i],bot[j],top[j],top[i]);}};
  const WH=[0.92,0.92,0.88],YE=[0.85,0.7,0.2],CU=[0.62,0.6,0.56];const LW=0.12;
  const line=(s0,t0,s1,t1,cl)=>{const ds=s1-s0,dt=t1-t0,l=Math.hypot(ds,dt)||1,ns=-dt/l*LW/2,nt=ds/l*LW/2;quad(P(s0+ns,t0+nt),P(s1+ns,t1+nt),P(s1-ns,t1-nt),P(s0-ns,t0-nt),0.035,cl);};
  const {SA,SL,T1,T2,NS}=LOT;const s0=SA+(SL-2*SA-NS*2.5)/2;
  for(const r of LOT.rows){const t0=r.t0,t1=r.t0+5;for(let i=0;i<=NS;i++){const s=s0+i*2.5;line(s,t0,s,t1,WH);}}
  // 가운데 통로 노란 점선, 진입로 정지선
  for(let s=SA+1;s<SL-SA-1;s+=3)line(s,T1+8.25,s+1.5,T1+8.25,YE);line(0.4,LOT.T0+0.6,SA-0.4,LOT.T0+0.6,WH);line(SL-SA+0.4,LOT.T0+0.6,SL-0.4,LOT.T0+0.6,WH);
  // 멈춤턱(칸마다 안쪽 끝)
  for(const st of LOT.stalls){const r=LOT.rows.find(q=>q.t0===st.row);const tb=r.dir>0?r.t0+0.6:r.t0+4.4;box(st.s,tb,1.6,0.18,0.12,0.03,CU);}
  // 아스팔트 가장자리 연석(도로 쪽 화단 띠와 바깥 둘레)
  box(SL/2,T1-0.1,SL-2*SA,0.2,0.15,0.0,CU);box(SL/2,T2-0.1,SL,0.2,0.15,0.0,CU);box(0.1,(T1+T2)/2,0.2,T2-T1,0.15,0.0,CU);box(SL-0.1,(T1+T2)/2,0.2,T2-T1,0.15,0.0,CU);
  ST.lot={stalls:LOT.stalls.length,corner:[LOT.poly[0],P(SL,T2)]};
  const mat=()=>{const A=window.ASSETS;return (A&&A._lib&&A._lib.MAT)||new T.MeshLambertMaterial({vertexColors:true});};
  const geoOf=(p,c)=>{const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("color",new T.Float32BufferAttribute(c,3));g.computeVertexNormals();g.computeBoundingSphere();return g;};
  const mesh=new T.Mesh(geoOf(pos,col),mat());mesh.name="fill-lot";mesh.receiveShadow=true;mesh.userData.__pfDone=1;G.scene.add(mesh);API.lotMesh=mesh;
  const C0=P(SL/2,(LOT.T0+T2)/2),FAR=MOBILE?450:700;setInterval(()=>{const c=G.camera&&G.camera.position;if(c)mesh.visible=Math.hypot(c.x-C0[0],c.z-C0[1])<FAR;},700);
  // 차: 칸의 약 65%(휴대폰 45%), AssetLib car_* 합쳐서 같은 메시에 덧붙인다
  let sd=4242;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  const COLS=["#f4f4f2","#1d1f22","#9aa0a6","#c9ccd0","#2b3a55","#7a1f24","#e8e6df","#3c4a3e","#f4f4f2","#1d1f22"];
  const picks=LOT.stalls.filter(()=>rnd()<(MOBILE?0.45:0.66)).map(st=>{const r=LOT.rows.find(q=>q.t0===st.row);const t=r.t0+2.5,[x,z]=P(st.s+(rnd()-0.5)*0.2,t);
    // 차 앞(+Z)이 칸 안쪽 끝(멈춤턱)을 보게: 안쪽 방향 = w*dir 의 반대(멈춤턱 쪽)
    const ins=r.dir>0?-1:1;const fx=w[0]*ins,fz=w[1]*ins;return {x,z,ry:Math.atan2(fx,fz)+(rnd()-0.5)*0.06,c:new T.Color(COLS[Math.floor(rnd()*COLS.length)]),k:Math.floor(rnd()*3)};});
  ST.cars=picks.length;
  const addCars=parts=>{const M=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),S=new T.Vector3(1,1,1),E=new T.Euler();const p2=pos.slice(),c2=col.slice();
    for(const p of picks){const g=parts[p.k];const Pa=g.getAttribute("position"),Ca=g.getAttribute("color"),idx=g.index?g.index.array:null;E.set(0,p.ry,0);Q.setFromEuler(E);M.compose(V.set(p.x,surf(p.x,p.z)-0.04,p.z),Q,S);
      const n=idx?idx.length:Pa.count;p.first=p2.length/3;p.count=n;p.y=V.y;p.model=["car_sedan","car_hatchback","car_wagon"][p.k];for(let i=0;i<n;i++){const j=idx?idx[i]:i;V.fromBufferAttribute(Pa,j).applyMatrix4(M);p2.push(V.x,V.y,V.z);
        let r=1,gg=1,b=1;if(Ca){r=Ca.getX(j);gg=Ca.getY(j);b=Ca.getZ(j);}const lum=(r+gg+b)/3;const body=lum>0.35&&Math.abs(r-gg)<0.12&&Math.abs(gg-b)<0.12||r>0.45&&gg<0.35;
        if(body){const k=Math.min(1,lum*1.4);c2.push(p.c.r*k,p.c.g*k,p.c.b*k);}else c2.push(r,gg,b);}}
    const old=mesh.geometry;mesh.geometry=geoOf(p2,c2);old.dispose();mesh.castShadow=!MOBILE;window.CampusCars?.fromMerged(mesh,picks);};
  const AL=window.AssetLib;if(AL&&AL.near&&AL.get)AL.near(C0[0],C0[1],320,()=>{Promise.all(["car_sedan","car_hatchback","car_wagon"].map(id=>AL.get(id))).then(a=>{try{addCars(a.map(x=>x.geometry));}catch(e){console.warn("[FILL] cars",e);}}).catch(e=>console.warn("[FILL] cars",e));
    // 관목: 도로 쪽 화단 띠, 주차장 바깥 둘레
    const bl=[];for(let s=SA+1;s<=SL-SA-1;s+=1.7)bl.push(P(s,LOT.T0+(T1-LOT.T0)/2+(rnd()-0.5)*0.4));
    for(let s=1;s<=SL-1;s+=2.2)bl.push(P(s,T2+1.6+(rnd()-0.5)*0.5));for(let t=T1+1;t<=T2;t+=2.2){bl.push(P(-1.6,t));bl.push(P(SL+1.6,t));}
    const ok=window.PlacementFix&&PlacementFix.okAt;const list=bl.filter(q=>!ok||ok(q[0],q[1],0.6,0.5)).map(q=>({x:q[0],z:q[1],y:surf(q[0],q[1])-0.05,ry:rnd()*6.28,s:0.8+rnd()*0.45,color:new T.Color().setHSL(0.27+rnd()*0.05,0.3,0.78+rnd()*0.12)}));
    if(AL.instance)AL.instance("bush",list,{far:FAR,shadow:false}).then(im=>{im.name="fill-shrubs";ST.shrubs=list.length;}).catch(e=>console.warn("[FILL] bush",e));});}
})();
