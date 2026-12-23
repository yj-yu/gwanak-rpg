/* gfx-beauty.js — 관악 캠퍼스 시네마틱 자연·분위기 그래픽 향상 모듈 (window.GfxBeauty)
   idle-mods.js 로 첫 화면 렌더 뒤 비동기 로드 → 초기 로딩 속도 영향 0ms.
   드로우콜 총 +4 이내, 외부 네트워크 요청 0, 100% GPU 셰이더 애니메이션:
   1) 계절 부유 입자(InstancedMesh 1): 봄 벚꽃잎, 여름 햇살 먼지·밤 반딧불이, 가을 은행·단풍잎, 겨울 눈송이
   2) 캠퍼스 명소 3D 화단·야생화 군락(InstancedMesh 2): 총장잔디·아크로·자하연·버들골·중도계단·정문 광장 둘레
      곡선 잎사귀 다발 + 계절별 꽃송이(봄 튤립/벚꽃, 여름 수국, 가을 코스모스), 도로·건물 회피
   3) 황혼·야간 가로등 따뜻한 빛무리(InstancedMesh 1): 해 질 녘부터 밤까지 부드러운 웜 골드 글로우
   4) 아침·노을 햇살 빛줄기(God-ray 리본 1): 해 고도 6~38° 맑은 날 카메라 주변 은은한 사선 빛줄기
   끄기: ?beauty=0 또는 ?gfx=0. API: window.GfxBeauty = { ready, off, stats(), setEnabled(b) } */
(function(){
"use strict";
const T=window.THREE;
if(!T||window.GfxBeauty)return;
const QS=new URLSearchParams(location.search);
const OFF=QS.get("beauty")==="0"||/^(0|off)$/i.test(QS.get("gfx")||"");
const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const ST={petals:0,flowers:0,halos:0,rays:0,draws:0,season:"spring",ms:0};
const API=window.GfxBeauty={off:OFF,ready:false,enabled:!OFF,stats:()=>({...ST,ready:API.ready,enabled:API.enabled}),setEnabled(b){API.enabled=!!b;if(root)root.visible=API.enabled;}};
if(OFF)return;

let root=null;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function seasonNow(){const s=document.body?.dataset?.season;if(s)return s;try{if(window.ASSETS?.season?.cur)return ASSETS.season.cur;}catch(_){}return "spring";}
function radialGlowTex(inner,mid,outer){
  const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");
  const gr=g.createRadialGradient(64,64,2,64,64,62);
  gr.addColorStop(0,inner);gr.addColorStop(0.35,mid);gr.addColorStop(1,outer);
  g.fillStyle=gr;g.fillRect(0,0,128,128);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function rayTex(){
  const c=document.createElement("canvas");c.width=128;c.height=256;const g=c.getContext("2d");
  const gx=g.createLinearGradient(0,0,128,0);
  gx.addColorStop(0,"rgba(255,244,210,0)");gx.addColorStop(0.5,"rgba(255,244,210,0.42)");gx.addColorStop(1,"rgba(255,244,210,0)");
  g.fillStyle=gx;g.fillRect(0,0,128,256);
  g.globalCompositeOperation="destination-in";
  const gy=g.createLinearGradient(0,0,0,256);
  gy.addColorStop(0,"rgba(255,255,255,0)");gy.addColorStop(0.28,"rgba(255,255,255,1)");gy.addColorStop(0.75,"rgba(255,255,255,0.6)");gy.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle=gy;g.fillRect(0,0,128,256);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}

/* 1) 계절별 부유 꽃잎·낙엽·반딧불이·눈송이 (100% GPU 정점 셰이더, CPU 부하 0) */
function makeDrifters(count){
  const g=new T.PlaneGeometry(0.05,0.036,2,1);
  // 살짝 휘어진 꽃잎/나뭇잎 모양
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,Math.abs(x)*0.3);}
  const seeds=new Float32Array(count*4);
  let s=20261207;const rnd=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};
  for(let i=0;i<count;i++){seeds[i*4]=rnd();seeds[i*4+1]=rnd();seeds[i*4+2]=rnd();seeds[i*4+3]=rnd();}
  const ig=new T.InstancedBufferGeometry();
  ig.index=g.index;ig.attributes.position=g.attributes.position;ig.attributes.uv=g.attributes.uv;
  ig.setAttribute("aSeed",new T.InstancedBufferAttribute(seeds,4));
  ig.instanceCount=count;
  const u={uTime:{value:0},uCenter:{value:new T.Vector3()},uColA:{value:new T.Color("#ffd4e5")},uColB:{value:new T.Color("#fff0f6")},uAlpha:{value:0.85},uScale:{value:1.0},uFall:{value:1.0}};
  const mat=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      attribute vec4 aSeed;
      uniform float uTime,uScale,uFall;
      uniform vec3 uCenter;
      varying vec2 vUv;varying float vSeed;varying float vFade;
      void main(){
        vUv=uv;vSeed=aSeed.w;
        float span=46.0,hSpan=18.0;
        float t=uTime*(0.45+aSeed.y*0.55);
        vec3 off=vec3(
          mod(aSeed.x*span+t*1.65+sin(t*0.9+aSeed.z*6.28)*2.4-uCenter.x,span)-span*0.5,
          mod(aSeed.y*hSpan-t*uFall*1.35-uCenter.y,hSpan)-2.5,
          mod(aSeed.z*span+t*0.85+cos(t*0.8+aSeed.x*6.28)*2.1-uCenter.z,span)-span*0.5
        );
        vec3 wp=uCenter+off;
        // 3D 텀블링 회전
        float a1=uTime*(1.4+aSeed.x*2.0)+aSeed.z*6.28;
        float a2=uTime*(1.1+aSeed.y*1.8)+aSeed.x*6.28;
        float c1=cos(a1),s1=sin(a1),c2=cos(a2),s2=sin(a2);
        vec3 lp=position*uScale*(0.72+aSeed.w*0.65);
        lp=vec3(lp.x*c1-lp.z*s1,lp.y,lp.x*s1+lp.z*c1);
        lp=vec3(lp.x,lp.y*c2-lp.z*s2,lp.y*s2+lp.z*c2);
        vec4 mv=viewMatrix*vec4(wp+lp,1.0);
        float dist=length(off.xz);
        vFade=smoothstep(span*0.48,span*0.26,dist)*smoothstep(-2.4,0.6,off.y)*smoothstep(hSpan-2.6,hSpan-6.0,off.y)*smoothstep(1.5,4.0,-mv.z);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform vec3 uColA,uColB;uniform float uAlpha;
      varying vec2 vUv;varying float vSeed;varying float vFade;
      void main(){
        vec2 q=(vUv-0.5)*2.0;
        float d=dot(q,q);
        if(d>1.0)discard;
        float soft=smoothstep(1.0,0.22,d);
        vec3 col=mix(uColA,uColB,vSeed);
        gl_FragColor=vec4(col,soft*uAlpha*vFade);
      }`
  });
  const m=new T.Mesh(ig,mat);m.frustumCulled=false;m.renderOrder=4;m.name="gfx-beauty-drifters";
  return {mesh:m,u};
}

/* 2) 캠퍼스 명소 3D 화단·야생화 군락 (잎사귀 1 + 꽃송이 1 = 총 2 드로우콜) */
function makeFlowerbeds(G){
  const anchors=[
    {x:-40,z:152,r:26,n:24},{x:38,z:268,r:24,n:20},{x:49,z:353,r:20,n:18},
    {x:160,z:305,r:26,n:24},{x:-90,z:310,r:24,n:20},{x:-224,z:-460,r:24,n:18},
    {x:32,z:334,r:18,n:16}
  ];
  const R=window.Roads;
  const okSpot=(x,z)=>{
    if(G.buildingAt&&G.buildingAt(x,z,1.4))return false;
    if(R&&R.ready&&((R.isRoad&&R.isRoad(x,z))||(R.isCrosswalk&&R.isCrosswalk(x,z))||(R.isSidewalk&&R.isSidewalk(x,z))))return false;
    return true;
  };
  let sd=9137;const rnd=()=>{sd=(sd*16807)%2147483647;return (sd-1)/2147483646;};
  const spots=[];
  const maxSpots=MOBILE?90:210;
  for(const a of anchors){
    const target=MOBILE?Math.ceil(a.n*0.45):a.n;
    for(let tries=0,got=0;tries<target*6&&got<target&&spots.length<maxSpots;tries++){
      const ang=rnd()*6.283,rad=(0.3+rnd()*0.7)*a.r;
      const x=a.x+Math.cos(ang)*rad,z=a.z+Math.sin(ang)*rad;
      if(!okSpot(x,z))continue;
      const y=G.standingHeight?G.standingHeight(x,z):G.hAt(x,z);
      if(!Number.isFinite(y))continue;
      // 같은 시드로 심은 다른 장소의 꽃은 옮기지 않는다. 줄기와 꽃잎을 한 묶음으로 거른다.
      const spot={x,y,z,ry:rnd()*6.283,s:0.78+rnd()*0.55,pick:rnd()};got++;
      if(window.GatePlaza?.onPaving?.(x,z,.35)||window.Landmarks?.blocksFlowerbed?.(x,z,.35)||
         window.LibStair?.inStair?.(x,z)||window.CentralLib?.walkTop?.(x,z)!=null)continue;
      spots.push(spot);
    }
  }
  if(!spots.length)return null;
  // 잎 다발 지오메트리 (교차 곡선 잎 5장)
  const lp=[],ln=[],lc=[];
  for(let k=0;k<5;k++){
    const a=k/5*Math.PI*2+0.2,ca=Math.cos(a),sa=Math.sin(a);
    const w=0.09,h=0.38+(k%2)*0.08,lean=0.14;
    const bx=-sa*w,bz=ca*w;
    const v0=[bx,0,bz],v1=[-bx,0,-bz],v2=[ca*lean,h,sa*lean];
    const tris=[v0,v1,v2,v1,v0,v2];
    for(let i=0;i<tris.length;i++){
      const v=tris[i];lp.push(v[0],v[1],v[2]);ln.push(ca*0.4,0.88,sa*0.4);
      const top=i%3===2;lc.push(top?0.36:0.18,top?0.64:0.38,top?0.24:0.14);
    }
  }
  const leafGeo=new T.BufferGeometry();
  leafGeo.setAttribute("position",new T.Float32BufferAttribute(lp,3));
  leafGeo.setAttribute("normal",new T.Float32BufferAttribute(ln,3));
  leafGeo.setAttribute("color",new T.Float32BufferAttribute(lc,3));
  const leafMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const leafMesh=new T.InstancedMesh(leafGeo,leafMat,spots.length);leafMesh.name="gfx-beauty-tufts";

  // 꽃송이 지오메트리 (3송이 작은 꽃 클러스터)
  const fGeo=new T.SphereGeometry(0.085,7,5);
  const fMat=new T.MeshLambertMaterial({color:0xffffff});
  const fCount=spots.length*3;
  const flowerMesh=new T.InstancedMesh(fGeo,fMat,fCount);flowerMesh.name="gfx-beauty-flowers";
  const o=new T.Object3D(),col=new T.Color();
  const palettes={
    spring:["#ff9eb8","#ffd166","#ffffff","#f48fb1","#ffe082"],
    summer:["#7bb2ff","#a78bfa","#ffffff","#f472b6","#fde047"],
    autumn:["#f59e0b","#fb7185","#fef3c7","#e879f9","#fdba74"],
    winter:["#dbeafe","#e2e8f0","#f8fafc","#cbd5e1","#e0f2fe"]
  };
  const pal=palettes[seasonNow()]||palettes.spring;
  spots.forEach((sp,i)=>{
    o.position.set(sp.x,sp.y-0.02,sp.z);o.rotation.set(0,sp.ry,0);o.scale.setScalar(sp.s);o.updateMatrix();
    leafMesh.setMatrixAt(i,o.matrix);
    for(let k=0;k<3;k++){
      const a=sp.ry+k*2.1,r=0.11*sp.s;
      o.position.set(sp.x+Math.cos(a)*r,sp.y+(0.28+k*0.04)*sp.s,sp.z+Math.sin(a)*r);
      o.scale.set(sp.s*(0.85+k*0.1),sp.s*0.68,sp.s*(0.85+k*0.1));o.updateMatrix();
      flowerMesh.setMatrixAt(i*3+k,o.matrix);
      flowerMesh.setColorAt(i*3+k,col.set(pal[Math.floor((sp.pick*17+k)%pal.length)]));
    }
  });
  leafMesh.instanceMatrix.needsUpdate=true;flowerMesh.instanceMatrix.needsUpdate=true;
  if(flowerMesh.instanceColor)flowerMesh.instanceColor.needsUpdate=true;
  leafMesh.computeBoundingSphere();flowerMesh.computeBoundingSphere();
  leafMesh.matrixAutoUpdate=false;leafMesh.updateMatrix();
  flowerMesh.matrixAutoUpdate=false;flowerMesh.updateMatrix();
  ST.flowers=spots.length;
  return {leafMesh,flowerMesh,spots,palettes};
}

/* 3) 황혼·야간 가로등 웜 골드 글로우(InstancedMesh 1, GPU 버텍스 빌보드) */
function makeLampHalos(G){
  const pts=[];
  const seen=new Set();
  const addPt=(x,y,z)=>{const k=Math.round(x/4)+","+Math.round(z/4);if(seen.has(k))return;seen.add(k);pts.push([x,y,z]);};
  // 아크로, 원형광장, 정문, 자하연, 버들골, 주요 가로등 대표 지점
  for(const [x,z] of [[30,240],[60,226],[86,252],[45,292],[10,300],[20,270],[49,340],[62,354],[37,354],[49,367],
    [-228,-468],[-215,-452],[-240,-450],[158,295],[172,312],[148,320],[-86,300],[-98,318],[-42,150],[-28,130],[8,162]]){
    const y=(G.standingHeight?G.standingHeight(x,z):G.hAt(x,z))+4.6;
    if(Number.isFinite(y))addPt(x,y,z);
  }
  if(!pts.length)return null;
  const g=new T.PlaneGeometry(3.6,3.6);
  const mat=new T.MeshBasicMaterial({map:radialGlowTex("rgba(255,232,175,0.92)","rgba(255,186,96,0.34)","rgba(255,160,60,0)"),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0});
  mat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <project_vertex>",`vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
mvPosition.xy += transformed.xy;
gl_Position = projectionMatrix * mvPosition;`);};
  mat.customProgramCacheKey=()=>"gbHaloBB";
  const m=new T.InstancedMesh(g,mat,pts.length);m.name="gfx-beauty-lamp-halos";
  const o=new T.Object3D();
  pts.forEach((p,i)=>{o.position.set(p[0],p[1],p[2]);o.updateMatrix();m.setMatrixAt(i,o.matrix);});
  m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();m.matrixAutoUpdate=false;m.updateMatrix();
  ST.halos=pts.length;
  return {mesh:m,mat,pts};
}

/* 4) 아침·노을 사선 햇살 빛줄기(God-ray 리본 1 드로우콜 병합 메시) */
function makeSunbeams(){
  const mat=new T.MeshBasicMaterial({map:rayTex(),color:0xffe9be,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
  const base=new T.PlaneGeometry(7.5,28),bp=base.attributes.position.array,bu=base.attributes.uv.array,bi=base.index.array;
  const offsets=[[-14,12,-10],[-4,14,-16],[9,13,-12],[18,11,-6],[-10,13,8],[12,14,10]];
  const N=offsets.length,vc=bp.length/3,pos=new Float32Array(N*bp.length),uv=new Float32Array(N*bu.length),idx=[];
  for(let k=0;k<N;k++){const [ox,oy,oz]=offsets[k],po=k*bp.length,uo=k*bu.length,vo=k*vc;
    for(let i=0;i<bp.length;i+=3){pos[po+i]=bp[i]+ox;pos[po+i+1]=bp[i+1]+oy;pos[po+i+2]=bp[i+2]+oz;}
    uv.set(bu,uo);for(let i=0;i<bi.length;i++)idx.push(bi[i]+vo);}
  base.dispose();
  const mg=new T.BufferGeometry();mg.setAttribute("position",new T.BufferAttribute(pos,3));mg.setAttribute("uv",new T.BufferAttribute(uv,2));mg.setIndex(idx);mg.computeBoundingSphere();
  const grp=new T.Mesh(mg,mat);grp.name="gfx-beauty-sunbeams";grp.frustumCulled=false;
  ST.rays=N;
  return {grp,mat};
}

function boot(G){
  const t0=performance.now();
  const tier=(window.GFX&&GFX.tier)||(MOBILE?"low":"mid");
  if(tier==="ultralow"){API.ready=true;return;}
  root=new T.Group();root.name="gfx-beauty";root.userData.__pfDone=1;G.scene.add(root);

  // 드물게: 46m 사방에 데스크톱 36장, 휴대폰 16장(2026-12-24, 먼지 얼룩처럼 보이던 것)
  const drifters=makeDrifters(MOBILE?16:36);
  root.add(drifters.mesh);ST.petals=MOBILE?16:36;

  // 지도 모듈보다 이 파일이 먼저 준비되어도 광장 경계가 정해진 뒤 한 번만 심는다.
  function plant(){
    const beds=makeFlowerbeds(G);
    if(beds){root.add(beds.leafMesh,beds.flowerMesh);ST.draws+=2;}
  }

  const halos=makeLampHalos(G);
  if(halos)root.add(halos.mesh);

  const beams=!MOBILE?makeSunbeams():null;
  if(beams)root.add(beams.grp);

  ST.draws=1+(halos?1:0)+(beams?1:0);
  const lm=window.Landmarks;
  if(lm&&!lm.off&&!lm.ready)window.addEventListener("landmarks:ready",plant,{once:true});
  else plant();
  ST.ms=Math.round(performance.now()-t0);

  let lastSeason="",lastT=performance.now();
  function frame(now){
    requestAnimationFrame(frame);
    if(!API.enabled||document.hidden||!root.visible)return;
    const dt=Math.min(0.1,(now-lastT)/1000);lastT=now;
    drifters.u.uTime.value+=dt;
    const cp=G.camera.position,px=G.P?.x??cp.x,pz=G.P?.z??cp.z;
    const py=G.P?.obj?.position?.y??cp.y;
    drifters.u.uCenter.value.set(px,py+4.5,pz);

    const h=G.hourOf?G.hourOf():12;
    const night=h>=19.2||h<5.8?1:h>=17.5?clamp((h-17.5)/1.7,0,1):h<7.2?clamp((7.2-h)/1.4,0,1):0;
    const sea=seasonNow();ST.season=sea;
    if(sea!==lastSeason){
      lastSeason=sea;
      if(sea==="spring"){drifters.u.uColA.value.set("#ffbfd4");drifters.u.uColB.value.set("#fff2f7");drifters.u.uScale.value=1.05;drifters.u.uFall.value=0.9;}
      else if(sea==="autumn"){drifters.u.uColA.value.set("#f5b82e");drifters.u.uColB.value.set("#d9532f");drifters.u.uScale.value=1.25;drifters.u.uFall.value=1.15;}
      else if(sea==="winter"){drifters.u.uColA.value.set("#eef6ff");drifters.u.uColB.value.set("#ffffff");drifters.u.uScale.value=0.72;drifters.u.uFall.value=1.35;}
      else{drifters.u.uColA.value.set("#fff6c4");drifters.u.uColB.value.set("#d9f99d");drifters.u.uScale.value=0.65;drifters.u.uFall.value=0.25;}
    }
    // 여름 밤에는 반딧불이처럼 은은히 반짝임
    if(sea==="summer"&&night>0.3){drifters.u.uColA.value.set("#d9ff66");drifters.u.uColB.value.set("#fff480");drifters.u.uScale.value=1.6;drifters.u.uAlpha.value=0.9*night;}
    else{if(sea==="summer")drifters.u.uScale.value=0.65;drifters.u.uAlpha.value=(sea==="summer"?0.2:0.82)*(1-night*0.75);}

    // 야간 가로등 글로우 (GPU 빌보드: CPU 행렬 업로드 0)
    if(halos){
      halos.mesh.visible=night>0.04;
      if(halos.mesh.visible)halos.mat.opacity=night*0.62;
    }
    // 아침(7~10시)·노을(16.5~18.8시) 햇살 빛줄기
    if(beams){
      const golden=(h>=7&&h<=10.2)?Math.sin((h-7)/3.2*Math.PI):(h>=16.2&&h<=18.9)?Math.sin((h-16.2)/2.7*Math.PI):0;
      const rainOn=!!(G.RAIN&&G.RAIN.visible);
      const op=rainOn?0:golden*0.07*(1-night);
      beams.grp.visible=op>0.005;
      if(beams.grp.visible){
        beams.mat.opacity=op;
        beams.grp.position.set(px,py,pz);
        beams.grp.rotation.set(0.32,G.camera.rotation.y,0.42);
      }
    }
  }
  requestAnimationFrame(frame);
  API.ready=true;
  console.log("[GfxBeauty]",JSON.stringify(ST));
}

(function wait(n){
  const G=window.__g;
  if(G&&G.scene&&G.camera&&G.hAt&&G.P){try{boot(G);}catch(e){console.warn("[GfxBeauty]",e);API.ready=true;}}
  else if(n<600)setTimeout(()=>wait(n+1),150);
})(0);
})();
