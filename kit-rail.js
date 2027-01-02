/* 줄지어 이어지는 것 놓기 (kit-rail.js) window.KitRail
   난간, 울타리, 가드레일, 옹벽 겉판과 두겁, 계단판과 손잡이, 경계석, 측구를 블렌더 부품(kit/rail.kit.gz, 만드는 곳 tools/blender/kit/rail.py)으로 놓는다.
   1) 이미 있던 것 바꿔 끼우기. 자리 규칙과 충돌은 원래 모듈에 그대로 두고 그리는 것만 바꾼다. 부품을 못 받으면(옛 기기, ?kit=0, ?rail=0) 옛 모양이 그대로 남는다
      streetscape.js 의 rail 층(가드레일), retaining-walls-build.js(142동 옹벽), gate-fence.js(정문 옆 울타리), real-details.js(계단 손잡이, OSM 담과 울타리, 버들골 말뚝),
      campus-footbridges.js(보행교 난간), campus-dressing.js(구역 자료의 옹벽과 울타리), lib-stairs.js(중도 계단 옆벽 두겁)
   2) 실제로 있어야 하는데 없던 것을 규칙으로 채우기: 낭떠러지 옆 난간, 긴 계단 양쪽 손잡이와 돌 옆벽, 비탈 아래 측구와 격자 덮개, 옹벽 두겁과 배수공, 자연석 쌓기
      2026-08 로드뷰에서 눈으로 확인한 자리는 SPOT 에 적은 모양이 먼저다(29동, 142동, 69동, 75동, 300동, 312동, 18동, 9동과 12동 사이)
   3) 가까이에서만 보이는 것(경계석 줄눈과 이 빠진 돌, 디딤판, 보도 바깥 경계블록)은 32m 칸으로 나눠 카메라 둘레 것만 놓고 멀어지면 거둔다
   모두 묶음 하나(그리기 호출 하나, 그림자 하나, 유리 하나)로 그려진다. 자리 정하기는 BuildQueue 조각으로 나눠 한다.
   API: ready, stats, guard(모양,점들,옵션), wall(...), fence(...). 끄기 ?rail=0. 점검 tests/kit-railtest.js */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search);
const API=window.KitRail={off:!T||!!window.__bare||!window.Kit||Kit.off||QS.get("rail")==="0",ready:false,failed:false,stats:{},SPOT:[],fills:[]};// fills: 규칙으로 새로 세운 난간 [모양, 기둥 자리들]
if(API.off)return;
const ST=API.stats,cnt=(k,n=1)=>{ST[k]=(ST[k]||0)+n;};
const LOW=()=>!!Kit.families.rail?.low;
let G,R,B=null,F=null;const waiting=[];
const gy=(x,z)=>R.groundHeight(x,z),sy=(x,z)=>R.surfaceH(x,z),ry=(x,z)=>(R.vehH||R.surfaceH)(x,z);
const hash=(x,z)=>{let h=Math.imul(Math.round(x*8),73856093)^Math.imul(Math.round(z*8),19349663);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[b.length-1]-a[a.length-1]);// [x,z] 나 [x,y,z]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

/* ───────── 1) 놓는 법 셋: 세우기, 눕히기, 비탈을 따라 밀기 ───────── */
// 세우기: 기둥. h 는 부품마다 정한 높이
function post(id,p,h,yaw,o={}){const k=hash(p[0],p[2]);B.put(id,p[0],p[1],p[2],{yaw,size:[0,h,1],tilt:[(k-.5)*.010,((k*97)%1-.5)*.010],...o});}
// 눕히기: 두 점 사이 거리만큼 늘여 그 방향으로 기울인다. 부품 앞은 가는 방향의 (-dz, dx) 쪽
function lay(id,a,b,o={},dest=B){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=Math.hypot(dx,dz),L=Math.hypot(h,dy);if(L<.03)return;
  const t=Math.atan2(-dz,dx)/2,f=Math.atan2(dy,h)/2,s=Math.sin(t),c=Math.cos(t),p=Math.sin(f),q=Math.cos(f),{h:sh=1,w:sw=1,...r}=o;
  dest.put(id,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,{q:[s*p,s*q,c*p,c*q],size:[L,sh,sw],wall:true,...r});}
// 밀기: 세로 부재는 곧게 선 채 가로대만 a 에서 b 로 오른다. up 은 부품 밑이 바닥에서 떠 있는 높이
function panel(id,a,b,up=0,o={}){const dx=b[0]-a[0],dz=b[2]-a[2],h=Math.hypot(dx,dz);if(h<.05)return;B.put(id,(a[0]+b[0])/2,a[1]+up,(a[2]+b[2])/2,{yaw:Math.atan2(-dz,dx),size:[h,b[1]-a[1],o.v?-o.v:1],wall:true,...o});}
// 여러 기둥을 지나는 긴 관: 한 줄로 곧은 마디는 하나로 이어 6m 까지 늘인다(이음은 드물고 자리 수도 준다)
function pipe(id,P,h,o){let i=0;while(i<P.length-1){let j=i+1;for(let k=j+1;k<P.length&&dist(P[i],P[k])<6.2;k++){const a=P[i],b=P[k],L=dist(a,b)||1;let fit=true;for(let m=i+1;m<k&&fit;m++){const t=dist(a,P[m])/L,q=mix(a,b,t);fit=Math.hypot(q[0]-P[m][0],q[1]-P[m][1],q[2]-P[m][2])<.012;}if(!fit)break;j=k;}lay(id,lift(P[i],h),lift(P[j],h),o);i=j;}}
const lift=(p,h)=>[p[0],p[1]+h,p[2]],yawTo=(a,b)=>Math.atan2(-(b[2]-a[2]),b[0]-a[0]);
const side=(a,b,d)=>{const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;return [-dz/l*d,dx/l*d];};// 앞쪽(-dz,dx)으로 d 만큼
const shift=(p,q)=>[p[0]+q[0],p[1],p[2]+q[1]];
// 꺾은선을 step 안팎으로 나눈다. 꺾이는 점은 지킨다. y(x,z) 로 높이를 잰다
function stakes(P,step,y){const o=[];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],L=dist(a,b);if(L<.2)continue;const n=Math.max(1,Math.round(L/step));for(let k=o.length?1:0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[a.length-1]+(b[b.length-1]-a[a.length-1])*k/n;o.push([x,y?y(x,z):a[1]+(b[1]-a[1])*k/n,z]);}}return o;}

/* ───────── 2) 난간과 울타리 모양 ───────── */
const DARK=0x34393c,IRON=0x202326,UMBER=0x40352c,NAVY=0x2e4a94,GREEN=0x3f7257,TIMBER=0x7c4e39,FENCEG=0x4d6a5c,WHITE=0xf1f1ec,GALV=0x9ea6a9;
const SPAN={ssbar:1.6,ssbal:2,bal:1.6,iron:2,flat:1.5,glass:1.5,timber:1.8,rope:2.2,mesh:2,link:2.4,panel:2,design:2,open:2,cable:2.4,wbeam:2,hand:1.45,slat:2,ring:2,twobar:2,balr:1.9,hoop:2,loop:1.8};
/* 줄 하나를 세운다. P: 바닥 점 [x,y,z] 들(기둥 자리), o.c 색, o.h 높이, o.face 앞이 볼 쪽 [x,z] */
/* 부품에 정해진 높이(m). 자료가 다른 높이를 주면 k 배로 세운다 */
const TALL={ssbar:1.02,ssbal:1.10,bal:1.16,iron:1.15,glass:1.06,timber:1.12,rope:.72,design:1.24,open:1,cable:.95,slat:1,ring:.98,twobar:.93,balr:1.04,hoop:1.06,loop:.72};
const STYLE={
  ssbar(P,o){const {k,v}=tall("ssbar",o);each(P,(p,yaw)=>post("post-ss",p,1.02*k,yaw,o.p),(a,b)=>panel("panel-ssbar",a,b,0,{v,...o.p}));},// 900동, 12동: 가로 다섯 줄
  ssbal(P,o){const {k,v}=tall("ssbal",o);each(P,(p,yaw)=>post("post-sleeve",p,1.10*k,yaw,o.p),(a,b)=>panel("panel-ssbal",a,b,0,{v,...o.p}));},// 29동: 두 줄 손잡이와 세로살
  bal(P,o){const c=o.c??DARK,{k,v}=tall("bal",o);each(P,(p,yaw)=>post("post-sq",p,1.16*k,yaw,{c,...o.p}),(a,b)=>panel("panel-bal",a,b,0,{c,v,...o.p}));},// 총장잔디 가장자리
  iron(P,o){const c=o.c??IRON,{k,v}=tall("iron",o);each(P,(p,yaw)=>post("post-sq",p,1.15*k,yaw,{c,...o.p}),(a,b)=>panel("panel-iron",a,b,0,{c,v,...o.p}));},// 75동 앞
  flat(P,o){const c=o.c??DARK,h=o.h||1.0;each(P,(p,yaw)=>post("post-flat",p,h,yaw,{c,...o.p}),(a,b)=>{lay("bar-flat",lift(a,h),lift(b,h),{c,...o.p});for(const k of h>1.25?[.76,.52,.28]:[.68,.36])lay("bar-flat",lift(a,h*k),lift(b,h*k),{c,w:.62,h:.8,...o.p});});},
  glass(P,o){const {k,v}=tall("glass",o);each(P,(p,yaw)=>post("post-ss",p,1.06*k,yaw,o.p),(a,b)=>{panel("pane-glass",a,b,0,{v,...o.p});lay("pipe-ss",lift(a,1.06*k),lift(b,1.06*k),o.p);});},
  timber(P,o){const c=o.c??TIMBER,{k}=tall("timber",o),R=k>1.4?[.95,.72,.49,.26]:[.95,.62,.29];each(P,(p,yaw)=>post("post-timber",p,1.12*k,yaw,{c,...o.p}),(a,b)=>{const L=dist(a,b),u=.05/L;for(const h of R)lay("rail-board",lift(mix(a,b,u),h*k),lift(mix(a,b,1-u),h*k),{c,...o.p});});},// 9동과 12동 사이
  rope(P,o){const {k}=tall("rope",o);each(P,(p,yaw)=>post("post-log",p,.72*k,yaw,o.p),(a,b)=>panel("rope",a,b,.60*k,o.p));},
  mesh(P,o){const c=o.c??GREEN,n=Math.max(1,Math.round((o.h||1.8)/.6)),k=(o.h||1.8)/(n*.6),v=Math.abs(k-1)>.04?k:0,s=.6*(v||1);each(P,(p,yaw)=>post("post-sq",p,n*s+.12,yaw,{c,...o.p}),(a,b)=>{if(o.gate&&a===P[o.gate])return gate(a,b);for(let j=0;j<n;j++)panel("strip-mesh",a,b,.05+j*s,{c,v,...o.p});lay("bar-flat",lift(a,.052+n*s),lift(b,.052+n*s),{c,h:.42,w:.09,...o.p});});},
  link(P,o){const c=o.c??FENCEG,H=o.h||2,n=Math.max(1,Math.round(H)),k=H/n,v=Math.abs(k-1)>.04?k:0;each(P,(p,yaw)=>post("post-round",p,H+.06,yaw,{c,...o.p}),(a,b)=>{for(let j=0;j<n;j++)panel("net-link",a,b,.03+j*k,{c,v,...o.p});for(const h of n>2?[H+.02,(n>>1)*k+.03,.05]:[H+.02,.05])lay("pipe-paint",lift(a,h),lift(b,h),{c,h:.84,w:.84,...o.p});});},
  design(P,o){const c=o.c??0x8a6f55,{k,v}=tall("design",o);each(P,(p,yaw)=>post("post-sq",p,1.24*k,yaw,{c:0x3b4043,...o.p}),(a,b)=>panel("panel-design",a,b,0,{c,v,...o.p}));},
  open(P,o){const c=o.c??0x9aa2a6,f=o.flip?-1:1,{k}=tall("open",o);each(P,(p,yaw)=>post("post-open",p,k,yaw+(f<0?Math.PI:0),{c,...o.p}),(a,b)=>{const s=side(a,b,.10*f);for(const h of [.38,.63,.88])lay("pipe-paint",shift(lift(a,h*k),s),shift(lift(b,h*k),s),{c,h:1.52,w:1.52,...o.p});});},
  cable(P,o){const f=o.flip?-1:1;each(P,(p,yaw)=>post("post-cable",p,.95,yaw+(f<0?Math.PI:0),o.p),(a,b)=>{const s=side(a,b,.078*f);for(let k=0;k<5;k++)lay("pipe-paint",shift(lift(a,.34+.13*k),s),shift(lift(b,.34+.13*k),s),{c:o.c??GALV,h:.36,w:.36,...o.p});});},
  // 2026-08 로드뷰에서 눈으로 확인한 것들. 순환도로 390 서쪽 개울 난간: 밤색 가는 가로대 여덟 줄
  slat(P,o){const c=o.c??UMBER,{k,v}=tall("slat",o);each(P,(p,yaw)=>post("post-slat",p,k,yaw,{c,...o.p}),(a,b)=>panel("panel-slat",a,b,0,{c,v,...o.p}));},
  // 12동 앞: 고리가 한 칸은 오르고 다음 칸은 내려 물결이 된다
  ring(P,o){const {k,v}=tall("ring",o);let n=0;each(P,(p,yaw)=>post("post-cap",p,.98*k,yaw,o.p),(a,b)=>{const up=n++%2===0;panel("panel-ring",up?a:b,up?b:a,0,{v,...o.p});});},
  hoop(P,o){const {k,v}=tall("hoop",o);each(P,(p,yaw)=>post("post-cap",p,1.06*k,yaw,o.p),(a,b)=>panel("panel-hoop",a,b,0,{v,...o.p}));},// 220동 앞: 위를 둥글게 이은 살
  // 200동 뒤 개울가: 굵은 둥근 기둥에 관 두 줄
  twobar(P,o){const c=o.c??0x4b403a,{k}=tall("twobar",o);each(P,(p,yaw)=>post("post-twobar",p,.93*k,yaw,{c,...o.p}),(a,b)=>{for(const h of [.80,.45])lay("pipe-paint",lift(a,h*k),lift(b,h*k),{c,h:1.2,w:1.2,...o.p});});},
  balr(P,o){const c=o.c??0x3a3a38,{k,v}=tall("balr",o);each(P,(p,yaw)=>post("post-balr",p,.994*k,yaw,{c,...o.p}),(a,b)=>panel("panel-balr",a,b,0,{c,v,...o.p}));},// 18동 서쪽, 35동 뒤 보행로: 짙은 살에 붉은 갈색 손잡이
  loop(P,o){const c=o.c??NAVY,{k,v}=tall("loop",o);each(P,(p,yaw)=>post("post-ped",p,.72*k,yaw,{c,...o.p}),(a,b)=>panel("panel-ped",a,b,0,{c,v,...o.p}));},// 낙성대로: 파란 보행자 방호울타리
  // 공사 가림막: 골이 진 강판을 땅에서 5cm 띄워 세우고 뒤에 관 기둥
  panel(P,o){const c=o.c??0xe9ecec,k=(o.h||2.4)/2.4,v=Math.abs(k-1)>.04?k:0;each(P,(p,yaw)=>post("post-round",p,2.36*k,yaw,{c:0x8f979b,...o.p}),(a,b)=>panel("panel-hoard",a,b,.03,{c,v,...o.p}));},
};
const tall=(n,o)=>{const k=o.h?o.h/TALL[n]:1;return Math.abs(k-1)<.04?{k:1,v:0}:{k,v:k};};
function each(P,at,span){for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];at(P[i],yawTo(a,b));if(i)span(P[i-1],P[i]);}}
const FAR={far:300};
const gone=(x,z,b)=>!!window.Survey?.mask&&Survey.cut(b,x,z);
// 줄에서 빼야 할 자리를 들어내고 남은 토막들. 6할이 안 되게 짧은 토막(1.2m)은 버린다
function spare(P,b,f){if(!window.Survey?.mask)return f(P);let r=[];const end=()=>{if(r.length>1&&dist(r[0],r[r.length-1])>1.2)f(r);r=[];};for(const p of P)gone(p[0],p[2],b)?end():r.push(p);end();}
API.guard=(kind,P,o={})=>o.p?.keep?guard(kind,P,o):spare(P,3,Q=>guard(kind,Q,o));
const guard=(kind,P,o={})=>{if(P.length<2)return;const age=.18+hash(P[0][0],P[0][2])*.45;STYLE[kind](P,{...o,p:{age,...FAR,...(o.p||{})}});claim(P);cnt(kind,Math.round(P.reduce((s,p,i)=>s+(i?dist(P[i-1],p):0),0)));};
/* 이미 난간이 선 자리: 같은 자리에 두 번 세우지 않게 1.5m 칸에 적는다 */
const taken=new Set(),tk=(x,z)=>Math.floor(x/1.5)*20011+Math.floor(z/1.5);
function claim(P){for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],n=Math.ceil(dist(a,b)/.7)||1;for(let k=0;k<=n;k++)taken.add(tk(a[0]+(b[0]-a[0])*k/n,a[2]+(b[2]-a[2])*k/n));}}
const free=(x,z)=>{for(const [i,j] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])if(taken.has(tk(x+i*.9,z+j*.9)))return false;return true;};

/* 가드레일. P: 빔 뒷골이 지나는 점 [x,찻길 높이,z], road: 찻길 쪽 [x,z] 단위 벡터를 주는 함수나 벡터 */
function wbeam(P,road,o={}){if(!o.keep&&window.Survey?.mask&&P.some(p=>gone(p[0],p[2],3))){spare(P,3,Q=>wbeam(Q,road,{...o,keep:1}));return;}
  if(P.length<2)return;const a0=P[0],b0=P[P.length-1],m=P[P.length>>1],r=typeof road==="function"?road(m):road,s=side(P[Math.max(0,(P.length>>1)-1)],P[Math.min(P.length-1,(P.length>>1)+1)],1);
  if(s[0]*r[0]+s[1]*r[1]<0)P=P.slice().reverse();// 부품 앞이 찻길을 보게
  const H=.60,p={age:.25+hash(a0[0],a0[2])*.4,keep:1,...FAR},n=P.length,beam=P.map(q=>lift(q,H));
  each(P,(q,yaw)=>{const i=P.indexOf(q),d=side(P[Math.max(0,i-1)],P[Math.min(n-1,i+1)],-.115),x=q[0]+d[0],z=q[2]+d[1],y=o.base?o.base(x,z,q[1]):Math.min(gy(x,z),q[1])-.12;post("post-wbeam",[x,y,z],q[1]+H-y,yaw,{...p,tilt:null});},()=>{});
  for(let i=1;i<n;i+=2){const a=beam[i-1],b=beam[Math.min(n-1,i+1)],mid=beam[i];// 빔 한 장은 기둥 두 칸(4m). 꺾임이 크면 칸마다 나눈다
    if(i+1<n&&Math.hypot((a[0]+b[0])/2-mid[0],(a[2]+b[2])/2-mid[2])<.05&&Math.abs((a[1]+b[1])/2-mid[1])<.04)lay("wbeam",a,b,p);else{lay("wbeam",a,mid,p);if(i+1<n)lay("wbeam",mid,b,p);}}
  const end=(q,to,flip)=>{const yaw=yawTo(q,to)+(flip?Math.PI:0),d=flip?side(to,q,.23):[0,0];B.put("end-wbeam",q[0]+d[0],q[1],q[2]+d[1],{yaw,wall:true,...p});};
  if(!o.noEnd){const l=beam[n-1],k=beam[n-2];end(l,[2*l[0]-k[0],0,2*l[2]-k[2]],false);const f=beam[0],g=beam[1];end(f,g,true);}
  for(let i=2;i<n;i+=4)B.put("refl",beam[i][0],beam[i][1],beam[i][2],{yaw:yawTo(beam[i-1],beam[i]),c:WHITE,wall:true,far:120});
  claim(P);cnt("wbeam",Math.round(P.reduce((s,q,i)=>s+(i?dist(P[i-1],q):0),0)));}

/* ───────── 3) 옹벽 겉면 ─────────
   L: [x,윗선 높이,z] 들(벽 바깥 면), out: 바깥 쪽 단위 벡터 [x,z] 를 주는 함수(i), foot(x,z): 바깥 땅 높이 */
const SKIN={liner:[["skin-liner"],2,2.4],form:[["skin-form"],1.8,2.4],stone:[["stone-a","stone-b","stone-c"],1.7,1.7],block:[["block-geo"],1.8,2],
  rubble:[["rubble-a","rubble-b","rubble-c"],2,1.6],brick:[["skin-brick"],1.6,1.2],plain:[["skin-plain"],2.4,2.4],diamond:[["skin-diamond"],2,1],ashlar:[["ashlar-a","ashlar-b"],2,1.16]};
function along(L){
  const s=[0];
  for(let i=1;i<L.length;i++)s.push(s[i-1]+dist(L[i-1],L[i]));
  return {len:s[s.length-1],at(d){
    const i=endOfSpan(s,d);
    return mix(L[i-1],L[i],Math.max(0,Math.min(1,(d-s[i-1])/((s[i]-s[i-1])||1))));
  }};
}
// First segment ending at d or later, even when two endpoints coincide.
function endOfSpan(s,d){
  let lo=1,hi=s.length-1;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(s[mid]<d)lo=mid+1;else hi=mid;
  }
  return lo;
}
const turn=(p,q,r)=>{const d=Math.atan2(r[2]-q[2],r[0]-q[0])-Math.atan2(q[2]-p[2],q[0]-p[0]);return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)));};
function face(kind,L,sgn,foot,o={}){let a=0;for(let i=1;i<L.length;i++)if(i===L.length-1||turn(L[i-1],L[i],L[i+1])>.44){skins(kind,L.slice(a,i+1),sgn,foot,o);a=i;}}// 25도 넘게 꺾인 모서리에서는 판을 끊는다
// 판은 곧으므로 굽은 벽이 판 밖으로 불룩한 만큼 이음 자리를 바깥으로 밀고, 윗선이 처진 만큼 내린다
function skins(kind,L,sgn,foot,o){
  const [ids,W,H]=SKIN[kind],A=along(L);if(A.len<.35)return;const n=Math.max(1,Math.round(A.len/W)),q={far:200,age:o.age??.5,keep:o.keep,...(o.c!=null?{c:o.c}:{})},d=o.off??.012,J=[],N=[],out=new Float32Array(n+1),dip=new Float32Array(n+1);let last=-1;
  for(let k=0;k<=n;k++)J.push(A.at(k*A.len/n));
  for(let k=0;k<n;k++){const a=J[k],b=J[k+1],s=side(a,b,sgn);let m=0,e=0;for(let t=1;t<8;t++){const p=A.at((k+t/8)*A.len/n);m=Math.max(m,(p[0]-a[0])*s[0]+(p[2]-a[2])*s[1]);e=Math.max(e,a[1]+(b[1]-a[1])*t/8-p[1]);}N.push(s);for(const j of [k,k+1]){out[j]=Math.max(out[j],m);dip[j]=Math.max(dip[j],e);}}
  const E=J.map((p,k)=>{const u=N[Math.max(0,k-1)],v=N[Math.min(n-1,k)],x=u[0]+v[0],z=u[1]+v[1],l=Math.hypot(x,z)||1;return [p[0]+x/l*(d+out[k]),p[1]-dip[k],p[2]+z/l*(d+out[k])];});
  for(let k=0;k<n;k++){const s=N[k],[a,b]=sgn<0?[E[k+1],E[k]]:[E[k],E[k+1]];// 바깥이 부품 앞이 되게 방향을 고른다
    const low=Math.min(foot(a[0]+s[0]*.3,a[2]+s[1]*.3),foot(b[0]+s[0]*.3,b[2]+s[1]*.3)),top=Math.min(a[1],b[1]);if(top-low<.12)continue;
    let j=Math.floor(hash(a[0]*3,a[2]*3)*ids.length);if(j===last)j=(j+1)%ids.length;last=j;
    for(let h=0;h===0||top-h>low;h+=H)panel(ids[j],a,b,-h,q);cnt("skin");
    if(o.weep!==false&&top-low>.75)for(let t=.25;t<1;t+=.5){const p=mix(a,b,t),y=Math.max(low+.28,low+(top-low)*(kind==="liner"?.42:.24));B.put("weep",p[0]+s[0]*.03,y,p[2]+s[1]*.03,{yaw:Math.atan2(s[0],s[1]),wall:true,far:70,keep:o.keep});cnt("weep");}}
}
function cope(id,L,w,o={}){for(let i=1;i<L.length;i++){const n=Math.max(1,Math.round(dist(L[i-1],L[i])/(id==="cope-conc"?2.2:1.1)));for(let k=0;k<n;k++)lay(id,mix(L[i-1],L[i],k/n),mix(L[i-1],L[i],(k+1)/n),{w:w/.40,far:260,age:.45,...o});}cnt("cope",Math.round(along(L).len));}

/* ───────── 4) 원래 모듈의 것 바꿔 끼우기 ───────── */
const drop=m=>{if(!m)return;m.visible=false;m.removeFromParent();m.geometry?.dispose();};
// 4-1 길가 가드레일(streetscape.js 의 rail 층: 4m 마디의 가운데와 방향)
function* streetRails(){const L=window.Streetscape?.layers?.rail;if(!L)return;let run=[];const runs=[];
  for(const it of L.items){const e=it.e,p={x:it.x,y:e[13],z:it.z,tx:e[0],tz:e[2]},q=run[run.length-1];
    if(q&&Math.hypot(q.x-p.x,q.z-p.z)<5.2&&q.tx*p.tx+q.tz*p.tz>.8&&Math.abs(q.y-p.y)<1)run.push(p);else{if(run.length)runs.push(run);run=[p];}}
  if(run.length)runs.push(run);
  for(const r of runs){yield;const P=[],f=r[0],l=r[r.length-1],add=(x,y,z)=>P.push([x,y,z]);
    // 마디 끝을 이어 꺾은선으로. 이웃 마디 끝끼리는 가운데로 모은다
    const sg=r.length>1?Math.sign((r[1].x-f.x)*f.tx+(r[1].z-f.z)*f.tz)||1:1;add(f.x-f.tx*2*sg,f.y,f.z-f.tz*2*sg);
    r.forEach((q,i)=>{add(q.x,q.y,q.z);const n=r[i+1];if(n)add((q.x+n.x)/2,(q.y+n.y)/2,(q.z+n.z)/2);});add(l.x+l.tx*2*sg,l.y,l.z+l.tz*2*sg);
    const inside=q=>{for(const d of [1.2,2.2])for(const s of [1,-1]){const x=q[0]-f.tz*d*s,z=q[2]+f.tx*d*s;if(R.isRoad(x,z))return [-f.tz*s,f.tx*s];}return [-f.tz,f.tx];};
    wbeam(P,inside(P[P.length>>1]));for(const it of L.items)it.taken=1;}
  for(const it of L.items)it.taken=1;if(L.mesh){L.mesh.count=0;L.mesh.visible=false;}}
// 4-2 142동 옹벽: 무늬 거푸집 벽, 콘크리트 두겁, 두겁 위 기둥과 주차장 쪽 빔(2026-08 로드뷰)
function* siteWalls(){const W=window.RetainingWalls;if(!W?.SITES||!W.meshes)return;
  for(const S of W.SITES){const n=S.wall.length,top=p=>S.lv(p[0])+.12;let L=[],In=[];const flush=()=>{if(L.length<2){L=[];In=[];return;}
      const m=L.length>>1,a=L[m-1],b=L[m],i=In[m],sgn=Math.sign((i[0]-(a[0]+b[0])/2)*-(b[2]-a[2])+(i[1]-(a[2]+b[2])/2)*(b[0]-a[0]))>0?-1:1;
      face("liner",L.map(p=>lift(p,-.10)),sgn,gy,{age:.32});const c=L.map((p,k)=>{const q=In[k],d=Math.hypot(q[0]-p[0],q[1]-p[2])||1;return [p[0]+(q[0]-p[0])/d*.17,p[1]-.13,p[2]+(q[1]-p[2])/d*.17];});cope("cope-conc",c,.51);
      const P=stakes(c.map(p=>lift(p,.15)),2);wbeam(P,[In[m][0]-L[m][0],In[m][1]-L[m][2]],{base:(x,z,y)=>y-.04});L=[];In=[];};
    for(let i=0;i<n;i++){const p=S.wall[i];L.push([p[0],top(p),p[1]]);In.push(S.innerLine[i]);if(S.open?.has(i)){flush();}yield;}flush();}
  drop(W.railMesh);}
// 4-3 정문 옆 울타리(gate-fence.js): 짙은 녹회색 세로살
function* gateFence(){const g=window.GateFence;if(!g?.panels)return;const c=0x3f4b47;let P=[];const end=()=>{if(P.length>1)API.guard("bal",P,{c});P=[];};
  for(const [a,b] of g.panels){const q=P[P.length-1];if(q&&dist(q,a)>.3)end();if(!P.length)P.push(a);P.push(b);yield;}end();drop(g.railMesh);}
// 4-4 real-details.js: OSM 담과 울타리, 버들골 말뚝 울타리
function* osmLines(){const D=window.RealDetails,L=D?.lines;if(!L)return;
  for(const [kind,pts] of L.osm||[]){yield;let r=[];const end=()=>{if(r.length>1){if(kind==="fence")API.guard("link",r,{h:2});else osmWall(r);}r=[];};
    for(const p of stakes(pts,kind==="fence"?2.4:1.8,gy)){if(R.isRoad(p[0],p[2])||G.buildingAt(p[0],p[2],0)||L.blocked?.(p[0],p[2]))end();else r.push(p);}end();}
  for(const P of L.logs||[]){yield;const q=P.map(p=>[p[0],gy(p[0],p[1])-.02,p[1]]);if(q.length>1)API.guard("rope",q);}
  L.hide?.();}
// 땅 위로 1.2m 선 콘크리트 담(real-details 가 그린 몸체)의 겉면과 두겁. 69동 계단 양옆 길가 옹벽이 여기 든다
function osmWall(r){const T0=.14,top=r.map((p,i)=>{const a=r[Math.max(0,i-1)],b=r[Math.min(r.length-1,i+1)];return [p[0],(a[1]+2*p[1]+b[1])/4+1.17,p[2]];});
  for(const s of [1,-1])face("form",top.map((p,i)=>{const a=top[Math.max(0,i-1)],b=top[Math.min(top.length-1,i+1)],d=side(a,b,T0*s);return shift(p,d);}),s,gy,{age:.8,off:.02});cope("cope-conc",top,.42);claim(r);cnt("osmWall",Math.round(along(r).len));}
// 4-5 보행교(campus-footbridges.js): 바닥 양옆 난간
function* bridges(){const C=window.CampusFootbridges;for(const p of C?.rails||[]){const {rows,half}=p,total=rows[rows.length-1].d;yield;
    for(const s of [-1,1]){const P=[];let last=-9;rows.forEach((r,i)=>{if(r.d-last<1.75&&i!==rows.length-1)return;if(i===rows.length-1&&r.d-last<.8&&P.length>1)P.pop();P.push([r.x+r.nx*s*(half-.06),r.top-.01,r.z+r.nz*s*(half-.06)]);last=r.d;});
      if(total>1.5&&P.length>1)API.guard(p.surface==="concrete"?"bal":"timber",P,p.surface==="concrete"?{c:0x565f5f}:{});}}
  drop(C?.railMesh);}
// 4-6 중도 계단(lib-stairs.js): 옆벽 갓돌만 이음이 있는 화강석 두겁으로. 디딤판은 사용자가 고른 돌 무늬가 이미 있어 덮지 않는다
function* library(){const L=window.LibStair;if(!L?.on||!L.cheeks)return;for(const [a,b,ya,yb,s] of L.cheeks){yield;const p=L.at(a,s),q=L.at(b,s);cope("cope-granite",[[p[0],ya-.012,p[1]],[q[0],yb-.012,q[1]]],.70,{h:1.25,far:400});}}

/* ───────── 5) 구역 자료의 옹벽과 울타리(campus-dressing.js 가 부른다) ───────── */
const zoneRail=(x)=>x<60?"bal":"ssbar",told=new Set();
// 단장이 품질을 바꾸며 구역을 다시 지어도 같은 줄은 한 번만 놓는다
const once=(k,t,h,r)=>{const q=[k,t,h,r.length,r[0],r[r.length-1]].join();if(told.has(q))return false;told.add(q);return true;};
/* t 종류(자료의 이름), h 높이, r 줄 [x,z], old 부품을 못 받았을 때 그릴 옛 모양, o {c 색, base 밑 콘크리트 턱 높이, y(x,z) 바닥 높이} */
const KIND={greenmesh:"mesh",guardrail:"wbeam"};
API.fence=(t,h,r,old,o={})=>{if(API.failed)return false;if(!F){waiting.push(()=>API.fence(t,h,r,old,o),old);return true;}if(!once("f",t,h,r))return true;
  const kind=KIND[t]||t,base=o.base||0,floor=o.y||gy;let P=stakes(r,kind==="wbeam"?2:t==="rail"?1.6:kind==="mesh"&&h>=2.5?2.4:SPAN[kind]||2,floor);if(P.length<2)return true;
  if(base){curb(P,base);P=P.map(p=>lift(p,base));}
  if(kind==="wbeam"){const m=P[P.length>>1],s=side(P[0],P[1],1);wbeam(P.map(p=>[p[0],Math.max(p[1],ry(p[0],p[2])-.05),p[2]]),[1.5,2.5,4].some(d=>R.isRoad(m[0]+s[0]*d,m[2]+s[1]*d))?s:[-s[0],-s[1]],{keep:1});}
  else if(t==="rail")API.guard(zoneRail(P[0][0]),P,{p:{keep:1}});
  else{const q={h,c:o.c,p:{keep:1}};
    if(kind==="mesh"&&P.length>8&&!base){let g=0,m=.14;for(let i=2;i<P.length-3;i++){const e=Math.abs(P[i+1][1]-P[i][1])+Math.abs(i-P.length/2)*.002;if(e<m){m=e;g=i;}}q.gate=o.nogate?0:g;}// 가운데쯤 가장 평평한 칸을 문으로
    if(kind==="open"||kind==="cable"){const m=P[P.length>>1],s=side(P[0],P[1],1);q.flip=![1.5,2.5,4].some(d=>R.isRoad(m[0]+s[0]*d,m[2]+s[1]*d));}
    API.guard(STYLE[kind]?kind:"bal",P,q);}
  return true;};
// 울타리 밑 콘크리트 턱: 폭 24cm. 비탈에서는 마디마다 계단지지 않게 기울여 놓고 땅속으로 10cm 묻는다
function curb(P,h){for(let i=1;i<P.length;i++)lay("cope-conc",lift(P[i-1],-.10),lift(P[i],-.10),{h:(h+.10)/.15,w:.6,far:260,age:.5,keep:1});cnt("curbM",Math.round(along(P).len));}
// 휀스 문: 한 칸(2m)을 두 짝 여닫이로 채운다. 경첩은 양쪽 기둥, 빗장은 가운데
function gate(a,b){const L=dist(a,b),yaw=yawTo(a,b),k=L/2.02,u=(L/2-.51*k)/L;for(const s of [-1,1]){const m=mix(a,b,.5+s*u);B.put("gate-mesh",m[0],Math.min(a[1],b[1])+.02,m[2],{yaw:s<0?yaw:yaw+Math.PI,s:k,c:GREEN,far:200});}cnt("gate");}
/* 옹벽: r 가운데 선 [x,z], N 법선, lo 낮은 쪽 땅, top 윗선, w 반 두께. 몸체는 단장이 그리고 여기서는 겉판, 두겁, 배수공, 위 난간을 붙인다 */
const FACE={stone:"stone",gyeonchi:"stone",concrete:"form",form:"form",liner:"liner",block:"block",rubble:"rubble",brick:"brick",render:"plain",diamond:"diamond"};// diamond: 순환도로 905 동쪽 축대의 마름모 칸 콘크리트 블록
/* 답사로 적은 stone 은 네모 화강석 켜쌓기(ashlar), 항공사진으로 읽은 stone 과 gyeonchi 는 견치돌을 모로 세운 골쌓기(stone-a~c) */
// 담 끝면: 겉판과 같은 돌로 막는다. [부품, 한 장 높이, 색(없으면 자리 색)]
const ENDS={ashlar:["end-ashlar",1.16],stone:["end-ashlar",1.16,0xaaa69d],rubble:["end-rubble",1.6],block:["end-block",2],brick:["end-brick",1.2],form:["skin-plain",2.4,0xb4afa5],liner:["skin-plain",2.4,0xa59d8e],plain:["skin-plain",2.4],diamond:["skin-plain",2.4,0xb9b09f]};
function wallEnd(kind,L,N,i,j,c,keep){const [id,H,own]=ENDS[kind],col=own??c,p=L[i],q=L[j],l=dist(p,q)||1,tx=(p[0]-q[0])/l,tz=(p[2]-q[2])/l,x=p[0]+tx*.003,z=p[2]+tz*.003,[nx,nz]=N[i],k=.212;// (tx,tz) 는 담이 끝나는 쪽
    const low=Math.min(gy(x+tx*.25,z+tz*.25),gy(x+nx*.35,z+nz*.35),gy(x-nx*.35,z-nz*.35));if(p[1]-low<.12)return;
    for(let h=0;h===0||p[1]-h>low;h+=H)panel(id,[x-tz*k,p[1],z+tx*k],[x+tz*k,p[1],z-tx*k],-h,{far:200,age:.5,keep,...(col!=null?{c:col}:{})});cnt("wallEnd");}
API.wall=(t,h,r,N,lo,top,w,old,o={})=>{if(API.failed)return false;if(!F){waiting.push(()=>API.wall(t,h,r,N,lo,top,w,old,o),old);return true;}if(!once("w",t,h,r))return true;
  if(typeof t==="number")t=["stone","concrete","block"][t];
  const kind=t==="stone"&&o.survey?"ashlar":FACE[t]||"form",tone=o.c??(kind==="ashlar"?0xb5b1a8:undefined),L=r.map((p,i)=>[p[0],top[i]-.02,p[1]]);let sum=[0,0];
  for(const [k,s] of [[0,1],[1,-1]]){const E=L.map((p,i)=>[p[0]+N[i][0]*w*s,p[1],p[2]+N[i][1]*w*s]);sum[k]=E.reduce((a,p,i)=>a+Math.max(0,p[1]-gy(p[0]+N[i][0]*s*.5,p[2]+N[i][1]*s*.5)),0)/E.length;if(sum[k]>.2)face(kind,E,s,gy,{off:.022,keep:o.survey?1:0,c:tone,weep:!o.free&&kind!=="diamond"&&sum[k]>=Math.max(...sum)-.01&&Math.min(...sum)<.35});}
  const cap=o.top&&o.top!=="auto"?o.top:kind==="stone"||kind==="rubble"||kind==="ashlar"?"granite":kind==="block"&&o.survey?"none":"conc";
  const kp=o.survey?{keep:1}:{},ring=dist(L[0],L[L.length-1])<.4,C=L.slice(),m=C.length-1;
  [[0,1],[m,m-1]].forEach(([i,j],k)=>{if(o.ends?!o.ends[k]:ring)return;wallEnd(kind,L,N,i,j,tone,o.survey?1:0);const d=.045/(dist(L[i],L[j])||1);C[i]=[L[i][0]+(L[i][0]-L[j][0])*d,L[i][1],L[i][2]+(L[i][2]-L[j][2])*d];});// 끝이 드러난 쪽(o.ends)에만. 두겁은 끝돌보다 조금 더 나온다
  if(cap==="tile")cope("cope-tile",C.map(p=>lift(p,.02)),.40,kp);else if(cap!=="none")cope(cap==="granite"?"cope-granite":"cope-conc",C.map(p=>lift(p,-.03)),kind==="diamond"?.62:.46,cap==="granite"?{h:1.7,...kp}:kp);
  if(o.fence){const f=o.fence,y=(x,z)=>{let b=1e9,q=0;for(let i=0;i<r.length;i++){const d=Math.hypot(r[i][0]-x,r[i][1]-z);if(d<b){b=d;q=i;}}const near=[q-1,q+1].filter(i=>r[i]).map(i=>[Math.hypot(r[i][0]-x,r[i][1]-z),i]).sort((a,b)=>a[0]-b[0])[0];if(!near)return top[q]+.09;const k=b/(b+near[0]||1);return top[q]*(1-k)+top[near[1]]*k+(cap==="none"?0:.09);};API.fence(f.t,f.h,r,()=>{},{c:f.c,y,nogate:1});}
  else if(!o.survey&&Math.max(...sum)>1.0)later.push([L,N,w,sum]);return true;};
/* 돌망태와 조경석 쌓기는 몸체 없이 부품만 쌓는다 */
API.stack=(t,h,r,old,o={})=>{if(API.failed)return false;if(!F){waiting.push(()=>API.stack(t,h,r,old,o),old);return true;}if(!once("s",t,h,r))return true;
  const L=r.map(p=>[p[0],0,p[1]]),A=along(L);
  if(t==="gabion"){const n=Math.max(1,Math.round(A.len/2)),rows=Math.max(1,Math.round(h));for(let k=0;k<n;k++){const a=A.at(k*A.len/n),b=A.at((k+1)*A.len/n),m=mix(a,b,.5),d=side(a,b,1),out=gy(m[0]+d[0]*1.4,m[2]+d[1]*1.4)<gy(m[0]-d[0]*1.4,m[2]-d[1]*1.4)?1:-1,y0=Math.min(gy(a[0],a[2]),gy(b[0],b[2]),gy(m[0],m[2]))-.12;
      for(let j=0;j<rows;j++){const back=-out*(.5+j*.28);B.put("gabion",m[0]+d[0]*back,y0+j*.99,m[2]+d[1]*back,{yaw:Math.atan2(d[0]*out,d[1]*out),s:[A.len/n/2,1,1],age:.3+hash(m[0]+j,m[2])*.4,far:320,keep:1});}}cnt("gabion",n*rows);return true;}
  // 큰 조경석: 아래 줄이 크고 위로 갈수록 작다. 줄마다 비탈 쪽으로 물러난다
  const rows=Math.max(1,Math.round(h/.62));for(let j=0;j<rows;j++)for(let d=.45+(j%2)*.55;d<A.len-.2;){const p=A.at(d),q=A.at(Math.min(A.len,d+.6)),s0=side(p,q,1),up=gy(p[0]+s0[0]*1.5,p[2]+s0[1]*1.5)>=gy(p[0]-s0[0]*1.5,p[2]-s0[1]*1.5)?1:-1,s=[s0[0]*up,s0[1]*up],k=hash(d*3+j*7,p[0]),w=(1.12-.12*j)*(.72+.56*k),o1=.35+j*.62+((k*31)%1-.5)*.18,x=p[0]+s[0]*o1,z=p[2]+s[1]*o1;d+=w*.84;
      const id=["boulder-a","boulder-b","boulder-b","boulder-c"][Math.floor((k*7)%1*4)],y=Math.min(gy(x,z),gy(x-s[0]*.4*w,z-s[1]*.4*w)+j*.1)+j*.34-.16*w;B.put(id,x,y,z,{yaw:Math.atan2(-s[0],-s[1])+((k*13)%1-.5)*1.2,s:w,tilt:[((k*17)%1-.5)*.24,((k*29)%1-.5)*.24],age:.3+k*.4,far:340,keep:1});cnt("boulder");}
  return true;};
const later=[];// 사람이 다니는 옹벽 위 난간: 구역 울타리가 다 선 뒤에 빈 곳만
function* wallTops(){while(later.length){yield;const [L,N]=later.shift(),at=p=>N[L.reduce((m,q,k)=>dist(q,p)<dist(L[m],p)?k:m,0)],S=stakes(L.map(q=>lift(q,.08)),1.6);let P=[];const end=()=>{if(P.length>2)API.guard(zoneRail(P[0][0]),P);P=[];};
    for(const p of S){const n=at(p),walk=[1,2,3].some(d=>[1,-1].some(s=>{const x=p[0]+n[0]*d*s,z=p[2]+n[1]*d*s;return R.blocked(x,z,0)&&Math.abs(sy(x,z)-p[1])<.7;}));if(walk&&free(p[0],p[2]))P.push(p);else end();}end();
    // 산마루 측구: 벽 뒤로 비탈이 이어져 오르는 데는 벽 바로 뒤에 물길을 낸다
    for(const s of [1,-1]){yield;let D=[];const flow=()=>{if(D.length>3)for(let i=1;i<D.length;i++)lay("ditch",D[i-1],D[i],{far:140,age:.7});cnt("ditch",D.length>3?Math.round(along(D).len):0);D=[];};
      for(const p of S){const n=at(p),q=d=>gy(p[0]+n[0]*s*d,p[2]+n[1]*s*d),x=p[0]+n[0]*s*.62,z=p[2]+n[1]*s*.62,y=Math.min(q(.42),q(.82));if(Math.abs(q(.62)-p[1])<.30&&q(3)-q(.62)>.45&&!hard(x,z)&&!onWalk(x,z,.3,-1))D.push([x,y-.01,z]);else flow();}flow();}}}

/* ───────── 6) 계단: 디딤판, 손잡이, 옆벽 ───────── */
const LIFT=.14;
function plan(L,dh){let n=L<12?Math.max(2,Math.round(L/.42)):Math.max(Math.ceil(L/4.5),Math.min(Math.floor(L/.4),Math.round(dh/.13)));n=Math.min(n,70);const rise=Math.max(L>18?.1:.07,Math.min(Math.max(dh+.5,L>18?n*.1:0)/n,dh/n));return {n,rise,d:L/n};}// landmarks.js 와 같은 식
/* 지도 계단 한 줄 → {a,ux,uz,L,W,steps:[{t0,t1,y:[왼,..,오른]}],kind} */
function flightOf(r,wi,a,b,count,total){
  const LM=window.Landmarks,bAt=(x,z)=>!!G.buildingAt(x,z,0);if(window.EngTowers?.ownsStair?.(a,b)||window.LibStair?.owns?.(a,b))return null;
  const an=R.animalStairFor?.(a,b),lec=LM.lectureStair?.(a,b);if(an){a=an.start;b=an.end;}else if(lec)a=lec.start;const gr=lec?sy:gy,L=dist(a,b);if(L<1.2||bAt((a[0]+b[0])/2,(a[1]+b[1])/2))return null;
  let ya=an?.low??gr(...a),yb=an?.high??gr(...b);if(ya>yb){[a,b]=[b,a];[ya,yb]=[yb,ya];}const lawn=LM.lawnStairWidth?.(a,b),acro=!!LM.acroStair?.(a,b),special=an||lec||lawn!=null||wi===521;
  const W=an?.width??lec?.width??lawn??(acro?18:wi===521?10:window.CampusWalkways.width(r,wi));if(!W)return null;const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,tag=window.CampusRoadSurvey?.ways[wi]||{};
  const f={a,b,ux,uz,L,W,wi,acro,ya,yb,steps:[],tag:tag.surface||"",special:!!special};
  if(special){const S=an?.plan||plan(L,yb-ya),l=an?0:LIFT;for(let k=0;k<S.n;k++)f.steps.push({t0:k*S.d,t1:(k+1)*S.d,y:[ya+l+(k+1)*S.rise,ya+l+(k+1)*S.rise],r:S.rise});}
  else{const p=LM.profileForSteps(a,b,W,count?Math.max(1,Math.round(count*L/total)):0,gr),at=(t,o)=>LM.stairFloor?.(a[0]+ux*t-uz*o,a[1]+uz*t+ux*o);
    for(let k=0;k<p.n;k++){const t0=p.breaks?p.breaks[k]:k*p.d,t1=p.breaks?p.breaks[k+1]:(k+1)*p.d,m=p.rows[k].length-1,y=p.rows[k].map((v,j)=>acro?at((t0+t1)/2,(j/m-.5)*(W-.02))??v:v),q=f.steps[k-1];f.steps.push({t0,t1,y,r:q?y[y.length>>1]-q.y[y.length>>1]:.15});}}
  return f;}
const pt=(f,t,o)=>[f.a[0]+f.ux*t-f.uz*o,f.a[1]+f.uz*t+f.ux*o];
const yAt=(f,s,o)=>{const m=s.y.length-1,p=Math.max(0,Math.min(1,.5+o/f.W))*m,i=Math.min(m-1,Math.floor(p));return s.y[i]+(s.y[i+1]-s.y[i])*(p-i);};
/* 디딤판: 가까이에서만. 앞(+Z)이 내려가는 쪽을 보고 부품의 +X 는 옆(o 가 커지는 쪽) */
function treads(f){
  const id=f.tag==="wood"?"step-deck":/concrete|asphalt/.test(f.tag)||!f.stone?"step-conc":"step-granite",th=Math.atan2(-f.ux,-f.uz)/2,s=Math.sin(th),c=Math.cos(th),w=id==="step-granite"?1.2:2.4;
  for(let k=0;k<f.steps.length;k+=6){const part=f.steps.slice(k,k+6),m=part[part.length>>1],[x,z]=pt(f,(m.t0+m.t1)/2,0);
    near(x,z,b=>{for(const q of part){if(q.r<.03)continue;const n=q.y.length-1,D=q.t1-q.t0+.012,rise=Math.min(.62,q.r);/* 챌면은 아랫단까지 내려온다(짧으면 밑판이 검게 드러난다) */
      for(let j=0;j<n;j++){const l=f.W*j/n-f.W/2,cells=Math.max(1,Math.round(f.W/n/w));for(let i=0;i<cells;i++){const o0=l+f.W/n*i/cells,o1=l+f.W/n*(i+1)/cells,y0=yAt(f,q,o0),y1=yAt(f,q,o1),L=Math.hypot(o1-o0,y1-y0),g=Math.atan2(y1-y0,o1-o0)/2,p=pt(f,(q.t0+q.t1)/2-.006,(o0+o1)/2),e=hash(p[0]*5,p[1]*5);
        b.put(id,p[0],(y0+y1)/2-rise+.007,p[1],{q:[s*Math.sin(g),s*Math.cos(g),c*Math.sin(g),c*Math.cos(g)],size:[L,rise,D],c:id==="step-deck"?0x7a5442:undefined,wall:true,age:.2+e*.4,far:NEAR});}}}});}
  cnt("treads",f.steps.length);}
// 답사로 적은 계단(campus-dressing.js): 가까이서 보이는 디딤판과 양옆 난간
API.steps=(f,rail)=>{if(API.failed)return;if(!F){waiting.push(()=>API.steps(f,rail));return;}treads(f);if(!rail||rail==="none")return;
  for(const s of [1,-1]){const o=s*(f.W/2-.08),S=SPAN[rail]||1.5,n=Math.max(1,Math.round(f.L/S)),P=[];for(let k=0;k<=n;k++){const t=.12+(f.L-.24)*k/n,q=pt(f,t,o),j=Math.min(f.steps.length-1,Math.floor(t/f.L*f.steps.length));P.push([q[0],f.steps[j].y[0],q[1]]);}
    if(rail==="hand"){for(const p of P)post("post-ss",p,.87,yawTo(P[0],P[P.length-1]),{keep:1,...FAR});for(let k=1;k<P.length;k++)lay("pipe-ss",lift(P[k-1],.87),lift(P[k],.87),{keep:1,...FAR});}else API.guard(STYLE[rail]?rail:"ssbar",P,{p:{keep:1}});}};
/* 손잡이가 지날 높이: 디딤판 코를 잇는 선. 계단참에서는 평평하다 */
function deepFlight(steps){
  // 정렬했을 때 가운데(짝수면 큰 쪽)가 70cm보다 큰지 센다.
  let wide=0;
  for(const q of steps)if(q.t1-q.t0>.7)wide++;
  return wide*2>=steps.length;
}
function line(f,o,step){const S=f.steps,P=[];if(!S.length)return P;let last=-9;
  if(f.deep){const t0=S[0].t0+.16,t1=S[S.length-1].t1-.16,n=Math.max(1,Math.round((t1-t0)/step));for(let k=0,j=0;k<=n;k++){const t=t0+(t1-t0)*k/n;while(j<S.length-1&&S[j].t1<t)j++;P.push([t,yAt(f,S[j],o)]);}}// 디딤판이 깊어 비탈길 같은 계단: 기둥은 고르게, 손잡이는 평균 기울기로
  else for(let k=0;k<S.length;k++){const q=S[k],t=q.t0+Math.min(.16,(q.t1-q.t0)*.45),long=q.t1-q.t0>.9;if(t-last>=step||k===S.length-1&&t-last>.5||long){P.push([t,yAt(f,q,o)]);last=t;}if(long){P.push([q.t1-.12,yAt(f,q,o)]);last=q.t1-.12;}}
  const e0=f.end?.[0],e1=f.end?.[1];// 다른 계단과 꺾여 만나는 끝은 맞모금까지 줄이거나 늘인다
  if(e0){const t=Math.max(-2,Math.min(f.L*.45,e0.m*o));while(P.length>1&&P[0][0]<t+.3)P.shift();P.unshift([t,e0.y]);}
  if(e1){const t=f.L+Math.min(2,Math.max(-f.L*.45,e1.m*o));while(P.length>1&&P[P.length-1][0]>t-.3)P.pop();P.push([t,e1.y]);}
  const R0=straight(P,f.deep?.17:.055),O=P.map(([t,y])=>{const p=pt(f,t,o);return [p[0],y,p[1]];});O.rail=O.map((p,i)=>[p[0],R0[i],p[2]]);return O;}
// 들쭉날쭉한 [거리, 높이] 를 tol 안에서 가장 적은 꺾임으로 고른 높이들
function straight(P,tol){
  // 꺾임 검사에 쓴 높이도 보관한다. 갈라지는 구간만 새 끝점으로 다시 맞춘다.
  const y=new Array(P.length);
  const go=(a,b)=>{
    let m=0,k=-1;
    y[a]=P[a][1];y[b]=P[b][1];
    for(let i=a+1;i<b;i++){
      y[i]=P[a][1]+(P[b][1]-P[a][1])*(P[i][0]-P[a][0])/(P[b][0]-P[a][0]);
      const e=Math.abs(y[i]-P[i][1]);if(e>m){m=e;k=i;}
    }
    if(m>tol){go(a,k);go(k,b);}
  };
  if(P.length)go(0,P.length-1);
  return y;
}
// 산길 계단인가: 학교 건물에서 70m 넘게 떨어진 곳
const wild=(x,z)=>!G.B.some(b=>(b.dong||b.d)&&x>b.bb[0]-70&&x<b.bb[2]+70&&z>b.bb[1]-70&&z<b.bb[3]+70);
function handrail(f,o,style){const P=clean(f,line(f,o,SPAN.hand),o);if(P.length<2)return;const p={age:.25,...FAR,far:240},h=.87;
  if(style==="flat"){API.guard("flat",P,{h:.9});return;}
  const Q=P.rail,last=P.length-1;P.forEach((q,i)=>{const e=i===0?P.end[0]:i===last?P.end[1]:null;if(!e||e.own)post("post-ss",q,h+Q[i][1]-q[1],yawTo(P[Math.max(0,i-1)],P[Math.min(last,i+1)]),{...p,tilt:null});});for(const e of [h,.62])pipe("pipe-ss",Q,e,{h:.76,w:.76,...p});
  for(const [q,to,k] of [[Q[0],Q[1],0],[Q[last],Q[last-1],1]]){if(P.end[k])continue;const dx=q[0]-to[0],dz=q[2]-to[2],l=Math.hypot(dx,dz)||1;B.put("loop-ss",q[0]+dx/l*.15,q[1]+.62,q[2]+dz/l*.15,{yaw:Math.atan2(-dz,dx),size:[.30,h-.62,1],wall:true,...p});}// 양끝은 앞으로 30cm 나와 아랫손잡이로 돌아온다
  claim(P);cnt("handrail",Math.round(along(P).len));}
// 69동: 계단 가운데 T자 기둥에 손잡이 두 줄
function twin(f,o){const P=clean(f,line(f,o,1.15),o);if(P.length<2)return;const p={age:.22,...FAR,far:260},h=.88;const Q=P.rail;P.forEach((q,i)=>post("post-twin",q,h+Q[i][1]-q[1],yawTo(P[0],P[P.length-1]),{...p,tilt:null}));for(const s of [-.17,.17]){const d=side(P[0],P[P.length-1],s);pipe("pipe-ss",Q.map(q=>shift(q,d)),h-.012,{h:.84,w:.84,...p});}cnt("twin",Math.round(along(P).len));}
// 한 길에서 잇닿은 두 계단 A, B 가 만나는 끝을 서로 맞춘다. m: 옆으로 o 만큼 나간 줄이 줄어들거나 늘어나는 비율
function meet(A,B){for(const i of [0,1])for(const j of [0,1]){if(dist(i?A.b:A.a,j?B.b:B.a)>.05)continue;const s=i?1:-1,r=j?-1:1,ax=A.ux*s,az=A.uz*s,bx=B.ux*r,bz=B.uz*r,th=Math.atan2(ax*bz-az*bx,ax*bx+az*bz);if(Math.abs(th)>1.8)return;
    const mid=q=>q.y[q.y.length>>1],k=Math.tan(th/2),y=(mid(A.steps[i?A.steps.length-1:0])+mid(B.steps[j?B.steps.length-1:0]))/2;(A.end=A.end||[])[i]={m:-k,y,own:true};(B.end=B.end||[])[j]={m:k,y,own:false};return;}}
// 중심은 한 번만 구하고 서로 다른 두 계단은 한 번씩만 대조한다.
// 낮은 번호부터 양쪽에 추가하면 양쪽 모두 원래 순서대로 이웃을 얻는다.
function* stairNeighbors(fl){
  const centers=new Float64Array(2*fl.length);
  for(let i=0;i<fl.length;i++){
    const f=fl[i];f.near=[];
    centers[2*i]=(f.a[0]+f.b[0])/2;centers[2*i+1]=(f.a[1]+f.b[1])/2;
  }
  for(let i=0;i<fl.length;i++){
    if((i&7)===7)yield;
    const f=fl[i],x=centers[2*i],z=centers[2*i+1];
    for(let j=i+1;j<fl.length;j++){
      const g=fl[j],reach=(f.L+g.L)/2+4,dx=centers[2*j]-x;
      if(Math.abs(dx)>=reach)continue;
      const dz=centers[2*j+1]-z;
      if(Math.abs(dz)<reach&&Math.hypot(dx,dz)<reach){f.near.push(g);g.near.push(f);}
    }
  }
}
/* 찻길 위나 다른 계단의 디딤판 위로 넘어가는 토막은 잘라 낸다. 가장 긴 성한 구간만 남긴다 */
function clean(f,P,o){const foul=p=>R.isRoad(p[0],p[2])||(f.near||[]).some(g=>{const x=p[0]-g.a[0],z=p[2]-g.a[1],t=x*g.ux+z*g.uz;return t>.2&&t<g.L-.2&&Math.abs(z*g.ux-x*g.uz)<g.W/2-.3;});
  let a=0,b=-1,s=-1;for(let i=0;i<=P.length;i++){if(i<P.length&&!foul(P[i])){if(s<0)s=i;}else if(s>=0){if(i-1-s>b-a)[a,b]=[s,i-1];s=-1;}}if(b-a<1)return [];
  // 길 가장자리만 더 확인한다. 손잡이의 되굽은 끝이 기둥보다 30cm 더 나간다.
  const edge=([x,,z],dir)=>{
    if(f.wi===955&&(x-f.a[0])*f.ux+(z-f.a[1])*f.uz<6.35)return true; // 900동 앞 보행로
    if(R.isSidewalk?.(x,z)||R.roadCoverage?.(x,z)>.1||R.nearAsphalt?.(x,z))return true;
    const dx=dir*f.ux*.3,dz=dir*f.uz*.3;
    return R.nearAsphalt?.(x+dx,z+dz)||R.isSidewalk?.(x+dx,z+dz)||R.isSidewalk?.(x+2*dx,z+2*dz);
  };
  while(a<b&&edge(P[a],-1))a++;
  while(a<b&&edge(P[b],1))b--;
  // 짧고 완만한 구간에서 한 기둥만 남으면 촘촘한 간격으로 한 번 더 맞춰 본다.
  if(b<=a)return f.deep&&o!=null?clean(f,line(f,o,.5)):[];
  const O=P.slice(a,b+1);O.rail=P.rail.slice(a,b+1);O.end=[a?null:f.end?.[0],b<P.length-1?null:f.end?.[1]];return O;}
const bothSides=f=>f.steps.length>=7||f.L>4.5;
/* 디딤판 높이는 landmarks.js 가 계단을 지을 때와 같은 식(profileForSteps, 지금 땅)으로 셈한다. 걷는 높이(Roads.surfaceH)는 쓰지 않는다: central-library.js 가 지도 계단을 곧은 비탈로 셈해 눈에 보이는 디딤판보다 1m 넘게 높은 곳이 있다 */
function* stairs(){const D=G.D,fl=[],bAt=(x,z)=>!!G.buildingAt(x,z,0),LM=window.Landmarks;if(!LM?.exteriorStairRuns)return;const [X0,Z0,X1,Z1]=D.bounds,inB=p=>p[0]>X0+2&&p[0]<X1-2&&p[1]>Z0+2&&p[1]<Z1-2;
  for(const [wi,r] of D.r.entries()){if(r.t!=="steps"||r.tu)continue;const count=Number(window.CampusRoadSurvey?.ways[wi]?.step_count)||0,total=r.p.reduce((m,p,j)=>m+(j?dist(r.p[j-1],p):0),0);
    const set=[];for(const [a,b] of LM.exteriorStairRuns(r.p,bAt)){yield;const f=inB(a)&&inB(b)&&flightOf(r,wi,a,b,count,total),q=set[set.length-1];if(!f||!f.steps.length)continue;set.push(f);if(q&&!f.acro&&bothSides(f)&&bothSides(q)&&Math.min(f.L,q.L)>=2.4&&Math.abs(f.W-q.W)<.3)meet(q,f);}
    fl.push(...set);}
  yield* stairNeighbors(fl);
  for(const f of fl){yield;const wi=f.wi;{
      const n=f.steps.length,wood=f.tag==="wood",rock=f.tag==="rock",m=pt(f,f.L/2,0);f.stone=!wood&&!rock&&(f.special||f.acro||hash(wi*3.7,wi)<.62);if(!rock)treads(f);f.deep=deepFlight(f.steps);if(f.acro)continue;
      if(rock||wild(...m)){if(f.L>5)API.guard("rope",line(f,f.W/2+.05,SPAN.rope),{p:{far:160}});continue;}// 등산로 계단은 말뚝과 밧줄
      if(f.L>=2.4){const flat=wi===412;// 관정관 옆 계단: 짙은 회색 평철
        if(f.W>=3.4)for(let k=0,c=Math.max(1,Math.round(f.W/6));k<c;k++)twin(f,(k+.5)/c*f.W-f.W/2);
        if(f.W<3.4||f.W>=5.5||flat){const e=f.W/2-.13;handrail(f,e,flat?"flat":"");if(bothSides(f))handrail(f,-e,flat?"flat":"");}
        if(!wood&&n>=8&&f.W>=1.8&&!f.deep)for(const s of [1,-1])cheek(f,s);else if(wood)for(const s of [1,-1])stringer(f,s);}}}
  cnt("flights",fl.length);RealDetailsRails();}
// 계단 옆을 따르는 곧은 조각들. 화강석 두겁은 2m 남짓마다 이음이 있다
function flank(f,s,off,max,fn){const Q=(clean(f,line(f,s*f.W/2,.7)).rail||[]).map(p=>[p[0]-f.uz*s*off,p[1],p[2]+f.ux*s*off]);let i=0;while(i<Q.length-1){let j=i+1;while(j<Q.length-1&&dist(Q[i],Q[j+1])<max){const a=Q[i],b=Q[j+1],L=dist(a,b);let ok=true;for(let m=i+1;m<=j&&ok;m++)ok=Math.abs(a[1]+(b[1]-a[1])*dist(a,Q[m])/L-Q[m][1])<.015;if(!ok)break;j++;}fn(Q[i],Q[j]);i=j;}return Q.length>1?along(Q).len:0;}
function cheek(f,s){cnt("cheek",Math.round(flank(f,s,.115,2.4,(a,b)=>panel("cheek",a,b,0,{far:260,age:.4}))));}
function stringer(f,s){flank(f,s,.025,3.6,(a,b)=>panel("stringer",a,b,0,{c:0x5f4234,far:160}));}
const RealDetailsRails=()=>window.RealDetails?.lines?.hideStairs?.();

/* ───────── 7) 규칙으로 채우기 ───────── */
/* 로드뷰(2026-08)에서 본 자리의 모양. [x0,z0,x1,z1,모양] */
const SPOT=API.SPOT=[[262,250,332,312,"timber"],[-166,585,-108,668,"iron"],[86,1168,128,1264,"wbeam"],[180,560,245,690,"ssbal"],[555,-15,665,85,"ssbar"],[-125,35,62,335,"bal"]];
const HAVE=[[-279.8,137.5,6],[-20.9,88.5,4.5],[-103.7,715.7,4.5],[15.3,-356,4.5],[655,59,5]],have=(x,z)=>HAVE.some(h=>Math.hypot(x-h[0],z-h[1])<h[2]);// 다른 모듈이 이미 난간이나 벽을 세운 자리[x,z,반경]
const spotAt=(x,z)=>{for(const s of SPOT)if(x>s[0]&&x<s[2]&&z>s[1]&&z<s[3])return s[4];return "";};
const styleAt=(x,z,k)=>{const s=spotAt(x,z);return s?s:k<.45?"ssbar":k<.78?"ssbal":"bal";};
// A cell only answers whether a walkway would be blocked. Keep a linked
// list of segment offsets, with one head per cell in occupied 16 x 16 tiles.
let WALK=null;
function* walkways(){
  const tiles=new Map(),segments=[],links=[];
  WALK={tiles,segments,links};
  let n=0;
  for(const [i,r] of G.D.r.entries()){
    if(r.tu||!/^(footway|path|pedestrian|steps|cycleway|track|service|residential)$/.test(r.t))continue;
    const w=/service|residential/.test(r.t)?2.6:(window.CampusWalkways?.width(r,i)||2.2)/2,p=r.displayPath||r.p;
    for(let k=1;k<p.length;k++){
      if(++n%80===0)yield;
      const a=p[k-1],b=p[k],s=segments.length;
      segments.push(a,b,w,i);
      const x0=Math.floor((Math.min(a[0],b[0])-w-2)/12),x1=Math.floor((Math.max(a[0],b[0])+w+2)/12);
      const z0=Math.floor((Math.min(a[1],b[1])-w-2)/12),z1=Math.floor((Math.max(a[1],b[1])+w+2)/12);
      for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
        const key=(x>>4)*4096+(z>>4),cell=(x&15)*16+(z&15);
        let tile=tiles.get(key);
        if(!tile)tiles.set(key,tile=new Uint32Array(256));
        // A link points just past [segment, previous head]. Zero terminates the list.
        tile[cell]=links.push(s,tile[cell]);
      }
    }
  }
  WALK.links=new Uint32Array(links);
}
const onWalk=(x,z,pad,not)=>{
  const i=Math.floor(x/12),j=Math.floor(z/12),{tiles,segments,links}=WALK;
  const tile=tiles.get((i>>4)*4096+(j>>4));
  if(!tile)return false;
  for(let h=tile[(i&15)*16+(j&15)];h;h=links[h-1]){
    const s=links[h-2];
    if(segments[s+3]===not)continue;
    const a=segments[s],b=segments[s+1],radius=segments[s+2]+pad;
    const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1e-9)));
    const ex=x-a[0]-dx*t,ez=z-a[1]-dz*t;
    if(Math.abs(ex)<radius&&Math.abs(ez)<radius&&Math.hypot(ex,ez)<radius)return true;
  }
  return false;
};
const inLib=(x,z)=>{const L=window.LibStair;if(!L?.on)return false;if(!L.prof)return Math.hypot(x-42,z-342)<40;const [t,s]=L.ts?.(x,z)||[1e9,0];return t>L.prof.tB-14&&t<L.prof.tEnd+8&&Math.abs(s)<30;};
const hard=(x,z)=>R.isRoad(x,z)||R.isSidewalk(x,z)||R.isCrosswalk(x,z)||!!G.buildingAt(x,z,0);
/* 7-1 낭떠러지 옆 난간. 보도 바깥 끝(보도 줄)과 보행로 양옆에서, 1m 안팎 옆 땅이 1m 넘게 꺼진 데가 4m 넘게 이어질 때 */
function rowOf(list,min){// [x,y,z] 의 이어진 줄(out: 바깥 방향) → 기둥 자리. 6~8m 가 안 되는 토막은 세우지 않는다(로드뷰에서 본 자리는 4m 부터)
  if(list.length<(list.length&&spotAt(list[0][0],list[0][2])?5:min))return;const kind=styleAt(list[list.length>>1][0],list[list.length>>1][2],hash(list[0][0],list[0][2])),st=SPAN[kind],P=[list[0]];let acc=0;
  for(let i=1;i<list.length;i++){acc+=dist(list[i-1],list[i]);if(acc>=st*.94||i===list.length-1){if(i===list.length-1&&acc<st*.4&&P.length>1)P.pop();P.push(list[i]);acc=0;}}
  if(P.length<2)return;const Q=P.map(p=>[...p]);if(kind==="wbeam"){const i=list.length>>1,o=list[i].out;wbeam(Q,[-o[0],-o[1]]);}else API.guard(kind,Q);API.fills.push([kind,Q]);cnt("fillRail",Math.round(along(Q).len));}
function* drops(){
  const test=(ex,ez,ux,uz,not)=>{// 끝점과 바깥 방향
    const y=sy(ex-ux*.25,ez-uz*.25),d2=y-gy(ex+ux*2.2,ez+uz*2.2),spot=spotAt(ex,ez),seen=spot&&(spot!=="bal"||not<0);/* 총장잔디는 찻길 쪽 가장자리만 */if(seen?d2<.30&&y-gy(ex+ux*4,ez+uz*4)<.55:d2<1.0||y-gy(ex+ux*1.2,ez+uz*1.2)<.45)return null;
    if(hard(ex+ux*.7,ez+uz*.7)||hard(ex+ux*1.2,ez+uz*1.2)||onWalk(ex+ux*1.0,ez+uz*1.0,seen?-.3:.2,not)||inLib(ex,ez)||have(ex,ez)||!free(ex,ez))return null;const p=[ex-ux*.12,y,ez-uz*.12];p.out=[ux,uz];return p;};
  for(const run of R.runs()){let row=[];const P=run.pts;for(let i=1;i<P.length;i++){yield;const a=P[i-1],b=P[i],n=Math.max(1,Math.round((b.s-a.s)/.8));for(let k=0;k<n;k++){const f=k/n,m=(u,v)=>u+(v-u)*f,w=(m(a.h,b.h)+m(a.ws,b.ws))*m(a.mit,b.mit),ux=m(a.ux,b.ux),uz=m(a.uz,b.uz),q=test(m(a.x,b.x)+ux*w,m(a.z,b.z)+uz*w,ux,uz,-1);if(q)row.push(q);else{rowOf(row,8);row=[];}}}rowOf(row,8);}
  for(const [i,r] of G.D.r.entries()){if(r.tu||!/^(footway|pedestrian)$/.test(r.t)||window.CampusRoadSurvey?.ways[i]?.bridge)continue;const w=(window.CampusWalkways?.width(r,i)||2.2)/2,p=r.displayPath||r.p;
    for(const s of [1,-1]){let row=[];for(let k=1;k<p.length;k++){yield;const a=p[k-1],b=p[k],L=dist(a,b);if(L<.3)continue;const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,nx=-uz*s,nz=ux*s,n=Math.max(1,Math.round(L/.8));
        for(let j=0;j<n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n,q=hard(x,z)?null:test(x+nx*w,z+nz*w,nx,nz,i);if(q)row.push(q);else{rowOf(row,10);row=[];}}}rowOf(row,10);}}}
/* 7-2 비탈 아래 측구와 격자 덮개. 길 바깥 3m 안에서 땅이 .9m 넘게 솟는 데가 6m 넘게 이어질 때: 보도가 있으면 보도 안쪽 끝, 없으면 길 가장자리 */
const GUT=.24;
function gutter(list){if(list.length<7)return;const A=along(list),n=Math.round(A.len);for(let k=0;k<n;k++)lay("gutter-u",A.at(k*A.len/n),A.at((k+1)*A.len/n),{far:130,age:.5+hash(k,n)*.3});for(let d=0;d<=A.len;d+=.4){const p=A.at(d);for(const [i,j] of [[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]])wet.add(gk(p[0]+i,p[2]+j));}cnt("gutterM",n);}
function* toes(){
  const rise=(x,z,ux,uz,y)=>gy(x+ux*3,z+uz*3)-y>.9&&gy(x+ux*1.4,z+uz*1.4)-y>.22&&!hard(x+ux*1.2,z+uz*1.2)&&!onWalk(x+ux*1.4,z+uz*1.4,0,-1);
  for(const run of R.runs()){let row=[];const P=run.pts;for(let i=1;i<P.length;i++){yield;const a=P[i-1],b=P[i],n=Math.max(1,Math.round(b.s-a.s));for(let k=0;k<n;k++){const f=k/n,m=(u,v)=>u+(v-u)*f,w=(m(a.h,b.h)+m(a.ws,b.ws))*m(a.mit,b.mit),ux=m(a.ux,b.ux),uz=m(a.uz,b.uz),x=m(a.x,b.x)+ux*(w-GUT),z=m(a.z,b.z)+uz*(w-GUT),y=sy(x,z);if(R.isSidewalk(x,z)&&rise(x+ux*GUT,z+uz*GUT,ux,uz,y))row.push([x,y+.004,z]);else{gutter(row);row=[];}}}gutter(row);}
  const cov=new Map();for(const r of R.runs()){const p=r.pts;(cov.get(r.c.id)||cov.set(r.c.id,[]).get(r.c.id)).push([p[0].s,p[p.length-1].s,r.side]);}
  for(const c of R.chains()){if(c.len<12||!c.S.some(q=>q.a.camp)||c.S[c.S.length>>1].a.park)continue;for(const s of [1,-1]){const ci=s>0?0:1,s0=(c.trimS?.[ci]||0)+1.5,s1=c.len-(c.trimE?.[ci]||0)-1.5,K=(cov.get(c.id)||[]).filter(q=>q[2]===s);let row=[],k=0;
      for(let d=s0;d<s1;d+=1){yield;while(k<c.S.length-2&&c.S[k+1].s<d)k++;const a=c.S[k],b=c.S[k+1],f=Math.max(0,Math.min(1,(d-a.s)/((b.s-a.s)||1))),h=a.a.h+(b.a.h-a.a.h)*f,nx=(a.nx+(b.nx-a.nx)*f)*s,nz=(a.nz+(b.nz-a.nz)*f)*s,l=Math.hypot(nx,nz)||1,ux=nx/l,uz=nz/l,x=a.x+(b.x-a.x)*f+ux*(h-GUT),z=a.z+(b.z-a.z)*f+uz*(h-GUT),y=ry(x,z);
        if(!K.some(q=>d>q[0]-1&&d<q[1]+1)&&R.isRoad(x,z)&&!R.isCrosswalk(x,z)&&!c.cw?.some(o=>Math.abs(o.s-d)<o.w/2+1)&&rise(x+ux*GUT,z+uz*GUT,ux,uz,y))row.push([x,y+.004,z]);else{gutter(row);row=[];}}gutter(row);}}}
/* 7-3 자연석 쌓기(18동 아래 찻길 옆, 300동 옆 보도 안쪽, 303동 앞): 바탕선에서 비탈 위로 두세 줄. [선, 비탈 방향 부호, 줄 수] */
const ROCKS=[[[[113.2,549],[116.6,558],[119.4,570],[121.2,582],[123.2,596],[123.9,601]],-1,3],[[[131.3,1200],[128.6,1211]],-1,2],[[[126.4,1223],[121.4,1234],[116.8,1245]],-1,3]];
function* rocks(){for(const [L,sg,rows] of ROCKS){const A=along(L.map(p=>[p[0],0,p[1]]));for(let j=0;j<rows;j++)for(let d=.6+(j%2)*.7;d<A.len-.4;){yield;const p=A.at(d),q=A.at(Math.min(A.len,d+.5)),s=side(p,q,sg),k=hash(d*3+j,p[0]),w=.62+k*.62-j*.06,o=.22+w*.55+j*1.0+((k*31)%1-.5)*.35;let x=p[0]+s[0]*o,z=p[2]+s[1]*o;for(let q=0;q<8&&(R.isRoad(x-s[0]*(w*.5+.3),z-s[1]*(w*.5+.3))||R.isRoad(x,z));q++){x+=s[0]*.2;z+=s[1]*.2;}d+=w*(1.02+((k*17)%1)*.55);
        if(hard(x,z)||onWalk(x,z,.2,-1)||(k*53)%1<.10*j)continue;const id=["boulder-a","boulder-b","boulder-b","boulder-c"][Math.floor((k*7)%1*4)],g=gy(x,z),t=gy(x+s[0]*.5,z+s[1]*.5)-gy(x-s[0]*.5,z-s[1]*.5),y=Math.max(g-.34*w,Math.min(g,gy(x-s[0]*.42*w,z-s[1]*.42*w),gy(x-s[1]*.42*w,z+s[0]*.42*w),gy(x+s[1]*.42*w,z-s[0]*.42*w)))-({"boulder-a":.15,"boulder-b":.09,"boulder-c":.20})[id]*w;// 비탈 아래쪽 땅에서 셋에 하나쯤 묻힌다
        B.put(id,x,y,z,{yaw:Math.atan2(s[0],s[1])+Math.PI+((k*13)%1-.5)*1.1,s:w,tilt:[Math.max(-.4,Math.min(.4,-t*.5*s[1])),Math.max(-.4,Math.min(.4,t*.5*s[0]))],age:.3+k*.4,far:320});cnt("boulder");}}}
/* 7-4 29동 길가 옹벽(science-street-exteriors.js 가 몸체와 보행로를 짓는다): 무늬 거푸집 겉판, 두겁, 두 줄 손잡이 난간(2026-08 로드뷰) */
function* spot29(){const b=G.BYDONG?.get("29"),W=window.ZoneNatsci?.walk29;if(!b||!W)return;let best=null,bs=-1;const P=b.p,ar=P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p[0]*q[1]-q[0]*p[1];},0);
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length],l=dist(a,c),k=ar>0?1:-1,n=[(c[1]-a[1])/l*k,-(c[0]-a[0])/l*k],s=l*Math.max(0,n[0]*-.98+n[1]*.19)**2;if(s>bs){bs=s;best={a,c,l,n};}}
  const right=[best.n[1],-best.n[0]],o=[(best.a[0]+best.c[0])/2,(best.a[1]+best.c[1])/2],at=(u,d)=>[o[0]+(u-.5)*best.l*right[0]+d*best.n[0],o[1]+(u-.5)*best.l*right[1]+d*best.n[1]],L=[],N=Math.round((.988-.07)*best.l/1.6);
  for(let i=0;i<=N;i++){yield;const u=.075+(.92-.075)*i/N,p=at(u,1.70),y=W(...p);if(y!=null){const q=at(u,1.72);L.push([q[0],y+.06,q[1]]);}}
  if(L.length<4)return;const sm=L.map((p,i)=>[p[0],(L[Math.max(0,i-1)][1]+2*p[1]+L[Math.min(L.length-1,i+1)][1])/4,p[2]]),s0=side(sm[0],sm[1],1),sgn=s0[0]*best.n[0]+s0[1]*best.n[1]>0?1:-1;
  face("liner",sm.map(p=>[p[0]+best.n[0]*.09,p[1]-.06,p[2]+best.n[1]*.09]),sgn,gy,{age:.32,off:.02});cope("cope-conc",sm.map(p=>[p[0]-best.n[0]*.03,p[1]-.07,p[2]-best.n[1]*.03]),.34);API.guard("ssbal",stakes(sm.map(p=>[p[0]-best.n[0]*.03,p[1]+.07,p[2]-best.n[1]*.03]),2));
  // 건물 메시에 붙어 있는 옛 난간(가는 막대와 기둥)만 접는다
  const m=b.mesh,g=m?.geometry,A=g?.attributes.position;if(!A||m.isInstancedMesh)return;m.updateWorldMatrix(true,false);const v=new T.Vector3(),ix=g.index,hit=new Uint8Array(A.count);let k=0;
  const Al=along(sm);for(let i=0;i<A.count;i++){if(i%4000===3999)yield;v.fromBufferAttribute(A,i).applyMatrix4(m.matrixWorld);const d=(v.x-o[0])*best.n[0]+(v.z-o[1])*best.n[1];if(Math.abs(d-1.72)>.045)continue;const u=.5+((v.x-o[0])*right[0]+(v.z-o[1])*right[1])/best.l;if(u<.06||u>.93)continue;const y=Al.at((u-.075)/(.92-.075)*Al.len)[1];if(v.y>y-.17&&v.y<y+1.1){hit[i]=1;k++;}}
  if(!k)return;const tri=(a,c,e)=>hit[a]&&hit[c]&&hit[e];if(ix){for(let t=0;t<ix.count;t+=3)if(tri(ix.getX(t),ix.getX(t+1),ix.getX(t+2))){ix.setX(t+1,ix.getX(t));ix.setX(t+2,ix.getX(t));}ix.needsUpdate=true;}
  else{for(let t=0;t<A.count;t+=3)if(tri(t,t+1,t+2)){for(const j of [1,2])A.setXYZ(t+j,A.getX(t),A.getY(t),A.getZ(t));}A.needsUpdate=true;}cnt("folded29",k);}

/* ───────── 8) 가까이에서만: 32m 칸마다 할 일을 모아 두고 카메라 둘레만 놓는다 ───────── */
const NC=32,cells=new Map(),active=[];let NEAR=46;
function near(x,z,fn){const i=Math.floor(x/NC),j=Math.floor(z/NC),k=i*4096+j;let c=cells.get(k);if(!c)cells.set(k,c={x:(i+.5)*NC,z:(j+.5)*NC,order:cells.size,jobs:[],b:null,done:0,on:false});c.jobs.push(fn);changed=true;}
let lx=1e9,lz=1e9,busy=false,changed=false;
function around(){const v=window.FieldLink?.view?.eye,p=G.camera.position,x=v?v[0]:p.x,z=v?v[2]:p.z;return [x,z];}
function look(){
  if(document.hidden||!F||busy)return;
  const [x,z]=around();
  if(!changed&&Math.hypot(x-lx,z-lz)<=5)return;
  lx=x;lz=z;changed=false;
  const reach=(LOW()?.6:1)*NEAR+NC*.71,todo=[];
  // Retain the old unload margin and release order, including after a jump.
  let keep=0;
  for(const c of active){
    const d=Math.hypot(c.x-x,c.z-z);
    if(d>reach+20){c.b.remove();c.b=null;c.on=false;c.done=0;}
    else{
      active[keep++]=c;
      if(d<reach&&c.done<c.jobs.length)todo.push([d,c]);
    }
  }
  active.length=keep;
  const radius=Math.ceil(reach/NC),cx=Math.floor(x/NC),cz=Math.floor(z/NC);
  for(let di=-radius;di<=radius;di++)for(let dj=-radius;dj<=radius;dj++){
    const i=cx+di,j=cz+dj;
    const c=cells.get(i*4096+j);
    if(!c||c.on)continue;
    const d=Math.hypot(c.x-x,c.z-z);
    if(d<reach)todo.push([d,c]);
  }
  if(!todo.length)return;
  busy=true;
  todo.sort((a,b)=>a[0]-b[0]||a[1].order-b[1].order);
  run("RAIL near",(function*(){
    for(const [,c] of todo){
      if(!c.on){c.b=Kit.batch("rail");c.on=true;c.done=0;active.push(c);}
      while(c.done<c.jobs.length){
        const t=performance.now();
        try{c.jobs[c.done++](c.b);}catch(e){ST.nearError=String(e&&e.stack||e);}
        ST.nearJobs=(ST.nearJobs||0)+1;
        ST.nearMs=(ST.nearMs||0)+performance.now()-t;
        yield;
      }
    }
    active.sort((a,b)=>a.order-b.order);
    busy=false;
  })(),()=>12);
}
/* 경계석: roads.js 가 그린 턱 바로 바깥에 1m 돌을 하나씩 겹쳐 진짜 줄눈, 모따기, 이 빠진 자리를 만든다. 턱이 낮아지는 곳은 돌을 그만큼 묻는다 */
function* kerbs(){
  let km=0;
  const K=R.takeKerbs?.("rail")||R.kerbs?.()||[];
  for(const [kind,D] of K){
    const n=D.length/6;if(n<2)continue;
    yield;
    const m=(n>>1)*6,at=i=>[D[i]-D[i+2]*.006,0,D[i+1]-D[i+3]*.006];
    const s=side(at(m-6),at(m),1);
    const reverse=s[0]*D[m+2]+s[1]*D[m+3]>0;
    km+=stones(kerbPath(D,n,reverse,false),kind?"kerb-conc":"kerb-granite",kind?0xb7b2a7:0xcac6be,kind?.30:.22);
    let j=5;
    while(j<D.length&&D[j]>.6)j+=6;
    if(j>=D.length)outer(kerbPath(D,n,reverse,true),!!R.roadAt?.(D[0]-D[2],D[1]-D[3])?.major);
  }
  ST.kerbM=Math.round(km);
}
// D is transient. Keep only the coordinates and distances needed to
// recreate this edge when the camera returns, at the original precision.
function kerbPath(D,n,reverse,out){
  const p=new Float64Array(n*3),s=new Float64Array(n);
  for(let i=0;i<n;i++){
    const a=(reverse?n-i-1:i)*6,k=i*3,d=out?D[a+5]-.01:-.006;
    p[k]=D[a]+D[a+2]*d;p[k+1]=out?0:D[a+4];p[k+2]=D[a+1]+D[a+3]*d;
    if(i)s[i]=s[i-1]+Math.hypot(p[k]-p[k-3],p[k+2]-p[k-1]);
  }
  return {x:p[0],z:p[2],len:s[n-1],at(d){
    const i=endOfSpan(s,d),k=(i-1)*3;
    const t=Math.max(0,Math.min(1,(d-s[i-1])/((s[i]-s[i-1])||1)));
    return [p[k]+(p[k+3]-p[k])*t,p[k+1]+(p[k+4]-p[k+1])*t,p[k+2]+(p[k+5]-p[k+2])*t];
  }};
}
// The dedicated ramp and its painted edges replace both rows of
// decorative edging across the mouth of 917. Its sides are straight
// lines between front and road, so test the clipped segment at both ends.
function onDrive917(a,b){
  const g=window.Parking917;
  if(!g?.heightAt||a[0]<g.front&&b[0]<g.front||a[0]>g.road&&b[0]>g.road)return false;
  const x=Math.max(g.front,Math.min(g.road,a[0])),u=Math.max(g.front,Math.min(g.road,b[0]));
  const k=b[0]===a[0]?0:(b[2]-a[2])/(b[0]-a[0]);
  const z=a[2]+(x-a[0])*k-g.centre,v=b[2]+(u-b[0])*k-g.centre;
  const w=g.halfWidth(x)+.075,t=g.halfWidth(u)+.075;
  return !(z>w&&v>t||z< -w&&v< -t);
}
function stones(A,id,col,gut){
  if(A.len<.5)return 0;
  const n=Math.max(1,Math.round(A.len)),red=col>>16&255,green=col>>8&255,blue=col&255;
  for(let k=0;k<n;k+=8){
    const e=Math.min(n,k+8),m=A.at((k+e)/2*A.len/n);
    near(m[0],m[2],b=>{
      // Share only adjacent endpoints within this job. Sample again on return.
      let c=A.at(k*A.len/n),yc;
      for(let i=k;i<e;i++){
        const a=c;c=A.at((i+1)*A.len/n);
        if(onDrive917(a,c)){yc=undefined;continue;}
        const h=hash(a[0]*9,a[2]*9),t=.93+h*.12,ya=yc??(ry(a[0],a[2])+a[1]-.146);
        yc=ry(c[0],c[2])+c[1]-.146;
        if(!wet.has(gk(a[0],a[2]))&&!wet.has(gk(c[0],c[2])))lay("gutter-l",[a[0],ya-a[1]+.156,a[2]],[c[0],yc-c[1]+.156,c[2]],{w:gut/.30,age:.3+h*.4,far:NEAR*.8,wall:false},b);
        const color=Math.min(255,Math.round(red*t))<<16|Math.min(255,Math.round(green*t))<<8|Math.min(255,Math.round(blue*t));
        const name=Math.max(a[1],c[1])<.05?"kerb-drop":h<=.84?id:id==="kerb-granite"?"kerb-chip":"kerb-nick";
        lay(name,[a[0],ya,a[2]],[c[0],yc,c[2]],{c:color,age:.25+h*.45,far:NEAR,wall:false},b);
      }
    });
  }
  return A.len;
}
const wet=new Set(),gk=(x,z)=>Math.floor(x/1.2)*20011+Math.floor(z/1.2);// 격자 덮개가 놓인 칸: 측구 판을 겹치지 않는다
// 보도 바깥 끝: 작은 경계블록이 보통이고, 드문드문 고압블록을 세워 심거나 자연석을 둘렀다
function outer(A,major){
  if(A.len<3)return;
  const k=hash(A.x,A.z),kind=major||k<.72?0:k<.94?1:2,u=kind===2?1.2:1,n=Math.max(1,Math.round(A.len/u));
  for(let j=0;j<n;j+=8){
    const e=Math.min(n,j+8),m=A.at((j+e)/2*A.len/n);
    near(m[0],m[2],b=>{
      let c=A.at(j*A.len/n),yc;
      for(let i=j;i<e;i++){
        const a=c;c=A.at((i+1)*A.len/n);
        if(onDrive917(a,c)){yc=undefined;continue;}
        const dx=c[0]-a[0],dz=c[2]-a[2],x=a[0]+dx*.5,z=a[2]+dz*.5;
        if(hard(x+dz*.4,z-dx*.4)&&hard(x-dz*.4,z+dx*.4)||onWalk(x,z,-.1,-1)){yc=undefined;continue;}
        const ya=yc??(ry(a[0],a[2])+.15),h=hash(a[0]*7,a[2]*7);
        yc=ry(c[0],c[2])+.15;
        if(kind===0)lay("kerb-conc",[a[0],ya-.133,a[2]],[c[0],yc-.133,c[2]],{c:0xb0aca2,w:.8,age:.3+h*.4,far:NEAR*.8},b);
        else lay(kind===1?"edge-paver":"edge-rock",[a[0],ya-(kind===1?.05:.03),a[2]],[c[0],yc-(kind===1?.05:.03),c[2]],{age:.3+h*.4,far:NEAR},b);
      }
    });
  }
  cnt(["edgeBlock","edgePaver","edgeRock"][kind],Math.round(A.len));
}

/* ───────── 9) 순서 ───────── */
function run(name,steps,dist){const adv=dl=>{do{if(steps.next().done)return true;}while(performance.now()<dl);return false;};if(window.BuildQueue?.slices)BuildQueue.slices(name,adv,dist);else adv(Infinity);}
const ok=m=>!m||m.off||m.ready||m.error;
const JOBS=[["street",()=>ok(window.Streetscape)&&!!window.Streetscape,streetRails],["site",()=>ok(window.RetainingWalls),siteWalls],["gate",()=>ok(window.GateFence),gateFence],["osm",()=>window.RealDetails?.ready,osmLines],
  ["bridge",()=>window.CampusFootbridges?.rails,bridges],["stairs",()=>window.Landmarks?.ready&&window.RealDetails?.ready,stairs],["library",()=>window.LibStair&&(!LibStair.on||LibStair.ready),library],["spot29",()=>window.ZoneNatsci?.walk29&&G.BYDONG.get("29")?.mesh,spot29],
  ["rocks",()=>true,rocks],["drops",()=>done.has("street")&&done.has("stairs"),drops],["toes",()=>true,toes],["kerbs",()=>true,kerbs]];
const done=new Set();API.done=done;
function start(){let left=JOBS.slice(),t0=performance.now(),busyJob=false;
  run("RAIL walkways",(function*(){yield* walkways();
    const tick=()=>{if(busyJob)return;const i=left.findIndex(j=>{try{return j[1]();}catch(e){return false;}}),late=performance.now()-t0>150000;
      if(i<0){if(!left.length||late){clearInterval(timer);for(const j of left)done.add(j[0]);ST.skipped=left.map(j=>j[0]);API.ready=true;setInterval(()=>{try{look();if(later.length&&!busy)run("RAIL wall tops",wallTops());}catch(e){}},300);console.log("[RAIL]",JSON.stringify(ST));}return;}
      const [name,,fn]=left.splice(i,1)[0];busyJob=true;run("RAIL "+name,(function*(){const t=performance.now();try{yield* fn();}catch(e){ST.error=name+": "+String(e&&e.stack||e);console.warn("[RAIL]",name,e);}ST["ms_"+name]=Math.round(performance.now()-t);done.add(name);busyJob=false;})());};
    const timer=setInterval(tick,200);tick();})());
  setInterval(()=>{try{if(!API.ready)look();}catch(e){}},400);}
(function wait(n){G=window.__g;R=window.Roads;
  if(!(G?.scene&&G.D&&G.camera&&R&&(R.ready||R.off)&&window.CampusWalkways)){if(n<900)setTimeout(()=>wait(n+1),250);return;}
  if(R.off||R.error||!R.chains){API.failed=true;return;}
  Kit.load("rail").then(f=>{if(!f){API.failed=true;R.takeKerbs?.("rail");for(let i=1;i<waiting.length;i+=2)try{waiting[i]?.();}catch(e){}waiting.length=0;return;}
    F=f;f.grow?.(8192);B=Kit.batch("rail");NEAR=f.low?32:46;const q=waiting.splice(0);run("RAIL waiting",(function*(){for(let i=0;i<q.length;i+=2){try{q[i]();}catch(e){console.warn("[RAIL]",e);}yield;}})());start();});})(0);
})();
