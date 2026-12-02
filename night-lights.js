/* night-lights.js — 밤 창 불빛 공통 조절 (2026-11-29, 야간 조명 스레드) window.NightLights
   사용자: "야간 조명이 좀 과한 느낌이 있어서 살짝 줄여주고, 자연스럽게 해보자"
   모든 건물 모듈의 밤 창 불빛을 이 값 하나로 맞춘다. 셰이더 계산만 쓴다(텍스처, 그리기 호출 추가 없음).
   - bright: 예전 대비 밝기 배율(0.55 = 45% 낮춤). 블룸 문턱(0.95) 밑으로 들어가 창이 번지지 않는다.
   - 켜진 비율: 시간대 곡선 CURVE × 건물 용도(일반, 연구동, 도서관, 기숙사). 저녁 55%, 22~24시 35%, 새벽 1~5시 12%.
     창마다 35~110 게임 분 주기로 다시 굴려 몇 분에 한두 개씩 천천히 켜지고 꺼진다(바뀔 때 몇 초 서서히, 깜빡임 없음).
   - 색: 층마다(시드 고정) 전구색 50%, 주광 흰색 35%, 형광 연청 15%. 창 넷 중 하나는 층 색과 다르다.
   - 블라인드(18%, 창 한쪽이 어둡게), 커튼(14%, 은은하고 따뜻하게).
   사용법 (건물 모듈):
     NightLights.patch(mat, {kind:"lab", cells:[4,4], base:0.64})
       mat: emissive + emissiveMap 이 있는 재질(Lambert, Standard 등). 원래 emissiveIntensity 갱신은 그대로 두면 된다
            (밝기 배율, 색, 켜짐 여부는 셰이더가 덮어쓴다). 다른 onBeforeCompile 이 있어도 그 뒤에 붙는다.
       kind: "general" | "lab" | "library" | "dorm"
       cells: 발광 텍스처 한 장(반복 한 번) 안의 창 칸 수 [가로, 세로]. 창 하나가 한 칸에 들어가게(칸 = 켜고 끄는 단위)
              "auto" = index 외벽(MATS) 텍스처에서 알아서. world:{w,h,y0} 를 주면 월드 좌표 칸(가로 w m, 층고 h m, 바닥 y0)
       base: 발광 텍스처에 원래 켜져 그려진 창 비율(0~1). 모든 창을 그려 두면 1(권장). 셰이더는 끄기만 할 수 있다
       seed: 같은 재질을 쓰는 다른 건물과 무늬를 다르게(숫자)
     NightLights.level(kind, base) → 셰이더를 못 붙이는 모듈(직접 짠 ShaderMaterial 등)이 emissiveIntensity 나 밤 세기에 곱할 값
       (밝기 배율 × 켜진 비율/base). 예: U.uNight.value = e/0.75 * NightLights.level("library", 0.6)
     NightLights.ratio(kind, h?) 지금(또는 h시) 켜진 비율, NightLights.bright, NightLights.stats()
     ?nl=0 이면 끔(전후 비교). patch 는 아무것도 안 하고 level 은 1. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);const OFF=QS.get("nl")==="0";
const KIND={general:0,lab:1,library:2,dorm:3};
// 켜진 비율 곡선 [시각, 일반, 연구동, 도서관, 기숙사]. 24 넘는 값은 다음 날 새벽(25 = 1시). 시간이 깊어질수록 자연스럽게 꺼진다
const CURVE=[[6,0.02,0.05,0.02,0.06],[8,0.14,0.18,0.18,0.14],[16,0.18,0.24,0.28,0.16],[18,0.34,0.42,0.52,0.32],[20,0.24,0.34,0.46,0.42],
  [21,0.18,0.29,0.40,0.40],[22,0.12,0.22,0.30,0.34],[23,0.07,0.15,0.10,0.22],[24,0.04,0.10,0.045,0.13],[26,0.015,0.055,0.025,0.05],[28,0.01,0.035,0.015,0.03],[30,0.02,0.05,0.02,0.06]];
// 색(sRGB): 전구색, 주광 흰색, 형광 연청. 셰이더에는 밝기(휘도)를 1로 맞춰 넘긴다
const PAL=["#ffc386","#eef1ff","#cdefff"];const MIX=[0.50,0.85];// 누적 비율
const BLIND=0.22,CURTAIN=0.16;
// 예전 주황 불빛의 휘도 ≈ emissive×텍스처×0.52. bright 배율을 맞추려고 셰이더 쪽 배율은 bright×0.52
const API=window.NightLights={off:OFF,bright:0.38,curve:CURVE,palette:PAL,kinds:KIND,patched:0,ready:false};
const lin=new T.Color();const pal=PAL.map(h=>{lin.set(h);const y=0.2126*lin.r+0.7152*lin.g+0.0722*lin.b;return new T.Vector3(lin.r/y,lin.g/y,lin.b/y);});
const S={nlR:{value:new T.Vector4(0.18,0.29,0.40,0.40)},nlMin:{value:0},nlGain:{value:API.bright*0.52},
  nlP0:{value:pal[0]},nlP1:{value:pal[1]},nlP2:{value:pal[2]},nlMix:{value:new T.Vector4(MIX[0],MIX[1],BLIND,CURTAIN)}};
API.uniforms=S;
const kindN=k=>typeof k==="number"?k:(KIND[k]!=null?KIND[k]:0);
function hourNow(){const G=window.__g;return G&&G.hourOf?G.hourOf():21;}
function ratio(kind,h){if(h==null)h=hourNow();let x=h<6?h+24:h;const i=1+kindN(kind);
  for(let j=1;j<CURVE.length;j++){const a=CURVE[j-1],b=CURVE[j];if(x<=b[0]){const t=(x-a[0])/(b[0]-a[0]);return a[i]+(b[i]-a[i])*Math.max(0,Math.min(1,t));}}
  return CURVE[CURVE.length-1][i];}
API.ratio=ratio;
API.level=(kind,base)=>OFF?1:API.bright*Math.min(1,ratio(kind)/(base||0.6));
// buildings.js 의 정점 속성 blit 값: 정수부 = 용도, 소수부 = 건물 시드
let hs=s=>{s=String(s);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};
API.blit=(kind,key)=>kindN(kind)+(5+Math.floor(87*hs(key)))/97;
API.hash=hs;

const GL_COMMON=`
uniform vec4 nlR;uniform float nlMin;uniform float nlGain;uniform vec3 nlP0;uniform vec3 nlP1;uniform vec3 nlP2;uniform vec4 nlMix;
uniform vec2 nlCells;uniform vec4 nlOpt;
varying vec3 vNLW;
#ifdef NL_WORLD
varying vec3 vNLN;
#endif
float nlH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
const GL_FRAG=`
{
  vec2 nc;
  #if defined(NL_WORLD)
    vec3 nn=normalize(vNLN);vec2 tg=normalize(vec2(-nn.z,nn.x)+1e-5);nc=vec2(dot(vNLW.xz,tg)/nlCells.x,(vNLW.y-nlOpt.w)/nlCells.y);
  #elif defined(USE_EMISSIVEMAP)
    nc=vEmissiveMapUv*nlCells;
  #else
    nc=vec2(0.0);
  #endif
  // The procedural per-window hash is not mipmapped like the facade texture.
  // Combine UV cell footprint with true world-space bay footprint (3.6 m/bay) so
  // packed-atlas uv1 buildings (e.g. cells=[1,1]) also fade cleanly before subpixel aliasing.
  float nlUvFoot=max(length(dFdx(nc)),length(dFdy(nc)));
  float nlWorldFoot=max(length(dFdx(vNLW)),length(dFdy(vNLW)))/3.6;
  float nlFoot=max(nlUvFoot,nlWorldFoot);
  float nlDetail=1.0-smoothstep(0.08,0.38,nlFoot);
  vec2 id=floor(nc+1e-4),fc=fract(nc);
  float kind=nlOpt.x,sd=nlOpt.y;
  #ifdef NL_BLIT
    kind=floor(vBLit+0.001);sd+=floor(clamp(vBLit-kind,0.0,0.999)*97.0+0.5);
  #endif
  float r=kind<0.5?nlR.x:kind<1.5?nlR.y:kind<2.5?nlR.z:nlR.w;r=clamp(r/max(nlOpt.z,0.05),0.0,1.0);
  vec2 q=id+vec2(sd*1.618,sd*0.731);
  float per=mix(35.0,110.0,nlH(q+3.1));float tt=nlMin/per+nlH(q+7.7);float ep=floor(tt),fr=fract(tt);
  float onA=step(nlH(q+vec2(ep*1.37,ep*0.73)),r),onB=step(nlH(q+vec2((ep-1.0)*1.37,(ep-1.0)*0.73)),r);
  float on=mix(onB,onA,smoothstep(0.0,0.5/per,fr));
  float pf=nlH(vec2(id.y*0.37+sd,sd*3.1));if(nlH(q+5.3)>0.75)pf=nlH(q+9.1);
  vec3 col=pf<nlMix.x?nlP0:(pf<nlMix.y?nlP1:nlP2);
  float k=0.62+0.38*nlH(q+13.1);float hb=nlH(q+11.3);
  if(hb<nlMix.z){float lv=0.3+0.45*nlH(q+17.0);k*=mix(0.2,1.0,smoothstep(lv-max(0.01,nlFoot),lv+max(0.01,nlFoot),fc.y));}
  else if(hb<nlMix.z+nlMix.w){k*=0.40;col=mix(col,nlP0*vec3(1.08,0.95,0.8),0.6);}
  float nlM=max(totalEmissiveRadiance.r,max(totalEmissiveRadiance.g,totalEmissiveRadiance.b));
  // Preserve average brightness and palette instead of extinguishing distant windows,
  // and multiply directly by nlM so antialiased/mipmapped borders of turned-off windows
  // never leak un-extinguished emissiveMap brightness.
  vec3 nlAverage=(nlP0*nlMix.x+nlP1*(nlMix.y-nlMix.x)+nlP2*(1.0-nlMix.y));
  float nlMean=0.81*(1.0-0.4*nlMix.z-0.6*nlMix.w);
  vec3 nlStable=mix(nlAverage*(r*nlMean),col*(k*on),nlDetail);
  totalEmissiveRadiance=nlStable*(nlM*nlGain);
}
`;
const AUTO=new Set();
// MATS 외벽: textures.js 의 8칸 캔버스(모든 창, _nlFull) 또는 index facade() 의 4칸(일부만 켜짐, 약 20%)
function autoCells(m,U){const img=m.emissiveMap&&m.emissiveMap.image;const full=!!(img&&img._nlFull);U.nlCells.value.set(full?8:4,full?8:4);U.nlOpt.value.z=full?1:0.2;}
function patch(m,o){if(OFF||!m||!m.isMaterial)return m;if(m.userData.nlU)return m;o=o||{};
  const world=o.world||null;
  const U={nlCells:{value:new T.Vector2(1,1)},nlOpt:{value:new T.Vector4(kindN(o.kind||"general"),o.seed!=null?+o.seed:hs(m.uuid)*50,o.base!=null?+o.base:1,world?(world.y0||0):0)}};
  if(world)U.nlCells.value.set(world.w||3,world.h||3.8);else if(o.cells==="auto"){AUTO.add([m,U]);autoCells(m,U);}else if(o.cells)U.nlCells.value.set(o.cells[0],o.cells[1]);
  m.userData.nlU=U;m.userData.nlOpt=o;API.patched++;
  const prev=m.onBeforeCompile;const proto=T.Material.prototype.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){if(prev&&prev!==proto)prev.call(this,sh,r);Object.assign(sh.uniforms,S,U);
    const blit=/varying float vBLit/.test(sh.fragmentShader)&&o.blit!==false;
    const defs=(world?"#define NL_WORLD\n":"")+(blit?"#define NL_BLIT\n":"");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\n"+defs+GL_COMMON);
    if(sh.fragmentShader.includes("#include <aomap_fragment>"))sh.fragmentShader=sh.fragmentShader.replace("#include <aomap_fragment>",GL_FRAG+"#include <aomap_fragment>");
    else sh.fragmentShader=sh.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n"+GL_FRAG);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vNLW;"+(world?"varying vec3 vNLN;":""))
      .replace("#include <begin_vertex>","#include <begin_vertex>\n{vec4 nlw=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nnlw=instanceMatrix*nlw;\n#endif\nvNLW=(modelMatrix*nlw).xyz;"+(world?"vNLN=normalize(mat3(modelMatrix)*objectNormal);":"")+"}");};
  const pk=m.customProgramCacheKey,pkp=T.Material.prototype.customProgramCacheKey;
  m.customProgramCacheKey=function(){return "nl4"+(world?"w":"e")+"|"+(pk&&pk!==pkp?pk.call(this):"");};
  m.needsUpdate=true;return m;}
API.patch=patch;

// 매 0.25초: 시각, 켜진 비율 uniform. 2초마다 index MATS 재질과 그 복제본(부수기 조각 chunkMat)을 찾아 붙인다
let scanT=0,srcs=new Set();
function tick(){const G=window.__g;if(!G||OFF)return;
  const h=G.hourOf?G.hourOf():21;S.nlR.value.set(ratio(0,h),ratio(1,h),ratio(2,h),ratio(3,h));S.nlMin.value=(+G.t||0)%(1440*400);
  S.nlGain.value=API.bright*0.52;
  for(const [m,U] of AUTO)autoCells(m,U);
  // buildings.js 가 먼저 자기 셰이더(patchWall)를 붙이고 NightLights.patch 를 부른다. 그 뒤(또는 ?bld=0)에만 직접 붙인다(순서가 바뀌면 용도 값 vBLit 를 못 읽음)
  const BL=window.BUILDINGS;const bldDone=!BL||BL.off||BL.ready;
  if(--scanT<=0&&bldDone&&G.MATS&&G.scene){scanT=(performance.now()<90000)?8:40;
    for(const st in G.MATS){const m=G.MATS[st]&&G.MATS[st][1];if(m&&m.emissiveMap){if(!m.userData.nlU)patch(m,{cells:"auto",seed:0});srcs.add(m.emissiveMap.source);}}
    G.scene.traverse(o=>{const ms=o.material;if(!ms)return;for(const m of Array.isArray(ms)?ms:[ms]){if(m&&!m.userData.nlU&&m.emissiveMap&&srcs.has(m.emissiveMap.source)){
      // 복제본(chunkMat)은 반복이 달라도 같은 그림(칸 수 같음)
      patch(m,{cells:"auto",seed:0});}}});}
  API.ready=true;}
setInterval(tick,250);
API.stats=()=>({off:OFF,bright:API.bright,patched:API.patched,ratio:{general:+ratio(0).toFixed(2),lab:+ratio(1).toFixed(2),library:+ratio(2).toFixed(2),dorm:+ratio(3).toFixed(2)},hour:+hourNow().toFixed(2)});
})();
