/* 전망대 75-1동의 세 식당. 층과 운영은 생협 안내(snuco.snu.ac.kr/식당안내): 3층 제3식당 478석, 4층 푸드코트 450석(2024년 2월 개장, 가게 넷), 5층 두레미담 479석.
   5층의 짙은 청록 깊은 창살과 커튼월, 참나무 식탁과 노란 의자, 양쪽에서 담는 자율 배식 섬, 스테인리스 음료통, 벽 진열장은
   https://place.map.kakao.com/27494749 의 사진을 눈으로 보고 맞췄다. 3층과 4층은 실내 사진을 찾지 못해 같은 건물의 창과 천장에
   상차림 사진(분홍 식판, 갈색 쟁반과 네 칸 메뉴 화면)을 더해 어림했다. 방은 한 층 홀의 창가 쪽 일부다.
   고른 음식과 도장은 이번 방문에만 남고 식비와는 관계없다. 부품 묶음은 tools/blender/kit/in_food.py */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-lookout"])return;
const {L}=PlayKit,pi=Math.PI,off={cast:false},sides=[-1,1],H=3;
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const stops=[
  ["gw-lookout",L("3층 제3식당","3F Cafeteria"),L("배식대","Counter"),L("돼지국밥","Pork soup"),L("뚝배기 불고기","Bulgogi")],
  ["gw-foodcourt",L("4층 푸드코트","4F Food Court"),L("주문 화면","Order screen"),L("순두부찌개","Soft tofu stew"),L("돈가스와 우동","Cutlet and udon")],
  ["gw-duremidam",L("5층 두레미담","5F Duremidam"),L("음료대","Drinks"),L("녹차","Green tea"),L("오미자차","Omija tea")]
];
const view=L("창가 자리","Window seat"),exit=L("출구","Exit");
for(const [level,[id,n,counter]] of stops.entries()){
  const destinations=stops.filter(a=>a[0]!==id);
  const walk=(id,n,pitch=0,yaw=0)=>({id,walk:id,n,pitch,yaw});
  Rooms.register(id,{
    n,icon:"🍱",dong:"75-1",floor:3+level,first:true,batch:true,h:H,far:240,
    kits:["in-food","in-food-dure",...(level<2?["in-food-serve"]:[]),"indoor-fix","indoor-door","indoor-floor","indoor-small"],
    sub:L("왼쪽에서 고르고 오른쪽 창가에서 맛보세요","Pick on the left, taste by the right window"),
    bounds:{x0:-9,x1:9,z0:-7,z1:7},spawn:{x:0,z:4.18,cam:0,pitch:.045},
    liftSpawn:{x:-3.18,z:4.83,cam:-.37,pitch:.06},
    cams:[walk("pick",counter,.02),walk("taste",view,.39),
      ...destinations.map((d,i)=>walk("lift"+i,d[1],-.03,pi)),walk("exit",exit,-.05,pi)],
    build(c){build(c,level,destinations);}
  });
}

function build(c,level,destinations){
  const {TH:T,box:B,panel:P,mat:M,tex,solid,spot,visitData:data}=c;
  const court=level===1,dure=level===2,[id,title,counter,one,two]=stops[level];
  const put=(id,x,y,z,o)=>c.part(id,x,y,z,Object.assign({age:.06},o));
  const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
  const FIN=0x12403d,DARK=0x1d2224,OAK=0xc08a4a,STEEL=0xc9cdcf,CHAIR=[0xe08a35,0xe6e3da,0xe8b922][level];
  let seed=7510+level;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

  // 글자판 한 장
  const shops=[L("파스타와 스테이크","Pasta and steak"),L("덮밥","Rice bowls"),L("순두부","Soft tofu"),L("돈가스와 우동","Cutlet and udon")];
  const names=[title,exit,...destinations.map(d=>d[1]),...(court?shops:dure?[L("자율 배식","Help yourself"),L("원하는 만큼 담으세요","Take as much as you like"),L("견본 식단","Sample meals"),L("퇴식구","Tray return")]:
    [L("배식대","Counter"),L("줄은 왼쪽으로 서 주세요","Please queue to the left"),L("오늘의 뚝배기","Today's hot pots"),L("퇴식구","Tray return")])];
  const row=i=>[i%2*512,Math.floor(i/2)*96,512,96],R={week:[0,400,230,300],tag:[240,400,260,120],screen:[512,400,512,288]};
  const sheet=tex(1024,704,g=>{
    names.forEach((n,i)=>{
      const [x,y,w,h]=row(i),shop=court&&i>3;
      g.fillStyle=i===1?"#1f7a4c":i===2||i===3?"#2a3438":shop?["#7a2f28","#8a5a22","#2f4f63","#3f4a2c"][i-4]:["#1d5a54","#4a3020","#17403c"][level];g.fillRect(x,y,w,h);
      if(shop){g.fillStyle="#f6d9a0";g.fillRect(x,y+h-7,w,7);}
      g.fillStyle="#fff8e8";g.textAlign="center";g.font="800 50px system-ui,sans-serif";g.fillText(tr(n),x+w/2,y+66,w-36);
    });
    const [wx,wy,ww,wh]=R.week;g.fillStyle="#fdfdfb";g.fillRect(wx,wy,ww,wh);g.fillStyle="#17403c";g.fillRect(wx,wy,ww,42);g.fillStyle="#fff";g.font="800 24px system-ui,sans-serif";g.fillText(tr(L("주간 식단","This week")),wx+ww/2,wy+30,ww-20);
    for(let i=0;i<5;i++)for(let j=0;j<6;j++)for(let k=0;k<3;k++){g.fillStyle=j?"#5a646c":"#17403c";g.fillRect(wx+12+i*43,wy+54+j*40+k*9,16+rand()*18,4);}
    const [tx,ty]=R.tag;g.fillStyle="#f6f1e4";g.fillRect(tx,ty,260,120);g.fillStyle="#4a3020";g.font="700 24px system-ui,sans-serif";
    [L("알레르기 표시는","Allergen notes are"),L("식단표에 있어요","on the weekly menu")].forEach((s,i)=>g.fillText(tr(s),tx+130,ty+50+i*36,240));
    // 네 칸 주문 화면
    const [sx,sy,sw,sh]=R.screen;g.fillStyle="#101417";g.fillRect(sx,sy,sw,sh);
    shops.forEach((n,i)=>{const x=sx+6+i*126;g.fillStyle=["#f3e2d6","#f5ead2","#e6edf2","#eaefdc"][i];g.fillRect(x,sy+6,122,sh-12);g.fillStyle=["#7a2f28","#8a5a22","#2f4f63","#3f4a2c"][i];g.fillRect(x,sy+6,122,34);g.fillStyle="#fff";g.font="800 17px system-ui,sans-serif";g.fillText(tr(n),x+61,sy+29,114);
      for(let k=0;k<6;k++){const u=x+32+(k%2)*58,v=sy+72+Math.floor(k/2)*74;g.fillStyle="#fff";g.beginPath();g.arc(u,v,22,0,7);g.fill();g.fillStyle=["#c9502a","#8a5a33","#d9a441","#6d4027","#b8402a","#e3c06a"][(k+i*2)%6];g.beginPath();g.arc(u,v,15,0,7);g.fill();g.fillStyle="#00000066";g.fillRect(u-20,v+28,40,4);g.fillStyle="#b8402a";g.fillRect(u-12,v+35,24,4);}});
  });
  const print=flat(0xffffff,sheet);
  function card(w,h,r,x,y,z,ry=0,rx=0){
    const g=new T.PlaneGeometry(w,h),u=g.attributes.uv;
    for(let i=0;i<4;i++)u.setXY(i,(r[0]+u.getX(i)*r[2])/1024,1-(r[1]+r[3]-u.getY(i)*r[3])/704);
    return c.add(new T.Mesh(g,print),x,y,z,{ry,rx,cast:false});
  }

  // 틀
  const beige=c.surf("porcelain",{c:0xcbbfa9}),vinyl=c.surf("deco-oak",{c:court?0xb9aa96:0xcdb394});
  const floors=dure?[[-9,-1.7,beige],[-1.7,9,vinyl]]:[[-9,9,court?vinyl:beige]];
  for(const [a,b,m] of floors)c.floor(P(b-a,14,m,(a+b)/2,0,0,{rx:-pi/2})).name="floor";
  P(18,14,c.surf("paint",{c:0xe4e4e0}),0,H,0,{rx:pi/2});
  const paint=c.surf("paint",{c:0xece6d8}),wood=c.surf("wood-panel",{c:0xc79a62});
  P(18,H,paint,0,H/2,7,{ry:pi});P(14,H,dure?wood:paint,-9,H/2,0,{ry:pi/2});P(14,H,dure?wood:paint,9,H/2,0,{ry:-pi/2});
  put("skirt",0,0,6.995,{yaw:pi,size:[18,1.25,1],c:0x5a4636});for(const s of sides)put("skirt",s*8.995,0,0,{yaw:-s*pi/2,size:[14,1.25,1],c:0x5a4636});
  vista(c,level,flat);

  // 커튼월: 깊은 청록 세로 창살과 검은 가로틀, 롤 블라인드
  const glass=M(0xdcebf2,.1,{transparent:true,opacity:.09,depthWrite:false});
  for(let i=0;i<=12;i++)put("bar-metal",-9+i*1.5,0,-6.94,{size:[.075,H,.25],c:FIN});
  for(const [y,h] of [[0,.08],[.20,.05],[.95,.07],[H-.10,.10]])put("bar-metal",0,y,-6.98,{size:[18,h,.12],c:DARK});
  P(18,H,glass,0,H/2,-7.02,off);
  for(let i=0;i<12;i++){
    const x=-8.25+i*1.5;c.window(x,1.55,-7,1.4,2.7,{ry:0,sky:1});
    if(i%4===1){for(const s of sides)put("bar-metal",x+s*.68,.26,-6.96,{size:[.05,.68,.05],c:DARK});for(const y of [.26,.89])put("bar-metal",x,y,-6.96,{size:[1.4,.05,.05],c:DARK});}
    const d=[.5,.9,.32,.32,1.5,.4,.32,.6,.32,.9,1.3,.4][(i*5+level*3)%12];put("blind-roll",x,H-.12-d,-6.80,{size:[1.38,d,1],c:0x9da09f});
  }
  // 천장: 작은 둥근 매입등이 촘촘하다
  for(let i=0;i<11;i++)for(let j=0;j<8;j++){const x=-8.1+i*1.62,z=-6.1+j*1.72;put("downlight",x,H,z,{s:.86,c:0xfff3e0});c.lamp(x,H-.012,z,.11,.11,{c:0xfff0dc,i:1.5,down:1});}
  for(const [x,z] of [[-5.7,-3.5],[2.4,-3.5],[-5.7,3.4],[5.7,3.4]])put("ac-cassette",x,H,z,{});for(let i=0;i<4;i++)put(i%2?"smoke":"sprinkler",-6.6+i*4.4,H,.1,{});

  // 승강기 둘과 출구
  for(const x of [-5,0,5]){
    const k=x<0?0:1,d=destinations[k],name=x?d[1]:exit;
    if(x){
      put("elev-frame",x,0,6.99,{yaw:pi,size:[1,2.15,1]});for(const s of sides)put("elev-leaf",x+s*.25,.01,7.04,{yaw:pi,size:[.498,2.14,1]});put("elev-panel",x-.8,1.1,6.99,{yaw:pi});
      card(1.5,.28,row(2+k),x,2.62,6.985,pi);
    }else{
      for(const s of sides){put("leaf-glass",s*.49,.01,6.96,{yaw:pi,size:[.97,2.2,1]});put("pull-bar",s*.10,1.05,6.95,{yaw:pi,size:[1,.6,1]});}
      put("frame-door",0,0,6.99,{yaw:pi,size:[2,2.24,1],c:0x5a4636});P(2,2.2,flat(0x454a4c),0,1.1,6.992,{ry:pi});put("exit-sign",0,2.6,6.99,{yaw:pi});
    }
    solid(x-1.2,x+1.2,6.66,7);
    spot({id:x?"lift"+k:"exit",n:name,x,z:5.29,pick:[x,1.5,6.74,2.32,3,.37],r:x?.64:.44,fn(){
      if(x)IndoorAccess.goFloor(id,d[0]);else Rooms.close();
      return false;
    }});
  }
  put("hydrant-box",2.55,0,6.99,{yaw:pi,c:0xe4e0d4});put("extinguisher",3.05,0,6.76,{yaw:pi});solid(2.2,3.2,6.7,7);put("clock",-2.5,2.3,6.99,{yaw:pi});
  put("board-pin",-2.5,1.05,6.99,{yaw:pi,size:[1.1,.9,1],c:0x6f7f6a});card(.5,.65,R.week,-2.72,1.5,6.965,pi);card(.42,.2,R.tag,-2.2,1.55,6.965,pi);

  // 식탁: 두 개를 이은 여덟 자리
  const kind=level?"table-oakw":"table-snuco",top=level?OAK:0xefede7;
  function pair(x,z,n=2,skip){
    for(let i=0;i<n;i++)put(kind,x+(i-(n-1)/2)*1.2,0,z,{size:[1.196,.72,.75],c:top});
    for(let j=0;j<n*2;j++)for(const s of sides){if(skip?.(j,s))continue;const chair=level<2&&rand()<.0?0:CHAIR;put("chair-rib",x+(j-n+.5)*.6+(rand()-.5)*.06,0,z+s*.58+(rand()-.5)*.05,{yaw:(s>0?pi:0)+(rand()-.5)*.14,c:level===2&&rand()<.12?0xe08a35:chair,seed:Math.floor(rand()*255)});}
    solid(x-n*.6-.03,x+n*.6+.03,z-.85,z+.85);
  }
  for(const x of [1.1,4,6.9]){pair(x,-4.56,2,(j,s)=>x===4&&s>0&&(j===1||j===2));pair(x,-1.2);pair(x,.78);pair(x,2.76);}
  for(const x of court?[-7.4,-4.9,-2.4]:[-7.3,-4.7])pair(x,2.76);
  if(court)for(const x of [-7.2,-4.5])pair(x,-6.05,1);else for(const x of [-7.3,-4.7])pair(x,-5.35);
  for(const [x,z,s] of [[8.55,-6.3,1],[8.5,4.6,.9]])put(dure?"plant-palm":"plant-fig",x,0,z,{s:s*(dure?.72:1),c:0xefece4});

  const choices=[one,two],key="dish"+level;
  data[key]??=-1;data.stamps??=0;
  const choice=()=>data[key];
  const selected=()=>tr(choices[choice()]);
  // 고르는 자리는 층마다 다르다
  if(dure){
    for(const x of [-6.35,-3.7])put("buffet-island",x,0,-2.02,{});solid(-7.7,-2.36,-2.76,-1.28);
    for(let i=0;i<4;i++)put("tray-stack",-8.55,.86,-2.7+i*.42,{yaw:pi/2,size:[.8,.5,.8],c:0xf1f0ec});
    put("bar-wood",-8.6,0,-2.1,{yaw:pi/2,size:[2.0,.82,.62],c:0xb98a55});put("bar-stone",-8.6,.82,-2.1,{yaw:pi/2,size:[2.06,.04,.68],c:0xe6e4de});solid(-9,-8.24,-3.15,-1.05);
    // 음료대: 파란 꼭지 음료통 둘과 컵, 옆에 보온고
    put("bar-steel",-5,.0,-.98,{size:[2.5,.84,.5],c:STEEL});put("bar-stone",-5,.84,-.98,{size:[2.56,.04,.56],c:0xe6e4de});put("bar-dark",-5,0,-.98,{size:[2.505,.09,.505],c:DARK});for(let i=-1;i<=1;i++)put("bar-dark",-5+i*.62,.12,-.7285,{size:[.006,.70,.004],c:0x5b6063});solid(-6.3,-3.7,-1.28,-.68);
    for(const x of [-5.95,-4.05])put("bev-urn",x,.88,-1.02,{});for(let i=0;i<10;i++)put("cup",-3.72-.0+.0*i-.085*(i%5)+.0,.88,-.86+.085*Math.floor(i/5),{c:0xe9ecec});
    put("case-sample",8.99,0,1.6,{yaw:-pi/2});put("case-sample",8.99,0,3.7,{yaw:-pi/2});solid(8.5,9,.6,4.7);card(1.6,.30,row(6),8.93,2.22,2.65,-pi/2);
    card(2.2,.41,row(4),-6.35,2.32,-2.04);card(2.2,.41,row(5),-3.7,2.32,-2.04);for(const x of [-6.35,-3.7]){B(2.24,.45,.03,M(0x17403c,.6),x,2.32,-2.06,off);for(const s of sides)put("light-wire",x+s*.9,2.545,-2.06,{size:[1,H-2.545,1]});}
    put("rice-warmer",-8.62,0,.35,{yaw:pi/2});put("rice-warmer",-8.62,0,1.1,{yaw:pi/2});solid(-9,-8.26,0,1.45);card(.5,.65,R.week,-8.98,1.62,-.45,pi/2);
  }else{
    const w=court?1.76:2.86,n=court?4:2,x0=court?-8.84:-7.86,zc=-1.69;
    for(let i=0;i<n;i++){
      const x=x0+w*(i+.5);put("serve-front",x,0,zc,{size:[w-.01,1,1],c:court?0xe6e4de:0x4a4d50});put("serve-glass",x,.9,zc+.1,{size:[w-.06,1,1]});
      const list=court?[["fry","salad","soup"],["rice","meat","namul"],["soup","kimchi","rice"],["fry","fry","stew"]][i]:[["soup","meat","kimchi","rice","stew"],["namul","kimchi","fry","rice","salad"]][i];
      list.forEach((k,j)=>put("pan-"+k,x-(list.length-1)*.18+.36*j,.9,zc-.11,{}));
    }
    const a=x0,b=x0+w*n,m=(a+b)/2,back=court?-4.75:-3.25;
    // 떠 있는 간판 상자와 기둥
    for(let i=0;i<=n;i++)put(court?"bar-metal":"bar-steel",a+w*i,.0,zc-.36,{size:[.07,H,.09],c:court?DARK:STEEL});
    if(court)for(let i=0;i<4;i++){
      const x=x0+w*(i+.5);B(w-.08,.62,.10,M(DARK,.6),x,2.45,zc-.36,off);card(w-.16,(w-.16)*96/512,row(4+i),x,2.55,zc-.305);card((w-.16),.20,[R.screen[0]+6+i*126,R.screen[1]+110,122,40],x,2.26,zc-.305);
      put(i%2?"range-pots":"shelf-steel",x+(i%2?0:.02),0,back+.55,{size:[.92,1,1]});put("hood-steel",x,H,back+.7,{size:[w-.14,1,1]});
      B(.05,H,3,c.surf("paint",{c:0xdedcd5}),a+w*i,H/2,(zc+back)/2-.2,off);
    }else{
      B(b-a,.5,.10,M(0x1d5a54,.6),m,2.44,zc-.36,off);card(2.4,.45,row(4),-6.43,2.44,zc-.305);card(2.4,.45,row(6),-3.57,2.44,zc-.305);
      for(const y of [1.72,2.16])put("bar-steel",m,y,zc-.36,{size:[b-a,.05,.07],c:STEEL});for(let i=0;i<6;i++)put("bar-white",a+(b-a)*(i+.5)/6,1.77,zc-.36,{size:[(b-a)/6-.012,.39,.02],c:0xa9c6bf});
      put("bar-steel",m,.0,back+.3,{size:[b-a,.86,.55],c:STEEL});for(const x of [-7.4,-6.4,-3.4])put("bev-urn",x,.86,back+.3,{});for(const x of [-5.4,-4.6])put("tray-stack",x,.86,back+.3,{c:0xa06a66});put("rice-warmer",-2.75,0,back+.72,{});
    }
    if(court){B(b-a+.05,H,.08,c.surf("paint",{c:0xdedcd5}),m,H/2,back,off);P(b-a,H,c.surf("tile-white",{c:0xe6e9e7}),m,H/2,back+.045);c.partition(-9,b+.05,back-.05,zc+.42);B(.05,H,3.05,c.surf("paint",{c:0xdedcd5}),b+.02,H/2,(zc-.36+back)/2,off);}
    else{solid(a-.06,b+.06,zc-.42,zc+.42);solid(a-.06,b+.06,back,back+.95);}
    if(court){put("kiosk-ticket",-8.6,0,.3,{yaw:pi/2});put("kiosk-ticket",-8.6,0,1.05,{yaw:pi/2});solid(-9,-8.3,0,1.35);card(1.9,1.07,R.screen,-8.97,2.05,-.05,pi/2);}
    else{put("tray-cart",-8.45,0,.55,{yaw:pi/2});solid(-8.85,-8.05,0,1.1);put("water",-8.72,0,1.6,{yaw:pi/2,c:0xf1f1ee});card(.5,.65,R.week,-8.98,1.7,.6,pi/2);}
    put("return-unit",8.48,0,.2,{yaw:-pi/2});solid(7.95,9,-1.2,1.6);card(1.6,.30,row(7),8.0,2.28,.2,-pi/2);
  }

  // 고르는 화면. 두 줄이 세로 화면에서도 보이게 크게
  const board=tex(512,448,()=>{}),g=board.image.getContext("2d");
  put("tv",-5,1.255,dure?-1.0:-1.10,{size:[.95,.83,1]});if(dure)put("bar-steel",-5,.88,-1.02,{size:[.06,.4,.05],c:STEEL});else put("bar-steel",-5,.90,-1.14,{size:[.06,.38,.05],c:STEEL});
  const bz=dure?-.935:-1.035;P(.9,.79,flat(0xffffff,board),-5,1.67,bz);
  function update(){
    g.fillStyle="#172e30";g.fillRect(0,0,512,448);
    g.textAlign="center";g.fillStyle="#ffe1a5";g.font="bold 61px sans-serif";g.fillText(tr(counter),256,86,450);
    choices.forEach((name,i)=>{
      g.fillStyle=choice()===i?"#ffd182":"#344d50";g.fillRect(18,123+159*i,476,145);
      g.fillStyle=choice()===i?"#231d18":"white";g.font="bold 60px sans-serif";g.fillText(tr(name),256,216+159*i,438);
    });
    board.needsUpdate=true;
  }
  update();
  // 창가 식탁에 차려지는 상
  const dx=4,dy=.72,dz=-4.48,dishes=dure?[0x8f9a34,0xc2505a].map(col=>[put("meal-comp",dx,dy,dz,{}),put("mug",dx+.30,dy,dz-.06,{c:0xf0eee8}),put("bar-white",dx+.30,dy+.088,dz-.06,{size:[.052,.003,.052],c:col})]):
    (court?["meal-pot","meal-udon"]:["meal-gukbap","meal-bulgogi"]).map(k=>[put(k,dx,dy,dz,{})]);
  // 김은 작은 그림 한 장
  const steam=flat(0xffffff,tex(96,128,g=>{
    for(let i=0;i<30;i++){
      const x=48+17*Math.sin(i*.31),y=125-3.6*i,grad=g.createRadialGradient(x,y,0,x,y,20);
      grad.addColorStop(0,"#fffaf16e");grad.addColorStop(1,"#fffaf100");g.fillStyle=grad;g.fillRect(x-20,y-20,40,40);
    }
  }));
  steam.transparent=true;steam.depthWrite=false;
  const sx=dure?dx+.30:dx-.035,sy=dure?dy+.24:dy+.26,vapor=P(.13,.24,steam,sx,sy,dz-.05,off);vapor.userData.live=true;
  c.anim(t=>{
    if(!vapor.visible)return;
    vapor.position.x=sx+.018*Math.sin(3*t);vapor.position.y=sy+.02*Math.cos(3*t);steam.opacity=.26+.132*Math.cos(3*t);
  });
  function plate(){
    dishes.forEach((d,i)=>d.forEach(p=>p.hide(i!==choice())));vapor.visible=choice()>=0;
  }
  plate();
  const stamp=tex(512,128,()=>{}),ctx=stamp.image.getContext("2d");
  put("bar-wood",4,.72,-4.86,{size:[.93,.26,.03],c:0x6b4a33});P(.883,.22,flat(0xffffff,stamp),4,.85,-4.843);
  function mark(){
    ctx.fillStyle="#f7eac8";ctx.fillRect(0,0,512,128);
    ctx.textAlign="center";ctx.font="bold 59px sans-serif";
    for(let i=0;i<3;i++){
      const x=91+i*165;
      ctx.fillStyle=data.stamps&(1<<i)?"#a43722":"#a8997c";ctx.fillRect(x-71,10,142,108);
      ctx.fillStyle="#fff7ec";ctx.fillText(i+3+"F",x,84);
    }
    stamp.needsUpdate=true;
  }
  mark();
  spot({id:"pick",pick:[-5,1.6,bz-.05,.97,1,.19],x:-5,z:.46,r:.93,n:L("메뉴 고르기","Choose an item"),fn(){
    data[key]=(choice()+1)%2;plate();update();
    return selected()+"  /  "+tr(L("오른쪽 창가에 차렸어요","Served by the window on the right"));
  }});
  spot({id:"taste",pick:[4,1.0,-4.56,2.39,.85,1.04],x:4,z:-2.91,r:.85,n:L("맛보고 도장 찍기","Taste and stamp"),fn(){
    if(choice()<0)return L("왼쪽에서 먼저 메뉴를 골라 주세요.","Choose something on the left first.");
    data.stamps|=1<<level;mark();
    if(data.stamps===7)return L("전망대 세 층을 다 맛봤어요!","You tasted all three floors!");
    return selected()+"  /  "+tr(L("이번 방문 도장","Stamps this visit"))+" "+[1,2,4].filter(b=>b&data.stamps).length+"/3";
  }});
  c.host({x:-1.64,z:-1.99,dir:.39,key:id,role:"student",top:["#286d63","#ab412b","#635244"][level],
    name:L("식당 안내 듣기","Ask about dining"),
    lines:[L("층마다 창가에서 맛보면 도장이 하나씩 찍혀요.","Taste at each window seat to stamp your card."),
      [L("배식대에서 또 누르면 다른 뚝배기로 바꿀 수 있어요.","Press again at the counter to switch bowls."),
       L("가게는 넷인데 주문은 화면 하나에서 해요. 번호가 뜨면 받으러 가세요.","Four kitchens share one order screen. Pick up when your number shows."),
       L("반찬은 섬 양쪽 어디서나 담을 수 있어요. 차는 파란 꼭지 통에서 따라요.","Fill your tray from either side of the island. Tea comes from the urns with blue taps.")][level]]});
  solid(-1.87,-1.41,-2.22,-1.76);
}

// A real gap in the front wall gives the trees, nearby blocks and ridgeline
// different parallax. X, Z offsets and heights from campus.json (75-1 centre).
// Terrain falloff, planting, distant hills and facades are approximations.
function vista(c,level,flat){
  const {TH:T,tex,box:B,panel:P}=c,frame=flat(0x4a5355),oak=flat(0xcbbda4);
  let seed=751;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sky=flat(0xffffff,tex(1024,512,(g,w,h)=>{
    const grad=g.createLinearGradient(0,48,0,264);
    grad.addColorStop(0,"#4799d9");grad.addColorStop(1,"#fff7dc");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){
      g.fillStyle=["#98b5c4","#7796a2","#4b7069","#294f43"][j];
      g.beginPath();g.moveTo(0,h);
      for(let i=0;i<=w;i++)g.lineTo(i,207+j*21+17*Math.cos(i*.025+j)+7*Math.sin(i*.09-j)+rnd()*(2+j*4));
      g.lineTo(w,h);g.fill();
    }
  }));
  sky.side=T.BackSide;
  c.add(new T.Mesh(new T.CylinderGeometry(188,188,305,64,1,true),sky),0,0,0,off);
  const facade=flat(0xffffff,tex(128,96,(g,w,h)=>{
    g.fillStyle="#ddcdb8";g.fillRect(0,0,w,h);
    g.fillStyle="#b9a68f";g.fillRect(0,0,w,6);
    for(let j=0;j<4;j++){
      g.fillStyle=j%2?"#415867":"#597581";g.fillRect(j*32+1,14,29,54);
      g.fillStyle="#9fb4bd";g.fillRect(j*32+1,15,29,11);
    }
  }));
  const drop=level*4;
  for(const [x,z,w,h] of [[-5,-134,84,24],[86,-140,34,16.4],[-13,-51,48,16.4],[128,-67,72,20.2]]){
    const roof=h-12-drop+z*.049;
    B(w,h,14,frame,x,roof-h/2,z,off);
    const nx=Math.round(w/6),ny=Math.round(h/4);
    for(let j=0;j<nx;j++)for(let k=0;k<ny;k++)
      P(w/nx+.015,h/ny+.01,facade,x-w/2+(j+.5)*w/nx,roof-(k+.5)*h/ny,z+7.04);
    B(w+.62,.47,15,oak,x,roof,z,off);
  }
  const leaves=flat(0xffffff,tex(1024,256,(g,w,h)=>{
    g.fillStyle="#233b31";g.fillRect(0,146,w,110);
    for(let j=0;j<60;j++){
      const x=rnd()*w,y=33+66*rnd();
      g.fillStyle="#473729";g.fillRect(x-2.5,y,5,h);
      for(let i=0;i<22;i++){
        const a=rnd()*2*pi,r=rnd()*28,u=x+r*Math.cos(a),v=y+1.23*r*Math.sin(a);
        const tint=68+Math.floor(rnd()*40),lum=22+rnd()*10-6*Math.sin(a);
        g.fillStyle="hsl("+tint+",34%,"+lum+"%)";
        g.beginPath();g.arc(u,v,12,0,2*pi);g.fill();
        g.fillStyle="hsl("+tint+",37%,"+(lum+12)+"%)";
        for(let k=0;k<44;k++)g.fillRect(u+rnd()*26-13,v+rnd()*18-14,1+rnd()*3,2);
      }
    }
  }));
  leaves.alphaTest=.5;
  P(126,27,leaves,0,-10-drop,-35);
  const nearTrees=P(55,19,leaves,0,-9.6-drop*.54,-16);
  nearTrees.scale.x*=-1;
  let last="";
  const update=()=>{
    const h=PlayKit.hour(),wet=PlayKit.rain(),night=h<6||h>=19,dusk=h<8||h>=17;
    const key=Math.floor(h*6)+"/"+wet;
    if(key===last)return;last=key;
    sky.color.setHex(night?0x213964:wet?0xafbfc6:dusk?0xffa45e:0xffffff);
    leaves.color.setHex(night?0x40567e:wet?0x93aab5:dusk?0xffb477:0xffffff);
    facade.color.setHex(night?0x506088:wet?0xa4b4ba:0xffffff);frame.color.setHex(night?0x20283a:0x4a5355);oak.color.setHex(night?0x45506a:wet?0x9a978c:0xcbbda4);
  };
  update();let next=1;
  c.anim(t=>{if(t>=next){update();next=t+1;}});
}
})();
