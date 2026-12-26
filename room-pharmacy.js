/* 21동 약학박물관 1층, 3층, 4층 (room-pharmacy.js)
   근거: 메디파나뉴스 탐방 사진(2025-06-27)과 약학박물관 누리집의 층별 안내, 상설전시 소개.
   1층은 사진대로: 검은 벽에 가는 주황 선, 검은 격자를 매단 낮은 천장, 짙은 회색 바닥, 검은 받침의 유리 진열장 줄, 약병과 약갑이 가득한 벽장, 끝 벽의 나무 벽감.
   3층(간행물과 국제교류 기념품)과 4층(약연과 약절구, 옛 연구 기기)은 사진이 없어 누리집에 적힌 전시품 종류와 같은 박물관 기획전시실의 옅은 민트 벽, 붉은 글판, 밝은 바닥을 따랐다.
   전시품과 글은 지어낸 모양이다. 책, 회전대, 저울 놀이와 도장은 게임 것이다. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-pharmacy"])return;
const {L}=PlayKit,pi=Math.PI,HP=pi/2,sides=[-1,1];
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const floors=[
 {id:"gw-pharmacy",f:1,n:L("1층 가산약학역사실","1F Gasan History Gallery"),
  hint:L("책장을 넘겨 두 연도를 읽고 인장을 찍어 보세요.","Read both dates in the book, then press the seal."),
  a:L("연대기","Chronicle"),b:L("인장","Seal")},
 {id:"gw-exchange",f:3,n:L("3층 백우현홀","3F Baek Woo Hyun Hall"),
  hint:L("회전대에서 별 모양 기념품을 찾아 엽서에 담으세요.","Turn the display to the star, then print a postcard."),
  a:L("회전대","Carousel"),b:L("엽서","Postcard")},
 {id:"gw-balance",f:4,n:L("4층 약학전시홀","4F Pharmacy Exhibition Hall"),
  hint:L("두 종류의 추로 저울의 수평을 맞춰 보세요.","Level the balance using two kinds of weights."),
  a:L("1g 추","1 g weight"),b:L("2g 추","2 g weight")}
];
const card=L("관람권","Museum pass"),exit=L("출구","Exit");
const X=6.5,Z=7.5,H=2.95,CX=4.95,CZ=1.7;// 방 반폭, 반길이, 천장, 관람권 판 앞자리
const SPOTS=[{a:[0,-4.35],b:[-4.25,-1.2]},{a:[0,-.75],b:[-4.25,-1.2]},{a:[-.72,-1.15],b:[.72,-1.15]}];
const walk=(id,n,yaw=0,pitch=0,focus)=>({id,n,walk:id,yaw,pitch,focus});
for(const [i,stop] of floors.entries()){
 const others=floors.filter(d=>d!==stop);
 const focus=i===2?{x:0,y:1.2,z:-2.5,within:2.6}:null;
 Rooms.register(stop.id,{
  dong:"21",floor:stop.f,n:stop.n,sub:stop.hint,icon:"🏛",batch:true,first:true,h:H,bright:i===0?.72:.92,
  kits:i===2?["in-eng-mus","in-eng-old","indoor-door","indoor-fix","indoor-desk"]:i===1?["in-eng-mus","in-eng-old","indoor-door","indoor-fix"]:["in-eng-mus","indoor-door","indoor-fix"],
  bounds:{x0:-X,x1:X,z0:-Z,z1:Z},spawn:{x:0,z:5.0,cam:0,pitch:.02},
  liftSpawn:{x:-2.75,z:5.0,cam:-.36,pitch:.02},
  cams:[walk("a",stop.a,i===2?-.3:0,i===2?.2:.1,focus),
        walk("b",stop.b,i===2?.3:HP,i===2?.2:.2,focus),walk("card",card,-HP,.02),
        ...others.map(o=>walk("to"+o.f,o.f+"F",pi,-.02)),walk("exit",exit,pi,-.02)],
  build(c){return gallery(c,i,stop,others);}
 });
}
function* gallery(c,i,stop,others){
 const {TH:T,box:B,panel:P,cyl:C,mat:M,tex,solid,spot,scene,visitData:d,low}=c,no={cast:false};
 d.seals??=0;d.page??=0;d.object??=0;d.ones??=0;d.twos??=0;
 const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
 const part=(id,x,y,z,o)=>c.part(id,x,y,z,{age:.1,...o});
 const black=i===0,paper=M(0xf4ecd8,.85),charcoal=M(0x1c1d1f,.6),brass=M(0xc99a4c,.32,{metalness:.55}),
       trim=M([0x2a2422,0x5c2126,0x5c2126][i],.6),accent=M([0x9a382a,0x0a6f77,0x46735c][i],.7),wood=c.surf("wood-panel",{c:0xb9854f}),orange=M(0xc9692f,.55);
 const wall=c.surf("paint",{c:black?0x1d1e20:i===1?0xcfd9d0:0xdddfda}),floor=c.surf("vinyl",{c:black?0x505256:0xbfc2c1});
 const box=(w,h,dd,m,x,y,z,o)=>B(w,h,dd,m,x,y,z,{cast:false,...o});

 /* 방: 벽, 바닥, 드러난 천장 */
 c.floor(P(2*X,2*Z,floor,0,0,0,{rx:-HP}));P(2*X,2*Z,c.surf("paint",{c:0x141516}),0,H,0,{rx:HP});
 P(2*Z,H,wall,-X,H/2,0,{ry:HP});P(2*Z,H,wall,X,H/2,0,{ry:-HP});P(2*X,H,wall,0,H/2,-Z);P(2*X,H,wall,0,H/2,Z,{ry:pi});
 const skirtC=black?0x0f1011:0x55575a;for(const [x,z,w,ry] of [[0,-Z,2*X,0],[0,Z,2*X,pi],[-X,0,2*Z,HP],[X,0,2*Z,-HP]])part("skirt",x,0,z,{size:[w,1,1],c:skirtC,yaw:ry});
 if(black){// 주황 선: 세로는 1.5m 마다, 가로는 두 줄
  for(const s of sides){for(let k=0;k<=9;k++)box(.006,H,.012,orange,s*(X-.003),H/2,-Z+.75+k*1.5);for(const y of [.42,2.38])box(.006,.012,2*Z,orange,s*(X-.003),y,0);}
  for(let k=-4;k<=4;k++)for(const s of sides)if(s<0||Math.abs(k*1.5)>1.4)box(.012,H,.006,orange,k*1.5,H/2,s*(Z-.003));for(const y of [.42,2.38])box(2*X,.012,.006,orange,0,y,-Z+.003);
  // 매단 검은 격자 1.8m 칸
  for(let a=0;a<7;a++)for(let b=0;b<8;b++)part("louver",-5.52+a*1.84,H-.24,-6.5+b*1.857,{size:[1.72,1,1.74]});
 }else{
  for(let a=0;a<3;a++)for(let b=0;b<4;b++){const x=-3.9+a*3.9,z=-5.4+b*3.6;part("light-panel",x,H-.16,z,{size:[1.195,0,.295],c:0xffffff});box(1.2,.04,.3,charcoal,x,H-.138,z);for(const s of sides)box(.012,.12,.012,charcoal,x+s*.5,H-.06,z);c.lamp(x,H-.175,z,1.16,.26,{c:0xfffaf0});}
  for(const x of [-5.6,5.6])part("duct-round",x,H-.26,0,{size:[2*Z-.6,.8,.8],c:0x2a2c2e,yaw:HP});for(const x of [-2,2.1])C(.035,.035,2*Z-.3,charcoal,x,H-.12,0,{rx:HP,cast:false});
 }
 // 스포트: 천장에 매단 검은 통. 물건 위에만 단다
 const bulb=flat(0xfff0d2),spots=(x,z,k=1)=>{C(.036,.036,.13,charcoal,x,H-(black?.33:.12),z,{seg:12,cast:false});C(.03,.03,.006,bulb,x,H-(black?.398:.188),z,{seg:12,cast:false});c.lamp(x,H-(black?.40:.19),z,.07,.07,{c:0xffe9c6,i:26*k});};
 yield;

 /* 글판과 표지: 그림 한 장에 여러 칸 */
 function sheet(w,h,n,draw){
  const map=tex(w,h*n,(g)=>{for(let k=0;k<n;k++){g.save();g.beginPath();g.rect(0,k*h,w,h);g.clip();g.translate(0,k*h);draw(g,k,w,h);g.restore();}}),m=M(0xffffff,.75,{map}),g0=[];
  return Object.assign((k,W,Ht,x,y,z,o)=>{const g=g0[k]??=(()=>{const q=new T.PlaneGeometry(1,1),u=q.attributes.uv;for(let j=0;j<4;j++)u.setY(j,1-(k+1-u.getY(j))/n);return q;})();const q=new T.Mesh(g,m);q.scale.set(W,Ht,1);return c.add(q,x,y,z,{cast:false,...o});},{map});
 }
 const heads=[[L("약학 교육의 시작","The first pharmacy course"),L("약초와 약장","Herbs and the drug chest"),L("약이 되기까지","How a medicine is made"),L("약국의 풍경","Inside a pharmacy")],
  [L("모아 온 간행물","Collected journals"),L("바다 건너온 선물","Gifts from abroad"),L("서로 배우는 길","Learning from each other"),L("책으로 이은 우정","A friendship in books")],
  [L("갈고 빻는 도구","Grinding tools"),L("달고 재는 도구","Weighing tools"),L("들여다보는 도구","Tools for looking"),L("성분을 읽는 기계","Machines that read molecules")]][i];
 const ink=black?["#24262a","#f3f1ea","#d9793c"]:["#5c2126","#fbf3e6","#f0c9a0"];
 const text=sheet(low?256:512,low?128:256,4,(g,k,w,h)=>{
  g.scale(w/512,h/256);g.fillStyle=ink[0];g.fillRect(0,0,512,256);g.fillStyle=ink[2];g.font="bold 20px monospace";g.fillText("0"+(k+1),24,42);g.fillRect(24,54,60,3);
  g.fillStyle=ink[1];g.font="bold 34px sans-serif";g.fillText(tr(heads[k]),24,100,462);g.globalAlpha=.55;for(let j=0;j<6;j++)g.fillRect(24,130+j*17,j===5?210:430-(j*37+k*53)%70,4);
 });
 const label=(k,x,y,z,ry,w=1.5)=>{const nx=Math.sin(ry),nz=Math.cos(ry);box(Math.abs(nz)*w+Math.abs(nx)*.02,w/2,Math.abs(nx)*w+Math.abs(nz)*.02,charcoal,x+nx*.012,y,z+nz*.012);text(k,w-.01,w/2-.01,x+nx*.0235,y,z+nz*.0235,{ry});};
 yield;

 /* 문 셋: 가운데 유리문, 양옆 승강기 */
 const plate=sheet(512,96,3,(g,k,w,h)=>{g.fillStyle=k?"#22262a":"#f4f1ea";g.fillRect(0,0,w,h);g.fillStyle=k?"#f8f6ef":"#3a2a20";g.font="bold 46px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(tr(k?others[k-1].n:exit),w/2,h/2,w-40);});
 for(const x of [-4.2,0,4.2]){
  const k=x<0?0:1,dest=others[k],n=x?dest.n:exit;
  if(x){part("elev-frame",x,0,Z,{size:[1,2.1,1],yaw:pi});for(const s of sides)part("elev-leaf",x+s*.25,.01,Z-.012,{size:[.5,2.09,1],yaw:pi});part("elev-panel",x-.82,1.05,Z,{yaw:pi});plate(k+1,1.3,.244,x,2.52,Z-.02,{ry:pi});}
  else{// 밝은 현관 쪽으로 난 유리문
   box(2.02,2.3,.02,M(0xe4e0d6,.5,{emissive:0xf4eee0,emissiveIntensity:.55}),0,1.15,Z-.004);for(const s of sides){part("leaf-glass",s*.48,.01,Z-.05,{size:[.95,2.24,1],yaw:pi});box(.035,.9,.05,charcoal,s*.1,1.15,Z-.10);box(.06,2.36,.10,charcoal,s*1.02,1.18,Z-.05);}box(2.1,.08,.10,charcoal,0,2.33,Z-.05);
   c.window(0,1.15,Z-.07,1.9,2.2,{ry:pi,sky:.35});part("exit-sign",0,2.58,Z,{yaw:pi});
  }
  solid(x-1.05,x+1.05,Z-.12,Z);
  spot({id:x?"to"+dest.f:"exit",n,x,z:Z-1.05,r:.5,pick:[x,1.2,Z-.08,2.1,2.5,.3],fn(){
   if(x)IndoorAccess.goFloor(stop.id,dest.id);else Rooms.close();
   return false;
  }});
 }

 /* 오른쪽 벽의 관람권 판 */
 const ticket=tex(768,512,()=>{}),g=ticket.image.getContext("2d");
 box(.05,1.12,1.64,charcoal,X-.025,1.55,CZ);P(1.56,1.04,flat(0xffffff,ticket),X-.052,1.55,CZ,{ry:-HP});box(.03,.05,1.5,orange,X-.02,2.16,CZ);spots(X-1.1,CZ);
 function draw(){
  g.fillStyle="#fff0ce";g.fillRect(0,0,768,512);g.lineWidth=5;g.strokeStyle="#ba8043";g.strokeRect(14,14,740,484);
  g.fillStyle="#482a1c";g.textAlign="center";g.font="bold 50px sans-serif";
  g.fillText(tr(L("약학박물관 관람권","Pharmacy Museum Pass")),384,98,675);
  g.font="28px monospace";g.fillText("SNU   /   21     1915 — 2015",384,150);
  for(const [j,v] of floors.entries()){
   const stamped=d.seals&(1<<j);
   g.save();g.translate(162+222*j,289);g.rotate(stamped?[-.16,.08,-.11][j]:0);
   g.strokeStyle=g.fillStyle=stamped?["#a83927","#0c6576","#30715b"][j]:"#cebfa8";
   for(const r of [77,87]){g.beginPath();g.arc(0,0,r,0,pi*2);g.stroke();}
   g.font="bold 54px monospace";g.fillText(v.f+"F",0,15);
   if(stamped){g.font="bold 27px sans-serif";g.fillText("SNU",0,-36);g.fillText("✓",0,53);}
   g.restore();
  }
  g.font="bold 34px sans-serif";g.fillStyle="#713b24";g.fillText(status(),384,455,684);ticket.needsUpdate=true;
 }
 function status(){
  const n=floors.filter((_,j)=>d.seals&(1<<j)).length;
  return tr(n===3?L("세 전시실 관람 완료","All three galleries complete"):L("모은 도장","Stamps collected"))+"  "+n+"/3";
 }
 function stamp(){
  d.seals|=1<<i;draw();return status();
 }
 draw();yield;
 spot({id:"card",n:card,x:CX,z:CZ,r:1.0,pick:[X-.08,1.55,CZ,.2,1.2,1.7],fn(){
  return status()+(d.seals===7?"":"   /   "+floors.filter((_,j)=>!(d.seals&(1<<j))).map(f=>f.f+"F").join("  "));
 }});
 c.host({key:stop.id,role:"admin",x:3.1,z:5.55,dir:-2.5,tx:2.5,tz:4.7,top:["#7b3728","#264965","#345849"][i],
   name:L("해설사에게 묻기","Ask the guide"),lines:[stop.hint,L("층마다 도장을 모아 오른쪽 벽의 관람권을 확인하세요. 밖으로 나가면 새 관람이 시작돼요.","Check your stamps on the pass on the right wall. Leaving the building starts a new visit.")]});
 solid(2.86,3.34,5.31,5.79);

 // 자리의 좌표계: 벽을 등지고 선 물건 안의 자리를 방 좌표로
 const at=(x,z,ry)=>(u,v,w)=>[x+u*Math.cos(ry)+w*Math.sin(ry),v,z-u*Math.sin(ry)+w*Math.cos(ry)];
 const kit={...c,B:box,flat,wood,paper,brass,trim,charcoal,accent,orange,stamp,status,part,at,spots,label,sheet,wall,X,Z,H,no};
 if(i===0)yield* historyHall(kit);else if(i===1)yield* exchangeHall(kit);else yield* instruments(kit);
}
// 벽장 하나: 다섯 단에 물건을 늘어놓는다. fill(단, 칸, 자리함수) 이 한 칸을 채운다
const TIERS=[.556,.868,1.178,1.488,1.768];
function cabinet(c,x,z,ry,w,cols,fill){
 const {part,at,solid}=c,q=at(x,z,ry);part("case-shelf",x,0,z,{size:[w,1,1],yaw:ry});
 for(let r=0;r<5;r++)for(let k=0;k<cols;k++)fill(r,k,(o,id,u=0,dz=0)=>{const [a,y,b]=q(-w/2+.09+(k+.5)*(w-.18)/cols+u,TIERS[r]+.004,.19+dz);part(id,a,y,b,{yaw:ry,...o});});
 const [lx,ly,lz]=q(0,2.02,.30);c.lamp(lx,ly,lz,w-.2,.03,{ry,c:0xf6f8ff,i:9});
 const s=Math.abs(Math.sin(ry)),e=Math.abs(Math.cos(ry)),[mx,,mz]=q(0,0,.19);solid(mx-(e*w/2+s*.2),mx+(e*w/2+s*.2),mz-(s*w/2+e*.2),mz+(s*w/2+e*.2));
}
function table(c,x,z,ry,w,items){// 유리 탁자장
 const {part,at,solid}=c,q=at(x,z,ry);part("case-table",x,0,z,{size:[w,1,1],yaw:ry});
 for(const [id,u,v,o={}] of items){const [a,y,b]=q(u,.756,v);part(id,a,y,b,{yaw:ry+(o.t||0),...o});}
 const s=Math.abs(Math.sin(ry)),e=Math.abs(Math.cos(ry));solid(x-(e*w+s*.9)/2,x+(e*w+s*.9)/2,z-(s*w+e*.9)/2,z+(s*w+e*.9)/2);
}

/* ───────── 1층: 가산약학역사실과 우봉약학전시실 ───────── */
function* historyHall(c){
 const {TH:T,B,cyl:C,panel:P,tex,flat,wood,paper,brass,charcoal,accent,spot,solid,part,at,spots,label,visitData:d,X,Z}=c;
 // 끝 벽의 금빛 나무 벽감과 그 앞의 커다란 연대기 책
 B(3.5,2.55,.05,c.surf("wood-panel",{c:0xd3a55f}),0,1.30,-Z+.03);for(const s of sides)B(.09,2.62,.28,charcoal,s*1.79,1.31,-Z+.14);B(3.67,.09,.28,charcoal,0,2.62,-Z+.14);
 c.lamp(0,2.56,-Z+.16,3.3,.05,{c:0xffdba8,i:9});
 B(2.0,.86,.62,charcoal,0,.43,-5.95);B(2.06,.03,.68,brass,0,.875,-5.95);solid(-1.05,1.05,-6.3,-5.6);
 const left=tex(512,640,()=>{}),right=tex(512,640,()=>{}),book=c.group(0,1.46,-5.92);book.rotation.x=-.12;
 for(const s of sides){
  B(.80,1.02,.05,accent,s*.40,0,-.02,{to:book});B(.765,.965,.045,paper,s*.388,0,.02,{to:book});
  P(.75,.94,flat(0xf4efe4,s<0?left:right),s*.386,0,.0435,{to:book});
 }
 C(.022,.022,1.03,brass,0,0,.02,{to:book});
 function page(){
  for(const [index,map] of [left,right].entries()){
   const g=map.image.getContext("2d");
   g.fillStyle=d.page?"#f5ead3":"#eddbb4";g.fillRect(0,0,512,640);
   g.strokeStyle="#864b27";g.lineWidth=4;g.strokeRect(19,19,474,602);
   g.fillStyle="#713320";g.textAlign="center";
   if(!index){
    g.font="bold 134px serif";g.fillText(d.page?"2015":"1915",256,240);
    g.fillRect(66,285,380,4);g.font="bold 43px sans-serif";
    g.fillText(tr(d.page?L("약학 교육 100년","A century of teaching"):L("조선약학강습소","Chosun Pharmacy School")),256,395,408);
    g.font="32px monospace";g.fillText(d.page?"II   /   II":"I   /   II",256,557);
   }else{
    g.fillStyle="#efe0bd";g.fillRect(48,85,416,427);
    const count=d.page?4:2;
    for(let j=0;j<count;j++){
     const y=449-j*83;
     g.fillStyle="#9e6543";g.fillRect(64,y-65,384,76);g.fillStyle="#3c514a";
     for(let k=0;k<8;k++)g.fillRect(77+k*46,y-52,32,48);
     g.fillStyle="#f5d895";g.fillRect(57,y+6,398,7);
    }
    const y=446-(count-1)*83;
    g.fillStyle="#633926";g.beginPath();g.moveTo(39,y-62);g.lineTo(256,y-149);g.lineTo(473,y-62);g.fill();
    g.font="32px serif";g.fillText(tr(L("상상도","Illustration")),256,574);
   }
   map.needsUpdate=true;
  }
 }
 page();yield;
 const leaf=c.group(0,1.46,-5.86);leaf.rotation.x=-.12;leaf.userData.live=true;leaf.visible=false;
 B(.75,.94,.006,paper,.375,0,0,{to:leaf});
 let turn=1;
 c.anim((_,dt)=>{if(turn<1){turn=Math.min(1,turn+dt*2.2);leaf.rotation.y=-pi*turn;leaf.visible=turn<1;}});
 for(const x of [-.8,.8])spots(x,-4.9,1.4);
 spot({id:"a",n:L("책장 넘기기","Turn page"),x:SPOTS[0].a[0],z:SPOTS[0].a[1],r:1.1,pick:[0,1.4,-5.9,1.9,1.3,.6],fn(){
  d.page=1-d.page;turn=0;page();
  return d.page?L("2015년은 약학 교육 100주년이에요. 왼쪽 벽의 인장을 눌러 보세요.","2015 marked the centennial. Press the seal by the left wall."):
   L("1915년 조선약학강습소가 문을 열었어요.","The school's first pharmacy course opened in 1915.");
 }});
 // 왼쪽 벽: 기념 인장. 탁상 압인기 크기
 const sx=-5.75,sz=-1.2;B(.72,.94,.9,charcoal,sx,.47,sz);B(.76,.03,.94,brass,sx,.955,sz);solid(sx-.38,sx+.38,sz-.47,sz+.47);
 B(.30,.05,.34,c.mat(0x33302d,.5),sx,.995,sz);for(const s of sides)C(.014,.02,.42,brass,sx,1.22,sz+s*.14,{seg:10});B(.09,.05,.36,charcoal,sx,1.44,sz);
 B(.24,.006,.24,paper,sx,1.024,sz);const mark=C(.075,.075,.004,accent,sx,1.03,sz,{cast:false});mark.userData.live=true;mark.visible=!!(d.seals&1);
 const press=c.group(sx,1.18,sz);press.userData.live=true;C(.017,.017,.40,brass,0,.20,0,{to:press});C(.07,.085,.07,accent,0,0,0,{to:press});C(.09,.09,.014,brass,0,-.04,0,{to:press});B(.03,.03,.30,wood,0,.40,0,{to:press});
 let pressing=0;
 c.anim((_,dt)=>{if(pressing>0){pressing=Math.max(0,pressing-dt*1.6);press.position.y=1.18-.105*Math.sin(pi*pressing);
  if(pressing<=.5)mark.visible=true;}});
 label(0,-X,1.95,sz,HP,1.3);spots(-5.3,sz,1.2);
 spot({id:"b",n:L("기념 인장 찍기","Press the seal"),x:SPOTS[0].b[0],z:SPOTS[0].b[1],r:.98,pick:[sx,1.2,sz,.9,.9,1],fn(){
  if(!d.page)return L("끝 벽의 책에서 100주년을 찾아보세요.","Find the centennial in the book at the far wall.");
  pressing=1;return c.stamp();
 }});yield;
 // 가운데 두 줄 유리 진열장
 const old={c:0x8a6a48},sets=[[["book-open",-.45,.05],["card-note",-.45,.34],["book-old",.2,-.05,{c:0x3b4a5c,t:.2}],["book-old",.55,.04,{c:0x6a2f2a,t:-.15}],["card-note",.4,.34]],
  [["paper-old",-.55,0],["paper-old",-.2,.03,{t:.06}],["card-note",-.4,.34],["book-old",.35,0,{c:0x4c5a45}],["card-note",.38,.34]],
  [["jar-herb",-.6,-.1,{c:0xa88a55}],["jar-herb",-.4,-.1,{c:0x7d6a3e}],["jar-herb",-.2,-.1,{c:0x94604a}],["dish-pill",-.5,.14,{c:0xd8c7a0}],["dish-pill",-.25,.14,{c:0x9a6a48}],["card-note",-.4,.34],["pill-bottle",.3,0,{c:0x6b4a2c}],["pill-bottle",.42,.02,{c:0x5b4028}],["pill-bottle",.55,-.02,{c:0x35506e}],["card-note",.42,.34]]];
 for(const s of sides)for(let k=0;k<3;k++){const z=2.7-k*2.4;table(c,s*1.95,z,s*HP,1.8,sets[(k+(s>0?1:0))%3]);spots(s*1.95,z);}
 // 벽장: 약병과 약갑 네다섯 줄
 const boxC=[0xf2efe6,0x3f6f9a,0xb5483a,0x4f8a66,0xd9a441,0xe6e0d0,0x6a5a86],botC=[0x6b4320,0x7a4d25,0x3a3f44,0xe9e6dc,0x2f5e7a];
 for(const [x,z,ry,w,m] of [[-X+.01,-3.1,HP,1.4,0],[-X+.01,-4.6,HP,1.4,1],[-X+.01,-6.1,HP,1.4,0],[X-.01,-.7,-HP,1.4,1],[X-.01,-2.2,-HP,1.4,0],[X-.01,-3.7,-HP,1.4,1],[X-.01,-5.2,-HP,1.4,0]]){
  cabinet(c,x,z,ry,w,7,(r,k,put)=>{const h=(k*7+r*5+m*3+Math.abs(Math.round(z*3)))%9;if(h===8)return;
   if((r+m)%2){put({c:botC[h%5],s:1.1+(h%3)*.18},"pill-bottle");if(h%3===0)put({c:botC[(h+2)%5],s:1},"pill-bottle",.075,.05);}
   else{put({c:boxC[h%7],s:1.25+(h%2)*.2,yaw:ry+(h%5-2)*.06},"pill-box");if(h%2)put({c:boxC[(h+3)%7],s:1.15},"pill-box",.0,-.07);}});
 }
 label(1,-X,1.62,1.5,HP);label(3,-X,1.62,3.6,HP);label(2,-3.7,1.62,-Z,0,1.7);label(1,3.7,1.62,-Z,0,1.7);
 for(const [z,k] of [[.55,0],[2.55,1],[4.6,2]]){part("case-wall",-X,.92,z,{size:[.75,1,1],yaw:HP});const q=at(-X,z,HP);for(const u of [-.2,.02,.22]){const [a,y,b]=q(u,1.046,.17);part(["jar-herb","book-old","pill-bottle"][k],a,y,b,{yaw:HP,c:[0x9a7a48,0x6a2f2a,0x6b4a2c][k]});}spots(-5.6,z,.8);}
 // 사진 틀 여러 줄(사람 얼굴 없이 색면)
 for(let r=0;r<3;r++)for(let k=0;k<4;k++)part("frame-pic",X,.95+r*.5,3.1+k*.62,{size:[.5,.38,1],c:[0x8f8a80,0x6f757a,0xa59c8a,0x7d8076][(r+k*2)%4],yaw:-HP});spots(5.5,4);
}

/* ───────── 3층: 간행물과 국제교류 기념품 ───────── */
function* exchangeHall(c){
 const {TH:T,B,cyl:C,panel:P,tex,flat,paper,brass,wood,trim,accent,charcoal,solid,spot,part,at,spots,label,visitData:d,X,Z}=c;
 const names=[L("돛단배","Sailboat"),L("종탑","Bell tower"),L("별","Star")];
 // 유리 덮개 속 작은 회전대. 기념품 세 개가 돌아 나온다
 const ox=0,oz=-2.45,K=.33;C(.74,.74,.84,charcoal,ox,.42,oz,{seg:40});C(.77,.77,.03,brass,ox,.855,oz,{seg:40});C(.64,.66,.05,trim,ox,.895,oz,{seg:40});
 const hood=new T.Mesh(new T.CylinderGeometry(.72,.72,.86,low(c)?24:40,1,true),c.mat(0xdfeeee,.04,{transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide}));c.add(hood,ox,1.30,oz,{cast:false});C(.725,.725,.018,charcoal,ox,1.735,oz,{seg:40});
 solid(ox-.78,ox+.78,oz-.78,oz+.78);
 const rotor=c.group(ox,.92,oz);rotor.scale.setScalar(K);rotor.userData.live=true;
 const step=pi*2/3;rotor.rotation.y=-d.object*step;
 let target=rotor.rotation.y;
 for(let j=0;j<3;j++){
  const a=j*step,obj=c.group(1.22*Math.sin(a),0,1.22*Math.cos(a),a,rotor);
  C(.56,.61,.19,trim,0,.1,0,{to:obj});C(.46,.46,.06,brass,0,.224,0,{to:obj});
  if(!j){
   C(.55,.32,.26,c.mat(0xa9713f,.6),0,.39,0,{to:obj,seg:6}).scale.z*=.55;
   B(.042,1.09,.042,brass,0,1,0,{to:obj});
   const sail=new T.Shape();sail.moveTo(.04,.64);sail.lineTo(.5,.64);sail.lineTo(.04,1.5);sail.closePath();
   c.add(new T.Mesh(new T.ShapeGeometry(sail),c.mat(0xfff8dc,.8,{side:T.DoubleSide})),0,0,0,{to:obj});
  }else if(j===1){
   B(.52,.95,.52,paper,0,.74,0,{to:obj});C(0,.56,.47,accent,0,1.45,0,{to:obj,seg:4,ry:pi/4});
   C(.16,.16,.045,brass,0,.94,.26,{to:obj,rx:pi/2});
  }else{
   C(.038,.038,.52,brass,0,.47,0,{to:obj});
   const star=new T.Shape();
   for(let k=0;k<10;k++){const a=k*pi/5,r=k%2?.264:.56;star[k?"lineTo":"moveTo"](-r*Math.sin(a),r*Math.cos(a));}
   star.closePath();
   c.add(new T.Mesh(new T.ExtrudeGeometry(star,{depth:.08,bevelThickness:.04,bevelSize:.03,bevelSegments:1}),brass),0,1,-.04,{to:obj});
  }
 }
 c.anim((_,dt)=>{if(Math.abs(target-rotor.rotation.y)>.0001)rotor.rotation.y+=(target-rotor.rotation.y)*(1-Math.exp(-7*dt));});
 for(const s of sides)spots(ox+s*.5,oz+.9,1.3);
 spot({id:"a",n:L("기념품 돌리기","Turn the display"),x:SPOTS[1].a[0],z:SPOTS[1].a[1],r:1.0,pick:[ox,1.1,oz,1.6,1.6,1.6],fn(){
  d.object=(d.object+1)%3;target-=step;
  return tr(names[d.object])+"   /   "+tr(d.object===2?L("왼쪽 벽에서 엽서를 찍어 보세요.","Print a postcard by the left wall."):L("별을 찾아보세요.","Look for the star."));
 }});yield;
 // 왼쪽 벽: 엽서 찍는 자리
 const sx=-5.8,sz=-1.2;B(.6,.92,1.3,charcoal,sx,.46,sz);B(.64,.03,1.34,brass,sx,.935,sz);solid(sx-.7,sx+.33,sz-.68,sz+.68);
 B(.05,.72,1.06,charcoal,sx-.22,1.36,sz,{rz:.12});
 const art=tex(640,416,()=>{}),g=art.image.getContext("2d");
 const face=P(1.0,.65,flat(0xffffff,art),sx-.186,1.364,sz,{ry:HP});face.rotation.order="YXZ";face.rotation.x=-.12;
 function print(){
  g.fillStyle="#fcf0cc";g.fillRect(0,0,640,416);
  for(let j=0;j<31;j++){g.fillStyle=j%2?"#ad4432":"#12527a";g.fillRect(5+j*21,6,13,10);g.fillRect(5+j*21,400,13,10);}
  g.fillStyle="#184455";g.font="bold 44px serif";g.fillText("SNU   /   21",45,84);
  for(let j=0;j<3;j++){
   g.fillStyle=["#8aada7","#438180","#1b4d50"][j];g.beginPath();g.moveTo(16,382);
   for(let x=16;x<625;x+=5)g.lineTo(x,205+50*j+32*Math.sin(x/65+j)+8*Math.cos(x/16));g.lineTo(624,382);g.fill();
  }
  g.font="bold 142px sans-serif";g.fillStyle=d.seals&2?"#dc762a":"#baab92";g.fillText(d.seals&2?"★":"☆",437,180);
  art.needsUpdate=true;
 }
 print();spots(-5.1,sz);
 spot({id:"b",n:L("엽서 찍기","Print postcard"),x:SPOTS[1].b[0],z:SPOTS[1].b[1],r:.98,pick:[sx,1.2,sz,.8,1.2,1.4],fn(){
  if(d.object!==2)return L("가운데 회전대에서 별을 찾아보세요.","Find the star on the central carousel.");
  const msg=c.stamp();print();return msg;
 }});yield;
 // 간행물: 유리 탁자장 넷과 왼쪽 벽 글판
 const covers=[0x2f4a6a,0x6a2f3a,0x3f5f4a,0x7a6a3f,0x4a4f55];
 for(const s of sides)for(let k=0;k<2;k++){const z=2.9-k*2.35,x=s*2.15;table(c,x,z,s*HP,1.8,k?[["book-open",-.5,.04],["book-old",.05,0,{c:covers[1]}],["book-old",.32,.03,{c:covers[2],t:.1}],["card-note",-.5,.34],["card-note",.2,.34]]:
  [["book-old",-.62,0,{c:covers[0]}],["book-old",-.36,.02,{c:covers[3],t:.08}],["book-old",-.1,-.02,{c:covers[4]}],["paper-old",.3,0],["paper-old",.58,.03,{t:-.06}],["card-note",-.36,.34],["card-note",.44,.34]]);spots(x,z,.8);}
 label(0,-X,1.65,2.0,HP,1.7);label(3,-X,1.65,4.4,HP,1.7);
 for(const [z,k] of [[-3.1,0],[-4.9,1]]){part("case-wall",-X,.92,z,{size:[1.3,1,1],yaw:HP});const q=at(-X,z,HP);for(let u=0;u<4;u++){const [a,y,b]=q(-.45+u*.3,1.046,.16);part("book-old",a,y,b,{yaw:HP+.1*(u%2),c:covers[(u+k*2)%5]});}spots(-5.5,z,.8);}
 // 기념품 벽장: 접시, 병, 명판, 잔
 const tint=[0x2f5f7a,0x7a3b32,0x3f6b52,0x8a6a35,0x54406a],gifts=["gift-plate","gift-vase","gift-plaque","gift-cup"];
 for(const [x,z,ry] of [[X-.01,-.7,-HP],[X-.01,-2.4,-HP],[X-.01,-4.1,-HP],[X-.01,-5.8,-HP],[-3.4,-Z+.01,0],[3.4,-Z+.01,0]])
  cabinet(c,x,z,ry,1.5,4,(r,k,put)=>{const h=(k*5+r*3+Math.abs(Math.round(x+z*2)))%7;if(h===6)return;const id=gifts[(k+r+h)%4];put(id==="gift-vase"||id==="gift-plaque"?{c:tint[h%5]}:{},id);if(h%3===0)put({},"card-note",0,.12);});
 label(1,0,1.75,-Z,0,1.9);label(2,X,1.65,4.4,-HP,1.5);
}
const low=c=>c.low;

/* ───────── 4층: 약연과 약절구, 저울, 옛 연구 기기 ───────── */
function* instruments(c){
 const {B,cyl:C,group:G,wood,paper,brass,trim,accent,charcoal,spot,solid,part,at,spots,label,visitData:d,X,Z}=c;
 const white=c.mat(0xf0f0ec,.7);
 // 큰 시범 저울: 폭 1m 남짓. 원래 크기로 만들어 줄인다
 const K=.33,rig=G(0,.86,-2.5);rig.scale.setScalar(K);
 B(2.0,.84,.85,charcoal,0,.42,-2.5);B(2.06,.03,.91,brass,0,.853,-2.5);solid(-1.05,1.05,-2.97,-2.03);
 for(const [r,h,y,m] of [[.64,.12,.06,trim],[.52,.1,.17,brass],[.07,1.94,1.1,brass],[.18,.14,1.96,trim]])C(r,r,h,m,0,y,-.08,{to:rig});
 const ring=new c.TH.Mesh(new c.TH.TorusGeometry(.57,.042,8,40),brass);c.add(ring,0,2.1,-.16,{to:rig,cast:false});
 B(.045,.21,.04,accent,0,2.6,-.09,{to:rig});
 // 바늘 뒤의 눈금이 있어야 조금 기운 것도 보인다
 for(let k=-4;k<=4;k++){
  const a=k*.063;
  B(.023,k===0?.185:.086,.04,k===0?accent:trim,-.534*Math.sin(a),1.97+.534*Math.cos(a),-.09,{rz:a,to:rig});
 }
 const beam=G(0,1.97,0,0,rig);beam.userData.live=true;
 B(3.12,.11,.11,brass,0,0,0,{to:beam});
 B(.039,.61,.042,charcoal,0,.31,.08,{to:beam});
 C(.118,.118,.18,trim,0,0,0,{to:beam,rx:pi/2});
 const pans=[];
 for(const s of sides){
  const pan=G(s*1.4,0,0,0,beam);pans.push(pan);
  for(const k of sides)B(.021,1.31,.021,brass,k*.245,-.603,0,{rz:k*.385,to:pan});
  C(.596,.43,.12,brass,0,-1.26,0,{to:pan,seg:24});
 }
 C(.28,.32,.52,trim,0,-.94,0,{to:pans[0]});C(.15,.14,.14,brass,0,-.62,0,{to:pans[0]});
 const one=C(.09,.105,.21,paper,-.36,-1.095,0,{to:pans[1]});
 const two=[-.115,.125,.365].map(x=>C(.108,.116,.33,accent,x,-1.035,0,{to:pans[1]}));
 const mass=()=>d.ones+2*d.twos;
 let angle=0;
 function weigh(){
  one.visible=!!d.ones;two.forEach((o,j)=>o.visible=j<d.twos);
  angle=(5-mass())*.052;
 }
 function pose(a){beam.rotation.z=a;for(const pan of pans)pan.rotation.z=-a;}
 weigh();pose(angle);
 c.anim((_,dt)=>{if(beam.rotation.z!==angle){
  const diff=angle-beam.rotation.z;pose(Math.abs(diff)<.0001?angle:angle-diff*Math.exp(-7*dt));
 }});
 const tag=c.sheet(256,64,2,(g,k,w,h)=>{g.fillStyle="#5c2126";g.fillRect(0,0,w,h);g.fillStyle="#fbf3e6";g.font="bold 40px sans-serif";g.textAlign="center";g.fillText(k?"2 g":"1 g",w/2,46);});
 for(const s of sides)spots(s*.6,-1.7,1.3);
 for(const [j,s] of sides.entries()){
  tag(j,.36,.09,s*.62,.70,-2.0655);
  spot({id:j?"b":"a",n:j?L("2g 추 바꾸기","Cycle 2 g weights"):L("1g 추 바꾸기","Toggle 1 g weight"),
   x:SPOTS[2][j?"b":"a"][0],z:SPOTS[2][j?"b":"a"][1],r:.68,pick:[s*.6,.98,-2.3,1.0,.8,.7],fn(){
    if(j)d.twos=(d.twos+1)%4;else d.ones=1-d.ones;
    weigh();
    if(mass()===5)return tr(L("수평이에요!","Balanced!"))+"  "+c.stamp();
    return mass()+" g   /   "+tr(mass()<5?L("오른쪽이 가벼워요.","Right pan is lighter."):L("오른쪽이 무거워요.","Right pan is heavier."));
   }});
 }yield;
 // 받침대 위의 옛 기기. [부품, x, z, 방향, 받침 높이, 받침 폭, 깊이]
 const plinth=(x,z,w,h,e)=>{B(w,h,e,white,x,h/2,z);B(w-.06,.05,e-.06,charcoal,x,.025,z);solid(x-w/2,x+w/2,z-e/2,z+e/2);};
 for(const [id,x,z,ry,h,w,e] of [["nmr-old",5.3,-5.9,-.7,.12,1.3,1.3],["incubator-old",5.75,-3.7,-HP,.30,.9,1.0],["analyzer-old",5.75,-1.6,-HP,.72,.85,1.4],["herb-chest",-6.2,-4.4,HP,.10,.5,1.4],["microtome",-2.7,-5.9,0,.92,.6,.6],["microscope",2.7,-5.9,0,.95,.55,.55]]){plinth(x,z,w,h,e);part(id,x,h,z,{yaw:ry});spots(x*(Math.abs(x)>5?.82:1),z+(Math.abs(x)>5?0:.9),1.2);}
 // 유리 탁자장: 약연과 약절구, 현미경 줄, 천칭
 table(c,-2.5,2.9,-HP,1.8,[["yakyeon",-.45,0,{t:.4,s:.85}],["mortar",.15,0,{}],["mortar",.5,.05,{s:.8}],["card-note",-.4,.36],["card-note",.32,.36]]);
 table(c,-2.5,.55,-HP,1.8,[["jar-herb",-.6,-.1,{c:0x9a7a48}],["jar-herb",-.38,-.1,{c:0x7d6a3e}],["dish-pill",-.5,.16,{c:0xb08a58}],["mortar",.05,0,{s:.9}],["book-old",.5,0,{c:0x4c5a45}],["card-note",-.5,.36],["card-note",.3,.36]]);
 table(c,2.5,2.9,HP,1.8,[["microscope",-.5,-.02,{s:.82}],["microscope",-.12,0,{s:.78}],["glass-set",.4,0,{}],["card-note",-.3,.36],["card-note",.45,.36]]);
 table(c,2.5,.55,HP,1.8,[["glass-set",-.45,0,{}],["pill-bottle",.15,-.05,{c:0x6b4320}],["pill-bottle",.3,0,{c:0x3a3f44}],["dish-pill",.55,.05,{c:0xe6dcc6}],["card-note",-.4,.36],["card-note",.35,.36]]);
 for(const s of sides)for(const z of [2.9,.55])spots(s*2.5,z,.8);yield;
 for(const [k,z] of [[0,-.6],[1,1.6],[2,3.8]]){part("case-wall",-X,.92,z,{size:[1.2,1,1],yaw:HP});const q=at(-X,z,HP);if(k===1){for(const u of [-.3,.3]){const [a,y,b]=q(u,1.046,.16);part("balance-case",a,y,b,{yaw:HP,s:.82});}}else for(let u=0;u<4;u++){const [a,y,b]=q(-.42+u*.28,1.046,.16);part(k?"jar-herb":u%2?"mortar":"jar-herb",a,y,b,{yaw:HP,s:u%2&&!k?.8:1,c:[0x9a7a48,0x7d6a3e,0x94604a,0xa88a55][u]});}label(k,-X,1.95,z,HP,1.1);}
 label(3,X,2.0,-2.6,-HP,1.6);label(2,0,1.75,-Z,0,2.0);
 // 역대 교수와 동창회장 사진 자리: 이름표만 있는 빈 틀
 for(let r=0;r<2;r++)for(let k=0;k<5;k++)part("frame-pic",X,1.15+r*.62,3.05+k*.62,{size:[.40,.50,1],c:[0xb9b2a4,0xa9adb0,0xc4bba9][(r+k)%3],yaw:-HP});
}
})();
