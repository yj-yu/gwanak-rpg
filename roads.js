/* roads.js — 실제 차도, 인도, 횡단보도 (2026-11-29, 도로, 보도 스레드)
   자료: campus.json 의 OSM 길(D.r) + road-survey.js(OSM 차로·보도·횡단보도·방지턱 태그, tools/build_roads.py 로 생성)
         + 75·301·302동 지상 사진(project/docs/building-survey.md). © OpenStreetMap contributors (ODbL)
   차도와 인도, 횡단보도, 도색과 가로수를 만들고 보행망을 연결한다.
   ?roads=0 끄기 / ?roads=nograph 보행망 유지 / ?roadedge=0 경계석 끄기
   구현 개요는 project/memory/gwanak-perf.md의 BUG-948 참조.
   API: window.Roads = { ready, stats, isRoad(x,z,majorOnly), isSidewalk(x,z), isCrosswalk(x,z), crossings(), roadAt(x,z),
                         drivingRoute(ax,az,bx,bz), laneOffset(edge|{ax,az,bx,bz}, lane), offsetPath(pts,lane), lift(x,z), treeSpots(), setWet(k|null), wet() } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const qs=new URLSearchParams(location.search),MODE=qs.get("roads");
const API=window.Roads={ready:false,off:false,stats:{}};
// 도로가 준비되면 부를 일(식생 정리 등). 준비 전에 불러도 줄 세워 뒀다가 부른다. ?roads=0 이면 부르지 않는다
const RQ=[];API.whenReady=fn=>{if(API.ready&&!API.error){try{fn(API);}catch(e){console.warn("[ROADS] whenReady",e);}}else RQ.push(fn);};
API.blocked=()=>false;API.clearInstances=()=>0;
if(MODE==="0"){API.off=true;return;}
const MOBILE=window.__isMobile??(!!window.__isMobile||/Android|iPhone|iPad/i.test(navigator.userAgent));
const LOW=qs.get("gfx")==="low"||MOBILE; // 품질 낮음: 먼 칸 더 일찍 숨김, 가로수 그림자 끔
const CURB=0.15,LIFT=0.05,MLIFT=0.075,STEP=4;
const CAR=/trunk|primary|secondary|tertiary|residential|living|unclassified|service/;
const key=(x,z)=>Math.round(x*2)+","+Math.round(z*2);

// 69동 실험동물자원관리원: OSM 계단 중심선 양 끝의 차도 폭을 빼고 보행 구간을 정한다.
const animalStair={lowerRoad:[112.1,527.3],upperRoad:[129.8,528.7],
  start:[115.55,527.57],end:[127.30,528.50],width:4.10};
{
  const s=animalStair,dx=s.end[0]-s.start[0],dz=s.end[1]-s.start[1];
  s.length=Math.hypot(dx,dz);s.ux=dx/s.length;s.uz=dz/s.length;
  s.point=t=>[s.start[0]+s.ux*t,s.start[1]+s.uz*t];
  s.distance=(x,z)=>(x-s.start[0])*s.ux+(z-s.start[1])*s.uz;
  s.contains=(x,z,pad=0,ends=pad)=>{if(x<113||x>131||z<524||z>533)return false;
    const t=s.distance(x,z),v=-(x-s.start[0])*s.uz+(z-s.start[1])*s.ux;
    return t>=-ends&&t<=s.length+ends&&Math.abs(v)<=s.width/2+pad;};
  API.animalStairFor=(a,b)=>Math.abs((a[0]+b[0])/2-120.95)<.12&&Math.abs((a[1]+b[1])/2-528)<.12?s:null;
  API.animalStair=s;
}
function* start(G,clock){
const t0=clock();
const D=G.D,[X0,Z0,X1,Z1]=D.bounds;
const survey=window.CampusRoadSurvey||{ways:{},calming:[],crossings:D.poi.filter(p=>p.t==="crossing")
  .map(p=>({p:p.c,roads:[],markings:"unspecified"}))}, tags=survey.ways;
// 75동 교량의 겹중앙선, 윗공대의 홑중앙선 및 도로 양측 주정차 공간.
const engineeringBridge=457001535;
const parkingBy75=new Set([engineeringBridge,347806724]);
const engineeringFrontage=new Set([481787202,1513607847]);
// 카카오 로드뷰 2026-07(1212805280, 1212805286, 1212805292): 관정관 앞 주차는 화단을 등진 한 줄이고 차로는 20동 쪽에 붙는다.
// 주차 줄과 건물 사이 약 20m 는 관목 화단과 보행로다(높이는 central-library.js 의 kwanjeong-terrace).
const libraryParking={t:"parking",p:[[109.1,391.3],[171.8,332.4],[176.1,336.9],[113.4,395.8]]};
// Naver 220/current-naver-second.jpg: a short row of bays across the music-school
// approach. Its curb direction and extent are estimates from the two street views.
const lectureParking={t:"parking",p:[[230.3,-177.3],[253.1,-164.85],[247.6,-154.85],[224.8,-167.3]]};
// The aprons flank the service lane north of 138 and follow its finished grade.
const computerApron={t:"parking",rowEdge:-1,p:[[316.2,629.9],[337.4,626.8],[337.2,636.9],
  [338.8,642.9],[318.7,645.6],[318.4,640.6],[315.7,638.5]]};
const computerBays={t:"parking",rowEdge:0,p:[[321,658.3],[341.3,660.3],[342,648.3],
  [317.7,651.6],[312.5,673.2],[317.9,674.3]]};
/* ── 땅 메시 높이(삼각형 보간이 실제 그려진 땅과 같다) ── */
let gm=null;G.scene.traverse(o=>{if(gm||!o.isMesh||!o.geometry||o.geometry.type!=="PlaneGeometry")return;const p=o.geometry.parameters;if(p.width>800&&p.height>800)gm=o;});
const practice=window.SportsPads?.rotc,stadium=window.SportsPads?.stadium,courts=window.SportsPads?.courts,falls=window.EngineeringFalls,pond=window.Jahayeon,formerPool=window.FormerPoolSite;
const GP=gm?.geometry.parameters,GPOS=gm?.geometry.attributes.position,GA=GPOS?.array;
if(GPOS)GPOS.cpuResident=true;
// 노면 고르기(2b)가 켜지면 PCELL 칸은 잘게 나눈 땅(PH)을 쓰고, 나머지는 원래 땅 메시 삼각형(gH0)
let PCELL=null,PH=null,PN=0,PNX=0;
let vetApronHeight=null,terrace=null,practiceHeight=null,sections=null;
const aprons=[],fineAprons=[];
const garage917=window.Parking917,researchGarage=window.ResearchParking;
let basinHeight,pondHeight,formerPoolHeight,stadiumHeight,courtHeight,garageHeight,researchGarageHeight;
function gH(x,z){return researchGarageHeight?.(x,z)??garageHeight?.(x,z)??courtHeight?.(x,z)??stadiumHeight?.(x,z)??basinHeight?.(x,z)??pondHeight?.(x,z)??formerPoolHeight?.(x,z)??gradedHeight(x,z);}
function gradedHeight(x,z){return sections?.heightAt(x,z)??baseGrade(x,z);}
function baseGrade(x,z){
  const local=terrace?.heightAt(x,z)??practiceHeight?.(x,z);
  if(local!=null)return local;
  if(x<X0||x>X1||z<Z0||z>Z1)return G.hAt(x,z);
  return meshGrade(x,z,PCELL);
}
// 잘게 나누지 않은 칸도 방금 찾은 칸 번호와 칸 안의 좌표를 쓴다.
// 고른 땅을 만드는 동안에는 항상 원래 격자만 읽는다.
function gH0(x,z){return meshGrade(x,z,null);}
function meshGrade(x,z,cells){
  if(!GP)return G.hAt(x,z);
  const nx=GP.widthSegments,nz=GP.heightSegments;
  let u=(x-X0)/(X1-X0)*nx,v=(z-Z0)/(Z1-Z0)*nz;
  u=Math.max(0,Math.min(nx-1e-4,u));v=Math.max(0,Math.min(nz-1e-4,v));
  const ix=Math.floor(u),iz=Math.floor(v);
  let fu=u-ix,fv=v-iz,a,b,c,d;
  const cell=cells?cells[iz*nx+ix]:0;
  if(cell){
    fu*=PN;fv*=PN;
    // The clamped fractions are in [0,1), so these indices are in [0,PN).
    const i=fu|0,j=fv|0;
    const k=cell-1+j*PNX+i;
    a=PH[k];b=PH[k+PNX];c=PH[k+PNX+1];d=PH[k+1];
    fu-=i;fv-=j;
  }else{
    const stride=(nx+1)*3,k=iz*stride+ix*3+1;
    a=GA[k];b=GA[k+stride];c=GA[k+stride+3];d=GA[k+3];
  }
  return fu+fv<=1?a+(d-a)*fu+(b-a)*fv:c+(b-c)*(1-fu)+(d-c)*(1-fv);
}
/* ── 래스터(1m): 1 차도 2 주요 차도 4 인도 8 횡단보도 16 OSM 보도선 ── */
const RW_=Math.ceil(X1-X0),RH_=Math.ceil(Z1-Z0),RAS=roadMask(RW_,RH_);
function roadMask(w,h){
  // A 16 by 16 tile is a byte per metre. Tile zero is shared by empty ground.
  // A page holds 256 tiles, so adding a street never copies the other tiles.
  const cols=Math.ceil(w/16),size=cols*Math.ceil(h/16);
  let slots=size<=65535?new Uint16Array(size):new Uint32Array(size);
  let pages=[new Uint8Array(65536)],used=0,full=null;
  function cell(i,j){
    if(full)return full[j*w+i];
    const id=slots[(j>>4)*cols+(i>>4)];
    if(!id)return 0;
    return pages[id>>8][((id&255)<<8)+((j&15)<<4)+(i&15)];
  }
  function stamp(i,j,v){
    if(full){if(v)full[j*w+i]|=v;else full[j*w+i]=0;return;}
    const t=(j>>4)*cols+(i>>4);
    let id=slots[t];
    if(!id){
      if(!v)return;
      id=slots[t]=++used;
      if(!(id&255))pages.push(new Uint8Array(65536));
    }
    const page=pages[id>>8],k=((id&255)<<8)+((j&15)<<4)+(i&15);
    if(v)page[k]|=v;else page[k]=0;
  }
  // A row scan can skip unallocated tiles, including long runs of mountain.
  function next(i,j){
    if(full||i>=w)return i;
    const row=(j>>4)*cols;
    let x=i>>4;
    if(slots[row+x])return i;
    while(++x<cols&&!slots[row+x]){}
    return Math.min(w,x<<4);
  }
  // Inspection still exposes one live, mutable byte array on demand.
  function inspect(){
    if(!full){
      const data=new Uint8Array(w*h);
      for(let j=0;j<h;j++)for(let i=next(0,j);i<w;i=next(i+1,j))data[j*w+i]=cell(i,j);
      full=data;slots=pages=null;
    }
    return full;
  }
  const lane=v=>+((v&5)===1);
  const sample=(i,j)=>i>=0&&i<w&&j>=0&&j<h?lane(cell(i,j)):0;
  function coverage(i,j,a,b){
    // A kerb sample normally fits inside one tile. Keep the general path
    // across tile boundaries, on the map edge and for the live debug array.
    if(!full&&i>=0&&j>=0&&i+1<w&&j+1<h&&(i&15)<15&&(j&15)<15){
      const id=slots[(j>>4)*cols+(i>>4)];
      if(!id)return 0;
      const p=pages[id>>8],k=((id&255)<<8)+((j&15)<<4)+(i&15);
      return (lane(p[k])*(1-a)+lane(p[k+1])*a)*(1-b)
        +(lane(p[k+16])*(1-a)+lane(p[k+17])*a)*b;
    }
    return (sample(i,j)*(1-a)+sample(i+1,j)*a)*(1-b)+(sample(i,j+1)*(1-a)+sample(i+1,j+1)*a)*b;
  }
  function asphalt3(u,v){
    // 수풀과 길가 소품이 묻는 아홉 칸이 한 구획 안이면 구획 번호를 한 번만 찾는다.
    let sum=0;
    if(!full&&u+1<w&&v+1<h&&(u&15)>0&&(u&15)<15&&(v&15)>0&&(v&15)<15){
      const id=slots[(v>>4)*cols+(u>>4)];
      if(!id)return 0;
      const page=pages[id>>8],k=((id&255)<<8)+((v&15)<<4)+(u&15);
      for(let i=k-16;i<=k+16;i+=16)sum+=(page[i-1]&1)+(page[i]&1)+(page[i+1]&1);
    }else{
      for(let j=Math.max(0,v-1);j<=Math.min(h-1,v+1);j++){
        for(let i=Math.max(0,u-1);i<=Math.min(w-1,u+1);i++)sum+=cell(i,j)&1;
      }
    }
    return sum;
  }
  // 식재의 반경이 두 칸보다 작으면 이웃 네 칸이나 여덟 칸만 확인한다.
  function neighbors(x,z,diagonal){
    const i=Math.floor(x-X0),j=Math.floor(z-Z0);
    if(full||i<1||j<1||i+1>=w||j+1>=h||(i&15)===0||(i&15)===15||(j&15)===0||(j&15)===15)return null;
    // Match ras(x+dx,z+dz) even on a rounded metre boundary.
    if(Math.floor(x-1-X0)!==i-1||Math.floor(x+1-X0)!==i+1||
       Math.floor(z-1-Z0)!==j-1||Math.floor(z+1-Z0)!==j+1)return null;
    const id=slots[(j>>4)*cols+(i>>4)];
    if(!id)return false;
    const p=pages[id>>8],k=((id&255)<<8)+((j&15)<<4)+(i&15);
    let bits=p[k-1]|p[k+1]|p[k-16]|p[k+16];
    if(diagonal)bits|=p[k-17]|p[k-15]|p[k+15]|p[k+17];
    return !!(bits&45);
  }
  return {cell,stamp,next,inspect,coverage,asphalt3,neighbors};
}
function stamp(ax,az,bx,bz,r,bit){const x0=Math.max(0,Math.floor(Math.min(ax,bx)-r-X0)),x1=Math.min(RW_-1,Math.ceil(Math.max(ax,bx)+r-X0)),z0=Math.max(0,Math.floor(Math.min(az,bz)-r-Z0)),z1=Math.min(RH_-1,Math.ceil(Math.max(az,bz)+r-Z0));
  const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz||1e-9,r2=r*r;
  for(let j=z0;j<=z1;j++){const pz=Z0+j+0.5;for(let i=x0;i<=x1;i++){const px=X0+i+0.5;let t=((px-ax)*dx+(pz-az)*dz)/L;t=t<0?0:t>1?1:t;const ex=px-ax-dx*t,ez=pz-az-dz*t;if(ex*ex+ez*ez<=r2)RAS.stamp(i,j,bit);}}}
const ras=(x,z)=>{const i=Math.floor(x-X0),j=Math.floor(z-Z0);return i<0||j<0||i>=RW_||j>=RH_?0:RAS.cell(i,j);};

/* ── 1. 도로 분류, 폭 ── */
const inCampus=(x,z)=>{if(!D.campus)return true;for(const ring of D.campus){let ins=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const xi=ring[i][0],zi=ring[i][1],xj=ring[j][0],zj=ring[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}if(ins)return true;}return false;};
// The way numbers below address campus.json, the same index used by CampusRoadSurvey.
// Driving directions and surveyed one-way tags stay authoritative. A finish describes
// the visible pavement, including which paint to keep on otherwise unmarked service lanes.
const finishes=new Map([
  [284,{centre:2,throughEdges:"yellow"}], [285,{centre:0,throughEdges:"white"}],
  [288,{red:true,centre:0,throughEdges:"white"}], [297,{centre:0,throughEdges:"white"}],
  [302,{centre:1}], [303,{centre:0,throughEdges:"white"}], [322,{centre:2}],
  [353,{centre:0,throughEdges:"white"}], [354,{centre:2}], [358,{centre:1}],
  [378,{red:true,centre:0}], [472,{lanes:2,throughEdges:"yellow"}],
  [499,{centre:0,throughEdges:"white"}], [518,{lanes:2,throughEdges:"yellow"}],
  [534,{lanes:2,throughEdges:"white"}], [582,{centre:1}], [584,{centre:1}],
  [729,{red:true,throughEdges:"yellow"}], [743,{lanes:2,centre:1,throughEdges:"white",dashed:true}],
  [815,{lanes:2,centre:1,throughEdges:"yellow"}], [873,{centre:1,throughEdges:"yellow"}],
  [885,{lanes:4,centre:2,throughEdges:"yellow"}], [904,{lanes:2,centre:2,throughEdges:"yellow"}],
  [934,{centre:1}], [935,{centre:1,throughEdges:"white"}], [1012,{centre:1,throughEdges:"white"}],
  [1018,{centre:1}]
]);
function attrOf(r,i){
  const t=r.t,g=tags[i]||{};
  const park=g.service==="parking_aisle"||g.service==="driveway"||t==="living_street";
  const ow=g.oneway==="-1"?-1:g.oneway==="yes"?1:0,one=ow!==0;
  const finish=finishes.get(i);
  const tagged=finish?.lanes||parseInt(g.lanes,10)||0;
  const lanes=tagged||({trunk:one?2:4,trunk_link:1,primary:one?3:6,primary_link:one?1:2,
    secondary:one?2:4,secondary_link:one?1:2,tertiary:one?1:2})[t]||(one?1:2);
  const mid=r.p[Math.floor(r.p.length/2)],camp=inCampus(mid[0],mid[1]);
  const major=!park&&(tagged>=2||tagged&&one||/primary|secondary|tertiary|trunk/.test(t)||!!g.maxspeed);
  const parkingWidth=parkingBy75.has(g.id)?2.15:0;
  const w=parseFloat(g.width)||(major?lanes*(camp?3.3:3.4)+0.8+parkingWidth*2:park?5:t==="residential"||t==="unclassified"?6.5:5.5);
  const fallback=major&&!t.includes("trunk");
  const hasSide=(name)=>{
    const explicit=g["sidewalk:"+name];
    if(explicit)return explicit==="yes";
    if(g.sidewalk)return g.sidewalk===name||g.sidewalk==="both"||g.sidewalk==="yes";
    return fallback;
  };
  // 공대 테니스장 위 다리는 인도 없이 양쪽 주차칸 바로 바깥에 쇠 난간이 선다(카카오 로드뷰 2026-08).
  // 관정관과 20동 사이 377번 길의 북서쪽은 보도 없이 주차 칸과 화단이 바로 붙는다(카카오 로드뷰 2026-07, 1212805280~1212805298).
  const left=g.id!==engineeringBridge&&i!==377&&hasSide("left"),right=g.id!==engineeringBridge&&hasSide("right");
  // 로드뷰로 잰 길(dressing/src 의 roads): 반폭, 왼쪽과 오른쪽 보도 폭(0 이면 보도 없음), 차로 수. 왼쪽과 오른쪽은 campus.json 의 점 순서 기준
  const seen=window.Survey?.road?.(i);
  if(seen){
    const l=seen.left??(left?2.8:0),e=seen.right??(right?2.8:0);
    return {t,lanes:seen.lanes||lanes,ow,one,major,park,camp,h:seen.half||w/2,left:l>0,right:e>0,sw:l>0||e>0,ws:Math.max(l,e)||2.8,wl:l,wr:e,seen:1,
      i,id:g.id,finish,parkingWidth:seen.parking??0,speed:Number(g.maxspeed)||0,frontage:engineeringFrontage.has(g.id)};
  }
  return {t,lanes,ow,one,major,park,camp,h:w/2,left,right,sw:left||right,ws:/primary|secondary/.test(t)&&!camp?3.2:2.8,
    i,id:g.id,finish,parkingWidth,speed:Number(g.maxspeed)||0,frontage:engineeringFrontage.has(g.id)};
}
const WAYS=[];
for(let i=0;i<D.r.length;i++){const source=D.r[i],r=source.displayPath?{...source,p:source.displayPath}:source;if(r.tu||!CAR.test(r.t)||r.t==="construction"||r.p.length<2)continue;
  const a=attrOf(r,i),pieces=window.EngineeringRoads?.sections(r,a);
  if(pieces)WAYS.push(...pieces);else WAYS.push({r,a});}
// OSM 보도선(footway=sidewalk)은 폭 넓히기 판단용으로 래스터에 찍는다
for(let i=0;i<D.r.length;i++){if(tags[i]?.footway!=="sidewalk")continue;const p=D.r[i].p;for(let k=1;k<p.length;k++)stamp(p[k-1][0],p[k-1][1],p[k][0],p[k][1],0.9,16);}

/* ── 2. 교차로에서 끊고, 2갈래 이음은 이어 붙여 사슬(chain)로 ── */
const deg=new Map();
for(const w of WAYS){const p=w.r.p;p.forEach((q,k)=>{const kk=key(q[0],q[1]);deg.set(kk,(deg.get(kk)||0)+(k===0||k===p.length-1?1:2));});}
const segs=[];
for(const w of WAYS){const p=w.r.p;let cur=[[p[0][0],p[0][1],w.a]];for(let k=1;k<p.length;k++){cur.push([p[k][0],p[k][1],w.a]);if(k<p.length-1&&deg.get(key(p[k][0],p[k][1]))>=3){segs.push(cur);cur=[[p[k][0],p[k][1],w.a]];}}segs.push(cur);}
// 이음점에서 이어 붙이기
const endAt=new Map();segs.forEach((s,si)=>{for(const e of [0,1]){const q=e?s[s.length-1]:s[0];const k=key(q[0],q[1]);if(!endAt.has(k))endAt.set(k,[]);endAt.get(k).push([si,e]);}});
const used=new Uint8Array(segs.length),chains=[];
const reverseAttr=new Map();
function revSeg(seg){
  const a=seg[0][2];
  if(!reverseAttr.has(a))reverseAttr.set(a,{...a,ow:-a.ow,left:a.right,right:a.left,wl:a.wr,wr:a.wl,rev:!a.rev});
  return seg.slice().reverse().map(([x,z])=>[x,z,reverseAttr.get(a)]);
}
for(let si=0;si<segs.length;si++){if(used[si])continue;used[si]=1;let pts=segs[si].slice();
  for(const dirEnd of [1,0]){for(let guard=0;guard<500;guard++){const q=dirEnd?pts[pts.length-1]:pts[0];const k=key(q[0],q[1]);if(deg.get(k)!==2)break;const l=endAt.get(k)||[];const nx=l.find(([sj])=>!used[sj]);if(!nx)break;used[nx[0]]=1;
      let s=segs[nx[0]];if(dirEnd){if(nx[1]===1)s=revSeg(s);pts=pts.slice(0,-1).concat(s);}else{if(nx[1]===0)s=revSeg(s);pts=s.slice(0,-1).concat(pts);}}}
  chains.push(pts);}
endAt.clear();reverseAttr.clear();segs.length=0;
// 표본화: STEP 간격, 접선, 오른쪽 법선(진행방향 기준 오른쪽 = (-dz,dx)), 누적거리
const CH=[];
function roadSample(x,z,a,v){return {x,z,a,v,s:0,tx:0,tz:0,nx:0,nz:0};}
for(const pts of chains){
  yield;
  const S=[];for(let k=0;k<pts.length;k++){const p=pts[k];if(k){const q=pts[k-1],L=Math.hypot(p[0]-q[0],p[1]-q[1]);if(L<0.05)continue;const n=Math.ceil(L/STEP);for(let j=1;j<n;j++){const f=j/n;S.push(roadSample(q[0]+(p[0]-q[0])*f,q[1]+(p[1]-q[1])*f,q[2],false));}}S.push(roadSample(p[0],p[1],k<pts.length-1?p[2]:(pts[k-1]?pts[k-1][2]:p[2]),true));}
  // 로드뷰로 본 찻길 바닥이 바뀌는 자리에서 끊어 경계를 또렷하게 둔다
  if(window.Survey?.ends)for(let k=1;k<S.length;k++){
    const A=S[k-1],B=S[k],dx=B.x-A.x,dz=B.z-A.z,L=dx*dx+dz*dz;
    for(const [x,z] of L>.1?Survey.ends(A.a.i):[]){
      const t=((x-A.x)*dx+(z-A.z)*dz)/L;
      if(t<.05||t>.95||Math.hypot(A.x+dx*t-x,A.z+dz*t-z)>.5)continue;
      S.splice(k--,0,roadSample(A.x+dx*t,A.z+dz*t,A.a,false));break;
    }
  }
  // 129's access flares out across the mapped 18 m footway crossing, then
  // narrows to the regular service lane. Both ends of the flare are visible
  // in the ring-road and driveway panoramas (1213023105 / 1213022577).
  for(const q of S)if(q.a.i===297&&q.x< -128){
    const taper=Math.max(0,Math.min(1,(-128-q.x)/20));
    q.a={...q.a,h:q.a.h+(7.9-q.a.h)*taper};
  }
  if(S.length<2)continue;let s=0;
  for(let k=0;k<S.length;k++){if(k)s+=Math.hypot(S[k].x-S[k-1].x,S[k].z-S[k-1].z);S[k].s=s;}
  for(let k=0;k<S.length;k++){const A=S[Math.max(0,k-1)],B=S[Math.min(S.length-1,k+1)];let tx=B.x-A.x,tz=B.z-A.z;const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
    let m=1;if(k>0&&k<S.length-1){const ax=S[k].x-A.x,az=S[k].z-A.z,la=Math.hypot(ax,az)||1;const c=(ax*tx+az*tz)/la;m=Math.min(2,1/Math.max(0.5,c));}
    S[k].tx=tx;S[k].tz=tz;S[k].nx=-tz*m;S[k].nz=tx*m;}
  const ka=key(S[0].x,S[0].z),kb=key(S[S.length-1].x,S[S.length-1].z);
  const maj=S.filter(q=>q.a.major).length>S.length/2;
  CH.push({S,len:s,ka,kb,major:maj,trimS:[0,0],trimE:[0,0],markS:0,markE:0,cw:[],id:CH.length});}
chains.length=0;
// 차도 래스터
for(const c of CH){yield;const S=c.S;for(let k=1;k<S.length;k++){const a=S[k-1].a;stamp(S[k-1].x,S[k-1].z,S[k].x,S[k].z,a.h,1|(a.major?2:0));}}
// Street planting shares the stair clearance with the drawn flights.
for(const r of D.r){
  if(r.t!=="steps"||r.tu)continue;
  for(let i=1;i<r.p.length;i++){
    const a=r.p[i-1],b=r.p[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const width=window.Landmarks?.acroWidth?.(a,b)??r.width??window.Landmarks?.lawnStairWidth?.(a,b)??(len>30?10:len>18?5:2.8);
    if(width>0)stamp(...a,...b,width/2+.35,32);
  }
}
// 표본 공간 격자(가까운 차도 찾기)
const sampleColumns=new Map(),SGC=12;
// Build backwards so equal-distance hits still see the original chain
// and vertex order. Zero ends the list. Each cell needs only its head.
const sampleChains=CH.slice();
let sampleCount=0;
for(const c of sampleChains)sampleCount+=c.S.length;
const SampleIndex=sampleCount*3<65536&&sampleChains.length<=65536?Uint16Array:Uint32Array;
const sampleLinks=new SampleIndex(1+sampleCount*3);
for(let i=sampleChains.length-1,n=1;i>=0;i--){
  const S=sampleChains[i].S;
  for(let k=S.length-1;k>=0;k--,n+=3){
    const q=S[k],gx=Math.floor(q.x/SGC),gz=Math.floor(q.z/SGC);
    let column=sampleColumns.get(gx);
    if(!column){column=new Map();sampleColumns.set(gx,column);}
    sampleLinks[n]=column.get(gz)||0;
    sampleLinks[n+1]=i;sampleLinks[n+2]=k;
    column.set(gz,n);
  }
}
function nearestSample(x,z,maxD,filt,keepSegment,vertex){
  let c=null,k=0,bd=maxD*maxD;
  const gx=Math.floor(x/SGC),gz=Math.floor(z/SGC),radius=Math.ceil(maxD/SGC);
  for(let i=-radius;i<=radius;i++){
    const column=sampleColumns.get(gx+i);if(!column)continue;
    for(let j=-radius;j<=radius;j++){
      for(let n=column.get(gz+j);n;n=sampleLinks[n]){
        const chain=sampleChains[sampleLinks[n+1]],index=sampleLinks[n+2];
        if(filt&&!filt(chain,index))continue;
        if(keepSegment&&!((index>0&&keepSegment(chain,index-1))||
          (index<chain.S.length-1&&keepSegment(chain,index))))continue;
        const q=chain.S[index],d=(q.x-x)**2+(q.z-z)**2;
        if(d<bd){bd=d;c=chain;k=index;}
      }
    }
  }
  if(!c)return null;
  // Street fixtures project the nearest vertex onto their own pair of segments.
  if(vertex){vertex.c=c;vertex.k=k;return vertex;}
  // 선분 위로 투영
  const S=c.S;let bk=k,bt=0,bdd=1e18;for(let kk=k-1;kk<=k;kk++){if(kk<0||kk>=S.length-1||keepSegment&&!keepSegment(c,kk))continue;const A=S[kk],B=S[kk+1],dx=B.x-A.x,dz=B.z-A.z,L=dx*dx+dz*dz||1e-9;let t=((x-A.x)*dx+(z-A.z)*dz)/L;t=Math.max(0,Math.min(1,t));const d=(A.x+dx*t-x)**2+(A.z+dz*t-z)**2;if(d<bdd){bdd=d;bk=kk;bt=t;}}
  const A=S[bk],B=S[Math.min(S.length-1,bk+1)];const s=A.s+(B.s-A.s)*bt;const px=A.x+(B.x-A.x)*bt,pz=A.z+(B.z-A.z)*bt;
  const side=Math.sign((x-px)*A.nx+(z-pz)*A.nz)||1;return {c,k:bk,s,d:Math.sqrt(bdd),side,a:A.a};}
// 사슬 위 거리 s에서의 점, 법선, 속성
function at(c,s){const S=c.S;s=Math.max(0,Math.min(c.len,s));let lo=0,hi=S.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(S[m].s<=s)lo=m;else hi=m;}
  const A=S[lo],B=S[hi],f=B.s>A.s?(s-A.s)/(B.s-A.s):0;let nx=A.nx+(B.nx-A.nx)*f,nz=A.nz+(B.nz-A.nz)*f;
  return {x:A.x+(B.x-A.x)*f,z:A.z+(B.z-A.z)*f,nx,nz,tx:A.tx+(B.tx-A.tx)*f,tz:A.tz+(B.tz-A.tz)*f,a:A.a,k:lo};}

/* ── 3. 교차로: 갈래 정렬, 모서리 둥근 연석, 인도, 차선 자르기 ── */
const JUN=new Map();
for(const c of CH){for(const e of [0,1]){const k=e?c.kb:c.ka;if(!(deg.get(k)>=3))continue;if(!JUN.has(k))JUN.set(k,{k,arms:[]});const S=c.S,q0=e?S[S.length-1]:S[0];
  const p=at(c,e?c.len-Math.min(8,c.len*0.5):Math.min(8,c.len*0.5));let dx=p.x-q0.x,dz=p.z-q0.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  const a=q0.a&&(e?S[S.length-2].a:S[0].a);JUN.get(k).arms.push({c,e,dx,dz,x:q0.x,z:q0.z,h:a.h,major:a.major,sw:a.sw,attr:a,ang:Math.atan2(dz,dx)});}}
// The road is outside the corner radius. Extend its fan 10 cm inward under the kerb.
const curbOverlap=.10,corners=[];
for(const J of JUN.values()){yield;const A=J.arms;if(A.length<2)continue;A.sort((p,q)=>p.ang-q.ang);J.x=A[0].x;J.z=A[0].z;J.nMajor=A.filter(a=>a.major).length;
  for(let i=0;i<A.length;i++){const a=A[i],b=A[(i+1)%A.length];let th=b.ang-a.ang;if(i===A.length-1)th+=Math.PI*2;if(A.length===2&&th>Math.PI)continue;
    // a의 어느 쪽(바깥쪽 진행 기준 오른쪽 +1/왼쪽 -1)이 b를 보나
    const ra=[-a.dz,a.dx],rb=[-b.dz,b.dx];const sa=Math.sign(ra[0]*b.dx+ra[1]*b.dz)||1,sb=Math.sign(rb[0]*a.dx+rb[1]*a.dz)||-1;
    const sideOf=(arm,s)=>arm.e===0?s:-s;// 사슬 진행 기준 쪽으로 바꿈
    if(th>Math.PI*0.86){// 거의 일직선: 모서리 없이 인도끼리 이어짐
      corners.push({J,a,b,sa,sb,straight:true});continue;}
    if(th<0.3)continue;
    const nA=[ra[0]*sa,ra[1]*sa],nB=[rb[0]*sb,rb[1]*sb];
    // J+nA*hA+a*u = J+nB*hB+b*v
    const rx=nB[0]*b.h-nA[0]*a.h,rz=nB[1]*b.h-nA[1]*a.h;const det=a.dx*(-b.dz)-(-b.dx)*a.dz;if(Math.abs(det)<1e-4)continue;
    const u=(rx*(-b.dz)-(-b.dx)*rz)/det,v=(a.dx*rz-a.dz*rx)/det;
    const K=[J.x+nA[0]*a.h+a.dx*u,J.z+nA[1]*a.h+a.dz*u];
    let bx=a.dx+b.dx,bz=a.dz+b.dz;const bl=Math.hypot(bx,bz)||1;bx/=bl;bz/=bl;
    // At acute junctions the tangent point can lie beyond a whole building.
    // Fit the kerb to the space actually available between the mapped arms.
    let corner=null;
    for(const rc of [a.major&&b.major?5:3.2,1.4,.55]){
      const tt=rc/Math.tan(th/2),LA=Math.max(0,u+tt),LB=Math.max(0,v+tt);
      if(LA>a.c.len/2||LB>b.c.len/2)continue;
      const TA=[J.x+nA[0]*a.h+a.dx*LA,J.z+nA[1]*a.h+a.dz*LA],TB=[J.x+nB[0]*b.h+b.dx*LB,J.z+nB[1]*b.h+b.dz*LB];
      const C=[K[0]+bx*rc/Math.sin(th/2),K[1]+bz*rc/Math.sin(th/2)];
      const candidate={J,a,b,sa,sb,TA,TB,C,rc,LA,LB,nA,nB};
      const occupied=arcPts(candidate,10).some(([cx,sz])=>{
        const dx=C[0]+cx*(rc-curbOverlap)-J.x,dz=C[1]+sz*(rc-curbOverlap)-J.z,n=Math.ceil(Math.hypot(dx,dz)/1.25);
        for(let k=1;k<=n;k++)if(G.buildingAt(J.x+dx*k/n,J.z+dz*k/n))return true;
        return false;
      });
      if(!occupied){corner=candidate;break;}
    }
    if(!corner)continue;
    corners.push(corner);
    const {LA,LB}=corner;
    // 사슬별 자르기 기록
    for(const [arm,s,L] of [[a,sa,LA],[b,sb,LB]]){const cs=sideOf(arm,s)>0?0:1;if(arm.e===0)arm.c.trimS[cs]=Math.max(arm.c.trimS[cs],L);else arm.c.trimE[cs]=Math.max(arm.c.trimE[cs],L);
      if(arm.e===0)arm.c.markS=Math.max(arm.c.markS,L*0.85+0.5);else arm.c.markE=Math.max(arm.c.markE,L*0.85+0.5);}}}
for(const J of JUN.values()){for(const a of J.arms){if(a.e===0)a.c.markS=Math.max(a.c.markS,Math.max(...J.arms.filter(o=>o!==a).map(o=>o.h))+0.5);else a.c.markE=Math.max(a.c.markE,Math.max(...J.arms.filter(o=>o!==a).map(o=>o.h))+0.5);}}

/* ── 4. 횡단보도 자리 ── */
const CW=[];
// Both banks of an oblique crossing are offset from its road centreline position.
function across(o,offset,along=0){
  const t=offset*o.skew+along;
  return [o.x-o.tz*offset+o.tx*t,o.z+o.tx*offset+o.tz*t];
}
function surveyPoint(rec){
  const [x,z]=rec.p;
  if(!rec.roads.length)return nearestSample(x,z,3);
  // 갈림길 한가운데의 횡단은 길마다 같은 거리에 걸린다. 건너는 방향과 수직인 길, 그 가운데 넓은 길을 고른다
  const near=rec.roads.map(r=>nearestSample(x,z,6,(c,k)=>c.S[k].a.i===r)).filter(Boolean);if(near.length<2||!rec.dir)return near.sort((p,q)=>p.d-q.d)[0]||null;
  const best=Math.min(...near.map(n=>n.d)),over=n=>{const q=at(n.c,n.s);return Math.abs(q.tx*rec.dir[1]-q.tz*rec.dir[0])/(Math.hypot(q.tx,q.tz)||1)>.6;};
  return near.filter(n=>n.d<best+.8).sort((p,q)=>over(q)-over(p)||q.a.h-p.a.h||p.d-q.d)[0];
}
// At the 301 entrance the mapped service road has no crossing node. Street view shows a raised
// zebra just south of the fork; the location is estimated from the road photograph and aerial.
const engCrossing={site:"301",p:[86.4,1338.3],roads:[225],markings:"marked",tactile:true,dir:[1,.13],src:"photo"};
// August 2026 panoramas 1213022577 and 1213023105 show white bars inside a
// yellow raised crossing across 129's side drive at the mapped crossing node.
const science129Node=14050337774;
const observedCrossings=survey.crossings.map(c=>c.node===science129Node?
  {...c,site:"science-129",markings:"marked",src:"photo"}:c);
for(const rec of [...observedCrossings,engCrossing,...(window.EngineeringRoads?[EngineeringRoads.crossing]:[])]){
  const n=surveyPoint(rec);
  if(!n)continue;
  const q=at(n.c,n.s),len=Math.hypot(q.tx,q.tz)||1,tx=q.tx/len,tz=q.tz/len;
  let skew=0;
  if(rec.dir){
    const [dx,dz]=rec.dir,normal=-tz*dx+tx*dz;
    if(Math.abs(normal)>0.35)skew=(tx*dx+tz*dz)/normal;
  }
  const o={x:q.x,z:q.z,c:n.c,s:n.s,a:n.a,h:n.a.h,w:rec.width||(n.a.major&&n.a.lanes>=4?5:3.6),
    tx,tz,skew,site:rec.site,src:rec.src||"osm",id:rec.node||null,markings:rec.markings,tactile:rec.tactile,sig:!!rec.signal};
  n.c.cw.push(o);CW.push(o);
  const lo=across(o,-o.h-.3),hi=across(o,o.h+.3);
  stamp(lo[0],lo[1],hi[0],hi[1],o.w/2,8);
}
// 로드뷰로 본 고원식 횡단보도(dressing/src 의 tables): 지도에 적힌 횡단이 6m 안에 있으면 그것을 돋우고, 없으면 새로 긋는다
const seenTables=[];
for(const t of window.Survey?.tables||[]){
  const n=nearestSample(t.p[0],t.p[1],6);if(!n)continue;
  let o=n.c.cw.filter(q=>Math.abs(q.s-n.s)<6).sort((p,q)=>Math.abs(p.s-n.s)-Math.abs(q.s-n.s))[0]
    ||CW.map(q=>[Math.hypot(q.x-t.p[0],q.z-t.p[1]),q]).filter(q=>q[0]<6).sort((p,q)=>p[0]-q[0])[0]?.[1];// 갈림길에서는 다른 길의 횡단일 수 있다
  if(!o){
    const q=at(n.c,n.s),len=Math.hypot(q.tx,q.tz)||1;
    o={x:q.x,z:q.z,c:n.c,s:n.s,a:n.a,h:n.a.h,w:3.6,tx:q.tx/len,tz:q.tz/len,skew:0,src:"photo",id:null};
    n.c.cw.push(o);CW.push(o);
  }
  o.markings="marked";if(t.w)o.w=t.w;
  stamp(...across(o,-o.h-.3),...across(o,o.h+.3),o.w/2,8);seenTables.push({t,o});
}
for(const c of CH)c.cw.sort((p,q)=>p.s-q.s);
const bumps=new Map();
for(const {t,o} of seenTables){
  const ramp=t.ramp||(t.red?2:.85),b={s:o.s,id:o.id,type:"table",half:o.w/2+ramp,ramp,height:.10,crossing:o,seen:1,red:t.red,striped:!t.red};
  o.table=b;if(!bumps.has(o.c))bumps.set(o.c,[]);bumps.get(o.c).push(b);
}
// 과속방지턱(humps): w 가 있으면 그 폭만, 적은 자리를 가운데로(주차 칸은 비운다)
for(const h of window.Survey?.humps||[]){
  const n=nearestSample(h.p[0],h.p[1],6);if(!n)continue;
  const q=at(n.c,n.s),half=n.a.h-.25,hw=h.w?Math.min(half,h.w/2):half,off=((h.p[0]-q.x)*q.nx+(h.p[1]-q.z)*q.nz)/(q.nx*q.nx+q.nz*q.nz)**.5;
  const b={s:n.s,id:null,type:"hump",half:1.8,height:.075,crossing:null,seen:1,striped:h.striped,halfWidth:hw,offset:Math.max(hw-half,Math.min(half-hw,off))};
  if(!bumps.has(n.c))bumps.set(n.c,[]);bumps.get(n.c).push(b);
}
// August 2026 panoramas 1213023441/3439 look across a separate striped hump
// south of the zebra. There is exposed asphalt between the two installations.
const engHump={site:"301-south",p:[86.6,1346.0],roads:[225],type:"hump"};
// The 223 entrance has a striped hump beyond the zebra, visible from both ends of the lane.
const wooseokHump={site:"223-south",p:[368.7,-397.8],roads:[905],type:"hump"};
// The white zebra remains on a flat deck between alternating yellow and white ramps.
const raisedZebras=new Set([14047967045,1789933622,8675989074,14047966960,14047967179,14047950323]);
const markedTables=observedCrossings.filter(c=>raisedZebras.has(c.node)||c.node===science129Node).map(c=>({...c,type:"table",striped:true}));
const shuttleHump={site:"shuttle-exit",p:[-114.2,30.6],roads:[729],type:"hump",striped:true};
const northHump={site:"business-east",p:[263.2,-472.6],roads:[791],type:"hump",striped:true};
// Opposite 2026 street views place both ring-road humps inside the two moving
// lanes. The painted hump at the science entrance also appears in the 2014 view.
const centralHumps=[
  {site:"information-services",p:[-181.8,196.5],roads:[390],halfWidth:3.55},
  {site:"science-labs",p:[-192.8,331.1],roads:[390],halfWidth:3.55},
  {site:"science-side-entrance",p:[-169.2,404.4],roads:[433]}
].map(site=>({...site,type:"hump",striped:true}));
for(const site of [...survey.calming,...markedTables,...centralHumps,northHump,shuttleHump,{...engCrossing,type:"table"},engHump,wooseokHump,...(window.EngineeringRoads?.speedCushions||[])]){
  const n=surveyPoint(site);if(!n||bumps.get(n.c)?.some(b=>b.seen&&Math.abs(b.s-n.s)<7))continue;
  const table=site.type==="table";
  const crossing=table?n.c.cw.find(o=>Math.abs(o.s-n.s)<0.8&&o.markings==="marked"):null;
  const feature={s:n.s,id:site.node||null,site:site.site,type:site.type,halfWidth:site.halfWidth,half:table?(crossing?.w||4)/2+.85:1.8,height:table ? .10 : .075,crossing};
  if(site.striped)feature.striped=true;
  if(site.sideX){
    const p=at(n.c,n.s),side=Math.sign(p.nx)*site.sideX;
    feature.striped=true;feature.halfWidth=(p.a.h-.62)/2;feature.offset=side*(p.a.h/2+.02);
  }
  if(crossing)crossing.table=feature;
  if(!bumps.has(n.c))bumps.set(n.c,[]);
  bumps.get(n.c).push(feature);
}
function humpProfile(b,d){
  d=Math.abs(d);
  if(d>=b.half)return 0;
  return b.height*(b.type==="table"?Math.min(1,(b.half-d)/(b.ramp||.85)):Math.cos(d/b.half*Math.PI/2));
}
const calmingSites=[];
for(const [c,bumpList] of bumps)for(const b of bumpList){
  const p=at(c,b.s),len=Math.hypot(p.tx,p.tz)||1,tx=p.tx/len,tz=p.tz/len;
  calmingSites.push({b,x:p.x,z:p.z,tx,tz,half:b.halfWidth??(p.a.h-.25)});
}
function calmingHeight(x,z){
  for(const p of calmingSites){
    const dx=x-p.x,dz=z-p.z;
    if(Math.abs(dx)>20||Math.abs(dz)>20)continue;
    const lat=-dx*p.tz+dz*p.tx;
    if(Math.abs(lat-(p.b.offset||0))>p.half)continue;
    const d=dx*p.tx+dz*p.tz-lat*(p.b.crossing?.skew||0);
    const lift=humpProfile(p.b,d);
    if(lift)return lift;
  }return 0;
}

/* ── 2b. 노면 고르기(2026-11-29): 땅 메시(약 12x16m 칸) 높이를 그대로 따르던 도로가 DEM 요철, 한쪽만 높은 비틀림, 급경사와 꺾임을 그대로 보였다.
   사슬마다 폭 방향 평균 땅 높이를 길이 방향 국소 선형 회귀(σ 14m)로 고르고, 그 ±2.5m 관 안에서 가장 곧은 선(팽팽한 줄)으로 펴서 경사를 고르게 나눈다.
   교차로는 모든 갈래가 한 높이에서 만나고, 그 높이도 갈래 쪽으로 당겨 급경사를 나눠 갖는다. 실제 고도와 최대 몇 m 달라질 수 있다(사용자 허락).
   그 높이를 차도+인도 폭(+여유) 안에서는 좌우 수평으로, 바깥 10m 어깨는 원래 땅으로 부드럽게 섞어 잘게 나눈 땅(칸당 N×N, 데스크톱 4 휴대폰 3)을 만들고,
   바뀐 땅 칸만 원래 땅 메시에서 빼고 같은 재질의 덮개 메시(roads-terrain)로 바꾼다(가장자리는 원래 칸 변과 같은 선이라 틈이 없다).
   Roads.groundHeight, vehH, surfaceH, lift 가 새 높이를 쓴다. 어깨에 걸린 건물 자리, 301동 부지, window.RoadSmoothSkip=[[x0,z0,x1,z1],...] 상자는 건드리지 않는다. ?roadsmooth=0 끔 ── */
const SMS={on:!!GP&&qs.get("roadsmooth")!=="0"};
if(SMS.on){const t1=clock();const GNX=GP.widthSegments,GNZ=GP.heightSegments,N=LOW?3:4;PN=N;PNX=GNX*N+1;const PNZ=GNZ*N+1,cwx=(X1-X0)/(GNX*N),cwz=(Z1-Z0)/(GNZ*N);
  const SIG=14,SH=10,NV=PNX*PNZ;let SW=new Float32Array(NV),SWT=new Float32Array(NV),WM=new Float32Array(NV);
  // 사슬 높이 줄: 폭 방향 5점 평균 → 국소 선형 회귀(끝에서도 경사가 치우치지 않게)
  for(const c of CH){
    yield;
    const S=c.S,n=S.length;const r=new Float32Array(n);for(let k=0;k<n;k++){const q=S[k],h=q.a.h,nl=Math.hypot(q.nx,q.nz)||1;let sm=0;for(const f of [-1,-0.5,0,0.5,1])sm+=gH0(q.x+q.nx/nl*h*f,q.z+q.nz/nl*h*f);r[k]=sm/5;}
    const P=new Float32Array(n);for(let k=0;k<n;k++){let w0=0,w1=0,w2=0,y0=0,y1=0;let j=k;while(j>0&&S[k].s-S[j-1].s<3*SIG)j--;for(;j<n&&S[j].s-S[k].s<3*SIG;j++){const d=S[j].s-S[k].s,w=Math.exp(-d*d/(2*SIG*SIG));w0+=w;w1+=w*d;w2+=w*d*d;y0+=w*r[j];y1+=w*d*r[j];}
      const den=w0*w2-w1*w1;P[k]=den>1e-6*w0*w0?(w2*y0-w1*y1)/den:y0/w0;}c.P=P;}
  // 팽팽한 줄(taut string): 고른 높이 ±DEV m 관 안에서 가장 곧은 선. 관을 넘지 않는 한 경사가 가장 완만해지고 작은 요철은 다 펴진다.
  // 교차로 높이는 갈래들 12m 지점 높이 평균 쪽으로 몇 번 당겨(관 안에서) 교차로 앞뒤 급경사도 나눠 갖게 한다. 마지막에 σ 6m 로 꺾인 점을 둥글린다
  // The road profile follows surveyed bare earth, including the 301/302 approach.
  // Allow the same local grading tolerance at every junction.
  const DEV=2.5;
  function taut(S,lo,hi,y0,y1,out){const n=S.length;let ai=0,ay=y0;out[0]=y0;
    const fill=(i,yi,j,yj)=>{const d=S[j].s-S[i].s||1e-6;for(let k=i;k<=j;k++)out[k]=yi+(yj-yi)*(S[k].s-S[i].s)/d;};
    while(ai<n-1){let mxL=-1e9,mnH=1e9,iL=ai,iH=ai,brk=false;
      for(let k=ai+1;k<n;k++){const ds=S[k].s-S[ai].s||1e-6;const l=k===n-1?y1:lo[k],h=k===n-1?y1:hi[k];const sl=(l-ay)/ds,sh=(h-ay)/ds;
        if(sl>mnH){fill(ai,ay,iH,hi[iH]);ay=hi[iH];ai=iH;brk=true;break;}
        if(sh<mxL){fill(ai,ay,iL,lo[iL]);ay=lo[iL];ai=iL;brk=true;break;}
        if(sl>mxL){mxL=sl;iL=k;}if(sh<mnH){mnH=sh;iH=k;}}
      if(!brk){fill(ai,ay,n-1,y1);break;}}
    return out;}
  const JA=new Map();for(const c of CH)for(const e of [0,1]){const k=e?c.kb:c.ka;if(!(deg.get(k)>=3))continue;if(!JA.has(k))JA.set(k,[]);JA.get(k).push([c,e]);}
  const JH=new Map(),JR=new Map();for(const [k,arms] of JA){let v=0;for(const [c,e] of arms)v+=e?c.P[c.P.length-1]:c.P[0];v/=arms.length;JH.set(k,v);JR.set(k,v);}
  const endH=(c,e)=>{const k=e?c.kb:c.ka;return JH.has(k)?JH.get(k):(e?c.P[c.P.length-1]:c.P[0]);};
  for(const c of CH){const n=c.P.length;c.L=new Float32Array(n);c.H=new Float32Array(n);c.P0=Float32Array.from(c.P);c.Q=new Float32Array(n);}
  const atS=(c,s)=>{const S=c.S;let k=0;while(k<S.length-2&&S[k+1].s<s)k++;const f=Math.max(0,Math.min(1,(s-S[k].s)/((S[k+1].s-S[k].s)||1e-6)));return c.Q[k]+(c.Q[k+1]-c.Q[k])*f;};
  // 관: 교차로 높이가 옮겨지면 그 끝 80m 동안 관을 그만큼 넓혀 옆 길이 급하게 꺾이지 않게
  const tube=c=>{const S=c.S,n=S.length;const s0=Math.abs(endH(c,0)-(JR.get(c.ka)??endH(c,0))),s1=Math.abs(endH(c,1)-(JR.get(c.kb)??endH(c,1)));
    for(let k=0;k<n;k++){const f0=Math.max(0,1-S[k].s/80),f1=Math.max(0,1-(c.len-S[k].s)/80);const dv=DEV+s0*f0+s1*f1;c.L[k]=c.P0[k]-dv;c.H[k]=c.P0[k]+dv;}};
  let gIt=0;const NIT=12;for(let it=0;it<NIT;it++){for(const c of CH){yield;tube(c);taut(c.S,c.L,c.H,endH(c,0),endH(c,1),c.Q);}gIt++;if(it===NIT-1)break;
    for(const [k,arms] of JA){let v=0;for(const [c,e] of arms){const d=Math.min(20,c.len*0.5);v+=atS(c,e?c.len-d:d);}v/=arms.length;const r=JR.get(k);JH.set(k,Math.max(r-DEV,Math.min(r+DEV,0.5*JH.get(k)+0.5*v)));}}
  for(const c of CH){yield;const S=c.S,Q=c.Q,n=Q.length,P=c.P,SG=6;for(let k=0;k<n;k++){if(k===0||k===n-1){P[k]=Q[k];continue;}let w0=0,v0=0;for(let j=Math.max(0,k-6);j<=Math.min(n-1,k+6);j++){const d=S[j].s-S[k].s,w=Math.exp(-d*d/(2*SG*SG));w0+=w;v0+=w*Q[j];}
    // 끝 가까이는 덜 둥글린다(교차로 높이 유지)
    const ed=Math.min(S[k].s,c.len-S[k].s),f=Math.min(1,ed/(2*SG));P[k]=Q[k]+(v0/w0-Q[k])*f;}c.L=c.H=c.Q=c.P0=null;}
  // Both directions of a divided arterial share one formation. Modelling the
  // two OSM axes independently gave the median and footway different heights
  // on Gwanak-ro and Sillim-ro. Keep bridges and different OSM layers apart.
  const divided=new Map(),binSize=32,wayNodes=new Map(),nodeWays=new Map();
  for(const {r,a} of WAYS){
    yield;
    for(const p of r.p){
      const node=key(p[0],p[1]);if((deg.get(node)||0)<3)continue;
      if(!nodeWays.has(node))nodeWays.set(node,new Set());
      nodeWays.get(node).add(a.i);
      if(!wayNodes.has(a.i))wayNodes.set(a.i,[]);
      wayNodes.get(a.i).push({p,node});
    }
  }
  const binKey=(x,z)=>Math.floor(x/binSize)+4096*Math.floor(z/binSize);
  const arterial=a=>a.one&&/^(primary|secondary|tertiary|trunk)/.test(a.t);
  for(const c of CH)for(let k=1;k<c.S.length;k++){
    const a=c.S[k-1],b=c.S[k];
    if(k===1)yield;
    const road={a,b,chain:c,h0:c.P[k-1],h1:c.P[k]};
    const key=binKey((a.x+b.x)/2,(a.z+b.z)/2);
    if(!divided.has(key))divided.set(key,[]);divided.get(key).push(road);
  }
  const junctionChange=new Map(),changes=new Map();
  for(const c of CH){
    yield;
    const delta=new Float32Array(c.S.length);let active=false;
    for(let k=0;k<c.S.length;k++){
      const q=c.S[k],a=q.a;
      const joins=new Set();
      for(const {p,node} of wayNodes.get(a.i)||[])if((q.x-p[0])**2+(q.z-p[1])**2<120*120)
        for(const id of nodeWays.get(node))joins.add(id);
      const arterialA=arterial(a);
      if(!arterialA&&!joins.size)continue;
      const near=new Map(),key=binKey(q.x,q.z),os=tags[a.i]||{};
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const seg of divided.get(key+i+4096*j)||[]){
        const sa=seg.a,sb=seg.b,attr=sa.a,other=tags[attr.i]||{};
        if(seg.chain===c||os.layer!==other.layer||os.bridge!==other.bridge)continue;
        const paired=arterialA&&arterial(attr)&&attr.t.split('_')[0]===a.t.split('_')[0];
        const approach=!paired&&a.i!==attr.i&&joins.has(attr.i);
        if(!paired&&!approach)continue;
        const dx=sb.x-sa.x,dz=sb.z-sa.z,len=Math.hypot(dx,dz);
        if(len<.1||Math.abs(q.tx*dx+q.tz*dz)<(approach?.72:.90)*len)continue;
        const t=Math.max(0,Math.min(1,((q.x-sa.x)*dx+(q.z-sa.z)*dz)/(len*len)));
        const d=Math.hypot(q.x-sa.x-t*dx,q.z-sa.z-t*dz),reach=a.h+attr.h+(paired?7:3);
        if(d>reach||d>=(near.get(seg.chain)?.d??Infinity))continue;
        const weight=Math.min(1,(reach-d)/3);
        near.set(seg.chain,{d,h:seg.h0+(seg.h1-seg.h0)*t,weight});
      }
      let sum=0,weights=1;
      for(const n of near.values()){sum+=(n.h-c.P[k])*n.weight;weights+=n.weight;}
      delta[k]=sum/weights;if(near.size)active=true;
    }
    if(!active)continue;
    changes.set(c,delta);
    for(const [j,k] of [[c.ka,0],[c.kb,c.S.length-1]]){
      if(!junctionChange.has(j))junctionChange.set(j,[]);
      junctionChange.get(j).push(delta[k]);
    }
  }
  const mean=j=>{const ds=junctionChange.get(j);return ds?ds.reduce((a,b)=>a+b,0)/ds.length:0;};
  for(const c of CH){
    const delta=changes.get(c),da=mean(c.ka),db=mean(c.kb);
    if(!delta&&!da&&!db)continue;
    for(let k=0;k<c.S.length;k++){
      const s=c.S[k].s,wa=Math.max(0,1-s/12),wb=Math.max(0,1-(c.len-s)/12);
      const t=c.len?Math.max(0,Math.min(1,s/c.len)):0;
      c.P[k]+=(delta?.[k]||0)*(1-Math.max(wa,wb))+(wa&&wb?(da*(1-t)+db*t)*Math.max(wa,wb):wa*da+wb*db);
    }
  }
  // 공대 테니스장 A와 B&C 사이 길(OSM 323, 362, 322, 370): 실제로는 곧게 한 경사로 오른다.
  // 거친 DEM 과 코트 바닥 고르기 탓에 노면이 출렁이고 716 근처에서 10m 만에 4m 뛰었다.
  // 두 끝 높이 사이를 한 직선 경사로 잇고, 코트 위로 뜨는 구간은 engineering-overpass.js 가 옹벽 고가로 감싼다.
  {
    const ov=window.SportsPads?.overpass||{A:[-136.4,620],B:[-102.2,756]},A=ov.A,B=ov.B,dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;
    const near=(p,r)=>{let best=null,bd=r*r;for(const c of CH)for(let k=0;k<c.S.length;k++){const q=c.S[k],d=(q.x-p[0])**2+(q.z-p[1])**2;if(d<bd){bd=d;best=c.P[k];}}return best;};
    const hA=near(A,4),hB=near(B,4);
    if(hA!=null&&hB!=null){
      let n=0;
      for(const c of CH)for(let k=0;k<c.S.length;k++){
        const q=c.S[k],rx=q.x-A[0],rz=q.z-A[1],t=(rx*ux+rz*uz)/L,off=Math.abs(-rx*uz+rz*ux);
        if(off>3||t<0||t>1)continue;
        c.P[k]=hA+(hB-hA)*t;q.overpass=true;n++;
      }
      window.EngineeringOverpass=Object.assign(window.EngineeringOverpass||{},{A,B,hA,hB,samples:n});
    }
  }
  // Every terrain vertex that supports a paved section must carry its grade.
  // Otherwise the ungraded vertex across an adjacent cell pulls the lane uphill.
  const terrainReach=Math.hypot(cwx,cwz);let pavedCore=new Uint8Array(NV);
  // 도로 높이 장: 폭(+인도) 안은 무게 1, 어깨 SH m 동안 0으로. 여러 사슬이 겹치면 거리 역제곱으로 섞어 교차로에서 턱이 없게
  // Keep the dense numerical loop out of the campus generator. Only the
  // caller needs to suspend, and every chain writes into the same fields.
  function addBand(ax,az,bx,bz,h0,h1,core){
    const dx=bx-ax,dz=bz-az,LL=dx*dx+dz*dz||1e-9,R=core+SH;
    const i0=Math.max(0,Math.floor((Math.min(ax,bx)-R-X0)/cwx));
    const i1=Math.min(PNX-1,Math.ceil((Math.max(ax,bx)+R-X0)/cwx));
    const j0=Math.max(0,Math.floor((Math.min(az,bz)-R-Z0)/cwz));
    const j1=Math.min(PNZ-1,Math.ceil((Math.max(az,bz)+R-Z0)/cwz));
    for(let j=j0;j<=j1;j++){
      const rz=Z0+j*cwz-az;
      for(let i=i0;i<=i1;i++){
        const rx=X0+i*cwx-ax;
        let t=(rx*dx+rz*dz)/LL;
        t=t<0?0:t>1?1:t;
        const ex=rx-dx*t,ez=rz-dz*t,d2=ex*ex+ez*ez;
        if(d2>=R*R)continue;
        const d=Math.sqrt(d2),v=j*PNX+i;
        let w=1;
        if(d>core){const u=(d-core)/SH;w=1-u*u*(3-2*u);}
        else pavedCore[v]=1;
        const om=w/(d2+1);
        SW[v]+=om;SWT[v]+=om*(h0+(h1-h0)*t);
        if(w>WM[v])WM[v]=w;
      }
    }
  }
  for(const c of CH){
    const S=c.S,P=c.P;
    for(let k=0;k+1<S.length;k++){
      if(k%24===0)yield;
      const A=S[k],Bq=S[k+1],a=A.a;
      addBand(A.x,A.z,Bq.x,Bq.z,P[k],P[k+1],a.h+(a.sw?a.ws:0)+terrainReach);
    }
  }
  // 손대지 않을 상자: 301동 부지(포디움 앞 광장, 계단, 비탈은 eng-towers.js 몫) + 다른 모듈이 window.RoadSmoothSkip 에 넣은 것. 상자 밖 5m 동안 서서히 0 으로
  const SKIP=[[106,1273,148,1409]].concat(Array.isArray(window.RoadSmoothSkip)?window.RoadSmoothSkip:[]);
  // Carry the grade at the upper driveway across the marked bays. Without the
  // terrace the DEM pitches the parked cars several metres down the hillside.
  const [lo,hi,farHi,farLo]=libraryParking.p;
  const length=Math.hypot(hi[0]-lo[0],hi[1]-lo[1]),width=Math.hypot(farLo[0]-lo[0],farLo[1]-lo[1]);
  const ux=(hi[0]-lo[0])/length,uz=(hi[1]-lo[1])/length;
  const edgeHeight=([x,z])=>{
    const cell=Math.round((z-Z0)/cwz)*PNX+Math.round((x-X0)/cwx);
    return SW[cell]>0?SWT[cell]/SW[cell]:gH0(x,z);
  };
  const y0=edgeHeight(farLo),y1=edgeHeight(farHi),shoulder=6;
  for(let j=Math.floor((hi[1]-shoulder-Z0)/cwz);j<=Math.ceil((farLo[1]+shoulder-Z0)/cwz);j++){
    for(let i=Math.floor((lo[0]-shoulder-X0)/cwx);i<=Math.ceil((farHi[0]+shoulder-X0)/cwx);i++){
      const x=X0+i*cwx-lo[0],z=Z0+j*cwz-lo[1],u=x*ux+z*uz,v=-x*uz+z*ux;
      const gap=Math.hypot(Math.max(-u,0,u-length),Math.max(-v,0,v-width));
      if(gap>=shoulder)continue;
      const weight=1-gap/shoulder,cell=j*PNX+i,target=y0+(y1-y0)*Math.max(0,Math.min(1,u/length))+(v-width)*.015;
      const original=SW[cell]>0?SWT[cell]/SW[cell]:gH0(x+lo[0],z+lo[1]);
      SW[cell]=1;SWT[cell]=original+(target-original)*weight;WM[cell]=Math.max(WM[cell],weight);
    }
  }
  // Each apron meets the surveyed access road. Work in a small rotated rectangle
  // and feather only its perimeter. The 311 east vestibule is built on this datum;
  // the original low-resolution footprint guard would put the 9 m embankment back.
  const entrances=new Map();
  function gradeApron(cx,cz,ux,uz,halfW,halfD,shoulder,target,fine=false){
    const distance=(x,z)=>Math.max(Math.abs((x-cx)*ux+(z-cz)*uz)-halfW,
      Math.abs(-(x-cx)*uz+(z-cz)*ux)-halfD);
    // distance is measured in the local axes, which can be slightly non-unit.
    // Enclose the rotated rectangle plus its full 3 m transition at the corners.
    const r=Math.hypot(halfW+3,halfD+3)/Math.hypot(ux,uz);
    aprons.push({cx,cz,distance,r});
    if(fine)fineAprons.push({cx,cz,r:Math.hypot(halfW,halfD)+shoulder,distance,shoulder,target});
    const radius=Math.hypot(halfW,halfD)+shoulder;
    for(let j=Math.floor((cz-radius-Z0)/cwz);j<=Math.ceil((cz+radius-Z0)/cwz);j++){
      for(let i=Math.floor((cx-radius-X0)/cwx);i<=Math.ceil((cx+radius-X0)/cwx);i++){
        const x=X0+i*cwx,z=Z0+j*cwz,dx=x-cx,dz=z-cz,u=dx*ux+dz*uz,v=-dx*uz+dz*ux;
        const gap=Math.hypot(Math.max(0,Math.abs(u)-halfW),Math.max(0,Math.abs(v)-halfD));
        if(gap>=shoulder)continue;
        const t=gap/shoulder,idx=j*PNX+i,weight=1-t*t*(3-2*t);
        // A neighbouring apron’s feather must not override a finished driving floor.
        if(weight>=(entrances.get(idx)?.[1]||0))entrances.set(idx,[target(x,z),weight]);
        // Mark otherwise untouched DEM cells as candidates for subdivision.
        if(!WM[idx]){WM[idx]=1;SW[idx]=1;SWT[idx]=gH0(x,z);}
      }
    }
  }
  // Keep the access between 27 and 28 on one downhill profile through both turns.
  const connector=D.r.find(r=>r.p[0]?.[0]===-89.1&&r.p[0][1]===504.2&&r.p.at(-1)[0]===-75.3);
  if(connector){
    const points=connector.p,first=edgeHeight(points[0]),last=edgeHeight(points.at(-1));
    const total=points.reduce((sum,q,i)=>sum+(i?Math.hypot(q[0]-points[i-1][0],q[1]-points[i-1][1]):0),0);
    let passed=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,begin=passed;
      gradeApron((a[0]+b[0])/2,(a[1]+b[1])/2,ux,uz,length/2+.9,4.0,2.2,(x,z)=>{
        const distance=begin+Math.max(0,Math.min(length,(x-a[0])*ux+(z-a[1])*uz));
        return first+(last-first)*distance/total;
      });
      passed+=length;
    }
  }
  // The guest-house car park meets the west lobby at grade on the September 2025 view.
  const guestLane=edgeHeight([791,-622]);
  gradeApron(797.1,-621.25,.335,.942,15.65,6.35,3.5,(x,z)=>
    guestLane+.014*(x-791)-.009*(z+622),true);
  // The two sides of the 23 laboratory passage are on the same walking level.
  // Smooth the DEM under its soffit so a grass bank cannot obstruct the opening.
  const labLane=edgeHeight([-21.4,380.5]);
  gradeApron(-16.05,369.3,.414,-.910,13.2,3.59,1.45,(x,z)=>labLane-.20+(z-380.5)*.014);
  // The narrow parking approach between the two pharmacy buildings rises gently
  // from the west service road; the DEM formerly raised its far end by two storeys.
  const pharmacyLane=edgeHeight([212.2,621]);
  gradeApron(224,620.7,1,0,13.8,5.0,2.2,(x,z)=>pharmacyLane+.036*(x-212.2)+.010*(z-621));
  // The field-photo stair between the two canteen lanes has level risers. The two
  // road fits previously left the entire change of grade at its midpoint.
  const canteenSteps=D.r[318];
  if(canteenSteps?.width===6.8){
    const [a,b]=canteenSteps.p,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
    const y0=edgeHeight(a),y1=edgeHeight(b);
    gradeApron((a[0]+b[0])/2,(a[1]+b[1])/2,ux,uz,len/2+.55,3.54,1.70,(x,z)=>{
      const t=Math.max(0,Math.min(1,((x-a[0])*ux+(z-a[1])*uz)/len));
      return y0+(y1-y0)*t-.045;
    });
  }
  // The steps from the pharmacy forecourt to Sin-yak Gaebal-ro pass
  // below the 13–20 gallery. Cut their bed between the two road landings.
  const pharmacySteps=D.r[521];
  if(pharmacySteps?.t==="steps"){
    const [a,b]=pharmacySteps.p,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
    const y0=edgeHeight(a),y1=edgeHeight(b);
    gradeApron((a[0]+b[0])/2,(a[1]+b[1])/2,ux,uz,len/2,5.1,4,(x,z)=>{
      const t=Math.max(0,Math.min(1,((x-a[0])*ux+(z-a[1])*uz)/len));
      return y0+(y1-y0)*t-.08;
    });
  }
  // At 69 the mapped stair joins two parallel access roads. Cut its bed to the
  // curb-to-curb gradient so the coarse DEM cannot cover the upper treads.
  const stair=animalStair,low=edgeHeight(stair.lowerRoad),high=edgeHeight(stair.upperRoad);
  const center=stair.point(stair.length/2);
  gradeApron(...center,stair.ux,stair.uz,stair.length/2,stair.width/2+1.72,2.25,(x,z)=>{
    const t=Math.max(0,Math.min(1,stair.distance(x,z)/stair.length));
    return low+(high-low)*t-.92*Math.pow(Math.sin(Math.PI*t),.72);
  });
  // Parking access under the surveyed third-cafeteria footbridge. Keep the
  // 75-1 plaza and the far pedestrian landing at their upper-road elevations.
  const bridge75=edgeHeight([-180.3,604.2]);
  gradeApron(-191.7,604.5,.047,.9989,44.5,3.82,1.65,(x,z)=>{
    const d=Math.abs((x+191.7)*.047+(z-604.5)*.9989);
    const t=Math.min(1,Math.max(0,(d-8)/36));
    return bridge75-4.52*(1-t*t*(3-2*t))-.03;
  });
  // Smooth the uphill section between the road and hospital court.
  // Leave the sidewalk and its junction with Gwanak-ro at their old grade.
  const vetRoad=window.BuildingGeometry?.hospitalAccess?.drive;
  if(vetRoad&&!window.ZoneSouth?.off){
    const a=vetRoad[1],b=vetRoad[3],dx=b[0]-a[0],dz=b[1]-a[1];
    const len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
    const low=edgeHeight(a),high=edgeHeight(b),skip=5;
    // Subdivide the long, narrow drive in short sections to keep the
    // refined tiles local to the lane, outside the hospital car park.
    const size=(len-skip)/5;
    for(let i=0;i<5;i++){
      const t=skip+(i+.5)*size;
      gradeApron(a[0]+t*ux,a[1]+t*uz,ux,uz,size/2,5.1,2.6,
        (x,z)=>low+(high-low)*((x-a[0])*ux+(z-a[1])*uz)/len,true);
    }
  }
  // The animal hospital's brick and glass lobby faces the short rising forecourt.
  const vetEntrance=edgeHeight([172,-703]);
  vetApronHeight=(x,z)=>vetEntrance+(z+703)*.029+(x-172)*.004;
  gradeApron(176.95,-690.8,.305,.952,14.8,3.8,1.4,vetApronHeight);
  // Below the hospital the west parking court joins the service lane. The south
  // approach turns uphill through the raised opening in the brick wing.
  const lowerVet=edgeHeight([117.9,-671.2]);
  const vetParking=(x,z)=>lowerVet+(x-117.9)*.057+(z+671.2)*.015;
  gradeApron(130.5,-677.9,.829,.560,22.5,10.2,3.4,vetParking);
  gradeApron(151.3,-660.4,.290,.957,12,9.6,3.0,vetParking);
  gradeApron(158.6,-644.2,.371,.928,16.1,8.2,4.9,vetParking);
  // The stadium pergola opens straight onto the roadside pavement.
  // 131 parking row and four AC pads.
  const level131=G.BYDONG?.get?.("131")?.ground??gH0(-48.2,937);
  gradeApron(-47.4,947.75,.0742,.9972,13.1,3.12,4.24,
    (x,z)=>level131+.41+(x+48.2)*.071+(z-937)*.08);
  gradeApron(-39.37,956.47,.996,-.09,4.82,2.25,1.7,
    x=>level131+3.03+(x+41.28)*.09);
  // The west bay of 313 meets the service lane above the forest bank.
  const court313=G.BYDONG?.get?.("313")?.ground??gH0(28.3,1171.6)-2.57;
  gradeApron(28.1,1171.32,.866,-.5,3.04,1.96,3.72,
    (x,z)=>court313+2.57+(x-28.3)*0.052+(z-1171.6)*0.04);
  // The apartment parking court follows the service road. The raw DEM rises 4 m
  // between the parking stripe and the doors over the width of a single car.
  const parkingWest=edgeHeight([744.4,-566.9]),parkingEast=edgeHeight([790.4,-584.4]);
  gradeApron(770.5,-567.5,.93525,-.35399,27.3,10.1,3.35,(x,z)=>{
    const u=(x-748.5)*.93525-(z+555.1)*.35399,v=(x-748.5)*.35399+(z+555.1)*.93525;
    return parkingWest+(parkingEast-parkingWest)*Math.min(1,Math.max(0,u/49.8))+.025*Math.min(1,Math.max(0,(v+11)/14));
  });
  // Coway's entrance plaza rises gently from the access lane. The basement ramp
  // on its left descends behind a railing, separated from the pedestrian forecourt.
  const parkRoad=edgeHeight([810.3,-384.8]);
  gradeApron(817.9,-376.6,-.6693,.7430,17.9,9.0,3.4,(x,z)=>{
    const u=-(x-834)*.6693+(z+385)*.7430,d=-(x-834)*.7430-(z+385)*.6693;
    const t=Math.min(1,Math.max(0,(15-d)/14)),ramp=Math.min(1,Math.max(0,(7.4-u)/1.3))*Math.min(1,Math.max(0,(u-1.5)/1.3));
    return parkRoad+.03+(.60-1.90*ramp)*t;
  });
  const stadiumWalk=edgeHeight([27.8,-370.2]);
  gradeApron(22.3,-370.2,.037,-.9993,7.4,4.7,2.9,(x,z)=>stadiumWalk+.008*(x-27.8)+.013*(z+370.2));
  const east311=edgeHeight([89.3,1444.3]);
  gradeApron(71.6,1446,0,1,21,9,8,(x,z)=>east311+(z-1444.3)*.033+(83-x)*.015);
  // The vehicle turnout in front of the seismic observatory joins the forest
  // access road at its west end and the entrance landing at its east end.
  const drive48=[251.65,874.97],front48=[274.3,890.6],len48=Math.hypot(front48[0]-drive48[0],front48[1]-drive48[1]);
  const ux48=(front48[0]-drive48[0])/len48,uz48=(front48[1]-drive48[1])/len48;
  const start48=edgeHeight(drive48),end48=start48+len48*.054;
  gradeApron((drive48[0]+front48[0])/2,(drive48[1]+front48[1])/2,ux48,uz48,len48*.5+1.5,5.0,4.8,(x,z)=>{
    const t=Math.max(0,Math.min(1,((x-drive48[0])*ux48+(z-drive48[1])*uz48)/len48));
    return start48+(end48-start48)*t;
  },true);
  // Forecourts cut into the engineering slope. Keep the public pavement grade
  // at the outer edge and ease into a level threshold behind the glass canopy.
  for(const [front,wall,zc,half,thresholdRise] of [[94.7,106.9,1384,8,.48],[103.4,106.4,1472.33,3.8,.18]]){
    const edge=edgeHeight([front,zc]);
    const slope=Math.max(-.17,Math.min(.17,(edgeHeight([front,zc+5])-edgeHeight([front,zc-5]))/10));
    gradeApron((front+wall)/2,zc,0,1,half+.6,(wall-front)/2+.8,3.6,(x,z)=>{
      const u=Math.max(0,Math.min(1,(x-front)/(wall-front)));
      return edge+(z-zc)*slope*(1-u)+thresholdRise*u;
    });
  }
  // The northern podium entry and its landing form one paved platform.
  // Keep the marked parking floor around the high-rise columns on the same grade
  // as the surveyed drive-through. The hillside resumes beyond the south façade.
  const parking302=edgeHeight([126.2,1525.4]);
  // Carry the driving floor across the outside of the turn at the east exit.
  // The ground rises again behind the shoulder of this single-lane service road.
  gradeApron(154,1517,0,1,20.8,5.2,8.5,(x,z)=>parking302+.11+(z-1525.4)*.008);
  gradeApron(129.2,1522.1,1,0,19.9,14.2,3.3,(x,z)=>parking302+(x-126.2)*.006+(z-1525.4)*.008);
  const north301=edgeHeight([124.5,1266.6]);
  const cross301=Math.max(-.035,Math.min(.035,(edgeHeight([144,1266.6])-edgeHeight([104,1266.6]))/40));
  gradeApron(124.5,1271.5,1,0,21.6,2.8,2.6,(x,z)=>north301+.46+(x-124.5)*cross301);
  // The parking shoulder along 310's south driveway is flush with the aisle.
  // Preserve the longitudinal grade to 302, then return to the rising forest
  // behind the last bay. The step on the original DEM crossed the parking row.
  const drive310=edgeHeight([23.8,1489.2]),end310=edgeHeight([58,1487.0]);
  gradeApron(40.2,1498.2,1,-.028,17.6,10.1,6.5,(x,z)=>
    drive310+(end310-drive310)*Math.max(0,Math.min(1,(x-23.8)/34.2))+.012*(z-1489.2));
  const south220=edgeHeight([230.9,-170.1]);
  gradeApron(241.4,-170.8,.878,.478,16.2,12.5,8.5,(x,z)=>south220+(x-230.9)*.025-(z+170.1)*.012);
  const skipK=(x,z)=>{let k=1;for(const b of SKIP){const dx=Math.max(b[0]-x,0,x-b[2]),dz=Math.max(b[1]-z,0,z-b[3]),d=Math.hypot(dx,dz);if(d<5)k=Math.min(k,d/5);}return k;};
  const BLD=(x,z)=>G.buildingAt&&G.buildingAt(x,z,0.5)&&!(ras(x,z)&1);
  // 건물 외곽선까지 거리(8m 까지). 건물 둘레 3m 안 땅은 절대 내리지 않고 3~8m 에서 서서히 허용한다(내리면 건물 바닥이 떠 보인다)
  const BG=new Map(),BGC=32,BL=(G.B&&G.B.length?G.B:D.b).filter(b=>b&&b.p&&b.p.length>2&&!b.collapsed);
  for(const b of BL){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of b.p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}b._rb=[x0-8,z0-8,x1+8,z1+8];
    for(let i=Math.floor(b._rb[0]/BGC);i<=Math.floor(b._rb[2]/BGC);i++)for(let j=Math.floor(b._rb[1]/BGC);j<=Math.floor(b._rb[3]/BGC);j++){const k=i+","+j;if(!BG.has(k))BG.set(k,[]);BG.get(k).push(b);}}
  const bDist=(x,z)=>{const l=BG.get(Math.floor(x/BGC)+","+Math.floor(z/BGC));if(!l)return 8;let best=8;for(const b of l){const r=b._rb;if(x<r[0]||x>r[2]||z<r[1]||z>r[3])continue;const P=b.p;let ins=false;
    for(let i=0,j=P.length-1;i<P.length;j=i++){const xi=P[i][0],zi=P[i][1],xj=P[j][0],zj=P[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;
      const dx=xi-xj,dz=zi-zj,L=dx*dx+dz*dz||1e-9;let t=((x-xj)*dx+(z-zj)*dz)/L;t=t<0?0:t>1?1:t;const d=Math.hypot(xj+dx*t-x,zj+dz*t-z);if(d<best)best=d;}if(ins)return 0;}return best;};
  PCELL=new Uint32Array(GNX*GNZ);let nz=0,dmax=0;let DL=WM;// WM 를 Δ 로 다시 쓴다
  for(let j=0;j<PNZ;j++)for(let i=0;i<PNX;i++){if(!i&&!(j%8))yield;const v=j*PNX+i,w=WM[v];if(w<=0){DL[v]=0;continue;}const x=X0+i*cwx,z=Z0+j*cwz;let dd=0;
    const sk=(ras(x,z)&1)?1:skipK(x,z);if(sk>0&&!(w<1&&BLD(x,z))){dd=w*sk*(SWT[v]/SW[v]-gH0(x,z));dd=Math.max(-22,Math.min(22,dd));if(dd<0){const bd=bDist(x,z);if(bd<8)dd*=Math.min(1,Math.max(0,(w<1?(bd-3)/5:1)));}if(Math.abs(dd)<0.015)dd=0;}
    const arrival=entrances.get(v);
    if(arrival)dd+=(arrival[0]-gH0(x,z)-dd)*arrival[1];
    // The adjoining mountain TIN shares the original campus perimeter elevations.
    // Finish the road earthworks before that seam so both meshes meet edge to edge.
    const inset=Math.max(0,Math.min(1,(x-X0)/12,(X1-x)/12,(z-Z0)/12,(Z1-z)/12));
    dd*=inset*inset*(3-2*inset);
    DL[v]=dd;if(!dd)continue;nz++;dmax=Math.max(dmax,Math.abs(dd));
    const ca=i%N===0?i/N-1:Math.floor(i/N),cb=Math.floor(i/N),za=j%N===0?j/N-1:Math.floor(j/N),zb=Math.floor(j/N);
    for(let cz=za;cz<=zb;cz++)for(let cx=ca;cx<=cb;cx++)if(cx>=0&&cz>=0&&cx<GNX&&cz<GNZ)PCELL[cz*GNX+cx]=1;}
  // 평평한 바닥(window.RoadSmoothPads=[{poly:[[x,z],...],edge:6}]): 다각형 안 땅을 한 높이로, 바깥 edge m 동안 섞는다. 높이는 둘레 도로(차도 폭 안) 높이 평균(없으면 안쪽 땅 평균).
  // 정문 광장(gate-plaza.js)이 쓴다: 광장 덱이 이 땅 위에 놓이므로 덱도 한 평면이 된다
  const PADS=Array.isArray(window.RoadSmoothPads)?[...window.RoadSmoothPads]:[];const padSt=[];
  // Only the little cabin sites are terraced. Keep the approach wooded and
  // feather the exposed downhill foundation back into the surrounding slope.
  for(const b of D.b)if(b.d==="107-1"||b.d==="107-3"){
    PADS.push({poly:b.p,edge:5,level:gH0(...b.c),levelFn:(x,z,y)=>y+.22*(gH0(x,z)-y)});
  }
  const pipP=(x,z,P)=>{let o=false;for(let a=0,b=P.length-1;a<P.length;b=a++){const A=P[a],Bp=P[b];if((A[1]>z)!==(Bp[1]>z)&&x<(Bp[0]-A[0])*(z-A[1])/(Bp[1]-A[1])+A[0])o=!o;}return o;};
  const edP=(x,z,P)=>{let m=1e9;for(let a=0,b=P.length-1;a<P.length;b=a++){const A=P[b],Bp=P[a],dx=Bp[0]-A[0],dz=Bp[1]-A[1],l=dx*dx+dz*dz||1;const t=Math.max(0,Math.min(1,((x-A[0])*dx+(z-A[1])*dz)/l));m=Math.min(m,Math.hypot(x-A[0]-dx*t,z-A[1]-dz*t));}return m;};
  const markV=(i,j)=>{const ca=i%N===0?i/N-1:Math.floor(i/N),cb=Math.floor(i/N),za=j%N===0?j/N-1:Math.floor(j/N),zb=Math.floor(j/N);for(let cz=za;cz<=zb;cz++)for(let cx=ca;cx<=cb;cx++)if(cx>=0&&cz>=0&&cx<GNX&&cz<GNZ)PCELL[cz*GNX+cx]=1;};
  // On the east side of the animal hospital drive, a single parking space
  // straddles the fold in the DEM. Fill only the low side on the finer grid.
  // Keep the downhill path and the brick wing's exterior stair on their grades.
  const bayX=182.1,bayZ=-703.3,radius=5.1;
  for(let j=Math.floor((bayZ-radius-Z0)/cwz);j<=Math.ceil((bayZ+radius-Z0)/cwz);j++)
    for(let i=Math.floor((bayX-radius-X0)/cwx);i<=Math.ceil((bayX+radius-X0)/cwx);i++)markV(i,j);
  fineAprons.push({cx:bayX,cz:bayZ,r:radius,shoulder:3.4,
    distance:(x,z)=>Math.hypot(x-bayX,z-bayZ)-1.7,
    target:(x,z)=>Math.max(baseGrade(x,z),vetEntrance+1.53+(x-bayX)*.08-(z+703.6)*.055)
  });
  for(const pd of PADS){const P=pd&&pd.poly;if(!P||P.length<3)continue;const E=pd.edge||6;let b0=1e9,b1=1e9,b2=-1e9,b3=-1e9;for(const q of P){b0=Math.min(b0,q[0]);b2=Math.max(b2,q[0]);b1=Math.min(b1,q[1]);b3=Math.max(b3,q[1]);}
    const i0=Math.max(0,Math.floor((b0-E-12-X0)/cwx)),i1=Math.min(PNX-1,Math.ceil((b2+E+12-X0)/cwx)),j0=Math.max(0,Math.floor((b1-E-12-Z0)/cwz)),j1=Math.min(PNZ-1,Math.ceil((b3+E+12-Z0)/cwz));
    let L=pd.level,sr=0,nr=0,sg=0,ng=0;if(L==null){for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const v=j*PNX+i,x=X0+i*cwx,z=Z0+j*cwz;const dd=edP(x,z,P);if(dd>12)continue;
      if(SW[v]>0&&(ras(x,z)&1)&&!pipP(x,z,P)){sr+=gH0(x,z)+DL[v];nr++;}else if(pipP(x,z,P)){sg+=gH0(x,z);ng++;}}L=nr?sr/nr:ng?sg/ng:null;}
    if(L==null)continue;L+=(pd.raise||0);let nv=0;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const v=j*PNX+i,x=X0+i*cwx,z=Z0+j*cwz;if(pavedCore[v]&&!pipP(x,z,P))continue;const ins=pipP(x,z,P);let f=1;if(!ins){const d=edP(x,z,P)-2;if(d>=E)continue;if(d>0){const u=d/E;f=1-u*u*(3-2*u);}}// 다각형 밖 2m 까지는 같은 높이(가장자리 칸 보간이 새지 않게)
      const lv=typeof pd.levelFn==="function"?pd.levelFn(x,z,L):L;
      const g0=gH0(x,z),cur=g0+DL[v],dd=(lv-g0)*f+(cur-g0)*(1-f);DL[v]=Math.abs(dd)<0.015?0:dd;if(DL[v]){markV(i,j);nv++;}}
    pd._level=L;padSt.push({level:+L.toFixed(2),roadSamples:nr,verts:nv});}
  let ncell=0;PH=SW;// SW 를 높이 배열로 다시 쓴다(바뀐 칸 꼭짓점만 채움)
  for(let cz=0;cz<GNZ;cz++)for(let cx=0;cx<GNX;cx++){
    const cell=cz*GNX+cx;
    if(!PCELL[cell])continue;
    if(ncell++%64===0)yield;
    PCELL[cell]=1+N*(cz*PNX+cx);
    // The preceding row and column already wrote their shared edge.
    const j0=cz*N+(cz&&PCELL[cell-GNX]?1:0),i0=cx*N+(cx&&PCELL[cell-1]?1:0);
    for(let j=j0;j<=cz*N+N;j++)for(let i=i0;i<=cx*N+N;i++){
      const v=j*PNX+i;PH[v]=gH0(X0+i*cwx,Z0+j*cwz)+DL[v];}
  }
  SMS.stats={N,gradeIt:gIt,steep:null,pads:padSt,cells:ncell,verts:nz,maxDelta:+dmax.toFixed(2),ms:Math.round(clock()-t1)};SMS.cwx=cwx;SMS.cwz=cwz;
  // The live apron callbacks share this scope. Retain the finished heights
  // through PH only, not the weights, masks and construction lookups.
  SW=SWT=WM=DL=pavedCore=null;
  for(const table of [entrances,BG,JH,JR,junctionChange])table.clear();
  if(!ncell){PCELL=null;PH=null;}}
WAYS.length=0;

// Between the 301 frontage and the lower service lane the two road axes
// are only 15–17 m apart, with about 7 m between their finished elevations.
// Keep both paved cross-sections on their own grade and put the bank between
// their outside edges. The finer grid only replaces these few terrain cells.
if(PCELL){
  const cellX=(X1-X0)/GP.widthSegments,cellZ=(Z1-Z0)/GP.heightSegments;
  const i0=Math.floor((76-X0)/cellX),i1=Math.ceil((160-X0)/cellX);
  const j0=Math.floor((1123-Z0)/cellZ),j1=Math.ceil((1257-Z0)/cellZ);
  const sub=24,cols=(i1-i0)*sub,rows=(j1-j0)*sub,left=X0+i0*cellX,top=Z0+j0*cellZ;
  const dx=cellX/sub,dz=cellZ/sub,levels=new Float32Array((cols+1)*(rows+1));
  const upper=[],lower=[];
  for(const c of CH)for(let k=1;k<c.S.length;k++){
    const a=c.S[k-1],b=c.S[k];
    if(Math.max(a.z,b.z)<1123||Math.min(a.z,b.z)>1260)continue;
    if(![225,222,223,251].includes(a.a.i))continue;
    const list=a.a.i===251||a.a.i===223?lower:upper;
    const sx=b.x-a.x,sz=b.z-a.z;
    list.push({a,sx,sz,length2:sx*sx+sz*sz||1,y0:gH(a.x,a.z),y1:gH(b.x,b.z),width:a.a.h+(a.a.sw?a.a.ws+.9:.4)});
  }
  // The distance to a road axis changes by at most the distance travelled.
  // A segment further than the nearest by a tile diagonal at the centre
  // cannot be nearest anywhere in that tile. Keep ties in survey order.
  const tile=8,feather=4,diagonal=Math.hypot(dx,dz)*(tile-1)+1e-7;
  const distances=new Float64Array(Math.max(upper.length,lower.length));
  const nearUpper=[],nearLower=[],a={},b={};
  function closest(segments,x,z,out){
    let best=null,bestT=0,bestD2=Infinity;
    for(let k=0;k<segments.length;k++){
      const seg=segments[k];
      const rx=x-seg.a.x,rz=z-seg.a.z,t=Math.max(0,Math.min(1,(rx*seg.sx+rz*seg.sz)/seg.length2));
      const dx=rx-t*seg.sx,dz=rz-t*seg.sz,d2=dx*dx+dz*dz;
      if(!out)distances[k]=d2;
      if(d2<bestD2){bestD2=d2;best=seg;bestT=t;}
    }
    const d=Math.sqrt(bestD2);
    if(!out)return d;
    const {a,sx,sz,y0,y1,width}=best;
    out.x=a.x+bestT*sx;out.z=a.z+bestT*sz;
    out.width=width;out.gap=d-width;
    out.height=y0+(y1-y0)*bestT-.012*Math.min(width,d);
  }
  function shortlist(segments,x,z,list){
    const limit=closest(segments,x,z)+diagonal;
    // The bank stops affecting the surface four metres past the pavement.
    // If one road can reach the tile, keep both lists for the blend.
    let n=0,touches=false;
    for(let k=0;k<segments.length;k++)if(distances[k]<Infinity&&distances[k]<=limit*limit){
      const seg=segments[k],reach=seg.width+feather+diagonal*.5;
      list[n++]=seg;
      if(distances[k]<=reach*reach)touches=true;
    }
    list.length=n;
    return touches;
  }
  const ease=n=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};
  for(let row=0;row<=rows;row+=tile)for(let col=0;col<=cols;col+=tile){
    yield;
    const endI=Math.min(col+tile-1,cols),endJ=Math.min(row+tile-1,rows);
    const cx=left+(col+endI)*.5*dx,cz=top+(row+endJ)*.5*dz;
    const hi=shortlist(upper,cx,cz,nearUpper),lo=shortlist(lower,cx,cz,nearLower);
    const active=(hi||lo)&&nearUpper.length&&nearLower.length;
    for(let j=row;j<=endJ;j++)for(let i=col;i<=endI;i++){
      const x=left+i*dx,z=top+j*dz;
      let y=gH(x,z);
      // Feather back to the surveyed road where the two approaches meet.
      const fade=active&&ease((z-1127)/8)*ease((1251-z)/12)*
        ease(Math.min(i,cols-i,j,rows-j)/4);
      if(fade>0){
        closest(nearUpper,x,z,a);closest(nearLower,x,z,b);
        const gap=Math.min(a.gap,b.gap),weight=fade*ease(1-Math.max(0,gap)/feather);
        if(weight>0){
          const mix=ease(.5+(b.gap-a.gap)/Math.max(1,2*(Math.max(0,a.gap)+Math.max(0,b.gap))));
          const separation=Math.hypot(a.x-b.x,a.z-b.z);
          const split=ease((separation-a.width-b.width+3)/4);
          const surface=(a.height+b.height)*.5+(a.height-b.height)*(mix-.5)*split;
          y+=(surface-y)*weight;
        }
      }
      levels[j*(cols+1)+i]=y;
    }
  }
  terrace={sub,i0,i1,j0,j1,cols,rows,dx,dz,left,top,levels,
    heightAt(x,z){
      const u=(x-left)/dx,v=(z-top)/dz;
      if(u<0||v<0||u>=cols||v>=rows)return;
      const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j,k=j*(cols+1)+i;
      const a=levels[k],b=levels[k+cols+1],c=levels[k+cols+2],d=levels[k+1];
      return s+t<=1?a+(d-a)*s+(b-a)*t:c+(b-c)*(1-s)+(d-c)*(1-t);
    }};
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)PCELL[j*GP.widthSegments+i]=1+PN*(j*PNX+i);
}

if(practice?.resample){practice.resample(gH);practiceHeight=practice.heightAt;}
// A coarse DEM cell can straddle a retaining bank and two neighbouring roads.
// Refine only the cells around paved cross-sections that still tip sideways.
// Keep the existing height along each centreline, including the grades at
// junctions, and blend back to the existing hillside behind the pavement.
function mappedWidth(q,side){
    const a=q.a;
    if(!(side>0?a.right:a.left))return a.h+.25;
    if(a.wl!=null)return a.h+(side>0?a.wr:a.wl);// 답사로 잰 보도는 그 폭 그대로
    const n=Math.hypot(q.nx,q.nz)||1;
    for(let d=a.h+a.ws-.5;d<=a.h+7;d+=.7)
      if(ras(q.x+side*d*q.nx/n,q.z+side*d*q.nz/n)&16)return Math.min(a.h+6,Math.max(a.h+a.ws,d+1));
    return a.h+a.ws;
}

function* gradeCrossSections(){
  if(!PCELL)return null;
  const nx=GP.widthSegments,nz=GP.heightSegments,cw=(X1-X0)/nx,ch=(Z1-Z0)/nz,sub=LOW?9:8;
  const tiles=new Array(nx*nz),steps=sub+1;
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const eachCell=(ax,az,bx,bz,fn)=>{
    const i0=Math.max(0,Math.floor((ax-X0)/cw)),i1=Math.min(nx-1,Math.floor((bx-X0)/cw));
    const j0=Math.max(0,Math.floor((az-Z0)/ch)),j1=Math.min(nz-1,Math.floor((bz-Z0)/ch));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(fn(i+j*nx,i,j)===true)return true;
    return false;
  };
  const changedCell=cell=>!!tiles[cell]?.changed;
  // Keep construction bins out of the closures returned to the live ground sampler.
  function* fillTiles(){
  const bins=new Array(nx*nz);
  for(const [chainId,chain] of CH.entries()){
    yield;
    let prev;
    for(const q of chain.S){
      const n=Math.hypot(q.nx,q.nz)||1,ux=q.nx/n,uz=q.nz/n,h=baseGrade(q.x,q.z);
      const left=mappedWidth(q,-1),right=mappedWidth(q,1);
      let slope=0;
      for(const side of [-1,1]){
        const w=side>0?right:left;
        let previous=h,offset=0;
        for(const d of [Math.max(.4,q.a.h-.35),Math.max(q.a.h+.05,w-.25)]){
          const y=baseGrade(q.x+side*d*ux,q.z+side*d*uz);
          slope=Math.max(slope,Math.abs(y-previous)/Math.max(d-offset,.8));
          previous=y;offset=d;
        }
      }
      const current={x:q.x,z:q.z,h,left,right,weight:smooth((slope-.045)/.10)};
      if(prev){
        const dx=q.x-prev.x,dz=q.z-prev.z,ll=dx*dx+dz*dz;
        if(ll>1e-5){
          const radius=Math.max(left,right,prev.left,prev.right)+4;
          const seg={a:prev,b:current,dx,dz,ll,chainId,reach2:radius*radius+1e-7};
          eachCell(Math.min(q.x,prev.x)-radius,Math.min(q.z,prev.z)-radius,
            Math.max(q.x,prev.x)+radius,Math.max(q.z,prev.z)+radius,(cell,i,j)=>{
              if(!PCELL[cell])return;
              (bins[cell]??=[]).push(seg);
              if(!(prev.weight||current.weight)||practice?.ownsCell?.(i,j))return;
              if(terrace&&i>=terrace.i0&&i<terrace.i1&&j>=terrace.j0&&j<terrace.j1)return;
              tiles[cell]=true;
            });
        }
      }
      prev=current;
    }
  }
  // Narrow forecourts can sit between the old DEM vertices. Apply their
  // surveyed grades on the very grid that renders the bank, including its seam.
  const fineCells=new Map();
  for(const apron of fineAprons){
    const {cx,cz,r}=apron;
    eachCell(cx-r-cw,cz-r-ch,cx+r+cw,cz+r+ch,cell=>{
      if(!PCELL[cell])return;
      if(!fineCells.has(cell))fineCells.set(cell,[]);
      fineCells.get(cell).push(apron);tiles[cell]=true;
    });
  }
  // Only nearby forecourts can affect a road grade. Do not mark extra cells
  // for subdivision: fineCells above is the separate surveyed terrain layer.
  const marginCells=new Map();
  for(const {cx,cz,r,distance} of aprons){
    eachCell(cx-r,cz-r,cx+r,cz+r,cell=>{
      if(!tiles[cell])return;
      if(!marginCells.has(cell))marginCells.set(cell,[]);
      marginCells.get(cell).push(distance);
    });
  }
  const used=new Int32Array(CH.length),distances=new Float32Array(CH.length),candidateWeights=new Float32Array(CH.length);
  const differences=new Float32Array(CH.length),active=new Uint32Array(CH.length);let serial=0;
  const has=(i,j)=>i>=0&&j>=0&&i<nx&&j<nz&&!!tiles[j*nx+i];
  // Keep up to 32 tiles in one page. The largest local sample index
  // is 3199 and still fits in sharedVertex's Uint16 indices.
  const stride=steps*steps;
  let levels,offset=0;
  function gradeTile(i,j,cell){
    const west=has(i-1,j),east=has(i+1,j),north=has(i,j-1),south=has(i,j+1);
    const margins=marginCells.get(cell);
    if(!levels||offset===levels.length){levels=new Float32Array(stride*32);offset=0;}
    const segments=bins[cell]||[],nearby=fineCells.get(cell);let changed=false;
    for(let v=0;v<=sub;v++)for(let u=0;u<=sub;u++){
      const x=X0+(i+u/sub)*cw,z=Z0+(j+v/sub)*ch,raw=baseGrade(x,z);
      const rim=Math.min(west?2:u,east?2:sub-u,north?2:v,south?2:sub-v);
      let y=raw;
      let margin=3;
      if(margins)for(const distance of margins)margin=Math.min(margin,distance(x,z));
      if(rim>0&&margin>0){
        // Use one orthogonal projection per chain. Near two competing
        // pavements blend their targets, instead of switching at a bisector.
        serial++;let count=0;
        for(let k=0;k<segments.length;k++){
          const {a,b,dx,dz,ll,chainId,reach2}=segments[k];
          const rx=x-a.x,rz=z-a.z,t=Math.max(0,Math.min(1,(rx*dx+rz*dz)/ll));
          const ex=rx-t*dx,ez=rz-t*dz;
          // Outside both widths plus the shoulder no grade can contribute.
          // Keep the original hypot and tie handling at the edge.
          if(ex*ex+ez*ez>reach2)continue;
          const off=Math.hypot(ex,ez);
          if(used[chainId]===serial&&distances[chainId]<=off)continue;
          const right=dx*rz-dz*rx>=0,w=right?a.right+(b.right-a.right)*t:a.left+(b.left-a.left)*t;
          if(off>=w+4)continue;
          const rank=off<=w?off/w:1+(off-w)/3;
          if(used[chainId]!==serial){used[chainId]=serial;active[count++]=chainId;}
          distances[chainId]=off;
          // A neighbouring hillside must not push up a pavement just because
          // its axis is close. Let the two road shoulders meet in the gap.
          candidateWeights[chainId]=smooth((w+2.5-off)/2)/(.12+rank*rank)**2;
          const target=a.h+(b.h-a.h)*t-.012*Math.min(off,w);
          differences[chainId]=(target-raw)*smooth((w+4-off)/3);
        }
        let sum=0,delta=0;
        for(let k=0;k<count;k++){const id=active[k];sum+=candidateWeights[id];delta+=differences[id]*candidateWeights[id];}
        if(sum)y+=delta/sum*smooth(rim/2)*smooth(margin/3);
      }
      if(nearby&&rim>0)for(const apron of nearby){
        const dist=apron.distance(x,z);
        if(dist<apron.shoulder)y+=(apron.target(x,z)-y)*smooth(1-dist/apron.shoulder)*smooth(rim/2);
      }
      levels[offset+v*steps+u]=y;if(Math.abs(y-raw)>.012)changed=true;
    }
    // Keep the original true marker for neighbours. All samples are overwritten on reuse.
    if(changed){tiles[cell]={levels,offset,changed};offset+=stride;}
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const cell=i+j*nx;
    if(cell%4===0)yield;
    if(tiles[cell])gradeTile(i,j,cell);
  }
  }
  yield* fillTiles();
  // At a corner four cells meet, including diagonally opposite cells.
  // Use one elevation on both sides of every refined edge, returning exactly
  // to the old terrain wherever one of its neighbouring cells was retained.
  // At most four tiles touch one vertex. Borrow the same four slots until
  // the next lookup. The crossfall solver copies only the entries it retains.
  const refs={levels:new Array(4),indices:new Uint16Array(4),n:0,boundary:false};
  function sharedVertex(gx,gz){
    refs.n=0;refs.boundary=false;
    for(let j=Math.floor((gz-.001)/sub);j<=Math.floor(gz/sub);j++)
      for(let i=Math.floor((gx-.001)/sub);i<=Math.floor(gx/sub);i++){
        const tile=i>=0&&i<nx&&j>=0&&j<nz?tiles[i+j*nx]:null;
        if(!tile?.changed){refs.boundary=true;continue;}
        refs.levels[refs.n]=tile.levels;
        refs.indices[refs.n++]=tile.offset+(gz-j*sub)*steps+gx-i*sub;
      }
    return refs;
  }
  for(let cell=0;cell<tiles.length;cell++){
    if(cell%16===0)yield;
    const tile=tiles[cell];if(!tile?.changed)continue;
    const i=cell%nx,j=Math.floor(cell/nx);
    for(let v=0;v<=sub;v++)for(let u=0;u<=sub;u+=v>0&&v<sub?sub:1){
      const gx=i*sub+u,gz=j*sub+v,s=sharedVertex(gx,gz);
      // Neighbours on the same page have distinct offsets.
      if(s.levels[0]!==tile.levels||s.indices[0]!==tile.offset+v*steps+u)continue;
      let h=0;
      if(s.boundary)h=baseGrade(X0+gx*cw/sub,Z0+gz*ch/sub);
      else{
        for(let k=0;k<s.n;k++)h+=s.levels[k][s.indices[k]];
        h/=s.n;
      }
      for(let k=0;k<s.n;k++)s.levels[k][s.indices[k]]=h;
    }
  }
  return {tiles,sub,nx,cw,ch,sharedVertex,
    heightAt(x,z){
      const gx=(x-X0)/cw,gz=(z-Z0)/ch,i=Math.floor(gx),j=Math.floor(gz);
      if(i<0||j<0||i>=nx||j>=nz)return;
      const tile=tiles[i+j*nx];if(!tile?.changed)return;
      const u=(gx-i)*sub,v=(gz-j)*sub,a=Math.floor(u),b=Math.floor(v),s=u-a,t=v-b,k=tile.offset+b*steps+a,H=tile.levels;
      return s+t<=1?H[k]+(H[k+1]-H[k])*s+(H[k+steps]-H[k])*t:
        H[k+steps+1]+(H[k+steps]-H[k+steps+1])*(1-s)+(H[k+1]-H[k+steps+1])*(1-t);
    },
    overlaps(x0,z0,x1,z1){
      return eachCell(x0,z0,x1,z1,changedCell);
    }};
}
sections=yield* gradeCrossSections();
const RUNS=[];// {c,side,pts:[{x,z,s,nx,nz,h,ws,top}]}
const cwNear=(c,s,pad)=>{for(const o of c.cw)if(Math.abs(o.s-s)<o.w/2+pad)return o;return null;};
const B=(x,z)=>G.buildingAt&&G.buildingAt(x,z,0.3);
for(const c of CH){
  yield;
  if(!c.S.some(q=>q.a.sw))continue;
  for(const side of [1,-1]){const ci=side>0?0:1;const s0=c.trimS[ci],s1=c.len-c.trimE[ci];if(s1-s0<3)continue;
    let cur=null;const flush=()=>{if(cur&&cur.pts.length>=2&&cur.pts[cur.pts.length-1].s-cur.pts[0].s>=3)RUNS.push(cur);cur=null;};
    const n=Math.max(2,Math.ceil((s1-s0)/2.5));
    for(let j=0;j<=n;j++){const s=s0+(s1-s0)*j/n;const p=at(c,s),a=p.a;if(!(side>0?a.right:a.left)||window.Survey?.bare?.(a.i,(side>0)===!a.rev,p.x,p.z)){flush();continue;}
      const nl=Math.hypot(p.nx,p.nz)||1,ux=p.nx/nl*side,uz=p.nz/nl*side,mit=nl;// 단위 법선(쪽 반영)과 마이터 배율
      let ws=mappedWidth(p,side)-a.h;
      // Follow the actual clear corridor beside long facades. A fixed-width
      // ribbon can lose its outer half to the building clipper (e.g. road 377).
      let wallLimit=Infinity;
      const wallAt=w=>B(p.x+ux*(a.h+w)*mit,p.z+uz*(a.h+w)*mit);
      for(let w=.55;w<ws+.4;w+=.4){
        const outer=Math.min(w,ws);
        if(wallAt(outer)){
          let lo=Math.max(0,outer-.4),hi=outer;
          for(let step=0;step<4;step++){const middle=(lo+hi)/2;if(wallAt(middle))hi=middle;else lo=middle;}
          wallLimit=lo-.06;ws=wallLimit;break;
        }
      }
      if(ws<.75){flush();continue;}
      const mx=p.x+ux*(a.h+ws*0.5)*mit,mz=p.z+uz*(a.h+ws*0.5)*mit,ix=p.x+ux*(a.h+0.7)*mit,iz=p.z+uz*(a.h+0.7)*mit;
      const bad=(ras(mx,mz)&1)||(ras(ix,iz)&1)||B(mx,mz);
      if(bad){flush();continue;}
      if(!cur)cur={c,side,pts:[]};cur.pts.push({x:p.x,z:p.z,s,ux,uz,mit,h:a.h,ws,wallLimit,major:a.major,top:CURB});}
    flush();}}
// 폭 다듬기(이웃 평균) + 경사로(횡단보도 자리)
for(const R of RUNS){
  yield;
  const P=R.pts,cw=R.c.cw;
  // Keep unfiltered widths on the left. The current and next two are
  // still untouched, so the addition order is the same as for a copy.
  let left,older;
  for(let k=0;k<P.length;k++){
    const q=P[k],w=q.ws;
    let sum=0,n=0;
    if(k>1){sum+=older;n++;}
    if(k){sum+=left;n++;}
    for(let j=k;j<P.length&&j<=k+2;j++){sum+=P[j].ws;n++;}
    q.ws=Math.min(sum/n,q.wallLimit);
    older=left;left=w;
    for(let j=0;j<cw.length;j++){
      const o=cw[j],offset=Math.abs(o.s+R.side*o.h*o.skew-q.s);
      if(offset<o.w/2+1.2){
        const d=offset-o.w/2;
        q.top=d<=0?0.03:0.03+(CURB-.03)*Math.min(1,d/1.2);
        break;
      }
    }
  }
}

// Two approaches can share a gate or tightly curved footway even after their
// individual road grades have been fitted. Limit the crossfall of the surface
// actually being rendered there, while anchoring the road axes at their grade.
function* settleCrossfalls(){
  if(!sections)return;
  const vertices=new Map(),constraints=[],carriageways=[],sidewalks=[],fixedAxes=[];
  function touchesApron(x,z){
    for(let i=0;i<aprons.length;i++){
      const p=aprons[i];
      if(Math.abs(x-p.cx)<=p.r&&Math.abs(z-p.cz)<=p.r&&p.distance(x,z)<.25)return true;
    }
    return false;
  }
  function point(x,z){
    if(x<=X0||x>=X1||z<=Z0||z>=Z1)return {fixed:gH(x,z),terms:[]};
    const {nx,cw,ch,tiles}=sections,i=Math.floor((x-X0)/cw),j=Math.floor((z-Z0)/ch);
    const tile=tiles[i+j*nx],onTerrace=terrace&&i>=terrace.i0&&i<terrace.i1&&j>=terrace.j0&&j<terrace.j1;
    if(!onTerrace&&!tile?.changed)return {fixed:gH(x,z),terms:[]};
    const sub=onTerrace?terrace.sub:sections.sub,u=((x-X0)/cw-i)*sub,v=((z-Z0)/ch-j)*sub;
    const a=Math.floor(u),b=Math.floor(v),s=u-a,t=v-b,tri=s+t<=1?
      [[0,0,1-s-t],[1,0,s],[0,1,t]]:[[1,1,s+t-1],[0,1,1-s],[1,0,1-t]];
    let fixed=0;const terms=[];
    for(const [di,dj,w] of tri){
      if(w<1e-8)continue;
      const gx=i*sub+a+di,gz=j*sub+b+dj,px=X0+gx*cw/sub,pz=Z0+gz*ch/sub;
      const key=sub+':'+gx+','+gz;let vertex=vertices.get(key);
      if(!vertex){
        const stores=[];
        if(onTerrace){const row=gz-terrace.j0*sub,col=gx-terrace.i0*sub;
          if(row>0&&row<terrace.rows&&col>0&&col<terrace.cols)stores.push([terrace.levels,row*(terrace.cols+1)+col]);
        }else{
          const shared=sections.sharedVertex(gx,gz);
          if(!shared.boundary)for(let k=0;k<shared.n;k++)stores.push([shared.levels[k],shared.indices[k]]);
        }
        const locked=!stores.length||px<=X0+.01||px>=X1-.01||pz<=Z0+.01||pz>=Z1-.01||
          touchesApron(px,pz);
        const h=gH(px,pz);vertex={h,original:h,locked,stores};vertices.set(key,vertex);
      }
      if(vertex.locked)fixed+=vertex.h*w;else terms.push([vertex,w]);
    }
    return {fixed,terms};
  }
  function bound(a,b,limit,list=constraints){
    const coeff=new Map(a.terms);
    for(const [v,w] of b.terms)coeff.set(v,(coeff.get(v)||0)-w);
    const terms=[...coeff],norm=terms.reduce((sum,[,w])=>sum+w*w,0);
    if(norm>.025)list.push({terms,norm,offset:a.fixed-b.fixed,limit});
  }
  // Only the previous section, the next section and the grade on the left
  // are needed to decide which neighbours to constrain. Keep two rows.
  function sampleRow(row,q,original){
    row.q=null;row.bad=false;
    const radius=(q.a.h+6)*Math.hypot(q.nx,q.nz);
    const local=terrace&&q.x+radius>=terrace.left&&q.x-radius<=terrace.left+terrace.cols*terrace.dx&&
      q.z+radius>=terrace.top&&q.z-radius<=terrace.top+terrace.rows*terrace.dz;
    if(!local&&!sections.overlaps(q.x-radius,q.z-radius,q.x+radius,q.z+radius))return;
    row.q=q;row.original=original;
    const offsets=row.offsets,left=mappedWidth(q,-1)-.12,right=mappedWidth(q,1)-.12;
    const nl=Math.ceil(left/1.2),nr=Math.ceil(right/1.2);
    let i=0;
    for(let k=nl;k>0;k--)offsets[i++]=-left*k/nl;
    offsets[i++]=0;
    for(let k=1;k<=nr;k++)offsets[i++]=right*k/nr;
    row.count=i;
    let h;
    for(let k=0;k<i;k++){
      const d=offsets[k],y=gH(q.x+d*q.nx,q.z+d*q.nz);
      if(k&&Math.abs(y-h)>.13*(d-offsets[k-1])+.025){row.bad=true;break;}
      h=y;
    }
  }
  function constrainRow(row){
    const {q,offsets,count}=row;
    let centre,previous;
    for(let k=0;k<count;k++){
      const d=offsets[k],now=point(q.x+d*q.nx,q.z+d*q.nz);
      if(!d)centre=now;
      if(k)bound(now,previous,.075*(d-offsets[k-1]));
      previous=now;
    }
    // Keep the longitudinal road profile even beside a junction.
    bound(centre,{fixed:gH(q.x,q.z),terms:[]},.10,fixedAxes);
    if(row.original){
      // At a sharp turn the miter extends beyond the nominal width.
      // Constrain the full clear driving section perpendicular to the axis.
      const n=Math.hypot(q.nx,q.nz)||1,half=q.a.h-.38,steps=2*Math.ceil(half/.8);
      for(let i=0;i<=steps;i++){
        const off=half*(2*i/steps-1),now=point(q.x+q.nx*off/n,q.z+q.nz*off/n);
        if(i)bound(previous,now,.07*(2*half/steps),carriageways);
        previous=now;
      }
    }
  }
  let row={offsets:[]},next={offsets:[]};
  for(const c of CH){
    yield;
    let leftBad=false,n=0;row.q=null;row.bad=false;
    for(let k=0;k<c.S.length;k++){
      const q=c.S[k],end=c.S[k+1];
      for(let s=q.s;;s+=1.15){
        if(++n>24){yield;n=1;}
        sampleRow(next,s===q.s?q:at(c,s),s===q.s);
        if(row.q&&(leftBad||row.bad||next.bad))constrainRow(row);
        leftBad=row.bad;
        const tmp=row;row=next;next=tmp;
        if(!end||s+1.15>=end.s-.3)break;
      }
    }
    if(row.q&&(leftBad||row.bad))constrainRow(row);
  }
  // The smoothed sidewalk width, curb cuts and corner miter are determined
  // by RUNS. Use those actual end points at tight outside bends such as 377.
  let sampled=0;
  for(const run of RUNS)for(const q of run.pts){
    if(sampled++%128===0)yield;
    const w0=q.h*q.mit+.20,w1=(q.h+q.ws)*q.mit-.08,n=Math.max(2,Math.ceil((w1-w0)/.8));
    // Height is only needed up to the first steep pair. Recreate the
    // profile coordinates on demand when the whole run needs constraints.
    let last,steep=false;
    for(let j=0;j<=n;j++){
      const w=w0+(w1-w0)*j/n,h=gH(q.x+q.ux*w,q.z+q.uz*w);
      if(j&&Math.abs(h-last)>.09*(w1-w0)/n){steep=true;break;}
      last=h;
    }
    if(!steep)continue;
    let previous;
    for(let j=0;j<=n;j++){
      const w=w0+(w1-w0)*j/n,now=point(q.x+q.ux*w,q.z+q.uz*w);
      if(previous)bound(previous,now,.065*(w1-w0)/n,sidewalks);
      previous=now;
    }
  }
  const clampTo=(x,lo,hi)=>{const cap=x>hi?hi:x;return cap<lo?lo:cap;};
  function solve(c,amount){
    const terms=c.terms;
    let d=c.offset;
    for(let i=0;i<terms.length;i++)d+=terms[i][0].h*terms[i][1];
    const error=d-clampTo(d,-c.limit,c.limit);
    if(error>-.002&&error<.002)return;
    const move=clampTo(error*amount/c.norm,-.25,.25);
    for(let i=0;i<terms.length;i++){
      const v=terms[i][0];
      v.h=clampTo(v.h-move*terms[i][1],v.original-2.3,v.original+2.3);
    }
  }
  // Each pass depends on the previous solution. Only yield control between
  // blocks, preserving both the traversal direction and the final publication.
  function* adjust(list,amount){
    for(let i=0;i<list.length;i++){
      if(i%512===0)yield;
      solve(list[i],amount);
    }
  }
  for(let n=0;n<24;n++){
    yield* adjust(constraints,.72);
    yield* adjust(fixedAxes,.5);
    yield* adjust(carriageways,.98);
    yield* adjust(sidewalks,.98);
    constraints.reverse();
  }
  for(const v of vertices.values())if(v.h!==v.original)for(const [levels,index] of v.stores)levels[index]=v.h;
}
yield* settleCrossfalls();
// 호암교수회관 쪽 주차장. 아래 진입로의 종단 경사를 양쪽 주차칸에 잇고
// 멈춤턱 뒤부터 낙성대로15길 보도 전에 원래 비탈로 돌아간다.
if(sections){
  const {sub,cw,ch}=sections,dx=cw/sub,dz=ch/sub;
  const y0=gH(729,-719.7),grade=(gH(782.9,-711.6)-y0)/54.5;
  for(let j=Math.ceil((-737-Z0)/dz);j<(-695-Z0)/dz;j++){
    if(j%4===0)yield;
    for(let i=Math.ceil((720-X0)/dx);i<(805-X0)/dx;i++){
      const x=X0+i*dx-729,z=Z0+j*dz+719.7;
      const u=.988896*x+.14861*z,v=.988896*z-.14861*x;
      // 주차선 바깥으로 4m를 잇되, 위 도로 쪽은 두 길 사이의 남은 폭만 쓴다.
      const t=Math.max(0,(-.55-u)/4,(u-69)/4,(-11.8-v)/4,(v-6.28-.025*u)/(1.38+.025*u));
      if(t>=1)continue;
      const s=sections.sharedVertex(i,j);
      if(s.boundary)continue;
      const h=y0+grade*Math.max(0,Math.min(54.5,u))+.012*v;
      const level=h+(s.levels[0][s.indices[0]]-h)*t*(.5+.5*t*(3-2*t));
      for(let k=0;k<s.n;k++)s.levels[k][s.indices[k]]=level;
    }
  }
}
// 301동 앞 나무 쉼터. 계단식 지형을 만들 때 받침 아래만 고르고 보도 전에 기존 경사에 잇는다.
if(terrace){
  const {left,top,dx,dz,cols,levels}=terrace,cx=137.9,cz=1183.5,h=terrace.heightAt(cx,cz);
  const i0=Math.ceil((cx-left-8)/dx),j0=Math.ceil((cz-top-9)/dz);
  const i1=Math.floor((cx-left+8)/dx),j1=Math.floor((cz-top+9)/dz);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const x=left+i*dx-cx,z=top+j*dz-cz,u=Math.abs(-.342*x+.94*z),v=.94*x+.342*z;
    if(u>6.8||v>5.3||v< -2.15)continue;
    // 폭 5.1m, 깊이 2.05m인 기초에 지형 삼각형 한 칸의 여유를 둔다.
    const rise=.32*Math.max(0,u-3)+Math.max(0,.7*(v-1.5),.29*(-v-1.35)),k=j*(cols+1)+i;
    levels[k]=Math.max(h-.1-rise,Math.min(levels[k],h+rise));
  }
}
if(garage917?.resample){garage917.resample(gradedHeight);garageHeight=garage917.heightAt;}
if(formerPool?.resample){formerPool.resample(gradedHeight);formerPoolHeight=formerPool.heightAt;}
if(pond?.resample){pond.resample(gradedHeight);pondHeight=pond.heightAt;}
if(falls?.resample){falls.resample(gradedHeight);basinHeight=falls.heightAt;}
if(stadium?.resample){stadium.resample(gradedHeight);stadiumHeight=stadium.heightAt;}


if(courts){courts.resample(gradedHeight);courtHeight=courts.heightAt;}
if(researchGarage?.resample){researchGarage.resample(gradedHeight);researchGarageHeight=researchGarage.heightAt;}
const visibleGround=gH;

/* ── 기하 빌더 ── */
// w: road-wear.js 가 읽는 길 방향 좌표(gwLane). 아스팔트와 보도에만 둔다
function Bld(lane){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];if(lane){this.w=[];this.lane=[0,0,0];}}
const vertexArrays=b=>{
  const parts=[[b.p,3]];
  if(b.n)parts.push([b.n,3]);
  if(b.u)parts.push([b.u,2]);
  parts.push([b.c,3]);
  if(b.w)parts.push([b.w,3]);
  return parts;
};
Bld.prototype.v=function(x,y,z,nx,ny,nz,u,v,r,g,b){this.p.push(x,y,z);this.n?.push(nx,ny,nz);this.u?.push(u,v);this.c.push(r,g,b);if(this.w)this.w.push(this.lane[0],this.lane[1],this.lane[2]);return this.p.length/3-1;};
Bld.prototype.tri=function(a,b,c,up){// up: 원하는 법선 방향 [x,y,z] 에 맞게 감기 방향 정리
  const P=this.p,ax=P[a*3],ay=P[a*3+1],az=P[a*3+2];const ux=P[b*3]-ax,uy=P[b*3+1]-ay,uz=P[b*3+2]-az,vx=P[c*3]-ax,vy=P[c*3+1]-ay,vz=P[c*3+2]-az;
  const cx=uy*vz-uz*vy,cy=uz*vx-ux*vz,cz=ux*vy-uy*vx;if(cx*up[0]+cy*up[1]+cz*up[2]<0)this.i.push(a,c,b);else this.i.push(a,b,c);};
Bld.prototype.quad=function(a,b,c,d,up){this.tri(a,b,c,up);this.tri(a,c,d,up);};
Bld.prototype.geo=function(){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(this.p,3));if(this.n)g.setAttribute("normal",new T.Float32BufferAttribute(this.n,3));g.setAttribute("uv",new T.Float32BufferAttribute(this.u,2));g.setAttribute("color",new T.Float32BufferAttribute(this.c,3));
  g.setIndex(this.p.length/3>65535?new T.Uint32BufferAttribute(this.i,1):new T.Uint16BufferAttribute(this.i,1));g.computeBoundingSphere();return g;};
const UP=[0,1,0];
const WEAR=!!window.RoadWear?.on,EDGES=qs.get("roadedge")!=="0";
const ASP=new Bld(WEAR),BRICK=new Bld(),SWK=new Bld(WEAR),CRB=new Bld(),MRK=new Bld(),DEC=new Bld(),POLE=new Bld();
// Only these three pavement streams use a constant upward normal.
// Derive paint UVs from the final position after fitting and clipping.
ASP.n=BRICK.n=SWK.n=null;
MRK.u=null;

/* ── 5. 아스팔트 ── */
// Both pavement scans cover a measured 2 × 2 m patch.
const AU=1/2;
const RED=[1.2,.43,.38];// 붉은 미끄럼 방지 포장: 로드뷰(1213022566, 1213022760)에서 옆 아스팔트와 견준 밝기에서, 길바닥을 밝힌 만큼(road-wear.js 1.62) 낮춤
// 아스팔트 얼룩(낮은 주파수 사인 합, 0.86~1.06): 새로 깐 곳, 바랜 곳이 섞여 보이게
const anoise=(x,z)=>0.96+0.05*Math.sin(x*0.031+z*0.017)*Math.sin(z*0.027-x*0.011+1.3)+0.04*Math.sin(x*0.13+z*0.09)*Math.cos(z*0.11-x*0.05);
function subtractFootprint(P,poly,clip,cutVertex){
  // The clip outline is convex and counter-clockwise in X/Z. Reject on
  // both sets of edge normals before allocating any cut vertices.
  const dist=(id,a,b)=>(b.x-a.x)*(P[id*3+2]-a.y)-(b.y-a.y)*(P[id*3]-a.x);
  for(let i=0;i<clip.length;i++)if(poly.every(v=>dist(v,clip[i],clip[(i+1)%clip.length])<=1e-7))return [poly];
  const x0=P[3*poly[0]],z0=P[3*poly[0]+2];
  let area=0;
  for(let i=1;i+1<poly.length;i++){
    const b=3*poly[i],c=3*poly[i+1];
    area+=(P[b]-x0)*(P[c+2]-z0)-(P[b+2]-z0)*(P[c]-x0);
  }
  const winding=Math.abs(area)>1e-7?Math.sign(area):0;
  for(let i=0;winding&&i<poly.length;i++){
    const a=3*poly[i],b=3*poly[(i+1)%poly.length],dx=P[b]-P[a],dz=P[b+2]-P[a+2];
    if((dx||dz)&&clip.every(p=>winding*(dx*(p.y-P[a+2])-dz*(p.x-P[a]))< -1e-7))return [poly];
  }
  const outside=[];
  for(let i=0;i<clip.length&&poly.length;i++){
    const a=clip[i],b=clip[(i+1)%clip.length],inside=[],rejected=[];
    let last=poly[poly.length-1],d=dist(last,a,b);
    for(const v of poly){
      const e=dist(v,a,b);
      if((d<0)!==(e<0)){const q=cutVertex(last,v,d/(d-e));inside.push(q);rejected.push(q);}
      (e<0?rejected:inside).push(v);last=v;d=e;
    }
    if(rejected.length>=3)outside.push(rejected);
    poly=inside;
  }return outside;
}
// Clip only the overlapping portions of approaches and kerb returns. A disc
// raised a few millimetres above every road used to cover the same area a
// second or third time with a visibly different colour and depth.
const pavedHalf=h=>(h+.25)*1.03;
const junctionBeds=new Map();
for(const j of JUN.values()){
  const extent=Math.max(...j.arms.map(arm=>Math.max(arm.h*2,...(arm.e?arm.c.trimE:arm.c.trimS))));
  junctionBeds.set(j.k,{extent,faces:[]});
}
// Flowerbeds, trees and the ground albedo use the metre raster too. The original
// centreline capsules omit the paved fillet between two approaching roads.
function stampPavement(P,a,b,c){
  const ax=P[a*3],az=P[a*3+2],bx=P[b*3],bz=P[b*3+2],cx=P[c*3],cz=P[c*3+2];
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-X0-.5)),x1=Math.min(RW_-1,Math.floor(Math.max(ax,bx,cx)-X0-.5));
  const z0=Math.max(0,Math.ceil(Math.min(az,bz,cz)-Z0-.5)),z1=Math.min(RH_-1,Math.floor(Math.max(az,bz,cz)-Z0-.5));
  const sign=Math.sign((bx-ax)*(cz-az)-(bz-az)*(cx-ax));
  if(!sign)return;
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
    const x=X0+i+.5,z=Z0+j+.5;
    if(sign*((bx-ax)*(z-az)-(bz-az)*(x-ax))>=-1e-7&&
       sign*((cx-bx)*(z-bz)-(cz-bz)*(x-bx))>=-1e-7&&
       sign*((ax-cx)*(z-cz)-(az-cz)*(x-cx))>=-1e-7)RAS.stamp(i,j,1);
  }
}
function pavementFace(mesh,ids,joints,owner){
  const P=mesh.p,pts=ids.map(i=>new T.Vector2(P[i*3],P[i*3+2]));
  stampPavement(P,...ids);
  if(T.ShapeUtils.isClockWise(pts))pts.reverse();
  const box=new T.Box2().setFromPoints(pts),face={pts,box,owner};
  const cutVertex=(a,b,t)=>{
    const x=P[a*3]+(P[b*3]-P[a*3])*t,z=P[a*3+2]+(P[b*3+2]-P[a*3+2])*t;
    const C=mesh.c,color=k=>C[a*3+k]+(C[b*3+k]-C[a*3+k])*t;
    const W=mesh.w,lane=mesh.lane;
    if(W)mesh.lane=[0,1,2].map(k=>W[a*3+k]+(W[b*3+k]-W[a*3+k])*t);
    const i=mesh.v(x,gH(x,z)+LIFT,z,0,1,0,x*AU,z*AU,color(0),color(1),color(2));
    if(W)mesh.lane=lane;
    return i;
  };
  let pieces=[ids];
  for(const joint of joints){
    for(const previous of joint.faces){
      if(previous.owner===owner||!box.intersectsBox(previous.box))continue;
      pieces=pieces.flatMap(poly=>subtractFootprint(P,poly,previous.pts,cutVertex));
      if(!pieces.length)break;
    }
    joint.faces.push(face);
  }
  for(const poly of pieces)for(let i=1;i+1<poly.length;i++){
    const a=poly[0],b=poly[i],c=poly[i+1];
    const area=(P[3*b]-P[3*a])*(P[3*c+2]-P[3*a+2])-(P[3*c]-P[3*a])*(P[3*b+2]-P[3*a+2]);
    if(Math.abs(area)<=1e-7)continue;
    mesh.tri(a,b,c,UP);
  }
}
// 903동의 두 차로는 기존 아스팔트 자체를 물들인다. 별도 면은 경사에서 포장과 교차한다.
const residenceLanes=[];
const onCourse=(c,a,b)=>residenceLanes.some(l=>l.c===c&&a<l.s+11.5&&b>l.s-11.5);
for(const [way,x] of [[907,614.65],[911,609.16]]){
  const n=surveyPoint({p:[x,112],roads:[way]});
  if(n)residenceLanes.push({way,c:n.c,s:n.s,h:n.a.h+.20});
}
for(const c of CH){
  yield;
  const first=junctionBeds.get(c.ka),last=junctionBeds.get(c.kb);
  let S=c.S;
  for(const lane of residenceLanes)if(lane.c===c){
    // 주행과 측량 표본은 그대로 두고 포장 양 끝에만 렌더링용 단면을 끼운다.
    if(S===c.S)S=S.slice();
    for(const s of [lane.s-11.5,lane.s+11.5]){
      if(s>0&&s<c.len&&!S.some(q=>Math.abs(q.s-s)<.001))S.push({...at(c,s),s});
    }
  }
  if(S!==c.S)S.sort((a,b)=>a.s-b.s);
  // 바닥: 0 아스팔트, 1 붉은 미끄럼 방지, 2 붉은 벽돌, 3 관악사 포장, 11~13 블록과 검은 띠와 잔돌(road-wear.js 의 KINDS 번호). 블록 길은 보도 메시에 얹어 그리기 호출을 늘리지 않는다
  const bed=(p,q)=>{
    if(S!==c.S&&onCourse(c,p.s,q.s))return 3;
    const f=window.Survey?.finish?.(p.a.i,(p.x+q.x)/2,(p.z+q.z)/2);
    if(f&&!f[1])return f[0]===1?1:f[0]+9;
    return p.a.i===351||p.a.i===352?2:p.a.finish?.red||(p.a.i===534&&p.z<73)?1:0;
  };
  const meshOf=kind=>kind>10?SWK:kind===2?BRICK:ASP;
  function rowAt(q,kind){
    const mesh=meshOf(kind),half=pavedHalf(q.a.h);
    const tint=kind===3?[1.42,.94,.82]:kind===2?[1.15,.58,.46]:kind===1?RED:[1,1,1];
    if(mesh.w)mesh.lane=kind>10?[0,2*half+64*kind,q.s]:[0,q.a.one?-q.a.h:q.a.h,q.s];
    const row=[-1,1].map(side=>{
      const off=half*side;
      if(mesh.w)mesh.lane[0]=kind>10?off+half:off;
      const x=q.x+q.nx*off,z=q.z+q.nz*off,t=kind===3?1:anoise(x,z);
      return mesh.v(x,gH(x,z)+LIFT,z,0,1,0,x*AU,z*AU,t*tint[0],t*tint[1],t*tint[2]);
    });
    if(mesh.w)mesh.lane=[0,0,0];
    return row;
  }
  let prev,prevKind;
  for(let k=1;k<S.length;k++){
    const q=S[k],kind=bed(S[k-1],q),mesh=meshOf(kind),next=rowAt(q,kind),joints=[];
    if(first&&S[k-1].s<=first.extent)joints.push(first);
    if(last&&c.len-q.s<=last.extent&&!joints.includes(last))joints.push(last);
    if(kind!==prevKind)prev=rowAt(S[k-1],kind);
    if(joints.length){
      pavementFace(mesh,[prev[0],prev[1],next[1]],joints,c);
      pavementFace(mesh,[prev[0],next[1],next[0]],joints,c);
    }else mesh.quad(prev[0],prev[1],next[1],next[0],UP);
    prev=next;prevKind=kind;
  }
  // 막다른 끝은 반원으로 마감
  for(const e of [0,1]){const k=e?c.kb:c.ka;if(deg.get(k)>=3)continue;const q=e?S[S.length-1]:S[0],h=pavedHalf(q.a.h);const ctr=ASP.v(q.x,gH(q.x,q.z)+LIFT,q.z,0,1,0,q.x*AU,q.z*AU,1,1,1);let pv=null;
    for(let j=0;j<=8;j++){const an=Math.PI*j/8,dir=e?1:-1;const ox=(q.nx*Math.cos(an)+q.tx*dir*Math.sin(an))*h,oz=(q.nz*Math.cos(an)+q.tz*dir*Math.sin(an))*h;const x=q.x+ox,z=q.z+oz;const vv=ASP.v(x,gH(x,z)+LIFT,z,0,1,0,x*AU,z*AU,1,1,1);if(pv!==null)ASP.tri(ctr,pv,vv,UP);pv=vv;}}
}
// Only dead ends get caps. The count is no longer needed after this pass.
deg.clear();
function arcPts(cn,n){const out=[];const a0=Math.atan2(cn.TA[1]-cn.C[1],cn.TA[0]-cn.C[0]);let a1=Math.atan2(cn.TB[1]-cn.C[1],cn.TB[0]-cn.C[0]);let da=a1-a0;while(da>Math.PI)da-=Math.PI*2;while(da<-Math.PI)da+=Math.PI*2;
  for(let j=0;j<=n;j++){const an=a0+da*j/n;out.push([Math.cos(an),Math.sin(an),an]);}return out;}
for(const cn of corners){
  if(cn.straight)continue;
  yield;
  const J=cn.J,joints=[junctionBeds.get(J.k)],arc=arcPts(cn,5);
  const ctr=ASP.v(J.x,gH(J.x,J.z)+LIFT,J.z,0,1,0,J.x*AU,J.z*AU,1,1,1);
  let previous;
  for(const [cx,sz] of arc){
    const x=cn.C[0]+cx*(cn.rc-curbOverlap),z=cn.C[1]+sz*(cn.rc-curbOverlap);
    const v=ASP.v(x,gH(x,z)+LIFT,z,0,1,0,x*AU,z*AU,1,1,1);
    if(previous!==undefined)pavementFace(ASP,[ctr,previous,v],joints,cn);
    previous=v;
  }
}
// On a hairpin all arms point into the same half-plane. Close just the
// exposed outer bend between their two road edges, at the adjoining widths.
for(const j of JUN.values())for(let i=0;i<j.arms.length;i++){
  if(!i)yield;
  const a=j.arms[i],b=j.arms[(i+1)%j.arms.length];
  const angle=b.ang-a.ang+(i===j.arms.length-1?2*Math.PI:0)-Math.PI;
  if(angle<.001)continue;
  const n=Math.ceil(angle/(Math.PI/8)),joints=[junctionBeds.get(j.k)];
  const ctr=ASP.v(j.x,gH(j.x,j.z)+LIFT,j.z,0,1,0,j.x*AU,j.z*AU,1,1,1);
  let prev;
  for(let k=0;k<=n;k++){
    const f=k/n,h=pavedHalf(a.h+(b.h-a.h)*f),theta=a.ang+Math.PI/2+f*angle;
    const x=j.x+h*Math.cos(theta),z=j.z+h*Math.sin(theta);
    const v=ASP.v(x,gH(x,z)+LIFT,z,0,1,0,x*AU,z*AU,1,1,1);
    if(k)pavementFace(ASP,[ctr,prev,v],joints,j);
    prev=v;
  }
}
junctionBeds.clear();

/* ── 6. 인도 ── */
function walkVertex(offset,width,along,x,y,z,u,v){
  if(SWK.w)SWK.lane=[offset,width,along];
  const i=SWK.v(x,y,z,0,1,0,u,v,1,1,1);
  if(SWK.w)SWK.lane=[0,0,0];
  return i;
}
// 표본(2.5m) 사이에서 꺾여 보이는 연석 선을 고른다. 끝점은 그대로, 옮기는 폭은 15cm 까지. 걷는 높이 래스터는 원래 선을 쓴다
function smoothEdge(pts,keys=[["inX","inZ"],["outX","outZ"]]){
  if(!EDGES||pts.length<4)return pts;
  for(const [kx,kz] of keys){
    const ox=pts.map(q=>q[kx]),oz=pts.map(q=>q[kz]);
    let x=ox,z=oz;
    for(let pass=0;pass<3;pass++){
      const X=x.slice(),Z=z.slice();
      for(let i=1;i<x.length-1;i++){X[i]=(x[i-1]+2*x[i]+x[i+1])/4;Z[i]=(z[i-1]+2*z[i]+z[i+1])/4;}
      x=X;z=Z;
    }
    pts.forEach((q,i)=>{
      const dx=x[i]-ox[i],dz=z[i]-oz[i],k=Math.min(1,.15/(Math.hypot(dx,dz)||1));
      q[kx]=ox[i]+dx*k;q[kz]=oz[i]+dz*k;
    });
  }
  return pts;
}
// 연석 모서리는 2cm 깎고(품질 낮음은 생략), 차도 쪽에 콘크리트 측구를 붙인다
const GUTTER=.22,BEVEL=LOW||!EDGES?0:.02;
const grate=(x,z)=>window.Survey?.drain?.(x,z)||0;// 턱 앞 격자 덮개 측구(로드뷰 답사). 결은 road-wear.js 가 v<-3.9 에서 그린다
let KERBS=[];// 턱 선 [종류 0 보도 1 보도 없는 길, (x, z, 바깥 방향 x, z, 턱 높이, 보도 폭)...]. 부품 상자(kit-rail.js)가 가까이에서 돌 하나하나를 얹는다
API.kerbs=()=>KERBS;
// Each one-shot builder keeps a local reference while yielding. Detach
// the list after the last reader starts, without truncating a live iterator.
const kerbReaders=new Set();
API.takeKerbs=name=>{
  const list=KERBS;
  if(API.ready){
    kerbReaders.add(name);
    const rail=kerbReaders.has("rail")||window.KitRail?.off||window.KitRail?.failed||
      window.__bare||window.Kit?.off||qs.get("rail")==="0";
    const nature=kerbReaders.has("nature")||window.KitNature?.off||
      window.__bare||window.Kit?.off||qs.get("kitnature")==="0";
    if(rail&&nature&&kerbReaders.has("queue"))KERBS=[];
  }
  return list;
};
// Fill the six-value profile directly, without a temporary array per point.
function storeKerb(pts,edge){
  const data=new Float32Array(pts.length*6);
  let i=0;
  for(const q of pts){
    data[i++]=edge?q.x:q.inX;data[i++]=edge?q.z:q.inZ;
    data[i++]=q.ux;data[i++]=q.uz;data[i++]=q.top;
    data[i++]=edge?0:Math.hypot(q.outX-q.inX,q.outZ-q.inZ);
  }
  KERBS.push([edge,data]);
}
function sidewalkStrip(pts,corner=false){// 측구, 연석 앞면, 연석 윗면, 보도 윗면, 바깥 면
  storeKerb(pts,0);
  let prev=null,last=pts[0],along=0;
  for(const q of pts){const yi=gH(q.inX,q.inZ)+LIFT,yo=gH(q.outX,q.outZ)+LIFT;const cx=q.inX+q.ux*0.18,cz=q.inZ+q.uz*0.18,yc=gH(cx,cz)+LIFT;
    along+=Math.hypot(q.inX-last.inX,q.inZ-last.inZ);last=q;
    const width=Math.hypot(q.outX-cx,q.outZ-cz);
    // Corner infill is cut to its radius; a projection keeps the inner blocks full size.
    const [ui,vi,uo,vo]=corner?[cx,cz,q.outX,q.outZ]:[along,0,along,width];
    // The herringbone follows the walk; negative V identifies the metre-long kerbstones.
    const r={a:CRB.v(q.inX,yi-0.25,q.inZ,-q.ux,0,-q.uz,along,-1.25-q.top,0.82,0.82,0.8),b:CRB.v(q.inX,yi+q.top-Math.min(BEVEL,q.top*.5),q.inZ,-q.ux,0,-q.uz,along,-1,0.92,0.92,0.9),
      c:CRB.v(q.inX+q.ux*BEVEL,yi+q.top,q.inZ+q.uz*BEVEL,0,1,0,along,-1,1,1,0.98),d:CRB.v(cx,yc+q.top,cz,0,1,0,along,-.82,1,1,0.98),
      e:walkVertex(0,width,along,cx,yc+q.top,cz,ui*AU,vi*AU),f:walkVertex(width,width,along,q.outX,yo+q.top,q.outZ,uo*AU,vo*AU),
      g:CRB.v(q.outX,yo+q.top,q.outZ,q.ux,0,q.uz,0,0,0.85,0.85,0.83),h:CRB.v(q.outX,yo-0.45,q.outZ,q.ux,0,q.uz,0,0,0.58,0.58,0.56)};
    if(EDGES){
      const gx=q.inX-q.ux*GUTTER,gz=q.inZ-q.uz*GUTTER;
      r.k=CRB.v(gx,gH(gx,gz)+LIFT+.013,gz,0,1,0,along,-2.22,.62,.61,.58);
      r.l=CRB.v(q.inX,yi+.010,q.inZ,0,1,0,along,-2,.57,.56,.53);
      const w=corner?0:grate(q.inX,q.inZ);
      if(w){const x=q.inX-q.ux*w,z=q.inZ-q.uz*w;r.m=CRB.v(x,gH(x,z)+LIFT+.014,z,0,1,0,along,-4.3,1,1,1);r.n=CRB.v(q.inX,yi+.012,q.inZ,0,1,0,along,-4,1,1,1);}
      if(prev)if(prev.m!==undefined&&r.m!==undefined)CRB.quad(prev.m,prev.n,r.n,r.m,UP);else CRB.quad(prev.k,prev.l,r.l,r.k,UP);
      if(prev&&BEVEL)CRB.quad(prev.b,prev.c,r.c,r.b,[-q.ux,1,-q.uz]);
    }
    if(prev){CRB.quad(prev.a,prev.b,r.b,r.a,[-q.ux,0,-q.uz]);CRB.quad(prev.c,prev.d,r.d,r.c,UP);SWK.quad(prev.e,prev.f,r.f,r.e,UP);CRB.quad(prev.g,prev.h,r.h,r.g,[q.ux,0,q.uz]);}
    prev=r;}}
// 비탈이 보도 안쪽까지 파고든 곳에서는 바깥 꼭짓점이 비탈을 타고 솟아 톱니가 된다. 보이는 폭만 비탈 앞까지 줄인다
function* clearWalkWidth(R){
  const P=R.pts;
  if(!EDGES)return P.map(q=>q.ws);
  // Row 0 is the current cross-section, followed by three samples per
  // available neighbour. Reuse the base heights for this run only.
  const base=[],factors=[0,.17,.33,.5,.17,.33,.5];
  const heightAt=(q,i,k,d)=>{
    const ax=q.x+q.ux*(q.h+d)*q.mit,az=q.z+q.uz*(q.h+d)*q.mit;
    if(!k)return gH(ax,az);
    const b=k<=3&&i?P[i-1]:P[i+1],f=factors[k];
    const bx=b.x+b.ux*(b.h+d)*b.mit,bz=b.z+b.uz*(b.h+d)*b.mit;
    return gH(ax+(bx-ax)*f,az+(bz-az)*f);
  };
  function width(q,i){
    const n=1+(i?3:0)+(i+1<P.length?3:0);
    for(let k=0;k<n;k++)base[k]=heightAt(q,i,k,.2);
    let flat=true;
    for(let k=0;k<n;k++){
      if(!(Math.abs(heightAt(q,i,k,q.ws)-base[k])<.2&&Math.abs(heightAt(q,i,k,q.ws*.5)-base[k])<.15)){flat=false;break;}
    }
    if(flat)return q.ws;
    let ws=.35;
    widen:for(let d=.5;d<=q.ws+.001;d+=.15){
      for(let k=0;k<n;k++)if(heightAt(q,i,k,d)-base[k]>.08+.13*d)break widen;
      ws=d;
    }
    return ws>q.ws-.16?q.ws:ws;
  }
  const w=[];
  for(let i=0;i<P.length;i++){
    if(i&&i%24===0)yield;
    w.push(width(P[i],i));
  }
  return w.map((v,i)=>Math.min(P[i].ws,(Math.min(v,w[i-1]??v)+v*2+Math.min(v,w[i+1]??v))/4));
}
// The visible walk can narrow on a bank while the walking mask stays wide.
const treeOffset=.95,treePitHalf=.6,cutWalks=new WeakMap();
for(const R of RUNS){
  yield;
  const walkWidth=yield* clearWalkWidth(R),pts=R.pts.map((q,i)=>{
    if(q.major&&q.ws>=2.3&&walkWidth[i]<treeOffset+treePitHalf)cutWalks.set(q,walkWidth[i]);
    return {inX:q.x+q.ux*q.h*q.mit,inZ:q.z+q.uz*q.h*q.mit,outX:q.x+q.ux*(q.h+walkWidth[i])*q.mit,outZ:q.z+q.uz*(q.h+walkWidth[i])*q.mit,top:q.top,ux:q.ux,uz:q.uz};
  });
  sidewalkStrip(smoothEdge(pts));
  for(let k=1;k<R.pts.length;k++){const a=R.pts[k-1],b=R.pts[k];const m=q=>[q.x+q.ux*(q.h+q.ws*0.5)*q.mit,q.z+q.uz*(q.h+q.ws*0.5)*q.mit];const A=m(a),Bb=m(b);stamp(A[0],A[1],Bb[0],Bb[1],(a.ws+0.2)/2,4);}
  // 끝 마감면
  for(const q of [R.pts[0],R.pts[R.pts.length-1]]){if(q.top<0.05)continue;const first=q===R.pts[0];const tx=-q.uz*R.side,tz=q.ux*R.side;void tx;void tz;
    const ax=q.x+q.ux*q.h*q.mit,az=q.z+q.uz*q.h*q.mit,bx=q.x+q.ux*(q.h+q.ws)*q.mit,bz=q.z+q.uz*(q.h+q.ws)*q.mit;const ya=gH(ax,az)+LIFT,yb=gH(bx,bz)+LIFT;
    const p2=R.pts[first?1:R.pts.length-2];const ex=q.x-p2.x,ez=q.z-p2.z,el=Math.hypot(ex,ez)||1;const nrm=[ex/el,0,ez/el];
    const v1=CRB.v(ax,ya-0.25,az,...nrm,0,0,0.85,0.85,0.83),v2=CRB.v(ax,ya+q.top,az,...nrm,0,0,0.85,0.85,0.83),v3=CRB.v(bx,yb+q.top,bz,...nrm,0,0,0.85,0.85,0.83),v4=CRB.v(bx,yb-0.45,bz,...nrm,0,0,0.58,0.58,0.56);CRB.quad(v1,v2,v3,v4,nrm);}}
// At 129 the sidewalk turns into the independent paved footway (OSM 389628251)
// along the service drive. Keep the landing at the same height for rendering and walking.
const corner129Faces=[];
function corner129Offset(x,z){
  if(x< -151||x> -128||z<505||z>515)return null;
  for(const [a,b,c] of corner129Faces){
    const dx=x-a[0],dz=z-a[1],bx=b[0]-a[0],bz=b[1]-a[1],cx=c[0]-a[0],cz=c[1]-a[1];
    const det=bx*cz-bz*cx,u=(dx*cz-dz*cx)/det,v=(dz*bx-dx*bz)/det;
    if(u>=0&&v>=0&&u+v<=1)return a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]);
  }
  return null;
}
// A crossing can land on the corner of a driveway without a sidewalk of its own.
for(const cn of corners){if(cn.straight)continue;
  yield;
  const sides=[[cn.a,cn.sa,cn.TA],[cn.b,cn.sb,cn.TB]].map(([arm,s,tip])=>{
    const side=arm.e===0?s:-s;
    return {arm,side,tip,walk:side>0?arm.attr.right:arm.attr.left};
  });
  if(!sides.some(s=>s.walk))continue;
  const arc=arcPts(cn,10),edge=arc.map(([x,z])=>[cn.C[0]+x*cn.rc,cn.C[1]+z*cn.rc]);
  let crossing=null,extension=null;
  for(const s of sides){
    for(const o of s.arm.c.cw){
      const [x,z]=across(o,s.side*o.h);
      const near=edge.some(([ex,ez])=>Math.hypot(ex-x,ez-z)<=o.w/2+.3);
      const dx=x-s.tip[0],dz=z-s.tip[1],along=dx*s.arm.dx+dz*s.arm.dz;
      // Carry the existing walk around the return to the far edge of the surveyed
      // crossing. The last few metres along an unpaved driveway have no sidewalk run.
      if(!s.walk&&along>=0&&along<=o.w/2+4&&Math.abs(dx*s.arm.dz-dz*s.arm.dx)<1){
        crossing=o;extension={...s,length:along+o.w/2+.3};break;
      }
      if(near)crossing=o;
    }
    if(extension)break;
  }
  if(!sides.every(s=>s.walk)&&!crossing)continue;
  const width=sides.find(s=>s.walk).arm.attr.ws,inner=Math.max(.02,cn.rc-width);
  const top=(x,z)=>{
    if(!crossing)return CURB;
    const dx=x-crossing.x,dz=z-crossing.z,lat=-dx*crossing.tz+dz*crossing.tx;
    const d=Math.abs(dx*crossing.tx+dz*crossing.tz-lat*crossing.skew)-crossing.w/2;
    return .03+(CURB-.03)*Math.max(0,Math.min(1,d/1.2));
  };
  const pts=arc.map(([cx,sz],i)=>{
    const [inX,inZ]=edge[i];
    return {inX,inZ,outX:cn.C[0]+cx*inner,outZ:cn.C[1]+sz*inner,top:top(inX,inZ),ux:-cx,uz:-sz};
  });
  if(pts.some(q=>B((q.inX+q.outX)/2,(q.inZ+q.outZ)/2)))continue;
  function pave(rows){
    cn.paved=true;
    sidewalkStrip(rows,true);
    for(let k=1;k<rows.length;k++){
      const a=rows[k-1],b=rows[k],half=Math.hypot(b.inX-b.outX,b.inZ-b.outZ)/2;
      stamp((a.inX+a.outX)/2,(a.inZ+a.outZ)/2,(b.inX+b.outX)/2,(b.inZ+b.outZ)/2,half+.1,4);
    }
  }
  const at129=cn.a.attr.i===297&&cn.b.attr.i===347&&cn.a.e===0&&cn.C[1]>cn.J.z;
  if(at129){
    const run=RUNS.find(r=>r.c===cn.b.c&&r.side===sides[1].side);
    const join=run?.pts.find(q=>Math.hypot(q.x+q.ux*q.h*q.mit-cn.TB[0],q.z+q.uz*q.h*q.mit-cn.TB[1])<.12);
    if(join){
      // Match the actual adjoining sidewalk width and its lowered crossing kerb.
      const last=pts.at(-1),delta=join.top-last.top;
      for(let i=0;i<pts.length;i++)pts[i].top+=delta*Math.max(0,(i-6)/(pts.length-7));
      const a=pts[0],endTop=.012-LIFT;
      const outerX=join.x+join.ux*(join.h+join.ws)*join.mit;
      const outerZ=join.z+join.uz*(join.h+join.ws)*join.mit;
      // Trace the surveyed side path out to its full width, tapering to its flush
      // surface there. The arc's inside radius is too tight for a constant-width sweep.
      const front=[[a.inX,a.inZ,a.top],[-142.8,508.9,.10],[-136.6,507.6,.045],[-129.1,506.3,endTop]];
      const polygon=[...front,[-129.1,508.35,endTop],[-136.6,509.55,.045],[-142.8,511.45,.1],
        [outerX,outerZ,join.top],
        ...pts.slice().reverse().map(q=>[q.outX,q.outZ,q.top])];
      const ids=polygon.map(([x,z,h])=>SWK.v(x,gH(x,z)+LIFT+h,z,0,1,0,x*AU,z*AU,1,1,1));
      for(const face of T.ShapeUtils.triangulateShape(polygon.map(([x,z])=>new T.Vector2(x,z)),[])){
        SWK.tri(ids[face[0]],ids[face[1]],ids[face[2]],UP);
        corner129Faces.push(face.map(i=>polygon[i]));
      }
      // Register the same footprint in the one-metre walking raster.
      for(let j=Math.floor(505-Z0);j<=Math.ceil(515-Z0);j++)for(let i=Math.floor(-151-X0);i<=Math.ceil(-128-X0);i++){
        if(corner129Offset(X0+i+.5,Z0+j+.5)!=null)RAS.stamp(i,j,4);
      }
      // Continue the stone kerb along the front of the landing.
      const rows=front.map(([x,z,h])=>({inX:x,inZ:z,outX:x+a.ux*.181,outZ:z+a.uz*.181,
        ux:a.ux,uz:a.uz,top:h+.001}));
      sidewalkStrip(rows,true);
    }
  }
  pave(pts);
  if(extension){
    const {arm,length}=extension,end=arm===cn.a?pts[0]:pts.at(-1),rows=[];
    const walkWidth=Math.min(width,crossing.w);
    const n=Math.ceil(length);
    for(let i=0;i<=n;i++){
      const d=length*i/n,inX=end.inX+arm.dx*d,inZ=end.inZ+arm.dz*d;
      rows.push({inX,inZ,outX:inX+end.ux*walkWidth,outZ:inZ+end.uz*walkWidth,ux:end.ux,uz:end.uz,top:top(inX,inZ)});
    }
    pave(rows);
  }
  cn.mid=[(pts[5].inX+pts[5].outX)/2,(pts[5].inZ+pts[5].outZ)/2];
}

const sidewalkCurbIndices=CRB.i.length;

/* ── 7. 노면 표시 ── */
const WH=[0.93,0.93,0.9],YE=[0.95,0.72,0.16];
function strip(c,s0,s1,o0,o1,col,builder=MRK,lift=MLIFT,rim){
  if(s1-s0<0.05)return;
  const n=Math.max(1,Math.ceil((s1-s0)/STEP)),acrossCount=Math.max(1,Math.ceil((o1-o0)/1.2));
  let prev=null;
  for(let j=0;j<=n;j++){
    const s=s0+(s1-s0)*j/n,p=at(c,s),row=[];
    for(let k=0;k<=acrossCount;k++){
      const off=o0+(o1-o0)*k/acrossCount,x=p.x+p.nx*off,z=p.z+p.nz*off;
      row.push(builder.v(x,gH(x,z)+lift,z,0,1,0,builder===MRK?0:x*AU,builder===MRK?0:z*AU,...col));
    }
    if(rim){
      const a=builder.p,last=a.length-3,first=last-3*acrossCount;
      rim.push({x:a[first],y:a[first+2]});
      rim.unshift({x:a[last],y:a[last+2]});
    }
    if(prev)for(let k=0;k<acrossCount;k++)builder.quad(prev[k],prev[k+1],row[k+1],row[k],UP);
    prev=row;
  }
}
// The lighter block walks sit along the building-facing edges.
for(const {c,way,s,h} of residenceLanes){
  const q=at(c,s);
  const side=Math.sign(q.nx)*(way===907?1:-1),start=side*h,end=side*(h+1.20);
  strip(c,s-11.5,s+11.5,Math.min(start,end),Math.max(start,end),[1.31,1.17,1.00],BRICK,LIFT+.010);
}
// Mapillary 1674595319628601 and 2026 Kakao 1213023884 distinguish the
// red junction from the continuing red lane on the economics-building side.
const wooseokJunction=surveyPoint({p:[353.6,-421.4],roads:[905]});
const wooseokCrossing=surveyPoint({p:[363.1,-408.2],roads:[905]});
const redCourse=[1.26,.60,.49];// 햇볕에 바랜 붉은 갈색(로드뷰 2026-08)
// July 2026 views 1212892064/2066 and 1212892053/2055 show two
// groups of thin red anti-skid bands. At the eastern bend only the south
// lane is treated; at the western bend the two sets are offset from each other.
for(const [x,z,southOnly] of [[169,966.7,true],[80.7,916.0,false]]){
  const n=surveyPoint({p:[x,z],roads:[284]});
  if(!n)continue;
  const {c,s}=n,p=at(c,s),h=n.a.h-.28,south=Math.sign(p.nz)||1;
  for(const side of (southOnly?[south]:[-1,1])){
    for(const d of [-5,0,5]){
      const station=s+d+(southOnly?0:side*.7);
      strip(c,station-.71,station+.71,side<0?-h:.24,side<0?-.24:h,redCourse,ASP,LIFT+.010);
    }
  }
}
// 로드뷰로 본 한 차로만 붉은 포장(roads 의 finish red, side)
if(window.Survey?.finish)for(const c of CH){
  let from=0,was=0;
  for(let k=1;k<=c.S.length;k++){
    const p=c.S[k-1],q=c.S[k],f=q&&Survey.finish(p.a.i,(p.x+q.x)/2,(p.z+q.z)/2),side=f&&f[0]===1&&f[1]?(f[1]===2)===!p.a.rev?1:-1:0;
    if(side===was)continue;
    if(was)strip(c,from,p.s,was>0?.08:.02-at(c,(from+p.s)/2).a.h,was>0?at(c,(from+p.s)/2).a.h-.02:-.08,RED,ASP,LIFT+.010);
    from=p.s;was=side;
  }
}
if(wooseokJunction&&wooseokCrossing){
  const {c}=wooseokJunction,lower=wooseokCrossing.c,h=wooseokCrossing.a.h;
  strip(c,0,wooseokJunction.s+8.5,-h,h,redCourse,ASP,LIFT+.010);
  strip(lower,wooseokCrossing.s+2.55,lower.len,-h,h,redCourse,ASP,LIFT+.010);
  strip(lower,wooseokCrossing.s-36,wooseokCrossing.s+2.55,.02,h,redCourse,ASP,LIFT+.010);
  // The stop-side blue box ends before the red zone.
  const blue=[.14,.60,.98],start=wooseokJunction.s+11.5,end=start+10.6;
  strip(c,start,end,-h+.35,-h+.49,blue);
  strip(c,start,end,-h+2.60,-h+2.74,blue);
  for(const s of [start,end])strip(c,s-.07,s+.07,-h+.35,-h+2.74,blue);
}

// The library service entrance opens into a hatched apron before a row of posts
// (Kakao 1213022560). The OSM centreline is west of the hatching's centre.
const libraryArrival=surveyPoint({p:[73.4,424.0],roads:[286]}),arrivalRim=[];
if(libraryArrival){
  const {c,s}=libraryArrival,lo=-5.15,hi=2.05;
  strip(c,s-13,s+8,lo-.14,hi+.14,[.91,.91,.91],ASP,LIFT+.009,arrivalRim);
  const far=s-5.9,near=s+6.5,slope=1.5,paint=[1,.70,.025];
  strip(c,far,near,lo,lo+.14,paint);
  strip(c,far,near,hi-.14,hi,paint);
  for(const d of [far,near])strip(c,d,d+.14,lo,hi,paint);
  function stripeEdge(origin,outer){
    const lat=Math.max(lo,Math.min(hi,lo+((outer?near:far)-origin)/slope));
    const p=at(c,origin+slope*(lat-lo)),x=p.x+p.nx*lat,z=p.z+p.nz*lat;
    return MRK.v(x,gH(x,z)+MLIFT,z,0,1,0,0,0,...paint);
  }
  for(let d=far-slope*(hi-lo)+.18;d<near-.20;d+=.95)
    MRK.quad(stripeEdge(d,false),stripeEdge(d,true),stripeEdge(d+.20,true),stripeEdge(d+.20,false),UP);
  const bollardRow=at(c,s-10.7);
  API.libraryArrivalBollards=[-4.76,-3.15,-1.55,.05,1.65].map(off=>
    [bollardRow.x+bollardRow.nx*off,bollardRow.z+bollardRow.nz*off]);
}
function allowed(c,a0,a1,offset){// [a0,a1] 에서 횡단보도 구간을 뺀 구간들
  let out=[[a0,a1]];for(const o of c.cw){const center=o.s+offset*o.skew,pad=o.w/2+(o.a.major?3.2:.6),x0=center-pad,x1=center+(o.site==="301"?12:pad);out=out.flatMap(([p,q])=>q<=x0||p>=x1?[[p,q]]:[[p,Math.min(q,x0)],[Math.max(p,x1),q]].filter(([u,v])=>v-u>0.3));}return out;}
function line(c,a0,a1,o,lw,col,dash,gap){
  // The short approach by 223 carries a double centre line and no lane divider at its bus stop.
  if(dash&&Math.abs(o)>2&&wooseokJunction&&wooseokCrossing){
    if(c===wooseokJunction.c)a0=Math.max(a0,wooseokJunction.s+25);
    if(c===wooseokCrossing.c)a1=Math.min(a1,wooseokCrossing.s-36);
  }
  for(const [p,q] of allowed(c,a0,a1,o)){if(!dash){strip(c,p,q,o-lw/2,o+lw/2,col);continue;}
  for(let s=p+((Math.floor(p/(dash+gap))+1)*(dash+gap)-p)%(dash+gap);s<q;s+=dash+gap)strip(c,s,Math.min(q,s+dash),o-lw/2,o+lw/2,col);}}
let nDec=0;const decals=[];// {x,z,tx,tz,cell,w,l}
if(wooseokJunction){
  const {c,s,a}=wooseokJunction;
  decals.push({c,s:s+16.8,off:-a.h+1.54,d:1,cell:7,w:1.94,l:2.35});
}

// Between the business-school junctions the outer strips provide kerbside parking.
function kerbsideParking(a,x){return a.i===791&&x>-42&&x<306;}
// 답사로 적은 노면 선(survey.js 의 marks). 가운데 1 없음 2 노란 한 줄 3 겹노란 4 노란 점선 5 흰 점선 6 흰 줄, 가장자리 1 없음 2 노랑 3 흰색 4 겹노랑. 0 은 원래대로
const INK=[YE,WH,[.17,.50,.88],[.76,.22,.17],[.92,.45,.55],[.20,.62,.38]];// yellow white blue red pink green
function surveyPaint(c,begin,end,a,[mid,left,right,lanes]){
  const plain=Boolean(a.major||a.finish),q=at(c,(begin+end)/2);
  for(const side of [-1,1]){
    const k=(side>0)===!a.rev?right:left,g=grate(q.x+q.nx*side*a.h,q.z+q.nz*side*a.h),off=g?a.h-g-.2:a.h-.3-a.parkingWidth;
    if(k===1||!k&&!plain)continue;
    const col=k?k===3?WH:YE:a.finish?.throughEdges==="yellow"||g?YE:WH;
    line(c,begin,end,side*off,.13,col);if(k===4)line(c,begin,end,side*(off-.26),.13,col);
  }
  const k=mid||(plain&&!a.one?a.finish?.centre===0?1:a.finish?.centre===1?2:3:1);
  if(k===3){line(c,begin,end,.125,.15,YE);line(c,begin,end,-.125,.15,YE);}
  else if(k>1)line(c,begin,end,0,.15,k===2||k===4?YE:WH,k===4||k===5?3:0,k===5?5:3);
  const all=lanes||a.lanes,n=Math.floor(all/2),edge=a.h-.3-a.parkingWidth;
  if(a.one){if(lanes||plain&&!mid)for(let j=1;j<all;j++)line(c,begin,end,-edge+2*edge*j/all,.13,WH,3,5);}
  else if(plain||lanes)for(let j=1;j<n;j++)for(const side of [-1,1])line(c,begin,end,side*(.2+(edge-.2)*j/n),.13,WH,3,5);
}
function photoPaint(c,begin,end,a,parking=false,underpass=false){
  const f=underpass?{centre:0,throughEdges:"white"}:a.finish,edge=a.h-.3-a.parkingWidth;
  const yellowEdges=f?.throughEdges==="yellow"||a.i===221||parking;
  // 로드뷰로 본 순환도로: 산 쪽 격자 측구 옆은 노란 실선, 가운데는 겹노란선
  const mid=at(c,(begin+end)/2),drain=a.seen?[-1,1].map(s=>grate(mid.x+mid.nx*s*a.h,mid.z+mid.nz*s*a.h)):[0,0];
  if(f?.throughEdges||yellowEdges||a.major||drain[0]||drain[1]){
    for(const side of [-1,1]){const g=drain[side>0?1:0];line(c,begin,end,side*(g?a.h-g-.2:edge),.13,yellowEdges||g?YE:WH);}
  }
  if(!a.one){
    const count=a.seen&&a.major&&a.lanes===2?2:f?.centre??(a.parkingWidth||a.lanes>=4&&!a.frontage?2:1);
    if(count===2){line(c,begin,end,.125,.15,YE);line(c,begin,end,-.125,.15,YE);}
    else if(count===1)line(c,begin,end,0,.15,YE,f?.dashed?2.8:0,4);
    const n=parking?1:Math.max(1,Math.floor(a.lanes/2));
    for(let j=1;j<n;j++)for(const side of [-1,1])line(c,begin,end,side*(.2+(edge-.2)*j/n),.13,WH,a.frontage?0:3,5);
  }else for(let j=1;j<a.lanes;j++)line(c,begin,end,-edge+2*edge*j/a.lanes,.13,WH,3,5);
}
function observedPaint(a,x,z){
  if(a.i===221)return z>=888&&z<=932.5;
  if(a.i===302)return x>=300;
  if(a.i===1018)return z>-468;
  return Boolean(a.finish||a.major);
}
for(const c of CH){
  yield;
  const S=c.S;// 같은 속성 구간별로
  let k0=0;for(let k=1;k<=S.length;k++){if(k<S.length&&S[k].a===S[k0].a)continue;const a=S[k0].a;const s0=Math.max(S[k0].s,c.markS),s1=Math.min(S[k-1<S.length?Math.min(k,S.length-1):S.length-1].s,c.len-c.markE);k0=k;
    if(s1-s0<2)continue;
    if(window.Survey?.marked?.(a.i)){// 자리마다 적은 선이 바뀌는 곳에서 끊는다
      let start=s0,was;const flush=u=>{if(was)surveyPaint(c,start,u,a,was);else if(was===null&&(a.major||a.finish))photoPaint(c,start,u,a);};
      for(let u=s0;u<s1;u=Math.min(s1,u+1)){const p=at(c,(u+Math.min(s1,u+1))/2),m=Survey.mark(a.i,p.x,p.z)||null;if(m!==was){flush(u);start=u;was=m;}}
      flush(s1);
    }else if([221,302,791,935,1018].includes(a.i)){
      let start=s0,state;
      for(let u=s0;u<s1;u=Math.min(s1,u+1)){
        const p=at(c,(u+Math.min(s1,u+1))/2);
        const next=!observedPaint(a,p.x,p.z)?0:a.i===935&&p.z<237?3:kerbsideParking(a,p.x)?2:1;
        if(next!==state){
          if(state)photoPaint(c,start,u,a,state===2,state===3);
          start=u;state=next;
        }
      }
      if(state)photoPaint(c,start,s1,a,state===2,state===3);
    }else if(a.major||a.finish)photoPaint(c,s0,s1,a);
  }}
// 답사로 적은 길가 평행 주차 칸: 차도 쪽 긴 선과 칸막이 선
for(const b of window.Survey?.bays||[])for(const c of CH){
  let from=-1,a=null;const S=c.S;
  const draw=(s0,s1)=>{const side=b.right===!a.rev?1:-1,far=side*(a.h-.12),near=side*(a.h-b.w),lo=Math.min(far,near),hi=Math.max(far,near),col=INK[b.c];line(c,s0,s1,near,.12,col);
    if(b.len)for(const [p,q] of allowed(c,s0,s1,near))for(let s=p+.06,n=Math.max(1,Math.floor((q-p)/b.len)),d=(q-p-.12)/n,j=0;j<=n;j++)strip(c,s+d*j-.06,s+d*j+.06,lo,hi,col);};
  for(let k=1;k<=S.length;k++){const p=S[k-1],q=S[k],on=q&&p.a.i===b.r&&b.on((p.x+q.x)/2,(p.z+q.z)/2);if(on&&from<0){from=p.s;a=p.a;}else if(!on&&from>=0){if(p.s-from>1.5)draw(from,p.s);from=-1;}}
  yield;
}
// 답사로 적은 낱줄: 주차장 칸, 빗금 섬, 유도선
for(const l of window.Survey?.lines||[]){
  const P=l.p,D0=[0];for(let i=1;i<P.length;i++)D0.push(D0[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const total=D0[P.length-1],col=INK[l.c],on=(t,w)=>{let i=1;while(i<P.length-1&&D0[i]<t)i++;const f=(t-D0[i-1])/(D0[i]-D0[i-1]||1),A=P[i-1],Q=P[i],ux=(Q[0]-A[0])/(D0[i]-D0[i-1]||1),uz=(Q[1]-A[1])/(D0[i]-D0[i-1]||1),x=A[0]+(Q[0]-A[0])*f-uz*w,z=A[1]+(Q[1]-A[1])*f+ux*w;return MRK.v(x,gH(x,z)+MLIFT,z,0,1,0,0,0,...col);};
  for(let t=0,step=l.dash||total;t<total-.02;t+=step+(l.dash?l.gap||l.dash:1)){const end=Math.min(total,t+step),cut=[t,...D0.filter(d=>d>t+.01&&d<end-.01),end];
    for(let i=1;i<cut.length;i++){const n=Math.max(1,Math.ceil((cut[i]-cut[i-1])/1.2));for(let j=0;j<n;j++){const p=cut[i-1]+(cut[i]-cut[i-1])*j/n+(j?0:.001),q=cut[i-1]+(cut[i]-cut[i-1])*(j+1)/n-(j===n-1?.001:0);MRK.quad(on(p,-l.w/2),on(p,l.w/2),on(q,l.w/2),on(q,-l.w/2),UP);}}}
}
// 정지선, 횡단보도 줄무늬, 예고 ◇, 글자
for(const c of CH){
  yield;
  for(const o of c.cw){const a=o.a,h=o.h,edge=(h-0.3)*(a.frontage ? .5 : 1);
    if(o.markings!=="marked")continue;
    const adjacent=CW.filter(p=>p!==o&&p.markings==="marked"&&(p.h>h||p.h===h&&p.id<o.id)&&
      Math.abs(p.tx*o.tx+p.tz*o.tz)<.85&&Math.hypot(p.x-o.x,p.z-o.z)<p.h+h+p.w+o.w);
    if(o.site==="science-approach"){
      // The 130/131 crossing has two offset rows of zebra bars. The northern
      // brick walk and the southern driveway meet the ends of both rows.
      for(let row=0;row<2;row++)for(let off=-h+.15+row*.50;off<h-.25;off+=1){
        const end=Math.min(h-.15,off+.49),a=(row-1)*o.w/2,b=row*o.w/2;
        const v=[[off,a],[end,a],[end,b],[off,b]].map(([lat,d])=>{
          const [x,z]=across(o,lat,d);return MRK.v(x,gH(x,z)+MLIFT,z,0,1,0,0,0,...WH);
        });
        MRK.quad(...v,UP);
      }
    }else if(!o.table)for(let off=-h+.45;off+.5<=h-.35;off+=1){
      // At a tight T-junction the tips of the side street's stripes can meet the
      // perpendicular zebra. Keep the full run of stripes but shorten those tips.
      const end=sign=>{
        let d=o.w/2;
        while(adjacent.length&&d>.3&&[off,off+.25,off+.5].some(lat=>{
          const [x,z]=across(o,lat,sign*d);
          return adjacent.some(p=>{
            const dx=x-p.x,dz=z-p.z,u=-p.tz*dx+p.tx*dz;
            return Math.abs(u)<p.h-.25&&Math.abs(p.tx*dx+p.tz*dz-u*p.skew)<p.w/2+.10;
          });
        }))d-=.10;
        return sign*d;
      };
      const near=end(-1),far=end(1);
      const v=[[off,near],[off+.5,near],[off+.5,far],[off,far]].map(([lat,d])=>{
        const [x,z]=across(o,lat,d);
        return MRK.v(x,gH(x,z)+MLIFT,z,0,1,0,0,0,...WH);
      });
      MRK.quad(v[0],v[1],v[2],v[3],UP);
    }
    if(o.site==="301"){
      // Photo-local axes: positive lateral is east (301), positive along is north (303 junction).
      function paint(points,color){
        const v=points.map(([off,d])=>{
          const [x,z]=across(o,off,d);
          return MRK.v(x,gH(x,z)+MLIFT+calmingHeight(x,z)+.003,z,0,1,0,0,0,...color);
        });
        if(v.length===3)MRK.tri(...v,UP);else MRK.quad(...v,UP);
      }
      // Triangular approach teeth in each arriving lane, with no stop bar across the zebra.
      for(const side of [-1,1])for(const lane of [1,2.15]){
        const x=-side*lane,d=side*(o.w/2+1);
        paint([[x-.34,d],[x+.34,d],[x,d+side*.78]],WH);
      }
      const inBay=o.h/2,outBay=inBay+1.35,north=o.w/2+.8;
      paint([[inBay-.07,north],[inBay+.07,north],[inBay+.07,12],[inBay-.07,12]],YE);
      for(let d=north+1.2;d<12;d+=1.65)
        paint([[inBay,d],[inBay,d+.18],[outBay,d-1.02],[outBay,d-1.2]],YE);
      // Near the 301 parking strip the first marked bay ends just beyond the yellow hump.
      strip(c,o.s-10.15,o.s-9.83,.22,inBay,WH);
      continue;
    }
    if(!a.major)continue;const dirs=a.one?[a.ow>=0?1:-1]:[1,-1];
    for(const d of dirs){
      const lo=a.one?-edge:(d>0?0.25:-edge),hi=a.one?edge:(d>0?edge:-0.25);
      // Even on a diagonal crossing the entire stop bar precedes the first stripe.
      const skew=d>0?Math.min(lo*o.skew,hi*o.skew):Math.max(lo*o.skew,hi*o.skew);
      const sl=o.s+skew-d*(o.w/2+2.2+(o.table?.ramp||0));
      if(sl<.5||sl>c.len-.5)continue;
      const stop=at(c,sl);// 잔돌 포장 위에는 정지선이 없다(관악사 삼거리)
      if(window.Survey?.finish?.(stop.a.i,stop.x,stop.z)?.[0]!==4)strip(c,sl-.22,sl+.22,lo,hi,WH);
      const sd=o.s-d*(o.w/2+28);if(sd>c.markS+3&&sd<c.len-c.markE-3&&!cwNear(c,sd,8)){const nl=a.frontage?1:a.one?a.lanes:Math.max(1,Math.floor(a.lanes/2));const lw=(a.one?2*edge:edge)/nl;
        for(let j=0;j<nl;j++){const off=a.one?-edge+lw*(j+0.5):d*(a.frontage?lw*.5:edge-lw*(j+0.5));decals.push({c,s:sd,off,d,cell:0,w:1.6,l:3.0});}}
      if(a.camp){const st=o.s-d*(o.w/2+12);if(st>c.markS+3&&st<c.len-c.markE-3&&!cwNear(c,st,4)){const off=a.one?0:d*(edge*0.5);decals.push({c,s:st,off,d,cell:1,w:Math.min(2.8,edge*0.9),l:Math.min(2.8,edge*0.9)});}}}}
  // 학교 안 주요 도로: 시작에서 40m 지점에 제한속도 30
  const a=c.S[0].a;if(a.major&&a.camp&&a.speed===30&&c.len>140){
    for(const d of a.one?[a.ow>=0?1:-1]:[1,-1]){
      let s=d>0?c.markS+40:c.len-c.markE-40,off=a.one?0:d*(a.h-.3)*.5;
      // 과학교육관(13동) 옆은 점선의 빈 칸에 맞춰 주차선과도 간격을 둔다.
      if(a.i===627&&a.one&&d>0&&window.Survey?.lines?.length){s+=.96;off=-.24;}
      if(cwNear(c,s,10)||at(c,s).a.speed!==30)continue;
      decals.push({c,s,off,d,cell:2,w:2.4,l:2.4});
    }
  }
}
// 교차로 진입 정지선(교차로에 주요 도로가 둘 이상, 근처에 횡단보도가 없을 때)
for(const J of JUN.values()){if(J.nMajor<2)continue;for(const am of J.arms){if(!am.major)continue;const c=am.c,a=am.e===0?c.S[0].a:c.S[c.S.length-1].a;const edge=a.h-0.3;
  const s=am.e===0?c.markS+0.3:c.len-c.markE-0.3;if(cwNear(c,s,8))continue;const d=am.e===0?-1:1;// 교차로로 들어가는 진행 방향
  if(a.one&&((a.ow>=0?1:-1)!==d))continue;const lo=a.one?-edge:(d>0?0.25:-edge),hi=a.one?edge:(d>0?edge:-0.25);strip(c,s-0.22,s+0.22,lo,hi,WH);}}
/* ── 7b. 실사 디테일: 맨홀, 빗물받이, 균열, 보수 자국, 과속방지턱, 노면 화살표, 버스 정차 표시, 주차장 ── */
let sd2=9157;const rr=()=>{sd2=(sd2*16807)%2147483647;return sd2/2147483647;};
const nCW=(c,s,p)=>!!cwNear(c,s,p);
let nBump=0,nPatch=0,nPark=0,nBus=0;const BUMPS=[];
for(const c of CH){
  yield;
  const a0=c.S[0].a;if(c.len<12)continue;
  // 맨홀: 차로 가운데쯤 40~70m 간격
  for(let s=c.markS+15+rr()*30;s<c.len-c.markE-8;s+=40+rr()*30){if(nCW(c,s,2))continue;const a=at(c,s).a;const off=(rr()<0.5?-1:1)*(a.major?(a.h-0.3)*0.5:a.h*0.3);decals.push({c,s,off,d:1,cell:4,w:0.9,l:0.9,rot:rr()*6.28});}
  // 빗물받이: 주요 도로 연석 쪽 25m 간격(양쪽)
  if(a0.major&&a0.sw)for(const sd of [1,-1])for(let s=c.markS+8+rr()*10;s<c.len-c.markE-4;s+=25){if(nCW(c,s,1.5))continue;const a=at(c,s).a;decals.push({c,s,off:sd*(a.h-(EDGES?.23:.42)),d:1,cell:5,w:EDGES?.42:.5,l:EDGES?.84:1});}
  // 균열, 보수 자국은 road-wear.js 셰이더가 그린다. 끄면(?roadwear=0) 예전 데칼과 띠로 돌아간다
  if(!WEAR)for(let s=5+rr()*30;s<c.len-5;s+=18+rr()*40){if(rr()<0.45||nCW(c,s,1))continue;const a=at(c,s).a;const sz=1.6+rr()*2.2;decals.push({c,s,off:(rr()*2-1)*(a.h-1.2),d:1,cell:6,w:sz,l:sz*(0.8+rr()*0.6),rot:rr()*6.28});}
  // 보수 자국(아스팔트 띠, 색만 조금 다름): ASP 에 1cm 위로
  if(!WEAR)for(let s=10+rr()*50;s<c.len-8;s+=50+rr()*90){if(nCW(c,s,3))continue;const a=at(c,s).a;const L=1.5+rr()*4,o0=(rr()*2-1)*(a.h-1.5),W=0.8+rr()*1.6;const sh=rr()<0.5?0.8:1.12;let pv=null;
    if(onCourse(c,s,s+L))continue; // 난수 순서를 유지하고 이 구간에 회색 보수 띠를 겹치지 않는다.
    for(const ss of [s,s+L]){const p=at(c,ss);const row=[o0-W/2,o0+W/2].map(o=>{const x=p.x+p.nx*o,z=p.z+p.nz*o;return ASP.v(x,gH(x,z)+LIFT+0.012,z,0,1,0,x*AU+0.37,z*AU+0.61,sh,sh,sh*1.01);});if(pv)ASP.quad(pv[0],pv[1],row[1],row[0],UP);pv=row;}nPatch++;}
  // Model only recorded bumps and tables. Leave the plateau clear for zebra paint.
  for(const b of bumps.get(c)||[]){
    const hw=b.halfWidth??(at(c,b.s).a.h-.25),cols=b.site==="301-south"?19:Math.max(5,2*Math.round(hw/.53)+1),rows=[];
    const plateau=b.half-(b.ramp||.85);
    const along=b.type==="table"?[-b.half,-plateau,-plateau*.5,0,plateau*.5,plateau,b.half]:
      Array.from({length:9},(_,i)=>b.half*(i/4-1));
    for(const ahead of along){
      const p=at(c,b.s+ahead),row=[];
      for(let j=0;j<=cols;j++){
        const off=(b.offset||0)+hw*(2*j/cols-1);
        const [x,z]=b.crossing?across(b.crossing,off,ahead):[p.x+p.nx*off,p.z+p.nz*off];
        row.push([x,gH(x,z)+MLIFT+humpProfile(b,ahead),z]);
      }rows.push(row);
    }
    for(let i=0;i<along.length-1;i++)for(let j=0;j<cols;j++){
      const top=b.type==="table"&&i>0&&i<along.length-2;
      const corners=[rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]];
      // The 301 plateau has two staggered ranks of paint, with plain asphalt
      // ramps. On the west it ends at the posts before the outer shoulder.
      const engineering=b.site==="301",off=hw*(2*(j+.5)/cols-1);
      const yellowDeck=b.site==="science-129";
      const redRamp=b.red&&!top;
      const unpainted=redRamp||(yellowDeck?false:engineering?(!top||off< -hw+2.0||off>hw-.2||(j+(along[i]<0?1:0))%2===0):
        top&&(!b.crossing||j%2===0));
      if(unpainted){
        // Exposed pavement on the raised deck keeps the adjoining asphalt's grain and wet response.
        const v=corners.map(([x,y,z])=>ASP.v(x,y,z,0,1,0,x*AU,z*AU,...(redRamp?RED:[1,1,1])));
        ASP.quad(...v,UP);
      }else{
        const white=yellowDeck?(top&&j%2===1):(b.striped||b.site==="301-south"||b.site==="223-south")?j%2===1:top||Math.floor(j/2+i/2)%2===0;
        const paint=white?WH:YE;
        const v=corners.map(p=>MRK.v(...p,0,1,0,0,0,...paint));
        MRK.quad(...v,UP);
      }
    }nBump++;
    // 붉은 오르막의 흰 세모: 꼭짓점이 위를 본다
    if(b.red)for(let n=Math.max(2,2*Math.round(hw/1.9)),j=0;j<n;j++)for(const d of [-1,1]){
      const m=hw*(2*(j+.5)/n-1),v=[[m-.42,b.half-.22],[m+.42,b.half-.22],[m,plateau+.18]].map(([off,ahead])=>{
        const [x,z]=across(b.crossing,off,ahead*d);return MRK.v(x,gH(x,z)+MLIFT+.012+humpProfile(b,ahead),z,0,1,0,0,0,...WH);});
      MRK.tri(...v,UP);
    }
  }}
// 노면 화살표: 주요 교차로로 들어가는 차로마다(정지선 18m 앞)
for(const J of JUN.values()){if(J.nMajor<2)continue;for(const am of J.arms){if(!am.major)continue;const c=am.c,a=am.e===0?c.S[0].a:c.S[c.S.length-1].a;const d=am.e===0?-1:1;if(a.one&&((a.ow>=0?1:-1)!==d))continue;
  const s=am.e===0?c.markS+18:c.len-c.markE-18;if(s<4||s>c.len-4||nCW(c,s,5)||kerbsideParking(a,at(c,s).x))continue;const edge=(a.h-0.3-a.parkingWidth)*(a.frontage ? .5 : 1),nl=a.frontage?1:a.one?a.lanes:Math.max(1,Math.floor(a.lanes/2)),lw=(a.one?2*edge:edge-0.2)/nl;
  for(let j=0;j<nl;j++){const off=a.one?-edge+lw*(j+0.5):d*(edge-lw*(j+0.5));decals.push({c,s,off,d,cell:3,w:1.0,l:5.0});}}}
// Westbound warning diamond between 130 and the bend, visible in both surveys.
{
  const n=nearestSample(17.5,898,5,(c,k)=>c.S[k].a.id===37929015);
  if(n){
    const q=at(n.c,n.s);
    decals.push({c:n.c,s:n.s,off:-Math.sign(q.nz)*2.0,d:q.tx<0?1:-1,cell:0,w:1.3,l:3.3});
  }
}
// 버스 정류장 앞: 노란 지그재그 정차 구역 + '버스'
for(const p of D.poi){if(p.t!=="bus_stop"||window.EastRoadDetails?.surveyedStop(p.c))continue;const n=nearestSample(p.c[0],p.c[1],16);if(!n||n.c.len<30)continue;const c=n.c,a=n.a;const sd=n.side,o1=sd*(a.h-0.35),o0=sd*(a.h-2.9);
  const s0=Math.max(2,n.s-10),s1=Math.min(c.len-2,n.s+10);if(s1-s0<8||cwNear(c,n.s,12)||n.s<c.markS||n.s>c.len-c.markE)continue;
  for(let s=s0,k=0;s<s1-0.01;s+=1.25,k++){const A=at(c,s),Bq=at(c,Math.min(s1,s+1.25));const oa=k%2?o0:o1,ob=k%2?o1:o0;const pa=[A.x+A.nx*oa,A.z+A.nz*oa],pb=[Bq.x+Bq.nx*ob,Bq.z+Bq.nz*ob];
    const dx=pb[0]-pa[0],dz=pb[1]-pa[1],L=Math.hypot(dx,dz)||1,ux=-dz/L*0.075,uz=dx/L*0.075;const q=[[pa[0]-ux,pa[1]-uz],[pa[0]+ux,pa[1]+uz],[pb[0]+ux,pb[1]+uz],[pb[0]-ux,pb[1]-uz]].map(v=>MRK.v(v[0],gH(v[0],v[1])+MLIFT,v[1],0,1,0,0,0,...YE));MRK.quad(q[0],q[1],q[2],q[3],UP);}
  strip(c,s0,s1,o1-0.075,o1+0.075,YE);strip(c,s0,s1,o0-0.075,o0+0.075,YE);
  decals.push({c,s:n.s,off:(o0+o1)/2,d:-sd||1,cell:7,w:2.0,l:2.0});nBus++;}
// The row uphill of Gwanjeong Hall is visible from both ends of
// the July 2026 road view (62-1/current-kakao*.jpg). The map omits this lot.
const libraryStalls=[],lectureStalls=[],instrumentStalls=[];
// Measured from the three inside-facing pictures at 138, 139 and the field's east gate.
// The fence and goals sit inside an independent rectangular pad.
const instrumentLots=[
  {rowEdge:0,p:[[318.0,657.4],[314.8,677.4],[313.0,684.1],[305.5,691.6],[299.1,689.5],[304.0,656.4]]},
  {rowEdge:0,p:[[293.8,704.9],[281.3,709.5],[279.1,709.5],[279.1,692.9],[294.6,690.1],[299.1,689.5],[305.5,691.6],[301.8,697.1]]}
].map(ar=>({...ar,t:"parking",stalls:instrumentStalls}));
// Keep the exact lot edges for placing props. Even in drivable lots a leg
// can cross the painted edge between two samples of the vehicle mask.
const pavedLots=[];
function lotContains(pts,x,z){
  let inside=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const a=pts[i],b=pts[j];
    if((a.y>z)!==(b.y>z)&&x<(b.x-a.x)*(z-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }
  return inside;
}
// Roads append lots while loading. Pad each cell once for small prop queries.
const lotCells=new Map(),LOT_PAD=8,lotCell=x=>Math.floor(x/128);
let indexedLots=0;
function nearbyLots(x,z,r){
  if(r>LOT_PAD)return pavedLots;
  while(indexedLots<pavedLots.length){
    const p=pavedLots[indexedLots++];
    const x0=lotCell(p.x0-LOT_PAD),x1=lotCell(p.x1+LOT_PAD);
    const z0=lotCell(p.z0-LOT_PAD),z1=lotCell(p.z1+LOT_PAD);
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const key=j*8192+i;
      let list=lotCells.get(key);
      if(!list)lotCells.set(key,list=[]);
      list.push(p);
    }
  }
  return lotCells.get(lotCell(z)*8192+lotCell(x));
}
API.isParkingApron=(x,z,r=0)=>{
  const lots=nearbyLots(x,z,r);
  if(!lots)return false;
  const left=x-r,right=x+r,top=z-r,bottom=z+r;
  for(const p of lots){
    if(right<p.x0||left>p.x1||bottom<p.z0||top>p.z1)continue;
    if(lotContains(p.pts,x,z))return true;
    // A prop can bridge a thin strip even when its centre and corners miss it.
    if(r>0)for(let i=0,j=p.pts.length-1;i<p.pts.length;j=i++){
      const a=p.pts[j],b=p.pts[i],dx=b.x-a.x,dz=b.y-a.y,u=x-a.x,v=z-a.y;
      const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(dx*dx+dz*dz||1)));
      if((u-t*dx)**2+(v-t*dz)**2<=r*r)return true;
    }
  }
  return false;
};
// Paint length in metres by first vertex, edge and stripe (zero-based).
// Zero omits a crossing line. Both car densities use the same markings.
const cornerPaint=API.cornerPaint={
  "-1116.9,-1041":{0:{0:0},1:{6:4.5},2:{0:0,1:0},3:{0:0,1:0},4:{0:0,1:0,21:0}},
  "3,1265.5":{0:{0:0,1:0,7:0,8:0},6:{0:0,1:0,2:0},8:{9:0,10:0}},
  "56.8,1497.7":{4:{2:0,3:0}},
  "41.7,1163":{0:{3:0,4:0},1:{0:0,6:0},3:{1:0,2:0,8:0},4:{0:0,1:0,5:0,6:0,7:4.5,8:4.75}},
  "53.2,1152.5":{0:{12:0},2:{0:0,1:0},3:{1:0,2:0,3:0,4:0}},
  "154.6,837.4":{0:{0:2.5,9:0,10:0,11:0},1:{4:4.5,15:4.25},2:{2:0,3:0,4:0,11:0,12:0}},
  "-189.5,-334":{2:{5:2.75,6:0,7:0},3:{2:0},4:{1:0,2:0,3:0,6:2.75,7:0,10:0},5:{0:0,1:0,2:0,3:0,4:0,5:0},7:{7:2.5,8:2.75,9:3}},
  "-74.9,-528.3":{0:{0:4.25},1:{0:0,1:0},2:{0:0,1:0,3:0,4:0},3:{11:0,12:0}},
  "304.6,492.8":{0:{4:0},2:{0:0,1:0},4:{0:0,1:0},5:{0:0,1:0}},
  "274.1,39.4":{1:{0:0,1:0,4:0},12:{0:0,1:0,2:0}},
  "795.2,-702.7":{0:{0:0,1:0,5:0},1:{25:0},2:{4:3.5,5:0},3:{0:0,1:4.25}},
  "631.9,-713.9":{0:{0:0,1:0},1:{0:0,1:0},4:{0:0,1:0},5:{0:0,1:0}}
};
function drawParking(ar,visualOnly=false,paintHeight){
  if(ar.t!=="parking"||ar.p.length<3)return;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of ar.p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}
  if(x1<X0||x0>X1||z1<Z0||z0>Z1||(x1-x0)*(z1-z0)>40000)return;
  let pts=ar.p.map(q=>new T.Vector2(q[0],q[1]));if(pts.length>3&&pts[0].distanceTo(pts[pts.length-1])<0.1)pts.pop();let tris;try{tris=T.ShapeUtils.triangulateShape(pts,[]);}catch(e){return;}
  const pavement=ar===computerApron?1.48:1.04;
  const height=gH,clearance=visualOnly?.030:LIFT,vertices=new Map();
  // The shared road fitter handles small changes in grade. A modest initial
  // triangulation bounds its work on broad lots. Adjacent bays share corners.
  function vertex(q){
    const key=q.x.toFixed(5)+","+q.y.toFixed(5);
    let i=vertices.get(key);
    if(i===undefined){
      i=ASP.v(q.x,height(q.x,q.y)+clearance,q.y,0,1,0,q.x*AU,q.y*AU,pavement,pavement,pavement);
      vertices.set(key,i);
    }
    return i;
  }
  function sub(A,Bv,C,lv){
    if(lv<6&&Math.max(A.distanceTo(Bv),Bv.distanceTo(C),C.distanceTo(A))>12){
      const ab=A.clone().lerp(Bv,.5),bc=Bv.clone().lerp(C,.5),ca=C.clone().lerp(A,.5);
      sub(A,ab,ca,lv+1);sub(ab,Bv,bc,lv+1);sub(ca,bc,C,lv+1);sub(ab,bc,ca,lv+1);return;
    }
    ASP.tri(vertex(A),vertex(Bv),vertex(C),UP);
  }
  for(const t of tris)sub(pts[t[0]],pts[t[1]],pts[t[2]],0);
  pavedLots.push({x0,z0,x1,z1,pts});
  // Include supplemental parking polygons that the vegetation map doesn't have.
  if(tris.length&&(visualOnly||!D.a.includes(ar)))(API.extraAprons??=[]).push(ar.p);
  const pip=(x,z)=>lotContains(pts,x,z);
  if(!visualOnly)for(let j=Math.floor(z0);j<=z1;j++)for(let i=Math.floor(x0);i<=x1;i++)if(pip(i+0.5,j+0.5)){const ii=Math.floor(i-X0),jj=Math.floor(j-Z0);if(ii>=0&&jj>=0&&ii<RW_&&jj<RH_)RAS.stamp(ii,jj,1);}
  // 주차 칸: 10m 넘는 변마다 안쪽으로 5m, 2.5m 간격
  const paint=cornerPaint[ar.p[0]];
  const area=pts.reduce((s2,p,i)=>{const q=pts[(i+1)%pts.length];return s2+p.x*q.y-q.x*p.y;},0);const ccw=area>0?1:-1;
  for(let i=0;i<pts.length;i++){const A=pts[i],Bv=pts[(i+1)%pts.length];const L=A.distanceTo(Bv);if(L<10||(ar.rowEdge!==undefined&&i!==ar.rowEdge)||(ar===libraryParking&&i!==0)||(ar===lectureParking&&i!==0))continue;const tx=(Bv.x-A.x)/L,tz=(Bv.y-A.y)/L;let nx=-tz*ccw,nz=tx*ccw;// 안쪽
    if(!pip(A.x+tx*L/2+nx*2,A.y+tz*L/2+nz*2)){nx=-nx;nz=-nz;}
    const lectureRow=ar===lectureParking,parallel=ar===computerBays,spacing=parallel?5.7:lectureRow?4.5:2.5;
    const ends=paint?.[i];
    const angle=Math.atan2(nx,nz)+(lectureRow?.85:0),bayX=Math.sin(angle),bayZ=Math.cos(angle);
    for(let s=1.2;s<=L-1.2;s+=spacing){const bx=A.x+tx*s+nx*0.3,bz=A.y+tz*s+nz*0.3;
      const depth=ends?.[Math.floor(s/spacing)]??(parallel?2.4:5);
      if(!depth)continue;
      const ex=bx+bayX*depth,ez=bz+bayZ*depth;if(!pip(ex,ez)||B(ex,ez)||B(bx,bz))continue;
      if(lectureRow&&s<L-spacing)
        lectureStalls.push({x:bx+spacing*.5*tx+2.6*bayX,z:bz+spacing*.5*tz+2.6*bayZ,ry:angle});
      if(ar.stalls&&s<L-3.6&&Math.round(s/spacing)%4!==1){
        ar.stalls.push({x:bx+.5*spacing*tx+2.55*nx,z:bz+.5*spacing*tz+2.55*nz,ry:Math.atan2(nx,nz)});
      }
      if(ar===libraryParking&&s<L-3.8){
        const bay=Math.floor(s/2.5);
        if(bay%7!==4){
          libraryStalls.push({x:bx+1.25*tx+2.6*nx,z:bz+1.25*tz+2.6*nz,ry:Math.atan2(nx,nz)});
        }
      }
      const pieces=paintHeight?5:1;
      const vertex=(t,side)=>{
        const x=bx+(ex-bx)*t+side*tx*.06,z=bz+(ez-bz)*t+side*tz*.06;
        const base=height(x,z)+clearance,y=paintHeight?Math.max(base,paintHeight(x,z)):base;
        return MRK.v(x,y+MLIFT-LIFT,z,0,1,0,0,0,...WH);
      };
      for(let j=0;j<pieces;j++)MRK.quad(vertex(j/pieces,-1),vertex(j/pieces,1),vertex((j+1)/pieces,1),vertex((j+1)/pieces,-1),UP);}}
  if(!visualOnly)nPark++;
}
// Use the actual bends in the wider entrance for props only.
if(arrivalRim.length){
  const {min,max}=new T.Box2().setFromPoints(arrivalRim);
  pavedLots.push({x0:min.x,z0:min.y,x1:max.x,z1:max.y,pts:arrivalRim});
}
for(const ar of [...D.a,libraryParking,lectureParking]){
  if(ar.t==="parking")yield;
  drawParking(ar);
}
/* ── 7c. 보도 없는 길의 경계석과 L형 측구 ──
   교내 서비스 도로와 보도가 없는 쪽 가장자리에 높이 13cm 경계석, 폭 30cm 콘크리트 측구, 뒤채움 흙띠를 두른다.
   단면 치수는 추정(국내 경계석 규격 12~15cm). 보이는 메시만 더하고 걷는 높이와 길 그래프는 건드리지 않는다.
   보행로가 만나는 곳은 턱을 낮추고, 주차장, 보도, 건물, 다른 차도와 겹치는 곳은 비운다. ?roadedge=0 끔 */
const EDGE=new Bld();
let edgeMetres=0,edgeCorners=0,edgeTriangles=0;
if(EDGES){
  const RISE=.13,GUTTER_W=.30,opens=new Map();
  // 보행로와 계단이 차도 가장자리를 건너는 자리
  for(let i=0;i<D.r.length;i++){
    const r=D.r[i];
    if(r.tu||CAR.test(r.t)||r.t==="construction"||tags[i]?.footway==="sidewalk")continue;
    if(i%16===0)yield;
    const half=(r.t==="pedestrian"?3:r.t==="steps"?1.8:1.3)+.3;
    for(let k=1;k<r.p.length;k++){
      const [ax,az]=r.p[k-1],[bx,bz]=r.p[k],L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L);
      if(L<.05)continue;
      const mark=(x,z)=>{
        const near=nearestSample(x,z,12);
        if(!near||Math.abs(near.d-near.a.h)>1.6)return;
        const q=at(near.c,near.s),t=Math.hypot(q.tx,q.tz)||1,cross=Math.abs((bx-ax)*q.tz-(bz-az)*q.tx)/(L*t);
        if(cross<.3)return;
        if(!opens.has(near.c))opens.set(near.c,[]);
        opens.get(near.c).push({s:near.s,side:near.side,r:half/cross});
      };
      let last=ras(ax,az)&1;
      for(let j=1;j<=n;j++){
        const x=ax+(bx-ax)*j/n,z=az+(bz-az)*j/n,now=ras(x,z)&1;
        if(now!==last)mark(x,z);
        last=now;
      }
      if(!last&&k===r.p.length-1)mark(bx,bz);
      if(k===1&&!(ras(ax,az)&1))mark(ax,az);
    }
  }
  // 다른 모듈이나 아래 9절이 따로 포장하는 앞마당과 지하 주차장 진입로
  const yards=[/* 관정관 남서쪽 노란 빗금 구역 */[[78.5,411.5],[83.3,413.3],[76.2,433.4],[71.2,431.8]],/* 102동 앞마당: 길과 주차가 한 아스팔트 면 */[[-127,235],[-113,229],[-119,262],[-117.5,277],[-122,302],[-135.5,304],[-138,297],[-151,290.5],[-135,251]],computerApron.p,computerBays.p,...instrumentLots.map(l=>l.p),...(window.EastRoadDetails?.aprons||[]).map(a=>a.ring),
    [[255.2,876.9],[258.7,874.1],[272.9,884.2],[271.5,892.4],[267.2,892.6],[264.2,888.7]],
    [[8,1437],[62,1437],[62,1505],[8,1505]],[[268.1,620.3],[292,623.9],[305.1,630.7],[308.1,625],[295,618.2],[269,614.1]],
    [[277,-317],[296,-317],[296,-297],[277,-297]],[[576,-430],[596,-430],[596,-412],[576,-412]],
    [[-17,-66],[25,-66],[25,-30],[-17,-30]],[[135,-678],[168,-678],[168,-633],[135,-633]],[[361,358],[430,358],[430,428],[361,428]]
  ].map(p=>({p,x0:Math.min(...p.map(q=>q[0]))-.5,x1:Math.max(...p.map(q=>q[0]))+.5,z0:Math.min(...p.map(q=>q[1]))-.5,z1:Math.max(...p.map(q=>q[1]))+.5}));
  const inYard=(x,z)=>yards.some(({p,x0,x1,z0,z1})=>{
    if(x<x0||x>x1||z<z0||z>z1)return false;
    let inside=false;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const a=p[i],b=p[j];
      if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    }
    return inside;
  });
  // 분리대: 맞은편 한쪽길이 가까우면 1m 격자로는 턱 바깥이 맞은편 차로로 읽혀 턱이 토막 난다. 답사한 한쪽길은 맞은편 턱까지의 폭을 재서 정한다
  const median=(p,x,z,ux,uz,c)=>{
    if(!p.a.seen||!p.a.one)return 0;
    const o=nearestSample(x+ux*3,z+uz*3,9,(q,k)=>q!==c&&q.S[k].a.seen&&q.S[k].a.one);
    if(!o||p.nx*o.c.S[o.k].nx+p.nz*o.c.S[o.k].nz>-.9)return 0;
    const q=at(o.c,o.s),d=Math.hypot(x-q.x,z-q.z)-o.a.h;
    return d>0&&d<6?d:0;
  };
  // 분리대가 끊긴 자리: 횡단보도 둘레와 답사 자료의 gaps
  const through=(c,s,x,z)=>window.Survey?.open?.(x,z)||c.cw.some(o=>Math.abs(o.s-s)<o.w/2+.5&&CW.some(p=>p!==o&&Math.hypot(p.x-o.x,p.z-o.z)<o.h+p.h+6));// 한쪽 차로만 건너는 횡단보도 옆은 분리대가 이어진다
  const free=(x,z,ux,uz,seen,gap=0)=>{// seen: 로드뷰로 턱을 본 길은 교지 경계 밖이라도 두른다(순환도로 산 쪽)
    if(!seen&&!inCampus(x,z)||(gap>.7?0:ras(x+ux*1.15,z+uz*1.15)&5)||ras(x+ux*.6,z+uz*.6)&4||B(x+ux*.35,z+uz*.35)||inYard(x+ux*.4,z+uz*.4)||window.Survey?.lot?.(x+ux*.7,z+uz*.7))return false;
    return Math.abs(gH(x+ux*.4,z+uz*.4)-gH(x-ux*.4,z-uz*.4))<.3;
  };
  // 끊긴 자리와 교차로 안은 두 차로 사이를 아스팔트로 메운다
  for(const c of CH){
    if(!c.S.some(q=>q.a.seen&&q.a.one))continue;
    for(const side of [1,-1]){
      const s0=c.trimS[side>0?0:1],s1=c.len-c.trimE[side>0?0:1],n=Math.max(2,Math.ceil(c.len/1.25));
      let prev=null;
      for(let j=0;j<=n;j++){
        const s=c.len*j/n,p=at(c,s),l=Math.hypot(p.nx,p.nz)||1,ux=p.nx/l*side,uz=p.nz/l*side,x=p.x+ux*p.a.h,z=p.z+uz*p.a.h,gap=median(p,x,z,ux,uz,c);
        const cut=d=>{const q=at(c,s+d);return through(c,s+d,q.x+ux*(p.a.h+gap/2),q.z+uz*(p.a.h+gap/2));};// 끝이 낮아지는 턱 밑까지 한 걸음 더
        if(!gap||s>s0+1.5&&s<s1-1.5&&!cut(0)&&!cut(-2.6)&&!cut(2.6)){prev=null;continue;}
        const row=[-.1,gap/2+.05].map(d=>{const a=x+ux*d,b=z+uz*d,t=anoise(a,b);return ASP.v(a,gH(a,b)+LIFT-.001,b,0,1,0,a*AU,b*AU,t,t,t);});
        if(prev)ASP.quad(prev[0],prev[1],row[1],row[0],UP);
        prev=row;
      }
    }
    yield;
  }
  const strips=[];
  function edgeStrip(pts){
    // 곧고 높이가 일정한 구간은 표본을 합친다. 땅이 꺾이는 곳은 fitPavement 가 다시 나눈다
    const keep=[pts[0]];
    for(let i=1;i<pts.length-1;i++){
      const a=keep[keep.length-1],q=pts[i],b=pts[i+1],lx=b.x-a.x,lz=b.z-a.z,l=Math.hypot(lx,lz)||1;
      const f=((q.x-a.x)*lx+(q.z-a.z)*lz)/(l*l);
      if(l>9||Math.abs((q.x-a.x)*lz-(q.z-a.z)*lx)/l>.015||Math.abs(q.top-a.top-(b.top-a.top)*f)>.004)keep.push(q);
    }
    keep.push(pts[pts.length-1]);
    let along=Math.floor(Math.abs(pts[0].x*7+pts[0].z*13))%97,last=keep[0],prev=null;
    for(const q of keep){
      const d=Math.hypot(q.x-last.x,q.z-last.z);along+=d;edgeMetres+=d;last=q;
      const {ux,uz,top}=q,back=[-ux,0,-uz];
      const row=(off,h,nx,ny,nz,v,r,g,b)=>{
        const x=q.x+ux*off,z=q.z+uz*off;
        return EDGE.v(x,gH(x,z)+h,z,nx,ny,nz,along,v,r,g,b);
      };
      const cut=Math.min(BEVEL,top*.5);
      const r=[row(-GUTTER_W,LIFT+.013,0,1,0,-2.3,.62,.61,.58),row(0,LIFT+.010,0,1,0,-2,.57,.56,.53),
        row(0,LIFT-.10,...back,-1.27,.80,.80,.78),row(0,LIFT+top-cut,...back,-1.01,.92,.92,.90),
        row(BEVEL,LIFT+top,0,1,0,-1,1,1,.98),row(.15,LIFT+top,0,1,0,-.85,1,1,.98),
        // v=0: 병합할 때 세계 좌표로 바뀌어 흙띠에 노면 알갱이가 비친다
        // 분리대 안은 턱 높이까지 흙이 차 있고 풀이 덮였다. 맞은편 턱의 띠와 가운데에서 만난다
        ...(q.gap?[row(.15,LIFT+top-.02,0,1,0,0,.150,.160,.070),row(q.gap/2+.03,LIFT+top+.015,0,1,0,0,.165,.205,.070)]
          :[row(.15,LIFT+top-.03,0,1,0,0,.150,.135,.085),row(.36,-.07,0,1,0,0,.170,.175,.085)])];
      const w=grate(q.x,q.z);if(w)r.m=[row(-w,LIFT+.014,0,1,0,-4.3,1,1,1),row(0,LIFT+.012,0,1,0,-4,1,1,1)];
      if(prev){
        if(prev.m&&r.m)EDGE.quad(prev.m[0],prev.m[1],r.m[1],r.m[0],UP);else EDGE.quad(prev[0],prev[1],r[1],r[0],UP);
        EDGE.quad(prev[2],prev[3],r[3],r[2],back);
        if(BEVEL)EDGE.quad(prev[3],prev[4],r[4],r[3],[-ux,1,-uz]);
        EDGE.quad(prev[4],prev[5],r[5],r[4],UP);
        EDGE.quad(prev[6],prev[7],r[7],r[6],UP);
      }
      prev=r;
    }
  }
  // 보도 없는 교차로 모서리. 곧은 연석이 이 호에 이어지면 끝을 낮추지 않는다
  const joined=new Set();
  for(const cn of corners){
    if(cn.straight||cn.paved)continue;
    const n=cn.rc>2?6:4,arc=arcPts(cn,n);
    const pts=arc.map(([cx,sz])=>({x:cn.C[0]+cx*cn.rc,z:cn.C[1]+sz*cn.rc,ux:-cx,uz:-sz,top:RISE}));
    if(!pts.every(q=>free(q.x,q.z,q.ux*Math.min(1,cn.rc*.8),q.uz*Math.min(1,cn.rc*.8))))continue;
    const walk=[[cn.a,cn.sa],[cn.b,cn.sb]].map(([arm,s])=>{
      const side=arm.e===0?s:-s;
      return {arm,side,L:arm===cn.a?cn.LA:cn.LB};
    });
    for(const o of opens.get(cn.a.c)||[])if(o.side===walk[0].side&&Math.abs(o.s-(cn.a.e?cn.a.c.len-cn.LA:cn.LA))<o.r+.8)pts.low=true;
    for(const o of opens.get(cn.b.c)||[])if(o.side===walk[1].side&&Math.abs(o.s-(cn.b.e?cn.b.c.len-cn.LB:cn.LB))<o.r+.8)pts.low=true;
    if(pts.low)for(const q of pts)q.top=.02;
    else for(const {arm,side} of walk)joined.add(arm.c.id+"|"+side+"|"+arm.e);
    strips.push(pts);edgeCorners++;
  }
  for(const c of CH){
    yield;
    if(!c.S.some(q=>q.a.camp||q.a.seen))continue;
    for(const side of [1,-1]){
      const ci=side>0?0:1,s0=c.trimS[ci],s1=c.len-c.trimE[ci];
      if(s1-s0<3)continue;
      const doors=(opens.get(c)||[]).filter(o=>o.side===side);
      const n=Math.max(2,Math.ceil((s1-s0)/1.25));
      let run=[];
      const flush=()=>{
        const R=run;run=[];
        if(R.length<4||R[R.length-1].s-R[0].s<3)return;
        const first=R[0].s,last=R[R.length-1].s;
        const openStart=!(first<s0+.01&&joined.has(c.id+"|"+side+"|0")),openEnd=!(last>s1-.01&&joined.has(c.id+"|"+side+"|1"));
        for(const q of R){
          let k=1;
          if(openStart)k=Math.min(k,(q.s-first)/1.25);
          if(openEnd)k=Math.min(k,(last-q.s)/1.25);
          for(const o of doors)k=Math.min(k,Math.max(0,(Math.abs(q.s-o.s)-o.r)/1.0));
          for(const o of c.cw)k=Math.min(k,Math.max(0,(Math.abs(q.s-o.s)-o.w/2-.2)/1.0));
          q.top=.015+(RISE-.015)*k;
        }
        strips.push(smoothEdge(R,[["x","z"]]));
        // 빗물받이는 측구 안에 20m 남짓마다
        for(let s=first+6+rr()*9;s<last-3;s+=18+rr()*8)if(!grate(R[0].x+(R[R.length-1].x-R[0].x)*(s-first)/(last-first),R[0].z+(R[R.length-1].z-R[0].z)*(s-first)/(last-first)))decals.push({c,s,off:side*(at(c,s).a.h-.20),d:1,cell:5,w:.36,l:.72});
      };
      for(let j=0;j<=n;j++){
        const s=s0+(s1-s0)*j/n,p=at(c,s),S=c.S,A=S[p.k],Z=S[Math.min(S.length-1,p.k+1)];
        const f=Z.s>A.s?(s-A.s)/(Z.s-A.s):0,h=A.a.h+(Z.a.h-A.a.h)*f,mit=Math.hypot(p.nx,p.nz)||1;
        const ux=p.nx/mit*side,uz=p.nz/mit*side,x=p.x+p.nx*side*h,z=p.z+p.nz*side*h;
        let gap=median(p,x,z,ux,uz,c);
        if(p.a.id===engineeringBridge||gap&&through(c,s,x+ux*gap/2,z+uz*gap/2)||!free(x,z,ux,uz,p.a.seen,gap)){flush();continue;}
        // The two approaches at 903 share a chain. The opposite-chain search
        // can pick a distant end beyond the junction. Limit only the planted strip.
        if(gap>.7&&(p.a.i===907||p.a.i===911)){
          const other=p.a.i===907?911:907;
          const near=nearestSample(x,z,7,(q,k)=>q===c&&q.S[k].a.i===other);
          if(near)gap=Math.min(gap,near.d-near.a.h);
        }
        run.push({s,x,z,ux,uz,top:RISE,gap:gap>.7?gap:0});
      }
      flush();
    }
  }
  // Cut the kerb and gutter together, after placing the drains. Keep the same
  // random sequence on every other street, and export only the visible strips.
  const entrance=window.RetainingWalls?.atDriveway;
  function emitEdge(pts){
    if(pts.length<2)return;
    edgeStrip(pts);
    storeKerb(pts,1);
  }
  for(const [i,pts] of strips.entries()){
    if(i%12===0)yield;
    const cut=entrance?pts.findIndex(q=>entrance(q.x,q.z)):-1;
    if(cut<0){emitEdge(pts);continue;}
    let end=cut+1;
    while(end<pts.length&&entrance(pts[end].x,pts[end].z))end++;
    if(cut)pts[cut-1].top=.015;
    if(end<pts.length)pts[end].top=.015;
    emitEdge(pts.slice(0,cut));emitEdge(pts.slice(end));
  }
  // 미끄럼 방지 포장(누런 판). 2026-01-01 항공사진에서 확인한 순환도로 횡단보도와 방지턱 앞 자리. [x, z, 폭, 길이], 폭 0 은 차도 전체
  for(const [x,z,width,length] of [[609.7,-149.4,7.5,6],[600,-125.4,0,5],[-219.8,-353.5,8,4.5],
    [-212.6,-331.8,0,4.2],[367.7,-397.9,0,4.4],[371.3,-388.3,0,4.5]]){
    const near=nearestSample(x,z,14,(c,k)=>c.S[k].a.major);
    if(!near)continue;
    const h=near.a.h-.32;
    let lo=-h,hi=h;
    if(width){
      const mid=Math.max(-h+width/2,Math.min(h-width/2,near.side*near.d));
      lo=Math.max(-h,mid-width/2);hi=Math.min(h,mid+width/2);
    }
    if(near.s<length||near.s>near.c.len-length)continue;
    strip(near.c,near.s-length/2,near.s+length/2,lo,hi,[2.30,1.95,1.42],ASP,LIFT+.009);
  }
}

// 아틀라스 1024×512, 4×2 칸: 0 ◇ 1 천천히 2 30 3 직진 화살표 4 맨홀 5 빗물받이 6 균열 7 버스
const AT=document.createElement("canvas");AT.translate=false;
AT.width=T.__mobGuarded?512:1024;AT.height=AT.width/2;
{
  const g=AT.getContext("2d");
  if(AT.width!==1024)g.scale(AT.width/1024,AT.height/512);
  g.clearRect(0,0,1024,512);const W="#eeeeea";
  const cell=(i,f)=>{g.save();g.translate((i%4)*256+128,Math.floor(i/4)*256+128);f();g.restore();};
  cell(0,()=>{g.strokeStyle=W;g.lineWidth=14;g.beginPath();g.moveTo(0,-112);g.lineTo(62,0);g.lineTo(0,112);g.lineTo(-62,0);g.closePath();g.stroke();});
  cell(1,()=>{g.fillStyle=W;g.font="bold 72px 'IBM Plex Sans KR','Noto Sans KR',sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("천천히",0,0);});
  cell(2,()=>{g.lineWidth=14;g.strokeStyle="#d8352a";g.beginPath();g.arc(0,0,100,0,Math.PI*2);g.stroke();g.fillStyle=W;g.font="bold 104px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("30",0,8);});
  cell(3,()=>{g.fillStyle=W;g.beginPath();g.moveTo(-14,120);g.lineTo(14,120);g.lineTo(14,-50);g.lineTo(42,-50);g.lineTo(0,-124);g.lineTo(-42,-50);g.lineTo(-14,-50);g.closePath();g.fill();});
  cell(4,()=>{const gr=g.createRadialGradient(0,0,20,0,0,118);gr.addColorStop(0,"#5a5853");gr.addColorStop(1,"#3a3936");g.fillStyle=gr;g.beginPath();g.arc(0,0,118,0,Math.PI*2);g.fill();g.strokeStyle="#77746c";g.lineWidth=10;g.stroke();
    g.strokeStyle="#2c2b29";g.lineWidth=5;for(let r=30;r<110;r+=22){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}for(let a=0;a<8;a++){g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a*0.785)*110,Math.sin(a*0.785)*110);g.stroke();}});
  cell(5,()=>{g.fillStyle="#4b4a46";g.fillRect(-60,-120,120,240);g.strokeStyle="#8b8880";g.lineWidth=8;g.strokeRect(-60,-120,120,240);g.fillStyle="#1d1c1a";for(let y=-104;y<104;y+=22)g.fillRect(-46,y,92,12);});
  cell(6,()=>{
    // A branch can reach the speed limit in the tile above. Leave a filtering margin.
    g.beginPath();g.rect(-126,-126,252,252);g.clip();
    g.strokeStyle="rgba(22,22,22,1)";g.lineCap="round";let s3=11;const r3=()=>{s3=(s3*16807)%2147483647;return s3/2147483647;};
    const br=(x,y,a,len,w,dep)=>{
      g.lineWidth=w;g.beginPath();g.moveTo(x,y);
      for(let k=0;k<6;k++){
        a+=(r3()-0.5)*0.9;x+=Math.cos(a)*len/6;y+=Math.sin(a)*len/6;g.lineTo(x,y);
        if(dep<2&&r3()<0.25){
          g.stroke();
          br(x,y,a+(r3()<0.5?1:-1)*(0.6+r3()*0.6),len*0.45,Math.max(2,w-2),dep+1);
          // beginPath in the branch replaced the parent path. Resume at the fork.
          g.lineWidth=w;g.beginPath();g.moveTo(x,y);
        }
      }
      g.stroke();
    };
    br(-110,-30,0.1,230,6,0);br(-40,60,-0.9,120,4,1);br(20,-90,1.7,140,4,1);});
  cell(7,()=>{g.fillStyle="#f0c23a";g.font="bold 104px 'IBM Plex Sans KR','Noto Sans KR',sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("버스",0,0);});}
const cellUV=i=>{const c=i%4,r=Math.floor(i/4);return [c/4,(c+1)/4,1-(r+1)/2,1-r/2];};
for(const dc of decals){yield;const p=at(dc.c,dc.s);let tx=p.tx*dc.d,tz=p.tz*dc.d;if(dc.rot){const cs=Math.cos(dc.rot),sn=Math.sin(dc.rot);[tx,tz]=[tx*cs-tz*sn,tx*sn+tz*cs];}const cx=p.x+p.nx*dc.off,cz=p.z+p.nz*dc.off;
  if(dc.cell>=4&&(ras(cx,cz)&(4|8)))continue;// 인도, 횡단보도 위엔 안 그림
  // 운전자 쪽에서 읽히게: 위(v=1)가 진행 방향. 오른쪽 = 진행방향 오른쪽
  const rx=-tz,rz=tx,[u0,u1,v0,v1]=cellUV(dc.cell);const pt=(fr,fu)=>{const x=cx+rx*fr*dc.w/2+tx*fu*dc.l/2,z=cz+rz*fr*dc.w/2+tz*fu*dc.l/2;return [x,gH(x,z)+MLIFT+0.004,z];};
  const v=[[-1,-1,u0,v0],[1,-1,u1,v0],[1,1,u1,v1],[-1,1,u0,v1]].map(([a,b,uu,vv])=>{const q=pt(a,b);return DEC.v(q[0],q[1],q[2],0,1,0,uu,vv,1,1,1);});DEC.quad(v[0],v[1],v[2],v[3],UP);nDec++;}
decals.length=0;

/* ── 8. 보행 신호등, 가로수 ── */
const SIG=[];
for(const o of CW){if(!o.sig)continue;const nl=Math.hypot(o.tx,o.tz)||1,nx=-o.tz/nl,nz=o.tx/nl;for(const sd of [1,-1]){const d=o.h+0.55;const [x,z]=across(o,d*sd,(o.w/2+0.4)*sd);if(B(x,z))continue;SIG.push({x,z,fx:-nx*sd,fz:-nz*sd});}}
function box(Bd,x,y,z,sx,sy,sz,ry,col){const c=Math.cos(ry),s=Math.sin(ry);const P=(a,b,cc)=>[x+a*c+cc*s,y+b,z-a*s+cc*c];
  const F=[[[0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[0,0,-1],[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[1,0,0],[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,0,0],[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],[[0,1,0],[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]];
  for(const f of F){const n=f[0];const nn=[n[0]*c+n[2]*s,n[1],-n[0]*s+n[2]*c];const vs=f.slice(1).map(q=>{const p=P(q[0]*sx/2,q[1]*sy/2,q[2]*sz/2);return Bd.v(p[0],p[1],p[2],nn[0],nn[1],nn[2],0,0,...col);});Bd.quad(vs[0],vs[1],vs[2],vs[3],nn);}}
const LR=new Bld(),LG=new Bld();
for(const sg of SIG){yield;const y=gH(sg.x,sg.z)+LIFT+CURB,ry=Math.atan2(sg.fx,sg.fz);box(POLE,sg.x,y+1.5,sg.z,0.12,3.0,0.12,ry,[0.42,0.44,0.45]);box(POLE,sg.x+sg.fx*0.12,y+2.45,sg.z+sg.fz*0.12,0.34,0.8,0.18,ry,[0.16,0.17,0.18]);
  box(LR,sg.x+sg.fx*0.22,y+2.64,sg.z+sg.fz*0.22,0.24,0.28,0.02,ry,[1,1,1]);box(LG,sg.x+sg.fx*0.22,y+2.27,sg.z+sg.fz*0.22,0.24,0.28,0.02,ry,[1,1,1]);}
// Shared chunk batches keep the G6 payment island with the adjacent asphalt.
if(window.EngineeringRoads){
  const gate=nearestSample(94.55,908.9,4,(c,k)=>c.S[k].a.i===221);
  if(gate){
    const q=at(gate.c,gate.s),flip=q.tz<0?-1:1,ux=q.tx*flip,uz=q.tz*flip,ry=Math.atan2(ux,uz);
    EngineeringRoads.gateFixtures((along,across,y,width,height,length,color)=>{
      const x=q.x+ux*along+uz*across,z=q.z+uz*along-ux*across;
      box(POLE,x,gH(x,z)+LIFT+y,z,width,height,length,ry,color);
    });
  }
  // Reflector posts stand just inside the north curb; the marked crossing stays clear.
  for(let x=-61;x<=88;x+=4.8){
    const n=nearestSample(x,x<30?898:897.8+(x-25)*.31,14,(c,k)=>c.S[k].a.i===284);
    if(!n||cwNear(n.c,n.s,4.2))continue;
    const q=at(n.c,n.s),o=-Math.sign(q.nz)*(q.a.h-.18),bx=q.x+q.nx*o,bz=q.z+q.nz*o,y=gH(bx,bz)+LIFT;
    box(POLE,bx,y+.29,bz,.086,.58,.086,0,[.71,.17,.046]);
    for(const h of [.34,.47])box(POLE,bx,y+h,bz,.09,.055,.09,0,[.87,.85,.74]);
  }
}
// Steel railings on both edges of the engineering bridge over the tennis courts.
const railColor=[.49,.51,.5];
let railMeters=0;
for(const c of CH){
  if(!c.S.some(q=>q.a.id===engineeringBridge))continue;
  yield;
  const bridgePoints=c.S.filter(q=>q.a.id===engineeringBridge);
  const pad=window.SportsPads?.pads.find(p=>p.id==="etA");
  if(pad?.level!=null){
    const attr=bridgePoints[0].a;
    API.tennisBridge=SportsPads.bridgePassage(attr.h+(attr.sw?attr.ws-.15:.2),pad.level-(G.BASE??40),gH);
  }
  for(const q of [bridgePoints[0],bridgePoints[bridgePoints.length-1]]){
    if(q.s<.15||q.s>c.len-.15)continue;
    strip(c,q.s-.065,q.s+.065,-q.a.h+.2,q.a.h-.2,[.13,.14,.15]);
  }
  for(const side of [-1,1]){let previous=null,post=0;
  for(let s=0;s<=c.len;s+=.28){
    const q=at(c,s);
    if(q.a.id!==engineeringBridge){previous=null;continue;}
    const off=side*(q.a.h+(q.a.sw?q.a.ws-.15:.2)),x=q.x+q.nx*off,z=q.z+q.nz*off,y=gH(q.x,q.z)+LIFT+CURB;
    const yaw=Math.atan2(q.tx,q.tz),main=post++%7===0;
    box(POLE,x,y+.50,z,main ? .07 : .032,1.0,main ? .07 : .032,yaw,railColor);
    const row=[];
    for(const h of [.16,1.02]){
      const section=[];
      for(const [w,v] of [[-.035,-.025],[.035,-.025],[.035,.025],[-.035,.025]])
        section.push(POLE.v(x+q.nx*w,y+h+v,z+q.nz*w,0,1,0,0,0,...railColor));
      row.push(section);
    }
    if(previous){
      for(let level=0;level<2;level++)for(let edge=0;edge<4;edge++){
        const next=(edge+1)%4,normal=edge===0?[0,-1,0]:edge===2?UP:[q.nx*(edge===1?1:-1),0,q.nz*(edge===1?1:-1)];
        POLE.quad(previous[level][edge],previous[level][next],row[level][next],row[level][edge],normal);
      }
      railMeters+=.28;
    }previous=row;
  }}
}
// 가로수 자리: 학교 안 주요 도로 인도, 연석에서 0.9m, 10m 간격
const TREES_=[];
for(const R of RUNS){if(!R.pts[0].major)continue;yield;const c=R.c;const camp=R.pts[0]&&at(c,R.pts[0].s).a.camp;if(!camp&&MOBILE)continue;let last=-1e9;
  for(const q of R.pts){if(q.ws<2.3||q.s-last<10||at(c,q.s).a.parkingWidth)continue;if(cwNear(c,q.s,4)||q.s-R.pts[0].s<5||R.pts[R.pts.length-1].s-q.s<5)continue;const d=q.h+treeOffset;const x=q.x+q.ux*d*q.mit,z=q.z+q.uz*d*q.mit;if(B(x,z)||G.buildingAt&&G.buildingAt(x,z,2.2))continue;
    const width=cutWalks.get(q),y=width!=null&&width<treeOffset?gH(x,z):gH(x,z)+LIFT+CURB;
    TREES_.push({x,z,y,ux:q.ux,uz:q.uz,narrow:width!=null});last=q.s;}}
for(let i=TREES_.length-1;i>=0;i--)if((ras(TREES_[i].x,TREES_[i].z)&32)||window.EastRoadDetails?.contains(TREES_[i].x,TREES_[i].z))TREES_.splice(i,1);
const MAXT=LOW?350:900;if(TREES_.length>MAXT){const k=TREES_.length/MAXT;const keep=[];for(let i=0;i<TREES_.length;i+=k)keep.push(TREES_[Math.floor(i)]);TREES_.length=0;TREES_.push(...keep);}
// 잔디광장 아래 회랑 자리에는 가로수가 없다(카카오 로드뷰 2026-08).
if(window.CommonsPad)for(let i=TREES_.length-1;i>=0;i--)if(CommonsPad.covers(TREES_[i].x,TREES_[i].z))TREES_.splice(i,1);
// Keep the photographed gate plaza approach clear of the generic sidewalk trees and pits.
if(window.GatePlaza?.onCurbApron)for(let i=TREES_.length-1;i>=0;i--){
  if(GatePlaza.onCurbApron(TREES_[i].x,TREES_[i].z))TREES_.splice(i,1);
}
// A mature planted verge follows the north walk and the south parking shoulder.
if(window.EngineeringRoads){
  for(const x of [-61,-49,-31,-12,4,18,32,45,57,70,82]){
    const n=nearestSample(x,x<30?898:897.8+(x-25)*.31,14,(c,k)=>c.S[k].a.i===284);
    if(!n)continue;
    const p=at(n.c,n.s),south=Math.sign(p.nz);
    for(const [d,scale] of [[-8.9,1.38],[7.4,1.49]]){
      const xx=p.x+p.nx*south*d,zz=p.z+p.nz*south*d;
      if((ras(xx,zz)&45)||B(xx,zz)||G.buildingAt?.(xx,zz,1))continue;
      TREES_.push({x:xx,z:zz,y:gH(xx,zz),ux:1,uz:0,scale,cherry:d<0});
    }
  }
}
// The marked bays on the east side of 47 extend the full length of the building.
// Both 2025 and 2026 street surveys show an unobstructed walk to the front doors.
for(let i=TREES_.length-1;i>=0;i--){const {x,z}=TREES_[i];if(x>=-71&&x<-61&&z>=1002&&z<=1026)TREES_.splice(i,1);}
// One generated street tree stood in the paved walk to the 311 doors. In
// both east panoramas the tree bed starts to the north of that entrance.
for(let i=TREES_.length-1;i>=0;i--){
  const {x,z}=TREES_[i];
  if(Math.hypot(x-81.54,z-1447.79)<1.5||(x>92&&x<106&&Math.abs(z-1384)<8.8))TREES_.splice(i,1);
}
for(const [x,z,scale] of [[75.4,1437.0,.84],[77.3,1431.1,1.07],[73.7,1425.2,1.14],[71.8,1419.6,1.08]]){
  TREES_.push({x,z,y:gH(x,z),ux:1,uz:0,scale});
}
// The east sidewalk at 301 has a tree just north of the tactile landing
// and taller planted crowns behind it. Keep the paved entrance south of 1375 clear.
for(const [x,z,scale] of [[95.2,1334.5,1.25],[98.8,1328.3,1.65],[100.4,1338.0,1.72],
  [99.4,1347.0,1.57],[100.7,1357.1,1.62],[98.4,1367.3,1.44]]){
  TREES_.push({x,z,y:gH(x,z),ux:1,uz:0,scale});
}
// Planted edge behind 220's south parking row, visible in both street surveys.
for(const [x,z,scale] of [[229,-180.4,1.75],[237.3,-179.5,1.42],[245.5,-175.7,1.40],
  [254.4,-170.8,1.79],[223.7,-162.1,1.85],[240.9,-182.1,.76],[248.4,-176.8,.83],[251.1,-175.2,.82]]){
  TREES_.push({x,z,y:gH(x,z),ux:.88,uz:.48,scale});
}
// Filter before making the pits. Keep the order used for seasonal colours.
function clearTreeBase(x,z){
  const n=nearestSample(x,z,14);
  return !n||n.d>=n.a.h+.35;
}
{
  let kept=0;
  for(const t of TREES_)if(clearTreeBase(t.x,t.z))TREES_[kept++]=t;
  TREES_.length=kept;
}
// Follow the bank at all eight vertices of each tree bed.
let bedCount=0;
const bedsBegin=CRB.i.length;
function treeCorner(t,a,b,lift,r,g,blue){
  const x=t.x+t.ux*a-t.uz*b,z=t.z+t.uz*a+t.ux*b;
  return CRB.v(x,gH(x,z)+lift,z,0,1,0,0,0,r,g,blue);
}
function treeBed(t,w,lift,r,g,b){
  CRB.quad(treeCorner(t,-w,-w,lift,r,g,b),treeCorner(t,w,-w,lift,r,g,b),
    treeCorner(t,w,w,lift,r,g,b),treeCorner(t,-w,w,lift,r,g,b),UP);
}
for(const t of TREES_){
  if(t.narrow)continue;
  if(bedCount++%32===0)yield;
  const rise=t.y-gH(t.x,t.z);
  treeBed(t,treePitHalf,rise+.006,.3,.27,.24);
  treeBed(t,.45,rise+.01,.2,.17,.13);
}

// A paved face spanning a fold in the DEM can bridge a hollow or cut through
// a crest. Keep faces on a single grade intact. Cut the others along the same
// x, z and diagonal edges as the terrain, preserving surface offsets and UVs.
function* fitPavement(mesh,count=mesh.i.length,height=gH,tolerance=.024,start=0,resume=mesh.i.length){
  if(!GP)return;
  // Parking and paint append a small tail to an already fitted mesh.
  // Isolate just that input and keep emitting into the original prefix.
  const input=start?mesh.i.splice(start):mesh.i,indices=start?mesh.i:[];
  count-=start;resume-=start;
  const P=mesh.p,ground=[],streams=vertexArrays(mesh);
  // Per upper endpoint, link cuts in insertion order. Zero ends a chain.
  const heads=[],cuts=[],fans=new Map();
  let cutCount=0;
  // The height field stays fixed during each batch. Quantization chooses
  // a cache slot only. Even opposite sides of a tiny seam must never alias.
  const xs=new Float64Array(512).fill(NaN),zs=new Float64Array(512),ys=new Float64Array(512);
  function sampleHeight(x,z){
    const slot=((x*4271|0)*67^(z*4339|0)*131)&511;
    if(xs[slot]===x&&zs[slot]===z)return ys[slot];
    const y=height(x,z);
    xs[slot]=x;zs[slot]=z;ys[slot]=y;
    return y;
  }
  const base=i=>ground[i]??(ground[i]=sampleHeight(P[i*3],P[i*3+2]));
  function divide(a,b,t){
    if(a>b)return divide(b,a,1-t);
    let link=heads[b>>>9]??=new Uint32Array(512),slot=b&511;
    for(let n=0;link[slot];n++){
      const id=link[slot],p=cuts[id>>>9],k=id&511;
      if(p.ids[3*k]===a&&Math.abs(p.t[k]-t)<1e-7)return p.ids[3*k+1];
      if(n===11){ // Bound the search at high-degree vertices.
        const key=a+":"+b;
        link=fans.get(key);
        if(!link)fans.set(key,link=[0]);
        slot=0;
      }else{link=p.ids;slot=3*k+2;}
    }
    const i=P.length/3;
    for(const [arr,n] of streams)
      for(let j=0;j<n;j++)arr.push(arr[a*n+j]+t*(arr[b*n+j]-arr[a*n+j]));
    P[3*i+1]+=base(i)-(base(a)+(base(b)-base(a))*t);
    const id=++cutCount,k=id&511,p=cuts[id>>>9]??={ids:new Uint32Array(1536),t:new Float64Array(512)};
    p.ids[3*k]=a;p.ids[3*k+1]=i;p.t[k]=t;link[slot]=id;
    return i;
  }
  const cellX=(X1-X0)/GP.widthSegments,cellZ=(Z1-Z0)/GP.heightSegments;
  // Pavement must use the subdivision of the mesh actually visible in each
  // DEM cell. Sports courts, stream banks and garage ramps replace road grades.
  const nx=GP.widthSegments,nz=GP.heightSegments;
  const surfaces=[
    [researchGarage,"research-parking-ramp-ground"],[garage917,"917-parking-ground"],
    [courts,gm.children.find(o=>o.name.startsWith("courts-")&&o.name.endsWith("-terrain"))?.name],
    [stadium,"stadium-terrain"],[falls,"engineering-falls-ground"],[pond,"jahayeon-ground"],
    [formerPool,"former-pool-ground"]
  ].flatMap(([site,name])=>{
    const geometry=name&&gm.getObjectByName(name)?.geometry.parameters;
    return geometry&&site?.ownsCell?[[site,Math.round(cellX*geometry.widthSegments/geometry.width)]]:[];
  });
  const cellScales=fitPavement.cellScales??=new Uint8Array(nx*nz);
  const sides=new Map();
  function sideVertex(i,cx,cz){
    const x=P[i*3],z=P[i*3+2],u=(x-X0)/cellX,v=(z-Z0)/cellZ;
    const dx=Math.abs(u-Math.round(u))<1e-7?Math.sign(cx-x):0;
    const dz=Math.abs(v-Math.round(v))<1e-7?Math.sign(cz-z):0;
    if(!dx&&!dz)return i;
    const key=i*9+(dx+1)*3+dz+1,cached=sides.get(key);
    if(cached!==undefined)return cached;
    // Independent terrain meshes can have different edge elevations. Query
    // the owning side of the seam, keeping each face's original pavement lift.
    const delta=sampleHeight(x+dx*1e-5,z+dz*1e-5)-base(i);
    if(Math.abs(delta)<.0001){sides.set(key,i);return i;}
    const copy=P.length/3;
    for(const [arr,n] of streams)
      for(let j=0;j<n;j++)arr.push(arr[i*n+j]);
    P[3*copy+1]+=delta;sides.set(key,copy);return copy;
  }
  function cellScale(i,j){
    const k=i+j*nx;
    if(cellScales[k])return cellScales[k];
    let n=surfaces.find(([site])=>site.ownsCell(i,j))?.[1];
    if(!n){
      if(sections?.tiles[k]?.changed)n=sections.sub;
      else if(terrace&&i>=terrace.i0&&i<terrace.i1&&j>=terrace.j0&&j<terrace.j1)n=terrace.sub;
      else if(practice?.ownsCell?.(i,j))n=12;
      else n=PCELL?.[k]?PN:1;
    }
    return cellScales[k]=n;
  }
  function commonScale(a,b){
    if(a%b===0)return a;
    let p=a,q=b;while(q){const r=p%q;p=q;q=r;}
    return a/p*b;
  }
  // These helpers and the three starting indices belong to this builder.
  // A face finishes synchronously before the generator can start the next.
  let cw,ch,seam;
  const face=[0,0,0];
  const u=i=>(P[i*3]-X0)/cw,v=i=>(P[i*3+2]-Z0)/ch,diagonal=i=>u(i)+v(i);
  const axes=[u,v,diagonal];
  function edge(x,z,dx,dz,fromY,dy,u,v,du,dv,epsilon){
    for(let axis=0;axis<3;axis++){
      const from=axis===0?u:axis===1?v:u+v,delta=axis===0?du:axis===1?dv:du+dv;
      const end=from+delta,max=Math.max(from,end)-1e-7;
      for(let line=Math.ceil(Math.min(from,end)+1e-7);line<max;line++){
        const t=(line-from)/delta;
        if(Math.abs(sampleHeight(x+t*dx,z+t*dz)-fromY-t*dy)>epsilon)return false;
      }
    }
    return true;
  }
  // Each terrain triangle is planar. The maximum height error of a candidate
  // face occurs at a terrain vertex inside it or where its edges cross a
  // grid line. Only split the part of the pavement that actually bends.
  function fits(a,b,c,epsilon){
    const ax=P[a*3],az=P[a*3+2],bx=P[b*3],bz=P[b*3+2],cx=P[c*3],cz=P[c*3+2];
    const au=(ax-X0)/cw,av=(az-Z0)/ch,bu=(bx-X0)/cw,bv=(bz-Z0)/ch,cu=(cx-X0)/cw,cv=(cz-Z0)/ch;
    const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
    const ah=base(a),bh=base(b),chh=base(c);
    if(seam&&Math.abs(sampleHeight((ax+bx+cx)/3,(az+bz+cz)/3)-(ah+bh+chh)/3)>epsilon)return false;
    if(Math.abs(det)>1e-7){
      const u1=Math.floor(Math.max(au,bu,cu)),v1=Math.floor(Math.max(av,bv,cv)),u0=Math.ceil(Math.min(au,bu,cu));
      for(let j=Math.ceil(Math.min(av,bv,cv));j<=v1;j++)for(let i=u0;i<=u1;i++){
        const x=X0+i*cw,z=Z0+j*ch,wb=((x-ax)*(cz-az)-(z-az)*(cx-ax))/det;
        const wc=((bx-ax)*(z-az)-(bz-az)*(x-ax))/det,wa=1-wb-wc;
        if(wa>0&&wb>0&&wc>0&&Math.abs(sampleHeight(x,z)-wa*ah-wb*bh-wc*chh)>epsilon)return false;
      }
    }
    return edge(ax,az,bx-ax,bz-az,ah,bh-ah,au,av,bu-au,bv-av,epsilon)&&
      edge(bx,bz,cx-bx,cz-bz,bh,chh-bh,bu,bv,cu-bu,cv-bv,epsilon)&&
      edge(cx,cz,ax-cx,az-cz,chh,ah-chh,cu,cv,au-cu,av-cv,epsilon);
  }
  // Both children remain live during recursion. Reuse their slots only
  // when the preceding branch at the same depth has finished.
  const pool=[];
  function refine(poly,check,depth=0){
    if(check){
      let flat=true;
      for(let j=1;j+1<poly.length;j++)if(!fits(poly[0],poly[j],poly[j+1],Math.min(.009,tolerance))){flat=false;break;}
      if(flat){emit(poly);return;}
    }
    let best=0,cut=0,coord;
    for(const axis of axes){
      let lo=Infinity,hi=-Infinity;
      for(const i of poly){const x=axis(i);lo=Math.min(x,lo);hi=Math.max(x,hi);}
      const first=Math.ceil(lo+1e-7),last=Math.floor(hi-1e-7),lines=last-first+1;
      if(lines>best){best=lines;coord=axis;cut=Math.floor((first+last)/2);}
    }
    if(!best){emit(poly);return;}
    const left=pool[depth]??=[];
    const right=pool[depth+1]??=[];
    let l=0,r=0;
    let previous=poly[poly.length-1],d=coord(previous)-cut;
    for(const i of poly){
      const e=coord(i)-cut;
      if((d>1e-7&&e< -1e-7)||(d< -1e-7&&e>1e-7)){
        const q=divide(previous,i,d/(d-e));left[l++]=q;right[r++]=q;
      }
      if(e<=1e-7)left[l++]=i;
      if(e>=-1e-7)right[r++]=i;
      previous=i;d=e;
    }
    left.length=l;right.length=r;
    if(l>=3)refine(left,true,depth+2);
    if(r>=3)refine(right,true,depth+2);
  }
  function emit(poly){
    for(let j=1;j+1<poly.length;j++){
      const a=poly[0],b=poly[j],c=poly[j+1];
      if(!seam){indices.push(a,b,c);continue;}
      const x=(P[a*3]+P[b*3]+P[c*3])/3,z=(P[a*3+2]+P[b*3+2]+P[c*3+2])/3;
      indices.push(sideVertex(a,x,z),sideVertex(b,x,z),sideVertex(c,x,z));
    }
  }
  for(let k=0;k<input.length;k+=3){
    // The same curb stream also contains walls and upright fixtures.
    // Copy that gap in place before resuming on the ground-level tree beds.
    if(k===count){
      for(;k<resume;k+=3){
        if((k-count)%24576===0)yield;
        indices.push(input[k],input[k+1],input[k+2]);
      }
      if(k===input.length)break;
    }
    if(k%24===0)yield;
    const a=input[k],b=input[k+1],c=input[k+2];
    const xmin=Math.min(P[a*3],P[b*3],P[c*3]),xmax=Math.max(P[a*3],P[b*3],P[c*3]);
    const zmin=Math.min(P[a*3+2],P[b*3+2],P[c*3+2]),zmax=Math.max(P[a*3+2],P[b*3+2],P[c*3+2]);
    if(xmax<X0||xmin>X1||zmax<Z0||zmin>Z1){indices.push(a,b,c);continue;}
    let scale=1;
    const i1=Math.min(nx-1,Math.floor((xmax-X0)/cellX)),j1=Math.min(nz-1,Math.floor((zmax-Z0)/cellZ));
    for(let j=Math.max(0,Math.floor((zmin-Z0)/cellZ));j<=j1;j++)
      for(let i=Math.max(0,Math.floor((xmin-X0)/cellX));i<=i1;i++)scale=commonScale(scale,cellScale(i,j));
    cw=cellX/scale;ch=cellZ/scale;
    seam=Math.ceil((xmin-X0)/cellX-1e-7)<=(xmax-X0)/cellX+1e-7||
      Math.ceil((zmin-Z0)/cellZ-1e-7)<=(zmax-Z0)/cellZ+1e-7;
    face[0]=a;face[1]=b;face[2]=c;
    if(fits(a,b,c,tolerance))emit(face);
    else refine(face,false);
  }
  mesh.i=indices;
}

// Road widths and corner radii are estimates. Cut the surface at surveyed
// walls, keeping mapped drive-throughs such as 302's ground-floor car park.
function* trimAtBuildings(meshes){
  const through=new Map();
  for(const road of D.r){
    if(road.tu||!CAR.test(road.t))continue;
    const path=road.displayPath||road.p;
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[x1,z1]=path[i],len=Math.hypot(x1-x,z1-z),n=Math.ceil(len/2);
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,px=x+(x1-x)*t,pz=z+(z1-z)*t,b=G.buildingAt(px,pz);
        // Some OSM service ways share vertices and an edge with a facade.
        // Only a centreline inside the building can identify a passage.
        if(b&&[[.4,0],[-.4,0],[0,.4],[0,-.4]].every(([dx,dz])=>G.buildingAt(px+dx,pz+dz)===b))
          through.set(b,(through.get(b)||0)+len/n);
      }
    }
  }
  const cell=20,bins=new Map(),key=(i,j)=>i+8192*j;
  for(const b of G.B){
    yield;
    if(!b.p||b.collapsed||b.walkThrough||through.get(b)>4)continue;
    const p=b.p.map(([x,z])=>new T.Vector2(x,z));
    for(const face of T.ShapeUtils.triangulateShape(p,[])){
      const pts=face.map(i=>p[i]),xs=pts.map(v=>v.x),zs=pts.map(v=>v.y);
      const xmin=Math.min(...xs),xmax=Math.max(...xs),zmin=Math.min(...zs),zmax=Math.max(...zs);
      const t={pts,xmin,xmax,zmin,zmax,last:0};
      for(let i=Math.floor(xmin/cell);i<=Math.floor(xmax/cell);i++)for(let j=Math.floor(zmin/cell);j<=Math.floor(zmax/cell);j++){
        const k=key(i,j);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(t);
      }
    }
    const [x0,z0,x1,z1]=b.bb;
    for(let j=Math.max(0,Math.floor(z0-Z0));j<Math.min(RH_,Math.ceil(z1-Z0));j++)
      for(let i=Math.max(0,Math.floor(x0-X0));i<Math.min(RW_,Math.ceil(x1-X0));i++){
        if(RAS.cell(i,j)&&G.buildingAt(X0+i+.5,Z0+j+.5)===b)RAS.stamp(i,j,0);
      }
  }
  // The same wall triangle can occur in several bins. Tags continue
  // across meshes and belong only to this local building index.
  let face=0;
  for(const mesh of meshes){
    const P=mesh.p,src=mesh.i,insert=[],cuts=[],streams=vertexArrays(mesh);
    let kept=0;
    const cutVertex=(a,b,t)=>{
      const out=P.length/3;
      for(const [arr,n] of streams)for(let j=0;j<n;j++)arr.push(arr[n*a+j]+(arr[n*b+j]-arr[n*a+j])*t);
      return out;
    };
    for(let k=0;k<src.length;k+=3){
      if(k%768===0)yield;
      const a=src[k],b=src[k+1],c=src[k+2],xmin=Math.min(P[3*a],P[3*b],P[3*c]),xmax=Math.max(P[3*a],P[3*b],P[3*c]),
        zmin=Math.min(P[3*a+2],P[3*b+2],P[3*c+2]),zmax=Math.max(P[3*a+2],P[3*b+2],P[3*c+2]);
      let pieces=null;face++;
      for(let i=Math.floor(xmin/cell);i<=Math.floor(xmax/cell);i++)for(let j=Math.floor(zmin/cell);j<=Math.floor(zmax/cell);j++){
        const bin=bins.get(key(i,j));
        if(!bin)continue;
        for(const t of bin){
          if(t.last===face||t.xmax<xmin||t.xmin>xmax||t.zmax<zmin||t.zmin>zmax)continue;
          t.last=face;
          if(!pieces)pieces=[[a,b,c]];
          pieces=pieces.flatMap(p=>subtractFootprint(P,p,t.pts,cutVertex));
        }
      }
      // Compact intact faces as we go. Only the clipped pieces need
      // separate storage, even when a cut produces several triangles.
      const one=pieces?.length===1&&pieces[0];
      if(!pieces||one&&one.length===3&&one[0]===a&&one[1]===b&&one[2]===c){
        if(kept!==k){src[kept]=a;src[kept+1]=b;src[kept+2]=c;}
        kept+=3;
        continue;
      }
      const start=insert.length;
      for(const poly of pieces)for(let j=1;j+1<poly.length;j++)insert.push(poly[0],poly[j],poly[j+1]);
      if(insert.length!==start)cuts.push(kept,start);
    }
    // Open the gaps backwards so an earlier move cannot overwrite a
    // later face. Limit both large untouched runs and small insertions.
    let end=insert.length,work=0;
    src.length=kept+end;
    for(let j=cuts.length-2;j>=0;j-=2){
      const at=cuts[j],start=cuts[j+1];
      while(kept>at){
        const from=Math.max(at,kept-8192);
        src.copyWithin(from+end,from,kept);
        work+=kept-from;kept=from;
        if(work>=8192){work=0;yield;}
      }
      while(end>start){
        end--;src[kept+end]=insert[end];
        if(++work>=8192){work=0;yield;}
      }
    }
  }
}
const fitStart=clock();
for(const mesh of [ASP,BRICK,SWK,MRK,DEC])yield* fitPavement(mesh);
yield* fitPavement(CRB,sidewalkCurbIndices,gH,.024,0,bedsBegin);
yield* fitPavement(EDGE);
edgeTriangles=EDGE.i.length/3;
const pavementFitMs=Math.round(clock()-fitStart);
yield* trimAtBuildings([ASP,BRICK,SWK,CRB,EDGE,MRK,DEC]);

const apronStart=ASP.i.length,paintStart=MRK.i.length;
// Decorative aprons use the finished grade around each entrance.
// The observatory service turnaround starts at the curb and meets the stair.
// Use the same fitted asphalt as the approach so the two surfaces share grade.
drawParking({t:"parking",rowEdge:-1,p:[[255.2,876.9],[258.7,874.1],[272.9,884.2],[271.5,892.4],[267.2,892.6],[264.2,888.7]]},true);
drawParking(computerApron,true);
drawParking(computerBays,true);
for(const lot of instrumentLots)drawParking(lot,true,roadSurface);
// Transverse white stripes before 300's underground gate, visible in the west-facing access survey.
for(let stripe=-3;stripe<=3;stripe++){
  const corner=(o,side)=>{
    const u=stripe*.95+side*.22,x=126.3-.378*u+.926*o,z=1216.7+.926*u+.378*o;
    return MRK.v(x,roadSurface(x,z)+.028,z,0,1,0,0,0,...WH);
  };
  MRK.quad(corner(-1.12,-1),corner(1.12,-1),corner(1.12,1),corner(-1.12,1),UP);
}
// Unmarked asphalt around 310's drop-off island, bounded by the canopy,
// northern parking bays and the planted median leading out to the east.
drawParking({t:"parking",rowEdge:-1,p:[
  [9.4,1454],[9.6,1437.2],[34.8,1437.6],[35.3,1474.9],[30.5,1475.1],[30.6,1482],[33,1484],[36,1484],[36,1482],
  [53,1482],[54,1486],[61,1486],[61,1489],[32.4,1489],[30.8,1490.3],
  [30.8,1492.2],[32.5,1493.6],[52.8,1493.6],[53.2,1499.5],[25.6,1501.2],
  [19.2,1501.2],[19.2,1505],[11.7,1505],[11.7,1493],[12.4,1474.2],[8.4,1474.9]
]},true);
// The through aisles at 310 enclose a parallel row and have perpendicular bays
// along both outer edges. All paint follows the finished forecourt elevation.
for(const mark of window.EngineeringRoads?.parkingLines||[]){
  const [a,b]=mark,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),nx=-dz/length*.055,nz=dx/length*.055;
  const steps=Math.ceil(length/1.25);let prev=null;
  for(let j=0;j<=steps;j++){
    const x=a[0]+dx*j/steps,z=a[1]+dz*j/steps;
    const row=[-1,1].map(side=>{
      const px=x+nx*side,pz=z+nz*side;
      return MRK.v(px,Math.max(roadSurface(px,pz),gH(px,pz)+.030)+.022,pz,0,1,0,0,0,...WH);
    });
    if(prev)MRK.quad(prev[0],prev[1],row[1],row[0],UP);
    prev=row;
  }
}
// Parking bays outside the north practice-field gates.
for(const p of [[[268.1,620.3],[292,623.9],[293,617.7],[269,614.1]],
  [[292,623.9],[305.1,630.7],[308.1,625],[295,618.2]]])
  drawParking({t:"parking",rowEdge:0,p},true,roadSurface);
// The north wall has a narrow planting bed behind the parallel parking bays.
// Short curb segments follow the existing grade without a new retaining wall.
{
  const [a,b]=computerBays.p,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const pieces=Math.ceil(length/1.6),angle=-Math.atan2(dz,dx);
  for(let k=0;k<pieces;k++){
    const f=(k+.5)/pieces,x=a[0]+dx*f,z=a[1]+dz*f;
    box(CRB,x,gH(x,z)+.075,z,length/pieces,.15,.16,angle,[.51,.50,.47]);
  }
  for(const [x,z,scale] of [[323.0,660.5,.72],[327,661.1,.30],[334.5,661.4,.57],[337.7,662.1,.28]])
    if(clearTreeBase(x,z))TREES_.push({x,z,y:gH(x,z),ux:1,uz:0,scale});
}


yield* fitPavement(ASP,ASP.i.length,gH,.012,apronStart);
yield* fitPavement(MRK,MRK.i.length,gH,.012,paintStart);

/* ── 바닥 텍스처에 도로 자리 칠하기: 3D 도로가 땅과 맞닿는 가장자리, 틈에서 잔디색 대신 아스팔트, 보도 무늬가 보이게.
   1m 래스터에서 한 칸 깎아(네 이웃이 모두 길일 때만) 칠하므로 3D 도로 밖으로 회색이 삐져나오지 않는다. textures.js 바닥 셰이더가
   이 두 색(#d8d3c6 차도, #eee5cc 보도)을 알아보고 아스팔트, 보도블록 무늬로 바꾼다. ?roadpaint=0 끔 ── */
let painted=0;
try{const map=gm&&gm.material&&gm.material.map,cv=map&&map.image;if(cv&&cv.getContext&&qs.get("roadpaint")!=="0"){const ctx=cv.getContext("2d"),kx=cv.width/(X1-X0),kz=cv.height/(Z1-Z0);
  const W13=(i,j)=>RAS.cell(i,j)&13;
  // 바닥 그림은 1m 칸이라 한 칸만 깎으면 비스듬한 길에서 계단이 번져 가장자리가 톱니로 보인다. 차도는 두 칸 안쪽만 칠한다
  const wide=(i,j)=>W13(i-2,j)&&W13(i+2,j)&&W13(i,j-2)&&W13(i,j+2)&&W13(i-1,j-1)&&W13(i+1,j-1)&&W13(i-1,j+1)&&W13(i+1,j+1);
  const cls=(i,j)=>{
    if(i<1||j<1||i>=RW_-1||j>=RH_-1)return 0;
    const r=RAS.cell(i,j);
    if(!(r&13)||!W13(i-1,j)||!W13(i+1,j)||!W13(i,j-1)||!W13(i,j+1))return 0;
    if((r&4)&&!(r&9))return 2;
    return !EDGES||i>1&&j>1&&i<RW_-2&&j<RH_-2&&wide(i,j)?1:0;
  };
  const COL=["","#d8d3c6","#eee5cc"];
  for(let j=1;j<RH_-1;j++){
    if(j%32===0)yield;
    let i=RAS.next(1,j);
    while(i<RW_-1){
      const c=cls(i,j);
      if(!c){i=RAS.next(i+1,j);continue;}
      let e=i+1;while(e<RW_-1&&cls(e,j)===c)e++;
      ctx.fillStyle=COL[c];ctx.fillRect(i*kx,j*kz,(e-i)*kx+0.6,kz+0.6);painted+=e-i;
      i=RAS.next(e,j);
    }
  }
  map.needsUpdate=true;}}catch(e){console.warn("[ROADS] paint",e);}

/* ── 장면에 붙이기 ── */
const root=new T.Group();root.name="roads";
const roadAnisotropy=Math.max(1,Math.min(8,G.renderer.capabilities.getMaxAnisotropy()));
const ldTex=(src,color=true)=>{
  const t=new T.TextureLoader().load(src);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  if(color)t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=roadAnisotropy;
  return t;
};
const off=(m,f,u)=>{m.polygonOffset=true;m.polygonOffsetFactor=f;m.polygonOffsetUnits=u;return m;};
// 품질 '낮음'은 Lambert(젖으면 어둡게만), 그 밖엔 Standard(젖으면 거칠기↓, 하늘 반사 window.Render.envMap)
const PBR=!LOW;
function mkSurf(color,name,bump){
  const options={color,vertexColors:true,map:ldTex("tex/"+name+(LOW?".jpg":"-1k.webp"))};
  if(!PBR)return off(new T.MeshLambertMaterial(options),-1,-2);
  const surface=new T.MeshStandardMaterial({...options,roughness:.93,metalness:0,envMapIntensity:.15,
    normalMap:ldTex("tex/"+name+"-normal.jpg",false),normalScale:new T.Vector2(bump,bump)});
  return off(surface,-1,-2);
}
const mAsp=mkSurf(PBR?"#d9d9d9":"#c9c9c9","asphalt",.24);
const mSwk=mkSurf(PBR?"#f2ede6":"#e6e1da","paver",.45);
API.plankMaterial=off(new T.MeshLambertMaterial({map:ldTex("terrain/trail-planks.jpg"),color:0xe2cbb0,vertexColors:true}),-1,-2);
API.surfaceMaterials={asphalt:mAsp,paving:mSwk};
// Keep road paint and granite kerbs in their existing batch. Let a little of the
// scanned aggregate show through the paint, with filtered joints along the kerb.
const mMrk=off(new T.MeshLambertMaterial({vertexColors:true,map:mAsp.map}),-2,-6);
mMrk.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`
    float grain = texture2D(map, vMapUv).g;
    diffuseColor.rgb *= mix(0.54, 1.0, smoothstep(0.042, 0.14, grain));
    #if __VERSION__ >= 300
      float px = max(fwidth(vMapUv.x), 0.001);
    #else
      float px = 0.001 / max(gl_FragCoord.w, 0.001);
    #endif
    float edge = abs(fract(vMapUv.x + 0.5) - 0.5);
    float joint = 1.0 - smoothstep(0.004 - px*0.5, 0.004 + px*0.5, edge);
    if (vMapUv.y < 0.0) diffuseColor.rgb *= 1.0 - 0.48 * joint * (1.0 - smoothstep(0.025, 0.12, px));
  `);
};
mMrk.customProgramCacheKey=()=>"gwRoadMrk";
window.RoadWear?.asphalt(mAsp);window.RoadWear?.paving(mSwk);window.RoadWear?.paint(mMrk);
const atTex=new T.CanvasTexture(AT);atTex.colorSpace=T.SRGBColorSpace;atTex.anisotropy=roadAnisotropy;
const mDec=off(new T.MeshLambertMaterial({map:atTex,transparent:true,alphaTest:0.35,depthWrite:false,vertexColors:true}),-2,-8);
const mPole=new T.MeshLambertMaterial({vertexColors:true});
// The island in front of the east doors is a clipped hedge inside a low stone
// kerb. Fit the two rounded ends between the mapped drop-off lanes.
{
  const cx=20,cz=1485.5,radius=1.96,straight=6.1;
  const ring=[];
  for(const side of [1,-1]){
    for(let i=0;i<=10;i++){
      const a=i*Math.PI/10;
      ring.push([Math.cos(a)*side,Math.sin(a)*side,straight*side]);
    }
    // Sample each straight kerb against the slope.
    for(let i=1;i<5;i++)ring.push([-side,0,straight*side*(1-2*i/5)]);
  }
  const kerb=[.64,.63,.59],soil=[.12,.10,.064],paint=[.75,.74,.68];
  function rim(p,r,h,color,side=false){
    const [nx,nz,offset]=p,x=cx+nx*r,z=cz+offset+nz*r;
    return MRK.v(x,roadSurface(x,z)+h,z,side?nx:0,side?0:1,side?nz:0,0,0,...color);
  }
  const center=MRK.v(cx,roadSurface(cx,cz)+.125,cz,0,1,0,0,0,...soil);
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    MRK.quad(rim(a,radius,.025,kerb,true),rim(b,radius,.025,kerb,true),
      rim(b,radius,.18,kerb,true),rim(a,radius,.18,kerb,true),[a[0],0,a[1]]);
    MRK.quad(rim(a,radius,.18,kerb),rim(b,radius,.18,kerb),
      rim(b,radius-.18,.18,kerb),rim(a,radius-.18,.18,kerb),UP);
    MRK.tri(center,rim(a,radius-.18,.125,soil),rim(b,radius-.18,.125,soil),UP);
    MRK.quad(rim(a,radius+.30,.028,paint),rim(b,radius+.30,.028,paint),
      rim(b,radius+.42,.028,paint),rim(a,radius+.42,.028,paint),UP);
  }
  // A continuous clipped crown, with rounded shoulders and mottled leaves.
  const crown=new Bld(),topY=.84;
  const rows=ring.map(([nx,nz,dz],i)=>{
    const ripple=Math.sin(i*8.31)*.055;
    return [[radius-.24,.18,.78],[radius-.28,.66+ripple,.85],[radius-.54,topY+ripple,1]].map(([r,h,shade],j)=>{
      const x=cx+nx*(r+ripple),z=cz+dz+nz*(r+ripple);
      const normal=new T.Vector3(nx,j===0?.1:j===1?.6:1.8,nz).normalize();
      return crown.v(x,roadSurface(x,z)+h,z,normal.x,normal.y,normal.z,
        (x+nx*h)*.64,(z+nz*h)*.64,shade,shade,shade);
    });
  });
  const top=crown.v(cx,roadSurface(cx,cz)+topY,cz,0,1,0,cx*.64,cz*.64,1,1,1);
  for(let i=0;i<rows.length;i++){
    const a=rows[i],b=rows[(i+1)%rows.length],n=[ring[i][0],0,ring[i][1]];
    crown.quad(a[0],b[0],b[1],a[1],n);crown.quad(a[1],b[1],b[2],a[2],n);crown.tri(top,a[2],b[2],UP);
  }
  const leaves=new T.MeshLambertMaterial({map:ldTex("tex/canopy-256.jpg"),vertexColors:true});
  const hedge=new T.Mesh(crown.geo(),leaves);hedge.name="310-forecourt-hedge";hedge.castShadow=true;hedge.receiveShadow=true;root.add(hedge);
}

// Beyond this fixed campus rectangle the mountain DEM takes over. Clip in
// world coordinates so a draw and Three's HDR compile pass use the same shader.
const pavementBounds={value:new T.Vector4(X0,Z0,X1,Z1)},boundedMaterials=new WeakSet();
function boundRoadMaterial(material){
  if(boundedMaterials.has(material))return;
  boundedMaterials.add(material);
  const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey;
  material.onBeforeCompile=function(shader,r){
    previous.call(this,shader,r);
    shader.uniforms.roadMapBounds=pavementBounds;
    shader.vertexShader=shader.vertexShader
      .replace("#include <common>","#include <common>\nvarying vec2 vRoadXZ;")
      .replace("#include <project_vertex>",`#include <project_vertex>
        vec4 roadPosition = vec4(transformed, 1.0);
        #ifdef USE_BATCHING
          roadPosition = batchingMatrix * roadPosition;
        #endif
        #ifdef USE_INSTANCING
          roadPosition = instanceMatrix * roadPosition;
        #endif
        vRoadXZ = (modelMatrix * roadPosition).xz;`);
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <common>","#include <common>\nvarying vec2 vRoadXZ;\nuniform vec4 roadMapBounds;")
      .replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
        if(any(lessThan(vRoadXZ,roadMapBounds.xy)) || any(greaterThan(vRoadXZ,roadMapBounds.zw))) discard;`);
  };
  material.customProgramCacheKey=function(){
    const key=previousKey===T.Material.prototype.customProgramCacheKey?String(previous):previousKey.call(this);
    return key+"|road-bounds";
  };
  material.needsUpdate=true;
}
for(const material of [mAsp,mSwk]){
  boundRoadMaterial(material);
  window.Render?.prepareRoadMaterial?.(material,material===mAsp);
  window.GfxPlus?.prepareRoadMaterial?.(material);
}
const mR=new T.MeshBasicMaterial({color:"#ff3b2f"}),mG=new T.MeshBasicMaterial({color:"#2fe06a"});
const add=(b,m,name,shadow)=>{if(!b.i.length)return null;const me=new T.Mesh(b.geo(),m);me.name="roads-"+name;me.receiveShadow=true;me.castShadow=!!shadow;me.matrixAutoUpdate=false;root.add(me);return me;};
// 구역(청크) 나누기: 삼각형 무게중심으로 CHUNK m 칸에 나눠 담고, 칸마다 재질별 메시 하나(그리기 호출 = 보이는 칸 × 3)
const CHUNK=320,FAR=LOW?520:800,chunks=new Map();
// pave: 로드뷰 답사(survey.js)에서 포장이 다르다고 적은 보도와 보행로. 삼각형마다 종류를 묻고 아스팔트는 아스팔트 재질로, 나머지는 보도 재질로 옮긴다.
// 종류는 gwLane.y(폭)에 64 씩 얹어 넘긴다(road-wear.js 가 읽는다). 블록 찻길(5절)은 처음부터 얹혀 있어 다시 묻지 않는다. 한 정점을 두 종류가 나눠 쓰지 않게 종류마다 정점을 따로 둔다
const PAVE=WEAR&&window.Survey?.walks?.length?window.Survey:null;
function* split(b,material,name,pave){
  const parts=Array.isArray(b)?b:[b],bins=new Map(),survey=pave&&PAVE;
  let capacity=0;
  // Paint, kerbs and drains have separate indices. Bin each input in order
  // without first concatenating campus-wide copies of all five arrays.
  for(let part=0;part<parts.length;part++){
    const b=parts[part],p=b.p,index=b.i;
    capacity=Math.max(capacity,p.length/3);
    // Cull only faces that collapse to zero area at GPU position precision.
    for(let t=0;t<index.length;t+=3){
      if(t%3072===0)yield;
      const a=index[t]*3,bb=index[t+1]*3,c=index[t+2]*3;
      const ux=Math.fround(p[bb])-Math.fround(p[a]),uy=Math.fround(p[bb+1])-Math.fround(p[a+1]),uz=Math.fround(p[bb+2])-Math.fround(p[a+2]);
      const vx=Math.fround(p[c])-Math.fround(p[a]),vy=Math.fround(p[c+1])-Math.fround(p[a+1]),vz=Math.fround(p[c+2])-Math.fround(p[a+2]);
      if(uy*vz===uz*vy && uz*vx===ux*vz && ux*vy===uy*vx)continue;
      const cx=Math.floor((p[a]+p[bb]+p[c])/(3*CHUNK)),cz=Math.floor((p[a+2]+p[bb+2]+p[c+2])/(3*CHUNK));
      let to=material,kind=0;
      if(survey&&!(b.w&&b.w[index[t]*3+1]>=64)){
        const k=PAVE.pave((p[a]+p[bb]+p[c])/3,(p[a+2]+p[bb+2]+p[c+2])/3);
        if(k===6)to=mAsp;
        else if(k){to=mSwk;kind=k;}
      }
      const key=cx+65536*cz+(to===material?0:to===mAsp?.25:.5);
      let bin=bins.get(key);
      if(!bin){bin={cx,cz,to,styles:[],count:0};bins.set(key,bin);}
      const run=bin.styles[kind*parts.length+part]??={b,kind,triangles:[]};
      run.triangles.push(t);bin.count+=3;
    }
  }
  // Resolve shared corners directly into one typed array per attribute. Only
  // vertices referenced by this material and tile get copied to its GPU buffer.
  // Zero is unused. Number a tile's vertices from one and clear only the
  // touched entries as their attributes are copied into the tile.
  // Values are one-based slots within a tile. Even when a corner is copied
  // for several styles, it cannot create more slots than there are indices.
  let Lookup=Uint16Array;
  for(const bin of bins.values())if(bin.count>65535){Lookup=Uint32Array;break;}
  const local=new Lookup(capacity),box=new T.Box3(),point=new T.Vector3();
  // Only one tile is assembled at a time. Keep the high-water capacity for
  // the next tile, but never read past its own vertex count.
  const source=[],lanes=parts.some(part=>part.w);
  for(const {cx,cz,to,styles,count} of bins.values()){
    yield;
    const mixed=styles.length>parts.length;
    // Each corner can introduce at most one vertex, even with different paving.
    const local3=count<=65535?new Uint16Array(count):new Uint32Array(count);
    let cursor=0,size=0;
    for(const run of styles){
      if(!run)continue;
      const index=run.b.i,triangles=run.triangles;
      const styleStart=size;
      for(const t of triangles){
        if(cursor%6144===0)yield;
        for(let k=t;k<t+3;k++){
          const i=index[k];
          // A new stream or paving style owns its own vertex numbering.
          let slot=local[i];
          if(slot<=styleStart){
            source[size]=i;
            local[i]=slot=++size;
          }
          local3[cursor++]=slot-1;
        }
      }
      run.end=size;run.triangles=null;
    }
    const order=count>65535&&size<=65535?new Uint16Array(local3):local3,moved=to!==material;
    const position=new Float32Array(size*3),normal=new Int8Array(size*3),uv=new Float32Array(size*2),tint=new T.Float16BufferAttribute(size*3,3),color=tint.array,lane=(lanes||mixed)&&new Float32Array(size*3);
    box.makeEmpty();
    let j=0;
    for(const run of styles){
      if(!run)continue;
      const {b,kind,end}=run,p=b.p;
      for(;j<end;j++){
        if(j%2048===0)yield;
        const i=source[j];local[i]=0;
        for(let k=0;k<3;k++){
          position[3*j+k]=p[3*i+k];
          if(b.n)normal[3*j+k]=Math.round(b.n[3*i+k]*127);
          color[3*j+k]=T.DataUtils.toHalfFloat(b.c[3*i+k]);
        }
        box.expandByPoint(point.fromArray(position,j*3));
        if(!b.n)normal[3*j+1]=127;
        if(b.vOrigin!=null){uv[2*j]=p[3*i]*AU;uv[2*j+1]=p[3*i+2]*AU+b.vOrigin;}
        else if(moved&&to===mAsp){uv[2*j]=p[3*i]*AU;uv[2*j+1]=p[3*i+2]*AU;}
        else{uv[2*j]=b.u[2*i];uv[2*j+1]=b.u[2*i+1];}
        if(b.w)for(let k=0;k<3;k++)lane[3*j+k]=b.w[3*i+k];
        if(mixed)lane[3*j+1]+=64*kind;
        if(moved&&!b.w&&lane)lane[3*j]=0;
      }
    }
    styles.length=0;
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.BufferAttribute(position,3));
    geo.setAttribute("normal",new T.BufferAttribute(normal,3,true));
    geo.setAttribute("uv",new T.BufferAttribute(uv,2));
    geo.setAttribute("color",tint);
    if(lane)geo.setAttribute("gwLane",new T.BufferAttribute(lane,3));
    geo.setIndex(new T.BufferAttribute(order,1));
    // Use the same Float32 positions and midpoint as Three, with time to yield.
    const sphere=new T.Sphere();
    box.getCenter(sphere.center);
    let r2=0;
    for(let j=0;j<size;j++){
      if(j%2048===0)yield;
      r2=Math.max(r2,point.fromArray(position,3*j).distanceToSquared(sphere.center));
    }
    if(Number.isFinite(r2)){sphere.radius=Math.sqrt(r2);geo.boundingSphere=sphere;}
    else geo.computeBoundingSphere();
    const key=cx+","+cz;
    let group=chunks.get(key);
    if(!group){group=new T.Group();group.name="roads-chunk-"+key;group.userData.c=[(cx+.5)*CHUNK,(cz+.5)*CHUNK];group.visible=nearCamera(group,G.camera);chunks.set(key,group);root.add(group);}
    const mesh=new T.Mesh(geo,to);mesh.name="roads-"+name;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;group.add(mesh);
    if(name==="plain")mesh.renderOrder=1;
  }
}
// Extensions can build in batches or consume the same generator synchronously.
function finish(steps){
  let result;
  do{result=steps.next();}while(!result.done);
  return result.value;
}
function* fillMesh(fill,noNormals){
  const batch=new Bld();
  if(noNormals)batch.n=null;
  const steps=fill(batch);
  if(steps?.next)yield* steps;
  return batch;
}
// The unlit soil atlas encodes raised and flat paths in the sign of the red channel.
// 흙길과 바닥은 지면에 맞춘 뒤 법선을 새로 구하거나 쓰지 않는다.
API.fitTrailGeometrySteps=function*(fill,noNormals){
  const batch=yield* fillMesh(fill,noNormals);
  yield* fitPavement(batch,batch.i.length,visibleGround,.025);
  return batch.geo();
};
API.fitTrailGeometry=(fill,noNormals)=>finish(API.fitTrailGeometrySteps(fill,noNormals));
function* addGroundMesh(name,fill,material,fit){
  const batch=yield* fillMesh(fill);
  if(fit)yield* fitPavement(batch,batch.i.length,visibleGround,.009);
  yield* split(batch,material,name,fit);
}
API.addWalkwayMeshSteps=(surface,fill,material,fit=true)=>addGroundMesh(fit?"walkway-"+surface:surface,
  fill,material||(surface==="asphalt"?mAsp:mSwk),fit);
API.addWalkwayMesh=(...args)=>finish(API.addWalkwayMeshSteps(...args));
API.addRoadDetailMesh=(name,fill,material)=>finish(addGroundMesh(name,fill,material,true));
// The tile attributes own their typed copies. Retire each private builder as
// soon as its last tile is ready, also when general memory cleanup is off.
const verts={asphalt:(ASP.p.length+BRICK.p.length)/3,sidewalk:SWK.p.length/3,
  plain:(MRK.p.length+CRB.p.length+EDGE.p.length)/3};
function dropBuilder(b){
  b.p.length=b.c.length=b.i.length=0;
  if(b.n)b.n.length=0;
  if(b.u)b.u.length=0;
  if(b.w)b.w.length=0;
}
yield* split(ASP,mAsp,"asphalt");dropBuilder(ASP);
yield* split(BRICK,mSwk,"asphalt");dropBuilder(BRICK);
yield* split(SWK,mSwk,"sidewalk",true);dropBuilder(SWK);

// Apply the existing UVs and tint before packing the three streams together.
{
  const cc=new T.Color("#cfccc4"),vOrigin=Math.ceil(-Z0*AU)+1;
  MRK.vOrigin=vOrigin;
  for(const b of [CRB,EDGE]){
    for(let k=0;k<b.p.length;k+=3){
      if(k%24576===0)yield;
      const u=k/3*2;
      if(b.u[u+1]===0){b.u[u]=b.p[k]*AU;b.u[u+1]=b.p[k+2]*AU+vOrigin;}
      b.c[k]*=cc.r;b.c[k+1]*=cc.g;b.c[k+2]*=cc.b;
    }
  }
}
yield* split([MRK,CRB,EDGE],mMrk,"plain");
for(const b of [MRK,CRB,EDGE])dropBuilder(b);
add(DEC,mDec,"decal");add(POLE,mPole,"signal",!LOW);const lr=add(LR,mR,"lampR"),lg=add(LG,mG,"lampG");
for(const b of [DEC,POLE,LR,LG])dropBuilder(b);
// 먼 칸은 렌더 직전 카메라를 기준으로 숨긴다.
// 젖은 노면: Roads.setWet(0~1) 로 직접, setWet(null) 이면 비(__g.RAIN)를 보고 저절로 젖었다 마른다
const base={a:mAsp.color.clone(),s:mSwk.color.clone(),m:mMrk.color.clone()};let WET=0,manualWet=null;
function applyWet(k){WET=Math.max(0,Math.min(1,k));mAsp.color.copy(base.a).multiplyScalar(1-0.38*WET);mSwk.color.copy(base.s).multiplyScalar(1-0.3*WET);mMrk.color.copy(base.m).multiplyScalar(1-0.15*WET);
  if(PBR){mAsp.roughness=0.93-0.6*WET;mSwk.roughness=0.9-0.45*WET;const env=window.Render&&Render.envMap;for(const m of [mAsp,mSwk]){if(env&&m.envMap!==env){m.envMap=env;m.needsUpdate=true;}m.envMapIntensity=0.15+1.1*WET;}}}
API.setWet=k=>{manualWet=k==null?null:+k;if(manualWet!=null)applyWet(manualWet);};
API.wet=()=>WET;
const wetTick=()=>{if(manualWet!=null)return;const R0=G.RAIN;const rain=R0&&R0.visible&&R0.material?Math.min(1,R0.material.opacity/0.6):0;const tgt=rain>0.05?Math.min(1,0.4+rain):0;
  const nk=tgt>WET?Math.min(tgt,WET+0.04):Math.max(tgt,WET-0.004);if(Math.abs(nk-WET)>1e-4||(PBR&&window.Render&&Render.envMap&&mAsp.envMap!==Render.envMap))applyWet(nk);};
let updateStreetTreeCells;
// A map jump or camera cut can cross the entire campus between draws. Resolve
// chunk visibility for the current camera before Three builds its render list.
function nearCamera(group,camera){
  if(!camera)return true;
  const [x,z]=group.userData.c;
  return (camera.position.x-x)**2+(camera.position.z-z)**2<FAR*FAR;
}
let viewX=Infinity,viewZ=Infinity;
const beforeRoads=G.scene.onBeforeRender;
G.scene.onBeforeRender=function(renderer,scene,camera){
  beforeRoads?.apply(this,arguments);
  if(camera!==G.camera||Math.abs(camera.position.x-viewX)+Math.abs(camera.position.z-viewZ)<8)return;
  viewX=camera.position.x;viewZ=camera.position.z;
  for(const group of chunks.values())group.visible=nearCamera(group,camera);
  updateStreetTreeCells?.();
};
wetTick();API._visTimer=setInterval(wetTick,400);
// 보행 신호: 게임 속 40초 주기로 초록/빨강
if(lr&&lg){const dimR=new T.Color("#3a1512"),dimG=new T.Color("#123a1d"),onR=new T.Color("#ff3b2f"),onG=new T.Color("#2fe06a");lr.onBeforeRender=()=>{const t=(G.t||0)*60;const ph=(t%40)<18;const blink=(t%40)>14&&(t%40)<18&&(Math.floor(performance.now()/300)%2);mG.color.copy(ph&&!blink?onG:dimG);mR.color.copy(ph?dimR:onR);};}
// 가로수(간단한 느티나무꼴, 렌더 품질 스레드가 Roads.treeSpots()로 바꿔 그릴 수 있음)
if(TREES_.length&&qs.get("roadtrees")!=="0"){const tg=new T.CylinderGeometry(0.13,0.2,2.6,5,1,true);tg.translate(0,1.3,0);const cg=WoodlandTrees.geometry("broad",5.8,4.2);
  const tr=new T.InstancedMesh(tg,new T.MeshLambertMaterial({color:"#5d4634"}),TREES_.length),cn=new T.InstancedMesh(cg,new T.MeshLambertMaterial({color:"#ffffff",flatShading:true}),TREES_.length);
  const o3=new T.Object3D(),col=new T.Color();let sd=77;const rr=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  TREES_.forEach((t,i)=>{const sc=(0.85+rr()*0.35)*(t.scale||1);o3.position.set(t.x,t.y-0.05,t.z);o3.rotation.set(0,rr()*6.28,0);o3.scale.set(sc,sc*(0.9+rr()*0.25),sc);o3.updateMatrix();cn.setMatrixAt(i,o3.matrix);col.setHSL(0.24+rr()*0.06,0.38+rr()*0.15,0.3+rr()*0.08);cn.setColorAt(i,col);});
  for(const m of [tr,cn]){m.castShadow=!LOW;m.receiveShadow=true;m.name="roads-tree";root.add(m);}API.streetTrees=cn;
  // 느티나무의 기본 색을 보관해 계절이 바뀌어도 같은 자리의 나무는 같은 색 변화를 따른다.
  // 가을은 느티나무 적갈색과 은행 노랑을 섞고, 겨울은 잎 진 회갈색에 눈 얹힌 흰빛, 봄은 새잎 연두. 2초마다 계절만 보고 바뀔 때만 색을 다시 쓴다
  {const orig=cn.instanceColor.array.slice(),colors=cn.instanceColor.clone(),c=new T.Color(),c2=new T.Color();let cur="";
    // 위치와 색은 원래 나무 순서로 보관한다. 보이는 도로 칸이 바뀔 때만 두 메시의 공유 행렬을 채운다.
    const matrices=cn.instanceMatrix;
    cn.instanceMatrix=tr.instanceMatrix;
    cn.instanceMatrix.setUsage(T.DynamicDrawUsage);
    cn.instanceColor.setUsage(T.DynamicDrawUsage);
    const cells=new Map();
    TREES_.forEach(({x,z},i)=>{
      const group=chunks.get(Math.floor(x/CHUNK)+","+Math.floor(z/CHUNK));
      if(!cells.has(group))cells.set(group,{group,ids:[],visible:null});
      cells.get(group).ids.push(i);
    });
    updateStreetTreeCells=(newColors=false)=>{
      let changed=false;
      for(const cell of cells.values()){
        const visible=cell.group?.visible!==false;
        if(visible!==cell.visible){cell.visible=visible;changed=true;}
      }
      if(!changed&&!newColors)return;
      let n=0;
      for(const cell of cells.values())if(cell.visible)for(const i of cell.ids){
        if(changed)cn.instanceMatrix.copyAt(n,matrices,i);
        cn.instanceColor.copyAt(n,colors,i);
        n++;
      }
      cn.instanceColor.needsUpdate=true;
      if(changed){
        tr.count=cn.count=n;cn.instanceMatrix.needsUpdate=true;
        cn.computeBoundingSphere();tr.computeBoundingSphere();
      }
    };
    const AUT=["#b8662e","#9a4a26","#d4a234","#a9703a","#c98d34"];
    const sea=()=>{const s=document.body&&document.body.dataset.season;if(s)return s;try{if(window.ASSETS&&ASSETS.season&&ASSETS.season.cur)return ASSETS.season.cur;}catch(e){}return "summer";};
    // 겨울에는 같은 위치의 수관을 큰 가지 다섯 개와 가는 가지 열다섯 개로 바꾼다.
    const branchMaterial=cn.material,summerGeometry=cn.geometry;
    const photo=WoodlandTrees.material("broad"),leafMaterial=photo.clone();
    leafMaterial.onBeforeCompile=function(shader,renderer){
      photo.onBeforeCompile.call(this,shader,renderer);
      // Only the north walk's April cherry crowns use the pink tint; exclude bark.
      shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        #if defined(USE_INSTANCING_COLOR) && defined(USE_MAP)
        if(vColor.r>1.5){
          diffuseColor.r*=.5;
          float green=diffuseColor.g-max(diffuseColor.r,diffuseColor.b);
          float flowers=smoothstep(.009,.046,green)*smoothstep(.25,.265,vMapUv.y);
          vec3 petals=vec3(.94,.81,.83)*(.48+.49*smoothstep(.025,.45,diffuseColor.g));
          diffuseColor.rgb=mix(diffuseColor.rgb,petals,flowers);
        }
        #endif`);
    };
    leafMaterial.customProgramCacheKey=()=>photo.customProgramCacheKey()+"-road-cherry";
    boundRoadMaterial(leafMaterial);boundRoadMaterial(branchMaterial);
    let winG=null;
    const mkWin=()=>{const parts=[];const add=(g)=>{const n=g.index?g.toNonIndexed():g;parts.push(n);};
      const limb=(ox,oy,oz,t,a,L,r0,r1)=>{
        let b;
        if(r1){b=new T.CylinderGeometry(r1,r0,L,3,1,true);b.translate(0,L/2,0);}
        else{
          // 가는 가지 끝은 한 점에 모인다. 각 면은 삼각형 하나로 충분하다.
          b=new T.BufferGeometry();
          const side=Math.sqrt(3)*r0/2;
          b.setAttribute("position",new T.Float32BufferAttribute([0,L,0,0,0,r0,side,0,-r0/2,-side,0,-r0/2],3));
          b.setIndex([1,2,0,2,3,0,3,1,0]);b.computeVertexNormals();
        }
        b.rotateZ(t);b.rotateY(a);b.translate(ox,oy,oz);add(b);
        return [ox-L*Math.sin(t)*Math.cos(a),oy+L*Math.cos(t),oz+L*Math.sin(t)*Math.sin(a)];};
      for(let k=0;k<5;k++){const a=k*1.2566+0.3,t=0.5+(k%2)*0.18;const tip=limb(0,2.45,0,t,a,1.9,0.1,0.05);
        const mid=[tip[0]*0.55,2.45+(tip[1]-2.45)*0.55,tip[2]*0.55];limb(mid[0],mid[1],mid[2],t+0.45,a+0.6,1.1,0.035,0);
        limb(tip[0],tip[1],tip[2],t-0.25,a-0.35,1.25,0.045,0);limb(tip[0],tip[1],tip[2],t+0.35,a+0.4,1.05,0.04,0);}
      let n=0;for(const g of parts)n+=g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3);let o=0;
      for(const g of parts){pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;g.dispose();}
      const m=new T.BufferGeometry();m.setAttribute("position",new T.BufferAttribute(pos,3));m.setAttribute("normal",new T.BufferAttribute(nor,3));m.computeBoundingSphere();return m;};
    const shape=(s)=>{const w=s==="winter";if(w&&!winG)winG=mkWin();const g=w?winG:summerGeometry;
      cn.material=w?branchMaterial:leafMaterial;
      tr.visible=w;
      if(cn.geometry!==g){cn.geometry=g;cn.computeBoundingSphere();}};
    API.streetTreeShape=shape;
    const tint=()=>{const s=sea();if(s===cur)return;cur=s;try{shape(s);}catch(e){}let h=911;const r=()=>{h=(h*16807)%2147483647;return h/2147483647;};
      for(let i=0;i<TREES_.length;i++){c.setRGB(orig[i*3],orig[i*3+1],orig[i*3+2]);const q=r();
        if(s!=="winter"){const tone=.82+.16*((i*73)%101)/100;c.setRGB(tone*.96,tone,tone*.92);}
        if(s==="autumn")c.lerp(c2.set(AUT[i%5]),q<0.85?0.75:0.3);else if(s==="winter")c.lerp(c2.set(q<0.3?"#b4b2ad":"#6b5d50"),0.88);else if(s==="spring")c.lerp(c2.set("#94c25e"),0.22);
        if(s==="spring"&&TREES_[i].cherry)c.setRGB(2,1,1);
        colors.setXYZ(i,c.r,c.g,c.b);}updateStreetTreeCells(true);API.streetTreeSeason=s;};
    tint();
    API.streetTreeTint=tint;setInterval(()=>{try{tint();}catch(e){}},2000);setTimeout(()=>{try{tint();}catch(e){}},600);}}
root.traverse(o=>{if(o.isMesh)boundRoadMaterial(o.material);});
let installTerrain;
/* ── 식생 마스크: 차도, 인도, 횡단보도, 주차장(래스터 1|4|8, 주차장은 1로 찍힘)과 그 둘레 pad m. 풀, 덤불, 꽃, 나무를 뿌리는 모든 코드가 이것 하나를 쓴다 ── */
const museumCourt=window.BuildingGeometry?.artMuseum?.(G.BYDONG?.get("151")?.p);
API.blocked=(x,z,pad)=>{if((ras(x,z)&45)||window.CommonsPad?.covers(x,z)||museumCourt?.paved(x,z)||window.KYUJANGGAK?.inForecourt?.(x,z)||window.BuildingGeometry?.libraryForecourt?.contains(x,z)||window.EastRoadDetails?.contains(x,z))return true;pad=pad||0;if(pad<=0)return false;const r=Math.ceil(pad),r2=(pad+0.5)*(pad+0.5);
  if(r2<1)return false;
  if(r2<4){const found=RAS.neighbors(x,z,r2>=2);if(found!==null)return found;}
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if((i||j)&&i*i+j*j<=r2&&(ras(x+i,z+j)&45))return true;}return false;};
// InstancedMesh 에서 마스크에 걸린 인스턴스를 0 크기로(그리기 호출은 그대로). 이미 0 크기인 것은 건너뜀
API.vegCleared=0;
API.clearInstances=(im,pad)=>{if(!im||!im.isInstancedMesh)return 0;const m4=new T.Matrix4(),Z=new T.Matrix4().makeScale(0,0,0);let n=0;
  for(let i=0;i<im.count;i++){im.getMatrixAt(i,m4);const e=m4.elements;if(e[0]===0&&e[5]===0&&e[10]===0)continue;if(API.blocked(e[12],e[14],pad)){im.setMatrixAt(i,Z);n++;}}
  if(n)im.instanceMatrix.needsUpdate=true;API.vegCleared+=n;return n;};
// Regrade the explicitly registered campus trees. Buildings also use large coloured
// instance batches for mullions, doors and stone trim; their transforms belong to the facade.
let hidden=0;
{
  const m4=new T.Matrix4(),Z=new T.Matrix4().makeScale(0,0,0);
  for(const mesh of Object.values(G.campusTrees||{})){
    if(!mesh?.isInstancedMesh)continue;
    let changed=false;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m4);
      const e=m4.elements,x=e[12],z=e[14];
      if(e[0]===0&&e[5]===0&&e[10]===0)continue;
      if(API.blocked(x,z,1)){mesh.setMatrixAt(i,Z);changed=true;hidden++;continue;}
      if(PCELL){
        const delta=gH(x,z)-gH0(x,z);
        if(Math.abs(delta)>.02){e[13]+=delta;mesh.setMatrixAt(i,m4);changed=true;}
      }
    }
    if(changed)mesh.instanceMatrix.needsUpdate=true;
  }
}

/* ── 2b 덮개: 바뀐 땅 칸을 원래 땅 메시에서 빼고(삼각형을 점으로) 같은 재질의 잘게 나눈 덮개로 바꾼다. 클릭 광선은 덮개도 땅으로 본다 ── */
if(PCELL&&gm){const t2=clock();const GNX=GP.widthSegments,GNZ=GP.heightSegments,N=PN,cwx=SMS.cwx,cwz=SMS.cwz;
  // Cells are emitted north to south. Only the last row of each strip is shared.
  const VM=new Int32Array(PNX*(N+1)),pos=[],idx=[],bnd=[];const GNm=gm.geometry.attributes.normal.array;
  // A page covers 4096 quads. Keep the four corners relative to a nearby
  // vertex until the two triangles are written in the final tile order.
  const pageSize=8192,pageLength=3*pageSize;
  let vertices=0,indices=0,buildingTile,rowStart;
  const includeY=y=>{buildingTile.minY=Math.min(buildingTile.minY,y);buildingTile.maxY=Math.max(buildingTile.maxY,y);};
  // Each row or column has one coordinate for the whole grid. Keep its
  // double precision for UVs and the bridge, including the two finer grids.
  function axis(origin,step,cells){
    const section=cells*N+1,fine=sections?.sub||0,slope=terrace?.sub||0;
    const bank=section+(fine?cells*fine+1:0);
    const values=new Float64Array(bank+(slope?cells*slope+1:0));
    for(let i=0;i<section;i++)values[i]=origin+i*step;
    for(const [offset,sub] of [[section,fine],[bank,slope]])if(sub){
      for(let i=0;i<=cells*sub;i++){
        const at=Math.floor(i/sub)+(i%sub)/sub;
        values[offset+i]=origin+at*step*N;
      }
    }
    return {values,section,bank};
  }
  const axisX=axis(X0,cwx,GNX),axisZ=axis(Z0,cwz,GNZ);
  const AxisIndex=Math.max(axisX.values.length,axisZ.values.length)<=65536?Uint16Array:Uint32Array;
  function appendPoint(i,y,j){
    const k=vertices++,offset=k%pageSize;
    if(!offset)pos.push({xz:new AxisIndex(pageSize*2),height:new Float64Array(pageSize)});
    const p=pos[pos.length-1];
    p.xz[offset*2]=i;p.xz[offset*2+1]=j;
    p.height[offset]=underY(axisX.values[i],y,axisZ.values[j]);includeY(p.height[offset]);
    return k;
  }
  function appendQuad(a,b,c,d){
    const offset=indices%pageLength/6*4;
    if(!offset)idx.push({base:Math.max(0,vertices-32768),data:new Uint16Array(pageSize*2)});
    const page=idx[idx.length-1];
    // A very wide strip may reuse a vertex from far back in the previous
    // row. Promote this page only, preserving its earlier quads.
    if(page.data.BYTES_PER_ELEMENT===2&&
       (vertices>page.base+65536||Math.min(a,b,c,d)<page.base)){
      const wide=new Uint32Array(page.data.length);
      for(let i=0;i<offset;i++)wide[i]=page.data[i]+page.base;
      page.data=wide;page.base=0;
    }
    const {data,base}=page;
    data[offset]=a-base;data[offset+1]=b-base;
    data[offset+2]=c-base;data[offset+3]=d-base;
    indices+=6;
  }
  // 공대 테니스장 위 다리 밑: 상판 노면은 gH를 쓰고 아래 지면은 보행자와 같은 코트 높이로 내린다.
  const underY=API.tennisBridge?.lowerGround||((x,y,z)=>y);
  const cellOn=(cx,cz)=>cx>=0&&cz>=0&&cx<GNX&&cz<GNZ&&PCELL[cz*GNX+cx];
  const nAt=(x,z,o)=>{let u=(x-X0)/(X1-X0)*GNX,v=(z-Z0)/(Z1-Z0)*GNZ;u=Math.max(0,Math.min(GNX-1e-4,u));v=Math.max(0,Math.min(GNZ-1e-4,v));const ix=Math.floor(u),iz=Math.floor(v),fu=u-ix,fv=v-iz,c1=GNX+1;const Y=i=>GNm[i*3+o];
    const a=Y(ix+c1*iz),b=Y(ix+c1*(iz+1)),c=Y(ix+1+c1*(iz+1)),d=Y(ix+1+c1*iz);return fu+fv<=1?a+(d-a)*fu+(b-a)*fv:c+(b-c)*(1-fu)+(d-c)*(1-fv);};
  const vtx=(i,j)=>{const g=j*PNX+i,slot=g-rowStart;let k=VM[slot];
    if(k>=0){
      // Shared edges can be the highest or lowest part of either strip.
      if(!(i%(strip*N))||!(j%N))includeY(pos[(k/pageSize)|0].height[k%pageSize]);
      return k;
    }
    k=VM[slot]=appendPoint(i,PH[g],j);
    // 칸 변 위 꼭짓점이고 옆 칸이 원래 땅이면 가장자리(법선을 원래 땅에 맞춤)
    const ca=i%N===0?i/N-1:Math.floor(i/N),cb=Math.floor(i/N),za=j%N===0?j/N-1:Math.floor(j/N),zb=Math.floor(j/N);let edge=false;for(let cz=za;cz<=zb;cz++)for(let cx=ca;cx<=cb;cx++)if(!cellOn(cx,cz))edge=true;if(edge)bnd.push(g,k);return k;};
  // Many small grade samples are coplanar. Emit a single pair of triangles
  // for each such block, retaining all vertices at non-planar banks and joins.
  const vertexIds=new Int32Array((Math.max(sections?.sub||0,terrace?.sub||0)+1)**2);
  function emitGradedCell(cx,cz,sub,levels,origin,stride,grid){
    const left=axisX[grid]+cx*sub,back=axisZ[grid]+cz*sub;
    vertexIds.fill(-1,0,(sub+1)*(sub+1));
    const h=(u,v)=>levels[origin+v*stride+u];
    function vertex(u,v){
      const k=v*(sub+1)+u;
      if(vertexIds[k]>=0)return vertexIds[k];
      return vertexIds[k]=appendPoint(left+u,h(u,v),back+v);
    }
    function block(u,v,size){
      const a=h(u,v),b=h(u,v+size),c=h(u+size,v+size),d=h(u+size,v);
      let flat=true;
      for(let j=0;j<=size&&flat;j++)for(let i=0;i<=size;i++){
        const s=i/size,t=j/size,y=s+t<=1?a+(d-a)*s+(b-a)*t:c+(b-c)*(1-s)+(d-c)*(1-t);
        if(Math.abs(h(u+i,v+j)-y)>.0005){flat=false;break;}
      }
      if(flat){
        const ia=vertex(u,v),ib=vertex(u,v+size),ic=vertex(u+size,v+size),id=vertex(u+size,v);
        appendQuad(ia,ib,ic,id);
      }else{
        // The 24-sample terrace uses three base cells on smaller screens.
        // Keep their 8-sample boundaries if the whole terrace cell is not planar.
        const step=size===sub && PN===3 ? size/PN : (size%2===0?size/2:size/3);
        for(let j=0;j<size;j+=step)for(let i=0;i<size;i+=step)block(u+i,v+j,step);
      }
    }
    block(0,0,sub);
  }
  const rows=[],point=new T.Vector3(),base=gm.geometry.attributes.position,version=base.version;
  for(let z=0,k=0;z<=GNZ;z++){
    if(!(z%4))yield;
    const line=new T.Box3();
    for(let x=0;x<=GNX;x++)line.expandByPoint(point.fromBufferAttribute(base,k++));
    if(z)rows[z-1].union(line).expandByScalar(.01);
    if(z<GNZ)rows.push(line);
  }
  const strip=8,tileSpan=32,columns=Math.ceil(GNX/tileSpan),tiles=new Map();
  for(let cz=0;cz<GNZ;cz++)for(let cx=0;cx<GNX;cx++){
    if(!cx){
      yield;
      rowStart=cz*N*PNX;
      if(cz)VM.copyWithin(0,N*PNX);
      VM.fill(-1,cz?PNX:0);
    }
    if(!PCELL[cz*GNX+cx])continue;
    if(researchGarage?.ownsCell?.(cx,cz)||garage917?.ownsCell?.(cx,cz)||practice?.ownsCell?.(cx,cz)||falls?.ownsCell?.(cx,cz)||pond?.ownsCell?.(cx,cz)||formerPool?.ownsCell?.(cx,cz)||stadium?.ownsCell(cx,cz)||courts?.ownsCell(cx,cz))continue;
    const key=Math.floor(cz/tileSpan)*columns+Math.floor(cx/tileSpan);
    let tile=tiles.get(key);
    if(!tile){tile={ranges:[],left:cx,right:cx,back:cz,front:cz,minY:Infinity,maxY:-Infinity};tiles.set(key,tile);}
    // Cells of one strip stay contiguous, even if a cell is missing.
    const ranges=tile.ranges;
    buildingTile=ranges[ranges.length-1];
    if(!buildingTile||buildingTile.z!==cz||Math.floor(cx/strip)!==Math.floor(buildingTile.x/strip)){
      buildingTile={from:indices,x:cx,z:cz,minY:Infinity,maxY:-Infinity};
      ranges.push(buildingTile);
    }
    tile.left=Math.min(tile.left,cx);tile.right=Math.max(tile.right,cx);tile.front=cz;
    const graded=sections?.tiles[cz*GNX+cx];
    if(graded?.changed)emitGradedCell(cx,cz,sections.sub,graded.levels,graded.offset,sections.sub+1,"section");
    else if(terrace&&cx>=terrace.i0&&cx<terrace.i1&&cz>=terrace.j0&&cz<terrace.j1){
      const t=terrace,origin=((cz-t.j0)*(t.cols+1)+cx-t.i0)*t.sub;
      emitGradedCell(cx,cz,t.sub,t.levels,origin,t.cols+1,"bank");
    }else for(let j=0;j<N;j++)for(let i=0;i<N;i++){const I=cx*N+i,J=cz*N+j;const a=vtx(I,J),b=vtx(I,J+1),c=vtx(I+1,J+1),d=vtx(I+1,J);appendQuad(a,b,c,d);}
    buildingTile.end=indices;buildingTile.right=cx;
    tile.minY=Math.min(tile.minY,buildingTile.minY);tile.maxY=Math.max(tile.maxY,buildingTile.maxY);
  }

  const pg=new T.BufferGeometry(),positions=new Float32Array(vertices*3),uvs=new Float32Array(vertices*2);
  for(let base=0;base<vertices;base+=pageSize){
    yield;
    const {xz,height}=pos[base/pageSize],size=Math.min(pageSize,vertices-base);
    for(let i=0;i<size;i++){
      const x=axisX.values[xz[i*2]],z=axisZ.values[xz[i*2+1]],k=base+i;
      positions[k*3]=x;positions[k*3+1]=height[i];positions[k*3+2]=z;
      uvs[k*2]=(x-X0)/(X1-X0);uvs[k*2+1]=1-(z-Z0)/(Z1-Z0);
    }
    pos[base/pageSize]=null;
  }
  pg.setAttribute("position",new T.BufferAttribute(positions,3));
  pg.setAttribute("uv",new T.BufferAttribute(uvs,2));
  pg.setIndex(new T.BufferAttribute(vertices>65535?new Uint32Array(indices):new Uint16Array(indices),1));
  // Accumulate the same area-weighted smooth normals as Three, in bounded batches.
  const normals=new Float32Array(positions.length);
  function accumulate(a,b,c){
    const dx=positions[c]-positions[b],dy=positions[c+1]-positions[b+1],dz=positions[c+2]-positions[b+2];
    const ux=positions[a]-positions[b],uy=positions[a+1]-positions[b+1],uz=positions[a+2]-positions[b+2];
    const x=dy*uz-dz*uy,y=dz*ux-dx*uz,z=dx*uy-dy*ux;
    normals[a]+=x;normals[a+1]+=y;normals[a+2]+=z;
    normals[b]+=x;normals[b+1]+=y;normals[b+2]+=z;
    normals[c]+=x;normals[c+1]+=y;normals[c+2]+=z;
  }
  for(let first=0;first<indices;first+=pageLength){
    yield;
    const {data,base}=idx[first/pageLength],size=Math.min(pageLength,indices-first)/6*4;
    for(let k=0;k<size;k+=4){
      const a=(base+data[k])*3,b=(base+data[k+1])*3,c=(base+data[k+2])*3,d=(base+data[k+3])*3;
      accumulate(a,b,d);accumulate(b,c,d);
    }
  }
  for(let i=0;i<normals.length;i+=3){
    if(i%49152===0)yield;
    const x=normals[i],y=normals[i+1],z=normals[i+2],unit=1/(Math.sqrt(x*x+y*y+z*z)||1);
    normals[i]=x*unit;normals[i+1]=y*unit;normals[i+2]=z*unit;
  }
  pg.setAttribute("normal",new T.BufferAttribute(normals,3));
  for(let i=0;i<bnd.length;i+=2){
    if(i%1024===0)yield;
    const g=bnd[i],k=bnd[i+1],x=X0+(g%PNX)*cwx,z=Z0+Math.floor(g/PNX)*cwz;
    const nx=nAt(x,z,0),ny=nAt(x,z,1),nz=nAt(x,z,2),len=Math.hypot(nx,ny,nz)||1;
    normals[k*3]=nx/len;normals[k*3+1]=ny/len;normals[k*3+2]=nz/len;
  }
  // 위치, UV와 전체 표면에서 계산한 법선을 공유한다. 각 타일은 자기 삼각형 범위만 그린다.
  const index=pg.index.array,sourceRuns=[],pieces=[],cuts=[];
  let write=0;
  for(const tile of tiles.values()){
    yield;
    const first=write,{minY,maxY}=tile;
    const bounds=new (indices<=16777216?Float32Array:Float64Array)(8*tile.ranges.length);
    cuts.push(bounds);
    let offset=0;
    for(const {from,end,x,right,z,minY,maxY} of tile.ranges){
      bounds.set([X0+x*N*cwx,minY,Z0+z*N*cwz,X0+(right+1)*N*cwx,maxY,Z0+(z+1)*N*cwz,write,end-from],offset);
      offset+=8;
      const last=sourceRuns[sourceRuns.length-1];
      if(!last||last.original-last.start!==(from-write)/3)sourceRuns.push({start:write/3,original:from/3});
      for(let i=from;i<end;){
        yield;
        const offset=i%pageLength,n=Math.min(12288,pageLength-offset,end-i);
        const {base,data}=idx[(i/pageLength)|0],stop=(offset+n)/6*4;
        for(let k=offset/6*4;k<stop;k+=4){
          const a=base+data[k],b=base+data[k+1],c=base+data[k+2],d=base+data[k+3];
          index[write++]=a;index[write++]=b;index[write++]=d;
          index[write++]=b;index[write++]=c;index[write++]=d;
        }
        i+=n;
      }
    }
    const geo=pieces.length?new T.BufferGeometry():pg;
    if(geo!==pg){
      for(const [name,attr] of Object.entries(pg.attributes))geo.setAttribute(name,attr);
      geo.setIndex(pg.index);
    }
    geo.setDrawRange(first,write-first);
    geo.boundingBox=new T.Box3(
      new T.Vector3(X0+tile.left*N*cwx,minY,Z0+tile.back*N*cwz),
      new T.Vector3(X0+(tile.right+1)*N*cwx,maxY,Z0+(tile.front+1)*N*cwz)
    ).expandByScalar(.01);
    geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere());
    const mesh=new T.Mesh(geo,gm.material);
    mesh.name=pieces.length?"grade-tile":"roads-terrain";
    mesh.receiveShadow=gm.receiveShadow;mesh.castShadow=gm.castShadow;mesh.matrixAutoUpdate=false;
    if(pieces.length)pieces[0].add(mesh);
    pieces.push(mesh);
  }
  if(pieces.length)mountTerrain(pieces,sourceRuns,cuts,base===gm.geometry.attributes.position&&base.version===version?rows:null);
  SMS.stats.meshVerts=vertices;SMS.stats.meshMs=Math.round(clock()-t2);}

// Keep the picking closures independent of the builder and the base index array.
function mountTerrain(pieces,sourceRuns,cuts,rows){
  const pm=pieces[0],casts=pieces.map((m,i)=>pickRows(m,cuts[i],T.Mesh.prototype.raycast));
  // 직접 클릭과 재귀 광선 모두 덮개를 단일 대상으로 취급하고 원래 면 번호를 돌려준다.
  for(let i=1;i<pieces.length;i++)pieces[i].raycast=()=>{};
  pm.raycast=function(rc,hits){
    const start=hits.length;
    for(let i=0;i<pieces.length;i++)casts[i].call(pieces[i],rc,hits);
    for(let i=start;i<hits.length;i++){
      const h=hits[i],face=h.faceIndex;
      let lo=0,hi=sourceRuns.length;
      while(lo+1<hi){const mid=(lo+hi)>>>1;if(sourceRuns[mid].start<=face)lo=mid;else hi=mid;}
      const run=sourceRuns[lo];h.object=this;h.faceIndex=run.original+face-run.start;
    }
  };
  installTerrain=()=>{
    const gi=gm.geometry.index.array;
    for(let i=0;i<PCELL.length;i++)if(PCELL[i])gi.fill(0,6*i,6*i+6);
    gm.geometry.index.needsUpdate=true;
    G.scene.add(pm);pm.updateMatrixWorld(true);API.terrain=pm;
    const originalRay=rows?pickRows(gm,rows):gm.raycast;
    gm.raycast=function(rc,hits){
      originalRay.call(this,rc,hits);
      const n0=hits.length;pm.raycast(rc,hits);
      for(let i=n0;i<hits.length;i++)hits[i].object=gm;
    };
  };
}
// Keep Three's exact triangles, normals, UVs and face numbers. Tiles use packed
// bounds and variable counts. The base picker must call earlier pickers even on a miss.
function pickRows(mesh,rows,tileCast){
  const cast=tileCast||mesh.raycast,g=mesh.geometry,p=g.attributes.position,index=g.index;
  const pv=p.version,iv=index.version,{start,count}=g.drawRange,width=tileCast?0:6*g.parameters.widthSegments;
  const ray=new T.Ray(),inv=new T.Matrix4(),box=new T.Box3();
  return function(rc,hits){
    const r=g.drawRange;
    if(this.geometry!==g||g.attributes.position!==p||p.version!==pv||g.index!==index||
       index.version!==iv||r.start!==start||r.count!==count||
       (!tileCast&&(index.count!==rows.length*width||start||count!==Infinity)))
      return cast.call(this,rc,hits);
    ray.copy(rc.ray).applyMatrix4(inv.copy(this.matrixWorld).invert());
    try{
      if(tileCast){
        if(g.boundingBox&&!ray.intersectsBox(g.boundingBox))return;
        for(let i=0;i<rows.length;i+=8){
          box.min.fromArray(rows,i);box.max.fromArray(rows,i+3);
          if(!ray.intersectsBox(box.expandByScalar(.01)))continue;
          r.start=rows[i+6];r.count=rows[i+7];
          cast.call(this,rc,hits);
        }
      }else{
        let lo=0,hi=rows.length;
        while(lo<hi&&!ray.intersectsBox(rows[lo]))lo++;
        while(hi>lo&&!ray.intersectsBox(rows[hi-1]))hi--;
        r.start=lo*width;r.count=(hi-lo)*width;
        return cast.call(this,rc,hits);
      }
    }finally{r.start=start;r.count=count;}
  };
}
/* ── 9. 보행 그래프: 인도 노드 추가, 주요 차도 간선은 보행 비용 ↑ ── */
let gStat={};
// Once the terrain mesh is built, keep a small square of heights per active
// cell. The one-based offsets leave zero for cells on the original ground.
function* compactGrades(){
  const span=PN+1,area=span*span;
  let n=0;
  for(let k=0;k<PCELL.length;k++)if(PCELL[k])n++;
  if(!n||n*area>=PH.length)return;
  const heights=new Float32Array(n*area);
  let to=0;
  for(let k=0;k<PCELL.length;k++){
    if(k&&!(k%1024))yield;
    if(!PCELL[k])continue;
    const base=PCELL[k]-1;
    for(let j=0;j<span;j++){
      const at=base+j*PNX;
      for(let i=0;i<span;i++)heights[to++]=PH[at+i];
    }
  }
  // Switch offsets and stride together. Reads during a yield use the old grid.
  for(let k=0,at=1;k<PCELL.length;k++)if(PCELL[k]){PCELL[k]=at;at+=area;}
  PH=heights;PNX=span;
}
if(PCELL)yield* compactGrades();
if(MODE!=="nograph"&&G.ADJ&&G.NODES){const N=G.NODES,ADJ=G.ADJ,hAt=G.hAt;const KI=new Map();N.forEach((n,i)=>{const k=key(n[0],n[1]);if(!KI.has(k))KI.set(k,i);});
  const majorKey=new Set();for(const c of CH)for(const q of c.S)if(q.v&&q.a.major&&q.a.sw)majorKey.add(key(q.x,q.z));
  // Building arrivals use the original OSM node. Five of those nodes already
  // landed on a curb in main; keep that landing when the visual road width changes.
  const entranceNodes=new Set(G.B.map(b=>b.door));
  const entranceCurbs=[
    [[-63.9,1023.8],[-67.32524986901868,1024.2022140878464]],
    [[260.6,-472.5],[260.3780468505887,-475.0332620992719]],
    [[187.2,-497.1],[188.22083556577573,-497.49818442718595]],
    [[305.1,764.8],[306.1404003270108,763.0766446920738]],
    [[327.6,-452.1],[328.66002969205715,-453.4049309851407]]
  ];
  let moved=0;
  for(const [source,curb] of entranceCurbs){
    const i=KI.get(key(...source));
    if(!entranceNodes.has(i))continue;
    const n=N[i];n[0]=curb[0];n[1]=curb[1];n[2]=hAt(...curb);moved++;
  }
  // 차도 위에 놓인 나머지 OSM 보도 노드는 인도 가운데로 옮긴다
  {const swNodes=new Set();for(let i=0;i<D.r.length;i++){if(tags[i]?.footway!=="sidewalk")continue;for(const p of D.r[i].p){const ni=KI.get(key(p[0],p[1]));if(ni!==undefined&&!entranceNodes.has(ni)&&!majorKey.has(key(p[0],p[1])))swNodes.add(ni);}}
    for(const ni of swNodes){const n=N[ni];if(!(ras(n[0],n[1])&2))continue;const ns=nearestSample(n[0],n[1],12,(c,k)=>c.S[k].a.major);if(!ns)continue;const p=at(ns.c,ns.s),nl=Math.hypot(p.nx,p.nz)||1;const d=p.a.h+p.a.ws*0.5;n[0]=p.x+p.nx/nl*d*ns.side;n[1]=p.z+p.nz/nl*d*ns.side;n[2]=hAt(n[0],n[1]);moved++;}}
  // 주요 차도 간선: 보행 비용 4배
  let pen=0;for(let u=0;u<ADJ.length;u++){const ku=key(N[u][0],N[u][1]);if(!majorKey.has(ku))continue;for(const e of ADJ[u]){if(!e[2])continue;const kv=key(N[e[0]][0],N[e[0]][1]);if(majorKey.has(kv)){e[3]=e[1]*4;pen++;}}}
  // Most new sidewalk nodes have two to five links. Fill short rows in order
  // before any routing runs. Existing rows can already have external owners.
  const firstWalk=ADJ.length;
  const addNode=(x,z)=>{N.push([x,z,hAt(x,z)]);ADJ.push([null,null,null,null,null]);return N.length-1;};
  const append=(i,edge)=>{
    const row=ADJ[i];
    if(i<firstWalk||row[row.length-1]!==null)row.push(edge);
    else row[row.indexOf(null)]=edge;
  };
  const link=(a,b,mul)=>{const A=N[a],Bn=N[b];const d=Math.max(0.3,Math.hypot(A[0]-Bn[0],A[1]-Bn[1]));const dh=Bn[2]-A[2];mul=mul||1;append(a,[b,d*(1+Math.max(0,dh)/d*5)*mul,false]);append(b,[a,d*(1+Math.max(0,-dh)/d*5)*mul,false]);};
  // 인도 노드 사슬
  let nn=0;
  for(const R of RUNS){const ids=[];let last=-1e9;R.pts.forEach((q,k)=>{if(k!==R.pts.length-1&&q.s-last<7)return;const d=q.h+q.ws*0.5;const id=addNode(q.x+q.ux*d*q.mit,q.z+q.uz*d*q.mit);ids.push({id,s:q.s});last=q.s;nn++;});
    for(let k=1;k<ids.length;k++)link(ids[k-1].id,ids[k].id);R.ids=ids;
    // 연석에서 내려가 차도 꼭짓점으로(무단횡단 억제를 위해 비용 4배)
    const S=R.c.S;for(const it of ids){const p=at(R.c,it.s);let best=-1,bd=1e9;for(let k=Math.max(0,p.k-3);k<=Math.min(S.length-1,p.k+4);k++){if(!S[k].v)continue;const gi=KI.get(key(S[k].x,S[k].z));if(gi===undefined)continue;const dd=Math.hypot(S[k].x-p.x,S[k].z-p.z);if(dd<bd){bd=dd;best=gi;}}if(best>=0&&bd<10)link(it.id,best,4);}}
  // Crossings and footways query one side of one chain. Keep insertion
  // order inside each group so equal-distance links still pick the first.
  const sideRuns=[new Map(),new Map()];
  for(const R of RUNS){
    const index=sideRuns[R.side>0?0:1],group=index.get(R.c);
    if(group)group.push(R);
    else index.set(R.c,[R]);
  }
  const runEnd=(c,ci,atStart)=>{
    const group=sideRuns[ci].get(c);if(!group)return null;
    let best=null;
    for(const R of group){
      const it=atStart?R.ids[0]:R.ids[R.ids.length-1];
      if(!best||(atStart?it.s<best.s:it.s>best.s))best=it;
    }
    return best;
  };
  const nearRun=(x,z,maxD,side,c)=>{
    const group=c?sideRuns[side>0?0:1].get(c):RUNS;
    if(!group)return null;
    let best=null,bd=maxD;
    for(const R of group){
      if(c&&R.side!==side)continue;
      for(const it of R.ids){
        const n=N[it.id],dx=n[0]-x;
        if(Math.abs(dx)>=bd)continue;
        const dz=n[1]-z;
        if(Math.abs(dz)>=bd)continue;
        const d=Math.hypot(dx,dz);
        if(d<bd){bd=d;best=it.id;}
      }
    }
    return best;
  };
  // 교차로 모서리: 두 갈래의 인도 끝을 잇는다
  let nc=0;for(const cn of corners){const ends=[];for(const [arm,s] of [[cn.a,cn.sa],[cn.b,cn.sb]]){const side=arm.e===0?s:-s;const ci=side>0?0:1;const it=runEnd(arm.c,ci,arm.e===0);if(it)ends.push(it.id);}
    if(ends.length===2){if(cn.mid){const m=addNode(cn.mid[0],cn.mid[1]);link(ends[0],m);link(m,ends[1]);}else link(ends[0],ends[1]);nc++;}
    else if(ends.length===1){const kj=KI.get(cn.J.k);if(kj!==undefined)link(ends[0],kj,1.5);}}
  // 횡단보도: 양쪽 인도 노드를 잇는다(OSM 횡단보도 노드가 있으면 거기에도)
  let nx=0;for(const o of CW){const nl=Math.hypot(o.tx,o.tz)||1,ux=-o.tz/nl,uz=o.tx/nl;const ends=[];
    for(const sd of [1,-1]){const d=o.h+1.3;const [x,z]=across(o,d*sd);const r=nearRun(x,z,9,sd,o.c);const id=addNode(x,z);if(r!==null)link(id,r);
      // 같은 쪽 다음 인도 노드에도
      const r2=nearRun(x+o.tx/nl*6,z+o.tz/nl*6,9,sd,o.c);if(r2!==null&&r2!==r)link(id,r2);ends.push(id);}
    link(ends[0],ends[1]);const ko=KI.get(key(o.x,o.z));if(o.src==="osm"&&ko!==undefined){link(ends[0],ko);link(ends[1],ko);}
    // 횡단보도 가운데를 지나는 OSM 길 노드(보도선이 차도에 닿는 곳)도
    nx++;}
  // 차도에 닿는 보행로(footway, path): 그 보행로 쪽 인도에 잇는다
  let nf=0;for(const c of CH){for(const q of c.S){if(!q.v||!q.a.sw)continue;const ri=KI.get(key(q.x,q.z));if(ri===undefined)continue;for(const e of ADJ[ri]){if(e[2])continue;const F=N[e[0]];if(e[0]>=N.length-0)continue;
      const side=Math.sign((F[0]-q.x)*q.nx+(F[1]-q.z)*q.nz)||1;const r=nearRun(q.x,q.z,q.a.h+6,side,c);if(r!==null&&r!==e[0]){link(e[0],r);nf++;}}}}
  for(let i=firstWalk;i<ADJ.length;i++){
    const row=ADJ[i],n=row.indexOf(null);
    if(n>=0)row.length=n;
  }
  G.resetNpcRouting?.();
  gStat={nodes:nn,corners:nc,crossLinks:nx,footLinks:nf,penalized:pen,movedSidewalkNodes:moved};}

/* ── API ── */
API.isRoad=(x,z,majorOnly)=>{const bit=majorOnly?2:1;return (ras(x,z)&(bit|4))===bit;};
API.isSidewalk=(x,z)=>!!(ras(x,z)&4);
API.isCrosswalk=(x,z)=>!!(ras(x,z)&8);
// 길가 울타리가 걸치는 네 칸을 같은 좌표계에서 읽는다.
API.roadCoverage=(x,z)=>{
  const u=x-X0-.5,v=z-Z0-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
  return RAS.coverage(i,j,a,b);
};
API.trafficCalming=()=>Array.from(bumps,([c,features])=>features.map(b=>({id:b.id,type:b.type,x:at(c,b.s).x,z:at(c,b.s).z}))).flat();
API.crossings=()=>CW.map(o=>({x:o.x,z:o.z,dir:[o.tx,o.tz],width:o.w,length:o.h*2*Math.hypot(1,o.skew),src:o.src,site:o.site,signal:!!o.sig,id:o.id,markings:o.markings,tactile:o.tactile,banks:[across(o,-o.h),across(o,o.h)]}));
API.roadAt=(x,z)=>{const n=nearestSample(x,z,20);if(!n||n.d>n.a.h+0.5)return null;const p=at(n.c,n.s),nl=Math.hypot(p.nx,p.nz)||1;return {half:n.a.h,lanes:n.a.lanes,oneway:n.a.one?n.a.ow:0,major:n.a.major,type:n.a.t,side:n.side,dist:n.d,nx:p.nx/nl,nz:p.nz/nl,tx:p.tx,tz:p.tz};};
// 수풀용 검사. 건물에서 한 칸 더 잘린 모서리까지 보되 격자 변환은 한 번만 한다.
// 가까운 포장이 있으면 실제 포장 폭과 잎이 뻗는 여유를 반영한다. 주행 판정은 그대로 둔다.
API.nearAsphalt=(x,z)=>{
  const u=Math.floor(x-X0),v=Math.floor(z-Z0);
  if(u<0||u>=RW_||v<0||v>=RH_)return false;
  const paved=RAS.asphalt3(u,v);
  if(!paved&&!((ras(x-2,z)|ras(x+2,z)|ras(x,z-2)|ras(x,z+2))&1))return false;
  const n=nearestSample(x,z,20);
  // 둘레 여덟 칸 중 절반 이상이 포장인 모서리에서만 더 넓은 여유를 둔다.
  return !!n&&n.d<=Math.max(n.a.h+.6,pavedHalf(n.a.h)+(paved>=4?.55:.25));
};
// 진행 방향(a→b) 기준 오른쪽 차로 가운데까지의 거리(m). lane=0 바깥(연석 쪽) 차로, 1 그 안쪽…
// bay 는 오른쪽, other 는 왼쪽 턱에 붙은 주차 칸(답사 자료 bays)의 폭
function laneCentre(a,lane=0,bay=0,other=0){
  const edge=a.h-.3-Math.max(a.parkingWidth,bay);
  if(a.frontage)return edge*.25;
  const count=a.one?a.lanes:Math.max(1,Math.floor(a.lanes/2));
  const width=(a.one?edge+a.h-.3-Math.max(a.parkingWidth,other):edge-.2)/count;
  return edge-width*(Math.min(lane,count-1)+.5);
}
const bayWidth=(a,x,z,right)=>{let w=0;for(const b of window.Survey?.bays||[])if(b.r===a.i&&b.right===right&&b.w<4&&b.on(x,z))w=Math.max(w,b.w);return w;};
// 그 자리가 답사로 적은 길가 주차 칸 안인가(campus-dressing.js 가 차를 세울 때 묻는다)
API.bayAt=(x,z)=>{if(!window.Survey?.bays?.length)return false;const n=nearestSample(x,z,14);if(!n)return false;const p=at(n.c,n.s),l=Math.hypot(p.nx,p.nz)||1,o=((x-p.x)*p.nx+(z-p.z)*p.nz)/l,w=bayWidth(n.a,p.x,p.z,(o>0)===!n.a.rev);return w>0&&Math.abs(o)>n.a.h-w-.5&&Math.abs(o)<n.a.h+.3;};
API.laneOffset=(edge,lane)=>{let ax,az,bx,bz;if(Array.isArray(edge)){const A=G.NODES[edge[0]],Bn=G.NODES[edge[1]];if(!A||!Bn)return 0;ax=A[0];az=A[1];bx=Bn[0];bz=Bn[1];}else({ax,az,bx,bz}=edge);
  const n=nearestSample((ax+bx)/2,(az+bz)/2,15);if(!n)return 0;
  const p=at(n.c,n.s),same=((bx-ax)*p.tx+(bz-az)*p.tz>0)===!n.a.rev;return laneCentre(n.a,lane,bayWidth(n.a,p.x,p.z,same),n.a.one?bayWidth(n.a,p.x,p.z,!same):0);};

// Use the surveyed vertices that the renderer actually joins. Walking shortcuts,
// crossing links and grade-separated roads never become drivable connections.
function buildDrivingGraph(){
  const nodes=[],adj=[],ids=new Map(),segments=[];
  function node(q){
    const k=key(q.x,q.z);
    if(!ids.has(k)){ids.set(k,nodes.length);nodes.push([q.x,q.z]);adj.push([]);}
    return ids.get(k);
  }
  // Most stops have one or two exits. Keep short lists compact.
  function connect(from,to,length,seg){
    const row=adj[from],e=[to,length,true,undefined,seg];
    if(!row.length)adj[from]=[e];
    else if(row.length===1)adj[from]=[row[0],e];
    else row.push(e);
  }
  // Cheaply discard open ground before calling the full collision predicate.
  const tile=8,cols=Math.ceil((X1-X0)/tile)+1,rows=Math.ceil((Z1-Z0)/tile)+1;
  const occupied=new Uint8Array(cols*rows);
  function mark([x0,z0,x1,z1]){
    const i0=Math.max(0,Math.floor((x0-X0)/tile)),i1=Math.min(cols-1,Math.floor((x1-X0)/tile));
    for(let j=Math.max(0,Math.floor((z0-Z0)/tile));j<=Math.min(rows-1,Math.floor((z1-Z0)/tile));j++){
      if(i1>=i0)occupied.fill(1,j*cols+i0,j*cols+i1+1);
    }
  }
  for(const b of G.B){
    mark(b.bb);
    for(const w of b.wings||[])if(w.p?.length){
      const xs=w.p.map(p=>p[0]),zs=w.p.map(p=>p[1]);
      mark([Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]);
    }
  }
  function wall(x,z){
    const index=Math.floor((z-Z0)/tile)*cols+Math.floor((x-X0)/tile);
    return occupied[index]&&G.buildingAt(x,z);
  }
  // Test the centre and both sides of a small car against the same walls as
  // the driving physics. Several mapped service roads stop underneath a facade.
  function laneOffset(start,end,direction){
    if(start.a.ow===-direction)return null;
    const preferred=direction*laneCentre(start.a,1);
    const len=end.s-start.s,n=Math.max(1,Math.ceil(len/1.5));
    const dx=end.x-start.x,dz=end.z-start.z,l=Math.hypot(dx,dz)||1;
    const sideX=-dz/l*.88,sideZ=dx/l*.88;
    function clears(offset){
      const ax=start.x+start.nx*offset,az=start.z+start.nz*offset;
      const bx=end.x+end.nx*offset,bz=end.z+end.nz*offset;
      for(let j=0;j<=n;j++){
        const x=ax+(bx-ax)*j/n,z=az+(bz-az)*j/n;
        if(wall(x,z)||wall(x+sideX,z+sideZ)||wall(x-sideX,z-sideZ))return false;
      }
      return true;
    }
    if(clears(preferred))return preferred;
    if(preferred&&clears(preferred*.5))return preferred*.5;
    return preferred&&clears(0)?0:null;
  }
  for(const c of CH){
    const lookup=segments[c.id]=[];
    let i=0,u=node(c.S[0]);
    for(let j=1;j<c.S.length;j++){
      const end=c.S[j];
      if(!end.v)continue;
      const start=c.S[i],v=node(end),length=end.s-start.s;
      const seg={c,u,v,start,end,s0:start.s,s1:end.s};
      for(let k=i;k<j;k++)lookup[k]=seg;
      if(u!==v){
        if(start.a.ow!==-1)connect(u,v,length,seg);
        if(start.a.ow!==1)connect(v,u,length,seg);
      }
      i=j;u=v;
    }
  }
  // A nearby trip only visits a few streets. Test each lane against buildings
  // when the endpoint search or A* first visits it, preserving adjacency order.
  function lanes(seg){
    if(seg.fwd===undefined){
      seg.fwd=laneOffset(seg.start,seg.end,1);seg.rev=laneOffset(seg.start,seg.end,-1);
    }
    return seg;
  }
  const checked=new Uint8Array(nodes.length+2);
  function outgoing(id){
    if(!checked[id]){
      checked[id]=1;
      // The list is private and no temporary trip endpoints have been
      // added yet. Filter once in place, retaining the original tie order.
      const row=adj[id];
      let n=0;
      for(const e of row){
        const seg=lanes(e[4]);
        if((id===seg.u?seg.fwd:seg.rev)!==null)row[n++]=e;
      }
      row.length=n;
    }
    return adj[id];
  }
  // A building can face a one-way stub whose entrance is outside the mapped
  // network. Select the closest stopping street actually reachable from the car.
  const seen=new Uint8Array(nodes.length);
  let oldU,oldV;
  function reachable(u,v){
    if(oldU===u&&oldV===v)return seen;
    oldU=u;oldV=v;seen.fill(0);
    const queue=[];
    for(const n of [u,v])if(n>=0){seen[n]=1;queue.push(n);}
    for(let i=0;i<queue.length;i++)for(const e of outgoing(queue[i])){
      if(!seen[e[0]]){seen[e[0]]=1;queue.push(e[0]);}
    }
    return seen;
  }
  // The last two vertices project an individual request exactly onto its two
  // streets. They are private to this synchronous search, never to pedestrian AI.
  nodes.push([0,0],[0,0]);adj.push([],[]);
  return {nodes,adj,segments,reachable,lanes,outgoing};
}
let drivingGraph;
API.drivingRoute=(ax,az,bx,bz)=>{
  if(!API.ready||![ax,az,bx,bz].every(Number.isFinite))return null;
  const {nodes,adj,segments,reachable,lanes,outgoing}=drivingGraph??=buildDrivingGraph();
  const available=(c,k)=>{const seg=lanes(segments[c.id][k]);return seg.fwd!==null||seg.rev!==null;};
  const exit=window.B303?.parkingExit?.(ax,az);
  const start=nearestSample(exit?.[0]??ax,exit?.[1]??az,35,null,available);
  if(!start)return null;
  const first=segments[start.c.id][start.k],canGoBack=first.rev!==null||start.s===first.s0;
  const canGoAhead=first.fwd!==null||start.s===first.s1;
  function nearestStop(filter){
    for(const radius of [20,60,150]){
      const n=nearestSample(bx,bz,radius,null,filter);if(n)return n;
    }
    return null;
  }
  const street=nearestSample(bx,bz,16,null,available);
  const onLane=street&&street.d<Math.max(.8,street.a.h-.9)&&!G.buildingAt(bx,bz);
  const end=street||nearestStop(available);
  if(!end)return null;
  const last=segments[end.c.id][end.k];
  // Reaching the nearest lane proves it would also win a reachable-only
  // search. A one-way endpoint can be reached without entering its lane.
  const tip=last!==first&&(end.s===last.s0&&last.fwd===null||end.s===last.s1&&last.rev===null);
  if(!tip){
    const route=routeTo(end);
    if(route||onLane)return route;
  }
  const seen=reachable(canGoBack?first.u:-1,canGoAhead?first.v:-1);
  const connected=(c,k)=>{
    const seg=lanes(segments[c.id][k]);
    return seg===first||seg.fwd!==null&&seen[seg.u]||seg.rev!==null&&seen[seg.v];
  };
  if(onLane)return connected(end.c,end.k)?routeTo(end):null;
  const stop=nearestStop(connected);
  return stop?routeTo(stop):null;

  function routeTo(end){
    const last=segments[end.c.id][end.k],source=nodes.length-2,target=source+1;
    const a=at(first.c,start.s),b=at(last.c,end.s);
    nodes[source]=[a.x,a.z];nodes[target]=[b.x,b.z];
    const edge=(u,v,d,seg)=>outgoing(u).push([v,d,true,undefined,seg]);
    const exits=[];
    function arrival(u,d){edge(u,target,d,last);exits.push(u);}
    if(canGoAhead)edge(source,first.v,first.s1-start.s,first);
    if(canGoBack)edge(source,first.u,start.s-first.s0,first);
    if(last.fwd!==null||end.s===last.s0)arrival(last.u,end.s-last.s0);
    if(last.rev!==null||end.s===last.s1)arrival(last.v,last.s1-end.s);
    if(first===last&&(end.s>=start.s&&first.fwd!==null||end.s<=start.s&&first.rev!==null))edge(source,target,Math.abs(end.s-start.s),first);
    try{
      const path=G.astar(source,target,true,nodes,adj,outgoing);
      if(!path)return null;
      const points=[];let distance=0;
      function add(x,z){
        const prev=points[points.length-1],d=prev?Math.hypot(prev[0]-x,prev[1]-z):0;
        if(prev&&d<.01)return;
        distance+=d;points.push([x,z]);
      }
      for(let i=1;i<path.length;i++){
        const u=path[i-1],v=path[i],e=adj[u].find(e=>e[0]===v);
        const seg=e[4],s0=u===source?start.s:u===seg.u?seg.s0:seg.s1;
        const s1=v===target?end.s:v===seg.v?seg.s1:seg.s0;
        if(Math.abs(s1-s0)<.001)continue;
        const offset=s1>s0?seg.fwd:seg.rev;
        for(const s of [s0,s1]){
          const p=at(seg.c,s);
          add(p.x+offset*p.nx,p.z+offset*p.nz);
        }
      }
      if(!points.length)add(b.x,b.z);
      if(points.length===1)points.push(points[0].slice());
      const approach=points[points.length-1];
      return {points,distance,approach,walkDistance:Math.hypot(bx-approach[0],bz-approach[1])};
    }finally{
      adj[source].length=0;
      for(const u of exits)adj[u].pop();
    }
  }
};
API.offsetPath=(pts,lane)=>{if(!pts||pts.length<2)return pts;const out=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  const o=API.laneOffset({ax:a[0],az:a[1],bx:b[0],bz:b[1]},lane);out.push([pts[i][0]-dz*o,pts[i][1]+dx*o].concat(pts[i].slice(2)));}return out;};
function entranceFloor(x,z){
  let y; // Disjoint entrance bounds, except the deck at 75.
  if(z<-100){
    if(z<-345){
      if(x>86&&x<98&&z>-701&&z<-689)y=window.ZoneArts?.poscoStair?.(x,z);
      if(x>137&&x<166&&z>-676&&z<-635)y=window.ZoneSouth?.vetParkingFloor?.(x,z);
      if(x>-140&&x<-67&&z>-524&&z<-429)y=window.MoA?.floorAt?.(x,z);
      if(x>578&&x<594&&z>-428&&z<-414)y=garage917?.surface(x,z);
      if(x>179&&x<189&&z>-422&&z<-413)y=window.ZoneSouth?.administrationSteps?.(x,z);
      if(x>799&&x<841&&z>-394&&z<-349)y=window.ZoneSouth?.cowayFloor?.(x,z);
      // Blend pavers into the path, clear of the foundation.
      if(z>-706&&z<-676&&x>166&&x<186&&vetApronHeight&&!window.ZoneSouth?.off){
        const across=Math.abs(x-172-(z+703)*.32);
        const weight=Math.max(0,Math.min(1,4.15-across,(z+706)/3,(-676-z)/2));
        if(weight>0){
          const ground=gH(x,z);
          return ground+(Math.max(ground,vetApronHeight(x,z))-ground)*weight;
        }
      }
    }else{
      if(x>754&&x<786&&z>-338&&z<-305)y=window.ZoneSouth?.vaccineFloor?.(x,z);
      if(x>146&&x<161&&z>-333&&z<-309)y=window.ZoneHumSoc?.businessCourtFloor?.(x,z);
      if(x>279&&x<294&&z>-315&&z<-299)y=researchGarage?.insideFloor(x,z);
      if(x>34&&x<73&&z>-297&&z<-267)y=window.Museum70?.floorAt?.(x,z);
      if(x>163&&x<189&&z>-243&&z<-216)y=window.SculptureStudios?.floorAt(x,z);
      if(x>227&&x<241&&z>-172&&z<-150)y=window.ZoneArts?.musicPath?.(x,z);
    }
  }else if(z<330){
    if(z<125){
      if(x>605&&x<620&&z>-97&&z<-70)return window.ZoneSouth?.stair906?.(x,z);
      if(x>132&&x<147&&z>-80&&z<-69)y=window.ZoneArts?.art50Floor?.(x,z);
      if(x>-15&&x<23&&z>-64&&z<-32)y=window.ZoneHumSoc?.lawGarageFloor?.(x,z);
      if(x>54&&x<69&&z>-2&&z<12)y=window.LawLib?.entryFloor?.(x,z);
      if(x>392&&x<425&&z>85&&z<122)y=window.ZoneArts?.junctionFloor?.(x,z);
    }else{
      if(x>128&&x<142&&z>126&&z<140)y=window.ZoneHumSoc?.jahaSteps?.(x,z);
      if(x>385&&x<424&&z>141&&z<172)y=window.ZoneArts?.cafeteriaSteps?.(x,z);
      if(x>-22&&x<66&&z>176&&z<265)y=window.AdminHall?.floorAt?.(x,z);
      if(x>410&&x<421&&z>213&&z<231)y=window.ZoneArts?.infoSteps?.(x,z);
      if(x>308&&x<357&&z>235&&z<309)y=window.ZoneArts?.educationPlazaFloor?.(x,z);
    }
  }else if(z<700){
    if(x>361&&x<430&&z>358&&z<428&&window.Pungsan?.ready)y=window.Pungsan.surf(x,z);
    if(x>-42&&x<-30&&z>515&&z<529)y=window.Landmarks?.stairFloor?.(x,z);
    if(animalStair.plan&&animalStair.contains(x,z,0,1))return animalStair.floor(animalStair.distance(x,z));
    if(x>-203&&x<-179&&z>602&&z<607){
      const deck=window.CampusWalkways?.groundDeckHeight?.(x,z,roadSurface);if(deck!=null)return deck;
    }
    if(x>-245&&x<-143&&z>580&&z<646)y=window.B75?.walkingSurface?.(x,z);
    if(x>219&&x<236&&z>623&&z<685)y=window.ZoneNatsci?.walk29?.(x,z);
    if(x>231&&x<252&&z>687&&z<695)y=window.ZoneNatsci?.steps141?.(x,z);
  }else{
    if(x>236&&x<247&&z>708&&z<718)y=window.ZoneNatsci?.southSteps141?.(x,z);
    if(x>411&&x<424&&z>835&&z<842)y=window.ZoneSouth?.bungalowStep?.(x,z);
    if(x>214&&x<233&&z>874&&z<901)y=window.ZoneSouth?.geneticsSteps?.(x,z);
    if(x>134&&x<143&&z>1181&&z<1194)y=window.B300?.stairHeight?.(x,z);
    if(x>=85&&x<=146&&z>=1266&&z<=1498)return window.EngTowers?.surf301?.(x,z);
    if(x>66&&x<73.4&&z>1441&&z<1449)return window.ZoneEng?.entry311Floor?.(x,z);
    if(x>7&&x<16&&z>1469&&z<1494)return window.ZoneEng?.entry310Floor?.(x,z);
  }
  if(y==null&&x>138&&x<175&&z>405&&z<592)y=z<450?window.ZoneNatsci?.steps143?.(x,z):z>568?window.ZoneNatsci?.steps18?.(x,z):null;// 143동과 18동 현관 계단
  if(y!=null)return y;
  if(!(ras(x,z)&(1|4))){
    const steps=window.Landmarks?.stairFloor?.(x,z)??window.CampusWalkways?.groundDeckHeight?.(x,z);
    if(steps!=null)return steps;
    const y=window.Landmarks?.plazaFloor?.(x,z);
    if(y!=null)return Math.max(y,visibleGround(x,z));
    return;
  }
  return window.CampusWalkways?.groundDeckHeight?.(x,z,roadSurface);
}
API.lift=(x,z)=>{if(x<X0||x>X1||z<Z0||z>Z1)return 0;const floor=entranceFloor(x,z);if(floor!=null)return floor-G.hAt(x,z);const landing=corner129Offset(x,z);if(landing!=null)return gH(x,z)+LIFT+landing-G.hAt(x,z);const r=ras(x,z);if(!(r&(1|4)))return visibleGround(x,z)-G.hAt(x,z);return gH(x,z)-G.hAt(x,z)+LIFT+calmingHeight(x,z)+((r&4)&&!(r&8)?CURB:0);};
// 차가 밟는 높이: 도로 메시와 같은 식(땅 메시 삼각형 + LIFT). 연석은 넣지 않고(차도 위), 도로 밖도 끊김 없이 이어진다
API.vehH=(x,z)=>{
  if(x> -15&&x<23&&z> -64&&z< -32){const y=window.ZoneHumSoc?.lawGarageFloor?.(x,z);if(y!=null)return y;}
  return (x>279&&x<294&&z> -315&&z< -299?researchGarage?.insideFloor(x,z):undefined)??garage917?.surface(x,z)??(gH(x,z)+LIFT+calmingHeight(x,z));
};
{
  const s=animalStair;
  // The stone landings meet the kerb on a crossfall. Match the first and last
  // risers at their actual edges, and follow the road grade on each landing.
  s.low=API.vehH(...s.start);s.high=API.vehH(...s.end);
  const n=Math.max(1,Math.round((s.high-s.low)/.165));
  s.plan={n,d:s.length/n,rise:(s.high-s.low)/n};
  s.floor=t=>t<0||t>s.length?API.vehH(...s.point(t)):
    s.low+Math.min(n,Math.floor(t/s.plan.d)+1)*s.plan.rise;
}
// 사람, 킥보드가 밟는 높이: 도로, 인도면 그 윗면(인도는 연석 높이), 아니면 땅 메시
function roadSurface(x,z){const water=falls?.walkHeight?.(x,z)??pond?.walkHeight?.(x,z);if(water!=null)return water;if(window.EastRoadDetails?.medianAt(x,z))return visibleGround(x,z)+.135;const landing=corner129Offset(x,z);if(landing!=null)return gH(x,z)+LIFT+landing;const r=ras(x,z);if(!(r&(1|4)))return visibleGround(x,z);return gH(x,z)+LIFT+calmingHeight(x,z)+((r&4)&&!(r&8)?CURB:0);}
API.surfaceH=(x,z)=>x<X0||x>X1||z<Z0||z>Z1?G.hAt(x,z):window.EastRoadDetails?.rampHeight?.(x,z)??entranceFloor(x,z)??roadSurface(x,z);
// The metre-wide road mask can straddle a kerb. Only surveyed fixtures
// with an explicit support use this lookup. A raised crossing stays raised.
API.fixtureH=(x,z,foot)=>foot==="road"?API.vehH(x,z):foot==="ground"?visibleGround(x,z):
  // Lowered kerbs use the measured deck offset above the terrain, in cm.
  foot==="curb"?visibleGround(x,z)+LIFT+CURB:Number.isInteger(foot)?visibleGround(x,z)+foot/100:API.surfaceH(x,z);
// Compatibility for consumers of the former blanket road-lift field.
API.raise=()=>0;
API.treeSpots=use=>{
  const spots=[];
  for(const t of TREES_){
    if(use!=="grate")spots.push([t.x,t.z]);
    else if(!t.narrow)spots.push([t.x,t.z,t.ux,t.uz,t.y,treePitHalf]);
  }
  return spots;
};
// 길거리 소품(streetscape.js)용 읽기 전용 자료: 사슬(표본 x,z,s,tx,tz,nx,nz,a), 인도 줄(RUNS), 교차로, 과속방지턱 자리
API.nearestRoadVertex=(x,z,maxD,out={})=>nearestSample(x,z,maxD,null,null,out);
API.packWalkSamples=function*(save){
  for(const r of RUNS){
    yield;
    for(const k of ["pts","ids"])if(r[k]?.length>=10)
      Object.defineProperty(r,k,{get:save(r[k],k)});
  }
};
API.chains=()=>CH;API.runs=()=>RUNS;API.junctions=()=>[...JUN.values()];API.bumps=()=>BUMPS;
API.groundHeight=visibleGround;API._dbg={get RAS(){return RAS.inspect();},roadCells:{cell:RAS.cell,next:RAS.next},RW_,RH_,X0,Z0,root};
const campusParking=[[138,358,libraryStalls],[239,-167,lectureStalls],[300,682,instrumentStalls]];
if(window.EngineeringRoads){
  const roadside=[];
  // The south shoulder beside 130/133 has parallel parking. Keep the crossing,
  // traffic calming and the access from the lower car park clear.
  for(const x of [-58,-51,-12,-5,3,10,19,30,42,51,61,72]){
    const n=nearestSample(x,x<30?898:897.8+(x-25)*.31,12,(c,k)=>c.S[k].a.i===284);
    if(!n||cwNear(n.c,n.s,6))continue;
    const p=at(n.c,n.s),side=Math.sign(p.nz),o=(p.a.h-1.08)*side;
    roadside.push({x:p.x+p.nx*o,z:p.z+p.nz*o,ry:Math.atan2(p.tx,p.tz)});
  }
  campusParking.push([16,899,roadside],[22,1456,EngineeringRoads.stalls310]);
}
for(const [cx,cz,stalls] of campusParking){
  if(!stalls.length||!window.AssetLib?.near)continue;
  AssetLib.near(cx,cz,190,()=>{
    const cars=stalls.map(p=>{
      const dx=Math.sin(p.ry),dz=Math.cos(p.ry),h=API.surfaceH;
      const pitch=Math.atan2(h(p.x+dx,p.z+dz)-h(p.x-dx,p.z-dz),2);
      return {...p,y:h(p.x,p.z)+.04,rx:-pitch};
    });
    CampusCars.place(root,cars,!LOW,undefined,()=>{
      const p=G.camera.position,entryRadius=300;
      return entryRadius+Math.hypot(p.x-cx,p.z-cz);
    });
  });
}
installTerrain?.();G.scene.add(root);API.root=root;
API.stats={chains:CH.length,junctions:JUN.size,corners:corners.filter(c=>!c.straight).length,crossings:CW.length,osmCrossings:CW.filter(o=>o.src==="osm").length,signals:SIG.length,sidewalkRuns:RUNS.length,
  sidewalkKm:+(RUNS.reduce((s,R)=>s+R.pts[R.pts.length-1].s-R.pts[0].s,0)/1000).toFixed(1),decals:nDec,bumps:nBump,patches:nPatch,bridgeRailMeters:Math.round(railMeters),parkingLots:nPark,busStops:nBus,edgeKm:+(edgeMetres/1000).toFixed(1),edgeCorners,edgeTriangles,trees:TREES_.length,hiddenForestTrees:hidden,
  smooth:SMS.stats||null,verts,chunks:chunks.size,graph:gStat,fitMs:pavementFitMs,paintedCells:painted,ms:Math.round(clock()-t0)};
}
// Road grades and navigation initialize before dependent buildings. Yield to input and
// painting between batches, then publish the full road network and terrain together.
async function prepare(g){
  let spent=0,resumed=performance.now(),peak=0,slices=0;
  const began=resumed,clock=()=>spent+performance.now()-resumed;
  const trace=window.Prof&&(Prof.on||qs.get("traceBuilds")==="1");
  const work=start(g,clock),budget=window.BuildQueue?.off?Infinity:(LOW?6:8);
  const gl=g.renderer?.getContext?.();
  try{
    for(;;){
      // A shore or ramp height may still be backed only by the old device.
      // MemDiet forwards this event to the canvas after the copies are ready.
      while(gl?.canvas&&(window.__gwCtxLost||gl.isContextLost()))
        await new Promise(done=>gl.canvas.addEventListener("webglcontextrestored",done,{once:true}));
      resumed=performance.now();
      let part;
      do{part=work.next();}while(!part.done&&performance.now()-resumed<budget);
      const duration=performance.now()-resumed;spent+=duration;peak=Math.max(peak,duration);slices++;
      if(trace)Prof.spans.push(["bq:Roads",resumed,duration]);
      if(part.done)break;
      if(window.scheduler?.yield)await window.scheduler.yield();
      else await new Promise(resolve=>setTimeout(resolve,0));
    }
    Object.assign(API.stats,{slices,maxSliceMs:+peak.toFixed(1),wallMs:Math.round(performance.now()-began)});
    API.ready=true;
    while(RQ.length){const fn=RQ.shift();try{fn(API);}catch(e){console.warn("[ROADS] whenReady",e);}}
  }catch(e){console.warn("[ROADS]",e);API.ready=true;API.error=String(e);}
}
// A slow download can finish after the first minute. Check less often then,
// but still start the road builder exactly once when the game exists.
(function wait(n){
  const G=window.__g;
  if(G&&G.scene&&G.D&&G.NODES&&G.hAt)prepare(G);
  else setTimeout(()=>wait(n+1),n<600?100:1000);
})(0);
})();
