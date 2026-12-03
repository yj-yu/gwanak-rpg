/* 법학도서관 (law-library.js), 72동 절차 모델, 2026-11-29 매시간 개선 8회차
   campus.json "법학도서관"(72동) 외곽선(5꼭짓점, 약 40 x 50m)을 공개 사진에 맞춰 다시 짓는다.
   - 근거:
     위키미디어 공용 'Library in Seoul National University School of Law.jpg'(EllalineSeoul, CC0, photos/law-library.jpg, 참고만):
       유리 지붕 아트리움 안에 옛 도서관 정면이 그대로 서 있다. 화강석 마름돌 벽, 2개 층 창(청록 유리, 짙은 틀, 돌 창대),
       가운데 유리문과 작은 삼각 박공, 그 앞 2개 층 높이 화강석 기둥 4개, 붉은 한자 현판이 붙은 엔타블러처,
       돋을새김 박공(가운데 저울 든 정의의 여신, 월계 다발, 왼쪽 'MDCCCXCV', 오른쪽 'MCM...'), 낮은 단과 계단.
       아트리움 옆벽은 은회색 금속 패널과 위층 발코니 난간, 천장은 흰 판과 유리 띠가 번갈아 드는 천창.
     zone-humsoc.js 메모(나무위키 시설 목록 사진, 참고만): 바깥은 청록 유리 커튼월, 5개 층.
   - 해석(추정): 아트리움을 입구(b.door) 쪽 긴 변 가운데에 폭 15m, 깊이 10m, 건물 높이 그대로 둔다. 앞면은 맑은 유리라
     밖에서 옛 정면과 기둥이 비친다. 바깥 커튼월은 1.5m 칸, 4m 층, 층마다 금속 띠 선반. 1층 바닥은 아트리움 앞 지면.
     현판 글자는 사진에서 다 읽지 못해 '法學圖書館' 다섯 자만 오른쪽부터 쓴다. 바깥 재료와 층수는 사진 한 장 근거라 추정.
   - 충돌, 길찾기, 건물 카드, 내부 진입: b.p, b.door 그대로. b.mesh 의 지오메트리, 재질만 바꿈(클릭, 부수기 유지).
   - 그리기 호출: 본체(커튼월과 금속, 화강석, 맑은 유리) 3 + 아트리움 안(아틀라스, 커튼월) 2 = 5.
     아트리움 안은 시야 거리(데스크톱 700m, 휴대폰 450m) 밖에서만 숨기고, 그때는 앞 유리를 불투명하게 바꿔 구멍이 안 보이게 한다.
   - 텍스처는 모두 캔버스(내려받는 파일 없음). 커튼월 256x256, 화강석 256², 아트리움 아틀라스 1024x512(휴대폰 512x256).
   - ?lawlib=0 이면 아무것도 안 한다(zone-humsoc.js 가 예전처럼 짓는다).
   API: window.LawLib = { ready, off, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.LawLib={ready:false,off:QS.get("lawlib")==="0",stats:{}};
if(API.off)return;
const DONG="72";
const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=72;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const NF=6,FH=3.78,PAR=1.2,BAY=3.0,TS=4.8;// 층수, 층고, 파라펫, 커튼월 텍스처 한 장(2칸), 화강석 타일
const AW=15,AD0=10,FAC=9.6;// 아트리움 폭, 깊이, 옛 정면 높이
// 아틀라스 구역 [u0,v0,u1,v1]
const R_FAC=[0,0,0.5,1],R_PED=[0.5,0.5,1,1],R_PLQ=[0.5,0.25,0.75,0.5],R_SKY=[0.75,0.25,1,0.5],R_GRN=[0.52,0.02,0.98,0.23];
const M_UV=[0.25,0.011,0.75,0.055];// 커튼월 텍스처의 금속 띠 부분(금속 부품용)

/* ───────── 지오메트리 도우미 ───────── */
const {acc:Acc,tri,quad,addFillLight}=BuildingGeometry;
const toGeo=FacadeOpening.geometry;

function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function area(p){let a=0;for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length];a+=q[0]*r[1]-r[0]*q[1];}return a/2;}

/* ───────── 캔버스 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,rep){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(rep!==false)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
/* 청록 커튼월: u 0..1 = 3m(1.5m 두 칸), v 0..1 = 한 층. 아래 7.5% 은회색 금속 띠, 위 0.86 지점 환기창 가로살.
   lit=true 는 밤 불빛 마스크(칸마다 밝기 다르게) */
function curtainTex(lit){const W=256,H=256,[c,g]=cv(W,H);sd=lit?7202:7201;const bw=W/2;
  if(lit){g.fillStyle="#000";g.fillRect(0,0,W,H);for(let k=0;k<2;k++){const t=k?0.55:0.9;g.fillStyle=`rgba(255,226,176,${t})`;g.fillRect(k*bw+5,6,bw-10,H*.925-10);}return tx(c);}
  for(let k=0;k<2;k++){const x0=k*bw;const gr=g.createLinearGradient(x0,0,x0+bw*0.6,H*.925);
    gr.addColorStop(0,k?"#79b5c0":"#88bfcd");gr.addColorStop(0.45,k?"#418893":"#478d99");gr.addColorStop(1,k?"#295560":"#2e5b65");g.fillStyle=gr;g.fillRect(x0,0,bw,H*.925);
    g.fillStyle="rgba(255,255,255,0.10)";g.beginPath();g.moveTo(x0+14,0);g.lineTo(x0+52,0);g.lineTo(x0+22,H*.925);g.lineTo(x0+4,H*.925);g.fill();
    g.fillStyle="rgba(230,240,235,0.10)";for(let i=0;i<5;i++)g.fillRect(x0+12+i*22,H*0.18,10,H*0.5);// 안쪽 블라인드 결
  }
  // 금속 띠(아래 7.5%)
  const mg=g.createLinearGradient(0,H*.925,0,H);mg.addColorStop(0,"#c9ced1");mg.addColorStop(1,"#a8aeb2");g.fillStyle=mg;g.fillRect(0,H*.925,W,H*.075);
  for(let i=0;i<300;i++){g.fillStyle=`rgba(${rnd()<0.5?60:255},${rnd()<0.5?66:255},70,0.05)`;g.fillRect(rnd()*W,H*.925+rnd()*H*.075,2,1);}
  g.fillStyle="rgba(70,78,82,0.5)";g.fillRect(0,H*.925,W,2);g.fillRect(0,H*.96,W,1);
  // 멀리언, 가로살
  g.fillStyle="#8e979c";for(let k=0;k<=2;k++){g.fillRect(k*bw-4,0,8,H*.925);}g.fillRect(0,H*.16-1,W,2);g.fillRect(0,0,W,3);
  g.fillStyle="rgba(255,255,255,0.25)";for(let k=0;k<=2;k++)g.fillRect(k*bw-4,0,2,H*.925);
  return tx(c);}
/* 밝은 회색 화강석: 1.2 x 0.6m 판, 깨알 무늬 */
function graniteTex(S){const [c,g]=cv(S);sd=7203;g.fillStyle="#bdbab4";g.fillRect(0,0,S,S);const pw=S/4,ph=S/8;
  for(let r=0;r<8;r++)for(let k=0;k<4;k++){const t=0.95+rnd()*0.08;g.fillStyle=`rgb(${200*t|0},${197*t|0},${190*t|0})`;g.fillRect(k*pw+1,r*ph+1,pw-2,ph-2);}
  for(let i=0;i<S*S/9;i++){const v=rnd()<0.5?70:250;g.fillStyle=`rgba(${v},${v},${v-4},${0.06+rnd()*0.1})`;g.fillRect(rnd()*S,rnd()*S,1.2,1.2);}
  g.fillStyle="rgba(80,78,72,0.4)";for(let r=0;r<=8;r++)g.fillRect(0,r*ph-0.5,S,1);for(let k=0;k<=4;k++)g.fillRect(k*pw-0.5,0,1,S);return tx(c);}
/* 아트리움 아틀라스(가로 2 : 세로 1)
   왼쪽 절반 = 옛 정면 벽(AW x FAC): 마름돌, 위아래 창 4개씩, 가운데 유리문과 작은 박공
   오른쪽 위 = 돋을새김 박공, 오른쪽 가운데 왼쪽 = 붉은 현판, 오른쪽 = 천창, 오른쪽 아래 = 민 화강석 */
function atlasTex(W){const H=W/2,[c,g]=cv(W,H);sd=7204;const hw=W/2;
  // ── 옛 정면 벽 ──
  const px=hw/AW,py=H/FAC;// 1m 당 화소
  g.fillStyle="#b9b8b2";g.fillRect(0,0,hw,H);
  const rowH=0.42*py;let row=0;for(let y=H;y>0;y-=rowH,row++){let x=-(row%2)*0.45*px;while(x<hw){const w=(0.7+rnd()*0.5)*px;const t=0.9+rnd()*0.14;
      g.fillStyle=`rgb(${190*t|0},${189*t|0},${183*t|0})`;g.fillRect(x+1,y-rowH+1,w-2,rowH-2);
      g.fillStyle="rgba(255,255,255,0.10)";g.fillRect(x+1,y-rowH+1,w-2,1.5);x+=w;}}
  for(let i=0;i<hw*H/14;i++){const v=rnd()<0.5?80:245;g.fillStyle=`rgba(${v},${v},${v},0.07)`;g.fillRect(rnd()*hw,rnd()*H,1,1);}
  const win=(cx,yb,w,h,top)=>{const X=cx*px,Y=H-yb*py;// yb: 아래 높이(m)
    g.fillStyle="#d2d0c8";g.fillRect(X-(w/2+0.18)*px,Y-(h+0.18)*py,(w+0.36)*px,(h+0.36)*py);// 돌 테
    g.fillStyle="#3c4446";g.fillRect(X-w/2*px,Y-h*py,w*px,h*py);
    const gg=g.createLinearGradient(0,Y-h*py,0,Y);gg.addColorStop(0,"#9fd0c4");gg.addColorStop(1,"#5c9c8f");g.fillStyle=gg;
    g.fillRect(X-w/2*px+3,Y-h*py+3,w*px-6,h*0.7*py-4);g.fillRect(X-w/2*px+3,Y-h*0.3*py+2,w*px-6,h*0.3*py-5);
    g.fillStyle="rgba(255,255,255,0.35)";g.fillRect(X-w/2*px+5,Y-h*py+5,w*px*0.25,h*0.6*py);
    g.fillStyle="#cfccc3";g.fillRect(X-(w/2+0.3)*px,Y,(w+0.6)*px,0.16*py);// 창대
    if(top){g.fillStyle="#cfccc3";g.beginPath();g.moveTo(X-(w/2+0.35)*px,Y-(h+0.2)*py);g.lineTo(X+(w/2+0.35)*px,Y-(h+0.2)*py);g.lineTo(X,Y-(h+0.75)*py);g.fill();}};
  for(const x of [1.6,5.0,10.0,13.4]){win(x,1.2,1.5,1.9,false);win(x,4.6,1.1,2.0,x<3||x>12);}
  // 가운데 문: 짙은 유리, 금속 틀, 위 작은 박공
  {const X=AW/2*px,Y=H-0.05*py,w=2.4*px,h=3.0*py;g.fillStyle="#d4d1c8";g.fillRect(X-w/2-0.25*px,Y-h-0.3*py,w+0.5*px,h+0.3*py);
    g.fillStyle="#262b2d";g.fillRect(X-w/2,Y-h,w,h);g.fillStyle="#cdb98d";g.fillRect(X-w/2+w*0.2,Y-h*0.85,w*0.25,h*0.82);g.fillStyle="#5d6467";g.fillRect(X-2,Y-h,4,h);
    g.fillStyle="#cfccc3";g.beginPath();g.moveTo(X-w/2-0.45*px,Y-h-0.3*py);g.lineTo(X+w/2+0.45*px,Y-h-0.3*py);g.lineTo(X,Y-h-1.15*py);g.fill();
    g.strokeStyle="rgba(90,86,78,0.6)";g.lineWidth=2;g.stroke();}
  // 위쪽 처마 그늘(엔타블러처 아래 천장 쪽이 어두움)
  const sh=g.createLinearGradient(0,0,0,H*0.18);sh.addColorStop(0,"rgba(40,38,34,0.35)");sh.addColorStop(1,"rgba(40,38,34,0)");g.fillStyle=sh;g.fillRect(0,0,hw,H*0.18);
  // ── 박공 돋을새김(오른쪽 위, 삼각형 안쪽만 의미 있음) ──
  {const x0=hw,y0=0,w=hw,h=H/2;g.fillStyle="#d9d1bf";g.fillRect(x0,y0,w,h);
    for(let i=0;i<w*h/10;i++){const v=rnd()<0.5?110:250;g.fillStyle=`rgba(${v},${v-8},${v-20},0.06)`;g.fillRect(x0+rnd()*w,y0+rnd()*h,1,1);}
    const relief=(f)=>{g.save();g.fillStyle="rgba(70,60,45,0.30)";g.translate(2,3);f();g.restore();g.fillStyle="#e9e2d2";f();};
    const cx=x0+w/2,base=y0+h-6;
    // 가운데 정의의 여신: 몸, 머리, 들어 올린 저울
    relief(()=>{g.beginPath();g.moveTo(cx-14,base);g.lineTo(cx-8,base-h*0.55);g.lineTo(cx+8,base-h*0.55);g.lineTo(cx+14,base);g.fill();g.beginPath();g.arc(cx,base-h*0.62,6,0,7);g.fill();
      g.fillRect(cx-26,base-h*0.66,52,3);g.fillRect(cx-1.5,base-h*0.78,3,h*0.14);g.beginPath();g.arc(cx-24,base-h*0.58,6,0,Math.PI);g.fill();g.beginPath();g.arc(cx+24,base-h*0.58,6,0,Math.PI);g.fill();});
    // 양옆 월계 다발과 기댄 인물(덩어리)
    for(const s of [-1,1]){relief(()=>{for(let k=0;k<7;k++){g.beginPath();g.ellipse(cx+s*(30+k*6),base-h*0.25-k*4,5,2.5,s*0.6,0,7);g.fill();}
        g.beginPath();g.ellipse(cx+s*w*0.24,base-h*0.16,w*0.07,h*0.09,s*-0.25,0,7);g.fill();g.beginPath();g.arc(cx+s*w*0.30,base-h*0.24,5,0,7);g.fill();
        g.beginPath();g.ellipse(cx+s*w*0.36,base-h*0.08,w*0.05,h*0.05,0,0,7);g.fill();});}
    g.fillStyle="#8c8270";g.font=`bold ${Math.round(h*0.11)}px serif`;g.textAlign="center";g.textBaseline="middle";
    g.fillText("MDCCCXCV",cx-w*0.27,base-h*0.03-h*0.08);g.fillText("MCMXCV",cx+w*0.27,base-h*0.03-h*0.08);
    g.strokeStyle="rgba(120,110,95,0.6)";g.lineWidth=2;g.beginPath();g.moveTo(x0+2,base+4);g.lineTo(cx,y0+3);g.lineTo(x0+w-2,base+4);g.stroke();}
  // ── 붉은 현판(오른쪽부터 쓴 한자) ──
  {const x0=hw,y0=H/2,w=hw/2,h=H/4;g.fillStyle="#7a2a20";g.fillRect(x0,y0,w,h);g.strokeStyle="#c9a35a";g.lineWidth=3;g.strokeRect(x0+5,y0+5,w-10,h-10);
    // 현판 면은 6.2 x 0.82m(가로 7.6 : 1)인데 구역은 2 : 1 이라 글자를 가로로 0.27 배 눌러 그린다(붙이면 제 비율)
    g.fillStyle="#e8c983";g.font=`bold ${Math.round(h*0.62)}px 'Noto Serif CJK KR','Noto Serif KR',serif`;g.textAlign="center";g.textBaseline="middle";
    const cs=["館","書","圖","學","法"];cs.forEach((s,i)=>{g.save();g.translate(x0+w*(0.14+i*0.18),y0+h*0.54);g.scale(0.27,1);g.fillText(s,0,0);g.restore();});}
  // ── 천창: 흰 판과 유리 띠 ──
  {const x0=hw*1.5,y0=H/2,w=hw/2,h=H/4;g.fillStyle="#efe9df";g.fillRect(x0,y0,w,h);
    for(let k=0;k<6;k++){const yy=y0+k*h/6;g.fillStyle="#cfe4ee";g.fillRect(x0,yy+h/12,w,h/18);g.fillStyle="rgba(0,0,0,0.12)";g.fillRect(x0,yy,w,1.5);}
    g.fillStyle="rgba(160,150,140,0.35)";for(let k=1;k<8;k++)g.fillRect(x0+k*w/8,y0,1.5,h);}
  // ── 민 화강석(기둥, 엔타블러처, 바닥) ──
  {const x0=hw,y0=H*0.75,w=hw,h=H/4;g.fillStyle="#c9c6be";g.fillRect(x0,y0,w,h);
    for(let i=0;i<w*h/5;i++){const v=rnd()<0.5?90:250;g.fillStyle=`rgba(${v},${v},${v-5},${0.08+rnd()*0.08})`;g.fillRect(x0+rnd()*w,y0+rnd()*h,1.3,1.3);}}
  return tx(c,false);}
const U_FILL={value:new T.Color(0,0,0)};

/* ───────── 짓기 ───────── */
let G=null,b=null;
function build(){
  b=G.BYDONG&&G.BYDONG.get(DONG)||G.B.find(o=>o.dong===DONG);if(!b){console.warn("[LAWLIB] 72동 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const p=b.p.map(q=>[q[0],q[1]]);const s=area(p)>0?1:-1;
  let gmin=1e9,gmax=-1e9;for(const v of p){const h=gh(v[0],v[1]);gmin=Math.min(gmin,h);gmax=Math.max(gmax,h);}
  const CX=b.c[0],CZ=b.c[1];
  // 앞 변: 문(b.door 길 노드) 쪽을 보는 20m 넘는 변
  const dn=(b.door!=null&&G.NODES&&G.NODES[b.door])?G.NODES[b.door]:null;
  let FE=-1,best=-1e9;for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<20)continue;
    const nx=(c[1]-a[1])/L*s,nz=-(c[0]-a[0])/L*s,m=[(a[0]+c[0])/2,(a[1]+c[1])/2];
    const sc=dn?((dn[0]-m[0])*nx+(dn[1]-m[1])*nz)/(Math.hypot(dn[0]-m[0],dn[1]-m[1])||1)-Math.hypot(dn[0]-m[0],dn[1]-m[1])*0.004:L;if(sc>best){best=sc;FE=i;}}
  const fa=p[FE],fc=p[(FE+1)%p.length],FL=Math.hypot(fc[0]-fa[0],fc[1]-fa[1]);
  const ux=(fc[0]-fa[0])/FL,uz=(fc[1]-fa[1])/FL,nx=uz*s,nz=-ux*s;// 앞 변 방향, 바깥 법선
  let t0=FL/2;if(dn)t0=(dn[0]-fa[0])*ux+(dn[1]-fa[1])*uz;t0=clamp(t0,AW/2+3,FL-AW/2-3);
  const F=[fa[0]+ux*t0,fa[1]+uz*t0];// 아트리움 앞 가운데
  // 지역 좌표: x 는 앞 변 따라, z 는 안쪽으로
  const W=(lx,lz)=>[F[0]+ux*lx-nx*lz,F[1]+uz*lx-nz*lz];
  let AD=AD0;while(AD>5&&!(pip(...W(-AW/2,AD),p)&&pip(...W(AW/2,AD),p)))AD-=0.5;
  const Y0=clamp(gh(...W(0,-3))+0.15,gmin+0.05,gmax+0.05),YF=Y0+NF*FH,YT=YF+PAR;
  const LS=s;// 앞에서 본 사람의 왼쪽이 지역 x 의 +LS 쪽
  const aoK=(y,g)=>clamp(0.74+0.26*(y-g)/2.4,0.74,1);

  const BC=Acc(),BG=Acc(),BX=Acc();// 본체: 0 커튼월과 금속, 1 화강석, 2 맑은 유리
  const IA=Acc(),IC=Acc();// 아트리움 안: 0 아틀라스, 1 커튼월
  /* 지역 좌표 상자: 중심 (lx,lz), 바닥 y0, 크기 w(x) h d(z). reg = 텍스처 구역(면마다 전체), 없으면 화강석 반복 */
  const lbox=(A,lx,y0,lz,w,h,d,reg,k,noBottom)=>{const ax=[ux,uz],az=[-nx,-nz];
    const P=(x,y,z)=>{const q=W(lx+x,lz+z);return [q[0],y0+y,q[1]];};
    const faces=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]],d],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]],d],
      [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]],w],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]],w],
      [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]],w]];if(!noBottom)faces.push([[0,-1,0],[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]],w]);
    for(const [n,vs,span] of faces){const nw=[n[0]*ax[0]+n[2]*az[0],n[1],n[0]*ax[1]+n[2]*az[1]];const sh=n[1]>0?1:n[1]<0?0.55:0.9;
      const L=vs.map((v,i)=>{const q=P(v[0],v[1],v[2]);let U,V;if(reg){U=reg[0]+(i===1||i===2?1:0)*(reg[2]-reg[0]);V=reg[1]+(i>=2?1:0)*(reg[3]-reg[1]);}
        else{U=(i===1||i===2?span:0)/TS;V=n[1]?(i>=2?h:0)/TS:q[1]/TS;}return [q[0],q[1],q[2],nw[0],nw[1],nw[2],U,V,k*sh];});quad(A,L[0],L[1],L[2],L[3]);}};
  /* 지역 좌표 사각 면(법선 방향 n=[x,y,z] 지역), 네 점 [x,y,z] 와 uv */
  const lquad=(A,pts,uvs,n,k)=>{const nw=[n[0]*ux-n[2]*nx,n[1],n[0]*uz-n[2]*nz];const L=pts.map((v,i)=>{const q=W(v[0],v[2]);return [q[0],v[1],q[1],nw[0],nw[1],nw[2],uvs[i][0],uvs[i][1],k];});quad(A,L[0],L[1],L[2],L[3]);};
  const metalUV=[[M_UV[0],M_UV[1]],[M_UV[2],M_UV[1]],[M_UV[2],M_UV[3]],[M_UV[0],M_UV[3]]];

  // SNU Law Library staff photograph (National Library of Korea). The two-storey
  // entrance incorporates the original facade behind glass. Keep the existing entrance axis.
  const threshold=Math.max(Y0+.09,gh(...W(0,-3.0))+.80),entryWidth=8.7,cheek=entryWidth*.5+.19;
  const gradeAt=(u,d)=>gh(...W(u,-d));
  const steps=6,run=.32,first=1.08,bottom=gradeAt(0,first+run*steps)+.035,rise=(threshold-bottom)/steps;
  lbox(BG,0,threshold-.16,-.48,entryWidth+.10,.17,1.20,null,.87);
  for(let j=0;j<steps;j++){
    const d=first+run*(j+.5),ground=Math.min(gradeAt(-cheek,d),gradeAt(cheek,d),bottom)-.13;
    const y=threshold-rise*(j+1);
    lbox(BG,0,ground,-d,entryWidth+.13,Math.max(.055,y-ground),run,null,.91);
  }
  for(const side of [-1,1]){
    for(let j=0;j<steps;j++){
      const u=side*cheek,d=first+run*(j+.5),ground=gradeAt(u,d)-.15,y=threshold-rise*j+.13;
      lbox(BG,u,ground,-d,.28,Math.max(.08,y-ground),run+.012,null,.85);
    }
    for(const d of [.42,1.33,2.45]){
      const y=threshold-(d<=first?0:rise*(d-first)/run);
      lbox(BC,side*cheek,y,-d,.047,.83,.047,M_UV,.92);
    }
    const u=side*cheek;
    lquad(BC,[[u-.033,threshold+.80,-.42],[u+.033,threshold+.80,-.42],
      [u+.033,threshold+.80-rise*(2.45-first)/run,-2.45],[u-.033,threshold+.80-rise*(2.45-first)/run,-2.45]],metalUV,[0,1,0],1);
  }
  const head=threshold+2*FH-.31,screenW=Math.min(7.15,FL*.18),screenU=LS*(entryWidth/2+screenW/2+.27);
  lbox(BG,screenU,threshold-.16,-.22,screenW,3.13,.51,null,.91);
  for(let j=0;j<18;j++){
    const u=screenU+(j-8.5)*screenW/18;
    lbox(BG,u,threshold+2.97,-.37,.122,head-threshold-2.97,.60,null,.88);
  }
  lbox(BG,(screenU*screenW)/(entryWidth+screenW),head,-.67,entryWidth+screenW+1.28,.40,1.87,null,.97);
  for(const u of [-entryWidth/2,entryWidth/2])
    lbox(BG,u,threshold,-.50,.23,head-threshold,.29,null,.93);
  // Structural frames are kept forward of the transparent atrium, with two clear door leaves.
  for(const u of [-3.0,-1.14,0,1.14,3.0])
    lbox(BC,u,threshold,-.115,.072,head-threshold,.12,M_UV,.92);
  for(const y of [threshold+2.32,threshold+4.02,head-.24])
    lbox(BC,0,y,-.115,entryWidth,.094,.13,M_UV,.89);
  API.entryFloor=(x,z)=>{
    if(b.collapsed||!b.mesh.visible)return;
    const dx=x-F[0],dz=z-F[1],u=dx*ux+dz*uz,d=dx*nx+dz*nz;
    if(Math.abs(u)>entryWidth/2||d<-.115||d>first+run*steps)return;
    return threshold-(d<=first?0:Math.min(steps,1+Math.floor((d-first)/run))*rise);
  };

  /* 바깥 벽: 화강석 굽(지면~1층 바닥), 커튼월(층마다), 금속 파라펫. 앞 변의 아트리움 칸은 맑은 유리 */
  let nWall=0;const SEG=6;
  const span=(a,c,ex,ez,u0,glass)=>{const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.05)return;const n=Math.max(1,Math.round(L/SEG));
    for(let k=0;k<n;k++){const t0=k/n,t1=(k+1)/n;const A=[a[0]+(c[0]-a[0])*t0,a[1]+(c[1]-a[1])*t0],C=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
      const ga=Math.min(gh(A[0],A[1])-0.6,Y0-0.3),gc=Math.min(gh(C[0],C[1])-0.6,Y0-0.3);const da=u0+L*t0,dc=u0+L*t1;
      quad(BG,[A[0],ga,A[1],ex,0,ez,da/TS,ga/TS,aoK(ga,ga)],[C[0],gc,C[1],ex,0,ez,dc/TS,gc/TS,aoK(gc,gc)],[C[0],Y0,C[1],ex,0,ez,dc/TS,Y0/TS,0.95],[A[0],Y0,A[1],ex,0,ez,da/TS,Y0/TS,0.95]);
      if(glass){
        const clearTop=Y0+2*FH;
        quad(BX,[A[0],Y0,A[1],ex,0,ez,0,0,1],[C[0],Y0,C[1],ex,0,ez,1,0,1],[C[0],clearTop,C[1],ex,0,ez,1,1,1],[A[0],clearTop,A[1],ex,0,ez,0,1,1]);
        // The historical portico stays visible inside the lobby. The four upper
        // office floors close in one continuous teal curtain wall across this bay.
        quad(BC,[A[0],clearTop,A[1],ex,0,ez,da/BAY,2,1],[C[0],clearTop,C[1],ex,0,ez,dc/BAY,2,1],[C[0],YF,C[1],ex,0,ez,dc/BAY,NF,1],[A[0],YF,A[1],ex,0,ez,da/BAY,NF,1]);
      }
      else quad(BC,[A[0],Y0,A[1],ex,0,ez,da/BAY,0,1],[C[0],Y0,C[1],ex,0,ez,dc/BAY,0,1],[C[0],YF,C[1],ex,0,ez,dc/BAY,NF,1],[A[0],YF,A[1],ex,0,ez,da/BAY,NF,1]);
      // 파라펫(금속)
      quad(BC,[A[0],YF,A[1],ex,0,ez,M_UV[0],M_UV[1],0.95],[C[0],YF,C[1],ex,0,ez,M_UV[2],M_UV[1],0.95],[C[0],YT,C[1],ex,0,ez,M_UV[2],M_UV[3],1],[A[0],YT,A[1],ex,0,ez,M_UV[0],M_UV[3],1]);}
    nWall++;};
  for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.05)continue;
    const ex=(c[1]-a[1])/L*s,ez=-(c[0]-a[0])/L*s;
    if(i===FE){const A0=[fa[0]+ux*(t0-AW/2),fa[1]+uz*(t0-AW/2)],A1=[fa[0]+ux*(t0+AW/2),fa[1]+uz*(t0+AW/2)];
      span(a,A0,ex,ez,0,false);span(A0,A1,ex,ez,t0-AW/2,true);span(A1,c,ex,ez,t0+AW/2,false);}
    else span(a,c,ex,ez,0,false);
    // 층마다 금속 띠 선반(0.45m 내밂), 파라펫 위 갓돌, 안쪽 면
    const ox=ex*.22,oz=ez*.22,dx=(c[0]-a[0])/L*.22,dz=(c[1]-a[1])/L*.22;
    const skipA=i===FE?[t0-AW/2,t0+AW/2]:null;
    for(let f=1;f<NF;f++){const y=Y0+f*FH;const runs=skipA&&f<2?[[0,skipA[0]],[skipA[1],L]]:[[0,L]];
      for(const [s0,s1] of runs){if(s1-s0<0.3)continue;const ua=(c[0]-a[0])/L,va=(c[1]-a[1])/L;const P0=[a[0]+ua*s0-(s0===0?dx:0),a[1]+va*s0-(s0===0?dz:0)],P1=[a[0]+ua*s1+(s1===L?dx:0),a[1]+va*s1+(s1===L?dz:0)];
        const O0=[P0[0]+ox,P0[1]+oz],O1=[P1[0]+ox,P1[1]+oz];
        quad(BC,[O0[0],y-0.22,O0[1],ex,0,ez,M_UV[0],M_UV[1],0.9],[O1[0],y-0.22,O1[1],ex,0,ez,M_UV[2],M_UV[1],0.9],[O1[0],y,O1[1],ex,0,ez,M_UV[2],M_UV[3],0.95],[O0[0],y,O0[1],ex,0,ez,M_UV[0],M_UV[3],0.95]);
        quad(BC,[P0[0],y,P0[1],0,1,0,M_UV[0],M_UV[1],1],[P1[0],y,P1[1],0,1,0,M_UV[2],M_UV[1],1],[O1[0],y,O1[1],0,1,0,M_UV[2],M_UV[3],1],[O0[0],y,O0[1],0,1,0,M_UV[0],M_UV[3],1]);
        quad(BC,[P0[0],y-0.22,P0[1],0,-1,0,M_UV[0],M_UV[1],0.55],[O0[0],y-0.22,O0[1],0,-1,0,M_UV[2],M_UV[1],0.55],[O1[0],y-0.22,O1[1],0,-1,0,M_UV[2],M_UV[3],0.55],[P1[0],y-0.22,P1[1],0,-1,0,M_UV[0],M_UV[3],0.55]);}}
    const I0=[a[0]-ex*0.3,a[1]-ez*0.3],I1=[c[0]-ex*0.3,c[1]-ez*0.3];
    quad(BC,[a[0],YT,a[1],0,1,0,M_UV[0],M_UV[1],1],[c[0],YT,c[1],0,1,0,M_UV[2],M_UV[1],1],[I1[0],YT,I1[1],0,1,0,M_UV[2],M_UV[3],1],[I0[0],YT,I0[1],0,1,0,M_UV[0],M_UV[3],1]);
    quad(BC,[I0[0],YF+0.3,I0[1],-ex,0,-ez,M_UV[0],M_UV[1],0.7],[I1[0],YF+0.3,I1[1],-ex,0,-ez,M_UV[2],M_UV[1],0.7],[I1[0],YT,I1[1],-ex,0,-ez,M_UV[2],M_UV[3],0.75],[I0[0],YT,I0[1],-ex,0,-ez,M_UV[0],M_UV[3],0.75]);}
  /* 지붕(파라펫 안 0.9m 아래, 회색 방수면 = 화강석을 어둡게) */
  {const y=YF+0.3;const ix=T.ShapeUtils.triangulateShape(p.map(v=>new T.Vector2(v[0],v[1])),[]);
    for(const [i,j,k] of ix){const P=v=>[v[0],y,v[1],0,1,0,v[0]/TS*2,v[1]/TS*2,0.55];tri(BG,P(p[i]),P(p[j]),P(p[k]));}}
  /* 아트리움 앞 유리 멀리언과 가로살, 1층 문틀, 위 천창 상자(지붕 위 유리) */
  for(let k=0;k<=8;k++){const lx=-AW/2+k*AW/8;lbox(BC,lx,Y0,-0.12,0.14,YF-Y0,0.26,M_UV,0.95,true);}
  for(let f=0;f<=NF;f++){if(f===0)continue;lbox(BC,0,Y0+f*FH-0.08,-0.12,AW,0.16,0.26,M_UV,0.95);}
  lbox(BC,0,Y0+2.6,-0.15,4.0,0.2,0.32,M_UV,0.8);// 문 위 가로대
  {const ys=YF+0.3,h=1.5;const corners=[[-AW/2+0.6,0.6],[AW/2-0.6,0.6],[AW/2-0.6,AD-0.6],[-AW/2+0.6,AD-0.6]];
    for(let i=0;i<4;i++){const a=corners[i],c=corners[(i+1)%4];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const n=[(c[1]-a[1])/L,0,-(c[0]-a[0])/L];
      // 사각형 둘레가 시계 반대(x→z)라 바깥 법선은 위 식의 부호를 맞춘다
      const mid=[(a[0]+c[0])/2,(a[1]+c[1])/2];const outw=(mid[0]*n[0]+(mid[1]-AD/2)*n[2])>0?1:-1;const nn=[n[0]*outw,0,n[2]*outw];
      lquad(BC,[[a[0],ys,a[1]],[c[0],ys,c[1]],[c[0],ys+h,c[1]],[a[0],ys+h,a[1]]],[[0,0.22],[L/BAY,0.22],[L/BAY,0.8],[0,0.8]],nn,0.95);}
    lquad(BC,[[-AW/2+0.6,ys+h,0.6],[AW/2-0.6,ys+h,0.6],[AW/2-0.6,ys+h,AD-0.6],[-AW/2+0.6,ys+h,AD-0.6]],[[0,0.3],[4,0.3],[4,0.7],[0,0.7]],[0,1,0],1);}
  // The forecourt paving follows the local grade down from the last tread. Its
  // two planted stone borders leave the actual threshold and the side path open.
  const apronWidth=entryWidth+4.8,apronEnd=first+steps*run;
  const paving=(u,d)=>{
    const p=W(u,-d),g=window.Roads?.surfaceH?.(...p)??gh(...p);
    const y=d<apronEnd+.002?bottom-.014:g+.020;
    return [p[0],y,p[1],0,1,0,u/1.8,d/1.8,.85];
  };
  for(let j=0;j<4;j++)for(let k=0;k<8;k++){
    const d=apronEnd+j*.75,u=(k/8-.5)*apronWidth,w=apronWidth/8;
    quad(BG,paving(u,d),paving(u+w,d),paving(u+w,d+.75),paving(u,d+.75));
  }
  for(const side of [-1,1]){
    const u=side*(cheek+.90),p=W(u,-1.46),y=gh(...p);
    lbox(BG,u,y-.16,-1.46,1.43,.53,2.30,null,.85);
  }
  /* 옥상 설비 몇 개(화강석 상자를 어둡게) */
  let kit=0;{sd=7210;const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);const spots=[];
    for(let t=0;t<120&&kit<6;t++){const x=Math.min(...xs)+rnd()*(Math.max(...xs)-Math.min(...xs)),z=Math.min(...zs)+rnd()*(Math.max(...zs)-Math.min(...zs));
      if(!pip(x,z,p))continue;// 아트리움 천창 위는 피함
      const lx=(x-F[0])*ux+(z-F[1])*uz,lz=-((x-F[0])*nx+(z-F[1])*nz);if(Math.abs(lx)<AW/2+2.5&&lz<AD+2.5)continue;
      let edge=1e9;for(let i=0;i<p.length;i++){const A=p[i],B=p[(i+1)%p.length];const dx=B[0]-A[0],dz=B[1]-A[1],L2=dx*dx+dz*dz||1;const tt=clamp(((x-A[0])*dx+(z-A[1])*dz)/L2,0,1);edge=Math.min(edge,Math.hypot(A[0]+dx*tt-x,A[1]+dz*tt-z));}
      if(edge<3.5||spots.some(q=>Math.hypot(q[0]-x,q[1]-z)<7))continue;spots.push([x,z]);
      const w=kit%2?4.4:1.0,d=kit%2?2.6:0.8,h=kit%2?2.2:0.9;
      const q=[x,z];const base=YF+0.3;// 세계 축 상자(BC 금속 uv)
      const P=(dx,dy,dz)=>[q[0]+dx,base+dy,q[1]+dz];
      const fs=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],[[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],[[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]]];
      for(const [n,vs] of fs){const L=vs.map((v,i)=>{const r=P(v[0],v[1],v[2]);return [r[0],r[1],r[2],n[0],n[1],n[2],M_UV[0]+(i===1||i===2?0.4:0),M_UV[1]+(i>=2?0.08:0),n[1]?0.85:0.72];});quad(BC,L[0],L[1],L[2],L[3]);}kit++;}}

  /* ── 아트리움 안 ── */
  const RG=R_GRN,uvR=r=>[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]];
  // 바닥(윤나는 밝은 돌)
  lquad(IA,[[-AW/2,Y0+0.03,0.05],[AW/2,Y0+0.03,0.05],[AW/2,Y0+0.03,AD],[-AW/2,Y0+0.03,AD]],uvR(RG),[0,1,0],0.95);
  // 뒤 벽: 아래 옛 정면(아틀라스 왼쪽 절반), 위 커튼월
  lquad(IA,[[LS*AW/2,Y0,AD],[-LS*AW/2,Y0,AD],[-LS*AW/2,Y0+FAC,AD],[LS*AW/2,Y0+FAC,AD]],[[0,0],[0.5,0],[0.5,1],[0,1]],[0,0,-1],1);
  lquad(IC,[[AW/2,Y0+FAC,AD],[-AW/2,Y0+FAC,AD],[-AW/2,YF,AD],[AW/2,YF,AD]],[[0,FAC/FH],[AW/BAY,FAC/FH],[AW/BAY,NF],[0,NF]],[0,0,-1],0.9);
  // 옆 벽: 아래 2개 층 금속 판, 위 안쪽 창(커튼월)
  for(const sx of [-1,1]){const x=sx*AW/2;const n=[-sx,0,0];
    lquad(IC,[[x,Y0,0.05],[x,Y0,AD],[x,Y0+2*FH,AD],[x,Y0+2*FH,0.05]],metalUV,n,0.88);
    lquad(IC,[[x,Y0+2*FH,0.05],[x,Y0+2*FH,AD],[x,YF,AD],[x,YF,0.05]],[[0,2],[AD/BAY,2],[AD/BAY,NF],[0,NF]],n,0.85);
    // 위층 발코니 난간(가로대)
    for(let f=2;f<NF;f++)lbox(IC,sx*(AW/2-0.5),Y0+f*FH+0.95,AD/2,1.0,0.08,AD-0.4,M_UV,0.9);}
  // 천장(아래를 봄): 흰 판과 유리 띠
  lquad(IA,[[-AW/2,YF-0.05,0.05],[-AW/2,YF-0.05,AD],[AW/2,YF-0.05,AD],[AW/2,YF-0.05,0.05]],uvR(R_SKY),[0,-1,0],1);
  // 옛 정면 앞: 단, 계단, 기둥 4개, 엔타블러처와 현판, 처마 돌림, 박공
  const PZ=AD-2.4,PD=4.8;
  lbox(IA,0,Y0,PZ,14.4,0.3,PD,RG,0.95,true);lbox(IA,0,Y0,PZ-PD/2-0.2,15.0,0.15,0.4,RG,0.92,true);
  const NS=MOBILE?10:16;const COLS=[-5.4,-1.8,1.8,5.4],CZ0=AD-4.2;
  for(const cx of COLS){lbox(IA,cx,Y0+0.3,CZ0,1.15,0.5,1.15,RG,0.9,true);lbox(IA,cx,Y0+7.9,CZ0,1.1,0.35,1.1,RG,0.95);
    const r=0.44,y0=Y0+0.8,y1=Y0+7.9;for(let k=0;k<NS;k++){const a0=k/NS*Math.PI*2,a1=(k+1)/NS*Math.PI*2;
      const P=(a,y)=>[cx+Math.cos(a)*r,y,CZ0+Math.sin(a)*r];const N0=[Math.cos(a0),0,Math.sin(a0)],N1=[Math.cos(a1),0,Math.sin(a1)];
      const u0=RG[0]+(RG[2]-RG[0])*k/NS,u1=RG[0]+(RG[2]-RG[0])*(k+1)/NS;
      const V=(pp,n,u,v,kk)=>{const q=W(pp[0],pp[2]);const nw=[n[0]*ux-n[2]*nx,0,n[0]*uz-n[2]*nz];return [q[0],pp[1],q[1],nw[0],0,nw[2],u,v,kk];};
      quad(IA,V(P(a0,y0),N0,u0,RG[1],0.82),V(P(a1,y0),N1,u1,RG[1],0.82),V(P(a1,y1),N1,u1,RG[3],1),V(P(a0,y1),N0,u0,RG[3],1));}}
  lbox(IA,0,Y0+8.25,PZ,14.0,1.35,PD,RG,0.95);
  lquad(IA,[[LS*3.1,Y0+8.5,PZ-PD/2-0.03],[-LS*3.1,Y0+8.5,PZ-PD/2-0.03],[-LS*3.1,Y0+9.32,PZ-PD/2-0.03],[LS*3.1,Y0+9.32,PZ-PD/2-0.03]],uvR(R_PLQ),[0,0,-1],1);
  lbox(IA,0,Y0+9.6,PZ-0.2,14.6,0.26,PD+0.4,RG,1);
  {const yb=Y0+9.86,ya=Y0+12.5,zf=PZ-PD/2+0.1,hw=7.1;
    // 앞 삼각형(돋을새김)
    const Pf=(x,y)=>{const q=W(x,zf);return [q[0],y,q[1],nx,0,nz];};
    tri(IA,[...Pf(LS*hw,yb),R_PED[0],R_PED[1],1],[...Pf(-LS*hw,yb),R_PED[2],R_PED[1],1],[...Pf(0,ya),(R_PED[0]+R_PED[2])/2,R_PED[3],1]);
    // 위 비탈 두 면(뒤 벽까지), 비탈 돌림띠
    for(const sx of [-1,1]){const sl=Math.hypot(hw,ya-yb);const n=[sx*(ya-yb)/sl,hw/sl,0];
      lquad(IA,[[sx*hw,yb,zf],[0,ya,zf],[0,ya,AD-0.02],[sx*hw,yb,AD-0.02]],uvR(RG),n,0.92);
      // 돌림띠: 비탈 앞 가장자리 두께
      lquad(IA,[[sx*(hw+0.25),yb-0.05,zf-0.25],[0,ya+0.22,zf-0.25],[0,ya+0.22,zf+0.05],[sx*(hw+0.25),yb-0.05,zf+0.05]],uvR(RG),n,1);
      lquad(IA,[[sx*(hw+0.25),yb-0.05,zf-0.25],[0,ya+0.22,zf-0.25],[0,ya-0.05,zf-0.25],[sx*hw,yb-0.05,zf-0.25]],uvR(RG),[0,0,-1],0.9);}}

  /* 재질, 메시 */
  const GS=MOBILE?128:256,AS=MOBILE?512:1024;
  const MC=new T.MeshPhongMaterial({color:"#ffffff",map:curtainTex(false),vertexColors:true,specular:0x7f8f8c,shininess:80,emissive:0xffd9a0,emissiveMap:curtainTex(true),emissiveIntensity:0});
  const MG=addFillLight(new T.MeshLambertMaterial({color:"#ffffff",map:graniteTex(GS),vertexColors:true}),U_FILL);
  const MX=new T.MeshPhongMaterial({color:0xd7ebe6,transparent:true,opacity:0.2,specular:0xffffff,shininess:110,depthWrite:false,emissive:0xffe2b8,emissiveIntensity:0});
  const atl=atlasTex(AS);
  const MA=addFillLight(new T.MeshLambertMaterial({color:"#ffffff",map:atl,vertexColors:true,emissive:0xffe6c4,emissiveMap:atl,emissiveIntensity:0}),U_FILL);
  const geo=toGeo([[BC,0],[BG,1],[BX,2]]);
  if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=[MC,MG,MX];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.visible=true;m.userData.lawlib72=1;m.updateMatrixWorld(true);
  const pine=G.campusTrees?.pine;
  if(pine){
    const shrubs=new T.InstancedMesh(pine.geometry,pine.material,2),o=new T.Object3D();
    for(const [i,side] of [[0,-1],[1,1]]){
      const p=W(side*(cheek+.90),-1.46);
      o.position.set(p[0],gh(...p)+.32,p[1]);o.rotation.y=i*2.1;o.scale.set(.26,.28,.26);
      o.updateMatrix();shrubs.setMatrixAt(i,o.matrix);shrubs.setColorAt(i,new T.Color(0xdce4cf));
    }
    shrubs.name="law-library-entrance-pines";shrubs.computeBoundingSphere();m.add(shrubs);
  }
  // 아트리움 안: 그림자를 받지 않음(유리 지붕 아래 밝은 실내)
  const det=new T.Mesh(toGeo([[IA,0],[IC,1]]),[MA,MC]);det.name="lawlib72-atrium";det.castShadow=false;det.receiveShadow=false;m.add(det);

  b.custom=true;b.fl=NF;b.h=NF*FH+PAR;b.ground=gmin;b.top=YT+1.6;b.H=b.top-gmin;if(b.labelS)b.labelS.position.y=b.top+5;
  b.lawlib72={Y0};

  /* 매 0.3초: 아트리움 거리 숨김(멀면 앞 유리를 불투명하게), 밤 불빛, 채움빛 */
  const NEAR=MOBILE?450:700;let hemi=null;
  const tick=()=>{try{const c=G.camera.position,d=Math.hypot(c.x-CX,c.z-CZ);const near=d<NEAR&&m.visible&&!b.collapsed;det.visible=near;
    MX.opacity=near?0.2:0.9;MX.depthWrite=!near;
    const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;MC.emissiveIntensity=e*0.85;MA.emissiveIntensity=e*0.28;MX.emissiveIntensity=near?0:e*0.5;
    if(!hemi)G.scene.traverse(o=>{if(o.isHemisphereLight&&!hemi)hemi=o;});
    if(hemi){const fk=(window.BUILDINGS&&BUILDINGS.fillK)||1.4;U_FILL.value.copy(hemi.color).lerp(hemi.groundColor,0.35).multiplyScalar(hemi.intensity*fk);}
    API.stats.draws=(m.visible?3:0)+(det.visible?2:0);}catch(err){}};
  setInterval(tick,300);tick();
  API.mesh=m;API.detail=det;
  const fw=W(0,-0.05);
  API.stats=Object.assign(API.stats,{Y0:+Y0.toFixed(2),ground:[+gmin.toFixed(2),+gmax.toFixed(2)],front:FE,atrium:[+fw[0].toFixed(1),+fw[1].toFixed(1)],normal:[+nx.toFixed(2),+nz.toFixed(2)],AD,
    walls:nWall,roofKit:kit,tris:(geo.index.count+det.geometry.index.count)/3,tex:AS});
  API.ready=true;console.log("[LAWLIB]",JSON.stringify(API.stats));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("LAWLIB",f,{dong:"72"}):f)(()=>{try{build();}catch(e){console.warn("[LAWLIB]",e);API.error=String(e&&e.stack||e);}});
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
