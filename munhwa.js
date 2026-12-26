/* 73동 새 문화관(뉴하우스) (munhwa.js) — 신축 건물 스레드, 2026-11-29
   2025-07-03 옛 문화관을 해체하고 착공한 새 문화관을 사용자가 준 완공 조감도(참고만, 텍스처로 쓰지 않음)를 따라 절차 모델로 짓는다.
   2026년 기본 화면은 8월 총동창신문의 현장 사진과 학내 공사 안내에 맞춘 공사장이다.
   ?munhwa=preview에서는 아래에 기록한 완공 조감도 모델을 그대로 볼 수 있다.
   완공 미리보기에서는 이름표와 건물 카드에 '2025 착공, 완공 조감도 기준'을 붙인다. Higgsfield, 사진 텍스처, 외부 모델 0.
   - 근거: 문화예술원(culture.snu.ac.kr/spaces: 900석 빈야드형 콘서트홀, 300석 블랙박스, 가변형 갤러리, 73동), 아시아경제 2025-07-03(착공식, 2028 하반기 준공 예정),
     문화예술원 뉴스레터(newhouse.stibee.com/p/45), 2021 국제설계공모 지침(대지 12,300㎡, 연면적 11,500㎡, 지하 1층 지상 3층),
     서울대뉴스 2025-07-07(설계 장윤규 건축가, 빈야드 개념 '잔디광장은 무대가 되고, 문화관은 객석이 된다', 블랙박스는 무대 쪽 전면이 열려 바깥, 로비와 이어짐).
     그래서 층층이 물러나는 테라스와 계단을 잔디 쪽 객석처럼, 가운데 큰 입구를 잔디로 열리는 블랙박스 앞 로비로 해석했다(추정).
     자세한 것은 project/memory/gwanak-buildings.md 6절 73 항목, tools/extra_buildings.json 73 _src.
   - 배치(추정): OSM landuse=construction 면(약 58x155m, 북서에서 남동으로 긴 사각형)을 대지로 본다. 로컬 좌표 u = 북서 끝에서 남동쪽, v = 남서 가장자리에서 북동쪽.
     조감도는 대운동장 쪽(북서) 위에서 남동쪽을 본 것으로 해석: 앞쪽(북서) 큰 잔디 운동장, 사선 줄무늬, 잔디 계단과 넓은 흰 계단,
     가운데 광장과 꽃 화단, 크게 뚫린 입구가 있는 입구동, 왼쪽(북동) 층층이 물러나는 흰 테라스동, 그 뒤 둥근 모서리 타원 공연장과 높은 사각 공연장(지붕 태양광),
     오른쪽(남서) 측백나무 줄과 보행로, 남동 끝 작은 별동. 땅은 북서 85m에서 남동 93m로 오르므로 잔디 쪽이 낮고 계단으로 광장에 오른다.
   - 외곽(충돌, 길찾기, 클릭)은 tools/extra_buildings.json 의 73 외곽(건물 덩어리만, 입구 파냄)을 그대로 쓴다. 여기 FP 와 같아야 한다.
   - 그리기 호출: 외피(b.mesh 재사용, 아틀라스 1장) 1 + 유리(MeshStandard, 같은 아틀라스) 1 + 바닥(잔디, 계단, 광장, 화단) 1 + 퍼걸러, 기둥, 가로등 InstancedMesh 1
     + 나무, 꽃 InstancedMesh 1 + 조명 1 = 6. 텍스처는 1024px 캔버스 아틀라스 2장(낮 색, 밤 불빛)을 모든 재질이 같이 쓴다.
     시야 거리(데스크톱 700m, 휴대폰 450m) 안에서는 아무것도 숨기지 않는다. 그 밖에서는 외피만 남긴다(실루엣과 색 유지).
   - 밤: buildings.js 와 같은 기준(G.MATS.brick[1].emissiveIntensity)으로 유리 불빛, 입구 안 불빛, 슬래브 아래 LED, 가로등.
   - 걷는 높이: Roads.lift 를 감싸 잔디, 계단, 광장, 화단을 딛는다(b303.js 와 같은 방식).
   - ?munhwa=0 이면 모델은 짓지 않는다(buildings.js 일반 생성으로 돌아감). 이름표의 착공 표시는 그대로 붙인다.
   API: window.Munhwa = { ready, off, F0, surf(x,z), local(x,z), world(u,v), stats, meshes } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.Munhwa={ready:false,off:QS.get("munhwa")==="0",stats:{}};
const PREVIEW=["preview","1"].includes(QS.get("munhwa"));
API.mode=API.off?"off":PREVIEW?"preview":"construction";
const english=window.I18N?.lang==="en";
const LABEL=english
  ? (PREVIEW?"73 Cultural Center · design preview":"73 Cultural Center · under construction")
  : (PREVIEW?"73동 문화관 (완공 조감도 미리보기)":"73동 문화관 (공사 중)");
const siteDescription=english?"The Cultural Center is under construction.":"문화관은 리모델링·증개축 공사 중입니다.";
const photoDescription=english?"This scene follows an August 2026 site photograph.":"2026년 8월 현장 사진에 기록된 모습을 재현했습니다.";
const designDescription=english?"Design preview of the future Cultural Center.":"새 문화관 완공 조감도를 바탕으로 만든 미리보기입니다.";
const opening=english?"The university plans to open the new venue in the second half of 2028.":"새 문화관은 2028년 하반기 개관 예정입니다.";
const NOTE=[PREVIEW?designDescription:siteDescription,API.mode==="construction"?photoDescription:"",opening].filter(Boolean).join(" ");
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;

/* ───────── 대지 좌표 ───────── */
const A0=[-55.3,31.9],UX=0.6919,UZ=0.7220,VX=0.7220,VZ=-0.6919;
const world=(u,v)=>[A0[0]+u*UX+v*VX,A0[1]+u*UZ+v*VZ];
const local=(x,z)=>{const dx=x-A0[0],dz=z-A0[1];return [dx*UX+dz*UZ,dx*VX+dz*VZ];};
const P3=(u,v,y)=>{const w=world(u,v);return [w[0],y,w[1]];};
const NL=(nu,ny,nv)=>[nu*UX+nv*VX,ny,nu*UZ+nv*VZ];// 로컬 법선 → 월드
API.world=world;API.local=local;
// 건물 외곽(로컬). tools/extra_buildings.json 73 과 같다
const FP=[[56,52],[56,28],[92,28],[92,21],[102,21],[102,7],[92,7],[92,0],[118,0],[118,24],[124,24],[124,2],[142,2],[142,26],[148,26],[148,52]];
const LAWN={u0:1,u1:40,v0:-3,v1:56},STEP={u0:40,u1:56,v0:-3,v1:56,w0:6,w1:22};// 잔디 운동장, 계단 띠(v w0~w1 은 흰 계단, 나머지는 잔디 계단)
const PLAZA={u0:56,u1:150,v0:-8,v1:54.5};// 북동쪽 v≈55.5 부터 옛 서비스 도로 끝과 계단(u86~125)
const SB={u0:58,u1:90,v0:23.5,v1:28};// 테라스동 옆 넓은 흰 계단(1단 옥상 정원으로)
const TIERS=[{u0:56,u1:120,v0:28,v1:52,h:5},{u0:63,u1:96,v0:31,v1:52,h:4.5},{u0:71,u1:96,v0:34,v1:52,h:4.5},{u0:80,u1:93,v0:37,v1:52,h:4.5}];
const OVAL={cu:106,cv:41,hu:14,hv:10.5,r:8,top:23};// 둥근 모서리 타원 공연장(1단 위에서 F0+top 까지)
const HALL={u0:120,u1:148,v0:26,v1:52,top:28};// 높은 사각 공연장
const ENT={u0:92,u1:118,v0:0,v1:28,pv0:7,pv1:21,pd:10,ph:7.6};// 입구동과 큰 입구(깊이 pd, 높이 ph)
const PAV={u0:124,u1:142,v0:2,v1:22};// 남동 별동
const BEDS=[{u0:58,u1:66,v0:-6.5,v1:-1.5,f:["#d42f45","#e8506a","#c0263c"]},{u0:68,u1:77,v0:-6.5,v1:-1.5,f:["#f3c41c","#f7d84a","#8c4cc4"]},
  {u0:79,u1:89,v0:-6.5,v1:-1.5,f:["#8a46c2","#a874d6","#d42f45"]},{u0:74,u1:86,v0:0.5,v1:4.5,f:["#d42f45","#f3c41c","#8a46c2"],tree:true},
  {u0:126,u1:140,v0:-6.5,v1:-2,f:["#f3c41c","#d42f45","#e8e2d8"]}];
const inR=(u,v,R)=>u>=R.u0&&u<=R.u1&&v>=R.v0&&v<=R.v1;
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])o=!o;}return o;}
const inFP=(u,v)=>pip(u,v,FP);

/* ───────── 아틀라스(1024px, 256px 칸 4x4) ───────── */
const TI={WALL:0,WHITE:1,GLASS:2,SOLAR:3,RGRASS:4,LAWN:5,PAVE:6,SOIL:7,PORTAL:8,ROOF:9,STONE:10,CONCRETE:11,SCRIM:12,HOARD:13,BANNER:14,SIGN:15};
const TS={0:[6,6],1:[4,4],2:[3,4],3:[4,2.2],4:[4,4],5:[16,16],6:[4,4],7:[2,2],8:[4,4],9:[6,6],10:[2,1],11:[5,4],12:[4,4],13:[3,3],14:[1,1],15:[1,1]};// 칸 하나가 덮는 실제 크기(m)
let sd=7303;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
function* atlas(){const N=1024,C=256;const mk=()=>{const c=document.createElement("canvas");c.translate=false;c.width=c.height=N;return [c,c.getContext("2d")];};
  const [c,g]=mk(),[ce,ge]=PREVIEW?mk():[];
  if(ge){ge.fillStyle="#000";ge.fillRect(0,0,N,N);}
  const at=i=>[(i%4)*C,Math.floor(i/4)*C];
  function* noise(x,y,n,dark,light,sz){for(let i=0;i<n;i++){if((i&511)===511)yield;g.fillStyle=rnd()<0.5?`rgba(${dark},${0.04+rnd()*0.07})`:`rgba(${light},${0.05+rnd()*0.1})`;g.fillRect(x+rnd()*C,y+rnd()*C,1+rnd()*(sz||1.6),1+rnd()*(sz||1.6));}}
  {const [x,y]=at(TI.WALL);g.fillStyle="#dccbaf";g.fillRect(x,y,C,C);// 베이지 외벽 패널(1.5m x 3m)
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){const k=rnd()*8-4;g.fillStyle=`rgba(${k>0?"255,250,240":"90,75,55"},${Math.abs(k)/100})`;g.fillRect(x+i*64,y+j*128,64,128);}
    yield* noise(x,y,2600,"90,75,55","255,252,245");g.fillStyle="rgba(120,100,75,0.35)";for(let i=0;i<4;i++)g.fillRect(x+i*64,y,2,C);for(let j=0;j<2;j++)g.fillRect(x,y+j*128,C,2);
    g.fillStyle="rgba(95,80,60,0.06)";for(let i=0;i<4;i++)g.fillRect(x+i*64+4,y+100,56,26);}
  {const [x,y]=at(TI.WHITE);g.fillStyle="#f1efe9";g.fillRect(x,y,C,C);yield* noise(x,y,1800,"110,110,105","255,255,255");g.fillStyle="rgba(120,118,110,0.18)";g.fillRect(x,y+C-3,C,3);g.fillRect(x,y,2,C);}
  {const [x,y]=at(TI.GLASS);const gr=g.createLinearGradient(0,y,0,y+C);gr.addColorStop(0,"#c3d3dc");gr.addColorStop(0.35,"#8fa6b3");gr.addColorStop(1,"#5a6d79");g.fillStyle=gr;g.fillRect(x,y,C,C);
    // 안쪽(낮에도 조금 보이는 천장, 사람 그림자)
    g.fillStyle="rgba(235,230,220,0.35)";g.fillRect(x,y+8,C,10);g.fillStyle="rgba(40,40,40,0.18)";for(let i=0;i<5;i++)g.fillRect(x+rnd()*C,y+C-70+rnd()*20,6,40);
    g.fillStyle="#e9e7e1";for(let i=0;i<2;i++)g.fillRect(x+i*128,y,6,C);g.fillRect(x,y+150,C,4);g.fillStyle="#d8d6d0";g.fillRect(x,y+C-10,C,10);
    // 밤: 판마다 밝기가 다른 실내 불빛
    for(let i=0;i<2;i++){const k=0.45+rnd()*0.55;const r=255*k,gg=(205+rnd()*30)*k,b=(140+rnd()*40)*k;if(!ge)continue;ge.fillStyle=`rgb(${r|0},${gg|0},${b|0})`;ge.fillRect(x+i*128+6,y+18,122,C-28);
      ge.fillStyle="rgba(255,240,200,0.9)";ge.fillRect(x+i*128+20,y+18,90,8);}
    if(ge){ge.fillStyle="#000";ge.fillRect(x,y+150,C,4);}}
  {const [x,y]=at(TI.SOLAR);g.fillStyle="#c9ccd0";g.fillRect(x,y,C,C);g.fillStyle="#1d2a44";g.fillRect(x+4,y+6,C-8,C-12);// 태양광 판(셀 8x4)
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){const k=rnd()*10;g.fillStyle=`rgb(${30+k|0},${46+k|0},${80+k*1.5|0})`;g.fillRect(x+6+i*31,y+9+j*59,28,55);}
    g.fillStyle="rgba(170,190,220,0.25)";g.fillRect(x+4,y+6,C-8,40);g.fillStyle="#b5b9bf";for(let i=1;i<8;i++)g.fillRect(x+5+i*31,y+6,2,C-12);}
  {const [x,y]=at(TI.RGRASS);g.fillStyle="#6d9a46";g.fillRect(x,y,C,C);for(let i=0;i<5000;i++){if((i&511)===511)yield;const k=rnd();g.fillStyle=k<0.5?`rgba(40,70,25,${0.12+rnd()*0.15})`:`rgba(170,205,110,${0.1+rnd()*0.15})`;g.fillRect(x+rnd()*C,y+rnd()*C,1,2+rnd()*3);}}
  {const [x,y]=at(TI.LAWN);for(let i=0;i<4;i++){g.fillStyle=i%2?"#679f3d":"#5a9134";g.fillRect(x+i*64,y,64,C);}// 깎은 잔디 줄(4m)
    for(let i=0;i<7000;i++){if((i&511)===511)yield;const k=rnd();g.fillStyle=k<0.5?`rgba(35,70,20,${0.1+rnd()*0.12})`:`rgba(165,210,105,${0.08+rnd()*0.12})`;g.fillRect(x+rnd()*C,y+rnd()*C,1,2+rnd()*2);}}
  {const [x,y]=at(TI.PAVE);g.save();g.beginPath();g.rect(x,y,C,C);g.clip();g.fillStyle="#e8e5de";g.fillRect(x,y,C,C);// 흰 판석(1m x 0.5m, 엇갈림)
    for(let j=0;j<8;j++)for(let i=-1;i<5;i++){const k=226+rnd()*22;g.fillStyle=`rgb(${k|0},${k-2|0},${k-7|0})`;g.fillRect(x+i*64+(j%2)*32,y+j*32,64,32);}
    yield* noise(x,y,3000,"60,60,55","255,255,255");g.fillStyle="rgba(95,92,85,0.4)";
    for(let j=0;j<8;j++){g.fillRect(x,y+j*32,C,1);for(let i=0;i<5;i++)g.fillRect(x+i*64+(j%2)*32,y+j*32,1,32);}
    g.restore();}
  {const [x,y]=at(TI.SOIL);g.fillStyle="#5a4432";g.fillRect(x,y,C,C);yield* noise(x,y,4000,"30,20,10","140,110,80",3);}
  {const [x,y]=at(TI.PORTAL);g.fillStyle="#34322e";g.fillRect(x,y,C,C);yield* noise(x,y,1500,"10,10,10","90,85,75");g.fillStyle="rgba(255,255,255,0.05)";for(let i=0;i<4;i++)g.fillRect(x+i*64,y,2,C);
    if(ge){const rg=ge.createLinearGradient(0,y,0,y+C);rg.addColorStop(0,"#5a4020");rg.addColorStop(1,"#c88a40");ge.fillStyle=rg;ge.fillRect(x,y,C,C);ge.fillStyle="#ffd9a0";for(let i=0;i<4;i++)ge.fillRect(x+i*64+20,y+4,24,6);}}
  {const [x,y]=at(TI.ROOF);g.fillStyle="#b4b5b1";g.fillRect(x,y,C,C);yield* noise(x,y,2500,"60,60,60","230,230,225");g.fillStyle="rgba(80,80,80,0.2)";for(let i=0;i<4;i++)g.fillRect(x+i*64,y,1,C);}
  {const [x,y]=at(TI.STONE);g.fillStyle="#f3f1ec";g.fillRect(x,y,C,C);yield* noise(x,y,1600,"90,90,85","255,255,255");// 계단 디딤판 앞코(1단 = 칸 높이)
    g.fillStyle="rgba(80,78,72,0.28)";g.fillRect(x,y,C,10);g.fillStyle="rgba(255,255,255,0.6)";g.fillRect(x,y+10,C,4);}
  if(!PREVIEW){
    const panel=(tile,base,paint)=>{
      const [x,y]=at(tile);g.save();g.translate(x,y);g.fillStyle=base;g.fillRect(0,0,C,C);
      g.beginPath();g.rect(0,0,C,C);g.clip();paint();g.restore();
    };
    {const [x,y]=at(TI.CONCRETE);g.save();g.translate(x,y);g.fillStyle="#b7afa0";g.fillRect(0,0,C,C);
      g.beginPath();g.rect(0,0,C,C);g.clip();
      yield* noise(0,0,4400,"70,65,58","246,241,223",3);
      for(let i=0;i<30;i++){g.fillStyle="rgba(79,74,60,.09)";g.fillRect(rnd()*C,0,1+rnd()*2,rnd()*105);}
      g.restore();}
    panel(TI.SCRIM,"#61676a",()=>{
      for(let i=0;i<C;i+=4){g.fillStyle="rgba(37,40,41,.18)";g.fillRect(i,0,1,C);g.fillRect(0,i,C,1);}
      for(let i=0;i<8;i++){g.fillStyle="rgba(24,29,32,.14)";g.fillRect(i*34,4,2,C-7);}
      g.fillStyle="#909395";g.fillRect(0,C-3,C,2);
    });
    panel(TI.HOARD,"#ebece7",()=>{
      for(let x=0;x<C;x+=8){g.fillStyle="#d3d6d2";g.fillRect(x,0,1,C);}
      g.fillStyle="#b8bfbd";g.fillRect(0,0,3,C);g.fillRect(0,0,C,3);
    });
    panel(TI.BANNER,"#343755",()=>{
      g.strokeStyle="#f4f2e8";g.lineWidth=2;
      for(let i=0;i<5;i++){g.beginPath();g.arc(56,91,11+i*6,0,Math.PI*2);g.stroke();}
      for(let i=0;i<18;i++){const a=i*Math.PI/9;g.beginPath();g.moveTo(66+Math.cos(a)*6,155+Math.sin(a)*6);g.lineTo(66+Math.cos(a)*30,155+Math.sin(a)*30);g.stroke();}
      g.fillStyle="#f4f2e8";g.textAlign="center";g.font="bold 24px sans-serif";SignLettering.line(g,"서울대학교",166,117,162,12.8/8.08);
      g.font="bold 28px sans-serif";SignLettering.line(g,"개교 80주년",166,153,162,12.8/8.08);
    });
    // The lawn-side fence carries an illustrated white, purple and yellow panel.
    // The small printed lines are indistinct in the August site photograph.
    panel(TI.SIGN,"#f2f1ea",()=>{
      g.fillStyle="#242847";g.beginPath();g.ellipse(52,164,46,72,0,0,2*Math.PI);g.fill();
      g.fillStyle="#e1b644";g.beginPath();g.arc(75,69,48,0,2*Math.PI);g.fill();
      g.fillStyle="#373451";g.fillRect(72,26,54,65);
      g.fillStyle="#8693aa";g.fillRect(137,52,87,4);g.fillRect(137,61,66,3);
      g.fillStyle="#4e5676";g.beginPath();g.arc(231,193,38,Math.PI,2*Math.PI);g.fill();
      g.fillStyle="#e5bf65";g.fillRect(208,206,20,7);
    });
  }
  const tex=(cc)=>{const t=new T.CanvasTexture(cc);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t;};
  return [tex(c),ce?tex(ce):null];}
const PAD=2/1024;
const TILE=i=>[(i%4)*0.25+PAD,1-(Math.floor(i/4)+1)*0.25+PAD,0.25-2*PAD,0.25-2*PAD];
// 반복 좌표(uv)를 칸 안으로 접는다: 모든 재질이 아틀라스 한 장을 그리기 호출 하나로 쓴다
function patchAtlas(m,gl2){m.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 tile;\nvarying vec4 vTile;\nvarying vec2 vRep;").replace("#include <uv_vertex>","#include <uv_vertex>\nvTile=tile;vRep=uv;");
  const S=gl2?"textureGrad(%M,aUv,gx,gy)":"texture2D(%M,aUv)";
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec4 vTile;\nvarying vec2 vRep;")
    .replace("#include <map_fragment>","vec2 aUv=vTile.xy+fract(vRep)*vTile.zw;vec2 gx=dFdx(vRep)*vTile.zw,gy=dFdy(vRep)*vTile.zw;\n#ifdef USE_MAP\ndiffuseColor*="+S.replace("%M","map")+";\n#endif")
    .replace("#include <emissivemap_fragment>","#ifdef USE_EMISSIVEMAP\ntotalEmissiveRadiance*="+S.replace("%M","emissiveMap")+".rgb;\n#endif");};
  m.customProgramCacheKey=()=>"munhwa-atlas"+(gl2?2:1)+m.type;}

/* ───────── 지오메트리 도우미 ───────── */
function Acc(){return {p:[],r:[],t:[],c:[]};}
const col=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
const sc=(k,f)=>[k[0]*f,k[1]*f,k[2]*f];
const WHITE=[1,1,1];
function tri(A,a,b,c,ra,rb,rc,ti,ka,kb,kc,n){if(n){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];if(cx*n[0]+cy*n[1]+cz*n[2]<0){[b,c]=[c,b];[rb,rc]=[rc,rb];[kb,kc]=[kc,kb];}}
  const t=TILE(ti);A.p.push(...a,...b,...c);A.r.push(...ra,...rb,...rc);A.t.push(...t,...t,...t);A.c.push(...ka,...kb,...kc);}
function quad(A,a,b,c,d,ra,rb,rc,rd,ti,k,n,k2){const kb=k2||k;tri(A,a,b,c,ra,rb,rc,ti,kb,kb,k,n);tri(A,a,c,d,ra,rc,rd,ti,kb,k,k,n);}
const toGeo=A=>BuildingGeometry.flatParts([A],{tile:true});
// 로컬 세로 벽 (u,v)a→b, 아래 ya(끝마다 다를 수 있음) 위 yt. 반복 좌표는 칸 크기로, y 기준 y0
function wall(A,a,b,ya0,yb0,yt0,yt1,ti,k,nrm,y0,kLow){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);const s=TS[ti];const Y0=y0||0;
  quad(A,P3(a[0],a[1],ya0),P3(b[0],b[1],yb0),P3(b[0],b[1],yt1),P3(a[0],a[1],yt0),[0,(ya0-Y0)/s[1]],[L/s[0],(yb0-Y0)/s[1]],[L/s[0],(yt1-Y0)/s[1]],[0,(yt0-Y0)/s[1]],ti,k,NL(nrm[0],0,nrm[1]),kLow);}
// 수평면(로컬 사각형)
function flat(A,u0,u1,v0,v1,y,ti,k,down){const s=TS[ti];quad(A,P3(u0,v0,y),P3(u1,v0,y),P3(u1,v1,y),P3(u0,v1,y),[u0/s[0],v0/s[1]],[u1/s[0],v0/s[1]],[u1/s[0],v1/s[1]],[u0/s[0],v1/s[1]],ti,k,[0,down?-1:1,0]);}
// 로컬 축 정렬 상자. skip: "u0","u1","v0","v1","top","bot"
function lbox(A,u0,u1,v0,v1,y0,y1,ti,k,skip,kLow){const S=skip||"";
  if(!S.includes("u0"))wall(A,[u0,v1],[u0,v0],y0,y0,y1,y1,ti,k,[-1,0],y0,kLow);
  if(!S.includes("u1"))wall(A,[u1,v0],[u1,v1],y0,y0,y1,y1,ti,k,[1,0],y0,kLow);
  if(!S.includes("v0"))wall(A,[u0,v0],[u1,v0],y0,y0,y1,y1,ti,k,[0,-1],y0,kLow);
  if(!S.includes("v1"))wall(A,[u1,v1],[u0,v1],y0,y0,y1,y1,ti,k,[0,1],y0,kLow);
  if(!S.includes("top"))flat(A,u0,u1,v0,v1,y1,ti,k);
  if(S.includes("bot+"))flat(A,u0,u1,v0,v1,y0,ti,sc(k,0.82),true);}
// 둥근 모서리 사각형(로컬 점 목록, 반시계)
function rrect(cu,cv,hu,hv,r,seg){const P=[];const cs=[[hu-r,hv-r,0],[-(hu-r),hv-r,Math.PI/2],[-(hu-r),-(hv-r),Math.PI],[hu-r,-(hv-r),Math.PI*1.5]];
  for(const [du,dv,a0] of cs)for(let i=0;i<=seg;i++){const a=a0+i/seg*Math.PI/2;P.push([cu+du+Math.cos(a)*r,cv+dv+Math.sin(a)*r]);}return P;}

/* ───────── 짓기 ───────── */
let G=null,b=null,gh=null,F0=0,LW=0,NWH=12,YP=0;
const ghL=(u,v)=>gh(...world(u,v));
const lawnY=(u,v)=>Math.max(LW,ghL(u,v)+0.08);
const plazaY=(u,v)=>Math.max(F0,ghL(u,v)+0.08);
// 계단 띠: k 번째 단 높이(v 마다 바닥 높이가 달라 선형으로 잇는다)
const stepN=v=>(v>=STEP.w0&&v<STEP.w1)?NWH:6;
const stepY=(k,v,N)=>{const ys=lawnY(STEP.u0,v);return k<0?ys:lerp(ys,F0,(k+1)/N);};
const bedAt=(u,v)=>BEDS.find(B=>inR(u,v,B));
// 사람이 딛는 높이. 대지 밖이나 건물 안이면 null
function S(u,v){if(!PREVIEW||!gh)return null;
  if(u<LAWN.u0||u>PLAZA.u1||v<PLAZA.v0||v>PLAZA.v1)return null;
  if(u<STEP.u0){if(v<LAWN.v0)return null;return lawnY(u,v);}
  if(u<STEP.u1){if(v<STEP.v0)return null;const N=stepN(v);const k=Math.min(N-1,Math.floor((u-STEP.u0)/(STEP.u1-STEP.u0)*N));return stepY(k,v,N);}
  if(inFP(u,v))return null;
  if(inR(u,v,SB)){const N=API._sbN||31,run=(SB.u1-SB.u0)/N;const k=Math.floor((u-SB.u0)/run);return F0+5*Math.min(N,k+1)/N;}
  if(u>SB.u1&&u<ENT.u0&&v>=SB.v0&&v<=SB.v1)return F0+5;
  const B=bedAt(u,v);if(B)return plazaY(u,v)+0.55;
  return plazaY(u,v);}
function surf(x,z){const [u,v]=local(x,z);return S(u,v);}
API.surf=(x,z)=>API.ready?surf(x,z):null;

// 2026년 8월 총동창신문 현장 사진. 자재 및 구조물 위치·치수는 사진 원근에 따른 추정이다.
// https://www.snua.or.kr/magazine?md=v&seqidx=13344
// https://ece.snu.ac.kr/community/campus-life?bbsidx=56537&md=v
function* buildConstructionSite(){
  const shell=Acc(),gray=col("#b8bbba"),steel=col("#929798"),dark=col("#4b4e4e");
  const orange=col("#d9953f"),gold=col("#f0ad4f"),safety=col("#e88236");
  F0=ghL(78,32)+.05;API.F0=F0;
  const block=(u0,u1,v0,v1,y0,y1,tile,color=WHITE)=>lbox(shell,u0,u1,v0,v1,y0,y1,tile,color,"bot+");
  const steelBox=(u,v,uSize,vSize,y,h,color=steel)=>block(u-uSize/2,u+uSize/2,v-vSize/2,v+vSize/2,y,y+h,TI.WHITE,color);
  function girder(a,b,width,color){
    const from=new T.Vector3(...P3(...a)),to=new T.Vector3(...P3(...b)),axis=to.clone().sub(from).normalize();
    const ref=Math.abs(axis.y)>.92?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
    const s=axis.clone().cross(ref).normalize().multiplyScalar(width*.5);
    const t=axis.clone().cross(s).normalize().multiplyScalar(width*.5);
    const corners=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>p.clone().addScaledVector(s,i).addScaledVector(t,j).toArray());
    const aa=corners(from),bb=corners(to);
    for(let j=0;j<4;j++){const k=(j+1)%4;quad(shell,aa[j],aa[k],bb[k],bb[j],[0,0],[1,0],[1,1],[0,1],TI.WHITE,color);}
  }
  const print=(u0,u1,v,y0,y1,tile)=>{
    quad(shell,P3(u0,v,y0),P3(u1,v,y0),P3(u1,v,y1),P3(u0,v,y1),
      [0.003,.003],[.997,.003],[.997,.997],[.003,.997],tile,WHITE,NL(0,0,-1));
  };
  // The lawn-side fence follows the terrain. The gap at the entrance and the surrounding paths remain open.
  const yard={u0:53,u1:148,v0:-.55,v1:52.3},gate=[90,101];
  for (const [u0,v0,u1,v1] of [[yard.u0,yard.v0,gate[0],yard.v0],[gate[1],yard.v0,yard.u1,yard.v0],
    [yard.u1,yard.v0,yard.u1,yard.v1],[yard.u1,yard.v1,yard.u0,yard.v1],[yard.u0,yard.v1,yard.u0,yard.v0]]){
    const length=Math.hypot(u1-u0,v1-v0),count=Math.ceil(length/3.2);
    for(let i=0;i<count;i++){
      if(i%8===0)yield;
      const a=i/count,c=(i+1)/count,ua=lerp(u0,u1,a),va=lerp(v0,v1,a),uc=lerp(u0,u1,c),vc=lerp(v0,v1,c);
      const y0=ghL(ua,va),y1=ghL(uc,vc);
      const n=[(vc-va)/length,(ua-uc)/length];
      wall(shell,[ua,va],[uc,vc],y0-.13,y1-.13,y0+3.0,y1+3.0,TI.HOARD,WHITE,n,y0);
      steelBox(ua,va,.09,.09,y0,3.80,steel);
      girder([ua,va,y0+3.77],[uc,vc,y1+3.77],.038,steel);
      girder([ua,va,y0+3.46],[uc,vc,y1+3.46],.03,steel);
    }
  }
  const noticeBase=ghL(72,yard.v0);
  print(68.7,74.6,yard.v0-.05,noticeBase+.20,noticeBase+2.82,TI.SIGN);
  // Broken ground is confined to the works; no collision or walking-height override is installed.
  const grid=5, corners=[[0,0],[1,0],[1,1],[0,1]];
  for(let u=yard.u0+.2;u<yard.u1-.2;u+=grid)for(let v=yard.v0+.2;v<yard.v1-.2;v+=grid){
    const du=Math.min(grid,yard.u1-.2-u),dv=Math.min(grid,yard.v1-.2-v);
    const q=corners.map(([a,c])=>{const x=u+a*du,z=v+c*dv;return P3(x,z,ghL(x,z)+.15);});
    const earth=col("#b19678");
    quad(shell,...q,[.10,.10],[.90,.10],[.90,.90],[.10,.90],TI.CONCRETE,earth,[0,1,0]);
  }
  yield;
  // Partially stripped concrete box, open lower columns, scaffold decks and tied grey scrim.
  const hall={u0:60,u1:89,v0:21,v1:48},deck=F0+5.1,edge=F0+13.5;
  block(60,89,21,48,deck-.40,deck,TI.CONCRETE);
  for(let u=61;u<89;u+=5.35)for(const v of [22,36,47])
    steelBox(u,v,.70,.74,Math.min(ghL(u,v),F0)-.25,deck-Math.min(ghL(u,v),F0)+.25,gray);
  // In both winter and summer photographs the auditorium has chamfered
  // returns and a smaller faceted crown visible above the grey scaffold wrap.
  function clippedHall(u0,u1,v0,v1,clip,low,top,material,shade){
    const ring=[[u0+clip,v0],[u1-clip,v0],[u1,v0+clip],[u1,v1-clip],
      [u1-clip,v1],[u0+clip,v1],[u0,v1-clip],[u0,v0+clip]];
    const center=P3((u0+u1)/2,(v0+v1)/2,top);
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],du=b[0]-a[0],dv=b[1]-a[1],len=Math.hypot(du,dv);
      wall(shell,a,b,low,low,top,top,material,shade,NL(dv/len,0,-du/len),low);
      tri(shell,center,P3(...a,top),P3(...b,top),[0,0],a,b,TI.CONCRETE,gray,gray,gray,[0,1,0]);
    }
  }
  clippedHall(hall.u0,hall.u1,hall.v0,hall.v1,4.8,deck,edge,TI.SCRIM,WHITE);
  clippedHall(61.8,85.7,24.2,46.1,4.1,edge-.08,edge+3.5,TI.CONCRETE,col("#dacbb4"));
  for(let i=0;i<7;i++)steelBox(63+i*3.25,24.5,.047,.047,edge+3.4,.37+i%3*.10,dark);
  print(67.2,80,20.95,deck+.12,edge-.20,TI.BANNER);
  for(let u=58.5;u<=90;u+=3.5)steelBox(u,20.2,.10,.10,ghL(u,20.2)-.12,deck+1.04-ghL(u,20.2),steel);
  for(let y=F0+1.1;y<=deck+.8;y+=1.3)
    girder([58.5,20.2,y],[90,20.2,y],.095,steel);
  for(let u=59;u<89;u+=7)girder([u,20.2,F0+1.1],[u+6.8,20.2,deck+.7],.075,steel);
  // Blue debris netting and equipment glimpsed through the open scaffold under the banner.
  block(63.7,82,20.45,20.58,F0+1.28,F0+3.30,TI.SCRIM,col("#506487"));
  steelBox(80.4,23.5,2.8,1.34,F0+3.51,.68,col("#b3c547"));
  steelBox(82.8,24.1,1.75,1.62,F0+3.52,.49,safety);
  // The 2026 site record places raking shores on the south side of the hall.
  // Shoe and wale heights follow the local grade and first suspended deck.
  for(const u of [65.5,70.8,76.1,81.4]){
    const v=hall.v0,base=ghL(u,v-3.0)+.19;
    steelBox(u,v-3,.64,.86,base,.18,dark);
    girder([u,v-3,base+.18],[u,v-.18,deck-.14],.23,steel);
    steelBox(u,v-.20,.51,.36,deck-.43,.52,dark);
  }
  // Lower open work deck towards the SE end, with small orange safety rails.
  for(let u=96;u<139;u+=7)for(const v of [23,38])
    steelBox(u,v,.44,.44,ghL(u,v)-.15,F0+4.1-ghL(u,v)+.15,gray);
  block(94,139,21,40,F0+3.9,F0+4.25,TI.CONCRETE);
  for(let u=94;u<139;u+=3.6)steelBox(u,21,.075,.075,F0+4.25,1.04,safety);
  girder([94,21,F0+5.23],[139,21,F0+5.23],.065,safety);
  for(const u of [98,105,112,121,128,135]){
    const v=23;
    steelBox(u,v,.10,.10,F0+4.25,1.42,steel);
    girder([u,v,F0+5.58],[u+3.6,v,F0+5.58],.075,steel);
    girder([u,v,F0+4.32],[u+3.6,v,F0+5.58],.058,steel);
  }
  for(const [u,v,w,dep,tint] of [[104,14,4.3,2.2,"#d47e46"],[109,14,3,2.2,"#9aa7aa"],[122,18,4,2,"#a6a6a2"]]){
    const bottom=ghL(u,v)+.17;
    steelBox(u,v,w,dep,bottom,.68,col(tint));
    steelBox(u,v,w+.1,dep+.08,bottom+.68,.12,steel);
  }
  yield;
  // One ochre tower crane. Four square-chord mast faces and a triangular lattice jib.
  const cu=96,cv=19.6,base=ghL(cu,cv)-.12,mast=base+26.4,r=.92,mastStep=2.2;
  steelBox(cu,cv,3.3,3.3,base,.6,gray);
  const square=[[-r,-r],[r,-r],[r,r],[-r,r]];
  for(const [u,v] of square)steelBox(cu+u,cv+v,.18,.18,base+.4,mast-base,orange);
  for(let i=0;i<12;i++)for(let j=0;j<4;j++){
    if(j===0)yield;
    const a=square[j],b=square[(j+1)%4],lo=base+.43+i*mastStep;
    girder([cu+a[0],cv+a[1],lo],[cu+b[0],cv+b[1],lo],.10,gold);
    girder([cu+a[0],cv+a[1],lo+(i%2)*mastStep],[cu+b[0],cv+b[1],lo+((i+1)%2)*mastStep],.13,orange);
  }
  steelBox(cu,cv,3,3,mast-.5,.62,orange);
  steelBox(cu+1.35,cv-1.0,1.8,1.45,mast+.15,1.65,gray);
  steelBox(cu+1.35,cv-1.74,1.42,.11,mast+.57,.83,col("#637b83"));
  const jib=mast+2.2,start=cu-43,end=cu+14;
  for(const z of [-.79,.79])girder([start,cv+z,jib],[end,cv+z,jib],.19,orange);
  girder([start,cv,jib+1.4],[end,cv,jib+1.4],.15,gold);
  for(let u=start;u<end-.1;u+=3){
    for(const z of [-.79,.79]){
      girder([u,cv+z,jib],[u+1.5,cv,jib+1.4],.102,orange);
      girder([u+1.5,cv,jib+1.4],[u+3,cv+z,jib],.102,orange);
    }
  }
  for(let i=0;i<5;i++)steelBox(end-i*.51,cv,.45,1.50,jib-2.55,2.48,gray);
  const trolley=cu-12.6;
  steelBox(trolley,cv,1.15,1.32,jib-.4,.45,dark);
  for(const z of [-.12,.12])girder([trolley,cv+z,jib-.4],[trolley,cv+z,jib-4.6],.042,dark);
  steelBox(trolley,cv,.40,.28,jib-4.9,.40,orange);
  yield;
  const [texture]=yield* atlas();
  yield;
  const mat=new T.MeshLambertMaterial({map:texture,vertexColors:true,side:T.DoubleSide});
  patchAtlas(mat,G.renderer.capabilities.isWebGL2);
  const geometry=toGeo(shell);
  yield* FacadeInstances.prepareSurface(geometry,mat);
  const m=b.mesh;if(m.geometry)m.geometry.dispose();m.geometry=geometry;m.material=mat;
  m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=true;m.receiveShadow=true;m.userData.munhwa=1;
  b.constructionStatus=english?"Cultural Center renovation in progress":"문화관 리모델링 공사 중";
  b.fl=0;b.h=edge+3.5-F0;b.top=edge+3.5;b.H=b.top-b.ground;
  b.floorSource=english?"SNU construction notice · height estimated from site photo":"서울대 공사 안내 · 현장 사진으로 높이 추정";
  relabel();API.meshes={shell:m};API.stats={mode:"construction",F0,draws:1,tris:{shell:shell.p.length/9}};
  API.ready=true;
}

function* build(){
  b=G.B.find(o=>o.dong==="73");if(!b){console.warn("[MUNHWA] 73동 없음");return;}
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  if(!PREVIEW){yield* buildConstructionSite();return;}
  let mx=-1e9;for(let u=56;u<=96;u+=4)for(let v=-6;v<=52;v+=4)mx=Math.max(mx,ghL(u,v));F0=mx+0.25;API.F0=F0;
  LW=ghL(16,28)+0.1;
  let ysMin=1e9;for(let v=STEP.w0;v<=STEP.w1;v+=1)ysMin=Math.min(ysMin,lawnY(STEP.u0,v));NWH=Math.max(8,Math.round((F0-ysMin)/0.16));
  YP=-1e9;for(const [u,v] of [[PAV.u0,PAV.v0],[PAV.u1,PAV.v0],[PAV.u1,PAV.v1],[PAV.u0,PAV.v1]])YP=Math.max(YP,ghL(u,v));YP=Math.max(F0,YP+0.15);
  const gl2=!!(G.renderer&&G.renderer.capabilities&&G.renderer.capabilities.isWebGL2);
  sd=7303;const [AT,AE]=yield* atlas();
  const SH=Acc(),GL=Acc(),GR=Acc(),LH=Acc();
  const K={white:col("#f4f2ed"),white2:col("#e7e4dd"),beige:col("#ffffff"),soffit:col("#d9d6cf"),roof:col("#c8c9c5"),rail:col("#dfe9ee"),dark:col("#3a3d40"),curb:col("#e2ded5"),grass:col("#ffffff"),glass:col("#ffffff"),led:col("#ffe2b0"),lamp:col("#fff2d0")};
  const minG=(pts)=>Math.min(...pts.map(q=>ghL(q[0],q[1])));
  /* ── 테라스동(층층이 물러나는 흰 단) ── */
  const OH=1.3,SLAB=0.9;let yb=F0;
  TIERS.forEach((t,i)=>{const y0=yb,y1=yb+t.h,yg=y1-SLAB;
    const nx=TIERS[i+1];
    if(i===0){// 1단 아래 받침(지면까지)
      for(const [a,c,n] of [[[t.u0,t.v1],[t.u0,t.v0],[-1,0]],[[t.u0,t.v0],[ENT.u0,t.v0],[0,-1]],[[t.u1,t.v1],[t.u0,t.v1],[0,1]]]){
        const ga=ghL(a[0],a[1])-0.6,gc=ghL(c[0],c[1])-0.6;if(Math.max(y0-ga,y0-gc)>0.05)wall(SH,a,c,Math.min(ga,y0),Math.min(gc,y0),y0,y0,TI.WHITE,K.white2,n,0,sc(K.white2,0.8));}}
    // 유리벽(북서, 남서, 북동, 위 단은 남동도)
    const faces=[[[t.u0,t.v1],[t.u0,t.v0],[-1,0]],[[t.u0,t.v0],[i===0?ENT.u0:t.u1,t.v0],[0,-1]],[[t.u1,t.v1],[t.u0,t.v1],[0,1]]];if(i>0)faces.push([[t.u1,t.v0],[t.u1,t.v1],[1,0]]);
    for(const [a,c,n] of faces)wall(GL,a,c,y0,y0,yg,yg,TI.GLASS,K.glass,n,y0);
    // 흰 슬래브 띠(내민 처마, 밑면 포함)
    const su0=t.u0-OH,sv0=t.v0-OH,sv1=t.v1+(i===0?0.6:0.3);
    lbox(SH,su0,t.u1,sv0,sv1,yg,y1,TI.WHITE,K.white,"u1 top bot+");
    // 슬래브 아래 LED 띠(밤), 위 옥상 잔디 + 흰 테두리 + 유리 난간
    for(const [a,c] of [[[su0+0.2,sv0+0.2],[t.u1,sv0+0.2]],[[su0+0.2,sv0+0.2],[su0+0.2,sv1-0.2]]]){const du=c[0]-a[0],dv=c[1]-a[1];lbox(LH,Math.min(a[0],c[0])-0.05,Math.max(a[0],c[0])+0.05,Math.min(a[1],c[1])-0.05,Math.max(a[1],c[1])+0.05,yg-0.06,yg-0.01,TI.WHITE,K.led,"top bot+");}
    flat(SH,su0,t.u1,sv0,sv1,y1,TI.WHITE,K.white);
    const gu1=nx?nx.u0:t.u1,gv1=t.v1;// 잔디는 다음 단 앞까지(다음 단 밑은 가려져 안 보임)
    flat(SH,su0+0.6,(nx?t.u1:t.u1)-0.3,sv0+0.6,sv1-0.6,y1+0.04,TI.RGRASS,K.grass);
    // 다음 단 남서쪽에 남는 잔디 띠도 덮인다(같은 면). 유리 난간: 북서, 남서 끝
    const ry=y1+1.1;wall(GL,[su0+0.25,sv1-0.3],[su0+0.25,sv0+0.25],y1,y1,ry,ry,TI.GLASS,K.rail,[-1,0],y1-3);
    wall(GL,[su0+0.25,sv0+0.25],[t.u1-0.3,sv0+0.25],y1,y1,ry,ry,TI.GLASS,K.rail,[0,-1],y1-3);
    lbox(SH,su0+0.15,su0+0.35,sv0+0.15,sv1-0.3,ry-0.06,ry+0.02,TI.WHITE,K.white2,"");// 손스침
    lbox(SH,su0+0.15,t.u1-0.3,sv0+0.15,sv0+0.35,ry-0.06,ry+0.02,TI.WHITE,K.white2,"");
    yb=y1;});
  const T1Y=F0+TIERS[0].h;
  /* ── 타원 공연장 ── */
  const OP=rrect(OVAL.cu,OVAL.cv,OVAL.hu,OVAL.hv,OVAL.r,8);const OT=F0+OVAL.top;
  const ringWall=(P,ya,yt,ti,k,dst,y0)=>{for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];if(Math.hypot(c[0]-a[0],c[1]-a[1])<0.01)continue;const mu=(a[0]+c[0])/2-OVAL.cu,mv=(a[1]+c[1])/2-OVAL.cv,l=Math.hypot(mu,mv)||1;wall(dst,a,c,ya,ya,yt,yt,ti,k,[mu/l,mv/l],y0);}};
  ringWall(OP,T1Y,T1Y+3.2,TI.GLASS,K.glass,GL,T1Y);// 아래 로비 유리 띠
  ringWall(OP,T1Y+3.2,T1Y+4.0,TI.WHITE,K.white,SH,0);
  ringWall(OP,T1Y+4.0,OT-1.6,TI.WALL,K.beige,SH,T1Y);
  ringWall(OP,OT-1.6,OT,TI.WHITE,K.white,SH,0);
  const OI=rrect(OVAL.cu,OVAL.cv,OVAL.hu-0.5,OVAL.hv-0.5,OVAL.r-0.5,8);const ORF=OT-0.9;
  for(let i=0;i<OI.length;i++){const a=OI[i],c=OI[(i+1)%OI.length];const mu=(a[0]+c[0])/2-OVAL.cu,mv=(a[1]+c[1])/2-OVAL.cv,l=Math.hypot(mu,mv)||1;
    wall(SH,c,a,ORF,ORF,OT,OT,TI.WHITE,K.white2,[-mu/l,-mv/l],0);// 파라펫 안쪽
    const a2=OP[i],c2=OP[(i+1)%OP.length];quad(SH,P3(a2[0],a2[1],OT),P3(c2[0],c2[1],OT),P3(c[0],c[1],OT),P3(a[0],a[1],OT),[0,0],[1,0],[1,0.1],[0,0.1],TI.WHITE,K.white,[0,1,0]);
    quad(SH,P3(OVAL.cu,OVAL.cv,ORF),P3(a[0],a[1],ORF),P3(c[0],c[1],ORF),P3(OVAL.cu,OVAL.cv,ORF),[OVAL.cu/6,OVAL.cv/6],[a[0]/6,a[1]/6],[c[0]/6,c[1]/6],[OVAL.cu/6,OVAL.cv/6],TI.ROOF,K.roof,[0,1,0]);}
  // 태양광 줄(남서쪽으로 10도 기울임), 둥근 모서리 안에 맞춰 자른다
  const solarRows=(cu,cv,hu,hv,r,y)=>{for(let du=-(hu-2.2);du<=hu-2.4;du+=2.7){const e=Math.abs(du)+1.2;const w=e<=hu-r?hv-1.6:hv-r+Math.sqrt(Math.max(0,r*r-(e-(hu-r))**2))-1.6;if(w<1.5)continue;
      const u0=cu+du,u1=u0+2.0;// 패널 깊이 2m(u 방향), 북서쪽(u0)이 낮고 남동쪽이 0.45m 높다
      quad(SH,P3(u0,cv-w,y+0.35),P3(u0,cv+w,y+0.35),P3(u1,cv+w,y+0.8),P3(u1,cv-w,y+0.8),[0,0],[2*w/4,0],[2*w/4,1],[0,1],TI.SOLAR,WHITE,NL(-0.22,0.97,0));
      lbox(SH,u1-0.1,u1,cv-w,cv+w,y,y+0.8,TI.WHITE,col("#9a9c9e"),"top");lbox(SH,u0,u0+0.1,cv-w,cv+w,y,y+0.35,TI.WHITE,col("#9a9c9e"),"top");}};
  solarRows(OVAL.cu,OVAL.cv,OVAL.hu-0.5,OVAL.hv-0.5,OVAL.r,ORF);
  /* ── 사각 공연장 ── */
  const HT=F0+HALL.top,HR=HT-1.0;
  {const C=[[HALL.u0,HALL.v0],[HALL.u1,HALL.v0],[HALL.u1,HALL.v1],[HALL.u0,HALL.v1]],NS=[[0,-1],[1,0],[0,1],[-1,0]];
    for(let i=0;i<4;i++){const a=C[i],c=C[(i+1)%4],n=NS[i];const ga=ghL(a[0],a[1])-0.6,gc=ghL(c[0],c[1])-0.6;
      const band=(y0,y1,ti,k,dst)=>wall(dst||SH,a,c,y0,y0,y1,y1,ti,k,n,ti===TI.WALL?F0:y0);
      wall(SH,a,c,ga,gc,F0,F0,TI.WHITE,K.white2,n,0,sc(K.white2,0.8));
      if(i===0){band(F0,F0+4.1,TI.GLASS,K.glass,GL);}else band(F0,F0+4.1,TI.WALL,K.beige);// 남서쪽 1층 유리 로비
      band(F0+4.1,F0+5.0,TI.WHITE,K.white);
      if(i===0||i===1){band(F0+5.0,F0+7.6,TI.WALL,K.beige);band(F0+7.6,F0+9.8,TI.GLASS,K.glass,GL);band(F0+9.8,HT-1.6,TI.WALL,K.beige);}else band(F0+5.0,HT-1.6,TI.WALL,K.beige);
      band(HT-1.6,HT,TI.WHITE,K.white);}
    {const a0=HALL.u0+0.5,a1=HALL.u1-0.5,b0=HALL.v0+0.5,b1=HALL.v1-0.5;// 파라펫 안쪽 면(안으로 향함)
      wall(SH,[a0,b0],[a0,b1],HR,HR,HT,HT,TI.WHITE,K.white2,[1,0],0);wall(SH,[a1,b1],[a1,b0],HR,HR,HT,HT,TI.WHITE,K.white2,[-1,0],0);
      wall(SH,[a1,b0],[a0,b0],HR,HR,HT,HT,TI.WHITE,K.white2,[0,1],0);wall(SH,[a0,b1],[a1,b1],HR,HR,HT,HT,TI.WHITE,K.white2,[0,-1],0);}
    flat(SH,HALL.u0,HALL.u1,HALL.v0,HALL.v0+0.5,HT,TI.WHITE,K.white);flat(SH,HALL.u0,HALL.u1,HALL.v1-0.5,HALL.v1,HT,TI.WHITE,K.white);
    flat(SH,HALL.u0,HALL.u0+0.5,HALL.v0,HALL.v1,HT,TI.WHITE,K.white);flat(SH,HALL.u1-0.5,HALL.u1,HALL.v0,HALL.v1,HT,TI.WHITE,K.white);
    flat(SH,HALL.u0+0.5,HALL.u1-0.5,HALL.v0+0.5,HALL.v1-0.5,HR,TI.ROOF,K.roof);
    solarRows((HALL.u0+HALL.u1)/2-1.5,(HALL.v0+HALL.v1)/2,(HALL.u1-HALL.u0)/2-2.5,(HALL.v1-HALL.v0)/2-0.8,0.01,HR);
    lbox(SH,HALL.u1-5.5,HALL.u1-1.2,HALL.v1-6,HALL.v1-1.2,HR,HR+3.2,TI.WHITE,K.white2,"");}// 옥상 계단실
  /* ── 입구동(크게 뚫린 입구) ── */
  {const E=ENT,f1=F0+4.1,f2=F0+5.0,f3=F0+9.1,f4=F0+10.0,O=1.0;
    // 1층, 2층 유리(입구 자리 빼고)
    for(const [v0,v1] of [[E.v0,E.pv0],[E.pv1,E.v1]]){wall(GL,[E.u0,v1],[E.u0,v0],F0,F0,f1,f1,TI.GLASS,K.glass,[-1,0],F0);wall(GL,[E.u0,v1],[E.u0,v0],f2,f2,f3,f3,TI.GLASS,K.glass,[-1,0],f2);}
    for(const [y0,y1] of [[F0,f1],[f2,f3]]){wall(GL,[E.u0,E.v0],[E.u1,E.v0],y0,y0,y1,y1,TI.GLASS,K.glass,[0,-1],y0);wall(GL,[E.u1,E.v0],[E.u1,E.v1],y0,y0,y1,y1,TI.GLASS,K.glass,[1,0],y0);}
    // 받침(지면이 낮은 남서쪽)
    for(const [a,c,n] of [[[E.u0,E.v0],[E.u1,E.v0],[0,-1]],[[E.u1,E.v0],[E.u1,E.v1],[1,0]]]){const ga=ghL(a[0],a[1])-0.6,gc=ghL(c[0],c[1])-0.6;if(Math.max(F0-ga,F0-gc)>0.05)wall(SH,a,c,Math.min(ga,F0),Math.min(gc,F0),F0,F0,TI.WHITE,K.white2,n,0,sc(K.white2,0.8));}
    // 슬래브 띠(입구 위는 끊고 안쪽으로)
    lbox(SH,E.u0-O,E.u1+O,E.v0-O,E.pv0,f1,f2,TI.WHITE,K.white,"v1 bot+");lbox(SH,E.u0-O,E.u1+O,E.pv1,E.v1,f1,f2,TI.WHITE,K.white,"v0 v1 bot+");
    lbox(SH,E.u0+E.pd,E.u1+O,E.pv0,E.pv1,f1,f2,TI.WHITE,K.white,"v0 v1 bot+");
    lbox(SH,E.u0-O,E.u1+O,E.v0-O,E.v1,f3,f4,TI.WHITE,K.white,"v1 bot+");
    // 입구 위 깊은 인방(흰 면), 입구 안(어두운 벽, 천장, 안쪽 유리벽)
    const ph=F0+E.ph;wall(SH,[E.u0-O,E.pv1],[E.u0-O,E.pv0],ph,ph,f3,f3,TI.WHITE,K.white,[-1,0],0);
    flat(SH,E.u0-O,E.u0+E.pd,E.pv0,E.pv1,ph,TI.PORTAL,K.white,true);
    wall(SH,[E.u0-O,E.pv0],[E.u0+E.pd,E.pv0],F0-0.3,F0-0.3,ph,ph,TI.PORTAL,K.white,[0,1],F0);
    wall(SH,[E.u0+E.pd,E.pv1],[E.u0-O,E.pv1],F0-0.3,F0-0.3,ph,ph,TI.PORTAL,K.white,[0,-1],F0);
    wall(GL,[E.u0+E.pd,E.pv1],[E.u0+E.pd,E.pv0],F0,F0,ph,ph,TI.GLASS,K.glass,[-1,0],F0-0.4);
    lbox(LH,E.u0-0.5,E.u0+E.pd-0.5,(E.pv0+E.pv1)/2-0.15,(E.pv0+E.pv1)/2+0.15,ph-0.08,ph-0.01,TI.WHITE,K.led,"top bot+");// 천장 조명 줄
    for(const v of [E.pv0+1.5,E.pv1-1.5])lbox(LH,E.u0-0.5,E.u0+E.pd-0.5,v-0.1,v+0.1,ph-0.08,ph-0.01,TI.WHITE,K.led,"top bot+");
    // 옥상: 잔디 정원, 유리 전망 상자(흰 지붕), 퍼걸러는 아래 부품에서
    flat(SH,E.u0-O+0.6,E.u1+O-0.6,E.v0-O+0.6,E.v1-0.3,f4+0.04,TI.RGRASS,K.grass);
    const lu0=E.u0+11,lu1=E.u0+19,lv0=E.v0+8,lv1=E.v0+16,lt=f4+3.4;
    for(const [a,c,n] of [[[lu0,lv1],[lu0,lv0],[-1,0]],[[lu0,lv0],[lu1,lv0],[0,-1]],[[lu1,lv0],[lu1,lv1],[1,0]],[[lu1,lv1],[lu0,lv1],[0,1]]])wall(GL,a,c,f4,f4,lt,lt,TI.GLASS,K.glass,n,f4-0.6);
    lbox(SH,lu0-0.8,lu1+0.8,lv0-0.8,lv1+0.8,lt,lt+0.5,TI.WHITE,K.white,"bot+");
    const ry=f4+1.1;wall(GL,[E.u0-O+0.25,E.v1-0.3],[E.u0-O+0.25,E.v0-O+0.25],f4,f4,ry,ry,TI.GLASS,K.rail,[-1,0],f4-3);wall(GL,[E.u0-O+0.25,E.v0-O+0.25],[E.u1+O-0.25,E.v0-O+0.25],f4,f4,ry,ry,TI.GLASS,K.rail,[0,-1],f4-3);
    wall(GL,[E.u1+O-0.25,E.v0-O+0.25],[E.u1+O-0.25,E.v1-0.3],f4,f4,ry,ry,TI.GLASS,K.rail,[1,0],f4-3);
    for(const [a,c] of [[[E.u0-O+0.2,E.v0-O+0.2],[E.u1+O-0.2,E.v0-O+0.2]],[[E.u0-O+0.2,E.v0-O+0.2],[E.u0-O+0.2,E.v1]],[[E.u1+O-0.2,E.v0-O+0.2],[E.u1+O-0.2,E.v1]]])
      lbox(LH,Math.min(a[0],c[0])-0.05,Math.max(a[0],c[0])+0.05,Math.min(a[1],c[1])-0.05,Math.max(a[1],c[1])+0.05,f3-0.06,f3-0.01,TI.WHITE,K.led,"top bot+");
    // 입구동과 테라스동 사이 지붕 이음(같은 높이 흰 데크)
    API._entTop=f4;}
  /* ── 남동 별동 ── */
  {const Pv=PAV,y1=YP+3.4,y2=YP+4.2,y3=YP+7.6,y4=YP+8.4,O=0.8;const C=[[Pv.u0,Pv.v0],[Pv.u1,Pv.v0],[Pv.u1,Pv.v1],[Pv.u0,Pv.v1]],NS=[[0,-1],[1,0],[0,1],[-1,0]];
    for(let i=0;i<4;i++){const a=C[i],c=C[(i+1)%4],n=NS[i];const ga=ghL(a[0],a[1])-0.6,gc=ghL(c[0],c[1])-0.6;
      wall(SH,a,c,Math.min(ga,YP),Math.min(gc,YP),YP,YP,TI.WHITE,K.white2,n,0,sc(K.white2,0.8));
      wall(GL,a,c,YP,YP,y1,y1,TI.GLASS,K.glass,n,YP);wall(GL,a,c,y2,y2,y3,y3,TI.GLASS,K.glass,n,y2);}
    lbox(SH,Pv.u0-O,Pv.u1+O,Pv.v0-O,Pv.v1+O,y1,y2,TI.WHITE,K.white,"bot+");lbox(SH,Pv.u0-O,Pv.u1+O,Pv.v0-O,Pv.v1+O,y3,y4,TI.WHITE,K.white,"bot+");
    flat(SH,Pv.u0-O+0.5,Pv.u1+O-0.5,Pv.v0-O+0.5,Pv.v1+O-0.5,y4+0.04,TI.RGRASS,K.grass);
    for(const [a,c,n] of [[[Pv.u0-O+0.25,Pv.v1+O-0.25],[Pv.u0-O+0.25,Pv.v0-O+0.25],[-1,0]],[[Pv.u0-O+0.25,Pv.v0-O+0.25],[Pv.u1+O-0.25,Pv.v0-O+0.25],[0,-1]],[[Pv.u1+O-0.25,Pv.v0-O+0.25],[Pv.u1+O-0.25,Pv.v1+O-0.25],[1,0]],[[Pv.u1+O-0.25,Pv.v1+O-0.25],[Pv.u0-O+0.25,Pv.v1+O-0.25],[0,1]]])
      wall(GL,a,c,y4,y4,y4+1.1,y4+1.1,TI.GLASS,K.rail,n,y4-3);
    API._pavTop=y4;}

  /* ── 바닥: 잔디 운동장 ── */
  const gs=2;
  for(let u=LAWN.u0;u<LAWN.u1-1e-6;u+=gs)for(let v=LAWN.v0;v<LAWN.v1-1e-6;v+=gs){const u1=Math.min(LAWN.u1,u+gs),v1=Math.min(LAWN.v1,v+gs);const s=TS[TI.LAWN];
    quad(GR,P3(u,v,lawnY(u,v)),P3(u1,v,lawnY(u1,v)),P3(u1,v1,lawnY(u1,v1)),P3(u,v1,lawnY(u,v1)),[u/s[0],v/s[1]],[u1/s[0],v/s[1]],[u1/s[0],v1/s[1]],[u/s[0],v1/s[1]],TI.LAWN,K.grass,[0,1,0]);}
  // 사선 줄무늬(흰 판석 띠, 계단 쪽으로 비스듬히)
  for(let i=0;i<8;i++){const vS=-1+i*7.2,len=9+((i*5)%4)*2.2;const du=-Math.cos(0.62),dv=Math.sin(0.62)*0.9;
    for(let s=0;s<len;s+=1.5){const s1=Math.min(len,s+1.5);const ua=STEP.u0+du*s,va=vS+dv*s,ub=STEP.u0+du*s1,vb=vS+dv*s1;if(va>LAWN.v1-1||vb>LAWN.v1-1||va<LAWN.v0+0.5)break;
      const w=0.45;quad(GR,P3(ua,va-w,lawnY(ua,va-w)+0.03),P3(ub,vb-w,lawnY(ub,vb-w)+0.03),P3(ub,vb+w,lawnY(ub,vb+w)+0.03),P3(ua,va+w,lawnY(ua,va+w)+0.03),[ua/4,va/4],[ub/4,vb/4],[ub/4,vb/4+0.25],[ua/4,va/4+0.25],TI.PAVE,K.white,[0,1,0]);}}
  // 운동장 가장자리 옹벽(땅보다 높은 곳) + 연석
  const edge=(a,c,n,yf,dst)=>{const L=Math.hypot(c[0]-a[0],c[1]-a[1]),N=Math.max(1,Math.ceil(L/2));
    for(let i=0;i<N;i++){const t0=i/N,t1=(i+1)/N;const p0=[lerp(a[0],c[0],t0),lerp(a[1],c[1],t0)],p1=[lerp(a[0],c[0],t1),lerp(a[1],c[1],t1)];
      const y0=yf(p0[0],p0[1]),y1=yf(p1[0],p1[1]),g0=ghL(p0[0],p0[1])-0.5,g1=ghL(p1[0],p1[1])-0.5;
      wall(dst||GR,p0,p1,Math.min(g0,y0-0.2),Math.min(g1,y1-0.2),y0+0.15,y1+0.15,TI.WHITE,K.curb,n,0,sc(K.curb,0.82));}};
  edge([LAWN.u0,LAWN.v1],[LAWN.u0,LAWN.v0],[-1,0],lawnY);edge([LAWN.u0,LAWN.v0],[LAWN.u1,LAWN.v0],[0,-1],lawnY);edge([LAWN.u1,LAWN.v1],[LAWN.u0,LAWN.v1],[0,1],lawnY);
  /* ── 계단 띠: 흰 계단(가운데)과 잔디 계단(양옆) ── */
  {const vs=[];for(let v=STEP.v0;v<=STEP.v1+1e-6;v+=1)vs.push(v);for(const w of [STEP.w0,STEP.w1])if(!vs.includes(w))vs.push(w);vs.sort((a,c)=>a-c);
    for(let j=0;j<vs.length-1;j++){const v0=vs[j],v1=vs[j+1],vm=(v0+v1)/2;const white=vm>=STEP.w0&&vm<STEP.w1,N=white?NWH:6,run=(STEP.u1-STEP.u0)/N;
      for(let k=0;k<N;k++){const ua=STEP.u0+k*run,ub=ua+run;const ya0=stepY(k,v0,N),ya1=stepY(k,v1,N),yp0=stepY(k-1,v0,N),yp1=stepY(k-1,v1,N);
        if(white){quad(GR,P3(ua,v0,ya0),P3(ub,v0,ya0),P3(ub,v1,ya1),P3(ua,v1,ya1),[v0/2,0.02],[v0/2,0.98],[v1/2,0.98],[v1/2,0.02],TI.STONE,K.white,[0,1,0]);
          wall(GR,[ua,v0],[ua,v1],yp0,yp1,ya0,ya1,TI.WHITE,sc(K.white2,0.92),[-1,0],0);}
        else{const s=TS[TI.RGRASS];quad(GR,P3(ua+0.35,v0,ya0),P3(ub,v0,ya0),P3(ub,v1,ya1),P3(ua+0.35,v1,ya1),[ua/s[0],v0/s[1]],[ub/s[0],v0/s[1]],[ub/s[0],v1/s[1]],[ua/s[0],v1/s[1]],TI.RGRASS,K.grass,[0,1,0]);
          quad(GR,P3(ua,v0,ya0),P3(ua+0.35,v0,ya0),P3(ua+0.35,v1,ya1),P3(ua,v1,ya1),[0,0],[0.1,0],[0.1,0.1],[0,0.1],TI.WHITE,K.white,[0,1,0]);// 흰 앞턱
          wall(GR,[ua,v0],[ua,v1],yp0,yp1,ya0,ya1,TI.WHITE,K.white,[-1,0],0);}}}
    // 옆 막음벽
    for(const [v,n] of [[STEP.v0,-1],[STEP.v1,1]]){const N=6,run=(STEP.u1-STEP.u0)/N;for(let k=0;k<N;k++){const ua=STEP.u0+k*run,ub=ua+run,y=stepY(k,v,N);
      wall(GR,n<0?[ua,v]:[ub,v],n<0?[ub,v]:[ua,v],ghL(n<0?ua:ub,v)-0.5,ghL(n<0?ub:ua,v)-0.5,y+0.15,y+0.15,TI.WHITE,K.curb,[0,n],0,sc(K.curb,0.82));}}
    // 흰 계단 가운데와 양옆 손스침 기둥은 부품에서
  }
  /* ── 광장(2m x 1m 칸, 건물, 화단, 계단 자리는 빼고) ── */
  for(let u=PLAZA.u0;u<PLAZA.u1-1e-6;u+=2)for(let v=PLAZA.v0;v<PLAZA.v1-1e-6;v+=1){const u1=u+2,v1=v+1,cu=u+1,cv=v+0.5;
    if(inFP(cu,cv)||inR(cu,cv,SB)||bedAt(cu,cv))continue;if(cu>SB.u1&&cu<ENT.u0&&cv>=SB.v0&&cv<=SB.v1)continue;
    const s=TS[TI.PAVE];quad(GR,P3(u,v,plazaY(u,v)),P3(u1,v,plazaY(u1,v)),P3(u1,v1,plazaY(u1,v1)),P3(u,v1,plazaY(u,v1)),[u/s[0],v/s[1]],[u1/s[0],v/s[1]],[u1/s[0],v1/s[1]],[u/s[0],v1/s[1]],TI.PAVE,(Math.floor(u/2)+Math.floor(v/3))%5?K.white:K.white2,[0,1,0]);}
  // 입구 안 바닥
  flat(GR,ENT.u0,ENT.u0+ENT.pd,ENT.pv0,ENT.pv1,F0+0.01,TI.PAVE,K.white2);
  edge([PLAZA.u0,PLAZA.v0],[PLAZA.u1,PLAZA.v0],[0,-1],plazaY);edge([PLAZA.u1,PLAZA.v0],[PLAZA.u1,PLAZA.v1],[1,0],plazaY);edge([PLAZA.u1,PLAZA.v1],[STEP.u1,PLAZA.v1],[0,1],plazaY);
  edge([PLAZA.u0,PLAZA.v0],[PLAZA.u0,STEP.v0],[-1,0],plazaY);
  /* ── 테라스동 옆 넓은 흰 계단(1단 옥상 정원으로) ── */
  {const N=Math.round(5/0.16),run=(SB.u1-SB.u0)/N;API._sbN=N;
    for(let k=0;k<N;k++){const ua=SB.u0+k*run,ub=ua+run,y=F0+5*(k+1)/N,yp=F0+5*k/N;
      quad(GR,P3(ua,SB.v0,y),P3(ub,SB.v0,y),P3(ub,SB.v1,y),P3(ua,SB.v1,y),[SB.v0/2,0.02],[SB.v0/2,0.98],[SB.v1/2,0.98],[SB.v1/2,0.02],TI.STONE,K.white,[0,1,0]);
      wall(GR,[ua,SB.v0],[ua,SB.v1],yp,yp,y,y,TI.WHITE,sc(K.white2,0.92),[-1,0],0);
      wall(GR,[ua,SB.v0],[ub,SB.v0],plazaY(ua,SB.v0)-0.2,plazaY(ub,SB.v0)-0.2,y+0.12,y+0.12,TI.WHITE,K.curb,[0,-1],0,sc(K.curb,0.85));}
    lbox(GR,SB.u1,ENT.u0,SB.v0,SB.v1,F0-0.3,F0+5,TI.WHITE,K.white,"u1 v1");// 위 층계참
    wall(GL,[SB.u0,SB.v0+0.15],[SB.u1,SB.v0+0.15],F0+0.12,F0+5.12,F0+1.15,F0+6.15,TI.GLASS,K.rail,[0,-1],F0-3);// 바깥 유리 난간(경사)
    wall(GL,[SB.u1,SB.v0+0.15],[ENT.u0,SB.v0+0.15],F0+5.12,F0+5.12,F0+6.15,F0+6.15,TI.GLASS,K.rail,[0,-1],F0-3);}
  /* ── 화단(흰 테두리 0.55m, 흙, 꽃은 식물 인스턴스) ── */
  for(const B of BEDS){const y=Math.max(plazaY(B.u0,B.v0),plazaY(B.u1,B.v0),plazaY(B.u1,B.v1),plazaY(B.u0,B.v1))+0.55;B.y=y;
    lbox(GR,B.u0,B.u1,B.v0,B.v1,Math.min(plazaY(B.u0,B.v0),plazaY(B.u1,B.v1))-0.3,y,TI.WHITE,K.curb,"top");
    flat(GR,B.u0+0.25,B.u1-0.25,B.v0+0.25,B.v1-0.25,y-0.06,B.tree?TI.RGRASS:TI.SOIL,K.white);
    flat(GR,B.u0,B.u1,B.v0,B.v0+0.25,y,TI.WHITE,K.curb);flat(GR,B.u0,B.u1,B.v1-0.25,B.v1,y,TI.WHITE,K.curb);flat(GR,B.u0,B.u0+0.25,B.v0,B.v1,y,TI.WHITE,K.curb);flat(GR,B.u1-0.25,B.u1,B.v0,B.v1,y,TI.WHITE,K.curb);}

  /* ── 부품(InstancedMesh 1): 퍼걸러, 가로등 기둥, 벤치, 나무 줄기, 난간 기둥 ── */
  const parts=[],plants=[];const ROT=Math.atan2(-UZ,UX);
  const PB=(u,v,y,su,sy,sv,c)=>parts.push({u,v,y,su,sy,sv,c});
  const C_W=new T.Color("#f6f4ef"),C_D=new T.Color("#4a4f55"),C_WOOD=new T.Color("#b0875a");
  const pergola=(u0,u1,v0,v1,yf,h)=>{const yt=(typeof yf==="number"?yf:0);const Y=(u,v)=>typeof yf==="number"?yf:yf(u,v);const top=Math.max(Y(u0,v0),Y(u1,v0),Y(u1,v1),Y(u0,v1))+h;
    for(const u of [u0,(u0+u1)/2,u1])for(const v of [v0,v1]){const y=Y(u,v);PB(u,v,(y+top)/2,0.28,top-y,0.28,C_W);}
    for(const v of [v0,v1])PB((u0+u1)/2,v,top+0.15,u1-u0+0.6,0.32,0.3,C_W);
    for(let u=u0-0.2;u<=u1+0.2;u+=0.55)PB(u,(v0+v1)/2,top+0.42,0.09,0.24,v1-v0+1.2,C_W);
    return top;};
  pergola(28,38,-2,5,lawnY,3.2);pergola(20,30,50,55,lawnY,3.2);pergola(94,106,-6.5,-2,plazaY,3.4);
  pergola(ENT.u0+4,ENT.u0+9,ENT.v0+18,ENT.v0+26,API._entTop,2.8);pergola(PAV.u0+3,PAV.u1-3,PAV.v0+3,PAV.v0+10,API._pavTop,2.8);
  pergola(TIERS[1].u0+1.5,TIERS[2].u0-1.5,TIERS[1].v0+3,TIERS[1].v1-4,F0+TIERS[0].h+TIERS[1].h,2.6);
  // 퍼걸러 아래 벤치
  for(const [u,v,yf,L] of [[33,1.5,lawnY,7],[100,-4.2,plazaY,9],[25,52.5,lawnY,7]]){const y=yf(u,v);PB(u,v,y+0.42,L,0.08,0.5,C_WOOD);PB(u,v,y+0.2,L-0.4,0.4,0.3,C_W);}
  // 가로등(기둥은 여기, 등은 조명 메시)
  const lamps=[[2,-2,lawnY],[2,55,lawnY],[38,-2.5,lawnY],[38,55,lawnY],[20,-2.5,lawnY],[58,-7.5,plazaY],[72,-7.5,plazaY],[86,-7.5,plazaY],[100,-7.5,plazaY],[114,-7.5,plazaY],[128,-7.5,plazaY],[144,-7.5,plazaY],[58,21,plazaY],[90,22,plazaY],[146,24,plazaY],[100,53.6,plazaY],[130,53.6,plazaY]];
  for(const [u,v,yf] of lamps){const y=yf(u,v);PB(u,v,y+2.25,0.14,4.5,0.14,C_D);lbox(LH,u-0.3,u+0.3,v-0.3,v+0.3,y+4.45,y+4.7,TI.WHITE,K.lamp,"bot+");}
  // 흰 계단 손스침 기둥(가운데, 양끝)
  for(const v of [STEP.w0+0.2,(STEP.w0+STEP.w1)/2,STEP.w1-0.2]){const N=8;for(let i=0;i<=N;i++){const u=STEP.u0+0.4+i*(STEP.u1-STEP.u0-0.8)/N;const y=S(u,v)||F0;PB(u,v,y+0.5,0.06,1.0,0.06,C_D);}
    const ya=(S(STEP.u0+0.4,v)||F0)+1.0,yb2=F0+1.0;const L=Math.hypot(STEP.u1-STEP.u0-0.8,yb2-ya);parts.push({u:(STEP.u0+STEP.u1)/2,v,y:(ya+yb2)/2,su:L,sy:0.06,sv:0.06,c:C_D,pitch:Math.atan2(yb2-ya,STEP.u1-STEP.u0-0.8)});}
  /* ── 꽃과 옥상 관목, 화단 교목과 측백나무 ── */
  const broadTrees=[],conifers=[];
  function plantTree(batch,u,v,y,width,height){
    const [x,z]=world(u,v);batch.push({x,y,z,width,height});
  }
  const PL_=(u,v,y,sx,sy,sz,c)=>plants.push({u,v,y,sx,sy,sz,c:new T.Color(c)});
  for(const B of BEDS){const pal=B.f;const du=0.7,dv=0.7;for(let u=B.u0+0.6;u<B.u1-0.4;u+=du)for(let v=B.v0+0.6;v<B.v1-0.4;v+=dv){if(B.tree&&rnd()<0.45)continue;const c=pal[Math.floor(rnd()*pal.length)];const r=0.28+rnd()*0.14;
      PL_(u+(rnd()-0.5)*0.3,v+(rnd()-0.5)*0.3,B.y+r*0.5,r,r*0.75,r,c);}
    if(B.tree)for(const u of [B.u0+3,B.u1-3])plantTree(broadTrees,u,(B.v0+B.v1)/2,B.y,4.0,5.0);
  }
  // 남서쪽 측백나무 줄, 북동쪽 둥근 나무, 잔디 가장자리 나무
  for(let u=58;u<=148;u+=6.2)plantTree(conifers,u,-9.6,ghL(u,-9.6),2.5,8.8);
  for(const [u,v] of [[64,53.4],[76,53.4],[4,-1.8],[12,-1.8],[4,54.5],[12,54.5]]){
    plantTree(broadTrees,u,v,v<0||u<40?lawnY(u,v):plazaY(u,v),5.2,6.6);
  }
  // 옥상 정원 관목
  for(const [u,v,y] of [[60,40,T1Y],[61,48,T1Y],[67,46,F0+9.5],[76,48,F0+14],[96,4,API._entTop],[114,20,API._entTop],[130,16,API._pavTop],[138,18,API._pavTop]])PL_(u,v,y+0.45,0.9,0.6,0.9,"#5a8a3a");

  /* ── 재질, 메시 ── */
  const shellM=new T.MeshLambertMaterial({color:"#ffffff",map:AT,emissive:0xffcf73,emissiveMap:AE,emissiveIntensity:0,vertexColors:true});patchAtlas(shellM,gl2);
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const glassM=new T.MeshStandardMaterial({color:"#ffffff",map:AT,emissive:0xffd9a0,emissiveMap:AE,emissiveIntensity:0,vertexColors:true,metalness:0.22,roughness:0.1,envMapIntensity:0.9,side:T.DoubleSide});patchAtlas(glassM,gl2);
  if(env())glassM.envMap=env();
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){glassM.envMap=em;glassM.needsUpdate=true;}});
  const groundM=new T.MeshLambertMaterial({color:"#ffffff",map:AT,vertexColors:true});patchAtlas(groundM,gl2);
  const LHM=new T.MeshBasicMaterial({color:"#8f9396",vertexColors:true});
  const m=b.mesh;if(m.geometry)m.geometry.dispose();m.geometry=toGeo(SH);m.material=shellM;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=true;m.receiveShadow=true;m.userData.munhwa=1;
  const grp=new T.Group();grp.name="munhwa";G.scene.add(grp);
  const glass=new T.Mesh(toGeo(GL),glassM);glass.name="munhwa-glass";glass.receiveShadow=true;
  const ground=new T.Mesh(toGeo(GR),groundM);ground.name="munhwa-ground";ground.receiveShadow=true;ground.castShadow=!MOBILE;
  const lights=new T.Mesh(toGeo(LH),LHM);lights.name="munhwa-lights";
  const inst=(list,geo,mat,name)=>{const im=new T.InstancedMesh(geo,mat,list.length);im.name=name;const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),Sc=new T.Vector3();
    list.forEach((o,i)=>{const w=world(o.u,o.v);E.set(0,ROT,o.pitch?o.pitch:0,"YXZ");Q.setFromEuler(E);M.compose(V.set(w[0],o.y,w[1]),Q,Sc.set(o.su!=null?o.su:o.sx,o.sy,o.sv!=null?o.sv:o.sz));im.setMatrixAt(i,M);im.setColorAt(i,o.c);});
    im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.computeBoundingSphere();return im;};
  const partM=new T.MeshLambertMaterial({color:"#ffffff"});
  const partsIM=inst(parts,new T.BoxGeometry(1,1,1),partM,"munhwa-parts");partsIM.castShadow=!MOBILE;
  const plantM=new T.MeshLambertMaterial({color:"#ffffff",flatShading:true});
  const plantsIM=inst(plants,new T.IcosahedronGeometry(1,0),plantM,"munhwa-plants");plantsIM.castShadow=!MOBILE;
  const canopy=WoodlandTrees.instances("broad",broadTrees),hedgerow=WoodlandTrees.instances("pine",conifers);
  canopy.castShadow=hedgerow.castShadow=!MOBILE;canopy.receiveShadow=hedgerow.receiveShadow=true;
  grp.add(glass,ground,partsIM,plantsIM,lights,canopy,hedgerow);
  /* ── 이름표, 높이, 카드 ── */
  const TOP=HT;b.h=HALL.top;b.top=TOP;b.H=TOP-b.ground;b.fl=3;
  b.bld={roofY:HR,wallTop:HT,floorH:4.5,anchor:F0};
  relabel();
  API.meshes={shell:m,glass,ground,parts:partsIM,plants:plantsIM,lights,group:grp};
  // 겹침 점검: 바닥(잔디, 광장) 표본 점이 차도, 다른 건물에 닿는지
  const R=window.Roads;let roadHits=[],bldHits=[];
  for(let u=LAWN.u0+1;u<PLAZA.u1;u+=3)for(let v=PLAZA.v0+0.5;v<PLAZA.v1;v+=3){if(S(u,v)==null)continue;const [x,z]=world(u,v);
    if(R&&R.isRoad&&R.isRoad(x,z))roadHits.push([+u.toFixed(0),+v.toFixed(0)]);const o=G.buildingAt&&G.buildingAt(x,z);if(o&&o!==b)bldHits.push(o.dong||o.name);}
  API.stats={F0:+F0.toFixed(2),LW:+LW.toFixed(2),whiteSteps:NWH,sbSteps:API._sbN,tris:{shell:SH.p.length/9,glass:GL.p.length/9,ground:GR.p.length/9,lights:LH.p.length/9},parts:parts.length,plants:plants.length,
    roadHits:roadHits.length,roadSample:roadHits.slice(0,6),bldHits:[...new Set(bldHits)],draws:8,gl2};
  /* 걷는 높이: Roads.lift 감싸기 */
  if(window.Roads&&Roads.lift&&!Roads.lift._munhwa){const orig=Roads.lift;const f=(x,z)=>{const s=surf(x,z);if(s==null)return orig(x,z);return s-G.hAt(x,z);};f._munhwa=1;Roads.lift=f;}
  /* 매 0.3초: 시야 밖 숨김(외피는 남김), 밤 불빛 */
  const FAR=MOBILE?450:700;const CW=world(100,26);let lastE=-1;const dayC=new T.Color("#8f9396"),nightC=new T.Color("#ffffff");
  setInterval(()=>{try{const c=G.camera.position,d=Math.hypot(c.x-CW[0],c.z-CW[1]);grp.visible=d<FAR&&b.mesh.visible;
    const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;if(Math.abs(e-lastE)>0.01){lastE=e;const k=clamp(e/0.8,0,1);
      shellM.emissiveIntensity=k*1.1;glassM.emissiveIntensity=k*0.95;LHM.color.copy(dayC).lerp(nightC,k);}
    API.stats.draws=1+(grp.visible?7:0);}catch(err){}},300);
  API.ready=true;console.log("[MUNHWA]",JSON.stringify(API.stats));
}
// 이름표와 카드에 '공사 중' 표시(모델을 끈 ?munhwa=0 에서도)
function relabel(){if(!b)return;b.label=LABEL;
  try{if(b.labelS&&G.makeLabel){const vis=b.labelS.visible;G.scene.remove(b.labelS);if(b.labelS.material){if(b.labelS.material.map)b.labelS.material.map.dispose();b.labelS.material.dispose();}
    const s=G.makeLabel(LABEL);s.position.set(b.c[0],b.top+5,b.c[1]);s.visible=vis;G.scene.add(s);b.labelS=s;}}catch(e){}
  const R=window.RPG&&(window.RPG.__raw||window.RPG);if(R&&!R._munhwaCard){const prev=R.bcard;R.bcard=function(bb,...a){const r=prev?prev.call(this,bb,...a):undefined;
      try{if(bb===b){const el=document.getElementById("cbody");if(el&&!el.querySelector(".munhwa-note"))el.insertAdjacentHTML("afterbegin",`<p class="note munhwa-note">🚧 ${NOTE}</p>`);}}catch(e){}return r;};R._munhwaCard=1;}}

/* ───────── 시작 ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    if(API.off){b=G.B.find(o=>o.dong==="73");relabel();return;}
    const start=()=>FacadeInstances.buildZone("MUNHWA.model",build(),API,true);
    const go=window.BuildQueue?BuildQueue.wrap("MUNHWA",start,{dong:"73"}):start;
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
