/* Yeongeon campus: lazy, separately georeferenced SNU medical campus world.
   Geometry source: OpenStreetMap; elevation: Open-Meteo; official building names: SNU Medicine campus map.
   The region is fetched and built only after the player uses the Yeongeon shuttle kiosk. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.Yeongeon={ready:false,active:false,loading:false,loaded:false,off:QS.get("yeongeon")!=="1",stats:{},data:null,root:null,records:[],labels:[],portal:null,returnPoint:null,contains:()=>false,heightAt:()=>0,buildingAt:()=>null,nearbyBuilding:()=>null,interact:()=>false};
if(API.off)return;
const WORLD_ORIGIN=[126.951,37.462],BASE=40;
const STATIC_BOUNDS=[3976.24,-13545.32,4904.05,-12660.71];
const ENTRY=[4494.82,-13100.45];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Reject corrupt or wrong-coordinate maps before allocating regional GPU resources.
const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
function validateMap(data){
 if(data?.campus!=="yeongeon"||!point(data.origin)||data.origin.some((v,i)=>v!==WORLD_ORIGIN[i]))return false;
 const b=data.bounds,n=data.hm?.n,v=data.hm?.v;
 if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite)||b[0]>=b[2]||b[1]>=b[3])return false;
 if(!Number.isSafeInteger(n)||n<2||!Array.isArray(v)||v.length!==n*n||!v.every(Number.isFinite))return false;
 const paths=(rows,min)=>Array.isArray(rows)&&rows.every(row=>row&&Array.isArray(row.p)&&row.p.length>=min&&row.p.every(point));
 if(!paths(data.b,3)||!data.b.length||data.b.some(row=>row.c!=null&&!point(row.c))||!paths(data.r,2)||!paths(data.a,3))return false;
 if(data.trees!=null&&(!Array.isArray(data.trees)||!data.trees.every(row=>row&&point(row.p||row.point))))return false;
 return data.entry==null||point(data.entry);
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function contains(x,z){const b=API.data?.bounds||STATIC_BOUNDS;return x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3];}
API.contains=contains;
function heightAt(x,z){
 const d=API.data;if(!d?.hm?.v)return 34-BASE;
 const b=d.bounds,n=d.hm.n,v=d.hm.v;
 const u=clamp((x-b[0])/(b[2]-b[0])*(n-1),0,n-1),w=clamp((z-b[1])/(b[3]-b[1])*(n-1),0,n-1);
 const i=Math.min(n-2,Math.floor(u)),j=Math.min(n-2,Math.floor(w)),a=u-i,c=w-j,k=j*n+i;
 return (v[k]*(1-a)*(1-c)+v[k+1]*a*(1-c)+v[k+n]*(1-a)*c+v[k+n+1]*a*c)-BASE;
}
API.heightAt=heightAt;
function area(poly){let a=0;for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;}
function inside(x,z,p){let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
function segmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);}
function bounds(p){let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for(const q of p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}return [x0,z0,x1,z1];}
function addQuad(out,a,b,c,d){out.push(...a,...b,...c,...a,...c,...d);}
function meshFrom(out,material,name,parent){
 if(!out.length)return null;const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(out,3));geo.computeVertexNormals();
 const m=new T.Mesh(geo,material);m.name=name;m.castShadow=false;m.receiveShadow=true;parent.add(m);return m;
}
function styleOf(b){
 const id=String(b.d||"").toUpperCase(),s=(b.n+" "+(b.en||"")).toLowerCase(),tag=(b.mat||"").toLowerCase();
 if(id==="D"||/대한의원|daehan hospital|구본관/.test(s))return "historic";
 if(id==="1"||/행정관|administrative building/.test(s))return "historic";
 if(["A","B","C","E","F","G","I","N","R","S","T"].includes(id)||/hospital|병원|연구원|research center/.test(s))return "hospital";
 if(["18","25","26","H"].includes(id)||/dorm|생활관|기숙사|residence/.test(s))return "dorm";
 if(["4","9","12","13","14","16","17","20","21","22"].includes(id)||/library|도서관|연구동|연구소/.test(s))return "institution";
 if(/brick|벽돌/.test(tag))return "brick";
 if(/glass|curtain/.test(tag))return "glass";
 return "campus";
}
function materials(){
 const make=(color,rough=.82,metal=0)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:metal});
 const m={
  historic:make("#956653"),brick:make("#a17b68"),hospital:make("#d5d8d4"),institution:make("#c4c1b6"),
  dorm:make("#b69b84"),campus:make("#c4c0b6"),roof:make("#4d5961"),glass:make("#557b8a",.27,.18),
  frame:make("#e0ddd4"),stone:make("#d8d1c3"),road:make("#4d5152"),walk:make("#b6b2a7"),
  terrain:new T.MeshStandardMaterial({vertexColors:true,roughness:.82}),grass:make("#76966b"),park:make("#698b61"),water:make("#638f9e",.28,.05),trunk:make("#6e5947"),leaf:make("#567d52")
 };
 m.glass.side=T.DoubleSide;m.frame.side=T.DoubleSide;m.stone.side=T.DoubleSide;
 return m;
}
function samplePointOnRoad(data,p){
 let best=null,bd=1e9;
 for(const r of data.r||[])for(let i=1;i<r.p.length;i++){
  const a=r.p[i-1],b=r.p[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
  const q=[a[0]+dx*t,a[1]+dz*t],d=dist(p,q);if(d<bd){bd=d;best=q;}
 }
 return best&&bd<90?best:p;
}
// A finite coordinate is not necessarily a walkable arrival. Check the
// actual offset kiosk position before allocating any regional resources.
function arrivalFor(data){
 const entry=data.entry||ENTRY,b=data.bounds;
 const within=p=>point(p)&&p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3];
 if(!within(entry))return null;
 const road=samplePointOnRoad(data,entry),arrival=[road[0]+7,road[1]+5];
 if(!within(arrival)||data.b.some(row=>inside(arrival[0],arrival[1],row.p)))return null;
 return arrival;
}
function buildTerrain(data,root,mat){
 const n=data.hm.n,b=data.bounds,positions=[],colors=[],indices=[],c=new T.Color();
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=b[0]+(b[2]-b[0])*i/(n-1),z=b[1]+(b[3]-b[1])*j/(n-1),y=heightAt(x,z)+.025;
  positions.push(x,y,z);const shade=.94+.035*Math.sin(x*.025)*Math.cos(z*.03);
  // Downtown Yeongeon is paved between buildings (Kakao roadview 2025-07 at the Main Building
  // drop-off). The base ground is concrete paving; OSM grass, park and wood areas stay green on top.
  c.set(0x9a978f);colors.push(c.r*shade,c.g*shade,c.b*shade);
  if(i<n-1&&j<n-1){const k=j*n+i;indices.push(k,k+n,k+1,k+1,k+n,k+n+1);}
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
 const m=new T.Mesh(geo,mat);m.name="Yeongeon OSM-ground and Open-Meteo elevation";m.receiveShadow=true;root.add(m);
}
function buildAreas(data,root,mats){
 const colors={park:mats.park,garden:mats.park,grass:mats.grass,forest:mats.park,wood:mats.park,water:mats.water,parking:mats.walk,pitch:mats.grass};
 for(const a of data.a||[]){
  const p=a.p;if(!p||p.length<3)continue;
  const shape=new T.Shape();p.forEach((q,i)=>i?shape.lineTo(q[0],-q[1]):shape.moveTo(q[0],-q[1]));shape.closePath();
  const geo=new T.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);
  const center=p.reduce((v,q)=>[v[0]+q[0]/p.length,v[1]+q[1]/p.length],[0,0]);geo.translate(0,heightAt(center[0],center[1])+.055,0);
  const type=a.t||"",mat=colors[type]||mats.grass,m=new T.Mesh(geo,mat);m.name="Yeongeon OSM "+type;m.receiveShadow=true;root.add(m);
 }
}
function buildRoads(data,root,mats){
 const road=[],walk=[];
 const widths={motorway:12,trunk:10,primary:9,secondary:8,tertiary:7,residential:5.6,unclassified:5,service:4.1,living_street:4.2,pedestrian:3.2,footway:2.1,path:1.8,cycleway:2.1,steps:1.7};
 for(const r of data.r||[]){
  const out=/footway|path|pedestrian|steps|cycleway/.test(r.t||"")?walk:road,w=Math.max(1.2,Math.min(14,parseFloat(r.w)||widths[r.t]||3.2));
  for(let i=1;i<r.p.length;i++){
   const a=r.p[i-1],b=r.p[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.35)continue;
   const nx=-dz/len*w*.5,nz=dx/len*w*.5,y=(heightAt(a[0],a[1])+heightAt(b[0],b[1]))*.5+.075;
   addQuad(out,[a[0]+nx,y,a[1]+nz],[b[0]+nx,y,b[1]+nz],[b[0]-nx,y,b[1]-nz],[a[0]-nx,y,a[1]-nz]);
  }
 }
 meshFrom(road,mats.road,"Yeongeon mapped streets",root);meshFrom(walk,mats.walk,"Yeongeon mapped footways",root);
}
function buildTrees(data,root,mats){
 const rows=(data.trees||[]).slice(0,1100);if(!rows.length)return;
 const trunkGeo=new T.CylinderGeometry(.10,.16,2.6,6),leafGeo=new T.IcosahedronGeometry(1.35,1);
 const trunk=new T.InstancedMesh(trunkGeo,mats.trunk,rows.length),leaf=new T.InstancedMesh(leafGeo,mats.leaf,rows.length),dummy=new T.Object3D();
 rows.forEach((o,i)=>{const p=o.p||o.point;if(!p)return;const y=heightAt(p[0],p[1]);dummy.position.set(p[0],y+1.3,p[1]);dummy.scale.set(1,1,1);dummy.updateMatrix();trunk.setMatrixAt(i,dummy.matrix);dummy.position.y=y+3.3;dummy.scale.set(1.0,1.15,1.0);dummy.updateMatrix();leaf.setMatrixAt(i,dummy.matrix);});
 trunk.name="Yeongeon mapped tree trunks";leaf.name="Yeongeon mapped tree crowns";root.add(trunk,leaf);
}
function addSpecialLandmark(b,root,mats){
 const id=String(b.d||"").toUpperCase(),s=(b.n+" "+(b.en||"")).toLowerCase();
 if(id!=="D"&&!/대한의원|daehan hospital|구본관/.test(s))return;
 const x=b.c[0],z=b.c[1],base=b.ground+b.h;
 const fallback=new T.Group();fallback.name="Daehan clock tower procedural fallback";
 const tower=new T.Mesh(new T.BoxGeometry(7.2,7.5,7.2),mats.stone);tower.position.set(x,base+3.6,z);tower.castShadow=true;fallback.add(tower);
 const roof=new T.Mesh(new T.ConeGeometry(5.4,4.2,4),mats.roof);roof.position.set(x,base+9.2,z);roof.rotation.y=Math.PI/4;fallback.add(roof);
 const clockMat=new T.MeshStandardMaterial({color:"#f1ead8",roughness:.7}),dark=new T.MeshStandardMaterial({color:"#262b2e",roughness:.8});
 for(const side of [-1,1]){
  const face=new T.Mesh(new T.CircleGeometry(1.28,32),clockMat);face.position.set(x,base+4.0,z+side*3.66);face.rotation.y=side<0?Math.PI:0;fallback.add(face);
  const hand=new T.Mesh(new T.BoxGeometry(.08,1.55,.035),dark);hand.position.set(x,base+4.0,z+side*3.72);fallback.add(hand);
  const minute=new T.Mesh(new T.BoxGeometry(.06,.95,.035),dark);minute.position.set(x+.28,base+4.05,z+side*3.73);minute.rotation.z=-.7;fallback.add(minute);
 }
 const label=b.name||"대한의원";
 const sign=window.__g.makeLabel(label);sign.scale.multiplyScalar(.68);sign.position.set(x,base+11.8,z);fallback.add(sign);
 root.add(fallback);API.fallbackLandmark=fallback;
}
async function buildBuildings(data,root,mats,signal){
 const glass=[],frames=[],bands=[],records=[],equipment=[],doorLabels=[],items=data.b||[];
 for(let bi=0;bi<items.length;bi++){
  const b0=items[bi];
  if(!b0.p||b0.p.length<3)continue;
  const p=[];for(const q of b0.p)if(!p.length||dist(p[p.length-1],q)>.12)p.push(q);if(p.length>3&&dist(p[0],p[p.length-1])<.12)p.pop();if(p.length<3)continue;if(area(p)<0)p.reverse();const bb=bounds(p),cx=b0.c?.[0]??(bb[0]+bb[2])*.5,cz=b0.c?.[1]??(bb[1]+bb[3])*.5;
  const ground=heightAt(cx,cz),h=clamp(+b0.h||12,3,180),floors=clamp(+b0.fl||Math.round(h/3.8),1,40),fh=h/floors,style=styleOf(b0),wallMat=mats[style]||mats.campus;
  const shape=new T.Shape();p.forEach((q,i)=>i?shape.lineTo(q[0],-q[1]):shape.moveTo(q[0],-q[1]));shape.closePath();
  let geo;try{geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:1});geo.rotateX(-Math.PI/2);}catch(error){console.warn("[Yeongeon] invalid OSM footprint",b0.osmId,error);continue;}
  const mesh=new T.Mesh(geo,[wallMat,mats.roof]);mesh.position.y=ground-.28;mesh.castShadow=true;mesh.receiveShadow=true;mesh.name="Yeongeon building "+(b0.d||b0.osmId||b0.n);
  root.add(mesh);
  const signed=area(p),orient=signed>=0?1:-1;
  for(let e=0;e<p.length;e++){
   const a=p[e],q=p[(e+1)%p.length],dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz);if(len<2)continue;
   const ux=dx/len,uz=dz/len,nx=orient>0?dz/len:-dz/len,nz=orient>0?-dx/len:dx/len;
   const point=(t,y,off)=>[a[0]+ux*t+nx*off,y,a[1]+uz*t+nz*off];
   const bays=Math.max(1,Math.min(36,Math.floor(len/4.8))),bay=len/bays;
   for(let f=0;f<floors;f++){
    const floor=ground-.28+f*fh;
    const bottom=floor+Math.max(.48,fh*.20),top=floor+fh*.78;
    if(top-bottom<.65)continue;
    const wy=bottom,wt=top,windowW=Math.min(2.65,bay*.62),frameW=.075;
    for(let j=0;j<bays;j++){
     const center=(j+.5)*bay,lo=center-windowW*.5,hi=center+windowW*.5;
     const offset=.085;
     addQuad(glass,point(lo,wy,offset),point(hi,wy,offset),point(hi,wt,offset),point(lo,wt,offset));
     addQuad(frames,point(lo-frameW,wy-frameW*.4,offset+.045),point(lo,wy-frameW*.4,offset+.045),point(lo,wt+frameW*.4,offset+.045),point(lo-frameW,wt+frameW*.4,offset+.045));
     addQuad(frames,point(hi,wy-frameW*.4,offset+.045),point(hi+frameW,wy-frameW*.4,offset+.045),point(hi+frameW,wt+frameW*.4,offset+.045),point(hi,wt+frameW*.4,offset+.045));
     addQuad(frames,point(lo,wy-frameW,offset+.045),point(hi,wy-frameW,offset+.045),point(hi,wy,offset+.045),point(lo,wy,offset+.045));
     addQuad(frames,point(lo,wt,offset+.045),point(hi,wt,offset+.045),point(hi,wt+frameW,offset+.045),point(lo,wt+frameW,offset+.045));
     addQuad(frames,point(center-.025,wy,offset+.06),point(center+.025,wy,offset+.06),point(center+.025,wt,offset+.06),point(center-.025,wt,offset+.06));
    }
    const bandY=floor+fh-.14;
    addQuad(bands,point(0,bandY,.10),point(len,bandY,.10),point(len,bandY+.16,.10),point(0,bandY+.16,.10));
   }
   // Recessed pilasters and a continuous cornice give long institutional façades a readable rhythm.
   for(let j=0;j<=bays;j++){
    const t=j*bay,half=.055;
    addQuad(bands,point(Math.max(0,t-half),ground-.25,.12),point(Math.min(len,t+half),ground-.25,.12),point(Math.min(len,t+half),ground+h,.12),point(Math.max(0,t-half),ground+h,.12));
   }
   addQuad(bands,point(0,ground+h-.34,.19),point(len,ground+h-.34,.19),point(len,ground+h+.02,.19),point(0,ground+h+.02,.19));
  }
  // A modest entrance canopy and roof plant are added only to named institutional blocks.
  if(b0.d||b0.n){
   let edge=null;for(let i=0;i<p.length;i++){const a=p[i],q=p[(i+1)%p.length],L=dist(a,q);if(!edge||L>edge.L)edge={a,q,L};}
   if(edge&&edge.L>8){
    const dx=edge.q[0]-edge.a[0],dz=edge.q[1]-edge.a[1],L=Math.hypot(dx,dz),nx=orient>0?dz/L:-dz/L,nz=orient>0?-dx/L:dx/L,angle=Math.atan2(dz,dx);
    const canopy=new T.Mesh(new T.BoxGeometry(Math.min(9,edge.L*.42),.20,2.1),mats.frame);
    canopy.position.set((edge.a[0]+edge.q[0])*.5+nx*.65,ground+2.9,(edge.a[1]+edge.q[1])*.5+nz*.65);canopy.rotation.y=-angle;canopy.castShadow=true;root.add(canopy);
   }
   if(h>16){equipment.push([cx,ground+h+.65,cz]);}
  }
  const label=String(b0.d||"").trim()?String(b0.d)+" "+(b0.n||""):b0.n||"";
  const rec={i:0,name:b0.n||label,label,dong:b0.d||null,al:b0.al||[],en:b0.en||"",fl:floors,k:b0.k||"other",p,c:[cx,cz],h,H:h,top:ground+h,ground,inCampus:true,mesh,occ:0,collapsed:false,bb,yeongeon:true,osmId:b0.osmId};
  records.push(rec);
  if(label){const tag=window.__g.makeLabel(label);tag.scale.multiplyScalar(.54);tag.position.set(cx,ground+h+1.6,cz);root.add(tag);}
  addSpecialLandmark({...b0,c:[cx,cz],ground,h,name:label},root,mats);
  if(bi%6===5){signal.throwIfAborted();setProgress(25+Math.floor(60*(bi+1)/items.length),"건물과 거리 구성 중");await new Promise(resolve=>requestAnimationFrame(resolve));}
 }
 meshFrom(glass,mats.glass,"Yeongeon detailed glazing",root);
 meshFrom(frames,mats.frame,"Yeongeon window frames and mullions",root);
 meshFrom(bands,mats.stone,"Yeongeon floor bands and pilasters",root);
 if(equipment.length){
  const geo=new T.BoxGeometry(1.8,1.25,1.3),inst=new T.InstancedMesh(geo,mats.roof,equipment.length),dummy=new T.Object3D();
  equipment.forEach((p,i)=>{dummy.position.set(...p);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);});inst.name="Yeongeon rooftop plant";root.add(inst);
 }
 API.records=records;
}
function buildReturnPortal(root,mats,point){
 const x=point[0],z=point[1],y=heightAt(x,z),g=new T.Group();g.name="Yeongeon return shuttle";
 const plinth=new T.Mesh(new T.BoxGeometry(2.4,.22,1.65),mats.historic);plinth.position.set(x,y+.11,z);g.add(plinth);
 const post=new T.Mesh(new T.BoxGeometry(.12,2.7,.12),mats.frame);post.position.set(x,y+1.55,z-.42);g.add(post);
 const board=new T.Mesh(new T.BoxGeometry(2.1,1.0,.12),mats.hospital);board.position.set(x,y+2.95,z-.42);g.add(board);
 const accent=new T.Mesh(new T.BoxGeometry(1.72,.09,.04),mats.roof);accent.position.set(x,y+3.28,z-.34);g.add(accent);
 const label=window.__g.makeLabel("관악캠퍼스로 돌아가기 (E)");label.scale.multiplyScalar(.62);label.position.set(x,y+3.75,z);g.add(label);
 const credit=window.__g.makeLabel("지도 © OpenStreetMap contributors, ODbL");credit.scale.multiplyScalar(.34);credit.position.set(x,y+2.15,z+.9);g.add(credit);
 const ring=new T.Mesh(new T.TorusGeometry(1.18,.06,8,32),mats.frame);ring.rotation.x=Math.PI/2;ring.position.set(x,y+.12,z);g.add(ring);
 root.add(g);
}
async function attachDaehanModel(signal){
 const landmark=API.records.find(b=>String(b.dong||"").toUpperCase()==="D"),root=API.root;
 if(!landmark||!root||!window.ASSETS?.loadModel)return;
 signal.throwIfAborted();
 // The shared GLB loader cannot abort its underlying request. Abort the
 // regional wait instead, and never attach a late result to a later visit.
 let onAbort;
 const cancelled=new Promise((_,reject)=>{
  onAbort=()=>reject(signal.reason);
  signal.addEventListener("abort",onAbort,{once:true});
 });
 try{
  const model=await Promise.race([window.ASSETS.loadModel("yeongeon-daehan"),cancelled]);
  signal.throwIfAborted();
  if(!model||API.root!==root)return;
  model.traverse(o=>{o.userData.sharedAsset=true;});
  model.position.set(landmark.c[0],landmark.ground+landmark.h,landmark.c[1]);
  model.name="Blender Daehan Hospital clock tower";
  root.add(model);
  if(API.fallbackLandmark)API.fallbackLandmark.visible=false;
  API.daehanModel=model;
 }catch(error){
  if(signal.aborted)throw error;
  console.warn("[Yeongeon] Daehan landmark GLB",error);
 }finally{signal.removeEventListener("abort",onAbort);}
}
async function buildWorld(data,signal,arrival){
 API.data=data;
 const root=new T.Group();root.name="Yeongeon campus (lazy-loaded region)";root.visible=false;
 const mats=materials();API.root=root;API.mats=mats;buildTerrain(data,root,mats.terrain);buildAreas(data,root,mats);buildRoads(data,root,mats);await buildBuildings(data,root,mats,signal);signal.throwIfAborted();buildTrees(data,root,mats);
 API.returnPoint=arrival;buildReturnPortal(root,mats,API.returnPoint);API.data=data;API.root=root;API.mats=mats;
 window.__g.scene.add(root);API.stats={buildings:API.records.length,roads:data.r.length,areas:data.a.length,trees:data.trees?.length||0,official:API.records.filter(b=>b.dong).length};
}
let controller=null;
function setProgress(value,label){
 const bar=document.getElementById("yeongeon-progress"),status=document.getElementById("yeongeon-progress-status");
 if(bar)bar.value=value;if(status)status.textContent=label+" ("+value+"%)";
}
function cancelLoad(){controller?.abort();window.__g?.closeCard();}
async function load(){
 if(API.loaded)return true;if(API.loading)return false;API.loading=true;
 controller=new AbortController();const signal=controller.signal;
 const G=window.__g;let watcher,closing=false;
 try{
 G.cardOpen("연건캠퍼스행","지역 준비",'<progress id="yeongeon-progress" max="100" value="0" style="width:100%"></progress><p id="yeongeon-progress-status" aria-live="polite">지도 요청 중</p>');
 G.act("이동 취소",cancelLoad,false,"yeongeon-cancel");
 const card=document.getElementById("card");
 // Closing or replacing the card also cancels the pending trip.
 watcher=new MutationObserver(()=>{if(card.hidden||!document.getElementById("yeongeon-progress"))controller?.abort();});
 watcher.observe(card,{attributes:true,attributeFilter:["hidden"],childList:true,subtree:true});
  setProgress(5,"지도 요청 중");
  const response=await fetch("campus-yeongeon.json",{cache:"no-cache",signal});if(!response.ok)throw Error("지도 데이터 HTTP "+response.status);
  const data=await response.json();signal.throwIfAborted();if(!validateMap(data))throw Error("연건 지도 데이터 형식 오류");
  const arrival=arrivalFor(data);if(!arrival)throw Error("Unsafe Yeongeon arrival");
  setProgress(25,"지형 구성 중");
  await buildWorld(data,signal,arrival);signal.throwIfAborted();
  setProgress(90,"랜드마크 준비 중");await attachDaehanModel(signal);signal.throwIfAborted();
  setProgress(100,"준비 완료");closing=true;G.closeCard();API.loaded=true;API.ready=true;return true;
 }catch(error){disposeRoot();if(!signal.aborted)console.warn("[Yeongeon]",error);G.toast(signal.aborted?"연건 이동을 취소했어요.":"연건 지도 로딩에 실패했어요. 관악에서 다시 시도해 주세요.");return false;}
 finally{
  watcher?.disconnect();controller=null;API.loading=false;
  if(!closing&&document.getElementById("yeongeon-progress")){
   try{G.closeCard();}catch(error){console.warn("[Yeongeon] progress cleanup failed",error);}
  }
 }
}
function registerBuildings(){
 const G=window.__g;if(!G||!API.records.length)return;
 for(const b of API.records){if(G.B.includes(b))continue;b.i=G.B.length;G.B.push(b);}
}
function removeBuildings(){
 const G=window.__g;if(!G)return;const ids=new Set(API.records);for(let i=G.B.length-1;i>=0;i--)if(ids.has(G.B[i]))G.B.splice(i,1);
}
function teleport(point,yaw){
 const G=window.__g,P=G.P;P.mt=null;P.route=[];P.mtB=null;P.inside=null;P.outPos=null;P.riding=null;
 P.x=point[0];P.z=point[1];P.walkFlag=false;P.obj.visible=true;P.obj.position.set(P.x,G.standingHeight(P.x,P.z)+.05,P.z);
 // faceTrail also mutates P.yaw, so pass the intended facing and restore the exact angle.
 const heading=Number.isFinite(yaw)?yaw:0;
 G.faceTrail(Math.sin(heading),Math.cos(heading),38);P.yaw=heading;
}
// Roll back without calling teleport again: the same camera/height hook
// may still be throwing. Keep route references and the pre-transfer pose.
function captureTravel(G){
 const P=G.P,state={};
 for(const key of ['x','z','yaw','mt','route','mtB','inside','outPos','riding','walkFlag'])state[key]=P[key];
 return {state,position:P.obj.position.clone(),visible:P.obj.visible,camYaw:G.camYaw,camPitch:G.camPitch,camDist:G.camDist,fpv:G.fpv};
}
function restoreTravel(G,s){
 Object.assign(G.P,s.state);G.P.obj.position.copy(s.position);G.P.obj.visible=s.visible;
 G.camYaw=s.camYaw;G.camPitch=s.camPitch;if(!s.fpv)G.camDist=s.camDist;
}
async function enter(departure){
 const G=window.__g,P=G.P;
 departure=departure||{point:[P.x,P.z],yaw:P.yaw};
 // The current server has no region isolation. Do not send Yeongeon coordinates
 // or activities to a Gwanak channel, even when multiplayer is disconnected.
 if(!window.GwanakMode?.isSingle?.()){G.toast(window.I18N&&I18N.L?I18N.L("연건 체험은 현재 혼자 하기에서만 이용할 수 있어요.","The Yeongeon trip is only available in solo play for now."):"연건 체험은 현재 혼자 하기에서만 이용할 수 있어요.");return false;}
 if(!Array.isArray(departure.point)||departure.point.length!==2||!departure.point.every(Number.isFinite)||!Number.isFinite(departure.yaw))return false;
 departure={point:departure.point.slice(),yaw:departure.yaw};
 if(API.loading||API.active||P.inside||P.riding||window.Vehicles?.riding?.()||window.Taxi?.riding?.()||dist(departure.point,API.portalPoint)>=10||dist([P.x,P.z],API.portalPoint)>=10)return false;
 if(!await load())return false;
 // A player who walks away while the asynchronous build runs has not boarded.
 if(!window.GwanakMode?.isSingle?.()||P.inside||P.riding||window.Vehicles?.riding?.()||window.Taxi?.riding?.()||dist([P.x,P.z],API.portalPoint)>=10){disposeRoot();return false;}
 const before=captureTravel(G);
 try{
  API.departure=departure;
  registerBuildings();API.root.visible=true;API.active=true;
  teleport(API.returnPoint||ENTRY,Math.PI);
 }catch(error){
  API.active=false;API.departure=null;removeBuildings();
  try{restoreTravel(G,before);}finally{disposeRoot();}
  console.warn("[Yeongeon] arrival failed",error);G.toast("연건 이동에 실패했어요. 다시 시도해 주세요.");return false;
 }
 window.__g.toast("연건캠퍼스에 도착했어요. 의대와 병원 사이를 둘러보세요.");
 return true;
}
function disposeRoot(){
 const root=API.root;if(!root){API.data=null;return;}
 // Mesh geometries are owned by this region except the shared GLB cache.
 // Sprite geometries are shared by Three.js; their canvas textures and materials are not.
 const geometries=new Set(),materials=new Set(Object.values(API.mats||{})),textures=new Set();
 root.traverse(o=>{if(o.userData.sharedAsset)return;
  if(o.isMesh&&o.geometry)geometries.add(o.geometry);
  if(o.isInstancedMesh&&typeof o.dispose==="function")geometries.add(o);
  if(o.isMesh||o.isSprite)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m?.isMaterial){materials.add(m);if(o.isSprite&&m.map?.isTexture)textures.add(m.map);}
 });
 root.parent?.remove(root);
 // Detach state before dispatching GPU disposal events: a failing third-party
 // listener must not leave a detached world marked as loaded.
 API.root=null;API.data=null;API.mats=null;API.loaded=false;API.ready=false;API.records=[];API.returnPoint=null;API.daehanModel=null;API.fallbackLandmark=null;API.stats={};
 for(const resource of [...geometries,...textures,...materials]){
  try{resource.dispose();}catch(error){console.warn("[Yeongeon] resource disposal failed",error);}
 }
}
function leave(){
 const G=window.__g;if(!G||!API.active)return false;
 const back=API.departure,point=back?.point||[G.GATE[0]+14,G.GATE[1]-10];
 // Validate while the region is still intact. A failed transfer keeps it usable.
 if(!point.every(Number.isFinite)||!Number.isFinite(G.standingHeight(...point))){
  G.toast("관악 복귀 위치를 확인할 수 없어요. 다시 시도해 주세요.");return false;
 }
 const before=captureTravel(G);API.active=false;
 try{teleport(point,back?.yaw??0);}
 catch(error){API.active=true;restoreTravel(G,before);console.warn("[Yeongeon] return failed",error);G.toast("관악 복귀에 실패했어요. 다시 시도해 주세요.");return false;}
 removeBuildings();API.departure=null;disposeRoot();
 G.closeCard();G.toast("관악캠퍼스로 돌아왔어요.");return true;
}
function buildingAt(x,z,pad=0){
 if(!API.active)return null;
 for(const b of API.records){if(x<b.bb[0]-pad||x>b.bb[2]+pad||z<b.bb[1]-pad||z>b.bb[3]+pad)continue;
  if(inside(x,z,b.p))return b;
  if(pad>0)for(let i=0;i<b.p.length;i++)if(segmentDistance(x,z,b.p[i],b.p[(i+1)%b.p.length])<pad)return b;
 }
 return null;
}
function nearbyBuilding(x,z,r=5){
 if(!API.active)return null;let best=null,bd=r;
 for(const b of API.records){if(x<b.bb[0]-r||x>b.bb[2]+r||z<b.bb[1]-r||z>b.bb[3]+r)continue;
  let d=inside(x,z,b.p)?0:Infinity;for(let i=0;i<b.p.length;i++)d=Math.min(d,segmentDistance(x,z,b.p[i],b.p[(i+1)%b.p.length]));
  if(d<bd){bd=d;best=b;}
 }
 return best;
}
API.buildingAt=buildingAt;API.nearbyBuilding=nearbyBuilding;
function interact(){
 const G=window.__g;if(!G)return false;const P=G.P;
 if(API.active){
  if(P.inside||P.riding||window.Vehicles?.riding?.()||window.Taxi?.riding?.())return false;
  if(API.returnPoint&&dist([P.x,P.z],API.returnPoint)<12){
   G.cardOpen("연건 셔틀 정류장","관악으로 돌아가기","<p>출발했던 관악 정류장으로 복귀합니다.</p>");
   G.act("관악캠퍼스행",()=>{
    if(!API.active||!API.returnPoint||P.inside||P.riding||window.Vehicles?.riding?.()||window.Taxi?.riding?.()||dist([P.x,P.z],API.returnPoint)>=12){G.toast("정류장 가까이에서 다시 선택해 주세요.");return;}
    leave();
   },true,"yeongeon-return");
   G.act("닫기",G.closeCard);return true;
  }
  return false;
 }
 if(P.inside||P.riding||window.Vehicles?.riding?.()||window.Taxi?.riding?.())return false;
 const stop=G.STOPS?.find(s=>s.id==="gate"),gate=stop?.c||G.GATE||[-217,-398],portal=[gate[0]+5,gate[1]+7];
 if(dist([P.x,P.z],portal)<10){
  if(API.loading){G.toast("연건캠퍼스 지도를 준비하고 있어요.");return true;}
  G.cardOpen("연건 셔틀 정류장","목적지 선택","<p>연건캠퍼스 지도와 모델은 탑승을 선택한 뒤에만 불러옵니다.</p>");
  G.act("연건캠퍼스행",()=>{G.closeCard();void enter();},true,"yeongeon-board");
  G.act("닫기",G.closeCard);return true;
 }
 return false;
}
API.interact=interact;
// Imported only after explicit boarding. The existing Gwanak stop is the
// departure marker; do not allocate a second kiosk or any GPU resources here.
const G=window.__g,gate=G?.STOPS?.find(s=>s.id==="gate"),p=gate?.c||G?.GATE;
if(p){API.portalPoint=[p[0]+5,p[1]+7];API.enter=enter;}
})();
