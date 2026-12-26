/* Gate 5, Kwanjeong Maru and Heritage Lounge form one continuous walk.
   https://lib.snu.ac.kr/about/floor-guide/central-lib-facility/kwanjeongbuilding/
   https://www.archivecenter.net/YTYA/archive/srch/ArchiveNewSrchView.do?i_id=124314
   The section on p.13 dates from before the renumbering. Its levels 100.50
   and 105.00 are today's floors 1 and 2. Runs on pp.20-21 are estimated from
   the 7.5 m grid. Steps, gallery and exhibits are reconstructions.
   https://friends.snu.ac.kr/?mod=document&page_id=113&uid=197
   https://www.snu.ac.kr/snunow/snu_story?bbsidx=121458&md=v
   The 2026 Heritage Lounge replaces the former Study Garden. Keep its room
   key and the optional game activity. The walk covers the paired tables,
   part of the study booths and the crossing in front of the old library.
   Lounge furniture, lights, partitions, floors and ceilings follow the completion
   photographs on the architect's page (2026). Notes: project/memory/gwanak-in-lib.md
   https://www.snunews.com/news/articleView.html?idxno=35065
   https://gubo.kr/project/대신파이낸셜그룹-서울대학교-헤리티지-라운지/ */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-studygarden"])return;
const {L}=PlayKit,pi=Math.PI;
const start=24.25,H=4.5,run=1.25,width=3.32,top=38,gate=17.7;
const rear=-8.5,front=11.85,left=-79,cross=-56.65,aisle=1.51;
const study=H+2.4,rest=H+2.7;
const bands=[-1.56,-.39,.53],bakeTop=8.4;
// Facing uphill, the stone stairs take the left side of the wooden seats.
// Each of the three flights rises 1.5 m. The two landings are level.
function level(x,z,smooth){
  if(x>=-start)return 0;
  if(x<=-top)return H;
  const d=(-x-start)/run,slot=Math.floor(d),row=slot%4;
  const y=Math.floor(slot/4)*1.5+row*.5;
  if(row===3)return y;
  if(smooth)return y+(d-slot)*.5;
  return y+(z<bands[row] ? .5 : (1+Math.floor((d-slot)*3))/6);
}
const base={id:"steps",n:L("계단 아래","Lower steps"),walk:"base",yaw:pi/2,pitch:-.19};
const landing={id:"up",n:L("마루 위","Upper steps"),walk:"top",yaw:pi/2,pitch:.05};
const lift={id:"lift",n:L("8층 열람실","Reading room 8F"),use:"lift"};
const roof={id:"roof",n:L("5층 옥상정원","Rooftop garden 5F"),use:"roof"};
const mainDoor={id:"heritage",n:L("본관 연결 통로","Main Library passage"),walk:"walk",yaw:pi,pitch:-.093};
const lower={id:"gate",n:L("5번 출입구","Gate 5"),walk:"exit",yaw:pi,pitch:.01};
const canopy={id:"canopy",n:L("나무 그늘","Canopy"),viewSpot:()=>"leaves",
  pos:[-39.86,H+1.36,-1.35],look:[-40.56,H+1.37,-2.69]};
const journal={id:"journal",n:L("노트 보기","Journal"),viewSpot:()=>"notebook",
  pos:[-39.39,H+1.259,-.25],look:[-40.083,H+.805,-.25]};
for(const lowerEntry of [true,false]){
  Rooms.register(lowerEntry?"gw-maru":"gw-studygarden",{
    dong:"62-1",floor:lowerEntry?1:2,first:true,batch:true,kits:["in-lib-lounge","in-lib","indoor-fix","indoor-door","indoor-floor"],icon:lowerEntry?"📚":"🌿",
    n:lowerEntry?L("관정마루","Kwanjeong Maru"):L("헤리티지 라운지","Heritage Lounge"),
    sub:lowerEntry?L("5번 출입구에서 관정마루를 지나 2층으로","From Gate 5 up the steps to Heritage Lounge"):
      L("2층 관악의 테이블과 빛의 길","Gwanak Table and Path of Light, 2F"),
    bounds:{x0:left,x1:7.45,z0:rear,z1:gate},h:2.4,far:110,level,
    light:"gw-studygarden",bake:{h:bakeTop,env:[-46,H+1.5,-5.2]},// 두 층은 한 장면이라 구운 빛도 하나다
    spawn:lowerEntry?{x:0,z:gate-1.91,cam:0,pitch:-.021}:{x:-38.86,z:.045,cam:pi/2,pitch:.032},
    passageSpawn:{x:cross,z:6.75,cam:0,pitch:.023},
    cams:lowerEntry?[base,landing,canopy,lift,journal,lower,roof,mainDoor]:[canopy,journal,base,lift,lower,landing,roof,mainDoor],
    build
  });
}
function* build(c){
  const {TH:T,scene,low,cyl,mat,panel,solid,partition,spot,tex,surf}=c;
  const garden=c.visitData.garden||(c.visitData.garden={lights:true,studied:false,recorded:false});
  const en=window.I18N?.lang==="en",hour=PlayKit.hour(),night=hour<6||hour>=19;
  const basic=(color,map=null,extra)=>new T.MeshBasicMaterial({color,map,toneMapped:false,...extra});
  const sides=[-1,1],no={cast:false},tau=2*pi;
  let seed=6212;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[rand()*a.length|0];
  // 바탕 재질. 마루는 붉은 나무와 밝은 돌, 라운지는 회베이지 바닥, 참나무 마루, 화강석 길 세 가지
  const deck=surf("oak",{c:0xa86c48,tint:1}),tile=surf("porcelain",{c:0xc8c9c5}),tread=surf("marble",{c:0xe5e2d8}),block=surf("stone",{c:0xcfd0cb}),sideWood=surf("wood-panel",{c:0x8d5c40});
  const seamless=surf("epoxy",{c:0xaea297}),oakFloor=surf("oak",{c:0xb48c64,tint:1}),granite=surf("granite",{c:0xcfcac1,s:.55}),plaster=surf("plaster",{c:0xefebe2}),gypsum=surf("paint",{c:0xd9cec2}),office=surf("ceil-600",{c:0xf1f0eb});
  const oakPanel=surf("wood-panel",{c:0xc3996b}),oldWall=surf("granite",{c:0xb09c82}),paint=surf("paint",{c:0xf0ede6});
  const warm=basic(0xfffcf0),lit=warm,slate=mat(0x201f1e),white=paint,paper=mat(0xfff4db);
  const brass=mat(0xaf8446,.39,{metalness:.21}),fern=mat(0x2d584d),bronze=mat(0x584833),beech=surf("wood-panel",{c:0xdcb387}),edge=sideWood,oak=oakPanel;
  const metal=mat(0xb0b8bb,.36,{metalness:.6}),dark=slate,frame=metal,iron=dark,trim=bronze,joint=bronze;
  for(const m of [block,sideWood,plaster,gypsum,office,oakPanel,oldWall,paint,beech])m.userData.surf=1;
  const clear=new T.MeshStandardMaterial({color:0xcfe3e0,roughness:.05,transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide});
  const W=-top-left;

  /* ── 큰 면은 재질마다 하나로 모은다 ── */
  const surfaces=new Map(),walk=new Set([deck,tile,tread,seamless,oakFloor,granite]);
  function quad(m,points){let a=surfaces.get(m);if(!a)surfaces.set(m,a={v:[],ix:[]});const i=a.v.length/3;for(const p of points)a.v.push(p[0],p[1],p[2]);a.ix.push(i,i+1,i+2,i,i+2,i+3);}
  function flat(m,x0,x1,z0,z1,y,down=false){const p=[[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]];quad(m,down?p.reverse():p);}
  // 세로 면: z0 에서 z1(또는 x0 에서 x1)로 가는 쪽의 왼손 편을 본다
  function side(m,x,z0,z1,y0,y1){quad(m,[[x,y0,z1],[x,y0,z0],[x,y1,z0],[x,y1,z1]]);}
  function longWall(m,x0,x1,z,y0,y1){quad(m,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]]);}
  // 돌리지 않은 상자도 벽과 같은 재질이면 그 메시에 넣어 그리기 호출을 줄인다
  function box(w,h,d,m,x,y,z,o){
    if(!m.userData.surf||walk.has(m)||o&&(o.ry||o.rx||o.rz||o.to))return c.box(w,h,d,m,x,y,z,o);
    const [a,b,e,f,g,k]=[x-w/2,x+w/2,y-h/2,y+h/2,z-d/2,z+d/2];
    quad(m,[[a,e,k],[b,e,k],[b,f,k],[a,f,k]]);quad(m,[[b,e,g],[a,e,g],[a,f,g],[b,f,g]]);quad(m,[[b,e,k],[b,e,g],[b,f,g],[b,f,k]]);quad(m,[[a,e,g],[a,e,k],[a,f,k],[a,f,g]]);quad(m,[[a,f,k],[b,f,k],[b,f,g],[a,f,g]]);quad(m,[[a,e,g],[b,e,g],[b,e,k],[a,e,k]]);
  }
  function finish(){
    for(const [m,a] of surfaces){
      const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(a.v,3));g.setIndex(a.ix);g.computeVertexNormals();
      const o=new T.Mesh(g,m);o.receiveShadow=!low;scene.add(o);if(walk.has(m))c.floor(o);
    }
  }
  // The path from the glass doors bends left into the 6.64 m wide hall.
  // Keep both adjacent wings out of navigation and shorten the camera boom
  // at the same boundaries. The two floors are never live as separate scenes.
  partition(-38,-2.85,width,gate);
  partition(left,-top,front,gate);
  partition(-top,7.45,rear,-width);
  flat(tile,-2.85,7.45,width,gate,0);flat(tile,-14,7.45,-width,width,0);flat(deck,-start,-14,-width,width,0);
  const pathL=cross-aisle,pathR=cross+aisle;
  flat(seamless,left,pathL,rear,3.3,H);flat(seamless,pathR,-top,rear,3.3,H);
  flat(oakFloor,left,pathL,3.3,8.95,H);flat(oakFloor,pathR,-top,3.3,8.95,H);
  flat(granite,pathL,pathR,rear,8.95,H);flat(granite,left,-top,8.95,front,H);
  flat(office,-top,-16,-width,width,H+3.28,true);flat(office,-16,7.45,-width,width,3.82,true);flat(office,-2.85,7.45,width,gate,3.82,true);
  longWall(block,-2.85,-16,width,0,3.82);longWall(block,-16,-top,width,0,H+3.28);
  side(block,-2.85,width,gate,0,3.82);side(block,7.45,gate,-width,0,3.82);longWall(block,-16,7.45,-width,0,3.82);
  side(block,-top,width,-width,study,H+3.28);side(paint,-top,-width,rear,H,study);side(paint,-top,8.95,width,H,rest);side(paint,left,rear,8.95,H,rest);
  longWall(paint,left,pathL,rear,H,study);longWall(paint,pathR,-top,rear,H,study);

  /* ── 관정마루: 나무 좌석과 돌계단 스물일곱 단 ── */
  const tactile=mat(0xe7b92f,.72);
  for(const [i,x] of [start-.39,top+.37].entries()){
    const y=i*H;
    box(.34,.01,5.08,tactile,-x,y+.005,.5,no);
    for(let j=0;j<84;j++)box(.27,.008,.022,tactile,-x,y+.014,-1.98+j*.06,no);
  }
  for(let slot=0;slot<11;slot++){
    const sideX=-start-slot*run,course=slot%4;
    const y=1.5*Math.floor(slot/4)+.5*course;
    if(course===3){flat(deck,sideX-run,sideX,-width,width,y);continue;}
    const end=bands[course];
    flat(deck,sideX-run,sideX,-width,end,y+.5);
    side(sideWood,sideX,-width,end,y,y+.5);
    box(.023,.035,end+width,edge,sideX+.006,y+.486,(end-width)/2,no);
    for(let j=0;j<3;j++){
      const x=sideX-j*run/3,low=y+j/6,high=y+(j+1)/6;
      flat(tread,sideX-(j+1)*run/3,x,end,width,high);
      side(tread,x,end,width,low,high);
      if(j<2)longWall(sideWood,x-run/3,x,end,high,y+.5);
      box(.02,.012,width-end,slate,x-.012,high+.002,(width+end)/2,no);
    }
    // 나무 좌석에 두고 간 것들
    const at=(id,dx,z,o)=>c.part(id,sideX-dx,y+.5,z,Object.assign({yaw:pi/2+(rand()-.5)*.8},o));
    if(slot%2===0){at("it-bag",.95,end-.55-rand(),{c:pick([0x2b3038,0x4a5a4c,0x7a5a42,0x3b4d68])});at("it-books",.4,end-1.1-rand()*.5,{c:pick([0x7a3b36,0x2f4a63,0xc9b88f])});}
    else{at("it-laptop",.42,end-.7-rand()*.4,{c:0xb9bcbe});at("it-cup",.35,end-1.25,{c:pick([0x2f4a63,0xd9d5ca,0xb5563f])});}
  }
  // Wall of vertical wood strips beside the risers. The panel above the
  // gallery and a glazed footbridge frame the long view uphill.
  longWall(sideWood,-top,-16,-width,0,H+3.28);
  for(let j=0;j<194;j++){
    const x=-16.07-j*.113,lo=level(x,-width);
    const y=7.76-lo;
    box(.087,y,.041+rand()*.072,j%4===0?edge:j%5===1?beech:oak,x,lo+y*.5,-width+.029,no);
  }
  box(2.99,.51,width*2,white,-17.38,4.245,0,no);
  box(2.99,.11,width*2,slate,-17.38,3.959,0,no);
  box(1.25,.32,width*2,white,-17.32,3.77,0,no);
  side(block,-16,width,-width,H,H+3.29);
  side(block,-16,-width,width,3.82,H);
  for(const sign of sides){
    const x=-17.38+sign*1.36;
    panel(2*width,1.16,clear,x,5.06,0,{ry:pi/2});
    box(.073,.064,2*width,metal,x,5.64,0,no);
    for(let j=-3;j<=3;j++){
      box(.024,1.07,.024,frame,x,5.04,j*.968,no);
      box(.062,.124,.083,metal,x,4.57,j*.968,no);
    }
  }
  // 천장 등: 마루 위와 로비
  const strips=(x0,x1,z,y,n)=>{for(let i=0;i<n;i++){const x=x0+(x1-x0)*(i+.5)/n;c.part("light-panel",x,y,z,{size:[1.195,0,.295]});c.lamp(x,y-.012,z,1.18,.28);}};
  for(const z of [-1.65,1.65]){strips(-37,-19.5,z,H+3.28,7);strips(-15.5,7,z,3.82,9);}
  for(const z of [6,9,12,15])strips(-2.2,6.8,z,3.82,3);
  spot({id:"base",x:-22.24,z:1.55,r:.92,
    n:L("관정마루 둘러보기","Look up the steps"),
    d:L("왼쪽 돌계단을 오르면 2층 헤리티지 라운지예요.","Climb the stone stairs on the left to Heritage Lounge.")});
  spot({id:"top",x:-39.14,z:1.32,r:.48,
    n:L("2층 관악라운지","Gwanak Lounge, 2F"),
    d:L("나무 옆 책상에 식물 노트가 놓여 있어요.","There is a field journal on the table beside the tree.")});
  yield;

  /* ── 글자와 그림 한 장: 안내판 여덟, 벽 그림 다섯(지어낸 것), 휘장 ── */
  const words=[[L("5번 출입구","Gate 5"),"05     KWANJEONG"],[L("← 관정마루","← Kwanjeong Maru"),"02    HERITAGE LOUNGE"],[L("8층 열람실","8F Reading Room"),"↑     8A     /     KWANJEONG"],[L("5층 정원","Garden"),"5F"],[L("본관 4층","Main Library 4F"),"HERITAGE LIBRARY"]];
  const sheet=tex(1024,1024,(g,w,h)=>{
    g.fillStyle="#302e2b";g.fillRect(0,0,w,h);
    words.forEach(([a,b],i)=>{const x=(i%2)*512,y=(i>>1)*116;g.textAlign="center";g.fillStyle="#f4f1eb";g.font="bold 47px sans-serif";g.fillText(a,x+256,y+60,470);g.font="22px sans-serif";g.fillStyle="#e9c687";g.fillText(b,x+256,y+98,472);});
    for(let k=0;k<5;k++){
      const x=k*180,y=352,W=176,D=264,blues=["#587888","#3a5b50","#1f3031","#7f4a25","#d5c6a0"];
      g.save();g.beginPath();g.rect(x,y,W,D);g.clip();g.translate(x,y);g.fillStyle=["#ebe0c5","#bbe0de","#e8e8e1","#ebe5cf","#ece6dd"][k];g.fillRect(0,0,W,D);
      g.fillStyle=blues[3];g.beginPath();g.arc(31+k*25,79,27,0,tau);g.fill();
      for(let j=0;j<3;j++){g.fillStyle=blues[(k+j)%5];g.beginPath();g.moveTo(0,D);for(let i=0;i<=W;i+=2)g.lineTo(i,122+29*j-(21-j*4)*Math.sin(i/26+k+j*.56)-rand()*3);g.lineTo(W,D);g.fill();}
      g.restore();
    }
    g.fillStyle="#121b34";g.fillRect(904,352,120,360);g.textAlign="center";g.fillStyle="#fff2dd";g.font="36px serif";g.fillText("SNU",964,580);g.fillRect(928,595,72,2);g.font="18px serif";g.fillText("1946",964,622);
    // 흰 자갈
    g.fillStyle="#8d867b";g.fillRect(0,740,284,284);for(let i=0;i<2600;i++){const v=170+rand()*80|0;g.fillStyle=`rgb(${v},${v-5},${v-14})`;g.beginPath();g.ellipse(rand()*284,740+rand()*284,3+rand()*3.4,2.2+rand()*2.4,rand()*3,0,7);g.fill();}
  });
  const cards=[];
  const card=(x,y,z,ry,w,h,box)=>cards.push([x,y,z,ry,w,h,box]);
  function sign(i,w,h,x,y,z,ry=0){box(w+.035,h+.028,.077,bronze,x,y,z,{ry,cast:false});card(x+Math.sin(ry)*.041,y,z+Math.cos(ry)*.041,ry,w,h,[(i%2)*512,(i>>1)*116,512,115]);}

  /* ── 5번 출입구와 로비 ── */
  // The far side of the doors suggests the plaza, without keeping a second
  // WebGL campus alive or downloading another copy of its assets.
  const view=basic(0xffffff,tex(1024,512,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,0,h*.62);a.addColorStop(0,night?"#111838":"#85b4de");a.addColorStop(1,night?"#34415c":"#f3f5ef");g.fillStyle=a;g.fillRect(0,0,w,h);
    for(let j=0;j<3;j++){g.beginPath();g.moveTo(0,h);for(let i=0;i<=w;i+=3)g.lineTo(i,168+j*40+Math.sin(i*.0098+j*2)*22+Math.cos(i*.03+j)*7+rand()*5);g.lineTo(w,h);g.fillStyle=night?["#212947","#171e33","#171c2b"][j]:["#8fa7b1","#829a91","#63826c"][j];g.fill();}
    g.fillStyle=night?"#22262c":"#c9c6bd";g.fillRect(0,372,w,h-372);g.fillStyle=night?"#1b1f25":"#b7b3a9";for(let j=0;j<8;j++)g.fillRect(0,376+j*j*2.3,w,1.5);
    for(let i=0;i<46;i++){
      const x=rand()*w,d=rand(),y=300+d*88,r=22+d*34;if(Math.abs(x-w/2)<70+d*60)continue;
      g.fillStyle=night?"#14191e":"#5a4a3a";g.fillRect(x-2-d*2,y,4+d*4,46+d*30);
      for(let k=0;k<70;k++){const t=rand()*tau,q=Math.sqrt(rand())*r;g.fillStyle=night?pick(["#182322","#1d2a27"]):pick(["#6f8b45","#5a7a3c","#88a052","#4c6a35"]);g.globalAlpha=.85;g.beginPath();g.ellipse(x+Math.cos(t)*q,y-r*.5+Math.sin(t)*q*.85,3+rand()*6,2+rand()*4,rand()*3,0,7);g.fill();}
      g.globalAlpha=1;
    }
  }));
  panel(30,15,view,0,3.1,31,{ry:pi});
  box(24,.2,14,granite,0,-.103,24.6,no);
  for(const s of sides){
    box(9.5,3.42,2,block,s*7.55,1.69,18.62,no);
    box(1.12,.41,4,frame,s*3.33,.205,21.5,no);
    for(let i=0;i<4;i++)c.part("plant-fig",s*3.33+(rand()-.5)*.4,.14,20+i*1.02,{yaw:rand()*6,s:1.15+rand()*.4,c:0x5a5a56});
  }
  box(5.6,.54,2,slate,0,3.584,18.65,no);
  longWall(block,7.45,2.8,gate,0,3.82);
  longWall(block,-2.8,-2.85,gate,0,3.82);
  panel(5.6,3.35,clear,0,1.675,gate,{ry:pi});c.window(0,1.7,gate-.02,5.5,3.3,{ry:pi,sky:1});
  for(let i=-2;i<=2;i++)box(.062,3.35,.093,slate,1.4*i,1.675,gate-.025,no);
  for(const y of [.045,2.44,3.26])box(5.61,.084,.106,frame,0,y,gate-.041,no);
  for(const s of sides)c.part("pull-bar",s*.145,.8,gate-.075,{yaw:pi,size:[1,.67,1]});
  box(4.704,.018,1.8,slate,0,.009,16.74,no);
  sign(0,1.86,.44,0,2.883,gate-.091,pi);
  c.part("exit-sign",0,3.36,gate-.1,{yaw:pi});c.part("umb-bag",2.45,0,17.2,{yaw:pi});c.part("extinguisher",-2.65,0,17.3,{yaw:pi*.75});
  spot({id:"exit",x:0,z:gate-.44,r:.696,n:L("밖으로 나가기","Go outside"),fn(){Rooms.close();return false;}});
  function frameArt(i,x,z,ry,w,h){
    const nx=Math.sin(ry),nz=Math.cos(ry);
    box(w+.14,h+.14,.042,bronze,x,1.61,z,{ry,cast:false});box(w+.119,h+.119,.024,white,x+nx*.027,1.61,z+nz*.027,{ry,cast:false});
    card(x+nx*.041,1.61,z+nz*.041,ry,w,h,[i*180,352,176,264]);
  }
  for(let i=0;i<5;i++){
    frameArt(i,7.405,3.8+i*2.64,-pi/2,1.14,1.71);
    frameArt((i+2)%5,-10.7-i*2.48,width-.03,pi,1.17,1.755);
  }
  // 안내대, 진열장, 출입 게이트
  solid(-2.754,-1.566,6.63,11.21);
  box(1.05,.98,4.5,oakPanel,-2.16,.49,8.92,no);box(1.187,.045,4.58,tread,-2.16,1.0,8.92,no);box(.02,.05,4.4,lit,-1.63,.93,8.92,no);
  c.part("it-laptop",-2.2,1.022,8.1,{yaw:-pi/2,c:0x3a3d41});c.part("it-books",-2.0,1.022,9.6,{yaw:.4,c:0x2f4a63});
  for(const z of [7.8,9.4])c.part("ht-case",5.603,0,z,{yaw:-pi/2});solid(5.2,6.0,6.97,10.23);
  c.part("ht-case",-20.98,0,-2.51,{yaw:0});solid(-21.8,-20.16,-2.9,-2.12);
  for(const z of [-2.95,-1.97,-.88,.88,2.95]){c.part("gate-lane",-4.622,0,z,{yaw:pi/2,c:0x58e07a});solid(-5.33,-3.91,z-.126,z+.126);}
  sign(1,3.01,.686,.05,2.48,-3.23);
  for(const s of sides)box(.014,.998,.014,slate,.05+s*1.19,3.306,-3.23,no);
  // The lift goes to the reading room or to the garden. Taking the stairs to 2F
  // stays inside this scene. The campus doorway remains the same on exit.
  const liftX=4.472,liftZ=-2.985;
  for(const s of sides)box(1.3585,3.82,.356,oakPanel,liftX+s*1.234,1.91,-3.163,no);
  box(1.11,1.72,.356,oakPanel,liftX,2.96,-3.163,no);box(1.11,2.1,.02,dark,liftX,1.05,-3.3,no);
  c.part("elev-frame",liftX,0,liftZ,{size:[1.1,2.1,1]});for(const s of sides)c.part("elev-leaf",liftX+s*.275,0,liftZ-.05,{size:[.55,2.1,1]});
  sign(2,2.145,.498,liftX,2.987,-2.929);
  c.part("elev-panel",liftX+1.02,1.05,liftZ,{});
  solid(liftX-1.928,liftX+1.928,-width,-2.864);
  spot({id:"lift",x:liftX,z:-2.226,r:.888,n:L("8층 열람실로 이동","Go to the 8F reading room"),
    pick:[liftX,1.408,-2.91,2.435,2.815,.095],fn(){
      IndoorAccess.goFloor(c.def.id,"gw-kwanjeong");return false;
    }});
  const call=liftX-1.632;
  sign(3,.538,.417,call,1.83,-2.911);
  c.part("elev-panel",call,1.2,liftZ,{});
  spot({id:"roof",x:call,z:-2.226,r:.754,n:L("5층 옥상정원으로","Go to the 5F rooftop garden"),
    pick:[call,1.529,-2.895,.55,1.1,.083],fn(){
      IndoorAccess.goFloor(c.def.id,"gw-roofwalk");return false;
    }});
  yield;

  /* ── 라운지 천장: 낮은 가운데(2.4m)와 조금 높은 휴게 쪽(2.7m), 네 칸 빛판이 든 우물 ── */
  function soffit(a,b,z0,z1,y,m=gypsum){box(b-a,.091,z1-z0,m,(a+b)/2,y+.0455,(z0+z1)/2,no);}
  const well=study+.57;
  for(const [a,b,p,q] of [[left,pathL,-75.66,-61.73],[pathR,-top,-52.45,-40.39]]){
    soffit(a,b,3.32,8.95,rest);
    box(b-a,.3,.095,white,(a+b)/2,study+.15,3.32,no);
    const z0=-1.207,z1=1.207;
    soffit(a,b,rear,z0,study);soffit(a,b,z1,3.32,study);soffit(a,p,z0,z1,study);soffit(q,b,z0,z1,study);
    soffit(p,q,z0,z1,well+.02,white);
    for(const z of [z0,z1])box(q-p,.59,.047,white,(p+q)/2,study+.295,z,no);
    for(const x of [p,q])box(.035,.59,z1-z0,white,x,study+.295,0,no);
    const n=4,w=(q-p)/n;
    for(let i=0;i<n;i++){
      const x=p+w*(i+.5);box(w-.34,.012,z1-z0-.3,warm,x,well+.006,0,no);c.lamp(x,well-.004,0,w-.34,z1-z0-.3,{i:1.1,c:0xfff6e8});
      if(i)box(.18,.3,z1-z0,white,p+w*i,well-.13,0,no);
    }
    const spots=(z,y)=>{let k=0;for(let x=a+.61;x<b-.3;x+=1.79,k++){c.part("downlight",x,y,z,{s:.72,c:0xfff1da});c.lamp(x,y-.012,z,.12,.12,{i:8,c:0xfff1da});}};
    for(const z of [-7.0,-5.4,-2.4,2.64])spots(z,study);for(const z of [4.7,7.55])spots(z,rest);
  }
  // 빛의 길: 길을 따라 뻗은 참나무 살, 위는 검정, 긴 선 등 하나와 검은 원통등 한 줄
  soffit(pathL,pathR,rear,8.95,study+.12,dark);
  for(let i=0;i<20;i++)c.part("slat",cross-1.425+i*.15,study+.10,.225,{yaw:pi/2,size:[17.45,1,1],c:0xc49a68});
  box(.05,.05,17.2,warm,cross-.525,study+.03,.225,no);for(let i=0;i<10;i++)c.lamp(cross-.525,study,.225+1.72*(i-4.5),.06,1.7,{i:1.6,c:0xfff3df});
  for(let i=0;i<12;i++){const z=-7.8+i*1.45;cyl(.042,.042,.15,dark,cross+.525,study+.03,z,{cast:false,seg:14});cyl(.032,.032,.006,lit,cross+.525,study-.047,z,{cast:false,seg:14});}
  for(const x of [pathL,pathR])box(.11,.53,5.64,white,x,study+.046,6.13,no);
  // 길 끝의 유리 회의실: 긴 참나무 탁자와 산 풍경 벽
  {
    const z0=rear-4.6,x0=cross-2.6,x1=cross+2.6;
    flat(oakFloor,x0,x1,z0,rear,H);flat(gypsum,x0,x1,z0,rear,study,true);longWall(paint,x0,x1,z0,H,study);side(paint,x0,z0,rear,H,study);side(paint,x1,rear,z0,H,study);longWall(paint,pathL,x0,rear,H,study);longWall(paint,x1,pathR,rear,H,study);
    for(let i=0;i<3;i++)c.part("glass-pane",cross-1.0+i,H,rear,{size:[.98,2.4,1]});for(const x of [pathL,cross-.5,cross+.5,pathR])box(.045,2.4,.07,iron,x,H+1.2,rear,no);box(2*aisle,.05,.07,iron,cross,H+2.375,rear,no);box(2*aisle,.04,.07,iron,cross,H+.02,rear,no);
    box(1.15,.045,3.2,c.mat(0xb57f4d,.5),cross,H+.7125,rear-2.35,no);for(const s of sides)c.part("gw-trestle",cross,H,rear-2.35+s*1.15,{yaw:pi/2});
    for(const s of sides)for(let i=0;i<4;i++)c.part("gw-chair2",cross+s*.83,H,rear-3.5+i*.78,{yaw:-s*pi/2+(rand()-.5)*.2});
    strips(cross-1.6,cross+1.6,rear-2.35,study,2);
  }
  const ridge=tex(768,320,(g,w,h)=>{
    g.fillStyle="#dfdac2";g.fillRect(0,0,w,h);
    for(let j=0;j<8;j++){
      g.fillStyle=["#b9b09a","#bdb79d","#ab9e7d","#98805e","#907851","#785731","#60492c","#4b3829"][j];
      g.beginPath();g.moveTo(0,h);
      for(let i=0;i<w;i++){const u=i/w;g.lineTo(i,154+21*j-89*Math.sin(u*pi)-12*Math.sin(u*23+j)-9*Math.cos(i*.062)+rand()*12);}
      g.lineTo(w,h);g.fill();
    }
  });
  panel(4.9,2.05,mat(0xffffff,.8,{map:ridge}),cross,H+1.25,rear-4.56);
  solid(pathL,pathR,rear,rear+.1);
  spot({id:"ridge",x:cross,z:-6.73,r:.91,pick:[cross,H+1.2,rear,3,2.3,.2],n:L("관악산 능선 살펴보기","Look at the ridge"),
    d:L("뒤를 돌아 빛의 길을 걸으면 본관의 옛 창이 보여요.","Turn around and follow the Path of Light to the windows of the old building.")});
  yield;

  /* ── 진리의 길: 왼쪽은 본관의 옛 콘크리트 창 상자, 오른쪽은 흰 벽과 네모 기둥, 위는 유리 지붕 ── */
  // The masonry and windows of the older building run past the white
  // openings, on a separate rhythm. Their 4F skylight only needs one face.
  const atrium=H+11.44,skyPanel=basic(night?0x3a4658:0xeef3f6);
  soffit(left,-top,8.95,front,atrium,skyPanel);for(let i=0;i<16;i++)c.lamp(left+W*(i+.5)/16,bakeTop+.4,10.4,W/16-.1,2.7,{i:night?.15:1.5,c:0xe6eef6});// 지붕 빛은 굽는 높이 바로 위에 둔다
  longWall(oldWall,-top,left,front,H,atrium);
  longWall(plaster,left,-top,8.86,rest+.04,atrium);
  for(const x of [left,-top])side(plaster,x,x===left?8.95:front,x===left?front:8.95,H,atrium);
  {
    const n=16,w=W/n,oldGlass=mat(night?0x5a5142:0x222a2f,.25);
    for(let i=0;i<n;i++)for(let u=0;u<3;u++){const x=left+w*(i+.5);if(!u&&Math.abs(x-cross)<2.6)continue;c.part("mb-out",x,H+.42+u*3.62,front,{yaw:pi,s:[w/2.5,1,1]});panel(1.7*w/2.5,1.94,oldGlass,x,H+1.74+u*3.62,front-.02,{ry:pi});}
    for(let i=0;i<=n;i++)box(.07,.12,2.9,frame,left+w*i,atrium-.069,10.4,no);
    // 옛 벽 밑의 검은 자갈
    for(const [a,b] of [[left,cross-1.75],[cross+1.75,-top]]){box(b-a,.02,.44,surf("rubber",{c:0x3a3836}),(a+b)/2,H+.01,front-.68,no);box(b-a,.05,.02,frame,(a+b)/2,H+.02,front-.91,no);}
  }
  partition(left,-top,front-.455,front);solid(left,cross-1.75,front-.95,front);solid(cross+1.75,-top,front-.95,front);
  const bay=(a,b,n)=>{
    for(let i=0;i<=n;i++){
      const x=a+(b-a)*i/n;
      box(.596,2.714,.783,plaster,x,H+1.357,8.798,no);
      box(.624,.324,.811,granite,x,H+.162,8.798,no);
      partition(x-.298,x+.298,8.397,9.193);
    }
  };
  bay(left+.304,pathL-.315,5);bay(pathR+.315,-top-.304,4);
  box(W,8.77,.609,plaster,left+W/2,rest+4.381,8.862,no);
  for(let i=0;i<7;i++){
    const x=left+2.2+i*5.725;
    for(const s of sides)card(x+s*.004,H+5.69,10.1,s*pi/2,1.12,3.36,[904,352,120,360]);
    box(.046,.065,1.331,slate,x,H+7.4,10.1,no);
    for(const j of sides)box(.012,4.0,.012,slate,x,H+9.43,10.1+j*.54,no);
  }
  // The old facade has a glazed double door at the crossing.
  const portal=basic(0xffffff,tex(128,128,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,0,h);
    for(const [i,c] of [[0,"#819697"],[.367,"#cad5cd"],[.65,"#e7e3d4"],[1,"#9f9c91"]])a.addColorStop(i,c);
    g.fillStyle=a;g.fillRect(0,0,w,h);
    g.fillStyle="#fff9e7c8";g.fillRect(0,58,w,5);g.fillRect(0,65,w,1);
  }));
  box(3.4,2.86,.40,iron,cross,H+1.43,front-.2,no);
  box(3.02,2.45,.02,portal,cross,H+1.225,front-.41,no);
  for(let i=0;i<4;i++)c.part("leaf-glass",cross-1.13+i*.753,H,front-.44,{yaw:pi,size:[.74,2.42,1]});
  for(const s of sides)c.part("pull-bar",cross+s*.14,H+.8,front-.455,{yaw:pi,size:[1,.7,1]});
  sign(4,2.326,.348,cross,H+2.63,front-.45,pi);
  spot({id:"walk",x:cross,z:9.275,r:1.33,n:L("본관 4층으로","Main Library 4F"),
    pick:[cross,H+1.3,front-.514,2.73,2.59,.11],fn(){
      IndoorAccess.crossLibrary(c.def.id);return false;
    }});
  yield;

  /* ── 관악의 테이블: 팔이 둥글게 뻗는 통참나무 상판 둘, 팔십 석 ── */
  // The two halves of the Gwanak Table stop short of the north-south
  // walkway. One continuous top per half avoids seams across the returns.
  const topWood=surf("maple",{c:0xb57f4d,tint:1,s:1.4}),pendant=basic(0xfffcdb);
  // angle 은 등받이가 있는 쪽(0 이면 +z). 부품은 앉는 사람 쪽이 앞이라 반 바퀴 돌린다
  function seat(x,z,angle,id="gw-chair"){c.part(id,x,H,z,{yaw:angle+pi+(rand()-.5)*.16});solid(x-.237,x+.237,z-.227,z+.227);}
  const slabSize=.598,armSize=.609,armD=1.896,round=.562;
  function table(a,b,near,far){
    const length=b-a,mid=(a+b)*.5;
    const outline=new T.Shape();
    const point=(x,z)=>outline.lineTo(x,-z);
    const corner=(x,z,u,v)=>outline.quadraticCurveTo(x,-z,u,-v);
    function branch(cx,s){
      const l=cx-s*armSize,r=cx+s*armSize,d=s*slabSize,k=s*round;
      point(l-k,d);corner(l,d,l,d+k);
      point(l,s*armD);point(r,s*armD);
      point(r,d+k);corner(r,d,r+k,d);
    }
    outline.moveTo(a,-slabSize);
    branch(near,1);
    point(b,slabSize);point(b,-slabSize);
    branch(far,-1);point(a,-slabSize);outline.closePath();
    const geometry=new T.ExtrudeGeometry(outline,{steps:1,depth:.044,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelOffset:-.003,bevelSegments:1,curveSegments:10});
    geometry.rotateX(-pi/2);
    const surface=c.add(new T.Mesh(geometry,topWood),0,H+.693,0);
    surface.name="gwanak-table";
    solid(a,b,-.606,.606);
    for(let j=0;j<=5;j++)c.part("gw-trestle",a+.22+(length-.44)*j/5,H,0,{});
    for(const [s,x] of [[1,near],[-1,far]]){
      const z=.5*s*armD;
      solid(x-armSize,x+armSize,0,2*z);c.part("gw-trestle",x,H,s*1.62,{yaw:pi/2});
      const l=x-a-1.777,r=b-x-1.777,n=Math.round(17*l/(l+r));
      // 17 along the edge, one on each return and one at its end.
      for(let j=0;j<17;j++){
        const u=j<n?a+.413+l*j/(n-1):b-.413-r*(j-n)/(16-n);
        seat(u,s*(.847+rand()*.132),s>0?0:pi);
      }
      for(const u of sides)seat(x+u*.895,s*1.542,u*pi/2);
      seat(x,s*2.179,s===1?0:pi);
      // 팔 위로 갈라지는 짧은 등
      c.part("gw-pendant",x,H+1.765,s*1.12,{yaw:pi/2,size:[1.5,1,1]});for(const o of [-.075,.075])box(.02,.004,1.42,pendant,x+o*1.73,H+1.706,s*1.12,no);
      for(let j=0;j<6;j++){
        const u=a+(j+.59)*length/6+(rand()-.5)*.5;if(Math.abs(u-x)<.7||rand()<.35||Math.abs(u+40.08)<1.1)continue;// 식물 노트 자리는 비운다
        const yaw=s>0?0:pi,z=s*.33,put=(id,dx,dz,o)=>c.part(id,u+dx,H+.74,z+s*dz,Object.assign({yaw:yaw+(rand()-.5)*.3},o));
        if(rand()<.5)put("it-laptop",0,0,{c:pick([0xb9bcbe,0x3a3d41,0xe2e0da])});else put("it-note",0,0,{c:pick([0x22324a,0xa8322c])});
        if(rand()<.5)put("it-books",.36,-.05,{c:pick([0x7a3b36,0x2f4a63,0xc9b88f,0x49604e])});if(rand()<.5)put("it-cup",-.33,-.08,{c:pick([0x2f4a63,0xd9d5ca,0x6d7f6f,0xb5563f])});
      }
    }
    // 나란한 두 줄 선 등과 천장 한 점에서 벌어지는 줄. 아래 띠는 스위치로 끄고 켠다
    c.part("gw-pendant",mid,H+1.765,0,{size:[length-.53,1,1]});for(const o of [-.13,.13])box(length-.6,.004,.02,pendant,mid,H+1.706,o,no);
    for(let i=1;i<5;i++)c.part("gw-hang",a+i*length/5,H+1.765,0,{size:[1.48,well-H-1.765,1]});
  }
  table(-53.77,-39.65,-43.16,-50.01);
  table(-74.72,-60.13,-69.35,-64.75);
  function setLights(on){garden.lights=on;pendant.color.set(on?0xfffcdb:0x4a433b);}
  setLights(garden.lights);
  const sw=-51.83;
  box(.212,.063,.122,dark,sw,H+.771,.512,no);
  box(.125,.014,.057,pendant,sw,H+.808,.512,no);
  spot({id:"lamps",x:sw,z:1.584,r:.781,pick:[sw,H+.806,.506,.25,.144,.128],
    n:L("펜던트 조명 조절","Toggle pendant lights"),fn(){
      setLights(!garden.lights);
      return garden.lights?L("테이블 위 조명을 켰어요.","The lights above the table are on."):L("테이블 위 조명을 껐어요.","The lights above the table are off.");
    }});
  yield;

  /* ── 포커스석: 참나무 틀 칸막이 뒤로 긴 흰 책상, 벽을 등진 한 칸짜리 자리 ── */
  for(const [a,b] of [[-74.49,-59.85],[-54.47,-39.88]]){
    const n=16,gap=(b-a)/n;
    partition(a,b,-3.564,-3.198);
    for(let i=0;i<n;i++){const k=(i*7+3)%8;c.part(k<4?"gw-wall-g":k<6?"gw-wall-l":"gw-wall-p",a+gap*(i+.5),H,-3.38,{s:[gap/.9,1,1]});}
    box(.05,2.4,.17,oakPanel,b,H+1.2,-3.38,no);
    for(let i=0;i<4;i++){
      const x=a+1.83+i*(b-a-3.66)/3;c.part("gw-long",x,H,-4.36,{});
      for(let k=0;k<4;k++){const u=x-1.275+.85*k;c.part("gw-chair2",u,H,-5.12-rand()*.1,{yaw:(rand()-.5)*.2});
        if(rand()<.4)c.part(rand()<.6?"it-laptop":"it-note",u,H+.74,-4.76,{yaw:pi+(rand()-.5)*.2,c:0xb9bcbe});}
    }
    solid(a,b,-5.36,-3.6);
    const m=11,w=(b-a)/m;
    for(let i=0;i<m;i++)c.part("gw-booth",a+w*(i+.5),H,rear+.6,{s:[w/1.24,1,1]});
    solid(a,b,rear,rear+1.24);
  }

  /* ── 휴게 쪽: 천장까지 선 책 진열대, 상아색 긴의자, 참나무 팔걸이의자와 검은 원탁, 검은 계단 ── */
  for(const x of [-67.186,-44.838]){c.part("gw-rail",x,H,3.774,{});partition(x-1.86,x+1.86,3.572,3.975);}
  for(const [x,z,w] of [[-75.929,3.88,4.14],[-45.34,5.632,3.45]]){c.part("gw-bench",x,H,z,{size:[w,1,1]});solid(x-w/2,x+w/2,z-.395,z+.396);}
  for(const [x,z] of [[-75.68,5.109],[-45.282,6.93]]){c.part("gw-round",x,H,z,{});solid(x-.25,x+.25,z-.25,z+.25);}
  for(let i=0;i<4;i++){
    const x=-65.484+i*1.739;
    for(const s of sides){const z=6.578+s*.944;solid(x-.305,x+.305,z-.33,z+.33);c.part("gw-easy",x,H,z,{yaw:(s>0?pi:0)+(rand()-.5)*.3});}
    c.part("gw-round",x,H,6.58,{});solid(x-.243,x+.243,6.339,6.822);
  }
  // A recess of white gravel under the existing black stair. It is a
  // background feature and has no path up to the next floor.
  const wellX=-49.824,wellZ=6.39,stepsW=5.0,stepsD=3.794;
  solid(wellX-stepsW/2,wellX+stepsW/2,wellZ-stepsD/2,wellZ+stepsD/2);
  {
    const g=new T.PlaneGeometry(stepsW,stepsD),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*284/1024,u.getY(i)*284/1024);
    c.add(new T.Mesh(g,mat(0xffffff,.95,{map:sheet})),wellX,H+.02,wellZ,{rx:-pi/2,cast:false});
    c.part("gw-stair",wellX+.35,H,wellZ+.45,{});
    for(const s of sides){
      for(let i=0;i<=4;i++)box(.022,.40,.022,iron,wellX+stepsW*(i/4-.5),H+.2,wellZ+s*stepsD*.5,no);
      box(stepsW,.03,.03,iron,wellX,H+.413,wellZ+s*stepsD*.5,no);box(stepsW,.012,.012,iron,wellX,H+.21,wellZ+s*stepsD*.5,no);
    }
    box(.03,.03,stepsD,iron,wellX-stepsW*.5,H+.413,wellZ,no);
    for(let i=0;i<11;i++)c.part(i%2?"rock-a":"rock-b",wellX+rand()*4.2-2.1,H,wellZ+(i%3?-1.05:.2)-rand()*.7,{yaw:rand()*6,s:.45+rand()*.55});
  }
  for(const [x,z,id,s] of [[-77.9,-1.9,"plant-palm",.95],[-38.7,4.3,"plant-fig",1.15],[-58.9,8.0,"plant-palm",1.05],[-54.6,8.0,"plant-fig",1.2],[-78.3,7.6,"plant-fig",1.1]]){c.part(id,x,H,z,{yaw:rand()*6,s,c:0xe6e1d6});solid(x-.24,x+.24,z-.24,z+.24);}
  c.part("sort-4",-78.77,H,5.6,{yaw:pi/2});solid(-79,-78.5,4.8,6.4);
  yield;

  // Retain the botany exercise with a potted tree at the first table.
  {
    const x=-40.56,z=-2.655;
    cyl(.243,.198,.472,trim,x,H+.236,z,no);
    cyl(.244,.244,.019,joint,x,H+.462,z,no);
    solid(x-.23,x+.23,z-.23,z+.23);
    // Tapered living branches, each the exact distance between two forks.
    const treeZ=0,tree=c.group(-40.56,H+.168,-2.655);
    tree.scale.set(.317,.413,.293);
    const bark=mat(0x7b5940,.84);
    const V=T.Vector3,up=new V(0,1,0),temp=new V();
    function branch(a,b,r){
      temp.subVectors(b,a);
      const stick=cyl(.76,1,temp.length()+r*.37,bark,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,{seg:8,to:tree});
      stick.scale.x*=r;stick.scale.z*=r;stick.quaternion.setFromUnitVectors(up,temp.normalize());
    }
    // Curved lanceolate leaves, folded along the midrib. One geometry,
    // one draw call for the crown and low rosettes, even on mobile.
    const vertices=[],indices=[],colors=[];
    const width=[.015,.27,.305,.24,.008],bend=[0,.085,.119,.103,-.018];
    for(let y=0;y<5;y++)for(let x=-1;x<=1;x++){
      const w=width[y]*x;
      vertices.push(w,y/4,bend[y]+Math.abs(w)*.265);
      const tone=x===0?1.13:x===1?.9:.98;
      colors.push(tone,tone,tone);
      if(y>0&&x<1){const a=(y-1)*3+x+1;indices.push(a,a+1,a+3,a+1,a+4,a+3);}
    }
    const blade=new T.BufferGeometry();
    blade.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    blade.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    blade.setIndex(indices);blade.computeVertexNormals();
    const leaves=new T.InstancedMesh(blade,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),low?795:1280);
    const leafPose=new T.Object3D(),tint=new T.Color();
    let count=0;
    function leaf(p,az,pitch,len,w,shade){
      leafPose.position.copy(p);leafPose.rotation.set(pitch,az,rand()*.43-.215,"YXZ");
      leafPose.scale.set(w,len,len);leafPose.updateMatrix();
      leaves.setMatrixAt(count,leafPose.matrix);
      tint.setHSL(.246+rand()*.102,.48+rand()*.31,shade*.65+.074*rand());
      leaves.setColorAt(count++,tint);
    }
    const root=new V(0,.686,treeZ),fork=new V(-.089,1.407,treeZ+.086);
    branch(root,fork,.139);
    for(let i=0;i<9;i++){
      const a=tau*i/9;
      branch(new V(0,1.021,treeZ),new V(.331*Math.sin(a),.69,treeZ+.331*Math.cos(a)),.058);
    }
    for(let i=0;i<9;i++){
      const a=i*2.3999,k=i/8,sin=Math.sin(a),cos=Math.cos(a);
      const elbow=new V((.36-.23*k)*sin,2.026+k*.715,treeZ+(.39-.27*k)*cos);
      const stem=new V(elbow.x+sin*(.59-.47*k),2.211+k*1.92,elbow.z+cos*(.64-.52*k));
      branch(fork,elbow,.041+k*.028);branch(elbow,stem,.036+k*.016);
      for(let j=0;j<5;j++){
        const b=a+(j-2)*.556,l=.686+rand()*.27-k*.22;
        const end=new V(stem.x+Math.sin(b)*l,stem.y+.178+.367*rand(),stem.z+Math.cos(b)*l);
        branch(stem,end,.021);
        const n=low?2:4;
        for(let f=0;f<n;f++){
          const theta=b+(f-n*.5)*.411;
          const tip=new V(end.x+.273*Math.sin(theta),end.y+rand()*.285-.09,end.z+.273*Math.cos(theta));
          branch(end,tip,.0086);
          for(let v=0;v<6;v++)leaf(tip,v*2.4+theta,.45+rand()*1.77,.173+rand()*.17,.166+rand()*.137,.21+k*.095);
        }
      }
    }
    for(let i=0;i<(low?17:19);i++){
      const a=i*2.3999,r=.29+Math.sqrt(rand())*.8;
      const p=new V(Math.sin(a)*r,.711,treeZ+Math.cos(a)*r);
      if(Math.abs(p.x)<.95)p.z=Math.min(p.z,treeZ+.61);
      for(let j=0;j<10;j++)leaf(p,j*2.4+a,.18+j*.144,.34+(1.33-r)*.553+rand()*.173,.213+rand()*.205,.21);
    }
    leaves.count=count;leaves.castShadow=!low;leaves.receiveShadow=!low;
    leaves.computeBoundingSphere();tree.add(leaves);
    // A short field exercise. The drawing appears only after inspecting
    // the tree. Repaint the existing paper map rather than swapping meshes.
    function write(g,w,h){
      g.fillStyle="#fff6dc";g.fillRect(0,0,w,h);
      g.fillStyle="#b0a07830";for(let i=0;i<14;i++)g.fillRect(15,86+i*31,w-30,1.8);
      g.fillStyle="#426450";g.font="bold 36px serif";
      g.fillText(en?"Field notes":L("식물 관찰 기록","Field notes"),25,58,279);
      g.font="bold 24px sans-serif";g.fillStyle="#9c6533";
      g.fillText("KWANJEONG   /   02",386,55);
      g.font="26px sans-serif";g.fillStyle="#303e35";
      const lines=garden.recorded?
        (en?["Glossy oval leaf","Clear central vein","Smooth edge"]:
          [L("윤기 나는 타원형 잎","Glossy oval leaf"),L("선명한 가운데 잎맥","Clear central vein"),L("매끈한 잎 가장자리","Smooth edge")]):
        (en?["Shape","Veins","Margin"]:[L("잎 모양","Shape"),L("잎맥","Veins"),L("잎 가장자리","Margin")]);
      for(let j=0;j<lines.length;j++)g.fillText(lines[j],29,137+j*93,259);
      g.fillStyle="#45331a24";g.fillRect(316,0,12,h);
      g.fillStyle="#3f734b";g.font="bold 23px sans-serif";
      g.fillText("No. 062-1",24,460);
      if(!garden.recorded)return;
      g.save();g.translate(421,404);g.rotate(.38);
      g.fillStyle="#57854d";g.beginPath();g.moveTo(0,0);
      g.bezierCurveTo(-119,-61,-93,-194,0,-292);
      g.bezierCurveTo(93,-194,119,-61,0,0);g.fill();
      g.strokeStyle="#d0d987";g.lineWidth=4;g.beginPath();g.moveTo(0,31);g.lineTo(0,-281);
      for(const k of sides)for(let i=0;i<7;i++){
        const y=-32-28*i;g.moveTo(0,y);g.lineTo(k*(47+24*Math.sin(i*.66)),y-44);
      }
      g.stroke();g.restore();
    }
    const notes=tex(640,512,write);
    const book=c.group(-40.083,H+.751,-.25,pi/2);
    box(.467,.032,.361,fern,0,.018,0,{to:book});
    box(.449,.023,.348,paper,0,.036,0,{to:book});
    panel(.443,.342,basic(0xffffff,notes),0,.048,0,{rx:-pi/2,to:book});
    box(.016,.013,.173,slate,.241,.012,.01,{to:book,ry:-.201});
    box(.017,.016,.039,brass,.224,.013,.098,{to:book,ry:-.201});
    spot({id:"leaves",x:-39.96,z:-2.029,r:.574,n:L("나뭇잎 관찰하기","Examine the leaves"),
      pick:[x,H+1.29,z,1.109,1.87,.962],fn(){
        garden.studied=true;
        return L("타원형 잎에 잎맥이 또렷해요. 바로 옆 긴 책상 끝에 노트가 있어요.",
          "An oval leaf with a clear central vein. Look for the journal at the near end of the long table.");
      }});
    spot({id:"notebook",x:-39.243,z:-.25,r:.531,n:L("식물 노트 작성하기","Complete the journal"),
      pick:[-40.083,H+.81,-.25,.397,.115,.518],fn(){
        if(!garden.studied)return L("긴 책상 옆 작은 나무의 잎부터 살펴보세요.","First inspect the tree beside the long table.");
        if(!garden.recorded){
          garden.recorded=true;const canvas=notes.image;
          write(canvas.getContext("2d"),canvas.width,canvas.height);notes.needsUpdate=true;
        }
        Rooms.setCam("journal");
        return L("관찰한 잎의 모양과 잎맥을 노트에 그려 넣었어요.","You sketched the leaf and its veins in the field journal.");
      }});
    c.host({key:"study-garden",role:"grad",top:"#b68d4e",x:-39.138,z:-2.893,dir:-.471,
      name:L("식물을 관찰하는 학생과 대화","Talk to the botany student"),
      lines:[L("나무 옆 긴 책상 끝에 내 노트를 펴 뒀어. 잎을 관찰하고 그려 볼래?",
        "I left my journal on the table beside this tree. Want to sketch a leaf?"),
        L("조용한 자리가 필요하면 엘리베이터로 8층에 올라가 봐.","For a quiet seat, take the lift to the eighth floor.")]});
    solid(-39.306,-38.971,-3.042,-2.744);
  }
  /* ── 글자판과 그림을 한 메시로 ── */
  {
    const p=[],n=[],u=[],ix=[];
    for(const [x,y,z,ry,w,h,[a,b,e,f]] of cards){
      const k=p.length/3,cx=Math.cos(ry),sx=Math.sin(ry);
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(x+cx*i*w/2,y+j*h/2,z-sx*i*w/2);n.push(sx,0,cx);u.push((a+(i+1)/2*e)/1024,1-(b+(1-j)/2*f)/1024);}
      ix.push(k,k+1,k+2,k,k+2,k+3);
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("normal",new T.Float32BufferAttribute(n,3));g.setAttribute("uv",new T.Float32BufferAttribute(u,2));g.setIndex(ix);
    c.add(new T.Mesh(g,mat(0xffffff,.6,{map:sheet})),0,0,0,no).name="maru-cards";
  }
  finish();
}
})();
