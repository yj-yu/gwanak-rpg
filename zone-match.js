/* 구역 사진 대조 디테일 (zone-match.js) — 2026-11-29 구역 사진 대조 스레드
   사용자 요청: "서울대 여기저기 전경 사진들을 인터넷에서 검색해. 그 위치를 정확히 아는 것들은 에셋으로 만들어서 넣어줘. 최대한 구역구역이 비슷하면 좋겠어"
   사진 목록(서울대 사진갤러리, 서울대 홈페이지, 위키미디어 공용), 보이는 요소, 게임과의 차이는 project/docs/zone-photos.md.
   사진 픽셀은 쓰지 않는다(전부 코드 도형). 거리뷰, 3D 지도는 보지 않는다.
   구역과 넣은 것
   - 자하연(사진 2147, 2891, 2534, 3121, 2086, 3715, 3736): 물가 자연석 호안, 높은 쪽 물가의 바위 비탈(돌 틈 개나리, 철쭉, 회양목),
     물가 벚나무와 단풍나무, 보행로 쪽 물가의 나무 말뚝 + 흰 밧줄 울타리, 일렬 분수 노즐(물줄기), 흰 오리 한 마리.
     능수버들은 2024년 벌목(사진 3715 '굿바이 능수버들', 3736 '능수버들 벌목')이라 넣지 않는다. 데크, 난간은 real-details.js 몫.
   - 사회대, 경영대 거리(2147, 3370): 16동, 83동 앞 비탈의 둥글게 다듬은 관목 무더기, 벚나무, 223동 앞 건널목 모서리 주황 차선규제봉.
   - 버들골(3554, 3143, 2609, 3136): 잔디 비탈 큰 활엽수(느티나무, 플라타너스), 길가 능수버들, 길 따라 나무 벤치(검은 주철 다리), 낮은 볼라드 등.
     풍산마당 반경 36m 는 pungsan.js 몫이라 비움.
   - 관악사(기숙사) 삼거리, 단지(홈페이지 관악학생생활관 사진, 2440, 2073): 단지 길 따라 어린 가로수(은행, 느티), 단지 안 낮은 회양목 띠.
   - 데이터사이언스대학원 942, 943동 앞 회전 광장(3035): 둥근 화단 위 다듬은 소나무, 바닥 유리 피라미드 채광창 둘.
   외벽 색, 재료(인문관 1, 2, 16, 223, 74, 72, 관악사 902~906, 글로벌생활관 915~917)는 tex/facades/facades.json 에서 바꾼다.
   성능: 종류별 InstancedMesh 하나(전체 약 12 그리기 호출, 가까운 구역 것만 채움). 0.5초마다 카메라와 구역 거리로 다시 채우고,
        구역 집합이 바뀔 때만 행렬을 다시 쓴다. 그림자는 나무 줄기, 수관만(낮음이면 끔). 저사양은 개수 60%.
   배치: 건물(__g.buildingAt), 차도, 인도, 횡단보도(Roads.blocked, isRoad, isCrosswalk), PlacementFix.okAt, OSM 보행로(campus.json r),
        물(campus.json a), 다른 모듈 자리(ZoneAssets.spots, RealDetails.spots, ASSETS.spots), 이미 씬에 있는 나무, 소품(한 번 훑음)과 겹치지 않게.
        바닥 높이는 땅 삼각형 보간 + Roads.lift. root.userData.__pfDone=1 (placement-fix.js 가 다시 옮기지 않게).
   API: window.ZoneMatch = {ready, off, stats, zones, season(s)}. ?zm=0 끄기. 이벤트 "zonematch:ready".
*/
(function(){
"use strict";
const QS=location.search;
if(/[?&]zm=0/.test(QS)){window.ZoneMatch={off:true,ready:true,stats:{}};return;}
const API=window.ZoneMatch={ready:false,off:false,stats:{},zones:[]};
const t0=performance.now();
function boot(){const G=window.__g,R=window.Roads,el=performance.now()-t0;
  if(!G||!G.scene||!G.hAt||!G.D||!G.camera)return setTimeout(boot,500);
  if(!(R&&(R.ready||R.off))&&el<40000)return setTimeout(boot,500);
  const ZA=window.ZoneAssets,RD=window.RealDetails;
  if(!((ZA&&ZA.ready)&&(RD&&RD.ready))&&el<70000)return setTimeout(boot,600);
  const work=build(G);
  let cpu=0;
  function advance(deadline){
    const start=performance.now();
    try{
      let part;
      do{part=work.next();}while(!part.done&&performance.now()<deadline);
      cpu+=performance.now()-start;
      if(part.done){
        API.stats.ms=Math.round(cpu);
        API.ready=true;
        window.dispatchEvent(new Event("zonematch:ready"));
      }
      return part.done;
    }catch(e){console.warn("[ZONE-MATCH]",e);API.error=String(e&&e.stack||e);API.ready=true;return true;}
  }
  if(window.BuildQueue?.slices)BuildQueue.slices("ZONE-MATCH",advance);
  else advance(Infinity);}
setTimeout(boot,1500);

function* build(G){
const T=THREE,scene=G.scene,D=G.D;
const R=(window.Roads&&Roads.ready&&!Roads.off&&Roads.isRoad)?window.Roads:null;
const PF=window.PlacementFix&&PlacementFix.okAt?window.PlacementFix:null;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const LOW=(window.GFX&&GFX.tier==="low")||MOBILE||(navigator.hardwareConcurrency||8)<=4||/[?&]gfx=low/.test(QS);
const DENS=LOW?0.6:1,VIS=LOW?240:400;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=20261129;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const pip=(x,z,p)=>{let o=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if(((a[1]>z)!==(b[1]>z))&&(x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]))o=!o;}return o;};
function segD(px,pz,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
const edgeD=(x,z,p)=>{let m=1e9;for(let i=0;i<p.length;i++)m=Math.min(m,segD(x,z,p[i],p[(i+1)%p.length]));return m;};

/* ───────── 땅 높이(바닥 메시와 같은 삼각형 보간) ───────── */
const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,BASE=G.BASE||40;
function gH(x,z){if(R?.groundHeight)return R.groundHeight(x,z);const u=clamp((x-X0)/(X1-X0),0,1)*(GN-1),v=clamp((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;
  const a=HV[r*GN+c],d=HV[r*GN+c+1],b=HV[(r+1)*GN+c],cc=HV[(r+1)*GN+c+1];return (fu+fv<=1?a+(d-a)*fu+(b-a)*fv:cc+(b-cc)*(1-fu)+(d-cc)*(1-fv))-BASE;}
const Y=(x,z)=>R?.lift?G.standingHeight(x,z):gH(x,z);

/* ───────── 자리 검사 ───────── */
const WATER=D.a.filter(a=>a.t==="water"&&a.p&&a.p.length>2);
const PATHS=[];
for(const r of D.r){
  yield;
  if(!/^(footway|path|pedestrian|steps|cycleway|living_street)$/.test(r.t))continue;
  const hw=r.t==="pedestrian"?2.5:r.t==="steps"?2:1.3;
  for(let i=1;i<r.p.length;i++)PATHS.push([r.p[i-1],r.p[i],hw]);
}
const PG=new Map(),pk=(x,z)=>(Math.floor(x/20))+","+(Math.floor(z/20));
for(let i=0;i<PATHS.length;i++){
  if(i%64===0)yield;
  const s=PATHS[i];
  const x0=Math.min(s[0][0],s[1][0])-4,x1=Math.max(s[0][0],s[1][0])+4,z0=Math.min(s[0][1],s[1][1])-4,z1=Math.max(s[0][1],s[1][1])+4;
  for(let gx=Math.floor(x0/20);gx<=Math.floor(x1/20);gx++)for(let gz=Math.floor(z0/20);gz<=Math.floor(z1/20);gz++){const k=gx+","+gz;if(!PG.has(k))PG.set(k,[]);PG.get(k).push(s);}}
function pathDist(x,z){const l=PG.get(pk(x,z));if(!l)return 99;let m=99;for(const s of l){const d=segD(x,z,s[0],s[1])-s[2];if(d<m)m=d;}return m;}
function nearestPathPt(x,z,maxD){const l=PG.get(pk(x,z));if(!l)return null;let best=null,bd=maxD||12;for(const s of l){const a=s[0],b=s[1];const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/L2,0,1);const px=a[0]+dx*t,pz=a[1]+dz*t;const d=Math.hypot(px-x,pz-z);if(d<bd){bd=d;best={x:px,z:pz,ux:dx/Math.sqrt(L2),uz:dz/Math.sqrt(L2),hw:s[2],d};}}return best;}
// 다른 모듈 자리
const OTHER=[];const addS=(S,m)=>{try{for(const k in S){const v=S[k];const l=Array.isArray(v)?v:(v&&v.list)||[];for(const q of l)if(Array.isArray(q)&&typeof q[0]==="number")OTHER.push([q[0],q[1],m]);}}catch(e){}};
addS(window.ZoneAssets&&ZoneAssets.spots,1.2);addS(window.RealDetails&&RealDetails.spots,1.0);addS(window.ASSETS&&ASSETS.spots,1.0);
try{for(const it of (window.RealDetails&&RealDetails.list?RealDetails.list():[]))if(it&&typeof it.x==="number")OTHER.push([it.x,it.z,2]);}catch(e){}
// 이미 씬에 있는 나무, 소품(InstancedMesh 인스턴스와 작은 Mesh, Group) 1m 칸 표시
const OCC=new Set(),minZ=Math.floor(Z0),maxZ=Math.ceil(Z1),stride=maxZ-minZ+1;
// Use one integer per 1m cell. Rows outside the map must not alias a neighbouring column.
const cell=(x,z)=>Math.round(x)*stride+Math.round(z)-minZ;
{
  const candidates=[],m4=new T.Matrix4(),v=new T.Vector3();
  // Snapshot object membership before yielding. Instance scans can then share frames with play.
  scene.traverse(o=>{
    if(o.isInstancedMesh ? o.count<20000&&o.visible : (o.isMesh||o.isGroup)&&o.parent===scene)candidates.push(o);
  });
  function mark(x,z,r){
    const cx=Math.round(x),cz=Math.round(z),n=Math.ceil(r);
    for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
      const row=cz+j;
      if(i*i+j*j<=r*r+0.5&&row>=minZ&&row<=maxZ)OCC.add((cx+i)*stride+row-minZ);
    }
  }
  for(const o of candidates){
    yield;
    if(o.isInstancedMesh){
      const big=/tree|pine|zel|cherry|crown|trunk|veg|bush/i.test(o.name||"");
      const count=o.count;
      for(let start=0;start<count;start+=64){
        yield;
        // Placement may replace a buffer while this scan yields. Borrow the
        // current slice for standard matrices only, keeping overrides intact.
        const attr=o.instanceMatrix,end=Math.min(count,o.count,start+64);
        if(start>=end)break;
        const a=o.getMatrixAt===T.InstancedMesh.prototype.getMatrixAt&&attr?.itemSize===16?
          (window.MemDiet?.batchView?.(attr)??attr.array):null;
        for(let i=start;i<end;i++){
          if(!a)o.getMatrixAt(i,m4);
          const e=a||m4.elements,j=a?i*16:0;
          if(e[j]===0&&e[j+5]===0&&e[j+10]===0)continue;
          v.set(e[j+12],e[j+13],e[j+14]);
          if(o.parent&&o.parent!==scene)v.applyMatrix4(o.parent.matrixWorld);
          mark(v.x,v.z,big?1.6:0.7);
        }
      }
    }else{
      if(o.geometry&&o.geometry.boundingSphere===null)try{o.geometry.computeBoundingSphere();}catch(e){}
      const bs=o.geometry&&o.geometry.boundingSphere;
      if(bs&&bs.radius>8)continue;
      v.setFromMatrixPosition(o.matrixWorld);
      mark(v.x,v.z,0.8);
    }
  }
}
const USED=[];const use=(x,z,r)=>USED.push([x,z,r]);
function free(x,z,r,o){o=o||{};
  if(x<X0+3||x>X1-3||z<Z0+3||z>Z1-3)return false;
  if(G.buildingAt&&G.buildingAt(x,z,(o.bpad==null?0.8:o.bpad)+r*0.5))return false;
  const k=Math.min(r,1.5)*0.8;
  for(const [dx,dz] of [[0,0],[k,0],[-k,0],[0,k],[0,-k]]){const px=x+dx,pz=z+dz;
    if(R){if(R.isRoad(px,pz)||(R.isCrosswalk&&R.isCrosswalk(px,pz)))return false;if(!o.walkOk&&R.blocked&&R.blocked(px,pz,0))return false;}
    if(!o.water&&WATER.some(a=>pip(px,pz,a.p)))return false;}
  if(PF&&!PF.okAt(x,z,Math.min(r,1.2),0.3))return false;
  if(!o.walkOk&&pathDist(x,z)<r+0.3)return false;
  for(const q of OTHER)if(Math.abs(q[0]-x)<r+q[2]&&Math.abs(q[1]-z)<r+q[2]&&Math.hypot(q[0]-x,q[1]-z)<r+q[2])return false;
  for(const q of USED)if(Math.abs(q[0]-x)<r+q[2]&&Math.hypot(q[0]-x,q[1]-z)<r+q[2])return false;
  if(!o.occOk&&OCC.has(cell(x,z)))return false;
  return true;}
function* near(x,z,r,o){
  if(free(x,z,r,o))return [x,z];
  const mx=(o&&o.max)||3;
  for(let rad=0.7;rad<=mx;rad+=0.7){
    yield;
    const n=Math.max(6,Math.round(rad*6));
    for(let i=0;i<n;i++){
      const a=i/n*6.283+rad,px=x+Math.cos(a)*rad,pz=z+Math.sin(a)*rad;
      if(free(px,pz,r,o))return [px,pz];
    }
  }
  return null;
}

/* ───────── 계절 ───────── */
const seasonNow=()=>{const s=document.body.dataset.season;if(s)return s;try{const m=new Date(2026,2,2+G.dayIdx()).getMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}catch(e){return "spring";}};
const hour=()=>{try{return G.hourOf();}catch(e){return 12;}};
// 종류별 계절 색: [봄, 여름, 가을, 겨울] (null = 겨울에 수관 숨김)
const COL={
 cherry:["#f3c9d6","#4f7a3c","#c8643a",null], maple:["#7c9a4a","#3f6b33","#b8352a",null], zel:["#86a854","#4a7436","#c9883a",null],
 plane:["#90ad5c","#4d7a38","#b59a48",null], ginkgo:["#9cbc5a","#5a8a3c","#e8c23a",null], pine:["#3f5e36","#37552f","#3c5932","#3d5835"],
 willow:["#b5cf6a","#79a04a","#c2b25a",null],
 forsythia:["#f2d23a","#5d8a3e","#8a8a3c","#7a6a52"], azalea:["#d8458f","#4b7238","#9a4a35","#5a4a3c"], box:["#4e7a3a","#3f6a31","#476e36","#3e6232"],
 roundShrub:["#5f8f42","#4a7a37","#7a7a3a","#4f6a3c"],
};
const SI={spring:0,summer:1,autumn:2,winter:3};

/* ───────── 종류(InstancedMesh 하나씩) ───────── */
function mergeBoxes(list){// list: [color, x,y,z, sx,sy,sz, ry]
  const pos=[],nor=[],col=[],idx=[];const c=new T.Color();const box=new T.BoxGeometry(1,1,1);const bp=box.attributes.position,bn=box.attributes.normal,bi=box.index;
  const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3();
  for(const b of list){c.set(b[0]);m.compose(new T.Vector3(b[1],b[2],b[3]),q.setFromEuler(new T.Euler(b[8]||0,b[7]||0,b[9]||0)),new T.Vector3(b[4],b[5],b[6]));nm.getNormalMatrix(m);const o=pos.length/3;
    for(let i=0;i<bp.count;i++){v.fromBufferAttribute(bp,i).applyMatrix4(m);n.fromBufferAttribute(bn,i).applyMatrix3(nm).normalize();pos.push(v.x,v.y,v.z);nor.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b);}
    for(let i=0;i<bi.count;i++)idx.push(o+bi.getX(i));}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("normal",new T.Float32BufferAttribute(nor,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setIndex(idx);return g;}
// 벤치(버들골 사진 3554: 나무 좌판 + 등판, 검은 주철 다리), 길이 1.8m
const benchGeo=mergeBoxes([
 ["#8a6040",0,0.45,0,1.8,0.05,0.13],["#8a6040",0,0.45,0.15,1.8,0.05,0.13],["#8a6040",0,0.45,-0.15,1.8,0.05,0.13],
 ["#7d5638",0,0.68,-0.24,1.8,0.1,0.04,0,-0.25],["#7d5638",0,0.85,-0.27,1.8,0.1,0.04,0,-0.25],
 ["#222222",-0.78,0.23,0,0.06,0.46,0.5],["#222222",0.78,0.23,0,0.06,0.46,0.5],["#222222",-0.78,0.62,-0.25,0.06,0.5,0.05,0,-0.25],["#222222",0.78,0.62,-0.25,0.06,0.5,0.05,0,-0.25],
 ["#222222",-0.78,0.55,0.12,0.06,0.04,0.36],["#222222",0.78,0.55,0.12,0.06,0.04,0.36]]);
// 볼라드 등(3554_8: 길가 낮은 검은 기둥 등)
const bollGeo=mergeBoxes([["#2a2c2e",0,0.4,0,0.16,0.8,0.16],["#3a3d40",0,0.84,0,0.2,0.08,0.2],["#e8e2cc",0,0.72,0,0.17,0.12,0.17]]);
// 흰 오리(2534: 자하연 오리)
const duckGeo=mergeBoxes([["#f4f2ec",0,0.12,0,0.22,0.16,0.36],["#f4f2ec",0,0.3,0.16,0.12,0.16,0.12],["#f0a23a",0,0.29,0.26,0.06,0.04,0.1],["#202020",0.05,0.33,0.19,0.02,0.02,0.02],["#202020",-0.05,0.33,0.19,0.02,0.02,0.02],["#ecebe4",0,0.2,-0.18,0.14,0.08,0.1]]);
// 다듬은 소나무(3035: 층층이 납작한 잎 덩이)
const ICO1=new T.IcosahedronGeometry(0.5,1),ICO0=new T.IcosahedronGeometry(0.5,0);
const K={};const MATL=(o)=>new T.MeshLambertMaterial(o);
const lampMat=MATL({vertexColors:true,emissive:0xffe7b0,emissiveIntensity:0});
function kind(name,geo,mat,shadow){K[name]={name,geo,mat,shadow:!!shadow&&!LOW,inst:[],im:null};return K[name];}
kind("trunk",new T.CylinderGeometry(0.42,0.55,1,7).translate(0,0.5,0),MATL({color:"#ffffff"}),true);
kind("crown",WoodlandTrees.geometry("broad",1,1,true),WoodlandTrees.material("broad"),true);
kind("pineCrown",WoodlandTrees.geometry("pine",1,1,true),WoodlandTrees.material("pine"),true);
kind("skirt",WoodlandTrees.geometry("willow",1,1,true).clone().translate(0,-.5,0),WoodlandTrees.material("willow"),false);
kind("shrub",ICO1,MATL({color:"#ffffff"}),false);
kind("rock",ICO0,MATL({color:"#ffffff",flatShading:true}),false);
kind("post",new T.CylinderGeometry(0.09,0.1,1,6).translate(0,0.5,0),MATL({color:"#6b4a30"}),false);
kind("rope",new T.CylinderGeometry(0.028,0.028,1,4).rotateX(Math.PI/2),MATL({color:"#ece8dc"}),false);
kind("bench",benchGeo,MATL({vertexColors:true}),false);
kind("boll",bollGeo,lampMat,false);
kind("delin",new T.CylinderGeometry(0.05,0.07,1,6).translate(0,0.5,0),MATL({color:"#f07a2a"}),false);
kind("pyr",new T.ConeGeometry(0.71,1,4).rotateY(Math.PI/4).translate(0,0.5,0),new T.MeshStandardMaterial({color:"#9fc4d8",metalness:0.6,roughness:0.15,transparent:true,opacity:0.82,envMap:(window.Render&&Render.envMap)||null}),false);
kind("curb",new T.BoxGeometry(1,1,1).translate(0,0.5,0),MATL({color:"#c9c5bc"}),false);
kind("jet",new T.CylinderGeometry(0.02,0.11,1,6,1,true).translate(0,0.5,0),new T.MeshBasicMaterial({color:"#e9f4f8",transparent:true,opacity:0.55,depthWrite:false}),false);
const M4=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),S=new T.Vector3(),UP=new T.Vector3(0,1,0);
let curZ=null;// 지금 만드는 구역
function add(k,x,y,z,sx,sy,sz,ry,col,extra){const m=new T.Matrix4();E.set((extra&&extra.rx)||0,ry||0,(extra&&extra.rz)||0,"YXZ");Q.setFromEuler(E);m.compose(new T.Vector3(x,y,z),Q.clone(),new T.Vector3(sx,sy,sz));
  K[k].inst.push({z:curZ,m,col:col||null,sp:(extra&&extra.sp)||null,s:[sx,sy,sz]});curZ.n[k]=(curZ.n[k]||0)+1;}
// 나무 한 그루: sp 수종, h 높이
function tree(sp,x,z,h){if(window.Survey?.cut("tree",x,z))return;const y=gH(x,z)-0.1;const tr=sp==="pine"?0.16:sp==="willow"?0.2:0.16;const th=sp==="willow"?h*0.42:sp==="pine"?h*0.5:h*0.48;
  add("trunk",x,y,z,tr*h*0.5,th,tr*h*0.5,rnd()*6.28,sp==="plane"?"#9c958a":sp==="cherry"?"#4a3830":"#5b4a3c");
  const cw=sp==="zel"||sp==="plane"?h*0.75:sp==="cherry"?h*0.7:sp==="maple"?h*0.55:sp==="ginkgo"?h*0.38:sp==="willow"?h*0.62:h*0.5;
  if(sp==="willow"){add("crown",x,y+h*0.82,z,cw,h*0.42,cw,0,null,{sp});add("skirt",x,y+h*0.86,z,cw*0.95,h*0.62,cw*0.95,rnd()*6.28,null,{sp});}
  else if(sp==="ginkgo"){add("crown",x,y+h*0.62,z,cw,h*0.7,cw,0,null,{sp});}
  else if(sp==="pine"){// 층층이 납작한 잎 덩이
    for(let i=0;i<3;i++){const a=rnd()*6.28,o=i?h*0.18:0;add("pineCrown",x+Math.cos(a)*o,y+h*(0.55+i*0.16),z+Math.sin(a)*o,h*(0.6-i*0.14),h*0.2,h*(0.55-i*0.13),rnd()*3,null,{sp});}}
  else{add("crown",x,y+th+cw*0.32,z,cw,cw*0.72,cw,rnd()*6.28,null,{sp});if(h>7){const a=rnd()*6.28;add("crown",x+Math.cos(a)*cw*0.3,y+th+cw*0.5,z+Math.sin(a)*cw*0.3,cw*0.6,cw*0.5,cw*0.6,0,null,{sp});}}
  use(x,z,Math.max(1.2,cw*0.35));}
function shrub(sp,x,z,s,y0){const y=(y0!=null?y0:Y(x,z))-0.05;add("shrub",x,y+s*0.28,z,s*(0.9+rnd()*0.3),s*0.62,s*(0.9+rnd()*0.3),rnd()*6.28,null,{sp});}
function rock(x,z,s,y0){const y=y0!=null?y0:gH(x,z);const v=rnd();const c=v<0.35?"#8d877c":v<0.7?"#7a756b":"#9b9488";add("rock",x,y+s*0.18,z,s*(1+rnd()*0.4),s*(0.6+rnd()*0.3),s*(0.9+rnd()*0.4),rnd()*6.28,c,{rx:(rnd()-0.5)*0.4,rz:(rnd()-0.5)*0.4});}

const ZONES=[];
function* zone(id,name,c,Rr,fn){
  const z={id,name,c,R:Rr,n:{},src:[]};
  curZ=z;
  try{yield* fn(z);}catch(e){console.warn("[ZONE-MATCH] zone",id,e);z.err=String(e);}
  ZONES.push(z);
}

/* ═════════ 1) 자하연 ═════════ */
const JA=(D.a.find(a=>a.n==="자하연")||{p:[[76.3,144.6],[88.3,158],[109.2,165.5],[117,153],[86.4,131.4]]}).p;
let DUCK=null;
yield* zone("jaha","자하연",[97,150],70,function*(z){
  z.src=["2147","2891","2534","3121","2086","3715","3736"];
  const lm=window.Landmarks&&Landmarks._dbg&&Landmarks._dbg.LMS&&Landmarks._dbg.LMS.find(s=>s.id==="jaha");
  const cx=JA.reduce((s,p)=>s+p[0],0)/JA.length,cz=JA.reduce((s,p)=>s+p[1],0)/JA.length;const level=lm?.level??window.Jahayeon?.waterY??(gH(cx,cz)-0.03);
  // 데크 변(real-details: JA[1]→JA[2])은 건너뜀
  const deckA=JA[1],deckB=JA[2];const onDeck=(x,z)=>segD(x,z,deckA,deckB)<2.6;
  let nRock=0,nFence=0,nSl=0;let prevPost=null;
  for(let i=0;i<JA.length;i++){const a=JA[i],b=JA[(i+1)%JA.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;let nx=-uz,nz=ux;
    if(pip((a[0]+b[0])/2+nx*1.2,(a[1]+b[1])/2+nz*1.2,JA)){nx=-nx;nz=-nz;}// nx 바깥(물 밖)
    const isDeck=(a===deckA&&b===deckB);if(isDeck){prevPost=null;continue;}
    for(let t=0.4;t<L-0.2;t+=0.85){yield;const x=a[0]+ux*t,zz=a[1]+uz*t;if(onDeck(x,zz))continue;
      // 물가 자연석 호안: 물 쪽으로 반쯤 걸친 돌
      const s=0.55+rnd()*0.55;const rx=x-nx*0.15,rz=zz-nz*0.15;if(R&&R.blocked&&R.blocked(rx+nx*0.6,rz+nz*0.6,0))continue;
      rock(rx,rz,s,Math.min(gH(rx,rz),level+0.25)-0.05);nRock++;
      // 보행로가 가까운 물가(사진 3121, 3736): 나무 말뚝 + 흰 밧줄
      const pd=pathDist(x+nx*1.2,zz+nz*1.2);const px=x+nx*1.0,pz=zz+nz*1.0;
      if(pd<3.2&&Math.round(t/0.85)%2===0&&!(G.buildingAt&&G.buildingAt(px,pz,0.3))&&!(R&&(R.isRoad(px,pz)||(R.isCrosswalk&&R.isCrosswalk(px,pz))))&&!WATER.some(w=>pip(px,pz,w.p))){const y=Y(px,pz);add("post",px,y-0.05,pz,1,0.95,1,0);
        if(prevPost&&Math.hypot(prevPost[0]-px,prevPost[1]-pz)<2.4){const mx=(px+prevPost[0])/2,mz=(pz+prevPost[1])/2,l=Math.hypot(px-prevPost[0],pz-prevPost[1]);const ry=Math.atan2(px-prevPost[0],pz-prevPost[1]);
          add("rope",mx,(y+prevPost[2])/2+0.62,mz,1,1,l,ry,null,{rx:-Math.atan2(y-prevPost[2],l)});add("rope",mx,(y+prevPost[2])/2+0.62-0.12,mz,1,1,l*1.02,ry,null,{rx:-Math.atan2(y-prevPost[2],l)});}
        prevPost=[px,pz,y];nFence++;use(px,pz,0.2);}
      else if(pd>=3.2){prevPost=null;
        // 보행로에서 먼 높은 물가: 바위 비탈 + 개나리, 철쭉, 회양목(사진 2147, 2891, 3121)
        for(let k=0;k<2;k++){const o=1.4+rnd()*3.6;const qx=x+nx*o+ux*(rnd()-0.5)*0.8,qz=zz+nz*o+uz*(rnd()-0.5)*0.8;if(!free(qx,qz,0.5,{occOk:true}))continue;
          if(rnd()<0.45){rock(qx,qz,0.5+rnd()*0.5);nSl++;}else{const r2=rnd();shrub(r2<0.42?"forsythia":r2<0.8?"azalea":"box",qx,qz,0.9+rnd()*0.8);nSl++;}use(qx,qz,0.45);}}}
  }
  // 물가 나무: 벚나무(봄 꽃, 2147, 3121), 단풍나무(가을, 2086). 물가에서 3~10m, 보행로 밖
  let nT=0;const want=Math.round(11*DENS);
  for(let i=0;i<260&&nT<want;i++){if(i%8===0)yield;const e=Math.floor(rnd()*JA.length),a=JA[e],b=JA[(e+1)%JA.length];if(a===deckA&&b===deckB)continue;const t=rnd();const x0=a[0]+(b[0]-a[0])*t,z0=a[1]+(b[1]-a[1])*t;
    const ang=rnd()*6.283,d=3+rnd()*8;const x=x0+Math.cos(ang)*d,zz=z0+Math.sin(ang)*d;if(pip(x,zz,JA)||edgeD(x,zz,JA)<2.5)continue;if(!free(x,zz,1.4))continue;
    const sp=nT%3===2?"maple":"cherry";tree(sp,x,zz,sp==="cherry"?6.5+rnd()*2.5:5+rnd()*2);nT++;}
  // 일렬 분수 노즐(사진 2147, 3121: 연못 가운데 한 줄로 8~10개 물줄기)
  const f1=[91.6,147.5],f2=[103.8,154.5];const fl=Math.hypot(f2[0]-f1[0],f2[1]-f1[1]);let nJ=0;
  for(let t=-0.15;t<=1.15;t+=0.13){const x=f1[0]+(f2[0]-f1[0])*t,zz=f1[1]+(f2[1]-f1[1])*t;if(!pip(x,zz,JA))continue;add("jet",x,level,zz,1,1.1+0.5*Math.sin(t*9),1,0);nJ++;}
  z.jet=nJ;z.level=level;
  // 흰 오리(2534 '자하연에 사는 오리')
  const dm=new T.Mesh(duckGeo,MATL({vertexColors:true}));dm.visible=false;dm.userData.__pfDone=1;DUCK={m:dm,level,ph:rnd()*6};
  z.rocks=nRock;z.fence=nFence;z.slope=nSl;z.trees=nT;});

/* ═════════ 2) 사회대, 경영대 거리 ═════════ */
yield* zone("socbiz","사회대 16동, 83동 앞",[30,-170],90,function*(z){
  z.src=["2147"];const b16=G.BYDONG&&G.BYDONG.get("16"),b83=G.BYDONG&&G.BYDONG.get("83");let nS=0,nT=0;
  for(const b of [b16,b83]){if(!b)continue;const d=b.door!=null&&G.NODES[b.door]?G.NODES[b.door]:b.c;
    // 출입구 앞 보행로 가장자리를 따라 둥근 관목 무더기(사진 2147_0, 2147_1: 경사 화단의 둥근 회양목, 철쭉)
    for(let i=0;i<120&&nS<Math.round(36*DENS);i++){if(i%8===0)yield;const a=rnd()*6.283,r=6+rnd()*22;const x=d[0]+Math.cos(a)*r,zz=d[1]+Math.sin(a)*r;const pp=nearestPathPt(x,zz,5);if(!pp)continue;
      const side=((x-pp.x)*-pp.uz+(zz-pp.z)*pp.ux)>0?1:-1;const qx=pp.x-pp.uz*side*(pp.hw+0.9),qz=pp.z+pp.ux*side*(pp.hw+0.9);if(!free(qx,qz,0.6))continue;
      shrub(rnd()<0.6?"roundShrub":"azalea",qx,qz,1.0+rnd()*0.6);use(qx,qz,0.7);nS++;}
    for(let i=0;i<80&&nT<Math.round(6*DENS);i++){if(i%8===0)yield;const a=rnd()*6.283,r=10+rnd()*24;const x=d[0]+Math.cos(a)*r,zz=d[1]+Math.sin(a)*r;if(!free(x,zz,1.6))continue;tree("cherry",x,zz,6+rnd()*2);nT++;}}
  z.shrubs=nS;z.trees=nT;});
// 223 우석경제관 앞 건널목 모서리 주황 차선규제봉(사진 3370_0)
yield* zone("ws223","우석경제관 앞",[400,-372],60,function*(z){z.src=["3370"];const b=G.BYDONG&&G.BYDONG.get("223");if(!b||!R||!R.crossings)return;let best=null;
  try{for(const c of R.crossings()){const cx=c.x!=null?c.x:c[0],cz=c.z!=null?c.z:c[1];const d=Math.hypot(cx-b.c[0],cz-b.c[1]);if(d<70&&(!best||d<best.d))best={c,d};}}catch(e){}
  // The August 2026 crossing view shows a wedge of box hedges around the
  // lecture-hall columns. The entrance stairs run along its left edge.
  const [a,c]=b.p.slice(4,6),w=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/w,uz=(c[1]-a[1])/w;
  const bed=(s,d)=>[a[0]+ux*s-uz*d,a[1]+uz*s+ux*d],limit=s=>5.05-.37*(s-5.25);
  for(let s=5.65;s<15;s+=.85){yield;
    for(let d=.55;d<limit(s)-.28;d+=.91){
      const [x,z]=bed(s,d);
      if(R.isRoad(x,z)||R.isSidewalk?.(x,z))continue;
      const h=.83+.18*Math.cos(s*2.1+d);
      add("shrub",x,gH(x,z)+h*.37,z,1.04,h,1.12,s+d,null,{sp:"box"});
    }
    const A=bed(s-.42,limit(s-.42)),C=bed(s+.43,limit(s+.43));
    const x=(A[0]+C[0])/2,zz=(A[1]+C[1])/2;
    if(!R.isRoad(x,zz))add("curb",x,gH(x,zz)-.045,zz,Math.hypot(C[0]-A[0],C[1]-A[1])+.015,.24,.18,
      -Math.atan2(C[1]-A[1],C[0]-A[0]));
  }
  for(const [s,d,h] of [[6.2,.45,3.8],[10.8,.68,2.7],[14.1,.16,3.2]]){
    const [x,z]=bed(s,d),y=gH(x,z);
    if(R.isRoad(x,z)||window.Survey?.cut("tree",x,z))continue;
    add("trunk",x,y-.05,z,.22,h*.66,.22,0,"#60503f");
    add("crown",x,y+h*.71,z,h*.64,h*.66,h*.58,s,null,{sp:"zel"});
  }
  // 양 끝의 철제 볼라드와 표지 자리를 남기고 서쪽 연석을 따라 놓는다.
  // 비스듬한 횡단보도는 보도 칸과 겹치므로 중앙에서 원을 그리면 통로를 막는다.
  const bank=best?.c.banks?.[0];if(!bank||!best.c.dir)return;
  const [tx,tz]=best.c.dir,half=best.c.width/2;let n=0;
  for(const gap of [-2.45,-4.2,-5.95,3.2,4.95]){
    const along=gap+Math.sign(gap)*half;
    const x=bank[0]+tx*along+tz*.55,zz=bank[1]+tz*along-tx*.55;
    if(!R.isSidewalk?.(x,zz)||R.isCrosswalk?.(x,zz)||R.isRoad(x,zz)||!R.isRoad(x-tz*.9,zz+tx*.9))continue;
    if(G.buildingAt?.(x,zz,.2)||USED.some(q=>Math.hypot(q[0]-x,q[1]-zz)<1.6))continue;
    add("delin",x,Y(x,zz),zz,1,.75,1,0);use(x,zz,.2);n++;
  }
  z.delin=n;});

/* ═════════ 3) 버들골 둘레 ═════════ */
const PUNG=[393.6,402.2];
yield* zone("budle","버들골",[446,420],180,function*(z){
  z.src=["3554","3143","2609","3136"];const BP=(D.a.find(a=>a.n==="버들골")||{}).p;if(!BP)return;
  const minX=Math.min(...BP.map(p=>p[0]))-14,maxX=Math.max(...BP.map(p=>p[0]))+14;
  const minZ=Math.min(...BP.map(p=>p[1]))-14,maxZ=Math.max(...BP.map(p=>p[1]))+14;
  const inP=(x,zz)=>pip(x,zz,BP)&&Math.hypot(x-PUNG[0],zz-PUNG[1])>38;
  // 잔디 비탈의 큰 활엽수 몇 그루(3554_0~3: 넓게 흩어진 느티나무, 플라타너스, 아래 벤치)
  let nT=0;const wantT=Math.round(14*DENS);for(let i=0;i<500&&nT<wantT;i++){if(i%8===0)yield;const x=345+rnd()*195,zz=205+rnd()*440;if(!inP(x,zz)||edgeD(x,zz,BP)<6)continue;if(!free(x,zz,3.2))continue;
    if(USED.some(q=>q[2]>1.5&&Math.hypot(q[0]-x,q[1]-zz)<16))continue;tree(rnd()<0.6?"zel":"plane",x,zz,10+rnd()*4);nT++;}
  // 길가: 능수버들(3554_5, 3554_6), 길 따라 벤치(3554_0~3, 3554_8), 볼라드 등(3554_8), 단풍 가로수 줄(3143_7, 3143_8)
  let nW=0,nB=0,nL=0,nR=0;const step=LOW?14:9;
  for(let i=0;i<PATHS.length;i++){
    if(i%64===0)yield;
    const s=PATHS[i],a=s[0],b=s[1],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
    if(mx<minX||mx>maxX||mz<minZ||mz>maxZ)continue;
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(L<4||(!pip(mx,mz,BP)&&edgeD(mx,mz,BP)>14)||Math.hypot(mx-PUNG[0],mz-PUNG[1])<40)continue;
    const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
    for(let t=step*rnd();t<L;t+=step){yield;const x=a[0]+ux*t,zz=a[1]+uz*t;const sd=((Math.floor(t/step)+nL)%2)?1:-1;const nx=-uz*sd,nz=ux*sd;
      // 볼라드 등: 길 가장자리 0.5m
      {const qx=x+nx*(s[2]+0.45),qz=zz+nz*(s[2]+0.45);if(free(qx,qz,0.15,{occOk:true})){add("boll",qx,Y(qx,qz)-0.02,qz,1,1,1,0);use(qx,qz,0.25);nL++;}}
      const r=rnd();
      // 벤치: 다른 나무 갈래와 따로 굴리고, 길 가장자리에서 1.5, 2.1, 2.8m 와 반대쪽까지 차례로 찾는다(예전엔 한 자리만 봐서 거의 못 놓였다)
      let benched=false;if(rnd()<0.3&&nB<Math.round(16*DENS)){for(const sg of [1,-1]){for(const off of [1.5,2.1,2.8]){const qx=x+nx*sg*(s[2]+off),qz=zz+nz*sg*(s[2]+off);
        if(free(qx,qz,0.7,{occOk:true})){add("bench",qx,Y(qx,qz),qz,1,1,1,Math.atan2(ux,uz)+(sd*sg>0?Math.PI/2:-Math.PI/2)+Math.PI);use(qx,qz,1.1);nB++;benched=true;break;}}if(benched)break;}}
      if(benched){}
      else if(r<0.42&&nW<Math.round(10*DENS)){const qx=x+nx*(s[2]+3.2),qz=zz+nz*(s[2]+3.2);if(free(qx,qz,2.2)){tree("willow",qx,qz,8+rnd()*3);nW++;}}
      else if(r<0.62&&nR<Math.round(14*DENS)){const qx=x+nx*(s[2]+2.4),qz=zz+nz*(s[2]+2.4);if(free(qx,qz,1.5)){tree(rnd()<0.6?"maple":"zel",qx,qz,7+rnd()*2.5);nR++;}}}}
  z.trees=nT;z.willow=nW;z.bench=nB;z.boll=nL;z.row=nR;});

/* ═════════ 4) 관악사 삼거리, 단지 길 ═════════ */
yield* zone("dorm","관악사 삼거리, 단지",[590,0],260,function*(z){
  z.src=["snu.ac.kr dorm","2440","2073","3751"];
  // 단지 길 따라 어린 가로수(2440: 길가 은행나무 줄, 2073_1: 단지 보행로 가로수)와 낮은 회양목 띠
  let nT=0,nH=0;const BB=[470,-460,740,220];
  for(const r of D.r){yield;if(!/^(service|residential|tertiary|unclassified|secondary)$/.test(r.t))continue;
    for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<6)continue;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(mx<BB[0]||mx>BB[2]||mz<BB[1]||mz>BB[3])continue;
      const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
      for(let t=4;t<L-3;t+=LOW?16:11){yield;const x=a[0]+ux*t,zz=a[1]+uz*t;for(const sd of [1,-1]){
        // 차도 가장자리에서 바깥으로 나가며 인도 바깥 첫 땅을 찾는다
        let q=null;for(let o=3;o<11;o+=0.5){const qx=x-uz*sd*o,qz=zz+ux*sd*o;if(R&&(R.isRoad(qx,qz)||(R.isSidewalk&&R.isSidewalk(qx,qz))))continue;q=[qx,qz];break;}
        if(!q||!free(q[0]+(-uz*sd)*0.9,q[1]+ux*sd*0.9,1.2))continue;const qx=q[0]-uz*sd*0.9,qz=q[1]+ux*sd*0.9;
        // The 921 entrance apron is open. Its mature tree stands across the edge
        // of the service lane, instead of in the middle of the approach.
        if(Math.hypot(qx-717.8,qz+164.9)<4.1||Math.hypot(qx-708,qz+172)<5)continue;
        tree(mx<600&&mz<-250?"ginkgo":"zel",qx,qz,mx<600&&mz<-250?6+rnd()*1.5:6.5+rnd()*2);nT++;
        // 나무 사이 회양목 띠(같은 땅 띠)
        for(const k of [-3,3]){const hx=qx+ux*k,hz=qz+uz*k;if(free(hx,hz,0.5)){shrub("box",hx,hz,0.8);use(hx,hz,0.5);nH++;}}}}}}
  tree("zel",708,-172,13.8);
  z.trees=nT+1;z.hedge=nH;});

/* ═════════ 5) 데이터사이언스대학원(942, 943) 앞 회전 광장 ═════════ */
yield* zone("ds","데이터사이언스대학원 앞",[850,-445],90,function*(z){
  z.src=["3035"];const a=G.BYDONG&&G.BYDONG.get("942"),b=G.BYDONG&&G.BYDONG.get("943");if(!a||!b)return;
  // 두 동 출입구 가운데 쪽 빈 땅 → 둥근 화단(경계석) + 다듬은 소나무 셋 + 유리 피라미드 둘
  const da=a.door!=null&&G.NODES[a.door]?G.NODES[a.door]:a.c,db=b.door!=null&&G.NODES[b.door]?G.NODES[b.door]:b.c;const c0=[(da[0]+db[0])/2,(da[1]+db[1])/2];
  let ctr=null;for(let rr=0;rr<30&&!ctr;rr+=2)for(let k=0;k<12&&!ctr;k++){if(k===0)yield;const x=c0[0]+Math.cos(k/12*6.283)*rr,zz=c0[1]+Math.sin(k/12*6.283)*rr;if(free(x,zz,4.6))ctr=[x,zz];}
  if(!ctr)return;const y=gH(ctr[0],ctr[1]);
  for(let k=0;k<24;k++){const t=k/24*6.283,x=ctr[0]+Math.cos(t)*4,zz=ctr[1]+Math.sin(t)*4;add("curb",x,y-0.1,zz,1.1,0.45,0.35,t+Math.PI/2);}
  tree("pine",ctr[0],ctr[1],4.2);tree("pine",ctr[0]+2,ctr[1]-1.5,3.2);tree("pine",ctr[0]-2.1,ctr[1]+1.2,3.4);
  for(const s of [[1,0.6],[-1,-0.6]]){const p=yield* near(ctr[0]+s[0]*8,ctr[1]+s[1]*8,1.5,{max:6});if(!p)continue;const yy=gH(p[0],p[1]);add("curb",p[0],yy-0.1,p[1],3,0.5,3,0.3);add("pyr",p[0],yy+0.4,p[1],2.6,1.6,2.6,0.3);use(p[0],p[1],1.8);}
  use(ctr[0],ctr[1],4.6);});

/* ───────── InstancedMesh 만들기, 거리별 채우기, 계절 색 ───────── */
// The camera and season callbacks keep this scope alive. The placement scans are finished.
PG.clear();OCC.clear();PATHS.length=OTHER.length=USED.length=0;
const root=new T.Group();root.name="zone-match";root.userData.__pfDone=1;
const col=new T.Color();let SEA=seasonNow();
for(const k in K){
  yield;
  const kd=K[k];if(!kd.inst.length)continue;const im=new T.InstancedMesh(kd.geo,kd.mat,kd.inst.length);im.name="zm-"+k;im.count=0;im.frustumCulled=false;im.castShadow=kd.shadow;im.receiveShadow=k!=="jet"&&k!=="pyr";
  im.instanceMatrix.setUsage(T.DynamicDrawUsage);if(kd.inst.some(q=>q.col||q.sp))im.instanceColor=new T.InstancedBufferAttribute(new Float32Array(kd.inst.length*3),3);im.userData.__pfDone=1;kd.im=im;root.add(im);}
const HIDE=new T.Matrix4().makeScale(0,0,0);
function fill(active){for(const k in K){const kd=K[k],im=kd.im;if(!im)continue;let n=0;
  for(const q of kd.inst){if(!active.has(q.z))continue;let m=q.m;
    if(q.sp){const c=COL[q.sp]||COL.zel;const h=c[SI[SEA]];if(h==null){m=HIDE;col.set("#000");}else col.set(h);
      if(SEA==="winter"&&q.sp==="pine")col.lerp(new T.Color("#e9eef2"),0.25);}
    else if(q.col)col.set(q.col);else col.set("#ffffff");
    if(k==="crown"&&q.sp&&SEA==="autumn"&&rnd()<0.3)col.offsetHSL(0.02,0,0.04);
    if(k==="crown"||k==="skirt"||k==="pineCrown")WoodlandTrees.tint(col);
    im.setMatrixAt(n,m);if(im.instanceColor)im.setColorAt(n,col);n++;}
  im.count=n;im.visible=n>0;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;}}
let ACT=new Set(),key="";
function lod(force){const c=G.camera.position;const act=new Set();for(const z of ZONES){const d=Math.hypot(c.x-z.c[0],c.z-z.c[1])-z.R;if(d<VIS)act.add(z);}
  const k2=[...act].map(z=>z.id).join(",");if(k2!==key||force){key=k2;ACT=act;fill(act);}
  const h=hour();lampMat.emissiveIntensity=(h<6.3||h>=18.3)?1.1:0;}
lod(true);
if(DUCK)scene.add(DUCK.m);
scene.add(root);
let last=performance.now(),acc=0,accS=0;
function tick(now){if(document.hidden){last=now;requestAnimationFrame(tick);return;}
  const dt=Math.min(0.1,(now-last)/1000);last=now;acc+=dt;accS+=dt;
  try{if(acc>0.5){acc=0;lod(false);}if(accS>3){accS=0;const s=seasonNow();if(s!==SEA){SEA=s;fill(ACT);API.stats.season=SEA;}}
    if(DUCK){const c=G.camera.position;const vis=Math.hypot(c.x-97,c.z-150)<170;DUCK.m.visible=vis;if(vis){const sp=Math.max(0,G.speed||0);DUCK.ph+=dt*0.06*Math.min(sp,3);const t=DUCK.ph;
      const x=97+Math.cos(t)*6.5,zz=148+Math.sin(t*1.3)*3.5;DUCK.m.position.set(x,DUCK.level-0.02+Math.sin(now/700)*0.01,zz);DUCK.m.rotation.y=Math.atan2(-Math.sin(t)*6.5,Math.cos(t*1.3)*3.5*1.3);}}
    const jt=K.jet.im;if(jt&&jt.visible&&ACT.size){/* 물줄기 흔들림: 재질 투명도만 */jt.material.opacity=0.45+0.12*Math.sin(now/260);}
  }catch(e){if(!API._err){API._err=String(e);console.warn("[ZONE-MATCH] tick",e);}}
  requestAnimationFrame(tick);}
requestAnimationFrame(tick);

/* ───────── API ───────── */
const counts={};for(const k in K)counts[k]=K[k].inst.length;
API.zones=ZONES.map(z=>({id:z.id,name:z.name,c:z.c,R:z.R,n:z.n,src:z.src,err:z.err,info:Object.fromEntries(Object.entries(z).filter(([k,v])=>typeof v==="number"&&!["R"].includes(k)))}));
API.stats={counts,drawCalls:Object.values(K).filter(k=>k.im).length,season:SEA,low:LOW};
API.season=s=>{SEA=s||seasonNow();fill(ACT);API.stats.season=SEA;};

}
})();
