/* 버들골 풍산마당 (pungsan.js) — 풍산마당 에셋 스레드, 2026-11-29
   campus.json 의 건물 "버들골 풍산마당"(OSM 외곽선, 원래는 높이 15.8m 상자)을 실제 모양에 가까운 야외 원형극장으로 다시 짓는다.
   - 모양 근거: 사용자가 보낸 사진(참고만, 텍스처로 쓰지 않음)과 OSM 외곽선, 주변 도로. 모두 코드로 만든 절차 지오메트리(외부 모델, Higgsfield 0).
     ,  반원 계단 객석 13단(밝은 화강석) + 맨 위 산책 단 + 뒤 잔디 둔덕, 통로 자리마다 작은 블록 디딤, 무대 앞 붉은 벽돌 띠.
     ,  무대 쪽 금속 셸: 객석 서쪽 뒤를 따라 낮은 벽으로 뻗다가 무대 위에서 크게 솟아 휘어진 날개 캐노피가 되고, 동쪽에서 다리처럼 내려앉는다.
       그 아래 아치 입구와 무대 뒤 유리벽 공간. 은회색 알루미늄 패널 격자는 256px 절차 텍스처, MeshStandard 금속(Render.envMap/scene.environment 반사).
     ,  무대 원형 단, 회색 블록 포장 원형 광장, 가로등.
   - 방향: 무대 셸은 북쪽(도로, 주차 쪽, 회전 교차로 (366,354) 방향), 객석은 남쪽 버들골 잔디 쪽으로 오른다.
   - 지형: 지형 격자를 건드리지 않는다(이 파일은 본문 뒤에 붙어 campus.json 을 다듬을 수 없음). 광장 높이 Y0 = 광장 안 지면 최고점 +6cm,
     무대 뒤 포장은 북서쪽 보행로까지 낮아진다. 양쪽 객석 끝은 디딤 높이 중간에서 잔디 사면으로 이어진다.
     걷는 높이: Roads.surfaceH와 Roads.lift가 함께 쓰는 바닥에 연결해 광장, 무대, 객석 단, 둔덕 위에서 사람이 그 면을 딛게 한다(밖은 원래 값 그대로).
   - 충돌, 길찾기: 건물 객체(b)는 그대로 두고(이름표, 문, 건물 카드, 부수기 유지) b.p 를 셸 바닥 띠(낮은 벽 + 무대 뒤 공간)로 바꾼다.
     객석, 광장은 걸어 들어갈 수 있다. b.mesh 는 셸 메시로 바꿔 쓴다(그리기 호출 1개 재사용).
   - 그리기 호출: 셸(b.mesh) 1 + 석재, 잔디, 가로등 기둥 1 + 등 머리 1 + 무대 조명 빛줄기 1(켜질 때만) = 3~4. 450m(휴대폰 300m) 밖이면 셸만 남김.
   - 재미: 객석에서 E → 앉아 쉬기(체력), 조명이 켜져 있으면 공연 보기. 축제(npc-mind 봄 축제) 17시 이후나 매일 저녁 18:30~22:30 무대 조명.
     clubs.js 의 공연 단계(at:"pungsan")가 이 무대를 쓴다(Pungsan.venue()).
   - 다른 스레드와의 경계: 버들골 공원 디테일(real-details.js)은 풍산마당 반경 36m(Pungsan.zone) 안에 물건을 두지 않는다.
   - ?pungsan=0 이면 아무것도 안 한다(원래 상자 건물 그대로, 단 buildings.js 도 이름으로 건너뛰므로 원래 index.html 상자).
   API: window.Pungsan = { ready, O, Y0, zone:{x,z,r}, surf(x,z), venue(), lit(), show(on), stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const NAME="버들골 풍산마당";
const API=window.Pungsan={ready:false,off:QS.get("pungsan")==="0",stats:{},zone:{x:395.5,z:393,r:36}};
if(API.off)return;
const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const D2R=Math.PI/180,PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;

/* ───────── 배치 (campus.json 미터 좌표: x 동쪽, z 남쪽) ─────────
   O = 무대 광장 중심. 객석은 남동쪽을 감싸고, 큰 은색 셸은 북서쪽 진입로를 바라본다(항공사진과 북서쪽 거리뷰). */
const O=[395.5,393],ROT=43*D2R;
const dir=t=>[Math.sin(t+ROT),Math.cos(t+ROT)];
const at=(t,r)=>{const d=dir(t);return [O[0]+d[0]*r,O[1]+d[1]*r];};
const wrapA=a=>{while(a>PI)a-=2*PI;while(a<=-PI)a+=2*PI;return a;};
const polar=(x,z)=>{const dx=x-O[0],dz=z-O[1];return [Math.hypot(dx,dz),wrapA(Math.atan2(dx,dz)-ROT)];};
const R0=12.6,ROWS=13,RD=0.95,RISE=0.42,RW=R0+ROWS*RD,RT=RW+2.25,RB=RT+7,TH=105*D2R;
const plazaR=t=>{const a=Math.abs(t);return a<=TH?R0:a>=125*D2R?17:lerp(R0,17,(a-TH)/(20*D2R));};
const SC=at(PI,1.5),SR=6.5,SH=0.5,lip=.36;// 무대 원형 단
// 셸 등뼈: [θ°, 바닥 반지름, 높이, 안쪽으로 내민 길이]. 서쪽 낮은 벽 → 무대 위 날개 → 동쪽 다리
const SPINE=[[-50,RT+1.3,1.1,0],[-80,RT+1.2,1.3,0.1],[-108,RT+0.4,1.6,0.3],[-128,RT-3.5,2.4,0.8],[-146,20.5,4.6,3.0],[-161,18.2,8.0,6.8],[-176,17.2,10.2,9.4],[168,17.2,10.4,9.8],[153,17.6,9.4,8.4],[140,16.8,5.8,4.0],[129,15.4,2.2,1.0],[121,14.6,0.4,0.1]];

/* ───────── 작은 절차 텍스처 (256px 캔버스 2장) ───────── */
function cv(n){const c=document.createElement("canvas");c.width=c.height=n;return [c,c.getContext("2d")];}
let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
function stoneTex(){const [c,g]=cv(256);g.fillStyle="#ffffff";g.fillRect(0,0,256,256);
  for(let i=0;i<5200;i++){const v=rnd();g.fillStyle=v<0.5?`rgba(40,40,40,${0.05+rnd()*0.08})`:`rgba(255,255,255,${0.2*rnd()})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2);}
  for(let by=0;by<4;by++)for(let bx=0;bx<4;bx++){g.fillStyle=`rgba(0,0,0,${rnd()*0.06})`;g.fillRect(bx*64,by*64,64,64);}
  g.fillStyle="rgba(60,60,60,0.55)";for(let k=0;k<4;k++){g.fillRect(k*64,0,2,256);g.fillRect(0,k*64,256,2);}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function panelTex(){const [c,g]=cv(256);// 4×4 패널, 이음줄 + 패널마다 미세한 색 차
  for(let py=0;py<4;py++)for(let px=0;px<4;px++){const k=214+Math.floor(rnd()*22);g.fillStyle=`rgb(${k},${k+2},${k+5})`;g.fillRect(px*64,py*64,64,64);
    const gr=g.createLinearGradient(px*64,py*64,px*64+64,py*64+64);gr.addColorStop(0,"rgba(255,255,255,0.10)");gr.addColorStop(1,"rgba(0,0,0,0.07)");g.fillStyle=gr;g.fillRect(px*64,py*64,64,64);}
  g.fillStyle="rgba(70,76,84,0.85)";for(let k=0;k<4;k++){g.fillRect(k*64,0,2,256);g.fillRect(0,k*64,256,2);}
  g.fillStyle="rgba(255,255,255,0.35)";for(let k=0;k<4;k++){g.fillRect(k*64+2,0,1,256);g.fillRect(0,k*64+2,256,1);}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}

/* ───────── 지오메트리 누적기 ───────── */
function Acc(){return {p:[],u:[],c:[],i:null};}
const col=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
function tri(A,a,b,c,ua,ub,uc,k){A.p.push(...a,...b,...c);A.u.push(...ua,...ub,...uc);for(let n=0;n<3;n++)A.c.push(...(Array.isArray(k[0])?k[n]:k));}
// 사각형 a-b-c-d(둘레 순서). 뒤집힌 면도 DoubleSide 라 보인다
function quad(A,a,b,c,d,ua,ub,uc,ud,k){tri(A,a,b,c,ua,ub,uc,k);tri(A,a,c,d,ua,uc,ud,Array.isArray(k[0])?[k[0],k[2],k[3]]:k);}
function toGeo(A){if(!A.i)return BuildingGeometry.flatParts([A]);const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(A.p,3));g.setAttribute("uv",new T.Float32BufferAttribute(A.u,2));g.setAttribute("color",new T.Float32BufferAttribute(A.c,3));
  if(A.i)g.setIndex(A.i);g.computeVertexNormals();g.computeBoundingSphere();return g;}
// 상자(바닥 없음): 중심 x,z, 아래 y0, 크기 w(가로), d(깊이), h, 회전 ry
function box(A,x,y0,z,w,d,h,ry,k,us){const c=Math.cos(ry),s=Math.sin(ry);const P=(lx,lz,y)=>[x+lx*c+lz*s,y,z-lx*s+lz*c];us=us||1.6;
  const hw=w/2,hd=d/2,y1=y0+h;const cs=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]];
  for(let i=0;i<4;i++){const a=cs[i],b=cs[(i+1)%4];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);quad(A,P(a[0],a[1],y0),P(b[0],b[1],y0),P(b[0],b[1],y1),P(a[0],a[1],y1),[0,y0/us],[L/us,y0/us],[L/us,y1/us],[0,y1/us],k);}
  quad(A,P(-hw,-hd,y1),P(hw,-hd,y1),P(hw,hd,y1),P(-hw,hd,y1),[0,0],[w/us,0],[w/us,d/us],[0,d/us],k);}

/* ───────── 짓기 ───────── */
let G=null,b=null,gh=null,Y0=0,YT=0;
const rowY=i=>Y0+RISE*(i+1);// i번째 단 윗면
// 사람이 딛는 면(광장, 무대, 객석, 둔덕). 해당 없으면 null
// Measure the same chords as the stone mesh at the edge of each row.
// The road and the audience see opposite sides of the covered stage.
// Measurements inferred from the bays and double doors in VOID's photos.
// https://www.voidarch.com/amphi
const back=PI+ROT,sn=Math.sin(back),cs=Math.cos(back);
const bay=1.05,glassDepth=14.9,doorU=2*bay,vestibuleDrop=1.42;
const streetPoint=(u,d)=>[O[0]+cs*u+sn*d,O[1]-sn*u+cs*d];
const across=(x,z)=>(x-O[0])*cs-(z-O[1])*sn;
const depth=(x,z)=>(x-O[0])*sn+(z-O[1])*cs;
function lobbyDoor(o){
  o.walkEntry=streetPoint(doorU,glassDepth+1.85);
  // Walk beneath the overhang, as far as the outside of the double doors.
  o.walkThrough=(x,z,pad=0)=>depth(x,z)>glassDepth+.34+pad&&Math.abs(across(x,z))<5.65-pad;
  o.entryDistance=(x,z)=>{
    const d=depth(x,z),u=across(x,z);
    if(d>=glassDepth&&Math.abs(u-doorU)<3.35)return Math.hypot(u-doorU,d-glassDepth-.34);
    // Preserve the performance entrance from the stage, not through the side wall.
    if(d>=6.8&&d<=11.7&&Math.abs(u)<4.6)return Math.abs(11.4-Math.hypot(d,u));
    return Infinity;
  };
}
function backApron(x,z,floor,g){
  const u=Math.abs(across(x,z)),d=depth(x,z);
  if(d<12.6||u>=11.7)return floor;
  const slab=Y0-vestibuleDrop*clamp((d-12.6)/1.85,0,1);
  const lip=lerp(slab,g,clamp((Math.hypot(d,u)-18.3)/3.8,0,1));
  return lerp(floor,lip,clamp((11.7-u)/4.25,0,1));
}

const seatSegments=84,span=2*TH/seatSegments,halfWidth=.375;
const aisles=[-72,-38,0,38,72].map(ad=>{
  const t=ad*D2R;
  return {t,s:Math.sin(t+ROT),c:Math.cos(t+ROT)};
});
// Each side of the stand tapers into the grass. Join the rear apron
// to the footpath near (373.7, 387.1) without a vertical skirt.
const sectors=Math.round(2*PI/span),side=9,rings=5,landing=10;
const last=ROWS+1+rings,bankStep=(RB-RT)/rings;
const rim=i=>i<=ROWS?R0+i*RD:RT+(i-ROWS-1)*bankStep;
const terrace=j=>j>=seatSegments&&j<sectors;
const mid=j=>j>=seatSegments+side&&j<sectors-side;
const bank=[];
function makeBanks(){
  for(let j=0;j<sectors;j++){
    const edge=j>=seatSegments?Math.min(j-seatSegments,sectors-j):0;
    const col=bank[j]=[];
    for(let i=0;i<=last;i++){
      if(j>0&&j<seatSegments&&i<=ROWS||edge>side&&i>landing)continue;
      const [x,z]=at(j*span-TH,rim(i)),g=gh(x,z)+.012;
      const yard=backApron(x,z,lerp(Y0,g,clamp((i-3)/(landing-3),0,1)),g);
      const k=Math.max(0,(i-ROWS-1)/rings);
      // Between the seats and grass, meet each riser at half its height.
      const hill=i<=ROWS?rowY(i-1)+RISE/2:lerp(YT,g,k*k*(3-2*k));
      col[i]=lerp(hill,yard,Math.min(1,edge/side));
    }
  }
  bank[sectors]=bank[0];
}
// Interpolate on the exact diagonal of the two triangles drawn below.
// 'along' is the component on the second radial edge of the sector.
function bankFloor(j,radius,along){
  const i=radius<RW?Math.floor((radius-R0)/RD):
    radius<RT?ROWS:ROWS+1+Math.floor((radius-RT)/bankStep);
  if(i>=last||mid(j)&&i>=landing)return null;
  const a=rim(i),b=rim(i+1),u=(radius-a)/(b-a);
  const p=bank[j],q=bank[j+1];
  if(along<=b*u)return lerp(p[i],p[i+1],u)+(q[i+1]-p[i+1])*along/b;
  return lerp(q[i],q[i+1],u)+(p[i]-q[i])*(radius-along)/a;
}
function surf(x,z){
  if(!gh||b?.collapsed)return null;
  const dx=x-O[0],dz=z-O[1];
  if(dx*dx+dz*dz>RB*RB)return null;
  const [r,t]=polar(x,z);
  if(r<9){
    const u=x-SC[0],v=z-SC[1],step=2*PI/64;
    const a=(Math.atan2(u,v)+PI)%step-step/2;
    const stageR=Math.hypot(u,v)*Math.cos(a)/Math.cos(step/2);
    if(stageR<SR)return Y0+SH;
    if(stageR<SR+lip)return Y0+SH/2;
  }
  const sector=(t+TH<0?t+TH+2*PI:t+TH)/span;
  const j=Math.min(sectors-1,Math.floor(sector)),angle=(sector-j)*span;
  const radius=r*Math.cos(angle-span/2)/Math.cos(span/2);
  if(terrace(j)||radius>=RT){
    if(radius<R0)return Y0;
    return bankFloor(j,radius,r*Math.sin(angle)/Math.sin(span));
  }
  const tier=Math.floor((radius-R0)/RD);
  if(tier<ROWS){
    // The short steps rest on the lower tread, before the next riser.
    if(tier>=-1&&r>R0-RD){
      const edge=R0+(tier+1)*RD;
      for(const {s,c} of aisles){
        if(Math.abs(dx*c-dz*s)<=halfWidth&&dx*s+dz*c>=edge-RD/2)return rowY(tier)+RISE/2;
      }
    }
    if(tier<0)return radius>=R0-1.1?Y0+.03:Y0;
    return rowY(tier);
  }
  return YT;
}
API.surf=surf;

function build(){
  b=G.B.find(o=>o.name===NAME);if(!b){console.warn("[PUNGSAN] 건물 없음");return;}
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  // 광장 높이: 광장 안 지면 최고점 + 6cm (지면이 광장을 뚫고 나오지 않게)
  let mx=-1e9,mn=1e9;for(let r=0;r<=17;r+=1.5)for(let k=0;k<48;k++){const t=k/48*2*PI-PI;if(r>plazaR(t))continue;const p=at(t,r),h=gh(p[0],p[1]);mx=Math.max(mx,h);mn=Math.min(mn,h);}
  Y0=mx+0.06;YT=rowY(ROWS);API.Y0=Y0;API.O=O;
  makeBanks();
  sd=11;const ST=Acc(),LH=Acc(),SHL=Acc();
  const K={pave:col("#b3b5b4"),paveD:col("#9fa1a0"),brick:col("#9b4a3b"),seat:col("#dedcd5"),seat2:col("#d3d1ca"),riser:col("#c2c0b9"),walk:col("#cfcec8"),stage:col("#c6c7c4"),stageS:col("#8f918f"),
    grass:col("#86ad62"),grass2:col("#7a9f58"),soil:col("#7c6a52"),pole:col("#3d434a"),metal:[1,1,1],glass:col("#26323d"),glassF:col("#5a6068")};
  const UVG=[0.12,0.12];// 이음줄 없는 텍스처 자리(잔디, 흙)
  /* 광장(원형 블록 포장) */
  {const NA=sectors;for(let j=0;j<NA;j++){const t0=-PI+j/NA*2*PI,t1=-PI+(j+1)/NA*2*PI;const R0a=R0,R1a=R0;
      const rings=[0,4.5,9,null];for(let q=0;q<3;q++){const ra0=rings[q],rb0=rings[q+1]===null?R0a:Math.min(rings[q+1],R0a),rb1=rings[q+1]===null?R1a:Math.min(rings[q+1],R1a);
        const a0=at(t0,ra0),a1=at(t1,ra0),c0=at(t0,rb0),c1=at(t1,rb1);const y=Y0;const kk=q===1?K.paveD:K.pave;
        quad(ST,[a0[0],y,a0[1]],[c0[0],y,c0[1]],[c1[0],y,c1[1]],[a1[0],y,a1[1]],[a0[0]/1.6,a0[1]/1.6],[c0[0]/1.6,c0[1]/1.6],[c1[0]/1.6,c1[1]/1.6],[a1[0]/1.6,a1[1]/1.6],kk);}
    }}
  /* 무대 앞 붉은 벽돌 띠 */
  {const NA=seatSegments;for(let j=0;j<NA;j++){const t0=-TH+j/NA*2*TH,t1=-TH+(j+1)/NA*2*TH;const y=Y0+0.03;const a0=at(t0,R0-1.1),a1=at(t1,R0-1.1),c0=at(t0,R0),c1=at(t1,R0);const u0=t0*R0/0.8,u1=t1*R0/0.8;
      quad(ST,[a0[0],y,a0[1]],[c0[0],y,c0[1]],[c1[0],y,c1[1]],[a1[0],y,a1[1]],[u0,0],[u0,1.1/0.4],[u1,1.1/0.4],[u1,0],K.brick);}}
  /* 무대 원형 단 */
  {const NA=64;const y1=Y0+SH;for(let j=0;j<NA;j++){const t0=j/NA*2*PI,t1=(j+1)/NA*2*PI;const a=[SC[0]+Math.sin(t0)*SR,SC[1]+Math.cos(t0)*SR],c=[SC[0]+Math.sin(t1)*SR,SC[1]+Math.cos(t1)*SR];
      tri(ST,[SC[0],y1,SC[1]],[a[0],y1,a[1]],[c[0],y1,c[1]],[SC[0]/1.6,SC[1]/1.6],[a[0]/1.6,a[1]/1.6],[c[0]/1.6,c[1]/1.6],K.stage);
      const u0=t0*SR/1.6,u1=t1*SR/1.6;quad(ST,[a[0],Y0-0.2,a[1]],[c[0],Y0-0.2,c[1]],[c[0],y1,c[1]],[a[0],y1,a[1]],[u0,0],[u1,0],[u1,0.4],[u0,0.4],K.stageS);
      const a2=[SC[0]+Math.sin(t0)*(SR+lip),SC[1]+Math.cos(t0)*(SR+lip)],c2=[SC[0]+Math.sin(t1)*(SR+lip),SC[1]+Math.cos(t1)*(SR+lip)];// 단 둘레 밝은 테
      const y=Y0+SH/2;
      quad(ST,[a[0],y,a[1]],[a2[0],y,a2[1]],[c2[0],y,c2[1]],[c[0],y,c[1]],UVG,UVG,UVG,UVG,K.walk);
      quad(ST,[a2[0],Y0,a2[1]],[a2[0],y,a2[1]],[c2[0],y,c2[1]],[c2[0],Y0,c2[1]],UVG,UVG,UVG,UVG,K.stageS);}}
  /* 계단식 객석 13단 + 맨 위 산책 단 + 잔디 둔덕 */
  const NA=seatSegments;
  const gmin=(t,r0,r1)=>{const p=at(t,r0),q=at(t,r1);return Math.min(gh(p[0],p[1]),gh(q[0],q[1]))-0.6;};
  for(let i=0;i<=ROWS;i++){const top=i<ROWS;const r0=top?R0+i*RD:RW,r1=top?r0+RD:RT,y=top?rowY(i):YT,yb=i===0?Y0:rowY(i-1);const ks=top?(i%2?K.seat2:K.seat):K.walk;
    for(let j=0;j<NA;j++){const t0=-TH+j/NA*2*TH,t1=-TH+(j+1)/NA*2*TH;const a0=at(t0,r0),a1=at(t1,r0),c0=at(t0,r1),c1=at(t1,r1);
      const ua=t0*r0/4.8,ub=t1*r0/4.8;// 긴 화강석 판(1.2m)
      quad(ST,[a0[0],y,a0[1]],[c0[0],y,c0[1]],[c1[0],y,c1[1]],[a1[0],y,a1[1]],[ua,0],[ua,(r1-r0)/1.6],[ub,(r1-r0)/1.6],[ub,0],ks);
      quad(ST,[a0[0],yb,a0[1]],[a1[0],yb,a1[1]],[a1[0],y,a1[1]],[a0[0],y,a0[1]],[ua,yb/1.6],[ub,yb/1.6],[ub,y/1.6],[ua,y/1.6],K.riser);}
    for(const s of [-1,1]){const t=s*TH;const a=at(t,r0),c=at(t,r1),g0=gmin(t,r0,r1);// 끝 막음 벽(옹벽)
      quad(ST,[a[0],g0,a[1]],[c[0],g0,c[1]],[c[0],y,c[1]],[a[0],y,a[1]],[r0/1.6,g0/1.6],[r1/1.6,g0/1.6],[r1/1.6,y/1.6],[r0/1.6,y/1.6],K.riser);}}
  // 통로 디딤 블록(사진의 '객석 사이 작은 블록')
  for(const {t} of aisles)for(let i=0;i<=ROWS;i++){
    const [x,z]=at(t,R0+i*RD-RD/4);
    box(ST,x,rowY(i-1),z,halfWidth*2,RD/2,RISE/2,t+ROT,K.walk,1.6);
  }
  const bankPoint=(j,i)=>{
    const [x,z]=at(j*span-TH,rim(i));
    return [x,bank[j][i],z];
  };
  for(let j=0;j<sectors;j++){
    const rear=terrace(j),end=mid(j)?landing:last;
    if(rear&&!mid(j)){
      const a=bankPoint(j,0),c=bankPoint(j+1,0);
      quad(ST,[a[0],Y0,a[2]],[c[0],Y0,c[2]],c,a,UVG,UVG,UVG,UVG,K.riser);
    }
    for(let i=rear?0:ROWS+1;i<end;i++){
      const a=bankPoint(j,i),c=bankPoint(j,i+1),d=bankPoint(j+1,i+1),e=bankPoint(j+1,i);
      if(j>=seatSegments+6&&j<sectors-6&&i<landing){
        const uv=p=>[p[0]/1.6,p[2]/1.6];
        quad(ST,a,c,d,e,uv(a),uv(c),uv(d),uv(e),i<4?K.pave:K.paveD);
      }else{
        quad(ST,a,c,d,e,UVG,UVG,UVG,UVG,(i+j)%3?K.grass:K.grass2);
      }
    }
  }
  /* 가로등: 산책 단과 무대 뒤 포장 */
  const LAMPS=[[-80,RT-0.45],[-40,RT-0.45],[0,RT-0.45],[40,RT-0.45],[80,RT-0.45],[131,13.2],[-134,15.5]];
  for(const [ad,r] of LAMPS){const t=ad*D2R,p=at(t,r);const y=surf(p[0],p[1]);const y0=y==null?gh(p[0],p[1]):y;const inw=t+ROT+PI;// 머리는 안쪽(무대)으로
    box(ST,p[0],y0,p[1],0.16,0.16,5.2,inw,K.pole);const hx=p[0]+Math.sin(inw)*0.45,hz=p[1]+Math.cos(inw)*0.45;box(ST,hx,y0+5.05,hz,0.12,0.9,0.1,inw,K.pole);
    box(LH,hx+Math.sin(inw)*0.35,y0+4.92,hz+Math.cos(inw)*0.35,0.32,0.55,0.13,inw,[1,1,1]);}
  /* ── 금속 셸(파라메트릭 곡면) ── */
  const NS=84,NV=18;const CP=SPINE.map(([ad,r,H,ov])=>{const p=at(ad*D2R,r);return [p[0],p[1],H,ov];});
  const cr=(a,b2,c,d,t)=>{const t2=t*t,t3=t2*t;return 0.5*(2*b2+(-a+c)*t+(2*a-5*b2+4*c-d)*t2+(-a+3*b2-3*c+d)*t3);};
  const spine=s=>{const n=CP.length-1,f=clamp(s,0,1)*n,i=Math.min(n-1,Math.floor(f)),t=f-i;const q=k=>CP[clamp(k,0,n)];const o=[];for(let m=0;m<4;m++)o.push(cr(q(i-1)[m],q(i)[m],q(i+1)[m],q(i+2)[m],t));o[2]=Math.max(0.2,o[2]);o[3]=Math.max(0,o[3]);return o;};
  const S=[];let len=0;
  for(let a=0;a<=NS;a++){const s=a/NS,c=spine(s),e=1e-3,c1=spine(Math.min(1,s+e)),c0=spine(Math.max(0,s-e));let tx=c1[0]-c0[0],tz=c1[1]-c0[1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
    let nx=-tz,nz=tx;if(nx*(O[0]-c[0])+nz*(O[1]-c[1])<0){nx=-nx;nz=-nz;}// 안쪽(무대 쪽)
    const sy=surf(c[0],c[1]);const g=gh(c[0],c[1]);const yr=Math.max(sy==null?g:sy,g);const yb=Math.min(sy==null?g:sy,g)-0.4;
    if(a)len+=Math.hypot(c[0]-S[a-1].x,c[1]-S[a-1].z);
    const thick=0.22+0.38*clamp(c[2]/9.6,0,1);S.push({x:c[0],z:c[1],H:c[2],ov:c[3],nx,nz,yr,yb,len,thick});}
  const secPt=(q,v,back)=>{const Ht=q.yr+q.H-q.yb;const ix=q.ov*v*v,iy=q.yb+Ht*(1-(1-v)*(1-v));let dx=2*q.ov*v,dy=2*Ht*(1-v);const L=Math.hypot(dx,dy)||1;
    let ox=0,oy=0;if(back){ox=-dy/L*q.thick;oy=dx/L*q.thick;}// 바깥(뒤, 위)쪽으로 두께
    const inn=ix+ox;return [q.x+q.nx*inn,iy+oy,q.z+q.nz*inn];};
  const secLen=q=>{let l=0,p=secPt(q,0,false);for(let k=1;k<=8;k++){const n=secPt(q,k/8,false);l+=Math.hypot(n[0]-p[0],n[1]-p[1],n[2]-p[2]);p=n;}return l;};
  SHL.i=[];const grid=(rows,cols,fn)=>{const v0=SHL.p.length/3;for(let a=0;a<=rows;a++)for(let c=0;c<=cols;c++){const [p,u,k]=fn(a,c);SHL.p.push(...p);SHL.u.push(...u);SHL.c.push(...k);}
    for(let a=0;a<rows;a++)for(let c=0;c<cols;c++){const i0=v0+a*(cols+1)+c,i1=i0+1,i2=i0+cols+1,i3=i2+1;SHL.i.push(i0,i2,i1,i1,i2,i3);}};
  // Split only the panels facing the entrance. The two reveals below
  // meet these exact vertices so daylight cannot leak beside the glazing.
  const mouth=S.filter(q=>Math.abs(wrapA(polar(q.x,q.z)[1]-PI))<30*D2R);
  const width=mouth.length-1;
  const side=i=>1-2*i/width;
  for(let i=0;i<=width;i++){
    const q=mouth[i],u=side(i);
    const lift=Math.pow(Math.max(0,1-Math.abs(u)**3),.55);
    const lip=lerp(q.yb,Y0+5.53-.53*u,lift);
    q.cut=1-Math.sqrt(1-clamp((lip-q.yb)/(q.yr+q.H-q.yb),0,.86));
  }
  const archStart=q=>q.cut||0;
  const SL=S.map(secLen);
  for(const back of [false,true])grid(NS,NV,(a,c)=>{const q=S[a],floor=archStart(q),v=lerp(floor,1,c/NV);return [secPt(q,v,back),[q.len/6,v*SL[a]/4],K.metal];});
  grid(NS,1,(a,c)=>{const q=S[a];return [secPt(q,archStart(q),c===1),[q.len/6,c*.1],K.metal];});
  grid(NS,1,(a,c)=>{const q=S[a];return [secPt(q,1,c===1),[q.len/6,c*0.1],K.metal];});// 날개 끝 테두리
  for(const a of [0,NS])grid(NV,1,(v,c)=>{const q=S[a];return [secPt(q,v/NV,c===1),[c*0.1,v/NV*SL[a]/4],K.metal];});
  // The glass wall is recessed on the roundabout side. The audience
  // sees a second, lower arch and the dark stage return from the other side.
  const sill=Y0-vestibuleDrop,half=7*bay;
  const glassTop=u=>4.5*(1-.105*u)*Math.pow(Math.max(0,1-Math.abs(u)**3),.55);
  const gate=(u,h,d=glassDepth)=>{const [x,z]=streetPoint(u,d);return [x,sill+h,z];};
  const portal=(u,r=11.38,k=0)=>{
    const [x,z]=at(PI+u*.683,r);
    return [x,Y0-.32+(5.42+k)*Math.sqrt(Math.max(0,1-u*u)),z];
  };
  const blend=(p,q,f)=>p.map((v,i)=>lerp(v,q[i],f));
  grid(width,4,(i,j)=>{
    const u=side(i),q=mouth[i],p=secPt(q,archStart(q),true),v=j/4;
    const end=gate(half*u,glassTop(u)),pos=blend(p,end,v);
    pos[1]+=.38*Math.sin(v*PI)*(1-u*u);
    return [pos,[i/8,j/5],K.metal];
  });
  grid(width,3,(i,j)=>{
    const u=side(i),q=mouth[i],p=secPt(q,archStart(q),false);
    return [blend(p,portal(u,11.38,.36),j/3),[i/7,j/5],K.metal];
  });
  // Keep the stage surround in the same material and draw call as the shell.
  grid(width,1,(i,j)=>[portal(side(i),10.98+j*.4,.36),[i/6,j*.22],K.metal]);
  grid(width,1,(i,j)=>[portal(side(i),10.98,.36*j),[i/6,j*.1],K.metal]);
  grid(width,1,(i,j)=>[portal(side(i),10.98+.4*j),[i/6,j*.22],K.metal]);
  const panel=(a,b,c,d,k)=>quad(ST,a,b,c,d,UVG,UVG,UVG,UVG,k);
  for(let i=0;i<width;i++){
    const a=portal(side(i)),d=portal(side(i+1));
    const bottom=p=>[p[0],Y0-.35,p[2]];
    const frame=i%3?col("#3d4349"):col("#42494e"),shade=col("#182231");
    panel(a,bottom(a),bottom(d),d,[shade,frame,frame,shade]);
  }
  // Arch and soffit close over the glass. The short return below the
  // sill stays buried on the sloping sides of the forecourt.
  grid(width,1,(i,j)=>{
    const u=side(i);
    return [gate(half*u,j?glassTop(u):-.46,glassDepth-.05),[.12,.12],K.glass];
  });
  const frame=col("#273339"),aluminium=col("#c9c9c2"),rubber=col("#151f24");
  const post=(u,h,w,l,k,off=.05,d=.075)=>{
    const p=gate(u,h,glassDepth+off);
    box(ST,p[0],p[1],p[2],w,d,l,back,k);
  };
  const pane=(u,v,lo,hi,front,k)=>{
    const p=(x,y)=>gate(x,y,glassDepth+front);
    panel(p(u,lo),p(v,lo),p(v,hi),p(u,hi),k);
  };
  // A single bank of tinted panes, split at the transom. Vary the
  // reflected horizon continuously across the bays without another map.
  for(let i=0;i<width;i++){
    const edge=u=>{
      const h=glassTop(u),m=Math.min(h,1.46+.12*Math.sin(9*u)+.2*u);
      const heights=[-.27,m-.1,m,h];
      const glow=Math.max(0,1-Math.abs(u+.28)*1.3);
      const colors=[col("#384547"),col("#556757"),col("#91aab4"),col("#a9bdc1")];
      // The transom and the head of the last pane meet at the curve.
      if(h===m)colors[3]=colors[2];
      const warm=col("#e4cc9c");
      for(let j=0;j<2;j++)colors[j]=blend(colors[j],warm,glow*(j?.21:.68));
      return {p:heights.map(y=>gate(half*u,y)),c:colors};
    };
    const a=edge(side(i+1)),d=edge(side(i));
    for(let j=0;j<3;j++)panel(a.p[j],d.p[j],d.p[j+1],a.p[j+1],[a.c[j],d.c[j],d.c[j+1],a.c[j+1]]);
  }
  for(let i=-6;i<=6;i++)post(i*bay,-.18,.056,glassTop(i/7)+.19,frame);
  post(0,2.38,12.84,.057,frame);
  post(0,0,14.57,.075,frame);
  for(const s of [-1,1]){
    const u=doorU+s*bay*.49;
    pane(u-.51,u+.51,.03,2.53,.116,[frame,frame,col("#475a64"),col("#6a8086")]);
    post(doorU+s*bay,-.06,.148,2.64,frame,.11,.25);
    post(doorU+s*.127,.76,.042,.94,aluminium,.214,.052);
    post(doorU+s*.129,.767,.029,.9,rubber,.248,.026);
    post(doorU+s*.523,.08,1,.053,aluminium,.168,.04);
  }
  post(doorU,0,.042,2.52,rubber,.14,.06);
  post(doorU,2.47,bay*2+.2,.15,frame,.148,.31);
  post(doorU,2.42,bay*2-.13,.057,aluminium,.19,.085);
  for(const u of [-2.03,-.18]){
    const q=gate(u,.02,glassDepth+.129);
    post(u,0,.117,1.73,frame,.13,.116);
    box(LH,q[0],sill+1.71,q[2],.117,.116,.38,back,[1,1,.88]);
  }
  const shellGeo=toGeo(SHL);
  /* 무대 조명: 캐노피 밑 등기구(등 머리 메시) + 빛줄기, 바닥 빛 웅덩이(가산 혼합 메시 하나) */
  const BM2=Acc();const FIX=[[-24,7.4,"#ffe2a8"],[-8,7.0,"#ff7ad1"],[8,7.0,"#7ad8ff"],[24,7.4,"#ffe2a8"]];
  const under=q=>secPt(q,1-(1-archStart(q))/NV,false);
  for(const [ad,r,hc] of FIX){
    // Attach to a triangle under the lip. The closest point on the
    // spine in plan can be the low end wall, a metre above the stage.
    const t=PI+ad*D2R,target=at(t,r);
    const gap=q=>{
      const [x,,z]=under(q);
      return Math.hypot(x-target[0],z-target[1]);
    };
    const q=mouth.reduce((a,b)=>gap(a)<gap(b)?a:b);
    const i=mouth.indexOf(q),other=mouth[i+1]||mouth[i-1];
    const mid=blend(under(q),under(other),.35);
    const [x,y,z]=blend(mid,secPt(q,1,false),.22),yTop=y-.37;
    box(LH,x,yTop,z,.45,.45,.4,t+ROT,[1,1,1]);
    const spread=ad/15;
    const tg=[SC[0]+cs*spread,SC[1]-sn*spread];const c=col(hc),N=14,R=2.3,yS=Y0+SH+0.02;
    for(let k=0;k<N;k++){const a0=k/N*2*PI,a1=(k+1)/N*2*PI;const b0=[tg[0]+Math.cos(a0)*R,yS,tg[1]+Math.sin(a0)*R],b1=[tg[0]+Math.cos(a1)*R,yS,tg[1]+Math.sin(a1)*R];
      tri(BM2,[x,yTop,z],b0,b1,UVG,UVG,UVG,[c,c.map(v=>v*0.12),c.map(v=>v*0.12)]);
      tri(BM2,[tg[0],yS,tg[1]],b0,b1,UVG,UVG,UVG,[c.map(v=>v*0.55),[0,0,0],[0,0,0]]);}}
  /* 재질, 메시 */
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const SHM=new T.MeshStandardMaterial({color:"#eef1f5",map:panelTex(),vertexColors:true,metalness:env()?0.45:0.2,roughness:0.38,envMapIntensity:1.3,emissive:"#5a5f66",side:T.DoubleSide});
  if(window.Render&&Render.envMap)SHM.envMap=Render.envMap;
  addEventListener("gwanak:env",e=>{const m=e&&e.detail&&e.detail.envMap;if(m){SHM.envMap=m;SHM.metalness=0.45;SHM.needsUpdate=true;}});
  const STM=new T.MeshLambertMaterial({color:"#ffffff",map:stoneTex(),vertexColors:true,side:T.DoubleSide});
  const LHM=new T.MeshBasicMaterial({color:"#d6d6cf",vertexColors:true});
  const BMM=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.5,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
  // 셸 = 원래 건물 메시(b.mesh)를 다시 쓴다: 클릭, 건물 카드, 부수기, 여행 계절이 그대로 동작
  const m=b.mesh;if(m.geometry)m.geometry.dispose();m.geometry=shellGeo;m.material=SHM;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=true;m.receiveShadow=true;m.userData.pungsan=1;
  const grp=new T.Group();grp.name="pungsan";G.scene.add(grp);
  const stone=new T.Mesh(toGeo(ST),STM);stone.receiveShadow=true;stone.castShadow=!MOBILE;stone.name="pungsan-stone";
  const heads=new T.Mesh(toGeo(LH),LHM);heads.name="pungsan-lamps";
  const beams=new T.Mesh(toGeo(BM2),BMM);beams.name="pungsan-beams";beams.visible=false;beams.renderOrder=3;
  // Four double-sided cones can add eight layers on the same pixel.
  // Keep the original timing, but let the paving show through the overlay.
  beams.onBeforeRender=()=>{const t=performance.now()/1000;BMM.opacity=(.42+.12*Math.sin(t*2.1)+.06*Math.sin(t*5.3))*.18;};
  grp.add(stone,heads,beams);
  // 이름표, 높이 정보
  // The stamp belongs on the open plaza even after the venue gets a building number.
  b.plazaEntry=b.c.slice();
  b.h=11;b.H=11;b.ground=Y0;b.top=Y0+11;if(b.labelS)b.labelS.position.y=b.top+4;
  API.meshes={shell:m,stone,heads,beams,group:grp};
  API.stats={Y0:+Y0.toFixed(2),terrainMin:+mn.toFixed(2),terrainMax:+mx.toFixed(2),tris:{shell:shellGeo.index.count/3,stone:ST.p.length/9,heads:LH.p.length/9,beams:BM2.p.length/9},draws:3};
  /* 매 0.3초: 거리 숨김, 조명 */
  const FAR=MOBILE?300:450;let lastLit=null;
  setInterval(()=>{try{const c=G.camera.position,d=Math.hypot(c.x-O[0],c.z-O[1]);grp.visible=d<FAR;
    const L=lit(),h=G.hourOf(),night=h>=18||h<6;const key=L+"|"+night;if(key!==lastLit){lastLit=key;beams.visible=L;LHM.color.set(L||night?"#fff3c8":"#bdbdb6");}
    API.stats.draws=1+(grp.visible?2+(beams.visible?1:0):0);}catch(e){}},300);
  API.ready=true;
  for(const set of markers.splice(0))set();
  console.log("[PUNGSAN]",JSON.stringify(API.stats));
}
let forced=null;
function isFest(){try{const e=window.Mind&&Mind.eventToday&&Mind.eventToday();return !!(e&&e.id==="fest");}catch(e){return false;}}
function lit(){if(forced!=null)return forced;if(!G)return false;const h=G.hourOf();if(isFest()&&(h>=17||h<1))return true;return h>=18.5&&h<22.5;}
API.lit=lit;API.show=on=>{forced=on==null?null:!!on;};
API.venue=()=>G?{c:[SC[0],SC[1]],top:G.hAt(SC[0],SC[1])-6,label:NAME,point:true,r:32}:null;

/* ───────── 충돌 외곽(b.p): 셸 바닥 띠 + 무대 뒤 공간. 랜드마크(버들골 나무, 벤치 배치)가 끝난 뒤 바꾼다 ───────── */
function footprint(){const n=SPINE.length-1,pts=[],inner=[];
  const cr=(a,b2,c,d,t)=>{const t2=t*t,t3=t2*t;return 0.5*(2*b2+(-a+c)*t+(2*a-5*b2+4*c-d)*t2+(-a+3*b2-3*c+d)*t3);};
  const CPp=SPINE.map(([ad,r])=>[ad*D2R,r]);
  for(let k=0;k<=40;k++){const f=k/40*n,i=Math.min(n-1,Math.floor(f)),t=f-i;const q=j=>{const c=CPp[clamp(j,0,n)];const p=at(c[0],c[1]);return p;};
    const x=cr(q(i-1)[0],q(i)[0],q(i+1)[0],q(i+2)[0],t),z=cr(q(i-1)[1],q(i)[1],q(i+1)[1],q(i+2)[1],t);
    const [r,th]=polar(x,z);const back=Math.abs(th)>=138*D2R;const d=back?Math.max(0.7,r-11.4):0.7;
    pts.push([+x.toFixed(2),+z.toFixed(2)]);const ux=(O[0]-x)/r,uz=(O[1]-z)/r;inner.push([+(x+ux*d).toFixed(2),+(z+uz*d).toFixed(2)]);}
  return pts.concat(inner.reverse());}
function setFootprint(){const bb=G.B.find(o=>o.name===NAME);if(!bb||bb._pungsanP)return;const p=footprint();bb._pungsanP=bb.p;bb.p=p;
  let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}bb.bb=[x0,z0,x1,z1];API.footprint=p;lobbyDoor(bb);}

/* ───────── 객석에 앉기(E) ───────── */
// The former outdoor auditorium shares the site with Pungsan Madang.
// Keep the old stop in the transit data. Walk around the stage and up
// the aisle instead of steering into the hillside or the back of the shell.
const viewing=38*D2R,apron=at(127*D2R,22.7);
API.seats=Object.freeze(at(viewing,20.4));
API.stage=Object.freeze(SC.slice());
// Wayfinding labels can be created before the 3D landmark is built.
const markers=[];
API.onPaving=(p,place)=>{
  const set=()=>{const h=surf(p[0],p[1]);if(h!=null)place(h);};
  if(API.ready)set();else markers.push(set);
};
API.aisleRoute=(from,to,roads,clear)=>{
  if(!API.ready||!b?._pungsanP||b.collapsed)return null;
  const near=(p,q)=>Math.abs(p[0]-q[0])<1.3&&Math.abs(p[1]-q[1])<1.3;
  const mark=p=>near(p,API.seats)||near(p,b.c);
  if(near(from,to))return null;
  const byDoor=p=>depth(...p)>=glassDepth&&b.entryDistance(...p)<=4.5;
  const toPorch=p=>depth(...p)>glassDepth+.75&&across(...p)>doorU&&
    Math.hypot(p[0]-b.walkEntry[0],p[1]-b.walkEntry[1])<12;
  const entering=byDoor(to)||mark(from)&&toPorch(to);
  const leaving=byDoor(from)||mark(to)&&toPorch(from);
  if(!entering&&!leaving&&!mark(to)){
    if(!mark(from))return null;
    // Keep short movements in the audience direct, but use the side paths
    // when leaving for the bus loop or the footway behind the stage.
    const [r,t]=polar(...to);
    if(r<42&&(r<17||Math.abs(t)<114*D2R))return null;
  }
  const arc=11.1;
  function access(p){
    const [r,t]=polar(p[0],p[1]);
    if(Math.abs(t)>TH||r>RT)return null;
    if(r<R0-RD/2)return {angle:t,path:[]};
    const angle=aisles.reduce((a,q)=>Math.abs(t-q.t)<Math.abs(t-a)?q.t:a,0);
    const path=[];
    if(Math.abs(t-angle)*r>.24)path.push(at(angle,r));
    path.push(at(angle,arc));
    return {angle,path};
  }
  let start=access(from),end=access(to);
  if(entering||leaving){
    // Stay on the pavement skirting the east end of the arched building.
    // Trips wholly on the street side still use their usual sidewalks.
    if(entering&&leaving)return null;
    const audience=entering?from:to;
    let inside=entering?start:end;
    if(!inside&&Math.hypot(audience[0]-O[0],audience[1]-O[1])<11.5)
      inside={angle:110*D2R,path:[at(110*D2R,arc)]};
    if(!inside)return null;
    const door={angle:110*D2R,path:[at(163*D2R,18.55),at(143*D2R,18.72),
      at(124*D2R,18.8),at(113*D2R,15.4),at(110*D2R,arc)]};
    if(!byDoor(entering?to:from))door.path.unshift(b.walkEntry);
    start=entering?inside:door;
    end=entering?door:inside;
  }
  if(!start&&!end||!entering&&!leaving&&start&&end&&start.angle===end.angle)return null;
  // The front entrance is best from the bus loop. Footpaths coming
  // up the Budeulgol lawn reach the top of the stand from the south.
  const front={angle:110*D2R,path:[apron,at(121*D2R,18.8),at(113*D2R,15.4),at(110*D2R,arc)]};
  const [x,z]=start?to:from;
  const aisle=(start||end).angle===viewing||x>O[0]&&z<O[1]+40?viewing:0;
  const skirt=aisle===0?3*D2R:aisle;
  const upper={angle:aisle,path:[at(skirt,RB),at(skirt,26.7),at(aisle,25.6),at(aisle,arc)]};
  let best=null,distance=Infinity;
  function candidate(gate){
    const a=start||gate,c=end||gate,delta=c.angle-a.angle;
    const points=a.path.slice(),opposite=c.path.slice();
    if(delta===0&&gate===upper&&(start||end).path.length){
      // The seat is part-way up this very aisle.
      points.pop();opposite.pop();
    }else{
      const steps=Math.ceil(Math.abs(delta)/(32*D2R));
      for(let j=1;j<steps;j++)points.push(at(a.angle+delta*j/steps,arc));
    }
    points.push(...opposite.reverse());
    if(gate){
      const outside=start?to:from,link=gate.path[0];
      const [r,t]=polar(...outside);
      let road;
      if(gate===front&&r<57&&Math.abs(t)>=114*D2R&&clear(outside,link,true)){
        road=[start?outside:link];
      }else if(gate===upper&&r<81&&r>RT&&t> -TH&&t<TH&&clear(outside,link,true)){
        road=[start?outside:link];
      }else road=start?roads(link,to):roads(from,link);
      if(!road)return;
      if(start)points.push(...road);
      else points.unshift(...road.slice(0,-1));
    }
    if(end)points.push(to);
    const path=[];
    let prev=from,total=0;
    for(const p of points){
      const d=Math.hypot(prev[0]-p[0],prev[1]-p[1]);
      if(d<.001)continue;
      if(!clear(prev,p))return;
      path.push(p.slice(0,2));prev=p;total+=d;
    }
    if(path.length&&total<distance){distance=total;best=path;}
  }
  if(start&&end)candidate(null);
  else{candidate(front);candidate(upper);}
  return best;
};

function inSeats(x,z){const [r,t]=polar(x,z);return Math.abs(t)<=TH&&r>=R0&&r<RT;}
function wireE(){const WX=window.RPGX;if(!WX||!G){setTimeout(wireE,300);return;}
  const xp=(n,w)=>{try{window.RPG._.xp(n,w);}catch(e){}};const P=()=>G.P;let day=-1,did={};
  const busy=()=>{try{const p=P();for(const n of G.npcs)if(n.vis&&Math.hypot(n.x-p.x,n.z-p.z)<2.6)return true;}catch(e){}return false;};
  const clubHere=()=>{try{return !!(window.Clubs&&Clubs.hereTasks&&Clubs.hereTasks(null).length);}catch(e){return false;}};// 동아리 공연 단계가 먼저
  const can=()=>{const p=P();return p&&!p.inside&&!p.riding&&inSeats(p.x,p.z)&&!busy()&&!clubHere();};
  const once=k=>{const d=G.dayIdx();if(d!==day){day=d;did={};}if(did[k])return false;did[k]=1;return true;};
  const st=n=>{const p=P();p.st=Math.max(0,Math.min((window.Vitals?Vitals.stMax:100),p.st+n));};
  const run=()=>{const p=P();p.yaw=Math.atan2(SC[0]-p.x,SC[1]-p.z);const L=lit();
    G.cardOpen("🎭 버들골 풍산마당","원형극장 객석",`<p>${L?"무대에 조명이 들어왔다. 금속 지붕이 빛을 받아 물결처럼 반짝인다.":"햇볕에 데워진 화강석 계단에 앉았다. 은빛 지붕 너머로 관악산 숲이 보인다."}</p><p class="note">축제 때는 이 무대에 공연이 오른다. 저녁 6시 반부터 조명이 켜진다.</p>`);
    G.act("15분 앉아 쉬기",()=>{G.skipMinutes(15);st(15);if(once("rest"))xp(3,"풍산마당에서 쉬기");G.closeCard();G.toast("객석에서 한숨 돌렸다. 체력 +15");G.markSide();},true);
    if(L)G.act("공연 보기 (30분)",()=>{G.skipMinutes(30);st(10);if(once("show"))xp(8,"풍산마당 공연");G.closeCard();G.toast(isFest()?"축제 무대! 다 같이 떼창. 체력 +10":"동아리 공연을 끝까지 봤다. 박수! 체력 +10");G.markSide();});
    G.act("닫기",()=>G.closeCard());};
  const bi=WX.interact,bh=WX.hint;
  WX.interact=(...a)=>{if(can()){run();return true;}return bi?bi(...a):undefined;};
  WX.hint=(h,...a)=>{if(can())return `<kbd>E</kbd> 객석에 앉아 쉬기${lit()?", 공연 보기":""}`;return bh?bh(h,...a):undefined;};}

/* ───────── 시작 ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const run=()=>{try{build();}catch(e){console.warn("[PUNGSAN]",e);API.error=String(e);}
      (function lm(k){if((window.Landmarks&&Landmarks.ready)||k>60){try{setFootprint();}catch(e){console.warn("[PUNGSAN] footprint",e);}}else setTimeout(()=>lm(k+1),250);})(0);wireE();};
    const go=window.BuildQueue?BuildQueue.wrap("PUNGSAN",{x:440,z:430},run):run;
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
