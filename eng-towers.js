/* 서울대학교 제1·제2공학관. campus.json의 건물 객체와 도착 노드를 사용한다.
   301동은 15층·73.47m, 302동은 10층·39.7m(서울시 건축물대장). 높이의 게임 원점은
   각 주동 둘레 지면의 가중 평균이다. 건물 입면과 계단은 도로를 정리한 지면까지 내린다.
   301동의 북쪽 긴 아치 지붕과 주탑 옥상의 짧은 아치는 서울대 항공사진 2024-05-13,
   302동의 서측 테라스·철골·유리 차양은 캠퍼스맵 사진, 고층동 필로티는 화학생물공학부 안내문을 참고했다.
   출처·거리뷰·비교 화면은 project/reviews/campus-realism/동별비교-300-500.md 에 있다.
   두 건물은 재질을 공유한다. 원경에서도 지붕과 입면 윤곽을 유지하고 세부 창틀과 설비를 줄인다.
   별도 보행 메시의 높이는 Roads와 공유한다. ?eng=0 은 기본 건물 모델을 사용한다. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.EngTowers={ready:false,off:QS.get("eng")==="0",stats:{}};
if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const REGISTER={"301":{floors:15,height:73.47},"302":{floors:10,height:39.7}};
const FLOOR=3.8,BAYW=1.6,TBAYS=8,TILE=BAYW*TBAYS,ROWS=8,SKINS=4;
const NEAR=MOBILE?450:700,HIDE=1700;

/* ───────── 덩어리(campus.json 좌표: x 동쪽, z 남쪽) ─────────
   skin: 0 = 301 탑 유리, 1 = 302 패널 띠, 2 = 302 큐브 유리, 3 = 301 날개 패널 + 띠창. faces: {변 번호: [skin, 색조]} 면별 바꿈
   drop: 302동 최고 유리 큐브 상단에서 각 매스 파라펫까지의 단차(m). */
const GREEN=[0.62,1.0,0.78];
const MASS={
 "301":[// 주탑과 하나의 수평 지붕을 공유하는 저층동 A(북쪽 아트리움), B, C
  {id:"tower",p:[[107.3,1360.8],[147.45,1360.8],[146.4,1408.8],[106.4,1408.3]],skin:0,rim:"none",roof:"#cfd1cd"},
  {id:"podA",p:[[109.0,1273.7],[144.0,1273.2],[143.2,1300.0],[108.4,1300.0]],skin:3,rim:"none",roof:"#c4c7c2"},
  {id:"podB",p:[[108.4,1300.0],[143.2,1300.0],[142.2,1327.0],[107.7,1327.0]],skin:3,rim:"none",roof:"#c4c7c2"},
  {id:"podC",p:[[107.7,1327.0],[142.2,1327.0],[141.0,1353.5],[146.6,1353.4],[146.6,1361.0],[121.0,1361.0],[120.8,1352.6],[107.1,1352.8]],skin:3,rim:"none",roof:"#c4c7c2"}],
 "302":[
  {id:"body",p:[[106.6,1434.2],[146.8,1434.5],[146.3,1495.9],[106.1,1495.7]],skin:1,drop:9.4,rim:"white",roof:"#dedfdb"},
  {id:"neck",p:[[119.0,1495.0],[136.7,1495.0],[136.8,1508.6],[119.0,1508.6]],skin:2,drop:12.2,rim:"dark",roof:"#b8bbbb"},
  {id:"head",p:[[109.4,1507.8],[149.4,1508.2],[149.1,1536.6],[109.0,1536.1]],skin:2,drop:0,rim:"dark",roof:"#bfc2c2",slots:3}]};
const PARA=1.2;
// CBE October 2026 photo: parking under the separate high wing. The existing
// service road 232 crosses it diagonally from west to east. Keep that aisle clear.
const columns302=[];
for(const x of [110.2,119.7,129.2,138.7,148.0])for(const z of [1511.2,1535.2])columns302.push([x,z]);
for(const x of [119.7,129.2,138.7,148])columns302.push([x,1517.2]);
const lobby302={x0:120,x1:135.2,z0:1507.7,z1:1513.4};
// Returning west, the parking loop passes between the low wing and the tower.
const returnZ302=x=>1502.8-(x-108)*3/44.5;
const returnHalf302=3.5;
const southEdge302=x=>1495.7+(x-106.1)*.2/40.2;
const recess302=1.65;
const linkPosts302=[119.7,136.05].map(x=>[x,returnZ302(x)-returnHalf302-.42]);
function walk302(x,z,pad=0){
  // The signed footway to arrival node 2549 shares the north side of the covered link.
  if(x>=106.1&&x<=146.3&&z>southEdge302(x)-recess302+pad&&z<=southEdge302(x)+.38)return true;
  if(x>118.8&&x<137&&z>1495&&z<1508.1){
    return z>southEdge302(x)-recess302+pad&&z<returnZ302(x)+returnHalf302-pad&&
      !linkPosts302.some(([cx,cz])=>Math.abs(x-cx)<.25+pad&&Math.abs(z-cz)<.25+pad);
  }
  if(z<1507.7||z>1536.8||x<108.8||x>149.6)return false;
  if(!pip(x,z,MASS["302"][2].p))return false;
  if(x>lobby302.x0-pad&&x<lobby302.x1+pad&&z<lobby302.z1+pad)return false;
  return !columns302.some(([cx,cz])=>Math.abs(x-cx)<.49+pad&&Math.abs(z-cz)<.49+pad);
}

let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hashI=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return (h^(h>>>16))>>>0;};
const pip=(x,z,p)=>{let ins=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],zi=p[i][1],xj=p[j][0],zj=p[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;};
const segD=(px,pz,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);};
const cen=p=>{let x=0,z=0;for(const q of p){x+=q[0];z+=q[1];}return [x/p.length,z/p.length];};
const lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const C=new T.Color();const col=h=>{C.set(h);return [C.r,C.g,C.b];};

/* ───────── 높이 계산(지형만 있으면 언제든: night-gimmicks 의 창문도 이걸 쓴다) ───────── */
let TOPS=null;
function forecourt(hAt){
  // Set the podium threshold from the actual northern forecourt, including its crossfall.
  const survey=x=>Math.max(hAt(x,1269),hAt(x,1271),hAt(x,1273));
  const west=survey(104),east=survey(144);
  const plazaSlope=clamp((east-west)/40,-.055,.055);
  const plazaDatum=Math.max(west+22*plazaSlope,east-18*plazaSlope,survey(126))+.08;
  return {plazaSlope,plazaDatum};
}
function edgeDatum(hAt,p){
  let level=0,length=0;
  for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length],mid=lerp2(a,b,.5),edge=Math.hypot(b[0]-a[0],b[1]-a[1]);
    level+=edge*(hAt(...a)+4*hAt(...mid)+hAt(...b))/6;length+=edge;
  }
  return level/length;
}
// 도로를 고르기 전의 임시 외벽. 주탑 높이를 저층동의 정면 전체로 늘리지 않는다.
// 정밀 모델의 꼭짓점을 읽기만 하고 도로가 준비된 뒤 계산하는 TOPS에는 쓰지 않는다.
API.previewMassing=(id,hAt,roof)=>{
  if(id==="302")return MASS[id].map(({p,drop})=>({p,top:roof-drop}));
  if(id!=="301")return null;
  const [tower,a,,c]=MASS[id];
  const wing=[a.p[0],a.p[1],a.p[2],...c.p.slice(1),c.p[0],a.p[3]];
  return [{p:tower.p,top:edgeDatum(hAt,tower.p)+REGISTER[id].height},
          {p:wing,top:forecourt(hAt).plazaDatum+POD_H}];
};
function computeTops(hAt){if(TOPS)return TOPS;TOPS={};
  ({plazaSlope,plazaDatum}=forecourt(hAt));
  const gi=m=>{const pts=m.p.slice();for(let i=0;i<m.p.length;i++)pts.push(lerp2(m.p[i],m.p[(i+1)%m.p.length],0.5));pts.push(cen(m.p));
    let lo=1e9,hi=-1e9;for(const q of pts){const h=hAt(q[0],q[1]);lo=Math.min(lo,h);hi=Math.max(hi,h);}m.gLo=lo;m.gHi=hi;};
  for(const d in MASS)for(const m of MASS[d])gi(m);
  // 입면에 닿는 지반을 변 길이로 가중한다. 인접 경사동과 높이 원점을 공유하지 않는다.
  for(const [d,parts] of Object.entries(MASS)){
    const main=d==="302"?parts.find(m=>m.id==="head"):parts[0],p=main.p;
    main.datum=edgeDatum(hAt,p);
    if(d==="301")tops301();
    else for(const m of parts){
      if(m.id==="head"||m.id==="neck"){
        const surface=window.Roads?.surfaceH||hAt;
        const aisle=Array.from({length:11},(_,j)=>{
          if(m.id==="head")return [109+j*4,1521.1+(109+j*4-107.4)*10.6/46.9];
          const x=119+j*1.78;return [x,returnZ302(x)];
        });
        m.soffit=Math.max(...aisle.map(p=>surface(...p)))+3.65;
      }
      m.rimH=m.rim==="dark"?.6:PARA;
      m.topY=main.datum+REGISTER[d].height-m.drop;
      m.wallTop=m.topY-m.rimH;
    }
    TOPS[d]=Math.max(...parts.map(m=>m.topY));
  }
  return TOPS;}
/* 주탑의 15개 층과 트러스, 입구 높이를 기준으로 한 북쪽 저층동의 연속 지붕. */
const TFLN=REGISTER["301"].floors,TOWER_CROWN=4.45,TFL=(REGISTER["301"].height-TOWER_CROWN)/TFLN;
const POD_H=17,ATR_LO=4.2,ATR_HI=9.0,ATR_D=6.0;
let plazaDatum,plazaSlope;
const plazaY=x=>plazaDatum+plazaSlope*(x-126);
let GH=null;// 도로 고르기 뒤 땅 높이(Roads.groundHeight). 벽 밑동, 입구, 광장 둘레를 새 땅에 맞춘다
const lowG=(hAt,x,z,n)=>{const g=hAt(x,z);if(!GH)return g;return Math.min(g,GH(x+n[0]*1.5,z+n[2]*1.5),GH(x,z));};// 앞 광장 바닥(동서로 1:12.5 완만한 기울기, 서쪽 길 쪽이 낮음)
function tops301(){const [t,...podium]=MASS["301"];
  t.wallTop=t.datum+TFLN*TFL;t.topY=t.wallTop+TOWER_CROWN;
  for(const m of podium){m.wallTop=plazaY(ARCH.xc)+POD_H;m.topY=m.wallTop+ARCH.r+.2;}}
// (x,z) 가 덩어리 안이나 벽 1.2m 이내면 그 덩어리 벽 꼭대기(여러 개면 가장 높은 것), 아니면 null
API.topAt=(x,z)=>{const G=window.__g;if(!G||!G.hAt)return null;computeTops(G.hAt);let best=null;
  for(const d in MASS)for(const m of MASS[d]){let near=pip(x,z,m.p);if(!near){for(let i=0;i<m.p.length;i++)if(segD(x,z,m.p[i],m.p[(i+1)%m.p.length])<1.2){near=true;break;}}
    if(near&&(best==null||m.wallTop>best))best=m.wallTop;}return best;};

/* ───────── 절차 텍스처 ─────────
   외벽 아틀라스(flipY=false, 위가 v=0): 가로 4등분 = 외벽 4종, 각 8칸(1.6m) × 세로 8줄(줄마다 한 층, 불빛 무늬가 다름)
   roughness/metalness 맵(G, B): 유리는 매끈한 금속성(하늘 반사), 패널은 거침 */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function facadeTextures(){
  const S=MOBILE?512:1024,RW=S/SKINS,RH=S/ROWS,BW=RW/TBAYS;
  const [mc,mg]=cv(S),[rc,rg]=cv(256),[ec,eg]=cv(256);const k=256/S;
  eg.fillStyle="#000";eg.fillRect(0,0,256,256);sd=30101;
  const R=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const RM=(G_,B_,x,y,w,h)=>R(rg,`rgb(0,${G_},${B_})`,x*k,y*k,Math.max(1,w*k),Math.max(1,h*k));
  const GLASS=[0,18,215],SPAN=[0,70,170],MULL=[0,95,190],PANEL=[0,175,25];
  const glass=(x,y,w,h,hu,sa,L,refl)=>{const gr=mg.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,`hsl(${hu},${sa}%,${L+8}%)`);gr.addColorStop(1,`hsl(${hu},${sa}%,${L}%)`);
    mg.fillStyle=gr;mg.fillRect(x,y,w,h);RM(GLASS[1],GLASS[2],x,y,w,h);
    if(rnd()<refl){mg.fillStyle=`rgba(205,222,235,${0.10+rnd()*0.14})`;const t=rnd()*0.4;mg.fillRect(x,y+h*t,w,h*(0.25+rnd()*0.4));}};
  const lamp=(x,y,w,h,p)=>{if(rnd()>=p)return;eg.fillStyle=rnd()<0.72?`hsl(${40+rnd()*10},${70+rnd()*20}%,${55+rnd()*25}%)`:`hsl(205,40%,${70+rnd()*15}%)`;
    eg.fillRect(x*k+0.5,y*k+0.5,Math.max(1,w*k-1),Math.max(1,h*k-1));if(rnd()<0.3){eg.fillStyle="rgba(0,0,0,.55)";eg.fillRect(x*k,y*k,w*k,h*k*(0.25+rnd()*0.4));}};
  const mull=(X,y,h,c1,c2,w)=>{for(let i=0;i<=TBAYS;i++){const x=X+Math.min(RW-w,Math.max(0,i*BW-w/2));R(mg,c1,x,y,w,h);R(mg,c2,x+1,y,1,h);RM(MULL[1],MULL[2],x,y,w,h);}};
  const noise=(x,y,w,h,a)=>{for(let n=0;n<w*h/40;n++){const v=rnd()<0.5?0:255;mg.fillStyle=`rgba(${v},${v},${v},${rnd()*a})`;mg.fillRect(x+rnd()*w,y+rnd()*h,2,2);}};
  const grid=(X,y,h,rows,hu,dh,sa,ds,L,dL,line,shine)=>{const ph=h/rows;
    for(let i=0;i<TBAYS;i++){const x=X+i*BW;
      for(let q=0;q<rows;q++)glass(x,y+q*ph,BW,ph,hu+rnd()*dh,sa+rnd()*ds,L+rnd()*dL,0.14);
      RM(88,46,x,y,BW,h);lamp(x,y,BW,h,0.55);}
    for(let q=0;q<rows;q++){const yy=y+Math.round(q*ph);R(mg,line,X,yy,RW,1);if(!MOBILE)R(mg,shine,X,yy+1,RW,1);}
    mull(X,y,h,line,shine,2);};
  for(let r=0;r<ROWS;r++){const y=r*RH;
    // 0) 301 탑: 층 구분이 거의 안 보이는 촘촘한 청록 유리 격자. 한 층에 가로로 긴 판 네 줄(카카오 로드뷰 1213023433, 2026-08)
    {const X=0;grid(X,y,RH,4,187,8,44,10,54,8,"#33454c","#6f8a90");}
    // 1) 302 띠 동: 위 55% 청색 반사 유리 띠, 아래 45% 회색 패널 띠(길 사진: 층마다 번갈아)
    {const X=RW,gh=Math.round(RH*0.55);
      for(let i=0;i<TBAYS;i++){const x=X+i*BW;glass(x,y,BW,gh,200+rnd()*8,40+rnd()*10,49+rnd()*7,0.30);RM(94,42,x,y,BW,gh);lamp(x,y,BW,gh,0.55);}
      mull(X,y,gh,"#3d4a55","#6d7d8a",2);for(let q=1;q<3;q++)R(mg,"#46555f",X,y+Math.round(gh*q/3),RW,1);R(mg,"#4b555c",X,y+gh,RW,2);
      R(mg,"#d3d6d6",X,y+gh+2,RW,RH-gh-2);RM(PANEL[1],PANEL[2],X,y+gh+2,RW,RH-gh-2);noise(X,y+gh+2,RW,RH-gh-2,0.05);
      for(let i=0;i<=TBAYS;i+=2)R(mg,"#a4a9ab",X+Math.min(RW-2,i*BW),y+gh+2,2,RH-gh-2);
      R(mg,"#e2e4e3",X,y+gh+2,RW,2);R(mg,"#8b9092",X,y+RH-2,RW,2);}
    // 2) 302 큐브: 하늘빛 반사 유리의 고른 격자, 층마다 네 줄, 스팬드럴 없음(카카오 로드뷰 1213023411, 2026-08)
    {const X=RW*2;grid(X,y,RH,4,204,8,50,10,51,8,"#2f4152","#6d879c");}
    // 3) 301 포디움: 줄 0~3 = 짙은 회색 금속 패널(창 없음, 1.6m 칸, 층마다 가로 이음 둘), 줄 4~7 = 옅은 청록 유리 격자(아트리움, 아치 볼트)
    {const X=RW*3;
      if(r<4){R(mg,"#646a70",X,y,RW,RH);RM(170,35,X,y,RW,RH);
        for(let i=0;i<TBAYS;i++)for(let k=0;k<3;k++){const v=rnd()*10-5;mg.fillStyle=`rgba(${v>0?255:0},${v>0?255:0},${v>0?255:0},${Math.abs(v)/100})`;mg.fillRect(X+i*BW,y+k*RH/3,BW,RH/3);}
        noise(X,y,RW,RH,0.035);
        for(let k=0;k<3;k++){R(mg,"#2c3034",X,y+Math.round(k*RH/3),RW,1);R(mg,"#5b6166",X,y+Math.round(k*RH/3)+1,RW,1);}
        for(let i=0;i<=TBAYS;i++){const x=X+Math.min(RW-2,i*BW);R(mg,"#2e3236",x,y,1,RH);R(mg,"#565c61",x+1,y,1,RH);}}
      else{for(let i=0;i<TBAYS;i++){const x=X+i*BW;glass(x,y,BW,RH,180+rnd()*10,22+rnd()*10,58+rnd()*9,0.35);RM(45,120,x,y,BW,RH);
          if(rnd()<0.8){eg.fillStyle=`hsl(${44+rnd()*8},${55+rnd()*20}%,${62+rnd()*15}%)`;eg.fillRect(x*k+0.5,y*k+0.5,Math.max(1,BW*k-1),Math.max(1,RH*k-1));}}
        R(mg,"#6b8083",X,y+Math.round(RH/2)-1,RW,2);R(mg,"#58696c",X,y,RW,2);RM(MULL[1],MULL[2],X,y,RW,2);
        mull(X,y,RH,"#5c7174","#90a6a8",3);for(let i=0;i<TBAYS;i++)R(mg,"#7a9092",X+i*BW+Math.round(BW/2),y,1,RH);}}}
  const mk=(c,srgb)=>{const t=new T.CanvasTexture(c);t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
  return {map:mk(mc,true),rm:mk(rc,false),em:mk(ec,true)};}
// 외벽 아틀라스 uv: skin 열(좌우 뒤집기), 줄 row 의 [위 v, 아래 v]
const facU=(s,mir)=>{const u0=s/SKINS+0.002,u1=(s+1)/SKINS-0.002;return mir?[u1,u0]:[u0,u1];};
const facV=(row,f)=>{const vt=row/ROWS+0.002;return [vt,vt+f*(1/ROWS-0.004)];};

// 단색 아틀라스(Lambert, 정점색과 곱함, 512²): 왼쪽 위 = 고운 콘크리트 결, 오른쪽 위 = 골강판, 가운데 = '302' 사인, 아래 = 회색 패널 줄눈
const REG={plain:[0.01,0.01,0.46,0.46],rib:[0.5,0,1,0.40],sign:[0,0.5,1,0.75],sign301:[0,0.76,1,0.99],entry301:[0.5,0.414,1,0.46]};
function solidTexture(){const [c,g]=cv(512);sd=777;g.fillStyle="#f2f2ef";g.fillRect(0,0,256,256);
  for(let i=0;i<5200;i++){const v=rnd()<0.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${rnd()*0.07})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2);}
  for(let i=0;i<32;i++){g.fillStyle=i%2?"#eef0ec":"#c9cec9";g.fillRect(256+i*8,0,8,256);}
  // West elevation lettering, as photographed on the SNU campus map.
  g.fillStyle="#8d9295";g.fillRect(0,256,512,128);g.textBaseline="middle";
  g.font="bold 54px Arial,sans-serif";g.fillStyle="#f4f4f2";g.fillText("302",16,322);
  g.font="bold 45px Arial,sans-serif";g.fillStyle="#cb4746";g.fillText("ENGINEERING",128,322);
  // '301 ENGINEERING'(정면 사진: 포디움 패널 띠 오른쪽 위, 흰 숫자 + 빨간 글자). 바탕은 패널 짙은 회색
  g.fillStyle="#5c6268";g.fillRect(0,384,512,128);g.fillStyle="#2e3236";for(let i=0;i<=8;i++)g.fillRect(i*64,384,1,128);g.fillRect(0,426,512,1);g.fillRect(0,469,512,1);
  g.textBaseline="middle";g.font="bold 50px Arial,sans-serif";g.fillStyle="#f4f4f2";g.fillText("301",22,449);
  g.font="bold 44px Arial,sans-serif";g.fillStyle="#e0262c";g.fillText("ENGINEERING",128,450);
  g.fillStyle="#555c5a";g.fillRect(256,212,256,24);g.font="bold 18px Arial,sans-serif";
  g.fillStyle="#f4f5ef";g.fillText("301",269,225);g.fillStyle="#f3bd60";g.fillText("ENGINEERING",325,225);
  const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}

/* ───────── 지오메트리 누적기 ───────── */
function Acc(){return {pos:[],nor:[],uv:[],col:[],indices:[]};}
function vtx(A,p,n,u,c){A.indices.push(A.pos.length/3);A.pos.push(p[0],p[1],p[2]);A.nor.push(n[0],n[1],n[2]);A.uv.push(u[0],u[1]);A.col.push(c[0],c[1],c[2]);}
// 사각형 P0..P3(바깥에서 보아 왼아래, 오른아래, 오른위, 왼위), 법선 n
function quad4(A,P,n,U,K){const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
  const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];// 감김이 법선과 반대면 뒤집는다
  if(cx*n[0]+cy*n[1]+cz*n[2]<0){P=[P[0],P[3],P[2],P[1]];U=[U[0],U[3],U[2],U[1]];K=[K[0],K[3],K[2],K[1]];}
  const first=A.pos.length/3;
  vtx(A,P[0],n,U[0],K[0]);vtx(A,P[1],n,U[1],K[1]);vtx(A,P[2],n,U[2],K[2]);
  A.indices.push(first,first+2);vtx(A,P[3],n,U[3],K[3]);}
const regUV=(r,mir)=>{const [u0,v0,u1,v1]=r;return mir?[[u1,v1],[u0,v1],[u0,v0],[u1,v0]]:[[u0,v1],[u1,v1],[u1,v0],[u0,v0]];};
// 8 꼭짓점 상자(아래 0..3, 위 4..7). 면 법선은 상자 중심 바깥으로 맞춘다
function box8(A,c,k,reg,skipBottom){const ctr=[0,0,0];for(const p of c){ctr[0]+=p[0]/8;ctr[1]+=p[1]/8;ctr[2]+=p[2]/8;}
  const F=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];const uv=regUV(reg||REG.plain);const K=[k,k,k,k];
  F.forEach((f,fi)=>{if(skipBottom&&fi===0)return;let P=f.map(i=>c[i]);const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
    let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const fc=[0,0,0];for(const p of P){fc[0]+=p[0]/4;fc[1]+=p[1]/4;fc[2]+=p[2]/4;}
    if(n[0]*(fc[0]-ctr[0])+n[1]*(fc[1]-ctr[1])+n[2]*(fc[2]-ctr[2])<0){P=[P[0],P[3],P[2],P[1]];n=n.map(v=>-v);}const L=Math.hypot(...n)||1;n=n.map(v=>v/L);
    const KK=fi===1?K:fi===0?K.map(x=>x.map(v=>v*0.6)):[k.map(v=>v*0.86),k.map(v=>v*0.86),k,k];quad4(A,P,n,uv,KK);});}
// 회전 상자: 바닥 중심 (x,y0,z), 크기 sx(가로) sy(높이) sz(깊이), ry(라디안, y축)
function boxR(A,x,y0,z,sx,sy,sz,ry,k,reg){const cs=Math.cos(ry||0),sn=Math.sin(ry||0);const c=[];
  for(const yy of [y0,y0+sy])for(const [lx,lz] of [[-sx/2,-sz/2],[sx/2,-sz/2],[sx/2,sz/2],[-sx/2,sz/2]])c.push([x+lx*cs+lz*sn,yy,z-lx*sn+lz*cs]);box8(A,c,k,reg,true);}
// 두 점 사이 네모 단면 부재(트러스, 철골 X, 갈비뼈)
function beam(A,p,q,w,k){const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]];const L=Math.hypot(...d)||1;const dn=d.map(v=>v/L);
  const ref=Math.abs(dn[1])>0.9?[1,0,0]:[0,1,0];let u=[dn[1]*ref[2]-dn[2]*ref[1],dn[2]*ref[0]-dn[0]*ref[2],dn[0]*ref[1]-dn[1]*ref[0]];const uL=Math.hypot(...u)||1;u=u.map(v=>v/uL*w/2);
  let v=[dn[1]*u[2]-dn[2]*u[1],dn[2]*u[0]-dn[0]*u[2],dn[0]*u[1]-dn[1]*u[0]];const vL=Math.hypot(...v)||1;v=v.map(x=>x/vL*w/2);
  const cr=(o,a,b)=>[o[0]+a*u[0]+b*v[0],o[1]+a*u[1]+b*v[1],o[2]+a*u[2]+b*v[2]];
  box8(A,[cr(p,-1,-1),cr(p,1,-1),cr(p,1,1),cr(p,-1,1),cr(q,-1,-1),cr(q,1,-1),cr(q,1,1),cr(q,-1,1)],k,REG.plain,false);}
// 원통(냉각탑 등): 옆면 seg 개 + 윗면
function cyl(A,x,y0,z,r,h,seg,k){const uv=regUV(REG.plain);for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2,am=(a0+a1)/2;
    const p0=[x+Math.sin(a0)*r,y0,z+Math.cos(a0)*r],p1=[x+Math.sin(a1)*r,y0,z+Math.cos(a1)*r];const n=[Math.sin(am),0,Math.cos(am)];
    quad4(A,[p0,p1,[p1[0],y0+h,p1[2]],[p0[0],y0+h,p0[2]]],n,uv,[k.map(v=>v*0.85),k.map(v=>v*0.85),k,k]);
    vtx(A,[x,y0+h,z],[0,1,0],[0.25,0.25],k);vtx(A,[p0[0],y0+h,p0[2]],[0,1,0],[0.25,0.25],k);vtx(A,[p1[0],y0+h,p1[2]],[0,1,0],[0.25,0.25],k);}}
// 수평 다각형(위를 봄)
// 비탈 앞에 반쯤 묻힌 자연석(tint 를 풀빛으로 주면 둥글게 다듬은 관목). 일그러진 칠각 고리 세 단과 꼭대기 하나(42면)
function boulder(A,x,z,w,h,g,seed,tint=[1.03,.98,.90]){const uv=regUV(REG.plain),u=uv[0],R=j=>hashI(seed,j,91)%100/100,turn=R(0)*6.28,base=.27+.10*R(1);
  const ring=(s,y,o)=>Array.from({length:7},(_,i)=>{const a=turn+(i+o)/7*6.283,k=s*(.82+.36*R(3+i+o*9));return [x+Math.cos(a)*w*.5*k,g+y+(y>0?h*.12*(R(20+i)-.5):0),z+Math.sin(a)*w*.36*k];});
  const lo=ring(1,-.35,0),mid=ring(1.02,h*.42,0),cap=ring(.62,h*.90,0),top=[x+w*.12*(R(2)-.5),g+h,z];
  const tri=(a,b,c,k)=>{const p=b.map((v,i)=>v-a[i]),q=c.map((v,i)=>v-a[i]);let n=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];const m=(a[0]+b[0]+c[0])/3-x,l=(a[2]+b[2]+c[2])/3-z,L=Math.hypot(...n)||1;
    if(n[0]*m+n[2]*l+n[1]*.4<0){n=n.map(v=>-v);[b,c]=[c,b];}n=n.map(v=>v/L);const s=base*k*(.8+.3*Math.max(0,n[1]));for(const v of [a,b,c])vtx(A,v,n,u,tint.map(q=>s*q));};
  for(let i=0;i<7;i++){const j=(i+1)%7,k=.86+.28*R(30+i);tri(lo[i],lo[j],mid[j],k*.8);tri(lo[i],mid[j],mid[i],k*.85);tri(mid[i],mid[j],cap[j],k);tri(mid[i],cap[j],cap[i],k*.94);tri(cap[i],cap[j],top,k);}}
function capUp(A,poly,y,k){const V=poly.map(p=>new T.Vector2(p[0],p[1]));if(T.ShapeUtils.isClockWise(V))V.reverse();
  const f=T.ShapeUtils.triangulateShape(V,[]);
  for(const t of f){const a=V[t[0]],b=V[t[1]],c=V[t[2]];const cr=(b.y-a.y)*(c.x-a.x)-(b.x-a.x)*(c.y-a.y);const tri=cr>0?[a,b,c]:[a,c,b];
    for(const v of tri)vtx(A,[v.x,y,v.y],[0,1,0],[0.2,0.2],k);}}
function toGeo(list){
  let vertices=0,faces=0;
  for(const [a] of list){vertices+=a.pos.length/3;faces+=a.indices.length;}
  const pos=new Float32Array(vertices*3),nor=new Float32Array(vertices*3),uv=new Float32Array(vertices*2),cl=new Float32Array(vertices*3);
  const indices=vertices>65535?new Uint32Array(faces):new Uint16Array(faces),g=new T.BufferGeometry();
  let v=0,i=0;
  for(const [a,material] of list){
    if(!a.indices.length)continue;
    pos.set(a.pos,v*3);nor.set(a.nor,v*3);uv.set(a.uv,v*2);cl.set(a.col,v*3);
    for(let j=0;j<a.indices.length;j++)indices[i+j]=v+a.indices[j];
    if(material!=null)g.addGroup(i,a.indices.length,material);
    v+=a.pos.length/3;i+=a.indices.length;
  }
  g.setIndex(new T.BufferAttribute(indices,1));
  g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));g.setAttribute("uv",new T.BufferAttribute(uv,2));g.setAttribute("color",new T.BufferAttribute(cl,3));
  g.computeBoundingBox();g.computeBoundingSphere();window.MemDiet?.scrap(...list.map(e=>e[0]));return g;}
// 외벽 아틀라스 덧판(X 상자 뒤, 계단 코어, 출입문): a → b 가 바깥에서 본 왼쪽 → 오른쪽
function facPanel(F,a,b,y0,y1,n,off,skin,tint,rowSeed){const K=tint||[1,1,1];const fl=Math.max(1,Math.round((y1-y0)/FLOOR));
  for(let r=0;r<fl;r++){const ya=y0+(y1-y0)*r/fl,yb=y0+(y1-y0)*(r+1)/fl;const [u0,u1]=facU(skin,false);const [vt,vb]=facV((rowSeed+r*3)%ROWS,(yb-ya)/FLOOR);
    const o=off;quad4(F,[[a[0]+n[0]*o,ya,a[1]+n[2]*o],[b[0]+n[0]*o,ya,b[1]+n[2]*o],[b[0]+n[0]*o,yb,b[1]+n[2]*o],[a[0]+n[0]*o,yb,a[1]+n[2]*o]],n,[[u0,vb],[u1,vb],[u1,vt],[u0,vt]],[K,K,K,K]);}}

/* ───────── 301 전용(2026-11-29 정면 사진으로 다시): 남청 유리 탑 + 낮은 포디움 + 아치 유리 볼트 입구 ───────── */
// 외벽 아틀라스 한 칸: P(바깥에서 왼아래, 오른아래, 오른위, 왼위), u 는 열 안의 비율, vf 는 줄 높이 비율(1 이하), K 는 색 하나 또는 4개
function facQ(F,P,n,skin,row,u0f,u1f,vf,K){const s0=skin/SKINS+0.002,w=1/SKINS-0.004,ua=s0+w*u0f,ub=s0+w*u1f;const [vt,vb]=facV(row%ROWS,clamp(vf,0.05,1));
  const KK=Array.isArray(K&&K[0])?K:[K||[1,1,1],K||[1,1,1],K||[1,1,1],K||[1,1,1]];quad4(F,P,n,[[ua,vb],[ub,vb],[ub,vt],[ua,vt]],KK);}
// Campus engineering brochure cover and CBE's entrance guide, p. 2.
// https://eng.snu.ac.kr/sites/default/files/brochure/Legacy%20of%20Innovation_80.pdf
// https://cbe.snu.ac.kr/cbe/common/file/fileDown.do?atchFileId=fa928b8247574896874f479752a40f27&fileSn=1
// The glass stays behind the metal floor bands. All returns share the building's
// existing metal draw group; the smaller glazing bars join its close geometry.
function metalBand(A,a,b,n,lo,hi,front,tint){
  if(hi<=lo||Math.hypot(a[0]-b[0],a[1]-b[1])<.02)return;
  const at=(q,y,z)=>[q[0]+n[0]*z,y,q[1]+n[2]*z],uv=regUV(REG.plain),back=-.012;
  const face=(points,normal,shade)=>{const k=tint.map(v=>v*shade);quad4(A,points,normal,uv,[k,k,k,k]);};
  face([at(a,lo,front),at(b,lo,front),at(b,hi,front),at(a,hi,front)],n,1);
  face([at(a,hi,front),at(b,hi,front),at(b,hi,back),at(a,hi,back)],[0,1,0],1.07);
  face([at(a,lo,back),at(b,lo,back),at(b,lo,front),at(a,lo,front)],[0,-1,0],.76);
}
function mullions(A,a,b,n,bays,top,base,tint){
  for(let k=0;k<=bays;k++){
    const q=lerp2(a,b,k/bays),y=base(q),o=.048;
    if(top>y+.05)beam(A,[q[0]+n[0]*o,y,q[1]+n[2]*o],[q[0]+n[0]*o,top,q[1]+n[2]*o],.083,tint);
  }
}
// 다각형 외벽: kind "glass"(skin 그대로 한 층 한 칸) / "ribbon"(아래 55% 회색 패널 + 위 45% 유리 띠, 옆 사진의 긴 낮은 동)
// o.skip(A0,B0,n): 1 = 벽만 빼고 파라펫은 둠, 2 = 다 뺌. o.bot(A0,B0,n): 벽 아래 끝(안쪽에 묻히는 면 줄이기)
function wallsG(F,SF,addDetail,p,top,hAt,o){const c0=cen(p),fh=o.fh||FLOOR;
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<0.3)continue;
    let n=[dz/L,0,-dx/L];const mid=lerp2(a,b,0.5);if(n[0]*(mid[0]-c0[0])+n[2]*(mid[1]-c0[1])<0)n=n.map(v=>-v);
    let A0=a,B0=b;if(dx*n[2]+dz*(-n[0])<0){A0=b;B0=a;}
    const sk=o.skip?o.skip(A0,B0,n):0;if(sk===2)continue;const bo=o.bot?o.bot(A0,B0,n):null;
    if(!sk){const nc=Math.max(1,Math.round(L/3.2));
      for(let j=0;j<nc;j++){const pa=lerp2(A0,B0,j/nc),pb=lerp2(A0,B0,(j+1)/nc);const ga=hAt(pa[0],pa[1]),gb=hAt(pb[0],pb[1]);const yBot=bo!=null?bo:Math.min(lowG(hAt,pa[0],pa[1],n),lowG(hAt,pb[0],pb[1],n))-1.5;
        const uo=(j%4)*0.25;
        const ao=(y,g)=>{const t=clamp((y-g)/4.5,0,1);const v=0.74+0.26*t;return o.tint?o.tint.map(c=>c*v):[v,v,v];};
        const Q=(y0,y1,skin,row,vf)=>facQ(F,[[pa[0],y0,pa[1]],[pb[0],y0,pb[1]],[pb[0],y1,pb[1]],[pa[0],y1,pa[1]]],n,skin,row,uo,uo+0.25,vf,[ao(y0,ga),ao(y0,gb),ao(y1,gb),ao(y1,ga)]);
        for(let r=0;;r++){const y1=top-r*fh;if(y1<=yBot+0.01)break;const y0=Math.max(yBot,y1-fh);const h=hashI(o.mi*31+i,j,r);
          if(o.kind==="ribbon"){const ym=y1-fh*0.45;if(ym>y0){Q(y0,ym,3,h%4,(ym-y0)/fh);Q(ym,y1,3,4+(h>>3)%4,0.45);}else Q(y0,y1,3,4+(h>>3)%4,(y1-y0)/fh);}
          else Q(y0,y1,o.skin,h%ROWS,(y1-y0)/fh);}
        if(bo==null){const of=0.06,pk=col("#6e6c67");quad4(SF,[[pa[0]+n[0]*of,yBot,pa[1]+n[2]*of],[pb[0]+n[0]*of,yBot,pb[1]+n[2]*of],[pb[0]+n[0]*of,gb+0.6,pb[1]+n[2]*of],[pa[0]+n[0]*of,ga+0.6,pa[1]+n[2]*of]],n,regUV(REG.plain),[pk,pk,pk,pk]);}}
      const sash=col(o.kind==='ribbon'?'#536669':'#4d5f65');
      const fascia=col(o.kind==='ribbon'?'#686e72':'#707d82');
      const base=q=>bo!=null?bo:lowG(hAt,q[0],q[1],n)-.65;
      const low=Math.min(base(A0),base(B0));
      addDetail(mullions,A0,B0,n,Math.max(1,nc*2),top,base,sash);
      for(let high=top;high-fh*.4>low;high-=fh){
        const bed=high-fh;
        if(o.kind==='ribbon'){
          metalBand(SF,A0,B0,n,Math.max(low,bed),high-fh*.45,.19,fascia);
        }else{
          for(let q=0;q<4;q++){const y=bed+fh*q/4;if(y>low)addDetail(metalBand,A0,B0,n,y-.025,y+.025,q?.055:.072,sash);}
        }
      }
      // 가로 줄눈(탑: 몇 층마다 짙은 띠)
      for(const y of o.joints||[]){const of=0.05,k=o.jc;quad4(SF,[[A0[0]+n[0]*of,y,A0[1]+n[2]*of],[B0[0]+n[0]*of,y,B0[1]+n[2]*of],[B0[0]+n[0]*of,y+0.12,B0[1]+n[2]*of],[A0[0]+n[0]*of,y+0.12,A0[1]+n[2]*of]],n,regUV(REG.plain),[k,k,k,k]);}}
    if(o.rim){const rk=o.rim.c,rk2=rk.map(v=>v*0.8),y0=top,y1=top+o.rim.h,of=0.05,ti=0.35;
      const Po=[[A0[0]+n[0]*of,y0,A0[1]+n[2]*of],[B0[0]+n[0]*of,y0,B0[1]+n[2]*of],[B0[0]+n[0]*of,y1,B0[1]+n[2]*of],[A0[0]+n[0]*of,y1,A0[1]+n[2]*of]];
      const Pi=[[B0[0]-n[0]*ti,y0,B0[1]-n[2]*ti],[A0[0]-n[0]*ti,y0,A0[1]-n[2]*ti],[A0[0]-n[0]*ti,y1,A0[1]-n[2]*ti],[B0[0]-n[0]*ti,y1,B0[1]-n[2]*ti]];
      quad4(SF,Po,n,regUV(REG.plain),[rk,rk,rk,rk]);quad4(SF,Pi,n.map(v=>-v),regUV(REG.plain),[rk2,rk2,rk2,rk2]);quad4(SF,[Po[3],Po[2],[Pi[0][0],y1,Pi[0][2]],[Pi[1][0],y1,Pi[1][2]]],[0,1,0],regUV(REG.plain),[rk,rk,rk,rk]);}}}
const FZ=x=>1273.7+(x-109)*(-0.5/35);// 포디움 정면(아트리움 아래 유리) 선
const BZ=x=>FZ(x)+ATR_D;// 회색 패널 띠 면
const ARCH={xa:122.6,xb:129.4,xc:126,r:3.4};
// 서울대 사진갤러리 301·302동 항공사진 2·6번. 녹색 지붕의 축은 저층동은 남북, 주탑은 동서다.
// https://photosnu.snu.ac.kr/campus/view/3721
function barrelRoof301(SF,start,end,y,r){
  const dx=end[0]-start[0],dz=end[1]-start[1],len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len;
  const green=col("#529f7a"),seam=col("#739f8c"),uv=regUV(REG.plain);
  function strip(from,to,radius,k){
    const point=(angle,t)=>[start[0]+dx*t+nx*radius*Math.cos(angle),y+radius*Math.sin(angle),start[1]+dz*t+nz*radius*Math.cos(angle)];
    const normal=a=>[nx*Math.cos(a),Math.sin(a),nz*Math.cos(a)];
    for(let i=0;i<12;i++){
      const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
      const p=[point(a,from),point(b,from),point(b,to),point(a,to)],n=[normal(a),normal(b),normal(b),normal(a)];
      for(const j of [0,1,2,0,2,3])vtx(SF,p[j],n[j],uv[j],k);
    }
  }
  strip(0,1,r,green);
  const bays=Math.ceil(len/24);
  for(let i=1;i<bays;i++)strip(i/bays-.06/len,i/bays+.06/len,r+.035,seam);
}
function build301(F,addDetail,SF,clear,hAt,info,entry){const t=info.tower,A=info.podA,B=info.podB,Cc=info.podC;
  const Tm=t.wallTop,Tb=Tm+4.0,DK=col("#26303f"),WH=col("#f2f3f0"),CAP=col("#686d72"),AF=col("#47585c"),GR=col("#a9adae"),MAST=col("#c9ccce"),U=regUV(REG.plain);
  /* ── 탑: 가운데 몸통 + 양 끝 모서리 깎은 계단탑(1m 앞으로, 4m 더 높게) ── */
  const x0=106.9,x1=146.9,z0=1360.8,z1=1408.6,bw=6.5;
  const bar=(xa,xb,westOuter)=>{const co=1.8,ci=0.9,cw=westOuter?co:ci,ce=westOuter?ci:co;
    return [[xa+cw,z0],[xb-ce,z0],[xb,z0+ce],[xb,z1-ce],[xb-ce,z1],[xa+cw,z1],[xa,z1-cw],[xa,z0+cw]];};
  const WB=bar(x0,x0+bw,true),EB=bar(x1-bw,x1,false),MID=[[x0+bw,z0+1],[x1-bw,z0+1],[x1-bw,z1-1],[x0+bw,z1-1]];
  const joints=[];for(let k=5;k<TFLN;k+=5)joints.push(t.datum+k*TFL-0.16);
  wallsG(F,SF,addDetail,WB,Tb,hAt,{fh:TFL,mi:11,skin:0,joints,jc:DK,rim:{h:0.45,c:col("#34404f")}});
  wallsG(F,SF,addDetail,EB,Tb,hAt,{fh:TFL,mi:12,skin:0,joints,jc:DK,rim:{h:0.45,c:col("#34404f")}});
  wallsG(F,SF,addDetail,MID,Tm,hAt,{fh:TFL,mi:13,skin:0,joints,jc:DK,skip:(a,b,n)=>Math.abs(n[0])>0.5?2:0});
  capUp(SF,WB,Tb+0.05,col("#8e9398"));capUp(SF,EB,Tb+0.05,col("#8e9398"));capUp(SF,MID,Tm+.05,col("#b4b8b9"));
  // 가운데 꼭대기 흰 철골 트러스 왕관(앞, 뒤): 가운데가 트이고 0.35m 앞에 위아래 현 + 지그재그 + 세로재
  for(const [zf,sg] of [[z0+1,-1],[z1-1,1]]){const n=[0,0,sg],xa=x0+bw,xb=x1-bw,yb=Tm+0.25,yt=Tm+3.3,zt=zf+sg*0.35;
    // The sky is visible between the members above the central roof.
    beam(SF,[xa,yb,zt],[xb,yb,zt],0.42,WH);beam(SF,[xa,yt,zt],[xb,yt,zt],0.42,WH);
    const nz=Math.round((xb-xa)/2.7);for(let j=0;j<=nz;j++){const xq=xa+(xb-xa)*j/nz;beam(SF,[xq,yb,zt],[xq,yt,zt],0.26,WH);
      if(j<nz){const xr=xa+(xb-xa)*(j+1)/nz;beam(SF,j%2?[xq,yb,zt]:[xq,yt,zt],j%2?[xr,yt,zt]:[xr,yb,zt],0.26,WH);addDetail(beam,[xq,yt,zt],[xq,yt,zf-sg*1.2],0.18,WH);}}}
  barrelRoof301(SF,[x0+bw-.1,1384],[x1-bw+.1,1384],Tm+.06,3.9);
  if(!window.RoofKit?.own("301")){boxR(SF,119,Tm+.10,1372,4,3.0,4,0,col("#d6d7d3"));// 옥탑, 안테나, 실외기는 kit-roof.js 가 놓는다
  for(const [x,z,h] of [[109.6,1364,8],[109.6,1404,6],[144.2,1366,5]])addDetail(boxR,x,Tb,z,0.28,h,0.28,0,MAST);
  for(let k=0;k<5;k++)addDetail(boxR,121+k*3,Tm+.10,1398,1.5,1.1,1.1,0,GR);}
  const reveal=col("#39444b"),sill=col("#5c6a70"),hollow=col("#1c2428");
  for(const z of [1368.2,1394.4]){
    for(let y=Tm-TFL;y>t.datum+TFL*.9;y-=TFL){
      const panelW=1.55,base=y+.36;
      quad4(SF,[[x0-.03,base,z-panelW/2],[x0-.03,base,z+panelW/2],[x0-.03,base+TFL-.42,z+panelW/2],[x0-.03,base+TFL-.42,z-panelW/2]],[-1,0,0],U,[hollow,hollow,hollow,hollow]);
      for(const dz of [-1,1])boxR(SF,x0-.165,base,z+dz*panelW*.5,.33,TFL-.44,.14,0,sill);
      boxR(SF,x0-.245,base+TFL*.76,z,.49,TFL*.18,panelW+.14,0,reveal);
      boxR(SF,x0-.17,base,z,.34,.12,panelW+.14,0,sill);
    }
  }
  entry(x0,1384,94.7);// 탑 서쪽 출입구(계단길 위쪽)
  /* ── 동일 높이의 저층동 지붕 아래로 서쪽의 회색 패널·유리 띠가 지형까지 내려온다. ── */
  const yA=A.wallTop,AB=[[108.86,BZ(108.86)],[143.82,BZ(143.82)],[143.2,1300.0],[108.4,1300.0]];
  wallsG(F,SF,addDetail,AB,yA,hAt,{mi:21,kind:"ribbon",skip:(a,b,n)=>n[2]<-0.5?1:n[2]>0.5?2:0,rim:{h:0.9,c:CAP}});
  wallsG(F,SF,addDetail,B.p,B.wallTop,hAt,{mi:22,kind:"ribbon",skip:(a,b,n)=>Math.abs(n[2])>0.5?2:0,rim:{h:0.9,c:CAP}});
  wallsG(F,SF,addDetail,Cc.p,Cc.wallTop,hAt,{mi:23,kind:"ribbon",skip:(a,b,n)=>(n[2]>0.5&&a[1]>1359)||(n[2]<-0.5&&a[1]<1330)?2:0,rim:{h:0.9,c:CAP}});
  capUp(SF,AB,yA+0.05,col(A.roof));capUp(SF,B.p,B.wallTop+0.05,col(B.roof));capUp(SF,Cc.p,Cc.wallTop+0.05,col(Cc.roof));
  // 회색 패널 띠(창 없음): 정면 띠 면, 아트리움 위 ~ 지붕. 아치 볼트 뒤는 뺌
  const nF=(()=>{const dx=35,dz=-0.5,L=Math.hypot(dx,dz);return [dz/L,0,-dx/L];})();// 북쪽
  const segs=[[108.86,ARCH.xa],[ARCH.xb,143.82]];
  for(const [sa,sb] of segs){const nb=Math.max(1,Math.round((sb-sa)/3.2));
    for(let j=0;j<nb;j++){const xa=sa+(sb-sa)*j/nb,xb=sa+(sb-sa)*(j+1)/nb,uo=(j%4)*0.25;// 바깥(북)에서 보면 동쪽(x 큰 쪽)이 왼쪽
      const P=(x,y)=>[x,y,BZ(x)];const ya=plazaY(xa)+ATR_HI,yb=plazaY(xb)+ATR_HI,ym=yA-4.0;
      facQ(F,[P(xb,ym),P(xa,ym),P(xa,yA),P(xb,yA)],nF,3,hashI(j,7,1)%4,uo,uo+0.25,1);
      facQ(F,[P(xb,yb),P(xa,ya),P(xa,ym),P(xb,ym)],nF,3,hashI(j,9,1)%4,uo,uo+0.25,(ym-ya)/FLOOR);
      // 아트리움: 앞 세로 유리(바닥 ~ 4.2m) + 앞으로 기울어진 유리 지붕(4.2m ~ 9m, 6m 깊이)
      const G=(x,y,z)=>[x,y,z];const ga=plazaY(xa)-1.0,gb2=plazaY(xb)-1.0;
      facQ(F,[G(xb,gb2,FZ(xb)),G(xa,ga,FZ(xa)),G(xa,plazaY(xa)+ATR_LO,FZ(xa)),G(xb,plazaY(xb)+ATR_LO,FZ(xb))],nF,3,4+hashI(j,3,2)%4,uo,uo+0.25,1);
      const sl=[0,ATR_D/(Math.hypot(ATR_D,ATR_HI-ATR_LO)),-(ATR_HI-ATR_LO)/Math.hypot(ATR_D,ATR_HI-ATR_LO)];
      for(let h=0;h<2;h++){const f0=h/2,f1=(h+1)/2;const yy=(x,f)=>plazaY(x)+ATR_LO+(ATR_HI-ATR_LO)*f,zz=(x,f)=>FZ(x)+ATR_D*f;
        facQ(F,[G(xb,yy(xb,f0),zz(xb,f0)),G(xa,yy(xa,f0),zz(xa,f0)),G(xa,yy(xa,f1),zz(xa,f1)),G(xb,yy(xb,f1),zz(xb,f1))],sl,3,4+hashI(j,h,5)%4,uo,uo+0.25,0.95,[0.95,1.02,1.02]);}
      // 서까래(가까이), 처마 보
      addDetail(beam,[xa,plazaY(xa)+ATR_LO+0.05,FZ(xa)-0.05],[xa,plazaY(xa)+ATR_HI+0.05,BZ(xa)-0.05],0.14,AF);addDetail(beam,[xa,plazaY(xa)-0.3,FZ(xa)-0.06],[xa,plazaY(xa)+ATR_LO,FZ(xa)-0.06],0.14,AF);}
    beam(SF,[sa,plazaY(sa)+ATR_LO,FZ(sa)-0.08],[sb,plazaY(sb)+ATR_LO,FZ(sb)-0.08],0.3,AF);beam(SF,[sa,plazaY(sa)+ATR_HI,BZ(sa)-0.1],[sb,plazaY(sb)+ATR_HI,BZ(sb)-0.1],0.3,CAP);}
  // 아트리움 양 끝 유리 옆판
  for(const [x,sg] of [[108.86,-1],[143.82,1]]){const n=[sg,0,0];facQ(F,[[x,plazaY(x)-1,FZ(x)],[x,plazaY(x)-1,BZ(x)],[x,plazaY(x)+ATR_HI,BZ(x)],[x,plazaY(x)+ATR_LO,FZ(x)]],n,3,5,0,0.5,1);}
  /* ── 입구의 반원형 유리창에서 시작해 금속 지붕이 주탑 북벽까지 이어진다. ── */
  {const {xa,xb,xc,r}=ARCH,zF=FZ(xc)-0.6,zBk=BZ(xc),yS=yA,yG=plazaY(xc)-1.0,TN=[0.74,0.9,0.95],n=[0,0,-1],rows=Math.ceil((yS-yG)/4.2);
    barrelRoof301(SF,[xc,zBk],[xc,z0+1.05],yS,r);
    // The glass vault frames an actual vestibule with set-back glazing and floor,
    // separated by the full depth of the canopy from the outer skin.
    const lobby=col("#717878"),rail=col("#57656a"),floor=col("#a2a6a2");
    boxR(SF,xc,yG,zF+4.8,xb-xa,.2,9.6,0,floor);
    boxR(SF,xc,yG+.15,zF+8.3,xb-xa,yS-yG-.15,.18,0,lobby);
    // A pair of inner doors behind the front curtain wall gives the vestibule depth.
    const zDoor=zF+5.3;
    facQ(clear,[[xc+1.7,yG+.2,zDoor],[xc-1.7,yG+.2,zDoor],[xc-1.7,yG+3.3,zDoor],[xc+1.7,yG+3.3,zDoor]],
      n,3,4,0,.25,1,[.65,.79,.77]);
    for(const dx of [-1.7,0,1.7])addDetail(beam,[xc+dx,yG+.2,zDoor],[xc+dx,yG+3.3,zDoor],.085,rail);
    addDetail(beam,[xc-1.7,yG+3.3,zDoor],[xc+1.7,yG+3.3,zDoor],.09,rail);
    for(const y of [yG+4.1,yG+8.2,yG+12.3]){
      if(y>=yS)continue;
      boxR(SF,xc,y,zF+6.8,xb-xa,.14,3,0,floor);
      addDetail(beam,[xa,y+.82,zF+5.4],[xb,y+.82,zF+5.4],.055,rail);
    }
    for(let q=1;q<rows*2;q++){
      const h=yG+(yS-yG)*q/(rows*2);addDetail(beam,[xa,h,zF-.045],[xb,h,zF-.045],.065,AF);
    }
    for(let k=0;k<4;k++){const xl=xb-(xb-xa)*k/4,xr=xb-(xb-xa)*(k+1)/4;// 바깥에서 왼쪽 = 동쪽
      for(let q=0;q<rows;q++){const y0=yG+(yS-yG)*q/rows,y1=yG+(yS-yG)*(q+1)/rows;facQ(clear,[[xl,y0,zF],[xr,y0,zF],[xr,y1,zF],[xl,y1,zF]],n,3,4+(k+q)%4,k*0.125,k*0.125+0.125,1,TN);}}
    for(const [x,sg] of [[xa,-1],[xb,1]])for(let q=0;q<rows;q++){const y0=yG+(yS-yG)*q/rows,y1=yG+(yS-yG)*(q+1)/rows;facQ(clear,[[x,y0,zF],[x,y0,BZ(x)],[x,y1,BZ(x)],[x,y1,zF]],[sg,0,0],3,4+q%4,0,0.375,1,TN);}
    const seg=12,s0=3/SKINS+0.002,w=1/SKINS-0.004,[vt5]=facV(5,1),rh=1/ROWS-0.004;const fuv=(x,y)=>[s0+w*0.5*(x-xa)/(2*r),vt5+rh*(1-(y-yS)/r)];
    const Pa=(a,z)=>[xc+Math.cos(a)*r,yS+Math.sin(a)*r,z];
    for(let s2=0;s2<seg;s2++){const a0=s2/seg*Math.PI,a1=(s2+1)/seg*Math.PI;
      for(const v of [[xc,yS,zF],Pa(a1,zF),Pa(a0,zF)])vtx(clear,v,n,fuv(v[0],v[1]),TN);
      const nz=3;for(let j=0;j<nz;j++){const za=zF+(zBk-zF)*j/nz,zb=zF+(zBk-zF)*(j+1)/nz,am=(a0+a1)/2;
        facQ(clear,[Pa(a0,za),Pa(a1,za),Pa(a1,zb),Pa(a0,zb)],[Math.cos(am),Math.sin(am),0],3,4+(s2+j)%4,(s2/seg)*0.5,((s2+1)/seg)*0.5,1,TN);}
      const rr=r+0.06;for(const zz of [zF-0.05,(zF+zBk)/2,zBk+0.05])beam(SF,[xc+Math.cos(a0)*rr,yS+Math.sin(a0)*rr,zz],[xc+Math.cos(a1)*rr,yS+Math.sin(a1)*rr,zz],0.24,AF);
      if(s2%2===0)addDetail(beam,[xc,yS,zF-0.05],[xc+Math.cos(a0)*r,yS+Math.sin(a0)*r,zF-0.05],0.1,AF);}
    for(const x of [xa,xb])beam(SF,[x,yG,zF-0.05],[x,yS,zF-0.05],0.28,AF);beam(SF,[xa,yS,zF-0.06],[xb,yS,zF-0.06],0.22,AF);
    for(let k=1;k<6;k++){const x=xa+(xb-xa)*k/6;addDetail(beam,[x,plazaY(xc)+3.3,zF-0.05],[x,yS,zF-0.05],0.08,AF);}
    // 유리문(짙은 유리 + 문틀) + 얇은 캐노피
    facQ(clear,[[128.6,plazaY(xc)-0.1,zF-0.07],[123.4,plazaY(xc)-0.1,zF-0.07],[123.4,plazaY(xc)+3.0,zF-0.07],[128.6,plazaY(xc)+3.0,zF-0.07]],n,0,2,0,0.4,0.9,[0.7,0.72,0.78]);
    for(const x of [123.4,124.7,126,127.3,128.6])addDetail(beam,[x,plazaY(xc),zF-0.1],[x,plazaY(xc)+3.0,zF-0.1],0.09,AF);
    boxR(SF,xc,plazaY(xc)+3.15,zF-0.95,7.6,0.22,1.9,0,col("#d9dbd8"));}
  // '301 ENGINEERING'(캔버스): 패널 띠 서쪽(정면에서 오른쪽) 위
  {const s=REG.sign301,xl=120.4,xr=111.4,y0=yA-3.35,y1=yA-1.1,K=[1,1,1];
    quad4(SF,[[xl,y0,BZ(xl)-0.07],[xr,y0,BZ(xr)-0.07],[xr,y1,BZ(xr)-0.07],[xl,y1,BZ(xl)-0.07]],nF,[[s[0],s[3]],[s[2],s[3]],[s[2],s[1]],[s[0],s[1]]],[K,K,K,K]);}
  // 옥상 설비·안테나는 반원통 양옆의 밝은 옥상에 있다.
  if(!window.RoofKit?.own("301")){for(const [x,z,h] of [[112.5,1283,7],[115.5,1285,5.5]])addDetail(boxR,x,yA,z,0.3,h,0.3,0,MAST);
  const equipment=col("#bfc4c2");
  boxR(SF,136,yA,1292,6,2.2,5,0,equipment);boxR(SF,116,yA,1314,5.4,2.4,6,0,equipment);
  for(let k=0;k<5;k++)addDetail(boxR,117,yA,1321+k*3,1.4,1.0,1.0,0,GR);
  boxR(SF,136,yA,1340,5,2.6,6,0,equipment);}}

/* ───────── 301 앞 광장, 계단, 경사로, 공학관 보행 계단(따로 메시 1개, 단색 재질) ─────────
   광장: 포디움 정면 앞(z 1268.5 ~ 정면), 바닥은 측량 지반의 횡단경사 plazaY(x). 북쪽 가장자리는 짧은 계단 5단(동쪽) + 서쪽으로 내려가는 경사로(서쪽 길 쪽).
   서쪽 긴 OSM 계단(103.8,1356.4 ~ 101.6,1273.5) 대신: 지형을 따라 평평한 참과 짧은 계단이 번갈아 나오는 계단길(완만한 곳은 긴 참). */
const SITE={X0:103.5,X1:144.6,ZN:1268.5,RUN:1.9,RX:116,PW:1.5};
const aprons=[];
const apronAt=(x,z)=>{
  for(const a of aprons)if(x>=a.x0&&x<=a.x1&&z>=a.z0&&z<=a.z1)return a.y(x,z);
  return null;
};
API.inDoorWalk=(x,z,pad=0)=>{
  if(x>104-pad&&x<137+pad&&z>1494.3-pad&&z<1498.8+pad)return true;
  if(x>108-pad&&x<150+pad&&z>1507-pad&&z<1537+pad)return true;
  if(x>107-pad&&x<154+pad&&Math.abs(z-returnZ302(x))<returnHalf302+pad)return true;
  if(z<1265-pad||z>1477+pad||x<94-pad||x>145+pad)return false;
  if(z<1275+pad)return x>=SITE.X0-pad&&z>=SITE.ZN-SITE.RUN-pad;
  if(Math.abs(z-1384)<=8+pad)return x>=94.7-pad&&x<=107+pad;
  return Math.abs(z-1472.33)<=3.8+pad&&x>=103.4-pad&&x<=106.7+pad;
};
// This frontage has narrow pedestrian flights along the façades. Two OSM
// crossing legs extend into the asphalt. Only their sidewalk ends are stairs.
API.ownsStair=(a,b)=>[a,b].every(([x,z])=>x>=86&&x<=116.1&&z>=1273&&z<=1497);
function buildSite301(hAt,groundRoad,roads){const A=Acc(),U=regUV(REG.plain),up=[0,1,0];
  const PV=[col("#c9c6bf"),col("#bdbab3"),col("#d0cdc6"),col("#b5b2ab")],ST=col("#aeaca6"),STD=col("#8e8c86"),POT=col("#7a5a44"),SHR=col("#4f7a3c");
  const q=(P,n,k)=>quad4(A,P,n,U,Array.isArray(k[0])?k:[k,k,k,k]);const {X0,X1,ZN,RUN,RX}=SITE,D=0.08,py=x=>plazaY(x)+D;
  // 광장 판석(1.5m)
  for(let x=X0;x<X1-1e-6;x+=1.5){const xb=Math.min(X1,x+1.5);const ze=Math.max(FZ(x),FZ(xb))+0.3;for(let z=ZN;z<ze-1e-6;z+=1.5){const zb=Math.min(ze,z+1.5);
    q([[x,py(x),z],[xb,py(xb),z],[xb,py(xb),zb],[x,py(x),zb]],up,PV[hashI(Math.round(x*2),Math.round(z*2),3)%4]);}}
  // 북쪽 짧은 계단(RX ~ X1): 꼭짓점마다 자기 높이차를 5단으로(이음매 없이)
  const N=5,run=RUN/N,gN=x=>hAt(x,ZN-RUN)+.08;
  for(let x=RX;x<X1-1e-6;x+=1.5){const xb=Math.min(X1,x+1.5);const sd=v=>Math.abs(v)<0.05?0.05:v;const ta=py(x),tb=py(xb),da=sd(ta-gN(x)),db=sd(tb-gN(xb));// 길이 광장보다 높으면 계단이 길 쪽으로 올라감
    for(let k=1;k<=N;k++){const za=ZN-(k-1)*run,zb=ZN-k*run,ya0=ta-(k-1)*da/N,yb0=tb-(k-1)*db/N,ya1=ta-k*da/N,yb1=tb-k*db/N,kc=k%2?ST:STD;
      q([[x,ya1,za],[xb,yb1,za],[xb,yb0,za],[x,ya0,za]],[0,0,-1],kc);q([[x,ya1,zb],[xb,yb1,zb],[xb,yb1,za],[x,ya1,za]],up,ST);}}
  for(const [x,sg] of [[RX,-1],[X1,1]]){const t=py(x),g=gN(x)-0.3;q([[x,g,ZN-RUN],[x,g,ZN+0.01],[x,t,ZN+0.01],[x,t,ZN-RUN]],[sg,0,0],STD);}
  // 서쪽 경사로(X0 ~ RX): 서쪽 길 높이에서 광장 높이로 1:7 정도
  const gW=hAt(X0,ZN-1)+D;const rampY=x=>Math.max(hAt(x,ZN-1)+D,gW+(py(RX)-gW)*clamp((x-X0)/(RX-X0),0,1));
  for(let x=X0;x<RX-1e-6;x+=1.25){const xb=Math.min(RX,x+1.25);const ya=rampY(x),yb=rampY(xb);
    q([[x,ya,ZN-RUN],[xb,yb,ZN-RUN],[xb,yb,ZN],[x,ya,ZN]],up,PV[(Math.round(x)%2)+1]);
    q([[x,hAt(x,ZN-RUN)-0.3,ZN-RUN],[xb,hAt(xb,ZN-RUN)-0.3,ZN-RUN],[xb,yb,ZN-RUN],[x,ya,ZN-RUN]],[0,0,-1],STD);
    if(py(x)-ya>0.02||py(xb)-yb>0.02)q([[x,ya,ZN],[xb,yb,ZN],[xb,py(xb),ZN],[x,py(x),ZN]],[0,0,-1],ST);}
  // 광장 서쪽, 동쪽 옆면(지면까지)
  q([[X0,hAt(X0,ZN-RUN)-0.3,ZN-RUN],[X0,hAt(X0,1273.8)-0.3,1273.8],[X0,py(X0),1273.8],[X0,rampY(X0),ZN-RUN]],[-1,0,0],STD);
  q([[X1,hAt(X1,ZN)-0.3,ZN],[X1,hAt(X1,1273.6)-0.3,1273.6],[X1,py(X1),1273.6],[X1,py(X1),ZN]],[1,0,0],STD);
  // 화분(정면 사진: 입구 양옆 갈색 네모 화분) + 동쪽 끝 화단
  for(const [x,z] of [[121.4,1271.3],[130.6,1271.3],[113.5,1270.6],[138.5,1270.6]]){const y=py(x);boxR(A,x,y,z,1.1,0.8,1.1,0,POT);boxR(A,x,y+0.8,z,0.95,0.45,0.95,0,SHR);boxR(A,x,y+1.2,z,0.55,0.4,0.55,Math.PI/4,SHR.map(v=>v*1.1));}
  {const x=142.2,y=py(x);boxR(A,x,Math.min(y,hAt(x,1268))-0.2,1268.6,4.6,Math.max(0.8,y-hAt(x,1268)+0.8),3.4,0,ST);boxR(A,x,Math.max(y,hAt(x,1268))+0.55,1268.6,4.3,0.25,3.1,0,SHR);}
  const flights=[];
  let treads=0;
  for(const road of roads){
    if(road.t!=="steps"||road.tu)continue;
    for(let j=1;j<road.p.length;j++){
      const a=road.p[j-1],b=road.p[j];
      if(!API.ownsStair(a,b)||Math.min(a[0],b[0])<94)continue;
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
      const half=len>75?SITE.PW:1.22;
      const point=(t,side)=>[a[0]+dx*t-dz*side,a[1]+dz*t+dx*side];
      const floor=t=>{
        const p=point(t,0);
        const level=apronAt(...p);
        if(level!=null)return level;
        return Math.max(...[-half,0,half].map(k=>groundRoad(...point(t,k))))+.095;
      };
      // 16 cm risers, sampled along the actual grade. A long gentle stretch
      // stays a landing. Both uphill and downhill flights have closed risers.
      const root=floor(0),rows=[];
      const n=Math.ceil(len/.34);
      const levels=Array.from({length:n},(_,i)=>Math.round((floor(len*(i+.5)/n)-root)/.16));
      // A curb or lateral crown in the road profile must not produce a triple riser.
      for(let i=1;i<n;i++)levels[i]=Math.max(levels[i],levels[i-1]-1);
      for(let i=n-2;i>=0;i--)levels[i]=Math.max(levels[i],levels[i+1]-1);
      for(let i=0;i<n;i++){
        const t0=len*i/n,t1=len*(i+1)/n,mid=(t0+t1)/2;
        if(apronAt(...point(mid,0))!=null)continue;
        const y=root+.16*levels[i];
        const old=rows[rows.length-1];
        if(old&&old.y===y&&Math.abs(old.end-t0)<.001)old.end=t1;
        else rows.push({start:t0,end:t1,y});
      }
      for(let k=0;k<rows.length;k++){
        const {start,end,y}=rows[k],prev=rows[k-1];
        const vertex=(t,w)=>{const [x,z]=point(t,w);return [x,y,z];};
        q([vertex(start,-half),vertex(start,half),vertex(end,half),vertex(end,-half)],up,k%2?ST:STD);
        if(prev&&Math.abs(start-prev.end)<.001){
          const lo=vertex(start,-half),hi=vertex(start,half);
          q([lo,hi,[hi[0],prev.y,hi[2]],[lo[0],prev.y,lo[2]]],y>prev.y?[-dx,0,-dz]:[dx,0,dz],STD);
        }
        for(const sign of [-1,1]){
          for(let t=start;t<end-.0001;t+=1){
            const a=vertex(t,sign*half),b=vertex(Math.min(end,t+1),sign*half);
            q([a,b,[b[0],hAt(b[0],b[2])-.15,b[2]],[a[0],hAt(a[0],a[2])-.15,a[2]]],[-dz*sign,0,dx*sign],STD);
          }
        }
      }
      if(!rows.length)continue;
      treads+=rows.length;
      flights.push({a,dx,dz,len,half,rows});
      let tip;
      const count=Math.max(1,Math.ceil((len-.5)/2.7));
      for(let i=0;i<=count;i++){
        const t=.25+(len-.5)*i/count,r=rows.find(r=>t>=r.start&&t<=r.end);
        if(!r){tip=null;continue;}
        const [x,z]=point(t,half-.14),next=[x,r.y+.96,z];
        beam(A,[x,r.y-.035,z],next,.064,STD);
        if(tip)beam(A,tip,next,.065,STD);
        tip=next;
      }
    }
  }
  const surf=(x,z)=>{
    if(x<85||x>146||z<1266||z>1498)return null;
    const apron=apronAt(x,z);if(apron!=null)return apron;
    if(x>=X0&&x<=X1&&z>=ZN&&z<=FZ(x)+0.2)return py(x);
    if(z>=ZN-RUN&&z<ZN&&x>=X0&&x<=X1){if(x<RX)return rampY(x);const k=Math.min(N,Math.ceil((ZN-z)/run-1e-6));const dd=py(x)-gN(x),d=Math.abs(dd)<0.05?0.05:dd;return py(x)-k*d/N;}
    for(const f of flights){
      const tx=x-f.a[0],tz=z-f.a[1],t=tx*f.dx+tz*f.dz;
      if(t<0||t>f.len||Math.abs(tz*f.dx-tx*f.dz)>f.half)continue;
      const r=f.rows.find(row=>t>=row.start&&t<=row.end);if(r)return r.y;
    }
    return null;
  };
  return {geo:toGeo([[A,0]]),surf,stats:{tris:A.indices.length/3,treads,flights:flights.length,plazaDatum}};}

// The 302 brace spans an opening in the west wall. Insert the two reveals and
// recessed glazing into its perimeter so every floor band stops at the opening.
function atrium302(body,hAt){
  const a=body.p[0],b=body.p[3],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const north=lerp2(a,b,.35-4/length),south=lerp2(a,b,.35+4/length);
  const depth=3.5,westStep=lerp2(a,b,.145),eastStep=lerp2(body.p[1],body.p[2],.145);
  // Five ordinary window ribbons sit between the glazed lobby and the roof grid.
  // The entrance sets their common datum even where the hillside falls away.
  const entry=lerp2(a,b,.62),lobby=hAt(...entry)+3.5;
  const pitch=(body.topY-lobby)/6.5,ribbonTop=lobby+5*pitch;
  return {north,south,depth,westStep,eastStep,entry,lobby,pitch,ribbonTop,perimeter:[...body.p,south,[south[0]+depth,south[1]],[north[0]+depth,north[1]],north]};
}
/* ───────── 건물 짓기 ─────────
   SF: 공통 실루엣, F: 외벽 아틀라스. 가까운 거리의 추가 부재는 동별로 예약한다. */
function buildDong(d,hAt){const F=Acc(),SF=Acc(),clear=Acc(),jobs=[];
  const addDetail=(fn,...args)=>jobs.push([fn,args]);
  let mi=0;const info={},opening=d==="302"?atrium302(MASS[d][0],hAt):null;
  for(const m of MASS[d]){mi++;if(d==="301"){info[m.id]=m;continue;}const atrium=m.id==="body"?opening:null,p=atrium?atrium.perimeter:m.p,c0=cen(m.p);
    const edges=p.map((a,i)=>({a,b:p[(i+1)%p.length],i}));
    if(atrium){
      // The roof plan and the north 302 sign both show a lower terrace across
      // the north end. Keep the other footprint edges and game doorway fixed.
      edges[0].terrace=true;
      edges.push({a:p[1],b:atrium.eastStep,i:1,terrace:true},{a:atrium.westStep,b:p[0],i:7,terrace:true});
      edges[1].a=atrium.eastStep;edges[7].b=atrium.westStep;
    }
    for(const {a,b,i,terrace} of edges){
      const wallTop=m.wallTop-(terrace?2*FLOOR:0);
      const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<0.3)continue;
      let n=[dz/L,0,-dx/L];const mid=lerp2(a,b,0.5);if(!atrium&&n[0]*(mid[0]-c0[0])+n[2]*(mid[1]-c0[1])<0)n=n.map(v=>-v);
      const reveal=atrium&&i>=4&&i<=6,westRibbon=atrium&&!terrace&&(i===3||i===7);
      let A0=a,B0=b;if(dx*n[2]+dz*(-n[0])<0){A0=b;B0=a;}// 바깥에서 볼 때 왼쪽 → 오른쪽
      const wallBase=atrium&&i===2?MASS["302"][1].soffit:m.soffit;
      const top=westRibbon?m.topY:wallTop,nc=Math.max(1,Math.round(L/TILE));
      const bayEnds=Array.from({length:nc+1},(_,j)=>{
        const q=lerp2(A0,B0,j/nc);
        return {q,grade:hAt(...q),base:wallBase??lowG(hAt,...q,n)-1.5};
      });
      const low=Math.min(...bayEnds.map(end=>end.base)),levels=[];
      const level=(bottom,upper,panel,skin,panes)=>{
        if(upper>low&&bottom<top)levels.push({bottom,hi:Math.min(top,upper),glass:bottom+panel,skin,panes});
      };
      if(atrium){
        const {lobby,pitch,ribbonTop}=atrium;
        if(reveal){
          // Fine glazing stays visible behind the X all the way to the canopy.
          for(let y=m.topY;y>low;y-=pitch)level(y-pitch,y,0,2,4);
        }else{
          if(lobby>low)level(low,lobby,0,2,1);
          for(let row=0;row<5;row++){
            const y=lobby+row*pitch;
            level(y,y+pitch,.45*pitch,1,3);
          }
          level(ribbonTop,m.topY,.4*pitch,2,5);
        }
      }else for(let y=top;y>low;y-=FLOOR)level(y-FLOOR,y,0,m.skin,4);

      const ribbon=atrium&&!reveal,band=col(ribbon?'#d6dadb':'#91a2ad'),frame=col(ribbon?'#47535a':'#3c4e5d');
      const tint=reveal?(i===5?[.68,.78,.83]:[.35,.46,.50]):[1,1,1];
      const brightness=.95+(hashI(mi,i,7)%8)/100;
      addDetail(mullions,A0,B0,n,nc*TBAYS,top,q=>wallBase??lowG(hAt,...q,n)-.8,frame);
      for(let j=0;j<nc;j++){
        const {q:a,grade:ga,base:ba}=bayEnds[j],{q:b,grade:gb,base:bb}=bayEnds[j+1];
        const base=Math.min(ba,bb),ao=(y,g)=>tint.map(c=>c*brightness*(.72+.28*clamp((y-g)/4.5,0,1)));
        for(const [r,{glass,hi,skin}] of levels.entries()){
          const lo=Math.max(base,glass);if(hi<=lo)continue;
          const hash=hashI(mi*31+i,j,r),mirror=(hash>>4)&1;
          const pane=[[a[0],lo,a[1]],[b[0],lo,b[1]],[b[0],hi,b[1]],[a[0],hi,a[1]]];
          facQ(F,pane,n,skin,hash%ROWS,mirror,1-mirror,skin===1?.52:.99,[ao(lo,ga),ao(lo,gb),ao(hi,gb),ao(hi,ga)]);
        }
        const o=.06,pk=col("#6e6c67");
        if(wallBase==null)quad4(SF,[[a[0]+n[0]*o,base,a[1]+n[2]*o],[b[0]+n[0]*o,base,b[1]+n[2]*o],[b[0]+n[0]*o,gb+.7,b[1]+n[2]*o],[a[0]+n[0]*o,ga+.7,a[1]+n[2]*o]],n,regUV(REG.plain),[pk,pk,pk,pk]);
      }
      for(const {bottom,hi,glass,panes} of levels){
        const base=Math.max(low,bottom),lip=Math.min(glass,hi),out=ribbon?.21:.115;
        if(lip>base){
          metalBand(SF,A0,B0,n,base,lip,out,band);
          addDetail(metalBand,A0,B0,n,Math.max(base,lip-.018),lip+.035,out+.025,frame);
          if(ribbon){
            const seam=col("#989fa3"),mid=(base+lip)/2;
            addDetail(metalBand,A0,B0,n,mid-.018,mid+.018,out+.01,seam);
            const divisions=Math.round(L/3.2);
            for(let j=1;j<divisions;j++){
              const at=(delta,y)=>{const q=lerp2(A0,B0,j/divisions+delta/L);return [q[0]+n[0]*(out+.014),y,q[1]+n[2]*(out+.014)];};
              addDetail(quad4,[at(-.019,base),at(.019,base),at(.019,lip),at(-.019,lip)],n,regUV(REG.plain),[seam,seam,seam,seam]);
            }
          }
        }
        for(let row=reveal||!atrium?0:1;row<panes;row++){
          const rail=glass+(hi-glass)*row/panes;
          if(rail>low&&rail<hi)addDetail(metalBand,A0,B0,n,rail-.029,rail+.029,.075,frame);
        }
      }
      // 2) 세로 멀리언 핀(입체): 301 탑은 3.2m 마다 가는 밝은 핀, 302 큐브는 약 10m 마다 굵은 짙은 기둥(길 사진 오른쪽 탑의 세로 분절)
      // 302 큐브 넓은 면에는 층마다 열린 어두운 칸이 세로로 이어진 줄이 둘셋 있다(카카오 로드뷰 1213023411)
      if(m.slots&&L>20){const dark=col("#1b2328"),beamK=col("#4a5963"),w=1.35;
        for(let k=0;k<m.slots;k++){const t=(k+.62)/m.slots,qa=lerp2(A0,B0,t-w/2/L),qb=lerp2(A0,B0,t+w/2/L);
          for(let y=top;y-FLOOR>=(m.soffit??low)-.01;y-=FLOOR){
            const P=(q,yy)=>[q[0]+n[0]*.035,yy,q[1]+n[2]*.035];
            quad4(SF,[P(qa,y-FLOOR+.62),P(qb,y-FLOOR+.62),P(qb,y-.10),P(qa,y-.10)],n,regUV(REG.plain),[dark,dark,dark,dark]);
            metalBand(SF,qa,qb,n,y-FLOOR+.10,y-FLOOR+.62,.16,beamK);
          }}}
      if(m.id==="tower"||m.fins){const step=m.fins||3.2,nf=Math.max(1,Math.round(L/step)),wd=m.fins?0.7:0.22,dp=m.fins?0.55:0.3,fk=col(m.fins?"#27313a":"#8c979c");
        const ry=Math.atan2(n[0],n[2]);
        for(let j=0;j<=nf;j++){const q=lerp2(A0,B0,j/nf),g=m.soffit!=null?m.soffit+1:hAt(q[0],q[1]);const ww=(j===0||j===nf)?wd*1.4:wd;
          boxR(SF,q[0]+n[0]*dp/2,g-1,q[1]+n[2]*dp/2,ww,wallTop-g+1+(m.rim==="dark"?0.6:0),dp,ry,fk);}}
      // 3) 테두리: 흰 파라펫 / 302 큐브는 얇은 짙은 갓 / 301 탑은 트러스 왕관(아래 따로)
      if(westRibbon)metalBand(SF,A0,B0,n,top-.09,top,.06,col("#74848b"));
      else if(!reveal&&m.rim!=="truss"){const rk=col(terrace?"#8d9295":m.rim==="dark"?"#5c6870":"#eeeeea"),rk2=rk.map(v=>v*0.82),hh=terrace?FLOOR*.48:m.rim==="dark"?0.6:PARA,y0=wallTop,y1=wallTop+hh,o=0.05;
        const Po=[[A0[0]+n[0]*o,y0,A0[1]+n[2]*o],[B0[0]+n[0]*o,y0,B0[1]+n[2]*o],[B0[0]+n[0]*o,y1,B0[1]+n[2]*o],[A0[0]+n[0]*o,y1,A0[1]+n[2]*o]];
        quad4(SF,Po,n,regUV(REG.plain),[rk,rk,rk,rk]);const ti=0.35,Pi=[[B0[0]-n[0]*ti,y0,B0[1]-n[2]*ti],[A0[0]-n[0]*ti,y0,A0[1]-n[2]*ti],[A0[0]-n[0]*ti,y1,A0[1]-n[2]*ti],[B0[0]-n[0]*ti,y1,B0[1]-n[2]*ti]];
        quad4(SF,Pi,n.map(v=>-v),regUV(REG.plain),[rk2,rk2,rk2,rk2]);quad4(SF,[Po[3],Po[2],[Pi[0][0],y1,Pi[0][2]],[Pi[1][0],y1,Pi[1][2]]],[0,1,0],regUV(REG.plain),[rk,rk,rk,rk]);}}
    if(atrium){
      const w=atrium.westStep,e=atrium.eastStep,low=m.wallTop-2*FLOOR+.10;
      capUp(SF,[m.p[0],m.p[1],e,w],low,col("#aaa8a1"));
      capUp(SF,[w,e,m.p[2],m.p[3]],m.wallTop+.10,col(m.roof));
      const n=[0,0,-1],frame=col("#46545e");
      for(let j=0;j<3;j++)facPanel(F,lerp2(w,e,j/3),lerp2(w,e,(j+1)/3),low,m.topY,n,0,2,null,j);
      addDetail(mullions,w,e,n,24,m.topY,()=>low,frame);
      metalBand(SF,w,e,n,m.topY-.1,m.topY,.05,frame);
    }else capUp(SF,m.p,m.wallTop+.1,col(m.roof));
    info[m.id]=m;}
  /* ───── 옥상 설비, 표식(사진 기준) ───── */
  const WH=col("#eeeeea"),TW=col("#f4f4f1"),GR=col("#a9adae"),MAST=col("#c9ccce"),G1=col("#3f9a66");
  const ryOf=m=>Math.atan2(m.p[1][0]-m.p[0][0],m.p[1][1]-m.p[0][1])-Math.PI/2;
  // The 301 west entrance photographed in August 2026 has glazing sloping back to
  // the tower, a lettered lintel, round posts and a brick forecourt at pavement level.
  const entry=(xw,zc,edge)=>{
    const tower=d==="301",half=tower?8.0:3.8,depth=tower?4.4:2.4,outer=xw-depth;
    // Match both edges of the pavement to the ground. All cells use the same four
    // corner heights for the mesh and for walking, also at the edge of the public footpath.
    const bottom=window.Roads?.surfaceH||hAt, ground=hAt;
    const g=Math.max(ground(xw,zc-half),ground(xw,zc),ground(xw,zc+half))+.13;
    const levels=Array.from({length:Math.ceil(half*2)+1},(_,i)=>{
      const z=zc-half+i*2*half/Math.ceil(half*2);
      return [z,bottom(edge,z)+.025,bottom(edge-.75,z)+.018];
    });
    // Fit the flank of each forecourt to the crossing footpath as well. Sample
    // before registering the apron so its walking height cannot call itself.
    const span=xw-edge,segments=Math.ceil(span);
    const flanks=[-1,1].map(sign=>Array.from({length:segments+1},(_,i)=>
      bottom(edge+span*i/segments,zc+sign*(half+.07))+.025));
    const floorAt=(x,z)=>{
      const v=clamp((z-zc+half)/(2*half)*(levels.length-1),0,levels.length-1),k=Math.min(levels.length-2,Math.floor(v));
      const front=levels[k][1]+(levels[k+1][1]-levels[k][1])*(v-k);
      if(x<edge){
        const curb=levels[k][2]+(levels[k+1][2]-levels[k][2])*(v-k);
        return curb+(front-curb)*clamp((x-edge+.75)/.75,0,1);
      }
      const u=clamp((x-edge)/span,0,1),paving=front+(g-front)*u;
      const blend=clamp((Math.abs(z-zc)-half+2)/2,0,1);
      if(!blend)return paving;
      const flank=flanks[z<zc?0:1],at=u*segments,j=Math.min(segments-1,Math.floor(at));
      const path=flank[j]+(flank[j+1]-flank[j])*(at-j);
      return paving+(path-paving)*blend;
    };
    aprons.push({x0:edge-.75,x1:xw,z0:zc-half,z1:zc+half,y:floorAt});
    const K=col("#596365"),sill=col("#949b99"),glassTint=[.74,.94,.92];
    const uv=regUV(REG.plain),quad=(acc,pts,n,k)=>quad4(acc,pts,n,uv,[k,k,k,k]);
    const paving=["#bd9c8c","#c8a898","#b89383","#c2a293"].map(col);// 카카오 로드뷰 1213023433: 분홍 기가 도는 벽돌
    for(let j=1;j<levels.length;j++){
      const za=levels[j-1][0],zb=levels[j][0];
      const lip=edge-.75;
      quad(SF,[[lip,floorAt(lip,za),za],[lip,floorAt(lip,zb),zb],[edge,floorAt(edge,zb),zb],[edge,floorAt(edge,za),za]],[0,1,0],sill);
      quad(SF,[[lip,ground(lip,za)-.19,za],[lip,ground(lip,zb)-.19,zb],[lip,floorAt(lip,zb),zb],[lip,floorAt(lip,za),za]],[-1,0,0],sill);
      for(let x=edge;x<xw-.001;){
        const xb=Math.min(xw,x+1-(x===edge&&j%2?.5:0));
        quad(SF,[[x,floorAt(x,za),za],[x,floorAt(x,zb),zb],[xb,floorAt(xb,zb),zb],[xb,floorAt(xb,za),za]],[0,1,0],paving[(j+Math.floor(x*2))%4]);x=xb;
      }
    }
    for(const z of [zc-half,zc+half]){
      const n=[0,0,Math.sign(z-zc)];
      for(let x=edge-.75;x<xw-.001;x+=1){
        const xb=Math.min(xw,x+1);
        quad(SF,[[x,ground(x,z)-.16,z],[xb,ground(xb,z)-.16,z],[xb,floorAt(xb,z),z],[x,floorAt(x,z),z]],n,sill);
      }
    }
    // A shadowed vestibule reads through the door lights. Split each double
    // door at the meeting stile and place the handles on opposite leaves.
    const glassBack=col("#3c4a4c"),alum=col("#a0aaac"),dark=col("#4e5d61");
    const light=col("#74918e"),deep=col("#415b5c");
    const plane=(x,y0,y1,za,zb,k)=>quad(SF,[[x,y0,za],[x,y0,zb],[x,y1,zb],[x,y1,za]],[-1,0,0],k);
    plane(xw-.26,g,g+3.35,zc-half,zc+half,glassBack);
    for(let i=0;i<8;i++){
      const za=zc-half+2*half*i/8,zb=zc-half+2*half*(i+1)/8,mid=(za+zb)/2;
      const opening=i>=2&&i<=5;
      plane(xw-.28,g+.16,g+2.46,za+.065,zb-.065,opening?deep:light);
      plane(xw-.28,g+2.53,g+3.24,za+.055,zb-.055,light);
      addDetail(boxR,xw-.32,g,za,.13,3.28,.075,0,alum);
      if(opening){
        addDetail(boxR,xw-.34,g+.03,mid,.10,.13,zb-za-.06,0,alum);
        addDetail(boxR,xw-.34,g+.05,mid,.10,2.4,.075,0,alum);
        for(const zz of [mid-.13,mid+.13])addDetail(boxR,xw-.44,g+.89,zz,.075,.52,.045,0,alum);
      }
    }
    for(const y of [g+2.48,g+3.28])boxR(SF,xw-.32,y,zc,.13,.08,2*half,0,dark);
    boxR(SF,outer,g+2.97,zc,.25,.55,2*half,0,K);
    for(const z of [zc-half+.3,zc+half-.3]){const y=floorAt(outer,z);
      cyl(SF,outer,y,z,.21,g+3.1-y,12,K);
    }
    const high=tower?6.3:3.85,low=3.5,n=[-.6,.8,0],bays=tower?8:5;
    for(let i=0;i<bays;i++){
      const za=zc-half+2*half*i/bays,zb=zc-half+2*half*(i+1)/bays;
      const pane=[[outer,g+low,za],[outer,g+low,zb],[xw,g+high,zb],[xw,g+high,za]];
      facQ(clear,pane,n,3,5,0,.24,1,glassTint);
      beam(SF,pane[0],pane[3],.075,sill);
      if(i===bays-1)beam(SF,pane[1],pane[2],.075,sill);
    }
    for(const u of [0,.5,1]){const x=outer+depth*u,y=g+low+(high-low)*u;
      beam(SF,[x,y,zc-half],[x,y,zc+half],.10,sill);}
    if(tower){
      const uvSign=regUV(REG.entry301),w=.53*(REG.entry301[2]-REG.entry301[0])/(REG.entry301[3]-REG.entry301[1]);
      const pts=[[outer-.132,g+2.99,zc-w/2],[outer-.132,g+2.99,zc+w/2],[outer-.132,g+3.52,zc+w/2],[outer-.132,g+3.52,zc-w/2]];
      quad4(SF,pts,[-1,0,0],uvSign,[[1,1,1],[1,1,1],[1,1,1],[1,1,1]]);
    }
  };
  // 302동 서쪽 소나무 비탈 발치와 300동 앞 비탈의 자연석(카카오 로드뷰 1213023411, 1213023465)
  const rocks=d==="302"?[[100.5,1456.5,1.5,.9],[100.4,1461,1.1,.6],[100.7,1466,1.9,1.1],[100.6,1469.2,1,.6],[101,1474.6,1.6,.9],[101.1,1480,2.2,1.2],[101.2,1484.4,1.1,.7],[101.4,1489.8,1.8,1],[101.7,1494,1.2,.7],[102.8,1499.6,2,1.1],[103,1503.5,1.4,.8]]:
    [[125.6,1227.6,1.7,.9],[124.4,1230.6,1.2,.7],[122.7,1233,2.1,1.1],[121,1236.6,1.4,.8],[119.4,1239.6,2.3,1.2],[118,1243,1.3,.8],[116.6,1246,1.9,1],[115,1249.6,1.4,.8],[127.6,1230.2,1.5,.9],[125.2,1238.4,1.6,1]];
  rocks.forEach(([x,z,w,h],i)=>boulder(SF,x,z,w,h,Math.min(hAt(x,z),hAt(x-.5,z),hAt(x+.5,z)),i+(d==="302"?1:40)));
  if(d==="301"){
    build301(F,addDetail,SF,clear,hAt,info,entry);
    const y=apronAt(97.4,1380.3)??hAt(97.4,1380.3);
    boxR(SF,97.4,y-.1,1380.3,.95,.56,2.1,0,col("#cfccc4"));boxR(SF,97.4,y+.42,1380.3,.75,.06,1.9,0,col("#5b4a3a"));
    boulder(SF,97.4,1380.3,2.1,1.15,y+.30,77,[.40,.80,.27]);
  }
  if(d==="302"){const b=info.body,bt=b.wallTop,by=bt+0.1,bc=cen(b.p),ry=ryOf(b);
    // 본체 옥상: 동쪽 긴 초록 지붕, 흰 냉각탑 3, 설비실, 실외기 무리(항공 사진)
    boxR(SF,bc[0]+14,by,bc[1]+1.7,5,1.6,44.5,ry,G1,REG.rib);if(!window.RoofKit?.own("302")){
    for(let k=0;k<3;k++)cyl(SF,bc[0]+6.5,by,bc[1]+10+k*6,2.2,2.6,10,WH);
    boxR(SF,bc[0]+4,by,bc[1]-17,9,3.4,7,ry,col("#d5d6d2"));
    for(let r=0;r<4;r++)for(let k=0;k<7;k++)addDetail(boxR,bc[0]-14+r*3.2,by,bc[1]-22+k*6.2,1.5,1.0,1.1,ry,r%2?GR:WH);}
    // 큐브 옥상: 짙은 설비실, 안테나 3
    const h=info.head,hy=h.wallTop+0.1,hc=cen(h.p);boxR(SF,hc[0]+3,hy,hc[1]-1,18,4.0,13,ryOf(h),col("#4a555c"));boxR(SF,hc[0]+3,hy+4.0,hc[1]-1,17,0.3,12,ryOf(h),col("#8d969b"));
    if(!window.RoofKit?.own("302"))for(const [ox,oz,hh] of [[-14,-9,8],[-14,9,6],[16,10,10]])addDetail(boxR,hc[0]+ox,hy,hc[1]+oz,0.28,hh,0.28,0,MAST);
    // The X is flush with the street-facing opening. Its back and side glazing
    // are part of the indented perimeter, not a pane painted behind the brace.
    const a=b.p[0],c=b.p[3],{north:left,south:right,ribbonTop,pitch}=opening;
    const zc=(left[1]+right[1])/2,xw=(left[0]+right[0])/2,n=[-1,0,0];
    const front=[[left[0]-.06,left[1]+.19],[right[0]-.06,right[1]-.19]];
    const yB=ribbonTop-1.08*pitch,yT=yB+1.92*pitch,steel=col("#cc6f80"),edge=col("#563e45");
    const point=(q,y)=>[q[0],y,q[1]];
    for(const y of [yT,yB])beam(SF,point(front[0],y),point(front[1],y),.40,steel);
    for(const q of front)beam(SF,point(q,yB),point(q,yT),.40,steel);
    beam(SF,point(front[0],yB),point(front[1],yT),.35,steel);
    beam(SF,point(front[0],yT),point(front[1],yB),.35,steel);
    const roof=b.topY;
    const at=(q,x,y)=>[q[0]+x,y,q[1]];
    facQ(F,[at(left,0,yT+.20),at(right,0,yT+.20),at(right,0,roof),at(left,0,roof)],n,2,2,0,1,.83);
    addDetail(mullions,left,right,n,5,roof,()=>yT+.20,col("#44535f"));
    for(let row=1;row<5;row++){
      const y=roof-row*(roof-ribbonTop-.4*pitch)/5;
      if(y>yT+.20)addDetail(metalBand,left,right,n,y-.03,y+.03,.075,col("#44535f"));
    }
    metalBand(SF,left,right,n,roof-.09,roof,.06,col("#74848b"));
    const soffitUV=regUV(REG.plain);
    quad4(SF,[at(left,0,yT+.19),at(right,0,yT+.19),at(right,opening.depth,yT+.19),at(left,opening.depth,yT+.19)],[0,-1,0],soffitUV,[edge,edge,edge,edge]);
    // A sloping green glazed canopy bridges the recessed window and forecourt.
    const high=ribbonTop-3.55*pitch,sill=high-.70*pitch,outer=-2.15;
    const fall=high-sill,run=opening.depth-outer,slope=Math.hypot(fall,run);
    const glassTint=[.56,.83,.79],sash=col("#668783");
    for(let j=0;j<5;j++){
      const p=lerp2(left,right,j/5),q=lerp2(left,right,(j+1)/5);
      const pane=[at(p,outer,sill),at(q,outer,sill),at(q,opening.depth,high),at(p,opening.depth,high)];
      facQ(clear,pane,[-fall/slope,run/slope,0],3,5,j/8,(j+1)/8,1,glassTint);
      beam(SF,pane[0],pane[3],.085,sash);
      if(j===4)beam(SF,pane[1],pane[2],.085,sash);
    }
    for(const u of [0,.5,1]){
      const offset=outer+(opening.depth-outer)*u,y=sill+(high-sill)*u;
      beam(SF,at(left,offset,y),at(right,offset,y),.11,sash);
    }
    API.xbox={x:xw-.06,y:(yT+yB)/2,z:zc};
    // University photograph shows white digits and a red English inscription.
    {const yS=bt-2*FLOOR+.12,hS=1.55,zL=a[1]+1.2,zR=zL+hS*4;
      const signX=z=>lerp2(a,c,(z-a[1])/(c[1]-a[1]))[0]-.255,K=[1,1,1];
      quad4(SF,[[signX(zL),yS,zL],[signX(zR),yS,zR],[signX(zR),yS+hS,zR],[signX(zL),yS+hS,zL]],n,regUV(REG.sign),[K,K,K,K]);}
    // Slatted shade just above the number, visible on the north terrace in the
    // campus map photograph and the university's aerial view of 13 May 2024.
    const deck=bt-2*FLOOR+.10,shade=col("#9e7d66");
    for(const x of [108.0,111.1]){
      for(const z of [1435.4,1441.5])boxR(SF,x,deck,z,.10,2.52,.10,0,shade);
      boxR(SF,x,deck+2.46,1438.45,.13,.13,6.55,0,shade);
    }
    for(let j=0;j<13;j++)addDetail(boxR,109.55,deck+2.58,1435.25+j*.53,3.6,.10,.22,0,shade);
    // 본체 서쪽 1층 출입구, 큐브 서쪽 캐노피
    entry(opening.entry[0]+.06,opening.entry[1],103.4);
    // Underside of the first suspended floor, perimeter columns and return lobby.
    // The mapped footway reaches the south wall of the long wing at [127.7,1495.8].
    // Recess the ground floor here so its window rails cannot cross the door approach.
    const neck=info.neck,slab=neck.soffit,stone=col("#b8b8ae"),tile=regUV(REG.plain);
    const west=neck.p[0][0],east=neck.p[2][0],south=neck.p[2][1];
    const westBody=b.p[3][0],eastBody=b.p[2][0],doorX=127.7,doorHalf=1.05;
    const back=x=>southEdge302(x)-recess302,outerEdge=x=>southEdge302(x)+.32;
    const side=(x,y)=>[x,y,back(x)];
    const face=(points,n,color)=>quad4(SF,points,n,tile,Array(4).fill(color));
    const floor=window.Roads?.surfaceH||hAt,threshold=floor(doorX,back(doorX));
    const doorTop=threshold+2.62;
    for(const [xl,xr,lo] of [[westBody,doorX-doorHalf,null],[doorX-doorHalf,doorX+doorHalf,doorTop],[doorX+doorHalf,eastBody,null]]){
      face([side(xl,lo??hAt(xl,back(xl))-.55),side(xr,lo??hAt(xr,back(xr))-.55),
        side(xr,slab),side(xl,slab)],[0,0,1],stone);
    }
    face([side(westBody,slab),side(eastBody,slab),[eastBody,slab,outerEdge(eastBody)],[westBody,slab,outerEdge(westBody)]],[0,-1,0],stone);
    const chrome=col("#57666b"),glassColor=[.72,.88,.88];
    const pane=[[doorX-doorHalf,threshold-.2,back(doorX-doorHalf)],[doorX+doorHalf,threshold-.2,back(doorX+doorHalf)],
      [doorX+doorHalf,doorTop,back(doorX+doorHalf)],[doorX-doorHalf,doorTop,back(doorX-doorHalf)]];
    facQ(F,pane,[0,0,1],2,2,.15,.72,1,glassColor);
    for(const x of [doorX-doorHalf,doorX,doorX+doorHalf])addDetail(boxR,x,threshold-.15,back(x)+.035,.075,doorTop-threshold+.15,.075,0,chrome);
    // Leave the north side of the passage open for pedestrians and the center for cars.
    const foot=[[west,south],[east,south],[east,returnZ302(east)+returnHalf302],[west,returnZ302(west)+returnHalf302]];
    for(let j=0;j<foot.length;j++){
      const a=foot[j],p=foot[(j+1)%foot.length],len=Math.hypot(p[0]-a[0],p[1]-a[1]);
      const n=[-(p[1]-a[1])/len,0,(p[0]-a[0])/len];
      face([[a[0],hAt(...a)-.3,a[1]],[p[0],hAt(...p)-.3,p[1]],[p[0],slab,p[1]],[a[0],slab,a[1]]],n,stone);
    }
    for(const [x,z] of linkPosts302){const base=hAt(x,z)-.22;boxR(SF,x,base,z,.5,slab-base,.5,0,stone);}
    quad4(SF,neck.p.map(([x,z])=>[x,slab,z]),[0,-1,0],tile,Array(4).fill(stone));
    for(const x of [west+.6,(west+east)/2,east-.6]){
      const z=returnZ302(x);addDetail(boxR,x,slab-.08,z,.19,.08,1.65,0,WH);
    }
    const ceiling=h.soffit,station=col("#dedfdb"),beige=col("#b5b2aa"),yellow=col("#d7aa39"),charcoal=col("#404448");
    const uv=regUV(REG.plain);
    quad4(SF,h.p.map(([x,z])=>[x,ceiling,z]),[0,-1,0],uv,Array(4).fill(beige));
    const floorPoint=(u,v)=>{
      const front=lerp2(h.p[0],h.p[1],u),rear=lerp2(h.p[3],h.p[2],u),q=lerp2(front,rear,v);
      return [q[0],hAt(...q)+.035,q[1]];
    };
    const concrete=col("#878882");
    for(let row=0;row<16;row++)for(let bay=0;bay<21;bay++){
      const l=bay/21,r=(bay+1)/21,a=row/16,b=(row+1)/16;
      quad4(SF,[floorPoint(l,a),floorPoint(r,a),floorPoint(r,b),floorPoint(l,b)],[0,1,0],uv,Array(4).fill(concrete));
    }
    for(let i=0;i<h.p.length;i++){
      const a=h.p[i],b=h.p[(i+1)%h.p.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      metalBand(SF,a,b,[(b[1]-a[1])/length,0,(a[0]-b[0])/length],ceiling,ceiling+.24,.11,charcoal);
    }
    for(const [x,z] of columns302){
      const floor=hAt(x,z)-.14;if(floor>=ceiling)continue;
      boxR(SF,x,floor,z,.92,ceiling-floor,.92,0,station);
      addDetail(boxR,x,floor+.17,z,.94,.43,.94,0,charcoal);
      addDetail(boxR,x,floor+.62,z,.95,.13,.95,0,yellow);
    }
    for(const x of [110.2,119.7,129.2,138.7,148]){
      boxR(SF,x,ceiling-.22,1522.8,.61,.23,27.5,0,beige);
      for(const z of [1517.9,1528])addDetail(boxR,x+.71,ceiling-.06,z,.18,.065,1.8,0,WH);
    }
    const core=lobby302,cx=(core.x0+core.x1)/2,cz=(core.z0+core.z1)/2,g=hAt(cx,cz)-.2;
    boxR(SF,cx,g,cz,core.x1-core.x0,ceiling-g,core.z1-core.z0,0,beige);
    facPanel(F,[cx-3.2,core.z1],[cx+3.2,core.z1],g,Math.min(g+3.1,ceiling),[0,0,1],.04,2,[.72,.86,.83],3);
    for(const z of [1511.8,1534])for(const x of [114.8,124.4,134.0,143.4]){
      // Mark the parking bays against the rendered floor of the open ground level.
      const far=z<1520?z+3.7:z-3.2;
      const q=[x-.045,x+.045];
      addDetail(quad4,q.flatMap((xx,j)=>(j?[far,z]:[z,far]).map(zz=>[xx,hAt(xx,zz)+.062,zz])),[0,1,0],uv,Array(4).fill(station));
    }
  }
  // The distant mesh keeps the tower silhouette and its glazing. Only prepare the finer metalwork here.
  function* closeDetails(){
    const detail=Acc();
    for(const [fn,args] of jobs){fn(detail,...args);yield;}
    jobs.length=0;
    return toGeo([[detail,0]]);
  }
  return {closeDetails,far:toGeo([[SF,0],[F,1],[clear,2]]),masses:info,top:TOPS[d]};}

/* Use exactly the rendered paving/tread for walking, navigation and prop placement. */
function site301(G,SOL){
  const oldSurface=window.Roads?.surfaceH;
  const R=buildSite301(GH||G.hAt,oldSurface||G.hAt,G.D.r);
  const sm=new T.Mesh(R.geo,SOL);sm.name="eng301-site";sm.receiveShadow=true;sm.userData.engTowers="301site";G.scene.add(sm);
  API.site=R.stats;API.surf301=R.surf;
  return sm;
}

// Compatibility grading for the original campus heightmap when the surveyed terrain is unavailable.
const PY=x=>151.0+0.08*(x-126);
function flat301(DD){if(!DD||!DD.hm||!DD.bounds||DD.__e301Flat)return false;DD.__e301Flat=1;
  const [X0,Z0,X1,Z1]=DD.bounds,GN=DD.hm.n,HV=DD.hm.v,CW=(X1-X0)/(GN-1),CH=(Z1-Z0)/(GN-1),BASE=40;let mx=0;
  const set=(x,z,y)=>{const c=Math.round((x-X0)/CW),r=Math.round((z-Z0)/CH);if(c<1||r<1||c>GN-2||r>GN-2)return;const i=r*GN+c;mx=Math.max(mx,Math.abs(HV[i]-BASE-y));HV[i]=Math.round((y+BASE)*10)/10;};
  // 1) 301, 302 자리 낮추기: 실제 윗공대 도로 높이 곡선(roadProf) + 0.2m에 정확히 맞춰 도로와 절벽 없이 자연스럽게 이어지게 한다(도로 x<100은 건드리지 않음)
  const RP=[[1260,148.2],[1280,150.4],[1300,152.6],[1320,154.9],[1340,156.3],[1360,159.2],[1380,162.0],[1400,161.4],[1420,161.5],[1440,161.7],[1460,162.6],[1480,166.6],[1500,173.6],[1520,181.9],[1540,184.5],[1560,186.5]];
  const tgt=z=>{if(z<=RP[0][0])return RP[0][1]+0.2;for(let k=1;k<RP.length;k++){if(z<=RP[k][0]){const a=RP[k-1],b=RP[k];return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0])+0.2;}}return RP[RP.length-1][1]+0.2;};
  let lw=0;
  {const cs=[[100,1],[112,1],[124,1],[136,1],[148,1],[160,0.72],[172,0.4],[184,0.15]],rs=[];for(let z=1296;z<=1548;z+=CH)rs.push([z,1]);rs.push([1564,0.55],[1580,0.22]);
    for(const [x,wc] of cs)for(const [z,wr] of rs){const c=Math.round((x-X0)/CW),r=Math.round((z-Z0)/CH);if(c<1||r<1||c>GN-2||r>GN-2)continue;const i=r*GN+c,zz=Z0+r*CH,o=HV[i]-BASE,d=o-tgt(zz);
      if(d>0){const nv=o-d*wc*wr;HV[i]=Math.round((nv+BASE)*10)/10;lw=Math.max(lw,o-nv);}}}
  // 2) 윗공대 주변 건물(311, 310, 300, 312, 316) 부지도 도로 높이로 낮추고 평평하게 다듬어 뜬 건물·급경사 절벽 제거(도로 폭 x 76~94 침범 안 함)
  const PADS=[
    {x0:36,z0:1414,x1:74,z1:1490,y:162.5,fe:20},   // 311동 화학공정신기술연구소 (앞 도로 161.7~162.6m 기준)
    {x0:-28,z0:1446,x1:28,z1:1524,y:163.5,fe:22},  // 310동 엔지니어하우스 + 주차장 평탄화
    {x0:118,z0:1182,x1:178,z1:1260,y:140.2,fe:22}, // 300동 유회진 학술정보관 (도로 140.1m 기준)
    {x0:42,z0:1200,x1:92,z1:1249,y:132.8,fe:14},   // 312동 정밀기계연구소실험연구동 (도로 132.6m 기준)
    {x0:-84,z0:1596,x1:14,z1:1652,y:175.5,fe:24},  // 316동 대형구조실험동 (도로 175.9m 기준)
  ];
  for(const p of PADS){
    const c0=Math.max(1,Math.floor((p.x0-p.fe-X0)/CW)),c1=Math.min(GN-2,Math.ceil((p.x1+p.fe-X0)/CW));
    const r0=Math.max(1,Math.floor((p.z0-p.fe-Z0)/CH)),r1=Math.min(GN-2,Math.ceil((p.z1+p.fe-Z0)/CH));
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
      const x=X0+c*CW,z=Z0+r*CH;
      const dx=Math.max(p.x0-x,0,x-p.x1),dz=Math.max(p.z0-z,0,z-p.z1),d=Math.hypot(dx,dz);
      if(d>=p.fe)continue;
      const u=d/p.fe,w=1-u*u*(3-2*u);
      const i=r*GN+c,o=HV[i]-BASE,nv=o+(p.y-o)*w;
      HV[i]=Math.round((nv+BASE)*10)/10;lw=Math.max(lw,Math.abs(o-nv));}}
  for(const x of [112,124,136]){set(x,1271,PY(x)-0.25);set(x,1287,PY(x)-0.2);}set(147,1271,PY(147)-0.3);
  API.flat={maxChange:Math.round(mx*10)/10,lowered:Math.round(lw*10)/10};return true;}
function tryFlat301(data){
  if(window.MountainTerrain?.bounds||window.__g)return;
  if(flat301(data))console.log("[eng-towers] 301 flat",JSON.stringify(API.flat));
}
API.prepareGround=tryFlat301;
if(typeof D!=="undefined"&&D)tryFlat301(D);

/* ───────── 실행 ───────── */
function run(G){const t0=performance.now();
  GH=(window.Roads&&Roads.ready&&!Roads.off&&!Roads.error&&Roads.groundHeight)?Roads.groundHeight:null;
  TOPS=null;computeTops(GH||G.hAt);
  const ft=facadeTextures();
  const env=()=>(window.Render&&Render.envMap)||(window.BUILDINGS&&BUILDINGS._env)||null;
  const FAC=new T.MeshStandardMaterial({color:"#ffffff",map:ft.map,roughnessMap:ft.rm,metalnessMap:ft.rm,roughness:1,metalness:1,emissive:0xffffff,emissiveMap:ft.em,emissiveIntensity:0,vertexColors:true,envMap:env(),envMapIntensity:1.2});
  // 유리가 검게 죽지 않게: 매끈한 칸(roughness 낮음)에 비스듬할수록 하늘빛을 더한다(프레넬 근사). 환경맵이 아직 없을 때도 하늘이 비친다
  const U={uSky:{value:new T.Color(0.62,0.74,0.86)},uDay:{value:1}};
  FAC.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform vec3 uSky;uniform float uDay;")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n{float gm=1.0-smoothstep(0.15,0.4,roughnessFactor);vec3 vd=normalize(vViewPosition);float fr=pow(1.0-clamp(abs(dot(normal,vd)),0.0,1.0),2.5);\n totalEmissiveRadiance+=uSky*gm*uDay*(0.08+0.6*fr)*(0.3+diffuseColor.rgb);}")
      .replace("#include <opaque_fragment>","{float glass=1.-smoothstep(.38,.55,roughnessFactor);float l=dot(outgoingLight,vec3(.213,.715,.072));outgoingLight=mix(outgoingLight,l*vec3(.91,1.0,1.04),glass*.68*uDay);}\n#include <opaque_fragment>");};
  FAC.customProgramCacheKey=()=>"engtowers-sky-silver";
  const SOL=new T.MeshLambertMaterial({color:"#ffffff",map:solidTexture(),vertexColors:true});
  const glass=new T.MeshStandardMaterial({color:"#88aaa6",vertexColors:true,transparent:true,opacity:.47,
    depthWrite:false,roughness:.24,metalness:.17,side:T.DoubleSide,envMap:env(),envMapIntensity:.68});
  glass.forceSinglePass=true;
  FAC.userData.engTowers=SOL.userData.engTowers=glass.userData.engTowers=1;
  window.NightLights&&NightLights.patch(FAC,{kind:"lab",cells:[2*TBAYS,ROWS],base:0.55});// 밤 창: 발광 아틀라스 = 가로 2×8칸, 세로 8줄(night-lights.js)
  const LIST=[];
  for(const d of ["301","302"]){const b=(G.BYDONG&&G.BYDONG.get(d))||G.B.find(o=>o.dong===d);if(!b||!b.mesh){console.warn("[eng-towers] 건물 없음",d);continue;}
    const R=buildDong(d,GH||G.hAt);const m=b.mesh;const old=m.geometry;
    m.geometry=R.far;m.material=[SOL,FAC,glass];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=false;m.receiveShadow=true;m.userData.engTowers=d;if(old&&old!==R.far)old.dispose();
    if(d==="302")b.walkThrough=walk302;
    b.fl=REGISTER[d].floors;b.h=REGISTER[d].height;b.floorSource="서울시 건축물대장 표제부";b.top=R.top;b.H=b.top-b.ground;if(b.labelS)b.labelS.position.y=b.top+5;b.engTowers=R;
    const c=b.c,r=Math.max(...b.p.map(q=>Math.hypot(q[0]-c[0],q[1]-c[1])));
    const distance=()=>Math.hypot(c[0]-G.camera.position.x,c[1]-G.camera.position.z)-r;
    const farIndices=R.far.index.count;
    const update=FacadeOpening.streamFacade(b,R.far,farIndices,NEAR,distance,R.closeDetails,
      count=>{API.stats.trisNear+=count-farIndices/3;});
    delete R.closeDetails;
    // The inspection API can explicitly request either level for raycast comparisons.
    Object.defineProperty(R,"near",{get:update.finish});
    LIST.push({b,m,R,cur:"far",r,update});
  }
  // 302동 서쪽 비탈의 소나무와 느티, 312동 앞 길가에 벽처럼 이어진 소나무(카카오 로드뷰 1213023411, 1213023463).
  // 단장 엔진은 보도와 계단에서 1.5m 떨어진 자리에만 심으므로 폭 2m 남짓한 이 띠는 여기서 심는다. 종마다 그리기 호출 하나.
  const kit=window.NatureKit,ground=GH||G.hAt;
  if(kit&&kit.plantTrees){
    const rows=[["pine",100.3,1439,8.4],["pine",100.3,1445.5,9.2],["pine",100.9,1459,9.6],["pine",101,1464.4,8.4],["pine",101.1,1470,9.3],["pine",101.2,1475.6,7.8],["pine",101.4,1481.4,9],["pine",101.5,1486.8,8.2],
      ["zelkova",101.7,1492.8,7.6],["zelkova",102.7,1499.4,7.2],["zelkova",103.3,1509.4,8.8],
      ["pine",103.6,1218.4,9.2],["pine",102.2,1222.4,8.2],["pine",100.6,1226.6,9.6],["pine",99,1230.4,8.6],["pine",97.2,1234.4,9.1]];
    for(const mesh of kit.plantTrees(rows.map(([sp,x,z,h])=>({sp,x,y:ground(x,z)-.12,z,h})),{name:"eng-roadside"})){G.scene.add(mesh);window.DistVis?.add(mesh,{x:100,z:1360,far:MOBILE?600:860});}
    // 소나무 밑을 빈틈없이 덮은 둥근 관목. 길에서 건물로 올라가는 계단 앞(z 1453)은 비운다
    const mounds=[];
    for(let i=0,z=1437;z<1497;z+=1.35,i++){if(z>1451.2&&z<1456.6)continue;
      const j=k=>(hashI(i,k,302)%100)/100,x=(z<1455?100.05:100.35+(z-1455)*.034)+(i%2?.75:0)+.3*j(1);
      mounds.push({sp:"boxwood",x,y:ground(x,z)-.06,z,h:.85+.5*j(2),w:1.5+.5*j(3),d:1.5+.4*j(4)});}
    for(const mesh of kit.plantShrubs?.(mounds,{name:"eng-slope"})||[]){G.scene.add(mesh);window.DistVis?.add(mesh,{x:100.5,z:1467,far:MOBILE?170:260});}
  }
  const podium=LIST.find(o=>o.b.dong==="301");if(podium)podium.site=site301(G,SOL);
  const tris=g=>{let n=0;for(const gr of g.groups)n+=gr.count/3;return n;};
  API.stats={ms:Math.round(performance.now()-t0),dongs:LIST.map(o=>o.b.dong),trisNear:LIST.reduce((a,o)=>a+tris(o.R.far),0),trisFar:LIST.reduce((a,o)=>a+tris(o.R.far),0),
    groupsNear:LIST.reduce((a,o)=>a+o.R.far.groups.length,0),groupsFar:LIST.reduce((a,o)=>a+o.R.far.groups.length,0),tops:Object.assign({},TOPS),
    masses:Object.fromEntries(Object.entries(MASS).map(([d,ms])=>[d,ms.map(m=>m.id+":"+Math.round(m.wallTop-m.gHi)+"~"+Math.round(m.wallTop-m.gLo)+"m")]))};
  const cam=G.camera,SKYB=new T.Color(0.55,0.72,0.9);
  function tick(){try{const cp=cam.position;let draws=0;
      for(const o of LIST){const dd=Math.hypot(o.b.c[0]-cp.x,o.b.c[1]-cp.z)-o.r;o.update();o.cur=o.m.geometry===o.R.far?"far":"near";
        o.m.castShadow=dd<300;
        const hide=dd>HIDE;if(!o.b.ch&&!o.b.collapsed)o.m.visible=!hide;if(o.m.visible)draws+=o.m.geometry.groups.length;
        if(o.site){o.site.visible=!hide;if(!hide)draws++;}}
      API.stats.draws=draws;API.stats.lod=LIST.map(o=>o.b.dong+":"+o.cur+(o.m.visible?"":"(숨김)")).join(" ");/*i18n-skip*/
      // 밤 불빛: index.html 창문 밝기(0~0.8)를 따라, 연구실이라 조금 더 밝게. 낮엔 반사와 하늘빛을 키운다
      const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;const dayK=clamp(1-e/0.8,0,1);
      FAC.emissiveIntensity=clamp(e*1.35,0,1.1);FAC.envMapIntensity=0.5+1.1*dayK;U.uDay.value=0.15+0.85*dayK;
      const fc=G.scene&&G.scene.fog&&G.scene.fog.color;if(fc)U.uSky.value.copy(fc).lerp(SKYB,0.4);
      const ev=env();if(ev&&FAC.envMap!==ev){FAC.envMap=ev;FAC.needsUpdate=true;}
    }catch(err){console.warn("[eng-towers] tick",err);}}
  addEventListener("gwanak:env",()=>tick());setInterval(tick,400);tick();
  API.ready=true;}
(function wait(n){const G=window.__g;if(G&&G.B&&G.hAt&&G.scene&&G.camera&&G.MATS){let done=false;const go=((f)=>window.BuildQueue?BuildQueue.wrap("eng-towers",f,{dong:"301"}):f)(()=>{if(done)return;done=true;try{run(G);}catch(e){console.warn("[eng-towers]",e);API.error=String(e);API.ready=true;}}); /* 첫 화면 뒤 가까운 것부터 짓기(perf.js BuildQueue) */
    if(window.Roads&&Roads.whenReady&&!Roads.off){Roads.whenReady(go);setTimeout(go,15000);}else go();}
  else if(n<400)setTimeout(()=>wait(n+1),100);})(0);
})();
