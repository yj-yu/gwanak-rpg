/* glass-fx.js: 건물 창유리 공통 셰이더 (2026-12-24, 실사화) window.GlassFX
   건물 모듈마다 창을 파란 그라데이션으로 그려 만화처럼 보이던 것을, 외벽 재질에 한 겹 덧붙여 실제 유리처럼 바꾼다.
   모듈 파일은 고치지 않는다. 그리기 호출과 텍스처는 늘지 않는다(셰이더 계산과 정점 속성 glz 하나).

   어느 픽셀이 유리인가
     외벽 아틀라스는 모듈이 달라도 창 자리의 거칠기 맵을 낮게(0.1~0.37) 칠해 둔다. 거칠기가 낮고 색이 푸르거나 청록인 픽셀만 유리로 본다.
     창틀은 무채색이나 따뜻한 색이라 빠진다(금속 반사만 끈다). 아틀라스에 그려 둔 블라인드는 칸마다 똑같이 되풀이되므로, 0.2m 둘레와 색이 같은
     넓은 면이면 유리로 되돌리고 아래 블라인드로 바꾼다. 301, 302동의 금속도 높은 띠(스팬드럴)는 방 없이 매끈한 판으로 둔다.
   유리 한 장의 자리(glz 속성)
     벽이나 창 사각형마다 [왼쪽에서, 위에서, 판 폭, 판 높이](1/200 m). GlassFX.measure 가 지오메트리를 읽어 채운다. 큰 면은 3.6m 칸으로 나눈다.
     속성이 없는 메시(먼 건물, 아직 못 잰 건물)는 WebGL 기본값이 들어와 월드 좌표 칸으로 밝기 차이만 준다.
   그리는 것
     프레넬 반사(Render.envMap, 퐁 재질은 envCube), 판마다 1도 안팎 기울기와 울렁임, 해 글린트, 맞은편 건물 그림자(높음은 큐브맵에 실제 실루엣이 있어 약하게),
     방 깊이(interior mapping: 천장 형광등, 뒷벽, 옆벽, 바닥), 창턱 짐, 롤 블라인드와 버티컬, 기숙사는 커튼도, 먼지.
     색은 짙은 청회색으로 낮추되 청록, 녹색 유리로 칠한 동(72, 10-1, 39, 43동 등)은 그 색을 더 남긴다.
   낮은 품질(휴대폰, ?gfx=low): 방 깊이와 짐은 셰이더에서 빼고 판별 밝기, 블라인드, 프레넬만.
   밤: 켜짐, 색, 밝기는 night-lights.js 가 정한 값을 그대로 쓰고 방 안 명암만 조금 얹는다(평균 1).
   붙는 때: NightLights.patch 를 감싸 재질이 처음 컴파일되기 전에 붙인다. 이미 그려진 재질은 새 프로그램을 뒤에서 준비한 뒤 하나씩 바꾼다.
   ?glass=0 이면 끔(전후 비교). 블라인드 비율, 방 크기, 짐은 추정이고 동마다 조사한 값이 아니다. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.GlassFX={off:QS.get("glass")==="0",patched:0,measured:0,errors:0};
API.stats=()=>({off:API.off,low:LOW,patched:API.patched,measured:API.measured,waiting:Q.length+jobs.size});
const LOW=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"")||Math.min(innerWidth,innerHeight)<760&&innerWidth<innerHeight||
  /^(low|ultralow)$/.test(QS.get("gfx")||"")||!!(navigator.deviceMemory&&navigator.deviceMemory<=4);
const Q=[],jobs=new Set();
API.low=LOW;
if(API.off){API.measure=function*(){};return;}

/* 공유 uniform. glU: 낮 세기, 방 깊이 켜기, 맞은편 건물 그림자, 방 밝기. */
const U={glU:{value:new T.Vector4(1,LOW?0:1,LOW?.65:.45,1)},glCube:{value:null},glCubeOn:{value:0}};
API.uniforms=U;

const COMMON=`
uniform vec4 glU;uniform vec4 glM;uniform float glSp;
varying vec4 vGlz;varying vec3 vGlP;
float glG=0.0,glNs=1.0,glSky=1.0,glPaint=0.0;vec3 glE=vec3(0.0),glF0=vec3(0.04);
#ifdef GLASS_CUBE
uniform samplerCube glCube;uniform float glCubeOn;
#endif
vec4 glH(vec2 p){vec4 q=fract(p.xyxy*vec4(0.1031,0.1030,0.0973,0.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}
// 판 가운데 좌표는 보간 오차가 1cm 안팎 있어 정수 해시 대신 이어진 잡음을 쓴다(판 하나 안에서 값이 튀지 않는다)
vec4 glN(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.0-2.0*f);
  return smoothstep(0.2,0.8,mix(mix(glH(i),glH(i+vec2(1.0,0.0)),f.x),mix(glH(i+vec2(0.0,1.0)),glH(i+vec2(1.0,1.0)),f.x),f.y));}
`;
const MAIN=`
{
  float glFoot=max(length(dFdx(vGlP)),length(dFdy(vGlP)));
  #if defined(USE_MAP)&&!defined(GLASS_CUBE)
    vec2 glTx=vec2(textureSize(map,0));float glTpm=length(dFdy(vMapUv*glTx))/max(length(dFdy(vGlP)),1e-5);
  #endif
  vec3 gN=inverseTransformDirection(normal,viewMatrix);
  float gm=1.0-smoothstep(0.3,0.6,abs(gN.y)),sp=0.0;
  #ifndef GLASS_CUBE
    gm*=1.0-smoothstep(glM.x,glM.y,roughnessFactor);
    sp=glSp*smoothstep(0.55,0.65,metalnessFactor);
    gm*=1.0-glSp*smoothstep(0.685,0.72,metalnessFactor);
  #endif
  if(gm>0.01){
    vec3 c=diffuseColor.rgb;float mx=max(c.r,max(c.g,c.b))+1e-4;
    float bl=smoothstep(0.15,0.30,(max(c.b,c.g)-c.r)/mx);
    #if defined(USE_MAP)&&!defined(GLASS_CUBE)
      if(bl<0.99&&glFoot<0.24){
        vec3 wide=textureLod(map,vMapUv,clamp(log2(max(glTpm*0.20,1.0)),2.0,6.0)).rgb;
        float a=dot(sampledDiffuseColor.rgb,vec3(0.213,0.715,0.072)),b=dot(wide,vec3(0.213,0.715,0.072));
        glPaint=(1.0-bl)*smoothstep(0.16,0.30,a)*smoothstep(0.44,0.54,b/a)*(1.0-smoothstep(0.12,0.24,glFoot));
        bl=max(bl,glPaint);
      }
    #endif
    glG=gm*bl;
    #ifndef GLASS_CUBE
      metalnessFactor*=1.0-gm;
      roughnessFactor=mix(roughnessFactor,max(roughnessFactor,0.36),gm);
    #endif
  }
  if(glG>0.01){
    vec3 c=mix(diffuseColor.rgb,vec3(0.13,0.18,0.20),glPaint),P=vGlP+cameraPosition,V=normalize(vGlP);
    float mx=max(c.r,max(c.g,c.b))+1e-4,lum=dot(c,vec3(0.213,0.715,0.072));
    vec2 tg=normalize(vec2(-gN.z,gN.x)+1e-6);
    float s=dot(P.xz,tg);
    vec4 q=vGlz*0.005;float has=step(2.0,vGlz.z);
    if(has<0.5)q=vec4(fract(s/1.8)*1.8,(1.0-fract(P.y/3.6))*3.6,1.8,3.6);
    // 넓은 면은 q.z, q.w 마다 되풀이된다(판 하나 = 창살 사이)
    float pw=q.z,ch=q.w,px=q.x-floor(max(q.x-0.004,0.0)/pw)*pw,yt=q.y-floor(max(q.y-0.004,0.0)/ch)*ch;
    float sc=s-px+0.5*pw,yc=P.y+yt-0.5*ch;
    float near=1.0-smoothstep(0.10,0.50,glFoot);
    vec4 h=mix(vec4(0.5),glN(vec2(sc,yc)/0.55),near);
    float room=floor(sc/6.3),fl=floor(yc/3.7);
    vec4 r=mix(vec4(0.5),glH(vec2(room,fl)+11.0),near);
    float day=glU.x;

    // 녹색 쪽이거나 붉은 기가 아주 적은 청록만 제 색을 남긴다. 흔한 청회색 그라데이션은 무채색에 가깝게
    float teal=max(smoothstep(-0.07,0.08,(c.g-c.b)/mx),smoothstep(0.62,0.80,(mx-c.r)/mx)*smoothstep(-0.36,-0.20,(c.g-c.b)/mx))*glM.z;
    vec3 tint=mix(vec3(0.93,1.01,1.01),clamp(c/max(lum,1e-3),0.35,1.6),mix(0.16,0.50,teal)+0.24*(1.0-teal)*smoothstep(0.76,0.90,(mx-c.r)/mx));// 38, 126, 943동처럼 짙은 청색으로 칠한 유리는 푸른 기를 조금 더

    // 판유리마다 조금씩 다른 기울기, 강화유리 특유의 잔물결
    vec2 tl=(h.xy-0.5)*0.030;
    #ifndef GLASS_LOW
      tl+=0.0022*near*sin(vec2(yt*2.7+h.z*40.0,px*3.3+h.w*40.0));
    #endif
    vec3 n2=normalize(gN+vec3(tg.x*tl.x,tl.y,tg.y*tl.x));
    normal=normalize(mix(normal,(viewMatrix*vec4(n2,0.0)).xyz,glG));
    vec3 d=vec3(dot(V.xz,tg),V.y,max(0.06,-dot(V,gN)));
    vec3 R=reflect(V,n2);
    float fr=pow(1.0-min(1.0,d.z),5.0);

    // 맞은편 건물이 비치는 자리: 45m 앞에 키가 들쭉날쭉한 검은 띠를 세운다
    {float el=R.y/max(length(R.xz),0.05),yh=P.y+el*45.0;
      float az=(s+dot(R.xz,tg)/max(length(R.xz),0.05)*45.0)/13.0;
      float top=cameraPosition.y+3.0+13.0*glH(vec2(floor(az),floor(dot(P.xz,gN.xz)/60.0))).x;
      float under=1.0-smoothstep(top-0.6,top+0.6,yh);
      glSky=mix(1.0,0.38+0.07*step(0.45,fract(yh/3.6)),under*glU.z);}

    // 유리 안쪽
    float pane=1.0-smoothstep(2.9,3.3,ch),head=mix(0.55,0.0,pane);
    vec3 inC;
    float dark=mix(0.016,0.060,h.z);
    inC=vec3(0.95,1.0,1.0)*dark*(1.25-0.5*clamp(yt/ch,0.0,1.0));
    #ifndef GLASS_LOW
    float deep=glU.y*near*has*(1.0-sp);
    if(deep>0.01){
      float cT=max(0.08,yt+mix(-0.55,0.35,pane)),fT=max(0.10,max(2.75,ch+0.1)-cT);
      float xr=clamp(s-room*6.3,0.02,6.28),D=4.5+4.0*r.x;
      float tx=(d.x>0.0?6.3-xr:xr)/max(abs(d.x),1e-3),ty=(d.y>0.0?cT:fT)/max(abs(d.y),1e-3),tz=D/d.z;
      float tt=min(tx,min(ty,tz)),z=tt*d.z,hx=xr+tt*d.x,hy=tt*d.y-cT;
      float lit=step(0.42,r.y),lamp=0.0;vec3 wc=mix(vec3(0.56,0.53,0.47),vec3(0.47,0.51,0.52),r.z),k;
      float blur=1.0-smoothstep(0.02,0.16,glFoot*(1.0+z*0.12));
      if(ty<=tx&&ty<=tz&&d.y>0.0){k=vec3(0.60);
        lamp=mix(0.09,(1.0-smoothstep(0.10,0.16,abs(fract(hx/2.1)-0.5)*2.1))*step(fract(z/1.8),0.70),blur);}
      else if(ty<=tx&&ty<=tz)k=mix(vec3(0.20,0.17,0.14),vec3(0.24,0.25,0.25),r.w);
      else if(tz<=tx){k=wc;
        k*=1.0-0.55*blur*step(abs(hx-1.0-4.2*r.w),0.45)*step(hy,-0.75);
        k*=1.0-0.45*blur*step(0.55,r.x)*step(3.2,hx+2.0*r.z)*step(fract(hy*2.4),0.72)*step(hy,-0.9);}
      else k=wc*0.82;
      float il=0.60*exp(-z/2.3)+0.05+0.26*lit;
      vec3 deepC=(k*il*0.15+vec3(0.95,1.0,0.98)*lamp*(0.03+0.40*lit))*glU.w;
      glNs=mix(1.0,clamp(0.70+k.g*0.45+lamp*0.9,0.70,1.45),deep*0.8);
      // 창턱과 창가 짐: 유리 0.3m 뒤에 놓인 책, 상자, 화분의 윗선
      float xo=s+d.x/d.z*0.3,yo=ch-yt+d.y/d.z*0.3;
      vec4 it=glH(vec2(floor(xo/0.31),fl+floor(sc/6.3)*0.0+5.0));
      float ih=(0.07+0.30*it.x)*step(0.45,it.y)*step(0.38,r.z)*mix(2.4,1.0,step(ch,2.6));
      float cl=(1.0-smoothstep(ih-glFoot,ih+glFoot,yo))*step(0.01,ih)*(1.0-smoothstep(0.03,0.12,glFoot))*pane;
      deepC=mix(deepC,mix(vec3(0.05),0.5*it.zwx+0.12,0.35)*0.10*(0.5+it.w),cl);
      inC=mix(inC,deepC,deep);
    }
    #endif

    // 블라인드와 커튼: 방마다 버릇이 있고 짝마다 조금 다르다
    float show=near*has*(1.0-sp);
    float bp=smoothstep(0.50,0.53,0.62*r.z+0.38*h.z+glM.w);
    float lv=clamp(mix(r.w,h.w,0.45),0.0,1.0);lv=0.10+0.95*lv*lv;
    float e=max(glFoot,0.008),yB=head+(ch-head)*lv;
    float bm=bp*(1.0-smoothstep(yB-e,yB+e,yt))*smoothstep(head-e,head+e+0.001,yt+0.001);
    vec3 bc=mix(vec3(0.56,0.54,0.49),vec3(0.46,0.48,0.49),step(0.55,r.x))*(0.80+0.30*h.y);
    float slat=r.y<0.4?sin(yt*125.0)*(1.0-smoothstep(0.006,0.018,glFoot)):sin(px*66.0)*(1.0-smoothstep(0.012,0.036,glFoot));
    bc*=1.0+0.10*slat-0.25*smoothstep(yB-0.05,yB,yt);
    if(glM.w>0.05&&r.x>0.45){// 기숙사, 아파트 커튼: 한쪽으로 걷은 천
      float cv=abs(px/pw-step(0.5,h.x)),cu=0.18+0.75*lv;
      bm=bp*(1.0-smoothstep(cu-e,cu+e,cv));
      bc=mix(vec3(0.52,0.47,0.40),mix(vec3(0.34,0.40,0.46),vec3(0.55,0.44,0.42),r.y),step(0.5,r.w))*(0.86+0.18*sin(px*42.0+3.0*sin(px*9.0)));
    }
    bm*=show;
    float dust=0.010+0.016*glN(P.xz*0.35+vec2(P.y*0.5,s*0.2)).x+0.03*has*pane*(1.0-smoothstep(0.0,0.22,ch-yt));

    float rl=mix(0.09,0.17,smoothstep(0.06,0.42,lum));
    glF0=rl*mix(vec3(1.0),tint,0.6+0.2*teal);
    vec3 dc=mix(vec3(0.012)+sp*0.10*lum,bc*0.62,bm)*tint+c*teal*(0.10-0.05*bm)+vec3(0.50,0.48,0.43)*dust;
    diffuseColor.rgb=mix(diffuseColor.rgb,dc,glG);
    glE=inC*tint*(1.0-bm)*(1.0-sp)*(1.0-rl)*(1.0-fr)*glG*day;
    glNs=mix(1.0,glNs*(1.0-0.22*bm),glG*(1.0-day));
    #ifndef GLASS_CUBE
      roughnessFactor=mix(roughnessFactor,0.085+0.9*dust,glG);
    #else
      vec3 ev=textureCube(glCube,R).rgb*glCubeOn;
      glE+=ev*mix(1.0,glSky,glG)*(glF0+(1.0-glF0)*fr)*glG;
      #ifdef GLASS_PHONG
        specularStrength*=1.0-0.6*glG;
      #endif
    #endif
  }
}
`;
const eq=(a,b)=>a===b;
function inject(sh,o){
  Object.assign(sh.uniforms,{glU:U.glU,glM:o.glM,glSp:o.glSp});
  if(o.cube)Object.assign(sh.uniforms,{glCube:U.glCube,glCubeOn:U.glCubeOn});
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 glz;varying vec4 vGlz;varying vec3 vGlP;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\n{vec4 glw=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nglw=instanceMatrix*glw;\n#endif\nvGlz=glz;vGlP=(modelMatrix*glw).xyz-cameraPosition;}");
  const defs=(LOW?"#define GLASS_LOW\n":"")+(o.cube?"#define GLASS_CUBE\n":"")+(o.phong?"#define GLASS_PHONG\n":"");
  // 발광 조각을 여기서 펼치면 gfx-plus.js 의 옛 창 반사(하늘색을 더하던 것)는 자리를 못 찾아 붙지 않는다. 먼저 붙었으면 끈다.
  let fs=sh.fragmentShader.replace("if(gpWall>0.01){","if(false){")
    .replace("#include <common>","#include <common>\n"+defs+COMMON)
    .replace("#include <emissivemap_fragment>",T.ShaderChunk.emissivemap_fragment+MAIN)
    .replace("#include <aomap_fragment>","totalEmissiveRadiance=totalEmissiveRadiance*glNs+glE;\n#include <aomap_fragment>");
  if(!o.cube)fs=fs.replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\nmaterial.specularColor=mix(material.specularColor,glF0,glG);")
    .replace("#include <lights_fragment_maps>","#include <lights_fragment_maps>\n#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)\nradiance=mix(radiance,mix(radiance,dot(radiance,vec3(0.213,0.715,0.072))*vec3(0.96,1.01,1.02),0.38)*glSky,glG);\n#endif");
  sh.fragmentShader=fs;
}
const seen=new WeakSet(),mats=new Set();
function install(m,o){
  const cube=!m.isMeshStandardMaterial,proto=T.Material.prototype;
  const opt={cube,phong:!!m.isMeshPhongMaterial,glM:{value:new T.Vector4(o.lo??.375,o.hi??.44,o.keep??1,o.kind==="dorm"?.14:0)},glSp:{value:m.userData.engTowers?1:0}};// 층 사이 금속 띠는 301, 302동 아틀라스만 금속도로 구분해 두었다
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey;
  m.onBeforeCompile=function(sh,r){if(prev&&!eq(prev,proto.onBeforeCompile))prev.call(this,sh,r);inject(sh,opt);};
  m.onBeforeCompile.gwWraps=prev;
  m.customProgramCacheKey=function(){return (key&&!eq(key,proto.customProgramCacheKey)?key.call(this):eq(prev,proto.onBeforeCompile)?"":String(prev))+"|glass1"+(LOW?"L":"")+(cube?"c":"");};
}
// 불투명한 MeshStandard, MeshPhong 유리 재질만. 렘버트 외벽은 유리 자리를 알 수 없어 그대로 둔다.
function usable(m){return !!m&&m.isMaterial&&!m.transparent&&!seen.has(m)&&(m.isMeshStandardMaterial||m.isMeshPhongMaterial);}
function patch(m,o){if(!usable(m))return m;seen.add(m);install(m,o||{});mats.add(m);m.needsUpdate=true;API.patched++;return m;}
API.patch=patch;
// 건물 모듈은 재질을 만든 바로 다음 NightLights.patch 를 부른다. 그때 같이 붙이면 컴파일은 한 번뿐이다.
const NL=window.NightLights;
if(NL&&NL.patch){const night=NL.patch;NL.patch=function(m,o){const out=night.call(this,m,o);try{patch(m,{kind:o&&o.kind});}catch(e){API.errors++;console.warn("[glass-fx]",e);}return out;};}

/* 유리 자리 재기. 삼각형 둘이 두 점을 나눠 쓰면 사각형 하나로 보고 네 꼭짓점에 [x, 위에서 y, 폭, 높이]를 적는다. */
const filled=new WeakMap();
API.measure=function*(geo){
  const pos=geo.attributes.position,nor=geo.attributes.normal;
  if(!pos||!nor||pos.isInterleavedBufferAttribute||nor.isInterleavedBufferAttribute)return;
  let glz=filled.get(pos);
  if(!glz){glz=new T.BufferAttribute(new Int16Array(pos.count*4),4);filled.set(pos,glz);}
  const p=pos.array,n=nor.array,out=glz.array,ns=n instanceof Int8Array?1/127:n instanceof Int16Array?1/32767:1;
  const ix=geo.index?geo.index.array:null,count=ix?ix.length:pos.count,v=[0,0,0,0];
  const at=i=>ix?ix[i]:i;
  let work=0;
  for(let i=0;i+2<count;){
    v[0]=at(i);v[1]=at(i+1);v[2]=at(i+2);let m=3;i+=3;
    if(i+2<count){
      let extra=-1,shared=0;
      for(let j=0;j<3;j++){const w=at(i+j);let hit=false;
        for(let k=0;k<3;k++)if(w===v[k]||!ix&&p[w*3]===p[v[k]*3]&&p[w*3+1]===p[v[k]*3+1]&&p[w*3+2]===p[v[k]*3+2]){hit=true;break;}
        if(hit)shared++;else extra=w;}
      if(shared===2&&extra>=0){v[3]=extra;m=4;}
    }
    if(++work%6000===0)yield;
    let nx=n[v[0]*3]*ns,nz=n[v[0]*3+2]*ns;const L=Math.hypot(nx,nz);
    if(L<.8){if(m===4)i+=3;continue;}
    nx/=L;nz/=L;
    let s0=1e9,s1=-1e9,y0=1e9,y1=-1e9;
    for(let k=0;k<m;k++){const a=v[k]*3,s=-nz*p[a]+nx*p[a+2],y=p[a+1];if(s<s0)s0=s;if(s>s1)s1=s;if(y<y0)y0=y;if(y>y1)y1=y;}
    const wide=s1-s0,tall=y1-y0,w=Math.min(32000,Math.round(wide/(wide>5?Math.round(wide/3.6):1)*200)),h=Math.min(32000,Math.round(tall/(tall>5?Math.round(tall/3.7):1)*200));
    const put=a=>{const b=a*3,o=a*4;out[o]=Math.min(32000,Math.round((-nz*p[b]+nx*p[b+2]-s0)*200));out[o+1]=Math.min(32000,Math.round((y1-p[b+1])*200));out[o+2]=w;out[o+3]=h;};
    for(let k=0;k<m;k++)put(v[k]);
    if(m===4){if(!ix)for(let j=0;j<3;j++)put(i+j);i+=3;}
  }
  if(geo.attributes.glz!==glz)geo.setAttribute("glz",glz);else glz.needsUpdate=true;
  glz.needsUpdate=true;API.measured++;
};

/* 가까운 건물 메시를 찾아 쉬는 틈에 잰다. 가까이용으로 바뀐 지오메트리는 새로 잰다. */
const done=new WeakSet(),tracked=new Set(),box=new T.Vector3();
let G=null,R=null,scanAt=0,parallel=false;
function findMeshes(){
  tracked.clear();
  G.scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.material)return;
    if(Array.isArray(o.material)?o.material.some(m=>mats.has(m)):mats.has(o.material))tracked.add(o);});
}
function distance(o){const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();box.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
  return box.distanceTo(G.camera.position)-g.boundingSphere.radius;}
function measureNear(){
  const range=LOW?70:170;
  for(const o of tracked){const g=o.geometry;
    if(done.has(g)||jobs.has(g)||jobs.size>3||!o.visible||distance(o)>range)continue;
    jobs.add(g);const it=API.measure(g);
    const step=deadline=>{try{do{if(it.next().done){jobs.delete(g);done.add(g);return true;}}while(performance.now()<deadline);}
      catch(e){jobs.delete(g);done.add(g);API.errors++;console.warn("[glass-fx]",e);return true;}return false;};
    if(window.BuildQueue?.slices)BuildQueue.slices("glass "+(o.name||o.id),step,()=>Math.max(1,distance(o)));
    else{const run=()=>{if(!step(performance.now()+3))setTimeout(run,30);};run();}
  }
}

/* NightLights 를 쓰지 않는 유리 재질(200, 300, 67, 70, 72, 58, 223동 등). 아직 그리지 않았으면 바로, 그렸으면 프로그램을 미리 만들어 바꾼다. */
const looked=new WeakSet();
function glassLike(m){
  if(m.isMeshPhongMaterial)return m.shininess>=60&&!!m.map&&!!m.emissiveMap;
  // 중앙도서관(clib), 미술관 U자 유리는 자기 셰이더에 조사한 유리가 이미 있다
  if(!m.isMeshStandardMaterial||/clib/.test(m.customProgramCacheKey()))return false;
  return !!m.map&&(!!m.roughnessMap||!!m.emissiveMap&&m.roughness<.3);
}
function findMaterials(){
  for(const b of G.B||[]){const root=b.mesh;if(!root)continue;
    root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m||looked.has(m)||!usable(m))continue;looked.add(m);
      if(!glassLike(m))continue;
      if(!R.properties.get(m).currentProgram)patch(m,{lo:.30,hi:.38});else Q.push({m,mesh:o});}});}
}
let pending=null,nextAt=0;
function advance(){
  const now=performance.now();
  if(pending){
    if(!pending.program.isReady())return;
    const {m,preview}=pending;pending=null;
    patch(m,{lo:.30,hi:.38});// 같은 셰이더가 캐시에 있으므로 다시 링크하지 않는다
    setTimeout(()=>preview.dispose(),8000);nextAt=now+500;return;
  }
  if(!Q.length||now<nextAt||window.BuildQueue?.pending)return;
  const {m,mesh}=Q.shift();nextAt=now+(parallel?500:3000);
  if(!usable(m))return;
  if(!parallel){patch(m,{lo:.30,hi:.38});return;}
  const preview=Object.create(m);preview._listeners=undefined;preview.userData={...m.userData};
  install(preview,{lo:.30,hi:.38});
  const stand=Object.create(mesh),group=new T.Group();stand.material=preview;group.traverse=f=>f(stand);
  R.compile(group,G.camera,G.scene);
  const program=R.properties.get(preview).currentProgram;
  if(program)pending={m,preview,program};else patch(m,{lo:.30,hi:.38});
}
function tick(){
  if(!G){const g=window.__g;if(!g||!g.scene||!g.renderer||!g.camera)return;G=g;R=g.renderer;parallel=R.extensions.has("KHR_parallel_shader_compile");}
  const sky=window.GFX&&GFX._sky,tier=(window.GFX&&GFX.tier)||"mid";
  const day=sky?sky.day*(1-.35*(sky.k||0)):1;
  U.glU.value.x=day;U.glU.value.y=LOW||tier==="low"||tier==="ultralow"?0:1;U.glU.value.z=tier==="high"?.45:.65;
  const cube=window.Render&&Render.envCube;U.glCube.value=cube||null;U.glCubeOn.value=cube?1:0;
  try{
    const now=performance.now();
    if(now>scanAt){scanAt=now+(now<90000?2500:5000);findMaterials();findMeshes();}
    measureNear();advance();
  }catch(e){if(API.errors++<3)console.warn("[glass-fx]",e);}
}
API.tick=tick;
setInterval(tick,300);
})();
