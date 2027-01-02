/* 공과대학 구역 (zone-eng.js), 2026-11-29
   아랫공대 30~39동, 43, 43-1, 43-2, 44-1, 30-2(공대간이식당), 실험동 40~48(40, 41, 42, 42-1, 44, 45, 46, 47, 48, 48-1),
   윗공대 310(엔지니어하우스), 311, 312, 313, 314, 316, 그리고 붉은광장 바닥과 하유재 정자를
   한 파일의 절차 모델로 다시 짓는다. 301, 302(eng-towers.js), 303(b303.js), 300(b300.js)은 건드리지 않는다.
   - 근거: 나무위키 '서울대학교/관악캠퍼스/시설 목록' 건물 사진(참고만, 텍스처로 쓰지 않음). 층수, 외장 색, 창 패턴, 필로티,
     계단탑, 번호 글자, 지붕(태양광, 돔)을 사진에서 읽었다. 43동 일대는 아래의 대학원 사진, 본인증 사진, 건축가 입면도를 사용했다.
     붉은광장(33, 34, 36, 37동 사이, 리모델링 뒤 베이지 판석과 적갈색 띠, 나무 칸, 둥근 벤치, 덮인 보행로),
     섬유광장 이름, 하유재(건축학과 학생들이 2008~2009년 수업으로 지은 정자, 39동이 건축학과)는 같은 문서 설명.
   - 배치: campus.json 외곽선(b.p) 그대로. 1층 바닥은 높은 쪽 지면 근처, 비탈 낮은 쪽은 아래층이 드러난다.
     32동은 2025년 철거 후 재건축 현장이다. 대학 가설펜스 계획도에 맞춰 32-1동 필로티 바깥에 펜스를 세운다.
   - 세 구역에 원거리 외장을 배치하고, 카메라가 접근한 동의 입체 창호만 작은 단위로 생성한다.
     원래 b.mesh는 클릭·충돌에 쓰며, 완성된 구역을 설치할 때 시각 재질을 숨긴다.
   - 텍스처: 외벽 아틀라스 8 x 4 칸. 마감 색상과 무늬는 미리 구운 뒤 번호판만 기기 글꼴로 그린다.
   - 밤 창: 발광 맵에 모든 창을 켜 그리고 NightLights.patch 가 칸(한 층 한 칸)마다 끈다. 칸마다 정점 속성 blit 로 씨앗을 달리 줌.
   - ?zeng=0 이면 아무것도 안 한다(buildings.js 가 일반 상자로 짓는다).
   API: window.ZoneEng = { ready, off, owns(b), stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.ZoneEng={ready:false,off:QS.get("zeng")==="0",stats:{},owns:()=>false};
if(API.off)return;
// Six DEM vertices beside the west cliff reveal the two basement floors.
// Use the upper courtyard as datum on both the campus-only and mountain grids.
API.gradeEngineerHouse=(campus,doorwayLevel)=>{
  const [x0,z0,x1,z1]=campus.bounds,{n,v}=campus.hm,dx=(x1-x0)/(n-1),dz=(z1-z0)/(n-1);
  for(let j=Math.ceil((1458-z0)/dz);j<=(1508-z0)/dz;j++){
    for(let i=Math.ceil((-31-x0)/dx);i<=(-13-x0)/dx;i++){
      const k=j*n+i;v[k]=Math.min(v[k],doorwayLevel-6.4);
    }
  }
};
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=30;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hash=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};

/* ───────── 외벽 칸 이름(아틀라스 8열 x 4행, 한 칸 = 한 칸 폭 x 한 층) ───────── */
const TL={OR:0,BR:1,GY:2,BRICKW:3,BRICK:4,WHITE:5,SLOT:6,ROLL:7,
  GBLUE:8,GDARK:9,GTEAL:10,GREYR:11,WHITER:12,GREY:13,LOUV:14,DBRICK:15,
  BEIGE:16,BEIGEP:17,BAND:18,STORE:19,BASE:20,CHAMP:21,GPANEL:22,TILEV:23,
  CB312:24,GREENR:25,SLAT:26,YELLOW:27,WPANEL:28,DGREY:29,STAIRG:30,SHED:31};
const tileUV=(t,fu,fv)=>{const c=t&7,r=t>>3;return [(c+0.004+fu*0.992)/8,1-(r+1)/4+(0.004+fv*0.992)/4];};
/* 마감 칸(4 x 4): 0 흰 콘크리트 1 옥상 회색 2 풀 3 짙은 금속 4 나무 5 막돌 6 판석 7 기와 8 붉은 기둥 9 태양광 10 은색 금속 11 청록 금속 12~15 번호판 */
const TR={W:0,ROOF:1,GRASS:2,DARK:3,WOOD:4,RUBBLE:5,PAVE:6,GIWA:7,RED:8,SOLAR:9,SILVER:10,TEAL:11};
const trimUV=(r,fu,fv)=>{const c=r&3,w=r>>2;return [(c+0.01+fu*0.98)/4,1-(w+1)/4+(0.01+fv*0.98)/4];};
const numeralInk={"30":"#687174","31":"#677276","33":"#757f83","36":"#899298","38":"#dbe5e5","39":"#fff7e7","43":"#cad6d3","43-2":"#e1e8e2","42-1":"#34556c","44":"#f4ede3","130":"#7c8b92","131":"#798d96","312":"#808a8e","316":"#5f7078","331":"#247aa1"};
const SIGNS=[];// 번호판 글자, 순서 = 칸
const signUV=(i,fu,fv)=>{const cell=12+(i>>3),s=i&7;const c=cell&3,w=cell>>2;const sc=s&1,sr=s>>1;
  return [(c+(sc+0.03+fu*0.94)/2)/4,1-(w+1)/4+((3-sr)+0.05+fv*0.9)/4/4];};

/* ───────── 건물 표(사진 기준) ─────────
   fl 층수, fh 층고, bay 칸 폭, m 기본 칸, g 1층 칸, t 맨 위층 칸, e 짧은 변(< el m) 칸, base 지하 칸,
   cols n칸마다 흰 기둥, slab 층 띠 내밂, eave 처마 내밂, par 파라펫, pil 필로티 들임, kind 밤 용도,
   face(e,f,k,nb) 변별 칸, x 덧붙이기 */
const SPEC=[
 /* ── 아랫공대 ── */
 {id:"21-1",cl:0,fl:1,fh:3.9,m:TL.GREY,kind:0},
 {id:"30-1",cl:0,fl:1,fh:4.4,m:TL.WHITE,kind:0},
 {id:"30",name:"공과대학",cl:0,fl:5,fh:3.6,m:TL.OR,g:TL.OR,e:TL.WHITE,el:9,cols:2,eave:0.75,par:1.1,sign:"30",x:"engineering30"},
 {id:"30-2",name:"공대간이식당",cl:0,fl:1,fh:4.4,m:TL.GREY,g:TL.STORE,e:TL.GREY,el:6,eave:0.5,par:0.8,kind:0,sign:"30-2"},
 {id:"31",cl:0,fl:5,fh:3.6,m:TL.WHITER,e:TL.WHITE,el:9,eave:0.5,par:1.0,sign:"31",x:"tower31"},
 {id:"32",cl:0,fl:4,fh:3.7,m:TL.BR,e:TL.BRICK,el:8,slab:0.55,eave:0.7,par:0.9,sign:"32"},
 {id:"32-1",cl:0,fl:4,fh:3.7,m:TL.GDARK,pil:2.1,eave:0.55,par:0.4,eaveT:TR.SILVER,kind:0,sign:null,x:"louver321"},
 {id:"33",cl:0,fl:5,fh:3.7,m:TL.OR,e:TL.BRICK,el:22,eave:0.48,par:0.55,slab:0.20,sign:"33",main:p=>lecture33Wings(p).main,x:"fusionLecture"},
 {id:"34",cl:0,fl:4,fh:3.9,m:TL.GREYR,e:TL.GREY,el:9,eave:0.24,par:0.38,sign:"34",solar:1,x:"navalEngineering"},
 {id:"35",cl:0,fl:5,fh:3.7,m:TL.LOUV,e:TL.WHITE,el:7,eave:0.5,par:1.0,sign:"35"},
 {id:"36",cl:0,fl:4,fh:3.7,m:TL.BR,e:TL.WHITE,el:9,cols:2,eave:0.6,par:1.0,sign:"36",x:"external36"},
 {id:"37",cl:0,fl:5,fh:3.7,m:TL.BR,e:TL.WHITE,el:9,eave:0.6,par:1.0,sign:"37"},
 {id:"38",cl:0,fl:5,fh:4.0,m:TL.GBLUE,bay:4.0,pil:3.4,eave:0.16,par:0.35,eaveT:TR.DARK,sign:"38",x:"conferenceGlass"},
 {id:"39",cl:0,fl:5,fh:3.6,m:TL.GTEAL,e:TL.WHITE,el:5,pil:2.6,eave:0.5,par:0.65,sign:"39",solar:1,
  upper:architectureWings,face:e=>Math.abs(e.n[1])>0.8&&e.L>12?TL.GDARK:-1,x:"architectureScreens"},
 {id:"43",cl:0,fl:5,fh:3.9,m:TL.GTEAL,g:TL.GDARK,eave:0.12,par:0.30,eaveT:TR.DARK,solar:12,sign:"43",surveyed:true,x:"dataScience"},
 {id:"43-1",cl:0,fl:4,fh:4.3,m:TL.GTEAL,g:TL.GDARK,eave:0.13,par:0.35,eaveT:TR.SILVER,sign:"43-1",surveyed:true,x:"multimedia",main:multimediaOutline},
 {id:"43-2",cl:0,fl:1,fh:3.8,m:TL.GDARK,eave:0.1,par:0.18,eaveT:TR.DARK,sign:"43-2",surveyed:true,daylightBasement:true},
 {id:"44-1",cl:0,fl:4,fh:3.9,main:retailCorner,pil:1.15,m:TL.BAND,g:TL.STORE,e:TL.BAND,el:0,eave:1.3,eaveT:TR.TEAL,par:0.9,kind:2,sign:null},
 /* ── 공대 연구소(130, 131, 133, 135) ── */
 {id:"130",cl:0,fl:3,fh:3.9,m:TL.BAND,g:TL.STORE,e:TL.WHITE,el:9,eave:0.5,par:0.9,sign:"130"},
 {id:"131",cl:0,fl:4,fh:3.9,m:TL.WHITER,e:TL.WPANEL,el:8,eave:0.3,par:1.0,sign:"131"},
 {id:"133",cl:0,fl:5,fh:3.8,m:TL.GREYR,g:TL.STORE,e:TL.GREY,el:9,slab:0.5,eave:0.3,par:0.9,sign:"133"},
 {id:"135",cl:0,fl:4,fh:3.7,m:TL.BRICKW,e:TL.BRICK,el:8,eave:0.3,par:0.8,sign:null,x:"canopy135"},
 /* ── 실험동 ── */
 {id:"40",cl:1,fl:1,high:7.0,front:[-1,0],lab:"wind1",sign:"40"},
 {id:"41",cl:1,fl:2,fh:3.8,m:TL.GREYR,e:TL.GREY,el:9,eave:0.2,par:0.7,sign:"41",x:"stairbox"},
 {id:"42",cl:1,fl:3,fh:3.8,m:TL.BRICKW,e:TL.BRICK,el:9,eave:0.3,par:0.8,sign:"42"},
 {id:"42-1",cl:1,fl:2,fh:4.4,m:TL.GTEAL,g:TL.YELLOW,e:TL.GTEAL,el:0,eave:0.3,par:0.6,sign:"42-1"},
 {id:"44",cl:1,fl:2,high:9.2,front:[-1,0],lab:"wind2",sign:"44"},
 {id:"45",cl:1,fl:3,fh:3.8,m:TL.BEIGE,g:TL.BEIGE,e:TL.BEIGEP,el:9,eave:0.6,par:0.9,kind:0,sign:null,x:"entry45"},
 {id:"46",cl:1,fl:1,sign:null},
 {id:"47",cl:1,fl:3,fh:3.7,m:TL.BAND,e:TL.WHITE,el:16,eave:0.3,par:0.8,kind:0,sign:"47",x:"stairbox"},
 {id:"48",cl:1,fl:1,high:4.4,front:[0,-1],lab:"seismic",sign:null},
 {id:"48-1",cl:1,fl:1,high:4.1,front:[1,0],lab:"radio",sign:null},
 /* ── 윗공대 ── */
 {id:"310",cl:2},
 {id:"311",cl:2,fl:5,fh:3.8,m:TL.TILEV,e:TL.WHITE,el:9,eave:0.4,par:1.0,sign:"311",x:"eaveframe"},
 {id:"312",cl:2,fl:5,fh:3.9,m:TL.CB312,e:TL.WHITE,el:7,eave:0.3,par:1.0,sign:"312",cols:3},
 {id:"313",cl:2,fl:4,fh:4.0,m:TL.GDARK,e:TL.CHAMP,el:12,eave:0.2,par:0.8,sign:"313",main:machineryOutline,fins:1,bay:4.7,face:e=>machineryEndTile(e)},
 {id:"314",cl:2,fl:5,fh:3.8,m:TL.GREENR,e:TL.GREY,el:10,eave:0.2,par:0.9,sign:"314",shade:1,x:"tower314"},
 {id:"PP2",name:"제2파워플랜트",cl:2,fl:3,fh:4.6,m:TL.GREY,g:TL.ROLL,e:TL.SHED,el:12,eave:0.2,par:0.7,kind:1,sign:null,x:"stack",face:(e,f,k)=>f===1&&k%2===0?TL.GREYR:-1},
 {id:"331",cl:2,fl:3,sign:"331"},
 {id:"316",cl:2,fl:4,fh:3.9,m:TL.WHITER,e:TL.WHITE,el:10,pil:2.4,eave:0.5,par:1.0,sign:"316"}];
// Individually identified above-ground storeys and registered height in metres.
// Sources: Seoul OA-22422 / OA-22424. Zero means the register supplied no height.
const register={
  "32-1":[4,17.5],"38":[5,27.2],"39":[6,24.73],"43-1":[4,21.35],"43-2":[1,10.5],
  "44-1":[4,17.25],"130":[5,0],"131":[4,17.42],"133":[6,26.55],"135":[5,22.8],
  "41":[2,0],"42":[3,12.7],"42-1":[4,15.9],"44":[2,0],"45":[3,0],"46":[2,11.8],
  "47":[3,10.8],"48":[1,5.25],"48-1":[1,4.95],"310":[2,12.26],"311":[5,22.7],
  "312":[6,28.5],"313":[3,13.1],"314":[5,30.95],"316":[4,17.64],"331":[2,8.5]
};
const CLN=["아랫공대","실험동","윗공대"];
for(const s of SPEC)if(s.sign)s.si=SIGNS.push(s.sign)-1;

/* ───────── 지오메트리 도우미 ───────── */
// Store final encodings from the first vertex. Small close-up jobs can
// be cancelled mid-build, so don't reserve full wall pages for them.
function Acc(detail=false){
  const column=FacadeOpening.pageColumns(false,detail?256:2048);
  return {p:column(Float32Array),n:column(Int8Array,x=>Math.round(x*127)),
    u:column(Uint16Array,x=>Math.round(x*65535)),c:column(Uint16Array,T.DataUtils.toHalfFloat),
    l:column(Float32Array),indices:column(Uint32Array)};
}
function rewind(A,v,i){
  A.indices.truncate(i);A.l.truncate(v);A.u.truncate(v*2);
  A.p.truncate(v*3);A.n.truncate(v*3);A.c.truncate(v*3);
}
function vtx(A,q,l){A.p.push(q[0],q[1],q[2]);A.n.push(q[3],q[4],q[5]);A.u.push(q[6],q[7]);const k=q[8];if(k.length)A.c.push(k[0],k[1],k[2]);else A.c.push(k,k,k);A.l.push(l||0);}
// A quad has four independent attribute tuples; its two triangles share the diagonal.
// Cross products also discard zero-area triangles at dome poles and clipped wall edges.
function winding(a,b,c){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  if(nx*nx+ny*ny+nz*nz<1e-16)return 0;
  return nx*a[3]+ny*a[4]+nz*a[5]<0?-1:1;
}
function tri(A,a,b,c,l){
  const side=winding(a,b,c);if(!side)return;
  const i=A.l.length;vtx(A,a,l);vtx(A,b,l);vtx(A,c,l);
  if(side>0)A.indices.push(i,i+1,i+2);else A.indices.push(i,i+2,i+1);
}
function quad(A,a,b,c,d,l){
  const first=winding(a,b,c),second=winding(a,c,d);
  if(!first){tri(A,a,c,d,l);return;}if(!second){tri(A,a,b,c,l);return;}
  const i=A.l.length;vtx(A,a,l);vtx(A,b,l);vtx(A,c,l);vtx(A,d,l);
  if(first>0)A.indices.push(i,i+1,i+2);else A.indices.push(i,i+2,i+1);
  if(second>0)A.indices.push(i,i+2,i+3);else A.indices.push(i,i+3,i+2);
}
function* packGeometry(list){
  let n=0,count=0;for(const [A] of list){n+=A.l.length;count+=A.indices.length;}
  const P=new Float32Array(n*3),N=new Int8Array(n*3),U=new Uint16Array(n*2);
  const K=new T.Float16BufferAttribute(n*3,3),L=new Float32Array(n);
  const idx=n>65535?new Uint32Array(count):new Uint16Array(count);
  const g=new T.BufferGeometry();let off=0,first=0;
  const bounds=new T.Box3(),point=new T.Vector3();
  for(const [A,mi] of list){
    if(!A.indices.length)continue;
    const vertices=A.l.length,indices=A.indices.length;
    A.p.move(P,off*3);A.l.move(L,off);
    A.n.move(N,off*3);A.u.move(U,off*2);A.c.move(K.array,off*3);
    for(let i=0;i<vertices;i++){
      bounds.expandByPoint(point.fromArray(P,(off+i)*3));
      if(i%4096===4095)yield;
    }
    A.indices.move(idx,first,off);
    g.addGroup(first,indices,mi);off+=vertices;first+=indices;
  }
  g.setIndex(new T.BufferAttribute(idx,1));
  g.setAttribute("position",new T.BufferAttribute(P,3));g.setAttribute("normal",new T.BufferAttribute(N,3,true));
  g.setAttribute("uv",new T.BufferAttribute(U,2,true));g.setAttribute("color",K);g.setAttribute("blit",new T.BufferAttribute(L,1));
  g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());window.MemDiet?.scrap(...list.map(e=>e[0]));return g;
}
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function segDist(px,pz,a,c){const dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
function polyDist(x,z,P){let d=1e9;for(let i=0;i<P.length;i++)d=Math.min(d,segDist(x,z,P[i],P[(i+1)%P.length]));return d;}
function normRaw(a,c){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return [(c[1]-a[1])/L,-(c[0]-a[0])/L];}
function mid(a,c,n,d){return [(a[0]+c[0])/2+n[0]*d,(a[1]+c[1])/2+n[1]*d];}
function outN(a,c,P){const n=normRaw(a,c);const m=mid(a,c,n,0.2);return pip(m[0],m[1],P)?[-n[0],-n[1]]:n;}
function offsetPoly(p,d){const n=p.length,out=[];
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];const n1=outN(a,b,p),n2=outN(b,c,p);
    let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const k=clamp(1/Math.max(0.35,mx*n1[0]+mz*n1[1]),1,2.5);out.push([b[0]+mx*d*k,b[1]+mz*d*k]);}
  return out;}
function clean(P){const o=[];for(const q of P){const l=o[o.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.25)o.push([q[0],q[1]]);}
  if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.25)o.pop();
  // 거의 일직선인 꼭짓점 빼기(칸 나눔이 끊기지 않게)
  for(let i=0;i<o.length&&o.length>3;){const a=o[(i-1+o.length)%o.length],b=o[i],c=o[(i+1)%o.length];
    const cr=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/(Math.hypot(c[0]-a[0],c[1]-a[1])||1);if(cr<0.35)o.splice(i,1);else i++;}
  return o;}
function area(P){let s=0;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];s+=a[0]*c[1]-c[0]*a[1];}return Math.abs(s/2);}

/* ───────── 텍스처(모두 절차 캔버스) ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb){const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function* facadeAtlas(SW){
  const SH=SW/2,TW=SW/8,TH=SH/4,ES=0.25;// 발광, 거칠기 맵은 1/4 크기
  const [c,g]=cv(SW,SH),[ce,ge]=cv(SW*ES,SH*ES),[cr,gr]=cv(SW*ES,SH*ES);
  ge.fillStyle="#000";ge.fillRect(0,0,SW*ES,SH*ES);gr.fillStyle="rgb(0,230,0)";gr.fillRect(0,0,SW*ES,SH*ES);
  const BW=3.6,FHH=3.8,mx=TW/BW,my=TH/FHH;let X0=0,Y0=0;
  // m 단위(왼쪽 아래 원점) → 캔버스
  const RX=x=>X0+x*mx,RY=y=>Y0+TH-y*my;
  const F=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(RX(x),RY(y+h),w*mx,h*my);};
  const E=(col,x,y,w,h)=>{ge.fillStyle=col;ge.fillRect(RX(x)*ES,RY(y+h)*ES,w*mx*ES,h*my*ES);};
  const RM=(r,m,x,y,w,h)=>{gr.fillStyle=`rgb(0,${r},${m})`;gr.fillRect(RX(x)*ES,RY(y+h)*ES,w*mx*ES,h*my*ES);};
  const noise=(n,a)=>{for(let i=0;i<n;i++){const v=rnd()<0.5?40:250;g.fillStyle=`rgba(${v},${v},${v},${a*(0.4+rnd())})`;g.fillRect(X0+rnd()*TW,Y0+rnd()*TH,1+rnd()*2,1+rnd()*2);}};
  const streaks=(a)=>{for(let i=0;i<5;i++){const x=X0+rnd()*TW,w=2+rnd()*6;const gd=g.createLinearGradient(0,Y0,0,Y0+TH);gd.addColorStop(0,`rgba(60,55,50,${a})`);gd.addColorStop(1,"rgba(60,55,50,0)");g.fillStyle=gd;g.fillRect(x,Y0,w,TH);}};
  const conc=(col,x,y,w,h)=>{F(col,x,y,w,h);};
  const brick=(pal,mortar,x,y,w,h)=>{F(mortar,x,y,w,h);const ch=0.075,cw=0.23;let r=0;
    for(let yy=y;yy<y+h-0.01;yy+=ch,r++){for(let xx=x-(r%2)*cw/2;xx<x+w;xx+=cw){const q=rnd(),k=0.86+rnd()*0.26;const cc=pal[q<0.12?0:q<0.3?1:2];
        g.fillStyle=`rgb(${cc[0]*k|0},${cc[1]*k|0},${cc[2]*k|0})`;const xa=Math.max(xx,x),xb=Math.min(xx+cw-0.012,x+w);if(xb>xa)g.fillRect(RX(xa),RY(Math.min(yy+ch-0.012,y+h)),(xb-xa)*mx,(ch-0.012)*my);}}};
  const ORB=[[150,70,40],[205,110,70],[214,120,76]],DBR=[[70,45,36],[104,66,50],[92,58,44]],RDB=[[130,58,40],[176,86,62],[160,74,52]],GBR=[[70,72,74],[98,100,102],[86,88,90]];
  const panel=(col,jx,jy,x,y,w,h,jc)=>{F(col,x,y,w,h);g.fillStyle=jc||"rgba(0,0,0,0.22)";for(let xx=x+jx;xx<x+w-0.01;xx+=jx)g.fillRect(RX(xx)-1,RY(y+h),2,h*my);for(let yy=y+jy;yy<y+h-0.01;yy+=jy)g.fillRect(RX(x),RY(yy)-1,w*mx,2);};
  const GL={blue:["#5fb9ea","#2387c8","#125f9c"],dark:["#8c9aa4","#46545e","#273038"],teal:["#93d6cf","#3f978f","#24635f"],clear:["#a8bcc6","#5d7580","#33434c"],green:["#a6cdb3","#5a8f72","#355a48"]};
  // 창: 들인 그늘, 유리 그라데이션, 블라인드, 멀리언, 발광, 거칠기
  const win=(x,y,w,h,o)=>{o=o||{};const gc=GL[o.glass||"clear"],fr=o.frame||"#eef0ee",dp=o.depth==null?0.12:o.depth;
    if(dp>0){F("#2e2f30",x-0.03,y,w+0.06,h);}
    const gx=x+dp*0.6,gy=y+0.02,gw=w-dp*0.9,gh=h-dp*1.1;
    const gd=g.createLinearGradient(RX(gx),RY(gy+gh),RX(gx+gw*0.7),RY(gy));gd.addColorStop(0,gc[0]);gd.addColorStop(0.45,gc[1]);gd.addColorStop(1,gc[2]);g.fillStyle=gd;g.fillRect(RX(gx),RY(gy+gh),gw*mx,gh*my);
    if(o.blind!==false&&rnd()<0.65){g.fillStyle=`rgba(${225+rnd()*25|0},${220+rnd()*25|0},${205+rnd()*20|0},0.75)`;g.fillRect(RX(gx),RY(gy+gh),gw*mx,gh*my*(0.12+rnd()*0.4));}
    g.fillStyle="rgba(255,255,255,0.13)";g.fillRect(RX(gx+gw*0.1),RY(gy+gh),gw*mx*0.15,gh*my*0.7);
    const mu=o.mull||1.2;g.fillStyle=fr;const nm=Math.max(1,Math.round(gw/mu));for(let k=0;k<=nm;k++){const xx=gx+gw*k/nm;g.fillRect(RX(xx)-1.5,RY(gy+gh),3,gh*my);}
    g.fillRect(RX(gx),RY(gy+gh)-1,gw*mx,3);g.fillRect(RX(gx),RY(gy)-2,gw*mx,3);if(o.tr)g.fillRect(RX(gx),RY(gy+gh*o.tr)-1,gw*mx,2.5);
    if(dp>0){g.fillStyle="rgba(0,0,0,0.42)";g.fillRect(RX(x),RY(y+h),w*mx,dp*my*0.9);g.fillRect(RX(x),RY(y+h),dp*mx*0.6,h*my);}
    if(o.sill){F(o.sill,x-0.06,y-0.08,w+0.12,0.09);}
    RM(o.rough||40,o.metal||110,gx,gy,gw,gh);
    if(o.lit!==false)E(o.lc||"#ffe2b4",gx+0.05,gy+0.05,gw-0.1,gh-0.1);};
  const louvV=(x,y,w,h,sp,sw,col,sh)=>{for(let xx=x+sp/2;xx<x+w;xx+=sp){g.fillStyle=sh||"rgba(0,0,0,0.3)";g.fillRect(RX(xx)+sw*mx*0.5,RY(y+h),Math.max(1,sw*mx*0.4),h*my);g.fillStyle=col;g.fillRect(RX(xx)-sw*mx/2,RY(y+h),sw*mx,h*my);RM(180,30,xx-sw/2,y,sw,h);}};
  const tiles=[],at=(t,paint)=>tiles.push([t,paint]);
  /* 1970년대 공대: 흰 콘크리트 테 + 띠창 + 허리벽(주황 벽돌, 짙은 벽돌, 회색) */
  const band70=(t,spand)=>at(t,()=>{conc("#e9e7e1",0,0,BW,FHH);noise(TW*TH/80,0.06);
    spand(0.02,0.0,BW-0.04,1.05);F("#f4f3ef",0,1.05,BW,0.1);// 창대
    win(0.08,1.15,BW-0.16,1.95,{frame:"#f2f2ee",mull:0.9,tr:0.72,depth:0.1});
    F("#ecebe6",0,3.1,BW,0.7);g.fillStyle="rgba(0,0,0,0.18)";g.fillRect(RX(0),RY(3.1),TW,3);streaks(0.06);});
  band70(TL.OR,(x,y,w,h)=>brick(ORB,"#d9cbbb",x,y,w,h));
  band70(TL.BR,(x,y,w,h)=>brick(DBR,"#8a7a6c",x,y,w,h));
  band70(TL.GY,(x,y,w,h)=>{conc("#b9bab6",x,y,w,h);panel("#b4b6b3",1.2,9,x,y,w,h);});
  /* 붉은 벽돌 + 창 둘 */
  at(TL.BRICKW,()=>{brick(RDB,"#c8b7a6",0,0,BW,FHH);for(const x of [0.35,1.95]){F("#cfc8bb",x-0.05,2.85,1.4,0.16);win(x,0.95,1.3,1.85,{frame:"#e9ebe8",mull:0.65,tr:0.7,sill:"#d8d2c6"});}});
  at(TL.BRICK,()=>{brick(RDB,"#c8b7a6",0,0,BW,FHH);});
  at(TL.WHITE,()=>{conc("#ecebe6",0,0,BW,FHH);noise(TW*TH/70,0.06);streaks(0.05);F("#e2e1dc",0,3.72,BW,0.08);});
  at(TL.SLOT,()=>{conc("#eeede8",0,0,BW,FHH);noise(TW*TH/70,0.05);win(1.2,1.0,1.2,1.6,{frame:"#2e3236",mull:1.2,depth:0.18});});
  at(TL.ROLL,()=>{brick(DBR,"#857464",0,0,BW,FHH);F("#a9adb0",0.25,0,3.1,3.4);g.fillStyle="rgba(0,0,0,0.2)";for(let y=0.1;y<3.4;y+=0.12)g.fillRect(RX(0.25),RY(y),3.1*mx,1.5);F("#7d8184",0.15,3.4,3.3,0.25);RM(120,160,0.25,0,3.1,3.4);});
  /* 유리 커튼월 */
  const curtain=(t,gl,fr,mu,tr)=>at(t,()=>{F(fr,0,0,BW,FHH);win(0,0.0,BW,FHH-0.0,{glass:gl,frame:fr,mull:mu,tr:tr,depth:0,blind:true});F(fr,0,0,BW,0.12);F(fr,0,3.0,BW,0.12);g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(RX(0),RY(3.0),TW,2);});
  curtain(TL.GBLUE,"blue","#d6dde2",1.2,0.8);curtain(TL.GDARK,"dark","#3a4046",1.2,0.82);curtain(TL.GTEAL,"teal","#e8ecea",0.9,0.78);
  /* 금속 패널 + 띠창 */
  const ribbon=(t,pc,gl,fr,jc)=>at(t,()=>{panel(pc,1.2,0.95,0,0,BW,FHH,jc);noise(TW*TH/120,0.04);win(0,1.05,BW,1.5,{glass:gl,frame:fr,mull:1.8,depth:0.06});F(pc,0,2.55,BW,0.06);});
  ribbon(TL.GREYR,"#9ea3a7","clear","#5a6066");ribbon(TL.WHITER,"#e6e7e4","teal","#f4f4f2","rgba(0,0,0,0.12)");ribbon(TL.GREENR,"#a7adb2","green","#6a7176");
  at(TL.GREY,()=>{panel("#a2a7ab",1.2,0.95,0,0,BW,FHH);noise(TW*TH/120,0.04);});
  at(TL.LOUV,()=>{conc("#ecebe6",0,0,BW,FHH);win(0.1,0.9,BW-0.2,2.3,{frame:"#e8e8e4",mull:1.0,depth:0.15});louvV(0.1,0.25,BW-0.2,3.2,0.24,0.07,"#8d9499");F("#e9e8e3",0,3.45,BW,0.35);F("#d8d7d2",0,0,BW,0.25);});
  at(TL.DBRICK,()=>{brick(GBR,"#707276",0,0,BW,FHH);});
  at(TL.BEIGE,()=>{conc("#cbbfa8",0,0,BW,FHH);noise(TW*TH/50,0.08);for(let y=0.4;y<FHH;y+=0.45){g.fillStyle="rgba(80,60,40,0.10)";g.fillRect(RX(0),RY(y),TW,1);}win(1.1,1.2,1.4,1.4,{frame:"#3a3a36",mull:0.7,depth:0.22,sill:"#b8ad98"});streaks(0.08);});
  at(TL.BEIGEP,()=>{conc("#cbbfa8",0,0,BW,FHH);noise(TW*TH/50,0.08);for(let y=0.4;y<FHH;y+=0.45){g.fillStyle="rgba(80,60,40,0.10)";g.fillRect(RX(0),RY(y),TW,1);}streaks(0.08);});
  at(TL.BAND,()=>{conc("#f0f0ec",0,0,BW,FHH);win(0,0.95,BW,2.3,{glass:"clear",frame:"#f4f4f2",mull:1.2,depth:0.05,tr:0.25});F("#e6e6e2",0,0,BW,0.95);F("#d6d6d2",0,0.9,BW,0.06);F("#e6e6e2",0,3.25,BW,0.55);});
  at(TL.STORE,()=>{F("#dcdedc",0,0,BW,FHH);win(0.05,0.05,BW-0.1,3.1,{glass:"clear",frame:"#4a4f54",mull:1.2,depth:0.05,blind:false,tr:0.7,lc:"#fff0d6"});F("#c4c6c4",0,3.15,BW,0.65);});
  at(TL.BASE,()=>{conc("#b8b7b1",0,0,BW,FHH);noise(TW*TH/40,0.08);for(let y=0.5;y<FHH;y+=0.5){g.fillStyle="rgba(0,0,0,0.08)";g.fillRect(RX(0),RY(y),TW,1.5);}win(0.6,2.5,2.4,0.8,{frame:"#3a3e42",mull:0.8,depth:0.1});streaks(0.1);});
  at(TL.CHAMP,()=>{panel("#c9b9a1",1.2,1.27,0,0,BW,FHH,"rgba(60,50,40,0.35)");noise(TW*TH/100,0.05);F("#2d3135",0,0,0.12,FHH);F("#2d3135",BW-0.12,0,0.12,FHH);RM(110,180,0,0,BW,FHH);});
  // 43-1동 북쪽 상자, 30-2동: 가로로 긴 회색 금속판(카카오 로드뷰 1213022546, 1213022590)
  at(TL.GPANEL,()=>{F("#c6cbcf",0,0,BW,FHH);noise(TW*TH/140,0.03);for(let r=0;r<6;r++){const y=r*FHH/6;if(r%2)F("rgba(255,255,255,0.10)",0,y,BW,FHH/6);F("#8d9499",0,y,BW,0.035);F("#e2e6e8",0,y+0.035,BW,0.02);const x=r%2?1.8:0.02;F("#a2a9ae",x,y,0.03,FHH/6);}});
  at(TL.TILEV,()=>{panel("#efeee9",0.6,0.3,0,0,BW,FHH,"rgba(0,0,0,0.08)");win(0.7,0.15,0.8,3.5,{glass:"teal",frame:"#2f6c6a",mull:0.8,tr:0.3,depth:0.1});win(2.1,0.15,0.8,3.5,{glass:"teal",frame:"#2f6c6a",mull:0.8,tr:0.3,depth:0.1});});
  at(TL.CB312,()=>{conc("#d9dad6",0,0,BW,FHH);noise(TW*TH/60,0.07);F("#c9cac6",0,0,BW,1.0);win(0.05,1.0,BW-0.1,1.75,{frame:"#3b4046",mull:1.2,depth:0.35,glass:"dark"});F("#e4e5e1",0,2.75,BW,1.05);g.fillStyle="rgba(0,0,0,0.3)";g.fillRect(RX(0),RY(2.75),TW,4);streaks(0.07);});
  // 39동 원설계 사진의 이동식 여닫이 차양. 난간 뒤 금색 틀과 가로 날 사이에 창이 보인다.
  at(TL.SLAT,()=>{
    F("#dedbd3",0,0,BW,FHH);
    win(0.12,0.22,BW-0.24,3.27,{glass:"clear",frame:"#bac1bb",mull:1.1,depth:0.12,blind:false});
    F("#bc9456",0.33,0.24,0.09,3.08);F("#bc9456",1.71,0.24,0.09,3.08);
    for(let y=0.28;y<3.32;y+=0.17){
      F("#705137",0.4,y-0.025,1.32,0.10);F("#c39a5b",0.4,y+0.02,1.32,0.065);
      E("#000",0.4,y-0.025,1.32,0.11);
    }
    F("#707d81",1.8,1.18,1.72,0.04);F("#ddc89c",1.8,1.23,1.72,0.06);
    for(let y=0.35;y<1.14;y+=0.22)F("#9ca7a4",1.8,y,1.72,0.025);
  });
  at(TL.YELLOW,()=>{F("#d5a353",0,0,BW,FHH);panel("#d5a254",1.2,1.9,0,0,BW,FHH,"rgba(88,72,48,0.26)");});
  // 133, 131동: 줄눈이 또렷한 흰 금속판(카카오 로드뷰 1213023175)
  at(TL.WPANEL,()=>{panel("#eef0f0",0.9,0.95,0,0,BW,FHH,"rgba(52,62,72,0.34)");noise(TW*TH/200,0.02);});
  at(TL.DGREY,()=>{brick(GBR,"#5a5b5c",0,0,BW,FHH);});
  at(TL.STAIRG,()=>{F("#cfd5d8",0,0,BW,FHH);win(0,0,BW,FHH,{glass:"clear",frame:"#d8dcde",mull:0.9,depth:0,tr:0.5,blind:false});g.strokeStyle="rgba(40,45,50,0.6)";g.lineWidth=3;g.beginPath();g.moveTo(RX(0.2),RY(0.3));g.lineTo(RX(3.4),RY(1.9));g.moveTo(RX(3.4),RY(2.0));g.lineTo(RX(0.2),RY(3.6));g.stroke();});
  at(TL.SHED,()=>{F("#b7bcc0",0,0,BW,FHH);g.fillStyle="rgba(0,0,0,0.16)";for(let x=0.05;x<BW;x+=0.15)g.fillRect(RX(x),RY(FHH),1.5,TH);RM(90,200,0,0,BW,FHH);});
  for(const [t,paint] of tiles){X0=(t&7)*TW;Y0=(t>>3)*TH;sd=1000+t*37;paint();yield;}
  const map=tx(c,true),emi=tx(ce,true),rmt=tx(cr,false);return {map,emi,rmt};}
// Generated by tools/bake_engineering_finishes.cjs; also works before the first offline cache fill.
const fallbackFinishes="data:image/webp;base64,UklGRr4CAABXRUJQVlA4ILICAABQDgCdASpAADAAPjEYikQiIaERVAAgAwSxGcCliKKiXR0dV8+h/jT7JVZ/o/4EzIDpeZNPgnsjlcU6P9Fr2n9b/zvsA94tBT//zuPQhcOP8+1XsHh/DZWQDT5yR6jj35mWf2rNQtUMOOG2EQP0RKl0tV9uBaCfbMKzEgAA/v/z/P2NeNLI6JU7Y/LOvMS/rpqMzweBEVWz/NiKcVg3qT0sectm2Kl9PGzfg5vE/4FMnV+X/MIgafvbvL5F/o9ppqKkNhuaegaDnwVKyNncNjYW6Bnf1vkHR46XAfaaXPi+qNqFoA1tKJSAAzHLWLv8nh8nYz7WCybsRIVBUvF/1R/onzLbqGbInvYxbdKR4he0g+Bn/HAUHHAGNYAoWLDv0lKN8Rmkx4kDnaMey3kfx/UNDeqdaj/lseFFqeWsDUj3nb9nQy0EcYxZefGnx0yNbtp67Bcc+/+vH64KkzHMJG2+xp8zeDEQoqyJ8/7FLAZc5OOet/aXDuFfdffkKxhU9xkPtYSHCafR86VKeo9HZh8YynP8ttQetQcXRcbV3aL1rRFj8nKN+0M935r/jIM/6N/ekmfR4WD/xRzt4j+l7H85JTdne/8Jnw5r19llR81HCAvKrKLgVRsX/7/VZLCcnBliwly2vLHjxPmJltlrX7X6ooV8pGuZL+o2/yYAQwHo0nZV+oxFjFlQnxlX8dxXecfpUq8rof9Ze//BNS7XrGWFPujv/7WhArqlXvszr9ux7lf/5IQSLQe/CRkko9ajzlXHDLAnMmL6P00dyGT9fgLdzxGw76a71eJGJ6b36eDCuXE6VkxWMKwFK0szKL81ma7Y/9Uhv//k8QX/+gT4d6EH4xhrhZyzupV+hogoN/9ktAsJeev6Ni4iR7m8XUWrqzjKs6ectMZZje+p1R8QUIIJgAA=";
async function loadFinishes(){
  const image=new Image();
  image.decoding="async";
  const small="tex/engineering-finishes-small.webp";
  for(const url of MOBILE?[small,fallbackFinishes]:["tex/engineering-finishes.webp",small,fallbackFinishes]){
    image.src=url;
    try{await image.decode();return image;}catch{/* Try the next baked size. */}
  }
  throw new Error("Engineering finishes could not be decoded");
}
function trimAtlas(S,finishes){
  const [c,g]=cv(S,S),C=S/4;
  g.drawImage(finishes,0,0,S,3*C);
  // 번호판: 칸 하나 = 가로 2 x 세로 4 자리, 흰 바탕에 짙은 회색 숫자(사진의 꼭대기 번호 글자)
  for(let i=0;i<SIGNS.length&&i<32;i++){const cellI=12+(i>>3),s=i&7;const x=(cellI&3)*C+(s&1)*C/2,y=(cellI>>2)*C+(s>>1)*C/4;
    g.clearRect(x,y,C/2,C/4);g.fillStyle=numeralInk[SIGNS[i]]||"#82898b";g.textAlign="center";g.textBaseline="middle";
    const t=SIGNS[i];g.font=`700 ${(C/4*(t.length>3?0.62:0.78))|0}px 'Noto Sans KR',Arial,sans-serif`;SignLettering.line(g,t,x+C/4,y+C/8+1,C*.45);}
  return tx(c,true);}

/* ───────── 밤 ───────── */
function nightK(G){return G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;}

// Keep the fixed buildings in two shared draws. On a LOD change the original
// indices are copied by building range, omitting the flat panes replaced by detail.
function districtWindows(geo,C,faces,flat){
  const backup=geo.index.array.slice(),indices=geo.index.array;
  const trimStart=faces+flat;
  geo.index.setUsage(T.DynamicDrawUsage);geo.clearGroups();
  geo.addGroup(0,trimStart,0);geo.addGroup(trimStart,indices.length-trimStart,1);
  function select(){
    let face=0,trim=trimStart;
    function copy(to,lo,hi){
      if(hi>lo)indices.set(backup.subarray(lo,hi),to);
      return to+hi-lo;
    }
    for(const q of C.members)if(!q.hidden)face=copy(face,q.start[0],q.end[0]);
    for(const q of C.members)if(!q.hidden&&!q.near)face=copy(face,faces+q.start[1],faces+q.end[1]);
    for(const q of C.members)if(!q.hidden)trim=copy(trim,trimStart+q.start[2],trimStart+q.end[2]);
    // Plaza and pavilion geometry follows the last building's trim.
    trim=copy(trim,trimStart+(C.members.at(-1)?.end[2]||0),backup.length);
    geo.groups[0].count=face;geo.groups[1].count=trim-trimStart;
    geo.index.needsUpdate=true;
  }
  return select;
}

/* ───────── 짓기 도우미 ───────── */
let G=null,gh=null;
function box(A,q,y0,w,h,d,ry,r,k,bottom=true){
  // Thin glazing bars, railings and sign supports are below a pixel at the far radius.
  if(A.panes&&Math.max(w,h,d)>.35&&((w<.15&&h<.15)||(h<.15&&d<.15)||(w<.15&&d<.15))){
    A.panes.push({bar:[q,y0,w,h,d,ry,r,k,bottom]});return;
  }
  BuildingGeometry.boxPanels(A,q,y0,w,h,d,ry,bottom?6:5,quad,n=>{
    return (x,y,z,u,v)=>{
      const t=trimUV(r,u,v);
      return [x,y,z,n[0],n[1],n[2],t[0],t[1],k?.length?k.map(v=>v*(n[1]>0?1:n[1]<0?0.6:0.9)):(k||1)*(n[1]>0?1:n[1]<0?0.6:0.9)];
    };
  });
}
// 외벽 칸 상자(아틀라스 칸으로 네 옆면)
function fbox(A,q,y0,w,h,d,ry,t,fh,bay,kind){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,lz)=>[q[0]+lx*cs-lz*sn,q[1]+lx*sn+lz*cs];
  const C=[P(-w/2,-d/2),P(w/2,-d/2),P(w/2,d/2),P(-w/2,d/2)];return walls(A,C,{Y0:y0,FH:fh,BAY:bay||3.6,f0:()=>0,f1:Math.round(h/fh),tile:()=>t,kind:kind||1,seed:hash(q[0]|0,q[1]|0,7)});}
// Slim structural member between two points at different elevations, using the trim atlas.
function incline(A,a,ay,b,by,w,mat){
  const edge=new T.Vector3(b[0]-a[0],by-ay,b[1]-a[1]);
  const axis=edge.clone().normalize(),side=new T.Vector3(-axis.z,0,axis.x).normalize(),up=new T.Vector3().crossVectors(side,axis).normalize();
  const ring=(p,y)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([l,h])=>new T.Vector3(p[0],y,p[1]).addScaledVector(side,l*w/2).addScaledVector(up,h*w/2));
  const low=ring(a,ay),high=ring(b,by),uv=trimUV(mat,.5,.5);
  for(let i=0;i<4;i++){const j=(i+1)%4,n=low[j].clone().sub(low[i]).cross(edge).normalize();
    const v=p=>[p.x,p.y,p.z,n.x,n.y,n.z,...uv,.96];quad(A,v(low[i]),v(low[j]),v(high[j]),v(high[i]));}
}
// Dimensions reference a 3.6 x 3.8 m atlas bay. The punched openings, ribbon lights
// and curtain-wall transoms have different profiles; secondary faces retain their atlas.
function opening(bounds, depth, frame, verticals, horizontals, metal, glass, sill=0, wall) {
  return {bounds,depth,frame,verticals,horizontals,metal,glass,sillProjection:sill,wall};
}
const bandFrame=opening([.08,1.15,3.52,3.1],.23,.065,[.25,.5,.75],[.72],TR.DARK,TL.GDARK,.06);
const darkRibbon=opening([.01,1.05,3.59,2.55],.16,.06,[.5],[],TR.DARK,TL.GDARK);
const lobbyFrame=opening([.05,.05,3.55,3.15],.13,.075,[.33,.67],[.70],TR.DARK,TL.GTEAL);
const blueCurtain=opening([.035,.055,3.565,3.745],.105,.07,[.33,.67],[.26,.78],TR.SILVER,TL.GBLUE);
const tealCurtain=opening([.035,.055,3.565,3.745],.10,.055,[.25,.5,.75],[.76],TR.DARK,TL.GTEAL);
const engineeringGlass={
  [TL.OR]:bandFrame,[TL.BR]:bandFrame,[TL.GY]:bandFrame,
  [TL.WHITER]:opening([.01,1.05,3.59,2.55],.19,.065,[.34,.68],[],TR.DARK,TL.GTEAL),
  [TL.GREYR]:darkRibbon,[TL.GREENR]:opening([.01,1.05,3.59,2.55],.14,.06,[.5],[.36],TR.SILVER,TL.GTEAL),
  [TL.LOUV]:opening([.08,.23,3.52,3.46],.40,.08,[.33,.67],[.73],TR.SILVER,TL.GTEAL,0,TL.WHITE),
  [TL.BAND]:opening([.01,.95,3.59,3.25],.21,.062,[.34,.68],[.25],TR.SILVER,TL.GTEAL),
  [TL.BRICKW]:opening([.42,.91,3.15,2.87],.24,.084,[.5],[.24],TR.DARK,TL.GDARK,.15,TL.BRICK),
  [TL.SLOT]:opening([1.20,1.0,2.40,2.60],.23,.06,[.64],[],TR.DARK,TL.GTEAL,.055),
  [TL.BEIGE]:opening([1.10,1.2,2.50,2.6],.31,.07,[.5],[],TR.DARK,TL.GDARK,.11),
  [TL.CB312]:opening([.05,1.0,3.55,2.75],.37,.08,[.5],[],TR.DARK,TL.GDARK,.10),
  [TL.TILEV]:opening([.42,.20,3.18,3.52],.36,.09,[.23,.75],[.41],TR.TEAL,TL.GTEAL,0,TL.WHITE),
  [TL.SLAT]:opening([.1,.19,3.5,3.52],.25,.07,[.52],[.28],TR.SILVER,TL.GTEAL,0,TL.WHITE),
  [TL.STORE]:lobbyFrame,[TL.GBLUE]:blueCurtain,[TL.GTEAL]:tealCurtain,
  [TL.GDARK]:opening([.04,.05,3.56,3.74],.12,.072,[.5],[.77],TR.DARK,TL.GDARK)
};
// 학교 정면과 주차장 쪽 거리뷰에 대응하는 줄창·벽돌 개구. 건물별 적용이라
// 동일한 외장 타일을 사용하는 다른 건물의 창을 바꾸지 않는다.
const researchSashes={
  // 313: the campus map photo F_BUILD_0000184 shows three blue panes
  // above a pair of low transoms. The east end faces the road in pano 1213023469.
  "313":{tile:TL.GDARK,profile:opening([.05,.10,3.55,3.62],.21,.07,[.33,.67],[.17,.32],TR.DARK,TL.GBLUE)},
  "130":{tile:TL.BAND,profile:opening([.03,1.16,3.57,2.65],.19,.064,[.33,.67],[.7],TR.DARK,TL.GDARK,.07,TL.BEIGE)},
  "131":{tile:TL.WHITER,profile:opening([.10,1.51,3.50,2.45],.18,.058,[.5],[],TR.SILVER,TL.GTEAL,.07,TL.WPANEL)},
  "133":{tile:TL.WHITER,profile:opening([.02,1.08,3.58,2.80],.22,.058,[.33,.67],[.70],TR.SILVER,TL.GBLUE,.08,TL.WHITE)},
  "135":{tile:TL.BRICKW,profile:opening([.31,.87,3.27,2.89],.25,.072,[.5],[.73],TR.SILVER,TL.GDARK,.12,TL.BRICK)}
};
const glassSlats=new Set([TL.SLAT,TL.LOUV]);
function windowProfile(site,t,n){
  if(!site||(!site.allFaces&&site.n[0]*n[0]+site.n[1]*n[1]<.80&&
      !(site.other&&site.other[0]*n[0]+site.other[1]*n[1]>.78)))return null;
  return site.sash?.tile===t?site.sash.profile:engineeringGlass[t];
}
function sculptEngineeringCell(A,trim,cell) {
  const {profile,reveal,pa,pc,n,y0,fh,ba,bc,t,bl,shade}=cell;
  const dx=pc[0]-pa[0],dz=pc[1]-pa[1],width=Math.hypot(dx,dz),ax=dx/width,az=dz/width;
  const [l,bot,r,cap]=profile.bounds;
  const left=l*width/3.6,right=r*width/3.6,bottom=bot*fh/3.8,top=cap*fh/3.8;
  const world=(x,y,z)=>[pa[0]+ax*x+n[0]*z,y0+y,pa[1]+az*x+n[1]*z];
  const front=(u,y)=>[...world(u*width,y,0),n[0],0,n[1],...tileUV(profile.wall??t,u,y/fh),shade];
  const cover=(a,b,yb0,yb1,yt)=>{
    if(b-a>.0001&&(yt>yb0+.001||yt>yb1+.001))quad(A,front(a,yb0),front(b,yb1),front(b,yt),front(a,yt),bl);
  };
  cover(0,1,ba-y0,bc-y0,bottom);cover(0,1,top,top,fh);
  cover(0,left/width,bottom,bottom,top);cover(right/width,1,bottom,bottom,top);
  const emit=(kind,points,normal)=>{
    const glass=kind==="glass", target=glass?A:trim;
    const metal=kind==="sill"?TR.SILVER:kind==="reveal"?reveal:profile.metal;
    const color=shade*(glass?.86+.15*(bl%1):kind==="reveal"?.74:.95);
    const N=[ax*normal[0]+n[0]*normal[2],normal[1],az*normal[0]+n[1]*normal[2]];
    const face=points.map(([x,y,z])=>{
      const u=clamp((x-left)/(right-left),0,1),v=clamp((y-bottom)/(top-bottom),0,1);
      const tex=glass?tileUV(profile.glass,.40+.07*u,.29+.37*v):trimUV(metal,.23+.26*u,.23+.26*v);
      return [...world(x,y,z),...N,...tex,color];
    });
    quad(target,...face,glass?bl:0);
  };
  FacadeOpening.write(emit,{...profile,left,right,bottom,top,frameDepth:Math.min(.10,profile.depth*.56)});
  const blind=bl%1;
  if(blind>.62&&[TL.BRICKW,TL.GREYR,TL.BR,TL.OR,TL.GY,TL.TILEV].includes(t)){
    const divisions=[0,...profile.verticals,1],j=Math.min(divisions.length-2,Math.floor((blind-.62)/.38*(divisions.length-1)));
    const a=left+(right-left)*divisions[j]+.025,b=left+(right-left)*divisions[j+1]-.025;
    const high=top-.045,low=high-(top-bottom)*(.2+.65*blind);
    const blindZ=-profile.depth+Math.min(.055,profile.depth*.35);
    const face=[[a,low],[b,low],[b,high],[a,high]].map(([x,y])=>[...world(x,y,blindZ),n[0],0,n[1],...trimUV(TR.W,.36,.42),.58+.24*blind]);
    quad(trim,...face);
  }
  if(glassSlats.has(t)){
    // 35: pivoting aluminium screens cover one part of each lab bay. 39: narrower
    // timber shutters on the south corridor, as in the architect's completion photos.
    const lab=t===TL.LOUV, a=lab?width*.59:width*.10,b=lab?width*.94:width*.47;
    const angle=Math.atan2(az,ax), offset=lab?.20:.16,mat=lab?TR.SILVER:TR.WOOD;
    const place=(x,z)=>[pa[0]+ax*x+n[0]*z,pa[1]+az*x+n[1]*z];
    for(const x of [a,b])box(trim,place(x,offset),y0+bottom,.055,top-bottom,.09,angle,mat,.92);
    const rows=lab?14:12;
    for(let j=0;j<rows;j++){
      const y=bottom+(j+.5)*(top-bottom)/rows;
      const blade=(v,dy,depth,normal,k)=>[...world(v,y+dy,depth),...normal,...trimUV(mat,.5,.45),k];
      const faceN=[n[0],0,n[1]],upper=[n[0]*.32,.948,n[1]*.32];
      quad(trim,blade(a,-.03,offset+.055,faceN,.75),blade(b,-.03,offset+.055,faceN,.75),
        blade(b,.03,offset+.055,faceN,.93),blade(a,.03,offset+.055,faceN,.93));
      quad(trim,blade(a,.03,offset+.055,upper,.96),blade(b,.03,offset+.055,upper,.96),
        blade(b,.07,offset-.055,upper,.96),blade(a,.07,offset-.055,upper,.96));
    }
  }

}

/* 벽: 변마다 칸 x 층. 칸 아래는 지면 - 0.6m 까지만 */
function wallEdge(A,P,o,i){let n=0;const BAY=o.BAY||3.6,FH=o.FH,groundAt=o.groundAt||gh;
  const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.2)return 0;const nn=outN(a,c,P);
  const nb=Math.max(1,Math.round(L/BAY));const e={a,c,L,n:nn,i};const f0=o.f0(e);
  let pa=a,ga=groundAt(a[0]+nn[0]*0.8,a[1]+nn[1]*0.8);
  for(let k=0;k<nb;k++){const t1=(k+1)/nb,pc=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
    const md=[(pa[0]+pc[0])/2,(pa[1]+pc[1])/2];const gc=groundAt(pc[0]+nn[0]*0.8,pc[1]+nn[1]*0.8);
    for(let f=f0;f<o.f1;f++){const y0=o.Y0+f*FH,y1=y0+FH;const ba=Math.max(y0,ga-0.6),bc=Math.max(y0,gc-0.6);if(ba>=y1-0.02&&bc>=y1-0.02)continue;
      const tl=o.tile(e,md,f,k,nb);if(tl<0)continue;
      const shade=(0.84+0.16*Math.abs(nn[0]))*(f<=0?0.93:1);const bl=(o.kind!=null?o.kind:1)+(5+Math.floor(87*hash(i*31+k,f+50,(o.seed*1e4)|0)))/97;
      const profile=windowProfile(A.site,tl,nn);
      const detailed=profile&&L/nb>=1.4&&Math.max(ba,bc)<=y0+profile.bounds[1]*FH/3.8;
      if(detailed){
        A.panes.push({profile,reveal:A.site.reveal,pa,pc,n:nn,y0,fh:FH,ba,bc,t:tl,bl,shade});
        A.site.count++;
      }
      const V=(p,y)=>{const uv=tileUV(tl,(p===pa?0:1),clamp((y-y0)/FH,0,1));return [p[0],y,p[1],nn[0],0,nn[1],uv[0],uv[1],shade*clamp(0.74+0.26*(y-Math.min(ga,gc))/3,0.74,1)];};
      quad(detailed?A.flat:A,V(pa,Math.min(ba,y1)),V(pc,Math.min(bc,y1)),V(pc,y1),V(pa,y1),bl);n++;}
    pa=pc;ga=gc;
  }
  return n;}
function walls(A,P,o){
  let count=0;
  for(let i=0;i<P.length;i++)count+=wallEdge(A,P,o,i);
  return count;
}
function* wallSlices(A,P,o){
  let count=0;
  for(let i=0;i<P.length;i++){count+=wallEdge(A,P,o,i);yield;}
  return count;
}
// 처마 띠: 바깥으로 d 내민 판 y0~y1, 안쪽은 yr 까지 파라펫(yr<y1 일 때)
function eaveRing(A,P,d,y0,y1,yr,r,soffit=P){const Q=offsetPoly(P,d),ii=yr<y1-.05?offsetPoly(P,-.3):null;r=r||0;
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const a=P[i],c=P[j],qa=Q[i],qc=Q[j];const no=outN(a,c,P);
    const TV=(p,y,nx,ny,nz,fu,fv,k)=>{const t=trimUV(r,fu,fv);return [p[0],y,p[1],nx,ny,nz,t[0],t[1],k];};
    quad(A,TV(qa,y0,no[0],0,no[1],0,0,0.95),TV(qc,y0,no[0],0,no[1],1,0,0.95),TV(qc,y1,no[0],0,no[1],1,1,0.95),TV(qa,y1,no[0],0,no[1],0,1,0.95));
    quad(A,TV(a,y1,0,1,0,0,0,1),TV(c,y1,0,1,0,1,0,1),TV(qc,y1,0,1,0,1,1,1),TV(qa,y1,0,1,0,0,1,1));
    if(d>0.05)quad(A,TV(soffit[i],y0,0,-1,0,0,0,0.55),TV(qa,y0,0,-1,0,0,1,0.55),TV(qc,y0,0,-1,0,1,1,0.55),TV(soffit[j],y0,0,-1,0,1,0,0.55));
    if(yr<y1-0.05){quad(A,TV(ii[i],yr,-no[0],0,-no[1],0,0,0.78),TV(ii[j],yr,-no[0],0,-no[1],1,0,0.78),TV(ii[j],y1,-no[0],0,-no[1],1,1,0.78),TV(ii[i],y1,-no[0],0,-no[1],0,1,0.78));
      quad(A,TV(ii[i],y1,0,1,0,0,0,1),TV(ii[j],y1,0,1,0,1,0,1),TV(c,y1,0,1,0,1,1,1),TV(a,y1,0,1,0,0,1,1));}}}
function roof(A,P,y,r,k){let ix;try{ix=T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[]);}catch(e){ix=[];}
  for(const [i,j,l] of ix){const V=v=>{const t=trimUV(r,((v[0]%8)+8)%8/8,((v[1]%8)+8)%8/8);return [v[0],y,v[1],0,1,0,t[0],t[1],k||0.9];};tri(A,V(P[i]),V(P[j]),V(P[l]));}}
function signQuad(A,si,c,n,y,w,h){if(!numeralInk[SIGNS[si]])return;
  const [width,height]=SignLettering.contain(w,h,2*.94/.90);y+=(h-height)/2;w=width;h=height;
  const rr=[n[1],-n[0]],off=0.06;
  const Q=(dx,dy,fu,fv)=>{const p=[c[0]+rr[0]*dx+n[0]*off,y+dy,c[1]+rr[1]*dx+n[1]*off];const t=signUV(si,fu,fv);return [p[0],p[1],p[2],n[0],0,n[1],t[0],t[1],1];};
  quad(A,Q(-w/2,0,0,0),Q(w/2,0,1,0),Q(w/2,h,1,1),Q(-w/2,h,0,1));}
// 기운 판(태양광): 가운데 c, 높이 y, 가로 w(ry 방향) x 깊이 d, 앞쪽(남, +z)으로 tilt
function panelTilt(A,c,y,w,d,ry,tilt,r){const cs=Math.cos(ry),sn=Math.sin(ry);const dz=Math.cos(tilt)*d/2,dy=Math.sin(tilt)*d/2;
  const P=(lx,ly,lz)=>[c[0]+lx*cs-lz*sn,y+ly,c[1]+lx*sn+lz*cs];const nl=[0,Math.cos(tilt),Math.sin(tilt)];const nw=[nl[0]*cs-nl[2]*sn,nl[1],nl[0]*sn+nl[2]*cs];
  const V=(p,fu,fv,k,n)=>{const t=trimUV(r,fu,fv);return [p[0],p[1],p[2],n[0],n[1],n[2],t[0],t[1],k];};
  const a=P(-w/2,dy,-dz),b=P(w/2,dy,-dz),c2=P(w/2,-dy,dz),d2=P(-w/2,-dy,dz);
  quad(A,V(a,0,1,1,nw),V(b,1,1,1,nw),V(c2,1,0,1,nw),V(d2,0,0,1,nw));const nd=[-nw[0],-nw[1],-nw[2]];quad(A,V(a,0,1,0.4,nd),V(d2,0,0,0.4,nd),V(c2,1,0,0.4,nd),V(b,1,1,0.4,nd));
  box(A,[(d2[0]+c2[0])/2,(d2[2]+c2[2])/2],y-0.6,0.08,0.6-dy,0.08,ry,TR.DARK,0.8);}
function longest(P){let best=null;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(!best||L>best.L)best={a,c,L,i,n:outN(a,c,P),ry:Math.atan2(c[1]-a[1],c[0]-a[0])};}return best;}
// At the east 311 entrance the road rises towards the south. Five shallow
// treads reach the glazed lobby. The octagonal window belongs to the blind
// stone panel above the canopy, separate from the west EDRC inscription.
function chemicalInstituteEntry(trim,e,roofLevel){
  const z=1445.0,t=(z-e.a[1])/(e.c[1]-e.a[1]);
  const at=(across,out)=>along(e,t+across/e.L,out);
  const grade=window.Roads?.groundHeight||gh;
  const deck=grade(...at(0,6.2))+.84,front=.74,width=8.6;
  const block=(u,d,y,w,h,depth,mat,tint=1)=>box(trim,at(u,d),y,w,h,depth,e.ry,mat,tint);
  const apronPoint=at(0,11),apron=grade(...apronPoint);
  const origin=at(0,0),tx=(e.c[0]-e.a[0])/e.L,tz=(e.c[1]-e.a[1])/e.L;
  API.entry311Floor=(x,z)=>{
    const dx=x-origin[0],dz=z-origin[1],across=dx*tx+dz*tz,depth=dx*e.n[0]+dz*e.n[1];
    if(Math.abs(across)>3.55||depth<.72||depth>5.135)return null;
    const riser=depth<3.475?0:Math.min(4,1+Math.floor((depth-3.475)/.415));
    return deck-riser*.156;
  };
  // The pavement follows the street's crossfall instead of floating on a single plane.
  const slab=(u,d,s,t,accent)=>{const q=at(u,d),h=grade(...q)+.07;
    return [q[0],h,q[1],0,1,0,...trimUV(accent?TR.ROOF:TR.W,.2+s*.5,.2+t*.5),accent?.80:.86];};// 흰 블록에 회색 네모가 드문드문
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const u=i*.50-4,d=j*.50+5.1,accent=(i*7+j*13)%23%6===5;
    const a=slab(u,d,0,0,accent),b=slab(u+.5,d,1,0,accent),c=slab(u+.5,d+.5,1,1,accent),f=slab(u,d+.5,0,1,accent);
    if((b[2]-a[2])*(f[0]-a[0])-(b[0]-a[0])*(f[2]-a[2])>0)quad(trim,a,b,c,f);
    else quad(trim,f,c,b,a);
  }
  for(let j=0;j<5;j++){const top=deck-j*.156;
    block(0,3.26+j*.415,apron-.25,7.1,top-apron+.25,.43,TR.W,.76);
    block(0,3.46+j*.415,top-.046,7.05,.055,.050,TR.SILVER,.69);
  }
  block(0,1.90,deck-1.05,7.22,1.05,2.36,TR.W,.79);
  block(0,.39,deck+3.26,width,Math.max(1,roofLevel-deck-3.26),.75,TR.W,.97);
  for(let y=deck+4.15;y<roofLevel-.20;y+=.92)block(0,front+.03,y,width,.028,.025,TR.ROOF,.80);
  for(const u of [-3.20,0,3.20])block(u,front+.035,deck+3.67,.027,roofLevel-deck-3.67,.025,TR.ROOF,.78);
  block(0,.82,deck-.02,width,3.00,.36,TR.DARK,.65);
  // 현관은 벽 폭 가득한 맑은 유리 일곱 칸에 은색 창살(로드뷰 1213023419, 2026-08)
  for(let i=0;i<7;i++)block(-3.45+i*1.15,1.04,deck+.12,1.09,2.66,.10,TR.DARK,1.5);
  for(let i=0;i<=7;i++)block(-4.02+i*1.15,1.10,deck+.02,.07,2.92,.10,TR.SILVER,.88);
  for(const y of [.10,2.16])block(0,1.11,deck+y,8.1,.07,.10,TR.SILVER,.88);
  for(const u of [-.16,.16])block(u,1.21,deck+.88,.055,.47,.095,TR.SILVER);
  block(0,1.86,deck+2.97,width+.28,.53,2.50,TR.W);
  block(0,3.13,deck+2.94,width+.32,.075,.14,TR.SILVER,.79);
  window.CampusInscriptions?.place(trim,"311-icp",at(0,3.15),e.n,deck+3.035,5.50,.40);
  // Triangulate the eight clipped corners in the facade plane.
  function pane(radius,out,mat){
    const uv=trimUV(mat,.5,.53),vertex=(u,y)=>{const p=at(u,out);return [p[0],deck+5.17+y,p[1],e.n[0],0,e.n[1],...uv,.79];};
    const rim=Array.from({length:8},(_,i)=>{const a=(i+.5)*Math.PI/4;return vertex(radius*Math.cos(a),radius*.82*Math.sin(a));});
    const center=vertex(0,0);
    for(let i=0;i<8;i++)tri(trim,center,rim[i],rim[(i+1)%8]);
  }
  pane(1.64,front+.084,TR.SILVER);pane(1.54,front+.10,TR.DARK);
  for(const k of [-.5,.5]){block(k,front+.131,deck+4.02,.05,2.30,.05,TR.SILVER,.5);block(0,front+.133,deck+5.14+k*1.25,2.76,.05,.05,TR.SILVER,.5);}
  block(0,front+.133,deck+4.02,.069,2.30,.055,TR.SILVER,.59);
  block(0,front+.135,deck+5.14,2.76,.055,.055,TR.SILVER,.59);
  for(const u of [-3.71,3.71])block(u,2.85,deck-.54,.23,1.03,4.65,TR.W,.92);
}
function facadeEdges(P){
  return P.map((a,i)=>{
    const c=P[(i+1)%P.length],dx=c[0]-a[0],dz=c[1]-a[1];
    return {a,c,L:Math.hypot(dx,dz),n:outN(a,c,P),ry:Math.atan2(dz,dx)};
  });
}
function along(edge,t,offset){
  return [edge.a[0]+(edge.c[0]-edge.a[0])*t+edge.n[0]*offset,
          edge.a[1]+(edge.c[1]-edge.a[1])*t+edge.n[1]*offset];
}
// 43동 주차장 쪽의 태양전지 입면은 북동향의 짧은 변이다.
function dataScienceLobby(e){return e.n[1]<-.85||(e.n[0]<-.85&&e.a[1]<523&&e.c[1]<523);}
function dataSciencePanelFace(e){return e.n[0]>.85&&e.n[1]>.15&&e.L>10;}
// 2026년 7월 도로뷰 1212805243. 아래 세 줄은 연속된 태양전지이고 그 위는 유리 창띠와 번갈아 나온다.
function dataSciencePanels(F,Tm,edge,bottom,roof){
  const columns=26,rows=9,right=.955,pitch=(right-.015)/columns;
  const parkingGrade=Math.max(...[0,.5,1].map(t=>gh(...along(edge,t,.3))));
  const start=parkingGrade+1.45,height=(roof-start)/rows;
  const glassBands=new Set([3,4,7,10,11,15,16,20]);
  const glassAt=(col,row)=>col===20||(row>=3&&glassBands.has(col));
  const x=col=>right-col*pitch;
  cladding(F,edge,0,1,bottom,roof,TL.GREY,-.12);
  for(let col=0;col<columns;col++)for(let row=0;row<rows;row++){
    const glass=glassAt(col,row),spandrel=glass&&row%3===1,material=spandrel?TR.SILVER:TR.SOLAR;
    const y=start+row*height;
    const vertex=(u,v)=>{
      const [px,pz]=along(edge,x(col+1-u),glass?-.07:0);
      const uv=glass&&!spandrel?tileUV(TL.GDARK,.39+.21*u,.16+.59*v):trimUV(material,u,v);
      return [px,y+v*height,pz,edge.n[0],0,edge.n[1],...uv,spandrel?.60:glass?.98:.67];
    };
    quad(glass&&!spandrel?F:Tm,vertex(0,0),vertex(1,0),vertex(1,1),vertex(0,1));
  }
  // 연속된 창틀은 한 부재로 합친다. 유리 구간에는 가는 검은 프레임만 보인다.
  const boundaryIsWhite=(col,row)=>(col>0&&!glassAt(col-1,row))||(col<columns&&!glassAt(col,row));
  for(let col=0;col<=columns;col++){
    for(const [lo,hi] of [[0,3],[3,rows]]){
      const white=boundaryIsWhite(col,lo);
      box(Tm,along(edge,x(col),white?.065:-.02),start+lo*height,
        white?.101:.042,(hi-lo)*height,white?.13:.075,edge.ry,white?TR.W:TR.DARK);
    }
  }
  const whiteRail=(col,row)=>!glassAt(col,Math.min(row,rows-1))||(row>0&&!glassAt(col,row-1));
  for(let row=0;row<=rows;row++){
    let col=0;
    while(col<columns){
      const first=col,white=whiteRail(col,row);
      do{col++;}while(col<columns&&white===whiteRail(col,row));
      box(Tm,along(edge,x((first+col)/2),white?.066:-.018),start+row*height-.048,
        (col-first)*pitch*edge.L,white?.105:.062,white?.135:.082,edge.ry,white?TR.W:TR.DARK);
    }
  }
  const slot=x(20.5),door=x(24),doorBase=gh(...along(edge,door,.30))-.05;
  cladding(F,edge,slot-pitch/2,slot+pitch/2,bottom+.25,start,TL.GDARK,.015);
  cladding(F,edge,door-1.35*pitch,door+1.35*pitch,doorBase,doorBase+2.18,TL.GDARK,.018);
  box(Tm,along(edge,door,.41),doorBase+2.18,2.9*pitch*edge.L,.16,.95,edge.ry,TR.ROOF);
}
// 43-1동 동쪽 복도는 도로를 따라 완만하게 꺾이는 유리면이다.
function multimediaOutline(P){
  const result=[];
  for(let i=0;i<P.length;i++){
    const a=P[(i+P.length-1)%P.length],b=P[i],c=P[(i+1)%P.length];
    if(b[0]<45 || b[1]>605){result.push(b);continue;}
    const bend=(p,k)=>b[k]+(p[k]-b[k])*0.27;
    for(let j=0;j<=5;j++){
      const t=j/5;
      result.push([0,1].map(k=>(1-t)**2*bend(a,k)+2*t*(1-t)*b[k]+t*t*bend(c,k)));
    }
  }
  return result;
}
// 35동 동쪽 면에서 비스듬히 튀어나온 계단실 벽(카카오 로드뷰 1213022443)
const stairWall35=e=>e.n[0]>.6&&e.n[1]<-.4&&e.L>8;
const multimediaRoadFace=e=>e.n[0]>.45||e.n[1]<-.7;
function multimediaOpenFloor(P,Y0,FH){
  let sum=0,n=0;for(const e of facadeEdges(P))if(multimediaRoadFace(e)){sum+=gh(...along(e,.5,.8))*e.L;n+=e.L;}
  return clamp(Math.round((sum/(n||1)-Y0)/FH),0,2);
}
// 44-1's north shopfront bends around onto the campus road (2025-09-09).
function retailCorner(P){
  const i=P.reduce((best,p,k)=>p[0]+p[1]<P[best][0]+P[best][1]?k:best,0);
  const corner=P[i],prev=P[(i+P.length-1)%P.length],next=P[(i+1)%P.length];
  const towards=p=>p.map((v,k)=>corner[k]+(v-corner[k])*4.1/Math.hypot(p[0]-corner[0],p[1]-corner[1]));
  const a=towards(prev),c=towards(next);
  const bend=Array.from({length:6},(_,k)=>{const t=k/5;return a.map((v,j)=>(1-t)**2*v+2*t*(1-t)*corner[j]+t*t*c[j]);});
  return [...P.slice(0,i),...bend,...P.slice(i+1)];
}
// 창 위나 양옆의 판재를 실물 판 크기로 분할해 아틀라스와 야간 창의 경계를 맞춘다.
function cladding(F,edge,start,end,bottom,top,tile,offset=0.13,shade=0.94){
  const nx=edge.n[0],nz=edge.n[1],columns=Math.max(1,Math.round(edge.L*(end-start)/3.6));
  const rows=Math.max(1,Math.round((top-bottom)/3.8));
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
    const vertex=(u,v)=>{
      const p=along(edge,start+(end-start)*(i+u)/columns,offset);
      const uv=tileUV(tile,u,v);
      return [p[0],bottom+(top-bottom)*(j+v)/rows,p[1],nx,0,nz,uv[0],uv[1],shade];
    };
    quad(F,vertex(0,0),vertex(1,0),vertex(1,1),vertex(0,1));
  }
}
// 기존의 넓은 교수동과 32동 쪽으로 이어진 좁은 증축부가 OSM에는 한 윤곽이다.
function lecture33Wings(P){
  const runs=facadeEdges(P).sort((a,b)=>b.L-a.L);
  if(runs.length<8)return {main:P,annex:[]};
  const corners=pair=>P.filter(p=>pair.some(edge=>edge.a===p||edge.c===p));
  const main=corners(runs.slice(0,2)),annex=corners(runs.slice(2,4));
  return main.length===4&&annex.length===4?{main,annex}:{main:P,annex:[]};
}
// 39동 저층 기단 위 네 연구동 사이에는 중정 세 곳이 들어간다.
function architectureWings(podium){
  const upper=podium.map(p=>p.slice());
  for(const [index,edge] of facadeEdges(podium).entries()){
    if(edge.n[0]<0.9 || edge.L<6 || edge.L>13 || edge.a[0]<45)continue;
    for(const j of [index,(index+1)%podium.length]){
      upper[j]=[podium[j][0]-edge.n[0]*23,podium[j][1]-edge.n[1]*23];
    }
  }
  return upper;
}
// Reuse the same nearest-first lattice when locating rooftop equipment. A stable
// sort preserves the old x/z tie order without scanning every point of the roof.
const roofOffsets=[];
for(let x=-40;x<=40;x+=2)for(let z=-40;z<=40;z+=2)roofOffsets.push([x,z]);
roofOffsets.sort((a,b)=>a[0]*a[0]+a[1]*a[1]-b[0]*b[0]-b[1]*b[1]);
function inside(P,c,r){
  if(pip(c[0],c[1],P)&&polyDist(c[0],c[1],P)>r)return c;
  for(const [x,z] of roofOffsets){
    const q=[c[0]+x,c[1]+z];if(pip(q[0],q[1],P)&&polyDist(q[0],q[1],P)>=r)return q;
  }
  return c;
}
const isRoad=(x,z)=>{try{return !!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z));}catch(e){return false;}};

// One planar elevation bay, including the cladding left around its aperture.
function workshopBay(F,Tm,e,from,to,y0,y1,cladding,opening,wallShade=.94){
  const width=to-from,height=y1-y0,ux=(e.c[0]-e.a[0])/e.L,uz=(e.c[1]-e.a[1])/e.L;
  const at=(x,y,z)=>[e.a[0]+ux*(from+x)+e.n[0]*z,y0+y,e.a[1]+uz*(from+x)+e.n[1]*z];
  const rect=(a,b,lo,hi)=>{
    // Subdivide at brick-atlas repeats, retaining the physical brick scale across empty bays.
    const unit=3.6;
    for(let x=a;x<b-.0001;){
      const tileX=Math.floor((from+x+.00001)/unit),end=Math.min(b,(tileX+1)*unit-from);
      for(let y=lo;y<hi-.0001;){
        const tileY=Math.floor((y+.00001)/unit),cap=Math.min(hi,(tileY+1)*unit);
        const v=(lx,ly)=>{
          const q=at(lx,ly,0),uv=tileUV(cladding,(from+lx)/unit-tileX,ly/unit-tileY);
          return [...q,e.n[0],0,e.n[1],...uv,wallShade];
        };
        quad(F,v(x,y),v(end,y),v(end,cap),v(x,cap));y=cap;
      }x=end;
    }
  };
  if(!opening){rect(0,width,0,height);return;}
  FacadeOpening.surround((kind,vs)=>rect(vs[0][0],vs[1][0],vs[0][1],vs[2][1]),width,height,opening);
  // These openings use surveyed positions rather than an atlas bay. Retain the actual
  // outline in the far wall and close its aperture with one drawn pane until approached.
  const cover=(x,y,u,v)=>[...at(x,y,0),e.n[0],0,e.n[1],...tileUV(opening.shutter?TL.ROLL:opening.glassTile===TL.GREYR?TL.GDARK:(opening.glassTile??TL.GDARK),u,v),opening.tint??wallShade];
  const {left,right,bottom,top}=opening;
  quad(F.flat,cover(left,bottom,0,0),cover(right,bottom,1,0),cover(right,top,1,1),cover(left,top,0,1));
  F.panes.push({workshop:[e,from,y0,opening,cladding]});
}
function workshopPane(F,Tm,e,from,y0,opening,cladding){
  const ux=(e.c[0]-e.a[0])/e.L,uz=(e.c[1]-e.a[1])/e.L;
  const at=(x,y,z)=>[e.a[0]+ux*(from+x)+e.n[0]*z,y0+y,e.a[1]+uz*(from+x)+e.n[1]*z];
  const emit=(kind,vs,normal)=>{
    const xN=ux*normal[0]+e.n[0]*normal[2],zN=uz*normal[0]+e.n[1]*normal[2];
    const glass=kind==="glass"&&!opening.shutter,mat=kind==="frame"?(opening.metal??TR.SILVER):
      kind==="reveal"?(opening.metal===TR.DARK&&cladding===TL.GREY?TR.DARK:cladding===TL.BRICK?TR.ROOF:TR.W):kind==="sill"?TR.W:TR.ROOF;
    const v=vs.map(([x,y,z])=>{
      const u=(x-opening.left)/(opening.right-opening.left),v=(y-opening.bottom)/(opening.top-opening.bottom);
      const tex=glass?tileUV(opening.glassTile??TL.GDARK,.38+u*.07,.28+v*.32):trimUV(mat,.23+.48*u,.23+.48*v);
      return [...at(x,y,z),xN,normal[1],zN,...tex,kind==="reveal"?.68:kind==="frame"?.79:glass&&opening.tint||.96];
    });
    quad(glass?F:Tm,...v);
  };
  FacadeOpening.write(emit,opening);
  if(opening.shutter){
    const lo=opening.bottom+opening.frame,hi=opening.top-opening.frame;
    const x0=opening.left+opening.frame,x1=opening.right-opening.frame;
    for(let y=lo+.11;y<hi-.03;y+=.14){
      const z=-opening.depth+Math.min(.04,opening.depth*.3);
      emit("rib",[[x0,y,z],[x1,y,z],[x1,y+.025,z+.028],[x0,y+.025,z+.028]],[0,-.65,.76]);
      emit("rib",[[x0,y+.025,z+.028],[x1,y+.025,z+.028],[x1,y+.05,z],[x0,y+.05,z]],[0,.65,.76]);
    }
  }
}

// 차량정비고 정면. 서울대뉴스 사진의 쌍정비문, 오른쪽 계단, 비대칭 사무실 창.
// https://www.snu.ac.kr/snunow/snu_story?bbsidx=125643&md=v
function garage331(b,S,F,Tm,P){
  const front=facadeEdges(P).reduce((a,e)=>e.n[0]<a.n[0]?e:a);
  const origin=along(front,0.5,0),right=[front.n[1],-front.n[0]];
  const angle=Math.atan2(right[1],right[0]);
  const depth=Math.max(...P.map(p=>(origin[0]-p[0])*front.n[0]+(origin[1]-p[1])*front.n[1]));
  const point=(u,d)=>[origin[0]+u*right[0]-d*front.n[0],origin[1]+u*right[1]-d*front.n[1]];
  const grades=P.map(p=>gh(...p));
  const width=front.L,base=Math.max(...grades)+0.05,foundation=base-Math.min(...grades)+0.35;
  const top=7.65,opening=3.95;
  const part=(u,d,y,w,h,l,tile,shade=1)=>box(Tm,point(u,d),base+y,w,h,l,angle,tile,shade);
  const left=-width/2,office=width*0.14,end=width/2-2.3,body=end-left;
  const center=(left+end)/2,divider=(left+office)/2,doorCenter=(office+end)/2;
  // 양쪽 옆벽과 안쪽 뒷벽 사이를 비워 정비문의 깊이를 확보한다.
  // The office volume starts behind the front cladding. The four real windows
  // close openings at the back of the jambs, in front of this set-back volume.
  const setback=.47;
  part(center,(depth+setback)/2,opening,body,top-opening,depth-setback,TR.W);
  for(const u of [left+.04,end-.04])part(u,setback/2,opening,.08,top-opening,setback,TR.W);
  part(center,setback/2,opening,body,.10,setback,TR.W);
  const face={a:point(left,0),c:point(end,0),L:body,n:front.n};
  const officeWindows=[[1.85,1.35],[4.7,1.35],[8.4,3.15],[body-.88,1.34]];
  const centers=officeWindows.map(w=>w[0]);
  for(let i=0;i<centers.length;i++){
    const a=i?(centers[i-1]+centers[i])/2:0,c=i+1<centers.length?(centers[i+1]+centers[i])/2:body;
    const [cx,w]=officeWindows[i],u=cx-a;
    workshopBay(F,Tm,face,a,c,base+opening,base+top,TL.WHITE,{left:u-w/2,right:u+w/2,
      bottom:5.66-opening,top:7.10-opening,depth:.29,frame:.062,frameDepth:.075,
      verticals:i===2?[.23,.76]:[.5],horizontals:[],sillProjection:.065,metal:TR.W,glassTile:TL.GTEAL});
  }
  part(center,depth/2,-foundation,body,foundation+0.08,depth,TR.ROOF);
  // 경사진 작업장 진입로가 수평 정비실 바닥과 기존 지면을 연결한다.
  const apron=(u,d,fu,fv)=>{
    const p=point(u,d),h=d===0?base+0.09:gh(...p)+0.09;
    const uv=trimUV(TR.ROOF,fu,fv);
    return [p[0],h,p[1],0,1,0,uv[0],uv[1],1];
  };
  for(let i=0;i<4;i++){
    const a=left+i*body/4,c=a+body/4;
    quad(Tm,apron(a,0,0,0),apron(c,0,1,0),apron(c,-5.8,1,1),apron(a,-5.8,0,1));
  }
  part(center,depth-0.27,0,body,opening,0.54,TR.DARK,0.65);
  part(left+0.25,depth/2,0,0.5,opening,depth,TR.W);
  part(divider,0.26,0,0.20,opening,0.52,TR.DARK);
  const yellow=new T.Color("#ffc120").toArray();
  for(const h of [0.16,0.48,0.80])part(divider,-0.015,h,0.21,0.13,0.055,TR.W,yellow);
  const officeWidth=end-office,officeFace={a:point(office,0),c:point(end,0),L:officeWidth,n:front.n};
  part(doorCenter,(depth+.42)/2,0,officeWidth,opening,depth-.42,TR.W);
  // The projecting garage is double height. To its right the staff block
  // has a lower door and window, then a separate strip of glazing one level up.
  const split=officeWidth*.46;
  workshopBay(F,Tm,officeFace,0,split,base,base+2.45,TL.WHITE,{left:split*.22,right:split*.85,
    bottom:.02,top:2.21,depth:.23,frame:.065,verticals:[],horizontals:[],metal:TR.DARK});
  workshopBay(F,Tm,officeFace,split,officeWidth,base,base+2.45,TL.WHITE,{left:.15,right:officeWidth-split-.18,
    bottom:.78,top:1.93,depth:.22,frame:.06,verticals:[.5],metal:TR.SILVER});
  workshopBay(F,Tm,officeFace,0,officeWidth,base+2.45,base+opening,TL.WHITE,{left:.21,right:officeWidth-.29,
    bottom:.22,top:opening-2.53,depth:.24,frame:.055,verticals:[.25,.5,.75],metal:TR.W});
  const garageEnd=office-left,bay=garageEnd/2;
  for(let i=0;i<2;i++){
    // Set the two rolling doors behind their columns, with the original apron in front.
    const door={a:point(left+i*bay,.37),c:point(left+(i+1)*bay,.37),L:bay,n:front.n};
    workshopBay(F,Tm,door,0,bay,base,base+opening,TL.WHITE,{left:.08,right:bay-.08,bottom:.07,
      top:opening-.07,depth:.15,frame:.045,shutter:true,metal:TR.DARK});
  }
  for(const u of [office+0.65,end-0.75])part(u,-0.23,2.40,1.08,0.64,0.46,TR.SILVER);
  part(doorCenter,-0.29,2.24,end-office,0.13,0.67,TR.W);
  signQuad(Tm,S.si,point(divider,0),front.n,base+opening+0.18,2.4,1.05);
  part(center,depth/2,top,body+0.15,0.13,depth+0.15,TR.W);
  // 오른쪽 철제 난간의 외부계단은 옥상까지 올라간다.
  const stairX=(end+width/2)/2,flightW=1.07,run=3.65,landing=1.05;
  for(let flight=0;flight<4;flight++){
    const outward=flight%2===0,ux=stairX+(outward?-0.55:0.55);
    for(let i=0;i<12;i++){
      const y=(flight+(i+1)/12)*top/4;
      const d=landing+(outward?11.5-i:i+0.5)*run/12;
      part(ux,d,y-0.19,flightW,0.19,run/12+0.025,TR.W);
      if(i%3===0)part(ux+(outward?-1:1)*0.5,d,y,0.05,0.84,0.05,TR.DARK);
      part(ux+(outward?-1:1)*0.5,d,y+0.81,0.055,0.06,run/12+0.02,TR.DARK);
    }
    const d=outward?landing/2:landing+run+landing/2,y=(flight+1)*top/4;
    part(stairX,d,y-0.17,2.26,0.17,landing,TR.W);
    part(stairX,d+(outward?-1:1)*landing/2,y+0.81,2.26,0.06,0.05,TR.DARK);
    for(const s of [-1,0,1])part(stairX+s*1.08,d+(outward?-1:1)*landing/2,y,0.05,0.83,0.05,TR.DARK);
  }
  b.floorSource="서울시 건축물대장 지상 2층·8.5m. 서울대뉴스는 세 업무 높이를 소개";
  b.fl=2;b.ground=base;b.top=base+top+0.85;b.h=b.H=b.top-base;
  if(b.labelS)b.labelS.position.y=b.top+5;
  return {fl:b.fl,Y0:+base.toFixed(1),bays:2,openings:7,upperOpenings:4,shutters:2,approach:[front.a,front.c]};
}

// 풍동 1·2 및 두 산지 관측소. 시설 목록 2.7.1, 2.7.5, 2.7.9, 2.7.10의 실물 사진.
// https://namu.wiki/w/서울대학교/관악캠퍼스/시설%20목록#s-2.7
// 비탈은 건물 아래의 막힌 기단으로 흡수한다. 창층을 더하면 단층 관측소의 비례가 바뀐다.
function laboratory(b,S,F,Tm,P){
  const edges=facadeEdges(P);
  const front=edges.reduce((best,e)=>{
    const score=(edge)=>S.lab==="seismic"?Math.max(0,-edge.n[0]*.68-edge.n[1]*.73)*Math.min(1,edge.L/6):(edge.n[0]*S.front[0]+edge.n[1]*S.front[1]);
    return score(e)>score(best)?e:best;
  });
  const low=Math.min(...P.map(p=>gh(...p)))-0.45;
  const grade=gh(...along(front,0.5,0.2)),floor=grade+(S.lab==="wind1"?0.08:0.68);
  const top=Math.max(floor+S.high,...P.map(p=>gh(...p)+0.70));
  const shell=(bottom,ceiling,tile,groundAt=()=>low)=>walls(F,P,{Y0:bottom,FH:ceiling-bottom,BAY:3.6,groundAt,f0:()=>0,f1:1,tile:()=>tile,kind:0,seed:0.35});
  const trim=(edge,t,dist,y,w,h,d,mat,shade)=>box(Tm,along(edge,t,dist),y,w,h,d,edge.ry,mat,shade);
  // 각 모서리에서의 창·셔터 위치는 외벽 접선으로 표현하므로 도면 각도를 따른다.
  const pane=(edge,t,y,w,h,frame=TR.SILVER)=>{
    trim(edge,t,0.045,y,w,h,0.12,frame,0.91);
    trim(edge,t,0.125,y+0.10,w-0.20,h-0.20,0.07,TR.TEAL,0.52);
    trim(edge,t,0.176,y+0.10,0.065,h-0.20,0.04,frame,0.85);
  };
  const porch=(w,d,height,thick)=>{
    const at=0.52;
    trim(front,at,d/2,floor+height,w,thick,d,TR.W);
    for(const s of [-1,1])trim(front,at+s*(w/2-0.20)/front.L,d-0.24,floor,0.28,height,0.35,TR.W);
    pane(front,at,floor+0.05,w*0.58,height,TR.SILVER);
    trim(front,at,d/2,floor-0.17,w,0.18,d,TR.ROOF);
    for(let i=0;i<4;i++)trim(front,at,d+(i+0.5)*0.38,floor-(i+1)*0.17-0.17,w+0.18*i,0.19,0.39,TR.ROOF);
  };
  const count=shell(low,floor,TL.GREY,gh);let windows=0,shutters=0;
  if(S.lab==="wind1"){
    const lintel=top-2.3;
    shell(lintel,top,TL.WHITE);
    for(const edge of edges){
      const n=edge===front?2:Math.max(2,Math.round(edge.L/6));
      for(let i=0;i<n;i++){
        const a=i*edge.L/n,end=(i+1)*edge.L/n,w=end-a;
        // The west shutter occupies one complete concrete bay next to blank brick.
        const hasShutter=edge===front&&i===1,doorW=Math.min(5.3,w*.80);
        const opening=hasShutter?{left:w*.5-doorW/2,right:w*.5+doorW/2,bottom:.035,
          top:lintel-floor-.08,depth:.42,frame:.083,frameDepth:.10,shutter:true}:null;
        workshopBay(F,Tm,edge,a,end,floor,lintel,TL.BRICK,opening,.64);
        if(hasShutter)shutters++;
        trim(edge,i/n,.06,floor,.32,lintel-floor,.22,TR.W);
      }
    }
    const w=Math.min(5.3,front.L*.40);
    trim(front,0.76,0.72,lintel-0.1,w+0.6,0.16,1.5,TR.DARK);
  }else if(S.lab==="wind2"){
    const lintel=top-2.0;
    shell(lintel,top,TL.WHITE);
    const split=floor+3.15;
    for(const edge of edges){
      const n=Math.max(3,Math.round(edge.L/3.8)),w=edge.L/n;
      for(let i=0;i<n;i++){
        const upper=edge.L>20&&i<n-2,lower=edge===front&&i<Math.floor(n/3);
        const door=edge===front&&i===Math.floor(.46*n);
        const aperture=(lo,hi,width,rail)=>({left:(w-width)/2,right:(w+width)/2,bottom:lo,top:hi,
          depth:.26,frame:.065,frameDepth:.08,verticals:rail,horizontals:[],sillProjection:.07,metal:TR.SILVER});
        const strip=upper?aperture(lintel-split-1.38,lintel-split-.08,w-.68,[.50]):null;
        const lowGlass=lower?aperture(.92,2.45,w-.77,[.36,.67]):door?aperture(.05,2.5,Math.min(2.15,w-.55),[.5]):null;
        // The low classroom glazing is set into white spandrels. The high transoms
        // cross the brick workshop walls, with solid end bays preserved.
        workshopBay(F,Tm,edge,i*w,(i+1)*w,floor,split,lower?TL.WHITE:TL.BRICK,lowGlass);
        workshopBay(F,Tm,edge,i*w,(i+1)*w,split,lintel,TL.BRICK,strip);
        windows+=Number(!!lowGlass)+Number(!!strip);
        trim(edge,i/n,.08,floor,.40,lintel-floor,.28,TR.W);
        if(upper)trim(edge,(i+.5)/n,.05,lintel-.09,w-.53,.13,.24,TR.W);
      }
      trim(edge,.5,.09,split,edge.L,.43,.22,TR.W);
    }
    trim(front,0.46,0.55,floor+2.55,3.7,0.28,1.10,TR.W);
    // Raised masonry base and three glazing panes sit below the projecting entry.
    const y=gh(...along(front,.46,1.9)),landing=floor+.03;
    trim(front,.46,.98,landing-.15,3.8,.17,2.34,TR.ROOF);
    for(let j=0;j<4;j++)trim(front,.46,2.18+j*.33,landing-(j+1)*.15,3.8,.17,.35,TR.ROOF);
    for(const t of [.38,.46,.54])pane(front,t,Math.max(y,landing)+.06,.91,2.22,TR.DARK);

    signQuad(Tm,S.si,along(front,0.48,0.14),front.n,lintel-2.8,1.75,0.95);
  }else{
    const radio=S.lab==="radio";
    shell(floor,top,radio?TL.BRICK:TL.WHITE);
    for(const edge of edges){
      const n=Math.max(1,Math.floor(edge.L/(radio?4.6:3.6)));
      for(let i=0;i<n;i++){
        const t=(i+0.5)/n;
        if(edge===front&&Math.abs(t-0.52)*edge.L<3.2)continue;
        const w=radio?1.35:1.20,h=radio&&edge===front?0.86:1.53;
        pane(edge,t,floor+1.06,w,h,radio?TR.SILVER:TR.RED);
        if(radio){
          trim(edge,t,0.20,floor+1.06+h,w+0.27,0.14,0.36,TR.W);
          trim(edge,t,0.20,floor+0.94,w+0.18,0.12,0.32,TR.W);
        }
      }
    }
    porch(Math.min(front.L-0.55,radio?4.9:4.8),radio?2.1:2.4,radio?2.5:2.75,radio?0.54:0.82);
    if(radio){
      const half=front.L*0.17,center=along(front,0.25,2.08);
      fbox(F,center,floor,half,0.95,0.46,front.ry,TL.BRICK,0.95,3,0);
      box(Tm,center,floor+0.95,half+0.07,0.14,0.55,front.ry,TR.W);
    }
  }
  eaveRing(Tm,P,0.12,top,top+0.20,top+0.08,TR.W);roof(Tm,P,top+0.08,TR.ROOF,0.89);
  b.fl=S.fl;b.ground=low;b.h=top-floor+0.2;b.top=top+0.2;b.H=b.top-b.ground;
  if(b.labelS)b.labelS.position.y=b.top+5;
  if(S.lab!=="radio")b.floorSource="외관 사진의 출입층·창열 기준 추정";
  return {fl:S.fl,Y0:+floor.toFixed(1),walls:count,lab:S.lab,openings:windows,shutters,approach:[front.a,front.c]};
}

// 46. The university's 2018 opening photograph shows a flat observing deck
// with a rounded east end, a large silver dome and a smaller dome at the west end.
// https://science.snu.ac.kr/newsroom/view/2/11/429
function* observatory46(b,S,F,Tm,P){
  const edge=longest(P),sgn=edge.c[0]>=edge.a[0]?1:-1;
  const ux=(edge.c[0]-edge.a[0])/edge.L*sgn,uz=(edge.c[1]-edge.a[1])/edge.L*sgn;
  const project=p=>[(p[0]-b.c[0])*ux+(p[1]-b.c[1])*uz,(p[1]-b.c[1])*ux-(p[0]-b.c[0])*uz];
  const feet=P.map(project),lo=Math.min(...feet.map(q=>q[0])),hi=Math.max(...feet.map(q=>q[0]));
  const v0=Math.min(...feet.map(q=>q[1])),v1=Math.max(...feet.map(q=>q[1])),mid=(v0+v1)/2;
  const r=(v1-v0)/2,cen=hi-r,at=(u,v)=>[b.c[0]+ux*u-uz*v,b.c[1]+uz*u+ux*v];
  const deck=[at(lo,v0),at(cen,v0)];
  for(let i=1;i<=32;i++){const a=(i/32-.5)*Math.PI;deck.push(at(cen+r*Math.cos(a),mid+r*Math.sin(a)));}
  deck.push(at(lo,v1));
  const grades=deck.map(q=>gh(...q)),low=Math.min(...grades),high=Math.max(...grades);
  const major=Math.min(r*.83,3.75),minor=major*.46;
  // 2017 registered height includes the dome. Both storeys are above grade on
  // the downhill side, with a shorter base visible at the trail entrance.
  const roofY=low+11.8-(.12+1.12*major+.15);
  const floor=roofY-3.52;
  // A second department photograph looks directly at the curved downhill end.
  // The brick tower continues to an arched ground entrance under a dark fascia.
  const edges=facadeEdges(deck),doorBase=low-.2,doorHalf=.96;
  const doorHead=v=>doorBase+1.70+.46*Math.sqrt(Math.max(0,1-((v-mid)/doorHalf)**2));
  for(const e of edges){
    const va=project(e.a)[1],vb=project(e.c)[1],middle=(va+vb)/2;
    const end=e.n[0]*ux+e.n[1]*uz>.05;
    if(end&&Math.abs(middle-mid)<doorHalf){
      const back=-.42;
      const vertex=(u,y,depth,trim)=>{
        const q=along(e,u,depth),uv=trim?trimUV(TR.DARK,u,.68):tileUV(TL.DBRICK,u*.48,(y-doorBase)/3.6);
        return [q[0],y,q[1],e.n[0],0,e.n[1],...uv,trim?.64:.94];
      };
      const ya=doorHead(va),yb=doorHead(vb);
      quad(F,vertex(0,ya,0),vertex(1,yb,0),vertex(1,floor,0),vertex(0,floor,0));
      quad(Tm,vertex(0,doorBase,back,true),vertex(1,doorBase,back,true),vertex(1,yb,back,true),vertex(0,ya,back,true));
      quad(Tm,vertex(0,ya,back,true),vertex(1,yb,back,true),vertex(1,yb,0,true),vertex(0,ya,0,true));
      for(const u of [0,1])if(Math.abs((u?vb:va)-mid)>doorHalf-.18){
        const h=u?yb:ya;
        quad(Tm,vertex(u,doorBase,0,true),vertex(u,doorBase,back,true),vertex(u,h,back,true),vertex(u,h,0,true));
      }
    }else workshopBay(F,Tm,e,0,e.L,doorBase,floor,end?TL.DBRICK:TL.GREY,null);
    const n=Math.max(1,Math.round(e.L/3.15)),width=e.L/n;
    for(let i=0;i<n;i++){
      // The exposed straight portion and the round end use dark brick with a silver fascia.
      const w=e.L>8&&i>0&&i<n-1&&e.n[1]<-.4?{left:width*.20,right:width*.82,bottom:1.00,top:2.46,
        depth:.24,frame:.055,frameDepth:.08,verticals:[.48],horizontals:[],metal:TR.DARK}:null;
      workshopBay(F,Tm,e,i*width,(i+1)*width,floor,roofY-.43,TL.DBRICK,w);
    }
    box(Tm,along(e,.5,0),roofY-.62,e.L+.03,.64,.18,e.ry,TR.DARK,.91);
    for(const y of [.33,.72])box(Tm,along(e,.5,-.09),roofY+y,e.L+.03,.055,.055,e.ry,TR.SILVER,.94);
    const posts=Math.max(1,Math.ceil(e.L/1.35));
    for(let j=0;j<posts;j++)box(Tm,along(e,j/posts,-.09),roofY,.046,.76,.046,e.ry,TR.SILVER);
    yield;
  }
  roof(Tm,deck,roofY,TR.W,1.12);
  function* dome(q,R,angle){
    const N=40,M=8,base=roofY+.12,eq=base+R*.12;
    const vertex=(pt,n,t,shade)=>{
      const uv=trimUV(t,.47,.63);return [...pt,...n,...uv,shade];
    };
    const ring=(rad,lo,hi,mat,shade)=>{
      for(let i=0;i<N;i++){
        const v=(j,y)=>{const a=2*Math.PI*j/N,na=[Math.cos(a),0,Math.sin(a)];return vertex([q[0]+rad*na[0],y,q[1]+rad*na[2]],na,mat,shade);};
        quad(Tm,v(i,lo),v(i+1,lo),v(i+1,hi),v(i,hi));
      }
    };
    ring(R+.06,base,eq-.02,TR.SILVER,.91);ring(R+.105,eq-.08,eq+.055,TR.DARK,.83);
    const sphere=(az,el,rad,shade)=>{
      const n=[Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)];
      const pos=[q[0]+rad*n[0],eq+rad*n[1],q[1]+rad*n[2]];
      // An unpainted metal sample in the existing roughness/metalness atlas lets
      // the curved shells catch the scene environment separately from the concrete deck.
      const uv=tileUV(TL.ROLL,.40+.025*Math.sin(az),.453+.002*Math.sin(el));
      return [...pos,...n,...uv,shade];
    };
    for(let i=0;i<N;i++){
      const az=i/N*Math.PI*2,next=(i+1)/N*Math.PI*2,metal=i%2===0?1.13:1.06;
      const row=j=>{
        const el=j/M*Math.PI/2;
        return [sphere(az,el,R,metal),sphere(next,el,R,metal),
          sphere(az-.009,el,R,.95),sphere(az,el,R+.018,1.18)];
      };
      let bottom=row(0);
      for(let j=0;j<M;j++){
        const top=row(j+1);
        quad(F,bottom[0],bottom[1],top[1],top[0]);
        quad(F,bottom[2],bottom[3],top[3],top[2]);
        bottom=top;
      }
      if(i%4===3)yield;
    }
    // The two tracks run continuously over the crown, parallel to the wider shutter band.
    const section=(offset,arc,rad,tile,shade)=>{
      const sectionR=Math.sqrt(Math.max(0,rad*rad-offset*offset)),h=sectionR*Math.cos(arc);
      const nx=Math.cos(angle)*h-Math.sin(angle)*offset,nz=Math.sin(angle)*h+Math.cos(angle)*offset,dy=sectionR*Math.sin(arc);
      return vertex([q[0]+nx,eq+dy,q[1]+nz],[nx/rad,dy/rad,nz/rad],tile,shade);
    };
    const half=.20*R;
    for(let i=0;i<36;i++){
      const a=i/36*Math.PI,c=(i+1)/36*Math.PI;
      for(const [l,h,radius,tile,k] of [[-half,half,R+.13,TR.SILVER,1.13],
        [-half-.055,-half+.065,R+.15,TR.ROOF,1.02],[half-.065,half+.055,R+.15,TR.ROOF,1.02]]){
        quad(Tm,section(l,a,radius,tile,k),section(h,a,radius,tile,k),section(h,c,radius,tile,k),section(l,c,radius,tile,k));
      }
      for(const offset of [-half-.055,half+.055]){
        quad(Tm,section(offset,a,R+.018,TR.ROOF,.76),section(offset,a,R+.15,TR.SILVER,.91),
          section(offset,c,R+.15,TR.SILVER,.91),section(offset,c,R+.018,TR.ROOF,.76));
      }
      if(i%6===5)yield;
    }
    return eq+R+.15;
  }
  const top=yield* dome(at(cen,mid),major,1.18);
  yield* dome(at(lo+minor+1.2,mid-.3),minor,1.29);
  b.fl=2;b.ground=low;b.top=top;b.h=11.8;b.H=top-low;
  b.floorSource="서울시 건축물대장 지상 2층·11.8m (2017년 사용승인)";if(b.labelS)b.labelS.position.y=top+5;
  if(window.WoodlandTrees){
    // Evergreen crowns screen the old observatory from the approach below.
    // Leave the existing path to the deck open between the two groups.
    const trees=[[279,537,7,3.3],[287,530,7.9,3.5],[292,531,7.2,3.1],[301,533,8.2,3.6],[307,539,7.4,3.3],[304,551,7.1,3.2],[282,550,7.6,3.2]];
    const grove=WoodlandTrees.instances("pine",trees.map(([x,z,height,width])=>({x,z,y:gh(x,z)-.10,height,width,color:0xbac9a7})));
    grove.name="observatory-woodland";G.scene.add(grove);
  }
  return {fl:2,Y0:+floor.toFixed(2),roof:+roofY.toFixed(2),top:+top.toFixed(2),grades:[low,high],domes:[major,minor],
    shell:deck,approach:[edges[0].a,edges[0].c]};
}

// 30-2. The campus-map entrance and the 2026 north and east road views
// show a single low dining room with continuous glazing around the bend.
// 43-2 spans two approaches. The east lane meets a paved terrace over the
// lecture hall. The west lane enters the glazed foyer directly at B1.
function* dataAnnexTerrace(b,S,F,Tm,P){
  const edges=facadeEdges(P),east=edges.find(e=>e.n[0]>.9),west=edges.find(e=>e.n[0]<-.9);
  const width=Math.abs((west.a[0]-east.a[0])*east.n[0]+(west.a[1]-east.a[1])*east.n[1]);
  const at=(s,d)=>along(east,s/east.L,-d);
  // Parameter s increases northward on this edge.
  const center=(536.2-east.a[1])*east.L/(east.c[1]-east.a[1]),half=2.93;
  const left=center-half,right=center+half;
  const pave=Math.max(gh(...at(center,-.2)),gh(...at(center-4,-1)))+.34;
  const top=pave+1.25,ground=Math.min(...P.map(q=>gh(...q)))-.14,lower=Math.min(pave-3.06,gh(...at(center,16))+.12);
  function* plate(s0,s1,d0,d1,y){
    if(s1<=s0||d1<=d0)return;
    for(let u=s0;u<s1;u+=1.2){
      for(let d=d0;d<d1;d+=.8){
        const end=Math.min(s1,u+1.2),back=Math.min(d1,d+.8);
        const shade=.90+.035*hash(Math.round(u*9),Math.round(d*9),37);
        const point=(x,z,f,t)=>{const p=at(x,z);return [p[0],y,p[1],0,1,0,...trimUV(TR.W,.37+f*.25,.38+t*.22),shade];};
        quad(Tm,point(u,d,0,0),point(end,d,1,0),point(end,back,1,1),point(u,back,0,1));
      }
      yield;
    }
  }
  const piece=(s,d,y,w,h,deep,r,k=1)=>box(Tm,at(s,d),y,w,h,deep,east.ry,r,k);
  const darkWall=(s,d,y,w,h,deep)=>{
    piece(s,d,y,w,h,deep,TR.ROOF,.56);
    const rows=Math.ceil(h/.23);
    for(let j=1;j<rows;j++)piece(s,d-deep/2-.005,y+j*.23,w,.013,.02,TR.DARK,.80);
  };
  // The flat plaza and its treads stop at the stairwell; no lid crosses the void.
  const throat=.40,back=12.0;
  yield* plate(0,left,0,width,pave);yield* plate(right,east.L,0,width,pave);
  yield* plate(left,right,0,throat,pave);yield* plate(left,right,back,width,pave);
  for(let j=0;j<3;j++){
    const outer=.28*(j+1),y=pave-.145*(j+1);
    piece(east.L/2,-outer,y-.22,east.L,.23,.38,TR.W);
  }
  // The east photographs show jointed pavers from the bottom tread across to
  // the lane. Follow the road crossfall and carry step risers down to that apron.
  // Share sampled ground and road heights across adjoining pavers. UVs and
  // shading stay per tile, including where the stair apron meets the roadway.
  function* gradedPavers(cols,rows,point,uv,shadeAt){
    const column=i=>Array.from({length:rows+1},(_,j)=>point(i,j));
    let previous=column(0);
    for(let i=0;i<cols;i++){
      const next=column(i+1);
      for(let j=0;j<rows;j++){
        const shade=shadeAt(i,j);
        const vertex=(p,t)=>[p[0],p[1],p[2],0,1,0,t[0],t[1],shade];
        quad(Tm,vertex(previous[j],uv[0]),vertex(next[j],uv[1]),
          vertex(next[j+1],uv[2]),vertex(previous[j+1],uv[3]));
      }
      previous=next;
      yield;
    }
  }
  const apronPoint=(i,j)=>{
    const d=-.80-j*.70,q=at(Math.min(east.L,i*1.10),d);
    const blend=Math.max(0,1-(-d-.80)/1.9),base=Math.max(gh(...q),window.Roads?.surfaceH?.(...q)||0)+.055;
    return [q[0],base+(pave-.446-base)*blend,q[1]];
  };
  const tileCorners=[[0,0],[1,0],[1,1],[0,1]];
  // 마당이 블록 포장(답사 자료 373번 길)이면 디딤돌 앞 2m 만 잇고 나머지는 길이 그린다
  yield* gradedPavers(Math.ceil(east.L/1.10),window.Survey?.finish?.(373,34,533)?3:9,apronPoint,
    tileCorners.map(([f,v])=>trimUV(TR.ROOF,.28+f*.36,.26+v*.33)),(i,j)=>.80+.026*hash(i,j,49));
  const warningTile=(point,y)=>{
    const vertex=(u,d,fu,fv)=>{const p=point(u,d);
      return [p[0],y,p[1],0,1,0,...tileUV(TL.YELLOW,.15+.26*fu,.15+.26*fv),1.02];};
    quad(F,vertex(-.145,-.145,0,0),vertex(.145,-.145,1,0),vertex(.145,.145,1,1),vertex(-.145,.145,0,1));
  };
  for(let col=-4;col<=4;col++)for(let row=0;row<2;row++){
    const u=center+col*.30,d=-1.02-row*.30,q=at(u,d),blend=clamp((d+.80)/-1.9,0,1);
    const y=pave-.446+(Math.max(gh(...q),window.Roads?.surfaceH?.(...q)||0)+.06-(pave-.446))*blend;
    warningTile((x,z)=>at(u+x,d+z),y+.024);
  }
  const risers=17,flight=6.78;
  for(let j=0;j<risers;j++){
    const d=throat+flight*(j+.5)/risers,y=pave-(pave-lower)*j/risers;
    piece(center,d,y-.26,half*2,.26,flight/risers+.014,TR.PAVE,.80);
  }
  yield* plate(left,right,throat+flight,back,lower);
  for(const s of [left+.15,center,right-.15]){
    const qa=at(s,throat+.13),qc=at(s,throat+flight);
    incline(Tm,qa,pave+.82,qc,lower+.82,.065,TR.SILVER);
    for(let j=0;j<=4;j++){const t=j/4;piece(s,throat+.13+(flight-.13)*t,pave+(lower-pave)*t,.058,.83,.058,TR.SILVER);}
  }
  // The black masonry stair head stands on the south side. A flat dark beam
  // spans the opening; its upper back is open to daylight.
  yield;
  darkWall(left-1.48,4.0,pave,2.96,5.12,5.7);
  darkWall(left-5.12,2.71,pave,4.35,2.05,3.16);
  piece(center,5.10,pave+2.93,half*2+.21,.45,6.62,TR.DARK,1.04);
  darkWall(center,8.4,lower+.02,half*2,Math.max(.55,pave+1.73-lower),.26);
  piece(right+3.38,9.25,pave,2.38,4.88,.76,TR.W,.88);
  for(let j=1;j<9;j++)piece(right+3.38,8.861,pave+j*.54,2.38,.018,.018,TR.ROOF,.74);
  for(const d of [1.88,8.25])piece(right-.09,d,pave,.17,3.0,.18,TR.DARK);
  yield;
  piece(right+.22,7.78,lower,.38,pave-lower+.50,8.59,TR.W,.86);
  piece(left-.1,9.43,lower,.25,pave-lower+1.05,8.20,TR.DARK);
  // Three circular ventilation grilles on the stair-core wall, visible in the east lane.
  for(const s of [left-6.29,left-5.72,left-5.15]){
    const p=at(s,1.115),rad=.19;const vertex=(x,y)=>{
      const uv=trimUV(TR.DARK,.45,.6);return [p[0]+Math.cos(east.ry)*x,pave+.96+y,p[1]+Math.sin(east.ry)*x,east.n[0],0,east.n[1],...uv,.36];};
    for(let j=0;j<14;j++){const a=j*Math.PI/7,c=(j+1)*Math.PI/7;
      tri(Tm,vertex(0,0),vertex(rad*Math.cos(a),rad*Math.sin(a)),vertex(rad*Math.cos(c),rad*Math.sin(c)));}
  }
  fbox(F,at(center,back-.25),lower,half*2,2.7,.30,east.ry,TL.GDARK,2.70,1.24);
  for(const end of edges){
    if(end!==east&&end!==west)cladding(F,end,0,1,ground-.8,pave-.02,TL.GREY,.03);
  }
  const bandTop=pave+1.90,sill=ground+2.70,bandBase=sill+1.23;
  cladding(F,west,0,.53,ground-.18,sill,TL.GDARK);
  cladding(F,west,.66,1,ground-.18,sill,TL.GDARK);
  cladding(F,west,0,1,sill,bandBase,TL.GDARK);
  cladding(F,west,0,1,bandBase,bandTop,TL.GREY);
  for(let j=0;j<17;j++)box(Tm,along(west,j/16,.17),sill,.095,1.26,.10,west.ry,TR.SILVER);
  for(const [l,r] of [[.03,.53],[.66,.94]]){
    const pos=along(west,(l+r)/2,.53),w=(r-l)*west.L;
    fbox(F,pos,ground-.25,w,2.92,1.16,west.ry,TL.GDARK,2.92,1.88);
    box(Tm,pos,ground+2.66,w+.18,.18,1.38,west.ry,TR.DARK);
    box(Tm,along(west,l,.54),ground-.22,.49,2.88,1.31,west.ry,TR.WOOD);
  }
  // The 2026 lower entry photo shows the level paver threshold, twin sliding
  // leaves and the suspended ceiling immediately beside the blue directory.
  const floor=gh(...along(west,.611,.74))+.17,door=.611,doorWidth=2.48;
  const atDoor=(s,d)=>along(west,door+s/west.L,d);
  const lowerBox=(s,d,y,w,h,deep,mat,shade=1)=>box(Tm,atDoor(s,d),y,w,h,deep,west.ry,mat,shade);
  const thresholdPoint=(i,j)=>{
    const d=-.75+j*.46,q=along(west,.49+i*.018,d),blend=clamp((d-1.13)/1.30,0,1);
    const base=blend?Math.max(gh(...q),window.Roads?.surfaceH?.(...q)||0)+.105:floor;
    return [q[0],floor+(base-floor)*blend,q[1]];
  };
  yield* gradedPavers(13,7,thresholdPoint,
    tileCorners.map(([f,v])=>trimUV(TR.W,.21+f*.52,.27+v*.35)),(i,j)=>.84+.035*hash(i,j,42));
  for(let i=4;i<=8;i++){
    const l=.49+i*.018,m=(l+(l+.018))/2;
    warningTile((x,z)=>along(west,m+x/west.L,-.75+3*.46+.20+z),floor+.02);
  }
  fbox(F,atDoor(0,-.43),floor,doorWidth,2.65,.10,west.ry,TL.GDARK,2.65,doorWidth);
  for(const u of [-doorWidth/2,0,doorWidth/2])lowerBox(u,-.35,floor,.058,2.66,.10,TR.SILVER);
  for(const u of [-.14,.14])lowerBox(u,-.265,floor+.91,.033,.44,.072,TR.SILVER);
  lowerBox(0,-.35,floor+2.13,doorWidth,.07,.11,TR.SILVER);
  lowerBox(0,.27,floor+2.68,west.L*.144,.16,1.63,TR.W);
  for(const u of [-doorWidth*.54,doorWidth*.54])lowerBox(u,.14,floor,.14,2.70,1.27,TR.DARK);
  for(const offset of [-.75,.75])box(Tm,along(west,.548+offset/west.L,1.14),floor,.065,1.50,.09,west.ry,TR.SILVER);
  window.CampusInscriptions?.place(Tm,"43-2-entry",along(west,.548,1.197),west.n,floor+.36,1.54,1.11);
  // Keep the open stair accessible from the lane. The surrounding shell keeps
  // its original collision grid and the glass door at the lower landing remains solid.
  const poly=[];for(let i=0;i<P.length;i++){
    poly.push(P[i]);
    if(P[i][0]===east.a[0]&&P[i][1]===east.a[1])poly.push(at(left+.18,0),at(left+.18,8.17),at(right-.18,8.17),at(right-.18,0));
  }
  b.p=poly;
  if(window.Roads&&Roads.lift){
    const prior=Roads.lift,dx=(east.c[0]-east.a[0])/east.L,dz=(east.c[1]-east.a[1])/east.L;
    Roads.lift=(x,z)=>{
      if(!b.collapsed&&b.mesh.visible&&Math.abs(x-26)<13&&Math.abs(z-536)<12){
        const xx=x-east.a[0],zz=z-east.a[1],s=xx*dx+zz*dz,d=-xx*east.n[0]-zz*east.n[1];
        if(s>left+.12&&s<right-.12&&d>-.95&&d<8.18){
          const y=d<0?pave-.145*Math.ceil(-d/.29):d<throat?pave:pave-(pave-lower)*Math.min(1,Math.floor((d-throat)/flight*risers)/risers);
          return y-G.hAt(x,z);
        }
      }
      return prior(x,z);
    };
  }
  const north=edges.find(e=>e.n[1]<-.8);if(north)signQuad(Tm,S.si,along(north,.19,.14),north.n,pave-.82,1.38,.59);
  // Edge of the folded west roof is visible only above the lower side.
  const cap=[along(west,0,0),along(west,1,0),along(west,1,-1.48),along(west,0,-1.48)];
  roof(Tm,cap,bandTop,TR.SILVER);cladding(F,west,0,1,bandTop-.07,bandTop+.15,TL.GREY,.15);
  b.fl=1;b.ground=ground;b.top=Math.max(top,pave+5.12);b.h=10.5;b.H=b.top-ground;
  b.floorSource="서울시 건축물대장 표제부, 지상 1층·지하 1층";if(b.labelS)b.labelS.position.y=b.top+4;
  return {fl:1,low:1,Y0:ground,roof:pave,top:b.top,approach:[east.a,east.c],entry:at(center,throat)};
}

function canteen30(b,S,F,Tm,P){
  const edges=facadeEdges(P);
  const front=edges.filter(e=>e.n[1]>0.4).sort((a,b)=>b.L-a.L)[0]||edges[0];
  const entry=along(front,.5,1.8),floor=Math.max(gh(...entry),window.Roads?.surfaceH?.(...entry)||0)+.12,roofY=floor+4.5;
  let count=0;
  for(const e of edges){
    const glazed=(e.n[1]<-.12||e.n[0]>.5)&&Math.max(e.a[0],e.c[0])>-22.5,entry=e===front;
    const low=Math.min(...[0,.5,1].map(t=>gh(...along(e,t,.34))))-.28;
    if(low<floor)cladding(F,e,0,1,low,floor,TL.BEIGEP,-.025);
    const bays=Math.max(1,Math.round(e.L/2.8));const w=e.L/bays;
    for(let i=0;i<bays;i++){
      const door=entry&&i===Math.floor(bays*.5);
      const aperture=door||glazed?{left:w*.045,right:w*.955,bottom:door?.08:.84,top:door?2.90:3.16,
        depth:.095,frame:.045,frameDepth:.06,verticals:door?[.5]:[],horizontals:door?[.80]:[.24],metal:TR.SILVER,glassTile:TL.GTEAL}:null;
      workshopBay(F,Tm,e,w*i,w*(i+1),floor,roofY-.24,TL.GREY,aperture);if(aperture)count++;
    }
    if(glazed){
      box(Tm,along(e,.5,.08),floor+.76,e.L+.02,.09,.14,e.ry,TR.SILVER);
      box(Tm,along(e,.5,.08),floor+3.18,e.L+.02,.09,.14,e.ry,TR.SILVER);
    }
  }
  // The asphalt changes to pale paving at the foot of the canteen steps.
  const path=[-35,516.4],far=[-9.4,514.8],len=Math.hypot(far[0]-path[0],far[1]-path[1]);
  const ux=(far[0]-path[0])/len,uz=(far[1]-path[1])/len;
  const pavement=(u,v,mat,mark=false)=>{
    const x=path[0]+ux*u-uz*v,z=path[1]+uz*u+ux*v;
    const y=(window.Roads?.surfaceH?.(x,z)??gh(x,z))+(mark?.075:.065);
    const uv=mark?tileUV(TL.YELLOW,.60,.47):trimUV(mat,.18+(u%1.15)*.48,.15+((v+4)%1.1)*.53);
    return [x,y,z,0,1,0,...uv,mark?1.11:.96];
  };
  for(let u=0;u<len;u+=.96){
    const v=Math.min(len,u+.96);
    for(let j=0;j<4;j++){
      const lo=-3.2+1.6*j,hi=lo+1.6;
      quad(Tm,pavement(u,lo,TR.PAVE),pavement(v,lo,TR.PAVE),pavement(v,hi,TR.PAVE),pavement(u,hi,TR.PAVE));
    }
    quad(F,pavement(u,-.22,0,true),pavement(v,-.22,0,true),pavement(v,.22,0,true),pavement(u,.22,0,true));
  }
  // Low planting follows the curved retaining plinth, stopping short of both entrances.
  for(const e of edges){
    if(e.n[1]>-.20)continue;
    const count=Math.max(1,Math.round(e.L/1.3));
    for(let j=0;j<count;j++){
      const [x,z]=along(e,(j+.5)/count,.98),y=gh(x,z),h=.85+.34*((j+count)%3);
      const ring=(k,r,yy)=>{const a=(k+j*.24)*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
        return [x+r*c,y+yy,z+r*s,c,.50,s,...trimUV(TR.GRASS,.30+.11*c,.64+.11*s),.69];};
      for(let k=0;k<6;k++){
        quad(Tm,ring(k,.92,-.12),ring(k+1,.92,-.12),ring(k+1,.58,h*.76),ring(k,.58,h*.76));
        tri(Tm,ring(k,.58,h*.76),ring(k+1,.58,h*.76),ring(k,0,h));
      }
    }
  }
  eaveRing(Tm,P,.22,roofY-.27,roofY,roofY-.15,TR.SILVER);
  roof(Tm,P,roofY-.14,TR.ROOF,.89);
  const q=along(front,.5,.87);
  box(Tm,q,floor+3.04,Math.min(front.L-.15,5.4),.24,1.80,front.ry,TR.SILVER);
  box(Tm,along(front,.5,1.77),floor+2.99,Math.min(front.L-.15,5.4),.29,.08,front.ry,TR.DARK,1.16);
  window.CampusInscriptions?.place(Tm,"30-2-cafe",along(front,.5,1.82),front.n,floor+2.985,2.87,.35);
  b.fl=1;b.ground=floor-.08;b.top=roofY;b.H=roofY-b.ground;b.h=4.5;
  b.floorSource="서울시 건축물대장 지상 1층·4.5m";if(b.labelS)b.labelS.position.y=roofY+3;
  return {fl:1,Y0:floor,top:roofY,openings:count,approach:[front.a,front.c]};
}

// Ground photography and the roof survey show a stepped flat roof on the north
// and west of 133. A terrace is a separate roof, not a stripe on a full-height wall.
function trimPlan(P, distance){
  const out=[];
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],da=distance(a),dc=distance(c);
    if(da>=0)out.push(a);
    if((da>=0)!==(dc>=0)){
      const t=da/(da-dc);out.push([a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1])]);
    }
  }
  return clean(out);
}
// 133동 도로 쪽 현관: 넓은 돌계단과 낮은 돌 난간, 기둥 둘이 받친 흰 지붕, 유리문(카카오 로드뷰 1213023175).
// 앞길이 남쪽으로 오르막이라 계단 아랫단은 남쪽 끝에서 땅속으로 묻히고 북쪽 끝에서 모두 드러난다.
function entrance133(F,Tm,e,flip){
  // 현관은 길 쪽 벽의 남쪽 끝 가까이, 차양 폭 12m(로드뷰 1213023181, 1213023177, 2026-08)
  const mid=flip?.29:.71,half=5.2/e.L,stone=[.74,.72,.69],curb=[.80,.78,.75],W=2*half*e.L;
  const grade=(t,d)=>gh(...along(e,t,d)),floor=Math.max(...[-1,0,1].flatMap(k=>[.2,2].map(d=>grade(mid+k*half,d))))+.12;
  const low=Math.min(...[-1,1].map(k=>grade(mid+k*half,4.4)))-.35,rise=.165,tread=.36;
  box(Tm,along(e,mid,1.05),low,W,floor-low,2.1,e.ry,TR.W,stone);
  let front=2.1;
  for(let i=1;i<=9;i++){const top=floor-i*rise;if(top<low+.1)break;
    box(Tm,along(e,mid,front+tread/2),low,W,top-low,tread+.01,e.ry,TR.W,stone.map(v=>v*(i%2?.95:1)));front+=tread;}
  for(const k of [-1,1]){
    const t=mid+k*(half+.2/e.L);
    for(const [d0,d1,top] of [[.05,2.1,floor+.52],[2.1,2.1+(front-2.1)/2,floor+.12],[2.1+(front-2.1)/2,front+.15,floor-.36]]){
      const base=Math.min(low,grade(t,d1)-.3);box(Tm,along(e,t,(d0+d1)/2),base,.40,Math.max(top,grade(t,d1)+.18)-base,d1-d0+.01,e.ry,TR.W,curb);}
    for(const u of [.90,.28])roundPier(Tm,along(e,mid+k*half*u,1.95),floor-.02,floor+3.04,.23);
  }
  const head=floor+3.02;
  box(Tm,along(e,mid,1.55),head,W+1.3,.40,3.1,e.ry,TR.W,1.04);
  box(Tm,along(e,mid,3.12),head+.05,W+1.34,.30,.05,e.ry,TR.SILVER,.95);
  cladding(F,e,mid-half*.95,mid+half*.95,floor-.03,head,TL.STORE,.05,.62);
  box(Tm,along(e,mid,1.5),head-.03,W+1.1,.04,2.9,e.ry,TR.DARK,1.3);
  // 돌계단 위에 놓인 짙은 네모 화분
  for(const [u,d,y] of [[-.78,2.55,1],[-.30,2.55,1],[.20,2.55,1],[.70,2.55,1],[-.55,3.65,4],[.02,3.65,4],[.52,3.65,4]]){const top=floor-y*rise;if(top<low+.3)continue;
    box(Tm,along(e,mid+u*half,d),top-.1,.62,.62,.62,e.ry,TR.DARK,1.7);box(Tm,along(e,mid+u*half,d),top+.5,.54,.26,.54,e.ry,TR.GRASS,.8);}
}
function terraced133(b,S,F,Tm,P,gmin,gmax,FH){
  const e=longest(P),d=[(e.c[0]-e.a[0])/e.L,(e.c[1]-e.a[1])/e.L];
  if(d[1]<0){d[0]*=-1;d[1]*=-1;}
  const v=[d[1],-d[0]],dot=(p,n)=>p[0]*n[0]+p[1]*n[1];
  const north=Math.min(...P.map(p=>dot(p,d))),west=Math.min(...P.map(p=>dot(p,v)));
  const base=gmin+.05;
  for(let i=0;i<6;i++){
    const run=Math.max(0,i-2),q=trimPlan(trimPlan(P,p=>dot(p,d)-north-4.25*run),p=>dot(p,v)-west-1.35*run);
    const top=base+(i+1)*FH;
    if(i===0)walls(F,q,{Y0:base,FH,BAY:4,f0:()=>0,f1:1,tile:()=>TL.STORE,kind:1,seed:.133});
    else for(const edge of facadeEdges(q)){
      const y=base+i*FH,n=Math.max(1,Math.round(edge.L/3.20)),bay=edge.L/n;
      for(let j=0;j<n;j++){
        workshopBay(F,Tm,edge,j*bay,(j+1)*bay,y,top,TL.WPANEL,
          {left:.03,right:bay-.03,bottom:FH*.36,top:FH*.82,depth:.14,frame:.054,metal:TR.DARK,glassTile:TL.GBLUE,
            verticals:[.33,.67],horizontals:[]},.99);
      }
      box(Tm,along(edge,.5,.055),y+FH*.30-.13,edge.L,.13,.13,edge.ry,TR.DARK);
    }

    eaveRing(Tm,q,.05,top-.10,top+.12,top,TR.SILVER);roof(Tm,q,top+.08,TR.ROOF,.88);
    if(i===5){for(const e of facadeEdges(q))cladding(F,e,0,1,top,top+.95,TL.WPANEL,.02);eaveRing(Tm,q,.06,top+.9,top+1.0,top+.1,TR.SILVER);
      const sign=facadeEdges(q).reduce((a,e)=>a.L>e.L?a:e);
      signQuad(Tm,S.si,along(sign,.71,.17),sign.n,top+.19,1.6,.53);}
  }
  const street=facadeEdges(P).filter(edge=>edge.n[0]<-.78).sort((a,b)=>b.L-a.L)[0];
  if(street){
    const north=street.a[1]<street.c[1]?0:1,start=north?.60:.02,end=north?.98:.40,span=(end-start)*street.L,mid=(start+end)*.5;
    // 주차면 높이에서 사람 키 위. 비탈 위쪽 끝은 벽과 땅 사이로 묻힌다
    const ground=Math.min(...[start,mid,end].map(t=>gh(...along(street,t,2.4)))),cap=ground+3.25;
    const roofPoint=(t,d)=>{
      const p=along(street,t,d);return [p[0],cap-.42*(d-.65),p[1],0,1,0,...trimUV(TR.W,.5,.5),[.24,.53,.44]];
    };
    quad(Tm,roofPoint(start,.70),roofPoint(end,.70),roofPoint(end,2.15),roofPoint(start,2.15));
    box(Tm,along(street,mid,2.15),cap-.72,span,.13,.09,street.ry,TR.W,[.40,.70,.60]);
    for(let k=0;k<=18;k++)incline(Tm,along(street,start+(end-start)*k/18,.72),cap+.03,along(street,start+(end-start)*k/18,2.15),cap-.60,.06,TR.TEAL);
    for(const t of [start,(start+end)*.5,end]){
      const p=along(street,t,1.95),y=gh(...p)-.10;if(cap-y<1.2)continue;
      box(Tm,p,y,.095,Math.max(.35,cap-.82-y),.095,street.ry,TR.DARK);
    }
    entrance133(F,Tm,street,north);
  }
  b.fl=6;b.h=b.H=26.55;b.ground=gmin;b.top=base+b.h;b.floorSource="서울시 건축물대장 표제부";
  if(b.labelS)b.labelS.position.y=b.top+5;
  return {fl:6,terraces:3,Y0:+base.toFixed(2),openings:F.site?.count||0};
}
// 42 has a 110 m towing tank behind its compact three-storey entrance wing.
// 316 has a high-bay test shed and a separate four-storey office head on pilotis.
function hallAndOffices(b,S,F,Tm,P,gmin,gmax,FH){
  const tank=S.id==="42",split=p=>tank?758.5-p[1]:-48-p[0]-.245*(p[1]-1625);
  const offices=trimPlan(P,split),shed=trimPlan(P,p=>-split(p));
  const officeGrade=Math.min(...offices.map(p=>gh(...p))),base=officeGrade+.05,top=base+S.fl*FH;
  const inner=tank?offices:offsetPoly(offices,-2.65);
  for(let level=0;level<S.fl;level++){
    const q=level?offices:inner;
    walls(F,q,{Y0:base,FH,BAY:tank?4.0:4.3,f0:()=>level,f1:level+1,
      tile:e=>level===0?(tank&&e.n[0]<-.5?-1:TL.STORE):tank?TL.BRICKW:TL.WHITER,kind:1,seed:.42});
    // The metal canopy at 316 wraps the recessed ground floor. Its underside
    // reaches the glazing, including the corner seen from the street.
    const slab=base+(level+1)*FH;
    if(!tank&&level===0)eaveRing(Tm,offices,.88,slab-.54,slab+.09,slab+.09,TR.SILVER,inner);
    else if(!tank||level===0)eaveRing(Tm,offices,tank?.24:.52,slab-.34,slab+.09,slab+.09,TR.W);
  }
  roof(Tm,offices,top+.16,TR.ROOF,.9);eaveRing(Tm,offices,.19,top,top+S.par,top+.14,TR.W);
  const free=facadeEdges(offices).filter(e=>!(Math.abs(split(e.a))<.05&&Math.abs(split(e.c))<.05));
  for(const e of free){const count=Math.max(1,Math.round(e.L/(tank?4.9:6.1)));
    for(let i=0;i<count;i++){const q=along(e,(i+.5)/count,tank?.20:-.52),bottom=Math.min(base,gh(...q))-.25;
      box(Tm,q,bottom,tank?.42:.46,base+FH-bottom,tank?.46:.48,e.ry,TR.W,.96);}}
  const front=free.filter(e=>tank?e.n[0]<-.5:e.n[0]<-.65).sort((a,b)=>b.L-a.L)[0]||free[0];
  if(tank){
    const door=clamp((751.5-front.a[1])/(front.c[1]-front.a[1]),.16,.84),w=7.6;
    const bays=Math.max(3,Math.round(front.L/4)),bay=front.L/bays;
    for(let i=0;i<bays;i++){
      const center=(i+.5)/bays,atDoor=Math.abs(center-door)*front.L<2.7;
      workshopBay(F,Tm,front,i*bay,(i+1)*bay,base,base+FH,TL.BRICK,{left:.09*bay,right:.91*bay,
        bottom:atDoor?.05:.53,top:FH-.64,frame:.073,depth:atDoor?.90:.19,metal:TR.SILVER,glassTile:TL.GDARK,verticals:[.34,.67],horizontals:[.73]});
    }
    box(Tm,along(front,door,1.05),base+FH-.26,w,.62,2.40,front.ry,TR.W);
    for(const x of [-2.9,2.9]){const q=along(front,door+x/front.L,1.95);
      for(let n=0;n<8;n++)box(Tm,q,base-.1,.64,FH-.1,.26,front.ry+Math.PI*n/8,TR.W);}
    window.CampusInscriptions?.place(Tm,"42-lintel",along(front,door,2.26),front.n,base+FH-.19,5.40,.43);
  }else signQuad(Tm,S.si,along(front,.79,.57),front.n,base+2*FH-.30,1.32,.36);
  const bottom=Math.min(...shed.map(p=>gh(...p)))-.3;
  const shedTop=tank?base+1.53*FH:top-.83;
  walls(F,shed,{Y0:bottom,FH:shedTop-bottom,BAY:tank?4.8:5.8,f0:()=>0,f1:1,
    tile:e=>tank?(e.L>18?-1:TL.GREY):TL.SHED,kind:0,seed:.316});
  // 42동 수조동 긴 벽(로드뷰 1198671274, 2025-07): 5m 간격 콘크리트 기둥과 보 사이를 때 탄 짙은 붉은 벽돌이 메우고 창이 없다. 위는 벽돌 난간벽
  if(tank)for(const e of facadeEdges(shed)){
    if(e.L<=18)continue;
    const n=Math.round(e.L/5),bay=e.L/n;
    for(let i=0;i<n;i++)workshopBay(F,Tm,e,i*bay,(i+1)*bay,bottom,shedTop-.7,TL.BRICK,null,.40);
    for(let i=0;i<=n;i++)box(Tm,along(e,i/n,.10),bottom,.46,shedTop-bottom-.65,.36,e.ry,TR.W,.84);
    box(Tm,along(e,.5,.08),shedTop-.72,e.L+.2,.74,.34,e.ry,TR.W,.88);
    workshopBay(F,Tm,e,0,e.L,shedTop,shedTop+.75,TL.BRICK,null,.80);
  }
  if(!tank){
    const freeShed=facadeEdges(shed).filter(e=>!(Math.abs(split(e.a))<.05&&Math.abs(split(e.c))<.05));
    const side=freeShed.filter(e=>e.n[1]>.4).sort((a,b)=>b.L-a.L)[0];
    if(side){const strip=Math.max(2,Math.round(side.L/6));
      for(let i=0;i<strip;i++){
        const pos=along(side,(i+.5)/strip,.08),win=side.L/strip*.66,grade=gh(...pos);
        box(Tm,pos,Math.min(shedTop-1.6,grade+1.1),win,.78,.13,side.ry,TR.DARK,.83);
        for(const t of [-.25,0,.25])box(Tm,along(side,(i+.5)/strip+win*t/side.L,.17),Math.min(shedTop-1.6,grade+1.1),.06,.78,.065,side.ry,TR.SILVER);}
    }
  }
  roof(Tm,shed,shedTop,TR.ROOF,.85);eaveRing(Tm,shed,.22,shedTop+(tank?.75:-.17),shedTop+(tank?.87:.18),shedTop+(tank?.05:.18),tank?TR.W:TR.SILVER);
  b.fl=S.fl;b.ground=gmin;b.top=top+S.par;b.h=register[S.id][1];b.H=b.top-gmin;b.floorSource="서울시 건축물대장 표제부";
  if(b.labelS)b.labelS.position.y=b.top+5;
  return {fl:S.fl,office:offices.length,hall:shed.length,Y0:+base.toFixed(2),openings:F.site?.count||0};
}
// 2025-04 campus fence plan: two-metre light panels and sliding gates,
// with the pedestrian detour beneath 32-1's existing pilotis. The 2030 plan is future work.
// https://sees.snu.ac.kr/community/notice?bbsidx=18389&md=v
// https://eng.snu.ac.kr/communication/promotion/news?bbsidx=6158&md=v
function construction32(b,Tm,P){
  const edges=facadeEdges(P),fence=2;
  for(const e of edges){
    const count=Math.max(1,Math.ceil(e.L/2.2));
    // The August 2026 road image shows a taller opaque enclosure beside the
    // west sidewalk. Other sides follow the published temporary-fence plan.
    const h=e.n[0]<-.60?4.9:fence;
    for(let i=0;i<count;i++){
      const left=along(e,i/count,-.4),right=along(e,(i+1)/count,-.4),q=along(e,(i+.5)/count,-.4);
      const low=Math.min(gh(...left),gh(...right)),high=Math.max(gh(...left),gh(...right)),gate=e.n[1]>.80&&Math.abs((i+.5)/count-.58)<.10;
      box(Tm,q,low-.10,e.L/count+.025,h+(high-low)*.5,.095,e.ry,gate?TR.SILVER:TR.W,gate?.81:.93);
      box(Tm,left,low-.08,.09,h+(high-low)*.5+.1,.12,e.ry,TR.SILVER);
      box(Tm,q,(high+low)/2+h-.07,e.L/count,.09,.14,e.ry,TR.SILVER);
      if(h>fence&&i===Math.floor(count*.48)){
        const u=(i+.5)/count;
        box(Tm,along(e,u,-.29),high+1.96,4.45,1.65,.11,e.ry,TR.W,1);
        window.CampusInscriptions?.place(Tm,"32-fence",along(e,u,-.22),e.n,high+2.06,4.16,1.40);
      }
    }
  }
  // The exact daily progress inside the hoarding is not documented. Keep the
  // visible work yard simple and avoid depicting a finished six-storey building.
  const im=offsetPoly(P,-.7);const faces=T.ShapeUtils.triangulateShape(im.map(q=>new T.Vector2(...q)),[]);
  const midpoint=(a,c)=>[(a[0]+c[0])/2,(a[1]+c[1])/2];
  const [xmin,zmin,xmax,zmax]=b.bb;
  // Map the yard continuously. Resetting rubble-wall UVs at each terrain
  // triangle stamped identical giant stones across the entire excavation.
  const earth=new T.Color("#ac9779"),clay=new T.Color("#8a735b");
  const soilVertex=p=>{
    const [x,z]=p;
    const mix=.5+.22*Math.sin(x*.17+z*.06)+.17*Math.sin(z*.31-x*.07)+.1*Math.cos(x*.59+z*.48);
    const tint=[earth.r+(clay.r-earth.r)*mix,earth.g+(clay.g-earth.g)*mix,earth.b+(clay.b-earth.b)*mix];
    return [x,gh(...p)+.20,z,0,1,0,
      ...trimUV(TR.W,(x-xmin)/(xmax-xmin),(z-zmin)/(zmax-zmin)),tint];
  };
  const soil=(a,c,d,depth)=>{
    if(depth>0){const ac=midpoint(a,c),cd=midpoint(c,d),da=midpoint(d,a);
      soil(a,ac,da,depth-1);soil(ac,c,cd,depth-1);soil(da,cd,d,depth-1);soil(ac,cd,da,depth-1);return;}
    tri(Tm,soilVertex(a),soilVertex(c),soilVertex(d));
  };
  for(const f of faces)soil(im[f[0]],im[f[1]],im[f[2]],4);
  for(const [x,z] of [[-79,598],[-76,598],[-89,585]])for(let j=0;j<5;j++)box(Tm,[x+j*.26,z],gh(x,z)+.22,.21,.4,6.4,.1,TR.SILVER,.72);
  b.ground=Math.min(...P.map(p=>gh(...p)));b.top=Math.max(...P.map(p=>gh(...p)))+4.9;b.h=4.9;b.H=b.top-b.ground;b.fl=0;
  b.constructionStatus="통합 재건축 공사 중";b.floorSource="서울대 2025년 공사 공지, 2030년 9월 완공 목표";
  if(b.labelS)b.labelS.position.y=b.top+5;
  return {fl:0,fence,construction:true,openings:0};
}
// 김진균의 2000년 설계 설명과 공대 AIP의 동북측 준공 사진.
// The east entrance is at the upper courtyard. Two basement levels open on the west slope.
function engineerHouse(b,F,Tm,P){
  const door=G.NODES[b.door],base=gh(door[0],door[1]),ridge=register["310"][1],eave=4.35;
  const {ry}=longest(P),uz=Math.abs(Math.sin(ry)),ux=Math.cos(ry)*Math.sign(Math.sin(ry));
  const angle=Math.atan2(uz,ux),east=[uz,-ux];
  const at=(s,d)=>[door[0]+ux*s+east[0]*d,door[1]+uz*s+east[1]*d];
  const alongDoor=P.map(([x,z])=>(x-door[0])*ux+(z-door[1])*uz);
  const north=Math.min(...alongDoor),south=Math.max(...alongDoor);
  const peak=-15.6,front=-3.4,rear=-28.3,glassHalf=8.15;
  const pitch=d=>ridge-(ridge-eave)*(d-peak)/(front-peak);
  const block=(s,d,y,w,h,depth,t=TR.W,k=1)=>box(Tm,at(s,d),base+y,w,h,depth,angle,t,k);
  const beam=(a,c,w,t=TR.W)=>incline(Tm,at(a[0],a[1]),base+a[2],at(c[0],c[1]),base+c[2],w,t);
  const post=(s,d,y,top,width=.095,t=TR.W)=>block(s,d,y,width,top-y,width,t);
  const ground=(s,d)=>gh(...at(s,d))-base;
  const blue=new T.Color("#5888b2");
  function panel(points,n,tile,face=Tm,tint){
    const uv=face===Tm?trimUV:tile===TL.GDARK||tile===TL.GTEAL?
      (t,u,v)=>tileUV(t,.39+.075*u,.27+.38*v):tileUV;
    const shade=tint?tint.toArray():1;
    const verts=points.map(([s,d,y],i)=>{
      const p=at(s,d),u=[0,1,1,0][i],v=[0,0,1,1][i];
      return [p[0],base+y,p[1],...n,...uv(tile,u,v),shade];
    });
    if(verts.length===4)quad(face,...verts,face===F?1.34:0);else tri(face,...verts,face===F?1.34:0);
  }
  function sheet(l,r,d0,h0,d1,h1,tile,tint){
    const norm=new T.Vector3(east[0]*(h1-h0),d0-d1,east[1]*(h1-h0)).normalize();
    if(norm.y<0)norm.negate();
    panel([[l,d0,h0],[r,d0,h0],[r,d1,h1],[l,d1,h1]],norm.toArray(),tile,Tm,tint);
  }
  function wall(s0,s1,d,lo,hi,tile,normal=east){
    const a=at(s0,d),c=at(s1,d),edge={a,c,L:s1-s0,n:normal};
    cladding(F,edge,0,1,base+lo,base+hi,tile,0);
  }
  // The canopies project beyond the V frames. The clerestory above the doors
  // occupies the raised break in the front eave, directly below the skylight.
  const canopy=5.58,threshold=.54,frontDeck=.05,windowHead=eave-.28;
  const blueFront=peak+(front-peak)*(ridge-canopy)/(ridge-eave);
  const centerCanopyHalf=10.65,shoulder=peak+3.75;
  const wingGlass=-5.85,wingEave=-1.35;
  for(const [l,r] of [[north,-glassHalf],[glassHalf,south]]){
    const bays=Math.round((r-l)/5.6);
    block((l+r)/2,(wingGlass+wingEave)/2,eave-.25,r-l,.25,wingEave-wingGlass);
    wall(l,r,wingGlass,threshold,windowHead,TL.GDARK);
    const span=(r-l)/bays;
    for(let j=0;j<bays;j++){
      const s=l+(j+.5)*span,a=l+j*span,c=a+span;
      const foot=ground(s,-2.48)+.18;
      block(s,-2.48,foot-.17,.75,.23,.67,TR.ROOF,.86);
      // The V opens across the depth of the eave, as seen from the northeast.
      const side=Math.sign(s);
      beam([s,-2.48,foot],[s+side*.38,wingEave-.14,eave-.24],.30);
      beam([s,-2.48,foot],[s-side*.38,wingGlass+.18,eave-.24],.30);
      post(a,wingGlass+.06,threshold,windowHead,.125);
      sheet(a,c,front,eave,shoulder,pitch(shoulder),TR.SILVER);
      const center=(a+c)/2;
      wall(a+.16,center-.20,wingGlass+.035,threshold+.12,windowHead-.16,TL.SLAT);
      block((a+center)/2,wingGlass+.055,threshold,span*.46,.73,.15,TR.W,.88);
      for(const mull of [center+.27,c-.19])post(mull,wingGlass+.10,threshold+.12,windowHead-.13,.115);
      for(const dy of [1.59,3.65])block((center+c)/2,wingGlass+.10,dy,(c-center)-.1,.075,.105);
      // A tilting light interrupts every corrugated roof bay.
      const nose=front-.65,d=front-2.45,w=2.05,low=pitch(nose),high=low+.60;
      panel([[s-w/2,nose,low],[s+w/2,nose,low],[s+w/2,nose,high],[s-w/2,nose,high]],
        [east[0],0,east[1]],TL.GDARK,F);
      for(const sign of [-1,1]){
        const edge=s+sign*w/2;
        panel([[edge,nose,low],[edge,nose,high],[edge,d,pitch(d)+.12]], [sign*ux,0,sign*uz],TR.SILVER);
      }
      sheet(s-w/2-.05,s+w/2+.05,nose+.08,high,d,pitch(d)+.12,TR.W);
    }
  }
  for(let j=0;j<12;j++){
    const s=-glassHalf+j*2*glassHalf/12,w=2*glassHalf/12;
    sheet(s,s+w,blueFront,canopy,peak,ridge-.11,TR.W,blue);
    sheet(s-.055,s+.055,blueFront,canopy+.065,peak,ridge-.042,TR.W);
  }
  sheet(glassHalf-.055,glassHalf+.055,blueFront,canopy+.065,peak,ridge-.042,TR.W);
  for(const f of [.25,.5,.75]){
    block(0,blueFront+(peak-blueFront)*f,canopy+(ridge-.11-canopy)*f,2*glassHalf,.042,.066,TR.SILVER);
  }
  // On the north gable each triangular frame is drawn across the roof slope.
  // Both metal shoulders end below the ridge, leaving the sky visible between frames.
  const backShoulder=peak-3.8,backHeight=pitch(shoulder);
  const westBlue=-23.25,westBlueHeight=eave+(ridge-eave)*(westBlue-rear)/(peak-rear);
  for(const [l,r] of [[north,-glassHalf],[glassHalf,south]])sheet(l,r,rear,eave,backShoulder,backHeight,TR.SILVER);
  sheet(-glassHalf,glassHalf,rear,eave,westBlue,westBlueHeight,TR.SILVER);
  for(const [l,r] of [[north,-glassHalf],[glassHalf,south]]){
    sheet(l,r,backShoulder,backHeight,shoulder,backHeight,TR.ROOF);
  }
  // The oblique aerial view shows the central glazed roof continuing over the west slope.
  sheet(-glassHalf,glassHalf,peak,ridge-.11,westBlue,westBlueHeight+.035,TR.W,blue);
  for(let i=0;i<=12;i++){
    const s=-glassHalf+2*glassHalf*i/12;
    sheet(s-.055,s+.055,peak,ridge-.042,westBlue,westBlueHeight+.10,TR.W);
  }
  block((north+south)/2,peak,ridge-.30,south-north,.30,.34);
  const frames=12;
  for(let i=0;i<=frames;i++){
    const s=north+(south-north)*i/frames;
    for(const d of [front,rear])beam([s,d,eave],[s,peak,ridge-.19],.38);
  }
  const canopyDepth=frontDeck-blueFront;
  block(0,(frontDeck+blueFront)/2,canopy-.30,centerCanopyHalf*2,.30,canopyDepth);
  for(const s of [-3.05,3.05])post(s,-1.56,threshold,canopy-.28,.30);
  for(const d of [blueFront+.18,frontDeck-.22])block(0,d,canopy-.48,centerCanopyHalf*2,.2,.21);
  // The game door lies at the front of the porch. The glazed lobby itself is
  // recessed behind the two columns and the lettering is fixed to its lintel.
  const doorWidth=4.8,head=2.87,lobby=-4.55;
  const lobbyGlass=(l,r,lo,hi,t)=>panel([[l,lobby,lo],[r,lobby,lo],[r,lobby,hi],[l,lobby,hi]],
    [east[0],0,east[1]],t,F);
  for(const [l,r] of [[-glassHalf,-doorWidth/2],[doorWidth/2,glassHalf]]){
    lobbyGlass(l,r,threshold,3.44,TL.GDARK);
    for(let j=0;j<=3;j++)post(l+(r-l)*j/3,lobby+.065,threshold,3.44,.09);
    for(const y of [1.32,2.5])block((l+r)/2,lobby+.06,y,r-l,.07,.11);
  }
  lobbyGlass(-doorWidth/2,doorWidth/2,threshold,head,TL.GTEAL);
  for(const s of [-2.4,-1.2,0,1.2,2.4])post(s,lobby+.06,threshold,head,.10);
  block(0,lobby+.01,3.44,2*glassHalf,.37,.19,TR.W,.87);
  block(0,lobby+.01,head,doorWidth+.15,3.45-head,.19,TR.W,.87);
  lobbyGlass(-glassHalf,glassHalf,3.81,4.45,TL.GDARK);
  for(let i=-4;i<=4;i++)post(i*glassHalf/4,lobby+.08,3.80,4.45,.09);
  block(0,lobby+.01,4.45,2*glassHalf,canopy-4.73,.20,TR.SILVER,.78);
  for(let s=-centerCanopyHalf+.48;s<centerCanopyHalf;s+=.88){
    block(s,(blueFront+frontDeck)/2,canopy-.37,.063,.07,canopyDepth-.14,TR.SILVER,.90);
  }
  for(const [id,y,w,h] of [["310-engineering",head+.40,3.20,.36],["310-house",head+.10,2.24,.28]]){
    window.CampusInscriptions?.place(Tm,id,at(0,lobby+.12),east,base+y,w,h);
  }
  for(const s of [-glassHalf,glassHalf]){
    const sign=Math.sign(s);
    panel([[s,lobby,threshold],[s,front,threshold],[s,front,canopy-.35],[s,lobby,canopy-.35]],
      [sign*ux,0,sign*uz],TL.GDARK,F);
  }
  const landing=.08,stairWidth=5.65,tread=.36,apronGrade=Math.min(threshold-.24,ground(0,1.65)+.02);
  const steps=clamp(Math.round((threshold-apronGrade)/.15),2,7),rise=(threshold-apronGrade)/steps;
  block(0,(lobby+landing)/2,threshold-.34,2*glassHalf,.34,landing-lobby,TR.PAVE,.92);
  for(let i=0;i<steps;i++){
    const y=threshold-(i+1)*rise;
    block(0,landing+(i+.5)*tread,y-rise-.12,stairWidth,rise+.12,tread,TR.SILVER,.86);
  }
  // The wheelchair ramp runs along the forecourt and meets the landing at its corner.
  const rampEnd=-13.8,rampTop=-stairWidth/2,turn=rampTop-1.5,rampBack=landing,rampFront=landing+1.34;
  const rampStart=ground(rampEnd,(rampBack+rampFront)/2)+.035;
  const rampY=s=>rampStart+(threshold-rampStart)*Math.min(1,(s-rampEnd)/(turn-rampEnd));
  for(const d of [rampBack+.09,rampFront-.09]){
    beam([rampEnd,d,rampStart+.89],[turn,d,threshold+.90],.058,TR.SILVER);
    beam([rampEnd,d,rampStart+.48],[turn,d,threshold+.49],.065,TR.TEAL);
    for(let i=0;i<=5;i++){
      const s=rampEnd+(turn-rampEnd)*i/5,y=rampY(s);
      post(s,d,y,y+.91,.060,TR.SILVER);
    }
  }
  panel([[rampEnd,rampBack,rampStart],[turn,rampBack,threshold],[turn,rampFront,threshold],[rampEnd,rampFront,rampStart]],
    [0,1,0],TR.SILVER);
  block((turn+rampTop)/2,(rampBack+rampFront)/2,threshold-.15,rampTop-turn,.15,rampFront-rampBack,TR.SILVER);
  block((turn+rampTop)/2,rampFront-.09,threshold+.86,rampTop-turn,.06,.06,TR.SILVER);
  API.entry310Floor=(x,z)=>{
    const dx=x-door[0],dz=z-door[1],s=ux*dx+uz*dz,d=east[0]*dx+east[1]*dz;
    if(s>=rampEnd&&s<=rampTop&&d>=rampBack&&d<=rampFront)return base+rampY(s);
    if(Math.abs(s)<=glassHalf&&d>=lobby&&d<=landing)return base+threshold;
    if(Math.abs(s)<=stairWidth/2&&d>landing&&d<landing+steps*tread){
      return base+threshold-(1+Math.floor((d-landing)/tread))*rise;
    }
    return null;
  };
  b.walkThrough=(x,z,pad=0)=>{
    const dx=x-door[0],dz=z-door[1];
    return Math.abs(ux*dx+uz*dz)<glassHalf-pad&&east[0]*dx+east[1]*dz>lobby+.15+pad;
  };
  // The east forecourt is the datum for the registered two storeys. The west
  // opening bands continue down two basement levels on the descending site.
  const basement=-6.45;
  const westNormal=[-east[0],-east[1]],westHall=13.2;
  const balcony=(l,r,d,y)=>{
    block((l+r)/2,d+1.0,y-.42,r-l,.43,2.22,TR.SILVER,.87);
    for(const dy of [.28,.56,.84,1.01])block((l+r)/2,d,y+dy,r-l,.055,.05);
    const spans=Math.ceil((r-l)/2.25);
    for(let i=0;i<=spans;i++)post(l+(r-l)*i/spans,d,y,y+1.04,.065);
  };
  const lowerStoreys=[[basement,-3.2],[-3.2,threshold],[threshold,eave]];
  wall(north,south,rear+.29,basement-2.0,basement,TL.BASE,westNormal);
  for(const [l,r] of [[north,-westHall],[westHall,south]]){
    for(const [lo,hi] of lowerStoreys){
      wall(l,r,rear+.30,lo,hi,TL.GDARK,westNormal);
      block((l+r)/2,rear,lo,r-l,.42,.66,TR.SILVER,.88);
    }
    for(const y of [-3.2,threshold])balcony(l,r,rear-1.9,y);
    for(let s=l;s<=r-1.5;s+=5.25){
      beam([s,rear-1.75,-3.1],[s+1.26,rear-2.84,threshold],.25);
      beam([s,rear-1.75,threshold],[s+1.50,rear-3,eave-.16],.27);
    }
    block((l+r)/2,rear-1.40,eave-.22,r-l,.23,3.78);
  }
  // ARKO's southwest photograph shows a sloping glazed hall between the
  // exposed concrete balconies, projected further at its upper edge.
  const glassD=h=>rear-.62-(h+3.2)*.39;
  const westHead=eave+.27,glassToe=-3.2;
  block(0,rear-1.8,westHead,westHall*2+.4,.24,5.0);
  wall(-westHall,westHall,rear+.30,basement,glassToe,TL.GDARK,westNormal);
  block(0,rear,glassToe-.22,westHall*2,.52,.95,TR.SILVER,.9);
  const westN=new T.Vector3(-east[0],-.39,-east[1]).normalize().toArray();
  const rows=5,cols=10;
  for(let j=0;j<rows;j++){
    const h=glassToe+(westHead-glassToe)*j/rows,k=glassToe+(westHead-glassToe)*(j+1)/rows;
    for(let i=0;i<cols;i++){
      const l=westHall*(-1+2*i/cols),r=l+2*westHall/cols;
      panel([[l,glassD(h),h],[r,glassD(h),h],[r,glassD(k),k],[l,glassD(k),k]],westN,TL.GTEAL,F);
    }
    block(0,glassD(h)-.04,h,westHall*2,.10,.12);
  }
  for(let i=0;i<=cols;i++){
    const s=westHall*(-1+2*i/cols);
    const halfWidth=i===0||i===cols?.14:.078;
    panel([[s-halfWidth,glassD(glassToe)-.075,glassToe],[s+halfWidth,glassD(glassToe)-.075,glassToe],
      [s+halfWidth,glassD(westHead)-.075,westHead],[s-halfWidth,glassD(westHead)-.075,westHead]],westN,TR.W);
  }
  for(const sign of [-1,1]){
    const s=sign*westHall;
    panel([[s,rear+.30,glassToe],[s,glassD(glassToe),glassToe],[s,glassD(westHead),westHead],[s,rear+.30,westHead]],
      [sign*ux,0,sign*uz],TL.GTEAL,F);
  }
  for(const s of [north,south]){
    const sign=s===north?-1:1,normal=[sign*ux,0,sign*uz];
    if(s===south){
      // The south end is a concrete frame with one large square window and
      // an opaque blue-grey gable. Only the north end is a full curtain wall.
      panel([[s,rear,basement],[s,front,basement],[s,front,eave],[s,rear,eave]],normal,TR.W);
      panel([[s,rear,eave],[s,front,eave],[s,peak,ridge-1.4]],normal,TL.GREY,F);
      const d0=peak-5.5,d1=peak+5.5,lo=.95,hi=6.66,sf=s+.18;
      panel([[sf,d0,lo],[sf,d1,lo],[sf,d1,hi],[sf,d0,hi]],normal,TL.GDARK,F);
      for(let i=0;i<=4;i++)post(sf+.10,d0+(d1-d0)*i/4,lo,hi,i===0||i===4?.22:.105);
      for(let j=0;j<=5;j++)block(sf+.08,(d0+d1)/2,lo+(hi-lo)*j/5,.2,.11,d1-d0+.23);
      block(s+1.22,rear+3.6,eave-.24,2.50,.24,9.0);
      continue;
    }
    const cols=8,rows=[basement,-3.2,threshold,eave,5.46,6.65,7.84,9.03,backHeight];
    const maxH=d=>eave+(backHeight-eave)*Math.min(1,(d-rear)/(backShoulder-rear),(front-d)/(front-shoulder));
    for(let j=0;j<cols;j++){
      const a=rear+(front-rear)*j/cols,c=rear+(front-rear)*(j+1)/cols;
      for(let k=0;k<rows.length-1;k++){
        const lo=rows[k],hi=rows[k+1],ya=Math.min(hi,maxH(a)),yc=Math.min(hi,maxH(c));
        if(ya<=lo&&yc<=lo)continue;
        let l=a,r=c;
        if(ya<lo)l=a+(c-a)*(lo-ya)/(yc-ya);
        if(yc<lo)r=a+(c-a)*(ya-lo)/(ya-yc);
        panel([[s,l,lo],[s,r,lo],[s,r,Math.max(lo,yc)],[s,l,Math.max(lo,ya)]],normal,TL.GDARK,F);
        block(s+sign*.045,(l+r)/2,lo,.13,.095,r-l);
      }
      post(s+sign*.045,a,basement,maxH(a),.14);
    }
    block(s+sign*1.1,(front+rear)/2,eave-.25,2.5,.25,front-rear+6);
    // Daylight remains above the low gable cap inside the outer triangular frame.
    panel([[s,backShoulder,backHeight],[s,shoulder,backHeight],[s,peak,ridge-1.60]],normal,TR.W);
    for(const d of [front-1,rear+1])post(s+sign*2.22,d,Math.min(ground(s+sign*2.22,d),threshold),eave-.23,.20);
  }
  const low=Math.min(...P.map(p=>gh(...p)));
  Object.assign(b,{fl:2,h:ridge,ground:low,top:base+ridge,H:base+ridge-low,floorSource:"서울시 건축물대장 표제부"});
  if(b.labelS)b.labelS.position.y=b.top+5;
  API.stats.truss310=frames;
  return {fl:2,low:2,Y0:base,top:b.top};
}
/* ───────── 건물 하나 ───────── */
// Both metal end blocks are separated by a deeply glazed vertical joint on the east.
function machineryOutline(P){
  const edge=facadeEdges(P).find(e=>e.n[0]>.9&&e.L>20);
  if(!edge)return P;
  const result=[];
  for(const a of P){
    result.push(a);
    if(a===edge.a)result.push(along(edge,.37,0),along(edge,.37,-2.65),along(edge,.59,-2.65),along(edge,.59,0));
  }
  return result;
}
function machineryEndTile(e){
  if(e.n[0]>.9&&e.L<7&&e.L>4)return TL.GDARK;
  if(Math.abs(e.n[0])>.88||e.L<4)return TL.CHAMP;
  return TL.GDARK;
}
function* buildOne(b,S,F,Tm){
  const podium=S.main?S.main(clean(b.p)):clean(b.p);if(podium.length<3)return null;
  const P=S.upper?S.upper(podium):podium;
  F.site=null;
  if(S.id==="310")return engineerHouse(b,F,Tm,P);
  if(window.FacadeOpening&&!S.lab&&!["30-2","PP2","46","331"].includes(S.id)){
    const edges=facadeEdges(P),street=G.NODES[b.door]||b.c,prior=longest(P);
    // Prefer the street-facing long elevation. The 39 south shutters and the glass
    // east elevation of 43-1 were located directly from the published elevations.
    const score=e=>{
      if(S.id==="30")return e.L*Math.max(0,-e.n[0])**2;
      if(S.id==="39")return e.L*Math.max(0,e.n[1])**2;
      if(S.id==="43-1")return e.L*Math.max(0,e.n[0])**2;
      const dx=street[0]-(e.a[0]+e.c[0])/2,dz=street[1]-(e.a[1]+e.c[1])/2;
      return e.L*(1+.34*(dx*e.n[0]+dz*e.n[1])/(Math.hypot(dx,dz)||1));
    };
    const edge=edges.reduce((best,e)=>score(e)>score(best)?e:best,prior);
    F.site={n:edge.n,allFaces:!!researchSashes[S.id]||["311","312","313","314","316"].includes(S.id),sash:researchSashes[S.id],edge:[edge.a,edge.c],count:0,trim:Tm,reveal:S.m===TL.BRICKW?TR.ROOF:TR.W};
  }
  if(S.id==="43-2")return yield* dataAnnexTerrace(b,S,F,Tm,P);
  if(S.id==="30-2")return canteen30(b,S,F,Tm,P);
  if(S.id==="32")return construction32(b,Tm,P);
  if(S.id==="46")return yield* observatory46(b,S,F,Tm,P);
  if(S.id==="331")return garage331(b,S,F,Tm,P);
  if((S.id==="21-1"||S.id==="30-1")&&XTRA.campusAnnex)return XTRA.campusAnnex(b,S,F,Tm,P);
  if(S.id==="PP2"&&XTRA.serviceHalls)return XTRA.serviceHalls(b,S,F,Tm,P);
  if(S.lab)return laboratory(b,S,F,Tm,P);
  // 바닥 = 외곽선 둘레 2m 간격 지면 최저값(공통 규칙). 비탈이 크면 높은 쪽에서도 두 개 층이 보이게 층을 더함
  let gmx=-1e9,gmn=1e9;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.max(1,Math.ceil(L/2));
    for(let k=0;k<n;k++){const t=k/n,h=gh(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t);gmx=Math.max(gmx,h);gmn=Math.min(gmn,h);}}
  const record=register[S.id];
  // At 39 the set-back sixth storey and at 314 the stair head sit above the typical plate.
  const bodyFloors=record?record[0]-(S.id==="39"?1:0):S.fl;
  const heightLevels=bodyFloors+(["39","314"].includes(S.id)?1:0);
  const capHeight=S.id==="39"?0.48:S.id==="314"?0.4:S.par||.9;
  const FH=record?.[1]?(record[1]-capHeight)/(heightLevels+(S.daylightBasement?1:0)):S.fh;
  const BAY=S.bay||3.6;
  if(F.site&&["133","42","42-1","316","314","41"].includes(S.id)){
    const side=facadeEdges(P).filter(e=>Math.abs(e.n[0]*F.site.n[0]+e.n[1]*F.site.n[1])<.6)
      .sort((a,b)=>b.L-a.L)[0];if(side)F.site.other=side.n;
  }
  const Y0=gmn+0.05+(S.daylightBasement?FH:0);
  const FMIN=S.daylightBasement?-1:0;
  if(!S.fl0)S.fl0=bodyFloors;S.fl=S.fl0;
  if(S.id==="311"&&XTRA.chemicalFront)return XTRA.chemicalFront(b,S,F,Tm,P,Y0,FH);
  if(S.id==="133")return terraced133(b,S,F,Tm,P,gmn,gmx,FH);
  if(S.id==="42"||S.id==="316")return hallAndOffices(b,S,F,Tm,P,gmn,gmx,FH);
  const YT=Y0+S.fl*FH;const kind=S.kind!=null?S.kind:1;const seed=hash(b.c[0]|0,b.c[1]|0,3);
  const PI=S.pil?offsetPoly(podium,-S.pil):null;
  if(S.id==="44-1")b.walkThrough=(x,z,pad=0)=>!pip(x,z,podium)&&polyDist(x,z,podium)>pad;
  const pick=(e,md,f,k,nb)=>{
    if(S.id==="314"&&XTRA.engineeringStreetFaces&&e.L>55&&e.n[0]>.85)return -1;
    if(S.id==="312"&&e.n[1]<-.90&&e.L>14)return -1;
    if(S.id==="34"&&e.L>16&&(e.n[0]>.9||Math.abs(e.n[1])>.9||(e.n[0]<-.9&&f>=S.fl-2)))return -1;
    if(S.id==="43-1"&&multimediaRoadFace(e)&&f===multimediaOpenFloor(P,Y0,FH))return -1;
    if(S.id==="43"&&(dataSciencePanelFace(e)||e.n[1]<-.85&&e.L>12||(f<3&&dataScienceLobby(e))))return -1;
    if(XTRA.lowerCampusFront&&S.id==="37"&&e.n[1]>.90)return -1;
    if(XTRA.lowerCampusFront&&S.id==="41"&&e.n[0]<-.92)return -1;
    if(XTRA.lowerCampusFront&&S.id==="42-1"&&e.n[1]<-.90)return -1;
    if(XTRA.lowerCampusFront&&S.id==="35"&&(e.n[1]<-.85||stairWall35(e)))return -1;
    if(f<0)return S.daylightBasement?TL.GDARK:(S.pil?TL.STORE:TL.BASE);
    if(S.id==="42-1"){
      // The high test chamber has grey blind panels and a narrow horizontal
      // ochre stripe. Only the head and the stair slit have full-height glass.
      if(e.L<12)return f>=2?TL.GTEAL:k===0?TL.STAIRG:TL.YELLOW;
      if(f>=3)return TL.GTEAL;
      if(f===2)return TL.YELLOW;
      if(k===nb-1)return TL.STAIRG;
      return k===Math.floor(nb*.55)&&f===0?TL.ROLL:k===1?TL.SLOT:TL.GREY;
    }
    if(S.face){const t=S.face(e,f,k,nb,md,b);if(t>=0)return t;}
    if(S.el&&e.L<S.el)return S.e;
    if(f===0&&S.g!=null)return S.g;if(f===S.fl-1&&S.t!=null)return S.t;return S.m;};
  let nw=0;
  if(PI){nw+=yield* wallSlices(F,PI,{Y0,FH,BAY,f0:()=>FMIN,f1:1,kind,seed,tile:(e,md,f)=>f<0?TL.BASE:TL.STORE});
    nw+=yield* wallSlices(F,P,{Y0,FH,BAY,f0:()=>1,f1:S.fl,kind,seed,tile:pick});
    if(S.upper)roof(Tm,podium,Y0+FH-0.03,TR.PAVE,0.92);
    // 필로티 천장과 기둥
    for(let i=0;i<podium.length;i++){const j=(i+1)%podium.length;const a=podium[i],c=podium[j],qa=PI[i],qc=PI[j];const y=Y0+FH;
      const TV=(p,fu,fv)=>{const t=trimUV(TR.W,fu,fv);return [p[0],y,p[1],0,-1,0,t[0],t[1],0.62];};quad(Tm,TV(a,0,0),TV(qa,0,1),TV(qc,1,1),TV(c,1,0));
      const no=outN(a,c,podium),L=Math.hypot(c[0]-a[0],c[1]-a[1]),nc=Math.max(1,Math.round(L/7.2)),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
      for(let k=0;k<nc;k++){const t=k/nc;const p=[a[0]+(c[0]-a[0])*t-no[0]*0.45,a[1]+(c[1]-a[1])*t-no[1]*0.45];const g0=gh(p[0],p[1]);if(g0>y-0.5)continue;
        const base=Math.min(g0,Y0)-.3,slim=S.id==="32-1";
        if(S.id==="44-1"){
          // A single column serves the bend; do not bunch six columns beneath a four-metre curve.
          if(L>=3||i===2)roundPier(Tm,p,base,y,.32);
        }else box(Tm,p,base,slim?.36:.6,y-base,slim?.36:.6,ry,slim?TR.SILVER:TR.W,.95);}}}
  else nw+=yield* wallSlices(F,P,{Y0,FH,BAY,f0:()=>FMIN,f1:S.fl,kind,seed,tile:pick});
  // 층 띠(흰 슬래브 내밂)
  if(S.slab)for(let f=1;f<S.fl;f++){const y=Y0+f*FH;eaveRing(Tm,P,S.slab,y-0.16,y+0.1,y+0.1);}
  // 흰 기둥(n칸마다)
  if(S.cols){for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<10)continue;const no=outN(a,c,P),nb=Math.max(1,Math.round(L/BAY)),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
    for(let k=0;k<=nb;k+=S.cols){const t=k/nb;const p=[a[0]+(c[0]-a[0])*t+no[0]*0.18,a[1]+(c[1]-a[1])*t+no[1]*0.18];const g0=gh(p[0]+no[0]*0.5,p[1]+no[1]*0.5);
      const yb=Math.min(g0,Y0+(PI?0:FMIN*FH))-0.4;box(Tm,p,yb,0.5,YT+(S.par||0)-yb,0.42,ry,TR.W,0.97);}}}
  // 313동: 도로에서 보이는 동쪽 금속판 단부에는 중앙의 세로 줄 하나가 있다.
  if(S.fins)for(const e of facadeEdges(P)){
    if(e.L<6)continue;
    const bays=e.n[0]>.90?2:Math.max(1,Math.round(e.L/BAY));
    for(let k=1;k<bays;k++){
      box(Tm,along(e,k/bays,.3),Y0-.2,.18,YT-Y0+.4,.6,e.ry,TR.DARK,.9);
    }
  }
  // 가로 차양(314)
  if(S.shade){for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<12||S.id==="314"&&L>55&&XTRA.engineeringStreetFaces&&outN(a,c,P)[0]>.85)continue;const no=outN(a,c,P),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
    for(let f=1;f<S.fl;f++){const p=[(a[0]+c[0])/2+no[0]*0.5,(a[1]+c[1])/2+no[1]*0.5];box(Tm,p,Y0+f*FH+2.75,L-1.2,0.08,1.0,ry,TR.SILVER,1);}}}
  // 꼭대기: 처마, 파라펫, 옥상
  const par=S.par||0.9,eav=S.eave||0.2;
  eaveRing(Tm,P,eav,YT,YT+par,YT+0.2,S.eaveT||TR.W);roof(Tm,P,YT+0.2,TR.ROOF,0.86);
  if(S.rail){const Q=offsetPoly(P,-0.15);for(let i=0;i<Q.length;i++){const a=Q[i],c=Q[(i+1)%Q.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
    box(Tm,[(a[0]+c[0])/2,(a[1]+c[1])/2],YT+par+0.9,L,0.06,0.06,ry,TR.DARK,0.9);const n=Math.max(1,Math.round(L/2));for(let k=0;k<=n;k++)box(Tm,[a[0]+(c[0]-a[0])*k/n,a[1]+(c[1]-a[1])*k/n],YT+par,0.05,0.92,0.05,ry,TR.DARK,0.9);}}
  const LG=longest(P);const ar=area(P);
  // 옥상 계단실, 설비
  if(S.fl>=2&&!["42-1","316"].includes(S.id)&&!window.RoofKit?.own(S.id)){const c0=inside(P,b.c,5);const w=clamp(Math.sqrt(ar)*0.22,4,9);box(Tm,c0,YT+0.2,w,3.0,w*0.7,LG.ry,TR.W,1,false);
    sd=(seed*1e6|0)+11;for(let k=0;k<4;k++){const q=inside(P,[c0[0]+(rnd()-0.5)*16,c0[1]+(rnd()-0.5)*16],2.5);box(Tm,q,YT+0.2,1.3,1.1,1.0,LG.ry,TR.ROOF,0.75,false);}}
  // 태양광 줄(남향, +z)
  let nsol=0;if(S.solar&&!window.RoofKit?.own(S.id)){const Q=P;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const v of Q){x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0]);z0=Math.min(z0,v[1]);z1=Math.max(z1,v[1]);}
    for(let z=z0+3;z<z1-3;z+=4.6)for(let x=x0+2;x<x1-2;x+=2.2){if(nsol>=(S.solar>1?S.solar:70))break;if(!pip(x,z,Q)||polyDist(x,z,Q)<3)continue;panelTilt(Tm,[x,z],YT+1.0,2.0,1.7,0,0.28,TR.SOLAR);nsol++;}}
  // 번호판: 가장 긴 변 오른쪽 끝, 파라펫 위
  if(S.si!=null&&!["31","39","38","43-2"].includes(S.id)){const n=LG.n;const t=S.id==="130"?.50:.88;const p=[LG.a[0]+(LG.c[0]-LG.a[0])*t,LG.a[1]+(LG.c[1]-LG.a[1])*t];const q=[p[0]+n[0]*eav,p[1]+n[1]*eav];
    const h=Math.min(par*0.8,1.0);signQuad(Tm,S.si,q,n,YT+(par-h)/2,h*2,h);}
  if(S.id==="38"||S.id==="43-2"){
    const e=facadeEdges(P).filter(e=>e.L>4).sort((a,b)=>S.id==="38"?b.n[1]-a.n[1]:a.L-b.L)[0];
    if(e)signQuad(Tm,S.si,along(e,.13,.15),e.n,YT-1.32,S.id==="38"?1.12:1.60,.67);
  }
  if(S.id==="311"){
    const e=facadeEdges(P).filter(e=>e.L>12).sort((a,b)=>b.L-a.L)[0];
    const westSign=G.hAt(44.8,1421.9)+3.25*FH;
    box(Tm,along(e,.18,.12),westSign-.24,Math.min(e.L*.36,13.5),1.28,.28,e.ry,TR.W,.97);
    window.CampusInscriptions?.place(Tm,"311-edrc",along(e,.16,.28),e.n,westSign-.09,4.30,.91);
    const east=facadeEdges(P).find(side=>side.n[0]>.95&&Math.min(side.a[1],side.c[1])<1425);
    if(east)chemicalInstituteEntry(Tm,east,YT);
  }
  if(S.id==="41"||S.id==="135"){
    const u=S.id==="135"?.72:.78,q=along(LG,u,2.25),y=gh(...q);
    for(const dx of [-.96,.96])box(Tm,along(LG,u+dx/LG.L,2.25),y-.05,.06,1.60,.07,LG.ry,TR.DARK);
    box(Tm,q,y+.52,1.98,1.06,.07,LG.ry,TR.DARK);
    window.CampusInscriptions?.place(Tm,S.id+"-board",along(LG,u,2.30),LG.n,y+.53,1.95,1.04);
  }
  if(S.id==="312"||S.id==="313"||S.id==="314"){
    for(const edge of facadeEdges(P)){
      if(edge.L<12)continue;
      if(S.id==="312"&&edge.n[1]<-.90&&edge.L>14){
        const w=edge.L,slot=w*.15;
        for(let f=0;f<S.fl;f++){
          const y=Y0+f*FH;
          workshopBay(F,Tm,edge,0,w,y,y+FH,TL.WHITE,{left:slot*.33,right:slot*1.4,bottom:f?.16:.07,top:FH-.42,depth:.24,frame:.10,
            frameDepth:.08,verticals:[.54],horizontals:[.68],metal:TR.SILVER,glassTile:TL.GDARK});
          box(Tm,along(edge,.5,.10),y+FH-.45,w,.44,.25,edge.ry,TR.DARK,.77);
        }
        const base=gh(...along(edge,.37,.45));
        box(Tm,along(edge,.37,.08),base,2.7,2.42,.20,edge.ry,TR.SILVER,.82);
        box(Tm,along(edge,.37,.54),base+2.46,2.98,.15,1.19,edge.ry,TR.ROOF);
        continue;
      }
      if(S.id==="312"){
        // Steel posts stand beyond the head and cap; dark fascia remains continuous between them.
        const bays=Math.max(2,Math.round(edge.L/7.2));
        for(let j=0;j<=bays;j++){
          const u=j/bays;
          box(Tm,along(edge,u,.40),Y0,.29,YT-Y0+1.23,.34,edge.ry,TR.SILVER);
        }
      }
      for(let f=1;f<S.fl;f++){
        const floor=Y0+f*FH;
        if(S.id==="312"||S.id==="313"){
          box(Tm,along(edge,.5,.13),floor-.19,edge.L-.04,S.id==="313"?.46:.20,.23,edge.ry,TR.DARK);
        }else{
          const y=floor+2.75,bays=Math.max(2,Math.round(edge.L/4));
          for(let j=0;j<bays;j++){
            const t=(j+.5)/bays;
            incline(Tm,along(edge,t,.07),y-.34,along(edge,t,.89),y-.06,.066,TR.SILVER);
          }
        }
      }
    }
  }
  const info={Y0,YT,P,FMIN,LG,FH,par,eav,gmn,gmx};
  if(["31","33","36","312","314"].includes(S.id))XTRA.engineeringStreetFaces?.(b,S,F,Tm,info);
  if(S.x&&XTRA[S.x]){
    const steps=XTRA[S.x](b,S,F,Tm,info);
    if(steps)yield* steps;
  }
  if(XTRA.lowerCampusFront&&["35","37","41","42-1","44-1"].includes(S.id))XTRA.lowerCampusFront(S,F,Tm,info);
  b.fl=info.floors||S.fl;b.ground=gmn;b.top=info.top||YT+par;b.H=b.top-gmn;
  if(record){b.h=record[1]||b.H;b.fl=record[0];b.floorSource="서울시 건축물대장 표제부";}else if(S.id==="33"||S.surveyed)b.h=b.H;
  if(b.labelS)b.labelS.position.y=b.top+5;
  return {walls:nw,openings:F.site?F.site.count:0,approach:F.site?F.site.edge:null,Y0:+Y0.toFixed(1),fl:b.fl,low:-FMIN,solar:nsol};}

// Round piloti below 44-1's shop, drawn in the existing trim batch.
function roundPier(trim,p,bottom,top,r){
  const uv=trimUV(TR.W,.45,.55);
  const v=(i,y)=>{const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);return [p[0]+r*c,y,p[1]+r*s,c,0,s,...uv,.92];};
  for(let i=0;i<8;i++)quad(trim,v(i,bottom),v(i+1,bottom),v(i+1,top),v(i,top));
}
/* ───────── 건물별 덧붙이기 ───────── */
const XTRA={
  // The post-renovation campus elevation has open white slots above the
  // fascia and deep, paired brackets where each column meets the eave.
  engineering30(b,S,F,Tm,I){
    for(const e of facadeEdges(I.P)){
      if(e.L<16||Math.abs(e.n[0])<.75)continue;
      const bays=Math.max(2,Math.round(e.L/7.2));
      box(Tm,along(e,.5,.40),I.YT+I.par+.25,e.L+.10,.17,.20,e.ry,TR.W);
      for(let i=0;i<=bays;i++){
        const q=along(e,i/bays,.42);
        box(Tm,q,I.YT+I.par,.14,.32,.17,e.ry,TR.W);
        box(Tm,q,I.YT-.63,.24,.65,.78,e.ry,TR.W);
      }
    }
    b.floorSource="호안건축 공과대학 30동 리모델링 설계 개요 지상 5층";
  },
  // 31동: 번호 '31' 이 붙은 흰 계단탑(사진), 가장 짧은 변 쪽 끝에 한 층 더 높게
  tower31(b,S,F,Tm,I){let sh=null;for(let i=0;i<I.P.length;i++){const a=I.P[i],c=I.P[(i+1)%I.P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L>5&&(!sh||L<sh.L))sh={a,c,L,n:outN(a,c,I.P)};}
    if(!sh)return;const m=[(sh.a[0]+sh.c[0])/2+sh.n[0]*3.2,(sh.a[1]+sh.c[1])/2+sh.n[1]*3.2];const ry=Math.atan2(sh.c[1]-sh.a[1],sh.c[0]-sh.a[0]);
    const g0=gh(m[0],m[1]);const yb=Math.min(g0-0.4,I.Y0);const h=I.YT+I.FH+0.6-yb;
    const levels=Math.round(h/I.FH),u=[Math.cos(ry),Math.sin(ry)],n=sh.n;
    const corners=[[-3.1,-3.2],[3.1,-3.2],[3.1,3.2],[-3.1,3.2]].map(([x,z])=>[m[0]+u[0]*x+n[0]*z,m[1]+u[1]*x+n[1]*z]);
    for(const e of facadeEdges(corners)){
      for(let f=0;f<levels;f++){
        const y=yb+f*I.FH,front=e.n[0]*n[0]+e.n[1]*n[1]>.95;
        const window=front?{left:.12*e.L,right:.57*e.L,bottom:.28*I.FH,top:.72*I.FH,depth:.28,
          frame:.07,frameDepth:.08,verticals:[.34,.70],horizontals:[],metal:TR.DARK,glassTile:TL.GTEAL}:null;
        workshopBay(F,Tm,e,0,e.L,y,y+I.FH,TL.WHITE,window);
      }
    }
    const top=yb+Math.round(h/I.FH)*I.FH;box(Tm,m,top,6.6,0.5,6.8,ry,TR.W,1);signQuad(Tm,S.si,[m[0]+sh.n[0]*3.25,m[1]+sh.n[1]*3.25],sh.n,top-1.6,2.0,1.0);I.top=top+0.5;},
  // 해동학술문화관. 창업경진대회 안내 6쪽 외관 사진과 서울대 준공 보도자료.
  // https://obs.yonsei.ac.kr/area/board/free.do?articleNo=222409&attachNo=183336&mode=download
  // https://www.snu.ac.kr/snunow/press?bbsidx=76293&md=v

  // 공대상상 2012 겨울호, PDF 32쪽의 준공사진과 배치 조감도.
  // https://eng.snu.ac.kr/sites/default/files/gongdaesangsang2ho_seouldaegongdaeiyagi-2012-12.pdf
  // 33동 남쪽 주차장. 카카오 1213022572와 네이버 osLMizMDYwRVrgxRLogQuA.
  fusionLecture(b,S,F,Tm,I){
    const {annex}=lecture33Wings(clean(b.p));
    if(!annex.length)return;
    const edges=facadeEdges(annex),front=edges.find(e=>e.L>20&&e.n[1]>.85);
    if(!front)return;
    const west=edges.find(e=>e.n[0]<-.85);
    // Distances along the south wall increase from the main lecture block to the black west return.
    const length=front.L,clearEnd=length*.665,spans=4,span=clearEnd/spans;
    const at=(u,d=0)=>along(front,u/length,d);
    const rect=(u,d,y,w,h,depth,t,shade=1)=>box(Tm,at(u,d),y,w,h,depth,front.ry,t,shade);
    const apron=at(clearEnd*.5,1.5),base=(window.Roads?.surfaceH?.(...apron)??gh(...apron))+.06;
    const soffit=base+8.45,story=4.28,fascia=soffit+2*story,top=fascia+1.95;
    const recess=Math.max(...annex.map(q=>(front.a[0]-q[0])*front.n[0]+(front.a[1]-q[1])*front.n[1]));
    const galleryDepth=recess-.40;
    // Close the unsurveyed rear and the east join. The dark return and the parking front
    // below are built independently, leaving full-depth openings between the piers.
    walls(F,annex,{Y0:base,FH:(top-base)/4,BAY:3.55,f0:()=>-1,f1:4,kind:1,seed:.331,
      tile:(edge,md,f)=>edge.n[1]>.85||edge.n[0]<-.85||edge.n[1]<-.85&&f>=0&&f<2?-1:f<0?TL.BASE:TL.DGREY});
    roof(Tm,annex,top+.04,TR.ROOF,.88);
    // The west end and the band above both floors have large, dark reflective sheets.
    // Each joint is visible from the short side, including the turn around the corner.
    function mirrorWall(e,from,to,lo,hi){
      const w=to-from,nx=Math.ceil(w/2.4),ny=Math.ceil((hi-lo)/1.40);
      box(Tm,along(e,(from+to)/(2*e.L),.00),lo,w,hi-lo,.12,e.ry,TR.DARK,.59);
      for(let i=0;i<nx;i++)for(let f=0;f<ny;f++){
        const h=(hi-lo)/ny,x=from+(i+.5)*w/nx;
        const shade=.71+.13*(.5+.5*Math.sin(i*.91+f*.43))+.13*f/ny;
        // The mirrored panels show a cool sky at the crown and a dark ground
        // reflection lower down. The backing remains visible in the narrow joints.
        const pane=(u,v)=>{
          const dx=(u-.5)*(w/nx-.028),q=along(e,(x+dx)/e.L,.098);
          const uv=tileUV(TL.GDARK,.40+u*.10,.08+.72*(f+v)/ny);
          return [q[0],lo+f*h+.014+v*(h-.029),q[1],e.n[0],0,e.n[1],...uv,shade*.94];
        };
        quad(F,pane(0,0),pane(1,0),pane(1,1),pane(0,1));
      }
    }
    mirrorWall(front,clearEnd,length,base-.48,top);
    if(west)mirrorWall(west,0,west.L,base-.48,top);
    mirrorWall(front,0,clearEnd,fascia,top);
    const backing={...front,a:at(0,-galleryDepth),c:at(length,-galleryDepth)};
    // From the low southern camera, the glazed rear gallery is visible above
    // the beam. Below that beam the parking area opens through to the north.
    const lowerBeam=base+3.67;
    rect(clearEnd/2,-galleryDepth,lowerBeam,clearEnd,.50,.56,TR.W,.82);
    for(let i=0;i<spans;i++){
      workshopBay(F,Tm,backing,i*span,(i+1)*span,lowerBeam+.50,soffit-.16,TL.GREY,{
        left:.06,right:span-.06,bottom:.08,top:soffit-lowerBeam-.78,depth:.14,
        frame:.058,verticals:[.20,.40,.60,.80],horizontals:[.76],metal:TR.SILVER,glassTile:TL.GDARK
      });
    }
    rect(clearEnd/2,-galleryDepth/2,soffit-.33,clearEnd,.34,galleryDepth+.24,TR.W,.89);
    rect(clearEnd/2,-galleryDepth/2,base-.15,clearEnd,.16,galleryDepth+.04,TR.ROOF,.89);
    const insetFront={...front,a:at(0,-.22),c:at(length,-.22)};
    for(let k=0;k<spans;k++){
      const start=k*span,end=start+span;
      for(let f=0;f<2;f++){
        const floor=soffit+story*f;
        workshopBay(F,Tm,insetFront,start,end,floor,floor+story,TL.BRICK,{
          left:.035,right:span-.035,bottom:1.26,top:story-.49,depth:.21,
          frame:.063,frameDepth:.105,verticals:[.20,.40,.60,.80],horizontals:[.68],
          metal:TR.SILVER,glassTile:TL.GTEAL,sillProjection:.085
        });
        rect(start+span/2,.075,floor-.03,span,.40,.48,TR.W);
        rect(start+span/2,-.19,floor+story-.49,span,.48,.16,TR.W,.87);
      }
      // The first bay beside the dark end encloses the glazed pedestrian entry.
      // The three bays towards the eastern block remain open for parking.
      if(k<spans-1){
        for(const shift of [.22,.78])rect(start+shift*span,-2.09,base+.014,.075,.014,4.02,TR.W,.87);
        rect(start+span/2,-3.01,base+.045,1.36,.12,.18,TR.DARK);
      }
    }
    for(let i=0;i<=spans;i++){
      rect(i*span,.06,base-.22,.54,fascia-base+.22,.76,TR.W);
      if(i<spans)rect(i*span,-galleryDepth+.33,base-.03,.42,soffit-base,.45,TR.W,.85);
    }
    const portal=(spans-.5)*span,doorWidth=span-.60;
    const lobby={...front,a:at(0,-.79),c:at(length,-.79)};
    workshopBay(F,Tm,lobby,clearEnd-span+.28,clearEnd-.28,base,base+3.80,TL.WHITE,{
      left:.05,right:doorWidth+.01,bottom:.025,top:3.68,depth:.12,frame:.075,
      frameDepth:.075,verticals:[.22,.5,.78],horizontals:[.71],metal:TR.SILVER,glassTile:TL.GTEAL
    });
    cladding(F,lobby,(clearEnd-span+.27)/length,(clearEnd-.27)/length,base+4.51,soffit-.22,TL.GDARK);
    rect(portal,-.38,base+3.74,span-.42,.79,1.04,TR.W);
    window.CampusInscriptions?.place(Tm,"33-link",at(portal,.16),front.n,base+3.78,span-.56,.72);
    const cars=[.48*span,2.49*span].map(u=>{
      const [x,z]=at(u,-2.16);
      return {x,z,y:base+.04,ry:Math.atan2(front.n[0],front.n[1])};
    });
    I.top=Math.max(I.YT+I.par,top+.04);
    return CampusCars.placeSteps(G.scene,cars,!MOBILE,175);
  },
  // 글로벌공학교육센터 운영 안내서 표지의 38동 유리 코너와 5층 도면.
  // https://snu38.snu.ac.kr/img/brochure.pdf
  conferenceGlass(b,S,F,Tm,I){
    const glassBase=I.Y0+I.FH;
    for(const edge of facadeEdges(I.P)){
      const bays=Math.max(1,Math.round(edge.L/4));
      for(let k=0;k<bays;k++){
        const major=k%2===0;
        box(Tm,along(edge,k/bays,0.13),glassBase,major?0.24:0.09,I.YT-glassBase,
            major?0.28:0.16,edge.ry,TR.SILVER,major?1.05:.80);
      }
      for(let level=1;level<S.fl;level++){
        const y=I.Y0+level*I.FH;
        box(Tm,along(edge,0.5,0.10),y,edge.L,0.12,0.17,edge.ry,TR.SILVER,1.0);
        box(Tm,along(edge,0.5,0.05),y+0.92,edge.L,0.06,0.09,edge.ry,TR.SILVER,0.85);
      }
    }
  },

  // 43동과 43-2동 정면 비교사진. 대학원 2026 전기 설명회 자료 14, 18쪽과 녹색건축 본인증.
  // https://gsds.snu.ac.kr/about/location/
  // https://www.koreagbc.org/board/?_0000_method=view&ncode=a009&num=31860&page=5
  dataScience(b,S,F,Tm,I){
    const west=I.LG, bottom=I.Y0, middle=bottom+2.60*I.FH;
    for(const edge of facadeEdges(I.P)){
      if(edge.a===west.a)continue;
      if(edge.n[1]<-.85&&edge.L>12){
        // 북쪽 면(로드뷰 1212805249, 2026-07): 두 층 높이의 짙은 회색 금속판과 그 위쪽의 낮은 띠창, 위 세 층은 점판암빛 벽돌에 좁은 세로 창 다섯 줄
        const L=edge.L,far=edge.a[0]>edge.c[0],s=v=>far?v:L-v,g=Math.min(gh(...along(edge,.1,.5)),gh(...along(edge,.9,.5))),deck=bottom+2*I.FH,top=I.YT;
        const [a,c]=[s(6.8),s(L-.3)].sort((p,q)=>p-q),slab={left:0,right:c-a,bottom:g+5.2-deck+2.9,top:g+6.0-deck+2.9,depth:.14,frame:.06,verticals:[.2,.4,.6,.8],metal:TR.DARK,glassTile:TL.GDARK};
        cladding(F,edge,0,1,bottom-1.2,deck-2.9,TL.GPANEL,0,.27);cladding(F,edge,0,a/L,deck-2.9,deck,TL.GPANEL,0,.27);cladding(F,edge,c/L,1,deck-2.9,deck,TL.GPANEL,0,.27);
        workshopBay(F,Tm,edge,a,c,deck-2.9,deck,TL.GPANEL,slab,.27);
        const strips=[1.8,5.8,8.9,12.3,13.8].map(s).sort((p,q)=>p-q),cuts=[0,...strips.slice(1).map((v,i)=>(v+strips[i])/2),L];
        for(let i=0;i<strips.length;i++)for(let f=0;f<3;f++){
          const y=deck+f*(top-deck)/3,h=(top-deck)/3,m=strips[i]-cuts[i];
          workshopBay(F,Tm,edge,cuts[i],cuts[i+1],y,y+h,TL.DBRICK,{left:m-.44,right:m+.44,bottom:.1,top:h-.42,depth:.17,frame:.06,verticals:[],horizontals:[.3],metal:TR.SILVER,glassTile:TL.GDARK},.80);
        }
        box(Tm,along(edge,.5,.03),deck-.05,L,.1,.08,edge.ry,TR.DARK);
        continue;
      }
      if(dataScienceLobby(edge)){
        const wall={...edge,a:along(edge,0,.46),c:along(edge,1,.46)};
        const w=edge.L,drop=I.FH;
        // The continuous middle window turns the projecting corner above the glass lobby.
        workshopBay(F,Tm,wall,0,w,bottom+drop,bottom+3*drop,TL.DGREY,{
          left:.45,right:w-.38,bottom:1.38,top:2*drop-1.12,depth:.24,frame:.09,
          verticals:Array.from({length:Math.max(1,Math.floor(w/2))-1},(_,j)=>(j+1)/Math.floor(w/2)),metal:TR.DARK,glassTile:TL.GDARK},.70);
        for(const t of [0,1])box(Tm,along(edge,t,.18),bottom+drop,.35,2*drop,.57,edge.ry,TR.ROOF,.76);
        const lobby={...edge,a:along(edge,0,-.55),c:along(edge,1,-.55)};
        const n=Math.ceil(w/2.75);
        for(let k=0;k<n;k++)workshopBay(F,Tm,lobby,k*w/n,(k+1)*w/n,bottom,bottom+drop,TL.DGREY,{
          left:.06,right:w/n-.06,bottom:.12,top:drop-.12,depth:.09,frame:.06,verticals:[],horizontals:[.68],metal:TR.SILVER,glassTile:TL.GDARK});
        box(Tm,along(edge,.5,-.04),bottom+drop-.18,w,.20,1.05,edge.ry,TR.ROOF,.66);
        const nUpper=Math.max(1,Math.round(w/3.05));
        for(let k=0;k<nUpper;k++)cladding(F,edge,k/nUpper,(k+.62)/nUpper,bottom+3*drop,I.YT,TL.DBRICK);
        continue;
      }
      if(dataSciencePanelFace(edge)){
        dataSciencePanels(F,Tm,edge,bottom,I.YT);
        continue;
      }
      if(edge.L<4){
        cladding(F,edge,0,1,bottom+I.FH,I.YT,TL.DBRICK);
        continue;
      }
      const bays=Math.max(1,Math.round(edge.L/3.05));
      for(let i=0;i<bays;i++){
        cladding(F,edge,i/bays,(i+0.62)/bays,middle,I.YT,TL.DBRICK);
      }
      cladding(F,edge,0.10,0.88,bottom+I.FH,bottom+1.55*I.FH,TL.GREY);
    }
    // 회색 ㄷ자 판 사이로 한 층 반 높이의 큰 창이 보인다.
    cladding(F,west,0.19,1,bottom+0.94*I.FH,bottom+1.21*I.FH,TL.GREY);
    cladding(F,west,0.19,1,bottom+2.1*I.FH,middle,TL.GREY);
    cladding(F,west,0.19,0.45,bottom+1.21*I.FH,bottom+2.1*I.FH,TL.GREY);
    for(const span of [[0,.16],[.20,.275],[.31,.365],[.635,.69],[.725,.79],[.825,.895],[.94,1]]){
      cladding(F,west,...span,middle,I.YT,TL.DBRICK);
    }
    for(const t of [.417,.472,.528,.583]){
      box(Tm,along(west,t,.10),middle,.09,I.YT-middle,.09,west.ry,TR.DARK);
    }
    box(Tm,along(west,0.497,0.22),middle,west.L*0.27,0.13,0.68,west.ry,TR.DARK);
    for(let row=0;row<3;row++){
      box(Tm,along(west,0.497,0.44),middle+0.32*(row+1),west.L*0.27,0.05,0.05,west.ry,TR.SILVER);
    }
  },
  // 43-1동은 설계자의 동·서 입면도와 준공 사진을 따른다.
  // https://m.ancbook.com/contents/anc/2003/11/2003110301287.htm
  // https://www.aurum.re.kr/Bits/BuildingDoc.aspx?num=162
  multimedia(b,S,F,Tm,I){
    const west=I.LG, raised=I.Y0+2*I.FH;
    // 길 쪽 1층은 원기둥 뒤로 물러난 유리 로비다(카카오 로드뷰 1213022546). 바닥 층은 길 높이로 고른다.
    const open=multimediaOpenFloor(I.P,I.Y0,I.FH),lobbyTop=I.Y0+(open+1)*I.FH;
    {const inner=offsetPoly(I.P,-2.4);
      walls(F,inner,{Y0:I.Y0,FH:I.FH,BAY:3.2,f0:()=>open,f1:open+1,kind:1,seed:.431,tile:()=>TL.STORE});
      for(const [i,edge] of facadeEdges(I.P).entries()){
        if(!multimediaRoadFace(edge))continue;
        const j=(i+1)%I.P.length,v=(p,u,w)=>[p[0],lobbyTop,p[1],0,-1,0,...trimUV(TR.W,u,w),.70];
        quad(Tm,v(edge.a,0,0),v(inner[i],0,1),v(inner[j],1,1),v(edge.c,1,0));
        box(Tm,along(edge,.5,.05),lobbyTop-.32,edge.L+.06,.40,.20,edge.ry,TR.SILVER,.96);
        const n=Math.max(1,Math.round(edge.L/5.6));
        for(let k=0;k<n;k++){
          if(edge.L<3&&i%2)continue;
          const p=along(edge,(k+(edge.L<3?0:.5))/n,-.62),low=gh(...p)-.3;
          if(lobbyTop-low>.8)roundPier(Tm,p,low,lobbyTop-.02,.34);
        }
      }}
    for(const edge of facadeEdges(I.P)){
      if(edge.a===west.a)continue;
      if(edge.n[0]>0.45){
        const bays=Math.max(1,Math.round(edge.L/2.8));
        for(let k=0;k<bays;k++){
          box(Tm,along(edge,k/bays,0.10),lobbyTop,0.085,I.YT-lobbyTop,0.16,edge.ry,TR.SILVER,1.0);
        }
        // 층마다 옅은 녹회색 판 한 칸, 그 위에 가는 가로살로 나뉜 낮은 여닫이창 줄
        for(let fl=open+1;fl<=S.fl;fl++){
          const y=I.Y0+fl*I.FH,cap=fl===S.fl;
          box(Tm,along(edge,0.5,0.03),cap?y-.98:y+.08,edge.L,0.90,0.07,edge.ry,TR.W,[.50,.66,.62]);
          for(const h of cap?[-1.02]:[0,1.0,1.62])box(Tm,along(edge,0.5,0.08),y+h,edge.L,0.075,0.13,edge.ry,TR.SILVER,1.0);
        }
      }else{
        const front=edge.n[1]<-.7,base=front?lobbyTop-.25:raised;
        cladding(F,edge,0,1,base,I.YT,TL.GPANEL);
        // 북쪽 상자에는 옆으로 긴 들인 창 두 줄과 작은 네모창 몇 개
        if(front)for(let fl=open+1;fl<S.fl;fl++){
          const y=I.Y0+fl*I.FH;
          cladding(F,edge,0.22,0.72,y+.40*I.FH,y+.55*I.FH,TL.GDARK,0.16);
          box(Tm,along(edge,.47,.18),y+.55*I.FH,edge.L*.5,.10,.14,edge.ry,TR.DARK);
          for(const [u,h] of [[.14,.74],[.80,.66],[.86,.30]])cladding(F,edge,u-.022,u+.022,y+h*I.FH,y+(h+.13)*I.FH,TL.GDARK,0.16);
        }else cladding(F,edge,0.17,0.86,raised+0.66*I.FH,raised+0.81*I.FH,TL.GDARK,0.16);
      }
    }
    // 서면의 흰 강의실은 저층 유리 로비와 열주 위로 돌출되고 한쪽 아래에는 아연 외피가 걸린다.
    const front=along(west,0.5,0.36);
    box(Tm,front,raised-0.20,west.L,0.21,0.94,west.ry,TR.W);
    for(const span of [[0,.34],[.60,1]])cladding(F,west,...span,raised,I.YT,TL.WHITE,0.78);
    for(const y of [raised,I.YT-0.35]){
      cladding(F,west,.34,.60,y,y+0.35,TL.WHITE,0.78);
    }
    cladding(F,west,.065,.12,raised+0.97,I.YT-.84,TL.GDARK,.80);
    box(Tm,along(west,.088,.99),raised+1.24,west.L*.045,I.YT-raised-2.11,.50,west.ry,TR.W);
    cladding(F,west,.70,.97,raised+.24,raised+.90*I.FH,TL.GBLUE,.81);
    cladding(F,west,.70,.97,I.YT-1.13,I.YT-.74,TL.GDARK,.81);
    const zinc=along(west,.78,.48);
    fbox(F,zinc,I.Y0+.55*I.FH,west.L*.41,1.44*I.FH,1.25,west.ry,TL.SHED,1.44*I.FH,2.3);
    box(Tm,zinc,I.Y0+1.99*I.FH,west.L*.41,0.12,1.25,west.ry,TR.SILVER,0.82);
    for(const t of [.06,.18,.30,.42,.54]){
      const pos=along(west,t,0.30);
      box(Tm,pos,I.Y0+I.FH,0.40,I.FH-0.19,0.40,west.ry,TR.SILVER);
    }
  },
  // 도로뷰 1213022535·1213022533: 북쪽 주차면에 두 줄의 콘크리트 격자,
  // 남쪽에는 창 하나가 뚫린 돌출 금속 외벽과 그 아래의 열린 기둥이 이어진다.
  navalEngineering(b,S,F,Tm,I){
    // 4층 사무실 417호와 광장 전경의 층선을 기준으로 한 추정이다.
    const edges=facadeEdges(I.P),east=edges.find(e=>e.n[0]>.9&&e.L>16),west=edges.find(e=>e.n[0]<-.9&&e.L>16);
    const strip=(e,a,c,offset)=>({...e,a:along(e,a,offset),c:along(e,c,offset),L:(c-a)*e.L});
    const ledge=I.YT-2*I.FH+1.42,upperFH=(I.YT-ledge)/2,bays=8;
    // 학과 준공사진과 광장 전경에 보이는 서쪽 격자도 주차면의 두 창열과 같은 높이에 선다.
    const frameElevation=(e)=>{
      const w=e.L/bays,wall=strip(e,0,1,-.56);
      for(let row=0;row<2;row++)for(let k=0;k<bays;k++){
        const y=ledge+row*upperFH;
        workshopBay(F,Tm,wall,k*w,(k+1)*w,y,y+upperFH,TL.GREY,
          {left:.30*w,right:.84*w,bottom:.27*upperFH,top:.73*upperFH,depth:.24,frame:.10,
           frameDepth:.09,verticals:[.38],metal:TR.DARK,glassTile:TL.GDARK},[.37,.41,.46]);
      }
      for(let row=0;row<=2;row++){
        box(Tm,along(e,.5,row?-.01:-.36),ledge+row*upperFH-.13,e.L,.28,row?1.58:2.30,e.ry,TR.W,.88);
      }
      for(let k=0;k<=bays;k++)box(Tm,along(e,k/bays,-.005),ledge,.29,I.YT-ledge,1.58,e.ry,TR.W,.88);
    };
    if(west){
      frameElevation(strip(west,.23,1,0));
      const end=strip(west,0,.23,0),w=end.L;
      for(let row=0;row<2;row++){
        const y=ledge+row*upperFH;
        workshopBay(F,Tm,end,0,w,y,y+upperFH,TL.GREY,
          {left:.42*w,right:.48*w,bottom:1.45,top:2.15,depth:.18,frame:.05,
           frameDepth:.06,verticals:[],metal:TR.DARK,glassTile:TL.GDARK});
      }
    }
    if(!east)return;
    // 북쪽 도로뷰 1213022540: 밝은 금속판의 아래 윤곽이 벽돌 기단 위로 비스듬히 올라간다.
    const north=edges.find(e=>e.n[1]<-.9&&e.L>16);
    if(north){
      cladding(F,north,0,1,I.Y0,I.YT,TL.BRICK,-.11);
      const sections=24,sill=t=>Math.max(ledge-2.95*(1-clamp((t-.27)/.36,0,1)),gh(...along(north,t,.12))+1.52);
      for(let i=4;i<sections;i++){
        const x0=i/sections,x1=(i+1)/sections;
        const vertex=(t,y,u,v)=>{
          const [x,z]=along(north,t,.02);
          return [x,y,z,north.n[0],0,north.n[1],...tileUV(TL.WHITE,u,v),.92];
        };
        quad(F,vertex(x0,sill(x0),.04,0),vertex(x1,sill(x1),.34,0),
          vertex(x1,I.YT,.34,1),vertex(x0,I.YT,.04,1));
      }
      const ribs=Math.floor(north.L/.34);
      for(let k=Math.ceil(ribs*4/sections);k<ribs;k++){
        const t=k/ribs,lo=sill(t);
        if((t>.462&&t<.493)||(t>.552&&t<.584))continue;
        box(Tm,along(north,t,.039),lo,.040,I.YT-lo,.054,north.ry,TR.W,.78);
      }
      for(const t of [.29,.51,.77]){
        const base=Math.min(sill(t)-.44,gh(...along(north,t,.65))+.59);
        box(Tm,along(north,t,-.058),base,1.21,.29,.17,north.ry,TR.DARK,.72);
      }
      const head=strip(north,0,4/sections,.018);
      cladding(F,head,0,1,I.Y0+.34,I.YT,TL.STAIRG,.016);
      for(const t of [.47,.56]){
        const slot=strip(north,t,t+.014,.024);
        cladding(F,slot,0,1,ledge+.16,ledge+2.03,TL.GDARK,.008);
      }
    }
    const south=.77,main=strip(east,0,south,0),back=strip(east,0,south,-1.32),w=main.L/bays;
    frameElevation(main);
    // 뒤로 물러난 벽돌 기단과 북쪽의 낮은 창.
    for(let k=0;k<bays;k++){
      const slit=k<6?{left:w*.14,right:w*.83,bottom:ledge-I.Y0-1.56,top:ledge-I.Y0-.77,
        depth:.14,frame:.045,frameDepth:.06,verticals:[.5],metal:TR.DARK,glassTile:TL.GDARK}:null;
      workshopBay(F,Tm,back,k*w,(k+1)*w,I.Y0,ledge,TL.DBRICK,slit,[.62,.45,.39]);// 거의 검게 보이는 짙은 갈색 벽돌
    }
    // 남쪽 날개 아래에는 주차로의 높은 쪽 끝에서도 보이는 열린 기둥과 천장이 있다.
    const annex=strip(east,south,1,0),recess=strip(east,south,1,-3.15);
    const soffit=Math.max(ledge,gh(...along(annex,1,.3))+2.52);
    workshopBay(F,Tm,recess,0,recess.L,I.Y0,soffit,TL.GDARK,null,.68);
    workshopBay(F,Tm,annex,0,annex.L,soffit,I.YT,TL.SHED,
      {left:annex.L*.46,right:annex.L*.67,bottom:1.85,top:3.85,depth:.32,frame:.10,
       frameDepth:.08,verticals:[],metal:TR.DARK,glassTile:TL.GDARK},.39);
    box(Tm,along(annex,.5,-1.55),soffit-.22,annex.L,.25,3.37,east.ry,TR.ROOF,.72);
    for(const t of [.07,.91]){
      const p=along(annex,t,-.65),y=gh(...p)-.25;
      box(Tm,p,y,.59,soffit-y,.59,east.ry,TR.W,.86);
    }
    // 남단 측면의 긴 창이 어두운 금속 돌출부를 돌아간다(도로뷰 1213022533).
    const end=edges.find(e=>e.n[1]>.9&&e.L>16);
    if(end){
      const w=end.L,returnDepth=3.15/w;
      cladding(F,end,returnDepth,1,I.Y0,soffit,TL.GDARK,-.08);
      workshopBay(F,Tm,end,0,w,soffit,I.YT,TL.SHED,
        {left:w*.08,right:w*.93,bottom:1.73,top:3.81,depth:.30,frame:.09,
         frameDepth:.08,verticals:[.14,.29,.43,.57,.71,.86],metal:TR.DARK,glassTile:TL.GDARK},.42);
    }
    for(const [t,depth,top] of [[0,1.32,ledge],[south,3.15,soffit]]){
      box(Tm,along(east,t,-depth/2),I.Y0,.15,top-I.Y0,depth,east.ry,TR.ROOF,.66);
    }
  },
  // 41, 47동: 흰 계단탑
  stairbox(b,S,F,Tm,I){let sh=null;for(let i=0;i<I.P.length;i++){const a=I.P[i],c=I.P[(i+1)%I.P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L>4&&(!sh||L<sh.L))sh={a,c,L,n:outN(a,c,I.P)};}
    const m=[sh.a[0]+(sh.c[0]-sh.a[0])*0.75+sh.n[0]*2.4,sh.a[1]+(sh.c[1]-sh.a[1])*0.75+sh.n[1]*2.4];const ry=Math.atan2(sh.c[1]-sh.a[1],sh.c[0]-sh.a[0]);
    const yb=Math.min(gh(m[0],m[1])-0.4,I.Y0);const nf=Math.ceil((I.YT+1.2-yb)/I.FH);fbox(F,m,yb,4.4,nf*I.FH,4.8,ry,TL.WHITE,I.FH,4.4);box(Tm,m,yb+nf*I.FH,4.8,0.35,5.2,ry,TR.W,1);I.top=yb+nf*I.FH+0.35;},
  // 45동(천문대 건물, 베이지 노출 콘크리트): 들인 입구, 두꺼운 캐노피, 계단
  entry45(b,S,F,Tm,I){
    const e=facadeEdges(I.P).filter(e=>e.n[1]<-.9).sort((a,b)=>b.L-a.L)[0];
    if(!e)return;
    const y=gh(...along(e,.54,2.7))+.69,w=5.0;
    box(Tm,along(e,.54,.9),y+2.89,w+.61,.44,2.30,e.ry,TR.ROOF,.9);
    for(const side of [-1,1])box(Tm,along(e,.54+side*w*.48/e.L,.20),y,.38,2.88,.75,e.ry,TR.SILVER);
    box(Tm,along(e,.54,.06),y,w-.56,2.82,.19,e.ry,TR.TEAL,.72);
    for(let k=0;k<5;k++)box(Tm,along(e,.54,1.94+k*.34),y-.16*(k+1),w+.05*k,.18,.36,e.ry,TR.SILVER);
  },
  // 135동 입구의 흰 차양과 계단
  canopy135(b,S,F,Tm,I){
    // The road view shows a glazed stair slot on the short downhill brick end.
    const e=facadeEdges(I.P).filter(e=>e.L>8).sort((a,b)=>b.n[1]-a.n[1])[0];
    const g=along(e,.48,.42),w=Math.min(4.1,e.L*.38);
    fbox(F,g,I.Y0,w,I.YT-I.Y0+I.FH*.46,1.3,e.ry,TL.GTEAL,(I.YT-I.Y0+I.FH*.46)/S.fl,2.1);
    for(const x of [-1,1])box(Tm,along(e,.48+x*w/(2*e.L),1.02),I.Y0,.16,I.YT-I.Y0+I.FH*.5,.19,e.ry,TR.SILVER);
    for(let f=0;f<S.fl;f++){
      const level=I.Y0+(f+.66)*I.FH;
      box(Tm,along(e,.48,1.13),level,w,.115,.19,e.ry,TR.SILVER);
    }
    box(Tm,along(e,.48,.48),I.YT+I.FH*.46,w+.25,.26,1.52,e.ry,TR.SILVER);
    const L=I.LG,n=L.n;const m=[L.a[0]+(L.c[0]-L.a[0])*0.62+n[0]*1.6,L.a[1]+(L.c[1]-L.a[1])*0.62+n[1]*1.6];box(Tm,m,I.Y0+2.6,4.2,0.35,3.2,L.ry,TR.W,1);
    for(const s of [-1.8,1.8]){const p=[m[0]+Math.cos(L.ry)*s+n[0]*1.2,m[1]+Math.sin(L.ry)*s+n[1]*1.2];box(Tm,p,I.Y0-0.4,0.3,3.0,0.3,L.ry,TR.W,0.95);}
    for(let k=0;k<4;k++){const p=[m[0]+n[0]*(1.6+k*0.33),m[1]+n[1]*(1.6+k*0.33)];box(Tm,p,I.Y0-0.16*(k+1),4.4,0.16,0.35,L.ry,TR.W,0.88);}},
  // 제2파워플랜트(발전, 열 공급 설비, 추정): 옥상 굴뚝 둘과 냉각탑 상자
  stack(b,S,F,Tm,I){const c=inside(I.P,b.c,4);const u=[Math.cos(I.LG.ry),Math.sin(I.LG.ry)];
    for(const s of [-6,6]){const q=[c[0]+u[0]*s,c[1]+u[1]*s];box(Tm,q,I.YT+0.2,1.6,12,1.6,I.LG.ry,TR.SILVER,0.95);box(Tm,q,I.YT+12.2,1.9,0.5,1.9,I.LG.ry,TR.DARK,0.9);}
    const q=inside(I.P,[c[0]+u[1]*8,c[1]-u[0]*8],4);box(Tm,q,I.YT+0.2,6,3.2,5,I.LG.ry,TR.ROOF,0.85);box(Tm,q,I.YT+3.4,4.6,0.4,3.6,I.LG.ry,TR.DARK,0.8);I.top=I.YT+12.7;},
  // 311: 옥상 흰 처마 틀(사진의 루버 지붕 테)
  eaveframe(b,S,F,Tm,I){const L=I.LG,n=L.n;for(let k=0;k<12;k++){const t=0.05+k*0.08;if(t>0.95)break;const p=[L.a[0]+(L.c[0]-L.a[0])*t+n[0]*0.6,L.a[1]+(L.c[1]-L.a[1])*t+n[1]*0.6];box(Tm,p,I.YT+I.par,0.15,0.2,3.2,L.ry,TR.W,1);}
    const p0=[(L.a[0]+L.c[0])/2+n[0]*1.9,(L.a[1]+L.c[1])/2+n[1]*1.9];box(Tm,p0,I.YT+I.par+0.2,L.L*0.9,0.18,0.2,L.ry,TR.W,1);},
  external36(b,S,F,Tm,I){
    // The 2026 east approach shows the white exterior stair in front of the
    // otherwise closed brick end wall. Opposite flights share landings.
    const e=facadeEdges(I.P).filter(e=>e.L>9).reduce((a,e)=>e.n[0]>a.n[0]?e:a);
    const run=Math.min(8,e.L*.62),landing=e.L*.56,base=I.Y0;
    const point=(x,d)=>along(e,(landing+x)/e.L,d);
    for(let f=0;f<S.fl-1;f++){
      const side=f%2?1:-1,from=side*run/2,to=-from,y=base+f*I.FH,h=I.FH;
      const steps=Math.ceil(h/.19),step=run/steps;
      for(let j=0;j<steps;j++){
        const x=from+(to-from)*(j+.5)/steps;
        box(Tm,point(x,1.18),y+h*(j+1)/steps-.15,step+.02,.15,1.65,e.ry,TR.W,.93);
        if(j%3===0)box(Tm,point(x,2),y+h*(j+1)/steps,.048,.9,.048,e.ry,TR.SILVER);
      }
      const a=point(from,2),c=point(to,2);
      incline(Tm,a,y+.9,c,y+h+.9,.065,TR.W);
      incline(Tm,a,y-.05,c,y+h-.05,.18,TR.W);
      box(Tm,point(to,1.18),y+h-.23,2.35,.23,1.85,e.ry,TR.W);
    }
  },
  // 314: 짙은 회색 계단탑(번호 314), 건물보다 한 층 높게
  tower314(b,S,F,Tm,I){let sh=null;for(let i=0;i<I.P.length;i++){const a=I.P[i],c=I.P[(i+1)%I.P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L>8&&(!sh||L<sh.L))sh={a,c,L,n:outN(a,c,I.P)};}
    const m=[(sh.a[0]+sh.c[0])/2-sh.n[0]*3.5,(sh.a[1]+sh.c[1])/2-sh.n[1]*3.5];const ry=Math.atan2(sh.c[1]-sh.a[1],sh.c[0]-sh.a[0]);
    const yb=I.Y0+I.FMIN*I.FH;const nf=S.fl+1-I.FMIN;fbox(F,[m[0]+sh.n[0]*0.4,m[1]+sh.n[1]*0.4],yb,7.8,nf*I.FH,7.2,ry,TL.GREY,I.FH,3.9);
    // Rectangular openings between the overhead beams frame the lane-side entrance.
    const entry=facadeEdges(I.P).filter(e=>e.L>=10).sort((a,b)=>(b.n[1]+b.n[0]*.2)-(a.n[1]+a.n[0]*.2))[0];
    const width=Math.min(8.8,entry.L*.82),mid=along(entry,.5,2.4),canopy=I.Y0+I.FH*1.05;
    box(Tm,mid,canopy,width,.29,.25,entry.ry,TR.W);
    for(let i=0;i<6;i++){const q=along(entry,.5+((i/5)-.5)*width/entry.L,1.2);box(Tm,q,canopy,.20,.31,2.60,entry.ry,TR.W);}
    const top=yb+nf*I.FH;box(Tm,m,top,8.2,0.4,7.6,ry,TR.DARK,1);signQuad(Tm,S.si,[m[0]+sh.n[0]*4.05,m[1]+sh.n[1]*4.05],sh.n,top-1.5,2.4,1.0);I.top=top+0.4;}};

/* ───────── 붉은광장(33, 34, 36, 37동 사이) ───────── */
function plaza(Tm){const Q=[[-12,652],[29,645],[34,701],[-6,708]];const cell=2;let n=0;const others=(x,z)=>{const o=G.buildingAt&&G.buildingAt(x,z,0.4);return !!o;};
  for(let x=-14;x<36;x+=cell)for(let z=644;z<710;z+=cell){const xc=x+cell/2,zc=z+cell/2;if(!pip(xc,zc,Q)||isRoad(xc,zc)||others(xc,zc))continue;
    const C=[[x,z],[x+cell,z],[x+cell,z+cell],[x,z+cell]].map((p,i)=>{const t=trimUV(TR.PAVE,i===1||i===2?1:0,i>=2?1:0);return [p[0],gh(p[0],p[1])+0.07,p[1],0,1,0,t[0],t[1],1];});quad(Tm,C[0],C[1],C[2],C[3]);n++;}
  // 나무 칸(쇠 격자 덮개)과 둥근 콘크리트 벤치, 덮인 보행로(사진)
  let trees=0;for(let x=-6;x<30;x+=7)for(let z=656;z<700;z+=8){if(!pip(x,z,Q)||others(x,z)||isRoad(x,z))continue;const y=gh(x,z);box(Tm,[x,z],y+0.02,1.6,0.08,1.6,0,TR.DARK,0.8);trees++;}
  {const x=18,z=690;if(pip(x,z,Q)&&!others(x,z)){const y=gh(x,z);const N=20,R=3.2;for(let i=0;i<N;i++){const a=i/N*6.283,a2=(i+1)/N*6.283;const p=[x+Math.cos((a+a2)/2)*R,z+Math.sin((a+a2)/2)*R];box(Tm,p,y,R*0.33,0.45,0.5,(a+a2)/2+Math.PI/2,TR.W,0.95);}box(Tm,[x,z],y,3.4,0.25,3.4,0.4,TR.GRASS,0.9);}}
  {const a=[27.5,652],c=[31.5,697];const L=Math.hypot(c[0]-a[0],c[1]-a[1]),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);const nn=[(c[1]-a[1])/L,-(c[0]-a[0])/L];
    for(let k=0;k<=10;k++){const t=k/10;const p=[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];if(others(p[0],p[1]))continue;const y=gh(p[0],p[1]);box(Tm,p,y,0.14,3.1,0.14,ry,TR.SILVER,0.95);
      const q=[p[0]-nn[0]*2.6,p[1]-nn[1]*2.6];if(!others(q[0],q[1]))box(Tm,q,gh(q[0],q[1]),0.14,3.1,0.14,ry,TR.SILVER,0.95);}
    const m=[(a[0]+c[0])/2-nn[0]*1.3,(a[1]+c[1])/2-nn[1]*1.3];const y=gh(m[0],m[1]);box(Tm,m,y+3.1,L,0.12,3.4,ry,TR.SILVER,1);box(Tm,m,y+3.22,L,0.1,2.4,ry,TR.SILVER,0.92);}
  return {cells:n,grates:trees};}

/* ───────── 하유재(건축학과 학생들이 지은 정자): 공대폭포 남쪽 빈터 ───────── */
function pavilion(Tm){
  // 항공사진(2026-01-01)에서 공대폭포 남쪽 빈터에 보이는 4m 남짓한 네모 지붕 자리(추정). 예전 자리였던 36동과 39동 사이 비탈에는
  // 로드뷰 1213022423(2026-08)에 정자가 없고 관목과 나무뿐이다.
  const x=155.7,z=936,ry=0.08,W=3.0,D=2.8,H=2.5,y=Math.max(...[[-1.8,-1.7],[1.8,-1.7],[1.8,1.7],[-1.8,1.7]].map(q=>gh(x+q[0],z+q[1])))+.05;
  box(Tm,[x,z],y-1.2,W+0.8,1.5,D+0.8,ry,TR.W,0.75);// 장대석 기단
  box(Tm,[x,z],y+0.3,W+0.2,0.12,D+0.2,ry,TR.WOOD,0.9);// 마루
  const cs=Math.cos(ry),sn=Math.sin(ry);const at=(lx,lz)=>[x+lx*cs-lz*sn,z+lx*sn+lz*cs];
  for(const [lx,lz] of [[-W/2,-D/2],[W/2,-D/2],[W/2,D/2],[-W/2,D/2],[0,-D/2],[0,D/2]])box(Tm,at(lx,lz),y+0.3,0.24,H,0.24,ry,TR.RED,0.95);
  for(const lz of [-D/2,D/2])box(Tm,at(0,lz),y+0.3+H-0.3,W+0.3,0.3,0.22,ry,TR.RED,0.9);for(const lx of [-W/2,W/2])box(Tm,at(lx,0),y+0.3+H-0.3,0.22,0.3,D+0.3,ry,TR.RED,0.9);
  // 난간
  for(const lz of [-D/2,D/2])box(Tm,at(0.9,lz),y+0.75,W/2-0.1,0.08,0.08,ry,TR.RED,0.85);
  // 우진각 기와지붕: 처마 끝이 살짝 들린 네 면
  const yE=y+0.3+H+0.1,yR=yE+1.4,ow=W/2+.85,od=D/2+.85,rw=W/2-0.6;const lift=0.35;
  const Pp=(lx,ly,lz)=>{const q=at(lx,lz);return [q[0],ly,q[1]];};
  const face=(a,b2,c2,d2,nrm)=>{const V=(p,fu,fv)=>{const t=trimUV(TR.GIWA,fu,fv);return [p[0],p[1],p[2],nrm[0],nrm[1],nrm[2],t[0],t[1],0.95];};quad(Tm,V(a,0,0),V(b2,1,0),V(c2,1,1),V(d2,0,1));};
  const eA=Pp(-ow,yE+lift,-od),eB=Pp(ow,yE+lift,-od),eC=Pp(ow,yE+lift,od),eD=Pp(-ow,yE+lift,od),eM1=Pp(0,yE,-od),eM2=Pp(0,yE,od),rA=Pp(-rw,yR,0),rB=Pp(rw,yR,0);
  const nF=[-sn*0,0.8,0];const nrm=(lx,lz)=>{const l=Math.hypot(lx,lz,1);return [(lx*cs-lz*sn)/l*0.6,0.8,(lx*sn+lz*cs)/l*0.6];};
  face(eA,eM1,rB,rA,nrm(0,-1));face(eM1,eB,rB,rB,nrm(0,-1));face(eC,eM2,rA,rB,nrm(0,1));face(eM2,eD,rA,rA,nrm(0,1));
  face(eB,eC,rB,rB,nrm(1,0));face(eD,eA,rA,rA,nrm(-1,0));
  // 처마 밑면(나무)
  const V2=(p,fu,fv)=>{const t=trimUV(TR.WOOD,fu,fv);return [p[0],p[1]-0.02,p[2],0,-1,0,t[0],t[1],0.6];};quad(Tm,V2(eA,0,0),V2(eD,0,1),V2(eC,1,1),V2(eB,1,0));
  box(Tm,at(0,0),yR-0.1,rw*2+0.6,0.32,0.4,ry,TR.GIWA,0.9);// 용마루
  return {x:+x.toFixed(1),z:+z.toFixed(1)};}

/* ───────── 소유 ───────── */
const KEY=b=>{if(b.dong)return String(b.dong);if(b.name==="공과대학")return "30";if(b.name==="공대간이식당")return "30-2";if(b.name==="제2파워플랜트")return "PP2";return null;};
const BYID=new Map(SPEC.map(s=>[s.id,s]));
API.owns=b=>{const k=KEY(b);if(!k||!BYID.has(k))return false;const s=BYID.get(k);if(s.name&&b.dong&&String(b.dong)!==s.id)return false;
  if(!b.dong&&s.name&&b.name!==s.name)return false;
  // These four have their own individual natural-science meshes. Keep the
  // engineering equivalents when the natural-science renderer is switched off.
  if(["45","47","48","48-1"].includes(k)&&window.ZoneNatsci?.owns(k))return false;
  return true;};

/* ───────── 짓기 ───────── */
function runSlices(name,iterator,distance){
  let waiting=false;
  function step(deadline){
    if(waiting)return false;
    try{
      do{
        const part=iterator.next();
        if(part.done)return true;
        // An unpublished replacement may wait for its shaders. Resume in the
        // build queue when ready, leaving the original district visible meanwhile.
        if(part.value&&deadline!==Infinity){
          waiting=true;
          if(part.value(()=>{waiting=false;}))return false;
          waiting=false;
        }
      }while(performance.now()<deadline);
    }catch(e){API.error=String(e);console.warn("[ZoneEng]",name,e);return true;}
    return false;
  }
  if(window.BuildQueue?.slices){BuildQueue.slices(name,step,distance);return;}
  function next(){if(!step(performance.now()+3))requestAnimationFrame(next);}
  requestAnimationFrame(next);
}
function cameraDistance(b){
  const [x0,z0,x1,z1]=b.bb,{x,z}=G.camera.position;
  return Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));
}
function* build(finishes){
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  if(window.LowerEngineeringExteriors)Object.assign(XTRA,LowerEngineeringExteriors({stairWall35,TR,TL,facadeEdges,along,workshopBay,cladding,box,fbox,incline,signQuad,panelTilt,gh,roof,eaveRing,trimPlan,quad,tri,trimUV,tileUV,chemicalInstituteEntry}));
  const SW=MOBILE?512:2048,fa=yield* facadeAtlas(SW);
  const trimT=trimAtlas(MOBILE?256:1024,finishes);
  yield;
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const MF=new T.MeshStandardMaterial({color:"#ffffff",map:fa.map,roughness:1,metalness:1,roughnessMap:fa.rmt,metalnessMap:fa.rmt,vertexColors:true,emissive:0xffffff,emissiveMap:fa.emi,emissiveIntensity:0,envMapIntensity:0.85});
  if(env())MF.envMap=env();
  // 칸마다 다른 씨앗: 정점 속성 blit → vBLit(NightLights 가 읽음)
  MF.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute float blit;varying float vBLit;").replace("#include <begin_vertex>","#include <begin_vertex>\nvBLit=blit;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying float vBLit;");};
  MF.customProgramCacheKey=()=>"zeng1";
  const NL=window.NightLights&&!NightLights.off;if(NL){try{NightLights.patch(MF,{kind:"lab",cells:[8,4],base:1});}catch(e){}}
  const MT=new T.MeshLambertMaterial({color:"#ffffff",map:trimT,alphaTest:.22,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  if(window.WallWear){
    const K=WallWear.K,cls=[],finish=[];
    const put=(list,kind,ids)=>{for(const id of ids)list[id]=kind;};
    put(cls,K.BRICK,[TL.OR,TL.BR,TL.BRICKW,TL.BRICK]);put(cls,K.BRICKTONE,[TL.ROLL]);put(cls,K.GREYBRICK,[TL.DBRICK,TL.DGREY]);
    put(cls,K.CONC,[TL.GY,TL.BEIGE,TL.BEIGEP,TL.BASE,TL.CB312]);put(cls,K.STONE,[TL.TILEV]);
    put(cls,K.METAL,[TL.GREYR,TL.WHITER,TL.GREY,TL.GREENR,TL.CHAMP,TL.YELLOW,TL.SHED,TL.GPANEL,TL.WPANEL]);
    put(cls,K.PAINT,[TL.WHITE,TL.SLOT,TL.LOUV,TL.BAND]);
    WallWear.patch(MF,{name:"eng",cells:[8,4],size:[3.6,3.8],inset:[.004,.004],cls});
    put(finish,WallWear.part(K.PAINT),[TR.W,TR.TEAL]);put(finish,WallWear.part(K.STONE),[TR.RUBBLE]);put(finish,K.METAL,[TR.DARK,TR.SILVER]);
    WallWear.patch(MT,{name:"eng-trim",cells:[4,4],size:[1,1],inset:[.01,.01],cls:finish});
  }
  window.Render?.prepareProbeGlazing?.(MF);
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){MF.envMap=em;MF.needsUpdate=true;}});
  const HIDE=new T.MeshBasicMaterial({visible:false});
  const CL=[0,1,2].map(()=>({F:Acc(),Tm:Acc(),members:[]}));
  const per={};
  for(const C of CL)C.F.flat=Acc();
  const bodies=G.B.filter(b=>API.owns(b)).sort((a,b)=>cameraDistance(a)-cameraDistance(b));
  for(const b of bodies){
    const S=BYID.get(KEY(b)),C=CL[S.cl],{F,Tm}=C;
    const offsets=()=>[F.indices.length,F.flat.indices.length,Tm.indices.length];
    const start=offsets(),panes=[],accs=[F,F.flat,Tm],vertices=accs.map(a=>a.l.length);
    F.panes=Tm.panes=panes;Tm.inscriptions=[];
    try{
      const result=yield* buildOne(b,S,F,Tm);
      if(result){per[S.id]=result;C.members.push({b,panes,start,end:offsets(),inscriptions:Tm.inscriptions});}
    }catch(error){
      // Keep this building's original visible shell, and discard its unfinished batch.
      for(const [j,a] of accs.entries())rewind(a,vertices[j],start[j]);
      per[S.id]={err:String(error)};console.warn("[ZoneEng]",S.id,error);
    }
    F.panes=Tm.panes=null;yield;
  }
  // Preserve the plaza and terrain-dependent walk surfaces irrespective of detail range.
  API.stats.plaza=plaza(CL[0].Tm);yield;
  API.stats.hayu=pavilion(CL[0].Tm);yield;
  // 36동과 39동 사이 큰길의 남쪽 느티나무 줄(카카오 로드뷰 1213022423). 길과 건물 사이가 3m 라 단장 엔진이 심지 못한다.
  if(window.NatureKit?.plantTrees)for(const mesh of NatureKit.plantTrees([[17,8.6],[28,9.4],[39,8.8],[50,9.6],[60.5,8.4]].map(([x,h])=>{
    const z=752.9-.1127*(x-4);return {sp:"zelkova",x,y:gh(x,z)-.12,z,h,w:5.6};}),{name:"zone-eng-street"})){G.scene.add(mesh);window.DistVis?.add(mesh,{x:39,z:749,far:MOBILE?480:740});}
  const meshes=[],levels=[],range=MOBILE?75:125;
  for(const [i,C] of CL.entries()){
    if(!C.members.length)continue;
    const {F,Tm}=C,faces=F.indices.length,flat=F.flat.indices.length;
    const geo=yield* packGeometry([[F,0],[F.flat,0],[Tm,1]]);
    const select=districtWindows(geo,C,faces,flat);
    const m=new T.Mesh(geo,[MF,MT]);m.name="zone-eng-"+CLN[i];m.castShadow=m.receiveShadow=true;
    m.userData.zeng=CLN[i];m.userData.__pfDone=1;
    if(!meshes.length){
      // All three districts share these two materials and the same vertex layout.
      yield resume=>window.Render?.prepareDetail?.(m,{keepVisible:true,onReady:resume});
    }
    for(const q of C.members){
      const b=q.b;b.mesh.material=HIDE;b.mesh.castShadow=b.mesh.receiveShadow=false;
      q.hidden=!!b.collapsed||!b.mesh.visible;q.near=false;
      per[KEY(b)].nearDetail=false;
      if(q.inscriptions.length){window.CampusInscriptions.mount(m,q);q.sign=m.children.at(-1);q.sign.visible=!q.hidden;}
    }
    if(C.members.some(q=>q.hidden))select();
    G.scene.add(m);meshes[i]=m;
    levels.push({i,m,members:C.members,select});
    API.stats["farTris_"+i]=geo.index.count/3;
    API.stats["tris_"+i]=geo.index.count/3;
    // Members retain their compact pane records. Drop the temporary host arrays.
    C.F=C.Tm=null;yield;
  }
  // This same dong has a standalone fallback in the natural-science zone. Claim
  // it after the engineering geometry exists, regardless of road callback order.
  if(per["46"]?.domes&&window.ZoneNatsci?.list)ZoneNatsci.list=ZoneNatsci.list.filter(id=>id!=="46");
  API.stats.per=per;API.stats.tex=SW;API.stats.nl=!!NL;
  function refresh(lod){
    lod.select();
    let visible=0,triangles=lod.m.geometry.groups.reduce((sum,g)=>sum+g.count/3,0);
    for(const q of lod.members)if(q.detail){
      q.detail.visible=q.near&&!q.hidden;
      if(q.detail.visible){visible++;triangles+=q.detail.geometry.index.count/3;}
    }
    API.stats["nearBuildings_"+lod.i]=visible;
    API.stats["tris_"+lod.i]=triangles;
  }
  function* makeDetail(lod,q,job){
    const F=Acc(true),Tm=Acc(true);
    for(let i=0;i<q.panes.length;i++){
      if(q.job!==job)return;
      const cell=q.panes[i];
      if(cell.bar)box(Tm,...cell.bar);
      else if(cell.workshop)workshopPane(F,Tm,...cell.workshop);
      else sculptEngineeringCell(F,Tm,cell);
      if(i%4===3)yield;
    }
    const packing=packGeometry([[F,0],[Tm,1]]);let item;
    do{
      if(q.job!==job)return;
      item=packing.next();
      if(!item.done)yield;
    }while(!item.done);
    const detail=new T.Mesh(item.value,[MF,MT]);
    detail.name="zone-eng-detail-"+KEY(q.b);detail.castShadow=detail.receiveShadow=true;detail.userData.__pfDone=1;
    lod.m.add(detail);q.job=null;q.detail=detail;
    q.near=cameraDistance(q.b)<range&&!q.b.collapsed&&q.b.mesh.visible;
    per[KEY(q.b)].nearDetail=q.near;refresh(lod);
  }
  const tick=()=>{const k=nightK(G);MF.emissiveIntensity=k*(NL?1.15:0.55);
    for(const lod of levels){
      let changed=false;
      for(const q of lod.members){
        const d=cameraDistance(q.b),hidden=!!q.b.collapsed||!q.b.mesh.visible;
        const wantsDetail=!hidden&&lod.m.visible&&d<range;
        if(wantsDetail&&q.panes.length&&!q.detail&&!q.job){
          const job={};q.job=job;
          runSlices("ZoneEng/detail/"+KEY(q.b),makeDetail(lod,q,job),()=>q.job===job?cameraDistance(q.b):0);
        }
        if(!wantsDetail&&q.job)q.job=null;
        const near=wantsDetail&&(!q.panes.length||!!q.detail);
        if(near!==q.near||hidden!==q.hidden){
          q.near=near;q.hidden=hidden;per[KEY(q.b)].nearDetail=near;
          if(q.sign)q.sign.visible=!hidden;
          changed=true;
        }
        if(q.detail&&d>range*1.75){
          lod.m.remove(q.detail);q.detail.geometry.dispose();q.detail=null;
        }
      }
      if(changed)refresh(lod);
    }
    API.stats.draws=levels.reduce((sum,lod)=>sum+(lod.m.visible?lod.m.geometry.groups.length+
      lod.members.reduce((n,q)=>n+(q.detail?.visible?q.detail.geometry.groups.length:0),0):0),0);};
  setInterval(tick,300);tick();
  API.meshes=meshes;API.ready=true;console.log("[ZoneEng]",JSON.stringify({draws:API.stats.draws,tris:[API.stats.tris_0,API.stats.tris_1,API.stats.tris_2],n:Object.keys(per).length}));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    let started=false;
    function begin(){
      if(started)return;started=true;
      const go=()=>loadFinishes().then(image=>runSlices("ZoneEng",build(image))).catch(error=>{API.error=String(error);console.warn("[ZoneEng]",error);});
      if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();
    }
    if(window.LowerEngineeringExteriors||!window.IdleMods)begin();
    else{addEventListener("gwanak:lower-engineering",begin,{once:true});IdleMods.ready(begin);}}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
