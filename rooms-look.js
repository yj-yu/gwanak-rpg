/* rooms-look.js: 실내를 실물처럼 (2026-12-26). window.RoomLook
   rooms.js 의 방 만들기 도구 c 에 덧붙는 것과, 방을 열기 전에 받아 둘 것(부품 묶음, 표면 결, 구운 빛)을 맡는다. 방에 처음 들어갈 때 indoor-access.js 가 읽는다.
     def.kits=["indoor","in-lib"]          방을 열기 전에 받을 블렌더 부품 묶음(kit/<이름>.kit.gz, 만드는 법 project/memory/gwanak-kit.md)
     c.part(id,x,y,z,{yaw,s,size,c,age,tilt,q,to})  부품 하나. {set(x,y,z,o),hide(참거짓)} 를 돌려준다. to 는 c.group 으로 만든 묶음(그 자리와 방향 기준)
     c.partMesh(id,{c,size,lod})           따로 움직일 물건(문짝, 바퀴)용 보통 THREE.Mesh
     c.surf(이름,{c,s,r,n})                 바닥, 벽, 천장 재질. 실제 크기의 결이 세계 좌표로 붙어 UV 가 필요 없다. c 색, s 무늬 크기 배율, r 거칠기 더하기, n 기울기 배율
     c.window(x,y,z,w,h,{ry,sky})          빛이 들어오는 창. ry 0 이면 방 안쪽이 +z
     c.lamp(x,y,z,w,d,{ry,c,i,down})       켜진 등의 발광면
     def.sun={dir:[x,y,z],i:3}             해가 드는 방(dir 은 방에서 해를 보는 쪽)
   구운 빛: tools/room-bake 가 만든 room-light/<방>.bin.gz. 방 전체의 간접광 격자(3D 텍스처 둘)와 바닥, 벽, 천장의 촘촘한 빛 지도 한 장. 구운 방은 실시간 빛과 그림자를 계산하지 않아 휴대폰에서도 가볍다.
   아바타는 격자에서 서 있는 자리의 빛을 읽어 반구등 하나와 방향등 하나로 비춘다. ?roombake=0 이면 굽지 않은 모습 */
(function(){
"use strict";
if(window.RoomLook)return;
const SRC=document.currentScript?.src||location.href,ver=/\?v=[a-z0-9]+/i.exec(SRC)?.[0]||"",url=p=>new URL(p,SRC).href+ver;
const QS=new URLSearchParams(location.search),API=window.RoomLook={};

/* ───────── 표면 결: tools/indoor_tex.py 가 만든다. [가로 m, 세로 m, 평균 밝기, 거칠기, 기울기 세기, 색 바꾸기] ───────── */
const SURF={"terrazzo":[0.9,0.9,0.620,0.29,0.25,0],"vinyl":[1.8,1.8,0.568,0.36,0.25,1],"deco-oak":[0.912,1.828,0.243,0.45,0.5,0],"oak":[1.8,1.8,0.211,0.30,0.6,0],"maple":[1.8,1.8,0.197,0.24,0.5,0],"carpet":[0.6,0.6,0.298,0.97,1.0,1],"carpet-tile":[1.0,1.0,0.292,0.97,1.0,1],"porcelain":[1.2,1.2,0.528,0.24,0.4,1],"marble":[1.8,1.8,0.426,0.17,0.3,1],"granite":[1.2,1.2,0.379,0.30,0.4,1],"conc":[1.8,1.8,0.340,0.62,0.5,1],"conc-form":[1.8,1.8,0.305,0.70,0.8,1],"epoxy":[2.4,2.4,0.449,0.20,0.2,1],"rubber":[0.75,0.75,0.157,0.82,0.6,1],"tile-white":[1.0,1.0,0.941,0.13,0.8,1],"tile-pool":[1.0,1.0,0.395,0.28,0.8,1],"paint":[0.6,0.6,0.760,0.76,0.5,1],"plaster":[1.2,1.2,0.623,0.79,0.7,1],"brick":[1.25,1.25,0.177,0.54,1.0,1],"brick-white":[1.05,1.05,0.690,0.60,1.0,1],"wood-panel":[1.2,1.2,0.220,0.47,0.5,1],"wood-slat":[0.4,0.4,0.127,0.66,1.0,1],"wood-perf":[0.512,0.512,0.196,0.52,1.0,1],"felt":[0.8,0.8,0.390,0.96,0.6,1],"fabric":[0.35,0.35,0.358,0.92,0.9,1],"stone":[1.2,1.2,0.630,0.34,0.4,1],"ceil-tile":[0.6,0.6,0.775,0.94,0.8,1],"ceil-600":[2.4,2.4,0.755,0.88,0.8,1],"ceil-metal":[1.2,1.2,0.725,0.42,0.6,1]};
API.surfaces=Object.keys(SURF).concat("glass-frost");
const texs=new Map();// 이름 → {t,n}: 나가는 방만 쓰던 것은 release 가 지운다
// 크기를 아는 WebP는 원본을 한 번 펼친 다음 다시 축소하지 않는다.
// 다른 형식이나 헤더를 읽을 수 없는 환경에서는 기존처럼 실제 그림 크기를 본다.
async function resizeHint(blob,width,quality){
  if(!blob.slice)return;
  try{
    const a=new Uint8Array(await blob.slice(0,30).arrayBuffer());
    if(a.length<30||String.fromCharCode(...a.subarray(0,4))!=="RIFF")return;
    const kind=String.fromCharCode(...a.subarray(8,16));
    let w,h;
    if(kind==="WEBPVP8 "&&a[23]===157&&a[24]===1&&a[25]===42){
      w=a[26]+256*(a[27]&63);h=a[28]+256*(a[29]&63);
    }else if(kind==="WEBPVP8X"){
      w=1+a[24]+256*a[25]+65536*a[26];h=1+a[27]+256*a[28]+65536*a[29];
    }
    if(w>width&&h)return {resizeWidth:width,resizeHeight:Math.max(1,Math.round(h*width/w)),resizeQuality:quality};
  }catch{}
}
API.resizeHint=resizeHint;
function texture(name,srgb,low){
  let e=texs.get(name);if(e)return e;const T=window.THREE;e={n:0,t:new T.Texture()};const t=e.t;t.userData.roomOnly=true;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=low?2:8;t.flipY=false;if(srgb)t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;
  e.ready=(async()=>{const b=await (await fetch(url("tex/in/"+name+".webp"))).blob(),opt={premultiplyAlpha:"none",colorSpaceConversion:"none"};
    if(texs.get(name)!==e)return;
    const hint=low&&await resizeHint(b,512,"medium");
    if(texs.get(name)!==e)return;
    let im=await createImageBitmap(b,hint?{...opt,...hint}:opt);
    if(low&&!hint&&im.width>512&&texs.get(name)===e){
      const h=Math.max(1,Math.round(im.height*512/im.width));im.close?.();
      im=await createImageBitmap(b,{...opt,resizeWidth:512,resizeHeight:h,resizeQuality:"medium"});
    }
    if(texs.get(name)!==e){im.close?.();return;}
    t.image=im;t.needsUpdate=true;})().catch(x=>{if(texs.get(name)!==e)return;console.warn("[rooms] 표면",name,x);const c=document.createElement("canvas");c.width=c.height=2;const g=c.getContext("2d");g.fillStyle=srgb?"#bbb":"#8080cc";g.fillRect(0,0,2,2);t.image=c;t.needsUpdate=true;});
  texs.set(name,e);return e;}
const SURF_V=["#include <common>\nvarying vec3 gwP,gwW;",`#include <begin_vertex>
{vec4 q=vec4(transformed,1.);vec3 m=objectNormal;
#ifdef USE_INSTANCING
q=instanceMatrix*q;mat3 im=mat3(instanceMatrix);m/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));m=im*m;
#endif
mat3 mm=mat3(modelMatrix);vec3 k=vec3(dot(mm[0],mm[0]),dot(mm[1],mm[1]),dot(mm[2],mm[2]));gwP=(modelMatrix*q).xyz;gwW=mm*(m/k);}`];
const SURF_F=`#include <common>
varying vec3 gwP,gwW;uniform sampler2D gwA,gwN;uniform vec4 gwS,gwT;vec2 gwUv;vec3 gwTx,gwTy,gwWn0;`;
const SURF_MAP=`{gwWn0=normalize(gwW)*(gl_FrontFacing?1.:-1.);vec3 a=abs(gwWn0);
  if(a.y>a.x&&a.y>a.z){gwUv=gwP.xz;gwTx=vec3(1.,0.,0.);gwTy=vec3(0.,0.,-1.);}
  else if(a.x>a.z){gwUv=vec2(gwP.z,-gwP.y);gwTx=vec3(0.,0.,1.);gwTy=vec3(0.,1.,0.);}
  else{gwUv=vec2(gwP.x,-gwP.y);gwTx=vec3(1.,0.,0.);gwTy=vec3(0.,1.,0.);}
  gwUv*=gwS.xy;vec3 t=texture2D(gwA,gwUv).rgb;
#ifndef GW_LOW
  t*=.93+.14*clamp(dot(texture2D(gwA,gwUv*.173+.37).rgb,vec3(.2126,.7152,.0722))/gwS.w*.5,0.,1.);
#endif
  diffuseColor.rgb*=gwT.a>.5?gwT.rgb*(dot(t,vec3(.2126,.7152,.0722))/gwS.w):t*gwT.rgb;}`;
const SURF_ROUGH=`float roughnessFactor=roughness;
#ifndef GW_LOW
vec3 gwNt=texture2D(gwN,gwUv).xyz;roughnessFactor=clamp(gwNt.b+roughness,.04,1.);
#endif`;
const SURF_NORMAL=`#ifndef GW_LOW
{vec2 s=(gwNt.xy*2.-1.)*gwS.z;normal=normalize((viewMatrix*vec4(gwWn0+gwTx*s.x+gwTy*s.y,0.)).xyz);}
#endif`;
function surfMaterial(name,o,low,used){
  const T=window.THREE;
  if(name==="glass-frost")return new T.MeshStandardMaterial({color:o.c??0xe9f0f0,roughness:.55,metalness:0,transparent:true,opacity:o.a??.86,depthWrite:true});
  const d=SURF[name];if(!d){console.warn("[rooms] 없는 표면",name);return new T.MeshStandardMaterial({color:o.c??0xbbbbbb,roughness:.8});}
  const A=texture(name,true,low),N=low?null:texture(name+"-n",false,low),k=o.s||1,c=new T.Color(o.c??0xffffff),tint=o.c!=null&&(d[5]||o.tint)?1:0;
  // 조립 중에 이전 층을 닫아도 이 방이 이미 쓰는 그림은 남긴다.
  if(!used.has(name)){used.add(name);A.n++;}
  if(N&&!used.has(name+"-n")){used.add(name+"-n");N.n++;}
  const m=new T.MeshStandardMaterial({roughness:low?Math.max(.05,Math.min(1,d[3]+(o.r||0))):(o.r||0),metalness:0,side:o.side??T.FrontSide});m.userData.surf={name,lum:d[2],c:c.getHex(),tint};
  const U={gwA:{value:A.t},gwN:{value:N?.t||null},gwS:{value:new T.Vector4(1/(d[0]*k),1/(d[1]*k),d[4]*(o.n??1),d[2])},gwT:{value:new T.Vector4(c.r,c.g,c.b,tint)}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);sh.vertexShader=sh.vertexShader.replace("#include <common>",SURF_V[0]).replace("#include <begin_vertex>",SURF_V[1]);
    sh.fragmentShader=(low?"#define GW_LOW\n":"")+sh.fragmentShader.replace("#include <common>",SURF_F).replace("#include <map_fragment>",SURF_MAP).replace("#include <roughnessmap_fragment>",SURF_ROUGH).replace("#include <normal_fragment_maps>",SURF_NORMAL);};
  m.customProgramCacheKey=()=>"gwsurf1"+(low?"L":"");return m;}

/* ───────── 구운 빛을 셰이더에 더하기. sh 는 three.js 가 만든 셰이더, still 이면 실시간 등을 아예 계산하지 않는다 ───────── */
const BAKE=`
uniform highp sampler3D gwL0,gwL1;uniform sampler2D gwLA;uniform vec3 gwLo,gwLd,gwLn,gwLe,gwLc;uniform vec4 gwLs,gwLm[6];
vec3 gwWp,gwWn;
vec3 gwGrid(vec3 p,vec3 n){vec3 u=((p-gwLo)/gwLd+.5)/gwLn;vec4 a=texture(gwL0,u),b=texture(gwL1,u);vec3 r=b.xyz*2.-1.;float l=min(length(r),.97);
  float q=max(.5+.5*dot(r/max(l,1e-4),n),1e-3),e=1.+2.*l,c=(1.-l)/(1.+l);return a.rgb*a.rgb*gwLs.x*(c+(1.-c)*(e+1.)*pow(q,e));}
vec3 gwBake(vec3 p,vec3 n){
  vec3 E=gwGrid(p+n*min(gwLd.x,gwLd.y)*.55,n);
  // 방을 이루는 넓은 면(바닥, 천장, 네 벽)은 촘촘한 지도에서 읽는다
  vec3 a=abs(n),f=clamp((p-gwLe)/gwLc,0.,1.);vec4 m=vec4(0.);vec2 s=vec2(0.);float w=0.;bool g=false;
  if(a.y>.9){s=f.xz;if(n.y>0.){m=gwLm[0];w=1.;g=true;}else{m=gwLm[1];w=1.-smoothstep(.08,.16,gwLe.y+gwLc.y-p.y);}}
  else if(a.x>.9){s=vec2(f.z,1.-f.y);if(n.x>0.){m=gwLm[2];w=1.-smoothstep(.08,.16,p.x-gwLe.x);}else{m=gwLm[3];w=1.-smoothstep(.08,.16,gwLe.x+gwLc.x-p.x);}}
  else if(a.z>.9){s=vec2(f.x,1.-f.y);if(n.z>0.){m=gwLm[4];w=1.-smoothstep(.08,.16,p.z-gwLe.z);}else{m=gwLm[5];w=1.-smoothstep(.08,.16,gwLe.z+gwLc.z-p.z);}}
  vec4 t=texture(gwLA,m.xy+m.zw*s);if(g)w*=1.-smoothstep(.03,.07,abs(p.y-gwLe.y-(1.-t.a)*gwLs.w));if(m.z<=0.)w=0.;
  return mix(E,t.rgb*t.rgb*gwLs.y,w)*gwLs.z;}
vec3 gwBox(vec3 d){vec3 i=1./(d+vec3(1e-5)),m=max((gwLe-gwWp)*i,(gwLe+gwLc-gwWp)*i);return normalize(gwWp+d*min(min(m.x,m.y),m.z)-(gwLe+gwLc*vec3(.5,.45,.5)));}
`;
const LIT=still=>`gwWp=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz;gwWn=normalize((vec4(normal,0.)*viewMatrix).xyz);vec3 gwE=gwBake(gwWp,gwWn);
${still?`vec3 geometryPosition=-vViewPosition;vec3 geometryNormal=normal;vec3 geometryViewDir=normalize(vViewPosition);vec3 geometryClearcoatNormal=vec3(0.);
vec3 iblIrradiance=vec3(0.);vec3 irradiance=gwE*PI;vec3 radiance=vec3(0.);vec3 clearcoatRadiance=vec3(0.);`:`#include <lights_fragment_begin>
irradiance+=gwE*PI;`}`;
let MAPS=null,ENVP=null;
function chunks(){if(MAPS)return;const C=window.THREE.ShaderChunk;
  // 환경 그림은 반사에만 쓰고(확산광은 구운 빛이 맡는다) 방 크기에 맞춰 시차를 고친다. 어두운 구석에서는 반사도 어둡게
  MAPS=C.lights_fragment_maps.replace(/iblIrradiance\s*\+=\s*getIBLIrradiance\(\s*geometryNormal\s*\);/,"").replace("radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );","radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )*clamp(dot(gwE,vec3(.3333))*1.6,.08,1.25);");
  ENVP=C.envmap_physical_pars_fragment.replace("textureCubeUV( envMap, reflectVec, roughness )","textureCubeUV( envMap, gwBox(reflectVec), roughness )");}
function lightShader(sh,L,still,low){
  chunks();Object.assign(sh.uniforms,L.U);let f=sh.fragmentShader;const at=f.indexOf("#include <common>")>=0?"#include <common>":"#include <packing>";
  f=f.replace(at,at+BAKE).replace("#include <lights_fragment_begin>",LIT(still)).replace("#include <lights_fragment_maps>",MAPS+(low&&still?`
#ifdef STANDARD
{vec3 v=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);radiance+=gwGrid(gwWp+v*.9,v)*gwLs.z*(1.-material.roughness*.6);}
#endif`:""));
  // 상자 시차 함수는 반사 함수보다 앞에 있어야 한다: BAKE 가 common 뒤에 있으므로 이대로 쓸 수 있다
  sh.fragmentShader=f.replace("#include <envmap_physical_pars_fragment>",ENVP);}
function lightMaterial(m,L,still,low){
  if(!m||m.userData.gwLit||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial))return;m.userData.gwLit=1;
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey,stock=window.THREE.Material.prototype.customProgramCacheKey;
  m.onBeforeCompile=function(sh,r){prev?.call(this,sh,r);lightShader(sh,L,still,low);};
  m.customProgramCacheKey=function(){return (key===stock?String(prev):key.call(this))+"|gwlit2"+(still?"s":"")+(low?"L":"");};m.needsUpdate=true;}

/* ───────── 구운 파일 읽기 ───────── */
async function unzip(buf){const h=new Uint8Array(buf,0,2);if(h[0]!==0x1f||h[1]!==0x8b)return buf;if(window.DecompressionStream)return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  if(!window.pako)await new Promise((ok,no)=>{const s=document.createElement("script");s.src=url("vendor/pako-inflate.min.js");s.onload=ok;s.onerror=no;document.head.appendChild(s);});const o=(pako.ungzip||pako.inflate)(new Uint8Array(buf));return o.buffer.slice(o.byteOffset,o.byteOffset+o.byteLength);}
let index=null;
const listed=()=>index||(index=fetch(url("room-light/index.json")).then(r=>r.ok?r.json():{}).catch(()=>({})));
async function readLight(id,def,low){
  if(QS.get("roombake")==="0")return null;const I=await listed();if(!I[id])return null;const T=window.THREE;
  try{
    const r=await fetch(url("room-light/"+id+".bin.gz")+(ver?"&":"?")+"h="+I[id]);if(!r.ok)return null;const buf=await unzip(await r.arrayBuffer()),dv=new DataView(buf);if(dv.getUint32(0,true)!==0x31544c52)throw Error("머리가 다름");
    const n=dv.getUint32(4,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,n)));let o=8+n;const take=l=>{const a=new Uint8Array(buf.slice(o,o+l));o+=l;return a;};
    const [nx,ny,nz]=J.grid.n,N=nx*ny*nz*4,g0=take(N),g1=take(N),img=take(J.atlas.bytes),env=J.env?take(J.env.bytes):null;
    const vol=a=>{const t=new T.Data3DTexture(a,nx,ny,nz);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.ClampToEdgeWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t;};
    const bm=await createImageBitmap(new Blob([img],{type:"image/webp"}),{premultiplyAlpha:"none",colorSpaceConversion:"none"}),A=new T.Texture(bm);A.flipY=false;A.generateMipmaps=false;A.minFilter=A.magFilter=T.LinearFilter;A.needsUpdate=true;
    const b=J.box,hx=.5/J.atlas.w,hy=.5/J.atlas.h,M=J.atlas.maps.map(m=>m?new T.Vector4(m[0]/J.atlas.w+hx,m[1]/J.atlas.h+hy,m[2]/J.atlas.w-2*hx,m[3]/J.atlas.h-2*hy):new T.Vector4());
    const L={J,g0,g1,env,tex:[A],U:{gwL0:{value:vol(g0)},gwL1:{value:vol(g1)},gwLA:{value:A},gwLo:{value:new T.Vector3(...J.grid.o)},gwLd:{value:new T.Vector3(...J.grid.d)},gwLn:{value:new T.Vector3(nx,ny,nz)},
      gwLe:{value:new T.Vector3(b[0],b[1],b[2])},gwLc:{value:new T.Vector3(b[3]-b[0],b[4]-b[1],b[5]-b[2])},gwLs:{value:new T.Vector4(J.grid.s,J.atlas.s,def.bright||1,J.atlas.rise||0)},gwLm:{value:M}}};
    L.tex.push(L.U.gwL0.value,L.U.gwL1.value);return L;
  }catch(e){console.warn("[rooms] 구운 빛",id,e);return null;}
}
// 격자에서 한 자리의 빛: 평균 색 [r,g,b] 와 주로 오는 쪽(길이는 치우친 정도). 아바타 등에 쓴다
function sampleLight(L,x,y,z,out){
  const g=L.J.grid,[nx,ny,nz]=g.n,u=[(x-g.o[0])/g.d[0],(y-g.o[1])/g.d[1],(z-g.o[2])/g.d[2]],i=u.map((v,k)=>Math.max(0,Math.min(g.n[k]-1.001,v))),b=i.map(Math.floor),f=i.map((v,k)=>v-b[k]);out.fill(0);
  for(let c=0;c<8;c++){const X=Math.min(nx-1,b[0]+(c&1)),Y=Math.min(ny-1,b[1]+(c>>1&1)),Z=Math.min(nz-1,b[2]+(c>>2)),w=(c&1?f[0]:1-f[0])*(c>>1&1?f[1]:1-f[1])*(c>>2?f[2]:1-f[2]),q=(X+nx*(Y+ny*Z))*4;for(let k=0;k<3;k++){out[k]+=w*L.g0[q+k]/255;out[k+3]+=w*(L.g1[q+k]/127.5-1);}}
  for(let k=0;k<3;k++)out[k]=out[k]*out[k]*g.s;return out;}

/* ───────── 방 열기 전 준비: 부품 묶음과 구운 빛을 받아 둔다 ───────── */
// Only picture and leaf materials sample the atlas. Check every LOD once
// per shared part, including hidden pieces that can appear during a visit.
const pictured=new WeakMap();
function needsAtlas(f,k){
  const p=f.parts[k];
  if(pictured.has(p))return pictured.get(p);
  const table=f.stage.U.uKitM.value,P=f.D.P;
  for(const [,,base,count] of p.lods){
    for(let i=base;i<base+count;i++){
      const kind=table[(P[4*i+3]&63)*2+1]?.w;
      if(kind===3||kind===11||kind==null){pictured.set(p,true);return true;}
    }
  }
  pictured.set(p,false);return false;
}
function deferAtlas(f,load){
  for(let i=0;i<f.n;i++)if(needsAtlas(f,f.part[i]))return false;
  // A new prop or an ID replacement can still need the picture later.
  f.needPart=k=>{
    if(needsAtlas(f,k)){
      f.needPart=null;
      if(!f.stage.gone)load(f);
    }
  };
  return true;
}
API.needs=def=>!!(def.kits?.length)||def.baked!==false;
API.prepare=async(def,renderer,low)=>{
  const T=window.THREE,scene=new T.Scene(),pre={scene,low,stage:null,light:null,used:false};
  if(def.kits?.length&&!window.Kit)await loadKit();
  pre.light=await readLight(def.light||def.id,def,low);
  if(def.kits?.length&&window.Kit?.stage)try{
    const L=pre.light,still=!def.live;
    pre.stage=Kit.stage(renderer,scene,{low,extend:L?sh=>lightShader(sh,L,still,low):null,key:L?"gwlit2"+(still?"s":"")+(low?"L":""):"room"});
    pre.stage.deferAtlas=deferAtlas;
    // 충돌과 상호작용은 가구가 없어도 만들어진다. 하나라도 빠지면 지금 방에 머문다.
    const packs=await Promise.all(def.kits.map(k=>pre.stage.load(k))),i=packs.indexOf(null);
    if(i>=0)throw Error("Missing room kit: "+def.kits[i]);
  }catch(e){API.release(pre);throw e;}
  return pre;
};
let pendingKit;
function loadKit(){
  if(!pendingKit)pendingKit=new Promise((ok,no)=>{
    const s=document.createElement("script");s.src=url("kit.js");
    s.onerror=e=>{s.remove();no(e);};
    s.onload=()=>window.Kit?ok():s.onerror(Error("kit.js"));
    document.head.appendChild(s);
  }).finally(()=>{pendingKit=null;});
  return pendingKit;
}

/* ───────── build(c) 도구 ───────── */
const NOP={set(){},hide(){}};
API.tools=(c,r,pre,low)=>{
  const T=window.THREE,def=c.def,K=r.look={windows:[],lamps:[],surfs:new Set(),parts:[],pre,low,mats:new Map()},B=new Map();
  const batch=n=>{let b=B.get(n);if(!b)B.set(n,b=pre.stage.batch(n));return b;};
  c.part=(id,x,y,z,o={})=>{const n=pre?.stage?.find(id,def.kits);if(!n){if(!K["_"+id]){K["_"+id]=1;console.warn("[rooms] 없는 부품",id);}return NOP;}
    const b=batch(n),base={age:.12,far:90,...o};let G=null;if(o.to){G=o.to;delete base.to;}
    const place=(x,y,z,p)=>{const q={...p};if(G){G.updateWorldMatrix(true,false);const v=new T.Vector3(x,y,z).applyMatrix4(G.matrixWorld),d=new T.Vector3(0,0,1).transformDirection(G.matrixWorld);x=v.x;y=v.y;z=v.z;q.yaw=(q.yaw||0)+Math.atan2(d.x,d.z);}return [x,y,z,q];};
    const i=b.put(id,...place(x,y,z,base));K.parts.push([n,id,b,i]);let last=base;
    return {set(x,y,z,p){last={...last,...p};b.set(i,...place(x,y,z,last));},hide(v=true){b.hide(i,v);}};};
  c.partMesh=(id,o={})=>{const n=pre?.stage?.find(id,def.kits),f=n&&pre.stage.family(n);if(!f)return new T.Mesh(new T.BoxGeometry(.01,.01,.01),c.mat(0x888888));const g=Kit.geometry(f,id,o.lod??0,o.size);return new T.Mesh(g,new T.MeshStandardMaterial({color:o.c??0xffffff,vertexColors:true,roughness:o.r??.55,metalness:o.m??0}));};
  c.surf=(name,o={})=>{const k=name+JSON.stringify(o);let m=K.mats.get(k);if(!m)K.mats.set(k,m=surfMaterial(name,o,low,K.surfs));return m;};
  c.window=(x,y,z,w,h,o={})=>{K.windows.push({x,y,z,w,h,ry:o.ry||0,sky:o.sky??1});};
  c.lamp=(x,y,z,w,d,o={})=>{K.lamps.push({x,y,z,w,d,ry:o.ry||0,c:o.c??0xfffaf1,i:o.i??1,down:o.down??1});};
  c.baked=!!pre?.light;};

/* 방을 다 만든 뒤: 부품을 장면에 걸고, 구운 빛이 있으면 모든 재질에 입히고 실시간 등을 치운다. 없으면 어림 등을 단다 */
// A room's quality stays fixed for the visit. In low quality both color
// and shadow passes start at level 1, except for single-level props.
// Keep the shared kit intact for later visits and standalone geometry.
function packRoomParts(f,ids,full,prefixBytes){
  const g=f.geo,a=g.attributes,src=g.index.array;
  const attrs=[a.aP,a.aN,a.aC,a.aT];
  let nv=0,ni=0;
  for(const k of ids){
    const levels=f.parts[k].lods;
    for(let j=levels.length>1?1:0;j<levels.length;j++){
      const [,n,,v,clear=0]=levels[j];nv+=v;ni+=n+clear;
    }
  }
  // Count the additional CPU copy as well as the GPU upload.
  const bytes=20*nv+ni*src.BYTES_PER_ELEMENT;
  if(!nv||!ni||bytes*2+16384>prefixBytes||(src.BYTES_PER_ELEMENT===2&&nv>65535))return false;
  const next=attrs.map(t=>new t.array.constructor(nv*t.itemSize)),indices=new src.constructor(ni);
  const parts=f.parts.slice();
  let to=0,at=0;
  for(const k of ids){
    const p=f.parts[k],lods=p.lods.slice();
    parts[k]={...p,lods};
    for(let j=lods.length>1?1:0;j<lods.length;j++){
      const [start,n,v,count,clear=0]=lods[j],end=start+n+clear;
      if(end>src.length||v+count>a.aP.count)return false;
      for(let i=0;i<attrs.length;i++){
        const q=attrs[i],s=q.itemSize;
        next[i].set(q.array.subarray(v*s,(v+count)*s),to*s);
      }
      lods[j]=[at,n,to,count,clear];
      for(let i=start;i<end;i++){
        const local=src[i]-v;
        if(local<0||local>=count)return false;
        indices[at++]=to+local;
      }
      to+=count;
    }
    if(lods.length>1)lods[0]=lods[1];
  }
  attrs.push(g.index);next.push(indices);
  for(let i=0;i<attrs.length;i++){
    const q=attrs[i];full.push([q,q.array,q.count]);
    q.array=next[i];q.count=next[i].length/q.itemSize;
  }
  f.drawParts=parts;
  return true;
}
function fitRoomBuffers(f){
  const ids=new Set(f.part.subarray(0,f.n)),g=f.geo;
  let nv=0,ni=0;
  for(const k of ids)for(const [i,n,v,count,glass] of f.parts[k].lods){
    nv=Math.max(nv,v+count);
    ni=Math.max(ni,i+n+(glass||0));
  }
  const a=g.attributes;
  if(!nv||!ni||nv>a.aP.count||ni>g.index.count)return;
  const full=[];
  function limit(attr,count){
    if(count>=attr.count)return;
    full.push([attr,attr.array,attr.count]);
    attr.array=attr.array.subarray(0,count*attr.itemSize);
    attr.count=count;
  }
  if(!window.__lean||!f.low||f.stage.world||!packRoomParts(f,ids,full,nv*20+ni*g.index.array.BYTES_PER_ELEMENT)){
    // position and normal are aliases of aP and aN.
    for(const attr of [a.aP,a.aN,a.aC,a.aT])limit(attr,nv);
    limit(g.index,ni);
  }
  if(!full.length)return;
  const next=f.needPart;
  f.needPart=k=>{
    if(ids.has(k))return;
    // Three cannot resize uploaded buffers in place.
    g.dispose();
    for(const [attr,array,count] of full){attr.array=array;attr.count=count;}
    f.drawParts=null;f.stamp++;
    f.needPart=next;next?.(k);
  };
}
API.finish=(r,def,low)=>{
  const T=window.THREE,K=r.look;if(!K)return;const pre=K.pre,L=pre?.light;pre?.stage?.mount(fitRoomBuffers);r.stage=pre?.stage||null;r.light=L;
  r.ready=Promise.all([...K.surfs].map(n=>texs.get(n).ready));
  if(L){
    const still=!def.live,off=[];
    r.scene.traverse(o=>{if(o.isLight){if(!def.live||o.isAmbientLight||o.isHemisphereLight)off.push(o);}else if(o.material&&!o.isKitMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(!m.userData.gpKind)lightMaterial(m,L,still,low);});
    for(const o of off){o.removeFromParent();o.shadow?.dispose?.();o.target?.removeFromParent?.();}
    const hemi=new T.HemisphereLight(0xffffff,0xffffff,Math.PI),key=new T.DirectionalLight(0xffffff,0);r.scene.add(hemi,key,key.target);r.dyn={hemi,key,v:new Float32Array(6)};
  }else if(K.lamps.length||K.windows.length)rough(r,K,low);
};
// 굽기 전 어림 조명: 반구등 하나, 창 쪽 방향등 하나, 등 무리 가운데마다 점광 하나(그림자 없음)
function rough(r,K,low){
  const T=window.THREE,s=r.scene;let has=false;s.traverse(o=>{if(o.isLight)has=true;});if(has)return;
  s.add(new T.HemisphereLight(0xffffff,0xb9ad9c,1.7+Math.min(1,K.windows.length*.12)));
  let nx=0,nz=0;for(const w of K.windows){nx+=Math.sin(w.ry)*w.w*w.h;nz+=Math.cos(w.ry)*w.w*w.h;}if(nx||nz){const l=Math.hypot(nx,nz),d=new T.DirectionalLight(0xe6f0ff,.9);d.position.set(-nx/l*5,4,-nz/l*5);s.add(d);}
  const n=Math.min(low?2:4,K.lamps.length);if(!n)return;const C=[];for(let i=0;i<n;i++)C.push({...K.lamps[Math.floor((i+.5)*K.lamps.length/n)]});
  for(let t=0;t<6;t++){const a=C.map(()=>[0,0,0,0]);for(const l of K.lamps){let b=0,m=1e9;C.forEach((c,i)=>{const d=(c.x-l.x)**2+(c.z-l.z)**2;if(d<m){m=d;b=i;}});a[b][0]+=l.x;a[b][1]+=l.y;a[b][2]+=l.z;a[b][3]++;}C.forEach((c,i)=>{if(a[i][3]){c.x=a[i][0]/a[i][3];c.y=a[i][1]/a[i][3];c.z=a[i][2]/a[i][3];}});}
  const b=r.def.bounds,R=Math.max(6,Math.hypot(b.x1-b.x0,b.z1-b.z0)/Math.sqrt(n));for(const c of C){const p=new T.PointLight(c.c,9*Math.min(1.6,K.lamps.length/n*.35+.6),R*1.6,1.4);p.position.set(c.x,Math.min(c.y-.25,(r.def.h||2.6)-.4),c.z);s.add(p);}
}
/* 매 프레임: 아바타가 선 자리의 빛을 등 둘에 옮긴다 */
const _o=new Float32Array(6);
API.frame=(r,x,y,z)=>{const D=r.dyn,L=r.light;if(!D||!L)return;sampleLight(L,x,y+1.1,z,_o);const k=L.U.gwLs.value.z,l=Math.min(.95,Math.hypot(_o[3],_o[4],_o[5])),up=1+.75*_o[4],dn=1-.75*_o[4],v=D.v,a=.18;for(let i=0;i<6;i++)v[i]+=(_o[i]-v[i])*(v[6-1]===0&&v[0]===0?1:a);
  D.hemi.color.setRGB(v[0]*up*k,v[1]*up*k,v[2]*up*k);D.hemi.groundColor.setRGB(v[0]*dn*k,v[1]*dn*k,v[2]*dn*k);D.key.color.setRGB(v[0],v[1],v[2]);D.key.intensity=Math.PI*k*l*1.1;D.key.position.set(x+v[3]*4,y+1.1+Math.max(.4,v[4])*4,z+v[5]*4);D.key.target.position.set(x,y+1.1,z);D.key.target.updateMatrixWorld();};
/* 반사 그림(고품질): 구운 파일에 든 방 한가운데 둘레 그림으로 만든다 */
API.reflect=async(r,renderer,def)=>{const L=r.light;if(!L?.env||r.look.low)return;const T=window.THREE;
  try{const bm=await createImageBitmap(new Blob([L.env],{type:"image/webp"}),{premultiplyAlpha:"none",colorSpaceConversion:"none"}),w=bm.width,h=bm.height,cv=document.createElement("canvas");cv.width=w;cv.height=h;const x=cv.getContext("2d");x.drawImage(bm,0,0);const p=x.getImageData(0,0,w,h).data,D=new Float32Array(w*h*4),s=L.J.env.s*(def.bright||1);
    for(let i=0;i<w*h;i++){const y=h-1-Math.floor(i/w),j=(y*w+i%w)*4;for(let k=0;k<3;k++){const v=p[j+k]/255;D[i*4+k]=v*v*s;}D[i*4+3]=1;}
    if(r.disposed)return;const t=new T.DataTexture(D,w,h,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;
    const pm=new T.PMREMGenerator(renderer),rt=pm.fromEquirectangular(t);t.dispose();pm.dispose();if(r.disposed){rt.dispose();return;}r.env=rt;r.scene.environment=rt.texture;
  }catch(e){console.warn("[rooms] 반사",e);}};
API.release=r=>{
  // 조립 도중 실패하면 finish 전이라 준비 기록에만 자원이 있다.
  const K=r.look,pre=K?.pre;
  (r.stage??pre?.stage)?.dispose();r.env?.dispose();
  for(const t of (r.light??pre?.light)?.tex||[]){t.dispose();t.image?.close?.();}
  if(K)for(const n of K.surfs){const e=texs.get(n);if(e&&--e.n<=0){e.t.dispose();e.t.image?.close?.();texs.delete(n);}}
};
API._={SURF,sampleLight,lightShader};
})();
