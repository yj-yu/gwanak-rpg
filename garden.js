/* garden.js — 관악산공원 야외식물원과 호수공원 연못 (2026-11-29, 식물원 스레드)
   사용자: "학교옆 공터, 관악산공원 야외식물원 나무랑 식물 연못으로 채워줘"
   자리(OSM, campus.json 원점 [126.951, 37.462] 기준 게임 좌표):
   - 야외식물원: OSM garden "관악산야외식물원" 면(x -311~-187, z -214~199). 정문 서쪽 진입로를 따라 내려오는 울타리(gate-fence.js)가
     끝나는 공식 길(OSM 689/690, z≈-224)이 식물원 북쪽 입구다. 안쪽 OSM 길(686 서쪽 길, 688 동쪽 길, 671 가운데 흙길, 672~693 작은 길)을 그대로 쓴다.
   - 호수공원: OSM 물 면(x -345~-303, z 355~442). 관악구 소개(1997년 3월 개장, 6,406㎡, 수면 2,485㎡, 정자, 분수, 수변무대, 나무다리, 인공섬)와
     사진(둥근 섬 화단, 물 위 데크에 육각 기와 정자, 석축 호안, 철제 난간, 버드나무와 소나무)을 따름. 정자 이름 자하정.
   구성:
   - 지형: 본문 start() 전에 campus.json 높이 격자에서 연못 면에 닿는 칸 꼭짓점만 한 단으로 낮춘다(비탈에 걸친 연못이 땅에 잠기지 않게).
   - 식물원: 서쪽 길은 나무 데크(판자, 테두리, 기둥, 로프 난간), 나머지는 흙길. 길가 화단은 낮은 로프 울타리와 돌 경계.
     구역 여섯(입구 꽃밭, 단풍나무원, 약용식물원, 습지원과 작은 연못, 수국 철쭉원, 야생화원)마다 나무, 관목, 꽃 색이 다르고 안내 말뚝을 세운다.
     입구에는 파란 아치 안내판(식물원 지도를 실제 길 모양으로 그림), 나무 퍼걸러, 사각 정자, 벤치.
   - 연못: 석축(두 단 쌓기, 갓돌), 철제 난간, 둥근 섬(돌 테두리 화단, 작은 소나무), 육각 정자(돌 기초, 붉은 기둥, 난간, 기와 지붕, 추녀, 절병통, 현판)와 물 위 데크, 버드나무, 소나무.
   - 그리기 호출 6: 소품(정점색 + 글자 아틀라스), 수면(반사), 활엽수, 소나무, 버드나무, 관목과 꽃(인스턴스). 카메라가 멀면 통째로 숨김.
     휴대폰, 품질 '낮음'은 관목 수를 줄이고 도형을 낮은 세분으로, 나무 그림자 끔.
   ?garden=0 끄기. API: window.Garden = {ready, off, stats, root, lake, inside(x,z,pad), paths} */
(function(){
"use strict";
const QS=new URLSearchParams(location.search);
const API=window.Garden={ready:false,off:QS.get("garden")==="0",stats:{},paths:[]};
if(API.off)return;
const GP=[[-253.3,-186.4],[-257.2,-149.2],[-261.0,-131.5],[-273.5,-115.3],[-288.8,-88.6],[-300.2,-65.0],[-304.8,-39.3],[-308.1,5.0],[-311.1,54.7],[-308.5,83.0],[-297.0,111.4],[-288.2,136.3],[-278.3,164.0],[-277.3,176.7],[-281.0,185.5],[-280.3,199.3],[-248.7,164.9],[-214.9,119.9],[-191.3,84.8],[-186.8,44.1],[-194.1,-1.1],[-204.0,-52.7],[-216.1,-99.4],[-223.3,-116.8],[-235.1,-136.9],[-249.5,-214.4]];
const LAKE_OSM=[[-338.3,355.3],[-341.5,366.8],[-344.8,379.0],[-331.2,442.4],[-303.1,438.6],[-309.5,404.8],[-316.2,381.5],[-319.8,372.2],[-328.9,357.3],[-332.5,355.1]];
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
function chaikin(P,n){let A=P;for(let k=0;k<n;k++){const B=[];for(let i=0;i<A.length;i++){const a=A[i],b=A[(i+1)%A.length];B.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75]);}A=B;}return A;}
const LAKE=chaikin(LAKE_OSM,3);API.lake=LAKE;

/* ───────── 1) 지형: 연못 자리 낮추기 (본문 start() 전) ───────── */
function dig(DD){if(!DD||!DD.hm||!DD.bounds||DD.__gardenDig)return false;DD.__gardenDig=1;
  const [X0,Z0,X1,Z1]=DD.bounds,GN=DD.hm.n,HV=DD.hm.v,CW=(X1-X0)/(GN-1),CH=(Z1-Z0)/(GN-1);
  // 연못 면에 닿는 칸: 칸 안에 연못 둘레 점이 있거나 칸 모서리가 연못 안
  const cells=new Set();const dense=[];for(let i=0;i<LAKE.length;i++){const a=LAKE[i],b=LAKE[(i+1)%LAKE.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.5);for(let k=0;k<n;k++)dense.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
  for(const p of dense)cells.add(Math.floor((p[1]-Z0)/CH)*GN+Math.floor((p[0]-X0)/CW));
  let bx0=1e9,bz0=1e9,bx1=-1e9,bz1=-1e9;for(const p of LAKE){bx0=Math.min(bx0,p[0]);bx1=Math.max(bx1,p[0]);bz0=Math.min(bz0,p[1]);bz1=Math.max(bz1,p[1]);}
  for(let r=Math.floor((bz0-Z0)/CH);r<=Math.ceil((bz1-Z0)/CH);r++)for(let c=Math.floor((bx0-X0)/CW);c<=Math.ceil((bx1-X0)/CW);c++){
    const cx=X0+(c+0.5)*CW,cz=Z0+(r+0.5)*CH;if(pip(cx,cz,LAKE)||pip(X0+c*CW,Z0+r*CH,LAKE)||pip(X0+(c+1)*CW,Z0+r*CH,LAKE)||pip(X0+c*CW,Z0+(r+1)*CH,LAKE)||pip(X0+(c+1)*CW,Z0+(r+1)*CH,LAKE))cells.add(r*GN+c);}
  const verts=new Set();for(const k of cells){const r=Math.floor(k/GN),c=k%GN;if(r<1||c<1||r>GN-3||c>GN-3)continue;verts.add(r*GN+c);verts.add(r*GN+c+1);verts.add((r+1)*GN+c);verts.add((r+1)*GN+c+1);}
  let L=1e9;for(const i of verts)L=Math.min(L,HV[i]);L=Math.round(L*10)/10;let maxCh=0;
  for(const i of verts){maxCh=Math.max(maxCh,HV[i]-L);HV[i]=L;}
  API.stats.dig={level:L,verts:verts.size,maxChange:Math.round(maxCh*10)/10};return true;}
function tryDig(){try{if(window.__g)return;const DD=(typeof D!=="undefined")?D:null;if(DD&&dig(DD))console.log("[GARDEN] dig",JSON.stringify(API.stats.dig));}catch(e){}}
if(window.fetch){const of=window.fetch;window.fetch=function(u){try{const s=typeof u==="string"?u:(u&&u.url)||"";if(/photos\.json|courses\.json/.test(s))tryDig();}catch(e){}return of.apply(this,arguments);};}
tryDig();

/* ───────── 2) 짓기 ───────── */
const t0=performance.now();
function boot(){const G=window.__g,T=window.THREE,K=window.NatureKit,el=performance.now()-t0;
  if(!G||!G.scene||!G.camera||!G.D||!T||!K)return setTimeout(boot,400);
  if(!(window.Roads&&(Roads.ready||Roads.off))&&el<40000)return setTimeout(boot,400);
  if(!(window.ASSETS&&ASSETS.ready)&&el<45000)return setTimeout(boot,400);
  const work=build(G,T,K);
  let cpu=0;
  function advance(deadline){
    const start=performance.now();
    try{
      let part;do{part=work.next();}while(!part.done&&performance.now()<deadline);
      cpu+=performance.now()-start;
      if(part.done){API.stats.ms=Math.round(cpu);API.ready=true;console.log("[GARDEN]",JSON.stringify(API.stats));}
      return part.done;
    }catch(e){console.warn("[GARDEN]",e);API.error=String(e&&e.stack||e);API.ready=true;return true;}
  }
  if(window.BuildQueue?.slices)BuildQueue.slices("GARDEN",advance);
  else advance(Infinity);
}
setTimeout(boot,900);

// Paths, railings and signs share one merged mesh. Fixed-size pages avoid
// growing and copying five large JS arrays while the player is moving.
function propAttribute(width,ArrayType=Float32Array){
  const chunks=[],capacity=4096*width;
  return {chunks,length:0,page:null,offset:0,reserve(vertices){
    const size=vertices*width;
    if(!this.page||this.offset+size>this.page.length){
      if(this.page&&this.offset<this.page.length)chunks[chunks.length-1]=this.page.subarray(0,this.offset);
      this.page=new ArrayType(Math.max(capacity,size));chunks.push(this.page);this.offset=0;
    }
    const start=this.offset;this.offset+=size;this.length+=size;
    return start;
  },push(x,y,z){
    let i=this.reserve(1);const page=this.page;
    page[i++]=x;if(width>=2)page[i++]=y;if(width===3)page[i]=z;
  }};
}

// A custom sign or a pavilion roof may still emit loose triangles.
// Fill in their sequential indices before each indexed part, in draw order.
function propBuffer(){
  let next=0;
  // Only the separate plant instances use leaf weights.
  return {p:propAttribute(3),n:propAttribute(3),c:propAttribute(3),u:propAttribute(2),
    i:propAttribute(1,Uint32Array),
    faces(indices,count){
      const start=this.p.length/3;
      let i=this.i.reserve(start-next+indices.length);
      const dest=this.i.page;
      while(next<start)dest[i++]=next++;
      for(let k=0;k<indices.length;k++)dest[i++]=start+indices[k];
      next=start+count;
    }};
}

function* propsGeometry(T,buffer,geometry){
  buffer.faces([],0);
  const IndexType=buffer.p.length/3<65536?Uint16Array:Uint32Array;
  for(const [key,name,width] of [["p","position",3],["n","normal",3],["c","color",3],["u","uv",2],["i","index",1]]){
    // Match MemDiet.squeeze while each 4K page is still available.
    const source=buffer[key],pack=window.MemDiet?.packGeometry;
    const normal=pack&&key==="n",color=pack&&key==="c";
    const Type=key==="i"?IndexType:normal?Int8Array:Float32Array;
    const attribute=color?new T.Float16BufferAttribute(source.length,width):
      new T.BufferAttribute(new Type(source.length),width,!!normal);
    const data=attribute.array;
    let offset=0;
    for(let i=0;i<source.chunks.length;i++){
      const chunk=source.chunks[i],count=Math.min(chunk.length,data.length-offset);
      if(normal)for(let j=0;j<count;j++)data[offset+j]=Math.round(Math.max(-1,Math.min(1,chunk[j]))*127);
      else if(color)for(let j=0;j<count;j++)data[offset+j]=T.DataUtils.toHalfFloat(chunk[j]);
      else data.set(chunk.subarray(0,count),offset);
      offset+=count;source.chunks[i]=null;
      yield;
    }
    if(key==="i")geometry.setIndex(attribute);else geometry.setAttribute(name,attribute);
    buffer[key]=null;
  }
  const positions=geometry.attributes.position,box=new T.Box3(),point=new T.Vector3(),sphere=new T.Sphere();
  for(let i=0;i<positions.count;i++){if((i&8191)===0)yield;box.expandByPoint(point.fromBufferAttribute(positions,i));}
  box.getCenter(sphere.center);
  let radius2=0;
  for(let i=0;i<positions.count;i++){if((i&8191)===0)yield;radius2=Math.max(radius2,sphere.center.distanceToSquared(point.fromBufferAttribute(positions,i)));}
  sphere.radius=Math.sqrt(radius2);
  geometry.boundingSphere=sphere;
}

function* build(G,T,K){
const R=(window.Roads&&Roads.ready&&!Roads.off)?Roads:null;
const gH=(R&&R.groundHeight)?R.groundHeight:G.hAt;
const LOW=K.LOW,DET=LOW?0:1;
const rr=K.rng(20261129);
const bld=(x,z,p)=>!!(G.buildingAt&&G.buildingAt(x,z,p||0));
const paved=(x,z)=>!!R&&(R.isRoad(x,z)||R.isSidewalk(x,z)||R.isCrosswalk(x,z));
const inGP=(x,z)=>pip(x,z,GP);
const atlas=K.atlas(1024,1024);
const P=propBuffer();
const W=K.Buf();// 수면
const add=K.add,box=K.box,rod=K.rod,quad=K.quad;
const M4=new T.Matrix4();
// 인스턴스 목록
const TREES=[],PINES=[],WILLOWS=[],PLANTS=[];
const CC=new T.Color();
const colArr=c=>[c.r,c.g,c.b];

/* 2-1) 식물원 길: 면 안(+3m)에 점이 있는 보행로 */
function paddedPolygon(points){
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  const xmin=Math.min(...xs),xmax=Math.max(...xs),zmin=Math.min(...zs),zmax=Math.max(...zs);
  return (x,z,pad)=>{
    // The interior is always included, even when the caller supplies a negative margin.
    const reach=Math.max(0,pad);
    if(x<xmin-reach||x>xmax+reach||z<zmin-reach||z>zmax+reach)return false;
    return pip(x,z,points)||(pad>0&&K.polyDist(x,z,points)<pad);
  };
}
const near=paddedPolygon(GP),nearLake=paddedPolygon(LAKE);
const ways=[];for(const [ri,r] of (G.D.r||[]).entries()){if((ri&63)===0)yield;if(!r.p||r.p.length<2||!/footway|path|steps/.test(r.t))continue;if(!r.p.some(p=>near(p[0],p[1],0.5)))continue;
  // 면 밖으로 길게 나간 부분은 잘라 냄
  let run=[];const runs=[];for(const p of r.p){if(near(p[0],p[1],3)){run.push([p[0],p[1]]);}else{if(run.length>1)runs.push(run);run=[];}}if(run.length>1)runs.push(run);
  for(const q of runs){const L=q.reduce((s,p,i)=>i?s+Math.hypot(p[0]-q[i-1][0],p[1]-q[i-1][1]):0,0);if(L>3)ways.push({p:q,t:r.t,deck:Math.hypot(r.p[0][0]+245,r.p[0][1]+145)<1.5&&r.p.length>10,len:L});}}
API.paths=ways.map(w=>w.p);
const HALF=w=>w.deck?1.15:(w.t==="path"?1.35:1.05);
// Every placement test looks at most 8.5 m beyond a path edge.
const pathEdges=ways.map(w=>{
  const xs=w.p.map(p=>p[0]),zs=w.p.map(p=>p[1]),half=HALF(w),reach=8.5+half;
  const segments=w.p.slice(1).map((b,i)=>{
    const a=w.p[i],dx=b[0]-a[0],dz=b[1]-a[1];
    return {x:a[0],z:a[1],dx,dz,lenSq:dx*dx+dz*dz||1e-9};
  });
  return {half,segments,xmin:Math.min(...xs)-reach,zmin:Math.min(...zs)-reach,
    xmax:Math.max(...xs)+reach,zmax:Math.max(...zs)+reach};
});
const pathDist=(x,z,skip)=>{let m=Infinity;
  for(let i=0;i<pathEdges.length;i++){
    const path=pathEdges[i];
    if(i===skip||x<path.xmin||x>path.xmax||z<path.zmin||z>path.zmax)continue;
    let nearest=Infinity;
    for(let j=0;j<path.segments.length;j++){
      const edge=path.segments[j],ax=x-edge.x,az=z-edge.z;
      const t=Math.max(0,Math.min(1,(ax*edge.dx+az*edge.dz)/edge.lenSq));
      const rx=ax-edge.dx*t,rz=az-edge.dz*t;
      if(Math.abs(rx)<=nearest&&Math.abs(rz)<=nearest)nearest=Math.min(nearest,Math.hypot(rx,rz));
    }
    m=Math.min(m,nearest-path.half);
  }
  return m;
};
const lakeDist=(x,z)=>pip(x,z,LAKE)?-K.polyDist(x,z,LAKE):K.polyDist(x,z,LAKE);

/* 2-1b) 도림천 상류 물줄기(연못 북쪽 끝 → 식물원 북쪽 입구): 골짜기 바닥을 따라. 물과 다리는 trails.js 가 그린다(?trails=0 이면 자리만 비움) */
const S1G=[[-334,350],[-326,300],[-314,255],[-300,212],[-268,160],[-246,100],[-234,30],[-229,-50],[-233,-120],[-243,-200]];
const S1=yield* K.traceStreamSteps(S1G,{gH,maxOff:14,minOff:0,step:4,flip:0,cost:(x,z)=>(bld(x,z,3)||paved(x,z)||pip(x,z,LAKE)?60:0)+(pathDist(x,z)<1.4?3:0)});
API.stream=S1;const SH=K.segHash([S1],8);const sDist=(x,z)=>SH.dist(x,z);

/* 2-2) 흙길 리본 + 데크 */
const DIRT=[0.79,0.69,0.53],DIRT2=[0.70,0.60,0.45];
for(const [wi,w] of ways.entries()){const S=K.resample(w.p,1.2);if(S.length<2)continue;const h=HALF(w);
  if(!w.deck){const lift=0.05+wi*0.003;for(let i=0;i<S.length-1;i++){if((i&31)===0)yield;const a=S[i],b=S[i+1];const nax=-a.tz,naz=a.tx,nbx=-b.tz,nbz=b.tx;
      const ja=1+0.12*Math.sin(a.s*0.7+wi),jb=1+0.12*Math.sin(b.s*0.7+wi);
      const A=[a.x+nax*h*ja,0,a.z+naz*h*ja],B=[a.x-nax*h*ja,0,a.z-naz*h*ja],C=[b.x-nbx*h*jb,0,b.z-nbz*h*jb],Dd=[b.x+nbx*h*jb,0,b.z+nbz*h*jb];for(const q of [A,B,C,Dd])q[1]=gH(q[0],q[2])+lift;
      const k=0.94+0.1*Math.sin(a.s*1.9+wi*3)*Math.sin(a.s*0.37),c1=DIRT.map(v=>v*k),c2=DIRT2.map(v=>v*k);quad(P,B,A,Dd,C,[c2,c1,c1,c2]);}
    continue;}
  // 데크: 가운데 높이를 부드럽게, 땅에서 0.3m 띄움
  const Y=S.map(s=>gH(s.x,s.z));const Ys=Y.map((_,i)=>{let s=0,n=0;for(let k=-3;k<=3;k++){const v=Y[i+k];if(v!=null){s+=v;n++;}}return s/n+0.32;});
  for(let i=0;i<S.length-1;i++){if((i&15)===0)yield;const a=S[i],b=S[i+1],L=Math.hypot(b.x-a.x,b.z-a.z);const nb=Math.max(1,Math.round(L/0.3));
    for(let k=0;k<nb;k++){const t0_=k/nb,t1=(k+0.86)/nb;const px=(t)=>[a.x+(b.x-a.x)*t,Ys[i]+(Ys[i+1]-Ys[i])*t,a.z+(b.z-a.z)*t];const p0=px(t0_),p1=px(t1);const nx=-a.tz,nz=a.tx;
      const shade_=0.86+0.14*((i*7+k*13)%5)/4;const c=[0.62*shade_,0.47*shade_,0.33*shade_];
      quad(P,[p0[0]-nx*h,p0[1],p0[2]-nz*h],[p0[0]+nx*h,p0[1],p0[2]+nz*h],[p1[0]+nx*h,p1[1],p1[2]+nz*h],[p1[0]-nx*h,p1[1],p1[2]-nz*h],c);}
    // 테두리 판(옆면)과 아래 틈 그늘
    for(const sd of [1,-1]){const nx=-a.tz*sd,nz=a.tx*sd,nbx=-b.tz*sd,nbz=b.tx*sd;
      quad(P,[a.x+nx*h,Ys[i]-0.22,a.z+nz*h],[b.x+nbx*h,Ys[i+1]-0.22,b.z+nbz*h],[b.x+nbx*h,Ys[i+1]+0.02,b.z+nbz*h],[a.x+nx*h,Ys[i]+0.02,a.z+nz*h],[0.45,0.33,0.22],null);}
    quad(P,[a.x-a.tz*h,Ys[i]-0.22,a.z+a.tx*h],[a.x+a.tz*h,Ys[i]-0.22,a.z-a.tx*h],[b.x+b.tz*h,Ys[i+1]-0.22,b.z-b.tx*h],[b.x-b.tz*h,Ys[i+1]-0.22,b.z+b.tx*h],[0.18,0.15,0.12]);}
  // 기둥 + 로프 난간(한쪽, 화단 쪽): 2.4m 마다
  let last=-9,prevTop=null;for(let i=0;i<S.length;i++){if(i%4===0)yield;const s=S[i];if(s.s-last<2.4)continue;last=s.s;const sd=1,nx=-s.tz*sd,nz=s.tx*sd;const x=s.x+nx*(h-0.08),z=s.z+nz*(h-0.08),y=Ys[i];
    box(P,x,y+0.38,z,0.1,0.8,0.1,Math.atan2(-s.tz,s.tx),"#7a5a3c");rod(P,[s.x,gH(s.x,s.z)-0.2,s.z],[s.x,y-0.2,s.z],0.07,"#4e3b2a");
    const top=[x,y+0.72,z];if(prevTop&&Math.hypot(top[0]-prevTop[0],top[2]-prevTop[2])<4)rod(P,prevTop,top,0.018,"#d9d2c0");prevTop=top;}
  w.Ys=Ys;w.S=S;}

/* 2-3) 로프 울타리: 흙길 양옆, 다른 길과 만나는 곳은 비움 */
const FEN=[];
for(const [wi,w] of ways.entries()){if(w.deck||w.len<12)continue;const S=K.resample(w.p,2.5),h=HALF(w)+0.45;
  for(const sd of [1,-1]){let prev=null;for(const [i,s] of S.entries()){if(i%4===0)yield;const x=s.x-s.tz*h*sd,z=s.z+s.tx*h*sd;const ok=inGP(x,z)&&!paved(x,z)&&!bld(x,z,0.5)&&sDist(x,z)>1.8&&pathDist(x,z,wi)>=1.6;
      if(!ok){prev=null;continue;}const y=gH(x,z);box(P,x,y+0.3,z,0.07,0.65,0.07,0,"#8a6a48");const top=[x,y+0.55,z];
      if(prev&&Math.hypot(prev[0]-x,prev[2]-z)<3.2){const mid=[(prev[0]+x)/2,(prev[1]+top[1])/2-0.06,(prev[2]+z)/2];rod(P,prev,mid,0.014,"#e4ddcc");rod(P,mid,top,0.014,"#e4ddcc");(window.SolidLines||=[]).push([prev[0],prev[2],x,z,.6]);}prev=top;FEN.push([x,z]);}}}

/* 2-4) 구역 */
const ZONES=[
  {id:"entry",z0:-230,z1:-150,ko:"입구 꽃밭",en:"Entrance flowerbed",trees:["zelkova","ginkgo","cherry"],tp:0.35,flowers:["#f2c94c","#e85d75","#ffffff","#a46be0","#ff8a3d"],fl:0.75,stone:false},
  {id:"maple",z0:-150,z1:-60,ko:"단풍나무원",en:"Maple garden",trees:["maple","redmaple","maple","zelkova"],tp:0.6,flowers:["#3f6b35","#4d7a3a","#e9d16a"],fl:0.3,stone:true},
  {id:"herb",z0:-60,z1:20,ko:"약용식물원",en:"Medicinal plants",trees:["oak","zelkova","ginkgo"],tp:0.35,flowers:["#c8a2e8","#ffffff","#f4e285","#9bc46b"],fl:0.55,stone:false},
  {id:"wet",z0:20,z1:90,ko:"습지원",en:"Wetland garden",trees:["willow","zelkova","oak"],tp:0.35,flowers:["#7b5bd6","#5a7fd8","#ffffff","#7fb069"],fl:0.45,stone:true},
  {id:"hydr",z0:90,z1:150,ko:"수국 철쭉원",en:"Hydrangea and azalea garden",trees:["cherry","zelkova","maple"],tp:0.4,flowers:["#7aa6e8","#b9c9f2","#ffffff","#d64f8a","#c85a9a"],fl:0.8,stone:true},
  {id:"wild",z0:150,z1:210,ko:"야생화원",en:"Wildflower garden",trees:["oak","zelkova","pine"],tp:0.4,flowers:["#f6d743","#ffffff","#ee8d4b","#b57edc"],fl:0.6,stone:false}];
const zoneAt=z=>ZONES.find(Z=>z>=Z.z0&&z<Z.z1)||ZONES[ZONES.length-1];

/* 2-5) 작은 연못(습지원): 길에서 6m 넘게, 면 안쪽 4m, 땅이 가장 평평한 곳 */
let POND=null;{let best=null;for(let z=24;z<86;z+=3){yield;for(let x=-300;x<-190;x+=3){if(!inGP(x,z)||K.polyDist(x,z,GP)<6||pathDist(x,z)<6.5||sDist(x,z)<8||bld(x,z,6)||paved(x,z))continue;
    let lo=1e9,hi=-1e9;for(let a=0;a<12;a++){const ang=a/12*Math.PI*2;for(const k of [0.5,1]){const y=gH(x+Math.cos(ang)*5*k,z+Math.sin(ang)*3.6*k);lo=Math.min(lo,y);hi=Math.max(hi,y);}}
    const sc=hi-lo;if(!best||sc<best[2])best=[x,z,sc];}}
  if(best&&best[2]<1.2){const [cx,cz]=best,rot=rr()*Math.PI,ring=[];for(let a=0;a<28;a++){const ang=a/28*Math.PI*2,k=1+0.16*Math.sin(ang*3+1.3)+0.08*Math.sin(ang*5);const lx=Math.cos(ang)*4.6*k,lz=Math.sin(ang)*3.2*k;ring.push([cx+lx*Math.cos(rot)-lz*Math.sin(rot),cz+lx*Math.sin(rot)+lz*Math.cos(rot)]);}
    let hi=-1e9;for(const p of ring)hi=Math.max(hi,gH(p[0],p[1]));for(let a=0;a<10;a++)hi=Math.max(hi,gH(cx+(rr()-.5)*5,cz+(rr()-.5)*3));
    POND={c:[cx,cz],ring,y:hi+0.05,flat:+best[2].toFixed(2)};}}
function waterPoly(ring,y){const c=ring.map(p=>new T.Vector2(p[0],p[1]));const tri=T.ShapeUtils.triangulateShape(c,[]);
  for(const t of tri){const a=ring[t[0]],b=ring[t[1]],c2=ring[t[2]];// 위를 보게
    const cr=(b[0]-a[0])*(c2[1]-a[1])-(b[1]-a[1])*(c2[0]-a[0]);const tri3=cr<0?[a,b,c2]:[a,c2,b];for(const q of tri3){W.p.push(q[0],y,q[1]);W.n.push(0,1,0);W.c.push(1,1,1);W.u.push(q[0],q[1]);W.l.push(0);}}}
const ROCKG=new T.IcosahedronGeometry(0.5,0),STONES=[];// 돌은 kit-nature.js 의 스캔 바위로 바꾼다. 못 받으면 이 다면체로 그린다
// Keep just the site for the detailed kit. The fallback mesh consumes each
// matrix and color once, in the same order as the stones around the water.
const stoneData=propAttribute(1),stoneRotation=new T.Euler(),stoneScale=new T.Vector3();
function rock(x,z,s,col,sink){
  const y=gH(x,z)-(sink??.12)*s,i=stoneData.reserve(19),page=stoneData.page;
  stoneRotation.set(rr()*.6,rr()*6.28,rr()*.6);
  stoneScale.set(s*(.9+rr()*.5),s*(.55+rr()*.3),s*(.8+rr()*.4));
  M4.makeRotationFromEuler(stoneRotation).scale(stoneScale).setPosition(x,y,z).toArray(page,i);
  CC.set(col||"#8d8a82").multiplyScalar(.85+rr()*.25).toArray(page,i+16);
  STONES.push({x,y,z,s});
}
if(POND){waterPoly(POND.ring,POND.y);const n=POND.ring.length;for(let i=0;i<n;i++){const a=POND.ring[i],b=POND.ring[(i+1)%n];for(let t=0;t<1;t+=0.5){const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;rock(x,z,0.75+rr()*0.35,"#8f8b80",0.05);}}
  // 물가 붓꽃, 갈대
  for(let i=0;i<n;i+=1){const p=POND.ring[i],dx=p[0]-POND.c[0],dz=p[1]-POND.c[1],l=Math.hypot(dx,dz);const o=1.0+rr()*1.4;const x=p[0]+dx/l*o,z=p[1]+dz/l*o;if(pathDist(x,z)<0.8)continue;
    PLANTS.push({x,z,s:[0.55,1.5+rr()*0.6,0.55],c:new T.Color(rr()<0.6?"#7b5bd6":"#e9e6d0"),r:rr()*6.28});}}

/* 2-6) 화단 식물, 돌 경계, 나무 */
const occupied=[];const free=(x,z,r)=>{for(const o of occupied)if(Math.abs(o[0]-x)<r+o[2]&&Math.abs(o[1]-z)<r+o[2]&&Math.hypot(o[0]-x,o[1]-z)<r+o[2])return false;return true;};
const pondD=(x,z)=>POND?Math.hypot((x-POND.c[0])/5.6,(z-POND.c[1])/4.2):9;
const STEP=LOW?2.4:2.05;
for(let z=-214;z<200;z+=STEP){yield;for(let x=-312;x<-186;x+=STEP){const px=x+(rr()-.5)*STEP*0.8,pz=z+(rr()-.5)*STEP*0.8;if(!inGP(px,pz)||K.polyDist(px,pz,GP)<0.8)continue;
  const pd=pathDist(px,pz);if(pd<0.75||pondD(px,pz)<1.25||sDist(px,pz)<2.1||paved(px,pz)||bld(px,pz,1))continue;const Z=zoneAt(pz);
  if(pd<8.5&&rr()<(pd<3.5?0.78:0.42)*(LOW?0.6:1)){const fl=rr()<Z.fl;const col=fl?Z.flowers[Math.floor(rr()*Z.flowers.length)]:["#3e6b33","#4a7a3c","#5d8a44"][Math.floor(rr()*3)];
    const s=0.75+rr()*0.7;PLANTS.push({x:px,z:pz,s:[s*(1+rr()*0.3),s*(0.7+rr()*0.5),s],c:new T.Color(col),r:rr()*6.28});}}}
// 돌 경계: 단풍나무원, 습지원, 수국원의 흙길 가장자리에 큰 돌 줄
for(const [wi,w] of ways.entries()){if(w.deck)continue;const S=K.resample(w.p,1.15),h=HALF(w)+0.75;for(const sd of [1,-1]){for(const [i,s] of S.entries()){if((i&31)===0)yield;const Z=zoneAt(s.z);if(!Z.stone)continue;if(((s.s/1.15)|0)%23>14)continue;
  const x=s.x-s.tz*h*sd,z=s.z+s.tx*h*sd;if(!inGP(x,z)||paved(x,z)||sDist(x,z)<1.6||pathDist(x,z,wi)<1.4)continue;rock(x,z,0.85+rr()*0.4,"#9a958a",0.18);}}}
// 나무: 6m 격자 + 흔들림, 길에서 3m, 연못에서 2.5m
for(let z=-212;z<200;z+=5.2){yield;for(let x=-312;x<-186;x+=5.2){const px=x+(rr()-.5)*4,pz=z+(rr()-.5)*4;if(!inGP(px,pz))continue;const pd=pathDist(px,pz);if(pd<2.6||pondD(px,pz)<1.6||sDist(px,pz)<3.2||paved(px,pz)||bld(px,pz,3))continue;
  const Z=zoneAt(pz),edge=K.polyDist(px,pz,GP);if(rr()>Z.tp+(edge<8?0.25:0))continue;if(!free(px,pz,2.4))continue;occupied.push([px,pz,2.4]);
  const kind=Z.trees[Math.floor(rr()*Z.trees.length)];const s=0.8+rr()*0.45;
  if(kind==="pine")PINES.push({x:px,z:pz,s,r:rr()*6.28});else if(kind==="willow")WILLOWS.push({x:px,z:pz,s,r:rr()*6.28});else TREES.push({x:px,z:pz,s,kind,r:rr()*6.28,v:rr()<0.4?1:0});}}

/* 2-7) 안내판, 퍼걸러, 정자, 벤치 */
const tr=K.tr;
function signBoard(x,z,face,w,h,uv,postCol,boardCol,postH){// face: 글자가 보는 방향(라디안, +x 기준)
  const y=gH(x,z),ry=-face+Math.PI/2;// 판 로컬 +z 가 face 방향
  const cx=Math.cos(face),cz=Math.sin(face);const px=-cz,pz=cx;
  for(const sd of [-1,1])box(P,x+px*(w/2+0.06)*sd,y+(postH)/2,z+pz*(w/2+0.06)*sd,0.12,postH,0.12,ry,postCol);
  M4.makeRotationY(ry);M4.setPosition(x,y+postH-h/2-0.05,z);M4.scale(new T.Vector3(w,h,0.08));add(P,new T.BoxGeometry(1,1,1),M4,boardCol||"#ffffff",uv);}
// 입구 큰 안내판: 파란 테, 진초록 판, 식물원 지도
yield;
const ENT=(()=>{let best=null;for(const w of ways){for(const p of w.p){const d=Math.hypot(p[0]+250,p[1]+214);if(!best||d<best[0])best=[d,p];}}return best?best[1]:[-250,-210];})();
{const map=atlas.draw(300,420,(g,x,y,w,h)=>{g.fillStyle="#1f5a43";g.fillRect(x,y,w,h);g.fillStyle="#1d4f8f";g.fillRect(x,y,w,14);g.fillRect(x,y+h-10,w,10);
    K.text(g,[tr("관악산공원 야외식물원"),{t:"Gwanaksan Park Outdoor Botanical Garden",k:0.42,w:"500"}],x+6,y+18,w-12,70);
    // 지도: 면과 길을 실제 모양으로
    const mx0=-315,mx1=-183,mz0=-218,mz1=203,ox=x+50,oy=y+96,sw=w-100,sh=h-150,sx=sw/(mx1-mx0),sz=sh/(mz1-mz0),s_=Math.min(sx,sz);const X=v=>ox+(v-mx0)*s_+(sw-(mx1-mx0)*s_)/2,Y=v=>oy+(v-mz0)*s_;
    g.fillStyle="#6fb35a";g.beginPath();GP.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.closePath();g.fill();
    g.lineCap="round";for(const w2 of ways){g.strokeStyle=w2.deck?"#d9a066":"#f6efe0";g.lineWidth=w2.deck?4:3;g.beginPath();w2.p.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.stroke();}
    if(POND){g.fillStyle="#4a90c8";g.beginPath();POND.ring.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.closePath();g.fill();}
    g.fillStyle="#e8483f";g.beginPath();g.arc(X(ENT[0]),Y(ENT[1])+6,6,0,7);g.fill();
    g.font="700 13px sans-serif";g.fillStyle="#fff";g.textAlign="left";for(const Z of ZONES){const zz=(Z.z0+Z.z1)/2;g.fillText(tr(Z.ko),x+w-96,Y(Math.max(mz0+8,Math.min(mz1-6,zz))));}
    K.text(g,[{t:tr("현재 위치"),c:"#ffd1cc",k:0.5}],x,y+h-42,w,28);});
  // 서쪽(길 바깥)에 북쪽을 보게
  const sx=ENT[0]+3.2,sz=ENT[1]+1.5,y=gH(sx,sz),face=-Math.PI/2;const ry=-face+Math.PI/2;
  for(const sd of [-1,1])box(P,sx+sd*0.82,y+1.05,sz,0.14,2.1,0.16,ry,"#1d4f8f");
  M4.makeRotationY(ry);M4.setPosition(sx,y+1.3,sz);M4.scale(new T.Vector3(1.5,2.1,0.07));add(P,new T.BoxGeometry(1,1,1),M4,"#ffffff",map);
  // 아치 머리(반원)
  {const g=new T.CylinderGeometry(0.82,0.82,0.12,16,1,false,-Math.PI/2,Math.PI);g.rotateX(Math.PI/2);M4.makeRotationY(ry);M4.setPosition(sx,y+2.35,sz);add(P,g,M4,"#1d4f8f");}}
// 구역 말뚝
for(const Z of ZONES){yield;let best=null;for(const w of ways){if(w.deck)continue;for(const p of w.p){if(p[1]<Z.z0+8||p[1]>Z.z1-8)continue;const d=Math.abs(p[1]-(Z.z0+Z.z1)/2);if(!best||d<best[0])best=[d,p,w];}}if(!best)continue;
  const [,p,w]=best;let x=p[0]+1.9,z=p[1];if(pathDist(x,z)<0.4)x=p[0]-1.9;if(!inGP(x,z))continue;
  const uv=atlas.draw(256,110,(g,X,Y,ww,hh)=>{g.fillStyle="#3c5a2f";g.fillRect(X,Y,ww,hh);g.strokeStyle="#e8dcb8";g.lineWidth=4;g.strokeRect(X+5,Y+5,ww-10,hh-10);K.text(g,[tr(Z.ko),{t:Z.en,k:0.42,w:"500",c:"#e8dcb8"}],X+8,Y+8,ww-16,hh-16);});
  const face=Math.atan2(p[1]-z,p[0]-x);signBoard(x,z,face,0.95,0.42,uv,"#6a4e34","#ffffff",1.25);}
// 퍼걸러: 가운데 흙길 위, 습지원 쪽
{const w=ways.find(w=>!w.deck&&w.t==="path")||ways.find(w=>!w.deck);if(w){const S=K.resample(w.p,1);let s=S.find(q=>q.z>40&&q.z<70)||S[S.length>>1];
  const nx=-s.tz,nz=s.tx,ry=Math.atan2(-s.tz,s.tx),h=1.9;for(const a of [-1.6,1.6])for(const sd of [-1,1]){const x=s.x+s.tx*a+nx*h*sd,z=s.z+s.tz*a+nz*h*sd;box(P,x,gH(x,z)+1.25,z,0.16,2.6,0.16,ry,"#7b5a3a");}
  const y=gH(s.x,s.z)+2.55;for(const sd of [-1,1])box(P,s.x+nx*h*sd,y,s.z+nz*h*sd,4.2,0.18,0.12,ry,"#6e4f33");
  for(let k=-4;k<=4;k++)box(P,s.x+s.tx*k*0.45,y+0.14,s.z+s.tz*k*0.45,0.08,0.1,h*2+0.8,ry,"#86643f");API.stats.pergola=[+s.x.toFixed(1),+s.z.toFixed(1)];}}
// 사각 정자(야생화원): 길 옆 빈자리
{let best=null;for(let z=150;z<196;z+=2){yield;for(let x=-300;x<-200;x+=2){if(!inGP(x,z)||K.polyDist(x,z,GP)<3.5)continue;const pd=pathDist(x,z);if(pd<2.6||pd>6||sDist(x,z)<4.5||bld(x,z,4)||paved(x,z))continue;if(!free(x,z,3.2))continue;let lo=1e9,hi=-1e9;for(const [dx,dz] of [[2,2],[-2,2],[2,-2],[-2,-2]]){const y=gH(x+dx,z+dz);lo=Math.min(lo,y);hi=Math.max(hi,y);}if(!best||hi-lo<best[2])best=[x,z,hi-lo];}}
  if(best){const [x,z]=best;occupied.push([x,z,3.4]);const y0=gH(x,z)+0.1;const fy=y0+0.45;
    box(P,x,y0+0.2,z,3.6,0.55,3.6,0,"#8e8a80");box(P,x,fy,z,3.3,0.12,3.3,0,"#a07a52");
    for(const [dx,dz] of [[1.5,1.5],[-1.5,1.5],[1.5,-1.5],[-1.5,-1.5]])box(P,x+dx,fy+1.25,z+dz,0.18,2.5,0.18,0,"#6b4a30");
    box(P,x,fy+2.55,z,3.5,0.2,3.5,0,"#5c4029");
    {const g=new T.ConeGeometry(3.1,1.5,4,1,false);g.rotateY(Math.PI/4);M4.makeTranslation(x,fy+3.4,z);add(P,g,M4,"#4b4f52");}
    {const g=new T.CircleGeometry(2.45,4);g.rotateX(Math.PI/2);g.rotateY(Math.PI/4);M4.makeTranslation(x,fy+2.66,z);add(P,g,M4,"#2f6a5a");}
    for(const sd of [-1,1]){box(P,x+sd*1.5,fy+0.5,z,0.08,0.06,2.9,0,"#6b4a30");box(P,x,fy+0.5,z+sd*1.5,2.9,0.06,0.08,0,"#6b4a30");}
    API.stats.pavilion=[+x.toFixed(1),+z.toFixed(1)];}}
// 벤치
function bench(x,z,face){const y=gH(x,z),ry=-face+Math.PI/2,cx=Math.cos(face),cz=Math.sin(face),px=-cz,pz=cx;
  for(const sd of [-0.7,0.7])box(P,x+px*sd,y+0.22,z+pz*sd,0.08,0.44,0.42,ry,"#3d3f40");
  box(P,x,y+0.45,z,1.7,0.06,0.42,ry,"#9c7048");box(P,x-cx*0.2,y+0.72,z-cz*0.2,1.7,0.3,0.05,ry,"#9c7048");}
{let n=0;for(const w of ways){if(w.deck||w.len<25)continue;const S=K.resample(w.p,1);for(let i=12;i<S.length-12&&n<8;i+=37){const s=S[i];const x=s.x+(-s.tz)*(HALF(w)+0.9),z=s.z+s.tx*(HALF(w)+0.9);if(!inGP(x,z)||!free(x,z,1)||sDist(x,z)<2.2)continue;occupied.push([x,z,1]);bench(x,z,Math.atan2(-s.tx,s.tz));n++;}}}

/* 2-8) 호수공원 */
const LK={};{
  let lo=1e9,hi=-1e9;for(const p of LAKE){const y=gH(p[0],p[1]);lo=Math.min(lo,y);hi=Math.max(hi,y);}
  let inLo=1e9,inHi=-1e9;for(let i=0;i<60;i++){const a=LAKE[Math.floor(rr()*LAKE.length)],b=LAKE[Math.floor(rr()*LAKE.length)];const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;if(!pip(x,z,LAKE))continue;const y=gH(x,z);inLo=Math.min(inLo,y);inHi=Math.max(inHi,y);}
  const WY=Math.max(hi,inHi)+0.28;LK.y=WY;LK.rim=[+lo.toFixed(2),+hi.toFixed(2)];API.lakeLevel=WY;
  waterPoly(LAKE,WY);
  // 석축: 둘레 마디마다 돌덩이 두 단(엇갈림), 갓돌
  const n=LAKE.length;let area=0;for(let i=0;i<n;i++){const a=LAKE[i],b=LAKE[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1];}const ccw=area>0;// x,z 평면
  const outN=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return ccw?[dz/l,-dx/l]:[-dz/l,dx/l];};
  const per=[];let tot=0;for(let i=0;i<n;i++){const a=LAKE[i],b=LAKE[(i+1)%n];per.push(tot);tot+=Math.hypot(b[0]-a[0],b[1]-a[1]);}
  const atP=s=>{s=((s%tot)+tot)%tot;let i=0;while(i<n-1&&per[i+1]<=s)i++;const a=LAKE[i],b=LAKE[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,t=(s-per[i])/L;const o=outN(a,b);return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,tx:(b[0]-a[0])/L,tz:(b[1]-a[1])/L,ox:o[0],oz:o[1]};};
  LK.atP=atP;LK.per=tot;
  // 정자 자리: 동쪽 물가(z 395~410) 가운데, 물 쪽으로 4.6m
  let pv=null;for(let s=0;s<tot;s+=1){const q=atP(s);if(q.z>396&&q.z<412&&q.x>-316){if(!pv||Math.abs(q.z-403)<Math.abs(pv.z-403))pv=q;}}
  if(!pv)pv=atP(tot*0.3);
  const PC=[pv.x-pv.ox*4.6,pv.z-pv.oz*4.6];LK.pav=PC;
  const deckS=(()=>{let best=0,bd=1e9;for(let s=0;s<tot;s+=0.5){const q=atP(s);const d=Math.hypot(q.x-pv.x,q.z-pv.z);if(d<bd){bd=d;best=s;}}return best;})();
  const inDeckGap=s=>{const d=Math.abs(((s-deckS+tot*1.5)%tot)-tot*0.5);return d<1.2;};
  const topY=WY+0.5;
  for(let s=0;s<tot;s+=1.25){yield;const q=atP(s+0.62),L=1.25;const k=0.82+0.18*(((s*3.7)|0)%5)/4;
    for(const [row,y0,y1,off] of [[0,WY-0.7,WY-0.05,0],[1,WY-0.05,topY-0.12,0.62]]){const q2=atP(s+0.62+off);const col=[0.62*k,0.6*k,0.55*k];
      box(P,q2.x+q2.ox*0.2,(y0+y1)/2,q2.z+q2.oz*0.2,L-0.06,y1-y0-0.04,0.45,Math.atan2(-q2.tz,q2.tx),col);}
    box(P,q.x+q.ox*0.22,topY-0.06,q.z+q.oz*0.22,L+0.02,0.14,0.62,Math.atan2(-q.tz,q.tx),[0.76,0.74,0.69]);}
  // 석축 바깥 흙 덮개(석축과 땅 사이 틈 막기): 갓돌 바깥 1.6m 경사 띠
  for(let s=0;s<tot;s+=1.25){const a=atP(s),b=atP(s+1.25);const g0=gH(a.x+a.ox*2.2,a.z+a.oz*2.2),g1=gH(b.x+b.ox*2.2,b.z+b.oz*2.2);
    quad(P,[a.x+a.ox*0.5,topY-0.1,a.z+a.oz*0.5],[b.x+b.ox*0.5,topY-0.1,b.z+b.oz*0.5],[b.x+b.ox*2.2,Math.min(topY-0.1,g1+0.04),b.z+b.oz*2.2],[a.x+a.ox*2.2,Math.min(topY-0.1,g0+0.04),a.z+a.oz*2.2],[0.55,0.5,0.42]);}
  // 철제 난간: 갓돌 위 2m 칸, 정자 데크 입구는 비움
  {let prev=null;for(let s=0;s<=tot;s+=2){yield;const q=atP(s);if(inDeckGap(s)){prev=null;continue;}const x=q.x+q.ox*0.3,z=q.z+q.oz*0.3;rod(P,[x,topY,z],[x,topY+1.0,z],0.035,"#33383a");
    if(prev){rod(P,[prev[0],topY+0.98,prev[1]],[x,topY+0.98,z],0.025,"#3b4143");rod(P,[prev[0],topY+0.5,prev[1]],[x,topY+0.5,z],0.018,"#3b4143");rod(P,[prev[0],topY+0.12,prev[1]],[x,topY+0.12,z],0.018,"#3b4143");
      for(let k=1;k<5;k++){const t=k/5;rod(P,[prev[0]+(x-prev[0])*t,topY+0.12,prev[1]+(z-prev[1])*t],[prev[0]+(x-prev[0])*t,topY+0.98,prev[1]+(z-prev[1])*t],0.01,"#3b4143");}}prev=[x,z];}}
  // 둥근 섬: 정자 반대편(서쪽) 가운데쯤, 물가에서 4m 넘게
  let IC=null;{let best=null;for(let z=362;z<430;z+=1.5){yield;for(let x=-344;x<-305;x+=1.5){if(!pip(x,z,LAKE))continue;const d=K.polyDist(x,z,LAKE);const dp=Math.hypot(x-PC[0],z-PC[1]);if(d<5.2||dp<11)continue;const sc=d-Math.abs(z-388)*0.05;if(!best||sc>best[2])best=[x,z,sc];}}if(best)IC=[best[0],best[1]];}
  if(IC){LK.island=IC;const r=Math.min(4.2,K.polyDist(IC[0],IC[1],LAKE)-1.4);LK.islandR=+r.toFixed(2);
    {const g=new T.CylinderGeometry(r,r+0.05,0.95,32,1,true);M4.makeTranslation(IC[0],WY-0.15,IC[1]);add(P,g,M4,(lx,ly,lz)=>{const a=Math.atan2(lz,lx),k=0.78+0.12*Math.sin(a*16)*Math.sin(ly*9);return [0.86*k,0.84*k,0.8*k];});}
    {const g=new T.CylinderGeometry(r+0.1,r+0.1,0.12,32);M4.makeTranslation(IC[0],WY+0.34,IC[1]);add(P,g,M4,"#cfccc4");}
    {const g=new T.SphereGeometry(r-0.05,24,8,0,Math.PI*2,0,Math.PI/2);g.scale(1,0.22,1);M4.makeTranslation(IC[0],WY+0.3,IC[1]);add(P,g,M4,"#4b5a33");}
    for(let i=0;i<(LOW?14:26);i++){const a=rr()*6.28,d=Math.sqrt(rr())*(r-0.6);const x=IC[0]+Math.cos(a)*d,z=IC[1]+Math.sin(a)*d;PLANTS.push({x,z,y:WY+0.32+0.2*(1-d/r),s:[0.9+rr()*0.5,0.7+rr()*0.4,0.9+rr()*0.5],c:new T.Color(["#3e6b33","#4f7f3a","#6e5a3a","#3f6b35"][Math.floor(rr()*4)]),r:rr()*6.28});}
    PINES.push({x:IC[0]+0.3,z:IC[1]-0.2,y:WY+0.4,s:0.62,r:rr()*6.28});}
  // 육각 정자(자하정)
  {const [x,z]=PC,ry0=Math.atan2(pv.oz,pv.ox);const R6=2.9,FY=WY+1.05;// 바닥 높이
    const ang=k=>ry0+Math.PI/6+k*Math.PI/3;// 꼭짓점 방향(데크 쪽이 변 가운데)
    // 돌 기초(물속 기둥)
    for(let k=0;k<6;k++){const a=ang(k),px=x+Math.cos(a)*R6*0.92,pz=z+Math.sin(a)*R6*0.92;rod(P,[px,WY-0.8,pz],[px,FY-0.12,pz],0.26,"#9d9a92");}
    rod(P,[x,WY-0.8,z],[x,FY-0.12,z],0.3,"#9d9a92");
    const uv=atlas.draw(240,90,(g,X,Y,w,h)=>{g.fillStyle="#2b2018";g.fillRect(X,Y,w,h);g.strokeStyle="#c9a24a";g.lineWidth=5;g.strokeRect(X+4,Y+4,w-8,h-8);K.text(g,[{t:tr("자하정"),c:"#f0d58a",k:0.7}],X,Y,w,h);});
    // 정자 본체(마루, 기둥, 난간, 창방, 기와 지붕, 추녀, 절병통, 현판): nature-kit.js 의 공통 모델(pavilion.js 산속 정자와 같은 코드)
    yield;
    K.pavilion(P,{x,z,y:FY,ry:ry0,n:6,R:R6,floor:true,plaque:uv});
    // 물 위 데크: 정자에서 석축까지 + 땅으로 1m
    {const fx=Math.cos(ry0),fz=Math.sin(ry0),px=-fz,pz=fx;const L0=R6*0.8,L1=4.6+1.4;const len=L1-L0;const cx=x+fx*(L0+len/2),cz=z+fz*(L0+len/2);
      box(P,cx,FY-0.1,cz,len,0.16,1.9,Math.atan2(-fz,fx),"#a8805a");
      for(let t=0;t<=len;t+=0.32)box(P,x+fx*(L0+t),FY-0.01,z+fz*(L0+t),0.26,0.03,1.92,Math.atan2(-fz,fx),"#b38c62");
      for(const sd of [-1,1]){rod(P,[x+fx*L0+px*0.95*sd,FY+0.85,z+fz*L0+pz*0.95*sd],[x+fx*L1+px*0.95*sd,FY+0.85,z+fz*L1+pz*0.95*sd],0.05,"#9b2f22",true);
        for(let t=0;t<=len+0.01;t+=len/3){const qx=x+fx*(L0+t)+px*0.95*sd,qz=z+fz*(L0+t)+pz*0.95*sd;rod(P,[qx,FY-0.1,qz],[qx,FY+0.9,qz],0.06,"#9b2f22",true);rod(P,[qx,WY-0.8,qz],[qx,FY-0.15,qz],0.12,"#9d9a92");}}
      // 땅 쪽 계단
      const gx=x+fx*(L1+0.6),gz=z+fz*(L1+0.6),gy=gH(gx,gz);const steps=Math.max(0,Math.round((FY-gy)/0.17));for(let k=0;k<steps;k++){const yy=FY-(k+1)*(FY-gy)/(steps+0.0001);box(P,x+fx*(L1+0.15+k*0.3),yy,z+fz*(L1+0.15+k*0.3),0.32,0.12,1.8,Math.atan2(-fz,fx),"#9d9a92");}
      LK.deck=[+(x+fx*L1).toFixed(1),+(z+fz*L1).toFixed(1)];}}
  // 연못 둘레 나무: 버드나무, 소나무, 벚나무, 단풍
  const ok=(x,z,pad)=>!pip(x,z,LAKE)&&K.polyDist(x,z,LAKE)>2.4&&!bld(x,z,pad||2.5)&&!paved(x,z)&&K.lineDist(x,z,[[-312,561],[-318,556],[-311,544],[-308,531],[-303,523],[-302,513],[-307,501],[-310,486],[-311,474],[-311,444],[-299,437],[-303,417],[-306,405],[-312,387],[-321,348],[-335,306],[-331,285]])>2.2
    &&K.lineDist(x,z,[[-411,429],[-391,428],[-372,436],[-347,444],[-321,462],[-311,474]])>2&&Math.hypot(x-PC[0],z-PC[1])>6&&sDist(x,z)>2.6;
  yield;
  let nw=0,np=0,nt=0;for(let s=0;s<tot;s+=3.1){const q=atP(s);const o=3.2+rr()*3.5;const x=q.x+q.ox*o,z=q.z+q.oz*o;if(!ok(x,z)||!free(x,z,2.6))continue;occupied.push([x,z,2.6]);
    const u=rr();if(u<0.3&&nw<9){WILLOWS.push({x,z,s:0.95+rr()*0.3,r:rr()*6.28});nw++;}else if(u<0.55&&np<8){PINES.push({x,z,s:0.85+rr()*0.35,r:rr()*6.28});np++;}else{TREES.push({x,z,s:0.85+rr()*0.35,kind:["cherry","zelkova","maple","redmaple","zelkova"][Math.floor(rr()*5)],r:rr()*6.28,v:rr()<0.5?1:0});nt++;}}
  // 연못 둘레 관목 띠
  for(let s=0;s<tot;s+=1.6){const q=atP(s);const o=1.1+rr()*1.4;const x=q.x+q.ox*o,z=q.z+q.oz*o;if(!ok(x,z,1)||inDeckGap(s))continue;PLANTS.push({x,z,s:[0.9+rr()*0.4,0.7+rr()*0.4,0.9+rr()*0.4],c:new T.Color(rr()<0.25?"#d64f8a":["#3e6b33","#4a7a3c","#5d8a44"][Math.floor(rr()*3)]),r:rr()*6.28});}
  // 벤치, 안내판
  {let n=0;for(let s=0;s<tot&&n<4;s+=tot/7){const q=atP(s+3);const x=q.x+q.ox*2.4,z=q.z+q.oz*2.4;if(!ok(x,z,1.2)&&!(K.polyDist(x,z,LAKE)>1.8))continue;if(inDeckGap(s+3)||!free(x,z,1.2))continue;occupied.push([x,z,1.2]);bench(x,z,Math.atan2(-q.oz,-q.ox));n++;}}
  {const q=atP(0);let best=null;for(let s=0;s<tot;s+=1){const p=atP(s);if(p.z<375&&p.x>-335){if(!best||p.z<best.z)best=p;}}const p=best||q;const x=p.x+p.ox*3.4,z=p.z+p.oz*3.4;
    const uv=atlas.draw(300,130,(g,X,Y,w,h)=>{g.fillStyle="#5a3d26";g.fillRect(X,Y,w,h);g.strokeStyle="#e8d2a6";g.lineWidth=4;g.strokeRect(X+5,Y+5,w-10,h-10);K.text(g,[tr("관악산 호수공원"),{t:tr("1997년 개장, 정자 자하정과 인공섬"),k:0.4,w:"500",c:"#f1e3c4"}],X+8,Y+8,w-16,h-16);});
    signBoard(x,z,Math.atan2(-p.oz,-p.ox)+Math.PI,1.3,0.56,uv,"#4a3220","#ffffff",1.45);LK.sign=[+x.toFixed(1),+z.toFixed(1)];}
}
API.inside=(x,z,pad)=>{pad=pad||0;return near(x,z,pad)||nearLake(x,z,4+pad);};

/* 2-9) 메시 */
yield;
const root=new T.Group();root.name="garden";
// Mobile snapshots and releases large atlas canvases inside CanvasTexture.
// Finish all lettering before creating the texture. Prelink while the merged
// path/deck geometry is being packed; neither requires hiding the ground.
const props=new T.Mesh(new T.BufferGeometry(),K.propsMat(atlas.finish()));
props.name="garden-props";props.receiveShadow=true;props.castShadow=!LOW;props.matrixAutoUpdate=false;
window.Render?.prepareDetail?.(props,{keepVisible:true});
const propsVerts=P.p.length/3;
yield* propsGeometry(T,P,props.geometry);root.add(props);
yield* K.rippleSteps();
const mPond=K.pondMat();const water=new T.Mesh(K.geo(W),mPond);water.name="garden-water";water.receiveShadow=true;water.matrixAutoUpdate=false;window.Render?.prepareDetail?.(water);root.add(water);
{let lt=performance.now();water.onBeforeRender=()=>{const n=performance.now(),dt=Math.min(0.1,(n-lt)/1000);lt=n;const r=mPond.userData.rip;r.offset.x+=dt*0.006;r.offset.y+=dt*0.004;};}
const mLeaf=K.leafMat({flatShading:true});
const O=new T.Object3D();
function* inst(geo,list,name,colorFn,shadow,material=mLeaf){const im=new T.InstancedMesh(geo,material,Math.max(1,list.length));im.count=list.length;
  for(const [i,t] of list.entries()){if((i&127)===0)yield;const y=t.y!=null?t.y:gH(t.x,t.z)-0.05;O.position.set(t.x,y,t.z);O.rotation.set(0,t.r||0,0);if(Array.isArray(t.s))O.scale.set(t.s[0],t.s[1],t.s[2]);else O.scale.set(t.s,t.s*(0.92+((i*37)%10)/40),t.s);O.updateMatrix();im.setMatrixAt(i,O.matrix);im.setColorAt(i,colorFn(t,i));}
  im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.computeBoundingSphere();im.name=name;im.castShadow=!!shadow&&!LOW;im.receiveShadow=true;im.userData.garden=1;window.Render?.prepareDetail?.(im);root.add(im);return im;}
const tc=K.rng(77);const C1=new T.Color();
const colTree=t=>K.treeColor(t.kind,tc,C1);
const imT=yield* inst(WoodlandTrees.geometry("broad",6.8,5),TREES,"garden-trees",colTree,true,WoodlandTrees.material("broad"));
const imP=yield* inst(WoodlandTrees.geometry("pine",6.6,4.8),PINES,"garden-pines",t=>K.treeColor("pine",tc,C1),true,WoodlandTrees.material("pine"));
const imW=yield* inst(WoodlandTrees.geometry("willow",6.1,5.4),WILLOWS,"garden-willows",t=>K.treeColor("willow",tc,C1),true,WoodlandTrees.material("willow"));
// At a distance only the main leaf clump needs fewer faces. All flower heads,
// the smaller clump, vertex colours and instance transforms stay on the plant.
const nearShrub=K.shrubGeo(DET,LOW?5:8),farShrub=LOW?null:K.shrubGeo(0,8);
if(farShrub)nearShrub.boundingSphere.union(farShrub.boundingSphere);
const imS=yield* inst(nearShrub,PLANTS,"garden-plants",t=>t.c,false);
{const im=new T.InstancedMesh(ROCKG,new T.MeshStandardMaterial({roughness:.82,flatShading:true}),Math.max(1,STONES.length));im.count=STONES.length;
  let i=0;
  for(const page of stoneData.chunks){
    for(let p=0;p+19<=page.length&&i<im.count;p+=19,i++){
      im.setMatrixAt(i,M4.fromArray(page,p));
      im.setColorAt(i,CC.fromArray(page,p+16));
    }
  }
  stoneData.chunks.length=0;stoneData.page=null;
  im.name="garden-rocks";im.userData.rocks=STONES;im.receiveShadow=true;im.computeBoundingSphere();root.add(im);}
G.scene.add(root);API.root=root;
// 계절이 바뀌면 나무 색 다시
let lastSea=K.season();const recolor=()=>{const s=K.season();if(s===lastSea)return;lastSea=s;const r=K.rng(77);
  TREES.forEach((t,i)=>imT.setColorAt(i,K.treeColor(t.kind,r,C1)));PINES.forEach((t,i)=>imP.setColorAt(i,K.treeColor("pine",r,C1)));WILLOWS.forEach((t,i)=>imW.setColorAt(i,K.treeColor("willow",r,C1)));
  for(const im of [imT,imP,imW])if(im.instanceColor)im.instanceColor.needsUpdate=true;};
// 멀면 숨김(식물원 가운데 기준)
const CEN=[-270,110],FAR=(K.MOBILE?420:650)+260;
const vis=()=>{const c=G.camera;if(!c)return;root.visible=Math.hypot(c.position.x-CEN[0],c.position.z-CEN[1])<FAR;
  if(farShrub&&c.isPerspectiveCamera){
    // Use the nearest edge of the entire bed. Zooming in increases the detail distance.
    const bounds=imS.boundingSphere,range=c.position.distanceTo(bounds.center)-bounds.radius;
    const detailDistance=.085*G.renderer.domElement.clientHeight*c.projectionMatrix.elements[5];
    imS.geometry=range>detailDistance?farShrub:nearShrub;
  }
  recolor();};vis();API._vis=setInterval(vis,600);
API.stats=Object.assign(API.stats,{ways:ways.length,deck:ways.filter(w=>w.deck).length,trees:TREES.length,pines:PINES.length,willows:WILLOWS.length,plants:PLANTS.length,fencePosts:FEN.length,
  pond:POND?{c:POND.c.map(v=>+v.toFixed(1)),flat:POND.flat}:null,lake:{level:+LK.y.toFixed(2),rim:LK.rim,pav:LK.pav.map(v=>+v.toFixed(1)),island:LK.island&&LK.island.map(v=>+v.toFixed(1)),islandR:LK.islandR,deck:LK.deck,sign:LK.sign},
  stream:{pts:S1.length,len:+S1.reduce((a,p,i)=>i?a+Math.hypot(p[0]-S1[i-1][0],p[1]-S1[i-1][1]):0,0).toFixed(0)},entry:ENT.map(v=>+v.toFixed(1)),propsVerts,waterVerts:W.p.length/3,drawCalls:6});
}
})();
