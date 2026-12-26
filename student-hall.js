/* 학생회관 (student-hall.js) — 63동 절차 모델, 2026-11-29 매시간 개선 4회차
   campus.json 의 건물 "학생회관(63)"(OSM 외곽선 14꼭짓점, 5층 20.2m)을 1975년 관악 이전 때 지은 캠퍼스 건물의 모습에 가깝게 다시 짓는다.
   - 근거: 1975년 관악캠퍼스 이전(국가기록원 '기록으로 만나는 대한민국, 서울대학교'), 아크로폴리스 광장이 행정관, 중앙도서관, 학생회관 사이
     계단 광장이라는 점(landmarks.js 출처: 서울신문 1997-04-26). 외관은 1970년대 관악 1단계 건물들의 공통 어휘
     (노출 콘크리트 층 띠와 기둥, 적갈색 벽돌 벽, 가로 띠창, 1층 필로티)로 추정했다. 공개 자료에서 층별 상세 도면은 못 찾았으므로 추정이다.
     거리뷰, 3D 지도 화면은 본뜨지 않았다. 외부 모델, 사진 텍스처 없음(모두 코드와 캔버스).
   - 모양: 1층은 1.8m 들인 유리 상가층(식당, 매점 느낌)과 콘크리트 기둥 열(7.2m 간격), 2~5층은 벽돌 허리벽 + 띠창 + 콘크리트 층 띠,
     기둥 칸마다 세로 콘크리트 기둥이 드러남. 평지붕 파라펫, 계단실, 물탱크, 실외기. 아크로폴리스 쪽 벽에 동아리, 행사 현수막.
   - 지형: 1층 바닥 YT0 = 아크로폴리스 쪽 벽 바깥 지면 평균(광장에서 1층으로 들어감). 비탈 아래쪽은 아래층(같은 벽돌 띠창)이 드러나고
     그 위 1층 들인 부분은 콘크리트 데크. 벽은 꼭짓점마다 지면 아래 0.6m까지 내려가 뜨지 않는다.
   - 충돌, 길찾기, 건물 카드, 내부 진입: b.p, b.door 그대로. b.mesh 를 다시 써서(지오메트리, 재질만 바꿈) 클릭, 부수기 유지.
     buildings.js 는 이 동을 건너뛴다(window.StudentHall 이 있고 꺼지지 않았을 때).
   - 그리기 호출: 본체(외벽 아틀라스 + 콘크리트 그룹) 2 + 현수막 1 = 3. 현수막은 시야 거리 700m(휴대폰 450m) 밖에서만 숨김(CLAUDE.md 전용 에셋 품질). 휴대폰도 부품 수 같음, 텍스처만 256².
   - 텍스처: 외벽 아틀라스 512²(휴대폰 256²) + 밤 불빛 128² + 콘크리트 128² + 현수막 256×512. 합계 1MB 남짓(GPU).
   - ?shall=0 이면 아무것도 안 한다(buildings.js 의 일반 생성으로 돌아감).
   API: window.StudentHall = { ready, off, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.StudentHall={ready:false,off:QS.get("shall")==="0"||QS.get("zarts")!=="0",stats:{}};// 2026-11-29: 사진(흰 패널 띠창)에 맞춘 zone-arts.js 가 63동을 대신 짓는다. ?zarts=0 이면 이 파일이 다시 짓는다
if(API.off)return;
const DONG="63";
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=63;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const FL=5,FH=3.8,PAR=1.1,INSET=1.8,BAY=7.2;

/* ───────── 지오메트리 도우미 ───────── */
const {acc:Acc,tri,quad}=BuildingGeometry;
const toGeo=FacadeOpening.geometry;

function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function area(p){let a=0;for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length];a+=q[0]*r[1]-r[0]*q[1];}return a/2;}
// 안으로 d 만큼 들인 다각형(꼭짓점마다 두 변 법선의 마이터). s = 바깥 법선 부호
function inset(p,d,s){const n=p.length,out=[];
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];
    const e1=[b[0]-a[0],b[1]-a[1]],e2=[c[0]-b[0],c[1]-b[1]];const l1=Math.hypot(...e1),l2=Math.hypot(...e2);
    const n1=[e1[1]/l1*s,-e1[0]/l1*s],n2=[e2[1]/l2*s,-e2[0]/l2*s];// 바깥 법선
    let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const k=clamp(1/Math.max(0.35,mx*n1[0]+mz*n1[1]),1,2.5);
    out.push([b[0]-mx*d*k,b[1]-mz*d*k]);}
  return out;}
// 상자: 아랫면 중심 q, 바닥 y0, 크기 w×h×d, ry 회전
function box(A,q,y0,w,h,d,ry,k){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]]];
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];
    const L=vs.map(v=>{const p=P(v[0],v[1],v[2]);const uu=(v[0]+v[2])/4,vv=(y0+v[1])/4;return [p[0],p[1],p[2],nw[0],nw[1],nw[2],n[1]?p[0]/4:uu,n[1]?p[2]/4:vv,k*(n[1]>0?1:0.88)];});quad(A,L[0],L[1],L[2],L[3]);}}

/* ───────── 캔버스 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,clampV){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.wrapT=clampV?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=4;return t;}
/* 외벽 아틀라스: 위 절반 = 기준층 한 칸(7.2m × 3.8m), 아래 절반 = 1층 유리 상가 한 칸(7.2m × 3.8m).
   기준층(아래→위): 벽돌 허리벽 0~0.9m, 띠창 0.9~3.05m(창살 1.2m마다), 콘크리트 층 띠 3.05~3.8m. 칸 양 끝 0.28m씩 세로 콘크리트 기둥 */
const WIN_Y0=0.9,WIN_Y1=3.05,PIER=0.28;
function facadeAtlas(S,lit){const [c,g]=cv(S,S);const H2=S/2,px=S/BAY,py=H2/FH;sd=lit?6363:63;
  const Y=(y,top)=>top+H2-y*py;// 칸 안 높이 y(m) → 캔버스 y
  if(lit){g.fillStyle="#000";g.fillRect(0,0,S,S);}
  // ── 기준층(위 절반)
  {const top=0;
    if(!lit){
      // 벽돌: 적갈색, 줄눈 밝은 회색, 0.075m 켜, 길이 0.23m
      g.fillStyle="#b9b2a6";g.fillRect(0,Y(WIN_Y0,top),S,WIN_Y0*py);
      const ch=0.075*py,cw=0.23*px;for(let r=0,y=Y(0,top)-ch;y>Y(WIN_Y0,top)-ch;r++,y-=ch){for(let x=-(r%2)*cw/2;x<S;x+=cw){const k=0.85+rnd()*0.3,t=rnd();
          const col=t<0.12?[92,48,38]:t<0.25?[150,82,58]:[124,62,46];g.fillStyle=`rgb(${col[0]*k|0},${col[1]*k|0},${col[2]*k|0})`;g.fillRect(x+0.6,y+0.6,cw-1.2,ch-1.1);}}
      // 창대(콘크리트)
      g.fillStyle="#cdc8bd";g.fillRect(0,Y(WIN_Y0+0.08,top),S,0.12*py);
      // 띠창: 유리 + 블라인드 + 창살
      const y1=Y(WIN_Y1,top),y0=Y(WIN_Y0+0.06,top),hh=y0-y1;
      const gr=g.createLinearGradient(0,y1,0,y0);gr.addColorStop(0,"#5d7584");gr.addColorStop(0.5,"#34444f");gr.addColorStop(1,"#252f37");g.fillStyle=gr;g.fillRect(0,y1,S,hh);
      for(let k=0;k<6;k++){const x=k*1.2*px;const drop=rnd();if(drop>0.35){g.fillStyle=`rgba(${222+rnd()*20|0},${216+rnd()*16|0},${200+rnd()*12|0},0.85)`;g.fillRect(x+2,y1+2,1.2*px-4,hh*(drop-0.3));}
        g.fillStyle="rgba(255,255,255,0.13)";g.fillRect(x+1.2*px*0.15,y1+2,1.2*px*0.22,hh*0.55);
        if(rnd()<0.25){g.fillStyle="rgba(250,250,245,0.6)";g.fillRect(x+4,y1+hh*0.55,1.2*px*0.5,hh*0.12);}}// 창가에 붙인 종이
      g.fillStyle="#2c2f31";for(let k=0;k<=6;k++)g.fillRect(k*1.2*px-1.5,y1,3,hh);g.fillRect(0,y1+hh*0.3,S,2);
      // 콘크리트 층 띠 + 아래 물끊기 그늘 + 빗물 얼룩
      g.fillStyle="#d2cdc2";g.fillRect(0,0,S,Y(WIN_Y1,top));
      for(let i=0;i<S*0.6;i++){const v=rnd()<0.6?90:255;g.fillStyle=`rgba(${v},${v},${v},${0.05+rnd()*0.06})`;g.fillRect(rnd()*S,rnd()*Y(WIN_Y1,top),1+rnd()*2,1+rnd()*2);}
      g.fillStyle="rgba(40,38,34,0.35)";g.fillRect(0,Y(WIN_Y1,top)-2,S,3);
      g.fillStyle="rgba(255,255,255,0.18)";g.fillRect(0,0,S,2);
      for(let i=0;i<5;i++){const x=rnd()*S,w=2+rnd()*6;const sg=g.createLinearGradient(0,Y(WIN_Y1,top),0,Y(WIN_Y0,top));sg.addColorStop(0,"rgba(60,55,48,0.22)");sg.addColorStop(1,"rgba(60,55,48,0)");g.fillStyle=sg;g.fillRect(x,Y(WIN_Y0,top),w,(WIN_Y0)*py*0.9);}
      // 세로 기둥(칸 양 끝)
      for(const x0 of [0,S-PIER*px]){g.fillStyle="#cbc6bb";g.fillRect(x0,0,PIER*px,H2);g.fillStyle=x0?"rgba(0,0,0,0.12)":"rgba(255,255,255,0.10)";g.fillRect(x0+(x0?0:PIER*px-2),0,2,H2);}
    }else{
      for(let k=0;k<6;k++){if(rnd()<0.6){g.fillStyle=`rgb(${235+rnd()*20|0},${205+rnd()*30|0},${140+rnd()*40|0})`;g.fillRect(k*1.2*px+3,Y(WIN_Y1,top)+2,1.2*px-6,(WIN_Y1-WIN_Y0)*py-6);}}
    }}
  // ── 1층 유리 상가(아래 절반): 0~0.35 화강석 굽, 0.35~3.0 유리(문틀 1.8m마다, 가운데 칸은 문), 3.0~3.8 어두운 간판 띠
  {const top=H2;
    if(!lit){g.fillStyle="#8c8a86";g.fillRect(0,Y(0.35,top),S,0.35*py+1);
      const y1=Y(3.0,top),y0=Y(0.35,top);const gr=g.createLinearGradient(0,y1,0,y0);gr.addColorStop(0,"#6e848f");gr.addColorStop(0.4,"#3b4a53");gr.addColorStop(1,"#2a333a");g.fillStyle=gr;g.fillRect(0,y1,S,y0-y1);
      // 안쪽 방(식탁, 진열대 느낌): 밝은 띠 몇 개
      for(let i=0;i<10;i++){g.fillStyle=`rgba(${200+rnd()*50|0},${190+rnd()*40|0},${160+rnd()*40|0},${0.12+rnd()*0.12})`;g.fillRect(rnd()*S,Y(1.3+rnd()*0.4,top),10+rnd()*40,5+rnd()*8);}
      g.fillStyle="rgba(255,255,255,0.14)";for(let k=0;k<4;k++)g.fillRect(k*1.8*px+8,y1+3,10,(y0-y1)*0.7);
      g.fillStyle="#2a2c2e";for(let k=0;k<=4;k++)g.fillRect(k*1.8*px-2,y1,4,y0-y1);g.fillRect(0,Y(2.3,top),S,3);
      // 가운데 두 칸 = 유리문(손잡이)
      g.fillStyle="#c9c3b5";g.fillRect(1.8*px*2-6,Y(1.3,top),3,0.3*py);g.fillRect(1.8*px*2+3,Y(1.3,top),3,0.3*py);
      g.fillStyle="#3a3a38";g.fillRect(0,0+top,S,Y(3.0,top)-top);
      g.fillStyle="rgba(255,255,255,0.06)";g.fillRect(0,top+2,S,3);
    }else{g.fillStyle="#ffe2b0";g.fillRect(0,Y(3.0,top),S,(3.0-0.35)*py);g.fillStyle="#000";for(let k=0;k<=4;k++)g.fillRect(k*1.8*px-2,Y(3.0,top),4,(3.0-0.35)*py);}}
  return tx(c,true);}
function concreteTex(){const [c,g]=cv(128);sd=1975;g.fillStyle="#cfcac0";g.fillRect(0,0,128,128);
  for(let i=0;i<1600;i++){const v=rnd()<0.55?90:255;g.fillStyle=`rgba(${v},${v},${v},${0.03+rnd()*0.07})`;g.fillRect(rnd()*128,rnd()*128,1+rnd()*2,1+rnd()*2);}
  g.fillStyle="rgba(100,96,90,0.25)";g.fillRect(0,0,128,1);g.fillRect(0,0,1,128);g.fillRect(0,64,128,1);return tx(c);}
// 현수막 아틀라스 256×512: 세로 현수막 4장(64px 폭). 학생 행사 문구(실존 단체 이름, 정치 구호는 쓰지 않음)
const BANNERS=[["#b8322a","#fff6e8","새내기 환영"],["#1f4e8c","#ffffff","동아리 한마당"],["#f2c230","#2b2b2b","관악 축제"],["#2f7d4f","#f6f3e8","학생회관 식당"]];
const BANNER_W=1.5,BANNER_H=(FL-2.15)*FH-.15,BANNER_U=.004;
function bannerTex(){const W=256,H=512,[c,g]=cv(W,H);
  BANNERS.forEach(([bg,fg,txt],i)=>{const x=i*64;g.fillStyle=bg;g.fillRect(x,0,64,H);
    g.fillStyle="rgba(255,255,255,0.18)";g.fillRect(x+4,6,56,3);g.fillRect(x+4,H-9,56,3);
    g.fillStyle=fg;g.textAlign="center";g.textBaseline="middle";const chars=[...txt.replace(/ /g,"")];const step=Math.min(56,(H-60)/chars.length);
    g.font=`900 ${Math.floor(step*0.82)}px 'Noto Sans KR','IBM Plex Sans KR',sans-serif`;
    const pixelAspect=(BANNER_W/BANNER_H)/((64-2*BANNER_U*W)/H);
    chars.forEach((ch,k)=>SignLettering.line(g,ch,x+32,30+step*(k+0.5)+(H-60-step*chars.length)/2,58,pixelAspect));
    g.fillStyle="rgba(0,0,0,0.10)";for(let y=0;y<H;y+=24)g.fillRect(x,y,64,1);// 천 주름
    g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(x,0,1,H);g.fillRect(x+63,0,1,H);});
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
// 그늘진 면 채움빛(buildings.js 의 bFill 과 같은 생각): 반구광 색 × 해를 등진 정도
const U_FILL={value:new T.Color(0,0,0)};
function addFill(m){m.onBeforeCompile=s=>{s.uniforms.shFill=U_FILL;
    s.fragmentShader="uniform vec3 shFill;\n"+s.fragmentShader.replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n{float sk=1.0;\n#if NUM_DIR_LIGHTS > 0\nsk=1.0-0.75*max(dot(normal,directionalLights[0].direction),0.0);\n#endif\nreflectedLight.indirectDiffuse+=shFill*sk*BRDF_Lambert(material.diffuseColor);}");};
  m.customProgramCacheKey=()=>"shall-fill";return m;}

/* ───────── 짓기 ───────── */
let G=null,b=null;
function build(){
  b=G.BYDONG&&G.BYDONG.get(DONG)||G.B.find(o=>o.dong===DONG);if(!b){console.warn("[SHALL] 63동 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const p=b.p.map(q=>[q[0],q[1]]);const s=area(p)>0?-1:1;// buildings.js 와 같은 규칙: (dz,-dx)*s 가 바깥
  const nOut=(a,c)=>{const L=Math.hypot(c[0]-a[0],c[1]-a[1]);return [(c[1]-a[1])/L*s,-(c[0]-a[0])/L*s,L];};
  {// 부호 검증: 첫 변 가운데에서 법선 쪽 0.5m 가 밖이어야
    const [nx,nz]=nOut(p[0],p[1]);const mx=(p[0][0]+p[1][0])/2+nx*0.5,mz=(p[0][1]+p[1][1])/2+nz*0.5;if(pip(mx,mz,p)){p.reverse();}}
  const q=inset(p,INSET,s),qr=inset(p,0.3,s);
  const NODES=G.NODES||[];const dn=NODES[b.door]||b.c;
  // 1층 바닥: 문 노드에서 가장 가까운 외곽선 점 바로 안쪽의 지면
  let best=null;for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz;const t=clamp(((dn[0]-a[0])*dx+(dn[1]-a[1])*dz)/L2,0,1);
    const x=a[0]+dx*t,z=a[1]+dz*t,d=Math.hypot(x-dn[0],z-dn[1]);if(!best||d<best.d)best={d,x,z,i};}
  let gmin=1e9,gmax=-1e9;for(const v of p){const h=gh(v[0],v[1]);gmin=Math.min(gmin,h);gmax=Math.max(gmax,h);}
  const plaza=(()=>{const a=G.BYDONG&&G.BYDONG.get("60"),c=G.BYDONG&&G.BYDONG.get("62");return a&&c?[(a.c[0]+c.c[0])/2,(a.c[1]+c.c[1])/2]:[b.c[0]+60,b.c[1]-30];})();
  // 1층 바닥 = 아크로폴리스 쪽 벽 바깥 지면 평균(광장에서 1층으로 바로 들어감). 그런 벽이 없으면 문 쪽 지면
  let gs=0,gn=0;{const pd=[plaza[0]-b.c[0],plaza[1]-b.c[1]],pl=Math.hypot(...pd);
    for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const [nx,nz,L]=nOut(a,c);if(L<10||(nx*pd[0]+nz*pd[1])/pl<0.3)continue;
      for(let k=1;k<6;k++){const t=k/6;const h=gh(a[0]+(c[0]-a[0])*t+nx*2,a[1]+(c[1]-a[1])*t+nz*2);gs+=h*L;gn+=L;}}}
  const YT0=clamp((gn?gs/gn:gh(best.x,best.z))+0.08,gmin+0.05,gmax+0.05),YR=YT0+FL*FH,YP=YR+PAR;
  const FMIN=-Math.max(0,Math.ceil((YT0-(gmin-0.6))/FH-0.02));// 낮은 쪽에 드러나는 아래층 수(음수)
  const CW=Acc(),CC=Acc();// 0 = 외벽 아틀라스, 1 = 콘크리트
  const aoK=(y,g)=>clamp(0.7+0.3*(y-g)/2.2,0.7,1);
  const vUf=y0=>y=>clamp(0.5+(y-y0)/FH*0.5,0.502,0.998);// 기준층(위 절반), 층 바닥 y0 기준
  const vG=y=>clamp((y-YT0)/FH*0.5,0.002,0.498);// 1층(아래 절반)
  // 벽 한 면(a→c, 높이 ya0~ya1 / yc0~yc1): 칸 수를 정수로 맞춘 u
  const wall=(A,a,c,ya0,yc0,ya1,yc1,vf,kk,ga,gc)=>{const [nx,nz,L]=nOut(a,c);const nb=Math.max(1,Math.round(L/BAY));const U=nb;
    const V=(x,z,y,u,g)=>[x,y,z,nx,0,nz,u,vf(y),kk*aoK(y,g)];
    quad(A,V(a[0],a[1],ya0,0,ga),V(c[0],c[1],yc0,U,gc),V(c[0],c[1],yc1,U,gc),V(a[0],a[1],ya1,0,ga));};
  const conc=(a,c,ya0,yc0,ya1,yc1,kk,ga,gc,flip)=>{let [nx,nz,L]=nOut(a,c);if(flip){nx=-nx;nz=-nz;}
    const V=(x,z,y,u,g)=>[x,y,z,nx,0,nz,u/4,y/4,kk*aoK(y,g)];
    quad(CC,V(a[0],a[1],ya0,0,ga),V(c[0],c[1],yc0,L,gc),V(c[0],c[1],yc1,L,gc),V(a[0],a[1],ya1,0,ga));};
  const ring=(A,o,i,y,up,kk)=>{const ny=up?1:-1;for(let k=0;k<o.length;k++){const j=(k+1)%o.length;const P=v=>[v[0],y,v[1],0,ny,0,v[0]/4,v[1]/4,kk];quad(A,P(o[k]),P(o[j]),P(i[j]),P(i[k]));}};
  const n=p.length;
  for(let i=0;i<n;i++){const j=(i+1)%n;const a=p[i],c=p[j],qa=q[i],qc=q[j];
    const ga=gh(a[0],a[1]),gc=gh(c[0],c[1]),gqa=gh(qa[0],qa[1]),gqc=gh(qc[0],qc[1]);
    // 1층 유리(들인 선): 지면-0.6 또는 바닥부터 2층 바닥까지
    const ba=Math.max(gqa-0.6,YT0),bc=Math.max(gqc-0.6,YT0);
    if(Math.min(ba,bc)<YT0+FH-0.2)wall(CW,qa,qc,Math.min(ba,YT0+FH),Math.min(bc,YT0+FH),YT0+FH,YT0+FH,vG,0.86,YT0,YT0);
    // 2~5층과 낮은 쪽에 드러나는 아래층(바깥 선): 땅에 묻힌 아래쪽은 지면-0.6부터
    for(let f=FMIN;f<FL;f++){if(f===0)continue;const y0=YT0+f*FH,y1=y0+FH;const a0=Math.max(y0,ga-0.6),c0=Math.max(y0,gc-0.6);if(a0>=y1-0.05&&c0>=y1-0.05)continue;
      wall(CW,a,c,Math.min(a0,y1),Math.min(c0,y1),y1,y1,vUf(y0),1,y0,y0);}
    // 파라펫 바깥, 안쪽 면
    conc(a,c,YR,YR,YP,YP,0.97,YR-3,YR-3);conc(qr[i],qr[j],YR+0.15,YR+0.15,YP,YP,0.78,YR,YR,true);}
  // 1층 처마 밑(2층 바닥 아랫면), 포디엄 바닥, 파라펫 갓돌
  ring(CC,p,q,YT0+FH,false,0.62);ring(CC,p,q,YT0+0.02,true,0.9);ring(CC,p,qr,YP,true,1);
  // 지붕(회색 시트): 들인 0.3m 선 안을 삼각분할
  {const ix=T.ShapeUtils.triangulateShape(qr.map(v=>new T.Vector2(v[0],v[1])),[]);for(const [i,j,k] of ix){const P=v=>[v[0],YR+0.15,v[1],0,1,0,v[0]/4,v[1]/4,0.64];tri(CC,P(qr[i]),P(qr[j]),P(qr[k]));}}
  // 1층 기둥: 바깥 선 0.35m 안, 꼭짓점과 칸 경계마다(2층 기둥 선과 맞춤)
  let nCol=0;const col=(x,z,ry)=>{const g=gh(x,z);const y0=g<YT0?YT0:g-0.3;if(y0>YT0+FH-0.6)return;box(CC,[x,z],y0,0.62,YT0+FH-y0,0.62,ry,0.95);nCol++;};
  for(let i=0;i<n;i++){const a=p[i],c=p[(i+1)%n];const [nx,nz,L]=nOut(a,c);const nb=Math.max(1,Math.round(L/BAY));const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
    for(let k=0;k<nb;k++){const t=k/nb;const x=a[0]+(c[0]-a[0])*t,z=a[1]+(c[1]-a[1])*t;
      if(k===0){const pv=p[(i-1+n)%n];const [mx,mz]=nOut(pv,a);let ux=nx+mx,uz=nz+mz;const ul=Math.hypot(ux,uz)||1;col(x-ux/ul*0.45,z-uz/ul*0.45,ry);}
      else col(x-nx*0.35,z-nz*0.35,ry);}}
  // 옥상: 계단실, 물탱크, 실외기 줄
  const RY=YR+0.15;const ry0=Math.atan2(p[1][1]-p[0][1],p[1][0]-p[0][0]);
  const roofSpots=[];{const [x0,z0,x1,z1]=b.bb||[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];sd=777;
    const tryPut=r=>{for(let k=0;k<40;k++){const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0);if(!pip(x,z,qr))continue;let ok=true;for(const v of qr)if(Math.hypot(v[0]-x,v[1]-z)<r+1.5)ok=false;
        if(!pip(x+r,z,qr)||!pip(x-r,z,qr)||!pip(x,z+r,qr)||!pip(x,z-r,qr))ok=false;if(roofSpots.some(s2=>Math.hypot(s2[0]-x,s2[1]-z)<s2[2]+r+0.8))ok=false;if(ok){roofSpots.push([x,z,r]);return [x,z];}}return null;};
    if(!window.RoofKit?.own("63")){let s1=tryPut(3.4);if(s1)box(CC,s1,RY,5.2,3.3,4.2,ry0,0.93);
    s1=tryPut(3.4);if(s1)box(CC,s1,RY,4.6,3.3,3.8,ry0,0.93);
    s1=tryPut(2.2);if(s1){box(CC,s1,RY,3.4,0.5,2.6,ry0,0.8);box(CC,s1,RY+0.5,3.0,2.0,2.2,ry0,1.05);}
    for(let k=0;k<6;k++){const v=tryPut(1.8);if(!v)break;for(let j=-1;j<=1;j++)box(CC,[v[0]+Math.cos(ry0)*j*1.2,v[1]+Math.sin(ry0)*j*1.2],RY,1.0,0.95,0.75,ry0,0.86);}}}

  /* 재질, 메시 */
  const S=MOBILE?256:512;
  const MW=addFill(new T.MeshLambertMaterial({color:"#ffffff",map:facadeAtlas(S,false),vertexColors:true,emissive:0xffd59a,emissiveMap:facadeAtlas(128,true),emissiveIntensity:0}));
  const MC=addFill(new T.MeshLambertMaterial({color:"#ffffff",map:concreteTex(),vertexColors:true}));
  const geo=toGeo([[CW,0],[CC,1]]);
  if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=[MW,MC];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.studentHall=1;m.updateMatrixWorld(true);

  /* 현수막: 아크로폴리스(행정관, 중앙도서관 쪽)를 보는 긴 벽에 파라펫부터 3층 높이까지 */
  const BA=Acc();let nBan=0;sd=4321;
  {const pd=[plaza[0]-b.c[0],plaza[1]-b.c[1]],pl=Math.hypot(...pd);const cand=[];
    for(let i=0;i<n;i++){const a=p[i],c=p[(i+1)%n];const [nx,nz,L]=nOut(a,c);const dot=(nx*pd[0]+nz*pd[1])/pl;if(L>12&&dot>0.3)cand.push({a,c,nx,nz,L,dot});}
    cand.sort((x,y)=>y.dot*y.L-x.dot*x.L);const MAXB=5;
    for(const e of cand){const nb=Math.max(1,Math.round(e.L/BAY));const slots=[];for(let k=1;k<nb;k++)slots.push(k/nb);if(!slots.length)slots.push(0.5);
      for(const t of slots.sort(()=>rnd()-0.5).slice(0,2)){if(nBan>=MAXB)break;
        const ux=(e.c[0]-e.a[0])/e.L,uz=(e.c[1]-e.a[1])/e.L,rx=e.nz,rz=-e.nx;const off=1.6;// r = 밖에서 볼 때 오른쪽// 기둥 옆(칸 경계에서 1.6m)
        const cx=e.a[0]+(e.c[0]-e.a[0])*t+ux*off+e.nx*0.12,cz=e.a[1]+(e.c[1]-e.a[1])*t+uz*off+e.nz*0.12;
        const w=BANNER_W,y1=YR-.15,y0=y1-BANNER_H;const kind=nBan%BANNERS.length;const u0=kind/4+BANNER_U,u1=(kind+1)/4-BANNER_U;
        const SEGS=4;for(let sgi=0;sgi<SEGS;sgi++){const ya=y1-(y1-y0)*sgi/SEGS,yb=y1-(y1-y0)*(sgi+1)/SEGS;const sa=Math.sin(sgi*1.3)*0.06,sb=Math.sin((sgi+1)*1.3)*0.06;// 바람에 살짝 불룩
          const V=(dx,y,bul,v)=>[cx+rx*dx+e.nx*bul,y,cz+rz*dx+e.nz*bul,e.nx,0,e.nz,dx<0?u0:u1,v,1];
          quad(BA,V(-w/2,yb,sb,1-(sgi+1)/SEGS),V(w/2,yb,sb,1-(sgi+1)/SEGS),V(w/2,ya,sa,1-sgi/SEGS),V(-w/2,ya,sa,1-sgi/SEGS));}
        nBan++;}
      if(nBan>=MAXB)break;}}
  const ban=new T.Mesh(toGeo([[BA,0]]),new T.MeshLambertMaterial({map:bannerTex(),side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  ban.geometry.clearGroups();ban.name="student-hall-banners";ban.castShadow=false;ban.receiveShadow=true;m.add(ban);

  /* 높이, 이름표 */
  b.fl=FL;b.h=FL*FH+PAR;b.ground=gmin;b.top=YP;b.H=YP-gmin;if(b.labelS)b.labelS.position.y=b.top+5;
  b.studentHall={YT0,YR};

  /* 매 0.3초: 현수막 거리 숨김, 밤 창문, 채움빛 */
  const NEAR=MOBILE?450:700,CX=b.c[0],CZ=b.c[1];let hemi=null;
  const tick=()=>{try{const c=G.camera.position,d=Math.hypot(c.x-CX,c.z-CZ);ban.visible=nBan>0&&d<NEAR&&m.visible&&!b.collapsed;
    const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;MW.emissiveIntensity=e*1.1;
    if(!hemi)G.scene.traverse(o=>{if(o.isHemisphereLight&&!hemi)hemi=o;});
    if(hemi){const fk=(window.BUILDINGS&&BUILDINGS.fillK)||1.4;U_FILL.value.copy(hemi.color).lerp(hemi.groundColor,0.35).multiplyScalar(hemi.intensity*fk);}
    API.stats.draws=(m.visible?2:0)+(ban.visible?1:0);}catch(err){}};
  setInterval(tick,300);tick();
  API.mesh=m;API.banners=ban;
  API.stats=Object.assign(API.stats,{YT0:+YT0.toFixed(2),lower:-FMIN,YR:+YR.toFixed(2),ground:[+gmin.toFixed(2),+gmax.toFixed(2)],columns:nCol,banners:nBan,roofKit:roofSpots.length,
    tris:geo.index.count/3,tex:S});
  API.ready=true;console.log("[SHALL]",JSON.stringify(API.stats));
}

/* ───────── 시작: buildings.js 가 이 동을 건너뛰므로 순서 무관. 지면 높이는 Roads 준비 뒤가 정확 ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=window.BuildQueue?BuildQueue.wrap("SHALL",{dong:"63"},()=>{try{build();}catch(e){console.warn("[SHALL]",e);API.error=String(e);}}):()=>{try{build();}catch(e){console.warn("[SHALL]",e);API.error=String(e);}};
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
