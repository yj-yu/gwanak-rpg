/* 서울대학교미술관 MoA (moa.js) — 151동 전용 절차 모델, 2026-11-29
   campus.json 의 "미술관"(d 151, OSM 외곽선 약 60x24m 직사각형, 원래 5층 20.2m 돌출 상자)을 실제 모습에 가깝게 다시 짓는다.
   근거(공개 자료, 거리뷰와 3D 지도 화면은 보지 않음):
     - OMA 프로젝트 페이지: 언덕 경사에 비스듬히 잘린 직육면체, 작은 가운데 코어만 땅에 닿고 나머지는 위아래로 캔틸레버, 아래는 열린 통로.
     - 영문 위키백과 'Seoul National University Museum of Art': 2005년 완공, 2006년 개관, 연면적 4,478㎡, 높이 17.5m, U글라스 외피로 안쪽 철골 트러스가 비침,
       콘크리트 코어에 캔틸레버, 강당은 경사를 살린 계단식 객석, 정문 왼쪽.
     - Lamberts(유리 제조사) 프로젝트 페이지: LINIT 형판유리 P 26/60/7(폭 262mm 채널), 반투명 외피, 지상 3층과 지하 3층, 높이 17.5m.
     - 세계일보 2024-05-14 건축 칼럼: 북쪽으로 내려가는 경사에서 상자 아래를 한 층 높이만큼 잘라 떠 보임, 가운데 콘크리트 코어(엘리베이터, 계단, 화장실)만 땅과 이어짐,
       트러스가 코어에 한쪽만 고정된 외팔보, 코어에서 끝까지 17~19m, 불규칙한 창.
     - Arquitectura Viva, DAC: 강당과 강의실이 경사를 써서 계단식, 가운데 아트리움의 사각 나선 계단, 경사로 동선.
   만든 것: 위가 평평하고 아랫면이 지형 경사를 따라 비스듬히 잘린 상자(은회색 반투명 U글라스, 세로 채널 줄, 비치는 트러스),
     정문 공원으로 열린 서측 통로와 강당 아래의 동측 보행 터널, 교내 쪽 출입 마당.
     OMA의 입면과 P-1 평면을 기존 OSM 외곽선에 맞췄다. 지하층, 세부 높이와 문 위치는 근사치다.
     설계 참고: https://arquitecturaviva.com/works/museo-de-la-universidad-nacional-de-seul-10
     단면과 출입 좌표는 building-geometry.js 의 artMuseum 에서 공유한다.
     가까운 모형은 유리 채널, 문 유리, 콘크리트와 철골, 마당과 글자 4회. 먼 모형은 2회.
   ?moa=0 이면 아무것도 안 한다(buildings.js 가 일반 건물로 짓는다). API: window.MoA = { ready, off, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const DONG="151";
const API=window.MoA={ready:false,off:QS.get("moa")==="0"||QS.get("bld")==="0",stats:{}};
if(API.off)return;
const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=151;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 지오메트리 도우미(sangsan.js 와 같은 방식) ───────── */
const {acc:Acc,tri,quad}=BuildingGeometry;
const toGeo=FacadeOpening.geometry;

function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h;return [c,c.getContext("2d")];}
function canvasTex(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;return t;}

const FTW=16,FTH=5.6;          // 24m 단변에 세 쌍의 대각재. 상부 트러스 띠 약 5.6m.
const PT=3,PTH=4;              // 맑은 유리 한 칸 = 3m x 4m

/* ───────── 텍스처 ───────── */
// OMA, Philippe Ruault 정면 사진. 낮에는 세로 유리 채널 뒤로 밝은 철골이 보인다.
// https://www.oma.com/projects/seoul-national-university-museum-of-art
// 재료 명세: https://www.aurum.re.kr/Bits/BuildingDoc.aspx?num=163&page=1&tb=K
function uglassTex(W,H,emis){
  const [c,g]=cv(W,H),px=W/FTW,py=H/FTH;
  const base=g.createLinearGradient(0,0,0,H);
  base.addColorStop(0,emis?"#776648":"#96b3b7");
  base.addColorStop(0.65,emis?"#756042":"#6e9298");
  base.addColorStop(1,emis?"#63523c":"#829fa3");
  g.fillStyle=base;g.fillRect(0,0,W,H);
  // 한 줄의 V형 대각재, 수직재와 상하부 수평재를 흐린 유리 안쪽에 표현한다.
  g.save();g.scale(px,py);g.filter=`blur(${Math.max(0.5,px*0.033)}px)`;
  g.strokeStyle=emis?"rgba(55,47,39,0.8)":"rgba(221,236,233,0.91)";
  g.lineWidth=0.38;g.beginPath();
  for(let x=0;x<FTW;x+=8){g.moveTo(x,0);g.lineTo(x+4,FTH);g.lineTo(x+8,0);}
  g.stroke();g.lineWidth=0.19;g.beginPath();
  for(let x=0;x<=FTW;x+=4){g.moveTo(x,0);g.lineTo(x,FTH);}
  g.stroke();g.restore();
  if(!emis){
    // 262mm 단위의 채널 모서리와 불균일한 유리 반사를 트러스 위에 겹친다.
    const channels=Math.round(FTW/0.262),cw=W/channels;
    for(let j=0;j<channels;j++){
      const x=j*cw,k=0.06+0.07*(0.5+0.5*Math.cos(j*2.52));
      g.fillStyle=`rgba(241,249,245,${k})`;g.fillRect(x,0,cw*0.6,H);
      g.fillStyle="rgba(58,88,99,0.31)";g.fillRect(x+cw*0.86,0,Math.max(0.7,cw*0.12),H);
      g.fillStyle="rgba(239,249,247,0.58)";g.fillRect(x,0,Math.max(0.6,cw*0.12),H);
    }
  }
  g.fillStyle=emis?"#5d5547":"#c4d3d4";g.fillRect(0,0,W,py*0.16);
  g.fillStyle=emis?"#584938":"#708993";g.fillRect(0,py*0.16,W,py*0.06);
  return canvasTex(c);
}
// 맑은 유리(창, 로비): 짙은 틀, 하늘 반사 기운, 3m 칸, 아래 1/4 가로살
function glassTex(W,emis){const [c,g]=cv(W,W);const s=W/4;// 4m 세로를 W 로, 가로 3m 를 W 로 늘림
  if(emis){g.fillStyle="#ffdca8";g.fillRect(0,0,W,W);g.fillStyle="#000";g.fillRect(0,0,W*0.025,W);g.fillRect(0,W*0.74,W,W*0.02);g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(W*0.55,W*0.1,W*0.3,W*0.6);return canvasTex(c);}
  const gr=g.createLinearGradient(0,0,0,W);gr.addColorStop(0,"#8ea3b2");gr.addColorStop(0.45,"#4d6170");gr.addColorStop(1,"#2b3640");g.fillStyle=gr;g.fillRect(0,0,W,W);
  g.fillStyle="rgba(255,255,255,0.12)";g.beginPath();g.moveTo(W*0.1,0);g.lineTo(W*0.45,0);g.lineTo(W*0.15,W);g.lineTo(0,W);g.closePath();g.fill();
  g.fillStyle="#24272a";g.fillRect(0,0,W*0.025,W);g.fillRect(0,W*0.74,W,W*0.02);g.fillRect(0,0,W,W*0.012);
  void s;return canvasTex(c);}
// 콘크리트(코어, 아랫면, 바닥, 지붕): 밝은 회색 + 거푸집 줄 + 얼룩. 정점색으로 어둡게 써서 금속 천장, 지붕도 같은 재질
function concreteTex(W){const [c,g]=cv(W,W);g.fillStyle="#b9b6b0";g.fillRect(0,0,W,W);sd=31;
  for(let i=0;i<W*W/40;i++){const v=150+rnd()*70|0;g.fillStyle=`rgba(${v},${v-2},${v-5},0.18)`;g.fillRect(rnd()*W,rnd()*W,1+rnd()*2,1+rnd()*2);}
  g.strokeStyle="rgba(80,78,74,0.35)";g.lineWidth=1;for(let k=0;k<=4;k++){g.beginPath();g.moveTo(0,k*W/4);g.lineTo(W,k*W/4);g.stroke();g.beginPath();g.moveTo(k*W/2,0);g.lineTo(k*W/2,W);g.stroke();}
  g.fillStyle="rgba(60,58,55,0.5)";for(let y=W/16;y<W;y+=W/8)for(let x=W/8;x<W;x+=W/4){g.beginPath();g.arc(x,y,1.3,0,7);g.fill();}// 폼타이 구멍
  return canvasTex(c);}

/* ───────── 짓기 ───────── */
let G=null,b=null;
function build(){
  b=G.BYDONG&&G.BYDONG.get(DONG)||G.B.find(o=>o.dong===DONG);if(!b){console.warn("[MoA] 151동 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const plan=BuildingGeometry.artMuseum(b.p);
  if(!plan)return;
  const {W,eU,eW,LU,LW,UC,back,front,west,east,door,tunnel,walkThrough,walkEntry}=plan;
  const g=(u,w)=>{const q=W(u,w);return gh(q[0],q[1]);};
  const lobby=plan.datum(g),YT=lobby+17.5;
  // OMA, Philippe Ruault, SAMOO. The high, small, slotted end faces
  // the campus road. The soffit rises to the viewer's right at the door.
  // https://www.samoo.com/en/project/11301
  let gMin=Infinity,gD=-Infinity;
  for(let u=0;u<=LU;u+=3)for(let w=0;w<=LW;w+=3){
    const h=g(u,w);
    gMin=Math.min(gMin,h);
    if(!u)gD=Math.max(gD,h);
  }
  const crossRise=2.82,YU=YT-11.68,YD=gD+3.02;
  const slope=(YU-YD)/LU;
  const yb=(u,w)=>YD+slope*u+crossRise*w/LW;

  const FA=Acc(),GA=Acc(),CA=Acc();// U글라스, 맑은 유리, 콘크리트
  const FAfar=Acc(),CAfar=Acc();
  const NW=[-eW[0],0,-eW[1]],NE=[eW[0],0,eW[1]],NU0=[-eU[0],0,-eU[1]],NU1=[eU[0],0,eU[1]];
  const P3=(u,w,y)=>{const q=W(u,w);return [q[0],y,q[1]];};
  const V=(p,n,uu,vv,k)=>[p[0],p[1],p[2],n[0],n[1],n[2],uu,vv,k];
  // 수평인 지붕과 중간 보, 기울어진 하부 보에 맞춰 트러스를 두 줄로 나눈다.
  const belt=YT-6.32;
  function facadeBay(A,u0,w0,u1,w1,n,s0,s1){
    const a=yb(u0,w0),b=yb(u1,w1),x=s0/FTW,z=s1/FTW;
    for(const [lowA,lowB,high,k] of [[a,b,belt,0.91],[belt,belt,YT,0.98]]){
      quad(A,V(P3(u0,w0,lowA),n,x,0,k),V(P3(u1,w1,lowB),n,z,0,k),
             V(P3(u1,w1,high),n,z,1,1),V(P3(u0,w0,high),n,x,1,1));
    }
  }
  const longWall=(A,w,n,flip)=>{
    for(let u=0;u<LU;u+=FTW/2){
      const next=Math.min(u+FTW/2,LU);
      facadeBay(A,u,w,next,w,n,flip?LU-u:u,flip?LU-next:next);
    }
  };
  const endWall=(A,u,n,flip)=>facadeBay(A,u,0,u,LW,n,flip?LW:0,flip?0:LW);
  longWall(FAfar,0,NW,false);longWall(FAfar,LW,NE,true);endWall(FAfar,0,NU0,true);endWall(FAfar,LU,NU1,false);
  // OMA / Philippe Ruault and Lamberts LINIT P 26/60/7. The structural
  // diagonals are behind the channel glass and disappear behind the clear cuts.
  // https://www.lamberts.info/en/project/national-university-museum-of-art/

  const cuts={w0:[[35.6,42.7,5.96,2.12,4.46]],w1:[[51.3,58.86,3.5,1.94,2.6]],
    u0:[],u1:[[21.98,LW-.18,3.47,2.01,1.89]]};
  let channels=0,clearWindows=0;
  function* channelWall(side,length,n,at,bottom){
    const origin=at(0,0),end=at(length,0);
    const tangent=[(end[0]-origin[0])/length,0,(end[2]-origin[2])/length];
    const vertex=(s,y,d,norm,k,uv)=>{
      const xyz=[origin[0]+tangent[0]*s+n[0]*d,y,origin[2]+tangent[2]*s+n[2]*d];
      return V(xyz,norm,uv[0],uv[1],k);
    };
    const face=(A,qs,localNormal,k,uv)=>{
      const [nx,ny,nz]=localNormal,normal=[tangent[0]*nx+n[0]*nz,ny,tangent[2]*nx+n[2]*nz];
      quad(A,...qs.map((q,i)=>vertex(...q,normal,k,uv?uv[i]:[.135,.395])));
    };
    const strip=(A,l,r,lowL,lowR,topL,topR,d,k)=>face(A,[[l,lowL,d],[r,lowR,d],[r,topR,d],[l,topL,d]],[0,0,1],k);
    const windows=cuts[side].map(([a,b,drop,h,lean=0])=>({
      a,b,lean,low:YT-drop-h,top:s=>YT-drop-(lean?h*Math.max(0,1-(s-a)/lean):0)
    })).filter(o=>o.low>Math.max(bottom(o.a),bottom(o.b))+.09);
    clearWindows+=windows.length;
    const stops=new Set([0,length]);
    const count=Math.ceil(length/.262);channels+=count;
    for(let i=1;i<count;i++)stops.add(i*length/count);
    for(const o of windows){stops.add(o.a);stops.add(o.b);if(o.lean)stops.add(o.a+o.lean);}
    const sorted=[...stops].sort((a,b)=>a-b);
    for(let i=0;i<sorted.length-1;i++){
      yield;
      const l=sorted[i],r=sorted[i+1],mid=(l+r)*.5;
      const hole=windows.find(o=>mid>o.a&&mid<o.b);
      const segments=hole?[[bottom(l),bottom(r),hole.low,hole.low],[hole.top(l),hole.top(r),YT,YT]]:[[bottom(l),bottom(r),YT,YT]];
      const k=.94+.06*Math.cos(Math.floor(mid*count/length)*1.72);
      for(const [loL,loR,hiL,hiR] of segments){
        // Web, bevel and 60 mm flange of the individual channels. The inner
        // coarse lining is continuous only where the channel wall is present.
        strip(CA,l,r,loL,loR,hiL,hiR,-.60,.34);
        const edge=r-Math.min(.014,(r-l)*.18);
        const e=(edge-l)/(r-l),elo=loL+(loR-loL)*e,ehi=hiL+(hiR-hiL)*e;
        strip(FA,l,edge,loL,elo,hiL,ehi,0,k);
        face(FA,[[edge,elo,0],[r,loR,-.010],[r,hiR,-.010],[edge,ehi,0]],[.58,0,.815],k*1.09);
        face(FA,[[r,loR,-.010],[r,loR,-.060],[r,hiR,-.060],[r,hiR,-.010]],[1,0,0],k*.88);
      }
    }
    // Square-edged steel diagonals and chord returns, set inside the glazing.
    function brace(x0,y0,x1,y1,width,depth){
      const len=Math.hypot(x1-x0,y1-y0),dx=-(y1-y0)/len*width*.5,dy=(x1-x0)/len*width*.5;
      const pts=[[x0-dx,y0-dy],[x1-dx,y1-dy],[x1+dx,y1+dy],[x0+dx,y0+dy]];
      face(CA,pts.map(q=>[...q,depth]),[0,0,1],1.72);
      for(const [a,b,norm] of [[0,1,[-dx/(width*.5),-dy/(width*.5),0]],[2,3,[dx/(width*.5),dy/(width*.5),0]]]){
        face(CA,[[...pts[a],depth],[...pts[b],depth],[...pts[b],depth-.16],[...pts[a],depth-.16]],norm,1.13);
      }
    }
    const bays=Math.round(length/4),span=length/bays;
    // A second chord is visible behind the glass. On the two long
    // elevations the deeper downhill end opens into three truss bands.
    const limit=side==="u1"?2.15:3.96;
    const low=s=>side==="u1"?belt-3.55+1.92*s/length:Math.max(belt-limit,bottom(s)+.41);
    for(let j=0;j<bays;j++){
      const a=j*span,b=(j+1)*span;
      const lowA=low(a),lowB=low(b);
      brace(a,lowA,b,lowB,.18,-.255);
      if(side!=="u1"&&lowA-bottom(a)>1&&lowB-bottom(b)>1){
        brace(a,j%2?lowA:bottom(a)+.16,b,j%2?bottom(b)+.16:lowB,.24,-.265);
        if(j)brace(a,bottom(a)+.1,a,lowA,.17,-.31);
      }
      for(const [loA,loB,hi] of [[lowA,lowB,belt],[belt,belt,YT-.76]]){
        brace(a,j%2?hi-.11:loA+.10,b,j%2?loB+.10:hi-.11,.33,-.27);
        if(j>0)brace(a,loA,a,hi,.17,-.30);
      }
    }
    if(side==="u1"){
      brace(0,belt-3.12,length,belt-1.84,.17,-.30);
      for(let i=1;i<bays;i++)brace(i*span,bottom(i*span)+.11,i*span,low(i*span),.18,-.31);
    }
    brace(0,belt,length,belt,.19,-.22);
    brace(0,YT-.76,length,YT-.76,.21,-.20);
    strip(CA,0,length,YT-.71,YT-.71,YT-.16,YT-.16,.009,1.06);
    strip(CA,0,length,YT-.185,YT-.185,YT-.13,YT-.13,.021,.37);
    brace(0,bottom(0)+.12,length,bottom(length)+.12,.18,-.21);
    // Return the top and lower edge to the inner lining. Looking up from
    // below cannot expose the sky between the transparent skin and its backing.
    face(CA,[[0,YT,-.60],[length,YT,-.60],[length,YT,0],[0,YT,0]],[0,-1,0],.96);
    face(CA,[[0,bottom(0),0],[length,bottom(length),0],[length,bottom(length),-.60],[0,bottom(0),-.60]],[0,1,0],.82);
    for(const x of [0,length]){
      const facing=x===0?1:-1;
      face(CA,[[x,bottom(x),0],[x,bottom(x),-.60],[x,YT,-.60],[x,YT,0]],[facing,0,0],.86);
    }
    // External retaining profiles. Break the midrail where there is clear glass.
    for(const y of [belt,YT-.055]){
      for(const [i,l] of sorted.slice(0,-1).entries()){
        const r=sorted[i+1],mid=(l+r)*.5;
        if(windows.some(o=>mid>o.a&&mid<o.b&&y>o.low&&y<o.top(mid)))continue;
        strip(CA,l,r,y-.042,y-.042,y+.042,y+.042,.023,1.14);
      }
    }
    for(const o of windows){
      const l=o.a,r=o.b,low=o.low,hl=o.top(l),hr=o.top(r),d=-.18;
      const p=[[l,low],[r,low],[r,hr],o.lean?[l+o.lean,hr]:[l,hl]];
      for(let i=0;i<4;i++){
        const a=p[i],b=p[(i+1)%4],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const norm=[(a[1]-b[1])/len,(b[0]-a[0])/len,0];
        face(CA,[[...a,0],[...b,0],[...b,d],[...a,d]],norm,.78);
        // The sloping clear opening has a broad, proud silver perimeter, visible against both glass types.
        if(o.lean)brace(a[0],a[1],b[0],b[1],.125,.055);
      }
      const panes=o.lean?1:Math.max(1,Math.round((r-l)/2.5));
      const divisions=o.lean?[l,l+o.lean,r]:Array.from({length:panes+1},(_,j)=>l+(r-l)*j/panes);
      for(let j=0;j<divisions.length-1;j++){
        const x0=divisions[j],x1=divisions[j+1];
        const uv=[[.05,.08],[.49,.08],[.49,.65],[.05,.65]];
        face(GA,[[x0,low,d],[x1,low,d],[x1,o.top(x1),d],[x0,o.top(x0),d]],[0,0,1],1.05,uv);
        if(j&&!o.lean)brace(x0,low,x0,o.top(x0),.055,d+.04);
      }
    }
  }
  // 아랫면(비스듬한 천장, 어두운 금속): 법선은 아래쪽
  const cross=crossRise/LW,nl=Math.hypot(slope,cross,1);
  const NS=[(eU[0]*slope+eW[0]*cross)/nl,-1/nl,(eU[1]*slope+eW[1]*cross)/nl];
  const soffit=(A)=>{const su=6,sw=LW/4;for(let u=0;u<LU-1e-6;u+=su)for(let w=0;w<LW-1e-6;w+=sw){const u1=Math.min(LU,u+su),w1=Math.min(LW,w+sw);
      quad(A,V(P3(u,w,yb(u,w)),NS,u/4,w/4,0.42),V(P3(u1,w,yb(u1,w)),NS,u1/4,w/4,0.42),V(P3(u1,w1,yb(u1,w1)),NS,u1/4,w1/4,0.42),V(P3(u,w1,yb(u,w1)),NS,u/4,w1/4,0.42));}};
  // 지붕(어두운 시트) + 얇은 금속 테두리
  const roof=(A)=>{const UP=[0,1,0];quad(A,V(P3(0,0,YT),UP,0,0,0.5),V(P3(LU,0,YT),UP,LU/4,0,0.5),V(P3(LU,LW,YT),UP,LU/4,LW/4,0.5),V(P3(0,LW,YT),UP,0,LW/4,0.5));};
  for(const A of [CA,CAfar]){soffit(A);roof(A);}

  // P-1 is one compact service block with two piers, not a glass box
  // filling the section. Keep its door on the east side of the forecourt.
  const UP=[0,1,0],DOWN=[0,-1,0];
  function panel(A,a,c,d,f,n,k,s=3,v=3) {
    // Local vertices in metres (u, w, elevation). Use physical UV lengths.
    const du=Math.hypot(c[0]-a[0],c[1]-a[1])/s;
    const dv=Math.hypot(f[0]-a[0],f[1]-a[1],f[2]-a[2])/v;
    quad(A,V(P3(...a),n,.04,.06,k),V(P3(...c),n,du+.04,.06,k),
      V(P3(...d),n,du+.04,dv+.06,k),V(P3(...f),n,.04,dv+.06,k));
  }
  function post(A,u,U,w,F,y,Y,k) {
    panel(A,[u,w,y],[U,w,y],[U,w,Y],[u,w,Y],NW,k);
    panel(A,[U,F,y],[u,F,y],[u,F,Y],[U,F,Y],NE,k);
    panel(A,[u,F,y],[u,w,y],[u,w,Y],[u,F,Y],NU0,k);
    panel(A,[U,w,y],[U,F,y],[U,F,Y],[U,w,Y],NU1,k);
    panel(A,[u,w,Y],[U,w,Y],[U,F,Y],[u,F,Y],UP,k*1.1);
    if(y>=gMin)panel(A,[u,w,y],[U,w,y],[U,F,y],[u,F,y],DOWN,k*.64);
  }
  const cutL=door-1.66,cutR=door+1.66,F=front;
  for(const A of [CA,CAfar]){
    const wall=(a,c,d,f,n,k,y=gMin-.42)=>{
      panel(A,[a,c,y],[d,f,y],[d,f,yb(d,f)],[a,c,yb(a,c)],n,k,4,4);
    };
    wall(back,east,back,west,NU0,.83);
    wall(back,west,F,west,NW,.96);
    wall(F,east,back,east,NE,.75);
    wall(F,west,F,cutL,NU1,1.09);
    wall(F,cutR,F,east,NU1,1.09);
    wall(F,cutL,F,cutR,NU1,.84,lobby+3.14);
    if(A===CAfar)panel(A,[F,cutL,gMin-.42],[F,cutR,gMin-.42],[F,cutR,lobby+3.14],[F,cutL,lobby+3.14],NU1,.19);
  }
  // Recessed glazed double door and sidelights. Dark inner joints, brushed
  // metal uprights, shallow step-free sill and paired pull handles.
  const inner=F-.205;
  const cutsDoor=[cutL,door-1.06,door,door+1.06,cutR];
  for(let j=1;j<cutsDoor.length;j++){
    const a=cutsDoor[j-1],z=cutsDoor[j];
    panel(GA,[inner,a,lobby],[inner,z,lobby],[inner,z,lobby+3.14],[inner,a,lobby+3.14],NU1,.56,2.6,3.64);
  }
  for(const w of cutsDoor)post(CA,inner-.02,F-.065,w-.036,w+.036,lobby-.03,lobby+3.14,1.38);
  for(const y of [0,.92,2.5,3.09])post(CA,inner,F-.058,cutL,cutR,lobby+y,lobby+y+.048,1.3);
  for(const w of [door-.11,door+.11])post(CA,F-.085,F-.045,w-.018,w+.018,lobby+.82,lobby+1.54,1.8);
  post(CA,inner,F+.05,cutL,cutR,lobby-.18,lobby,.68);
  post(CA,inner,F+.045,cutL,cutR,lobby+3.13,lobby+3.26,1.32);
  // Junctions between the white concrete panels and a recessed base.
  for(const w of [west+.93,west+2.16,west+3.39,8.36,9.35,11.15,12.95,14.75,east-.7]){
    post(CA,F,F+.009,w-.007,w+.007,lobby,lobby+3.68,.31);
  }
  for(const [l,r] of [[west,cutL],[cutR,east]]){
    for(const y of [1.22,2.45,3.68])post(CA,F,F+.01,l,r,lobby+y,lobby+y+.014,.41);
    post(CA,F,F+.014,l,r,gMin-.08,lobby+.107,.48);
  }
  // Walk the same two triangles that are sent to WebGL. Only this patch
  // of pavement is raised. Fade into the path to R756 before its first edge.
  const floorMesh=Acc();
  const {limit}=plan;
  const {a,b:end,side,wall,clear}=tunnel;
  const linear=(x,l,r)=>clamp((x-l)/(r-l),0,1);
  const low=g(a,side)+.105,high=g(end,side)+.105;
  const alley=u=>low+(high-low)*linear(u,a,end);
  const courtHeight=(u,w)=>{
    const h=g(u,w)+.071;
    if(w>=side+wall)return h;
    if(w>=east){
      if(u>=a&&u<=end)return alley(u);
      const blend=1-linear(w,east,side);
      return h+Math.max(0,lobby-h)*blend*linear(u,front-2,front+1)*(1-linear(u,front+3,front+9));
    }
    const across=linear(w,.18,7.1)*(1-linear(w,19.1,23.94));
    const rise=linear(u,back+1,front-2)*(1-linear(u,front+4,59));
    if(Math.abs(u-front)<3.35&&Math.abs(w-door)<2.6)return Math.max(h,lobby);
    return h+Math.max(0,lobby-h)*across*rise;
  };
  function divisions(edge,span){
    const list=[edge[0]];
    for(let i=1;i<edge.length;i++){
      const l=edge[i-1],r=edge[i],n=Math.ceil((r-l)/span);
      for(let j=1;j<=n;j++)list.push(j===n?r:l+(r-l)*(j/n));
    }
    return list;
  }
  const U=divisions([.12,back,a,back+5,UC,end,F,F+1.33,F+3.34,LU,92.58],1.95);
  const Z=divisions([.18,west,7.1,door-2.5,door,door+2.5,east,side,side+wall,23.94],1.92);
  // Shear just the end of the fan to meet the existing sidewalk.
  const edgeU=(i,w)=>U[i]+linear(U[i],LU,92.58)*(limit(w)-92.58);
  const ys=U.map((_,i)=>Z.map(w=>courtHeight(edgeU(i,w),w)));
  const floor=(u,w)=>{
    if(u<.12||w<.18||w>23.94||u>limit(w))return;
    let i=0,j=0,r=U.length-1;
    while(r-i>1){const m=(i+r)>>1;if(u>edgeU(m,w))i=m;else r=m;}
    r=Z.length-1;
    while(r-j>1){const m=(j+r)>>1;if(w>Z[m])j=m;else r=m;}
    const z=Z[j],q=Z[j+1],v=(w-z)/(q-z);
    const diagonal=edgeU(i,z)*(1-v)+edgeU(i+1,q)*v;
    const y0=ys[i][j],y1=ys[i+1][j],y2=ys[i+1][j+1],y3=ys[i][j+1];
    if(u>=diagonal)return y0+(y1-y0)*((u-diagonal)/(edgeU(i+1,z)-edgeU(i,z)))+(y2-y0)*v;
    return y0+(y3-y2)*((diagonal-u)/(edgeU(i+1,q)-edgeU(i,q)))+(y2-y0)*v;
  };
  API.floorAt=(x,z)=>b.collapsed||b.ch?undefined:floor(plan.uOf(x,z),plan.wOf(x,z));
  const tile=(i,j)=>{
    const u=edgeU(i,Z[j]),w=Z[j],y=ys[i][j];
    // Gentle fall-off under the canopy, with brighter stones at the edge.
    const e=Math.min(LU-u,u,w,LW-w);
    const shade=1-.49*linear(e,0,6)-.14*linear(1.8-Math.hypot(
      u-clamp(u,back,F),w-clamp(w,west,east)),0,1.8);
    return {p:P3(u,w,y),shade};
  };
  for(let i=0;i<U.length-1;i++)for(let j=0;j<Z.length-1;j++){
    if(U[i]>=back&&U[i+1]<=F&&Z[j]>=west&&Z[j+1]<=east)continue;
    const t=(i*31+j*43+i*j*13)%5,q=(i*13+j*7+j*j)%2;
    const x=t*200+12,y=q*148+446;
    const stone=(k,l,du,dw)=>{
      const {p,shade}=tile(k,l);
      return V(p,UP,(x+du*188)/1024,1-(y+dw*138)/768,shade);
    };
    quad(floorMesh,stone(i,j,0,0),stone(i+1,j,1,0),stone(i+1,j+1,1,1),stone(i,j+1,0,1));
  }
  // Timber benches under the overhang and the round rail along the park
  // edge. Keep both clear of the short route from the service walk.
  function tint(offset,r,g,b) {
    for(let i=offset;i<CA.c.length;i+=3){
      CA.c[i]*=r;CA.c[i+1]*=g;CA.c[i+2]*=b;
    }
  }
  for(const seat of plan.seats){
    const {u,w,len,width}=seat;
    const top=Math.max(floor(u,w),floor(u+len,w+width))+.45;
    const j=CA.c.length;
    for(const t of [u+.19,u+len-.33]){
      post(CA,t,t+.14,w+.05,w+width-.05,floor(t,w)-.17,top-.085,.74);
    }
    for(let i=0;i<4;i++){
      const a=w+i*width/4;
      post(CA,u,u+len,a,a+width/4-.016,top-.094,top,.68+i%2*.28);
    }
    tint(j,.58,.277,.136);
  }
  const rail={...plan.rail};
  const yRail=u=>rail.y0+(rail.y1-rail.y0)*(u-rail.u)/(rail.end-rail.u);
  rail.y0=floor(rail.u,rail.w)+1.03;
  rail.y1=floor(rail.end,rail.w)+1.03;
  for(let i=0;i<=4;i++){
    const u=rail.u+.15+(rail.end-rail.u-.3)*i/4,w=rail.w;
    post(CA,u-.044,u+.044,w-.054,w+.054,floor(u,w)-.035,yRail(u),.75);
  }
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6,point=(u,t)=>[u,rail.w+rail.r*Math.cos(t),yRail(u)+rail.r*Math.sin(t)];
    const a=point(rail.u,angle),d=point(rail.end,angle),b=point(rail.u,angle+Math.PI/6),c=point(rail.end,angle+Math.PI/6);
    const sn=Math.sin(angle+Math.PI/12),cs=Math.cos(angle+Math.PI/12);
    panel(CA,a,d,c,b,[cs*eW[0],sn,cs*eW[1]],1.31);
    for(const [v,q,n] of [[a,b,NU0],[d,c,NU1]]){
      tri(CA,V(P3(...v),n,0,0,.9),V(P3(...q),n,0,0,.9),V(P3(v[0],rail.w,yRail(v[0])),n,.1,.1,1.22));
    }
  }
  // The recess beside the entrance carries an original colour study.
  // The interactive knot inside uses the same warm/cool rhythm.
  post(CA,F,F+.021,8.32,11.18,lobby+.096,lobby+3.69,.12);
  const pigments=[[.03,.16,.21],[.12,.55,.52],[1.18,.36,.105],[.22,.18,.46],[1.43,1.34,1.08]];
  for(let i=0;i<5;i++)for(let j=0;j<7;j++){
    const y=lobby+.13+j*.501,l=8.36+i*.556,old=CA.c.length;
    panel(CA,[F+.033,l,y],[F+.033,l+.538,y],[F+.033,l+.538,y+.48],[F+.033,l,y+.48],NU1,1.15);
    tint(old,...pigments[(i*i+3*j+i+j*j)%pigments.length]);
  }
  // Long, recessed seams between the aluminium soffit panels.
  for(let i=1;i<14;i++){
    const u=LU*i/14,du=.018;
    panel(CA,[u,0,yb(u,0)-.019],[u+du,0,yb(u+du,0)-.019],
      [u+du,LW,yb(u+du,LW)-.019],[u,LW,yb(u,LW)-.019],NS,.146);
  }
  // The east return protects a 2.2 x 2.8 x 20 m clear walk. A single
  // rising slab meets both landings, with daylight visible at each end.
  const outside=side+wall;
  for(const A of [CA,CAfar]){
    const al=alley(a)+clear,ah=alley(end)+clear;
    panel(A,[a,side,gMin-.42],[end,side,gMin-.42],[end,side,ah],[a,side,al],NW,.62);
    panel(A,[end,outside,gMin-.42],[a,outside,gMin-.42],[a,outside,al+.29],[end,outside,ah+.29],NE,.78);
    panel(A,[a,east,al],[end,east,ah],[end,outside,ah],[a,outside,al],DOWN,.55);
    panel(A,[a,east,al+.29],[end,east,ah+.29],[end,outside,ah+.29],[a,outside,al+.29],UP,.94);
    for(const [u,y,n] of [[a,al,NU0],[end,ah,NU1]]){
      panel(A,[u,side,gMin-.4],[u,outside,gMin-.4],[u,outside,y],[u,side,y],n,.94);
      panel(A,[u,east,y],[u,outside,y],[u,outside,y+.29],[u,east,y+.29],n,1.14);
    }
  }

  /* 재질 */
  const FW=MOBILE?512:1024;
  const fTex=uglassTex(FW,FW/2,false),fEm=uglassTex(256,128,true);
  const gTex=glassTex(MOBILE?128:256,false),gEm=glassTex(64,true);
  const cTex=concreteTex(MOBILE?256:512);
  const env=(window.Render&&Render.envMap)||(window.BUILDINGS&&BUILDINGS._env)||null;
  const MF=new T.MeshStandardMaterial({color:"#ffffff",map:fTex,vertexColors:true,roughness:0.40,metalness:0.12,
    envMap:env,envMapIntensity:0.55,emissive:0xffdcaa,emissiveMap:fEm,emissiveIntensity:0});
  // 반대편 하늘에서 들어와 채널 유리 안에서 산란하는 빛. 그늘 면의 낮은 휘도를
  // 보완하고 해가 진 뒤에는 실내 조명만 남긴다.
  const daylight={value:1};
  MF.onBeforeCompile=shader=>{
    shader.uniforms.moaDaylight=daylight;
    shader.fragmentShader='uniform float moaDaylight;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      float directY=dot(reflectedLight.directDiffuse,vec3(0.2126,0.7152,0.0722));
      float scatter=moaDaylight*(1.0-smoothstep(0.02,0.36,directY));
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(0.12,0.17,0.19)*scatter;
    `);
  };
  const MG=new T.MeshStandardMaterial({color:"#ffffff",map:gTex,vertexColors:true,roughness:0.15,metalness:0.3,envMap:env,envMapIntensity:0.9,emissive:0xffd08a,emissiveMap:gEm,emissiveIntensity:0});
  const MC=new T.MeshLambertMaterial({color:"#ffffff",map:cTex,vertexColors:true});
  const channelsMat=new T.MeshStandardMaterial({color:0x91b1ca,vertexColors:true,roughness:.40,metalness:.14,
    transparent:true,opacity:.46,depthWrite:false,envMap:env,envMapIntensity:.62,emissive:0xbdcacc,emissiveIntensity:0});
  channelsMat.onBeforeCompile=MF.onBeforeCompile;
  const far=toGeo([[FAfar,0],[CAfar,2]]);
  function* detailed(){
    yield* channelWall('w0',LU,NW,(s,y)=>P3(s,0,y),s=>yb(s,0));
    yield* channelWall('w1',LU,NE,(s,y)=>P3(s,LW,y),s=>yb(s,LW));
    yield* channelWall('u0',LW,NU0,(s,y)=>P3(0,s,y),s=>yb(0,s));
    yield* channelWall('u1',LW,NU1,(s,y)=>P3(LU,s,y),s=>yb(LU,s));
    return toGeo([[FA,3],[GA,1],[CA,2]]);
  }
  if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry)m.geometry.dispose();m.geometry=far;m.material=[MF,MG,MC,channelsMat];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.moa=1;m.updateMatrixWorld(true);

  b.walkThrough=walkThrough;
  b.walkEntry=walkEntry;
  // Use the existing sign draw for the close-range paving. No new image
  // downloads, extra transparent layer or separate draw for each slab.
  const publicCourt=()=>{
    const k=MOBILE?.5:1,[c,x]=cv(1024*k,768*k);
    x.scale(k,k);x.fillStyle="#454746";x.fillRect(0,428,1024,340);
    sd=635;
    for(let j=0;j<2;j++)for(let i=0;i<5;i++){
      const l=i*200+12,v=j*148+446;
      for(let t=0;t<4;t++)for(let m=0;m<2;m++){
        const bright=(m+t+i*5+j*7)%17===0||rnd()>.955;
        const g=bright?198+Math.floor(rnd()*18):119+Math.floor(rnd()*36);
        const a=l+94*m,b=v+34.5*t;
        x.fillStyle="rgb("+g+","+(g-1)+","+(g-2)+")";x.fillRect(a+.64,b+.54,92.72,33.36);
        x.fillStyle="rgba(255,255,255,.22)";x.fillRect(a+1,b+.62,92,.77);
      }
    }
    for(let j=0;j<10500;j++){
      x.fillStyle=j%2?"rgba(35,31,19,.075)":"rgba(244,246,244,.09)";
      x.fillRect(rnd()*1024,430+rnd()*337,.7+rnd()*2.4,.5+rnd()*1.6);
    }
    // The wall sign and the museum's current identity share the sloping black mark and right-aligned type.
    // https://triple.guide/attractions/a6ab7698-d135-4989-a15f-a0142792bd89
    x.fillStyle="#181818";x.beginPath();x.moveTo(469,32);x.lineTo(942,32);x.lineTo(942,171);x.lineTo(469,270);x.closePath();x.fill();
    x.textAlign="right";x.textBaseline="middle";x.font="600 49px Arial,sans-serif";SignLettering.line(x,"Seoul National University Museum of Art",942,312,905);
    x.font="650 55px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";x.fillText("서울대학교미술관",942,378);
    // The wall marks face the park and the entrance plaza respectively.
    const t=canvasTex(c),l=0,r=1,z=1-418/768;
    function mark(p,q,n,y,h){
      const point=(a,v)=>P3(a[0],a[1],v);
      quad(floorMesh,V(point(p,y),n,l,z,1),V(point(q,y),n,r,z,1),
        V(point(q,y+h),n,r,1,1),V(point(p,y+h),n,l,1,1));
    }
    mark([UC-2.1,west-.04],[UC+2.1,west-.04],NW,floor(UC,west-.04)+1.36,1.72);
    mark([F+.04,cutL-1.66],[F+.04,cutL-.23],NU1,lobby+1.24,.585);
    const mm=new T.Mesh(toGeo([[floorMesh,0]],true),new T.MeshLambertMaterial({
      map:t,vertexColors:true,alphaTest:.36
    }));
    mm.geometry.clearGroups();mm.name="moa-sign";mm.receiveShadow=true;return mm;
  };
  const sign=publicCourt();
  m.add(sign);

  /* 높이 정보, 이름표 */
  b.fl=3;b.ground=gMin;b.H=YT-gMin;b.h=17.5;b.top=YT;
  if(b.labelS)b.labelS.position.set(b.c[0],b.top+5,b.c[1]);

  // Keep the original 300 ms detail and emissive update.
  const NEAR=MOBILE?450:700;/* 일반 시야 거리 안에서는 부품을 숨기지 않는다(사용자 지시 2026-11-29) */const MB=G.MATS&&G.MATS.brick&&G.MATS.brick[1];const cx=b.c[0],cz=b.c[1];const updateFacade=BuildingGeometry.nearModel(b,far,NEAR,detailed,m=>{
    Object.assign(API.stats,{channels,clearWindows,tris:m.index.count/3});
  });let cur="far";
  const tick=()=>{try{cur=updateFacade()?"near":"far";sign.visible=cur==="near"||BuildingGeometry.distanceToBuilding(b)<NEAR;
      const e=MB?MB.emissiveIntensity:0;MF.emissiveIntensity=e*0.55;MG.emissiveIntensity=e*1.1;const re=window.Render&&Render.envMap;if(re&&MG.envMap!==re){MF.envMap=MG.envMap=channelsMat.envMap=re;MF.needsUpdate=MG.needsUpdate=channelsMat.needsUpdate=true;}
      daylight.value=clamp(1-e/0.8,0,1);channelsMat.emissiveIntensity=.16+.20*e;MG.envMapIntensity=0.25+0.7*daylight.value;API.stats.draws=cur==="near"?4:2;}catch(err){}};
  setInterval(tick,300);tick();
  API.mesh=m;API.sign=sign;
  API.stats=Object.assign(API.stats,{LU:+LU.toFixed(1),LW:+LW.toFixed(1),YD:+YD.toFixed(2),YU:+YU.toFixed(2),YT:+YT.toFixed(2),gMin:+gMin.toFixed(2),
    height:17.5,lobby,core:[UC,front-back,east-west],walkEntry,
    pavers:sign.geometry.index.count/3,tunnel:[2.2,tunnel.clear,tunnel.b-tunnel.a],channels,clearWindows,tris:far.index.count/3,trisFar:far.index.count/3,center:[cx,cz],axis:eU,side:eW});
  API.ready=true;console.log("[MoA]",JSON.stringify(API.stats));
}

/* ───────── 시작: 길(지면 높이), 건물 그래픽(buildings.js)이 끝난 뒤 ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("MoA",f,{dong:"151"}):f)(()=>{(function bw(k){const BL=window.BUILDINGS;if(!BL||BL.off||BL.ready||k>80){try{build();}catch(e){console.warn("[MoA]",e);API.error=String(e);}}else setTimeout(()=>bw(k+1),150);})(0);});
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
