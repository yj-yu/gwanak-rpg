/* 캠퍼스 가운데 땅과 소품 (center-grounds.js), 2026-12-26 카카오 로드뷰 대조
   로드뷰는 눈으로 보고 재료, 색, 개수, 자리만 읽었다. 화면이나 타일은 쓰지 않는다. 치수는 카메라 높이 2.3m, 가로 시야 118도로 잰 추정이다.
   1) 60동 진입로(1213022602, 1213022597, 2026-08): 아스팔트가 아니라 회색 블록 포장. 5.8m 마다 밝은 띠가 가로지르고
      양 끝과 가운데 노란 선. 광장 쪽 보도는 반대로 밝은 블록에 짙은 띠. 주차 차단기 둘, 지붕 있는 게시판 줄, 보라색과 흰 세로 깃발,
      지지대를 댄 어린 가로수 줄(나무는 dressing/src/z07.json, 지지대는 여기).
   2) 잔디광장 아래 셔틀 도로 쪽 회랑(1213022621, 622, 624): 흰 처마판과 난간, 검은 V 기둥, 가운데는 뒤가 트여 넓은 돌계단 둘과
      비탈 화단, 양쪽 안쪽에 짙은 유리와 돌벽, 짙은 네모가 섞인 밝은 보도, 문틀 모양 정류장. 광장 땅은 RoadSmoothPads 로 맞춘다.
   3) 관정관 주차 칸 포장과 화단 둘레 바위(1212805280, 1212805286, 2026-07). 비탈과 유리 난간은 central-library.js.
   4) 102동 현관 포치(1213022611), 73동 공사장 앞 흰 옹벽과 긴 정류장 지붕(1213022627).
   5) 규장각 동쪽 길가의 갈색 블록 보도와 검은 난간(1213022657).
   그리기 호출: 포장 1재질(도로 칸마다), 소품 묶음 셋, 바위 1. 충돌은 없다. ?center=0 끄기. API window.CenterGrounds */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search);
const API=window.CenterGrounds={off:!T||QS.get("center")==="0",ready:false,stats:{}};
if(API.off){API.ready=true;return;}
const LOW=!!window.__isMobile||/^(ultra)?low$/.test(QS.get("gfx")||"");
const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};
const lin=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};

/* ── 회색 블록 포장: 30x15cm 막힌줄눈 엇갈림, 밝기 1 안팎이라 정점색이 곧 블록 색 ── */
function blockTexture(){
  const N=LOW?256:512,c=document.createElement("canvas");c.width=c.height=N;const g=c.getContext("2d");
  const cols=8,rows=16,w=N/cols,h=N/rows,j=LOW?1:1.5;
  g.fillStyle="#8d8d8d";g.fillRect(0,0,N,N);
  for(let r=0;r<rows;r++)for(let k=-1;k<cols;k++){
    const v=Math.round(212+34*hash((k+cols)%cols,r));
    g.fillStyle=`rgb(${v},${v},${v+2})`;g.fillRect((k+(r%2)*.5)*w+j/2,r*h+j/2,w-j,h-j);
  }
  for(let i=0;i<N*5;i++){const v=hash(i,3)<.5?0:255;g.fillStyle=`rgba(${v},${v},${v},.10)`;g.fillRect(hash(i,1)*N,hash(i,2)*N,1.4,1.4);}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=LOW?2:8;return t;
}
function paveMaterial(){
  const o={map:blockTexture(),vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-7};
  if(LOW)return new T.MeshLambertMaterial(o);
  const m=new T.MeshStandardMaterial({...o,roughness:.9,metalness:0,envMapIntensity:.2});
  m.bumpMap=o.map;m.bumpScale=.6;return m;
}
const DARK=lin("#777a7e"),PALE=lin("#bdbab2"),WALK=lin("#cfccc4"),YEL=lin("#e0a91c"),STALL=lin("#a5a49d");
const UV=1/2.4,UP=[0,1,0];

/* ── 소품: 색 상자와 기울인 막대를 한 메시로 ── */
function Solids(){
  const p=[],n=[],c=[],ix=[];
  const face=(q,m,k)=>{const i=p.length/3;for(const v of q){p.push(...v);n.push(...m);c.push(...k);}ix.push(i,i+1,i+2,i,i+2,i+3);};
  const prism=(a,b,w,d,ux,k)=>{// a, b: 아래와 위 중심 [x,y,z], ux: 너비 방향 단위 [x,z]
    k=typeof k==="string"?lin(k):k;
    const [x,z]=ux,vx=-z,vz=x,C=(o,s,t)=>[o[0]+x*w/2*s+vx*d/2*t,o[1],o[2]+z*w/2*s+vz*d/2*t];
    const A=[C(a,-1,-1),C(a,1,-1),C(a,1,1),C(a,-1,1)],B=[C(b,-1,-1),C(b,1,-1),C(b,1,1),C(b,-1,1)];
    const m=[[-vx,0,-vz],[x,0,z],[vx,0,vz],[-x,0,-z]];
    for(let i=0;i<4;i++){const j=(i+1)%4;face([A[i],B[i],B[j],A[j]],m[i],k);}
    face([B[0],B[3],B[2],B[1]],UP,k);face([A[0],A[1],A[2],A[3]],[0,-1,0],k);
  };
  const box=(x,y0,z,w,h,d,ux,k)=>prism([x,y0,z],[x,y0+h,z],w,d,ux,k);
  // 땅을 따라 기우는 긴 상자
  const beam=(a,b,h,d,k)=>{
    k=typeof k==="string"?lin(k):k;
    const L=Math.hypot(b[0]-a[0],b[2]-a[2])||1,x=(b[0]-a[0])/L,z=(b[2]-a[2])/L,vx=-z*d/2,vz=x*d/2;
    const q=(o,s,y)=>[o[0]+vx*s,o[1]+y,o[2]+vz*s];
    face([q(a,1,0),q(b,1,0),q(b,1,h),q(a,1,h)],[-z,0,x],k);face([q(b,-1,0),q(a,-1,0),q(a,-1,h),q(b,-1,h)],[z,0,-x],k);
    face([q(a,1,h),q(b,1,h),q(b,-1,h),q(a,-1,h)],UP,k);face([q(a,-1,0),q(b,-1,0),q(b,1,0),q(a,1,0)],[0,-1,0],k);
    face([q(a,-1,0),q(a,1,0),q(a,1,h),q(a,-1,h)],[-x,0,-z],k);face([q(b,1,0),q(b,-1,0),q(b,-1,h),q(b,1,h)],[x,0,z],k);
  };
  const mesh=(name,material,scene,shadow)=>{
    // 감기 방향을 법선에 맞춘다
    for(let i=0;i<ix.length;i+=3){
      const [a,b,d]=[ix[i]*3,ix[i+1]*3,ix[i+2]*3],e=[0,1,2].map(k=>p[b+k]-p[a+k]),f=[0,1,2].map(k=>p[d+k]-p[a+k]);
      if((e[1]*f[2]-e[2]*f[1])*n[a]+(e[2]*f[0]-e[0]*f[2])*n[a+1]+(e[0]*f[1]-e[1]*f[0])*n[a+2]<0){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t;}
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("normal",new T.Float32BufferAttribute(n,3));
    g.setAttribute("color",new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeBoundingSphere();
    const m=new T.Mesh(g,material);m.name=name;m.castShadow=!!shadow;m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);return m;
  };
  return {face,prism,box,beam,mesh,count:()=>ix.length/3};
}

/* ── 1) 60동 진입로. s 는 셔틀 도로 쪽 어귀에서 60동 쪽으로, w 는 오른쪽(남서, 24동 쪽)이 + ── */
const DRIVE=[[-112.6,171],[-95.9,187.5],[-88.6,194.6],[-82.8,200.2],[-43.1,241],[-34.6,248.9]];
const ROW=(()=>{const seg=[];let s=0;for(let i=1;i<DRIVE.length;i++){const a=DRIVE[i-1],b=DRIVE[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);seg.push({a,s,L,u:[(b[0]-a[0])/L,(b[1]-a[1])/L]});s+=L;}
  return {len:s,at(t,w){const q=seg.find(q=>t<=q.s+q.L)||seg.at(-1),d=t-q.s;return [q.a[0]+q.u[0]*d-q.u[1]*w,q.a[1]+q.u[1]*d+q.u[0]*w,q.u];}};})();
API.drive=ROW;
const PERIOD=5.8,BAND=1.3,PHASE=4.55;
const half=s=>s<32?3.5:2.72;// 어귀(518번 길)는 두 차로 폭
const bandAt=s=>(((s-PHASE)%PERIOD)+PERIOD)%PERIOD<BAND;
function* driveway(R,mat){
  const ground=R.groundHeight,walk=R.surfaceH||ground;
  R.addRoadDetailMesh("center-paving",b=>{
    const sheet=(s0,s1,w0,w1,lift,k)=>{
      const v=(s,w)=>{const [x,z]=ROW.at(s,w);return b.v(x,ground(x,z)+lift,z,0,1,0,w*UV,s*UV,...k);};
      b.quad(v(s0,w0),v(s1,w0),v(s1,w1),v(s0,w1),UP);
    };
    // 보도는 이미 놓인 판석과 경계석 위로 올린다
    const side_=(s0,s1,w0,w1,k,up=0)=>{
      const v=(s,w)=>{const [x,z]=ROW.at(s,w);return b.v(x,Math.max(ground(x,z)+.135,walk(x,z)+.03)+up,z,0,1,0,w*UV,s*UV,...k);},m=(w0+w1)/2;
      b.quad(v(s0,w0),v(s1,w0),v(s1,m),v(s0,m),UP);b.quad(v(s0,m),v(s1,m),v(s1,w1),v(s0,w1),UP);
    };
    // 띠 경계에서 끊어 색이 번지지 않게 한다
    const cuts=[0,32];for(let s=PHASE-PERIOD;s<ROW.len;s+=PERIOD)cuts.push(s,s+BAND,s+BAND+(PERIOD-BAND)/2);cuts.push(ROW.len);
    const S=[...new Set(cuts.filter(s=>s>=0&&s<=ROW.len))].sort((a,b)=>a-b);
    for(let i=1;i<S.length;i++){
      const s0=S[i-1],s1=S[i];if(s1-s0<.05)continue;const mid=(s0+s1)/2,band=bandAt(mid),HALF=half(mid);
      sheet(s0,s1,-HALF,0,.085,band?PALE:DARK);sheet(s0,s1,0,HALF,.085,band?PALE:DARK);
      // 광장 쪽 보도. 유도블록(약 6.4m) 줄은 landmarks.js 것이 보이게 비운다. 어귀 5m 는 굽은 모서리라 건너뛴다.
      const side=HALF+.33;
      if(s0>5){for(const [a,c] of [[-6.05,-side],[-9.2,-6.7]])side_(s0,s1,a,c,band?DARK:WALK);}
      for(let q=0;q<3;q++){// 드문드문 섞인 색 다른 블록
        const t=s0+(s1-s0)*hash(i,q*7),w=-HALF+.3+hash(i,q*7+1)*(2*HALF-.6);
        if(!band)sheet(t,Math.min(s1,t+.3),w,w+.3,.094,PALE);
        if(s0>5&&!band){const e=-9+hash(i,q*7+2)*1.9;side_(t,Math.min(s1,t+.3),e,e+.3,DARK,.01);side_(t,Math.min(s1,t+.3),-5.9+hash(i,q)*1.6,-5.6+hash(i,q)*1.6,DARK,.01);}
      }
      for(const w of [-HALF+.12,0,HALF-.12])if(w||s0>4)sheet(s0,s1,w-.075,w+.075,.1,YEL);
    }
  },mat);
}
function driveProps(R,scene,material){
  const y=R.groundHeight,A=Solids();
  const spot=(s,w)=>{const [x,z,u]=ROW.at(s,w);return {x,z,y:y(x,z)+.08,u,r:[-u[1],u[0]]};};
  // 가운데 안전섬과 정산기, 차단기. 로드뷰 카메라(s 48, 오른쪽 1.6)에서 2~4m 앞
  const S0=50;
  {
    const a=spot(S0-1.2,0),b=spot(S0+4.6,0);A.beam([a.x,a.y-.05,a.z],[b.x,b.y-.05,b.z],.2,.62,"#c9a03a");
    const kiosk=(s,w,h,k)=>{const q=spot(s,w);A.box(q.x,q.y+.1,q.z,.42,h,.36,q.r,k);A.box(q.x-q.u[0]*.19,q.y+h*.62,q.z-q.u[1]*.19,.34,.34,.03,q.r,"#1c2024");A.box(q.x,q.y+h+.1,q.z,.5,.07,.44,q.r,"#2a2d31");};
    kiosk(S0-.2,-.12,1.3,"#e9e9e6");kiosk(S0+1.6,.16,1.45,"#dcdcd9");
    const m=spot(S0+.7,0);A.box(m.x,m.y+.1,m.z,.46,.95,.46,m.r,"#6d7276");
    for(const [s,side] of [[S0+2.6,1],[S0+.35,-1]]){// 가로대: 빨강과 흰색
      const o=spot(s,side*.3);A.box(o.x,o.y+.05,o.z,.24,1.02,.3,o.r,"#f0efec");
      for(let i=0;i<5;i++){const p=spot(s,side*(.42+i*.45)),q=spot(s,side*(.42+(i+1)*.45)),h=o.y+.93;A.beam([p.x,h,p.z],[q.x,h,q.z],.075,.045,i%2?"#f2f1ed":"#b3202a");}
    }
    const c=spot(S0+5.1,0);A.prism([c.x,c.y,c.z],[c.x,c.y+.68,c.z],.13,.13,c.r,"#d2552b");
  }
  // 오른쪽 게시판 줄: 어두운 기둥과 지붕, 흰 판에 종이(글자 없음)
  for(let i=0;i<4;i++){
    const o=spot(S0+3.4+i*4.4,4.05),f=[-o.r[0],-o.r[1]],g=y(o.x,o.z)-.1;
    for(const e of [-2,0,2])A.box(o.x+o.u[0]*e,g,o.z+o.u[1]*e,.11,2.35,.11,o.u,"#3b3f42");
    A.box(o.x,g+.95,o.z,3.9,1.24,.06,o.u,"#dfe3e4");A.box(o.x+f[0]*.045,g+.92,o.z+f[1]*.045,4.06,.05,.05,o.u,"#33526e");
    A.box(o.x+f[0]*.045,g+2.17,o.z+f[1]*.045,4.06,.06,.05,o.u,"#33526e");
    A.prism([o.x+f[0]*.22,g+2.35,o.z+f[1]*.22],[o.x+f[0]*.22,g+2.43,o.z+f[1]*.22],4.3,1.15,o.u,"#4a4f53");
    for(let k=0;k<11;k++){
      if(hash(i,k)<.28)continue;const e=-1.8+k*.36,h=.42+.18*hash(k,i+4),v=g+1.05+hash(k*3,i)*.55;
      A.box(o.x+o.u[0]*e+f[0]*.04,v,o.z+o.u[1]*e+f[1]*.04,.27,h,.012,o.u,["#f4f2ea","#e9eef0","#cfe0ea","#f1e4c6","#e7cfd2"][Math.floor(hash(k,i)*5)]);
    }
  }
  // 광장 쪽 보도의 깃발 기둥. 띠와 같은 자리에 12.4m 간격
  for(let i=0;i<7;i++){
    const o=spot(8.8+i*12.4,i<2?-4.5:-3.65),h=3.75;A.box(o.x,o.y-.2,o.z,.2,h+.2,.2,o.r,"#4d4a49");A.box(o.x,o.y+h,o.z,.24,.05,.24,o.r,"#3b3938");
    for(const e of [-1,1]){
      A.box(o.x+o.r[0]*.42*e,o.y+h-.42,o.z+o.r[1]*.42*e,.66,.045,.045,o.r,"#3b3938");
      A.box(o.x+o.r[0]*.45*e,o.y+h-1.95,o.z+o.r[1]*.45*e,.56,1.5,.02,o.r,(i+(e>0))%2?"#6a5a94":"#eceaf0");
    }
  }
  // 어린 가로수 지지대(나무 자리는 dressing 자료와 같다)
  for(let i=0;i<YOUNG.n;i++){
    const o=spot(YOUNG.s0+i*YOUNG.gap,YOUNG.w),g=y(o.x,o.z);
    for(let k=0;k<3;k++){const a=k*2.094+.4,cx=Math.cos(a),cz=Math.sin(a);A.prism([o.x+cx*.72,g-.1,o.z+cz*.72],[o.x+cx*.13,g+1.55,o.z+cz*.13],.055,.055,[1,0],"#8c7354");}
  }
  A.mesh("center-drive-props",material,scene,!LOW);API.stats.driveTris=A.count();
}
const YOUNG={n:13,s0:10,gap:3.5,w:-11.6};
API.young=()=>Array.from({length:YOUNG.n},(_,i)=>ROW.at(YOUNG.s0+i*YOUNG.gap,YOUNG.w).slice(0,2).map(v=>+v.toFixed(1)));

/* ── 2) 잔디광장 아래 회랑(1213022621, 622, 624). s 는 셔틀 도로를 따라 남서에서 북동, d 는 도로 가운데에서 광장 쪽.
   가운데 s 31~69 는 지붕판이 다리처럼 좁고 뒤가 트여 돌계단 둘과 비탈 화단이 보인다. 양쪽은 안쪽 깊이에 유리와 짙은 벽이 있다 ── */
const PAD=window.CommonsPad,ARC=PAD&&{...PAD,front:7.2,glass:15.2,back:20.4,bridge:11.4,curb:5};
API.arcade=ARC;
const between=(s,[a,b])=>s>a&&s<b;
function arcade(R,scene,material,glass,mat){
  if(!ARC)return;const y=R.groundHeight;
  const A=Solids(),B=Solids(),deck=ARC.deck,P=(s,d,h)=>{const [x,z]=ARC.at(s,d);return [x,h,z];};
  const WHITE="#e9e8e3",STEEL="#1b1d1f",STONE="#54575a",BLOCK="#a3a4a2",e=ARC.e,FACE=1.18,NE=87.5,WALL=11.6;
  const isOpen=s=>between(s,ARC.open);
  const cuts=[ARC.s0];for(const s of [...Array(27)].map((_,i)=>ARC.s0+3.5*(i+1)).concat(ARC.open,NE))if(s<ARC.s1-.8)cuts.push(s);cuts.push(ARC.s1);cuts.sort((p,q)=>p-q);
  for(let i=1;i<cuts.length;i++){
    const s=cuts[i-1],t=cuts[i];if(t-s<.3)continue;const ya=deck(s),yb=deck(t),mid=(s+t)/2,open=isOpen(mid),d1=open?ARC.bridge:ARC.back;
    // 앞뒤 처마판 1.2m 와 지붕판, 밑면은 짙은 살
    A.beam(P(s,ARC.front,ya-FACE+.02),P(t,ARC.front,yb-FACE+.02),FACE,.16,WHITE);
    A.face([P(s,ARC.front,ya),P(t,ARC.front,yb),P(t,d1,yb),P(s,d1,ya)],UP,lin("#b9b7b0"));
    B.face([P(s,ARC.front,ya-FACE+.12),P(t,ARC.front,yb-FACE+.12),P(t,d1,yb-FACE+.12),P(s,d1,ya-FACE+.12)],[0,-1,0],lin("#232527"));
    if(open){A.beam(P(s,d1,ya-.62),P(t,d1,yb-.62),.62,.14,WHITE);
      if(!LOW)for(let a=s+.35;a<t;a+=.7)A.beam(P(a,ARC.front+.1,deck(a)-FACE+.02),P(a,d1-.1,deck(a)-FACE+.02),.14,.06,"#3a3d40");}
    A.beam(P(s,ARC.front,ya+.01),P(t,ARC.front,yb+.01),.1,.2,"#2b2d2f");
    // 난간: 검은 세로 살. 트인 곳은 뒤쪽에도 선다
    for(const d of open?[ARC.front+.12,d1-.12]:[ARC.front+.12]){
      if(open&&d>8&&ARC.stairs.some(q=>between(mid,q)))continue;
      A.beam(P(s,d,ya+1.18),P(t,d,yb+1.18),.05,.06,STEEL);A.beam(P(s,d,ya+.2),P(t,d,yb+.2),.035,.04,STEEL);
      const bars=Math.round((t-s)*(LOW?2:4.6));for(let k=0;k<bars;k++){const a=s+(t-s)*k/bars,p=P(a,d,deck(a)+.1);A.box(p[0],p[1],p[2],k?.02:.05,1.1,k?.02:.05,e,STEEL);}
    }
    if(!open){// 안쪽: 남서쪽은 가게 유리, 북동쪽은 짙은 돌벽
      const g=Math.min(y(...ARC.at(s,8)),y(...ARC.at(t,8)))-.5,shop=mid<30,k=Math.round(s),D=mid>NE?WALL:ARC.glass;
      (mid>NE?A:B).face([P(s,D,g),P(t,D,g),P(t,D,yb-FACE+.1),P(s,D,ya-FACE+.1)],[-ARC.n[0],0,-ARC.n[1]],lin(mid>NE?BLOCK:shop?(k%2?"#2a2f31":"#3a342b"):between(mid,[73,77.5])?"#17191b":STONE));
      if(shop)for(const a of [s,mid]){const p=P(a,ARC.glass-.08,g);A.box(p[0],g,p[2],.07,deck(a)-FACE-g,.1,e,"#111315");}
      if(shop&&k%2){const p=P(mid,ARC.glass-.1,g);A.box(p[0],y(...ARC.at(mid,8))+2.05,p[2],2.6,.42,.06,e,"#d9c9a0");}
    }
  }
  // 검은 기둥 여섯 자리. 하나는 곧고 하나는 밖으로 기울어 V 를 이룬다. 계단 앞은 곧은 것 하나
  for(const [s,lean] of [[23.4,1],[38.3,0],[53.8,1],[69.4,-1],[84.8,1],[101.1,1]]){
    const put=(k,m,w)=>{const [x,z]=ARC.at(s+k,ARC.front+3.1),g=y(x,z)-.2;A.prism([x,g,z],P(s+m,ARC.front+2.9,deck(s)-FACE+.15),w,.5,e,STEEL);};
    if(lean){put(.34*lean,.42*lean,.42);put(-.34*lean,-1.25*lean,.42);}else put(0,0,.5);
  }
  // 끝벽, 트인 곳 양옆과 계단 옆의 벽
  const cheek=(s,d0,d1,k=WHITE)=>{const p=ARC.at(s,(d0+d1)/2),g=Math.min(y(...ARC.at(s,d0)),y(...ARC.at(s,d1)))-.4;A.box(p[0],g,p[1],d1-d0,deck(s)-g,.3,ARC.n,k);};
  {
    // 남서쪽 끝은 광장 포장 쪽으로도 열려 있다: 앞 모서리 흰 벽기둥, 처마판, 안으로 들인 유리
    const s=ARC.s0,end=ARC.back+2,k=ARC.at(s+.9,ARC.front+2.6),g=y(...k)-.4;
    A.box(k[0],g,k[1],5,deck(s)-g,1.6,ARC.n,WHITE);
    A.beam(P(s,ARC.front,deck(s)-FACE),P(s,end,deck(s)-FACE),FACE+.1,.16,WHITE);
    A.beam(P(s+.1,ARC.front,deck(s)+1.18),P(s+.1,end,deck(s)+1.18),.05,.06,STEEL);
    for(let d=ARC.front+.3;d<end;d+=LOW?.5:.22){const p=P(s+.1,d,deck(s)+.1);A.box(p[0],p[1],p[2],.02,1.1,.02,e,STEEL);}
    const q=(d,h)=>P(s+3.4,d,h),lo=Math.min(y(...ARC.at(s,ARC.glass)),y(...ARC.at(s,end)))-.5;
    B.face([q(ARC.glass,lo),q(end,lo),q(end,deck(s)-FACE+.1),q(ARC.glass,deck(s)-FACE+.1)],[-e[0],0,-e[1]],lin("#20272b"));
    // 지붕판을 돋운 땅(s 13)까지 잇고, 광장 쪽 옆면은 흰 벽으로 막는다
    const far=s+7.8;
    A.face([P(s,ARC.back,deck(s)),P(far,ARC.back,deck(far)),P(far,end,deck(far)),P(s,end,deck(s))],UP,lin("#b9b7b0"));
    B.face([P(s,ARC.back,deck(s)-1.1),P(far,ARC.back,deck(far)-1.1),P(far,end,deck(far)-1.1),P(s,end,deck(s)-1.1)],[0,-1,0],lin("#2b2d2f"));
    const w=ARC.at((s+far)/2,end),lw=Math.min(y(...ARC.at(s,end)),y(...ARC.at(far,end)),y(...w))-.5;
    A.box(w[0],lw,w[1],far-s+.16,Math.min(deck(s),deck(far))-lw,.3,e,WHITE);
    A.beam(P(s,end,deck(s)+1.18),P(far,end,deck(far)+1.18),.05,.06,STEEL);
    for(let a=s+.3;a<far;a+=LOW?.5:.22){const p=P(a,end,deck(a)-.02);A.box(p[0],p[1],p[2],.02,1.22,.02,e,STEEL);}
  }
  {// 북동쪽 끝: 앞은 기둥만 있고 트였고, 안쪽 돌벽이 앞으로 나와 밝은 회색 블록 벽이 된다(1213022624, 627)
    const s=ARC.s1,p=ARC.at(NE,(WALL+ARC.glass)/2),g=y(...p)-.6;
    A.box(p[0],g,p[1],ARC.glass-WALL+.3,deck(NE)-FACE+.1-g,.3,ARC.n,BLOCK);cheek(s-.15,WALL,ARC.back+2,BLOCK);
    A.beam(P(s,ARC.front,deck(s)-FACE),P(s,ARC.back+2,deck(s)-FACE),FACE+.02,.16,WHITE);
    A.beam(P(s-.1,ARC.front,deck(s)+1.18),P(s-.1,ARC.back,deck(s)+1.18),.05,.06,STEEL);
    for(let d=ARC.front+.3;d<ARC.back;d+=LOW?.5:.22){const q=P(s-.1,d,deck(s)+.1);A.box(q[0],q[1],q[2],.02,1.1,.02,e,STEEL);}
  }
  cheek(ARC.open[0]-.1,ARC.foot-.4,ARC.back+1,"#d4d2cb");cheek(ARC.open[1]+.1,ARC.foot-.4,ARC.back+1,"#d4d2cb");
  // 넓은 화강석 계단: 단마다 밝은 디딤판과 조금 어두운 챌면, 디딤판 코에 짙은 줄. 양옆 옆막이와 쇠 손잡이
  const TREAD=(ARC.top-ARC.foot)/ARC.steps,tread=lin("#cbc8c0"),riser=lin("#aeaba3"),nose=lin("#8d8a83");
  for(const [a,b] of ARC.stairs){
    const m=(a+b)/2,h=k=>k?ARC.flight(m,k):Math.min(y(...ARC.at(a,ARC.foot)),y(...ARC.at(b,ARC.foot)))-.1;
    for(let k=1;k<=ARC.steps;k++){
      const d=ARC.foot+(k-1)*TREAD,t=h(k),u=h(k-1),D=d+TREAD+(k===ARC.steps?.9:0);
      A.face([P(a,d,u),P(b,d,u),P(b,d,t),P(a,d,t)],[-ARC.n[0],0,-ARC.n[1]],riser);
      A.face([P(a,d,t),P(b,d,t),P(b,d+.05,t),P(a,d+.05,t)],UP,nose);A.face([P(a,d+.05,t),P(b,d+.05,t),P(b,D,t),P(a,D,t)],UP,tread);
    }
    for(const s of [a-.14,b+.14])A.beam(P(s,ARC.foot-.1,h(1)-.55),P(s,ARC.top+.5,h(ARC.steps)-.45),.72,.28,"#bdbab1");
    const lines=b-a>7?[a+.1,(a+b)/2+.4,b-.1]:[a+.1,b-2.1,b-.1];
    for(const s of lines){
      A.beam(P(s,ARC.foot-.2,h(1)+.82),P(s,ARC.top+.3,h(ARC.steps)+.92),.045,.045,"#3c4043");A.beam(P(s,ARC.foot-.2,h(1)+.42),P(s,ARC.top+.3,h(ARC.steps)+.52),.035,.035,"#3c4043");
      for(let d=ARC.foot;d<=ARC.top+.2;d+=1.6){const f=(d-ARC.foot)/(ARC.top-ARC.foot),v=h(1)+(h(ARC.steps)-h(1))*f,p=P(s,d,v);A.box(p[0],p[1]-.05,p[2],.045,.95,.045,e,"#3c4043");}
    }
  }
  // 비탈 화단: 앞의 낮은 갈색 돌턱과 가운데 밝은 경계돌
  for(const [d,h,w,k] of [[ARC.foot,.46,.34,"#8b8178"],[ARC.foot+3.9,.26,.22,"#bab7ae"]])for(let s=40.3;s<62.3;s+=2.2){const t=Math.min(62.4,s+2.2),g=q=>d>13?y(...ARC.at(q,d))-.06:ARC.road(q)+.1;A.beam(P(s,d,g(s)),P(t,d,g(t)),h,w,k);}
  frameStop(A,R,ARC.at(46.4,6.6),e);
  // 회랑 보도: 밝은 블록에 짙은 네모가 드문드문, 5.8m 마다 짙은 띠, 턱에서 1.5m 안쪽에 노란 유도선
  R.addRoadDetailMesh("commons-walk",b=>{
    const walk=R.surfaceH||y,v=(s,d,k,up)=>{const [x,z]=ARC.at(s,d);return b.v(x,Math.max(y(x,z)+.14,walk(x,z)+.03)+up,z,0,1,0,d*UV,s*UV,...k);};
    const sheet=(s0,s1,d0,d1,k,up=0)=>b.quad(v(s0,d0,k,up),v(s1,d0,k,up),v(s1,d1,k,up),v(s0,d1,k,up),UP);
    for(let s=ARC.s0-1.2,i=0;s<ARC.s1;s+=1.45,i++){
      const t=Math.min(ARC.s1,s+1.45),dark=i%4===0,k=dark?DARK:WALK,in0=isOpen((s+t)/2);
      const rows=[[ARC.curb,6.6],[6.6,8.6],[8.6,10.4],[10.4,ARC.foot],...(in0||s>NE?[]:[[ARC.foot,13.7],[13.7,ARC.glass]])];
      for(const [a,c] of rows)sheet(s,t,a,c,k);
      if(!dark)for(let j=0;j<(in0||s>NE?6:8);j++){const q=s+.12+1.05*hash(i,j),d=ARC.curb+.35+j*1.18+.35*hash(j,i);if(Math.abs(d-6.55)>.4)sheet(q,q+.3,d,d+.2,DARK,.008);}
      sheet(s,t,6.35,6.65,YEL,.012);
    }
    for(let s=6.9,i=0;s<ARC.s0+3.3;s+=1.38,i++)for(let d=ARC.glass;d<ARC.back+1.9;d+=2.4)sheet(s,Math.min(ARC.s0+3.4,s+1.38),d,Math.min(ARC.back+2,d+2.4),i%4===1?DARK:WALK);
  },mat);
  frameStop(A,R,[-70.2,40],[.7986,.6018],3.4,"#6d6862");
  A.mesh("commons-arcade",material,scene,!LOW);B.mesh("commons-arcade-glass",glass,scene,false);
  API.stats.arcadeTris=A.count()+B.count();
}
/* 문틀 모양 셔틀 정류장: 두 기둥과 머리판뿐이고 벽과 의자가 없다(1213022622, 633). u 는 길 방향 단위 벡터 */
function frameStop(A,R,[x,z],u,w=3.6,post="#33302d"){
  const g=(R.surfaceH||R.groundHeight)(x,z);
  for(const k of [-1,1]){const a=x+u[0]*k*(w/2-.12),b=z+u[1]*k*(w/2-.12);A.box(a,g-.1,b,.22,2.62,.3,u,post);A.box(a+u[0]*k*.12,g-.1,b+u[1]*k*.12,.03,2.62,.24,u,"#87522f");}
  A.box(x,g+1.96,z,w-.4,.56,.26,u,"#26282a");A.box(x,g+2.46,z,w+.02,.08,.62,u,"#1d1f21");
}

/* ── 3) 관정관 주차 칸 블록 포장과 화단 바위 ── */
function terrace(R,scene,mat){
  const K=window.CentralLib?.terrace;if(!K||window.CentralLib.off)return;
  const surf=R.surfaceH||R.groundHeight;
  R.addRoadDetailMesh("center-stalls",b=>{
    const v=(u,w,k)=>{const [x,z]=K.at(u,w);return b.v(x,surf(x,z)+.012,z,0,1,0,u*UV,w*UV,...k);};
    for(let u=16;u<101.9;u+=2.5)for(const [a,c,k] of [[33.75,38.9,STALL],[38.9,39.25,PALE]]){
      const e=Math.min(102,u+2.5);b.quad(v(u,a,k),v(e,a,k),v(e,c,k),v(u,c,k),UP);
    }
  },mat);
  const A=Solids();
  for(let u=19;u<101;u+=2.5)for(const d of [-.55,.55]){// 고무 주차 멈춤턱
    const p=K.at(u+1.25+d,34.5);A.box(p[0],surf(...p)+.02,p[1],.82,.11,.15,K.u,"#26282a");A.box(p[0],surf(...p)+.03,p[1],.16,.105,.155,K.u,"#c99b1d");
  }
  for(let u=18;u<104;u+=3)A.beam([...K.at(u,33.6)].flatMap((v,i)=>i?[surf(...K.at(u,33.6))-.05,v]:[v]),[...K.at(u+3,33.6)].flatMap((v,i)=>i?[surf(...K.at(u+3,33.6))-.05,v]:[v]),.2,.16,"#b5b2a9");
  A.mesh("kwanjeong-stops",API.material,scene,false);
  // 비탈 발치와 보행로 가장자리의 바위. 크기와 자리는 씨앗 고정
  const geo=new T.DodecahedronGeometry(.5,0),spots=[];
  for(let u=20;u<112;u+=.95){const r=hash(u,1);if(r<.8)spots.push([u+hash(u,2)*.5,32.9-hash(u,3)*1.1,.4+.5*hash(u,4)]);if(hash(u,5)<.5)spots.push([u,22.6+hash(u,6)*.8,.35+.4*hash(u,7)]);}
  const im=new T.InstancedMesh(geo,LOW?new T.MeshLambertMaterial({color:0xffffff}):new T.MeshStandardMaterial({color:0xffffff,roughness:.95,flatShading:true}),spots.length),o=new T.Object3D(),c=new T.Color();
  spots.forEach(([u,v,s],i)=>{const [x,z]=K.at(u,v);o.position.set(x,R.groundHeight(x,z)+s*.1,z);o.rotation.set(hash(i,1)*.5-.25,hash(i,2)*6,hash(i,3)*.5-.25);o.scale.set(s*1.5,s*.85,s*1.1);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.setHSL(.09,.08+.08*hash(i,4),.24+.13*hash(i,5)));});
  im.name="kwanjeong-rocks";im.receiveShadow=true;im.computeBoundingSphere();scene.add(im);API.stats.rocks=spots.length;
}

/* ── 4) 102동 포치와 73동 앞 옹벽 ── */
function edges(R,scene){
  const y=R.groundHeight,A=Solids();
  {// 안쪽 모서리의 14.5m 벽 앞에 짙은 회색 포치. 폭 13m, 높이 약 5m(1213022611)
    const a=[-151,289.8],b=[-137.9,296],L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[u[1],-u[0]],at=(s,d)=>[a[0]+u[0]*s+n[0]*d,a[1]+u[1]*s+n[1]*d];
    let g=-1e9;for(const s of [1,7,13.5])g=Math.max(g,y(...at(s,4.6)));
    const put=(s,d,w,h0,h1,t,k)=>{const p=at(s,d);A.box(p[0],g+h0,p[1],w,h1-h0,t,u,k);};
    put(7.25,2.3,13,3.05,5,4.6,"#53585c");put(7.25,4.62,13,3,3.06,.06,"#33373a");
    for(const s of [1.15,4.6,9.9,13.35])put(s,4.2,.5,-.6,3.05,.5,"#53585c");
    put(7.25,.35,12.6,0,3.05,.1,"#26343a");for(let s=1.2;s<13.4;s+=1.35)put(s,.42,.07,0,3.05,.09,"#a9b3b1");put(7.25,.43,12.6,2.2,2.28,.09,"#a9b3b1");
    for(let i=0;i<2;i++)put(7.25,5+i*.35,13.4-.2*i,-.7,.05-.15*(i+1),.6,"#a9a79f");
    put(7.25,2.4,13.2,-.7,.05,5,"#b3b1a9");
  }
  // 같은 동 주차 마당 쪽 벽 아래 적갈색 타일 띠
  for(const [a,b] of [[[-134.7,250.6],[-128,234.3]],[[-151,289.8],[-134.7,250.6]]]){
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[-u[1],u[0]],N=Math.ceil(L/5);
    let g=-1e9;for(let i=0;i<=N;i++)g=Math.max(g,y(a[0]+u[0]*L*i/N+n[0],a[1]+u[1]*L*i/N+n[1]));
    for(let i=0;i<N;i++){const t=(i+.5)*L/N,x=a[0]+u[0]*t+n[0]*.05,z=a[1]+u[1]*t+n[1]*.05,lo=y(x,z)-.6;A.box(x,lo,z,L/N,g+.85-lo,.14,u,hash(i,9)<.5?"#7d5145":"#825649");}
  }
  {// 흰 옹벽 3.2m, 위 청록 안전망 난간, 앞의 긴 유리 정류장 지붕(1213022627)
    const p=[[-60,48],[-50.5,58.5],[-43.5,67],[-36.5,77],[-30,88]];
    let top=-1e9;for(const q of p)top=Math.max(top,y(...q));top+=2.9;
    for(let i=1;i<p.length;i++){
      const a=p[i-1],b=p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],w=[-u[1],u[0]],lo=Math.min(y(...a),y(...b))-.4,m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      A.box(m[0],lo,m[1],L+.2,top-lo,.35,u,"#e4e3dd");
      A.box(m[0],top,m[1],L,.9,.03,u,"#4f9a93");
      if(i>1){// 벽에서 도로 쪽으로 2.2m
        const f=t=>[a[0]+u[0]*t+w[0]*1.9,a[1]+u[1]*t+w[1]*1.9],c=f(L/2),h=y(...c);
        A.box(c[0],h+2.62,c[1],L+.1,.14,1.75,u,"#5a6165");
        for(let t=.2;t<L;t+=2.9){const q=f(t);A.box(q[0]-w[0]*.75,y(...q)-.1,q[1]-w[1]*.75,.09,2.75,.09,u,"#4a5054");A.box(q[0]+w[0]*.7,y(...q)-.1,q[1]+w[1]*.7,.07,2.75,.07,u,"#4a5054");}
        A.box(c[0]-w[0]*1.1,h+.42,c[1]-w[1]*1.1,L*.7,.06,.4,u,"#8a6a4a");
      }
    }
  }
  A.mesh("center-edges",API.material,scene,!LOW);API.stats.edgeTris=A.count();
}

/* ── 5) 규장각 동쪽 길가 보도(1213022657): 갈색 블록 3m 와 검은 난간 ── */
function archiveWalk(R,scene,mat){
  const y=R.groundHeight,walk=R.surfaceH||y,line=[[-33.6,-70.8],[-18.2,-46.4],[-16.7,-44.8],[-9.6,-28.2]],pts=[];
  for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(L/2));for(let k=i>1?1:0;k<=m;k++)pts.push([a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m]);}
  const out=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1]);return d=>[p[0]-(b[1]-a[1])/L*d,p[1]+(b[0]-a[0])/L*d];});
  const TAN=lin("#97897a"),TAN2=lin("#857769");
  R.addRoadDetailMesh("archive-walk",b=>{
    const v=(i,d,k)=>{const [x,z]=out[i](d);return b.v(x,Math.max(y(x,z)+.12,walk(x,z)+.02),z,0,1,0,d*UV,i*2*UV,...k);};
    for(let i=1;i<out.length;i++)for(const [a,c,k] of [[2.96,4.6,TAN],[4.6,6.0,TAN],[6.0,6.3,TAN2]])b.quad(v(i-1,a,k),v(i,a,k),v(i,c,k),v(i-1,c,k),UP);
  },mat);
  const A=Solids();
  for(let i=1;i<out.length;i++){
    const p=out[i-1](6.2),q=out[i](6.2);if(window.Survey&&!Survey.off&&(p[1]+q[1])/2<-41)continue;// 난간은 남쪽 절반에만 있다(로드뷰 답사 2026-12-26)
    const a=[p[0],y(...p),p[1]],b=[q[0],y(...q),q[1]],u=[(q[0]-p[0])/2,(q[1]-p[1])/2];
    A.box(a[0],a[1]-.1,a[2],.05,1.15,.05,[1,0],"#1b1d1f");
    for(const h of [.98,.14])A.beam([a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],.045,.045,"#1b1d1f");
    for(let k=1;k<(LOW?5:12);k++){const t=k/(LOW?5:12);A.box(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+.16,a[2]+(b[2]-a[2])*t,.018,.84,.018,[1,0],"#1b1d1f");}
  }
  A.mesh("archive-rail",API.material,scene,false);
}

function build(R){
  const G=window.__g,scene=G.scene;
  const mat=paveMaterial();
  API.material=LOW?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.05,envMapIntensity:.6});
  const glass=LOW?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.25,envMapIntensity:.8});
  for(const [name,step] of [["driveway",()=>{for(const _ of driveway(R,mat));}],["props",()=>driveProps(R,scene,API.material)],
    ["arcade",()=>arcade(R,scene,API.material,glass,mat)],["terrace",()=>terrace(R,scene,mat)],["edges",()=>edges(R,scene)],["archive",()=>archiveWalk(R,scene,mat)]])
    try{step();}catch(e){API.error=(API.error||"")+name+": "+e;console.warn("[CenterGrounds]",name,e);}
  API.ready=true;
}
(function wait(n){
  const G=window.__g,R=window.Roads;
  if(G&&G.scene&&R?.ready&&!R.error&&(window.CentralLib?window.CentralLib.ready:true))build(R);
  else if(n<900)setTimeout(()=>wait(n+1),200);
})(0);
})();
