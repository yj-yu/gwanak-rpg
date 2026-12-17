/* Bldg 49. SNU Fine Arts student guide (2025), sections 5-2, 5-6 and 5-7:
   B1 media wall, exhibition rooms 215 and 215-1, printing equipment.
   The 2F placement inferred from the room numbers, partitions, public
   printing activity, folding display and artwork are game interpretations. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-design"])return;
const {L}=PlayKit,pi=Math.PI,off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const lobby=L("지하 1층 미디어월","B1 Media Wall"),gallery=L("2층 215호 전시실","2F Gallery 215");
const exit=L("출구","Exit"),press=L("포스터 찍기","Print poster"),frame=L("215-1호 전시","Gallery 215-1");
const titles=[L("관악산의 아침","Morning on Gwanak"),L("자하연의 물결","Ripples on Jahayeon"),L("천문대의 밤","Observatory at Night")];
const inks=[L("주홍과 남색","Vermilion and navy"),L("노랑과 청록","Yellow and teal"),L("분홍과 보라","Pink and violet")];
const colors=[["#fc502e","#102b50"],["#ffb600","#00514f"],["#fa649c","#351c67"]];
const label=a=>(a.no?"#"+a.no:tr(L("견본","Sample")))+"   "+tr(titles[a.scene])+"   /   "+tr(inks[a.ink]);

// Original two-ink prints. Both floors use these same instructions, passing
// just the three integers per edition across the elevator.
function poster(g,a){
  const [warm,cool]=colors[a.ink],paper="#ffefd2";
  g.fillStyle=paper;g.fillRect(0,0,800,500);
  function disc(x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,pi*2);g.fill();
  }
  function ridge(y,h,color,phase){
    g.fillStyle=color;g.beginPath();g.moveTo(0,500);
    for(let x=0;x<=800;x+=4){
      const f=x*.014+phase;
      g.lineTo(x,y+h*(.64*Math.cos(.54*f)+.24*Math.cos(1.85*f)+.09*Math.sin(5*f)+.05*Math.sin(16*f)));
    }
    g.lineTo(800,500);g.fill();
  }
  if(a.scene===0){
    disc(525,194,151,warm);
    for(let j=0;j<14;j++){g.fillStyle=paper;g.fillRect(354,200+j*10,338,1+j*.44);}
    ridge(294,106,cool,.86);
    ridge(389,76,paper,3.4);
    ridge(408,72,warm,3.6);
    for(let i=0;i<71;i++){
      const x=i*11+15,y=380+Math.sin(x*.014)*49+Math.sin(x*.08)*15;
      g.fillStyle=cool;g.beginPath();g.moveTo(x,y);g.lineTo(x-22,500);g.lineTo(x+22,500);g.fill();
    }
  }else if(a.scene===1){
    disc(394,236,190,warm);ridge(222,57,cool,2.1);
    for(let j=-9;j<=9;j++){
      g.strokeStyle=paper;g.lineWidth=5;g.beginPath();g.moveTo(400,310);
      g.quadraticCurveTo(400+j*10,-134+33*Math.abs(j),400+j*22,310);g.stroke();
    }
    for(let i=0;i<18;i++){
      g.fillStyle=i%4?paper:warm;
      g.fillRect(0,302+i*11,800,2+.23*i);
      g.fillStyle=warm;g.fillRect(270+Math.sin(i*4)*32+i*5,306+i*11,264-i*11,6);
    }
  }else{
    g.fillStyle=cool;g.fillRect(0,0,800,500);
    for(let j=0;j<105;j++)disc((j*371)%800,(j*j*59)%311,1+j%4,paper);
    disc(575,140,87,warm);disc(547,112,75,cool);
    disc(333,352,174,paper);disc(333,352,128,warm);
    g.fillStyle=cool;g.fillRect(313,174,39,187);
    g.fillStyle=paper;g.fillRect(134,349,398,151);
    for(let i=0;i<11;i++){g.fillStyle=cool;g.fillRect(157+i*33,387,18,113);}
    ridge(470,86,warm,1.4);
  }
  g.fillStyle=paper;g.fillRect(0,0,800,14);g.fillRect(0,486,800,14);
  g.fillRect(0,0,14,500);g.fillRect(786,0,14,500);
  g.fillStyle=cool;g.fillRect(30,31,116,57);
  g.fillStyle=paper;g.textAlign="center";g.font="bold 34px monospace";g.fillText("49/"+(a.scene+1),88,72);
}
function paint(map,a){poster(map.image.getContext("2d"),a);map.needsUpdate=true;}

for(const upper of [false,true]){
  const id=upper?"gw-printroom":"gw-design",lift=upper?lobby:gallery;
  const cam=(id,n,yaw=0,pitch=0)=>({id,walk:id,n,yaw,pitch});
  const guides=upper?[
    cam("motif",L("도안","Motif"),-.26,-.045),cam("ink",L("잉크","Ink"),.26,-.045),
    cam("print",press,0,.11),cam("frame",frame,0,-.08)
  ]:[
    cam("wall",L("미디어월","Media wall"),0,-.09),
    cam("left",L("왼쪽 시점","Left view"),-.795,-.09),cam("right",L("오른쪽 시점","Right view"),.795,-.09)
  ];
  if(!upper)for(const guide of guides)guide.focus={x:0,y:2.37,z:-6.03};
  Rooms.register(id,{
    n:upper?gallery:lobby,dong:"49",floor:upper?2:-1,icon:"🎨",batch:true,first:true,
    sub:upper?L("도안과 잉크를 고르고 215호에서 인쇄하세요","Pick a motif and ink, then print in 215"):
      L("화면을 접고 양옆으로 걸어 두 작품을 찾아보세요","Fold the screen and walk sideways to reveal both prints"),
    h:upper?4.4:5.6,bounds:{x0:-8,x1:8,z0:-6.6,z1:6.6},
    spawn:{x:1.5,z:4.69,cam:upper?.28:.14,pitch:upper?.05:-.066},
    liftSpawn:{x:3.65,z:4.88,cam:upper?.67:.318,pitch:upper?.01:-.066},
    cams:[...guides,cam("lift",lift,pi,-.17),cam("exit",exit,pi,-.18)],
    build(c){
      const {TH:T,mat:M,box:B,panel:P,solid,spot,tex,visitData:d}=c;
      d.draft??={scene:2,ink:2};
      d.editions??=[{scene:0,ink:0,no:0},{scene:1,ink:1,no:0}];
      const dark=M(0x202834),oak=M(0xc48652),cream=M(0xf4e9d2),metal=M(0x71838b,.32,{metalness:.27});
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const lit=flat(0xffefc2),orange=flat(0xff612d);
      function sign(name,x,y,z,w,back=false){
        const map=tex(512,112,(g,W,H)=>{
          g.fillStyle="#132739";g.fillRect(0,0,W,H);
          g.fillStyle="#ff683f";g.fillRect(0,0,14,H);
          g.fillStyle="#fff4dd";g.font="bold 61px sans-serif";g.textAlign="center";
          g.fillText(tr(name),260,78,460);
        });
        P(w,w*112/512,flat(0xffffff,map),x,y,z,{ry:back?pi:0});
      }
      const kit={...c,d,dark,oak,cream,metal,flat,lit,orange,sign,upper};
      hall(kit);
      if(upper)workshop(kit);else screen(kit);
      for(const x of [0,6]){
        B(2.33,3.25,.24,dark,x,1.63,6.44);
        for(const s of [-1,1]){
          B(1.03,2.51,.09,x?metal:oak,x+s*.535,1.27,6.28);
          B(.051,.81,.08,lit,x+s*.137,1.19,6.19,off);
        }
        sign(x?lift:exit,x,2.89,6.29,2.16,true);
        sign(x?(upper?"▼ B1":"▲ 2F"):exit,x,1.89,6.19,1.16,true);
        solid(x-1.18,x+1.18,6.17,6.6);
        spot({id:x?"lift":"exit",n:x?lift:exit,x,z:4.98,r:.57,pick:[x,1.6,6.35,2.34,3.28,.34],fn(){
          if(x)IndoorAccess.goFloor(id,upper?"gw-design":"gw-printroom");else Rooms.close();
          return false;
        }});
      }
      const nx=upper?-2.37:-3.3,nz=upper?1.67:2.9;
      solid(nx-.25,nx+.25,nz-.25,nz+.25);
      c.host({key:id,role:"student",x:nx,z:nz,dir:.92,top:upper?"#ac4c38":"#287c83",
        name:L("전시 안내","Ask the exhibitor"),
        lines:upper?[L("가운데 작업대에서 도안과 잉크를 바꾼 뒤 왼쪽 문으로 들어가세요.","Choose a motif and ink at the middle desk, then take the left door."),
          L("찍은 포스터는 옆방과 지하 미디어월에 걸려요.","Your print goes up next door and on the basement media wall.")]:
          [L("화면을 접으면 왼쪽에 최신작, 오른쪽에 그전 작품이 보여요.","Fold the display. The latest print appears on the left, the previous one on the right."),
          L("엘리베이터를 타고 215호에서 직접 한 장 찍어 보세요.","Take the lift to 215 to make your own print.")]});
    }
  });
}

function hall(c){
  const {TH:T,scene,upper,low,mat:M,box:B,panel:P,tex,lit,dark,oak,cream,metal,flat}=c;
  const h=upper?4.4:5.6;
  const floor=tex(256,256,(g,w,h)=>{
    g.fillStyle=upper?"#ae967f":"#70757b";g.fillRect(0,0,w,h);
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      g.fillStyle=upper?"#e3d4bd":"#999ea4";g.fillRect(i*64,j*64,63,63);
    }
    for(let i=0;i<3000;i++){
      g.fillStyle=i%2?"#fff2":"#3212";g.fillRect((i*37)%256,(i*i*57+i*11)%257,2,1);
    }
  },5,4);
  c.shell({wall:upper?cream:dark,floor:M(0xffffff,.75,{map:floor}),ceil:upper?cream:dark,
    lights:[],amb:upper?1.58:1.17,ground:0xc3b4aa});
  for(const x of [-6,-3,0,3,6]){
    B(.095,.09,13.15,dark,x,h-.135,0,off);
    for(const z of [-4,0,4])B(.14,.066,2.9,lit,x,h-.205,z,off);
  }
  for(const s of [-1,1]){
    for(let i=0;i<14;i++)B(.15,h,.118,oak,s*7.89,h/2,6.37-i*.25,off);
    B(.19,.088,13.2,dark,s*7.87,.14,0,off);
    B(.81,.11,2.76,oak,s*6.74,.46,1.66);
    for(const z of [.55,2.77])B(.67,.405,.13,dark,s*6.74,.2,z);
    c.solid(s*6.74-.41,s*6.74+.41,.27,3.05);
  }
  const sun=new T.DirectionalLight(0xffe7c8,1.52);
  scene.add(sun);sun.position.set(9,8,2);
  if(!low){
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.021;
    Object.assign(sun.shadow.camera,{left:-11,right:11,top:10,bottom:-10,near:.1,far:30});
  }
  if(!upper)return;
  const trees=flat(0xffffff,tex(768,320,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,"#6eacc8");sky.addColorStop(.6,"#ffe7bd");
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    for(let j=0;j<3;j++){
      g.fillStyle=["#94a6a9","#618586","#3b6466"][j];
      for(let x=0;x<w;x++){
        const y=103+40*j+30*Math.cos(x*.014+j)+11*Math.sin(x*.054)+4*Math.sin(3*x);
        g.fillRect(x,y,1,h-y);
      }
    }
    for(let j=0;j<12;j++){
      const x=j*82-50,y=180+24*Math.sin(j*4);
      g.fillStyle=j%2?"#ddd6c3":"#c39e7e";g.fillRect(x,y,81,150);
      g.fillStyle="#3b5259";
      for(let i=0;i<4;i++)g.fillRect(x+6,y+8+19*i,67,10);
    }
    for(let i=0;i<750;i++){
      g.fillStyle=["#436c45","#80914e","#294e3f","#abb659"][i%4];
      g.beginPath();g.arc((i*271)%768,239+(i*59)%105+28*Math.cos(i*.49),4+i%14,0,2*pi);g.fill();
    }
  }));
  for(const s of [-1,1]){
    P(8.6,3.39,trees,s*7.94,2.3,-1.53,{ry:-s*pi/2});
    for(let i=-3;i<=3;i++)B(.14,3.48,.065,metal,s*7.82,2.3,-1.53+i*1.43);
    for(const y of [.62,3.21,4])B(.17,.084,8.62,metal,s*7.82,y,-1.53);
    B(.36,.07,8.65,oak,s*7.78,.58,-1.53);
    c.solid(s*7.6,s*8,-5.88,2.8);
  }
  let next=0;
  function light(t){
    if(t<next)return;next=t+1;
    const h=PlayKit.hour(),wet=PlayKit.rain(),night=h<6||h>=19,dusk=h<8||h>=17;
    trees.color.setHex(night?0x37477a:wet?0x9dafbc:dusk?0xffaa65:0xffffff);
    sun.color.setHex(night||wet?0xc9e4ff:dusk?0xffb363:0xfff4dc);
    sun.intensity=night?.38:wet?.78:1.66;
    sun.position.set(h<12?10:-10,night||dusk?4:8,2);
  }
  light(0);c.anim(light);
}

// Two continuous sheets of triangles, one per print. Each vertical ridge
// travels from the right edge of its strip to the middle and toward the
// visitor. At an oblique angle the nearer faces hide the other edition.
function screen(c){
  const {TH:T,d,tex,flat,box:B,dark,metal,oak,lit,sign,spot}=c;
  const w=5.6,h=3.5,count=64,pitch=w/count;
  const sheets=[];
  for(let side=0;side<2;side++){
    const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*12),3);
    const uv=[],index=[];
    for(let i=0;i<count;i++){
      const l=i/count,r=(i+1)/count,k=4*i;
      uv.push(l,0,r,0,r,1,l,1);
      index.push(k,k+1,k+2,k,k+2,k+3);
    }
    geo.setAttribute("position",pos);geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    const map=tex(800,500,g=>poster(g,d.editions[side]));
    const obj=c.add(new T.Mesh(geo,flat(0xffffff,map)),0,.62,-6.03,off);
    obj.userData.live=true;
    sheets.push(pos);
  }
  function shape(k){
    const depth=k*pitch*1.09;
    for(let i=0;i<count;i++){
      const x=i*pitch-w/2,ridge=x+pitch*(1-.5*k),j=4*i;
      sheets[0].setXYZ(j,x,0,0).setXYZ(j+1,ridge,0,depth).setXYZ(j+2,ridge,h,depth).setXYZ(j+3,x,h,0);
      sheets[1].setXYZ(j,ridge,0,depth).setXYZ(j+1,x+pitch,0,0).setXYZ(j+2,x+pitch,h,0).setXYZ(j+3,ridge,h,depth);
    }
    for(const a of sheets)a.needsUpdate=true;
  }
  let fold=0;
  shape(0);
  c.anim((_,dt)=>{
    const goal=d.folded?1:0;
    if(fold===goal)return;
    fold+=Math.sign(goal-fold)*Math.min(Math.abs(goal-fold),dt*1.7);
    shape(fold*fold*(3-2*fold));
  });
  B(6.01,3.92,.26,metal,0,2.37,-6.29,off);
  B(5.85,3.75,.13,dark,0,2.37,-6.14,off);
  for(let i=0;i<30;i++)for(const s of [-1,1])B(.071,5.53,.31,oak,s*(3.17+i*.161),2.77,-6.38,off);
  B(6,.056,.22,lit,0,.283,-6.11,off);
  c.solid(-8,8,-6.6,-5.88);
  const close=L("화면 접기","Fold display"),open=L("화면 펼치기","Flatten display");
  const wall=spot({id:"wall",n:close,x:0,z:1.77,r:1.29,pick:[0,2.38,-6.01,5.8,3.75,.27],fn(){
    d.folded=!d.folded;wall.n=d.folded?open:close;
    return d.folded?L("좌우로 걸어 보세요. 보는 쪽에 따라 그림이 바뀝니다.","Walk left or right to see different prints."):label(d.editions[0]);
  }});
  for(const s of [-1,1]){
    const x=s*5.42;
    B(1.04,.012,.63,metal,x,.01,-.81,off);
    for(let i=-1;i<=1;i++)B(.056,.013,.45,lit,x+.21*i,.019,-.81,{ry:s*.78,cast:false});
    B(1.38,.88,.61,oak,x,.44,-3.23);
    B(1.54,.1,.72,dark,x,.925,-3.23);
    sign(s<0?"A":"B",x,.54,-2.904,1.04);
    c.solid(x-.78,x+.78,-3.61,-2.85);
    spot({id:s<0?"left":"right",n:s<0?L("왼쪽 작품 보기","See left print"):L("오른쪽 작품 보기","See right print"),
      x,z:-.81,r:1,pick:[x,.49,-3.23,1.54,.98,.72],fn(){
        d.folded=true;wall.n=open;return label(d.editions[s<0?0:1]);
      }});
  }
}

function workshop(c){
  const {TH:T,box:B,cyl:C,panel:P,tex,spot,sign,d,oak,cream,dark,metal,orange,lit,flat}=c;
  // Two independently accessible doorways plus a passage between the galleries.
  function divider(x0,x1,z0,z1){
    B(x1-x0,4.37,z1-z0,cream,(x0+x1)/2,2.185,(z0+z1)/2,off);
    c.partition(x0,x1,z0,z1);
  }
  divider(-2.48,2.48,-.11,.11);
  divider(-.11,.11,-6.6,-4.52);
  divider(-.11,.11,-2.28,0);
  B(.22,1.58,2.24,cream,0,3.61,-3.4,off);
  for(const z of [-2.29,-4.51])B(.29,2.85,.11,oak,0,1.42,z);
  for(const s of [-1,1]){
    const x=s*3.76;
    divider(s*6.5-1.46,s*6.5+1.46,-.11,.11);
    B(2.56,1.58,.22,cream,x,3.61,0,off);
    for(const dx of [-1.24,1.24])B(.12,2.92,.33,oak,x+dx,1.46,0);
    B(2.6,.11,.33,oak,x,2.82,0);
    sign(s<0?"215":"215-1",x,3.23,.14,1.75);
  }
  const preview=tex(800,500,g=>poster(g,d.draft));
  B(2.55,1.67,.12,dark,0,2.04,.18);
  P(2.39,1.495,flat(0xffffff,preview),0,2.04,.252);
  B(3.85,.12,.92,oak,0,.93,.71);
  for(const x of [-1.73,1.73])B(.12,.92,.71,dark,x,.46,.71);
  c.solid(-1.94,1.94,.11,1.18);
  for(let i=0;i<3;i++){
    const x=.67+i*.36;
    C(.135,.135,.275,c.mat(parseInt(colors[i][0].slice(1),16)),x,1.13,.71,off);
    C(.14,.14,.04,dark,x,1.285,.71,off);
    const cover=flat(0xffffff,tex(320,200,g=>{
      g.scale(.4,.4);poster(g,{scene:i,ink:i});
    }));
    B(.62,.065,.41,cream,-x,1.054+i*.068,.72,off);
    P(.61,.38,cover,-x,1.091+i*.068,.72,{rx:-pi/2});
  }
  for(const s of [-1,1]){
    const motif=s<0;
    const n=motif?L("다음 도안","Next motif"):L("잉크 바꾸기","Change ink");
    sign(motif?L("도안","Motif"):L("잉크","Ink"),s*.53,.74,1.19,.88);
    spot({id:motif?"motif":"ink",x:s*.9,z:3.99,n,r:.82,pick:[s*1.04,.98,.7,1.62,.84,1.05],fn(){
      const key=motif?"scene":"ink";
      d.draft[key]=(d.draft[key]+1)%3;
      paint(preview,d.draft);
      return tr(titles[d.draft.scene])+"   /   "+tr(inks[d.draft.ink]);
    }});
  }
  // A single shared print texture feeds the tray and the frame next door.
  const sheet=tex(800,500,g=>poster(g,d.editions[0])),art=flat(0xffffff,sheet);
  const x=-3.76;
  B(2.65,.91,1.15,dark,x,.455,-5.18);
  B(2.48,.63,1.12,metal,x,1.26,-5.18);
  B(2.16,.19,.09,dark,x,1.14,-4.613);
  B(2.36,.073,1.25,oak,x,.94,-4.18);
  B(2.63,.19,1.26,cream,x,1.67,-5.18);
  for(let i=-1;i<=1;i++)B(.15,.067,.04,i?lit:orange,x+.29*i,1.45,-4.601,off);
  for(const s of [-1,1])B(.122,.53,1.21,dark,x+1.17*s,1.9,-5.18,off);
  C(.19,.19,2.24,orange,x,1.967,-5.18,{rz:pi/2,cast:false});
  const stripe=B(2.21,.027,.034,dark,0,0,0,off);
  // Keep the stripe in world units, independent of the scaled unit cylinder.
  const tray=P(1.54,.963,art,x,1.01,-4.1,{rx:-pi/2});
  tray.userData.live=stripe.userData.live=true;
  let progress=1;
  function feed(){
    tray.position.z=-5.06+progress*.96;
    stripe.position.set(x,1.967+.19*Math.cos(progress*6*pi),-5.18+.19*Math.sin(progress*6*pi));
  }
  feed();
  c.anim((_,dt)=>{if(progress<1){progress=Math.min(1,progress+dt);feed();}});
  sign(press,x,2.78,-6.5,2.61);
  c.solid(x-1.34,x+1.34,-5.84,-3.54);
  spot({id:"print",x,z:-1.59,n:press,r:.91,pick:[x,1,-4.67,2.68,2.22,2.26],fn(){
    const last=d.editions[0];
    if(last.no&&last.scene===d.draft.scene&&last.ink===d.draft.ink)
      return L("이미 걸린 작품이에요. 도안이나 잉크를 바꿔 보세요.","Already on display. Change the motif or ink.");
    d.editions=[{...d.draft,no:last.no+1},last];d.folded=false;
    paint(sheet,d.editions[0]);progress=0;feed();
    return tr(L("215-1호와 지하 미디어월에 전시했어요.","On display in 215-1 and on the B1 media wall."))+"  #"+(last.no+1);
  }});
  B(2.88,1.96,.15,oak,-x,1.92,-6.43);
  B(2.77,1.85,.064,cream,-x,1.92,-6.32);
  P(2.55,1.594,art,-x,1.92,-6.28);
  B(2.74,.061,.22,lit,-x,3.14,-6.29,off);
  c.solid(-x-1.46,-x+1.46,-6.6,-6.22);
  spot({id:"frame",x:-x,z:-2.18,n:L("작품 정보","Print details"),r:1.05,
    pick:[-x,1.92,-6.33,2.9,1.98,.23],fn:()=>label(d.editions[0])});
  for(const s of [-1,1]){
    const px=6.55*s;
    B(1.13,1.02,1.1,cream,px,.51,-3.8);
    for(let j=0;j<13;j++)B(.94,.059,.77,j%3?oak:dark,px,1.06+j*.073,-3.8,{ry:s*j*.17,cast:false});
    c.solid(px-.65,px+.65,-4.44,-3.16);
  }
}
})();
