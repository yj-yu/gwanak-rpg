/* window.Kit. 제작 tools/blender/kit, 형식 project/memory/gwanak-kit.md.
   kit/<묶음>.kit.gz, 정점 20B, 자리 48B. 40m 칸, 거리 3단계.
   묶음별 재질과 WEBGL_multi_draw, 미지원 시 개별 그리기.
   TABLE과 공용 kit/detail.webp (CC0)로 표면 표현.

   Kit.load("street")                       묶음 받기. Promise<묶음 또는 null>
   const b=Kit.batch("street")              자리 모음. b.put("bollard-steel",x,y,z,{yaw,s,size:[w,h,d],c:0xrrggbb,age,q,tilt:[rx,rz],seed}) 을 되풀이하고 b.done()
   b.remove() b.show(bool) b.set(i,{...}) b.hide(i,bool)
   Kit.has("street","bollard-steel")        부품이 있는지(받은 뒤)
   Kit.geometry("street","bollard-steel",0) 다른 모듈이 따로 그릴 때 쓸 BufferGeometry(position, normal, color)
   ?kit=0 끄기, ?kitmd=0 다중 그리기 끄기. 점검 tests/kittest.js */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search);
const API=window.Kit={off:!T||QS.get("kit")==="0",families:{},version:1,quality:0};
const none={put(){return -1;},done(){return this;},remove(){},show(){},set(){},hide(){},n:0,ok:false};
if(API.off){API.load=()=>Promise.resolve(null);API.batch=()=>none;API.has=()=>false;API.geometry=()=>null;API.stats=()=>({off:true});return;}
const SRC=document.currentScript?.src||location.href,V=(/[?&]v=([^&#]+)/.exec(SRC)||[])[1],BASE=new URL("kit/",SRC).href,ver=V?"?v="+V:"";
const lowNow=()=>{const t=window.Render?.tier;return t?t==="low"||t==="ultralow":QS.get("gfx")==="low"||!!window.__isMobile;};
const CELL=40,TABLE_SHIFT=window.MemDiet?.tableShift||10,TW=1<<TABLE_SHIFT,F=12;

/* ───────── 재질 표: 거칠기, 금속, 무늬 층, 무늬 한 장 크기(m) | 결 세기, 명암 세기, 때, 종류 ─────────
   종류 0 보통 1 유리 2 등 3 그림 4 반사띠 5 칠한 쇠 6 맨 쇠 7 돌과 콘크리트 8 물 9 철망 10 차 칠 11 잎 12 녹 없는 금속 13 나무 14 태양광 15 맑은 유리 16 짙은 유리. 순서는 kitlib.py 의 MATS 와 같다 */
const L={flat:0,paint:1,galv:2,brush:3,iron:4,conc:5,gran:6,brick:7,wood:8,fine:9,asph:10,rock:11,soil:12,bark:13,rust:14,plast:15,moss:16,wear:17};
API.LAYERS=L;
const TABLE=[
  [.42,.0,L.paint,.6,.25,.10,.8,5],[.46,.80,L.galv,.40,.12,.20,.5,6],[.26,1,L.brush,.35,.10,.10,.3,12],[.38,.85,L.brush,.6,.06,.06,.4,12],[.70,.45,L.iron,.35,.6,.35,.9,6],
  [.90,0,L.conc,1.3,.7,.45,1,7],[.58,0,L.gran,.7,.2,.6,.6,7],[.86,0,L.brick,1.1,1,.55,.8,7],[.72,0,L.wood,1.1,.5,.5,.7,13],[.50,0,L.fine,.35,.12,.06,.7,0],
  [.90,0,L.fine,.35,.4,.2,.8,0],[.95,0,L.asph,1,.9,.5,.3,7],[.05,0,0,1,0,0,.25,1],[.28,0,L.fine,.6,.05,.08,.5,0],[.90,0,L.rock,1.6,1.1,.45,.4,7],
  [1,0,L.soil,1,1.1,.6,0,7],[.95,0,L.bark,.9,1.2,.5,0,7],[.35,0,0,1,0,0,.1,2],[.34,.0,L.fine,.3,.06,.04,.6,4],[.62,0,0,1,0,0,.35,3],
  [.36,0,0,1,0,0,.6,3],[.09,1,0,1,0,0,.2,12],[.95,.15,L.rust,.6,.8,.7,.4,7],[.45,.9,L.rust,.8,.3,.35,.5,6],[.95,0,L.fine,.12,.5,.2,.6,0],
  [.13,.25,0,1,0,0,.35,14],[.93,0,L.plast,1.8,.5,.3,1,7],[.40,.30,L.paint,1.2,.06,.05,.7,12],[.50,.6,0,1,0,0,.3,9],[.75,0,L.fine,.2,.2,.08,.3,0],
  [.95,0,0,1,0,0,0,0],[.03,0,0,1,0,0,0,8],[1,0,L.moss,.5,1,.6,0,7],[.90,0,L.fine,.2,.1,.05,.2,0],[.78,0,0,1,0,0,0,11],[.24,.10,L.paint,.4,.03,.02,.45,10],
  [.05,0,0,1,0,0,.2,15],[.05,0,0,1,0,0,.2,16]];
const NM=TABLE.length,U={
  uKitM:{value:TABLE.flatMap(r=>[new T.Vector4(...r.slice(0,4)),new T.Vector4(...r.slice(4))])},
  uKitD:{value:null},uKitS:{value:new T.Vector4(0,0,0,0)},uKitT:{value:0}};// 밤, 젖음, 눈, 결 받았는지
API.uniforms=U;

/* ───────── 셰이더 ───────── */
const VERT=`
uniform highp sampler2D uKitI;uniform highp usampler2D uKitO;uniform int uKitBase;uniform float uKitT;uniform vec4 uKitM[${NM*2}];
attribute vec4 aP;attribute vec4 aN;attribute vec4 aC;attribute vec2 aT;
flat varying vec4 vKa;flat varying vec4 vKb;varying vec4 vKc;varying vec4 vKp;varying vec4 vKn;varying vec3 vKu;
vec3 kitPos,kitNor;
vec3 kitTurn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void kitLoad(){
#ifdef KIT_MD
  int first=int(texelFetch(uKitO,ivec2((uKitBase+gl_DrawID)&${TW-1},(uKitBase+gl_DrawID)>>${TABLE_SHIFT}),0).r)+gl_InstanceID;
#else
  int first=uKitBase+gl_InstanceID;
#endif
  int id=int(texelFetch(uKitO,ivec2(first&${TW-1},first>>${TABLE_SHIFT}),0).r)*3;
  vec4 a=texelFetch(uKitI,ivec2(id&${TW-1},id>>${TABLE_SHIFT}),0),b=texelFetch(uKitI,ivec2((id+1)&${TW-1},(id+1)>>${TABLE_SHIFT}),0),c=texelFetch(uKitI,ivec2((id+2)&${TW-1},(id+2)>>${TABLE_SHIFT}),0);
  int m=int(aP.w+.5),misc=int(a.w+.5);bool tint=m>=16384;m=m&16383;float ay=float(m>>6)/255.;m=m&63;
  int mode=(misc>>14)&3;vec3 p=aP.xyz*(b.w/32767.),n=aN.xyz;
  if(mode==0){p*=c.xyz;n=normalize(n/c.xyz);}
  else if(mode==2&&c.z<0.){p.x+=(aT.x-.5)*c.x;p.y=p.y*-c.z+aT.y*c.y;}// 음수는 높이 배율
  else{
    if(mode==1){p.yz*=c.yz;p.x+=(aT.x-.5)*c.x;}
    else{p.x+=(aT.x-.5)*c.x;p.y+=aT.y*c.y;if(mode==3)p.z+=(ay-.5)*c.z;else p.z*=c.z;}
  }
  vec4 q=vec4(b.xyz,sqrt(max(0.,1.-dot(b.xyz,b.xyz))));
  kitPos=kitTurn(q,p)+a.xyz;kitNor=kitTurn(q,n);
  if(uKitM[m*2+1].w==11.){float h=max(p.y,0.),t=uKitT*1.7+a.x*.31+a.z*.23;kitPos.xz+=vec2(sin(t)+.4*sin(t*2.7+p.x*3.),cos(t*.83)+.3*sin(t*3.1+p.z*3.))*min(h*h*.035+h*.006,.12);}// 잎은 바람에 흔들린다
  vec3 col=aC.rgb*aC.rgb*(aC.rgb*.305306+.682171)+aC.rgb*.0125228;
  if(tint){int k=int(c.w);vec3 t=vec3(float((k>>16)&255),float((k>>8)&255),float(k&255))/255.;col*=t*t*(t*.305306+.682171)+t*.0125228;}
  float seed=float(misc&255)/256.,age=float((misc>>8)&63)/63.;
  vKa=uKitM[m*2];vKb=uKitM[m*2+1];vKc=vec4(col,aC.w);vKp=vec4(p,aN.w*.5+.5);vKn=vec4(n,floor(age*63.)+seed);
  vKu=vec3(mode==0?aT:vec2(0.),((misc>>16)&1)==1?9.:p.y);
}`;
const FRAG=`
uniform highp sampler2DArray uKitD;uniform vec4 uKitS;
#ifdef KIT_ATLAS
uniform sampler2D uKitA;
#endif
flat varying vec4 vKa;flat varying vec4 vKb;varying vec4 vKc;varying vec4 vKp;varying vec4 vKn;varying vec3 vKu;
float kR,kM,kO,kE;vec3 kC;vec2 kB,kX,kY;
float kitNoise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void kitSurface(){
  float kind=vKb.w,wear=vKc.a,seed=fract(vKn.w),age=floor(vKn.w)/63.,dist=length(vViewPosition);
  vec3 c=vKc.rgb,n=normalize(vKn.xyz),an=abs(n);
  kR=vKa.x;kM=vKa.y;kO=vKp.w;kE=0.;kB=vec2(0.);
  vec3 dx=dFdx(vKp.xyz),dy=dFdy(vKp.xyz);vec2 uv;
  if(an.y>an.x&&an.y>an.z){uv=vKp.xz;kX=dx.xz;kY=dy.xz;}else if(an.x>an.z){uv=vKp.zy;kX=dx.zy;kY=dy.zy;}else{uv=vKp.xy;kX=dx.xy;kY=dy.xy;}
#ifdef KIT_ATLAS
  if(kind==3.||kind==11.){vec4 t=texture2D(uKitA,vKu.xy);if(t.a<.5)discard;c*=t.rgb;}
#endif
  if(kind==9.){
    vec2 g=uv/.055;g=vec2(g.x+g.y,g.x-g.y);vec2 f=abs(fract(g)-.5),aa=fwidth(g);
    float wire=max(smoothstep(.44-aa.x,.44+aa.x*.5,f.x),smoothstep(.44-aa.y,.44+aa.y*.5,f.y)),far=smoothstep(.25,.7,max(aa.x,aa.y));
    if(mix(wire,.30,far)<mix(.5,kitNoise(gl_FragCoord.xy),far))discard;
  }
  float near=0.;vec3 d=vec3(.5),w=vec3(.36,.5,.5);
#ifndef KIT_LOW
  near=(1.-smoothstep(26.,58.,dist))*uKitS.w;
  if(near>.004){
    float k=1./vKa.w;d=mix(d,textureGrad(uKitD,vec3(uv*k+seed*7.31,vKa.z),kX*k,kY*k).rgb,near);
    w=mix(w,textureGrad(uKitD,vec3(uv*.62+seed*3.7,17.),kX*.62,kY*.62).rgb,near);
    kB=(d.xy-.5)*2.*vKb.x;
  }
#endif
  float g=(d.z-.5)*2.;c*=1.+g*vKb.y;kR=clamp(kR-g*.10*step(.001,vKa.z),.04,1.);
  float up=smoothstep(.55,.95,n.y),side=1.-an.y,low=exp(-max(vKu.z,0.)*6.5)*side;
  if(kind==5.||kind==10.){
    float e=smoothstep(.50,.78,wear*(.30+.62*age)+(w.z-.5)*.75)*(kind==10.?.25:1.);
    c=mix(c,mix(vec3(.17,.125,.095),vec3(.30,.29,.28),step(.62,seed)),e*.8);kR=mix(kR,.7,e);kM=mix(kM,.45,e);
  }
  if(kind==5.||kind==6.){
    float r=smoothstep(.60,.86,w.y*.62+low*.34+wear*.16+age*.30-.14)*(kind==6.?.55:.8);
    c=mix(c,vec3(.200,.088,.036)*(.7+.6*w.z),r*.75);kR=mix(kR,.93,r);kM*=1.-r*.85;
  }
  if(kind==7.)c*=1.+wear*.16;
#ifndef KIT_IN
  if(kind==13.)c=mix(c,vec3(dot(c,vec3(.33)))*1.12,age*.55*(.5+.5*up));// 나무가 볕에 바램
#endif
  float dirt=vKb.z*((1.-kO)*.50+low*(.30+.55*w.y)+side*smoothstep(.50,.86,w.x)*(kind==7.?.42:.24)+up*.20*w.y)*(.50+.85*age);
#ifdef KIT_IN
  dirt=vKb.z*(1.-kO)*.30*(.3+age);// 실내: 빗물 자국도 땅에서 튄 흙도 없다. 구석의 손때만
#endif
  dirt=clamp(dirt,0.,.72);c=mix(c,c*.30+vec3(.030,.025,.018),dirt);kR=mix(kR,.94,dirt*.9);kM*=1.-dirt*.7;
  if(kind==1.){c=vec3(.012,.016,.018)+c*.10;kR=.045+.25*dirt;}
  if(kind>14.5){c=mix(kind==15.?vec3(.030,.040,.040):vec3(.010,.012,.014),c*.25,.4);kR=.04+.3*dirt;}
  if(kind==14.){vec2 q=uv/.158,f=abs(fract(q)-.5),aa=fwidth(q);float ln=max(smoothstep(.485-aa.x,.485+aa.x,f.x),smoothstep(.485-aa.y,.485+aa.y,f.y))*(1.-smoothstep(.4,1.,max(aa.x,aa.y)));c=mix(c,vec3(.32,.34,.36),ln*.6);}
  if(kind==2.)kE=uKitS.x*2.2+.06;
  if(kind==4.)kE=uKitS.x*.10;
  float pores=kind==7.||kind==13.?1.:.35;c*=1.-uKitS.y*.42*pores;kR=mix(kR,mix(.32,.10,up),uKitS.y*(1.-.45*pores)*step(.05,kR));
  float cover=uKitS.z*smoothstep(.42,.82,n.y+(w.y-.5)*.3);c=mix(c,vec3(.80,.84,.90),cover);kR=mix(kR,.75,cover);kM*=1.-cover;
  kC=c;
}`;
const FRAG_NORMAL=`#include <normal_fragment_maps>
#ifndef KIT_LOW
if(dot(kB,kB)>1e-6){
  vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition),a1=cross(q1,normal),a0=cross(normal,q0);
  vec3 kt=a1*kX.x+a0*kY.x,kb=a1*kX.y+a0*kY.y;float dt=max(dot(kt,kt),dot(kb,kb));float s=dt==0.?0.:inversesqrt(dt);
  normal=normalize(normal-(kt*kB.x+kb*kB.y)*s);
}
#endif`;
const GLS=new WeakMap();
function prepareGL(r){// 렌더러마다 한 번. 다중 그리기 확장을 돌려준다
  if(GLS.has(r))return GLS.get(r);const gl=r.getContext(),MD=QS.get("kitmd")!=="0"?gl.getExtension("WEBGL_multi_draw"):null;GLS.set(r,MD);
  if(!MD)return null;
  // three.js r160 은 셰이더 첫 줄에 확장 선언을 넣을 자리가 없어, KIT_MD 셰이더만 넘기기 직전에 선언을 맨 앞으로 옮긴다
  const put=gl.shaderSource;gl.shaderSource=function(s,t){return put.call(gl,s,t.indexOf("#define KIT_MD")<0?t:t.replace("#version 300 es\n","#version 300 es\n#extension GL_ANGLE_multi_draw : require\n"));};
  return MD;
}
/* WORLD는 캠퍼스, API.stage는 실내. eye는 그림자 기준점, extend는 실내 조명. */
const WORLD={world:true,r:null,md:null,U,eye:new T.Vector3(),low:lowNow,extend:null,key:""};
function hook(m,f,depth,clear){
  const S=f.stage,MD=S.md,low=f.low,key=`kit4|${S.world?"":"i"}${depth?"d":""}${clear?"c":""}${low?"L":""}${MD?"M":""}${f.atlas?"A":""}${depth?"":S.key}`;
  m.defines=Object.assign(m.defines||{},S.world?{}:{KIT_IN:1},MD?{KIT_MD:1}:{},low?{KIT_LOW:1}:{},f.atlas?{KIT_ATLAS:1}:{});
  m.userData.gwTree=1;m.userData.gpKind="kit";
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,S.U,{uKitI:f.uI,uKitO:depth?f.uOs:f.uO,uKitA:f.uA});
    sh.vertexShader=VERT+"\n"+sh.vertexShader.replace("#include <uv_vertex>","kitLoad();\n#include <uv_vertex>").replace("#include <beginnormal_vertex>","vec3 objectNormal=kitNor;").replace("#include <begin_vertex>","vec3 transformed=kitPos;");
    if(depth){
      sh.fragmentShader=(f.atlas?"uniform sampler2D uKitA;\n":"")+"flat varying vec4 vKb;varying vec4 vKp;varying vec3 vKu;\n"+sh.fragmentShader.replace("#include <map_fragment>",
        `#include <map_fragment>\n${f.atlas?"if(vKb.w==3.||vKb.w==11.){if(texture2D(uKitA,vKu.xy).a<.5)discard;}":""}\nif(vKb.w==9.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>.3)discard;`);
      return;
    }
    const spot=low?"#include <lights_lambert_pars_fragment>":"#include <common>";// vViewPosition 이 선언된 바로 뒤
    let fs=sh.fragmentShader.replace(spot,spot+"\n"+FRAG)
      .replace("#include <color_fragment>","#include <color_fragment>\nkitSurface();diffuseColor.rgb*=kC;")
      .replace("#include <normal_fragment_maps>",FRAG_NORMAL)
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vKc.rgb*kE;");
    // 비치는 유리: 비스듬할수록 하늘을 더 비추고 덜 비친다
    if(clear)fs=fs.replace("#include <opaque_fragment>",`{float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);diffuseColor.a=clamp((vKb.w==16.?.62:.20)+f*.7+.35*(1.-kO)*0.,0.,.96);}\n#include <opaque_fragment>`);
    if(!low)fs=fs.replace("#include <roughnessmap_fragment>","float roughnessFactor=kR;").replace("#include <metalnessmap_fragment>","float metalnessFactor=kM;")
      .replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\nif(vKb.w==1.||vKb.w>14.5)material.specularColor=vec3(.085,.10,.105);else if(vKb.w==10.)material.specularColor=max(material.specularColor,vec3(.055));");
    fs=fs.replace("#include <aomap_fragment>",`#include <aomap_fragment>
{float ao=mix(1.,kO,.92);reflectedLight.indirectDiffuse*=ao;reflectedLight.directDiffuse*=mix(1.,ao,.35);
#if defined(KIT_LOW)&&NUM_HEMI_LIGHTS>0
{// 저품질은 환경맵이 없다: 하늘빛과 땅빛을 반사 방향으로 섞어 쇠와 칠에 빛이 걸리게 한다
  vec3 v=normalize(vViewPosition),rv=inverseTransformDirection(reflect(-v,normal),viewMatrix);float fr=pow(1.-saturate(dot(normal,v)),5.),sh=1.-kR;
  vec3 sky=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,smoothstep(-.25-.5*kR,.25+.5*kR,rv.y)),f0=mix(vec3(vKb.w==1.||vKb.w>14.5?.09:.04),kC,kM);
  reflectedLight.directDiffuse*=1.-kM*.75;reflectedLight.indirectDiffuse*=1.-kM*.75;
#ifdef KIT_IN
  totalEmissiveRadiance+=sky*(f0+(max(vec3(sh),f0)-f0)*fr)*RECIPROCAL_PI*.7*ao;// 방 안의 반구등은 아바타용이라 밝다
#else
  totalEmissiveRadiance+=sky*(f0+(max(vec3(sh),f0)-f0)*fr)*RECIPROCAL_PI*2.6*ao;
#endif
}
#endif
#if defined(STANDARD)
reflectedLight.indirectSpecular*=clamp(pow(saturate(dot(geometryNormal,geometryViewDir))+ao,exp2(-16.*kR-1.))-1.+ao,0.,1.);
#endif
}`);
    sh.fragmentShader=fs;S.extend?.(sh);
  };
  m.customProgramCacheKey=()=>key;return m;
}

/* ───────── 묶음 받기 ───────── */
async function unzip(buf){
  const h=new Uint8Array(buf,0,2);if(h[0]!==0x1f||h[1]!==0x8b)return buf;
  // The reader owns buf. Let the decoder consume that buffer directly.
  if(window.DecompressionStream){
    const input=new ReadableStream({start(c){c.enqueue(new Uint8Array(buf));c.close();}});
    return new Response(input.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  }
  if(!window.pako)await new Promise((ok,no)=>{const s=document.createElement("script");s.src=new URL("vendor/pako-inflate.min.js",SRC).href;s.onload=ok;s.onerror=no;document.head.appendChild(s);});
  const o=pako.ungzip?pako.ungzip(new Uint8Array(buf)):pako.inflate(new Uint8Array(buf));
  return !o.byteOffset&&o.byteLength===o.buffer.byteLength?o.buffer:o.buffer.slice(o.byteOffset,o.byteOffset+o.byteLength);
}
function parse(buf){
  const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x3154494b)throw new Error("Kit: 머리가 다름");
  const n=dv.getUint32(4,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,n))),o=8+n,nv=J.nv;
  const P=new Int16Array(nv*4),N=new Int8Array(nv*4),C=new Uint8Array(nv*4),X=new Uint16Array(nv*2);
  // Five words per vertex, preserving signed and normalised bytes.
  const words=(o&3)===2?new Uint32Array(buf.slice(o,o+nv*20),0,nv*5):new Uint32Array(buf,o,nv*5);
  const pos=new Uint32Array(P.buffer),nor=new Uint32Array(N.buffer);
  const col=new Uint32Array(C.buffer),aux=new Uint32Array(X.buffer);
  for(let v=0,i=0;v<nv;v++,i+=5){
    pos[v*2]=words[i];pos[v*2+1]=words[i+1];
    nor[v]=words[i+2];col[v]=words[i+3];aux[v]=words[i+4];
  }
  const idx=J.wide?new Uint32Array(buf.slice(o+nv*20)):new Uint16Array(buf.slice(o+nv*20));
  return {J,P,N,C,X,idx};
}

const qmul=(ax,ay,az,aw,bx,by,bz,bw)=>_q.set(
  aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,
  aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz);
const _q=new T.Quaternion(),_m=new T.Matrix4(),_v=new T.Vector3(),_v2=new T.Vector3(),_p=new Float64Array(24),_dir=new T.Vector3();
class ClearMesh extends T.Mesh{
  constructor(f){super(f.geo,f.glass);this.fam=f;this.name="kit-"+f.name+"-glass";this.frustumCulled=false;this.matrixAutoUpdate=false;this.receiveShadow=true;this.renderOrder=2;this.userData.kit=1;this.userData.__pfDone=1;}
  raycast(){}
  onAfterRender(r,s,cam,g,mat){this.fam.draw(r,mat,this.fam.main,true);}
}
class KitMesh extends T.Mesh{
  constructor(f){super(f.geo,f.mat);this.fam=f;this.name="kit-"+f.name;this.frustumCulled=false;this.matrixAutoUpdate=false;this.castShadow=f.cast;this.receiveShadow=true;this.customDepthMaterial=f.depth;this.userData.kit=1;this.userData.__pfDone=1;}
  raycast(){}
  onBeforeRender(r,s,cam){this.fam.list(r,cam,this.fam.main,false);}
  onAfterRender(r,s,cam,g,mat){this.fam.draw(r,mat,this.fam.main);}
  onBeforeShadow(r,o,cam,scam){this.fam.list(r,scam,this.fam.shade,true);}
  onAfterShadow(r,o,cam,scam,g,mat){this.fam.draw(r,mat,this.fam.shade);}
}
// 쓰는 행만 갱신한다. Three의 전체 업로드는 512px 제한 기기에서 매번 경고한다.
function putTable(r,t,used,diff){
  const p=r.properties.get(t),w=p.__webglTexture;if(!w||t.version!==p.__version){t.needsUpdate=true;return;}
  if(!diff)return;
  const gl=r.getContext(),A=t.image.data,H=Math.min(t.image.height,Math.ceil(used/TW));r.state.activeTexture(gl.TEXTURE0);r.state.bindTexture(gl.TEXTURE_2D,w);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,Math.min(used,TW),H,gl.RED_INTEGER,gl.UNSIGNED_INT,A,0);}
const table=n=>{const t=new T.DataTexture(new Uint32Array(n),TW,n/TW,T.RedIntegerFormat,T.UnsignedIntType);t.needsUpdate=true;return t;};
// kit-roof 도 높이를 바꾼 뒤 push 한다. 같은 줄을 여러 번 고쳐도 한 번만 기억한다.
class ChangedRows{
  constructor(height){this.rows=new Uint8Array(height);this.length=0;this.lo=0;this.hi=0;}
  push(i){
    const a=Math.floor(i*3/TW),b=Math.floor((i*3+2)/TW),r=this.rows;
    if(!this.length)this.lo=this.hi=i;
    else if(this.length===1){if(i<this.lo)this.lo=i;if(i>this.hi)this.hi=i;}
    if(!r[a]){r[a]=1;this.length++;}
    if(!r[b]){r[b]=1;this.length++;}
  }
}
// list() writes all selected ids into the pass texture before returning.
let viewIds,viewSlots;
// Only intersecting frustum planes need a second test per instance.
const clipPlanes=new Uint8Array(6);
// The street, roof and vehicle families usually share a camera. A room or
// shadow pass can interrupt them, so compare both matrices by value.
const clipProjection=new T.Matrix4(),clipView=new T.Matrix4();
let clipMargin;
function viewPlanes(cam){
  const projection=cam.projectionMatrix,view=cam.matrixWorldInverse,k=cam.isPerspectiveCamera?.955:.97;
  if(k===clipMargin&&clipView.equals(view)&&clipProjection.equals(projection))return;
  clipMargin=k;clipView.copy(view);clipProjection.copy(projection);
  const M=_m.copy(projection).elements;
  for(let j=0;j<16;j+=4){M[j]*=k;M[j+1]*=k;}
  _m.multiply(view);
  let np=0;
  for(let i=0;i<6;i++){
    const a=i>>1,s=i&1?-1:1;
    const A=M[3]+s*M[a],B=M[7]+s*M[4+a],C=M[11]+s*M[8+a],D=M[15]+s*M[12+a],l=Math.hypot(A,B,C)||1;
    _p[np++]=A/l;_p[np++]=B/l;_p[np++]=C/l;_p[np++]=D/l;
  }
}
// Standalone meshes need raw parts or a lossless CPU reader.
function worldSource(D,g,hold){
  const data={J:D.J};
  for(const [k,a] of [["P",g.attributes.position],["N",g.attributes.normal],["C",g.attributes.aC],["X",g.attributes.aT],["idx",g.index]]){
    const source=hold(a);
    if(source)Object.defineProperty(data,k,{enumerable:true,get:source.read.bind(source)});
    else data[k]=D[k];
  }
  return data;
}
class Family{
  constructor(name,D,stage=WORLD){
    this.name=name;this.D=D;this.stage=stage;this.low=stage.low();this.parts=D.J.parts;this.idx=new Map(D.J.parts.map((p,i)=>[p.id,i]));this.cast=D.J.parts.some(p=>p.cast);this.hasClear=D.J.parts.some(p=>p.lods.some(l=>l[4]));
    for(const p of this.parts){const b=p.box;p.mode={"":0,x:1,xy:2,xyz:3}[p.s||""];if(p.mode>1){const L=p.lods[p.lods.length-1];p.ly=[0,0];for(let v=L[2];v<L[2]+L[3];v++){const y=D.P[v*4+1]/32767*p.e;if(y<p.ly[0])p.ly[0]=y;if(y>p.ly[1])p.ly[1]=y;}}/* 늘어나는 몫(anchor)을 뺀 국소 높이 */p.c=[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2];p.r=Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])/2;}
    const g=this.geo=new T.BufferGeometry(),P=new T.BufferAttribute(D.P,4),N=new T.BufferAttribute(D.N,4,true);
    g.setAttribute("position",P);g.setAttribute("aP",P);g.setAttribute("normal",N);g.setAttribute("aN",N);g.setAttribute("aC",new T.BufferAttribute(D.C,4,true));g.setAttribute("aT",new T.BufferAttribute(D.X,2,true));
    g.setIndex(new T.BufferAttribute(D.idx,1));g.setDrawRange(0,0);g.boundingSphere=new T.Sphere(new T.Vector3(),1e6);g.boundingBox=new T.Box3();
    this.type=D.idx.BYTES_PER_ELEMENT===4?5125:5123;this.bytes=D.idx.BYTES_PER_ELEMENT;
    const hold=stage.world&&window.MemDiet?.staticSource;
    if(hold)this.D=worldSource(D,g,hold);
    this.n=0;this.cap=0;this.free=[];this.cells=new Map();this.stamp=1;this.uI={value:null};this.uA={value:null};this.atlas=!!D.J.atlas;
    this.main=this.pass();this.shade=this.pass();this.uO=this.main.u;this.uOs=this.shade.u;this.grow(stage.world?256:1);
  }
  pass(){
    const size=this.stage.world?TW*2:TW;
    return {u:{value:table(size)},draws:0,tris:0,inst:0,stamp:-1,pos:new T.Vector3(1e9,0,0),dir:new T.Vector3(),fov:0,frame:-1,size};
  }
  // 품질 단계에 맞는 재질 한 벌: [불투명, 그림자, 비치는 유리]
  materials(){
    const low=this.low=this.stage.low(),g={transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true};
    const mat=hook(low?new T.MeshLambertMaterial():new T.MeshStandardMaterial({envMapIntensity:1}),this,false),depth=hook(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),this,true);mat.name="kit-"+this.name;
    const glass=this.hasClear?hook(low?new T.MeshLambertMaterial(g):new T.MeshStandardMaterial(g),this,false,true):null;if(glass)glass.name=mat.name+"-glass";return [mat,depth,glass];
  }
  wear([mat,depth,glass]){
    const old=[this.mat,this.depth,this.glass];this.mat=mat;this.depth=depth;this.glass=glass;
    if(this.mesh){this.mesh.material=mat;this.mesh.customDepthMaterial=depth;if(this.mesh2)this.mesh2.material=glass;}
    for(const m of old)m?.dispose();this.stamp++;
  }
  mount(scene){if(this.mesh)return;this.wear(this.materials());this.mesh=new KitMesh(this);if(this.hasClear)this.mesh2=new ClearMesh(this);if(this.atlas&&!this.stage.deferAtlas?.(this,loadAtlas))loadAtlas(this);
    if(!this.stage.world){scene.add(this.mesh);if(this.mesh2)scene.add(this.mesh2);this.shown=true;this.stamp++;return;}// 방은 열 때 가림막이 있으니 바로 건다
    warm(this,[this.mat,this.depth,this.glass],scene,()=>{scene.add(this.mesh);if(this.mesh2)scene.add(this.mesh2);this.shown=true;this.stamp++;});}
  // Approximate the first batch, then grow between the same boundaries
  // as normal incremental placement. Only empty batches can opt in.
  reserve(n){
    if(this.n||n<=this.cap)return;
    const rows=this.uI.value.image.height;
    this.grow(n);this.baseRows=rows;
  }
  grow(n){
    if(n<=this.cap)return;
    // Grow geometrically for individual additions. Larger up-front reservations
    // already specify their upper bound and need only the final row rounded up.
    let cap=Math.max(this.cap*2,n);
    if(this.baseRows){
      // After reaching an old boundary, use a half step before doubling.
      const now=this.uI.value.image.height;
      let h=this.baseRows;
      while(h<now)h*=2;
      if(h===now)h+=Math.ceil(h/2);
      cap=Math.max(n,Math.floor(h*TW/3));
    }else if(this.stage.world&&(this.low||window.__isMobile)&&n===this.cap+1&&
      this.cap>=2048&&this.cap<8192&&(this.name==="green"||this.name==="street")){
      // Let small loads grow normally. Street props then fit in 8K slots.
      // Foliage can keep growing to 16K without jumping straight to 21K.
      if(TW>256)this.baseRows=this.uI.value.image.height;
      cap=TW>256&&this.name==="green"?Math.floor(32768/3):8192;
    }
    const H=Math.ceil(cap*3/TW),a=new Float32Array(TW*H*4);if(this.rows)a.set(this.rows);this.rows=a;this.cap=Math.floor(TW*H/3);
    const g=(A,Ty,k)=>{const b=new Ty(this.cap*k);if(A)b.set(A);return b;};
    this.ball=g(this.ball,Float32Array,4);this.part=g(this.part,this.parts.length<=256?Uint8Array:Uint16Array,1);this.lim=g(this.lim,Float32Array,3);this.on=g(this.on,Uint8Array,1);this.home=g(this.home,Int32Array,1);
    // The camera frequently evicts entire rail batches. Other families pay no storage cost.
    if(this.name==="rail")this.slot=g(this.slot,Uint16Array,1);
    this.uI.value?.dispose();const t=this.uI.value=new T.DataTexture(a,TW,H,T.RGBAFormat,T.FloatType);t.needsUpdate=true;this.dirty=new ChangedRows(H);
  }
  // 바뀐 줄만 올린다
  flush(r){
    const t=this.uI.value,d=this.dirty;if(!d.length)return;
    const single=d.length===1,Y=d.rows,p=r.properties.get(t),w=p.__webglTexture;d.length=0;
    if(!w||t.version!==p.__version){t.needsUpdate=true;Y.fill(0);return;}
    // 새 부품은 빈자리에 흩어져 들어간다. 처음과 끝 사이를 통째로 올리면 매번 2MB 라, 바뀐 줄끼리만 이어 올린다
    const gl=r.getContext();
    r.state.activeTexture(gl.TEXTURE0);r.state.bindTexture(gl.TEXTURE_2D,w);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    // A single row needs no stride setting or staging buffer. One slot
    // occupies three RGBA texels, and the WebGL source offset is in floats.
    if(single){
      const first=d.lo*3,y=Math.floor(first/TW);Y[y]=0;
      gl.texSubImage2D(gl.TEXTURE_2D,0,first%TW,y,(d.hi-d.lo+1)*3,1,gl.RGBA,gl.FLOAT,this.rows,first*4);
      return;
    }
    for(let y=0;y<Y.length;y++){
      if(!Y[y])continue;
      const start=y;Y[y]=0;
      while(Y[y+1]||Y[y+2]){y+=Y[y+1]?1:2;Y[y]=0;}
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,start,TW,y-start+1,gl.RGBA,gl.FLOAT,this.rows,start*TW*4);
    }
  }
  // Fixed plants keep their position and scale when only the tint changes.
  tintIfSame(i,id,color,far){
    if(i==null||i<0||i>=this.n||this.idx.get(id)!==this.part[i])return false;
    // Distance is CPU-only. A growing range must also expand the cell culling bound.
    const l=i*3+2;
    if(far!=null&&Math.fround(far)!==this.lim[l]){
      this.lim[l]=far;const cell=this.cells.get(this.home[i]);
      if(cell&&cell.end<this.lim[l])cell.end=this.lim[l];
      this.stamp++;
    }
    const j=i*F+11,c=color??0xffffff;
    if(this.rows[j]!==c){this.rows[j]=c;this.dirty.push(i);}
    return true;
  }
  write(i,k,x,y,z,o){
    // Preserve the original transform precedence without building temporary arrays.
    const p=this.parts[k],R=this.rows,a=i*F,q=o.q;
    let rx,ry,rz,rw,sx,sy,sz;
    const scale=o.size||(Array.isArray(o.s)?o.s:null);
    if(scale){sx=scale[0];sy=scale[1];sz=scale[2];}
    else{sx=o.s??1;sy=sz=p.mode?1:sx;}
    if(q){rx=q[0];ry=q[1];rz=q[2];rw=q[3];}
    else if(o.m){
      o.m.decompose(_v,_q,_v2);x=_v.x;y=_v.y;z=_v.z;
      rx=_q.x;ry=_q.y;rz=_q.z;rw=_q.w;
      if(o.s==null&&!o.size){sx=_v2.x;sy=_v2.y;sz=_v2.z;}
    }else{
      const h=(o.yaw||0)/2,sn=Math.sin(h),cs=Math.cos(h);
      if(o.tilt){
        // Apply the world tilt after yaw. Read the first product before reusing _q.
        const a=o.tilt[0]/2,c=o.tilt[1]/2;
        qmul(Math.sin(a),0,0,Math.cos(a),0,0,Math.sin(c),Math.cos(c));
        qmul(_q.x,_q.y,_q.z,_q.w,0,sn,0,cs);
        rx=_q.x;ry=_q.y;rz=_q.z;rw=_q.w;
      }else{rx=rz=0;ry=sn;rw=cs;}
    }
    const f=rw<0?-1:1,l=Math.hypot(rx,ry,rz,rw)||1;
    const seed=o.seed!=null?o.seed&255:(Math.imul(Math.round(x*31)^Math.round(z*17),0x9E3779B1)>>>24),age=Math.max(0,Math.min(63,Math.round((o.age??(.25+seed/256*.5))*63)));
    R[a]=x;R[a+1]=y;R[a+2]=z;R[a+3]=seed|age<<8|p.mode<<14|(o.wall?65536:0);R[a+4]=rx/l*f;R[a+5]=ry/l*f;R[a+6]=rz/l*f;R[a+7]=p.e;
    R[a+8]=sx;R[a+9]=sy;R[a+10]=sz;R[a+11]=o.c==null?0xffffff:o.c;
    // 공: 가운데와 반지름
    let cx,cy,cz,r;if(p.mode===0){cx=p.c[0]*sx;cy=p.c[1]*sy;cz=p.c[2]*sz;r=p.r*Math.max(sx,sy,sz);}
    else if(p.mode===1){cx=0;cy=p.c[1]*sy;cz=p.c[2]*sz;r=Math.hypot(sx/2+.05,(p.box[4]-p.box[1])/2*sy,(p.box[5]-p.box[2])/2*sz);}
    else{const v=p.mode===2&&sz<0?-sz:1,lo=Math.min(0,sy)+p.ly[0]*v,hi=Math.max(0,sy)+p.ly[1]*v;cx=0;cy=(lo+hi)/2;cz=0;r=Math.hypot(sx/2+.12,(hi-lo)/2+.12,p.mode===3?sz/2+.12:(p.box[5]-p.box[2])*Math.abs(sz));}
    const qx=R[a+4],qy=R[a+5],qz=R[a+6],qw=Math.sqrt(Math.max(0,1-qx*qx-qy*qy-qz*qz)),ux=qy*cz-qz*cy+qw*cx,uy=qz*cx-qx*cz+qw*cy,uz=qx*cy-qy*cx+qw*cz;
    const B=this.ball,b=i*4;B[b]=x+cx+2*(qy*uz-qz*uy);B[b+1]=y+cy+2*(qz*ux-qx*uz);B[b+2]=z+cz+2*(qx*uy-qy*ux);B[b+3]=r;
    const s=Math.sqrt(2*r);this.lim[i*3]=Math.max(4,10*s);this.lim[i*3+1]=Math.max(11,26*s);this.lim[i*3+2]=o.far||p.far||Math.min(1400,Math.max(60,360*r*2));
    this.part[i]=k;this.dirty.push(i);
  }
  cell(i){
    const b=i*4,B=this.ball,key=Math.floor(B[b]/CELL)*8192+Math.floor(B[b+2]/CELL);
    const r=B[b+3],end=this.lim[i*3+2],c=this.cells.get(key);
    this.home[i]=key;
    // One box per cell. Keep the first ID without reserving a full list.
    if(!c){
      const x=B[b],y=B[b+1],z=B[b+2];
      this.cells.set(key,{key,ids:[i],box:[x-r,y-r,z-r,x+r,y+r,z+r],end});
      if(this.slot)this.slot[i]=0;
      return;
    }
    if(this.slot)this.slot[i]=c.ids.length;
    c.ids.push(i);
    const box=c.box;
    for(let a=0;a<3;a++){
      const lo=B[b+a]-r,hi=B[b+a]+r;
      if(lo<box[a])box[a]=lo;
      if(hi>box[a+3])box[a+3]=hi;
    }
    if(end>c.end)c.end=end;
  }
  drop(i){
    const c=this.cells.get(this.home[i]);
    if(c){
      const a=c.ids,s=this.slot;
      // Verify the slot before use, including cells larger than a Uint16 index.
      const k=s&&a[s[i]]===i?s[i]:a.indexOf(i);
      if(k>=0){const last=a[a.length-1];a[k]=last;if(s)s[last]=k;a.pop();}
      if(!a.length)this.cells.delete(c.key);
    }
    this.on[i]=0;this.free.push(i);this.stamp++;
  }
  add(k,x,y,z,o){this.needPart?.(k);let i;if(this.free.length)i=this.free.pop();else{i=this.n++;if(this.n>this.cap)this.grow(this.n);}this.write(i,k,x,y,z,o);this.on[i]=1;this.cell(i);this.stamp++;return i;}
  // 카메라에 보이는 자리를 부품과 단계별로 늘어놓는다. 조금 넓게 잡아 카메라가 살짝 움직인 동안은 다시 쓴다
  list(r,cam,o,shadow){
    this.flush(r);if(!shadow)this.stage.U.uKitT.value=performance.now()/1000%3600;const e=cam.matrixWorld.elements,px=e[12],py=e[13],pz=e[14];_dir.set(e[8],e[9],e[10]);
    const pe=cam.projectionMatrix.elements,zoom=pe[5],keep=shadow?1.5:.35;
    if(o.stamp===this.stamp&&o.zoom===zoom&&o.sx===pe[0]&&o.pos.distanceToSquared(_v.set(px,py,pz))<keep*keep&&o.dir.dot(_dir)>.99985)return;
    o.stamp=this.stamp;o.zoom=zoom;o.sx=pe[0];o.pos.set(px,py,pz);o.dir.copy(_dir);
    viewPlanes(cam);
    const eye=shadow?this.stage.eye:_v.set(px,py,pz),ex=eye.x,ey=eye.y,ez=eye.z;
    const Q=shadow?1:(cam.isPerspectiveCamera?zoom/1.732:1)*(API.quality||(this.low?.72:1.15)),Q2=Q*Q,E2=(this.low?.6:1)**2*(shadow?1:Math.min(2.2,Math.max(1,zoom/1.732))**2),pad=shadow?1.5:.6;
    const slots=this.parts.length*3,cnt=this._cnt&&this._cnt.length===slots?this._cnt.fill(0):(this._cnt=new Uint32Array(slots));
    let ids=viewIds??=new Uint32Array(256),sl=viewSlots??=new Uint16Array(256),n=0;const B=this.ball,LM=this.lim,PT=this.part,ON=this.on,parts=this.drawParts||this.parts;
    for(const c of this.cells.values()){
      // Most of the campus lies outside the view range along Z alone.
      const box=c.box,range=c.end*c.end*E2;
      const dz=box[2]>ez?box[2]-ez:box[5]<ez?ez-box[5]:0;
      if(dz*dz>range)continue;
      const dx=box[0]>ex?box[0]-ex:box[3]<ex?ex-box[3]:0;
      const dy=box[1]>ey?box[1]-ey:box[4]<ey?ey-box[4]:0;
      if(dx*dx+dy*dy+dz*dz>range)continue;
      let cuts=0,out=false;
      for(let j=0;j<24;j+=4){const A=_p[j],Bb=_p[j+1],C=_p[j+2],D=_p[j+3];
        if(A*(A>0?box[3]:box[0])+Bb*(Bb>0?box[4]:box[1])+C*(C>0?box[5]:box[2])+D<-pad){out=true;break;}
        if(A*(A>0?box[0]:box[3])+Bb*(Bb>0?box[1]:box[4])+C*(C>0?box[2]:box[5])+D<0)clipPlanes[cuts++]=j;}
      if(out)continue;
      const I=c.ids;if(n+I.length>ids.length){const m=Math.max(ids.length*2,n+I.length);const a=new Uint32Array(m),b=new Uint16Array(m);a.set(ids);b.set(sl);ids=viewIds=a;sl=viewSlots=b;}
      for(let h=0;h<I.length;h++){
        const i=I[h];if(!ON[i])continue;const b=i*4,x=B[b],y=B[b+1],z=B[b+2],R=B[b+3];
        if(cuts){
          let hid=false;
          for(let t=0;t<cuts;t++){
            const j=clipPlanes[t];
            if(_p[j]*x+_p[j+1]*y+_p[j+2]*z+_p[j+3]<-R-pad){hid=true;break;}
          }
          if(hid)continue;
        }
        const ddx=x-ex,ddy=y-ey,ddz=z-ez,d2=ddx*ddx+ddy*ddy+ddz*ddz,l=i*3;if(d2>LM[l+2]*LM[l+2]*E2)continue;
        const p=PT[i],P=parts[p],last=P.lods.length-1;let lod;
        if(shadow){if(!P.cast||R<.10)continue;if(R<.35&&d2>900)continue;lod=d2<LM[l]*LM[l]*.5?1:2;}
        // Level zero is never drawn in low quality. Its distance is bounded by level one's.
        else lod=!this.low&&d2<LM[l]*LM[l]*Q2?0:d2<LM[l+1]*LM[l+1]*Q2?1:2;
        if(lod>last)lod=last;const s=p*3+lod;ids[n]=i;sl[n++]=s;cnt[s]++;
      }
    }
    // 묶음 수는 보이는 자리 수와 부품 단계 수를 넘지 않는다. 그만큼만 시작 번호로 남긴다.
    const head=Math.min(n,slots),tot=head+n;if(tot>o.size){let s=o.size;while(s<tot)s*=2;o.size=s;o.u.value.dispose();o.u.value=table(s);}
    // A camera move can leave the same ids at the same offsets. Compare
    // the words the shader reads while writing them, including draw bases.
    const A=o.u.value.image.data;let at=head,d=0,tris=0,diff=0;const pos=this._pos&&this._pos.length===slots?this._pos:(this._pos=new Uint32Array(slots));
    if(!o.arr||o.arr.s.length!==slots){
      const ints=()=>new Int32Array(slots);
      o.arr={s:ints(),c:ints(),n:ints(),cs:ints(),cc:ints()};
    }
    const q=o.arr;o.bases=A;o.clear=0;
    for(let s=0;s<slots;s++){
      if(!cnt[s])continue;
      const L=parts[(s/3)|0].lods[s%3];
      pos[s]=at;diff|=A[d]^at;A[d]=at;q.s[d]=L[0]*this.bytes;q.c[d]=L[1];q.n[d]=cnt[s];
      q.cs[d]=(L[0]+L[1])*this.bytes;q.cc[d]=L[4]||0;
      o.clear+=q.cc[d]/3*cnt[s];tris+=L[1]/3*cnt[s];at+=cnt[s];d++;
    }
    for(let i=0;i<n;i++){
      const j=pos[sl[i]]++;diff|=A[j]^ids[i];A[j]=ids[i];
    }
    o.draws=d;o.tris=tris;o.inst=n;if(n)putTable(r,o.u.value,tot,diff);
  }
  draw(r,mat,o,clear){
    const d=o.draws;if(!d||clear&&!o.clear)return;const S=clear?o.arr?.cs:o.arr.s,C=clear?o.arr.cc:o.arr.c;const p=r.properties.get(mat).currentProgram;if(!p)return;const u=p.getUniforms().map.uKitBase;if(!u)return;const gl=r.getContext(),ri=r.info.render,MD=this.stage.md;
    if(MD){gl.uniform1i(u.addr,0);MD.multiDrawElementsInstancedWEBGL(gl.TRIANGLES,C,0,this.type,S,0,o.arr.n,0,d);ri.calls++;}
    else for(let i=0;i<d;i++){if(!C[i])continue;gl.uniform1i(u.addr,o.bases[i]);gl.drawElementsInstanced(gl.TRIANGLES,C[i],this.type,S[i],o.arr.n[i]);ri.calls++;}
    ri.triangles+=clear?o.clear:o.tris;
  }
}
/* 셰이더는 화면에 나오기 전에 미리 컴파일한다. 병렬 컴파일을 하는 기기에서는 기다리는 동안 화면이 멈추지 않는다.
   그림(아틀라스)이 있으면 그림까지 올라간 뒤에 보인다. 묶음마다 한 프레임에 하나씩만 */
let warmAt=0,warmEpoch=0;
function dropMulti(set){
  for(const m of set)if(m?.defines?.KIT_MD){delete m.defines.KIT_MD;m.needsUpdate=true;}
}
function guardKits(r){
  r.domElement.addEventListener("webglcontextlost",()=>{
    warmEpoch++;warmAt=0;
  });
  r.domElement.addEventListener("webglcontextrestored",()=>{
    // 확장과 정점 배치는 새 그래픽 환경에 맞춘다. 확장이 사라져도 단일 그리기를 쓴다.
    if(WORLD.md){
      WORLD.md=r.getContext().getExtension("WEBGL_multi_draw");GLS.set(r,WORLD.md);
      const refresh=f=>{f.stamp++;if(!WORLD.md)dropMulti([f.mat,f.depth,f.glass]);};
      for(const f of Object.values(API.families))refresh(f);
      for(const s of stages)if(s.r===r){s.md=WORLD.md;s.fams.forEach(refresh);}
    }
  });
}
function precompile(f,set,scene){
  const r=API._r,cam=API.camera||window.__g?.camera;if(!r?.compile||!r.getRenderTarget||!cam)return [];
  const old=r.getRenderTarget(),[mat,depth,glass]=set,tmp=new T.Group(),a=new T.Mesh(f.geo,mat);let sun=null;a.receiveShadow=true;tmp.add(a);if(glass){const g=new T.Mesh(f.geo,glass);g.receiveShadow=true;tmp.add(g);}
  scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow&&o.shadow.map)sun=o;});
  try{
    r.setRenderTarget(window.Render?.target?.()||null);r.compile(tmp,cam,scene);
    if(sun&&f.cast){tmp.clear();a.material=depth;depth.side=T.BackSide;tmp.add(a);r.setRenderTarget(sun.shadow.map);const fog=scene.fog;scene.fog=null;try{r.compile(tmp,cam,scene);}finally{scene.fog=fog;}}
  }catch(e){console.warn("Kit 미리 컴파일",e);}finally{r.setRenderTarget(old);}
  return set.map(m=>m&&r.properties.get(m).currentProgram).filter(Boolean);
}
// 한 묶음씩 간격을 두고 준비하고, 다 되면 then
function warm(f,set,scene,then){
  const now=performance.now(),at=Math.max(now,warmAt),r=API._r,epoch=warmEpoch;
  warmAt=at+120;
  // 복구 중에는 타이머를 돌리지 않는다. 백업을 다 읽은 뒤 캔버스가 받는 이벤트를 기다린다.
  const retry=()=>warm(f,set,scene,then);
  function paused(){
    if(window.__gwCtxLost||r.getContext().isContextLost()){
      r.domElement.addEventListener("webglcontextrestored",retry,{once:true});
      return true;
    }
    if(epoch!==warmEpoch){retry();return true;}
    return false;
  }
  setTimeout(()=>{
    if(paused())return;
    if(!WORLD.md)dropMulti(set);
    const P=precompile(f,set,scene),t0=performance.now();
    (function look(){
      if(paused())return;
      if(performance.now()-t0<6000&&(P.some(p=>p.isReady&&!p.isReady())||f.atlas&&!f.uA.value))return void setTimeout(look,60);
      then();
    })();
  },at-now);
}
API.eye=WORLD.eye;
let scene=null;const wait=[];
function start(){
  const G=window.__g,sc=API.scene||G?.scene,r=API.renderer||G?.renderer||window.renderer;if(!sc||!r)return false;
  if(!r.capabilities.isWebGL2){API.off=true;return true;}
  if(WORLD.r!==r)guardKits(r);
  WORLD.md=prepareGL(r);WORLD.r=r;scene=sc;API._r=r;for(const f of Object.values(API.families))if(f.mount)f.mount(sc);wait.splice(0).forEach(k=>k());loadDetail();
  setInterval(sky,250);sky();addEventListener("gwanak:gfx",()=>{loadDetail(r);for(const f of Object.values(API.families))if(f.mat&&f.low!==lowNow()){const set=f.materials();warm(f,set,scene,()=>f.wear(set));}});return true;
}
API.start=start;
// 밤, 젖음, 눈, 보는 이
function sky(){
  const G=window.__g,s=window.GFX?._sky,S=U.uKitS.value;// 밤 정도는 GFX._sky 에 있다(Render.sky() 는 색만 준다)
  if(s)S.x=Math.max(0,Math.min(1,s.night||0));
  S.y=Math.max(0,Math.min(1,window.Roads?.wet?.()||0));S.z=API.snow||0;
  const c=API.camera||G?.camera;if(c)API.eye.setFromMatrixPosition(c.matrixWorld);
}
// 무대 간 해독만 공유한다. 결 18장 생성은 tools/blender/kit/detail.py.
const details=new WeakMap(),detailLayers=18;
let detailJob,lastDetail;
async function unpackDetail(){
  const b=await (await fetch(BASE+"detail.webp"+ver)).blob(),n=detailLayers,S=window.__isMobile?256:384,D=new Uint8Array(S*S*4*n);
  const cv=document.createElement("canvas");cv.width=cv.height=S;const x=cv.getContext("2d",{willReadFrequently:true});
  const im=await createImageBitmap(b,{premultiplyAlpha:"none",colorSpaceConversion:"none"}),w=im.width/3;
  try{
    for(let i=0;i<n;i++)for(let k=0;k<3;k++){// 가로 셋: 기울기 x, 기울기 y, 밝기
      x.drawImage(im,k*w,i*w,w,w,0,0,S,S);const q=x.getImageData(0,0,S,S).data;for(let j=0,o=i*S*S*4+k,e=S*S*4;j<e;j+=4,o+=4)D[o]=q[j];
      if(k===2)await new Promise(k=>setTimeout(k,0));
    }
    if(typeof WeakRef==="function")lastDetail=new WeakRef(D);
    return D;
  }finally{im.close?.();}
}
// 렌더러가 다르면 그림칩의 무늬도 따로 올린다. 같은 렌더러에서 층만 바꾸면 나눠 쓴다.
function bindDetail(r,t){
  let needed=false;
  function bind(s){
    if(s.r!==r)return;
    const use=!s.low();if(use)needed=true;
    s.U.uKitD.value=use&&t?t:blank;
    s.U.uKitS.value.w=use&&t?1:0;
  }
  bind(WORLD);for(const s of stages)bind(s);
  return needed;
}
async function loadDetail(r=WORLD.r){
  if(!r)return;
  let entry=details.get(r);
  if(!bindDetail(r,entry?.t)){
    if(entry?.t){entry.t.dispose();entry.t=null;}
    return;
  }
  if(entry?.t||entry?.waiting)return;
  if(!entry){
    entry={};details.set(r,entry);
    r.domElement?.addEventListener?.("webglcontextrestored",()=>{
      // 이전 문맥의 자원은 이미 해제되었다. 복구된 문맥에 그 핸들을 지우라고 보내지 않는다.
      entry.t=null;loadDetail(r);
    });
  }
  entry.waiting=true;
  try{
    const D=lastDetail?.deref()||await (detailJob??=unpackDetail().finally(()=>{detailJob=null;}));
    if(!bindDetail(r,null))return;
    const n=detailLayers,S=Math.sqrt(D.length/(4*n));
    const t=new T.DataArrayTexture(D,S,S,n);t.format=T.RGBAFormat;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.unpackAlignment=4;
    // 실내에 먼저 올린 뒤에는 원본이 없다. 캠퍼스의 미리 올리기에서도 이 무늬를 제외한다.
    if(r!==WORLD.r)t.userData.roomOnly=true;
    t.needsUpdate=true;
    t.onUpdate=()=>{t.image.data=null;t.onUpdate=null;};
    entry.t=t;bindDetail(r,t);
  }catch(e){console.warn("Kit detail",e);}
  finally{entry.waiting=false;}
}
async function loadAtlas(f){// 그림 풀기는 다른 스레드에서, 올리기는 한가한 프레임에
  // Mark the loader's returned texture before its asynchronous update as well.
  const own=t=>{if(!f.stage.world)t.userData.roomOnly=true;return t;};
  // The player may have left while the room was waiting for its image.
  try{
    const r=await fetch(BASE+f.D.J.atlas+ver);if(f.stage.gone)return;
    const b=await r.blob();if(f.stage.gone)return;
    const im=await createImageBitmap(b,{imageOrientation:"flipY",premultiplyAlpha:"none"});
    if(!f.stage.gone)await new Promise(k=>window.requestIdleCallback?requestIdleCallback(k,{timeout:1500}):setTimeout(k,50));
    if(f.stage.gone)return im.close?.();
    // Match Three on upload and restore.
    const fit=()=>{
      const cap=f.stage.world&&window.MemDiet?.tableShift&&f.stage.r?.capabilities?.maxTextureSize;
      const size=Math.max(im.width,im.height);
      if(!cap||cap!==TW||size<=cap)return im;
      try{
        const k=cap/size,w=Math.floor(im.width*k),h=Math.floor(im.height*k);
        if(!w||!h)return im;
        const c=window.OffscreenCanvas?new OffscreenCanvas(w,h):Object.assign(document.createElement("canvas"),{width:w,height:h});
        const x=c.getContext("2d");
        if(!x)return im;
        x.drawImage(im,0,0,w,h);
        if(x.isContextLost?.())return im;
        im.close?.();return c;
      }catch{return im;}
    };
    const t=own(new T.Texture(fit()));
    t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.needsUpdate=true;
    try{if(!window.__gwCtxLost&&!f.stage.r.getContext().isContextLost())f.stage.r.initTexture(t);}catch(e){}f.uA.value=t;f.stamp++;
  }catch(e){if(!f.stage.gone)own(new T.TextureLoader().load(BASE+f.D.J.atlas+ver,t=>{if(f.stage.gone)return t.dispose();t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;f.uA.value=t;f.stamp++;}));}
}
const blank=(()=>{const t=new T.DataArrayTexture(new Uint8Array([128,128,128,255]),1,1,1);t.needsUpdate=true;return t;})();U.uKitD.value=blank;

const loading={},data=new Map();
const kitURL=name=>BASE+name+".kit.gz"+ver;
// Rooms can reuse the downloaded gzip if GC collects a closed stage.
// A live family owns its decoded parts. Concurrent opens share one promise.
function read(name,room){
  const prev=data.get(name);
  if(prev&&!prev.gz)return prev;
  const hot=prev?.ref.deref();
  if(hot)return hot;
  const p=(async()=>{
    let bytes=prev?.gz;
    if(!bytes){
      const r=await fetch(kitURL(name));
      if(!r.ok)throw new Error(r.status);
      bytes=await r.arrayBuffer();
    }
    const raw=await unzip(bytes),d=parse(raw);
    if(room&&window.__lean&&typeof WeakRef==="function"&&bytes.byteLength<raw.byteLength&&data.get(name)===p)
      data.set(name,{gz:bytes,ref:new WeakRef(d)});
    // parse owns all five outputs. Drop the temporary stream before the next kit.
    if(window.__lean&&raw!==bytes)raw.transfer?.(0);
    return d;
  })();
  data.set(name,p);
  p.catch(()=>{if(data.get(name)===p)data.delete(name);});
  return p;
}
/* 실내는 배치 후 s.mount(), 퇴실 때 s.dispose(). */
const stages=new Set(),roomCache=new Set();
function inUse(k){for(const s of stages)if(s.fams.has(k))return true;}
function evict(k){roomCache.delete(k);data.delete(k);}
// Only release inactive packs already cached by this build's worker.
if(window.__lean&&ver)document.addEventListener?.("visibilitychange",async()=>{
  if(!document.hidden||!roomCache.size)return;
  try{
    if(!navigator.serviceWorker?.controller)return;
    for(const k of [...roomCache]){
      if(!document.hidden)break;
      if(inUse(k))continue;
      const p=data.get(k),hit=await caches.match(kitURL(k));
      if(hit?.status===200&&document.hidden&&data.get(k)===p&&!inUse(k))evict(k);
    }
  }catch{} // Private mode may deny access.
});
function trimRooms(name){
  if(!window.__lean)return;
  if(name){roomCache.delete(name);roomCache.add(name);}
  for(const k of roomCache){
    if(roomCache.size<=10)break;
    if(k!==name&&!inUse(k))evict(k);
  }
}
API.stage=(r,scene,o={})=>{
  const s={r,md:prepareGL(r),U:{uKitM:U.uKitM,uKitD:{value:blank},uKitS:{value:new T.Vector4(o.lamp??1,0,0,0)},uKitT:{value:0}},eye:new T.Vector3(),low:()=>!!o.low,extend:o.extend||null,key:o.key||"",fams:new Map(),gone:false};
  stages.add(s);if(!o.low)loadDetail(r);
  s.load=async name=>{if(s.fams.has(name))return s.fams.get(name);try{const D=await read(name,true);trimRooms(name);if(s.gone)return null;let f=s.fams.get(name);if(!f){f=new Family(name,D,s);s.fams.set(name,f);}return f;}catch(e){console.warn("Kit "+name,e);return null;}};
  s.batch=name=>{const f=s.fams.get(name);return f?batch(f):none;};
  s.mount=prepare=>{for(const f of s.fams.values())if(f.n&&!f.mesh){f.mount(scene);prepare?.(f);}};
  s.family=n=>s.fams.get(n)||null;
  s.find=(id,names)=>{for(const n of names||s.fams.keys())if(s.fams.get(n)?.idx.has(id))return n;return null;};
  s.dispose=()=>{s.gone=true;stages.delete(s);s.U.uKitD.value=blank;s.U.uKitS.value.w=0;if(details.get(r)?.t)loadDetail(r);trimRooms();for(const f of s.fams.values()){f.mesh?.removeFromParent();f.mesh2?.removeFromParent();f.geo.dispose();for(const m of [f.mat,f.depth,f.glass])m?.dispose();f.uI.value?.dispose();f.uA.value?.dispose();f.uA.value?.image?.close?.();f.uA.value=null;f.uO.value.dispose();f.uOs.value.dispose();}s.fams.clear();};
  return s;
};
API.load=name=>loading[name]||(loading[name]=(async()=>{
  try{
    const f=new Family(name,await read(name));data.delete(name);roomCache.delete(name);API.families[name]=f;
    if(!scene)await new Promise(k=>wait.push(k));if(API.off)return null;f.mount(scene);return f;
  }catch(e){console.warn("Kit "+name,e);delete loading[name];return null;}// 못 받은 것은 적어 두지 않아 다음에 다시 받는다
})());
API.has=(name,id)=>!!API.families[name]?.idx.has(id);
// 로드뷰 답사(survey.js)에서 실물에 없다고 적은 자리에는 규칙으로 놓는 부품을 세우지 않는다. 비트는 survey-data.js 의 k 순서
const railCut=id=>/^(skin|stone-|rubble|cope|block|gabion|weep)/.test(id)?4:/^boulder/.test(id)?64:/^(kerb|gutter|ditch|step|stringer|cheek|edge)/.test(id)?0:3;
const CUTS={rail:railCut,street:()=>128,"street-util":()=>128,yard:()=>128,"yard-green":()=>128,"yard-booth":()=>128,"yard-ride":()=>128,"yard-moto":()=>128};
const batch=f=>{
  const ids=[],V=window.Survey,name=f.name,bits=f.stage.world&&V?.mask&&CUTS[name]?f.bits||(f.bits=f.parts.map(p=>CUTS[name](p.id)&V.mask)):null;
  return {ok:true,ids,get n(){return ids.length;},put(id,x,y,z,o={}){const k=f.idx.get(id);if(k===undefined){if(!f["_"+id]){f["_"+id]=1;console.warn("Kit: 없는 부품",name,id);}return -1;}if(bits&&bits[k]&&!o.keep&&V.cut(bits[k],x,z))return -1;ids.push(f.add(k,x,y,z,o));return ids.length-1;},
    done(){return this;},remove(){for(let i=0;i<ids.length;i++)f.drop(ids[i]);ids.length=0;},show(v){for(const i of ids)f.on[i]=v?1:0;f.stamp++;},hide(i,v=true){if(ids[i]===undefined)return;f.on[ids[i]]=v?0:1;f.stamp++;},
    set(i,x,y,z,o={},id){
      const j=ids[i];if(j===undefined)return;
      const k=id?f.idx.get(id):f.part[j];
      if(k===undefined)return -1;
      if(id)f.needPart?.(k);
      const c=f.cells.get(f.home[j]);
      // Keep the existing cell until the new transform has been written.
      f.write(j,k,x,y,z,o);
      if(c){
        const a=c.ids,s=f.slot;
        const q=s&&a[s[j]]===j?s[j]:a.indexOf(j);
        // Keep draw order without allocating an array for the removed ID.
        if(q>=0){
          if(s)for(let u=q+1;u<a.length;u++){a[u-1]=a[u];s[a[u]]=u-1;}
          else for(let u=q+1;u<a.length;u++)a[u-1]=a[u];
          a.pop();
        }
        if(!a.length)f.cells.delete(c.key);
      }
      f.cell(j);f.stamp++;
    }};
};
API.batch=name=>{const f=API.families[name];return f?batch(f):none;};
// 어느 자리 둘레의 부품을 치운다(건물 새로 짓기, 다른 모듈의 큰 물건). keep(부품 id)이 참이면 남긴다
API.clear=(x,z,rad,keep)=>{let n=0;for(const f of Object.values(API.families)){if(!f.ball)continue;for(let a=Math.floor((x-rad)/CELL);a<=Math.floor((x+rad)/CELL);a++)for(let b=Math.floor((z-rad)/CELL);b<=Math.floor((z+rad)/CELL);b++){
  const c=f.cells.get(a*8192+b);if(c)for(const i of c.ids){const q=i*F;if(f.on[i]&&Math.hypot(f.rows[q]-x,f.rows[q+2]-z)<rad&&!keep?.(f.parts[f.part[i]].id)){f.on[i]=0;f.stamp++;n++;}}}}return n;};
// 따로 움직이는 물건(차단기 팔, 문)에 쓸 보통 메시용 모양. 늘어나는 부품은 size 로 편다
let linearRGB;
API.geometry=(name,id,lod=0,size)=>{
  const f=name?.D?name:API.families[name];if(!f)return null;const k=f.idx.get(id);if(k===undefined)return null;const p=f.parts[k],L=p.lods[Math.min(lod,p.lods.length-1)],{P,N,C,idx}=f.D,X=p.mode?f.D.X:null,n=L[3],o=L[2];
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),S=size||[1,1,1];
  linearRGB??=Float64Array.from({length:256},(_,v)=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
  for(let i=0;i<n;i++){const v=o+i,m=P[v*4+3]&16383,ao=.4+.6*(N[v*4+3]/254+.5);for(let a=0;a<3;a++){pos[i*3+a]=P[v*4+a]/32767*p.e;nor[i*3+a]=N[v*4+a]/127;col[i*3+a]=linearRGB[C[v*4+a]]*ao;}
    if(p.mode){pos[i*3]+=(X[v*2]/65535-.5)*S[0];if(p.mode>1)pos[i*3+1]=pos[i*3+1]*(p.mode===2&&S[2]<0?-S[2]:1)+X[v*2+1]/65535*S[1];if(p.mode===3)pos[i*3+2]+=((m>>6)/255-.5)*S[2];}}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));g.setAttribute("color",new T.BufferAttribute(col,3));
  const src=idx.subarray(L[0],L[0]+L[1]+(L[4]||0));
  const Index=n>65535&&src.some(i=>i-o>=65535)?T.Uint32BufferAttribute:T.Uint16BufferAttribute;
  const ix=new Index(src.length,1);
  for(let i=0;i<src.length;i++)ix.array[i]=src[i]-o;
  g.setIndex(ix);g.computeBoundingSphere();g.computeBoundingBox();return g;
};
API.stats=()=>{const o={md:!!WORLD.md,detail:U.uKitS.value.w===1,families:{}};for(const [k,f] of Object.entries(API.families))o.families[k]={parts:f.parts.length,placed:f.n-f.free.length,cells:f.cells.size,main:[f.main.draws,f.main.inst,Math.round(f.main.tris)],shadow:[f.shade.draws,f.shade.inst,Math.round(f.shade.tris)]};return o;};
(function go(n){if(start()||n>900)return;setTimeout(()=>go(n+1),200);})(0);
})();
