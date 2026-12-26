/* 관악학생생활관의 라운지(여러 동이 같이 쓴다). 재료와 가구는 서울대뉴스 "제4회 On the Lounge" 와 "모여봐요 관악의 숲" 에 나온 생활관 라운지 사진을 눈으로 보고 맞췄다:
   회갈색 고벽돌 기둥과 짙은 창틀, 벽 하나를 덮은 은빛 가로 블라인드, 붉은 나무 바닥, 구멍 텍스 천장의 둥근 매입등과 검은 레일 조명, 큰 추상화, 검은 유리 탁자와 올리브색 나무 의자, 연두 의자와 둥근 식탁, 나무 틀 게시판.
   그림은 이 게임에서 새로 그린 것이다. 방 크기와 자리, 차 우리는 자리, 창밖 풍경, 방명록은 놀이로 지어냈다. 동마다 좌우와 의자 색이 다르다. 부품은 tools/blender/kit/in_food_lounge.py (in-food-dorm) */
(function(){
"use strict";
const pi=Math.PI,H=2.75;
const tr=s=>window.I18N?.lang==="en"?window.I18N.t(s):s;
function create(dong,label,kind){
  const {L}=window.PlayKit;
  let seed=13;
  for(const ch of String(dong||label||kind))seed=(Math.imul(31,seed)+ch.codePointAt(0))>>>0;
  const side=seed%2?1:-1;
  const names={
    brew:L("차 우리기","Brew tea"),sip:L("찻상","Tea table"),sky:L("창가 풍경","Window view"),
    book:L("방명록","Guestbook"),exit:L("나가기","Exit")
  };
  const walk=(id,yaw,pitch)=>({id,walk:id,n:names[id],yaw,pitch});
  return {dong,first:true,batch:true,icon:"🍵",n:label||L("{s}동","Building {s}",dong),
    kits:["in-food-dorm","indoor-store","indoor-fix","indoor-door","indoor-small","indoor-floor"],light:"commons-"+(side>0?"a":"b"),far:40,bake:{target:.80},
    sub:L("벽돌 기둥과 넓은 창이 있는 생활관 라운지에서 차를 우려 보세요","Brew tea in a residence lounge with brick piers and wide windows"),
    bounds:{x0:-6,x1:6,z0:-5,z1:5},h:H,
    spawn:{x:-.94*side,z:3.82,cam:-.185*side,pitch:.035},
    cams:[walk("brew",-side*pi/2,.12),walk("sip",0,.36),walk("sky",0,-.02),
      walk("book",side*pi/2,.02),walk("exit",pi,-.05)],
    build(c){return lounge(c,seed,side,names,L);}
  };
}

// The same buildings and ridgelines appear at all three hours. Only a change
// at the window repaints this single texture, never the animation loop.
function panorama(g,seed,phase){
  let state=seed;
  const random=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  const night=phase===2;
  const [top,base,cloud,hills,tower,light,tree]=[
    ["#72bbdc","#ffeed1","#fffbee",["#acc6bc","#829f95","#557e74"],"#eccdae","#587378",["#506d49","#78904e","#acb965"]],
    ["#57568b","#ffb678","#fbb694",["#c07d79","#8d6170","#554964"],"#82525c","#ffda93",["#46394d","#783f47","#ae5b45"]],
    ["#080f2f","#4d6194","#34457b",["#32456d","#25375b","#182746"],"#233350","#ffdd99",["#0a2033","#14324b","#204761"]]
  ][phase];
  const gradient=g.createLinearGradient(0,0,0,318);
  gradient.addColorStop(0,top);gradient.addColorStop(.87,base);
  g.fillStyle=gradient;g.fillRect(0,0,1600,512);
  function disc(x,y,r,color){
    g.beginPath();g.arc(x,y,r,0,pi*2);g.fillStyle=color;g.fill();
  }
  for(let j=0;j<300;j++){
    const x=random()*1600,y=random()*249,r=random();
    if(night)disc(x,y,.4+r,"#ffffeec7");
    else if(j<74){
      g.fillStyle=cloud+"40";g.beginPath();g.ellipse(x,y,120*r,2+r*6,0,0,pi*2);g.fill();
    }
  }
  const sx=phase===1?(seed%2?831:757):(seed%2?993:612),sy=[98,192,124][phase];
  const sun=g.createRadialGradient(sx,sy,24,sx,sy,205);
  sun.addColorStop(0,night?"#b5d5ff88":"#fff6c6eb");sun.addColorStop(1,"#ffddb000");
  disc(sx,sy,210,sun);disc(sx,sy,night?23:33,"#fffde9");
  for(let j=0;j<3;j++){
    const angle=seed%27+j*3;
    const slope=g.createLinearGradient(0,215+38*j,0,330+38*j);slope.addColorStop(0,hills[j]);slope.addColorStop(1,base+"b0");
    g.fillStyle=hills[j];g.beginPath();g.moveTo(0,512);
    for(let x=0;x<=1600;x+=2){
      const t=x*.008+angle;
      const y=246+38*j+26*Math.sin(t)+11*Math.sin(t*3)+5*Math.sin(t*9)+random()*7;
      g.lineTo(x,y);
    }
    g.lineTo(1600,512);g.fill();g.fillStyle=slope;g.globalAlpha=.34;g.fill();g.globalAlpha=1;// 산 아래쪽에 옅은 안개
  }
  for(let j=0;j<20;j++){
    const x=j*85-58,y=326+random()*60;
    g.fillStyle=tower;g.fillRect(x,y,83,206);
    g.fillStyle=hills[2];g.fillRect(x+71,y,12,206);g.fillRect(x+11,y-9,28,9);
    for(let i=0;i<36;i++){
      g.fillStyle=random()>.51?light:hills[1];
      g.fillRect(x+5+11*(i%6),y+7+15*Math.floor(i/6),7,9);
    }
  }
  for(let i=0;i<1100;i++){
    const x=random()*1600;
    disc(x,465+35*Math.sin(x*.02)+random()*78-Math.abs(x-800)*.12,5+random()*22,tree[i%3]);
  }
  for(let i=0;i<8;i++){
    g.fillStyle=night?"#ffdfae11":"#fffffb1a";
    g.beginPath();g.moveTo(i*211,0);g.lineTo(i*211+33,0);g.lineTo(i*211-172,512);g.lineTo(i*211-205,512);g.fill();
  }
}

function* lounge(c,seed,side,names,L){
  const {TH:T,scene,mat:M,tex,panel:P,solid,spot,low}=c;
  let state=seed;
  const random=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  // 가구 자리는 좌우 두 갈래마다 똑같다. 구운 빛(def.light: commons-a, commons-b)을 갈래마다 하나만 두고 여러 동이 나눠 쓰기 때문이다. 동마다 다른 것은 의자 색, 그림, 책, 창밖뿐이다
  let nook=side>0?71:29;
  const place=()=>((nook=Math.imul(nook,1664525)+1013904223)>>>0)/4294967296;
  const off={cast:false},b=-side,at=s=>-s*pi/2;// at(s): x=6*s 벽에 등을 대고 방 안을 보는 방향
  const B=(w,h,d,m,x,y,z,o)=>c.box(w,h,d,m,x,y,z,{...off,...o});
  const C=(r,q,h,m,x,y,z,o)=>c.cyl(r,q,h,m,x,y,z,{...off,...o});
  const basic=(color,map=null,extra)=>new T.MeshBasicMaterial({color,map,toneMapped:false,...extra});
  const put=(id,x,y,z,o)=>c.part(id,x,y,z,{age:.06,...o});
  const brick=c.surf("brick",{c:0x6e5d52,s:.78}),white=c.surf("paint",{c:0xefece4}),yellow=c.surf("paint",{c:0xe6c15f}),wood=c.surf("oak",{c:0x80503f,tint:1,r:.10}),deck=c.surf("oak",{c:0x6b3d2e,tint:1}),
    ceiling=c.surf("ceil-tile",{c:0xf1efe9}),stone=c.surf("granite",{c:0x9a9a98}),tile=c.surf("tile-white",{s:.7}),unit=c.surf("paint",{c:0xe7e5df}),dark=M(0x22252a,.55),pale=M(0xeceae4,.5);
  const [chairA,chairB,seatC]=[[0x8fc31f,0xf0c419,0x5f6a3c],[0x8fc31f,0x8fc31f,0x6b4a35],[0xf0c419,0x8fc31f,0x3d4a5c]][Math.floor(seed/2)%3];
  // 켜 둔 등: 둥근 매입등 스무 개
  const lamp=(x,z)=>{put("downlight",x,H,z,{c:0xffffff});c.lamp(x,H-.012,z,.26,.26,{c:0xfff5e8,i:3.4,down:1});};

  // 바닥, 천장
  const f=c.floor(P(12,10,wood,0,0,0,{rx:-pi/2}));f.name="floor";P(12,10,ceiling,0,H,0,{rx:pi/2});
  for(let i=-2;i<=2;i++)for(const z of [-3.6,-1.2,1.2,3.6])lamp(i*2.4,z);
  // 붉은 바닥에서 되비친 빛에 흰 천장이 물들지 않게, 천장 쪽으로만 옅은 흰빛을 더한다(사진의 천장은 희다)
  for(const x of [-4,0,4])for(const z of [-2.6,2.4])c.lamp(x,H-.5,z,1.1,1.1,{c:0xf2f6ff,i:.42,down:0});
  for(const a of [-1,1]){put("ac-cassette",a*3.6,H,0,{});put("speaker-ceil",a*3.6,H,2.4,{});}
  put("smoke",0,H,0,{});for(const x of [-3.6,0,3.6])for(const z of [-2.4,2.4])if(z<0||x)put("sprinkler",x,H,z+(x?.5:0),{});

  // ── 창 쪽 벽: 고벽돌 기둥 사이의 짙은 미닫이창 넷
  const sill=.92,top=2.42,cx=[-4.35,-1.45,1.45,4.35],ww=2.3;
  B(12,sill,.3,brick,0,sill/2,-5.15);B(12,H-top,.3,brick,0,(H+top)/2,-5.15);
  for(const [a,d] of [[-6,-5.5],[-3.2,-2.6],[-.3,.3],[2.6,3.2],[5.5,6]])B(d-a,top-sill,.3,brick,(a+d)/2,(top+sill)/2,-5.15);
  B(12,.03,.36,dark,0,sill+.015,-5.0);
  cx.forEach((x,i)=>{
    put("win-slide",x,sill+.03,-5.2,{size:[ww,top-sill-.03,1],c:0x2b2e31});c.window(x,(sill+top)/2,-5.0,ww-.1,top-sill-.1,{ry:0,sky:.5});
    if(i===0||i===3)put("blind-slat",x,top-.58,-4.96,{size:[ww-.04,.58,1],c:0xc3c7ca});
  });
  solid(-6,6,-5,-4.72);
  let phase=(seed+2)%3;
  const paint=g=>{g.setTransform(.64,0,0,.64,0,0);panorama(g,seed,phase);g.setTransform(1,0,0,1,0,0);};
  const vista=tex(1024,328,paint);
  P(15.6,5.0,basic(0xffffff,vista),0,1.98,-6.6);
  yield;

  // 움직이지 않는 그림은 한 장에: 큰 추상화, 게시판 종이 여덟, 차 이름표 셋, 문 옆 안내판
  const tea=[
    L("유자차","Citron tea"),L("오미자차","Omija tea"),L("녹차","Green tea")
  ];
  const sheet=tex(1024,512,g=>{
    g.save();g.beginPath();g.rect(0,0,512,350);g.clip();g.fillStyle="#c9a24a";g.fillRect(0,0,512,350);
    const pal=["#d8b23c","#b5432f","#2f5d8c","#3f7a56","#e8dfc4","#1f2a3a","#cf7a3a","#7fa8b8","#8a3a52","#f1cf5a"];
    for(let i=0;i<520;i++){// 위에서 아래로 흘러내린 물감 줄과 넓은 붓 자국
      const x=random()*512,y=random()*300-30,w=2+random()*random()*34,h=24+random()*150;g.globalAlpha=.35+random()*.5;g.fillStyle=pal[Math.floor(random()*pal.length)];g.save();g.translate(x,y);g.rotate((random()-.5)*(i%5?.22:1.4));g.fillRect(0,0,w,h);g.fillStyle="#ffffff30";g.fillRect(0,0,w*.2,h);g.restore();
    }
    for(let i=0;i<70;i++){g.globalAlpha=.8;g.strokeStyle=pal[i%3?5:4];g.lineWidth=1+random()*2.4;const x=random()*512;g.beginPath();g.moveTo(x,random()*160);g.bezierCurveTo(x+30*random()-15,120,x+40*random()-20,220,x+20*random()-10,200+random()*150);g.stroke();}
    g.restore();g.globalAlpha=1;
    for(let i=0;i<8;i++){// 글 대신 줄과 색면만 그린 알림 종이
      const x=4+i*126,y=358;g.fillStyle=["#fbfaf5","#f6e7a6","#fbfaf5","#d8e8ef","#fbfaf5","#f3d3cf","#fbfaf5","#dcead2"][i];g.fillRect(x,y,118,150);g.fillStyle=pal[(i*3+seed)%10];g.fillRect(x+10,y+10,98,i%2?44:16);
      g.fillStyle="#5a5a5a";for(let k=0;k<(i%2?6:9);k++)g.fillRect(x+12,y+(i%2?66:38)+k*11,60+random()*34,3);if(i%3===0){g.fillStyle="#8fb0c4";g.fillRect(x+64,y+100,44,40);}
    }
    g.textAlign="center";
    tea.forEach((n,i)=>{const x=524+i*164;g.fillStyle="#2a2521";g.fillRect(x,8,156,40);g.fillStyle="#ffe5ae";g.font="bold 26px sans-serif";g.fillText(tr(n),x+78,37,146);});
    g.fillStyle="#f3f1ea";g.fillRect(524,64,484,120);g.fillStyle="#2c4a3e";g.fillRect(524,64,14,120);g.font="800 62px system-ui,sans-serif";g.fillText((c.def.dong||"SNU")+"",640,146,190);g.fillStyle="#4a4d50";g.font="600 36px system-ui,sans-serif";g.fillText("LOUNGE",866,138,250);
  });
  const print=basic(0xffffff,sheet);
  function card(w,h,x0,y0,pw,ph,x,y,z,ry,to){
    const g=new T.PlaneGeometry(w,h),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,(x0+u.getX(i)*pw)/1024,1-(y0+ph-u.getY(i)*ph)/512);
    return c.add(new T.Mesh(g,print),x,y,z,{ry,cast:false,to});
  }
  yield;

  // ── 문 쪽 벽: 고벽돌, 검은 틀 유리문, 나무 틀 게시판 둘
  for(const a of [-1,1]){
    P(4.9,H,brick,a*3.55,H/2,5,{ry:pi});B(.05,2.32,.18,dark,a*1.1,1.16,4.98);put("leaf-glass",a*.53,.01,4.99,{yaw:pi,size:[1.04,2.26,1]});put("pull-bar",a*.09,.95,4.97,{yaw:pi,size:[1,.7,1]});
    put("board-felt",a*3.2,.98,4.985,{yaw:pi,size:[1.9,1.15,1],c:a===side?0x3f6f86:0xc9793f});
    for(let i=0;i<6;i++){const k=(i*3+(a>0?1:4))%8;card(.215,.273,4+k*126,358,118,150,a*3.2-.69+(i%3)*.62+(random()-.5)*.14+(i>2?.12:0),1.80-(i>2?.42:0)+(random()-.5)*.05,4.952,pi);}
  }
  P(2.2,H-2.3,brick,0,(H+2.3)/2,5,{ry:pi});B(2.25,.06,.18,dark,0,2.33,4.98);put("exit-sign",0,2.42,4.985,{yaw:pi});
  P(3.4,H,white,0,H/2,6.7,{ry:pi});P(3.4,1.7,wood,0,.001,5.85,{rx:-pi/2});for(const a of [-1,1])P(1.7,H,white,a*1.7,H/2,5.85,{ry:-a*pi/2});P(3.4,1.7,ceiling,0,H,5.85,{rx:pi/2});c.lamp(0,H-.02,5.8,.6,.3,{i:2});
  card(.72,.18,524,64,484,120,-side*1.72,1.62,4.988,pi);
  put("umb-stand",side*1.62,0,4.72,{yaw:pi,c:0x4a4d50});put("extinguisher",-side*1.44,0,4.82,{yaw:pi});put("switch",-side*1.32,1.2,4.985,{yaw:pi});
  put("sort-4",-side*5.1,0,4.76,{yaw:pi});solid(-side*4.36,-side*5.84,4.5,5);put("plant-fig",side*5.45,0,4.4,{yaw:place()*6,c:0xe9e7e1});solid(side*5.2,side*5.7,4.15,4.65);
  solid(-1.3,1.3,4.61,5);solid(side*1.4,side*1.84,4.55,5);

  // ── 안내 벽과 부엌 벽
  for(const s of [-1,1]){P(10,H,white,s*6,H/2,0,{ry:at(s)});for(const [x0,x1] of s===side?[[3.0,5]]:[[1.7,5],[-1.86,-1.7]])B(.012,.08,x1-x0,dark,s*5.994,.04,(x0+x1)/2);}
  for(const [a,d] of [[1.1,6],[-6,-1.1]])B(d-a,.08,.012,dark,(a+d)/2,.04,4.994);
  {// 부엌: 노란 벽, 은색 후드와 인덕션, 그 옆의 찻자리
    const s=side,x=s*5.68,ry=at(s);
    P(6.1,H-1.42,yellow,s*5.994,(H+1.42)/2,0,{ry});P(6.1,.54,tile,s*5.992,1.15,0,{ry});P(6.1,.9,yellow,s*5.994,.45,0,{ry});
    put("kitchenette",x,0,-1.6,{yaw:ry});
    B(.56,.76,3.18,unit,s*5.71,.48,1.31);B(.50,.10,3.14,dark,s*5.74,.05,1.31);B(.63,.036,3.2,stone,s*5.68,.878,1.31);
    for(let i=0;i<=5;i++){const z=-.28+i*.636;B(.004,.74,.006,dark,s*5.429,.48,z);if(i<5)B(.014,.012,.16,pale,s*5.424,.80,z+.318);}
    B(.24,.026,3.0,deck,s*5.87,1.56,1.31);for(const z of [0,1.31,2.62])B(.2,.10,.02,dark,s*5.88,1.50,z);
    for(let i=0;i<13;i++){const z=-.06+i*.225;if(i%4===3){const h=.13+random()*.05;C(.052,.052,h,pale,s*5.86,1.573+h/2,z);C(.054,.054,.018,deck,s*5.86,1.573+h,z);}else put("mug",s*5.85,1.573,z,{yaw:random()*6,c:[0xf0eee8,0x3f5f7f,0xc9803f,0x8fa35e][(i+seed)%4]});}
    put("water",s*5.76,0,3.42,{yaw:ry,c:0xf1f1ee});solid(s*5.5,s*6,3.2,3.64);
    solid(s*5.32,s*6,-2.94,2.94);
  }
  let flavor=-1,brewed=false;
  const infusions=[0xea982a,0xbd3f3d,0x83903d],liquid=M(0xd49736,.23);
  const display=tex(512,128,()=>{});
  function refresh(){
    const g=display.image.getContext("2d");
    g.fillStyle="#1f2a28";g.fillRect(0,0,512,128);
    g.fillStyle="#eed093";g.font="bold 28px serif";g.textAlign="center";
    g.fillText("G W A N A K    /    T E A",256,36);
    g.fillStyle="#fff6dd";g.font="bold 51px sans-serif";
    g.fillText(tr(brewed?tea[flavor]:names.brew),256,99,463);display.needsUpdate=true;
  }
  refresh();
  {// 주전자 셋과 이름표
    const s=side,ry=at(s),orb=new T.SphereGeometry(1,low?14:22,low?10:14),arc=new T.TorusGeometry(.085,.011,8,20,pi),brass=M(0xc99a50,.4,{metalness:.35});
    B(.04,.42,1.56,dark,s*5.97,2.10,1.31);P(1.5,.375,basic(0xffffff,display),s*5.946,2.10,1.31,{ry});
    [0xd68a38,0x983634,0x356557].forEach((color,i)=>{
      const g=M(color,.26),z=1.31+(i-1)*.86*s,x=s*5.66,y=.896;
      C(.125,.125,.012,dark,x,y+.006,z);const o=c.add(new T.Mesh(orb,g),x,y+.108,z,off);o.scale.set(.128,.100,.128);C(.062,.070,.016,g,x,y+.206,z);C(.016,.020,.022,brass,x,y+.225,z);
      C(.014,.026,.13,g,x,y+.125,z+s*.142,{rx:s*.86});c.add(new T.Mesh(arc,g),x,y+.112,z-s*.118,{ry:pi/2,rx:s*pi/2,cast:false});
      card(.40,.103,524+i*164,8,156,40,s*5.424,.70,z,ry);
      for(let k=0;k<2;k++)put("cup",x-s*.10,y,z+.22+k*.085,{c:0xf4f1ea});
    });
  }
  yield;

  // ── 반대쪽 벽: 뒤쪽은 은빛 블라인드로 덮은 옆 창, 벽돌 기둥, 책장 사이의 방명록, 큰 추상화
  const glow=basic(0xdfe6ea);
  {
    const s=b,ry=at(s),x=s*6;
    P(2.44,2.2,glow,s*5.985,1.42,-3.55,{ry});for(const [w,h,y,z] of [[2.5,.06,.33,-3.55],[2.5,.06,2.51,-3.55],[.06,2.2,1.42,-4.78],[.06,2.2,1.42,-2.32]])B(.07,h,w,dark,s*5.97,y,z);
    put("blind-slat",s*5.93,.36,-3.55,{yaw:ry,size:[2.42,2.16,1],c:0xc6cacc});c.window(s*5.9,1.44,-3.55,2.4,2.1,{ry,sky:.2});
    B(.14,H,.42,brick,s*5.93,H/2,-2.07);
    for(const z of [-1.22,1.22]){
      put("shelf-wood",s*5.85,0,z,{yaw:ry,size:[.9,1.9,1],c:0xb98d5f});
      for(let i=0;i<5;i++)if(i!==(z<0?4:3))put(["books-a","books-b","books-c"][(i*2+(z<0?0:1)+seed)%3],s*5.86,.08+i*.364+.004,z,{yaw:ry});
    }
    put("plant-snake",s*5.84,.08+4*.364,-1.22,{s:.36,yaw:1,c:0xe9e7e1});put("book-stack",s*5.84,.08+3*.364,1.35,{yaw:ry+.2});
    B(.46,.03,1.5,deck,s*5.75,.735,0);for(const z of [-.7,.7])B(.40,.72,.03,deck,s*5.77,.36,z);
    put("book-open",s*5.70,.752,.02,{yaw:ry});put("desk-lamp",s*5.80,.75,.52*s,{yaw:ry+.3,c:0xe6e6e2});c.lamp(s*5.70,1.08,.52*s,.14,.05,{c:0xffe2b8,i:1.6});put("mug",s*5.68,.752,-.48,{yaw:2,c:0xc9803f});
    B(.05,.96,1.5,dark,s*5.97,1.63,0);
    B(.05,1.58,2.28,dark,s*5.968,1.52,3.35);card(2.2,1.5,2,2,508,346,s*5.94,1.52,3.35,ry);
    solid(s*5.48,x,-1.75,1.75);solid(s*5.8,x,-2.3,-1.84);
  }
  // 낮은 나무 무대와 행사 스피커, 그 앞 천장의 레일 조명
  B(3.05,.15,2.3,deck,b*4.42,.075,-3.8);B(3.07,.03,.03,dark,b*4.42,.14,-2.64);solid(b*2.86,b*6,-5,-2.6);
  put("pa-lounge",b*5.42,.15,-4.3,{yaw:-b*.62});put("pa-lounge",b*3.35,.15,-4.42,{yaw:b*.30});for(const [x,a] of [[4.05,-.18],[4.85,.22]])put("lounge-wood",b*x,.15,-3.55,{yaw:a*b,c:seatC});
  put("track-spots",b*2.55,H,-2.35,{});for(let i=0;i<6;i++)c.lamp(b*2.55-1.95+.78*i,H-.26,-2.38,.09,.09,{c:0xffe6bf,i:2.6});

  // ── 가운데: 검은 유리 탁자를 끼고 마주 앉는 나무 의자 넷
  put("table-glass",0,0,-1,{yaw:pi/2,s:1.12});for(const a of [-1,1])for(const j of [-1,1])put("lounge-wood",a*1.22,0,-1+j*.44,{yaw:-a*pi/2+(place()-.5)*.10,c:seatC});
  solid(-.40,.40,-1.62,-.38);for(const a of [-1,1])solid(a*.84,a*1.62,-1.84,-.16);
  const ty=.493,cz=-.72;
  C(.075,.06,.010,pale,.02,ty+.005,cz);C(.050,.034,.062,pale,.02,ty+.041,cz);
  const drink=C(.0455,.0455,.002,liquid,.02,ty+.0725,cz,{seg:24});
  const smoke=c.group(.02,ty+.075,cz);
  smoke.userData.live=true;smoke.visible=drink.visible=false;
  const mist=basic(0xfff7db,null,{transparent:true,opacity:.19,depthWrite:false}),puff=new T.SphereGeometry(1,8,6);
  for(let i=0;i<6;i++)c.add(new T.Mesh(puff,mist),0,.1,0,{to:smoke,cast:false});
  c.anim(t=>{
    if(!brewed)return;
    smoke.children.forEach((s,i)=>{
      const k=(t*.535+i/6)%1;
      s.position.set(.03*Math.sin(k*8+i),k*.30,.03*Math.cos(i));s.scale.setScalar(.026*Math.sin(pi*k));
    });
  });
  C(.10,.09,.012,pale,-.02,ty+.006,-1.08);for(let j=0;j<3;j++)C(.031,.031,.012,M(0xc98a4a,.8),-.045+j*.035,ty+.020+j*.010,-1.08+(j%2)*.02);
  put("napkin",.10,ty,-1.36,{yaw:.4});put("cup",-.12,ty,-.66,{c:0xf4f1ea});

  // ── 둥근 식탁 둘과 연두, 노란 의자
  const round=(x,z,a,items)=>{
    put("table-round",x,0,z,{c:0x4a3a30,yaw:a});for(let i=0;i<4;i++){const r=a+i*pi/2+(place()-.5)*.16,q=.70+place()*.10;put("chair-round",x+q*Math.sin(r),0,z+q*Math.cos(r),{yaw:r+pi+(place()-.5)*.3,c:i===(seed%4)?chairB:chairA});}
    for(const [id,u,v,yaw,col] of items)put(id,x+u,.729,z+v,{yaw,c:col});solid(x-.95,x+.95,z-.95,z+.95);
  };
  round(b*3.05,2.35,.35,[["laptop",.08,-.12,2.6,0xb9bcbf],["mug",-.22,.10,1,0xf0eee8]]);
  round(side*3.55,-3.05,.1,[["book-stack",-.12,.05,.5,0xffffff],["cup",.18,-.10,0,0xf4f1ea],["mug",.10,.22,2,0x3f5f7f]]);
  put("backpack",b*3.95,0,3.10,{yaw:.7,c:[0x2e3440,0x6f7468,0x8a4a3f][seed%3]});

  // 창가 풍경에 맞춰 바닥에 비치는 빛의 색만 바꾼다
  const spill=basic(0xffffff,tex(256,64,(g,w,h)=>{g.fillStyle="#000";g.fillRect(0,0,w,h);for(const x of cx){const u=(x+6)/12*w,a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,"#000");a.addColorStop(.2,"#bbb");a.addColorStop(1,"#000");g.fillStyle=a;for(let k=0;k<5;k++){g.globalAlpha=.24;g.fillRect(u-23+k*2,0,46-k*4,h);}}g.globalAlpha=1;}),{transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  P(12,3.6,spill,0,.006,-2.9,{rx:-pi/2});
  function lighting(){
    scene.background.setHex([0xe9efe6,0xf2b98a,0x2b3a63][phase]);spill.color.setHex([0x17140e,0x2e1608,0x0a1222][phase]);glow.color.setHex([0xe6ecee,0xf0c49c,0x3c4a6a][phase]);
  }
  lighting();
  const sky=[L("맑은 아침","Clear morning"),L("노을 진 관악산","Sunset over Gwanak"),L("달이 뜬 밤","Moonlit night")];
  spot({id:"sky",n:L("풍경 바꾸기","Change the view"),x:0,z:-3.1,r:1.06,pick:[0,1.67,-4.95,11,1.5,.24],fn(){
    phase=(phase+1)%3;
    paint(vista.image.getContext("2d"));vista.needsUpdate=true;lighting();
    return tr(sky[phase]);
  }});
  spot({id:"brew",x:side*4.62,z:1.0,r:.9,n:names.brew,pick:[5.6*side,1.4,1.31,.8,1.75,3.2],fn(){
    flavor=(flavor+1)%3;brewed=drink.visible=smoke.visible=true;
    liquid.color.setHex(infusions[flavor]);refresh();
    return tr(L("찻상에 {s} 한 잔을 놓았어요. 다시 우리면 다른 차로 바뀌어요.","{s} is on the table. Brew again to choose a different tea.",tr(tea[flavor])));
  }});
  spot({id:"sip",x:0,z:.62,r:.92,n:L("차 마시기","Drink tea"),pick:[0,.5,-1,.86,.9,1.4],fn(){
    if(!brewed)return tr(L("주전자에서 마실 차를 먼저 우려 보세요.","Brew a pot of tea at the tea counter first."));
    brewed=drink.visible=smoke.visible=false;refresh();
    return tr([L("유자 껍질 한 조각이 찻잔에 남았어요.","A curl of citron peel rests in the cup."),
      L("오미자의 새콤한 끝맛에 잠이 깨요.","The tart finish of omija wakes you up."),
      L("녹차의 고소한 향이 오래 남아요.","A toasted green tea fragrance lingers.")][flavor]);
  }});

  const pages=[
    L("첫차가 오기 전에 둘이서 해 뜨는 걸 봤다.","We watched the sun rise before the first bus."),
    L("시험이 끝났다. 옥상 구름은 솜사탕 색.","Exams are over. Candyfloss clouds above the roof."),
    L("창가에 나란히 놓인 두 잔. 오늘부터 룸메이트.","Two cups by the window. Roommates from today.")
  ];
  let page=seed%3;
  function guest(g){
    g.fillStyle="#ffefcb";g.fillRect(0,0,720,448);
    g.fillStyle="#684632";g.font="bold 25px serif";g.fillText("DEAR  GWANAK",38,49);
    g.fillText("0"+(page+1)+"   /   03",570,49);
    g.save();g.translate(36,74);g.scale(.405,.52);panorama(g,seed,page);g.restore();
    g.fillStyle="#362622";g.font="bold 31px sans-serif";g.textAlign="center";
    g.fillText(tr(pages[page]),360,405,658);g.textAlign="start";
  }
  const postcard=tex(720,448,guest);
  P(1.42,.884,basic(0xffffff,postcard),b*5.94,1.63,0,{ry:at(b)});
  spot({id:"book",n:L("다음 장 읽기","Read the next page"),x:b*4.66,z:0,r:.93,pick:[b*5.7,1.4,0,.75,1.5,1.6],fn(){
    page=(page+1)%3;guest(postcard.image.getContext("2d"));postcard.needsUpdate=true;
    return tr(pages[page]);
  }});
  spot({id:"exit",n:names.exit,x:0,z:3.96,r:.49,pick:[0,1.2,4.9,2.25,2.4,.3],fn(){
    window.Rooms.close();return false;
  }});
  solid(2.78*side,3.29*side,2.34,2.86);
  c.host({key:"commons-"+c.def.dong,role:"student",top:side>0?"#3f6261":"#9d5546",
    x:3.03*side,z:2.6,dir:-side*1.35,tx:2.16*side,tz:2.58,
    name:L("사생과 대화","Talk to a resident"),lines:[
      L("차를 우린 다음 나무 의자 사이 찻상에서 한 모금 마셔 봐요.","Brew tea, then take a sip at the table between the wooden chairs."),
      L("창가에서 하루 중 가장 좋아하는 풍경을 골라 보세요.","Go to the window to choose your favorite time of day."),
      L("책장 사이에 걸린 엽서는 여기 살던 친구들이 남긴 거예요.","Former residents left the postcards between the bookshelves.")
    ]});
}
window.CommonsRoom={create};
})();
