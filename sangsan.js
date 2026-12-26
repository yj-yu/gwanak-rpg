/* 상산수리과학관 (sangsan.js) — 129동 에셋 스레드, 2026-11-29
   campus.json 의 건물 "수리과학연구동"(d 129, OSM 외곽선, 원래는 4층 16.4m 상자)을 실제 모습에 가까운 원통형 타워 + 낮은 곡면 저층부로 다시 짓는다.
   - 모양 근거: 사용자가 보낸 사진(참고만, 텍스처로 쓰지 않음), OSM 외곽선, 공개 행사 안내 페이지의 위치(129동). 모두 코드로 만든 절차 지오메트리, 절차 캔버스 텍스처.
     원통 타워: 밝은 화강석, 정면의 연속 계단참·난간과 청록색 수직 유리, 층마다 정렬된 사각 창, 상단의 세로 창과 129 표기.
     날개: 촬영된 긴 면의 석재 기둥과 들어간 복도를 4층으로 구성. 타워 밑동에는 곡면 2층, 캐노피와 기둥, 현판.
     외관 사진 https://namu.wiki/w/파일:서울대%20수리과학연구동.jpg — 보이지 않는 방향의 창 수·깊이는 비례 추정.
     둘레에 큰 소나무(적송 느낌, 붉은 줄기 + 납작한 솔잎 덩이).
   - 위치: 외곽선 동쪽 둥근 부분(꼭짓점 4~9)에 내접원을 맞춰 원통 중심 C, 반지름 R 을 정했다(내접원 7.24m, 원호 꼭짓점 4, 5 까지 7.6~8.7m → 7.7m).
     입구는 원통 둘레에서 가장 가까운 길(노드) 쪽. 층수는 사진 판독으로 타워 6층, 저층부 2층(추정).
   - 충돌, 길찾기: b.p 는 그대로 둔다(이름표, 문, 건물 카드, 부수기 유지). b.mesh 는 새 지오메트리로 바꿔 쓴다.
   - 그리기 호출: b.mesh(타워 석재 1 + 저층부 석재 1) = 2, 가까이(300m, 휴대폰 170m) 오면 현판 1 + 소나무 InstancedMesh 1 = 최대 4.
     현판, 소나무는 b.mesh 의 자식이라 부수기, 숨김, 배치 정합(placement-fix)이 건물과 같이 다룬다.
   - 이름표: '상산수리과학관 (129동)'. 실명은 넣지 않는다(호를 딴 건물 이름만).
   - ?sangsan=0 이면 아무것도 안 한다(buildings.js 가 일반 건물로 짓는다).
   API: window.Sangsan = { ready, off, C, R, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const DONG="129",LABEL="상산수리과학관 (129동)";
const API=window.Sangsan={ready:false,off:QS.get("sangsan")==="0",stats:{}};
if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const PI=Math.PI,D2R=PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=129;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 배치 (campus.json 미터 좌표: x 동쪽, z 남쪽). 각 θ = atan2(dz,dx) ───────── */
const C=[-119.6,485.5],R=7.7;          // 원통 중심, 반지름(외곽선 동쪽 둥근 부분의 내접원 + 원호 꼭짓점)
const TF=6,FH=3.68,TPAR=1.2;             // 타워 층수(사진 판독, 추정), 층고, 파라펫
const LF=2,LPAR=1.2,RO=R+3.4;           // 저층부 층수, 곡면 벽 반지름
const SEG=MOBILE?36:44;                 // 원통 세그먼트
// 서쪽 날개: 외곽선 꼭짓점 10~18, 0~3 + 타워 안쪽 점 하나(꼭짓점 4~9 는 원통이 대신한다)
const WING=[[-124.5,482.5],[-127.5,477.1],[-129.1,474.8],[-124.9,472.4],[-129.1,444.7],[-137.2,445.6],[-145.3,445.6],[-145.7,453.6],[-142.9,477.6],[-138.6,478.1],[-138.1,484.2],[-136.5,486.0],[-134.8,488.0],[-129.6,488.0]];

/* ───────── 지오메트리 도우미 ───────── */
const {acc:Acc,tri,quad}=BuildingGeometry;
const toGeo=FacadeOpening.geometry;

function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
const at=(t,r)=>[C[0]+Math.cos(t)*r,C[1]+Math.sin(t)*r];
const wrap2=a=>{a%=2*PI;return a<0?a+2*PI:a;};
const inArc=(t,a0,a1)=>wrap2(t-a0)<=wrap2(a1-a0);// a0 → a1 (θ 증가 방향)

/* ───────── 텍스처 (절차 캔버스) ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h;return [c,c.getContext("2d")];}
function canvasTex(c,repeat){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;}else{t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;}return t;}
const STONE=[[220,218,210],[222,221,214],[210,212,210],[216,216,209],[208,207,202]];// 베이지, 밝은 회색 화강석
// 석재 판석: 가로 줄눈 jh(m)마다, 세로 줄눈 jw(m)마다 반 칸 엇갈림. 줄(행)마다 베이지/회색 쏠림
function stoneFill(g,W,H,pxm,pym,jh,jw){const rows=Math.ceil(H/(jh*pym))+1;
  for(let r=0;r<rows;r++){const y0=H-(r+1)*jh*pym,bias=rnd()<0.45?0:2;const off=(r%2)*jw*pxm*0.5;
    for(let x=-off;x<W;x+=jw*pxm){const s=STONE[(bias+Math.floor(rnd()*3))%STONE.length],k=0.96+rnd()*0.07;
      g.fillStyle=`rgb(${s[0]*k|0},${s[1]*k|0},${s[2]*k|0})`;g.fillRect(x,y0,jw*pxm+1,jh*pym+1);}}
  for(let i=0;i<W*H/90;i++){const v=rnd()<0.5?40:255;g.fillStyle=`rgba(${v},${v},${v},${0.04+rnd()*0.07})`;g.fillRect(rnd()*W,rnd()*H,1+rnd()*1.5,1+rnd()*1.5);}// 화강석 알갱이
  g.fillStyle="rgba(95,88,78,0.5)";for(let r=0;r<rows;r++){const y=H-r*jh*pym;g.fillRect(0,y-1,W,Math.max(1,pym*0.03));}
  g.fillStyle="rgba(95,88,78,0.18)";for(let r=0;r<rows;r++){const y0=H-(r+1)*jh*pym,off=(r%2)*jw*pxm*0.5;for(let x=-off;x<W;x+=jw*pxm)g.fillRect(x,y0,Math.max(1,pxm*0.025),jh*pym);}}
/* ───────── 짓기 ───────── */
let G=null,b=null;
function build(){
  const windowBays=BuildingGeometry.openings();
  b=G.BYDONG&&G.BYDONG.get(DONG)||G.B.find(o=>o.dong===DONG);if(!b){console.warn("[SANGSAN] 129동 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  // 이름표(기존 이름표 스프라이트의 그림만 바꿔 polish.js 처리 유지)
  b.label=LABEL;
  // 입구 방향: 원통 둘레 6m 밖 점 중 가장 가까운 길 노드 쪽(외곽선 밖인 곳만)
  const NODES=G.NODES||[];let te=PI/2,bd=1e9;
  for(let k=0;k<72;k++){const t=k/72*2*PI,q=at(t,R+6);if(pip(q[0],q[1],b.p)||pip(q[0],q[1],WING))continue;
    let m=1e9;for(const n of NODES){const d=Math.hypot(n[0]-q[0],n[1]-q[1]);if(d<m)m=d;}if(m<bd){bd=m;te=t;}}
  // 날개 쪽 방향, 곡면 벽 범위(입구 옆에서 날개 너머까지)
  let wx=0,wz=0;for(const q of WING){wx+=q[0];wz+=q[1];}const tw=Math.atan2(wz/WING.length-C[1],wx/WING.length-C[0]);
  const a0=wrap2(te+22*D2R);let a1=wrap2(tw+60*D2R);if(wrap2(a1-a0)<100*D2R)a1=wrap2(a0+200*D2R);
  // 높이: 입구 바닥 YT0(원통 둘레 지면 최고점), 저층부는 같은 바닥에서 2층
  let gmin=1e9,gmax=-1e9;for(let k=0;k<SEG;k++){const q=at(k/SEG*2*PI,R),h=gh(q[0],q[1]);gmin=Math.min(gmin,h);gmax=Math.max(gmax,h);}
  let wmin=1e9,wmax=-1e9;for(const q of WING){const h=gh(q[0],q[1]);wmin=Math.min(wmin,h);wmax=Math.max(wmax,h);}
  const YT0=gmax+0.05,YW=YT0+TF*FH+TPAR,YL=Math.max(YT0,wmax)+LF*FH+LPAR;
  const Yb=Math.min(gmin,wmin)-0.7,Yt=YW-0.6;
  const circ=2*PI*R;

  /* 타워 텍스처: 1024², 위 960px = 원통 둘레 전체 × (Yb~Yt), 아래 64px = 민 석재(코니스, 지붕) */
  const TW=MOBILE?512:1024,TH=TW*15/16;const pxm=TW/circ,pym=TH/(Yt-Yb);
  const yPx=y=>(Yt-y)*pym;
  const [tc,tg]=cv(TW,TW);sd=129;stoneFill(tg,TW,TH,pxm,pym,0.88,1.7);
  tg.fillStyle="rgb(214,207,193)";tg.fillRect(0,TH,TW,TW-TH);
  // 땅 근처 얼룩, 파라펫 아래 그늘
  {const gr=tg.createLinearGradient(0,yPx(YT0+1.2),0,yPx(Yb));gr.addColorStop(0,"rgba(70,62,50,0)");gr.addColorStop(1,"rgba(70,62,50,0.35)");tg.fillStyle=gr;tg.fillRect(0,yPx(YT0+1.2),TW,TH-yPx(YT0+1.2));}
  // The road-facing drum has stacked recessed landings, a tall glazed strip on
  // its left and small square windows aligned down the adjoining round wall.
  const WINS=[];
  const cut=(left,right,bottom,top,kind)=>WINS.push({left,right,bottom,top,kind});
  cut(-1.80,1.80,YT0+.03,YT0+3.05,"door");
  cut(3.18,5.71,YT0+.35,YT0+FH*5.02,"stair");
  for(let f=1;f<TF-1;f++)cut(-2.59,2.59,YT0+f*FH+.72,YT0+(f+1)*FH-.18,"landing");
  for(let f=0;f<TF;f++){
    const xs=f===TF-1?[-4.4,-6.65,-9,-13.8,-18,8.3,13.5,18.1]:[-4.75,-9.6,-14.4,-19.1,8.55,13.45,18.4];
    for(const x of xs){
      if(f<LF&&inArc(te+x/R,a0-.1,a1+.1))continue;
      const high=f===TF-1,half=high?.57:.75;
      cut(x-half,x+half,YT0+f*FH+(high?.43:1.03),YT0+(f+1)*FH-(high?.07:1.01),high?"slit":"square");
    }
  }
  // Keep granite, reveals, curtain glass and narrow aluminium profiles in one
  // material. These plain swatches sit below the wall area of the tower atlas.
  const margin=TW-TH,sw={dark:.605,frame:.675,glass:.745,stair:.815,lit:.885,metal:.955};
  const colors={dark:"#737371",frame:"#464b4c",glass:"#5990a3",stair:"#288cab",lit:"#6f95a1",metal:"#9ca4a6"};
  const [rc,rg]=cv(TW,TW);rg.fillStyle="rgb(0,207,3)";rg.fillRect(0,0,TW,TW);
  const [ec,eg]=cv(TW,TW);eg.fillStyle="#000";eg.fillRect(0,0,TW,TW);
  for(const [kind,u] of Object.entries(sw)){
    const start=(u-.028)*TW,width=.056*TW,glass=kind==="glass"||kind==="stair"||kind==="lit";
    const gr=tg.createLinearGradient(0,TH,0,TW);gr.addColorStop(0,glass?"#81c5db":colors[kind]);gr.addColorStop(1,colors[kind]);
    tg.fillStyle=gr;tg.fillRect(start,TH,width,margin);rg.fillStyle=glass?"rgb(0,48,92)":"rgb(0,170,12)";rg.fillRect(start,TH,width,margin);
    if(kind==="lit"||kind==="stair"){eg.fillStyle=kind==="lit"?"#ffdeac":"#8b9b95";eg.fillRect(start,TH,width,margin);}
  }
  tg.fillStyle="#767d7a";tg.textAlign="center";tg.textBaseline="middle";tg.font="500 "+Math.round(pym*.97)+"px Arial";
  tg.fillText("129",TW*.5,yPx(YT0+FH*5.62));
  const tTex=canvasTex(tc,false),tEm=canvasTex(ec,false),tRm=canvasTex(rc,false);tRm.colorSpace=T.NoColorSpace;

  /* 낮은 곡면 석재 텍스처(반복): 512×256 = 가로 12m × 세로 2층(7.2m) */
  const LW=512,LH=256,lpx=LW/12,lpy=LH/(LF*FH);const [lc,lg]=cv(LW,LH);sd=7;stoneFill(lg,LW,LH,lpx,lpy,0.6,2.4);
  const lTex=canvasTex(lc,true);
  /* 타워 지오메트리 (재질 0) */
  const TA=Acc(),LA=Acc();
  const vT=y=>1-(Yt-y)/(Yt-Yb)*TH/TW,vPlain=1-(TH+32)/TW;
  const aoK=(y,g0)=>clamp(0.72+0.28*(y-g0)/2.4,0.72,1);
  const halfCirc=circ*.5;
  const stops=new Set([-halfCirc,halfCirc]);
  for(let i=1;i<SEG;i++)stops.add(-halfCirc+i*circ/SEG);
  for(const o of WINS){stops.add(o.left);stops.add(o.right);}
  const sorted=[...stops].sort((a,b)=>a-b);
  const coord=(x,d)=>at(te+x/R,R+d);
  function point(x,y,d,n,kind,light=1,v=.42){
    const ang=te+x/R,cs=Math.cos(ang),sn=Math.sin(ang),q=coord(x,d);
    const uv=kind==="stone"?[.5-x/circ,vT(y)]:[sw[kind],(1-v)*(1-TH/TW)];
    return [q[0],y,q[1],-sn*n[0]+cs*n[2],n[1],cs*n[0]+sn*n[2],...uv,light];
  }
  function curvedFace(l,r,loL,loR,hiL,hiR,d,kind,k=1){
    const n=[0,0,1];
    quad(TA,point(l,loL,d,n,kind,k,.78),point(r,loR,d,n,kind,k,.78),point(r,hiR,d,n,kind,k,.22),point(l,hiL,d,n,kind,k,.22));
  }
  for(let i=0;i<sorted.length-1;i++){
    const l=sorted[i],r=sorted[i+1],mid=(l+r)/2,ql=coord(l,0),qr=coord(r,0);
    let yl=gh(...ql)-.59,yr=gh(...qr)-.59;
    const holes=WINS.filter(o=>mid>o.left&&mid<o.right).sort((a,b)=>a.bottom-b.bottom);
    for(const o of holes){
      if(o.bottom>Math.max(yl,yr))curvedFace(l,r,yl,yr,o.bottom,o.bottom,0,"stone");
      yl=yr=o.top;
      if(o.kind!=="landing")continue;
      // The upper edge of each round granite parapet returns a little beyond the drum.
      // At street level the granite parapets are solid and the rear doorway sits in the side shadow.
      curvedFace(l,r,o.bottom,o.bottom,o.bottom+.34,o.bottom+.34,0,"stone",.94);
      const trim=o.bottom+.31;
      curvedFace(l,r,trim,trim,trim+.075,trim+.075,.085,"stone",.90);
      const n=[0,1,0];
      quad(TA,point(l,trim+.075,.085,n,"stone"),point(r,trim+.075,.085,n,"stone"),point(r,trim+.075,0,n,"stone"),point(l,trim+.075,0,n,"stone"));
      // A curved parapet conceals the floor slab. The landing and its door
      // stand well behind it and the curved metal rail returns to the stone.
      curvedFace(l,r,o.bottom,o.bottom,o.top,o.top,-1.88,mid>1.25&&mid<2.29?"glass":"dark",.66);
      for(const [y,sign] of [[o.bottom,1],[o.top,-1]]){
        const n=[0,sign,0];quad(TA,point(l,y,0,n,"dark"),point(r,y,0,n,"dark"),point(r,y,-1.88,n,"dark"),point(l,y,-1.88,n,"dark"));
      }
      for(const rise of [.42])curvedFace(l,r,o.bottom+rise,o.bottom+rise,o.bottom+rise+.049,o.bottom+rise+.049,-.09,"metal");
    }
    if(Math.min(yl,yr)<Yt)curvedFace(l,r,yl,yr,Yt,Yt,0,"stone");
  }
  for(const [idx,o] of WINS.entries()){
    const {left,right,bottom,top,kind}=o;
    if(kind==="landing"){
      for(const [x,sign] of [[left,1],[right,-1]]){
        const n=[sign,0,0];quad(TA,point(x,bottom,0,n,"stone"),point(x,top,0,n,"stone"),point(x,top,-1.88,n,"dark"),point(x,bottom,-1.88,n,"dark"));
      }
      for(const x of [-1.80,0,1.80])curvedFace(x-.023,x+.023,bottom,bottom,bottom+.38,bottom+.38,-.08,"metal");
      continue;
    }
    const isStair=kind==="stair",door=kind==="door",height=top-bottom;
    const emit=(piece,qs,n)=>{
      const finish=piece==="glass"?(isStair?"stair":idx%4===0?"lit":"glass"):piece==="frame"?"frame":"dark";
      quad(TA,...qs.map(([x,y,d])=>point(x,y,d,n,finish,1,.84-.64*(y-bottom)/height)));
    };
    windowBays.add(emit,{left,right,bottom,top,depth:isStair?.29:.24,frame:isStair?.075:.055,frameDepth:.08,
      verticals:door?[.25,.5,.75]:[],horizontals:isStair?[.2,.4,.6,.8]:door?[.82]:kind==="square"?[.67]:[],sillProjection:kind==="square"?.072:0});
  }
  for(let k=0;k<SEG;k++){const t0=k/SEG*2*PI,t1=(k+1)/SEG*2*PI;const q0=at(t0,R),q1=at(t1,R);const n0=[Math.cos(t0),0,Math.sin(t0)],n1=[Math.cos(t1),0,Math.sin(t1)];
    // 코니스 띠: 바깥 면, 아랫면, 윗면, 파라펫 안쪽 면
    const RC=R+0.22,RI=R-0.3;const c0=at(t0,RC),c1=at(t1,RC),i0=at(t0,RI),i1=at(t1,RI),P=(q,y,n,k2)=>[q[0],y,q[1],n[0],n[1],n[2],0.5,vPlain,k2];
    quad(TA,P(c0,Yt,n0,0.95),P(c1,Yt,n1,0.95),P(c1,YW,n1,1.02),P(c0,YW,n0,1.02));
    const dn=[0,-1,0],up=[0,1,0];quad(TA,P(q0,Yt,dn,0.7),P(c0,Yt,dn,0.7),P(c1,Yt,dn,0.7),P(q1,Yt,dn,0.7));
    quad(TA,P(i0,YW,up,1),P(c0,YW,up,1),P(c1,YW,up,1),P(i1,YW,up,1));
    const in0=[-n0[0],0,-n0[2]],in1=[-n1[0],0,-n1[2]];quad(TA,P(i0,YW-0.6,in0,0.8),P(i1,YW-0.6,in1,0.8),P(i1,YW,in1,0.9),P(i0,YW,in0,0.9));
    // 지붕 원판(회색 시트 느낌: 석재 색을 어둡게)
    tri(TA,[C[0],YW-0.6,C[1],0,1,0,0.5,vPlain,0.62],[i0[0],YW-0.6,i0[1],0,1,0,0.5,vPlain,0.6],[i1[0],YW-0.6,i1[1],0,1,0,0.5,vPlain,0.6]);}
  // 옥상 설비 한 덩이(계단실): 타워 지붕 위 작은 상자
  box(TA,at(te+PI,R*0.35),YW-0.6,2.6,2.4,2.2,te,()=>[0.5,vPlain],0.88);

  /* 저층부 지오메트리 (재질 1): 서쪽 날개 + 타워 밑동 곡면 벽 + 입구 캐노피, 기둥 */
  const uL=(s)=>s/12,vL=y=>(y-YT0)/(LF*FH);
  // The long wing behind the entrance has stacked accessible galleries and
  // rectangular granite piers. Its roof steps down from the six-storey drum.
  const wingTop=YT0+4.5*FH;
  const wallsOf=poly=>{
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      if(length<.05)continue;
      const tx=dx/length,tz=dz/length,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
      if(Math.hypot(mx-C[0],mz-C[1])<R-.2)continue;
      let nx=tz,nz=-tx;if(pip(mx+nx*.3,mz+nz*.3,poly)){nx=-nx;nz=-nz;}
      const low=Math.min(gh(...a),gh(...b),YT0)-.6;
      function q(x,y,d,n,kind,k=1){
        const blank=kind==="stone",u=blank?.23+((x*.018)% .32):sw[kind],v=blank?vT(y):.028;
        return [a[0]+tx*x+nx*d,y,a[1]+tz*x+nz*d,tx*n[0]+nx*n[2],n[1],tz*n[0]+nz*n[2],u,v,k];
      }
      function surface(l,r,lo,hi,d,kind,k){
        const n=[0,0,1];quad(TA,q(l,lo,d,n,kind,k),q(r,lo,d,n,kind,k),q(r,hi,d,n,kind,k),q(l,hi,d,n,kind,k));
      }
      const bays=Math.max(1,Math.round(length/3.75)),pitch=length/bays,gallery=length>17,small=length<2.6;
      for(let j=0;j<bays;j++){
        const l=pitch*j,r=l+pitch;
        surface(l,r,low,YT0+.56,0,"stone");
        if(small){surface(l,r,YT0+.56,wingTop,0,"stone");continue;}
        for(let f=0;f<4;f++){
          const lo=YT0+f*FH+.56,hi=lo+FH;
          const inset=gallery?.28:Math.min(.95,pitch*.27);
          const opening={left:l+inset,right:r-inset,bottom:lo+(gallery?.41:.79),top:hi-(gallery?.35:.63)};
          const emit=(kind,qs,n)=>{
            const finish=kind==="wall"?"stone":kind==="glass"?((f+j)%3===1?"lit":"glass"):kind==="frame"?"frame":"dark";
            quad(TA,...qs.map(([x,y,d])=>q(x,y,d,n,finish,kind==="reveal"?.87:1)));
          };
          const o=opening;
          surface(l,r,lo,o.bottom,0,"stone");surface(l,r,o.top,hi,0,"stone");
          surface(l,o.left,o.bottom,o.top,0,"stone");surface(o.right,r,o.bottom,o.top,0,"stone");
          windowBays.add(emit,{...o,depth:gallery?.94:.25,frame:.066,frameDepth:.08,verticals:gallery?[.49]:[],horizontals:[.68]});
          if(gallery){
            for(const dy of [.33,.52])surface(o.left,o.right,o.bottom+dy,o.bottom+dy+.046,-.095,"metal");
            surface(l+pitch*.5-.026,l+pitch*.5+.026,o.bottom,o.bottom+.55,-.09,"metal");
          }
        }
        surface(l,r,YT0+4*FH+.56,wingTop,0,"stone");
      }
    }
  };
  wallsOf(WING);
  {const ix=T.ShapeUtils.triangulateShape(WING.map(q=>new T.Vector2(q[0],q[1])),[]);
    for(const [i,j,k] of ix){const P=q=>[q[0],wingTop,q[1],0,1,0,.51,vPlain,.75];tri(TA,P(WING[i]),P(WING[j]),P(WING[k]));}}
  // Short, deeply set square lights in the two-storey curved approach wall.
  const baseArc=wrap2(a1-a0)*RO,baseOpen=[];
  const nBase=Math.max(3,Math.round(baseArc/3.6));
  for(let j=0;j<nBase;j++)for(let f=0;f<LF;f++){
    const x=(j+.5)*baseArc/nBase;
    baseOpen.push({left:x-.61,right:x+.61,bottom:YT0+f*FH+.94,top:YT0+f*FH+2.32});
  }
  const arcStops=new Set([0,baseArc]);
  for(let i=1;i<Math.ceil(baseArc/1.35);i++)arcStops.add(i*baseArc/Math.ceil(baseArc/1.35));
  for(const o of baseOpen){arcStops.add(o.left);arcStops.add(o.right);}
  const arcX=[...arcStops].sort((a,b)=>a-b);
  function basePt(x,y,d,n,finish,k=1){
    const t=a0+x/RO,cs=Math.cos(t),sn=Math.sin(t),p=at(t,RO+d),stone=finish==="stone";
    return [p[0],y,p[1],-sn*n[0]+cs*n[2],n[1],cs*n[0]+sn*n[2],stone?uL(x):sw[finish],stone?vL(y):.027,k];
  }
  function basePatch(l,r,loL,loR,hi){
    const n=[0,0,1];quad(LA,basePt(l,loL,0,n,"stone"),basePt(r,loR,0,n,"stone"),basePt(r,hi,0,n,"stone"),basePt(l,hi,0,n,"stone"));
  }
  for(let i=0;i<arcX.length-1;i++){
    const l=arcX[i],r=arcX[i+1],mid=(l+r)*.5;
    let lY=gh(...at(a0+l/RO,RO))-.6,rY=gh(...at(a0+r/RO,RO))-.6;
    for(const o of baseOpen.filter(h=>h.left<mid&&h.right>mid)){
      if(Math.max(lY,rY)<o.bottom)basePatch(l,r,lY,rY,o.bottom);
      lY=rY=o.top;
    }
    basePatch(l,r,lY,rY,YL);
  }
  for(const [i,o] of baseOpen.entries()){
    windowBays.add((kind,ps,n)=>{
      const finish=kind==="glass"?(i%3===0?"lit":"glass"):kind==="frame"?"frame":"dark";
      quad(TA,...ps.map(([x,y,d])=>basePt(x,y,d,n,finish)));
    },{...o,depth:.23,frame:.045,frameDepth:.067,horizontals:[.64]});
  }

  // 곡면 벽(타워 밑동을 a0 → a1 로 감싸는 2층 띠): 바깥 곡면, 지붕, 양 끝 벽
  {const span=wrap2(a1-a0),n=Math.max(8,Math.round(span/(2*PI)*SEG*1.5));let s=0;
    for(let k=0;k<n;k++){const t0=a0+span*k/n,t1=a0+span*(k+1)/n;const q0=at(t0,RO),q1=at(t1,RO),L=RO*span/n;const n0=[Math.cos(t0),0,Math.sin(t0)],n1=[Math.cos(t1),0,Math.sin(t1)];
      // 둘째 층 바닥 높이의 얇은 띠(사진의 곡면 난간 줄)
      const RB=RO+0.18,b0=at(t0,RB),b1=at(t1,RB),yb=YT0+FH,P=(q,y,nn,k2)=>[q[0],y,q[1],nn[0],nn[1],nn[2],uL(s),0.02,k2];
      quad(LA,P(b0,yb-0.25,n0,0.98),P(b1,yb-0.25,n1,0.98),P(b1,yb+0.2,n1,1.04),P(b0,yb+0.2,n0,1.04));
      quad(LA,P(b0,yb+0.2,[0,1,0],1),P(b1,yb+0.2,[0,1,0],1),P(q1,yb+0.2,[0,1,0],1),P(q0,yb+0.2,[0,1,0],1));
      const r0=at(t0,R-0.1),r1=at(t1,R-0.1),U=q=>[q[0],YL,q[1],0,1,0,q[0]/12,q[1]/12,0.66];tri(LA,U(r0),U(q0),U(q1));tri(LA,U(r0),U(q1),U(r1));s+=L;}
    for(const [t,sg] of [[a0,-1],[a1,1]]){const p0=at(t,R-0.1),p1=at(t,RO),nn=[-Math.sin(t)*sg,0,Math.cos(t)*sg];const g0=gh(p1[0],p1[1])-0.5;
      const V=(q,y,u)=>[q[0],y,q[1],nn[0],0,nn[2],uL(u),vL(y),aoK(y,g0+0.5)];quad(LA,V(p0,g0,0),V(p1,g0,RO-R),V(p1,YL,RO-R),V(p0,YL,0));}}
  // 입구 캐노피: 원통 앞 곡면 판(te-18° ~ a0), 두께 0.32m, 바깥 끝 기둥 2개
  {const c0=te-18*D2R,c1=a0,n=10,y0=YT0+3.25,y1=y0+0.32,RC2=RO+0.4;
    for(let k=0;k<n;k++){const t0=c0+(c1-c0)*k/n,t1=c0+(c1-c0)*(k+1)/n;const i0=at(t0,R),i1=at(t1,R),o0=at(t0,RC2),o1=at(t1,RC2);
      const P=(q,y,nn,k2)=>[q[0],y,q[1],nn[0],nn[1],nn[2],q[0]/6,q[1]/6,k2];
      quad(LA,P(i0,y1,[0,1,0],0.95),P(o0,y1,[0,1,0],0.95),P(o1,y1,[0,1,0],0.95),P(i1,y1,[0,1,0],0.95));
      quad(LA,P(i0,y0,[0,-1,0],0.8),P(o0,y0,[0,-1,0],0.8),P(o1,y0,[0,-1,0],0.8),P(i1,y0,[0,-1,0],0.8));
      const n0=[Math.cos(t0),0,Math.sin(t0)],n1=[Math.cos(t1),0,Math.sin(t1)];quad(LA,P(o0,y0,n0,1),P(o1,y0,n1,1),P(o1,y1,n1,1),P(o0,y1,n0,1));}
    for(const t of [c0+4*D2R,c0+(c1-c0)*0.62]){const q=at(t,RC2-0.45),g0=gh(q[0],q[1])-0.2;box(LA,q,g0,0.36,y0-g0,0.36,t,(x,y)=>[x/6,y/6],0.97);}
    // 입구 디딤 판
    const q=at(te,R+1.4),g0=gh(q[0],q[1]);box(LA,q,Math.min(g0,YT0)-0.4,4.2,YT0+0.02-(Math.min(g0,YT0)-0.4),2.6,te+PI/2,(x,y)=>[x/6,y/6],0.85);}

  /* 재질, 메시 */
  const MT=new T.MeshStandardMaterial({color:"#ffffff",map:tTex,vertexColors:true,roughness:1,metalness:1,roughnessMap:tRm,metalnessMap:tRm,envMap:window.Render?.envMap||null,emissive:0xffcf73,emissiveMap:tEm,emissiveIntensity:0});
  const ML=new T.MeshLambertMaterial({color:"#ffffff",map:lTex,vertexColors:true,emissive:0x000000});
  const {far:geo,permanent,detailed}=windowBays.models([[TA,0],[LA,1]]);
  // buildings.js 가 먼저 일반 건물로 지었으면 그 LOD 지오메트리를 버린다(tick 이 b.bldGeo 없는 건물은 건너뜀)
  if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=[MT,ML];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.sangsan=1;m.updateMatrixWorld(true);
  const updateFacade=FacadeOpening.streamFacade(b,geo,permanent,MOBILE?110:170,
    ()=>BuildingGeometry.distanceToBuilding(b),detailed,count=>{API.stats.nearBodyTriangles=count;});

  /* 현판: 곡면 벽 위쪽, 입구 옆(입구 위 벽). 캔버스 글자, 금속 느낌 */
  const plaque=(()=>{const W=1024,H=200,[c,g]=cv(W,H);g.clearRect(0,0,W,H);
    const txt="상산 수리과학관";g.textAlign="center";g.textBaseline="middle";g.font="700 104px 'Noto Serif KR','Nanum Myeongjo','IBM Plex Sans KR',serif";
    g.fillStyle="rgba(40,34,28,0.45)";g.fillText(txt,W/2+4,82+5);// 그림자(벽에서 띄운 금속 글자)
    const gr=g.createLinearGradient(0,30,0,130);gr.addColorStop(0,"#9a8d78");gr.addColorStop(0.5,"#5c5246");gr.addColorStop(1,"#3a332b");g.fillStyle=gr;g.fillText(txt,W/2,82);
    g.font="600 30px 'IBM Plex Sans KR',sans-serif";g.fillStyle="#4a4238";g.fillText("SANGSAN MATHEMATICAL SCIENCE BUILDING",W/2,165);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    const A=Acc(),half=2.7/RO,tc=a0+half+3*D2R,y0=YT0+4.55,y1=y0+1.05,rr=RO+0.05,n=12;
    // 밖에서 보면 θ 가 커지는 쪽이 왼쪽 → 글자 u 는 θ 큰 쪽이 0
    for(let k=0;k<n;k++){const t0=tc+half-2*half*k/n,t1=tc+half-2*half*(k+1)/n;const q0=at(t0,rr),q1=at(t1,rr);const n0=[Math.cos(t0),0,Math.sin(t0)],n1=[Math.cos(t1),0,Math.sin(t1)];
      const V=(q,nn,y,u,v)=>[q[0],y,q[1],nn[0],0,nn[2],u,v,1];quad(A,V(q0,n0,y0,k/n,0),V(q1,n1,y0,(k+1)/n,0),V(q1,n1,y1,(k+1)/n,1),V(q0,n0,y1,k/n,1));}
    const mm=new T.Mesh(toGeo([[A,0]]),new T.MeshLambertMaterial({map:t,transparent:true,alphaTest:0.35,depthWrite:false}));mm.geometry.clearGroups();mm.name="sangsan-plaque";mm.renderOrder=2;return mm;})();

  // Keep the planted positions around the institute and share the campus pine model.
  const spots=[];{const isRoad=(x,z)=>!!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z));const bAt=G.buildingAt||(()=>null);
    const cand=[];for(const d of [-48,-70,-95,40,58,215,250]){cand.push(at(te+d*D2R,RO+5.5));}
    for(const q of [[-150.5,462],[-150,474],[-141,440],[-131,440]])cand.push(q);
    sd=57;for(const q of cand){if(spots.length>=(MOBILE?4:6))break;const [x,z]=q;if(bAt(x,z,2.5)||isRoad(x,z)||isRoad(x+2,z)||isRoad(x-2,z)||isRoad(x,z+2)||isRoad(x,z-2))continue;
      if(spots.some(s=>Math.hypot(s[0]-x,s[1]-z)<6))continue;spots.push([x,z]);}}
  sd=77;
  const pines=WoodlandTrees.instances("pine",spots.map(([x,z])=>{
    const scale=.95+rnd()*.35;
    return {x,y:gh(x,z)-.15,z,width:7*scale,height:11*scale,yaw:rnd()*2*PI};
  }));
  pines.castShadow=!MOBILE;pines.receiveShadow=true;pines.name="sangsan-pines";
  m.add(plaque,pines);

  /* 이름표, 높이 정보 */
  const gmn=Math.min(gmin,wmin);b.fl=5;b.floorSource="서울시 건축물대장 표제부, 관악 129동. 지상 5층·지하 1층·23.3m. 입면의 낮은 단과 옥상 띠는 사진 비례.";b.h=TF*FH+TPAR;b.ground=gmn;b.H=YW-gmn;b.top=YW;
  if(b.labelS){const s=b.labelS;try{const ns=G.makeLabel(LABEL);const old=s.material.map;s.material.map=ns.material.map;s.material.needsUpdate=true;
      s.scale.set(ns.scale.x,ns.scale.y,1);if(s.userData)s.userData.pl0=null;old&&old.dispose();ns.material.dispose();}catch(e){}s.position.set(b.c[0],b.top+5,b.c[1]);}

  /* 매 0.3초: 거리 숨김, 밤 창문 */
  const NEAR=MOBILE?170:300;const MB=G.MATS&&G.MATS.brick&&G.MATS.brick[1];
  const tick=()=>{try{updateFacade();const c=G.camera.position,d=Math.hypot(c.x-C[0],c.z-C[1])-RO;const near=d<NEAR;plaque.visible=near;pines.visible=near&&spots.length>0;
    const env=window.Render?.envMap;if(env&&env!==MT.envMap){MT.envMap=env;MT.needsUpdate=true;}
    const e=MB?MB.emissiveIntensity:0,nl=window.NightLights?NightLights.level("lab",0.6):1;MT.emissiveIntensity=e*nl;API.stats.draws=2+(near?1+(pines.visible?1:0):0);}catch(e){}};
  setInterval(tick,300);tick();
  API.C=C;API.R=R;API.mesh=m;API.plaque=plaque;API.pines=pines;
  API.stats=Object.assign(API.stats,{YT0:+YT0.toFixed(2),YW:+YW.toFixed(2),YL:+YL.toFixed(2),wingTop:+wingTop.toFixed(2),entranceDeg:Math.round(wrap2(te)/D2R),wrapDeg:[Math.round(a0/D2R),Math.round(a1/D2R)],
    windows:WINS.length,pines:spots.length,tris:geo.index.count/3,tex:TW});
  API.ready=true;console.log("[SANGSAN]",JSON.stringify(API.stats));
}
// 상자(축 정렬 후 ry 회전): 아랫면 중심 q, 바닥 y0, 크기 w×h×d. uvf(x,y)→[u,v]
function box(A,q,y0,w,h,d,ry,uvf,k){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]]];
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];const L=vs.map(v=>{const p=P(v[0],v[1],v[2]);const uv=uvf(v[0]+v[2],v[1]);return [p[0],p[1],p[2],nw[0],nw[1],nw[2],uv[0],uv[1],k*(n[1]>0?1:0.9)];});quad(A,L[0],L[1],L[2],L[3]);}}

/* ───────── 시작: 길(지면 높이), 건물 그래픽(buildings.js)이 끝난 뒤 ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera&&g.makeLabel){G=g;
    const run=()=>{try{build();}catch(e){console.warn("[SANGSAN]",e);API.error=String(e);}};
    const qRun=window.BuildQueue?BuildQueue.wrap("SANGSAN",{dong:"129"},run):run;
    const go=()=>{(function bw(k){const BL=window.BUILDINGS;if(!BL||BL.off||BL.ready||k>80){qRun();}else setTimeout(()=>bw(k+1),150);})(0);};
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
