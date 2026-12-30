/* 거리 설비 놓기 (kit-street.js) window.KitStreet — 2026-12-26
   사용자: "거리의 모든 디테일을 살려보도록 하자", "object들 재활용 수준도 높이고", "모든 폰 컴퓨터에 끊김이 전혀 없도록"
   블렌더 부품(kit/street, kit/street-util)을 규칙으로 캠퍼스 전체에 놓는다. 가로등, 볼라드, 표지는 streetscape.js 가 놓고 이 모듈은 그 뒤에 나머지를 맡는다.
   1) 옛 그림 바꿔 끼우기
      - roads.js 가 노면에 그린 맨홀과 빗물받이: 데칼 메시에서 자리와 방향을 읽어 같은 자리에 실물 부품을 얹고 그 데칼은 접는다(두 겹이 어긋나지 않게)
      - 횡단보도 턱의 점자블록 그림(real-details.js): 네 장, 한 장짜리 입체 타일로 바꾸고 안쪽으로 선형 블록을 잇는다
      - details.js 의 소화전, 볼라드, 맨홀, 셔틀 정류장 기둥, real-details.js 의 분전함, 소화전, CCTV, 제설함, 반사경, 소화기함, 충전기
   2) 새로 놓기: 보도 맨홀과 제수변, 분전함과 통신함, 변압기, CCTV, 비상벨, 소화전, 제설함(비탈길), 반사경, 갈매기표지, 표지병(굽은 길), 시선유도표지,
      주차 스토퍼, 주차장 등과 표지와 방지턱, 전기차 충전기, 일방통행과 정지와 주차금지 표지, 방향 표지, 동 번호 기둥, 정원등과 볼라드등, 광장 볼라드, 게시대와 깃발
   높이: 서 있는 것은 Roads.surfaceH, 바닥에 묻힌 것은 실제로 그려진 노면 삼각형에서 높이와 기울기를 읽는다(노면 메시는 땅을 2.4cm 까지 어림한다).
   자리는 모두 자료와 좌표 해시에서 나온다(새로고침해도 같다). 간격과 자리는 대부분 추정이고, 로드뷰나 사진 기록이 있는 곳은 SITES 와 주석에 적었다.
   일은 BuildQueue 로 몇 밀리초씩 나눠 한다. ?kitstreet=0 끄기(옛 그림이 그대로 남는다). 점검 tests/kit-streettest.js */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search);
const API=window.KitStreet={off:!T||!!window.__bare||!window.Kit||Kit.off||QS.get("kitstreet")==="0",ready:false,stats:{},list:{}};
if(API.off)return;
let fams;Promise.all([Kit.load("street"),Kit.load("street-util")]).then(f=>{fams=f;},()=>{fams=[null,null];});
const hash=(x,z)=>{let h=(Math.round(x*7)*73856093)^(Math.round(z*7)*19349663);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};
const H=(x,z,k)=>hash(x+k*3.1,z-k*1.7),jit=(x,z,k)=>(H(x,z,k)-.5)*2;
const yawOf=(dx,dz)=>Math.atan2(dx,dz);// 앞(+Z)을 (dx,dz)로
const pip=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if(crosses(x,z,P[i],P[j]))o=!o;return o;};
const crosses=(x,z,a,b)=>(a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0];
// 캠퍼스 경계를 16m 폭으로 나눈다. 반직선이 만날 수 있는 변만 원래 순서로 검사한다.
function campusTest(rings){
  const bands=rings.map(P=>{
    const rows=new Map();
    for(let i=0,j=P.length-1;i<P.length;j=i++){
      const a=P[i],b=P[j];if(a[1]===b[1])continue;
      const top=Math.floor(Math.max(a[1],b[1])/16);
      for(let s=Math.floor(Math.min(a[1],b[1])/16);s<=top;s++){
        let p=rows.get(s);if(!p)rows.set(s,p=[]);
        p.push(a,b);
      }
    }
    return rows;
  });
  return (x,z)=>{
    const s=Math.floor(z/16);
    for(const rows of bands){
      const p=rows.get(s);if(!p)continue;
      let hit=false;
      for(let k=0;k<p.length;k+=2)if(crosses(x,z,p[k],p[k+1]))hit=!hit;
      if(hit)return true;
    }
    return false;
  };
}
const near=(L,x,z,d)=>{const d2=d*d;for(const p of L)if((p[0]-x)**2+(p[1]-z)**2<d2)return true;return false;};
// 가까운 자리만 조회한다. 한 줄을 놓는 도중에는 그 줄을 넣기 전 번호까지만 본다.
function streetPoints(size){
  const cells=new Map();let n=0;
  return {
    get length(){return n;},
    add(x,z){
      const k=Math.floor(x/size)*65536+Math.floor(z/size);
      let a=cells.get(k);if(!a)cells.set(k,a=[]);
      a.push(n++,x,z);
    },
    near(x,z,d,end=n){
      const i1=Math.floor((x+d)/size),j1=Math.floor((z+d)/size),d2=d*d;
      for(let i=Math.floor((x-d)/size);i<=i1;i++)for(let j=Math.floor((z-d)/size);j<=j1;j++){
        const a=cells.get(i*65536+j);if(!a)continue;
        for(let k=0;k<a.length&&a[k]<end;k+=3)if((a[k+1]-x)**2+(a[k+2]-z)**2<d2)return true;
      }
      return false;
    }
  };
}
// 횡단보도는 길이의 절반까지, 점자블록은 중심까지의 거리를 본다.
// 조립한 뒤 움직이지 않는 위치라서 구역별로 원래 좌표만 묶어 둔다.
function streetSearch(points,crossing=false){
  const bands=new Map();let reach=0;
  for(const q of points){
    const k=Math.floor(q.z/16);
    let a=bands.get(k);if(!a)bands.set(k,a=[]);
    a.push(q);
    if(crossing&&q.length/2>reach)reach=q.length/2;
  }
  return (x,z,d)=>{
    const range=d+reach,first=Math.floor((z-range)/16),last=Math.floor((z+range)/16);
    if(!Number.isSafeInteger(first)||!Number.isSafeInteger(last)||last-first>bands.size+16)
      return points.some(q=>Math.hypot(q.x-x,q.z-z)<(crossing?d+q.length/2:d));
    for(let k=first;k<=last;k++){
      const a=bands.get(k);if(!a)continue;
      for(const q of a){
        const r=crossing?d+q.length/2:d,dx=q.x-x,dz=q.z-z;
        if(Math.abs(dx)<r&&Math.abs(dz)<r&&Math.hypot(dx,dz)<r)return true;
      }
    }
    return false;
  };
}
const ST=API.stats,cnt=(k,n=1)=>{ST[k]=(ST[k]||0)+n;};
const UP=new T.Vector3(0,1,0),_n=new T.Vector3(),_q=new T.Quaternion(),_y=new T.Quaternion();

// Render-only sidewalk samples. Keep exact doubles and reuse any array still
// held by another builder. Walking and driving have their own indices.
function saveWalkSamples(points,key){
  const links=key==="ids";
  const a=new Float64Array(points.length*(links?2:11));
  let i=0,ref=new WeakRef(points);
  for(const p of points){
    if(links){a[i++]=p.id;a[i++]=p.s;continue;}
    a[i++]=p.x;a[i++]=p.z;a[i++]=p.s;a[i++]=p.ux;a[i++]=p.uz;a[i++]=p.mit;
    a[i++]=p.h;a[i++]=p.ws;a[i++]=p.wallLimit;a[i++]=+p.major;a[i++]=p.top;
  }
  return ()=>{
    let out=ref.deref();
    if(!out){
      out=[];
      if(links)for(let j=0;j<a.length;j+=2)out.push({id:a[j],s:a[j+1]});
      else for(let j=0;j<a.length;j+=11)out.push({
        x:a[j],z:a[j+1],s:a[j+2],ux:a[j+3],uz:a[j+4],mit:a[j+5],
        h:a[j+6],ws:a[j+7],wallLimit:a[j+8],major:!!a[j+9],top:a[j+10]
      });
      ref=new WeakRef(out);
    }
    return out;
  };
}

/* ───────── 본체 ───────── */
function* build(G,R){
  const S=window.Streetscape&&!Streetscape.off&&Streetscape.ok?Streetscape:null,D=G.D,B={},FAM={};
  for(const f of ["street","street-util"]){B[f]=Kit.batch(f);for(const p of Kit.families[f].parts)FAM[p.id]=B[f];}
  API.batches=B;
  // 숨기는 거리(m): 엔진 기본값은 덩치로 정해 바닥 뚜껑과 가는 기둥에는 너무 멀다. 화면에서 두세 점보다 작아지는 곳에서 끊는다
  const FARS=[[/^(manhole|gully|trench)/,130],[/^(valve-cover|arrow|num-)/,80],[/^to-/,110],[/^road-stud/,60],[/^(tactile|wheelstop|delineator|hydrant|ext-box)/,210],[/^(bollard|cone|sandbag|lamp-wall)/,170],[/^(speedbump|lamp-bollard|grit-box|sign-|chevron|mirror|drum|work-sign|barr)/,300],[/^(cabinet|comm-box|cctv|sos|transformer|lamp-garden|flag|banner|fence|ev-)/,430],[/^lamp-/,620]];
  const FAR={};for(const id in FAM)FAR[id]=(FARS.find(e=>e[0].test(id))||[])[1];
  const put=(id,x,y,z,o)=>{const b=FAM[id];if(!b)return -1;cnt("n:"+id);return b.put(id,x,y,z,{far:FAR[id],...o});};
  // streetscape.js 가 먼저 놓은 부품의 자리 [x, z]
  const placed=id=>{const f=Kit.families.street,k=f.idx.get(id),o=[];for(let i=0;i<f.n;i++)if(f.on[i]&&f.part[i]===k)o.push([f.rows[i*12],f.rows[i*12+2]]);return o;};
  const surf=(x,z)=>R.surfaceH(x,z),road=(x,z)=>R.vehH(x,z);
  // 비탈에서는 낮은 쪽에 맞춘다(기초가 뜨지 않게)
  const low=(x,z,r)=>Math.min(surf(x,z),surf(x+r,z),surf(x-r,z),surf(x,z+r),surf(x,z-r));
  const inCampus=campusTest(D.campus||[]);
  const PADS=(window.SportsPads?.pads||[]).filter(p=>p.P).map(p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const q of p.P){a=Math.min(a,q[0]);b=Math.min(b,q[1]);c=Math.max(c,q[0]);d=Math.max(d,q[1]);}return {P:p.P,b:[a,b,c,d]};});
  // 다른 모듈이 일부러 비워 둔 곳: 정문 광장, 운동장, 광장 포장(landmarks 가 등과 화분을 직접 놓는다)
  const shut=(x,z)=>!!window.GatePlaza?.onPaving?.(x,z,.4)||PADS.some(p=>x>p.b[0]&&x<p.b[2]&&z>p.b[1]&&z<p.b[3]&&pip(x,z,p.P));
  const plaza=(x,z)=>window.Landmarks?.plazaFloor?.(x,z)!=null;
  // 다른 부품 상자 묶음(난간, 의자, 자전거, 바위 따위)이 먼저 놓은 자리. 긴 것은 1m 마다 찍어 둔다
  const OTH=new Map();
  for(const [n,f] of Object.entries(Kit.families)){if(B[n]||!f.rows)continue;for(let i=0;i<f.n;i++){if(i%200===0)yield;if(!f.on[i])continue;const p=f.parts[f.part[i]],a=i*12,W=f.rows,tall=(p.mode>1?W[a+9]:(p.box[4]-p.box[1])*W[a+9]);if(tall<.35)continue;
    const L=p.mode?W[a+8]:(p.box[3]-p.box[0])*W[a+8],D2=(p.mode===3?W[a+10]:(p.box[5]-p.box[2])*W[a+10])/2,qx=W[a+4],qy=W[a+5],qz=W[a+6],qw=Math.sqrt(Math.max(0,1-qx*qx-qy*qy-qz*qz)),ax=1-2*(qy*qy+qz*qz),az=2*(qx*qz-qw*qy),m=Math.max(1,Math.min(40,Math.round(L/1.2))),e=Math.min(1.2,Math.max(D2,L/m/2));
    // Each cell stores x, z and radius together, including samples along long rails.
    for(let j=0;j<m;j++){const d=((j+.5)/m-.5)*L,x=f.ball[i*4]+ax*d,z=f.ball[i*4+2]+az*d,k=Math.floor(x/4)*65536+Math.floor(z/4);
      let cell=OTH.get(k);if(!cell){cell=[];OTH.set(k,cell);}cell.push(x,z,e);
    }
  }}
  const clash=(x,z,r)=>{
    if(!OTH.size)return false;
    const a=Math.floor(x/4),b=Math.floor(z/4);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const cell=OTH.get((a+i)*65536+b+j);if(!cell)continue;
      for(let k=0;k<cell.length;k+=3){
        const dx=cell[k]-x,dz=cell[k+1]-z,reach=cell[k+2]+r;
        if(Math.abs(dx)<reach&&Math.abs(dz)<reach&&Math.hypot(dx,dz)<reach)return true;
      }
    }
    return false;
  };
  const free=(x,z,r,o)=>!shut(x,z)&&!clash(x,z,r)&&uneven(x,z,Math.min(r,.5))<.42&&(S?S.ok(x,z,r,o):!R.isRoad(x,z)&&!R.isCrosswalk(x,z)&&!G.buildingAt(x,z,r));
  const use=(x,z,r)=>S?.use(x,z,r);
  const uneven=(x,z,r)=>{const h=[surf(x,z),surf(x+r,z),surf(x-r,z),surf(x,z+r),surf(x,z-r)];return Math.max(...h)-Math.min(...h);};
  // 44-1동 앞 볼라드와 농생대 진입금지 표지는 1m 보도 칸 안이지만 포장 끝을 벗어난다.
  const support=(id,x,z)=>{
    if(!R.fixtureH)return;
    // 낮아지는 보도의 실측 높이(cm). 1m 단위 보도 판정은 모두 20cm다.
    if(id==="lamp-bollard"&&Math.abs(x-513.01)<.02&&Math.abs(z-191.54)<.02)return R.fixtureH(x,z,8);
    if(id==="sign-oneway"&&Math.abs(x+164.45)<.01&&Math.abs(z-166.105)<.01)return R.fixtureH(x,z,8);
    if(id==="lamp-garden"){
      if(Math.abs(x-45.05)<.02&&Math.abs(z+422.65)<.02)return R.fixtureH(x,z,12);
      if(Math.abs(x-590.17)<.02&&Math.abs(z+69.64)<.02)return R.fixtureH(x,z,10);
      if(Math.abs(x+221.35)<.02&&Math.abs(z+422.93)<.02)return R.fixtureH(x,z,11);
    }
    if(id==="bollard-steel"&&Math.abs(x-69.99)<.02&&Math.abs(z-744.19)<.02||
       id==="sign-noentry"&&Math.abs(x+158.33)<.02&&Math.abs(z-540.8)<.02)return R.fixtureH(x,z,"ground");
  };
  const stand=(id,x,z,yaw,r,o={})=>{const y=support(id,x,z)??low(x,z,Math.min(r,.5));put(id,x,y,z,{yaw:yaw+jit(x,z,1)*.02,...o});use(x,z,r);(API.list[id]||(API.list[id]=[])).push([x,z]);return y;};
  const CH=R.chains?R.chains():[],RUNS=R.runs?R.runs():[],CW=R.crossings?R.crossings():[],JN=R.junctions?R.junctions():[],CALM=R.trafficCalming?R.trafficCalming():[];
  const nearCW=streetSearch(CW,true);
  // 인도 줄 위의 점
  const onRun=(P,s)=>{if(s<P[0].s||s>P[P.length-1].s)return null;let k=0,h=P.length-1;while(h-k>1){const m=(k+h)>>1;if(P[m].s<s)k=m;else h=m;}const a=P[k],b=P[k+1],f=Math.max(0,Math.min(1,(s-a.s)/((b.s-a.s)||1))),L=(p,q)=>p+(q-p)*f;
    const ux=L(a.ux,b.ux),uz=L(a.uz,b.uz),l=Math.hypot(ux,uz)||1;return {x:L(a.x,b.x),z:L(a.z,b.z),ux:ux/l,uz:uz/l,h:L(a.h,b.h),ws:L(a.ws,b.ws),mit:L(a.mit,b.mit),major:a.major};};
  const side=(q,d)=>[q.x+q.ux*d*q.mit,q.z+q.uz*d*q.mit];// 길 가운데에서 바깥으로 d
  // 차도 사슬 위의 점. rx,rz 는 진행 방향 오른쪽
  const at=(c,s)=>{const A=c.S;let k=0,h=A.length-1;while(h-k>1){const m=(k+h)>>1;if(A[m].s<s)k=m;else h=m;}const a=A[k],b=A[Math.min(A.length-1,k+1)],f=Math.max(0,Math.min(1,(s-a.s)/((b.s-a.s)||1))),L=(p,q)=>p+(q-p)*f;
    let tx=L(a.tx,b.tx),tz=L(a.tz,b.tz);const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;return {x:L(a.x,b.x),z:L(a.z,b.z),tx,tz,rx:-tz,rz:tx,a:a.a,h:L(a.a.h,b.a.h)};};
  // 가장 가까운 차도. Roads.roadAt 은 차도 위에서만 답하므로 길가 자리에는 이것을 쓴다. nx,nz 는 길에서 이 점 쪽, side 는 사슬 진행 방향의 오른쪽이면 +1
  // Prefer the existing road index. Keep a fallback for cached older Roads.
  const RG=R.nearestRoadVertex?null:new Map(),RC=12,vertex={};
  if(RG)for(const c of CH){yield;c.S.forEach((q,k)=>{const g=Math.floor(q.x/RC)*65536+Math.floor(q.z/RC);(RG.get(g)||RG.set(g,[]).get(g)).push([c,k]);});}
  const roadNear=(x,z,max=20)=>{let c=null,k=0;
    if(!RG){
      const seed=R.nearestRoadVertex(x,z,max,vertex);
      if(!seed)return null;
      c=seed.c;k=seed.k;
    }else{
      let bd=max*max;const gx=Math.floor(x/RC),gz=Math.floor(z/RC),n=Math.ceil(max/RC);
      for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
        const cell=RG.get((gx+i)*65536+gz+j);if(!cell)continue;
        for(const e of cell){const q=e[0].S[e[1]],d=(q.x-x)**2+(q.z-z)**2;if(d<bd){bd=d;c=e[0];k=e[1];}}
      }
    }
    let m=null;if(c)for(let i=Math.max(0,k-1);i<=k&&i<c.S.length-1;i++){const A=c.S[i],b=c.S[i+1],dx=b.x-A.x,dz=b.z-A.z,l=Math.hypot(dx,dz)||1e-6,t=Math.max(0,Math.min(1,((x-A.x)*dx+(z-A.z)*dz)/(l*l))),px=A.x+dx*t,pz=A.z+dz*t,d=Math.hypot(px-x,pz-z);
      if(!m||d<m.dist)m={c,s:A.s+(b.s-A.s)*t,x:px,z:pz,dist:d,tx:dx/l,tz:dz/l,a:A.a,half:A.a.h,major:A.a.major};}
    if(m){m.side=(z-m.z)*m.tx-(x-m.x)*m.tz<0?-1:1;m.nx=-m.tz*m.side;m.nz=m.tx*m.side;}return m;};
  const FLUSH=[];// 바닥에 묻히는 것: 마지막에 한꺼번에 노면에 맞춘다
  const flush=(id,x,z,yaw,rx,rz,kind,o={})=>{FLUSH.push({id,x,z,yaw,rx,rz,kind,...o});};
  const sign=(id,x,z,fx,fz,hp,top)=>{const y=support(id,x,z)??surf(x,z),o={yaw:yawOf(fx,fz)+jit(x,z,2)*.05,wall:1};put("sign-post",x,y,z,{size:[.1,hp+top,1]});put(id,x,y+hp,z,o);put("sign-back",x,y+hp,z,o);use(x,z,.35);(API.list[id]||(API.list[id]=[])).push([x,z]);};
  const LAMP=0x444b50,GREY=0x8b9296;

  /* ── 1. 노면에 그린 맨홀과 빗물받이 ── */
  const holes=streetPoints(8);
  function* decals(){
    const me=R.root?.children.find(o=>o.name==="roads-decal"),g=me?.geometry;if(!g?.index)return;
    // Collapse only the replaced triangles. Positions and UVs stay read-only.
    const view=window.MemDiet?.batchView||(a=>a.array);
    const p=view(g.attributes.position),uv=view(g.attributes.uv),ix=g.index.array,cell=new Map(),found=[];let cut=0;
    const neighbors=[0,1,-1,65536,-65536,65537,-65537,65535,-65535];
    let fresh=null;
    for(let t=0;t<ix.length;t+=3){
      if(t%768===0)yield;
      const a=ix[t],b=ix[t+1],c=ix[t+2],u=(uv[a*2]+uv[b*2]+uv[c*2])/3,v=(uv[a*2+1]+uv[b*2+1]+uv[c*2+1])/3;
      if(v>.5||u>.5||a===b)continue;// 아틀라스 아래 줄의 왼쪽 두 칸이 맨홀, 빗물받이
      const gully=u>.25,x0=p[a*3],z0=p[a*3+2],u1=uv[b*2]-uv[a*2],v1=uv[b*2+1]-uv[a*2+1],u2=uv[c*2]-uv[a*2],v2=uv[c*2+1]-uv[a*2+1],det=u1*v2-u2*v1;
      ix[t+1]=ix[t+2]=ix[t];cut++;
      if(Math.abs(det)<1e-4)continue;
      const x1=p[b*3]-x0,z1=p[b*3+2]-z0,x2=p[c*3]-x0,z2=p[c*3+2]-z0,xu=(x1*v2-x2*v1)/det,xv=(x2*u1-x1*u2)/det,zu=(z1*v2-z2*v1)/det,zv=(z2*u1-z1*u2)/det;
      const du=(gully?.375:.125)-uv[a*2],dv=.25-uv[a*2+1],x=x0+xu*du+xv*dv,z=z0+zu*du+zv*dv,k=Math.floor(x/2)*65536+Math.floor(z/2);
      // A new quad's second half has no other match. Clipped or merged
      // centres still use the full ordered search.
      if(fresh&&fresh.gully===gully&&fresh.x===x&&fresh.z===z){fresh.area=Math.max(fresh.area,Math.abs(det));continue;}
      // Most neighbours are empty. Keep the previous search order when
      // clipped triangles put more than one centre within reach.
      let had=null;
      for(const d of neighbors){
        const bucket=cell.get(k+d);if(!bucket)continue;
        for(const e of bucket)if(e.gully===gully&&((e.x===x&&e.z===z)||Math.hypot(e.x-x,e.z-z)<.3))had=e;
      }
      const area=Math.abs(det);if(had){fresh=null;if(area>had.area)Object.assign(had,{x,z,area});continue;}
      const e={gully,x,z,area,yaw:yawOf(xv,zv),w:Math.hypot(xu,zu)*.25};fresh=e;found.push(e);(cell.get(k)||cell.set(k,[]).get(k)).push(e);
    }
    g.index.needsUpdate=true;cnt("decalTris",cut);
    // Keep rigid rims off seams. Require a matching type and source centre
    // within 1 cm so other road layouts keep their own markings.
    const seats=new Map([
      [-1037,[-1037,-324.7,0.5,-0.5]],
      [-997,[-996.63,-1105.76,0.15,-0.45]],
      [-1106,[-1105.64,-522.44,-0.1,0]],
      [311,[310.85,-347.48,0.45,0.05]],
      [972,[971.92,-636.92,0.6,0.1]],
      [-626,[-625.97,-892.31,-0.4,-0.3]],
      // Rectangular drains move along their kerb.
      [166,[166.31,-1179.82,-.06,.44,true]],
      [-111,[-111.10,155.64,.70,-.69,true]],
      [736,[735.58,-629.91,.84,-.37,true]]
    ]);
    let n=0;for(const e of found){
      if(n++%24===0)yield;
      const s=seats.get(Math.round(e.x));
      if(s&&e.gully===!!s[4]&&Math.abs(e.x-s[0])<.01&&Math.abs(e.z-s[1])<.01){e.x+=s[2];e.z+=s[3];}
      if(G.buildingAt(e.x,e.z,0))continue;
      if(e.gully)flush("gully",e.x,e.z,e.yaw,.20*e.w/.42,.40*e.w/.42,"gutter",{s:e.w/.42});
      else{holes.add(e.x,e.z);flush("manhole-round",e.x,e.z,e.yaw,.36,.36,"road");}
    }
  }

  /* ── 2. 보도의 맨홀, 통신구, 제수변 ── */
  function* covers(){
    for(const r of RUNS){const P=r.pts;if(!P||P.length<2)continue;
      for(let s=P[0].s+5+H(P[0].x,P[0].z,4)*18;s<P[P.length-1].s-4;){yield;const q=onRun(P,s),h=H(q.x,q.z,5);s+=24+h*22;
        if(!inCampus(q.x,q.z)||nearCW(q.x,q.z,5+q.h))continue;
        const [id,rx,rz]=q.ws<1.35||h<.36?["valve-cover",.2,.2]:h<.70?["manhole-conc",.42,.42]:["manhole-tel",.48,.34];if(q.ws<rx*2+.3)continue;
        const d=q.h+.18+rx+H(q.x,q.z,6)*(q.ws-.36-2*rx),[x,z]=side(q,d);if(!R.isSidewalk(x,z)||shut(x,z)||G.buildingAt(x,z,.4)||holes.near(x,z,3))continue;
        holes.add(x,z);flush(id,x,z,yawOf(q.ux,q.uz)+(id==="manhole-tel"?Math.PI/2:0),rx,rz,"walk");}}
  }

  /* ── 3. 다른 모듈의 옛 모양 ── */
  const hyd=[],cabs=[],cams=[],grits=[],mirrors=[],bells=[];
  const toRoad=(x,z,d=0)=>{const a=roadNear(x,z);return a?yawOf(-a.nx,-a.nz):d;};
  // details.js 가 [x, z] 로 적어 둔 자리에 세운 작은 묶음(기둥 메시 + 글자 메시)
  const SP=window.ASSETS?.spots||{},group=(x,z)=>G.scene.children.find(o=>o.isGroup&&o.children.length===2&&Math.abs(o.position.x-x)<.01&&Math.abs(o.position.z-z)<.01);
  function* oldProps(){
    // details.js: 셔틀 길의 소화전, 정류장 볼라드, 차도 맨홀(InstancedMesh, 크기로 알아본다)
    const v=new T.Vector3(),m=new T.Matrix4();
    for(const o of G.scene.children.slice()){
      if(!o.isInstancedMesh||o.material!==window.ASSETS?._lib?.MAT||!o.count)continue;
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const b=o.geometry.boundingBox,w=b.max.x-b.min.x,h=b.max.y-b.min.y,is=(a,c)=>Math.abs(w-a)<.025&&Math.abs(h-c)<.025;
      const kind=is(.42,.96)?"hyd":is(.19,.80)?"boll":is(.84,.05)?"hole":null;if(!kind)continue;
      for(let i=0;i<o.count;i++){yield;o.getMatrixAt(i,m);if(!m.elements[0]&&!m.elements[2])continue;v.setFromMatrixPosition(m);const {x,z}=v;
        if(kind==="hyd"){// 노선 가운데에서 잰 자리라 넓은 길에서는 차도 위였다. 연석 바깥으로 옮긴다
          let q=[x,z];if(R.isRoad(x,z)||R.isCrosswalk(x,z)){const a=roadNear(x,z);q=a&&[.55,.8,1.4,2.2].map(d=>[a.x+a.nx*(a.half+d),a.z+a.nz*(a.half+d)]).find(e=>free(e[0],e[1],.28,{path:true}))||null;}
          if(q&&!near(hyd,q[0],q[1],20)){hyd.push(q);stand("hydrant",q[0],q[1],toRoad(q[0],q[1]),.25);}}
        else if(kind==="boll"){if(!R.isRoad(x,z)&&!R.isCrosswalk(x,z)&&!shut(x,z))put("bollard-steel",x,surf(x,z),z,{yaw:H(x,z,1)*6.28});}
        else if(R.isRoad(x,z)&&!holes.near(x,z,9)&&!nearCW(x,z,3)){holes.add(x,z);flush("manhole-round",x,z,H(x,z,1)*6.28,.36,.36,"road");}}
      o.count=0;o.visible=false;cnt("old:"+kind);
    }
    // 셔틀 정류장 기둥(지름 24cm 원통)을 표지판으로. 묶음 그림이면 그 묶음만 감춘다
    const poles=(G.STOPS||[]).map(s=>s.pole).filter(Boolean),im=(window.RealDetails?.stopInst||[]).find(e=>poles.includes(e.src[0]));
    if(im)im.im.visible=false;for(const o of poles)o.visible=false;
    const bus=placed("sign-bus");
    for(const s of G.STOPS||[]){yield;let [x,z]=s.c;const a=roadNear(x,z);
      if(a&&near(bus,x,z,1.3)){const k=[1.9,-1.9,2.8,-2.8].find(k=>!R.isRoad(x+a.tx*k,z+a.tz*k)&&!near(bus,x+a.tx*k,z+a.tz*k,1.3)&&free(x+a.tx*k,z+a.tz*k,.4,{path:true}));if(!k)continue;x+=a.tx*k;z+=a.tz*k;}
      if(shut(x,z)&&!R.isSidewalk(x,z))continue;stand("sign-shuttle",x,z,a?yawOf(-a.tx*a.side,-a.tz*a.side):0,.4);}// 오는 차를 마주 본다
    // 가로등 사이 현수막(details.js): 천과 글은 그대로 두고 가는 원통 기둥만 아연도금 기둥으로
    for(const [x,z] of SP.banner||[]){yield;const g=group(x,z);if(!g?.visible)continue;g.children[0].visible=false;const yaw=g.rotation.y;
      for(const k of [-2.4,2.4]){const px=x+Math.cos(yaw)*k,pz=z-Math.sin(yaw)*k,y=surf(px,pz);put("sign-post",px,y,pz,{yaw,size:[.1,Math.max(2,g.position.y+3.2-y),1]});}}
  }
  // real-details.js 는 300m 칸마다 한 메시로 합쳐 그린다. 자리 목록을 보고 그 둘레 삼각형만 접은 뒤 새 부품을 세운다
  function* realItems(){
    const RD=window.RealDetails;if(!RD?.chunks||!RD.list)return;
    const KIND={grit:["grit-box",.8],hyd:["hydrant",.32],ext:["ext-box",.34],cab:["cabinet",.72],cctv:["cctv-pole",.95],mirror:["mirror",.55],manhole:["manhole-conc",.42],bollard:["bollard-steel",.2],charger:["ev-charger",.72]},want=[];
    for(const it of RD.list())if(KIND[it.id])want.push({it,id:KIND[it.id][0],r:KIND[it.id][1],nx:0,nz:0,pts:[]});
    for(const c of RD.chunks.values()){
      const g=c.m?.geometry,P=g?.attributes.position,L=want.filter(w=>Math.abs(w.it.x-c.cx)<160&&Math.abs(w.it.z-c.cz)<160);if(!P||!L.length||g.index)continue;
      const a=P.array;let hit=0;
      for(let t=0;t<a.length;t+=9){if(t%18432===0)yield;const x=(a[t]+a[t+3]+a[t+6])/3,z=(a[t+2]+a[t+5]+a[t+8])/3;
        for(const w of L){if(Math.abs(x-w.it.x)>w.r||Math.abs(z-w.it.z)>w.r||Math.hypot(x-w.it.x,z-w.it.z)>w.r)continue;
          // 옆면 법선으로 놓인 방향을 읽어 둔다
          const e1=a[t+3]-a[t],e2=a[t+5]-a[t+2],f1=a[t+6]-a[t],f2=a[t+8]-a[t+2],y1=a[t+4]-a[t+1],y2=a[t+7]-a[t+1],nx=y1*f2-e2*y2,ny=e2*f1-e1*f2,nz=e1*y2-y1*f1;
          if(Math.abs(ny)<.2*Math.hypot(nx,nz)&&!w.nx&&!w.nz){const l=Math.hypot(nx,nz);w.nx=nx/l;w.nz=nz/l;}
          w.pts.push(a[t],a[t+2]);a[t+3]=a[t+6]=a[t];a[t+4]=a[t+7]=a[t+1];a[t+5]=a[t+8]=a[t+2];hit++;break;}}
      if(hit){P.needsUpdate=true;cnt("oldTris",hit);}
    }
    for(const w of want){yield;if(!w.pts.length)continue;const {x,z}=w.it;let yaw=toRoad(x,z);
      if(w.nx||w.nz){// 넓은 쪽이 앞이다. 두 앞뒤 가운데 길을 보는 쪽
        let a=0,b=0;for(let i=0;i<w.pts.length;i+=2){const dx=w.pts[i]-x,dz=w.pts[i+1]-z;a=Math.max(a,Math.abs(dx*w.nx+dz*w.nz));b=Math.max(b,Math.abs(dx*w.nz-dz*w.nx));}
        const [fx,fz]=a<b?[w.nx,w.nz]:[w.nz,-w.nx],f=Math.cos(yawOf(fx,fz)-yaw)<0?-1:1;yaw=yawOf(fx*f,fz*f);}
      if(w.id==="manhole-conc"){flush(w.id,x,z,yaw,.42,.42,"walk",{must:1});continue;}
      stand(w.id,x,z,yaw,Math.min(w.r,.6),w.id==="cabinet"?{c:0xb4b9b4}:w.id==="cctv-pole"?{c:GREY}:w.id==="grit-box"?{c:0xe3ab1f}:{});
      ({hydrant:hyd,cabinet:cabs,"cctv-pole":cams,"grit-box":grits,mirror:mirrors})[w.id]?.push([x,z]);
    }
  }

  /* ── 4. 전기, 안전 설비 ── */
  function* utilities(){
    // 가로등 분전함과 통신함: 인도 바깥 끝, 270m 넘게 떨어뜨려
    for(const r of RUNS){const P=r.pts;if(!P||P.length<2)continue;
      for(let s=P[0].s+9;s<P[P.length-1].s-6;s+=22){yield;const q=onRun(P,s);if(!inCampus(q.x,q.z)||near(cabs,q.x,q.z,270)||nearCW(q.x,q.z,7))continue;
        for(const d of [q.h+q.ws+.62,q.h+q.ws-.42]){const [x,z]=side(q,d);if(d<q.h+q.ws&&q.ws<2.4||!free(x,z,.55,{path:true}))continue;
          const yaw=yawOf(-q.ux,-q.uz);cabs.push([x,z]);stand("cabinet",x,z,yaw,.5,{c:[0xb9bdb8,0x9fa6a2,0xd2d3cb][Math.floor(H(x,z,3)*3)]});
          const x2=x-q.uz*1.25,z2=z+q.ux*1.25;if(H(x,z,4)<.6&&free(x2,z2,.5,{path:true}))stand("comm-box",x2,z2,yaw,.5,{c:0xcbcec8});
          break;}}}
    // CCTV: 횡단보도 옆 인도, 건널목을 보게
    for(const o of CW){yield;if(!inCampus(o.x,o.z)||near(cams,o.x,o.z,150))continue;const l=Math.hypot(...o.dir)||1,tx=o.dir[0]/l,tz=o.dir[1]/l;
      out:for(const [bx,bz] of o.banks){const w=Math.hypot(bx-o.x,bz-o.z)||1,nx=(bx-o.x)/w,nz=(bz-o.z)/w;
        for(const k of [1,-1])for(const [a,b] of [[3.2,.55],[4.6,.55],[3.2,1.9],[6,1.9]]){const x=bx+nx*b+tx*k*(o.width/2+a-1.8),z=bz+nz*b+tz*k*(o.width/2+a-1.8);
          if(R.isRoad(x,z)||!free(x,z,.32,{path:true}))continue;cams.push([x,z]);stand("cctv-pole",x,z,yawOf(o.x-x,o.z-z),.35,{c:H(x,z,3)<.5?GREY:0xd6d8d6});break out;}}}
    // 비상벨: 인도와 보행로를 따라 230m 간격
    const bell=(x,z,fx,fz)=>{if(near(bells,x,z,230)||near(cams,x,z,28)||plaza(x,z)||!free(x,z,.34,{path:true}))return false;bells.push([x,z]);stand("sos-pole",x,z,yawOf(fx,fz),.35);return true;};
    for(const r of RUNS){const P=r.pts;if(!P||P.length<2)continue;for(let s=P[0].s+14;s<P[P.length-1].s-6;s+=26){yield;const q=onRun(P,s);if(!inCampus(q.x,q.z)||nearCW(q.x,q.z,6))continue;const [x,z]=side(q,q.h+q.ws+.35);bell(x,z,-q.ux,-q.uz);}}
    for(const {P,w} of yield* loadWalks()){
      for(let i=0;i<P.length;i+=12){yield;
        const x=P[i],z=P[i+1],tx=P[i+2],tz=P[i+3];
        if(inCampus(x,z))bell(x-tz*(w/2+.4),z+tx*(w/2+.4),tz,-tx);
      }
    }
    // 소화전: 인도 연석 쪽, 이미 있는 것에서 120m 넘게
    for(const r of RUNS){const P=r.pts;if(!P||P.length<2)continue;for(let s=P[0].s+11;s<P[P.length-1].s-6;s+=17){yield;const q=onRun(P,s);if(!inCampus(q.x,q.z)||near(hyd,q.x,q.z,120)||nearCW(q.x,q.z,6))continue;
      const [x,z]=side(q,q.h+.55);if(!free(x,z,.3,{path:true}))continue;hyd.push([x,z]);stand("hydrant",x,z,yawOf(-q.ux,-q.uz),.25);flushNear(x,z,q);}}
    // 지상 변압기: 큰 건물 옆, 출입구 반대쪽 벽에서 2.1m, 찻길에서 가까운 평지
    const tr=[],nearDoor=streetSearch(S?.doors||[]);
    const area=b=>{let s=0;for(let i=0,j=b.p.length-1;i<b.p.length;j=i++)s+=b.p[j][0]*b.p[i][1]-b.p[i][0]*b.p[j][1];return Math.abs(s/2);};
    for(const b of G.B.filter(b=>b.inCampus&&b.p&&!b.collapsed&&area(b)>1100).sort((a,b)=>area(b)-area(a))){yield;if(tr.length>=18)break;if(near(tr,b.c[0],b.c[1],130))continue;let best=null;
      for(let i=0;i<b.p.length;i++){const a=b.p[i],c=b.p[(i+1)%b.p.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<7)continue;let nx=-(c[1]-a[1])/L,nz=(c[0]-a[0])/L;const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;if(pip(mx+nx*.7,mz+nz*.7,b.p)){nx=-nx;nz=-nz;}
        for(const t of [.5,.25,.75]){const x=a[0]+(c[0]-a[0])*t+nx*2.1,z=a[1]+(c[1]-a[1])*t+nz*2.1,ra=roadNear(x+nx*4,z+nz*4,26);if(!ra||ra.dist-ra.half<-3||nearDoor(x,z,9)||plaza(x,z)||!free(x,z,1.3,{}))continue;
          const f=ra.dist+(ra.major?25:0);if(!best||f<best.f)best={f,x,z,nx,nz};}}
      if(!best)continue;tr.push([best.x,best.z]);stand("transformer",best.x,best.z,yawOf(best.nx,best.nz),1.1,{c:H(best.x,best.z,2)<.75?0x3f5c49:0x9aa39a});
      const x=best.x+best.nz*1.75,z=best.z-best.nx*1.75;if(free(x,z,.5,{}))stand("comm-box",x,z,yawOf(best.nx,best.nz),.5,{c:0xb7bcb6});}
  }
  const flushNear=(x,z,q)=>{// 소화전 옆 제수변 뚜껑
    const px=x-q.uz*.9,pz=z+q.ux*.9;if(R.isSidewalk(px,pz)&&!holes.near(px,pz,1.2)){holes.add(px,pz);flush("valve-cover",px,pz,yawOf(q.ux,q.uz),.2,.2,"walk");}};

  /* ── 5. 비탈길과 굽은 길 ── */
  function* bends(){
    const rails=S?.rails||[],posts=[];
    for(const c of CH){const mid=c.S[Math.floor(c.S.length/2)].a;if(!mid.camp||c.len<36)continue;
      // 제설함: 비탈이 6.5% 를 넘는 길가. 학교 이야기에 염화칼슘으로 가로수가 상한다는 기록이 있다
      for(let s=16;s<c.len-16;s+=14){yield;const a=at(c,s-8),b=at(c,s+8),p=at(c,s);if(Math.abs(road(a.x,a.z)-road(b.x,b.z))/16<.065||near(grits,p.x,p.z,165))continue;
        for(const k of [1,-1]){
          let done=false;
          for(const d of [.95,1.5,2.6]){
            const x=p.x+p.rx*k*(p.h+d),z0=p.z+p.rz*k*(p.h+d);
            // These two outside slots straddle the curb. Keep both feet on
            // one surface before checking clearance and sampling the slope.
            let z=z0;
            if(Math.abs(x-294.13)<.02&&Math.abs(z0+472.31)<.02)z+=.30;
            else if(Math.abs(x-22.34)<.02&&Math.abs(z0+446.05)<.02)z-=1.10;
            if(!free(x,z,.68,{path:true,slope:true}))continue;
            grits.push([x,z]);
            lean("grit-box",x,z,yawOf(-p.rx*k,-p.rz*k),.6,{c:H(x,z0,2)<.7?0xe3ab1f:0x3f7a50});
            done=true;break;
          }
          if(done)break;
        }
      }
      // 굽이: 18m 사이에 방향이 얼마나 도는가
      let run=null;const list=[];
      for(let s=12;s<c.len-12;s+=3){yield;const a=at(c,s-9),b=at(c,s+9),g=Math.atan2(a.tx*b.tz-a.tz*b.tx,a.tx*b.tx+a.tz*b.tz)*57.3,k=Math.sign(g);
        if(Math.abs(g)>14){if(!run||run.k!==k){run={k,s0:s,s1:s,g:0,s};list.push(run);}run.s1=s;if(Math.abs(g)>Math.abs(run.g)){run.g=g;run.s=s;}}else run=null;}
      for(const b of list){yield;const out=-b.k,p=at(c,b.s);// 오른쪽으로 돌면 바깥은 왼쪽
        const outer=(q,ds,r)=>{for(const d of ds){const x=q.x+q.rx*out*(q.h+d),z=q.z+q.rz*out*(q.h+d);if(free(x,z,r,{path:true,slope:true}))return [x,z];}return null;};
        if(Math.abs(b.g)>40&&!near(mirrors,p.x,p.z,75)&&!nearCW(p.x,p.z,6)){const e=outer(p,[.75,1.4,2.2,3],.3);if(e){mirrors.push(e);stand("mirror",e[0],e[1],yawOf(-p.rx*out,-p.rz*out),.3);}}
        if(Math.abs(b.g)>22&&mid.major)for(let s=b.s0;s<=b.s1+4;s+=8){const q=at(c,Math.min(c.len,s));if(near(mirrors,q.x,q.z,4)||nearCW(q.x,q.z,5))continue;const e=outer(q,[.5,1.1,2.0],.24);
          if(e){const f=b.k>0?-1:1;stand("chevron",e[0],e[1],yawOf(q.tx*f,q.tz*f)-out*f*.18,.25);posts.push(e);}}// 화살표는 앞에서 볼 때 오른쪽을 가리킨다
        if(!mid.one&&mid.major)for(let s=b.s0-6;s<=b.s1+6;s+=4){if(s<4||s>c.len-4)continue;const q=at(c,s);if(!nearCW(q.x,q.z,3)&&R.isRoad(q.x,q.z))flush("road-stud",q.x,q.z,yawOf(q.tx,q.tz),.05,.05,"road",{top:1});}}
      // 시선유도표지: 인도 없는 학교 길 바깥쪽 32m 마다, 가드레일이 없고 둘레에 건물이 없는 산기슭 길만
      if(c.len>120&&!mid.sw)for(let s=22;s<c.len-14;s+=32){yield;const p=at(c,s);if(near(rails,p.x,p.z,p.h+5)||near(posts,p.x,p.z,9)||nearCW(p.x,p.z,6)||[0,1,2,3,4,5,6,7].some(k=>G.buildingAt(p.x+Math.cos(k*.785)*15,p.z+Math.sin(k*.785)*15,0)))continue;
        for(const k of [-1,1]){const x=p.x+p.rx*k*(p.h+.62),z=p.z+p.rz*k*(p.h+.62);if(R.isSidewalk(x,z)||!free(x,z,.22,{path:true,slope:true}))continue;posts.push([x,z]);stand("delineator-post",x,z,yawOf(-p.tx,-p.tz),.2,{tilt:[jit(x,z,3)*.02,jit(x,z,4)*.02]});break;}}
    }
  }
  // 땅에 그냥 얹힌 것(제설함, 방호벽, 고깔)은 비탈을 따라 기운다
  function lean(id,x,z,yaw,r,o={}){const e=.35,dx=(surf(x+e,z)-surf(x-e,z))/(2*e),dz=(surf(x,z+e)-surf(x,z-e))/(2*e),k=Math.min(1,.22/Math.max(.001,Math.hypot(dx,dz)));
    _n.set(-dx*k,1,-dz*k).normalize();_q.setFromUnitVectors(UP,_n).multiply(_y.setFromAxisAngle(UP,yaw+jit(x,z,1)*.03));put(id,x,surf(x,z),z,{q:[_q.x,_q.y,_q.z,_q.w],...o});use(x,z,r);(API.list[id]||(API.list[id]=[])).push([x,z]);}

  /* ── 6. 주차장 ── */
  const BOX=new Map(),boxOf=c=>{let k=BOX.get(c);if(!k){k=[1e9,1e9,-1e9,-1e9];for(const q of c.S){k[0]=Math.min(k[0],q.x);k[1]=Math.min(k[1],q.z);k[2]=Math.max(k[2],q.x);k[3]=Math.max(k[3],q.z);}BOX.set(c,k);}return k;};
  const bumpAcross=(x,z,tx,tz,h)=>{const n=Math.max(2,Math.floor((2*h-.4))),rx=-tz,rz=tx;for(let i=0;i<n;i++){const d=(i-(n-1)/2)*1.0;flush("speedbump",x+rx*d,z+rz*d,yawOf(tx,tz),.46,.16,"road",{lone:1});}cnt("bumps");};
  function* parking(){
    const lots=new Map();for(const s of S?.stalls||[])(lots.get(s.lot)||lots.set(s.lot,[]).get(s.lot)).push(s);
    const evs=[],heads=[...lots].sort((a,b)=>b[1].length-a[1].length);
    for(const [lot,L] of heads){yield;const P=lot.p,cx=P.reduce((s,q)=>s+q[0],0)/P.length,cz=P.reduce((s,q)=>s+q[1],0)/P.length,camp=inCampus(cx,cz),id=H(cx,cz,1)<.6?"wheelstop-rubber":"wheelstop-conc";
      for(const s of L){
        yield;
        if(s.unlined)continue;
        const x=s.x-s.nx*1.92,z=s.z-s.nz*1.92;
        if(G.buildingAt(x,z,.2))continue;
        const yaw=yawOf(s.nx,s.nz),age=.3+.5*H(x,z,2);
        // A long stop can bridge a crest or disappear into a dip. Only
        // split on a bend, never on a uniform incline or between decks.
        const u=s.nz,v=-s.nx,m=road(x,z);
        const a=road(x-u*.9,z-v*.9),b=road(x+u*.9,z+v*.9);
        const bend=Math.max(Math.abs((a+b)*.5-m),
          Math.abs(road(x-u*.45,z-v*.45)-(a+m)*.5),
          Math.abs(road(x+u*.45,z+v*.45)-(b+m)*.5));
        if(bend>.02&&Math.max(Math.abs(a-m),Math.abs(b-m))<.4&&
            !G.buildingAt(x-u*.7,z-v*.7,.2)&&!G.buildingAt(x+u*.7,z+v*.7,.2)){
          // Two 60 cm stops on the wheel tracks. Fit both or neither.
          const pair={age,s:[1/3,1,1],grp:{}};
          flush(id,x-u*.7,z-v*.7,yaw,.29,.07,"road",pair);
          flush(id,x+u*.7,z+v*.7,yaw,.29,.07,"road",pair);
        }else flush(id,x,z,yaw,.8,.06,"road",{age});
      }
      if(!camp||L.length<8)continue;
      // 투광등: 서로 가장 먼 두 귀
      const C=P.map(q=>{const l=Math.hypot(q[0]-cx,q[1]-cz)||1;return [q[0]+(q[0]-cx)/l*1.3,q[1]+(q[1]-cz)/l*1.3];}).filter(q=>free(q[0],q[1],.4,{path:true,slope:true}));
      let pair=C.slice(0,1),bd=18;for(let i=0;i<C.length;i++)for(let j=0;j<i;j++){const d=Math.hypot(C[i][0]-C[j][0],C[i][1]-C[j][1]);if(d>bd){bd=d;pair=[C[i],C[j]];}}
      for(const [x,z] of pair)if(L.length>=12)stand("lamp-flood",x,z,yawOf(cx-x,cz-z),.4,{c:GREY});
      // 한 줄 안에서 두 칸을 고른다. 선을 줄이거나 지운 모서리는 옆줄 차량이 걸칠 수 있다.
      if(L.length>=12&&evs.length<5&&!near(evs,cx,cz,260))for(let i=1;i<L.length;i++){
        const a=L[i-1],b=L[i];
        if(a.corner||b.corner||a.nx!==b.nx||a.nz!==b.nz)continue;
        if(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-2.5)>.2)continue;
        const q=[a,b].map(s=>[s.x-s.nx*3.45,s.z-s.nz*3.45]);
        if(!q.every(([x,z])=>free(x,z,.42,{path:true,slope:true})))continue;evs.push([cx,cz]);q.forEach(([x,z])=>stand("ev-charger",x,z,yawOf(a.nx,a.nz),.45));
        const ex=q[1][0]+(b.x-a.x)*.62,ez=q[1][1]+(b.z-a.z)*.62;if(free(ex,ez,.3,{path:true,slope:true}))stand("ext-box",ex,ez,yawOf(a.nx,a.nz),.3);break;}
      // 들어가는 길: 고무 방지턱과 주차장 표지
      let b=[1e9,1e9,-1e9,-1e9];for(const q of P)b=[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[0]),Math.max(b[3],q[1])];let doors=0;
      for(const c of CH){if(doors>1)break;const k=boxOf(c);if(k[0]>b[2]+6||k[2]<b[0]-6||k[1]>b[3]+6||k[3]<b[1]-6)continue;let last=null;for(let s=0;s<=c.len;s+=2){const p=at(c,s);if(p.x<b[0]-6||p.x>b[2]+6||p.z<b[1]-6||p.z>b[3]+6){last=null;continue;}yield;const now=pip(p.x,p.z,P);
        if(last!==null&&now!==last&&doors<2&&s>8&&s<c.len-8&&!nearCW(p.x,p.z,8)&&!CALM.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<22)){const f=now?1:-1,q=at(c,s-f*2.5);doors++;bumpAcross(q.x,q.z,q.tx,q.tz,q.h);
          const w=at(c,s-f*5),x=w.x+w.rx*f*(w.h+.7),z=w.z+w.rz*f*(w.h+.7);if(free(x,z,.3,{path:true,slope:true}))sign("sign-parking",x,z,-w.tx*f,-w.tz*f,2.25,.33);}
        last=now;}}
    }
  }

  /* ── 7. 표지 ── */
  function* signs(){
    const np=[],put1=(id,c,s,dir,fdir,hp,top)=>{if(s<3||s>c.len-3)return false;const p=at(c,s);for(const d of [.65,1.2,1.9]){const x=p.x+p.rx*dir*(p.h+d),z=p.z+p.rz*dir*(p.h+d);if(free(x,z,.32,{path:true,slope:true})){sign(id,x,z,p.tx*fdir,p.tz*fdir,hp,top);return true;}}return false;};
    for(const c of CH){yield;const a=c.S[Math.floor(c.S.length/2)].a;if(!a.camp)continue;
      if(a.one&&c.len>34){const f=a.ow>=0?1:-1;// 일방통행: 들어가는 쪽에 화살표, 나오는 쪽에는 거꾸로 들어오는 차가 보게 진입금지
        put1("sign-oneway",c,f>0?7:c.len-7,f,-f,2.2,.33);put1("sign-noentry",c,f>0?c.len-7:7,-f,f,2.2,.33);}
      if(!a.major&&c.len>70)for(let s=34;s<c.len-20;s+=48){yield;const p=at(c,s);if(near(np,p.x,p.z,190)||nearCW(p.x,p.z,10)||H(p.x,p.z,3)>.6)continue;const f=H(p.x,p.z,4)<.5?1:-1;if(put1("sign-nopark",c,s,f,-f,2.2,.33))np.push([p.x,p.z]);}}
    for(const J of JN)if(J.nMajor>=1)for(const m of J.arms||[]){yield;const c=m.c;if(m.major||!c||c.len<30)continue;const a=c.S[Math.floor(c.S.length/2)].a,f=m.e===0?-1:1,s=m.e===0?6.5:c.len-6.5,p=at(c,s);if(!a.camp||nearCW(p.x,p.z,7)||a.one&&(a.ow>=0?1:-1)!==f||H(p.x,p.z,5)>.55)continue;put1("sign-stop",c,s,f,-f,2.15,.34);}
    // 어린이집 앞길: 어린이보호
    for(const b of G.B)if(b.inCampus&&/어린이집/.test(b.name||b.label||"")){yield;const r=roadNear(b.c[0],b.c[1],45);if(!r)continue;
      const {tx,tz,x:ox,z:oz}=r;for(const f of [1,-1])for(const back of [22,28,16]){const x=ox-tx*f*back-tz*f*(r.half+.8),z=oz-tz*f*back+tx*f*(r.half+.8);if(free(x,z,.32,{path:true,slope:true})){sign("sign-child",x,z,-tx*f,-tz*f,2.4,.36);break;}}}
    // 방향 표지: 자리와 화살표는 보행 길찾기로 한 번 계산해 적어 둔 것(DIRS)
    for(const [x0,z0,rows] of DIRS){yield;const a=roadNear(x0,z0,24);if(!a)continue;let spot=null;
      // 정류장 둘레 인도의 바깥 끝에, 길을 보고 선다
      for(const open of [1,0])if(!spot)for(const k of [2,-2,0,5,-5,8,-8,11,-11,14,-14,18,-18]){const cx=a.x+a.tx*k,cz=a.z+a.tz*k;let d=a.half+.3;while(d<a.half+8&&(R.isRoad(cx+a.nx*d,cz+a.nz*d)||R.isSidewalk(cx+a.nx*d,cz+a.nz*d)))d+=.25;
        const px=cx+a.nx*(d+.5),pz=cz+a.nz*(d+.5);if(free(px,pz,.7,{path:true,slope:true})&&(!open||free(px-a.nx*1.9,pz-a.nz*1.9,1.1,{path:true,slope:true}))){spot=[px,pz];break;}}
      if(!spot)continue;const yaw=yawOf(-a.nx,-a.nz),fx=-a.nx,fz=-a.nz,y=stand("sign-dir",spot[0],spot[1],yaw,.8,{yaw}),hx=Math.cos(yaw),hz=-Math.sin(yaw);
      rows.forEach(([to,dir],i)=>{const h=y+2.08-i*.20,o={yaw,wall:1},P=(d,k)=>[spot[0]+hx*d+fx*k,h,spot[1]+hz*d+fz*k];put("to-"+to,...P(-.12,.0128),o);
        const r=[0,-1,1,-.5,.5][dir]*Math.PI/4;/* 반각 */put("arrow",...P(.53,.0128),{wall:1,q:mul([0,Math.sin(yaw/2),0,Math.cos(yaw/2)],[0,0,Math.sin(r),Math.cos(r)])});});}
    // 옛 손가락 표지(details.js)는 새 표지가 가까이 섰을 때만 감추고, '방향 안내판 보기'(fun.js) 자리도 새 표지로 옮긴다
    const was=SP.dirsign||[],now=API.list["sign-dir"]||[];if(now.length){const keep=[];for(const p of was){yield;const g=group(p[0],p[1]);if(g&&near(now,p[0],p[1],45))g.visible=false;else keep.push(p);}SP.dirsign=[...now,...keep];}
  }
  const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];

  /* ── 8. 보행로: 정원등, 볼라드등, 광장 볼라드 ── */
  // 보행로를 2m 마다 찍은 점 [x, z, 진행 방향]. 인도, 계단, 흙길은 뺀다
  let walks=null;function* loadWalks(){if(walks)return walks;const out=[];for(let i=0;i<D.r.length;i++){yield;const r=D.r[i];if(!/^(footway|pedestrian)$/.test(r.t)||r.tu||!(r.p?.length>1)||window.CampusRoadSurvey?.ways[i]?.footway==="sidewalk"||window.CampusWalkways?.isDirtTrail?.(r,i))continue;
    const p=r.displayPath||r.p,P=[];let left=0;for(let k=1;k<p.length;k++){const a=p[k-1],b=p[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)continue;const tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;let t=left;for(;t<l;t+=2)P.push(a[0]+tx*t,a[1]+tz*t,tx,tz);left=t-l;}
    if(P.length>=16)out.push({P,w:window.CampusWalkways?.width(r,i)||2.4});}return walks=out;}
  function* paths(){
    const L=streetPoints(16),za=G.scene.getObjectByName("za-glow");
    for(const l of S?.lamps||[])L.add(l.x,l.z);
    if(za?.count){
      const M=za.instanceMatrix,a=window.MemDiet?.batchView?.(M)??M.array;
      for(let i=0;i<za.count;i++)L.add(a[i*16+12],a[i*16+14]);
    }
    const bolls=[],park=D.a.find(a=>a.n==="버들골")?.p;/*i18n-skip*/
    // 버들골 경계에서 14m 이내인 후보만 꼭짓점과 거리를 비교한다.
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for(const [x,z] of park||[]){
      x0=Math.min(x0,x-14);z0=Math.min(z0,z-14);x1=Math.max(x1,x+14);z1=Math.max(z1,z+14);
    }
    const gate=[];
    for(const w of yield* loadWalks()){
      // H takes three arguments. The original spread seeded both values with tx.
      const P=w.P,seed=H(P[0],P[1],P[2]),phase=6+seed*8;
      let last=1e9,k=seed<.5?1:-1,was=null;
      for(let j=0;j<P.length;j+=4){yield;
        const i=j/4,x=P[j],z=P[j+1],tx=P[j+2],tz=P[j+3];if(!inCampus(x,z))continue;const off=w.w/2+.42;
        // 버들골 길가는 낮은 볼라드등(학교 사진 기록), 그 밖은 정원등 26m
        const green=park&&x>=x0&&x<=x1&&z>=z0&&z<=z1&&(pip(x,z,park)||park.some(q=>Math.hypot(q[0]-x,q[1]-z)<14)),gap=green?9:26;
        if((i*2-phase+1e4)%2<2&&i*2>=phase&&(last>1e8||i*2-last>=gap)){const qx=x-tz*k*off,qz=z+tx*k*off;
          if(!L.near(qx,qz,green?6:15)&&!plaza(qx,qz)&&free(qx,qz,.26,{slope:true,path:true})){L.add(qx,qz);stand(green?"lamp-bollard":"lamp-garden",qx,qz,yawOf(tz*k,-tx*k),.25,{c:Math.hypot(qx-95,qz-150)<85?0x5d4838:0x3f464b});last=i*2;k=-k;}
          else k=-k;}
        // 넓은 보행로가 찻길과 만나는 어귀: 차가 못 들어오게 볼라드
        const on=R.isRoad(x,z)||R.isCrosswalk(x,z);if(was!==null&&on!==was&&w.w>=3.4&&!nearCW(x,z,4)&&!near(gate,x,z,5)){const f=on?-1:1;gate.push([x,z,tx*f,tz*f,w.w]);}was=on;}}
    for(const [x,z,fx,fz,w] of gate){yield;const n=Math.max(2,Math.floor(w/1.5)),kind=H(x,z,1),id=kind<.45?"bollard-granite":kind<.72?"bollard-steel":kind<.88?"bollard-u":"bollard-fold",ox=x+fx*1.5,oz=z+fz*1.5;if(near(bolls,ox,oz,7))continue;let c=0;
      for(let i=0;i<n;i++){const d=(i-(n-1)/2)*(w/n),px=ox-fz*d,pz=oz+fx*d;if(R.isRoad(px,pz)||!free(px,pz,.3,{path:true,door:true}))continue;stand(id,px,pz,yawOf(fx,fz),.2);c++;}
      if(c)bolls.push([ox,oz]);}
  }

  /* ── 9. 건물 출입구: 동 번호 기둥, 물받이, 보안등 ── */
  function* entrances(){
    const had=new Set(["60","62","63","58","16","70","1","301","71","83","900","919","3","61"]);
    const area=b=>{let s=0;for(let i=0,j=b.p.length-1;i<b.p.length;j=i++)s+=b.p[j][0]*b.p[i][1]-b.p[i][0]*b.p[j][1];return Math.abs(s/2);};
    for(const d of S?.doors||[]){yield;const b=d.b,P=(f,s)=>[d.x+d.nx*f+d.tx*s,d.z+d.nz*f+d.tz*s];if(!b.inCampus||b.collapsed)continue;
      const t=String(b.dong||"");
      let spot=null;
      if(/^\d{1,3}(-\d{1,2})?$/.test(t)&&!had.has(t))for(const open of [1,0])for(const [f,s] of [[3.8,3.2],[3.8,-3.2],[5.2,4.2],[5.2,-4.2],[2.2,5],[2.2,-5],[7,3],[7,-3]]){if(spot)break;const [x,z]=P(f,s);if(free(x,z,.5,{path:false})&&(!open||[1.3,2.6].every(e=>free(x+d.nx*e,z+d.nz*e,.7,{path:true,slope:true,door:true}))))spot=[x,z];}
      if(spot){const [x,z]=spot;
        const yaw=yawOf(d.nx,d.nz),y=stand("sign-dong",x,z,yaw,.45,{yaw}),k=t.length<3?1.85:t.length<4?1.5:.98,hx=Math.cos(yaw),hz=-Math.sin(yaw),o={yaw,wall:1,s:k};
        [...t].forEach((ch,i)=>{const a=(i-(t.length-1)/2)*.082*k;put("num-"+ch,x+hx*a+d.nx*.0445,y+1.255,z+hz*a+d.nz*.0445,o);});put("num-dong",x-hx*.10+d.nx*.0445,y+1.085,z-hz*.10+d.nz*.0445,{yaw,wall:1});}
      const big=area(b)>1000;
      if(big&&H(d.x,d.z,2)<.55||t==="925")for(const s of [-1,0,1]){const [x,z]=P(1.55,s);flush("trench-1m",x,z,yawOf(d.nx,d.nz),.45,.13,"walk",{paved:1});}// 925동 배수로와 점자블록은 로드뷰(1212805450)
      if(t==="925"){const [x,z]=P(2.4,0);flush("tactile-dot4",x,z,yawOf(d.nx,d.nz),.5,.13,"walk",{paved:1});}
      // 벽부 보안등: 본편 벽 그림(uv1)을 쓰는 건물만, 문이 있는 벽의 모서리 기둥 자리(첫 창은 모서리에서 40cm 넘게 떨어져 있다)에 땅에서 3m 로 단다.
      // 멀리 있는 벽은 창까지 한 장 그림이라 광선으로는 창을 가릴 수 없어, 창이 없는 자리만 쓴다. 유리 건물은 뺀다
      if(/glass/.test(b.style||"")||!b.mesh?.isMesh||!b.mesh.geometry.attributes.uv1||!b.mesh.visible||(b.mesh.geometry.index?.count||b.mesh.geometry.attributes.position.count)>24000||b.h<6)continue;
      let e=null;for(let i=0;i<b.p.length;i++){const a=b.p[i],c=b.p[(i+1)%b.p.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<6)continue;const tx=(c[0]-a[0])/L,tz=(c[1]-a[1])/L,k=(d.x-a[0])*tx+(d.z-a[1])*tz,off=Math.abs((d.x-a[0])*tz-(d.z-a[1])*tx);if(k>-1&&k<L+1&&off<2.5&&(!e||off<e.off))e={a,L,tx,tz,k,off};}
      if(e)for(const s of e.k<e.L/2?[.2,e.L-.2]:[e.L-.2,.2]){yield;const x=e.a[0]+e.tx*s+d.nx*1.4,z=e.a[1]+e.tz*s+d.nz*1.4,y=surf(x,z)+3;if(y>b.top-1.2||G.buildingAt(x,z,.3))continue;
        const h=plain(b.mesh,x,y,z,d.nx,d.nz,e.tx,e.tz);if(h){put("lamp-wall",h.point.x,y,h.point.z,{yaw:yawOf(d.nx,d.nz),wall:1,c:0x5c6368});break;}}}
  }
  // (x,y,z) 에서 -n 쪽 벽이 가로 24cm, 세로 45cm 만큼 평평한 맨벽인가. glz 는 유리 칸 표시(facade-instances.js)
  const ray=new T.Raycaster(),dir=new T.Vector3(),from=new T.Vector3();
  const plain=(me,x,y,z,nx,nz,tx,tz)=>{let m=null;const g=me.geometry.attributes.glz;for(const [k,v] of [[0,0],[.12,.12],[-.12,.12],[.12,-.33],[-.12,-.33]]){from.set(x+tx*k,y+v,z+tz*k);dir.set(-nx,0,-nz);ray.set(from,dir);ray.far=2.2;const hits=[];me.raycast(ray,hits);let h=null;for(const q of hits)if(!h||q.distance<h.distance)h=q;
    if(!h||h.distance<1.1||h.distance>1.75||g&&g.getW(h.face.a)>0||m&&Math.abs(h.distance-m.distance)>.02)return null;m=m||h;}return m;};

  /* ── 10. 게시대와 깃발 ── */
  function* banners(){
    // 정문에서 들어오는 큰길 가로등에 보라와 남색 깃발(문구 없음). 추정
    const lamps=(S?.lamps||[]).filter(l=>l.tall&&Math.hypot(l.x+230,l.z+484)<470&&l.z>-440&&inCampus(l.x,l.z)&&!shut(l.x,l.z)).sort((a,b)=>a.z-b.z||a.x-b.x);
    lamps.forEach((l,i)=>{put("flag",l.x,l.y+4.55,l.z,{yaw:l.ry,c:i%2?0x1d2f6b:0x4b2d7f,wall:1});});yield;
    for(const [ax,az] of [[-192,-372],[-178,170],[486,150]]){let best=null;for(const r of RUNS){const P=r.pts;if(!P||P.length<2||Math.hypot(P[0].x-ax,P[0].z-az)>400)continue;
      for(let s=P[0].s+8;s<P[P.length-1].s-8;s+=5){yield;const q=onRun(P,s),d=Math.hypot(q.x-ax,q.z-az);if(d>90||best&&d>=best.d||nearCW(q.x,q.z,9))continue;if(q.ws<2.3)continue;const [x,z]=side(q,q.h+q.ws-.8),tx=-q.uz,tz=q.ux;
        if([-3.2,-1.6,0,1.6,3.2].every(k=>free(x+tx*k,z+tz*k,.35,{path:true,slope:true})&&free(x+tx*k-q.ux*.9,z+tz*k-q.uz*.9,1.2,{path:true,slope:true}))&&Math.abs(surf(x+tx*3,z+tz*3)-surf(x-tx*3,z-tz*3))<.35)best={d,x,z,q};}}
      if(!best)continue;const {x,z,q}=best;put("banner-frame",x,Math.min(surf(x-q.uz*3,z+q.ux*3),surf(x+q.uz*3,z-q.ux*3)),z,{yaw:yawOf(-q.ux,-q.uz),size:[6.4,1,1],c:0x7f868a});for(const k of [-3,-1,1,3])use(x-q.uz*k,z+q.ux*k,.6);(API.list["banner-frame"]||(API.list["banner-frame"]=[])).push([x,z]);}
  }

  /* ── 11. 로드뷰와 사진에 적힌 자리, 공사 자재 ── */
  function* sites(){
    // 902동 앞(1212805396): 과속방지턱과 주황 경계봉
    {const a=roadNear(585.3,43.8);if(a){const {tx,tz,x:cx,z:cz}=a;bumpAcross(cx,cz,tx,tz,a.half);
      for(const k of [-1,1])for(let i=0;i<4;i++){const px=cx+a.nx*k*(a.half-.28)+tx*(i*1.5+2),pz=cz+a.nz*k*(a.half-.28)+tz*(i*1.5+2);if(R.isRoad(px,pz)&&!R.isCrosswalk(px,pz))put("delineator",px,road(px,pz),pz,{yaw:H(px,pz,1)*6,c:0xe2561f});}}}
    // 62-1동 북동 끝(1212805298)과 129동 현관 앞(1213022578)의 노란 과속방지턱. 기록은 찍은 자리와 방위뿐이라 그 앞 몇 m 로 잡았다
    for(const [x,z] of [[204,314.5],[-128,493]]){const a=roadNear(x,z,14);if(a&&R.isRoad(a.x,a.z)&&!R.isCrosswalk(a.x,a.z)&&!CALM.some(q=>Math.hypot(q.x-a.x,q.z-a.z)<14))bumpAcross(a.x,a.z,a.tx,a.tz,a.half);}yield;
    // 300동 앞 차로(1213023465): 줄지은 고깔. 44-1동 앞(1213022424)과 62-1동 남서쪽(1213022560): 줄무늬 볼라드
    const along=(x,z,px,pz,ds,n,gap,off,fn)=>{const a=roadNear(x,z);if(!a)return;const {tx,tz,x:cx,z:cz}=a,k=Math.sign((px-cx)*a.nx+(pz-cz)*a.nz)||1;
      for(let i=0;i<n;i++){const s=ds+(i-(n-1)/2)*gap;fn(cx+tx*s+a.nx*k*(a.half+off),cz+tz*s+a.nz*k*(a.half+off));}};
    along(114.7,1226.7,150,1215,6,5,3.2,-.55,(x,z)=>{if(R.isRoad(x,z)&&!R.isCrosswalk(x,z))lean("cone",x,z,H(x,z,1)*6,.3);});yield;
    along(64.5,740.2,84,757,5,5,1.6,.45,(x,z)=>{if(free(x,z,.25,{path:true}))stand("bollard-steel",x,z,0,.2);});yield;
    along(76,428.1,60,440,3,3,1.7,.45,(x,z)=>{if(free(x,z,.25,{path:true}))stand("bollard-steel",x,z,0,.2);});yield;
    // 62-1동 앞(1212805286): 옥외 소화전 함. 소화기함으로 세운다
    for(const [x,z] of [[158,352],[160,349],[155,356],[163,343]])if(free(x,z,.32,{path:true,slope:true})){stand("ext-box",x,z,toRoad(x,z),.3);break;}
    // 주차장 구석에 모아 둔 공사 자재(추정, 세 곳)
    const lots=[...new Set((S?.stalls||[]).map(s=>s.lot))].filter(l=>inCampus(l.p[0][0],l.p[0][1])).sort((a,b)=>H(a.p[0][0],a.p[0][1],8)-H(b.p[0][0],b.p[0][1],8));let yards=0;
    for(const lot of lots){if(yards>=3)break;const P=lot.p;for(let i=0;i<P.length-1&&yards<3;i++){yield;const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<9)continue;const tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L;let nx=-tz,nz=tx;if(pip(a[0]+tx*L/2+nx,a[1]+tz*L/2+nz,P)){nx=-nx;nz=-nz;}
      const o=(s,f)=>[a[0]+tx*s+nx*f,a[1]+tz*s+nz*f];if(![1.2,2.8,4.4,6].every(s=>free(...o(s,1.5),.8,{path:true})))continue;yards++;const yaw=yawOf(-nx,-nz),w=(id,s,f,q,r,c)=>{const [x,z]=o(s,f);lean(id,x,z,q,r,c==null?{}:{c});};
      w("barrier-water",1.0,1.9,yaw,.6,0xe0541d);w("barrier-water",2.65,1.95,yaw+.05,.6,0xe9e9e4);w("barrier-water",4.3,1.88,yaw-.04,.6,0xe0541d);w("drum",5.6,1.7,1.1,.3);w("drum",6.3,1.85,2.3,.3);
      w("cone",1.1,1.15,.4,.2);w("cone",1.55,1.05,1.7,.2);w("barricade-a",3.3,1.05,yaw+.12,.7);w("work-sign",5.2,.95,yaw-.2,.35);[[6.6,1.05,.2],[6.95,1.2,1.0],[6.75,1.4,.1]].forEach(([s,f,q])=>w("sandbag",s,f,yaw+q,.2,0x8d8069));
      const [fx,fz]=o(4,2.55);if(free(fx,fz,.4,{path:true,slope:true}))put("fence-panel",...(p=>[p[0],low(p[0],p[1],.4),p[1]])(o(4,2.55)),{yaw,size:[2.4,1,1],c:0xdca818});break;}}
  }

  /* ── 12. 점자블록 ── real-details.js 가 보행 포장이 다 깔린 뒤에 그리므로 기다렸다 바꾼다 */
  function* tactile(){
    const RD=window.RealDetails,all=[];
    for(const c of RD?.chunks?.values()||[]){const g=c.f?.geometry,P=g?.attributes.position;if(!P||g.index)continue;const a=P.array;let hit=0;
      for(let t=0;t<a.length;t+=18){// 판 하나 = 꼭짓점 여섯(0,2,1 / 2,3,1)
        if(t%9216===0)yield;
        const ex=a[t+6]-a[t],ey=a[t+7]-a[t+1],ez=a[t+8]-a[t+2],fx=a[t+3]-a[t],fy=a[t+4]-a[t+1],fz=a[t+5]-a[t+2],le=Math.hypot(ex,ez),lf=Math.hypot(fx,fz);
        if(Math.abs(le-.3)>.01||Math.abs(lf-.3)>.01||Math.abs(ey)>.12||Math.abs(fy)>.12)continue;
        all.push({x:a[t]+(ex+fx)/2,y:a[t+1]+(ey+fy)/2-.009,z:a[t+2]+(ez+fz)/2,ax:ex/le,az:ez/le,ex,ey,ez,fx,fy,fz});for(let k=3;k<18;k+=3){a[t+k]=a[t];a[t+k+1]=a[t+1];a[t+k+2]=a[t+2];}hit++;}
      if(hit){P.needsUpdate=true;cnt("oldTiles",hit);}}
    // 나란히 붙은 타일을 한 줄로 묶어 네 장짜리부터 쓴다
    const used=new Set();
    const tile=(id,L)=>{const m=L[Math.floor(L.length/2)],n=L.length,x=L.reduce((s,q)=>s+q.x,0)/n,y=L.reduce((s,q)=>s+q.y,0)/n,z=L.reduce((s,q)=>s+q.z,0)/n,a=L[0],b=L[n-1];
      // 줄 방향의 기울기는 양 끝에서, 깊이 방향은 가운데 장에서
      let ux=m.ex,uy=m.ey,uz=m.ez;if(n>1){ux=b.x-a.x;uy=b.y-a.y;uz=b.z-a.z;}_n.set(m.fy*uz-m.fz*uy,m.fz*ux-m.fx*uz,m.fx*uy-m.fy*ux).normalize();if(_n.y<0)_n.negate();
      const yaw=Math.atan2(-uz,ux);_q.setFromUnitVectors(UP,_n).multiply(_y.setFromAxisAngle(UP,yaw));put(id,x,y,z,{q:[_q.x,_q.y,_q.z,_q.w],age:.25+.5*H(x,z,1)});return {x,y,z,ux,uz};};
    for(let i=0;i<all.length;i++){yield;if(used.has(i))continue;const line=[all[i]];used.add(i);
      for(const dir of [1,-1])for(let end=all[i];;){let hit=-1;for(let j=Math.max(0,i-24);j<Math.min(all.length,i+24);j++){if(used.has(j))continue;const q=all[j];if(Math.hypot(q.x-end.x-dir*end.ax*.3,q.z-end.z-dir*end.az*.3)<.05){hit=j;break;}}if(hit<0)break;used.add(hit);end=all[hit];if(dir>0)line.push(end);else line.unshift(end);}
      let k=0;while(line.length-k>=4){tile("tactile-dot4",line.slice(k,k+4));k+=4;}for(;k<line.length;k++)tile("tactile-dot1",[line[k]]);
      // 안쪽(차도 반대편)으로 60cm 폭 선형 블록 띠. 어느 쪽이 차도인지는 가까운 횡단보도의 가운데로 안다
      const was=tac.length;for(const q of line)tac.add(q.x,q.z);
      const m=line[Math.floor(line.length/2)],o=CW.reduce((b,q)=>{const d=Math.hypot(q.x-m.x,q.z-m.z);return !b||d<b[0]?[d,q]:b;},null)?.[1];if(o){const f=-m.az*(m.x-o.x)+m.ax*(m.z-o.z)<0?-1:1;strip(m.x,m.z,-m.az*f,m.ax*f,m.ax,m.az,0,was);}}
    // 나머지 횡단보도 턱: 연석에서 30cm 뒤에 점형 한 줄, 그 안쪽으로 선형 띠. 점자블록이 없다고 기록된 곳(tactile:false)은 비운다
    const hasTile=streetSearch(all);
    for(const o of CW){if(o.tactile===false)continue;const l=Math.hypot(...o.dir)||1,tx=o.dir[0]/l,tz=o.dir[1]/l;
      for(const [bx,bz] of o.banks){yield;if(hasTile(bx,bz,4))continue;let nx=-tz,nz=tx;if(nx*(bx-o.x)+nz*(bz-o.z)<0){nx=-nx;nz=-nz;}
        const on=(d,k)=>walk(bx+nx*d+tx*k,bz+nz*d+tz*k);
        let d=.45;while(d<1.8&&!(on(d,0)&&on(d+.3,0)))d+=.15;if(d>=1.8)continue;const n=Math.max(1,Math.floor(Math.min(o.width,3.7)/1.2)),yaw=Math.atan2(-tz,tx),was=tac.length,grp={};let c=0;
        for(let i=0;i<n;i++){const k=(i-(n-1)/2)*1.2,x=bx+nx*d+tx*k,z=bz+nz*d+tz*k;if(!on(d,k-.45)||!on(d,k+.45)||tac.near(x,z,1.1,was))continue;flush("tactile-dot4",x,z,yaw,.58,.14,"walk",{paved:1,flat:1,grp});tac.add(x-tx*.4,z-tz*.4);tac.add(x+tx*.4,z+tz*.4);c++;}
        if(c)strip(bx,bz,nx,nz,tx,tz,d,was,grp);}}
  }
  // 횡단보도 래스터는 턱 위까지 덮으므로 인도인지만 본다
  const walk=(x,z)=>R.isSidewalk(x,z)&&!R.isRoad(x,z)&&!shut(x,z)&&!G.buildingAt(x,z,.2);
  const tac=streetPoints(2);// 놓인 점자블록 자리
  const strip=(x,z,nx,nz,tx,tz,d,was,grp={})=>{if(![.7,1.3].every(e=>walk(x+nx*(d+e),z+nz*(d+e))&&!tac.near(x+nx*(d+e),z+nz*(d+e),.75,was)))return;tac.add(x+nx*(d+.5),z+nz*(d+.5));tac.add(x+nx*(d+1.1),z+nz*(d+1.1));for(const k of [-.15,.15])flush("tactile-line4",x+nx*(d+.755)+tx*k,z+nz*(d+.755)+tz*k,Math.atan2(-nz,nx),.58,.14,"walk",{paved:1,flat:1,grp});};

  /* ── 노면에 맞추기 ── */
  function* settle(list){
    if(!list.length)return;
    const C=2,grid=new Map(),meshes=[],nearby=new Map(),W=32;
    const STUD=2|4; // 차도의 기울기와 별도로 차선 도색의 높이도 함께 잰다.
    // Five samples per fitting. Keep full precision across slices without
    // attaching temporary points or cell lists to the placement records.
    const size=list.length*5,xs=new Float64Array(size),zs=new Float64Array(size);
    const ys=new Float64Array(size),next=new (size<=32768?Int16Array:Int32Array)(size);
    // One tag per fitting: the low three bits select surfaces. Only gutters
    // and studs need a second row of five heights for the paint or curb.
    const kind=new (list.length<=8192?Uint16Array:Uint32Array)(list.length);
    const dx=[0,1,-1,1,-1],dz=[0,1,-1,-1,1];
    // Four bits of space per sample, rounded up to a whole power of two.
    // An empty bit rules a cell out. Collisions still use the exact grid.
    const slots=2**Math.max(5,Math.ceil(Math.log2(size*4)));
    const hash=(i,j)=>(i*367+j)&(slots-1);
    const occupied=new Uint32Array(slots/32);
    let cursor=0;
    let n=0,needWalk=false,plainCount=0,pad=0;
    for(const it of list){
      if(n++%40===0)yield;
      const mask=it.kind==="walk"?1:it.kind==="road"?(it.top?STUD:2):4;
      if(mask&1)needWalk=true;
      kind[n-1]=mask|(mask&4?plainCount++<<3:0);
      const cell=Math.floor(it.x/W)*65536+Math.floor(it.z/W);
      nearby.set(cell,(nearby.get(cell)||0)|mask);
      pad=Math.max(pad,Math.abs(it.rx)+Math.abs(it.rz));
      const c=Math.cos(it.yaw),s=Math.sin(it.yaw);
      for(let i=0;i<5;i++,cursor++){
        const lx=dx[i]*it.rx,lz=dz[i]*it.rz;
        const x=xs[cursor]=it.x+lx*c+lz*s,z=zs[cursor]=it.z-lx*s+lz*c;
        ys[cursor]=-1e9;
        const a=Math.floor(x/C),b=Math.floor(z/C),k=a*65536+b;
        const h=hash(a,b);
        occupied[h>>5]|=1<<(h&31);
        next[cursor]=grid.get(k)??-1;
        grid.set(k,cursor);
      }
    }
    const base=new Float64Array(plainCount*5).fill(-1e9);
    R.root.traverse(o=>{if(o.isMesh&&o.geometry?.index&&/^roads-(asphalt|sidewalk|plain|walkway-)/.test(o.name))meshes.push(o);});
    // Reject distant tiles before decoding either buffer. Cover rotated corners
    // and one fine cell for edge tolerances. Missing bounds keep the full scan.
    function nearTile(s,mask){
      if(!s||!(s.radius>=0))return true;
      const d=s.radius+pad+C,{x,z}=s.center;
      if(!(d<1024&&Math.abs(x)<1e6&&Math.abs(z)<1e6))return true;
      const x1=Math.floor((x+d)/W),z1=Math.floor((z+d)/W);
      for(let i=Math.floor((x-d)/W);i<=x1;i++)
        for(let j=Math.floor((z-d)/W);j<=z1;j++)
          if(nearby.get(i*65536+j)&mask)return true;
      return false;
    }
    // Read-only samples of the finished pavement. UVs belong to the renderer.
    const view=window.MemDiet?.batchView||(a=>a.array);
    for(const me of meshes){
      const plain=me.name==="roads-plain",walk=/sidewalk|walkway/.test(me.name);
      // Apply the same surface filter before reading a whole mesh.
      if(plain&&!plainCount||walk&&!needWalk)continue;
      const mask=plain?4:walk?1:7;
      if(!nearTile(me.geometry.boundingSphere,mask))continue;
      const g=me.geometry,p=view(g.attributes.position),ix=view(g.index);
      for(let t=0;t<ix.length;t+=3){if(t%4608===0)yield;const a=ix[t]*3,b=ix[t+1]*3,c=ix[t+2]*3,ax=p[a],az=p[a+2],bx=p[b],bz=p[b+2],cx=p[c],cz=p[c+2];
        const i0=Math.floor(Math.min(ax,bx,cx)/C),i1=Math.floor(Math.max(ax,bx,cx)/C),j0=Math.floor(Math.min(az,bz,cz)/C),j1=Math.floor(Math.max(az,bz,cz)/C);let det=0;
        for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
          const h=hash(i,j);
          if(!(occupied[h>>5]&(1<<(h&31))))continue;
          for(let q=grid.get(i*65536+j)??-1;q>=0;q=next[q]){
            const tag=kind[Math.floor(q/5)];
            if(!(tag&mask))continue;
            det=det||(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
            if(Math.abs(det)<1e-9)break;
            const x=xs[q],z=zs[q],u=((x-ax)*(cz-az)-(z-az)*(cx-ax))/det,v=((bx-ax)*(z-az)-(bz-az)*(x-ax))/det;
            if(u<-1e-4||v<-1e-4||u+v>1.0002)continue;
            const y=p[a+1]+(p[b+1]-p[a+1])*u+(p[c+1]-p[a+1])*v;
            if(plain){const t=(tag>>>3)*5+q%5;if(y>base[t]&&y-road(x,z)<.05)base[t]=y;}
            else if(y>ys[q])ys[q]=y;
          }
        }
      }
    }
    grid.clear();nearby.clear();
    // A bad tile can invalidate earlier members of its group. Delay the
    // writes, using each finished fitting's five heights for y and rotation.
    const poses=ys,order=next;
    let used=0;
    const no=(it,why)=>{cnt(why);if(it.grp)it.grp.bad=1;};
    for(let i=0;i<list.length;i++){
      yield;
      const it=list[i],o=i*5;
      const tag=kind[i],stud=(tag&7)===STUD;
      let count=0,sum=0,paint=0;
      for(let q=o;q<o+5;q++){
        const g=tag&4?base[(tag>>>3)*5+q-o]:-1e9;
        if(stud){
          const h=g-ys[q];
          if(h>paint&&h<.06)paint=h;
        }else if(g>-1e8&&(ys[q]<-1e8||g-ys[q]<.06))ys[q]=Math.max(ys[q],g);
        if(it.must&&ys[q]<-1e8)ys[q]=surf(xs[q],zs[q]);// 별도 광장 포장
        if(ys[q]>-1e8){count++;sum+=ys[q];}
      }
      if(!count||ys[o]<-1e8&&(it.paved||count<3)){no(it,"flushSkip");continue;}
      // 네 귀의 대각선 둘로 면을 잡고, 어느 귀도 묻히지 않을 만큼 올린다
      let y=ys[o]>-1e8?ys[o]:sum/count;
      if(count===5){
        const a=o+1,b=o+2,c=o+3,d=o+4;
        const ux=xs[a]-xs[b],uy=ys[a]-ys[b],uz=zs[a]-zs[b];
        const vx=xs[c]-xs[d],vy=ys[c]-ys[d],vz=zs[c]-zs[d];
        _n.set(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);
        if(_n.y<0)_n.negate();
        _n.normalize();
        if(_n.y<.9&&(it.paved||_n.y<.8)){no(it,"flushSteep");continue;}
        let up=0,dn=0;
        for(let q=o;q<o+5;q++){
          const e=ys[q]-(y-(_n.x*(xs[q]-it.x)+_n.z*(zs[q]-it.z))/_n.y);
          up=Math.max(up,e);dn=Math.min(dn,e);
        }
        if(it.flat&&Math.max(up,-dn)>.022){no(it,"flushBent");continue;}y+=it.flat?up+.001:Math.min(up,.018);}
      else{if(it.paved){no(it,"flushSkip");continue;}const e=.4;_n.set((road(it.x-e,it.z)-road(it.x+e,it.z))/(2*e),1,(road(it.x,it.z-e)-road(it.x,it.z+e))/(2*e)).normalize();}
      _q.setFromUnitVectors(UP,_n).multiply(_y.setFromAxisAngle(UP,it.yaw));
      // A 26 mm lift needs at least 18 mm of paint to meet the stud's
      // 8 mm base. On a thin line one side can still be over bare asphalt.
      let lift=it.top?.026:.0006;
      if(stud&&paint<.018)lift=Math.min(.008,paint+.0006);
      poses[o]=y+lift;
      _q.toArray(poses,o+1);
      order[used++]=i;
    }
    for(let j=0;j<used;j++){
      yield;
      const i=order[j],it=list[i],o=i*5;
      if(it.grp?.bad){cnt("flushGroup");continue;}
      const q=[poses[o+1],poses[o+2],poses[o+3],poses[o+4]];
      put(it.id,it.x,poses[o],it.z,{q,s:it.s,age:it.age});
    }
    API.flush+=list.length;
  }

  API.flush=0;
  const steps=[["decals",decals],["oldProps",oldProps],["realItems",realItems],["covers",covers],["utilities",utilities],["bends",bends],["parking",parking],["sites",sites],["signs",signs],["entrances",entrances],["paths",paths],["banners",banners]];
  for(const [name,fn] of steps){yield;ST.at=name;try{yield* fn();}catch(e){ST["error:"+name]=String(e);console.warn("[KIT-STREET] "+name,e);}}
  // The delayed tactile pass still needs crossings and sidewalks, not these indices.
  walks=null;OTH.clear();BOX.clear();RG?.clear();
  ST.at="settle";try{yield* settle(FLUSH.splice(0));}catch(e){ST["error:settle"]=String(e);console.warn("[KIT-STREET] settle",e);}
  API.ready=true;
  // 점자블록은 보행 포장이 깔린 뒤에
  API.late=function*(){try{yield* tactile();yield* settle(FLUSH.splice(0));}catch(e){ST["error:tactile"]=String(e);console.warn("[KIT-STREET] tactile",e);}API.done=true;};
}

/* 방향 표지: [정류장 x, z, [[가는 곳, 0 곧장 1 오른쪽 2 왼쪽 3 오른쪽 앞 4 왼쪽 앞], ...]]
   화살표는 길을 등지고 선 사람 기준이고, 본편 보행 길찾기와 같은 그래프(OSM 길, 비탈 비용)로 처음 28m 의 방향을 계산해 적었다 */
const DIRS=[
  [-199.6,-370.2,[["art",4],["gate",2],["admin",1],["library",1]]],// 정문 안
  [-166.6,-135.6,[["gate",2],["art",2],["admin",1],["library",1]]],// 법대, 사회대 입구
  [-64,47.4,[["admin",1],["su",1],["library",1],["hum",2]]],// 행정관
  [-176.7,204.5,[["admin",2],["su",2],["library",2],["sci",1]]],// 자연대, 행정관 입구
  [-142.1,543.8,[["sci",2],["su",2],["library",2],["eng",1]]],// 농생대
  [-100.1,733.4,[["eng",3],["sci",2],["su",2],["library",2]]],// 공대 입구
  [132.7,1189.5,[["eng",1],["sci",2],["su",2],["library",2]]],// 301동 아래
  [379.9,668.7,[["eng",1],["su",1],["dorm",2],["hum",2]]],// 교수회관 입구
  [374.6,-225.2,[["gym",2],["gate",2],["library",1],["dorm",1]]],// 국제대학원
  [326.7,-434.3,[["gym",1],["gate",1],["library",2],["dorm",2]]],// 수의대 입구
  [104.5,-450.5,[["gym",2],["art",2],["gate",2],["dorm",1]]],// 경영대
  [628.4,-198.4,[["backgate",2],["dorm",1],["library",1],["su",1]]],// 학부 생활관
  [597.2,-351.2,[["backgate",1],["dorm",2],["library",2],["gate",2]]],// 후문
];
API.dirs=DIRS;

const run=(name,steps,after)=>{let ms=0;const step=dl=>{const t=performance.now();let done=false;do{if(steps.next().done){done=true;break;}}while(performance.now()<dl);const d=performance.now()-t;ms+=d;ST.maxSlice=Math.max(ST.maxSlice||0,Math.round(d*10)/10);if(done){ST["ms:"+name]=Math.round(ms);after?.();}return done;};
  if(window.BuildQueue?.slices)BuildQueue.slices(name,step);else step(Infinity);};
let waited=0;
(function wait(){waited++;const G=window.__g,R=window.Roads,S=window.Streetscape,RD=window.RealDetails,again=()=>{if(waited<900)setTimeout(wait,300);};
  if(!fams||!G?.scene||!G.D||!G.B||!R||!R.ready&&!R.off)return again();
  if(!fams[0]||!fams[1]||R.off||R.error||!R.chains){API.error=!fams[0]||!fams[1]?"kit":"roads";return;}
  const late=waited>260;
  if(!late&&(S&&!S.off&&!S.error&&!S.ready||RD&&!RD.off&&!RD.ready||!window.ASSETS?.spots?.kick||window.PlacementFix&&!PlacementFix.off&&!PlacementFix.done))return again();
  run("KIT-STREET",build(G,R),()=>{console.log("[KIT-STREET] ready",JSON.stringify(ST));
    let n=0;(function tiles(){const c=window.RealDetails?.stats?.counts;if(API.late&&(c&&c["점자블록"]!=null||n>240)){const g=API.late();API.late=null;run("KIT-STREET.tiles",g);}else if(n++<=240)setTimeout(tiles,500);})();/*i18n-skip*/
    if(window.__lean&&typeof WeakRef==="function"&&window.BuildQueue?.slices&&!window.BuildQueue.off&&R.packWalkSamples)
      run("KIT-STREET.samples",R.packWalkSamples(saveWalkSamples));
  });
})();
})();
