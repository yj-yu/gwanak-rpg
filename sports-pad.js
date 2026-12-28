/* OSM sports grounds, © OpenStreetMap contributors (ODbL). Shared DEM vertices
   keep adjacent courts on one level. ?sports=0 disables sites, ?sportpad=0 keeps the terrain. */
(function(){
"use strict";
const QS=new URLSearchParams(location.search);
// Match unnamed OSM courts by their centre and area type.
const DEFS=[
 {id:"track",t:"track",c:[-81,-319],kind:"track",name:"대운동장 육상 트랙"},
 {id:"field",t:"pitch",c:[-82,-307],kind:"soccer",name:"대운동장 축구장"},
 {id:"bbW1",t:"pitch",c:[-144,-330],kind:"basketball",name:"대운동장 옆 농구장"},
 {id:"bbW2",t:"pitch",c:[-124,-358],kind:"basketball",name:"대운동장 옆 농구장"},
 {id:"baseball",t:"pitch",c:[-1,-585],kind:"baseball",name:"야구장"},
 {id:"t1",t:"pitch",c:[298,-406],kind:"tennis",name:"테니스장 1-3",courts:3},
 {id:"t4",t:"pitch",c:[281,-369],kind:"tennis",name:"테니스장 4-6",courts:3},
 {id:"t7",t:"pitch",c:[270,-334],kind:"tennis",name:"테니스장 7-8",courts:2},
 {id:"t9",t:"pitch",c:[255,-424],kind:"tennis",name:"테니스장 9-11",courts:3},
 {id:"t12",t:"pitch",c:[236,-390],kind:"tennis",name:"테니스장 12-14",courts:3},
 {id:"etA",t:"pitch",c:[-137,697],kind:"tennis",name:"공과대학 테니스장 A",courts:1},
 {id:"etBC",t:"pitch",c:[-95,688],kind:"tennis",name:"공과대학 테니스장 B&C",courts:2},
 {id:"bbE",t:"pitch",c:[432,110],kind:"basketball",name:"기숙사삼거리 농구장, 풋살장"},
 {id:"dorm",t:"pitch",c:[703,1],kind:"futsal",name:"관악사 운동장 (풋살, 축구)"},
 {id:"bbS",t:"pitch",c:[-14,1320],kind:"basketball",name:"301동 옆 농구장"},
 {id:"tS",t:"pitch",c:[-10,1350],kind:"tennis",name:"301동 옆 테니스장",courts:1}
];
const API=window.SportsPads={defs:DEFS,pads:[],applied:false,off:QS.get("sports")==="0",stats:{}};
// Both the terrain atlas and the sports meshes use the same field axes and surface finishes.
API.stadiumSurface={straight:84.39,innerRadius:36.3,courtLength:28,courtWidth:15,
  track:"#b86455",end:"#6ea493",turf:"#446b42",stripe:"#4b7548",court:"#497f78",apron:"#844d51"};
// 공대 테니스장 A와 B&C 사이 차도는 곧은 한 경사로 오른다(roads.js, engineering-overpass.js).
// 코트 바닥 고르기가 길 쪽으로 번져 노면을 끌어내리지 않게, 길 폭 안은 도로 높이를 그대로 둔다.
API.overpass={A:[-136.4,620],B:[-102.2,756],half:8.2};
{
  const {A,B}=API.overpass,dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;
  API.overpassKeep=(x,z)=>{
    const rx=x-A[0],rz=z-A[1],t=rx*ux+rz*uz;if(t<-6||t>L+6)return 0;
    const k=Math.max(0,Math.min(1,(API.overpass.half+1.5-Math.abs(-rx*uz+rz*ux))/1.5));
    return k*k*(3-2*k);
  };
}
// 다리(OSM 457001535) 밑: 상판 높이를 유지하고 보이는 지면과 하부 보행면을 함께 코트 높이로 내린다.
// 다리 양 끝 4m 동안 교대 쪽으로 다시 오른다(engineering-overpass.js가 교대 벽을 세운다).
API.overpass.bridge=[[-127.5,657.8],[-113,716]];
{
  const [a,b]=API.overpass.bridge,dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
  API.overpassUnder=(x,z)=>{
    const t=((x-a[0])*dx+(z-a[1])*dz)/L;
    const e=Math.max(0,Math.min(1,Math.min(t-1,L-1-t)/4));if(!e)return 0;
    // 다리 옆 띠(난간 밖부터 코트 가장자리까지)도 코트 높이로 고르게 내린다. 예전엔 overpassKeep의 끝자락에서
    // 도로로 고른 12m 격자 땅이 섞여 난간 밖 띠가 톱니처럼 오르내렸다(2026-12-07 사용자 스크린샷).
    const d=Math.abs(((z-a[1])*dx-(x-a[0])*dz)/L),k=Math.max(0,Math.min(1,(API.overpass.half+5-d)/2));
    return e*e*(3-2*e)*k*k*(3-2*k);
  };
}
API.overpassBand=()=>API.overpass.half+5;
// The roadway and the court floor overlap in plan. Use the walker's last foot
// height to choose the level; the open ends of the deck stay ordinary road.
API.bridgePassage=function(rail,courtY,groundHeight){
  const [a,b]=API.overpass.bridge,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const ux=dx/length,uz=dz/length,abut=4.6;
  const along=(x,z)=>(x-a[0])*ux+(z-a[1])*uz;
  const across=(x,z)=>(z-a[1])*ux-(x-a[0])*uz;
  const near=(x,z)=>x>a[0]-18&&x<b[0]+18&&z>a[1]-12&&z<b[1]+12;
  const deck=s=>groundHeight(a[0]+ux*s,a[1]+uz*s);
  function lowerGround(x,y,z){
    const cut=API.overpassUnder(x,z);
    return y+(Math.min(y,courtY-.02)-y)*cut;
  }
  function walkHeight(x,z,feet){
    if(!near(x,z))return;
    const s=along(x,z),d=Math.abs(across(x,z));
    if(s<=abut||s>=length-abut||d>API.overpassBand())return;
    if(d>rail||feet<deck(s)-1.15)return lowerGround(x,groundHeight(x,z),z);
  }
  // Sweep the body's projected width against the same two rail lines as the mesh.
  function blocks(x,z,nx,nz,feet,radius=.28,spine=0,yaw=0){
    if(!near(x,z)&&!near(nx,nz))return false;
    const s=along(x,z),t=along(nx,nz),d=across(x,z),e=across(nx,nz);
    if(Number.isFinite(feet)&&feet<deck(s)-1.15){
      // Beneath the deck, railings are overhead. The end abutments are solid.
      return Math.abs(e)<rail+radius&&s>abut&&s<length-abut&&(t<=abut||t>=length-abut);
    }
    const lateral=radius+spine*Math.abs(Math.cos(yaw)*ux-Math.sin(yaw)*uz);
    const axial=radius+spine*Math.abs(Math.sin(yaw)*ux+Math.cos(yaw)*uz);
    if(Math.max(s,t)<-axial||Math.min(s,t)>length+axial)return false;
    for(const side of [-rail,rail]){
      const before=d-side,after=e-side;
      if(before*after<0||Math.abs(after)<=lateral&&Math.abs(after)<Math.abs(before))return true;
      if(Math.abs(after)<=lateral&&(s < -axial&&t >= -axial||s > length+axial&&t <= length+axial))return true;
    }
    return false;
  }
  return {lowerGround,walkHeight,blocks};
};
API.obb=function(P){
  let best=null;
  for(let i=0;i<P.length;i++){
    const a=P[(i+1)%P.length],b=P[i],ang=Math.atan2(b[1]-a[1],b[0]-a[0]),ca=Math.cos(ang),sa=Math.sin(ang);
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for(const [x,z] of P){
      const u=x*ca+z*sa,v=z*ca-x*sa;
      u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
    }
    const L=u1-u0,W=v1-v0,ar=L*W;
    if(!best||ar<best.ar){
      const u=(u0+u1)/2,v=(v0+v1)/2;
      best={ar,ang,L,W,cx:u*ca-v*sa,cz:u*sa+v*ca};
    }
  }
  if(best.L<best.W){[best.L,best.W]=[best.W,best.L];best.ang+=Math.PI/2;}
  return best;
};
if(API.off)return;
const FLAT=QS.get("sportpad")!=="0";

function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
function edgeDist(x,z,P){
  // Skip the square root for candidates known to be farther. Leave a
  // rounding margin so tied corners still use the original hypot result.
  let best=1e9,limit=Infinity;
  for(let i=0,j=P.length-1;i<P.length;j=i++){
    const a=P[j],b=P[i],dx=b[0]-a[0],dz=b[1]-a[1],rx=x-a[0],rz=z-a[1];
    const f=(rx*dx+rz*dz)/(dx*dx+dz*dz||1),t=f<0?0:f>1?1:f;
    const ex=rx-dx*t,ez=rz-dz*t,r=ex*ex+ez*ez;
    if(r<=limit){
      const d=Math.hypot(ex,ez);
      if(d<best){best=d;limit=r*(1+16*Number.EPSILON);}
    }
  }
  return best;
}
function padDistance(x,z,rings){
  for(let i=0;i<rings.length;i++)if(pip(x,z,rings[i]))return 0;
  let d=Infinity;
  for(let i=0;i<rings.length;i++)d=Math.min(d,edgeDist(x,z,rings[i]));
  return d;
}
const cen=P=>{let x=0,z=0;for(const p of P){x+=p[0];z+=p[1];}return [x/P.length,z/P.length];};

function apply(D){
  if(!D?.hm||!D.a||firstHV)return D;
  const t0=performance.now();
  const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,CW=(X1-X0)/(GN-1),CH=(Z1-Z0)/(GN-1),M=2.5;
  const pads=[];
  for(const d of DEFS){let best=null,bd=12;for(const a of D.a){if(a.t!==d.t)continue;const c=cen(a.p),dd=Math.hypot(c[0]-d.c[0],c[1]-d.c[1]);if(dd<bd){bd=dd;best=a;}}
    if(!best)continue;const P=best.p;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}
    const vs=new Set();const c0=Math.max(0,Math.floor((x0-M-X0)/CW)),c1=Math.min(GN-2,Math.floor((x1+M-X0)/CW)),r0=Math.max(0,Math.floor((z0-M-Z0)/CH)),r1=Math.min(GN-2,Math.floor((z1+M-Z0)/CH));
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const cx=X0+c*CW,cz=Z0+r*CH;let hit=P.some(p=>p[0]>=cx&&p[0]<=cx+CW&&p[1]>=cz&&p[1]<=cz+CH);
      for(let i=0;i<=4&&!hit;i++)for(let j=0;j<=4&&!hit;j++){const x=cx+CW*i/4,z=cz+CH*j/4;if(pip(x,z,P)||edgeDist(x,z,P)<M)hit=true;}
      if(hit){vs.add(r*GN+c);vs.add(r*GN+c+1);vs.add((r+1)*GN+c);vs.add((r+1)*GN+c+1);}}
    pads.push({id:d.id,kind:d.kind,name:d.name,courts:d.courts||0,P,vs});}
  // 꼭짓점을 나누는 코트는 한 단으로 묶는다
  const par=pads.map((_,i)=>i),f=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;};
  for(let i=0;i<pads.length;i++)for(let j=i+1;j<pads.length;j++){for(const v of pads[j].vs)if(pads[i].vs.has(v)){par[f(j)]=f(i);break;}}
  const CL=new Map();pads.forEach((p,i)=>{const k=f(i);if(!CL.has(k))CL.set(k,{ids:[],vs:new Set()});const c=CL.get(k);c.ids.push(p.id);for(const v of p.vs)c.vs.add(v);});
  const owner=new Map(),ring=new Map();let maxCh=0,nv=0;
  for(const [k,c] of CL){let s=0;for(const v of c.vs)s+=HV[v];c.level=Math.round(s/c.vs.size*10)/10;for(const v of c.vs)owner.set(v,c);}
  for(const [k,c] of CL){for(const v of c.vs){const r=Math.floor(v/GN),cc=v%GN;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=r+dr,c2=cc+dc;if(rr<0||c2<0||rr>=GN||c2>=GN)continue;const w=rr*GN+c2;if(owner.has(w))continue;
      if(!ring.has(w))ring.set(w,[]);const l=ring.get(w);if(!l.includes(c))l.push(c);}}}
  if(FLAT){for(const [v,c] of owner){maxCh=Math.max(maxCh,Math.abs(HV[v]-c.level));HV[v]=c.level;nv++;}
    for(const [v,l] of ring){const t=l.reduce((a,c)=>a+c.level,0)/l.length;HV[v]=Math.round((HV[v]+(t-HV[v])*0.45)*10)/10;}}
  for(const p of pads){const c=owner.get([...p.vs][0]);p.level=c.level;p.cluster=c.ids[0];delete p.vs;}
  API.pads=pads;API.applied=FLAT;API.stats={pads:pads.length,clusters:CL.size,vertices:nv,ring:FLAT?ring.size:0,maxChange:Math.round(maxCh*10)/10,ms:Math.round(performance.now()-t0)};
  firstHV=HV;console.log("[SPORTS-PAD]",JSON.stringify(API.stats));return D;}
// OSM way 435330209 is the larger sand parcel. The four field edges use the
// same goal axis as the game, inset from the north and east service lanes.
API.preparePracticeGround=D=>{
  if(API.rotc||!D.a.some(a=>a.t==="sand"&&pip(287,655,a.p)))return;
  const north=[289.5,632],south=[282,685.5],dx=south[0]-north[0],dz=south[1]-north[1];
  const length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length;
  const cx=(north[0]+south[0])/2,cz=(north[1]+south[1])/2,L=length/2+1.65,W=15.5;
  const point=(u,v)=>[cx+u*ux-v*uz,cz+u*uz+v*ux];
  const edge=(x,z)=>Math.max(Math.abs((x-cx)*ux+(z-cz)*uz)-L,Math.abs((z-cz)*ux-(x-cx)*uz)-W);
  const P=[point(-L,W),point(-L,-W),point(L,-W),point(L,W)];
  const X=P.map(p=>p[0]),Z=P.map(p=>p[1]);
  const bounds=[Math.floor(Math.min(...X)),Math.floor(Math.min(...Z)),Math.ceil(Math.max(...X)),Math.ceil(Math.max(...Z))];
  const layout={cx,cz,ang:Math.atan2(dz,dx),L:length,W:W*2};
  const pad=API.rotc={id:"rotc",kind:"soccer",name:"학군단 운동장",cluster:"rotc",P,bounds,layout,north,south,edge};
  API.pads.push(pad);API.stats.pads++;API.stats.clusters++;
  const [x0,z0,x1,z1]=D.bounds,{n,v}=D.hm,cw=(x1-x0)/(n-1),ch=(z1-z0)/(n-1);
  pad.level=v[Math.round((cz-z0)/ch)*n+Math.round((cx-x0)/cw)];
  if(!FLAT)return;
  const northApron=point(-L-7,0),eastApron=point(-L+14.1,-W-7);
  gradeTerrain(D,pad,12,7,4,raw=>(raw(...northApron)+raw(...eastApron))/2);
};

// The campus DEM correction arrives after the sports survey. OSM way
// 1469947541 meets the northwest perimeter. Use its field-side endpoint as
// the common level for the track, pitch and two courts shown by SNU Athletics.
API.prepareStadium=D=>{
  if(API.stadium||!FLAT)return;
  const grounds=API.pads.filter(p=>["track","field","bbW1","bbW2"].includes(p.id));
  const site=D.a.find(a=>a.t==="stadium"&&a.n==="대운동장");
  if(!site||grounds.length!==4)return;
  const rings=[site.p,...grounds.filter(p=>p.kind==="basketball").map(p=>p.P)];
  const lower=[-188.6,-267.7],upper=[-160.6,-272.7],access=[lower,upper];
  const flights=[];
  for(const r of D.r){
    if(r.t!=="steps"||r.p.length<2||!r.p.every(([x,z])=>x>-187&&x<-171&&z>-272&&z<-267))continue;
    const xs=r.p.map(p=>p[0]),lo=Math.min(...xs),hi=Math.max(...xs),span=hi-lo;
    if(span<=0)continue;
    // Leave each landing flat across the interpolation cells at its ends.
    const inset=Math.min(.83,span*.27);
    flights.push([lo+inset,hi-inset]);
  }
  const pts=rings.flat().concat(access),xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
  const bounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
  const pad=API.stadium={id:"stadium",bounds,edge(x,z){
    const edge=padDistance(x,z,rings);
    if(!edge)return 0;
    // Closely follow the narrow west staircase and upper passage. The parking
    // aisle lies beyond this strip and keeps its existing road grade.
    if(x< -196||x> -153||z< -280||z> -260)return edge;
    return Math.min(edge,3*Math.max(0,edgeDist(x,z,access)-1.7));
  }};
  const mobile=window.__isMobile??(!!window.__isMobile||/Android|iPhone|iPad/i.test(navigator.userAgent));
  pad.sub=mobile||QS.get("gfx")==="low"?9:8;
  let fieldY;
  // Three mapped flights (OSM ways 1469947535/37/39) alternate with level
  // landings. Split the measured rise between the lower path and the field.
  pad.dropFraction=(x,z)=>{
    if(!flights.length||x>=-171.9||z< -280||z> -260)return 0;
    let remaining=0;
    for(const [lo,hi] of flights)remaining+=Math.max(0,Math.min(1,(hi-x)/(hi-lo)));
    return remaining/flights.length;
  };
  gradeTerrain(D,pad,pad.sub,16,11,(raw,base)=>{
    // Keep the model, player and soil on the same plane even when the sports
    // assets build before the adjacent road terrain in the startup queue.
    if(fieldY==null)fieldY=raw(-90.9,-388.6);
    pad.drop=fieldY-raw(...lower);
    for(const p of grounds)p.level=fieldY+base;
    return fieldY;
  },true);
};

// The OSM courts were surveyed against the coarse DEM. The campus relief loads
// later; anchor each precinct to that relief and share the local surface with
// the road renderer, pedestrian height and picking, just like the stadium.
API.prepareCourts=D=>{
  if(!FLAT||API.courts)return;
  const clusters=new Map();
  for(const p of API.pads){
    if(p.cluster==="track"||p.id==="rotc")continue;
    if(!clusters.has(p.cluster))clusters.set(p.cluster,[]);
    clusters.get(p.cluster).push(p);
  }
  const patches=[],rows=new Uint32Array(D.hm.n),hits=[];
  // 운동장이 있는 행만 연속으로 보관한다. 행과 구역 번호 0은 빈 땅이다.
  let size=1;
  const [x0,z0,x1,z1]=D.bounds,n=D.hm.n,cw=(x1-x0)/(n-1),ch=(z1-z0)/(n-1);
  for(const [id,pads] of clusters){
    const outlines=pads.map(p=>{
      if(p.kind==="baseball")return p.P;
      const o=API.obb(p.P),c=Math.cos(o.ang),s=Math.sin(o.ang);
      return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[
        o.cx+c*u*o.L/2-s*v*o.W/2,o.cz+s*u*o.L/2+c*v*o.W/2]);
    });
    const vertices=outlines.flat(),xs=vertices.map(p=>p[0]),zs=vertices.map(p=>p[1]);
    const bounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
    const patch={id:"courts-"+id,bounds,tennisBridge:pads.some(p=>p.id==="etA"||p.id==="etBC"),edge(x,z){
      return padDistance(x,z,outlines);
    }};
    // 76-1 has a road-level playing deck above a lower pedestrian approach.
    // Keep the hillside below the slab on the cafeteria side of the rooftop.
    const garage=id==="bbE"?API.obb(pads[0].P):null;
    let level;
    if(garage){
      const c=Math.cos(garage.ang),s=Math.sin(garage.ang);
      patch.deck=garage;
      const [a,b]=pads[0].P,len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
      // The court meets the road at its upper edge. The west garage entrance
      // opens onto a lower drive, two metres below the road-facing storey.
      patch.garageGrade=(x,z,y,roof)=>{
        const dx=x-a[0],dz=z-a[1],u=dx*ux+dz*uz,d=dx*uz-dz*ux;
        const w=Math.max(0,Math.min(1,(u+5)/4,(28-u)/6,(19-d)/6,(d+12)/4));
        const floor=roof-6.64+.009*(u-11)+.005*d-.79*Math.max(0,Math.min(1,(1-d)/3));
        return y+(floor-y)*w*w*(3-2*w);
      };
      patch.deckEdge=(x,z)=>Math.max(Math.abs((x-garage.cx)*c+(z-garage.cz)*s)-garage.L/2,
        Math.abs((z-garage.cz)*c-(x-garage.cx)*s)-garage.W/2);
    }
    gradeTerrain(D,patch,4,16,8,(raw,base)=>{
      if(level==null)level=garage?raw(442.85,92.15):vertices.reduce((sum,[x,z])=>sum+raw(x,z),0)/vertices.length;
      for(const p of pads)p.level=level+base;
      return level;
    },true);
    for(let j=Math.floor((bounds[1]-16-z0)/ch);j<Math.ceil((bounds[3]+16-z0)/ch);j++)
      for(let i=Math.floor((bounds[0]-16-x0)/cw);i<Math.ceil((bounds[2]+16-x0)/cw);i++)
        if(patch.ownsCell(i,j)){
          if(!rows[j]){rows[j]=size;size+=n;}
          hits.push(rows[j]+i,patches.length+1);
        }
    patches.push(patch);
  }
  const cells=new (patches.length<256?Uint8Array:Uint16Array)(size);
  for(let k=0;k<hits.length;k+=2)cells[hits[k]]=hits[k+1];
  API.courts={
    mount(ground,raw,base){for(const p of patches)p.mount(ground,raw,base);},
    resample(raw){for(const p of patches)p.resample(raw);},
    ownsCell(i,j){return !!(rows[j]&&i>=0&&i<n&&cells[rows[j]+i]);},
    heightAt(x,z){
      const offset=rows[Math.floor((z-z0)/ch)];if(!offset)return;
      const i=Math.floor((x-x0)/cw);if(i<0||i>=n)return;
      const id=cells[offset+i];if(id)return patches[id-1].heightAt?.(x,z);
    }
  };
};

// Replace only the local DEM triangles. Heights, picking and the render mesh
// share their diagonals, including where a field meets a higher path or bank.
function gradeTerrain(D,pad,sub,margin,blend,levelAt,sparse=false){
  const {bounds}=pad,[x0,z0,x1,z1]=D.bounds,n=D.hm.n,cw=(x1-x0)/(n-1),ch=(z1-z0)/(n-1);
  const i0=Math.floor((bounds[0]-margin-x0)/cw),i1=Math.ceil((bounds[2]+margin-x0)/cw);
  const j0=Math.floor((bounds[1]-margin-z0)/ch),j1=Math.ceil((bounds[3]+margin-z0)/ch);
  const nx=i1-i0,nz=j1-j0,nearCell=new Uint8Array(nx*nz);
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
    const x=x0+(i+.5)*cw,z=z0+(j+.5)*ch;
    nearCell[(j-j0)*nx+i-i0]=!sparse||pad.edge(x,z)<=margin+Math.hypot(cw,ch)/2;
  }
  pad.ownsCell=(i,j)=>i>=i0&&i<i1&&j>=j0&&j<j1&&nearCell[(j-j0)*nx+i-i0]!==0;
  pad.mount=(ground,rawHeight,base)=>{
    const cols=nx*sub,rows=nz*sub,left=x0+i0*cw,top=z0+j0*ch;
    const sx=cw/sub,sz=ch/sub,grid=window.PondTerrain?.grid;
    let geo;
    if(grid)geo=grid(D.bounds,left,top,sx,sz,cols,rows);
    else{
      geo=new THREE.PlaneGeometry(cols*sx,rows*sz,cols,rows);
      geo.rotateX(-Math.PI/2);geo.translate(left+cols*sx/2,0,top+rows*sz/2);
      const {position:p,uv}=geo.attributes;
      for(let k=0;k<p.count;k++)uv.setXY(k,(p.getX(k)-x0)/(x1-x0),1-(p.getZ(k)-z0)/(z1-z0));
    }
    const pos=geo.attributes.position,idx=ground.geometry.index;
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
      if(pad.ownsCell(i,j))idx.array.fill(0,(j*(n-1)+i)*6,(j*(n-1)+i+1)*6);
    }
    idx.needsUpdate=true;
    const buffer=Math.hypot(sx,sz);
    // Share edge weights with the road pass, then release them. Heights
    // stay available for walking without retaining the grading workspace.
    let weights,drops;
    function prepareWeights(){
      weights=new Float32Array(pos.count);
      drops=pad.dropFraction?new Float32Array(pos.count):null;
      const south=pad.tennisBridge&&API.overpass.bridge[1];
      for(let k=0;k<pos.count;k++){
        const x=pos.getX(k),z=pos.getZ(k);
        // The parking deck itself will support the courts. Keep lower ground
        // visible below its south and west facades while grading the road entrance.
        const deck=pad.deck;
        const apron=deck?((z-deck.cz)*Math.cos(deck.ang)-(x-deck.cx)*Math.sin(deck.ang)<-deck.W/2+3):true;
        // 남쪽 교대에서 서편 인도가 다시 시작하는 8m는 코트 A 대신 도로의 원래 경사를 따른다.
        const landing=south&&x>=south[0]-API.overpass.half&&x<=south[0]&&z>=south[1]&&z<=south[1]+8;
        const t=landing||deck&&!apron?1:Math.max(0,Math.min(1,(pad.edge(x,z)-buffer)/blend));
        weights[k]=Math.max(t*t*(3-2*t),API.overpassKeep(x,z));
        if(drops)drops[k]=pad.dropFraction(x,z);
      }
    }
    prepareWeights();
    if(sparse){
      const row=cols+1,index=geo.index.array;
      // Reuse the cell mask: 0 outside, 1 detailed, 2 level. Count once
      // so a temporary array of every corner is not needed at startup.
      let count=0,maxIndex=0;
      for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
        if(!nearCell[j*nx+i])continue;
        const start=sub*(j*row+i);
        let flat=true;
        for(let r=0;flat&&r<=sub;r++)for(let c=0;c<=sub;c++){
          const v=start+r*row+c;
          if(weights[v]||drops?.[v]){flat=false;break;}
        }
        nearCell[j*nx+i]=flat?2:1;
        count+=flat?6:sub*sub*6;
        maxIndex=start+sub*(row+1);
      }
      const Index=maxIndex>=65535?Uint32Array:Uint16Array,faces=new Index(count);
      let at=0;
      for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
        const kind=nearCell[j*nx+i];
        if(!kind)continue;
        if(kind===2){
          const start=sub*(j*row+i),west=start+sub*row,east=start+sub;
          faces[at++]=start;faces[at++]=west;faces[at++]=east;
          faces[at++]=west;faces[at++]=west+sub;faces[at++]=east;
        }else for(let k=0;k<sub;k++){
          const first=(sub*j*cols+sub*i+k*cols)*6;
          for(let n=first;n<first+sub*6;n++)faces[at++]=index[n];
        }
      }
      geo.setIndex(new THREE.BufferAttribute(faces,1));
    }
    const H=new Float32Array(pos.count);// 걷기와 도로가 쓰는 높이(다리 밑은 보이는 땅과 다르다)
    const shape=raw=>{
      const level=levelAt(raw,base);pad.level=level+base;
      for(let k=0;k<pos.count;k++){
        const w=weights[k],x=pos.getX(k),z=pos.getZ(k);
        const target=drops?level-pad.drop*drops[k]:level;
        let y=w?target+(raw(x,z)-target)*w:target;
        if(pad.deck&&pad.deckEdge(x,z)<buffer)y=Math.min(y,level-.09);
        if(pad.garageGrade)y=pad.garageGrade(x,z,y,level);
        H[k]=y;const under=API.overpassUnder(x,z);
        pos.setY(k,under?y+(Math.min(y,target-.02)-y)*under:y);
      }
      pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
    };
    shape(rawHeight);
    pad.resample=raw=>{
      if(!weights)prepareWeights();
      shape(raw);
      weights=drops=null;
    };
    const right=left+cols*sx,bottom=top+rows*sz;
    pad.heightAt=(x,z)=>{
      if(x<left||x>=right||z<top||z>=bottom)return;
      if(pad.deck&&pad.deckEdge(x,z)<=0)return pad.level-base;
      const u=(x-left)/sx,v=(z-top)/sz;
      const i=Math.floor(u),j=Math.floor(v);
      if(sparse&&!pad.ownsCell(i0+Math.floor(i/sub),j0+Math.floor(j/sub)))return;
      const a=j*(cols+1)+i,b=a+cols+1,f=u-i,g=v-j,Y=k=>H[k];
      return f+g<=1?Y(a)+(Y(a+1)-Y(a))*f+(Y(b)-Y(a))*g:
        Y(b+1)+(Y(b)-Y(b+1))*(1-f)+(Y(a+1)-Y(b+1))*(1-g);
    };
    // 고가 양쪽 주차 띠만 중앙 노면에 잇는다. 교대 4.6m와 코트 메시, 하부 보행면은 유지한다.
    if(pad.tennisBridge){
      const [a,b]=API.overpass.bridge,dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
      const ux=dx/L,uz=dz/L,raw=pad.heightAt;
      pad.heightAt=(x,z)=>{
        const y=raw(x,z),d=Math.abs((z-a[1])*ux-(x-a[0])*uz);
        if(y==null||d<=3.6||d>=6.45)return y;
        const s=(x-a[0])*ux+(z-a[1])*uz;
        if(s<=4.6||s>=L-4.6)return y;
        const target=raw(a[0]+ux*s,a[1]+uz*s);
        if(target==null)return y;
        // 차로 안쪽 3.6m를 보존하고 포장 끝을 지나서만 원래 지형으로 돌아간다.
        const k=Math.min(1,d-3.6,(6.45-d)/.1,(s-4.6)/2,(L-s-4.6)/2);
        return y+(target-y)*k*k*(3-2*k);
      };
    }
    const mesh=new THREE.Mesh(geo,ground.material);mesh.name=pad.id+"-terrain";mesh.receiveShadow=true;ground.add(mesh);
    // Campus picking passes the parent mesh with recursive=false. Delegate
    // both recursive and direct picks to this same public terrain target.
    let castDeck;
    if(pad.deck){
      const o=pad.deck,surface=new THREE.PlaneGeometry(o.L,o.W);
      surface.rotateX(-Math.PI/2);surface.rotateY(-o.ang);
      surface.translate(o.cx,pad.level-base,o.cz);
      const p=surface.attributes.position,uv=surface.attributes.uv;
      for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-x0)/(x1-x0),1-(p.getZ(i)-z0)/(z1-z0));
      const deck=new THREE.Mesh(surface,ground.material);deck.name="junction-court-deck";
      ground.add(deck);castDeck=deck.raycast.bind(deck);deck.raycast=()=>{};
    }
    const castGround=ground.raycast,castField=mesh.raycast.bind(mesh);
    mesh.raycast=()=>{};
    ground.raycast=function(ray,hits){
      castGround.call(this,ray,hits);
      const start=hits.length;castField(ray,hits);castDeck?.(ray,hits);
      for(let i=start;i<hits.length;i++)hits[i].object=this;
    };
  };
}
let firstHV=null;
// The full-screen map uses a second copy.
function reuse(d){if(firstHV&&d.hm&&d.hm.v&&d.hm.v.length===firstHV.length&&d.hm.v!==firstHV){for(let i=0;i<firstHV.length;i++)d.hm.v[i]=firstHV[i];}}
API.apply=apply;

// Reuse the shared heights when campus.json is fetched again.
const of=window.fetch;if(!of)return;
window.fetch=function(u,o){const p=of.apply(this,arguments);let s="";try{s=typeof u==="string"?u:(u&&u.url)||"";}catch(e){}
  if(!/(^|\/)campus\.json(\?|$)/.test(s))return p;
  return p.then(r=>{if(!r||!r.ok)return r;const j=r.json.bind(r);r.json=()=>j().then(d=>{try{if(firstHV)reuse(d);else apply(d);}catch(e){console.warn("SPORTS-PAD",e);}return d;});return r;});};
})();
