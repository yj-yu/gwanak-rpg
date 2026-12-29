/* 지면 디테일 (ground-detail.js, 2026-12-24)
   땅 셰이더에 CC0 스캔(잔디, 닳은 풀밭, 흙, 낙엽, 자갈 섞인 비탈, 솔잎)을 월드 좌표로 입힌다.
   - 자연 지면은 바닥 캔버스 알파(ALPHA/255)로, 길과 포장, 경기장 칠은 불투명(255)으로 구분한다.
     예전에는 10m 토지피복 색을 늘린 뒤 색 거리로 재질을 골라서, 두 색 사이의 어느 재질도 아닌 색이 길가에 물결 띠로 나왔다.
   - 배치 지도(mask): R 흙 드러남, G 낙엽, B 벽과의 가까움. 경계 모양은 셰이더가 잡음과 스캔 높이로 또렷하게 자른다.
   - 낮음: 디테일 1장(네 재질 명암을 RGBA에 묶음) + 배치 지도 1장. 보통 이상: 재질 배열 텍스처 두 배율 + 노멀.
   textures.js 가 GroundDetail.install 을 부른다. ?grounddetail=0 이면 예전 셰이더. */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search);
const API=window.GroundDetail={off:!T||QS.get("grounddetail")==="0"||QS.get("tex")==="0",ALPHA:224,PRACTICE_ALPHA:192,ready:false,stats:{}};
if(API.off){API.ALPHA=255;API.PRACTICE_ALPHA=250;return;}
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const lowNow=()=>{const t=(window.GFX&&GFX.tier)||QS.get("gfx")||(MOBILE?"low":"mid");return t==="low"||t==="ultralow";};
const N=512,LAYERS=["grass","worn","soil","litter","stone","needle"];
const SIZE=[1.5,2.2,2.1,1.9,2.8,2.0]; // 타일 한 변(m)
/* 계절별 평균색(sRGB). 순서는 LAYERS + 마른 잔디. 사진 색은 이 평균 둘레의 변화로만 쓴다 */
const SEASON={
  spring:["#74834c","#7f8159","#8c7b63","#77664f","#857d6b","#74624c","#a39768"],
  summer:["#647a3f","#747a4b","#87765e","#6d5e48","#807865","#6c5c47","#87894f"],
  autumn:["#8b8551","#8e8055","#8c7a60","#8d6c40","#857b67","#7b6347","#a8935f"],
  winter:["#a69468","#9a8763","#8a7a64","#836a4d","#867e6e","#75624d","#b7a578"]};
/* 나무 밑: [낙엽이 물러나는 만큼, 맨흙이 물러나는 만큼, 낙엽 사이로 올라온 풀과 이끼]. 실제 캠퍼스 비탈은 봄, 여름에 풀과 덤불이 덮고 가을에야 낙엽이 덮는다(로드뷰 2026-08) */
const UNDER={spring:[.20,.17,.62],summer:[.27,.22,.80],autumn:[.02,.02,.14],winter:[.08,0,0]};
const MOSS={spring:"#64733f",summer:"#566b36",autumn:"#7b7748",winter:"#8f8460"};
const wait0=()=>new Promise(r=>setTimeout(r,0));
const loadImage=src=>new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src;});
const LIN=new Float32Array(256);for(let i=0;i<256;i++){const s=i/255;LIN[i]=s<=.04045?s/12.92:Math.pow((s+.055)/1.055,2.4);}
// Ground WebP files store colour above height. Keep network requests in
// parallel, but pull just one 512 KiB strip into JS at a time. Low detail
// never samples height. Do not retain partial tiles when an image fails.
const tile=name=>loadImage("tex/ground-"+name+".webp");
async function strips(im,h,rows,read){
  const c=document.createElement("canvas"),step=N/2;
  c.width=N;c.height=step;
  try{
    const g=c.getContext("2d",{willReadFrequently:true});
    for(let y=0;y<rows;y+=step){
      g.drawImage(im,0,-y,N,h);
      read(g.getImageData(0,0,N,step).data,y*N);
      if(y+step<rows)await wait0();
    }
  }finally{c.width=c.height=0;}
}
function sampler(t,srgb,R){t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;
  t.anisotropy=Math.max(1,Math.min(MOBILE?4:8,R.capabilities.getMaxAnisotropy()));if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;}

const U={gdPack:{value:null},gdArr:{value:null},gdNrm:{value:null},gdMask:{value:null},gdMB:{value:new T.Vector4(0,0,1,1)},
  gdPr:{value:new T.Vector4(1e6,1e6,-1e6,-1e6)},gdT:{value:Array.from({length:7},()=>new T.Color())},gdMean:{value:LAYERS.map(()=>new T.Vector3(.2,.2,.2))},
  gdUnder:{value:new T.Vector3()},gdSnow:{value:0},gdMoss:{value:new T.Color()},dAsph:{value:null},dPave:{value:null},dAmt:{value:1},dDry:{value:0}};
API.uniforms=U;

/* 낮음: 잔디, 흙, 낙엽, 아스팔트의 명암비(평균 0.5)를 한 장에 */
async function buildPack(R){
  if(U.gdPack.value)return true;
  const src=await Promise.all([tile("grass"),tile("soil"),tile("litter"),loadImage("tex/asphalt.jpg")]);if(src.some(x=>!x))return false;
  const out=new Uint8Array(N*N*4),lu=new Float32Array(N*N);
  for(let c=0;c<4;c++){
    let sum=0;
    await strips(src[c],c===3?N:N*2,N,(d,base)=>{
      for(let k=0,i=base;k<d.length;k+=4,i++)sum+=lu[i]=LIN[d[k]]*.2126+LIN[d[k+1]]*.7152+LIN[d[k+2]]*.0722;
    });
    src[c]=null;
    const m=sum/(N*N)*2;
    for(let i=0;i<N*N;i++)out[i*4+c]=Math.min(255,lu[i]/m*255+.5);
    await wait0();
  }
  U.gdPack.value=sampler(new T.DataTexture(out,N,N,T.RGBAFormat,T.UnsignedByteType),false,R);return true;}
/* 보통 이상: 색(RGB) + 높이(A) 배열과 높이에서 구한 기울기(RG) 배열 */
async function buildArrays(R,active=()=>true){
  if(U.gdArr.value)return true;
  const src=await Promise.all(LAYERS.map(tile));if(src.some(x=>!x)||!active())return false;
  const n2=N*N,col=new Uint8Array(n2*4*LAYERS.length),nrm=new Uint8Array(n2*2*LAYERS.length);
  for(let l=0;l<LAYERS.length;l++){
    const o=l*n2*4,q=l*n2*2,m=[0,0,0],gain=l===0?.9:2.2;
    await strips(src[l],N*2,N*2,(d,base)=>{
      if(base<n2){
        for(let k=0,i=o+base*4;k<d.length;k+=4,i+=4)
          for(let c=0;c<3;c++){col[i+c]=d[k+c];m[c]+=LIN[d[k+c]];}
      }else{
        for(let k=0,i=o+(base-n2)*4+3;k<d.length;k+=4,i+=4)col[i]=d[k];
      }
    });
    src[l]=null;
    const H=(x,y)=>col[o+(((y+N)%N)*N+(x+N)%N)*4+3];
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,gx=(H(x-1,y)-H(x+1,y))*gain,gy=(H(x,y-1)-H(x,y+1))*gain;
      nrm[q+i*2]=Math.max(0,Math.min(255,127.5+gx));nrm[q+i*2+1]=Math.max(0,Math.min(255,127.5+gy));}
    U.gdMean.value[l].set(m[0]/n2,m[1]/n2,m[2]/n2);await wait0();if(!active())return false;}
  const a=new T.DataArrayTexture(col,N,N,LAYERS.length);a.format=T.RGBAFormat;U.gdArr.value=sampler(a,true,R);
  const b=new T.DataArrayTexture(nrm,N,N,LAYERS.length);b.format=T.RGFormat;U.gdNrm.value=sampler(b,false,R);
  return true;}

/* ───────── 배치 지도 ───────── */
const ROAD={trunk:12,trunk_link:8,primary:11,primary_link:7,secondary:10,secondary_link:7,tertiary:9,residential:7,living_street:6,unclassified:6,service:5};
let MC=null,mg=null,MX,MZ,mk;
function buildMask(G,R){
  const D=G.D,[x0,z0,x1,z1]=D.bounds,W=lowNow()?768:1536,H=Math.round(W*(z1-z0)/(x1-x0));mk=W/(x1-x0);
  // Match the mobile __keep2d limit before drawing the roads and building edges.
  const scale=T.__mobGuarded?Math.min(1,1024/Math.max(W,H)):1;
  MC=document.createElement("canvas");MC.translate=false;MC.__keep2d=true;
  MC.width=Math.max(1,Math.round(W*scale));MC.height=Math.max(1,Math.round(H*scale));
  mg=MC.getContext("2d");MX=x=>(x-x0)*mk;MZ=z=>(z-z0)*mk;
  if(scale<1)mg.scale(MC.width/W,MC.height/H);
  // 10m 토지피복은 '무엇이 있나'만 정한다: [흙 드러남, 낙엽]. 건물 사이(50)는 풀, 닳은 땅, 흙이 섞인 화단과 비탈이다(항공사진 2026-01).
  const C={10:[.44,.74],20:[.42,.48],30:[.20,.05],40:[.42,.08],50:[.37,.20],60:[.74,.04],80:[.55,.05],90:[.36,.10]};
  const rw=212,rh=Math.round(rw*H/W),s=document.createElement("canvas");s.width=rw;s.height=rh;const c=s.getContext("2d"),im=c.createImageData(rw,rh);
  for(let j=0;j<rh;j++)for(let i=0;i<rw;i++){const v=C[D.landCover?.(x0+(i+.5)/rw*(x1-x0),z0+(j+.5)/rh*(z1-z0))]||C[30],k=(j*rw+i)*4;im.data[k]=v[0]*255;im.data[k+1]=v[1]*255;im.data[k+3]=255;}
  c.putImageData(im,0,0);mg.imageSmoothingEnabled=true;mg.imageSmoothingQuality="high";mg.drawImage(s,0,0,W,H);s.width=s.height=0;
  const line=(p,close)=>{mg.beginPath();p.forEach((q,i)=>i?mg.lineTo(MX(q[0]),MZ(q[1])):mg.moveTo(MX(q[0]),MZ(q[1])));if(close)mg.closePath();};
  for(const a of D.a)if(/^(grass|park|garden)$/.test(a.t)){mg.fillStyle=a.t==="grass"?"rgb(38,10,0)":"rgba(56,40,0,.6)";line(a.p,true);mg.fill();}
  // 길섶: 사람과 차가 밟는 가장자리는 풀이 성기다
  mg.globalCompositeOperation="lighter";mg.lineJoin=mg.lineCap="round";
  const ways=window.CampusWalkways;
  D.r.forEach((r,i)=>{if(r.tu)return;const w=ROAD[r.t]||ways?.width(r,i)||2.4;line(r.displayPath||r.p);
    mg.strokeStyle="rgb(20,0,0)";mg.lineWidth=(w+3.4)*mk;mg.stroke();mg.strokeStyle="rgb(26,0,0)";mg.lineWidth=(w+1.5)*mk;mg.stroke();});
  // 건물 벽 밑: 처마 물이 떨어지고 풀이 못 자라는 띠
  for(const [r,v] of [[4.2,34],[3.0,46],[2.0,62],[1.1,110]]){mg.strokeStyle=`rgb(0,0,${v})`;mg.lineWidth=2*r*mk;
    for(const b of D.b){if(b.walkThrough||!b.p||b.p.length<3)continue;line(b.p,true);mg.stroke();}}
  const t=new T.CanvasTexture(MC);t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.userData.keep=1;t.anisotropy=2;
  if(scale<1)mg.imageSmoothingQuality="low"; // Match the old copy's context for late tree stamps.
  // If a different cap still makes a copy, direct late trees to that copy.
  if(t.image!==MC){
    MC.width=MC.height=0;
    MC=t.image;MC.__keep2d=true;MC.translate=false;
    mg=MC.getContext("2d");mg.scale(MC.width/W,MC.height/H);
  }
  U.gdMask.value=t;U.gdMB.value.set(x0,z0,1/(x1-x0),1/(z1-z0));API.stats.mask=[MC.width,MC.height];
  const pr=window.SportsPads?.rotc?.bounds;if(pr)U.gdPr.value.fromArray(pr);}
let leaf=null,maskDirty=0;// 13MB 를 다시 올리는 일이라 달리는 중에는 미룬다
function leafSprite(){if(leaf)return leaf;leaf=document.createElement("canvas");leaf.width=leaf.height=32;const g=leaf.getContext("2d"),r=g.createRadialGradient(16,16,0,16,16,16);
  r.addColorStop(0,"rgba(60,150,0,1)");r.addColorStop(.45,"rgba(46,120,0,1)");r.addColorStop(1,"rgba(0,0,0,1)");g.fillStyle=r;g.fillRect(0,0,32,32);return leaf;}
/* 나무 밑 낙엽: [[x,z,수관 반지름]...]. 나무를 새로 심는 모듈이 직접 불러도 되고, 아래 scanTrees 가 woodland 재질을 찾아 부른다 */
API.addTrees=function(list){if(!mg)return;mg.globalCompositeOperation="lighter";const s=leafSprite();
  for(const [x,z,r=3] of list){const q=Math.max(1.5,r*1.15)*mk;mg.drawImage(s,MX(x)-q,MZ(z)-q,2*q,2*q);}
  maskDirty=maskDirty||performance.now();API.stats.trees=(API.stats.trees||0)+list.length;};
const seen=new WeakMap(),planted=new Set();
function scanTrees(G){const list=[],m=new T.Matrix4();
  G.scene.traverse(o=>{if(!o.isInstancedMesh||o.userData.gwImp||!o.count)return;const mat=Array.isArray(o.material)?o.material[0]:o.material;
    if(!/^woodland-/.test(mat?.name||"")||seen.get(o)===o.count)return;seen.set(o,o.count);
    const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const half=Math.max(.8,(g.boundingBox.max.x-g.boundingBox.min.x)/2);
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const e=m.elements,sc=Math.hypot(e[0],e[2]);if(sc<.05)continue;
      const x=e[12]+o.position.x,z=e[14]+o.position.z,k=Math.round(x)+","+Math.round(z);if(planted.has(k))continue;planted.add(k);list.push([x,z,Math.min(5.5,half*sc)]);}});
  if(list.length)API.addTrees(list);}

/* ───────── 셰이더 ───────── */
const HEAD=low=>`#include <common>
varying vec2 vWXZ;varying float vWY;varying vec3 vWN;
uniform sampler2D gdMask;uniform vec4 gdMB,gdPr;uniform vec3 gdT[7];uniform float dAmt,dDry;uniform vec3 gdUnder,gdMoss;
${low?"uniform sampler2D gdPack;":"uniform sampler2D dAsph,dPave;uniform mediump sampler2DArray gdArr,gdNrm;uniform vec3 gdMean[6];"}
vec3 gdBump=vec3(0.0);
const mat2 gdR1=mat2(0.819,0.574,-0.574,0.819);const mat2 gdR2=mat2(-0.454,0.891,-0.891,-0.454);
float gdH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gdN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(gdH(i),gdH(i+vec2(1,0)),f.x),mix(gdH(i+vec2(0,1)),gdH(i+vec2(1,1)),f.x),f.y);}
${low?"":`vec2 gdDx,gdDy;
const float gdSz[6]=float[6](${SIZE.map(v=>v.toFixed(2)).join(",")});
// 가까운 배율과 3.7배 배율을 서로 다른 각도로 겹쳐 반복 무늬를 없앤다. 멀어지면 큰 배율이 남는다. rgb 평균색 대비, a 높이
vec4 gdMat(int l,float sat,float far){float s=gdSz[l],q=s*3.7;
  vec4 a=textureGrad(gdArr,vec3(gdR1*vWXZ/s,float(l)),gdR1*gdDx/s,gdR1*gdDy/s);
  vec4 b=textureGrad(gdArr,vec3(gdR2*vWXZ/q+0.37,float(l)),gdR2*gdDx/q,gdR2*gdDy/q);
  vec3 r=max(vec3(0.12),1.0+(a.rgb/gdMean[l]-1.0)*(1.25-0.65*far)+(b.rgb/gdMean[l]-1.0)*(0.42+0.58*far));
  float lu=dot(r,vec3(0.2126,0.7152,0.0722));return vec4(mix(vec3(lu),r,sat),mix(a.a,b.a,0.25));}
void gdRelief(int l,float k){float s=gdSz[l];vec2 n=textureGrad(gdNrm,vec3(gdR1*vWXZ/s,float(l)),gdR1*gdDx/s,gdR1*gdDy/s).rg*2.0-1.0;
  n=n*gdR1;gdBump=vec3(n.x,0.0,n.y)*k;}`}`;
const BODY=low=>`#include <map_fragment>
{vec3 lin=sampledDiffuseColor.rgb;float ca=sampledDiffuseColor.a,d=distance(cameraPosition,vec3(vWXZ.x,vWY,vWXZ.y));
 float far=smoothstep(6.0,34.0,d);
 vec3 M=texture2D(gdMask,(vWXZ-gdMB.xy)*gdMB.zw).rgb;
 float n1=gdN(vWXZ/10.7),n2=gdN(vWXZ/3.1+7.3),n3=gdN(vWXZ*1.37+3.1);
 ${low?"vec4 K=texture2D(gdPack,gdR1*vWXZ/1.9)*2.0;float n4=clamp(K.a*0.5,0.0,1.0);":"gdDx=dFdx(vWXZ)*0.7;gdDy=dFdy(vWXZ)*0.7; float n4=mix(gdN(vWXZ*4.9),0.5,far);"}
 // 알파 ${API.ALPHA} 은 자연 지면, 255 는 칠한 포장. 경계는 잡음으로 들쭉날쭉하게 한 번에 자른다
 float f=clamp((ca-${(API.ALPHA/255).toFixed(4)})/${(1-API.ALPHA/255).toFixed(4)},0.0,1.0),e=0.07+min(0.4,fwidth(f)*0.7);
 float paint=smoothstep(0.5-e,0.5+e,f+(n3-0.5)*0.24+(n4-0.5)*0.18);
 // 칠이 반쯤 섞인 화소에서 자연 지면 몫을 빼 원래 포장 색을 되찾는다
 vec3 pe=f>0.97?lin:clamp((lin-(1.0-f)*mix(vec3(0.28,0.28,0.155),vec3(0.10,0.12,0.06),clamp(M.g*1.3,0.0,1.0)))/max(f,0.3),lin*0.7,lin*1.45);
 vec3 s=pow(max(paint>0.004?pe:lin,vec3(0.0)),vec3(1.0/2.2)),nc=vec3(0.0),pc=vec3(0.0);
 if(paint<0.996){
  float inPr=step(gdPr.x,vWXZ.x)*step(vWXZ.x,gdPr.z)*step(gdPr.y,vWXZ.y)*step(vWXZ.y,gdPr.w)*smoothstep(${((API.ALPHA*.5+API.PRACTICE_ALPHA*.5)/255+.02).toFixed(4)},${((API.ALPHA*.5+API.PRACTICE_ALPHA*.5)/255-.02).toFixed(4)},ca);
  float slope=1.0-clamp(normalize(vWN).y,0.0,1.0),steep=smoothstep(0.09,0.26,slope+(n2-0.5)*0.07);
  float wall=M.b*(1.0-inPr),wk=smoothstep(0.62,0.78,wall+(n3-0.5)*0.30+(n4-0.5)*0.22);
  float wood=smoothstep(0.16,0.62,M.g)*(1.0-inPr);
  float bare=M.r-wood*gdUnder.y+(n1-0.5)*0.40+(n2-0.5)*0.34+(n3-0.5)*0.22+(n4-0.5)*0.14+steep*0.26+wk*0.55;
  bare=mix(bare,1.0-0.85*clamp((s.g-s.r+0.0196)*10.2,0.0,1.0)+(n3-0.5)*0.4+(n4-0.5)*0.2,inPr);
  float lit=(min(M.g,0.70)-gdUnder.x+(n1-0.5)*0.36+(n2-0.5)*0.44+(n3-0.5)*0.32+(n4-0.5)*0.18+dDry*0.16)*(1.0-inPr);
  float wd=0.055+min(0.30,d*0.0045);
  // 마른 풀 얼룩: 한지형 잔디가 아니라 들잔디라 봄에도 누런 자리가 남는다
  vec3 tg=mix(gdT[0],gdT[6],smoothstep(0.46,0.80,n1*0.55+n2*0.45)*0.48);tg*=mix(vec3(1.0),vec3(0.80,0.93,0.76),smoothstep(0.62,0.80,gdN(vWXZ/5.3+19.0))*0.7);
  // 나무 밑 풀은 짙은 이끼빛과 섞이고, 낙엽 사이로 새순이 올라온다
  tg=mix(tg,gdMoss*(0.86+0.34*n3),wood*(0.35+0.45*n2));
  float sprout=gdUnder.z*smoothstep(0.34,0.72,n3*0.45+n4*0.30+n2*0.25);
 ${low?`
  float ks=smoothstep(-wd,wd,bare-0.60+(K.g-K.r)*0.09),kw=smoothstep(-wd*2.0,wd*2.0,bare-0.40+(K.g-K.r)*0.08)*(1.0-ks),kl=smoothstep(-wd,wd,lit-0.55+(K.b-1.0)*0.10);
  nc=mix(tg*mix(1.0,K.r,1.15),gdT[1]*mix(K.r,K.g,0.55),kw);
  nc=mix(nc,mix(gdT[2],gdT[4],steep)*K.g,ks);nc=mix(nc,mix(gdT[3],gdT[5],smoothstep(0.52,0.60,gdN(vWXZ/17.0+4.0)))*mix(1.0,K.b,0.9)*1.12,kl*(1.0-sprout*0.85));`:`
  vec4 g=gdMat(0,0.60,far);float h=g.a,ks=0.0,kl=0.0,kw=0.0;nc=tg*g.rgb;int top=0;
  if(bare>0.18){vec4 w=gdMat(1,0.42,far);kw=smoothstep(-wd*1.7,wd*1.7,bare-0.40+(w.a-h)*0.16);nc=mix(nc,gdT[1]*w.rgb,kw);h=mix(h,w.a,kw);if(kw>0.5)top=1;}
  if(bare>0.36){int l=steep+(n3-0.5)*0.5>0.62?4:2;vec4 w=gdMat(l,0.8,far);ks=smoothstep(-wd,wd,bare-0.60+(w.a-h)*0.24);nc=mix(nc,gdT[l]*w.rgb,ks);h=mix(h,w.a,ks);if(ks>0.5)top=l;}
  if(lit>0.30){int l=gdN(vWXZ/17.0+4.0)+(n3-0.5)*0.15>0.57?5:3;vec4 w=gdMat(l,l==3?0.62:0.55,far);kl=smoothstep(-wd,wd,lit-0.55+(w.a-0.5)*0.34);kl*=1.0-sprout*0.85;nc=mix(nc,gdT[l]*w.rgb*1.12,kl);h=mix(h,w.a,kl);if(kl>0.5)top=l;}
  nc*=mix(0.76+0.42*h,0.96,far);
  float nk=(1.0-smoothstep(10.0,36.0,d))*(1.0-paint);if(nk>0.01)gdRelief(top,0.62*nk);`}
  // 벽 밑: 흙때와 빗물 튄 자국, 접지 그늘
  nc*=1.0-0.36*smoothstep(0.25,1.0,wall);nc*=mix(1.0,0.84+0.34*n4,wk);
  nc*=(0.89+0.22*gdN(vWXZ/37.0+1.7))*(0.88+0.24*n3);
  // 숲은 멀어지면 바닥이 아니라 수관이 보인다: 위성 관찰 색으로
  nc=mix(nc,lin*vec3(0.80,0.90,0.84),smoothstep(110.0,330.0,d)*clamp(M.g*1.25-0.1,0.0,1.0)*0.85);
 }
 if(paint>0.004){
  float sat=max(s.r,max(s.g,s.b))-min(s.r,min(s.g,s.b));vec3 luma=vec3(0.2126,0.7152,0.0722);
  ${low?"vec3 A=vec3(0.105)*K.a;float al=K.a,gl=K.r;":"vec3 A=textureGrad(dAsph,vWXZ/2.0,gdDx/2.0,gdDy/2.0).rgb;float al=dot(A,luma)/0.105,gl=dot(gdMat(0,0.6,far).rgb,luma);"}
  float tol=0.14*(1.0-smoothstep(0.55,1.0,f)); // 섞인 가장자리에서는 색 판정을 느슨하게
  float walk=(1.0-smoothstep(0.035+tol*0.5,0.095+tol*0.5,distance(s,vec3(0.933,0.898,0.8))))*smoothstep(0.085,0.118,s.r-s.b);
  float road=max((1.0-smoothstep(0.035+tol,0.095+tol,distance(s,vec3(0.847,0.827,0.776))))*(1.0-walk),(1.0-smoothstep(0.03,0.085,distance(s,vec3(0.545,0.553,0.525))))*(1.0-smoothstep(0.035,0.065,sat)));
  float green=smoothstep(0.008,0.079,s.g-s.r)*smoothstep(0.015,0.085,s.g-s.b)*(1.0-road)*(1.0-walk);
  pc=pe*mix(1.0,clamp(0.62+0.38*al,0.6,1.4),(1.0-green)*0.9);
  ${low?"pc=mix(pc,pe*(0.78+0.22*K.a),walk);":"vec3 P=textureGrad(dPave,vWXZ/2.0,gdDx/2.0,gdDy/2.0).rgb;float pl=dot(P,vec3(0.333))+1e-3;pc=mix(pc,mix(pe,P*(dot(pe,vec3(0.333))/pl),0.45)*(P/pl*0.5+0.5),walk*0.9);"}
  pc=mix(pc,pe*vec3(0.80,0.88,0.82)*gl,green*0.95);
  pc=mix(pc,A*1.05,smoothstep(0.0,0.55,road));
 }
 diffuseColor.rgb=mix(lin,mix(nc,pc,paint),dAmt)*diffuse;
 // tour.js 의 겨울 발광(#a3adb6)은 결을 회백색으로 덮는다. 눈은 gfx-plus.js 가 얼룩으로 얹으므로 조금만 남긴다
 totalEmissiveRadiance*=0.15;}`;
function hook(mat){
  // 숲 지붕(forest.js), 겨울 눈(gfx-plus.js)이 먼저 걸려 있든 나중에 걸리든 서로 다른 include 자리를 쓰거나 원래 include 를 남기므로 순서가 바뀌어도 된다.
  const prev=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey,base=T.Material.prototype;
  mat.onBeforeCompile=function(sh,r){prev.call(this,sh,r);Object.assign(sh.uniforms,U);const low=API.low;
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec2 vWXZ;\nvarying float vWY;\nvarying vec3 vWN;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\n{vec4 gw=modelMatrix*vec4(position,1.0);vWXZ=gw.xz;vWY=gw.y;vWN=normalize(mat3(modelMatrix)*objectNormal);}");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>",HEAD(low)).replace("#include <map_fragment>",BODY(low));
    if(!low)sh.fragmentShader=sh.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(normal+mat3(viewMatrix)*gdBump);");};
  mat.onBeforeCompile.gwWraps=prev;
  mat.customProgramCacheKey=function(){const key=prevKey!==base.customProgramCacheKey?prevKey.call(this):prev!==base.onBeforeCompile?String(prev):"";return key+"|gd2"+(API.low?"L":"H");};
  mat.needsUpdate=true;}
/* campus-dressing.js 가 숲과 비탈에 덮는 낙엽, 바크, 흙 조각은 한 장을 늘린 짙은 고동색이라 봄, 여름에도 언덕 전체가 갈색이었다.
   같은 재질에 고리를 이어 붙여 세계 좌표 잡음으로 군데군데 걷어 내 밑의 풀, 이끼(위 셰이더)가 보이게 하고, 남은 곳은 색을 밝힌다. 가을에는 거의 그대로 둔다 */
let dressed=false;
function dressHook(mat){
  dressed=true;if(mat.userData.gdDress)return;mat.userData.gdDress=1;const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey;
  mat.onBeforeCompile=function(sh,r){prev.call(this,sh,r);sh.uniforms.gdUnder=U.gdUnder;sh.uniforms.gdSnow=U.gdSnow;
    sh.vertexShader="varying vec2 vGdW;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvGdW=(modelMatrix*vec4(position,1.0)).xz;");
    sh.fragmentShader=`varying vec2 vGdW;uniform vec3 gdUnder;uniform float gdSnow;
float gdDH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gdDN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(gdDH(i),gdDH(i+vec2(1,0)),f.x),mix(gdDH(i+vec2(0,1)),gdDH(i+vec2(1,1)),f.x),f.y);}
`+sh.fragmentShader.replace("#include <alphamap_fragment>",`{ float gl=floor(vG.y+0.5),litter=step(1.5,gl)*step(gl,2.5)+step(3.5,gl)*step(gl,4.5),soil=step(gl,0.5);
  if(litter+soil>0.5){
    float n=gdDN(vGdW/6.3)*0.42+gdDN(vGdW/1.9+7.0)*0.34+gdDN(vGdW*1.7+3.0)*0.24,cut=0.5+gdUnder.z*(litter>0.5?0.17:0.02)-0.22*(1.0-gdUnder.z);
    diffuseColor.a*=mix(0.04+0.30*(1.0-gdUnder.z),1.0,smoothstep(cut-0.09,cut+0.09,n));
    float lum=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
    vec3 dry=mix(lum*vec3(1.14,0.98,0.74),diffuseColor.rgb,0.45)*mix(1.0,gl>3.5?2.1:1.45,litter);
    diffuseColor.rgb=mix(dry,diffuseColor.rgb,clamp(gdSnow*1.5,0.0,1.0));// 눈이 덮은 만큼은 흰 채로 둔다
  } }
#include <alphamap_fragment>`);};
  mat.customProgramCacheKey=function(){return key.call(this)+"|gd";};mat.needsUpdate=true;}
let season="";
function applySeason(){const s=document.body.dataset.season||"spring";if(s===season)return;season=s;(SEASON[s]||SEASON.spring).forEach((c,i)=>U.gdT.value[i].set(c));U.gdUnder.value.fromArray(UNDER[s]||UNDER.spring);U.gdMoss.value.set(MOSS[s]||MOSS.spring);}
/* asph, pave: textures.js 가 도로와 같이 쓰는 타일을 만드는 함수 */
API.install=async function(G,ground,paveTiles){
  const R=G.renderer;let low=lowNow();
  // 그림을 기다리는 사이 자동 품질이나 사용자 설정이 다시 바뀔 수 있다.
  const high=()=>!lowNow(),detail=async()=>await buildArrays(R,high)&&high()&&paveTiles(U);
  if(!low&&(!await detail()||lowNow()))low=true;
  if(low&&!await buildPack(R))return false;
  API.low=low;U.dDry.value=window.TEXTURES?.dry||0;applySeason();buildMask(G,R);scanTrees(G);hook(ground.material);
  // Throttled timer callbacks can be far apart on a busy or background tab.
  const keepDetail=()=>performance.now()+30000;
  let busy=false,n=0,releaseAt=keepDetail(),retry=0,delay=0;
  setInterval(async()=>{applySeason();U.gdSnow.value=+window.GfxPlus?.snow?.()||0;
    if(!dressed)window.CampusDressing?.root?.traverse(o=>{if(o.material?.name==="dress-ground")dressHook(o.material);});// 단장 조각이 처음 놓이면 1초 안에 고리를 건다
    if(++n%6===0&&n<200&&(window.DrawGate?.still?.()??true))scanTrees(G);
    if(maskDirty&&(window.DrawGate?.still?.()??true)){maskDirty=0;U.gdMask.value.needsUpdate=true;}
    const want=lowNow();if(busy)return;
    if(want===API.low){
      retry=delay=0;
      // 자동 품질이 다시 오를 때는 재사용한다. 낮음이 30초 이어지면 지면 전용 고화질 타일만 놓는다.
      if(want&&U.gdArr.value&&performance.now()>=releaseAt){
        for(const u of [U.gdArr,U.gdNrm,U.dAsph,U.dPave]){u.value?.dispose();u.value=null;}
      }
      return;
    }
    if(n<retry)return;
    busy=true;
    try{
      const ok=want?await buildPack(R):await detail();
      if(want!==lowNow())return;
      // 한 장을 못 받았다고 매초 전체를 다시 읽지 않는다. 성공할 때까지 현재 지면을 쓴다.
      if(!ok){delay=Math.min(60,delay*2||2);retry=n+delay;return;}
      retry=delay=0;API.low=want;ground.material.needsUpdate=true;
    }finally{
      if(API.low)releaseAt=keepDetail();
      busy=false;
    }
  },1000);
  API.ready=true;return true;};
})();
