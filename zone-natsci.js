/* 자연과학대학, 약학대학 구역 건물 (zone-natsci.js), 2026-11-29 구역 건물 에셋 작업
   나무위키 '서울대학교/관악캠퍼스/시설 목록' 사진(참고만, 텍스처로 쓰지 않음)을 보고 일반 상자로 지어지던 동을 절차 모델로 다시 짓는다.
   맡은 동: 18, 19(첨단융합학부, 가장 공들임), 22, 23, 24, 25, 25-1, 26, 27, 28, 56(자연대), 20, 21, 29, 141, 142, 143(약대).
   - 외벽: 캔버스 아틀라스 1장(6 x 6 칸, 한 칸 = 3.6m 한 칸 x 한 층). 붉은 벽돌 펀칭 창, 흰 띠 창, 짙은 갈색 벽돌 + 흰 콘크리트 격자,
     회색 벽돌 격자, 주황 벽돌 띠창, 구리색 금속 패널, 짙은 금속 + 유리 띠, 갈색 세로 핀, 흰 석재 세로 틈창, 베이지 타일,
     유리 커튼월 여러 가지, 흰 콘크리트, 화강석 기단, 태양광, 동 번호 사인. 모두 절차 생성(내려받는 파일 0).
   - 재질 1개(MeshStandard, 거칠기와 금속 맵, Render.envMap 반사) → 건물마다 그리기 호출 1(b.mesh 하나에 외벽, 처마, 난간, 계단탑, 캐노피, 사인 모두).
     예전 일반 상자(벽 + 지붕 그룹 2~6)보다 줄어든다. 일반 시야(700m, 휴대폰 450m) 안에서 숨기는 부품 없음.
   - 밤 창: 발광 마스크(칸 종류별 창 위치)를 uv1 채널에 따로 깔고 window.NightLights.patch(cells [36,1]) 로 칸마다 켜고 끈다.
   - 충돌, 길찾기 외곽(b.p), 문(b.door), 건물 카드, 실내 진입, 이름표는 그대로. b.fl, b.top, b.H, 이름표 높이만 모델에 맞춘다.
   - 지형: Roads.groundHeight(없으면 G.hAt). 1층 바닥 = 외곽선에서 가장 낮은 지면 + 0.12m, 비탈 위쪽 벽은 땅속 부분을 그리지 않는다.
   - ?natsci=0 이면 아무것도 안 한다(buildings.js 가 일반 상자로 짓는다). ?natsci=18,19 처럼 동 목록을 주면 그 동만.
   API: window.ZoneNatsci = { ready, off, owns(dong), stats, list } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const DONGS=["18","19","22","23","24","25","25-1","26","27","28","56","56-1","20","21","29","141","142","143","46","65","66","69","139","139-1","45","47","48","48-1","61"];
// Individually identified above-ground storeys and heights, Seoul OA-22422 / OA-22424.
// A zero height in the source means the register supplied no measurement.
const register={"18":[5,22.6],"19":[4,0],"25-1":[6,26.95],"26":[5,23.4],"28":[5,25.7],"56":[5,20.9],
  "20":[5,21.4],"29":[3,0],"141":[4,19.4],"142":[5,24.9],"143":[6,26.3],"46":[2,11.8],
  "65":[2,12.6],"69":[7,34.95],"139":[4,17.85],"139-1":[2,11],"45":[3,0],
  "47":[3,10.8],"48":[1,5.25],"48-1":[1,4.95]};
const q=QS.get("natsci");
const ONLY=q&&q!=="0"&&q!=="1"?new Set(q.split(",")):null;
const API=window.ZoneNatsci={ready:false,off:q==="0",stats:{},list:DONGS.filter(d=>!ONLY||ONLY.has(d))};
API.owns=d=>!API.off&&API.list.includes(String(d));
// Surface lettering transcribed from campus-map and department photographs.
// World-space quads share one atlas across the science and engineering batches.
window.CampusInscriptions=(()=>{
  let material;
  const slots=new Map();
  const font="'Apple SD Gothic Neo','Malgun Gothic',Arial,sans-serif";
  function atlas(){
    const c=document.createElement("canvas");c.translate=false;c.width=c.height=1024;
    const g=c.getContext("2d");
    function cell(id,x,y,w,h,draw){
      g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
      const line=(s,c,px,u,v,max=w-6,weight=600)=>{
        g.font=weight+" "+px+"px "+font;g.fillStyle=c;g.textBaseline="middle";g.textAlign="center";SignLettering.line(g,s,u,v,max);
      };
      draw(line,w,h);g.restore();slots.set(id,[x+1,y+1,w-2,h-2]);
    }
    const text=(id,x,y,w,h,s,color,size,bg)=>cell(id,x,y,w,h,(line)=>{
      if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h);}line(s,color,size,w/2,h/2);
    });
    for(const [i,id] of ["22","23","24","25-1","27"].entries()){
      text("access-"+id,895,i*66,125,60,id+"동",i<3?"#294f8a":"#f8f8ef",44);
    }
    text("25-entry",0,0,192,80,"25동","#293137",69);
    text("61-portal",0,88,768,75,"Center for Teaching & Learning","#204a83",65);
    text("61-number",204,0,125,80,"61","#f8f9ed",78,"#244c7f");
    text("142-entry",345,0,185,80,"142동","#e3a950",60,"#255391");
    text("30-2-cafe",0,170,512,74,"TOOGOOD","#ffffeb",68);
    Array.from("액체질소").forEach((ch,i)=>text("139-tank-"+i,526+i*52,173,51,52,ch,"#bf5050",45));
    cell("139-tank-plate",526,227,62,20,()=>{
      g.fillStyle="#537d60";g.beginPath();g.moveTo(1,5);g.lineTo(31,1);g.lineTo(60,5);
      g.lineTo(60,15);g.lineTo(31,19);g.lineTo(1,15);g.closePath();g.fill();
    });
    cell("139-dials",595,227,72,20,()=>{
      for(const u of [19,53]){
        g.fillStyle="#3c4241";g.beginPath();g.arc(u,10,9,0,2*Math.PI);g.fill();
        g.fillStyle="#cccec6";g.beginPath();g.arc(u,10,6.1,0,2*Math.PI);g.fill();
        g.strokeStyle="#393c3b";g.lineWidth=2;g.beginPath();g.moveTo(u,10);g.lineTo(u+3,6);g.stroke();
      }
    });
    text("310-engineering",520,426,245,23,"ENGINEERING","#69352d",22);
    text("310-house",896,337,125,22,"엔지니어하우스","#36372e",19);
    text("42-lintel",0,252,768,86,"해양시스템공학연구소","#9a7d45",76);
    text("58-tower",540,0,165,80,"58","#f1f0e8",78);
    text("64-lawn",0,346,512,96,"SNUHALL","#fdf9ed",89);
    cell("33-link",520,345,248,29,(line,w,h)=>{
      line("❮32","#303630",16,24,h/2,41);line("ENGINEERING","#be6d35",20,w/2,h/2,144);
      line("33❯","#303630",16,w-25,h/2,41);
    });
    cell("48-plate",0,450,510,285,(line,w,h)=>{
      g.fillStyle="#796951";g.fillRect(0,0,w,h);g.fillStyle="#425d50";g.fillRect(5,5,w-10,h-10);
      g.strokeStyle="#9d8c71";g.lineWidth=2;g.strokeRect(13,13,w-26,h-26);
      line("서 울 대 학 교","#c6ae87",54,w/2,53);
      line("지 진 관 측 소","#c6ae87",54,w/2,118);
      line("Seismological Observatory","#c6ae87",30,w/2,189);
      line("Seoul National University","#c6ae87",30,w/2,235);
    });
    cell("65-stone",782,0,104,400,(line,w,h)=>{
      g.fillStyle="#304e58";g.fillRect(0,0,w,h);g.fillStyle="#e4b928";g.beginPath();g.arc(w/2,46,32,0,Math.PI*2);g.fill();
      line("G65","#fff7d7",19,w/2,46);Array.from("교수회관").forEach((c,i)=>line(c,"#f2f0df",45,w/2,124+i*66));
    });
    function board(id,x,y,badge,title){
      cell(id,x,y,493,122,(line,w,h)=>{
        g.fillStyle="#25618b";g.fillRect(0,0,w,h);g.fillStyle="#165479";g.fillRect(3,52,w-6,h-55);
        g.fillStyle="#edbc39";g.beginPath();g.arc(39,27,24,0,Math.PI*2);g.fill();
        line(badge,"#fffbeb",16,39,28,44);line(title,"#fffdf0",26,278,27,416);
      });
    }
    board("45-board",520,452,"G45","물리천문학부(천문학전공)");
    board("41-board",520,580,"G41","선박구조실험동");
    board("135-board",520,708,"","에너지자원신기술연구소");
    text("140-1-wing",520,838,242,63,"140-1","#869199",57);
    text("140-2-wing",769,838,242,63,"140-2","#203f70",58);
    cell("140-2-entry",520,907,265,105,(line,w)=>{
      line("140-2","#344957",51,w*.5,26);line("Entrance","#425865",48,w*.5,78);
    });
    text("311-icp",518,395,248,25,"화학공정신기술연구소","#26313e",22);
    cell("311-edrc",0,748,495,126,(line)=>{
      line("EDRC","#a5412b",46,418,31,130);
      line("엔지니어링개발연구센터","#a5412b",45,247,90);
    });
    cell("43-2-entry",793,906,221,107,(line,w,h)=>{
      g.fillStyle="#214f7d";g.fillRect(0,0,w,h);g.fillStyle="#bc4634";g.fillRect(0,0,38,23);
      line("E43-2","#ffffff",12,19,12,36);
      line("데이터사이언스대학원 및 공과대학 강의동 2","#ffffff",12,129,12,177);
      line("데이터사이언스대학원 강의실/학생연구공간","#ffffff",10,w/2,44,w-30);
      line("공과대학 강의실/스터디룸","#ffffff",10,78,66,129);
    });
    cell("32-fence",0,890,507,119,(line,w,h)=>{
      g.fillStyle="#faf9f5";g.fillRect(0,0,w,h);
      for(const [x,y,r,col,a,b] of [[90,53,41,"#234a79",Math.PI,2*Math.PI],[114,25,27,"#dabb54",0,Math.PI],[202,70,34,"#2b5485",Math.PI,2*Math.PI]]){
        g.fillStyle=col;g.beginPath();g.moveTo(x,y);g.arc(x,y,r,a,b);g.closePath();g.fill();
      }
    });
    const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
    material=new T.MeshLambertMaterial({map:tx,alphaTest:.18,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  }
  function place(batch,id,c,n,y,w,h){
    (batch.inscriptions||(batch.inscriptions=[])).push({id,c,n,y,w,h});
  }
  function mount(host,batch){
    if(!batch.inscriptions?.length)return;
    if(!material)atlas();
    const pos=[],nor=[],uv=[],indices=[];
    for(const {id,c,n,y,w,h} of batch.inscriptions){
      const s=slots.get(id),start=pos.length/3;
      const [width,height]=SignLettering.contain(w,h,s[2]/s[3]);
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
        const dx=(u-.5)*width;
        pos.push(c[0]+n[1]*dx+n[0]*.018,y+(h-height)/2+v*height,c[1]-n[0]*dx+n[1]*.018);
        nor.push(n[0],0,n[1]);uv.push((s[0]+u*s[2])/1024,1-(s[1]+(1-v)*s[3])/1024);
      }
      indices.push(start,start+1,start+2,start,start+2,start+3);
    }
    const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setAttribute("normal",new T.Float32BufferAttribute(nor,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
    const mesh=new T.Mesh(geo,material);mesh.name="campus-inscriptions";mesh.userData.inscriptions=batch.inscriptions;host.add(mesh);
  }
  return {place,mount};
})();
if(API.off)return;
const MOBILE=Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=18;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hash=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};

/* ───────── 아틀라스 칸 ───────── */
const NC=7,NT=49,BAYM=3.6,FHM=3.6;
const TL={RB:0,RBW:1,RBX:2,DG:3,BR:4,BRX:5,GR:6,GRX:7,WBAND:8,RB2:9,RB2X:10,CU:11,CUX:12,DM:13,FINB:14,SLIT:15,GLASS:16,TILE:17,TILEX:18,
  OB:19,OBX:20,WHITE:21,ROOF:22,STONE:23,GLC:24,FINW:25,STONEW:26,DARK:27,SOLAR:28,SIGN0:29,RED:34,BEIGE:35,DOME:36,SIGN5:37,CPW:38,CPX:39,TERRA:40,TERRAX:41,BRG:42,CONC:43,CONCW:44,STUC:45,STUCX:46,SIGN6:47,AMBER:48};
const SIGNT=[29,30,31,32,33,37,47];
// 칸 안 창 위치(m, 왼쪽 아래 기준 [x0,y0,x1,y1]). 낮 그림과 밤 발광 마스크가 같은 값을 쓴다
const FULL=[[0.05,0.05,3.55,3.55]];
const WINR={
  [TL.RB]:[[0.95,1.0,2.65,2.6]],[TL.RBW]:[[0.45,1.0,3.15,2.55]],[TL.DG]:FULL,[TL.BR]:[[0.5,1.1,3.1,2.9]],[TL.GR]:[[0.5,1.1,3.1,2.9]],
  [TL.WBAND]:[[0.0,1.0,3.6,2.7]],[TL.RB2]:[[0.12,1.12,3.48,2.88]],[TL.CU]:[[0,1.00,3.6,2.55]],[TL.DM]:[[0,1.15,3.6,2.85]],
  [TL.FINB]:[[0,0.45,3.6,3.5]],[TL.SLIT]:[[0.55,0.5,1.05,3.3],[2.15,0.5,2.65,3.3]],[TL.GLASS]:FULL,[TL.AMBER]:FULL,[TL.TILE]:[[0.6,1.0,3.0,2.65]],
  [TL.OB]:[[0.5,0.95,3.1,2.65]],[TL.GLC]:FULL,[TL.FINW]:[[0,0.4,3.6,3.5]],[TL.STONEW]:[[0.35,0.7,3.25,3.05]],[TL.CPW]:[[1.0,1.2,2.6,2.5]],[TL.TERRA]:[[0,1.1,3.6,2.4]],[TL.BRG]:[[0,1.0,3.6,2.8]],[TL.CONCW]:[[0.6,1.0,3.0,2.5]],[TL.STUC]:[[1.1,1.0,2.5,2.6]]};
const SIGNS=["18","19","20","21","22","23","24","25","25-1","26","27","28","29","56","141","142","143","46","65","66","69","139","139-1","45","47","48","48-1","61"];
function tileUV(t,fu,fv){const col=t%NC,row=(t/NC)|0;return [(col+0.008+clamp(fu,0,1)*0.984)/NC,1-(row+1)/NC+(0.008+clamp(fv,0,1)*0.984)/NC];}
function signUV(name,fu,fv){const i=Math.max(0,SIGNS.indexOf(name)),t=SIGNT[i>>2],sc=i&3;return tileUV(t,((sc&1)+fu)/2,((sc>>1)+fv)/2);}

/* ───────── 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function texOf(c,srgb,rep){const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
function* atlas(S){
  const [c,g]=cv(S,S),RS=S/4,[cr,gr]=cv(RS,RS);gr.fillStyle="rgb(0,236,0)";gr.fillRect(0,0,RS,RS);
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
  const REDB=[[176,84,60],[166,74,52],[188,96,68],[150,66,48],[182,90,66]];
  const BROWN=[[96,64,50],[84,56,44],[106,72,56],[74,50,40],[100,70,58]];
  const GREYB=[[120,120,122],[108,108,112],[132,130,130],[98,98,102]];
  const ORB=[[190,96,62],[200,110,72],[178,86,56],[206,120,82]];
  const ORB2=[[206,122,82],[214,134,92],[196,112,74],[222,146,104]];
  // 0 붉은 벽돌 + 펀칭 창(18, 19 윗층)
  at(TL.RB,()=>{bricks(0,BAYM,"#b8a596",REDB);grain(300,0.05);rect(0.95,2.6,2.65,2.75,"#9c5442");win(0.95,1.0,2.65,2.6,{frame:"#cfd0cc",mull:2,transom:0.72});});
  // 1 붉은 벽돌 + 흰 패널 띠 창(18, 19 아래층)
  at(TL.RBW,()=>{bricks(0,BAYM,"#b8a596",REDB);rect(0,0.1,BAYM,1.0,"#e9e7e1");rect(0,2.55,BAYM,2.75,"#e9e7e1");rm(0,0.1,BAYM,1.0,200,0);
    g.fillStyle="rgba(0,0,0,0.15)";g.fillRect(PX(0),PY(0.1),TW,2);win(0.45,1.0,3.15,2.55,{frame:"#d8d8d2",mull:3,transom:0.7,depth:0.07});});
  at(TL.RBX,()=>{bricks(0,BAYM,"#b8a596",REDB);grain(300,0.05);});
  // 3 짙은 유리 커튼월(계단탑)
  at(TL.DG,()=>{curtain(0,BAYM,["#6d7880","#39434a","#22292e"],"#7c858a",1.2,[0.02,1.0,3.58]);});
  // 4, 5 짙은 갈색 벽돌 + 흰 콘크리트 격자(22~27)
  const gridBay=(cols,mort,w)=>{bricks(0,BAYM,mort,cols,0.21,0.068);grain(260,0.05);
    slab(0,0.38,"#e6e4de");rm(0,0,BAYM,0.38,210,0);
    if(w){rect(0,0.38,0.22,BAYM,"#e8e6e0");rect(BAYM-0.22,0.38,BAYM,BAYM,"#e8e6e0");rm(0,0,0.22,BAYM,210,0);rm(BAYM-0.22,0,BAYM,BAYM,210,0);
      g.fillStyle="rgba(0,0,0,0.18)";g.fillRect(PX(0.22),PY(BAYM),2,TW);g.fillRect(PX(BAYM-0.22)-2,PY(BAYM),2,TW);
      win(0.5,1.1,3.1,2.9,{frame:"#e2e2dc",mull:2,transom:0.74,sill:"#e6e4de"});}};
  at(TL.BR,()=>gridBay(BROWN,"#8a7a6c",true));at(TL.BRX,()=>gridBay(BROWN,"#8a7a6c",false));
  at(TL.GR,()=>gridBay(GREYB,"#a4a2a0",true));at(TL.GRX,()=>gridBay(GREYB,"#a4a2a0",false));
  // 8 흰 콘크리트 + 가로 띠창
  at(TL.WBAND,()=>{plain("#e6e4df",500,0.05);rm(0,0,BAYM,BAYM,215,0);win(0.0,1.0,3.6,2.7,{frame:"#c9cbc8",mull:3,transom:0.75,depth:0.06});});
  // 9, 10 주황 벽돌 + 흰 테 띠창(25-1)
  at(TL.RB2,()=>{bricks(0,BAYM,"#c9b3a0",ORB);grain(260,0.05);rect(0,1.03,3.6,2.96,"#d9d9ce");win(.12,1.12,3.48,2.88,{frame:"#b9c4c0",mull:4,transom:.75,depth:.08,g0:"#c0d2cd",g1:"#9db2af",g2:"#738d88"});});
  at(TL.RB2X,()=>{bricks(0,BAYM,"#c9b3a0",ORB);grain(260,0.05);});
  // 11, 12 구리색 금속 패널(56)
  const copper=()=>{for(let r=0;r<3;r++)for(let k=0;k<3;k++){const v=0.9+rnd()*0.18;rect(k*1.2,r*1.2,k*1.2+1.2,r*1.2+1.2,`rgb(${168*v|0},${110*v|0},${74*v|0})`);}
    g.fillStyle="rgba(60,36,24,0.55)";for(let k=0;k<=3;k++){g.fillRect(PX(k*1.2)-1,PY(BAYM),2,TW);g.fillRect(PX(0),PY(k*1.2)-1,TW,2);}grain(400,0.05);rm(0,0,BAYM,BAYM,120,140);};
  at(TL.CU,()=>{copper();win(0,1.0,3.6,2.55,{frame:"#3b3a38",mull:3,transom:0.44,depth:0.07,sill:"#705b49"});});
  at(TL.CUX,copper);
  // 13 짙은 금속 + 유리 띠(26 왼쪽 덩어리)
  at(TL.DM,()=>{plain("#4b4f54",400,0.05);rm(0,0,BAYM,BAYM,110,160);g.fillStyle="rgba(0,0,0,0.3)";for(let k=0;k<=3;k++)g.fillRect(PX(k*1.2),PY(BAYM),1.5,TW);
    curtainBand(1.15,2.85);});
  function curtainBand(y0,y1){const gd=g.createLinearGradient(0,PY(y1),0,PY(y0));gd.addColorStop(0,"#9fb4bc");gd.addColorStop(0.5,"#557079");gd.addColorStop(1,"#2d3e45");g.fillStyle=gd;
    g.fillRect(PX(0),PY(y1),TW,(y1-y0)*mx);rm(0,y0,BAYM,y1,28,120);g.fillStyle="#8a9095";for(let x=0;x<=BAYM;x+=0.9)g.fillRect(PX(x)-1,PY(y1),2,(y1-y0)*mx);}
  // 14 갈색 세로 핀 + 유리(20 약학관3)
  at(TL.FINB,()=>{curtain(0.45,3.5,["#8aa0a8","#4a5e66","#2a363c"],"#55504a",1.2,[3.48]);slab(0,0.45,"#7c5040");rect(0,3.5,BAYM,BAYM,"#7c5040");
    for(let x=0.15;x<BAYM;x+=0.6){rect(x,0.45,x+0.16,3.5,"#8e5a44");g.fillStyle="rgba(0,0,0,0.3)";g.fillRect(PX(x+0.16),PY(3.5),2,3.05*mx);}});
  // 15 흰 석재 + 세로 틈창(26 흰 탑, 28)
  at(TL.SLIT,()=>{for(let r=0;r<4;r++)for(let k=0;k<2;k++){const v=0.93+rnd()*0.07;rect(k*1.8,r*0.9,k*1.8+1.8,r*0.9+0.9,`rgb(${226*v|0},${224*v|0},${218*v|0})`);}
    g.fillStyle="rgba(90,90,90,0.35)";for(let r=0;r<=4;r++)g.fillRect(PX(0),PY(r*0.9),TW,1.2);g.fillRect(PX(1.8),PY(BAYM),1.2,TW);grain(300,0.04);rm(0,0,BAYM,BAYM,200,0);
    win(0.55,0.5,1.05,3.3,{frame:"#56595c",mull:1,depth:0.12,blind:false});win(2.15,0.5,2.65,3.3,{frame:"#56595c",mull:1,depth:0.12,blind:false});});
  // 16 맑은 유리 상가층
  at(TL.GLASS,()=>{curtain(0,BAYM,["#b4c8cc","#6f8c92","#3c5258"],"#cfd3d4",1.2,[0.08,2.6,3.55]);});
  // 17, 18 베이지 타일(29, 141)
  const tiles=()=>{rect(0,0,BAYM,BAYM,"#cdb89a");for(let r=0;r<18;r++)for(let k=0;k<9;k++){const v=0.92+rnd()*0.1;rect(k*0.4+0.01,r*0.2+0.01,k*0.4+0.39,r*0.2+0.19,`rgb(${222*v|0},${204*v|0},${176*v|0})`);}rm(0,0,BAYM,BAYM,170,0);};
  at(TL.TILE,()=>{tiles();win(0.6,1.0,3.0,2.65,{frame:"#5d5a55",mull:2,sill:"#bfae94"});});
  at(TL.TILEX,tiles);
  // 19, 20 주황 벽돌 + 회색 테 창(142)
  at(TL.OB,()=>{bricks(0,BAYM,"#d8c3ae",ORB2);grain(260,0.04);rect(0.4,2.65,3.2,2.8,"#c7c8c6");win(0.5,0.95,3.1,2.65,{frame:"#8d9194",mull:2,transom:0.7,sill:"#c7c8c6"});});
  at(TL.OBX,()=>{bricks(0,BAYM,"#d8c3ae",ORB2);grain(260,0.04);});
  at(TL.WHITE,()=>{plain("#ebe9e4",700,0.05);rm(0,0,BAYM,BAYM,215,0);});
  at(TL.ROOF,()=>{plain("#9a9b97",900,0.06);rm(0,0,BAYM,BAYM,240,0);});
  at(TL.STONE,()=>{for(let r=0;r<6;r++)for(let k=0;k<3;k++){const v=0.88+rnd()*0.14;rect(k*1.2+(r%2)*0.6-0.6,r*0.6,k*1.2+(r%2)*0.6+0.6,r*0.6+0.6,`rgb(${150*v|0},${148*v|0},${144*v|0})`);}
    g.fillStyle="rgba(50,50,50,0.4)";for(let r=0;r<=6;r++)g.fillRect(PX(0),PY(r*0.6),TW,1.2);grain(700,0.07);rm(0,0,BAYM,BAYM,180,0);});
  at(TL.AMBER,()=>curtain(0,BAYM,["#c5a271","#a4804e","#674e32"],"#84735b",1.2,[0.1,3.5]));
  at(TL.GLC,()=>{curtain(0,BAYM,["#c6d8de","#7f9ea8","#476670"],"#e8ecec",1.2,[0.05,1.0,3.55]);});
  at(TL.FINW,()=>{curtain(0.4,3.5,["#aac0c6","#62808a","#35474e"],"#d7dadb",1.2,[]);slab(0,0.4,"#e2e1dc");rect(0,3.5,BAYM,BAYM,"#e2e1dc");
    for(let x=0.3;x<BAYM;x+=0.9){rect(x,0.4,x+0.2,3.5,"#8c9095");g.fillStyle="rgba(0,0,0,0.28)";g.fillRect(PX(x+0.2),PY(3.5),2,3.1*mx);}});
  at(TL.STONEW,()=>{for(let r=0;r<6;r++){const v=0.9+rnd()*0.1;rect(0,r*0.6,BAYM,r*0.6+0.6,`rgb(${160*v|0},${158*v|0},${152*v|0})`);}grain(600,0.06);rm(0,0,BAYM,BAYM,190,0);
    win(0.35,0.7,3.25,3.05,{frame:"#4f5356",mull:3,blind:false});});
  at(TL.DARK,()=>{plain("#4a4d50",300,0.05);rm(0,0,BAYM,BAYM,90,180);});
  at(TL.SOLAR,()=>{rect(0,0,BAYM,BAYM,"#c6c8ca");for(let r=0;r<6;r++)for(let k=0;k<3;k++){const gd=g.createLinearGradient(PX(k*1.2),PY(r*0.6+0.6),PX(k*1.2+1.2),PY(r*0.6));gd.addColorStop(0,"#3a5278");gd.addColorStop(1,"#1d2b44");
      g.fillStyle=gd;g.fillRect(PX(k*1.2+0.04),PY(r*0.6+0.57),1.12*mx,0.53*mx);}rm(0,0,BAYM,BAYM,30,170);});
  // Cast or painted numerals sit directly against the photographed wall.
  for(let t=0;t<SIGNT.length;t++)at(SIGNT[t],()=>{
    g.clearRect(X0,Y0,TW,TW);
    for(let s=0;s<4;s++){
      const nm=SIGNS[t*4+s];if(!numberInk[nm])continue;
      const cx=(s&1)*1.8,cy=(s>>1)*1.8;
      g.textAlign="center";g.textBaseline="middle";g.fillStyle=numberInk[nm];
      g.font=`650 ${(nm.length>2?.80:1.15)*mx|0}px Arial,sans-serif`;
      SignLettering.line(g,nm,PX(cx+.90),PY(cy+.88),TW*.46);
    }
    rm(0,0,BAYM,BAYM,160,0);
  });
  at(TL.RED,()=>{plain("#a5503b",400,0.05);});
  // 36 관측 돔: 은색 금속, 가로 이음 띠, 가운데 여닫이 슬릿 두 줄(fu 0.5 근처)
  at(TL.DOME,()=>{const gd=g.createLinearGradient(PX(0),0,PX(BAYM),0);gd.addColorStop(0,"#c9ced3");gd.addColorStop(0.5,"#eef1f3");gd.addColorStop(1,"#c3c8cd");g.fillStyle=gd;g.fillRect(X0,Y0,TW,TW);
    g.fillStyle="rgba(90,96,104,0.35)";for(let k=1;k<24;k++)g.fillRect(PX(k*BAYM/24),Y0,1,TW);for(let r=1;r<6;r++)g.fillRect(X0,PY(r*BAYM/6),TW,1.2);
    rect(BAYM*0.46,0,BAYM*0.475,BAYM,"#7d848c");rect(BAYM*0.525,0,BAYM*0.54,BAYM,"#7d848c");rect(BAYM*0.475,0,BAYM*0.525,BAYM,"#dfe3e6");rm(0,0,BAYM,BAYM,110,70);});
  // 38, 39 밝은 회색 큰 금속 패널(139, 139-1): 1.2 x 0.9m 판, 드문 창
  const cpanel=()=>{for(let r=0;r<4;r++)for(let k=0;k<3;k++){const v=0.93+rnd()*0.08;rect(k*1.2,r*0.9,k*1.2+1.2,r*0.9+0.9,`rgb(${206*v|0},${208*v|0},${210*v|0})`);}
    g.fillStyle="rgba(70,74,80,0.45)";for(let r=0;r<=4;r++)g.fillRect(PX(0),PY(r*0.9),TW,1.2);for(let k=0;k<=3;k++)g.fillRect(PX(k*1.2),PY(BAYM),1.2,TW);grain(300,0.04);rm(0,0,BAYM,BAYM,170,25);};
  at(TL.CPW,()=>{cpanel();win(1.0,1.2,2.6,2.5,{frame:"#8b9196",mull:1,depth:0.12,g0:"#a7c3cf",g1:"#5f8594",g2:"#36515c"});});
  at(TL.CPX,cpanel);
  // 40, 41 테라코타 판 + 흰 가로 띠(69)
  const terra=()=>{for(let r=0;r<3;r++){const v=0.92+rnd()*0.1;rect(0,r*1.2,BAYM,r*1.2+1.2,`rgb(${196*v|0},${120*v|0},${84*v|0})`);}
    rect(0,0,BAYM,0.3,"#ece6dc");rect(0,2.4,BAYM,2.6,"#ece6dc");g.fillStyle="rgba(80,40,20,0.35)";for(let k=0;k<=6;k++)g.fillRect(PX(k*0.6),PY(BAYM),1,TW);grain(300,0.05);rm(0,0,BAYM,BAYM,170,0);};
  at(TL.TERRA,()=>{terra();win(0,1.1,3.6,2.4,{frame:"#e6e3dc",mull:3,depth:0.06});});
  at(TL.TERRAX,terra);
  // 43, 44 베이지 노출 콘크리트(45동): 거푸집 판 줄, 쇠창살 창
  const conc=()=>{rect(0,0,BAYM,BAYM,"#cbbfa8");for(let r=0;r<6;r++){const v=0.94+rnd()*0.08;rect(0,r*0.6,BAYM,r*0.6+0.6,`rgb(${196*v|0},${178*v|0},${148*v|0})`);}
    g.fillStyle="rgba(90,80,64,0.3)";for(let r=0;r<=6;r++)g.fillRect(PX(0),PY(r*0.6),TW,1);for(let k=0;k<=3;k++)g.fillRect(PX(k*1.2),PY(BAYM),1,TW);
    for(let i=0;i<18;i++){g.fillStyle="rgba(70,64,52,0.12)";g.fillRect(PX(rnd()*BAYM),PY(BAYM),1.5,TW*rnd());}grain(400,0.06);rm(0,0,BAYM,BAYM,220,0);};
  at(TL.CONC,conc);
  at(TL.CONCW,()=>{conc();win(0.6,1.0,3.0,2.5,{frame:"#5a5a56",mull:2,depth:0.14});g.fillStyle="#4b4a46";for(let x=0.75;x<3.0;x+=0.16)g.fillRect(PX(x),PY(2.5),1.6,1.5*mx);});
  // 45, 46 크림 미장벽 + 붉은 창틀(48동)
  const stuc=()=>{plain("#e2d0aa",900,0.05);rm(0,0,BAYM,BAYM,225,0);for(let i=0;i<6;i++){g.fillStyle="rgba(140,120,90,0.08)";g.fillRect(PX(rnd()*BAYM),PY(rnd()*1.2+0.2),20+rnd()*30,6+rnd()*10);}};
  at(TL.STUC,()=>{stuc();rect(1.0,0.9,2.6,2.7,"#8e2f24");win(1.1,1.0,2.5,2.6,{frame:"#9a3326",mull:2,transom:0.7,sill:"#d8ccb4"});});
  at(TL.STUCX,stuc);
  // 42 갈색 벽돌 허리벽 + 짙은 유리 띠(65 교수회관 위층)
  at(TL.BRG,()=>{bricks(0,BAYM,"#9a8676",[[138,84,62],[124,74,56],[150,94,70]]);rect(0,2.8,BAYM,3.0,"#cfc8be");
    win(0,1.0,3.6,2.8,{frame:"#3e4246",mull:3,depth:0.05,g0:"#5d6d74",g1:"#2f3c42",g2:"#1c2428",blind:false});rect(0,1.5,BAYM,1.56,"#9aa0a4");});at(TL.BEIGE,()=>{plain("#d8c6aa",400,0.05);});
  for(const [tile,paint] of painters){
    yield;
    X0=(tile%NC)*TW;Y0=Math.floor(tile/NC)*TW;sd=1000+tile*37;
    g.save();g.beginPath();g.rect(X0,Y0,TW,TW);g.clip();paint();g.restore();
  }
  return {map:texOf(c,true),rm:texOf(cr,false)};}
// 밤 발광 마스크: NT 칸 가로 한 줄, 칸 = 한 칸 한 층(uv1 로 반복)
function nightMask(){const CW=24,[c,g]=cv(CW*NT,CW);g.fillStyle="#000";g.fillRect(0,0,CW*NT,CW);const k=CW/BAYM;
  for(const t in WINR){for(const r of WINR[t]){g.fillStyle="#fff";g.fillRect(+t*CW+r[0]*k+0.5,CW-r[3]*k+0.5,(r[2]-r[0])*k-1,(r[3]-r[1])*k-1);}}
  const tx=texOf(c,true,true);tx.channel=1;tx.anisotropy=1;return tx;}

/* ───────── 지오메트리 누적기(위치, 법선, uv, uv1, 색) ───────── */
function Acc(){return {p:[],n:[],u:[],w:[],c:[],indices:[]};}
let NID=0;
function vtx(A,v){A.p.push(v[0],v[1],v[2]);A.n.push(v[3],v[4],v[5]);A.u.push(v[6],v[7]);A.w.push(v[8],v[9]);A.c.push(v[10],v[11],v[12]);}
function tri(A,a,b,c){
  const sign=BuildingGeometry.winding(a,b,c);
  if(!sign)return;
  const first=A.p.length/3;
  vtx(A,a);vtx(A,b);vtx(A,c);
  A.indices.push(first,first+(sign>0?1:2),first+(sign>0?2:1));
}
function quad(A,a,b,c,d){
  const left=BuildingGeometry.winding(a,b,c),right=BuildingGeometry.winding(a,c,d);
  if(!left||!right){
    if(left)tri(A,a,b,c);
    if(right)tri(A,a,c,d);
    return;
  }
  const i=A.p.length/3;
  vtx(A,a);vtx(A,b);vtx(A,c);vtx(A,d);
  A.indices.push(i,i+(left>0?1:2),i+(left>0?2:1),i,i+(right>0?2:3),i+(right>0?3:2));
}
function toGeo(A){const g=new T.BufferGeometry();g.setIndex(A.indices);
  // Atlas UVs are bounded. The emissive UV contains a per-bay seed up to 1800
  // and must retain float precision to keep the small window masks aligned.
  g.setAttribute("position",new T.Float32BufferAttribute(A.p,3));
  g.setAttribute("normal",new T.BufferAttribute(Int8Array.from(A.n,v=>Math.round(v*127)),3,true));
  g.setAttribute("uv",new T.BufferAttribute(Uint16Array.from(A.u,v=>Math.round(v*65535)),2,true));
  g.setAttribute("uv1",new T.Float32BufferAttribute(A.w,2));
  g.setAttribute("color",new T.Float16BufferAttribute(Uint16Array.from(A.c,T.DataUtils.toHalfFloat),3));
  g.computeBoundingSphere();g.computeBoundingBox();return g;}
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
// The rows are visible from the public approach. Distances are proportions from the
// photographs, not survey dimensions. Secondary elevations keep their original atlas.
// https://science.snu.ac.kr/newsroom/view/2/11/1195 · https://science.snu.ac.kr/newsroom/view/2/11/459
// https://snupharm.snu.ac.kr/wp-content/uploads/sites/229/2023/11/ma_slide_3_0.jpg
function sash(depth,frame,verticals,horizontals,metal,sill=0) {
  return {depth,frame,verticals,horizontals,metal,sillProjection:sill};
}
const graphite=TL.DARK, silver=TL.CPX, cream=TL.WHITE;
const office=sash(.22,.065,[.51],[.75],graphite,.075);
const lowBand=sash(.13,.065,[.33,.67],[.74],cream,.065);
const gridOffice=sash(.29,.078,[.50],[.77],graphite,.10);
const stoneSlot=sash(.32,.045,[],[],graphite);
const clearLobby=sash(.12,.065,[.50],[.72],silver);
const curtainBay=sash(.11,.055,[.33,.67],[.29],graphite);
const scienceGlass={
  [TL.RB]:office,[TL.RBW]:lowBand,[TL.BR]:gridOffice,[TL.GR]:gridOffice,
  [TL.RB2]:sash(.18,.067,[.25,.50,.75],[.74],silver,.065),
  [TL.DM]:sash(.12,.065,[.25,.5,.75],[],graphite),
  [TL.CU]:sash(.14,.065,[.31,.68],[.44],graphite),
  [TL.SLIT]:stoneSlot,[TL.GLC]:clearLobby,[TL.GLASS]:clearLobby,[TL.DG]:curtainBay,
  [TL.AMBER]:sash(.09,.05,[.5],[],graphite),
  [TL.OB]:sash(.23,.075,[.25,.73],[.76],silver,.14),
  [TL.TILE]:sash(.26,.075,[.53],[],graphite,.08),
  [TL.CPW]:sash(.18,.055,[.60],[],silver),
  [TL.BRG]:sash(.19,.075,[.33,.67],[.28],graphite),
  [TL.TERRA]:sash(.15,.06,[.25,.50,.75],[],cream),
  [TL.WBAND]:sash(.12,.065,[.5],[],silver),
  [TL.STONEW]:sash(.22,.08,[.33,.67],[],graphite),
  [TL.CONCW]:sash(.28,.055,[.2,.4,.6,.8],[],graphite),
  [TL.STUC]:sash(.22,.085,[.46],[.70],TL.RED,.065)
};

function sculptScienceCell(A,pa,pc,n,yb,yTop,y0,FH,t,nid,f,tint,shade,layout) {
  const profile=scienceGlass[t];
  const scienceGrid=t===TL.BR||t===TL.GR;
  // 21–27: two individually punched windows sit between the reinforced-concrete piers.
  const rects=layout?.rects||(scienceGrid?[[.82,1.12,2.78,2.85]]:WINR[t]);
  const wallTile=layout?.wall??(scienceGrid?(t===TL.BR?TL.BRX:TL.GRX):t);
  if(!profile||!rects||!A.approach||n[0]*A.approach[0]+n[1]*A.approach[1]<.80&&!(A.back&&n[0]*A.back[0]+n[1]*A.back[1]>.78))return false;
  const dx=pc[0]-pa[0],dz=pc[1]-pa[1],width=Math.hypot(dx,dz);
  if(width<1.35)return false;
  const ax=dx/width,az=dz/width,lo=Math.max(0,yb-y0),hi=yTop-y0;
  const bottom=Math.max(lo,rects[0][1]*FH/BAYM),top=Math.min(hi,rects[0][3]*FH/BAYM);
  if(top-bottom<.6)return false;
  if(A.windowJobs&&!layout){
    A.windowJobs.push([pa,pc,n,yb,yTop,y0,FH,t,nid,f,tint,shade]);
    A.openings+=rects.length;
    return true;
  }
  const frameMat=profile.metal;
  const glassShade=.88+.20*hash(nid,f+7,27);
  const vertex=(x,y,z,normal,tile,fu,fv,nightU,nightV,light)=>{
    const uv=tileUV(tile,fu,fv);
    return [pa[0]+ax*x+n[0]*z,y0+y,pa[1]+az*x+n[1]*z,
      ax*normal[0]+n[0]*normal[2],normal[1],az*normal[0]+n[1]*normal[2],
      ...uv,(nid*NT+nightU)/NT,f+nightV,tint[0]*light,tint[1]*light,tint[2]*light];
  };
  const wall=(a,b,bot,cap)=>{
    if(b-a<.001||cap-bot<.001)return;
    const points=[[a,bot],[b,bot],[b,cap],[a,cap]];
    quad(A,...points.map(([x,y])=>vertex(x,y,0,[0,0,1],wallTile,x/width,y/FH,
      wallTile+clamp(x/width,.01,.99),clamp(y/FH,.002,.998),shade)));
  };
  wall(0,width,lo,bottom);wall(0,width,top,hi);
  let last=0;
  for(const rect of rects){
    const left=rect[0]*width/BAYM,right=rect[2]*width/BAYM;
    wall(last,left,bottom,top);last=right;
    const inset=(kind,points,normal)=>{
      // Glass samples a single uninterrupted light, the other faces sample solid, unlit stock.
      const isGlass=kind==="glass", isFrame=kind==="frame", isSill=kind==="sill";
      const tile=isGlass?(t===TL.AMBER?TL.AMBER:TL.GLC):isFrame?frameMat:isSill?TL.STONE:frameMat;
      const light=shade*(isGlass?glassShade:isFrame?.92:isSill?.91:.72);
      const face=points.map(([x,y,z])=>{
        const u=clamp((x-left)/(right-left),0,1),v=clamp((y-bottom)/(top-bottom),0,1);
        return vertex(x,y,z,normal,tile,isGlass?.41+.16*u:.29+.10*u,isGlass?.35+.49*v:.23+.12*v,
          isGlass?TL.GLC+.49:TL.WHITE+.40,isGlass?.18+.58*v:.42,light);
      });
      quad(A,...face);
    };
    FacadeOpening.write(inset,{...profile,left,right,bottom,top,frameDepth:Math.min(.10,profile.depth*.55)});
    const shadeSeed=hash(nid+17,f+5,137);
    if(shadeSeed>.48&&[TL.RB,TL.RBW,TL.BR,TL.GR,TL.CU,TL.OB].includes(t)){
      const divisions=[0,...profile.verticals,1],j=Math.min(divisions.length-2,Math.floor(hash(nid,f,11)*(divisions.length-1)));
      const a=left+(right-left)*divisions[j]+.025,b=left+(right-left)*divisions[j+1]-.025;
      const upper=top-.045,lower=upper-(top-bottom)*(.18+.67*shadeSeed),z=-profile.depth+.008;
      const face=[[a,lower],[b,lower],[b,upper],[a,upper]].map(([x,y])=>
        vertex(x,y,z,[0,0,1],TL.BEIGE,.4,.36,TL.WHITE+.4,.5,shade*(.65+.25*shadeSeed)));
      quad(A,...face);
    }
    A.openings++;
  }
  wall(last,width,bottom,top);
  if(scienceGrid){
    const angle=Math.atan2(az,ax), middle=[(pa[0]+pc[0])/2+n[0]*.055,(pa[1]+pc[1])/2+n[1]*.055];
    box(A,middle,y0+lo,width,Math.min(.32,hi-lo),.18,angle,TL.WHITE);
    if(nid%2===0)box(A,[pa[0]+n[0]*.095,pa[1]+n[1]*.095],yb,.34,hi-lo,.25,angle,TL.WHITE);
  }
  return true;
}

// 칸 하나: 벽 사각형 pa→pc, 높이 y0~y1, 아틀라스 칸 t, 밤 id
// Entry coordinates are taken from the Seoul wheelchair-access survey.
// Widths, sidelights and lettering are those visible in the individual records.
const scienceEntries={
  // 69동은 기존 실내 진입점이 있는 북쪽 들여쌓은 벽과 서울대 사진 2614의 유리문.
  "69":{p:[147.86,501.32],width:2.94,height:2.78,posts:[.15,.5,.85],frame:TL.DARK},
  "18":{p:[149.33,580.20],width:4.75,height:2.83,posts:[.18,.50,.82],frame:TL.DARK},
  "19":{p:[145.62,649.08],width:3.14,height:2.56,posts:[.50],frame:TL.CPX},
  "22":{p:[-15.07,452.57],width:4.12,height:2.78,posts:[.15,.50,.85],sign:"blue",frame:TL.CPX},
  "23":{p:[11.90,393.44],width:4.36,height:2.94,posts:[.21,.50,.79],sign:"blue",frame:TL.CPX},
  "24":{p:[-111.64,322.88],width:1.74,height:2.56,posts:[.56],sign:"blue",steps:3,frame:TL.CPX},
  "25-1":{p:[-137.60,351.60],width:2.68,height:2.67,posts:[.19,.80],sign:"glass",frame:TL.DARK},
  "27":{p:[-100.39,441.47],width:3.40,height:2.80,posts:[.18,.50,.82],sign:"glass",frame:TL.CPX}
};
function surveyedScienceDoor(id,P){
  const spec=scienceEntries[id];
  if(!spec)return null;
  let best;
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(len<spec.width+.15)continue;
    const tangent=[(b[0]-a[0])/len,(b[1]-a[1])/len],normal=outN(a,b,P);
    const u=clamp((spec.p[0]-a[0])*tangent[0]+(spec.p[1]-a[1])*tangent[1],spec.width/2,len-spec.width/2);
    const q=[a[0]+tangent[0]*u,a[1]+tangent[1]*u],distance=Math.hypot(q[0]-spec.p[0],q[1]-spec.p[1]);
    if(best&&best.distance<=distance)continue;
    const position=(x,z)=>[q[0]+x*tangent[0]+z*normal[0],q[1]+x*tangent[1]+z*normal[1]];
    const base=gh(...position(0,.65))+.075+(spec.steps||0)*.15;
    best={...spec,id,position,base,normal,tangent,q,distance,angle:Math.atan2(tangent[1],tangent[0])};
  }
  return best;
}
function cutScienceDoor(A,pa,pc,n,bottom,ceiling,y0,FH,t,nid,tint,shade){
  const d=A.accessDoor,dx=pa[0]-d.q[0],dz=pa[1]-d.q[1];
  if(n[0]*d.normal[0]+n[1]*d.normal[1]<.998||Math.abs(dx*n[0]+dz*n[1])>.12)return false;
  const span=Math.hypot(pc[0]-pa[0],pc[1]-pa[1]),start=dx*d.tangent[0]+dz*d.tangent[1];
  const left=clamp((-d.width/2-start)/span,0,1),right=clamp((d.width/2-start)/span,0,1);
  const low=d.base,high=low+d.height;
  if(right<=left+.001||ceiling<=low||bottom>=high)return false;
  const corner=(u,y)=>{const uv=tileUV(t,u,clamp((y-y0)/FH,0,1));
    return [pa[0]+(pc[0]-pa[0])*u,y,pa[1]+(pc[1]-pa[1])*u,n[0],0,n[1],...uv,(nid*NT+t+.5)/NT,.5,...tint.map(c=>c*shade)];};
  function patch(l,r,b,h){
    const low=Math.max(bottom,b),high=Math.min(ceiling,h);
    if(r-l>.001&&high>low)quad(A,corner(l,low),corner(r,low),corner(r,high),corner(l,high));
  }
  patch(0,left,bottom,ceiling);patch(right,1,bottom,ceiling);patch(left,right,bottom,low);patch(left,right,high,ceiling);
  return true;
}
function scienceDoorLeaves(A,d){
  const {width:w,height:h,base:y,position:at}=d;
  const emit=(kind,vs,normal)=>{
    const glass=kind==="glass",tile=glass?TL.GLC:kind==="reveal"?TL.CPX:d.frame;
    const color=glass?[.83,.94,.89]:[.88,.89,.86];
    const n=[d.tangent[0]*normal[0]+d.normal[0]*normal[2],normal[1],d.tangent[1]*normal[0]+d.normal[1]*normal[2]];
    const vertex=([x,v,off])=>{const p=at(x-w/2,off),uv=tileUV(tile,glass?.43+.11*x/w:.4,glass?.36+.42*v/h:.4);
      return [p[0],y+v,p[1],...n,...uv,(1799*NT+tile+.5)/NT,.5,...color];};
    quad(A,...vs.map(vertex));
  };
  FacadeOpening.write(emit,{left:0,right:w,bottom:0,top:h,depth:.22,frame:.055,frameDepth:.082,verticals:d.posts,horizontals:[.81],sillProjection:.025});
  const boxAt=(x,distance,base,width,height,depth,tile)=>box(A,at(x,distance),base,width,height,depth,d.angle,tile);
  for(const x of [-.12,.12])boxAt(x,-.09,y+.78,.033,.38,.09,d.frame);
  if(d.sign){
    const blue=d.sign==="blue",py=blue?y+h+.03:y+h*.82;
    const depth=d.id==="22"?.86:.14,off=blue?depth-.055:-.105;
    if(blue)boxAt(0,(depth-.14)/2,y+h-.025,w+.18,.44,depth,TL.WHITE);
    CampusInscriptions.place(A,"access-"+d.id,at(0,off),d.normal,py,Math.min(w*.49,1.23),.40);
  }
  boxAt(0,.21,y-.12,w+.17,.12,1.01,TL.STONE);
  for(let i=0;i<(d.steps||0);i++)boxAt(0,.85+i*.31,y-.15*(i+2),w+.21,.16,.32,TL.STONE);
  if(!API.surveyDoors)API.surveyDoors={};
  API.surveyDoors[d.id]={position:d.q,normal:d.normal,height:y};
}
function cell(A,pa,pc,n,yb0,yb1,y0,FH,t,nid,f,tint,shade){
  if(A.accessDoor&&cutScienceDoor(A,pa,pc,n,yb0,yb1,y0,FH,t,nid,tint,shade))return;
  const detailed=sculptScienceCell(A,pa,pc,n,yb0,yb1,y0,FH,t,nid,f,tint,shade);
  if(detailed&&!A.windowJobs)return;
  const fv=y=>(y-y0)/FH;
  const V=(p,y,fu)=>{const uv=tileUV(t,fu,fv(y));const k=shade*clamp(0.74+0.26*(y-yb0+0.4)/2.5,0.74,1);
    return [p[0],y,p[1],n[0],0,n[1],uv[0],uv[1],(nid*NT+t+clamp(fu,0.01,0.99))/NT,f+clamp(fv(y),0.002,0.998),tint[0]*k,tint[1]*k,tint[2]*k];};
  quad(detailed&&A.windowJobs?A.flat:A,V(pa,yb0,0),V(pc,yb0,1),V(pc,yb1,1),V(pa,yb1,0));}
/* 벽: 다각형 P 의 변마다 칸 × 층. o = {Y0, FH, f0(e), f1, tile(c), skip(e,md), tint, bay}
   tile 이 받는 c = {f, k, nb, e:{L,n,i,a,c}, md, s(긴 축 좌표), side(긴 축 수직 좌표 부호)} */
function walls(A,P,o,M){let n=0;const FH=o.FH||FHM,bay=o.bay||BAYM,tint=o.tint||[1,1,1];
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.3)continue;const nn=outN(a,c,P);if(o.inward){nn[0]*=-1;nn[1]*=-1;}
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
function box(A,q,y0,w,h,d,ry,t,tint,lit){const cs=Math.cos(ry),sn=Math.sin(ry);tint=tint||[1,1,1];
  const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]],d,h],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]],d,h],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]],w,h],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]],w,h],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]],w,d],[[0,-1,0],[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]],w,d]];
  const UVQ=[[0,0],[1,0],[1,1],[0,1]];const nid=lit?(NID++%1800):1799;
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];const k=n[1]>0?1:n[1]<0?0.62:SH([nw[0],nw[2]]);
    const L=vs.map((v,i)=>{const p=P(v[0],v[1],v[2]);const uv=tileUV(t,UVQ[i][0],UVQ[i][1]);
      return [p[0],p[1],p[2],nw[0],nw[1],nw[2],uv[0],uv[1],(nid*NT+t+0.5)/NT,0.5,tint[0]*k,tint[1]*k,tint[2]*k];});quad(A,L[0],L[1],L[2],L[3]);}}
// 두 점 사이 막대(가로 보, 난간): a, b(월드 xz), 높이 y, 단면 w × h
function bar(A,a,b,y,w,h,t,tint){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.05)return;box(A,[(a[0]+b[0])/2,(a[1]+b[1])/2],y,L,h,w,Math.atan2(b[1]-a[1],b[0]-a[0]),t,tint);}
// 처마, 파라펫 고리: 다각형 바깥으로 d 내민 띠(y0~y1), 윗면, 밑면, 안쪽 면(옥상 yr 까지)
function ring(A,P,d,y0,y1,yr,t,tint,inset){const Q=offsetPoly(P,d),I=offsetPoly(P,-(inset||0.3));tint=tint||[1,1,1];
  const V=(p,y,n,fu,fv,k)=>{const uv=tileUV(t,fu,fv);return [p[0],y,p[1],n[0],n[1],n[2],uv[0],uv[1],(1799*NT+t+0.5)/NT,0.5,tint[0]*k,tint[1]*k,tint[2]*k];};
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const no=outN(P[i],P[j],P);const N=[no[0],0,no[1]],NI=[-no[0],0,-no[1]],UP=[0,1,0],DN=[0,-1,0];const sh=SH(no);
    quad(A,V(Q[i],y0,N,0,0,sh),V(Q[j],y0,N,1,0,sh),V(Q[j],y1,N,1,1,sh),V(Q[i],y1,N,0,1,sh));
    quad(A,V(I[i],y1,UP,0,0,1),V(I[j],y1,UP,1,0,1),V(Q[j],y1,UP,1,1,1),V(Q[i],y1,UP,0,1,1));
    if(d>0.02)quad(A,V(P[i],y0,DN,0,0,0.6),V(Q[i],y0,DN,0,1,0.6),V(Q[j],y0,DN,1,1,0.6),V(P[j],y0,DN,1,0,0.6));
    if(yr<y1-0.02)quad(A,V(I[i],yr,NI,0,0,0.8),V(I[j],yr,NI,1,0,0.8),V(I[j],y1,NI,1,1,0.8),V(I[i],y1,NI,0,1,0.8));}}
function roof(A,P,y,t,tint,holes=[]){const vectors=loop=>loop.map(v=>new T.Vector2(v[0],v[1]));
  const ix=T.ShapeUtils.triangulateShape(vectors(P),holes.map(vectors));const points=holes.length?P.concat(...holes):P;tint=tint||[0.95,0.95,0.95];
  for(const [i,j,l] of ix){const V=v=>{const uv=tileUV(t,0.5+0.45*Math.sin(v[0]*0.37),0.5+0.45*Math.sin(v[1]*0.41));return [v[0],y,v[1],0,1,0,uv[0],uv[1],(1799*NT+t+0.5)/NT,0.5,tint[0],tint[1],tint[2]];};tri(A,V(points[i]),V(points[j]),V(points[l]));}}
// 동 번호 사인: 벽 위 점 c, 바깥 법선 n, 아래 y, 크기 w × h
const numberInk={"18":"#f4f2df","22":"#efeeeb","25":"#f4f2e6","25-1":"#f4f0e6","27":"#f3f1e8","28":"#8d9194","29":"#5d6263","47":"#45616c","66":"#f5f0dc","69":"#e8e5dd","139":"#476785","141":"#7c888c"};
function sign(A,name,c,n,y,w,h=w){if(!numberInk[name])return;
  const r=[n[1],-n[0]];// 밖에서 볼 때 오른쪽
  const [width,height]=SignLettering.contain(w,h,1);y+=(h-height)/2;w=width;h=height;
  const off=0.06;const V=(dx,dy,fu,fv)=>{const uv=signUV(name,fu,fv);return [c[0]+r[0]*dx+n[0]*off,y+dy,c[1]+r[1]*dx+n[1]*off,n[0],0,n[1],uv[0],uv[1],(1799*NT+TL.WHITE+0.5)/NT,0.5,1,1,1];};
  quad(A,V(-w/2,0,0,0),V(w/2,0,1,0),V(w/2,h,1,1),V(-w/2,h,0,1));}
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

// 반구 돔: 중심 c, 밑 y, 반지름 R. 경도 fu, 위도 fv 로 돔 칸을 감는다
function dome(A,c,y,R,t,n,m){n=n||28;m=m||8;const V=(i,j)=>{const a=i/n*Math.PI*2,b=j/m*Math.PI/2;const nx=Math.cos(a)*Math.cos(b),ny=Math.sin(b),nz=Math.sin(a)*Math.cos(b);
    const uv=tileUV(t,i/n,j/m*0.98);return [c[0]+nx*R,y+ny*R,c[1]+nz*R,nx,ny,nz,uv[0],uv[1],(1799*NT+t+0.5)/NT,0.5,1,1,1];};
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){if(j===m-1)tri(A,V(i,j),V(i+1,j),V(i,m));else quad(A,V(i,j),V(i+1,j),V(i+1,j+1),V(i,j+1));}}
// 원통 벽(돔 받침): 바깥 면만, 위 테두리 판
function drum(A,c,y0,y1,R,t,n){n=n||28;const V=(i,y)=>{const a=i/n*Math.PI*2,nx=Math.cos(a),nz=Math.sin(a);const uv=tileUV(t,(i%7)/7,(y-y0)/(y1-y0));const k=0.85+0.15*Math.abs(nx);
    return [c[0]+nx*R,y,c[1]+nz*R,nx,0,nz,uv[0],uv[1],(1799*NT+t+0.5)/NT,0.5,k,k,k];};for(let i=0;i<n;i++)quad(A,V(i,y0),V(i+1,y0),V(i+1,y1),V(i,y1));}

/* ───────── 동별 설계 ───────── */
const W1=[1,1,1];
// 공통: 판상 동 하나(외벽 + 처마/파라펫 + 옥상)
function slab(A,P,o){const [gmin,gmax]=groundRange(P);const FH=o.FH||FHM;const Y=o.Y!=null?o.Y:gmin+0.12;const fmin=fminOf(Y,gmin,FH);
  const nW=walls(A,P,{Y0:Y,FH,fmin,f0:o.f0,f1:o.nf,tile:o.tile,skip:o.skip,tint:o.tint,seed:o.seed||1,bay:o.bay},o.M);
  const YT=Y+o.nf*FH;return {Y,YT,gmin,gmax,fmin,nW,FH};}
function capParapet(A,P,YT,h,wallT,tint,copeT,holes){ring(A,P,0.04,YT,YT+h,YT+0.15,wallT,tint,0.28);ring(A,P,0.12,YT+h,YT+h+0.14,YT+h,copeT==null?TL.WHITE:copeT,W1,0.3);roof(A,offsetPoly(P,-0.2),YT+0.15,TL.ROOF,undefined,holes);}
function capEave(A,P,YT,d,th){ring(A,P,d,YT,YT+th,YT+0.25,TL.WHITE,W1,0.3);roof(A,offsetPoly(P,-0.2),YT+0.25,TL.ROOF);}
function penthouse(A,M,s,t,y,w,h,d,tt){box(A,M.at(s,t),y,w,h,d,M.ry,tt==null?TL.WHITE:tt);box(A,M.at(s,t),y+h,w+0.3,0.2,d+0.3,M.ry,TL.WHITE);}
function acUnits(A,M,s0,s1,t,y,n){for(let k=0;k<n;k++){const s=s0+(s1-s0)*(k+0.5)/n;box(A,M.at(s,t),y,1.0,0.9,0.8,M.ry,TL.DARK,[1.5,1.5,1.5]);}}
function downspouts(A,M,P,side,list,Y0,YT){for(const s of list){const q=M.at(s,side*(M.wid/2+0.12));const g0=gh(q[0],q[1]);box(A,q,g0-0.2,0.14,YT-g0+0.2,0.14,M.ry,TL.DARK,[1.3,1.3,1.3]);}}
function canopy(A,M,s,side,y,w,d,cols){const q=M.at(s,side*(M.wid/2+d/2));box(A,q,y,w,0.35,d,M.ry,TL.WHITE);
  if(cols){for(const ds of [-w/2+0.3,w/2-0.3]){const p=M.at(s+ds,side*(M.wid/2+d-0.3));const g0=gh(p[0],p[1]);box(A,p,g0-0.2,0.28,y-g0+0.2,0.28,M.ry,TL.WHITE);}}}
function steps(A,M,s,side,w,yTop,n){const p0=M.at(s,side*(M.wid/2));const g0=gh(...M.at(s,side*(M.wid/2+n*0.35+0.6)));const dh=(yTop-g0)/n;if(dh<=0.02)return;
  for(let k=0;k<n;k++){const q=M.at(s,side*(M.wid/2+0.3+(n-k-0.5)*0.35));box(A,q,g0-0.3,w,dh*(k+1)+0.3,0.36,M.ry,TL.STONE,[1.15,1.15,1.15]);}}
// 흰 콘크리트 기둥 줄(필로티 앞)
function columns(A,M,s0,s1,step,side,y0,y1,size){for(let s=s0;s<=s1+0.01;s+=step){const q=M.at(s,side*(M.wid/2+size/2+0.35));box(A,q,Math.min(y0,gh(q[0],q[1]))-0.3,size,y1-Math.min(y0,gh(q[0],q[1]))+0.3,size,M.ry,TL.WHITE);}}

const SPEC={};
/* 18동 서쪽 입면: 서울대 캠퍼스맵 F_BUILD_0000021, 사진서울 3719.
   중앙 유리 계단실과 캐노피는 같은 출입문 위에 있다. 양쪽 윗 두 줄은 벽돌 창열이다. */
SPEC["18"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);
  const o={nf:5,FH:3.69,seed:18,M,tile:c=>c.f>=(c.side===ls&&c.e.L>22?3:2)?TL.RB:TL.RBW};
  const r=slab(A,P,o);const YT=r.Y+o.nf*o.FH;
  capParapet(A,P,YT,0.9,TL.RBX,W1);
  const nS=M.ax[1]<0?1:-1;
  const door=A.accessDoor;
  if(door){
    const at=door.position, half=door.width*.62;
    const bottom=door.base+door.height+.36, shoulder=YT-.85;
    // The shallow arch ends below the brick parapet. Leave the surveyed door
    // open below the glass and put the projecting canopy above its transom.
    box(A,at(0,1.20),bottom-.34,half*2+.64,.34,2.72,door.angle,TL.WHITE);
    const crown=x=>shoulder+.38*(1-x*x);
    const vertex=(x,y,offset,tile,u,v,lit)=>{
      const p=at(x*half,offset);
      return [p[0],y,p[1],door.normal[0],0,door.normal[1],...tileUV(tile,u,v),
        lit,v,.94,.96,.98];
    };
    // Two curtain-wall tiles span the width. Subdivide their top edges to
    // follow the curved head without adding a projecting storey.
    for(let j=0;j<4;j++){
      const left=j/2-1,right=(j+1)/2-1,u=(j%2)*.5;
      for(let k=0;k<4;k++){
        const lit=((181+Math.floor(j/2))*NT+TL.DG+.5)/NT;
        const glass=(x,f,tx,v)=>vertex(x,bottom+(crown(x)-bottom)*f,.19,TL.DG,tx,v,lit);
        quad(A,glass(left,k/4,u,0),glass(right,k/4,u+.5,0),
          glass(right,(k+1)/4,u+.5,1),glass(left,(k+1)/4,u,1));
      }
      const cap=(x,dy)=>vertex(x,crown(x)+dy,.22,TL.WHITE,.5,.5,(1799*NT+TL.WHITE+.5)/NT);
      quad(A,cap(left,0),cap(right,0),cap(right,.22),cap(left,.22));
    }
    for(const side of [-1,1]){
      box(A,at(side*(half+.09),.12),bottom,.18,shoulder+.22-bottom,.25,door.angle,TL.WHITE);
    }
  }
  downspouts(A,M,P,ls,[-M.len*0.42,-M.len*0.05,M.len*0.18,M.len*0.42],r.Y,YT);
  sign(A,"18",M.at(-nS*(M.len/2-2.2),ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.9,1.5);
  // In the Photo SNU obliques a long central rooftop is flanked by two lower,
  // darker sloping banks at either end.
  penthouse(A,M,-nS*M.len*.085,0,YT+.16,M.len*.32,2.2,M.wid*.49,TL.RBX);
  for(const sg of [-1,1]){
    const width=M.len*.18,depth=M.wid*.62,center=M.len*.37*sg;
    for(let k=0;k<6;k++){const q=M.at(center,(k/5-.5)*depth);
      box(A,q,YT+.27+k*.065,width,.16,depth/6-.06,M.ry,TL.SOLAR);}
  }
  return {top:YT+.16+2.2+.20,fl:o.nf,r};};
/* 19동 자연과학관2: 같은 벽돌 + 흰 띠, 낮은 쪽 면 양 끝이 0.9m 앞으로 나온 날개(2칸 폭), 가운데 오른쪽 흰 캐노피 유리문 입구 */
SPEC["19"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const nS=M.ax[1]<0?1:-1;const FH=3.55,nf=4;
  const sDoor=-nS*(M.len*0.12);
  const tile=c=>{if(c.f<0)return TL.RBW;if(c.f===0&&c.side===ls&&Math.abs(c.s-sDoor)<3.4&&c.e.L>22)return TL.GLASS;return c.f>=2?TL.RB:TL.RBW;};
  const o={nf,FH,seed:19,M,tile};const r=slab(A,P,o);const YT=r.Y+nf*FH;capParapet(A,P,YT,0.9,TL.RBX,W1);
  // 양 끝 날개(앞으로 0.9m)
  for(const sg of [-1,1]){const s=sg*(M.len/2-3.9);const WP=blockPoly(M,s,7.6,ls,0.9,0.4);
    walls(A,WP,{Y0:r.Y,FH,fmin:r.fmin,f1:nf,tile:c=>c.f>=2?TL.RB:TL.RBW,seed:190+sg},null);capParapet(A,WP,YT,1.1,TL.RBX,W1);}
  // 입구: 흰 캐노피 상자(두꺼운 판) + 기둥, 계단
  canopy(A,M,sDoor,ls,r.Y+3.2,6.6,3.0,true);box(A,M.at(sDoor,ls*(M.wid/2+1.5)),r.Y+3.55,6.6,0.5,3.0,M.ry,TL.WHITE);steps(A,M,sDoor,ls,5.4,r.Y,4);
  downspouts(A,M,P,ls,[-M.len*0.3,M.len*0.02,M.len*0.3],r.Y,YT);
  sign(A,"19",M.at(-nS*(M.len/2-2.4),ls*(M.wid/2+0.92)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.9,1.5);
  penthouse(A,M,nS*M.len*0.2,0,YT+0.15,6,3,5);acUnits(A,M,-M.len*0.25,0,-ls*2,YT+0.15,5);
  return {top:YT+1.1,fl:nf,r};};
/* 22~27동(1970년대 자연과학관): 짙은 갈색 벽돌 판 + 흰 콘크리트 격자, 위 두꺼운 흰 처마와 옥상 난간, 긴 면 한쪽 청록 유리 계단실,
   좁은 끝 벽은 벽돌 + 가운데 흰 발코니 단 */
function natsci70(id,nf,opt){return (A,b,P)=>{opt=opt||{};const M=frame(P);const ls=lowSide(M);const FH=3.75;
  const sGl=opt.glassAt!=null?opt.glassAt*M.len:M.len*0.28;
  const tile=c=>{const end=c.e.L<26&&Math.abs(c.e.n[0]*M.ax[0]+c.e.n[1]*M.ax[1])>0.7;
    if(end)return opt.endWin&&c.f>=0&&(c.k%3===1)?TL.BR:TL.BRX;
    if(opt.glassAt!==false&&c.side===ls&&Math.abs(c.s-sGl)<2.6)return TL.DG;
    if(c.f<0)return opt.base||TL.STONEW;if(c.f===0&&opt.ground)return opt.ground;return TL.BR;};
  const r=slab(A,P,{nf,FH,seed:+id||25,M,tile});const YT=r.Y+nf*FH;
  capEave(A,P,YT,1.15,0.95);rail(A,P,0.95,YT+0.95,1.0,1.8,TL.WHITE);
  // 끝 벽 발코니(흰 판 + 난간), 층마다
  if(opt.balc!==false)for(const sg of [-1,1]){for(let f=1;f<nf;f++){
      // 25동 입구는 첫 발코니 바닥 자체가 차양이며, 그 앞 모서리에 동 번호가 붙는다.
      if(id==="25"&&sg===1&&f===1)continue;
      const q=M.at(sg*(M.len/2+0.8),0);box(A,q,r.Y+f*FH-0.1,1.6,0.3,4.2,M.ry,TL.WHITE);
      for(const dt of [-2.0,2.0])box(A,M.at(sg*(M.len/2+1.5),dt),r.Y+f*FH+0.2,0.08,1.0,0.08,M.ry,TL.DARK);bar(A,M.at(sg*(M.len/2+1.52),-2.05),M.at(sg*(M.len/2+1.52),2.05),r.Y+f*FH+1.1,0.08,0.08,TL.DARK);}}
  if(opt.pilotis){columns(A,M,-M.len/2+3.75,M.len/2-3.75,7.5,ls,r.Y,r.Y+FH,0.6);}
  const end=streetFace(P,M.ax),nr=end.n;
  sign(A,id,end.point(.15,.04),nr,YT-1.50,1.20);
  if(id==="25"){
    const span=Math.min(4.34,end.length*.48);
    const q=end.point(.50,1.4),y=Math.max(r.Y,gh(...q))+.09;
    box(A,end.point(.50,.91),y+2.96,span,.43,1.86,end.angle,TL.WHITE);
    const deck=y+3.39,left=.5-(span/2-.09)/end.length,right=1-left;
    for(let i=0;i<5;i++)box(A,end.point(left+(right-left)*i/4,1.70),deck,.045,.99,.055,end.angle,TL.WHITE);
    for(const u of [left,right])box(A,end.point(u,.08),deck,.045,.99,.055,end.angle,TL.WHITE);
    for(const rise of [.27,.58,.96]){
      bar(A,end.point(left,1.70),end.point(right,1.70),deck+rise,.055,.05,TL.WHITE);
      for(const u of [left,right])bar(A,end.point(u,.08),end.point(u,1.70),deck+rise,.055,.05,TL.WHITE);
    }
    box(A,end.point(.50,.13),y,2.54,2.82,.20,end.angle,TL.GLC);
    for(const x of [-1.24,0,1.24])box(A,end.point(.50+x/end.length,.27),y,.065,2.82,.09,end.angle,TL.DARK);
    box(A,end.point(.50,.27),y+2.32,2.54,.07,.09,end.angle,TL.DARK);
    CampusInscriptions.place(A,"25-entry",end.point(.50,1.86),nr,y+2.99,.86,.37);
  }
  penthouse(A,M,-M.len*0.2,0,YT+0.25,7,3,6);acUnits(A,M,0,M.len*0.3,-ls*2.5,YT+0.25,6);
  return {top:YT+1.95,fl:nf,r};};}
SPEC["22"]=natsci70("22",4,{});
SPEC["23"]=natsci70("23",5,{ground:TL.STONEW,base:TL.STONE,glassAt:0.4});
SPEC["24"]=natsci70("24",4,{glassAt:-0.3});
SPEC["25"]=natsci70("25",5,{ground:TL.GLASS,pilotis:true,glassAt:0.35});
SPEC["27"]=natsci70("27",4,{ground:TL.GLASS,pilotis:true,glassAt:false,endWin:false});
/* 25-1동 강의 및 실험연구동: 주황 붉은 벽돌 6층 판상 + 흰 테 띠창, 아래 필로티(흰 기둥, 유리 뒷벽), 동쪽 둥근 저층부(2층, 띠창) */
SPEC["25-1"]=(A,b,P)=>{const Mall=frame(P);
  // 판상 동 = 외곽선 서쪽 직사각형(가장 긴 변 두 개 사이). 외곽선 꼭짓점 0, 1 과 마지막 꼭짓점으로 만든다
  const p0=P[0],p1=P[1],pl=P[P.length-1];const v=[pl[0]-p0[0],pl[1]-p0[1]];const TW=[p0,p1,[p1[0]+v[0],p1[1]+v[1]],pl];
  const TWc=TW;const M=frame(TWc);const FH=4.31,nf=6,ls=lowSide(M);const [gmin]=groundRange(P);const Y=gmin+0.12;
  const inTow=(md,n)=>pip(md[0]-n[0]*0.3,md[1]-n[1]*0.3,TWc);
  const pod=walls(A,P,{Y0:Y,FH,fmin:fminOf(Y,gmin,FH),f1:2,tile:c=>c.f<=0?TL.GLASS:TL.RB2,skip:(e,md)=>inTow(md,e.n),seed:251},null);
  ring(A,P,0.5,Y+2*FH,Y+2*FH+0.6,Y+2*FH+0.2,TL.WHITE,W1,0.3);roof(A,offsetPoly(P,-0.2),Y+2*FH+0.2,TL.ROOF);
  let tw=walls(A,TWc,{Y0:Y,FH,bay:5.9,fmin:fminOf(Y,gmin,FH),f1:nf-2,f0:e=>{const m=[(e.a[0]+e.c[0])/2+e.n[0]*3,(e.a[1]+e.c[1])/2+e.n[1]*3];return pip(m[0],m[1],P)?2:fminOf(Y,gmin,FH);},
    tile:c=>{const end=c.e.L<24;if(c.f<=0)return TL.GLASS;if(end)return c.f%2?TL.RB2X:TL.RB2;return TL.RB2;},seed:252},M);
  // Two successive west-end setbacks, visible above the 1F car park in the
  // September 2025 street photo. The white separators cross only the glazing.
  const len=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),u=[(p1[0]-p0[0])/len,(p1[1]-p0[1])/len];
  let last=TWc;
  for(let f=nf-2;f<nf;f++){
    const off=(f-nf+3)*Math.min(5.2,len*.115);
    const upper=TWc.map((q,i)=>i===0||i===3?[q[0]+u[0]*off,q[1]+u[1]*off]:q);
    capParapet(A,last,Y+f*FH,.20,TL.RB2X,W1);
    tw+=walls(A,upper,{Y0:Y,FH,bay:5.9,f0:()=>f,f1:f+1,tile:c=>c.e.L<14?TL.RB2X:TL.RB2,seed:2510+f},M);
    last=upper;
  }
  const YT=Y+nf*FH;capParapet(A,last,YT,1.0,TL.RB2X,W1);
  const edge=streetFace(last,[-.38,.92]);sign(A,"25-1",edge.point(.065,.02),edge.n,YT-.10,1.5,.67);
  columns(A,M,-M.len/2+2,M.len/2-2,6,ls,Y,Y+FH,0.7);
  penthouse(A,M,M.len*0.25,0,YT+0.15,8,3.6,6,TL.RB2X);

  return {top:YT+1.1,fl:nf,r:{Y,gmin,nW:pod+tw}};};
// A real facade edge anchors details on irregular OSM footprints. Right is as seen
// from outside. Setbacks taper to zero on the opposite face of the building.
function streetFace(P, toward) {
  let face, best=-Infinity;
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length],n=outN(a,b,P);
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const score=length*Math.max(0,n[0]*toward[0]+n[1]*toward[1])**2;
    if(score<=best)continue;
    best=score;
    const right=[n[1],-n[0]],center=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const point=(u,depth=0)=>[center[0]+(u-0.5)*length*right[0]+depth*n[0],center[1]+(u-0.5)*length*right[1]+depth*n[1]];
    face={i,n,length,right,center,point,angle:Math.atan2(right[1],right[0])};
  }
  const {n,length,center,right}=face;
  face.u=p=>0.5+((p[0]-center[0])*right[0]+(p[1]-center[1])*right[1])/length;
  face.front=e=>e.n[0]*n[0]+e.n[1]*n[1]>0.92;
  face.inset=(depth)=>P.map(p=>{
    const dist=(p[0]-center[0])*n[0]+(p[1]-center[1])*n[1];
    const shift=depth*clamp(1+dist/8,0,1);
    return [p[0]-shift*n[0],p[1]-shift*n[1]];
  });
  return face;
}
function facadeBand(A,F,u0,u1,y,h,depth,offset,tile,tint) {
  box(A,F.point((u0+u1)/2,offset),y,(u1-u0)*F.length,h,depth,F.angle,tile,tint);
}

/* 26동. 서울대 컴퓨터공학부 2025년 학위수여식 안내 사진(2쪽)에서 검은 금속 리본,
   층별 구성은 https://science.snu.ac.kr/newsroom/view/2/11/459 (지상 5층, 지하 1층).
   흰 측벽 사이의 세로 핀, 뒤로 물린 발코니와 기둥 위 실험실을 확인했다.
   https://cse.snu.ac.kr/api/v1/file/1756086030677_2024.%ED%9B%84%EA%B8%B0%20%ED%95%99%EC%9C%84%EC%88%98%EC%97%AC%EC%8B%9D%20%EC%A2%8C%EC%84%9D%EB%B0%B0%EC%B9%98%EB%8F%84_%ED%95%99%EC%83%9D%EC%9A%A9.pdf */
SPEC["26"]=(A,b,P)=>{
  const F=streetFace(P,[0,1]),nf=5,FH=4.44;
  const glassLine=F.inset(1.6);
  const r=slab(A,glassLine,{nf,FH,seed:26,tile:c=>{
    if(c.f<1)return TL.GLC;
    if(!F.front(c.e))return c.e.L<22?TL.SLIT:TL.DM;
    return F.u(c.md)<0.55?TL.DM:TL.DG;
  }});
  const podium=r.Y+FH,top=r.YT;
  for(let f=1;f<nf;f++){
    const y=r.Y+f*FH;
    const windows=Math.max(1,Math.round(0.55*F.length/3.6));
    for(let j=0;j<windows;j++){
      const pa=F.point(0.55*j/windows,-0.22),pb=F.point(0.55*(j+1)/windows,-0.22);
      cell(A,pa,pb,F.n,y,y+FH,y,FH,TL.DM,260+j,f,W1,1);
    }
    facadeBand(A,F,0,0.55,y,1.05,1.65,-0.74,TL.CPX,[0.35,0.37,0.38]);
    facadeBand(A,F,0.55,0.72,y,0.36,1.85,-0.67,TL.WHITE);
    facadeBand(A,F,0.55,0.72,y+0.94,0.08,0.08,0.20,TL.DARK);
  }
  for(let i=0;i<=8;i++){
    const u=0.72+0.28*i/8;
    const h=i%2===0?top-podium:1.65*FH;
    box(A,F.point(u,-0.45),podium,0.19,h,1.05,F.angle,TL.CPX,[0.38,0.40,0.43]);
  }
  for(const u of [0.72,1]){
    box(A,F.point(u,-0.46),r.Y,0.58,top-r.Y,1.8,F.angle,TL.WHITE);
  }
  facadeBand(A,F,0.72,1,podium-0.12,0.35,1.85,-0.65,TL.WHITE);
  capParapet(A,glassLine,top,0.55,TL.CPX,W1);
  const span=0.45*F.length,panels=Math.max(3,Math.round(span/1.6));
  for(let i=0;i<panels;i++){
    const u=0.55+(i+0.5)*0.45/panels;
    box(A,F.point(u,-0.95),top+1.10,span/panels-0.08,0.12,3.7,F.angle,TL.SOLAR);
  }
  for(const u of [0.56,0.78,0.99])box(A,F.point(u,-1.15),top,0.12,1.1,0.12,F.angle,TL.DARK);
  sign(A,"26",F.point(0.975,0.48),F.n,top-1.6,1.1);
  return {top:top+1.22,fl:nf,r};
};

/* 28동. 서울대학교 2022-12-15 준공 사진. 지상 5층, 2층 원호 유리 로비와
   그 위로 내민 비대칭 석재 정면. https://www.snu.ac.kr/snunow/press?bbsidx=139177&md=v */
SPEC["28"]=(A,b,P)=>{
  // The accessibility survey places the lower entry on the north side and
  // the first-floor-above-grade crossing entrance on the opposite slope.
  const F=streetFace(P,[.35,-.94]),road=streetFace(P,[.32,.95]),nf=5,FH=4.95;
  const setback=4.45;
  function insetCrossing(points){return points.map(q=>{
    const distance=(q[0]-road.center[0])*road.n[0]+(q[1]-road.center[1])*road.n[1];
    const shift=setback*clamp(1+distance/9,0,1);
    return [q[0]-road.n[0]*shift,q[1]-road.n[1]*shift];
  });}
  const basePolygon=insetCrossing(P);
  const r=slab(A,basePolygon,{nf:1,FH,Y:groundRange(P)[0]+.12,seed:281,tile:c=>F.front(c.e)?TL.GLASS:TL.STONEW});
  const y=r.Y,upper=y+2*FH,top=y+nf*FH;
  capEave(A,basePolygon,y+FH,0.15,0.25);
  // 로비의 전면이 중앙에서 볼록해지며, 오른쪽 끝에서 석재 벽으로 돌아간다.
  const lobby=insetCrossing(F.inset(2.6));
  walls(A,lobby,{Y0:y,FH,f0:()=>1,f1:2,tile:()=>TL.GLC,seed:282});
  const curve=[[0.09,-2.6],[0.13,-1.52],[0.20,-0.98],[0.28,-0.78],[0.62,-0.78],[0.78,-1.08],[0.91,-1.8],[0.95,-2.6]];
  for(let i=1;i<curve.length;i++){
    const pa=F.point(...curve[i-1]),pb=F.point(...curve[i]);
    const n=normRaw(pa,pb);
    if(n[0]*F.n[0]+n[1]*F.n[1]<0){n[0]*=-1;n[1]*=-1;}
    const bays=Math.max(1,Math.round(Math.hypot(pb[0]-pa[0],pb[1]-pa[1])/3.4));
    const at=t=>[pa[0]+(pb[0]-pa[0])*t,pa[1]+(pb[1]-pa[1])*t];
    for(let j=0;j<bays;j++)cell(A,at(j/bays),at((j+1)/bays),n,y+FH+0.45,upper,y+FH,FH,i<6?TL.GLC:TL.WHITE,282+i*10+j,1,W1,1);
  }
  ring(A,P,0.23,upper-0.26,upper,upper,TL.WHITE,W1);
  const facade=c=>{
    if(road.front(c.e))return road.u(c.md)>.905?TL.WHITE:TL.SLIT;
    if(!F.front(c.e))return c.e.L<11?TL.WHITE:TL.SLIT;
    const u=F.u(c.md);
    if(u<0.45)return TL.SLIT;
    if((c.f===4&&u<0.96)||(c.f<4&&u<0.80))return TL.DG;
    return TL.WHITE;
  };
  walls(A,P,{Y0:y,FH,f0:()=>2,f1:nf,tile:facade,seed:283,bay:1.66});
  for(const [u0,u1,f] of [[0.44,0.97,4],[0.44,0.81,2]]){
    facadeBand(A,F,u0,u1,y+f*FH,0.28,0.36,0.14,TL.WHITE);
    facadeBand(A,F,u0,u1,y+(f===4?5:4)*FH-0.36,0.36,0.36,0.14,TL.WHITE);
  }
  // The 2026 crossing view shows a pair of round supports sharing a plinth.
  // One branches out at the head; the remaining columns stand behind it.
  const underside=upper-.25;
  function roundColumn(base,head,radius){
    const foot=road.point(base,-.68),cap=road.point(head,-.68);
    const bottom=y+FH+.08,sides=16;
    const tiltX=(cap[0]-foot[0])/(underside-bottom),tiltZ=(cap[1]-foot[1])/(underside-bottom);
    function vertex(i,high){
      const angle=2*Math.PI*i/sides,nx=Math.cos(angle),nz=Math.sin(angle);
      const normal=new T.Vector3(nx,-(nx*tiltX+nz*tiltZ),nz).normalize();
      const pt=high?cap:foot,uv=tileUV(TL.WHITE,.23+i/sides*.4,high?.81:.14);
      return [pt[0]+radius*nx,high?underside:bottom,pt[1]+radius*nz,...normal.toArray(),...uv,
        (1799*NT+TL.WHITE+.5)/NT,.5,.89,.86,.79];
    }
    for(let i=0;i<sides;i++)quad(A,vertex(i,false),vertex(i+1,false),vertex(i+1,true),vertex(i,true));
  }
  for(const [base,head,radius] of [[.61,.525,.46],[.66,.675,.45],[.79,.80,.43],[.90,.91,.42],[.05,.05,.40],[.25,.25,.40]])roundColumn(base,head,radius);
  const soffitWidth=road.length*.96;
  box(A,road.point(.5,-2.12),underside-.12,soffitWidth,.15,4.65,road.angle,TL.CPX,[.48,.47,.44]);
  // Level granite paving under the overhang and a low edge above the sloping approach.
  const landing=y+FH+.10;
  box(A,road.point(.5,-1.96),landing-.23,soffitWidth,.23,5.22,road.angle,TL.STONE);
  for(const [l,r] of [[.02,.39],[.59,.98]]){
    const q=road.point((l+r)/2,.56),floor=gh(...q)-.12;
    if(floor<landing+.12)box(A,q,floor,(r-l)*road.length,landing+.12-floor,.30,road.angle,TL.WHITE);
  }
  const stairBase=gh(...road.point(.49,2.7)),rise=Math.max(.30,landing-stairBase);
  const treads=Math.ceil(rise/.165);
  for(let i=0;i<treads;i++){
    const q=road.point(.49,.78+i*.31),ground=gh(...q)-.10;
    const h=landing-(i+1)*rise/(treads+1)-ground;
    if(h>0)box(A,q,ground,road.length*.20,h,.325,road.angle,TL.STONE);
  }
  for(const [l,r] of [[.02,.39],[.59,.98]]){
    const pieces=Math.ceil((r-l)*road.length/2);
    for(let i=0;i<pieces;i++){
      const q=road.point(l+(r-l)*(i+.5)/pieces,.46),base=gh(...q)-.14;
      if(base<landing)box(A,q,base,(r-l)*road.length/pieces+.02,landing-base,.44,road.angle,TL.WHITE);
    }
  }
  capParapet(A,P,top,0.45,TL.WHITE,W1);
  const shadePanels=5;
  for(let i=0;i<shadePanels;i++){
    const u=0.03+0.40*(i+0.5)/shadePanels;
    box(A,F.point(u,-3.2),top+1.06,F.length*0.40/shadePanels-0.06,0.14,4.0,F.angle,TL.SOLAR);
    box(A,F.point(u,-3.2),top+0.15,0.1,0.91,0.1,F.angle,TL.DARK);
  }
  // Keep the Cosmos Hall planetarium at its main-branch footprint on the rebuilt roof.
  const M=frame(P),radius=clamp(Math.min(M.wid*.34,6.4),4.2,6.4);
  const centre=M.at(M.len*.14,lowSide(M)*M.wid*.12),drumRadius=radius+.35;
  drum(A,centre,top+.15,top+1.8,drumRadius,TL.DARK,28);
  const rim=Array.from({length:24},(_,i)=>{
    const angle=i*Math.PI*2/24;
    return [centre[0]+Math.cos(angle)*drumRadius,centre[1]+Math.sin(angle)*drumRadius];
  });
  ring(A,rim,.22,top+1.8,top+2.15,top+2.15,TL.WHITE,W1,.1);
  dome(A,centre,top+2.15,radius,TL.DOME,28,9);
  sign(A,"28",road.point(0.93,0.02),road.n,upper+1.3,1.0);
  return {top:top+2.15+radius,fl:nf,r};
};
/* 56동 자연과학관10: 구리색 금속 패널 4층, 띠창 묶음, 흰 원통 세로 기둥(홈통 덮개), 끝 면 유리 */
// As-built west-to-east section. B1 meets the lower path; the upper lounge faces the east lane.
SPEC["56-1"]=(A,b,P)=>{
  const M=frame(P), east=M.ax[0]>0?M.ax:M.ax.map(x=>-x), north=[east[1],-east[0]];
  const length=M.len, width=M.wid, angle=Math.atan2(east[1],east[0]);
  const at=(u,v)=>[M.c[0]+east[0]*(u-length/2)+north[0]*(v-width/2),
                    M.c[1]+east[1]*(u-length/2)+north[1]*(v-width/2)];
  const solid=(u0,u1,v0,v1,y,h,t)=>box(A,at((u0+u1)/2,(v0+v1)/2),y,u1-u0,h,v1-v0,angle,t);
  const rect=(u0,u1,v0,v1)=>[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)];
  const westEntry=at(-1.6,width/2), base=gh(...westEntry)+.08, Y=base+3.75;
  const deck=[base,Y,Y+3.32,Y+6.76,Y+10.45,Y+14.32];
  const west=[0,0,2.45,3.25,5.15,9.0], back=[26.2,29.1,29.1,length,length,length];
  const frontGlass=[1.25,4.65,6.3,9.2,11.65], rearGlass=[25.9,28.3,28.5,28.5,length-1.05];
  const southGlass=[4.9,5.7,5.7,1.15,5.05];
  const railPos=[],railIdx=[];
  function balustrade(a,c,y) {
    const n=railPos.length/3;
    railPos.push(a[0],y,a[1],c[0],y,c[1],c[0],y+.91,c[1],a[0],y+.91,a[1]);
    railIdx.push(n,n+1,n+2,n,n+2,n+3);
    bar(A,a,c,y+.91,.035,.045,TL.WHITE);
    const count=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/1.65);
    for(let i=0;i<=count;i++){
      const t=i/count;
      box(A,[a[0]*(1-t)+c[0]*t,a[1]*(1-t)+c[1]*t],y,.035,.9,.035,angle,TL.WHITE);
    }
  }
  const landing=deck[3], approach=gh(...at(length-.2,5));
  const risers=Math.max(1,Math.ceil((landing-approach)/.17)), head=length-risers*.32;
  for(let f=0;f<5;f++){
    const y=deck[f], h=deck[f+1]-y, u=frontGlass[f], rear=rearGlass[f], v=southGlass[f];
    if(f===3){
      solid(west[f],head,0,width,y-.36,.36,TL.WHITE);
      solid(head,back[f],0,3,y-.36,.36,TL.WHITE);
      solid(head,back[f],6.5,width,y-.36,.36,TL.WHITE);
    }else solid(west[f],back[f],0,width,y-.36,.36,TL.WHITE);
    const room=rect(u,rear,v,width-.65);
    walls(A,room,{Y0:y,FH:h,fmin:0,f1:1,bay:3.6,seed:561+f,tile:()=>TL.GLASS},null);
    // Freestanding mullions and the service core bound the open south end of the balconies.
    for(const edge of [u,rear]){
      const n=Math.round((width-.65-v)/1.45);
      for(let i=0;i<=n;i++)solid(edge-.055,edge+.055,v+(width-.65-v)*i/n-.04,v+(width-.65-v)*i/n+.04,y,h-.34,TL.WHITE);
    }
    solid(Math.max(u+2.9,12),rear,.65,v+.12,y,h-.35,TL.STONE);
    if(f>0){
      balustrade(at(west[f]+.10,.13),at(west[f]+.10,width-.13),y);
      for(const side of [.13,width-.13])balustrade(at(west[f]+.10,side),at(u+.15,side),y);
    }
    // Low granite fascia returns around the terraces. Above it the guard is clear glass.
    if(f>0){
      solid(west[f],west[f]+.18,0,width,y,.28,TL.WHITE);
      for(const side of [0,width-.16])solid(west[f],u+.16,side,side+.16,y,.28,TL.WHITE);
    }
  }
  // The lower facade opens onto a paved forecourt. Sample the same grade used by the paths.
  const apronVertex=(u,v,fu,fv)=>{
    const p=at(u,v),uv=tileUV(TL.STONE,fu,fv);
    return [p[0],gh(...p)+.055,p[1],0,1,0,...uv,(1799*NT+TL.STONE+.5)/NT,.5,1.18,1.16,1.13];
  };
  for(let row=0;row<15;row++)for(let col=0;col<9;col++){
    const u=-7.5+col*.95,v=width*row/15;
    quad(A,apronVertex(u,v,0,0),apronVertex(u+.95,v,1,0),
      apronVertex(u+.95,v+width/15,1,1),apronVertex(u,v+width/15,0,1));
  }
  // Two bright portal frames stand in front of the glass; the recessed southerly bay stays open.
  for(const f of [0,1,2]){
    const y=deck[f],u=frontGlass[f]-.10;
    for(const v of [southGlass[f]+.15,width-2.55]){
      solid(u-.1,u+.14,v,v+.16,y,2.74,TL.WHITE);
      solid(u-.1,u+.14,v+1.52,v+1.68,y,2.74,TL.WHITE);
      solid(u-.1,u+.14,v,v+1.68,y+2.60,.14,TL.WHITE);
    }
  }
  // A short flight leads to the recessed east lounge above the upper street.
  for(let i=0;i<risers;i++){
    const u=length-i*.32,level=approach+(i+1)*(landing-approach)/risers;
    solid(u-.32,u,3.0,6.5,approach-.15,level-approach+.15,TL.STONE);
  }
  solid(head,length,0,3,approach-.40,landing-approach+.40,TL.STONE);
  solid(head,length,6.5,width,approach-.40,landing-approach+.40,TL.STONE);
  for(const [v0,v1] of [[0,3],[6.5,width]])balustrade(at(length-.12,v0+.10),at(length-.12,v1-.10),landing);
  const top=deck[5];
  solid(west[5],length,0,width,top-.42,.42,TL.WHITE);
  for(const side of [.25,width-.25])balustrade(at(west[5]+.25,side),at(length-.25,side),top);
  balustrade(at(length-.25,.25),at(length-.25,width-.25),top);
  // The section shows a small link over the path and the roof photograph shows an inclined solar array.
  for(const floor of [2,3,4]){
    const y=deck[floor];solid(12.2,15.05,-3.1,.8,y-.25,.25,TL.STONE);
    for(const u of [12.23,15.02])balustrade(at(u,-3),at(u,.7),y);
  }
  for(let j=0;j<18;j++)solid(25.8+j*.26,25.92+j*.26,2.8,4.15,top,.96,TL.WHITE);
  for(const u of [13.7,23.6])for(const v of [5.8,14.8]){
    const h=.63+(25.6-u)*.145;solid(u-.09,u+.09,v-.09,v+.09,top,h,TL.WHITE);
  }
  const slope=.145, normal=[east[0]*slope,1,east[1]*slope], k=Math.hypot(1,slope);
  for(let row=0;row<4;row++)for(let col=0;col<7;col++){
    const u=11.6+col*2.0,v=4.85+row*2.68;
    const vertex=(du,dv,fu,fv)=>{const p=at(u+du,v+dv),uv=tileUV(TL.SOLAR,fu,fv);
      return [p[0],top+.60+(25.6-u-du)*slope,p[1],normal[0]/k,normal[1]/k,normal[2]/k,...uv,(1799*NT+TL.SOLAR+.5)/NT,.5,1,1,1];};
    const panel=[vertex(0,0,0,0),vertex(1.95,0,1,0),vertex(1.95,2.62,1,1),vertex(0,2.62,0,1)];
    quad(A,...panel);
    for(const p of panel){p[1]-=.055;p[3]*=-1;p[4]*=-1;p[5]*=-1;p[10]=p[11]=p[12]=.64;}
    quad(A,...panel);
  }
  const glass=new T.BufferGeometry();glass.setAttribute("position",new T.Float32BufferAttribute(railPos,3));glass.setIndex(railIdx);
  glass.computeVertexNormals();
  const guard=new T.Mesh(glass,new T.MeshLambertMaterial({color:0xb2d9da,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false}));
  guard.name="56-1-glass-guards";b.mesh.add(guard);
  b.door=G.nearestNode(...westEntry);
  return {fl:4,top,r:{Y,gmin:Math.min(base,...P.map(p=>gh(...p)))}};
};

SPEC["56"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=4.01,nf=5;
  const tile=c=>{const end=Math.abs(c.e.n[0]*M.ax[0]+c.e.n[1]*M.ax[1])>0.7;if(end&&c.e.L>8)return TL.GLC;if(c.f<0)return TL.CUX;return c.k===0||c.k===c.nb-1?TL.CUX:TL.CU;};
  const r=slab(A,P,{nf,FH,seed:56,M,tile});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.7,TL.CUX,W1);
  for(const sg of [-1,1])for(const s of [-M.len*0.36,M.len*0.38]){const q=M.at(s,sg*(M.wid/2+0.35));const g0=gh(q[0],q[1]);box(A,q,g0-0.2,0.7,YT+0.7-g0+0.2,0.7,M.ry,TL.WHITE);}
  penthouse(A,M,-M.len*0.35,0,YT+0.15,6,3.2,7,TL.WHITE);
  sign(A,"56",M.at(M.len/2-2,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.8,1.4);
  return {top:YT+0.85,fl:nf,r};};
/* 20동. 약대 공식 홈페이지 조감도의 세로 차양 묶음과 황갈색 코어,
   노출된 기단과 옥상 채광창을 기준으로 한 입면 비례. 층수는 서울시보 3398호 p.76 약학관 재건축 계획. 준공 대장은 지상 5층, 지하 1층.
   https://snupharm.snu.ac.kr/wp-content/uploads/sites/229/2023/11/ma_slide_3_0.jpg */
SPEC["20"]=(A,b,P)=>{
  const F=streetFace(P,[-0.7,-0.7]),FH=4.10,nf=5;
  const [ground]=groundRange(P);
  // 비탈 아래쪽에서 지하층이 드러난다. 기단 위 유리층부터 지상층으로 센다.
  const r=slab(A,P,{nf,FH,Y:ground+FH,seed:20,tile:c=>{
    if(c.f<0)return c.k%5===2?TL.SLIT:TL.STONE;
    if(c.f===0)return TL.GLASS;
    if(!F.front(c.e))return c.e.L<12?TL.CPX:TL.DG;
    const u=F.u(c.md);
    return u>0.53&&u<0.61?TL.AMBER:TL.DG;
  }});
  const base=r.Y+FH,top=r.YT;
  const count=Math.max(4,Math.round(F.length/1.55));
  for(let i=0;i<=count;i++){
    const u=i/count;
    if(u>0.53&&u<0.61)continue;
    const wide=i%5===0;
    box(A,F.point(u,0.20),base,wide?0.64:0.27,top-base,wide?0.88:0.56,F.angle,TL.CPX,[0.53,0.49,0.43]);
  }
  facadeBand(A,F,0,1,base-0.36,0.36,0.78,0.20,TL.WHITE);
  capParapet(A,P,top,0.45,TL.CPX,[0.64,0.65,0.64]);
  const M=frame(P);
  for(const center of [-0.25,0.20]){
    const width=0.2*M.len,depth=0.52*M.wid;
    box(A,M.at(center*M.len,0),top+0.15,width,0.58,depth,M.ry,TL.DG);
    for(let i=0;i<=9;i++){
      const s=center*M.len+(i/9-0.5)*width;
      box(A,M.at(s,0),top+0.73,0.20,0.13,depth+0.16,M.ry,TL.WHITE);
    }
  }
  sign(A,"20",F.point(0.91,0.03),F.n,r.Y+1.7,0.93);
  return {top:top+0.86,fl:nf,r};
};
/* 21동 약학관1: 회색 벽돌 판 + 흰 콘크리트 격자 5층, 입구 흰 캐노피 상자, 위 흰 처마 */
SPEC["21"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=5;
  const tile=c=>{const end=Math.abs(c.e.n[0]*M.ax[0]+c.e.n[1]*M.ax[1])>0.7;if(end)return TL.GRX;if(c.f<0)return TL.STONE;return TL.GR;};
  const r=slab(A,P,{nf,FH,seed:21,M,tile});const YT=r.Y+nf*FH;capEave(A,P,YT,0.9,0.8);
  const sD=M.len*0.3;canopy(A,M,sD,ls,r.Y+3.3,8,3.2,false);box(A,M.at(sD,ls*(M.wid/2+1.6)),r.Y+3.65,8,1.1,3.2,M.ry,TL.WHITE);steps(A,M,sD,ls,6,r.Y,4);
  for(const ds of [-4.2,4.2])box(A,M.at(sD+ds,ls*(M.wid/2+1.4)),gh(...M.at(sD+ds,ls*(M.wid/2+1.4)))-0.2,0.35,1.1,2.8,M.ry,TL.WHITE);
  sign(A,"21",M.at(sD,ls*(M.wid/2+3.25)),[M.ay[0]*ls,M.ay[1]*ls],r.Y+3.95,0.75);
  penthouse(A,M,-M.len*0.3,0,YT+0.25,6,3,5);
  return {top:YT+0.8,fl:nf,r};};
/* 29동 약학관2: 베이지 타일 3층 긴 동, 가운데 4층 탑(큰 격자창), 가운데 유리문 입구 */
SPEC["29"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=3;
  const tile=c=>{if(c.f===0&&c.side===ls&&Math.abs(c.s)<3)return TL.GLASS;return c.f<0?TL.TILEX:TL.TILE;};
  const r=slab(A,P,{nf,FH,seed:29,M,tile});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.6,TL.TILEX,W1,TL.BEIGE);
  const TP=blockPoly(M,0,11,ls,0.6,M.wid-0.6);walls(A,TP,{Y0:r.Y,FH,fmin:0,f0:()=>nf,f1:nf+1,tile:c=>(c.e.L>8&&c.k%3===1)?TL.GLC:TL.TILEX,seed:291},null);
  capParapet(A,TP,YT+FH,0.5,TL.TILEX,W1,TL.BEIGE);
  // The campus elevation shows a square, bronze-framed clerestory at the
  // top of the masonry tower, separated from the ground-floor entrance.
  const glazing=3.32,base=YT+.06,center=ls*(M.wid/2+.69);
  box(A,M.at(0,center),base,glazing,3.00,.10,M.ry,TL.DG,W1,true);
  for(const x of [-glazing/2,-glazing/6,glazing/6,glazing/2])
    box(A,M.at(x,center+ls*.09),base,.073,3.00,.095,M.ry,TL.DARK,[.69,.50,.36]);
  for(const dy of [0,1.00,2.00,2.95])
    box(A,M.at(0,center+ls*.10),base+dy,glazing,.063,.11,M.ry,TL.DARK,[.69,.50,.36]);
  canopy(A,M,0,ls,r.Y+3.0,6,1.8,false);steps(A,M,0,ls,6,r.Y,3);
  sign(A,"29",M.at(0,ls*(M.wid/2+0.65)),[M.ay[0]*ls,M.ay[1]*ls],YT+FH-1.4,1.1);
  return {top:YT+FH+0.65,fl:nf,r};};
/* 141동 약학관4: 베이지 타일 3층 작은 동, 둥근 지붕 박공(흰 아치 테) */
SPEC["141"]=(A,b,P)=>{
  const M=frame(P),levels=4,FH=4.22,F=streetFace(P,[1,0]);
  // The east entrance is one storey higher than the opposite street. Anchor
  // the entrance floor to the parking court and let the basement meet the slope.
  const entranceGrade=gh(...F.point(.68,2.4))+.23;
  const r=slab(A,P,{nf:levels,FH,seed:141,Y:entranceGrade,M,tile:c=>F.front(c.e)||c.f===0||c.e.L<8?TL.TILEX:TL.TILE});
  const top=r.Y+levels*FH;capParapet(A,P,top,.48,TL.TILEX,W1,TL.BEIGE);
  // Form the rounded tiled bay around the long dark window in the middle of the front.
  const u=.52,w=F.length*.64,tt=[.91,.84,.75];
  const corner=(t,side=0)=>F.point(u+(t-.5)*w/F.length,side+.38+1.08*Math.sin(Math.PI*t));
  const bay=Array.from({length:15},(_,k)=>corner(k/14));bay.push(F.point(u+w/(2*F.length),-.16),F.point(u-w/(2*F.length),-.16));
  const y1=r.Y+FH*.72,y2=r.Y+FH*2.97,glassLo=r.Y+FH*1.46,glassHi=r.Y+FH*2.02;
  // The curved band has four individual lights and substantial tiled walls
  // above and below them. Keep the glass sampling continuous around the bend.
  const windowVertex=(p,y,n,t,v)=>{
    const uv=tileUV(TL.GLC,.38+t*.20,.38+v*.23);
    return [p[0],y,p[1],n[0],0,n[1],...uv,(1799*NT+TL.GLC+.5)/NT,.5,.81,.94,.88];
  };
  for(let i=0;i<14;i++){
    const a=bay[i],c=bay[i+1],dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz),n=[-dz/L,dx/L];
    bar(A,a,c,y1,.22,glassLo-y1,TL.TILEX,tt);
    bar(A,a,c,glassHi,.22,y2-glassHi,TL.TILEX,tt);
    quad(A,windowVertex(a,glassLo,n,i/14,0),windowVertex(c,glassLo,n,(i+1)/14,0),
      windowVertex(c,glassHi,n,(i+1)/14,1),windowVertex(a,glassHi,n,i/14,1));
  }
  for(const t of [0,.18,.44,.70,1]){
    box(A,corner(t,.045),glassLo,.23,glassHi-glassLo,.13,F.angle,TL.TILEX,tt);
  }
  for(const t of [.19,.47,.76]){
    const q=F.point(u+(t-.5)*w/F.length,-.01);
    box(A,q,r.Y+FH*.15,w*.18,FH*.39,.11,F.angle,TL.GLC,tt);
  }
  box(A,F.point(.70,.06),r.Y,1.46,2.28,.16,F.angle,TL.GLC);
  for(const t of [.70-.79/F.length,.70+.79/F.length])box(A,F.point(t,.13),r.Y,.09,2.36,.17,F.angle,TL.BEIGE);
  box(A,F.point(.70,.24),r.Y+2.29,1.82,.14,.49,F.angle,TL.TILEX,tt);
  for(let k=0;k<3;k++)box(A,F.point(.70,.35+k*.31),r.Y-.145*(k+1),2.33,.145,.34,F.angle,TL.BEIGE);
  roof(A,bay,y2,TL.TILEX);
  // 동측 입면 정상에서는 타일 박공의 낮은 능선과 반원형 유리 채광창이 보인다.
  const yBase=top+.42,half=2.60,depth=1.65,height=1.54;
  const vertex=(x,y,z,tile,n)=>{
    const p=F.point(u+x/F.length,z),uv=tileUV(tile,.5+x/(2*half),.08+.84*y/height);
    return [p[0],yBase+y,p[1],n[0],n[1],n[2],...uv,(1799*NT+tile+.5)/NT,.5,...tt];
  };
  const front=[F.n[0],0,F.n[1]],back=[-F.n[0],0,-F.n[1]],frontDepth=.18;
  for(const [z,n] of [[frontDepth,front],[-depth,back]]){
    tri(A,vertex(-half,0,z,TL.TILEX,n),vertex(half,0,z,TL.TILEX,n),vertex(0,height,z,TL.TILEX,n));
  }
  for(const end of [-half,half]){
    const slope=new T.Vector3(Math.cos(F.angle)*Math.sign(end)*height/half,1,Math.sin(F.angle)*Math.sign(end)*height/half).normalize();
    const n=slope.toArray();
    quad(A,vertex(end,0,frontDepth,TL.BEIGE,n),vertex(end,0,-depth,TL.BEIGE,n),vertex(0,height,-depth,TL.BEIGE,n),vertex(0,height,frontDepth,TL.BEIGE,n));
  }
  const apex=vertex(0,.16,frontDepth+.018,TL.GLC,front);
  for(let i=0;i<16;i++){
    const arc=k=>vertex(.77*Math.cos(k*Math.PI/16),.16+.56*Math.sin(k*Math.PI/16),frontDepth+.018,TL.GLC,front);
    tri(A,apex,arc(i),arc(i+1));
  }
  const side=streetFace(P,[0,-1]),landing=side.point(.34,1.26),rise=FH*.92,count=20,run=Math.min(6.1,side.length*.55),width=1.72;
  for(let k=0;k<count;k++){const q=side.point(.34+run*(1-k/count)/side.length,1.26);box(A,q,r.Y+rise*(k+1)/count-.16,run/count+.02,.16,width,side.angle,TL.BEIGE);}
  box(A,landing,r.Y+rise-.28,2.8,.28,2.34,side.angle,TL.BEIGE);
  for(const t of [.26,.42])box(A,side.point(t,2.26),r.Y+rise,.13,.94,.13,side.angle,TL.BEIGE);
  sign(A,"141",F.point(u,.09),F.n,top-.98,1.38,.88);
  return {top:yBase+height,fl:levels,r};};
/* 142동 약학관5: 주황 벽돌과 꺾이는 현관 옆 파란 142동 판 */
SPEC["142"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=4.81,nf=5;
  const r=slab(A,P,{nf,FH,seed:142,M,tile:c=>c.f<0?TL.OBX:(c.e.L<6?TL.OBX:TL.OB)});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.7,TL.OBX,W1,TL.WHITE);
  const face=streetFace(P,M.ay.map(n=>n*ls));
  CampusInscriptions.place(A,"142-entry",face.point(.62,.08),face.n,r.Y+FH-.24,1.70,.62);canopy(A,M,M.len*0.2,ls,r.Y+2.7,3,1.4,false);
  penthouse(A,M,0,0,YT+0.15,5,2.6,4,TL.OBX);
  return {top:YT+0.85,fl:nf,r};};
/* 143동. 캠퍼스맵 안뜰 사진과 연구센터 반대편 사진에서 두 개 층 높이의 유리 기단,
   그 위로 꺾이는 황갈색 수직 차양과 유리 연결통로를 확인했다. 크기·칸 간격은 추정.
   https://map.snu.ac.kr/web/facility_detail.action?inst_seq=166&convinType=Y */
SPEC["143"]=(A,b,P)=>{
  const levels=6,FH=4.30,Y=groundRange(P)[0]+.12,entry=P.reduce((best,p)=>
    Math.hypot(p[0]-155,p[1]-420)<Math.hypot(best[0]-155,best[1]-420)?p:best);
  const court=streetFace(P,[-.75,-.66]),base=Y+2*FH,top=Y+levels*FH;
  A.approach=court.n;A.back=streetFace(P,[.75,.66]).n;
  const r=slab(A,P,{nf:2,FH,Y,seed:143,tile:c=>c.e.L<5?TL.CPX:TL.GLASS});
  const upper=offsetPoly(P,.48);
  walls(A,upper,{Y0:Y,FH,f0:()=>2,f1:levels,seed:144,bay:3.1,
    tile:c=>c.e.L<4.5?TL.FINW:TL.GLC});
  capEave(A,upper,top,.18,.50);ring(A,upper,.22,base-.27,base+.13,base+.13,TL.CPX,W1,.10);
  for(let i=0;i<upper.length;i++){
    const a=upper[i],c=upper[(i+1)%upper.length],n=outN(a,c,upper),len=Math.hypot(c[0]-a[0],c[1]-a[1]);
    if(len<4.3)continue;
    const facingCourt=n[0]*court.n[0]+n[1]*court.n[1]>.18,
      at=(t,off)=>[a[0]+(c[0]-a[0])*t+n[0]*off,a[1]+(c[1]-a[1])*t+n[1]*off];
    const angle=Math.atan2(c[1]-a[1],c[0]-a[0]),count=Math.max(2,Math.round(len/(facingCourt?1.05:.89)));
    for(let k=0;k<count;k++){
      const bold=k%4===0;
      box(A,at((k+.5)/count,.24),base+.08,bold?.17:.105,top-base-.13,bold?.54:.36,angle,
        TL.WHITE,facingCourt?[.68,.43,.25]:[.64,.34,.23]);
    }
    for(let f=2;f<levels;f++)bar(A,at(0,.17),at(1,.17),Y+f*FH+.09,.54,.21,TL.CPX,[.85,.80,.75]);
    if(facingCourt)for(let k=1;k<count;k+=5)box(A,at(k/count,-.66),Y,.55,2*FH,.58,angle,TL.CPX);
  }
  // The bridge leaves the bend of 143 and meets the 20/21 junction. Keep the
  // courtyard open beneath the deck; the aerial and street pictures show its roof and sides.
  const landing=[136.9,407.6],dx=landing[0]-entry[0],dz=landing[1]-entry[1],L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L;
  const bridge=(t,d)=>[entry[0]+dx*t+nx*d,entry[1]+dz*t+nz*d],deck=Y+FH+.42,ceiling=deck+3.1;
  for(const off of [-1.35,1.35]){
    bar(A,bridge(0,off),bridge(1,off),deck,.13,2.96,TL.GLC,[.79,.86,.85]);
    for(let k=0;k<=8;k++)box(A,bridge(k/8,off),deck,.09,2.97,.12,Math.atan2(dz,dx),TL.WHITE);
    bar(A,bridge(0,off),bridge(1,off),deck+.89,.14,.12,TL.WHITE);
  }
  bar(A,entry,landing,deck-.32,2.92,.35,TL.WHITE);bar(A,entry,landing,ceiling-.10,2.95,.19,TL.CPX);
  sign(A,"143",court.point(.87,.83),court.n,base-.95,1.1);
  return {top:top+.50,fl:levels,r};
};

/* 46동 천문대(자연대 천문관측소): 숲 속 2층 흰 콘크리트 평지붕 건물, 옥상 큰 은색 관측 돔(받침 원통 위)과 작은 돔, 옥상 난간 */
SPEC["46"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=2;
  const r=slab(A,P,{nf,FH,seed:46,M,tile:c=>c.f<=0?TL.STONEW:TL.WBAND});const YT=r.Y+nf*FH;
  capEave(A,P,YT,0.35,0.55);rail(A,P,0.15,YT+0.55,1.0,1.6,TL.DARK,[1.4,1.4,1.4]);
  const Rb=Math.min(4.6,M.wid*0.42),Rs=Math.min(2.6,M.wid*0.26);
  const cb=M.at(M.len/2-Rb-0.8,0),cs=M.at(-M.len/2+Rs+1.2,ls*0.5);
  drum(A,cb,YT+0.2,YT+2.0,Rb+0.25,TL.WHITE);ring(A,[...Array(20)].map((_,i)=>[cb[0]+Math.cos(i/20*6.283)*(Rb+0.25),cb[1]+Math.sin(i/20*6.283)*(Rb+0.25)]),0.25,YT+2.0,YT+2.25,YT+2.25,TL.WHITE,W1,0.05);
  dome(A,cb,YT+2.25,Rb,TL.DOME);
  drum(A,cs,YT+0.2,YT+1.2,Rs+0.15,TL.WHITE,20);dome(A,cs,YT+1.2,Rs,TL.DOME,20,6);
  box(A,M.at(-M.len*0.05,-ls*1.5),YT+0.25,4,2.6,3,M.ry,TL.WHITE);
  sign(A,"46",M.at(-M.len/2+1.5,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.4,1.0);
  return {top:YT+2.25+Rb,fl:nf,r};};
/* 65동 교수회관: 아래층 거친 회색 석재 + 위 2개 층 갈색 벽돌 허리벽과 짙은 유리 띠, 위층 내민 처마 */
SPEC["65"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=5.95,nf=2;
  const r=slab(A,P,{nf:1,FH,seed:65,M,tile:c=>c.f<0?TL.STONE:c.e.L>20?TL.STONEW:TL.STONE});
  const YT=r.Y+nf*FH,ledge=r.Y+FH;
  // The garden elevation is a low stone gallery under a deep charcoal fascia.
  // Above it the red, mostly blind function rooms pull back from the perimeter.
  capParapet(A,P,ledge-.66,.62,TL.DARK,[1.35,1.35,1.4],TL.DARK);
  const main=[[230.5,465.8],[253.9,491.4],[274.9,473.3],[251.7,448.0]];
  walls(A,main,{Y0:ledge,FH:FH-.7,fmin:0,f1:1,seed:651,tile:c=>c.e.n[0]<-.55?TL.RED:TL.BRG},M);
  capParapet(A,main,YT-.7,.45,TL.DARK,W1,TL.DARK);
  for(const [x,z] of [[255.4,487.3],[263.1,480.7]]){
    box(A,[x,z],ledge+.1,5.8,FH+.5,5.3,-.72,TL.RED);
    box(A,[x,z],YT+.60,6,.14,5.5,-.72,TL.DARK);
  }
  const garden=streetFace(P,[-.73,.68]);
  for(let i=1;i<=7;i++){
    const q=garden.point(i/8,.5);
    box(A,q,r.Y,.45,FH-.64,.5,M.ry,TL.STONE);
  }
  const marker=garden.point(.26,2.25),ground=gh(...marker);
  box(A,marker,ground-.10,.67,2.64,.15,garden.angle,TL.DARK);
  CampusInscriptions.place(A,"65-stone",garden.point(.26,2.33),garden.n,ground+.02,.65,2.50);
  return {top:YT+0.7,fl:nf,r};};
/* 66동 학군단: 짙은 붉은 벽돌 3층 상자, 가운데 흰 판 캐노피 두 장(2층 발코니 난간)과 흰 기둥 두 개, 유리문 */
SPEC["66"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.7,nf=3;const tn=[0.86,0.82,0.8];
  const r=slab(A,P,{nf,FH,seed:66,M,tint:tn,tile:c=>{if(c.side===ls&&c.e.L>12&&Math.abs(c.s)<3.2)return c.f===0?TL.GLASS:TL.RBW;if(c.e.L>12&&c.k%3===1&&c.f>=0)return TL.RB;return TL.RBX;}});
  const YT=r.Y+nf*FH;capParapet(A,P,YT,0.8,TL.RBX,tn,TL.WHITE);
  const o=ls*(M.wid/2+1.4);box(A,M.at(0,o),r.Y+FH-0.2,7.2,0.35,2.8,M.ry,TL.WHITE);box(A,M.at(0,o),r.Y+2*FH+0.2,7.6,0.45,2.8,M.ry,TL.WHITE);
  for(const ds of [-3.1,3.1]){const q=M.at(ds,ls*(M.wid/2+2.5));box(A,q,gh(q[0],q[1])-0.2,0.35,r.Y+FH-gh(q[0],q[1])+0.2,0.35,M.ry,TL.WHITE);}
  bar(A,M.at(-3.5,ls*(M.wid/2+2.7)),M.at(3.5,ls*(M.wid/2+2.7)),r.Y+FH+0.15,0.05,0.9,TL.DARK,[1.4,1.4,1.4]);
  steps(A,M,0,ls,5,r.Y,3);sign(A,"66",M.at(M.len/2-1.6,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.4,1.0);
  return {top:YT+0.95,fl:nf,r};};
/* 69동. 2026-08 카카오 1213022513 서쪽 계단과 입면, 1213022452 북쪽 계단실,
   서울대 총장단 방문 사진 2614의 현관. 진입용 도로 노드는 원래 위치를 쓴다. */
SPEC["69"]=(A,b,P)=>{
  const M=frame(P),face=streetFace(P,[-1,0]),FH=4.89,nf=7;
  const r=slab(A,P,{nf,FH,seed:69,M,tile:c=>{
    if(c.e.L>20&&face.front(c.e)){
      if(c.f===0||c.f===5||c.f===6||c.f>=2&&face.u(c.md)>.82)return TL.GLC;
      return TL.RBX;
    }
    if(c.e.L<10)return TL.TERRAX;
    return c.k%4===3?TL.TERRAX:TL.TERRA;
  }});
  const YT=r.Y+nf*FH;
  capEave(A,P,YT,.40,.70);
  for(let f=1;f<5;f++)box(A,face.point(.50,.08),r.Y+f*FH-.13,face.length,.20,.20,face.angle,TL.WHITE);
  for(let k=0;k<4;k++){
    const u=.035+(k+.5)*.93/4,w=face.length*.201;
    box(A,face.point(u,.23),r.Y+FH*.70,w,FH*1.10,.50,face.angle,TL.CPX);
    box(A,face.point(u,.34),r.Y+FH*.70,w,.16,.73,face.angle,TL.WHITE);
  }
  for(let i=0;i<22;i++){
    const y=r.Y+5.02*FH+i*.34;
    box(A,face.point(.50,.29),y,face.length-.52,.145,.57,face.angle,TL.CPX);
  }
  for(const u of [.035,.29,.52,.75,.965]){
    box(A,face.point(u,.14),r.Y+5*FH,.1,1.62*FH,.28,face.angle,TL.WHITE);
  }
  box(A,face.point(.5,.12),YT-1.56,face.length,1.58,.30,face.angle,TL.RBX);
  sign(A,"69",face.point(.075,.29),face.n,YT-1.33,1.12,.91);
  penthouse(A,M,-M.len*.2,0,YT+.25,6,3,5,TL.TERRAX);
  // 위 진입차도의 포장 끝에서 기존 현관 문턱까지 경사진 벽돌 보도를 잇는다.
  const door=A.accessDoor;
  if(door){
    const strips=12,reach=3.76,half=1.65;
    const vertex=(side,index)=>{
      const depth=.33+reach*index/strips,q=door.position(side*half,depth);
      const road=window.Roads?.surfaceH||gh;
      const y=index===0?door.base-.014:road(...q)+.035;
      return [q[0],y,q[1],0,1,0,...tileUV(TL.STONE,(side+1)/2,index/strips),
        (1799*NT+TL.STONE+.5)/NT,.5,.86,.84,.81];
    };
    for(let i=0;i<strips;i++)quad(A,vertex(-1,i),vertex(1,i),vertex(1,i+1),vertex(-1,i+1));
  }
  return {top:YT+.70,fl:nf,r};
};
/* 139동 공동기기원: 밝은 회색 금속 패널 4층, 드문 창, 모서리 유리 계단탑(지붕 위로 솟음), 안테나 */
SPEC["139"]=(A,b,P)=>{
  const M=frame(P),court=streetFace(P,[0,-1]),nf=4,FH=5.1;
  // In the north panorama the pavement meets the second floor. The three
  // upper window centres are about 5.1 m apart when projected onto this wall.
  // The intervening spandrels and parapet are not additional occupied floors.
  const courtFloor=gh(268.2,700)+.12;
  A.approach=court.n;
  const r=slab(A,P,{Y:courtFloor-FH,nf,FH,seed:139,M,tile:c=>{
    if(c.f<0)return TL.CPX;
    if(c.e.i===court.i)return c.f===0?TL.CPX:-1;
    if(c.e.n[1]<-.82&&c.e.L>9)return TL.CPW;
    return c.k%2?TL.CPW:TL.CPX;
  }});
  // The metal cap and wall above the top openings are measured to the
  // photographic skyline. The register does not identify the yard datum.
  const parapet=.60,YT=r.YT+1.81,headroom=3.45,towerTop=YT+headroom+parapet;
  walls(A,P,{Y0:r.YT,FH:YT-r.YT,fmin:0,f1:1,seed:139,tile:()=>TL.CPX},null);
  capParapet(A,P,YT,parapet,TL.CPX,W1,TL.CPX);

  // Five wide lab windows per row. The right-hand light has a pale upper
  // panel and a small opening sash below. Keep the glass recessed at all LODs.
  const bays=5,bay=court.length/bays,lightWidth=3.02,sill=1.70,head=3.40;
  const halfTile=lightWidth*BAYM/(2*bay);
  const layout={rects:[[BAYM/2-halfTile,sill*BAYM/FH,BAYM/2+halfTile,head*BAYM/FH]],wall:TL.CPX};
  for(let f=0;f<3;f++){
    const y=courtFloor+f*FH;
    for(let k=0;k<bays;k++){
      const low=k/bays,high=(k+1)/bays;
      sculptScienceCell(A,court.point(low),court.point(high),court.n,y,y+FH,y,FH,
        TL.CPW,139*7+k,f+1,W1,SH(court.n),layout);
      const width=lightWidth*.40-.075,upper=(low+high)/2+lightWidth*.30/court.length;
      box(A,court.point(upper,-.126),y+sill+.77,width,head-sill-.81,.049,court.angle,TL.WHITE,[.88,.91,.93]);
    }
  }
  // Glass stair on the parking court. Its front appears at the left edge of
  // Naver TUPcFQqeGmZjfihHGJDBWg and in Kakao panoramas 1212892180 / 1212892178.
  const normal=[-.35,-.937],along=[.937,-.35],angle=Math.atan2(along[1],along[0]);
  const at=(u,back)=>[282.9+u*along[0]-back*normal[0],706.7+u*along[1]-back*normal[1]];
  const tower=[at(-1.52,0),at(1.52,0),at(1.52,4.7),at(-1.52,4.7)];
  const stairTile=c=>c.e.i===0?TL.GLC:TL.CPX;
  walls(A,tower,{Y0:r.Y,FH,fmin:r.fmin,f1:nf,tile:stairTile,seed:1391},null);
  walls(A,tower,{Y0:r.YT,FH:YT-r.YT+headroom,fmin:0,f1:1,tile:stairTile,seed:1391},null);
  capParapet(A,tower,YT+headroom,parapet,TL.CPX,W1,TL.CPX);
  for(const u of [-1.48,0,1.48])box(A,at(u,-.035),r.Y,.072,towerTop-r.Y,.076,angle,TL.CPX);
  box(A,at(0,2.45),towerTop,.12,5,.12,angle,TL.DARK,[1.3,1.3,1.3]);
  sign(A,"139",[291.72,706.52],normal,YT-1.42,1.25);
  for(const x of [267.0,271.2,275.3]){
    const q=[x,710.54],bottom=gh(...q)+1.05;
    box(A,q,bottom,.105,YT-bottom-.23,.115,0,TL.CPX);
  }
  instrumentYard(A);
  return {top:towerTop,fl:nf,r};};
// North service yard in the September 2025 Naver and July 2026 Kakao views.
// The white liquid-nitrogen vessel stands off the wall, behind a green mesh gate.
function instrumentYard(A){
  const cx=264.4,cz=707.0,radius=1.32;
  const x0=260.9,x1=269.1,z0=704.1,z1=709.0;
  const corners=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  const low=Math.min(...corners.map(p=>gh(...p))),pad=Math.max(...corners.map(p=>gh(...p)))+.12;
  // The parking apron follows the playing surface. Only the equipment plinth is level.
  const yardVertex=(u,w)=>{
    const ground=Math.max(gh(u,w),window.Roads?.surfaceH?.(u,w)??-Infinity,G.hAt(u,w));
    return [u,ground+.095,w,0,1,0,...tileUV(TL.ROOF,.28+.10*(u%4),.33+.08*(w%4)),(1799*NT+TL.ROOF+.5)/NT,.5,.72,.67,.61];
  };
  for(let x=254;x<280;x++)for(let z=693;z<710;z++)
    quad(A,yardVertex(x,z),yardVertex(x+1,z),yardVertex(x+1,z+1),yardVertex(x,z+1));
  // The narrow western passage runs between the mapped footprints of 139 and 141
  // and meets the existing service road. Sample its two edges on the same grade.
  const passage=[[254.05,706.72,709.96],[250,707.95,711.23],[244,709.12,712.28],[238,709.82,713.12],[235.1,711.90,714.65]];
  for(let i=1;i<passage.length;i++){
    const a=passage[i-1],b=passage[i],steps=Math.ceil(a[0]-b[0]);
    const edge=(t,j)=>yardVertex(a[0]+(b[0]-a[0])*t,a[j]+(b[j]-a[j])*t);
    for(let k=0;k<steps;k++)quad(A,edge(k/steps,1),edge((k+1)/steps,1),edge((k+1)/steps,2),edge(k/steps,2));
  }
  box(A,[(x0+x1)/2,(z0+z1)/2],low-.12,x1-x0+.27,pad-low+.12,z1-z0+.27,0,TL.STONE);
  // In the straight-on panorama the white shell is just over four diameters
  // tall. Its crown projects near the upper window heads, below the coping.
  const tankProfile=[[0,.24],[.72,.29],[1.12,.41],[1.29,.61],[radius,.87],
    [radius,10.79],[1.29,10.96],[1.12,11.14],[.72,11.28],[0,11.34]];
  const shell=new T.LatheGeometry(tankProfile.map(([r,y])=>new T.Vector2(r,y)),32);
  const positions=shell.attributes.position,normals=shell.attributes.normal;
  const v=i=>[cx+positions.getX(i),pad+positions.getY(i),cz+positions.getZ(i),
    normals.getX(i),normals.getY(i),normals.getZ(i),...tileUV(TL.WHITE,.48,.50),(1799*NT+TL.WHITE+.5)/NT,.5,1,1,1];
  for(let i=0;i<shell.index.count;i+=3)tri(A,v(shell.index.getX(i)),v(shell.index.getX(i+1)),v(shell.index.getX(i+2)));
  shell.dispose();
  for(const h of [.87,3.40,5.96,8.54,10.79])drum(A,[cx,cz],pad+h,pad+h+.024,radius+.012,TL.WHITE,32);
  for(let j=0;j<4;j++){
    const a=(j-1.5)*.405,n=[-Math.sin(a),-Math.cos(a)];
    CampusInscriptions.place(A,"139-tank-"+j,[cx+n[0]*radius,cz+n[1]*radius],n,pad+8.36,.54,.55);
  }
  CampusInscriptions.place(A,"139-tank-plate",[cx,cz-radius],[0,-1],pad+10.10,.95,.38);
  box(A,[cx,cz-radius],pad+2.0,.76,.50,.19,0,TL.CPX);
  CampusInscriptions.place(A,"139-dials",[cx,cz-radius-.10],[0,-1],pad+2.08,.64,.30);
  for(const dx of [-.72,.72])box(A,[cx+dx,cz],pad,.17,1.36,.28,0,TL.CPX);
  // The narrow finned vaporizer is on the viewer's left, alongside the cabinet.
  for(let j=0;j<6;j++){
    const x=cx+1.83+j*.19,z=cz-.05;
    drum(A,[x,z],pad+.28,pad+3.96,.059,TL.CPX,8);
    box(A,[x,z],pad+.68,.058,3.12,.53,0,TL.WHITE,[.79,.82,.82]);
  }
  for(const h of [.44,3.82])box(A,[cx+2.3,cz-.05],pad+h,1.20,.14,.36,0,TL.CPX);
  box(A,[cx-2.57,cz+.22],pad,.95,1.66,.78,0,TL.CPX);
  for(const dx of [-.48,.22]){
    const x=cx+dx;drum(A,[x,cz-.84],pad+.33,pad+1.54,.105,TL.WHITE,12);
    bar(A,[x,cz-.85],[x,cz-1.47],pad+.46,.14,.14,TL.CPX);
  }
  const green=[.105,.39,.23],wire=[.16,.40,.28],height=1.64;
  function panel(a,b,gate=false){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const posts=Math.max(1,Math.ceil(len/2.15)),strands=Math.round(len/.165);
    const at=t=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
    for(let i=0;i<posts;i++)box(A,at(i/posts),pad,.077,height+.10,.077,angle,TL.WHITE,green);
    for(const h of [.12,height-.035])bar(A,a,b,pad+h,.052,.052,TL.WHITE,green);
    for(let i=1;i<strands;i++)box(A,at(i/strands),pad+.12,.014,height-.14,.017,angle,TL.WHITE,wire);
    for(let h=.34;h<height;h+=.21)bar(A,a,b,pad+h,.016,.016,TL.WHITE,wire);
    if(gate)box(A,at(.80),pad+.78,.18,.047,.09,angle,TL.DARK);
  }
  panel(corners[0],[265.1,z0]);panel([265.1,z0],[266.62,z0],true);panel([266.62,z0],corners[1]);
  for(let j=1;j<4;j++)panel(corners[j],corners[(j+1)%4]);
  for(const [x,w,y] of [[261.4,.58,.24],[263.0,.56,.99],[265.88,.61,.92],[268.30,.48,1.01]])
    box(A,[x,z0-.058],pad+y,w,.28,.028,0,TL.WHITE);
}
/* 139-1동 기초과학공동기기원: 밝은 회색 금속 패널 3층 상자, 한쪽 끝 유리 로비와 짙은 처마, 옥상 안테나 */
SPEC["139-1"]=(A,b,P)=>{
  const F=streetFace(P,[.87,.48]),M=frame(P),FH=5.18,nf=2;
  A.approach=F.n;
  const r=slab(A,P,{nf,FH,seed:1391,M,tile:c=>{
    if(c.f<0)return TL.CPX;
    if(F.front(c.e)&&c.f===0)return TL.GLASS;
    return c.f===1&&c.k%3!==2?TL.CPW:TL.CPX;
  }});
  const top=r.Y+nf*FH;capParapet(A,P,top,.5,TL.CPX,W1,TL.CPX);
  const access=F.point(.54,1.35),entryY=Math.max(r.Y,gh(...access),window.Roads?.surfaceH?.(...access)||0)+.10;
  const canopyY=Math.max(r.Y+FH-.22,entryY+2.75);
  facadeBand(A,F,.11,.99,canopyY,.36,2.4,.90,TL.DARK,[1.20,1.20,1.20]);
  for(const t of [.12,.36,.62,.94]){const q=F.point(t,.97),base=Math.min(entryY,gh(...q))-.16;
    box(A,q,base,.24,canopyY-base,.30,F.angle,TL.CPX);}
  box(A,F.point(.54,.095),entryY,2.50,2.47,.16,F.angle,TL.GLC);
  for(const x of [-1.22,0,1.22])box(A,F.point(.54+x/F.length,.19),entryY,.065,2.47,.06,F.angle,TL.DARK);
  sign(A,"139-1",F.point(.88,.04),F.n,top-1.52,1);
  return {top:top+.65,fl:nf,r};};

/* 45동 천문대(옛 천문 교육 동): 베이지 노출 콘크리트 3층, 1층 쇠창살 창, 가운데 탑(좁은 세로 유리), 입구 위 두꺼운 콘크리트 차양과 계단 */
SPEC["45"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=3;
  const r=slab(A,P,{nf,FH,seed:45,M,tile:c=>c.f<=0?(c.k%2?TL.CONCW:TL.CONC):(c.k%3===1?TL.CONCW:TL.CONC)});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.8,TL.CONC,W1,TL.CONC);
  const TP=blockPoly(M,M.len*0.18,6,ls,1.6,2);walls(A,TP,{Y0:r.Y,FH,fmin:r.fmin,f1:nf+1,tile:c=>(c.e.L<7&&c.f>=1)?TL.DG:TL.CONC,seed:451},null);capParapet(A,TP,YT+FH,0.6,TL.CONC,W1,TL.CONC);
  const cq=M.at(-M.len*0.05,ls*(M.wid/2+1.6));box(A,cq,r.Y+3.3,6.5,0.9,3.2,M.ry,TL.CONC);steps(A,M,-M.len*0.05,ls,5.5,r.Y,4);
  const front=streetFace(P,[M.ay[0]*ls,M.ay[1]*ls]),q=front.point(.32,3.94),floor=gh(...q);
  for(const side of [-.95,.95])box(A,[q[0]+front.right[0]*side,q[1]+front.right[1]*side],floor-.06,.06,1.54,.07,front.angle,TL.DARK);
  box(A,q,floor+.49,1.96,1.02,.06,front.angle,TL.DARK);
  CampusInscriptions.place(A,"45-board",front.point(.32,3.983),front.n,floor+.5,1.93,1.0);
  return {top:YT+FH+0.75,fl:nf,r};};
// Recessed windows on the measured road-facing bays of the two observatories.
function observatoryOpening(A,face,from,to,offset,y,height,tile,opening){
  const width=(to-from)*face.length,uvGlass=TL.GLC;
  const emit=(kind,verts,normal)=>{
    const panel=kind==="wall",glass=kind==="glass",mat=panel?tile:glass?uvGlass:TL.CPX;
    const n=[face.right[0]*normal[0]+face.n[0]*normal[2],normal[1],face.right[1]*normal[0]+face.n[1]*normal[2]];
    const vs=verts.map(([x,h,z])=>{
      const q=face.point(from+x/face.length,offset+z),uv=tileUV(mat,glass?.43+.12*x/width:x/width,glass?.38+.18*h/height:h/height);
      const shade=kind==="reveal"?.73:glass?.86:.97;
      return [q[0],y+h,q[1],...n,...uv,(1730*NT+mat+.52)/NT,.50,shade,shade,shade];
    });
    quad(A,...vs);
  };
  FacadeOpening.surround(emit,width,height,opening);FacadeOpening.write(emit,opening);
}
// 47동 기상관측소: 3층이며 1층은 동쪽 주차면과 같은 단에 놓인다.
SPEC["47"]=(A,b,P)=>{
  const M=frame(P),front=streetFace(P,[1,-.08]),road=front.point(.48,2.1),FH=3.32,nf=3;
  const y=(window.Roads?.surfaceH?.(...road)??gh(...road))+.12;
  A.approach=front.n;
  const r=slab(A,P,{nf,FH,Y:y,seed:47,M,skip:(e)=>front.front(e),tile:c=>c.f<0?TL.CONC:c.e.L<15?TL.WHITE:c.f===0?TL.GLASS:TL.WBAND});
  const top=y+nf*FH;
  capParapet(A,P,top,.63,TL.WHITE,W1);
  // The south concrete end, recessed ground-floor entrance and northern stair tower are distinct.
  facadeBand(A,front,0,.14,y-.20,top-y+.52,.42,-.10,TL.CONC);
  facadeBand(A,front,.14,.77,y,FH, .31,-.83,TL.GLASS);
  facadeBand(A,front,.36,.49,y,FH,.55,-.48,TL.WHITE);
  for(const u of [.16,.44,.75])box(A,front.point(u,.27),y-.12,.37,FH+.20,.49,front.angle,TL.WHITE);
  for(const u of [.56,.66])observatoryOpening(A,front,u-.054,u+.054,-.44,y,FH,TL.WHITE,{left:.08,right:front.length*.108-.08,bottom:.09,top:FH-.18,depth:.18,frame:.065,verticals:[.50],horizontals:[.76]});
  for(let f=1;f<nf;f++){
    const base=y+f*FH;
    // The two glazed levels wrap around the southern corner of the projected box.
    facadeBand(A,front,.14,.77,base,FH,.85,-.11,TL.WHITE);
    for(let bay=0;bay<4;bay++){
      const from=.14+bay*.1575,to=from+.1575,w=(to-from)*front.length;
      observatoryOpening(A,front,from,to,.65,base,FH,TL.WHITE,{left:.075,right:w-.075,bottom:.65,top:FH-.39,depth:.18,frame:.065,verticals:[.43,.56],horizontals:[.78]});
    }
    for(const side of [.14,.77]){
      const wing=front.point(side,.25);box(A,wing,base+.63,.078,2.35,.84,front.angle,TL.GLC,W1,true);
    }
    facadeBand(A,front,.137,.775,base-.07,.16,1.02,.18,TL.WHITE);
  }
  facadeBand(A,front,.772,.91,y-.18,top-y+1.02,.52,.08,TL.CONC);
  sign(A,"47",front.point(.853,.36),front.n,top-.78,1.03,.83);
  facadeBand(A,front,.91,1,y+.05,top-y-.18,.40,-.05,TL.DARK);
  for(let i=0;i<32;i++)facadeBand(A,front,.909,.995,y+.20+i*.30,.046,.31,.16,TL.DARK,[1.35,1.35,1.35]);
  // Two outdoor HVAC fans beside the column at the southern end.
  for(const u of [.042,.105]){
    box(A,front.point(u,.24),y+1.21,1.12,.75,.49,front.angle,TL.WHITE);
    const fan=(angle,radius,depth,tile)=>{
      const q=front.point(u+Math.cos(angle)*radius/front.length,depth),uv=tileUV(tile,.50,.50);
      return [q[0],y+1.59+Math.sin(angle)*radius,q[1],front.n[0],0,front.n[1],...uv,(1741*NT+tile+.50)/NT,.5,.88,.88,.88];
    };
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12,c=(j+1)*Math.PI/12;
      tri(A,fan(0,0,.509,TL.DARK),fan(a,.23,.509,TL.DARK),fan(c,.23,.509,TL.DARK));
      quad(A,fan(a,.242,.518,TL.CPX),fan(c,.242,.518,TL.CPX),fan(c,.223,.518,TL.CPX),fan(a,.223,.518,TL.CPX));
      if(j%3===0)quad(A,fan(a,.045,.521,TL.CPX),fan(a+.085,.045,.521,TL.CPX),fan(c,.22,.521,TL.CPX),fan(c-.065,.22,.521,TL.CPX));
    }
  }
  const mast=M.at(M.len*.35,0);box(A,mast,top+.15,.09,2.4,.09,M.ry,TL.DARK);
  return {top:top+.85,fl:nf,r};
};
/* 48동 지진관측소: 크림 미장 단층, 붉은 창틀, 얇은 처마 평지붕, 가운데 들인 입구 위 흰 판 차양과 넓은 계단 */
SPEC["48"]=(A,b,P)=>{
  // The lab photograph shows four red sashes, a recessed glazed entrance and
  // a single post under the outside corner of the folded entrance canopy.
  // https://seismo.snu.ac.kr/facilities.html
  const shell=[b.p[0],...b.p.slice(4)],front=streetFace(shell,[-1,.20]),FH=4.57;
  const r=slab(A,shell,{nf:1,FH,seed:48,skip:e=>front.front(e),tile:c=>c.k%3?TL.STUCX:TL.STUC});
  const y=r.Y,top=y+FH;A.approach=front.n;
  for(let i=0;i<5;i++){
    const a=front.point(i/5),c=front.point((i+1)/5),base=i===2?y+.65:y;
    const head=i===2?y+3.14:top;
    if(i===2){facadeBand(A,front,.4,.6,y,.65,.28,-.13,TL.STUCX);
      facadeBand(A,front,.4,.6,head,top-head,.28,-.13,TL.STUCX);}
    cell(A,a,c,front.n,base,head,base,head-base,i===2?TL.GLC:TL.STUC,480+i,0,W1,1);
  }
  capParapet(A,shell,top,.54,TL.STUCX,W1,TL.DARK);
  const canopy=[front.point(.25),front.point(.53,3.08),front.point(.77)];
  ring(A,canopy,.025,y+3.34,top+.56,top+.45,TL.STUCX,W1,.08);roof(A,canopy,top+.48,TL.ROOF);
  box(A,front.point(.53,2.91),y+.58,.27,2.8,.29,front.angle,TL.STUCX);
  for(let i=0;i<5;i++){
    const btm=y-.07+i*.145,d=3.72-i*.31,tread=[front.point(.245),front.point(.25,d-.60),front.point(.53,d),front.point(.77,d-.60),front.point(.775)];
    ring(A,tread,.02,btm,btm+.155,btm+.15,TL.STONE,W1,.05);roof(A,tread,btm+.155,TL.STONE);
  }
  CampusInscriptions.place(A,"48-plate",front.point(.626,.055),front.n,y+1.81,.62,.40);
  return {top:top+.68,fl:1,r};
};
/* 48-1 전파천문대. 동쪽 접근로에는 창이 깊게 들린 긴 날개와 북쪽의 낮은 슬릿창·차양이 이어진다. */
SPEC["48-1"]=(A,b,P)=>{
  const M=frame(P),front=streetFace(P,[1,-.14]),FH=4.31,nf=1,door=.576;
  const approach=front.point(door,1.8),y=(window.Roads?.surfaceH?.(...approach)??gh(...approach))+.49;
  const rear=P.filter(p=>(p[0]-front.center[0])*front.n[0]+(p[1]-front.center[1])*front.n[1]<-3).sort((a,b)=>front.u(b)-front.u(a));
  const shell=[front.point(0,.37),front.point(.412,.37),front.point(.412,-1.18),front.point(1,-1.18),...rear];
  const r=slab(A,shell,{nf,FH,Y:y,seed:481,M,skip:e=>e.n[0]*front.n[0]+e.n[1]*front.n[1]>.93,tile:c=>c.f<0?TL.RBX:c.k%2?TL.RB:TL.RBX});const top=y+FH;
  A.approach=front.n;
  capParapet(A,shell,top,.43,TL.RBX,W1,TL.WHITE);
  // Extend the brick plinth down to the local side grade, and drape the paved
  // approach over that grade so the lowest stair lands on the lane.
  for(let i=0;i<24;i++){
    const from=i/24,to=(i+1)/24,offset=(from+to)*.5<.412?.37:-1.18,q=front.point((from+to)*.5,offset);
    const low=Math.min(gh(...q)-.54,y-.15);
    facadeBand(A,front,from,to,low,y-low+.01,.18,offset-.083,TL.RBX);
  }
  for(let i=0;i<19;i++)for(let j=0;j<6;j++){
    const u0=i/16,u1=(i+1)/16,d0=j*1.25-1.1,d1=d0+1.25;
    const vertex=(u,d)=>{const q=front.point(u,d),v=tileUV(TL.CONC,.35+u*.12,.27+d*.016);
      return [q[0],gh(...q)+.10,q[1],0,1,0,...v,(1739*NT+TL.CONC+.5)/NT,.5,.225,.23,.25];};
    quad(A,vertex(u0,d0),vertex(u1,d0),vertex(u1,d1),vertex(u0,d1));
  }
  // The flat registered envelope contains a short return between the two brick wings.
  for(let k=0;k<4;k++){
    const u=k*.103,to=u+.103,w=(to-u)*front.length;
    observatoryOpening(A,front,u,to,.37,y,FH,TL.RBX,{left:w*.26,right:w*.74,bottom:1.03,top:3.28,depth:.27,frame:.072,verticals:[.5],horizontals:[.72],sillProjection:.10});
    facadeBand(A,front,u+.020,to-.020,y+3.25,.19,.47,.57,TL.CONC);
    for(const jamb of [u+.023,to-.023])box(A,front.point(jamb,.54),y+1.03,.13,2.35,.38,front.angle,TL.CONC);
  }
  facadeBand(A,front,.414,.511,y,FH,.20,-1.18,TL.RBX);
  observatoryOpening(A,front,.511,.641,-1.18,y,FH,TL.RBX,{left:.08,right:front.length*.13-.08,bottom:.025,top:2.74,depth:.22,frame:.075,verticals:[.5],horizontals:[.75]});
  for(let k=0;k<2;k++){
    const u=.641+k*.1795,to=u+.1795,w=(to-u)*front.length;
    observatoryOpening(A,front,u,to,-1.18,y,FH,TL.RBX,{left:w*.20,right:w*.80,bottom:1.60,top:2.48,depth:.24,frame:.071,verticals:[.15,.30,.45,.60,.75,.90],horizontals:[],sillProjection:.13});
    facadeBand(A,front,u+.033,to-.033,y+2.48,.12,.36,-1.10,TL.WHITE);
  }
  for(let step=0;step<3;step++){
    const d=3.82-step*.33;
    box(A,front.point(door,-1.16+d/2),y-.49+.155*step,4.05,.165,d,front.angle,TL.STONE);
  }
  facadeBand(A,front,.475,.677,y+2.79,.55,3.65,.55,TL.WHITE);
  box(A,front.point(.666,2.28),y-.27,.34,3.20,.36,front.angle,TL.WHITE);
  for(let k=0;k<3;k++){
    const u=.687+.102*k,q=front.point(u,1.22);
    box(A,q,y-.42,front.length*.097,.89,1.02,front.angle,TL.RBX);
    box(A,q,y+.47,front.length*.098,.13,1.04,front.angle,TL.CONC);
  }
  return {top:top+.64,fl:nf,r};
};
/* 61동 기초교육원(학부대학): 연녹색 유리 커튼월 + 밝은 회색 석재 4층, 앞 2개 층 높이 회색 석재 문틀 매스와 유리 로비, 위 흰 퍼걸러 차양, 넓은 계단 */
SPEC["61"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=4.55,nf=3;
  const tile=c=>{if(c.f<0)return TL.STONE;if(c.e.L<12)return TL.SLIT;if(c.f===0)return TL.GLASS;return (c.k%4===0)?TL.SLIT:TL.GLC;};
  // The architect describes three occupied floors and a triangular open court.
  // Its position is visible from above, just south of the service penthouse.
  const court=[[229.6,248.5],[232.1,239.2],[240.9,242.8]];
  const r=slab(A,P,{nf,FH,seed:61,M,tile});const YT=r.Y+nf*FH;
  capParapet(A,P,YT,0.7,TL.WHITE,W1,TL.WHITE,[court]);
  walls(A,court,{Y0:r.Y,FH,fmin:0,f1:nf,tile:c=>c.k===0?TL.WHITE:TL.GLC,bay:3.1,seed:613,inward:true});
  ring(A,court,.12,YT,YT+.5,YT,TL.WHITE,W1,.2);
  roof(A,court,r.Y+.1,TL.STONE);
  const service=[236.5,236.6];
  box(A,service,YT+.15,12.1,2.05,5.3,.55,TL.CPX);
  box(A,service,YT+2.2,12.4,.18,5.6,.55,TL.WHITE);
  b.floorSource="설계 건축가 준공기록 지상 3층 및 학부대학 3층 로비 안내";
  // The entrance and the roof trellis are anchored to the same diagonal edge.
  const facade=streetFace(P,[-.84,-.54]),at=(u,d)=>facade.point(u,d);
  const portal=[at(.17,-.4),at(.61,-.4),at(.61,2.9),at(.17,2.9)];
  walls(A,portal,{Y0:r.Y,FH,fmin:r.fmin,f1:2,tile:c=>c.e.L>8?TL.GLASS:TL.STONEW,seed:611});
  capParapet(A,portal,r.Y+2*FH,.4,TL.WHITE,W1);
  const threshold=Math.max(r.Y,gh(...at(.39,3.8)))+.34,doorWidth=Math.min(5.3,facade.length*.27);
  for(const [left,right] of [[.17,.39-doorWidth/(2*facade.length)],[.39+doorWidth/(2*facade.length),.61]]){
    if(left<right)facadeBand(A,facade,left,right,threshold-.1,3.72,.51,2.91,TL.WHITE,[.87,.89,.89]);
  }
  box(A,at(.39,2.97),threshold,doorWidth,3.12,.13,facade.angle,TL.GLC);
  for(let i=0;i<=4;i++)box(A,at(.39+(i/4-.5)*doorWidth/facade.length,3.06),threshold,.075,3.15,.085,facade.angle,TL.WHITE);
  box(A,at(.39,3.06),threshold+2.33,doorWidth,.075,.085,facade.angle,TL.WHITE);
  facadeBand(A,facade,.17,.61,threshold+3.14,1.13,.63,2.93,TL.WHITE,[.89,.90,.89]);
  CampusInscriptions.place(A,"61-portal",at(.39,3.265),facade.n,threshold+3.50,Math.min(6.38,facade.length*.38),.46);
  for(let i=0;i<=10;i++){
    const u=.19+i*.05;bar(A,at(u,-2.1),at(u,.85),YT+1.78,.19,.26,TL.WHITE);
  }
  bar(A,at(.19,.85),at(.69,.85),YT+1.80,.32,.28,TL.WHITE);
  for(const u of [.19,.44,.69])box(A,at(u,-.23),YT+.15,.28,1.66,.28,facade.angle,TL.WHITE);
  for(let i=0;i<5;i++)facadeBand(A,facade,.20,.56,r.Y-.48+i*.11,.12,1.9-i*.3,3.05,TL.STONE);
  CampusInscriptions.place(A,"61-number",at(.78,.17),facade.n,YT+.065,1.14,.61);
  return {top:YT+2.38,fl:nf,r};};

/* ───────── b.mesh 바꿔 끼우기 ───────── */
function useMesh(b,geo,mat){if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=mat;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.natsci=1;m.updateMatrixWorld(true);return m;}
function nightK(){return G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;}

function* build(){
  gh=(window.Roads&&Roads.groundHeight&&!Roads.off)?Roads.groundHeight:G.hAt;
  const S=MOBILE?512:1024;const at=yield* atlas(S);const mask=nightMask();
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const MAT=new T.MeshStandardMaterial({color:"#ffffff",map:at.map,alphaTest:.22,roughness:1,metalness:1,roughnessMap:at.rm,metalnessMap:at.rm,vertexColors:true,
    emissive:0xffe2b8,emissiveMap:mask,emissiveIntensity:0,envMapIntensity:0.85});
  if(env())MAT.envMap=env();
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){MAT.envMap=em;MAT.needsUpdate=true;}});
  let patched=false;if(window.NightLights&&!NightLights.off){try{NightLights.patch(MAT,{kind:"lab",cells:[NT,1],base:1,seed:18});patched=!!MAT.userData.nlU;}catch(e){}}
  const meshes=[],levels=[];let tris=0,extraDetail=0;
  for(const d of API.list.slice()){
    yield;
    const b=G.BYDONG&&G.BYDONG.get(d)||G.B.find(o=>o.dong===d);if(!b||!b.mesh||!b.p||b.p.length<3){API.stats[d]="없음";continue;}
    try{const P=clean(b.p);const A=Acc();
      if(d==="46"&&window.ZoneEng?.owns(b))continue;
      const footprint=frame(P),side=lowSide(footprint);
      const surveyed=d==="26"||d==="28"?[0,1]:d==="20"?[-.7,-.7]:null;
      const toward=surveyed||footprint.ay.map(v=>v*side);
      A.approach=d!=="46"&&window.FacadeOpening?streetFace(P,toward).n:null;
      A.accessDoor=surveyedScienceDoor(d,P);
      A.openings=0;A.windowJobs=[];A.flat=Acc();NID=hash(+d.replace("-","")||7,3,5)*1000|0;const res=SPEC[d](A,b,P);
      if(A.accessDoor)scienceDoorLeaves(A,A.accessDoor);
      const permanent=A.indices.length,offset=A.p.length/3,jobs=A.windowJobs;
      for(const key of ["p","n","u","w","c"])for(const value of A.flat[key])A[key].push(value);
      for(const i of A.flat.indices)A.indices.push(offset+i);
      const geo=toGeo(A);
      yield* FacadeInstances.prepareSurface(geo,MAT);
      useMesh(b,geo,MAT);CampusInscriptions.mount(b.mesh,A);meshes.push(b.mesh);
      if(jobs.length){
        const radius=Math.hypot(b.bb[2]-b.bb[0],b.bb[3]-b.bb[1])/2;
        const distance=()=>Math.hypot(b.c[0]-G.camera.position.x,b.c[1]-G.camera.position.z)-radius;
        function* closeWindows(){
          const detail=Acc();detail.openings=0;
          for(const job of jobs){detail.approach=job[2];sculptScienceCell(detail,...job);yield;}
          jobs.length=0;
          return toGeo(detail);
        }
        levels.push(FacadeOpening.streamFacade(b,geo,permanent,MOBILE?75:125,distance,closeWindows,
          count=>{extraDetail+=count-API.stats[d].tris;API.stats[d].tris=count;API.stats.tris=tris+extraDetail;}));
      }
      b.fl=res.fl;b.ground=res.r.gmin;b.top=res.top;b.H=b.top-b.ground;b.h=b.top-res.r.Y;
      if(register[d]){b.fl=register[d][0];b.h=register[d][1]||b.h;b.floorSource="서울시 건축물대장 표제부";}if(b.labelS)b.labelS.position.y=b.top+5;
      const n=geo.index.count/3;tris+=n;API.stats[d]={Y:+res.r.Y.toFixed(1),fl:res.fl,top:+res.top.toFixed(1),tris:n,openings:A.openings,approach:A.approach};}
    catch(e){console.warn("[NATSCI]",d,e);API.stats[d]="오류 "+String(e&&e.message||e);}}
  // The ROTC wings share the ends of this elevated OSM footprint (way 436516329).
  // The flat roof is present in the aerial. The brick and window spacing follow
  // the adjacent wing in the July 2026 street photographs of Building 66.
  const link=API.owns("66")&&G.B.find(b=>G.D.b[b.i].osmWay===436516329);
  if(link){
    const P=clean(link.p),M=frame(P),A=Acc(),fh=3.15;
    const [minGrade,maxGrade]=groundRange(P);
    const firstFloor=API.stats["66"]?.Y;
    const floor=Math.max(maxGrade+3.3,Number.isFinite(firstFloor)?firstFloor+3.7:0);
    A.approach=window.FacadeOpening?M.ay:null;A.back=M.ay.map(t=>-t);A.openings=0;
    walls(A,P,{Y0:floor,FH:fh,fmin:0,f1:1,tile:c=>c.e.L>8?TL.RB:TL.RBX,
      tint:[.86,.82,.80],bay:3.55,seed:66},M);
    box(A,M.c,floor-.23,M.len+.12,.23,M.wid+.12,M.ry,TL.CONC);
    capParapet(A,P,floor+fh,.20,TL.RBX,[.86,.82,.80],TL.CPX);
    useMesh(link,toGeo(A),MAT);meshes.push(link.mesh);tris+=A.indices.length/3;
    link.ground=minGrade;link.top=floor+fh+.34;link.h=fh+.57;link.H=link.top-minGrade;
    API.stats.rotcPassage={underside:floor-.23,windows:A.openings};
  }
  API.stats.tris=tris+extraDetail;API.stats.tex=S;API.stats.night=patched?"NightLights":"emissive";API.stats.draws=meshes.length;
  const tick=()=>{try{MAT.emissiveIntensity=nightK()*1.1;
    for(const update of levels)update();
  }catch(err){}};setInterval(tick,300);tick();
  API.material=MAT;API.ready=true;console.log("[NATSCI]",JSON.stringify(API.stats));}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera&&(window.BUILDINGS?BUILDINGS.ready||n>300:true)){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("NATSCI",f,{dong:"24"}):f)(()=>{
      FacadeInstances.buildZone("NATSCI-exteriors",build(),API,true);
    }); /* 첫 화면 뒤 가까운 것부터 짓기(perf.js BuildQueue) */
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
