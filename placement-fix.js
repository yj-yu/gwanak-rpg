/* placement-fix.js — 겹침 제거, 실제 배치 정합 (2026-11-29, 배치 정합 스레드). index.html 맨 마지막에 로드.
   roads.js 가 차도를 실제 폭으로 넓히면서 예전 소품(가로등, 벤치, 볼라드, 킥보드, 소화전, 자판기, 정류장 쉼터, 안내판…)이
   차도, 횡단보도, 건물 안에 서게 된 것을 한 곳에서 바로잡는다.
   - 정류장: alignStops(G) — assets.js 가 쉼터를 만들기 전에 부른다. 정류장 표지(STOPS[i].c), 쉼터를 '실제 정류장 쪽' 인도로
     (연석에서 0.6m), 셔틀이 진행 방향 오른쪽에 서는 정류장이 반대편이면 맞은편에도 쉼터 하나 더. 셔틀은 busOff()로 오른쪽 차로,
     정류장 25m 안에서는 연석 쪽 가장자리로 붙는다(index.html busPlace 고리).
   - 정적 물체 일괄 검사(sweep): 씬의 Mesh, Group, InstancedMesh 인스턴스 중 움직이지 않는 작은 물체(반경 6m 이하)의 바닥이
     차도, 횡단보도(Roads.isRoad/isCrosswalk)나 건물(__g.buildingAt) 안이면 가장 가까운 인도/잔디로 옮긴다.
     차도 위면 그 도로의 바깥(연석에서 0.5m+반경)으로, 횡단보도면 도로 방향으로 비켜서, 건물이면 나선 탐색. 옮길 곳이 없으면 숨김.
     함께 움직여야 하는 InstancedMesh 짝(가로등+불빛, 줄기+수관)은 같은 만큼 옮긴다.
   - spot(x,z,r): 다른 모듈이 매 프레임 놓는 물체(아재 교수 등)를 위한 '빈 자리' 도우미.
   ?pfix=0 끄기. 감사: tests/overlapaudit.js. API: window.PlacementFix = {done, stats, spot, alignStops, busOff, sweep} */
(function(){
"use strict";
const qs=new URLSearchParams(location.search);
if(qs.get("pfix")==="0"){window.PlacementFix={off:true,done:true,stats:{}};return;}
const API=window.PlacementFix={done:false,stats:{moved:0,hidden:0,checked:0,stops:0,extraShelters:0,passes:0},log:[]};
const t0=performance.now();
const R=()=>{const r=window.Roads;return r&&r.ready&&r.isRoad?r:null;};
const G_=()=>window.__g;
const onRoad=(x,z)=>{const r=R();return !!r&&(r.isRoad(x,z)||r.isCrosswalk(x,z));};
const inBld=(x,z,p)=>{const G=G_();return !!(G&&G.buildingAt&&G.buildingAt(x,z,p||0));};
// 바닥 둘레까지 보는 검사: 가운데 + 네 방향(반경의 70%)
function okAt(x,z,r,pad){r=Math.min(r||0,1.6);if(onRoad(x,z)||inBld(x,z,pad==null?0.3:pad))return false;if(r<0.25)return true;const k=r*0.75;
  for(const [dx,dz] of [[k,0],[-k,0],[0,k],[0,-k]])if(onRoad(x+dx,z+dz)||inBld(x+dx,z+dz,0))return false;return true;}
// 나선 탐색: 가까운 빈자리
function* spiralSteps(x,z,r,maxR,pad){for(let rad=1;rad<=(maxR||16);rad+=1){const n=Math.max(8,Math.round(rad*5));for(let i=0;i<n;i++){if((i&15)===0)yield;const a=i/n*Math.PI*2;const px=x+Math.cos(a)*rad,pz=z+Math.sin(a)*rad;if(okAt(px,pz,r,pad))return [px,pz];}}return null;}
function finish(steps){let next;do{next=steps.next();}while(!next.done);return next.value;}
function spiral(...args){return finish(spiralSteps(...args));}
// 차도 위 물체: 그 도로의 바깥 인도로(연석에서 0.5m + 반경). 횡단보도면 도로 방향으로 비켜선다.
function curbSpot(x,z,r){const Rd=R();if(!Rd)return null;const ra=Rd.roadAt(x,z);if(!ra)return null;r=Math.min(r||0.3,1.6);
  const cx=x-ra.side*ra.dist*ra.nx,cz=z-ra.side*ra.dist*ra.nz,tl=Math.hypot(ra.tx,ra.tz)||1,tx=ra.tx/tl,tz=ra.tz/tl;
  for(const sd of [ra.side,-ra.side]){const d=ra.half+0.5+r;for(const sl of [0,2,-2,4,-4,7,-7,10,-10]){const px=cx+sd*d*ra.nx+tx*sl,pz=cz+sd*d*ra.nz+tz*sl;if(okAt(px,pz,r))return [px,pz];}}
  return null;}
function spot(x,z,r){if(okAt(x,z,r))return [x,z];return curbSpot(x,z,r)||spiral(x,z,r,16)||null;}
API.spot=(x,z,r)=>spot(x,z,r)||[x,z];
API.okAt=okAt;

/* ───────── 정류장: 표지, 쉼터를 인도로, 셔틀은 오른쪽 차로, 정류장에선 연석 쪽 ───────── */
function lineDirAt(L,x,z){// 노선 위 가장 가까운 점의 진행 방향
  let bi=0,bd=1e18;const P=L.pts;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1e-9;let t=((x-a[0])*dx+(z-a[1])*dz)/l;t=Math.max(0,Math.min(1,t));const d=(a[0]+dx*t-x)**2+(a[1]+dz*t-z)**2;if(d<bd){bd=d;bi=i;}}
  const a=P[bi],b=P[bi+1]||a,l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];}
API.alignStops=function(G){if(API._stopsDone||!G||!G.STOPS)return;const Rd=R();if(!Rd)return;API._stopsDone=true;
  const lines=[];for(const b of G.buses||[])if(b.line&&!lines.includes(b.line))lines.push(b.line);
  // 쉼터 전체 풋프린트(폭 4.0m × 깊이 1.6m + 도로 여유 0.35m)가 차도·횡단보도·건물에 전혀 걸리지 않는지 6점 검사
  const shelterOk=(sx,sz,nx,nz,tx,tz)=>{
    if(onRoad(sx,sz)||inBld(sx,sz,0.35))return false;
    for(const along of [-2.05,0,2.05]){
      for(const across of [-0.95,0.85]){
        const px=sx+tx*along+nx*across,pz=sz+tz*along+nz*across;
        if(onRoad(px,pz)||inBld(px,pz,0.15))return false;
      }
    }
    return true;
  };
  for(const s of G.STOPS){const n=G.NODES[s.node];if(!n)continue;const ra0=Rd.roadAt(n[0],n[1]);if(!ra0)continue;
    const cx0=n[0]-ra0.side*ra0.dist*ra0.nx,cz0=n[1]-ra0.side*ra0.dist*ra0.nz,tl0=Math.hypot(ra0.tx,ra0.tz)||1,tx0=ra0.tx/tl0,tz0=ra0.tz/tl0;
    // 실제 정류장(OSM)이 있는 쪽: 원래 표지 위치가 도로 법선 어느 쪽인지
    const baseC=s.c0||s.c;
    let side=Math.sign((baseC[0]-cx0)*ra0.nx+(baseC[1]-cz0)*ra0.nz)||1;
    const mk=(sd,along)=>{
      for(const sl of [along,along+3,along-3,along+6,along-6,along+10,along-10,along+14,along-14]){
        const qx=cx0+tx0*sl,qz=cz0+tz0*sl;
        // 굽은 도로(법과대 등)에서도 후보 위치의 실제 도로 중심·폭·접선·법선을 다시 구한다
        const ra=Rd.roadAt(qx,qz)||ra0;
        const cx=qx-ra.side*ra.dist*ra.nx,cz=qz-ra.side*ra.dist*ra.nz;
        const tl=Math.hypot(ra.tx,ra.tz)||1,tx=ra.tx/tl,tz=ra.tz/tl;
        const nSign=(ra.nx*ra0.nx+ra.nz*ra0.nz)<0?-1:1;
        const nx=ra.nx*nSign,nz=ra.nz*nSign;
        for(const extra of [1.55,1.95,2.4,2.9]){
          const d=ra.half+extra;
          const sx=cx+sd*d*nx,sz=cz+sd*d*nz;
          if(shelterOk(sx,sz,sd*nx,sd*nz,tx,tz))return {x:sx,z:sz,ry:Math.atan2(-sd*nx,-sd*nz),sd,sl,cx,cz,nx,nz,tx,tz,half:ra.half};
        }
      }
      return null;
    };
    const main=mk(side,0)||(side=-side,mk(side,0));const shel=[];if(main)shel.push(main);
    // 이 정류장을 지나는 노선이 진행 방향 오른쪽(법선 -(dz,−dx) 쪽)에 서는데 쉼터가 반대편이면 맞은편에도
    let needOther=false;for(const L of lines){if(!L.stops||!L.stops.includes(s))continue;const [dx,dz]=lineDirAt(L,n[0],n[1]);const rx=-dz,rz=dx;const rs=Math.sign(rx*ra0.nx+rz*ra0.nz)||1;if(rs!==side)needOther=true;}
    if(needOther){const o=mk(-side,0);if(o){shel.push(o);API.stats.extraShelters++;}}
    // 표지: 쉼터 옆 3.2m(연석에서 0.85m 안쪽)
    const ref=main||{cx:cx0,cz:cz0,nx:ra0.nx,nz:ra0.nz,tx:tx0,tz:tz0,half:ra0.half,sl:0};
    let px=ref.cx+side*(ref.half+0.95)*ref.nx+ref.tx*3.2,pz=ref.cz+side*(ref.half+0.95)*ref.nz+ref.tz*3.2;
    if(!okAt(px,pz,0.35)){const q=spot(px,pz,0.35);if(q){px=q[0];pz=q[1];}}
    const dx=px-s.c[0],dz=pz-s.c[1];if(!s.c0)s.c0=s.c.slice();s.c=[px,pz];s.shel=shel;s.side=side;
    const y=surf(px,pz);if(s.pole){s.pole.position.set(px,y+1.5,pz);s.pole.updateMatrix();}if(s.label)s.label.position.set(px,y+4.2,pz);
    // assets.js가 Roads.ready 전에 이미 만든 쉼터 메시도 새 인도 위치로 즉시 이동 (real-details.js syncInst가 자동 반영)
    if(s._sh&&s._sh.length&&shel.length){
      s._sh.forEach((sh,i)=>{const p=shel[Math.min(i,shel.length-1)];sh.position.set(p.x,surf(p.x,p.z),p.z);sh.rotation.y=p.ry;sh.updateMatrix();});
    }
    API.stats.stops++;API.log.push(["stop",s.id,+dx.toFixed(1),+dz.toFixed(1),shel.length]);}};
// 셔틀 위치 보정: 오른쪽 차로 가운데, 정류장 앞 25m는 연석 쪽으로. busPlace(index.html)에서 매번 부른다.
API.busOff=function(b,L,d,x,z){const Rd=R();if(!Rd||!L||!L.pts)return null;const G=G_();
  // 진행 방향
  const P=L.pts,c=L.cum;let lo=0,hi=c.length-1;const dd=((d%L.len)+L.len)%L.len;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=dd)lo=m;else hi=m;}
  const a=P[lo],e=P[hi]||a;let dx=e[0]-a[0],dz=e[1]-a[1];const l=Math.hypot(dx,dz);if(l<0.01)return null;dx/=l;dz/=l;
  const ra=Rd.roadAt(x,z);if(!ra)return null;
  let off=Rd.laneOffset({ax:x-dx*3,az:z-dz*3,bx:x+dx*3,bz:z+dz*3},0);
  // 가까운 정류장(이 노선이 서는 곳)
  let w=0;if(L.sd)for(let i=0;i<L.stops.length;i++){let g=Math.abs(L.sd[i]-dd);g=Math.min(g,L.len-g);if(g<25){w=Math.max(w,1-g/25);}}
  if(w>0)off=off+(Math.max(off,ra.half-1.55)-off)*w*w*(3-2*w);
  if(!isFinite(off))return null;return [x-dz*off,z+dx*off];};

/* ───────── 정적 물체 일괄 검사 ───────── */
function skipSet(G,rootsOnly=false){const s=new Set(),A=window.ASSETS||{};const mark=o=>{if(o&&o.traverse){if(rootsOnly)s.add(o);else o.traverse(c=>s.add(c));}};
  for(const n of G.npcs||[])mark(n.obj);for(const b of G.buses||[]){mark(b.mesh);if(b.label)mark(b.label);}for(const t of A.traffic||[])mark(t.o);for(const h of A.hikers||[])mark(h.o);for(const c of G.CATS||[])mark(c.obj);
  const r=window.Roads;if(r&&r.root)mark(r.root);for(const b of G.B||[]){mark(b.mesh);if(b.ch)mark(b.ch.im);}if(A.gate)mark(A.gate);
  try{if(G.P&&G.P.obj)mark(G.P.obj);}catch(e){}if(window.Taxi&&Taxi._car)mark(Taxi._car);
  for(const st of G.STOPS||[]){if(st.pole)mark(st.pole);if(st.label)mark(st.label);}for(const sh of A.shelters||[])mark(sh);try{if(window.Collect&&Collect.mesh)mark(Collect.mesh);}catch(e){}return s;}
const box=()=>new THREE.Box3();
function* collectSteps(G,skip,seen){const T=THREE,items=[],bb=box(),m4=new T.Matrix4();
  // A large group cannot move as a whole. Stop its bounds walk once that is known.
  const childBounds=box();
  function* bounds(o){
    o.updateWorldMatrix(false,false);
    if(o.geometry){
      const owner=o.boundingBox===undefined?o.geometry:o;
      if(owner.boundingBox===null)owner.computeBoundingBox();
      bb.union(childBounds.copy(owner.boundingBox).applyMatrix4(o.matrixWorld));
    }
    for(const child of o.children){
      if(bb.max.x-bb.min.x>12||bb.max.z-bb.min.z>12)return;
      yield;yield* bounds(child);
    }
  }
  function* visit(o){yield;if(skip.has(o)||o.isLight||o.isCamera||o.isSprite||o.isPoints||o.isLine||o.userData.__pfDone)return;
    o.updateWorldMatrix(true,false);
    if(o.isInstancedMesh){if(seen.has(o)&&seen.get(o)===o.count)return;if(o.count>=300&&o.castShadow)return;// 숲 나무(roads.js 몫)
      if(o.instanceMatrix.usage===T.DynamicDrawUsage){o.userData.__pf={dyn:1};return;}if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const gb=o.geometry.boundingBox,list=[],count=o.count;
      // A batch may reserve thousands of slots for only a handful of objects.
      // Copy and publish its active prefix, never the unused slots at the end.
      const source=o.instanceMatrix.array,capacity=source.length,snap=source.slice(0,count*16);
      for(let i=0;i<count;i++){if((i&15)===0)yield;m4.fromArray(snap,i*16);const e=m4.elements;if(Math.abs(e[0])+Math.abs(e[5])+Math.abs(e[10])<1e-6){list.push(null);continue;}bb.copy(gb).applyMatrix4(m4).applyMatrix4(o.matrixWorld);const cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2;list.push({x:cx,z:cz,w:bb.max.x-bb.min.x,d:bb.max.z-bb.min.z,h:bb.max.y-bb.min.y,up:bb.min.y-surf(cx,cz),y0:bb.min.y});}
      items.push({im:o,list,snap,capacity});return;}
    if(o!==G.scene&&!o.isScene&&!o.children.some(c=>c.isInstancedMesh)){bb.makeEmpty();yield* bounds(o);if(!isFinite(bb.min.x))return;const w=bb.max.x-bb.min.x,d=bb.max.z-bb.min.z,h=bb.max.y-bb.min.y;
      if(w<=12&&d<=12){if(h>25)return;const cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2;items.push({o,x:cx,z:cz,w,d,h,up:bb.min.y-surf(cx,cz),y0:bb.min.y,p0:o.getWorldPosition(new T.Vector3())});return;}
      if(o.isMesh&&!o.children.length)return;}// 합쳐진 큰 메시(랜드마크 등)는 못 옮긴다
    for(const c of o.children.slice())yield* visit(c);}
  for(const c of G.scene.children.slice())yield* visit(c);return items;}
function collect(G,skip,seen){return finish(collectSteps(G,skip,seen));}
function needFix(x,z,w,d,h,up){if(h<0.25||up>2.2)return null;// 납작한 노면 표시, 머리 위(가로등 갓, 불빛)는 그대로
  const r=Math.hypot(w,d)/2;if(r>10)return null;const k=Math.min(w,d)<0.6?0:0.35;
  let road=onRoad(x,z)?1:0;
  if(k===0){road*=5;}
  else {if(onRoad(x-w*k,z))road++;if(onRoad(x+w*k,z))road++;if(onRoad(x,z-d*k))road++;if(onRoad(x,z+d*k))road++;}
  if(road>=2||(road&&r<1.2))return "road";if(h<30&&inBld(x,z,-0.3))return "bld";return null;}
function* targetSteps(kind,x,z,w,d){if(Math.hypot(w,d)/2>6)return null;// 큰 덤불, 바위 무더기는 옮기지 않고 숨긴다
  const r=Math.min(1.6,Math.hypot(w,d)/2);if(kind==="road"){const q=curbSpot(x,z,r);if(q)return q;}return yield* spiralSteps(x,z,r,14,kind==="road"?undefined:0.4);}
function target(...args){return finish(targetSteps(...args));}
function lift(x,z){try{const G=G_();if(!G||!G.hAt)return 0;return Math.max(0,surf(x,z)-G.hAt(x,z));}catch(e){return 0;}}
// 실제로 보이는 바닥 높이: 차도, 인도면 roads.js 면(연석 15cm 포함), 아니면 그려진 땅 삼각형(Roads.groundHeight)
function surf(x,z){return G_().standingHeight(x,z);}
// 떠 있거나 묻힌 것: 인도, 차도 위에서 연석 높이만큼 묻힌 것은 올리고, 4~25cm 뜬 것은 내린다. 납작한 것(h<25cm)은 면 1.2cm 위로(z-fighting 방지)
function yFix(bottom,x,z,h){const up=bottom-surf(x,z);
  if(h<0.25){if(up<0.008&&up>-0.35)return 0.012-up;return 0;}
  if(up<-.03){const l=lift(x,z);if(l>0&&up>-(l+.12))return -up;}if(up>0.04&&up<0.32)return -up;return 0;}
// 차도 위 납작한 소품(옛 맨홀 등): roads.js 2차가 맨홀, 균열을 직접 그리므로 숨긴다
function flatOnRoad(x,z,w,d,h){return h<0.25&&Math.hypot(w,d)/2<0.75&&R()&&R().isRoad(x,z)&&!R().isCrosswalk(x,z);}
// Keep the motion observation window independent of the time spent scanning/rendering.
function runPhase(name,steps){
  return new Promise((resolve,reject)=>{
    const advance=deadline=>{
      const start=performance.now();
      try{
        do{const next=steps.next();if(next.done){resolve(next.value);return true;}}while(performance.now()<deadline);
      }catch(error){reject(error);return true;}
      finally{API.stats.sweepMs=(API.stats.sweepMs||0)+(performance.now()-start);}
      return false;
    };
    if(window.BuildQueue?.slices)BuildQueue.slices(name,advance);else advance(Infinity);
  });
}
function* applySweep(items,seen){
  const T=THREE,still=[],V=new T.Vector3(),M=new T.Matrix4();let moved=0,hid=0,chk=0;
  for(const it of items){
    yield;
    if(it.im){
      const a=it.im.instanceMatrix.array,s=it.snap;
      let stationary=a.length===it.capacity&&it.im.count===it.list.length;
      for(let i=12;stationary&&i<s.length;i+=16){
        if((i&511)===12)yield;
        if(Math.abs(a[i]-s[i])>.01||Math.abs(a[i+2]-s[i+2])>.01)stationary=false;
      }
      if(!stationary){it.im.userData.__pf={moving:1};continue;}
    }else if(it.o.getWorldPosition(V).distanceTo(it.p0)>=.02)continue;
    still.push(it);
  }
  // InstancedMesh 짝: 개수, 부모가 같고 인스턴스 위치가 1.5m 안이면 같은 만큼 옮긴다
  const ims=still.filter(it=>it.im);const leader=new Map();
  for(const it of ims)it._h=it.list.reduce((sum,p)=>sum+(p?p.h:0),0);
  for(let i=0;i<ims.length;i++)for(let j=0;j<ims.length;j++){if((j&15)===0)yield;if(i===j)continue;const a=ims[i],b=ims[j];if(a.im.count!==b.im.count||a.im.parent!==b.im.parent||a.im.count===0)continue;
    let ok=true;for(let k=0;k<a.list.length;k+=Math.max(1,a.list.length>>4)){const p=a.list[k],q=b.list[k];if(!p||!q){if(p!==q){ok=false;break;}continue;}if(Math.hypot(p.x-q.x,p.z-q.z)>1.5){ok=false;break;}}
    if(ok){const ha=a._h,hb=b._h;if(hb>ha||(hb===ha&&j<i)){const cur=leader.get(a);if(!cur||cur._h<hb){leader.set(a,b);}}}}
  // 짝의 짝은 맨 위(가장 큰 것)로
  for(const [a] of leader){let r=leader.get(a),n=0;while(leader.has(r)&&n++<8)r=leader.get(r);leader.set(a,r);}
  const deltas=new Map(),pairedLeaders=new Set(leader.values()),pairUploads=new Map();
  const localSphere=new T.Sphere();
  const order=ims.filter(it=>!leader.has(it)).concat(ims.filter(it=>leader.has(it)));
  for(const it of order){const im=it.im,L=leader.get(it);let fixed=0;const mine=[];
    const paired=!!L||pairedLeaders.has(it);
    // Render the old pair until both instance buffers and their bounds are ready.
    const batchKey=L||it;
    if(paired&&!pairUploads.has(batchKey))pairUploads.set(batchKey,[]);
    if(paired)pairUploads.get(batchKey).push(it);
    let nextMatrices=null;
    const result=it.result={moved:0,hidden:0,flat:0,lifted:0,logs:[],fixed:0};
    const scale=new T.Vector3().setFromMatrixScale(im.matrixWorld);
    const inverseRotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(im.matrixWorld)).invert();
    for(let i=0;i<it.list.length;i++){yield;const p=it.list[i];if(!p){mine.push(null);continue;}chk++;let dl=null;
      if(L){const ld=deltas.get(L.im);dl=ld?ld[i]:null;}
      else if(p.up<=2.2){const k=needFix(p.x,p.z,p.w,p.d,p.h,p.up);if(k){const tg=yield* targetSteps(k,p.x,p.z,p.w,p.d);if(tg){const keep=p.up>=0.25?p.up:0;dl=[tg[0]-p.x,surf(tg[0],tg[1])+keep-p.y0,tg[1]-p.z];}else dl="hide";}
        else if(flatOnRoad(p.x,p.z,p.w,p.d,p.h)){dl="hide";result.flat++;}else{const dy=yFix(p.y0,p.x,p.z,p.h);if(Math.abs(dy)>0.005){dl=[0,dy,0];result.lifted++;}}}
      if(API.trace&&Math.hypot(p.x-API.trace[0],p.z-API.trace[1])<1.5)API.log.push(['trace',API.stats.passes,i,im.count,p.x,p.z,p.w,p.d,p.h,p.up,L?'follow':'lead',JSON.stringify(dl),needFix(p.x,p.z,p.w,p.d,p.h,p.up)]);
      mine.push(dl);if(!dl)continue;if(paired)M.fromArray(it.snap,i*16);else im.getMatrixAt(i,M);
      if(dl==="hide"){M.makeScale(0,0,0);result.hidden++;}else{const e=M.elements;// 월드 변위를 로컬로
        const lv=V.fromArray(dl).applyQuaternion(inverseRotation);lv.set(lv.x/(scale.x||1),lv.y/(scale.y||1),lv.z/(scale.z||1));
        e[12]+=lv.x;e[13]+=lv.y;e[14]+=lv.z;if(dl[0]||dl[2]){result.moved++;if(API.log.length+result.logs.length<1500)result.logs.push(['im',API.stats.passes,i,+p.x.toFixed(1),+p.z.toFixed(1),+(p.x+dl[0]).toFixed(1),+(p.z+dl[2]).toFixed(1),L?'f':'l'])}}
      if(paired){nextMatrices??=it.snap.slice();M.toArray(nextMatrices,i*16);}else im.setMatrixAt(i,M);
      fixed++;}
    deltas.set(im,mine);result.fixed=fixed;
    if(fixed&&paired){
      if(!im.geometry.boundingSphere)im.geometry.computeBoundingSphere();
      const bounds=new T.Sphere();
      for(let i=0;i<it.list.length;i++){
        if((i&31)===0)yield;
        M.fromArray(nextMatrices,i*16);
        bounds.union(localSphere.copy(im.geometry.boundingSphere).applyMatrix4(M));
      }
      it.upload={matrices:nextMatrices,bounds};
    }else if(fixed){
      im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();im.boundingBox=null;
    }
  }
  // Other sliced editors may write a matrix before they mark its buffer dirty.
  // Validate the entire pair against its observed matrices, then publish without yielding.
  for(const group of pairUploads.values()){
    yield;
    if(group.some(it=>{
      const live=it.im.instanceMatrix.array,snap=it.snap;
      if(it.im.count!==it.list.length||live.length!==it.capacity)return true;
      for(let i=0;i<snap.length;i++)if(live[i]!==snap[i])return true;
      return false;
    })){
      for(const it of group){it.result=null;seen.delete(it.im);}
      continue;
    }
    for(const {im,upload} of group){
      if(!upload)continue;
      im.instanceMatrix.array.set(upload.matrices);
      im.instanceMatrix.needsUpdate=true;im.boundingBox=null;
      if(im.boundingSphere)im.boundingSphere.copy(upload.bounds);else im.boundingSphere=upload.bounds;
    }
  }
  for(const it of order){
    const result=it.result;if(!result)continue;
    const im=it.im;
    im.userData.__pf={pass:API.stats.passes,led:leader.has(it),fixed:result.fixed};
    seen.set(im,im.count);moved+=result.moved;hid+=result.hidden;
    if(result.flat)API.stats.hiddenFlat=(API.stats.hiddenFlat||0)+result.flat;
    if(result.lifted)API.stats.lifted=(API.stats.lifted||0)+result.lifted;
    for(const log of result.logs)if(API.log.length<1500)API.log.push(log);
  }
  for(const it of still){if(it.im)continue;yield;if(it.o.getWorldPosition(V).distanceTo(it.p0)>=.02)continue;chk++;const o=it.o;o.userData.__pfDone=1;if(it.up>2.2)continue;const k=needFix(it.x,it.z,it.w,it.d,it.h,it.up);
    if(!k){const dy=flatOnRoad(it.x,it.z,it.w,it.d,it.h)?null:yFix(it.y0,it.x,it.z,it.h);if(dy===null){o.visible=false;o.userData.__pfHidden=1;hid++;continue;}if(Math.abs(dy)>0.005){o.position.y+=dy/((o.parent&&o.parent.getWorldScale(new T.Vector3()).y)||1);API.stats.lifted=(API.stats.lifted||0)+1;}continue;}const tg=yield* targetSteps(k,it.x,it.z,it.w,it.d);
    if(!tg){o.visible=false;o.userData.__pfHidden=1;hid++;continue;}
    const wp=o.getWorldPosition(new T.Vector3());wp.x+=tg[0]-it.x;wp.z+=tg[1]-it.z;wp.y+=surf(tg[0],tg[1])+(it.up>=0.25?it.up:0)-it.y0;
    if(o.parent)o.position.copy(o.parent.worldToLocal(wp));moved++;API.log.length<1500&&API.log.push([k,o.name||o.type,+it.x.toFixed(1),+it.z.toFixed(1),+tg[0].toFixed(1),+tg[1].toFixed(1)]);}
  API.stats.moved+=moved;API.stats.hidden+=hid;API.stats.checked+=chk;}
let running=null;
async function runSweep(){
  const G=G_();if(!G||!R())return;
  API.stats.passes++;
  const seen=API._seen||(API._seen=new WeakMap());
  const items=await runPhase("PFIX.collect",collectSteps(G,skipSet(G,true),seen));
  await new Promise(resolve=>setTimeout(resolve,900));
  await runPhase("PFIX.apply",applySweep(items,seen));
  API.stats.ms=Math.round(performance.now()-t0);
  API.stats.sweepMs=Math.round(API.stats.sweepMs);
}
function sweep(){
  // Another requested pass must also see objects that appeared during the first one.
  const result=running?running.then(runSweep,runSweep):runSweep();running=result;
  const clear=()=>{if(running===result)running=null;};result.then(clear,clear);
  return result;
}
// 매 프레임 자기 자료로 다시 그리는 모듈(빛알 collect.js, 관악어 상징 lexicon.js)은 자료 좌표를 옮긴다
function fixData(){let n=0;const mv=(get,set,r)=>{const p=get();if(!p||!onRoad(p[0],p[1]))return;const q=spot(p[0],p[1],r);if(q&&(q[0]!==p[0]||q[1]!==p[1])){set(q);n++;}};
  try{const C=window.Collect;if(C&&C.SEEDS)for(const s of C.SEEDS)if(s&&typeof s.x==="number")mv(()=>[s.x,s.z],q=>{s.x=q[0];s.z=q[1];},0.4);}catch(e){}
  try{const Lx=window.Lexicon;if(Lx&&Lx.EMB)for(const e of Lx.EMB)if(e&&e.c)mv(()=>e.c,q=>{e.c[0]=q[0];e.c[1]=q[1];},0.4);}catch(e){}
  API.stats.dataMoved=(API.stats.dataMoved||0)+n;}
API.sweep=sweep;API.fixData=fixData;API._dbg={needFix,curbSpot,okAt,target,collect,skipSet,onRoad,surf,yFix};

/* ───────── 실행: 다른 모듈이 다 놓은 뒤 한 번, 늦게 붙는 것들 위해 두 번 더 ───────── */
(function wait(){const G=G_(),A=window.ASSETS,r=window.Roads,Lm=window.Landmarks,el=performance.now()-t0;
  if(r&&r.off){API.done=true;API.off=true;return;}
  const ok=G&&G.scene&&A&&A.ready&&r&&r.ready&&(!Lm||Lm.ready||Lm.off||el>40000)&&(!window.BUILDINGS||BUILDINGS.ready||BUILDINGS.off||el>40000);
  if(!ok){if(el<120000)return setTimeout(wait,400);API.done=true;return;}
  if(!API._stopsDone)API.alignStops(G);
  const mob=!!window.__isMobile||!!window.__isMobile;
  setTimeout(async()=>{try{fixData();await sweep();}catch(e){console.warn("[PFIX]",e);}API.done=true;console.log("[PFIX]",JSON.stringify(API.stats));
    for(const dl of (mob?[14000]:[8000,20000,45000]))setTimeout(()=>{fixData();sweep().catch(e=>console.warn("[PFIX]",e));},dl);},2500);})();
})();
