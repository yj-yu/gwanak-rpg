/* kyujanggak.js — 103동 규장각한국학연구원 절차 모델 (2026-11-29)
   buildings.js 는 103동을 건너뛰고, 여기서 campus.json 외곽선(b.p)을 바탕으로 따로 짓는다.
   b.mesh(원래 돌출 상자)는 보이지 않는 재질로 바꿔 클릭, 건물 카드, 내부 진입, 부수기 판정용으로만 남긴다. 충돌, 길찾기는 b.p 그대로.
   생김새 근거: 사용자가 보낸 사진 5장(참고만, 텍스처로 쓰지 않음), 한국민족문화대백과 '규장각'(1990년 독립 건물 완공).
   - 맨 위: 한옥풍 팔작지붕. 처마가 아주 깊고(위층 벽보다 5m 밖), 양끝이 들리고 평면도 모서리가 살짝 나온다. 밝은 처마 끝선, 밝은 처마 밑면,
     합각면(벽돌 무늬 어두운 면), 용마루, 내림마루, 기와 골(절차 텍스처 줄무늬).
   - 그 아래: 띠창(짙은 프레임 유리)과 짙은 회색 난간 패널 띠, 그 밑 굵은 원기둥 열주(InstancedMesh 1개), 기둥 뒤로 들인 벽(격자 유리 일부).
   - 한쪽 끝: 짙은 돌 굴뚝형 탑이 지붕을 뚫고 올라가고 위에 작은 기와 갓.
   - 기단: 외곽선을 따라 짙은 회색 전돌 벽, 판석 옥상 테라스, 흰 금속 난간(입구 반대편), 기와 얹은 담(입구 쪽), 작은 창 띠, 천창, 화단.
   - 입구(727번 길과 마주한 11.54m 벽): 밝은 얇은 처마, 유리문과 가로대, 금속 글자 현판 '奎章閣', 앞에 글씨 새긴 자연석 표지석, 소나무와 길가 화분.
   그리기 호출: 가까이 5(기와, 벽, 유리, 글자, 기둥), 멀리 3(기와, 벽, 유리), 1500m 밖은 숨김. 휴대폰, 품질 '낮음'은 난간 살, 나무, 곡면 분할을 줄인다.
   ?kyu=0 이면 끄고 buildings.js 의 예전 기와 모임지붕으로 돌아간다. window.KYUJANGGAK.stats 로 확인. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.KYUJANGGAK={ready:false,off:QS.get("kyu")==="0"||QS.get("bld")==="0",stats:{}};
if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");

/* ───────── 작은 도구 ───────── */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const nrm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];};
const col=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
const column=FacadeOpening.pageColumns(false,1024);
function Acc(){return {p:column(Float32Array),n:column(Float32Array),u:column(Float32Array),c:column(Float32Array)};}
// 삼각형 하나. hint(바라볼 방향)가 있으면 그쪽으로 감기 순서를 맞춘다
function tri(A,a,b,c,ua,ub,uc,k,hint){let n=nrm(cross(sub(b,a),sub(c,a)));
  if(hint&&n[0]*hint[0]+n[1]*hint[1]+n[2]*hint[2]<0){const t=b;b=c;c=t;const tu=ub;ub=uc;uc=tu;n=[-n[0],-n[1],-n[2]];}
  A.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);for(let i=0;i<3;i++){A.n.push(n[0],n[1],n[2]);A.c.push(k[0],k[1],k[2]);}
  A.u.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1]);}
function quad(A,a,b,c,d,ua,ub,uc,ud,k,hint){tri(A,a,b,c,ua,ub,uc,k,hint);tri(A,a,c,d,ua,uc,ud,k,hint);}
function toGeo(A){
  const g=new T.BufferGeometry();
  for(const [k,list,n] of [["position",A.p,3],["normal",A.n,3],["uv",A.u,2],["color",A.c,3]]){
    const a=new Float32Array(list.length);list.move(a,0);g.setAttribute(k,new T.BufferAttribute(a,n));
  }
  g.computeBoundingSphere();return g;}
// 다른 지오메트리(나무, 바위)를 행렬로 옮겨 Acc 에 붙인다. uv 는 무늬 없는 칸(PLAIN)
function addGeo(A,g,m,k,uv){const P=g.attributes.position,N=g.attributes.normal;const v=new T.Vector3(),nv=new T.Vector3();const nm=new T.Matrix3().getNormalMatrix(m);
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m);nv.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();A.p.push(v.x,v.y,v.z);A.n.push(nv.x,nv.y,nv.z);A.u.push(uv[0],uv[1]);
    const kk=typeof k==="function"?k(v,i):k;A.c.push(kk[0],kk[1],kk[2]);}}
// Ismoon, Kyujanggak Institute for Korean Studies 2019 (CC BY-SA 4.0), and SNU campus-map F_BUILD_0000112.
API.forecourt=[[-94.2,-65.0],[-89.9,-72.0],[-83,-74.2],[-64,-73.8],[-61.8,-67.3],
  [-65.9,-55.3],[-74.3,-63.9],[-82.8,-56.1],[-87.5,-61.2]];
API.inForecourt=(x,z)=>x>=-94.2&&x<=-61.8&&z>=-74.2&&z<=-55.3&&pip(x,z,API.forecourt);
function pip(x,z,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function segD(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);}
let sd=103;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 절차 텍스처(캔버스, 내려받는 파일 없음) ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function rtex(c,srgb){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(srgb!==false)t.colorSpace=T.SRGBColorSpace;return t;}
// 기와: 세로 골(수키와 볼록 밝은 줄 + 암키와 오목 어두운 골) 8줄, 가로 기와 단 4줄. 한 장 = 2.4m
function tileTex(){const S=MOBILE?128:256;const [c,g]=cv(S);const cw=S/8;
  for(let i=0;i<8;i++){const x=i*cw;const gr=g.createLinearGradient(x,0,x+cw,0);
    gr.addColorStop(0,"#3a4350");gr.addColorStop(0.18,"#4d5866");gr.addColorStop(0.42,"#76818d");gr.addColorStop(0.55,"#83909c");gr.addColorStop(0.75,"#5a6572");gr.addColorStop(1,"#343c46");
    g.fillStyle=gr;g.fillRect(x,0,cw,S);}
  for(let j=0;j<4;j++){const y=j*S/4;const gr=g.createLinearGradient(0,y,0,y+S/4);gr.addColorStop(0,"rgba(0,0,0,0.32)");gr.addColorStop(0.12,"rgba(0,0,0,0)");gr.addColorStop(0.85,"rgba(255,255,255,0.04)");gr.addColorStop(1,"rgba(0,0,0,0.18)");g.fillStyle=gr;g.fillRect(0,y,S,S/4);}
  for(let i=0;i<S*3;i++){g.fillStyle=`rgba(${rnd()<0.5?"0,0,0":"255,255,255"},${0.04+rnd()*0.05})`;g.fillRect(rnd()*S,rnd()*S,1+rnd()*2,1+rnd()*2);}
  return rtex(c);}
// 벽: 전돌(벽돌) 엇쌓기 4×8장 = 2.4m 한 장. 첫 장 가운데는 순백(PLAIN)이라 무늬 없는 면은 uv 를 거기 고정해 정점색만 쓴다
function wallTex(){const S=MOBILE?128:256;const [c,g]=cv(S);g.fillStyle="#a6a6a6";g.fillRect(0,0,S,S);const bw=S/4,bh=S/8;
  for(let r=0;r<8;r++)for(let i=-1;i<5;i++){const x=i*bw+(r%2?bw/2:0),y=r*bh;const v=r===0&&i===0?255:Math.round(214+rnd()*38);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x+1,y+1,bw-2,bh-2);}
  g.fillStyle="#ffffff";g.fillRect(1,1,bw-2,bh-2);
  return rtex(c);}
const PLAIN=[0.125,1-0.0625];
// 띠창 유리: 칸 4개(한 장 6.4m), 위쪽 가로 띠, 짙은 회색 프레임. 밤 불빛 마스크도 같이
function glassTex(){const W=MOBILE?128:256,H=W/2;const [c,g]=cv(W,H),[ce,ge]=cv(W,H);ge.fillStyle="#000";ge.fillRect(0,0,W,H);
  const pw=W/4;for(let i=0;i<4;i++){const x=i*pw;const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,"#a3b1bf");gr.addColorStop(0.35,"#64737f");gr.addColorStop(1,"#3d4955");g.fillStyle=gr;g.fillRect(x,0,pw,H);
    g.fillStyle="rgba(255,255,255,0.10)";g.beginPath();g.moveTo(x+pw*0.15,0);g.lineTo(x+pw*0.45,0);g.lineTo(x+pw*0.2,H);g.lineTo(x,H);g.fill();
    if(i!==2){ge.fillStyle=i===1?"#b89a62":"#fff0c8";ge.fillRect(x+4,H*0.26,pw-8,H*0.7);}}
  g.fillStyle="#3a3d42";for(let i=0;i<=4;i++)g.fillRect(i*pw-3,0,6,H);g.fillRect(0,0,W,5);g.fillRect(0,H-5,W,5);g.fillRect(0,H*0.24,W,4);
  ge.fillStyle="#000";for(let i=0;i<=4;i++)ge.fillRect(i*pw-3,0,6,H);
  return [rtex(c),rtex(ce)];}
// 글자: 위 줄은 표지석(오른쪽부터 읽는 閣章奎, 새긴 먹색), 아래 줄은 현판(奎章閣, 금속 청동색)
function textTex(){const [c,g]=cv(512,256);g.clearRect(0,0,512,256);g.textAlign="center";g.textBaseline="middle";
  const F="'Noto Serif CJK KR','Noto Serif KR','Source Han Serif K','Batang','바탕','Noto Sans CJK KR','Malgun Gothic',serif";/*i18n-skip*/
  const stoneAspect=(3.6/1.05)/(512/(256*.44)),lintelAspect=(2.68/.462)/(512/(256*.44));
  g.font="bold 104px "+F;const r1="閣章奎",r2="奎章閣";
  for(let i=0;i<3;i++){g.fillStyle="#3b3631";SignLettering.line(g,r1[i],86+i*170,66,160,stoneAspect);g.fillStyle="rgba(255,255,255,0.25)";SignLettering.line(g,r1[i],88+i*170,69,160,stoneAspect);g.fillStyle="#2a2521";SignLettering.line(g,r1[i],86+i*170,66,160,stoneAspect);}
  g.font="bold 96px "+F;for(let i=0;i<3;i++){g.fillStyle="#2b2620";SignLettering.line(g,r2[i],88+i*170,196,160,lintelAspect);g.fillStyle="#7a6648";SignLettering.line(g,r2[i],86+i*170,193,160,lintelAspect);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}

/* ───────── 짓기 ───────── */
function run(G){
  const t0=performance.now();
  const b=G.B.find(x=>x.dong==="103");if(!b){API.stats.err="no 103";API.ready=true;return;}
  const tierLow=MOBILE||(window.Render&&Render.tier==="low");
  const hAt=G.hAt;const P0=b.p;
  // 축: 가장 긴 변 방향(s), 그에 수직(t)
  let best=0,ang=0;for(let i=0;i<P0.length;i++){const a=P0[i],c=P0[(i+1)%P0.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L>best){best=L;ang=Math.atan2(c[1]-a[1],c[0]-a[0]);}}
  const ax=Math.cos(ang),az=Math.sin(ang),bx=az,bz=-ax;
  const toL=(x,z)=>[x*ax+z*az,x*bx+z*bz];
  let s0=1e9,s1=-1e9,q0=1e9,q1=-1e9;for(const q of P0){const [s,t]=toL(q[0],q[1]);s0=Math.min(s0,s);s1=Math.max(s1,s);q0=Math.min(q0,t);q1=Math.max(q1,t);}
  // 문(길 노드) 방향
  const dn=G.NODES&&b.door!=null?G.NODES[b.door]:null;
  const door=window.BuildingGeometry?.archiveEntrance?.(P0);
  const W=(s,t)=>[s*ax+t*bx,s*az+t*bz];// 지역 → 세계 xz
  const W3=(s,y,t)=>{const w=W(s,t);return [w[0],y,w[1]];};
  const dirW=(ds,dy,dt)=>[ds*ax+dt*bx,dy,ds*az+dt*bz];
  let sc=(s0+s1)/2,tc=(q0+q1)/2;let dL=[0,-1];
  if(dn){const [ds,dt]=toL(dn[0],dn[1]);const l=Math.hypot(ds-sc,dt-tc)||1;dL=[(ds-sc)/l,(dt-tc)/l];}
  // 위층 한옥 건물: 외곽선 가운데, 입구 반대로 조금 물림(사진처럼 앞은 넓은 테라스)
  const spanS=s1-s0,spanT=q1-q0;const Lh=Math.min(40,spanS*0.58),Wh=Math.min(24,spanT*0.42);
  let cs=sc-dL[0]*Math.min(5,(spanS-Lh)/2-6),ct=tc-dL[1]*Math.min(5,(spanT-Wh)/2-6);
  const inside=(s,t)=>{const w=W(s,t);return pip(w[0],w[1],P0);};
  // 모서리가 외곽선 밖이면 가운데로 당긴다
  for(let k=0;k<12;k++){const ok=[[-1,-1],[1,-1],[1,1],[-1,1]].every(([i,j])=>inside(cs+i*(Lh/2+3),ct+j*(Wh/2+3)));if(ok)break;cs+=(sc-cs)*0.3;ct+=(tc-ct)*0.3;}
  // 땅 높이
  let gLo=1e9,gHi=-1e9;for(const q of P0){const h=hAt(q[0],q[1]);gLo=Math.min(gLo,h);gHi=Math.max(gHi,h);}
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]){const w=W(cs+i*Lh/2,ct+j*Wh/2);gHi=Math.max(gHi,hAt(w[0],w[1]));}
  const yT=Math.max(gLo+4.6,gHi+0.9);// 기단 테라스 바닥
  const yP=yT+0.55;                   // 열주 받침 위
  const y2=yP+5.6;                    // 위층 바닥
  const y3=y2+4.8;                    // 위층 벽 위
  // 처마, 지붕 치수
  const OV=5;const Ae=Lh/2+OV,Be=Wh/2+OV;const LIFT=1.35,BULGE=1.0,TH=0.5;
  const yE=y3+0.35;const dR=Be*0.56;const Ar=Ae-dR,Br=Be-dR;const yR=yE+TH+dR*0.36;const yG=yR+Br*0.58;

  const K={roof:col("#e6eaee"),ridge:col("#8d939a"),fascia:col("#e2e0da"),soffit:col("#77787a"),gable:col("#6e6a66"),gableTrim:col("#d8d4cb"),
    brick:col("#8f9195"),brickDark:col("#7c7f84"),stone:col("#c9c6be"),stoneW:col("#b8b4ab"),pave:col("#d5d1c8"),panel:col("#5d6168"),fasciaDark:col("#4a4e54"),
    core:col("#bdbbb5"),rail:col("#eef0f0"),tower:col("#66696d"),canopy:col("#d0cec8"),trunk:col("#6a4b35"),
    juniper:col("#4f7a32"),shrub:col("#48663a"),soil:col("#5d4a3a"),rock:col("#c0b6a4"),metal:col("#9aa0a6")};
  const UVS=2.4;// 텍스처 한 장 = 2.4m

  function* build(far){
    const R=Acc(),Wl=Acc(),Gl=Acc(),Tx=Acc();
    const NSEG=far?4:(tierLow?8:14),MROW=far?1:(tierLow?2:4);
    const up=[0,1,0],down=[0,-1,0];
    const lift=u=>LIFT*Math.pow(Math.abs(u),2.6),bul=u=>BULGE*Math.pow(Math.abs(u),3);
    // 처마 끝 점(옆면 sideIdx: 0 = +t 긴 변, 1 = +s 짧은 변, 2 = -t, 3 = -s), u ∈ [-1,1]
    const eaveL=(side,u)=>{const o=bul(u);if(side===0)return [u*(Ae+o),Be+o];if(side===2)return [-u*(Ae+o),-(Be+o)];if(side===1)return [Ae+o,-u*(Be+o)];return [-(Ae+o),u*(Be+o)];};
    const ringL=(side,u)=>{if(side===0)return [u*Ar,Br];if(side===2)return [-u*Ar,-Br];if(side===1)return [Ar,-u*Br];return [-Ar,u*Br];};
    const wallL=(side,u)=>{const a=Lh/2,c=Wh/2;if(side===0)return [u*a,c];if(side===2)return [-u*a,-c];if(side===1)return [a,-u*c];return [-a,u*c];};
    const half=side=>side%2===0?Ae:Be;
    const at=(sl,y)=>W3(cs+sl[0],y,ct+sl[1]);
    const outward=side=>side===0?dirW(0,0,1):side===2?dirW(0,0,-1):side===1?dirW(1,0,0):dirW(-1,0,0);
    for(let side=0;side<4;side++){
      if(!far)yield;
      const hO=outward(side);const hUp=[hO[0]*0.5,1,hO[2]*0.5];const H2=half(side);
      for(let i=0;i<NSEG;i++){const u0=-1+2*i/NSEG,u1=-1+2*(i+1)/NSEG;
        const e0=eaveL(side,u0),e1=eaveL(side,u1),r0=ringL(side,u0),r1=ringL(side,u1),w0=wallL(side,u0),w1=wallL(side,u1);
        const ye0=yE+lift(u0),ye1=yE+lift(u1);
        // 처마 끝선(밝은 띠)
        const uA=u0*H2/UVS,uB=u1*H2/UVS;
        quad(Wl,at(e0,ye0),at(e1,ye1),at(e1,ye1+TH),at(e0,ye0+TH),PLAIN,PLAIN,PLAIN,PLAIN,K.fascia,hO);
        // 처마 밑면: 위층 벽 위 → 처마 끝
        quad(Wl,at(w0,y3),at(w1,y3),at(e1,ye1),at(e0,ye0),PLAIN,PLAIN,PLAIN,PLAIN,K.soffit,[hO[0]*0.3,-1,hO[2]*0.3]);
        // 2014 대한민국역사박물관(2016015275), 2024 서울대 취재 사진.
        // Between the main fascia and the ribbon window the underside steps down twice.
        if(!far)for(const [t,drop] of [[.27,.18],[.59,.14]]){
          const inset=(w,e)=>[e[0]+(w[0]-e[0])*t,e[1]+(w[1]-e[1])*t];
          const a=inset(w0,e0),b=inset(w1,e1),ya=ye0+(y3-ye0)*t,yb=ye1+(y3-ye1)*t;
          const inner=(q,w)=>[q[0]+(w[0]-q[0])*.055,q[1]+(w[1]-q[1])*.055];
          quad(Wl,at(a,ya-drop),at(b,yb-drop),at(b,yb),at(a,ya),PLAIN,PLAIN,PLAIN,PLAIN,K.panel,hO);
          quad(Wl,at(a,ya-drop),at(b,yb-drop),at(inner(b,w1),yb-drop),at(inner(a,w0),ya-drop),PLAIN,PLAIN,PLAIN,PLAIN,K.soffit,[0,-1,0]);
        }
        // 기와 지붕면(오목하게 처짐)
        const slopeL=Math.hypot(dR,yR-yE)/UVS;
        for(let r=0;r<MROW;r++){const f0=r/MROW,f1=(r+1)/MROW;const sag=f=>0.55*Math.sin(Math.PI*f)*(far?0:1);
          const pt=(e,rr,ye,f)=>{const s=e[0]+(rr[0]-e[0])*f,t=e[1]+(rr[1]-e[1])*f;return at([s,t],ye+TH+(yR-ye-TH)*f-sag(f));};
          quad(R,pt(e0,r0,ye0,f0),pt(e1,r1,ye1,f0),pt(e1,r1,ye1,f1),pt(e0,r0,ye0,f1),[uA,f0*slopeL],[uB,f0*slopeL],[uB,f1*slopeL],[uA,f1*slopeL],K.roof,hUp);}
      }
      // 내림마루(추녀마루): 링 모서리 → 처마 모서리
      if(!far){const e=eaveL(side,1),r=ringL(side,1);const A3=at(e,yE+LIFT+TH),B3=at(r,yR);const d=sub(B3,A3);const L=Math.hypot(d[0],d[2]);const px=-d[2]/L*0.28,pz=d[0]/L*0.28;
        const a1=[A3[0]+px,A3[1]+0.05,A3[2]+pz],a2=[A3[0]-px,A3[1]+0.05,A3[2]-pz],b1=[B3[0]+px,B3[1]+0.05,B3[2]+pz],b2=[B3[0]-px,B3[1]+0.05,B3[2]-pz];
        const lift2=[0,0.42,0];const add=(v)=>[v[0]+lift2[0],v[1]+lift2[1],v[2]+lift2[2]];
        quad(R,a1,b1,add(b1),add(a1),[0,0],[L/UVS,0],[L/UVS,0.1],[0,0.1],K.ridge,[px,0,pz]);
        quad(R,a2,b2,add(b2),add(a2),[0,0],[L/UVS,0],[L/UVS,0.1],[0,0.1],K.ridge,[-px,0,-pz]);
        quad(R,add(a1),add(b1),add(b2),add(a2),[0,0],[L/UVS,0],[L/UVS,0.15],[0,0.15],K.ridge,up);}
    }
    // 위쪽 맞배 부분: 긴 변 두 면이 용마루로, 짧은 변은 수직 합각면(조금 들여서)
    const GIN=0.7;const MG=far?1:3;
    for(const sg of [1,-1]){const hU=dirW(0,1.4,sg);
      for(let r=0;r<MG;r++){const f0=r/MG,f1=(r+1)/MG;const sag=f=>0.25*Math.sin(Math.PI*f)*(far?0:1);
        const y0=yR+(yG-yR)*f0-sag(f0),y1=yR+(yG-yR)*f1-sag(f1);const t0=sg*Br*(1-f0),t1=sg*Br*(1-f1);const sl=Math.hypot(Br,yG-yR)/UVS;
        quad(R,at([-Ar,t0],y0),at([Ar,t0],y0),at([Ar,t1],y1),at([-Ar,t1],y1),[-Ar/UVS,f0*sl],[Ar/UVS,f0*sl],[Ar/UVS,f1*sl],[-Ar/UVS,f1*sl],K.roof,hU);}}
    for(const ss of [1,-1]){const hS=dirW(ss,0,0);const sG=ss*(Ar-GIN);
      // 합각 아래 평평한 턱
      quad(R,at([ss*Ar,-Br],yR),at([ss*Ar,Br],yR),at([sG,Br],yR),at([sG,-Br],yR),[0,0],[2*Br/UVS,0],[2*Br/UVS,0.3],[0,0.3],K.roof,up);
      // 합각면(전돌 무늬 어두운 삼각형) + 밝은 박공 테두리
      tri(Wl,at([sG,-Br],yR),at([sG,Br],yR),at([sG,0],yG),[-Br/UVS*2,0],[Br/UVS*2,0],[0,(yG-yR)/UVS*2],K.gable,hS);
      if(!far){for(const sg of [1,-1]){const A3=at([ss*(Ar+0.05),sg*Br],yR+0.15),B3=at([ss*(Ar+0.05),0],yG+0.2);
        quad(Wl,A3,B3,[B3[0],B3[1]+0.55,B3[2]],[A3[0],A3[1]+0.55,A3[2]],PLAIN,PLAIN,PLAIN,PLAIN,K.gableTrim,hS);}}}
    // 용마루 + 양끝 치미처럼 솟은 머리
    {const s_=Ar+0.4,hw=0.5,h=far?0.6:0.95;const yb=yG-0.15;
      const corners=[[-s_,-hw],[s_,-hw],[s_,hw],[-s_,hw]];
      for(let i=0;i<4;i++){const a=corners[i],c=corners[(i+1)%4];const mid=[(a[0]+c[0])/2,(a[1]+c[1])/2];const hn=dirW(mid[0],0,mid[1]*8);
        quad(R,at(a,yb),at(c,yb),at(c,yb+h),at(a,yb+h),[0,0],[1,0],[1,0.12],[0,0.12],K.ridge,hn);}
      quad(R,at(corners[0],yb+h),at(corners[1],yb+h),at(corners[2],yb+h),at(corners[3],yb+h),[0,0],[s_/UVS,0],[s_/UVS,0.1],[0,0.1],K.ridge,up);
      if(!far)for(const ss of [1,-1]){const s2=ss*(s_-0.2);box(R,at([s2,0],yb),0.9,h+1.0,1.15,K.ridge,[0.2,0.2],ang);}}

    // 위층: 짙은 난간 패널 띠 + 띠창 + 짙은 처마 아래 띠
    for(let side=0;side<4;side++){
      if(!far)yield;const hO=outward(side);const a=wallL(side,-1),c=wallL(side,1);const L=(side%2===0?Lh:Wh);
      const yb=y2,ym=y2+1.75,yw=y3-0.6;
      if(far){
        quad(Wl,at(a,yb-0.5),at(c,yb-0.5),at(c,ym),at(a,ym),PLAIN,PLAIN,PLAIN,PLAIN,K.panel,hO);
        quad(Gl,at(a,ym),at(c,ym),at(c,yw),at(a,yw),[0,0],[L/6.4,0],[L/6.4,1],[0,1],[1,1,1],hO);
      }else{
        // The pavilion has a continuous ribbon. In the entrance photograph pale sky
        // reflects in the fixed lights and a narrow row of opening sashes crosses it.
        // https://commons.wikimedia.org/wiki/File:Kyujanggak_Institute_for_Korean_Studies_2019.jpg
        // https://www.snu.ac.kr/snunow/snu_story?bbsidx=148320&md=v
        const origin=at(a,0),end=at(c,0),tx=(end[0]-origin[0])/L,tz=(end[2]-origin[2])/L;
        const pt=(x,y,d)=>[origin[0]+tx*x+hO[0]*d,y,origin[2]+tz*x+hO[2]*d];
        const wallFace=(x0,x1,lo,hi,d,k)=>quad(Wl,pt(x0,lo,d),pt(x1,lo,d),pt(x1,hi,d),pt(x0,hi,d),PLAIN,PLAIN,PLAIN,PLAIN,k,hO);
        const bays=Math.max(2,Math.round(L/1.65)),pitch=L/bays;
        for(let bay=0;bay<bays;bay++){
          const x0=bay*pitch,x1=x0+pitch;
          wallFace(x0,x1-0.035,yb-0.5,ym,0,K.panel);
          // The backing overlaps both sides so the joint never exposes sky at an oblique angle.
          wallFace(x1-.085,x1+.049,yb-.5,ym,-.027,K.fasciaDark);
          const tilt=(bay+side)%4===1, tone=0.88+0.09*Math.cos((bay+side)*1.8);
          const emit=(kind,qs,n)=>{
            if(kind==="glass"){
              const [[l,low,d],[r],[,high]]=qs,h=high-low;
              // Sample only the unframed area of the glass atlas. The sash has a
              // slight outward opening at its lower edge, between two fixed panes.
              const pane=(lo,hi,bot,top,color,uvY)=>{
                const uv=[[.175,uvY],[.195,uvY],[.195,uvY+.035],[.175,uvY+.035]];
                quad(Gl,pt(l,lo,bot),pt(r,lo,bot),pt(r,hi,top),pt(l,hi,top),...uv,color,hO);
              };
              pane(low,low+.36*h,d,d,[tone*1.10,tone*1.04,tone],.63);
              pane(low+.36*h,low+.56*h,tilt?d+.082:d,d,tilt?[.29,.32,.34]:[1.32,1.24,1.14],tilt?.36:.83);
              pane(low+.56*h,high,d,d,[tone*1.36,tone*1.29,tone*1.20],.88);
            }else{
              const norm=[tx*n[0]+hO[0]*n[2],n[1],tz*n[0]+hO[2]*n[2]];
              quad(Wl,...qs.map(v=>pt(...v)),PLAIN,PLAIN,PLAIN,PLAIN,kind==="reveal"?K.panel:K.fasciaDark,norm);
            }
          };
          FacadeOpening.write(emit,{left:x0,right:x1,bottom:ym,top:yw,depth:.17,frame:.043,frameDepth:.10,horizontals:[.36,.56]});
        }
      }
      quad(Wl,at(a,yw),at(c,yw),at(c,y3),at(a,y3),PLAIN,PLAIN,PLAIN,PLAIN,K.fasciaDark,hO);
      if(!far){// 패널 띠 위 창턱(조금 내민 띠)
        const o=0.22;
        const off=(q)=>{const d=side===0?[0,o]:side===2?[0,-o]:side===1?[o,0]:[-o,0];return [q[0]+d[0],q[1]+d[1]];};
        quad(Wl,at(off(a),ym-0.05),at(off(c),ym-0.05),at(off(c),ym+0.1),at(off(a),ym+0.1),PLAIN,PLAIN,PLAIN,PLAIN,K.fasciaDark,hO);
        quad(Wl,at(a,ym+0.1),at(c,ym+0.1),at(off(c),ym+0.1),at(off(a),ym+0.1),PLAIN,PLAIN,PLAIN,PLAIN,K.fasciaDark,up);}}
    // 위층 바닥 밑면(기둥 위 천장)
    {const c4=[wallL(0,-1),wallL(0,1),wallL(2,-1),wallL(2,1)];quad(Wl,at(c4[0],y2-0.5),at(c4[1],y2-0.5),at(c4[2],y2-0.5),at(c4[3],y2-0.5),PLAIN,PLAIN,PLAIN,PLAIN,K.soffit,down);}
    // 기둥 뒤 들인 벽(밝은 콘크리트) + 긴 변 가운데는 격자 유리
    {const ia=Lh/2-4.5,ib=Wh/2-4.5;const cn=[[-ia,-ib],[ia,-ib],[ia,ib],[-ia,ib]];
      for(let i=0;i<4;i++){const a=cn[i],c=cn[(i+1)%4];const mid=[(a[0]+c[0])/2,(a[1]+c[1])/2];const hn=dirW(mid[0],0,mid[1]);const L=Math.hypot(c[0]-a[0],c[1]-a[1]);
        if(i%2===0&&!far){const f1=0.3,f2=0.7;const p1=[a[0]+(c[0]-a[0])*f1,a[1]+(c[1]-a[1])*f1],p2=[a[0]+(c[0]-a[0])*f2,a[1]+(c[1]-a[1])*f2];
          quad(Wl,at(a,yP),at(p1,yP),at(p1,y2-0.5),at(a,y2-0.5),[0,yP/UVS],[L*f1/UVS*0.5,yP/UVS],[L*f1/UVS*0.5,(y2)/UVS*0.5],[0,y2/UVS*0.5],K.core,hn);
          quad(Gl,at(p1,yP),at(p2,yP),at(p2,y2-0.5),at(p1,y2-0.5),[0,0],[L*0.4/1.6,0],[L*0.4/1.6,4],[0,4],[0.95,0.97,1],hn);
          quad(Wl,at(p2,yP),at(c,yP),at(c,y2-0.5),at(p2,y2-0.5),[0,yP/UVS],[L*0.3/UVS*0.5,yP/UVS],[L*0.3/UVS*0.5,(y2)/UVS*0.5],[0,y2/UVS*0.5],K.core,hn);}
        else quad(Wl,at(a,yP),at(c,yP),at(c,y2-0.5),at(a,y2-0.5),[0,0],[L/UVS*0.5,0],[L/UVS*0.5,(y2-yP)/UVS*0.5],[0,(y2-yP)/UVS*0.5],K.core,hn);}}
    // 열주 받침(낮은 단): 위층보다 2m 넓게
    {const pa=Lh/2+2,pb=Wh/2+2;const cn=[[-pa,-pb],[pa,-pb],[pa,pb],[-pa,pb]];
      for(let i=0;i<4;i++){const a=cn[i],c=cn[(i+1)%4];const mid=[(a[0]+c[0])/2,(a[1]+c[1])/2];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);
        quad(Wl,at(a,yT-0.05),at(c,yT-0.05),at(c,yP),at(a,yP),[0,0],[L/UVS,0],[L/UVS,0.25],[0,0.25],K.stone,dirW(mid[0],0,mid[1]));}
      quad(Wl,at(cn[0],yP),at(cn[1],yP),at(cn[2],yP),at(cn[3],yP),[-pa/1.2,-pb/1.2],[pa/1.2,-pb/1.2],[pa/1.2,pb/1.2],[-pa/1.2,pb/1.2],K.pave,up);}
    // 굴뚝형 돌탑(한쪽 끝, 지붕을 뚫고 올라감) + 작은 기와 갓
    {const ts=Lh/2+1.9,tt=Wh/2-3.2;const w=W(cs+ts,ct+tt);const yb=yT-0.2,yt=yG+0.8;
      box(Wl,[w[0],yb,w[1]],3.2,yt-yb,3.2,K.tower,[1.1/UVS*2.4,1/UVS*2.4],ang);
      if(!far){const hw=2.4,yc=yt;const c4=[[-hw,-hw],[hw,-hw],[hw,hw],[-hw,hw]].map(([i,j])=>at([ts+i,tt+j],yc));const apex=at([ts,tt],yc+1.5);
        for(let i=0;i<4;i++){const a=c4[i],c=c4[(i+1)%4];const m=[(a[0]+c[0])/2-apex[0],0.8,(a[2]+c[2])/2-apex[2]];tri(R,a,c,apex,[0,0],[2*hw/UVS,0],[hw/UVS,0.7],K.roof,m);
          quad(Wl,a,c,[c[0],c[1]-0.3,c[2]],[a[0],a[1]-0.3,a[2]],PLAIN,PLAIN,PLAIN,PLAIN,K.fascia,[m[0],0,m[2]]);}
        quad(Wl,c4[0].map((v,k)=>k===1?v-0.3:v),c4[1].map((v,k)=>k===1?v-0.3:v),c4[2].map((v,k)=>k===1?v-0.3:v),c4[3].map((v,k)=>k===1?v-0.3:v),PLAIN,PLAIN,PLAIN,PLAIN,K.soffit,down);}}

    // 기단: 외곽선 따라 전돌 벽(땅에 묻히게 아래로), 판석 테라스 바닥
    const p=P0;const n=p.length;let areaS=0;for(let i=0;i<n;i++){const a=p[i],c=p[(i+1)%n];areaS+=a[0]*c[1]-c[0]*a[1];}
    const edges=[];
    for(let i=0;i<n;i++){const a=p[i],c=p[(i+1)%n];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.05)continue;
      let nx=dz/L,nz=-dx/L;const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;if(pip(mx+nx*0.3,mz+nz*0.3,p)){nx=-nx;nz=-nz;}
      const mL=toL(mx,mz);const fd=(mL[0]-sc)*dL[0]+(mL[1]-tc)*dL[1];// 입구 쪽이면 +
      const atDoor=door&&Math.hypot(mx-door.cx,mz-door.cz)<.01;
      edges.push({a,c,L,nx,nz,dx:dx/L,dz:dz/L,front:fd>0&&!atDoor,atDoor});}
    let uRun=0;
    for(const e of edges){if(!far)yield;const ns=Math.max(1,Math.ceil(e.L/(far?40:6)));const hn=[e.nx,0,e.nz];
      for(let k=0;k<ns;k++){const f0=k/ns,f1=(k+1)/ns;const x0=e.a[0]+(e.c[0]-e.a[0])*f0,z0=e.a[1]+(e.c[1]-e.a[1])*f0,x1=e.a[0]+(e.c[0]-e.a[0])*f1,z1=e.a[1]+(e.c[1]-e.a[1])*f1;
        const g0=hAt(x0+e.nx*0.8,z0+e.nz*0.8),g1=hAt(x1+e.nx*0.8,z1+e.nz*0.8),gm=hAt((x0+x1)/2+e.nx*0.8,(z0+z1)/2+e.nz*0.8);
        const yb0=Math.min(g0,gm)-0.7,yb1=Math.min(g1,gm)-0.7;const top=e.front&&!far?yT+1.25:yT+0.35;
        const u0=(uRun+e.L*f0)/UVS,u1=(uRun+e.L*f1)/UVS;
        quad(Wl,[x0,yb0,z0],[x1,yb1,z1],[x1,top,z1],[x0,top,z0],[u0,yb0/UVS],[u1,yb1/UVS],[u1,top/UVS],[u0,top/UVS],e.front?K.brickDark:K.brick,hn);
        // 작은 창 띠(기단 안 층): 땅 위로 충분히 높을 때만
        if(!far&&!e.atDoor&&e.L>9){const wy0=yT-2.9,wy1=yT-1.5;const gmax=Math.max(g0,g1);if(wy0>gmax+0.6){const segL=e.L/ns;const nw=Math.max(1,Math.floor(segL/3.2));
          for(let j=0;j<nw;j++){const c0=(j+0.5)/nw-0.5*(1.3/segL),c1=(j+0.5)/nw+0.5*(1.3/segL);const xa=x0+(x1-x0)*c0+e.nx*0.03,za=z0+(z1-z0)*c0+e.nz*0.03,xb=x0+(x1-x0)*c1+e.nx*0.03,zb=z0+(z1-z0)*c1+e.nz*0.03;
            quad(Gl,[xa,wy0,za],[xb,wy0,zb],[xb,wy1,zb],[xa,wy1,za],[0.27,0.05],[0.47,0.05],[0.47,0.72],[0.27,0.72],[0.85,0.88,0.9],hn);}}}}
      uRun+=e.L;}
    // 테라스 바닥(판석: 1.2×0.6m, 건물 축에 맞춤)
    {const v2=p.map(q=>new T.Vector2(q[0],q[1]));const tris=T.ShapeUtils.triangulateShape(v2,[]);
      const uvp=q=>{const l=toL(q[0],q[1]);return [l[0]/(UVS/2),l[1]/(UVS/4)];};
      for(const [i,j,k] of tris){const a=p[i],c=p[j],d=p[k];tri(Wl,[a[0],yT,a[1]],[c[0],yT,c[1]],[d[0],yT,d[1]],uvp(a),uvp(c),uvp(d),K.pave,up);}}
    if(!far){
      // 가장자리: 입구 쪽은 기와 얹은 전돌 담(안쪽 면 + 기와 갓), 나머지는 흰 금속 난간
      for(const e of edges){if(!far)yield;const hn=[e.nx,0,e.nz],hi=[-e.nx,0,-e.nz];const ix=-e.nx*0.45,iz=-e.nz*0.45;
        const A=[e.a[0],e.a[1]],C=[e.c[0],e.c[1]];
        if(e.front){const top=yT+1.25;
          quad(Wl,[A[0]+ix,yT,A[1]+iz],[C[0]+ix,yT,C[1]+iz],[C[0]+ix,top,C[1]+iz],[A[0]+ix,top,A[1]+iz],[0,yT/UVS],[e.L/UVS,yT/UVS],[e.L/UVS,top/UVS],[0,top/UVS],K.brickDark,hi);
          // 기와 갓(양쪽으로 흘러내리는 작은 지붕)
          const o=0.55,yr=top+0.42,ye=top-0.05;const ox=e.nx*o,oz=e.nz*o;const mx=ix/2,mz=iz/2;
          const r1=[A[0]+mx,yr,A[1]+mz],r2=[C[0]+mx,yr,C[1]+mz];
          quad(R,[A[0]+ox,ye,A[1]+oz],[C[0]+ox,ye,C[1]+oz],r2,r1,[0,0],[e.L/UVS,0],[e.L/UVS,0.3],[0,0.3],K.roof,[e.nx,1.2,e.nz]);
          quad(R,[A[0]+ix-ox,ye,A[1]+iz-oz],[C[0]+ix-ox,ye,C[1]+iz-oz],r2,r1,[0,0],[e.L/UVS,0],[e.L/UVS,0.3],[0,0.3],K.roof,[-e.nx,1.2,-e.nz]);
          quad(Wl,[A[0]+ox,ye,A[1]+oz],[C[0]+ox,ye,C[1]+oz],[C[0]+ox,ye-0.14,C[1]+oz],[A[0]+ox,ye-0.14,A[1]+oz],PLAIN,PLAIN,PLAIN,PLAIN,K.fasciaDark,hn);
          quad(R,[A[0]+mx-e.dx*0.05,yr-0.02,A[1]+mz-e.dz*0.05],[C[0]+mx+e.dx*0.05,yr-0.02,C[1]+mz+e.dz*0.05],[C[0]+mx+e.dx*0.05,yr+0.16,C[1]+mz+e.dz*0.05],[A[0]+mx-e.dx*0.05,yr+0.16,A[1]+mz-e.dz*0.05],[0,0],[e.L/UVS,0],[e.L/UVS,0.06],[0,0.06],K.ridge,hn);
        }else{// 흰 금속 난간: 위 손잡이, 가운데 가로대, 살
          const ry0=yT+0.35,ry1=yT+1.15;const ins=0.25;const px=-e.nx*ins,pz=-e.nz*ins;
          for(const [yy,hh] of [[ry1,0.07],[yT+0.72,0.035]]){quad(Wl,[A[0]+px,yy-hh,A[1]+pz],[C[0]+px,yy-hh,C[1]+pz],[C[0]+px,yy+hh,C[1]+pz],[A[0]+px,yy+hh,A[1]+pz],PLAIN,PLAIN,PLAIN,PLAIN,K.rail,hn);
            quad(Wl,[A[0]+px,yy+hh,A[1]+pz],[C[0]+px,yy+hh,C[1]+pz],[C[0]+px-e.nx*0.06,yy+hh,C[1]+pz-e.nz*0.06],[A[0]+px-e.nx*0.06,yy+hh,A[1]+pz-e.nz*0.06],PLAIN,PLAIN,PLAIN,PLAIN,K.rail,up);}
          const step=tierLow?3:1.5;const np=Math.max(1,Math.round(e.L/step));
          for(let j=0;j<=np;j++){const f=j/np;const x=A[0]+(C[0]-A[0])*f+px,z=A[1]+(C[1]-A[1])*f+pz;const w=0.03;
            quad(Wl,[x-e.dx*w,ry0,z-e.dz*w],[x+e.dx*w,ry0,z+e.dz*w],[x+e.dx*w,ry1,z+e.dz*w],[x-e.dx*w,ry1,z-e.dz*w],PLAIN,PLAIN,PLAIN,PLAIN,K.rail,hn);
            quad(Wl,[x-e.dx*w,ry0,z-e.dz*w],[x+e.dx*w,ry0,z+e.dz*w],[x+e.dx*w,ry1,z+e.dz*w],[x-e.dx*w,ry1,z-e.dz*w],PLAIN,PLAIN,PLAIN,PLAIN,K.rail,hi);}}}
      // 앞 테라스의 도드라진 단 + 천창(사진 1의 유리 천창), 설비 상자
      {const fs=cs+dL[0]*(Lh/2*Math.abs(dL[0])+Wh/2*Math.abs(dL[1])+6.5),ft=ct+dL[1]*(Lh/2*Math.abs(dL[0])+Wh/2*Math.abs(dL[1])+6.5);
        const lw=Math.abs(dL[0])>Math.abs(dL[1])?[7,Lh*0.32]:[Lh*0.32,7];// [s 반폭, t 반폭]
        const ok=[[-1,-1],[1,-1],[1,1],[-1,1]].every(([i,j])=>inside(fs+i*(lw[0]+1),ft+j*(lw[1]+1)));
        if(ok){const yb=yT,yt=yT+2.1;const cn=[[-lw[0],-lw[1]],[lw[0],-lw[1]],[lw[0],lw[1]],[-lw[0],lw[1]]].map(([i,j])=>[fs-cs+i,ft-ct+j]);
          for(let i=0;i<4;i++){const a=cn[i],c=cn[(i+1)%4];const m=[(a[0]+c[0])/2-(fs-cs),(a[1]+c[1])/2-(ft-ct)];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);
            quad(Wl,at(a,yb),at(c,yb),at(c,yt),at(a,yt),[0,0],[L/UVS,0],[L/UVS,(yt-yb)/UVS],[0,(yt-yb)/UVS],K.stoneW,dirW(m[0],0,m[1]));}
          quad(Wl,at(cn[0],yt),at(cn[1],yt),at(cn[2],yt),at(cn[3],yt),[0,0],[lw[0]/0.6,0],[lw[0]/0.6,lw[1]/0.3],[0,lw[1]/0.3],K.pave,up);
          // 천창: 낮은 유리 상자 두 개
          for(const k of [-0.45,0.45]){const ss=Math.abs(dL[0])>Math.abs(dL[1])?0:k*lw[0]*1.2,tt=Math.abs(dL[0])>Math.abs(dL[1])?k*lw[1]*1.2:0;
            box(Gl,at([fs-cs+ss,ft-ct+tt],yt),Math.abs(dL[0])>Math.abs(dL[1])?4:5.5,0.7,Math.abs(dL[0])>Math.abs(dL[1])?5.5:4,[0.9,0.95,1],[0.27,0.4],ang,[0.27,0.05,0.47,0.72]);}}
        for(let j=0;j<3;j++){for(let k=0;k<20;k++){const ss=s0+4+rnd()*(spanS-8),tt=q0+4+rnd()*(spanT-8);if(!inside(ss,tt)||!inside(ss+3,tt+3)||!inside(ss-3,tt-3))continue;
            if(Math.abs(ss-cs)<Lh/2+5&&Math.abs(tt-ct)<Wh/2+5)continue;const w=W(ss,tt);box(Wl,[w[0],yT,w[1]],1.6+rnd(),1.1,1.2+rnd()*0.6,K.metal,[0.2,0.2],ang);break;}}}
      // 테라스 화단(경사 화단): 열주 받침 앞뒤 길게, 둥근 관목
      for(const sg of [1,-1]){const tt=sg*(Wh/2+3.6);if(!inside(cs,ct+tt+1.4*sg))continue;const L=Lh*0.7;
        const a0=[-L/2,tt-0.8],a1=[L/2,tt-0.8],a2=[L/2,tt+0.8],a3=[-L/2,tt+0.8];
        const hn=dirW(0,0,sg);quad(Wl,at(sg>0?a2:a0,yT),at(sg>0?a3:a1,yT),at(sg>0?a3:a1,yT+0.45),at(sg>0?a2:a0,yT+0.45),PLAIN,PLAIN,PLAIN,PLAIN,K.stoneW,hn);
        quad(Wl,at(a0,yT+(sg>0?0.45:1.0)),at(a1,yT+(sg>0?0.45:1.0)),at(a2,yT+(sg>0?1.0:0.45)),at(a3,yT+(sg>0?1.0:0.45)),PLAIN,PLAIN,PLAIN,PLAIN,K.shrub,up);
        const nb=tierLow?3:6;for(let j=0;j<nb;j++){const ss=-L/2+L*(j+0.5)/nb;const w=W(cs+ss,ct+tt);const r=0.7+rnd()*0.4;
          const m=new T.Matrix4().compose(new T.Vector3(w[0],yT+0.8+r*0.5,w[1]),new T.Quaternion(),new T.Vector3(r,r*0.8,r));addGeo(Wl,ICO,m,K.juniper,PLAIN);}}
    }
    return {R,Wl,Gl,Tx,edges};
  }
  // 상자(아래 가운데 기준), uvS = [u,v] 배율, rotY 는 xz 회전(지역 축 각도)
  function box(A,base,sx,sy,sz,k,uvS,rot,uvRect){const r=rot||0;const ca=Math.cos(r),sa=Math.sin(r);
    // 지역 s 축(ca,sa), t 축(sa,-ca)
    const P=(i,j,y)=>[base[0]+i*sx/2*ca+j*sz/2*sa,base[1]+y,base[2]+i*sx/2*sa-j*sz/2*ca];
    const faces=[[[-1,-1],[1,-1],sx,[0,-1]],[[1,-1],[1,1],sz,[1,0]],[[1,1],[-1,1],sx,[0,1]],[[-1,1],[-1,-1],sz,[-1,0]]];
    for(const [a,c,L,nn] of faces){const hn=[nn[0]*ca+nn[1]*sa,0,nn[0]*sa-nn[1]*ca];
      const uv=uvRect?[[uvRect[0],uvRect[1]],[uvRect[2],uvRect[1]],[uvRect[2],uvRect[3]],[uvRect[0],uvRect[3]]]:[[0,0],[L*(uvS?uvS[0]:1)/2.4,0],[L*(uvS?uvS[0]:1)/2.4,sy*(uvS?uvS[1]:1)/2.4],[0,sy*(uvS?uvS[1]:1)/2.4]];
      quad(A,P(a[0],a[1],0),P(c[0],c[1],0),P(c[0],c[1],sy),P(a[0],a[1],sy),uv[0],uv[1],uv[2],uv[3],k,hn);}
    const tuv=uvRect?[[uvRect[0],uvRect[1]],[uvRect[2],uvRect[1]],[uvRect[2],uvRect[3]],[uvRect[0],uvRect[3]]]:[PLAIN,PLAIN,PLAIN,PLAIN];
    quad(A,P(-1,-1,sy),P(1,-1,sy),P(1,1,sy),P(-1,1,sy),tuv[0],tuv[1],tuv[2],tuv[3],k,[0,1,0]);}
  const ICO=new T.IcosahedronGeometry(1,tierLow?0:1);ICO.computeVertexNormals();

  /* 재질: MeshStandard, 환경맵은 Render.envMap(있으면) */
  const env=()=>(window.Render&&Render.envMap)||null;
  const [gT,gE]=glassTex();
  const M={
    roof:new T.MeshStandardMaterial({map:tileTex(),vertexColors:true,roughness:0.72,metalness:0.08,envMap:env(),envMapIntensity:0.6}),
    wall:new T.MeshStandardMaterial({map:wallTex(),vertexColors:true,roughness:0.88,metalness:0,envMap:env(),envMapIntensity:0.35}),
    glass:new T.MeshStandardMaterial({map:gT,vertexColors:true,roughness:0.18,metalness:0.25,envMap:env(),envMapIntensity:1,emissive:0xffd08a,emissiveMap:gE,emissiveIntensity:0}),
    text:new T.MeshStandardMaterial({map:textTex(),roughness:0.55,metalness:0.35,alphaTest:0.45,envMap:env(),envMapIntensity:0.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})};
  window.NightLights&&NightLights.patch(M.glass,{cells:[4,1],base:0.75});// 밤 창 공통 조절(night-lights.js)
  const grp=new T.Group();grp.name="kyujanggak";
  const mkMesh=(A,m,cast)=>{if(!A.p.length)return null;const me=new T.Mesh(toGeo(A),m);me.castShadow=!!cast;me.receiveShadow=true;me.matrixAutoUpdate=false;me.updateMatrix();return me;};
  const near=new T.Group();near.visible=false;
  function* createDetail(){
    const G0=yield* build(false);
  // The shared entrance faces the walkway across the forecourt.
  let ent=G0.edges.find(e=>e.atDoor);
  if(!ent&&dn){let bd=1e9;for(const e of G0.edges){if(e.L<8)continue;const d=segD(dn[0],dn[1],e.a,e.c);if(d<bd){bd=d;ent=e;}}}
  yield;
  const roadSegs=[];for(const r of (G.D&&G.D.r)||[]){if(!r.p)continue;for(let i=0;i+1<r.p.length;i++){const a=r.p[i],c=r.p[i+1];if(Math.min(a[0],c[0])>b.bb[2]+60||Math.max(a[0],c[0])<b.bb[0]-60||Math.min(a[1],c[1])>b.bb[3]+60||Math.max(a[1],c[1])<b.bb[1]-60)continue;roadSegs.push([a,c,r.t]);}}
  const nearRoad=(x,z,m)=>roadSegs.some(([a,c,t])=>segD(x,z,a,c)<m+(/footway|path|steps|pedestrian/.test(t||"")?1.2:4));
  const freeAt=(x,z,m)=>!nearRoad(x,z,m)&&!pip(x,z,P0)&&!(G.buildingAt&&G.buildingAt(x,z,1.5));
  if(ent){const e=ent;const {R,Wl,Gl,Tx}=G0;const hn=[e.nx,0,e.nz];const cw=Math.min(e.L-2,26);const mt=0.5;const mx=e.a[0]+(e.c[0]-e.a[0])*mt,mz=e.a[1]+(e.c[1]-e.a[1])*mt;
    const basis=door||e;
    const P=(along,out,y)=>[mx+basis.dx*along+e.nx*out,y,mz+basis.dz*along+e.nz*out];
    const finish=window.Roads?.groundHeight||hAt;
    const level=(u,v)=>{const [x,,z]=P(u,v,0);return finish(x,z);};
    // Keep the slab over the doors thin. Size the transom from the local
    // grade, not from the uphill terrace above the exhibition hall.
    const ground=level(0,.25),lower=ground-.4,span=cw/2,depth=2.82;
    const head=Math.max(ground+2.76,Math.min(ground+3.18,yT-.73));
    const sill=ground+2.28,band=head+.62;
    const metal=col("#899399"),silver=col("#bdc6c7"),shadow=col("#35393c");
    function frame(a,b,v0,v1,lo,hi,paint){
      box2(Wl,P,a,b,v0,v1,lo,hi,paint);
    }
    function pane(a,b,lo,hi,v,tint){
      // Sample the inside of a single pane. The mullions and push bars
      // are physical and stay in place as the viewing angle changes.
      quad(Gl,P(a,v,lo),P(b,v,lo),P(b,v,hi),P(a,v,hi),
        [.058,.085],[.194,.085],[.194,.905],[.058,.905],tint,hn);
    }
    for(let k=-4;k<4;k++){
      const a=k*span/4,b=(k+1)*span/4;
      const leaf=k>=-2&&k<2;
      pane(a,b,lower,sill,leaf?.125:.083,leaf?[.28,.48,.40]:[.19,.32,.29]);
      pane(a,b,sill,head,.086,[.24,.37,.34]);
      if(leaf){
        const x=(k%2===0?b-.13:a+.13);
        frame(x-.025,x+.025,.144,.238,ground+.79,ground+1.35,silver);
        frame(a+.04,b-.04,.145,.171,ground+.94,ground+.983,K.metal);
        frame(a,b,.11,.155,ground-.28,ground+.11,metal);
      }
    }
    for(let k=-4;k<=4;k++){
      const a=k*span/4;
      frame(a-.031,a+.031,.05,.152,lower,head,silver);
    }
    frame(-span,span,.069,.171,sill-.038,sill+.055,metal);
    frame(-span-.08,span+.08,.02,.15,head-.082,head,K.fasciaDark);
    // A glazed corner, silver reveal and two rolled edges below the title.
    const full=span+.26;
    frame(-full,full,0,depth,head,band,K.stoneW);
    frame(-full-.035,full+.035,0,depth+.054,band,band+.078,K.metal);
    frame(-full,full,depth-.09,depth+.028,head-.09,head,K.panel);
    frame(-full,full,depth-.07,depth+.036,head-.022,head+.02,silver);
    frame(-full,full,depth-.06,depth+.012,band-.04,band,metal);
    for(const sign of [-1,1]){
      const a=sign*(span+.087),bottom=level(a,depth-.21);
      frame(a-.078,a+.078,depth-.31,depth-.11,bottom-.16,head,metal);
      frame(a-.078,a+.078,depth-.118,depth-.093,bottom-.16,head,silver);
    }
    const rs=basis.dx*e.nz-basis.dz*e.nx>0,ua=rs?0:1,ub=1-ua;
    const lw=2.68,lh=.462,ly=head+.066,F=depth+.038;
    quad(Tx,P(-lw/2,F,ly),P(lw/2,F,ly),P(lw/2,F,ly+lh),P(-lw/2,F,ly+lh),
      [ua,.03],[ub,.03],[ub,.47],[ua,.47],K.metal,hn);
    // The stone directly under the canopy belongs to the entry, even
    // before the optional surrounding path surfaces arrive. Follow the
    // local grade, a few millimetres above the plaza's 10 mm finish.
    const threshold=(a,j)=>{
      const u=(a/16*2-1)*full,v=.029+(depth+.462)*j/7;
      return P(u,v,level(u,v)+.023);
    };
    const edgeStone=col("#a7a7a4"),slabs=[col("#cbc9c1"),col("#c8c6c2"),col("#c5c4be")];
    for(let j=0;j<7;j++)for(let i=0;i<16;i++){
      const k=j===6||i===0||i===15?edgeStone:slabs[(i+2*j)%3];
      quad(Wl,threshold(i,j),threshold(i+1,j),threshold(i+1,j+1),threshold(i,j+1),
        PLAIN,PLAIN,PLAIN,PLAIN,k,[0,1,0]);
    }
    // Handrail along the left return. Keep the approach from the eastern
    // end of 727 and the stone path through the centre free of uprights.
    const rail=.54,cap=level(3.59,rail)+.932;
    for(const x of [2.58,3.68,4.78]){
      frame(x-.026,x+.026,rail-.026,rail+.026,level(x,rail)-.12,cap,silver);
    }
    for(const h of [cap,cap-.36])frame(2.55,4.81,rail-.027,rail+.027,h-.021,h+.021,silver);
    frame(-span-.04,-span+.12,.156,.19,sill-.3,sill+.042,shadow);
    frame(-span-.032,-span+.112,.19,.198,sill-.12,sill-.02,col("#90281e"));
    API.stats.door=[mx,mz];API.stats.head=+(head-ground).toFixed(3);
    // Four slatted planters by the walkway.
    for(const [i,x] of [-89.2,-84.6,-80.0,-75.4].entries()){
      const z=-70.4-(x+89.2)*.13,ground=finish(x,z);
      const place=(u,v,y)=>[x+u*.992+v*.129,y,z-u*.129+v*.992];
      box2(Wl,place,-.46,.46,-.46,.46,ground-.04,ground+.67,K.trunk);
      for(const h of [.15,.31,.47,.63])box2(Wl,place,-.475,.475,-.475,.475,ground+h,ground+h+.035,K.soil);
      box2(Wl,place,-.42,.42,-.42,.42,ground+.67,ground+.69,K.soil);
      for(let j=0;j<3;j++){
        const pos=place((j-1)*.19,.08*(j%2),ground+.80);
        const transform=new T.Matrix4().compose(new T.Vector3(...pos),new T.Quaternion(),new T.Vector3(.25,.22,.26));
        addGeo(Wl,ICO,transform,i===0?K.juniper:j===1?col("#d2a533"):K.shrub,PLAIN);
      }
    }
    API.stats.forecourtPlanters=4;
    // 표지석: 입구 옆 바깥, 길에서 비켜 놓는다
    let rp=null;for(const [al,ou] of [[-(cw/2+5),7],[cw/2+5,7],[-(cw/2+4),11],[cw/2+4,11],[-(cw/2+8),5],[cw/2+8,5],[-(cw/2+3),4.5]]){const q=P(al,ou,0);if(freeAt(q[0],q[2],2.5)){rp=[q[0],q[2]];break;}}
    if(rp){const ry=Math.atan2(e.nx,e.nz);const gy=hAt(rp[0],rp[1]);const rg=new T.IcosahedronGeometry(1,tierLow?1:2);const pa=rg.attributes.position;
      for(let i=0;i<pa.count;i++){let x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);const nz_=z>0.35?0.35:1;const k=1+((Math.sin(x*5.1+y*3.3)+Math.sin(z*4.7-x*2.1))*0.06)*nz_;x*=k;y*=k;z*=k;if(z>0.55)z=0.55+(z-0.55)*0.3;if(y<-0.6)y=-0.6;pa.setXYZ(i,x,y,z);}
      const m=new T.Matrix4().compose(new T.Vector3(rp[0],gy+0.25,rp[1]),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),new T.Vector3(2.7,1.15,1.05));
      rg.computeVertexNormals();addGeo(Wl,rg,m,(v,i)=>{const t=0.9+((i*7)%11)/50;return [K.rock[0]*t,K.rock[1]*t,K.rock[2]*t];},PLAIN);rg.dispose();
      const fz=0.8;const tw=3.6,th=1.05;const fx=Math.sin(ry),fzv=Math.cos(ry),rx=Math.cos(ry),rz=-Math.sin(ry);
      const cx=rp[0]+fx*fz,cz=rp[1]+fzv*fz,cy=gy+0.25+0.2;
      quad(Tx,[cx-rx*tw/2,cy-th/2,cz-rz*tw/2],[cx+rx*tw/2,cy-th/2,cz+rz*tw/2],[cx+rx*tw/2,cy+th/2,cz+rz*tw/2],[cx-rx*tw/2,cy+th/2,cz-rz*tw/2],[0,0.53],[1,0.53],[1,0.97],[0,0.97],[1,1,1],[fx,0,fzv]);
      API.stats.stone=[+rp[0].toFixed(1),+rp[1].toFixed(1)];}
    // A light rail rims the terrace directly over the glass span.
    const coping=band+.078;
    for(let i=0;i<=8;i++){
      const u=(2*i/8-1)*(full-.032);
      frame(u-.021,u+.021,.35,.392,coping,coping+.984,silver);
    }
    for(const h of [.916,.617,.312])frame(-full,full,.349,.393,coping+h,coping+h+.04,silver);
    API.stats.entrance=true;}
  function box2(A,P,a0,a1,o0,o1,y0,y1,k){const c=[P(a0,o0,0),P(a1,o0,0),P(a1,o1,0),P(a0,o1,0)];const cx=(c[0][0]+c[2][0])/2,cz=(c[0][2]+c[2][2])/2;
    for(let i=0;i<4;i++){const a=c[i],d=c[(i+1)%4];const hn=[(a[0]+d[0])/2-cx,0,(a[2]+d[2])/2-cz];quad(A,[a[0],y0,a[2]],[d[0],y0,d[2]],[d[0],y1,d[2]],[a[0],y1,a[2]],PLAIN,PLAIN,PLAIN,PLAIN,k,hn);}
    quad(A,[c[0][0],y1,c[0][2]],[c[1][0],y1,c[1][2]],[c[2][0],y1,c[2][2]],[c[3][0],y1,c[3][2]],PLAIN,PLAIN,PLAIN,PLAIN,k,[0,1,0]);
    quad(A,[c[0][0],y0,c[0][2]],[c[1][0],y0,c[1][2]],[c[2][0],y0,c[2][2]],[c[3][0],y0,c[3][2]],PLAIN,PLAIN,PLAIN,PLAIN,k,[0,-1,0]);}
  // Stone paths and entrances keep their original clearance from the pines.
  yield;
  const pines=[];
  const quota=tierLow?4:12;
  for(let k=0;k<160&&pines.length<quota;k++){
    const e=G0.edges[Math.floor(rnd()*G0.edges.length)];
    if(ent&&e===ent&&rnd()<.7)continue;
    const f=rnd(),o=4+rnd()*6,x=e.a[0]+(e.c[0]-e.a[0])*f+e.nx*o,z=e.a[1]+(e.c[1]-e.a[1])*f+e.nz*o;
    if(!API.inForecourt(x,z)&&freeAt(x,z,2)&&pines.every(t=>Math.hypot(t.x-x,t.z-z)>3))pines.push({x,y:hAt(x,z)-.3,z,height:7+rnd()*4,width:5+rnd()});
  }
  API.stats.trees=pines.length;
  const meshes=[mkMesh(G0.R,M.roof,true),mkMesh(G0.Wl,M.wall,true),mkMesh(G0.Gl,M.glass,false),mkMesh(G0.Tx,M.text,false)].filter(Boolean);meshes.forEach(m=>near.add(m));
  yield;
  const grove=WoodlandTrees.instances("pine",pines);grove.castShadow=!tierLow;grove.receiveShadow=true;
  near.add(grove);
  // 열주: 굵은 원기둥 InstancedMesh 1개(벽 재질 공유)
  const colPos=[];{const a=Lh/2-1.1,c=Wh/2-1.1;const ns=7,nt=4;
    for(let i=0;i<ns;i++){const s=-a+2*a*i/(ns-1);colPos.push([s,-c],[s,c]);}for(let j=1;j<nt-1;j++){const t=-c+2*c*j/(nt-1);colPos.push([-a,t],[a,t]);}}
  const cg=new T.CylinderGeometry(0.68,0.68,1,tierLow?10:18,1,true);cg.translate(0,0.5,0);
  {const uv=cg.attributes.uv,rgb=new T.BufferAttribute(new Float32Array(uv.count*3),3);
    for(let i=0;i<uv.count;i++){rgb.setXYZ(i,K.core[0],K.core[1],K.core[2]);uv.setXY(i,PLAIN[0],PLAIN[1]);}
    cg.setAttribute("color",rgb);}
  const cols=new T.InstancedMesh(cg,M.wall,colPos.length);{const m=new T.Matrix4();colPos.forEach(([s,t],i)=>{const w=W(cs+s,ct+t);m.compose(new T.Vector3(w[0],yP,w[1]),new T.Quaternion(),new T.Vector3(1,y2-0.5-yP,1));cols.setMatrixAt(i,m);});}
  cols.castShadow=true;cols.receiveShadow=true;cols.computeBoundingSphere&&cols.computeBoundingSphere();near.add(cols);
  API.stats.columns=colPos.length;
  API.stats.draws.near=near.children.length;
  let triangles=0;
  near.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);});
  API.stats.tris=triangles;
  }
  // 먼 거리용(그리기 호출 3)
  const G1=build(true).next().value;const farG=new T.Group();[mkMesh(G1.R,M.roof,false),mkMesh(G1.Wl,M.wall,false),mkMesh(G1.Gl,M.glass,false)].filter(Boolean).forEach(m=>farG.add(m));
  farG.visible=false;grp.add(near,farG);G.scene.add(grp);

  // 원래 돌출 상자는 안 보이게(클릭, 카드, 부수기 판정은 그대로)
  const HIDE=new T.MeshBasicMaterial({visible:false});b.mesh.material=HIDE;b.mesh.castShadow=false;
  if(b.labelS)b.labelS.position.y=Math.max(b.labelS.position.y,yG+5);

  // 거리 LOD, 밤 불빛, 환경맵 따라가기 (0.3초마다)
  const NEAR=MOBILE||tierLow?200:340,FAR=1500;const cam=G.camera;let detailReady=false,job;
  const distance=()=>Math.hypot(W(cs,ct)[0]-cam.position.x,W(cs,ct)[1]-cam.position.z);
  const eligible=()=>!b.ch&&!b.collapsed&&distance()<NEAR;
  function step(deadline){
    job??=createDetail();
    do{if(job.next().done){job=null;detailReady=true;tick();return true;}}while(performance.now()<deadline);
    return false;
  }
  function tick(){try{
    const cp=cam.position;const w=W(cs,ct);const d=Math.hypot(w[0]-cp.x,w[1]-cp.z);
    const gone=!!(b.collapsed||b.ch);const want=gone||d>FAR?"none":d<NEAR?"near":"far";
    near.visible=want==="near"&&detailReady;farG.visible=want!=="none"&&!near.visible;
    if(want==="near"&&!detailReady&&!window.BuildQueue?.slices)step(Infinity);
    const re=env();for(const k in M){const m=M[k];if(m.envMap!==re){m.envMap=re;m.needsUpdate=true;}}
    const mb=G.MATS&&G.MATS.brick?G.MATS.brick[1]:null;const e=mb?mb.emissiveIntensity:0;M.glass.emissiveIntensity=e*0.9;
    const winter=document.body&&document.body.dataset.season==="winter";if(winter!==API._winter){API._winter=winter;M.roof.emissive.set(winter?"#6f767d":"#000000");}
  }catch(err){console.warn("[kyujanggak] tick",err);}}
  API.stats={...API.stats,ms:Math.round(performance.now()-t0),draws:{near:0,far:farG.children.length},tris:0,columns:0,low:tierLow,
    yTerrace:+yT.toFixed(1),ridge:+yG.toFixed(1),ground:[+gLo.toFixed(1),+gHi.toFixed(1)],center:W(cs,ct).map(v=>+v.toFixed(1))};
  window.BuildQueue?.slices?.("Kyujanggak/detail/103",step,()=>eligible()?distance():Infinity);
  setInterval(tick,300);tick();
  API.group=grp;API.ready=true;
}
(function wait(n){const G=window.__g;if(G&&G.B&&G.scene&&G.camera&&G.hAt){const f=()=>{try{run(G);}catch(e){console.warn("[kyujanggak]",e);API.ready=true;API.error=String(e);}};if(window.BuildQueue)BuildQueue.add("kyujanggak",f,{dong:"103"});else f(); /* 첫 화면 뒤 가까운 것부터(perf.js BuildQueue) */}else if(n<400)setTimeout(()=>wait(n+1),100);})(0);
})();
