/* 62, Main Library 4F. The public spine from the archive to the glazed
   stacks. Local +x is to the right when arriving from Kwanjeong 2F.
   Reference grid 7.5 m, first column line 2.4 m behind the facade.
   https://gsep.snu.ac.kr/boards/notice/37306/detail/news/notice/
   https://designcampus.snu.ac.kr/competition/snu-heritage-library-조성-설계/
   The competition brief only gives an example program. Cross-check the
   alcove, study, benches, display and lighting with the completed interior.
   https://www.snu.ac.kr/snunow/snu_story?bbsidx=167156&md=v
   https://www.morelessarchitects.com/gallery-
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
function build(c){
  const {TH:T,scene,tex,low,mat,cyl,box,panel,spot,solid,partition}=c;
  const W=right-left,D=-back,night=PlayKit.hour()<6||PlayKit.hour()>=19;
  const no={cast:false},sides=[-1,1];
  let seed=6204;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const basic=(color,map=null,extra)=>new T.MeshBasicMaterial({map,color,toneMapped:false,...extra});
  const lit=basic(0xfffcf5),glow=basic(0xffefc8),white=mat(0xfffbf4),stone=mat(0xb5aea7);
  const steel=mat(0x9d9b99,.46,{metalness:.25}),black=mat(0x302f2c),oak=mat(0xc09769);
  const wood=mat(0x8f6848),putty=mat(0xe3dacf),paper=mat(0xfff6e5),ink=mat(0x524639);
  const glass=basic(0xe4faff,null,{transparent:true,opacity:.108,depthWrite:false,side:T.DoubleSide});
  scene.add(new T.HemisphereLight(0xfffcf8,0xe0d5cd,1.98));
  const key=new T.DirectionalLight(0xfff0dc,1.32),fill=new T.DirectionalLight(0xcbe2ff,.72);
  key.position.set(-1,4,-2);fill.position.set(2.6,1,2);scene.add(key,fill);
  // One floor texture carries the reflected skylights, tile seams and
  // contact shading. These lights need no shadow maps or callbacks.
  const shade=[];
  function foot(x,z,w,d,r=.39,strength=.29){
    shade.push([x,z,w,d,r,strength]);
  }
  function floor(g,w,h){
    g.save();g.scale(w/W,h/D);g.translate(-left,-back);
    g.fillStyle="#cec7bf";g.fillRect(left,back,W,D);
    for(let j=0;j<26;j++)for(let i=0;i<146;i++){
      const x=left+i*.6,z=-(j+1)*.6;
      const tone=202+Math.floor(rand()*9)+(z<aisle+1.7&&z>aisle-1.6?9:0);
      g.fillStyle="rgb("+tone+","+(tone-7)+","+(tone-15)+")";g.fillRect(x,z,.591,.591);
    }
    function wash(x,z,rx,rz,light){
      g.save();g.translate(x,z);g.scale(rx,rz);
      const a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,light);a.addColorStop(1,"#fff5e400");
      g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
    }
    for(let x=left+1;x<right;x+=3.75){
      wash(x,aisle,2.85,1.69,"#fffcf5a0");
      wash(x,x<0?-8.3:-6.1,2.48,1.55,"#fffdf4cf");
      wash(x,-.84,2.07,1.62,"#fff4dd66");
    }
    for(let j=0;j<6;j++){
      wash(16.25+grid*j,-1.91,2.86,1.82,"#fff6d7b2");
      wash(-27.75+grid*j,-2.83,.893,2.11,"#fffbdf5f");
    }
    for(let i=0;i<11030;i++){
      g.fillStyle=i%2?"#796a540e":"#fffdf023";g.fillRect(left+rand()*W,back+rand()*D,.044,.04);
    }
    for(const [x,z,w,d,r,k] of shade){
      g.fillStyle="rgba(47,29,17,"+(k/5)+")";
      for(let i=0;i<8;i++){
        const t=r*i*i/49;
        g.fillRect(x-w/2-t,z-d/2-t,w+t+t,d+t+t);
      }
    }
    g.restore();
  }
  // Bake soft light falloff into shared finishes. No light follows
  // the player and the book cases do not need individual shadow casters.
  function field(g,w,h,stops){
    const a=g.createLinearGradient(0,0,0,h);
    for(const [t,color] of stops)a.addColorStop(t,color);
    g.fillStyle=a;g.fillRect(0,0,w,h);
  }
  function halo(g,x,y,w,h,ink){
    g.save();g.translate(x,y);g.scale(w,h);
    const a=g.createRadialGradient(0,0,0,0,0,1);
    a.addColorStop(0,ink);a.addColorStop(1,"#fff1de00");
    g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
  }
  const plaster=basic(0xffffff,tex(256,256,(g,w,h)=>{
    field(g,w,h,[[0,"#c6bcb0"],[.046,"#e2d9cd"],[.236,"#f4ece1"],
      [.57,"#e8e1d9"],[.821,"#dfd6cb"],[.954,"#c6b9ad"],[1,"#a99c94"]]);
    for(let i=0;i<3;i++)halo(g,43+i*85,.56*h,46,h*.516,"#fffdf79d");
  }));
  const column=basic(0xffffff,tex(128,256,(g,w,h)=>{
    field(g,w,h,[[0,"#c3b5a7"],[.129,"#ede4d9"],[.4,"#f6f1ea"],[.83,"#e6dbd0"],[1,"#cbbbad"]]);
    const a=g.createLinearGradient(0,0,w,0);
    for(const [x,k] of [[0,.078],[.209,.19],[.777,0],[1,.078]])a.addColorStop(x,"rgba(75,46,35,"+k+")");
    g.fillStyle=a;g.fillRect(0,0,w,h);
  }));
  const over=basic(0xffffff,tex(256,256,(g,w,h)=>{
    g.fillStyle="#c8baab";g.fillRect(0,0,w,h);
    halo(g,w/2,h/2,w*.477,h*.506,"#fffbf4bb");
  },22,4));
  const timber=mat(0xdac7ad,.72,{map:tex(512,192,(g,w,h)=>{
    g.fillStyle="#e8ceb1";g.fillRect(0,0,w,h);
    for(let i=0;i<1377;i++){
      const x=rand()*w,y=rand()*h;
      g.fillStyle=i%2?"#80523628":"#fffdd537";g.fillRect(x,y,2+rand()*w*.344,.53);
    }
    for(let i=1;i<8;i++){
      g.fillStyle="#79473142";g.fillRect(0,i*24,w,1);
      g.fillStyle="#fff9db65";g.fillRect(0,i*24+1,w,1);
    }
  })});
  function wall(a,b,z,h=H,m=plaster){
    box(b-a,h,.12,m,(a+b)/2,h/2,z,no);
    box(b-a,.186,.155,stone,(a+b)/2,.093,z,no);
    foot((a+b)/2,z,b-a,.151,.32,.17);
    partition(a,b,z-.068,z+.068);
  }
  function side(x,a,b,m=plaster){
    box(.137,H,b-a,m,x,H/2,(a+b)/2,no);
    box(.152,.18,b-a,stone,x,.09,(a+b)/2,no);
    foot(x,(a+b)/2,.158,b-a,.34,.17);partition(x-.071,x+.071,a,b);
  }
  function pillar(i,z,round=false){
    const x=axis+grid*i;
    if(round){
      cyl(.524,.524,H,column,x,H/2,z,{seg:28,cast:false});
      cyl(.53,.53,.238,stone,x,.119,z,{seg:28,cast:false});
      for(const dx of [0,.291,-.291]){
        const d=dx?.44:.52;
        partition(x+dx-.153,x+dx+.153,z-d,z+d);
      }
    }else{
      box(.763,H,.774,column,x,H/2,z,no);
      box(.778,.211,.79,stone,x,.1055,z,no);
      partition(x-.391,x+.391,z-.4,z+.4);
    }
    foot(x,z,.875,.875,.54,.32);
  }
  // The ceiling fins are a filtered tile. Actual reveals below them
  // retain their depth on foot without aliasing along long sight lines.
  const louver=basic(0xfffcf5,tex(32,512,(g,w,h)=>{
    g.fillStyle="#3e4246";g.fillRect(0,0,w,h);
    for(let i=0;i<48;i++){
      g.fillStyle=i%2?"#fff9f0":"#d1ceca";
      g.fillRect(0,i*h/48,w,3.88);g.fillStyle="#827f7b";g.fillRect(0,i*h/48+3.9,w,1.2);
    }
  }));
  function fins(a,b,z){
    const x=(a+b)/2;
    panel(b-a,3.06,louver,x,H-.028,z,{rx:pi/2});
    for(const s of sides){
      box(b-a,.104,.067,lit,x,H-.082,z+s*1.541,no);
      box(b-a,.16,.03,steel,x,H-.08,z+s*1.596,no);
    }
  }
  box(W,.062,D,over,(left+right)/2,H+.031,-D/2,no);
  for(const z of [-.96,-7.61])for(let i=0;i<30;i++){
    const x=left+1.64+i*2.89;
    cyl(.068,.061,.013,lit,x,H-.009,z,no);
  }
  fins(-30.17,-5.12,-5.57);fins(5.27,50.47,aisle);
  wall(left,-31.018,.061);wall(-4.926,right,.061);
  side(left-.068,back,0);side(right+.068,back,0);
  side(5.083,-9.82,-5.778);side(5.083,-3.427,0);
  side(-5.028,-9.897,-6.794);side(-5.028,-4.294,0);
  for(const [x,z] of [[5.08,aisle],[-5.03,-5.54]]){
    box(.155,.48,2.51,white,x,H-.24,z,no);
    box(.196,.012,2.36,steel,x,.006,z,no);
  }
  for(let i=-4;i<=1;i++)pillar(i,front);
  for(let i=2;i<=6;i++)pillar(i,front,true);
  wall(-17.7,5.02,-9.824);wall(left,-27.358,-9.824);
  side(-27.358,back,-9.824);side(-17.7,back,-9.824);wall(-27.358,-17.7,back);
  // Keep every tap outside the staff areas, including diagonal turns.
  solid(left,-27.358,back,-9.829);solid(-17.7,5.02,back,-9.829);
  function plaque(title,sub,x,y,z,w,h,ry=0){
    const face=basic(0xffffff,tex(448,112,(g,w,h)=>{
      g.fillStyle="#2e3030";g.fillRect(0,0,w,h);
      g.fillStyle="#fffff3";g.textAlign="center";g.font="bold 41px sans-serif";
      g.fillText(title,w/2,55,w-24);
      g.fillStyle="#d3bd99";g.font="21px sans-serif";g.fillText(sub,w/2,91,w-28);
    }));
    box(w+.038,h+.024,.043,wood,x,y,z,{ry,cast:false});
    panel(w,h,face,x+Math.sin(ry)*.024,y,z+Math.cos(ry)*.024,{ry});
  }
  const etched=basic(0xffffff,tex(128,192,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,0,h);
    for(const [v,k] of [[0,"#76898e"],[.246,"#ced6cf"],[.62,"#e0ddce"],[1,"#a8a69b"]])a.addColorStop(v,k);
    g.fillStyle=a;g.fillRect(0,0,w,h);
    g.fillStyle="#fff7df39";
    for(const x of [18,46,73,101])g.fillRect(x,0,7,h);
    g.fillStyle="#fffef3c6";g.fillRect(0,84,w,9);g.fillRect(0,95,w,2);
    g.fillStyle="#fffceda9";g.fillRect(12,24,42,3);g.fillRect(74,24,42,3);
  }));
  function door(x,z,s,title,sub,id,n,fn){
    const r=s<0?pi:0;
    box(2.35,2.47,.164,steel,x,1.235,z,no);
    box(2.23,2.39,.031,etched,x,1.196,z+s*.09,no);
    for(const a of sides){
      box(.044,2.393,.035,steel,x+a*.015,1.196,z+s*.115,no);
      box(.047,.662,.07,ink,x+a*.158,1.104,z+s*.167,no);
      box(.155,2.375,.07,putty,x+a*1.006,1.192,z+s*.135,no);
      box(.927,.037,.036,steel,x+a*.488,.871,z+s*.116,no);
    }
    plaque(title,sub,x,2.486,z+.135*s,1.924,.451,r);
    spot({id,x,z:z+s*2.093,r:id==="exit"?1.62:1.194,n,pick:[x,1.245,z+.18*s,2.343,2.502,.098],
      fn(){fn();return false;}});
  }
  door(0,-.084,-1,L("관정관 2층","Kwanjeong 2F"),"HERITAGE LOUNGE","cross",
    L("관정관 2층으로","Kwanjeong 2F"),()=>IndoorAccess.crossLibrary(c.def.id));
  door(2.91,-9.694,1,L("나가는 곳","Exit"),"EXIT","exit",
    L("밖으로 나가기","Go outside"),()=>Rooms.close());
  door(-2.83,-9.694,1,L("본관 열람실","Reading room"),"MAIN LIBRARY","stacks",
    L("본관 열람실로","Go to the reading room"),()=>IndoorAccess.goFloor(c.def.id,"gw-library"));
  // The spine turns here. The wayfinding stays legible from either entrance.
  for(const s of sides){
    const x=s>0?4.978:-4.923,z=s>0?-6.911:-3.013;
    const ry=-s*pi/2;
    const sign=basic(0xffffff,tex(192,416,(g,w,h)=>{
      const base=s>0?"#203b47":"#6d483b";
      g.fillStyle=base;g.fillRect(0,0,w,h);
      g.fillStyle=s>0?"#81adad":"#d7ad7a";g.beginPath();
      g.arc(42,190,125,-pi*.45,pi*.458);g.fill();
      for(let j=0;j<34;j++){
        g.fillStyle=base;g.fillRect(j*5.82,70,2.562,173);
      }
      g.fillStyle="#fff5db";g.font="bold 19px serif";g.fillText("SNU   /   04",18,37);
      g.font="bold 21px sans-serif";
      g.fillText(s>0?L("보이는 수장고","Visible Storage"):L("박완서 아카이브","Park Wansuh"),16,325,w-28);
      g.font="15px sans-serif";
      g.fillText(s>0?"COLLECTIONS":"ARCHIVE",17,359,w-36);
      g.fillRect(18,383,149,2);
    }));
    panel(.813,1.782,sign,x,1.403,z,{ry});
    box(.143,.041,.934,lit,x,2.374,z,no);
  }
  const direction=basic(0xffffff,tex(576,320,(g,w,h)=>{
    g.fillStyle="#faf7ec";g.fillRect(0,0,w,h);g.fillStyle="#2c3537";
    g.font="bold 30px serif";g.fillText("SNU   HERITAGE   LIBRARY",31,54);
    g.fillStyle="#856742";g.fillRect(33,74,506,2);
    g.font="bold 47px sans-serif";
    g.fillText(L("←   박완서 아카이브","←   Park Wansuh Archive"),32,157,493);
    g.textAlign="right";g.fillText(L("보이는 수장고   →","Visible Storage   →"),w-36,229,493);
    g.fillStyle="#375766";g.textAlign="left";g.font="bold 30px sans-serif";
    g.fillText(L("↓   1층 미디어월","↓   1F media wall"),32,297,493);
  }));
  box(2.285,1.322,.065,white,0,1.527,-9.711,no);
  for(const s of sides){
    box(.029,1.439,.027,lit,s*1.18,1.501,-9.721,no);
    box(.066,2.67,.061,oak,s*4.493,1.343,-9.724,no);
  }
  panel(2.21,1.23,direction,0,1.527,-9.672);
  spot({id:"media",x:-.57,z:-8.945,r:.747,n:L("1층 미디어월로","1F media wall"),
    pick:[0,1.09,-9.663,2.18,.335,.036],fn(){
      IndoorAccess.goFloor(c.def.id,"gw-mediahall");return false;
    }});
  box(2.265,.028,.095,lit,0,.848,-9.695,no);
  box(8.705,.031,8.755,white,0,H-.02,-4.84,no);
  for(const s of sides){
    box(8.783,.046,.084,lit,0,H-.031,-4.84+s*4.42,no);
    box(.089,.046,8.778,lit,s*4.4,H-.031,-4.84,no);
  }
  for(const x of [-6.132,6.128]){
    box(1.182,.886,.44,oak,x,.443,-2.424,no);
    box(1.125,.325,.405,glass,x,1.041,-2.424,no);
    box(1.192,.035,.466,wood,x,.905,-2.424,no);
    box(.52,.053,.295,paper,x,.951,-2.424,{ry:-.24,cast:false});
    solid(x-.595,x+.595,-2.66,-2.194);foot(x,-2.424,1.15,.426);
  }
  // Three offset rows of spines per repeat. Reuse the same high-frequency
  // surface behind the glazed store, in the archive and in the study.
  const spines=tex(low?512:768,low?384:576,(g,w,h)=>{
    g.fillStyle="#625449";g.fillRect(0,0,w,h);
    const palette=["#b69070","#943f2e","#2f4856","#3e484a","#776454","#ad9b83",
      "#ceb99a","#6c3931","#e4d6ba","#decfba","#eadcc8","#d0c3b1"];
    for(let j=0;j<3;j++){
      const floor=(j+1)*h/3;
      g.fillStyle="#756e61";g.fillRect(0,floor-h/3,w,h/3);
      let x=0;
      while(x<w){
        const b=(.014+rand()*.022)*w,t=(.178+rand()*.117)*h;
        const top=floor-t;
        g.fillStyle=pick(palette);g.fillRect(x,top,b-.9,t);
        g.fillStyle="#fffcce48";g.fillRect(x+1,top+1,1.4,t-2);
        g.fillStyle="#2c201c43";g.fillRect(x+b*.79,top,b*.18,t);
        g.fillStyle=rand()>.45?"#f5e5bbbe":"#2e271ea6";
        if(rand()<.63){
          for(let i=0;i<6;i++)g.fillRect(x+b*.25,top+t*(.15+i*.042),b*.487,t*.021);
        }else{
          g.fillRect(x+b*.03,top+t*.16,b*.93,t*.025);g.fillRect(x+b*.18,top+t*.249,b*.64,t*.191);
        }
        g.fillStyle="#faf4dfc4";g.fillRect(x+b*.074,floor-h*.05,b*.818,h*.037);
        g.fillStyle="#222a2c74";g.fillRect(x+b*.14,floor-h*.041,b*.68,h*.004);
        x+=b;
      }
      g.fillStyle="#f0e8d8";g.fillRect(0,floor-h*.01,w,h*.01);
    }
  });
  const leaves=basic(0xfff7ed,spines),coolBooks=basic(0xe0d8cb,spines);
  function stacks(x,z,n,sign=1,litEdge=true){
    const w=1.384,h=.932,ry=sign>0?0:pi;
    const span=w*n;
    box(span+.077,2.114,.427,white,x,1.057,z,no);
    for(let i=0;i<n;i++){
      const cx=x+(i-(n-1)*.5)*w;
      for(let j=0;j<2;j++){
        panel(w-.031,h,(i+j)%3?leaves:coolBooks,cx,.645+j*(h+.032),z+sign*.224,{ry});
      }
      box(.043,2.018,.081,putty,cx-w/2,1.074,z+sign*.241,no);
    }
    for(let j=0;j<=6;j++){
      const y=.167+j*.321;
      box(span,.029,.148,white,x,y,z+sign*.249,no);
      if(litEdge&&j)box(span,.013,.032,lit,x,y-.017,z+sign*.304,no);
    }
    foot(x,z,span,.39,.274,.197);
  }
  const reflection=basic(0xffffff,tex(256,192,(g,w,h)=>{
    g.fillStyle="#ccd7da";g.fillRect(0,0,w,h);
    for(let i=0;i<7;i++){
      g.fillStyle=i%2?"#f4faff":"#9ab4b8";
      g.beginPath();const x=i*52;g.moveTo(x,-1);g.lineTo(x+27,-1);g.lineTo(x-61,h);g.lineTo(x-88,h);g.fill();
    }
  }),{transparent:true,opacity:.115,depthWrite:false});
  // A lit ceiling over the closed stacks. The three depth layers read
  // through the front case, without treating the collection as a walkway.
  const start=6.31,end=49.91,span=end-start,center=(start+end)/2;
  partition(5,right,back,-6.841);
  box(right-5,H,.15,white,(right+5)*.5,H/2,back+.076,no);
  for(const x of [start-.085,end+.121]){
    box(.252,H,8.32,white,x,H/2,-10.872,no);
  }
  for(const [a,b] of [[5.031,start],[end,right]]){
    wall(a,b,-6.863);box(b-a,.037,.051,lit,(a+b)/2,.23,-6.754,no);
  }
  for(let i=0;i<12;i++){
    const cx=start+span*(i+.5)/12;
    for(let j=0;j<3;j++){
      const cz=-8.143-j*2.74;
      panel(span/12-.079,2.653,lit,cx,H-.194,cz,{rx:pi/2});
    }
  }
  box(span,.103,8.03,stone,center,H-.117,-10.899,no);
  for(let i=2;i<=7;i++){
    const x=axis+i*grid;
    box(.702,H,.71,white,x,H/2,-9.9,no);
  }
  for(let i=0;i<6;i++){
    stacks(10.38+i*7.38,-13.858,5,1,false);
    stacks(8.955+i*7.323,-11.61,3,1,false);
    stacks(10+i*7.296,-9.34,4);
  }
  box(span,.246,1.237,white,center,.132,-7.478,no);
  box(span,.1,1.023,black,center,.052,-7.499,no);
  box(span,.049,.158,steel,center,.229,-6.912,no);
  box(span,.153,.275,white,center,H-.076,-6.932,no);
  box(span,.031,.078,lit,center,H-.158,-6.845,no);
  for(let j=0;j<3;j++){
    const y=.298+j*.45,z=-7.153-j*.189;
    box(span,.046,.608,white,center,y,z,no);
    box(span,.432,.04,putty,center,y+.204,z-.292,no);
    box(span,.013,.047,lit,center,y+.017,z+.261,no);
  }
  const folio=[ink,putty,wood,oak,paper,mat(0x4e585f),mat(0x804333)];
  const stamp=basic(0xffffff,tex(80,256,(g,w,h)=>{
    g.fillStyle="#e7d1a2";g.fillRect(0,0,w,h);g.strokeStyle="#af8962";g.lineWidth=2;g.strokeRect(5,4,w-10,h-9);
    g.fillStyle="#4b4338";g.font="35px serif";g.textAlign="center";
    for(let i=0;i<3;i++)g.fillText("SNU"[i],w/2,53+i*43);
    g.fillStyle="#953d2b";g.fillRect(22,182,36,36);g.fillStyle="#ecd5a6";g.fillRect(31,193,16,2);g.fillRect(31,206,16,2);
  }));
  // Each cover sits against a sloped stand. The tiny stamped labels
  // are shapes, not scans of books on display.
  const rowSize=32,dx=span/rowSize;
  for(let i=0;i<rowSize;i++){
    const x=start+i*dx;
    if(i)box(.015,2.497,.023,steel,x,1.49,-6.869,no);
    for(let j=0;j<3;j++){
      const z=-7.152-j*.189,y=.311+j*.45;
      box(.019,.432,.428,white,x,y+.216,z-.058,no);
      for(let k=0;k<3;k++){
        const cx=x+(k+.5)*dx/3,cy=y+.192;
        const w=.185+rand()*.11,h=.267+rand()*.085;
        const cover=pick(folio);
        box(.361,.333,.022,white,cx,cy,z+.008,{rx:-.512,cast:false});
        box(w+.016,h+.014,.039,cover,cx,cy+.016,z+.049,{rx:-.512,cast:false});
        box(w-.019,h-.012,.018,paper,cx+.003,cy+.034,z+.077,{rx:-.512,cast:false});
        box(w+.006,h+.006,.01,cover,cx,cy+.046,z+.095,{rx:-.512,cast:false});
        panel(.047,h*.566,stamp,cx+w*.23,cy+.071,z+.095,{rx:-.512});
        box(.11,.04,.01,putty,cx,y+.016,z+.303,no);
      }
    }
    panel(dx-.018,2.515,reflection,x+dx/2,1.49,-6.847);
  }
  foot(center,-6.909,span,.207,.54,.237);
  // The long free aisle stays clear of benches and reading groups.
  function bench(x){
    const z=-5.796,w=3.431;
    box(w-.19,.122,.386,black,x,.063,z,no);
    box(w,.368,.515,white,x,.271,z,no);
    foot(x,z,w-.06,.49,.366,.302);solid(x-w/2,x+w/2,z-.259,z+.259);
  }
  for(let i=0;i<6;i++)bench(9.69+grid*i);
  for(let i=0;i<8;i++)stacks(9.615+i*5.535,-.362,4,-1);
  function sofa(x,z,turn){
    const a=turn?1:0,s=turn||-1,w=turn?.906:2.256,d=turn?1.462:.944;
    box(w-.18,.181,d-.16,ink,x,.095,z,no);
    box(w,.145,d,timber,x,.221,z,no);
    box(w-.084,.19,d-.089,putty,x,.36,z,no);
    box(w-.078,.021,d-.082,white,x,.402,z,no);
    const count=turn?2:3;
    for(let j=0;j<count;j++){
      const k=(j-(count-1)/2)*.626;
      box(a?.512:.604,.077,a?.606:.587,paper,x+(a?0:k),.472,z+(a?k:-.051),no);
    }
    box(a?.236:w-.08,.581,a?d-.13:.226,putty,x+s*.313*a,.541,z+(a?0:.31),no);
    for(const k of sides){
      box(a?.58:.144,.273,a?.123:.526,stone,x+(a?0:k*.983),.462,z+(a?k*.651:-.047),no);
    }
    solid(x-w/2,x+w/2,z-d/2,z+d/2);foot(x,z,w-.133,d-.13,.44,.337);
  }
  for(let i=0;i<5;i++){
    const x=16.25+i*grid;
    sofa(x,-1.515,0);
    for(const s of sides){
      const v=x+s*2.123;
      sofa(v,-2.271,s);
      box(.045,.391,.039,steel,v+s*.309,.661,-2.735,no);
      box(.239,.38,.218,glow,v+s*.309,.907,-2.735,no);
      for(const y of [.724,1.101])box(.242,.017,.223,wood,v+s*.309,y,-2.735,no);
    }
    box(1.29,.29,.618,putty,x,.186,-2.792,no);
    box(1.241,.102,.609,wood,x,.055,-2.792,no);
    solid(x-.647,x+.647,-3.103,-2.477);foot(x,-2.792,1.28,.608,.332,.3);
  }
  spot({id:"case",x:13.68,z:-5.64,r:.928,pick:[14.072,1.015,-6.844,2.532,1.61,.104],
    n:L("보이는 수장고","Visible storage"),
    d:L("유리 너머 앞줄은 전시대, 뒤쪽은 책을 보관하는 서가예요.",
      "Display stands line the front. Storage shelves sit farther behind the glass.")});
  // Daylight at the far end of the room.
  const daylight=basic(night?0x6a6262:0xfff9ed);
  box(.087,2.447,1.874,stone,right-.039,1.366,aisle,no);
  box(.073,2.263,1.732,daylight,right-.102,1.366,aisle,no);
  for(let j=0;j<5;j++){
    box(.075,2.26,.036,white,right-.149,1.36,aisle+(j-2)*.307,no);
  }
  box(.159,.077,1.899,white,right-.113,.206,aisle,no);
  partition(right-.196,right,aisle-1.002,aisle+1.002);
  // Glass-fronted cases and oak window seats by the archive. The facade
  // continues the original openings on the other side of the passage.
  // The seven windows look back into the Path of Truth, not out over
  // the campus. Separate the wall, banners, colonnade and lounge in depth.
  const wallX=-17.972,openW=26.096;
  partition(-31.02,-4.924,-.061,.49);
  box(openW,.483,.476,stone,wallX,.244,.185,no);
  box(openW,.429,.47,plaster,wallX,H-.212,.18,no);
  box(27.21,.05,3.021,stone,wallX,-.027,1.528,no);
  box(27.28,.113,3.274,daylight,wallX,5.053,1.777,no);
  for(const s of sides)box(.184,5.35,5.44,plaster,wallX+s*13.245,2.61,2.651,no);
  box(26.672,2.9,.173,plaster,wallX,4.197,2.964,no);
  // Match the table, book rail and Maru seats to their coordinates in
  // room-studygarden. This is a shallow backdrop, outside the walk grid.
  const opposite=basic(0xffffff,tex(384,216,(g,w,h)=>{
    field(g,w,h,night?[[0,"#1a2030"],[.51,"#41413f"],[1,"#c4ae8b"]]:
      [[0,"#f5f1e2"],[.58,"#c4dddf"],[1,"#e4e1cb"]]);
    for(let row=0;row<2;row++){
      g.fillStyle=row?"#3a5245":"#658078";
      g.beginPath();g.moveTo(0,h);let y=106+row*22;
      for(let i=0;i<=w;i+=5){
        y=Math.min(157,Math.max(85+row*15,y+rand()*8-4));
        g.lineTo(i,y+Math.sin(i*.063)*5);
      }
      g.lineTo(w,h);g.fill();
    }
  },3,1));
  panel(26.47,2.89,opposite,wallX,1.44,17.023,{ry:pi});
  box(26.458,.05,14.19,putty,wallX,-.036,10.014,no);
  box(26.46,.16,14.19,plaster,wallX,2.804,10.01,no);
  for(const s of sides)box(.197,3.02,12,plaster,wallX+s*13.184,1.493,11.219,no);
  for(let j=0;j<10;j++){
    const x=-30.332+j*2.753;
    box(.147,2.73,.153,ink,x,1.366,16.872,no);
    box(2.48,.045,.137,lit,x,2.699,7.289,no);
  }
  for(let j=0;j<4;j++){
    const x=-11.306+j*1.149;
    box(1.127,1.377,.395,timber,x,.691,8.076,no);
    panel(1.039,.939,leaves,x,.815,7.867,{ry:pi});
    box(.626,.461,.696,wood,x,.241,6.215,no);
    box(.636,.172,.706,putty,x,.519,6.215,no);
    box(.628,.446,.14,putty,x,.764,6.484,no);
  }
  box(12.027,.102,1.415,timber,-10.913,.731,11.848,no);
  for(let j=0;j<8;j++){
    const x=-16.195+j*1.469;
    box(.406,.703,.583,wood,x,.357,11.866,no);
    box(.567,.447,.463,oak,x,.226,10.847,no);
    box(.567,.443,.079,oak,x,.657,10.654,no);
    box(.015,.771,.015,black,x,2.445,11.734,no);
    box(.972,.079,.149,glow,x,2.043,11.734,no);
  }
  box(11.76,.62,.212,timber,-24.362,.31,10.068,no);
  for(let j=0;j<10;j++){
    box(.054,1.105,.062,steel,-29.891+j*1.225,.552,10.045,no);
  }
  box(11.833,.09,.111,wood,-24.367,1.12,10.061,no);
  const pennant=basic(0xffffff,tex(112,256,(g,w,h)=>{
    field(g,w,h,[[0,"#12213d"],[.68,"#1c304c"],[1,"#0c192c"]]);
    g.fillStyle="#e1d3b4";g.textAlign="center";g.font="31px serif";g.fillText("SNU",56,175);
    g.fillRect(25,191,62,2);g.font="17px serif";g.fillText("1946",56,218);
  }),{side:T.DoubleSide});
  for(let i=0;i<7;i++){
    const x=-29.156+i*3.728;
    panel(2.968,1.884,reflection,x,1.471,.036,{ry:pi});
    for(const s of sides){
      box(.392,2.878,.494,plaster,x+s*1.667,1.439,.184,no);
      box(.229,2.694,.26,column,x+s*1.643,1.347,-.169,no);
      box(.053,1.954,.073,ink,x+s*1.473,1.492,.017,no);
    }
    box(3.083,.048,.633,timber,x,.504,-.157,no);
    box(3.083,.064,.071,ink,x,2.422,.021,no);
    box(.397,2.81,.648,column,x-1.054,1.405,2.911,no);
    box(.412,.321,.686,stone,x-1.054,.16,2.911,no);
    box(3.728,.068,.136,lit,x,2.728,2.629,no);
  }
  for(let i=0;i<5;i++)panel(1.053,2.73,pennant,-29.19+i*5.725,3.311,1.675,{ry:pi/2});
  box(24.99,.061,.163,lit,-17.899,H-.052,-.214,no);
  box(23.795,.312,.469,stone,-17.776,.156,-.607,no);
  box(23.843,.119,.641,timber,-17.776,.37,-.634,no);
  box(23.818,.41,.121,oak,-17.776,.68,-.39,no);
  foot(-17.776,-.558,23.73,.66,.34,.28);solid(-29.709,-5.841,-.974,0);
  for(const x of [-28.56,-26.21,-23.85,-21.42,-18.85,-16.15,-13.66,-11.23,-8.58,-6.588]){
    cyl(.132,.167,.38,oak,x,.191,-1.224,no);cyl(.224,.213,.052,oak,x,.404,-1.224,no);
    solid(x-.224,x+.224,-1.449,-1.002);foot(x,-1.224,.273,.284,.245,.31);
  }
  for(const x of [-21.246,-13.747,-7.878]){
    const n=x<-8?3:2,w=n*1.384;
    stacks(x,-3.446,n,-1,false);
    for(const s of sides){
      box(w,.037,.038,black,x,2.12,-3.446+s*.316,no);
      panel(w,2.01,reflection,x,1.093,-3.446+s*.317,{ry:s<0?pi:0});
      for(let j=0;j<=n;j++){
        box(.027,2.052,.037,ink,x-w/2+j*1.384,1.076,-3.446+s*.321,no);
      }
    }
    partition(x-w/2-.052,x+w/2+.052,-3.784,-3.092);
  }
  // A small raised study at the end of the axis. Its boundary follows
  // the desk dais, so an approaching visitor can get right up to the edge.
  const stop=-29.713;
  box(5.149,.201,6.662,timber,-32.286,.113,-3.731,no);
  box(5.069,.077,6.582,lit,-32.291,.044,-3.731,no);
  foot(-32.276,-3.741,5.073,6.543,.451,.367);solid(left,stop,-7.062,-.381);
  const rug=basic(0xffffff,tex(384,384,(g,w,h)=>{
    g.fillStyle="#d5af85";g.fillRect(0,0,w,h);
    for(let j=0;j<31;j++){
      g.fillStyle=j%3?"#b9977744":"#e5bc9188";g.fillRect(j*12.75,0,12.75,h);
      g.fillStyle="#81583555";g.fillRect(j*12.75,0,.763,h);
      g.fillRect(j*12.75,66+rand()*245,12.36,.71);
    }
    for(let i=0;i<1175;i++){
      g.fillStyle=i%2?"#fff9c025":"#6f53411f";g.fillRect(rand()*w,rand()*h,.79,rand()*84);
    }
    halo(g,178,148,107,120,"#3b210895");halo(g,248,148,63,48,"#230e0577");
    halo(g,231,343,123,65,"#251f16b9");halo(g,167,249,52,59,"#251f167c");
    const a=g.createLinearGradient(0,0,68,0);a.addColorStop(0,"#442815b1");a.addColorStop(1,"#60411600");
    g.fillStyle=a;g.fillRect(0,0,71,h);
  }));
  panel(5.137,6.636,rug,-32.279,.216,-3.731,{rx:-pi/2});
  const study=c.group(-34.47,.208,-4.771,pi/2);
  box(4.409,2.551,.296,wood,0,1.277,0,{to:study,cast:false});
  for(let i=0;i<3;i++){
    const x=(i-1)*1.396;
    panel(1.349,1.093,coolBooks,x,.744,.163,{to:study});
    panel(1.349,1.093,leaves,x,1.854,.163,{to:study});
  }
  for(let i=0;i<=3;i++){
    box(.056,2.356,.39,oak,(i-1.5)*1.393,1.222,.031,{to:study,cast:false});
  }
  for(let i=0;i<7;i++){
    box(4.41,.048,.413,wood,0,.181+i*.372,.036,{to:study,cast:false});
  }
  const a=-32.48,b=-4.491;
  box(.825,.062,2.281,timber,a,.946,b,no);
  for(const s of sides){
    box(.684,.707,.461,wood,a,.568,b+s*.876,no);
    for(let j=0;j<3;j++){
      box(.017,.191,.407,oak,a+.35,.34+.223*j,b+s*.876,no);
      box(.012,.022,.136,ink,a+.368,.379+.223*j,b+s*.876,no);
    }
  }
  cyl(.146,.146,.043,black,a+.144,.997,b-.27,no);
  box(.055,.424,.048,black,a+.144,1.18,b-.27,no);
  box(.055,.398,.646,black,a+.133,1.362,b-.27,{ry:-.13,cast:false});
  box(.173,.025,.396,ink,a+.318,.995,b-.27,no);
  for(let j=0;j<6;j++){
    box(.282,.012,.224,j%2?paper:putty,a+.12,.984+j*.012,b+.587,{ry:rand()*.3,cast:false});
  }
  cyl(.081,.068,.167,putty,a-.081,1.062,b+.855,no);
  for(let i=0;i<5;i++){
    cyl(.008,.009,.216,i%2?black:wood,a-.098+i*.012,1.18,b+.855,{rz:(2-i)*.157,cast:false});
  }
  for(let j=0;j<3;j++){
    box(.067,.034,.591,black,a+.948,.285,b,{ry:pi*j/3,cast:false});
  }
  cyl(.053,.052,.432,steel,a+.948,.463,b,no);
  box(.503,.102,.533,ink,a+.948,.694,b,no);
  box(.082,.705,.515,ink,a+1.17,1.008,b,{rz:-.142,cast:false});
  for(const s of sides)box(.407,.032,.065,black,a+.941,.908,b+s*.266,no);
  // The indoor tree, planted between the archive and the window.
  box(4.99,.131,1.126,ink,-32.25,.265,-1.164,no);
  const bark=mat(0x574932),leaf=mat(0x61744a),fern=mat(0x416146),lime=mat(0x99a469);
  const canopy=new T.IcosahedronGeometry(1,0);
  function tuft(x,y,z,w,h,d,m){
    const a=c.add(new T.Mesh(canopy,m),x,y,z,{ry:rand()*pi,rz:(rand()-.5)*.8,cast:false});
    a.scale.set(w,h,d);
  }
  for(let i=0;i<75;i++){
    tuft(-34.5+rand()*4.5,.389,-1.55+rand()*.83,.225,.092+rand()*.164,.165,pick([leaf,fern,lime]));
  }
  for(let i=-1;i<=1;i++){
    const x=-31.87+i*.198;
    cyl(.024,.059,1.766,bark,x,1.158,-1.183,{rz:i*-.238,cast:false});
    for(let j=0;j<29;j++){
      const t=rand()*2*pi,r=rand()*.449;
      tuft(x+i*.292+Math.cos(t)*r,1.798+rand()*.628,-1.151+r*Math.sin(t),
        .181+rand()*.154,.147,.242,pick([leaf,fern,lime]));
    }
  }
  box(1.423,.97,.502,oak,-28.831,.494,-7.956,no);
  box(1.432,.385,.492,glass,-28.831,1.183,-7.956,no);
  solid(-29.55,-28.11,-8.225,-7.696);foot(-28.831,-7.956,1.423,.51);
  spot({id:"study",x:-28.52,z:-5.322,r:1.17,pick:[-31.862,1.129,-4.357,2.184,1.533,3.37],
    n:L("박완서 아카이브","Park Wansuh Archive"),
    d:L("서재 쪽에는 글을 쓰던 책상과 책장이 있어요. 창가를 따라가면 로비로 돌아갈 수 있어요.",
      "Notice the desk and bookshelves. Follow the windows back to the lobby.")});
  // Open exhibition bay, with a small ceiling grid and quiet pools of light.
  const lattice=basic(0xffffff,tex(192,192,(g,w,h)=>{
    g.fillStyle="#313235";g.fillRect(0,0,w,h);g.fillStyle="#8a847b";
    for(let i=0;i<12;i++){g.fillRect(i*16,0,1.4,h);g.fillRect(0,i*16,w,1.4);}
  },6,4));
  panel(9.473,6.613,lattice,-22.534,H-.032,-11.738,{rx:pi/2});
  for(const x of [-24.74,-20.329])box(.162,.062,6.633,lit,x,H-.049,-11.736,no);
  box(9.482,.064,.165,lit,-22.534,H-.05,-10.29,no);
  for(const x of [-25.679,-19.302]){
    box(1.706,.83,.798,white,x,.42,-12.012,no);
    box(1.72,.061,.844,white,x,.887,-12.012,{rx:.195,cast:false});
    box(1.634,.021,.745,wood,x,.927,-12.012,{rx:.195,cast:false});
    for(let i=-1;i<=1;i++){
      box(.356,.029,.479,paper,x+i*.477,.954,-12.006,{rx:.195,cast:false});
      for(let j=0;j<6;j++)box(.246,.006,.012,ink,x+i*.477,.992-j*.009,-12.14+j*.045,no);
    }
    box(1.736,.164,.87,glass,x,.972,-12.012,{rx:.195,cast:false});
    solid(x-.864,x+.864,-12.458,-11.56);foot(x,-12.012,1.74,.83,.448,.34);
  }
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
    g.font="bold 29px serif";g.textAlign="right";g.fillText(memory.joined?"1975   +   2015":"1975",1009,64);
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
  box(3.49,1.762,.073,wood,bx,1.541,bz-.031,no);
  panel(3.421,1.711,basic(0xffffff,sheet),bx,1.541,bz+.013);
  box(3.511,.042,.1,lit,bx,2.522,bz,no);
  spot({id:"fold",x:bx,z:-10.464,r:1.079,pick:[bx,1.541,bz,3.453,1.77,.144],
    n:L("도서관 단면 바꾸기","Switch views"),fn(){
      memory.joined=!memory.joined;
      const a=sheet.image;draw(a.getContext("2d"),a.width,a.height);sheet.needsUpdate=true;
      return memory.joined?L("같은 높이예요. 본관 4층에서 관정관 2층으로 걸어갈 수 있어요.",
        "Same level. Walk from the Main Library's 4F to Kwanjeong 2F."):
        L("1975년 본관 모습이에요. 한 번 더 누르면 관정관이 겹쳐져요.",
          "The 1975 library. Press again to add Kwanjeong.");
    }});
  const floorMap=tex(low?1792:3072,low?320:528,floor);
  c.floor(panel(W,D,basic(0xffffff,floorMap),left+W/2,0,back/2,{rx:-pi/2}));
}
})();
