/* SK경영관 58동. 정림건축의 1990년 구관과 2009년에 증축한 강의동을 함께 그린다.
   구관 준공 사진과 규모: https://junglim.com/snu-college-of-business/
   경영대학 연혁의 증축 배치도: https://cba.snu.ac.kr/about/history/05
   증축 준공식: https://cba.snu.ac.kr/newsroom/notice?bbsidx=2979&md=v
   113동 맞은편 부채꼴 강의동의 위치는 배치도 기준이며 창 폭과 높이는 중정 사진에 따른 추정이다.
   충돌·길찾기·건물 카드는 campus.json의 윤곽을 사용한다. ?skh=0으로 기본 모델을 볼 수 있다.
   API: window.SKHall = { ready, off, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.SKHall={ready:false,off:QS.get("skh")==="0",stats:{}};
if(API.off)return;
const DONG="58";
const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=58;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const FL=6,FH=(17.42-.9)/6,PAR=0.9,BAY=3.6;

/* ───────── 지오메트리 도우미 ───────── */
const {acc:Acc,tri,quad,addFillLight}=BuildingGeometry;
const toGeo=FacadeOpening.geometry;

function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function area(p){let a=0;for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length];a+=q[0]*r[1]-r[0]*q[1];}return a/2;}
// 원본 외곽선에서 신관 접합부와 구관의 높이가 바뀌는 선을 잘라낸다.
function clipWing(poly,axis,limit,keepLarger){
  const out=[];
  const inside=q=>keepLarger?q[axis]>=limit:q[axis]<=limit;
  const push=q=>{const last=out[out.length-1];if(!last||Math.hypot(q[0]-last[0],q[1]-last[1])>.02)out.push(q);};
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    if(inside(a))push(a);
    if(inside(a)!==inside(b)){
      const t=(limit-a[axis])/(b[axis]-a[axis]);push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
  }
  if(out.length>1&&Math.hypot(out[0][0]-out[out.length-1][0],out[0][1]-out[out.length-1][1])<.02)out.pop();
  return out;
}
function inset(p,d,s){const n=p.length,out=[];
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];
    const e1=[b[0]-a[0],b[1]-a[1]],e2=[c[0]-b[0],c[1]-b[1]];const l1=Math.hypot(...e1),l2=Math.hypot(...e2);
    const n1=[e1[1]/l1*s,-e1[0]/l1*s],n2=[e2[1]/l2*s,-e2[0]/l2*s];
    let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const k=clamp(1/Math.max(0.35,mx*n1[0]+mz*n1[1]),1,2.5);
    out.push([b[0]-mx*d*k,b[1]-mz*d*k]);}
  return out;}
function box(A,q,y0,w,h,d,ry,k){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]]];
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];
    const L=vs.map(v=>{const p=P(v[0],v[1],v[2]);const uu=(v[0]+v[2])/4,vv=(y0+v[1])/4;return [p[0],p[1],p[2],nw[0],nw[1],nw[2],n[1]?p[0]/4:uu,n[1]?p[2]/4:vv,k*(n[1]>0?1:0.88)];});quad(A,L[0],L[1],L[2],L[3]);}}

/* ───────── 캔버스 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,clampV){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.wrapT=clampV?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=4;return t;}
/* 외벽 아틀라스: 위 절반 = 기준층 한 칸(3.6m × 3.5m), 아래 절반 = 1층과 드러난 아래층 한 칸.
   기준층: 바닥 줄 세운 벽돌 띠, 가운데 세로살과 위 고정창, 화강석 창대, 벽돌 인방.
   1층: 화강석 굽 0~0.55m, 벽돌, 넓은 창 0.8~3.0m(폭 2.0m) */
const UP_W0=1.05,UP_W1=2.65,UP_WW=1.65,GR_W0=0.8,GR_W1=3.0,GR_WW=2.0;
function brickFill(g,x0,y0,w,h,px,py,dark){const ch=0.075*py,cw=0.23*px;g.fillStyle="#a39a8c";g.fillRect(x0,y0,w,h);
  for(let r=0,y=y0+h-ch;y>y0-ch;r++,y-=ch){for(let x=x0-(r%2)*cw/2;x<x0+w;x+=cw){const k=(0.86+rnd()*0.28)*(dark||1),t=rnd();
      const col=t<0.1?[88,42,32]:t<0.24?[156,84,58]:t<0.3?[118,74,60]:[132,64,46];g.fillStyle=`rgb(${col[0]*k|0},${col[1]*k|0},${col[2]*k|0})`;
      g.fillRect(Math.max(x0,x+0.5),Math.max(y0,y+0.5),Math.min(cw-1,x0+w-x-0.5),ch-1);}}}
function facadeAtlas(S,lit){const [c,g]=cv(S,S);const H2=S/2,px=S/BAY,py=H2/FH;sd=lit?5858:58;
  const Y=(y,top)=>top+H2-y*py;
  if(lit){g.fillStyle="#000";g.fillRect(0,0,S,S);}
  const win=(top,w0,w1,ww,split)=>{const xa=(BAY-ww)/2*px,xb=xa+ww*px,ya=Y(w1,top),yb=Y(w0,top);
    if(lit){if(rnd()<0.62){g.fillStyle=`rgb(${235+rnd()*20|0},${200+rnd()*35|0},${140+rnd()*50|0})`;g.fillRect(xa+2,ya+2,xb-xa-4,yb-ya-4);}return;}
    // 벽 두께 그늘(들인 창), 유리, 블라인드, 반사
    g.fillStyle="#2a2522";g.fillRect(xa-2,ya-2,xb-xa+4,yb-ya+4);
    const gr=g.createLinearGradient(0,ya,0,yb);gr.addColorStop(0,"#6f8794");gr.addColorStop(0.45,"#3a4b56");gr.addColorStop(1,"#232c33");g.fillStyle=gr;g.fillRect(xa+3,ya+3,xb-xa-5,yb-ya-5);
    const dr=rnd();if(dr>0.3){g.fillStyle=`rgba(${226+rnd()*20|0},${220+rnd()*16|0},${204+rnd()*12|0},0.82)`;g.fillRect(xa+3,ya+3,xb-xa-5,(yb-ya)*(dr-0.25)*0.8);}
    g.fillStyle="rgba(255,255,255,0.14)";g.fillRect(xa+(xb-xa)*0.12,ya+4,(xb-xa)*0.18,(yb-ya)*0.6);
    g.fillStyle="#3b3936";g.fillRect(xa,ya,xb-xa,3);g.fillRect(xa,yb-3,xb-xa,3);g.fillRect(xa,ya,3,yb-ya);g.fillRect(xb-3,ya,3,yb-ya);
    if(split){g.fillRect((xa+xb)/2-1.5,ya+(yb-ya)*0.22,3,(yb-ya)*0.78);g.fillRect(xa,ya+(yb-ya)*0.22,xb-xa,3);}
    // 화강석 창대 + 벽돌 평아치 인방(세운 벽돌)
    g.fillStyle="#cfc8bb";g.fillRect(xa-0.12*px,yb,xb-xa+0.24*px,0.09*py+1);g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(xa-0.12*px,yb+0.09*py,xb-xa+0.24*px,2);
    for(let x=xa-0.1*px;x<xb+0.1*px;x+=0.075*px){const k=0.8+rnd()*0.3;g.fillStyle=`rgb(${110*k|0},${54*k|0},${40*k|0})`;g.fillRect(x+0.5,ya-0.22*py,0.075*px-1,0.22*py-1);}};
  // ── 기준층(위 절반)
  {const top=0;
    if(!lit){brickFill(g,0,0,S,H2,px,py);
      // 바닥 줄 세운 벽돌 띠(조금 어둡게)
      const yb=Y(0,top),ya=Y(0.25,top);g.fillStyle="#8e8578";g.fillRect(0,ya,S,yb-ya);for(let x=0;x<S;x+=0.075*px){const k=0.75+rnd()*0.25;g.fillStyle=`rgb(${118*k|0},${58*k|0},${42*k|0})`;g.fillRect(x+0.5,ya+0.5,0.075*px-1,yb-ya-1);}
      g.fillStyle="rgba(0,0,0,0.18)";g.fillRect(0,ya-1,S,2);
      // 빗물 얼룩(창대 밑)
      for(let i=0;i<3;i++){const x=(BAY-UP_WW)/2*px+rnd()*UP_WW*px,w=2+rnd()*5;const sg=g.createLinearGradient(0,Y(UP_W0,top),0,Y(0.2,top));sg.addColorStop(0,"rgba(50,40,34,0.22)");sg.addColorStop(1,"rgba(50,40,34,0)");g.fillStyle=sg;g.fillRect(x,Y(UP_W0,top),w,(UP_W0-0.2)*py);}}
    win(top,UP_W0,UP_W1,UP_WW,true);}
  // ── 1층(아래 절반)
  {const top=H2;
    if(!lit){brickFill(g,0,top,S,H2,px,py,0.95);
      g.fillStyle="#9b958c";g.fillRect(0,Y(0.55,top),S,0.55*py+1);g.fillStyle="rgba(255,255,255,0.15)";g.fillRect(0,Y(0.55,top),S,2);
      for(let i=0;i<S*0.4;i++){g.fillStyle=`rgba(${rnd()<0.5?40:230},${rnd()<0.5?40:230},${rnd()<0.5?40:230},0.12)`;g.fillRect(rnd()*S,Y(0.55,top)+rnd()*0.55*py,1.5,1.5);}
      g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(0,Y(0.55,top),1,0.55*py);}
    win(top,GR_W0,GR_W1,GR_WW,true);}
  return tx(c,true);}
function stoneTex(){const [c,g]=cv(128);sd=1990;g.fillStyle="#cbc4b7";g.fillRect(0,0,128,128);
  for(let i=0;i<2200;i++){const v=rnd()<0.5?70:255;g.fillStyle=`rgba(${v},${v},${v},${0.04+rnd()*0.08})`;g.fillRect(rnd()*128,rnd()*128,1+rnd()*1.5,1+rnd()*1.5);}
  g.fillStyle="rgba(80,74,66,0.35)";g.fillRect(0,0,128,1);g.fillRect(0,0,1,128);g.fillRect(0,64,128,1);g.fillRect(64,0,1,128);return tx(c);}
/* 유리 한 장: u 0..1 = 한 면 폭, v 0..1 = 한 층. 아래 0.14 = 스팬드럴(어두운 패널), 테두리 짙은 회색 틀, 가운데 세로살 */
function glassTex(lit){const W=128,H=256,[c,g]=cv(W,H);sd=lit?77:7;
  if(lit){g.fillStyle="#000";g.fillRect(0,0,W,H);g.fillStyle="#ffdca4";g.fillRect(6,6,W-12,H*0.86-10);g.fillStyle="#000";g.fillRect(W/2-2,0,4,H);return tx(c);}
  const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,"#8aa4b2");gr.addColorStop(0.35,"#4d6574");gr.addColorStop(0.7,"#2e3e49");gr.addColorStop(1,"#4b5f6b");g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.fillStyle="rgba(255,255,255,0.16)";g.beginPath();g.moveTo(10,0);g.lineTo(46,0);g.lineTo(18,H*0.86);g.lineTo(4,H*0.86);g.fill();
  for(let i=0;i<6;i++){g.fillStyle=`rgba(${220+rnd()*30|0},${210+rnd()*30|0},${180+rnd()*30|0},${0.07+rnd()*0.08})`;g.fillRect(rnd()*W,H*0.35+rnd()*H*0.4,10+rnd()*30,6+rnd()*10);}
  g.fillStyle="#3e4246";g.fillRect(0,H*0.86,W,H*0.14);g.fillStyle="rgba(255,255,255,0.08)";g.fillRect(0,H*0.86,W,2);
  g.fillStyle="#2b2e31";g.fillRect(0,0,6,H);g.fillRect(W-6,0,6,H);g.fillRect(W/2-2,0,4,H);g.fillRect(0,0,W,4);
  return tx(c);}
const U_FILL={value:new T.Color(0,0,0)};

/* ───────── 짓기 ───────── */
let G=null,b=null;
function build(){
  const windowBays=BuildingGeometry.openings();
  b=G.BYDONG&&G.BYDONG.get(DONG)||G.B.find(o=>o.dong===DONG);if(!b){console.warn("[SKH] 58동 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const jointZ=-368.9, towerX=94.5;
  const p=clipWing(b.p,1,jointZ,false);const s=area(p)>0?-1:1;
  const nOut=(a,c)=>{const L=Math.hypot(c[0]-a[0],c[1]-a[1]);return [(c[1]-a[1])/L*s,-(c[0]-a[0])/L*s,L];};
  {const [nx,nz]=nOut(p[0],p[1]);const mx=(p[0][0]+p[1][0])/2+nx*0.5,mz=(p[0][1]+p[1][1])/2+nz*0.5;if(pip(mx,mz,p))p.reverse();}
  const qr=inset(p,0.35,s),n=p.length;
  let gmin=1e9,gmax=-1e9;for(const v of p){const h=gh(v[0],v[1]);gmin=Math.min(gmin,h);gmax=Math.max(gmax,h);}

  /* 반원 매스 자리: 두 동이 만나는 오목한 틈. 오목 꼭짓점들 중 가장 가까이 모인 무리의 가운데, 바깥 방향은 틈이 열린 쪽.
     못 찾으면 외곽선 원래 값(서쪽 동과 동쪽 동 사이 북쪽 틈)으로 */
  let DC=[91.4,-396.4],DO=[0,1];
  {const cc=[];const ar=area(p);for(let i=0;i<n;i++){const A=p[(i-1+n)%n],B=p[i],C=p[(i+1)%n];const cr=(B[0]-A[0])*(C[1]-B[1])-(B[1]-A[1])*(C[0]-B[0]);if(cr*ar<0)cc.push(i);}// cc = 오목(안으로 꺾인) 꼭짓점
    // 연속한 오목 꼭짓점 2개 이상 + 사이 변이 짧은 무리(틈의 바닥)
    let bestG=null;for(let k=0;k<cc.length;k++){const i=cc[k],j=(i+1)%n;if(!cc.includes(j))continue;const L=Math.hypot(p[j][0]-p[i][0],p[j][1]-p[i][1]);if(L>9)continue;
      const mid=[(p[i][0]+p[j][0])/2,(p[i][1]+p[j][1])/2];const [nx,nz]=nOut(p[i],p[j]);if(!bestG||L>bestG.L)bestG={mid,nx,nz,L};}
    if(bestG&&Math.hypot(bestG.mid[0]-DC[0],bestG.mid[1]-DC[1])<25){DC=bestG.mid;DO=[bestG.nx,bestG.nz];}}
  const DU=[DO[1],-DO[0]],RX=4.6,RZ=6.4;
  const dFront=[DC[0]+DO[0]*(RZ+1.5),DC[1]+DO[1]*(RZ+1.5)];
  const YT0=clamp(gh(dFront[0],dFront[1])+0.12,gmin+0.05,gmax+0.05),YR=YT0+FL*FH,YP=YR+PAR;
  const FMIN=-Math.max(0,Math.ceil((YT0-(gmin-0.6))/FH-0.02));

  const CW=Acc(),CC=Acc(),CG=Acc(),CP=Acc();// 본체: 0 벽돌 아틀라스, 1 석재, 2 유리
  const aoK=(y,g)=>clamp(0.72+0.28*(y-g)/2.2,0.72,1);
  const vUp=y0=>y=>clamp(0.5+(y-y0)/FH*0.5,0.502,0.998);
  const vGr=y0=>y=>clamp((y-y0)/FH*0.5,0.002,0.498);
  const wall=(A,a,c,ya0,yc0,ya1,yc1,vf,kk,ga,gc)=>{const [nx,nz,L]=nOut(a,c);const U=Math.max(1,Math.round(L/BAY));
    const V=(x,z,y,u,g)=>[x,y,z,nx,0,nz,u,vf(y),kk*aoK(y,g)];
    quad(A,V(a[0],a[1],ya0,0,ga),V(c[0],c[1],yc0,U,gc),V(c[0],c[1],yc1,U,gc),V(a[0],a[1],ya1,0,ga));};
  const stone=(A,a,c,ya0,yc0,ya1,yc1,kk,flip)=>{let [nx,nz,L]=nOut(a,c);if(flip){nx=-nx;nz=-nz;}
    const V=(x,z,y,u)=>[x,y,z,nx,0,nz,u/4,y/4,kk];quad(A,V(a[0],a[1],ya0,0),V(c[0],c[1],yc0,L),V(c[0],c[1],yc1,L),V(a[0],a[1],ya1,0));};
  const ring=(A,o,i,y,up,kk)=>{const ny=up?1:-1;for(let k=0;k<o.length;k++){const j=(k+1)%o.length;const P=v=>[v[0],y,v[1],0,ny,0,v[0]/4,v[1]/4,kk];quad(A,P(o[k]),P(o[j]),P(i[j]),P(i[k]));}};
  const roof=(A,poly,height,shade)=>{
    const ix=T.ShapeUtils.triangulateShape(poly.map(v=>new T.Vector2(v[0],v[1])),[]);
    const vertex=v=>[v[0],height,v[1],0,1,0,v[0]/4,v[1]/4,shade];
    for(const [i,j,k] of ix)tri(A,vertex(poly[i]),vertex(poly[j]),vertex(poly[k]));
  };
  let brickWindows=0,hallWindows=0;
  // The brick office wings have individual punched sashes. In the addition the same
  // section instead closes a tall slot between opaque metal piers.
  function windowBay(a,c,out,y0,h,opening,brick){
    const len=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len;
    const [nx,nz]=out;
    const emit=(kind,corners,n)=>{
      const face=kind==="wall",glass=kind==="glass",sill=kind==="sill";
      const group=glass?CG:face&&brick?CW:sill?CC:CP;
      const v=corners.map(([x,y,z])=>{
        const px=a[0]+ux*x+nx*z,pz=a[1]+uz*x+nz*z;
        // Real windows occur in pairs. Stretch the brick jamb regions to either
        // side of each shifted cut, keeping the old atlas's painted glass inside it.
        const lo=(1-UP_WW/BAY)/2,hi=1-lo;
        const brickU=x<=opening.left?lo*x/opening.left:x>=opening.right?
          hi+(1-hi)*(x-opening.right)/(len-opening.right):
          lo+(hi-lo)*(x-opening.left)/(opening.right-opening.left);
        const u=glass ? .65+.25*(x-opening.left)/(opening.right-opening.left) : face&&brick?brickU:x/4;
        const v=glass?.20+.58*(y-opening.bottom)/(opening.top-opening.bottom):face&&brick?vUp(y0)(y0+y):y/4;
        const shade=glass?(brick?.66:.94):face?.94:kind==="reveal"?.61:sill?.83:brick?.30:.52;
        return [px,y0+y,pz,ux*n[0]+nx*n[2],n[1],uz*n[0]+nz*n[2],u,v,shade];
      });
      quad(group,...v);
    };
    FacadeOpening.surround(emit,len,h,opening);
    windowBays.add(emit,opening);
    if(brick)brickWindows++;else hallWindows++;
  }
  // 구관은 6층 교수동과 그 옆의 낮은 벽돌 동으로 중정을 둘러싼다.
  const lowerFloors=3;
  for(const [poly,levels] of [[clipWing(p,0,towerX,false),lowerFloors],[clipWing(p,0,towerX,true),FL]]){
    const inner=inset(poly,0.35,s),edge=inset(poly,-0.06,s),top=YT0+levels*FH;
    const vPar=y=>0.5+(0.27+clamp((y-top)/PAR,0,1)*0.44)/FH*0.5;
    for(let i=0;i<poly.length;i++){
      const j=(i+1)%poly.length,a=poly[i],c=poly[j],ga=gh(...a),gc=gh(...c);
      for(let f=FMIN;f<levels;f++){
        const y0=YT0+f*FH,y1=y0+FH,a0=Math.max(y0,ga-0.6),c0=Math.max(y0,gc-0.6);
        if(a0>=y1-0.05&&c0>=y1-0.05)continue;
        const [nx,nz,len]=nOut(a,c);
        const outside=!pip((a[0]+c[0])/2+nx*.5,(a[1]+c[1])/2+nz*.5,p);
        if(window.FacadeOpening&&f>=1&&len>9&&outside&&Math.max(a0,c0)<=y0+.01){
          const bays=Math.max(2,Math.round(len/BAY)),width=len/bays;
          for(let k=0;k<bays;k++){
            const at=x=>[a[0]+(c[0]-a[0])*x/bays,a[1]+(c[1]-a[1])*x/bays];
            // In the photographed top row, the number occupies a blind brick bay.
            const mid=at(k+.5);
            if(f===FL-1 && Math.hypot(mid[0]-97.35,mid[1]+409.5)<2.1){
              const strips=Math.ceil(width/.43);
              for(let i=0;i<strips;i++){
                const left=at(k+i/strips),right=at(k+(i+1)/strips);
                const v=(q,y,u)=>[q[0],y,q[1],nx,0,nz,u,vUp(y0)(y),.98];
                quad(CW,v(left,y0,.018),v(right,y0,.134),v(right,y1,.134),v(left,y1,.018));
              }
              continue;
            }
            const half=UP_WW/BAY*width*(k%6===5?.41:.52);
            const center=width*(k%2===0?.59:.41);
            windowBay(at(k),at(k+1),[nx,nz],y0,FH,{left:center-half,right:center+half,
              bottom:UP_W0-.14,top:Math.min(UP_W1+.02,FH-.32),depth:.30,frame:.055,frameDepth:.075,
              verticals:[.5],horizontals:[.75],sillProjection:.085,sillThickness:.055},true);
          }
        }else wall(CW,a,c,Math.min(a0,y1),Math.min(c0,y1),y1,y1,f<=0?vGr(y0):vUp(y0),f<=0?.95:1,ga,gc);
      }
      // 구관 준공사진에서 교수동 상층과 낮은 동의 창 둘씩을 함께 덮는 밝은 인방.
      const [nx,nz,L]=nOut(a,c),bays=Math.round(L/BAY);
      if(bays>=4 && Math.abs(a[0]-towerX)+Math.abs(c[0]-towerX)>.05){
        const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
        for(let k=0;k+1<bays;k+=3){
          const t=(k+1)/bays;
          const q=[a[0]+t*(c[0]-a[0])+nx*.12,a[1]+t*(c[1]-a[1])+nz*.12];
          box(CC,q,top-FH+2.64,(1+UP_WW/BAY)*L/bays,.15,.40,ry,1.12);
        }
      }
      wall(CW,a,c,top,top,top+PAR,top+PAR,vPar,.98,top-3,top-3);
      stone(CC,inner[i],inner[j],top+.1,top+.1,top+PAR,top+PAR,.8,true);
      stone(CC,edge[i],edge[j],top+PAR-.22,top+PAR-.22,top+PAR,top+PAR,.96);
    }
    ring(CC,edge,inner,top+PAR,true,1);roof(CC,inner,top+.1,.62);
  }

  // The old SK entrance in the SNU campus photograph is recessed behind a broad white
  // canopy on round columns. Follow the north brick tower edge carrying the original 58.
  {
    const a=[94.5,-409.95],b=[113.35,-408.63],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len,angle=Math.atan2(tz,tx);
    const point=(u,d)=>[a[0]+tx*u+tz*d,a[1]+tz*u-tx*d];
    const y=gh(...point(len*.51,3.4))+4.24;
    box(CC,point(len*.5,1.70),y,len,.37,3.77,angle,1.18);
    for(const u of [len*.20,len*.76]){
      const p=point(u,2.91),floor=gh(...p)-.08;
      for(let j=0;j<10;j++){
        const vert=(t,h,uv)=>[p[0]+.28*Math.cos(t),h,p[1]+.28*Math.sin(t),
          Math.cos(t),0,Math.sin(t),uv,h/4,1.08];
        const l=j*2*Math.PI/10,r=(j+1)*2*Math.PI/10;
        quad(CC,vert(l,floor,0),vert(r,floor,.07),vert(r,y,.07),vert(l,y,0));
      }
    }
    for(let j=0;j<5;j++){
      const l=point(len*(.26+.088*j),.025),r=point(len*(.348+.088*j),.025);
      const floor=Math.min(gh(...l),gh(...r))+.055;
      const vert=(p,y,u,v)=>[p[0],y,p[1],tz,0,-tx,u,v,.76];
      quad(CG,vert(l,floor,.63,.10),vert(r,floor,.84,.10),vert(r,y,.84,.82),vert(l,y,.63,.82));
      box(CP,l,floor,.078,y-floor,.11,angle,.69);
    }
  }

  // 2008년 경영대 배치도의 부채꼴. 동쪽 중정으로 굽은 두 층의 수직 창살과
  // 그 뒤로 물러난 상부의 연속창은 외벽과 지붕 양쪽에 별도 윤곽을 가진다.
  const front=(t,bulge)=>{
    const x=81.6+(91.1-81.6)*t+bulge*4*t*(1-t);
    return [x,-368.9+27.3*t];
  };
  const back=[[76.9,-341.6],[62.2,-346.8],[62.6,-351.5],[64.1,jointZ]];
  const hallBase=gh(91,-355)+.08;
  const lobby=hallBase+3.95, gallery=lobby+8.45, hallTop=gallery+3.45;
  const segments=18;
  const outline=bulge=>Array.from({length:segments+1},(_,j)=>front(j/segments,bulge)).concat(back);
  const floor=outline(4.0),upper=outline(1.45);
  for(let i=segments;i<floor.length;i++){
    const j=(i+1)%floor.length,a=floor[i],c=floor[j];
    stone(CP,a,c,Math.min(gh(...a)-.55,hallBase),Math.min(gh(...c)-.55,hallBase),hallTop,hallTop,.94);
  }
  const glazing=(a,c,y0,y1)=>{
    const [nx,nz]=nOut(a,c);
    const vertex=(p,y,u,v)=>[p[0],y,p[1],nx,0,nz,u,v,1.05];
    quad(CG,vertex(a,y0,0,0),vertex(c,y0,1,0),vertex(c,y1,1,1),vertex(a,y1,0,1));
  };
  for(let i=0;i<segments;i++){
    const t=i/segments,u=(i+1)/segments,a=front(t,4.0),c=front(u,4.0);
    const [nx,nz,len]=nOut(a,c),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
    const mid=[(a[0]+c[0])/2,(a[1]+c[1])/2],at=d=>[mid[0]+nx*d,mid[1]+nz*d];
    const lobbyA=front(t,3.45),lobbyC=front(u,3.45);
    glazing(lobbyA,lobbyC,Math.min(hallBase,gh(...lobbyA)-.3),lobby);
    const piers=[.78,.45,.30,.84,.55,.37,.69,.92,.40,.51,.63,.36,.89,.32,.45,.75,.51,.92];
    const faceWidth=piers[i];
    for(let fl=0;fl<2;fl++){
      const y=lobby+fl*4.225;
      if(window.FacadeOpening){
        const nextWidth=piers[(i+1)%piers.length];
        windowBay(a,c,[(c[1]-a[1])/len,-(c[0]-a[0])/len],y,4.225,{
          left:faceWidth/2,right:len-nextWidth/2,bottom:.20,top:4.08,depth:.26,
          frame:.055,frameDepth:.075,horizontals:fl===1&&i%3===1?[.74]:[]},false);
      }else{
        glazing(a,c,y,y+4.225);
        box(CP,at(.14),y,len+.04,.29,.40,ry,.91);
        box(CP,at(.15),y+.18,faceWidth,4.005,.43,ry,.94);
      }
    }
    box(CP,at(.24),lobby-.1,len+.06,.22,1.05,ry,1.0);
    const ua=upper[i],uc=upper[i+1];
    glazing(ua,uc,gallery,hallTop-.55);
    stone(CP,ua,uc,hallTop-.55,hallTop-.55,hallTop,hallTop,1);
  }
  roof(CP,floor,gallery,.81);roof(CP,upper,hallTop,.96);
  /* 반원 매스: 돌 2개 층, 유리 1개 층(둘레), 처마. 앞(틈이 열린 쪽) 1층에 깊이 들인 입구 */
  const NS=28,TE=Math.PI*4/NS,DEP=2.6,DH=3.2;// TE 는 조각 경계와 맞춰 틈이 안 생기게
  const Y1=YT0+2*FH,Y2=YT0+3*FH,Y3=Y2+0.75;
  const DP=t=>[DC[0]+DU[0]*RX*Math.sin(t)+DO[0]*RZ*Math.cos(t),DC[1]+DU[1]*RX*Math.sin(t)+DO[1]*RZ*Math.cos(t)];
  const DN=t=>{const a=Math.sin(t)/RX,c=Math.cos(t)/RZ,l=Math.hypot(a,c);return [(DU[0]*a+DO[0]*c)/l,(DU[1]*a+DO[1]*c)/l];};
  let arc=0;const arcU=[0];for(let k=0;k<NS;k++){const t0=-Math.PI/2+Math.PI*k/NS,t1=t0+Math.PI/NS;const P0=DP(t0),P1=DP(t1);arc+=Math.hypot(P1[0]-P0[0],P1[1]-P0[1]);arcU.push(arc);}
  for(let k=0;k<NS;k++){const t0=-Math.PI/2+Math.PI*k/NS,t1=t0+Math.PI/NS;const P0=DP(t0),P1=DP(t1),N0=DN(t0),N1=DN(t1);
    const g0=gh(P0[0],P0[1])-0.6,g1=gh(P1[0],P1[1])-0.6;const front=Math.abs((t0+t1)/2)<TE;
    const S=(A,ya0,yb0,ya1,yb1,uf,vf,kk)=>quad(A,[P0[0],ya0,P0[1],N0[0],0,N0[1],uf(0),vf(ya0),kk],[P1[0],yb0,P1[1],N1[0],0,N1[1],uf(1),vf(yb0),kk],[P1[0],yb1,P1[1],N1[0],0,N1[1],uf(1),vf(yb1),kk],[P0[0],ya1,P0[1],N0[0],0,N0[1],uf(0),vf(ya1),kk]);
    const uS=e=>(arcU[k]+(arcU[k+1]-arcU[k])*e)/4,vS=y=>y/4;
    const lo=front?YT0+DH:Math.min(g0,g1,YT0);S(CC,front?lo:Math.min(g0,YT0),front?lo:Math.min(g1,YT0),Y1,Y1,uS,vS,0.95);
    const uG=e=>(arcU[k]+(arcU[k+1]-arcU[k])*e)/1.6,vG=y=>clamp((y-Y1)/FH,0.002,0.998);S(CG,Y1,Y1,Y2,Y2,uG,vG,1);
    S(CC,Y2,Y2,Y3,Y3,uS,vS,1);
    // 돌 층 사이 가는 줄눈 띠(1층 위): 살짝 내민 띠
    const M0=[P0[0]+N0[0]*0.08,P0[1]+N0[1]*0.08],M1=[P1[0]+N1[0]*0.08,P1[1]+N1[1]*0.08];
    quad(CC,[M0[0],YT0+FH-0.1,M0[1],N0[0],0,N0[1],uS(0),0,0.9],[M1[0],YT0+FH-0.1,M1[1],N1[0],0,N1[1],uS(1),0,0.9],[M1[0],YT0+FH+0.1,M1[1],N1[0],0,N1[1],uS(1),0.05,0.9],[M0[0],YT0+FH+0.1,M0[1],N0[0],0,N0[1],uS(0),0.05,0.9]);
    // 처마 윗면(가장자리 띠)과 유리 위아래 돌 턱 밑면
    const C0=[DC[0]+(P0[0]-DC[0])*0.9,DC[1]+(P0[1]-DC[1])*0.9],C1=[DC[0]+(P1[0]-DC[0])*0.9,DC[1]+(P1[1]-DC[1])*0.9];
    quad(CC,[P0[0],Y3,P0[1],0,1,0,P0[0]/4,P0[1]/4,1],[P1[0],Y3,P1[1],0,1,0,P1[0]/4,P1[1]/4,1],[C1[0],Y3,C1[1],0,1,0,C1[0]/4,C1[1]/4,1],[C0[0],Y3,C0[1],0,1,0,C0[0]/4,C0[1]/4,1]);
    quad(CC,[C0[0],Y3-0.35,C0[1],0,1,0,C0[0]/4,C0[1]/4,0.7],[C1[0],Y3-0.35,C1[1],0,1,0,C1[0]/4,C1[1]/4,0.7],[DC[0],Y3-0.35,DC[1],0,1,0,0,0,0.7],[DC[0],Y3-0.35,DC[1],0,1,0,0,0,0.7]);
    quad(CC,[C0[0],Y3,C0[1],-N0[0],0,-N0[1],0,0,0.8],[C1[0],Y3,C1[1],-N1[0],0,-N1[1],0.2,0,0.8],[C1[0],Y3-0.35,C1[1],-N1[0],0,-N1[1],0.2,0.1,0.8],[C0[0],Y3-0.35,C0[1],-N0[0],0,-N0[1],0,0.1,0.8]);}
  // 둥근 천창: 처마 안 낮은 원뿔 유리 + 돌 턱
  const SC=[DC[0]+DO[0]*RZ*0.42,DC[1]+DO[1]*RZ*0.42],SR=Math.min(RX,RZ)*0.55,SY=Y3-0.35;
  for(let k=0;k<20;k++){const a0=k/20*Math.PI*2,a1=(k+1)/20*Math.PI*2;const A0=[SC[0]+Math.cos(a0)*SR,SC[1]+Math.sin(a0)*SR],A1=[SC[0]+Math.cos(a1)*SR,SC[1]+Math.sin(a1)*SR];
    const B0=[SC[0]+Math.cos(a0)*(SR+0.3),SC[1]+Math.sin(a0)*(SR+0.3)],B1=[SC[0]+Math.cos(a1)*(SR+0.3),SC[1]+Math.sin(a1)*(SR+0.3)];
    quad(CC,[A0[0],SY+0.35,A0[1],Math.cos(a0),0.3,Math.sin(a0),0,0,0.95],[A1[0],SY+0.35,A1[1],Math.cos(a1),0.3,Math.sin(a1),0.2,0,0.95],[A1[0],SY+0.7,A1[1],0,1,0,0.2,0.1,0.95],[A0[0],SY+0.7,A0[1],0,1,0,0,0.1,0.95]);
    quad(CC,[B0[0],SY,B0[1],Math.cos(a0),0,Math.sin(a0),0,0,0.9],[B1[0],SY,B1[1],Math.cos(a1),0,Math.sin(a1),0.2,0,0.9],[B1[0],SY+0.7,B1[1],Math.cos(a1),0,Math.sin(a1),0.2,0.2,0.9],[B0[0],SY+0.7,B0[1],Math.cos(a0),0,Math.sin(a0),0,0.2,0.9]);
    quad(CC,[A0[0],SY+0.7,A0[1],0,1,0,0,0,1],[A1[0],SY+0.7,A1[1],0,1,0,0.1,0,1],[B1[0],SY+0.7,B1[1],0,1,0,0.1,0.1,1],[B0[0],SY+0.7,B0[1],0,1,0,0,0.1,1]);
    tri(CG,[A0[0],SY+0.7,A0[1],Math.cos(a0)*0.4,1,Math.sin(a0)*0.4,k/20*4,0.1,1],[A1[0],SY+0.7,A1[1],Math.cos(a1)*0.4,1,Math.sin(a1)*0.4,(k+1)/20*4,0.1,1],[SC[0],SY+1.9,SC[1],0,1,0,(k+0.5)/20*4,0.8,1.1]);}
  // 깊이 들인 입구: 양옆 벽, 안쪽 유리문 벽, 천장, 바닥, 위 돌 인방
  {const PL=DP(-TE),PR=DP(TE),BL=[PL[0]-DO[0]*DEP,PL[1]-DO[1]*DEP],BR=[PR[0]-DO[0]*DEP,PR[1]-DO[1]*DEP];const yb=YT0-0.05,yt=YT0+DH;
    const side=(P,B,sgn)=>{const nx=DU[0]*sgn,nz=DU[1]*sgn;quad(CC,[P[0],yb,P[1],nx,0,nz,0,yb/4,0.75],[B[0],yb,B[1],nx,0,nz,DEP/4,yb/4,0.62],[B[0],yt,B[1],nx,0,nz,DEP/4,yt/4,0.62],[P[0],yt,P[1],nx,0,nz,0,yt/4,0.75]);};
    side(PL,BL,1);side(PR,BR,-1);
    const W=Math.hypot(BR[0]-BL[0],BR[1]-BL[1]);const nG=Math.max(2,Math.round(W/1.6));
    quad(CG,[BL[0],yb,BL[1],DO[0],0,DO[1],0,0.002,0.85],[BR[0],yb,BR[1],DO[0],0,DO[1],nG,0.002,0.85],[BR[0],yt-0.1,BR[1],DO[0],0,DO[1],nG,0.95,0.85],[BL[0],yt-0.1,BL[1],DO[0],0,DO[1],0,0.95,0.85]);
    quad(CC,[PL[0],yt,PL[1],0,-1,0,0,0,0.5],[PR[0],yt,PR[1],0,-1,0,1,0,0.5],[BR[0],yt,BR[1],0,-1,0,1,1,0.5],[BL[0],yt,BL[1],0,-1,0,0,1,0.5]);
    quad(CC,[PL[0],YT0+0.02,PL[1],0,1,0,PL[0]/4,PL[1]/4,0.85],[PR[0],YT0+0.02,PR[1],0,1,0,PR[0]/4,PR[1]/4,0.85],[BR[0],YT0+0.02,BR[1],0,1,0,BR[0]/4,BR[1]/4,0.8],[BL[0],YT0+0.02,BL[1],0,1,0,BL[0]/4,BL[1]/4,0.8]);
    // 앞 계단 세 단(지면이 낮으면): 입구 앞 반원 바깥
    const gF=gh(dFront[0],dFront[1]);const steps=clamp(Math.round((YT0-gF)/0.16),0,6);
    const fc=[DC[0]+DO[0]*RZ,DC[1]+DO[1]*RZ],ryS=Math.atan2(DU[1],DU[0]);
    for(let k=0;k<steps;k++){const off=0.21+0.42*k,top=YT0-(k+1)*(YT0-gF)/(steps+1);// 가까운 단이 높다
      box(CC,[fc[0]+DO[0]*off,fc[1]+DO[1]*off],gF-0.3,W+1.6+k*0.5,top-gF+0.3,0.42,ryS,0.9);}
  }

  /* 세부(시야 거리 밖에서만 숨김): 삼각 돌출창, 옥상 설비 */
  const XC=Acc(),XG=Acc();let nBay=0;
  const nearDrum=(x,z)=>Math.hypot(x-DC[0],z-DC[1])<RX+RZ*0.6+2;
  for(let i=0;i<n;i++){const a=p[i],c=p[(i+1)%n];const [nx,nz,L]=nOut(a,c);if(L<11)continue;
    if(L>28)continue;
    const cnt=1;const ux=(c[0]-a[0])/L,uz=(c[1]-a[1])/L;
    for(let k=0;k<cnt;k++){const t=(k+0.5)/cnt;let mx=a[0]+(c[0]-a[0])*t,mz=a[1]+(c[1]-a[1])*t;
      if(nearDrum(mx,mz))continue;
      // 바깥이 이웃 벽에 막히면(좁은 틈) 건너뜀
      if(pip(mx+nx*3,mz+nz*3,p))continue;
      const w=2.4,dp=1.05,y0=YT0+FH-0.15,y1=YT0+(mx<towerX?lowerFloors:FL)*FH-0.35;const gm=gh(mx,mz);if(gm>y0-0.5)continue;
      const La=[mx-ux*w/2+nx*0.03,mz-uz*w/2+nz*0.03],Ra=[mx+ux*w/2+nx*0.03,mz+uz*w/2+nz*0.03],Ap=[mx+nx*dp,mz+nz*dp];
      const face=(P,Q)=>{let fx=Q[1]-P[1],fz=-(Q[0]-P[0]);const fl=Math.hypot(fx,fz);fx/=fl;fz/=fl;if(fx*nx+fz*nz<0){fx=-fx;fz=-fz;}
        const vf=y=>(y-YT0)/FH;quad(XG,[P[0],y0,P[1],fx,0,fz,0,vf(y0),1],[Q[0],y0,Q[1],fx,0,fz,1,vf(y0),1],[Q[0],y1,Q[1],fx,0,fz,1,vf(y1),1],[P[0],y1,P[1],fx,0,fz,0,vf(y1),1]);
        // 위아래 석재 캡 옆면
        for(const [ya,yb2] of [[y1,y1+0.32],[y0-0.3,y0]])quad(XC,[P[0],ya,P[1],fx,0,fz,0,ya/4,0.95],[Q[0],ya,Q[1],fx,0,fz,0.4,ya/4,0.95],[Q[0],yb2,Q[1],fx,0,fz,0.4,yb2/4,0.95],[P[0],yb2,P[1],fx,0,fz,0,yb2/4,0.95]);};
      face(La,Ap);face(Ap,Ra);
      // 모서리 짙은 세로 틀(앞 꼭짓점): 가는 석재 대신 유리 틀이 텍스처에 있으므로 캡만
      tri(XC,[La[0],y1+0.32,La[1],0,1,0,La[0]/4,La[1]/4,1],[Ra[0],y1+0.32,Ra[1],0,1,0,Ra[0]/4,Ra[1]/4,1],[Ap[0],y1+0.32,Ap[1],0,1,0,Ap[0]/4,Ap[1]/4,1]);
      tri(XC,[La[0],y0-0.3,La[1],0,-1,0,La[0]/4,La[1]/4,0.6],[Ra[0],y0-0.3,Ra[1],0,-1,0,Ra[0]/4,Ra[1]/4,0.6],[Ap[0],y0-0.3,Ap[1],0,-1,0,Ap[0]/4,Ap[1]/4,0.6]);
      nBay++;}}
  // 옥상: 계단실, 물탱크, 실외기
  const roofY=v=>YT0+(v[0]<towerX?lowerFloors:FL)*FH+.1;const roofSpots=[];
  {const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);sd=5858;
    const ry0=Math.atan2(p[1][1]-p[0][1],p[1][0]-p[0][0]);
    const tryPut=r=>{for(let k=0;k<60;k++){const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0);if(!pip(x,z,qr)||nearDrum(x,z)||Math.abs(x-towerX)<r+.5)continue;let ok=pip(x+r,z,qr)&&pip(x-r,z,qr)&&pip(x,z+r,qr)&&pip(x,z-r,qr);
        if(ok)for(let i=0;i<qr.length;i++){const A=qr[i],B=qr[(i+1)%qr.length];const dx=B[0]-A[0],dz=B[1]-A[1],L2=dx*dx+dz*dz;const t=clamp(((x-A[0])*dx+(z-A[1])*dz)/L2,0,1);if(Math.hypot(A[0]+dx*t-x,A[1]+dz*t-z)<r+1.2){ok=false;break;}}
        if(ok&&roofSpots.some(s2=>Math.hypot(s2[0]-x,s2[1]-z)<s2[2]+r+0.8))ok=false;if(ok){roofSpots.push([x,z,r]);return [x,z];}}return null;};
    for(const r of [3.2,3.2]){const v=tryPut(r);if(v)box(XC,v,roofY(v),4.6,3.2,3.8,ry0,0.92);}
    {const v=tryPut(2);if(v){box(XC,v,roofY(v),3.2,0.45,2.4,ry0,0.8);box(XC,v,roofY(v)+0.45,2.8,1.9,2.0,ry0,1.04);}}
    for(let k=0;k<5;k++){const v=tryPut(1.8);if(!v)break;for(let j=-1;j<=1;j++)box(XC,[v[0]+Math.cos(ry0)*j*1.2,v[1]+Math.sin(ry0)*j*1.2],roofY(v),1.0,0.95,0.75,ry0,0.86);}}

  /* 재질, 메시 */
  const S=MOBILE?256:512;
  const MW=addFillLight(new T.MeshLambertMaterial({color:"#c5b8b3",map:facadeAtlas(S,false),vertexColors:true,emissive:0xffd59a,emissiveMap:facadeAtlas(128,true),emissiveIntensity:0}),U_FILL);
  const MC=addFillLight(new T.MeshLambertMaterial({color:"#ffffff",map:stoneTex(),vertexColors:true}),U_FILL);
  const gT=glassTex(false),gL=glassTex(true);
  const MG=new T.MeshPhongMaterial({color:"#ffffff",map:gT,vertexColors:true,specular:0x667788,shininess:60,emissive:0xffd59a,emissiveMap:gL,emissiveIntensity:0});
  const MP=addFillLight(new T.MeshLambertMaterial({color:0x9298a7,map:MC.map,vertexColors:true}),U_FILL);
  const {far:geo,permanent,detailed}=windowBays.models([[CW,0],[CC,1],[CG,2],[CP,3]]);
  if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=[MW,MC,MG,MP];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.skHall=1;m.updateMatrixWorld(true);
  const updateFacade=FacadeOpening.streamFacade(b,geo,permanent,MOBILE?110:170,
    ()=>BuildingGeometry.distanceToBuilding(b),detailed,count=>{API.stats.nearBodyTriangles=count;});
  // Cast numerals on the old, tall brick wing, on the entry-facing wall.
  const lettering={};
  window.CampusInscriptions?.place(lettering,"58-tower",[97.35,-409.66],[.064,-.998],YT0+FL*FH-2.13,1.40,.91);
  window.CampusInscriptions?.mount(m,lettering);
  const det=new T.Mesh(toGeo([[XC,0],[XG,1]]),[MC,MG]);det.name="sk-hall-detail";det.castShadow=true;det.receiveShadow=true;m.add(det);

  b.fl=FL;b.h=FL*FH+PAR;b.ground=gmin;b.top=YP;b.H=YP-gmin;if(b.labelS)b.labelS.position.y=b.top+5;
  b.floorSource="서울시 건축물대장 구관 지상 6층·17.42m, 정림건축 준공자료";
  b.skHall={YT0,YR};

  /* 매 0.3초: 세부 거리 숨김, 밤 창문, 채움빛 */
  const NEAR=MOBILE?450:700,CX=b.c[0],CZ=b.c[1];let hemi=null;
  const tick=()=>{try{updateFacade();const c=G.camera.position,d=Math.hypot(c.x-CX,c.z-CZ);det.visible=d<NEAR&&m.visible&&!b.collapsed;
    const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;MW.emissiveIntensity=e*1.1;MG.emissiveIntensity=e*0.9;
    if(!hemi)G.scene.traverse(o=>{if(o.isHemisphereLight&&!hemi)hemi=o;});
    if(hemi){const fk=(window.BUILDINGS&&BUILDINGS.fillK)||1.4;U_FILL.value.copy(hemi.color).lerp(hemi.groundColor,0.35).multiplyScalar(hemi.intensity*fk);}
    API.stats.draws=(m.visible?4:0)+(det.visible?2:0);}catch(err){}};
  setInterval(tick,300);tick();
  API.mesh=m;API.detail=det;
  API.stats=Object.assign(API.stats,{YT0:+YT0.toFixed(2),lower:-FMIN,YR:+YR.toFixed(2),ground:[+gmin.toFixed(2),+gmax.toFixed(2)],bays:nBay,drum:[+DC[0].toFixed(1),+DC[1].toFixed(1),+DO[0].toFixed(2),+DO[1].toFixed(2)],
    hallBays:segments,brickWindows,hallWindows,roofKit:roofSpots.length,tris:(geo.index.count+det.geometry.index.count)/3,tex:S});
  API.ready=true;console.log("[SKH]",JSON.stringify(API.stats));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=window.BuildQueue?BuildQueue.wrap("SKH",{dong:"58"},()=>{try{build();}catch(e){console.warn("[SKH]",e);API.error=String(e);}}):()=>{try{build();}catch(e){console.warn("[SKH]",e);API.error=String(e);}};
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
