/* 단단한 것들 (solids.js) window.Solids
   걷거나 킥보드, 자전거를 탄 사람이 세워 둔 차, 나무 줄기, 담장, 울타리, 철망, 난간, 기둥, 벤치를 뚫고 지나가지 못하게 막는다(사용자 2027-01-01: "울타리나 철창 등 이런건 통과를 못해야지").
   원칙: 눈에 보이는 것이 곧 막는 것이다. 자리표를 따로 만들지 않고, 그리는 쪽이 가진 자리를 그대로 읽는다.
   - 부품 상자(kit.js): 부품마다 바닥에서 0.35~1.6m 높이에 살이 있는 곳만 칸(12cm)으로 떠서 쓴다. 그래서 정류장 지붕 밑이나 현수막 게이트 사이는 지나가고, 기둥에는 막힌다
   - 나무(trees.js near), 차(CampusCars.candidates, 달리는 차와 셔틀 포함), 부품 상자 밖의 담과 철망(SolidLines 에 선으로 적는다)
   - 0.35m 보다 낮은 것(연석, 계단, 화단 턱)은 넘어간다
   끼임 막기: 움직이기 전부터 겹쳐 있던 것은 막지 않는다(차가 다가와 겹쳐도 걸어 나올 수 있다). 길 찾아 걷는 중에 0.7초 넘게 못 나아가면 잠깐 통과시킨다.
   매 프레임 둘레 몇 m 만 보고, 가까운 것 목록은 3m 움직이거나 0.6초마다 새로 뽑는다. ?solid=0 끄기. 점검 tests/solidstest.js */
(function(){
"use strict";
const LINES=window.SolidLines=window.SolidLines||[];// [x0,z0,x1,z1,높이,대신(1이면 부품 상자 난간이 서지 못했을 때만),두께의 절반,윗면 높이]
const off=new URLSearchParams(location.search).get("solid")==="0",ST={blocked:0,slid:0,ghost:0};
const API=window.Solids={off,stats:ST,step(){},hit:()=>null,sweep:()=>false};if(off)return;
const R=.26,LOW=.35,HIGH=1.55,CELL=.12,REACH=7,now=()=>performance.now();
const FAM=/^(rail|street|yard|green|nature)/,SKIP=/^(gate-mesh|step-|kerb|gutter|ditch|stringer|edge-|cope-|weep|refl)/;
const uses=(fam,id)=>!SKIP.test(id)&&(fam==="green"?/^hedge-(box|leaf|bare)/.test(id):fam==="nature"?/^(rock|stump|log-)/.test(id):true);

/* ───────── 부품의 바닥 그림: 0.35~1.6m 사이에 면이 지나가는 칸 ───────── */
const shapes=new WeakMap();
function shape(f,k){
  let a=shapes.get(f);if(!a)shapes.set(f,a=[]);if(a[k]!==undefined)return a[k];
  const p=f.parts[k];if(!uses(f.name,p.id))return a[k]=null;
  if(p.mode)return a[k]={mode:p.mode,z0:p.box[2],z1:p.box[5],y0:p.box[1],y1:p.box[4],ly:p.ly};
  const b=p.box;if(b[4]<LOW)return a[k]=null;
  const g=Kit.geometry(f,p.id,Math.min(1,p.lods.length-1));if(!g)return a[k]=null;
  const P=g.attributes.position.array,I=g.index.array,x0=b[0]-.05,z0=b[2]-.05,w=Math.ceil((b[3]-b[0]+.1)/CELL)+1,h=Math.ceil((b[5]-b[2]+.1)/CELL)+1,m=new Uint8Array(w*h);let n=0;
  const dot=(x,y,z)=>{if(y<LOW||y>HIGH)return;const q=Math.floor((z-z0)/CELL)*w+Math.floor((x-x0)/CELL);if(q>=0&&q<m.length&&!m[q]){m[q]=1;n++;}};
  for(let t=0;t<I.length;t+=3){const A=I[t]*3,B=I[t+1]*3,C=I[t+2]*3,ya=P[A+1],yb=P[B+1],yc=P[C+1];if(Math.max(ya,yb,yc)<LOW||Math.min(ya,yb,yc)>HIGH)continue;
    const e=Math.max(Math.hypot(P[B]-P[A],yb-ya,P[B+2]-P[A+2]),Math.hypot(P[C]-P[A],yc-ya,P[C+2]-P[A+2]),Math.hypot(P[C]-P[B],yc-yb,P[C+2]-P[B+2])),s=Math.min(60,Math.max(1,Math.ceil(e/.1)));
    for(let i=0;i<=s;i++)for(let j=0;j<=s-i;j++){const u=i/s,v=j/s,c=1-u-v;dot(P[A]*c+P[B]*u+P[C]*v,ya*c+yb*u+yc*v,P[A+2]*c+P[B+2]*u+P[C+2]*v);}}
  g.dispose();return a[k]=n?{mode:0,x0,z0,w,h,m}:null;
}
/* 부품 하나가 (x,z), 발 높이 y, 반지름 r 인 사람과 겹치나 */
function part(f,i,x,y,z,r){
  const s=shape(f,f.part[i]);if(!s)return false;const a=i*12,W=f.rows,qx=-W[a+4],qy=-W[a+5],qz=-W[a+6],qw=Math.sqrt(Math.max(0,1-qx*qx-qy*qy-qz*qz)),vx=x-W[a],vy=y+(LOW+HIGH)/2-W[a+1],vz=z-W[a+2];
  const cx=qy*vz-qz*vy+qw*vx,cy=qz*vx-qx*vz+qw*vy,cz=qx*vy-qy*vx+qw*vz,X=vx+2*(qy*cz-qz*cy),Y=vy+2*(qz*cx-qx*cz),Z=vz+2*(qx*cy-qy*cx),H=(HIGH-LOW)/2,sx=W[a+8],sy=W[a+9],sz=W[a+10];
  if(s.mode){let z0,z1,y0,y1;
    if(s.mode===1){z0=s.z0*sz;z1=s.z1*sz;y0=s.y0*sy;y1=s.y1*sy;}
    else{const v=s.mode===2&&sz<0?-sz:1;y0=Math.min(0,sy)+s.ly[0]*v;y1=Math.max(0,sy)+s.ly[1]*v;if(s.mode===3){z0=-sz/2;z1=sz/2;}else{const q=Math.abs(sz);z0=s.z0*q;z1=s.z1*q;}}
    if(Y+H<y0||Y-H>y1)return false;const dx=Math.max(0,Math.abs(X)-Math.abs(sx)/2),dz=Z<z0?z0-Z:Z>z1?Z-z1:0;return dx*dx+dz*dz<r*r;}
  if(Math.abs(Y-(LOW+HIGH)/2*sy)>H+.5)return false;// 다른 층에 있는 것
  const ux=X/sx-s.x0,uz=Z/sz-s.z0,q=r/Math.min(Math.abs(sx),Math.abs(sz)),i0=Math.max(0,Math.floor((ux-q)/CELL)),i1=Math.min(s.w-1,Math.floor((ux+q)/CELL)),j0=Math.max(0,Math.floor((uz-q)/CELL)),j1=Math.min(s.h-1,Math.floor((uz+q)/CELL));
  for(let j=j0;j<=j1;j++)for(let n=i0;n<=i1;n++)if(s.m[j*s.w+n]){const dx=(n+.5)*CELL-ux,dz=(j+.5)*CELL-uz;if(dx*dx+dz*dz<=q*q)return true;}
  return false;
}
/* ───────── 선으로 적은 담과 철망 ───────── */
const grid=new Map();let seen=0;const GC=16;
function index(){for(;seen<LINES.length;seen++){const l=LINES[seen],n=Math.max(1,Math.ceil(Math.hypot(l[2]-l[0],l[3]-l[1])/8));let last="";
  for(let i=0;i<=n;i++){const k=Math.floor((l[0]+(l[2]-l[0])*i/n)/GC)+","+Math.floor((l[1]+(l[3]-l[1])*i/n)/GC);if(k!==last){last=k;const c=grid.get(k);if(!c)grid.set(k,[l]);else if(c[c.length-1]!==l)c.push(l);}}}}
const ground=(x,z)=>window.__g.standingHeight(x,z);
function line(l,x,z,r){const dx=l[2]-l[0],dz=l[3]-l[1],t=Math.max(0,Math.min(1,((x-l[0])*dx+(z-l[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(l[0]+dx*t-x,l[1]+dz*t-z)<r+(l[6]||.05);}

/* ───────── 가까운 것 뽑기 ───────── */
let near=[],nx=1e9,nz=1e9,nt=0;
function gather(x,z){
  near=[];nx=x;nz=z;nt=now();
  for(const f of Object.values(window.Kit?.families||{})){if(!f.cells||!f.rows||!FAM.test(f.name))continue;
    for(let a=Math.floor((x-REACH-4)/40);a<=Math.floor((x+REACH+4)/40);a++)for(let b=Math.floor((z-REACH-4)/40);b<=Math.floor((z+REACH+4)/40);b++){const c=f.cells.get(a*8192+b);if(!c)continue;
      for(const i of c.ids){if(!f.on[i])continue;const q=i*4,d=Math.hypot(f.ball[q]-x,f.ball[q+2]-z);if(d<f.ball[q+3]+REACH&&shape(f,f.part[i]))near.push({f,i,k:f.name+i});}}}
  index();const rail=window.KitRail,own=!!rail&&!rail.off&&!rail.failed,got=new Set();
  for(let a=Math.floor((x-REACH)/GC);a<=Math.floor((x+REACH)/GC);a++)for(let b=Math.floor((z-REACH)/GC);b<=Math.floor((z+REACH)/GC);b++)for(const l of grid.get(a+","+b)||[])if(!got.has(l)&&!(l[5]&&own)){got.add(l);near.push({l,k:l});}
  for(const t of window.Trees?.near?.(x,z,REACH)||[])if(t.h>2)near.push({x:t.x,z:t.z,y:t.y,r:Math.max(.12,Math.min(.42,.07+t.h*.018)),k:"t"+t.x.toFixed(1)+","+t.z.toFixed(1)});
}
/* 차는 움직이므로 매번 읽는다 */
const cars=[];
function wheels(x,z){cars.length=0;const add=(c,x,z,y,yaw,len,wid)=>cars.push({c,k:c,x,z,y,s:Math.sin(yaw),q:Math.cos(yaw),l:len/2-.06,w:wid/2-.04});
  if(window.CampusCars)for(const c of CampusCars.candidates(x,z,9)){if(c.held)continue;const s=window.FleetSpecs?.[c.model]||{};add(c,c.x,c.z,c.y,c.ry,s.len||4.5,s.wid||1.8);}
  for(const b of window.__g.buses||[])if(!b.taken&&b.mesh?.visible&&Math.hypot(b.x-x,b.z-z)<13)add(b,b.x,b.z,b.mesh.position.y,b.mesh.rotation.y,10.6,2.5);}
function touch(o,x,y,z,r){
  if(o.c){if(Math.abs(o.y-y)>2.2)return false;const dx=x-o.x,dz=z-o.z,a=Math.max(0,Math.abs(dx*o.s+dz*o.q)-o.l),b=Math.max(0,Math.abs(dx*o.q-dz*o.s)-o.w);return a*a+b*b<r*r;}
  if(o.f)return o.f.on[o.i]&&part(o.f,o.i,x,y,z,r);
  if(o.l)return line(o.l,x,z,r)&&(o.l[7]!=null?y+LOW<o.l[7]:y<ground(o.l[0],o.l[1])/2+ground(o.l[2],o.l[3])/2+o.l[4]-LOW+.6);/* 옹벽은 위쪽에서는 턱이 낮으므로 윗면 높이로 본다 */
  return Math.abs(o.y-y)<3&&Math.hypot(x-o.x,z-o.z)<r+o.r;
}
const pass=new Set();
function hit(x,y,z,r){for(const o of near)if(!pass.has(o.k)&&touch(o,x,y,z,r))return o;for(const o of cars)if(!pass.has(o.k)&&touch(o,x,y,z,r))return o;return null;}
function ready(x,y,z,r){if(Math.hypot(x-nx,z-nz)>3||now()-nt>600)gather(x,z);wheels(x,z);pass.clear();for(const L of [near,cars])for(const o of L)if(touch(o,x,y,z,r))pass.add(o.k);}
API.hit=(x,z,y=ground(x,z),r=R)=>{if(Math.hypot(x-nx,z-nz)>3||now()-nt>600)gather(x,z);wheels(x,z);pass.clear();return hit(x,y,z,r);};

/* ───────── 걷기: 이번 프레임에 간 길을 잘게 되짚어 막히면 옆으로 미끄러뜨린다 ───────── */
const TURN=[.26,-.26,.52,-.52,.79,-.79,1.05,-1.05,1.31,-1.31];let last=null,ghost=0,stuck=0,side=1;
/* 기둥이나 벤치에 정면으로 부딪혔을 때: 옆으로 1.1m 안에서 앞이 트이면 그쪽으로 비켜 선다. 긴 담에서는 그대로 선다 */
function dodge(G,x,y,z,sx,sz){const l=Math.hypot(sx,sz),ux=sx/l,uz=sz/l;
  for(const o of [.35,.7,1.1])for(const k of [side,-side]){const px=-uz*k,pz=ux*k;if(hit(x+px*o+ux*.35,y,z+pz*o+uz*.35,R)||hit(x+px*o,y,z+pz*o,R))continue;
    const u=px*l*.6,v=pz*l*.6;if(hit(x+u,y,z+v,R)||G.buildingAt(x+u,z+v,0)||!G.walkable(x+u,z+v))continue;side=k;return [u,v];}
  return false;}
API.step=()=>{
  const G=window.__g,P=G?.P;if(!P)return;const free=window.Move?.free;
  if(P.inside||P.riding||P.contactActive||free?.on||window.Vehicles?.riding?.()||window.Taxi?.riding?.()||window.AirRides?.riding?.()||window.Yeongeon?.active||window.Rooms?.isOpen?.()){last=null;return;}
  if(!last){last=[P.x,P.z];return;}
  let [x,z]=last;const dx=P.x-x,dz=P.z-z,len=Math.hypot(dx,dz);if(len<1e-5)return;if(len>6||now()<ghost){last=[P.x,P.z];return;}
  const y=Math.abs(P.obj.position.x-x)<6&&Math.abs(P.obj.position.z-z)<6?P.obj.position.y:ground(x,z);
  ready(x,y,z,R);if(near.length||cars.length){
    const n=Math.ceil(len/.12),sx=dx/n,sz=dz/n;let bumped=false,stop=false;
    for(let i=0;i<n;i++){if(!hit(x+sx,y,z+sz,R)){x+=sx;z+=sz;continue;}
      bumped=true;let ok=false;for(const t of TURN){const a=t*side,c=Math.cos(a),s=Math.sin(a),k=c,u=(sx*c-sz*s)*k,v=(sx*s+sz*c)*k;if(hit(x+u,y,z+v,R)||G.buildingAt(x+u,z+v,0)||!G.walkable(x+u,z+v))continue;if(t<0)side=-side;x+=u;z+=v;ok=true;break;}
      if(!ok&&(ok=dodge(G,x,y,z,sx,sz))){x+=ok[0];z+=ok[1];}
      if(!ok){stop=true;break;}}
    if(bumped){ST[stop?"blocked":"slid"]++;const gone=((x-last[0])*dx+(z-last[1])*dz)/len;P.x=x;P.z=z;
      // 길 찾아 걷는 중: 나아가지 못하면 잠깐 통과시킨다(길 자료와 시설이 어긋난 곳에서 영영 멈추지 않게)
      if(P.mt&&gone<len*.35){if(!stuck)stuck=now();else if(now()-stuck>700){ghost=now()+1300;stuck=0;ST.ghost++;}}else stuck=0;}
    else stuck=0;}
  last=[P.x,P.z];
};
/* 운전하는 차의 앞(또는 뒤) 모서리가 지나간 자리. 겹친 채 시작했으면 막지 않는다 */
API.sweep=(x0,z0,x1,z1,y)=>{const L=Math.hypot(x1-x0,z1-z0);if(L<1e-4)return false;if(Math.hypot(x0-nx,z0-nz)>3||now()-nt>600)gather(x0,z0);if(!near.length)return false;
  cars.length=0;pass.clear();for(const o of near)if(touch(o,x0,y,z0,.05))pass.add(o.k);const n=Math.ceil(L/.1);for(let i=1;i<=n;i++)if(hit(x0+(x1-x0)*i/n,y,z0+(z1-z0)*i/n,.05))return true;return false;};
})();
