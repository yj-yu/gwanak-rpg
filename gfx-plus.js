/* gfx-plus.js — 그래픽 덧효과 (2026-11-30, 그래픽 개선 3차) window.GfxPlus
   사용자: "그래픽 개선도 계속 해줘." (앞서: 실사처럼, 맑은 날 길과 땅 밝게, 산 어둡지 않게, 길 매끈, 뜬 건물 없게)
   render.js 가 하늘, 안개, 해, 그림자, 후처리, 나무 바람, 젖은 길을 맡고, 이 모듈은 그 위에 얹는 것만 한다(render.js 값은 매 프레임 다시 쓰이므로 곱하기만).
   - 계절 빛: 봄 살짝 분홍빛 따뜻함, 여름 초록 반사, 가을 금빛 햇살과 따뜻한 땅 되튐, 겨울 차가운 햇빛과 눈 되튐(눈 쌓이면 그늘이 밝아짐)
     해질녘(해 고도 0~9도) 금빛을 조금 더, 해 뜨기 전 뒤 푸른 시간은 하늘광을 푸르게. 밤은 달이 없어도 길과 건물 윤곽이 읽히게 하늘광 하한
   - 눈 덮임(겨울): 눈이 오면 위를 향한 면(땅, 길, 지붕, 산)에 쌓이고, 그친 뒤 낮에 천천히 녹는다. 겨울 날짜마다 남은 눈이 있는 날도 있다. 셰이더 계산만
   - 물웅덩이(보통, 높음): 비에 젖은 아스팔트와 보도 낮은 곳(세계 좌표 잡음)에 물이 고여 더 어둡고 매끈하게, 하늘을 비춘다
   - 벽 밑 그늘(보통, 높음): 건물 벽이 땅에 가까울수록 어둡게(땅 높이 지도 한 장, 반 정밀 R16F 512칸). 접지 AO 띠(render.js)와 함께 건물이 땅에 앉아 보인다
   - 햇빛 눈부심(보통, 높음): 해 둘레 빛무리 스프라이트(건물, 산이 가리면 가려짐). 높음은 렌즈 고스트 4개(해가 보일 때만, 0.25초마다 광선 검사)
   - 새 떼(모든 단계, 낮음은 작게): 맑은 낮에 가끔 V자나 흩어진 무리가 하늘을 지나간다. 날갯짓은 정점 셰이더, 그리기 호출 1
   성능: 그리기 호출 최대 +3(새, 빛무리, 고스트 4장은 한 메시), 텍스처 캔버스 2장(64, 128px) + 높이 지도 1장. 셰이더 덧붙임은 재질마다 한 번(재질 수 만큼 다시 컴파일,
   이미 그린 재질은 새 프로그램을 준비한 뒤 하나씩 적용), 겨울이 아니면 눈 덮임 셰이더는 붙이지 않는다.
   설정 > 화면 > 추가 효과(켬/끔, localStorage gwanak.gfxplus.v1), ?gfxplus=0 끔, ?gfx=0 이면 같이 꺼짐.
   API: window.GfxPlus = { on, set(bool), stats(), snow(v?), birds(), tierFx() } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const LS="gwanak.gfxplus.v1";
const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;
const API=window.GfxPlus={on:true,ready:false,off:QS.get("gfxplus")==="0"||/^(0|off)$/i.test(QS.get("gfx")||""),stats:()=>({off:true})};
if(API.off)return;
try{const s=JSON.parse(localStorage.getItem(LS)||"{}");if(s&&s.on===false)API.on=false;}catch(e){}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
let G=null,R=null,SUN=null,HEMI=null;
const ST={patched:0,birds:0,flocks:0,glare:0,ghost:0,snow:0,wet:0,errors:0,hm:false};
const tierNow=()=>(window.GFX&&GFX.tier)||(MOBILE?"low":"mid");
const FX=()=>{const t=tierNow();if(t==="ultralow")return {ao:false,pud:false,glare:false,ghost:false,birds:0};return {ao:t!=="low",pud:t!=="low",glare:t!=="low",ghost:t==="high",birds:t==="low"?1:2};};
API.tierFx=FX;
function season(){const s=document.body&&document.body.dataset.season;if(s)return s;try{if(window.ASSETS&&ASSETS.season&&ASSETS.season.cur)return ASSETS.season.cur;}catch(e){}return "spring";}

/* ───────── 공유 uniform ───────── */
// gpA: x 눈 덮임(0~1), y 물웅덩이(젖음 0~1), z 벽 밑 그늘 세기(0이면 끔), w 시간
// gpB: 높이 지도 범위 (x0, z0, 1/w, 1/h)
// gpSkyT/gpSkyH: 하늘 천정/지평선 색, gpSun: xyz 해 방향, w 낮 계수(0~1)
const U={gpA:{value:new T.Vector4(0,0,0,0)},gpB:{value:new T.Vector4(0,0,1,1)},gpHM:{value:null},
  gpSkyT:{value:new T.Color("#3a78c8")},gpSkyH:{value:new T.Color("#b4cce6")},gpSun:{value:new T.Vector4(0.4,0.8,0.4,1)}};
const NOISE=`float gpH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gpN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(gpH(i),gpH(i+vec2(1,0)),f.x),mix(gpH(i+vec2(0,1)),gpH(i+vec2(1,1)),f.x),f.y);}`;
// 재질 종류: 1 땅(눈), 2 길(눈 조금 + 웅덩이 + 아스팔트 미세 질감/프레넬), 3 건물(눈 지붕 + 벽 밑 그늘 + 창문 하늘 반사), 4 수목/관목(잎 덩어리 질감 + 투과광 + 아래 그늘)
function canPatch(m){return m&&!m.userData.sharedProp&&!m.userData.gpKind&&!m.transparent&&
  (m.isMeshLambertMaterial||m.isMeshStandardMaterial||m.isMeshPhongMaterial||m.isMeshToonMaterial);}
function installEffect(m,kind){
  m.userData.gpKind=kind;const prev=m.onBeforeCompile,base=T.Material.prototype.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){if(prev&&prev!==base)prev.call(this,sh,r);
    sh.uniforms.gpA=U.gpA;sh.uniforms.gpB=U.gpB;sh.uniforms.gpSkyT=U.gpSkyT;sh.uniforms.gpSkyH=U.gpSkyH;sh.uniforms.gpSun=U.gpSun;
    if(kind===3&&U.gpHM.value)sh.uniforms.gpHM=U.gpHM;
    const ao=kind===3&&!!U.gpHM.value;
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vGpW;\nvarying vec3 vGpN;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\n{vec4 gpWP=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\ngpWP=instanceMatrix*gpWP;\n#endif\ngpWP=modelMatrix*gpWP;vGpW=gpWP.xyz;\nvec3 gpNo=objectNormal;\n#ifdef USE_INSTANCING\ngpNo=mat3(instanceMatrix)*gpNo;\n#endif\nvGpN=normalize(mat3(modelMatrix)*gpNo);}");
    let fs=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform vec4 gpA;\nuniform vec4 gpB;\nuniform vec3 gpSkyT;\nuniform vec3 gpSkyH;\nuniform vec4 gpSun;\n"+(ao?"uniform sampler2D gpHM;\n":"")+"varying vec3 vGpW;\nvarying vec3 vGpN;\n"+NOISE);
    let body="float gpPud=0.0;\nfloat gpUp=vGpN.y;\n";
    if(ao)body+="if(gpA.z>0.0){float gpG=texture2D(gpHM,(vGpW.xz-gpB.xy)*gpB.zw).r;float gpHt=vGpW.y-gpG;float gpAo=mix(0.62,1.0,smoothstep(-0.2,2.8,gpHt));gpAo=mix(1.0,gpAo,gpA.z*step(abs(gpUp),0.6));diffuseColor.rgb*=gpAo;}\n";
    if(kind===2)body+=`
      float gpW1=gpN(vGpW.xz*0.18),gpW2=gpN(vGpW.xz*0.95+4.1);
      diffuseColor.rgb*=0.94+0.12*(gpW1*0.65+gpW2*0.35);
      if(gpA.y>0.01){
        float basin=gpN(vGpW.xz*0.42)*0.6+gpN(vGpW.xz*1.3+7.3)*0.3+gpN(vGpW.xz*4.1)*0.1;
        gpPud=smoothstep(0.66-0.06*gpA.y,0.74-0.04*gpA.y,basin)*gpA.y;
        diffuseColor.rgb*=1.0-0.3*gpPud;
      }
    `;
    if(kind===4)body+="{float gpF1=gpN(vGpW.xz*2.1+vec2(vGpW.y*1.4,vGpW.y*0.8));float gpF2=gpN(vGpW.xz*5.8+vec2(-vGpW.y*3.2,vGpW.y*2.7));float gpLf=gpF1*0.58+gpF2*0.42;float gpRel=clamp((dFdx(gpLf)+dFdy(gpLf))*2.1,-0.14,0.14);float gpUpAo=mix(0.58,1.12,smoothstep(-0.45,0.82,gpUp));float gpSss=pow(clamp(dot(normalize(vGpN),gpSun.xyz)*0.5+0.5,0.0,1.0),1.6)*gpSun.w;float gpRim=pow(clamp(1.0-abs(gpUp),0.0,1.0),2.0)*smoothstep(-0.15,0.65,gpUp);vec3 gpTint=mix(vec3(0.90,0.95,1.03),vec3(1.10,1.06,0.88),smoothstep(0.28,0.84,gpLf)*smoothstep(-0.1,0.7,gpUp));diffuseColor.rgb*=gpTint*gpUpAo*(0.78+0.38*gpLf+gpRel)+vec3(0.11,0.11,0.05)*(gpRim*0.7+gpSss*0.45)*gpLf;}\n";
    body+="if(gpA.x>0.003){float gpU=smoothstep(0.5,0.92,gpUp);float gpS=gpN(vGpW.xz*0.23)*0.55+gpN(vGpW.xz*1.3+3.1)*0.3+gpN(vGpW.xz*5.1)*0.15;"+
      "float gpK=gpA.x*"+(kind===2?"0.62":kind===4?"0.75":"1.0")+";float gpC=smoothstep(1.05-gpK*1.25,1.2-gpK*1.25,gpU*0.62+gpS*0.5)*gpU;"+
      (kind===2?"gpC*=0.45+0.55*smoothstep(0.2,0.85,gpN(vGpW.xz*0.3)*0.7+gpN(vGpW.xz*2.2)*0.3);":"")+
      "diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.86,0.89,0.94)*(0.94+0.06*gpS),gpC);gpPud*=1.0-gpC;}\n";
    fs=fs.replace("#include <color_fragment>","#include <color_fragment>\n{\n"+body+"}\n");
    // 웅덩이 & 마른 아스팔트 프레넬 하늘 광택
    if(kind===2){fs=fs.replace("#include <color_fragment>\n{\nfloat gpPud=0.0;","float gpPud=0.0;\n#include <color_fragment>\n{\n");
      if(fs.indexOf("#include <roughnessmap_fragment>")>=0)fs=fs.replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,0.12,gpPud);");
      else if(fs.indexOf("#include <envmap_fragment>")>=0)fs=fs.replace("#include <envmap_fragment>",T.ShaderChunk.envmap_fragment.replace(/reflectivity/g,"clamp(reflectivity+gpPud*0.32,0.0,1.0)"));
      // The scanned albedo and normal maps already supply filtered aggregate.
      // Keep only the continuous sky sheen; emissive hash cells tiled into dotted rows.
      if(fs.includes("#include <emissivemap_fragment>"))fs=fs.replace("#include <emissivemap_fragment>",`
        #include <emissivemap_fragment>
        vec3 gpView=normalize(cameraPosition-vGpW);
        float gpFresnel=pow(1.0-clamp(dot(normalize(vGpN),gpView),0.0,1.0),4.0);
        totalEmissiveRadiance+=gpSkyH*gpFresnel*(0.045+0.12*gpPud)*gpSun.w;
      `);
    }
    // 건물 외벽 창문 유리 하늘 반사 + 햇빛 글린트 + 낮 실내 시차 깊이감 + 밤 창문 블라인드/실내 그라데이션(200m 이내)
    if(kind===3&&fs.indexOf("#include <emissivemap_fragment>")>=0){
      fs=fs.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n{float gpWall=1.0-smoothstep(0.32,0.52,abs(vGpN.y));if(gpWall>0.01){vec3 gpN0=normalize(vGpN),gpTo=cameraPosition-vGpW;float gpD2=dot(gpTo,gpTo);if(gpD2<40000.0&&gpSun.w<0.55&&dot(totalEmissiveRadiance,vec3(0.333))>0.04){vec3 gpTgN=normalize(vec3(-gpN0.z,0.0,gpN0.x));float gpRuN=dot(vGpW.xz,gpTgN.xz)/3.2,gpRvN=vGpW.y/3.6;float gpRmN=gpH(floor(vec2(gpRuN,gpRvN)));float gpFy=fract(gpRvN);float gpGrad=0.72+0.38*smoothstep(0.08,0.88,gpFy);float gpFyAA=max(fwidth(gpFy)*0.5,0.004);float gpBlindEdge=smoothstep(0.38-gpFyAA,0.48+gpFyAA,gpFy);float gpSl=mix(1.0,0.86+0.14*cos(gpFy*6.2831853),step(0.55,gpRmN)*gpBlindEdge);totalEmissiveRadiance*=mix(1.0,gpGrad*gpSl,(1.0-smoothstep(18000.0,40000.0,gpD2))*(1.0-gpSun.w*1.6));}float gpLu=dot(diffuseColor.rgb,vec3(0.299,0.587,0.114));float gpGlass=smoothstep(0.42,0.12,gpLu)*(1.0-smoothstep(0.12,0.26,diffuseColor.r-diffuseColor.b))*gpWall;if(gpGlass>0.01){vec3 gpV=gpTo*inversesqrt(max(gpD2,1e-5));vec3 gpR=reflect(-gpV,gpN0);float gpFr=0.05+0.55*pow(1.0-max(dot(gpN0,gpV),0.0),3.4);float gpCld=smoothstep(0.45,0.78,gpN(gpR.xz/(abs(gpR.y)+0.35)*1.6+gpA.w*0.008));vec3 gpSk=mix(gpSkyH*0.76,gpSkyT*1.12,pow(clamp(gpR.y,0.0,1.0),0.55));gpSk=mix(gpSk,gpSk*1.28+vec3(0.08),gpCld*0.35*smoothstep(0.0,0.4,gpR.y));gpSk=mix(gpSkyH*0.42,gpSk,smoothstep(-0.22,0.08,gpR.y));float gpGl=pow(max(dot(gpR,gpSun.xyz),0.0),38.0)*0.55*gpSun.w;vec3 gpInt=vec3(0.0);if(gpD2<40000.0&&gpSun.w>0.05){vec3 gpTg=normalize(vec3(-gpN0.z,0.0,gpN0.x));float gpRu=dot(vGpW.xz,gpTg.xz)/3.2,gpRv=vGpW.y/3.6;float gpRm=gpH(floor(vec2(gpRu,gpRv)));float gpDn=max(dot(gpV,gpN0),0.18);float gpBu=fract(gpRu)+dot(-gpV,gpTg)/gpDn*0.48,gpBv=fract(gpRv)+(-gpV.y)/gpDn*0.48;float gpCeil=smoothstep(0.64,0.92,gpBv)*smoothstep(0.02,0.18,gpBu)*smoothstep(0.98,0.82,gpBu);float gpFy2=fract(gpRv),gpFyAA2=max(fwidth(gpFy2)*0.5,0.004);float gpBlind=step(0.62,gpRm)*smoothstep(0.42-gpFyAA2,0.52+gpFyAA2,gpFy2)*(0.92+0.08*cos(gpFy2*6.2831853));gpInt=mix(vec3(0.04,0.05,0.06),vec3(0.16,0.17,0.18),gpCeil*0.7+gpBlind*0.45)*(1.0-gpFr)*gpSun.w*(1.0-smoothstep(18000.0,40000.0,gpD2));}totalEmissiveRadiance+=((gpSk*gpFr*0.58+vec3(1.0,0.95,0.86)*gpGl*gpFr)*(0.06+0.94*gpSun.w)+gpInt)*gpGlass;}}}\n");}
    sh.fragmentShader=fs;};
  m.onBeforeCompile.gwWraps=prev;// forest.js 등은 이 고리를 따라가 자기 함수가 이미 있는지 본다
  const pk=m.customProgramCacheKey,pkp=T.Material.prototype.customProgramCacheKey;
  m.customProgramCacheKey=function(){return (pk&&pk!==pkp?pk.call(this):(prev&&prev!==base?String(prev):""))+"|gp"+kind+"v5"+(kind===3&&U.gpHM.value?"h":"");};
}
function patch(m,kind){
  if(!canPatch(m))return false;
  installEffect(m,kind);
  m.needsUpdate=true;ST.patched++;return true;}

// The two shared road materials are constructed before their meshes appear on screen.
API.prepareRoadMaterial=function(material){
  if(API.on&&(FX().pud||season()==="winter"||SNOW.v>.01||SNOW.manual>0))patch(material,2);
};

/* ───────── 재질 모으기 (몇십 개씩 나눠서 붙인다) ───────── */
const Q=[];const seen=new WeakMap();
function enqueue(m,kind,mesh){
  if(!canPatch(m)||seen.has(m))return;
  seen.set(m,kind);Q.push({material:m,kind,mesh});}
// Publish the same final facade shader before a nearby mesh is prelinked.
// An effect already claimed by another surface keeps its original kind.
API.prepareFacade=function(materials,mesh){
  if(!G||!API.on||!(U.gpHM.value&&tierNow()!=="low"||season()==="winter"||SNOW.v>.01||SNOW.manual>0))return;
  for(const m of materials){
    if(!canPatch(m)||(seen.has(m)&&seen.get(m)!==3))continue;
    // A previously submitted material may still be drawing its old program.
    if(R.properties.get(m).currentProgram)enqueue(m,3,mesh);
    else if(patch(m,3))seen.set(m,3);
  }
};
// 잎 덩어리인가: 비스듬한 노멀이 절반을 넘는 둥근 꼴이고 심은 색도 초록이어야 한다.
// 예전에는 정점 20~600개인 색칠한 인스턴스를 모두 수관으로 보아 기둥, 난간, 창틀에도 잎 무늬가 씌워졌다
const ROUND=new WeakMap(),cL=new T.Color();
function leafy(o){
  const g=o.geometry,N=g.attributes.normal;if(!N||!o.count)return false;
  let round=ROUND.get(g);
  if(round===undefined){let n=0;for(let i=0;i<N.count;i++){const y=Math.abs(N.getY(i));if(y>.12&&y<.97)n++;}ROUND.set(g,round=n>N.count*.5);}
  if(!round)return false;
  let green=0,k=0;const step=Math.max(1,o.count>>4);
  for(let i=0;i<o.count;i+=step,k++){o.getColorAt(i,cL);cL.multiply(o.material.color);if(cL.g>cL.r*1.05&&cL.g>cL.b*1.1)green++;}
  return green>k*.5;
}
API.isFoliage=leafy;
function collect(winter){const fx=FX();
  // 길: 웅덩이(보통, 높음) 또는 눈(겨울)
  if(fx.pud||winter)G.scene.traverse(o=>{if(o.isMesh&&/^roads-(asphalt|sidewalk)$/.test(o.name)&&o.material&&!Array.isArray(o.material))enqueue(o.material,2,o);});
  // 건물: 벽 밑 그늘 + 창문 유리 반사(보통, 높음) 또는 지붕 눈(겨울)
  if((fx.ao&&U.gpHM.value)||winter)for(const b of G.B||[]){const root=b.mesh;if(!root)continue;root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms)enqueue(m,3,o);});}
  // 사진 없이 색만 칠한 관목 덩어리: 잎 질감과 투과광, 아래쪽 그늘. 재질을 다른 물건과 나눠 쓰면 건드리지 않는다
  if(fx.ao){const use=new Map();
    G.scene.traverse(o=>{const m=o.material;if(!m||Array.isArray(m)||m.map||!m.isMeshLambertMaterial||m.userData.gwTree||m.userData.gpKind)return;
      const c=o.geometry?.attributes?.position?.count||0;
      const leaf=m.userData.gpFoliage||o.isInstancedMesh&&o.instanceColor&&o.parent?.name!=="streetscape"&&!o.userData.gwGrass&&!o.userData.gwImp&&c>=20&&c<=600&&leafy(o);
      if(!leaf)use.set(m,null);else if(use.get(m)!==null)use.set(m,o);});
    for(const [m,o] of use)if(o)enqueue(m,4,o);}
  if(!winter)return;
  // 겨울: 땅, 산, 그 밖의 큰 고정 메시(반지름 8m 넘는 것: 광장, 계단, 데크, 운동장)
  const v=new T.Vector3();G.scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.geometry||!o.material||/^roads-/.test(o.name))return;
    const g=o.geometry;if(!g.attributes||!g.attributes.normal)return;if(!g.boundingSphere)g.computeBoundingSphere();o.getWorldScale(v);const r=g.boundingSphere.radius*Math.max(v.x,v.y,v.z);if(r<8)return;
    const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms)enqueue(m,1,o);});}
let bootAt=0,nextEffectAt=0,pending=null,retiring=null,parallel=false;
const effectBatch=new T.Group();
let compileMesh;
effectBatch.traverse=visit=>visit(compileMesh);
function compileEffect(mesh,material){
  // r160 compile reads object/geometry flags and material. Do not reparent a live
  // mesh, compile its children, or change a material slot that the player sees.
  compileMesh=Object.create(mesh);
  compileMesh.material=material;
  try{R.compile(effectBatch,G.camera,G.scene);}finally{compileMesh=null;}
}
function ownsInScene(mesh,material){
  if(Array.isArray(mesh.material)?!mesh.material.includes(material):mesh.material!==material)return false;
  for(let o=mesh;o;o=o.parent)if(o===G.scene)return true;
  return false;
}
function sourceDisposed(event){
  if(pending?.job.material!==event.target)return;
  seen.delete(event.target);
  releasePending(false);
}
// ANGLE can still be finishing a link after the source mesh is gone. Keep at
// most one cancelled GPU reference and let Three release it after completion.
function finishRetiring(){
  if(!retiring)return true;
  if(!R.getContext().isContextLost()&&!retiring.program.isReady())return false;
  const preview=retiring.preview;
  retiring=null;
  preview.dispose();
  return true;
}
function releasePending(retry){
  if(!pending)return;
  const {job,preview}=pending;
  // If compile threw after acquiring its program, Three still owns the reference.
  const program=pending.program||R.properties.get(preview).programs?.values().next().value;
  pending=null;
  job.material.removeEventListener("dispose",sourceDisposed);
  if(retry&&!job.material.userData.gpKind)Q.push(job);
  if(program&&!R.getContext().isContextLost()&&!program.isReady()){
    // Only EventDispatcher/Material.dispose are needed by Three's release hook.
    // Detach the compile-only view from the source, its textures and callbacks.
    Object.setPrototypeOf(preview,T.Material.prototype);
    delete preview.userData;
    delete preview.onBeforeCompile;
    delete preview.customProgramCacheKey;
    retiring={preview,program};
  }else preview.dispose();
}
function submitEffect(job){
  const {mesh,material,kind}=job;
  if(!ownsInScene(mesh,material)){seen.delete(material);return;}
  if(!parallel||!R.properties.get(material).currentProgram||material.clippingPlanes?.length){
    patch(material,kind);
    return;
  }
  // A compile-only view inherits textures, custom shader callbacks and flags.
  // Keep Three's dispose listeners and our effect metadata off the live material.
  // Material.clone() would drop callbacks and serialize texture-bearing userData.
  const preview=Object.create(material);
  preview._listeners=undefined;
  preview.userData={...material.userData};
  installEffect(preview,kind);
  pending={job,preview,version:material.version,geometry:mesh.geometry,target:R.getRenderTarget(),
    shadow:R.shadowMap.type,envHeight:G.scene.environment?.image?.height,heightMap:U.gpHM.value,
    compileHook:material.onBeforeCompile,sourceKey:material.customProgramCacheKey(),program:null};
  material.addEventListener("dispose",sourceDisposed);
  compileEffect(mesh,preview);
  pending.program=R.properties.get(preview).currentProgram;
}
function advanceEffects(){
  if(retiring&&!finishRetiring())return;
  if(!Q.length&&!pending)return;
  if(!API.on||R.getContext().isContextLost())return;
  if(pending){
    const {job,version,geometry,target,shadow,envHeight,heightMap,compileHook,sourceKey,program}=pending;
    const {material,mesh,kind}=job;
    if(!ownsInScene(mesh,material)||!R.properties.get(material).currentProgram){
      seen.delete(material);releasePending(false);return;
    }
    if(!canPatch(material)){releasePending(false);return;}
    if(version!==material.version||geometry!==mesh.geometry||target!==R.getRenderTarget()||
       shadow!==R.shadowMap.type||envHeight!==G.scene.environment?.image?.height||heightMap!==U.gpHM.value||
       compileHook!==material.onBeforeCompile||sourceKey!==material.customProgramCacheKey()){
      releasePending(true);return;
    }
    if(!program.isReady())return;
    program.getUniforms();
    patch(material,kind);
    // Acquire the prepared program on the original material before releasing its
    // staging reference. The material keeps its identity and live lighting uniforms.
    try{compileEffect(mesh,material);}finally{releasePending(false);}
    return true;
  }
  const now=performance.now();
  if(now<nextEffectAt)return;
  nextEffectAt=now+(now-bootAt<10000?250:125);
  let job;
  while(Q.length&&!job){const entry=Q.shift();if(canPatch(entry.material))job=entry;}
  if(job){submitEffect(job);return true;}
}
API.prepareNextMaterial=function(){
  try{return advanceEffects();}
  catch(e){
    const job=pending?.job;
    releasePending(false);
    if(job&&ownsInScene(job.mesh,job.material))patch(job.material,job.kind);
    if(ST.errors++<3)console.warn("[gfx+] prepare material",e);
  }
};

/* ───────── 땅 높이 지도 (벽 밑 그늘) ───────── */
function buildHM(){if(U.gpHM.value||ST.hm)return;if(!R.capabilities.isWebGL2)return;ST.hm=true;
  const bd=(G.D&&G.D.bounds)||[-1150,-1110,975,1830];const W=512,H=Math.round(512*(bd[3]-bd[1])/(bd[2]-bd[0]));const data=new Uint16Array(W*H);
  const gh=window.Roads&&Roads.groundHeight?Roads.groundHeight:G.hAt;const sx=(bd[2]-bd[0])/W,sz=(bd[3]-bd[1])/H;let row=0;
  const step=()=>{const t0=performance.now();try{while(row<H&&performance.now()-t0<1.8){for(let i=0;i<W;i++){let h=0;try{h=gh(bd[0]+(i+0.5)*sx,bd[1]+(row+0.5)*sz);}catch(e){h=G.hAt(bd[0]+(i+0.5)*sx,bd[1]+(row+0.5)*sz);}data[row*W+i]=T.DataUtils.toHalfFloat(isFinite(h)?h:0);}row++;}}catch(e){ST.errors++;return;}
    if(row<H){setTimeout(step,40);return;}
    const tex=new T.DataTexture(data,W,H,T.RedFormat,T.HalfFloatType);tex.minFilter=tex.magFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.needsUpdate=true;
    U.gpB.value.set(bd[0],bd[1],1/(bd[2]-bd[0]),1/(bd[3]-bd[1]));U.gpHM.value=tex;};
  setTimeout(step,900);}

/* ───────── 계절 빛, 밤 하한 (render.js 가 매 프레임 다시 쓴 값 위에 곱한다) ───────── */
const cA=new T.Color(),SEA={spring:{sun:"#fff0ea",sk:"#eef0f8",gnd:"#86805e",k:0.1},summer:{sun:"#fffbe8",sk:"#e8f3ff",gnd:"#6f8a4e",k:0.12},autumn:{sun:"#ffdcae",sk:"#f6ead8",gnd:"#8c6c42",k:0.16},winter:{sun:"#e8efff",sk:"#e6eeff",gnd:"#9aa0a8",k:0.14}};
const SEC={};for(const s in SEA)SEC[s]={sun:new T.Color(SEA[s].sun),sk:new T.Color(SEA[s].sk),gnd:new T.Color(SEA[s].gnd),k:SEA[s].k};
const C_GOLD=new T.Color("#ffb066"),C_BLUE=new T.Color("#6f86d6"),C_NIGHT=new T.Color("#6d7fae"),C_NGND=new T.Color("#2e3038"),C_SNOWB=new T.Color("#dfe6f2");
function grade(sky){if(!SUN||!HEMI)return;const s=SEC[season()]||SEC.spring;const day=sky.day,deg=sky.deg,k=sky.k;
  // 계절 색: 맑은 낮일수록
  const w=s.k*day*(1-0.6*k);if(SUN.intensity>0.01&&deg>-3)SUN.color.lerp(s.sun,w*1.6);HEMI.color.lerp(s.sk,w);HEMI.groundColor.lerp(s.gnd,w*1.4);
  // 금빛 시간: 해 고도 0~9도에서 햇빛을 더 금빛으로, 그림자 쪽은 살짝 푸르게(대비)
  const gold=sstep(-1,2,deg)*(1-sstep(4,10,deg))*(1-k);if(gold>0){SUN.color.lerp(C_GOLD,0.22*gold);HEMI.color.lerp(C_BLUE,0.08*gold);}
  // 푸른 시간(-7~-1도): 하늘광을 푸르게, 조금 밝게
  const blue=sstep(-8,-5,deg)*(1-sstep(-2,0.5,deg));if(blue>0){HEMI.color.lerp(C_BLUE,0.35*blue);HEMI.intensity*=1+0.12*blue;}
  // 눈 되튐: 쌓인 눈이 그늘을 밝힌다
  if(SNOW.v>0.05){HEMI.groundColor.lerp(C_SNOWB,0.55*SNOW.v*(0.3+0.7*day));HEMI.intensity*=1+0.1*SNOW.v;}
  // 밤 하한: 달이 없어도 길, 건물 윤곽이 보이게(도시 불빛이 구름, 공기에 번진 빛)
  const nt=sky.night;if(nt>0){const minI=1.75+0.25*SNOW.v;if(HEMI.intensity<minI)HEMI.intensity=lerp(HEMI.intensity,minI,nt);HEMI.color.lerp(C_NIGHT,0.25*nt);HEMI.groundColor.lerp(C_NGND,0.3*nt);}}

/* ───────── 눈 쌓임 ───────── */
const SNOW={v:0,manual:null,day:-1,base:0};
function snowStep(dt,sky){const winter=season()==="winter";const d=G.dayIdx();
  if(d!==SNOW.day){SNOW.day=d;const r=Math.sin(d*78.233+1.7)*43758.5453;const f=r-Math.floor(r);SNOW.base=winter&&f<0.35?0.35+f:0;if(winter&&SNOW.v<SNOW.base)SNOW.v=SNOW.base;}
  if(SNOW.manual!=null){SNOW.v=SNOW.manual;return;}
  if(!winter){SNOW.v=Math.max(0,SNOW.v-dt*0.05);return;}
  if(sky.k>0.15)SNOW.v=Math.min(1,SNOW.v+dt*0.012*sky.k);// 펑펑 오면 1분 반쯤에 소복이
  else if(SNOW.v>SNOW.base)SNOW.v=Math.max(SNOW.base,SNOW.v-dt*0.0012*sky.day);}

/* ───────── 햇빛 눈부심 ───────── */
function glowTex(sz,star){const c=document.createElement("canvas");c.width=c.height=sz;const g=c.getContext("2d"),h=sz/2;
  let r=g.createRadialGradient(h,h,0,h,h,h);r.addColorStop(0,"rgba(255,255,255,1)");r.addColorStop(0.12,"rgba(255,246,225,0.75)");r.addColorStop(0.4,"rgba(255,225,180,0.16)");r.addColorStop(1,"rgba(255,210,160,0)");g.fillStyle=r;g.fillRect(0,0,sz,sz);
  if(star){g.globalCompositeOperation="lighter";for(let i=0;i<6;i++){g.save();g.translate(h,h);g.rotate(i*Math.PI/6+0.2);const lg=g.createLinearGradient(-h,0,h,0);lg.addColorStop(0,"rgba(255,240,220,0)");lg.addColorStop(0.5,"rgba(255,240,220,0.22)");lg.addColorStop(1,"rgba(255,240,220,0)");g.fillStyle=lg;g.fillRect(-h,-sz*0.006,sz,sz*0.012);g.restore();}}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function ringTex(){const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");const r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,"rgba(255,255,255,0.10)");r.addColorStop(0.7,"rgba(255,255,255,0.22)");r.addColorStop(0.82,"rgba(255,255,255,0.5)");r.addColorStop(0.9,"rgba(255,255,255,0.08)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);}
const GL={halo:null,ghosts:null,vis:0,tv:0,lastRay:0,ray:new T.Raycaster(),objs:null,objT:0};
const GHOST=[[0.35,0.06,"#9fd4ff"],[0.7,0.035,"#ffd59a"],[1.15,0.09,"#b9ffcf"],[1.6,0.05,"#ffb3c8"]];
function glareInit(){if(GL.halo)return;
  const hm=new T.SpriteMaterial({map:glowTex(128,true),color:0xffffff,transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,fog:false,toneMapped:false,opacity:0});
  GL.halo=new T.Sprite(hm);GL.halo.frustumCulled=false;GL.halo.renderOrder=-1;GL.halo.visible=false;G.scene.add(GL.halo);
  // 고스트: 카메라 앞 판 4장을 메시 하나로(그리기 호출 1). 정점 셰이더가 화면 좌표에 직접 놓는다
  const n=GHOST.length,pos=[],uv=[],gi=[],idx=[];for(let i=0;i<n;i++){const v0=i*4;pos.push(-1,-1,0,1,-1,0,1,1,0,-1,1,0);uv.push(0,0,1,0,1,1,0,1);for(let j=0;j<4;j++)gi.push(i);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("gi",new T.Float32BufferAttribute(gi,1));g.setIndex(idx);
  const cols=GHOST.map(x=>new T.Color(x[2]));
  const gm=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    uniforms:{uSun:{value:new T.Vector2()},uAsp:{value:1},uA:{value:0},uTex:{value:ringTex()},uOff:{value:GHOST.map(x=>x[0])},uSz:{value:GHOST.map(x=>x[1])},uCol:{value:cols}},
    vertexShader:"attribute float gi;uniform vec2 uSun;uniform float uAsp,uOff[4],uSz[4];varying vec2 vUv;varying float vI;void main(){int i=int(gi+0.5);float o=uOff[0],s=uSz[0];if(i==1){o=uOff[1];s=uSz[1];}else if(i==2){o=uOff[2];s=uSz[2];}else if(i==3){o=uOff[3];s=uSz[3];}vI=gi;vUv=uv;vec2 c=uSun*(1.0-o*1.2);gl_Position=vec4(c+position.xy*vec2(s/uAsp,s)*2.0,0.0,1.0);}",
    fragmentShader:"uniform sampler2D uTex;uniform float uA;uniform vec3 uCol[4];varying vec2 vUv;varying float vI;void main(){int i=int(vI+0.5);vec3 c=uCol[0];if(i==1)c=uCol[1];else if(i==2)c=uCol[2];else if(i==3)c=uCol[3];gl_FragColor=vec4(c*texture2D(uTex,vUv).a*uA,1.0);}"});
  GL.ghosts=new T.Mesh(g,gm);GL.ghosts.frustumCulled=false;GL.ghosts.renderOrder=999;GL.ghosts.visible=false;G.scene.add(GL.ghosts);}
const V1=new T.Vector3(),V2=new T.Vector3(),V3=new T.Vector3();
function glareStep(dt,sky,cam,fx){glareInit();const sd=window.__g&&G.skyDome&&G.skyDome.material.uniforms&&G.skyDome.material.uniforms.sunDir?G.skyDome.material.uniforms.sunDir.value:null;
  if(!sd||!API.on||!fx.glare){GL.halo.visible=false;GL.ghosts.visible=false;return;}
  const deg=sky.deg,k=sky.k;const a=sstep(-1.5,2,deg)*(1-sstep(0.2,0.6,k))*(G.P&&G.P.inside?0:1);
  if(a<0.01){GL.halo.visible=false;GL.ghosts.visible=false;ST.glare=0;return;}
  const D=2400;GL.halo.position.copy(cam.position).addScaledVector(V1.copy(sd).normalize(),D);
  const low=1-sstep(4,25,deg);const sz=D*(0.22+0.16*low);GL.halo.scale.set(sz,sz,1);
  GL.halo.material.color.setRGB(1,0.93-0.18*low,0.82-0.35*low);GL.halo.material.opacity=a*(0.32+0.28*low);GL.halo.visible=true;ST.glare=+GL.halo.material.opacity.toFixed(2);
  // 고스트(높음): 해가 화면 안에 있고 가려지지 않았을 때만
  if(!fx.ghost){GL.ghosts.visible=false;return;}
  V2.copy(GL.halo.position).project(cam);const on=V2.z<1&&Math.abs(V2.x)<1.1&&Math.abs(V2.y)<1.1&&V1.dot(cam.getWorldDirection(V3))>0;
  const now=performance.now();if(on&&now-GL.lastRay>350){GL.lastRay=now;
    if(!GL.objs||now-GL.objT>20000){GL.objT=now;GL.objs=[];G.scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.visible&&o.geometry&&o.material&&!o.material.transparent&&o!==G.skyDome&&o!==GL.ghosts){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();if(o.geometry.boundingSphere.radius>3)GL.objs.push(o);}});}
    GL.ray.set(cam.position,V1);GL.ray.far=2000;let hit=false;try{hit=GL.ray.intersectObjects(GL.objs,false).length>0;}catch(e){}GL.tv=hit?0:1;}
  if(!on)GL.tv=0;GL.vis+=(GL.tv-GL.vis)*Math.min(1,dt*6);
  const ga=a*GL.vis*(0.12+0.3*low);GL.ghosts.visible=ga>0.01;ST.ghost=+ga.toFixed(2);
  if(GL.ghosts.visible){const u=GL.ghosts.material.uniforms;u.uSun.value.set(V2.x,V2.y);u.uAsp.value=(R.domElement.clientWidth||innerWidth)/(R.domElement.clientHeight||innerHeight);u.uA.value=ga;}}

/* ───────── 새 떼 ───────── */
const BD={mesh:null,flocks:[],next:8,cap:24};
function birdGeo(){// 몸통 + 양 날개(날개 끝 x=±1). 날개폭 약 1.6m(왜가리, 까마귀 무리가 멀리서도 보이게)
  const p=[0,0,0.35, -0.08,0,-0.25, 0.08,0,-0.25,  0,0,0.12, -1,0,-0.1, 0,0,-0.18,  0,0,0.12, 0,0,-0.18, 1,0,-0.1];
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("normal",new T.Float32BufferAttribute(new Array(27).fill(0).map((_,i)=>i%3===1?1:0),3));g.scale(0.8,0.8,0.8);return g;}
function birdInit(){if(BD.mesh)return;const m=new T.MeshBasicMaterial({color:0x26282e,side:T.DoubleSide,fog:true});
  m.onBeforeCompile=sh=>{sh.uniforms.gpA=U.gpA;sh.vertexShader="uniform vec4 gpA;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n#ifdef USE_INSTANCING\n{float ph=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453)*6.28;float f=sin(gpA.w*(9.0+ph)+ph);float gl=step(0.55,fract(gpA.w*0.21+ph*0.13));f=mix(f,0.15,gl);transformed.y+=abs(transformed.x)*f*0.9;}\n#endif");};
  m.customProgramCacheKey=()=>"gpBird";
  BD.mesh=new T.InstancedMesh(birdGeo(),m,BD.cap);BD.mesh.count=0;BD.mesh.frustumCulled=false;BD.mesh.castShadow=false;BD.mesh.receiveShadow=false;G.scene.add(BD.mesh);}
function spawnFlock(force){const p=G.P,cam=G.camera;const ang=Math.random()*Math.PI*2,dist=170+Math.random()*60;
  // 카메라가 보는 쪽 앞을 가로지르게
  const fw=cam.getWorldDirection(new T.Vector3());fw.y=0;if(fw.lengthSq()<1e-4)fw.set(0,0,1);fw.normalize();const side=new T.Vector3(fw.z,0,-fw.x);
  const s=Math.random()<0.5?1:-1;const cx=p.x+fw.x*(force?70:90+Math.random()*60),cz=p.z+fw.z*(force?70:90+Math.random()*60);
  const start=new T.Vector3(cx-side.x*dist*s,0,cz-side.z*dist*s);const dir=new T.Vector3(side.x*s,0,side.z*s).applyAxisAngle(new T.Vector3(0,1,0),(Math.random()-0.5)*0.6);
  const n=MOBILE?6+((Math.random()*4)|0):8+((Math.random()*8)|0);const vee=Math.random()<0.45;const y0=G.hAt(cx,cz)+(force?32:34+Math.random()*30);
  const b=[];for(let i=0;i<n;i++){let ox,oz;if(vee){const r=Math.ceil(i/2),sg=i%2?1:-1;ox=sg*r*1.6;oz=-r*1.7;}else{ox=(Math.random()-0.5)*12;oz=(Math.random()-0.5)*12;}b.push({ox,oz,oy:(Math.random()-0.5)*(vee?0.6:4),ph:Math.random()*6.28});}
  BD.flocks.push({pos:start.setY(y0),dir,sp:9+Math.random()*4,b,t:0,life:2*dist/9+8,vee});}
const _o=new T.Object3D(),UPV=new T.Vector3(0,1,0);
function birdStep(dt,sky,fx){const ok=API.on&&sky.day>0.5&&sky.k<0.35&&!(G.P&&G.P.inside);
  if(ok){BD.next-=dt;if(BD.next<=0&&BD.flocks.length<fx.birds){birdInit();BD.next=25+Math.random()*45;spawnFlock(false);}}
  if(!BD.flocks.length){if(BD.mesh)BD.mesh.visible=false;ST.birds=0;ST.flocks=0;return;}
  birdInit();
  let n=0;for(let f=BD.flocks.length-1;f>=0;f--){const F=BD.flocks[f];F.t+=dt;if(F.t>F.life||!API.on){BD.flocks.splice(f,1);continue;}
    // 천천히 휘며 난다
    F.dir.applyAxisAngle(UPV,Math.sin(F.t*0.3)*0.08*dt);F.pos.addScaledVector(F.dir,F.sp*dt);
    const yaw=Math.atan2(F.dir.x,F.dir.z);const rsx=F.dir.z,rsz=-F.dir.x;
    for(const b of F.b){if(n>=BD.cap)break;const wob=F.vee?0:Math.sin(F.t*0.8+b.ph)*2;
      _o.position.set(F.pos.x+rsx*(b.ox+wob)+F.dir.x*b.oz,F.pos.y+b.oy+Math.sin(F.t*1.3+b.ph)*0.6,F.pos.z+rsz*(b.ox+wob)+F.dir.z*b.oz);
      _o.rotation.set(0,yaw,Math.sin(F.t*0.7+b.ph)*0.15);_o.scale.setScalar(1);_o.updateMatrix();BD.mesh.setMatrixAt(n++,_o.matrix);}}
  BD.mesh.count=n;if(n)BD.mesh.instanceMatrix.needsUpdate=true;BD.mesh.visible=n>0;ST.birds=n;ST.flocks=BD.flocks.length;}

/* ───────── 매 프레임 (render.js 의 update 다음, 그리기 직전: scene.onBeforeRender) ───────── */
let lastSky=null,lastT=performance.now(),wintered=false,lastCollect=0,lastColKey="";
function frame(cam){const sky=window.GFX&&GFX._sky;if(!sky||sky===lastSky)return;lastSky=sky;const now=performance.now(),dt=Math.min(0.1,(now-lastT)/1000);lastT=now;
  const fx=FX();snowStep(dt,sky);
  const on=API.on;U.gpA.value.x=on?SNOW.v:0;const wet=window.Roads&&Roads.wet?Roads.wet():sky.k;U.gpA.value.y=on&&fx.pud?wet:0;U.gpA.value.z=on&&fx.ao?1:0;U.gpA.value.w=now/1000;
  const su=G&&G.skyDome&&G.skyDome.material&&G.skyDome.material.uniforms;
  if(su){if(su.top&&su.top.value)U.gpSkyT.value.copy(su.top.value);if(su.hor&&su.hor.value)U.gpSkyH.value.copy(su.hor.value);if(su.sunDir&&su.sunDir.value){const d=su.sunDir.value;U.gpSun.value.set(d.x,d.y,d.z,on?sky.day:0);}}
  ST.snow=+SNOW.v.toFixed(2);ST.wet=+wet.toFixed(2);
  if(on)grade(sky);
  glareStep(dt,sky,cam,fx);birdStep(dt,sky,fx);}
function tick(){if(!G||document.hidden)return;const now=performance.now();const fx=FX(),winter=API.on&&(season()==="winter"||SNOW.v>0.01||SNOW.manual>0);
  if(API.on&&fx.ao)buildHM();
  const needCollect=fx.pud||fx.ao||winter;
  const ck=G.scene.children.length+"|"+(window.IdleMods?.done?.length||0)+"|"+(winter?1:0)+"|"+(U.gpHM.value?1:0);
  const gap=(U.gpHM.value&&ST.patched>10&&!Q.length)?(ck===lastColKey?60000:12000):6000;
  if(API.on&&needCollect&&now-bootAt>1800&&(now-lastCollect>gap||winter!==wintered)){lastCollect=now;wintered=winter;lastColKey=ck;try{collect(winter);}catch(e){if(ST.errors++<3)console.warn("[gfx+] collect",e);}}
}

/* ───────── 설정 > 화면 > 추가 효과 ───────── */
API.set=function(v){API.on=!!v;try{localStorage.setItem(LS,JSON.stringify({on:API.on}));}catch(e){}if(!API.on){releasePending(true);if(GL.halo)GL.halo.visible=false;if(GL.ghosts)GL.ghosts.visible=false;}syncUI();};
API.snow=v=>{if(v===undefined)return SNOW.v;/* 읽기만 */SNOW.manual=v===null?null:clamp(+v,0,1);if(v!==null)SNOW.v=SNOW.manual;return SNOW.v;};
API.birds=()=>{if(!G)return 0;birdInit();spawnFlock(true);return BD.flocks.length;};
function syncUI(){const seg=document.getElementById("ui-gfxplus-seg");if(!seg)return;seg.querySelectorAll("button").forEach(b=>b.classList.toggle("on",(b.dataset.v==="1")===API.on));}
function injectUI(){const row=document.getElementById("ui-gfx-row");if(!row||document.getElementById("ui-gfxplus-row"))return;
  const d=document.createElement("div");d.className="ui-row";d.id="ui-gfxplus-row";
  d.innerHTML=`<span>${L("추가 효과","Extra effects")}</span><span class="ui-seg" id="ui-gfxplus-seg" role="group" aria-label="${L("추가 효과","Extra effects")}"><button type="button" data-v="0">${L("끔","Off")}</button><button type="button" data-v="1">${L("켬","On")}</button></span>`;
  const note=document.createElement("p");note.className="note";note.id="ui-gfxplus-note";
  note.textContent=L("계절 햇빛, 겨울 눈 덮임, 비 온 뒤 물웅덩이, 벽 밑 그늘, 햇빛 눈부심, 새 떼. 무거운 것은 품질 보통, 높음에서만 켜져요.","Seasonal sunlight, winter snow cover, puddles after rain, shading at wall bases, sun glare, flocks of birds. Heavier parts only run on Medium and High.");
  const gn=document.getElementById("ui-gfx-note");(gn||row).after(d);d.after(note);
  d.querySelectorAll("button").forEach(b=>b.onclick=()=>API.set(b.dataset.v==="1"));syncUI();}
setInterval(()=>{if(!document.hidden&&!document.getElementById("ui-gfxplus-row"))injectUI();},1500);

/* ───────── 붙이기 ───────── */
function install(g){G=g;R=g.renderer;bootAt=performance.now();
  parallel=R.extensions.has("KHR_parallel_shader_compile");
  R.domElement.addEventListener("webglcontextlost",()=>{releasePending(true);finishRetiring();});
  R.domElement.addEventListener("webglcontextrestored",()=>{parallel=R.extensions.has("KHR_parallel_shader_compile");});
  g.scene.traverse(o=>{if(o.isDirectionalLight&&!SUN)SUN=o;if(o.isHemisphereLight&&!HEMI)HEMI=o;});
  const prev=g.scene.onBeforeRender;g.scene.onBeforeRender=function(r,s,cam,rt){if(prev)try{prev.call(this,r,s,cam,rt);}catch(e){}if(cam!==G.camera)return;try{frame(cam);}catch(e){if(ST.errors++<5)console.warn("[gfx+] frame",e);}};
  setInterval(()=>{try{if(retiring)finishRetiring();if(!document.hidden)tick();}catch(e){if(ST.errors++<5)console.warn("[gfx+] tick",e);}},500);
  API.stats=()=>Object.assign({on:API.on,tier:tierNow(),fx:FX(),season:season(),hmReady:!!U.gpHM.value,queue:Q.length+(pending?1:0)},ST);API.ready=true;}
(function wait(n){const g=window.__g;if(g&&g.renderer&&g.scene&&g.camera&&g.skyDome&&g.P&&window.GFX&&(GFX.ready||GFX.off)){if(GFX.off){API.off=true;return;}try{install(g);}catch(e){console.warn("[gfx+] install",e);}}else if(n<2400)setTimeout(()=>wait(n+1),100);})(0);
})();
