/* 300동 유회진 학술정보관 (b300.js) — 2026-11-29
   index.html 이 campus.json 외곽선으로 만든 b.mesh 를 사진과 공개 자료에 맞춘 절차 모델로 바꿔 쓴다.
   외곽선(b.p), 충돌, 길찾기, 건물 카드, 부수기는 그대로(b.mesh 를 그대로 쓰고 지오메트리, 재질만 바꿈).
   - 근거(project/memory/gwanak-buildings.md 2-3절): 대한건축사협회 『건축사』 설계자 작품 소개(https://kiramonthly.com/668, 2020.1):
     설계 이성관(한울건축), 2016.8~2018.11 공사, 지하 1층 지상 6층, 연면적 7,793㎡, 외부 마감 저반사 로이복층유리, 포세린 타일, IPE 나무,
     "타일과 유리가 수직적인 불규칙한 패턴", 고층부는 신공학관 축선을 따르고 상층 매스는 관악산을 가리지 않게 최소화,
     지하 1층~지상 3층이 바깥 길과 단차 없이 이어짐. 사용자 항공 사진(참고만): 짙은 회색 몸통, 1층 나무 띠, 지붕 태양광, 앞쪽 곡면 저층부.
   - 형태: 외곽선을 남북으로 긴 본동(x142~172, z1186~1230, 지면 최저점 + 30m)과 남서쪽 곡면 저층부(지하 1층~지상 3층, 옥상 데크)로 나눔(추정).
   - 재질 1개(MeshStandard, 아틀라스 1024² 캔버스): 포세린과 로이유리는 바닥부터 지붕까지 폭이 다른 세로열을 이루며, 단면·줄눈·환기구를 지오메트리로 제작,
     IPE 나무 루버(tex/b300-wood.jpg), 태양광 패널, 저층부 유리·데크 층단과 목재 난간, 옥상 녹지, 데크. 유리는 Render.envMap 반사 + 프레넬 하늘빛.
     두 JPEG 는 가까이(900m) 올 때 불러와 아틀라스에 그려 넣는다(그 전엔 같은 색의 절차 무늬).
   - 그리기 호출 1(가까이, 멀리 모두). 700m(휴대폰 450m) 밖은 창틀·포세린 단면, 목재 날, 실외기와 난간 기둥을 생략한 모델, 1700m 밖 숨김.
   - ?b300=0 이면 아무것도 안 한다(buildings.js 도 이때는 300동을 평소대로 짓는다).
   API: window.B300 = { ready, off, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.B300={ready:false,off:QS.get("b300")==="0",stats:{}};
if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const NEAR=MOBILE?450:700,HIDE=1700,LOADR=900,FL=4.2,CELL=9.6;

// 덩어리(campus.json 좌표: x 동쪽, z 남쪽). 외곽선(OSM '유회진학술정보관 (300동)')을 둘로 나눔
const MAIN=[[142.5,1186.4],[157.3,1186.7],[157.5,1193.1],[172.1,1193.2],[171.2,1229.5],[141.9,1229.5],[141.9,1209.8],[142.2,1191.3]];
const POD=[[141.9,1229.5],[161.8,1229.4],[160.5,1245.0],[158.3,1251.6],[155.1,1255.4],[148.4,1257.6],[142.4,1255.0],[140.1,1252.5],[122.7,1250.2],[123.6,1243.7],[134.8,1235.0],[141.9,1219.6]];

/* ───────── 아틀라스(flipY=false, v=0 이 위) ───────── */
const R={number:[0,.50,.50,.625],fac:[[0,0,0.5,0.25],[0,0.25,0.5,0.5],[0,0.75,0.5,1],[0.5,0.75,1,1]],wood:[0.5,0,0.75,0.25],solar:[0.75,0,1,0.25],
  stone:[0,.625,.5,.75],plain:[0.5,0.25,0.75,0.5],dark:[0.75,0.25,1,0.5],green:[0.5,0.5,0.75,0.75],deck:[0.75,0.5,1,0.75]};
let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
function cv(n){const c=document.createElement("canvas");c.width=c.height=n;return [c,c.getContext("2d")];}
function paint(S,imgs,mg,rg,eg){const k=256/S,px=r=>[r[0]*S,r[1]*S,(r[2]-r[0])*S,(r[3]-r[1])*S];sd=3001;
  const RM=(G_,B_,x,y,w,h)=>{if(!rg)return;rg.fillStyle=`rgb(0,${G_},${B_})`;rg.fillRect(x*k,y*k,Math.max(1,w*k),Math.max(1,h*k));};
  const fill=(r,c,G_,B_)=>{const [x,y,w,h]=px(r);mg.fillStyle=c;mg.fillRect(x,y,w,h);RM(G_,B_,x,y,w,h);return [x,y,w,h];};
  const noise=(x,y,w,h,a)=>{for(let n=0;n<w*h/60;n++){const v=rnd()<0.5?0:255;mg.fillStyle=`rgba(${v},${v},${v},${rnd()*a})`;mg.fillRect(x+rnd()*w,y+rnd()*h,2,2);}};
  const pat=(img,x,y,w,h,tw)=>{const [c2,g2]=cv(Math.max(8,Math.round(tw)));g2.drawImage(img,0,0,c2.width,c2.height);const p=mg.createPattern(c2,"repeat");
    mg.save();mg.translate(x,y);mg.fillStyle=p;mg.fillRect(0,0,w,h);mg.restore();};
  // Material-only swatches; location and width of every exterior joint come from geometry.
  {const [x,y,w,h]=fill(R.fac[0],"#5e6064",170,19);
    if(imgs.tile){pat(imgs.tile,x,y,w,h,w);mg.fillStyle="rgba(89,90,94,.73)";mg.fillRect(x,y,w,h);}else noise(x,y,w,h,.06);}
  for(const [j,r] of R.fac.slice(1).entries()){const [x,y,w,h]=fill(r,"#516e86",38,130);
    const gr=mg.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,["#a1bace","#89a8bf","#95b2c6"][j]);
    gr.addColorStop(1,["#7896aa","#708b9c","#809ba8"][j]);mg.fillStyle=gr;mg.fillRect(x,y,w,h);
    if(eg&&j!==1){eg.fillStyle=j===0?"#767160":"#524f45";eg.fillRect(x*k+1,y*k+1,w*k-2,h*k-2);}}
  // Applied white numerals on the upper southwest corner, on a clear atlas swatch.
  {const [x,y,w,h]=px(R.number);mg.clearRect(x,y,w,h);mg.textAlign="center";mg.textBaseline="middle";
    mg.font="600 "+Math.round(h*.89)+"px Arial";mg.fillStyle="#e6e8e8";mg.fillText("300",x+w/2,y+h*.54);RM(178,9,x,y,w,h);}
  {const [x,y,w,h]=fill(R.stone,"#999382",232,1);
    if(imgs.stone)pat(imgs.stone,x,y,w,h,h);else noise(x,y,w,h,.42);}
  // 2) IPE 나무 루버(1층 띠)
  // 카카오 로드뷰 1213023465(2026-08): 볕에 바랜 밝은 황갈색 목재다. 새 목재의 붉은 기를 덮는다.
  {const [x,y,w,h]=fill(R.wood,"#9a7450",200,0);if(imgs.wood){pat(imgs.wood,x,y,w,h,w);mg.fillStyle="rgba(192,155,116,.74)";mg.fillRect(x,y,w,h);}else for(let i=0;i<w;i+=w/24){mg.fillStyle=`hsl(${26+rnd()*8},${32+rnd()*10}%,${42+rnd()*9}%)`;mg.fillRect(x+i,y,w/24-2,h);}}
  // 3) 태양광 패널: 짙은 청색 셀 + 은색 테
  {const [x,y,w,h]=fill(R.solar,"#c9ced3",90,200);const cw=w/6,ch=h/10;for(let j=0;j<10;j++)for(let i=0;i<6;i++){const L=17+rnd()*6;mg.fillStyle=`hsl(222,48%,${L}%)`;mg.fillRect(x+i*cw+1,y+j*ch+1,cw-2,ch-2);RM(45,150,x+i*cw+1,y+j*ch+1,cw-2,ch-2);}}
  {const [x,y,w,h]=fill(R.plain,"#e4e4e0",190,0);noise(x,y,w,h,0.08);}
  {const [x,y,w,h]=fill(R.dark,"#33373a",120,140);noise(x,y,w,h,0.06);}
  {const [x,y,w,h]=fill(R.green,"#5f8f4a",230,0);for(let n=0;n<900;n++){mg.fillStyle=`hsl(${85+rnd()*30},${30+rnd()*25}%,${25+rnd()*22}%)`;mg.fillRect(x+rnd()*w,y+rnd()*h,3+rnd()*5,3+rnd()*5);}}
  {const [x,y,w,h]=fill(R.deck,"#9a7458",200,0);for(let i=0;i<h;i+=h/16){mg.fillStyle=`rgba(40,20,10,${0.25+rnd()*0.2})`;mg.fillRect(x,y+i,w,1.5);}}}
function atlas(){const S=MOBILE?512:1024;const [mc,mg]=cv(S),[rc,rg]=cv(256),[ec,eg]=cv(256);eg.fillStyle="#000";eg.fillRect(0,0,256,256);
  const mk=(c,srgb)=>{const t=new T.CanvasTexture(c);t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
  // 사진을 받기 전후로 재질과 발광 영역은 같다. 색상만 다시 보낸다.
  paint(S,{},mg,rg,eg);
  const A={map:mk(mc,true),rm:mk(rc,false),em:mk(ec,true),redraw(imgs){
    if(!imgs.tile&&!imgs.stone&&!imgs.wood)return;
    paint(S,imgs,mg);A.map.needsUpdate=true;
  }};
  return A;}

/* ───────── 지오메트리 ───────── */
function Acc(){return {pos:[],nor:[],uv:[],col:[],indices:[]};}
function vtx(A,p,n,u,c){A.indices.push(A.pos.length/3);A.pos.push(p[0],p[1],p[2]);A.nor.push(n[0],n[1],n[2]);A.uv.push(u[0],u[1]);A.col.push(c[0],c[1],c[2]);}
function quad4(A,P,n,U,K){if(!A)return;const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
  const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];
  if(cx*n[0]+cy*n[1]+cz*n[2]<0){P=[P[0],P[3],P[2],P[1]];U=[U[0],U[3],U[2],U[1]];K=[K[0],K[3],K[2],K[1]];}
  const first=A.pos.length/3;
  vtx(A,P[0],n,U[0],K[0]);vtx(A,P[1],n,U[1],K[1]);vtx(A,P[2],n,U[2],K[2]);
  A.indices.push(first,first+2);vtx(A,P[3],n,U[3],K[3]);}
const W=[1,1,1];const K4=k=>[k,k,k,k];
// 칸 uv: r 영역의 가로 0~fu, 세로 아래 fv 만큼(위 기준)
const cellUV=(r,fu,fv,mir)=>{const u0=r[0]+0.002,u1=r[0]+(r[2]-r[0])*fu-0.002,vt=r[1]+0.002,vb=r[1]+(r[3]-r[1])*fv-0.002;return mir?[[u1,vb],[u0,vb],[u0,vt],[u1,vt]]:[[u0,vb],[u1,vb],[u1,vt],[u0,vt]];};
const midUV=r=>{const u=(r[0]+r[2])/2,v=(r[1]+r[3])/2;return [[u,v],[u,v],[u,v],[u,v]];};
function box8(A,c,k,r){const ctr=[0,0,0];for(const p of c){ctr[0]+=p[0]/8;ctr[1]+=p[1]/8;ctr[2]+=p[2]/8;}
  const F=[[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
  F.forEach((f,fi)=>{let P=f.map(i=>c[i]);const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
    let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const fc=[0,0,0];for(const p of P){fc[0]+=p[0]/4;fc[1]+=p[1]/4;fc[2]+=p[2]/4;}
    if(n[0]*(fc[0]-ctr[0])+n[1]*(fc[1]-ctr[1])+n[2]*(fc[2]-ctr[2])<0){P=[P[0],P[3],P[2],P[1]];n=n.map(v=>-v);}const L=Math.hypot(...n)||1;n=n.map(v=>v/L);
    quad4(A,P,n,typeof r==="function"?r(fi):midUV(r),fi===0?K4(k):K4(k.map(v=>v*0.85)));});}
function boxR(A,x,y0,z,sx,sy,sz,ry,k,r){if(!A)return;const cs=Math.cos(ry||0),sn=Math.sin(ry||0);const c=[];
  for(const yy of [y0,y0+sy])for(const [lx,lz] of [[-sx/2,-sz/2],[sx/2,-sz/2],[sx/2,sz/2],[-sx/2,sz/2]])c.push([x+lx*cs+lz*sn,yy,z-lx*sn+lz*cs]);box8(A,c,k,r||R.plain);}
function capUp(A,poly,y,r,k){if(!A)return;const V=poly.map(p=>new T.Vector2(p[0],p[1]));if(T.ShapeUtils.isClockWise(V))V.reverse();
  const f=T.ShapeUtils.triangulateShape(V,[]);const u=(r[0]+r[2])/2,v=(r[1]+r[3])/2;
  for(const t of f){const a=V[t[0]],b=V[t[1]],c=V[t[2]];const cr=(b.y-a.y)*(c.x-a.x)-(b.x-a.x)*(c.y-a.y);const tri=cr>0?[a,b,c]:[a,c,b];
    for(const q of tri)vtx(A,[q.x,y,q.y],[0,1,0],[u,v],k||W);}}
function toGeo(list){
  let vertices=0,faces=0;
  for(const [a] of list){vertices+=a.pos.length/3;faces+=a.indices.length;}
  const pos=new Float32Array(vertices*3),nor=new Float32Array(vertices*3),uv=new Float32Array(vertices*2),cl=new Float32Array(vertices*3);
  const indices=vertices>65535?new Uint32Array(faces):new Uint16Array(faces),g=new T.BufferGeometry();
  let v=0,i=0;
  for(const [a,material] of list){
    if(!a.indices.length)continue;
    pos.set(a.pos,v*3);nor.set(a.nor,v*3);uv.set(a.uv,v*2);cl.set(a.col,v*3);
    for(let j=0;j<a.indices.length;j++)indices[i+j]=v+a.indices[j];
    if(material!=null)g.addGroup(i,a.indices.length,material);
    v+=a.pos.length/3;i+=a.indices.length;
  }
  g.setIndex(new T.BufferAttribute(indices,1));
  g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));g.setAttribute("uv",new T.BufferAttribute(uv,2));g.setAttribute("color",new T.BufferAttribute(cl,3));
  g.computeBoundingBox();g.computeBoundingSphere();window.MemDiet?.scrap(...list.map(e=>e[0]));return g;}
const cen=p=>{let x=0,z=0;for(const q of p){x+=q[0];z+=q[1];}return [x/p.length,z/p.length];};
const lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const hashI=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return (h^(h>>>16))>>>0;};
const C=new T.Color();const col=h=>{C.set(h);return [C.r,C.g,C.b];};
// 도로 고르기(roads.js 2b) 뒤 바뀐 땅: 벽 밑동, 입구를 깎인 땅까지 내린다(바닥 높이는 그대로)
let GH=null;const lowG=(q,n)=>{if(!GH)return 1e9;return Math.min(GH(q[0],q[1]),GH(q[0]+n[0]*1.5,q[1]+n[2]*1.5));};
function groundRange(p,hAt){let lo=1e9,hi=-1e9;const pts=p.slice();for(let i=0;i<p.length;i++)pts.push(lerp2(p[i],p[(i+1)%p.length],0.5));pts.push(cen(p));
  for(const q of pts){const h=hAt(q[0],q[1]);lo=Math.min(lo,h);hi=Math.max(hi,h);}return [lo,hi];}
// 변마다 바깥 법선, 왼쪽 → 오른쪽(바깥에서 봄)
function edges(p){const c0=cen(p),out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<0.3)continue;
    let n=[dz/L,0,-dx/L];const mid=lerp2(a,b,0.5);if(n[0]*(mid[0]-c0[0])+n[2]*(mid[1]-c0[1])<0)n=n.map(v=>-v);let A0=a,B0=b;if(dx*n[2]+dz*(-n[0])<0){A0=b;B0=a;}out.push({i,A0,B0,n,L});}return out;}

function* build(hAt,detail){const F=detail?null:Acc(),N=detail?Acc():null;// F: 공통(멀리도), N: 가까이 전용 잔 소품
  const [mLo,mHi]=groundRange(MAIN,hAt),[pLo,pHi]=groundRange(POD,hAt);
  const mTop=mLo+28.29,pTop=Math.max(pLo+3*FL+0.6,pHi+4.4);
  const DK=col("#2f3336"),COP=col("#4a4f53"),WH=col("#eeeeea"),GR=col("#9da2a5");
  // Photo by Lee Sung-Kwan, https://kiramonthly.com/668 (exterior detail).
  // The porcelain stripes run past the floor joints. Only the fine joints in
  // the glazing mark most floors, with a handful of black ventilation grilles.
  const PANE=R.fac.slice(1),TILE=R.fac[0];
  let panes=0,slats=0;
  // The uphill side of the north service bend has a coursed granite retaining
  // wall. The roadway at its foot and the existing hillside meet its two edges.
  if(F){
    const tx=.637,tz=-.771,nx=.771,nz=.637,rotation=Math.atan2(-tz,tx);
    const at=(u,d)=>[112.2+tx*u+nx*d,1180.1+tz*u+nz*d];
    const surface=(u,d)=>{const p=at(u,d);return window.Roads?.surfaceH?.(...p)??hAt(...p);};
    const gray=["#89847b","#9b958a","#a19b8f","#8c8981","#a6a193"].map(col);
    // Roads 222 and 223 run at different levels. Keep the established crossfall
    // of both, following the existing bank with individually stepped courses.
    for(let i=-6;i<11;i++){
      const u=i*1.38,w=1.379;
      for(let j=0;j<8;j++){
        const d=3.36+j*.48,parts=(i+j)%3===0?2:1;
        for(let k=0;k<parts;k++){
          const x=u+((k+.5)/parts-.5)*w,half=w/(2*parts),q=at(x,d);
          const lo=Math.min(surface(x-half,d-.27),surface(x+half,d-.27))-.12;
          const hi=Math.max(lo+.40,surface(x-half,d+.28)+.13,surface(x+half,d+.28)+.13);
          const shade=gray[(j+2*i+k+61)%5];
          boxR(F,q[0],lo,q[1],w/parts-.014,hi-lo,.486,rotation,shade,()=>cellUV(R.stone,1,1,(i+j)%2===0));
        }
      }
    }
    // Timber enclosure at the toe of the masonry, visible from the north lane.
    const toe=surface(2.26,2.59),metal=col("#81898a"),timber=col("#705341");
    const rail=(u,d,y,w,h,t,color)=>{const q=at(u,d);boxR(F,q[0],toe+y,q[1],w,h,t,rotation,color,R.plain);};
    for(const u of [.62,3.87])rail(u,3.15,-.11,.092,2.38,.092,metal);
    rail(2.245,3.15,2.23,3.35,.10,.10,metal);rail(2.245,3.15,.12,3.34,.58,.095,metal);
    for(let j=0;j<17;j++)rail(.74+j*.189,3.23,.67,.153,1.52,.068,timber);

  }

  function elevation(e){
    const {A0,B0,n,L}=e,tx=(B0[0]-A0[0])/L,tz=(B0[1]-A0[1])/L;
    const pt=(x,y,d)=>[A0[0]+tx*x+n[0]*d,y,A0[1]+tz*x+n[2]*d];
    const along=[tx,0,tz],up=[0,1,0];
    const emit=(A,qs,norm,rect,tint)=>A&&quad4(A,qs.map(q=>pt(...q)),norm,cellUV(rect,1,1),K4(tint||W));
    function face(A,x0,x1,y0,y1,d,rect,tint){if(!A)return;
      emit(A,[[x0,y0,d],[x1,y0,d],[x1,y1,d],[x0,y1,d]],n,rect,tint);
    }
    function jamb(x,y0,y1,d0,d1,sign,rect,tint){if(!N)return;
      emit(N,[[x,y0,d0],[x,y0,d1],[x,y1,d1],[x,y1,d0]],along.map(v=>v*sign),rect,tint);
    }
    function ledge(x0,x1,y,d0,d1,sign,rect,tint){if(!N)return;
      emit(N,[[x0,y,d0],[x1,y,d0],[x1,y,d1],[x0,y,d1]],up.map(v=>v*sign),rect,tint);
    }
    function baseGlass(low,top,setback){
      // The tower sits above a dark, recessed glass floor and freestanding
      // columns. The timber in the completion photographs surrounds the terrace.
      const count=Math.max(1,Math.round(L/1.65)),w=L/count;
      for(let i=0;i<count;i++){
        const l=w*i,r=l+w;
        face(F,l,r,low,top,setback-.07,PANE[1], [.73,.80,.82]);
        face(F,l,l+.058,low,top,setback,R.dark);
        jamb(l+.058,low,top,setback-.07,setback,1,R.dark);
        face(F,l,r,low+(top-low)*.68,low+(top-low)*.68+.05,setback,R.dark);
      }
      ledge(0,L,top,0,setback,-1,R.plain,GR);
      jamb(0,low,top,setback,0,1,R.dark);jamb(L,low,top,setback,0,-1,R.dark);
    }
    function ipe(low,top){
      const count=Math.max(2,Math.round(L/.15)),pitch=L/count;
      face(F,0,L,low,top,-.075,R.wood);
      if(!N){slats+=count;return;}
      // Projected fronts and shaded side faces form the spaced vertical screen.
      // The procedural/wood JPEG is sampled inside one board, never tiled across a front.
      const wood=[.559,.042,.564,.222];
      for(let j=0;j<count;j++){
        const a=j*pitch,b=a+pitch*.74,k=.80+.19*((j*13)%17)/16,c=[k,k,k];
        face(N,a,b,low,top,0,wood,c);
        jamb(a,low,top,-.075,0,-1,wood,c);jamb(b,low,top,-.075,0,1,wood,c);
        ledge(a,b,top,-.075,0,1,wood,c);slats++;
      }
    }
    return {face,jamb,ledge,baseGlass,ipe,pt};
  }
  const towerEdges=edges(MAIN).flatMap(e=>{
    if(e.i!==4)return [e];
    // Only this portion of the south facade opens directly onto the podium.
    const joint=lerp2(e.A0,e.B0,(161.8-e.A0[0])/(e.B0[0]-e.A0[0]));
    const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
    return [{...e,B0:joint,L:length(e.A0,joint),terrace:true},{...e,A0:joint,L:length(joint,e.B0)}];
  });
  for(const e of towerEdges){
    if(detail)yield;
    const {A0,B0,n,L}=e,{face,jamb,ledge,baseGlass,pt}=elevation(e);
    let lowest=Infinity;for(let j=0;j<=4;j++){const q=pt(L*j/4,0,0);lowest=Math.min(lowest,hAt(q[0],q[2]),lowG([q[0],q[2]],n));}
    const wTop=e.terrace?pTop+3.58:mLo+1.65*FL,low=e.terrace?pTop-.15:lowest-1.1;
    const inset=e.terrace?1.45:.94;
    baseGlass(low,wTop,-inset);
    if(e.terrace){
      const slab=(y,d0,d1,ny,tint)=>quad4(F,[pt(0,y,d0),pt(L,y,d0),pt(L,y,d1),pt(0,y,d1)],
        [0,ny,0],cellUV(R.plain,1,1),K4(tint));
      slab(wTop,-inset,0,-1,col("#b7a485"));
      slab(pTop+.025,-inset,0,1,col("#b29476"));
    }
    const nPosts=Math.max(1,Math.round(L/5.8));for(let j=0;j<nPosts;j++){
      const q=pt((j+.5)*L/nPosts,0,-.30);
      if(e.terrace){
        const sides=8,r=.27;
        for(let k=0;k<sides;k++){
          const a=2*Math.PI*k/sides,b=2*Math.PI*(k+1)/sides;
          const column=(angle,y)=>[q[0]+r*Math.cos(angle),y,q[2]+r*Math.sin(angle)];
          const mid=(a+b)/2;
          quad4(F,[column(a,low),column(b,low),column(b,wTop),column(a,wTop)],
            [Math.cos(mid),0,Math.sin(mid)],midUV(R.dark),K4(COP));
        }
      }else boxR(N,q[0],low,q[2],.40,wTop-low,.40,Math.atan2(n[0],n[2]),GR,R.dark);
    }
    const sequence=[[.76,1.05],[1.38,.86],[.68,1.18],[1.52,1.05],[.82,.72],[1.08,1.52],[.65,.96],[1.16,.78]];
    const nPairs=Math.max(2,Math.round(L/2.04)),pairs=Array.from({length:nPairs},(_,j)=>sequence[(j+e.i*3)%sequence.length]);
    const scale=L/pairs.reduce((sum,p)=>sum+p[0]+p[1],0),floors=e.terrace?3:5,h=(mTop-wTop)/floors;
    let x=0;
    for(const [j,[tileW,glassW]] of pairs.entries()){
      const mid=x+tileW*scale,end=mid+glassW*scale;
      const kt=.86+.13*(hashI(j,e.i,3)%30)/30;
      for(let floor=0;floor<floors;floor+=2){
        const lo=wTop+h*floor,hi=Math.min(mTop,lo+2*h),gap=floor?.025:0;
        face(F,x,mid,lo+gap,hi,0,TILE,[kt,kt,kt]);
        if(gap){face(F,x,mid,lo,lo+gap,-.032,R.dark);ledge(x,mid,lo+gap,-.032,0,-1,TILE);}
      }
      jamb(mid,wTop,mTop,-.085,0,1,TILE);jamb(x,wTop,mTop,-.085,0,-1,TILE);
      for(let floor=0;floor<floors;floor++){
        const lo=wTop+h*floor,hi=lo+h,tag=hashI(j,e.i,floor)%29;
        face(F,mid,end,lo,hi,-.085,PANE[j%3], [.96,.99,1]);panes++;
        face(F,mid,mid+.039,lo,hi,-.028,R.dark);face(F,end-.033,end,lo,hi,-.028,R.dark);
        face(F,mid,end,lo,lo+.045,-.032,R.dark);ledge(mid,end,lo+.045,-.085,-.032,1,R.dark);
        if(tag===3){
          face(F,mid+.06,end-.06,lo+.05,lo+.39,-.05,R.dark);
          for(let k=0;k<4;k++)face(N,mid+.07,end-.07,lo+.085+k*.075,lo+.108+k*.075,-.018,TILE);
        }
      }
      x=end;
    }
    if(e.i===5){const start=A0[1]>B0[1]?.45:L-2.75;face(N,start,start+2.3,mTop-.97,mTop-.23,.052,R.number);}
    // 1층 위 얇은 짙은 차양 띠, 꼭대기 금속 갓(두겁)
    const o=0.6;quad4(F,[[A0[0]+n[0]*o,wTop,A0[1]+n[2]*o],[B0[0]+n[0]*o,wTop,B0[1]+n[2]*o],[B0[0],wTop,B0[1]],[A0[0],wTop,A0[1]]],[0,-1,0],midUV(R.dark),K4(DK));
    quad4(F,[[A0[0]+n[0]*o,wTop+0.3,A0[1]+n[2]*o],[B0[0]+n[0]*o,wTop+0.3,B0[1]+n[2]*o],[B0[0],wTop+0.3,B0[1]],[A0[0],wTop+0.3,A0[1]]],[0,1,0],midUV(R.dark),K4(COP));
    quad4(F,[[A0[0]+n[0]*o,wTop,A0[1]+n[2]*o],[B0[0]+n[0]*o,wTop,B0[1]+n[2]*o],[B0[0]+n[0]*o,wTop+0.3,B0[1]+n[2]*o],[A0[0]+n[0]*o,wTop+0.3,A0[1]+n[2]*o]],n,midUV(R.dark),K4(DK));
    const c=0.15;quad4(F,[[A0[0]+n[0]*c,mTop,A0[1]+n[2]*c],[B0[0]+n[0]*c,mTop,B0[1]+n[2]*c],[B0[0]+n[0]*c,mTop+0.21,B0[1]+n[2]*c],[A0[0]+n[0]*c,mTop+0.21,A0[1]+n[2]*c]],n,midUV(R.dark),K4(COP));
    quad4(F,[[A0[0]+n[0]*c,mTop+0.21,A0[1]+n[2]*c],[B0[0]+n[0]*c,mTop+0.21,B0[1]+n[2]*c],[B0[0]-n[0]*0.3,mTop+0.21,B0[1]-n[2]*0.3],[A0[0]-n[0]*0.3,mTop+0.21,A0[1]-n[2]*0.3]],[0,1,0],midUV(R.dark),K4(COP));
    quad4(F,[[B0[0]-n[0]*0.3,mTop,B0[1]-n[2]*0.3],[A0[0]-n[0]*0.3,mTop,A0[1]-n[2]*0.3],[A0[0]-n[0]*0.3,mTop+0.21,A0[1]-n[2]*0.3],[B0[0]-n[0]*0.3,mTop+0.21,B0[1]-n[2]*0.3]],n.map(v=>-v),midUV(R.dark),K4(COP));}
  capUp(F,MAIN,mTop+0.05,R.plain,col("#b8bab8"));
  /* 본동 지붕 태양광(항공 사진: 지붕 거의 전체): 남쪽으로 10° 기운 패널 줄(동서로 긴 줄, 남북 2.6m 간격) */
  {const xs=MAIN.map(q=>q[0]),zs=MAIN.map(q=>q[1]);const x0=Math.min(...xs)+2,x1=Math.max(...xs)-2,z0=Math.min(...zs)+2.5,z1=Math.max(...zs)-2;const y=mTop+0.35;
    const inside=(x,z)=>{let ins=false;for(let i=0,j=MAIN.length-1;i<MAIN.length;j=i++){const xi=MAIN[i][0],zi=MAIN[i][1],xj=MAIN[j][0],zj=MAIN[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;};
    for(let z=z0;z<z1-2;z+=2.6){for(let x=x0;x<x1-0.1;x+=4.2){const xb=Math.min(x1,x+4.0);if(!inside(x,z)||!inside(xb,z+2.1))continue;
      const zf=z+2.1,yf=y,yb=y+0.37;// 북쪽 끝이 높고 남쪽이 낮게
      quad4(F,[[x,yf,zf],[xb,yf,zf],[xb,yb,z],[x,yb,z]],[0,0.985,0.17],cellUV(R.solar,1,1),K4(W));
      quad4(N,[[x,y-0.3,z],[xb,y-0.3,z],[xb,yb,z],[x,yb,z]],[0,0,-1],midUV(R.plain),K4(GR));}}
    // 설비실(상층 매스 최소화: 낮게, 지붕 가운데 동쪽)
    if(!window.RoofKit?.own("300")){boxR(F,x1-6,mTop,(z0+z1)/2,7,2.6,10,0,col("#4c5155"),R.dark);boxR(N,x0+4,mTop,z0+3,2.2,1.4,2.2,0,GR);boxR(N,x0+7,mTop,z0+3,2.2,1.4,2.2,0,GR);}}
  // Street facade of the podium: recessed glazed lower level and a continuous
  // IPE terrace parapet. The two long ramp-side elevations show a second timber fascia.
  for(const e of edges(POD)){
    if(detail)yield;
    const {A0,B0,n,L}=e,{face,ledge,baseGlass,ipe}=elevation(e);
    const mins=[A0,B0].map(q=>Math.min(hAt(q[0],q[1]),lowG(q,n))),bottom=Math.min(...mins)-1.1;
    const woodHeight=2.15;
    for(let upper=pTop-woodHeight;upper>bottom+.03;upper-=FL){
      const floor=Math.max(bottom,upper-FL),slab=Math.min(.32,(upper-floor)*.15);
      baseGlass(floor+slab,upper,-.78);
      face(F,0,L,floor,floor+slab,-.10,R.plain,WH);
      ledge(0,L,floor+slab,-.78,-.10,1,R.plain);
    }
    ipe(pTop-woodHeight,pTop-.15);
    face(F,0,L,pTop-.15,pTop,0,R.plain,WH);
    ledge(0,L,pTop-woodHeight,-.54,0,-1,R.plain);
    if((n[0]<-.35||n[2]>.65)&&pTop-bottom>8.1){
      const y=pTop-FL-1.35;ipe(y-.82,y);face(F,0,L,y-.97,y-.82,0,R.plain);
    }
    if(e.i===0||e.i===11)continue; // No guardrail between tower doors and terrace.
    // 흰 난간(가로대 공통, 기둥은 가까이만)
    const ry=Math.atan2(n[0],n[2]);const mid=lerp2(A0,B0,0.5);
    boxR(F,mid[0]-n[0]*0.15,pTop+1.0,mid[1]-n[2]*0.15,L,0.08,0.08,ry,WH);
    // The architect's terrace photographs show a tubular handrail above three horizontal steel rails.
    for(const height of [.28,.53,.78])boxR(N,mid[0]-n[0]*.15,pTop+height,mid[1]-n[2]*.15,L,.037,.04,ry,GR);
    {const ns=Math.max(1,Math.round(L/1.6));for(let s=0;s<=ns;s++){const q=lerp2(A0,B0,s/ns);boxR(N,q[0]-n[0]*0.15,pTop,q[1]-n[2]*0.15,0.06,1.0,0.06,0,WH);}}}
  // Level 3 plan and west elevation (Lee Sung-Kwan, KIRA January 2020).
  // A curved student support room rises above the paved podium.
  const support=[[142.7,1242.5],[143.1,1239.8],[144.5,1237.4],[146.7,1236.3],
    [149.4,1236.2],[152.1,1237.4],[154.5,1239.7],[155.6,1242.3],[155.7,1245.5],
    [155.0,1249.1],[153.5,1251.9],[151.5,1253.6],[148.4,1254.1],[145.4,1253.3],
    [143.2,1251.5],[142.2,1248.7],[142.2,1245.3]];
  const deck=pTop+.025,head=deck+4.25,fascia=deck+2.20;
  const pavers=[col("#b29476"),col("#9a6c58"),col("#b7b3a5"),col("#a68870")];
  // Clip the transverse changes of paving to the sloping perimeter.
  function clipAtZ(poly,z,above){
    const output=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],take=p=>above?p[1]>=z:p[1]<=z;
      if(take(a))output.push(a);
      if(take(a)!==take(b))output.push(lerp2(a,b,(z-a[1])/(b[1]-a[1])));
    }
    return output;
  }
  for(let z=1219,k=0;z<1258;k++){
    const end=z+[3.6,1.35,2.70,1.40][k%4];
    const band=clipAtZ(clipAtZ(POD,z,true),end,false);
    if(band.length>=3)capUp(F,band,deck,R.plain,pavers[k%4]);
    z=end;
  }
  for(const e of edges(support)){
    const {L,A0,B0,n}=e,{face,jamb}=elevation(e),bays=Math.max(1,Math.round(L/1.12));
    const inset=q=>[148.9+(q[0]-148.9)*.97,1245+(q[1]-1245)*.97];
    const a=inset(A0),b=inset(B0);
    function glass(left,right,lo,hi,material,tint,offset=0){
      const p=lerp2(a,b,left/L),q=lerp2(a,b,right/L);
      const v=(point,y)=>[point[0]+offset*n[0],y,point[1]+offset*n[2]];
      quad4(F,[v(p,lo),v(q,lo),v(q,hi),v(p,hi)],n,cellUV(material,1,1),K4(tint));
    }
    const bay=L/bays;
    for(let j=0;j<bays;j++){
      const left=j*bay,right=(j+1)*bay;
      glass(left,right,deck,fascia,PANE[(j+e.i)%3],[.47,.52,.51]);
      glass(left,left+.055,deck,fascia,R.dark,W,.025);
      face(F,left,right,fascia,head,0,R.plain,[.94,.96,.96]);
      face(N,left,left+.024,fascia,head,.012,R.plain,[.66,.69,.70]);
      const joint=fascia+(.91+.10*((j+e.i)%3));
      face(N,left,right,joint,joint+.018,.012,R.plain,[.73,.75,.75]);
      jamb(left,fascia,head,-.06,0,1,R.plain,GR);
    }
    glass(0,L,deck+.11,deck+.19,R.plain,GR,.025);
    quad4(F,[A0,B0,b,a].map(q=>[q[0],fascia,q[1]]),[0,-1,0],midUV(R.plain),K4(GR));
    face(F,0,L,head,head+.13,.045,R.plain,WH);
  }
  capUp(F,support,head+.13,R.plain,col("#a9acad"));
  // Small rectangular return at the east side of the curved silver wall.
  boxR(F,155.3,deck,1245.7,2.9,2.65,3.4,0,col("#b7b8b2"),R.plain);
  boxR(F,155.3,deck+2.65,1245.7,2.97,.085,3.47,0,GR,R.plain);

  function planting(x,z,width,depth,h,seed){
    if(!F)return;
    const ring=[];
    for(let i=0;i<7;i++){
      const angle=i*2*Math.PI/7+seed*.47,radius=.84+.13*((seed+3*i)%5)/4;
      ring.push([x+Math.cos(angle)*width*.5*radius,z+Math.sin(angle)*depth*.5*radius]);
    }
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1];
      const len=Math.hypot(dx,dz),normal=[dz/len,.77,-dx/len];
      const tip=p=>[x+(p[0]-x)*.42,deck+.54+h,z+(p[1]-z)*.42];
      const greens=[.52+.035*((seed+i)%5),.65+.035*((seed+2*i)%5),.49];
      quad4(F,[[a[0],deck+.54,a[1]],[b[0],deck+.54,b[1]],tip(b),tip(a)],normal,midUV(R.green),K4(greens));
    }
    capUp(F,ring.map(([a,b])=>[x+(a-x)*.42,z+(b-z)*.42]),deck+.54+h,R.green,[.74,.82,.64]);
  }

  // The beds and benches flank the paved walking strip in the completion
  // photos. Leave the approach between the pavilion and tower unobstructed.
  for(const [x,z,w,d,ry] of [[132.8,1246.4,5.8,1.75,.10],[154.9,1232.4,5.1,1.60,.05]]){
    boxR(F,x,deck,z,w,.49,d,ry,col("#b9a99c"),R.wood);
    boxR(F,x,deck+.49,z,w-.27,.05,d-.26,ry,col("#656553"),R.plain);
    for(let j=-2;j<=2;j++){
      const xx=x+j*(w/5)*Math.cos(ry),zz=z-j*(w/5)*Math.sin(ry);
      const h=.37+.09*((j+3)%3);
      planting(xx,zz,w/5-.08,d*.65,h,j+3);
    }
    boxR(F,x,deck+.42,z+d*.5+.19,w-.38,.10,.44,ry,col("#cca888"),R.deck);
    for(const end of [-1,1])boxR(N,x+end*w*.34,deck,z+d*.5+.19,.08,.42,.36,ry,COP,R.dark);
    boxR(F,x+w*.4,deck,z-.10,.16,.77,.16,ry,COP,R.dark);
    boxR(N,x+w*.4,deck+.61,z-.10,.17,.12,.17,ry,WH,R.plain);
  }
  /* 출입구: 저층부 북서쪽 사선 변(길 쪽) 유리문 + 짙은 캐노피, 본동 서쪽 1층 */
  {const a=[134.8,1235.0],b=[123.6,1243.7],m=lerp2(a,b,0.5),g=(GH||hAt)(m[0],m[1]);const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);let n=[dz/L,0,-dx/L];const pcn=cen(POD);if(n[0]*(m[0]-pcn[0])+n[2]*(m[1]-pcn[1])<0)n=n.map(v=>-v);
    const ry=Math.atan2(n[0],n[2]);boxR(F,m[0]+n[0]*2.2,g+3.6,m[1]+n[2]*2.2,9,0.35,4.4,ry,DK,R.dark);
    for(const s of [-1,1]){const q=lerp2(a,b,0.5+s*0.22);boxR(F,q[0]+n[0]*4,g-0.5,q[1]+n[2]*4,0.22,4.1,0.22,ry,GR);}}
  {const x=141.9,z=1200,g=(GH||hAt)(x-2,z);boxR(F,x-2,g+4.4,z,4,0.3,10,0,DK,R.dark);}
  // The photographed right cube at X8-ghSMTBPylr5gkhxCozg looks ESE from the
  // access lane. The west elevation shows a timber base below the silver terrace.
  const portal=[133.7,1219.75],dx=.926,dz=.378,half=4.85;
  const local=(u,v)=>[portal[0]-dz*u+dx*v,portal[1]+dx*u+dz*v];
  const grade=(x,z)=>window.Roads?.surfaceH?.(x,z)??hAt(x,z);
  const clearHeight=Math.max(...[-half,0,half].map(t=>grade(...local(t,0))))+3.55;
  const top=clearHeight+1.34;
  const cladding=(u0,u1,v,lo,hi)=>{
    for(let u=u0;u<u1;u+=1.52){
      const left=local(u,v),right=local(Math.min(u+1.52,u1),v);
      quad4(F,[[left[0],lo,left[1]],[right[0],lo,right[1]],[right[0],hi,right[1]],[left[0],hi,left[1]]],
        [-dx,0,-dz],cellUV(R.wood,.96,.96),K4([.85,.86,.85]));
    }
  };
  for(const [start,end] of [[-10.4,-half],[half,10.2]])cladding(start,end,0,
    Math.min(grade(...local(start,0)),grade(...local(end,0)))-.54,top);
  cladding(-half,half,0,clearHeight,top);
  const cover=7.3;
  if(!detail)API.garageWall=(x,z,pad=0)=>{
    const rx=x-portal[0],rz=z-portal[1],u=dx*rz-dz*rx,v=dx*rx+dz*rz;
    if(Math.abs(v-cover)<.18+pad&&Math.abs(u)<half+pad)return true;
    if(v<-.15-pad||v>cover+pad)return false;
    return u>=-10.4-pad&&u<=10.2+pad&&Math.abs(u)>half-pad;
  };
  for(const side of [-1,1]){
    const u=side<0?-10.4:10.2,a=local(u,0),b=local(u,cover),normal=[-side*dz,0,side*dx];
    const lo=Math.min(grade(...a),grade(...b))-.64;
    quad4(F,[[a[0],lo,a[1]],[b[0],lo,b[1]],[b[0],top,b[1]],[a[0],top,a[1]]],
      normal,cellUV(R.wood,.98,.98),K4([.70,.69,.65]));
  }
  const atY=(u,v,y)=>{const p=local(u,v);return [p[0],y,p[1]];};
  for(const side of [-1,1]){
    const u=side*half,a=local(u,0),b=local(u,cover);
    quad4(F,[atY(u,0,Math.min(grade(...a),clearHeight-2.9)-.36),atY(u,cover,Math.min(grade(...b),clearHeight-2.9)-.36),
      atY(u,cover,clearHeight),atY(u,0,clearHeight)],[-side*dz,0,side*dx],midUV(R.dark),K4([.58,.57,.54]));
  }
  const cap=[local(-10.4,0),local(10.2,0),local(10.2,cover),local(-10.4,cover)];
  capUp(F,cap,top,R.deck,[.81,.77,.70]);
  quad4(F,[atY(-half,0,clearHeight),atY(half,0,clearHeight),atY(half,cover,clearHeight),atY(-half,cover,clearHeight)],
    [0,-1,0],midUV(R.dark),K4([.56,.55,.54]));
  // The dim rear enclosure keeps the original tower glazing out of the vehicle passage.
  const back=cover+.08,rear0=local(-half,back),rear1=local(half,back);
  quad4(F,[[rear0[0],grade(...rear0)-.3,rear0[1]],[rear1[0],grade(...rear1)-.3,rear1[1]],[rear1[0],clearHeight,rear1[1]],[rear0[0],clearHeight,rear0[1]]],
    [-dx,0,-dz],midUV(R.dark),K4([.30,.31,.30]));
  for(const side of [-1,1])for(const v of [1.4,4.8]){
    const p=local(side*3.25,v);
    boxR(N,p[0],clearHeight-.08,p[1],.22,.075,.66,0,[1,.92,.75],R.plain);
  }
  const lip=local(0,-.08),ry=Math.atan2(dx,dz);
  boxR(F,lip[0],clearHeight-.045,lip[1],2*half+.72,.16,.29,ry,WH,R.plain);
  // Roadside stairs rise beside the northern shopfront. The same treads carry the player.
  const foot=[140.4,1182.45],up=[-.303,.953],run=10.8,width=3.28,n=17;
  const end=[foot[0]+up[0]*run,foot[1]+up[1]*run],base=grade(...foot)+.04,high=grade(...end)+.15;
  const stairPoint=(u,side)=>[foot[0]+up[0]*u+up[1]*side,foot[1]+up[1]*u-up[0]*side];
  const rise=(high-base)/n,angle=Math.atan2(up[0],up[1]);
  for(let i=0;i<n;i++){
    const p=stairPoint((i+.5)*run/n,0);
    boxR(F,p[0],base+(i+1)*rise-.35,p[1],width,.35,run/n+.011,angle,col("#a39d93"),R.plain);
  }
  if(!detail)API.stairHeight=(x,z)=>{
    const ax=x-foot[0],az=z-foot[1],u=ax*up[0]+az*up[1],v=ax*up[1]-az*up[0];
    if(u<0||u>run||Math.abs(v)>width/2)return null;
    return base+(1+Math.min(n-1,Math.floor(n*u/run)))*rise;
  };
  // The glass at the lower entrance meets the stairs lengthwise, under two IPE fascias.
  for(let i=0;i<7;i++){
    const u=i*2,cen=stairPoint(u+1,2.02),p=stairPoint(u,2.02),q=stairPoint(u+2,2.02);
    const lo=Math.min(grade(...p),grade(...q))-.22,shopHead=base+3.88;
    quad4(F,[[p[0],lo,p[1]],[q[0],lo,q[1]],[q[0],shopHead,q[1]],[p[0],shopHead,p[1]]],
      [-up[1],0,up[0]],cellUV(R.fac[2],.95,.95),K4([.86,.90,.88]));
    for(const y of [shopHead,shopHead+2.80]){
      boxR(F,cen[0],y,cen[1],.38,1.78,2.02,angle,[.76,.55,.41],R.wood);
      boxR(F,cen[0],y-.12,cen[1],.46,.11,2.02,angle,GR,R.plain);
    }
    boxR(N,p[0],lo,p[1],.16,shopHead-lo,.085,angle,GR,R.plain);
  }
  if(detail)return toGeo([[N]]);
  return {geo:toGeo([[F]]),panes,slats,mTop,pTop,mLo,pLo};}

function run(G){const t0=performance.now();const b=(G.BYDONG&&G.BYDONG.get("300"))||G.B.find(o=>o.dong==="300");if(!b||!b.mesh){console.warn("[b300] 300동 없음");API.ready=true;return;}
  const A=atlas();const env=()=>(window.Render&&Render.envMap)||null;
  const MAT=new T.MeshStandardMaterial({color:"#ffffff",map:A.map,alphaTest:.4,roughnessMap:A.rm,metalnessMap:A.rm,roughness:1,metalness:1,emissive:0xffffff,emissiveMap:A.em,emissiveIntensity:0,vertexColors:true,envMap:env(),envMapIntensity:1.2});
  const U={uSky:{value:new T.Color(0.62,0.74,0.86)},uDay:{value:1}};
  MAT.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform vec3 uSky;uniform float uDay;")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n{float gm=1.0-smoothstep(0.15,0.4,roughnessFactor);vec3 vd=normalize(vViewPosition);float fr=pow(1.0-clamp(abs(dot(normal,vd)),0.0,1.0),2.5);\n totalEmissiveRadiance+=uSky*gm*uDay*(0.08+0.6*fr)*(0.3+diffuseColor.rgb);}");};
  MAT.customProgramCacheKey=()=>"b300-sky";MAT.userData.b300=1;
  GH=(window.Roads&&Roads.ready&&!Roads.off&&!Roads.error&&Roads.groundHeight)?Roads.groundHeight:null;
  const B=build(G.hAt,false).next().value;const far=B.geo;
  const m=b.mesh,old=m.geometry;m.geometry=far;m.material=MAT;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=false;m.receiveShadow=true;m.userData.b300=1;if(old&&old!==far)old.dispose();
  b.fl=6;b.floorSource="2020 대한건축사협회 건축사 작품 기록, 서울시 건축물대장 표제부(지상 6·지하 1층, 28.5m)";
  b.h=B.mTop+.21-B.mLo;b.top=Math.max(B.mTop+.21,B.pTop+1.1);b.H=b.top-b.ground;if(b.labelS)b.labelS.position.y=b.top+5;
  API.stats={ms:Math.round(performance.now()-t0),panes:B.panes,slats:B.slats,trisNear:far.index.count/3,trisFar:far.index.count/3,mainTop:Math.round(B.mTop-B.mLo)+"m",podTop:Math.round(B.pTop-B.pLo)+"m",tex:"procedural"};
  let cur="far",loaded=false;const cam=G.camera,c=b.c,rad=Math.max(...b.p.map(q=>Math.hypot(q[0]-c[0],q[1]-c[1]))),SKYB=new T.Color(0.55,0.72,0.9);
  const update=FacadeOpening.streamFacade(b,far,far.index.count,NEAR,
    ()=>Math.hypot(c[0]-cam.position.x,c[1]-cam.position.z)-rad,()=>build(G.hAt,true),
    count=>{API.stats.trisNear=count;});
  const load=()=>{loaded=true;const imgs={};let n=0;const done=()=>{if(++n<3)return;A.redraw(imgs);API.stats.tex=(imgs.tile?"tile ":"")+(imgs.wood?"wood":"");};
    for(const [k,f] of [["tile","tex/b300-tile.jpg"],["wood","tex/b300-wood.jpg"],["stone","tex/granite.jpg"]]){const im=new Image();im.onload=()=>{imgs[k]=im;done();};im.onerror=done;im.src=f;}};
  function tick(){try{const cp=cam.position;const dd=Math.hypot(c[0]-cp.x,c[1]-cp.z)-rad;update();cur=m.geometry===far?"far":"near";
      m.castShadow=dd<300;if(!b.ch&&!b.collapsed)m.visible=dd<HIDE;
      if(!loaded&&dd<LOADR)load();
      API.stats.lod=cur+(m.visible?"":"(숨김)");API.stats.draws=m.visible?1:0;/*i18n-skip*/
      const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;const dayK=clamp(1-e/0.8,0,1);
      MAT.emissiveIntensity=clamp(e*1.2,0,1);MAT.envMapIntensity=0.5+1.0*dayK;U.uDay.value=0.15+0.85*dayK;
      const fc=G.scene&&G.scene.fog&&G.scene.fog.color;if(fc)U.uSky.value.copy(fc).lerp(SKYB,0.4);
      const ev=env();if(ev&&MAT.envMap!==ev){MAT.envMap=ev;MAT.needsUpdate=true;}}catch(err){console.warn("[b300] tick",err);}}
  addEventListener("gwanak:env",()=>tick());setInterval(tick,400);tick();API.ready=true;}
(function wait(n){const G=window.__g;if(G&&G.B&&G.hAt&&G.scene&&G.camera&&G.MATS){let done=false;
    const runTask=()=>{try{run(G);}catch(e){console.warn("[b300]",e);API.error=String(e);API.ready=true;}};
    const qTask=window.BuildQueue?BuildQueue.wrap("B300",runTask,{dong:"300"}):runTask;
    const go=()=>{if(done)return;done=true;qTask();};
    if(window.Roads&&Roads.whenReady&&!Roads.off){Roads.whenReady(go);setTimeout(go,15000);}else go();}else if(n<400)setTimeout(()=>wait(n+1),100);})(0);
})();
