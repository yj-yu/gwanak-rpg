/* 남은 일반 상자 건물 전용 모델 (bld-plus.js), 2026-11-30 건물 개선 3차
   사용자: "건물들도 개선해". 특이하고 많이 가는 건물부터 전용 모양, 평범한 건물은 외벽 색, 창 리듬, 층수, 지붕을 사진에 맞춘다. 뜨는 건물 없게.
   다른 전용 모듈이 맡은 건물은 제외하고 캠퍼스 안팎의 일반 건물을 맡는다.
   - 관악사 대학원 생활관 902~906: 황토색 벽돌, 청록 유리 네모 창, 흰 발코니 판과 쇠 난간 줄(902, 903, 906 앞면 가운데),
     끝 벽 한 칸 발코니 기둥(904, 905), 흰 입구 상자와 동 번호(나무위키 시설 목록 사진 174~178, 참고만)
   - 글로벌 생활관 915~917: 회갈색 판 10층 탑, 청록 창 격자, 가운데 들인 발코니 띠(유리 난간), 꼭대기 흰 틀(사진 179~181)
   - 가족생활관 931~935: 적갈색 벽돌 5층, 흰 틀 발코니 창, 계단실 둥근 창, 붉은 기와 박공지붕과 흰 처마널(사진 191~195)
   - 201 농생대 환경관: 밝은 회색 네모 판, 청록 틀 넓은 창, 한 층 높은 계단탑과 '201', 입구 캐노피(사진 057)
   - 149 종합운동장 본부석: 운동장 쪽으로 계단식 관람석, 뒤 2개 층 방, 기둥 위 내민 지붕(공개 사진 못 찾음, 모양 추정)
   - 한국경제혁신센터: 밝은 석재와 유리 띠 4층(공개 사진 못 찾음, 추정)
   - 캠퍼스 안 이름 없는 작은 동, 캠퍼스 밖 신림동 건물(다세대, 상가, 아파트, 교회): 층수별 유형으로 외벽, 창, 1층 가게, 녹색 방수 옥상, 물탱크, 아파트 옥상 틀
   방식: 창무늬 아틀라스와 야간 재질 두 종류를 사용한다. 250m 셀마다 외장을 묶고, 개별 건물은 셀의 원래 위치 버퍼를 공유해 클릭 판정을 한다.
     발코니·난간·옥상 설비는 카메라가 접근한 셀부터 생성해 같은 메시의 인덱스 뒤에 붙인다(데스크톱 700m, 작은 화면 450m).
   바닥: 외곽선 둘레 2m 간격 Roads.groundHeight(안팎 0.4m) 최저값 + 0.1m, 벽은 그 지점 지면 0.6m 아래까지(뜨는 틈 없음). 입구 계단은 낮은 쪽.
   밤 창: 발광 마스크 uv1 + NightLights.patch(cells [64,1]). gfx-plus.js 와 겹치지 않게 발광은 이 재질 emissiveMap 만 씀.
   충돌, 길찾기(b.p), 문(b.door), 카드, 실내, 이름표 그대로. ?bplus=0 끄기, ?bplus=dorm,global,family,201,149,kberi,small,town 처럼 묶음만.
   API: window.BldPlus = { ready, off, owns(b), stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);const q=QS.get("bplus");
const ONLY=q&&q!=="0"&&q!=="1"?new Set(q.split(",")):null;
const API=window.BldPlus={ready:false,off:q==="0",stats:{},owns:()=>false};
if(API.off)return;
function groupOf(b){if(!b)return null;const d=b.dong;
  if(d){if(/^90[2-6]$/.test(d))return "dorm";if(/^91[5-7]$/.test(d))return "global";if(/^93[1-5]$/.test(d))return "family";if(d==="201"||d==="149")return d;return null;}
  if(b.name==="한국경제혁신센터")return "kberi";
  if(b.inCampus===false)return "town";
  if(b.inCampus)return "small";return null;}
// buildings.js 건너뛰기 줄은 다른 전용 모듈 줄들 뒤에 있어서, 여기까지 온 건물은 다른 모듈 몫이 아니다
API.owns=b=>{const g=groupOf(b);if(!g||(ONLY&&!ONLY.has(g)))return false;
  try{if(window.Pavilion&&!Pavilion.off&&Pavilion.owns&&Pavilion.owns(b))return false;}catch(e){}b._bplus=g;return true;};
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=18;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hashS=s=>{let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};

/* ───────── 아틀라스 칸 (한 칸 = 3.6m 한 칸 x 한 층) ───────── */
const NC=8,NT=64,BAYM=3.6;
const TL={BUFW:0,BUF:1,DOOR:2,TAUW:3,TAU:4,TAUB:5,RBW:6,RB:7,RRND:8,GPW:9,GP:10,GLS:11,WHITE:12,ROOF:13,ROOFG:14,TILE:15,DARK:16,STONE:17,SEAT:18,STANDW:19,
  APTW:20,APTB:21,APT:22,VRW:23,VR:24,VBW:25,VB:26,SHOP0:27,SHOP1:28,SHOP2:29,STUW:30,STU:31,BRW:32,BR:33,KBW:34,KBX:35,GLC:36,TILEG:37,BUFB:38,TAUT:39,TANK:44};
const SIGNT=[40,41,42,43];const SIGNS=["902","903","904","905","906","915","916","917","931","932","933","934","935","201"];
const FULL=[[0.05,0.05,3.55,3.55]];
const WINR={[TL.BUFW]:[[0.95,1.05,2.65,2.55]],[TL.DOOR]:[[0.3,0.15,3.3,2.85]],[TL.TAUW]:[[0.95,1.0,2.65,2.7]],[TL.TAUB]:[[0.25,0.2,3.35,3.0]],
  [TL.RBW]:[[0.35,0.55,3.25,2.9]],[TL.GPW]:[[0.4,1.0,3.2,2.5]],[TL.GLS]:FULL,[TL.APTW]:[[0.6,1.1,3.0,2.6]],[TL.APTB]:[[0.15,0.3,3.45,2.95]],
  [TL.VRW]:[[0.9,1.1,2.7,2.6]],[TL.VBW]:[[0.9,1.1,2.7,2.6]],[TL.SHOP0]:[[0.1,0.1,3.5,2.6]],[TL.SHOP1]:[[0.1,0.1,3.5,2.6]],[TL.SHOP2]:[[0.1,0.1,3.5,2.6]],
  [TL.STUW]:[[1.0,1.1,2.6,2.5]],[TL.BRW]:[[0.8,1.05,2.8,2.6]],[TL.KBW]:[[0.4,0.8,3.2,3.2]],[TL.GLC]:FULL,[TL.STANDW]:[[1.2,0.0,2.4,2.4]],[TL.BUFB]:[[0.95,1.05,2.65,2.55]],[TL.TAUT]:[[0.95,1.0,2.65,2.7]]};
function tileUV(t,fu,fv){const col=t%NC,row=(t/NC)|0;return [(col+0.008+clamp(fu,0,1)*0.984)/NC,1-(row+1)/NC+(0.008+clamp(fv,0,1)*0.984)/NC];}
function signUV(name,fu,fv){const i=Math.max(0,SIGNS.indexOf(name)),t=SIGNT[i>>2],sc=i&3;return tileUV(t,((sc&1)+fu)/2,((sc>>1)+fv)/2);}

/* ───────── 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function texOf(c,srgb,rep){const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
function* atlas(S){
  const dense=window.WallWear?.sharp()||1;
  const [c,g]=cv(S*dense,S*dense),RS=S/4,[cr,gr]=cv(RS,RS);g.scale(dense,dense);gr.fillStyle="rgb(0,236,0)";gr.fillRect(0,0,RS,RS);
  const TW=S/NC,mx=TW/BAYM;
  let X0=0,Y0=0;// 현재 칸의 왼쪽 위(px)
  const PX=x=>X0+x*mx,PY=y=>Y0+TW-y*mx;// 미터 → 칸 안 px(y 는 아래에서 위로)
  const rect=(x0,y0,x1,y1,col)=>{g.fillStyle=col;g.fillRect(PX(x0),PY(y1),(x1-x0)*mx,(y1-y0)*mx);};
  const rm=(x0,y0,x1,y1,rough,metal)=>{const k=RS/S;gr.fillStyle=`rgb(0,${rough},${metal})`;gr.fillRect(PX(x0)*k,PY(y1)*k,(x1-x0)*mx*k+0.5,(y1-y0)*mx*k+0.5);};
  const grain=(n,a)=>{
    g.save();
    for(let i=0;i<n;i++){
      g.fillStyle=rnd()<.5?"#282828":"#f5f5f5";g.globalAlpha=a*(.4+rnd());
      g.fillRect(X0+rnd()*TW,Y0+rnd()*TW,1+rnd()*1.6,1+rnd()*1.6);
    }
    g.restore();
  };
  const painters=[];
  const at=(tile,paint)=>painters.push([tile,paint]);
  // 벽돌: 줄눈 색, 벽돌 색 목록(rgb), 높이 범위
  const bricks=(y0,y1,mort,cols,cw,ch)=>{rect(0,y0,BAYM,y1,mort);cw=cw||0.23;ch=ch||0.075;
    for(let r=0,y=y0;y<y1;r++,y+=ch){for(let x=-(r%2)*cw/2;x<BAYM;x+=cw){const k=0.88+rnd()*0.24,cc=cols[(rnd()*cols.length)|0];
        g.fillStyle=`rgb(${cc[0]*k|0},${cc[1]*k|0},${cc[2]*k|0})`;const xa=Math.max(x,0),xb=Math.min(x+cw-0.012,BAYM),yb=Math.min(y+ch-0.012,y1);if(xb>xa&&yb>y)g.fillRect(PX(xa),PY(yb),(xb-xa)*mx,(yb-y)*mx);}}};
  // 창: 들인 그늘, 유리 그라데이션, 블라인드, 창살
  const win=(x0,y0,x1,y1,o)=>{o=o||{};const fr=o.frame||"#d8d8d2",depth=o.depth==null?0.1:o.depth;
    rect(x0-0.05,y0-0.08,x1+0.05,y0,o.sill||"#d9d6cf");
    rect(x0,y0,x1,y1,"#3a3a38");
    const gx0=x0+depth,gy1=y1-depth*1.3;const gd=g.createLinearGradient(0,PY(gy1),0,PY(y0));
    gd.addColorStop(0,o.g0||"#8fa3ad");gd.addColorStop(0.5,o.g1||"#4c5f69");gd.addColorStop(1,o.g2||"#26323a");g.fillStyle=gd;g.fillRect(PX(gx0),PY(gy1),(x1-gx0)*mx,(gy1-y0)*mx);
    if(o.blind!==false&&rnd()<0.6){g.fillStyle=`rgba(${228+rnd()*20|0},${222+rnd()*20|0},${206+rnd()*20|0},0.78)`;g.fillRect(PX(gx0),PY(gy1),(x1-gx0)*mx,(gy1-y0)*mx*(0.15+rnd()*0.4));}
    g.fillStyle="rgba(255,255,255,0.14)";g.fillRect(PX(gx0+(x1-gx0)*0.1),PY(gy1),(x1-gx0)*mx*0.14,(gy1-y0)*mx*0.6);
    rm(gx0,y0,x1,gy1,34,120);
    const nm=o.mull==null?Math.max(1,Math.round((x1-x0)/1.0)):o.mull;g.fillStyle=fr;
    for(let k=0;k<=nm;k++){const x=x0+(x1-x0)*k/nm;g.fillRect(PX(x)-1.2,PY(y1),2.4,(y1-y0)*mx);}
    g.fillRect(PX(x0),PY(y1),(x1-x0)*mx,2.2);g.fillRect(PX(x0),PY(y0)-2.2,(x1-x0)*mx,2.2);
    if(o.transom)g.fillRect(PX(x0),PY(y0+(y1-y0)*o.transom)-1,(x1-x0)*mx,2);
    g.fillStyle="rgba(0,0,0,0.42)";g.fillRect(PX(x0),PY(y1),(x1-x0)*mx,depth*1.3*mx);g.fillRect(PX(x0),PY(y1),depth*mx,(y1-y0)*mx);};
  const curtain=(y0,y1,gc,mc,pitch,tr)=>{const gd=g.createLinearGradient(PX(0),PY(y1),PX(BAYM),PY(y0));gd.addColorStop(0,gc[0]);gd.addColorStop(0.55,gc[1]);gd.addColorStop(1,gc[2]);
    g.fillStyle=gd;g.fillRect(PX(0),PY(y1),TW,(y1-y0)*mx);for(let k=0;k<3;k++){g.fillStyle="rgba(235,245,250,0.12)";g.fillRect(PX(rnd()*BAYM),PY(y1),4+rnd()*8,(y1-y0)*mx);}
    for(let k=0;k<5;k++){g.fillStyle=`rgba(${220+rnd()*30|0},${215+rnd()*30|0},${190+rnd()*40|0},${0.06+rnd()*0.1})`;g.fillRect(PX(rnd()*BAYM),PY(y0+0.4+rnd()*(y1-y0-0.8)),6+rnd()*14,4+rnd()*10);}
    rm(0,y0,BAYM,y1,26,120);g.fillStyle=mc;
    for(let x=0;x<=BAYM+0.01;x+=pitch)g.fillRect(PX(x)-1.5,PY(y1),3,(y1-y0)*mx);for(const t of tr)g.fillRect(PX(0),PY(t)-1.5,TW,3);};
  const plain=(col,n,a)=>{rect(0,0,BAYM,BAYM,col);grain(n||600,a||0.05);};
  const slab=(y0,y1,col)=>{rect(0,y0,BAYM,y1,col);g.fillStyle="rgba(0,0,0,0.22)";g.fillRect(PX(0),PY(y0),TW,2);};
  const BUFC=[[214,178,132],[204,168,122],[222,188,142],[196,160,116],[218,182,136]];
  const TAUC=[[142,116,100],[132,106,92],[150,124,108],[124,100,88]];
  const RBC=[[128,58,44],[116,52,40],[140,66,50],[108,48,38],[134,62,46]];
  const VRC=[[172,82,60],[160,72,52],[184,92,68],[150,66,50]];
  const VBC=[[204,170,128],[192,156,116],[214,182,140],[184,150,110]];
  const BRC=[[112,76,58],[100,66,50],[124,86,64],[94,62,48]];
  const TEAL={frame:"#e9e9e4",g0:"#b5dcdc",g1:"#64a6aa",g2:"#2c5f64"};
  // 대학원 생활관: 황토 벽돌 + 청록 네모 창(흰 틀)
  at(TL.BUFW,()=>{bricks(0,BAYM,"#d6c6a8",BUFC);grain(240,0.04);win(0.95,1.05,2.65,2.55,Object.assign({mull:2,transom:0.68,sill:"#ece8de"},TEAL));});
  at(TL.BUF,()=>{bricks(0,BAYM,"#d6c6a8",BUFC);grain(240,0.04);});
  // 창 옆 갈색 실외기 가림판(905 사진)
  at(TL.BUFB,()=>{bricks(0,BAYM,"#d6c6a8",BUFC);win(0.95,1.05,2.65,2.55,Object.assign({mull:2,transom:0.68,sill:"#ece8de"},TEAL));rect(2.75,1.05,3.45,2.55,"#7a3f2e");g.fillStyle="rgba(0,0,0,0.25)";for(let y=1.15;y<2.5;y+=0.12)g.fillRect(PX(2.75),PY(y),0.7*mx,1);});
  // 발코니 안쪽 미닫이 유리문(흰 틀)
  at(TL.DOOR,()=>{plain("#ebe8e1",300,0.04);win(0.3,0.15,3.3,2.85,Object.assign({mull:4,transom:0.8,depth:0.05},TEAL));});
  // 글로벌 생활관: 회갈색 판 + 청록 창
  const tau=()=>{for(let r=0;r<6;r++)for(let k=0;k<3;k++){const c=TAUC[(rnd()*TAUC.length)|0],v=0.94+rnd()*0.1;rect(k*1.2,r*0.6,k*1.2+1.2,r*0.6+0.6,`rgb(${c[0]*v|0},${c[1]*v|0},${c[2]*v|0})`);}
    g.fillStyle="rgba(60,44,36,0.35)";for(let r=0;r<=6;r++)g.fillRect(PX(0),PY(r*0.6),TW,1);for(let k=0;k<=3;k++)g.fillRect(PX(k*1.2),PY(BAYM),1,TW);grain(300,0.05);rm(0,0,BAYM,BAYM,190,0);};
  at(TL.TAUW,()=>{tau();win(0.95,1.0,2.65,2.7,{frame:"#3f4a4c",mull:1,g0:"#a9d6d8",g1:"#4f9aa0",g2:"#25555a",sill:"#6f5a4c"});});
  at(TL.TAU,tau);
  at(TL.TAUT,()=>{tau();rect(0.85,0.9,2.75,2.8,"#e8e6e0");win(0.95,1.0,2.65,2.7,{frame:"#3f4a4c",mull:1,g0:"#a9d6d8",g1:"#4f9aa0",g2:"#25555a",sill:"#e8e6e0"});});
  // 들인 발코니: 그늘진 안쪽 유리문 + 유리 난간 + 흰 슬래브
  at(TL.TAUB,()=>{rect(0,0,BAYM,BAYM,"#3d3b39");win(0.25,0.2,3.35,3.0,{frame:"#2e3436",mull:3,depth:0.02,g0:"#7fa2a6",g1:"#3c5c60",g2:"#1f3033"});
    g.fillStyle="rgba(190,226,228,0.38)";g.fillRect(PX(0),PY(1.1),TW,0.95*mx);g.fillStyle="#d8d8d4";g.fillRect(PX(0),PY(1.12),TW,2);rect(0,0,BAYM,0.2,"#e8e6e0");rect(0,3.3,BAYM,BAYM,"#e8e6e0");rm(0,0.2,BAYM,3.3,60,90);});
  // 가족생활관: 적갈색 벽돌 + 흰 틀 발코니 창(아래 난간)
  at(TL.RBW,()=>{bricks(0,BAYM,"#9c8a7e",RBC);grain(200,0.05);rect(0.25,0.4,3.35,0.55,"#f2f1ec");win(0.35,0.55,3.25,2.9,{frame:"#f4f4f0",mull:3,transom:0.72,g0:"#b9d3d6",g1:"#6c9298",g2:"#33494d"});
    g.fillStyle="rgba(240,240,236,0.9)";g.fillRect(PX(0.35),PY(1.45),2.9*mx,2);for(let x=0.45;x<3.25;x+=0.18)g.fillRect(PX(x),PY(1.45),1,0.9*mx);});
  at(TL.RB,()=>{bricks(0,BAYM,"#9c8a7e",RBC);grain(200,0.05);});
  at(TL.RRND,()=>{bricks(0,BAYM,"#9c8a7e",RBC);const cx=PX(1.8),cy=PY(1.9),r=0.62*mx;g.fillStyle="#f2f1ec";g.beginPath();g.arc(cx,cy,r+0.12*mx,0,7);g.fill();
    const gd=g.createLinearGradient(0,cy-r,0,cy+r);gd.addColorStop(0,"#a9c6ca");gd.addColorStop(1,"#2f4549");g.fillStyle=gd;g.beginPath();g.arc(cx,cy,r,0,7);g.fill();g.fillStyle="#f2f1ec";g.fillRect(cx-1,cy-r,2,2*r);g.fillRect(cx-r,cy-1,2*r,2);});
  // 201 환경관: 밝은 회색 네모 판(1.2m) + 청록 틀 넓은 창
  const gp=()=>{for(let r=0;r<3;r++)for(let k=0;k<3;k++){const v=0.95+rnd()*0.06;rect(k*1.2,r*1.2,k*1.2+1.2,r*1.2+1.2,`rgb(${214*v|0},${214*v|0},${210*v|0})`);}
    g.fillStyle="rgba(90,92,94,0.45)";for(let r=0;r<=3;r++)g.fillRect(PX(0),PY(r*1.2),TW,1.2);for(let k=0;k<=3;k++)g.fillRect(PX(k*1.2),PY(BAYM),1.2,TW);grain(250,0.04);rm(0,0,BAYM,BAYM,175,20);};
  at(TL.GPW,()=>{gp();win(0.4,1.0,3.2,2.5,{frame:"#2b6a70",mull:2,depth:0.08,g0:"#b7dbdc",g1:"#5e9da2",g2:"#2b575c",sill:"#c9c9c5"});});
  at(TL.GP,gp);
  at(TL.GLS,()=>{curtain(0,BAYM,["#b9cdd1","#6d8b92","#38505a"],"#4a5258",1.2,[0.08,2.7,3.55]);});
  at(TL.GLC,()=>{curtain(0,BAYM,["#c4dcdf","#78a6ac","#3d6a70"],"#e6eaea",1.2,[0.05,1.0,3.55]);});
  at(TL.WHITE,()=>{plain("#ebe9e4",600,0.05);rm(0,0,BAYM,BAYM,215,0);});
  at(TL.ROOF,()=>{plain("#9a9b97",900,0.06);rm(0,0,BAYM,BAYM,240,0);});
  // 신림동 옥상 녹색 우레탄 방수
  at(TL.ROOFG,()=>{plain("#5d8a67",700,0.06);for(let i=0;i<10;i++){g.fillStyle="rgba(40,60,44,0.12)";g.fillRect(PX(rnd()*BAYM),PY(rnd()*BAYM),10+rnd()*30,6+rnd()*20);}rm(0,0,BAYM,BAYM,140,0);});
  // 기와(붉은 갈색, 짙은 회색): 가로 줄 기와
  const tiles=(base)=>{rect(0,0,BAYM,BAYM,base);for(let r=0;r<12;r++){const y=r*0.3;g.fillStyle="rgba(0,0,0,0.3)";g.fillRect(PX(0),PY(y+0.3),TW,2);
      for(let x=(r%2)*0.15;x<BAYM;x+=0.3){g.fillStyle=`rgba(255,255,255,${0.04+rnd()*0.07})`;g.fillRect(PX(x),PY(y+0.28),0.13*mx,0.2*mx);g.fillStyle="rgba(0,0,0,0.18)";g.fillRect(PX(x+0.28),PY(y+0.3),1,0.3*mx);}}rm(0,0,BAYM,BAYM,170,0);};
  at(TL.TILE,()=>tiles("#8c4634"));at(TL.TILEG,()=>tiles("#4e555c"));
  at(TL.DARK,()=>{plain("#4a4d50",300,0.05);rm(0,0,BAYM,BAYM,90,180);});
  at(TL.STONE,()=>{for(let r=0;r<6;r++)for(let k=0;k<3;k++){const v=0.88+rnd()*0.14;rect(k*1.2+(r%2)*0.6-0.6,r*0.6,k*1.2+(r%2)*0.6+0.6,r*0.6+0.6,`rgb(${150*v|0},${148*v|0},${144*v|0})`);}
    g.fillStyle="rgba(50,50,50,0.4)";for(let r=0;r<=6;r++)g.fillRect(PX(0),PY(r*0.6),TW,1.2);grain(700,0.07);rm(0,0,BAYM,BAYM,180,0);});
  // 관람석 단: 회색 콘크리트 + 파란, 남색 의자 줄
  at(TL.SEAT,()=>{plain("#a6a6a2",500,0.06);for(let x=0.1;x<BAYM;x+=0.5){const c=rnd()<0.85?"#2f5fa8":"#c9a227";rect(x,1.2,x+0.42,2.4,c);g.fillStyle="rgba(0,0,0,0.3)";g.fillRect(PX(x),PY(1.25),0.42*mx,2);}rm(0,0,BAYM,BAYM,200,0);});
  // 본부석 뒤 벽: 베이지 콘크리트 + 짙은 문, 환기창
  at(TL.STANDW,()=>{plain("#d2c8b4",500,0.05);rect(1.2,0,2.4,2.4,"#3e4246");rect(1.15,2.4,2.45,2.55,"#bdb3a0");g.fillStyle="rgba(0,0,0,0.25)";for(let y=2.9;y<3.3;y+=0.1)g.fillRect(PX(0.5),PY(y),2.6*mx,1);rm(0,0,BAYM,BAYM,220,0);});
  // 아파트: 크림 벽 + 창 / 발코니 띠(흰 슬래브, 유리 난간, 미닫이창)
  at(TL.APTW,()=>{plain("#e8e2d4",400,0.04);win(0.6,1.1,3.0,2.6,{frame:"#d0d2d0",mull:2,g0:"#9fb4bc",g1:"#566b74",g2:"#2c3a40"});rm(0,0,BAYM,BAYM,210,0);});
  at(TL.APTB,()=>{rect(0,0,BAYM,BAYM,"#e4ded0");win(0.15,0.3,3.45,2.95,{frame:"#d8dad8",mull:4,transom:0.8,depth:0.03,g0:"#a8bcc2",g1:"#5c727a",g2:"#2e3d44"});
    g.fillStyle="rgba(210,228,232,0.5)";g.fillRect(PX(0),PY(1.25),TW,0.95*mx);g.fillStyle="#f4f2ec";g.fillRect(PX(0),PY(1.27),TW,2);rect(0,0,BAYM,0.3,"#f2efe8");rect(0,3.25,BAYM,BAYM,"#f2efe8");rm(0,0,BAYM,BAYM,200,0);});
  at(TL.APT,()=>{plain("#e8e2d4",400,0.04);rm(0,0,BAYM,BAYM,210,0);});
  // 다세대: 붉은 벽돌, 베이지 벽돌, 갈색 벽돌, 회색 미장 + 창(방범 창살 일부)
  const vwin=(cols)=>{win(0.9,1.1,2.7,2.6,{frame:"#e6e6e2",mull:2,g0:"#a6b8c0",g1:"#5a6e78",g2:"#2c3a42"});if(rnd()<0.5){g.fillStyle="rgba(70,72,74,0.8)";for(let x=1.0;x<2.7;x+=0.15)g.fillRect(PX(x),PY(2.6),1,1.5*mx);}};
  at(TL.VRW,()=>{bricks(0,BAYM,"#b9a898",VRC);vwin();});at(TL.VR,()=>{bricks(0,BAYM,"#b9a898",VRC);});
  at(TL.VBW,()=>{bricks(0,BAYM,"#d9ccb8",VBC);vwin();});at(TL.VB,()=>{bricks(0,BAYM,"#d9ccb8",VBC);});
  at(TL.BRW,()=>{bricks(0,BAYM,"#8a7a6c",BRC);win(0.8,1.05,2.8,2.6,{frame:"#d8d8d2",mull:2,g0:"#a2b2b8",g1:"#566870",g2:"#2a363c"});});at(TL.BR,()=>{bricks(0,BAYM,"#8a7a6c",BRC);});
  const stu=()=>{plain("#c9c6bf",800,0.06);for(let i=0;i<8;i++){g.fillStyle="rgba(80,74,64,0.1)";g.fillRect(PX(rnd()*BAYM),PY(BAYM),2+rnd()*3,TW*rnd());}rm(0,0,BAYM,BAYM,225,0);};
  at(TL.STUW,()=>{stu();vwin();});at(TL.STU,stu);
  // 1층 가게: 유리, 위 색 간판띠(글자 없음), 차양
  const shop=(c1,c2)=>{rect(0,0,BAYM,BAYM,"#5a5c5e");curtainBand2(0.1,2.6);rect(0,2.65,BAYM,3.45,c1);g.fillStyle="rgba(255,255,255,0.75)";g.fillRect(PX(0.5),PY(3.2),2.6*mx,0.3*mx);
    for(let x=0;x<BAYM;x+=0.4){g.fillStyle=(x/0.4|0)%2?c2:"#f2f0ea";g.fillRect(PX(x),PY(2.65),0.4*mx,0.12*mx);}rm(0,2.65,BAYM,3.45,150,0);};
  function curtainBand2(y0,y1){const gd=g.createLinearGradient(0,PY(y1),0,PY(y0));gd.addColorStop(0,"#c6d2d4");gd.addColorStop(0.5,"#7d9196");gd.addColorStop(1,"#495a60");g.fillStyle=gd;g.fillRect(PX(0.1),PY(y1),(BAYM-0.2)*mx,(y1-y0)*mx);
    for(let k=0;k<6;k++){g.fillStyle=`rgba(${200+rnd()*55|0},${180+rnd()*60|0},${120+rnd()*80|0},0.25)`;g.fillRect(PX(0.2+rnd()*3),PY(0.3+rnd()*1.6),6+rnd()*12,6+rnd()*14);}
    rm(0.1,y0,BAYM-0.1,y1,28,120);g.fillStyle="#3c3e40";g.fillRect(PX(1.8)-1,PY(y1),3,(y1-y0)*mx);}
  at(TL.SHOP0,()=>shop("#c23b32","#c23b32"));at(TL.SHOP1,()=>shop("#2d5aa0","#2d5aa0"));at(TL.SHOP2,()=>shop("#2f8a4e","#e0a020"));
  // 한국경제혁신센터(추정): 밝은 석재 + 넓은 유리 / 석재만
  const kb=()=>{for(let r=0;r<4;r++)for(let k=0;k<2;k++){const v=0.95+rnd()*0.05;rect(k*1.8,r*0.9,k*1.8+1.8,r*0.9+0.9,`rgb(${222*v|0},${218*v|0},${208*v|0})`);}g.fillStyle="rgba(90,90,90,0.3)";for(let r=0;r<=4;r++)g.fillRect(PX(0),PY(r*0.9),TW,1);g.fillRect(PX(1.8),PY(BAYM),1,TW);grain(250,0.04);rm(0,0,BAYM,BAYM,195,0);};
  at(TL.KBW,()=>{kb();win(0.4,0.8,3.2,3.2,{frame:"#4c5258",mull:3,depth:0.14,blind:false,g0:"#9fb6c0",g1:"#4f6a76",g2:"#253640"});});at(TL.KBX,kb);
  // 물탱크(파란 FRP 판)
  at(TL.TANK,()=>{rect(0,0,BAYM,BAYM,"#4f86b8");g.fillStyle="rgba(0,0,0,0.25)";for(let k=0;k<=3;k++){g.fillRect(PX(k*1.2),PY(BAYM),2,TW);g.fillRect(PX(0),PY(k*1.2),TW,2);}rm(0,0,BAYM,BAYM,120,0);});
  // 동 번호 사인: 칸마다 2 x 2(흰 판 짙은 글자)
  for(let t=0;t<SIGNT.length;t++)at(SIGNT[t],()=>{for(let s=0;s<4;s++){const i=t*4+s;if(i>=SIGNS.length)continue;const cx=(s&1)*1.8,cy=(s>>1)*1.8;rect(cx,cy,cx+1.8,cy+1.8,"#f3f2ee");
      g.fillStyle="#30343a";g.textAlign="center";g.textBaseline="middle";g.font=`700 ${0.72*mx|0}px Arial,sans-serif`;g.fillText(SIGNS[i],PX(cx+0.9),PY(cy+0.88));}rm(0,0,BAYM,BAYM,160,0);});
  for(const [tile,paint] of painters){
    yield;
    X0=(tile%NC)*TW;Y0=Math.floor(tile/NC)*TW;sd=1000+tile*37;
    g.save();g.beginPath();g.rect(X0,Y0,TW,TW);g.clip();paint();g.restore();
  }
  return {map:texOf(c,true),rm:texOf(cr,false)};}
// 칸마다 외벽 재질 종류(wall-wear.js)
function wearClasses(){
  const K=WallWear.K,cls=[],put=(kind,ids)=>{for(const id of ids)cls[id]=kind;};
  put(K.BRICK,[TL.BUFW,TL.BUF,TL.BUFB,TL.RBW,TL.RB,TL.RRND,TL.VRW,TL.VR,TL.VBW,TL.VB,TL.BRW,TL.BR]);
  put(K.STONE,[TL.TAUW,TL.TAU,TL.TAUT,TL.GPW,TL.GP,TL.STONE,TL.KBW,TL.KBX]);put(K.CONC,[TL.STANDW]);put(K.METAL,[TL.DARK]);
  put(WallWear.part(K.PAINT),[TL.WHITE]);put(K.PAINT,[TL.DOOR,TL.TAUB,TL.APTW,TL.APTB,TL.APT,TL.STUW,TL.STU]);return cls;}
function nightMask(){const CW=24,[c,g]=cv(CW*NT,CW);g.fillStyle="#000";g.fillRect(0,0,CW*NT,CW);const k=CW/BAYM;
  for(const t in WINR){for(const r of WINR[t]){g.fillStyle="#fff";g.fillRect(+t*CW+r[0]*k+0.5,CW-r[3]*k+0.5,(r[2]-r[0])*k-1,(r[3]-r[1])*k-1);}}
  const tx=texOf(c,true,true);tx.channel=1;tx.anisotropy=1;return tx;}

/* ───────── 지오메트리 누적기(위치, 법선, uv, uv1, 색) ───────── */
function Acc(){const a=BuildingGeometry.acc(true);a.u1=[];return a;}
let NID=0;
const tri=BuildingGeometry.tri;
function quad(A,a,b,c,d){
  if(A.ops){A.ops.push(target=>BuildingGeometry.quad(target,a,b,c,d));return;}
  BuildingGeometry.quad(A,a,b,c,d);
}
function toGeo(groups){
  const geo=FacadeOpening.geometry(groups.map(a=>[a,0]),true);
  geo.clearGroups();return geo;
}
function pip(x,z,P){let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const xi=P[i][0],zi=P[i][1],xj=P[j][0],zj=P[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function area(P){let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;}
function normRaw(a,c){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return [(c[1]-a[1])/L,-(c[0]-a[0])/L];}
function outN(a,c,P){const n=normRaw(a,c);const m=[(a[0]+c[0])/2+n[0]*0.15,(a[1]+c[1])/2+n[1]*0.15];return pip(m[0],m[1],P)?[-n[0],-n[1]]:n;}
function offsetPoly(P,d){const n=P.length,out=[];for(let i=0;i<n;i++){const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n];const n1=outN(a,b,P),n2=outN(b,c,P);
    let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz);if(ml<1e-3){mx=n1[0];mz=n1[1];}else{mx/=ml;mz/=ml;}const k=clamp(1/Math.max(0.35,mx*n1[0]+mz*n1[1]),1,2.5);out.push([b[0]+mx*d*k,b[1]+mz*d*k]);}return out;}
// 거의 일직선인 꼭짓점과 아주 짧은 변을 정리(외곽선의 작은 꺾임 때문에 칸이 잘게 쪼개지지 않게)
function clean(P0,tol){let P=P0.map(p=>[p[0],p[1]]);tol=tol||0.04;
  for(let it=0;it<3;it++){const Q=[];for(let i=0;i<P.length;i++){const a=P[(i-1+P.length)%P.length],b=P[i],c=P[(i+1)%P.length];
      const L1=Math.hypot(b[0]-a[0],b[1]-a[1]),L2=Math.hypot(c[0]-b[0],c[1]-b[1]);if(L2<0.6)continue;
      const cr=Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))/((L1*L2)||1);if(cr<tol&&L1>0.01)continue;Q.push(b);}if(Q.length>=3)P=Q;}
  return P;}

/* ───────── 짓기 도구 ───────── */
let G=null,gh=null;
const SH=(n)=>0.84+0.16*Math.abs(n[0])+(n[1]<0?0.02:0);// 면 방향 밝기(구운 그늘)
// 칸 하나: 벽 사각형 pa→pc, 높이 y0~y1, 아틀라스 칸 t, 밤 id
function cell(A,pa,pc,n,yb0,yb1,y0,FH,t,nid,f,tint,shade){const fv=y=>(y-y0)/FH;
  const V=(p,y,fu)=>{const uv=tileUV(t,fu,fv(y));const k=shade*clamp(0.74+0.26*(y-yb0+0.4)/2.5,0.74,1);
    return [p[0],y,p[1],n[0],0,n[1],uv[0],uv[1],tint[0]*k,tint[1]*k,tint[2]*k,(nid*NT+t+clamp(fu,0.01,0.99))/NT,f+clamp(fv(y),0.002,0.998)];};
  quad(A,V(pa,yb0,0),V(pc,yb0,1),V(pc,yb1,1),V(pa,yb1,0));}
/* 벽: 다각형 P 의 변마다 칸 × 층. o = {Y0, FH, f0(e), f1, tile(c), skip(e,md), tint, bay}
   tile 이 받는 c = {f, k, nb, e:{L,n,i,a,c}, md, s(긴 축 좌표), side(긴 축 수직 좌표 부호)} */
function walls(A,P,o,M){let n=0;const FH=o.FH||FHM,bay=o.bay||BAYM,tint=o.tint||[1,1,1];
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.3)continue;const nn=outN(a,c,P);
    const nb=Math.max(1,Math.round(L/bay));const e={a,c,L,n:nn,i};const f0=o.f0?o.f0(e):o.fmin;
    for(let k=0;k<nb;k++){const pa=[a[0]+(c[0]-a[0])*k/nb,a[1]+(c[1]-a[1])*k/nb],pc=[a[0]+(c[0]-a[0])*(k+1)/nb,a[1]+(c[1]-a[1])*(k+1)/nb];
      const md=[(pa[0]+pc[0])/2,(pa[1]+pc[1])/2];if(o.skip&&o.skip(e,md))continue;
      const ga=gh(pa[0]+nn[0]*0.7,pa[1]+nn[1]*0.7),gc=gh(pc[0]+nn[0]*0.7,pc[1]+nn[1]*0.7),gmin=Math.min(ga,gc);
      const s=M?(md[0]-M.c[0])*M.ax[0]+(md[1]-M.c[1])*M.ax[1]:0,side=M?Math.sign((md[0]-M.c[0])*M.ay[0]+(md[1]-M.c[1])*M.ay[1]):0;
      const nid=(o.seed*131+i*17+k)%1800;
      for(let f=f0;f<o.f1;f++){const y0=o.Y0+f*FH,y1=y0+FH;const yb=Math.max(y0,gmin-0.6);if(yb>=y1-0.02)continue;
        const t=o.tile({f,k,nb,e,md,s,side,nn});if(t<0)continue;
        cell(A,pa,pc,nn,yb,y1,y0,FH,t,nid,f,tint,SH(nn)*(f<=0?0.93:1));n++;}}}
  return n;}
// 상자(마감 칸 t 하나로 덮음): 아래 중심 q, 바닥 y0, 크기 w(긴 축) × h × d, 회전 ry(라디안, x 축 기준)
function box(A,q,y0,w,h,d,ry,t,tint,lit,id=lit?(NID++%1800):1799){
  if(A.ops){A.ops.push(target=>box(target,q,y0,w,h,d,ry,t,tint,lit,id));return;}
  const cs=Math.cos(ry),sn=Math.sin(ry);tint=tint||[1,1,1];
  const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]],d,h],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]],d,h],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]],w,h],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]],w,h],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]],w,d],[[0,-1,0],[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]],w,d]];
  const UVQ=[[0,0],[1,0],[1,1],[0,1]];const nid=id;
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];const k=n[1]>0?1:n[1]<0?0.62:SH([nw[0],nw[2]]);
    const L=vs.map((v,i)=>{const p=P(v[0],v[1],v[2]);const uv=tileUV(t,UVQ[i][0],UVQ[i][1]);
      return [p[0],p[1],p[2],nw[0],nw[1],nw[2],uv[0],uv[1],tint[0]*k,tint[1]*k,tint[2]*k,(nid*NT+t+0.5)/NT,0.5];});quad(A,L[0],L[1],L[2],L[3]);}}
// 두 점 사이 막대(가로 보, 난간): a, b(월드 xz), 높이 y, 단면 w × h
function bar(A,a,b,y,w,h,t,tint){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.05)return;box(A,[(a[0]+b[0])/2,(a[1]+b[1])/2],y,L,h,w,Math.atan2(b[1]-a[1],b[0]-a[0]),t,tint);}
// 처마, 파라펫 고리: 다각형 바깥으로 d 내민 띠(y0~y1), 윗면, 밑면, 안쪽 면(옥상 yr 까지)
function ring(A,P,d,y0,y1,yr,t,tint,inset){const Q=offsetPoly(P,d),I=offsetPoly(P,-(inset||0.3));tint=tint||[1,1,1];
  const V=(p,y,n,fu,fv,k)=>{const uv=tileUV(t,fu,fv);return [p[0],y,p[1],n[0],n[1],n[2],uv[0],uv[1],tint[0]*k,tint[1]*k,tint[2]*k,(1799*NT+t+0.5)/NT,0.5];};
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const no=outN(P[i],P[j],P);const N=[no[0],0,no[1]],NI=[-no[0],0,-no[1]],UP=[0,1,0],DN=[0,-1,0];const sh=SH(no);
    quad(A,V(Q[i],y0,N,0,0,sh),V(Q[j],y0,N,1,0,sh),V(Q[j],y1,N,1,1,sh),V(Q[i],y1,N,0,1,sh));
    quad(A,V(I[i],y1,UP,0,0,1),V(I[j],y1,UP,1,0,1),V(Q[j],y1,UP,1,1,1),V(Q[i],y1,UP,0,1,1));
    if(d>0.02)quad(A,V(P[i],y0,DN,0,0,0.6),V(Q[i],y0,DN,0,1,0.6),V(Q[j],y0,DN,1,1,0.6),V(P[j],y0,DN,1,0,0.6));
    if(yr<y1-0.02)quad(A,V(I[i],yr,NI,0,0,0.8),V(I[j],yr,NI,1,0,0.8),V(I[j],y1,NI,1,1,0.8),V(I[i],y1,NI,0,1,0.8));}}
function roof(A,P,y,t,tint){const ix=T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[]);tint=tint||[0.95,0.95,0.95];
  for(const [i,j,l] of ix){const V=v=>{const uv=tileUV(t,0.5+0.45*Math.sin(v[0]*0.37),0.5+0.45*Math.sin(v[1]*0.41));return [v[0],y,v[1],0,1,0,uv[0],uv[1],tint[0],tint[1],tint[2],(1799*NT+t+0.5)/NT,0.5];};tri(A,V(P[i]),V(P[j]),V(P[l]));}}
// 동 번호 사인: 벽 위 점 c, 바깥 법선 n, 아래 y, 크기 w × h
function sign(A,name,c,n,y,w){const r=[n[1],-n[0]];// 밖에서 볼 때 오른쪽
  const off=0.06;const V=(dx,dy,fu,fv)=>{const uv=signUV(name,fu,fv);return [c[0]+r[0]*dx+n[0]*off,y+dy,c[1]+r[1]*dx+n[1]*off,n[0],0,n[1],uv[0],uv[1],1,1,1,(1799*NT+TL.WHITE+0.5)/NT,0.5];};
  quad(A,V(-w/2,0,0,0),V(w/2,0,1,0),V(w/2,w,1,1),V(-w/2,w,0,1));}
// 긴 축 틀: 가장 긴 변 방향 ax, 수직 ay, 중심 c, 길이 범위
function frame(P){let best=null;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(!best||L>best.L)best={L,a,c};}
  const ax=[(best.c[0]-best.a[0])/best.L,(best.c[1]-best.a[1])/best.L];let cx=0,cz=0;for(const p of P){cx+=p[0];cz+=p[1];}cx/=P.length;cz/=P.length;
  const ay=[-ax[1],ax[0]];let s0=1e9,s1=-1e9,t0=1e9,t1=-1e9;for(const p of P){const s=(p[0]-cx)*ax[0]+(p[1]-cz)*ax[1],t=(p[0]-cx)*ay[0]+(p[1]-cz)*ay[1];s0=Math.min(s0,s);s1=Math.max(s1,s);t0=Math.min(t0,t);t1=Math.max(t1,t);}
  const sc=(s0+s1)/2,tc=(t0+t1)/2;const c=[cx+ax[0]*sc+ay[0]*tc,cz+ax[1]*sc+ay[1]*tc];
  return {ax,ay,c,len:s1-s0,wid:t1-t0,ry:Math.atan2(ax[1],ax[0]),at:(s,t)=>[c[0]+ax[0]*s+ay[0]*t,c[1]+ax[1]*s+ay[1]*t]};}
// 기준(지면 낮은 쪽 면) 찾기: 긴 축 양쪽 중 지면이 낮은 쪽 부호
function lowSide(M){const g1=gh(...M.at(0,M.wid/2+4)),g2=gh(...M.at(0,-M.wid/2-4));return g1<=g2?1:-1;}
function groundRange(P){let mn=1e9,mx=-1e9;for(const p of P){for(const d of [0,1.5]){const n=[0,0];const h=gh(p[0]+n[0]*d,p[1]+n[1]*d);mn=Math.min(mn,h);mx=Math.max(mx,h);}}
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const m=[(a[0]+c[0])/2,(a[1]+c[1])/2];const h=gh(m[0],m[1]);mn=Math.min(mn,h);mx=Math.max(mx,h);}return [mn,mx];}
const fminOf=(Y,gmin,FH)=>-Math.max(0,Math.ceil((Y-(gmin-0.6))/FH-0.02));
// 옥상 난간(흰 기둥 + 위 손잡이): 다각형 바깥으로 d 띠 위
function rail(A,P,d,y,h,step,t,tint){const Q=offsetPoly(P,d);for(let i=0;i<Q.length;i++){const a=Q[i],c=Q[(i+1)%Q.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);
    bar(A,a,c,y+h-0.1,0.12,0.1,t,tint);bar(A,a,c,y+h*0.45,0.05,0.05,t,tint);const n=Math.max(1,Math.round(L/step));
    for(let k=0;k<n;k++){const u=k/n;box(A,[a[0]+(c[0]-a[0])*u,a[1]+(c[1]-a[1])*u],y,0.1,h,0.1,Math.atan2(c[1]-a[1],c[0]-a[0]),t,tint);}}}
// 돌출 덩어리(계단탑, 끝 날개): 긴 축 좌표 s 중심, 폭 w, 외벽에서 out 만큼 나옴(side = +1/-1 면), 깊이 inD 만큼 안으로 겹침
function blockPoly(M,s,w,side,out,inD){const t0=side*(M.wid/2-inD),t1=side*(M.wid/2+out);return [M.at(s-w/2,t0),M.at(s+w/2,t0),M.at(s+w/2,t1),M.at(s-w/2,t1)];}

function capParapet(A,P,YT,h,wallT,tint,copeT,green=false){ring(A,P,0.04,YT,YT+h,YT+0.15,wallT,tint,0.28);ring(A,P,0.12,YT+h,YT+h+0.14,YT+h,copeT==null?TL.WHITE:copeT,W1,0.3);roof(A,offsetPoly(P,green?-.22:-.20),YT+(green?.17:.15),green?TL.ROOFG:TL.ROOF);}
function capEave(A,P,YT,d,th){ring(A,P,d,YT,YT+th,YT+0.25,TL.WHITE,W1,0.3);roof(A,offsetPoly(P,-0.2),YT+0.25,TL.ROOF);}
let ROOFD="";// 지금 짓는 동: kit-roof.js 가 맡은 동은 옥탑과 실외기를 그리지 않는다
function penthouse(A,M,s,t,y,w,h,d,tt){if(window.RoofKit?.own(ROOFD))return;box(A,M.at(s,t),y,w,h,d,M.ry,tt==null?TL.WHITE:tt);box(A,M.at(s,t),y+h,w+0.3,0.2,d+0.3,M.ry,TL.WHITE);}
function acUnits(A,M,s0,s1,t,y,n){if(window.RoofKit?.own(ROOFD))return;for(let k=0;k<n;k++){const s=s0+(s1-s0)*(k+0.5)/n;box(A,M.at(s,t),y,1.0,0.9,0.8,M.ry,TL.DARK,[1.5,1.5,1.5]);}}
function downspouts(A,M,P,side,list,Y0,YT){for(const s of list){const q=M.at(s,side*(M.wid/2+0.12));const g0=gh(q[0],q[1]);box(A,q,g0-0.2,0.14,YT-g0+0.2,0.14,M.ry,TL.DARK,[1.3,1.3,1.3]);}}
function canopy(A,M,s,side,y,w,d,cols){const q=M.at(s,side*(M.wid/2+d/2));box(A,q,y,w,0.35,d,M.ry,TL.WHITE);
  if(cols){for(const ds of [-w/2+0.3,w/2-0.3]){const p=M.at(s+ds,side*(M.wid/2+d-0.3));const g0=gh(p[0],p[1]);box(A,p,g0-0.2,0.28,y-g0+0.2,0.28,M.ry,TL.WHITE);}}}
function steps(A,M,s,side,w,yTop,n){const p0=M.at(s,side*(M.wid/2));const g0=gh(...M.at(s,side*(M.wid/2+n*0.35+0.6)));const dh=(yTop-g0)/n;if(dh<=0.02)return;
  for(let k=0;k<n;k++){const q=M.at(s,side*(M.wid/2+0.3+(n-k-0.5)*0.35));box(A,q,g0-0.3,w,dh*(k+1)+0.3,0.36,M.ry,TL.STONE,[1.15,1.15,1.15]);}}
// 흰 콘크리트 기둥 줄(필로티 앞)
function columns(A,M,s0,s1,step,side,y0,y1,size){for(let s=s0;s<=s1+0.01;s+=step){const q=M.at(s,side*(M.wid/2+size/2+0.35));box(A,q,Math.min(y0,gh(q[0],q[1]))-0.3,size,y1-Math.min(y0,gh(q[0],q[1]))+0.3,size,M.ry,TL.WHITE);}}

/* ───────── 이 파일 도구 ───────── */
// 바닥 규칙: 외곽선 둘레 2m 간격, 안팎 0.4m 지면 최저(공통 규칙)
function groundRange2(P){let mn=1e9,mx=-1e9;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.05)continue;const ux=dz/L,uz=-dx/L;
    for(let t=0;t<=L+0.01;t+=Math.min(2,L)){const x=a[0]+dx*Math.min(t,L)/L,z=a[1]+dz*Math.min(t,L)/L;for(const s of [0.4,-0.4]){const h=gh(x+ux*s,z+uz*s);mn=Math.min(mn,h);mx=Math.max(mx,h);}}}return [mn,mx];}
function slab2(A,P,o){const [gmin,gmax]=groundRange2(P);const FH=o.FH;const Y=(o.uphillFloor?gmax:gmin)+0.1;const fmin=fminOf(Y,gmin,FH);
  const nW=walls(A,P,{Y0:Y,FH,fmin,f0:o.f0,f1:o.nf,tile:o.tile,tint:o.tint,seed:o.seed||1,bay:o.bay},o.M);return {Y,YT:Y+o.nf*FH,gmin,gmax,fmin,nW,FH};}
// 면 틀: 변 하나(a→c) 따라 s(m), 바깥 o(m)
function edgeF(a,c,P){const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const d=[(c[0]-a[0])/L,(c[1]-a[1])/L];const n=outN(a,c,P);
  return {a,c,L,d,n,ry:Math.atan2(d[1],d[0]),at:(s,o)=>[a[0]+d[0]*s+n[0]*o,a[1]+d[1]*s+n[1]*o],
    has:(md,nn)=>nn[0]*n[0]+nn[1]*n[1]>0.95&&Math.abs((md[0]-a[0])*n[0]+(md[1]-a[1])*n[1])<0.4,sOf:md=>(md[0]-a[0])*d[0]+(md[1]-a[1])*d[1]};}
// dir 방향(바깥 법선)과 가장 맞는 긴 변
function faceEdge(P,dir,minL){let best=null,bs=-1e9;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<(minL||4))continue;const n=outN(a,c,P);
    const sc=(n[0]*dir[0]+n[1]*dir[1])*2+L/40;if(sc>bs){bs=sc;best=edgeF(a,c,P);}}return best;}
// 발코니 줄: 변 E 의 s0 중심, 폭 w, 내밂 dp, 층 f=1..nf-1 (흰 슬래브 + 쇠 난간)
function balconies(D,E,s0,w,dp,Y,FH,f0,f1,railT){for(let f=f0;f<f1;f++){const y=Y+f*FH;const q=E.at(s0,dp/2);box(D,q,y-0.12,w,0.22,dp,E.ry,TL.WHITE);
    const fa=E.at(s0-w/2+0.05,dp-0.05),fc=E.at(s0+w/2-0.05,dp-0.05);bar(D,fa,fc,y+1.02,0.07,0.06,railT,[1.2,1.2,1.2]);bar(D,fa,fc,y+0.18,0.05,0.05,railT,[1.2,1.2,1.2]);
    const n=Math.max(2,Math.round(w/0.5));for(let k=0;k<=n;k++){box(D,E.at(s0-w/2+0.05+(w-0.1)*k/n,dp-0.05),y+0.1,0.035,0.95,0.035,E.ry,railT,[1.2,1.2,1.2]);}
    for(const sg of [-1,1]){bar(D,E.at(s0+sg*(w/2-0.05),0.05),E.at(s0+sg*(w/2-0.05),dp-0.05),y+1.02,0.06,0.06,railT,[1.2,1.2,1.2]);}}}
function entrance(D,E,s,Y,w,dp,name,signW){const q=E.at(s,dp/2);box(D,q,Y+2.75,w,0.55,dp,E.ry,TL.WHITE);
  for(const sg of [-1,1]){const p=E.at(s+sg*(w/2-0.2),dp-0.25);const g0=gh(p[0],p[1]);box(D,p,Math.min(g0,Y)-0.3,0.16,Y+2.75-Math.min(g0,Y)+0.3,0.16,E.ry,TL.DARK,[1.3,1.3,1.3]);}
  if(name)sign(D,name,E.at(s,dp+0.02),E.n,Y+2.78,signW||0.5);
  // 계단: 문 앞 지면이 바닥보다 낮으면 단을 쌓는다(앞 바닥 지면부터)
  const g1=gh(...E.at(s,dp+1.5));const dh=Y-g1;if(dh>0.12){const n=Math.min(12,Math.ceil(dh/0.16));const st=dh/n;for(let k=0;k<n;k++){box(D,E.at(s,0.3+(n-k-0.5)*0.32+0.2),g1-0.3,w-0.4,st*(k+1)+0.3,0.34,E.ry,TL.STONE,[1.1,1.1,1.1]);}}
  else box(D,E.at(s,dp/2+0.4),Math.min(g1,Y)-0.3,w,0.3+Math.max(0,Y-Math.min(g1,Y))+0.02,dp+0.8,E.ry,TL.STONE,[1.1,1.1,1.1]);}
// 축 정렬 직사각형(틀 좌표 s0..s1, t0..t1) 다각형
function rectST(M,s0,s1,t0,t1){return [M.at(s0,t0),M.at(s1,t0),M.at(s1,t1),M.at(s0,t1)];}
// 박공지붕: 긴 축 용마루(t=0), 지붕 = YT + pitch * (H - |t|). 지붕 면은 1.8m 칸으로 잘라 기와 칸이 늘어나지 않게.
function clipHP(poly,f){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];const fa=f(a),fb=f(b);if(fa>=0)out.push(a);if((fa>=0)!==(fb>=0)){const u=fa/(fa-fb);out.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);}}return out;}
function gable(A,D,P,M,YT,pitch,over,roofT,wallT,fasciaT){const Q=offsetPoly(P,over);const ST=p=>[(p[0]-M.c[0])*M.ax[0]+(p[1]-M.c[1])*M.ax[1],(p[0]-M.c[0])*M.ay[0]+(p[1]-M.c[1])*M.ay[1]];
  const q=Q.map(ST);let H=0,s0=1e9,s1=-1e9;for(const p of q){H=Math.max(H,Math.abs(p[1]));s0=Math.min(s0,p[0]);s1=Math.max(s1,p[0]);}
  const fy=t=>YT+pitch*(H-Math.abs(t));const CS=1.8;
  for(const sg of [1,-1]){const nrm=[-sg*pitch*M.ay[0],1,-sg*pitch*M.ay[1]];const nl=Math.hypot(...nrm);const N=nrm.map(v=>v/nl);
    for(let t0=0;t0<H;t0+=CS)for(let s=Math.floor(s0/CS)*CS;s<s1;s+=CS){let pc=q;
      const ta=Math.min(sg*t0,sg*(t0+CS)),tb=Math.max(sg*t0,sg*(t0+CS));
      pc=clipHP(pc,p=>p[0]-s);if(pc.length<3)continue;pc=clipHP(pc,p=>s+CS-p[0]);if(pc.length<3)continue;pc=clipHP(pc,p=>p[1]-ta);if(pc.length<3)continue;pc=clipHP(pc,p=>tb-p[1]);if(pc.length<3)continue;
      const ix=T.ShapeUtils.triangulateShape(pc.map(v=>new T.Vector2(v[0],v[1])),[]);
      const V=p=>{const w=M.at(p[0],p[1]);const uv=tileUV(roofT,(p[0]-s)/CS*0.5,(Math.abs(p[1])-t0)/CS*0.5);const k=0.9+0.1*N[1];return [w[0],fy(p[1]),w[1],N[0],N[1],N[2],uv[0],uv[1],k,k,k,(1799*NT+roofT+0.5)/NT,0.5];};
      for(const [i,j,l] of ix){tri(A,V(pc[i]),V(pc[j]),V(pc[l]));
        // 밑면(처마 밑, 어둡게)
        const U=p=>{const v=V(p);v[1]-=0.12;v[3]=0;v[4]=-1;v[5]=0;v[8]=v[9]=v[10]=0.55;return v;};tri(A,U(pc[i]),U(pc[l]),U(pc[j]));}}}
  // 박공 벽: 원래 외곽선 변마다 YT → 지붕 밑(용마루 넘는 변은 둘로)
  const p=P.map(ST);for(let i=0;i<p.length;i++){let segs=[[p[i],p[(i+1)%p.length]]];const a=p[i],c=p[(i+1)%p.length];
    if((a[1]>0)!==(c[1]>0)&&Math.abs(a[1]-c[1])>1e-3){const u=a[1]/(a[1]-c[1]);const m=[a[0]+(c[0]-a[0])*u,0];segs=[[a,m],[m,c]];}
    const nO=outN(P[i],P[(i+1)%P.length],P);
    for(const [u,v] of segs){const ya=fy(u[1])-0.05,yc=fy(v[1])-0.05;if(ya-YT<0.05&&yc-YT<0.05)continue;const wa=M.at(u[0],u[1]),wc=M.at(v[0],v[1]);const L=Math.hypot(wc[0]-wa[0],wc[1]-wa[1]);if(L<0.05)continue;
      const span=Math.max(ya,yc)-YT;const nb=Math.max(1,Math.round(L/BAYM));
      for(let k=0;k<nb;k++){const f0=k/nb,f1=(k+1)/nb;const pa=[wa[0]+(wc[0]-wa[0])*f0,wa[1]+(wc[1]-wa[1])*f0],pb=[wa[0]+(wc[0]-wa[0])*f1,wa[1]+(wc[1]-wa[1])*f1];
        const y0=ya+(yc-ya)*f0,y1=ya+(yc-ya)*f1;const sh=SH(nO);
        const Vt=(pp,y,fu)=>{const uv=tileUV(wallT,fu,(y-YT)/Math.max(BAYM,span));return [pp[0],y,pp[1],nO[0],0,nO[1],uv[0],uv[1],sh,sh,sh,(1799*NT+wallT+0.5)/NT,0.5];};
        quad(A,Vt(pa,YT-0.02,0),Vt(pb,YT-0.02,1),Vt(pb,y1,1),Vt(pa,y0,0));}}}
  // 처마널(흰 띠): 내민 외곽선 변마다 지붕 끝 아래 0.3m
  for(let i=0;i<Q.length;i++){const a=Q[i],c=Q[(i+1)%Q.length];const ta=q[i][1],tc=q[(i+1)%Q.length][1];const nO=outN(a,c,Q);const ya=fy(ta),yc=fy(tc);
    const Vf=(pp,y,fu,fv)=>{const uv=tileUV(fasciaT,fu,fv);return [pp[0]+nO[0]*0.03,y,pp[1]+nO[1]*0.03,nO[0],0,nO[1],uv[0],uv[1],1,1,1,(1799*NT+fasciaT+0.5)/NT,0.5];};
    if((ta>0)!==(tc>0)&&Math.abs(ta-tc)>1e-3){const u=ta/(ta-tc);const m=[a[0]+(c[0]-a[0])*u,a[1]+(c[1]-a[1])*u],ym=fy(0);
      quad(D,Vf(a,ya-0.32,0,0),Vf(m,ym-0.32,0.5,0),Vf(m,ym+0.04,0.5,0.1),Vf(a,ya+0.04,0,0.1));quad(D,Vf(m,ym-0.32,0.5,0),Vf(c,yc-0.32,1,0),Vf(c,yc+0.04,1,0.1),Vf(m,ym+0.04,0.5,0.1));}
    else quad(D,Vf(a,ya-0.32,0,0),Vf(c,yc-0.32,1,0),Vf(c,yc+0.04,1,0.1),Vf(a,ya+0.04,0,0.1));}
  return YT+pitch*H;}
function tank(D,q,y,ry){box(D,q,y,1.7,1.5,1.4,ry,TL.TANK);box(D,q,y-0.15,1.9,0.15,1.6,ry,TL.DARK);}
const LSN=(M,ls)=>[M.ay[0]*ls,M.ay[1]*ls];
const dotN=(a,b)=>a[0]*b[0]+a[1]*b[1];

/* ───────── 동별 설계 ───────── */
const W1=[1,1,1];const SPEC={};
// 관악사 대학원 생활관 902~906(사진 174~178): 황토 벽돌 펀칭 창, 흰 발코니 줄, 흰 입구 상자와 번호
function specDorm(A,D,b,P){const d=b.dong;const M=frame(P);const ls=lowSide(M);const FH=2.9;const nf={"902":6,"903":8,"904":8,"905":8,"906":6}[d]||6;
  const E=faceEdge(P,LSN(M,ls),8);const wide=(d==="902"||d==="903"||d==="906");const bS=E.L*0.62,bW=Math.min(7.2,E.L*0.4);const eS=Math.max(2.5,bS-bW/2-2.6);
  const ends=(d==="904"||d==="905")?[faceEdge(P,M.ax,7),faceEdge(P,[-M.ax[0],-M.ax[1]],7)]:[];
  const r=slab2(A,P,{nf,FH,seed:+d,M,tile:c=>{if(c.f<0)return TL.STONE;
    if(wide&&E.has(c.md,c.nn)&&Math.abs(E.sOf(c.md)-bS)<bW/2)return c.f===0?TL.GLS:TL.DOOR;
    if(c.f===0&&E.has(c.md,c.nn)&&Math.abs(E.sOf(c.md)-eS)<2)return TL.GLS;
    for(const X of ends)if(X&&X.has(c.md,c.nn)&&Math.abs(X.sOf(c.md)-X.L/2)<1.8)return c.f===0?TL.BUF:TL.DOOR;
    if(c.e.L<3)return TL.BUF;return ((c.k*7+c.f*3+(+d))%11===4)?TL.BUFB:TL.BUFW;}});
  const YT=r.YT;capParapet(A,P,YT,0.9,TL.BUF,W1,TL.WHITE);
  if(wide)balconies(D,E,bS,bW,1.6,r.Y,FH,1,nf,TL.DARK);
  for(const X of ends)if(X)balconies(D,X,X.L/2,3.0,1.3,r.Y,FH,1,nf,TL.DARK);
  entrance(D,E,eS,r.Y,4.2,2.2,d,0.62);
  const top=ends[0]||E;sign(A,d,top.at(Math.min(2.4,top.L*0.2),0.03),top.n,YT-1.6,1.3);
  penthouse(A,M,-M.len*0.2,0,YT+0.15,5,2.8,4.5,TL.BUF);acUnits(D,M,M.len*0.05,M.len*0.35,M.wid*0.15,YT+0.15,4);
  return {top:YT+0.95+0.14,fl:nf,r,nl:"dorm"};}
["902","903","904","905","906"].forEach(d=>SPEC[d]=specDorm);
// 글로벌 생활관 915~917(사진 179~181): 회갈색 판 10층, 청록 창 격자, 가운데 들인 발코니 띠, 꼭대기 흰 틀
function specGlobal(A,D,b,P){const d=b.dong;const M=frame(P);const ls=lowSide(M);const FH=3.0,nf=10;const E=faceEdge(P,LSN(M,ls),8);
  const r=slab2(A,P,{nf,FH,seed:+d,M,tile:c=>{if(c.f<0)return TL.STONE;
    if(c.f===0)return dotN(c.nn,E.n)>0.5?TL.GLS:TL.TAU;
    if(c.e.L>18&&Math.abs((c.k+0.5)/c.nb-0.5)*c.e.L<2.0)return TL.TAUB;
    if(c.f===nf-1&&d!=="916")return TL.TAUT;return c.k%4===3?TL.TAU:TL.TAUW;}});
  const YT=r.YT;capParapet(A,P,YT,0.8,TL.TAU,W1,TL.WHITE);
  // 꼭대기 흰 틀(앞면): 가로 판 + 양 끝 세로 판
  const fw=Math.min(E.L-1,16);box(D,E.at(E.L/2,0.45),YT-0.2,fw,0.5,0.9,E.ry,TL.WHITE);for(const sg of [-1,1])box(D,E.at(E.L/2+sg*fw/2,0.45),YT-FH-0.2,0.5,FH+0.5,0.9,E.ry,TL.WHITE);
  // 옥상 기계실 + 짙은 가림 격자
  penthouse(A,M,M.len*0.12,0,YT+0.15,7,3.2,6,TL.TAU);if(!window.RoofKit?.own(d))for(let k=-3;k<=3;k++)box(D,M.at(-M.len*0.18+k*0.9,M.wid*0.2),YT+0.15,0.12,2.6,0.12,M.ry,TL.DARK,[1.3,1.3,1.3]);
  if(!window.RoofKit?.own(d))bar(D,M.at(-M.len*0.18-2.8,M.wid*0.2),M.at(-M.len*0.18+2.8,M.wid*0.2),YT+2.6,0.14,0.14,TL.DARK,[1.3,1.3,1.3]);
  entrance(D,E,E.L*0.3,r.Y,5,2.6,d,0.62);sign(A,d,E.at(E.L-2.2,0.03),E.n,YT-2.1,1.3);
  return {top:YT+3.35,fl:nf,r,nl:"dorm"};}
["915","916","917"].forEach(d=>SPEC[d]=specGlobal);
// 가족생활관 931~935(사진 191~195): 적갈색 벽돌 5층, 흰 틀 발코니 창, 계단실 둥근 창, 붉은 기와 박공지붕
function specFamily(A,D,b,P){const d=b.dong;const M=frame(P);const ls=lowSide(M);const FH=2.8,nf=5;const E=faceEdge(P,LSN(M,ls),8);
  const stairAt=c=>dotN(c.nn,E.n)>0.8&&c.nb>=4&&c.k%4===2;
  const r=slab2(A,P,{nf,FH,seed:+d,M,tile:c=>{if(c.f<0)return TL.STONE;if(stairAt(c))return c.f===0?TL.GLS:TL.RRND;
    if(c.e.L<M.wid*0.75+0.5&&Math.abs(dotN(c.nn,M.ax))>0.8)return TL.RB;return TL.RBW;}});
  const YT=r.YT;ring(A,P,0.06,YT-0.05,YT+0.25,YT,TL.WHITE,W1,0.2);
  const top=gable(A,D,P,M,YT+0.2,0.62,0.55,TL.TILE,TL.RB,TL.WHITE);
  // 계단실 입구 캐노피(앞면 계단 칸마다)
  const nb=Math.max(1,Math.round(E.L/BAYM));for(let k=2;k<nb;k+=4){const s=(k+0.5)*E.L/nb;box(D,E.at(s,0.8),r.Y+2.5,2.6,0.22,1.6,E.ry,TL.WHITE);box(D,E.at(s,0.6),Math.min(r.Y,gh(...E.at(s,1.2)))-0.3,2.4,Math.max(0.35,r.Y-gh(...E.at(s,1.2))+0.3),1.4,E.ry,TL.STONE);}
  const X=faceEdge(P,M.ax,6)||E;sign(A,d,X.at(X.L/2,0.03),X.n,YT-1.4,1.2);
  return {top,fl:nf,r,nl:"dorm"};}
["931","932","933","934","935"].forEach(d=>SPEC[d]=specFamily);
// 201 농생대 환경관(사진 057): 밝은 회색 네모 판, 넓은 청록 창, 한 층 높은 계단탑 '201', 입구 캐노피
SPEC["201"]=(A,D,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=4.0,nf=3;const E=faceEdge(P,LSN(M,ls),12);const tS=E.L*0.62,tW=7.2,eS=tS+tW/2+3;
  const r=slab2(A,P,{nf,FH,seed:201,M,tile:c=>{if(c.f<0)return TL.STONE;if(c.f===0&&E.has(c.md,c.nn)&&Math.abs(E.sOf(c.md)-eS)<2.2)return TL.GLS;return (c.k%2===0)?TL.GPW:TL.GP;}});
  const YT=r.YT;capParapet(A,P,YT,0.8,TL.GP,W1,TL.GP);
  const TP=[E.at(tS-tW/2,-4),E.at(tS+tW/2,-4),E.at(tS+tW/2,0.9),E.at(tS-tW/2,0.9)];
  walls(A,TP,{Y0:r.Y,FH,fmin:r.fmin,f1:nf+1,tile:c=>(dotN(c.nn,E.n)>0.9&&c.k===1&&c.f>=1&&c.f<nf)?TL.GPW:TL.GP,seed:2011},null);capParapet(A,TP,YT+FH,0.5,TL.GP,W1,TL.GP);
  sign(A,"201",E.at(tS,0.93),E.n,YT+FH-2.0,1.8);
  entrance(D,E,eS,r.Y,5,2.4,null);downspouts(D,M,P,ls,[-M.len*0.4,M.len*0.4],r.Y,YT);
  acUnits(D,M,-M.len*0.35,-M.len*0.05,-ls*M.wid*0.2,YT+0.15,4);
  return {top:YT+FH+0.95,fl:nf,r,nl:"lab"};};
// 149 종합운동장 본부석(사진 없음, 추정): 운동장 쪽 계단식 관람석(의자), 아래 1개 층, 뒤 2개 층 방과 유리 중계실, 내민 지붕과 기둥
SPEC["149"]=(A,D,b,P)=>{const M=frame(P);const F=[-82,-310];const sf=((F[0]-M.c[0])*M.ay[0]+(F[1]-M.c[1])*M.ay[1])>0?1:-1;const FH=3.4;
  const r=slab2(A,P,{nf:1,FH,seed:149,M,tile:c=>c.f<0?TL.STONE:(c.k%3===1?TL.GP:TL.STANDW)});const YP=r.YT;roof(A,offsetPoly(P,-0.05),YP,TL.ROOF);
  const L=M.len-1.2,front=sf*(M.wid/2-0.4);const nr=clamp(Math.floor((M.wid-5.5)/0.8),4,11),rise=0.42,tr=0.8;
  for(let i=0;i<nr;i++){const t=front-sf*(i+0.5)*tr;box(A,M.at(0,t),YP,L,rise*(i+1),tr,M.ry,TL.SEAT);}
  const tb=front-sf*nr*tr;const YS=YP+rise*nr;
  for(const sg of [-1,1])box(A,M.at(sg*(L/2+0.15),(front+tb)/2),YP,0.3,rise*nr+1.0,Math.abs(front-tb),M.ry,TL.WHITE);
  bar(D,M.at(-L/2,front+sf*0.1),M.at(L/2,front+sf*0.1),YP+1.0,0.06,0.06,TL.DARK,[1.3,1.3,1.3]);for(let s=-L/2;s<=L/2;s+=2.4)box(D,M.at(s,front+sf*0.1),YP,0.05,1.0,0.05,M.ry,TL.DARK);
  // 뒤 동: 관람석 위 2개 층(앞 유리 중계실)
  const back=-sf*(M.wid/2);const BP=rectST(M,-L/2,L/2,Math.min(tb,back),Math.max(tb,back));const yb0=YP;const nb=Math.max(2,Math.ceil((YS-YP)/3.4)+1);
  walls(A,BP,{Y0:yb0,FH:3.4,fmin:0,f1:nb,tile:c=>{const fr=c.nn[0]*M.ay[0]*sf+c.nn[1]*M.ay[1]*sf>0.8;if(fr)return (yb0+(c.f+1)*3.4>YS+0.5)?TL.GLS:TL.STANDW;return c.f%2?TL.GPW:TL.STANDW;},seed:1491},null);
  const YB=yb0+nb*3.4;roof(A,BP,YB,TL.ROOF);
  // 내민 지붕: 뒤 동 위에서 관람석 앞끝까지, 앞 기둥 4개
  const tR0=back,tR1=front+sf*1.2;const RP=rectST(M,-L/2-0.6,L/2+0.6,Math.min(tR0,tR1),Math.max(tR0,tR1));
  ring(A,RP,0,YB+1.6,YB+2.2,YB+1.6,TL.WHITE,W1,0.01);roof(A,RP,YB+2.2,TL.ROOF);const U=v=>{v[4]=-1;return v;};
  for(const s of [-L/2+1,-L/6,L/6,L/2-1]){const q=M.at(s,front+sf*0.6);const g0=Math.min(YP,gh(q[0],q[1]));box(A,q,g0,0.45,YB+1.6-g0,0.45,M.ry,TL.WHITE);}
  for(const s of [-L/2+1,-L/6,L/6,L/2-1])box(A,M.at(s,(tR0+tR1)/2),YB,0.35,1.6,Math.abs(tR1-tR0)-0.2,M.ry,TL.DARK,[1.2,1.2,1.2]);
  return {top:YB+2.2,fl:3,r,nl:"lab"};};
// 한국경제혁신센터(사진 없음, 추정): 밝은 석재 4층, 넓은 창, 1층 유리, 유리 계단탑
SPEC["@한국경제혁신센터"]=(A,D,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.9,nf=4;const E=faceEdge(P,LSN(M,ls),12);
  const r=slab2(A,P,{nf,FH,seed:777,M,tile:c=>{if(c.f<0)return TL.STONE;if(c.f===0&&dotN(c.nn,E.n)>0.7)return TL.GLC;if(c.e.L<20)return c.k%2?TL.KBW:TL.KBX;return c.k%3===1?TL.KBX:TL.KBW;}});
  const YT=r.YT;capParapet(A,P,YT,0.8,TL.KBX,W1,TL.KBX);
  const TP=[E.at(E.L*0.2-3,-3),E.at(E.L*0.2+3,-3),E.at(E.L*0.2+3,1.2),E.at(E.L*0.2-3,1.2)];walls(A,TP,{Y0:r.Y,FH,fmin:r.fmin,f1:nf+1,tile:()=>TL.GLC,seed:7771},null);capParapet(A,TP,YT+FH,0.4,TL.KBX,W1,TL.KBX);
  box(D,E.at(E.L*0.55,1.6),r.Y+3.6,12,0.4,3.2,E.ry,TL.KBX);entrance(D,E,E.L*0.55,r.Y,4,1.0,null);
  acUnits(D,M,0,M.len*0.35,0,YT+0.15,5);penthouse(A,M,-M.len*0.1,0,YT+0.15,6,3,5,TL.KBX);
  return {top:YT+FH+0.4,fl:nf,r,nl:"lab"};};
// 캠퍼스 안 이름 없는 작은 동: 회색 판 1~3층
function specSmall(A,D,b,P){const M=frame(P);const FH=3.5,nf=clamp(b.fl|0||1,1,3);const r=slab2(A,P,{nf,FH,seed:b.i,M,tile:c=>c.f<0?TL.STONE:(c.k%2?TL.GPW:TL.GP)});
  capParapet(A,P,r.YT,0.5,TL.GP,W1,TL.GP);return {top:r.YT+0.65,fl:nf,r,nl:"lab"};}
// 캠퍼스 밖 신림동: 아파트(9층 이상), 다세대, 상가(3~8층), 주택(1~2층), 교회
function specTown(A,D,b,P){const M=frame(P);const h=hashS(b.i+":"+(b.name||""));const fl=b.fl|0||2;const isCh=/교회/.test(b.name||"");
  const R=window.Roads&&Roads.isRoad&&!Roads.off?Roads:null;const roadF=(md,nn)=>R?(R.isRoad(md[0]+nn[0]*5,md[1]+nn[1]*5)||R.isRoad(md[0]+nn[0]*9,md[1]+nn[1]*9)):false;
  if(fl>=9&&!isCh){const FH=2.8,nf=Math.min(fl,25);const E=faceEdge(P,M.ay,10);const E2=faceEdge(P,[-M.ay[0],-M.ay[1]],10);const fr=(h<0.5?E:E2)||E;
    const r=slab2(A,P,{nf,FH,uphillFloor:true,seed:b.i,M,tile:c=>{if(c.f<0)return TL.STONE;if(fr&&dotN(c.nn,fr.n)>0.8)return c.f===0?TL.APTW:TL.APTB;if(c.e.L<M.wid+1&&Math.abs(dotN(c.nn,M.ax))>0.7)return c.k%3===1?TL.APTW:TL.APT;return TL.APTW;}});
    const YT=r.YT;const acc=[[0.55,0.7,0.95],[0.55,0.85,0.6],[0.85,0.6,0.45],[0.9,0.9,0.92]][(h*4)|0];
    ring(A,P,0.08,YT-1.0,YT+1.0,YT+0.15,TL.WHITE,acc,0.3);roof(A,offsetPoly(P,-0.25),YT+0.15,TL.ROOF);
    // 옥상 틀(크라운) + 승강기 기계실
    const cw=Math.min(M.len*0.5,14);box(A,M.at(-M.len*0.25,0),YT+1.0,cw,0.5,M.wid*0.6,M.ry,TL.WHITE,acc);for(const sg of [-1,1])for(const tt of [-1,1])box(D,M.at(-M.len*0.25+sg*cw*0.45,tt*M.wid*0.27),YT+0.15,0.4,0.9,0.4,M.ry,TL.WHITE);
    penthouse(A,M,M.len*0.25,0,YT+0.15,4,2.8,4,TL.APT);return {top:YT+1.5,fl:nf,r,nl:"dorm"};}
  const ws=isCh?[TL.VBW,TL.VB]:h<0.3?[TL.VRW,TL.VR]:h<0.55?[TL.VBW,TL.VB]:h<0.75?[TL.BRW,TL.BR]:[TL.STUW,TL.STU];
  const FH=2.9,nf=clamp(fl,1,8);const shops=(fl>=3||b.k==="lecture")&&!isCh&&h*7%1<0.7;const SH3=[TL.SHOP0,TL.SHOP1,TL.SHOP2];
  const r=slab2(A,P,{nf,FH,uphillFloor:true,seed:b.i,M,tile:c=>{if(c.f<0)return TL.STONE;if(c.f===0&&shops&&c.e.L>3&&roadF(c.md,c.nn))return SH3[(c.k+((h*97)|0))%3];if(c.e.L<2.5)return ws[1];return (c.k+c.f)%3===2?ws[1]:ws[0];}});
  const YT=r.YT;const ar=Math.abs(area(P));let top;
  const pitched=isCh||(nf<=2&&ar<260&&P.length<=6&&h*13%1<0.45);
  if(pitched){top=gable(A,D,P,M,YT,isCh?0.75:0.5,0.45,(h*31%1<0.5)?TL.TILEG:TL.TILE,ws[1],TL.WHITE);}
  else{capParapet(A,P,YT,0.8,ws[1],W1,TL.WHITE,true);top=YT+0.95;
    if(ar>60){tank(D,M.at(M.len*0.2,M.wid*0.15),YT+0.3,M.ry);if(nf>=3)box(A,M.at(-M.len*0.22,0),YT+0.15,2.6,2.5,Math.min(3,M.wid*0.5),M.ry,ws[1]);}}
  if(isCh){// 종탑과 십자가
    const q=M.at(M.len/2-1.6,0);box(A,q,YT,2.2,6,2.2,M.ry,ws[1]);box(A,q,YT+6,2.5,0.3,2.5,M.ry,TL.WHITE);box(A,q,YT+6.3,0.22,3.2,0.22,M.ry,TL.WHITE,[1.2,0.55,0.5]);box(A,M.at(M.len/2-1.6,0),YT+8.3,0.22,0.22,1.5,M.ry,TL.WHITE,[1.2,0.55,0.5]);top=Math.max(top,YT+9.5);}
  return {top,fl:nf,r,nl:"dorm"};}

/* ───────── b.mesh 바꿔 끼우기 ───────── */
function useMesh(b,geo,mat){if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=mat;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.bplus=1;m.updateMatrixWorld(true);return m;}
function nightK(){return G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;}

function* build(){
  gh=(window.Roads&&Roads.groundHeight&&!Roads.off)?Roads.groundHeight:G.hAt;
  const S=MOBILE?512:1024;const at=yield* atlas(S);yield;const mask=nightMask();
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const mk=(kind,seed)=>{const m=new T.MeshStandardMaterial({color:"#ffffff",map:at.map,roughness:1,metalness:1,roughnessMap:at.rm,metalnessMap:at.rm,vertexColors:true,emissive:0xffe2b8,emissiveMap:mask,emissiveIntensity:0,envMapIntensity:0.8});
    if(env())m.envMap=env();if(window.NightLights&&!NightLights.off){try{NightLights.patch(m,{kind,cells:[NT,1],base:1,seed});}catch(e){}}
    window.WallWear?.patch(m,{name:"bplus-"+kind,cells:[NC,NC],size:[BAYM,BAYM],inset:[.008,.008],cls:wearClasses()});return m;};
  const MATS={dorm:mk("dorm",31),lab:mk("lab",37)};
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em)for(const k in MATS){MATS[k].envMap=em;MATS[k].needsUpdate=true;}});
  const near=MOBILE?450:700,merge=QS.get("bpmerge")!=="0",cellSize=250;
  const planned=new Map(),cells=[],updates=[],groups={},errors=[];
  const hide=new T.MeshBasicMaterial({visible:false});
  API.cells=cells;
  let bodyTris=0,detailTris=0,n=0;
  for(const b of G.B){
    if(!b._bplus||!b.mesh||!b.p||b.p.length<3)continue;
    const family=b._bplus;
    const fn=family==="town"?specTown:family==="small"?specSmall:SPEC[b.dong]||SPEC["@"+b.name];
    if(!fn)continue;
    const kind=["town","global","family","dorm"].includes(family)?"dorm":"lab";
    const key=merge?[kind,Math.floor(b.c[0]/cellSize),Math.floor(b.c[1]/cellSize)].join("|"):b;
    if(!planned.has(key))planned.set(key,{kind,members:[],x0:Infinity,z0:Infinity,x1:-Infinity,z1:-Infinity});
    const cell=planned.get(key);cell.members.push({b,fn});
    cell.x0=Math.min(cell.x0,b.bb[0]);cell.z0=Math.min(cell.z0,b.bb[1]);
    cell.x1=Math.max(cell.x1,b.bb[2]);cell.z1=Math.max(cell.z1,b.bb[3]);
  }
  function distance(cell){
    const {x,z}=G.camera.position;
    return Math.hypot(Math.max(cell.x0-x,x-cell.x1,0),Math.max(cell.z0-z,z-cell.z1,0));
  }
  function syncDamage(cell){
    const pa=cell.m.geometry.attributes.position;
    for(const member of cell.mem){
      const gone=!!(member.b.collapsed||!member.b.mesh.visible);
      if(gone===cell.hidden.has(member))continue;
      function updateRange(start,end,original,offset){
        if(end<=start)return;
        if(gone)for(let i=start;i<end;i++)pa.setXYZ(i,member.b.c[0],-500,member.b.c[1]);
        else pa.array.set(original.subarray((start-offset)*3,(end-offset)*3),start*3);
        pa.addUpdateRange(start*3,(end-start)*3);pa.needsUpdate=true;
      }
      updateRange(member.a0,member.a1,cell.orig,0);
      if(cell.detailOrig)updateRange(member.d0,member.d1,cell.detailOrig,cell.bodyVertices);
      if(gone)cell.hidden.add(member);else cell.hidden.delete(member);
    }
  }
  function tickCells(){for(const update of updates)update();for(const cell of cells)syncDamage(cell);}
  setInterval(tickCells,300);
  for(const cell of [...planned.values()].sort((a,b)=>distance(a)-distance(b))){
    let vertices=0;
    const records=[];
    for(const {b,fn} of cell.members){
      try{
        const P=clean(b.p);if(P.length<3)continue;
        const A=Acc(),D={ops:[]};
        NID=(hashS(b.i)*1000)|0;sd=1+((b.i*7919)%2147483646);
        ROOFD=b.dong||"";const result=fn(A,D,b,P),a0=vertices;
        vertices+=A.p.length/3;
        records.push({b,A,ops:D.ops,a0,a1:vertices,d0:0,d1:0});
        bodyTris+=A.indices.length/3;b.fl=result.fl;b.ground=result.r.gmin;b.top=result.top;
        b.H=b.top-b.ground;b.h=b.top-result.r.Y;if(b.labelS)b.labelS.position.y=b.top+5;
        const group=b._bplus;n++;groups[group]=(groups[group]||0)+1;
        if(group!=="town"&&group!=="small")API.stats[b.dong||b.name]={Y:+result.r.Y.toFixed(1),fl:result.fl,top:+result.top.toFixed(1),tris:A.indices.length/3};
      }catch(error){console.warn("[BPLUS]",b.dong||b.name||b.i,error);errors.push((b.dong||b.name||b.i)+":"+error.message);}
      yield;
    }
    if(!records.length)continue;
    const geo=toGeo(records.map(r=>r.A)),material=MATS[cell.kind],nA=geo.index.count;
    yield* FacadeInstances.prepareSurface(geo,material);
    let owner;
    if(merge){
      const mesh=new T.Mesh(geo,material);
      mesh.name="bplus-cell";mesh.castShadow=true;mesh.receiveShadow=true;
      mesh.userData.bplus=1;mesh.userData.__pfDone=1;mesh.matrixAutoUpdate=false;mesh.updateMatrixWorld(true);
      const orig=geo.attributes.position.array.slice();
      Object.assign(cell,{m:mesh,geo,nA,mem:records,orig,bodyVertices:vertices,hidden:new Set()});
      // Keep the initial footprint visible and clickable until the batched surface is in the scene.
      G.scene.add(mesh);
      for(const r of records){
        const pick=new T.BufferGeometry();
        pick.setAttribute("position",new T.BufferAttribute(orig.subarray(r.a0*3,r.a1*3),3));
        pick.setIndex(r.A.indices);pick.computeBoundingBox();pick.computeBoundingSphere();
        useMesh(r.b,pick,hide);r.b.mesh.castShadow=false;r.b.mesh.receiveShadow=false;
      }
      cells.push(cell);owner={mesh,name:"BPLUS "+cell.kind+" "+cell.members[0].b.i};
    }else{
      owner=records[0].b;useMesh(owner,geo,material);
    }
    for(const r of records)delete r.A;
    delete cell.members;
    if(records.some(r=>r.ops.length)){
      function* generate(){
        const detail=Acc();
        for(const r of records){
          r.d0=vertices+detail.p.length/3;
          for(const add of r.ops)add(detail);
          r.d1=vertices+detail.p.length/3;r.ops=null;
          yield;
        }
        return toGeo([detail]);
      }
      const update=FacadeOpening.streamFacade(owner,geo,nA,near,()=>distance(cell),generate,count=>{
        detailTris+=count-nA/3;API.stats.detailTris=detailTris;API.stats.tris=bodyTris+detailTris;
        if(merge){
          const pos=geo.attributes.position.array;
          cell.detailOrig=pos.slice(vertices*3);
          // Damage can change while the detail arrays are being joined over several frames.
          pos.set(cell.orig);cell.hidden.clear();syncDamage(cell);
        }
      });
      updates.push(update);
    }
    if(merge)syncDamage(cell);
    yield;
  }
  API.stats.cells=cells.length;API.stats.n=n;API.stats.groups=groups;API.stats.bodyTris=bodyTris;
  API.stats.detailTris=detailTris;API.stats.tris=bodyTris+detailTris;API.stats.tex=S;API.stats.err=errors;API.materials=MATS;
  const tick=()=>{try{const k=nightK()*1.1;MATS.dorm.emissiveIntensity=k;MATS.lab.emissiveIntensity=k;}catch(err){}};setInterval(tick,300);tick();
  API.ready=true;console.log("[BPLUS]",JSON.stringify({n,groups,bodyTris,cells:cells.length,err:errors.length}));}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera&&(window.BUILDINGS?BUILDINGS.ready||n>300:true)){G=g;
    const go=()=>FacadeInstances.buildZone("BPLUS",build(),API);
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
