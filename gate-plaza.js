/* gate-plaza.js — 정문 광장 다시 짓기 (2026-11-29, 정문 광장 스레드)
   기준: 사용자가 준 항공 사진(정문 북쪽 위에서 캠퍼스와 관악산 쪽, 즉 남쪽을 내려다본 모습). 사진은 참고만 하고 텍스처로 잘라 쓰지 않는다.
   - 정문 조형물(ㄱ, ㅅ, ㄷ): 리벳 강판 질감의 ㅅ자 삼각 프레임 두 다리 + 서쪽(진입로 쪽) 다리 뒤 높은 기둥(위 ㄱ자 머리, 중간 서쪽으로 나온 가로 막대 둘 = ㄷ),
     다리 발치 원통 볼라드. 위치, 방향은 OSM way/419542255(man_made=portal) 가운데 (-230.2,-484.6), 긴 축 18m, 0.116rad.
     다리 바깥 폭 18m(OSM 바닥 길이), 기둥 17m. 꼭짓점 약 10.2m와 보 너비는 정면 사진 비례로 추정.
   - 바닥: 밝은 흰색, 연회색 판석. 교표에서 바깥으로 흩날리는 회색 월계수 잎 인레이, ㅅ 다리 사이 교표 인레이(사용자가 준 공식 교표, tex/snu-emblem.png),
     그 뒤 짙은 삼각 연못(반사 수면, 잔물결, 석재 테두리). 아치 안쪽 삼각면에는 짙은 파란 판.
     교표는 사용자(저장소 주인, 교수)가 준 공식 교표 원본을 알파 마스크로 바꿔 씀(tex/snu-emblem.png, 사용 허락 2026-11-29).
   - 가장자리: 동쪽의 비스듬히 끝나는 벽(광장 쪽에 SEOUL NATIONAL UNIVERSITY 양각), 벽 안쪽 잔디 띠와 어린 가로수, 짙은 회색 T자 가로등 두 줄, 양 끝 볼라드 줄.
   - 진입로(OSM 390, 4차로): 광장 쪽 두 차로에 파랑, 분홍 유도선과 노면 글자 '신림역 관악구청'(나가는 차 기준으로 바로 읽힘),
     건너편(서쪽) 인도에 주황 콘과 짙은 회색 T자 가로등 셋(2026-08 로드뷰에서 잰 자리). 초록 안전 조형물과 들꽃 화단은 dressing/src/z01.json.
   - 지형: campus.json 고도를 광장 자리만 한 단으로 고른다(sports-pad.js 와 같은 방식, 본문 start() 전에. 늦으면 지형은 그대로).
     도로 고르기가 켜져 있으면 roads.js 평평한 바닥(RoadSmoothPads)이 광장 다각형 안을 둘레 도로 높이로 한 평면으로 만들고 덱이 그 위에 놓인다.
   - 정리: assets.js 정문 모델 숨김, landmarks.js 정문 광장 묶음(깔개, 화단 상자, 벤치, 가로등, 나무, 안내판) 떼어 냄,
     flowerbeds.js 에 넘긴 광장 화단 상자 꽃 빼기, 광장 안 다른 모듈의 작은 고정 소품(real-details 차선규제봉, 바리케이드, 안내도 등) 숨김,
     roads.js 인도 면 중 광장 안쪽 조각 숨김. 정문(1A) 셔틀 정류장 둘레는 남김. 다른 파일은 고치지 않는다.
   - 그리기 호출: 바닥, 인레이와 노면 표시, 교표, 연못 수면, 강판, 소품(정점색), 유리 = 7. 카메라가 멀면 숨김.
   ?gplaza=0 끄기. API: window.GatePlaza = {ready, stats, hidden, root, level} */
(function(){
"use strict";
const QS=new URLSearchParams(location.search);
const API=window.GatePlaza={ready:false,off:QS.get("gplaza")==="0",stats:{},hidden:[]};
if(API.off)return;
let finishBuild;
API.completion=new Promise(resolve=>{finishBuild=resolve;});

// OSM highway=pedestrian 796 (정문 광장 보행 면) = landmarks.js GP
const GP=[[-247.5,-510.6],[-247.4,-506.7],[-245.5,-484.5],[-244.7,-476.7],[-223.6,-428.8],[-221.0,-424.5],[-218.2,-419.6],[-213.8,-415.4],[-205.2,-410.7],[-205.6,-414.7],[-206.1,-419.2],[-213.4,-494.3],[-213.2,-505.9],[-212.7,-509.9],[-212.2,-514.1],[-216.8,-514.6],[-218.3,-520.0],[-218.8,-526.8],[-237.9,-521.9],[-242.7,-520.1],[-245.3,-517.4],[-247.0,-514.3]];
// The plaza-side curb in the 2022 aerial photograph is an uninterrupted granite strip.
const curbEdge=GP.slice(0,8),curbApron=[...curbEdge.map(([x,z])=>[x-4,z]),...curbEdge.map(([x,z])=>[x+4,z]).reverse()];
API.onCurbApron=(x,z)=>z>=-511&&z<=-415&&x>=-253&&x<=-208&&pip(x,z,curbApron);
const GATE=[-230.2,-484.6],DIR=Math.atan2(2.1,18.0);
const EX=Math.cos(DIR),EZ=-Math.sin(DIR);// 조형물 +X(동쪽)
const NX=Math.sin(DIR),NZ=Math.cos(DIR);// 조형물 +Z(남쪽, 캠퍼스)
const toW=(lx,lz)=>[GATE[0]+lx*EX+lz*NX,GATE[1]+lx*EZ+lz*NZ];
const STOP1A=[-217.3,-430.2],KEEP_R=7;// 정문(1A) 셔틀 정류장: 놀이에 쓰이므로 둘레 소품은 남김
const LIFT=0.1;
// 도로 고르기(roads.js 2b)에 광장 바닥을 맡긴다: 정문 조형물·연못 구간(z<=-462)은 평탄하게, 남쪽 셔틀 정류장 구간(z>-462)은 오르막 진입로 경사에 맞춰 자연스럽게 이어 뭉개짐을 없앤다.
const gatePadLevel=(x,z,base)=>{
  if(z<=-462)return base;
  const dz=Math.min(54,z+462);
  // Smooth quadratic ease-in over first 14m (-462..-448), then steady ~4.3% uphill grade matching adjacent road
  const ramp=dz<14?(dz*dz)/(2*14):dz-7;
  return base+ramp*0.045;
};
(window.RoadSmoothPads=window.RoadSmoothPads||[]).push({name:"gate-plaza",poly:GP,edge:9,raise:0.05,levelFn:gatePadLevel});
let BB=[1e9,1e9,-1e9,-1e9];for(const p of GP){BB[0]=Math.min(BB[0],p[0]);BB[1]=Math.min(BB[1],p[1]);BB[2]=Math.max(BB[2],p[0]);BB[3]=Math.max(BB[3],p[1]);}
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
function edgeDist(x,z,P){let m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l));m=Math.min(m,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));}return m;}
// 소품이 남는 셔틀 승강장도 같은 판석이다. 랜드마크 모듈을 끈 경우에도 쓸 수 있다.
// The tree on the east side of the gate sits inside circular bands of
// stone. Estimate its position from the aerial, the wall end and way 761.
const HX=-199.35,HZ=-514.1,HR=8.2,SECTORS=56;
const parkEdge=z=>-212.7-(z+509.9)*.125;
const inParkCourt=(x,z,r=0)=>x>=-213.55-r&&x<=HX+HR+r&&z>=HZ-HR-r&&z<=HZ+HR+r&&
  (x<=HX&&z>=HZ-r&&x>=parkEdge(z)-r||(x-HX)**2+(z-HZ)**2<=(HR+r)**2);
// Only the outer band needs the exact edge of the polygon. Avoid the
// cost of trigonometry for points away from its rim.
const sector=2*Math.PI/SECTORS,apothem=Math.cos(sector*.5);
function outerBand(dx,dz){
  const a=(Math.floor(Math.atan2(dz,dx)/sector)+.5)*sector;
  return (dx*Math.cos(a)+dz*Math.sin(a))/apothem;
}
API.onPaving=(x,z,r=0)=>inParkCourt(x,z,r)||x>=BB[0]-r&&x<=BB[2]+r&&z>=BB[1]-r&&z<=BB[3]+r&&(pip(x,z,GP)||(r>0&&edgeDist(x,z,GP)<r));
const inDeck=(x,z,inset=0.2)=>x>=BB[0]&&x<=BB[2]&&z>=BB[1]&&z<=BB[3]&&pip(x,z,GP)&&edgeDist(x,z,GP)>=inset&&Math.hypot(x-STOP1A[0],z-STOP1A[1])>KEEP_R;

/* ───────── 1) 지형: 광장 자리를 한 단으로 (본문 start() 전에만) ───────── */
function flatten(DD){if(!DD||!DD.hm||!DD.bounds||DD.__gpFlat)return false;DD.__gpFlat=1;
  const [X0,Z0,X1,Z1]=DD.bounds,GN=DD.hm.n,HV=DD.hm.v,CW=(X1-X0)/(GN-1),CH=(Z1-Z0)/(GN-1);
  const c0=Math.ceil((-256-X0)/CW),c1=Math.floor((-204-X0)/CW),r0=Math.ceil((-530-Z0)/CH),r1=Math.floor((-452-Z0)/CH);// 정문 조형물·연못 평탄 구간만 고른다(남쪽 오르막은 roads.js 경사 패드가 자연스럽게 연결)
  if(c0<1||r0<1||c1>GN-2||r1>GN-2||c1<c0||r1<r0)return false;
  let s=0,n=0;for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){s+=HV[r*GN+c];n++;}const level=Math.round(s/n*10)/10;let maxCh=0;
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const i=r*GN+c;maxCh=Math.max(maxCh,Math.abs(HV[i]-level));HV[i]=level;}
  for(let r=r0-1;r<=r1+1;r++)for(let c=c0-1;c<=c1+1;c++){if(r>=r0&&r<=r1&&c>=c0&&c<=c1)continue;const i=r*GN+c;HV[i]=Math.round((HV[i]+(level-HV[i])*0.45)*10)/10;}
  API.stats.flat={level,vertices:n,maxChange:Math.round(maxCh*10)/10};return true;}
function tryFlat(){try{if(window.__g)return;// 이미 지형이 지어졌으면 늦음
  // index.html 의 최상위 let D (전역 어휘 환경)를 읽는다
  const DD=(typeof D!=="undefined")?D:null;if(DD&&flatten(DD))console.log("[GATE-PLAZA] flat",JSON.stringify(API.stats.flat));}catch(e){}}
if(window.fetch){const of=window.fetch;window.fetch=function(u){try{const s=typeof u==="string"?u:(u&&u.url)||"";if(/photos\.json|courses\.json/.test(s))tryFlat();}catch(e){}return of.apply(this,arguments);};}
tryFlat();

/* landmarks.js 가 정문 광장 화단 상자를 flowerbeds.js 에 넘기는 줄에서 광장 안 것을 뺀다 */
function dropBedQ(){const Q=window.__flowerBedQ;if(!Q||!Q.length)return 0;let n=0;for(let i=Q.length-1;i>=0;i--){const b=Q[i];if(b&&pip(b.x,b.z,GP)){Q.splice(i,1);n++;}}API.stats.bedQ=(API.stats.bedQ||0)+n;return n;}
addEventListener("landmarks:ready",dropBedQ);

/* ───────── 2) 만들기 ───────── */
const t0=performance.now();
function boot(){const G=window.__g,T=window.THREE,el=performance.now()-t0;
  if(!G||!G.scene||!G.camera||!T)return setTimeout(boot,120);
  if(window.Roads ? !Roads.ready&&!Roads.off&&!Roads.error : el<40000)return setTimeout(boot,120);
  if(!(window.Landmarks&&(Landmarks.ready||Landmarks.off))&&el<45000)return setTimeout(boot,120);
  const run=()=>{
    try{build(G,T);finishBuild(true);}
    catch(e){console.warn("[GATE-PLAZA]",e);API.error=String(e&&e.stack||e);API.ready=true;
      if(API.root)API.root.visible=false;finishBuild(false);}
  };
  if(window.BuildQueue)BuildQueue.add("GATE-PLAZA",run,{x:-230,z:-485});else run();}
setTimeout(boot,80);

function build(G,T){
const tb=performance.now(),scene=G.scene,R=(window.Roads&&Roads.ready&&!Roads.off&&!Roads.error)?Roads:null;
const gH=(R&&R.groundHeight)?R.groundHeight:G.hAt;
const roadY=(x,z)=>R&&R.surfaceH?R.surfaceH(x,z):gH(x,z)+0.05;
const deckY=(x,z)=>gH(x,z)+LIFT;
const Y0=deckY(GATE[0],GATE[1]);API.level=Y0;
dropBedQ();

/* ── 텍스처: 판석, 리벳 강판, 인레이 아틀라스 (판석과 강판은 근거리에서 상세 재질로 교체) ── */
const cv=(w,h)=>{const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h;return [c,c.getContext("2d")];};
let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return (sd-1)/2147483646;};
const srgb=t=>{t.colorSpace=T.SRGBColorSpace||t.colorSpace;t.anisotropy=8;return t;};
// 판석 512px = 4m: 0.5×1.0m 엇갈림 쌓기, 아주 밝은 회백색 차이, 줄눈
const PAVE=(()=>{const [c,g]=cv(512,512);g.fillStyle="#aaa69e";g.fillRect(0,0,512,512);// 판석 사이 줄눈
  for(let r=0;r<8;r++){const off=(r%2)*64;for(let k=-1;k<5;k++){const x=k*128+off,y=r*64;const v=198+Math.floor(rnd()*16),w=v-2-Math.floor(rnd()*3);
    g.fillStyle=`rgb(${v},${v-1},${w})`;g.fillRect(x+1,y+1,126,62);
    for(let i=0;i<40;i++){const a=rnd()*0.05;g.fillStyle=`rgba(120,115,105,${a})`;g.fillRect(x+1+rnd()*124,y+1+rnd()*60,2,2);}}}
  g.fillStyle="rgba(150,146,138,0.35)";g.fillRect(0,0,512,2);// 4m마다 가로 줄
  const t=srgb(new T.CanvasTexture(c));t.wrapS=t.wrapT=T.RepeatWrapping;return t;})();
// 리벳 강판 256px = 2m
const RIVET=(()=>{const [c,g]=cv(256,256);const gr=g.createLinearGradient(0,0,256,256);gr.addColorStop(0,"#d4d8dc");gr.addColorStop(1,"#c3c8cd");g.fillStyle=gr;g.fillRect(0,0,256,256);
  for(let i=0;i<500;i++){g.fillStyle=`rgba(${rnd()<0.5?255:90},${rnd()<0.5?255:95},${rnd()<0.5?255:100},0.05)`;g.fillRect(rnd()*256,rnd()*256,3,1);}
  g.fillStyle="#8b9197";g.fillRect(0,0,256,3);g.fillRect(0,0,3,256);g.fillRect(126,0,2,256);
  g.fillStyle="rgba(255,255,255,0.5)";g.fillRect(0,3,256,1);g.fillRect(3,0,1,256);
  for(const [ax,ay,dx,dy] of [[14,10,16,0],[10,14,0,16],[138,14,0,16]])for(let k=0;k<15;k++){const x=ax+dx*k,y=ay+dy*k;if(x>250||y>250)continue;
    g.fillStyle="rgba(60,64,70,0.55)";g.beginPath();g.arc(x+1,y+1,2.6,0,6.3);g.fill();g.fillStyle="#e3e6e9";g.beginPath();g.arc(x,y,2.4,0,6.3);g.fill();}
  const t=srgb(new T.CanvasTexture(c));t.wrapS=t.wrapT=T.RepeatWrapping;return t;})();
// 벽과 노면 글자, 바닥 잎, 접지 무늬가 공유하는 그림의 기준 좌표. 교표는 별도.
const AS=2048;
const wallTile=p=>[1056+482*(p%2),32+454*(p>>1),456,416];
const contactPads=[[1056,1120,128,128],[1312,1120,128,128]];
const ATL=(()=>{
  // perf.js caps this atlas at 512 on mobile. Paint at the final size so
  // the original 16 MiB canvas and a reduced copy never coexist.
  const scale=T.__mobGuarded ? .25 : 1;
  const [c,g]=cv(AS*scale,AS*scale);
  g.save();g.scale(scale,scale);
  /* 교표는 사용자가 준 공식 교표 원본(tex/snu-emblem.png, 알파 마스크)을 따로 씀 */
  // North end. Cast concrete and the raised white lettering share the
  // unused upper right of the existing atlas with the road markings.
  g.save();
  let castSeed=137;
  const pour=()=>((castSeed=Math.imul(castSeed,1664525)+1013904223>>>0)/4294967296);
  for(let p=0;p<4;p++){
    const [x0,y0,w,h]=wallTile(p);
    g.save();g.translate(x0,y0);
    const tone=[195,192,198,202][p],tile=g.createImageData((w+8)*scale,(h+8)*scale),a=tile.data;
    for(let i=0;i<a.length;i+=4){
      const noise=pour(),k=tone+(noise-.5)*28-(noise<.012?25:0);
      a[i]=k+6;a[i+1]=k;a[i+2]=k-11;a[i+3]=255;
    }
    // putImageData ignores the current transform, unlike the joint details.
    g.putImageData(tile,Math.round((x0-4)*scale),Math.round((y0-4)*scale));
    for(let i=0;i<108;i++){
      const x=pour()*w,y=pour()*h,r=.5+pour()*1.7;
      g.fillStyle="rgba(43,37,30,.25)";g.beginPath();g.ellipse(x,y,r*.68,r,0,0,Math.PI*2);g.fill();
      g.fillStyle="rgba(255,250,242,.39)";g.fillRect(x-.3,y+r,1,1);
    }
    for(const x of [97,359])for(const y of [98,318]){
      g.fillStyle="#988e83";g.beginPath();g.arc(x,y,4.7,0,Math.PI*2);g.fill();
      g.fillStyle="#706458";g.beginPath();g.arc(x,y-.6,2.95,0,Math.PI*2);g.fill();
      g.fillStyle="#e2dbcf";g.fillRect(x-2,y+4,5,1.8);
    }
    g.fillStyle="rgba(75,64,54,.49)";g.fillRect(0,0,w,2.8);g.fillRect(0,0,2.4,h);
    g.fillStyle="rgba(255,255,249,.62)";g.fillRect(0,3,w,1.7);g.fillRect(2.4,0,1.6,h);
    g.restore();
  }
  g.font="600 83px 'Noto Serif','Times New Roman',serif";g.textAlign="center";g.textBaseline="middle";
  const wt="S E O U L   N A T I O N A L   U N I V E R S I T Y";
  g.fillStyle="#574e42";g.fillText(wt,1028,1494,1996);
  g.fillStyle="#998e7c";g.fillText(wt,1026,1490,1996);
  g.fillStyle="#fffefa";g.fillText(wt,1024,1487,1996);
  g.restore();
  /* 잎: 월계수 잎 한 장(왼쪽 잎자루, 오른쪽 뾰족한 끝), 바닥 인레이 회색 */
  g.save();g.fillStyle="#82858a";g.beginPath();g.moveTo(30,1664);g.lineTo(70,1664);
  g.bezierCurveTo(150,1572,360,1574,492,1664);g.bezierCurveTo(360,1754,150,1756,70,1664);g.closePath();g.fill();
  g.fillRect(14,1659,60,10);
  g.globalCompositeOperation="destination-out";g.lineWidth=7;g.lineCap="round";g.beginPath();g.moveTo(86,1664);g.quadraticCurveTo(280,1656,440,1664);g.stroke();
  g.lineWidth=4;for(let k=0;k<5;k++){const x=130+k*62;g.beginPath();g.moveTo(x,1662);g.lineTo(x+34,1626+k*2);g.stroke();g.beginPath();g.moveTo(x,1666);g.lineTo(x+34,1702-k*2);g.stroke();}
  g.restore();
  // Soft contacts go in the existing decal atlas. A square pad and a circular
  // footprint share the same draw as the laurels, even without realtime shadows.
  for(const [j,[x,y,extent]] of contactPads.entries()){
    const size=extent*scale,im=g.createImageData(size,size),a=im.data;
    const offset=j?0:.49;
    for(let v=0;v<size;v++)for(let u=0;u<size;u++){
      const dx=Math.max(0,Math.abs((u+.5)/size-.5)/.48-offset);
      const dy=Math.max(0,Math.abs((v+.5)/size-.5)/.48-offset);
      const r=Math.sqrt(dx*dx+dy*dy);
      const k=Math.min(1,Math.max(0,j?(r-.19)/.8:(r-.08)/.41));
      const i=(u+v*size)*4;
      a[i]=29;a[i+1]=31;a[i+2]=38;a[i+3]=Math.round(153*(1-k)*(1-k));
    }
    g.putImageData(im,x*scale,y*scale);
  }
  /* 단색 칸 */
  ["#8f9296","#f3f3ee","#f0b400","#329cc4","#c88795","#3e4246","#5d6064"].forEach((col,k)=>{g.fillStyle=col;g.fillRect(512+k*64,1536,64,64);});
  /* 노면 글자 */
  g.save();g.fillStyle="#f2f2ec";g.textAlign="center";g.textBaseline="middle";g.font="800 200px 'Noto Sans KR','Malgun Gothic',sans-serif";
  g.fillText("신림역",1536,1664,940);g.fillText("관악구청",1536,1920,980);
  g.fillText("신림동",512,176,940);g.fillText("서울대",512,432,940);g.fillText("입구역",512,688,940);g.restore();
  g.restore(); // A late leaf image uses pixel coordinates.
  const t=srgb(new T.CanvasTexture(c));try{t.anisotropy=Math.max(8,G.renderer.capabilities.getMaxAnisotropy());}catch(e){t.anisotropy=8;}return t;})();
// 잎 모양: Higgsfield 로 만든 월계수 잎 마스크(tex/gate-leaf.png, 위쪽이 잎끝)를 받아 아틀라스 잎 칸(잎끝이 오른쪽)에 돌려 그리고 인레이 회색으로 칠함. 받기 전엔 위 캔버스 잎
{const img=new Image();img.onload=()=>{try{const c=ATL.image,g=c.getContext("2d");const scale=c.width/AS,[tc,tg]=cv(512*scale,256*scale);tg.save();tg.scale(scale,scale);tg.translate(256,128);tg.rotate(Math.PI/2);
    tg.drawImage(img,-128*0.98,-256*0.98,256*0.98,512*0.98);tg.restore();// 세로 256 → 가로 512(2배)
    tg.globalCompositeOperation="source-in";tg.fillStyle="#82858a";tg.fillRect(0,0,tc.width,tc.height);
    g.clearRect(0,1536*scale,512*scale,256*scale);g.drawImage(tc,0,1536*scale,512*scale,256*scale);ATL.needsUpdate=true;API.stats.leafTex="tex/gate-leaf.png";}catch(e){}};img.src="tex/gate-leaf.png";}
const SW=k=>[(512+k*64+32)/AS,1-(1536+32)/AS];// 단색 칸 가운데 uv
const RECT={mark:[0,0,2048,1440],wall:[0,1440,2048,96],leaf:[0,1536,512,256],t1:[1216,1536,640,256],t2:[1116,1792,840,256],sillim:[192,49,640,256],snu:[192,305,640,256],station:[192,561,640,256]};
const ruv=(r,s,t)=>[(r[0]+s*r[2])/AS,1-(r[1]+(1-t)*r[3])/AS];// s 오른쪽, t 위쪽(0~1)

/* ── 재질 5개 ── */
const mDeck=new T.MeshStandardMaterial({map:PAVE,color:0xeeece7,roughness:0.79,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
// The repeated scan contains five slabs across, with the first joint at 0.098.
// Vary the tone per cut stone, not per pixel. Fade the narrow bevel before
// it becomes subpixel in distant views. The shared granite sampler is unchanged.
mDeck.onBeforeCompile=sh=>{
  if(mDeck.map===PAVE)return; // Fallback staggered blocks have different seams.
  sh.fragmentShader=sh.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
    vec2 stone = vMapUv*5.0-vec2(0.488,0.0);
    vec2 q=fract(floor(stone)*vec2(0.1031,0.11369));
    q+=dot(q,q.yx+19.19);
    float grade=fract(q.x*q.y)-0.5;
    float nearStone=1.0-smoothstep(22.0,76.0,vViewPosition.z);
    diffuseColor.rgb*=1.0+vec3(.136,.104,.069)*grade*nearStone;
    vec2 delta=fract(stone+0.5)-0.5;
    float joint=(abs(delta.x)<abs(delta.y))?delta.x:delta.y;
    float closeUp=1.0-smoothstep(3.0,13.0,vViewPosition.z);
    float groove=1.0-smoothstep(.002,.014,abs(joint));
    float lip=1.0-smoothstep(.0,.009,abs(joint-.013));
    diffuseColor.rgb*=1.0+closeUp*(.095*lip-.25*groove);`);
};
// Road markings and plaza inlays are ground sheets; overlapping paint keeps its triangle order.
const mDecal=new T.MeshStandardMaterial({map:ATL,side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,roughness:0.8,metalness:0,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
const gateUplightU={uNight:{value:0}};
const mSteel=new T.MeshStandardMaterial({map:RIVET,vertexColors:true,roughness:0.39,metalness:0.39,emissive:0x0d1016});
mSteel.onBeforeCompile=sh=>{sh.uniforms.uNight=gateUplightU.uNight;
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying float vGateH;\nvarying vec3 vGateN;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvGateH=position.y-"+Y0.toFixed(2)+";\nvGateN=normal;");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uNight;\nvarying float vGateH;\nvarying vec3 vGateN;")
    .replace("#include <map_fragment>",`#include <map_fragment>
      // Reinforce the seams in the original brushed steel scan. The warm stone
      // bounce gives way to a cooler sky reflection above the plinth.
      float plate=diffuseColor.g;
      diffuseColor.rgb*=clamp(1.0+(plate-.615)*.95,.58,1.06);
      diffuseColor.rgb*=mix(vec3(.85,.80,.75),vec3(.965,.99,1.03),smoothstep(.0,5.5,vGateH));
      diffuseColor.rgb*=.62+.38*smoothstep(.0,.65,vGateH);
      diffuseColor.rgb*=.78+.22*smoothstep(-.8,-.03,vGateN.y);`)
    .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\nif(uNight>0.01){float h=max(0.0,vGateH);float legMask=smoothstep(0.68,1.5,h);float upWash=legMask*exp(-max(0.0,h-1.2)*0.15)*(0.28+0.72*clamp(-vGateN.y*0.65+0.45,0.0,1.0))*(0.55+0.45*abs(vGateN.z));float topRim=smoothstep(9.0,17.0,h)*0.08*(0.5+0.5*abs(vGateN.z));totalEmissiveRadiance+=diffuseColor.rgb*vec3(0.32,0.28,0.23)*(upWash*0.95+topRim)*uNight;}");};
const mProp=new T.MeshStandardMaterial({vertexColors:true,roughness:0.72,metalness:0.08});
const mGlass=new T.MeshStandardMaterial({color:0x34444f,side:T.DoubleSide,roughness:0.06,metalness:0.85});
// 교표: 사용자가 준 공식 교표(사용 허락)를 알파 마스크로, 바닥 인레이 회색으로 칠함
const mEmb=new T.MeshStandardMaterial({color:0x505358,transparent:true,alphaTest:0.04,depthWrite:false,roughness:0.75,metalness:0.05,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-10,side:T.DoubleSide,forceSinglePass:true});
mEmb.customProgramCacheKey=()=>mEmb.alphaMap?"gplaza-emblem-r8":"gplaza-emblem-png";
const emblemAniso=G.renderer.capabilities.getMaxAnisotropy();
function loadEmblemPng(){
  const texture=new T.TextureLoader().load("tex/snu-emblem.png");
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=emblemAniso;
  mEmb.map=texture;mEmb.needsUpdate=true;
}
if(G.renderer.capabilities.isWebGL2&&window.DecompressionStream){
  // The official PNG has white RGB at every texel. The packed file is its exact
  // 8-bit alpha plane in bottom-up WebGL row order, including the fine lettering.
  const size=2048;
  const mask=new T.DataTexture(null,size,size,T.RedFormat);
  mask.minFilter=T.LinearMipmapLinearFilter;mask.magFilter=T.LinearFilter;
  mask.generateMipmaps=true;mask.anisotropy=emblemAniso;
  mEmb.alphaMap=mask;
  mEmb.onBeforeCompile=shader=>{
    const redAlpha=T.ShaderChunk.alphamap_fragment.replace(").g;",").r;");
    shader.fragmentShader=shader.fragmentShader.replace("#include <alphamap_fragment>",redAlpha);
  };
  async function loadEmblemMask(){
    const response=await fetch("tex/snu-emblem-alpha.bin.gz");
    if(!response.ok)throw Error("Emblem texture HTTP "+response.status);
    const blob=await response.blob();
    // Static hosts may already decode a Content-Encoding: gzip response.
    const source=blob.size===size*size?blob:new Response(blob.stream().pipeThrough(new DecompressionStream("gzip")));
    const bytes=new Uint8Array(await source.arrayBuffer());
    if(bytes.length!==size*size)throw Error("Invalid emblem texture size");
    if(window.__lean){const h=size/2,d=new Uint8Array(h*h);for(let y=0;y<h;y++)for(let x=0;x<h;x++){const i=(y*size+x)*2;d[y*h+x]=(bytes[i]+bytes[i+1]+bytes[i+size]+bytes[i+size+1]+2)>>2;}mask.image={data:d,width:h,height:h};}// 가벼운 기기는 절반 크기
    else mask.image.data=bytes;mask.needsUpdate=true;
    G.renderer.initTexture(mask);
  }
  loadEmblemMask().catch(()=>{mEmb.alphaMap=null;mask.dispose();loadEmblemPng();});
}else loadEmblemPng();
// 지식의 계단 수면. 잔물결 노멀맵(캔버스 256)을 그대로 쓴다.
const RIP=(()=>{const N=256,[c,g]=cv(N,N),im=g.createImageData(N,N),h=(x,y)=>Math.sin(x*0.098+Math.sin(y*0.05)*1.3)*0.6+Math.sin((x+y)*0.074)*0.5+Math.sin((x*0.6-y)*0.123)*0.35;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=h(x+1,y)-h(x-1,y),dy=h(x,y+1)-h(x,y-1);const l=Math.hypot(dx,dy,1.6);const i=(y*N+x)*4;im.data[i]=128+127*(-dx/l);im.data[i+1]=128+127*(-dy/l);im.data[i+2]=128+127*(1.6/l);im.data[i+3]=255;}
  g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t;})();
const mWater=new T.MeshStandardMaterial({side:T.DoubleSide,color:0x182023,roughness:0.32,metalness:0.12,envMapIntensity:.20,normalMap:RIP,normalScale:new T.Vector2(0.22,0.22),emissive:0x1c1710,emissiveIntensity:0});
mDeck.customProgramCacheKey=()=>mDeck.map===PAVE?"gplaza-pave":"gplaza-stone";
for(const m of [mDecal,mSteel,mProp,mGlass,mWater])m.customProgramCacheKey=(k=>()=>k)("gplaza-"+m.type+(m.map?"m":"")+(m.vertexColors?"v":"")+(m===mSteel?"up":""));

/* ── 버퍼 도우미 ── */
function Buf(){return {p:[],n:[],u:[],c:[]};}
function bufGeo(b){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));if(b.n.length)g.setAttribute("normal",new T.Float32BufferAttribute(b.n,3));else g.computeVertexNormals();
  if(b.u.length)g.setAttribute("uv",new T.Float32BufferAttribute(b.u,2));if(b.c.length)g.setAttribute("color",new T.Float32BufferAttribute(b.c,3));g.computeBoundingSphere();return g;}
const M4=new T.Matrix4(),QT=new T.Quaternion(),VV=new T.Vector3(),SV=new T.Vector3(),EU=new T.Euler(),CC=new T.Color(),N3=new T.Matrix3();
// 정문과 광장의 공용 도형은 읽기만 한다. 판석 무늬는 크기를 적용한 뒤 회전하기 전에 계산한다.
const partPoint=new T.Vector3(),partNormal=new T.Vector3(),partScale=new T.Matrix4(),scaleNormal=new T.Matrix3();
function roundPart(v){v.set(Math.fround(v.x),Math.fround(v.y),Math.fround(v.z));}
function addGeo(b,geo,m,color,uvFn,sx,sy,sz){
  if(!geo.attributes.normal){
    const flat=geo.index?geo.toNonIndexed():geo.clone();
    flat.computeVertexNormals();addGeo(b,flat,m,color,uvFn,sx,sy,sz);flat.dispose();return;
  }
  const p=partPoint,n=partNormal,P=geo.attributes.position,N=geo.attributes.normal,idx=geo.index;
  const count=idx?idx.count:P.count;
  if(color)CC.set(color);
  if(sx!=null){partScale.makeScale(sx,sy,sz);scaleNormal.getNormalMatrix(partScale);}
  N3.getNormalMatrix(m);
  for(let i=0;i<count;i++){
    const k=idx?idx.getX(i):i;
    p.fromBufferAttribute(P,k);n.fromBufferAttribute(N,k);
    if(sx!=null){
      p.applyMatrix4(partScale);n.applyNormalMatrix(scaleNormal);
      // 기존 scale()의 Float32 중간값과 동일하게 유지한다.
      roundPart(p);roundPart(n);
    }
    if(uvFn){const uv=uvFn(p.x,p.y,p.z,n.x,n.y,n.z);b.u.push(uv[0],uv[1]);}
    p.applyMatrix4(m);n.applyNormalMatrix(N3);
    // 의자 색을 계산하는 단계도 변환이 끝난 Float32 높이를 사용한다.
    roundPart(p);roundPart(n);
    b.p.push(p.x,p.y,p.z);b.n.push(n.x,n.y,n.z);
    if(color)b.c.push(CC.r,CC.g,CC.b);
  }
}
const mat=(x,y,z,ry=0,rx=0,rz=0)=>M4.compose(VV.set(x,y,z),QT.setFromEuler(EU.set(rx,ry,rz)),SV.set(1,1,1));
const boxUV=s=>(x,y,z,nx,ny,nz)=>{const ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz);return ax>=ay&&ax>=az?[z*s,y*s]:ay>=az?[x*s,z*s]:[x*s,y*s];};
const G_BOX=new T.BoxGeometry(1,1,1),G_CYL=new T.CylinderGeometry(0.5,0.5,1,10),G_CYL6=new T.CylinderGeometry(0.5,0.5,1,6),G_ICO=new T.IcosahedronGeometry(0.5,1),G_CONE=new T.ConeGeometry(0.5,1,10),G_SPH=new T.SphereGeometry(0.5,10,8);
function box(b,color,x,y,z,w,h,d,ry=0,rx=0,rz=0){addGeo(b,G_BOX,mat(x,y,z,ry,rx,rz),color,null,w,h,d);}
function cyl(b,color,x,y,z,r,h,geo=G_CYL,rx=0,rz=0,ry=0){addGeo(b,geo,mat(x,y,z,ry,rx,rz),color,null,r*2,h,r*2);}
function blob(b,color,x,y,z,sx,sy,sz,geo=G_ICO){addGeo(b,geo,mat(x,y,z),color,null,sx,sy,sz);}
// 평평한 데칼 사각형(지형 따라 n×n 나눔): 가운데, 오른쪽 축(ux,uz), 위쪽 축(vx,vz), 폭, 길이, uv 함수(s,t), 높이 함수
function decal(b,cx,cz,ux,uz,vx,vz,W,L,uvf,yf,n=1){
  const order=ux*vz-uz*vx>0?[0,2,1,0,3,2]:[0,1,2,0,2,3];
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=[[i/n,j/n],[(i+1)/n,j/n],[(i+1)/n,(j+1)/n],[i/n,(j+1)/n]].map(([s,t])=>{const x=cx+ux*(s-0.5)*W+vx*(t-0.5)*L,z=cz+uz*(s-0.5)*W+vz*(t-0.5)*L;return [x,yf(x,z),z,uvf(s,t)];});
  for(const k of order){const v=q[k];b.p.push(v[0],v[1],v[2]);b.n.push(0,1,0);b.u.push(v[3][0],v[3][1]);}}}
// 굵기 있는 선(데칼, 단색 칸)
function stripe(b,pts,w,sw,yf){const uv=SW(sw);for(let i=0;i<pts.length-1;i++){const a=pts[i],c=pts[i+1],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz)||1,px=-dz/l*w/2,pz=dx/l*w/2;
  const q=[[a[0]+px,a[1]+pz],[c[0]+px,c[1]+pz],[c[0]-px,c[1]-pz],[a[0]-px,a[1]-pz]].map(([x,z])=>[x,yf(x,z),z]);
  for(const k of [0,1,2,0,2,3]){const v=q[k];b.p.push(v[0],v[1],v[2]);b.n.push(0,1,0);b.u.push(uv[0],uv[1]);}}}
const flipWind=b=>{for(let i=0;i<b.p.length;i+=9){for(let k=0;k<3;k++){const t=b.p[i+3+k];b.p[i+3+k]=b.p[i+6+k];b.p[i+6+k]=t;}}for(let i=0;i<b.u.length;i+=6){for(let k=0;k<2;k++){const t=b.u[i+2+k];b.u[i+2+k]=b.u[i+4+k];b.u[i+4+k]=t;}}};

const root=new T.Group();root.name="gate-plaza";root.userData.__pfDone=1;scene.add(root);API.root=root;
const ST=API.stats;

// The public lavatory on the park trail (OSM way 1138174384). A covered,
// ground-level lane separates the brick wings in the 2025 street panorama.
const parkToilet=G.B.find(b=>G.D.b[b.i].osmWay===1138174384);
if(parkToilet){
  const b=parkToilet,[a,c,d]=b.p,L=Math.hypot(c[0]-a[0],c[1]-a[1]),W=Math.hypot(d[0]-c[0],d[1]-c[1]);
  const ux=(c[0]-a[0])/L,uz=(c[1]-a[1])/L,ry=Math.atan2(-uz,ux);
  // Positive u follows the long wall southwards; positive v faces the west path.
  const at=(u,v)=>[b.c[0]+ux*u-uz*v,b.c[1]+uz*u+ux*v];
  const base=Math.max(...[-L*.35,0,L*.35].map(u=>gH(...at(u,W*.38))));
  const bottom=Math.min(...b.p.map(p=>gH(...p)))-base-.14,bricks=Buf(),trim=Buf();
  const [brickMap,bg]=cv(256,256);bg.fillStyle="#b09b89";bg.fillRect(0,0,256,256);
  const tones=["#916b5b","#a9816a","#976b59","#886654","#ad8871","#ac826e"];
  for(let row=0;row<16;row++)for(let j=-1;j<7;j++){
    const tx=(j+(row%2)*.5)*42.7,ty=row*16;bg.fillStyle=tones[Math.abs(j*5+row*11+row*j)%tones.length];bg.fillRect(tx+.8,ty+.8,41.4,14.7);
    for(let k=0;k<10;k++){bg.fillStyle=k%2?"#997c66":"#967867";bg.fillRect(tx+((row*17+k*13+14)%40),ty+((k*7+row*11)%13),1.5,1);}
  }
  const tex=srgb(new T.CanvasTexture(brickMap));tex.wrapS=tex.wrapT=T.RepeatWrapping;
  const brickMat=new T.MeshLambertMaterial({map:tex}),paint=(tone,u,y,v,w,h,dep)=>{const [x,z]=at(u,v);box(trim,tone,x,base+y,z,w,h,dep,ry);};
  const masonry=(u,y,v,w,h,dep)=>{const [x,z]=at(u,v);addGeo(bricks,G_BOX,mat(x,base+y,z,ry),null,boxUV(1/1.47),w,h,dep);};
  const lane=3.15,wing=(L-lane)/2,face=W*.48;
  for(const side of [-1,1]){
    const u=side*(L/2-wing/2),roof=side>0?3.47:3.32;
    masonry(u,(roof+bottom)/2,-.85,wing,roof-bottom,W-1.7);
    paint("#706154",u,roof+.045,-.85,wing+.17,.09,W-1.46);
    paint("#533e35",u,roof-.07,face,wing+.18,.21,.26);
    for(const i of [-1,1]){
      const q=u+i*wing*.39;
      masonry(q,(roof+bottom)/2,face-.07,.39,roof-bottom,.4);
      paint("#6b5d50",q,roof-.035,face,.49,.095,.52);
    }
    const wall=W*.5-1.7,doorU=u-side*wing*.16;
    paint("#4d4841",doorU,1.03,wall+.04,1.36,2.12,.085);
    paint("#4b5654",doorU,1.08,wall+.1,1.14,1.97,.05);
    paint("#6a7671",doorU,1.48,wall+.14,.79,.64,.025);
    paint("#b7b1a1",doorU-side*.42,.91,wall+.17,.035,.25,.04);
    // Small blue and red entrance pictograms and partial privacy screen at the southern door.
    const signU=doorU+side*.96;
    paint("#dad7cc",signU,1.75,wall+.065,.27,.4,.03);paint(side>0?"#876061":"#4e687e",signU,1.73,wall+.09,.085,.16,.02);
    paint(side>0?"#876061":"#4e687e",signU,1.86,wall+.09,.07,.07,.02);
    if(side>0)for(let k=0;k<13;k++)paint("#674b3b",u+wing*.09+k*.15,1.39,face-.2,.08,2.77,.085);
  }
  paint("#504338",0,2.94,face-1.45,lane+.35,.2,3.4);
  // Teal pitched skylight above the southern wing. Its height is estimated against the fascia.
  const [sx,sz]=at(L*.27,-.2),skylight=new T.ConeGeometry(1,1,4);skylight.scale(2.7,1.02,2.2);
  addGeo(trim,skylight,mat(sx,base+4.02,sz,ry+Math.PI/4),"#648f8c");skylight.dispose();
  const bgeom=bufGeo(bricks),details=new T.Mesh(bufGeo(trim),mProp);
  b.mesh.geometry.dispose();b.mesh.geometry=bgeom;b.mesh.material=brickMat;b.mesh.position.set(0,0,0);
  const paving=Buf(),finish=(x,z)=>Math.max(gH(x,z),roadY(x,z))+.055;
  function pave(u,v,w,h,subdiv){const [x,z]=at(u,v);decal(paving,x,z,ux,uz,-uz,ux,w,h,(s,t)=>[s*w/3.4,t*h/3.4],finish,subdiv);}
  pave(0,0,lane+.10,W+.3,48);pave(0,face+2.0,5.2,4.7,19);
  for(const side of [-1,1])pave(side*(lane/2+wing/2),face-.88,wing+.08,2.15,32);
  const paved=new T.Mesh(bufGeo(paving),new T.MeshLambertMaterial({map:PAVE,color:"#a5a39d",side:T.DoubleSide}));paved.receiveShadow=true;b.mesh.add(paved);
  b.mesh.add(details);b.custom=true;b.ground=base;b.top=base+4.53;b.H=b.top-base;
  b.walkThrough=(x,z,pad=0)=>Math.abs((x-b.c[0])*ux+(z-b.c[1])*uz)<lane/2-pad;
}

const gateM=new T.Matrix4().compose(VV.set(GATE[0],Y0,GATE[1]),QT.setFromAxisAngle(new T.Vector3(0,1,0),DIR),SV.set(1,1,1));
// 정면에서 본 꼭짓점은 기둥 높이의 약 60%. 앞뒤 두 보 사이에 들어간 웹도 같은 외곽선을 쓴다.
const OUTF=9.0,HAO=10.2,K=HAO/OUTF,LEGW=1.3,HW=LEGW/Math.sin(Math.atan(K)),INF=OUTF-HW,FOOT=(OUTF+INF)/2,DEP=3.0,BEAM=0.95;
API.dims={outer:OUTF*2,apex:HAO,innerApex:+(INF*K).toFixed(2),legWidth:LEGW,depth:DEP};

/* ═════ 바닥 ═════ */
// Main Gate Plaza, NW corner (Haeahn Architecture, project 2850).
// Approximate bounds from the apron and legs in the oblique view.
// The crossing follows way 840 just south of these slabs.
// The road shoulder drops by 2 m inside the NW tip of the polygon.
// Keep the whole slab on the upper grade, with the pine at its west end.
const PX=-236.08,PZ=-513.13;
const pineAt=(u,v)=>[PX+EX*u+NX*v,PZ+EZ*u+NZ*v];
function pineSeat(x,z){
  if(x<PX-5.5||x>PX+5.5||z<PZ-3.8||z>PZ+3.8)return 0;
  const u=(x-PX)*EX+(z-PZ)*EZ,v=(x-PX)*NX+(z-PZ)*NZ;
  return Math.abs(u)<=5&&Math.abs(v)<=3 ? .18 : 0;
}
// 지식의 계단. 2025년 서울대 항공사진의 정문 두 발 너비를 18m로 놓고 잰 근삿값.
// 끝부분의 가는 배수 홈은 마른 판석까지 이어지며, 수면은 그보다 먼저 끝난다.
const pondFront=16.95,pondEnd=28.52,pondHalf=v=>3.12-(v-pondFront)*2.98/(pondEnd-pondFront);
const pondOutline=[toW(-pondHalf(pondFront),pondFront),toW(pondHalf(pondFront),pondFront),
  toW(pondHalf(pondEnd),pondEnd),toW(-pondHalf(pondEnd),pondEnd)];
const bed=[[-5,-3.7],[-3,-3.7],[-3,-4.38],[3,-4.38],[3,-3.7],[5,-3.7],
  [5,-3],[5.66,-3],[5.66,3],[5,3],[5,3.7],[-1,3.7],[-1,3],[-2,3],[-2,3.7],
  [-5,3.7],[-5,3],[-5.66,3],[-5.66,-3],[-5,-3]];
{
  const b=Buf(),shp=GP.map(p=>new T.Vector2(p[0],p[1]));
  // With the ground-level polygon offset, paving beneath the stones
  // breaks through at a shallow viewing angle. Cut its footprint out.
  const verge=bed.map(([u,v])=>pineAt(u,v)),outline=GP.concat(verge,pondOutline);
  const holes=[verge,pondOutline].map(loop=>loop.map(p=>new T.Vector2(...p)));
  const tris=T.ShapeUtils.triangulateShape(shp,holes);
  const uvOf=(x,z)=>{const dx=x-GATE[0],dz=z-GATE[1];return [(dx*EX+dz*EZ)/4,(dx*NX+dz*NZ)/4];};
  const put=(a,c,d)=>{for(const v of [a,d,c]){b.p.push(v[0],deckY(v[0],v[1]),v[1]);const uv=uvOf(v[0],v[1]);b.u.push(uv[0],uv[1]);}};
  // Split long edges in half so neighbours insert exactly the same
  // intermediate points on the hillside. Refine bends near the curb.
  const len2=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2;
  function needsEdge(a,c){
    // The road shoulder bends between the smooth pad and the gutter.
    // Base each split on the shared edge, regardless of triangle order.
    if(len2(a,c)<.095**2)return false;
    const x=(a[0]+c[0])*.5,z=(a[1]+c[1])*.5;
    const ya=deckY(...a),yc=deckY(...c),mid=deckY(x,z);
    // A narrow curb can bend off-centre even on a short edge.
    const tolerance=z<-504?.019:.025;
    if(Math.abs(mid-.5*(ya+yc))>tolerance)return true;
    if(len2(a,c)<.25**2)return false;
    return Math.abs(deckY((a[0]+x)/2,(a[1]+z)/2)-.5*(ya+mid))>tolerance||
           Math.abs(deckY((c[0]+x)/2,(c[1]+z)/2)-.5*(yc+mid))>tolerance;
  }
  function split(a,c,d,steps){
    const m=[(a[0]+c[0])*.5,(a[1]+c[1])*.5];
    sub(a,m,d,steps+1);sub(m,c,d,steps+1);
  }
  function sub(a,c,d,steps=0){
    if(steps>27)return put(a,c,d);
    const ac=len2(a,c),cd=len2(c,d),da=len2(d,a);
    if(cd>=ac&&cd>=da)[a,c,d]=[c,d,a];
    else if(da>ac)[a,c,d]=[d,a,c];
    if(Math.max(ac,cd,da)>=2.6**2)return split(a,c,d,steps);
    if(Math.min(a[0],c[0],d[0])<-238&&Math.min(a[1],c[1],d[1])<-462){
      if(needsEdge(a,c))return split(a,c,d,steps);
      if(needsEdge(c,d))return split(c,d,a,steps);
      if(needsEdge(d,a))return split(d,a,c,steps);
    }
    put(a,c,d);
  }
  for(const t of tris){
    const [a,c,d]=t.map(i=>outline[i]);
    // A rotated notch can produce a collinear ear. Its area rounds
    // either way when the vertex attributes are stored in float32.
    if(Math.abs((a[0]-d[0])*(c[1]-d[1])-(a[1]-d[1])*(c[0]-d[0]))<1e-8)continue;
    sub(a,c,d);
  }
  const [ax,,az,bx,,bz,cx,,cz]=b.p;
  if((bx-ax)*(cz-az)>(bz-az)*(cx-ax))flipWind(b);
  // 차도 쪽 보도는 광장과 같은 밝은 판석이다. 연석과 횡단 경사로의 실제 높이를 따른다.
  R?.root?.traverse(m=>{
    if(m.name!=="roads-sidewalk"||!m.geometry.index)return;
    const geo=m.geometry,box=geo.boundingBox||(geo.computeBoundingBox(),geo.boundingBox);
    if(box.max.x<BB[0]-5||box.min.x>BB[2]+5||box.max.z<BB[1]||box.min.z>BB[3])return;
    const pos=geo.attributes.position,norm=geo.attributes.normal,idx=geo.index;
    for(let i=0;i<idx.count;i+=3){
      const ids=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)];if(ids.some(id=>norm.getY(id)<.5))continue;
      const x=(pos.getX(ids[0])+pos.getX(ids[1])+pos.getX(ids[2]))/3,z=(pos.getZ(ids[0])+pos.getZ(ids[1])+pos.getZ(ids[2]))/3;
      if(!API.onCurbApron(x,z))continue;
      for(const id of ids){const x=pos.getX(id),z=pos.getZ(id);b.p.push(x,pos.getY(id)+.008,z);b.u.push(...uvOf(x,z));}
    }
  });
  // 수평 강판과 경사진 지면 사이의 기초도 광장과 같은 석재 묶음에 넣는다.
  const w=HW+1.4,d=DEP+1.4;
  for(const sign of [-1,1]){
    const x=sign*FOOT;
    const corners=[-1,1].flatMap(i=>[-1,1].map(j=>toW(x+i*w/2,j*d/2)));
    const bottom=Math.min(-0.20,...corners.map(([wx,wz])=>gH(wx,wz)-Y0-0.16));
    addGeo(b,G_BOX,new T.Matrix4().multiplyMatrices(gateM,mat(x,bottom/2,0)),null,boxUV(0.25),w,-bottom,d);
  }
  b.n.length=0;
  const deckGeo=bufGeo(b);
  const m=new T.Mesh(deckGeo,mDeck);m.receiveShadow=true;m.name="gplaza-deck";root.add(m);ST.deckTris=deckGeo.attributes.position.count/3;}

const pb=Buf(),gb=Buf(),db=Buf();// 소품, 유리, 데칼
const contact=(x,z,w,d,round=false)=>{
  const rect=contactPads[round?1:0];
  decal(db,x,z,EX,EZ,NX,NZ,w,d,(u,v)=>ruv(rect,u,v),(a,b)=>deckY(a,b)+.006,w>3?3:1);
};
/* ═════ 조형물(강판) ═════ */
{const b=Buf();
  // 한쪽 발에서 마루까지 같은 방향으로 압연 결이 흐르도록 양쪽 다리의 UV를 접는다.
  const slope=new T.Vector2(OUTF,HAO).normalize();
  const legUV=(x,y,z,nx,ny,nz)=>{
    const reach=OUTF-Math.abs(x);
    const along=reach*slope.x+y*slope.y;
    const across=y*slope.x-reach*slope.y;
    return [along/2, (Math.abs(nz)>0.7?across:z)/2];
  };
  const silver="#ffffff", recess="#747b82", edge="#a3abb3";
  function frame(o,i,z0,z1,tint){
    const sh=new T.Shape();
    sh.moveTo(-o,-0.3);sh.lineTo(0,o*K);sh.lineTo(o,-0.3);sh.lineTo(i,-0.3);sh.lineTo(0,i*K);sh.lineTo(-i,-0.3);sh.closePath();
    const lip=0.035;
    const ex=new T.ExtrudeGeometry(sh,{depth:z1-z0-2*lip,bevelEnabled:true,bevelThickness:lip,bevelSize:lip,bevelSegments:1});
    ex.translate(0,0,z0+lip);addGeo(b,ex,gateM,tint,legUV);ex.dispose();
  }
  frame(OUTF,INF,-DEP/2,-DEP/2+BEAM,silver);
  frame(OUTF,INF,DEP/2-BEAM,DEP/2,silver);
  frame(OUTF-0.45,INF+0.45,-DEP/2+BEAM,DEP/2-BEAM,recess);
  function part(x,y,z,w,h,d,tint=silver,rz=0){
    addGeo(b,G_BOX,new T.Matrix4().multiplyMatrices(gateM,mat(x,y,z,0,0,rz)),tint,boxUV(0.5),w,h,d);
  }
  // Rolled edge channels follow each sloping beam. Start the trim above the
  // base plate and stop at the mitre, leaving the central recessed web clear.
  for(const side of [-1,1])for(const reach of [OUTF,INF]){
    const end=reach*K,lo=.21,hi=end-.09;
    // Each leg begins 30 cm below the plinth, so the two slopes differ.
    const inclination=Math.atan2(end+.3,reach);
    const width=reach===OUTF ? .070 : .054;
    const inset=(reach===OUTF?-1:1)*(width*.5+.003)/Math.sin(inclination);
    const x=side*(reach*(end-(hi+lo)*.5)/(end+.3)+inset);
    const length=(hi-lo)/Math.sin(inclination);
    for(const face of [-1,1]){
      part(x,(hi+lo)*.5,face*(DEP/2-.009),length,width,.065,edge,-side*inclination);
    }
  }
  // 해안건축 정면과 서울대 상공 사진. 세로 강판은 길 양쪽에서 넓은 면이 보이고,
  // 위쪽 ㄱ과 ㄷ의 가로판은 위에서 보면 가운데가 열린 네모다.
  const TX=-FOOT,TZ=DEP/2+1.2,TH=17,TW=1.22,TDp=2.16,TT=.29;
  const tx0=TX-TW/2,tx1=TX+TW/2;
  for(const face of [-1,1]){
    const z=TZ+face*(TDp-TT)/2;
    part(TX,8.05,z,TW,16.50,TT);
    for(const side of [-1,1]){
      part(TX+side*(TW/2-.022),8.06,TZ+face*TDp/2,.043,16.12,.032,edge);
    }
  }
  part(TX,8.03,TZ,TW-.105,16.36,TDp-2*TT,recess);
  part(TX,.068,TZ,TW+.22,.136,TDp+.2,edge);
  part(TX,.15,TZ,TW+.078,.028,TDp+.065,recess);
  const [ox,oz]=toW(TX,TZ);
  contact(ox,oz,2.18,3.32);
  function collar(x0,x1,y0,y1){
    const w=x1-x0,h=y1-y0,cx=(x0+x1)/2,cy=(y0+y1)/2;
    // 면이 만나는 기둥보다 조금 돌출된 접합부
    const d=TDp+0.10,side=0.20;
    for(const sign of [-1,1]){
      part(cx,cy,TZ+sign*(d-side)/2,w,h,side);
      part(cx,y0+.024,TZ+sign*d/2,w,.048,.026,recess);
      part(cx,y1-.022,TZ+sign*d/2,w,.044,.026,edge);
    }
    for(const x of [x0+side/2,x1-side/2])part(x,cy,TZ,side,h,d-2*side);
  }
  collar(tx0,tx1+2.14,TH-1.0,TH);
  for(const y of [11.72,13.58])collar(tx0-1.16,tx1,y,y+.9);
  part(TX-.34,TH+.31,TZ+.74,.035,.64,.035,edge);

  // 수평으로 설치한 강판 받침 아래에 기초가 지면까지 내려가도록 한다.
  for(const sign of [-1,1]){
    const x=sign*FOOT,w=HW+1.4,d=DEP+1.4;
    const [px,pz]=toW(x,0);
    contact(px,pz,w*1.81,d*1.81);
    part(x,0.09,0,w-0.14,0.18,d-0.14,edge);
    part(x,.03,0,w-.085,.057,d-.085,recess);
    for(const i of [-1,1])for(const j of [-1,1]){
      const mount=mat(x+i*(w/2-0.25),0.21,j*(d/2-0.25));
      addGeo(b,G_CYL6,new T.Matrix4().multiplyMatrices(gateM,mount),recess,boxUV(0.5),.10,.065,.10);
    }
  }
  for(const s of [-1,1])for(const [dx,dz] of [[-2.8,-2.4],[-2.9,0.2],[-2.6,2.5],[-0.6,3.0],[1.4,3.0],[2.9,1.4],[2.9,-1.2],[2.2,-2.9],[0.0,-3.0],[-1.6,-3.0]]){
    const lx=s*FOOT+dx,lz=dz;if(s<0&&lz>1.4&&Math.abs(lx-TX)<TW/2+0.4)continue;// 탑 자리
    const [wx,wz]=toW(lx,lz);
    contact(wx,wz,1.3,1.3,true);
    part(lx,deckY(wx,wz)-Y0+.044,lz,.36,.085,.36,recess);
    addGeo(b,G_BOX,new T.Matrix4().compose(VV.set(wx,deckY(wx,wz)+0.31,wz),QT.setFromAxisAngle(new T.Vector3(0,1,0),DIR),SV.set(1,1,1)),silver,boxUV(0.5),.34,.62,.34);}
  const m=new T.Mesh(bufGeo(b),mSteel);m.castShadow=true;m.receiveShadow=true;m.name="gplaza-gate";root.add(m);API.gate=m;}

/* ═════ 소품(정점색): 가로등, 볼라드, 석벽, 잔디 띠, 어린 나무, 천창 틀, 건너편 볼라드와 콘, 쉼터 ═════ */
const DG="#3b3f43",DG2="#2c2f32",LAMPLIGHT="#f3efe0";
function tLamp(x,z,ang,y0){const y=y0??deckY(x,z);cyl(pb,DG,x,y+3.2,z,0.085,6.4,G_CYL6);const bx=Math.cos(ang),bz=-Math.sin(ang);
  box(pb,DG,x,y+6.42,z,1.9,0.14,0.16,ang);for(const s of [-1,1]){box(pb,DG2,x+bx*s*0.85,y+6.33,z+bz*s*0.85,0.5,0.14,0.26,ang);box(pb,LAMPLIGHT,x+bx*s*0.85,y+6.255,z+bz*s*0.85,0.42,0.02,0.2,ang);}
  // 서쪽 네 자리는 광장보다 높은 보도의 판석에 묻힌다. 기둥과 조명은 그대로 두고 받침만 보도에 맞춘다.
  const foot=y0==null&&R?.root&&API.onCurbApron(x,z)?Math.max(y,roadY(x,z)):y;
  cyl(pb,DG2,x,foot+0.15,z,0.16,0.3,G_CYL6);
  if(y0==null)contact(x,z,1.5,1.5,true);
  box(pb,"#4a4d51",x,foot+.032,z,.43,.065,.43,ang);
  cyl(pb,"#767a7e",x,foot+.31,z,.135,.04,G_CYL6);
  box(pb,DG2,x+Math.sin(ang)*.08,y+.65,z+Math.cos(ang)*.08,.09,.39,.013,ang);
}
function bollard(x,z,col="#4a4e52"){const y=deckY(x,z);cyl(pb,col,x,y+0.4,z,0.1,0.8);cyl(pb,"#d9dcdf",x,y+0.68,z,0.105,0.05);
  contact(x,z,.95,.95,true);
  cyl(pb,DG2,x,y+.045,z,.133,.085,G_CYL6);}
// 가장자리 선(광장 다각형) 따라 점 찍기
function along(P,step,fn,inset=0){const pts=[];for(let i=0;i<P.length-1;i++){const a=P[i],c=P[i+1],L=Math.hypot(c[0]-a[0],c[1]-a[1]);const n=Math.max(1,Math.round(L/step));for(let k=0;k<n;k++){const t=k/n;pts.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t,(c[0]-a[0])/L,(c[1]-a[1])/L]);}}return pts;}
const inward=(x,z,tx,tz,d)=>{let nx=-tz,nz=tx;if(!pip(x+nx*0.6,z+nz*0.6,GP)){nx=-nx;nz=-nz;}return [x+nx*d,z+nz*d,nx,nz];};
// Photo from the northeast, Haeahn project 2850. The wall ends on
// the plaza side of the fork at the OSM paving vertex (-213.2,-505.9).
// Extending it around the bend crosses both park paths (761 and 803).
const WALL=[[-213.2,-505.9],[-213.4,-494.3],[-209.35,-452.62]];
{
  const order=[0,1,2,0,2,3],thick=.42;
  function face(corners,color,tex){
    const b=tex?db:pb,normal=new T.Triangle(...corners.slice(0,3)).getNormal(new T.Vector3());
    if(!tex)CC.set(color);
    for(const i of order){
      const v=corners[i];
      b.p.push(v.x,v.y,v.z);b.n.push(normal.x,normal.y,normal.z);
      if(tex)b.u.push(...tex[i]);else b.c.push(CC.r,CC.g,CC.b);
    }
  }
  let total=0,course=0;
  const panel="#c6bfb5";
  for(let j=1;j<WALL.length;j++){
    const [x,z]=WALL[j-1],[cx,cz]=WALL[j],len=Math.hypot(cx-x,cz-z),dx=(cx-x)/len,dz=(cz-z)/len;
    const cols=Math.round(len/1.06);
    // Positive distance runs towards the campus. Face west across the plaza.
    const at=(s,h,t=0)=>new T.Vector3(x+dx*s-dz*t,h,z+dz*s+dx*t);
    const base=s=>deckY(x+dx*s,z+dz*s);
    const top=s=>base(s)+1.74-.41*Math.max(0,(total+s-17)/37);
    const tilt=(s,y)=>s===0&&j===1?(y-base(0))*.46:0;
    for(let i=0;i<cols;i++,course++){
      const a=i*len/cols,c=(i+1)*len/cols;
      const point=(s,r,t=0)=>{const y=base(s)+(top(s)-base(s))*r;return at(s+tilt(s,y),y,t);};
      const corners=(l,r,t)=>[point(a,l,t),point(c,l,t),point(c,r,t),point(a,r,t)];
      face(corners(-.22,1),panel);
      face(corners(-.22,1,-thick).reverse(),"#bcb4a9");
      face([point(a,1),point(c,1),point(c,1,-thick),point(a,1,-thick)],"#ddd6cb");
      for(let row=0;row<2;row++){
        const p=(course*3+(course>>2)+row*2)%4;
        const tile=wallTile(p);
        const lead=point(a,row*.5),tail=point(a,row*.5+.5);
        const d=s=>Math.max(0,(s.z-z)*dz+(s.x-x)*dx-a)/(c-a);
        face(corners(row*.5,row*.5+.5,.004),null,[ruv(tile,d(lead),0),ruv(tile,1,0),ruv(tile,1,1),ruv(tile,d(tail),1)]);
      }
      if(!i)face([point(a,-.22,-thick),point(a,-.22),point(a,1),point(a,1,-thick)],"#c7bcb0");
      if(i===cols-1)face([point(c,-.22),point(c,-.22,-thick),point(c,1,-thick),point(c,1)],"#c7bcb0");
    }
    if(j===1){
      const name=(s,h)=>at(s,base(s)+h,.029);
      face([name(1,.85),name(7.18,.85),name(7.18,1.29),name(1,1.29)],null,
        [[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>ruv(RECT.wall,u,v)));
    }
    total+=len;
  }
  ST.wall=Math.round(total*10)/10;
}
// Keep the toe of the wall and the tree crowns out of the sign and fork.
const saplings=[];
{
  const widths=Array.from({length:13},()=>.85+rnd()*.3);
  const [a,c,d]=WALL;
  const length=Math.hypot(d[0]-c[0],d[1]-c[1]),tx=(d[0]-c[0])/length,tz=(d[1]-c[1])/length;
  const lawn=(s,t)=>[c[0]+tx*s-tz*t,c[1]+tz*s+tx*t];
  for(let i=0;i<19;i++){
    const l=length/19,[x,z]=lawn((i+.5)*l,.55);
    box(pb,"#647e41",x,deckY(x,z)-.046,z,l+.02,.142,1.07,-Math.atan2(tz,tx));
  }
  for(let i=0;i<5;i++){
    const [x,z]=lawn(2.36+8.76*i,.69),s=widths[i];
    saplings.push({x,y:deckY(x,z),z,width:2.52*s,height:3.96*s,yaw:i*2.4});
  }
  tLamp(a[0]-1.16,a[1]+.42,DIR);
  for(const s of [5.2,20.6,35.6]){
    const [x,z]=lawn(s,1.74);tLamp(x,z,-Math.atan2(tz,tx));
  }
  ST.youngTrees=saplings.length;
}
// Lay in metres, sampling the same ground as the player. All the stone
// surfaces and bark go into the existing vertex colour batch.
function slabFace(a,b,c,d,color){
  const shade=CC.set(color);
  const put=(p,q,r)=>{
    const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2];
    const vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const len=Math.sqrt(nx*nx+ny*ny+nz*nz);
    if(len<1e-7)return;
    for(const v of [p,q,r]){
      pb.p.push(v[0],v[1],v[2]);
      pb.n.push(nx/len,ny/len,nz/len);
      pb.c.push(shade.r,shade.g,shade.b);
    }
  };
  put(a,b,c);if(d)put(a,c,d);
}
function slabTop(a,b,c,d,tint){
  // All upper faces are visible from above, including the sloping approach.
  if((b[0]-a[0])*(c[2]-a[2])>(c[0]-a[0])*(b[2]-a[2]))slabFace(a,d,c,b,tint);
  else slabFace(a,b,c,d,tint);
}
function parkLevel(x,z){
  const dx=x-HX,dz=z-HZ;
  if((dx<=0&&dz>=0)||dx*dx+dz*dz<7.58*7.58)return gH(x,z)+.098;
  const r=outerBand(dx,dz);
  if(r>HR+.00001)return null;
  // Taper towards the brick footpath. Keep the plaza join level.
  const fade=Math.min(1,Math.max(dx,-dz)/.90)*Math.max(0,(r-7.62)/(HR-7.62));
  return gH(x,z)+.098-.077*fade;
}
{
  const n=SECTORS,turn=sector;
  const pt=(x,z,lift=0)=>[x,(parkLevel(x,z)??gH(x,z)+.098)+lift,z];
  const radial=(r,i,lift=0)=>pt(HX+r*Math.cos(i*turn),HZ+r*Math.sin(i*turn),lift);
  const cool=["#a19c94","#9e9996","#aaa59f","#9c9791","#a5a29b","#ada8a0","#a39f9b"];
  const gray=["#bdb9b2","#bbb8b0","#c1bcb5","#c6c1b9","#bfbcb6"];
  const rings=[.66,1.28,1.4,2.38,2.54,3.28,4.04,4.19,4.93,5.75,5.92,6.76,7.62,7.77,HR];
  const dark=new Set([2,4,7,10,13]);
  for(let i=0;i<n;i++){
    for(let j=1;j<rings.length;j++){
      const r=rings[j-1],s=rings[j],tint=dark.has(j)?"#666460":
        j===1?"#827a69":cool[(i*3+j*11+(i>>3))%cool.length];
      slabTop(radial(r,i),radial(s,i),radial(s,i+1),radial(r,i+1),tint);
    }
    slabTop(radial(.01,i),radial(.66,i),radial(.66,i+1),radial(.01,i+1),"#6d5e4d");
    const a=radial(HR,i),b=radial(HR,i+1);
    if(i<n/4||i>=n/2)slabFace(a,b,radial(HR,i+1,-.2),radial(HR,i,-.2),"#888478");
  }
  // The park-side quarter of the circle opens directly onto the gate.
  // Reuse the exact outer vertices and extend the paving into the plaza.
  const strips=12;
  const join=(i,k)=>{
    const [x,,z]=radial(HR,i),edge=parkEdge(z)-.35;
    const u=edge+(x-edge)*k/strips;
    return pt(u,z);
  };
  for(let i=n/4;i<n/2;i++)for(let k=0;k<strips;k++){
    slabTop(join(i,k),join(i,k+1),join(i+1,k+1),join(i+1,k),
      k===5||k===6?"#adaba6":gray[(i*2+k*3+(i>>1))%gray.length]);
  }
  // A large canopy on the tree island. Path 761 stays clear on the south.
  saplings.push({x:HX,y:parkLevel(HX,HZ),z:HZ,width:12.7,height:11.1,yaw:1.93,color:"#92a675"});
}
// Raised granite, staggered grass edge and a grate around the old tree.
{
  const point=(u,v,r)=>{
    const [x,z]=pineAt(u,v);return [x,deckY(x,z)+r,z];
  };
  const tile=(u,v,w,d,r,c)=>{
    const p=(a,b)=>point(u+a*w,v+b*d,r);
    slabTop(p(0,0),p(1,0),p(1,1),p(0,1),c);
  };
  const colors=["#7e8e9c","#778999","#84929d","#788898","#7a8c9a"];
  for(let i=0;i<10;i++)for(let j=0;j<6;j++){
    const trunk=i===0&&(j===2||j===3),u=i-5,v=j-3;
    tile(u,v,1,1,.17,trunk?"#473d30":"#53606c");
    if(trunk){
      for(const s of [-.48,.4])tile(u+.5+s,v+.01,.08,.98,.182,"#31383b");
    }else tile(u+.009,v+.009,.982,.982,.181,colors[(i*7+j*3+i*j)%5]);
  }
  const skirt=(u,v,a,b)=>{
    const p=(x,z)=>point(x,z,.17),q=(x,z)=>point(x,z,-.006);
    slabFace(p(u,v),p(a,b),q(a,b),q(u,v),"#4b535c");
  };
  for(let u=-5;u<5;u++){skirt(u,-3,u+1,-3);skirt(u+1,3,u,3);}
  for(let v=-3;v<3;v++){skirt(5,v,5,v+1);skirt(-5,v+1,-5,v);}
  for(let u=-5;u<5;u++){
    for(const v of [-3.7,3]){
      if(v>0&&u===-2)continue;
      tile(u,v,1,.7,.022,u%3?"#617040":"#697743");
    }
    if(u>=-3&&u<=2)tile(u,-4.38,1,.68,.022,"#66743c");
  }
  for(let v=-3;v<3;v++)for(const u of [-5.66,5])tile(u,v,.66,1,.022,"#6c7646");
  for(let i=0;i<bed.length;i++){
    const [u,v]=bed[i],[a,b]=bed[(i+1)%bed.length];
    slabFace(point(u,v,.022),point(a,b,.022),point(a,b,-.01),point(u,v,-.01),"#5e653d");
  }
  for(const [u,v,r] of [[-2.5,-3.53,.46],[-2.04,-3.8,.24],[-4.2,3.35,.25],[.16,-4,.29]]){
    const [x,y,z]=point(u,v,.036);
    blob(pb,"#aa9780",x,y,z,r*2,r*1.35,r*1.6);
  }
  // Taper each segment between a pair of branch knots. The pine atlas
  // already used on campus provides all the leaf clusters in one draw.
  const [x,y,z]=point(-4.5,0,.164),unit=new T.Vector3(0,1,0);
  const tips=[];
  const knot=(dx,h,dz)=>new T.Vector3(x+dx,y+h,z+dz);
  function stem(a,b,low,high,color){
    const dir=b.clone().sub(a),len=dir.length();
    const g=new T.CylinderGeometry(high,low,len+.055,low>.16?8:5,1,true);
    const q=new T.Quaternion().setFromUnitVectors(unit,dir.normalize());
    addGeo(pb,g,new T.Matrix4().compose(a.clone().lerp(b,.5),q,new T.Vector3(1,1,1)),color);
    g.dispose();
  }
  const base=knot(0,-.1,0),elbow=knot(.1,2.84,-.25);
  const fork=knot(.62,4.58,.04),bent=knot(.39,6.7,.4),peak=knot(1.24,8.48,.32);
  stem(base,elbow,.354,.28,"#544137");
  stem(elbow,fork,.29,.225,"#6b4938");
  stem(fork,bent,.22,.153,"#724b39");
  stem(bent,peak,.16,.077,"#6c493b");
  const pad=(p,w,h)=>tips.push({x:p.x,y:p.y,z:p.z,width:w,height:h});
  pad(peak,4.81,3.36);
  for(const [origin,dx,dy,dz,end,h,w] of [
    [elbow,-1.53,4.45,.46,-3.2,5.04,3.35],
    [elbow,1.47,4.15,1.61,2.94,5.05,3.81],
    [fork,2.4,5.61,-1.91,4.65,5.95,4.27],
    [fork,-.42,5.46,-1.67,-1.92,6.12,4.47],
    [fork,-1.15,6.05,1.4,-2.13,7.05,3.9],
    [bent,1.29,7.19,1.63,2.65,7.47,3.89],
    [bent,-.52,7.8,-.48,-1.39,8,3.44]
  ]){
    const shoulder=knot(dx,dy,dz),tip=knot(end,h,1.44*dz);
    const split=knot(dx+.66,h+.44,2.31*dz);
    stem(origin,shoulder,.141,.09,"#624539");
    stem(shoulder,tip,.098,.049,"#573c31");
    stem(shoulder,split,.075,.034,"#574034");
    pad(tip,w,w*.57);pad(split,w*.74,w*.49);
  }
  const pine=gateLeaves(WoodlandTrees.instances("pine",tips,true),true);
  pine.name="gate-pine";root.add(pine);
}
// Up close, the plaza trees are also seen from directly below and from
// the raised camera above the footpath. Fill the gaps between the vertical
// sprays using the existing tilted boughs. Their centre/edge alpha tags
// belong to WoodlandTrees. Work on local templates only, once per species.
function gateLeaves(mesh,pine){
  const geometry=mesh.geometry.clone();
  const {position,color,uv}=geometry.attributes;
  for(let i=0;i<color.count;i++){
    const alpha=color.getW(i),y=position.getY(i);
    let scale;
    if(alpha===0||alpha===.5){
      const high=!pine&&y>.605;
      scale=pine?1.31:high?1.42:1.28;
      if(!pine&&alpha===0)scale*=1+.105*Math.sin(i*19.96);
      color.setW(i,alpha===.5||pine?1:.18);
      if(pine||high)position.setY(i,y+(pine?.114:.157));
    }else if(!pine&&uv.getY(i)>.25){
      scale=uv.getY(i)>.94?.93:.96;
    }else continue;
    position.setX(i,position.getX(i)*scale);
    position.setZ(i,position.getZ(i)*scale);
  }
  geometry.computeBoundingSphere();
  mesh.geometry=geometry;
  return mesh;
}
const saplingMesh=gateLeaves(WoodlandTrees.instances("broad",saplings),false);
saplingMesh.name="gate-saplings";root.add(saplingMesh);
// 서쪽(진입로 쪽) 가로등 줄과 가운데 하나
{const west=[[-247.4,-512],[-247.4,-506.7],[-245.5,-484.5],[-244.7,-476.7],[-223.6,-428.8]];let acc=0,last=-1e9;const pts=along(west,1,null);
  for(let i=1;i<pts.length;i++){acc+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(acc-last<17)continue;const [x,z,tx,tz]=pts[i];const [px,pz]=inward(x,z,tx,tz,0.9);if(!inDeck(px,pz,0.4))continue;last=acc;tLamp(px,pz,Math.atan2(tz,-tx)+Math.PI/2);}
  {const [x,z]=toW(1.5,34);if(inDeck(x,z,1))tLamp(x,z,DIR);}}
// 양 끝 볼라드 줄: 북쪽 앞면(관악로 쪽), 남쪽 끝(교차로 횡단보도 앞)
{const north=[[-246.2,-515.2],[-244.6,-518.6],[-242.2,-520.6],[-237.6,-522.6],[-220,-527]];let n=0;for(const [x,z,tx,tz] of along(north,1.8,null)){const [px,pz]=inward(x,z,tx,tz,0.7);if(inDeck(px,pz,0.3)){bollard(px,pz);n++;}}
  for(let s=0;s<=1.0001;s+=1/7){const x=-223.2+s*(-210.5+223.2),z=-433.5+s*(-431.4+433.5);if(pip(x,z,GP)&&Math.hypot(x-STOP1A[0],z-STOP1A[1])>2.8){bollard(x,z);n++;}}
  ST.bollards=n;}
/* 아치 안쪽 삼각면의 짙은 파란 판(행사 현수막 자리): 두 보 사이 가운데 깊이, 안쪽 꼭짓점 아래에 붙음. 바닥 천창은 사진에서 이것이 비친 것이라 두지 않음 */
{const yb=4.8,yt=INF*K-0.02,xb=INF-yb/K;const sh=new T.Shape();sh.moveTo(-xb,yb);sh.lineTo(xb,yb);sh.lineTo(0,yt);sh.closePath();
  const ex=new T.ExtrudeGeometry(sh,{depth:0.16,bevelEnabled:false});ex.translate(0,0,-0.08);addGeo(pb,ex,gateM,"#1f3e8a");ex.dispose();
  const [bx,bz]=toW(0,0);// 아래 가장자리 강판 띠
  addGeo(pb,G_BOX,new T.Matrix4().multiplyMatrices(gateM,mat(0,yb-0.1,0)),"#aeb3b8",null,xb*2+.2,.22,.5);}
// 사진에 보이는 바닥과 같은 높이의 화강석과 배수 홈을 소품에 합친다.
// 광장 판석은 안쪽을 미리 비워서 낮은 시선에서도 수면 위로 삐져나오지 않는다.
{
  const wb=Buf(),wetA=pondFront+.31,wetB=26.32,slot=.078;
  function strip(a,b,l,r,L,R,tone){
    const buf=tone?pb:wb;
    if(tone)CC.set(tone);
    for(const [u,v] of [[l,a],[L,b],[R,b],[l,a],[R,b],[r,a]]){
      const [x,z]=toW(u,v);
      buf.p.push(x,deckY(x,z)+.003,z);buf.n.push(0,1,0);
      if(tone)buf.c.push(CC.r,CC.g,CC.b);else buf.u.push(u/3,v/3);
    }
  }
  const row=(a,b,inset,c)=>{const w=pondHalf(a)-inset,W=pondHalf(b)-inset;strip(a,b,-w,w,-W,W,c);};
  const sides=(a,b,lo,hi,c)=>{
    const u=pondHalf(a),v=pondHalf(b);
    strip(a,b,u-hi,u-lo,v-hi,v-lo,c);strip(a,b,lo-u,hi-u,lo-v,hi-v,c);
  };
  const rail="#48525c",edge="#9ea5a7",grit="#878b8c";
  row(pondFront,pondFront+slot,0,rail);
  row(pondEnd-slot,pondEnd,0,rail);
  for(let i=0;i<10;i++){
    const at=k=>pondFront+slot+(pondEnd-pondFront-2*slot)*k/10;
    const a=at(i),b=at(i+1);
    sides(a,b,0,.017,edge);sides(a,b-.03,.017,slot,rail);
    sides(b-.03,b,.017,slot,edge);
  }
  row(pondFront+slot,wetA,slot,grit);
  for(let i=0;i<6;i++){
    const a=wetA+(wetB-wetA)*i/6,b=wetA+(wetB-wetA)*(i+1)/6;
    sides(a,b-.012,slot,.31,i%2?"#969998":"#909394");
    sides(b-.012,b,slot,.31,rail);
    row(a,b,.31,null);
  }
  // 삼각형의 좁은 끝은 물을 담지 않는 돌이다.
  const tail=pondEnd-slot;
  for(let i=0;i<3;i++){
    const a=wetB+(tail-wetB)*i/3,b=wetB+(tail-wetB)*(i+1)/3;
    row(a,a+.012,slot,rail);
    row(a+.012,b,slot,i===2?edge:grit);
  }
  // 정문 앞면에 반사광이 닿는 위치를 구한다. 별도 카메라나 반사 그림을 만들지 않는다.
  mWater.customProgramCacheKey=()=>"gplaza-pond";
  mWater.onBeforeCompile=sh=>{
    sh.uniforms.uPondNight=gateUplightU.uNight;
    sh.vertexShader="varying vec3 vPool;\n"+sh.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nvPool=(modelMatrix*vec4(transformed,1.)).xyz;");
    sh.fragmentShader="varying vec3 vPool;uniform float uPondNight;\n"+sh.fragmentShader.replace("#include <opaque_fragment>",`
      {
        mat2 axis=mat2(${EX},${NX},${EZ},${NZ});
        vec2 uvM=axis*(vPool.xz-vec2(${GATE[0]},${GATE[1]}));
        vec3 look=vPool-cameraPosition;
        vec3 up=inverseTransformDirection(normal,viewMatrix);
        vec3 ray=reflect(look,normalize(vec3(up.x*.28,1.,up.z*.28)));
        vec2 dir=axis*ray.xz;
        float grazing=1.-clamp(abs(normalize(look).y),0.,1.);
        vec3 reflection=vec3(.19,.32,.46);
        if(dir.y<-.05){
          float t=(uvM.y-${(DEP*.5).toFixed(3)})/(-dir.y);
          vec2 hit=vec2(uvM.x+dir.x*t,vPool.y-${Y0.toFixed(3)}+ray.y*t);
          float roof=(${OUTF.toFixed(3)}-abs(hit.x))*${K};
          float inside=roof-${(K*HW).toFixed(4)};
          float beam=min(min(roof-hit.y,hit.y-inside),hit.y);
          float panel=min(inside-hit.y,hit.y-4.8);
          reflection=mix(reflection,vec3(.04,.09,.23),smoothstep(-.09,.09,panel));
          reflection=mix(reflection,vec3(.88,.89,.89),smoothstep(-.09,.09,beam));
        }
        float sheen=.025+.76*grazing*grazing*grazing;
        vec2 joints=abs(fract(vec2(uvM.x,uvM.y-${wetA.toFixed(3)})/1.18+.5)-.5);
        float stone=smoothstep(.001,.008,min(joints.x,joints.y));
        outgoingLight=mix(outgoingLight*(.57+.43*stone),reflection*(1.-.91*uPondNight),sheen);
      }
      #include <opaque_fragment>`);
  };
  const wm=new T.Mesh(bufGeo(wb),mWater);wm.name="gplaza-pond";wm.receiveShadow=true;let lastT=performance.now();
  wm.onBeforeRender=()=>{const n=performance.now(),dt=Math.min(0.1,(n-lastT)/1000);lastT=n;RIP.offset.x+=dt*0.012;RIP.offset.y+=dt*0.007;};root.add(wm);API.pond=wm;
}
/* 2022 정문 광장 리뉴얼 상징 '지식인 의자' (샤 앞 북쪽 포토존 석조 의자) + 샤 바닥 매립 업라이트 조명 (추가 그리기 호출 0) */
{const [cx,cz]=toW(0,-11.2);if(inDeck(cx,cz,0.6)){const cy=deckY(cx,cz);
  // 해안건축의 옆모습 사진을 기준으로 좌판과 등받이가 한 돌에서 이어진다.
  // 가로축은 정문 바깥 방향, 아래의 얕은 반원은 실제로 뚫어 둔다.
  const cut=new T.Shape();
  cut.moveTo(.242,.009);cut.lineTo(.328,.344);
  cut.quadraticCurveTo(.331,.364,.309,.367);cut.lineTo(-.097,.371);
  cut.quadraticCurveTo(-.124,.371,-.13,.409);
  cut.lineTo(-.198,1.075);cut.quadraticCurveTo(-.201,1.092,-.217,1.092);
  cut.lineTo(-.332,1.092);cut.lineTo(-.278,.396);cut.lineTo(-.308,.009);
  cut.lineTo(-.152,.009);cut.quadraticCurveTo(-.089,.085,.008,.078);
  cut.quadraticCurveTo(.091,.075,.091,.009);cut.closePath();
  const chair=new T.ExtrudeGeometry(cut,{depth:.484,bevelSegments:1,bevelThickness:.008,bevelSize:.008,curveSegments:3});
  chair.translate(0,0,-.242).rotateY(Math.PI/2);
  const first=pb.p.length;
  addGeo(pb,chair,mat(cx,cy,cz,DIR),"#abb0b1");chair.dispose();
  // 아랫단의 그늘은 기존 정점색에 넣어 따로 그리지 않는다.
  for(let i=first;i<pb.p.length;i+=3){
    const shade=Math.min(1,.72+Math.max(0,pb.p[i+1]-cy)*1.12);
    pb.c[i]*=shade;pb.c[i+1]*=shade;pb.c[i+2]*=shade;
  }
  decal(db,cx,cz,NX,NZ,-EX,-EZ,3.24,1.05,(u,v)=>ruv(RECT.leaf,u,v),(x,z)=>deckY(x,z)+.012,2);
  contact(cx,cz,1.03,1.12,true);
  ST.chair=[+cx.toFixed(1),+cz.toFixed(1)];}
  // 매립등의 렌즈가 강판 받침과 뒤쪽 기둥 밖으로 드러나게 한다.
  const footClearance=(HW+1.4)/2+0.45;
  for(const [lx,lz] of [[-FOOT+footClearance,-1.3],[-FOOT+footClearance,1.3],[FOOT-footClearance,-1.3],[FOOT-footClearance,1.3],[-FOOT,4.32],[FOOT+footClearance,0]]){
    const [ux,uz]=toW(lx,lz),uy=deckY(ux,uz);
    contact(ux,uz,1.55,1.55,true);
    cyl(pb,"#454a4f",ux,uy+0.02,uz,0.22,0.04,G_CYL);cyl(pb,"#f7ebd2",ux,uy+0.042,uz,0.15,0.012,G_CYL);}}
/* 진입로: 가운데 선 찾기(OSM 390), 건너편 인도 소품, 노면 표시 */
let road=null;{const D0=G.D;for(const r of (D0&&D0.r)||[]){if(!r.p||r.p.length<4)continue;if(r.p.some(p=>Math.hypot(p[0]+254.4,p[1]+494.5)<0.6)&&r.p.some(p=>Math.hypot(p[0]+251,p[1]+472.9)<0.6)){road=r;break;}}}
const roadPts=[];if(road){const P=road.p.filter(p=>p[1]<=-423.9&&p[1]>-530);// 광장 옆 구간
  for(let i=0;i<P.length-1;i++){const a=P[i],c=P[i+1],L=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.max(1,Math.round(L/1.5));for(let k=0;k<n;k++){const t=k/n;roadPts.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}}if(P.length)roadPts.push(P[P.length-1]);}
// 진행 방향(북쪽)과 동쪽 법선
const frameAt=i=>{const a=roadPts[Math.max(0,i-1)],c=roadPts[Math.min(roadPts.length-1,i+1)];let tx=c[0]-a[0],tz=c[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;if(tz>0){tx=-tx;tz=-tz;}let ex=-tz,ez=tx;if(ex<0){ex=-ex;ez=-ez;}return {tx,tz,ex,ez};};
let HALF=7;if(R&&roadPts.length){const m=roadPts[Math.floor(roadPts.length/2)];const ra=R.roadAt(m[0],m[1]);if(ra&&ra.half>3&&ra.half<10)HALF=ra.half;}ST.roadHalf=HALF;
if(roadPts.length>3){
  // 서울대사람들 70호 항공사진(people.snu.ac.kr/70/10). 두 출구 차로의 가운데에
  // 흰 갈매기표를 놓고, 행선지 글씨가 들어가는 구간은 색 띠를 비운다.
  const lane=HALF/2,paintY=(x,z)=>roadY(x,z)+.018,whiteY=(x,z)=>roadY(x,z)+.024;
  const stations=[0];for(let i=1;i<roadPts.length;i++)stations.push(stations[i-1]+Math.hypot(roadPts[i][0]-roadPts[i-1][0],roadPts[i][1]-roadPts[i-1][1]));
  function atZ(z){
    const i=roadPts.findIndex(p=>p[1]>=z);
    if(i<=0)return i===0?0:stations.at(-1);
    const t=(z-roadPts[i-1][1])/(roadPts[i][1]-roadPts[i-1][1]);
    return stations[i-1]+t*(stations[i]-stations[i-1]);
  }
  function sample(d,off){
    let i=1;while(i<stations.length-1&&stations[i]<d)i++;
    const t=(d-stations[i-1])/(stations[i]-stations[i-1]),a=roadPts[i-1],b=roadPts[i],f=frameAt(i-1),g=frameAt(i);
    let ex=f.ex+t*(g.ex-f.ex),ez=f.ez+t*(g.ez-f.ez);const l=Math.hypot(ex,ez);ex/=l;ez/=l;
    return {x:a[0]+t*(b[0]-a[0])+off*ex,z:a[1]+t*(b[1]-a[1])+off*ez,ex,ez,tx:ez,tz:-ex};
  }
  const origins=[atZ(-488),atZ(-466),atZ(-433)],end=atZ(-427.8);
  for(const [off,sw,near,lines] of [[lane*.5,3,RECT.t1,[RECT.sillim]],[lane*1.5,4,RECT.t2,[RECT.snu,RECT.station]]]){
    for(const [k,d] of origins.entries()){
      const labels=k===0?[near]:lines;
      const gap=labels.length*1.05+.35;
      const begin=d+gap,finish=k<2?origins[k+1]-(lines.length*1.05+.35):end;
      if(finish>begin){
        const pts=[],n=Math.ceil((finish-begin)/1.25);
        for(let i=0;i<=n;i++){const p=sample(begin+(finish-begin)*i/n,off);pts.push([p.x,p.z]);}
        stripe(db,pts,.40,sw,paintY);
        for(let j=begin+.72;j<finish-.32;j+=3.3){
          const p=sample(j,off);
          const chevron=[[-.155,-.20],[0,.15],[.155,-.20]].map(([u,v])=>[p.x+p.ex*u+p.tx*v,p.z+p.ez*u+p.tz*v]);
          stripe(db,chevron,.075,1,whiteY);
        }
      }
      for(const [i,rect] of labels.entries()){
        const p=sample(d+(i-(labels.length-1)/2)*1.68,off);
        decal(db,p.x,p.z,p.ex,p.ez,p.tx,p.tz,Math.min(lane*.88,rect[2]/256*.89),1.8,(s,t)=>ruv(rect,s,t),whiteY,3);
      }
    }
  }
  // 건너편(서쪽) 인도: 주황 콘, 짙은 회색 T자 가로등 셋(로드뷰 2026-08 에서 잰 자리). 초록 안전 조형물은 dressing/z01 이 놓고, 정류장 지붕은 이 구간에 없다
  let nc=0;for(let i=5;i<roadPts.length;i+=6){const p2=roadPts[i];if(p2[1]>-448)break;const fr=frameAt(i);
    const x=p2[0]-fr.ex*(HALF-0.25),z=p2[1]-fr.ez*(HALF-0.25);const y=roadY(x,z);cyl(pb,"#ef6a1c",x,y+0.33,z,0.17,0.62,G_CONE);cyl(pb,"#f4f4f0",x,y+0.42,z,0.115,0.09);box(pb,"#2a2a2a",x,y+0.02,z,0.42,0.04,0.42);nc++;}
  ST.cones=nc;
  for(const zz of [-500,-466.3,-430.5]){let si=0,sdd=1e9;roadPts.forEach((p,i)=>{const d=Math.abs(p[1]-zz);if(d<sdd){sdd=d;si=i;}});const p3=roadPts[si],fr=frameAt(si);
    const x=p3[0]-fr.ex*(HALF+1.0),z=p3[1]-fr.ez*(HALF+1.0);tLamp(x,z,Math.atan2(-fr.ez,fr.ex),roadY(x,z));}}
/* 바닥 인레이(데칼): 교표, 잎, 다리 발치 바닥 틀 */
{// 교표: 다리 사이 캠퍼스 쪽, 연못 앞. 북쪽(정문 밖)에서 볼 때 바로 읽힘: 그림 오른쪽 = 서쪽(-X), 그림 위 = 남쪽(+Z)
  const EZc=10.6,EW=11.2;const [cx,cz]=toW(0,EZc);const eb=Buf();decal(eb,cx,cz,-EX,-EZ,NX,NZ,EW,EW,(s2,t2)=>[s2,t2],(x,z)=>deckY(x,z)+0.014,4);
  const em=new T.Mesh(bufGeo(eb),mEmb);em.name="gplaza-emblem";em.renderOrder=3;em.receiveShadow=true;root.add(em);ST.mark=[+cx.toFixed(1),+cz.toFixed(1),EW];
  // 광장 사진에서 조형물 앞뒤의 큰 판석 구획은 보행 방향을 가로지른다.
  const local=GP.map(([x,z])=>[(x-GATE[0])*EX+(z-GATE[1])*EZ,(x-GATE[0])*NX+(z-GATE[1])*NZ]);
  for(const v of [-23,-12,-4,5,16.55,29,41,53]){
    const ends=[];
    for(let i=0;i<local.length;i++){
      const a=local[i],b=local[(i+1)%local.length];
      if((a[1]>v)!==(b[1]>v))ends.push(a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]));
    }
    ends.sort((a,b)=>a-b);
    for(let i=1;i<ends.length;i+=2)stripe(db,[toW(ends[i-1]+.12,v),toW(ends[i]-.12,v)],.085,0,(x,z)=>deckY(x,z)+.009);
  }
  // 다리 발치 바닥 틀(회색 선)
  for(const s of [-1,1]){const fx=s*FOOT;const c=[[fx-3.5,-3.5],[fx+3.5,-3.5],[fx+3.5,3.5+(s<0?1.2:0)],[fx-3.5,3.5+(s<0?1.2:0)],[fx-3.5,-3.5]].map(([a,b2])=>toW(a,b2));stripe(db,c,0.12,0,(x,z)=>deckY(x,z)+0.012);}
  // 월계수 잎: 교표에서 바깥으로 뻗어 흩날림(가까울수록 촘촘, 멀수록 듬성, 잎끝이 바깥을 향함)
  const avoid=(lx,lz)=>(Math.abs(lx)<5.9&&lz>4.8&&lz<16.4)||(lz>pondFront-1&&lz<pondEnd+1&&Math.abs(lx)<pondHalf(lz)+1.05)||(Math.abs(Math.abs(lx)-FOOT)<4.0&&lz>-3.8&&lz<5.0)||(lx<-5.5&&lx>-10.4&&lz>0&&lz<5.4)||(Math.abs(lx)<2.0&&lz>-13.2&&lz<-9.2);
  const placed=[];let nl=0;
  for(let i=0;i<2200&&nl<170;i++){const th=rnd()*Math.PI*2,u=rnd();const r=6.2+46*Math.pow(u,2.1);// 가까운 쪽에 몰림
    const lx=Math.cos(th)*r,lz=EZc+Math.sin(th)*r*1.05;if(avoid(lx,lz))continue;const [x,z]=toW(lx,lz);if(!inDeck(x,z,1.4))continue;if(edgeDist(x,z,GP)<3.4&&x>-226)continue;
    const sc=1.05-Math.min(0.35,r/120)+rnd()*0.25,minD=1.1+r*0.05;if(placed.some(q=>Math.hypot(q[0]-x,q[1]-z)<minD))continue;placed.push([x,z]);
    const a=Math.atan2(lz-EZc,lx)+(rnd()-0.5)*0.7;// 바깥 방사 + 흔들림
    const dlx=Math.cos(a),dlz=Math.sin(a);const ux=dlx*EX+dlz*NX,uz=dlx*EZ+dlz*NZ;// 조형물 좌표 → 세계 방향
    decal(db,x,z,ux,uz,-uz,ux,1.5*sc,0.75*sc,(s2,t2)=>ruv(RECT.leaf,s2,t2),(xx,zz)=>deckY(xx,zz)+0.01,1);nl++;}
  ST.leaves=nl;}

{const m=new T.Mesh(bufGeo(pb),mProp);m.castShadow=true;m.receiveShadow=true;m.name="gplaza-props";root.add(m);API.props=m;}
{const m=new T.Mesh(bufGeo(gb),mGlass);m.name="gplaza-glass";root.add(m);}
const decalMesh=new T.Mesh(bufGeo(db),mDecal);decalMesh.name="gplaza-decal";decalMesh.renderOrder=2;decalMesh.receiveShadow=true;root.add(decalMesh);
ST.drawCalls=root.children.length;ST.verts=root.children.reduce((a,m)=>a+m.geometry.attributes.position.count,0);

/* ═════ 3) 정리: 옛 정문, 랜드마크 광장 묶음, 광장 안 작은 고정 소품 ═════ */
// 옛 정문 모델(assets.js, GLB 또는 코드 모델): ASSETS.gate, 없으면 정문 25m 안의 높은(8~45m) 최상위 물체. 늦게 붙을 수 있어 정리 때마다 다시 본다
function hideGate(o){
  if(!o||o.userData.gplazaHidden)return;
  o.visible=false;o.userData.gplazaHidden=1;ST.oldGate=(ST.oldGate||0)+1;
}
hideGate(window.ASSETS?.gate);
// The gate can finish before the shared landmark queue on a slow boot.
// Retire only the fallback once the dedicated plaza is ready in either order.
function retireFallback(){
  const group=window.Landmarks?._dbg?.LMS?.find(s=>s.id==="gateplaza")?.g;
  if(group?.parent){group.parent.remove(group);ST.landmarkGroup="removed";}
}
if(window.Landmarks?.ready)retireFallback();
else if(!window.Landmarks?.off)addEventListener("landmarks:ready",retireFallback,{once:true});
// These membership checks must not keep detached props or characters alive.
const PROT=new WeakSet();try{for(const n of G.npcs||[])if(n.obj)PROT.add(n.obj);for(const c of G.CATS||[])if(c.obj)PROT.add(c.obj);for(const b of G.buses||[])if(b.mesh)PROT.add(b.mesh);}catch(e){}
const COLLAPSE=/^(real-details|landmarks2|zone-assets|asset-lib|za-|zone-|clubFairTents)/;
// E로 여는 캠퍼스 안내도는 장식 정리 대상에서 제외한다.
const SKIPTOP=o=>o===root||/^(roads|landmarks|gate-plaza|gate-mapboard)$/.test(o.name||"")||o.isLight||o.isCamera;
const lastPos=new WeakMap();const box3=new T.Box3(),m4=new T.Matrix4(),ZERO=new T.Matrix4().makeScale(0,0,0);let groundMesh=null;
scene.traverse(o=>{if(!groundMesh&&o.isMesh&&o.geometry&&o.geometry.type==="PlaneGeometry"&&o.geometry.parameters.width>800)groundMesh=o;});
function protectedObj(o){let p=o;while(p&&p!==scene){if(PROT.has(p))return true;p=p.parent;}return false;}
// Large batches arrive after play starts. Calculate missing static bounds in pieces and
// publish them only once complete. Keep Three's specialized GPU/morph bounds handling.
// Re-read at the start of each slice. A real edit between slices can
// replace the backing array. Only use raw values for ordinary xyz.
function matrixView(o){
  if(o.getMatrixAt===T.InstancedMesh.prototype.getMatrixAt)return window.MemDiet?.batchView?.(o.instanceMatrix);
}
function* geometryBounds(g){
  if(g.boundingBox)return g.boundingBox;
  const p=g.attributes.position,diet=window.MemDiet;
  const raw=p?.isBufferAttribute&&p.itemSize===3&&!p.normalized&&!p.isFloat16BufferAttribute&&diet?.batchView;
  if(p&&!p.isGLBufferAttribute&&!g.morphAttributes.position&&(p.count>1024||raw&&diet.slim?.(p))){
    const bounds=new T.Box3(),v=new T.Vector3(),version=p.version;
    let xyz;
    for(let i=0;i<p.count;i++){
      if(i%512===0){
        if(p.count>1024)yield;
        if(g.boundingBox||p!==g.attributes.position||p.version!==version)break;
        if(raw)xyz=diet.batchView(p);
      }
      bounds.expandByPoint(xyz?v.fromArray(xyz,i*3):v.fromBufferAttribute(p,i));
    }
    if(!g.boundingBox&&p===g.attributes.position&&p.version===version)g.boundingBox=bounds;
  }
  if(!g.boundingBox)g.computeBoundingBox();
  return g.boundingBox;
}
function* boundsUntil(objects,reject){
  const bounds=new T.Box3();
  for(const o of objects){
    if(!o.geometry)continue;
    yield;
    o.updateWorldMatrix(true,false);
    if(o.boundingBox!==undefined){
      if(!o.boundingBox){
        const g=yield* geometryBounds(o.geometry);
        if(o.isInstancedMesh){
          const instanceBounds=new T.Box3(),count=o.count,attr=o.instanceMatrix,version=attr.version;
          let matrices;
          for(let i=0;i<count;i++){
            if(i%64===0){
              yield;
              if(o.count!==count||o.instanceMatrix!==attr||attr.version!==version)return;
              matrices=matrixView(o);
            }
            if(matrices)m4.fromArray(matrices,i*16);else o.getMatrixAt(i,m4);
            instanceBounds.union(box3.copy(g).applyMatrix4(m4));
          }
          if(o.count!==count||o.instanceMatrix!==attr||attr.version!==version)return;
          if(!o.boundingBox)o.boundingBox=instanceBounds;
        }else o.computeBoundingBox();
      }
      box3.copy(o.boundingBox);
    }else box3.copy(yield* geometryBounds(o.geometry));
    bounds.union(box3.applyMatrix4(o.matrixWorld));
    if(reject(bounds))return;
  }
  if(!bounds.isEmpty())return bounds;
}
function* checkGate(top,objects){
  if(top.userData.gplazaHidden||top.isSprite||/^(roads|landmarks)/.test(top.name||""))return;
  if(!top.isGroup&&!top.isMesh&&top.type!=="Object3D")return;
  // A candidate is <45m wide with its centre <25m from the gate. Once any part
  // is outside this square, visiting the rest of that subtree cannot make it fit.
  const bounds=yield* boundsUntil(objects,b=>b.min.x<GATE[0]-47.5||b.max.x>GATE[0]+47.5||
    b.min.z<GATE[1]-47.5||b.max.z>GATE[1]+47.5||b.max.y-b.min.y>=45);
  if(!bounds)return;
  const h=bounds.max.y-bounds.min.y,w=Math.max(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z);
  const cx=(bounds.min.x+bounds.max.x)/2,cz=(bounds.min.z+bounds.max.z)/2;
  if(h>8&&h<45&&w<45&&Math.hypot(cx-GATE[0],cz-GATE[1])<25)hideGate(top);
}
function* filterTris(mesh,yTop){const g=mesh.geometry,P=g.attributes.position;if(!P)return 0;const mw=mesh.matrixWorld.clone();let n=0;const v=new T.Vector3();
  const cen=(a,b,c)=>{v.set((P.getX(a)+P.getX(b)+P.getX(c))/3,(P.getY(a)+P.getY(b)+P.getY(c))/3,(P.getZ(a)+P.getZ(b)+P.getZ(c))/3).applyMatrix4(mw);return v;};
  if(g.index){
    const index=g.index,I=index.array,version=index.version,removed=[];
    for(let t=0;t<I.length;t+=3){
      if(t%768===0)yield;
      const c=cen(I[t],I[t+1],I[t+2]);
      if(inDeck(c.x,c.z,0.6)&&c.y<yTop)removed.push(t);
    }
    n=removed.length;
    if(n){
      const keep=new I.constructor(I.length-3*n);
      let src=0,dst=0;
      for(let i=0;i<n;i++){
        if(i%512===0)yield;
        const end=removed[i];
        keep.set(I.subarray(src,end),dst);dst+=end-src;src=end+3;
      }
      keep.set(I.subarray(src),dst);
      if(g.index!==index||index.version!==version||mesh.geometry!==g)return 0;
      g.setIndex(new T.BufferAttribute(keep,1));
    }
  }
  else{for(let t=0;t<P.count;t+=3){
    if(t%768===0)yield;
    const c=cen(t,t+1,t+2);if(inDeck(c.x,c.z,0.25)&&c.y<yTop){for(let k=1;k<3;k++)P.setXYZ(t+k,P.getX(t),P.getY(t),P.getZ(t));n++;}}if(n)P.needsUpdate=true;}
  return n;}
let sweepN=0;
// 사람과 동물은 치우지 않는다. 정문에 가만히 서 있으면 뼈에 붙은 머리카락, 얼굴, 가방이 옛 소품으로 잡혀 숨겨졌다(머리가 민머리가 되던 문제)
const living=(top,objects)=>top===G.P?.obj||(G.npcs||[]).some(n=>n?.obj===top)||objects.some(o=>o.isBone||o.isSkinnedMesh||o.userData.koop||o.name==="koop-player");
function* sweep(list){if(API.error)return;sweepN++;let hid=0,zer=0,tri=0;
  for(const top of list){
    if(top.parent!==scene||SKIPTOP(top))continue;
    yield;
    const objects=[];top.traverse(o=>objects.push(o));
    if(living(top,objects))continue;
    yield* checkGate(top,objects);
    let small;
    for(const o of objects){
      if(!o.isMesh||o===groundMesh||o.isSkinnedMesh||!o.visible)continue;
      const g=o.geometry;if(!g?.attributes.position)continue;
      yield;
      o.updateWorldMatrix(true,false);
      const bb=yield* geometryBounds(g);
      if(o.geometry!==g||!o.visible)continue;
      if(o.isInstancedMesh){if(o.instanceMatrix.usage===T.DynamicDrawUsage||protectedObj(o))continue;let ch=false;
        const isVeg=/^veg-/.test(o.name||"");
        const maxSpan=isVeg?18:12;
        let matrices;
        for(let i=0;i<o.count;i++){
          if(i%64===0){yield;matrices=matrixView(o);}
          if(matrices)m4.fromArray(matrices,i*16);else o.getMatrixAt(i,m4);
          const e=m4.elements;if(Math.abs(e[0])+Math.abs(e[5])+Math.abs(e[10])<1e-6)continue;m4.premultiply(o.matrixWorld);box3.copy(bb).applyMatrix4(m4);
          const x=(box3.min.x+box3.max.x)/2,z=(box3.min.z+box3.max.z)/2;if(box3.max.x-box3.min.x>maxSpan||box3.max.z-box3.min.z>maxSpan||box3.max.y-box3.min.y>16)continue;
          const hit=isVeg?(x>=BB[0]-3&&x<=BB[2]+3&&z>=BB[1]-3&&z<=BB[3]+3&&(pip(x,z,GP)||edgeDist(x,z,GP)<2.5)):inDeck(x,z,0.15);
          if(!hit)continue;
          o.setMatrixAt(i,ZERO);ch=true;zer++;}
        if(ch)o.instanceMatrix.needsUpdate=true;
        continue;}
      box3.copy(bb).applyMatrix4(o.matrixWorld);const w=box3.max.x-box3.min.x,d=box3.max.z-box3.min.z,h=box3.max.y-box3.min.y;
      if(w<10&&d<10&&h<16){const x=(box3.min.x+box3.max.x)/2,z=(box3.min.z+box3.max.z)/2;if(!inDeck(x,z,0.15)||protectedObj(o))continue;
        if(top!==o&&top.children.length>=3){
          if(small===undefined){
            const bounds=yield* boundsUntil(objects,b=>b.max.y-b.min.y>=2.3||b.max.x-b.min.x>=1.3||b.max.z-b.min.z>=1.3);
            small=!!bounds&&bounds.max.y-bounds.min.y>0.3;
          }
          if(small)continue;
        }
        const k=x.toFixed(2)+","+z.toFixed(2),prev=lastPos.get(o);lastPos.set(o,k);if(prev!==k)continue;
        o.visible=false;o.userData.gplazaHidden=1;hid++;if(API.hidden.length<80)API.hidden.push((top.name||"?")+"/"+(o.name||o.geometry.type)+"@"+k);continue;}
      if(box3.max.x<BB[0]||box3.min.x>BB[2]||box3.max.z<BB[1]||box3.min.z>BB[3])continue;
      if(COLLAPSE.test(top.name)||COLLAPSE.test(o.name)||(o.parent&&COLLAPSE.test(o.parent.name)))tri+=yield* filterTris(o,Y0+14);
    }
  }
  if(R?._dbg?.root&&!API._swk){API._swk=1;const sidewalks=[];R._dbg.root.traverse(o=>{if(o.isMesh&&o.name==="roads-sidewalk")sidewalks.push(o);});
    for(const o of sidewalks){
      o.updateWorldMatrix(true,false);
      // 도로 생성 때 계산한 외곽만 본다. 정문에서 먼 보도의 압축 정점까지 열지 않는다.
      const g=o.geometry;
      if(g.boundingBox||g.boundingSphere){
        if(g.boundingBox)box3.copy(g.boundingBox);else g.boundingSphere.getBoundingBox(box3);
        box3.applyMatrix4(o.matrixWorld);
        if(box3.max.x<BB[0]||box3.min.x>BB[2]||box3.max.z<BB[1]||box3.min.z>BB[3])continue;
      }
      tri+=yield* filterTris(o,Y0+3);
    }
  }
  ST.sweeps=sweepN;ST.hiddenMeshes=(ST.hiddenMeshes||0)+hid;ST.zeroedInstances=(ST.zeroedInstances||0)+zer;ST.collapsedTris=(ST.collapsedTris||0)+tri;
}
// Keep sweeps in order: hiding a small prop requires observing it stationary twice.
const pendingSweeps=[];let currentSweep=null;
function scheduleSweep(list){
  hideGate(window.ASSETS?.gate);
  pendingSweeps.push(list||scene.children.slice());
  if(currentSweep)return;
  currentSweep=sweep(pendingSweeps.shift());
  function advance(deadline){
    do{
      try{if(!currentSweep.next().done)continue;}catch(e){console.warn("[GATE-PLAZA] sweep",e);}
      currentSweep=pendingSweeps.length?sweep(pendingSweeps.shift()):null;
      if(!currentSweep)return true;
    }while(performance.now()<deadline);
    return false;
  }
  if(window.BuildQueue?.slices)BuildQueue.slices("GATE-PLAZA.cleanup",advance);else advance(Infinity);
}
scheduleSweep();for(const ms of [3000,10000,24000,50000,120000])setTimeout(()=>scheduleSweep(),ms);
// 늦게 붙는 것(정문 GLB, details.js 안내도 등 ASSETS.gate 를 기다리는 소품): 새 최상위 물체만 1초마다 보고, 두 번 연속 같은 자리면 숨김. 5분까지
{const seen=new WeakSet(scene.children);let pend=[];const t1=performance.now();const iv=setInterval(()=>{try{
  const fresh=scene.children.filter(o=>!seen.has(o));for(const o of fresh)seen.add(o);const list=pend.concat(fresh);pend=fresh;
  if(list.length)scheduleSweep(list);else hideGate(window.ASSETS?.gate);
  if(performance.now()-t1>300000)clearInterval(iv);}catch(e){}},1000);}
let beSea=null;setInterval(()=>{const s=window.FlowerBeds?.stats?.season;if(s&&s!==beSea){beSea=s;if(sweepN>1)scheduleSweep();}},3000);

/* ═════ 4) 거리별 숨김: 일반 시야 거리(데스크톱 700m, 휴대폰, 저사양 450m) 안에서는 아무 부품도 숨기지 않는다 ═════ */
const C0=[-228,-475];const LOWQ=/[?&]gfx=low/.test(location.search)||!!window.__isMobile;const FAR=LOWQ?450:700;
if(LOWQ){mSteel.metalness=0.12;mGlass.roughness=0.2;}
const loader=new T.TextureLoader();
let finishesRequested=false;
function loadFinishes(){
  finishesRequested=true;
  const aniso=Math.min(8,G.renderer.capabilities.getMaxAnisotropy());
  function attach(material,slot,file,repeatX,repeatY){
    loader.load("tex/"+file,texture=>{
      texture.wrapS=texture.wrapT=T.RepeatWrapping;
      texture.repeat.set(repeatX,repeatY);
      texture.anisotropy=aniso;
      if(slot==="map")texture.colorSpace=T.SRGBColorSpace;
      const previous=material[slot];
      material[slot]=texture;material.needsUpdate=true;
      if(previous)previous.dispose();
    });
  }
  // 4m 바닥 UV 한 칸에 돌 다섯 장. 보행 방향으로 짧은 판석 비례.
  window.TEXTURES.pavingGranite(G.renderer).plazaReady.then(texture=>{
    if(texture){mDeck.map=texture;mDeck.needsUpdate=true;} // PAVE is still used at the gatehouse.
  });
  attach(mSteel,"map","gate-steel.jpg",1,1);
  if(!LOWQ){
    mDeck.normalScale.set(0.38,0.38);
    mSteel.normalScale.set(0.55,0.55);
    attach(mDeck,"normalMap","gate-granite-normal.jpg",1,1.6);
    attach(mSteel,"normalMap","gate-steel-normal.jpg",1,1);
  }
}
function lod(){
  const c=G.camera.position,d=Math.hypot(c.x-C0[0],c.z-C0[1]);
  root.visible=!(G.P&&G.P.inside)&&d<FAR;
  if(root.visible&&d<130&&!finishesRequested)loadFinishes();
  const nk=G.MATS&&G.MATS.brick&&G.MATS.brick[1]?Math.min(1,G.MATS.brick[1].emissiveIntensity/0.75):0;
  gateUplightU.uNight.value=nk;mWater.emissiveIntensity=nk*0.45;}
lod();setInterval(()=>{try{lod();}catch(e){}},400);
// Match the paving once it is visible. Keep the bus stop and curb on the road surface.
API.walkHeight=(x,z)=>inParkCourt(x,z)?parkLevel(x,z):
  inDeck(x,z)?deckY(x,z)+pineSeat(x,z):
  x>=-213.75&&x<=-212&&z>=HZ&&z<=HZ+HR&&x>=parkEdge(z)-.4?deckY(x,z):null;
ST.ms=Math.round(performance.now()-tb);API._atlas=ATL.image;API.ready=true;
console.log("[GATE-PLAZA] ready",JSON.stringify(ST));
try{dispatchEvent(new CustomEvent("gateplaza:ready",{detail:ST}));}catch(e){}
}
})();
;/* 옛 정문 모델이 늦게 붙는 경우(assets.js attach가 이 파일 정리보다 늦음)까지 막기: 3분 동안 2초마다 ASSETS.gate를 찾아 숨긴다 */
(function(){if(/[?&]gplaza=0/.test(location.search))return;let n=0;const iv=setInterval(()=>{n++;try{const plaza=window.GatePlaza,g=window.ASSETS&&ASSETS.gate;if(plaza?.ready&&!plaza.error&&g&&g.visible){g.visible=false;}}catch(_){}if(n>90)clearInterval(iv);},2000);})();
