/* 관악 표지물, 작은 랜드마크 2 (landmarks2.js) — 체육시설, 랜드마크 스레드, 2026-11-29
   landmarks.js(총장잔디, 아크로, 자하연…)에 없는 것만 더한다. 모두 코드 도형(외부 모델, 힉스필드 0).
   1) 동 번호 표지석: 캠퍼스 안 번호 있는 건물마다 출입구 옆에 작은 화강석(번호는 campus.json 의 동 번호 = 서울대 캠퍼스맵 PDF).
      실제 표지석 모양을 본뜬 것은 아니고 '동 번호로 길 찾는 캠퍼스'를 보여 주는 게임 표현.
   2) 캠퍼스 안내도 3곳: OSM tourism=information(캠퍼스 안, 이름 없는 안내판) 자리. 지도 그림은 campus.json 으로 그리고 '현재 위치' 빨간 점을 판마다 따로 찍는다. E 로 보기.
   3) 서울둘레길 이정표: OSM tourism=information name='서울둘레길', 'ST 11-xx / 사당역갈림길 …km / 관악산공원입구 …km'(이정표 번호와 거리 그대로).
      나무 기둥 + 주황 리본. 화살표 방향은 관악산공원 입구 쪽/반대쪽으로 잡은 대략값.
   4) 시내버스 정류장 표지: OSM highway=bus_stop 의 route_ref(5511, 5512, 5513, 5516, 5518, 관악02 등, 공개 노선 번호). 셔틀 쉼터(assets.js)가 8m 안에 있으면 세우지 않는다.
   5) 낙성대 방면 후문: OSM 낙성대로가 캠퍼스 경계(relation 11917142)를 지나는 곳에 이름 돌, 경비 초소, 올려진 차단봉. 버스 정류장 이름 '서울대후문.연구공원'(OSM).
   - 배치: 건물(G.buildingAt), 차도(Roads.isRoad), 기존 랜드마크(Landmarks.list 반경), details.js 소품(ASSETS.spots)과 겹치지 않는 자리만.
   - 성능: 표지석, 번호는 InstancedMesh 2개(번호는 아틀라스 칸을 인스턴스 속성으로 고르는 셰이더 한 줄). 나머지는 400m 덩어리별 정적 메시 1 + 글씨 1, 250m 밖 숨김.
     글씨 아틀라스 두 장(모바일 기본 512², 원본 1024², 판 글씨 42칸), 안내도 512×320 한 장(가까이 갈 때 그림). ?lm2=0 이면 끔.
   API: window.Landmarks2 = { list(), stats, ready } */
(function(){
"use strict";
const QS=new URLSearchParams(location.search);
if(QS.get("lm2")==="0"){window.Landmarks2={off:true,list:()=>[]};return;}
const API=window.Landmarks2={ready:false,list:()=>[],stats:{}};
const t0=performance.now();
function boot(){const G=window.__g,A=window.ASSETS;if(!G||!G.scene||!G.D||!G.camera||!G.B)return setTimeout(boot,300);
  if(!(A&&A.ready)&&performance.now()-t0<15000)return setTimeout(boot,300);
  // A fixed timeout can permanently bake signs into the old slope on a
  // slow phone. The road builder publishes ready on both success and error.
  if(window.Roads&&!Roads.ready&&!Roads.off&&!Roads.error)return setTimeout(boot,300);
  // clear() must see the final row of bins even if their models are still streaming.
  if(A?.furnitureReady===false&&!A.furnitureError)return setTimeout(boot,300);
  if(!window.Landmarks||(!Landmarks.ready&&!Landmarks.off&&performance.now()-t0<20000))return setTimeout(boot,300);// 랜드마크가 먼저 자리 잡게
  const run=()=>{try{build(G,A);}catch(e){console.warn("LANDMARKS2",e);API.ready=true;}};
  if(window.BuildQueue)BuildQueue.add("LANDMARKS2",run,{x:-100,z:-200});else run();}
setTimeout(boot,600);

function build(G,A){
const T=THREE,scene=G.scene,D=G.D,tb=performance.now();
const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,BASE=G.BASE||40;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const R=window.Roads;
const surface=R?.ready&&!R.off&&!R.error&&(R.surfaceH||R.groundHeight);
function gH(x,z){
  if(surface)return surface(x,z);
  const u=clamp((x-X0)/(X1-X0),0,1)*(GN-1),v=clamp((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;
  const a=HV[r*GN+c],d=HV[r*GN+c+1],b=HV[(r+1)*GN+c],cc=HV[(r+1)*GN+c+1];return (fu+fv<=1?a+(d-a)*fu+(b-a)*fv:cc+(b-cc)*(1-fu)+(d-cc)*(1-fv))-BASE;}
const bAt=(x,z,p=0.6)=>G.buildingAt?!!G.buildingAt(x,z,p):false;
const onRoad=(x,z)=>!!(R&&R.isRoad&&R.isRoad(x,z));
const inB=(x,z)=>x>X0+5&&x<X1-5&&z>Z0+5&&z<Z1-5;
const LMS=(window.Landmarks&&Landmarks.list)?Landmarks.list():[];
const SPOTS=[];try{const S=A&&A.spots||{};for(const k in S){const v=S[k];const l=Array.isArray(v)?v:(v&&v.list)||[];for(const q of l)if(Array.isArray(q)&&typeof q[0]==="number")SPOTS.push(q);}}catch(e){}
const PADS=(window.SportsPads&&SportsPads.pads)||[];
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
// Most props are in another part of campus. Reject by axis first, keeping
// the same radial test and strict boundary for nearby candidates.
function distanceWithin(dx,dz,limit){
  return Math.abs(dx)<limit&&Math.abs(dz)<limit?Math.hypot(dx,dz):Infinity;
}
const USED=[];// 이 파일이 이미 쓴 자리
function clear(x,z,r=1.2,o={}){if(!inB(x,z)||bAt(x,z,o.pad==null?0.8:o.pad))return false;if(!o.road&&onRoad(x,z))return false;
  const space=r+0.6;
  for(const q of SPOTS)if(distanceWithin(q[0]-x,q[1]-z,space)<space)return false;
  for(const q of USED){
    const sep=r+q[2];
    if(distanceWithin(q[0]-x,q[1]-z,sep)<sep)return false;
  }
  for(const p of PADS)if(pip(x,z,p.P))return false;
  if(o.lm!==false){
    const gap=o.lm||6;
    for(const m of LMS)if(distanceWithin(m.x-x,m.z-z,gap)<gap)return false;
  }
  return true;
}
const use=(x,z,r=1)=>USED.push([x,z,r]);

/* 도형 */
const M4=new T.Matrix4(),QQ=new T.Quaternion(),VV=new T.Vector3(),SV=new T.Vector3(),EU=new T.Euler(),CC=new T.Color(),UP=new T.Vector3(0,1,0);
const G_BOX=new T.BoxGeometry(1,1,1),G_CYL=new T.CylinderGeometry(.5,.5,1,8),G_CYL6=new T.CylinderGeometry(.5,.5,1,6);
function part(geo,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
  // These solids only use positions, normals and a single colour. Transform
  // independent attributes but keep the template's read-only triangle order.
  const g=new T.BufferGeometry();
  g.setAttribute("position",geo.attributes.position.clone());
  g.setAttribute("normal",geo.attributes.normal.clone());
  if(geo.index)g.setIndex(geo.index);
  M4.compose(VV.set(x,y,z),QQ.setFromEuler(EU.set(rx,ry,rz)),SV.set(sx,sy,sz));g.applyMatrix4(M4);CC.set(color);
  const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=CC.r;c[i*3+1]=CC.g;c[i*3+2]=CC.b;}g.setAttribute("color",new T.BufferAttribute(c,3));return g;}
const box=(c,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>part(G_BOX,c,x,y,z,rx,ry,rz,w,h,d);
const cyl=(c,x,y,z,r,h,geo=G_CYL)=>part(geo,c,x,y,z,0,0,0,r*2,h,r*2);
function merge(list,uv=false){
  let n=0,elements=0,indexed=false;
  for(const p of list){
    const len=p.attributes.position.count;
    n+=len;elements+=p.index?.count??len;
    if(p.index)indexed=true;
  }
  const indices=indexed?new (n>65535?Uint32Array:Uint16Array)(elements):null;
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=uv?null:new Float32Array(n*3),uvs=uv?new Float32Array(n*2):null;let o=0,k=0;
  for(const p of list){
    if(indices){
      const a=p.index?.array,len=a?.length??p.attributes.position.count;
      for(let i=0;i<len;i++)indices[k++]=o+(a?a[i]:i);
    }
    pos.set(p.attributes.position.array,o*3);nor.set(p.attributes.normal.array,o*3);if(col)col.set(p.attributes.color.array,o*3);if(uvs)uvs.set(p.attributes.uv.array,o*2);o+=p.attributes.position.count;p.dispose();}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));if(indices)g.setIndex(new T.BufferAttribute(indices,1));
  if(col)g.setAttribute("color",new T.BufferAttribute(col,3));if(uvs)g.setAttribute("uv",new T.BufferAttribute(uvs,2));g.computeBoundingSphere();return g;}
/* 로컬(앞 +z) 묶음을 (x,y,z,ry)로 옮김 */
const xf=(list,x,y,z,ry)=>{M4.compose(VV.set(x,y,z),QQ.setFromAxisAngle(UP,ry),SV.set(1,1,1));for(const g of list)g.applyMatrix4(M4);return list;};
const MAT=(A&&A._lib&&A._lib.MAT)||new T.MeshLambertMaterial({vertexColors:true});
const FONT="'IBM Plex Sans KR','Noto Sans KR','Noto Sans CJK KR','Malgun Gothic',sans-serif";
const srgb=t=>{t.colorSpace=T.SRGBColorSpace||t.colorSpace;t.anisotropy=4;return t;};

/* Keep 48 cells on the same sheet. Integer edges at both texture sizes
   prevent the neighbouring stop from leaking into a route number. */
const COLS=3,ROWS=16,SW=340,SH=64;
// Draw directly at the upload size. The letters and UVs still use the
// original 1024-unit grid, including fractions at the number-stone edges.
function boardAtlas(){
  const c=document.createElement("canvas");c.translate=false;
  c.width=c.height=T.__mobGuarded?512:1024;
  const g=c.getContext("2d");
  if(c.width!==1024)g.scale(c.width/1024,c.height/1024);
  return [c,g];
}
const [SC,sg]=boardAtlas();let sK=0;const SLOT={};
function sign(key,title,o={}){if(SLOT[key]!=null)return SLOT[key];if(sK>=COLS*ROWS){console.warn("LANDMARKS2 sign atlas full",key);return 0;}const k=sK++;const x=(k%COLS)*SW,y=Math.floor(k/COLS)*SH;
  sg.save();sg.translate(x,y);sg.scale(SW/512,SH/48);
  sg.fillStyle=o.bg||"#1d3557";sg.fillRect(0,0,512,48);if(o.bar){sg.fillStyle=o.bar;sg.fillRect(0,0,512,5);}sg.fillStyle=o.fg||"#f6f1e3";sg.textBaseline="middle";sg.textAlign=o.align||"center";
  const line=(text,x,y,max)=>SignLettering.line(sg,text,x,y,max,o.aspect/(512/48));
  sg.font=`700 ${Math.round((o.ts||34)*(o.sub?0.72:0.8))}px ${FONT}`;line(title,o.align==="left"?18:256,o.sub?16:26,490);if(o.sub){sg.font=`500 ${Math.round((o.ss||20)*0.8)}px ${FONT}`;line(o.sub,o.align==="left"?18:256,37,490);}sg.restore();SLOT[key]=k;return k;}
function face(k,w,h){const g=new T.PlaneGeometry(w,h);const x=(k%COLS)*SW,y=Math.floor(k/COLS)*SH;
  const u0=x/1024,u1=(x+SW)/1024,v1=1-y/1024,v0=1-(y+SH)/1024;const uv=g.attributes.uv;uv.setXY(0,u0,v1);uv.setXY(1,u1,v1);uv.setXY(2,u0,v0);uv.setXY(3,u1,v0);const n=g.toNonIndexed();g.dispose();return n;}

/* 400m 덩어리 */
const root=new T.Group();root.name="landmarks2";scene.add(root);const CH=new Map();
function chunk(x,z){const k=Math.floor(x/400)+","+Math.floor(z/400);let c=CH.get(k);if(!c){c={parts:[],faces:[],cx:(Math.floor(x/400)+0.5)*400,cz:(Math.floor(z/400)+0.5)*400};CH.set(k,c);}return c;}
function addFace(c,k,w,h,x,y,z,ry,off=0.02){const f=face(k,w,h);M4.compose(VV.set(x+Math.sin(ry)*off,y,z+Math.cos(ry)*off),QQ.setFromAxisAngle(UP,ry),SV.set(1,1,1));f.applyMatrix4(M4);c.faces.push(f);}
const ITEMS=[];

/* ═════════ 1) 동 번호 표지석 ═════════ */
const [NC,ng]=boardAtlas();const NSW=1024/10,NSH=1024/21;let nK=0;const NSLOT=new Map();
ng.fillStyle="#2f2d2b";ng.fillRect(0,0,1024,1024);
function numSlot(t){if(NSLOT.has(t))return NSLOT.get(t);if(nK>=210)return -1;const k=nK++;const x=(k%10)*NSW,y=Math.floor(k/10)*NSH;ng.fillStyle="#2f2d2b";ng.fillRect(x,y,NSW,NSH);
  ng.fillStyle="#efe9da";ng.textAlign="center";ng.textBaseline="middle";ng.font=`700 ${t.length>4?30:36}px ${FONT}`;SignLettering.line(ng,t,x+NSW/2,y+NSH/2+2,NSW-8,(.62/.30)/(NSW/NSH));NSLOT.set(t,k);return k;}
const stones=[];
// Metres out from the door, then along its front. Use sites that avoid
// steep cuts and bin rows on both terrains. Still check for occupied space.
const stoneSites={
  // Parallel to the contours at 5. Keep both sites clear of the steps.
  "5":[[5.9,6.4,Math.PI/3],[-3.5,-2.8,Math.PI/3]],
  "7":[[2.6,-2.4],[7.6,2.4]],
  "8":[[-4,2.2],[-2.4,2.2]],
  "11":[[3.6,-2.4],[6.2,2.4]],
  "14":[[2,5.8],[4,6]],
  "15":[[1.2,-4.8],[-2.2,-2.2]],
  "16-1":[[3.6,-4.8],[6,-4.4]],
  "18":[[1.4,8.4],[2.2,9.8]],
  "19":[[3.6,-5.6],[4.4,-7.2]],
  "21-1":[[5.6,-4.8],[4.8,-6.4]],
  "25-1":[[-2.2,-8.6],[-2.6,-6]],
  "27":[[1.2,-3.6],[3.2,-4]],
  "28":[[6.55,-2.75],[5.15,-.6]],
  "29":[[-2.4,-3.6],[-1.6,-5.6]],
  "30":[[0,-3.4,-5*Math.PI/6],[.8,-5,-5*Math.PI/6]],
  "33":[[1.2,7.6],[2.8,8.4]],
  "35":[[2.2,7],[-2.4,-6]],
  "36":[[4.4,-8.6],[2.8,-9.6]],
  "39":[[4.4,2.4],[4.8,-2.4]],
  "40":[[3.4,-4.6],[.2,-5]],
  "43":[[6.8,4.4],[6.8,-3.6]],
  "43-1":[[2,-6],[5.2,-8.4]],
  "43-2":[[4.8,-2.2,-170*Math.PI/180],[-2.4,-4.6,-160*Math.PI/180]],
  "45":[[2,-3.2],[5.2,-3.2]],
  "49":[[10,2.4],[9,-4.8]],
  "50":[[-2.4,3.4],[-1.6,5]],
  "53":[[-4.4,-4.6],[-5,-2]],
  "55":[[3.6,-2],[2.4,-5.4]],
  "56-1":[[-2.2,6.2],[0,5.2]],
  "57":[[3.8,-4.4],[5.2,-5.6]],
  "58":[[-2.65,-7.75],[-2.7,-10.15]],
  "60":[[.8,-7.2,-110*Math.PI/180],[2,-6,-110*Math.PI/180]],
  "62-1":[[2,5.2],[8,5.6]],
  "64":[[9.4,-2],[9.4,-5.2]],
  "72":[[8.4,-2.2],[8.2,-4.2]],
  "74":[[5.8,8.2],[-2.4,9.6]],
  // Keep the full plinth inside the cafeteria deck, clear of its stairs and bins.
  "75-1":[[-1,-6.8],[0,-8]],
  // The hospital paints its own parking row. Face the long wall, behind the bay ends.
  "80-1":[[-9.52,1.72,-0.594475],[-8.68,0.36,-0.594475]],
  "84":[[7.4,3.2],[7,5.2]],
  "85":[[4.8,2.8],[4.4,-2.8]],
  "97":[[-5.45,-5.9,-30*Math.PI/180],[-5.15,-7.4,-25*Math.PI/180]],
  "98-2":[[1.2,5.6],[3.6,5.2]],
  "104":[[5.6,5.6],[7.8,4]],
  "107-1":[[3.2,-3.2],[4.4,2.8]],
  "109":[[-4.2,-2.8,-85*Math.PI/180],[-4,-4.8,-85*Math.PI/180]],
  "113":[[-5.6,-5.8],[-6.8,-3.4]],
  "125-1":[[3.6,-6],[1.2,-8]],
  "128":[[6.2,-5.4],[8.8,2.4]],
  "129":[[0,-6.8],[0.4,-9.2]],
  "130":[[-3.4,5.2],[-4,7.6]],
  "133":[[1.2,-5,-170*Math.PI/180],[-0.6,-2.6,-170*Math.PI/180]],
  "138":[[0.4,-3],[1.8,-5.2]],
  "150":[[-6.2,9],[-5.1,7.6]],
  "200":[[-2.4,8.2],[-2,10]],
  "201":[[1.4,-3.2],[5,-5.6]],
  "203":[[-2.4,-5.8],[-2.4,-7.6]],
  "300":[[3.6,-3.4,-130*Math.PI/180],[2.8,4.2,-Math.PI/2]],
  "301":[[-0.8,-3.4],[6.8,2.8,-160*Math.PI/180]],
  // Along the south bay of 310, between the V columns and off the drive.
  "310":[[-2.4,-12.6],[-2.4,-14.6]],
  "314":[[2.4,6.8],[7.2,6.8]],
  "331":[[-4.8,3.4,-20*Math.PI/180],[-5.6,1.8,-20*Math.PI/180]],
  "901":[[-8.4,-2.6],[-8.4,-6.2]],
  "918":[[6.8,-5.2],[3.8,8.6]],
  "920":[[3.2,2.4],[3.6,-2.4]],
  "921":[[-5,4.6],[-8.8,5.4]],
  "924":[[1.2,3.4],[3.8,2.6]],
  "925":[[3.6,5.2],[5.6,5.6]],
  "940":[[-2.2,-5.2],[-4.2,-3.8]],
  "943":[[-9.2,5.8],[-9.6,3.4]]
};
{const seen=new Set();for(const b of G.B){if(!b.dong||!b.inCampus||b.door==null||seen.has(b)||!G.NODES[b.door])continue;if(!/^\d{1,3}(-\d{1,2})?$/.test(b.dong))continue;seen.add(b);
  const mark=window.BuildingGeometry?.libraryApron?.(b)?.marker;
  const d=mark?[mark.x,mark.z]:G.NODES[b.propDoor??b.door];
  const dx=d[0]-b.c[0],dz=d[1]-b.c[1],l=Math.hypot(dx,dz)||1,nx=mark?.nx??dx/l,nz=mark?.nz??dz/l;
  const offsets=mark?[[0,0],[0,-1.6],[1,0]]:stoneSites[b.dong]||[[2.6,3.6],[2.6,-3.6],[3.4,5],[3.4,-5],[1.8,2.8],[1.8,-2.8]];
  for(const [f,s,angle] of offsets){const x=d[0]+nx*f+nz*s,z=d[1]+nz*f-nx*s;if(!clear(x,z,0.9,{pad:0.4,lm:4}))continue;const k=numSlot(b.dong);if(k<0)break;
    stones.push({x,z,ry:angle??Math.atan2(nx,nz),k,dong:b.dong});use(x,z,0.9);break;}}}
// Extend just the underside into sloping ground. Same rim, body, label and
// triangle count. Including the 4 cm inset this fits the 28 cm cafeteria deck.
const SGEO=(()=>{const l=[box("#9d978c",0,-0.03,0,1.0,0.30,0.5),box("#b3ada2",0,0.45,0,0.82,0.7,0.32),box("#a29c91",0,0.82,0,0.86,0.05,0.36)];return merge(l);})();
const stoneIM=new T.InstancedMesh(SGEO,MAT,Math.max(1,stones.length));stoneIM.count=stones.length;stoneIM.castShadow=true;stoneIM.receiveShadow=true;
const NGEO=new T.PlaneGeometry(0.62,0.3);NGEO.translate(0,0.46,0.162);
const NTEX=srgb(new T.CanvasTexture(NC));const NMAT=new T.MeshLambertMaterial({map:NTEX});
NMAT.onBeforeCompile=sh=>{sh.uniforms.uSlot={value:new T.Vector2(NSW/1024,NSH/1024)};sh.vertexShader="attribute vec2 aSlot;\nuniform vec2 uSlot;\n"+sh.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = vMapUv*uSlot + aSlot;\n#endif");};
NMAT.customProgramCacheKey=()=>"lm2-num";
const numIM=new T.InstancedMesh(NGEO,NMAT,Math.max(1,stones.length));numIM.count=stones.length;
{const aS=new Float32Array(Math.max(1,stones.length)*2);stones.forEach((s,i)=>{M4.compose(VV.set(s.x,gH(s.x,s.z)-0.04,s.z),QQ.setFromAxisAngle(UP,s.ry),SV.set(1,1,1));stoneIM.setMatrixAt(i,M4);numIM.setMatrixAt(i,M4);
    aS[i*2]=(s.k%10)*NSW/1024;aS[i*2+1]=1-(Math.floor(s.k/10)+1)*NSH/1024;});
  NGEO.setAttribute("aSlot",new T.InstancedBufferAttribute(aS,2));}
stoneIM.userData.lm2=numIM.userData.lm2=1;root.add(stoneIM,numIM);try{stoneIM.computeBoundingSphere();numIM.computeBoundingSphere();}catch(e){}

/* ═════════ 2) 캠퍼스 안내도 (OSM 이름 없는 tourism=information, 캠퍼스 안) ═════════ */
const MAPS=[];
{const campusRing=D.campus&&D.campus[0];const inCampus=(x,z)=>campusRing?pip(x,z,campusRing):true;
  for(const p of D.poi){if(p.t!=="information"||p.n)continue;const [px,pz]=p.c;if(!inB(px,pz)||!inCampus(px,pz))continue;
    let spot=null;for(let r=0;r<=6&&!spot;r+=1.5)for(let a=0;a<6.28;a+=0.785){const x=px+Math.cos(a)*r,z=pz+Math.sin(a)*r;if(clear(x,z,1.8,{lm:3})){spot=[x,z];break;}if(r===0)break;}
    if(!spot)continue;// 안내판은 가장 가까운 길을 바라보게
    let best=null,bd=40;for(const r of D.r){if(r.tu||!/footway|path|pedestrian|service|residential|tertiary|secondary|living/.test(r.t))continue;for(const q of r.p){const d=distanceWithin(q[0]-spot[0],q[1]-spot[1],bd);if(d<bd&&d>1){bd=d;best=q;}}}
    const ry=best?Math.atan2(best[0]-spot[0],best[1]-spot[1]):0;MAPS.push({x:spot[0],z:spot[1],ry,i:MAPS.length});use(spot[0],spot[1],2);}}
let mapMesh=null;const MAPMAT=new T.MeshLambertMaterial({color:0xffffff});
function drawMap(){const W=512,H=320,c=document.createElement("canvas");c.translate=false;c.width=W;c.height=H;const g=c.getContext("2d");g.fillStyle="#0e3b6b";g.fillRect(0,0,W,H);g.fillStyle="#fff";g.font=`700 22px ${FONT}`;g.textBaseline="middle";g.fillText("관악캠퍼스 안내도",14,20);g.font=`500 13px ${FONT}`;g.fillText("● 현재 위치   ■ 건물(동 번호)   ━ 길",270,20);
  const ring=D.campus&&D.campus[0];let x0=-700,x1=1000,z0=-800,z1=1750;if(ring){x0=1e9;x1=-1e9;z0=1e9;z1=-1e9;for(const q of ring){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}}
  const s=Math.min((W-20)/(x1-x0),(H-46)/(z1-z0)),ox=(W-(x1-x0)*s)/2,oz=38+(H-46-(z1-z0)*s)/2;const tx=x=>ox+(x-x0)*s,tz=z=>oz+(z-z0)*s;MAPS.tf={tx,tz,s};
  g.fillStyle="#d7e6cf";if(ring){g.beginPath();ring.forEach((q,i)=>i?g.lineTo(tx(q[0]),tz(q[1])):g.moveTo(tx(q[0]),tz(q[1])));g.closePath();g.fill();}
  g.strokeStyle="#ffffff";g.lineCap="round";for(const r of D.r){if(r.tu||!/primary|secondary|tertiary|residential|service|unclassified/.test(r.t))continue;g.lineWidth=r.t==="primary"?2.4:1.4;g.beginPath();r.p.forEach((q,i)=>i?g.lineTo(tx(q[0]),tz(q[1])):g.moveTo(tx(q[0]),tz(q[1])));g.stroke();}
  for(const a of D.a){if(a.t!=="water"&&a.t!=="pitch"&&a.t!=="track")continue;g.fillStyle=a.t==="water"?"#7fb6d6":"#9cc98a";g.beginPath();a.p.forEach((q,i)=>i?g.lineTo(tx(q[0]),tz(q[1])):g.moveTo(tx(q[0]),tz(q[1])));g.closePath();g.fill();}
  for(const b of G.B){if(!b.inCampus)continue;g.fillStyle=b.dong?"#8a6d5a":"#a99a8c";g.beginPath();b.p.forEach((q,i)=>i?g.lineTo(tx(q[0]),tz(q[1])):g.moveTo(tx(q[0]),tz(q[1])));g.closePath();g.fill();}
  g.fillStyle="#fff";g.font=`600 9px ${FONT}`;g.textAlign="center";for(const b of G.NAMED||[]){if(!b.dong||b.dong.length>3)continue;if(((b.c[0]*7+b.c[1]*3)|0)%3)continue;g.fillText(b.dong,tx(b.c[0]),tz(b.c[1]));}
  const t=srgb(new T.CanvasTexture(c));MAPMAT.map=t;MAPMAT.needsUpdate=true;}
{const parts=[],faces=[],dots=[];
  for(const m of MAPS){const y=gH(m.x,m.z);const loc=[box("#2b3a4a",-1.3,1.05,0,0.12,2.1,0.12),box("#2b3a4a",1.3,1.05,0,0.12,2.1,0.12),box("#2b3a4a",0,1.45,-0.03,2.56,1.62,0.08),box("#c9ced3",0,2.3,0,2.8,0.08,0.3),box("#9d978c",0,0.05,0,3,0.1,0.6)];
    parts.push(...xf(loc,m.x,y,m.z,m.ry));const f=new T.PlaneGeometry(2.4,1.5).toNonIndexed();xf([f],m.x,y+1.45,m.z,m.ry);M4.makeTranslation(Math.sin(m.ry)*0.02,0,Math.cos(m.ry)*0.02);f.applyMatrix4(M4);faces.push(f);m.face=true;}
  if(parts.length){const c=new T.Mesh(merge(parts),MAT);c.castShadow=true;root.add(c);mapMesh=new T.Mesh(merge(faces,true),MAPMAT);mapMesh.visible=false;root.add(mapMesh);mapMesh.userData.c=MAPS;}}
// '현재 위치' 점: 지도 그린 뒤에 판마다 찍는다
function mapDots(){if(!MAPS.tf)return;const {tx,tz}=MAPS.tf;const l=[];for(const m of MAPS){const u=tx(m.x)/512-0.5,v=0.5-tz(m.z)/320;const y=gH(m.x,m.z);const lx=u*2.4,ly=1.45+v*1.5;
    l.push(...xf([part(new T.CircleGeometry(0.05,10),"#e53935",lx,ly,0.035),part(new T.RingGeometry(0.06,0.085,14),"#ffffff",lx,ly,0.034)],m.x,y,m.z,m.ry));}
  if(l.length){const mm=new T.Mesh(merge(l),new T.MeshBasicMaterial({vertexColors:true}));root.add(mm);mapDots.m=mm;}}

/* ═════════ 3) 서울둘레길 이정표 (OSM) ═════════ */
const MT=[-428,-702];const ARROW=new T.ConeGeometry(0.13,0.2,3);ARROW.rotateX(Math.PI/2);// 관악산공원 입구(landmarks.js mtgate)
{const pts=[];for(const p of D.poi){if(p.t!=="information"||!p.n||!/둘레길|^ST |관악산/.test(p.n))continue;const [x,z]=p.c;if(!inB(x,z))continue;if(pts.some(q=>Math.hypot(q.x-x,q.z-z)<6&&(!/^ST /.test(p.n)||/^ST /.test(q.n))))continue;
    for(let i=pts.length-1;i>=0;i--)if(Math.hypot(pts[i].x-x,pts[i].z-z)<6&&/^ST /.test(p.n)&&!/^ST /.test(pts[i].n))pts.splice(i,1);pts.push({x,z,n:p.n});}
  for(const p of pts){let spot=null;for(const r of [0,1.5,3])for(let a=0;a<6.28&&!spot;a+=1.05){const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;if(clear(x,z,0.8,{lm:2,pad:0.3}))spot=[x,z];if(r===0)break;}
    if(!spot)continue;const [x,z]=spot,y=gH(x,z),c=chunk(x,z);use(x,z,0.8);const toMt=Math.atan2(MT[0]-x,MT[1]-z);
    const parts=[cyl("#7a5434",x,y+1.25,z,0.08,2.5,G_CYL6),part(new T.ConeGeometry(0.09,0.12,6),"#6a462a",x,y+2.56,z),box("#f28c28",x,y+2.05,z,0.17,0.08,0.17),box("#f28c28",x+0.06,y+1.9,z,0.02,0.3,0.05,0,0,0.15)];
    const st=/^ST /.test(p.n)?p.n.split("/").map(s=>s.trim()):null;
    if(st&&st.length>=3){// 이정표 번호 판 + 두 팔
      const kN=sign("st:"+st[0],"서울둘레길 "+st[0],{bg:"#6b4f36",fg:"#fff4e0",bar:"#f28c28",aspect:.48/.06,ts:30});
      parts.push(box("#6b4f36",x,y+1.55,z,0.5,0.22,0.04,toMt));addFace(c,kN,0.48,0.06,x,y+1.55,z,toMt,0.025);addFace(c,kN,0.48,0.06,x,y+1.55,z,toMt+Math.PI,0.025);
      const arms=[[st[2],toMt],[st[1],toMt+Math.PI]];arms.forEach(([txt,ang],i)=>{const k=sign("arm:"+txt,txt,{bg:"#7a5a3a",fg:"#fff6df",aspect:1.05/.13,ts:30});const yy=y+2.25-i*0.3,ax=x+Math.sin(ang)*0.55,az=z+Math.cos(ang)*0.55;
        const side=ang-Math.PI/2;parts.push(box("#7a5a3a",ax,yy,az,0.04,0.22,1.1,ang),part(ARROW,"#7a5a3a",x+Math.sin(ang)*1.2,yy,z+Math.cos(ang)*1.2,0,ang,0));
        addFace(c,k,1.05,0.13,ax,yy,az,side,0.025);addFace(c,k,1.05,0.13,ax,yy,az,side+Math.PI,0.025);});}
    else{const k=sign("dl:"+p.n,p.n.replace(/ \/ /g,", "),{bg:"#f28c28",fg:"#3b2412",aspect:.68/.085,ts:30});parts.push(box("#f28c28",x,y+1.6,z,0.7,0.2,0.05,toMt));addFace(c,k,0.68,0.085,x,y+1.6,z,toMt,0.03);addFace(c,k,0.68,0.085,x,y+1.6,z,toMt+Math.PI,0.03);}
    c.parts.push(...parts);ITEMS.push({id:"dulle",name:"서울둘레길 이정표",x,z,src:"OSM tourism=information "+p.n});}}

/* ═════════ 4) 시내버스 정류장 표지 (OSM route_ref) ═════════ */
const BUS=[["유전공학연구소.반도체공동연구소",253.6,884.6,"5511, 5513, 5516"],["에너지자원신기술연구소",104.5,932.7,"5512, 5516"],["유전공학연구소.반도체공동연구소",223.7,913.3,"5512, 5516"],["신소재",-71.9,935.4,"5511, 5512, 5513, 5516"],
 ["농생대",-142.1,543.8,"5512, 5516"],["공대입구",-100.1,733.4,"5512, 5516"],["공동기기원",312.4,754.3,"5512, 5516"],["공대입구",-106.2,775.1,"5511, 5513, 5516"],["농생대",-164.4,525.5,"5511, 5513, 5516"],
 ["문화관입구",-136.9,68.8,"5512"],["자연대.행정관입구",-176.7,204.5,"5512, 5516"],["서울대정문",-237.8,-398.1,"5511, 5513, 5516, 5518"],["법대.사회대입구",-166.6,-135.6,"5512, 5516, 5518"],
 ["법대.사회대입구",-174.0,-81.3,"5511, 5513, 5516, 5518"],["자연대.행정관입구",-186.7,187.4,"5516"],["서울대정문",-199.6,-370.2,"5512, 5516, 5518"],["경영대.행정대학원",8.6,-429.3,"5513, 5516"],
 ["경영대.행정대학원",104.5,-450.5,"5513, 5516"],["수의대입구.보건대학원앞",322.6,-456.5,"5513, 5516"],["교수회관입구",379.9,668.7,"5511, 5513, 5516"],["국제대학원",374.6,-225.2,"5511, 5513"],
 ["관악사삼거리",504.4,131.5,"관악02"],["국제대학원",334.9,-180.2,"5512"],["관악사삼거리",500.9,159.3,"5511, 관악02"],["수의대입구.보건대학원앞",326.7,-434.3,"5513, 5516"]];
let busN=0;
for(const [nm,bx,bz,routes] of BUS){if((G.STOPS||[]).some(s=>Math.hypot(s.c[0]-bx,s.c[1]-bz)<8))continue;
  let spot=null;for(const r of [0,1.5,3,4.5])for(let a=0;a<6.28&&!spot;a+=0.785){const x=bx+Math.cos(a)*r,z=bz+Math.sin(a)*r;if(clear(x,z,0.8,{lm:3,pad:0.3}))spot=[x,z];if(r===0)break;}
  if(!spot)continue;const [x,z]=spot,y=gH(x,z),c=chunk(x,z);use(x,z,1);
  let ry=0;if(R&&R.roadAt){const ra=R.roadAt(x,z);if(ra&&ra.nx!=null)ry=Math.atan2(ra.tx||0,ra.tz||1);}
  const kN=sign("bus:"+nm+":"+routes,nm,{bg:"#1f7a4d",fg:"#ffffff",aspect:.86/.33,ts:nm.length>12?24:30,sub:routes,ss:22});
  c.parts.push(cyl("#cfd5da",x,y+1.4,z,0.05,2.8,G_CYL6),box("#1f7a4d",x,y+2.55,z,0.9,0.36,0.05,ry),box("#2c3136",x,y+0.04,z,0.36,0.08,0.36));
  addFace(c,kN,0.86,0.11*3,x,y+2.55,z,ry,0.03);addFace(c,kN,0.86,0.33,x,y+2.55,z,ry+Math.PI,0.03);busN++;ITEMS.push({id:"bus",name:"버스 정류장 "+nm,x,z,src:"OSM highway=bus_stop route_ref"});}

/* ═════════ 5) 낙성대 방면 후문 ═════════ */
let backGate=null;
{const road=D.r.filter(r=>r.n==="낙성대로");const ring=D.campus&&D.campus[0];let hit=null;
  const segX=(a,b,c,d)=>{const r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],den=r[0]*s[1]-r[1]*s[0];if(Math.abs(den)<1e-9)return null;const t=((c[0]-a[0])*s[1]-(c[1]-a[1])*s[0])/den,u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/den;return t>=0&&t<=1&&u>=0&&u<=1?{x:a[0]+r[0]*t,z:a[1]+r[1]*t,dx:r[0],dz:r[1]}:null;};
  if(ring)for(const r of road)for(let i=1;i<r.p.length&&!hit;i++)for(let j=0;j<ring.length&&!hit;j++)hit=segX(r.p[i-1],r.p[i],ring[j],ring[(j+1)%ring.length]);
  if(!hit){hit={x:608,z:-318,dx:5,dz:30};}
  const l=Math.hypot(hit.dx,hit.dz),tx=hit.dx/l,tz=hit.dz/l,nx=tz,nz=-tx;let half=4;try{const ra=R&&R.roadAt&&R.roadAt(hit.x,hit.z);if(ra&&ra.half)half=ra.half;}catch(e){}
  const roadRy=Math.atan2(tx,tz);// 길 방향
  const items=[];
  // 양쪽 이름 돌(가로 화강석) — 길을 바라보게
  for(const sd of [1,-1]){for(let off=half+2.2;off<half+7;off+=1.2){const x=hit.x+nx*sd*off,z=hit.z+nz*sd*off;if(!clear(x,z,1.6,{pad:0.5,lm:5}))continue;const y=gH(x,z),c=chunk(x,z),ry=Math.atan2(-nx*sd,-nz*sd);
      const k=sign("backgate","서울대학교 후문",{bg:"#56524c",fg:"#f4efe4",aspect:2.6/.32,ts:40,sub:"낙성대 방면, 연구공원",ss:20});
      c.parts.push(box("#8f897f",x,y+0.15,z,3.4,0.3,1.0,ry),box("#a39d92",x,y+0.75,z,3.0,1.0,0.7,ry),box("#8f897f",x,y+1.28,z,3.1,0.06,0.78,ry));
      addFace(c,k,2.6,0.32,x,y+0.8,z,ry,0.36);addFace(c,k,2.6,0.32,x,y+0.8,z,ry+Math.PI,0.36);use(x,z,1.8);items.push([x,z]);break;}}
  API.guardSpot={x:601.3,z:-282,ry:1.41};// 서쪽 보도 바로 뒤(2025년 7월 로드뷰에서 북동쪽 모서리를 잼)
  // 경비 초소 + 올린 차단봉 (한쪽)
  for(const sd of [1,-1]){let done=false;for(let off=half+1.6;off<half+6&&!done;off+=1){const x=hit.x+nx*sd*off+tx*5,z=hit.z+nz*sd*off+tz*5;if(!clear(x,z,1.5,{pad:0.5,lm:5}))continue;const y=gH(x,z),c=chunk(x,z);
      // 초소 건물은 zone-south.js 가 기와 지붕 수위실(144)로 짓는다(꺼져 있으면 상자 초소)
      if(!window.ZoneSouth||ZoneSouth.off)c.parts.push(box("#e7e3da",x,y+1.2,z,2.0,2.4,2.0,roadRy),box("#3d4c5a",x,y+1.55,z,2.04,0.8,1.6,roadRy),box("#b9b4aa",x,y+2.5,z,2.4,0.15,2.4,roadRy),box("#8f897f",x,y+0.05,z,2.3,0.1,2.3,roadRy));
      if(!window.EastRoadDetails){const px=hit.x+nx*sd*(half+0.6)+tx*7,pz=hit.z+nz*sd*(half+0.6)+tz*7,py=gH(px,pz);c.parts.push(box("#d0d4d8",px,py+0.5,pz,0.3,1.0,0.3,roadRy),box("#c0392b",px,py+2.4,pz,0.1,3.4,0.1,roadRy,0,0.12),box("#f4f4ef",px,py+1.9,pz,0.11,0.4,0.11,roadRy,0,0.12),box("#f4f4ef",px,py+2.9,pz,0.11,0.4,0.11,roadRy,0,0.12));}// 요금소 차단기는 road-east-fixtures.js 가 놓는다
      use(x,z,1.5);done=true;}if(done)break;}
  if(items.length){backGate={x:hit.x,z:hit.z};ITEMS.push({id:"backgate",name:"서울대학교 후문 (낙성대 방면)",x:Math.round(hit.x),z:Math.round(hit.z),src:"OSM 낙성대로 × 캠퍼스 경계 relation/11917142, 정류장 이름 '서울대후문.연구공원'"});}}/*i18n-skip*/

/* ───────── 덩어리 메시 ───────── */
// The mobile texture guard may snapshot a canvas at construction.
const STEX=srgb(new T.CanvasTexture(SC));const SMAT=new T.MeshLambertMaterial({map:STEX});
for(const c of CH.values()){if(c.parts.length){const m=new T.Mesh(merge(c.parts),MAT);m.castShadow=true;m.receiveShadow=true;root.add(m);c.m=m;}
  if(c.faces.length){const g=merge(c.faces.map(f=>{f.computeVertexNormals();return f;}),true);const m=new T.Mesh(g,SMAT);root.add(m);c.f=m;}c.parts=c.faces=null;}

/* ───────── 안내도 E: 가까운 건물, 체육시설 ───────── */
const dirName=(dx,dz)=>["북","북동","동","남동","남","남서","서","북서"][((Math.round(Math.atan2(dx,-dz)/(Math.PI/4))%8)+8)%8];
function nearMap(){const p=G.P;if(!p||p.inside||p.riding)return null;for(const m of MAPS)if(Math.hypot(m.x-p.x,m.z-p.z)<3.2)return m;return null;}
function openMap(m){const p=G.P;const nb=(G.NAMED||[]).map(b=>({b,d:Math.hypot(b.c[0]-p.x,b.c[1]-p.z)})).sort((a,b)=>a.d-b.d).slice(0,6);
  const sp=(window.Sports&&Sports.list)?Sports.list().map(s=>({s,d:Math.hypot(s.x-p.x,s.z-p.z)})).sort((a,b)=>a.d-b.d).slice(0,3):[];
  const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const html=`<p>빨간 점이 지금 서 있는 곳이에요. 서울대는 건물을 <b>동 번호</b>로 부르니, 출입구 옆 번호 돌을 보면 길 찾기가 쉬워요.</p><ul>${nb.map(o=>`<li>${E(o.b.label||o.b.name)} — ${dirName(o.b.c[0]-p.x,o.b.c[1]-p.z)}쪽 ${Math.round(o.d/10)*10}m</li>`).join("")}</ul>`+
    (sp.length?`<p class="note">가까운 체육시설: ${sp.map(o=>`${E(o.s.name)} ${Math.round(o.d/10)*10}m`).join(", ")}</p>`:"")+`<p class="note">안내판 자리: OpenStreetMap tourism=information</p>`;
  try{G.cardOpen("🗺 캠퍼스 안내도","관악캠퍼스",html);G.act("닫기",()=>G.closeCard());}catch(e){G.toast("캠퍼스 안내도");}
  try{if(window.Balance&&Balance.grant)Balance.grant("prop","mapboard"+m.i,{xp:2,why:"안내도"});}catch(e){}}
(function wire(){const WX=window.RPGX;if(!WX){setTimeout(wire,300);return;}const bi=WX.interact,bh=WX.hint;
  WX.interact=(...a)=>{const m=nearMap();if(m){openMap(m);return true;}return bi?bi(...a):undefined;};
  WX.hint=(h,...a)=>{if(nearMap())return `<kbd>E</kbd> 캠퍼스 안내도 보기`;return bh?bh(h,...a):undefined;};})();

/* ───────── 거리별 숨김 ───────── */
function lod(){const c=G.camera.position,P=G.P||{x:c.x,z:c.z};const dd=(x,z)=>Math.min(Math.hypot(c.x-x,c.z-z),Math.hypot(P.x-x,P.z-z));
  for(const ch of CH.values()){const d=dd(ch.cx,ch.cz)-283;if(ch.m)ch.m.visible=d<260;if(ch.f)ch.f.visible=d<180;}
  const show=d=>d<120;let any=false;for(const m of MAPS)if(dd(m.x,m.z)<140){any=true;break;}
  if(mapMesh){if(any&&!MAPMAT.map){drawMap();mapDots();}mapMesh.visible=any&&!!MAPMAT.map;if(mapDots.m)mapDots.m.visible=mapMesh.visible;}
  // 번호 돌은 사람 높이 시점(카메라 낮음)에서만 의미가 있다: 하늘 높이 보면 숨김
  const high=c.y-gH(c.x,c.z)>160;stoneIM.visible=!high;numIM.visible=!high;}
lod();setInterval(()=>{try{lod();}catch(e){}},400);

for(const m of MAPS)ITEMS.push({id:"mapboard",name:"캠퍼스 안내도",x:Math.round(m.x),z:Math.round(m.z),src:"OSM tourism=information"});
API.list=()=>ITEMS.slice();API.stones=stones;API.maps=MAPS;API.backGate=backGate;
API.stats={stones:stones.length,numberSlots:nK,maps:MAPS.length,dulle:ITEMS.filter(i=>i.id==="dulle").length,bus:busN,backGate:!!backGate,chunks:CH.size,signSlots:sK,ms:Math.round(performance.now()-tb)};
API.ready=true;try{dispatchEvent(new CustomEvent("landmarks2:ready",{detail:API.list()}));}catch(e){}
console.log("[LANDMARKS2] ready",JSON.stringify(API.stats));
}
})();
