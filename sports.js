/* OSM sports sites (sports-pad.js). Dorm field: snudorm.snu.ac.kr/?p=9225.
   OpenGameArt CC0: Basketball lowpoly by NephthysGameDev, Soccer goal net by almaPerdida. */
(function(){
"use strict";
const QS=new URLSearchParams(location.search);
if(QS.get("sports")==="0"){window.Sports={off:true,list:()=>[]};return;}
const API=window.Sports={ready:false,list:()=>[],sites:[],hoops:[],stats:{}};
// OSM은 본부석 중앙 차양을 별도의 무명 외곽선으로도 제공한다. 두 도형은 꼭짓점을 공유한다.
function isStandCanopy(b,stand){
  return !b.name&&!b.dong&&Math.hypot(b.c[0]-stand.c[0],b.c[1]-stand.c[1])<12&&
    b.p.filter(q=>stand.p.some(v=>q[0]===v[0]&&q[1]===v[1])).length>=2;
}
API.owns=b=>{
  const stand=window.__g?.BYDONG?.get("149");
  return !!stand&&(b===stand||isStandCanopy(b,stand))&&!!window.SportsPads?.pads?.some(p=>p.id==="track");
};
const t0=performance.now();
function boot(){const G=window.__g,A=window.ASSETS;
  if(!G||!G.scene||!G.D||!G.camera||!G.P)return setTimeout(boot,300);
  if(!(A&&A.ready)&&performance.now()-t0<15000)return setTimeout(boot,300);
  const work=build(G,A);let cpu=0;
  function advance(deadline){
    const start=performance.now();
    try{
      let part;do{part=work.next();}while(!part.done&&performance.now()<deadline);
      cpu+=performance.now()-start;
      if(part.done){
        API.ready=true;
        if(part.value){
          API.stats.ms=Math.round(cpu);
          dispatchEvent(new CustomEvent("sports:ready",{detail:API.list()}));
          console.log("[SPORTS] ready",JSON.stringify(API.stats));
        }
      }
      return part.done;
    }catch(e){console.warn("SPORTS",e);API.ready=true;return true;}
  }
  if(window.BuildQueue?.slices)BuildQueue.slices("SPORTS",advance);
  else if(window.BuildQueue)BuildQueue.add("SPORTS",()=>advance(Infinity),{x:135,z:-560});
  else advance(Infinity);}
setTimeout(boot,400);

function* build(G,A){
const T=THREE,scene=G.scene,D=G.D;
const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,BASE=G.BASE||40;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"")||(navigator.hardwareConcurrency||8)<=4;
/* 바닥 메시와 같은 삼각형 보간 높이 */
function gH(x,z){const u=clamp((x-X0)/(X1-X0),0,1)*(GN-1),v=clamp((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;
  const a=HV[r*GN+c],d=HV[r*GN+c+1],b=HV[(r+1)*GN+c],cc=HV[(r+1)*GN+c+1];return (fu+fv<=1?a+(d-a)*fu+(b-a)*fv:cc+(b-cc)*(1-fu)+(d-cc)*(1-fv))-BASE;}
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
const bAt=(x,z,p=0.6)=>G.buildingAt?!!G.buildingAt(x,z,p):false;
const R=window.Roads;const onRoad=(x,z)=>!!(R&&R.isRoad&&(R.isRoad(x,z)||R.isSidewalk(x,z)));
let seed=7101;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};

/* ───────── 도형 도우미 (landmarks.js 와 같은 방식: 정점색으로 합침) ───────── */
const UP=new T.Vector3(0,1,0),M4=new T.Matrix4(),QQ=new T.Quaternion(),VV=new T.Vector3(),SV=new T.Vector3(),EU=new T.Euler(),CC=new T.Color();
const G_BOX=new T.BoxGeometry(1,1,1),G_CYL=new T.CylinderGeometry(.5,.5,1,8),G_CYL6=new T.CylinderGeometry(.5,.5,1,6),G_ICO=new T.IcosahedronGeometry(.5,1);
function part(geo,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){const g=geo.index?geo.toNonIndexed():geo.clone();
  M4.compose(VV.set(x,y,z),QQ.setFromEuler(EU.set(rx,ry,rz)),SV.set(sx,sy,sz));g.applyMatrix4(M4);CC.set(color);
  const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=CC.r;c[i*3+1]=CC.g;c[i*3+2]=CC.b;}g.setAttribute("color",new T.BufferAttribute(c,3));
  for(const k of Object.keys(g.attributes))if(k!=="position"&&k!=="normal"&&k!=="color")g.deleteAttribute(k);return g;}
const G_FLOOR=new T.PlaneGeometry(1,1);
const floorTile=(c,x,y,z,l,w)=>part(G_FLOOR,c,x,y,z,-Math.PI/2,0,0,l,w,1);
const box=(c,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>part(G_BOX,c,x,y,z,rx,ry,rz,w,h,d);
const cyl=(c,x,y,z,r,h,geo=G_CYL,rx=0,rz=0)=>part(geo,c,x,y,z,rx,0,rz,r*2,h,r*2);
function merge(list,uv=false){let n=0;for(const p of list)n+=p.attributes.position.count;
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=uv===true?null:new Float32Array(n*3),uvs=uv?new Float32Array(n*2):null;let o=0;
  for(const p of list){pos.set(p.attributes.position.array,o*3);nor.set(p.attributes.normal.array,o*3);if(col)col.set(p.attributes.color.array,o*3);if(uvs&&p.attributes.uv)uvs.set(p.attributes.uv.array,o*2);o+=p.attributes.position.count;p.dispose();}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));
  if(col)g.setAttribute("color",new T.BufferAttribute(col,3));if(uvs)g.setAttribute("uv",new T.BufferAttribute(uvs,2));g.computeBoundingSphere();return g;}
/* 선(바닥 줄): 납작한 상자 */
const LW=0.06;
// Give subpixel ground markings room to filter at a distance. UV.x is the
// signed distance from the surveyed line; UV.y is its actual painted width.
function paintStroke(points,y,color,width){
  const guard=.65,pos=[],uv=[],normal=[],colors=[],index=[],rgb=new T.Color(color);
  const last=points.length-1,closed=Math.hypot(points[0][0]-points[last][0],points[0][1]-points[last][1])<.001;
  for(let i=0;i<=last;i++){
    const a=points[i===0&&closed?last-1:Math.max(0,i-1)],b=points[i===last&&closed?1:Math.min(last,i+1)];
    const dx=b[0]-a[0],dz=b[1]-a[1],k=guard/(Math.hypot(dx,dz)||1);
    for(const side of [1,-1]){
      pos.push(points[i][0]-side*dz*k,y,points[i][1]+side*dx*k);
      normal.push(0,1,0);colors.push(rgb.r,rgb.g,rgb.b);uv.push(side*guard,width);
    }
    if(i<last){const n=i*2;index.push(n,n+2,n+1,n+2,n+3,n+1);}
  }
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [["position",pos,3],["normal",normal,3],["color",colors,3],["uv",uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setIndex(index);const flat=g.toNonIndexed();g.dispose();return flat;
}
function seg(L,x1,z1,x2,z2,y,c="#f4f4ef",w=LW){
  if(Math.hypot(x2-x1,z2-z1)>=.01)L.push(paintStroke([[x1,z1],[x2,z2]],y,c,w));
}
function arc(L,cx,cz,r,a0,a1,y,c,w=LW,n=6){
  const points=[],count=Math.max(n,Math.ceil(Math.abs(a1-a0)*r/.48));
  for(let i=0;i<=count;i++){const a=a0+(a1-a0)*i/count;points.push([cx+r*Math.cos(a),cz+r*Math.sin(a)]);}
  L.push(paintStroke(points,y,c,w));
}
function rect(L,x0,z0,x1,z1,y,c,w){seg(L,x0,z0,x1,z0,y,c,w);seg(L,x1,z0,x1,z1,y,c,w);seg(L,x1,z1,x0,z1,y,c,w);seg(L,x0,z1,x0,z0,y,c,w);}
// Four corners in row order, UV repeats in metres.
function netQuad(N,ax,ay,az,bx,by,bz,h,tw=1){
  netTri4(N,[ax,ay,az],[bx,by,bz],[ax,ay+h,az],[bx,by+h,bz],tw);
}
function netTri4(N,p0,p1,p2,p3,tw=.6){
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const u=distance(p0,p1)/tw,v=tw*.352,g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute([...p0,...p1,...p2,...p3],3));
  g.setAttribute("uv",new T.Float32BufferAttribute([0,0,u,0,0,distance(p0,p2)/v,u,distance(p1,p3)/v],2));
  g.setIndex([0,1,2,2,1,3]);const mesh=g.toNonIndexed();mesh.computeVertexNormals();g.dispose();N.push(mesh);
}

/* ───────── 재질 ───────── */
const MAT=(A&&A._lib&&A._lib.MAT)||new T.MeshLambertMaterial({vertexColors:true});
const PAINTMAT=new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,transparent:true,depthWrite:false});
PAINTMAT.onBeforeCompile=shader=>{
  shader.vertexShader="varying vec2 vPaint;\n"+shader.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\nvPaint=uv;");
  shader.fragmentShader="varying vec2 vPaint;\n"+shader.fragmentShader.replace("#include <alphamap_fragment>",`
    if (vPaint.y > 0.0) {
      #if __VERSION__ >= 300
        float px=max(fwidth(vPaint.x),.001);
      #else
        float px=.001/max(gl_FragCoord.w,.001);
      #endif
      // Fraction of the screen pixel occupied by the painted stripe.
      float lo=max(-vPaint.y*.5,vPaint.x-px*.5);
      float hi=min( vPaint.y*.5,vPaint.x+px*.5);
      diffuseColor.a*=clamp((hi-lo)/px,0.0,1.0);
    }
  `);
};
const NETMAT=new T.MeshLambertMaterial({color:0xf2f2ee,transparent:false,alphaTest:0.35,side:T.DoubleSide});
const WIREMAT=new T.MeshLambertMaterial({color:0x619865,transparent:true,depthWrite:false,side:T.DoubleSide});
WIREMAT.forceSinglePass=true;
function wireMaterial(){
  if(WIREMAT.alphaMap)return WIREMAT;
  // Filter the fine square mesh continuously as it recedes.
  const tile=document.createElement("canvas");tile.width=128;tile.height=64;
  const ctx=tile.getContext("2d");
  ctx.fillStyle="#fff";
  for(let x=0;x<128;x+=16)ctx.fillRect(x,0,1.3,64);
  for(let y=0;y<64;y+=16)ctx.fillRect(0,y,128,1);
  const map=new T.CanvasTexture(tile);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  WIREMAT.alphaMap=map;
  return WIREMAT;
}
const GLOW=new T.MeshBasicMaterial({color:0xcfd3d6});
let netLoaded=false,netLoading=false;
function loadNet(){if(netLoaded||netLoading)return;netLoading=true;new T.TextureLoader().load("models/cc0/net.png",t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace||t.colorSpace;t.anisotropy=4;NETMAT.map=t;NETMAT.needsUpdate=true;
    netLoaded=true;for(const s of SITES)if(s.net)s.net.visible=true;},undefined,()=>{netLoading=false;});}

/* ───────── 시설 자리: sports-pad.js 의 다각형과 높이 ───────── */
const SP=window.SportsPads;
const PADS=(SP&&SP.pads&&SP.pads.length)?SP.pads:[];
if(!PADS.length){console.warn("[SPORTS] sports-pad.js 결과 없음");return;}
const FLAT=!!(SP&&SP.applied);
const {obb,stadiumSurface}=SP;
// Both stadium batches are ordinary meshes with RGB vertices. Their shader
// variants are known before the sliced track and fence geometry is finished.
if(G.renderer.extensions.has("KHR_parallel_shader_compile")&&PADS.some(p=>p.id==="track")){
  API.stadiumPrograms=new T.Mesh(new T.BufferGeometry(),[PAINTMAT,wireMaterial()]);
}
/* 로컬 틀: u(긴 축)=로컬 x, v=로컬 z, y=바닥 위 */
const visibleGround=(x,z)=>window.Roads?.groundHeight?.(x,z)??G.hAt(x,z);
function frame(o,y0,ground=visibleGround){const ca=Math.cos(o.ang),sa=Math.sin(o.ang);const M=new T.Matrix4().makeRotationY(-o.ang).setPosition(o.cx,y0,o.cz);
  return {o,y0,L:o.L,W:o.W,ca,sa,M,ry:-o.ang,w:(u,v)=>[o.cx+u*ca-v*sa,o.cz+u*sa+v*ca],l:(x,z)=>{const dx=x-o.cx,dz=z-o.cz;return [dx*ca+dz*sa,-dx*sa+dz*ca];},gy(u,v){const p=this.w(u,v);return ground(p[0],p[1])-y0;}};}
const padY=p=>{if(FLAT)return p.level-BASE;let s=0;for(const q of p.P)s+=gH(q[0],q[1]);return s/p.P.length;};

/* ───────── 묶음(사이트) ───────── */
const root=new T.Group();root.name="sports";
const SITES=[];
function site(id,name,pads){const s={id,name,pads,ground:visibleGround,parts:[],lines:[],nets:[],glow:[],g:new T.Group(),det:new T.Group(),hoops:[],play:[],lit:false,c:[0,0],ext:30,vis:460};
  s.g.name="sports-"+id;s.g.add(s.det);root.add(s.g);SITES.push(s);return s;}
/* 로컬에서 만든 목록을 틀 행렬로 세계 좌표로 옮겨 묶음 목록에 넣는다 */
function emit(F,dst,list){for(const g of list){g.applyMatrix4(F.M);dst.push(g);}}
const COL={apron:"#3d6b55",bbCourt:"#2f6f8f",bbKey:"#b45a3c",hardG:"#3f7d5a",hardB:"#2f6a92",turf:"#4f9640",turfD:"#468a38",track:"#b4533d",white:"#f4f4ef",
  steel:"#b9c0c6",dark:"#2c3136",post:"#3f464d",conc:"#bdb8ae",concD:"#a29d93",dirt:"#b88a5a",dirtD:"#a57a4c",seatB:"#2e6db0",seatO:"#e08a2c",wood:"#9b6b43"};

/* 조명탑: 로컬 (u,v)에 높이 H, 머리는 (tu,tv) 쪽을 봄 */
function floodlight(F,P,Gl,u,v,H,tu=0,tv=0){const gy=F.gy(u,v);const ang=Math.atan2(-(tv-v),tu-u);// 로컬 x 가 (tu,tv) 를 향하게
  P.push(cyl(COL.post,u,gy+0.4,v,0.4,0.8,G_CYL6),cyl(COL.steel,u,gy+H/2,v,0.18,H,G_CYL6),box(COL.steel,u,gy+H-0.4,v,0.3,0.3,0.3));
  const hx=u+Math.cos(ang)*0.6,hz=v-Math.sin(ang)*0.6;P.push(box(COL.dark,hx,gy+H,hz,0.25,1.6,3.0,ang,0,0.35));
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){const zz=(i-1)*0.95,yy=(j-0.5)*0.7;const lx=hx+Math.cos(ang)*0.14-Math.sin(ang)*zz,lz=hz-Math.sin(ang)*0.14-Math.cos(ang)*zz;Gl.push(box("#ffffff",lx,gy+H+yy,lz,0.06,0.55,0.8,ang,0,0.35));}}
/* 철망 펜스: 로컬 사각형 둘레 (x0,z0)-(x1,z1), 높이 h, 문 자리 gap(긴 변 가운데). 로드뷰 답사가 뺀 자리(dressing/src 의 cut fence)에는 세우지 않는다 */
const noFence=(x,z)=>!!window.Survey?.cut("fence",x,z,4);
function fence(F,P,N,x0,z0,x1,z1,h,gap=2.2,col=COL.post,pts=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]){
  for(let e=0;e<pts.length;e++){const a=pts[e],b=pts[(e+1)%pts.length];const len=Math.hypot(b[0]-a[0],b[1]-a[1]);const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
    const gs=(e===0&&gap>0)?[len/2-gap/2,len/2+gap/2]:null;
    const runs=(gs?[[0,gs[0]],[gs[1],len]]:[[0,len]]).flatMap(([s,e])=>{const n=Math.max(1,Math.round((e-s)/3)),o=[];for(let i=0;i<n;i++){const t=s+(e-s)*i/n,u=s+(e-s)*(i+1)/n,m=(t+u)/2;if(noFence(...F.w(a[0]+ux*m,a[1]+uz*m)))continue;if(o.length&&o[o.length-1][1]===t)o[o.length-1][1]=u;else o.push([t,u]);}return o;});
    for(const [start,end] of runs){
      const posts=Math.max(1,Math.round((end-start)/3));
      for(let i=0;i<=posts;i++){const t=start+(end-start)*i/posts,x=a[0]+ux*t,z=a[1]+uz*t,gy=F.gy(x,z);
        P.push(cyl(col,x,gy+h/2-.2,z,.045,h+.4,G_CYL6));}
    }
    for(const [s,e] of runs)(window.SolidLines||=[]).push([...F.w(a[0]+ux*s,a[1]+uz*s),...F.w(a[0]+ux*e,a[1]+uz*e),h]);// 뚫고 지나가지 못하게(solids.js)
    // 윗 난간
    const ry=Math.atan2(-uz,ux);
    for(const [start,end] of runs){const t=(start+end)/2,x=a[0]+ux*t,z=a[1]+uz*t;
      P.push(box(col,x,F.gy(x,z)+h,z,end-start,.06,.06,ry));}
    for(const [s0,s1] of runs){const n=Math.max(1,Math.ceil((s1-s0)/6));for(let i=0;i<n;i++){const ta=s0+(s1-s0)*i/n,tb=s0+(s1-s0)*(i+1)/n;const ax=a[0]+ux*ta,az=a[1]+uz*ta,bx=a[0]+ux*tb,bz=a[1]+uz*tb;
      const ya=F.gy(ax,az),yb=F.gy(bx,bz);netQuad(N,ax,ya,az,bx,yb,bz,h,1.0);}}}}
/* 벤치 */
function bench(P,x,z,ry,gy=0){P.push(box(COL.wood,x,gy+0.45,z,1.8,0.06,0.42,ry),box(COL.wood,x-Math.sin(ry)*0.0,gy+0.8,z,1.8,0.3,0.05,ry,-0.12),
  box(COL.dark,x+Math.cos(ry)*0.75,gy+0.22,z-Math.sin(ry)*0.75,0.06,0.44,0.4,ry),box(COL.dark,x-Math.cos(ry)*0.75,gy+0.22,z+Math.sin(ry)*0.75,0.06,0.44,0.4,ry));}

// OSM way 1469808354, 2025-09 and 2026-08 views on the stadium-side path.
const pergolaLods=[];
function* makePergola(b){
  const ground=window.Roads?.groundHeight||gH;
  const site=obb(b.p),base=ground(site.cx,site.cz),f=frame(site,base),pieces=[],solid=[];
  const halfL=f.L/2,halfW=f.W/2,roofY=2.83;
  const groundAt=(u,v)=>ground(...f.w(u,v))-base;
  const addBox=(color,u,y,v,w,h,d)=>pieces.push([color,u,y,v,w,h,d]);
  const wood="#524333",rim="#645347",slat="#826b54";
  const bricks=[],brickUV=[],d=.359/2;
  // Four courses repeat on the exposed faces. Mortar joints are 8–9 mm wide.
  const swatch=document.createElement("canvas");swatch.width=swatch.height=128;
  const brickPaint=swatch.getContext("2d"),brickColors=["#825e4b","#926b54","#79594b","#9d745a"];
  brickPaint.fillStyle="#ad9382";brickPaint.fillRect(0,0,128,128);
  for(let row=0;row<4;row++){
    const y=128-(row+1)*32;
    brickPaint.fillStyle=brickColors[row];brickPaint.fillRect(0,y+1.5,128,29);
    brickPaint.fillStyle="#a88a78";brickPaint.fillRect(row%2?88:38,y+1,3,30);
  }
  const masonry=new T.CanvasTexture(swatch);masonry.wrapS=masonry.wrapT=T.RepeatWrapping;
  masonry.colorSpace=T.SRGBColorSpace;masonry.anisotropy=4;
  const corners=[[-d,-d],[-d,d],[d,d],[d,-d]];
  for(const side of [-1,1]){
    const v=side*(halfW-.28);
    addBox(wood,0,roofY-.09,v,f.L,.19,.16);
    for(let i=0;i<4;i++){
      const u=(i/3-.5)*(f.L-.9),foot=groundAt(u,v)-.08;
      const courses=Math.ceil((roofY-foot)/.088);
      for(let side=0;side<4;side++){
        const a=corners[side],b=corners[(side+1)%4];
        for(const [end,height] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
          const [x,z]=end?b:a;bricks.push(u+x,height?roofY:foot,v+z);
          brickUV.push(side<2?end:1-end,(i+height*courses)/4);
        }
      }
      addBox("#857c6f",u,roofY-.06,v,.43,.12,.43);
      solid.push([u,v,.18,.18]);
    }
  }
  const joists=Math.round(f.L/.46);
  for(let i=0;i<=joists;i++)addBox(i%5===0?rim:slat,(i/joists-.5)*f.L,roofY+.05,0,.09,.14,f.W);
  for(let j=-2;j<=2;j++)addBox(rim,0,roofY+.15,j*(halfW-.2)/2,f.L,.06,.065);
  // The backs of the timber benches face the road. The centre aisle stays open.
  const benchSide=Math.sign(f.l(site.cx+10,site.cz)[1])||1;
  for(const u of [-f.L/3,0,f.L/3]){
    const v=benchSide*(halfW-.6),gy=groundAt(u,v),width=f.L*.285;
    for(const dz of [-.16,0,.16])addBox("#8b6b4b",u,gy+.46,v+dz,width,.055,.145);
    for(const dy of [.57,.94])addBox("#765941",u,gy+dy,v+benchSide*.25,width,.07,.065);
    const pickets=Math.floor(width/.13);
    for(let i=0;i<pickets;i++)addBox("#926f4d",u+((i+.5)/pickets-.5)*width,gy+.75,v+benchSide*.25,.078,.38,.035);
    for(const du of [-width*.4,width*.4]){
      addBox("#4b4942",u+du,gy+.22,v,.075,.45,.39);
      addBox("#57544a",u+du,gy+.62,v+benchSide*.25,.065,.48,.058);
    }
    solid.push([u,v,width/2,.29]);
  }
  // Each vine leaf is a pair of sloped triangles. Vary coverage across the slats
  // and drape a few short tendrils over the edges, as in the street photographs.
  function random(){let seed=1469808354;return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;}
  const leafMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  function* vineMesh(candidates,scale,name){
    const noise=random();
    const pos=[],colors=[],greens=["#536b39","#536e3b","#778b4c","#819558","#465d34"].map(hex=>
      new T.Color(hex).toArray().map(channel=>T.DataUtils.toHalfFloat(channel)));
    for(let i=0;i<candidates;i++){
      if(i%96===95)yield;
      const u=(noise()-.5)*(f.L+.62),v=(noise()-.5)*(f.W+.42);
      if(Math.sin(u*1.4+v*1.9)*.4+Math.cos(v*.98-u*.85)*.45+noise()<.02)continue;
      const spill=Math.max(0,Math.abs(v)-halfW+.17,Math.abs(u)-halfL+.14);
      const y=roofY+.22+Math.sin(u+v)*.075+noise()*.12-spill*(1+noise()*2.4);
      const angle=noise()*Math.PI*2,dx=Math.cos(angle),dz=Math.sin(angle),r=scale*(.09+noise()*.13),w=r*.48,tip=y-.035-noise()*.10;
      const tipA=[u-dx*r,y,v-dz*r],tipB=[u+dx*r,tip,v+dz*r],left=[u-dz*w,y+.025,v+dx*w],right=[u+dz*w,y+.018,v-dx*w];
      pos.push(...tipA,...left,...tipB,...tipA,...tipB,...right);
      const color=greens[Math.floor(noise()*greens.length)];for(let n=0;n<6;n++)colors.push(...color);
    }
    const leaves=new T.BufferGeometry();leaves.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    leaves.setAttribute("color",new T.Float16BufferAttribute(colors,3));leaves.applyMatrix4(f.M);leaves.computeVertexNormals();
    leaves.setAttribute("normal",new T.BufferAttribute(Int8Array.from(leaves.attributes.normal.array,x=>Math.round(x*127)),3,true));
    const mesh=new T.Mesh(leaves,leafMat);mesh.name=name;
    window.GfxPlus?.prepareFacade?.([leafMat],mesh);
    window.Render?.prepareDetail?.(mesh);
    return mesh;
  }
  const farVines=yield* vineMesh(390,Math.sqrt(4300/390),"pergola-vines-far");
  // The slats and benches are axis-aligned. Expand one cube directly into
  // their shared buffer, in the same triangle order as BoxGeometry.toNonIndexed().
  const verts=G_BOX.attributes.position,indices=G_BOX.index.array,n=pieces.length*indices.length;
  const timber={p:new Float32Array(n*3),u:new Float32Array(n*2),c:new Float32Array(n*3)};
  let offset=0;
  for(const [i,[color,x,y,z,w,h,d]] of pieces.entries()){
    if(i%16===0)yield;
    CC.set(color);
    for(const v of indices){
      timber.p[offset]=x+w*verts.getX(v);timber.p[offset+1]=y+h*verts.getY(v);timber.p[offset+2]=z+d*verts.getZ(v);
      CC.toArray(timber.c,offset);offset+=3;
    }
  }
  yield;
  const woodGeom=BuildingGeometry.flatParts([timber,{p:bricks,u:brickUV,c:new Float32Array(bricks.length).fill(1)}]);
  woodGeom.applyMatrix4(f.M);
  yield;
  const noise=random();
  const tile=document.createElement("canvas");tile.width=tile.height=256;const ctx=tile.getContext("2d");
  ctx.fillStyle="#a79f8e";ctx.fillRect(0,0,256,256);
  const pavers=["#b4a28a","#a9937c","#ad9881","#bbac99","#b7a58e"];
  for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
    ctx.fillStyle=pavers[Math.floor(noise()*pavers.length)];ctx.fillRect(i*32+(j%2)*16+1,j*16+1,30.7,14.7);
  }
  const paving=new T.CanvasTexture(tile);paving.wrapS=paving.wrapT=T.RepeatWrapping;paving.anisotropy=4;
  if(T.SRGBColorSpace)paving.colorSpace=T.SRGBColorSpace;
  // The paved apron reaches the public sidewalk. Subdivide to match the local graded terrain.
  const pavingPos=[],pavingUV=[];const sideY=window.Roads?.surfaceH||ground;
  const tilesX=Math.ceil(f.L+1),tilesZ=Math.ceil(f.W+2.5),vMin=-halfW-(benchSide<0?2.2:.35);
  const pavingIndex=[];
  for(let i=0;i<=tilesX;i++){yield;for(let j=0;j<=tilesZ;j++){
    const u=i/tilesX*(f.L+1)-halfL-.5,v=j/tilesZ*(f.W+2.55)+vMin,[x,z]=f.w(u,v);
    pavingPos.push(x,Math.max(ground(x,z),sideY(x,z))+.026,z);pavingUV.push(u/2,v/2);
    if(i<tilesX&&j<tilesZ){const a=i*(tilesZ+1)+j,c=a+tilesZ+1;pavingIndex.push(a,a+1,c,c,a+1,c+1);}
  }}
  const pavingGeo=new T.BufferGeometry();pavingGeo.setAttribute("position",new T.Float32BufferAttribute(pavingPos,3));
  pavingGeo.setAttribute("uv",new T.Float32BufferAttribute(pavingUV,2));pavingGeo.setIndex(pavingIndex);pavingGeo.computeVertexNormals();
  // Commit the roof, apron and walk-through footprint together after the last slice.
  b.mesh.geometry.dispose();b.mesh.geometry=woodGeom;b.mesh.material=[MAT,new T.MeshLambertMaterial({map:masonry})];b.mesh.position.set(0,0,0);
  const showVines=BuildingGeometry.nearObject("Sports/pergola-vines/"+b.i,b.mesh,b,G.camera,65,
    ()=>vineMesh(4300,1,"pergola-vines-near"));
  pergolaLods.push(()=>{farVines.visible=!showVines();});
  const apron=new T.Mesh(pavingGeo,new T.MeshLambertMaterial({map:paving}));apron.receiveShadow=true;b.mesh.add(apron);
  b.mesh.add(farVines);b.custom=true;b.ground=base;b.top=base+roofY+.43;
  b.walkThrough=(x,z,pad=0)=>{const [u,v]=f.l(x,z);return !solid.some(([a,c,w,d])=>Math.abs(u-a)<=w+pad&&Math.abs(v-c)<=d+pad);};
}
for(const b of G.B)if(b.shelterType==="gazebo"){
  const roads=window.Roads;
  if(!roads?.whenReady||roads.off||roads.error||roads.ready)yield* makePergola(b);
  else roads.whenReady(()=>{
    const work=makePergola(b);
    const step=deadline=>{do{if(work.next().done)return true;}while(performance.now()<deadline);return false;};
    if(window.BuildQueue?.slices)BuildQueue.slices("SPORTS.pergola",step);
    else step(Infinity);
  });
  yield;
}

/* ═════════ 농구 코트(로컬: x=길이 28, z=폭 15) → 코트 하나의 목록 ═════════ */
const LY=.039; // Painted lines sit just above the playing surface.
function bbCourt(P,Ln,N,Gl,cx,cz,ry,F,s,tag,stadium=false,junction=false){const parts=[],lines=[],nets=[];
  const lineY=stadium ? .031 : LY;
  if(stadium)parts.push(floorTile(stadiumSurface.court,0,.02,0,stadiumSurface.courtLength,stadiumSurface.courtWidth));
  else if(junction)parts.push(floorTile("#528270",0,.025,0,28,15));
  else{
    parts.push(floorTile(COL.bbCourt,0,.024,0,28,15));
    parts.push(floorTile(COL.bbKey,-14+2.9,.03,0,5.8,4.9),floorTile(COL.bbKey,14-2.9,.03,0,5.8,4.9));
  }
  rect(lines,-14,-7.5,14,7.5,lineY);seg(lines,0,-7.5,0,7.5,lineY);arc(lines,0,0,1.8,0,6.2832,lineY);
  for(const sd of [-1,1]){const bx=sd*(14-1.575);rect(lines,sd*14,-2.45,sd*(14-5.8),2.45,lineY);arc(lines,sd*(14-5.8),0,1.8,sd>0?Math.PI/2:-Math.PI/2,sd>0?Math.PI*1.5:Math.PI/2,lineY);
    const phi=Math.asin(6.6/6.75),dx=6.75*Math.cos(phi);seg(lines,sd*14,-6.6,bx-sd*dx,-6.6,lineY);seg(lines,sd*14,6.6,bx-sd*dx,6.6,lineY);
    if(sd>0)arc(lines,bx,0,6.75,Math.PI-phi,Math.PI+phi,lineY);else arc(lines,bx,0,6.75,-phi,phi,lineY);
    // 골대: 기둥(라인 뒤 1m) + 팔 + 백보드 + 림 + 그물
    const px=sd*15.1,bbx=sd*(14-1.2);
    if(stadium||junction){
      // The centre baselines have two separate, back-to-back portable goals.
      const steel="#d8d8cd";
      for(const z of [-.63,.63]){
        parts.push(box(steel,px,.12,z,1.95,.13,.11));
        for(const du of [-.82,.82])parts.push(cyl("#394143",px+du,.074,z,.062,.094,G_CYL,Math.PI/2));
        const brace=(x1,y1,x2,y2)=>{
          const dx=x2-x1,dy=y2-y1;
          parts.push(box(steel,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(dx,dy),.085,.085,0,0,Math.atan2(dy,dx)));
        };
        brace(px+sd*.88,.15,px-sd*.65,3.35);
        brace(px-sd*.85,.15,px-sd*.65,3.35);
        brace(px-sd*.65,3.35,bbx,3.67);
        brace(px-sd*.65,3.05,bbx,3.10);
        parts.push(box("#53676a",px-sd*.86,.66,z,.16,1.05,.17));
      }
      parts.push(box(steel,px+.84*sd,.14,0,.10,.12,1.36));
      // Painted target and frame sit on the front of a weathered light board.
      parts.push(box("#d6d8d4",bbx,3.425,0,.052,1.05,1.8),box("#535c5c",bbx-sd*.032,3.26,0,.014,.45,.59),
        box("#d6d8d4",bbx-sd*.044,3.26,0,.012,.39,.53));
    }else{
      parts.push(box("#24548a",px,1.7,0,.22,3.4,.22),box("#24548a",px-sd*.9,3.35,0,1.9,.14,.14),box("#24548a",px,.08,0,.9,.16,.9));
      parts.push(box("#f6f6f6",bbx,3.425,0,.05,1.05,1.8),box("#c8402e",bbx-sd*.03,3.25,0,.01,.45,.59),box("#f6f6f6",bbx-sd*.035,3.25,0,.01,.39,.53),box(COL.dark,bbx,3.97,0,.06,.04,1.84));
    }
    const rim=part(new T.TorusGeometry(0.225,0.016,5,16),"#e2551e",bx,3.05,0,Math.PI/2,0,0);parts.push(rim,box("#e2551e",bx+sd*0.29,3.05,0,0.19,0.03,0.05));
    {const g=new T.CylinderGeometry(0.225,0.15,0.42,10,1,true);g.translate(bx,3.05-0.21,0);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*2.4,u.getY(i)*1.2);const n=g.toNonIndexed();g.dispose();n.computeVertexNormals();nets.push(n);}
    tag&&tag.hoops.push({lx:bx,lz:0,sd});}
  // 코트 → 로컬 틀 위치
  M4.compose(VV.set(cx,0,cz),QQ.setFromAxisAngle(UP,ry),SV.set(s,1,s));
  for(const g of parts){g.applyMatrix4(M4);P.push(g);}for(const g of lines){g.applyMatrix4(M4);Ln.push(g);}for(const g of nets){g.applyMatrix4(M4);N.push(g);}
  if(tag){const ca=Math.cos(ry),sa=Math.sin(ry);for(const h of tag.hoops.splice(0)){const x=cx+(h.lx*ca)*s,z=cz-(h.lx*sa)*s;tag.out.push({x,z,sd:h.sd,ry});}}}
function basketballPad(st,p,F,o={}){const P=[],Ln=[],N=[],Gl=[];const L=F.L,W=F.W;
  if(o.stadium)F.playingSurface=.02;
  if(o.stadium)P.push(floorTile(stadiumSurface.apron,0,.012,0,L,W));
  else if(o.junction)P.push(floorTile("#578372",0,.014,0,L,W));
  else P.push(floorTile(COL.apron,0,.013,0,L,W));
  const along=L>=30;const n=along?Math.max(1,Math.floor((W+1)/16.5)):Math.max(1,Math.floor((L+1)/16.5));const sp=(along?W:L)/n;
  const s=Math.min(1,(along?L-2:W-2)/30,(sp-0.6)/15);const tag={hoops:[],out:[]};
  for(let i=0;i<n;i++){const off=-((along?W:L)/2)+sp*(i+0.5);if(along)bbCourt(P,Ln,N,Gl,0,off,0,F,s,tag,o.stadium,o.junction);else bbCourt(P,Ln,N,Gl,off,0,Math.PI/2,F,s,tag,o.stadium,o.junction);}
  if(!o.stadium){
    fence(F,P,N,-L/2+0.3,-W/2+0.3,L/2-0.3,W/2-0.3,3.6,2.4);
    // 벤치(펜스 안 긴 변 쪽)
    for(const t of [-0.3,0.3])bench(P,L*t,-W/2+1.2,0);
    if(o.light){floodlight(F,P,Gl,-L/2+0.6,-W/2+0.6,9,0,0);floodlight(F,P,Gl,L/2-0.6,W/2-0.6,9,0,0);st.lit=true;}
  }
  emit(F,st.parts,P);emit(F,st.lines,Ln);emit(F,st.nets,N);emit(F,st.glow,Gl);
  for(const h of tag.out){const w=F.w(h.x,h.z);const dirx=F.w(h.x-h.sd*Math.cos(h.ry)*1,h.z+h.sd*Math.sin(h.ry)*1);st.hoops.push({x:w[0],z:w[1],y:F.y0+3.05,fx:dirx[0]-w[0],fz:dirx[1]-w[1],site:st});}
  st.play.push({kind:"basketball",F,hoops:tag.out.map(h=>({u:h.x,v:h.z,sd:h.sd,ry:h.ry}))});}

/* ═════════ 테니스 (로컬: x=길이 23.77, z=폭 10.97) ═════════ */
function tennisCourt(P,Ln,N,cx,cz,ry,s,surf){const parts=[],lines=[],nets=[];const hl=11.885,hd=5.485,hs=4.115;
  parts.push(floorTile(surf[1],0,.026,0,hl*2+.1,hd*2+.1));
  rect(lines,-hl,-hd,hl,hd,LY,COL.white,0.05);seg(lines,-hl,-hs,hl,-hs,LY,COL.white,0.05);seg(lines,-hl,hs,hl,hs,LY,COL.white,0.05);
  seg(lines,-6.4,-hs,-6.4,hs,LY,COL.white,0.05);seg(lines,6.4,-hs,6.4,hs,LY,COL.white,0.05);seg(lines,-6.4,0,6.4,0,LY,COL.white,0.05);
  seg(lines,-hl,0,-hl+0.15,0,LY,COL.white,0.05);seg(lines,hl,0,hl-0.15,0,LY,COL.white,0.05);
  // 네트: 기둥 둘 + 그물 + 흰 띠 + 가운데 끈
  const pz=hd+0.914;parts.push(cyl(COL.dark,0,0.55,-pz,0.05,1.1),cyl(COL.dark,0,0.55,pz,0.05,1.1),box("#f4f4ef",0,1.0,0,0.05,0.07,pz*2),box("#f4f4ef",0,0.5,0,0.03,1.0,0.05));
  {const g=[];netQuad(g,0,.034,-pz,0,.034,pz,.95,.4);for(const q of g)nets.push(q);}
  M4.compose(VV.set(cx,0,cz),QQ.setFromAxisAngle(UP,ry),SV.set(s,1,s));for(const g of parts){g.applyMatrix4(M4);P.push(g);}for(const g of lines){g.applyMatrix4(M4);Ln.push(g);}for(const g of nets){g.applyMatrix4(M4);N.push(g);}}
function tennisPad(st,p,F,o={}){const P=[],Ln=[],N=[],Gl=[];const L=F.L,W=F.W,n=p.courts||1;
  const surf=o.surface;P.push(floorTile(surf[0],0,.013,0,L,W));
  // 배치: 코트 길이를 긴 축(u)에 두고 폭 방향으로 늘어놓을 수 있으면 그렇게, 아니면 짧은 축으로
  const spB=W/n,spA=L/n;let mode=(spB>=13.5&&L>=24)?"B":(spA>=12&&W>=24)?"A":"B";
  if(o.northSouth)mode=Math.abs(F.sa)>Math.abs(F.ca)?"B":"A";
  for(let i=0;i<n;i++){if(mode==="B"){const s=Math.min(1,(L-1)/24.8,(spB-0.4)/12.8);tennisCourt(P,Ln,N,0,-W/2+spB*(i+0.5),0,s,surf);}
    else{const s=Math.min(1,(W-1)/24.8,(spA-0.4)/12.8);tennisCourt(P,Ln,N,-L/2+spA*(i+0.5),0,Math.PI/2,s,surf);}
    // 코트 사이 칸막이 철망(낮게)
    if(i>0){if(mode==="B"){const z=-W/2+spB*i;netQuad(N,-L/2+0.4,F.gy(-L/2,z),z,L/2-0.4,F.gy(L/2,z),z,1.0,1.0);}else{const x=-L/2+spA*i;netQuad(N,x,F.gy(x,-W/2),-W/2+0.4,x,F.gy(x,W/2),W/2-0.4,1.0,1.0);}}}
  if(!o.noFence)fence(F,P,N,-L/2+0.25,-W/2+0.25,L/2-0.25,W/2-0.25,4.0,2.2);
  if(p.id==="etBC"){
    // A green windscreen runs along the road edge of the east tennis enclosure.
    const curb=[-109.4,700.2],sides=[[-L/2,0],[L/2,0],[0,-W/2],[0,W/2]];
    const [u,v]=sides.sort((a,b)=>Math.hypot(F.w(...a)[0]-curb[0],F.w(...a)[1]-curb[1])-Math.hypot(F.w(...b)[0]-curb[0],F.w(...b)[1]-curb[1]))[0];
    const length=u?W:L,panels=Math.max(2,Math.floor(length/3));
    for(let j=0;j<panels;j++){
      const x=u||length*((j+.5)/panels-.5),z=v||length*((j+.5)/panels-.5);
      P.push(box("#477b5c",x*.991,F.gy(x,z)+1.49,z*.991,u?.035:length/panels-.055,2.28,u?length/panels-.055:.035));
    }
  }
  bench(P,0,-W/2+1.0,0);if(o.light){floodlight(F,P,Gl,-L/2+0.6,0,10,0,0);floodlight(F,P,Gl,L/2-0.6,0,10,0,0);st.lit=true;}
  emit(F,st.parts,P);emit(F,st.lines,Ln);emit(F,st.nets,N);emit(F,st.glow,Gl);}

// The dorm junction enclosure is divided across its long axis. The west
// half has the portable hoops; the east half has small goals and futsal arcs.
function junctionCourts(st,p,F){
  const half=F.L/2,angle=F.o.ang+Math.PI/2;
  const side=u=>{const [cx,cz]=F.w(u,0);return frame({cx,cz,ang:angle,L:F.W,W:half},F.y0);};
  const east=Math.sign(F.ca)||1;
  basketballPad(st,p,side(-east*half/2),{junction:true,light:true});
  const pitch=side(east*half/2),P=[],Ln=[],N=[],L=pitch.L,W=pitch.W;
  const hl=Math.min(20,(L-3.4)/2),hw=Math.min(10,(W-2.4)/2),y=.039;
  P.push(floorTile("#527854",0,.015,0,L,W),floorTile("#65854e",0,.026,0,hl*2,hw*2));
  rect(Ln,-hl,-hw,hl,hw,y,COL.white,.08);
  seg(Ln,0,-hw,0,hw,y,COL.white,.08);arc(Ln,0,0,3,0,2*Math.PI,y,COL.white,.08);
  for(const sd of [-1,1]){
    const x=sd*hl;
    for(const sv of [-1,1]){
      const a=sv<0?-Math.PI/2:0,b=sv<0?0:Math.PI/2;
      arc(Ln,x,sv*1.5,6,sd<0?a:Math.PI-b,sd<0?b:Math.PI-a,y,COL.white,.08);
    }
    seg(Ln,x-sd*6,-1.5,x-sd*6,1.5,y,COL.white,.08);
    for(const dist of [6,10])P.push(floorTile(COL.white,x-sd*dist,y,0,.15,.15));
    goal(P,N,x,3,2,sd,1.1,.025);
  }
  fence(pitch,P,N,-L/2+.25,-W/2+.25,L/2-.25,W/2-.25,4,2.4);
  emit(pitch,st.parts,P);emit(pitch,st.lines,Ln);emit(pitch,st.nets,N);
  st.play.push({kind:"soccer",F:pitch,hl,hw,goal:3,small:true});
}

/* ═════════ 축구장 (로컬 x=길이, z=폭), 규격 비율 그대로 크기 sL×sW ═════════ */
function soccerField(P,Ln,N,fl,fw,o={}){const hl=fl/2,hw=fw/2,k=fl/105,y=o.stadium ? .033 : LY;
  for(let i=0;i<14;i++){
    const x=-hl+fl*(i+.5)/14;
    P.push(o.stadium?floorTile(i%2?stadiumSurface.stripe:stadiumSurface.turf,x,.023,0,fl/14,fw):floorTile(i%2?COL.turf:COL.turfD,x,.026,0,fl/14,fw));
  }
  rect(Ln,-hl,-hw,hl,hw,y,COL.white,0.1);seg(Ln,0,-hw,0,hw,y,COL.white,0.1);arc(Ln,0,0,9.15*k,0,6.2832,y,COL.white,0.1);
  for(const sd of [-1,1]){const pa=16.5*k,pw=Math.min(20.16*k,hw-1),ga=5.5*k,gw=Math.min(9.16*k,hw-2);
    seg(Ln,sd*hl,-pw,sd*(hl-pa),-pw,y,COL.white,0.1);seg(Ln,sd*(hl-pa),-pw,sd*(hl-pa),pw,y,COL.white,0.1);seg(Ln,sd*(hl-pa),pw,sd*hl,pw,y,COL.white,0.1);
    seg(Ln,sd*hl,-gw,sd*(hl-ga),-gw,y,COL.white,0.1);seg(Ln,sd*(hl-ga),-gw,sd*(hl-ga),gw,y,COL.white,0.1);seg(Ln,sd*(hl-ga),gw,sd*hl,gw,y,COL.white,0.1);
    const ps=sd*(hl-11*k);Ln.push(box(COL.white,ps,y,0,0.22,0.012,0.22));const ar=9.15*k,dx=pa-11*k;if(ar>dx){const phi=Math.acos(dx/ar);if(sd>0)arc(Ln,ps,0,ar,Math.PI-phi,Math.PI+phi,y,COL.white,0.1);else arc(Ln,ps,0,ar,-phi,phi,y,COL.white,0.1);}
    for(const sz of [-1,1])arc(Ln,sd*hl,sz*hw,1*k,sd>0?(sz>0?Math.PI:Math.PI/2):(sz>0?-Math.PI/2:0),sd>0?(sz>0?Math.PI*1.5:Math.PI):(sz>0?0:Math.PI/2),y,COL.white,0.1,4);
    goal(P,N,sd*hl,o.gw||7.32,o.gh||2.44,sd,o.gd||2,o.stadium ? .02 : .026);}}
function goal(P,N,x,gw,gh,sd,gd,base=.06){const hw=gw/2,bx=x+sd*gd;
  for(const z of [-hw,hw])P.push(cyl("#f6f6f6",x,gh/2+base,z,0.06,gh));P.push(box("#f6f6f6",x,gh+base,0,0.12,0.12,gw+0.12));
  for(const z of [-hw,hw])P.push(cyl("#cfcfcf",bx,0.6,z,0.03,1.2),box("#cfcfcf",(x+bx)/2,0.07,z,gd,0.05,0.05));P.push(box("#cfcfcf",bx,0.07,0,0.05,0.05,gw));
  netTri4(N,[x,gh+base,-hw],[x,gh+base,hw],[bx,1.2,-hw],[bx,1.2,hw]);netTri4(N,[bx,1.2,-hw],[bx,1.2,hw],[bx,0.07,-hw],[bx,0.07,hw]);
  for(const z of [-hw,hw])netTri4(N,[x,base,z],[bx,base,z],[x,gh+base,z],[bx,1.2,z]);
}

// 2025 Naver and 2026 Kakao street views, from the north and east parking entrances.
function practiceField(st,pad){
  const ground=window.Roads?.groundHeight||G.hAt;
  const field=frame(pad.layout,0),goalWidth=6;
  field.surface=(u,v)=>ground(...field.w(u,v));
  for(const [sign,center] of [[-1,pad.north],[1,pad.south]]){
    const parts=[],nets=[],mount=frame({...pad.layout,cx:center[0],cz:center[1]},ground(...center));
    goal(parts,nets,0,goalWidth,2.05,sign,1);
    if(!FLAT){
      // With terrain grading disabled, keep the feet planted below a level bar.
      const left=ground(...mount.w(0,-goalWidth/2)),right=ground(...mount.w(0,goalWidth/2));
      for(const piece of [...parts,...nets]){
        const vertices=piece.attributes.position;
        for(let i=0;i<vertices.count;i++){
          const t=clamp(.5+vertices.getZ(i)/goalWidth,0,1),y=vertices.getY(i);
          vertices.setY(i,y+(left+(right-left)*t-mount.y0)*clamp(1-y/2.05,0,1));
        }
      }
    }
    emit(mount,st.parts,parts);emit(mount,st.nets,nets);
  }
  st.play.push({kind:"soccer",F:field,hl:field.L/2,hw:field.W/2,goal:goalWidth,small:true});

  const wire=[],green="#549656",metal=st.parts;
  const post=(p,h,r=.045)=>metal.push(cyl(green,p[0],ground(...p)+h/2,p[1],r,h));
  function panel(a,b,h){
    const dx=b[0]-a[0],dz=b[1]-a[1],span=Math.hypot(dx,dz),y=ground(...a),end=ground(...b);(window.SolidLines||=[]).push([...a,...b,h]);
    netQuad(wire,a[0],y+.05,a[1],b[0],end+.05,b[1],h-.05,1.05);
    for(const rail of [.13,h]){
      metal.push(box(green,(a[0]+b[0])/2,(y+end)/2+rail,(a[1]+b[1])/2,
        Math.hypot(span,end-y),.047,.047,-Math.atan2(dz,dx),0,Math.atan2(end-y,span)));
    }
  }
  function fenceRun(a,b){
    const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.6);
    let last=a;
    for(let i=1;i<=count;i++){
      const t=i/count,next=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
      if(!noFence((last[0]+next[0])/2,(last[1]+next[1])/2)){post(last,2.55);panel(last,next,2.46);}last=next;
    }
  }
  // Gates to the eastern lane and north parking bays.
  const gates=[];
  pad.P.forEach((a,i)=>{
    const b=pad.P[(i+1)%4],dx=b[0]-a[0],dz=b[1]-a[1],span=Math.hypot(dx,dz);
    const at=d=>[a[0]+dx*d/span,a[1]+dz*d/span];
    let last=a;
    for(const [from,to] of (i===0?[[5,8.5],[23,26.5]]:i===1?[[12.1,16.1]]:[])){
      const gate=[at(from),at(to)];fenceRun(last,gate[0]);gates.push(gate);last=gate[1];
    }
    fenceRun(last,b);
  });
  for(const gate of gates){
    const [a,b]=gate,dx=b[0]-a[0],dz=b[1]-a[1];if(noFence((a[0]+b[0])/2,(a[1]+b[1])/2))continue;
    for(const hinge of gate){
      const tip=[hinge[0]-dz*.46,hinge[1]+dx*.46];
      post(hinge,2.84,.085);panel(hinge,tip,2.3);post(tip,2.3);
    }
  }
  if(wire.length){st.wire=new T.Mesh(merge(wire,true),wireMaterial());st.det.add(st.wire);}
  const cone=new T.ConeGeometry(.15,.48,8);
  for(const [x,z] of [[279,620.6],[284,621.1],[289,621.8],[295.5,623.8],[299.1,625.7],[303.1,627.8],[310.5,643],[312.2,651.4],[277,648],[286,656],[280,667]]){
    const y=(window.Roads?.surfaceH||ground)(x,z),color="#c9663e";
    metal.push(box(color,x,y+.025,z,.39,.05,.39),part(cone,color,x,y+.28,z),
      cyl("#dbd1be",x,y+.30,z,.076,.066));
  }
  cone.dispose();
}

/* ═════════ 1) 대운동장: 400m 트랙 + 축구장 + 관중석 + 조명탑 ═════════ */
const byId=id=>PADS.find(p=>p.id===id);
const clusters=new Map();for(const p of PADS){if(!clusters.has(p.cluster))clusters.set(p.cluster,[]);clusters.get(p.cluster).push(p);}
const DONE=new Set();
{const tp=byId("track");if(tp){const st=site("stadium","대운동장",clusters.get(tp.cluster));st.vis=620;const fp=byId("field"),o=obb((fp||tp).P);const F=frame(o,padY(tp),visibleGround);const P=[],Ln=[],N=[],Gl=[];
  F.playingSurface=.023;
  const S=stadiumSurface.straight,R0=stadiumSurface.innerRadius+.2,LN=8,LWID=1.22,R1=R0+LN*LWID;
  const stadiumPath=(r,path)=>{path.moveTo(-S/2,-r);path.lineTo(S/2,-r);path.absarc(S/2,0,r,-Math.PI/2,Math.PI/2,false);path.lineTo(-S/2,r);path.absarc(-S/2,0,r,Math.PI/2,Math.PI*1.5,false);return path;};
  const footprint=pts=>new T.Shape(pts.map(([u,v])=>new T.Vector2(u,-v)));
  function fill(shape,color,y){
    const g=new T.ShapeGeometry(shape,36);P.push(part(g,color,0,y,0,-Math.PI/2));g.dispose();
  }
  // The surveyed outer track includes both the extended sprint straight and a
  // strip by the basketball courts. Its bounding box is 4.3 m off the oval axis.
  const track=footprint(tp.P.map(p=>F.l(...p)));
  track.holes.push(stadiumPath(R0-.2,new T.Path()));
  fill(track,stadiumSurface.track,.013);
  fill(stadiumPath(R0-.2,new T.Shape()),stadiumSurface.end,.013);
  if(fp)fill(footprint(fp.P.map(p=>F.l(...p))),stadiumSurface.turf,.018);
  // SNU 2021 aerial and 2025 grandstand view: the end nearest the main gate
  // has a small planted sector; the opposite end has an approach in the rubber.
  fill(footprint([[-58.7,-11.5],[-73.7,-3.7],[-66,15.4],[-57.6,12.1]]),"#719050",.022);
  P.push(floorTile(stadiumSurface.track,62.8, .022,0,15,1.22),floorTile(stadiumSurface.track,70,.022,0,3.5,6));
  // Each painted lane is a continuous flat ribbon, including the curve joins.
  function lane(r,w,color){
    const points=stadiumPath(r,new T.Path()).getPoints(40).map(p=>[p.x,-p.y]);
    Ln.push(paintStroke(points,.023,color,w));
  }
  lane(R0-.13,.16,"#dedbd0");
  for(let i=1;i<LN;i++){lane(R0+i*LWID,.053,COL.white);yield;}
  // The sprint straight uses the mapped extension in front of the grandstand.
  // Its marks stay on the rubber even beyond the two tangent points of the oval.
  for(let i=0;i<LN;i++){
    const v=-(R0+i*LWID);
    seg(Ln,-62,v,-S/2,v,.024,COL.white,.053);
    seg(Ln,S/2,v,62,v,.024,COL.white,.053);
  }
  seg(Ln,S/2,R0,S/2,R1,.024,COL.white,.09);
  for(const u of [-50,50])seg(Ln,u,-R0,u,-R1+.12,.024,COL.white,.08);
  soccerField(P,Ln,N,105,68,{stadium:true});
  yield;
  // 서울대 스포츠진흥원 전경과 서울대뉴스 항공사진. 흰 지붕은 본부석 중앙에만 있다.
  // https://athletics.snu.ac.kr/facility/list?facility_idx=1&mode=view
  // https://www.snu.ac.kr/snunow/snu_story?bbsidx=132067&md=v
  const b149=G.BYDONG&&G.BYDONG.get("149");
  const vb=b149?(Math.sign(F.l(...b149.c)[1])||1):1;
  if(b149){
    const footprint=obb(b149.p),groundFrame=frame(footprint,0);
    const canopy=G.B.find(b=>isStandCanopy(b,b149));
    const towardField=Math.sign(groundFrame.l(o.cx,o.cz)[1])||1;
    const {L,W}=footprint;
    const front=W*0.5*towardField;
    const apron=groundFrame.w(0,front),baseY=visibleGround(...apron);
    const platform=frame(footprint,baseY),pieces=[];
    // The room frontage sits below the spectator deck. Stairs descend sideways from
    // the central landing; the four canopy frames leave both outer terraces open.
    const length=L*0.97,depth=W*0.94,deckY=3.9,roofH=12.7;
    const zAt=d=>front-towardField*d;
    const stone="#c8c4ba",light="#dedfda",edge="#aaa9a2",steel="#415366";
    function slab(c,x,y,d,w,h,t){pieces.push(box(c,x,y,zAt(d),w,h,t));}
    function member(c,x1,y1,d1,x2,y2,d2,thick){
      const a=new T.Vector3(x1,y1,zAt(d1)),b=new T.Vector3(x2,y2,zAt(d2));
      const delta=b.clone().sub(a),middle=a.clone().lerp(b,.5);
      const geom=box(c,0,0,0,thick,delta.length(),thick);
      geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,delta.normalize()));
      geom.translate(middle.x,middle.y,middle.z);pieces.push(geom);
    }
    // Rear wall, rendered soffit and end returns surround actual recessed rooms.
    slab(stone,0,deckY/2-.4,depth-.25,length,deckY+.8,.45);
    for(const sign of [-1,1])slab(stone,sign*(length/2-.16),deckY/2-.35,depth/2,.32,deckY+.7,depth);
    slab(light,0,deckY-.16,depth/2,length,.32,depth);
    const face=depth*.22;
    for(const sign of [-1,1]){
      const width=length*.32,x=sign*length*.335;
      slab(stone,x,1.00,face,width,2.15,.25);
      slab(stone,x,3.24,face,width,.87,.25);
      const bays=7,bay=width/bays;
      for(let k=0;k<bays;k++){
        const u=x-width/2+(k+.5)*bay;
        slab(stone,u-bay*.46,2.42,face,.08*bay,.76,.29);
        slab(k%3===1?"#54616a":"#3b474f",u,2.42,face+.19,.92*bay,.76,.06);
        slab("#797f7f",u,2.42,face+.12,.045,.76,.045);
      }
      slab(edge,x,2.05,face-.09,width,.10,.36);
    }
    // Glass-block slits in the front of the stone pier under the central landing.
    const pierW=length*.17;
    slab("#a5b2b1",0,deckY/2,face-.26,pierW,deckY,.12);
    for(const [fraction,width] of [[-.43,.14],[0,.44],[.43,.14]])
      slab(stone,pierW*fraction,deckY/2,face-.41,pierW*width,deckY,.24);
    slab(stone,0,.17,face-.41,pierW,.34,.24);slab(stone,0,3.30,face-.41,pierW,1.2,.24);
    for(let y=.36;y<2.71;y+=.28)slab("#d1d3c9",0,y,face-.34,pierW,.031,.055);
    for(const sign of [-1,1])for(const u of [.24,.28,.32,.35])slab("#d1d3c9",sign*pierW*u,1.53,face-.34,.028,2.36,.055);
    const landingW=length*.29,stairDepth=depth*.22;
    slab(light,0,deckY-.13,stairDepth*.5,landingW,.26,stairDepth);
    for(const sign of [-1,1]){
      const start=landingW/2,run=length*.16,st=22,step=run/st;
      for(let i=0;i<st;i++){
        const y=deckY*(1-i/st),u=sign*(start+(i+.5)*step);
        slab(stone,u,y-.12,stairDepth*.5,step+.016,.24,stairDepth);
        if(i%4===0)slab("#80898a",u,y+.41,.05,.045,.82,.045);
      }
      member(edge,sign*start,deckY-.38,stairDepth*.58,sign*(start+run),-.1,stairDepth*.58,.30);
      member("#77858b",sign*start,deckY+.87,.05,sign*(start+run),.87,.05,.058);
    }
    for(const fraction of [-.5,-.25,0,.25,.5])slab("#80898a",landingW*fraction,deckY+.43,.06,.04,.86,.04);
    slab("#78878a",0,deckY+.86,.06,landingW,.055,.055);
    // Side cheeks are stepped with the exposed concrete terraces. The centre is darker.
    const rows=7,rowDepth=(depth-face)/rows,roofW=length*.57;
    for(let row=0;row<rows;row++){
      const d=face+(row+.5)*rowDepth,top=deckY+.04+row*.33;
      slab("#c9d2d1",0,(top+deckY)/2,d,length,top-deckY+.035,rowDepth+.012);
      slab("#8b9ba0",0,top+.045,d,roofW-.9,.09,rowDepth-.05);
      for(const sign of [-1,1])for(const x of [length/2-.12,roofW/2-.1])
        slab(light,sign*x,top+.23,d,.22,.46,rowDepth+.012);
    }
    // Suspended curved fascia, board and four triangular frames visible from the track.
    const roofFront=depth*.01,roofRear=depth*.91,roofY=10.22;
    slab(light,0,roofY,(roofFront+roofRear)/2,roofW,.20,roofRear-roofFront);
    for(const d of [roofFront,roofRear]){
      const fascia=cyl("#e6e5dd",0,roofY,zAt(d),.29,roofW,G_CYL,0,Math.PI/2);
      pieces.push(fascia);
    }
    slab("#283037",0,roofY-.70,roofFront+.27,roofW*.59,.94,.24);
    for(const fraction of [-.30,.30])slab("#c8cdcc",fraction*roofW,roofY-.69,roofFront+.12,roofW*.055,.83,.06);
    // Two suspended loudspeaker pairs flank the scoreboard. Its right-hand
    // white panel is an analogue clock in the university facility photograph.
    for(const side of [-1,1]){
      const x=side*roofW*.427;
      slab("#343a3b",x,roofY-.60,roofFront+.56,1.32,.72,.70);
      for(const offset of [-.31,.31])slab("#1c2427",x+offset,roofY-.60,roofFront+.19,.54,.53,.07);
    }
    const clock=roofW*.30,clockFace=roofFront+.075;
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6;
      slab("#353d40",clock+.30*Math.sin(a),roofY-.69+.30*Math.cos(a),clockFace,.037,.055,.04);
    }
    member("#333d41",clock,roofY-.69,clockFace-.03,clock+.17,roofY-.49,clockFace-.03,.043);
    member("#333d41",clock,roofY-.69,clockFace-.03,clock-.17,roofY-.69,clockFace-.03,.055);
    for(const side of [-1,1]){
      const l=roofW*.5+.23,r=length*.5-.22,railY=deckY+.78;
      member("#899599",side*l,railY,face,side*r,railY,face,.045);
      for(let j=0;j<=7;j++)slab("#899599",side*(l+(r-l)*j/7),railY-.32,face,.04,.64,.04);
    }
    for(const u of [-.45,-.15,.15,.45]){
      const x=u*roofW,d=depth*.72;
      slab(steel,x,(roofY+deckY)/2,d,.30,roofY-deckY,.36);
      member("#606d77",x,roofY-.38,roofFront,x,roofY-.38,roofRear,.19);
      member(light,x,roofY,d,x,roofH,d,.15);
      member(light,x,roofY+.17,roofFront,x,roofH-.21,d,.12);
      member(light,x,roofH-.21,d,x,roofY+.12,roofRear,.12);
    }

    // Three paved stair strips climb the grass bank behind the stand. Break
    // the higher flights at each surveyed ground level instead of projecting
    // the stand's horizontal deck into the slope.
    for(const [u,start,end] of [[length*.16,2.2,19.4],[-length*.29,12.6,20.2],[length*.43,12.0,20.0]]){
      const count=Math.ceil((end-start)/.58),w=1.55;
      for(let j=0;j<count;j++){
        const d=depth+start+(j+.5)*(end-start)/count,world=platform.w(u,zAt(d));
        if(window.Roads?.isRoad?.(...world))continue;
        const y=visibleGround(...world)-baseY+.034;
        slab(stone,u,y-.045,d,w,.10,(end-start)/count+.012);
        for(const side of [-1,1])slab(edge,u+side*(w/2+.07),y+.065,d,.14,.19,(end-start)/count+.012);
      }
    }
    const g=merge(pieces);
    g.applyMatrix4(platform.M);g.computeBoundingBox();
    const mesh=b149.mesh;
    mesh.geometry.dispose();mesh.geometry=g;mesh.material=MAT;
    mesh.position.set(0,0,0);mesh.rotation.set(0,0,0);mesh.scale.set(1,1,1);
    mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.stadiumStand=true;mesh.updateMatrixWorld(true);
    if(window.WoodlandTrees){
      const verge=[[-88.3,-408.5,7.1],[-69.7,-414.8,7.7],[-96.1,-408.8,3.6]];
      const trees=verge.filter(([x,z])=>!window.Roads?.isRoad?.(x,z)).map(([x,z,height])=>({x,z,y:visibleGround(x,z)-.06,height,width:height*.66,color:0xacbc9a}));
      if(trees.length){const grove=WoodlandTrees.instances("pine",trees);grove.name="stadium-north-verge";mesh.add(grove);}
    }
    b149.floorSource="서울시 건축물대장 지상 2층, 스포츠진흥원·캠퍼스맵 전경";
    b149.fl=2;b149.top=baseY+roofH;b149.ground=baseY;b149.h=roofH;b149.H=roofH;
    if(b149.labelS)b149.labelS.position.y=b149.top+3;
    if(canopy){
      canopy.mesh.geometry.setDrawRange(0,0);
      canopy.mesh.visible=false;canopy.mesh.castShadow=false;
      canopy.top=b149.top;canopy.fl=b149.fl;canopy.H=b149.H;
    }
    st.stands=true;
    yield;
  }
  // 선수 대기석(투명 지붕 쉼터) 둘: 관중석 쪽 트랙 바깥
  for(const u of [-14,14]){const v=vb*(R1+1.6);const y=F.gy(u,v);P.push(box("#d9dde0",u,y+2.3,v,6,.06,1.8),box(COL.steel,u-2.9,y+1.15,v,.08,2.3,.08),box(COL.steel,u+2.9,y+1.15,v,.08,2.3,.08),box("#2b5d8a",u,y+.45,v+vb*.4,5.6,.08,.5));}
  // 조명탑 4 (트랙 바깥 모서리)
  for(const [su,sv] of [[-1,-1],[1,-1],[1,1],[-1,1]]){let u=su*(S/2+R1*0.62),v=sv*(R1*0.85+4.5);for(let k=0;k<4;k++){const w=F.w(u,v);if(!bAt(w[0],w[1],2)&&!onRoad(w[0],w[1]))break;u+=su*3;v-=sv*2;}floodlight(F,P,Gl,u,v,24,0,0);}
  st.lit=true;emit(F,st.parts,P);emit(F,st.lines,Ln);emit(F,st.nets,N);emit(F,st.glow,Gl);
  st.play.push({kind:"soccer",F,hl:52.5,hw:34,goal:7.32});
  DONE.add("track");DONE.add("field");
  // The two stadium courts meet at their baselines. Only the track side has a
  // ball-stop fence; the opposite long side opens straight onto the lawn.
  // https://johmana.tistory.com/70 (on-site, July 2023)
  const courts=st.pads.filter(p=>p.kind==="basketball");
  for(const p of courts){
    basketballPad(st,p,frame(obb(p.P),padY(p),visibleGround),{stadium:true});DONE.add(p.id);yield;
  }
  if(courts.length){
    const combined=frame(obb(courts.flatMap(p=>p.P)),F.y0,visibleGround);
    const v=Math.sign(combined.l(o.cx,o.cz)[1])*combined.W/2;
    const posts=[],mesh=[],lamps=[],heads=[],length=combined.L,h=2.2;
    const count=Math.ceil(length/3.1);
    for(let i=0;i<=count;i++){
      const u=length*(i/count-.5);
      posts.push(cyl("#8b958b",u,h/2,v,.039,h,G_CYL6));
      if(i<count)netQuad(mesh,u,0,v,u+length/count,0,v,h,1.35);
    }
    posts.push(box("#8b958b",0,h,v,length,.047,.047));
    for(const t of [-.43,0,.43]){
      const u=length*t,z=-v-Math.sign(v)*.55,gy=combined.gy(u,z);
      lamps.push(cyl("#9a9d94",u,gy+3.85,z,.089,7.7,G_CYL6));
      for(const du of [-.16,.16]){
        lamps.push(box(COL.post,u+du,gy+7.6,z,.25,.20,.27));
        heads.push(box("#efefdf",u+du,gy+7.57,z+.14*Math.sign(v),.19,.13,.025));
      }
    }
    emit(combined,st.parts,posts.concat(lamps));emit(combined,st.glow,heads);
    const wire=merge(mesh,true);wire.applyMatrix4(combined.M);
    st.wire=new T.Mesh(wire,wireMaterial());st.det.add(st.wire);
  }
}}

/* ═════════ 2) 야구장 ═════════ */
{const p=byId("baseball");if(p){const st=site("baseball","야구장",[p]);const o=obb(p.P);const F=frame(o,padY(p));const P=[],Ln=[],N=[],Gl=[];const L=F.L,W=F.W;
  // 홈은 체육관(71동) 반대쪽 끝: 외야가 체육관 쪽
  const g71=G.BYDONG&&G.BYDONG.get("71");let hs=-1;if(g71){const q=F.l(g71.c[0],g71.c[1]);hs=q[0]>0?-1:1;}
  const hx=hs*(L/2-9),dir=-hs;// 홈 위치와 외야 방향(+u 면 1)
  const outline=p.P.map(([x,z])=>F.l(x,z)),shape=new T.Shape();
  outline.forEach(([u,v],i)=>i?shape.lineTo(u,-v):shape.moveTo(u,-v));shape.closePath();
  const field=new T.ShapeGeometry(shape);field.rotateX(-Math.PI/2);
  P.push(part(field,COL.turfD,0,.025,0));field.dispose();
  // 내야 흙: 홈에서 ±45°, 반지름 38 부채꼴
  {const sh=new T.Shape();sh.moveTo(0,0);sh.absarc(0,0,38,-Math.PI/4-0.08,Math.PI/4+0.08,false);sh.lineTo(0,0);const g=new T.ShapeGeometry(sh,20);g.rotateX(-Math.PI/2);if(dir<0)g.rotateY(Math.PI);g.translate(hx,0.09,0);P.push(part(g,COL.dirt));}
  // 내야 잔디(다이아몬드 안쪽)
  {const d=27.43,c=Math.SQRT1_2*d,inset=2.6;const sh=new T.Shape();const q=[[inset,0],[c,-(c-inset)],[2*c-inset,0],[c,c-inset]];sh.moveTo(q[0][0],q[0][1]);for(const v of q.slice(1))sh.lineTo(v[0],v[1]);sh.lineTo(q[0][0],q[0][1]);
    const g=new T.ShapeGeometry(sh);g.rotateX(-Math.PI/2);if(dir<0)g.rotateY(Math.PI);g.translate(hx,0.1,0);P.push(part(g,COL.turf));}
  const D2=27.43*Math.SQRT1_2,lx=t=>hx+dir*t;
  P.push(cyl(COL.dirtD,lx(18.44),0.12,0,2.7,0.12,new T.CylinderGeometry(.5,.5,1,16)),cyl(COL.dirtD,lx(18.44),0.2,0,1.2,0.16,new T.CylinderGeometry(.5,.5,1,12)),box("#f6f6f6",lx(18.44),0.29,0,0.15,0.02,0.6));
  P.push(cyl(COL.dirtD,hx,0.11,0,4,0.04,new T.CylinderGeometry(.5,.5,1,20)),box("#f6f6f6",hx,0.14,0,0.43,0.02,0.43,Math.PI/4));
  for(const [t,v] of [[D2,-D2],[2*D2,0],[D2,D2]])P.push(box("#f6f6f6",lx(t),0.16,v,0.38,0.08,0.38,Math.PI/4));
  // Clip both foul lines and locate the dugouts against the actual angular outfield.
  function boundary(u,v,du,dv){
    let nearest=Infinity;
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length],ex=b[0]-a[0],ez=b[1]-a[1],den=du*ez-dv*ex;
      if(Math.abs(den)<1e-6)continue;
      const dx=a[0]-u,dz=a[1]-v,t=(dx*ez-dz*ex)/den,k=(dx*dv-dz*du)/den;
      if(t>0&&k>=0&&k<=1)nearest=Math.min(nearest,t);
    }
    return nearest;
  }
  for(const sv of [-1,1]){const t=boundary(hx,0,dir,sv)-.25;
    seg(Ln,hx,0,hx+dir*t,sv*t,.13,COL.white,.08);}
  // 백스톱(높은 철망)과 둘레 펜스, 더그아웃
  {const bx=hx-dir*6;netQuad(N,bx,F.gy(bx,-9),-9,bx,F.gy(bx,9),9,7,1.0);for(const z of [-9,-3,3,9])P.push(cyl(COL.post,bx,F.gy(bx,z)+3.5,z,0.07,7,G_CYL6));P.push(box(COL.post,bx,F.gy(bx,0)+7,0,0.08,0.08,18));
    for(const sv of [-1,1]){const x0=bx,z0=sv*9,x1=hx+dir*4,z1=sv*15;netQuad(N,x0,F.gy(x0,z0),z0,x1,F.gy(x1,z1),z1,5,1.0);P.push(cyl(COL.post,x1,F.gy(x1,z1)+2.5,z1,0.07,5,G_CYL6));}}
  fence(F,P,N,0,0,0,0,3.0,2.4,COL.post,outline);
  for(const sv of [-1,1]){const x=hx+dir*12,z=sv*(Math.min(boundary(x-4.7,0,0,sv),boundary(x+4.7,0,0,sv))-1.7);P.push(box(COL.concD,x,1.1,z-sv*0.9,9,2.2,0.2),box("#2b5d8a",x,2.25,z,9.4,0.1,2.2),box(COL.concD,x-4.6,1.1,z,0.2,2.2,2),box(COL.concD,x+4.6,1.1,z,0.2,2.2,2),box(COL.wood,x,0.45,z-sv*0.45,8.4,0.08,0.45));}
  emit(F,st.parts,P);emit(F,st.lines,Ln);emit(F,st.nets,N);DONE.add("baseball");yield;}}

/* ═════════ 3) 테니스장들, 농구장들, 관악사 운동장 ═════════ */
for(const [cid,list] of clusters){if(list.every(p=>DONE.has(p.id)))continue;
  const first=list.find(p=>!DONE.has(p.id));const ids=list.map(p=>p.id);
  const nm=ids.includes("t1")?"테니스장 1~14":ids.includes("etA")?"공과대학 테니스장":ids.includes("bbS")?"301동 옆 농구장, 테니스장":first.name;
  const st=site(cid,nm,list);
  for(const p of list){if(DONE.has(p.id))continue;const F=frame(obb(p.P),padY(p));
    if(p.id==="rotc")practiceField(st,p);
    else if(p.kind==="tennis")tennisPad(st,p,F,{surface:/^t\d/.test(p.id)?["#a75f4d","#67976c"]:
      p.id==="etA"||p.id==="etBC"?["#bb996e","#c8a87a"]:[COL.hardG,COL.hardB],northSouth:/^t\d/.test(p.id),light:/^t(1|4|9)$/.test(p.id)});
    else if(p.id==="bbE")junctionCourts(st,p,F);
    else if(p.kind==="basketball")basketballPad(st,p,F);
    else if(p.kind==="futsal"){const P=[],Ln=[],N=[],Gl=[];const L=F.L,W=F.W;P.push(floorTile(COL.apron,0,.013,0,L,W));const fl=L-7,fw=W-7;
      soccerField(P,Ln,N,fl,fw,{gw:5,gh:2.1,gd:1.4});fence(F,P,N,-L/2+0.3,-W/2+0.3,L/2-0.3,W/2-0.3,5.0,2.6);
      for(const [su,sv] of [[-1,-1],[1,-1],[1,1],[-1,1]])floodlight(F,P,Gl,su*(L/2-0.8),sv*(W/2-0.8),14,0,0);st.lit=true;
      for(const t of [-0.25,0.25])bench(P,L*t,W/2-1.6,Math.PI);
      emit(F,st.parts,P);emit(F,st.lines,Ln);emit(F,st.nets,N);emit(F,st.glow,Gl);st.play.push({kind:"soccer",F,hl:fl/2,hw:fw/2,goal:5,small:true});}
    DONE.add(p.id);yield;}}

/* ═════════ 4) 체육관(71동) 앞 야외 운동기구 (게임 속 배치) ═════════ */
{const b=G.BYDONG&&G.BYDONG.get("71");if(b&&b.door!=null&&G.NODES&&G.NODES[b.door]){const d=G.NODES[b.door];const dx=d[0]-b.c[0],dz=d[1]-b.c[1],l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l;
  const inPad=(x,z)=>PADS.some(p=>pip(x,z,p.P));const lms=(window.Landmarks&&Landmarks.list)?Landmarks.list():[];
  const free=(x,z)=>{for(let a=0;a<6.3;a+=0.8){const xx=x+Math.cos(a)*6,zz=z+Math.sin(a)*6;if(bAt(xx,zz,1)||onRoad(xx,zz)||inPad(xx,zz))return false;}return !bAt(x,z,2)&&!onRoad(x,z)&&!inPad(x,z)&&!lms.some(m=>Math.hypot(m.x-x,m.z-z)<25);};
  let spot=null;for(let r=12;r<=40&&!spot;r+=4)for(const s of [0,-8,8,-16,16]){const x=d[0]+nx*r+nz*s,z=d[1]+nz*r-nx*s;if(free(x,z)){spot=[x,z];break;}}
  if(spot){const st=site("gym-out","체육관 앞 야외 운동기구",[]);st.vis=260;const o={cx:spot[0],cz:spot[1],ang:Math.atan2(-nx,nz),L:12,W:7};const ys=[];for(const [a,c] of [[-6,-3.5],[6,-3.5],[6,3.5],[-6,3.5],[0,0]]){const w=frame(o,0).w(a,c);ys.push(visibleGround(w[0],w[1]));}
    const yT=Math.max(...ys)+0.05,hg=yT-Math.min(...ys)+0.35;const F=frame(o,yT);const P=[];const Y="#f0c419",B="#2f7fc1",Gr="#8b939b";
    // 비탈이면 단(콘크리트 테두리) 위에 고무 매트
    P.push(box(COL.concD,0,-hg/2+0.02,0,12.4,hg,7.4),box("#8a4b3a",0,0.03,0,12,0.06,7));
    // 철봉 3단
    for(const [x,h] of [[-4.5,1.6],[-3.5,2.0],[-2.5,2.4]]){P.push(cyl(B,x-0.5,h/2,-2,0.05,h),cyl(B,x+0.5,h/2,-2,0.05,h),cyl(Gr,x,h,-2,0.03,1.0,G_CYL,0,Math.PI/2));}
    // 평행봉
    P.push(...[-0.35,0.35].flatMap(z=>[cyl(Y,-0.6,0.6,z+1.5,0.05,1.2),cyl(Y,0.6,0.6,z+1.5,0.05,1.2),cyl(Gr,0,1.2,z+1.5,0.03,1.5,G_CYL,0,Math.PI/2)]));
    // 허리 돌리기(원판 3)
    for(let i=0;i<3;i++){const x=1.6+i*1.1;P.push(cyl(B,x,0.12,-2,0.35,0.08,new T.CylinderGeometry(.5,.5,1,14)),cyl(Y,x,0.9,-2.45,0.05,1.8),cyl(Gr,x,1.3,-2.3,0.025,0.6,G_CYL,Math.PI/2,0));}
    // 공중 걷기
    P.push(box(Y,4.6,2.0,1.5,0.15,0.15,1.6),cyl(Y,4.6,1.0,0.8,0.07,2.0),cyl(Y,4.6,1.0,2.2,0.07,2.0));for(const z of [1.2,1.8])P.push(box(B,4.6,1.0,z,0.04,1.8,0.04),box(B,4.6,0.15,z,0.6,0.05,0.25));
    // 윗몸일으키기 의자
    P.push(box(B,1.5,0.45,2.2,1.6,0.08,0.45,0,0,0.25),box(Y,0.8,0.25,2.2,0.08,0.5,0.4),box(Y,2.2,0.45,2.2,0.08,0.9,0.4),cyl(Gr,2.35,0.75,2.2,0.04,0.5,G_CYL,Math.PI/2,0));
    // 안내판
    P.push(box(Gr,-5.2,0.9,2.4,0.08,1.8,0.08),box("#2e5d3a",-5.2,1.6,2.35,0.05,0.8,1.2,0,0,0));
    emit(F,st.parts,P);st.gym={x:spot[0],z:spot[1]};}}}

/* ───────── 마무리: 묶음별 메시, 라벨, 거리 숨김 ───────── */
for(const st of SITES){let sx=0,sz=0,n=0,mx=0;const pts=[];for(const p of st.pads)for(const q of p.P){pts.push(q);}
  if(!pts.length&&st.gym){pts.push([st.gym.x,st.gym.z]);}
  for(const q of pts){sx+=q[0];sz+=q[1];n++;}st.c=[sx/n,sz/n];for(const q of pts)mx=Math.max(mx,Math.hypot(q[0]-st.c[0],q[1]-st.c[1]));st.ext=Math.max(15,mx);
  if(st.parts.length){const m=new T.Mesh(merge(st.parts),MAT);m.castShadow=true;m.receiveShadow=true;st.g.add(m);st.static=m;}
  if(st.lines.length){const m=new T.Mesh(merge(st.lines,"paint"),PAINTMAT);m.receiveShadow=true;st.det.add(m);}
  if(st.nets.length){const m=new T.Mesh(merge(st.nets,true),NETMAT);m.visible=netLoaded;st.det.add(m);st.net=m;}
  if(st.glow.length){const m=new T.Mesh(merge(st.glow),GLOW);st.g.add(m);st.glowM=m;}
  try{if(G.makeLabel){const s=G.makeLabel(st.name,"체육시설");s.scale.multiplyScalar(0.6);s.position.set(st.c[0],st.ground(...st.c)+7,st.c[1]);s.visible=false;root.add(s);st.label=s;window.Labels&&Labels.register("landmark",s);}}catch(e){}
  st.parts=st.lines=st.nets=st.glow=null;yield;}
scene.add(root);
API.hoops=SITES.flatMap(s=>s.hoops);API.sites=SITES;

/* 다른 스레드 나무(InstancedMesh)가 코트 안에 서 있으면 숨긴다(행렬 0, 화면만) */
const ZERO=new T.Matrix4().makeScale(0,0,0),tm=new T.Matrix4(),tp=new T.Vector3();
const PADBB=PADS.map(p=>{let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of p.P){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}return {P:p.P,bb:[x0-3,z0-3,x1+3,z1+3]};});
let culled=0;function cullForeign(){let n=0;scene.traverse(o=>{if(!o.isInstancedMesh||o.userData.sports||o.userData.lm||o.count<40)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const bb=o.geometry.boundingBox;if(bb.max.y-bb.min.y<1.5)return;
  let ch=false;for(let i=0;i<o.count;i++){o.getMatrixAt(i,tm);if(tm.elements[0]===0&&tm.elements[5]===0)continue;tp.setFromMatrixPosition(tm);
    for(const c of PADBB){if(tp.x<c.bb[0]||tp.x>c.bb[2]||tp.z<c.bb[1]||tp.z>c.bb[3])continue;if(pip(tp.x,tp.z,c.P)){o.setMatrixAt(i,ZERO);ch=true;n++;break;}}}
  if(ch)o.instanceMatrix.needsUpdate=true;});culled+=n;return n;}
cullForeign();setTimeout(cullForeign,8000);setTimeout(cullForeign,30000);

/* ───────── 밤 조명: 조명탑 머리 + 바닥 빛 웅덩이(가까운 한 곳만) ───────── */
let poolTex=null;const POOLMAT=new T.MeshBasicMaterial({color:0xfff1c9,transparent:true,opacity:0.0,depthWrite:false,blending:T.AdditiveBlending});
const pool=new T.Mesh(new T.PlaneGeometry(1,1),POOLMAT);pool.rotation.x=-Math.PI/2;pool.visible=false;pool.renderOrder=2;root.add(pool);
function poolOn(st){if(!poolTex){const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");const gr=g.createRadialGradient(64,64,4,64,64,62);gr.addColorStop(0,"rgba(255,255,255,0.9)");gr.addColorStop(0.6,"rgba(255,255,255,0.45)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,128,128);poolTex=new T.CanvasTexture(c);POOLMAT.map=poolTex;POOLMAT.needsUpdate=true;}
  pool.position.set(st.c[0],st.ground(...st.c)+0.25,st.c[1]);const s=st.ext*2.1;pool.scale.set(s,s,1);pool.visible=true;}

/* ───────── 공 차는 사람, 공 (가장 가까운 한 곳, 낮~저녁) ───────── */
let BALLGEO=null,BALLMAT=null,ballLoading=false;const SOCGEO=(()=>{const g=new T.IcosahedronGeometry(0.11,1);const n=g.attributes.position.count,c=new Float32Array(n*3);for(let f=0;f<n/3;f++){const dark=(f%5===0);for(let k=0;k<3;k++){const i=(f*3+k)*3;c[i]=c[i+1]=c[i+2]=dark?0.12:0.95;}}g.setAttribute("color",new T.BufferAttribute(c,3));g.computeVertexNormals();return g;})();
function loadBall(){if(BALLGEO||ballLoading||!T.GLTFLoader)return;ballLoading=true;new T.GLTFLoader().load("models/cc0/basketball.json",gl=>{gl.scene.traverse(o=>{if(o.isMesh&&!BALLGEO){BALLGEO=o.geometry;BALLMAT=new T.MeshLambertMaterial({map:o.material.map});if(BALLMAT.map)BALLMAT.map.colorSpace=T.SRGBColorSpace||BALLMAT.map.colorSpace;}});
    for(const b of BALLS)if(b.bb){b.mesh.geometry=BALLGEO;b.mesh.material=BALLMAT;b.mesh.scale.setScalar(0.12/0.137);}},undefined,()=>{});}
function ensureLoader(){if(T.GLTFLoader){loadBall();return;}if(ensureLoader.s)return;ensureLoader.s=1;const s=document.createElement("script");s.src="gltf-loader.js";s.onload=()=>loadBall();document.head.appendChild(s);}
const BBFALL=new T.MeshLambertMaterial({color:0xd8661f});const BBFGEO=new T.IcosahedronGeometry(0.12,1);
const BALLS=[];function mkBall(bb){const m=bb?new T.Mesh(BALLGEO||BBFGEO,BALLGEO?BALLMAT:BBFALL):new T.Mesh(SOCGEO,MAT);if(bb&&BALLGEO)m.scale.setScalar(0.12/0.137);m.castShadow=true;m.visible=false;root.add(m);const b={mesh:m,bb};BALLS.push(b);return b;}
const JERSEY=[["#c8323c","#1d1d1d"],["#2c62b8","#f2f2f2"],["#f2f2f2","#1f2f55"],["#2f8f4e","#1d1d1d"],["#f0b33a","#1d1d1d"],["#6a3fa0","#f2f2f2"]];
const NP=MOBILE?3:5;const PEOPLE=[];
function person(i){if(PEOPLE[i])return PEOPLE[i];let o=null;try{const j=JERSEY[i%JERSEY.length];o=A.makePerson(i%3===2?"senior":"fresh",{top:j[0],bot:j[1],extra:[]});}catch(e){}
  if(!o){o=new T.Mesh(new T.CapsuleGeometry(0.25,1.1,3,6),new T.MeshLambertMaterial({color:JERSEY[i%6][0]}));o.position.y=0.8;}o.visible=false;o.userData.sports=1;root.add(o);PEOPLE[i]={obj:o,u:0,v:0,cool:0};return PEOPLE[i];}
let SIM=null;
function simStart(st,pl){simStop();const n=pl.kind==="soccer"?(pl.small?Math.min(NP+1,6):NP+1):Math.min(NP,3);const ps=[];for(let i=0;i<n;i++){const p=person(i);p.obj.visible=true;p.u=(rnd()-.5)*(pl.kind==="soccer"?pl.hl:10);p.v=(rnd()-.5)*(pl.kind==="soccer"?pl.hw:8);p.home=[p.u,p.v];p.cool=0;ps.push(p);}
  if(pl.kind==="basketball")ensureLoader();
  const ball=BALLS.find(b=>b.bb===(pl.kind==="basketball")&&!b.busy)||mkBall(pl.kind==="basketball");ball.busy=true;ball.mesh.visible=true;
  SIM={st,pl,ps,ball,b:{u:0,v:0,y:0.11,vu:0,vv:0,vy:0},arc:null,t:0,hoop:pl.hoops?pl.hoops[Math.floor(rnd()*pl.hoops.length)]:null};
  if(pl.kind==="basketball"){const h=SIM.hoop;SIM.b.u=h.u;SIM.b.v=h.v;}}
function simStop(){if(!SIM)return;for(const p of SIM.ps)p.obj.visible=false;SIM.ball.mesh.visible=false;SIM.ball.busy=false;SIM=null;}
function place(p,F,u,v,face){const w=F.w(u,v);p.obj.position.set(w[0],(F.surface?F.surface(u,v):F.y0+(FLAT?0:F.gy(u,v)))+(F.playingSurface??.12),w[1]);if(face!=null)p.obj.rotation.y=face;}
const faceTo=(F,du,dv)=>{const wx=du*F.ca-dv*F.sa,wz=du*F.sa+dv*F.ca;return Math.atan2(wx,wz);};
function simTick(dt){const S=SIM,F=S.pl.F,b=S.b;S.t+=dt;
  if(S.pl.kind==="soccer"){const hl=S.pl.hl*(S.pl.small?1:0.55),hw=S.pl.hw*(S.pl.small?1:0.7);// 큰 운동장은 반쪽만 쓴다
    b.u+=b.vu*dt;b.v+=b.vv*dt;b.y+=b.vy*dt;b.vy-=9.8*dt;if(b.y<0.11){b.y=0.11;b.vy=Math.abs(b.vy)>1.2?-b.vy*0.45:0;}const fr=Math.exp(-(b.y<=0.12?0.9:0.1)*dt);b.vu*=fr;b.vv*=fr;
    if(Math.abs(b.u)>hl){b.u=Math.sign(b.u)*hl;b.vu*=-0.5;}if(Math.abs(b.v)>hw){b.v=Math.sign(b.v)*hw;b.vv*=-0.5;}
    let ch=null,cd=1e9;for(const p of S.ps){const d=Math.hypot(p.u-b.u,p.v-b.v);if(d<cd){cd=d;ch=p;}}
    S.ps.forEach((p,i)=>{p.cool-=dt;let tu,tv,sp;if(p===ch){tu=b.u;tv=b.v;sp=5.2;}else{tu=p.home[0]*0.6+b.u*0.4;tv=p.home[1]*0.6+b.v*0.4;sp=2.2;}
      const du=tu-p.u,dv=tv-p.v,d=Math.hypot(du,dv);if(d>0.3){const k=Math.min(d,sp*dt)/d;p.u+=du*k;p.v+=dv*k;}
      if(p===ch&&d<0.8&&p.cool<=0&&b.y<0.5){const tgt=rnd()<0.35?[Math.sign(rnd()-.5)*hl,(rnd()-.5)*4]:[S.ps[(i+1+Math.floor(rnd()*(S.ps.length-1)))%S.ps.length].u,S.ps[(i+1)%S.ps.length].v];
        const ku=tgt[0]-b.u,kv=tgt[1]-b.v,kl=Math.hypot(ku,kv)||1,spd=6+rnd()*7;b.vu=ku/kl*spd;b.vv=kv/kl*spd;b.vy=rnd()<0.25?4+rnd()*2:0.6;p.cool=0.8+rnd()*0.6;}
      place(p,F,p.u,p.v,faceTo(F,(p===ch?b.u:tu)-p.u,(p===ch?b.v:tv)-p.v));});
    const w=F.w(b.u,b.v);S.ball.mesh.position.set(w[0],(F.surface?F.surface(b.u,b.v):F.y0)+(F.playingSurface??.12)+b.y,w[1]);S.ball.mesh.rotation.x+=b.vu*dt*3;S.ball.mesh.rotation.z-=b.vv*dt*3;return;}
  // 농구: 슛 → 리바운드 → 패스 되풀이
  const h=S.hoop,sd=h.sd,ca=Math.cos(h.ry),sa=Math.sin(h.ry);const toward=(dist,lat)=>[h.u-sd*ca*dist+sa*lat,h.v+sd*sa*dist+ca*lat];// 골대 앞쪽으로 dist, 옆으로 lat
  const shooter=S.ps[0],reb=S.ps[1]||S.ps[0];
  if(!S.arc){if(!S.phase){S.phase="pass";const sp=toward(3+rnd()*4,(rnd()-.5)*8);shooter.tu=sp[0];shooter.tv=sp[1];}
    if(S.phase==="pass"){S.arc={from:[b.u,b.y,b.v],to:[shooter.tu,1.5,shooter.tv],dur:0.9,h:1.2,t:0,next:"shoot"};}
    else if(S.phase==="shoot"){const made=rnd()<0.55;S.made=made;S.arc={from:[shooter.u,2.1,shooter.v],to:made?[h.u,3.08,h.v]:[h.u+(rnd()-.5)*0.5,3.15,h.v+(rnd()-.5)*0.5],dur:1.0,h:1.9,t:0,next:"drop"};}
    else if(S.phase==="drop"){const fu=h.u+(rnd()-.5)*(S.made?0.6:4),fv=h.v-sd*0+(rnd()-.5)*(S.made?0.6:4);S.arc={from:[b.u,b.y,b.v],to:[fu,0.12,fv],dur:S.made?0.6:0.8,h:S.made?0.1:1.0,t:0,next:"pass2"};reb.tu=fu;reb.tv=fv;}
    else if(S.phase==="pass2"){const sp=toward(2.5+rnd()*5,(rnd()-.5)*8);shooter.tu=sp[0];shooter.tv=sp[1];S.arc={from:[reb.u,1.2,reb.v],to:[sp[0],1.5,sp[1]],dur:1.0,h:1.0,t:0,next:"shoot",wait:0.6};}}
  const a=S.arc;if(a.wait>0){a.wait-=dt;}else{a.t+=dt/a.dur;const t=Math.min(1,a.t);b.u=a.from[0]+(a.to[0]-a.from[0])*t;b.v=a.from[2]+(a.to[2]-a.from[2])*t;b.y=a.from[1]+(a.to[1]-a.from[1])*t+4*a.h*t*(1-t);if(a.t>=1){S.phase=a.next;S.arc=null;}}
  S.ps.forEach((p,i)=>{if(p.tu==null){p.tu=p.u;p.tv=p.v;}if(i>1){p.tu=h.u-sd*ca*5+Math.sin(S.t*0.7+i)*3;p.tv=h.v+sd*sa*5+Math.cos(S.t*0.5+i)*3;}
    const du=p.tu-p.u,dv=p.tv-p.v,d=Math.hypot(du,dv);if(d>0.2){const k=Math.min(d,4*dt)/d;p.u+=du*k;p.v+=dv*k;}place(p,F,p.u,p.v,faceTo(F,h.u-p.u,h.v-p.v));});
  const w=F.w(b.u,b.v);S.ball.mesh.position.set(w[0],(F.surface?F.surface(b.u,b.v):F.y0)+(F.playingSurface??.12)+b.y,w[1]);S.ball.mesh.rotation.y+=dt*4;}

/* ───────── 농구 슛 미니게임 ───────── */
const MG={on:false,shots:0,made:0,streak:0,life:0};try{const s=JSON.parse(localStorage.getItem("gwanak-sports-v1")||"{}");MG.life=s.life||0;MG.best=s.best||0;}catch(e){MG.best=0;}
const save=()=>{try{localStorage.setItem("gwanak-sports-v1",JSON.stringify({life:MG.life,best:MG.best}));}catch(e){}};
let HUD=null;function hud(){if(HUD)return HUD;const d=document.createElement("div");d.id="sports-mg";d.style.cssText="position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:60;background:rgba(18,22,30,.86);color:#fff;border-radius:14px;padding:10px 14px;font:600 14px/1.4 'IBM Plex Sans KR',sans-serif;min-width:260px;text-align:center;display:none;box-shadow:0 6px 20px rgba(0,0,0,.35)";
  d.innerHTML=`<div id="smg-t">🏀 슛 연습</div><div style="position:relative;height:16px;margin:8px 0;background:#3a4150;border-radius:8px;overflow:hidden"><div id="smg-z" style="position:absolute;top:0;bottom:0;background:#3fbf6a"></div><div id="smg-m" style="position:absolute;top:-2px;bottom:-2px;width:4px;background:#ffd54a;border-radius:2px"></div></div><div id="smg-s" style="font-weight:500;font-size:13px;opacity:.9"></div><div style="margin-top:6px;display:flex;gap:8px;justify-content:center"><button id="smg-b" style="font:700 15px sans-serif;padding:6px 18px;border-radius:10px;border:0;background:#f0b33a;color:#222">슛! (E, 스페이스)</button><button id="smg-x" style="font:500 13px sans-serif;padding:6px 10px;border-radius:10px;border:0;background:#596273;color:#fff">그만 (Esc)</button></div>`;
  document.body.appendChild(d);d.querySelector("#smg-b").onclick=e=>{e.stopPropagation();shoot();};d.querySelector("#smg-x").onclick=e=>{e.stopPropagation();endMG();};HUD=d;return d;}
function nearHoop(r=8){const p=G.P;if(!p||p.inside||p.riding)return null;let best=null,bd=r;for(const h of API.hoops){const d=Math.hypot(h.x-p.x,h.z-p.z);if(d<bd){bd=d;best=h;}}return best?{h:best,d:bd}:null;}
function startMG(){const n=nearHoop();if(!n)return false;ensureLoader();MG.on=true;MG.h=n.h;MG.x0=G.P.x;MG.z0=G.P.z;MG.ph=0;MG.shots=0;MG.made=0;MG.streak=0;MG.lock=0;
  const d=hud();d.style.display="block";setZone();d.querySelector("#smg-s").textContent=`거리 ${n.d.toFixed(1)}m, 노란 막대가 초록 칸에 올 때 쏘세요`;return true;}
function setZone(){const p=G.P,h=MG.h;const dist=Math.hypot(h.x-p.x,h.z-p.z);MG.dist=dist;MG.zc=0.62;MG.zw=clamp(0.15-dist*0.011,0.05,0.14);const z=HUD.querySelector("#smg-z");z.style.left=((MG.zc-MG.zw)*100)+"%";z.style.width=(MG.zw*200)+"%";MG.spd=0.9+dist*0.08;}
function endMG(){if(!MG.on)return;MG.on=false;if(HUD)HUD.style.display="none";if(MG.shots)G.toast(`슛 연습 끝: ${MG.made}/${MG.shots} 성공`+(MG.best?`, 최고 연속 ${MG.best}`:""));}
let shotBall=null;
function shoot(){if(!MG.on||MG.lock>0)return;const m=(Math.sin(MG.ph)+1)/2;const off=Math.abs(m-MG.zc);setZone();const p=G.P,h=MG.h;
  const made=off<MG.zw||(off<MG.zw*1.6&&Math.random()<0.4);MG.shots++;MG.lock=1.3;
  if(!shotBall){shotBall=mkBall(true);shotBall.busy=true;}shotBall.mesh.visible=true;const fy=h.site.ground(p.x,p.z)+2.1;const miss=made?0:(m<MG.zc?-0.6:0.5);
  MG.arc={t:0,dur:0.9,from:[p.x,fy,p.z],to:[h.x+(made?0:miss*h.fx),h.y+(made?0.02:0.12),h.z+(made?0:miss*h.fz)],hh:1.6+MG.dist*0.08,made,next:null};
  const s=HUD.querySelector("#smg-s");
  setTimeout(()=>{if(made){MG.made++;MG.streak++;MG.life++;if(MG.streak>MG.best)MG.best=MG.streak;save();let xp=2;if(MG.dist>6.5)xp=3;if(MG.streak%3===0)xp+=2;
      let got=null;try{if(window.Balance&&Balance.grant)got=Balance.grant("prop","hoop",{xp,why:"농구장 슛"});else if(window.RPG&&RPG._&&RPG._.xp){const k="gwanak-sports-day",dd=G.dayIdx?G.dayIdx():0;const o=JSON.parse(localStorage.getItem(k)||"{}");if(o.d!==dd){o.d=dd;o.n=0;}if(o.n<30){RPG._.xp(xp,"농구장 슛");o.n+=xp;got={xp};}localStorage.setItem(k,JSON.stringify(o));}}catch(e){}
      s.textContent=(MG.streak>=3?`🔥 ${MG.streak}연속! `:"")+(MG.dist>6.75?"3점 슛 성공! ":"클린슛! ")+(got&&got.xp?`경험치 +${got.xp}`:"(오늘 보상은 다 받았어요)");
      if(MG.life===10)title("관악 농구장 붙박이");if(MG.streak===5)title("5연속 슈터");}
    else{MG.streak=0;s.textContent=["림 맞고 튕겼다","에어볼… 아무도 못 봤겠지","백보드만 맞았다"][Math.floor(Math.random()*3)];}},900);}
function title(t){try{const stv=window.RPGX&&RPGX._story;if(stv&&stv.S){if(!stv.S.titles.includes(t))stv.S.titles.push(t);stv.S.title=t;}}catch(e){}G.toast("칭호 획득: "+t);}
function mgTick(dt){if(!MG.on)return;MG.ph+=dt*MG.spd*3.2;MG.lock=Math.max(0,MG.lock-dt);const m=(Math.sin(MG.ph)+1)/2;HUD.querySelector("#smg-m").style.left=`calc(${m*100}% - 2px)`;
  if(Math.hypot(G.P.x-MG.x0,G.P.z-MG.z0)>4||G.P.inside||G.P.riding)endMG();
  const a=MG.arc;if(a&&shotBall){a.t+=dt/a.dur;const t=Math.min(1,a.t);if(!a.next){shotBall.mesh.position.set(a.from[0]+(a.to[0]-a.from[0])*t,a.from[1]+(a.to[1]-a.from[1])*t+4*a.hh*t*(1-t),a.from[2]+(a.to[2]-a.from[2])*t);
      if(a.t>=1){const gy=MG.h.site.ground(a.to[0],a.to[2])+0.13;a.next=1;a.t=0;a.dur=a.made?0.5:0.8;a.from=a.to.slice();a.to=[a.to[0]+(a.made?0:(Math.random()-.5)*3),gy,a.to[2]+(a.made?0:(Math.random()-.5)*3)];a.hh=a.made?0:0.8;}}
    else{shotBall.mesh.position.set(a.from[0]+(a.to[0]-a.from[0])*t,a.from[1]+(a.to[1]-a.from[1])*t+4*a.hh*t*(1-t),a.from[2]+(a.to[2]-a.from[2])*t);if(a.t>=1)MG.arc=null;}
    shotBall.mesh.rotation.x+=dt*6;}}
addEventListener("keydown",e=>{if(!MG.on)return;const k=e.key;if(k==="e"||k==="E"||k===" "||k==="ㄷ"){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)shoot();}else if(k==="Escape"){e.stopImmediatePropagation();endMG();}},true);
API.startShoot=startMG;API.endShoot=endMG;API.mg=MG;
(function wire(){const WX=window.RPGX;if(!WX){setTimeout(wire,300);return;}const bi=WX.interact,bh=WX.hint;
  WX.interact=(...a)=>{if(MG.on){shoot();return true;}if(nearHoop()&&startMG())return true;return bi?bi(...a):undefined;};
  WX.hint=(h,...a)=>{if(!MG.on&&nearHoop())return `<kbd>E</kbd> 농구 골대에서 슛 연습`;return bh?bh(h,...a):undefined;};})();

/* ───────── 거리별 숨김 + 하루 일정 ───────── */
let WXrain=false;addEventListener("gwanak:weather",e=>{WXrain=!!(e.detail&&e.detail.rain);});
let lodT=0,last=performance.now(),simCheck=0;
function lod(){for(const update of pergolaLods)update();const c=G.camera.position,P=G.P||{x:c.x,z:c.z};const inside=!!(G.P&&G.P.inside);let near=null,nd=1e9;
  for(const st of SITES){const dc=Math.hypot(c.x-st.c[0],c.z-st.c[1]),dp=Math.hypot(P.x-st.c[0],P.z-st.c[1]);const d=Math.min(dc,dp)-st.ext;
    st.g.visible=d<st.vis;st.det.visible=d<200;if(d<220)loadNet();if(st.label)st.label.visible=!inside&&dp<st.ext+25;if(dp-st.ext<nd){nd=dp-st.ext;near=st;}}
  return {near,nd};}
function tick(now){if(document.hidden){last=now;requestAnimationFrame(tick);return;}
  const dt=Math.min(0.1,(now-last)/1000);last=now;
  try{lodT-=dt;if(lodT<=0){lodT=0.3;const {near,nd}=lod();const h=G.hourOf?G.hourOf():12;const night=h>=18.5||h<6;const lightsOn=night&&h>=18.5&&h<22.5;
      GLOW.color.set(lightsOn?"#fff6d8":"#cfd3d6");if(lightsOn&&near&&near.lit&&nd<160)poolOn(near);else pool.visible=false;POOLMAT.opacity=lightsOn?0.16:0;
      simCheck-=0.3;if(simCheck<=0){simCheck=2;const season=document.body.dataset.season||"";const playing=!WXrain&&h>=7&&h<(season==="winter"?18:21.5)&&(!night||lightsOn);const G2=G.speed;
        const want=playing&&near&&near.play.length&&nd<130&&!(G.P&&G.P.inside)?near:null;if(!want){simStop();}else if(!SIM||SIM.st!==want){simStart(want,want.play[Math.floor(rnd()*want.play.length)]);}}}
    if(SIM&&G.speed!==0)simTick(dt);mgTick(dt);
  }catch(e){if(!tick.w){tick.w=1;console.warn("SPORTS tick",e);}}
  requestAnimationFrame(tick);}
lod();requestAnimationFrame(tick);

API.list=()=>SITES.map(s=>({id:s.id,name:s.name,kind:s.pads[0]?s.pads[0].kind:"gym",x:Math.round(s.c[0]),z:Math.round(s.c[1])}));
API.stats={sites:SITES.length,pads:PADS.length,hoops:API.hoops.length,flat:FLAT,stands:!!(SITES[0]&&SITES[0].stands),gym:!!SITES.find(s=>s.gym),culledForeign:culled,
  tris:SITES.reduce((a,s)=>{let n=0;s.g.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes.position)n+=o.geometry.attributes.position.count/3;});return a+n;},0)|0,
  meshes:SITES.reduce((a,s)=>{let n=0;s.g.traverse(o=>{if(o.isMesh)n++;});return a+n;},0)};
API._dbg={SITES,gH,simStart,simStop,get SIM(){return SIM;},PADS};
return true;
}
})();
