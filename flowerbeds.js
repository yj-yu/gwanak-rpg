/* flowerbeds.js — 초록 둔덕 정리 + 계절 꽃 화단 (2026-11-29, 화단 스레드)
   사용자: "아직 여기 초록 언덕들도 해결 안됐어. 이것들도 처리하고, 화단은 여러 색으로 이쁘게 세팅하자"
   1) 정리(sweep): 씬에서 낮고 둥근 초록 덩어리(덤불, 잔디 둔덕, 조경 마운드: 초록색, 높이 1.8m 이하, 높이/폭 0.9 미만,
      바닥이 땅 가까이)를 찾아, 차도, 인도, 횡단보도, 주차장(Roads.blocked)이나 랜드마크 광장(Landmarks cull 다각형) 위면 숨기고,
      잔디(지형) 위면 땅에 붙게 낮게 누른다(바닥 = 땅 -4cm, 높이 = 폭의 22% 안팎, 최대 0.45m).
      zone-assets(인문대 화단 등, 따로 계절 처리), roads, 숲 나무(큰 InstancedMesh), 풀(render.js), 움직이는 것은 건드리지 않는다.
   2) 교통섬, 중앙 분리대 화단: roads.js 래스터에서 차도로 둘러싸인 작은 땅(4~600m², 주요 도로에 닿음)을 찾아
      회색 화강암 경계석 + 흙 테두리 + 계절 꽃(줄무늬 또는 군락)으로 바꾼다. 캠퍼스 전체.
   3) 다른 모듈의 화단(landmarks.js 정문 광장 화단 상자 등)은 window.__flowerBedQ 에 {x,z,ry,w,d,y} 로 넣으면 꽃만 심는다.
   계절: document.body.dataset.season(tour.js) → 없으면 게임 날짜(다른 모듈과 같은 식).
     봄 철쭉 분홍, 빨강, 개나리 노랑, 튤립 / 여름 수국, 페튜니아 / 가을 국화, 코스모스 / 겨울 꽃 대신 낮은 회양목 + 눈.
   그리기 호출: 경계석 1 + 흙 1 + 잎(회양목) 1 + 꽃 1 = InstancedMesh 4개(색은 instanceColor). 휴대폰은 꽃 수를 줄인다.
   ?beds=0 끄기. API: window.FlowerBeds = {ready, stats, sweep(), season(), apply(s)} */
(function(){
"use strict";
if(typeof window==="undefined"){module.exports={roadIslands};return;}
const QS=new URLSearchParams(location.search);
if(QS.get("beds")==="0"){window.FlowerBeds={off:true,ready:true,stats:{}};return;}
const API=window.FlowerBeds={ready:false,stats:{hidden:0,flattened:0,islands:0,cells:0,flowers:0,planters:0,sweeps:0}};
const t0=performance.now();
function boot(){const G=window.__g,R=window.Roads,el=performance.now()-t0;
  if(!G||!G.scene||!G.hAt||!window.THREE)return setTimeout(boot,500);
  if(!(R&&(R.ready||R.off))&&el<40000)return setTimeout(boot,500);
  if(!(window.Landmarks&&(Landmarks.ready||Landmarks.off))&&el<40000)return setTimeout(boot,500);
  function* start(){
    try{yield* build(G,R&&R.ready&&!R.off&&R._dbg?R:null);}
    catch(e){console.warn("[BEDS]",e);API.error=String(e&&e.stack||e);}
    API.ready=true;
    // 늦게 생기는 소품(placement-fix 가 옮긴 것, 지연 로드)까지: 휴대폰은 전체 씬 순회 부담을 줄여 두 번만
    for(const ms of (MOBILE?[4000,16000]:[3000,12000,30000,60000]))setTimeout(scheduleSweep,ms);}
  const run=()=>scheduleSteps("FLOWERBEDS.plant",start());
  if(window.BuildQueue)BuildQueue.add("FLOWERBEDS",run,{x:-100,z:-200});else run();}
setTimeout(boot,1500);

const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const LOW=(window.GFX&&GFX.tier==="low")||MOBILE||/[?&]gfx=low/.test(location.search);

/* ───────── 계절 꽃 색 ───────── */
const PAL={
  spring:{fl:[["#f06aa8","#e0458f","#f59ac4"],["#d62b3a","#e8434f"],["#f4d03f","#f7dc6f","#f1c40f"],["#ff5a36","#ffd23f","#ffffff","#c94bd6"]],leaf:"#5f9a45"},// 철쭉 분홍, 철쭉 빨강, 개나리, 튤립
  summer:{fl:[["#6f8fe0","#8fa8f0","#9b7fd1"],["#b9a0e6","#7fb0ee","#e39ad0"],["#d1307a","#8e3bb3","#ff6f91"],["#ffffff","#f06292","#ff8fb1"]],leaf:"#3f7a35"},// 수국 두 가지, 페튜니아 두 가지
  autumn:{fl:[["#f1c40f","#f5d76e"],["#e67e22","#d35400"],["#b33a3a","#8e2b3a"],["#f29cc2","#d94f8a","#ffffff"]],leaf:"#5d7334"},// 국화 노랑, 주황, 자주, 코스모스
  winter:{fl:[],leaf:"#3e5a35"}};
const monthSeason=G=>{try{const m=new Date(2026,2,2+G.dayIdx()).getMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}catch(e){return "spring";}};
const seasonNow=G=>document.body.dataset.season||monthSeason(G);

let sd=9173;const rnd=()=>{sd=(sd*16807)%2147483647;return (sd-1)/2147483646;};
const hash=(a,b)=>{let h=(a*73856093)^(b*19349663);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};

/* ───────── 1) 초록 둔덕 정리 ───────── */
function scheduleSteps(name,steps){
  const advance=deadline=>{
    do{if(steps.next().done)return true;}while(performance.now()<deadline);
    return false;
  };
  if(window.BuildQueue?.slices)BuildQueue.slices(name,advance);
  else advance(Infinity);
}

const colorAverages=new WeakMap();
function averageColor(a){
  const version=a.version??a.data?.version;
  const cached=colorAverages.get(a);
  if(cached&&cached.version===version)return cached.rgb;
  let r=0,g=0,b=0,k=0;
  const data=a.isInterleavedBufferAttribute?a.data:a,diet=window.MemDiet;
  const step=Math.max(1,Math.floor(a.count/300)),buf=diet?.batchView?.(data)??data.array;
  if(!a.isInterleavedBufferAttribute&&(buf instanceof Uint8Array||buf instanceof Float32Array)){
    const divisor=a.normalized&&buf instanceof Uint8Array?255:1;
    for(let i=0;i<a.count;i+=step){
      const j=i*a.itemSize;r+=buf[j]/divisor;g+=buf[j+1]/divisor;b+=buf[j+2]/divisor;k++;
    }
  }else{
    // Keep Three's half-float, normalisation and stride handling on the borrowed view.
    let src=a;
    if(diet?.slim?.(data)){
      const view=Object.create(data,{array:{value:buf}});
      src=data===a?view:Object.create(a,{data:{value:view}});
    }
    for(let i=0;i<a.count;i+=step){r+=src.getX(i);g+=src.getY(i);b+=src.getZ(i);k++;}
  }
  const rgb=[r/k,g/k,b/k];colorAverages.set(a,{version,rgb});return rgb;
}

const SKIPN=/^(roads|zone-assets|za-|lm-steps|beds-)/;
function* sweep(G,R){if(!R||!R.ready||R.off)R=null;const T=THREE;API.stats.sweeps++;
  const LMS=(window.Landmarks&&Landmarks._dbg&&Landmarks._dbg.LMS)||[];const plazas=[];for(const st of LMS)for(const c of (st.cull||[]))if(c&&c.P&&c.P.length>2)plazas.push(c.P);
  const pip=(x,z,P)=>{let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])ins=!ins;}return ins;};
  const bounds=plazas.map(P=>{
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for(const [x,z] of P){minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z);}
    return {P,minX,minZ,maxX,maxZ};
  });
  function paved(x,z,pad=.2){
    if(R&&R.blocked(x,z,pad))return true;
    for(const b of bounds)if(x>=b.minX&&z>=b.minZ&&x<=b.maxX&&z<=b.maxZ&&pip(x,z,b.P))return true;
    return false;
  }
  const gH=(R&&R.groundHeight)||G.hAt;
  // The walk prunes these roots together with their descendants.
  const skip=new Set();const mark=o=>{if(o)skip.add(o);};
  for(const n of G.npcs||[])mark(n.obj);for(const b of G.buses||[])mark(b.mesh);for(const b of G.B||[])mark(b.mesh);try{mark(G.P.obj||G.P.mesh);}catch(e){}
  const c=new T.Color(),m4=new T.Matrix4(),box=new T.Box3(),pos=new T.Vector3(),q=new T.Quaternion(),scl=new T.Vector3(),Z=new T.Matrix4().makeScale(0,0,0);
  const green=(r,g,b)=>g>r*1.08&&g>b*1.15&&g>0.12;
  const white=[1,1,1],vertexColor=(o,mat)=>mat.vertexColors&&o.geometry.attributes.color?averageColor(o.geometry.attributes.color):white;
  // 둔덕꼴인가: 낮고 넓고 바닥이 땅 가까이
  const mound=(w,h)=>h>=0.06&&h<=1.8&&w>=0.3&&w<=10&&h/w<0.9;
  const want=(x,z,w,h)=>{// 남길 때의 목표 높이(바닥은 땅 -4cm)
    return Math.min(h,Math.max(0.12,Math.min(0.45,w*0.22)));};
  const vegs={};
  // Depth-first, as before. Only update the ancestors of eligible meshes.
  const stack=G.scene.children.slice().reverse();let visited=0;
  while(stack.length){
    if(++visited%64===0)yield;
    const o=stack.pop();
    if(!o.visible||skip.has(o)||SKIPN.test(o.name)||o.userData.gwGrass||o.userData.gwImp||o.userData.bedsDone)continue;
    if(o.isInstancedMesh){
      if(o.count>=300&&o.castShadow)continue;
      if(/^veg-/.test(o.name)){(vegs[o.name]??=[]).push(o);continue;}
      if(o.instanceMatrix.usage!==T.DynamicDrawUsage)yield* doIM(o);
    }else if(o.isMesh&&!o.children.length)doMesh(o);
    else for(let i=o.children.length-1;i>=0;i--)stack.push(o.children[i]);
  }
  function colOf(o){const mat=Array.isArray(o.material)?o.material[0]:o.material;if(!mat||!mat.color||mat.map)return null;const vc=vertexColor(o,mat);return [mat.color.r*vc[0],mat.color.g*vc[1],mat.color.b*vc[2]];}
  function doMesh(o){const cc=colOf(o);if(!cc||!green(...cc))return;o.updateWorldMatrix(true,false);box.setFromObject(o);const w=Math.max(box.max.x-box.min.x,box.max.z-box.min.z),h=box.max.y-box.min.y;
    if(!mound(w,h))return;
    const x=(box.min.x+box.max.x)/2,z=(box.min.z+box.max.z)/2,g=gH(x,z),up=box.min.y-g;if(!(up>-.6&&up<.7))return;
    if(paved(x,z)){o.visible=false;API.stats.hidden++;o.userData.bedsDone=1;return;}
    const nh=want(x,z,w,h);if(nh<h-0.02||Math.abs(up+0.04)>0.06){const k=nh/h;// 월드 y 축으로 누르고 바닥을 땅에
      const par=o.parent;o.scale.y*=k;o.updateMatrixWorld(true);box.setFromObject(o);const dy=(g-0.04)-box.min.y;
      const wp=o.getWorldPosition(pos);wp.y+=dy;if(par)par.worldToLocal(wp);o.position.copy(wp);API.stats.flattened++;}
    o.userData.bedsDone=1;}
  function* doIM(o){const mat=Array.isArray(o.material)?o.material[0]:o.material;if(!mat||!mat.color||mat.map)return;const vc=vertexColor(o,mat);
    const red=mat.color.r*vc[0],grn=mat.color.g*vc[1],blue=mat.color.b*vc[2];
    if(!o.instanceColor&&!green(red,grn,blue)){o.userData.bedsDone=1;return;}
    o.updateWorldMatrix(true,false);
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const gb=o.geometry.boundingBox;let ch=false;
    for(let i=0;i<o.count;i++){if(i%64===0)yield;o.getMatrixAt(i,m4);const e=m4.elements;if(Math.abs(e[0])+Math.abs(e[5])+Math.abs(e[10])<1e-6)continue;
      let r=red,g=grn,b=blue;if(o.instanceColor){o.getColorAt(i,c);r*=c.r;g*=c.g;b*=c.b;}if(!green(r,g,b))continue;
      box.copy(gb).applyMatrix4(m4).applyMatrix4(o.matrixWorld);const w=Math.max(box.max.x-box.min.x,box.max.z-box.min.z),h=box.max.y-box.min.y;
      if(!mound(w,h))continue;
      const x=(box.min.x+box.max.x)/2,z=(box.min.z+box.max.z)/2,gg=gH(x,z),up=box.min.y-gg;if(!(up>-.6&&up<.7))continue;
      if(paved(x,z)){o.setMatrixAt(i,Z);ch=true;API.stats.hidden++;continue;}
      const nh=want(x,z,w,h);if(nh<h-0.02||Math.abs(up+0.04)>0.06){m4.decompose(pos,q,scl);const k=nh/h;scl.y*=k;// 부모가 회전 없는 씬 바로 밑이라 보고 로컬 y 로 누른다
        const sy=o.matrixWorld.elements[5]||1;const newMin=(gb.min.y*scl.y+pos.y)*sy+o.matrixWorld.elements[13];pos.y+=((gg-0.04)-newMin)/sy;m4.compose(pos,q,scl);o.setMatrixAt(i,m4);ch=true;API.stats.flattened++;}}
    if(ch){o.instanceMatrix.needsUpdate=true;if(o.boundingSphere)o.computeBoundingSphere();}o.userData.bedsDone=1;}
  // assets.js Kenney 식생(veg-바위, 덤불, 풀, 꽃): 재질마다 InstancedMesh 가 따로라 같은 이름끼리 같은 번호를 함께 다룬다.
  // 차도, 인도, 광장(과 둘레 반경+1m) 위면 숨기고, 잔디 위면 땅에 붙게 낮게(이끼 낀 큰 바위가 반구로 솟던 것)
  for(const nm in vegs){const ims=vegs[nm];if(ims[0].userData.bedsDone)continue;const n=Math.min(...ims.map(m=>m.count));
    let lmin=1e9,lmax=-1e9,lw=0;for(const m of ims){if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;lmin=Math.min(lmin,b.min.y);lmax=Math.max(lmax,b.max.y);lw=Math.max(lw,b.max.x-b.min.x,b.max.z-b.min.z);}
    const flower=/flower/.test(nm);
    for(let i=0;i<n;i++){if(i%64===0)yield;ims[0].getMatrixAt(i,m4);const e=m4.elements;if(Math.abs(e[0])+Math.abs(e[5])+Math.abs(e[10])<1e-6)continue;m4.decompose(pos,q,scl);
      const x=pos.x,z=pos.z,w=lw*Math.max(scl.x,scl.z),h=(lmax-lmin)*scl.y;
      if(paved(x,z,Math.max(.2,Math.min(4,w/2+1)))){for(const m of ims)m.setMatrixAt(i,Z);API.stats.hidden++;continue;}
      if(flower)continue;const nh=Math.min(h,Math.max(0.2,Math.min(0.55,w*0.16)));const k=nh/h;scl.y*=k;pos.y=(gH(x,z)-0.05)-lmin*scl.y;m4.compose(pos,q,scl);for(const m of ims)m.setMatrixAt(i,m4);if(k<0.98)API.stats.flattened++;}
    for(const m of ims){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();m.userData.bedsDone=1;}}}
let sweepPass=null,repeatSweep=false;
function* sweepPending(){
  try{do{repeatSweep=false;yield* sweep(window.__g,window.Roads);}while(repeatSweep);}
  finally{sweepPass=null;}
}
function scheduleSweep(){
  if(!window.__g)return;
  if(sweepPass){repeatSweep=true;return;}
  const pass=sweepPass=sweepPending();
  scheduleSteps("FLOWERBEDS.sweep",pass);
}
// Preserve the synchronous inspection API and include anything added mid-pass.
API.sweep=()=>{
  if(window.__g){
    if(sweepPass)repeatSweep=true;
    const pass=sweepPass||sweepPending();while(!pass.next().done){}
  }
  return API.stats;
};

/* ───────── 2) 화단 만들기 ───────── */
// The first cell of an enclosed four-connected region has pavement above and
// to its left. Start there in row-major order to preserve the planting seed.
function* roadIslands(raster,width,height,sliced=false){
  const size=width*height,read=raster.cell||((i,j)=>raster[j*width+i]);
  const advance=raster.next||(i=>i);
  // Unseen -> queued -> finished. Both transitions only set bits, so four
  // cells share a byte without touching the road mask or adjacent searches.
  const seen=new Uint8Array(Math.ceil(size/4));
  const state=k=>(seen[k>>2]>>((k&3)*2))&3;
  const mark=(k,value)=>{seen[k>>2]|=value<<((k&3)*2);};
  const limit=600,queue=new Uint32Array(limit);
  const paved=13,majorRoad=2,queued=1,finished=3;
  for(let row=1;row<height-1;row++){
    if(sliced&&row%4===0)yield null;
    // Test the paved left neighbour first. The island itself can begin in
    // an empty tile even when its left edge is at the end of a stored tile.
    for(let i=advance(0,row);i<width-2;i=advance(i+1,row)){
      if(!(read(i,row)&paved)||(read(i+1,row)&paved)||!(read(i+1,row-1)&paved))continue;
      const seed=row*width+i+1;
      if(state(seed))continue;
      // Stay near the seed so adjacent searches quickly hit a rejected area.
      queue[0]=seed;mark(seed,queued);
      let first=0,last=1,closed=true,major=0,edge=0;
      while(first<last&&closed){
        const k=queue[first++];
        const x=k%width;
        if(k<width||k>=size-width||x===0||x===width-1){closed=false;break;}
        for(let d=0;d<4;d++){
          const next=d===0?k-1:d===1?k+1:d===2?k-width:k+width;
          const bits=read(next%width,(next/width)|0);
          if(bits&paved){edge++;if(bits&majorRoad)major++;continue;}
          const prev=state(next);
          if(prev===finished){closed=false;break;}
          if(!prev){
            if(last===limit){closed=false;break;}
            mark(next,queued);queue[last++]=next;
          }
        }
      }
      if(!closed||last<4||major<edge*.3){
        for(let i=0;i<last;i++)mark(queue[i],finished);
        continue;
      }
      // Only an accepted island needs the original depth-first planting order.
      // Its cells are exactly the ones still marked queued. Reuse the buffer.
      const members=[],steps=[-1,1,-width,width];
      let top=1;
      mark(seed,finished);
      while(top){
        const k=queue[--top];members.push(k);
        for(const step of steps){
          const next=k+step;
          if(state(next)===queued){mark(next,finished);queue[top++]=next;}
        }
      }
      yield members;
    }
  }
}
function* build(G,R){const T=THREE,scene=G.scene,gH=(R&&R.groundHeight)||G.hAt;
  const cells=[];// [x,z,kind] 화단 칸(0.5m) 가운데
  const curbs=[];// [x,z,y,ry,len]
  const plant=[];// 꽃/잎 자리 [x,y,z,s,band,bedId,kind(0 꽃 1 잎)]
  let bedId=0;
  // 2-1) 교통섬, 중앙 분리대: 1m 래스터에서 차도/인도/횡단보도(13)로 둘러싸인 작은 땅
  if(R){const D=R._dbg,RAS=D.roadCells||D.RAS,W=D.RW_,H=D.RH_,X0=D.X0,Z0=D.Z0;
    const LMS=(window.Landmarks&&Landmarks._dbg&&Landmarks._dbg.LMS)||[];const plazas=[];for(const st of LMS)for(const c of (st.cull||[]))if(c&&c.P&&c.P.length>2)plazas.push(c.P);
    const pip=(x,z,P)=>{let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])ins=!ins;}return ins;};
    for(const mem of roadIslands(RAS,W,H,true)){
      yield;
      if(!mem)continue;
      const n=mem.length;
      // 건물, 광장 안은 빼고, 섬의 가운데가 차도 쪽 래스터와 맞는지
      let sx=0,sz=0;for(const k of mem){sx+=k%W;sz+=(k/W)|0;}const cx=X0+sx/n+0.5,cz=Z0+sz/n+0.5;
      if(G.buildingAt&&G.buildingAt(cx,cz,1))continue;if(plazas.some(P=>pip(cx,cz,P)))continue;
      // 0.5m 칸으로 나눠서, 칸 가운데에서 0.6m 안에 포장(13)이 없는 칸만 화단(연석에서 띄움). 큰 섬(70m² 넘음)은 가장자리 띠(폭 약 1.6m)만, 가운데는 잔디
      const set=new Set(),key=(a,b)=>a+","+b;const id=bedId++;
      let processed=0;
      for(const k of mem){if(++processed%32===0)yield;const i=k%W,j=(k/W)|0;for(const [ox,oz] of [[0.25,0.25],[0.75,0.25],[0.25,0.75],[0.75,0.75]]){const x=X0+i+ox,z=Z0+j+oz;if(R.blocked(x,z,0.6))continue;if(n>70&&!R.blocked(x,z,2.2))continue;set.add(key(Math.round((x-0.25)*2),Math.round((z-0.25)*2)));}}
      if(set.size<4)continue;API.stats.islands++;(API.stats.at=API.stats.at||[]).length<12&&API.stats.at.push([Math.round(cx),Math.round(cz),set.size]);
      const long=n>40;// 긴 분리대는 줄무늬, 작은 섬은 군락
      // 주축(줄무늬 방향)
      let ax=1,az=0;{let xx=0,zz=0,xz=0;for(const k of mem){const dx=X0+k%W+0.5-cx,dz=Z0+((k/W)|0)+0.5-cz;xx+=dx*dx;zz+=dz*dz;xz+=dx*dz;}const th=0.5*Math.atan2(2*xz,xx-zz);ax=Math.cos(th);az=Math.sin(th);}
      for(const s2 of set){if(++processed%64===0)yield;const [a,b]=s2.split(",").map(Number);const x=a/2+0.25,z=b/2+0.25,y=gH(x,z);cells.push([x,z,y]);
        // 경계석: 이웃 칸이 화단이 아니면 그 변에
        for(const [da,db,ry] of [[1,0,Math.PI/2],[-1,0,Math.PI/2],[0,1,0],[0,-1,0]]){if(set.has(key(a+da,b+db)))continue;const ex=x+da*0.25,ez=z+db*0.25;curbs.push([ex,ez,gH(ex,ez),ry]);}
        // 꽃: 칸마다 2~4송이(군락 또는 줄무늬 띠)
        const u=(x-cx)*az-(z-cz)*ax;const band=long?Math.floor(u/1.3+100)%4:Math.floor(hash(Math.floor(x/1.6),Math.floor(z/1.6))*4);
        const edgeCell=[[1,0],[-1,0],[0,1],[0,-1]].some(([da,db])=>!set.has(key(a+da,b+db)));
        const nf=edgeCell?1:(LOW?2:3);for(let f=0;f<nf;f++){const fx=x+(rnd()-0.5)*0.42,fz=z+(rnd()-0.5)*0.42;plant.push([fx,gH(fx,fz),fz,0.8+rnd()*0.5,edgeCell?-1:band,id,edgeCell?1:0]);}}
      if(API.stats.islands>400)break;}
    API.stats.cells=cells.length;}
  // 2-2) 다른 모듈이 맡긴 화단 상자(꽃만): {x,z,ry,w,d,y}
  const Q=window.__flowerBedQ||[];for(const b of Q){yield;API.stats.planters++;const id=bedId++;const ca=Math.cos(b.ry||0),sa=Math.sin(b.ry||0);const nx=Math.max(1,Math.round(b.w/0.32)),nz=Math.max(1,Math.round(b.d/0.32));
    for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const lx=(i+0.5)/nx*b.w-b.w/2+(rnd()-0.5)*0.12,lz=(k+0.5)/nz*b.d-b.d/2+(rnd()-0.5)*0.12;const x=b.x+lx*ca+lz*sa,z=b.z-lx*sa+lz*ca;
      const edge=i===0||i===nx-1;const band=Math.floor((lz+b.d/2)/1.1)%4;plant.push([x,b.y,z,0.85+rnd()*0.4,edge?-1:band,id,edge?1:0]);}}
  if(!cells.length&&!plant.length){API.stats.ms=Math.round(performance.now()-t0);return;}
  // ── 메시: 경계석(화강암), 흙, 잎, 꽃 ──
  const root=new T.Group();root.name="beds-root";root.userData.__pfDone=1;
  const o3=new T.Object3D();
  const curbG=new T.BoxGeometry(0.5,0.2,0.12);curbG.translate(0,0.06,0);
  const curbM=new T.InstancedMesh(curbG,new T.MeshLambertMaterial({color:"#a9a59c"}),Math.max(1,curbs.length));
  curbs.forEach((c,i)=>{o3.position.set(c[0],c[2],c[1]);o3.rotation.set(0,c[3],0);o3.scale.set(1,1,1);o3.updateMatrix();curbM.setMatrixAt(i,o3.matrix);});curbM.count=curbs.length;
  const soilG=new T.BoxGeometry(0.5,0.12,0.5);soilG.translate(0,0.0,0);
  const soilM=new T.InstancedMesh(soilG,new T.MeshLambertMaterial({color:"#ffffff"}),Math.max(1,cells.length));
  cells.forEach((c,i)=>{o3.position.set(c[0],c[2],c[1]);o3.rotation.set(0,0,0);o3.scale.set(1,1,1);o3.updateMatrix();soilM.setMatrixAt(i,o3.matrix);});soilM.count=cells.length;
  const leafG=new T.IcosahedronGeometry(0.5,0);leafG.translate(0,0.5,0);
  const flG=new T.IcosahedronGeometry(0.5,0);flG.translate(0,0.5,0);
  // 잎과 꽃은 사진 잎 카드(nature-kit.js). 아직 안 읽혔으면 예전 다면체
  const kit=window.NatureKit?.tuftGeo?window.NatureKit:null,flat=()=>new T.MeshLambertMaterial({color:"#ffffff",flatShading:true}),card=kit&&kit.leafMat();
  const leafM=new T.InstancedMesh(kit?kit.tuftGeo(false):leafG,card||flat(),Math.max(1,plant.length));
  const flM=new T.InstancedMesh(kit?kit.tuftGeo(true):flG,card||flat(),Math.max(1,plant.length));
  leafM.count=flM.count=plant.length;API.stats.flowers=plant.length;
  for(const m of [curbM,soilM,leafM,flM]){m.receiveShadow=true;m.castShadow=false;root.add(m);}
  curbM.name="beds-curb";soilM.name="beds-soil";leafM.name="beds-leaf";flM.name="beds-flower";
  scene.add(root);API.root=root;
  const col=new T.Color(),c2=new T.Color();
  function apply(s){const P=PAL[s]||PAL.spring;const win=s==="winter";let r0=sd;sd=4242;
    plant.forEach((p,i)=>{const [x,y,z,sc,band,id,kind]=p;
      // 잎(아래): 겨울엔 회양목처럼 둥글고 낮게, 그 밖엔 꽃 아래 잎 덤불
      const lh=win?0.32:0.16,lw=win?0.5:0.34;o3.position.set(x,y+0.02,z);o3.rotation.set(0,hash(i,7)*6.28,0);o3.scale.set(lw*sc,lh*sc,lw*sc);o3.updateMatrix();leafM.setMatrixAt(i,o3.matrix);
      col.set(P.leaf).offsetHSL((hash(i,3)-0.5)*0.03,0,(hash(i,5)-0.5)*0.06);if(win)col.lerp(c2.set("#f2f6fa"),hash(i,9)<0.6?0.55:0.3);if(kit)col.multiplyScalar(2.2);leafM.setColorAt(i,col);// 잎 사진에 곱해지므로 밝게
      // 꽃(위): 띠/군락 색, 가장자리(-1)는 잎만. 겨울은 꽃 없음
      if(win||band<0||!P.fl.length){o3.scale.set(0,0,0);o3.updateMatrix();flM.setMatrixAt(i,o3.matrix);flM.setColorAt(i,col.set("#ffffff"));return;}
      const grp=P.fl[(band+id)%P.fl.length];const hk=hash(i,11);col.set(hk<0.72?grp[0]:grp[1+Math.floor((hk-0.72)/0.28*(grp.length-1))]||grp[0]);// 띠마다 한 색이 주가 되게
      const fs=(0.17+hash(i,13)*0.08)*sc;o3.position.set(x+(hash(i,17)-0.5)*0.06,y+0.1*sc,z+(hash(i,19)-0.5)*0.06);o3.scale.set(fs*1.3,fs*0.85,fs*1.3);o3.updateMatrix();flM.setMatrixAt(i,o3.matrix);flM.setColorAt(i,col);});
    // 흙: 겨울엔 눈
    const sc2=new T.Color(win?"#eef2f5":"#6b4f36");for(let i=0;i<soilM.count;i++)soilM.setColorAt(i,sc2);
    for(const m of [leafM,flM,soilM]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
    flM.visible=!win;sd=r0;API.stats.season=s;kitBeds(s);}
  // 꽃과 잎은 스캔 잎으로 만든 포기로 바꿔 심는다(kit-nature.js). 부품을 못 받으면 위의 카드가 그대로 남는다
  function kitBeds(s){const N=window.KitNature;if(!N||N.off)return;N.loaded.then(ok=>{if(ok&&API.stats.season===s&&N.beds(plant,PAL[s]||PAL.spring,s))for(const m of [leafM,flM])m.layers.mask=0;});}
  API.apply=apply;API.season=()=>seasonNow(G);let cur=null;
  const check=()=>{const s=seasonNow(G);if(s!==cur){cur=s;apply(s);}};check();
  for(const m of [curbM,soilM,leafM,flM])m.computeBoundingSphere();
  setInterval(()=>{try{check();}catch(e){}},2000);
  API.stats.ms=Math.round(performance.now()-t0);API.stats.curbs=curbs.length;}
})();
