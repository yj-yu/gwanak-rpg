/* 예술, 사범, 생활과학 구역 건물 (zone-arts.js), 2026-11-29 구역 건물 에셋 스레드
   나무위키 '서울대학교/관악캠퍼스/시설 목록' 사진(참고만, 픽셀은 쓰지 않음)을 보고 일반 상자로 있던 동을 절차 모델로 다시 짓는다.
   담당 동과 사진에서 본 특징
   - 미대 50, 51: 적갈색 벽돌 3~4층, 흰 틀 쌍창과 벽돌 기둥, 1층 아치 회랑(51). 52: 위층 벽돌 세로창, 아래 2개 층 크림색 미장, 흰 '52'.
     52-1: 벽돌에 깊이 들인 네모 창, '52-1'. 49 예술관연구동: 밝은 회색 석재 판, 네모 창, 꼭대기 유리 띠.
   - 음대 53: 짙은 갈색 벽돌과 세로 틈창, 유리 격자 한 칸. 54: 짙은 벽돌 덩어리, 위층 주황 세로 루버 띠, 1층 유리. 55: 창이 거의 없는 짙은 벽돌 상자, 흰 '55'.
   - 74 예술복합연구동: 4층 주황 테라코타 주동과 남쪽 경사면 위 칼월·유리 아트리움.
   - 사범대 9, 10, 11: 흰 콘크리트 격자(층마다 내민 슬래브, 세로 핀) 안에 갈색 벽돌 허리벽과 창, 열린 계단실 칸, 'COLLEGE OF EDUCATION 11'.
     10-1 교육정보관: 흰 석재 판과 청록 유리 띠창, 필로티 입구. 12 사범교육협력센터: 흰 세로 핀과 유리, 1층 둥근 기둥 필로티.
     10, 12 옥상 정원(잔디, 나무 데크 길, 목재 정자). 13 과학교육관: 회색 판과 흰 슬래브, 녹색 유리 계단실.
     76 제4식당: 2층 밝은 벽돌, 세로창, 1층 연속 유리, 넓은 외부 계단, 좌단. 76-1 주차건물: 기숙사삼거리 코트 아래 흰 가로 철제 난간 층.
     카페(111동 자리, 외곽선 'Caffè Pascucci'): 2층 유리 위쪽에 수평 나무 차양, 벽돌 벽 한쪽, 짙은 처마. 도로 쪽 유리문 위에 매장 간판.
   - 생활과학 222: 주황 벽돌과 흰 틀 띠창 7개 층, 한쪽은 회색 패널 띠창, 파란 '222'. 220: 2개 층 필로티 위 유리 커튼월, 회색 패널 끝벽, '220'.
     221: 주황 벽돌 띠창, 가운데 유리 계단실, 옥상 흰 틀 차양.
   - 박물관 70: 베이지 석재 판, 창 없는 벽, 1층 짙은 유리 입구와 캐노피, 꼭대기 짙은 띠, 무문자 세로 전시 배너.
   - 체육관 71: 물러난 큰 본관과 길 쪽 두 층 날개(1층 기둥 사이 유리, 2층 띠창), 서쪽 잔디 비탈. 인공암벽: 노란 홀드 벽과 회색 지붕(체육관 옆 빈 땅).
   - 학생회관 63(student-hall.js 를 대신함): 흰 패널과 흰 틀 띠창, 튀어나온 창 상자, 나무 판 입구 탑, 1층 상가.
   추정: 층수와 재료 배치는 사진 한 장씩만 보고 정했고, 사진에 안 보이는 면은 보이는 면의 규칙을 이어 붙였다. 외곽선은 campus.json(OSM) 그대로.
   방식: 텍스처는 캔버스 아틀라스 한 장(8 x 8 칸, 칸 = 한 칸 한 층, 표지 글자 포함, 내려받는 파일 0). 재질 하나(MeshStandard, 유리 칸만 반사).
     구역 묶음마다 메시 하나(미대 음대, 사범대, 생활과학 박물관, 체육관, 학생회관 = 그리기 호출 5). 각 동의 b.mesh 는 보이지 않는 재질로 두어
     클릭, 카드, 실내 진입, 이름표, 충돌(b.p)은 그대로. 부서지면(b.mesh.visible=false, b.collapsed) 그 동 정점만 접어 숨긴다.
     밤 창은 window.NightLights.patch(cells 8 x 8). 시야 안에서 숨기는 부품 없음.
   ?zarts=0 이면 끔(buildings.js 일반 상자, student-hall.js 로 돌아감).
   API: window.ZoneArts = { ready, off, owns(b), stats, meshes } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const OWN=new Set(["49","50","51","52","52-1","53","54","55","74","9","10","10-1","11","12","13","76","222","220","221","70","71","63","71-2","140","111"]);// 65 교수회관은 zone-natsci.js 몫
const windows=window.FacadeInstances.create(tileUV);
let windowBuilding=null;
const PASC="Caffè Pascucci";
const NAMES=new Set([PASC,"체육문화교육연구동","미술대학"]);// 동 번호 없는 외곽선(이름으로)
const API=window.ZoneArts={ready:false,off:QS.get("zarts")==="0",stats:{},owns:b=>!API.off&&!!b&&!(b.dong==="70"&&window.Museum70&&!Museum70.off)&&(OWN.has(b.dong)||(!b.dong&&NAMES.has(b.name)))};
if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const LOW=MOBILE||(window.GFX&&GFX.tier==="low")||/[?&]gfx=low/.test(location.search);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=74;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hash=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};
const hs=s=>{let h=7;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h);};

/* ═════════ 아틀라스 칸 ═════════ */
const K={BRK_WIN:0,BRK:1,UNION_UPPER:2,BRK_SQ:3,BRK_SLIT:4,CREAM_WIN:5,DBRK:6,DBRK_SLIT:7,
  DBRK_SQ:8,LOUVER:9,STONE_W:10,STONE:11,GLASS:12,TEAL:13,SHOP:14,CONC:15,
  CONC_WIN:16,EDU:17,EDU_BRK:18,EDU_STAIR:19,GREY_WIN:20,OR_BAND:21,OR:22,GP_BAND:23,
  BEIGE:24,GYM_TILE:25,DGLASS:26,OCHRE:27,COMMONS_SCREEN:28,WOOD:29,PARK:30,YELLOW:31,
  WP_WIN:32,WP:33,FIN:34,METAL:35,SGRID:36,GSIS:37,PASC:38,GGLASS:39,
  T_WHITE:40,T_GREY:41,T_DARK:42,ROOF:43,GARDEN:44,PAVE:45,STEEL:46,SKY:47,STUDIO:62,HIGH_WINDOW:63,TERRA:72,TERRA_SLIT:73,TERRA_GLASS:74,CAFE_BRICK:75,CAFE_UPPER:76,CAFE_GLASS:77,CAFE_RISER:78,STUDIO_PAIR:79};
const GLASS_START=64,ATLAS_ROWS=10;
const SIGN0=48;// 48~61 표지 28개, 62~63 예술관 창
const SIGNS=[// [글자, 바탕, 글자색, 굵기, 세로?, 가로세로비(기본 2)]
 ["49","#d9d6cf","#5a5f66"],["50","#756455","#f4efe6"],["51","#abaeac","#41494e"],["52","#756455","#f6f2ea"],["52-1","#6e4a3c","#f6f2ea",700,false,2.6],
 ["53","#5a4237","#f2ede4"],["54","#5a4237","#f2ede4"],["55","#5e4b43","#fafbf6"],["74","#b9b6ae","#3b3f44"],["9","#857468","#f7f4ee"],
 ["10","#eeece6","#2e3238"],["COLLEGE OF EDUCATION 11","#eeece6","#2a4a9a",700,false,12],["COLLEGE OF EDUCATION 12","#e1e3df","#40587a",700,false,11],["13","#e9e7e1","#2a4a9a"],["222","#c98a5e","#2a4fa8"],
 ["221","#eceae4","#2a4fa8"],["220","#d9dadb","#2a4fa8"],["10-1  교육정보관  Education Information Hall","#eceae5","#263139",700,false,22],["76","#a8774f","#f4efe6"],["학생회관","#eeeeea","#3a4450",700,false,3.5,"Student Union"],
 ["교수회관","#3d3a36","#e8e2d6",700,false,3.5,"Faculty Club"],["서울대학교박물관","#3a3632","#e9e1cf",700,false,14,"SNU Museum"],["체육관","#d8cbb5","#4a4038",700,false,3,"Gymnasium"],["CAFFÈ PASCUCCI","#333533","#ead8b7",700,false,12],
 ["","#2a5aa8","#ffffff",700,true,5.3],["SNU","#2a5aa8","#ffffff"],["140","#eeede8","#5d6670"],["63","#eeeeea","#3a4450"],["보건대학원","#c7c9c7","#24374a",700,false,5.6,"Graduate School of Public Health"],
 ["체육문화연구동","#cfd3d4","#ffffff",700,false,5.8,"Sports and Culture Bldg"]];// 29 는 따로 그리는 17 의 칸을 쓴다

const aspect=i=>SIGNS[i][5]||2;
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tileUV(t,fu,fv){const col=t&7,row=t>>3,e=0.012;return [(col+e+fu*(1-2*e))/8,1-(row+1)/ATLAS_ROWS+(e+fv*(1-2*e))/ATLAS_ROWS];}
function signCell(i){
  const slot=i===28?15:i===29?17:i;
  return {t:SIGN0+(slot>>1),top:!(slot&1),left:i===28?.36:0,width:i===15?.36:i===28?.64:1};
}
function signUV(i,fu,fv){const {t,top,left,width}=signCell(i);return tileUV(t,left+fu*width,top?.5+fv*.5:fv*.5);}

function atlas(S){
  const height=S*ATLAS_ROWS/8;
  const dense=window.WallWear?.sharp()||1;
  const [c,g]=cv(S*dense,height*dense),[ce,ge]=cv(S/2,height/2),[cr,gr]=cv(S/4,height/4);g.scale(dense,dense);
  ge.fillStyle="#000";ge.fillRect(0,0,S/2,height/2);gr.fillStyle="rgb(0,235,0)";gr.fillRect(0,0,S/4,height/4);
  const TS=S/8,BW=3.6,FH=3.8,MX=TS/BW,MY=TS/FH;let x0=0,y0=0;
  const px=(xm)=>x0+xm*MX,py=(ym)=>y0+TS-ym*MY;
  const R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(px(x),py(y+h),w*MX,h*MY);};
  const E=(x,y,w,h,col)=>{ge.fillStyle=col||"#ffe2b0";ge.fillRect(px(x)/2,py(y+h)/2,w*MX/2,h*MY/2);};
  const M=(x,y,w,h,ro,me)=>{gr.fillStyle=`rgb(0,${ro},${me})`;gr.fillRect(px(x)/4,py(y+h)/4,w*MX/4,h*MY/4);};
  const noise=(n,a)=>{for(let i=0;i<n;i++){const v=rnd()<0.5?40:245;g.fillStyle=`rgba(${v},${v},${v},${a*(0.4+rnd())})`;g.fillRect(x0+rnd()*TS,y0+rnd()*TS,1+rnd()*2,1+rnd()*2);}};
  const grime=(k)=>{const gd=g.createLinearGradient(0,y0,0,y0+TS);gd.addColorStop(0,`rgba(40,36,30,${0.10*k})`);gd.addColorStop(0.25,"rgba(40,36,30,0)");gd.addColorStop(1,`rgba(40,36,30,${0.06*k})`);g.fillStyle=gd;g.fillRect(x0,y0,TS,TS);
    for(let i=0;i<5*k;i++){g.fillStyle=`rgba(50,44,38,${0.04+rnd()*0.05})`;g.fillRect(x0+rnd()*TS,y0+rnd()*TS*0.3,1+rnd()*2,TS*(0.2+rnd()*0.5));}};
  let activeTile;
  const tile=(t,fn)=>{activeTile=t;x0=(t&7)*TS;y0=(t>>3)*TS;sd=1000+t*37;g.save();g.beginPath();g.rect(x0,y0,TS,TS);g.clip();fn();g.restore();};
  // 벽돌: pal = [[r,g,b,비율]...], 줄눈색, 단 높이 0.075m, 길이 0.23m
  const brick=(pal,mort,x,y,w,h)=>{x=x||0;y=y||0;w=w||BW;h=h||FH;R(x,y,w,h,mort);const ch=0.075,cw=0.23;
    for(let r=0,yy=y;yy<y+h;r++,yy+=ch){for(let xx=x-(r%2)*cw/2;xx<x+w;xx+=cw){let q=rnd(),p=pal[0];for(const pp of pal){if(q<pp[3]){p=pp;break;}q-=pp[3];}
      const k=0.88+rnd()*0.24;g.fillStyle=`rgb(${p[0]*k|0},${p[1]*k|0},${p[2]*k|0})`;const a=Math.max(xx,x),b=Math.min(xx+cw-0.012,x+w);if(b>a)g.fillRect(px(a),py(Math.min(yy+ch-0.012,y+h)),(b-a)*MX,(Math.min(ch-0.012,y+h-yy))*MY);}}};
  const panels=(col,pw,ph,seam,vr,x,y,w,h)=>{x=x||0;y=y||0;w=w||BW;h=h||FH;R(x,y,w,h,seam);const c0=new T.Color(col);
    for(let yy=y,r=0;yy<y+h-0.01;yy+=ph,r++)for(let xx=x-((r%2)?pw/2*(vr>1?1:0):0);xx<x+w;xx+=pw){const k=1+(rnd()-0.5)*(vr>1?0.08:vr*0.08);g.fillStyle=`rgb(${Math.min(255,c0.r*255*k)|0},${Math.min(255,c0.g*255*k)|0},${Math.min(255,c0.b*255*k)|0})`;
      const a=Math.max(xx,x),b=Math.min(xx+pw-0.02,x+w);if(b>a)g.fillRect(px(a)+0.5,py(Math.min(yy+ph-0.02,y+h)),(b-a)*MX-0.5,(Math.min(ph-0.02,y+h-yy))*MY);}};
  const conc=(col,ties)=>{R(0,0,BW,FH,col);for(let i=0;i<TS*TS/30;i++){const v=rnd()<0.5?60:240;g.fillStyle=`rgba(${v},${v},${v},${0.03+rnd()*0.05})`;g.fillRect(x0+rnd()*TS,y0+rnd()*TS,1+rnd()*3,1+rnd()*3);}
    g.fillStyle="rgba(60,60,60,0.25)";for(let xx=0;xx<=BW;xx+=1.8)g.fillRect(px(xx),y0,1,TS);for(let yy=0;yy<=FH;yy+=0.9)g.fillRect(x0,py(yy),TS,1);
    if(ties){g.fillStyle="rgba(70,70,70,0.55)";for(let xx=0.3;xx<BW;xx+=0.6)for(let yy=0.22;yy<FH;yy+=0.45){g.beginPath();g.arc(px(xx),py(yy),Math.max(1,TS/130),0,7);g.fill();}}};
  // 창: o = {frame, ft, mull(세로 칸 수), tr(가로대 높이 배열, 창 아래 기준 m), glass(색 3개), depth(그늘), sill, lit, blind}
  const win=(x,y,w,h,o)=>{o=o||{};const ft=o.ft==null?0.07:o.ft,dp=o.depth==null?0.14:o.depth;
    const light=[K.GLASS,K.TEAL,K.SHOP,K.GGLASS,K.FIN,K.DGLASS,K.PASC].includes(activeTile);
    const brick=[K.BRK_WIN,K.BRK_SQ,K.BRK_SLIT,K.DBRK_SLIT,K.DBRK_SQ,K.STUDIO,K.HIGH_WINDOW].includes(activeTile);
    const frame=o.frame||"#e9e7e1",nMull=o.mull||1;
    const tone=[K.TEAL,K.GGLASS,K.GSIS,K.GP_BAND,K.OR_BAND].includes(activeTile)?1:[K.DGLASS,K.SHOP,K.DBRK_SLIT,K.DBRK_SQ].includes(activeTile)?2:[K.HIGH_WINDOW,K.UNION_UPPER].includes(activeTile)?3:0;
    windows.define(activeTile,{glassTile:GLASS_START+tone,left:x,right:x+w,bottom:y,top:y+h,depth:o.recess||(light?.14:Math.max(.20,dp+.11)),
      frame:ft,frameDepth:o.frameDepth||(light?.075:.085),verticals:Array.from({length:nMull-1},(_,j)=>(j+1)/nMull),
      horizontals:(o.tr||[]).map(v=>v/h),sillProjection:o.sill===false?0:.12,sillThickness:.07,
      revealColor:brick?"#8a7564":activeTile===K.CONC_WIN?"#95958e":"#ccc9c0",frameColor:frame,sillColor:o.sillCol||"#d4d0c5"});
    if(o.sill!==false)R(x-0.06,y-0.08,w+0.12,0.08,o.sillCol||"#e3e0d8");
    const gc=o.glass||["#9fb6c2","#4f6873","#26343c"];const gd=g.createLinearGradient(0,py(y+h),0,py(y));gd.addColorStop(0,gc[0]);gd.addColorStop(0.45,gc[1]);gd.addColorStop(1,gc[2]);g.fillStyle=gd;g.fillRect(px(x),py(y+h),w*MX,h*MY);
    M(x,y,w,h,28,120);
    if(o.blind!==false&&rnd()<0.55){g.fillStyle=`rgba(${222+rnd()*30|0},${216+rnd()*25|0},${200+rnd()*20|0},0.78)`;g.fillRect(px(x),py(y+h),w*MX,h*MY*(0.15+rnd()*0.4));}
    g.fillStyle="rgba(255,255,255,0.13)";g.fillRect(px(x+w*0.1),py(y+h)+2,w*MX*0.16,h*MY*0.6);
    if(dp>0){g.fillStyle=`rgba(0,0,0,${0.3+dp})`;g.fillRect(px(x),py(y+h),w*MX,dp*MY);g.fillRect(px(x),py(y+h),dp*MX*0.8,h*MY);}
    const fc=o.frame||"#e9e7e1";g.fillStyle=fc;const n=o.mull||1;
    for(let i=0;i<=n;i++){const xx=x+w*i/n;g.fillRect(px(xx)-ft*MX/2,py(y+h),ft*MX,h*MY);}
    g.fillRect(px(x),py(y+h),w*MX,ft*MY);g.fillRect(px(x),py(y)-ft*MY,w*MX,ft*MY);
    for(const t of (o.tr||[]))g.fillRect(px(x),py(y+t)-ft*MY/2,w*MX,ft*MY);
    if(o.lit!==false)E(x+ft,y+ft,w-2*ft,h-2*ft,o.ecol||"#ffe0ac");};
  /* ── 미대 벽돌(적갈색) ── */
  const PA=[[117,98,82,0.5],[102,86,74,0.3],[128,109,94,0.15],[91,76,65,0.05]],MA="#bdb3a5";
  const PD=[[114,92,79,0.5],[99,78,67,0.3],[128,106,92,0.15],[84,66,57,0.05]],MD="#b3a89b";// 2026-08 로드뷰: 53, 55동은 회갈색 벽돌에 밝은 줄눈
  // 서울미래유산 외관 3의 작업실 창. 51동은 양쪽 세로창을 높은 띠창으로 이었다.
  tile(K.STUDIO,()=>{
    brick(PA,MA);
    win(0.26,1.05,2.05,1.65,{mull:2,frame:"#453e37",sill:false,depth:0.16});
    win(2.82,1.22,0.43,1.48,{mull:1,frame:"#38352f",sill:false,depth:0.13});
    grime(0.6);
  });
  tile(K.HIGH_WINDOW,()=>{
    brick(PA,MA);
    const frame={frame:"#3a3630",sill:false,blind:false,depth:0.09};
    for(const x of [0.3,3.02])win(x,0.65,0.28,1.5,{...frame,tr:[0.48,1.0]});
    win(0.3,2.15,3.0,0.70,{...frame,mull:4,glass:["#d3d9d5","#abb9be","#91a2aa"]});
    grime(0.6);
  });
  tile(K.BRK_WIN,()=>{brick(PA,MA);win(0.55,1.0,2.5,1.75,{mull:2,tr:[1.25],frame:"#dfdcd4",ft:0.08});R(0.45,0.84,2.7,0.16,"#d8d2c6");grime(1);});
  tile(K.BRK,()=>{brick(PA,MA);grime(1);});
  // Student Center street elevation: metal clerestory and long horizontal sash below.
  tile(K.UNION_UPPER,()=>{panels("#e9e9e3",1.2,.95,"#cecec8",.3);
    win(.035,1.36,3.53,1.65,{mull:2,tr:[.66,1.22],recess:.25,frame:"#48575a",blind:false,sill:false,
      glass:["#b7cfcd","#7c9698","#5c7071"]});});
  tile(K.BRK_SQ,()=>{brick(PA,MA);win(1.0,1.1,1.5,1.45,{mull:2,frame:"#3a3a3a",ft:0.06,depth:0.3,sill:false});grime(1);});
  tile(K.BRK_SLIT,()=>{brick(PA,MA);win(1.45,0.7,0.7,2.4,{mull:1,frame:"#3a3a3a",ft:0.05,depth:0.25,sill:false});grime(1);});
  tile(K.CREAM_WIN,()=>{R(0,0,BW,FH,"#c9c6bb");noise(TS*TS/40,0.05);win(0.75,1.0,2.1,1.5,{mull:2,frame:"#3a3d40",ft:0.06,sill:false,depth:0.2});R(0,FH-0.14,BW,0.14,"#d1c39b");grime(0.8);});
  /* ── 음대 짙은 벽돌 ── */
  tile(K.DBRK,()=>{brick(PD,MD);grime(0.6);});
  tile(K.DBRK_SLIT,()=>{brick(PD,MD);win(1.5,0.4,0.6,3.0,{mull:1,frame:"#2c2c2c",ft:0.05,depth:0.3,sill:false});grime(0.6);});
  // The music annex side window has two adjoining wide lights within one
  // opening. Brick continues uninterrupted for several bays around the pair.
  tile(K.STUDIO_PAIR,()=>{brick(PD,MD);win(.31,1.10,BW-.62,1.55,{mull:2,frame:"#484341",ft:.068,sill:false,depth:.24});grime(.52);});
  tile(K.DBRK_SQ,()=>{brick(PD,MD);win(1.2,1.5,1.2,1.2,{mull:1,frame:"#2c2c2c",ft:0.05,depth:0.3,sill:false});grime(0.6);});
  tile(K.LOUVER,()=>{win(0,0.4,BW,3.1,{mull:8,frame:"#aa593c",ft:.145,frameDepth:.16,sill:false,depth:0,recess:.27});R(0,0,BW,0.4,"#6d5a50");R(0,3.5,BW,0.3,"#6d5a50");
    for(let xx=0.1;xx<BW;xx+=0.45){R(xx,0.4,0.2,3.1,"#b34e2e");R(xx+0.15,0.4,0.05,3.1,"#7e3520");M(xx,0.4,0.2,3.1,150,40);}grime(0.5);});
  /* ── 석재, 유리 ── */
  const terracotta=()=>{
    R(0,0,BW,FH,"#ce8663");
    for(let row=0,y=0;y<FH;y+=.27,row++){
      for(let x=-.6*(row%2);x<BW;x+=1.23){
        const l=Math.max(0,x),r=Math.min(BW,x+1.22);
        if(r<=l)continue;
        const k=Math.round(rnd()*9);
        R(l,y,r-l,.252,`rgb(${225+k},${145+k},${105+k})`);
      }
    }
    grime(.4);
  };
  const cafeBrick=()=>{brick([[204,178,156,.7],[210,187,166,.18],[198,170,150,.12]],"#c6ae99");R(BW-.05,0,.05,FH,"#b79b86");};
  tile(K.CAFE_BRICK,cafeBrick);
  tile(K.CAFE_RISER,()=>{R(0,0,BW,FH,"#a4a6a2");noise(TS*TS/40,.055);M(0,0,BW,FH,190,0);});
  tile(K.CAFE_UPPER,()=>{cafeBrick();win(1.10,.64,1.18,2.52,{mull:1,tr:[1.04,1.68],frame:"#dad9cf",ft:.07,depth:.22,sill:true,glass:["#aebbbb","#718284","#485a5c"]});});
  tile(K.CAFE_GLASS,()=>{win(0,0,BW,FH,{mull:2,tr:[2.65],frame:"#aab5b3",ft:.05,depth:.13,sill:false,glass:["#90a9a6","#647e7b","#354846"]});});
  tile(K.TERRA,terracotta);
  tile(K.TERRA_SLIT,()=>{terracotta();win(1.13,.7,.94,2.3,{mull:1,tr:[1.2],frame:"#544944",ft:.055,depth:.24,sill:false});});
  tile(K.TERRA_GLASS,()=>{
    window.FacadeInstances.paintGlass(g,x0,y0,TS,TS,3);
    M(0,0,BW,FH,92,51);E(0,0,BW,FH,"#e6dfce");
  });
  tile(K.STONE_W,()=>{panels("#d9d6cf",1.2,0.95,"#b8b5ae",0.6);win(0.6,1.0,2.4,1.7,{mull:2,frame:"#7c8187",ft:0.06,sill:false,depth:0.18,glass:["#a9bfcb","#5b7482","#2c3a42"]});grime(0.7);});
  tile(K.STONE,()=>{panels("#d9d6cf",1.2,0.95,"#b8b5ae",0.6);grime(0.7);});
  tile(K.GLASS,()=>{win(0,0,BW,FH,{mull:3,frame:"#9aa3aa",ft:0.06,sill:false,depth:0,tr:[0.9],glass:["#b4cfdd","#6f8fa3","#3a5160"],blind:true});R(0,0,BW,0.9,"rgba(70,85,95,0.55)");M(0,0,BW,0.9,90,140);});
  tile(K.TEAL,()=>{panels("#e6e4de",1.8,0.95,"#c3c0b9",0.5);win(0.15,1.05,3.3,1.6,{mull:3,frame:"#cfd3d4",ft:0.06,sill:false,depth:0.1,glass:["#a6d6d2","#4f9a96","#2a5d5b"]});grime(0.5);});
  tile(K.SHOP,()=>{R(0,0,BW,FH,"#3d4144");win(0.08,0.1,BW-0.16,FH-0.5,{mull:2,frame:"#2f3236",ft:0.07,sill:false,depth:0,tr:[2.5],glass:["#8aa0a8","#4c5d64","#2a3337"],ecol:"#fff0d2"});
    g.fillStyle="rgba(255,236,200,0.10)";g.fillRect(px(0.2),py(2.3),(BW-0.4)*MX,2.1*MY);R(0,FH-0.4,BW,0.4,"#5a5f63");});
  tile(K.CONC,()=>{conc("#c4c1ba",true);grime(1.1);});
  tile(K.CONC_WIN,()=>{conc("#c4c1ba",true);win(1.3,0.6,1.0,2.8,{mull:1,frame:"#2a2a2a",ft:0.05,depth:0.4,sill:false});grime(1.1);});
  /* ── 사범대 격자 ── */
  const frameEdu=()=>{R(0,0,0.38,FH,"#efede7");R(BW-0.38,0,0.38,FH,"#efede7");R(0,FH-0.32,BW,0.32,"#f1efe9");g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(px(0.38),py(FH-0.32),3,(FH-0.32)*MY);g.fillRect(px(0.38),py(FH-0.32),(BW-0.76)*MX,3);};
  const PE=[[118,76,58,0.5],[104,66,50,0.3],[132,88,68,0.2]],ME="#a59486";
  tile(K.EDU,()=>{brick(PE,ME,0.38,0,BW-0.76,1.05);win(0.38,1.05,BW-0.76,2.35,{mull:2,frame:"#e9e7e1",ft:0.07,sill:true,depth:0.12});frameEdu();grime(1.2);});
  tile(K.EDU_BRK,()=>{brick(PE,ME);frameEdu();grime(1.2);});
  tile(K.EDU_STAIR,()=>{
    windows.define(activeTile,{left:.38,right:BW-.38,bottom:.05,top:FH-.32,depth:.62,frame:.045,
      frameDepth:.055,verticals:[],horizontals:[.27],revealColor:"#aaa89e",frameColor:"#deded2"});
    R(0,0,BW,FH,"#1f2224");g.fillStyle="#3b3f42";g.beginPath();g.moveTo(px(0.4),py(0));g.lineTo(px(3.2),py(1.9));g.lineTo(px(3.2),py(2.2));g.lineTo(px(0.4),py(0.3));g.fill();
    R(0.38,1.0,BW-0.76,0.06,"#efede7");R(0.38,0.0,BW-0.76,0.06,"#efede7");for(let xx=0.5;xx<BW-0.4;xx+=0.25)R(xx,0.06,0.03,0.94,"#d9d7d1");E(0.6,1.4,2.4,1.6,"#7d6a4a");frameEdu();grime(1);});
  tile(K.GREY_WIN,()=>{panels("#b9bcbd",0.6,0.3,"#a0a3a4",0.6);win(0.45,0.95,2.7,1.8,{mull:2,frame:"#e7e6e2",ft:0.08,depth:0.15});grime(1);});
  /* ── 생활과학 ── */
  const PO=[[201,138,94,0.5],[190,124,82,0.3],[214,152,108,0.2]],MO="#d8c7b4";
  tile(K.OR_BAND,()=>{brick(PO,MO);R(0,0.85,BW,1.9,"#f1efe9");win(0.12,0.95,BW-0.24,1.7,{mull:2,frame:"#f2f1ec",ft:0.08,sill:false,depth:0.08,glass:["#b6cbd8","#6886a0","#344a5c"]});grime(0.6);});
  tile(K.OR,()=>{brick(PO,MO);R(0,FH-0.18,BW,0.18,"#e9e4da");grime(0.6);});
  tile(K.GP_BAND,()=>{panels("#e3dfd5",1.2,0.6,"#cbc6ba",0.4);win(0.08,1.0,BW-0.16,1.6,{mull:3,frame:"#e8e9e8",ft:0.06,sill:false,depth:0.06,glass:["#b6cbd8","#6886a0","#344a5c"]});grime(0.5);});
  /* ── 박물관, 체육관 ── */
  tile(K.BEIGE,()=>{panels("#e8dfd0",0.6,0.3,"#d3c8b6",2);noise(TS*TS/30,0.04);grime(0.7);});
  // 71동: 0.4 x 0.2m 연한 베이지 타일을 막힘 없이 줄 맞춰 붙인 벽(카카오 로드뷰 2026-07, 71동 네 면)
  tile(K.GYM_TILE,()=>{R(0,0,BW,FH,"#b5a691");for(let r=0;r<19;r++)for(let c=0;c<9;c++){const k=.95+rnd()*.08;R(c*.4+.008,r*.2+.007,.384,.186,`rgb(${220*k|0},${205*k|0},${184*k|0})`);}noise(TS*TS/40,.03);grime(.5);});
  tile(K.DGLASS,()=>{win(0,0,BW,FH,{mull:2,frame:"#2c2e30",ft:0.08,sill:false,depth:0,tr:[2.7],glass:["#55646b","#2f3a40","#1b2226"]});});
  /* ── 제4식당, 주차, 암벽 ── */
  const PH=[[168,119,79,0.5],[150,104,68,0.3],[184,134,92,0.2]],MH="#c8b69c";
  tile(K.OCHRE,()=>{brick(PH,MH);grime(0.8);});
  // 개관식 사진의 전광판 종횡비에 맞춰 그린 캠퍼스 건물 안내 화면.
  tile(K.COMMONS_SCREEN,()=>{
    const panel=(points,color)=>{
      g.fillStyle=color;g.beginPath();
      points.forEach(([a,b],i)=>i?g.lineTo(x0+a*TS,y0+b*TS):g.moveTo(x0+a*TS,y0+b*TS));
      g.closePath();g.fill();
    };
    R(0,0,BW,FH,"#e6f0f3");
    panel([[0,.38],[.46,.57],[.46,1],[0,1]],"#b8ccdb");
    panel([[.46,.57],[.84,.22],[1,.31],[1,1],[.46,1]],"#e5e8e6");
    for(let j=0;j<3;j++){
      const y=j*.13;
      panel([[0,.47+y],[.46,.63+y],[.46,.69+y],[0,.55+y]],"#4e7998");
      panel([[.46,.63+y],[.84,.34+y],[.84,.40+y],[.46,.69+y]],"#769bb1");
      panel([[.84,.34+y],[1,.41+y],[1,.47+y],[.84,.40+y]],"#91b0c0");
    }
    E(0,0,BW,FH,"#cbdbe7");M(0,0,BW,FH,172,20);
  });
  tile(K.WOOD,()=>{R(0,0,BW,FH,"#8a5a36");for(let xx=0;xx<BW;xx+=0.16){const k=0.8+rnd()*0.4;g.fillStyle=`rgb(${150*k|0},${100*k|0},${62*k|0})`;g.fillRect(px(xx),y0,0.13*MX,TS);}M(0,0,BW,FH,200,0);grime(0.5);});
  tile(K.PARK,()=>{
    R(0,0,BW,FH,"#252724");
    g.save();g.textAlign="center";g.textBaseline="middle";g.font="600 "+Math.round(TS*.215)+"px sans-serif";
    for(const [i,label] of ["천천히","위험","안전하게"].entries()){
      const y=y0+TS*(i+.5)/3;
      if(i===1){g.fillStyle="#eeeae3";g.fillRect(x0,y-TS/6,TS,TS/3);}
      g.fillStyle=i===1?"#a92421":"#eeeae3";g.fillText(label,x0+TS*.5,y);
    }
    g.restore();M(0,0,BW,FH,176,0);
  });
  tile(K.YELLOW,()=>{R(0,0,BW,FH,"#f0c419");for(let i=0;i<70;i++){const c=["#2f2f2f","#3a6","#c33","#36c","#7a4a2a"][i%5];g.fillStyle=c;g.beginPath();g.arc(x0+rnd()*TS,y0+rnd()*TS,1+rnd()*TS/70,0,7);g.fill();}
    g.fillStyle="rgba(140,100,0,0.25)";for(let xx=0.9;xx<BW;xx+=0.9)g.fillRect(px(xx),y0,1,TS);});
  /* ── 학생회관, 교수회관, 카페 ── */
  tile(K.WP_WIN,()=>{panels("#ecebe7",1.2,0.95,"#d0cfca",0.4);win(.10,.91,3.40,1.68,{mull:4,frame:"#455254",recess:.38,ft:.07,sill:false,depth:0.1,glass:["#b0c6d2","#62818f","#2e3f48"]});grime(0.4);});
  tile(K.WP,()=>{panels("#ecebe7",1.2,0.95,"#d0cfca",0.4);grime(0.4);});
  tile(K.FIN,()=>{win(0,0,BW,FH,{mull:3,frame:"#d6d8d8",ft:0.05,sill:false,depth:0,tr:[1.0],glass:["#b2c7d2","#6a8796","#33454e"]});R(0,FH-0.35,BW,0.35,"#f0efea");});
  tile(K.METAL,()=>{const gd=g.createLinearGradient(x0,0,x0+TS,0);gd.addColorStop(0,"#c9ced3");gd.addColorStop(0.5,"#e9ecef");gd.addColorStop(1,"#bfc5cb");g.fillStyle=gd;g.fillRect(x0,y0,TS,TS);
    for(let xx=0;xx<BW;xx+=0.45){R(xx,0,0.04,FH,"#9aa2aa");R(xx+0.04,0,0.03,FH,"#f6f8fa");}M(0,0,BW,FH,120,110);grime(0.3);});// 은색 금속 지붕 줄눈(사진 108)
  tile(K.SGRID,()=>{panels("#c9c5bd",1.2,0.95,"#aaa69e",0.5);for(const xx of [0.35,1.55,2.75])win(xx,0.5,0.55,3.0,{mull:1,frame:"#3a3d40",ft:0.05,sill:false,depth:0.25,glass:["#8fa6b2","#4a5f6a","#26323a"]});grime(0.6);});// 71-1: 석재 격자와 세로 긴 창(사진 107)
  // 140동 순환도로에서 본 두꺼운 석재 잼과 청록색 두 짝 창.
  tile(K.GSIS,()=>{panels("#eaeae4",1.8,.95,"#c6c8c3",.34);
    win(.48,.91,2.64,1.82,{mull:1,ft:.096,frame:"#425457",recess:.46,sill:false,
      glass:["#9fbbbc","#607b80","#344d50"],blind:false});});
  tile(K.PASC,()=>{win(0,0,BW,FH,{mull:2,tr:[.58],frame:"#534b42",ft:.085,frameDepth:.12,sill:false,blind:false,depth:0,recess:.16,glass:["#c4ced2","#8b9d99","#55605c"]});});
  tile(K.GGLASS,()=>{win(0,0,BW,FH,{mull:2,frame:"#e0e3e0",ft:0.07,sill:false,depth:0,tr:[1.9],glass:["#9fd0ad","#4f9c6a","#2a5e3d"]});});
  /* ── 마감, 지붕 ── */
  tile(K.T_WHITE,()=>{R(0,0,BW,FH,"#ecebe6");noise(TS*TS/30,0.05);M(0,0,BW,FH,225,0);});
  tile(K.T_GREY,()=>{R(0,0,BW,FH,"#a9aaa7");noise(TS*TS/30,0.06);M(0,0,BW,FH,225,0);});
  tile(K.T_DARK,()=>{R(0,0,BW,FH,"#47433f");noise(TS*TS/30,0.06);M(0,0,BW,FH,140,60);});
  tile(K.ROOF,()=>{R(0,0,BW,FH,"#8f908c");for(let xx=0;xx<BW;xx+=0.9)R(xx,0,0.03,FH,"#7b7c78");noise(TS*TS/10,0.08);});
  tile(K.GARDEN,()=>{R(0,0,BW,FH,"#6f8c45");for(let i=0;i<TS*TS/14;i++){g.fillStyle=`rgba(${70+rnd()*70|0},${110+rnd()*60|0},${40+rnd()*30|0},0.7)`;g.fillRect(x0+rnd()*TS,y0+rnd()*TS,1+rnd()*2,1+rnd()*3);}
    for(let i=0;i<6;i++){g.fillStyle=["#d6c25a","#c87fa0","#e9e4d0"][i%3];g.beginPath();g.arc(x0+rnd()*TS,y0+rnd()*TS,1.5+rnd()*2,0,7);g.fill();}});
  tile(K.PAVE,()=>{R(0,0,BW,FH,"#bdb9b1");for(let xx=0;xx<BW;xx+=0.6)R(xx,0,0.02,FH,"#a29e96");for(let yy=0;yy<FH;yy+=0.3)R(0,yy,BW,0.02,"#a29e96");noise(TS*TS/20,0.06);});
  tile(K.STEEL,()=>{const gd=g.createLinearGradient(x0,y0,x0+TS,y0+TS);gd.addColorStop(0,"#e8eaec");gd.addColorStop(0.5,"#b4b9be");gd.addColorStop(1,"#dde0e3");g.fillStyle=gd;g.fillRect(x0,y0,TS,TS);M(0,0,BW,FH,70,230);});
  tile(K.SKY,()=>{const gd=g.createLinearGradient(0,y0,0,y0+TS);gd.addColorStop(0,"#d4e6ee");gd.addColorStop(1,"#7ea1b2");g.fillStyle=gd;g.fillRect(x0,y0,TS,TS);g.fillStyle="#e6eaec";for(let xx=0;xx<=BW;xx+=1.2)g.fillRect(px(xx)-1,y0,2,TS);g.fillRect(x0,py(1.9)-1,TS,2);M(0,0,BW,FH,18,170);});
  /* ── 표지 ── */
  const EN=!!(window.I18N&&I18N.lang==="en");
  SIGNS.forEach((s0,i)=>{const s=EN&&s0[6]?[s0[6]].concat(s0.slice(1)):s0;const {t,top,left,width}=signCell(i);x0=(t&7)*TS+left*TS;y0=(t>>3)*TS+(top?0:TS/2);const W=TS*width,H=TS/2;
    g.fillStyle=s[1];g.fillRect(x0,y0,W,H);g.fillStyle=s[2];g.textAlign="center";g.textBaseline="middle";
    const A2=s[5]||2,k=2/A2;
    if(s[4]){// 세로 현수막: 글자를 바로 세워 위에서 아래로(vSign 이 칸을 90도 돌려 붙임)
      const ch=[...s[0]].filter(q=>q!==" "),n=ch.length,fs=Math.min(H*0.72,(W/n)/k*0.86);g.font=`${s[3]||700} ${fs|0}px 'Noto Sans KR',sans-serif`;
      ch.forEach((q,j)=>{g.save();g.translate(x0+W-(j+0.5)*W/n,y0+H/2);g.rotate(Math.PI/2);g.scale(1,k);g.fillText(q,0,0);g.restore();});}
    else{g.font=`${s[3]||700} ${H*0.62|0}px 'Noto Sans KR',Arial,sans-serif`;SignLettering.line(g,s[0],x0+W/2,y0+H*.53,W*.92,A2/(W/H));}
    gr.fillStyle="rgb(0,200,0)";gr.fillRect(x0/4,y0/4,W/4,H/4);});
  for(let i=0;i<8;i++)tile(GLASS_START+i,()=>{
    window.FacadeInstances.paintGlass(g,x0,y0,TS,TS,i);M(0,0,BW,FH,36,100);E(0,0,BW,FH,"#ffe8bb");
  });
  const tx=(cnv,srgb)=>{const t=new T.CanvasTexture(cnv);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
  return {map:tx(c,true),emi:tx(ce,true),rm:tx(cr,false)};}

/* ═════════ 지오메트리 도우미 ═════════ */
const {acc:Acc,tri,quad}=window.BuildingGeometry;
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function segDist(px,pz,a,c){const dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
function area(P){let s=0;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];s+=a[0]*c[1]-c[0]*a[1];}return s/2;}
function clean(p){const o=[];for(const q of p){const l=o[o.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.25)o.push([q[0],q[1]]);}
  if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.25)o.pop();
  // 거의 일직선인 점 빼기
  for(let k=0;k<3;k++)for(let i=o.length-1;i>=0&&o.length>3;i--){const a=o[(i-1+o.length)%o.length],b=o[i],c=o[(i+1)%o.length];const cr=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);const L=Math.hypot(b[0]-a[0],b[1]-a[1])*Math.hypot(c[0]-b[0],c[1]-b[1])||1;if(Math.abs(cr/L)<0.02)o.splice(i,1);}
  return o;}
// 바깥 법선: area>0(x-z 평면 반시계)이면 진행 방향 오른쪽 (dz,-dx) 가 바깥
function edgeN(a,c,ccw){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;const n=[(c[1]-a[1])/L,-(c[0]-a[0])/L];return ccw?n:[-n[0],-n[1]];}
function offsetPoly(P,d){const ccw=area(P)>0,n=P.length,out=[];
  for(let i=0;i<n;i++){const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n];const n1=edgeN(a,b,ccw),n2=edgeN(b,c,ccw);let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;
    const k=clamp(1/Math.max(0.3,mx*n1[0]+mz*n1[1]),1,3);out.push([b[0]+mx*d*k,b[1]+mz*d*k]);}return out;}

/* ═════════ 지을 것 ═════════ */
let G=null,gh=null;
function shadeK(n){return 0.84+0.16*Math.abs(n[0]);}// 동서 면 조금 밝게(굽는 빛)
// 칸 하나: 벽 면 사각(a→c 가로, y0~y1), 칸 t 의 fu 범위
function wallQ(A,a,c,n,ya0,yc0,y1,t,fu0,fu1,fv0,k){const V=(p,y,fu,fv,tile=t)=>{const uv=tileUV(tile,fu,fv);return [p[0],y,p[1],n[0],0,n[1],uv[0],uv[1],k];};
  if(fu0===0&&fu1===1&&fv0===0&&Math.abs(ya0-yc0)<.08)
    windows.record(windowBuilding,A,t,a,c,n,(ya0+yc0)*.5,y1,k);
  quad(A,V(a,ya0,fu0,fv0),V(c,yc0,fu1,fv0),V(c,y1,fu1,1),V(a,y1,fu0,1));}
// 상자: 바닥 중심 q, y0, 크기 w(가로, ry 방향) h d, 면마다 칸 t
function box(A,q,y0,w,h,d,ry,t,k,tTop){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]],d],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]],d],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]],w],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]],w],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]],w],[[0,-1,0],[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]],w]];
  const UVQ=[[0,0],[1,0],[1,1],[0,1]];
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];const tt=n[1]>0&&tTop!=null?tTop:t;
    const L=vs.map((v,i)=>{const p=P(v[0],v[1],v[2]);const uv=tileUV(tt,UVQ[i][0],UVQ[i][1]);return [p[0],p[1],p[2],nw[0],nw[1],nw[2],uv[0],uv[1],(k||1)*(n[1]>0?1:n[1]<0?0.55:shadeK(nw))];});quad(A,L[0],L[1],L[2],L[3]);}}
// 두 점 사이 상자(보, 난간)
function beam(A,a,c,y0,h,d,t,k){const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.05)return;box(A,[(a[0]+c[0])/2,(a[1]+c[1])/2],y0,L,h,d,Math.atan2(c[1]-a[1],c[0]-a[0]),t,k);}
function cyl(A,x,z,y0,y1,r,seg,t,k){for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2;const p0=[x+Math.cos(a0)*r,z+Math.sin(a0)*r],p1=[x+Math.cos(a1)*r,z+Math.sin(a1)*r];
    const n=[Math.cos((a0+a1)/2),Math.sin((a0+a1)/2)];wallQ(A,p0,p1,n,y0,y0,y1,t,i/seg,(i+1)/seg,0,(k||1)*shadeK(n));}}
// 다각형 바닥, 지붕(위를 보는 면). 칸 t 를 2.5m 마다 되풀이하지 않고 세계 좌표로 칸 안에 접어 넣음
function flat(A,P,y,t,k,down){let ix;try{ix=T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[]);}catch(e){return;}
  for(const [i,j,l] of ix){const V=v=>{const uv=tileUV(t,((v[0]/7)%1+1)%1,((v[1]/7)%1+1)%1);return [v[0],y,v[1],0,down?-1:1,0,uv[0],uv[1],k||0.9];};tri(A,V(P[i]),V(P[j]),V(P[l]));}}
// 테두리 띠(파라펫, 슬래브): 다각형 바깥으로 d, y0~y1. 위면은 안쪽 in 까지, 안쪽 면(파라펫이면 yr 부터)
function ring(A,P,d,y0,y1,t,yr,inner,omit){const Q=offsetPoly(P,d),I=offsetPoly(P,-(inner||0.3)),ccw=area(P)>0,n=P.length;
  for(let i=0;i<n;i++){const j=(i+1)%n;if(omit&&omit({a:P[i],c:P[j]}))continue;const no=edgeN(P[i],P[j],ccw);const L=Math.hypot(Q[j][0]-Q[i][0],Q[j][1]-Q[i][1]);const fu1=clamp(L/3.6,0.2,1);
    const V=(p,y,nx,ny,nz,fu,fv,k)=>{const uv=tileUV(t,fu,fv);return [p[0],y,p[1],nx,ny,nz,uv[0],uv[1],k];};const sk=shadeK(no);
    quad(A,V(Q[i],y0,no[0],0,no[1],0,0,sk),V(Q[j],y0,no[0],0,no[1],fu1,0,sk),V(Q[j],y1,no[0],0,no[1],fu1,1,sk),V(Q[i],y1,no[0],0,no[1],0,1,sk));
    if(yr!=null){quad(A,V(I[i],y1,0,1,0,0,0,1),V(I[j],y1,0,1,0,fu1,0,1),V(Q[j],y1,0,1,0,fu1,1,1),V(Q[i],y1,0,1,0,0,1,1));
      quad(A,V(I[i],yr,-no[0],0,-no[1],0,0,0.75),V(I[j],yr,-no[0],0,-no[1],fu1,0,0.75),V(I[j],y1,-no[0],0,-no[1],fu1,1,0.75),V(I[i],y1,-no[0],0,-no[1],0,1,0.75));}
    else{quad(A,V(P[i],y1,0,1,0,0,0,1),V(P[j],y1,0,1,0,fu1,0,1),V(Q[j],y1,0,1,0,fu1,1,1),V(Q[i],y1,0,1,0,0,1,1));}
    if(d>0.02)quad(A,V(P[i],y0,0,-1,0,0,0,0.5),V(Q[i],y0,0,-1,0,0,1,0.5),V(Q[j],y0,0,-1,0,fu1,1,0.5),V(P[j],y0,0,-1,0,fu1,0,0.5));}}
// 표지 판: 면 위 c, 바깥 n, 아래 y, 폭 w 높이 h, 표지 번호 i(두께 0.08)
function sign(A,c,n,y,w,h,i){const ratio=aspect(i);if(h==null)h=w/ratio;
  if(SIGNS[i][0]){const [width,height]=SignLettering.contain(w,h,ratio);y+=(h-height)/2;w=width;h=height;}
  const r=[n[1],-n[0]],o=0.12;
  const Q=(dx,dy,fu,fv)=>{const uv=signUV(i,fu,fv);return [c[0]+r[0]*dx+n[0]*o,y+dy,c[1]+r[1]*dx+n[1]*o,n[0],0,n[1],uv[0],uv[1],1];};
  // 밖에서 볼 때 오른쪽 = r 이라 fu 0 을 왼쪽(-r)에
  quad(A,Q(-w/2,0,0,0),Q(w/2,0,1,0),Q(w/2,h,1,1),Q(-w/2,h,0,1));}
function vSign(A,c,n,y,w,h,i){const r=[n[1],-n[0]],o=0.25;// 세로 현수막: 표지 칸을 90도 돌려 붙임
  const Q=(dx,dy,fu,fv)=>{const uv=signUV(i,fu,fv);return [c[0]+r[0]*dx+n[0]*o,y+dy,c[1]+r[1]*dx+n[1]*o,n[0],0,n[1],uv[0],uv[1],1];};
  quad(A,Q(w/2,0,0,0),Q(-w/2,0,0,1),Q(-w/2,h,1,1),Q(w/2,h,1,0));}// 화면 위 = 칸 +x, 화면 오른쪽 = 칸 아래

/* ── 동 하나 짓기 ──
   s = { nf, fh, bay, tile(ctx)->칸, lower(ctx)->칸, par:{h,d,t}, slab:{d,t,h}, fin:{d,w,t,every}, pil:{f,inset,r,t,every,wall}, roof, extra(ctx) }
   ctx = { e:{a,c,L,n,i,front}, k, nb, f, md, h(난수), nf } */
function buildOne(A,b,s){
  const P0=clean(b.p);if(P0.length<3)return null;
  if(s.build)return s.build(A,b,P0);
  const P=s.outline?s.outline(P0):P0,ccw=area(P)>0;
  const nf=s.nf,FH=s.fh||3.9,BAYW=s.bay||3.6;
  let gmin=1e9,gmax=-1e9;for(const v of P){const h=gh(v[0],v[1]);gmin=Math.min(gmin,h);gmax=Math.max(gmax,h);}
  const door=b.door!=null&&G.NODES&&G.NODES[b.door]?G.NODES[b.door]:null;
  let Y0=gmax+0.1;if(door&&!s.useMax){const gd=gh(door[0],door[1]);Y0=clamp(gd+0.15,gmin+0.1,gmax+0.1);}
  if(s.streetGrade){const point=s.streetGrade(P);if(point)Y0=gh(point[0],point[1])+0.12;}
  if(s.y0off)Y0+=s.y0off;
  const FMIN=-Math.max(0,Math.ceil((Y0-(gmin-0.6))/FH-0.02));
  // 앞 변: 문에 가장 가까운 긴 변
  let front=0,bd=1e9;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<6)continue;const d=door?segDist(door[0],door[1],a,c):-L;if(d<bd){bd=d;front=i;}}
  const ctx0={P,Y0,FH,nf,front,b,door};
  const pil=s.pil;let PI=null;if(pil){PI=pil.lobby?pil.lobby(P):offsetPoly(P,-pil.inset);if(!pil.lobby&&Math.abs(area(PI))<Math.abs(area(P))*0.45)PI=null;}
  const yPil=PI?Y0+pil.f*FH:Y0;
  let nq=0;
  const drawWalls=(Pw,fa,fb,inner)=>{const cc=area(Pw)>0;
    for(let i=0;i<Pw.length;i++){const a=Pw[i],c=Pw[(i+1)%Pw.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.2)continue;const n=edgeN(a,c,cc);
      const nb=Math.max(1,Math.round(L/BAYW));const e={a,c,L,n,i,ry:Math.atan2(c[1]-a[1],c[0]-a[0]),front:i===front,inner};const sk=shadeK(n)*(s.k||1);
      for(let k=0;k<nb;k++){const t0=k/nb,t1=(k+1)/nb;const pa=[a[0]+(c[0]-a[0])*t0,a[1]+(c[1]-a[1])*t0],pc=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
        const md=[(pa[0]+pc[0])/2,(pa[1]+pc[1])/2];const ga=gh(pa[0]+n[0]*0.6,pa[1]+n[1]*0.6),gc=gh(pc[0]+n[0]*0.6,pc[1]+n[1]*0.6);
        for(let f=fa;f<fb;f++){const y0=Y0+f*FH,y1=y0+FH;const ba=Math.max(y0,ga-0.6),bc=Math.max(y0,gc-0.6);if(ba>=y1-0.02&&bc>=y1-0.02)continue;
          const cx=Object.assign({e,k,nb,f,md,h:hash(hs(b.dong||b.name)+i,k,f+9),hb:hash(hs(b.dong||b.name)+i,k,3)},ctx0);
          if(s.detailBay?.(A,cx,pa,pc,ba,bc,y0,y1,sk)){nq++;continue;}
          let t=f<0?(s.lower?s.lower(cx):K.T_GREY):s.tile(cx);if(t<0)continue;
          wallQ(A,pa,pc,n,Math.min(ba,y1),Math.min(bc,y1),y1,t,0,1,0,sk*(f<=0?0.93:1));
          // 땅에 걸친 칸: 칸 무늬가 잘려 보이지 않게 아래 끝까지 이어 붙이기는 생략(지면 0.6m 아래까지 묻힘)
          nq++;}}}};
  if(PI){drawWalls(P,FMIN,0,false);drawWalls(PI,0,pil.f,true);drawWalls(P,pil.f,nf,false);
    // 필로티 천장
    const Q=PI,n=P.length;for(let i=0;i<n;i++){const j=(i+1)%n;const V=(p,fu,fv)=>{const uv=tileUV(K.T_WHITE,fu,fv);return [p[0],yPil,p[1],0,-1,0,uv[0],uv[1],0.62];};quad(A,V(P[i],0,0),V(Q[i],0,1),V(Q[j],1,1),V(P[j],1,0));}
    // 기둥: 바깥 변 칸 경계마다(every 칸)
    const columns=pil.lobby?P0:P;
    for(let i=0;i<columns.length;i++){const a=columns[i],c=columns[(i+1)%columns.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(pil.lobby&&L<9)continue;const nb=Math.max(1,Math.round(L/BAYW));const ne=edgeN(a,c,ccw);
      for(let k=0;k<nb;k+=(pil.every||2)){const t0=k/nb;const p=[a[0]+(c[0]-a[0])*t0-ne[0]*0.5,a[1]+(c[1]-a[1])*t0-ne[1]*0.5];const g0=gh(p[0],p[1]);if(g0>yPil-0.5)continue;
        if(pil.round)cyl(A,p[0],p[1],g0-0.4,yPil,pil.r||0.4,10,pil.t||K.T_WHITE,1);else box(A,p,g0-0.4,(pil.r||0.4)*2,yPil-g0+0.4,(pil.r||0.4)*2,Math.atan2(c[1]-a[1],c[0]-a[0]),pil.t||K.T_WHITE,1);}}}
  else drawWalls(P,FMIN,nf,false);
  const YT=Y0+nf*FH;
  // 층 슬래브 띠
  if(s.slab){for(let f=1;f<nf;f++)ring(A,P,s.slab.d,Y0+f*FH-s.slab.h,Y0+f*FH,s.slab.t,null,0.01);}
  // 세로 핀
  if(s.fin){const fn=s.fin;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<(fn.minL||6))continue;const nb=Math.max(1,Math.round(L/BAYW));const n=edgeN(a,c,ccw);const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
      for(let k=1;k<nb;k+=(fn.every||1)){const t0=k/nb;const p=[a[0]+(c[0]-a[0])*t0+n[0]*fn.d/2,a[1]+(c[1]-a[1])*t0+n[1]*fn.d/2];const yb=Math.max(Y0+(fn.f0||0)*FH,gh(p[0],p[1])-0.3);box(A,p,yb,fn.w,YT-yb+(fn.up||0),fn.d,ry,fn.t,1);}}}
  // 파라펫, 지붕
  const par=s.par||{h:0.9,d:0.15,t:K.T_WHITE};
  ring(A,P,par.d,YT,YT+par.h,par.t,YT+0.15,0.3,s.parOmit);
  const roofOutline=offsetPoly(P,-.3);
  if(typeof s.roof==="function")s.roof(A,roofOutline,YT+.15);
  else flat(A,roofOutline,YT+.15,s.roof!=null?s.roof:K.ROOF,.92);
  const cx={P,Y0,YT,FH,nf,front,b,door,PI,ccw,gmin,gmax,FMIN,parH:par.h};
  if(s.extra)s.extra(A,cx);
  b.fl=nf;b.h=nf*FH+par.h;b.top=Math.max(YT+par.h+(s.topExtra||0),b.annexHeight??-Infinity);b.H=b.top-b.ground;if(b.labelS)b.labelS.position.y=b.top+5;
  return {P,Y0,YT,FMIN,quads:nq,front};}

// 체육문화교육연구동(153동과 137동 사이 큰길가, 동 번호 없음). 카카오 로드뷰 2026-08 을 153동 앞, 마당 어귀, 57동 앞에서 본 것.
// 길가 앞동은 검은 기둥 위로 들린 밝은 회색 석재 3개 층(긴 판을 가로로 엇갈려 쌓음)에 짙은 금속판 맨 위층을 얹었고,
// 남서쪽 모서리에 두 층 높이 유리 상자가 살짝 튀어나온다. 창은 넓은 것과 좁은 것이 층마다 어긋난다.
// 안마당 뒤 북쪽 동은 세로 줄눈의 짙은 회갈색 판에 맨 위와 맨 아래가 유리다. 두 동 자리는 항공사진으로 나눴다.
// 앞동 깊이와 높이, 서쪽 창과 남쪽 창의 동쪽 절반은 두 자리에서 본 방위로 재고, 가로수에 가린 남쪽 창의 서쪽 절반은 같은 간격으로 이었다.
function sportsCulture(A,b,P0){
  const near=(x,z)=>P0.reduce((q,p)=>Math.hypot(p[0]-x,p[1]-z)<Math.hypot(q[0]-x,q[1]-z)?p:q);
  const sw=near(138.2,-460.7),se=near(178.9,-476.9),nw=near(113.8,-521.3);
  const Lx=Math.hypot(se[0]-sw[0],se[1]-sw[1]),Lz=Math.hypot(nw[0]-sw[0],nw[1]-sw[1]);
  const pt=(u,s)=>[sw[0]+(se[0]-sw[0])*u/Lx+(nw[0]-sw[0])*s/Lz,sw[1]+(se[1]-sw[1])*u/Lx+(nw[1]-sw[1])*s/Lz];
  const rect=(u0,u1,s0,s1)=>[pt(u0,s0),pt(u1,s0),pt(u1,s1),pt(u0,s1)];// 변 차례: 남, 동, 북, 서
  const ry=Math.atan2(se[1]-sw[1],se[0]-sw[0]);let quads=0;
  const face=(e,u0,u1,y0,y1,d,t,k=1)=>{if(u1-u0<.01||y1-y0<.01)return;quads++;wallQ(A,along(e,u0/e.L,d),along(e,u1/e.L,d),e.n,y0,y0,y1,t,.002,.998,0,k*shadeK(e.n));};
  const block=(u,s,y,w,h,d,t,k=1,top)=>box(A,pt(u,s),y,w,h,d,ry,t,k,top);
  // 붙인 뒤 색을 맞춘다: 칸에 밝은 회색 석재와 짙은 금속판이 따로 없다
  const toned=(rgb,draw)=>{const from=A.c.length;draw();for(let i=from;i<A.c.length;i++)A.c[i]*=rgb[(i-from)%3];};
  const STONE=[.93,.99,1.05],METAL=[1.28,1.50,1.72],PANEL=[.80,.775,.735],GLZ=GLASS_START+2,CLEAR=GLASS_START;
  const Y=gh(...sw)+.05,y1=Y+2.9,y4=Y+16.75,FH=(y4-y1)/3,top=Y+20.95,depth=18.2;
  const ROWS=[[3.75,7.74],[8.12,11.6],[11.98,15.42]],TOPW=[17,20.4];
  // 창 하나: 짙은 판 틀 안에 유리와 가는 살. 넓은 창은 아래 넷째가 막힌 판이다
  const light=(e,a,z,y0,y2,wide)=>{
    toned(METAL,()=>face(e,a,z,y0,y2,.018,K.T_DARK,.95));
    const lo=wide?y0+(y2-y0)*.23:y0+.10,hi=wide?y2-.10:y2-(y2-y0)*.17;
    face(e,a+.07,z-.07,lo,hi,.030,wide?CLEAR:GLZ,.98);
    const m=wide?a+(z-a)*.60:null;
    if(m)face(e,m-.035,m+.035,lo,hi,.040,K.T_DARK,.9);
    if(wide)face(e,m,z-.07,lo+(hi-lo)*.70,lo+(hi-lo)*.70+.06,.040,K.T_DARK,.9);
  };
  // 서쪽은 남서 모서리에서 북으로, 남쪽은 같은 모서리에서 동으로 잰 자리. 셋째 값 1 은 넓은 창
  const front=rect(0,Lx,0,depth);
  const W3=[[[9.91,11.75,1],[12.56,14.13,1],[14.89,15.54],[15.83,17.55,1]],[[9.75,11.61,1],[12.78,13.37],[14.08,15.69,1],[16.59,17.19]],[[9.59,11.47,1],[12.24,13.85,1],[14.63,15.24],[15.6,17.18,1]]];
  const WT=[[1.01,1.58],[2.15,3.81,1],[4.44,4.97],[5.78,7.42,1],[8.01,8.54],[9.66,11.22,1],[12.66,13.21],[13.88,15.41,1],[16.39,16.95]];
  const S3=[
    [[4.3,4.9],[6,7.6,1],[8.3,8.9],[9.9,11.5,1],[12.4,13],[13.9,15.5,1],[16.1,16.7],[17.5,19.1,1],[20,20.6],[21.3,22.9,1],[23.8,24.4],[25.2,26.8,1],[27.5,28.1],[28.9,30.5,1],[31.3,31.9],[32.7,34.2,1],[35,35.6],[36.3,37.9,1],[39.57,40.04],[40.75,42.18,1]],
    [[3,4.6,1],[5.3,5.9],[6.7,8.3,1],[9.2,9.8],[10.5,12.1,1],[12.9,13.5],[14.4,16,1],[16.6,17.2],[18.1,19.7,1],[20.6,21.2],[21.9,23.5,1],[24.4,25],[25.93,27.55,1],[27.91,28.52],[29.15,30.75,1],[31.13,31.69],[32.66,34.12,1],[34.6,35.1],[35.67,37.2,1],[38.18,38.63],[39.25,40.64,1],[41.72,42.23]],
    [[4.2,5.8,1],[6.6,7.2],[8,9.6,1],[10.2,10.8],[11.7,13.3,1],[14.2,14.8],[15.5,17.1,1],[17.9,18.5],[19.2,20.8,1],[21.5,22.1],[23,24.6,1],[25.5,26.1],[27.12,28.85,1],[29.96,31.48,1],[32.78,33.35],[34.14,35.66,1],[36.45,37],[38.22,39.65,1],[40.5,41.1]]];
  const ST=[[.9,1.45],[2.1,3.7,1],[4.5,5.1],[6,7.6,1],[8.2,8.8],[9.6,11.2,1],[12.1,12.7],[13.4,15,1],[15.6,16.2],[17.1,18.7,1],[19.4,20],[20.8,22.4,1],[23.2,23.8],[24.4,25],[26.1,27.82,1],[28.2,28.84],[29.47,31.12,1],[31.6,32.22],[33.31,34.88,1],[35.57,36.14],[37.29,37.81],[38.6,40,1],[40.5,40.97],[41.9,43.2,1]];
  const run=(L,from,shift)=>{const o=[];for(let u=from+shift;u<L-2.2;u+=3.7){o.push([u,u+1.6,1]);if(u+3<L-.6)o.push([u+2.3,u+2.9]);}return o;};
  for(let i=0;i<4;i++){
    const e=edgeAt(front,i),n=Math.max(1,Math.round(e.L/3.6)),w=e.L/n;
    toned(STONE,()=>{for(let k=0;k<n;k++)for(let j=0;j<3;j++)face(e,k*w,(k+1)*w,y1+j*FH,y1+(j+1)*FH,0,K.T_WHITE,.84);});
    // 석재 줄눈: 0.6m 켜, 2.6m 판을 반 장씩 어긋나게(안마당 쪽은 가로줄만)
    const course=(y4-y1)/23;
    for(let r=1;r<23;r++)face(e,0,e.L,y1+r*course-.010,y1+r*course+.010,.006,K.T_GREY,.74);
    if(i!==2)for(let r=0;r<23;r++)for(let u=(r*1.37%2.6)+.3;u<e.L;u+=2.6)face(e,u-.009,u+.009,y1+r*course,y1+(r+1)*course,.006,K.T_GREY,.74);
    toned(METAL,()=>{for(let k=0;k<n;k++)face(e,k*w,(k+1)*w,y4,top,.01,K.T_DARK,1);});
    for(let r=1;r<7;r++)face(e,0,e.L,y4+r*.6-.008,y4+r*.6+.008,.016,K.T_DARK,.7);
    const west=i===3,at=q=>west?[e.L-q[1],e.L-q[0]]:q;// 서쪽 변은 북에서 남으로 간다
    const rows=west?W3:i===0?S3:[0,2.1,1].map(q=>run(e.L,1.4,q)),upper=west?WT:i===0?ST:run(e.L,.9,.3);
    rows.forEach((row,j)=>{for(const q of row)light(e,at(q)[0],at(q)[1],Y+ROWS[j][0],Y+ROWS[j][1],q[2]);});
    for(const q of upper)light(e,at(q)[0],at(q)[1],Y+TOPW[0],Y+TOPW[1],q[2]);
    if(west)sign(A,along(e,(e.L-2.5)/e.L,-.095),e.n,Y+15.82,4.5,.78,29);
  }
  // 들린 1층: 서쪽 8m 는 나무 마루가 깔린 열린 자리, 안쪽은 짙은 유리. 검은 돌기둥과 어두운 천장
  const hall=rect(8.4,Lx,2.2,depth-.4);
  for(let i=0;i<4;i++){const e=edgeAt(hall,i),n=Math.max(1,Math.round(e.L/2.2)),w=e.L/n;for(let k=0;k<n;k++){face(e,k*w,(k+1)*w,Y-2,y1,0,GLZ,.80);face(e,k*w-.04,k*w+.04,Y-2,y1,.02,K.T_DARK,.8);}}
  flat(A,front,y1,K.T_DARK,.62,true);
  toned([.62,.66,.70],()=>{for(const [u,s,w,d] of [[.5,17.7,1,1],[.5,9.2,1,1],[.5,.55,1,1],[5.2,16.8,.8,.8],[5.2,8.6,.8,.8],[8.6,.5,1,.9],[16.8,.5,1,.9],[25,.5,1,.9]])block(u,s,Y-1.5,w,y1-Y+1.5,d,K.T_DARK,1);});
  // 모서리 유리 상자
  {const y0=Y+8.05,hh=7.3,u0=-.5,u1=1.6,s0=-.28,s1=4.1,bx=rect(u0,u1,s0,s1);
    for(let i=0;i<4;i++){const e=edgeAt(bx,i),n=i%2?3:2,w=e.L/n,h=[0,.27,.5,.88,1];
      for(let k=0;k<n;k++)for(let r=0;r<4;r++)face(e,k*w,(k+1)*w,y0+h[r]*hh,y0+h[r+1]*hh,0,(k+r)%3?CLEAR:GLZ,1);
      for(let k=0;k<=n;k++)face(e,Math.max(0,k*w-.04),Math.min(e.L,k*w+.04),y0,y0+hh,.02,K.T_GREY,.62);
      for(let r=1;r<4;r++)face(e,0,e.L,y0+h[r]*hh-.035,y0+h[r]*hh+.035,.02,K.T_GREY,.62);}
    block((u0+u1)/2-.05,(s0+s1)/2,y0-.28,u1-u0+.3,.28,s1-s0+.3,K.T_GREY,.72);
    block((u0+u1)/2,(s0+s1)/2,y0+hh,u1-u0+.1,.12,s1-s0+.1,K.T_DARK,.9);}
  ring(A,front,.05,top,top+.18,K.T_DARK,top+.05,.3);flat(A,offsetPoly(front,-.3),top+.05,K.ROOF,.92);
  // 북쪽 동
  const s2=39.5,north=rect(0,Lx,s2,Lz),yg=Y+6.7,yb=Y+18.9,nt=Y+23.1;
  for(let i=0;i<4;i++){
    const e=edgeAt(north,i),n=Math.max(1,Math.round(e.L/3.6)),w=e.L/n,m=Math.round(e.L/1.5),v=e.L/m;
    toned(PANEL,()=>{for(let k=0;k<n;k++)for(let j=0;j<3;j++)face(e,k*w,(k+1)*w,yg+j*(yb-yg)/3,yg+(j+1)*(yb-yg)/3,0,K.T_GREY,1);});
    for(let k=0;k<m;k++){
      face(e,k*v,(k+1)*v,yb,nt,.0,GLZ,.95);face(e,k*v,(k+1)*v,Y-6.5,yg,.0,GLZ,i?.84:.6);
      face(e,k*v-.03,k*v+.03,Y-6.5,nt,.03,k*v>.02?K.T_GREY:K.T_DARK,.86);
    }
    for(const y of [yg,yb,(yb+nt)/2])face(e,0,e.L,y-.07,y+.07,.035,K.T_DARK,.95);
    if(i===0){// 남쪽 면 서쪽 모서리에서 뻗는 발코니와 띠창
      face(e,.2,8.4,yg+2.1,yg+4.7,.045,GLZ,.9);const c=along(e,4.3/e.L,.62);box(A,c,yg+1.88,8.4,.22,1.24,e.ry,K.T_GREY,.8);
      const r=along(e,4.3/e.L,1.2);box(A,r,yg+2.1,8.4,1.0,.05,e.ry,CLEAR,1);}
  }
  ring(A,north,.06,nt,nt+.2,K.T_DARK,nt+.05,.3);flat(A,offsetPoly(north,-.3),nt+.05,K.T_GREY,.8);
  // 두 동 사이: 동쪽에 유리 연결동, 층마다 밖으로 나온 마루. 서쪽은 트인 안마당
  const link=rect(27,Lx-.5,depth,s2),lt=y1+2*FH+.4;
  for(let i=0;i<4;i++){const e=edgeAt(link,i),n=Math.max(1,Math.round(e.L/2.4)),w=e.L/n;for(let k=0;k<n;k++){face(e,k*w,(k+1)*w,Y-3,lt,0,GLZ,.86);face(e,k*w-.05,k*w+.05,Y-3,lt,.02,K.T_DARK,.85);}}
  for(const y of [y1,y1+FH,lt]){block((22.6+Lx)/2,(depth+s2)/2,y-.26,Lx-22.6-.6,.30,s2-depth-.4,K.T_GREY,.92);
    for(const h of [.45,.95])block(22.7,(depth+s2)/2,y+h,.05,.05,s2-depth-.6,K.STEEL,1);
    for(let s=depth+.5;s<s2-.3;s+=1.9)block(22.7,s,y,.05,1.0,.05,K.STEEL,1);}
  flat(A,link,lt+.05,K.ROOF,.9);
  b.fl=5;b.h=top-Y;b.top=nt+.2;b.H=b.top-b.ground;if(b.labelS)b.labelS.position.y=b.top+5;
  return {P:P0,Y0:Y,YT:top,FMIN:0,quads,front:Math.max(0,P0.indexOf(se))};
}

/* 다각형 안의 한 점(무게중심이 밖이면 가장 긴 변 안쪽) */
function inside(P){let x=0,z=0;for(const p of P){x+=p[0];z+=p[1];}x/=P.length;z/=P.length;if(pip(x,z,P))return [x,z];
  let best=null;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(!best||L>best.L)best={a,c,L};}
  const n=edgeN(best.a,best.c,area(P)>0);return [(best.a[0]+best.c[0])/2-n[0]*4,(best.a[1]+best.c[1])/2-n[1]*4];}
function edgeAt(P,i){const a=P[i],c=P[(i+1)%P.length];return {a,c,L:Math.hypot(c[0]-a[0],c[1]-a[1]),n:edgeN(a,c,area(P)>0),ry:Math.atan2(c[1]-a[1],c[0]-a[0])};}
function along(e,t,o){return [e.a[0]+(e.c[0]-e.a[0])*t+e.n[0]*(o||0),e.a[1]+(e.c[1]-e.a[1])*t+e.n[1]*(o||0)];}
// 가장 긴 변(앞 변 우선 아님)
function longest(P){let bi=0,bl=0;for(let i=0;i<P.length;i++){const L=Math.hypot(P[(i+1)%P.length][0]-P[i][0],P[(i+1)%P.length][1]-P[i][1]);if(L>bl){bl=L;bi=i;}}return bi;}
// 옥상 상자(계단실, 설비): 안쪽 점 근처
function penthouse(A,cx,w,h,d,t){if(window.RoofKit?.own(cx.b))return;/* kit-roof.js 가 놓는다 */const c=inside(cx.P);const e=edgeAt(cx.P,longest(cx.P));box(A,c,cx.YT+0.15,w,h,d,e.ry,t||K.T_WHITE,1,K.ROOF);
  for(let i=0;i<4;i++){const q=[c[0]+Math.cos(e.ry)*(w/2+1.6+i*1.3),c[1]+Math.sin(e.ry)*(w/2+1.6+i*1.3)];if(pip(q[0],q[1],cx.P))box(A,q,cx.YT+0.15,1.0,0.9,0.8,e.ry,K.T_GREY,0.9);}}
// 옥상 정원: 데크 길, 정자, 난간(사진 077)
function roofGarden(A,cx){const P=offsetPoly(cx.P,-0.4);const e=edgeAt(cx.P,longest(cx.P));const c=inside(cx.P);const y=cx.YT+0.17;
  const L=e.L*0.7;const ux=Math.cos(e.ry),uz=Math.sin(e.ry);let prev=null;
  for(let s=-L/2;s<=L/2;s+=2.5){const w=Math.sin(s*0.12)*2.2;const p=[c[0]+ux*s-uz*w,c[1]+uz*s+ux*w];if(!pip(p[0],p[1],P)){prev=null;continue;}if(prev)beam(A,prev,p,y,0.06,1.4,K.WOOD,1);prev=p;}
  const pv=[c[0]+ux*L*0.3+uz*4,c[1]+uz*L*0.3-ux*4];if(pip(pv[0],pv[1],P)){box(A,pv,y,5,0.12,4,e.ry,K.WOOD,1);for(const [dx,dz] of [[-2.3,-1.8],[2.3,-1.8],[-2.3,1.8],[2.3,1.8]])box(A,[pv[0]+ux*dx-uz*dz,pv[1]+uz*dx+ux*dz],y,0.18,2.6,0.18,e.ry,K.WOOD,0.9);
    box(A,pv,y+2.6,5.4,0.18,4.4,e.ry,K.WOOD,1);box(A,[pv[0]-uz*2,pv[1]+ux*2],y+0.1,5,2.0,0.08,e.ry,K.WOOD,0.85);}
  const ccw=area(cx.P)>0,yr=cx.YT+(cx.parH||0.9);for(let i=0;i<cx.P.length;i++){const a=cx.P[i],b2=cx.P[(i+1)%cx.P.length];const n=edgeN(a,b2,ccw);const a2=[a[0]-n[0]*0.15,a[1]-n[1]*0.15],c2=[b2[0]-n[0]*0.15,b2[1]-n[1]*0.15];
    beam(A,a2,c2,yr+0.85,0.05,0.06,K.STEEL,1);const L=Math.hypot(c2[0]-a2[0],c2[1]-a2[1]);for(let t=0;t<L;t+=2){const q=[a2[0]+(c2[0]-a2[0])*t/L,a2[1]+(c2[1]-a2[1])*t/L];box(A,q,yr,0.05,0.85,0.05,0,K.STEEL,1);}}}

// 아이아크 설계 기록 및 준공사진. 북측 13 m 폭 주동이 꺾이고 남측 동산을 따라
// 유리·칼월 다목적 홀이 별도로 들어선다. 꺾임점과 유리면은 정사영상/사진 비례.
// https://kia.or.kr/data/works.php?code=works&idx=12962&ptype=view
function artResearchHall(A,b,P){
  const west=[149.2,30.8],elbow=[173.3,3.0],east=[206.5,13.1];
  const westEnd=[139.5,19.6],body=[[170.2,-12.9],[210.1,-.1],east,elbow,west,westEnd];
  const shell=Object.assign({},b,{p:body});
  const overall=22.2,parapet=.45,storey=(overall-parapet)/4;
  // 두 북측 입면의 꼭짓점에서 멀어질수록 띠창이 끝나고 좁은 세로창이 남는다.
  function streetTile(c){
    if(c.e.i!==0&&c.e.i!==5)return c.e.L<16&&c.k%3===1?K.TERRA:K.TERRA_SLIT;
    const t=(c.k+.5)/c.nb,fromCorner=c.e.i===5?1-t:t;
    if(c.e.i===0&&c.f===0&&c.k>=3&&c.k<c.nb-3)return -1;
    if(c.f<=1&&c.e.i===5)return fromCorner<.16||fromCorner>.79||c.f===0&&c.k%4===1?K.TERRA_SLIT:K.TERRA;
    if(c.f<=1)return fromCorner<.24||fromCorner>.76||c.k%3!==1?K.TERRA_SLIT:K.TERRA;
    return fromCorner>.73?K.TERRA_SLIT:K.TERRA;
  }
  // 서울대 사진기록관 3544번 항공사진: 녹색 방수 지붕, 안쪽 모서리의 설비실,
  // 양쪽 날개의 유리홀 쪽 가장자리를 따르는 실외기 두 줄.
  function plantRoof(A,outline,h){
    const first=A.c.length,tint=new T.Color("#65ad96");
    flat(A,outline,h,K.T_WHITE,1);
    for(let i=first;i<A.c.length;i+=3){A.c[i]=tint.r;A.c[i+1]=tint.g;A.c[i+2]=tint.b;}
    if(window.RoofKit?.own("74"))return;
    const innerEast=edgeAt(body,2),innerWest=edgeAt(body,3);
    box(A,[174.0,2.4],h,5.6,2.65,4.1,innerEast.ry,K.STEEL,.85,K.T_GREY);
    for(const [edge,l,r] of [[innerEast,.12,.53],[innerWest,.17,.60]]){
      const pad=(r-l)*edge.L;
      box(A,along(edge,(l+r)/2,-1.55),h,pad,.17,1.48,edge.ry,K.T_GREY,.95);
      const units=Math.floor(pad/2.1);
      for(let j=0;j<units;j++){
        const t=l+(j+.5)*(r-l)/units;
        box(A,along(edge,t,-1.55),h+.17,1.51,.92,.90,edge.ry,K.T_WHITE,.94,K.T_GREY);
        box(A,along(edge,t,-1.085),h+.34,1.17,.49,.065,edge.ry,K.T_DARK,.84);
        for(const dh of [.48,.64])box(A,along(edge,t,-1.045),h+dh,1.17,.038,.035,edge.ry,K.T_GREY,.87);
      }
    }
  }
  const built=buildOne(A,shell,{nf:4,fh:storey,bay:3.5,streetGrade:()=>westEnd,
    tile:streetTile,
    lower:()=>K.CONC,par:{h:parapet,d:.09,t:K.TERRA},roof:plantRoof});
  const y=built.Y0;
  // 2024년 북측 거리뷰. 지붕에 붙은 커튼월과 벽돌 턱이 달린 돌출창은 서로 어긋난다.
  // 창마다 유리, 금속 세로대와 개폐창을 나누고 돌출창 양 끝에도 옆면을 닫는다.
  function glazedBay(e,l,r,lo,hi,reach,projecting){
    const width=(r-l)*e.L,mid=(l+r)/2,depth=reach+.04;
    const columns=Math.round(width/1.04),cell=(r-l)/columns;
    const surround=projecting?.75:.12;
    box(A,along(e,mid,reach/2-.02),lo-surround,width,surround,depth,e.ry,K.TERRA,.86);
    box(A,along(e,mid,reach/2-.02),hi,width,.11,depth,e.ry,K.T_DARK,.88);
    for(const t of [l,r])box(A,along(e,t,reach/2-.02),lo,.075,hi-lo,depth,e.ry,K.T_DARK,.84);
    for(let j=0;j<columns;j++){
      const a=l+j*cell,b=a+cell,pa=along(e,a,reach),pb=along(e,b,reach);
      const shade=.86+.03*(j%3);
      wallQ(A,pa,pb,e.n,lo,lo,hi,K.TERRA_GLASS,.04,.96,.02,shade);
      box(A,along(e,a,reach+.015),lo,.057,hi-lo,.07,e.ry,K.T_DARK,.82);
      if(projecting&&j%5===2){
        const h=hi-.75*storey/4.5;
        beam(A,along(e,a,reach+.035),along(e,b,reach+.035),h,.052,.095,K.T_DARK,.85);
      }
    }
    beam(A,along(e,l,reach+.03),along(e,r,reach+.03),lo+(hi-lo)*.22,.052,.075,K.T_DARK,.85);
  }
  const northWest=edgeAt(body,5),northEast=edgeAt(body,0);
  glazedBay(northWest,.28,.999,y+3.08*storey,y+3.99*storey,.12,false);
  glazedBay(northWest,.065,.79,y+2.05*storey,y+2.85*storey,1.35,true);
  glazedBay(northEast,.001,.71,y+3.08*storey,y+3.99*storey,.12,false);
  glazedBay(northEast,.17,.87,y+2.05*storey,y+2.85*storey,1.35,true);
  // On the northeast approach the ground-floor doors sit behind brick piers,
  // below the projecting reading window (July 2022 Naver view).
  const bays=Math.round(northEast.L/3.5),head=y+storey*.72;
  for(let j=3;j<bays-3;j++){
    const l=j/bays,r=(j+1)/bays,mid=(l+r)/2;
    const q=along(northEast,mid,-.42),width=northEast.L/bays;
    const sill=Math.min(head-.20,Math.max(y,gh(...q)-.16));
    wallQ(A,along(northEast,l),along(northEast,r),northEast.n,head,head,y+storey,K.TERRA,0,1,.71,.94);
    box(A,q,head-.14,width,.14,.86,northEast.ry,K.T_DARK,.76);
    for(const t of [l,r])box(A,along(northEast,t,-.42),y,.13,head-y,.86,northEast.ry,K.T_GREY,.72);
    wallQ(A,along(northEast,l,-.85),along(northEast,r,-.85),northEast.n,sill,sill,head,GLASS_START+2,.04,.96,.01,.82);
    box(A,along(northEast,mid,-.80),sill,.074,head-sill,.10,northEast.ry,K.STEEL,.78);
    beam(A,along(northEast,l,-.79),along(northEast,r,-.79),head-.55,.07,.13,K.STEEL,.78);
  }
  // 서울대 사진기록관 3544의 남측 항공사진 두 장에서 읽은 공통 접힘점.
  // 서쪽 광장에서 올라온 칼월 지붕은 주동의 안쪽 설비실에 닿는다.
  const roof=(x,z,h)=>new T.Vector3(x,y+h,z);
  const ground=(x,z)=>new T.Vector3(x,gh(x,z)-.12,z);
  const westJamb=roof(152.8,26.6,16.6),westSeam=roof(162.8,17.7,15.5);
  const ridge=roof(175.4,7.2,22.05),corner=roof(...elbow,22.15),eastRidge=roof(179.4,4.85,21.9);
  const eastSeam=roof(190.5,8.25,19.3),eastJamb=roof(201.4,11.55,17.1);
  const lip=roof(166.8,26.6,11.15),knee=roof(173.8,18.0,15.3);
  const crest=roof(182.6,21.9,19.35),heel=roof(189.6,22.7,16.9),end=roof(199.5,17.1,17.9);
  const sill=ground(161.6,27.3),middle=roof(186.2,20.9,8.35),eastFoot=ground(198.9,17.2);
  const glass=[],edges=new Map();
  const edgeKey=(a,b)=>[a.toArray().join(','),b.toArray().join(',')].sort().join('|');
  const normal=(a,b,c)=>b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  const vertex=(p,n,t,shade)=>[p.x,p.y,p.z,n.x,n.y,n.z,...tileUV(t,.50,.50),shade];
  function strip(a,b,n,width,offset,t,shade){
    const across=b.clone().sub(a).cross(n).normalize().multiplyScalar(width/2);
    const ends=[a,b].map(p=>p.clone().addScaledVector(n,offset));
    const v=(i,k)=>vertex(ends[i].clone().addScaledVector(across,k),n,t,shade);
    quad(A,v(0,-1),v(1,-1),v(1,1),v(0,1));
  }
  // Clip parallel bars to each plane. A line across a folded quadrilateral
  // would float over the valley. Keep the ribs on the surface they support.
  function grid(face,n,axis,spacing,width,tile){
    const distances=face.map(p=>p.clone().sub(face[0]).dot(axis));
    for(let d=Math.ceil(Math.min(...distances)/spacing)*spacing;d<Math.max(...distances);d+=spacing){
      const cuts=[];
      for(let i=0;i<3;i++){
        const j=(i+1)%3,lo=distances[i],hi=distances[j];
        if((lo<d)!==(hi<d))cuts.push(face[i].clone().lerp(face[j],(d-lo)/(hi-lo)));
      }
      if(cuts.length===2&&cuts[0].distanceTo(cuts[1])>.16)
        strip(cuts[0],cuts[1],n,width,.032,tile,tile===K.T_DARK?.90:.52);
    }
  }
  function panel(a,b,c,clear=false){
    const face=[a,b,c],n=normal(a,b,c);
    if(clear?n.dot(face[0].clone().sub(new T.Vector3(176,y+6,9)))<0:n.y<0)n.negate();
    if(clear){
      for(const p of face)glass.push(...p.toArray());
      if(clear==="rooflight"){
        const rebate=face.map(p=>vertex(p.clone().addScaledVector(n,-.28),n,GLASS_START+2,.80));
        tri(A,...rebate);
      }
    }else{
      const first=A.c.length,daylight=1.18+.16*(n.z-n.x);
      tri(A,...face.map(p=>vertex(p,n,K.T_WHITE,daylight)));
      const underside=n.clone().negate();
      tri(A,...face.map(p=>vertex(p.clone().addScaledVector(underside,.07),underside,K.T_WHITE,.72)));
      for(let i=first;i<A.c.length;i+=3){A.c[i+1]*=.953;A.c[i+2]*=.786;}
    }
    const across=clear===true?new T.Vector3(n.z,0,-n.x).normalize():b.clone().sub(a).normalize();
    const tile=clear?K.T_DARK:K.T_GREY;
    grid(face,n,across,clear?2.05:1.43,clear?.052:.12,tile);
    grid(face,n,n.clone().cross(across),clear?1.65:3.2,clear?.058:.155,tile);
    for(let i=0;i<3;i++){
      const p=face[i],q=face[(i+1)%3];
      const key=edgeKey(p,q);
      if(!edges.has(key))edges.set(key,[p,q,n,clear]);
    }
  }
  // Pale Kalwall planes fan out from the spine. Only the narrow strip
  // directly below the roof plant and the outward-folding walls are glass.
  panel(westJamb,lip,westSeam);panel(lip,knee,westSeam);
  panel(westSeam,knee,ridge);panel(knee,crest,ridge);
  panel(crest,eastRidge,ridge,"rooflight");panel(ridge,eastRidge,corner,"rooflight");
  panel(eastRidge,crest,eastSeam);panel(crest,heel,eastSeam);
  panel(eastSeam,heel,end);panel(eastSeam,end,eastJamb);
  // The inner edge follows both brick wings. Close the sliver at the west
  // crease where the roof leaves the straight wall, and the east end cheek.
  const wallSeam=roof(162.3,15.65,16.4);
  panel(westJamb,westSeam,wallSeam);
  panel(wallSeam,westSeam,ridge);
  panel(wallSeam,ridge,corner,"rooflight");
  const westFoot=ground(westJamb.x,westJamb.z),eastWallFoot=ground(eastJamb.x,eastJamb.z);
  const kneeBase=roof(172.6,20.3,5.6);
  panel(westJamb,sill,westFoot,true);panel(westJamb,lip,sill,true);
  panel(sill,lip,kneeBase,true);panel(lip,knee,kneeBase,true);
  panel(knee,crest,middle,true);panel(knee,middle,kneeBase,true);
  panel(crest,heel,middle,true);panel(heel,end,eastFoot,true);
  panel(heel,eastFoot,middle,true);panel(end,eastJamb,eastWallFoot,true);
  panel(end,eastWallFoot,eastFoot,true);
  const base=[sill,kneeBase,middle,eastFoot];
  for(let i=1;i<base.length;i++){
    const a=base[i-1],b=base[i],lo=ground(a.x,a.z),hi=ground(b.x,b.z);
    if(a.y>lo.y+.15)panel(a,b,lo,true);
    if(b.y>hi.y+.15)panel(b,hi,lo,true);
  }
  // Main folds have raised silver caps visible edge-on at the west entrance.
  const glassFolds=new Set([[westJamb,westFoot],[westJamb,sill],[sill,lip],[lip,kneeBase],
    [knee,kneeBase],[knee,middle],[kneeBase,middle],[crest,middle],[middle,heel],
    [heel,eastFoot],[end,eastFoot],[eastJamb,eastWallFoot]].map(([a,b])=>edgeKey(a,b)));
  for(const [key,[a,b,n,clear]] of edges){
    if(clear===true&&!glassFolds.has(key))continue;
    const across=b.clone().sub(a).cross(n).normalize(),width=clear?.29:.22;
    strip(a,b,n,width,.065,K.T_GREY,clear?.97:.70);
    for(const sign of [-1,1]){
      const side=across.clone().multiplyScalar(sign),offset=side.clone().multiplyScalar(width/2);
      strip(a.clone().add(offset),b.clone().add(offset),side,.13,0,K.T_GREY,.82);
    }
  }
  // A pair of doors is recessed behind the pointed west end of the atrium.
  const entry=[westFoot,sill].map(p=>[p.x,p.z]),entryEdge=edgeAt([entry[0],entry[1],[167,14]],0);
  const entryGrade=gh(...along(entryEdge,.48))+.03;
  for(const t of [.32,.48,.64])
    box(A,along(entryEdge,t,-.52),entryGrade,.085,2.46,.12,entryEdge.ry,K.T_GREY,.88);
  box(A,along(entryEdge,.48,-.52),entryGrade+2.42,entryEdge.L*.32,.11,.12,entryEdge.ry,K.T_GREY,.88);
  for(const [a,b] of [[.32,.48],[.48,.64]]){
    wallQ(A,along(entryEdge,a,-.57),along(entryEdge,b,-.57),entryEdge.n,
      entryGrade,entryGrade,entryGrade+2.42,GLASS_START+2,0,1,0,.72);
  }
  const panes=new T.BufferGeometry();
  panes.setAttribute("position",new T.Float32BufferAttribute(glass,3));panes.computeVertexNormals();
  const material=new T.MeshStandardMaterial({color:0x283b3a,metalness:.30,roughness:.16,envMapIntensity:.65,
    transparent:true,opacity:.84,side:T.DoubleSide,depthWrite:false});
  material.forceSinglePass=true;
  const southGlass=new T.Mesh(panes,material);southGlass.name="74-atrium-glass";
  // The original building mesh remains the parent for collapse and restore.
  b.mesh.attach(southGlass);
  Object.assign(b,{fl:shell.fl,h:shell.h,top:shell.top,H:shell.H,floorSource:"아이아크·한국건축가협회 및 서울시 건축물대장, 지상4층 지하1층"});
  return built;
}

// 71-2. 포스에이씨·아오야마 설계 설명의 폭 36.2 m, 높이 15.6 m 타원 아치와 3 m 처마.
// https://m.ancbook.com/contents/anc/2000/10/200010030273.htm
// 운영기관 사진: 양 끝의 녹색 유리벽은 금속 외피 안쪽에 물려 있고 긴 측면에도 연속창이 있다.
// https://spolex.snu.ac.kr/intro/intro01.php
// The gym's north parking façade has an enclosed bridge over a recessed
// glazed ground floor. Its two ends meet masonry wings at the survey line.
function gymNorth(P){
  const e=P.map((_,i)=>edgeAt(P,i)).find(e=>e.n[1]<-.8&&e.L>65);
  return e;
}
function gymOutline(P){
  // 북쪽 유리 통로 밑으로 들어간 1층. 비율은 본관 북쪽 변(원래 외곽선의 20.2m 지점부터) 기준으로 고쳐 같은 자리에 둔다.
  const e=gymNorth(P),left=.018,right=.780,setback=7.45;
  const i=P.indexOf(e.a);
  return [...P.slice(0,i+1),along(e,left),along(e,left,-setback),
    along(e,right,-setback),along(e,right),...P.slice(i+1)];
}
function gymParkingFace(A,c,pa,pc,ba,bc,y,hi,shade){
  const {e,f,k,FH}=c,n=e.n;
  const parking=n[0]>.86&&e.L>65,back=n[1]<-.80&&e.L>42;
  if(!(parking||back))return false;
  const bay=Math.hypot(pc[0]-pa[0],pc[1]-pa[1]);
  const at=(t,d)=>[pa[0]+(pc[0]-pa[0])*t+n[0]*d,pa[1]+(pc[1]-pa[1])*t+n[1]*d];
  const panel=(l,r,lo,top,d,t)=>{
    if(top>lo)wallQ(A,at(l,d),at(r,d),n,lo,lo,top,t,0,1,0,shade);
  };
  if(back||parking){
    if(f!==c.nf-1)return true;
    const street=back?gh(99.998,-663.444):gh(161.745,-620.552),low=Math.min(street,gh(...at(0,0)),gh(...at(1,0)))-.28,high=c.Y0+c.nf*FH;
    const sill=street+(back?.24:.45),head=Math.min(high-.30,street+(back?3.7:2.58));
    const l=back?.015:.10,r=1-l;
    panel(0,1,low,sill,0,K.GYM_TILE);panel(0,l,sill,head,0,K.GYM_TILE);panel(r,1,sill,head,0,K.GYM_TILE);
    panel(l,r,sill,head,-.20,back?K.DGLASS:GLASS_START+2);
    for(const x of [l,r])box(A,at(x,-.06),sill,.075,head-sill,.28,e.ry,K.T_GREY,.89);
    const cols=parking?8:2,rows=parking?6:2;
    for(let j=1;j<cols;j++)box(A,at(l+(r-l)*j/cols,.012),sill,.055,head-sill,.097,e.ry,K.T_WHITE,.86);
    for(let j=1;j<rows;j++)box(A,at(.5,.012),sill+(head-sill)*j/rows,bay*(r-l),.051,.097,e.ry,K.T_WHITE,.86);
    if(parking&&k%2===0&&high>street+5.8){
      const strip=street+5.03;
      panel(0,1,head,strip,0,K.GYM_TILE);panel(0,.25,strip,strip+.40,0,K.GYM_TILE);panel(.75,1,strip,strip+.40,0,K.GYM_TILE);
      panel(.25,.75,strip,strip+.4,-.14,K.DGLASS);panel(0,1,strip+.40,high,0,K.GYM_TILE);
    }else panel(0,1,head,high,0,K.GYM_TILE);
    return true;
  }
  return false;
}
// 71동 덩어리 나누기. 2026-08 로드뷰(체육관 진입로 앞 1213022829, 방위 76도와 160도)와 2026-01 항공사진을 같이 읽었다.
// 큰 지붕의 본관은 뒤로 물러나 있고, 길 쪽에는 두 층 날개가 곧게 72m 이어진다. 날개 남쪽 절반은 1층이 기둥만 남고 비어 있어
// OSM 외곽선(1층 벽)이 거기서 꺾여 들어간다. 맨 끝 15m 는 1층까지 막힌 덩어리다. 외곽선 서쪽 끝은 건물이 아니라 다듬은 나무가 선 잔디 비탈이다.
// 높이는 현관 바닥에서 날개 10.5m, 본관 17.9m(로드뷰 한 지점에서 잰 값이라 1m 안쪽 오차).
const GYM_HALL=[[101.7,-565.4],[68.5,-646.5],[132.8,-671.8],[165.2,-590.4]];
const GYM_FOOT=[[106.2,-554.3],[103.7,-560.4],[98.5,-558.3],[95.4,-566],[92.1,-564.7],[76.6,-603],[60.4,-643.3],[68.5,-646.5],[101.7,-565.4],[165.2,-590.4],[169.7,-579.3]];
const GYM_WING=[[112.2,-539.5],[103.7,-536.2],[76.6,-603],[60.4,-643.3],[68.5,-646.5],[101.7,-565.4],[165.2,-590.4],[169.7,-579.3],[106.2,-554.3]];
const GYM_END=[[103.7,-536.2],[97.8,-550.7],[106.3,-554.1],[112.2,-539.5]];
const GYM_LAWN=[[42.5,-627.6],[49.7,-639.1],[59.6,-642.8],[75.8,-602.7],[61.5,-597],[67.1,-583.3],[61.4,-581]];
const GYM_BAY=2.775,GYM_RISE=[4.94,17.9,10.5];
// 벽 한 칸에 창 하나. l, r 은 칸 안 좌우 비율, d 는 물러난 깊이
function gymWindow(A,e,at,panel,bay,l,r,y,hi,sill,head,d,tile,split){
  panel(0,1,y,sill,0,K.GYM_TILE);panel(0,1,head,hi,0,K.GYM_TILE);
  if(l>0)panel(0,l,sill,head,0,K.GYM_TILE);if(r<1)panel(r,1,sill,head,0,K.GYM_TILE);
  panel(l,r,sill,head,-d,tile);
  for(const u of split)box(A,at(u,-d+.06),sill,.07,head-sill,.12,e.ry,K.STEEL,.86);
  box(A,at((l+r)/2,-d/2+.04),sill-.05,bay*(r-l),.07,d+.10,e.ry,K.T_WHITE,.96);
}
function gymTools(A,c,pa,pc,shade){
  const n=c.e.n,at=(t,d)=>[pa[0]+(pc[0]-pa[0])*t+n[0]*d,pa[1]+(pc[1]-pa[1])*t+n[1]*d];
  return {at,bay:Math.hypot(pc[0]-pa[0],pc[1]-pa[1]),panel:(l,r,lo,top,d,t)=>{if(top>lo)wallQ(A,at(l,d),at(r,d),n,lo,lo,top,t,0,1,0,shade);}};
}
// 1층: 기둥 사이로 1.5m 물러난 유리 현관, 그 북쪽은 막힌 벽에 나무 문 둘과 얇은 고창
function gymFootBay(A,c,pa,pc,ba,bc,y,hi,shade){
  const {e,f,k}=c;if(f!==0||e.n[0]>-.8)return false;
  const {at,panel}=gymTools(A,c,pa,pc,shade),low=Math.min(ba,bc),head=y+3.66;
  if(e.L<12){panel(0,1,low,head,0,K.DGLASS);panel(0,1,head,hi,0,K.GYM_TILE);return true;}
  if(e.a[1]<-602||Math.max(ba,bc)>y+1.3){panel(0,1,low,hi,0,K.GYM_TILE);return true;}
  if(k<8){
    panel(0,1,head,hi,0,K.GYM_TILE);panel(0,1,low,head,-1.5,K.DGLASS);
    box(A,at(.5,-.75),head-.02,GYM_BAY+.02,.06,1.5,e.ry,K.T_WHITE,.72);
    for(const u of [.02,.5])box(A,at(u,-1.44),low,.07,head-low,.10,e.ry,K.T_GREY,.9);
    box(A,at(.5,-1.44),y+2.15,GYM_BAY,.08,.10,e.ry,K.T_GREY,.9);
    return true;
  }
  const wood=k===9||k===10,top=y+2.55;
  if(wood){panel(0,1,low,top,-.10,K.WOOD);box(A,at(.5,.02),top,GYM_BAY+.02,.12,.26,e.ry,K.T_GREY,.92);}
  panel(0,1,wood?top:low,y+2.92,0,K.GYM_TILE);panel(0,1,y+3.46,hi,0,K.GYM_TILE);
  if(k===10||k===12){panel(0,.14,y+2.92,y+3.46,0,K.GYM_TILE);panel(.86,1,y+2.92,y+3.46,0,K.GYM_TILE);panel(.14,.86,y+2.92,y+3.46,-.14,K.DGLASS);}
  else panel(0,1,y+2.92,y+3.46,0,K.GYM_TILE);
  return true;
}
// 2층: 남쪽 끝 다섯 칸은 막힌 벽에 작은 창, 다음 일곱 칸은 이어진 유리 띠, 한 칸 쉬고 북쪽 열한 칸은 벽 기둥으로 끊은 창
function gymUpperBay(A,c,pa,pc,ba,bc,y,hi,shade){
  const {e,f,k}=c;if(f<0)return true;
  const {at,bay,panel}=gymTools(A,c,pa,pc,shade),F=c.FH,win=(l,r,a,b,d,t,s)=>{gymWindow(A,e,at,panel,bay,l,r,y,hi,y+F*a,y+F*b,d,t,s);return true;};
  if(e.n[0]<-.8&&e.L>60){
    if(k<5)return k%2?win(.34,.66,.32,.60,.20,K.DGLASS,[]):false;
    if(k<12)return win(0,1,.17,.68,.18,K.GLASS,[.01,.5]);
    return k>12&&k<24?win(.10,.90,.255,.66,.32,K.DGLASS,[.105,.5,.895]):false;
  }
  // 북쪽으로 이어진 같은 벽: 처음 세 칸은 막히고 그다음 네 칸은 가로로 긴 어두운 발코니 틈
  if(e.n[0]<-.8&&e.L>30)return k>0&&k<5?win(0,1,.40,.72,.85,K.DGLASS,[]):k>6&&k%3===1?win(.30,.70,.30,.60,.20,K.DGLASS,[]):false;
  if(e.n[1]>.85&&e.L>50)return k%3===1?win(.10,.90,.255,.66,.32,K.DGLASS,[.105,.5,.895]):false;
  return e.L>12&&e.L<30&&k%4===2?win(.30,.70,.30,.60,.20,K.DGLASS,[]):false;
}
// 클릭과 옥상 단장(campus-dressing.js 는 보이지 않는 이 메시의 윗면도 지붕으로 읽는다)이 쓰는 속 상자를 실제 덩어리로 바꾼다.
function gymPick(b,base){
  const pos=[];
  for(const [poly,h,foot] of [[GYM_HALL,GYM_RISE[1]-.6,-3],[GYM_WING,GYM_RISE[2]-.6,GYM_RISE[0]],[GYM_FOOT,GYM_RISE[0],-3],[GYM_END,GYM_RISE[0],-3]]){
    const P=area(poly)>0?poly:poly.slice().reverse(),top=base+h,low=base+foot,n=P.length;
    for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n];pos.push(a[0],low,a[1],a[0],top,a[1],c[0],top,c[1],a[0],low,a[1],c[0],top,c[1],c[0],low,c[1]);}
    for(const f of T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[])){
      const [u,v,w]=f.map(i=>P[i]),up=(v[1]-u[1])*(w[0]-u[0])-(v[0]-u[0])*(w[1]-u[1])>0;
      for(const q of up?[u,v,w]:[u,w,v])pos.push(q[0],top,q[1]);
    }
  }
  const g=new T.BufferGeometry(),m=b.mesh;g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.computeVertexNormals();
  m.geometry=g;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.updateMatrixWorld(true);b.bldGeo=null;
}
function gymComplex(A,b,P){
  const spot=[78.2,-590.2],base=gh(...spot)+.12,[F1,,]=GYM_RISE,bare={h:.03,d:.01,t:K.GYM_TILE},none=()=>{};
  gymPick(b,base);
  const twin=()=>Object.assign({},b),same={streetGrade:()=>spot,bay:GYM_BAY,lower:()=>K.GYM_TILE,tile:()=>K.GYM_TILE,par:{h:.62,d:.10,t:K.GYM_TILE}};
  buildOne(A,twin(),{...same,nf:1,fh:F1,outline:()=>GYM_FOOT,par:bare,roof:none,detailBay:gymFootBay});
  buildOne(A,twin(),{...same,nf:1,fh:F1,outline:()=>GYM_END,par:bare,roof:none});
  const wing=buildOne(A,twin(),{...same,nf:1,fh:F1,y0off:F1,outline:()=>GYM_WING,detailBay:gymUpperBay});
  flat(A,GYM_WING,base+F1,K.T_WHITE,.62,true);
  // 곧은 길 쪽 선(남쪽 끝에서 북으로). s 는 OSM 꺾임점(92.1, -564.7)에서 남쪽으로 잰 거리
  const front=edgeAt(GYM_WING,1),on=(s,d)=>along(front,(31.0-s)/front.L,d);
  for(let j=0;j<8;j++){const p=on(-23.5+5.2*j,-.37),g0=gh(...p);box(A,p,g0-.3,.66,base+F1-g0+.32,.74,front.ry,K.GYM_TILE,1);}
  for(const s of [19.6,24.8]){const p=on(s,.03),g0=gh(...on(s,.6));box(A,p,g0,1.7,2.35,.10,front.ry,K.DGLASS,.9);box(A,p,g0+2.35,1.9,.14,.34,front.ry,K.T_GREY,.95);}
  sign(A,on(-13,.02),front.n,wing.YT-1.02,2.7,.9,22);
  const hall=buildOne(A,b,{...same,nf:3,fh:(GYM_RISE[1]-.62)/3,bay:4.2,outline:()=>gymOutline(GYM_HALL),detailBay:gymParkingFace,roof:K.METAL,extra:gymGallery});
  // OSM 외곽선 밖에 있는 남쪽 끝 덩어리도 막는다
  if(!G.buildingAt._zartsGym){
    const inner=G.buildingAt,at=function(x,z,pad){const hit=inner.apply(this,arguments);if(hit||x<97||x>113||z<-555||z>-535)return hit;return !b.collapsed&&b.mesh.visible&&pip(x,z,GYM_END)?b:null;};
    at._zartsGym=1;if(inner._zartsW)at._zartsW=1;G.buildingAt=at;
  }
  // 비탈의 다듬은 주목과 소나무, 관목(로드뷰 왼쪽 앞)
  const K2=window.NatureKit,put=list=>list.map(([sp,x,z,h,w])=>({sp,x,z,y:gh(x,z)-.06,h,w}));
  if(K2&&K2.plantTrees){
    const trees=K2.plantTrees(put([["fir",55.2,-584.4,4.4,4.6],["fir",63.6,-588.8,5.6,5.0],["fir",50.2,-604.5,6.2,4.2],["pine",56.2,-594.6,5.0,4.2],["pine",47.6,-618.4,5.4,4.4],["fir",54.4,-619.6,5.0,3.4],["pine",53.6,-632.6,6.0,4.6]]),{name:"gym-lawn-trees",shadow:true});
    const shrubs=K2.plantShrubs(put([[58.9,-586.6],[60.2,-592.6],[54.0,-597.5],[66.4,-590.6],[51.4,-611.4],[56.8,-603.0],[70.6,-596.4],[52.9,-623.8]].map((q,i)=>[i%3?"yew":"azalea",q[0],q[1],.9+.1*(i%4),1.5+.2*(i%3)])),{name:"gym-lawn-shrubs"});
    for(const m of [].concat(trees,shrubs))if(m){G.scene.add(m);b.mesh.attach(m);}
  }
  return hall;
}
function gymGallery(A,c){
  const e=gymNorth(clean(c.b.p)),l=.24,r=.83,span=e.L*(r-l),mid=(l+r)/2;
  const y=gh(...along(e,.54,-.5))+.12,underside=y+3.42,base=underside+.30,head=base+2.02;
  const strip=(d,h,w,height,depth,t)=>box(A,along(e,mid,d),h,w,height,depth,e.ry,t,.92);
  strip(-2.69,underside,span+.09,.30,3.38,K.T_GREY);
  strip(-2.69,head,span+.14,.31,3.51,K.T_WHITE);
  for(const d of [-1.02,-4.34]){
    strip(d,base,span,.63,.14,K.WOOD);// 띠창 아래 갈색 판
    const n=d> -3?e.n:[-e.n[0],-e.n[1]];
    wallQ(A,along(e,l,d),along(e,r,d),n,base+.63,base+.63,head,K.DGLASS,0,1,0,.89);
    strip(d,base+1.32,span,.072,.17,K.STEEL);
    const bays=Math.round(span/1.66);
    for(let k=0;k<=bays;k++)box(A,along(e,l+(r-l)*k/bays,d),base+.62,.076,head-base-.62,.16,e.ry,K.STEEL,.91);
  }
  if(window.WoodlandTrees){
    const bushes=Array.from({length:17},(_,j)=>{
      const q=along(e,l+.018+(r-l-.036)*j/16,-5.65+.31*Math.sin(j*2.0));
      return {x:q[0],z:q[1],y:gh(...q)-.12,height:1.45+.31*Math.sin(j*1.2),width:2.5,color:0x93aa79};
    });
    const hedge=WoodlandTrees.instances("broad",bushes);hedge.name="gym-parking-hedge";G.scene.add(hedge);c.b.mesh.attach(hedge);
  }
  c.b.walkThrough=(x,z,pad=0)=>{
    if(pip(x,z,GYM_LAWN)&&segDist(x,z,GYM_LAWN[2],GYM_LAWN[3])>pad)return true;
    const dx=x-e.a[0],dz=z-e.a[1],u=(dx*Math.cos(e.ry)+dz*Math.sin(e.ry))/e.L,d=dx*e.n[0]+dz*e.n[1];
    return u>l+pad/e.L&&u<r-pad/e.L&&d> -7.43+pad;
  };
}

function poscoSportsCenter(A,b,P){
  const axis=edgeAt(P,longest(P));
  const ux=Math.cos(axis.ry),uz=Math.sin(axis.ry),vx=-uz,vz=ux;
  const us=P.map(p=>p[0]*ux+p[1]*uz),vs=P.map(p=>p[0]*vx+p[1]*vz);
  const u0=Math.min(...us),u1=Math.max(...us),vm=(Math.min(...vs)+Math.max(...vs))/2;
  const point=(u,v)=>[ux*u+vx*(v+vm),uz*u+vz*(v+vm)];
  const height=15.6,width=36.2,rim=0.28,setback=3.0,depth=width*.75;
  const mid=(u0+u1)/2,entry=mid+.13*(u1-u0),frontSign=vx<0?-1:1;
  const grade=gh(...point(entry,frontSign*(depth/2+1.5)))+.075;
  // The tube overhangs the inset rectangular base. Its entrance is on the
  // gym side; using the highest corner of the roof footprint lifts the doors.
  const uStart=u0+setback,uEnd=u1-setback;
  const corners=[[uStart,-depth/2],[uEnd,-depth/2],[uEnd,depth/2],[uStart,depth/2]];
  let foundation=Infinity;
  for(let i=0;i<4;i++){
    const [u,v]=corners[i],[a,c]=corners[(i+1)%4],cuts=Math.ceil(Math.hypot(a-u,c-v));
    for(let j=0;j<=cuts;j++)foundation=Math.min(foundation,gh(...point(u+(a-u)*j/cuts,v+(c-v)*j/cuts))-.20);
  }
  const bottom=grade+3.05;
  const theta=2.26,rx=width/2,ry=height/(1-Math.cos(theta)),yc=bottom-ry*Math.cos(theta);
  const slices=32,columns=Math.max(12,Math.round((u1-u0)/2.05));
  const profile=Array.from({length:slices+1},(_,i)=>{
    const a=-theta+2*theta*i/slices;
    // 물방울 단면은 처마 양쪽에서 아래로 다시 감긴다.
    const v=rx*Math.sin(a)+1.35*Math.cos(a),y=yc+ry*Math.cos(a);
    const dv=rx*Math.cos(a)-1.35*Math.sin(a),dy=-ry*Math.sin(a),len=Math.hypot(dv,dy);
    return {v,y,nv:-dy/len,ny:dv/len};
  });
  const vertex=(u,v,y,n,t,s,h,k)=>{
    const q=point(u,v),uv=tileUV(t,s,h);
    return [q[0],y,q[1],n[0],n[1],n[2],uv[0],uv[1],k];
  };
  const tint=(start,rgb)=>{
    for(let i=start;i<A.c.length;i+=3){A.c[i]*=rgb[0];A.c[i+1]*=rgb[1];A.c[i+2]*=rgb[2];}
  };
  const silver=[0.89,0.95,1.0],windowGlass=[0.60,0.83,0.74],roofGlass=[0.45,0.63,0.64];
  let sidePanes=0,endPanes=0;
  const curved=(l,r,p,q,t,depth,shade,inward=false,rgb=null)=>{
    const first=A.c.length;
    const V=(u,a,s,h)=>{
      const sign=inward?-1:1,n=[vx*a.nv*sign,a.ny*sign,vz*a.nv*sign];
      return vertex(u,a.v+a.nv*depth,a.y+a.ny*depth,n,t,t===K.T_WHITE?0.41:s,t===K.T_WHITE?0.53:h,shade);
    };
    quad(A,V(l,p,0,0),V(r,p,1,0),V(r,q,1,1),V(l,q,0,1));
    if(rgb)tint(first,rgb);
  };
  // 창은 긴 면 아래쪽과 지붕을 가로지르는 채광대 한 줄에만 있다. 나머지는 은빛 이음판이다.
  for(let j=0;j<columns;j++){
    const l=u0+(u1-u0)*j/columns,r=u0+(u1-u0)*(j+1)/columns,f=(j+0.5)/columns;
    for(let k=0;k<slices;k++){
      const p=profile[k],q=profile[k+1],side=k/slices<0.21||k/slices>0.77;
      const glass=(f>0.06&&f<0.92&&side)||(f>0.46&&f<0.56);
      if(glass){
        const tone=f>0.46&&f<0.56?roofGlass:windowGlass;
        const shade=0.80+0.14*(p.y-bottom)/height+0.035*Math.cos(j*1.7);
        const back=-.13,face=.018;
        curved(l,r-.11,p,q,GLASS_START+1,back,shade,false,tone);
        curved(r-.11,r,p,q,K.T_GREY,face,.75);sidePanes++;
        const returnV=(u,a,d,n)=>vertex(u,a.v+a.nv*d,a.y+a.ny*d,n,K.T_GREY,.48,.45,.72);
        for(const [u,sg] of [[l,1],[r-.11,-1]]){
          const n=[ux*sg,0,uz*sg];
          quad(A,returnV(u,p,back,n),returnV(u,q,back,n),returnV(u,q,face,n),returnV(u,p,face,n));
        }
        for(const [a,sg] of [[p,1],[q,-1]]){
          const n=[vx*a.ny*sg,-a.nv*sg,vz*a.ny*sg];
          quad(A,returnV(l,a,back,n),returnV(r-.11,a,back,n),returnV(r-.11,a,face,n),returnV(l,a,face,n));
        }
        if(k%2===0){
          const ledge={};
          for(const prop of ["v","y","nv","ny"])ledge[prop]=p[prop]*0.06+q[prop]*0.94;
          curved(l,r,ledge,q,K.T_GREY,0.03,0.69);
        }
      }else{
        curved(l,r-0.075,p,q,K.T_WHITE,0,0.81+0.035*Math.cos(j*1.2),false,silver);
        curved(r-0.075,r,p,q,K.T_GREY,0,0.76);
      }
    }
  }
  for(const [edge,sign] of [[u0,-1],[u1,1]]){
    const end=edge-sign*setback,n=[ux*sign,0,uz*sign];
    for(let k=0;k<slices;k++){
      const p=profile[k],q=profile[k+1];
      curved(Math.min(edge,end),Math.max(edge,end),p,q,K.T_GREY,-rim,0.85,true);
      const V=(a,d,s,h)=>vertex(edge,a.v+d*a.nv,a.y+d*a.ny,n,K.T_WHITE,s,h,1);
      quad(A,V(p,0,0,0),V(q,0,1,0),V(q,-rim,1,1),V(p,-rim,0,1));
    }
    // 수평 격자 커튼월: 수평선과 곡면의 교점을 구해 바깥쪽 유리만 곡선에 맞게 자른다.
    const insideEdges=y=>{
      const hits=[];
      for(let k=0;k<slices;k++){
        const p=profile[k],q=profile[k+1];
        if(Math.abs(p.y-q.y)<0.001||y<Math.min(p.y,q.y)-0.001||y>Math.max(p.y,q.y)+0.001)continue;
        hits.push(p.v+(q.v-p.v)*clamp((y-p.y)/(q.y-p.y),0,1));
      }
      return [Math.min(...hits),Math.max(...hits)];
    };
    const rows=7,cell=2.55,peak=yc+ry-0.003;
    for(let row=0;row<rows;row++){
      const lo=bottom+(peak-bottom)*row/rows,hi=bottom+(peak-bottom)*(row+1)/rows;
      const [a,b0]=insideEdges(lo),[c,d]=insideEdges(hi);
      for(let col=Math.floor(Math.min(a,c)/cell);col<Math.ceil(Math.max(b0,d)/cell);col++){
        const x=col*cell,limit=x+cell;
        const la=clamp(x,a,b0),lb=clamp(limit,a,b0),ha=clamp(x,c,d),hb=clamp(limit,c,d);
        if(lb-la<0.001&&hb-ha<0.001)continue;
        const shade=.79+.16*(lo-bottom)/height+.055*Math.cos(col*1.4);
        const pane=(v,y)=>vertex(end,v,y,n,GLASS_START+1,.04+.91*(v-x)/cell,.04+.90*(y-lo)/(hi-lo),shade);
        const first=A.c.length;quad(A,pane(la,lo),pane(lb,lo),pane(hb,hi),pane(ha,hi));tint(first,windowGlass);endPanes++;
        // Box sections at each meeting rail have real returns back to the glazing.
        const rail=(points,depth)=>{
          const V=(pt,z,nn)=>vertex(end+sign*z,pt[0],pt[1],nn,K.T_GREY,.51,.43,.75);
          quad(A,...points.map(q=>V(q,depth,n)));
          const ctr=points.reduce((c,q)=>[c[0]+q[0]/4,c[1]+q[1]/4],[0,0]);
          for(let i=0;i<4;i++){const l=points[i],r=points[(i+1)%4],dv=r[0]-l[0],dy=r[1]-l[1],ln=Math.hypot(dv,dy);
            if(ln<.001)continue;let nv=dy/ln,ny=-dv/ln;
            if(nv*(l[0]-ctr[0])+ny*(l[1]-ctr[1])<0){nv=-nv;ny=-ny;}
            const nn=[vx*nv,ny,vz*nv];quad(A,V(l,0,nn),V(r,0,nn),V(r,depth,nn),V(l,depth,nn));
          }
        };
        rail([[la,lo],[Math.min(la+.108,lb),lo],[Math.min(ha+.108,hb),hi],[ha,hi]],.145);
        const t=.095/(hi-lo);rail([[la,lo],[lb,lo],[lb+(hb-lb)*t,lo+.095],[la+(ha-la)*t,lo+.095]],.10);
      }
    }
  }
  API.poscoWindows={side:sidePanes,end:endPanes,porchDepth:setback};
  const basePlan=corners.map(([u,v])=>point(u,v));
  flat(A,basePlan,bottom,K.T_WHITE,1);
  for(let i=0;i<4;i++){
    const edge=edgeAt(basePlan,i),bays=Math.ceil(edge.L/3.6);
    for(let j=0;j<bays;j++){
      const a=along(edge,j/bays),c=along(edge,(j+1)/bays);
      for(let top=bottom;top>foundation;top-=3.8){
        const low=Math.max(foundation,top-3.8);
        wallQ(A,a,c,edge.n,low,low,top,K.WP,0,1,1-(top-low)/3.8,shadeK(edge.n));
      }
    }
  }
  // On the east elevation the entrance glass sits behind a white fascia and posts.
  box(A,point(entry,frontSign*(depth/2+.055)),grade,6.0,2.70,.10,axis.ry,GLASS_START+2,.92);
  const frameV=frontSign*(depth/2+.13);
  for(const d of [-3,-1.5,0,1.5,3])box(A,point(entry+d,frameV),grade,.075,2.70,.12,axis.ry,K.T_DARK,.90);
  box(A,point(entry,frameV),grade+2.22,6.07,.09,.12,axis.ry,K.T_DARK,.88);
  for(const d of [-.16,.16])box(A,point(entry+d,frameV+frontSign*.085),grade+.91,.045,.43,.07,axis.ry,K.STEEL,.94);
  box(A,point(entry,frontSign*(depth/2+1.55)),grade+2.75,7.4,.20,3.3,axis.ry,K.T_WHITE,1);
  let landingBase=grade-.18;
  for(const d of [-3.7,3.7])for(const off of [0,3.2])landingBase=Math.min(landingBase,gh(...point(entry+d,frontSign*(depth/2+off)))-.10);
  box(A,point(entry,frontSign*(depth/2+1.60)),landingBase,7.4,grade-landingBase,3.2,axis.ry,K.CONC,.92);
  for(const d of [-3.35,3.35])box(A,point(entry+d,frontSign*(depth/2+2.95)),grade,.20,2.75,.20,axis.ry,K.T_WHITE,.95);
  // Galvanized outside stair on the parking side near the northeast end.
  const stairU=ux>0?u1-7.5:u0+7.5,woodland=window.WoodlandTrees;
  const apronV=frontSign*(width/2+1.58),count=12,length=4.20;
  const floor=gh(...point(stairU,apronV))+.055,rise=2.11;
  for(let level=0;level<4;level++){
    const dir=level%2?-1:1,v=apronV+frontSign*(level%2)*1.25;
    for(let k=0;k<count;k++){
      const u=stairU+dir*length*((k+.5)/count-.5),y=floor+rise*(level+(k+1)/count);
      box(A,point(u,v),y-.10,length/count+.026,.12,1.20,axis.ry,K.T_GREY);
    }
    const landU=stairU+dir*(length/2+.43);
    box(A,point(landU,apronV+frontSign*.62),floor+rise*(level+1)-.12,.88,.15,2.46,axis.ry,K.T_GREY);
    for(const off of [-.48,.48]){
      const p=point(landU,apronV+frontSign*(.62+off)),foot=gh(...p)-.08;
      if(level===2||level===3)box(A,p,foot,.15,floor+rise*(level+1)-foot,.15,axis.ry,K.T_GREY);
    }
    const rails=count/2;
    for(let k=0;k<rails;k++){
      const a=point(stairU+dir*length*(k/rails-.5),v+frontSign*.58),b=point(stairU+dir*length*((k+1)/rails-.5),v+frontSign*.58);
      const y=floor+rise*(level+k/rails);
      box(A,a,y,.046,.86,.045,axis.ry,K.STEEL);
      const first=A.p.length;
      beam(A,a,b,y+.86,.047,.050,K.STEEL);
      for(let i=first;i<A.p.length;i+=3){
        const f=((A.p[i]-a[0])*ux+(A.p[i+2]-a[1])*uz)*dir/(length/rails);
        A.p[i+1]+=rise/rails*clamp(f,0,1);
      }
    }
  }
  const coords=(x,z)=>[x*ux+z*uz-stairU,(x*vx+z*vz-vm-apronV)*frontSign];
  b.walkThrough=(x,z,pad=0)=>{
    const [u,v]=coords(x,z);return Math.abs(u)<length/2+1.04-pad&&v>-.76+pad;
  };
  API.poscoStair=(x,z)=>{
    const [u,v]=coords(x,z);
    if(b.collapsed||b.mesh.visible===false||Math.abs(u)>length/2+.87||v<-.60||v>1.85)return null;
    const nearby=Math.hypot(G.P.x-x,G.P.z-z)<2.6;
    const previous=nearby?G.P.obj.position.y:gh(x,z);
    let best=null,gap=.46;
    for(let level=0;level<4;level++){
      const dir=level%2?-1:1,across=v-(level%2)*1.25;
      let candidate;
      if(Math.abs(u)<=length/2&&Math.abs(across)<=.60){
        const k=Math.min(count,1+Math.floor((dir*u/length+.5)*count));
        candidate=floor+rise*(level+k/count)+.02;
      }else if(dir*u>length/2&&Math.abs(v-.62)<=1.23){
        candidate=floor+rise*(level+1)+.03;
      }
      if(candidate!=null&&Math.abs(candidate-previous)<gap){
        best=candidate;gap=Math.abs(candidate-previous);
      }
    }
    return best;
  };
  if(woodland){
    const locations=[[.15,4.3,5.5],[.29,5.0,5.8],[.42,4.7,5.1],[.73,5.3,6.2]];
    const trees=locations.map(([u,d,height])=>{
      const q=point(u0+(u1-u0)*u,frontSign*(width/2+d));
      return {x:q[0],z:q[1],y:gh(...q)-.07,height,width:height*.70,color:0xaec29b};
    });
    const grove=woodland.instances("pine",trees);grove.name="posco-parking-pines";G.scene.add(grove);b.mesh.attach(grove);
  }
  b.ground=foundation;b.fl=4;b.top=yc+ry;b.h=b.top-grade;b.H=b.top-foundation;b.floorSource="서울대 포스코스포츠센터 시설 안내";
  if(b.labelS)b.labelS.position.y=b.top+5;
  return {Y0:grade,YT:b.top,FMIN:0,quads:Math.round((u1-u0)/2.05)*slices,front:longest(P)};
}
/* 서울시 서울미래유산 「서울대학교 예술관」의 실물 사진을 판독했다.
   https://futureheritage.seoul.go.kr/futureHeritageMeet/futureHeritage/view.do?htNo=313
   50동 출입층은 미대 2026학년도 수시 실기평가 안내의 “50동 2F 출입구”를 따른다.
   51동은 사진에서 동 번호와 중정 입면을 함께 확인할 수 있다. 52동의 회색 단과
   51동 회색 계단탑은 깊이를 둔다. 사진에 보이지 않는 깊이와 치수는 근사값이다.
   54·55동은 https://music.snu.ac.kr/content/vision 의 리모델링 이력이 있어 촬영 당시 외관을 기준으로 한다. */
function studioArcade(A,c){
  const e=edgeAt(c.P,c.front);
  const bays=Math.max(1,Math.round(e.L/5.0));
  const depth=1.05;
  // 작업장 앞 포장면은 각 꼭짓점에서 실제 지형 높이를 따르게 한다.
  function pavingVertex(t,offset,u,v){
    const p=along(e,t,offset);
    return [p[0],gh(p[0],p[1])+0.09,p[1],0,1,0,...tileUV(K.PAVE,u,v),0.86];
  }
  for(let bay=0;bay<bays;bay++){
    const lo=bay/bays,hi=(bay+1)/bays;
    quad(A,pavingVertex(lo,0,0,0),pavingVertex(hi,0,1,0),pavingVertex(hi,2.4,1,1),pavingVertex(lo,2.4,0,1));
    const left=along(e,lo,-depth),right=along(e,hi,-depth);
    const middle=along(e,(lo+hi)/2,-depth/2);
    box(A,middle,c.Y0-0.12,e.L/bays,0.16,depth,e.ry,K.PAVE,0.92);
    wallQ(A,left,right,e.n,c.Y0,c.Y0,c.Y0+c.FH,K.SHOP,0,1,0,0.65);
    const pier=along(e,lo+0.02/bays,-depth/2);
    box(A,pier,c.Y0-0.15,0.45,c.FH+0.15,depth,e.ry,K.BRK,0.88);
    // 창 사이에 넓은 벽돌 보가 있고 하부의 분절 아치는 거의 수평에 가깝다.
    for(let j=0;j<6;j++){
      const arc=u=>c.Y0+c.FH-0.78+0.43*Math.sin(Math.PI*u);
      const u=j/6,v=(j+1)/6;
      const a=along(e,(bay+u)/bays),b=along(e,(bay+v)/bays);
      wallQ(A,a,b,e.n,arc(u),arc(v),c.Y0+c.FH,K.BRK,u,v,0.83,0.9);
      const insideA=along(e,(bay+u)/bays,-depth),insideB=along(e,(bay+v)/bays,-depth);
      const underside=(pt,y,x,z)=>[pt[0],y,pt[1],0,-1,0,...tileUV(K.T_GREY,x,z),0.62];
      quad(A,underside(a,arc(u),u,0),underside(b,arc(v),v,0),
             underside(insideB,arc(v),v,1),underside(insideA,arc(u),u,1));
    }
  }
  box(A,along(e,1-0.02/bays,-depth/2),c.Y0-0.15,0.45,c.FH+0.15,depth,e.ry,K.BRK,0.88);
}

// The circular recess in the mapped footprint has a radius of about 13.5 m.
// The music college photo shows low concentric timber rows and breaks for stairs.
function musicCourtyard(A,c){
  musicCourtSkin49(A,c);
  const center=[275.02,-160.99],r=9.0,N=54;
  const xy=(radius,angle)=>[center[0]+radius*Math.cos(angle),center[1]+radius*Math.sin(angle)];
  const ground=pt=>gh(...pt)+.068;
  const xyz=(pt,y,n,t,x,z,k)=>[pt[0],y,pt[1],...n,...tileUV(t,x,z),k];
  const color=K.PAVE,up=[0,1,0];
  for(let ring=0;ring<9;ring++)for(let i=0;i<N;i++){
    const l=2*Math.PI*i/N,h=2*Math.PI*(i+1)/N;
    const a=xy(ring,l),b=xy(ring,h),d=xy(ring+1.014,l),e=xy(ring+1.014,h);
    const vertex=(p,u,v)=>xyz(p,ground(p),up,color,u,v,.95);
    quad(A,vertex(a,0,0),vertex(b,1,0),vertex(e,1,1),vertex(d,0,1));
  }
  const start=-1.76,end=1.67;
  for(let row=0;row<5;row++){
    const inner=r+.70*row,outer=inner+.68;
    for(let i=0;i<N;i++){
      const a=start+(end-start)*i/N,b=start+(end-start)*(i+1)/N,m=(a+b)/2;
      const p=xy(inner,a),q=xy(inner,b),s=xy(outer,a),t=xy(outer,b);
      if([p,q,s,t].some(pt=>pip(pt[0],pt[1],c.P)))continue;
      const aisle=Math.abs(m+.23)<.14||Math.abs(m-.96)<.09,mat=aisle?K.T_GREY:K.WOOD;
      const top=ground(xy((inner+outer)/2,m))+.167*(row+1);
      const face=(pt,y,n,u,v,k)=>xyz(pt,y,n,mat,u,v,k*(aisle?1:.59));
      const up=[0,1,0],normal=[-Math.cos(m),0,-Math.sin(m)];
      quad(A,face(p,top,up,0,0,.93),face(q,top,up,1,0,.93),face(t,top,up,1,1,.93),face(s,top,up,0,1,.93));
      const lo=aisle?top-.15:top-.065;
      quad(A,face(p,lo,normal,0,0,.63),face(q,lo,normal,1,0,.63),face(q,top,normal,1,1,.76),face(p,top,normal,0,1,.76));
      if(!aisle&&i%3===1){
        const foot=xy(inner+.12,m),base=Math.min(top-.08,gh(...foot)-.12);
        box(A,foot,base,.095,top-base-.035,.18,m+Math.PI/2,K.T_DARK,.76);
      }
    }
  }
}
// Photographed service entrance on the east of 52. The copper riser turns
// over the glazed side door; the adjoining workshop has a broad inward sill.
function eastWorkshop52(A,c){
  const e=closestStudioEdge(c.P,220.9,-185.6),u=e.L*.46,at=(s,d)=>along(e,s/e.L,d);
  const y=gh(...at(u,.8))+.07,door=u+.34,win=u-2.75;
  box(A,at(win,.055),y+.15,3.45,2.12,.12,e.ry,K.DGLASS,.70);
  for(const s of [-1.74,0,1.74])box(A,at(win+s,.14),y+.13,.065,2.18,.11,e.ry,K.T_DARK,.84);
  box(A,at(win,.16),y+1.26,3.50,.074,.14,e.ry,K.STEEL,.75);
  box(A,at(door,.08),y,1.06,2.15,.16,e.ry,K.DGLASS,.76);
  const copper=K.TERRA,top=y+2.72;
  beam(A,at(door-.54,.22),at(door+2.82,.22),top,.094,.094,copper,.79);
  cyl(A,...at(door+2.82,.22),y+.18,top+.08,.062,8,copper,.79);
  for(const s of [door-.38,door+.88,door+2.55])box(A,at(s,.16),top-.035,.055,.17,.25,e.ry,K.STEEL,.67);
  box(A,at(door+2.12,.47),y,.90,1.30,.66,e.ry,K.T_GREY,.81);
}

// End of the low art studio in the winter approach. The granite flights
// turn at a right angle around a level square; the delivery road stays open.
function artLanding50(A,c){
  const e=closestStudioEdge(c.P,137.8,-79.6),m=.64*e.L,at=(u,d)=>along(e,(m+u)/e.L,d);
  const y=gh(...at(0,4.5))+.07,width=6.6,run=.45;
  for(let j=0;j<4;j++){
    const d=3.25+j*run,level=y+.155*(4-j),left=at(-width*.5+.21-j*run,5.65);
    box(A,at(0,d),level-.27,width,.27,run+.02,e.ry,K.PAVE,.84);
    box(A,left,level-.27,run+.025,.27,Math.max(.5,4.90-j*run*2),e.ry,K.PAVE,.85);
  }
  API.art50Floor=(x,z)=>{
    if(c.b.collapsed||!c.b.mesh.visible)return;
    const center=at(0,0),dx=x-center[0],dz=z-center[1];
    const u=dx*Math.cos(e.ry)+dz*Math.sin(e.ry),d=dx*e.n[0]+dz*e.n[1];
    let best;
    for(let j=0;j<4;j++){
      const level=y+.155*(4-j),sideU=-width*.5+.21-j*run,sideD=Math.max(.5,4.90-j*run*2);
      if(Math.abs(u)<=width*.5&&Math.abs(d-3.25-j*run)<=(run+.02)*.5||
         Math.abs(u-sideU)<=(run+.025)*.5&&Math.abs(d-5.65)<=sideD*.5)
        best=Math.max(best??-Infinity,level);
    }
    return best;
  };
  const u=2.45,base=gh(...at(u,1.6));
  for(const side of [-1,1])box(A,at(u+side*.76,1.62),base-.06,.085,1.86,.10,e.ry,K.STEEL,.91);
  box(A,at(u,1.62),base+.47,1.55,1.37,.12,e.ry,K.DGLASS,.78);
}

// 2026-08 로드뷰(음대 앞 갈림길 1213022772): 지도에는 좁은 계단 하나로 그려진 자리가 실제로는 폭 6m쯤의 밝은 콘크리트 계단이고 양옆에 낮은 난간벽이 선다.
// 계단 발치가 지도 선보다 북쪽에 있어, 원래 길 계단(가운데 2m)은 그대로 두고 그 북쪽으로 두 폭을 잇는다.
function hillStairs49(A){
  const a=[244,-159.3],b=[261,-157.45],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ry=Math.atan2(dz,dx);
  const at=(s,d)=>[a[0]+(dx*s-dz*d)/L,a[1]+(dz*s+dx*d)/L],mid=s=>gh(...at(s,0));
  // 비탈이 시작하고 끝나는 자리를 가운데 높이에서 찾아 그 사이를 곧은 경사로 잇는다
  const y0=mid(0),y1=mid(L);if(y1-y0<1.5)return;
  let s0=0,s1=L;while(s0<L&&mid(s0)<y0+.35)s0+=.25;while(s1>s0&&mid(s1)>y1-.25)s1-=.25;
  s0=Math.max(0,s0-1.2);s1=Math.min(L,s1+.6);
  const n=Math.max(8,Math.round((y1-y0)/.16)),run=(s1-s0)/n,rise=(y1-y0)/n;
  for(let i=0;i<n;i++){
    const y=y0+rise*(i+1),s=s0+run*(i+.5);
    box(A,at(s,-3.15),y-1.8,run+.02,1.83,4.15,ry,K.T_GREY,.80,K.T_WHITE);
    for(const d of [-5.36,1.32])box(A,at(s,d),y-2.2,run+.02,2.85,.26,ry,K.CONC,1.08);
  }
}
function musicCourtSkin49(A,c){
  const focus=[275.02,-160.99];
  for(let i=0;i<c.P.length;i++){
    const e=edgeAt(c.P,i),mid=along(e,.5),x=focus[0]-mid[0],z=focus[1]-mid[1],r=Math.hypot(x,z);
    if(r>19.4||r<5||e.n[0]*x+e.n[1]*z<r*.78||e.L<2)continue;
    const cap=c.YT+.19;
    // Five thin aluminium sunshades follow the concave glass gallery.
    for(let j=0;j<5;j++)beam(A,along(e,0,.17),along(e,1,.17),cap-2.72+j*.59,.097,.33,K.STEEL,.90);
    const bays=Math.max(1,Math.round(e.L/3.60));
    for(let j=0;j<bays;j++)box(A,along(e,j/bays,.06),cap-2.82,.074,2.91,.13,e.ry,K.METAL,.90);
  }
}

function musicPracticeOutline(P){
  const out=[];
  for(const q of P){
    if(q[0]>=145.9&&q[0]<=163.1&&q[1]>=-42&&q[1]<=-24.5){
      const a=[q[0]+3.24,q[1]-1.83];out.push(a);
      if(Math.hypot(q[0]-151.4,q[1]+33.1)<.22){
        out.push([a[0]+2.28,a[1]-1.35],[a[0]+3.43,a[1]+.62]);
      }
    }else out.push(q);
  }
  return out;
}
function practiceLink55(A,c){
  const e=closestStudioEdge(c.P,157.55,-35.72),width=e.L;
  const floor=gh(...along(e,.5,.15))-.25,top=c.YT+.035;
  for(let j=0;j<4;j++){
    const y=floor+(top-floor)*j/4,h=(top-floor)/4;
    wallQ(A,along(e,0,.069),along(e,1,.069),e.n,y,y,y+h,K.WP,.04,.93,0,.86);
    if(j===1||j===2){
      const pane=along(e,.52,.145);box(A,pane,y+h*.24,width*.82,h*.48,.09,e.ry,K.DGLASS,.78);
      box(A,along(e,.50,.194),y+h*.24,.045,h*.48,.07,e.ry,K.STEEL,.80);
    }
  }
  // The setbacks release a strip of the original simplified footprint.
  c.b.walkThrough=(x,z,pad=0)=>!pip(x,z,c.P)&&c.P.every((a,i)=>segDist(x,z,a,c.P[(i+1)%c.P.length])>pad);
  for(const point of [[151,-40],[163,-31]]){
    const brick=closestStudioEdge(c.P,...point),p=along(brick,.46,.065);
    box(A,p,c.YT-2.77,.32,.31,.09,brick.ry,K.T_DARK,.60);
    for(let j=0;j<3;j++)box(A,along(brick,.46,.117),c.YT-2.74+j*.082,.28,.024,.036,brick.ry,K.METAL,.61);
  }
}

function studioPipes521(A,c){
  const e=closestStudioEdge(c.P,196,-214.5),w=e.L,at=(t,d)=>along(e,t,d);
  const station=.67,grade=gh(...at(station,.5)),y=grade+2.94;
  beam(A,at(.32,.19),at(.74,.19),y,.098,.12,K.TERRA,.77);
  beam(A,at(.44,.215),at(.73,.215),y-.19,.071,.10,K.T_GREY,.72);
  cyl(A,...at(station,.23),grade+.16,y+.09,.073,8,K.TERRA,.76);
  for(let j=0;j<6;j++)box(A,at(.34+j*.073,.12),y-.22,.065,.39,.28,e.ry,K.STEEL,.72);
  const rack=.85,level=gh(...at(rack,1.35)),span=Math.min(2.6,w*.12);
  box(A,at(rack,1.42),level+.13,span,.15,.96,e.ry,K.WOOD,.74);
  for(let j=0;j<5;j++)box(A,at(rack+(j-2)*.18/w,1.42),level+.29+j*.044,span*.72,.055,.73,e.ry,K.WOOD,.67+.035*j);
}

function serviceWing9(A,c){
  const e=closestStudioEdge(c.P,323.1,202.7),base=c.Y0;
  for(const t of [.18,.46,.75]){
    const w=Math.min(1.12,e.L*.07),p=along(e,t,.39),y=gh(...p)+.09;
    box(A,p,y,w,.73,.48,e.ry,K.T_GREY,.92);
    const face=along(e,t,.645);box(A,face,y+.11,w*.73,.52,.05,e.ry,K.T_DARK,.8);
    for(let j=0;j<6;j++)box(A,along(e,t,.68),y+.13+j*.085,w*.76,.03,.038,e.ry,K.STEEL,.83);
  }
  const bays=Math.max(1,Math.floor(e.L/1.8));
  for(let k=0;k<bays;k++){
    const l=k/bays,r=(k+1)/bays,pa=along(e,l,.09),pb=along(e,r,.09),ga=gh(...pa),gb=gh(...pb);
    const row=base+.13;
    if(row>Math.max(ga,gb)+.06)wallQ(A,pa,pb,e.n,ga-.14,gb-.14,row,K.CONC,.04,.96,0,.80);
  }
}

function closestStudioEdge(P,x,z){
  return P.map((_,i)=>edgeAt(P,i)).reduce((a,b)=>segDist(x,z,a.a,a.c)<segDist(x,z,b.a,b.c)?a:b);
}
// 50's glass stair and door run up the seam between the two projecting
// brick volumes. The lower door follows the plaza rather than the hilltop.
function artEntry50(A,c){
  artLanding50(A,c);
  const e=closestStudioEdge(c.P,135.8,-79.2),width=2.20,m=.67,base=gh(...along(e,m,.76))+.16,top=c.YT+.08;
  box(A,along(e,m,.095),base,width,top-base,.24,e.ry,K.DGLASS,.82);
  for(const u of [-.51,.51])box(A,along(e,m+u*width/e.L,.23),base,.12,top-base,.33,e.ry,K.BRK);
  for(let h=2.44;h<top-base-.10;h+=1.76)box(A,along(e,m,.235),base+h,width,.057,.10,e.ry,K.T_DARK);
  box(A,along(e,m,.234),base,.06,top-base,.09,e.ry,K.T_DARK);
  for(let i=0;i<3;i++)box(A,along(e,m,.55+i*.32),base-.15-i*.13,width+.38,.17,.36,e.ry,K.T_GREY);
  sign(A,along(e,.10,.16),e.n,top-1.10,1.02,.64,1);
}
function artLoading51(A,c){
  const e=closestStudioEdge(c.P,140,-180.85),t=.50,w=e.L*.99,y=gh(...along(e,t,2))+.11,cap=y+3.48;
  box(A,along(e,t,1.64),cap,w,.20,3.55,e.ry,K.T_DARK);
  box(A,along(e,t,3.36),cap-.07,w,.26,.15,e.ry,K.METAL);
  for(const side of [-1,1]){
    const u=t+side*.43,p=along(e,u,3.21),foot=gh(...p);
    cyl(A,p[0],p[1],foot-.05,cap,.11,8,K.STEEL,.87);
    box(A,along(e,u,1.66),cap-.13,.11,.14,3.40,e.ry,K.STEEL,.92);
  }
  box(A,along(e,t,.17),y,w*.66,2.73,.38,e.ry,K.DGLASS,.75);
  for(let i=0;i<4;i++)box(A,along(e,t-.25+i*.165,.375),y,.057,2.73,.095,e.ry,K.STEEL);
  for(const u of [.21,.71])box(A,along(e,u,1.68),cap-.15,.11,.08,1.10,e.ry,K.T_WHITE);
}
// The cream courtyard block is on the southern parking face, where two low
// rounded windows share a single projecting two-storey volume.
function artCourt52(A,c){
  eastWorkshop52(A,c);
  const e=closestStudioEdge(c.P,196,-158.04),depth=.68,grade=gh(...along(e,.5,1.25))+.10;
  const face=(lo,hi,bottom,top,offset,tile)=>wallQ(A,along(e,lo,offset),along(e,hi,offset),e.n,bottom,bottom,top,tile,0,1,0,.95);
  for(const u of [.04,.50]){
    const w=.42,h=2.5,head=grade+h;
    face(u,u+w,grade,head+.38,depth-.28,K.DGLASS);
    for(let i=0;i<8;i++){
      const a=i/8,b=(i+1)/8,arc=t=>head-.32+.32*Math.sqrt(Math.max(0,1-(2*t-1)**2));
      wallQ(A,along(e,u+w*a,depth),along(e,u+w*b,depth),e.n,arc(a),arc(b),head+.50,K.BEIGE,0,1,0,.91);
    }
    for(let i=0;i<4;i++)box(A,along(e,u+w*i/3,depth-.21),grade,.075,h,.085,e.ry,K.STEEL);
  }
  face(0,.04,grade,grade+3.0,depth,K.BEIGE);face(.46,.50,grade,grade+3.0,depth,K.BEIGE);face(.92,1,grade,grade+3.0,depth,K.BEIGE);
  for(let k=0;k<5;k++){
    const a=k/5,b=(k+1)/5;
    wallQ(A,along(e,a,depth),along(e,b,depth),e.n,grade+3.0,grade+3.0,grade+6.15,K.CREAM_WIN,0,1,0,.94);
  }
  box(A,along(e,.5,depth/2),grade+6.14,e.L,.13,depth+.10,e.ry,K.BEIGE);
}

function studioCore(A,c){
  // Side views from the north access road locate the split staircase tower
  // on the short west end, with the loading canopy around its northern corner.
  const e=closestStudioEdge(c.P,121.0,-171.6),w=e.L*.91;
  // 좁은 계단창 양쪽의 회색 패널을 앞으로 빼어 홈을 만든다.
  const mid=.50,slot=w*.115;
  const center=along(e,mid,0.15);
  const ground=Math.min(c.Y0,gh(center[0],center[1]))-.16;
  const h=c.YT+c.parH+2.1-ground;
  const side=(w-slot)/2;
  for(const offset of [-1,1]){
    const pt=along(e,mid+offset*(slot+side)/(2*e.L),0.61);
    box(A,pt,ground,side,h,1.24,e.ry,K.STONE,0.94);
  }
  box(A,along(e,mid,0.04),ground,slot,h-0.85,0.22,e.ry,K.DGLASS,0.74);
  box(A,along(e,mid,0.61),ground+h-0.85,slot,0.85,1.24,e.ry,K.STONE,0.94);
  for(let y=ground+1.45;y<ground+h-.40;y+=1.45)for(const offset of [-1,1])
    box(A,along(e,mid+offset*(slot+side)/(2*e.L),1.242),y,side,.032,.016,e.ry,K.STEEL,.83);
  sign(A,along(e,mid+0.33*w/e.L,1.24),e.n,ground+h-1.38,1.17,.68,2);
}
function annexEntry(A,c){
  const e=edgeAt(c.P,c.front);
  // 짙은 벽돌 코너에 흰 번호를 단다.
  sign(A,along(e,.89,.12),e.n,c.YT-.78,1.5,.83,7);
  const doorWidth=Math.min(4.7,e.L*0.33),door=along(e,0.79,0.20);
  const base=gh(door[0],door[1]);
  box(A,door,base,doorWidth,3.2,0.45,e.ry,K.DGLASS,0.9);
  box(A,along(e,0.79,0.85),base+3.08,doorWidth+0.45,0.4,1.8,e.ry,K.T_GREY,1);
}
// Teaching blocks 9, 11 and 13 use different arrangements of the same dark
// brick infill and exposed white concrete. The opening sits behind the piers.
function teachingBay(A,c,pa,pc,low,high,base,head,light){
  if(c.f<0||Math.max(low,high)>base+.30)return false;
  const {e,b,k}=c,id=b.dong;
  const end=id==="13"?Math.abs(e.n[0])>.78:Math.abs(e.n[1])>.75;
  if(id==="9"&&end&&c.f===0)return false;
  const width=e.L/c.nb,ry=Math.atan2(pc[1]-pa[1],pc[0]-pa[0]);
  const at=(u,d)=>[pa[0]+(pc[0]-pa[0])*u+e.n[0]*d,pa[1]+(pc[1]-pa[1])*u+e.n[1]*d];
  const face=(a,b,lo,hi,d,t)=>wallQ(A,at(a,d),at(b,d),e.n,lo,lo,hi,t,0,1,0,light);
  const trim=(u,d,y,w,h,depth,t)=>box(A,at(u,d),y,w,h,depth,ry,t,light);
  const h=head-base;
  if(end){
    face(0,1,base,head,-.06,K.BRK);
    if(k===0||k===c.nb-1)trim(k===0?.045:.955,.07,base,.21,h,.29,K.T_WHITE);
    return true;
  }
  const sill=base+h*(id==="13"?.39:id==="11"?.43:.31);
  const winTop=head-(id==="9"?.42:.49);
  face(0,1,base,sill,0,K.BRK);face(0,1,winTop,head,0,K.T_WHITE);
  const l=id==="11"?.105:.035,r=1-l;
  face(0,l,sill,winTop,0,K.BRK);face(r,1,sill,winTop,0,K.BRK);
  face(l,r,sill,winTop,-.23,GLASS_START+3);
  trim((r+l)/2,-.10,sill-.035,(r-l)*width,.085,.30,K.T_WHITE);
  trim(.5,-.22,sill,.056,winTop-sill,.10,K.STEEL);
  if(id==="9"||id==="13"){
    const d=id==="9"&&c.f>0?.68:.29;
    trim(.02,d*.31,base,.16,h,d+.19,K.T_WHITE);
  }else if(k%2===0)trim(.035,.09,base,.23,h,.40,K.T_WHITE);
  return true;
}
// West-side glass doors, granite sill and short flights are visible from the lane beside 9.
function teachingEntrance9(A,c){
  const west=c.P.map((_,i)=>edgeAt(c.P,i)).filter(e=>e.n[0]<-.76&&e.L>16);
  for(const [tx,tz] of [[337,179],[309,225]]){
    const e=west.reduce((a,b)=>segDist(tx,tz,a.a,a.c)<segDist(tx,tz,b.a,b.c)?a:b);
    const t=clamp(((tx-e.a[0])*Math.cos(e.ry)+(tz-e.a[1])*Math.sin(e.ry))/e.L,.10,.90);
    const near=along(e,t,2.0),foot=gh(...near)+.08,base=foot+.71,w=tx<315?6.45:3.95;
    box(A,along(e,t,.13),base,w,2.67,.30,e.ry,K.DGLASS,.78);
    for(const v of [-.44,0,.44])box(A,along(e,t+v*w/e.L,.32),base,.065,2.67,.09,e.ry,K.STEEL);
    for(let i=0;i<5;i++)box(A,along(e,t,1.84-i*.34),foot-.09,w+.35,.22+i*.14,.37,e.ry,K.T_GREY);
    box(A,along(e,t,.36),base+2.67,w+.42,.21,.80,e.ry,K.T_WHITE);
  }
}
// 2026-08 로드뷰(1213022756): 북쪽 길 면의 창은 층 줄이 아니라 처마에서 3m쯤 내려온 한 줄이다. 키 큰 짙은 틀 창 두 개를 높은 띠창이 잇고,
// 그 아래 길 높이에는 넓은 작업창이 드문드문 있다. 반입구가 있는 칸은 그 위쪽만 채운다.
function studioNorth521(A,c,pa,pc,ba,bc,y0,y1,shade,above){
  if(c.f<0)return false;
  const Y=c.Y0,top=Y+c.nf*c.FH,open=!above&&c.k%3===1;
  const rows=above?[[Y+c.FH,Y+7.6,K.BRK]]:[[Y,Y+2.9,K.BRK],[Y+2.9,Y+6.8,open?K.STUDIO:K.BRK],[Y+6.8,Y+7.6,K.BRK]];
  rows.push([Y+7.6,Y+11.5,c.k%4===1?K.BRK:K.HIGH_WINDOW],[Y+11.5,top,K.BRK]);
  for(const [lo,hi,tile] of rows){
    if(lo<y0-.01||lo>=y1-.01)continue;
    const l=tile===K.BRK?Math.max(lo,ba):lo,r=tile===K.BRK?Math.max(lo,bc):lo;
    if(l<hi||r<hi)wallQ(A,pa,pc,c.e.n,Math.min(l,hi),Math.min(r,hi),hi,tile,0,1,0,shade);
  }
  return true;
}
// Three sides of 52-1's long northern workshop entrance are photographed.
// The sloping ground meets the door independently of the building's roof datum.
// The September 2025 north panorama looks diagonally into this storage bay.
function studioLoadingBay(A,c,pa,pc,ba,bc,y0,y1,shade){
  const e=c.e,mid=(c.k+.5)/c.nb;
  if(e.L<33||e.n[0]>-.35||e.n[1]>-.70)return false;
  if(mid<.64||mid>.93)return studioNorth521(A,c,pa,pc,ba,bc,y0,y1,shade,false);
  const ground=gh(...along(e,.78,1.3)),head=ground+3.07,lo=ground-.45;
  if(y0>=head)return studioNorth521(A,c,pa,pc,ba,bc,y0,y1,shade,true);
  if(y1<lo)return false;
  if(y1>head)wallQ(A,pa,pc,e.n,head,head,y1,K.BRK,.02,.98,.02,.97,shade);
  const front=t=>along(e,t,0),back=t=>along(e,t,-3.1),a=c.k/c.nb,b=(c.k+1)/c.nb;
  const y=Math.max(y0,lo),top=Math.min(y1,head);
  wallQ(A,back(a),back(b),e.n,y,y,top,K.BRK,.02,.98,.02,.97,.58);
  if(c.k===Math.ceil(.64*c.nb-.5))wallQ(A,front(a),back(a),[Math.cos(e.ry),Math.sin(e.ry)],y,y,top,K.BRK,.03,.97,.03,.97,.71);
  if(c.k===Math.floor(.93*c.nb-.5))wallQ(A,back(b),front(b),[-Math.cos(e.ry),-Math.sin(e.ry)],y,y,top,K.BRK,.03,.97,.03,.97,.75);
  if(y1>=head)box(A,along(e,mid,-1.55),head-.085,e.L/c.nb+.02,.11,3.16,e.ry,K.BRK,.71);
  return true;
}
// 2026-08 로드뷰(1213022766): 동쪽 내리막길 모퉁이에 반쯤 올린 은색 셔터와 콘크리트 문설주, 같은 면 북쪽에는 검은 틀의 낮고 긴 작업창과 그 위 두 짝 창.
function studioShutter521(A,c){
  const g=closestStudioEdge(c.P,221.05,-199.4),y=gh(...along(g,.72,.7))+.04,w=3.6,h=2.7,at=(t,d)=>along(g,t,d);
  box(A,at(.737,.03),y-.4,w,h+.4,.10,g.ry,K.T_DARK,.34);
  for(let j=0;j<8;j++)box(A,at(.737,.115+(j%2)*.02),y+h-.16*(j+1),w,.15,.07,g.ry,K.STEEL,.86);
  box(A,at(.737,.16),y+h,w+.44,.32,.30,g.ry,K.STEEL,.80);
  for(const t of [-1,1])box(A,at(.737+t*(w/2+.15)/g.L,.10),y-.4,.30,h+.4,.24,g.ry,K.CONC,.96);
  const b=gh(...at(.27,.8)),pane=(m,u,lo,hh)=>{
    box(A,at(m,.035),b+lo,u,hh,.10,g.ry,K.DGLASS,.95);
    for(const t of [-.5,0,.5])box(A,at(m+t*u/g.L,.10),b+lo-.05,.075,hh+.1,.11,g.ry,K.T_DARK,.8);
    for(const v of [-.05,hh-.02])box(A,at(m,.10),b+lo+v,u+.1,.075,.13,g.ry,K.T_DARK,.8);
  };
  pane(.27,2.35,1.75,1.2);pane(.29,2.35,5.4,1.35);
}
function shelteredStudio521(A,c){
  studioPipes521(A,c);
  studioShutter521(A,c);
  const e=c.P.map((_,i)=>edgeAt(c.P,i)).filter(e=>e.L>30&&e.n[1]<-.64)[0];if(!e)return;
  const t=.57,w=Math.min(15,e.L*.39),at=(u,d)=>along(e,t+u/e.L,d);
  const y=gh(...at(0,1.3))+.10,cap=y+3.15;
  box(A,at(0,1.47),cap,w,.20,3.1,e.ry,K.T_DARK);
  box(A,at(0,2.98),cap-.09,w,.29,.22,e.ry,K.METAL);
  for(const u of [-w*.46,0,w*.46]){
    const p=at(u,2.87),foot=gh(...p);
    box(A,p,foot-.03,.15,cap-foot+.06,.15,e.ry,K.STEEL);
    box(A,at(u,1.48),cap-.16,.085,.17,2.94,e.ry,K.STEEL);
  }
  box(A,at(-w*.16,.13),y,2.25,2.43,.3,e.ry,K.DGLASS);
  for(const u of [-1.1,0,1.1])box(A,at(-w*.16+u,.30),y,.064,2.43,.09,e.ry,K.STEEL);
  for(const u of [-w*.31,w*.27]){
    box(A,at(u,1.43),y+.70,1.94,.11,.72,e.ry,K.WOOD);
    for(const v of [-.78,.78])box(A,at(u+v,1.43),y,.09,.70,.56,e.ry,K.T_DARK);
  }
  // The eastern downhill return has two deep brick pockets separated by one
  // pier. Its camera is close enough to see the windows on their back walls.
  const end=closestStudioEdge(c.P,218.6,-210.2),lintel=c.Y0+2*c.FH;
  const point=(u,d)=>along(end,u,d),low=Math.min(...[.52,.75,.97].map(u=>gh(...point(u,0))))-.40;
  for(const [a,b] of [[.50,.54],[.812,.865],[.986,1]]){
    box(A,point((a+b)/2,-1.17),low,(b-a)*end.L,lintel-low,2.45,end.ry,K.BRK);
  }
  for(const [a,b] of [[.54,.812],[.865,.986]]){
    const qa=point(a,-2.40),qb=point(b,-2.40);
    wallQ(A,qa,qb,end.n,low,low,lintel,K.BRK_WIN,0,1,0,.67);
    box(A,point((a+b)/2,-1.2),lintel-.12,(b-a)*end.L,.14,2.48,end.ry,K.BRK,.78);
  }
  c.b.walkThrough=(x,z,pad=0)=>{
    const across=((x-e.a[0])*Math.cos(e.ry)+(z-e.a[1])*Math.sin(e.ry))/e.L;
    const depth=(x-e.a[0])*e.n[0]+(z-e.a[1])*e.n[1],n=Math.round(e.L/3.6);
    if(depth<=.14&&depth> -3.07+pad&&across>(Math.ceil(.64*n-.5)+pad/3.6)/n&&across<(Math.floor(.93*n-.5)+1-pad/3.6)/n)return true;
    const u=((x-end.a[0])*Math.cos(end.ry)+(z-end.a[1])*Math.sin(end.ry))/end.L;
    const d=(x-end.a[0])*end.n[0]+(z-end.a[1])*end.n[1];
    return d> -2.34+pad&&d<=.14&&[[.54,.812],[.865,.986]].some(([a,b])=>u>a+pad/end.L&&u<b-pad/end.L);
  };
}

// 10-1동 정문과 두 관통부. 거리뷰의 서로 반대쪽 두 촬영점에서 같은
// 서비스도로가 북쪽 강의동과 남쪽 연결동 아래로 이어진다.
const eduLane={x:425.4,z:194.9,ux:-.48564,uz:.87416,half:3.50};
function laneSide(p){const v=eduLane;return (p[0]-v.x)*v.uz-(p[1]-v.z)*v.ux;}
function lobbyEdge(e){return e.n[0]<-.77&&e.n[1]<-.40&&e.a[0]<423&&e.a[1]>212&&e.c[1]<229;}
function eduInfoTile(c){return c.f<0?K.WP:c.f===0?K.WP:c.e.L<6?K.WP:c.k%6===5?K.WP:K.TEAL;}
function informationBay(A,c,a,b,ba,bb,y0,y1,shade){
  if(lobbyEdge(c.e))return true;
  if(c.f>=2)return false;
  const aSide=laneSide(a),bSide=laneSide(b),delta=bSide-aSide,half=eduLane.half;
  const west=c.e.i<=2?-Infinity:-half;
  if(Math.min(aSide,bSide)>=half||Math.max(aSide,bSide)<=west)return false;
  const split=[0,1];
  if(Math.abs(delta)>.001)for(const wall of [west,half]){const t=(wall-aSide)/delta;if(t>0&&t<1)split.push(t);}
  split.sort((u,v)=>u-v);
  const pt=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  for(let j=1;j<split.length;j++){
    const u=split[j-1],v=split[j];
    const side=aSide+(u+v)*.5*delta;if(side<half&&side>west)continue;
    wallQ(A,pt(u),pt(v),c.e.n,ba+(bb-ba)*u,ba+(bb-ba)*v,y1,eduInfoTile(c),u,v,0,shade);
  }
  return true;
}

function informationHall(A,c){
  const {P,Y0,FH,YT,b}=c,lane=eduLane,ceil=Y0+2*FH;
  const laneAt=(s,d)=>[lane.x+lane.ux*s+lane.uz*d,lane.z+lane.uz*s-lane.ux*d];
  const ry=Math.atan2(14.1,-8.6),cs=Math.cos(ry),sn=Math.sin(ry),n=[-sn,cs],width=Math.hypot(14.1,8.6);
  const inset=3.22;
  const at=(s,d)=>[421.1+cs*s+n[0]*(d-inset),213.8+sn*s+n[1]*(d-inset)];
  // Clip the soffit and reveals against each actual wing. Leave the courtyard open to sky.
  const crossing=d=>{
    const cuts=[];
    for(let i=0;i<P.length;i++){
      const a=P[i],b=P[(i+1)%P.length],u=laneSide(a),v=laneSide(b);
      if((u>d)===(v>d))continue;
      const t=(d-u)/(v-u),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
      cuts.push((x-lane.x)*lane.ux+(z-lane.z)*lane.uz);
    }
    return cuts.sort((a,b)=>a-b);
  };
  const left=crossing(-lane.half),right=crossing(lane.half),westColumns=[];
  for(let i=0;i+1<Math.min(left.length,right.length);i+=2){
    const corners=[laneAt(left[i],-lane.half),laneAt(left[i+1],-lane.half),laneAt(right[i+1],lane.half),laneAt(right[i],lane.half)];
    flat(A,corners,ceil,K.WP,.73,true);
    if(i===0){
      const west=edgeAt(P,1);
      flat(A,[corners[0],west.a,west.c,corners[1]],ceil,K.WP,.75,true);
      for(const t of [.08,.53,.95]){
        const p=along(west,t,-.62);westColumns.push(p);cyl(A,...p,gh(...p)-.14,ceil,.46,10,K.WP,.95);
      }
    }
    for(const [d,limits] of [[-lane.half,left],[lane.half,right]]){
      if(i===0&&d<0)continue;
      const norm=[-Math.sign(d)*lane.uz,Math.sign(d)*lane.ux],length=limits[i+1]-limits[i],count=Math.ceil(length/3.25);
      for(let k=0;k<count;k++){
        const a=laneAt(limits[i]+k*length/count,d),b=laneAt(limits[i]+(k+1)*length/count,d);
        wallQ(A,a,b,norm,gh(...a)-.45,gh(...b)-.45,ceil,K.WP,0,1,0,.79);
      }
    }
  }
  for(const side of [-1,1])for(let j=0;j<6;j++){
    const p=laneAt(.25+j*.56,side*(lane.half-.17)),y=gh(...p);
    box(A,p,y+.06,.59,.20,.28,Math.atan2(lane.uz,lane.ux),K.OCHRE,1.03);
  }
  const origin=at(0,0);
  b.walkThrough=(x,z,pad=0)=>{
    const dx=x-origin[0],dz=z-origin[1],u=dx*cs+dz*sn,depth=dx*n[0]+dz*n[1];
    const side=laneSide([x,z]),s=(x-lane.x)*lane.ux+(z-lane.z)*lane.uz;
    const colonnade=side<0&&s>=-.5&&s<18.55&&westColumns.every(p=>Math.hypot(x-p[0],z-p[1])>.46+pad);
    return colonnade||Math.abs(side)<lane.half-pad||(u>pad&&u<width-pad&&depth>pad&&depth<inset+.34);
  };
  for(const s of [0,width]){
    const normal=s===0?[cs,sn]:[-cs,-sn],a=at(s,0),b=at(s,inset+.04);
    for(let k=0;k<c.nf;k++)wallQ(A,a,b,normal,k?Y0+k*FH:Math.min(gh(...a),gh(...b))-.35,
      k?Y0+k*FH:Math.min(gh(...a),gh(...b))-.35,Y0+(k+1)*FH,k===0?K.WP:K.TEAL,0,1,0,.86);
  }
  flat(A,[at(0,0),at(width,0),at(width,inset+.04),at(0,inset+.04)],YT,K.WP,.80,true);
  // Full-height glass behind the independent canopy, with shallow aluminium frames.
  const step0=gh(...at(width*.5,1.7))+.12,landing=step0+.52;
  for(let i=0;i<8;i++)for(let f=0;f<c.nf;f++){
    const a=at(width*i/8,-.04),b=at(width*(i+1)/8,-.04),y=f?Y0+f*FH:Math.min(Y0,step0)-.65;
    wallQ(A,a,b,n,y,y,Y0+(f+1)*FH,K.CAFE_GLASS,.05,.94,0,.95);
  }
  for(let i=0;i<=8;i++)box(A,at(width*i/8,.02),step0-.35,.075,YT-step0+.35,.14,ry,K.STEEL);
  for(let f=1;f<c.nf*2;f++)beam(A,at(0,.035),at(width,.035),Y0+f*FH*.5,.075,.115,K.STEEL);
  const mid=width*.50,canopy=landing+2.75,w=8.2;
  const paving=(s,d)=>{const p=at(s,d);return [p[0],gh(...p)+.085,p[1],0,1,0,...tileUV(K.PAVE,(s%3)/3,(d%3)/3),.90];};
  for(let s=0;s<width;s+=1.30)for(let d=0;d<inset+1.75;d+=.8){
    const u=Math.min(width,s+1.30),k=Math.min(inset+1.75,d+.8);
    quad(A,paving(s,d),paving(u,d),paving(u,k),paving(s,k));
  }
  box(A,at(mid,1.05),canopy,w,.34,2.22,ry,K.WP);
  // A close pedestrian camera can read both scripts on this unusually long (24:1) fascia.
  const [label,ctx]=cv(768,32);ctx.fillStyle="#d1d0c9";ctx.fillRect(0,0,label.width,label.height);
  ctx.font="bold 25px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#293035";
  SignLettering.line(ctx,SIGNS[17][0],384,16.7,740);
  const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const lettering=new T.Mesh(new T.PlaneGeometry(7.2,.30),new T.MeshLambertMaterial({map:tex}));
  const q=at(mid,2.17);
  lettering.name="education-information-hall-lettering";lettering.position.set(q[0],canopy+.174,q[1]);
  lettering.rotation.y=Math.atan2(n[0],n[1]);b.mesh.attach(lettering);
  for(const s of [-1,1])box(A,at(mid+s*(w*.46),.86),landing,.26,2.78,1.78,ry,K.WP);
  for(let j=0;j<4;j++){const q=at(mid+(j-1.5)*1.21,.08);box(A,q,landing,1.18,2.36,.14,ry,K.DGLASS);}
  for(let j=0;j<4;j++){const d=2.47-j*.29;box(A,at(mid,d-.13),step0-.14,w,.14+(j+1)*.13,.32,ry,K.PAVE);}
  box(A,at(mid,.70),landing-.30,w,.30,1.43,ry,K.PAVE);
  const rampFloor=d=>landing-.52*clamp((d-.58)/3.85,0,1);
  const u0=mid+w*.50+.08,u1=u0+1.20;
  for(let k=0;k<8;k++){
    const d=.58+k*3.85/8,t=.58+(k+1)*3.85/8;
    const vertex=(s,v)=>{const p=at(s,v);return [p[0],rampFloor(v),p[1],0,1,0,...tileUV(K.PAVE,(s-u0)/1.20,(v-.58)/3.85),.92];};
    quad(A,vertex(u0,d),vertex(u1,d),vertex(u1,t),vertex(u0,t));
  }
  const foot=(x,z)=>{
    const [ox,oz]=at(mid,0),dx=x-ox,dz=z-oz,u=dx*Math.cos(ry)+dz*Math.sin(ry),d=dx*n[0]+dz*n[1];
    if(u>=u0-mid&&u<=u1-mid&&d>=.58&&d<=4.43)return rampFloor(d);
    if(Math.abs(u)>w*.5||d<0||d>2.50)return null;
    return d<1.42?landing:step0+.13*clamp(1+Math.floor((2.49-d)/.29),1,4);
  };
  API.infoSteps=(x,z)=>!b.collapsed&&b.mesh.visible?foot(x,z):null;
  for(const rail of [u0,u1])for(let j=0;j<4;j++){
    const d=.62+1.25*j,p=at(rail,d),y=rampFloor(d);cyl(A,...p,y,y+.80,.039,6,K.STEEL,.92);
    if(j<3)for(const h of [.46,.78])beam(A,p,at(rail,d+1.25),(y+rampFloor(d+1.25))*.5+h,.046,.058,K.STEEL);
  }
  penthouse(A,c,8,3.4,6);
}

// 53동 남쪽 사진에서 흰 번호가 달린 낮은 벽은 뒤편 연습동보다 낮다.
function musicHall53(A,b,P){
  const faceA=[241.1,-150.8],faceB=[228.6,-152.5];
  const south=P.filter(p=>!(p[0]>228.7&&p[0]<241&&p[1]<-149));
  const skyline=p=>p[1]+148-.95*(p[0]-231),rear=[];
  for(let i=0;i<south.length;i++){
    const a=south[i],c=south[(i+1)%south.length],u=skyline(a),v=skyline(c);
    if(u>=0)rear.push(a);
    if((u>=0)!==(v>=0)){const t=u/(u-v);rear.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}
  }
  const grade=()=>[230,-155],wall=c=>c.e.n[1]<-.88&&c.e.a[1]<-147?K.DBRK:c.e.L>7&&c.k%4===1?K.DBRK_SLIT:K.DBRK;
  const par={h:.27,d:.045,t:K.T_GREY};
  const low=buildOne(A,b,{outline:()=>south,streetGrade:grade,k:1.21,nf:3,fh:3.08,tile:wall,lower:()=>K.DBRK,par});
  const upper=buildOne(A,b,{outline:()=>rear,streetGrade:grade,k:1.21,y0off:9.24,nf:1,fh:3.64,tile:wall,detailBay:(_,c)=>c.f<0,par});
  const side=edgeAt([faceA,faceB,[234,-142]],0);
  // Raised white numerals have no rectangular backing on the brick.
  const top=low.YT-.29,at=(s,h)=>{const p=along(side,s/side.L,.11);return [p[0],top+h,p[1],side.n[0],0,side.n[1],...tileUV(K.T_WHITE,.53,.52),1.1];};
  const strokes=[[[.70,-.03],[.21,-.03],[.15,-.47],[.47,-.43],[.67,-.51],[.72,-.68],[.63,-.86],[.41,-.94],[.19,-.9],[.07,-.8]],
    [[.90,-.14],[1.10,-.04],[1.33,-.08],[1.44,-.22],[1.42,-.36],[1.25,-.48],[1.44,-.60],[1.48,-.74],[1.38,-.88],[1.16,-.94],[.94,-.85]]];
  for(const line of strokes)for(let j=1;j<line.length;j++){
    const [x,y]=line[j-1],[u,v]=line[j],len=Math.hypot(u-x,v-y),nx=-(v-y)*.060/len,ny=(u-x)*.060/len,s=1.18;
    quad(A,at(s+x-nx,y-ny),at(s+u-nx,v-ny),at(s+u+nx,v+ny),at(s+x+nx,y+ny));
  }
  const start=[235.7,-166.9],end=[230.3,-152.35],dx=end[0]-start[0],dz=end[1]-start[1],L=Math.hypot(dx,dz);
  const ramp=(s,d)=>[start[0]+(dx*s+dz*d)/L,start[1]+(dz*s-dx*d)/L];
  const bottom=gh(...start)+.08,landing=Math.max(bottom+.88,gh(...end)+.18);
  const floor=s=>bottom+(landing-bottom)*clamp(s/L,0,1);
  const w=s=>2.56-.88*clamp(s/L,0,1);
  const vtx=(s,d)=>{const p=ramp(s,d);return [p[0],floor(s),p[1],0,1,0,...tileUV(K.PAVE,.25+.08*d,(s%2)*.42+.04),.72,.25,.21];};
  A.rgb=true;
  for(let i=0;i<16;i++){const s=L*i/16,t=L*(i+1)/16;quad(A,vtx(s,-w(s)),vtx(t,-w(t)),vtx(t,w(t)),vtx(s,w(s)));}
  A.rgb=false;
  for(const side of [-1,1])for(let j=0;j<8;j++){
    const s=L*j/8,t=L*(j+1)/8,a=ramp(s,side*w(s)),b=ramp(t,side*w(t));
    const edge=(p,y,v)=>[p[0],y,p[1],side*dz/L,0,-side*dx/L,...tileUV(K.CONC,.45,v),.65];
    quad(A,edge(a,gh(...a)-.12,0),edge(b,gh(...b)-.12,0),edge(b,floor(t),1),edge(a,floor(s),1));
  }
  const door=closestStudioEdge(south,230.4,-152.3),t=((end[0]-door.a[0])*Math.cos(door.ry)+(end[1]-door.a[1])*Math.sin(door.ry))/door.L;
  box(A,along(door,t,.045),landing,1.64,2.14,.16,door.ry,K.DGLASS,.90);
  for(const u of [-.85,0,.85])box(A,along(door,t+u/door.L,.125),landing,.067,2.18,.07,door.ry,K.STEEL,.85);
  for(const side of [-1,1]){
    for(let j=0;j<=5;j++){
      const s=2.6+j*(L-2.8)/5,p=ramp(s,side*(w(s)-.09));
      if(side>0){if(j%2===0)cyl(A,...p,floor(s),floor(s)+.71,.062,6,K.TERRA,.74);continue;}
      cyl(A,...p,floor(s)-.035,floor(s)+.76,.045,6,K.STEEL,.81);
      if(j<5){const t=s+(L-2.8)/5,q=ramp(t,side*(w(t)-.09));for(const ht of [.44,.75])beam(A,p,q,(floor(s)+floor(t))*.5+ht,.047,.065,K.STEEL);}
    }
  }
  API.musicPath=(x,z)=>{
    const xx=x-start[0],zz=z-start[1],s=(xx*dx+zz*dz)/L,d=(xx*dz-zz*dx)/L;
    return b.mesh.visible&&!b.collapsed&&s>=0&&s<=L&&Math.abs(d)<=w(s)?floor(s):null;
  };
  b.fl=4;b.h=upper.YT-low.Y0+par.h;b.H=b.top-b.ground;
  return {...low,YT:upper.YT,quads:low.quads+upper.quads};
}

// 12동. 보이드아키텍트의 준공 사진(서·남·북 입면), 지상 5층/지하 1층.
 // https://www.aurum.re.kr/Bits/BuildingDoc.aspx?mm=4&num=1953&ss=1
// The north-west arc and narrow roof court can be distinguished in the
// orthophoto. Keep the short glazed end faces straight.
function educationOutline(P){
  const result=[];
  for(let i=0;i<P.length;i++){
    const q=P[i];
    if(q[0]>326||q[1]<258||q[1]>291){result.push(q);continue;}
    const a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length];
    for(const t of [0,.33,.67,1]){
      const v=1-t;
      result.push([0,1].map(j=>v*v*(q[j]+(a[j]-q[j])*.42)+2*v*t*q[j]+t*t*(q[j]+(b[j]-q[j])*.42)));
    }
  }
  return result;
}
function educationRoof(A,P,y){
  const axis=[.49,-.87],normal=[.87,.49],hole=[];
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,u=Math.cos(a)*4.45,v=Math.sin(a)*1.62;
    hole.push([332.0+axis[0]*u+normal[0]*v,261+axis[1]*u+normal[1]*v]);
  }
  const v=p=>new T.Vector2(...p),triangles=T.ShapeUtils.triangulateShape(P.map(v),[hole.map(v)]);
  const all=P.concat(hole),top=p=>[p[0],y,p[1],0,1,0,...tileUV(K.ROOF,.48,.56),.87];
  for(const [i,j,k] of triangles)tri(A,top(all[i]),top(all[j]),top(all[k]));
  for(let i=0;i<hole.length;i++){
    const a=hole[i],b=hole[(i+1)%hole.length],m=[332-(a[0]+b[0])/2,261-(a[1]+b[1])/2],l=Math.hypot(...m);
    wallQ(A,a,b,[m[0]/l,m[1]/l],y-5.42,y-5.42,y,K.GGLASS,0,1,0,.71);
  }
  flat(A,hole,y-5.42,K.PAVE,.80);
}

function educationShell(A,c){
  // 필로티와 유리홀을 같은 광장 바닥으로 이어 경사진 잔디를 덮는다.
  flat(A,c.P,c.Y0+0.06,K.PAVE,0.90);
  const bottom=c.Y0+2*c.FH,top=c.YT+0.05;
  const posts=[];
  for(let i=0;i<c.b.p.length;i++){
    const e=edgeAt(c.b.p,i);if(e.L<9)continue;
    const count=Math.max(1,Math.round(e.L/3.8));
    for(let j=0;j<count;j+=3)posts.push(along(e,j/count,-.5));
  }
  const open=(x,z,pad=0)=>!pip(x,z,c.PI)&&c.PI.every((a,i)=>segDist(x,z,a,c.PI[(i+1)%c.PI.length])>.15+pad)
    &&posts.every(p=>Math.hypot(x-p[0],z-p[1])>.43+pad)&&gh(x,z)<bottom-2;
  c.b.walkThrough=open;
  API.educationPlazaFloor=(x,z)=>!c.b.collapsed&&c.b.mesh.visible&&pip(x,z,c.P)&&open(x,z)?Math.max(gh(x,z),c.Y0+.06):null;
  // 지도 사진의 번호는 옥상 대신 광장을 면한 필로티 전면에 영문 대학명과 함께 보인다.
  const front=edgeAt(c.P,c.front);
  box(A,along(front,.48,.35),c.Y0+2.60,Math.min(8.7,front.L*.8),.65,.65,front.ry,K.T_WHITE,1);
  sign(A,along(front,.48,.68),front.n,c.Y0+2.64,Math.min(8.4,front.L*.77),.54,12);
  const strips=[[bottom-.23,-.80],[bottom-.07,.32],[bottom+.25,.99],[bottom+.73,1.44],[bottom+1.40,1.65],[bottom+1.95,1.66]];
  const rim=strips.map(([y,d])=>offsetPoly(c.P,d));
  for(let i=0;i<c.P.length;i++){
    const e=edgeAt(c.P,i),j=(i+1)%c.P.length;
    // The glazed south end has a straight dark soffit. Only the long west
    // flank carries the rolled stainless fascia and repeating aluminium ribs.
    if(e.n[0]>-.32)continue;
    // 바닥이 바깥으로 감겨 올라가는 금속 외피. 코너에서 두 띠의 끝을 공유한다.
    for(let z=0;z<strips.length-1;z++){
      const [y0,o0]=strips[z],[y1,o1]=strips[z+1];
      const n=new T.Vector3(e.n[0],-(o1-o0)/(y1-y0),e.n[1]).normalize();
      const vertex=(q,y,u,v)=>[q[0],y,q[1],n.x,n.y,n.z,...tileUV(K.STEEL,u,v),.66+.071*z];
      quad(A,vertex(rim[z][i],y0,0,0),vertex(rim[z][j],y0,1,0),
             vertex(rim[z+1][j],y1,1,1),vertex(rim[z+1][i],y1,0,1));
    }
    const joints=Math.max(1,Math.round(e.L/1.44));
    for(let k=0;k<joints;k++){
      const p=along(e,k/joints,1.66);
      box(A,p,bottom+1.39,.027,.58,.044,e.ry,K.T_DARK,.70);
    }
    const lipHeight=strips[strips.length-1][0],outer=rim[rim.length-1];
    const cap=(p,u,v)=>[p[0],lipHeight,p[1],0,1,0,...tileUV(K.T_GREY,u,v),0.86];
    quad(A,cap(outer[i],0,0),cap(outer[j],1,0),cap(c.P[j],1,1),cap(c.P[i],0,1));
    const count=Math.max(1,Math.round(e.L/2.45));
    for(let k=0;k<count;k++){
      const t=(k+.50)/count;
      box(A,along(e,t,1.16),bottom+1.45,.145,top-bottom-1.45,1.10,e.ry,K.T_WHITE,.94);
    }
    box(A,along(e,.5,.66),bottom+2*c.FH-.15,e.L,.22,1.50,e.ry,K.T_GREY);
  }
  const end=c.P.map((_,i)=>edgeAt(c.P,i)).filter(e=>e.n[1]>.66&&e.L>12).sort((a,b)=>b.L-a.L)[0];
  if(end){
    box(A,along(end,.5,.72),top-.27,end.L,.31,1.55,end.ry,K.T_DARK);
    box(A,along(end,.5,.29),bottom-.37,end.L,.58,.73,end.ry,K.T_DARK);
    // The front terrace opens directly under the elevated hall.
    const deck=c.Y0+.067,railing=end.L*.80;
    for(const h of [.48,.94])box(A,along(end,.46,-1.15),deck+h,railing,.045,.05,end.ry,K.STEEL);
    for(let i=0;i<=6;i++)box(A,along(end,.06+i*.8/6,-1.15),deck,.05,.97,.05,end.ry,K.STEEL);
  }
}

function facadeFacingX(P,direction){
  return P.map((_,i)=>edgeAt(P,i)).reduce((best,e)=>
    e.n[0]*direction>0.6&&(!best||e.L>best.L)?e:best,null);
}
// 국제대학원. 순환도로 쪽 캐노피 아래로 유리 현관과 카페 테라스가 이어진다.
// 서울대 정류장 안내 사진 https://eng.snu.ac.kr/en/communication/notice/notice?bbsidx=5751&fileidx=4714&md=preview (16쪽)
// The school's two separate facility photos show the classroom end wall and the
// conference lobby on opposite ends of the joined footprint.
function gsisWingId(e){
  const x=(e.a[0]+e.c[0])/2,z=(e.a[1]+e.c[1])/2;
  if(Math.hypot(x-317.1,z+217.3)<4)return "140-1";
  if(Math.hypot(x-360.3,z+283.1)<4)return "140-2";
  return null;
}
function gsisAnnexes(A,c){
  const inscriptions={};
  for(let i=0;i<c.P.length;i++){
    const e=edgeAt(c.P,i),id=gsisWingId(e);if(!id)continue;
    const cx=(e.a[0]+e.c[0])/2,cz=(e.a[1]+e.c[1])/2,n=e.n,r=[n[1],-n[0]],angle=Math.atan2(r[1],r[0]);
    const point=(u,d)=>[cx+(u-.5)*e.L*r[0]+n[0]*d,cz+(u-.5)*e.L*r[1]+n[1]*d];
    const base=gh(...point(.5,.4))+.04;
    const panel=(l,h,b,t,d,thick,tile,tint)=>{
      if(t<=b)return;
      const start=A.c.length;box(A,point((l+h)/2,d),b,(h-l)*e.L,t-b,thick,angle,tile,1);
      if(tint)for(let j=start;j<A.c.length;j+=3){A.c[j]*=tint[0];A.c[j+1]*=tint[1];A.c[j+2]*=tint[2];}
    };
    const front=(a,b,y0,yt,tile,divisions=1)=>{
      for(let s=0;s<divisions;s++){
        const p=s/divisions,q=(s+1)/divisions;
        const pos=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        let normal=edgeN(a,b,true);if(normal[0]*n[0]+normal[1]*n[1]<0)normal=normal.map(x=>-x);
        wallQ(A,pos(p),pos(q),normal,y0,y0,yt,tile,.025,.975,.02,.96);
      }
    };
    const mark=(u,d,bottom,width,height,key)=>{
      window.CampusInscriptions?.place(inscriptions,key,point(u,d),n,bottom,width,height);
    };
    if(id==="140-1"){
      // Six floors in the register; the signed face opens onto the higher forecourt.
      const top=c.Y0+26,foot=Math.min(c.gmin-.3,base-.3),door=base+3.12,cap=top-1.75,navy=[.035,.12,.23],blue=[.035,.28,.63];
      const roof=[point(0,0),point(1,0),point(1,-10.7),point(0,-10.7)];
      for(let k=1;k<4;k++){
        const a=roof[k],b=roof[(k+1)%4],normal=edgeN(a,b,area(roof)>0);
        wallQ(A,a,b,normal,c.YT,c.YT,top-.13,K.WP,.02,.98,.02,.96);
      }
      flat(A,roof,top-.12,K.ROOF,.96);ring(A,roof,.08,top-.24,top,K.T_WHITE,top-.12,.16);
      panel(0,.44,door,top-.04,-.10,.24,K.WP);panel(.56,1,foot,top-.04,-.10,.24,K.WP);
      panel(.44,.56,cap,top-.04,-.10,.24,K.T_WHITE);
      panel(0,.065,foot,door,-.10,.24,K.T_WHITE);
      front(point(.065,-.67),point(.56,-.67),base-.12,door,GLASS_START+2,5);
      for(const u of [.065,.19,.315,.44,.50,.56])panel(u-.002,u+.002,base-.06,door,-.61,.08,K.STEEL);
      panel(.045,.58,door,door+.54,1.42,3.15,K.T_WHITE,navy);
      for(let f=0;f<3;f++){
        const a=door+(cap-door)*f/3,b=door+(cap-door)*(f+1)/3;
        front(point(.44,-.24),point(.56,-.24),a,b-.24,GLASS_START,2);
        for(const u of [.44,.5,.56])panel(u-.002,u+.002,a,b,-.17,.085,K.STEEL);
        panel(.44,.56,(a+b)/2-.055,(a+b)/2+.055,-.15,.10,K.STEEL);
        panel(.44,.56,b-.26,b,.005,.20,K.T_GREY);
      }
      for(const u of [.222,.77])panel(u-.007,u+.007,u<.4?door+.54:base,cap,.056,.09,K.T_WHITE,blue);
      for(const y of [door+.16,door+(cap-door)*.46,door+(cap-door)*.85]){
        panel(.065,.437,y,y+.20,.063,.09,K.T_WHITE,blue);panel(.563,.947,y,y+.20,.063,.09,K.T_WHITE,blue);
      }
      // Raised unpainted digits on the pale panel above the glazed stair.
      mark(.50,.052,cap+.24,3.0,1.07,"140-1-wing");
      for(const [left,right] of [[0,.44],[.56,1]]){
        for(let q=1;q<6;q++){const u=left+(right-left)*q/6;panel(u-.00065,u+.00065,door,cap,.029,.015,K.T_GREY);}
        for(let q=1;q<11;q++){const y=door+(cap-door)*q/11;panel(left,right,y,y+.022,.032,.02,K.T_GREY);}
      }
      for(let j=0;j<4;j++)panel(.065,.56,foot,base-j*.15,.25+j*.75,1.0,K.T_GREY);
      c.b.annexHeight=top;
      (c.b.wings||=[]).push({dong:id,name:"국제대학원2",p:roof,top,at:point(.5,4)});
    }else{
      const top=c.Y0+17.3-1.24,pil=base+3.25,step=(top-pil)/3;
      // The ground-floor colonnade looks through to recessed glass, while the
      // right-hand upper wall advances in angled panes over the columns.
      front(point(0,-2.65),point(.735,-2.65),Math.min(base,c.gmin)-.24,pil,GLASS_START+2,8);
      front(point(.735,-4.40),point(.914,-4.40),Math.min(base,c.gmin)-.24,pil,K.T_DARK,2);
      for(const [u,depth] of [[.735,-2.65],[.914,.02]]){
        const a=point(u,-4.40),b=point(u,depth);beam(A,a,b,base-.22,pil-base+.22,.095,K.T_GREY,.88);
      }
      panel(.735,.914,Math.min(base,c.gmin)-.24,base+.025,-2.16,4.52,K.T_GREY);
      panel(.914,1,Math.min(base,c.gmin)-.25,top-.65,.03,.34,K.WP);
      for(const u of [.025,.35,.60,.732])panel(u-.013,u+.013,Math.min(base,gh(...point(u,.08)))-.22,pil,.05,.68,K.T_WHITE);
      panel(0,1,pil-.16,pil,-.78,3.55,K.T_WHITE);
      panel(0,.20,pil,top,-.34,.28,K.T_WHITE);
      const brown=[.45,.25,.22];
      for(let f=0;f<3;f++){
        const lo=pil+f*step,hi=lo+step;
        front(point(.20,-1.75),point(.456,-1.75),lo,hi,GLASS_START+2,3);
        panel(.20,.456,lo,lo+.38,.02,2.7,K.T_WHITE,brown);
        for(const h of [.50,.80,1.08])panel(.205,.45,lo+h,lo+h+.045,.47,.055,K.STEEL);
        for(const u of [.211,.286,.365,.445])panel(u-.001,u+.001,lo+.37,lo+1.13,.47,.06,K.STEEL);
        const lines=f===0?[[.456,.02],[.914,.02]]:
          [[.456,.02],[.58,.68],[.68,1.58],[.687,.03],[.80,.68],[.914,1.62],[.923,.04]];
        for(let l=0;l<lines.length-1;l++){
          const [u,d]=lines[l],[v,dd]=lines[l+1],a=point(u,d),b=point(v,dd),spans=Math.max(1,Math.round((v-u)*e.L/2.25));
          front(a,b,lo,hi-.08,GLASS_START+1,spans);
          for(let k=0;k<=spans;k++){
            const t=k/spans,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];box(A,q,lo,.068,hi-lo,.09,angle,K.T_WHITE,.95);
          }
          for(const y of [lo+.06,lo+step*.54,hi-.09])beam(A,a,b,y,.074,.11,K.T_WHITE,.98);
        }
      }
      for(const u of [.052,.17])panel(u-.006,u+.006,pil,top-.45,.30,.40,K.T_DARK);
      for(let j=0;j<25;j++){const y=pil+.26+j*(top-pil-.82)/25;panel(.052,.17,y,y+.085,.40,.36,K.T_DARK);}
      // The tall concrete edge is a wedge above the screen, tapering toward
      // the folded glazing. Both inscriptions are visible in the August 2026 roadviews.
      const vtx=(u,h,z)=>{const p=point(u,z);return [p[0],h,p[1],n[0],0,n[1],...tileUV(K.T_WHITE,u,.55),.95];};
      quad(A,vtx(0,top-1.11,.19),vtx(1,top-.07,.19),vtx(1,top,.19),vtx(0,top+1.24,.19));
      flat(A,[point(0,-2.7),point(.456,-2.7),point(.456,.10),point(0,.10)],top-.13,K.T_WHITE,.91);
      flat(A,[point(.45,0),point(.68,1.60),point(.687,.05),point(.914,1.63),point(.923,.06),point(1,.18),point(1,-1),point(.45,-1)],top-.06,K.T_WHITE,.95);
      const westEnd=c.P.filter(p=>p[1]<cz-e.L*.45).sort((a,b)=>a[0]-b[0])[0];
      const back=westEnd?Math.abs((westEnd[0]-cx)*n[0]+(westEnd[1]-cz)*n[1]):8;
      const footprint=[point(0,0),point(1,0),point(1,-back),point(0,-back)];
      (c.b.wings||=[]).push({dong:id,name:"국제회의동",p:footprint,top,at:point(.94,3)});
      mark(.115,.215,top-.66,2.36,1.02,"140-2-wing");mark(.952,.218,base+1.92,2.13,.92,"140-2-entry");
    }
  }
  if(inscriptions.inscriptions?.length){
    // The representative building retains the interaction/collapse transform.
    // Draw the world-space letters in its child with that transform removed.
    const frame=new T.Group();c.b.mesh.updateWorldMatrix(true,false);frame.matrix.copy(c.b.mesh.matrixWorld).invert();
    frame.matrixAutoUpdate=false;c.b.mesh.add(frame);window.CampusInscriptions.mount(frame,inscriptions);
  }
}

// September 2025 south / east roadviews. The planted strip lies between the public
// sidewalk and 140-1, outside the conference-hall driveway and the main cafe terrace.
function gsisGarden(A,c){
  const edge=[[339.2,-202.3],[342.9,-210.7],[347.0,-219.2],[350.6,-227.1]];
  for(let j=1;j<edge.length;j++){
    const a=edge[j-1],b=edge[j],n=edgeN(a,b,true),len=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.ceil(len/1.4);
    for(let k=0;k<count;k++){
      const station=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      const q=station(k/count),r=station((k+1)/count),l=gh(...q),h=gh(...r);
      const v=(p,dy,d,uv)=>[p[0]+n[0]*d,p===q?l+dy:h+dy,p[1]+n[1]*d,n[0],0,n[1],...tileUV(K.T_GREY,...uv),.80];
      quad(A,v(q,-.10,0,[.04,.25]),v(r,-.10,0,[.93,.25]),v(r,.37,0,[.93,.90]),v(q,.37,0,[.04,.90]));
      const cap=(p,y,d,u,t)=>[p[0]+n[0]*d,y+.37,p[1]+n[1]*d,0,1,0,...tileUV(K.T_GREY,u,t),.9];
      quad(A,cap(q,l,0,.04,.10),cap(r,h,0,.94,.10),cap(r,h,.24,.94,.88),cap(q,l,.24,.04,.88));
    }
  }
  // Native campus trees keep the distant pine crowns separate from deciduous
  // trees immediately inside the public sidewalk in the southern street view.
  const rows={
    pine:[[325.1,-196.9,1.05],[335.6,-201.3,.87],[337.1,-211.4,1.00],[346.7,-217.7,.91],[346.3,-225.0,1.09]],
    broad:[[329.0,-158.7,1.28],[331.8,-167.95,1.39],[338.9,-182.8,1.17]]
  };
  c.b.mesh.updateWorldMatrix(true,false);
  for(const [kind,positions] of Object.entries(rows)){
    const tree=G.campusTrees?.[kind];if(!tree)continue;
    const row=new T.InstancedMesh(tree.geometry,tree.material,positions.length),o=new T.Object3D();
    row.matrix.copy(c.b.mesh.matrixWorld).invert();row.matrixAutoUpdate=false;
    positions.forEach(([x,z,scale],j)=>{
      o.position.set(x,gh(x,z)-.12,z);o.rotation.y=j*1.71;o.scale.set(scale*.96,scale,scale*.96);
      o.updateMatrix();row.setMatrixAt(j,o.matrix);row.setColorAt(j,new T.Color(0xe5eddb));
    });
    row.name="gsis-roadside-"+kind;row.computeBoundingSphere();row.castShadow=true;c.b.mesh.add(row);
  }
}

function gsisPortico(A,c){
  gsisAnnexes(A,c);gsisGarden(A,c);
  const e=facadeFacingX(c.P,1);
  if(!e)return;
  const right=[e.n[1],-e.n[0]],ry=Math.atan2(right[1],right[0]);
  const mid=[(e.a[0]+e.c[0])/2,(e.a[1]+e.c[1])/2],w=Math.min(29,e.L*0.83);
  const at=(u,d)=>[mid[0]+right[0]*u+e.n[0]*d,mid[1]+right[1]*u+e.n[1]*d];
  const floor=gh(...at(-w*0.29,1.4)),ceiling=floor+3.45,entry=-w*0.31;
  const bays=Math.max(4,Math.round(w/3.5));
  const paving=(u,d)=>{
    const q=at(u,d),h=window.Roads?.surfaceH?.(...q)??gh(...q);
    return [q[0],h+0.12,q[1],0,1,0,...tileUV(K.PAVE,(u+w/2)/w,d/7),0.94];
  };
  for(let i=0;i<bays;i++)for(let d=0;d<7;d++){
    const a=w*(i/bays-0.5),b=a+w/bays;
    quad(A,paving(a,d),paving(b,d),paving(b,d+1),paving(a,d+1));
  }
  box(A,at(0,1.65),ceiling,w,0.29,3.6,ry,K.T_GREY,1.04);
  box(A,at(0,3.41),ceiling-0.04,w,0.24,0.11,ry,K.T_DARK,0.97);
  // The main teaching wing photo shows an entrance spandrel and slender bright mullions,
  // while the cafe soffit ends in a slim dark drip edge running the length of the seating.
  for(let j=0;j<=bays*2;j++){
    const u=w*(j/(bays*2)-.5),base=gh(...at(u,.77))+.04;
    box(A,at(u,.80),base,.063,ceiling-base,.105,ry,K.STEEL,.90);
  }
  for(const x of [entry-1.49,entry+1.49])box(A,at(x,1.37),floor,.13,ceiling-floor,.19,ry,K.T_WHITE,.93);
  box(A,at(entry,1.39),floor+2.28,3.04,.15,.26,ry,K.T_WHITE,.93);
  for(let j=0;j<bays;j++)box(A,at(w*((j+.5)/bays-.5),1.73),ceiling-.047,.22,.046,.22,ry,K.T_WHITE,.91);
  for(let i=0;i<bays;i++){
    const u=w*((i+0.5)/bays-0.5);
    const base=gh(...at(u,0.6))-0.1;
    box(A,at(u,0.35),base,w/bays,ceiling-base,0.78,ry,K.SHOP,0.96);
  }
  for(const u of [entry-1.6,entry,entry+1.6])
    box(A,at(u,0.82),floor-0.08,0.10,3.22,0.14,ry,K.T_WHITE,1);
  sign(A,at(-w*0.45,0.22),e.n,c.YT+0.10,2.0,0.8,26);
  for(const u of [-w*0.47,-w*0.14,w*0.42]){
    const q=at(u,3.06),base=gh(...q)-0.18;
    box(A,q,base,0.28,Math.max(0.25,ceiling-base),0.28,ry,K.T_WHITE,1);
  }
  // 사진에 보이는 카페 쪽 좌석과 파라솔.
  for(const frac of [0.08,0.25,0.42]){
    const q=at(w*frac,3.9),base=gh(...q);
    cyl(A,q[0],q[1],base,base+2.15,0.045,6,K.STEEL,0.90);
    cyl(A,q[0],q[1],base+0.7,base+0.76,0.6,10,K.T_GREY,0.98);
    const tabletop=Array.from({length:10},(_,i)=>[q[0]+0.6*Math.cos(i*Math.PI/5),q[1]+0.6*Math.sin(i*Math.PI/5)]);
    flat(A,tabletop,base+0.76,K.T_GREY,0.96);
    for(const side of [-1,1]){
      const seat=at(w*frac+side*0.83,3.9),h=gh(...seat);
      box(A,seat,h,0.12,0.42,0.12,ry,K.STEEL,0.75);
      box(A,seat,h+0.42,0.42,0.06,0.43,ry,K.T_DARK,0.9);
      box(A,at(w*frac+side*1.02,3.9),h+0.46,0.055,0.36,0.43,ry,K.T_DARK,0.92);
    }
    const fabric=frac===0.25?K.CREAM_WIN:K.OCHRE;
    for(let j=0;j<8;j++){
      const vertex=(ang,r,h)=>{
        const uv=tileUV(fabric,0.08,0.86);
        return [q[0]+Math.cos(ang)*r,base+h,q[1]+Math.sin(ang)*r,0,1,0,...uv,0.9];
      };
      tri(A,vertex(0,0,2.5),vertex(j*Math.PI/4,1.15,2.13),vertex((j+1)*Math.PI/4,1.15,2.13));
    }
  }
  // 현관 위의 납작한 아치형 유리 채광창. 그 아래의 보행 높이는 수평으로 유지된다.
  const glassStart=A.c.length;
  const radius=Math.min(3.0,w*0.13),rise=0.83;
  const pane=(a,d,v)=>{
    const q=at(entry+radius*Math.cos(a),d),nx=Math.cos(a)*rise,ny=Math.sin(a)*radius;
    const len=Math.hypot(nx,ny);
    return [q[0],ceiling+0.29+rise*Math.sin(a),q[1],right[0]*nx/len,ny/len,right[1]*nx/len,...tileUV(K.GLASS,a/Math.PI,v),1.05];
  };
  for(let i=0;i<12;i++){
    const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
    quad(A,pane(a,0,0),pane(b,0,0),pane(b,3.42,1),pane(a,3.42,1));
  }
  // 외측 단면도 유리로 막혀 있어 정면에서 호가 읽힌다.
  for(let i=0;i<12;i++){
    const vertex=(angle,base)=>{
      const q=at(entry+radius*Math.cos(angle),3.43),s=base?0:Math.sin(angle);
      return [q[0],ceiling+0.29+rise*s,q[1],e.n[0],0,e.n[1],...tileUV(K.GLASS,(Math.cos(angle)+1)/2,s),1.05];
    };
    const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
    quad(A,vertex(a,true),vertex(b,true),vertex(b,false),vertex(a,false));
  }
  for(let i=glassStart;i<A.c.length;i+=3){A.c[i]*=0.94;A.c[i+1]*=1.1;}
  penthouse(A,c,7,3,5);
}

// 221동 서측 보행로의 폴딩도어·처마, 동측 야외 스탠드. https://kiramonthly.com/m/2623
function publicHealthExtension(A,c){
  healthRainleaders221(A,c);
  const west=facadeFacingX(c.P,-1),east=facadeFacingX(c.P,1);
  if(west){
    const span=Math.min(1,26/west.L),start=(1-span)/2;
    const bays=Math.max(2,Math.round(west.L*span/3.5));
    for(let j=0;j<bays;j++){
      const mid=start+span*(j+0.5)/bays;
      const a=along(west,start+span*j/bays,0.12),b=along(west,start+span*(j+1)/bays,0.12);
      wallQ(A,a,b,west.n,c.Y0,c.Y0,c.Y0+c.FH,K.DGLASS,0,1,0,1);
      wallQ(A,a,b,west.n,c.Y0+c.FH,c.Y0+c.FH,c.Y0+2*c.FH,K.GP_BAND,0,1,0,0.97);
      for(const gap of [-0.28,0,0.28]){
        const p=along(west,mid+span*gap/bays,0.22);
        box(A,p,c.Y0+c.FH,0.095,c.FH,0.32,west.ry,K.T_GREY,1);
      }
    }
    const width=Math.min(14,west.L*0.6);
    box(A,along(west,0.5,0.95),c.Y0+3.0,width,0.36,2.1,west.ry,K.T_DARK,1);
    for(const sign of [-1,1])box(A,along(west,0.5+sign*width*0.46/west.L,1.84),c.Y0,0.2,3.0,0.22,west.ry,K.T_DARK,1);
  }
  if(east){
    const width=Math.min(12,east.L*0.68);
    const at=along(east,0.5,0.5),base=gh(at[0],at[1]);
    for(let j=0;j<4;j++){
      const pt=along(east,0.5,0.8+j*0.68),ground=gh(pt[0],pt[1])-0.16;
      const top=Math.max(ground+0.1,base+0.18+j*0.34);
      box(A,pt,ground,width,top-ground,0.70,east.ry,K.T_GREY,0.9);
    }
  }
}

// 220동 태양광 전지판. 설치 사실은 서울대 “쾌적한 캠퍼스로의 진화”에서 확인.
// https://www.snu.ac.kr/snunow/snu_story?bbsidx=79690&md=v 배열 수와 간격은 지붕 크기로 근사한다.
function solarRoof(A,c){
  penthouse(A,c,10,3.6,8,K.T_GREY);if(window.RoofKit?.own("220"))return;
  const P=c.P,m=inside(P);
  const xs=P.map(p=>p[0]),zs=P.map(p=>p[1]);
  for(let x=Math.min(...xs)+3;x<Math.max(...xs)-2;x+=4.8){
    for(let z=Math.min(...zs)+3;z<Math.max(...zs)-2;z+=3.8){
      if(Math.hypot(x-m[0],z-m[1])<10)continue;
      const corners=[[-2,-1.2],[2,-1.2],[2,1.2],[-2,1.2]];
      if(!corners.every(([dx,dz])=>pip(x+dx,z+dz,P)))continue;
      const y=c.YT+0.38;
      box(A,[x,z-0.84],y,3.8,0.52,0.12,0,K.T_GREY,1);
      const verts=corners.map(([dx,dz],i)=>[x+dx,y+0.40-dz*0.21,z+dz,0,0.98,0.20,...tileUV(K.SKY,i===1||i===2?1:0,i>=2?1:0),0.28]);
      quad(A,...verts);
    }
  }
}

// 생활과학대학 식품영양학과 공식 리플릿 표지(2024). 222동 중정 끝 벽은
// 줄창을 층마다 이어 놓고 옥상에 얇은 수평 처마를 내민다.
// The notice cases flank the entrance of Teaching Block 2. The photographed
// glazed cases sit on a granite plinth, leaving the canopy and doors clear.
function teachingNotices10(A,c,e,mid){
  const t=mid+((mid<.48?1:-1)*5.25/e.L),q=along(e,t,.38),grade=gh(...q);
  box(A,q,grade-.08,3.82,.76,.43,e.ry,K.CONC,.85);
  box(A,along(e,t,.36),grade+.70,3.66,1.44,.14,e.ry,K.T_WHITE,.90);
  for(let j=0;j<6;j++){
    const pos=t+(j-2.5)*.54/e.L;
    box(A,along(e,pos,.448),grade+.94+(j%2)*.14,.39,.76-(j%3)*.09,.025,e.ry,[K.T_WHITE,K.SKY,K.OCHRE][j%3],.83);
  }
  for(const h of [.71,2.16])beam(A,along(e,t-1.88/e.L,.46),along(e,t+1.88/e.L,.46),grade+h,.075,.12,K.STEEL);
  for(const s of [-1,0,1])box(A,along(e,t+s*1.87/e.L,.46),grade+.72,.066,1.47,.12,e.ry,K.STEEL);
}
function healthRainleaders221(A,c){
  const e=closestStudioEdge(c.P,315.3,-333.0);
  for(const f of [.12,.48,.81]){
    const q=along(e,f,.18),base=gh(...q)-.09;
    cyl(A,...q,base,c.YT+.11,.082,8,K.METAL,.78);
    for(let y=base+1.2;y<c.YT-.1;y+=3.8)box(A,along(e,f,.13),y,.23,.065,.24,e.ry,K.STEEL,.8);
    const foot=along(e,f,.32);
    box(A,foot,base+.04,.21,.14,.44,e.ry,K.T_DARK,.84);
  }
}
function ecologyService222(A,c){
  const e=closestStudioEdge(c.P,190,-244.5),mid=e.L*.64,at=(s,d)=>along(e,(mid+s)/e.L,d);
  const y=gh(...at(0,.8))+.05,w=Math.min(7,e.L*.39);
  // South service court: deep shadow under the first floor and a stone post
  // by the loading bay. Paving and height follow the downhill grade.
  const p0=at(-w*.5,.18),p1=at(w*.5,.18);
  wallQ(A,p0,p1,e.n,y,y,y+2.77,K.DGLASS,.03,.99,0,.54);
  box(A,at(0,.88),y+2.77,w+.45,.37,1.81,e.ry,K.CONC,.87);
  box(A,at(-w*.47,1.48),y,.38,2.77,.48,e.ry,K.CONC,.88);
  box(A,at(w*.47,1.48),y,.38,2.77,.48,e.ry,K.CONC,.88);
  const mirror=at(-w*.5-2.25,3.70),foot=gh(...mirror);
  cyl(A,...mirror,foot-.09,foot+2.0,.061,8,K.TERRA,.82);
  // The convex traffic mirror has a dark rim and a tilted silver face.
  for(const [depth,tile,r] of [[0,K.TERRA,.41],[.075,K.STEEL,.35]]){
    const n=e.n,pt=[mirror[0]+n[0]*depth,mirror[1]+n[1]*depth],y=foot+2.14;
    for(let k=0;k<14;k++){
      const v=a=>{const d=Math.cos(a)*r;return [pt[0]+Math.cos(e.ry)*d,y+Math.sin(a)*r,pt[1]+Math.sin(e.ry)*d,n[0],.06,n[1],...tileUV(tile,.5+.47*Math.cos(a),.5+.47*Math.sin(a)),.91];};
      tri(A,[pt[0],y,pt[1],n[0],.06,n[1],...tileUV(tile,.5,.5),.86],v(k/14*2*Math.PI),v((k+1)/14*2*Math.PI));
    }
  }
}

function ecologyEave(A,c){
  ecologyService222(A,c);
  const axis=axisOf(c.P),ends=c.P.map((_,i)=>edgeAt(c.P,i))
    .filter(e=>Math.abs(e.n[0]*axis.u[0]+e.n[1]*axis.u[1])>0.72);
  const end=ends.sort((a,b)=>b.L-a.L)[0];
  if(end)box(A,along(end,0.5,0.70),c.YT+0.18,end.L+0.2,0.24,1.55,end.ry,K.T_GREY,1);
  for(const [i] of c.P.entries()){
    const e=edgeAt(c.P,i);if(e.L<20)continue;
    for(let f=1;f<c.nf;f++)box(A,along(e,.5,.095),c.Y0+f*c.FH-.08,e.L-.05,.135,.21,e.ry,K.T_WHITE,1);
  }
  penthouse(A,c,8,3.4,6);
}
// 220 north bridge. The two return walls enclose the opening seen from the
// garage approach. The courtyard wing meets its east return further south.
const lectureAxis=[.899613,.436687];
const lectureField=(x,z)=>[(x-239.4)*lectureAxis[0]+(z+311.9)*lectureAxis[1],(z+311.9)*lectureAxis[0]-(x-239.4)*lectureAxis[1]];
const lecturePoint=(u,d)=>[239.4+u*lectureAxis[0]-d*lectureAxis[1],-311.9+u*lectureAxis[1]+d*lectureAxis[0]];
function lectureTile(c){
  const [u,d]=lectureField(...c.md);
  if(d<26&&u>11.5&&u<54&&c.f<2)return -1;
  if(d<26&&u<61)return c.f<2||u<9?K.WP:c.f===5?K.GP_BAND:K.GLASS;
  if(c.f<0)return K.CONC;
  return c.f===0?K.SHOP:K.OR_BAND;
}
function researchParkingEntrance(A){
  const ramp=window.ResearchParking;if(!ramp?.heightAt)return;
  const {point,half,back,lip}=ramp,p0=point(0,0),p1=point(1,0),angle=Math.atan2(p1[1]-p0[1],p1[0]-p0[0]);
  const vertex=(s,u,y,n,t,k,fu,fv)=>{const p=point(s,u);return [p[0],y,p[1],...n,...tileUV(t,fu,fv),k];};
  const tx=p1[0]-p0[0],tz=p1[1]-p0[1];
  for(const side of [-1,1]){
    for(let s=back;s<lip;s+=1.45){
      const end=Math.min(lip,s+1.45),u=side*half;
      const top=t=>t<=0?ramp.floor(t)+3.68:ramp.wallTop(t,side);
      const inner=[side*tz,0,-side*tx],outer=[-side*tz,0,side*tx];
      for(const [v,n,shade] of [[u,inner,.80],[u+side*.31,outer,.87]]){
        quad(A,vertex(s,v,ramp.floor(s)-.15,n,K.CONC,shade,0,0),vertex(end,v,ramp.floor(end)-.15,n,K.CONC,shade,1,0),
          vertex(end,v,top(end),n,K.CONC,shade,1,1),vertex(s,v,top(s),n,K.CONC,shade,0,1));
      }
      const up=[0,1,0],edge=u+side*.38;
      quad(A,vertex(s,u,top(s),up,K.T_GREY,.94,0,0),vertex(end,u,top(end),up,K.T_GREY,.94,1,0),
        vertex(end,edge,top(end),up,K.T_GREY,.94,1,1),vertex(s,edge,top(s),up,K.T_GREY,.94,0,1));
    }
  }
  const ceiling=ramp.floor(0)+3.28,center=point(back*.5,0);
  box(A,center,ceiling,-back+.40,.45,half*2+.78,angle,K.CONC,.75);
  box(A,point(back,0),ramp.floor(back)-.14,.33,ceiling-ramp.floor(back)+.19,half*2,angle,K.T_DARK,.37);
  for(let s=back;s<.1;s+=.75){
    const end=Math.min(.16,s+.75),up=[0,1,0];
    for(const [left,right,t,k] of [[-half,-.045,K.ROOF,.54],[-.045,.045,K.YELLOW,.80],[.045,half,K.ROOF,.54]])
      quad(A,vertex(s,left,ramp.floor(s),up,t,k,0,0),vertex(end,left,ramp.floor(end),up,t,k,1,0),
        vertex(end,right,ramp.floor(end),up,t,k,1,1),vertex(s,right,ramp.floor(s),up,t,k,0,1));
  }
}
function lecturePortal(A,c){
  const y=c.Y0+c.FH*2,rot=Math.atan2(lectureAxis[1],lectureAxis[0]);
  const shape=[lecturePoint(10.8,.0),lecturePoint(54.8,.0),lecturePoint(54.8,24.6),lecturePoint(10.8,24.6)];
  flat(A,shape,y-.02,K.T_DARK,.64,true);
  const supports=[];
  for(const u of [11.6,53.7]){
    const p=lecturePoint(u,12),floor=Math.min(...[1,12,24].map(d=>gh(...lecturePoint(u,d))))-.35;
    box(A,p,floor,.87,y-floor,24.17,rot,K.WP,.85);supports.push([u,12,.44,12.1]);
  }
  for(const u of [24.5,43.5])for(const d of [2.3,21.7]){
    const p=lecturePoint(u,d),floor=gh(...p)-.16;
    box(A,p,floor,.96,y-floor,.86,rot,K.STONE,.91);supports.push([u,d,.48,.43]);
  }
  const front=c.P.map((_,i)=>edgeAt(c.P,i)).find(e=>e.n[1]<-.8&&e.L>40&&Math.abs(lectureField(...e.a)[1])<1);
  if(front)sign(A,lecturePoint(5,-.19),front.n,y+2.23*c.FH,2.02,1.1,16);
  c.b.walkThrough=(x,z,pad=0)=>{
    const [u,d]=lectureField(x,z);
    return u>11.6+pad&&u<53.7-pad&&d>=-.15&&d<=24.4&&gh(x,z)<y-2
      &&supports.every(([a,b,rx,rz])=>Math.abs(u-a)>rx+pad||Math.abs(d-b)>rz+pad);
  };
}
// School photograph, west elevation. The blue stair strip and roof canopy
// are on the long wing facing 220, not on the short end by the uphill road.
const healthAxis=[-.483305,.875452];
function healthField(p){return (p[0]-328.4)*healthAxis[0]+(p[1]+358.1)*healthAxis[1];}
function healthBay(A,c,pa,pc,low,high,base,head,light){
  if(c.f<0||Math.max(low,high)>base+.5)return false;
  const e=c.e,west=e.n[0]<-.78&&e.n[1]<-.30,north=e.n[0]>.35&&e.n[1]<-.78&&e.L>16;
  if(!west&&!north)return false;
  const w=Math.hypot(pc[0]-pa[0],pc[1]-pa[1]),ry=Math.atan2(pc[1]-pa[1],pc[0]-pa[0]),h=head-base;
  const at=(u,d)=>[pa[0]+(pc[0]-pa[0])*u+e.n[0]*d,pa[1]+(pc[1]-pa[1])*u+e.n[1]*d];
  const panel=(lo,hi,b,t,d,k,tone)=>wallQ(A,at(lo,d),at(hi,d),e.n,b,b,t,k,0,1,0,tone*light);
  const station=healthField(c.md);
  if(north){
    panel(0,1,base,head,0,c.md[0]<338.7?K.WP:K.OR,.97);
    if(c.md[0]>338&&c.md[0]<342)panel(.16,.54,base+.76,head-.44,.028,K.DGLASS,1);
    return true;
  }
  const core=station>28.5&&station<40.7;
  if(core){
    panel(0,1,base,head,-.06,K.GGLASS,.96);
    for(const u of [0,.5])box(A,at(u,.025),base,.065,h,.14,ry,K.STEEL,.88);
    for(const y of [base+.14,base+h*.53])box(A,at(.5,.07),y,w,.085,.17,ry,K.T_GREY,.90);
    return true;
  }
  if(station>43&&c.f>=1){panel(0,1,base,head,0,K.OR,1);return true;}
  const bottom=base+h*.39,top=head-.40;
  panel(0,1,base,bottom,0,c.f===0?K.CONC:K.OR,.96);panel(0,1,top,head,0,K.OR,1);
  panel(.02,.98,bottom,top,-.24,GLASS_START+3,.98);
  for(const u of [.02,.51,.98])box(A,at(u,-.115),bottom,.053,top-bottom,.13,ry,K.STEEL,.87);
  box(A,at(.5,.09),bottom-.11,w,.14,.31,ry,K.T_WHITE,.93);
  return true;
}
function healthRoofGallery(A,c){
  // The public entrance photograph puts the roof gallery just beyond
  // the glazed stair, so carry the frame out to that face of the main wing.
  const u=healthAxis,v=[u[1],-u[0]],at=(s,d)=>[328.4+u[0]*s+v[0]*d,-358.1+u[1]*s+v[1]*d];
  const angle=Math.atan2(u[1],u[0]),floor=c.YT+.16;
  for(const s of [34,41.4])box(A,at(s,.12),c.Y0,.32,c.YT-c.Y0+3.4,.51,angle,K.T_WHITE,.99);
  for(const s of [34.2,41.2,48.5,55.7])for(const d of [.2,8.2])box(A,at(s,d),floor,.20,3.12,.22,angle,K.STEEL);
  box(A,at(45.2,4.3),floor+3.10,22.65,.23,9.91,angle,K.T_GREY,.87);
  box(A,at(37.7,3.2),floor,7.67,3.04,6.8,angle,K.WP,.95);
  const northMid=[328.4+v[0]*4.15+u[0]*(-.09),-358.1+v[1]*4.15+u[1]*(-.09)];
  sign(A,northMid,[-u[0],-u[1]],c.Y0+3.16*c.FH,4.05,.72,28);
  sign(A,at(49.4,-.28),[-v[0],-v[1]],c.Y0+3.45*c.FH,2.45,1.18,15);
}
function sharedLectureElevation(A,c){
  for(const [i] of c.P.entries()){
    const e=edgeAt(c.P,i);if(e.L<22)continue;
    // The south parking view sees a brick office wing with separate window bays.
    if(c.P[i][1]>-207&&e.n[1]>.8)continue;
    // Across 220's upper bridge the dense silver transoms lie outside the glass plane.
    for(let f=2;f<c.nf;f++){
      const y=c.Y0+f*c.FH;
      for(const section of [.13,.31,.83])
        box(A,along(e,.5,.12),y+section*c.FH,e.L-.08,.065,.19,e.ry,K.T_GREY,.79);
    }
  }
}
// 111동의 도로 쪽 긴 면. 오른쪽 끝은 2층 아래를 그대로 지나갈 수 있는 테라스다.
function campusCafe(A,c){
  const front=edgeAt(c.P,0),back=edgeAt(c.P,2);
  const split=.74,soffit=c.Y0+c.FH-.19;
  function wall(a,b,n,tile){
    wallQ(A,a,b,n,Math.min(gh(...a)-.25,c.Y0),Math.min(gh(...b)-.25,c.Y0),soffit,tile,0,1,0,shadeK(n));
  }
  const endA=along(front,split),endB=along(back,1-split);
  const solid=[c.P[0],endA,endB,c.P[3]];
  wall(c.P[0],along(front,.18),front.n,K.OCHRE);
  for(let j=0;j<3;j++)
    wall(along(front,.18+(split-.18)*j/3),along(front,.18+(split-.18)*(j+1)/3),front.n,K.CAFE_GLASS);
  wall(endA,endB,edgeAt(solid,1).n,K.CAFE_GLASS);
  wall(endB,c.P[3],back.n,K.OCHRE);
  wall(c.P[3],c.P[0],edgeAt(c.P,3).n,K.OCHRE);
  for(let i=0;i<c.P.length;i++){
    const e=edgeAt(c.P,i);
    // 수평 목재 차양은 2층 유리의 윗부분에만 걸려 있다.
    for(let row=0;row<5;row++)
      box(A,along(e,.5,.13),c.YT-.85-row*.14,e.L,.077,.20,e.ry,K.WOOD,1);
  }
  const patio=[endA,c.P[1],c.P[2],endB];
  flat(A,patio,soffit,K.T_DARK,.78,true);
  const columns=[along(front,.92,-.34),along(back,.08,-.34)];
  for(const p of columns)cyl(A,...p,gh(...p)-.3,soffit,.23,10,K.T_WHITE,1);
  const side=edgeAt(solid,1);
  c.b.walkThrough=(x,z,pad=0)=>(x-endA[0])*side.n[0]+(z-endA[1])*side.n[1]>pad
    &&columns.every(p=>Math.hypot(x-p[0],z-p[1])>pad+.23);
  sign(A,along(front,.45,.06),front.n,soffit-.60,6.0,.50,23);
}

// 교보문고 옆 출입구는 1층 평면도에서 안마당을 향한 서점 벽의 끝에 열린다.
const bookstoreFace=e=>segDist(-21.8,309.5,e.a,e.c)<.8;
function commonsEntrance(A,e,c){
  const {l,r,split}=BuildingGeometry.studentPorch(e.L),m=(l+r)/2;
  const base=c.Y0,ceiling=base+c.FH-.25,back=-1.22,lip=.94;
  const w=(r-l)*e.L,depth=lip-back;
  for(const t of [l,r])box(A,along(e,t,(lip+back)/2),base-.23,.15,ceiling-base+.23,depth,e.ry,K.T_DARK,.65);
  box(A,along(e,m,(lip+back)/2),ceiling,w+.18,.26,depth,e.ry,K.T_DARK,.65);
  box(A,along(e,m,lip),ceiling+.06,w+.22,.17,.07,e.ry,K.T_WHITE,1.12);
  for(const t of [l,r])box(A,along(e,t,lip),base-.2,.18,ceiling-base+.42,.095,e.ry,K.T_WHITE,1.10);
  for(const t of [.18,.50,.82])for(const off of [-.58,.53]){
    const p=along(e,l+t*(r-l),off);
    const disc=Array.from({length:10},(_,j)=>[p[0]+.115*Math.cos(j*Math.PI/5),p[1]+.115*Math.sin(j*Math.PI/5)]);
    flat(A,disc,ceiling-.012,K.T_WHITE,1.55,true);
  }
  // Grey paving follows the courtyard grade up to the recessed doors.
  for(let bay=0;bay<8;bay++)for(let row=0;row<3;row++){
    const corners=[[bay,row],[bay+1,row],[bay+1,row+1],[bay,row+1]];
    const vertices=corners.map(([i,j],k)=>{
      const p=along(e,l+(r-l)*i/8,back+j*1.20);
      const y=Math.max(G.hAt(...p),gh(...p),window.Roads?.surfaceH?.(...p)??-Infinity)+.035;
      return [p[0],y,p[1],0,1,0,...tileUV(K.PAVE,k===1||k===2?1:0,k>=2?1:0),.93];
    });
    quad(A,...vertices);
  }
  wallQ(A,along(e,l,back),along(e,split,back),e.n,base-.25,base-.25,ceiling,K.CAFE_GLASS,0,1,0,.88);
  for(let i=1;i<4;i++){
    const t=l+(split-l)*i/4;
    box(A,along(e,t,back+.048),base+.02,.053,ceiling-base-.04,.087,e.ry,K.T_GREY,1);
    box(A,along(e,t-.0025,back+.12),base+.87,.038,.44,.048,e.ry,K.T_GREY,1.1);
  }
  box(A,along(e,(split+r)/2,back-.065),base-.25,(r-split)*e.L,ceiling-base+.25,.15,e.ry,K.T_DARK,.58);
  wallQ(A,along(e,split+.006,back+.026),along(e,r-.006,back+.026),e.n,base+.50,base+.50,ceiling-.12,K.COMMONS_SCREEN,0,1,0,1.20);
  const u=[Math.cos(e.ry),Math.sin(e.ry)];
  c.b.walkThrough=(x,z,pad=0)=>{
    const dx=x-e.a[0],dz=z-e.a[1],s=dx*u[0]+dz*u[1];
    return s>l*e.L+.09+pad&&s<r*e.L-.09-pad&&dx*e.n[0]+dz*e.n[1]>back+.12+pad;
  };
}

// Student Center, opposite the Administration Building. Compare the campus
// panorama with the view up the street. The projecting white frame covers
// two storeys. Only the rear bar reaches six. All surfaces use the zone atlas.
// https://www.snu.ac.kr/snunow/snu_story?bbsidx=168734&md=v
// https://www.snua.or.kr/magazine?md=v&seqidx=13489
function studentHall(A,b){
  const plan=BuildingGeometry.studentCenter(b.p),cfg={...SPEC["63"],build:null};
  if(!plan)return buildOne(A,b,cfg);
  const {parts,h,step,par,entry}=plan;
  const base=buildOne(A,b,{...cfg,nf:2,fh:step,streetGrade:()=>entry,
    par:{h:par,d:.14,t:K.T_WHITE}});
  const datum=base.Y0;
  for(const [index,part] of parts.entries()){
    if(!index)continue;
    const {p,fl,drop}=part,top=datum+h-drop;
    const bottom=top-part.h,slab=top-par;
    const middle=index===1;
    if(!fl){
      const e=edgeAt(p,0),q=inside(p);
      box(A,q,bottom+.1,e.L,top-bottom-.1,edgeAt(p,1).L,e.ry,K.WP,1,K.ROOF);
      box(A,along(e,.5,.038),bottom+1.25,e.L*.7,.82,.11,e.ry,K.LOUVER,.93);
      continue;
    }
    if(middle)flat(A,p,bottom,K.T_WHITE,.73,true);
    for(let i=0;i<p.length;i++){
      const e=edgeAt(p,i),street=middle&&i===8,court=middle&&i===9;
      const bays=street?7:Math.max(1,Math.round(e.L/3.4));
      const shade=shadeK(e.n);
      for(let k=0;k<bays;k++){
        const a=along(e,k/bays),d=along(e,(k+1)/bays);
        for(let f=0;f<fl;f++){
          const y=bottom+f*step;
          let tile=e.L<5?K.WP:f?K.UNION_UPPER:K.WP_WIN;
          if(street&&!f&&k>=2)tile=K.WP;
          if(court&&k>=bays-3&&k<bays-1)tile=K.WOOD;
          // Match the lower footprint's tangent. Opposite winding
          // would allocate a second instanced mesh for the same frames.
          wallQ(A,d,a,e.n,y,y,y+step,tile,0,1,0,shade);
          base.quads++;
        }
      }
      if(street){
        // Seven 6.8 m bays. The posts meet the ground just inside the
        // existing boundary so there are no new obstacles in the footway.
        for(let j=0;j<=bays;j++){
          const t=clamp(j/bays,.012,.988),q=along(e,t,-1.34);
          const y=gh(...q)-.18;
          box(A,q,y,.46,bottom-y,.46,e.ry,K.T_WHITE,1);
          box(A,along(e,t,.05),bottom,.26,slab-bottom,.19,e.ry,K.T_WHITE,1);
        }
        for(const y of [bottom,bottom+step,slab-.12])
          box(A,along(e,.5,.096),y-.125,e.L+.18,.25,.35,e.ry,K.T_WHITE,1);
        sign(A,along(e,.93,.15),e.n,slab-.48,1.94,.91,27);
      }
      if(court){
        for(let j=0;j<3;j++){
          const l=.06+j*.273,r=l+.254,m=(l+r)/2,w=(r-l)*e.L;
          const y=bottom+.11,depth=1.06;
          wallQ(A,along(e,r,depth),along(e,l,depth),e.n,y,y,y+step-.28,K.WP_WIN,0,1,0,shade);
          for(const t of [l,r])box(A,along(e,t,.57),y,.18,step-.22,1.2,e.ry,K.T_WHITE,1);
          for(const a of [y,y+step-.32])box(A,along(e,m,.57),a-.02,w,.18,1.2,e.ry,K.T_WHITE,1);
        }
      }
    }
    ring(A,p,.16,slab,top,K.T_WHITE,slab+.15,.29);
    flat(A,offsetPoly(p,-.29),slab+.15,K.ROOF,.9);
  }
  b.fl=plan.fl;b.h=h;b.top=datum+h;b.H=b.top-b.ground;
  if(b.labelS)b.labelS.position.y=b.top+5;
  return base;
}

// 서당골 76동. 2024년 12월 보행 촬영 2:42(남동 모서리), 2:56(정면).
// https://www.youtube.com/watch?v=E3CsECkwxzg&t=176s
function cafeteriaTerrace(A,c){
  const e=edgeAt(c.P,c.front),mid=along(e,.5),u=[Math.cos(e.ry),Math.sin(e.ry)],n=e.n;
  const at=(x,z)=>[mid[0]+u[0]*x+n[0]*z,mid[1]+u[1]*x+n[1]*z];
  const half=Math.min(11.3,e.L*.39),landing=1.30,run=11.0,hi=c.Y0+.04;
  // 보도가 건물 전면을 가로질러 기울어진다. 아래 단의 좌우 끝은 그 자리의 보도에 접한다.
  const street=p=>Math.max(gh(...p),window.Roads?.surfaceH?.(...p)??-Infinity);
  const toeLeft=street(at(-half,landing+run))+.08,toeRight=street(at(half,landing+run))+.08;
  const toeAt=x=>toeLeft+(toeRight-toeLeft)*(x+half)/(2*half);
  box(A,at(0,landing/2),hi-.44,half*2,.44,landing+.05,e.ry,K.T_WHITE,.9);
  const counts=x=>Math.abs(x)<half*.58?7:21;
  function tread(x,z,steps){
    if(z<landing)return hi;
    const step=Math.min(steps,1+Math.floor((z-landing)*steps/run));
    return hi+(toeAt(x)-hi)*step/steps;
  }
  // 중앙의 넓은 좌단 양옆에 한 좌단당 세 단씩 작은 보행 계단이 붙는다.
  for(const [x0,x1,steps] of [[-half,-half*.58,21],[-half*.58,half*.58,7],[half*.58,half,21]]){
    for(let i=0;i<steps;i++){
      const z=landing+(i+.5)*run/steps,first=A.p.length,midX=(x0+x1)/2,y=tread(midX,z,steps);
      const bottom=Math.min(gh(...at(x0,z)),gh(...at(x1,z)),y)-.50;
      box(A,at(midX,z),bottom,x1-x0,y-bottom,run/steps+.018,e.ry,K.CAFE_RISER,.91,K.T_WHITE);
      for(let j=first;j<A.p.length;j+=3){
        if(A.p[j+1]<y-.01)continue;
        const x=(A.p[j]-mid[0])*u[0]+(A.p[j+2]-mid[1])*u[1];A.p[j+1]=tread(x,z,steps);
      }
      // 계단 밑 보도에서는 수평면이 가려진다. 밝은 화강석 코가 회색 수직면 밖으로 드러난다.
      const edge=A.p.length;
      box(A,at(midX,z+.5*run/steps+.04),y-.082,x1-x0,.082,.14,e.ry,K.T_WHITE,1);
      for(let j=edge;j<A.p.length;j+=3){
        const x=(A.p[j]-mid[0])*u[0]+(A.p[j+2]-mid[1])*u[1];A.p[j+1]+=tread(x,z,steps)-y;
      }
    }
  }
  for(const x of [-half+.15,-half*.58,half*.58,half-.15]){
    const z0=.09,z1=landing+run-.08,drop=(hi-toeAt(x))/(z1-z0),start=A.p.length;
    box(A,at(x,(z0+z1)*.5),hi+.89,.06,.065,z1-z0,e.ry,K.STEEL,1);
    // 기울어진 손스침은 계단참에서 첫 단까지 일정한 구배로 내려간다.
    for(let i=start;i<A.p.length;i+=3){
      const z=(A.p[i]-mid[0])*n[0]+(A.p[i+2]-mid[1])*n[1];A.p[i+1]-=(z-z0)*drop;
      const nx=A.n[i]+A.n[i+1]*drop*n[0],ny=A.n[i+1],nz=A.n[i+2]+A.n[i+1]*drop*n[1],l=Math.hypot(nx,ny,nz);
      A.n[i]=nx/l;A.n[i+1]=ny/l;A.n[i+2]=nz/l;
    }
    for(let j=0;j<=7;j++){
      const z=z0+(z1-z0)*j/7,bottom=tread(x,z,21)-.03,top=hi+.94-(z-z0)*drop;
      box(A,at(x,z),bottom,.06,Math.max(.25,top-bottom),.06,e.ry,K.STEEL,1);
    }
  }
  // 로비 상부의 얇은 캔틸레버와 유리 코너까지 이어지는 알루미늄 덮개.
  box(A,at(0,.22),c.Y0+c.FH-.15,e.L+.06,.16,.54,e.ry,K.T_GREY,.95);
  // The campus-map façade has a timber fascia above the covered dining entrance.
  const width=half*1.73,soffit=c.Y0+c.FH-.24;
  box(A,at(0,.44),soffit,width,.70,.87,e.ry,K.TERRA,.87);
  for(let j=0;j<=Math.ceil(width/.48);j++){
    const x=width*(j/Math.ceil(width/.48)-.5);
    box(A,at(x,.89),soffit+.045,.032,.60,.041,e.ry,K.CAFE_BRICK,.76);
  }
  // The planted bank follows the outer stair stringer down to the side drive.
  for(const side of [-1,1]){
    const edgeX=side*half,outer=edgeX+side*2.7;
    for(let j=0;j<12;j++){
      const point=(x,z,inner)=>{
        const p=at(x,z),y=inner?tread(edgeX,z,21)-.10:street(p)+.055;
        return [p[0],y,p[1],n[0]*.2,.9,n[1]*.2,...tileUV(K.GARDEN,.5,.5),.65];
      };
      const a=landing+run*j/12,b=landing+run*(j+1)/12;
      quad(A,point(edgeX,a,true),point(outer,a,false),point(outer,b,false),point(edgeX,b,true));
    }
  }
  if(window.WoodlandTrees){
    const trees=[[half+2.2,5.3,7.8],[half+3.4,9.5,9.4],[half+6.3,6.8,8.4],[-half-2.9,6.1,7.8]];
    const grove=WoodlandTrees.instances("pine",trees.map(([x,z,height])=>{
      const p=at(x,z);return {x:p[0],z:p[1],y:street(p)-.08,height,width:height*.57,color:0xb1bf95};
    }));
    grove.name="cafeteria-stair-bank";G.scene.add(grove);c.b.mesh.attach(grove);
  }
  API.cafeteriaSteps=(x,z)=>{
    const dx=x-mid[0],dz=z-mid[1],d=dx*n[0]+dz*n[1],w=dx*u[0]+dz*u[1];
    return !c.b.collapsed&&c.b.mesh.visible!==false&&d>=0&&d<=landing+run&&Math.abs(w)<=half?tread(w,d,counts(w)):null;
  };
}
/* ═════════ 동별 설정 ═════════ */
const SPEC={
 "49":{nf:3,fh:5,tile:c=>c.f===c.nf-1&&c.e.L>10?K.GLASS:c.e.L<5?K.STONE:(c.f===0&&c.e.front&&c.k%3!==1)?K.SHOP:K.STONE_W,lower:()=>K.STONE,par:{h:1.0,d:0.2,t:K.T_WHITE},cl:"art",sign:[0,"front",0.15],
   extra:(A,c)=>{penthouse(A,c,9,3.4,6);musicCourtyard(A,c);hillStairs49(A);}},
 "50":{nf:3,fh:4.2,bay:4.2,tile:c=>{
     const end=Math.abs(c.e.n[0]*c.axis.u[0]+c.e.n[1]*c.axis.u[1])>.79;
     if(end||c.e.L<6)return K.BRK;
     return c.e.front&&c.f===1?K.BRK:c.f===0?K.BRK_WIN:K.STUDIO;
   },
   lower:()=>K.BRK,par:{h:0.48,d:0.06,t:K.T_GREY},cl:"art",extra:artEntry50},
 "51":{nf:3,fh:4.2,bay:5.0,tile:c=>c.e.front?(c.f===0?-1:K.HIGH_WINDOW):c.e.L<6?K.BRK:c.f===0?K.STUDIO:K.BRK_SQ,
   lower:()=>K.BRK,par:{h:0.42,d:0.05,t:K.BRK},cl:"art",topExtra:2.1,extra:(A,c)=>{studioArcade(A,c);studioCore(A,c);artLoading51(A,c);}},
 "52":{nf:4,fh:3.8,tile:c=>{
     if(c.e.L<5)return K.BRK;
     if(c.e.n[0]>.54&&c.e.n[1]>.42)return c.f===1||c.f===2?K.STUDIO:K.BRK_WIN;
     const court=c.e.n[0]<-0.57||c.e.n[1]>0.65;
     return c.f<2&&court?K.CREAM_WIN:c.f>=2?K.BRK_SLIT:K.BRK_SQ;
   },lower:()=>K.BRK,par:{h:0.44,d:0.05,t:K.T_GREY},cl:"art",sign:[3,"front",0.06,"top"],extra:artCourt52},
 "52-1":{detailBay:studioLoadingBay,nf:3,fh:4.7,tile:c=>{
     // 동쪽 셔터가 있는 짧은 두 면의 창은 studioShutter521 이, 북쪽 길 면은 studioNorth521 이 따로 놓는다
     if(c.e.L>7&&c.e.L<9&&c.e.n[0]>.7)return K.BRK;
     if(c.e.L>16&&c.e.n[0]>.8&&c.e.n[1]<-.42&&c.f<2&&(c.k+.5)/c.nb>.50)return -1;
     if(c.e.L<5)return K.BRK;
     if(c.f===2&&c.e.L>11&&c.k===Math.floor(c.nb*.60))return K.STUDIO_PAIR;
     return c.hb<.47?K.BRK_SQ:K.BRK;
   },lower:()=>K.BRK,par:{h:0.6,d:0.05,t:K.BRK},cl:"art",sign:[4,"front",0.92,"top"],extra:shelteredStudio521},
 "53":{cl:"art",build:musicHall53},
 "54":{nf:4,fh:3.8,bay:4.2,tile:c=>{
     if(c.e.L<6)return K.DBRK;
     if(c.f===0)return c.e.front||c.e.L>15?K.DGLASS:K.DBRK;
     if(c.f===1)return c.k%4===0?K.DBRK:K.STUDIO;
     if(c.f===3&&c.e.L>22)return K.LOUVER;
     return c.k%3===0?K.DBRK:K.DBRK_SLIT;
   },lower:()=>K.DBRK,par:{h:0.48,d:0.05,t:K.T_DARK},cl:"art",sign:[6,"front",0.1,"top"]},
 "55":{outline:musicPracticeOutline,nf:4,fh:3.8,tile:c=>{
     if(c.e.n[1]<-.50&&c.e.L>8&&c.f>0)return c.k%3===1?K.DBRK_SLIT:K.DBRK;
     if(!c.e.front&&c.e.L>10&&c.f===2&&c.k===Math.floor(c.nb*.52))return K.STUDIO_PAIR;
     return K.DBRK;
   },lower:()=>K.DBRK,
   par:{h:0.5,d:0.03,t:K.DBRK},cl:"art",extra:(A,c)=>{annexEntry(A,c);practiceLink55(A,c);}},
 "74":{cl:"art",build:artResearchHall},
 "9":{detailBay:teachingBay,streetGrade:()=>[332,187],nf:4,fh:3.7,tile:c=>{
   if(c.e.n[0]*.521-c.e.n[1]*.853>.995&&c.k===Math.floor(c.nb*.18)&&c.f>=2)return K.BRK;
   if(c.e.L<16&&c.e.L>6&&c.k===Math.floor(c.nb*.5))return K.EDU_STAIR;if(c.f===0&&c.e.front&&c.k>=2&&c.k<=4)return K.SHOP;if(c.e.L<14)return K.EDU_BRK;return c.k%4===3?K.EDU_BRK:K.EDU;},lower:()=>K.T_GREY,
   slab:{d:0.55,h:0.3,t:K.T_WHITE},par:{h:1.0,d:0.6,t:K.T_WHITE},cl:"edu",extra:(A,c)=>{
     const e=c.P.map((_,i)=>edgeAt(c.P,i)).filter(e=>e.L>8).sort((a,b)=>a.L-b.L)[0];
     const bays=Math.max(1,Math.round(e.L/3.6)),bay=(Math.floor(.18*bays)+.5)/bays;
     sign(A,along(e,bay,.08),e.n,c.YT-1.78,1.08,.84,9);
     teachingEntrance9(A,c);serviceWing9(A,c);penthouse(A,c,6,3,5);
   }},
 "10":{nf:4,fh:3.7,tile:c=>{if(c.f===0&&c.e.front&&c.k%3===1)return K.SHOP;if(c.e.L<10)return K.EDU_BRK;return K.EDU;},lower:()=>K.T_GREY,slab:{d:0.55,h:0.3,t:K.T_WHITE},fin:{d:0.5,w:0.3,t:K.T_WHITE,every:1},
   par:{h:1.0,d:0.6,t:K.T_WHITE},roof:K.GARDEN,cl:"edu",sign:[10,"front",0.9,"par",1.6],extra:(A,c)=>{
     roofGarden(A,c);
     const e=edgeAt(c.P,c.front),mid=c.door?clamp(((c.door[0]-e.a[0])*Math.cos(e.ry)+(c.door[1]-e.a[1])*Math.sin(e.ry))/e.L,.17,.83):.5;
     teachingNotices10(A,c,e,mid);
     const w=Math.min(e.L*.62,6.6),y=gh(...along(e,mid,1.2))+.08;
     box(A,along(e,mid,1.01),y+2.74,w,.50,2.34,e.ry,K.T_WHITE,.94);
     for(const side of [-1,1])box(A,along(e,mid+side*(w*.45)/e.L,.025),y,.22,2.76,.42,e.ry,K.T_WHITE,.94);
   }},
 "11":{detailBay:teachingBay,nf:4,fh:3.7,tile:c=>{if(c.e.front&&c.k===c.nb-2)return K.EDU_STAIR;if(c.f===0&&c.e.front&&c.k%4===2)return K.SHOP;if(c.e.L<14)return K.EDU_BRK;return K.EDU;},lower:()=>K.T_GREY,
   slab:{d:0.55,h:0.3,t:K.T_WHITE},par:{h:1.1,d:0.65,t:K.T_WHITE},cl:"edu",sign:[11,"front",0.3,"par",11],extra:(A,c)=>penthouse(A,c,6,3,5)},
 "10-1":{nf:6,fh:3.48,streetGrade:()=>[416,211],detailBay:informationBay,tile:eduInfoTile,lower:()=>K.WP,
   par:{h:.48,d:.09,t:K.T_WHITE},cl:"edu",extra:informationHall},
 "12":{outline:educationOutline,nf:5,fh:3.8,bay:3.8,streetGrade:P=>{
     const south=P.map((_,i)=>edgeAt(P,i)).filter(e=>e.n[1]>0.65).sort((a,b)=>b.L-a.L)[0];
     return south&&along(south,0.5,0.8);
   },tile:c=>{
     if(c.e.n[1]>0.65)return K.GLASS;
     if(c.e.n[0]<-0.45)return c.f===2?K.METAL:c.f===4?K.FIN:K.GP_BAND;
     return c.f===4?K.DGLASS:K.METAL;
   },lower:c=>c.f===-1?K.DGLASS:K.T_GREY,pil:{f:2,lobby:P=>P.map(([x,z])=>[333.8+(x-333)*.56,271.8+(z-274)*.69]),every:3,r:.43,round:true,t:K.T_WHITE},wallInner:K.GLASS,
   par:{h:0.35,d:0.4,t:K.T_GREY},roof:educationRoof,cl:"edu",extra:educationShell},
 "13":{detailBay:teachingBay,nf:4,fh:3.6,tile:c=>{
     const end=Math.abs(c.e.n[0]*c.axis.u[0]+c.e.n[1]*c.axis.u[1])>.78;
     if(end)return c.f===0&&c.e.front?K.SHOP:K.EDU_BRK;
     if(c.e.L<12&&c.e.L>4&&c.i%2===0)return K.GGLASS;if(c.f===0&&c.e.front&&c.k%3===1)return K.SHOP;return K.GREY_WIN;},lower:()=>K.T_GREY,slab:{d:0.45,h:0.28,t:K.T_WHITE},
   par:{h:1.2,d:0.5,t:K.T_WHITE},cl:"edu",sign:[13,"front",0.85,"par",1.8],extra:(A,c)=>penthouse(A,c,6,3,5)},
 "76":{nf:2,fh:(9.85-.42)/2,bay:3.35,streetGrade:P=>along(edgeAt(P,0),.5),y0off:2.36,
   tile:c=>{if(c.f===0)return c.e.front||c.e.n[0]>.65?K.CAFE_GLASS:K.CAFE_BRICK;
     return (c.e.front||c.e.n[0]>.65)&&c.k%4!==0?K.CAFE_UPPER:K.CAFE_BRICK;},
   lower:()=>K.T_GREY,par:{h:.42,d:.04,t:K.CAFE_BRICK},cl:"edu",extra:cafeteriaTerrace},
 [PASC]:{nf:2,fh:3.55,tile:c=>c.f===1?K.PASC:-1,lower:()=>-1,slab:{d:.17,h:.28,t:K.T_DARK},par:{h:.26,d:.19,t:K.METAL},cl:"edu",extra:campusCafe},
 "71-2":{cl:"gym",build:poscoSportsCenter},
 "체육문화교육연구동":{cl:"gym",build:sportsCulture},
 "미술대학":{nf:4,fh:3.8,tile:c=>c.e.L<6?K.BRK:(c.k%3===1?K.BRK:K.BRK_WIN),lower:()=>K.BRK,par:{h:0.7,d:0.08,t:K.T_WHITE},cl:"art"},
 "140":{nf:4,fh:3.8,bay:5.6,parOmit:gsisWingId,tile:c=>{if(gsisWingId(c.e))return -1;if(c.f===0)return c.e.front||c.k%2?K.SHOP:K.WP;if(c.e.L<6)return K.WP;return c.e.L<10&&c.k%2?K.WP:K.GSIS;},lower:()=>K.WP,par:{h:1.0,d:0.15,t:K.T_WHITE},cl:"eco",extra:gsisPortico},
 "222":{nf:7,fh:3.7,tile:c=>{const ax=c.axis;const s=(c.md[0]-ax.c[0])*ax.u[0]+(c.md[1]-ax.c[1])*ax.u[1];if(s>ax.L*0.12)return c.f===0&&c.e.front?K.SHOP:K.GP_BAND;
     if(c.e.L<9)return K.OR;if(c.f===0&&c.e.front&&c.k%3===1)return K.SHOP;return K.OR_BAND;},lower:()=>K.T_GREY,par:{h:1.0,d:0.25,t:K.T_WHITE},cl:"eco",sign:[14,"front",0.15,"top"],extra:ecologyEave},
 "220":{nf:6,fh:4.0,tile:lectureTile,lower:lectureTile,par:{h:1.2,d:.15,t:K.T_GREY},cl:"eco",
   extra:(A,c)=>{solarRoof(A,c);sharedLectureElevation(A,c);lecturePortal(A,c);researchParkingEntrance(A);}},
 "221":{nf:6,fh:3.8,streetGrade:P=>{const west=facadeFacingX(P,-1);return west&&along(west,.5,1.8);},
   detailBay:healthBay,tile:c=>c.e.L<9?K.OR:c.f===0&&c.k%3===1?K.SHOP:K.OR_BAND,lower:()=>K.T_GREY,
   par:{h:.9,d:.2,t:K.T_WHITE},cl:"eco",topExtra:2.65,extra:(A,c)=>{publicHealthExtension(A,c);healthRoofGallery(A,c);}},
 "70":{nf:2,fh:5.5,tile:c=>{if(c.f===0&&c.e.L>13&&(c.e.front||c.e.n[0]<-.66)&&c.k>0&&c.k<c.nb-1)return K.DGLASS;return K.BEIGE;},lower:()=>K.BEIGE,par:{h:1.6,d:0.12,t:K.T_DARK},cl:"eco",
   extra:(A,c)=>{const e=edgeAt(c.P,c.front);// 입구 캐노피(앞 변 가운데, 4.5m 내밂), 기둥, 표지, 세로 현수막
     const L=Math.min(e.L*0.7,30),m=along(e,0.5,2.4);box(A,m,c.Y0+4.6,L,0.5,4.6,e.ry,K.T_WHITE,1);
     for(const t of [-0.5,-0.17,0.17,0.5]){const q=along(e,0.5+t*L/e.L,4.3);const g0=gh(q[0],q[1]);box(A,q,g0-0.3,0.45,c.Y0+4.6-g0+0.3,0.45,e.ry,K.T_WHITE,1);}
     sign(A,along(e,0.5,4.62),e.n,c.Y0+4.64,6.0,0.42,21);
     vSign(A,along(e,0.9),e.n,c.Y0+3.5,1.8,9.5,24);}},
 "71":{cl:"gym",build:gymComplex},
 "63":{build:studentHall,nf:6,fh:3.9,cl:"su",sign:[19,"front",0.4,"top",8],
   tile:({e,k,nb,f})=>{
     if(f===0&&bookstoreFace(e)&&k>=nb-4&&k<nb-1)return -1;
     if(e.front&&k>=nb-3&&k<nb-1)return K.WOOD;
     if(f===0)return k%3===2?K.WP:K.SHOP;
     return e.L<6?K.WP:K.UNION_UPPER;
   },lower:()=>K.STONE,
   extra:(A,c)=>{
     for(let i=0;i<c.P.length;i++){
       const e=edgeAt(c.P,i);
       if(bookstoreFace(e))commonsEntrance(A,e,c);
       else if(e.L>30)box(A,along(e,.5,.88),c.Y0+3.47,e.L*.94,.2,1.8,e.ry,K.T_GREY,1);
     }
   }},
};
// 222: 긴 변 축(왼쪽 벽돌 덩어리와 오른쪽 회색 패널 덩어리 나눔)
function axisOf(P){const i=longest(P),e=edgeAt(P,i);let x=0,z=0;for(const p of P){x+=p[0];z+=p[1];}return {c:[x/P.length,z/P.length],u:[Math.cos(e.ry),Math.sin(e.ry)],L:e.L};}

function junctionGarage(A,P,roof,owner){
  // Register 102212788 records a 3.5 m ground storey and two basements.
  // The lower access is on the west; the playing surface meets the upper road.
  const e=edgeAt(P,0),face=(u,d)=>along(e,u/e.L,d);
  const boxAt=(u,d,y,w,h,thick,t,shade=.95)=>box(A,face(u,d),y,w,h,thick,e.ry,t,shade);
  const floor=roof-6.36,beam=roof-2.72,front=.35,back=-8.20,left=3.9,right=22.35;
  const local=(x,z)=>{const dx=x-e.a[0],dz=z-e.a[1];return [dx*Math.cos(e.ry)+dz*Math.sin(e.ry),dx*e.n[0]+dz*e.n[1]];};
  const panel=(a,b,y0,y1,depth,t)=>{
    const v=(u,y,s,h)=>{const q=face(u,depth);return [q[0],y,q[1],e.n[0],0,e.n[1],...tileUV(t,s,h),.92];};
    quad(A,v(a,y0,1,0),v(b,y0,0,0),v(b,y1,0,1),v(a,y1,1,1));
  };
  flat(A,P,roof-.09,K.ROOF,.84);
  for(let i=0;i<P.length;i++){
    const edge=edgeAt(P,i),m=along(edge,.5);
    // Lower retaining walls disappear into the hillside on the upper road side.
    if(i===0)continue;
    box(A,m,roof-8.85,edge.L,5.30,.19,edge.ry,K.CONC,.81);
    box(A,m,roof-.43,edge.L,.34,.32,edge.ry,K.T_WHITE,.94);
    const units=Math.max(1,Math.round(edge.L/3.8));
    for(let j=0;j<units;j++){
      const col=along(edge,(j+.5)/units);
      box(A,col,roof-3.55,.28,3.12,.25,edge.ry,K.T_GREY);
    }
    for(const y of [-3.40,-2.93,-2.51])box(A,m,roof+y,edge.L,.085,.12,edge.ry,K.T_WHITE);
  }
  for(const [lo,hi] of [[0,left],[right,e.L]])panel(lo,hi,roof-9.0,roof-.13,0,K.CONC);
  const bay=8.22;
  // A shaded entrance with two independent lanes. The posts, back wall and slab
  // are separate surfaces, so the opening is legible from both low approaches.
  boxAt((left+right)/2,(back+front)/2,beam-.14,right-left,.32,front-back,K.T_GREY);
  boxAt((left+right)/2,(back+front)/2,floor-.20,right-left,.20,front-back,K.ROOF);
  panel(left,right,floor,beam,back,K.T_DARK);
  for(const u of [6.3,12.9,19.5]){
    boxAt(u,-3.6,floor,.44,beam-floor-.10,.46,K.T_GREY);
    boxAt(u,-3.34,floor+.35,.45,.32,.075,K.OCHRE);
  }
  for(const u of [6.3,10.0,17.1,20.4])boxAt(u,-2.25,floor+.011,.073,.018,4.05,K.T_WHITE);
  for(const u of [5.25,17.8])boxAt(u,back+.08,floor+.33,1.2,.40,.18,K.T_GREY);
  for(const u of [6.4,16.4])boxAt(u,-2.56,beam-.13,1.35,.04,.22,K.T_WHITE);
  for(const u of [left,bay,right]){
    boxAt(u,front-.20,floor-.12,.44,beam-floor+.20,.49,K.T_GREY);
    boxAt(u,front+.05,floor+.31,.46,.33,.09,K.OCHRE);
    boxAt(u,front+.05,floor+.48,.46,.09,.10,K.T_DARK);
  }
  for(const u of [left,right])boxAt(u,(front+back)/2,floor-.04,.21,beam-floor,front-back,K.CONC);
  boxAt((left+right)/2,front,beam-.17,right-left,.37,.33,K.T_WHITE);
  for(const dy of [-2.03,-1.62,-1.19,-.76,-.32,.18,.61]){
    boxAt((left+right)/2,front,roof+dy,right-left,dy<-.1?.19:.075,.14,K.T_WHITE);
  }
  for(let u=left;u<=right+.01;u+=3.5)boxAt(u,front-.06,beam,.11,roof-beam+.68,.15,K.T_GREY);
  const signCenter=12.1,signWidth=3.9;
  const label=(u,h,s,v)=>{const q=face(u,front+.18);return[q[0],h,q[1],e.n[0],0,e.n[1],...tileUV(K.PARK,s,v),1];};
  for(let i=0;i<3;i++){
    const u=signCenter-signWidth*(i/3-.5),v=u-signWidth/3,lo=beam-.12,hi=lo+.43,vt=1-i/3-.009,vb=1-(i+1)/3+.009;
    quad(A,label(u,lo,0,vb),label(v,lo,1,vb),label(v,hi,1,vt),label(u,hi,0,vt));
  }
  for(let k=0;k<16;k++)boxAt(5.2+.95*k,3.82,floor+.05,.91,.12,.38,k%2?K.T_DARK:K.OCHRE);
  // Asphalt meets the lower driveway at grade, under the sign and speed hump.
  const apron=(u,d)=>{
    const p=face(u,d),y=d<=4.35?floor:gh(...p)+.07;
    return [p[0],y+.026,p[1],0,1,0,...tileUV(K.ROOF,.5,.5),.73];
  };
  for(let u=left;u<right;u+=1)for(let d=front;d<12;d+=1){
    const v=Math.min(u+1,right),end=Math.min(d+1,12);
    quad(A,apron(u,d),apron(v,d),apron(v,end),apron(u,end));
  }
  // The roof stair returns above the lower flight and lands beyond the playing line.
  const run=5.6,steps=18,lower=roof-3.16;
  const stair=(u,d)=>{
    if(u<.30||u>3.10)return null;
    if(d<3.35||d>9.28)return null;
    if(d>8.93)return lower;
    const t=Math.min(steps,1+Math.floor((d-3.35)/run*steps))/steps;
    return u<1.70?roof+(lower-roof)*t:floor+(lower-floor)*t;
  };
  for(const [a,b] of [[.30,1.70],[1.70,3.10]])for(let i=0;i<steps;i++){
    const d=3.35+run*(i+.5)/steps,u=(a+b)/2,y=stair(u,d);
    boxAt(u,d,y-.23,b-a,.23,run/steps+.025,K.T_WHITE);
  }
  boxAt(1.70,9.10,lower-.28,2.82,.28,.46,K.T_GREY);
  for(const u of [.33,1.66,1.76,3.06]){
    for(let i=0;i<=8;i++){
      const d=3.4+5.45*i/8,y=stair(u,d);
      boxAt(u,d,y,.04,.83,.045,K.STEEL);
      if(i===8)continue;
      const end=stair(u,d+5.45/8);
      for(const offset of [.42,.82]){
        const p=face(u,d),q=face(u,d+5.45/8);
        const vert=(v,z,side)=>[v[0]+Math.cos(e.ry)*side,z,v[1]+Math.sin(e.ry)*side,0,1,0,...tileUV(K.STEEL,.5,.5),1];
        quad(A,vert(p,y+offset,-.030),vert(q,end+offset,-.030),vert(q,end+offset,.030),vert(p,y+offset,.030));
      }
    }
  }
  API.junctionFloor=(x,z)=>{
    if(owner.collapsed||owner.mesh.visible===false)return null;
    const [u,d]=local(x,z),step=stair(u,d);if(step!=null)return step;
    if(u>=.30&&u<=1.70&&d>=.02&&d<3.35)return roof;
    if(u>left&&u<right&&d>=back&&d<=4.35){
      // The roof court and the lower parking bay overlap in plan. A player
      // arriving from the lower apron keeps the garage floor under the deck.
      if(d<.02&&(Math.hypot(G.P.x-x,G.P.z-z)>2.4||G.P.obj.position.y>roof-2.0))return null;
      return floor;
    }
    return null;
  };
  boxAt(1.0,1.70,roof-.24,1.40,.24,3.42,K.T_WHITE);
  API.junctionWall=(x,z,pad=0)=>{
    const [u,d]=local(x,z);
    if(d<back-pad||d>front+.37+pad)return null;
    if(d<.02&&(Math.hypot(G.P.x-x,G.P.z-z)>2.4||G.P.obj.position.y>roof-2.0))return null;
    if(u<left-.25-pad||u>right+.25+pad)return null;
    return d<back+.12+pad||[left,right].some(v=>Math.abs(v-u)<.19+pad)||
      Math.abs(u-bay)<.22+pad&&Math.abs(d-front+.20)<.25+pad?owner:null;
  };
}

/* ═════════ 76-1 주차건물, 인공암벽 (외곽선 없음: 빈 땅 찾아 놓기) ═════════ */
function findSpot(cx,cz,w,d,r0,r1,ry){const isRoad=(x,z)=>{try{return !!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z));}catch(e){return false;}};
  const ux=Math.cos(ry),uz=Math.sin(ry);
  for(let r=r0;r<=r1;r+=4)for(let k=0;k<24;k++){const a=k/24*Math.PI*2;const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;let ok=true;let gmn=1e9,gmx=-1e9;
    for(let i=-1;i<=1&&ok;i+=0.5)for(let j=-1;j<=1&&ok;j+=0.5){const px=x+ux*i*w/2-uz*j*d/2,pz=z+uz*i*w/2+ux*j*d/2;if(G.buildingAt(px,pz,2.5)||isRoad(px,pz))ok=false;const h=gh(px,pz);gmn=Math.min(gmn,h);gmx=Math.max(gmx,h);}
    if(ok&&gmx-gmn<Math.max(3,w*0.25))return {x,z,gmn,gmx};}
  return null;}

/* ═════════ 짓기 ═════════ */
function* build(){
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const S=MOBILE?512:1024;const at=atlas(S);yield;
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const MAT=new T.MeshStandardMaterial({color:"#ffffff",map:at.map,vertexColors:true,roughness:1,metalness:1,roughnessMap:at.rm,metalnessMap:at.rm,emissive:0xffffff,emissiveMap:at.emi,emissiveIntensity:0,envMapIntensity:0.85});
  if(env())MAT.envMap=env();
  addEventListener("gwanak:env",e=>{const m=e&&e.detail&&e.detail.envMap;if(m){MAT.envMap=m;MAT.needsUpdate=true;}});
  try{window.NightLights&&NightLights.patch(MAT,{kind:"general",cells:[8,ATLAS_ROWS],base:1,seed:74});}catch(e){}
  if(window.WallWear){
    const W=WallWear.K,cls=[],put=(kind,ids)=>{for(const id of ids)cls[id]=kind;};
    put(W.BRICK,[K.BRK_WIN,K.BRK,K.BRK_SQ,K.BRK_SLIT,K.DBRK,K.DBRK_SLIT,K.DBRK_SQ,K.STUDIO_PAIR,K.EDU_BRK,K.OR_BAND,K.OR,K.OCHRE,K.STUDIO,K.HIGH_WINDOW,K.CAFE_BRICK,K.CAFE_UPPER]);
    put(W.BRICKTONE,[K.EDU]);put(W.CONC,[K.CONC,K.CONC_WIN,K.CAFE_RISER]);
    put(W.STONE,[K.STONE_W,K.STONE,K.TEAL,K.GREY_WIN,K.BEIGE,K.GYM_TILE,K.SGRID,K.GSIS,K.TERRA,K.TERRA_SLIT]);
    put(W.METAL,[K.METAL,K.STEEL,K.UNION_UPPER,K.T_DARK]);put(W.PAINT,[K.GP_BAND,K.CREAM_WIN,K.WP_WIN,K.WP]);put(WallWear.part(W.PAINT),[K.T_WHITE,K.T_GREY]);
    WallWear.patch(MAT,{name:"arts",cells:[8,ATLAS_ROWS],size:[3.6,3.8],inset:[.012,.012],cls});
  }
  const HIDE=new T.MeshBasicMaterial({visible:false});
  const CL={};const per=[];const st={};
  const targets=G.B.filter(b=>API.owns(b));
  for(const b of targets){const key=b.dong&&SPEC[b.dong]?b.dong:b.name;const s=SPEC[key];if(!s)continue;
    const cl=CL[s.cl]||(CL[s.cl]={A:Acc(),members:[]});const A=cl.A;const v0=A.p.length/3;
    try{windowBuilding=b;windows.begin(b,A);const ax=axisOf(clean(b.p));const s2=Object.assign({},s);const t0=s.tile;s2.tile=c=>{c.axis=ax;c.i=c.e.i;if(c.e.inner&&s.wallInner!=null)return s.wallInner;return t0(c);};
      const r=buildOne(A,b,s2);if(!r)continue;const P=r.P||clean(b.p);
      // 표지: [번호, 변("front"), 변 위치 t, "top"|"par"|"door", 폭]
      if(s.sign){const [si,,t,where,wd]=s.sign;const e=edgeAt(P,r.front);const ph=s.par?s.par.h:0.9;let w=wd||2.6;let h=w/aspect(si);if(where==="par"&&h>ph-0.15){h=ph-0.15;w=h*aspect(si);}
        const y=where==="par"?r.YT+0.05:where==="door"?r.Y0+3.0:r.YT-h-0.6;const c0=along(e,clamp(t,0.08,0.92),where==="par"?(s.par?s.par.d:0):0);sign(A,c0,e.n,y,w,h,si);}
      cl.members.push({b,v0,v1:A.p.length/3});{const fe=edgeAt(P,r.front),fm=along(fe,0.5);st[key]={Y0:+r.Y0.toFixed(1),top:+b.top.toFixed(1),q:r.quads,low:-r.FMIN,fm:[+fm[0].toFixed(1),+fm[1].toFixed(1)],fn:[+fe.n[0].toFixed(2),+fe.n[1].toFixed(2)]};}
    }catch(e){console.warn("[ZONE-ARTS]",key,e);st[key]={err:String(e)};}
    windowBuilding=null;yield;
  }
  windowBuilding=null;
  // 76-1: the dorm-junction courts form the roof. The upper road meets the
  // north edge and the white guardrails face the lower cafeteria approach.
  const b76=G.BYDONG&&G.BYDONG.get("76"),pad76=window.SportsPads?.pads.find(p=>p.id==="bbE");
  const parcel=pad76?.P||G.D.a.find(a=>a.t==="pitch"&&pip(432,110,a.p))?.p;
  if(b76&&CL.edu&&parcel){
    const A=CL.edu.A,v0=A.p.length/3,deckY=pad76&&SportsPads.courts?pad76.level-(G.BASE||40):gh(442.85,92.15);
    junctionGarage(A,parcel,deckY,b76);
    CL.edu.members.push({b:b76,v0,v1:A.p.length/3,extra:true});
    API.park=parcel;st["76-1"]={x:432.5,z:109.8};
  }
  yield;
  // 인공암벽: 체육관 옆 빈 땅, 노란 판 두 장 꺾인 면 + 회색 지붕(사진 109)
  const b71=G.BYDONG&&G.BYDONG.get("71");
  if(b71&&CL.gym){const A=CL.gym.A;const P=clean(b71.p);const e=edgeAt(P,longest(P));const sp=findSpot(b71.c[0],b71.c[1],7,4,55,110,e.ry);
    if(sp){const ux=Math.cos(e.ry),uz=Math.sin(e.ry),y=sp.gmn-0.1,H=11;const Q=(lx,lz)=>[sp.x+ux*lx-uz*lz,sp.z+uz*lx+ux*lz];const v0=A.p.length/3;
      box(A,Q(0,0.6),y,6.6,H,2.6,e.ry,K.T_GREY,0.8);
      // 앞 노란 면: 가운데가 앞으로 꺾인 세 장
      const n0=[-Math.sin(e.ry)*-1,Math.cos(e.ry)*-1];const fz=-0.7;const pts=[[-3.3,fz],[-1.1,fz-0.9],[1.2,fz-0.5],[3.3,fz]];
      for(let i=0;i<3;i++){const a=Q(...pts[i]),c2=Q(...pts[i+1]);let n=edgeN(a,c2,false);if(n[0]*n0[0]+n[1]*n0[1]<0)n=[-n[0],-n[1]];wallQ(A,a,c2,n,y,y,y+H-0.3,K.YELLOW,i/3,(i+1)/3,0,shadeK(n));
        // 옆 막음
      }
      // 지붕 처마(꺾인 회색 판)
      box(A,Q(0,0.0),y+H-0.3,7.6,0.35,4.4,e.ry,K.T_GREY,1);box(A,Q(0,-0.6),y+H-0.5,7.8,0.2,3.6,e.ry,K.T_WHITE,1);
      CL.gym.members.push({b:b71,v0,v1:A.p.length/3,extra:true});st.wall={x:+sp.x.toFixed(1),z:+sp.z.toFixed(1)};
      const pw=[Q(-3.6,-1.8),Q(3.6,-1.8),Q(3.6,2.1),Q(-3.6,2.1)];
      if(!G.buildingAt._zartsW){const orig=G.buildingAt;const f=function(x,z,pad){const r=orig.apply(this,arguments);if(r)return r;if(Math.abs(x-sp.x)>8||Math.abs(z-sp.z)>8)return null;return pip(x,z,pw)?b71:null;};f._zartsW=1;G.buildingAt=f;}}
    else st.wall={err:"자리 없음"};}
  yield;
  /* 묶음마다 메시 하나 */
  const meshes={};let tris=0;
  for(const k in CL){const A=CL[k].A;if(!A.p.length)continue;
    const g=FacadeOpening.geometry([[A,0]],true);g.clearGroups();
    const m=new T.Mesh(g,MAT);m.name="zone-arts-"+k;m.castShadow=true;m.receiveShadow=true;m.userData.__pfDone=1;G.scene.add(m);
    const members=CL[k].members.filter(member=>!member.extra).map(member=>member.b);
    windows.bind(m,members,G.scene);
    for(const b of members){b.mesh.material=HIDE;b.mesh.castShadow=false;b.mesh.receiveShadow=false;}
    meshes[k]={m,members:CL[k].members,hidden:new Map()};tris+=A.indices.length/3;yield;}
  /* 부서짐: 그 동 정점 접기 / 되살리기, 밤 창 */
  const tick=()=>{try{windows.update(G,MOBILE);for(const k in meshes){const M=meshes[k];let dirty=false;const pa=M.m.geometry.attributes.position;
      for(const q of M.members){const gone=q.b.collapsed||q.b.mesh.visible===false;const was=M.hidden.has(q);if(gone===was)continue;
        if(gone){M.hidden.set(q,pa.array.slice(q.v0*3,q.v1*3));
          for(let i=q.v0;i<q.v1;i++){pa.array[i*3]=q.b.c[0];pa.array[i*3+1]=-500;pa.array[i*3+2]=q.b.c[1];}}
        else{pa.array.set(M.hidden.get(q),q.v0*3);M.hidden.delete(q);}dirty=true;}
      if(dirty)pa.needsUpdate=true;}
    const e=G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;MAT.emissiveIntensity=e*1.1;MAT.envMapIntensity=0.25+0.65*clamp(1-e/0.8,0,1);
    const re=window.Render&&Render.envMap;if(re&&MAT.envMap!==re){MAT.envMap=re;MAT.needsUpdate=true;}}catch(err){if(!API._terr){API._terr=String(err);console.warn("[ZONE-ARTS] tick",err);}}};
  setInterval(tick,300);tick();
  API.windows=windows.stats;API.meshes=meshes;API.stats={bld:st,draws:Object.keys(meshes).length,tris:Math.round(tris),tex:S,members:targets.length};
  API.ready=true;console.log("[ZONE-ARTS]",JSON.stringify({draws:API.stats.draws,tris:API.stats.tris,n:targets.length}));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera&&g.buildingAt){G=g;
    const go=()=>window.FacadeInstances.buildZone("ZONE-ARTS",build(),API);
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
