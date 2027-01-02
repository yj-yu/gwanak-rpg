/* campus-dressing.js — 구역 단장: 숲, 가로수, 생울타리, 관목, 바닥 조각, 주차 차, 옹벽, 울타리, 소품, 옥상 설비 (2026-12-24)
   dressing/index.json 의 구역(경계 상자)마다 dressing/zNN.json 을 플레이어 가까운 순서로 읽어 그린다. 자료는 tools/dressing_build.py 가
   dressing/src/zNN.json(사람이 읽는 형식)에서 만든다. 쉬는 틈 모듈(index.html data-idle)이고 ?dress=0 이면 아무것도 하지 않는다.
   - 나무: 캠퍼스 나무와 같은 WoodlandTrees 도형과 재질(render.js 바람 포함). 가까이 입체, 멀리 같은 사진의 십자판(삼각형 4개). 숲은 시드 고정
     다트 던지기(최소 간격)로 채우되 원래 나무, 건물 2m, 차도 1.5m, 보행로 1m, 출입구 3m, 물, 운동장을 피한다.
   - 생울타리, 관목: 잎 면을 입힌 속 부피 + 잎 뭉치 알파 카드(tex/dress-leaf.webp). 종은 인스턴스 속성, 철쭉은 봄 꽃과 겨울 가지 칸을 따로 쓴다.
   - 바닥: 땅 삼각형에 맞춰 자른 얇은 데칼(Roads.fitTrailGeometrySteps). 텍스처 배열(tex/dress-ground.webp 16칸)로 종류가 섞여도 한 번에 그린다.
     도로와 보도 면보다 낮게 깔아(2cm, 도로 면은 5cm) 도로 위로 넘어오지 않는다.
   - 옹벽, 울타리, 소품, 옥상: 240m 칸마다 병합 메시 하나. 옥상 높이는 건물 둘레 메시 삼각형을 위에서 본 0.5m 높이 칸에 한 번 찍어 구하고,
     평평한 옥상 면이 확인된 자리에만 놓는다(없으면 4m 안에서 옮겨 보고, 그래도 없으면 놓지 않는다). 건물이 부서지면 같이 사라진다.
   - 주차 차: CampusCars 에 등록(문 열기, 타기 그대로). 이미 선 차와 겹치면 건너뛴다. 칸(160m)마다 두세 모델만 써서 호출을 줄인다.
   충돌은 없다. window.CampusDressing {off, ready, stats, zones, rebuild(), clear(x,z), roofAt(dong), species(x,z) 심은 나무의 종, seen(x,z) 로드뷰로 본 가로수인가}. 점검 tests/dressingtest.js, 메모 project/memory/gwanak-dressing.md */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search);
const API=window.CampusDressing={off:!T||!!window.__bare||QS.get("dress")==="0",ready:false,stats:{},zones:[],rebuild(){},clear:()=>true,roofAt:()=>null};
if(API.off){API.ready=true;return;}
const MOBILE=!!window.__isMobile,LOW=MOBILE||/^(ultra)?low$/.test(QS.get("gfx")||"");
const V=(()=>{const m=/[?&]v=([^&#]+)/.exec((document.currentScript&&document.currentScript.src)||"");return m?"?v="+m[1]:"";})();
const Q=LOW?{load:300,treeNear:55,treeFar:380,treeThin:200,keep:.55,plant:110,cards:30,ground:150,solid:450,cars:170,carFill:.6,step:1.5,roof:380,fine:95}
           :{load:560,treeNear:115,treeFar:640,treeThin:330,keep:1,plant:210,cards:62,ground:300,solid:760,cars:240,carFill:1,step:1,roof:620,fine:170};
const SP=["zelkova","cherry","pine","maple","ginkgo","metasequoia","oak","fir","magnolia","plane","buckeye","crape","willow","juniper"],HS=["boxwood","azalea","yew","euonymus"];
const GT=["soil","ivy","leaf","gravel","mulch","paver","concrete","deck","worn","asphalt"],CK=["sedan","suv","hatch","van","truck","bus","compact","bigbus"];
const WT=["stone","concrete","block","rubble","form","liner","brick","gabion","boulder","render","diamond","gyeonchi"],FT=["greenmesh","rail","guardrail","link","iron","bal","flat","ssbar","ssbal","glass","timber","rope","cable","open","design","panel","slat","ring","twobar","balr","hoop","loop"],TOP=["auto","granite","conc","tile","none"],RB=["green","grey","white","gravel","metal","brown"],RI=["hvac","tank","stair","solar","duct","fan","skylight"];
const PT=["pole","sign","bin","manhole","bollard","vent","box","cone","bench","bikerack"];
const L={stone:10,block:11,wall:12,louver:13,solar:14,roof:15,plain:-1,mesh:-2};
const ST=API.stats,cnt=(k,n=1)=>{ST[k]=(ST[k]||0)+n;};
let G,R,K,root,gen=0,readyGen=0;
// 이전 배치가 잠시 멈춘 사이 다시 짓기가 시작되면 다음 조각부터 건너뛴다.
// 취소된 위치표를 기다리는 쪽도 깨어나서 자기 차례가 끝났는지 확인한다.
const run=(name,steps,dist,finish)=>{
  const my=gen;
  const adv=dl=>{
    while(my===gen&&!steps.next().done)if(performance.now()>=dl)return false;
    finish?.();return true;
  };
  if(window.BuildQueue?.slices)BuildQueue.slices(name,adv,dist);else adv(Infinity);
};
const rng=s=>{s=(s>>>0)%2147483647||1;return ()=>(s=s*16807%2147483647)/2147483647;};
const strSeed=s=>{let h=7;for(const c of s)h=Math.imul(h,31)+c.charCodeAt(0)|0;return h>>>0;};
const pip=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;};
// 반경 밖의 먼 구간은 비교에 쓰는 한계만 돌려준다. 경계에서는 원래 거리식을 쓴다.
const seg=(x,z,a,b,limit)=>{
  if(x+limit<a[0]&&x+limit<b[0]||x-limit>a[0]&&x-limit>b[0]||
     z+limit<a[1]&&z+limit<b[1]||z-limit>a[1]&&z-limit>b[1])return limit;
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1e-9)));
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
};
const within=(x,z,a,b,r)=>r>0&&seg(x,z,a,b,r)<r;
const edge=(x,z,P,m=1e9)=>{for(let i=0,j=P.length-1;i<P.length;j=i++)m=Math.min(m,seg(x,z,P[j],P[i],m));return m;};
const box2=P=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of P){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z);}return [a,b,c,d];};
const area=P=>{let s=0;for(let i=0,j=P.length-1;i<P.length;j=i++)s+=P[j][0]*P[i][1]-P[i][0]*P[j][1];return Math.abs(s/2);};
const poly=f=>{const o=[];let x=0,z=0;for(let i=0;i<f.length;i+=2){x+=f[i];z+=f[i+1];o.push([x/10,z/10]);}return o;};
const gy=(x,z)=>(R&&R.groundHeight||G.hAt)(x,z),sy=(x,z)=>(R&&R.surfaceH||G.hAt)(x,z);
const season=()=>{const s=document.body.dataset.season;if(s)return s;try{const m=new Date(2026,2,2+G.dayIdx()).getMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}catch(e){return "spring";}};

/* ───────── 1) 비워 둘 곳: 건물, 차도, 보행로, 출입구, 물, 운동장, 원래 나무 ───────── */
const HC=24,key=(x,z)=>Math.floor(x/HC)*4096+Math.floor(z/HC);
let BH,PH,DH,AH,TH;
// One occupant can cover several cells. Split a shared row before growing it.
function put(h,a,b,c,d,v){
  let one;
  for(let i=Math.floor(a/HC);i<=Math.floor(c/HC);i++)for(let j=Math.floor(b/HC);j<=Math.floor(d/HC);j++){
    const k=i*4096+j,l=h.get(k);
    if(!l)h.set(k,one||=[v]);
    else if(l.length<6){
      const q=new Array(l.length+1);
      for(let n=0;n<l.length;n++)q[n]=l[n];
      q[l.length]=v;h.set(k,q);
    }else l.push(v);
  }
}
function* masks(){BH=new Map();PH=new Map();DH=new Map();AH=new Map();TH=new Map();let n=0;
  const door=(x,z)=>put(DH,x-4,z-4,x+4,z+4,[x,z]);
  for(const b of G.B){if(++n%64===0)yield;put(BH,b.bb[0]-5,b.bb[1]-5,b.bb[2]+5,b.bb[3]+5,b);
    if(b.door==null||!G.NODES[b.door])continue;const d=G.NODES[b.door];let bx=null,bd=30;
    for(let i=0,j=b.p.length-1;i<b.p.length;j=i++){const a=b.p[j],c=b.p[i],dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(.05,Math.min(.95,((d[0]-a[0])*dx+(d[1]-a[1])*dz)/(dx*dx+dz*dz||1))),x=a[0]+dx*t,z=a[1]+dz*t,q=Math.hypot(x-d[0],z-d[1]);if(q<bd){bd=q;bx=[x,z];}}
    if(bx)door(...bx);door(d[0],d[1]);}
  // 일부만 가려진 보행로는 첫 기록을 쓴다. 모든 길에서 목록을 다시 훑지 않는다.
  const skipped=new Map();
  for(const [id,parts] of window.Survey?.skips||[])if(!skipped.has(id))skipped.set(id,parts);
  for(const [i,r] of G.D.r.entries()){if(++n%64===0)yield;if(r.tu||!r.p||!/^(footway|path|pedestrian|steps|cycleway|track)$/.test(r.t))continue;const w=(window.CampusWalkways?.width(r,i)||2.2)/2,p=r.displayPath||r.p,hid=window.Survey?.hidden?.(i),skip=skipped.get(i);
    for(let k=1;k<p.length;k++){const a=p[k-1],b=p[k];put(PH,Math.min(a[0],b[0])-w-3,Math.min(a[1],b[1])-w-3,Math.max(a[0],b[0])+w+3,Math.max(a[1],b[1])+w+3,{a,b,w,hidden:hid||!!skip?.includes(k-1),first:k===1,last:k===p.length-1});}
    for(const e of [p[0],p[p.length-1]])if(bldDist(e[0],e[1],4)<4)door(e[0],e[1]);}
  for(const a of G.D.a)if(/^(water|pitch|swimming_pool|track|stadium|parking)$/.test(a.t)&&a.p.length>2){const q=box2(a.p);put(AH,q[0],q[1],q[2],q[3],a);}
  try{for(const p of Object.values(window.Tour?.POS||{}))if(p&&p.c&&!p.b)door(p.c[0],p.c[1]);}catch(e){}
  yield* existingTrees();}
function* existingTrees(){let n=0;const m=new T.Vector3();TH=new Map();
  for(const t of R.treeSpots?R.treeSpots():[])addTree(t[0],t[1]);
  const st=G.scene.children.slice();while(st.length){const o=st.pop();if(++n%200===0)yield;if(o===root||o.userData.gwImp)continue;
    if(o.isInstancedMesh){if(!/^woodland-/.test(o.material.name||""))continue;const a=o.instanceMatrix.array;o.updateWorldMatrix(true,false);
      for(let i=0;i<o.count;i++){const j=i*16;if(!a[j]&&!a[j+5])continue;m.set(a[j+12],a[j+13],a[j+14]).applyMatrix4(o.matrixWorld);addTree(m.x,m.z);if(i%1024===1023)yield;}}
    else for(const c of o.children)st.push(c);}}
function addTree(x,z,spacingOnly){
  const k=key(x,z);let l=TH.get(k);if(!l)TH.set(k,l=[]);
  if(spacingOnly)(l.gaps??=new Set()).add(l.length);
  l.push(x,z);
}
function treeNear(x,z,r,scatter){const i0=Math.floor((x-r)/HC),i1=Math.floor((x+r)/HC),j0=Math.floor((z-r)/HC),j1=Math.floor((z+r)/HC),r2=r*r;
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const l=TH.get(i*4096+j);if(l)for(let k=0;k<l.length;k+=2)if((l[k]-x)**2+(l[k+1]-z)**2<r2&&(scatter||!l.gaps?.has(k)))return true;}return false;}
function bldDist(x,z,max){let m=max;const l=BH.get(key(x,z));if(l)for(const b of l){if(b.collapsed||x<b.bb[0]-max||x>b.bb[2]+max||z<b.bb[1]-max||z>b.bb[3]+max)continue;if(pip(x,z,b.p))return 0;m=edge(x,z,b.p,m);}return m;}
// 길가와 보도 경계는 이전 표본과 정확히 같은 순서로 살핀다. 마지막 2π도 따로 둔다.
const directions=new Float64Array(18);
for(let i=0;i<=8;i++){
  const a=i*Math.PI/4;directions[i*2]=Math.cos(a);directions[i*2+1]=Math.sin(a);
}
/* o: b 건물, r 차도와 보도, w 보행로 가장자리, d 출입구 간격(m), lot 주차장 허용 */
function clear(x,z,o){
  if(R.blocked(x,z,0))return false;
  if(o.r>0)for(let k=0;k<16;k+=2)if(R.blocked(x+directions[k]*o.r,z+directions[k+1]*o.r,0))return false;
  if(o.b&&bldDist(x,z,o.b)<o.b||G.buildingAt(x,z,0))return false;
  const k=key(x,z);let l=PH.get(k);if(l)for(const {a,b,w} of l)if(within(x,z,a,b,w+o.w))return false;
  l=DH.get(k);if(l&&o.d)for(const p of l)if(Math.hypot(p[0]-x,p[1]-z)<o.d)return false;
  l=AH.get(k);if(l)for(const a of l)if(pip(x,z,a.p))return false;return true;}
const TREE_OK={b:2,r:1.5,w:1,d:3},PLANT_OK={b:.7,r:.5,w:.4,d:3},PROP_OK={b:.35,r:.35,w:.25,d:3};
API.clear=(x,z)=>!!BH&&clear(x,z,TREE_OK);
/* 로드뷰로 본 나무: 보도 안 가로수 구덩이와 턱 바로 뒤에도 서 있으니 차도, 건물, 출입구, 보행로 한가운데만 비운다 */
const treeSeen=(x,z)=>{const W=window.Roads;
  if(W?.isRoad?.(x,z))return false;
  for(let k=4;k<=16;k+=4)if(W?.isRoad?.(x+directions[k]*.4,z+directions[k+1]*.4))return false;
  if(bldDist(x,z,.8)<.8||G.buildingAt(x,z,0))return false;const k=key(x,z);let l=PH.get(k);if(l)for(const {a,b,w} of l)if(within(x,z,a,b,Math.min(.7,w*.6)))return false;
  l=DH.get(k);if(l)for(const p of l)if(Math.hypot(p[0]-x,p[1]-z)<2)return false;return true;};

/* ───────── 2) 재질: 텍스처 배열(바닥, 벽, 옥상 공용), 잎 아틀라스 ───────── */
const U={gwDA:{value:null},uSnow:{value:0},uFar:{value:Q.ground},gwTime:null,gwWind:null};
const DA="uniform highp sampler2DArray gwDA;uniform float uSnow;\n";
const SNOW="{float s=uSnow*smoothstep(.55,.9,SN);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.83,.88),s*.8);}";
let mGround,mSolid,mSolidDepth,mLeaf,mCore;
function loadImage(u){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u+V;});}
async function materials(){
  const [gi,li]=await Promise.all([loadImage("tex/dress-ground.webp"),loadImage("tex/dress-leaf.webp")]);
  const n=LOW?128:256,c=document.createElement("canvas");c.width=c.height=n;
  const g=c.getContext("2d",{willReadFrequently:true}),px=new Uint8Array(n*n*64);
  try{
    for(let i=0;i<16;i++){// 그림 한 장 크기의 캔버스만 쓰고 네 장마다 쉰다
      g.clearRect(0,0,n,n);
      g.drawImage(gi,i%4*256,(i>>2)*256,256,256,0,0,n,n);
      px.set(g.getImageData(0,0,n,n).data,i*n*n*4);
      if(i%4===3)await new Promise(k=>setTimeout(k,0));
    }
  }finally{c.width=c.height=0;}
  const t=new T.DataArrayTexture(px,n,n,16);
  t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=LOW?2:6;t.needsUpdate=true;U.gwDA.value=t;
  const leaf=new T.Texture(li);leaf.colorSpace=T.SRGBColorSpace;leaf.anisotropy=LOW?1:4;leaf.needsUpdate=true;
  const W=window.GFX&&GFX.wind;U.gwTime=W?W.gwTime:{value:0};U.gwWind=W?W.gwWind:{value:new T.Vector4(.8,.6,.3,0)};
  const own=(m,name,fn)=>{m.name=name;m.userData.gwTree=1;/* render, gfx-plus 가 나무 바람이나 웅덩이 고리를 덧붙이지 않게 */m.onBeforeCompile=fn;m.customProgramCacheKey=()=>name+"3";return m;};
  // 바닥 데칼: color = (가장자리 0~1, 층, 부드러움), uv = m
  mGround=own(new T.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6}),"dress-ground",s=>{Object.assign(s.uniforms,{gwDA:U.gwDA,uSnow:U.uSnow,uFar:U.uFar});
    s.vertexShader="attribute vec3 aG;attribute vec2 aUv;varying vec3 vG;varying vec2 vQ;varying float vD;\n"+s.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nvG=aG;vQ=aUv;vD=length(mvPosition.xyz);");
    s.fragmentShader=DA+"uniform float uFar;varying vec3 vG;varying vec2 vQ;varying float vD;\n"+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
{ float l=floor(vG.y+.5);vec3 t=texture(gwDA,vec3(vQ,l)).rgb;vec3 t2=texture(gwDA,vec3(vQ.yx*.137+.31,l)).rgb;float m=dot(t2,vec3(.33)),k=dot(t,vec3(.33));
  diffuseColor.rgb=t*(.80+.55*smoothstep(.02,.40,m));
  if(l>8.5)diffuseColor.rgb*=vec3(1.05,1.03,.985)*2.5;// 덧댄 아스팔트도 옆 찻길(road-wear.js)처럼 볕에 바랜 밝은 회색
  else if(l>5.5&&l<6.5)diffuseColor.rgb*=.74;// 콘크리트 마당이 볕에서 하얗게 날아가지 않게
  float soft=step(.5,vG.z),e=vG.x;float a=mix(step(.02,e),smoothstep(.12,.62,e+(1.-e)*(k*1.6-.28)),soft);
  if(l>7.5&&l<8.5)a*=.72; // 닳은 잔디는 밑의 풀이 비친다
  diffuseColor.a*=a*(1.-smoothstep(uFar*.72,uFar,vD));if(diffuseColor.a<.02)discard;
  float SN=1.;${SNOW} }`);});
  // 벽, 울타리, 소품, 옥상: aD = (uv, 층). 층 -1 은 정점색 그대로, -2 는 철망
  const MESHF=`float ml=max(abs(fract((vS.x+vS.y)*7.)-.5),abs(fract((vS.x-vS.y)*7.)-.5));`;
  mSolid=own(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),"dress-solid",s=>{Object.assign(s.uniforms,{gwDA:U.gwDA,uSnow:U.uSnow});
    s.vertexShader="attribute vec3 aD;varying vec3 vS;varying float vUp;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvS=aD;vUp=normal.y;");
    s.fragmentShader=DA+"varying vec3 vS;varying float vUp;\n"+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
{ float l=floor(vS.z+.5);vec3 t=texture(gwDA,vec3(vS.xy,max(l,0.))).rgb;if(l>14.5)t*=1.5;/* 옥상 바닥 무늬는 평균 밝기를 1 가까이로: 흰 방수가 회색으로 가라앉지 않게 */float w=fwidth(vS.x)+fwidth(vS.y);
  if(l>-.5)diffuseColor.rgb*=t;else if(l<-1.5){${MESHF}float far=smoothstep(.02,.07,w);float dz=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));if(mix(step(.42,ml),step(dz,.34),far)<.5)discard;}
  float SN=vUp;${SNOW} }`);});
  mSolidDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  mSolidDepth.onBeforeCompile=s=>{s.vertexShader="attribute vec3 aD;varying vec3 vS;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvS=aD;");
    s.fragmentShader="varying vec3 vS;\n"+s.fragmentShader.replace("void main() {","void main() {\nif(vS.z<-1.5&&mod(floor(gl_FragCoord.x)+2.*floor(gl_FragCoord.y),4.)>.5)discard;");};mSolidDepth.customProgramCacheKey=()=>"dress-solid-d1";
  // 잎: 정점 aL = (카드 0 / 속 1, 명암), 인스턴스 aSp = 종 0~3, 4 철쭉 꽃, 5 철쭉 겨울
  const leafMat=(name,card)=>own(new T.MeshLambertMaterial({map:leaf,alphaTest:card?.42:0,side:card?T.DoubleSide:T.FrontSide}),name,s=>{Object.assign(s.uniforms,{uSnow:U.uSnow,gwTime:U.gwTime,gwWind:U.gwWind});
    s.vertexShader=(card?"":"varying vec2 vTile;\n")+"attribute vec2 aL;attribute float aSp;uniform float gwTime;uniform vec4 gwWind;varying float vAo;varying float vUp;\n"+s.vertexShader
      .replace("#include <uv_vertex>",`#include <uv_vertex>
{ float cx=aSp<3.5?aSp:(aSp-4.)*2.+aL.x;float rw=aSp<3.5?(aL.x>.5?1.:2.):0.;${card?"vMapUv=vec2((clamp(uv.x,.004,.996)+cx)*.25,(clamp(uv.y,.004,.996)+rw)/3.);":`vTile=vec2(cx,rw);vMapUv=uv*vec2(length(instanceMatrix[0].xyz),.5*(length(instanceMatrix[1].xyz)+length(instanceMatrix[2].xyz)))*1.8;`} }`)
      .replace("#include <begin_vertex>",`#include <begin_vertex>
vAo=aL.y;vUp=normal.y;
#ifdef USE_INSTANCING
{ vec3 q=instanceMatrix[3].xyz;transformed*=1.+.05*sin(q.x*3.1+position.x*9.)*sin(q.z*2.7+position.z*8.);
  float ph=gwTime*1.7+q.x*.3+q.z*.27+position.x*4.;transformed.xz+=vec2(sin(ph),cos(ph*1.13))*.018*gwWind.z*position.y*${card?"1.6":".6"}; }
#endif`);
    if(!card)s.fragmentShader="varying vec2 vTile;\n"+s.fragmentShader.replace("#include <map_fragment>",`{ vec2 S=vec2(.25,1./3.);vec4 sampledDiffuseColor=textureGrad(map,(fract(vMapUv)*.984+.008+vTile)*S,dFdx(vMapUv)*S,dFdy(vMapUv)*S);diffuseColor*=sampledDiffuseColor; }`);
    s.fragmentShader="uniform float uSnow;varying float vAo;varying float vUp;\n"+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.rgb*=vAo;{float SN=vUp;${SNOW}}`).replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal*=faceDirection;");});
  mLeaf=leafMat("dress-leaf",true);mCore=leafMat("dress-core",false);}

/* ───────── 3) 인스턴스 모음: 48m 칸으로 담아 두고 카메라 둘레 것만 앞에 채운다 ───────── */
const PC=48;
// 처음 만들 때는 전체 용량이 필요하지만 이동할 때는 그리는 개수만큼만 갱신한다.
function updatePool(a,n){
  a.clearUpdateRanges();
  a.addUpdateRange(0,n*a.itemSize);
  a.needsUpdate=true;
}
class Pool{constructor(name,geo,mat,o){this.name=name;this.geo=geo;this.mat=mat;this.o=o;this.cells=new Map();this.total=0;this.mesh=null;this.cap=0;this.dirty=false;}
  add(e,x,z,c,sp,r){
    const u=Math.floor(x/PC),v=Math.floor(z/PC),k=u+","+v;
    let l=this.cells.get(k);
    if(!l)this.cells.set(k,l={x:(u+.5)*PC,z:(v+.5)*PC,m:new Float32Array(4*16),sp:[],r:[],c:null,s:""});
    const n=l.r.length;
    if(n*16===l.m.length){
      const a=new Float32Array((n+1+(n>>1))*16);
      a.set(l.m);l.m=a;
    }
    for(let i=0;i<16;i++)l.m[n*16+i]=e[i];
    l.sp.push(sp);l.r.push(r);l.c=null;this.total++;this.dirty=true;
  }
  grow(n){const cap=Math.ceil(n*1.3/64)*64;if(!this.mesh){const g=new T.BufferGeometry();for(const [k,a] of Object.entries(this.geo.attributes))g.setAttribute(k,a);g.setIndex(this.geo.index);if(this.geo.userData.wood)g.userData.wood=Object.assign({},this.geo.userData.wood);/* 나무 엔진이 가까운 나무를 정밀 모델로 바꿀 때 읽는다. 빠지면 34m 안에서 나무가 사라진다 */g.boundingSphere=new T.Sphere(new T.Vector3(),1e5);
      const m=this.mesh=new T.InstancedMesh(g,this.mat,cap);m.name="dress-"+this.name;m.frustumCulled=false;m.castShadow=!!this.o.shadow&&!LOW;m.receiveShadow=!LOW;m.matrixAutoUpdate=false;m.userData.__pfDone=1;m.userData.gwImp=1;if(this.o.raycast!==true)m.raycast=()=>{};root.add(m);}
    else{
      this.mesh.dispose();
      this.mesh.instanceMatrix=new T.InstancedBufferAttribute(new Float32Array(cap*16),16);
    }
    const m=this.mesh;
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3),3);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor.setUsage(T.DynamicDrawUsage);
    if(this.o.sp){m.geometry.dispose();const a=new T.InstancedBufferAttribute(new Float32Array(cap),1);a.setUsage(T.DynamicDrawUsage);m.geometry.setAttribute("aSp",a);}
    this.cap=cap;}
  fill(cx,cz,sea){const {r0=0,r1,thin=1e9}=this.o,pad=PC*.71,pick=[];let need=0;
    const outer=r1+pad;
    for(const l of this.cells.values()){
      const dx=l.x-cx,dz=l.z-cz;
      if(Math.abs(dx)>outer||Math.abs(dz)>outer)continue;
      const d=Math.hypot(dx,dz);if(d>outer||d<r0-pad)continue;
      pick.push([d,l]);need+=l.r.length;
    }
    // 빈 범위도 갱신이 끝났다. 이동, 계절 변화, 새 배치가 있을 때 다시 채운다.
    if(!need){if(this.mesh){this.mesh.count=0;this.mesh.visible=false;}this.shown=0;this.dirty=false;return;}
    if(need>this.cap)this.grow(need);pick.sort((a,b)=>a[0]-b[0]);
    const m=this.mesh,M=m.instanceMatrix.array,C=m.instanceColor.array,S=this.o.sp?m.geometry.attributes.aSp.array:null;let n=0;
    for(const [d,l] of pick){
      // Keep the exact upload length when near and far trees share a cell.
      if(l.m.length!==l.r.length*16)l.m=l.m.slice(0,l.r.length*16);
      const count=l.r.length;
      if(!l.c||l.s!==sea||l.c.length!==count*3||S&&!l.a){
        if(!l.c||l.c.length!==count*3){l.c=new Float32Array(count*3);l.a=null;}
        if(S&&!l.a)l.a=new Float32Array(count);
        l.s=sea;
        for(let i=0;i<count;i++){
          const kind=this.o.color(l.sp[i],l.r[i],sea,_c);
          if(l.a)l.a[i]=kind;
          l.c[i*3]=_c.r;l.c[i*3+1]=_c.g;l.c[i*3+2]=_c.b;
        }
      }
      const all=d>r0+pad&&d<r1-pad&&(d<thin-pad);
      if(all){M.set(l.m,n*16);C.set(l.c,n*3);if(S)S.set(l.a,n);n+=l.r.length;continue;}
      for(let i=0;i<l.r.length;i++){const x=l.m[i*16+12]-cx,z=l.m[i*16+14]-cz,q=Math.hypot(x,z);if(q<r0||q>=r1||(q>thin&&l.r[i]>.5))continue;
        for(let k=0;k<16;k++)M[n*16+k]=l.m[i*16+k];C[n*3]=l.c[i*3];C[n*3+1]=l.c[i*3+1];C[n*3+2]=l.c[i*3+2];if(S)S[n]=l.a[i];n++;}}
    m.count=n;m.visible=n>0;
    if(n){
      updatePool(m.instanceMatrix,n);updatePool(m.instanceColor,n);
      if(S)updatePool(m.geometry.attributes.aSp,n);
    }
    this.shown=n;this.dirty=false;}
  dispose(){if(this.mesh){this.mesh.removeFromParent();this.mesh.dispose();this.mesh.geometry.dispose();}}}
const _c=new T.Color(),_c2=new T.Color(),_m=new T.Matrix4(),_q=new T.Quaternion(),_p=new T.Vector3(),_s=new T.Vector3(),_e=new T.Euler();
// 종별 [수관 폭/높이, 침엽 도형, 봄, 여름, 가을, 겨울 색과 세기]. 원래 캠퍼스 나무(details.js)와 같은 흐름
const TR={zelkova:[.88,0,["#9fd36a",.25],null,[["#c9702c","#a8551e","#d98c2b"],.75]],cherry:[1.2,0,[["#ffd1e0","#ffc2d6","#fbe3ec","#f7b6cc"],.82],null,[["#c9471f","#b8542a","#d4783a"],.75]],
  pine:[.66,1],maple:[.82,0,["#b2d873",.35],["#8fbf5a",.15],[["#b5321c","#c9471f","#a02a1c"],.85]],ginkgo:[.52,0,["#c2de70",.4],["#b6d86a",.25],[["#f0b32f","#e8bd3c"],.9]],
  metasequoia:[.42,1,["#b9d67a",.35],["#a6cf6a",.2],[["#b5622c","#a3552a"],.8],[["#94705a"],.7]],oak:[.76,0,["#aacb66",.3],["#86a456",.15],[["#a8703a","#96602f","#b98442"],.72]],fir:[.46,1],magnolia:[.74,0,[["#faf3ea","#f6e3e6"],.85],null,[["#b98a3c","#a87a3a"],.6]],
  // 양버즘, 칠엽수, 배롱나무, 수양버들, 층층이 다듬은 향나무: 모양과 철 색은 trees.js 가 아래 species() 로 알아낸 종으로 그린다. 여기 색은 trees.js 를 못 쓸 때의 옛 모양에만 쓴다
  plane:[.80,0,["#a9cf6c",.3],["#9dbb5e",.15],[["#b98a3c","#a87434"],.7]],buckeye:[.62,0,["#a6cf66",.3],["#7fa650",.2],[["#c98a2e","#b56a2a"],.8]],crape:[1.0,0,["#b0b866",.35],["#e58fb0",.6],[["#c2502a","#c9802f"],.8]],willow:[1.0,0,["#c0dc78",.4],["#a8c768",.25],[["#d0b848"],.7]],juniper:[.62,1]};
function treeColor(si,r,s,c){const t=TR[SP[si]],h=(r*7919)%1;c.setRGB(.80+.17*h,.83+.17*h,.80+.17*h);let p=t[{spring:2,summer:3,autumn:4,winter:5}[s]];
  if(t[1]&&!p){if(SP[si]==="metasequoia")return 0;if(s==="winter")c.lerp(_c2.set("#f2f6fa"),h<.4?.4:.1);else if(s==="autumn")c.lerp(_c2.set("#6b6a2a"),.1);if(SP[si]==="fir")c.multiply(_c2.setRGB(.80,.90,.90));return 0;}
  if(!p&&s==="winter")p=h<.45?["#eef3f7",.6]:["#8a7a68",.6];if(!p)return 0;const l=Array.isArray(p[0])?p[0][Math.floor(h*p[0].length)]:p[0];c.lerp(_c2.set(l),p[1]*(.8+.2*((h*13)%1)));return 0;}
function plantColor(si,r,s,c){const k=.86+.28*r,n=HS[si];c.setRGB(k,k,k*.97);
  if(n==="azalea"){if(s==="spring")return r<.5?4:1;if(s==="winter")return 5;if(s==="autumn")c.multiply(_c2.setRGB(1.35,.72,.55));}
  else if(s==="winter")c.multiply(_c2.setRGB(1.05,.88,.70));else if(s==="spring")c.multiply(_c2.setRGB(1.05,1.08,.95));return si;}
const P={};
function farTree(kind){const pine=kind==="pine",H=pine?9.2:8.1,W=pine?6.13:7.3,views=pine?2:1,pos=[],nor=[],uv=[],col=[],idx=[];
  for(let i=0;i<2;i++){const a=i*Math.PI/2+.4,dx=Math.cos(a)*W/2,dz=Math.sin(a)*W/2,b=pos.length/3,k=pine?[1.75,3.1,2.4]:[.86,.92,.92];
    for(const [s,v] of [[-1,0],[1,0],[1,1],[-1,1]]){pos.push(dx*s,H*v-(v?0:.25),dz*s);nor.push(dx*s/W*.8,.75,dz*s/W*.8);uv.push((i%views+(s+1)/2)/views,.25+.75*v);col.push(...k.map(q=>q*(.72+.36*v)),1);}
    idx.push(b,b+1,b+2,b,b+2,b+3);}
  return mkGeo({position:[pos,3],normal:[nor,3],uv:[uv,2],color:[col,4]},idx);}
function mkGeo(at,idx){const g=new T.BufferGeometry();for(const [k,[a,n]] of Object.entries(at))g.setAttribute(k,new T.Float32BufferAttribute(a,n));if(idx)g.setIndex(idx);return g;}
/* 생울타리 한 마디(1m)와 둥근 관목: 속 부피 + 잎 카드. 바닥 y 0, 높이 1 */
function leafGeo(hedge,cards){const pos=[],nor=[],uv=[],al=[],idx=[],v=(x,y,z,nx,ny,nz,u,w,c,ao)=>{const l=Math.hypot(nx,ny,nz)||1;pos.push(x,y,z);nor.push(nx/l,ny/l,nz/l);uv.push(u,w);al.push(c,ao);return pos.length/3-1;};
  const ao=y=>.42+.66*Math.min(1,y*1.05);
  if(!cards&&hedge){const S=[[-.44,0],[-.48,.5],[-.40,.86],[-.16,.96],[.16,.96],[.40,.86],[.48,.5],[.44,0]];let run=0;const w=[0];for(let i=1;i<S.length;i++)w.push(run+=Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1]));
    for(const [i,[z,y]] of S.entries())for(const x of [-.53,.53])v(x,y,z,0,Math.max(.15,y-.45)*1.5,z*2,x+.53,w[i],1,ao(y));
    for(let i=0;i<S.length-1;i++){const a=i*2;idx.push(a,a+1,a+3,a,a+3,a+2);}
    for(const sx of [-1,1]){const c=v(sx*.53,.5,0,sx,.2,0,.5,.5,1,.7),b=pos.length/3;for(const [z,y] of S)v(sx*.53,y,z,sx,.3,z,z+.5,y,1,ao(y));for(let i=0;i<S.length-1;i++)sx>0?idx.push(c,b+i,b+i+1):idx.push(c,b+i+1,b+i);idx.push(...(sx>0?[c,b+S.length-1,b]:[c,b,b+S.length-1]));}}
  else if(!cards){const N=LOW?6:8,RG=[[.40,0],[.49,.38],[.38,.76]];for(const [r,y] of RG)for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,k=1+.10*Math.sin(a*3+y*5);v(Math.cos(a)*r*k,y,Math.sin(a)*r*k,Math.cos(a),y*1.4+.1,Math.sin(a),i/N*3,y*.72,1,ao(y));}
    for(let q=0;q<RG.length-1;q++)for(let i=0;i<N;i++){const a=q*(N+1)+i,b=a+N+1;idx.push(a,b,a+1,a+1,b,b+1);}
    const t=v(0,.93,0,0,1,0,0,0,1,1.05),b=pos.length/3,[r,y]=RG[2];for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,k=1+.10*Math.sin(a*3+y*5),x=Math.cos(a)*r*k,z=Math.sin(a)*r*k;v(x,y,z,Math.cos(a),y*1.4+.1,Math.sin(a),x*1.1,z*1.4,1,ao(y));}for(let i=0;i<N;i++)idx.push(b+i,t,b+i+1);}
  else{const r=rng(hedge?77:91),n=hedge?(LOW?9:19):(LOW?9:20);
    for(let i=0;i<n;i++){let x,y,z,nx,ny,nz,s;
      if(hedge){const t=(i+.5)/n;x=(t-.5)*1.02+(r()-.5)*.1;const w=i%3;if(w===0){y=.93;z=(r()-.5)*.6;nx=(r()-.5)*.5;ny=1;nz=z*.8;}else{const sd=w===1?1:-1;y=.38+r()*.42;z=sd*.46;nx=(r()-.5)*.6;ny=.45;nz=sd;}s=.20+r()*.07;}
      else{const a=i*2.4+r()*.4,u=i<4?.3:.5+r()*.8;nx=Math.cos(a)*Math.sin(u*1.25);nz=Math.sin(a)*Math.sin(u*1.25);ny=Math.cos(u*1.25)+.12;x=nx*.44;z=nz*.44;y=.22+ny*.62;s=.21+r()*.08;}
      _p.set(nx,ny,nz).normalize();const N0=_p.clone(),up=new T.Vector3(0,1,0).addScaledVector(N0,-N0.y);if(up.lengthSq()<.02)up.set(1,0,0);up.normalize();const rt=new T.Vector3().crossVectors(up,N0),tl=(r()-.5)*1.1,cu=Math.cos(tl),su=Math.sin(tl);
      const a1=rt.clone().multiplyScalar(cu).addScaledVector(up,su),a2=up.clone().multiplyScalar(cu).addScaledVector(rt,-su).addScaledVector(N0,.55);const b=pos.length/3;
      // 카드 그림은 아래쪽 1/5 이 비어 있다. 밑동이 속 부피 안에 들어가게 놓는다
      for(const [q,w] of [[-1,-.55],[1,-.55],[1,1.15],[-1,1.15]]){const px=x+a1.x*s*q+a2.x*s*w,py=Math.max(.02,y+a1.y*s*q+a2.y*s*w),pz=z+a1.z*s*q+a2.z*s*w;v(px,py,pz,nx+px*.5,ny+.5,nz+pz*.5,(q+1)/2,w<0?.14:.98,0,ao(py)*1.04);}
      idx.push(b,b+1,b+2,b,b+2,b+3);}}
  return mkGeo({position:[pos,3],normal:[nor,3],uv:[uv,2],aL:[al,2]},idx);}
function pools(){const W=window.WoodlandTrees,near=Q.treeNear,o=(r0,r1,x)=>Object.assign({r0,r1,color:treeColor},x);
  P.broad=new Pool("broad",W.geometry("broad",8.1,7.3),W.material("broad"),o(0,near,{shadow:true}));P.pine=new Pool("pine",W.geometry("pine",9.2,6.13),W.material("pine"),o(0,near,{shadow:true}));
  P.broadFar=new Pool("broad-far",farTree("broad"),W.material("broad"),o(near,Q.treeFar,{thin:Q.treeThin}));P.pineFar=new Pool("pine-far",farTree("pine"),W.material("pine"),o(near,Q.treeFar,{thin:Q.treeThin}));
  P.broadFar.cells=P.broad.cells;P.pineFar.cells=P.pine.cells;
  const pl=(n,g,m,r1,x)=>new Pool(n,g,m,Object.assign({r1,sp:true,color:plantColor},x));
  P.hedge=pl("hedge",leafGeo(true,false),mCore,Q.plant,{shadow:true});P.hedgeLeaf=pl("hedge-leaf",leafGeo(true,true),mLeaf,Q.cards);P.shrub=pl("shrub",leafGeo(false,false),mCore,Q.plant,{shadow:true});P.shrubLeaf=pl("shrub-leaf",leafGeo(false,true),mLeaf,Q.cards);
  P.hedgeLeaf.cells=P.hedge.cells;P.shrubLeaf.cells=P.shrub.cells;}
// 심은 나무의 종: trees.js 가 자리로 묻는다(인스턴스 자료가 32비트라 같은 반올림으로 적는다)
const SPOT=new Map(),spotKey=(x,z)=>Math.round(Math.fround(x)*16)*4194304+Math.round(Math.fround(z)*16);API.species=(x,z)=>SPOT.get(spotKey(x,z));
const PRUNED=new Set();API.seen=(x,z)=>PRUNED.has(spotKey(x,z));// 로드뷰로 본 가로수(밑가지를 쳐 둔 나무)인가
function plantTree(si,x,z,h,r,rnd,scatter,gap){
  const n=SP[si],t=TR[n],pine=t[1],w=h*t[0]*(.9+rnd()*.2),yaw=rnd()*6.283;
  // Preserve spacing and the random sequence across paved gaps. Do not
  // draw a trunk or block a parking bay for an omitted tree.
  if(gap||scatter&&R.isParkingApron?.(x,z)){addTree(x,z,true);return;}
  addTree(x,z);SPOT.set(spotKey(x,z),n);
  _q.setFromAxisAngle(_p.set(0,1,0),yaw);_s.set(w/(pine?6.13:7.3),h/(pine?9.2:8.1),w/(pine?6.13:7.3));_m.compose(_p.set(x,gy(x,z)-.12,z),_q,_s);(pine?P.pine:P.broad).add(_m.elements,x,z,null,si,r);cnt("trees");}
let KN=null,KG=null;// 잎 부품(kit-nature.js). 받았으면 관목과 생울타리는 이쪽으로 심고, 못 받으면 아래 카드로 그린다
function plantBush(pool,si,x,y,z,ry,sx,h,sz,pitch,r){if(KG){const sp=HS[si],o={yaw:ry,t:r,pitch};return pool===P.hedge?KG.hedge(sp,x,y,z,ry,sx,h,sz,o):KG.bush(sp,x,y,z,{w:sx,h,d:sz,yaw:ry,t:r,level:o.level});}_q.setFromEuler(_e.set(0,ry,pitch||0,"YXZ"));_m.compose(_p.set(x,y,z),_q,_s.set(sx,h,sz));pool.add(_m.elements,x,z,null,si,r);}

/* ───────── 4) 병합 메시: 정점색 + 층, 240m 칸 ───────── */
const SC=240,solid=new Map();
// vertex() copies numbers immediately. No vector escapes a synchronous primitive.
const corners=Array.from({length:8},()=>[0,0,0]),rectUV=[[0,0],[0,0],[0,0],[0,0]],plainOpts={};
function verticalEdge(i,x,z,y0,y1){
  const a=corners[i],b=corners[i+4];
  a[0]=b[0]=x;a[2]=b[2]=z;a[1]=y0;b[1]=y1;
}
function boxEdge(i,f,x,z,y0,y1){
  verticalEdge(i,f.x+x*f.c-z*f.s,f.z+x*f.s+z*f.c,f.y+y0,f.y+y1);
}
function roundEdge(i,f,x,y,z,h,c,s,r,top){
  boxEdge(i,f,x+c*r,z+s*r,y,y+h);
  if(top===r)return;
  const a=x+c*top,b=z+s*top,p=corners[i+4];
  p[0]=f.x+a*f.c-b*f.s;p[2]=f.z+a*f.s+b*f.c;
}
function rectFace(bag,a,b,c,d,col,l,w,h){
  rectUV[1][0]=rectUV[2][0]=w;
  rectUV[2][1]=rectUV[3][1]=h;
  bag.quad(corners[a],corners[b],corners[c],corners[d],col,l,rectUV[0],rectUV[1],rectUV[2],rectUV[3]);
}
class Bag{constructor(){this.p=[];this.n=[];this.c=[];this.d=[];this.faces=[];this.size=0;}
  vertex(v,u,l){this.p.push(v[0],v[1],v[2]);this.d.push(u?u[0]:0,u?u[1]:0,l);}
  quad(a,b,c,d,col,l,ua,ub,uc,ud,single=false){const x1=b[0]-a[0],y1=b[1]-a[1],z1=b[2]-a[2],x2=d[0]-a[0],y2=d[1]-a[1],z2=d[2]-a[2];let nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;const k=Math.hypot(nx,ny,nz)||1;nx/=k;ny/=k;nz/=k;_c.set(col);
    // 한 면의 법선과 색은 꼭짓점 전체가 공유한다.
    this.n.push(nx,ny,nz);this.c.push(_c.r,_c.g,_c.b);
    this.vertex(a,ua,l);this.vertex(b,ub,l);this.vertex(c,uc,l);
    this.faces.push(single?3:4);this.size+=single?1:2;
    if(!single)this.vertex(d,ud,l);
  }
  tri(a,b,c,col,l=-1,ua,ub,uc){this.quad(a,b,c,c,col,l,ua,ub,uc,null,true);}
  // f: {x,y,z,c,s} 위에서 볼 때 시계 방향 yaw. 상자 가운데 (lx,lz), 바닥 ly. l 층, u 텍스처 한 장의 m 크기
  box(f,lx,ly,lz,w,h,d,col,l=-1,u=1,o=plainOpts){
    const x0=lx-w/2,x1=lx+w/2,z0=lz-d/2,z1=lz+d/2,y1=ly+h;
    boxEdge(0,f,x0,z0,ly,y1);boxEdge(1,f,x1,z0,ly,y1);
    boxEdge(2,f,x1,z1,ly,y1);boxEdge(3,f,x0,z1,ly,y1);
    const fit=o.fit,W=fit?u*Math.max(1,Math.round(w/fit)):w,D=fit?u*Math.max(1,Math.round(d/fit)):d,H=fit?u:h;
    rectFace(this,3,2,6,7,col,l,W/u,H/u);rectFace(this,1,0,4,5,col,l,W/u,H/u);
    rectFace(this,2,1,5,6,col,l,D/u,H/u);rectFace(this,0,3,7,4,col,l,D/u,H/u);
    rectFace(this,7,6,5,4,o.top||col,o.topL??(fit?-1:l),w/u,d/u);
    if(o.bottom)rectFace(this,0,1,2,3,col,l,w/u,d/u);
  }
  cyl(f,lx,ly,lz,r,h,col,n=8,o=plainOpts){
    const r2=o.r2??r,cap=o.top!==false;
    if(cap)boxEdge(2,f,lx,lz,ly+h,ly+h);
    roundEdge(0,f,lx,ly,lz,h,1,0,r,r2);
    for(let i=0;i<n;i++){
      // Adjacent sides share an edge. Preserve the original closing angle.
      const a=i&1,b=a^1,t=(i+1)/n*6.2832;
      roundEdge(b,f,lx,ly,lz,h,Math.cos(t),Math.sin(t),r,r2);
      this.quad(corners[b],corners[a],corners[a+4],corners[b+4],col,-1);
      if(cap)this.tri(corners[b+4],corners[a+4],corners[2],o.top||col);
    }
  }
  bar(a,b,w,h,col,l=-1){
    const dx=b[0]-a[0],dz=b[2]-a[2],L0=Math.hypot(dx,dz)||1e-6,nx=-dz/L0*w/2,nz=dx/L0*w/2;
    verticalEdge(0,a[0]+nx,a[2]+nz,a[1],a[1]+h);
    verticalEdge(1,a[0]-nx,a[2]-nz,a[1],a[1]+h);
    verticalEdge(2,b[0]+nx,b[2]+nz,b[1],b[1]+h);
    verticalEdge(3,b[0]-nx,b[2]-nz,b[1],b[1]+h);
    rectFace(this,0,2,6,4,col,l,L0,h);
    rectFace(this,5,7,3,1,col,l,L0,h);
    rectFace(this,4,6,7,5,col,l,L0,h);
  }
  // 예전에 Float32로 먼저 저장한 뒤 합치던 반올림 순서를 지킨다.
  pack(b){
    const n=new Int8Array(this.p.length),c=new Uint8Array(this.p.length);
    let at=0,i=0;
    for(const count of this.faces){
      const end=at+3*count;
      for(let k=0;k<3;k++,i++){
        const normal=Math.round(Math.fround(this.n[i])*127);
        const color=Math.min(255,Math.round(Math.fround(this.c[i])*255));
        for(let j=at+k;j<end;j+=3){n[j]=normal;c[j]=color;}
      }
      at=end;
    }
    return {p:Float32Array.from(this.p),n,c,d:Float32Array.from(this.d),faces:Uint8Array.from(this.faces),size:this.size,b,gone:false};
  }
}
const frame=(x,y,z,yaw)=>({x,y,z,c:Math.cos(yaw*Math.PI/180),s:Math.sin(yaw*Math.PI/180)});
function addSolid(x,z,bag,b){if(!bag.p.length)return;const k=Math.floor(x/SC)+","+Math.floor(z/SC);let s=solid.get(k);if(!s)solid.set(k,s={x:(Math.floor(x/SC)+.5)*SC,z:(Math.floor(z/SC)+.5)*SC,chunks:[],mesh:null,dirty:0});s.chunks.push(bag.pack(b));s.dirty=performance.now();cnt("solidTris",bag.size);}
// 화면용 속성 배열과 각 조각이 같은 저장 공간을 쓴다. 숨긴 옥상은
// 이전 셀 전체가 남지 않도록 다음 조립 때 제 부분만 따로 보관한다.
// Fresh packed xyz values have neither morph targets nor normalization.
// Match Three's box midpoint and farthest vertex without reading the same
// components through BufferAttribute for every vertex twice.
function cellBounds(g){
  const v=g.attributes.position.array,ball=new T.Sphere();
  if(!v.length){ball.radius=0;g.boundingSphere=ball;return;}
  let x0=v[0],x1=x0,y0=v[1],y1=y0,z0=v[2],z1=z0;
  for(let i=3;i<v.length;i+=3){
    const x=v[i],y=v[i+1],z=v[i+2];
    if(x<x0)x0=x;else if(x>x1)x1=x;
    if(y<y0)y0=y;else if(y>y1)y1=y;
    if(z<z0)z0=z;else if(z>z1)z1=z;
  }
  const x=(x0+x1)*.5,y=(y0+y1)*.5,z=(z0+z1)*.5;
  let r=0;
  for(let i=0;i<v.length;i+=3){
    const a=v[i]-x,b=v[i+1]-y,c=v[i+2]-z;
    r=Math.max(r,a*a+b*b+c*c);
  }
  if(!Number.isFinite(r)){g.computeBoundingSphere();return;}
  ball.center.set(x,y,z);ball.radius=Math.sqrt(r);g.boundingSphere=ball;
}
const solidFields=[["p","position"],["n","normal"],["c","color"],["d","aD"]];
function solidIndex(parts,ix){
  let i=0,v=0;
  for(const c of parts){
    if(c.gone){v+=c.width/3;continue;}
    for(const k of c.faces){
      ix[i++]=v;ix[i++]=v+1;ix[i++]=v+2;
      if(k===4){ix[i++]=v;ix[i++]=v+2;ix[i++]=v+3;}
      v+=k;
    }
  }
  return i;
}
function mergeSolid(s){
  // Parts are append-only. The buffers already cover every part if no
  // chunk was added or left out. A roof toggle then changes indices only.
  if(s.sources&&s.live.length===s.chunks.length){
    const g=s.mesh.geometry,index=g.index;
    const ix=new (g.attributes.position.count>65535?Uint32Array:Uint16Array)(index.count);
    const count=solidIndex(s.live,ix);
    index.array=ix;index.needsUpdate=true;
    g.setDrawRange(0,count);s.vis?.setBase(count>0);s.dirty=0;
    return;
  }
  // The previous order also includes roofs that have just become hidden.
  // Restore each channel once, before splitting off the hidden pieces.
  if(s.sources){
    for(const k in s.sources){
      const a=s.sources[k].read();let i=0;
      for(const c of s.live){
        const end=i+c.width;
        c[k]=s.live.length===1?a:a.subarray(i,end);i=end;
      }
    }
    s.live=s.sources=null;
  }
  s.dirty=0;
  const on=[];let n=0,tris=0;
  for(const c of s.chunks){
    if(!c.gone){on.push(c);n+=c.p.length;tris+=c.size;}
    else if(c.p.byteLength!==c.p.buffer.byteLength){
      for(const key of ["p","n","c","d"])c[key]=c[key].slice();
    }
  }
  const cat=(k,Type)=>{
    if(on.length===1&&on[0][k].buffer.byteLength===on[0][k].byteLength)return on[0][k];
    const a=new Type(n);let offset=0;
    for(const c of on){
      const next=offset+c[k].length;
      a.set(c[k],offset);
      c[k]=on.length===1?a:a.subarray(offset,next);
      offset=next;
    }
    return a;
  };
  // 사각형은 네 점만 보관한다. 옥상을 숨기거나 되살릴 때 보이는 순서대로 두 면을 잇는다.
  const ix=new (n/3>65535?Uint32Array:Uint16Array)(tris*3);
  solidIndex(on,ix);
  const g=new T.BufferGeometry();g.setIndex(new T.BufferAttribute(ix,1));
  g.setAttribute("position",new T.BufferAttribute(cat("p",Float32Array),3));
  g.setAttribute("normal",new T.BufferAttribute(cat("n",Int8Array),3,true));
  g.setAttribute("color",new T.BufferAttribute(cat("c",Uint8Array),3,true));
  g.setAttribute("aD",new T.BufferAttribute(cat("d",Float32Array),3));cellBounds(g);
  const hold=window.MemDiet?.staticSource;
  if(hold&&n)for(const [k,name] of solidFields){
    const h=hold(g.attributes[name]);if(!h)continue;
    if(!s.sources){s.live=on;s.sources={};}
    s.sources[k]=h;
    for(const c of on){c.width=c[k].length;c[k]=null;}
  }
  if(s.mesh){s.mesh.geometry.dispose();s.mesh.geometry=g;s.vis?.setBase(n>0);return;}
  const m=s.mesh=new T.Mesh(g,mSolid);m.name="dress-solid";m.customDepthMaterial=mSolidDepth;m.castShadow=!LOW;m.receiveShadow=!LOW;m.matrixAutoUpdate=false;m.userData.__pfDone=1;m.raycast=()=>{};root.add(m);s.vis=window.DistVis?.add(m,{x:s.x,z:s.z,far:Q.solid+SC*.7});}

/* ── 답사한 줄(담, 울타리, 생울타리) ──
   적은 줄은 끝점까지 빠짐없이 세운다(stay 는 차도 위라도 적은 자리 그대로). 끝점이 같은 이웃 줄은 한 사슬로 이어 자리와 윗선을 같이 고른다.
   차도, 보도, 주차장, 보행로에 걸린 점은 지우지 않고 옆으로 3m 안에서 밀어 턱 뒤에 세운다(가장 적게, 매끄럽게 미는 자리를 고른다).
   비우는 데는 건물 안, 차도를 가로지르는 토막, 보행로와 엇갈리는 틈, 생울타리의 문 앞뿐이다. 적은 길이의 95% 를 못 세운 줄은 API.short 에 남는다: tests/survey-lines-unit.cjs 가 본다.
   줄이 길을 가로지르면 자료(dressing/src)에서 길 앞뒤로 나눠 적는다 */
const resample=(P0,step)=>{const o=[];for(let i=1;i<P0.length;i++){const a=P0[i-1],b=P0[i],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step));for(let k=i>1?1:0;k<=n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}return o;};
const PIN=new Map(),SHIFT=[0];for(let d=.25;d<3.1;d+=.25)SHIFT.push(d,-d);API.short=[];
const inB=(x,z)=>!!G.buildingAt(x,z,0)||bldDist(x,z,.1)<.1,near4=p=>Math.round(p[0]*10)+","+Math.round(p[1]*10);
// 차도 지도는 1m 칸이라 이웃 네 칸을 섞어 가장자리를 매끄럽게 읽는다(.5 가 차도 끝)
const onRoad=(x,z)=>{
  if(R.roadCoverage)return R.roadCoverage(x,z);
  // 업데이트 전 도로 모듈이 열린 탭에서도 같은 경계를 얻는다.
  const [X,Z]=G.D.bounds,i=Math.floor(x-X-.5),j=Math.floor(z-Z-.5),a=x-X-.5-i,b=z-Z-.5-j;
  const q=(p,r)=>R.isRoad(X+i+p+.5,Z+j+r+.5)?1:0;
  return (q(0,0)*(1-a)+q(1,0)*a)*(1-b)+(q(0,1)*(1-a)+q(1,1)*a)*b;
};
const onWalk=(x,z)=>{const l=PH.get(key(x,z));if(l)for(const q of l)if(!q.hidden&&within(x,z,q.a,q.b,q.w-.35))return true;return false;};// 안 그리는 보행로는 세지 않는다
// 이 자리에 세울 때의 나쁨. 40 이 넘으면 차도 위. 보도에서는 가장자리(울타리는 턱 뒤도)가 좋고 한가운데가 나쁘다
function toll(x,z,n,m,low){const r=onRoad(x,z);if(r>.5)return 40+20*r;if(inB(x,z))return 8;const at=(f,s)=>f(x+n[0]*s,z+n[1]*s,0),two=(f,s)=>at(f,s)&&at(f,-s),e=Math.max(at(onRoad,m),at(onRoad,-m));
  return (e>.5?8*e:0)+(!R.blocked(x,z,0)?0:R.isSidewalk(x,z)?two(R.isSidewalk,.7)||!low&&(at(onRoad,1.2)>.5||at(onRoad,-1.2)>.5)?2.5:0:two(R.blocked,.8)?2.5:0)+(onWalk(x,z)?1.5:0);}
// 점마다 옆으로 밀 거리: 나쁨과 민 거리, 이웃과의 차이를 더해 가장 작은 길을 고른다. p0, p1 은 먼저 선 이웃 줄이 정한 끝 자리
function* shifts(S,N,m,p0,p1,low){
  const n=S.length,K=SHIFT.length,pin=i=>i===0?p0:i===n-1?p1:null;
  const cost=(i,d)=>toll(S[i][0]+N[i][0]*d,S[i][1]+N[i][1]*d,N[i],m,low);
  // 나쁜 점에서 열 칸 안만 따지고 나머지는 제자리에 둔다
  const near=new Uint8Array(n);let any=false;
  for(let i=0;i<n;i++){
    if(i%16===15)yield;
    const f=pin(i),g=S[i+1];
    if(f&&Math.hypot(S[i][0]-f.x,S[i][1]-f.z)>.05||cost(i,0)||g&&toll((S[i][0]+g[0])/2,(S[i][1]+g[1])/2,N[i],m,low)){
      any=true;near.fill(1,Math.max(0,i-10),i+11);
    }
  }
  if(!any)return S.map(()=>0);
  // 비용은 앞 행만 필요하며 되짚을 때는 선택한 칸 번호만 쓴다.
  const C=new Float64Array(2*K),B=new Uint8Array(n*K);
  for(let i=0;i<n;i++){
    if(i%3===2&&near[i])yield;
    const row=(i&1)*K,prev=K-row,f=pin(i),a=Math.min(i+1,n-1);
    if(!near[i])C.fill(1e12,row+1,row+K);
    for(let k=0;k<(near[i]?K:1);k++){
      let c=0;
      if(near[i]){
        const d=SHIFT[k],x=S[i][0]+N[i][0]*d,z=S[i][1]+N[i][1]*d,X=S[a][0]+N[a][0]*d,Z=S[a][1]+N[a][1]*d;
        // At the last point the midpoint is identical. Keep its weight.
        const here=toll(x,z,N[i],m,low);
        c=here+(i===a?here:toll((x+X)/2,(z+Z)/2,N[i],m,low))+1.2*Math.abs(d)+.4*d**2+(f?60*Math.hypot(x-f.x,z-f.z):0);
      }
      if(i){
        let b=1e18;
        for(let j=0;j<K;j++){
          const e=Math.abs(SHIFT[k]-SHIFT[j]),v=C[prev+j]+2.5*e+4*e*e;
          if(v<b){b=v;B[i*K+k]=j;}
        }
        c+=b;
      }
      C[row+k]=c;
    }
  }
  const end=((n-1)&1)*K;
  let k=0;for(let j=1;j<K;j++)if(C[end+j]<C[end+k])k=j;
  let d=new Array(n);for(let i=n-1;i>=0;i--){d[i]=SHIFT[k];k=B[i*K+k];}
  for(let t=0;t<3;t++){yield;d=d.map((v,i)=>{if(!i||i===n-1)return v;const s=(d[i-1]+2*v+d[i+1])/4;return s===v||cost(i,s)<=cost(i,v)+.5?s:v;});}return d;}
/* list: [{P 점들, h 높이, ...}], 돌려주는 토막 {S:[[x,z]], N 법선, h 점마다 높이, q 마디마다 줄, open:[처음,끝] 이 드러나는가}. kind 는 기록용 이름 */
function* trace(list,step,zone,kind){const E=new Map(),at=(q,e)=>near4(q.P[e?q.P.length-1:0]);list.forEach((q,i)=>{q.i=i;q.len=q.P.reduce((s,p,k)=>s+(k?Math.hypot(p[0]-q.P[k-1][0],p[1]-q.P[k-1][1]):0),0);q.got=0;q.why={};for(const e of [0,1]){const k=at(q,e);(E.get(k)||E.set(k,[]).get(k)).push([q,e]);}});
  const mate=(q,e)=>{const l=E.get(at(q,e));return l.length===2?l[0][0]===q&&l[0][1]===e?l[1]:l[0]:null;},used=new Set(),walk=(q,e)=>{const c=[];while(q&&!used.has(q)){used.add(q);c.push([q,e]);const o=mate(q,1-e);q=o&&o[0];e=o&&o[1];}return c;},all=[];
  for(const q of list)for(const e of [0,1])if(!used.has(q)&&!mate(q,e))all.push(walk(q,e));for(const q of list)if(!used.has(q))all.push(walk(q,0));
  for(const C of all){yield;const S=[],own=[],U=[],from=[],joins=[0];let u=0;C.forEach(([q,e],c)=>{const P=resample(e?q.P.slice().reverse():q.P,step);from.push(u);P.forEach((p,i)=>{if(!i){if(!c){S.push(p);U.push(0);}return;}const l=S[S.length-1],d=Math.hypot(p[0]-l[0],p[1]-l[1]);if(d<.02)return;u+=d;S.push(p);U.push(u);own.push(c);});joins.push(S.length-1);});from.push(u);
    const n=S.length;if(n<2)continue;const last=C[C.length-1],half=Math.max(...C.map(([q])=>q.half)),k0=at(C[0][0],C[0][1]),k1=at(last[0],1-last[1]),ring=k0===k1;
    const D=S.map((p,i)=>i?[p[0]-S[i-1][0],p[1]-S[i-1][1]]:null).map((d,i)=>{if(!i)return null;const l=Math.hypot(...d);return [-d[1]/l,d[0]/l];}),
      N=S.map((p,i)=>{const a=D[i]||(ring?D[n-1]:D[1]),b=D[i+1]||(ring?D[1]:D[n-1]),k=1+a[0]*b[0]+a[1]*b[1];return k>.5?[(a[0]+b[0])/k,(a[1]+b[1])/k]:b;});// 모서리에서는 두 벽의 두께가 만나는 자리까지
    const low=kind==="fence"&&C.every(([q])=>q.fh<1.4),stay=C.some(([q])=>q.stay),p0=ring?null:PIN.get(k0),p1=ring?null:PIN.get(k1);let Q;
    if(stay)Q=S.map(p=>p.slice());
    // 작은 고리(화단)는 모양 그대로 통째로 옮기고, 큰 고리는 가장 좋은 점을 붙박아 그 점에서 한 바퀴 돈다
    else if(ring&&u<40){let best=[1e18,0,0];for(const r of [0,.5,1,1.5,2])for(let a=0;a<(r?8:1);a++){if(a%4===3)yield;const x=Math.cos(a*Math.PI/4)*r,z=Math.sin(a*Math.PI/4)*r,v=S.reduce((s,p,i)=>s+toll(p[0]+x,p[1]+z,N[i],half,low),0)+r*n;if(v<best[0])best=[v,x,z];}Q=S.map(p=>[p[0]+best[1],p[1]+best[2]]);}
    else{let d;if(ring){let k=0,b=1e9;for(let i=0;i<n-1;i++){const t=toll(S[i][0],S[i][1],N[i],half,low);if(t<b){b=t;k=i;}}const o=S.map((p,i)=>(k+i)%(n-1)),f={x:S[k][0],z:S[k][1]},e=yield* shifts(o.map(i=>S[i]),o.map(i=>N[i]),half,f,f,low);d=[];o.forEach((i,j)=>{if(j<n-1)d[i]=e[j];});d[n-1]=d[0];}
      else d=yield* shifts(S,N,half,p0,p1,low);Q=S.map((p,i)=>[p[0]+N[i][0]*d[i],p[1]+N[i][1]*d[i]]);if(p0)Q[0]=[p0.x,p0.z];if(p1)Q[n-1]=[p1.x,p1.z];
      if(Q.filter(p=>onRoad(p[0],p[1])>.5).length>n*.6)Q=S.map(p=>p.slice());}// 밀어도 차도 위면 중앙분리대다: 적은 자리 그대로
    const mid=stay||!ring&&Q.filter(p=>onRoad(p[0],p[1])>.5).length>n*.6;
    // 높이: 이웃과 0.9m 안으로 다르면 이음매에서 평균으로 만나고 6m 안에서 제 높이로 돌아온다. 더 다르면 계단
    const meet=c=>{const a=C[c]?.[0],b=C[c+1]?.[0];return a&&b&&a.h!=null&&Math.abs(a.h-b.h)<=.9?(a.h+b.h)/2:null;},J=C.map((q,c)=>c<C.length-1?meet(c):null),
      by=(p,h)=>p&&p.kind===kind&&Math.abs(p.h-h)<=.9,shut=(p,h)=>p&&p.kind===kind&&!(p.h<h-.9),
      H0=C.map(([q],c)=>c?J[c-1]:by(p0,q.h)?p0.h:null),H1=C.map(([q],c)=>c<C.length-1?J[c]:by(p1,q.h)?p1.h:null),
      hAtU=(c,v)=>{const h=C[c][0].h,a=v-from[c],b=from[c+1]-v,r=Math.min(6,(a+b)/2)||1;return a<r&&H0[c]!=null?H0[c]+(h-H0[c])*a/r:b<r&&H1[c]!=null?H1[c]+(h-H1[c])*b/r:h;};
    C.forEach(([q,e],c)=>{const i=joins[c],j=joins[c+1];for(const [k,g,h] of [[at(q,e),i,H0[c]],[at(q,1-e),j,H1[c]]])if(!PIN.has(k))PIN.set(k,{x:Q[g][0],z:Q[g][1],h:h??q.h,kind});});
    // 비울 구간 [처음, 끝, 까닭]
    // 거리는 대체로 증가한다. 경계를 좁힐 때와 다음 단계에서만 되돌아간다.
    let cursor=1;
    const X=[],seek=v=>{
      while(cursor>1&&U[cursor-1]>=v)cursor--;
      while(cursor<n-1&&U[cursor]<v)cursor++;
      return cursor;
    };
    const ratio=(i,v)=>Math.max(0,Math.min(1,(v-U[i-1])/(U[i]-U[i-1]||1)));
    const to=v=>{const i=seek(v),t=ratio(i,v);
      return {p:[Q[i-1][0]+(Q[i][0]-Q[i-1][0])*t,Q[i-1][1]+(Q[i][1]-Q[i-1][1])*t],
        n:[N[i-1][0]+(N[i][0]-N[i-1][0])*t,N[i-1][1]+(N[i][1]-N[i-1][1])*t]};
    };
    const st=v=>{const i=seek(v),t=ratio(i,v),x=Q[i-1][0]+(Q[i][0]-Q[i-1][0])*t,z=Q[i-1][1]+(Q[i][1]-Q[i-1][1])*t;return inB(x,z)?"building":!mid&&onRoad(x,z)>.5?"road":kind==="hedge"&&(DH.get(key(x,z))||[]).some(p=>Math.hypot(p[0]-x,p[1]-z)<1.3)?"door":"";},M=Math.ceil(u/.4);yield;
    for(let k=1,a=st(0),g=0;k<=M;k++){const v=u*k/M,b=st(v);if(!a===!b){if(a)X.push([g,v,a]);}else{let y=a?v:g,f=a?g:v;for(let t=0;t<5;t++){const m=(y+f)/2;st(m)?f=m:y=m;}const w=a||b;y+=(a?1:-1)*(w==="road"?.3:-.05);X.push(a?[g,y,w]:[y,v,w]);}a=b;g=v;}
    for(let i=1;i<n;i++){const p=Q[i-1],r=[Q[i][0]-p[0],Q[i][1]-p[1]],l=Math.hypot(...r)||1;for(const {a:c,b:d,w,hidden,first,last} of PH.get(key(p[0]+r[0]/2,p[1]+r[1]/2))||[]){if(hidden)continue;const s=[d[0]-c[0],d[1]-c[1]],o=Math.hypot(...s)||1,k=(r[0]*s[1]-r[1]*s[0])/l/o;if(Math.abs(k)<.5)continue;
      const t=((c[0]-p[0])*s[1]-(c[1]-p[1])*s[0])/(k*o)/l,v=((c[0]-p[0])*r[1]-(c[1]-p[1])*r[0])/(k*l)/o;if(t<0||t>1||v<0||v>1||first&&v*o<.8||last&&(1-v)*o<.8)continue;const g=(w+.1)/Math.abs(k),m=U[i-1]+(U[i]-U[i-1])*t;X.push([m-g,m+g,"path"]);}}// 줄에 닿아 끝나는 보행로는 가로지르는 것이 아니다
    X.sort((a,b)=>a[0]-b[0]);const A=[];let v=0,w0="";for(const [a,b,w] of [...X,[u,u,""]]){if(a-v>.35)A.push([v,a,w0,w]);if(b>v){v=b;w0=w;}}
    for(const [a,b,w] of X)C.forEach(([q],c)=>{const l=Math.min(b,from[c+1])-Math.max(a,from[c]);if(l>0)q.why[w]=+((q.why[w]||0)+l).toFixed(1);});
    for(const [a,b,w1,w2] of A){C.forEach(([q],c)=>{q.got+=Math.max(0,Math.min(b,from[c+1])-Math.max(a,from[c]));});
      // 높이가 계단으로 바뀌는 이음매에서는 토막을 나눈다. 높은 쪽만 끝이 드러난다
      let g=null;const L=[a];
      for(let j=seek(a+.02);j<n&&U[j]<b-.02;j++)if(U[j]>a+.02)L.push(U[j]);
      L.push(b);
      for(let i=1;i<L.length;i++){const m=(L[i-1]+L[i])/2,c=own[seek(m)-1],q=C[c][0],cut=g&&c!==g.c&&J[Math.min(c,g.c)]==null&&q.h!=null;
        if(!g||cut){const y=g&&C[g.c][0].h;if(cut){g.open[1]=y>q.h+.1;yield g;}const f=to(L[i-1]);g={S:[f.p],N:[f.n],h:[hAtU(c,L[i-1])],q:[],pin:[!cut&&a<.05&&!ring&&PIN.get(k0),null],open:[cut?q.h>y+.1:L[i-1]>.05?w1!=="building":!ring&&!shut(p0,q.h),true],c};}
        const f=to(L[i]);g.S.push(f.p);g.N.push(f.n);g.h.push(hAtU(c,L[i]));g.q.push(q);g.c=c;}
      if(g){g.open[1]=b<u-.05?w2!=="building":!ring&&!shut(p1,C[g.c][0].h);if(b>u-.05&&!ring)g.pin[1]=PIN.get(k1);yield g;}}
  }
  for(const q of list){cnt(kind+"Want",q.len);cnt(kind+"Got",Math.min(q.len,q.got));if(q.got<q.len*.95)API.short.push({zone,kind,i:q.i,p:q.P[0],want:+q.len.toFixed(1),got:+q.got.toFixed(1),why:q.why});}}
const css=c=>"#"+(c>>>0).toString(16).padStart(6,"0");
const BODY={stone:"#a8a49b",gyeonchi:"#9f9c94",rubble:"#959087",block:"#998f84",brick:"#8f5b4a",liner:"#968e81",render:"#dcd9d2",diamond:"#aca393"};
/* 담 한 토막: 두 옆 땅을 재어 낮은 쪽 땅에서 h 만큼 세운다. h 는 점마다, ends 는 끝면이 드러나는가 */
function wall({t,c,h:h0},r,N,lo,top,ends,o){const n=r.length,bag=new Bag();
  // 겉판(kit-rail.js)이 덮는 몸체는 무늬 없이 겉판의 평균 밝기로 칠한다. 결 그림에 자리 색을 곱하면 끝면과 틈, 겉판을 안 그리는 200m 밖이 까맣게 보인다
  const kit=!!window.KitRail?.wall&&!window.KitRail.failed,own=BODY[t]||"#aaa59b",rock=/^(stone|gyeonchi|rubble|boulder|gabion)$/.test(t),old=c!=null?css(c):rock?"#f4f1ea":t==="block"?"#e9e6df":t==="brick"?"#a5674f":"#e4e2dc";
  const col=!kit?old:c!=null&&/^(stone|brick|render)$/.test(t)?css([16,8,0].reduce((v,k)=>v|Math.round((c>>k&255)*.93)<<k,0)):own,l=kit?-1:rock?L.stone:t==="block"?L.block:L.wall,u=t==="stone"||t==="gyeonchi"?2.2:t==="block"?2:3,w=.17,W2=w+.024;let run=0;
  for(let i=1;i<n;i++){const a=r[i-1],b=r[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),ya=lo[i-1]-.5,yb=lo[i]-.5;
    for(const s of [1,-1]){const A=[a[0]+N[i-1][0]*w*s,a[1]+N[i-1][1]*w*s],B=[b[0]+N[i][0]*w*s,b[1]+N[i][1]*w*s];const q=[[A[0],ya,A[1]],[B[0],yb,B[1]],[B[0],top[i],B[1]],[A[0],top[i-1],A[1]]],uv=[[run/u,ya/u],[(run+d)/u,yb/u],[(run+d)/u,top[i]/u],[run/u,top[i-1]/u]];
      s>0?bag.quad(q[0],q[1],q[2],q[3],col,l,...uv):bag.quad(q[1],q[0],q[3],q[2],col,l,uv[1],uv[0],uv[3],uv[2]);}
    // 윗면: 두겁이 없는 담은 겉판 안쪽 틈까지 덮는다
    if(kit){const V=(k,s)=>[r[k][0]+N[k][0]*W2*s,top[k]-.022,r[k][1]+N[k][1]*W2*s];bag.quad(V(i-1,1),V(i,1),V(i,-1),V(i-1,-1),col,l);}
    run+=d;}
  // 두겁, 겉판, 배수공은 부품 상자(kit-rail.js)가 얹는다. 부품을 못 받으면 옛 두겁을 그린다
  const cope=()=>{const b=new Bag();for(let i=1;i<n;i++)b.bar([r[i-1][0],top[i-1]-.02,r[i-1][1]],[r[i][0],top[i]-.02,r[i][1]],.46,.12,"#c9c6bd");addSolid(r[n>>1][0],r[n>>1][1],b);};if(!window.KitRail?.wall?.(t,h0,r,N,lo,top,w,cope,{...o,ends}))cope();
  [[0,1],[n-1,n-2]].forEach(([i,j],k)=>{if(!ends[k])return;const e=kit?.035/(Math.hypot(r[i][0]-r[j][0],r[i][1]-r[j][1])||1):0,f=frame(r[i][0]-(r[i][0]-r[j][0])*e,lo[i]-.5,r[i][1]-(r[i][1]-r[j][1])*e,Math.atan2(N[i][1],N[i][0])*180/Math.PI);/* 끝돌(kit-rail.js wallEnds)보다 안쪽에 */bag.box(f,0,0,0,.36,top[i]-lo[i]+.5,.05,col,l,u);});
  for(let i=1;i<n;i++)if((top[i]+top[i-1]-lo[i]-lo[i-1])/2>.45)(window.SolidLines||=[]).push([...r[i-1],...r[i],(top[i]+top[i-1]-lo[i]-lo[i-1])/2,0,.17,(top[i]+top[i-1])/2]);// 몸체 두께의 절반까지(solids.js)
  addSolid(r[n>>1][0],r[n>>1][1],bag);cnt("wallM",Math.round(run));}
const pile=q=>q.t==="gabion"||q.t==="boulder",each=(g,same,fn)=>{for(let i=0,j;i<g.q.length;i=j+1){j=i;while(j+1<g.q.length&&same(g.q[j+1],g.q[i]))j++;fn(g.q[i],i,j);}};
function* walls(list,zone){for(const g of trace(list,1.5,zone,"wall")){yield;if(!g)continue;const n=g.S.length,lo=[],hi=[];
    for(let i=0;i<n;i++){const [x,z]=g.S[i],[nx,nz]=g.N[i],a=gy(x+nx*.7,z+nz*.7),b=gy(x-nx*.7,z-nz*.7);lo.push(Math.min(a,b));hi.push(Math.max(a,b));}
    let top=lo.map((v,i)=>Math.max(v+g.h[i],Math.min(hi[i]+.12,v+g.h[i]*1.7)));for(let k=0;k<4;k++)top=top.map((v,i)=>(top[Math.max(0,i-1)]+v*2+top[Math.min(n-1,i+1)])/4);top=top.map((v,i)=>Math.max(v,lo[i]+Math.min(.3,g.h[i])));
    // 다른 구역에서 이어지는 담: 먼저 선 쪽의 윗선에 4m 안에서 맞춘다
    g.pin.forEach((p,k)=>{if(!p||p.kind!=="wall")return;const e=k?n-1:0;if(p.y==null){p.y=top[e];return;}const d=p.y-top[e];if(Math.abs(d)<=.9)top=top.map((v,i)=>v+d*Math.max(0,1-Math.hypot(g.S[i][0]-g.S[e][0],g.S[i][1]-g.S[e][1])/4));});
    each(g,(a,b)=>a.t===b.t&&a.c===b.c&&a.top===b.top&&a.on===b.on,(q,i,j)=>{const cut=a=>a.slice(i,j+2),r=cut(g.S),l=cut(lo),y=cut(top),o={survey:1,c:q.c,top:q.top,fence:q.fence},ends=[i?pile(g.q[i-1]):g.open[0],j+1<g.q.length?pile(g.q[j+1]):g.open[1]];
      if(pile(q)&&window.KitRail?.stack?.(q.t,q.h,r,()=>wall(q,r,cut(g.N),l,y,ends,o),o)){cnt("wallM",Math.round(r.length*1.5));return;}wall(q,r,cut(g.N),l,y,ends,o);});}}
function* fences(list,zone){for(const g of trace(list,1.5,zone,"fence")){yield;if(g)each(g,(a,b)=>a.t===b.t&&a.fh===b.fh&&a.c===b.c&&a.base===b.base,(q,i,j)=>fence(q.t,q.fh,g.S.slice(i,j+2),{survey:1,c:q.c,base:q.base}));}}
function fence(t,h,r,o={}){const old=()=>{const bag=new Bag(),y=r.map(p=>gy(p[0],p[1]));h=h||1.1;for(let i=1;i<r.length;i++)(window.SolidLines||=[]).push([...r[i-1],...r[i],h]);
    const col=o.c!=null?css(o.c):t==="greenmesh"||t==="link"?"#3f7257":t==="guardrail"?"#b9c0c4":"#4a4f52";
    r.forEach((p,i)=>{const a=r[Math.max(0,i-1)],b=r[Math.min(r.length-1,i+1)],f=frame(p[0],y[i]-.3,p[1],Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI),w=t==="guardrail"?.1:.055;bag.box(f,0,0,t==="guardrail"?.08:0,w,(t==="guardrail"?.75:h)+.3,w,col);
      if(!i)return;const q=(k,yy)=>[r[k][0],y[k]+yy,r[k][1]];
      if(t==="greenmesh"||t==="link"){const d=Math.hypot(p[0]-r[i-1][0],p[1]-r[i-1][1]);bag.quad(q(i-1,.06),q(i,.06),q(i,h-.03),q(i-1,h-.03),"#467a5e",L.mesh,[0,0],[d,0],[d,h],[0,h]);bag.bar(q(i-1,h-.05),q(i,h-.05),.045,.045,col);bag.bar(q(i-1,.05),q(i,.05),.03,.03,col);}
      else if(t!=="guardrail")for(const k of [h-.05,h*.62,h*.3])bag.bar(q(i-1,k),q(i,k),.045,.045,col);
      else{bag.bar(q(i-1,.42),q(i,.42),.05,.12,"#cfd5d8");bag.bar(q(i-1,.60),q(i,.60),.05,.12,"#cfd5d8");bag.bar(q(i-1,.53),q(i,.53),.02,.08,"#8f989d");}});
    addSolid(r[r.length>>1][0],r[r.length>>1][1],bag);};if(!window.KitRail?.fence?.(t,h||1.1,r,old,o))old();cnt("fences");}
// 생울타리: 1m 마디로 잇는다
function* hedges(list,zone,rnd){for(const g of trace(list,1,zone,"hedge")){yield;if(!g)continue;for(let i=1;i<g.S.length;i++){const q=g.q[i-1],a=g.S[i-1],b=g.S[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)continue;const y0=gy(...a),y1=gy(...b);
      plantBush(P.hedge,q.si,(a[0]+b[0])/2,(y0+y1)/2-.06,(a[1]+b[1])/2,-Math.atan2(b[1]-a[1],b[0]-a[0]),l*1.03,q.hh*(.95+rnd()*.1)+.06,q.half*2-.2,Math.atan2(y1-y0,l),rnd());cnt("hedgeM");}share();}}
const PROPS={
  pole:(b,f)=>{b.cyl(f,0,-.3,0,.17,9.3,"#a5a39c",8,{r2:.11});b.box(f,0,8.1,0,1.7,.1,.1,"#77797a");b.box(f,0,7.4,0,1.2,.1,.1,"#77797a");for(const x of [-.75,-.3,.3,.75])b.cyl(f,x,8.2,0,.05,.16,"#d9d6cc",5);b.cyl(f,.32,6.1,0,.2,.8,"#8b9094",8);},
  sign:(b,f)=>{b.cyl(f,0,-.2,0,.035,2.5,"#8b9298",6);b.box(f,0,1.62,-.05,.62,.62,.03,"#2f5f9a",-1,1,{bottom:true});b.box(f,0,1.68,-.068,.5,.08,.005,"#eef0ee");b.box(f,0,1.95,-.068,.36,.16,.005,"#eef0ee");},
  bin:(b,f)=>{b.box(f,-.3,0,0,.52,.9,.48,"#6f777c");b.box(f,.3,0,0,.52,.9,.48,"#49749a");b.box(f,0,.9,0,1.16,.05,.52,"#4e555a");b.box(f,-.3,.66,-.245,.28,.09,.01,"#202326");b.box(f,.3,.66,-.245,.14,.12,.01,"#202326");},
  bollard:(b,f)=>{b.cyl(f,0,-.1,0,.075,.92,"#565c60",8);b.cyl(f,0,.62,0,.078,.08,"#d8d2ba",8,{top:false});},
  vent:(b,f)=>{b.box(f,0,-.2,0,1.8,.5,1.4,"#dcdad3",L.wall,2.5);b.box(f,0,.3,0,1.6,.75,1.2,"#d5d6d3",L.louver,1,{fit:1.1});b.box(f,0,1.05,0,1.9,.09,1.5,"#c3c4c1");},
  box:(b,f)=>{b.box(f,0,-.1,0,1.3,.22,.62,"#a9a7a0");b.box(f,0,.1,0,1.2,1.25,.52,"#c9cbbf");b.box(f,0,1.35,0,1.28,.05,.6,"#b3b5aa");b.box(f,0,.2,-.262,.012,1.05,.01,"#7f8278");b.box(f,.08,.75,-.268,.03,.14,.02,"#55584f");},
  cone:(b,f)=>{b.box(f,0,0,0,.36,.04,.36,"#b5482a");b.cyl(f,0,.04,0,.13,.62,"#d2552f",8,{r2:.03});b.cyl(f,0,.28,0,.098,.12,"#e6e2d8",8,{r2:.078,top:false});},
  bench:(b,f)=>{for(const z of [-.16,0,.16])b.box(f,0,.42,z,1.6,.045,.13,"#8a6646",-1,1,{bottom:true});for(const y of [.62,.78])b.box(f,0,y,.27,1.6,.1,.035,"#8a6646",-1,1,{bottom:true});for(const x of [-.65,.65]){b.box(f,x,-.1,0,.06,.52,.42,"#4b4f52");b.box(f,x,.42,.29,.05,.48,.04,"#4b4f52");}},
  bikerack:(b,f)=>{b.box(f,0,0,0,3,.05,.1,"#8f979c");for(let i=0;i<6;i++){const x=-1.3+i*.52;b.box(f,x,.05,-.25,.035,.72,.035,"#aab2b7");b.box(f,x,.05,.2,.035,.72,.035,"#aab2b7");b.box(f,x,.74,-.025,.035,.035,.485,"#aab2b7");}},
  manhole:(b,f)=>{b.cyl(f,0,0,0,.34,.012,"#4b4c4a",12);b.cyl(f,0,.012,0,.25,.004,"#5b5c59",12);}};
function prop(t,x,z,yaw){const flat=t==="manhole";if(!flat){const s=nudge(x,z,2,(a,b)=>clear(a,b,PROP_OK));if(!s){cnt("propSkip");return;}[x,z]=s;}else if(G.buildingAt(x,z,0))return;
  // 벤치, 상자, 안내판, 쓰레기통, 거치대는 블렌더 부품으로(kit-yard.js). 부품을 못 받으면 옛 모양을 그린다
  const old=()=>{const b=new Bag();PROPS[t](b,frame(x,sy(x,z)+(flat?.008:0),z,yaw));addSolid(x,z,b);};if(!window.KitYard?.prop(t,x,z,yaw,old))old();cnt("props");}
/* 답사로 적은 계단: [재료,아래 x,z,위 x,z,폭,단 수,난간,옆막이]. 몸체는 여기서 상자로, 디딤판과 난간은 부품 상자(kit-rail.js)가 */
const STAIR=["granite","conc","deck","stone"],SRL=["none","ssbar","ssbal","hand","bal","timber"],STC=["#cbc8c1","#b7b3aa","#7a5442","#b0aa9e"];
function stair([ti,ax,az,bx,bz,W,n,rl,side]){const a=[ax/10,az/10],b=[bx/10,bz/10],w=W/10,L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.6||G.buildingAt((a[0]+b[0])/2,(a[1]+b[1])/2,0))return;
  const ya=gy(...a);let yb=gy(...b);n=n||Math.max(1,Math.round(Math.abs(yb-ya)/.15));let rise=(yb-ya)/n;if(rise<.09||rise>.21){rise=Math.max(.12,Math.min(.18,rise));yb=ya+rise*n;}
  const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,d=L/n,bag=new Bag(),yaw=Math.atan2(uz,ux)*180/Math.PI,steps=[];
  for(let k=0;k<n;k++){const t=(k+.5)*d,f=frame(a[0]+ux*t,ya-.35,a[1]+uz*t,yaw),h=.35+(k+1)*rise;bag.box(f,0,0,0,d,h,w,STC[ti],ti===2?-1:L_STEP,1.2);steps.push({t0:k*d,t1:(k+1)*d,y:[ya+(k+1)*rise,ya+(k+1)*rise],r:rise});}
  if(side)for(const s of [1,-1]){const o=(w/2+.09)*s,p=(t,y)=>[a[0]+ux*t-uz*o,y,a[1]+uz*t+ux*o];bag.bar(p(-.05,ya-.25),p(L,yb-.25),.18,.40,ti===2?"#6b4a3a":"#bfbbb2");}
  addSolid((a[0]+b[0])/2,(a[1]+b[1])/2,bag);window.KitRail?.steps?.({a,b,ux,uz,L,W:w,ya,yb,steps,tag:ti===2?"wood":ti===1?"concrete":"",stone:ti!==1&&ti!==2},SRL[rl]);cnt("stairs");}
const L_STEP=-1;
/* 답사로 적은 길가 물건 하나씩: {부품:[[x,z,yaw,크기 %,색,받침면]...]}. 묶음은 이미 받은 것을 같이 쓴다 */
function* parts(fam,list,z){if(!window.Kit||Kit.off)return;if(fam==="green"){if(KG)for(const sp in list)for(const [X,Z,yaw,s] of list[sp]){KG.bush(sp,X/10,sy(X/10,Z/10),Z/10,{k:s?s/100:1,yaw:yaw*Math.PI/180});cnt("survey");}return;}const my=gen;
  // 묶음을 다 받은 뒤에 놓는다. 예전에는 몇 ms 만 기다려서 처음 다가간 구역의 부품이 통째로 빠졌다(2026-12-26 에 찾음). 못 받으면 조금 뒤 다시 받는다
  const go=t=>Kit.load(fam).then(f=>{if(my!==gen)return;if(f)run("DRESS-kit-"+fam,place(fam,f,list,my),()=>away(z,...near()));else if(t<4){cnt("kitRetry");setTimeout(()=>go(t+1),4000*(t+1));}});go(0);}
function* place(fam,f,list,my){const B=Kit.batch(fam);let n=0;KP.push(B);
  for(const id in list){const p=f.parts[f.idx.get(id)];if(!p)continue;const b=p.box,W=b[3]-b[0],H=b[4]-Math.max(0,b[1]),D=b[5]-b[2],plate=PLATE.test(id);
    for(const [X,Z,yaw,s,c,foot] of list[id]){const x=X/10,z=Z/10,h=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1,k=s?s/100:1,o={yaw:Math.PI-yaw*Math.PI/180+(ROW.test(id)?0:(h-.5)*.03),age:.2+h*.45,keep:1};
      // 늘어나는 부품은 크기를 m 로 받으므로 원래 크기에 배율을 곱한다. 표지판 판은 기둥 위 높이에 단다
      if(p.mode)o.size=id==="sign-post"?[.1,2.6*k,1]:p.mode===1?[W*k,1,1]:p.mode===2?[W*k,H*k,1]:[W*k,H*k,D*k];else if(s)o.s=k;if(c!=null&&c>=0)o.c=c;
      const base=foot==="pads"?postPads(id,x,z,o.yaw):foot&&R?.fixtureH?R.fixtureH(x,z,foot):sy(x,z);
      if(id==="stand-bay"||id==="stand-end")standBase(id,x,base,z,o.yaw,k);
      if(plate)o.wall=true;B.put(id,x,base+(plate?2.25:id==="gate-arm" ? .92 : 0),z,o);cnt("survey");if(++n%24===0){yield;if(my!==gen)return;}}}}
// 야구장 관중석은 길 높이를 유지한다. street_more.py의 운동장 쪽 외기둥과 세 단 아래만 경사까지 잇는다.
function standBase(id,x,y,z,yaw,k){
  const f={x,y:0,z,c:Math.cos(yaw),s:-Math.sin(yaw)},bag=new Bag(),bay=id==="stand-bay";
  function support(u,v,w,d,cap){
    let floor=Infinity;
    for(const dx of [-w/2,0,w/2])for(const dz of [-d/2,0,d/2]){
      const a=(u+dx)*k,b=(v+dz)*k;
      floor=Math.min(floor,R.groundHeight(x+a*f.c-b*f.s,z+a*f.s+b*f.c));
    }
    if(floor<y-.4*k)bag.box(f,u*k,floor-.04,v*k,w*k,y+cap*k-floor+.04,d*k,"#a29f96");
  }
  support(bay?-1.51:0,-4.42,.30,.30,0);
  if(bay)support(0,-2.155,3.11,3.25,-.39);
  addSolid(x,z,bag);
}
// 경사 위의 다리마다 돌 받침을 댄다. yard.py와 street_more.py의 기둥 중심과 바닥 폭을 따른다.
function postPads(id,x,z,yaw){
  const long=id==="board-long";
  const [leg,w,d,mid]=long?[2.39,.22,.22,0]:id==="board-big"?[1,.17,1.04,-.04]:id==="bench-back"?[.65,.18,.70,0]:[.7,.24,.24,0];
  const legs=long?[-leg,0,leg]:[-leg,leg];
  const f={x,y:0,z,c:Math.cos(yaw),s:-Math.sin(yaw)},bag=new Bag();
  let lo=Infinity,hi=-Infinity;
  for(const side of legs)for(const dx of [-w/2,0,w/2])for(const dz of [-d/2,0,d/2]){
    const u=side+dx,v=mid+dz,h=R.groundHeight(x+u*f.c-v*f.s,z+u*f.s+v*f.c);
    lo=Math.min(lo,h);hi=Math.max(hi,h);
  }
  const top=hi+.008,bottom=lo-.03;
  for(const side of legs)bag.box(f,side,bottom,mid,w,top-bottom,d,"#afa99e");
  addSolid(x,z,bag);
  return top;
}
const ROW=/-(bay|end)$|^banner-(post|span)$/;// 한 칸씩 이어 놓는 부품은 방향을 흔들지 않는다(이음매가 어긋난다)
const PLATE=/^sign-(back|cross|child|bump|speed30|nopark|noentry|stop|oneway|parking|nosmoke)$/;
const KP=[];
const rings=[];
function nudge(x,z,max,ok){
  if(ok(x,z))return [x,z];
  for(let r=.5;r<=max;r+=.5){
    let d=rings[2*r];
    if(!d){
      d=rings[2*r]=new Float64Array(16);
      for(let k=0;k<8;k++){const a=k*Math.PI/4+r;d[k*2]=Math.cos(a)*r;d[k*2+1]=Math.sin(a)*r;}
    }
    for(let k=0;k<16;k+=2){
      const X=x+d[k],Z=z+d[k+1];
      if(ok(X,Z))return [X,Z];
    }
  }
  return null;
}

/* ───────── 5) 바닥 데칼 ───────── */
const GC=200,SOFT=new Set([0,1,2,3,4,8]),TILE=[2.4,1.7,1.7,1.3,1.8,1.7,3.2,2.2,3,2],decals=new Map();
function* ground(list){const cells=new Map();
  const cell=(x,z)=>{const k=Math.floor(x/GC)+","+Math.floor(z/GC);let c=cells.get(k);if(!c)cells.set(k,c={x:(Math.floor(x/GC)+.5)*GC,z:(Math.floor(z/GC)+.5)*GC,q:[]});return c;};
  for(const [ti,f] of list){const P0=poly(f),bb=box2(P0);if(area(P0)<1)continue;let per=0,best=0,ang=0;for(let i=0,j=P0.length-1;i<P0.length;j=i++){const l=Math.hypot(P0[i][0]-P0[j][0],P0[i][1]-P0[j][1]);per+=l;if(l>best){best=l;ang=Math.atan2(P0[i][1]-P0[j][1],P0[i][0]-P0[j][0]);}}
    const wide=2*area(P0)/per,soft=SOFT.has(ti),step=soft?Math.max(.6,Math.min(2.4,wide/3))*Q.step:1.6*Q.step,feather=Math.min(1.1,wide/3),ca=Math.cos(ang)/TILE[ti],sa=Math.sin(ang)/TILE[ti];
    const i0=Math.floor(bb[0]/step),i1=Math.ceil(bb[2]/step),j0=Math.floor(bb[1]/step),j1=Math.ceil(bb[3]/step);
    if(soft){
      // 맞닿은 두 줄만 있으면 바닥 한 줄을 낼 수 있다.
      const W=i1-i0+1,H=j1-j0+1,al=new Float32Array(2*W);
      for(let j=0;j<H;j++){
        const cur=(j%2)*W,prev=W-cur,z=(j0+j)*step;
        for(let i=0;i<W;i++){
          const x=(i0+i)*step;
          al[cur+i]=!pip(x,z,P0)||R.isRoad(x,z)||R.isSidewalk(x,z)?0:Math.max(.03,edge(x,z,P0,feather)/feather);
        }
        yield;
        if(!j)continue;
        const z0=(j0+j-1)*step;
        for(let i=0;i<W-1;i++){
          const a=al[prev+i],b=al[prev+i+1],c=al[cur+i+1],d=al[cur+i];
          if(a+b+c+d<.05)continue;
          const x=(i0+i)*step;
          if(G.buildingAt(x+step/2,z0+step/2,0)&&a*b*c*d>.9)continue;
          cell(x,z0).q.push([ti,1,ca,sa,x,z0,step,a,b,c,d]);
        }
        yield;
      }
    }
    else for(let j=j0;j<j1;j++){for(let i=i0;i<i1;i++){const x=i*step,z=j*step,c=clip(P0,x,z,x+step,z+step);if(c.length>2&&area(c)>.02)cell(x,z).q.push([ti,0,ca,sa,c]);}yield;}}
  for(const c of cells.values()){
    // 같은 격자는 기점과 간격, 네 불투명도만 보관하고 잘린 바닥은 원래 다각형을 쓴다.
    const fill=function*(o){
      const id=[],up=[0,1,0];let n=0;
      function put(q,x,z,a){
        const [ti,soft,ca,sa]=q,g=gy(x,z),s=soft?0:sy(x,z)-g;
        // 아스팔트와 겹친 단단한 바닥은 길 위로 올린다.
        return o.v(x,g+(s>.012&&s<.075?s+.010:.02)+ti*.0012,z,0,1,0,x*ca+z*sa,-x*sa+z*ca,a,ti,soft);
      }
      for(const q of c.q){
        if(++n%60===0)yield;
        if(q[1]){
          const x=q[4],z=q[5],s=q[6];
          id[0]=put(q,x,z,q[7]);id[1]=put(q,x+s,z,q[8]);
          id[2]=put(q,x+s,z+s,q[9]);id[3]=put(q,x,z+s,q[10]);
        }else{
          const p=q[4];for(let i=0;i<p.length;i++)id[i]=put(q,p[i][0],p[i][1],1);
          if(p.length!==4){
            for(const [a,b,d] of T.ShapeUtils.triangulateShape(p.map(v=>new T.Vector2(v[0],v[1])),[]))o.tri(id[a],id[b],id[d],up);
            continue;
          }
        }
        o.tri(id[0],id[1],id[2],up);o.tri(id[0],id[2],id[3],up);
      }
      c.q.length=0; // 지면에 맞추는 동안 이미 내보낸 조각의 꼭짓점과 변환 함수는 필요 없다.
    };
    let g;if(R.fitTrailGeometrySteps)g=yield* R.fitTrailGeometrySteps(fill,true);if(!g||!g.index?.count)continue;yield;
    g.computeVertexNormals();g.setAttribute("aG",g.attributes.color);g.setAttribute("aUv",g.attributes.uv);g.deleteAttribute("color");g.deleteAttribute("uv");if(!g.boundingSphere)g.computeBoundingSphere();
    const k=c.x+","+c.z;let s=decals.get(k);if(!s)decals.set(k,s={x:c.x,z:c.z,g:[],m:null,dirty:0});s.g.push(g);s.dirty=performance.now();cnt("groundTris",g.index.count/3);}}
function joinGround(parts){
  // 하나뿐이면 높이 맞춤과 법선 계산을 마친 원래 도형을 바로 쓴다.
  if(parts.length===1)return parts[0];
  let nv=0,ni=0;
  for(const q of parts){nv+=q.attributes.position.count;ni+=q.index.count;}
  const ix=nv>65535?new Uint32Array(ni):new Uint16Array(ni),g=new T.BufferGeometry();
  for(const [k,n] of [["position",3],["normal",3],["aG",3],["aUv",2]]){
    // 이전 구역만 먼저 압축됐으면 법선의 바이트를 실제 방향값으로 읽는다.
    const packed=k==="normal"&&parts.every(q=>q.attributes.normal.normalized&&q.attributes.normal.array instanceof Int8Array);
    const a=packed?new Int8Array(nv*n):new Float32Array(nv*n);let o=0;
    for(const q of parts){
      const attr=q.attributes[k],src=attr.array;
      if(!packed&&k==="normal"&&attr.normalized){
        for(let i=0;i<src.length;i++)a[o+i]=T.MathUtils.denormalize(src[i],src);
      }else a.set(src,o);
      o+=src.length;
    }
    g.setAttribute(k,new T.BufferAttribute(a,n,packed));
  }
  let o=0,v=0;
  for(const q of parts){
    const a=q.index.array;
    for(let i=0;i<a.length;i++)ix[o++]=a[i]+v;
    v+=q.attributes.position.count;
  }
  g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();
  return g;
}
function mergeGround(s){
  s.dirty=0;
  const g=joinGround(s.g);
  if(s.g.length!==1)s.g=[g];
  if(s.m){if(s.m.geometry!==g){s.m.geometry.dispose();s.m.geometry=g;}return;}
  const m=s.m=new T.Mesh(g,mGround);m.name="dress-ground";m.receiveShadow=!LOW;m.renderOrder=-1;m.matrixAutoUpdate=false;m.userData.__pfDone=1;m.raycast=()=>{};root.add(m);s.v=window.DistVis?.add(m,{x:s.x,z:s.z,far:Q.ground+GC*.6});}
// 다각형을 네모 칸으로 자르기(Sutherland-Hodgman)
// 자르는 도중의 교점은 두 줄을 번갈아 쓰고 보관할 마지막 다각형만 만든다.
const clipA=[],clipB=[];
function clip(P0,x0,z0,x1,z1){
  let p=clipA,n=P0.length*2;
  for(let i=0;i<n;i+=2){p[i]=P0[i/2][0];p[i+1]=P0[i/2][1];}
  for(let k=0;k<4;k++){
    const ax=k>>1,v=k===0?x0:k===1?x1:k===2?z0:z1,s=k%2?-1:1;
    const o=k%2?clipA:clipB;let m=0;
    for(let i=0,j=n-2;i<n;j=i,i+=2){
      const a=p[j+ax],b=p[i+ax],inside=(b-v)*s>=0;
      if(((a-v)*s>=0)!==inside){
        const t=(v-a)/(b-a);
        o[m++]=p[j]+(p[i]-p[j])*t;
        o[m++]=p[j+1]+(p[i+1]-p[j+1])*t;
      }
      if(inside){o[m++]=p[i];o[m++]=p[i+1];}
    }
    p=o;n=m;if(n<6)break;
  }
  const out=new Array(n/2);
  for(let i=0;i<n;i+=2)out[i/2]=[p[i],p[i+1]];
  return out;
}

/* ───────── 6) 옥상: 위에서 본 높이 칸 ───────── */
const RS=.5,roofQ=[],roofs=new Map();API.roofAt=d=>{const r=roofs.get(String(d));return r?{levels:r.levels,placed:r.placed,skipped:r.skipped,f:r.f}:null;};
const ROOFCOL={deep:["#5d9a80",L.roof],dark:["#6d7474",L.roof],ivory:["#d9d2c1",L.roof],green:["#86a290",L.roof],grey:["#b3b5b4",L.roof],white:["#e6e6e2",L.roof],gravel:["#e8e5dd",3],metal:["#b9c1c6",L.roof],brown:["#a88670",L.roof]};
// F 는 자리표에 구워 둔 지붕 면 [꼭대기 높이, 정점 수, [면 높이…], [면,i,j,w,h, …]]. 건물이 구울 때와 같으면 삼각형을 훑지 않고 그대로 칠한다(저품질은 창 같은 잔부품이 적어 정점 수가 다르므로 높이만 본다)
const roofSig=b=>[+(b.top-b.ground).toFixed(1),b.mesh?.geometry?.attributes.position?.count||0];
function* roofGrid(b,F){let best=0,ang=0;for(let i=0,j=b.p.length-1;i<b.p.length;j=i++){const dx=b.p[i][0]-b.p[j][0],dz=b.p[i][1]-b.p[j][1],l=Math.hypot(dx,dz);if(l>best){best=l;ang=Math.atan2(dz,dx);}}
  const c=Math.cos(ang),s=Math.sin(ang),[cx,cz]=b.c,uv=(x,z)=>[(x-cx)*c+(z-cz)*s,-(x-cx)*s+(z-cz)*c],P0=b.p.map(p=>uv(p[0],p[1])),bb=box2(P0),u0=bb[0]-RS,v0=bb[1]-RS,nu=Math.ceil((bb[2]-u0)/RS)+2,nv=Math.ceil((bb[3]-v0)/RS)+2;
  if(nu*nv>400000)return null;const mask=new Uint8Array(nu*nv),H=new Float32Array(nu*nv).fill(-1e9);let nm=0;
  // 같은 줄에서 각 변과 만나는 좌표는 한 번만 구한다. 칸 중심이 변 위에 놓이면
  // pip과 똑같이 중심보다 오른쪽인 교점만 센다. 오목한 지붕에는 한 줄에 여러 구간이 있다.
  const cuts=[],ascending=(a,b)=>a-b;
  for(let j=0;j<nv;j++){
    const z=v0+(j+.5)*RS;
    cuts.length=0;
    for(let i=0,k=P0.length-1;i<P0.length;k=i++){
      const a=P0[i],b=P0[k];
      if((a[1]>z)!==(b[1]>z))cuts.push((b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]);
    }
    if(cuts.length){
      cuts.sort(ascending);
      let k=0;
      for(let i=0;i<nu;i++){
        const x=u0+(i+.5)*RS;
        while(k<cuts.length&&x>=cuts[k])k++;
        if((cuts.length-k)&1){mask[j*nu+i]=1;nm++;}
      }
    }
    if(j%8===7)yield;
  }
  if(F){const [t,n]=roofSig(b);if(Math.abs(t-F[0])<.15&&(LOW||n===F[1])){const levels=F[2].map(y=>({y:y+b.ground,k:Math.round((y+b.ground)*5),m2:0})),r=F[3];H.fill(1e3);for(let q=0;q<r.length;q+=5){const l=levels[r[q]];l.m2+=r[q+3]*r[q+4]*RS*RS;for(let a=0;a<r[q+4];a++)H.fill(l.y,(r[q+2]+a)*nu+r[q+1],(r[q+2]+a)*nu+r[q+1]+r[q+3]);}cnt("roofBaked");return {c,s,cx,cz,u0,v0,nu,nv,mask,H,levels,uv,occ:new Uint8Array(nu*nv),baked:true};}}
  const rad=Math.hypot(Math.max(-bb[0],bb[2]),Math.max(-bb[1],bb[3]))+1,low=(b.ground??gy(cx,cz))+2,high=(b.top??low+70)+14,v=new T.Vector3(),bs=new T.Sphere(),im=new T.Matrix4(),q=new Float64Array(9);
  function tri(A,ix,t,e){for(let k=0;k<3;k++){const i=ix?ix.getX(t+k):t+k,x=A.getX(i),y=A.getY(i),z=A.getZ(i),X=e[0]*x+e[4]*y+e[8]*z+e[12],Z=e[2]*x+e[6]*y+e[10]*z+e[14];q[k*3]=((X-cx)*c+(Z-cz)*s-u0)/RS-.5;q[k*3+1]=(-(X-cx)*s+(Z-cz)*c-v0)/RS-.5;q[k*3+2]=e[1]*x+e[5]*y+e[9]*z+e[13];}
    if(q[2]<low&&q[5]<low&&q[8]<low||q[2]>high||q[5]>high||q[8]>high)return;const a=Math.max(0,Math.ceil(Math.min(q[0],q[3],q[6]))),d=Math.min(nu-1,Math.floor(Math.max(q[0],q[3],q[6]))),f=Math.max(0,Math.ceil(Math.min(q[1],q[4],q[7]))),g=Math.min(nv-1,Math.floor(Math.max(q[1],q[4],q[7])));if(a>d||f>g)return;
    const ux=q[3]-q[0],uz=q[4]-q[1],vx=q[6]-q[0],vz=q[7]-q[1],D=ux*vz-uz*vx;if(Math.abs(D)<1e-6)return;
    for(let j=f;j<=g;j++)for(let i=a;i<=d;i++){const px=i-q[0],pz=j-q[1],m=(px*vz-pz*vx)/D,n=(ux*pz-uz*px)/D;if(m<-1e-6||n<-1e-6||m+n>1.000001)continue;const y=q[2]+(q[5]-q[2])*m+(q[8]-q[2])*n,k=j*nu+i;if(y>H[k])H[k]=y;}}
  const sample=window.MemDiet?.readAttr||(a=>a);
  let n=0;const st=G.scene.children.slice();
  while(st.length){const o=st.pop();if(++n%150===0)yield;if(!o.visible||o===root||o.isSprite||o.isPoints||o.isLine||o.isLight||o===G.P.obj||o===G.skyDome||/^(roads|forest|regional|street|parked|campus-unpaved|trails)/.test(o.name)||o.userData.gwGrass||o.userData.gwImp||o.userData.gwAO)continue;for(const k of o.children)st.push(k);
    const M=o.material;if(!o.isMesh||!o.geometry?.attributes.position||/^woodland-/.test(M?.name||"")||(Array.isArray(M)?M.every(m=>m?.visible===false):M?.visible===false))continue;/* 전용 모듈이 숨겨 둔 옛 상자(material.visible=false)는 지붕이 아니다 */const g=o.geometry,A=g.attributes.position,ix=g.index,cntT=Math.min(ix?ix.count:A.count,g.drawRange.count);
    if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingSphere||!(g.boundingSphere.radius>0))continue;
    if(!cntT)continue;
    if(o.isInstancedMesh){if(cntT>1200)continue;let pos,index;for(let i=0;i<o.count;i++){o.getMatrixAt(i,im);im.premultiply(o.matrixWorld);const e=im.elements;if(Math.hypot(e[12]-cx,e[14]-cz)>rad+4||(!e[0]&&!e[5]))continue;if(!pos){pos=sample(A);index=sample(ix);}for(let t=0;t<cntT;t+=3)tri(pos,index,t,e);if(i%200===199)yield;}continue;}
    bs.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);if(Math.hypot(bs.center.x-cx,bs.center.z-cz)>bs.radius+rad||bs.center.y+bs.radius<low)continue;
    if(o===G.ground||cntT>3e6)continue;
    const pos=sample(A),index=sample(ix);
    for(let t=0;t<cntT;t+=3){tri(pos,index,t,o.matrixWorld.elements);if(t%6144===6141)yield;}}
  // 넓은 면부터 2cm 칸으로 찾는다. 10cm 넘게 다른 단은 따로 잡고, 면 높이는 가장 많은 칸의 평균이라 뜨거나 묻히지 않는다
  const bins=new Map();let ok=0;for(let k=0;k<H.length;k++)if(mask[k]&&H[k]>low){ok++;const y=Math.round(H[k]*50),q=bins.get(y);if(q){q[0]++;q[1]+=H[k];}else bins.set(y,[1,H[k]]);}
  yield;if(ok<nm*.5)return null;const levels=[];while(levels.length<12){let best=0,at=0;for(const y of bins.keys()){let t=0;for(let q=-2;q<=2;q++)t+=bins.get(y+q)?.[0]||0;if(t>best){best=t;at=y;}}
    if(best*RS*RS<Math.max(9,nm*RS*RS*.025))break;let sum=0,m=0;for(let q=-2;q<=2;q++){const v=bins.get(at+q);if(v){m+=v[0];sum+=v[1];}}for(let q=-5;q<=5;q++)bins.delete(at+q);levels.push({k:at,y:sum/m,m2:Math.round(best*RS*RS)});}
  if(!levels.length)return null;
  return {c,s,cx,cz,u0,v0,nu,nv,mask,H,levels,uv,occ:new Uint8Array(nu*nv)};}
// 옥상 정원은 지붕 일부만 덮는다. 그 바깥 칸은 경계를 따라가지 않는다.
function gardenCells(g,inner,polygon){
  const [x0,z0,x1,z1]=box2(polygon);
  return (k,i,j)=>{
    if(!inner(k,i,j)||g.occ[k])return null;
    const u=g.u0+(i+.5)*RS,v=g.v0+(j+.5)*RS,x=g.cx+u*g.c-v*g.s,z=g.cz+u*g.s+v*g.c;
    if(x<x0||x>x1||z<z0||z>z1)return null;
    return pip(x,z,polygon)?levelOf(g,k):null;
  };
}
const roofFar=b=>{const [x,z]=near();return Math.hypot(b.c[0]-x,b.c[1]-z)-Math.hypot(b.bb[2]-b.bb[0],b.bb[3]-b.bb[1])/2;};
// 그 칸이 놓인 면. 조금 꺼진 곳(14cm)은 덮고, 6cm 넘게 솟은 곳은 면이 아니다
const onLevel=(L,h)=>{let b=null,m=.14;for(const l of L){const d=l.y-h,a=d<0?-d*2.33:d;if(a<m){m=a;b=l;}}return b;},levelOf=(g,k)=>g.mask[k]?onLevel(g.levels,g.H[k]):null;
function roofSpot(g,x0,z0,w,d,yaw,far){const a=yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a),na=Math.max(2,Math.ceil(w/.45)),nb=Math.max(2,Math.ceil(d/.45));
  const test=(X,Z)=>{let lv=null;const ks=[];for(let i=0;i<=na;i++)for(let j=0;j<=nb;j++){const p=(i/na-.5)*w,q=(j/nb-.5)*d,[u,v]=g.uv(X+p*c-q*s,Z+p*s+q*c),iu=Math.floor((u-g.u0)/RS),iv=Math.floor((v-g.v0)/RS);if(iu<0||iv<0||iu>=g.nu||iv>=g.nv)return null;const k=iv*g.nu+iu,l=levelOf(g,k);if(!l||(lv&&l!==lv)||g.occ[k])return null;lv=l;ks.push(k);}return {x:X,z:Z,y:lv.y,ks};};
  let r=test(x0,z0);for(let q=.75;!r&&q<=far;q+=.75)for(let k=0;k<10&&!r;k++){const t=k*.6283+q;r=test(x0+Math.cos(t)*q,z0+Math.sin(t)*q);}if(r)for(const k of r.ks)g.occ[k]=1;return r;}
const ROOF={
  hvac:(b,f,w,d,h)=>{b.box(f,0,0,0,w,.12,d,"#aeb0ae",L.roof,3);const nx=Math.max(1,Math.min(7,Math.round(w/1.25))),nz=Math.max(1,Math.min(4,Math.round(d/1.5))),H=Math.max(.7,Math.min(h-.12,1.9)),uw=Math.min(w/nx*.86,1.5),ud=Math.min(d/nz*.66,1.05);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=(i+.5)/nx*w-w/2,z=(j+.5)/nz*d-d/2;b.box(f,x,.12,z,uw,H,ud,"#e4e5e1",L.louver,1,{fit:1.2,top:"#d3d5d2"});b.cyl(f,x,.12+H,z,Math.min(uw,ud)*.40,.09,"#9fa4a5",LOW?6:9,{top:"#3b4043"});}},
  tank:(b,f,w,d,h)=>{const H=Math.max(1,h-.4);if(Math.max(w,d)<2.6&&Math.abs(w-d)<.5){b.box(f,0,0,0,w,.3,d,"#a7a8a5",L.roof,3);b.cyl(f,0,.3,0,Math.min(w,d)*.46,H,"#b9c4c9",12,{top:"#c9d1d4"});for(const k of [.33,.66])b.cyl(f,0,.3+H*k,0,Math.min(w,d)*.47,.06,"#98a4aa",12,{top:false});}
    else{for(const x of [-.35,0,.35])b.box(f,x*w,0,0,.25,.4,d*.94,"#9c9d99");const n=Math.max(1,Math.round(w)),m=Math.max(1,Math.round(d));b.box(f,0,.4,0,w,H,d,"#d3dcdc");for(let i=0;i<=n;i++)for(const z of [-1,1])b.box(f,(i/n-.5)*w,.4,z*d/2,.05,H,.06,"#b4c0c1");for(let i=0;i<=m;i++)for(const x of [-1,1])b.box(f,x*w/2,.4,(i/m-.5)*d,.06,H,.05,"#b4c0c1");for(let y=0;y<=H+.01;y+=1){b.box(f,0,.38+y,0,w+.07,.05,d+.07,"#b4c0c1");}}},
  stair:(b,f,w,d,h)=>{b.box(f,0,0,0,w,h,d,"#e6e3db",L.wall,3.2);b.box(f,0,h,0,w+.3,.18,d+.3,"#c8c6bf",-1,1,{bottom:true});b.box(f,0,.05,-d/2-.02,.95,2.05,.05,"#6d7a80");if(w>3)b.box(f,w*.32,1.25,-d/2-.015,.8,.7,.04,"#3b4a55");if(d>3)b.box(f,w/2+.015,1.25,0,.04,.7,Math.min(1.6,d*.4),"#3b4a55");},
  solar:(b,f,w,d,h)=>{const n=Math.max(1,Math.round(d/1.9)),t=Math.min(1.75,d/n*.94),rise=Math.min(Math.max(.35,h*.5),t*.42),H=Math.max(.3,Math.min(h-rise,1.2)),V=(a,y,q)=>[f.x+a*f.c-q*f.s,f.y+y,f.z+a*f.s+q*f.c];
    for(let j=0;j<n;j++){const z=(j+.5)/n*d-d/2,z0=z-t/2,z1=z+t/2,U0=Math.max(1,Math.round(w/1.9));b.quad(V(-w/2,H,z1),V(w/2,H,z1),V(w/2,H+rise,z0),V(-w/2,H+rise,z0),"#ffffff",L.solar,[0,0],[U0,0],[U0,1],[0,1]);b.quad(V(w/2,H-.04,z1),V(-w/2,H-.04,z1),V(-w/2,H+rise-.04,z0),V(w/2,H+rise-.04,z0),"#8e9599",-1);
      for(let i=0;i<=U0;i+=2){const x=(i/U0-.5)*(w-.1);b.box(f,x,0,z1-.12,.05,H,.05,"#9aa1a5");b.box(f,x,0,z0+.12,.05,H+rise-.06,.05,"#9aa1a5");}}},
  duct:(b,f,w,d,h)=>{const lx=w>=d,l=lx?w:d,t=Math.min(lx?d:w,1.2),H=Math.max(.3,Math.min(h-.3,1));const q=(o,y,ll,hh,c)=>lx?b.box(f,o,y,0,ll,hh,t,c,-1,1,{bottom:true}):b.box(f,0,y,o,t,hh,ll,c,-1,1,{bottom:true});q(0,.35,l,H,"#c2c8cb");for(let o=-l/2+.05;o<=l/2;o+=1.6){lx?b.box(f,o,.32,0,.06,H+.06,t+.06,"#a5adb1"):b.box(f,0,.32,o,t+.06,H+.06,.06,"#a5adb1");lx?b.box(f,o,0,0,.08,.35,t*.9,"#878d90"):b.box(f,0,0,o,t*.9,.35,.08,"#878d90");}},
  fan:(b,f,w,d,h)=>{const r=Math.min(w,d)*.42;b.box(f,0,0,0,w*.9,.3,d*.9,"#a9aaa7");b.cyl(f,0,.3,0,r*.7,Math.max(.25,h-.65),"#c4cacd",9);b.cyl(f,0,Math.max(.5,h-.4),0,r,.22,"#cfd5d7",10,{r2:r*.55,top:"#b2b9bc"});},
  skylight:(b,f,w,d,h)=>{const H=Math.max(.2,h*.45),V=(a,y,q)=>[f.x+a*f.c-q*f.s,f.y+y,f.z+a*f.s+q*f.c],g="#6f8a99";b.box(f,0,0,0,w,H,d,"#d8d9d5");const e=.06,a=w/2-e,q=d/2-e,t=Math.max(H+.25,h),lx=w>=d;
    if(lx){b.quad(V(-a,H,q),V(a,H,q),V(a,t,0),V(-a,t,0),g,-1);b.quad(V(a,H,-q),V(-a,H,-q),V(-a,t,0),V(a,t,0),g,-1);b.tri(V(a,H,q),V(a,H,-q),V(a,t,0),g);b.tri(V(-a,H,-q),V(-a,H,q),V(-a,t,0),g);}
    else{b.quad(V(a,H,q),V(a,H,-q),V(0,t,-q),V(0,t,q),g,-1);b.quad(V(-a,H,-q),V(-a,H,q),V(0,t,q),V(0,t,-q),g,-1);b.tri(V(-a,H,q),V(a,H,q),V(0,t,q),g);b.tri(V(a,H,-q),V(-a,H,-q),V(0,t,-q),g);}
    const n=Math.max(2,Math.round((lx?w:d)/1.2));for(let i=0;i<=n;i++){const o=i/n-.5;lx?b.box(f,o*2*a,t-.02,0,.05,.06,.12,"#eef0ee"):b.box(f,0,t-.02,o*2*q,.12,.06,.05,"#eef0ee");}}};
// 같은 높이 칸을 큰 네모로 묶기. in(k) 가 참인 칸만
function rects(g,inn,fn){const done=new Uint8Array(g.nu*g.nv);for(let j=0;j<g.nv;j++)for(let i=0;i<g.nu;i++){const k=j*g.nu+i;if(done[k])continue;const l=inn(k,i,j);if(!l)continue;let w=1;while(i+w<g.nu&&!done[k+w]&&inn(k+w,i+w,j)===l)w++;let h=1;out:while(j+h<g.nv){for(let q=0;q<w;q++){const kk=k+h*g.nu+q;if(done[kk]||inn(kk,i+q,j+h)!==l)break out;}h++;}for(let a=0;a<h;a++)for(let q=0;q<w;q++)done[k+a*g.nu+q]=1;fn(l,i,j,w,h);}}
// 옥상 설비는 kit-roof.js 가 블렌더 부품으로 놓는다(KR). 여기서는 바닥색과 옥상 정원만 깔고 높이 칸을 넘겨준다. kit 가 없으면 아래 ROOF 의 옛 모양
function* buildRoof(job){if(job.fine){job.done=true;const b=job.b,g=yield* roofGrid(b,KitRoof.floor(job.d));if(!g?.levels.length)return;KitRoof.mark(job.d,g);for(const P0 of KitRoof.garden(job.d)||[])for(let k=0;k<g.occ.length;k++){const u=g.u0+(k%g.nu+.5)*RS,v=g.v0+(Math.floor(k/g.nu)+.5)*RS;if(pip(g.cx+u*g.c-v*g.s,g.cz+u*g.s+v*g.c,P0))g.occ[k]=1;}yield;yield* KitRoof.near(job.d,b,g,levelOf);return;}
  const {d,items}=job,KR=window.KitRoof?.owns(d)?KitRoof:null,base=KR?KR.base(d):job.base,garden=KR?KR.garden(d)||[]:job.garden,b=job.b,g=yield* roofGrid(b,KR?.floor?.(d));if(!g||!g.levels.length){job.next=performance.now()+9000;if(++job.tries>=4){job.done=true;cnt("roofMiss");(ST.roofMissed=ST.roofMissed||[]).push(d);}return;}
  job.done=true;const bag=new Bag(),rec={levels:g.levels.map(l=>[+l.y.toFixed(2),l.m2]),placed:0,skipped:0};roofs.set(d,rec);
  const at=(i,j)=>{const u=g.u0+i*RS,v=g.v0+j*RS;return [g.cx+u*g.c-v*g.s,g.cz+u*g.s+v*g.c];};
  const slab=(i,j,w,h,y,col,l,u)=>{const a=at(i,j+h),b2=at(i+w,j+h),c=at(i+w,j),e=at(i,j),t=1/u;bag.quad([a[0],y,a[1]],[b2[0],y,b2[1]],[c[0],y,c[1]],[e[0],y,e[1]],col,l,[i*RS*t,(j+h)*RS*t],[(i+w)*RS*t,(j+h)*RS*t],[(i+w)*RS*t,j*RS*t],[i*RS*t,j*RS*t]);};
  const inner=(k,i,j)=>i>0&&j>0&&i<g.nu-1&&j<g.nv-1&&g.mask[k-1]&&g.mask[k+1]&&g.mask[k-g.nu]&&g.mask[k+g.nu];
  yield;const [bc,bl]=ROOFCOL[base]||(/^#/.test(base||"")?[base,L.roof]:[]);
  if(bc||window.__roofBake){const u=bl===3?1.6:5.5,P1=b.p.map(p=>g.uv(p[0],p[1])),lv=new Array(g.nu*g.nv);for(let k=0;k<lv.length;k++)lv[k]=g.baked?onLevel(g.levels,g.H[k]):levelOf(g,k);yield;
    // 바로 옆이 난간이나 옥탑처럼 더 높은 칸이면 그 밑까지 깔아 톱니가 보이지 않게 한다(구워 둔 면에는 이미 들어 있다)
    const wide=g.baked?lv:lv.slice();
    if(!g.baked){
      const adjacent=[-1,1,-g.nu,g.nu,-g.nu-1,-g.nu+1,g.nu-1,g.nu+1];
      for(let j=1;j<g.nv-1;j++)for(let i=1;i<g.nu-1;i++){
        const k=j*g.nu+i;if(lv[k])continue;
        for(const q of adjacent){
          const l=lv[k+q];if(l&&(g.H[k]>l.y||!g.mask[k])){wide[k]=l;break;}
        }
      }
    }
    yield;
    if(window.__roofBake){const r=[];rects(g,k=>wide[k],(l,i,j,w,h)=>r.push(g.levels.indexOf(l),i,j,w,h));rec.f=[...roofSig(b),g.levels.map(l=>+(l.y-b.ground).toFixed(2)),r];if(!bc){addSolid(b.c[0],b.c[1],bag,b);return;}}// 자리표에 구워 넣을 값: __roofBake 를 켜고 rebuild() 뒤 roofAt(동).f 를 모은다
    const full=(k,i,j)=>inner(k,i,j)&&g.mask[k-g.nu-1]&&g.mask[k-g.nu+1]&&g.mask[k+g.nu-1]&&g.mask[k+g.nu+1];
    rects(g,(k,i,j)=>full(k,i,j)?wide[k]:null,(l,i,j,w,h)=>slab(i,j,w,h,l.y+.03,bc,bl,u));yield;
    rects(g,(k,i,j)=>wide[k]&&!full(k,i,j)?wide[k]:null,(l,i,j,w,h)=>{const c=clip(P1,g.u0+i*RS,g.v0+j*RS,g.u0+(i+w)*RS,g.v0+(j+h)*RS);if(c.length<3||area(c)<.005)return;
      const W=c.map(([a,q])=>[g.cx+a*g.c-q*g.s,l.y+.03,g.cz+a*g.s+q*g.c]),T2=c.map(([a,q])=>[(a-g.u0)/u,(q-g.v0)/u]);
      for(let [x,y,z] of T.ShapeUtils.triangulateShape(c.map(q=>new T.Vector2(q[0],q[1])),[])){if((c[y][0]-c[x][0])*(c[z][1]-c[x][1])-(c[z][0]-c[x][0])*(c[y][1]-c[x][1])>0)[y,z]=[z,y];bag.tri(W[x],W[y],W[z],bc,bl,T2[x],T2[y],T2[z]);}});}
  yield;if(KR)KR.mark(d,g);
  for(const P0 of garden){rects(g,gardenCells(g,inner,P0),(l,i,j,w,h)=>{if(w*h<4)return;const m=at(i+w/2,j+h/2);bag.box({x:m[0],y:l.y,z:m[1],c:g.c,s:g.s},0,0,0,w*RS,.22,h*RS,"#cfcdc6",-1,1,{top:"#d6e6bf",topL:8});
      const r=rng(i*977+j),n=Math.floor(w*h*RS*RS/3.2);for(let q=0;q<n;q++){const p=at(i+1+r()*(w-2),j+1+r()*(h-2));plantBush(P.shrub,r()<.5?0:r()<.6?1:2,p[0],l.y+.18,p[1],r()*6,.7+r()*.4,.4+r()*.35,.7+r()*.4,0,r());}
      for(let a=j;a<j+h;a++)for(let q=i;q<i+w;q++)g.occ[a*g.nu+q]=1;});yield;}
  if(garden.length)share();// 옥상 정원에 풀을 심었을 때만 나무 목록을 다시 채운다
  if(KR){rec.placed=KR.roofs.get(d)?.at.length||0;cnt("roofItems",rec.placed);if(g.baked&&roofFar(b)>Q.fine)roofQ.push({d,b,fine:1,tries:0,next:0});else yield* KR.near(d,b,g,levelOf);yield;}// 이음과 물 자국은 가까워지면
  else for(const [t,x,z,w,dd,h,yaw] of items){const s=roofSpot(g,x,z,w,dd,yaw,Math.max(w,dd)>8?2.5:4.5);if(!s){rec.skipped++;cnt("roofSkip");continue;}ROOF[t](bag,frame(s.x,s.y+.02,s.z,yaw),w,dd,Math.max(.4,h));rec.placed++;cnt("roofItems");yield;}
  addSolid(b.c[0],b.c[1],bag,b);cnt("roofs");}

/* ───────── 7) 구역 짓기 ───────── */
const share=()=>{P.broadFar.dirty=P.broad.dirty=P.pineFar.dirty=P.pine.dirty=P.hedge.dirty=P.hedgeLeaf.dirty=P.shrub.dirty=P.shrubLeaf.dirty=true;};
function* buildZone(z,J,my){const rnd=rng(strSeed(z.id));const t0=performance.now();
  for(const [L,near,ok] of [[J.seenTrees,1.6,treeSeen],[J.trees,2.6,(a,b)=>clear(a,b,TREE_OK)]])for(const [s,f] of Object.entries(L||{})){let x=0,q=0;const si=SP.indexOf(s);for(let i=0;i<f.length;i+=3){x+=f[i];q+=f[i+1];if(treeNear(x/10,q/10,near)){cnt("treeHave");continue;}const p=nudge(x/10,q/10,2.5,ok);if(!p){cnt("treeSkip");continue;}
    // Nudge uses a coarse lane mask. Neither end may occupy a median break.
    const seen=L===J.seenTrees,gap=seen&&(window.Survey?.open?.(x/10,q/10)||window.Survey?.open?.(p[0],p[1]));
    if(seen&&!gap)PRUNED.add(spotKey(p[0],p[1]));
    plantTree(si,p[0],p[1],f[i+2]/10,0,rnd,false,gap);if(i%45===0)yield;}}
  share();yield;
  for(const [sp,mix,h0,h1,g10,f] of J.groves||[]){const P0=poly(f),bb=box2(P0),A0=area(P0),gap=Math.max(3,g10/10)*(Q.keep<1?1/Math.sqrt(Q.keep):1),n=Math.min(40000,Math.ceil(A0/(gap*gap)*4.5));const sum=mix.reduce((a,b)=>a+b,0)||1;
    for(let i=0;i<n;i++){if(i%24===0){yield;if(my!==gen)return;}const x=bb[0]+rnd()*(bb[2]-bb[0]),q=bb[1]+rnd()*(bb[3]-bb[1]);if(!pip(x,q,P0)||treeNear(x,q,gap*.82,true)||!clear(x,q,TREE_OK)||window.Survey?.cut("tree",x,q))continue;
      let m=rnd()*sum,k=0;while(k<sp.length-1&&(m-=mix[k])>0)k++;const e=edge(x,q,P0,6)/6;plantTree(sp[k],x,q,(h0+(h1-h0)*rnd())/10*(.82+.18*e),rnd(),rnd,true);}
    share();}
  yield* hedges((J.hedges||[]).map(([si,h,w,f])=>({P:poly(f),si,hh:h/10,half:w/20+.1})),z.id,rnd);
  // Multiple species can share a bed. Track only border runs and rocks
  // for this zone, keeping the shrub rolls and later parking choices intact.
  const borders=new Map(),rocks=new Set();
  for(const [si,g10,h10,f,bounds] of J.shrubs||[]){const P0=poly(f),bb=box2(P0),gap=Math.max(.8,g10/10)*(LOW?1.2:1),h=h10?h10/10:[.6,.75,.95,.9][si];let row=0;
    // 좁은 분리대는 잎과 돌까지 들어갈 때만 심는다. 빈 배열은 자리가 없는 구간이다.
    const bed=bounds&&poly(bounds);
    const room=(a,b)=>pip(a,b,bed)?edge(a,b,bed):0;
    for(let q=bb[1];q<=bb[3];q+=gap*.87,row++){
      for(let x=bb[0]+(row%2)*gap/2;x<=bb[2];x+=gap){
        const X=x+(rnd()-.5)*gap*.45,Z=q+(rnd()-.5)*gap*.45;
        if(!pip(X,Z,P0)||!clear(X,Z,PLANT_OK))continue;
        // 뒤의 화단과 주차 배치도 같은 난수를 쓴다. 규격과 색을 뽑은 다음에 거른다.
        const s=gap*(1.12+rnd()*.35),yaw=rnd()*6.28,hh=h*(.8+rnd()*.4)+.08,d=s*(.9+rnd()*.2),color=rnd();
        const k=bed?Math.min(1,.84*room(X,Z)/Math.max(s,d)):1;
        if(bed&&s*k<.44)continue;
        plantBush(P.shrub,si,X,gy(X,Z)-.08,Z,yaw,s*k,bed?Math.min(hh,s*k):hh,d*k,0,color);cnt("shrubs");
      }
      yield;
    }
    if(KG&&(!bed||bed.length)){
      const ok=(a,b)=>clear(a,b,PLANT_OK);
      if(si!==2&&bb[2]-bb[0]+bb[3]-bb[1]>7)KN.edging(KG,P0,bed?(a,b)=>room(a,b)>.22&&ok(a,b):ok,bed?null:borders);
      cnt("stones",KN.stones(KG,P0,bed?(a,b)=>room(a,b)>1.05&&ok(a,b):ok,rocks));
    }
    share();
  }
  borders.clear();rocks.clear();
  const tint=c=>c==null||c<0?undefined:c;
  yield* walls((J.walls||[]).map(([t,h,f,c,top,on,stay])=>({P:poly(f),t:WT[t],h:h/10,half:.21,c:tint(c),top:TOP[top||0],on:""+(on||""),fence:on?{t:FT[on[0]],h:on[1]/10,c:tint(on[2])}:null,stay})),z.id);
  yield* fences((J.fences||[]).map(([t,h,f,c,base,stay])=>({P:poly(f),t:FT[t],fh:h/10,half:.06,c:tint(c),base:(base||0)/10,stay})),z.id);
  for(const s of J.stairs||[]){stair(s);yield;}
  for(const fam in J.kit||{})yield* parts(fam,J.kit[fam],z);for(const p of J.props||[]){prop(PT[p[0]],p[1]/10,p[2]/10,p[3]);yield;}
  if(my!==gen)return;
  for(const [d,[base,items,garden]] of Object.entries(J.roofs||{})){const b=G.BYDONG.get(d);if(!b||roofQ.some(q=>q.b===b))continue;roofQ.push({d,b,base:RB[base],items:items.map(i=>[RI[i[0]],i[1]/10,i[2]/10,i[3]/10,i[4]/10,i[5]/10,i[6]]),garden:garden.map(poly),tries:0,next:0});}
  if(KN)for(const [ti,f] of J.ground||[])if(ti===3||ti>4&&ti!==8)KN.block(poly(f));else if(ti===2||ti===4)KN.litter(poly(f));
  parkQ.push(...cars(J,rnd));yield;yield* ground(J.ground||[]);
  z.state="ready";z.ms=Math.round(performance.now()-t0);cnt("zones");}

/* ───────── 8) 주차 차 ───────── */
const parkQ=[],KIND={sedan:["g_sedan","g_large"],suv:["g_suv"],hatch:["g_hatch"],van:["g_van"],truck:["g_truck"],compact:["g_kei"]},STILL={bus:"coach",bigbus:"liner"};// 이름은 fleet-specs.js 의 세워 둔 차급. 버스는 서 있기만 하는 차(campus-cars.js)
function cars(J,rnd){const o=[],add=(x,z,yaw,k)=>{const c=Math.floor(x/160)+","+Math.floor(z/160);let g=o.find(q=>q.c===c);if(!g)o.push(g={c,x:0,z:0,l:[]});g.l.push([x,z,yaw,k]);g.x+=x;g.z+=z;};
  for(const [x,z,y,k] of J.cars||[])add(x/10,z/10,y,CK[k]);
  for(const [ax,az,bx,bz,y,n,f] of J.carRows||[])for(let i=0;i<n;i++){if(rnd()*100>f*Q.carFill)continue;const t=n>1?i/(n-1):.5;add((ax+(bx-ax)*t)/10+(rnd()-.5)*.15,(az+(bz-az)*t)/10+(rnd()-.5)*.25,y+(rnd()<.18?180:0)+(rnd()-.5)*3,["sedan","suv","sedan","suv","compact"][Math.floor(rnd()*5)]);}
  for(const g of o){g.x/=g.l.length;g.z/=g.l.length;}return o;}
// 뒤 차축 거리, 앞 차축 거리, 바퀴 간격의 절반(m). 같은 차급의 두 모양은 중간값을 쓴다.
// 부품을 아직 받지 않은 화면도 처음부터 같은 기울기로 보이게 한다.
const AXLES={
  g_sedan:[1.265,1.445,.77],g_large:[1.335,1.54,.776],g_suv:[1.34,1.4,.775],
  g_hatch:[1.28,1.34,.71],g_kei:[1.30,1.1,.68],g_van:[1.465,1.625,.83],
  g_truck:[1.21,1.43,.71],coach:[1.655,2.43,.887],liner:[2.8,2.9,1.045]
};
function parkedPose(x,z,still,yaw,model){
  const [back,front,w]=AXLES[model]||AXLES.g_sedan;
  const ry=Math.PI-yaw*Math.PI/180,dx=Math.sin(ry),dz=Math.cos(ry),h=R.vehH||sy;
  // 포장 밖은 지면에 맞추고 길 가장자리의 한 칸 오차는 두 면의 중간을 쓴다.
  const blend=!R.vehH||!R.groundHeight||R.blocked(x,z,0)||R.isParkingApron?.(x,z)?0:R.blocked(x,z,1.5) ? .5 : 1;
  function at(u,d){
    const a=x+dx*d+dz*u,b=z+dz*d-dx*u,y=h(a,b);
    if(!blend||R.isSidewalk(a,b))return y;
    const diff=y-R.groundHeight(a,b);
    return diff>0&&diff<=.065?y-blend*diff:y;
  }
  const br=at(w,-back),bl=at(-w,-back),fr=at(w,front),fl=at(-w,front);
  const rear=(br+bl)/2,nose=(fr+fl)/2,span=front+back;
  return {x,z,still,ry,y:(rear*front+nose*back)/span+.02,
    rx:-Math.atan2(nose-rear,span),rz:Math.atan2(br-bl+fr-fl,4*w)};
}
function park(g){if(!window.CampusCars||!window.FleetSpawn)return;const out=[],alt=strSeed(g.c)%2;let n=alt;
  for(let [x,z,yaw,k] of g.l){const ra=R.roadAt(x,z),bay=!!R.bayAt?.(x,z),kerb=ra&&ra.dist>=ra.half-1.6;// 큰길이라도 턱에 붙은 주차 칸이면 세운다
    if(!bay&&(R.isRoad(x,z,true)&&!kerb||R.isSidewalk(x,z))||R.isCrosswalk(x,z)||G.buildingAt(x,z,0)||bldDist(x,z,1.1)<1.1)continue;if(ra&&!kerb&&!bay){cnt("carSkip");continue;}
    const pw=PH.get(key(x,z));if(pw&&pw.some(q=>within(x,z,q.a,q.b,q.w+.6))){cnt("carSkip");continue;}
    if(out.some(c=>Math.abs(c.x-x)<2.1&&Math.abs(c.z-z)<2.1&&Math.hypot(c.x-x,c.z-z)<2.1)||!CampusCars.parked(x,z,2.3).next().done||treeNear(x,z,1.2)){cnt("carSkip");continue;}
    // 모델은 자리 해시로 정해진다(모두에게 같게). 축마다 40cm 안에서 자리를 옮겨 원하는 차급이 나오게 하고, 한 칸에 모델 넷만 쓴다
    const still=STILL[k],l=KIND[k]||KIND.sedan,want=still?[]:k==="sedan"?[l[++n%2]]:[l[alt]||l[0]];
    // 55동 번호석 앞과 310동 동쪽 통로는 비운다. 다음 차의 좌표와 차종을 지키도록 추첨과 순번은 그대로 둔다.
    if((x===186&&z===-41)||(x>22.65&&x<30&&z>=1440.4&&z<=1471.7)){cnt("carSkip");continue;}
    let bx=x,bz=z,ok=false;for(let i=0;i<81&&!ok&&!still;i++){const a=x+((i%9)-4)*.1,b=z+(Math.floor(i/9)-4)*.1;if(want.includes(FleetSpawn.parkedModel(a,b))){bx=a;bz=b;ok=true;}}
    out.push(parkedPose(bx,bz,still,yaw,still||(ok?want[0]:FleetSpawn.parkedModel(bx,bz))));}
  // 다음 구역을 열 때도 이미 가까이에 있는 차가 그 뒤에서 기다리지 않게 한다.
  if(out.length){
    const {x,z}=g,loading=window.document?.getElementById?.("loading");
    // 묶음 중심은 멀 수 있어 바로 옆 차 한 대만 추적한다.
    const close=c=>G.P&&(c.x-G.P.x)**2+(c.z-G.P.z)**2<=6.5**2;
    const beside=out.find(c=>!c.still&&close(c));
    CampusCars.place(root,out,!LOW,Q.cars,()=>{
      if(loading&&!loading.hidden)return Q.load;
      if(beside&&close(beside)&&!G.P.inside&&!G.P.riding&&!window.FieldLink?.view?.eye)return 0;
      const [a,b]=near();
      return Math.hypot(a-x,b-z);
    });
    cnt("cars",out.length);
  }
}

/* ───────── 9) 진행: 가까운 구역 읽기, 둘레 채우기, 옥상, 계절, 부서진 건물 ───────── */
let lx=1e9,lz=1e9,ls="",lf=0,busy=false,roofBusy=false,timer=0;
const away=(z,x,y)=>Math.hypot(Math.max(z.bb[0]-x,0,x-z.bb[2]),Math.max(z.bb[1]-y,0,y-z.bb[3]));
function near(){const p=G.camera.position,v=window.FieldLink?.view?.eye;return v?[v[0],v[2]]:[p.x,p.z];}
function tick(){try{if(document.hidden||gen!==readyGen)return;const [x,z]=near(),now=performance.now(),my=gen;
  if(!busy){let b=null,bd=Q.load;for(const q of API.zones)if(q.state==="wait"){const d=away(q,x,z);if(d<bd){bd=d;b=q;}}
    if(b){busy=true;b.state="load";fetch("dressing/"+b.f+V).then(r=>{if(my!==gen)return;if(!r.ok)throw r.status;return r.json();}).then(J=>{if(my!==gen)return;const s=buildZone(b,J,my);run("DRESS-"+b.id,(function*(){try{yield* s;}catch(e){b.state="error";b.err=String(e&&e.stack||e);ST.error=b.err;console.warn("[dress]",b.id,e);}busy=false;})(),()=>away(b,...near()));}).catch(e=>{if(my!==gen)return;b.state="error";b.err=String(e);busy=false;});}
  }
  if(!roofQ.kr&&window.KitRoof?.ready){roofQ.kr=1;for(const [d,b] of KitRoof.list())if(!roofQ.some(q=>q.b===b))roofQ.push({d,b,base:null,items:[],garden:[],tries:0,next:0});}// 옥상 자리표에 있는 동은 구역 자료를 기다리지 않는다
  if(!roofBusy&&(!window.IdleMods||!IdleMods.ready||idleDone)&&(!window.KitRoof||KitRoof.ready)){let j=null,bd=Q.roof;for(const q of roofQ){if(q.done||q.next>now||q.b.collapsed)continue;const d=roofFar(q.b);if(d<bd&&!(q.fine&&d>Q.fine)){bd=d;j=q;}}
    if(j){roofBusy=true;const s=buildRoof(j);run("DRESS-roof-"+j.d,(function*(){try{yield* s;}catch(e){j.done=true;ST.error=String(e&&e.stack||e);console.warn("[dress] roof",j.d,e);}roofBusy=false;setTimeout(tick,50);})(),()=>Math.max(0,Math.hypot(j.b.c[0]-near()[0],j.b.c[1]-near()[1])));}}
  // 차 모듈이 아직이면 줄에 남겨 두고 다음 번에 놓는다(예전에는 줄에서 빼고 버렸다)
  if(window.CampusCars&&window.FleetSpawn&&window.FleetModels)for(let i=parkQ.length-1;i>=0;i--)if(Math.hypot(parkQ[i].x-x,parkQ[i].z-z)<Q.cars-20)park(parkQ.splice(i,1)[0]);
  for(const s of solid.values()){for(const c of s.chunks)if(c.b){const g=!!(c.b.collapsed||c.b.ch);if(g!==c.gone){c.gone=g;s.dirty=1;}}if(s.dirty&&now-s.dirty>(API.ready?900:0)||s.dirty===1)mergeSolid(s);}
  for(const s of decals.values())if(s.dirty&&now-s.dirty>900)mergeGround(s);
  const sea=season(),moved=Math.hypot(x-lx,z-lz)>9,dirty=Object.values(P).some(p=>p.dirty)&&now-lf>700;
  if(moved||sea!==ls||dirty){lx=x;lz=z;ls=sea;lf=now;for(const p of Object.values(P))p.fill(x,z,sea);
    for(const [k,n] of [["broad","broad"],["pine","pine"]]){const t=G.campusTrees&&G.campusTrees[k];if(t?.customDepthMaterial&&P[n].mesh)P[n].mesh.customDepthMaterial=t.customDepthMaterial;}}
  U.uSnow.value=window.GfxPlus?.snow?+GfxPlus.snow()||0:0;
  ST.shown=Object.fromEntries(Object.entries(P).map(([k,p])=>[k,p.shown||0]));ST.loaded=API.zones.filter(q=>q.state==="ready").length;ST.roofLeft=roofQ.filter(q=>!q.done).length;
}catch(e){ST.error=String(e&&e.stack||e);if((ST.errors=(ST.errors||0)+1)<4)console.warn("[dress]",e);}}
let idleDone=false;
function reset(){gen++;for(const b of KP.splice(0))b.remove();KG?.remove();KG=null;SPOT.clear();PRUNED.clear();for(const p of Object.values(P))p.dispose();for(const s of solid.values()){s.vis?.remove();s.mesh?.removeFromParent();s.mesh?.geometry.dispose();}solid.clear();for(const d of decals.values()){d.v?.remove();d.m?.removeFromParent();d.m?.geometry.dispose();}decals.clear();roofQ.length=roofQ.kr=0;parkQ.length=0;PIN.clear();API.short.length=0;roofs.clear();busy=roofBusy=false;for(const k of Object.keys(ST))delete ST[k];lx=lz=1e9;}
// 자료를 다시 읽어 처음부터 짓는다(차는 CampusCars 에 이미 등록되어 그대로 둔다)
// 가까운 구역을 여는 배치 자료를 먼 장식보다 먼저 준비한다. 입장 대기 범위는 그대로 둔다.
API.rebuild=async function(){const again=!!readyGen;reset();const my=gen;
  await new Promise(ok=>run("DRESS-masks",masks(),window.BuildQueue?.off?undefined:()=>Q.load,ok));if(my!==gen)return;pools();
  const A=await (await fetch("dressing/index.json"+V)).json();if(my!==gen)return;
  // 위치표를 준비하거나 구역 목록을 받는 중에 도착한 관목도 첫 배치에 쓴다.
  KG=KN?.group("dressing")||null;
  API.zones=A.zones.map(z=>Object.assign({state:"wait"},z));ST.again=again;readyGen=my;if(!timer)timer=setInterval(tick,400);tick();API.ready=true;};
async function start(){G=window.__g;R=window.Roads;root=new T.Group();root.name="dressing";root.userData.__pfDone=1;root.userData.bedsDone=1;root.matrixAutoUpdate=false;G.scene.add(root);API.root=root;
  if(!G.renderer.capabilities.isWebGL2){API.off=true;API.ready=true;return;}
  window.IdleMods?.ready?IdleMods.ready(()=>{setTimeout(()=>{idleDone=true;},1500);}):idleDone=true;
  await materials();
  // 잎 부품을 20초까지 기다린다. 느린 망에서 더 늦게 오면 옛 모양으로 먼저 심고, 받은 뒤 바꿔 심는다
  const N=window.KitNature;if(N&&!N.off)await Promise.race([N.loaded.then(v=>{if(!v||KN)return;KN=N;if(API.ready)API.rebuild();}),new Promise(ok=>setTimeout(ok,20000))]);
  await API.rebuild();}
(function wait(n){const g=window.__g,r=window.Roads;if(g&&g.scene&&g.campusTrees&&g.renderer&&window.WoodlandTrees&&r&&(r.ready||r.off)){if(r.off||!r.blocked||!r.isRoad){API.off=true;API.ready=true;return;}start().catch(e=>{API.error=String(e&&e.stack||e);API.ready=true;console.warn("[dress]",e);});}else if(n<600)setTimeout(()=>wait(n+1),300);})(0);
})();
