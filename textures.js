/* Same texture objects for cloned building materials, night windows, roofs and campus ground.
   Facades/roofs: Higgsfield. Terrain uses tiled samples from tex/. Disable with ?tex=0. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const API=window.TEXTURES={ready:false,stats:{facade:[],roof:0,ground:false}};
// The plaza, concrete footbridges and business-school sidewalk use the same stone.
// Three shares the GPU allocation for a Source when the sampler settings match.
let granite;
API.pavingGranite=renderer=>{
  if(!granite){
    const tile=new T.Texture();
    tile.colorSpace=T.SRGBColorSpace;tile.wrapS=tile.wrapT=T.RepeatWrapping;
    tile.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const plaza=tile.clone(); // Create the second UV transform before the first upload.
    plaza.repeat.y=1.6;
    granite={tile,plaza,plazaReady:null};
  }
  if(!granite.plazaReady){
    granite.plazaReady=new T.ImageLoader().loadAsync("tex/gate-granite.jpg").then(image=>{
      granite.tile.image=image;granite.tile.needsUpdate=true;
      return granite.plaza;
    },()=>{granite.plazaReady=null;return null;});
  }
  return granite;
};
const qs=new URLSearchParams(location.search);if(qs.get("tex")==="0")return; // ?tex=0 으로 끄기
// 창 위치: 한 칸(창 1개, 한 층) 안에서의 비율 [x0,y0,x1,y1] (위에서 아래로)
const WIN={brick:[0.25,0.18,0.76,0.78],concrete:[0.04,0.39,0.96,0.73],glass:[0.03,0.15,0.97,0.97],dorm:[0.17,0.18,0.83,0.78],stone:[0.16,0.16,0.85,0.93],dark:[0.02,0.35,0.98,0.75]};
const BAY=6,FLOOR=3.8; // 기존 facade() 와 같은 한 칸 크기(m)
const load=src=>new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src;});
let seed=4242;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
function litCanvas(st){ // 8칸 × 8층, 약 35% 켜짐
  const N=8,P=64,c=document.createElement("canvas");c.width=c.height=N*P;const g=c.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,N*P,N*P);
  const w=WIN[st]||WIN.brick;
  // NightLights(night-lights.js)가 있으면 모든 창을 그려 둔다(켜고 끄기, 색은 셰이더가 정함, 밝기 차만 남김). 없으면 예전처럼 약 35%
  const NL=window.NightLights&&!NightLights.off;if(NL)c._nlFull=true;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(rnd()>(NL?1.01:0.35))continue;const a=0.55+rnd()*0.45;g.fillStyle=`rgba(255,${rnd()<0.3?233:209},${rnd()<0.3?184:122},${NL?0.8+a*0.2:a})`;
    g.fillRect(i*P+w[0]*P,j*P+w[1]*P,(w[2]-w[0])*P,(w[3]-w[1])*P);}
  return c;}
async function facades(G){
  const MATS=G.MATS;if(!MATS)return;
  await Promise.all(Object.keys(MATS).map(async st=>{
    const im=await load("tex/facade-"+st+".jpg");if(!im)return;const m=MATS[st][1];if(!m||!m.map)return;
    m.map.image=im;m.map.flipY=false;m.map.repeat.set(1/(2*BAY),1/(2*FLOOR));m.map.anisotropy=Math.max(m.map.anisotropy||1,8);m.map.needsUpdate=true;
    if(m.emissiveMap){m.emissiveMap.image=litCanvas(st);m.emissiveMap.repeat.set(1/(8*BAY),1/(8*FLOOR));m.emissiveMap.needsUpdate=true;}
    m.color&&m.color.set("#ffffff");m.needsUpdate=true;API.stats.facade.push(st);}));
}
async function roofs(G){
  const MATS=G.MATS;if(!MATS)return;
  const [gr,gy]=await Promise.all([load("tex/roof-green.jpg"),load("tex/roof-grey.jpg")]);
  const mk=im=>{if(!im)return null;const t=new T.Texture(im);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/12,1/12);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;return t;};
  const tg=mk(gr),ty=mk(gy)||tg;
  for(const st in MATS){const m=MATS[st][0];if(!m)continue;const t=/glass|dark/.test(st)?ty:tg;if(!t)continue;m.map=t;m.color.set("#e6e6e6");m.needsUpdate=true;API.stats.roof++;}
}
async function ground(G){
  let gm=null;G.scene.traverse(o=>{if(gm||!o.isMesh||!o.geometry||!o.geometry.parameters)return;const p=o.geometry.parameters;if(o.geometry.type==="PlaneGeometry"&&p.width>800&&p.height>800&&o.material&&o.material.map)gm=o;});
  if(!gm)return;
  const GD=window.GroundDetail;
  if(GD&&!GD.off){
    const tiles=async U=>{ // 도로(roads.js)와 같은 스캔. 칠한 주차장과 마당에 쓴다
      if(U.dAsph.value)return true;
      const pair=await Promise.all([load("tex/asphalt.jpg"),load("tex/paver.jpg")]);if(pair.some(x=>!x))return false;
      const [a,p]=pair.map(im=>{const t=new T.Texture(im);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.max(1,Math.min(8,G.renderer.capabilities.getMaxAnisotropy()));t.needsUpdate=true;return t;});
      U.dAsph.value=a;U.dPave.value=p;return true;};
    try{if(await GD.install(G,gm,tiles)){API.groundUniforms=GD.uniforms;GD.uniforms.dDry.value=API.dry||0;API.stats.ground=true;return;}}catch(e){console.warn("[textures] ground-detail",e);}
  }
  const ims=await Promise.all(["asphalt","paver","grass","forest"].map(n=>load("tex/"+n+".jpg")));if(ims.some(x=>!x))return;
  const anisotropy=Math.max(1,Math.min(8,G.renderer.capabilities.getMaxAnisotropy()));
  const tx=ims.map(im=>{const t=new T.Texture(im);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=anisotropy;t.needsUpdate=true;return t;});
  const mat=gm.material;const U={dAsph:{value:tx[0]},dPave:{value:tx[1]},dGrass:{value:tx[2]},dForest:{value:tx[3]},dAmt:{value:1},dDry:{value:API.dry||0}};API.groundUniforms=U;
  // 사진을 기다리는 동안 설치된 숲 지붕과 겨울 눈 셰이더도 함께 적용한다.
  const prev=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey,base=T.Material.prototype;
  mat.onBeforeCompile=function(sh,r){prev.call(this,sh,r);Object.assign(sh.uniforms,U);
    // 암릉 고도는 숲 지붕 변위가 적용되기 전 원래 지형 높이를 따른다.
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec2 vWXZ;\nvarying float vWY;\nvarying vec3 vWN;").replace("#include <begin_vertex>","#include <begin_vertex>\n{vec4 gw=modelMatrix*vec4(position,1.0);vWXZ=gw.xz;vWY=gw.y;vWN=normalize(mat3(modelMatrix)*objectNormal);}");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec2 vWXZ;varying float vWY;varying vec3 vWN;uniform sampler2D dAsph,dPave,dGrass,dForest;uniform float dAmt,dDry;\nfloat gdH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat gdN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(gdH(i),gdH(i+vec2(1,0)),f.x),mix(gdH(i+vec2(0,1)),gdH(i+vec2(1,1)),f.x),f.y);}")
     .replace("#include <map_fragment>",`#include <map_fragment>
{vec3 lin=sampledDiffuseColor.rgb;vec3 s=pow(max(lin,vec3(0.0)),vec3(1.0/2.2));
 float mx=max(s.r,max(s.g,s.b)),mn=min(s.r,min(s.g,s.b)),sat=mx-mn,lum=dot(s,vec3(0.299,0.587,0.114));
 vec3 A=texture2D(dAsph,vWXZ/2.0).rgb,P=texture2D(dPave,vWXZ/2.0).rgb,Gr=texture2D(dGrass,vWXZ/5.0).rgb,F=texture2D(dForest,vWXZ/7.0).rgb;
 vec3 GrF=texture2D(dGrass,vWXZ/1.85+vec2(0.19,0.43)).rgb;
 float walk=(1.0-smoothstep(0.035,0.095,distance(s,vec3(0.933,0.898,0.8))))*smoothstep(0.085,0.118,s.r-s.b);
 float road=(1.0-smoothstep(0.035,0.095,distance(s,vec3(0.847,0.827,0.776))))*(1.0-walk)*(1.0-smoothstep(0.075,0.095,sat))*(1.0-smoothstep(-0.005,0.012,s.g-s.r));
 road=max(road,(1.0-smoothstep(0.03,0.085,distance(s,vec3(0.545,0.553,0.525))))*(1.0-smoothstep(0.035,0.065,sat))); // 도로 테두리 무채색 회색만 아스팔트(보도-잔디 경계 제외)
 // Soil, sand and exposed granite keep their own fine grain on mountain paths.
 float soil=1.0-smoothstep(0.035,0.085,distance(s,vec3(0.631,0.525,0.408)));
 float sand=1.0-smoothstep(0.025,0.065,distance(s,vec3(0.788,0.722,0.576)));
 float stone=1.0-smoothstep(0.025,0.060,distance(s,vec3(0.667,0.639,0.604)));
 float mineral=max(soil,max(sand,stone));
 // WorldCover built-up ground and mapped parking have neutral aggregate between buildings.
 float hard=max(1.0-smoothstep(0.035,0.095,distance(s,vec3(0.667,0.647,0.592))),
                1.0-smoothstep(0.018,0.058,distance(s,vec3(0.741,0.725,0.690))));
 float green=smoothstep(0.008,0.079,s.g-s.r)*smoothstep(0.015,0.085,s.g-s.b);
 float edgeGreen=smoothstep(0.02,0.08,s.g-max(s.r,s.b)*0.92);
 // 도로-잔디 경계의 무채색 회색 보간 띠만 부드럽게 아스팔트로 흡수(보도-잔디 경계는 건드리지 않음)
 float fringe=(1.0-smoothstep(0.03,0.070,sat))*smoothstep(0.45,0.62,lum)*(1.0-smoothstep(0.82,0.90,lum))*(1.0-walk)*(1.0-edgeGreen);
 road=max(road,fringe*0.55*(1.0-max(mineral,hard)));
 float dark=1.0-smoothstep(0.38,0.55,lum);
 vec3 c=lin;
 vec3 gd=mix(mix(Gr,GrF,0.34),F,dark);float gl=dot(gd,vec3(0.333))+1e-3;
 // Keep the measured brightness variations of the grass and forest-floor tiles.
 // Dividing every sample by its own luminance removes blades, gaps and leaf litter.
 vec3 luma=vec3(0.2126,0.7152,0.0722);
 float groundGrain=clamp(dot(gd,luma)/mix(0.121,0.114,dark),0.36,1.85);
 vec3 gm=mix(vec3(1.0),gd/gl,0.35)*mix(1.0,groundGrain,0.78);
 c=mix(c,c*gm*vec3(0.85,0.94,0.89),green*mix(0.96,0.78,dark)*dAmt);
 c=mix(c,A*1.05,smoothstep(0.0,0.55,road)*dAmt);
 float pl=dot(P,vec3(0.333))+1e-3;c=mix(c,mix(c,P*(dot(c,vec3(0.333))/pl),0.45)*(P/pl*0.5+0.5),walk*0.9*dAmt);
 mineral*=1.0-road;
 float grit=gdN(vWXZ*8.0)*0.28+gdN(vWXZ*2.3)*0.22+dot(A,vec3(0.333))*0.45;
 c*=mix(1.0,0.75+grit,mineral*dAmt);
 hard*=(1.0-green)*(1.0-road)*(1.0-walk)*(1.0-mineral);
 c*=mix(1.0,mix(0.72,1.31,smoothstep(0.029,0.110,dot(A,luma))),hard*dAmt);
 float plain=(1.0-green)*(1.0-road)*(1.0-walk)*(1.0-mineral)*(1.0-hard);
 c=mix(c,c*mix(vec3(1.0),Gr/(dot(Gr,vec3(0.333))+1e-3),0.45)*0.86,plain*0.65*dAmt);
 // 반복 깨기(2026-11-29 렌더 사실감): 20~60m 얼룩으로 잔디 밝기 ±10%, 군데군데 마른 풀(누런 기), 두 배율 섞어 타일 이음 흐리게
 {float n1=gdN(vWXZ/23.0),n2=gdN(vWXZ/61.0+7.3),n3=gdN(vWXZ/4.2+1.9);float gm2=green*dAmt;
  vec3 Gr2=texture2D(dGrass,vWXZ/13.7+vec2(0.37,0.61)).rgb;c=mix(c,c*(Gr2/(dot(Gr2,vec3(0.333))+1e-3)*0.34+0.66),gm2*0.42*smoothstep(0.32,0.68,n1));
  c*=mix(1.0,(0.88+0.24*n2)*(0.94+0.12*n3),gm2);c=mix(c,c*vec3(1.1,1.0,0.72),gm2*0.45*smoothstep(0.55,0.85,n1*0.6+n2*0.4));
  // 잔디 채도 낮추기(매시간 11회차): 형광 연두(화소 116,167,53, 채도 68%)가 장난감처럼 보여 휘도 쪽으로 22% 섞고 아주 조금 어둡고 따뜻하게. 실제 잔디는 회녹색
  float gLu=dot(c,vec3(0.2126,0.7152,0.0722));c=mix(c,mix(vec3(gLu),c,0.78)*vec3(0.97,0.94,0.9),gm2*(1.0-dark*0.6));
  // 계절 마른 풀(매시간 15회차): 가을, 겨울엔 잔디가 짚빛 황갈색으로. 숲 바닥(어두운 쪽)은 낙엽 갈색. 얼룩 n1 로 덜 마른 자리를 남김. tour.js 가 dDry 를 정함
  float gLu2=dot(c,vec3(0.2126,0.7152,0.0722));vec3 straw=gLu2*mix(vec3(1.22,1.02,0.6),vec3(1.25,0.86,0.58),dark);c=mix(c,straw,dDry*gm2*(1.0-dark*0.45)*(0.6+0.4*smoothstep(0.25,0.75,n1)));
  // 관악산 원경 산림 질감 + 급경사 국소 화강암 암릉(추가 텍스처 0): 숲의 깊은 녹음·수관 군집 요철을 살리고 아주 가파른 바위 능선 일부에만 암반 노출
  float mtn=smoothstep(24.0,66.0,vWY)*gm2;
  if(mtn>0.01){
   float stand=gdN(vWXZ/36.0+2.1),crown=gdN(vWXZ/6.2+5.7),fine=gdN(vWXZ/2.4+1.3);
   float canopy=0.76+0.34*(stand*0.45+crown*0.40+fine*0.15);
   vec3 pineTint=mix(vec3(0.78,0.90,0.82),vec3(1.04,1.03,0.93),smoothstep(0.25,0.78,stand*0.6+crown*0.4));
   c=mix(c,c*pineTint*canopy,mtn*0.78);
   float slope=1.0-clamp(vWN.y,0.0,1.0);
   float cragPatch=smoothstep(0.54,0.78,gdN(vWXZ/20.0+vec2(3.7,1.9))*0.7+crown*0.3);
   float rockM=smoothstep(0.28,0.56,slope)*smoothstep(44.0,92.0,vWY)*cragPatch*gm2;
   if(rockM>0.01){
    vec2 rw=vec2(gdN(vWXZ*0.04+vec2(1.7,4.2)),gdN(vWXZ*0.04+vec2(8.3,2.9)))-0.5;
    vec2 q1=mat2(0.82,-0.57,0.57,0.82)*(vWXZ*0.055+vec2(vWY*0.06,-vWY*0.04))+rw*1.2;
    vec2 q2=mat2(0.62,0.78,-0.78,0.62)*(vWXZ*0.095+vec2(-vWY*0.05,vWY*0.07))-rw*1.0;
    float rk=gdN(q1)*0.55+gdN(q2*1.6)*0.45;
    float j1=abs(gdN(q1*1.45+rk*0.8)*2.0-1.0);
    float j2=abs(gdN(q2*1.35-rk*0.7)*2.0-1.0);
    float cr=smoothstep(0.025,0.21,min(j1,j2));
    vec3 gran=mix(vec3(0.48,0.48,0.46),vec3(0.70,0.69,0.65),rk);
    gran=mix(gran,vec3(0.60,0.54,0.46),smoothstep(0.54,0.85,gdN(vWXZ*0.035+3.1))*0.45);
    gran*=mix(0.44,1.08,cr)*(1.0+clamp((dFdx(rk*cr)+dFdy(rk*cr))*2.6,-0.18,0.20));
    c=mix(c,gran,rockM*0.74);}}
  // 근경 잔디·보도 미세 입체감(추가 텍스처 0): 화면 공간 휘도 미분으로 햇빛 요철 표현
  float mL=mix(dot(GrF,vec3(0.299,0.587,0.114)),dot(P,vec3(0.299,0.587,0.114)),walk);
  c*=1.0+clamp((dFdx(mL)+dFdy(mL))*1.35,-0.11,0.11)*(green+walk*0.9)*dAmt;}
 // The practice pitch carries an almost opaque mask in the campus canvas.
 // Blend worn soil and weeds continuously across intermediate pavement colours.
 if(sampledDiffuseColor.a<.80||(sampledDiffuseColor.a>.965&&sampledDiffuseColor.a<.997)){ // 두 번째 조건은 ?grounddetail=0
   float cover=clamp((s.g-s.r+.0196)*10.2,0.0,1.0);
   float sprigs=smoothstep(.07,.93,cover+(gdN(vWXZ*3.1)-.5)*.55);
   vec3 earth=vec3(.29,.271,.247)*(.83+.54*grit);
   vec3 weed=vec3(.131,.188,.127)*clamp(groundGrain,.68,1.35);
   c=mix(c,mix(earth,weed,sprigs),smoothstep(.003,.017,1.0-sampledDiffuseColor.a));
 }
 diffuseColor.rgb=c*diffuse;}`);};
  mat.onBeforeCompile.gwWraps=prev;
  mat.customProgramCacheKey=function(){
    const key=prevKey!==base.customProgramCacheKey?prevKey.call(this):prev!==base.onBeforeCompile?String(prev):"";
    return key+"|snu-ground-detail";
  };
  mat.needsUpdate=true;API.stats.ground=true;
}
async function run(G){try{await Promise.all([facades(G),roofs(G),ground(G)]);}catch(e){console.warn("[textures]",e);}API.ready=true;}
(function wait(n){const G=window.__g;if(G&&G.MATS&&G.scene)run(G);else if(n<400)setTimeout(()=>wait(n+1),100);})(0);
})();
