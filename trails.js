/* trails.js — 관악산 등산 코스: 흙길, 돌계단, 나무 계단, 이정표, 길가 숲, 계곡물 (2026-11-29, 등산로 스레드)
   사용자: "등산 코스들도 나무 채우고 냇가 만들면서 예쁘게 채워. 관악산 등반 코스 인터넷에서 참고해"
   참고(위치와 특징만): 서울시 내 손안에 서울 '관악산 계곡 나들길'(관악산공원 입구에서 신림계곡 따라 호수공원 자하정까지 약 3.2km, 완만한 계곡길),
   관악구청 관악산 소개(호수공원 정자, 나무다리, 인공섬), '관악산 서울대코스'(공학관 쪽 출발, 계곡길 돌계단, 깔딱고개 지나 연주대).
   코스(campus.json OSM 길 그대로, 지도 범위 z 1824 까지):
   A 관악산 계곡길: 호수공원 동쪽 길(OSM 403) → 계곡 따라 남동(405) → 약수정(257) → 파고다쉼터(240, 273, 274) → 제4야영장 갈래(267), 능선 쪽(262, 263)
   B 서울대 공대 계곡길: 윗공대 계단길(254) → '서울대공대계곡길'(280, 281, 279, 깔딱고개 방향)
   C 자운암 능선길: 연구공원 뒤(247) → 자운암 돌계단(212) → '자운암능선'(214 서쪽 부분)
   - 길: 폭 2.3m 흙 리본(지형 높이 Roads.groundHeight), 가파르면 계단(A 통나무, B 돌, C 섞음), 아주 가파르면 로프 난간.
   - 이정표: 코스 시작, 끝, 350m 마다, 등산객 스탬프 자리(약수정, 파고다쉼터, 제4야영장, 자운암)에 나무 기둥 + 방향판(뾰족한 끝이 가리킴).
   - 숲: 길 양옆 2.4~11m 에 네 줄 엇갈림 활엽수(참나무, 느티, 단풍, 벚 조금), 길가 바위, 덤불. forest.js 텍스처 숲 지붕은 길과 물길을 따라 파낸다(Forest.carve).
   - 계곡물: 골짜기 바닥을 따라(K.traceStream: 길 옆을 가로질러 가장 낮은 곳) 얕은 물줄기(흐르는 잔물결), 물길 바닥 자갈, 물가 바위, 물속 돌,
     완만한 곳마다 작은 소(웅덩이), 길과 엇갈리는 곳은 돌다리(식물원 안은 나무다리). 식물원 옆 도림천 상류 물줄기(garden.js 가 길을 정함)도 여기서 그린다.
   - 흙길은 지형을 따르는 노면 텍스처를 쓰고, 계단·다리·이정표·물길 바닥은 구역별로 같은 아틀라스를 쓴다.
     나무, 바위는 64m 칸으로 나눠 카메라 둘레(데스크톱 320m, 휴대폰 170m)만 채운다. 휴대폰은 줄 수, 상한을 줄이고 나무 그림자 끔.
   ?trails=0 끄기. API: window.Trails = {ready, off, stats, courses, streams, root} */
(function(){
"use strict";
const QS=new URLSearchParams(location.search);
const API=window.Trails={ready:false,off:QS.get("trails")==="0",stats:{},courses:[],streams:[]};
if(API.off)return;
const COURSES=[
  {id:"A",ko:"관악산 계곡길",start:"관악산 호수공원",steps:"wood",
    ways:[[[-331,285],[-312,561]],[[-312,561],[-306,568]],[[-306,568],[-137,1088]],[[-137,1088],[-132,1098]],[[-132,1098],[-135,1146]],[[-135,1146],[-150,1161]],[[-150,1161],[-344,1458]],[[-344,1458],[-337,1470]],[[-337,1470],[-346,1557]],[[-346,1557],[-350,1596]],[[-350,1596],[-350,1609]],[[-350,1609],[-350,1616]],[[-350,1616],[-353,1665]],[[-353,1665],[-354,1678]],[[-354,1678],[-336,1777]],[[-336,1777],[-314,1834]]],
    branches:[[[-350,1616],[-181,1722]]]},
  {id:"B",ko:"서울대 공대 계곡길",start:"윗공대",steps:"stone",ways:[[[96,1288],[99,1548]],[[99,1548],[195,1763]],[[195,1763],[200,1772]],[[200,1772],[485,1856]]],branches:[]},
  {id:"C",ko:"자운암 능선길",start:"연구공원",steps:"mix",ways:[[[414,972],[267,1394]]],branches:[[[238,1380],[264,1394]]],ridge:true}];
const STAMPS=[["약수정 쉼터",/^약수정$/,[-342,1446]],["파고다쉼터",/^파고다쉼터$/,[-338,1617]],["관악산 제4야영장",/제4야영장/,[-267,1723]],["자운암",/^자운암$/,[278,1452]]];

const t0=performance.now();
function boot(){const G=window.__g,T=window.THREE,K=window.NatureKit,el=performance.now()-t0;
  if(!G||!G.scene||!G.camera||!G.D||!T||!K)return setTimeout(boot,400);
  if(!(window.Roads&&(Roads.ready||Roads.off))&&el<40000)return setTimeout(boot,400);
  if(!(window.ASSETS&&ASSETS.ready)&&el<45000)return setTimeout(boot,400);
  if(window.Garden&&!Garden.off&&!Garden.ready&&!Garden.error&&el<60000)return setTimeout(boot,400);
  const work=build(G,T,K);let cpu=0;
  function advance(deadline){
    const start=performance.now();
    try{
      let part;do{part=work.next();}while(!part.done&&performance.now()<deadline);
      cpu+=performance.now()-start;
      if(part.done){API.stats.ms=Math.round(cpu);API.ready=true;
        console.log("[TRAILS]",JSON.stringify({...API.stats,signs:API.stats.signs.length,pools:API.stats.pools.length}));}
      return part.done;
    }catch(e){console.warn("[TRAILS]",e);API.error=String(e&&e.stack||e);API.ready=true;return true;}
  }
  if(window.BuildQueue?.slices)BuildQueue.slices("TRAILS",advance);
  else advance(Infinity);
}
setTimeout(boot,1100);

function* build(G,T,K){
const R=(window.Roads&&Roads.ready&&!Roads.off)?Roads:null;
const gH=(R&&R.groundHeight)?R.groundHeight:G.hAt;
const LOW=K.LOW,MOB=K.MOBILE;
const rr=K.rng(4242017);
const [BX0,BZ0,BX1,BZ1]=G.D.bounds;
const inMap=(x,z)=>x>BX0+15&&x<BX1-15&&z>BZ0+15&&z<BZ1-15;
const bld=(x,z,p)=>!!(G.buildingAt&&G.buildingAt(x,z,p||0));
const paved=(x,z)=>!!R&&(R.isRoad(x,z)||R.isSidewalk(x,z)||R.isCrosswalk(x,z));
const GD=window.Garden&&Garden.ready?Garden:null;
const inGarden=(x,z,pad)=>!!(GD&&GD.inside&&GD.inside(x,z,pad));
const tr=K.tr;
const atlas=K.atlas(1024,1024);
const root=new T.Group();root.name="trails";
const propTiles=new Map();
function propsAt(x,z){
  const key=Math.floor(x/256)+","+Math.floor(z/256);
  let buffer=propTiles.get(key);
  if(!buffer){buffer={p:[],n:[],u:[],c:[],i:[]};propTiles.set(key,buffer);}
  return buffer;
}

// Each primitive contributes indexed corners. Pegs, rope and posts at most
// 4.5 cm in radius use four sides; the thicker log treads retain six.
const M4=new T.Matrix4(),N3=new T.Matrix3(),point=new T.Vector3(),normal=new T.Vector3();
const paint=new T.Color(),turn=new T.Quaternion(),up=new T.Vector3(0,1,0);
const cube=new T.BoxGeometry(1,1,1),arrow=new T.CylinderGeometry(.21,.21,.05,3,1);
arrow.rotateX(Math.PI/2);
function tube(sides){
  const g=new T.CylinderGeometry(1,1,1,sides,1,true);
  const p=[],n=[],idx=Array.from(g.index.array);
  const pos=g.attributes.position,norm=g.attributes.normal;
  for(let i=0;i<pos.count;i++){p.push(pos.getX(i),pos.getY(i),pos.getZ(i));n.push(norm.getX(i),norm.getY(i),norm.getZ(i));}
  for(const top of [true,false]){
    const at=p.length/3,ring=top?0:sides+1;
    for(let i=0;i<sides;i++){p.push(pos.getX(ring+i),pos.getY(ring+i),pos.getZ(ring+i));n.push(0,top?1:-1,0);}
    for(let i=1;i<sides-1;i++)idx.push(at,at+(top?i:i+1),at+(top?i+1:i));
  }
  g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("normal",new T.Float32BufferAttribute(n,3));g.setIndex(idx);
  return g;
}
const slim=tube(4),log=tube(6);
function add(b,g,m,color,uv){
  const base=b.p.length/3,{position:P,normal:N,uv:UV}=g.attributes;
  if(Array.isArray(color))paint.setRGB(...color);else paint.set(color);
  N3.getNormalMatrix(m);
  for(let i=0;i<P.count;i++){
    point.fromBufferAttribute(P,i).applyMatrix4(m);b.p.push(point.x,point.y,point.z);
    normal.fromBufferAttribute(N,i).applyMatrix3(N3).normalize();b.n.push(normal.x,normal.y,normal.z);
    if(uv)b.u.push(uv[0]+(uv[2]-uv[0])*UV.getX(i),uv[1]+(uv[3]-uv[1])*UV.getY(i));
    else b.u.push(...K.WHITE_UV);
    b.c.push(paint.r,paint.g,paint.b);
  }
  for(const i of g.index.array)b.i.push(base+i);
}
function box(b,x,y,z,sx,sy,sz,ry,color){
  M4.makeRotationY(ry);M4.scale(point.set(sx,sy,sz));M4.setPosition(x,y,z);add(b,cube,M4,color);
}
function rod(b,a,c,r,color,square){
  point.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);const len=point.length();
  if(!len)return;
  turn.setFromUnitVectors(up,point.multiplyScalar(1/len));
  M4.compose(point.set((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2),turn,normal.set(r,len,r));
  add(b,square?cube:r>.05?log:slim,M4,color);
}
function gravel(b,ring,colors){
  const base=b.p.length/3,[a,c,,d]=ring;
  point.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);normal.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]).cross(point).normalize();
  if(normal.y<0)normal.negate();
  for(let j=0;j<4;j++){
    b.p.push(...ring[j]);b.n.push(normal.x,normal.y,normal.z);
    b.u.push(...K.WHITE_UV);b.c.push(...colors[j]);
  }
  b.i.push(base,base+1,base+2,base,base+2,base+3);
}

/* 1) 코스 길 찾기 */
const ends=new Map();
const endKey=(x,z)=>Math.floor(x/5)+","+Math.floor(z/5);
for(const r of G.D.r||[]){
  if(!r.p||r.p.length<2||!/footway|path|steps|track/.test(r.t))continue;
  for(const [x,z] of [r.p[0],r.p[r.p.length-1]]){
    const key=endKey(x,z);let rows=ends.get(key);if(!rows)ends.set(key,rows=[]);rows.push(r);
  }
}
function findWay(a,b){let best=null;
  const candidates=new Set();
  for(let dz=-5;dz<=5;dz+=5)for(let dx=-5;dx<=5;dx+=5){
    const rows=ends.get(endKey(a[0]+dx,a[1]+dz));if(rows)for(const r of rows)candidates.add(r);
  }
  for(const r of candidates){const f=r.p[0],l=r.p[r.p.length-1];
  const d1=Math.hypot(f[0]-a[0],f[1]-a[1])+Math.hypot(l[0]-b[0],l[1]-b[1]),d2=Math.hypot(f[0]-b[0],f[1]-b[1])+Math.hypot(l[0]-a[0],l[1]-a[1]);const d=Math.min(d1,d2);
  if(d<5&&(!best||d<best[0]))best=[d,d1<=d2?r.p.map(p=>[p[0],p[1]]):r.p.map(p=>[p[0],p[1]]).reverse(),r.t];}return best?{p:best[1],t:best[2]}:null;}
// 자운암능선(214)은 서쪽 부분만
function ridgeWay(){const r=(G.D.r||[]).find(r=>r.n==="자운암능선");if(!r)return null;const p=r.p.filter(q=>q[0]<=640).map(q=>[q[0],q[1]]);return p.length>3?{p:p[0][0]>p[p.length-1][0]?p:p.reverse(),t:"path"}:null;}
const clip=P_=>{const out=[];let run=[];for(const q of P_){if(inMap(q[0],q[1]))run.push(q);else{if(run.length>1)out.push(run);run=[];}}if(run.length>1)out.push(run);return out;};
const LINES=[];// 모든 코스 선(트리 비움, 거리 판단)
for(const C of COURSES){C.lines=[];C.chain=[];
  for(const [a,b] of C.ways){const w=findWay(a,b);if(!w){C.miss=(C.miss||0)+1;continue;}for(const q of clip(w.p)){C.lines.push({p:q,t:w.t});LINES.push(q);}
    // 사슬(이정표 거리용): 앞 끝과 이어지게
    const q=w.p.filter(p=>inMap(p[0],p[1]));if(q.length<2)continue;if(C.chain.length){const e=C.chain[C.chain.length-1];if(Math.hypot(q[q.length-1][0]-e[0],q[q.length-1][1]-e[1])<Math.hypot(q[0][0]-e[0],q[0][1]-e[1]))q.reverse();}for(const p of q)C.chain.push(p);}
  if(C.ridge){const w=ridgeWay();if(w){for(const q of clip(w.p)){C.lines.push({p:q,t:"path"});LINES.push(q);}C.ridgeLine=w.p;}}
  for(const [a,b] of C.branches){const w=findWay(a,b);if(!w)continue;for(const q of clip(w.p)){C.lines.push({p:q,t:w.t,branch:1});LINES.push(q);}}}
API.paths=LINES;
// Every clearance test is local (at most 4.5 m). Expand the indexed segment
// bounds once so each terrain or planting sample checks a single cell.
function nearbyDistance(lines,cell,reach){
  const rows=new Map();
  for(const points of lines)for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[ex,ez]=points[i],dx=ex-x,dz=ez-z;
    const seg=[x,z,dx,dz,1/(dx*dx+dz*dz||1e-9)];
    const left=Math.floor((Math.min(x,ex)-reach)/cell),right=Math.floor((Math.max(x,ex)+reach)/cell);
    const top=Math.floor((Math.min(z,ez)-reach)/cell),bottom=Math.floor((Math.max(z,ez)+reach)/cell);
    for(let j=top;j<=bottom;j++){
      let row=rows.get(j);if(!row)rows.set(j,row=new Map());
      for(let k=left;k<=right;k++){let list=row.get(k);if(!list)row.set(k,list=[]);list.push(seg);}
    }
  }
  return (x,z)=>{
    let best=Infinity;const list=rows.get(Math.floor(z/cell))?.get(Math.floor(x/cell));
    if(list)for(const [ax,az,dx,dz,inv] of list){
      const px=x-ax,pz=z-az,t=Math.min(1,Math.max(0,(px*dx+pz*dz)*inv));
      const rx=px-t*dx,rz=pz-t*dz;best=Math.min(best,rx*rx+rz*rz);
    }
    return Math.sqrt(best);
  };
}
let trailDist=nearbyDistance(LINES,8,4.5);

/* 2) 길 리본, 계단, 로프 난간 */
const soilParts=[];
function surface(p,u,indices){
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(p,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(u,2));
  g.setIndex(indices);
  return g;
}
function fitSoil(p,u,indices){
  if(!R?.fitTrailGeometry)return surface(p,u,indices);
  const fitted=R.fitTrailGeometry(batch=>{
    for(let i=0;i<p.length/3;i++)batch.v(p[3*i],p[3*i+1],p[3*i+2],0,1,0,u[2*i],u[2*i+1],1,1,1);
    batch.i=indices;
  },true);
  fitted.deleteAttribute("color");fitted.deleteAttribute("normal");
  return fitted;
}
// Keep the original 1 m samples for stairs, ropes, and crossings. On the soil
// strip, join segments only when BOTH surveyed banks follow the same chord
// within 5 cm horizontally and 1.2 cm vertically. Terrain folds are still
// clipped by Roads against the actual rendered ground. Never bridge a paved gap.
function* soilRibbon(S,road,h,li){
  const edges=[],lift=.06+(li%5)*.004;
  for(let i=0;i<S.length;i++){
    if((i&63)===0)yield;
    const q=S[i],w=h*(1+.14*Math.sin(q.s*.5+li));
    const x0=q.x-q.tz*w,z0=q.z+q.tx*w,x1=q.x+q.tz*w,z1=q.z-q.tx*w;
    edges.push([x0,gH(x0,z0)+lift,z0,x1,gH(x1,z1)+lift,z1,w]);
  }
  function follows(a,b){
    const from=edges[a],to=edges[b],length=S[b].s-S[a].s;
    for(let i=a+1;i<b;i++){
      const t=(S[i].s-S[a].s)/length;
      for(const j of [0,3]){
        const dx=edges[i][j]-(from[j]+t*(to[j]-from[j]));
        const dz=edges[i][j+2]-(from[j+2]+t*(to[j+2]-from[j+2]));
        const dy=edges[i][j+1]-(from[j+1]+t*(to[j+1]-from[j+1]));
        if(dx*dx+dz*dz>.05*.05||Math.abs(dy)>.012)return false;
      }
    }
    return true;
  }
  let pos=[],uv=[],idx=[],last=-1;
  function append(i){
    const row=edges[i],start=pos.length/3;
    pos.push(row[0],row[1],row[2],row[3],row[4],row[5]);
    uv.push(-row[6]/3.2,S[i].s/3.2,row[6]/3.2,S[i].s/3.2);
    return start;
  }
  function triangle(a,b,c){
    const ax=pos[a*3],az=pos[a*3+2];
    const up=(pos[b*3+2]-az)*(pos[c*3]-ax)-(pos[b*3]-ax)*(pos[c*3+2]-az);
    if(up)idx.push(a,up>0?b:c,up>0?c:b);
  }
  for(let i=0;i<S.length-1;){
    if(road[i]&&road[i+1]){last=-1;i++;continue;}
    let end=i+1;
    while(end+1<S.length&&end-i<5&&!(road[end]&&road[end+1])&&follows(i,end+1))end++;
    const a=last<0?append(i):last,b=append(end);
    triangle(a,b,b+1);triangle(a,b+1,a+1);last=b;i=end;
    if(idx.length>=192){
      soilParts.push(fitSoil(pos,uv,idx));pos=[];uv=[];idx=[];last=-1;yield;
    }
  }
  if(idx.length)soilParts.push(fitSoil(pos,uv,idx));
}
let nSteps=0,nRope=0;
for(const C of COURSES){for(const [li,Ln] of C.lines.entries()){const S=K.resample(Ln.p,1.0);if(S.length<2)continue;const h=Ln.branch?1.0:1.18;
  const Y=[],road=[];
  for(const q of S){Y.push(gH(q.x,q.z));road.push(paved(q.x,q.z));}
  yield* soilRibbon(S,road,h,li);
  // 계단: 4m 창 기울기 > 0.16 이면 0.22m 오를 때마다 한 칸
  let acc=0,lastY=Y[0],ropePrev=null,ropeLast=-9;
  for(let i=1;i<S.length;i++){if((i&31)===0)yield;const s=S[i];const i0=Math.max(0,i-2),i1=Math.min(S.length-1,i+2);const gr=Math.abs(Y[i1]-Y[i0])/Math.max(0.5,S[i1].s-S[i0].s);
    if(road[i]){lastY=Y[i];continue;}
    const P=propsAt(s.x,s.z);
    if(gr>0.16){acc=Math.abs(Y[i]-lastY);if(acc>=0.22){lastY=Y[i];const stone=C.steps==="stone"||(C.steps==="mix"&&gr>0.3)||(C.steps==="wood"&&gr>0.42);const ry=Math.atan2(s.tx,s.tz);// 길 가로 방향이 로컬 x
          const y=Y[i];if(stone){box(P,s.x,y+0.02,s.z,h*2+0.1,0.24,0.5,ry,[0.56+rr()*0.06,0.55+rr()*0.06,0.51+rr()*0.05]);}
          else{rod(P,[s.x-s.tz*h,y+0.06,s.z+s.tx*h],[s.x+s.tz*h,y+0.06,s.z-s.tx*h],0.085,"#6a4b31");for(const sd of [-1,1])rod(P,[s.x+s.tz*h*sd*1.02,y-0.1,s.z-s.tx*h*sd*1.02],[s.x+s.tz*h*sd*1.02,y+0.18,s.z-s.tx*h*sd*1.02],0.04,"#5a3f2a");}
          nSteps++;}}else lastY=Y[i];
    // 로프 난간: 기울기 > 0.3 인 곳 왼쪽, 2.5m 마다
    if(gr>0.3&&s.s-ropeLast>=2.5){ropeLast=s.s;const x=s.x-s.tz*(h+0.35),z=s.z+s.tx*(h+0.35),y=gH(x,z);rod(P,[x,y-0.2,z],[x,y+0.95,z],0.045,"#7a5a3c");const top=[x,y+0.85,z];
      if(ropePrev&&Math.hypot(ropePrev[0]-x,ropePrev[2]-z)<3.4){const mid=[(ropePrev[0]+x)/2,(ropePrev[1]+top[1])/2-0.08,(ropePrev[2]+z)/2];rod(P,ropePrev,mid,0.02,"#c9b48a");rod(P,mid,top,0.02,"#c9b48a");nRope++;}ropePrev=top;}
    else if(gr<=0.3&&s.s-ropeLast>3)ropePrev=null;}}}

// The picker and existing course tools use one soil mesh. Assemble the fitted
// pieces once, retaining shared vertices within each strip and one material.
let vertexCount=0,indexCount=0;
for(const g of soilParts){vertexCount+=g.attributes.position.count;indexCount+=g.index.count;}
const pos=new Float32Array(vertexCount*3),uv=new Float32Array(vertexCount*2);
const indices=vertexCount>65535?new Uint32Array(indexCount):new Uint16Array(indexCount);
let base=0,offset=0;
for(const g of soilParts){
  pos.set(g.attributes.position.array,base*3);uv.set(g.attributes.uv.array,base*2);
  for(const i of g.index.array)indices[offset++]=base+i;
  base+=g.attributes.position.count;g.dispose();
}
soilParts.length=0;
const soilGeo=new T.BufferGeometry();
soilGeo.setAttribute("position",new T.BufferAttribute(pos,3));soilGeo.setAttribute("uv",new T.BufferAttribute(uv,2));
soilGeo.setIndex(new T.BufferAttribute(indices,1));soilGeo.computeVertexNormals();
const earth=new T.Mesh(soilGeo,new T.MeshLambertMaterial({map:K.trailSoilTexture(G.renderer)}));
earth.name="trails-soil";earth.receiveShadow=true;earth.matrixAutoUpdate=false;root.add(earth);
G.scene.add(root);API.root=root;
yield;

/* 3) 계곡물 */
const STREAMS=[];
const sCost=()=>(x,z)=>(bld(x,z,2.5)||paved(x,z)?60:0)+(inGarden(x,z,1)?40:0)+(!inMap(x,z)?90:0)+(trailDist(x,z)<2.4?6:0);
function lineOf(C,a,b){const w=findWay(a,b);return w?w.p:null;}
{// A: 405 계곡(위 → 아래) + 403 남쪽 끝(호수공원 남쪽 물가까지)
  const w405=lineOf(COURSES[0],[-306,568],[-137,1088]),w403=lineOf(COURSES[0],[-331,285],[-312,561]);
  if(w405&&w403){const g=w405.slice().reverse();const tail=w403.slice().reverse().filter(p=>p[1]>452);for(const p of tail)g.push(p);g.push([-323,447]);
    STREAMS.push({id:"A1",ko:"신림계곡",guide:g,pts:yield* K.traceStreamSteps(g,{gH,maxOff:22,minOff:3.5,step:4,cost:sCost()})});}
  const w257=lineOf(COURSES[0],[-150,1161],[-344,1458]);if(w257)STREAMS.push({id:"A2",ko:"약수정 계곡",guide:w257,pts:yield* K.traceStreamSteps(w257,{gH,maxOff:22,minOff:3.5,step:4,cost:sCost()})});
  const w280=lineOf(COURSES[1],[99,1548],[195,1763]);if(w280)STREAMS.push({id:"B1",ko:"공대 계곡",guide:w280,pts:yield* K.traceStreamSteps(w280,{gH,maxOff:20,minOff:3.5,step:4,cost:sCost()})});
  if(GD&&GD.stream&&GD.stream.length>4)STREAMS.push({id:"S1",ko:"도림천 상류",pts:GD.stream,garden:true});}
for(const s of STREAMS){const P_=s.pts;let L=0;s.S=K.resample(P_,1.4);L=s.S.length?s.S[s.S.length-1].s:0;s.len=L;
  const h0=gH(P_[0][0],P_[0][1]),h1=gH(P_[P_.length-1][0],P_[P_.length-1][1]);s.down=h0>=h1?1:-1;s.drop=+Math.abs(h0-h1).toFixed(1);}
ends.clear(); // No more endpoint searches after the stream guides.
const streamDist=nearbyDistance(STREAMS.map(s=>s.pts),6,2.2);
API.streams=STREAMS.map(s=>({id:s.id,ko:s.ko,len:Math.round(s.len),drop:s.drop,start:s.pts[0].map(v=>+v.toFixed(1)),end:s.pts[s.pts.length-1].map(v=>+v.toFixed(1))}));


/* 4) 물: 물줄기 리본, 물길 바닥, 소, 다리 */
// The water material uses position, normal and UV. Consecutive sections share
// their two rippled bank vertices; a pool needs only one vertex per rim point.
const W={p:[],u:[],i:[]};
function waterVertex(x,y,z,u,v){const i=W.p.length/3;W.p.push(x,y,z);W.u.push(u,v);return i;}
function waterFace(a,b,c){
  const p=W.p,dx=p[3*b]-p[3*a],dz=p[3*b+2]-p[3*a+2];
  const up=dz*(p[3*c]-p[3*a])-dx*(p[3*c+2]-p[3*a+2]);
  if(up)W.i.push(a,up>0?b:c,up>0?c:b);
}
const ROCKS=[],TREES=[];
const rockAt=(x,z,s,col,sink,sq)=>{ROCKS.push({x,z,y:gH(x,z)-(sink==null?0.15:sink)*s,s:[s*(0.9+rr()*0.5),s*(sq||1)*(0.55+rr()*0.4),s*(0.8+rr()*0.4)],r:rr()*6.28,c:col});};
const GREY=()=>{const k=0.42+rr()*0.16;return [k*1.02,k,k*0.94];};
let nPools=0,nBridges=0;const POOLS=[];
for(const st of STREAMS){const S=st.S;if(S.length<3)continue;const halfW=i=>0.7+0.35*Math.sin(S[i].s*0.08+st.id.length)+0.2*Math.sin(S[i].s*0.31);
  // 소 자리: 60m 마다 기울기가 가장 낮은 곳
  const poolAt=new Set();let cursor=0;for(let s0=25;s0<st.len-20;s0+=58){let best=null;
    while(cursor<S.length&&S[cursor].s<s0)cursor++;
    for(let i=cursor;i<S.length&&S[i].s<=s0+40;i++){const j=Math.min(S.length-1,i+3),k=Math.max(0,i-3);const g=Math.abs(gH(S[j].x,S[j].z)-gH(S[k].x,S[k].z));if(trailDist(S[i].x,S[i].z)<4.5||paved(S[i].x,S[i].z))continue;if(!best||g<best[0])best=[g,i];}
    if(best&&best[0]<1.6){poolAt.add(best[1]);}}
  let previous=-1,bank=null;
  function section(q,width){
    const lx=q.x-q.tz*width,lz=q.z+q.tx*width,rx=q.x+q.tz*width,rz=q.z-q.tx*width;
    const at=waterVertex(lx,gH(lx,lz)+.08,lz,0,q.s/5*st.down);
    waterVertex(rx,gH(rx,rz)+.08,rz,.6,q.s/5*st.down);
    const wide=width+.55;
    const x0=q.x-q.tz*wide,z0=q.z+q.tx*wide,x1=q.x+q.tz*wide,z1=q.z-q.tx*wide;
    return {at,left:[x0,gH(x0,z0)+.045,z0],right:[x1,gH(x1,z1)+.045,z1]};
  }
  for(let i=0;i<S.length-1;i++){if((i&31)===0)yield;
    const a=S[i],b=S[i+1],skip=paved(a.x,a.z)||paved(b.x,b.z)||bld(a.x,a.z,.3)||bld(b.x,b.z,.3)||(!st.garden&&inGarden(a.x,a.z,0));
    if(skip)continue;
    const wa=halfW(i),first=previous===i?bank:section(a,wa);
    bank=section(b,halfW(i+1));previous=i+1;
    waterFace(first.at,first.at+1,bank.at+1);waterFace(first.at,bank.at+1,bank.at);
    const k=.85+.15*Math.sin(a.s*.9);
    gravel(propsAt(a.x,a.z),[first.left,first.right,bank.right,bank.left],[[.33*k,.31*k,.27*k],[.36*k,.34*k,.3*k],[.33*k,.31*k,.27*k],[.3*k,.29*k,.26*k]]);
    // 물가 바위, 물속 돌
    if(rr()<(LOW?0.35:0.6)){const sd=rr()<0.5?-1:1,o=wa+0.4+rr()*0.9;const x=a.x+(-a.tz)*o*sd,z=a.z+a.tx*o*sd;if(trailDist(x,z)>1.6)rockAt(x,z,0.45+rr()*0.75,GREY(),0.2);}
    if(rr()<(LOW?0.12:0.25)){const o=(rr()-0.5)*wa*1.4;rockAt(a.x-a.tz*o,a.z+a.tx*o,0.25+rr()*0.3,GREY(),0.25,0.7);}
    if(poolAt.has(i)){// A pool widens along the current, with exposed stones on the outer bank.
      const radius=1.9+rr()*1.1,ring=[];
      for(let k=0;k<18;k++){
        const angle=k*Math.PI/9;
        const along=Math.cos(angle)*radius*1.38;
        const across=Math.sin(angle)*radius*(.65+.09*Math.sin(angle*2+i));
        ring.push([a.x+along*a.tx-across*a.tz,a.z+along*a.tz+across*a.tx]);
      }
      let hi=-1e9;for(const q of ring)hi=Math.max(hi,gH(q[0],q[1]));hi=Math.max(hi,gH(a.x,a.z));const yy=Math.min(hi,gH(a.x,a.z)+0.7)+0.06;
      const pts=ring.map(q=>waterVertex(q[0],yy,q[1],q[0]*.15,q[1]*.15));
      const contour=ring.map(q=>new T.Vector2(q[0],q[1]));
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[]))waterFace(pts[a],pts[b],pts[c]);
      for(let k=0;k<ring.length;k++){
        if(Math.sin(k*.62+i)+.5*Math.sin(k*1.9)<.5)continue;
        const q=ring[k];
        rockAt(q[0],q[1],.28+rr()*.54,GREY(),.36,.75);
      }
      POOLS.push([+a.x.toFixed(1),+a.z.toFixed(1)]);nPools++;}}
  // 다리: 물줄기와 길(코스 길, 식물원 길)이 엇갈리는 곳
  const paths=[...LINES.map(p=>({p,garden:false})),...((GD&&GD.paths)||[]).map(p=>({p,garden:true}))];
  for(const pa of paths){yield;for(const X of K.crossings(st.pts,pa.p)){if(paved(X.x,X.z))continue;nBridges++;const P=propsAt(X.x,X.z);const tx=X.btx,tz=X.btz,nx=-tz,nz=tx;const half=1.0,len=3.2;
    const y=Math.max(gH(X.x-tx*len/2,X.z-tz*len/2),gH(X.x+tx*len/2,X.z+tz*len/2),gH(X.x,X.z))+0.22;const ry=Math.atan2(-tz,tx);
    if(pa.garden){// 나무다리: 판 + 난간
      box(P,X.x,y,X.z,len+0.6,0.14,half*2,ry,"#8a6440");for(let t=-len/2;t<=len/2;t+=0.3)box(P,X.x+tx*t,y+0.08,X.z+tz*t,0.24,0.03,half*2+0.04,ry,"#a37a50");
      for(const sd of [-1,1]){const ax=X.x-tx*len/2+nx*half*sd,az=X.z-tz*len/2+nz*half*sd,bx=X.x+tx*len/2+nx*half*sd,bz=X.z+tz*len/2+nz*half*sd;rod(P,[ax,y,az],[ax,y+0.9,az],0.05,"#6b4a30",true);rod(P,[bx,y,bz],[bx,y+0.9,bz],0.05,"#6b4a30",true);
        const mx=(ax+bx)/2,mz=(az+bz)/2;rod(P,[ax,y+0.85,az],[mx,y+0.95,mz],0.04,"#6b4a30",true);rod(P,[mx,y+0.95,mz],[bx,y+0.85,bz],0.04,"#6b4a30",true);}}
    else{// 돌다리: 넓적돌 셋 + 받침돌
      for(const o of [-0.62,0,0.62]){const k=0.9+rr()*0.15;box(P,X.x+nx*o,y-0.04+rr()*0.03,X.z+nz*o,len+0.3,0.22,0.58,ry+(rr()-0.5)*0.05,[0.6*k,0.58*k,0.54*k]);}
      for(const sd of [-1,1])rockAt(X.x+tx*sd*(len/2+0.2),X.z+tz*sd*(len/2+0.2),0.9,GREY(),0.35,0.8);}}}}

/* 5) 이정표 */
const signFaces=new Map();
function drawSign(text){
  if(signFaces.has(text))return signFaces.get(text);
  const uv=atlas.draw(256,64,(g,x,y,w,h)=>{g.fillStyle="#5b3e27";g.fillRect(x,y,w,h);g.strokeStyle="rgba(255,240,210,0.6)";g.lineWidth=3;g.strokeRect(x+3,y+3,w-6,h-6);K.text(g,[text],x+6,y+4,w-12,h-8,{c:"#fff4dc"});});
  signFaces.set(text,uv);return uv;
}
function arrowBoard(P,x,y,z,dirx,dirz,uv,len){// 판: 로컬 +x 가 가리키는 방향, 끝을 뾰족하게
  const ry=Math.atan2(-dirz,dirx);M4.makeRotationY(ry);M4.setPosition(x+dirx*len/2,y,z+dirz*len/2);M4.scale(new T.Vector3(len,0.3,0.05));add(P,cube,M4,"#ffffff",uv);
  M4.makeRotationY(ry);M4.setPosition(x+dirx*(len+0.06),y,z+dirz*(len+0.06));add(P,arrow,M4,"#5b3e27");}
let nSigns=0;const SIGNS=[];
function signpost(x,z,up,down){const P=propsAt(x,z),y=gH(x,z);box(P,x,y+1.1,z,0.13,2.4,0.13,0,"#6b4a30");box(P,x,y+2.33,z,0.18,0.06,0.18,0,"#4a3220");
  if(up)arrowBoard(P,x,y+2.0,z,up.dx,up.dz,drawSign(up.t),1.25);if(down)arrowBoard(P,x,y+1.6,z,down.dx,down.dz,drawSign(down.t),1.25);nSigns++;SIGNS.push([+x.toFixed(1),+z.toFixed(1)]);}
for(const C of COURSES){yield;const S=K.resample(C.chain,2);if(S.length<4)continue;const end=S[S.length-1];const upDir=gH(end.x,end.z)>gH(S[0].x,S[0].z)?1:-1;
  const topName=C.id==="C"?"자운암 능선":"연주대 방면";
  for(let i=0;i<S.length;i+=175){const s=S[Math.min(i,S.length-1)];const j=Math.min(S.length-1,i+3),k=Math.max(0,i-3);let tx=S[j].x-S[k].x,tz=S[j].z-S[k].z;const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
    const off=1.9;const x=s.x-tz*off,z=s.z+tx*off;if(paved(x,z)||bld(x,z,0.5)||streamDist(x,z)<1.5)continue;
    const dist=upDir>0?s.s:(S[S.length-1].s-s.s);const ud={dx:tx*upDir,dz:tz*upDir},dd={dx:-tx*upDir,dz:-tz*upDir};
    signpost(x,z,Object.assign(ud,{t:tr(topName)}),i===0?null:Object.assign(dd,{t:tr(C.start)+" "+(dist/1000).toFixed(1)+"km"}));yield;}
  // 코스 시작 큰 안내판
  {const s=upDir>0?S[0]:S[S.length-1],n=upDir>0?S[3]:S[S.length-4];let tx=n.x-s.x,tz=n.z-s.z;const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const x=s.x+tz*2.6,z=s.z-tx*2.6;
    if(!paved(x,z)&&!bld(x,z,0.5)){const P=propsAt(x,z),y=gH(x,z),face=Math.atan2(-tx,-tz);const uv=atlas.draw(300,170,(g,X,Y0,w,h)=>{g.fillStyle="#2f4a2a";g.fillRect(X,Y0,w,h);g.fillStyle="#7a5434";g.fillRect(X,Y0,w,40);
        K.text(g,[{t:tr("관악산 등산로"),c:"#fff2d0"}],X,Y0,w,40);K.text(g,[tr(C.ko),{t:tr("산불 조심, 정해진 길로 다녀요"),k:0.42,w:"500",c:"#dfe8c8"}],X+6,Y0+48,w-12,h-56);});
      const ry=Math.atan2(tx,tz);for(const sd of [-1,1])box(P,x+Math.cos(ry)*0.75*sd,y+0.9,z-Math.sin(ry)*0.75*sd,0.14,1.8,0.14,ry,"#5a3f2a");
      M4.makeRotationY(ry);M4.setPosition(x,y+1.45,z);M4.scale(new T.Vector3(1.6,0.9,0.07));add(P,cube,M4,"#ffffff",uv);
      box(P,x,y+1.98,z,1.9,0.1,0.4,ry,"#4a3220");C.head=[+x.toFixed(1),+z.toFixed(1)];}}}
// 스탬프 자리 말뚝
yield;
const stampSamples=LINES.map(line=>K.resample(line,2));
const STAMPAT=[];for(const [name,re,fb] of STAMPS){yield;const poi=(G.poiBy&&G.poiBy(re))||null;const c=poi?poi.c:fb;let best=null;for(const samples of stampSamples)for(const p of samples){const d=Math.hypot(p.x-c[0],p.z-c[1]);if(!best||d<best[0])best=[d,p];}
  if(!best||best[0]>60)continue;const p=best[1];const x=p.x-p.tz*2.2,z=p.z+p.tx*2.2;if(paved(x,z))continue;const P=propsAt(x,z),y=gH(x,z);
  const uv=atlas.draw(220,90,(g,X,Y0,w,h)=>{g.fillStyle="#7a2f22";g.fillRect(X,Y0,w,h);g.strokeStyle="#f3d9a4";g.lineWidth=4;g.strokeRect(X+4,Y0+4,w-8,h-8);K.text(g,[tr(name),{t:tr("등산 스탬프"),k:0.45,w:"500",c:"#f3d9a4"}],X+6,Y0+6,w-12,h-12);});
  const ry=Math.atan2(p.tx,p.tz);box(P,x,y+0.7,z,0.16,1.4,0.16,0,"#5a3f2a");M4.makeRotationY(ry);M4.setPosition(x,y+1.45,z);M4.scale(new T.Vector3(0.9,0.38,0.06));add(P,cube,M4,"#ffffff",uv);
  STAMPAT.push({name,at:[+x.toFixed(1),+z.toFixed(1)],fromPoi:+best[0].toFixed(1)});}

// Show the signed path and water before populating the surrounding woodland.
const mProps=K.propsMat(atlas.finish());
let propsVerts=0;
for(const buffer of propTiles.values()){
  if(!buffer.p.length)continue;
  yield;
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(buffer.p,3));
  g.setAttribute("normal",new T.BufferAttribute(Int8Array.from(buffer.n,v=>Math.round(v*127)),3,true));
  g.setAttribute("color",new T.Float16BufferAttribute(Uint16Array.from(buffer.c,T.DataUtils.toHalfFloat),3));
  g.setAttribute("uv",new T.BufferAttribute(Uint16Array.from(buffer.u,v=>Math.round(v*65535)),2,true));
  g.setIndex(buffer.i);g.computeBoundingSphere();
  const props=new T.Mesh(g,mProps);
  props.name="trails-props";props.receiveShadow=true;props.matrixAutoUpdate=false;
  props.userData.__pfDone=1; // Terrain-aligned batches are already placed, including short sections at tile edges.
  root.add(props);propsVerts+=props.geometry.attributes.position.count;
}
propTiles.clear();
const mWater=K.streamMat(),waterGeo=surface(W.p,W.u,W.i);
const waterNormals=new Int8Array(W.p.length);
for(let i=1;i<waterNormals.length;i+=3)waterNormals[i]=127;
waterGeo.setAttribute("normal",new T.BufferAttribute(waterNormals,3,true));
const waterVerts=W.p.length/3;
W.p.length=W.u.length=W.i.length=0; // The geometry owns typed copies now.
// The wide reach of Dorimcheon beside the northern approach was only a
// coloured patch on the base map. Keep its surveyed banks and let the
// road meshes pass above the water at crossings.
let riverMesh;
const river=G.D.a.find(a=>a.t==="water"&&a.n==="도림천");
if(river){
  let ring=river.p;
  for(const [axis,limit,side] of [[0,BX0,1],[1,BZ0,1],[0,BX1,-1],[1,BZ1,-1]]){
    const clipped=[];
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],da=(a[axis]-limit)*side,db=(b[axis]-limit)*side;
      if(da>=0)clipped.push(a);
      if(da*db<0){const t=da/(da-db);clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
    }
    ring=clipped;
  }
  if(ring.length>=3){
    const vertices=[],uv=[],indices=[],indicesByPoint=new Map();
    function indexOf(p){
      const key=Math.round(p.x*1000)+","+Math.round(p.y*1000);
      if(!indicesByPoint.has(key)){
        indicesByPoint.set(key,vertices.length/3);
        vertices.push(Math.fround(p.x),gH(p.x,p.y)+.025,Math.fround(p.y));uv.push(p.x*.15,p.y*.15);
      }
      return indicesByPoint.get(key);
    }
    function emit(a,b,c){
      const i=indexOf(a),j=indexOf(b),k=indexOf(c);
      const x=(vertices[3*i]+vertices[3*j]+vertices[3*k])/3,z=(vertices[3*i+2]+vertices[3*j+2]+vertices[3*k+2])/3;
      if(!paved(x,z))indices.push(i,j,k);
    }
    // The base map includes bridge crossings in the water polygon. Clip the
    // water to the same open cells as the road and sidewalk masks.
    function addFace(a,b,c){
      const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a);
      const longest=Math.max(ab,bc,ca);
      if(longest>4&&longest<=16){
        const points=[a,b,c,a.clone().lerp(b,.5),b.clone().lerp(c,.5),c.clone().lerp(a,.5)];
        if(points.every(p=>!paved(p.x,p.y))){emit(a,c,b);return;}
      }
      if(longest>4){
        if(bc>=ab&&bc>=ca)[a,b,c]=[b,c,a];else if(ca>=ab)[a,b,c]=[c,a,b];
        const mid=a.clone().lerp(b,.5);addFace(a,mid,c);addFace(mid,b,c);
        return;
      }
      const face=[a,c,b],masked=face.map(p=>paved(p.x,p.y));
      if(masked.every(Boolean))return;
      if(masked.every(m=>!m)){emit(a,c,b);return;}
      const clipped=[];
      for(let i=0;i<3;i++){
        const j=(i+1)%3;
        if(!masked[i])clipped.push(face[i]);
        if(masked[i]===masked[j])continue;
        let lo=0,hi=1;
        for(let k=0;k<5;k++){
          const t=(lo+hi)/2,x=face[i].x+t*(face[j].x-face[i].x),z=face[i].y+t*(face[j].y-face[i].y);
          if(paved(x,z)===masked[i])lo=t;else hi=t;
        }
        clipped.push(face[i].clone().lerp(face[j],masked[i]?hi:lo));
      }
      for(let i=1;i<clipped.length-1;i++)emit(clipped[0],clipped[i],clipped[i+1]);
    }
    const contour=ring.map(([x,z])=>new T.Vector2(x,z));
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[])){addFace(contour[a],contour[b],contour[c]);yield;}
    const geo=surface(vertices,uv,indices);geo.computeVertexNormals();
    riverMesh=new T.Mesh(geo,mWater);riverMesh.name="trails-dorimcheon";riverMesh.renderOrder=2;G.scene.add(riverMesh);
  }
}
const water=new T.Mesh(waterGeo,mWater);water.name="trails-water";water.matrixAutoUpdate=false;water.renderOrder=2;window.Render?.prepareDetail?.(water);root.add(water);
{let lt=performance.now();water.onBeforeRender=()=>{const n=performance.now(),dt=Math.min(0.1,(n-lt)/1000);lt=n;mWater.userData.rip.offset.y-=dt*0.35;mWater.userData.rip.offset.x+=dt*0.01;};if(riverMesh)riverMesh.onBeforeRender=water.onBeforeRender;}
yield;

/* 6) 길가 숲, 바위, 덤불 */
const ROWS=LOW?[[2.6,0.85],[5.4,0.75],[8.6,0.6]]:[[2.4,0.88],[4.8,0.82],[7.6,0.72],[10.8,0.6]];
const KINDS=["oak","oak","oak","zelkova","zelkova","maple","oak","maple","ginkgo","oak","zelkova","cherry"];
const SHRUB=()=>{const k=rr();return k<0.75?[0.24+rr()*0.06,0.36+rr()*0.08,0.18+rr()*0.05]:[0.36,0.42,0.22];};
for(const C of COURSES)for(const Ln of C.lines){const S=K.resample(Ln.p,3.1);for(const [i,s] of S.entries()){if((i&15)===0)yield;for(const sd of [-1,1])for(const [o0,pr] of ROWS){if(rr()>pr)continue;const o=o0+(rr()-0.5)*1.4,j=(rr()-0.5)*2.2;
      const x=s.x-s.tz*o*sd+s.tx*j,z=s.z+s.tx*o*sd+s.tz*j;if(!inMap(x,z))continue;if(trailDist(x,z)<1.9||streamDist(x,z)<2.2)continue;if(paved(x,z)||(R&&R.blocked&&R.blocked(x,z,1))||bld(x,z,2.2)||inGarden(x,z,2))continue;
      const kind=KINDS[Math.floor(rr()*KINDS.length)];const sc=0.75+rr()*0.5;TREES.push({x,z,s:sc,kind,r:rr()*6.28,v:rr()<0.35?1:0});}
    // 길가 바위, 덤불
    if(rr()<0.32){const sd=rr()<0.5?-1:1,o=1.6+rr()*1.2;const x=s.x-s.tz*o*sd,z=s.z+s.tx*o*sd;if(trailDist(x,z)>1.3&&!paved(x,z)&&!bld(x,z,0.5)&&!inGarden(x,z,0))rockAt(x,z,0.35+rr()*0.6,GREY(),0.2);}
    if(rr()<(LOW?0.12:0.22)){const sd=rr()<0.5?-1:1,o=5+rr()*7;const x=s.x-s.tz*o*sd,z=s.z+s.tx*o*sd;if(trailDist(x,z)>3&&!paved(x,z)&&!bld(x,z,1)&&!inGarden(x,z,0)&&streamDist(x,z)>1.5)rockAt(x,z,1.0+rr()*1.4,GREY(),0.35);}
    if(rr()<(LOW?0.35:0.6)){const sd=rr()<0.5?-1:1,o=1.7+rr()*2.8;const x=s.x-s.tz*o*sd,z=s.z+s.tx*o*sd;if(trailDist(x,z)>1.4&&streamDist(x,z)>1.6&&!paved(x,z)&&!bld(x,z,0.5)&&!inGarden(x,z,0)){const sc=0.7+rr()*0.8;ROCKS.push({x,z,y:gH(x,z)-0.08,s:[sc*1.1,sc*0.9,sc],r:rr()*6.28,c:SHRUB(),shrub:1});}}}}
// 물가에도 나무 몇 줄(계곡 그늘)
for(const st of STREAMS){if(st.garden)continue;for(const [i,s] of K.resample(st.pts,4).entries()){if((i&31)===0)yield;for(const sd of [-1,1]){if(rr()>0.7)continue;const o=2.6+rr()*4;const x=s.x-s.tz*o*sd,z=s.z+s.tx*o*sd;
  if(!inMap(x,z)||trailDist(x,z)<1.9||streamDist(x,z)<2.2||paved(x,z)||bld(x,z,2)||inGarden(x,z,2))continue;TREES.push({x,z,s:0.8+rr()*0.45,kind:rr()<0.3?"zelkova":"oak",r:rr()*6.28,v:rr()<0.4?1:0});}}}

// The water and seasonal callbacks outlive the builder. Drop the planting
// index once the last tree has been chosen, keeping API.paths unchanged.
trailDist=null;
const mLeaf=K.leafMat({flatShading:true});
const C1=new T.Color(),tc=K.rng(99);
const treeItems=[],rockItems=[];
// 입구를 비우면서 목록이 짧아져도 각 행렬은 처음 넣은 자리를 가리킨다.
// Each row holds the transform followed by the three values sent to instanceColor.
const stride=19,treeData=new Float32Array(stride*TREES.length),rockData=new Float32Array(stride*ROCKS.length);
for(const [i,t] of TREES.entries()){
  if((i&127)===0)yield;
  const y=gH(t.x,t.z)-.1,c=K.treeColor(t.kind,tc,C1);
  const m=K.mat(t.x,y,t.z,t.r,t.s,t.s*(.9+rr()*.25),t.s,0,0,treeData,i*stride);
  c.toArray(treeData,m+16);
  treeItems.push({x:t.x,z:t.z,kind:t.kind,m});
}
for(const [i,t] of ROCKS.entries()){
  if((i&127)===0)yield;
  const m=K.mat(t.x,t.y,t.z,t.r,t.s[0],t.s[1],t.s[2],(rr()-.5)*.4,(rr()-.5)*.4,rockData,i*stride);
  rockData.set(t.c,m+16);
  rockItems.push({x:t.x,z:t.z,shrub:t.shrub,m});
}
ROCKS.length=0;
const TCAP=MOB?800:(LOW?1300:2000),RCAP=MOB?800:2000,TRAD=MOB?170:300,RRAD=MOB?130:220;
const imT=new T.InstancedMesh(WoodlandTrees.geometry("broad",6.8,5),WoodlandTrees.material("broad"),TCAP);imT.name="trails-trees";imT.castShadow=!LOW;imT.receiveShadow=true;imT.frustumCulled=false;imT.count=0;
const imR=new T.InstancedMesh(K.rockGeo(0),mLeaf,RCAP);imR.name="trails-rocks";imR.receiveShadow=true;imR.castShadow=false;imR.frustumCulled=false;imR.count=0;
imT.setColorAt(0,C1.set(1,1,1));imR.setColorAt(0,C1.set(1,1,1));
for(const im of [imT,imR]){im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.userData.trails=1;root.add(im);}
// Keep the photographed engineering entrance paving clear, including the tree crowns.
const outsideEntrance=(item,pad)=>!window.EngTowers?.inDoorWalk?.(item.x,item.z,pad);
const CIT=K.cellInstancer(imT,treeItems.filter(t=>outsideEntrance(t,2)),TRAD,64,treeData);
const CIR=K.cellInstancer(imR,rockItems.filter(t=>outsideEntrance(t,.5)),RRAD,64,rockData);
// 숲 지붕 파내기(길 5.5m, 물 4.5m)
try{if(window.Forest&&Forest.carve){const L=[];for(const p of LINES)for(const q of K.resample(p,6))L.push([q.x,q.z,5.5]);for(const st of STREAMS)for(const q of K.resample(st.pts,6))L.push([q.x,q.z,4.5]);Forest.carve(L);API.stats.carved=L.length;}}catch(e){}
// 코스 상자(멀면 전체 숨김)
let bb=[1e9,1e9,-1e9,-1e9];for(const p of LINES)for(const q of p){bb[0]=Math.min(bb[0],q[0]);bb[1]=Math.min(bb[1],q[1]);bb[2]=Math.max(bb[2],q[0]);bb[3]=Math.max(bb[3],q[1]);}
let lastSea=K.season();
const tick=()=>{const c=G.camera;if(!c)return;const x=c.position.x,z=c.position.z;const dx=Math.max(bb[0]-x,0,x-bb[2]),dz=Math.max(bb[1]-z,0,z-bb[3]);root.visible=Math.hypot(dx,dz)<(MOB?500:800);if(!root.visible)return;
  const s=K.season();if(s!==lastSea){lastSea=s;const r=K.rng(99);CIT.recolor(it=>K.treeColor(it.kind,r,C1).toArray(treeData,it.m+16));}
  CIT.fill(x,z);CIR.fill(x,z);};
tick();API._tick=setInterval(tick,450);
API.courses=COURSES.map(C=>({id:C.id,ko:C.ko,lines:C.lines.length,len:Math.round(C.chain.reduce((a,p,i)=>i?a+Math.hypot(p[0]-C.chain[i-1][0],p[1]-C.chain[i-1][1]):0,0)),miss:C.miss||0,head:C.head||null}));
API.stats=Object.assign(API.stats,{courses:API.courses,streams:API.streams,pools:POOLS,bridges:nBridges,steps:nSteps,ropes:nRope,signs:SIGNS,stamps:STAMPAT,trees:TREES.length,rocks:rockItems.length,
  propsVerts,waterVerts,caps:[TCAP,RCAP],radius:[TRAD,RRAD],drawCalls:root.children.length});
API.shown=()=>({trees:CIT.st.shown,rocks:CIR.st.shown});
}
})();
