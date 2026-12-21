/* 서울대학교박물관 (museum.js), 70동 절차 모델, 2026-11-29 매시간 개선 7회차
   campus.json "박물관"(70동) 외곽선(19꼭짓점)을 공개 사진과 개요에 맞춰 다시 짓는다.
   - 근거:
     한국민족문화대백과 '서울대학교박물관'(encykorea.aks.ac.kr/Article/E0069356): 1993년 10월 신축 건물로 이전 개관, 1,800여 평,
       상설전시실 3개(고고역사, 전통미술, 인류민속)와 기획전시실.
     위키미디어 공용 'Seoul National University Museum building and stele.jpg'(EllalineSeoul, CC0, photos/museum.jpg, 참고만):
       베이지 석재 판(맞댄 줄눈) 벽에 창이 거의 없음, 모든 벽 위에 짙은 갈색 두꺼운 두겁, 모서리의 큰 석재 원통(꼭대기 '70'),
       낮은 입구동(짙은 유리 커튼월, 위 석재 띠에 '박물관' 글자), 뒤로 높은 전시동과 지붕 위 유리 고창(짙은 틀), 왼쪽 낮은 날개.
     tex/facades/facades.json "70" 메모: 석재 판 약 1.2 x 0.6m, 창 거의 없음, 어두운 갈색 두겁.
   - 형태와 마감의 근거: museum.snu.ac.kr/v2/information/guide/ (정면과 조경),
     www.aurum.re.kr/Bits/BuildingDoc.aspx?num=168 (층수, 화강석, 동판과 유리).
     입구 높이, 동쪽 지붕 단차, 네 채광창의 크기와 계단 폭은 사진과 외곽선에서 추정했다.
   - 출입구는 BuildingGeometry.museumEntrance와 같은 축이다. 원본 외곽선과 도로 노드는 보존한다.
   - 그리기 호출: 본체 3회, 근경 포장과 글자, 소나무를 포함해 6회.
     세부는 시야 거리(데스크톱 700m, 휴대폰 450m) 밖에서만 숨긴다. 휴대폰은 텍스처와 곡면 분할을 줄인다.
   - 텍스처는 모두 캔버스(내려받는 파일 없음). 석재 512²(휴대폰 256²), 유리 128×256 두 장, 글자 512×128.
   - ?museum=0 이면 아무것도 안 한다(zone-arts.js 가 예전처럼 짓는다).
   API: window.Museum70 = { ready, off, stats, floorAt } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.Museum70={ready:false,off:QS.get("museum")==="0",stats:{}};
if(API.off)return;
const DONG="70";
const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=70;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
// West wing, entrance, middle, south gallery, drum and rear wing.
const HW=4.38,HE=4.4,HM=6.14,HT=8.61,HD=9.18,HB=11.38,HMAX=14.4;
const CAP=.34,COUT=.115,GLH=3.05,TS=4.8;

/* ───────── 지오메트리 도우미 ───────── */
const {acc:Acc,tri,quad,addFillLight}=BuildingGeometry;
const toGeo=FacadeOpening.geometry;

function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function area(p){let a=0;for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length];a+=q[0]*r[1]-r[0]*q[1];}return a/2;}
function clipPoly(p,f){const out=[];for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length],fa=f(a),fc=f(c);
    if(fa<=0)out.push(a);if((fa<0&&fc>0)||(fa>0&&fc<0)){const t=fa/(fa-fc);out.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}}return out;}
function box(A,q,y0,w,h,d,ry,k,underside=false){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]]];
  if(underside)F.push([[0,-1,0],[[-w/2,0,-d/2],[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2]]]);
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];
    const L=vs.map(v=>{const p=P(v[0],v[1],v[2]);const uu=(v[0]+v[2])/TS,vv=(y0+v[1])/TS;return [p[0],p[1],p[2],nw[0],nw[1],nw[2],n[1]?p[0]/TS:uu,n[1]?p[2]/TS:vv,k*(n[1]>0?1:0.9)];});quad(A,L[0],L[1],L[2],L[3]);}}

/* ───────── 캔버스 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
/* 베이지 석재 판: 4.8m 정사각 = 판 4 x 8장(1.2 x 0.6m, 맞댄 줄눈, 세로 줄눈 엇갈림 없음). 판마다 결과 색 조금씩, 한 줄은 살짝 짙은 띠(사진의 가로 결),
   위에서 흘러내린 옅은 빗물 자국 */
function stoneTex(S){const [c,g]=cv(S);sd=7001;const pw=S/4,ph=S/8;
  g.fillStyle="#cfc7b8";g.fillRect(0,0,S,S);
  for(let r=0;r<8;r++)for(let k=0;k<4;k++){const band=r===5?0.94:1;const t=(0.955+rnd()*0.07)*band;
    g.fillStyle=`rgb(${226*t|0},${218*t|0},${203*t|0})`;g.fillRect(k*pw+1,r*ph+1,pw-2,ph-2);
    for(let i=0;i<pw*ph/50;i++){const v=rnd()<0.5?120:255;g.fillStyle=`rgba(${v},${v-6},${v-14},${0.04+rnd()*0.06})`;g.fillRect(k*pw+rnd()*pw,r*ph+rnd()*ph,1.3,1.3);}}
  g.fillStyle="rgba(96,88,76,0.42)";for(let r=0;r<=8;r++)g.fillRect(0,r*ph-0.5,S,1);for(let k=0;k<=4;k++)g.fillRect(k*pw-0.5,0,1,S);
  for(let i=0;i<7;i++){const x=rnd()*S,w=S*(0.01+rnd()*0.03);const gr=g.createLinearGradient(0,0,0,S*(0.3+rnd()*0.5));gr.addColorStop(0,"rgba(90,84,72,0.13)");gr.addColorStop(1,"rgba(90,84,72,0)");g.fillStyle=gr;g.fillRect(x,0,w,S);}
  return tx(c);}
/* 짙은 갈색 두겁: 금속 판 이음, 아래 끝 그늘 */
function capTex(){const [c,g]=cv(128,64);sd=7002;g.fillStyle="#57463a";g.fillRect(0,0,128,64);
  for(let i=0;i<600;i++){g.fillStyle=`rgba(${rnd()<0.5?30:140},${rnd()<0.5?24:110},${rnd()<0.5?18:90},0.08)`;g.fillRect(rnd()*128,rnd()*64,2,1);}
  g.fillStyle="rgba(20,14,10,0.45)";for(let x=0;x<128;x+=32)g.fillRect(x,0,1.5,64);g.fillStyle="rgba(255,240,220,0.12)";g.fillRect(0,0,128,3);g.fillStyle="rgba(0,0,0,0.3)";g.fillRect(0,58,128,6);return tx(c);}
/* 입구, 고창 유리: u 0..1 = 1.27m 한 칸, v 0..1 = 유리 높이. 짙은 갈색 멀리언, 상단 가로 띠, 안쪽 따뜻한 빛과 하늘 반사 */
function glassTex(lit){const W=128,H=256,[c,g]=cv(W,H);sd=lit?7004:7003;
  if(lit){g.fillStyle="#000";g.fillRect(0,0,W,H);g.fillStyle="#ffe2b0";g.fillRect(6,6,W-12,H-12);g.fillStyle="#000";g.fillRect(0,H*0.28,W,4);return tx(c);}
  const gr=g.createLinearGradient(0,0,W*0.5,H);gr.addColorStop(0,"#9fb3bd");gr.addColorStop(0.35,"#4f626b");gr.addColorStop(0.7,"#27333a");gr.addColorStop(1,"#3a4146");g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.fillStyle="rgba(255,236,200,0.16)";g.fillRect(10,H*0.55,W-20,H*0.4);// 안쪽 로비 불빛
  g.fillStyle="rgba(255,255,255,0.14)";g.beginPath();g.moveTo(18,0);g.lineTo(58,0);g.lineTo(26,H);g.lineTo(6,H);g.fill();
  g.fillStyle="#3b2e25";g.fillRect(0,0,6,H);g.fillRect(W-6,0,6,H);g.fillRect(0,H*0.28,W,5);g.fillRect(0,0,W,5);g.fillRect(0,H-6,W,6);
  return tx(c);}
/* 글자: 왼쪽 위 = '박 물 관'(입구동 석재 띠, 짙은 금색), 오른쪽 아래 = '70'(원통 꼭대기, 짙은 남색) */
function signTex(){const [c,g]=cv(512,128);g.clearRect(0,0,512,128);g.textAlign="center";g.textBaseline="middle";
  g.fillStyle="#8a6a33";g.font="bold 52px 'Noto Serif KR','Noto Sans KR',serif";["박","물","관"].forEach((s,i)=>g.fillText(s,60+i*130,40));
  g.fillStyle="#2c3550";g.font="bold 64px sans-serif";g.fillText("70",448,96);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
const U_FILL={value:new T.Color(0,0,0)};

/* ───────── 짓기 ───────── */
// The west court in the museum visitor photo ends in nine risers.
// Tread sizes and the planted margins are estimates. Build the apron
// and the walk surface together, before the optional details arrive.
function makeCourt(entry,Y0,gh,stone){
  const {at,cx,cz,dx,dz,nx,nz}=entry;
  const lip=25,tread=.38,count=9,half=6.34,toe=lip+(count-1)*tread;
  const ground=(u,v)=>gh(...at(u,v));
  const foot=Math.max(ground(-half,toe),ground(0,toe),ground(half,toe));
  const rise=clamp((Y0-foot-.055)/count,0,.155);
  const band=[1.9,3.21,4.4,5,5.65,half,6.57,7.15,7.8,8.6,9.45,10.3,11.2,12.1,12.75];
  const us=band.slice().reverse().map(x=>-x).concat(0,band);
  const vs=[-.018,...Array.from({length:24},(_,i)=>i+1),
    ...Array.from({length:count},(_,i)=>lip+i*tread),toe+tread,
    ...Array.from({length:9},(_,i)=>29.2+i*.79)];
  const end=vs.at(-1),edge=us.at(-1);
  const ramp=(v,a,b)=>clamp((v-a)/(b-a),0,1);
  function elevation(u,v,step){
    const h=ground(u,v)+.024;
    // Taper back to the terrain at the stone by the entrance and the
    // two narrow side paths. The road and its sidewalks stay untouched.
    const shoulder=u<0?7.8+(edge-7.8)*ramp(v,11,21):edge;
    const wing=1-ramp(Math.abs(u),half,shoulder);
    const approach=1-ramp(v,toe+tread,end);
    // Only the central stone flight has risers. Blend the cheeks into
    // continuous landscaped slopes instead of cutting the grass in steps.
    const blend=ramp(Math.abs(u),half,6.57);
    const dr=step+(count*ramp(v,lip-tread*.5,toe+tread*.5)-step)*blend;
    const kerb=blend*(1-ramp(Math.abs(u),6.57,7.15))*
      ramp(v,lip-2,lip-1)*(1-ramp(v,toe+tread,29.2));
    return h+Math.max(0,Y0-h-dr*rise)*wing*approach+.067*kerb;
  }
  const point=(u,v,y,k,tu,tv,n=[0,1,0])=>{
    const [x,z]=at(u,v);return [x,y,z,...n,tu,tv,...k];
  };
  const rows=[];
  for(let j=0;j<vs.length-1;j++){
    const a=vs[j],b=vs[j+1];
    const step=clamp(Math.round((a-lip)/tread)+1,0,count);
    const front=us.map(u=>elevation(u,a,step));
    const back=us.map(u=>elevation(u,b,step));
    const prev=rows.at(-1)?.back;
    for(let i=0;i<us.length-1;i++){
      const l=us[i],r=us[i+1],u=(l+r)/2,v=(a+b)/2;
      const width=v<4||v>13?half:5;
      const side=Math.abs(u)>width;
      const cheek=Math.abs(u)>half&&Math.abs(u)<6.57&&v>=lip-1&&v<toe+tread;
      const wood=v>=toe+tread&&!side;
      const k=cheek?[.73,.77,.72]:side?[.226,.374,.142]:
        wood?[.344,.292,.247]:v<toe?[.92,.905,.805]:[.641,.624,.587];
      const P=(u,v,y)=>side&&!cheek?point(u,v,y,k,.125+u*.006,.192+v*.001):
        point(u,v,y,k,wood?u/.72:u/1.84,wood?v/34:(v-lip)/3.04);
      quad(stone,P(l,a,front[i]),P(r,a,front[i+1]),P(r,b,back[i+1]),P(l,b,back[i]));
      if(prev&&a>=lip&&a<=toe){
        const col=side?k:[.574,.56,.515];
        const V=(u,y)=>point(u,a,y,col,u/2.8,(y-Y0)/3.04,[nx,0,nz]);
        quad(stone,V(l,front[i]),V(r,front[i+1]),V(r,prev[i+1]),V(l,prev[i]));
      }
    }
    rows.push({front,back});
  }
  const below=(arr,q)=>{
    let a=0,b=arr.length-1;
    while(a+1<b){const mid=(a+b)>>1;if(arr[mid]<=q)a=mid;else b=mid;}
    return a;
  };
  // Interpolate over the same diagonal as BuildingGeometry.quad.
  function floor(u,v){
    if(Math.abs(u)>edge||v<vs[0]||v>end)return null;
    // Round-off in the rotated frame should not change the tread on a lateral walk.
    const i=below(us,u),j=below(vs,v+1e-8);
    const du=(u-us[i])/(us[i+1]-us[i]),dv=Math.max(0,(v-vs[j])/(vs[j+1]-vs[j]));
    const {front,back}=rows[j];
    return du>=dv?
      (1-du)*front[i]+(du-dv)*front[i+1]+dv*back[i+1]:
      (1-dv)*front[i]+(dv-du)*back[i]+du*back[i+1];
  }
  API.stats.court={lip,tread,count,rise,half,toe};
  return {floor,world:(x,z)=>floor((x-cx)*dx+(z-cz)*dz,(x-cx)*nx+(z-cz)*nz)};
}

// The aisle between the two rows of pots leads to the glass lobby.
// Merge the shrubs and containers with the existing detail mesh.
function plantCourt(entry,floor,stone,patioBase){
  let seed=70631;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tau=2*Math.PI,side=entry.dx,forward=entry.dz;
  const vector=(u,y,v)=>[side*u-forward*v,y,forward*u+side*v];
  const put=(u,y,v,n,k,t=1)=>{
    const [x,z]=entry.at(u,v);
    return [x,y,z,...n,.043+x*.016,.031+z*.016,k[0]*t,k[1]*t,k[2]*t];
  };
  const tint=(a,b)=>a.map((x,i)=>x+(b[i]-x)*.45);
  const slope=(a,b,h)=>{
    const q=Math.hypot(a,b,h);
    return vector(a/q,h/q,b/q);
  };
  function band(u,v,base,r,top,s,color,n,shift=0){
    let last;
    for(let i=0;i<=n;i++){
      const x=Math.cos(tau*i/n),z=Math.sin(tau*i/n),h=top-base;
      const normal=slope(x*h,z*h,r-s);
      const end=[put(u+r*x,base,v+r*z,normal,color,.733),put(u+shift+s*x,top,v+s*z,normal,color)];
      if(i)quad(stone,last[0],last[1],end[1],end[0]);
      last=end;
    }
  }
  // Irregular, slightly flattened whorls. Vary their outlines and the
  // underside shading without creating one mesh per branch.
  const conifer=[.091,.239,.105],jade=[.182,.339,.11],olive=[.318,.404,.111];
  function sprig(u,y,v,w,h,d,k,n=MOBILE?6:8){
    const a=rand()*tau;
    const top=put(u-.087*w,y+h,v+.074*d,[0,1,0],k,1.28);
    const tail=put(u,y-h*.81,v,[0,-1,0],k,.49);
    let start,last;
    for(let i=0;i<=n;i++){
      const ring=(off,t,f,light)=>{
        const x=Math.cos(a+(i+off)*tau/n),z=Math.sin(a+(i+off)*tau/n);
        const r=f*(.849+.266*rand());
        return put(u+x*w*r,y+(t+.28*rand()-.14)*h,v+d*z*r,slope(x,z,t+.136),k,light+rand()*.17);
      };
      const pair=i===n?start:[ring(.1,-.286,1,.524),ring(.39,.526,.854,.903)];
      if(i){
        tri(stone,top,last[1],pair[1]);tri(stone,tail,pair[0],last[0]);
        quad(stone,last[0],last[1],pair[1],pair[0]);
      }else start=pair;
      last=pair;
    }
  }
  const pots=[],pines=[];
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const u=s*(2.766-.048*i),v=8.52+i*3.657,base=floor(u,v),n=MOBILE?8:12;
      pots.push([u,v,base]);
      const clay=[.352,.317,.259],rim=[.623,.579,.487];
      band(u,v,base-.014,.142,base+.317,.236,clay,n);
      band(u,v,base+.293,.248,base+.355,.253,rim,n);
      band(u,v,base+.345,.25,base+.362,0,[.184,.14,.103],n);
      sprig(u,base+.514,v,.421,.275,.406,tint(olive,jade));
      for(let j=0;j<4;j++){
        const a=tau*(j+.31)/4;
        sprig(u+.206*Math.sin(a),base+.55+.093*rand(),v+.205*Math.cos(a),.203,.152,.184,j%2?jade:olive);
      }
    }
    // Use the same pine silhouettes and shared atlas as the next street.
    for(const v of [12.54,16.61,20.14,22.51]){
      const u=s*(8.88+1.24*rand()),[x,z]=entry.at(u,v);
      const height=(s<0?4.586:5.284)*(.88+.28*rand());
      pines.push({x,y:floor(u,v)-.275,z,height,width:4.05+rand()*1.31,yaw:rand()*tau});
    }
    for(let i=0;i<(MOBILE?21:29);i++){
      const v=11.7+rand()*10.88,u=s*(7.564+rand()*3.417);
      const h=.465+rand()*.527;
      sprig(u,floor(u,v)+.267,v,.766+rand()*.49,h,.855,i%4?conifer:jade);
    }
  }
  // Three garden trees in the same places as the indoor view.
  for(const [u,d,h] of [[-.71,25.94,6.727],[5.74,29.3,7.613],[1.74,32.395,6.516]]){
    const [x,z]=entry.at(u,-d);
    pines.push({x,y:patioBase-.216,z,height:h,width:4.368,yaw:d});
  }
  // Pale information board on the verge, clear of the stone landing.
  const post=7.14,near=23.66,stand=entry.at(post,near);
  const ry=Math.atan2(forward,side),y=floor(post,near);
  box(stone,stand,y,1.374,1.569,.207,ry,.984);
  box(stone,entry.at(post,near+.118),y+.363,1.352,.021,.049,ry,.637);
  box(stone,stand,y-.346,1.421,.564,.294,ry,.843);
  API.stats.board=[post,near];
  API.stats.pots=pots;API.stats.pines=pines.length;
  const grove=window.WoodlandTrees?.instances("pine",pines);
  if(grove){
    grove.name="museum70-pines";grove.receiveShadow=true;
    grove.castShadow=!MOBILE;
  }
  return grove;
}

let G=null,b=null;
function build(){
  b=G.BYDONG&&G.BYDONG.get(DONG)||G.B.find(o=>o.dong===DONG);if(!b){console.warn("[MU] 70동 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const p=b.p.map(q=>[q[0],q[1]]);
  let gmin=1e9,gmax=-1e9;for(const v of p){const h=gh(v[0],v[1]);gmin=Math.min(gmin,h);gmax=Math.max(gmax,h);}
  const CX=b.c[0],CZ=b.c[1];

  /* 원통: 외곽선 서쪽 둥근 볼록의 꼭짓점들에 원을 맞춤(최소제곱). 못 찾으면 원통 없이 짓는다 */
  let DR=null;{const near=p.filter(v=>Math.hypot(v[0]-69.5,v[1]+267)<9.5);
    if(near.length>=4){
      // (x-a)²+(z-c)²=r² → 2ax+2cz+k = x²+z² 선형 최소제곱 (3x3)
      const M=[[0,0,0],[0,0,0],[0,0,0]],V=[0,0,0];for(const [x,z] of near){const r=[2*x,2*z,1],y=x*x+z*z;for(let i=0;i<3;i++){V[i]+=r[i]*y;for(let j=0;j<3;j++)M[i][j]+=r[i]*r[j];}}
      const det3=m=>m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
      const D=det3(M);if(Math.abs(D)>1e-9){const sol=[0,1,2].map(i=>det3(M.map((row,ri)=>row.map((v,ci)=>ci===i?V[ri]:v)))/D);const r=Math.sqrt(sol[2]+sol[0]*sol[0]+sol[1]*sol[1]);
        if(r>4&&r<11)DR={x:sol[0],z:sol[1],r};}}}
  const inDrum=(x,z,pad)=>DR&&Math.hypot(x-DR.x,z-DR.z)<DR.r+(pad||0);

  /* 1층 바닥: 입구동 서쪽 면 앞 지면 */
  const entry=window.BuildingGeometry?.museumEntrance?.(p);
  const eFront=[64.5,-281.5];
  const Y0=entry?entry.datum(gh):clamp(gh(...eFront)+.15,gmin+.05,gmax+.05);
  const CS=Acc(true),CK=Acc(),CG=Acc();// 0 석재, 1 짙은 두겁, 2 유리
  const aoK=(y,g)=>clamp(0.72+0.28*(y-g)/2.4,0.72,1);

  // Local axes follow the two edges of the west facade, not the
  // bounding box. Clip both sides of each cut to the original outline.
  const W=entry||{at:(u,v)=>[71.16-.07759*u-.99698*v,-280.604+.99698*u-.07759*v],
    cx:71.16,cz:-280.604,dx:-.07759,dz:.99698,w:12.337};
  const place=(u,d)=>W.at(u,-d),al=([x,z])=>(x-W.cx)*W.dx+(z-W.cz)*W.dz;
  const depth=([x,z])=>(x-W.cx)*W.dz-(z-W.cz)*W.dx;
  const front=v=>depth(v)-20.27,back=v=>depth(v)-51;
  const left=v=>al(v)+W.w*.52,right=v=>al(v)-W.w*.48;
  const sideCourt=v=>al(v)-9.658;
  const cuts=[left,right,front,back,sideCourt],other=f=>v=>-f(v);
  const low=clipPoly(clipPoly(p,right),front);
  const halls=clipPoly(p,back);
  const zones=[
    [clipPoly(low,left),HW],[clipPoly(low,other(left)),HE],
    [clipPoly(clipPoly(halls,other(front)),sideCourt),HM],
    [clipPoly(clipPoly(halls,front),other(right)),HT],
    [clipPoly(clipPoly(halls,other(front)),other(sideCourt)),HT],[clipPoly(p,other(back)),HB]
  ].filter(([q])=>q.length>=3&&Math.abs(area(q))>1);
  const zoneH=(x,z)=>{
    const pt=[x,z];
    if(back(pt)>0)return HB;
    if(front(pt)>0)return sideCourt(pt)>0?HT:HM;
    if(right(pt)>0)return HT;
    return left(pt)<0?HW:HE;
  };
  const onCut=(a,c)=>cuts.some(f=>Math.abs(f(a))<.02&&Math.abs(f(c))<.02);
  const entranceEnds=[];
  let nWall=0;const capRuns=[];
  // 한 벽 조각: a..c, 바닥 높이(끝마다), 위 높이. 석재 u 는 변 따라 누적 거리
  const wallPiece=(a,c,nx,nz,ya,yc,yt,u0,isEntGlass)=>{const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const top=yt-CAP;
    const S=(P,y,u,g)=>[P[0],y,P[1],nx,0,nz,u/TS,y/TS,aoK(y,g)];
    if(isEntGlass){// 유리(1층 바닥~GLH), 그 아래 석재 굽, 위 석재 띠
      const yg=Y0+GLH;
      if(ya<Y0||yc<Y0)quad(CS,S(a,Math.min(ya,Y0),u0,ya),S(c,Math.min(yc,Y0),u0+L,yc),S(c,Y0,u0+L,yc),S(a,Y0,u0,ya));
      entranceEnds.push(a,c);
      quad(CS,S(a,yg,u0,yg),S(c,yg,u0+L,yg),S(c,top,u0+L,yg),S(a,top,u0,yg));
      // 유리 위 짙은 띠 처마(얇게 내밂)
      const o=0.35;quad(CK,[a[0],yg,a[1],0,-1,0,0,0,0.6],[c[0],yg,c[1],0,-1,0,1,0,0.6],[c[0]+nx*o,yg,c[1]+nz*o,0,-1,0,1,1,0.6],[a[0]+nx*o,yg,a[1]+nz*o,0,-1,0,0,1,0.6]);
      quad(CK,[a[0]+nx*o,yg-0.18,a[1]+nz*o,nx,0,nz,0,0,0.8],[c[0]+nx*o,yg-0.18,c[1]+nz*o,nx,0,nz,1,0,0.8],[c[0]+nx*o,yg,c[1]+nz*o,nx,0,nz,1,0.3,0.8],[a[0]+nx*o,yg,a[1]+nz*o,nx,0,nz,0,0.3,0.8]);
    }else quad(CS,S(a,ya,u0,ya),S(c,yc,u0+L,yc),S(c,top,u0+L,yc),S(a,top,u0,ya));
    nWall++;capRuns.push([a,c,nx,nz,yt]);};
  for(const [poly,h] of zones){const s=area(poly)>0?1:-1;let u0=0;
    // Split each wall again at a change of height on its opposite side.
    const subs=[];for(let i=0;i<poly.length;i++){const a0=poly[i],c0=poly[(i+1)%poly.length];const ts=[0,1];
      for(const f of cuts){const fa=f(a0),fc=f(c0);if(fa*fc<0)ts.push(fa/(fa-fc));}ts.sort((x,y)=>x-y);
      for(let k=0;k+1<ts.length;k++){const L2=(t)=>[a0[0]+(c0[0]-a0[0])*t,a0[1]+(c0[1]-a0[1])*t];subs.push([L2(ts[k]),L2(ts[k+1])]);}}
    for(const [a,c] of subs){const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.05)continue;
      const nx=(c[1]-a[1])/L*s,nz=-(c[0]-a[0])/L*s;const m=[(a[0]+c[0])/2,(a[1]+c[1])/2];
      // 안쪽이 건물 안이어야 함(오목 다각형 자르기에서 생긴 바깥 다리 변은 버림)
      if(!pip(m[0]-nx*0.3,m[1]-nz*0.3,p)){u0+=L;continue;}
      const q=[m[0]+nx*0.3,m[1]+nz*0.3];const yt=Y0+h;
      if(pip(q[0],q[1],p)||onCut(a,c)){// 높이가 바뀌는 안쪽 단: 이웃이 낮을 때만
        if(!pip(q[0],q[1],p)){u0+=L;continue;}const hn=zoneH(q[0],q[1]);if(hn>=h-0.01||inDrum(m[0],m[1],-0.5)){u0+=L;continue;}
        wallPiece(a,c,nx,nz,Y0+hn-0.6,Y0+hn-0.6,yt,u0,false);}
      else{if(inDrum(m[0],m[1],1.0)&&L<9){u0+=L;continue;}// 원통이 덮는 볼록 변
        const ga=gh(a[0],a[1])-0.6,gc=gh(c[0],c[1])-0.6;
        const ent=h===HE&&nx<-0.6;// 입구동 서쪽 면 = 유리 입구
        wallPiece(a,c,nx,nz,Math.min(ga,yt-1),Math.min(gc,yt-1),yt,u0,ent);}
      u0+=L;}}
  /* 두겁: 벽마다 0.2m 밖으로 내민 짙은 띠(양 끝 0.2m 늘려 모서리 이음), 윗면, 밑면, 안쪽 파라펫 면 */
  for(const [a,c,nx,nz,yt] of capRuns){const L=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/L,uz=(c[1]-a[1])/L;
    const A0=[a[0]-ux*COUT+nx*COUT,a[1]-uz*COUT+nz*COUT],C0=[c[0]+ux*COUT+nx*COUT,c[1]+uz*COUT+nz*COUT];
    const I0=[a[0]-nx*0.4,a[1]-nz*0.4],I1=[c[0]-nx*0.4,c[1]-nz*0.4];const yb=yt-CAP-0.02,yu=yt+0.08,Lu=(L+2*COUT)/4;
    quad(CK,[A0[0],yb,A0[1],nx,0,nz,0,0.1,1],[C0[0],yb,C0[1],nx,0,nz,Lu,0.1,1],[C0[0],yu,C0[1],nx,0,nz,Lu,0.95,1],[A0[0],yu,A0[1],nx,0,nz,0,0.95,1]);
    quad(CK,[A0[0],yu,A0[1],0,1,0,0,0.5,0.9],[C0[0],yu,C0[1],0,1,0,Lu,0.5,0.9],[I1[0],yu,I1[1],0,1,0,Lu,0.3,0.9],[I0[0],yu,I0[1],0,1,0,0,0.3,0.9]);
    quad(CK,[A0[0],yb,A0[1],0,-1,0,0,0.9,0.5],[a[0],yb,a[1],0,-1,0,0,0.9,0.5],[c[0],yb,c[1],0,-1,0,Lu,0.9,0.5],[C0[0],yb,C0[1],0,-1,0,Lu,0.9,0.5]);
    quad(CK,[I0[0],yt-0.75,I0[1],-nx,0,-nz,0,0.2,0.62],[I1[0],yt-0.75,I1[1],-nx,0,-nz,Lu,0.2,0.62],[I1[0],yu,I1[1],-nx,0,-nz,Lu,0.8,0.62],[I0[0],yu,I0[1],-nx,0,-nz,0,0.8,0.62]);}
  // The glazed garden has the same centre and clear span as the
  // indoor hall: convert from (-20,21.74), its entrance in room-museum.
  const patio={u:2.781,d:27.993,w:12.65,l:14.09};
  const {u:pu,d:pd,w:pw,l:pl}=patio;
  const aperture=[[-1,-1],[1,-1],[1,1],[-1,1]]
    .map(([a,b])=>place(pu+a*pw/2,pd+b*pl/2));
  const patioBase=Math.max(Y0,...aperture.map(q=>gh(...q)))+.08;
  const rim=Y0+HM-.64;
  for(let i=0;i<4;i++){
    const l=aperture[i],r=aperture[(i+1)%4],dx=r[0]-l[0],dz=r[1]-l[1];
    const len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    const pane=(q,y,t,a)=>[q[0],y,q[1],-nx,0,-nz,t,y===rim?1:0,a];
    quad(CG,pane(l,patioBase-.1,0,.8),pane(r,patioBase-.1,8,.8),pane(r,rim,8,.8),pane(l,rim,0,.8));
    box(CK,[(l[0]+r[0])/2,(l[1]+r[1])/2],rim-.053,len+.29,.231,.274,Math.atan2(dz,dx),.716);
  }
  box(CS,place(pu,pd),patioBase-.44,pw,.44,pl,Math.atan2(W.dz,W.dx),.372);
  API.stats.patio=patio;
  // Cut the roof itself. A dark patch above the glazing would hide
  // this garden on a high approach.
  const map2=q=>q.map(v=>new T.Vector2(v[0],v[1]));
  for(const [poly,h] of zones){
    const y=Y0+h-.7,hole=h===HM;
    const ix=T.ShapeUtils.triangulateShape(map2(poly),hole?[map2(aperture)]:[]);
    const all=hole?poly.concat(aperture):poly;
    const P=i=>{
      const v=all[i];
      return [v[0],y,v[1],0,1,0,v[0]/TS*2,v[1]/TS*2,.6];
    };
    for(const [i,j,k] of ix)tri(CS,P(i),P(j),P(k));
  }

  /* 원통: 석재 몸통(바닥은 둘레 지면 따라), 두겁 띠, 윗면 */
  if(DR){const N=MOBILE?32:44,yt=Y0+HD,top=yt-CAP;
    for(let k=0;k<N;k++){const a0=k/N*Math.PI*2,a1=(k+1)/N*Math.PI*2;const P=a=>[DR.x+Math.cos(a)*DR.r,DR.z+Math.sin(a)*DR.r];const A=P(a0),C=P(a1);
      const n0=[Math.cos(a0),Math.sin(a0)],n1=[Math.cos(a1),Math.sin(a1)];const g0=Math.min(gh(A[0],A[1])-0.6,Y0-0.3),g1=Math.min(gh(C[0],C[1])-0.6,Y0-0.3);
      const u0=a0*DR.r/TS,u1=a1*DR.r/TS;
      const V=(Q,n,y,u,g)=>[Q[0],y,Q[1],n[0],0,n[1],u,y/TS,aoK(y,g)];
      quad(CS,V(A,n0,g0,u0,g0),V(C,n1,g1,u1,g1),V(C,n1,top,u1,g1),V(A,n0,top,u0,g0));
      const ro=DR.r+COUT,Ao=[DR.x+n0[0]*ro,DR.z+n0[1]*ro],Co=[DR.x+n1[0]*ro,DR.z+n1[1]*ro],yb=top-0.02,yu=yt+0.08;
      const Kv=(Q,n,y,u,v,kk)=>[Q[0],y,Q[1],n[0],0,n[1],u,v,kk];
      quad(CK,Kv(Ao,n0,yb,a0*ro/4,0.1,1),Kv(Co,n1,yb,a1*ro/4,0.1,1),Kv(Co,n1,yu,a1*ro/4,0.95,1),Kv(Ao,n0,yu,a0*ro/4,0.95,1));
      quad(CK,[Ao[0],yb,Ao[1],0,-1,0,0,0.9,0.5],[A[0],yb,A[1],0,-1,0,0,0.9,0.5],[C[0],yb,C[1],0,-1,0,0.1,0.9,0.5],[Co[0],yb,Co[1],0,-1,0,0.1,0.9,0.5]);
      tri(CK,[DR.x,yu,DR.z,0,1,0,0,0.5,0.85],[Ao[0],yu,Ao[1],0,1,0,0,0.5,0.85],[Co[0],yu,Co[1],0,1,0,0.1,0.5,0.85]);}}

  // Copper-clad vaults over the two public wings. Share the stone atlas
  // and the window material. Each arch has a shaded end and raised seams.
  const yaw=Math.atan2(W.dz,W.dx),vaults=[];
  const vault=(u,first,last,r,h,roof,dark)=>{
    const base=Y0+roof-.17,arc=MOBILE?10:16,steps=MOBILE?5:8;
    const L=last-first,pane=dark?[.145,.282,.264]:[.342,.714,.701];
    box(CK,place(u,(first+last)/2),base-.62,2*r+.126,.65,L+.14,yaw,.713);
    const point=(i,d,raise=0,side=0,k=pane)=>{
      const a=i*Math.PI/arc,co=Math.cos(a),sn=Math.sin(a);
      const [x,z]=place(u+(r+raise)*co,d);
      const inv=1/Math.hypot(h*co,r*sn);
      const n=side?[W.dz*side,0,-W.dx*side]:[W.dx*h*co*inv,r*sn*inv,W.dz*h*co*inv];
      return [x,base+(h+raise)*sn,z,...n,i*2/arc,(d-first)/9.5,...k];
    };
    for(let i=0;i<arc;i++){
      quad(CS,point(i,first),point(i+1,first),point(i+1,last),point(i,last));
      for(const s of [-1,1]){
        const d=s<0?first:last,[x,z]=place(u,d),k=[.11,.183,.184];
        tri(CS,[x,base,z,W.dz*s,0,-W.dx*s,.5,.6,...k],
          point(i,d,0,s,k),point(i+1,d,0,s,k));
      }
      const seam=dark?[.067,.132,.117]:[.206,.426,.426];
      for(let k=0;k<=steps;k++){
        const d=first+L*k/steps;
        const v=(t,b)=>point(t,d+b*.023,.021,0,seam);
        quad(CS,v(i,-1),v(i+1,-1),v(i+1,1),v(i,1));
      }
    }
    // The glazed strip below each arch follows the long side.
    for(const s of [-1,1]){
      const P=(d,y)=>{
        const [x,z]=place(u+s*(r+.078),d);
        return [x,base+y,z,W.dx*s,0,W.dz*s,(d-first)/1.374,(y+.526)*1.92,.72];
      };
      quad(CG,P(first,-.526),P(last,-.526),P(last,0),P(first,0));
    }
    vaults.push([u,first,last,r,h+roof-.17]);
  };
  for(const u of [-19.28,-13.48])vault(u,4.71,18.44,2.476,2.265,HW,false);
  for(const u of [12.81,21.31])vault(u,3.19,22.62,2.856,1.73,HT,true);
  API.stats.vaults=vaults;
  // The long roof of the low lobby is set back behind its stone band.
  const flat=(u,d)=>{
    const [x,z]=place(u,d);return [x,Y0+HE-.654,z,0,1,0,u/4,d/7,.213,.456,.346];
  };
  quad(CS,flat(-6.03,.43),flat(5.46,.43),flat(5.46,19.72),flat(-6.03,19.72));
  // The back of the site is higher. Keep the highest volume back on
  // this wing and within the 14.4 m total from the campus register.
  const crown=place(-14.125,61.8),roofY=Y0+HB-.7;
  box(CS,crown,roofY,10.1,HMAX-HB+.46,7.43,yaw,.823);
  box(CK,crown,Y0+HMAX-.24,10.39,.24,7.74,yaw,.86,true);

  /* 세부: 입구 앞 화강석 포장과 계단, 글자, 옥상 설비 */
  const XS=Acc(true),XT=Acc();
  const court=entry&&makeCourt(entry,Y0,gh,XS);
  const pines=court&&plantCourt(entry,court.floor,XS,patioBase);
  // Campus map photo F_BUILD_0000086: the recessed glass lobby spans both west-facing
  // edges of the footprint. Two stone piers frame its central pair of doors.
  let EM=null;
  if(entranceEnds.length){
    entranceEnds.sort((a,b)=>a[1]-b[1]);
    const left=entranceEnds[0],right=entranceEnds[entranceEnds.length-1];
    const dx=right[0]-left[0],dz=right[1]-left[1],EL=Math.hypot(dx,dz);
    const RT=[dx/EL,dz/EL],ENX=-RT[1],ENZ=RT[0],ery=Math.atan2(RT[1],RT[0]);
    EM=[(left[0]+right[0])/2,(left[1]+right[1])/2];
    const at=(along,out)=>[left[0]+RT[0]*along+ENX*out,left[1]+RT[1]*along+ENZ*out];
    const recess=1.08;
    const glass=(u,y)=>{const [x,z]=at(u,-recess);return [x,Y0+y,z,ENX,0,ENZ,(u-EL*.52)/1.27,y/GLH,.94];};
    quad(CG,glass(0,0),glass(EL,0),glass(EL,GLH),glass(0,GLH));
    // The soffit and threshold close the recess, even when viewed obliquely.
    const soffit=(u,d)=>{const [x,z]=at(u,d);return [x,Y0+GLH,z,0,-1,0,u/TS,d/TS,.63];};
    quad(CK,soffit(0,0),soffit(EL,0),soffit(EL,-recess),soffit(0,-recess));
    box(CS,at(EL/2,-recess/2),Y0-.16,EL,.16,recess,ery,.83);
    for(const u of [0,.32*EL,.72*EL,EL]){
      const end=u===0||u===EL;
      box(CS,at(u,-recess/2),Y0,end?.18:.604,GLH,recess+.07,ery,.86);
    }
    const center=EL*.52,doorWidth=2.54,pane=doorWidth/2;
    const jamb=(u,x,h,y,d,m=CS,k=.855)=>box(m,at(u,-recess+d),Y0+y,x,h,.059,ery,k);
    for(const u of [center-pane,center,center+pane])jamb(u,.072,2.184,0,.085);
    for(const y of [.019,.726,2.154])jamb(center,doorWidth+.068,.058,y,.089);
    for(const s of [-1,1]){
      const u=center+s*.203;
      jamb(u,.039,.58,.82,.213,CS,.93);
      for(const y of [.893,1.323])box(CK,at(u,-recess+.134),Y0+y,.035,.048,.173,ery,.82);
      // Rail across the fixed sidelights and a frosted safety band.
      jamb(center+s*2.52,2.21,.041,.768,.056);
      jamb(center+s*4.12,2.41,.041,.768,.056);
      jamb(center+s*.658,1.091,.075,1.43,.048,CS,.68);
    }
    for(const u of [center-3.81,center+3.81])jamb(u,.051,GLH,0,.071,CK,.79);
    box(CS,at(center,-.402),Y0+.002,doorWidth+.38,.026,.763,ery,.765);
    API.stats.door=at(center,0);
    API.stats.doorWidth=doorWidth;
    if(!court){
      // Legacy placement when the registered entrance is disabled.
      const pc=[EM[0]+ENX*5,EM[1]+ENZ*5];const gP=Math.min(gh(pc[0],pc[1]),gh(EM[0]+ENX*9.5,EM[1]+ENZ*9.5));
      box(XS,pc,Math.min(gP,Y0)-0.6,EL+8,Y0-0.03-(Math.min(gP,Y0)-0.6),10,ery,0.86);
      const fc=[EM[0]+ENX*11,EM[1]+ENZ*11];const g2=gh(fc[0],fc[1]);const steps=clamp(Math.round((Y0-g2)/0.16),0,8);
      for(let k=0;k<steps;k++){const off=10.2+0.36*k,top=Y0-(k+1)*(Y0-g2)/(steps+1);box(XS,[EM[0]+ENX*off,EM[1]+ENZ*off],g2-0.4,EL+4,top-g2+0.4,0.36,ery,0.88);}
    }
    // '박 물 관': 입구동 석재 띠 가운데(유리 위, 두겁 아래)
    {const y0=Y0+GLH+0.25,hh=HE-CAP-GLH-0.5,w=Math.min(EL*0.8,hh*5.2);const f=[EM[0]+ENX*0.03,EM[1]+ENZ*0.03];
      const L=[f[0]-RT[0]*w/2,f[1]-RT[1]*w/2],Rr=[f[0]+RT[0]*w/2,f[1]+RT[1]*w/2];
      quad(XT,[L[0],y0,L[1],ENX,0,ENZ,0,0.4,1],[Rr[0],y0,Rr[1],ENX,0,ENZ,0.78,0.4,1],[Rr[0],y0+hh,Rr[1],ENX,0,ENZ,0.78,1,1],[L[0],y0+hh,L[1],ENX,0,ENZ,0,1,1]);}}
  // '70': 원통 꼭대기, 서남서쪽을 봄
  if(DR){const ang=Math.atan2(-.056,-1),nx=Math.cos(ang),nz=Math.sin(ang);const r=DR.r+0.05,cx=DR.x+nx*r,cz=DR.z+nz*r;const RT=[nz,-nx];const w=1.362,h=1.06,y0=Y0+HD-CAP-1.19;
    const L=[cx-RT[0]*w/2,cz-RT[1]*w/2],Rr=[cx+RT[0]*w/2,cz+RT[1]*w/2];
    quad(XT,[L[0],y0,L[1],nx,0,nz,0.8,0,1],[Rr[0],y0,Rr[1],nx,0,nz,0.97,0,1],[Rr[0],y0+h,Rr[1],nx,0,nz,0.97,0.5,1],[L[0],y0+h,L[1],nx,0,nz,0.8,0.5,1]);}
  // 옥상 설비: 전시동 지붕에 실외기 줄, 환기 상자, 날개 지붕에 작은 상자
  let kit=0;{sd=7010;const tz=zones.filter(z=>z[1]===HB);const spots=[];
    for(let t=0;t<120&&kit<7;t++){const z=tz[(rnd()*tz.length)|0];if(!z)break;const poly=z[0];const xs=poly.map(v=>v[0]),zs=poly.map(v=>v[1]);
      const x=Math.min(...xs)+rnd()*(Math.max(...xs)-Math.min(...xs)),zz=Math.min(...zs)+rnd()*(Math.max(...zs)-Math.min(...zs));
      if(!pip(x,zz,poly)||inDrum(x,zz,3)||(Math.abs(x-crown[0])<9&&Math.abs(zz-crown[1])<8))continue;
      let edge=1e9;for(let i=0;i<poly.length;i++){const A=poly[i],B=poly[(i+1)%poly.length];const dx=B[0]-A[0],dz=B[1]-A[1],L2=dx*dx+dz*dz||1;const tt=clamp(((x-A[0])*dx+(zz-A[1])*dz)/L2,0,1);edge=Math.min(edge,Math.hypot(A[0]+dx*tt-x,A[1]+dz*tt-zz));}
      if(edge<3.2||spots.some(s=>Math.hypot(s[0]-x,s[1]-zz)<6))continue;spots.push([x,zz]);const y=roofY;
      if(kit%3===0)box(XS,[x,zz],y,4.2,2.1,2.6,0,0.8);else for(let j=-1;j<=1;j++)box(XS,[x+j*1.15,zz],y,0.95,0.9,0.7,0,0.84);kit++;}}

  /* 재질, 메시 */
  const S=MOBILE?256:512;
  const MS=addFillLight(new T.MeshLambertMaterial({color:"#ffffff",map:stoneTex(S),vertexColors:true}),U_FILL);
  const MK=addFillLight(new T.MeshLambertMaterial({color:"#ffffff",map:capTex(),vertexColors:true}),U_FILL);
  const MG=new T.MeshPhongMaterial({color:"#ffffff",map:glassTex(false),vertexColors:true,specular:0x6f7c86,shininess:70,emissive:0xffd59a,emissiveMap:glassTex(true),emissiveIntensity:0});
  const MT=new T.MeshLambertMaterial({map:signTex(),transparent:true,alphaTest:0.25,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const geo=toGeo([[CS,0],[CK,1],[CG,2]]);
  if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=[MS,MK,MG];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.visible=true;m.userData.museum70=1;m.updateMatrixWorld(true);
  const det=new T.Mesh(toGeo([[XS,0],[XT,1]]),[MS,MT]);det.name="museum70-detail";det.castShadow=true;det.receiveShadow=true;m.add(det);
  if(pines)det.add(pines);

  b.custom=true;b.fl=2;b.h=HMAX;b.ground=gmin;b.top=Y0+HMAX;b.H=b.top-gmin;if(b.labelS)b.labelS.position.y=b.top+5;
  b.museum70={Y0};
  if(court)API.floorAt=(x,z)=>b.collapsed?null:court.world(x,z);

  /* 매 0.3초: 세부 거리 숨김, 밤 유리 불빛, 채움빛 */
  const NEAR=MOBILE?450:700;let hemi=null;
  const tick=()=>{try{const c=G.camera.position,d=Math.hypot(c.x-CX,c.z-CZ);det.visible=d<NEAR&&m.visible&&!b.collapsed;
    const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;MG.emissiveIntensity=e*0.9;
    if(!hemi)G.scene.traverse(o=>{if(o.isHemisphereLight&&!hemi)hemi=o;});
    if(hemi){const fk=(window.BUILDINGS&&BUILDINGS.fillK)||1.4;U_FILL.value.copy(hemi.color).lerp(hemi.groundColor,0.35).multiplyScalar(hemi.intensity*fk);}
    API.stats.draws=(m.visible?3:0)+(det.visible?(pines?3:2):0);}catch(err){}};
  setInterval(tick,300);tick();
  API.mesh=m;API.detail=det;
  API.stats=Object.assign(API.stats,{Y0:+Y0.toFixed(2),ground:[+gmin.toFixed(2),+gmax.toFixed(2)],drum:DR&&{x:+DR.x.toFixed(1),z:+DR.z.toFixed(1),r:+DR.r.toFixed(2)},
    zones:zones.length,walls:nWall,glass:entranceEnds.length/2,entMid:EM&&[+EM[0].toFixed(1),+EM[1].toFixed(1)],clere:!!vaults.length,roofKit:kit,tris:(geo.index.count+det.geometry.index.count+(pines?pines.count*pines.geometry.index.count:0))/3,tex:S});
  API.ready=true;console.log("[MU]",JSON.stringify(API.stats));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=window.BuildQueue?BuildQueue.wrap("MU",{dong:"70"},()=>{try{build();}catch(e){console.warn("[MU]",e);API.error=String(e);}}):()=>{try{build();}catch(e){console.warn("[MU]",e);API.error=String(e);}};
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
