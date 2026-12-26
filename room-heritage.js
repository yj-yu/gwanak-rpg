/* 62, Main Library 4F. The public spine from the archive to the glazed
   stacks. Local +x is to the right when arriving from Kwanjeong 2F.
   Reference grid 7.5 m, first column line 2.4 m behind the facade.
   https://gsep.snu.ac.kr/boards/notice/37306/detail/news/notice/
   https://designcampus.snu.ac.kr/competition/snu-heritage-library-조성-설계/
   The competition brief only gives an example program. Cross-check the
   alcove, study, benches, display and lighting with the completed interior.
   https://www.snu.ac.kr/snunow/snu_story?bbsidx=167156&md=v
   https://www.morelessarchitects.com/gallery-
   Finishes, slatted ceiling grooves, the glazed store, sofas on oak plinths, lit
   bookcases, wavy counters and window seats follow the completion photographs.
   Notes: project/memory/gwanak-in-lib.md
   Public circulation only. Cases, individual bays, furnishings and the
   interactive section drawing are original approximations for the game. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-heritage"])return;
const {L}=PlayKit,pi=Math.PI;
const left=-34.9,right=52.1,back=-15.1,H=2.89;
const grid=7.5,axis=-2.5,front=-2.4,aisle=-4.61;
Rooms.register("gw-heritage",{
  dong:"62",floor:4,batch:true,first:true,icon:"📖",
  kits:["in-lib-lounge","in-lib","indoor-store","indoor-fix","indoor-door"],
  n:L("헤리티지 라이브러리","Heritage Library"),
  sub:L("본관 4층, 아카이브에서 보이는 수장고까지","Main Library 4F, archive to visible storage"),
  bounds:{x0:left,x1:right,z0:back,z1:0},h:H,far:103,
  spawn:{x:.86,z:-8.04,cam:pi+.39,pitch:.04},
  passageSpawn:{x:0,z:-4.54,cam:-.09,pitch:.039},
  cams:[
    {id:"case",n:L("보이는 수장고","Visible storage"),walk:"case",yaw:-.51,pitch:.16},
    {id:"desk",n:L("박완서 아카이브","Park Wansuh Archive"),walk:"study",yaw:1.771,pitch:.09},
    {id:"drawing",n:L("두 도서관 단면도","Section drawing"),walk:"fold",yaw:0,pitch:.005},
    {id:"glass",n:L("유리 안쪽","Behind the glass"),viewSpot:()=>"case",
      pos:[13.693,1.29,-5.98],look:[14.37,1.24,-6.99]},
    {id:"lobby",n:L("관정관 연결 통로","Kwanjeong passage"),walk:"cross",yaw:pi,pitch:-.108},
    {id:"stack",n:L("본관 열람실","Reading room"),walk:"stacks",yaw:0,pitch:-.108},
    {id:"gate",n:L("밖으로 나가기","Go outside"),walk:"exit",yaw:0,pitch:-.108},
    {id:"media",n:L("1층 미디어월","Media wall on 1F"),walk:"media",yaw:-.43,pitch:.32}
  ],
  build
});
function* build(c){
  const {TH:T,scene,tex,low,mat,cyl,panel,spot,solid,partition,surf}=c;
  // 긴 방이라 저품질에서도 맞은편 끝까지 부품이 보이게 한다(기본 90m 는 저품질에서 54m 로 준다)
  const near_=c.part;c.part=(id,x,y,z,o)=>near_(id,x,y,z,{far:160,...o});
  const W=right-left,hour=PlayKit.hour(),night=hour<6||hour>=19;
  const no={cast:false},sides=[-1,1];
  let seed=6204;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),pick=a=>a[rand()*a.length|0];
  const basic=(color,map=null,extra)=>new T.MeshBasicMaterial({map,color,toneMapped:false,...extra});
  // 바탕: 흰 석고 벽과 천장, 이음매 없는 회베이지 바닥과 화강석 길, 참나무
  const plaster=surf("plaster",{c:0xeee8df}),gypsum=surf("paint",{c:0xded7cd}),seamless=surf("epoxy",{c:0xb9ada1}),granite=surf("granite",{c:0xd0ccc4,s:.55}),stone=surf("granite",{c:0xbdb8b0,s:.55}),oak=surf("wood-panel",{c:0xbd9060}),deck=surf("maple",{c:0xc09566,tint:1});
  const groove=surf("felt",{c:0x3b3a39}),storeWall=surf("paint",{c:0xeef0ee}),lattice=surf("ceil-metal",{c:0x34343a});
  for(const m of [plaster,gypsum,stone,oak,groove,storeWall,lattice])m.userData.flat=1;
  const lit=basic(0xfffcf5),black=mat(0x242220,.6),steel=mat(0x9d9b99,.4,{metalness:.5}),putty=mat(0xe3dacf),bronze=mat(0x3a302a,.45);
  const glass=new T.MeshStandardMaterial({color:0xe6f2f2,roughness:.04,transparent:true,opacity:.10,depthWrite:false,side:T.DoubleSide});

  /* ── 큰 면과 돌리지 않은 상자는 재질마다 한 메시로 ── */
  const surfaces=new Map(),walk=new Set([seamless,granite,deck]);
  function quad(m,points){let a=surfaces.get(m);if(!a)surfaces.set(m,a={v:[],ix:[]});const i=a.v.length/3;for(const p of points)a.v.push(p[0],p[1],p[2]);a.ix.push(i,i+1,i+2,i,i+2,i+3);}
  const flat=(m,x0,x1,z0,z1,y=0,down=false)=>{const p=[[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]];quad(m,down?p.reverse():p);};
  function box(w,h,d,m,x,y,z,o){
    if(!m.userData.flat||o&&(o.ry||o.rx||o.rz||o.to))return c.box(w,h,d,m,x,y,z,o);
    const [a,b,e,f,g,k]=[x-w/2,x+w/2,y-h/2,y+h/2,z-d/2,z+d/2];
    quad(m,[[a,e,k],[b,e,k],[b,f,k],[a,f,k]]);quad(m,[[b,e,g],[a,e,g],[a,f,g],[b,f,g]]);quad(m,[[b,e,k],[b,e,g],[b,f,g],[b,f,k]]);quad(m,[[a,e,g],[a,e,k],[a,f,k],[a,f,g]]);quad(m,[[a,f,k],[b,f,k],[b,f,g],[a,f,g]]);quad(m,[[a,e,g],[b,e,g],[b,e,k],[a,e,k]]);
  }
  function finish(){
    for(const [m,a] of surfaces){
      const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(a.v,3));g.setIndex(a.ix);g.computeVertexNormals();
      const o=new T.Mesh(g,m);o.receiveShadow=!low;scene.add(o);if(walk.has(m))c.floor(o);
    }
  }
  function wall(a,b,z,h=H,m=plaster){box(b-a,h,.12,m,(a+b)/2,h/2,z,no);box(b-a,.09,.14,stone,(a+b)/2,.045,z,no);partition(a,b,z-.068,z+.068);}
  function side(x,a,b,m=plaster){box(.137,H,b-a,m,x,H/2,(a+b)/2,no);box(.152,.09,b-a,stone,x,.045,(a+b)/2,no);partition(x-.071,x+.071,a,b);}
  function pillar(i,z,round=false){
    const x=axis+grid*i;
    if(round){
      cyl(.5,.5,H-.4,plaster,x,H/2+.2,z,{seg:36,cast:false});cyl(.512,.512,.4,stone,x,.2,z,{seg:36,cast:false});
      for(const dx of [0,.291,-.291]){const d=dx?.44:.52;partition(x+dx-.153,x+dx+.153,z-d,z+d);}
    }else{
      box(.763,H,.774,plaster,x,H/2,z,no);box(.785,.4,.796,stone,x,.2,z,no);partition(x-.391,x+.391,z-.4,z+.4);
    }
  }

  /* ── 바닥: 가운데 화강석 길, 양옆 회베이지 ── */
  const LX=-5.03,RX=5.08,pathA=[-5.82,-3.4],pathC=[-7.9,-3.3],glassZ=-6.86;
  flat(granite,LX,RX,back,0);
  flat(granite,RX,right,...pathA);flat(seamless,RX,right,pathA[1],0);flat(seamless,RX,right,back,pathA[0]);
  flat(granite,left,LX,...pathC);flat(seamless,left,LX,pathC[1],0);flat(seamless,left,LX,back,pathC[0]);

  /* ── 천장: 흰 석고와 살이 든 긴 홈. 수장고 쪽은 폭 1.9m 에 열여섯 줄, 아카이브 쪽은 5m 에 마흔다섯 줄 ── */
  const top=(x0,x1,z0,z1,m=gypsum,y=H)=>flat(m,x0,x1,z0,z1,y,true);
  // 긴 등은 2.4m 안팎으로 나눠 적는다(한 줄로 적으면 구운 빛에 얼룩이 생긴다)
  function glow(x,y,z,w,d,o){const n=Math.ceil(Math.max(w,d)/2.4),q=w>d;for(let i=0;i<n;i++){const t=(i+.5)/n-.5;c.lamp(x+(q?t*w:0),y,z+(q?0:t*d),q?w/n:w,q?d:d/n,o);}}
  const spotlight=(x,z,k=.72)=>{c.part("downlight",x,H,z,{s:k,c:0xfff0d6});c.lamp(x,H-.012,z,.16*k,.16*k,{i:8,c:0xfff0d6});};
  function fins(a,b,z,w,n,color){
    const g0=z-w/2,g1=z+w/2,d=.34,y=H+d,x=(a+b)/2;
    top(a,b,g0,g1,groove,y);for(const s of sides)box(b-a,d,.02,groove,x,H+d/2,z+s*(w/2+.01),no);for(const e of [a,b])box(.02,d,w,groove,e+(e===a?-.01:.01),H+d/2,z,no);
    const m=Math.ceil((b-a)/12);for(let i=0;i<n;i++)for(let k=0;k<m;k++)c.part("slat",a+(b-a)*(k+.5)/m,H+.10,g0+.16+(w-.32)*(i+.5)/n,{size:[(b-a)/m-.004,1,1],c:color});
    for(const s of sides){box(b-a,.03,.05,lit,x,H+.03,z+s*(w/2-.05),no);glow(x,H+.012,z+s*(w/2-.05),b-a,.06,{i:1.7,c:0xfff4e2});}
  }
  fins(5.3,50.9,aisle,1.9,16,0xe4e0d8);fins(-29.6,-5.3,-5.57,5.0,45,0xaaa69f);
  top(RX,right,aisle+.95,0);top(RX,right,glassZ,aisle-.95);top(RX,5.3,aisle-.95,aisle+.95);top(50.9,right,aisle-.95,aisle+.95);
  top(left,LX,-3.07,0);top(left,LX,-9.824,-8.07);top(left,-29.6,-8.07,-3.07);top(-5.3,LX,-8.07,-3.07);
  top(LX,RX,-9.824,0);
  for(const z of [-1.5,-6.35])for(let x=7;x<51;x+=1.875)spotlight(x,z);
  for(const z of [-.95,-8.9])for(let x=-33.6;x<-5.6;x+=1.875)if(z<-5||x>-29)spotlight(x,z);
  for(const s of sides){box(8.783,.02,.084,lit,0,H-.011,-4.84+s*4.42,no);box(.089,.02,8.778,lit,s*4.4,H-.011,-4.84,no);glow(0,H-.022,-4.84+s*4.42,8.78,.09,{i:1.5,c:0xfff4e2});glow(s*4.4,H-.022,-4.84,.09,8.78,{i:1.5,c:0xfff4e2});}
  for(const [x,z] of [[-2.2,-3],[2.2,-3],[-2.2,-6.6],[2.2,-6.6]])spotlight(x,z,.9);

  /* ── 벽과 기둥 ── */
  wall(left,-31.018,.061);wall(LX+.104,-1.176,.061);wall(1.176,right,.061);
  box(2.352,H-2.47,.12,plaster,0,(H+2.47)/2,.061,no);partition(-1.176,1.176,-.007,.129);
  side(left-.068,back,0);side(right+.068,back,0);
  side(RX,-9.82,-5.778);side(RX,-3.427,0);side(LX,-9.897,-6.794);side(LX,-4.294,0);
  for(const [x,z] of [[RX,aisle],[LX,-5.54]])box(.155,.48,2.51,plaster,x,H-.24,z,no);
  for(let i=-4;i<=1;i++)pillar(i,front);
  for(let i=2;i<=6;i++)pillar(i,front,true);
  wall(-17.7,-4.0,-9.824);wall(-1.66,1.735,-9.824);wall(4.085,5.02,-9.824);for(const x of [-2.83,2.91])box(2.35,H-2.47,.12,plaster,x,(H+2.47)/2,-9.824,no);
  wall(left,-27.358,-9.824);side(-27.358,back,-9.824);side(-17.7,back,-9.824);wall(-27.358,-17.7,back);
  // Keep every tap outside the staff areas, including diagonal turns.
  solid(left,-27.358,back,-9.829);solid(-17.7,5.02,back,-9.829);
  yield;

  /* ── 글자판 한 장 ── */
  const words=[[L("관정관 2층","Kwanjeong 2F"),"HERITAGE LOUNGE"],[L("나가는 곳","Exit"),"EXIT"],[L("본관 열람실","Reading room"),"MAIN LIBRARY"]];
  const sheetA=tex(1024,1024,(g,w,h)=>{
    g.fillStyle="#2e3030";g.fillRect(0,0,w,h);
    words.forEach(([a,b],i)=>{const y=i*112;g.fillStyle="#fffff3";g.textAlign="center";g.font="bold 41px sans-serif";g.fillText(a,224,y+55,424);g.fillStyle="#d3bd99";g.font="21px sans-serif";g.fillText(b,224,y+91,420);});
    for(const s of [0,1]){
      const x=448+s*192,base=s?"#203b47":"#6d483b";g.save();g.beginPath();g.rect(x,0,192,416);g.clip();g.translate(x,0);g.fillStyle=base;g.fillRect(0,0,192,416);
      g.fillStyle=s?"#81adad":"#d7ad7a";g.beginPath();g.arc(42,190,125,-pi*.45,pi*.458);g.fill();for(let j=0;j<34;j++){g.fillStyle=base;g.fillRect(j*5.82,70,2.562,173);}
      g.fillStyle="#fff5db";g.textAlign="left";g.font="bold 19px serif";g.fillText("SNU   /   04",18,37);g.font="bold 21px sans-serif";g.fillText(s?L("보이는 수장고","Visible Storage"):L("박완서 아카이브","Park Wansuh"),16,325,164);
      g.font="15px sans-serif";g.fillText(s?"COLLECTIONS":"ARCHIVE",17,359,156);g.fillRect(18,383,149,2);g.restore();
    }
    g.save();g.translate(0,420);g.fillStyle="#faf7ec";g.fillRect(0,0,576,320);g.fillStyle="#2c3537";g.textAlign="left";g.font="bold 30px serif";g.fillText("SNU   HERITAGE   LIBRARY",31,54);g.fillStyle="#856742";g.fillRect(33,74,506,2);
    g.font="bold 47px sans-serif";g.fillText(L("←   박완서 아카이브","←   Park Wansuh Archive"),32,157,493);g.textAlign="right";g.fillText(L("보이는 수장고   →","Visible Storage   →"),540,229,493);g.fillStyle="#375766";g.textAlign="left";g.font="bold 30px sans-serif";g.fillText(L("↓   1층 미디어월","↓   1F media wall"),32,297,493);g.restore();
    g.fillStyle="#121b34";g.fillRect(840,0,120,360);g.textAlign="center";g.fillStyle="#fff2dd";g.font="36px serif";g.fillText("SNU",900,228);g.fillRect(864,243,72,2);g.font="18px serif";g.fillText("1946",900,270);
    // 유리문 너머로 비치는 밝은 통로
    const a=g.createLinearGradient(0,420,0,1000);for(const [v,k] of [[0,"#76898e"],[.246,"#ced6cf"],[.62,"#e0ddce"],[1,"#a8a69b"]])a.addColorStop(v,k);g.fillStyle=a;g.fillRect(600,420,400,580);g.fillStyle="#fff7df50";for(let i=0;i<6;i++)g.fillRect(630+i*62,420,18,580);
  });
  const cards=[];
  const card=(x,y,z,ry,w,h,cut)=>cards.push([x,y,z,ry,w,h,cut]);
  function door(x,z,s,i,id,n,fn){
    const r=s<0?pi:0,at=z+s*.09;
    box(2.352,2.47,.05,black,x,1.235,z-s*.03,no);
    c.part("frame-door",x,0,at,{yaw:r,size:[2.3,2.43,1],c:0x3a3836});card(x,1.2,z+s*.02,r,2.2,2.36,[600,420,400,580]);
    for(const a of sides){c.part("leaf-glass",x+a*.555,0,at,{yaw:r,size:[1.09,2.36,1]});c.part("pull-bar",x+a*.12,.75,at+s*.015,{yaw:r,size:[1,.72,1]});}
    box(1.962,.475,.043,bronze,x,2.62,z+s*.105,{cast:false});card(x,2.62,z+s*.129,r,1.924,.451,[0,i*112,448,112]);
    spot({id,x,z:z+s*2.093,r:id==="exit"?1.62:1.194,n,pick:[x,1.245,z+.18*s,2.343,2.502,.098],fn(){fn();return false;}});
  }
  door(0,-.03,-1,0,"cross",L("관정관 2층으로","Kwanjeong 2F"),()=>IndoorAccess.crossLibrary(c.def.id));
  door(2.91,-9.764,1,1,"exit",L("밖으로 나가기","Go outside"),()=>Rooms.close());
  door(-2.83,-9.764,1,2,"stacks",L("본관 열람실로","Go to the reading room"),()=>IndoorAccess.goFloor(c.def.id,"gw-library"));
  // The spine turns here. The wayfinding stays legible from either entrance.
  for(const s of sides){
    const x=s>0?4.978:-4.923,z=s>0?-6.911:-3.013;
    box(.03,1.82,.85,bronze,x+s*.016,1.403,z,no);card(x,1.403,z,-s*pi/2,.813,1.782,[448+(s>0?192:0),0,192,416]);
    box(.143,.041,.934,lit,x,2.374,z,no);
  }
  box(2.285,1.322,.04,plaster,0,1.527,-9.735,no);card(0,1.527,-9.70,0,2.21,1.23,[0,420,576,320]);
  for(const s of sides)box(.03,1.44,.03,lit,s*1.18,1.5,-9.735,no);
  spot({id:"media",x:-.57,z:-8.945,r:.747,n:L("1층 미디어월로","1F media wall"),
    pick:[0,1.09,-9.663,2.18,.335,.036],fn(){
      IndoorAccess.goFloor(c.def.id,"gw-mediahall");return false;
    }});
  // 로비의 진열장 둘
  for(const x of [-6.132,6.128]){c.part("ht-case",x,0,-2.42,{yaw:pi});solid(x-.78,x+.78,-2.76,-2.09);}
  yield;

  /* ── 보이는 수장고: 유리벽 30m, 앞줄 투명 선반과 펼친 옛 책, 뒤로 흰 서가 ── */
  const start=6.31,end=49.91,span=end-start,center=(start+end)/2;
  partition(5,right,back,-6.841);
  flat(storeWall,5,right,glassZ,back,.012);quad(storeWall,[[5,0,back+.02],[right,0,back+.02],[right,H+.4,back+.02],[5,H+.4,back+.02]]);
  for(const [a,b] of [[RX,start],[end,right]])box(b-a,H,.16,plaster,(a+b)/2,H/2,glassZ,no);
  box(span,.25,.12,steel,center,.125,glassZ,no);box(span,.04,.2,steel,center,.262,glassZ,no);box(span,.03,.05,steel,center,H-.015,glassZ,no);
  {
    const n=16,w=span/n;panel(span,H-.29,glass,center,(H+.27)/2,glassZ+.02);
    for(let i=0;i<=n;i++){const x=start+w*i;box(.006,H-.29,.014,steel,x,(H+.27)/2,glassZ+.02,no);for(const s of sides)if(i+s*.5>0&&i+s*.5<n)box(.05,.075,.04,black,x+s*.42,H-.05,glassZ+.02,no);}
    const m=32,p=span/m;for(let i=0;i<m;i++)c.part("ht-show",start+p*(i+.5),.25,glassZ-.36,{s:[p/1.36,1.12,1]});
    // 안쪽 서가 두 줄, 다섯 칸마다 통로
    for(const [z,o] of [[-9.05,0],[-11.35,2.1]])for(let i=0;i<46;i++)if(i%7<6)c.part("ht-rack",start+.6+o*.3+i*.93,0,z,{yaw:rand()<.5?0:pi});
    for(let i=2;i<=6;i++)box(.7,H+.4,.71,storeWall,axis+i*grid+.05,(H+.4)/2,-10.2,no);
    // 환한 판등 격자
    top(5,right,back,glassZ,storeWall,H+.36);
    for(let i=0;i<34;i++)for(let j=0;j<5;j++){c.part("light-panel",start+1.0+i*1.27,H+.36,-7.75-j*1.45,{size:[1.18,0,1.30]});c.lamp(start+1.0+i*1.27,H+.35,-7.75-j*1.45,1.16,1.28,{i:.58,c:0xfbfdff});}
  }
  spot({id:"case",x:13.68,z:-5.64,r:.928,pick:[14.072,1.015,-6.844,2.532,1.61,.104],
    n:L("보이는 수장고","Visible storage"),
    d:L("유리 너머 앞줄은 전시대, 뒤쪽은 책을 보관하는 서가예요.",
      "Display stands line the front. Storage shelves sit farther behind the glass.")});
  // 흰 인조석 긴의자. The long free aisle stays clear of benches and reading groups.
  const bench=surf("epoxy",{c:0xefece5,s:.5});
  for(let i=0;i<6;i++){const x=9.69+grid*i,z=-5.796,w=3.431;box(w-.19,.10,.386,black,x,.05,z,no);c.box(w,.33,.5,bench,x,.265,z);solid(x-w/2,x+w/2,z-.259,z+.259);}
  yield;

  /* ── 뒤 벽 가득 환한 책장, 기둥 사이 소파 묶음 ── */
  {
    const n=23,x0=6.0,w=(right-.6-x0)/n,h=(2.36-.47)/5;
    for(let i=0;i<n;i++){
      const x=x0+w*(i+.5),z=-.20;c.part("ht-lit",x,0,z,{yaw:pi,s:[w/1.92,1,1]});
      for(let j=0;j<5;j++)for(const u of [-.64,0,.64]){
        if(rand()<.07)continue;const k=.60*(rand()<.3?.55+rand()*.35:1);
        c.part(pick(["books-a","books-b","books-c"]),x-u*w/1.92+(.30-k/2)*(rand()<.5?1:-1)*.5,.475+h*j,z-.0,{yaw:pi,size:[k/.86,1,1]});
      }
    }
  }
  for(let i=0;i<5;i++){
    const x=16.25+i*grid,sofa=(id,x,z,yaw,w,d)=>{c.part(id,x,0,z,{yaw});solid(x-w/2,x+w/2,z-d/2,z+d/2);};
    sofa("ht-sofa3",x,-1.02,pi,3.18,.98);c.part("ht-lamp",x-1.40,.195,-1.0,{});
    c.part("ht-table",x,0,-2.62,{});solid(x-.575,x+.575,-3.2,-2.04);c.part("it-books",x+.2,.30,-2.5,{yaw:.6,c:pick([0x7a3b36,0x2f4a63,0xc9b88f])});if(i%2)c.part("it-cup",x-.28,.30,-2.75,{c:0xd9d5ca});
    for(const s of sides){if((i+(s>0?1:0))%2)sofa("ht-sofa2",x+s*2.36,-2.02,-s*pi/2,.98,2.42);else sofa("ht-otto",x+s*2.2,-2.3,pi/2,.72,1.62);}
  }
  // Daylight at the far end of the room.
  const daylight=basic(night?0x3c4350:0xf6faf6);
  box(.087,2.447,1.874,stone,right-.039,1.366,aisle,no);box(.073,2.263,1.732,daylight,right-.082,1.366,aisle,no);
  for(let j=0;j<5;j++)box(.075,2.26,.036,bronze,right-.129,1.36,aisle+(j-2)*.42,no);
  c.window(right-.17,1.366,aisle,1.73,2.26,{ry:-pi/2,sky:1});partition(right-.196,right,aisle-1.002,aisle+1.002);
  yield;

  /* ── 박완서 아카이브 쪽: 갈색 틀 창 열 칸과 창 밑 참나무 긴의자, 창 위 간접등 ── */
  // The windows look back into the Path of Truth, not out over the campus.
  const winA=-29.222,wins=10,WL=winA-1.25,WR=winA+1.25+2.5*(wins-1);
  partition(-31.02,-4.924,-.061,.49);
  {
    const put=(a,b,y0,y1)=>{if(b-a>.01)quad(plaster,[[b,y0,0],[a,y0,0],[a,y1,0],[b,y1,0]]);};
    put(-31.02,WL,0,H);put(WR,-4.924,0,H);
    for(let i=0;i<wins;i++){const x=winA+2.5*i;c.part("mb-win",x,0,0,{yaw:pi});c.window(x,1.76,-.01,2.06,1.92,{ry:pi,sky:.55});put(x-1.25,x-1.03,0,H);put(x+1.03,x+1.25,0,H);put(x-1.03,x+1.03,0,.80);put(x-1.03,x+1.03,2.72,H);
      if(i)box(.34,H,.16,plaster,x-1.25,H/2,-.08,no);}
    box(25,.06,.14,plaster,(WL+WR)/2,2.80,-.10,no);box(24.9,.012,.05,lit,(WL+WR)/2,2.84,-.10,no);glow((WL+WR)/2,2.765,-.10,24.9,.06,{i:1.1,c:0xffedd0});
    for(let i=0;i<3;i++)c.part("ht-winseat",-25.77+i*8,0,-.17,{yaw:pi,size:[7.96,1,1]});
  }
  solid(-29.709,-5.841,-.974,0);
  for(const x of [-28.56,-26.21,-23.85,-21.42,-18.85,-16.15,-13.66,-11.23,-8.58,-6.588]){c.part("ht-stool",x,0,-1.224,{yaw:rand()*3,s:.94});solid(x-.224,x+.224,-1.449,-1.002);}
  // 창 너머: 화강석 길, 흰 기둥, 라운지. Match the table, book rail and stair to
  // their coordinates in room-studygarden, turned half round. Outside the walk grid.
  {
    flat(stone,-35,3,.7,2.75,-.02);flat(oak,-18.65,3,2.75,8.5,-.02);flat(gypsum,-18.65,3,8.5,17,-.02);top(-18.65,3,3.35,17,gypsum,2.7);
    quad(plaster,[[3,2.7,3.35],[-35,2.7,3.35],[-35,8,3.35],[3,8,3.35]]);quad(plaster,[[-18.65,-.02,3.35],[-35,-.02,3.35],[-35,2.7,3.35],[-18.65,2.7,3.35]]);quad(plaster,[[-18.65,-.02,17],[-18.65,-.02,3.35],[-18.65,2.7,3.35],[-18.65,2.7,17]]);quad(plaster,[[3,-.02,17],[-18.65,-.02,17],[-18.65,2.7,17],[3,2.7,17]]);
    for(let i=0;i<8;i++){const x=-1.825-i*4.13;box(.596,2.714,.783,plaster,x,1.357,3.05,no);box(.624,.324,.811,stone,x,.162,3.05,no);}
    panel(38,3.0,daylight,-16,7.6,1.8,{rx:pi/2});glow(-16,3.4,1.8,38,2.4,{i:night?.1:1.2,c:0xe6eef6});// 지붕 빛은 굽는 높이 안에 둔다
    for(let i=0;i<5;i++)for(const s of sides)card(-3.4-i*5.725+s*.004,3.9,1.75,s*pi/2,1.12,3.36,[840,0,120,360]);
    c.part("gw-rail",-11.81,0,8.08,{});c.part("gw-bench",-11.31,0,6.22,{yaw:pi,size:[3.45,1,1]});c.part("gw-round",-11.37,0,4.92,{});c.part("gw-stair",-7.1,0,5.01,{yaw:pi});
    box(14.1,.045,1.2,oak,-9.94,.7125,11.85,no);for(let j=0;j<5;j++)c.part("gw-trestle",-16.4+j*3.2,0,11.85,{});
    for(let j=0;j<13;j++){c.part("gw-chair",-16.6+j*1.1,0,10.95,{yaw:(rand()-.5)*.2});}
    c.part("gw-pendant",-9.94,1.765,11.85,{size:[13.5,1,1]});for(let j=0;j<4;j++)c.part("gw-hang",-15+j*3.4,1.765,11.85,{size:[1.48,.9,1]});
    for(let i=0;i<18;i++)c.part(i%3?"gw-wall-p":"gw-wall-g",-17.9+i*.9,0,15.2,{yaw:pi});
    for(let i=0;i<4;i++)c.lamp(-15.6+i*3.9,2.69,8.5,3.4,1.4,{i:.6});
  }
  yield;

  /* ── 기둥 사이 낮은 유리문 책장, 물결 카운터, 진열장 ── */
  for(const [x0,n] of [[-24.05,4],[-16.55,4],[-9.2,2]])for(let i=0;i<n;i++){
    const x=x0+.7+1.4*i;c.part("ht-low",x,0,front,{});solid(x-.7,x+.7,front-.23,front+.23);
    for(const y of [.077,.464,.824])for(const s of sides)for(const u of [-.33,.33])if(rand()<.86)c.part(rand()<.1?"books-set":pick(["books-a","books-b","books-c"]),x+u,y,front+s*.10,{yaw:s>0?0:pi,size:[.62/.86*(.7+rand()*.3),1,1],c:pick([0x5d2a2e,0x26364f,0x7a5a3c,0x4c4a40])});
  }
  for(const x of [-14.7,-9.6]){c.part("ht-counter",x,0,-8.95,{});solid(x-1.8,x+1.8,-9.4,-8.5);c.part("it-laptop",x-.6,.955,-8.95,{yaw:pi,c:0x3a3d41});c.part("it-books",x+.9,.955,-8.9,{yaw:.5,c:0x7a5a3c});}
  c.part("ht-case",-28.831,0,-7.956,{});solid(-29.61,-28.05,-8.29,-7.62);

  /* ── 길 끝의 서재: 0.25m 높인 참나무 마루, 갈색 책장과 책상, 실내 정원 ── */
  // Its boundary follows the desk dais, so an approaching visitor can get right up to the edge.
  const stop=-29.713,rise=.25;
  solid(left,stop,-7.062,-.381);
  {
    const z0=-7.062,z1=-.381,zm=(z0+z1)/2,D=z1-z0;
    flat(deck,left,stop-.12,z0+.12,z1-.12,rise);box(stop-left-.10,.16,D-.10,stone,(left+stop)/2-.05,.08,zm,no);
    const lip=mat(0xb98a58,.5);cyl(.06,.06,D-.24,lip,stop-.12,rise-.06,zm,{rx:pi/2,seg:14,cast:false});for(const [z,s] of [[z0+.12,1],[z1-.12,1]])cyl(.06,.06,stop-left-.12,lip,(left+stop-.12)/2,rise-.06,z,{rz:pi/2,seg:14,cast:false});
    c.add(new T.Mesh(new T.SphereGeometry(.06,12,8),lip),stop-.12,rise-.06,z0+.12,no);c.add(new T.Mesh(new T.SphereGeometry(.06,12,8),lip),stop-.12,rise-.06,z1-.12,no);
    // 갈색 책장 다섯 폭과 책
    for(let i=0;i<5;i++){
      const z=-6.45+i*.92;c.part("shelf-wood",left+.16,rise,z,{yaw:pi/2,size:[.92,2.3,1],c:0x7a5236});
      for(let j=0;j<5;j++)if(rand()<.93)c.part(rand()<.22?"books-set":pick(["books-a","books-b","books-c"]),left+.17,rise+.08+j*.444+.004,z,{yaw:pi/2,size:[.82/.86,1,1],c:pick([0x6a3a2c,0x3f4a3c,0x5a4632,0x7c6a4a])});
    }
    const a=-32.35,b=-4.6,wood=mat(0x7d5535,.5),dark=mat(0x5a3a25,.55),paper=mat(0xf4ecd8,.9);
    box(.85,.045,1.9,wood,a,rise+.72,b,no);for(const s of sides){box(.72,.62,.42,dark,a,rise+.38,b+s*.70,no);box(.80,.05,.46,wood,a,rise+.045,b+s*.70,no);for(let j=0;j<3;j++){box(.012,.17,.36,wood,a+.364,rise+.17+.2*j,b+s*.70,no);box(.02,.018,.10,bronze,a+.378,rise+.18+.2*j,b+s*.70,no);}}
    box(.02,.42,.98,dark,a-.36,rise+.48,b,no);
    c.part("gw-chair2",a+.72,rise,b+.05,{yaw:-pi/2-.25});c.part("ht-lamp",a-.22,rise+.742,b+.72,{s:.85});c.part("it-note",a+.12,rise+.742,b,{yaw:pi/2,c:0x22324a});c.part("it-books",a-.05,rise+.742,b-.62,{yaw:.3,c:0x7a3b36});
    for(let j=0;j<5;j++)box(.215,.003,.30,paper,a+.02,rise+.744+j*.003,b+.38,{ry:(rand()-.5)*.25,cast:false});
    c.cyl(.045,.038,.09,mat(0x8fa39a,.3),a-.2,rise+.787,b-.32,{cast:false,seg:14});
    // 실내 정원: 잎 진 나무와 낮은 풀
    box(4.4,.10,1.15,mat(0x3a3029,1),(left+stop)/2-.1,rise+.03,-1.12,no);
    c.part("ht-tree",-32.0,rise+.05,-1.1,{s:1.22,yaw:.7});for(let i=0;i<46;i++)c.part("ht-fern",left+.35+rand()*4.3,rise+.07,-1.62+rand()*1.0,{s:.6+rand()*.55,yaw:rand()*6,c:pick([0x5f7f4a,0x4f7350,0x7c9455,0x6b7f58])});
    for(let i=0;i<5;i++)c.part(i%2?"rock-a":"rock-b",left+.6+i*.9,rise+.05,-1.58+rand()*.2,{s:.22+rand()*.16,yaw:rand()*6});
  }
  spot({id:"study",x:-28.52,z:-5.322,r:1.17,pick:[-31.862,1.129,-4.357,2.184,1.533,3.37],
    n:L("박완서 아카이브","Park Wansuh Archive"),
    d:L("서재 쪽에는 글을 쓰던 책상과 책장이 있어요. 창가를 따라가면 로비로 돌아갈 수 있어요.",
      "Notice the desk and bookshelves. Follow the windows back to the lobby.")});

  /* ── 기획전시 자리: 어두운 네모칸 천장, 기둥을 잇는 환한 띠등, 레일등 ── */
  top(-27.36,-17.7,back,-9.824,lattice,H+.3);for(const [a,b,z] of [[-27.36,-17.7,-9.83]])box(b-a,.3,.02,lattice,(a+b)/2,H+.15,z,no);
  for(let i=1;i<8;i++)box(.04,.05,5.27,black,-27.36+i*1.2,H+.27,-12.46,no);for(let i=1;i<4;i++)box(9.66,.05,.04,black,-22.53,H+.27,-9.83-i*1.3,no);
  for(const x of [-25.0,-20.05]){box(.75,.03,5.2,lit,x,H+.24,-12.46,no);c.lamp(x,H+.22,-12.46,.75,5.2,{i:1.0});}
  for(const x of [-23.6,-21.5]){box(.03,.03,4.6,black,x,H+.16,-12.4,no);for(let i=0;i<4;i++){const z=-14.3+i*1.2;cyl(.034,.034,.14,black,x,H+.05,z,{rx:i%2?.5:-.5,cast:false,seg:12});}}
  for(const x of [-25.679,-19.302]){c.part("ht-case",x,0,-12.012,{});solid(x-.864,x+.864,-12.458,-11.56);}
  // A two-layer, in-world section. The 1975 facade stays on the same
  // grid as the addition. Switching layers only updates one canvas.
  const memory=c.visitData.librarySection||(c.visitData.librarySection={joined:true});
  const bx=-22.538,bz=back+.137;
  function draw(g,w,h){
    g.save();g.scale(w/1056,h/528);
    g.fillStyle="#f6f1e4";g.fillRect(0,0,1056,528);
    g.fillStyle="#e5ded1";
    for(let j=0;j<83;j++)g.fillRect(39+12*j,96,.7,354);
    for(let j=0;j<30;j++)g.fillRect(39,96+12*j,979,.7);
    g.fillStyle="#1c3948";g.font="bold 33px sans-serif";
    g.fillText(L("도서관이 만나는 높이","Where the libraries meet"),41,65,712);
    g.font="bold 29px serif";g.textAlign="right";g.fillText(memory.joined?"1975   +   2015":"1975",1009,483);
    const scale=6.61,y=v=>391-(v-91.5)*scale;
    function block(x,wide,floors,color){
      g.fillStyle=color;g.fillRect(x,y(floors.at(-1)),wide,y(floors[0])-y(floors.at(-1)));
      g.fillStyle="#f4eddb";
      for(let i=0;i<floors.length-1;i++){
        const high=y(floors[i+1])+4,ht=y(floors[i])-high-2;
        for(let j=x+4;j<x+wide-7;j+=25)g.fillRect(j,high,20,ht);
      }
    }
    // Dimensions are approximate. These labels and level numbers match
    // the current layout, even while viewing the older silhouette.
    block(77,554,[91.5,96,100.5,105,109.5,114,118.5],"#967454");
    g.textAlign="left";g.fillStyle="#755435";g.font="bold 25px sans-serif";
    g.fillText(L("본관","Main Library"),76,204);
    g.fillStyle="#cabda5";g.fillRect(38,391,602,11);
    if(memory.joined){
      block(657,247,[100.5,105,109.5,114,118.5],"#38626c");
      block(631,301,[118.5,124.5,130.5,135.75,142.5],"#2c4d5c");
      g.fillStyle="#1b3f4b";g.fillText(L("관정관","Kwanjeong"),658,134);
      g.fillStyle="#cabda5";g.fillRect(640,y(100.5),352,11);g.fillRect(635,y(100.5),11,70);
      g.fillStyle="#b04b28";g.fillRect(427,y(105)-4,413,8);g.fillRect(444,y(105)-27,114,42);g.fillRect(695,y(105)-27,114,42);
      g.fillStyle="#fff8e4";g.font="bold 32px sans-serif";g.textAlign="center";
      g.fillText("4F",501,y(105)+6);g.fillText("2F",752,y(105)+6);
      g.fillStyle="#2a7464";g.fillRect(292,y(118.5)-5,370,7);
    }
    g.textAlign="left";g.fillStyle="#283a44";g.font="bold 28px sans-serif";
    g.fillText(memory.joined?L("본관 4층에서 관정관 2층으로","Main Library 4F connects to Kwanjeong 2F"):
      L("관정관이 생기기 전의 본관","The Main Library before the extension"),43,483,850);
    g.restore();
  }
  const sheet=tex(low?792:1056,low?396:528,draw);
  box(3.49,1.762,.05,bronze,bx,1.541,bz-.031,{cast:false});
  panel(3.421,1.711,c.mat(0xffffff,.7,{map:sheet}),bx,1.541,bz+.013,no);
  spot({id:"fold",x:bx,z:-10.464,r:1.079,pick:[bx,1.541,bz,3.453,1.77,.144],
    n:L("도서관 단면 바꾸기","Switch views"),fn(){
      memory.joined=!memory.joined;
      const a=sheet.image;draw(a.getContext("2d"),a.width,a.height);sheet.needsUpdate=true;
      return memory.joined?L("같은 높이예요. 본관 4층에서 관정관 2층으로 걸어갈 수 있어요.",
        "Same level. Walk from the Main Library's 4F to Kwanjeong 2F."):
        L("1975년 본관 모습이에요. 한 번 더 누르면 관정관이 겹쳐져요.",
          "The 1975 library. Press again to add Kwanjeong.");
    }});
  /* ── 글자판과 휘장을 한 메시로 ── */
  {
    const p=[],n=[],u=[],ix=[];
    for(const [x,y,z,ry,w,h,[a,b,e,f]] of cards){
      const k=p.length/3,cx=Math.cos(ry),sx=Math.sin(ry);
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(x+cx*i*w/2,y+j*h/2,z-sx*i*w/2);n.push(sx,0,cx);u.push((a+(i+1)/2*e)/1024,1-(b+(1-j)/2*f)/1024);}
      ix.push(k,k+1,k+2,k,k+2,k+3);
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("normal",new T.Float32BufferAttribute(n,3));g.setAttribute("uv",new T.Float32BufferAttribute(u,2));g.setIndex(ix);
    c.add(new T.Mesh(g,mat(0xffffff,.6,{map:sheetA})),0,0,0,no).name="heritage-signs";
  }
  finish();
}
})();
