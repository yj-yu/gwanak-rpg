/* 행정관(60동) 1층과 2026년 10월에 문을 연 SNU 커먼즈.
   평면 https://health.snu.ac.kr/일반공지/?mod=document&uid=5891 (첨부 1). 주출입구가 x=0 이고 커먼즈 출입구는 왼쪽으로 두 칸이다. 도면에 치수가 없어 한 칸을 7.2m 로 어림했다.
   라운지 https://en.snu.ac.kr/snunow/snu_media/news?md=v&bbsidx=177740 렉처홀 https://www.snunews.com/news/articleView.html?idxno=35688
   개관식 https://www.snu.ac.kr/snunow/snu_story?md=v&bbsidx=177683 의 사진을 눈으로 보고 점박이 회색 바닥, 회색 네모 기둥, 짙은 회색 창틀, 노출 콘크리트 보와 그 옆의 따뜻한 줄 조명,
   가운데의 낮은 흰 천장과 금속 그릴 띠, 접고 펴는 객석, 아크로폴리스 쪽 유리 앞의 큰 화면, 가구의 종류와 무늬를 맞췄다. 보 사이 2.4m, 기둥 0.9m, 낮은 천장 2.8m 는 사진의 원근으로 셈한 어림이고, 안내 로비의 재료와 가구 개수도 어림이다.
   번호표, 도장, 산책 안내, 슬라이드는 이번 방문에만 남는 놀이다. 부품 묶음은 tools/blender/kit/in_food_lounge.py */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-admin"])return;
const K=window.PlayKit,{L}=K;
const pi=Math.PI,TAU=pi*2,sides=[-1,1],bay=7.2;
const left=-39.87,right=10.77,back=-11.614,front=4.08,lobby=6.68;
const entrance=-2*bay,axis=-4*bay,split=-1.5*bay;
Rooms.register("gw-admin",{
  dong:"60",floor:1,first:true,batch:true,icon:"🏛️",far:190,sun:{dir:[.46,.60,-.65],i:1.4},
  kits:["in-food-lounge","in-food-hall","in-food","indoor-desk","indoor-fix","indoor-door"],
  n:L("행정관 1층","Administration 1F"),
  sub:L("오른쪽에서 번호표를 뽑거나 왼쪽 라운지로 걸어가세요.","Take a ticket on the right or walk left to the lounge."),
  bounds:{x0:left,x1:right,z0:back,z1:lobby},h:5.85,
  spawn:{x:-1.494,z:2.802,cam:-.336,pitch:-.095},
  commonsSpawn:{x:entrance,z:1.67,cam:1.236,pitch:.069},
  cams:[
    {id:"desk",n:L("안내 데스크","Reception"),walk:"counter",yaw:.33,pitch:.27},
    {id:"ticket",n:L("번호표 발권기","Ticket kiosk"),walk:"ticket",yaw:0,pitch:.276},
    {id:"seats",n:L("창가 좌석","Window seats"),walk:"sofa",yaw:2.38,pitch:.135},
    {id:"lecture",n:L("렉처홀","Lecture hall"),walk:"screen",yaw:0,pitch:-.054},
    {id:"forum",n:L("회의실","Meeting room"),walk:"meeting",yaw:.117,pitch:.014},
    {id:"entry",n:L("커먼즈 출입구","Commons doors"),walk:"lounge",yaw:pi,pitch:-.065},
    {id:"guide",n:L("캠퍼스 산책","Campus walks"),walk:"guide",yaw:0,pitch:.02},
    {id:"gate",n:L("행정관 나가기","Leave the hall"),walk:"exit",yaw:pi,pitch:-.049}
  ],
  build(c){
    const {TH:T,scene,box,cyl,panel,tex,solid,partition,spot,group}=c;
    const en=window.I18N?.lang==="en",text=(ko,other)=>en?other:ko;
    const h=K.hour(),night=h<6||h>=19,dusk=!night&&(h>=17||h<8),wet=K.rain();
    let seed=6060;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const basic=(color,map=null,extra)=>new T.MeshBasicMaterial({color,map,toneMapped:false,...extra});
    const put=(id,x,y,z,o)=>c.part(id,x,y,z,Object.assign({age:.05},o)),no={cast:false};
    const FRAME=0x3a3f45,DARK=0x25282c,SILVER=0xb9bcbd,WHITE=0xeeeeea;
    const draw=(g,s,x,y,size,col,max,font="system-ui,sans-serif",weight=600)=>{
      g.fillStyle=col;g.font=weight+" "+size+"px "+font;g.textAlign="center";g.fillText(s,x,y,max);
    };
    const ground=c.surf("granite",{c:0x9a9b99,n:.6}),conc=c.surf("conc",{c:0xaaa59d}),white=c.surf("paint",{c:0xeeede9}),pier=c.surf("plaster",{c:0x928f8a}),stone=c.surf("stone",{c:0xd3cfc7}),mesh=c.surf("ceil-metal",{c:0x9a9792,s:.5}),navy=c.surf("felt",{c:0x2a313d}),slat=c.surf("wood-slat",{c:0xb59a78}),dark=c.surf("paint",{c:0x2a2d31});
    const glow=basic(0xffe9cf);
    // 보 옆면을 타고 내리는 줄 조명의 빛: 위가 밝고 아래로 스러지는 얇은 덧판
    const wash=basic(0xffc98a,tex(4,64,(g,w,h)=>{const a=g.createLinearGradient(0,0,0,h);[[0,.95],[.12,.62],[.35,.34],[.7,.13],[1,.03]].forEach(([t,v])=>a.addColorStop(t,`rgb(${v*255|0},${v*255|0},${v*255|0})`));g.fillStyle=a;g.fillRect(0,0,w,h);}),{transparent:true,opacity:.62,blending:T.AdditiveBlending,depthWrite:false});
    const pane=basic(0xc6e3ef,null,{transparent:true,opacity:.07,side:T.DoubleSide,depthWrite:false});
    const rear=-3.585,roof=5.85,W=right-left,D=lobby-back,HI=3.8,LO=2.8,edge=-2.5*bay,limit=-37.198,inner=-.70,hall=-4.10,step=bay/3;

    // 움직이지 않는 글자는 모두 한 장에: [왼쪽, 위, 폭, 높이]
    const R={},cards=[],plate=(id,x,y,w,h,bg,fg,ko,sub,px=46)=>{R[id]=[x,y,w,h];cards.push([id,bg,fg,ko,sub,px]);};
    plate("exit",0,0,384,96,"#25282c","#f4f2ec",L("주출입구 1","Entrance 1"),"ADMINISTRATION");
    plate("lounge",384,0,384,96,"#25282c","#f4f2ec",L("주출입구 2","Entrance 2"),"SNU COMMONS");
    plate("meet",768,0,256,96,"#25282c","#f4f2ec",L("공유 회의실","Meeting room"),"MEETING ROOM",38);
    plate("way",0,96,512,96,"#f1f0ec","#25282c",L("←  라운지와 렉처홀","←  Lounge and hall"),"SNU COMMONS");
    plate("hallway",512,96,256,96,"#25282c","#f4f2ec",L("렉처홀","Lecture hall"),"LECTURE HALL",40);
    plate("lobby",768,96,256,96,"#25282c","#f4f2ec",L("안내 데스크","Reception"),"LOBBY",40);
    plate("lounge2",0,192,256,96,"#25282c","#f4f2ec",L("라운지","Lounge"),"SNU COMMONS",40);
    plate("visit",256,192,384,96,"#25282c","#f3d9a4",L("방문 안내","Visitors"),"INFORMATION",44);
    Object.assign(R,{title:[0,288,768,160],kiosk:[768,192,256,128],dial:[768,320,192,192],stub:[640,192,120,90],badge:[640,448,128,78],hours:[0,448,320,64],quiet:[320,448,320,64]});
    const sheet=tex(1024,528,g=>{
      for(const [id,bg,fg,ko,sub,px] of cards){const [x,y,w,h]=R[id];g.fillStyle=bg;g.fillRect(x,y,w,h);draw(g,en?I18N.t(ko):ko,x+w/2,y+52,px,fg,w-24,undefined,700);draw(g,sub,x+w/2,y+82,19,fg==="#25282c"?"#6b7075":"#aab4b8",w-24);}
      let [x,y,w,hh]=R.title;g.fillStyle="#f1f0ec";g.fillRect(x,y,w,hh);draw(g,text(L("서울대학교 행정관","Administration Hall"),"Administration Hall"),x+w/2,y+82,66,"#25282c",w-40,undefined,800);draw(g,"SEOUL NATIONAL UNIVERSITY   60   1F",x+w/2,y+128,26,"#6b7075",w-60);
      [x,y,w,hh]=R.kiosk;g.fillStyle="#143650";g.fillRect(x,y,w,hh);g.fillStyle="#75d6c5";g.fillRect(x+12,y+12,w-24,76);draw(g,text(L("번호표 뽑기","Get ticket"),"Get ticket"),x+w/2,y+62,34,"#102e38",w-44,undefined,800);draw(g,"SNU 60",x+w/2,y+114,16,"#ffe1a2",w-40);
      [x,y,w,hh]=R.dial;g.fillStyle="#f8f7f2";g.fillRect(x,y,w,hh);
      for(let k=0;k<60;k++){g.save();g.translate(x+96,y+96);g.rotate(k*TAU/60);g.fillStyle=k%5?"#a8a8a2":"#25282c";const a=k%5?.7:2.4;g.fillRect(-a,-89,a*2,k%5?5:15);g.restore();}
      [x,y,w,hh]=R.stub;g.fillStyle="#fffdf2";g.fillRect(x,y,w,hh);draw(g,"A060",x+w/2,y+50,38,"#112731",w-10,"monospace",700);for(let i=8;i<w-10;i+=4){g.fillStyle="#112731";g.fillRect(x+i,y+64,1+rand()*2,16);}
      [x,y,w,hh]=R.badge;g.fillStyle="#fff8e6";g.fillRect(x,y,w,hh);g.strokeStyle="#a73122";g.lineWidth=3;g.beginPath();g.arc(x+86,y+39,32,0,TAU);g.stroke();draw(g,"SNU",x+86,y+47,24,"#a73122",56,"serif",700);draw(g,"60",x+27,y+49,28,"#102839",46);
      [x,y,w,hh]=R.hours;g.fillStyle="#f1f0ec";g.fillRect(x,y,w,hh);draw(g,text(L("평일 08:30부터 18:00까지","Weekdays 08:30 to 18:00"),"Weekdays 08:30 to 18:00"),x+w/2,y+41,25,"#25282c",w-20);
      [x,y,w,hh]=R.quiet;g.fillStyle="#f1f0ec";g.fillRect(x,y,w,hh);draw(g,text(L("누구나 앉아서 쉬어 가세요","Please have a seat"),"Please have a seat"),x+w/2,y+41,25,"#25282c",w-20);
    });
    const print=basic(0xffffff,sheet);
    function card(w,h,id,x,y,z,o){
      const r=R[id],geo=new T.PlaneGeometry(w,h),u=geo.attributes.uv;
      for(let i=0;i<4;i++)u.setXY(i,(r[0]+u.getX(i)*r[2])/1024,1-(r[1]+r[3]-u.getY(i)*r[3])/528);
      return c.add(new T.Mesh(geo,print),x,y,z,{...no,...o});
    }
    const sign=(id,x,y,z,ry,w)=>{const r=R[id],hh=w*r[3]/r[2];put("bar-metal",x-.012*Math.sin(ry),y-hh/2-.012,z-.012*Math.cos(ry),{yaw:ry,size:[w+.03,hh+.024,.02],c:FRAME});card(w,hh,id,x+.004*Math.sin(ry),y,z+.004*Math.cos(ry),{ry});};

    // 바닥
    const f=c.floor(panel(W,D,ground,left+W/2,0,back+D/2,{rx:-pi/2}));f.name="floor";
    // 벽: 두께가 있는 판. partition 은 카메라도 막는다
    const wall=(a,b,z,m=white,t=roof,y=0)=>{box(b-a,t-y,.18,m,(a+b)/2,(t+y)/2,z,no);partition(a,b,z-.09,z+.09);};
    const divider=(x,a,b,m=white,t=roof)=>{box(.18,t,b-a,m,x,t/2,(a+b)/2,no);partition(x-.092,x+.092,a,b);};
    const lampAt=(x,y,z,s=1)=>{put("downlight",x,y,z,{s,c:0xfff3df});c.lamp(x,y-.012,z,.13*s,.13*s,{c:0xffeed6,i:2.2,down:1});};

    // ── 안내 로비: 두 층 높이
    solid(split,right,back,rear-.02);wall(split,right,rear,stone);divider(right-.082,rear,front);
    panel(right-split,front-rear,white,(split+right)/2,roof,(front+rear)/2,{rx:pi/2});
    for(let i=0;i<6;i++)for(const z of [-1.7,.35,2.4]){const x=split+1.9+i*3.55;put("light-line",x,roof+.004,z,{size:[2.2,1,1],c:0xffffff});c.lamp(x,roof-.075,z,2.18,.05,{c:0xfff6e8,i:1.6,down:1});}
    for(const x of [6.354,9.191]){
      put("elev-frame",x,0,-3.49,{size:[1.1,2.2,1]});for(const s of sides)put("elev-leaf",x+s*.275,.01,-3.54,{size:[.548,2.19,1]});put("elev-panel",x-.92,1.1,-3.49,{});
      partition(x-1.237,x+1.237,rear,-3.254);
    }
    put("exit-sign",7.77,2.5,-3.49,{});

    // ── 기둥: 매끈한 회색 네모 기둥 두 줄
    function pillar(x,z,t){box(.90,t,.90,pier,x,t/2,z,no);partition(x-.46,x+.46,z-.46,z+.46);}
    for(const x of [-4.5*bay,-3.5*bay,edge,split]){pillar(x,-1.217,x===split?roof:LO+.02);pillar(x,rear,LO+.02);}

    // ── 창: 바닥까지 오는 큰 유리. 짙은 회색 틀, 굵은 기둥과 가는 문틀이 번갈아 선다
    function glazing(at,z,ry,tops,thick,y1){// at: 세로 기둥 자리, tops: 가로대 높이, y1: 유리 위 끝
      const a=at[0],b=at[at.length-1],n=ry?-1:1;
      at.forEach((x,i)=>put("bar-metal",x,0,z,{size:[thick,y1,.17],c:FRAME}));
      for(const [y,t] of tops)put("bar-metal",(a+b)/2,y,z,{size:[b-a,t,.15],c:FRAME});
      panel(b-a,y1-.1,pane,(a+b)/2,y1/2,z-n*.03,{ry});
      for(let i=0;i+1<at.length;i++)c.window((at[i]+at[i+1])/2,y1/2+.02,z,at[i+1]-at[i]-thick,y1-.22,{ry,sky:1});
      partition(a,b,z-.09,z+.09);
    }
    const slider=(a,b,z,n)=>{// 미닫이 유리문 한 짝의 틀과 손잡이
      const w=b-a-.13,x=(a+b)/2;for(const s of sides)put("bar-metal",x+s*(w/2-.03),.05,z,{size:[.07,LO-.17,.05],c:FRAME});for(const y of [.05,LO-.20])put("bar-metal",x,y,z,{size:[w,.08,.05],c:FRAME});
      put("bar-metal",a+.17,.95,z+n*.05,{size:[.022,.30,.03],c:0x1c1d1f});};
    const grid=(a,b,w)=>{const n=Math.max(1,Math.round((b-a)/w));return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);};
    for(const [xa,xb] of [[limit,-16.167],[-12.643,split]]){
      const at=[xa];for(let x=split-Math.floor((split-xa)/step)*step;x<xb-.7;x+=step)if(x>xa+.7)at.push(x);at.push(xb);
      glazing(at,front,pi,[[0,.05],[LO-.13,.13]],.15,LO);at.forEach((x,i)=>{if(i%2&&i+1<at.length)slider(x,at[i+1],front-.05,-1);});
      box(xb-xa,roof-LO,.24,conc,(xa+xb)/2,(roof+LO)/2,front+.03,no);
    }
    // 안내 로비 쪽은 두 층 높이의 유리벽
    for(const [xa,xb] of [[split,-3.382],[3.499,right]])glazing(grid(xa,xb,1.22),front,pi,[[0,.06],[1.40,.06],[2.80,.10],[4.25,.06],[5.68,.12]],.08,5.8);
    function vestibule(x,w,z,id,title){
      const d=z-front,mid=front+d/2,n=w>4?2:1;
      box(w,roof-2.9,.24,id==="exit"?dark:conc,x,(roof+2.9)/2,front+.03,no);
      panel(w,d,white,x,2.72,mid,{rx:pi/2});box(w+.1,.16,d+.2,dark,x,2.81,mid,no);lampAt(x-w*.22,2.72,mid);lampAt(x+w*.22,2.72,mid);
      for(const a of sides){
        const X=x+w*a/2;for(const Z of [front,z])put("bar-metal",X,0,Z,{size:[.08,2.74,.10],c:FRAME});
        partition(X-.055,X+.055,front,z+.056);put("glass-pane",X,.04,mid,{yaw:pi/2,size:[d-.1,2.62,1]});for(const y of [0,2.66])put("bar-metal",X,y,mid,{size:[.09,.06,d],c:FRAME});
        for(let i=0;i<n;i++){const u=x+a*(.47+i*.95);put("leaf-glass",u,.02,z,{yaw:pi,size:[.93,2.35,1]});put("pull-bar",x+a*(i?1.03:.10),1.0,z-.012,{yaw:pi,size:[1,.7,1]});}
        put("glass-pane",x+a*(n*.95+(w/2-n*.95)/2),.04,z,{yaw:pi,size:[w/2-n*.95-.06,2.62,1]});put("bar-metal",x+a*n*.95,0,z,{size:[.05,2.74,.08],c:FRAME});
      }
      for(const [y,t] of [[0,.04],[2.40,.06],[2.68,.06]])put("bar-metal",x,y,z,{size:[w,t,.09],c:FRAME});
      box(w-.09,.012,d-.12,c.surf("carpet",{c:0x4a4d50}),x,.007,mid,no);panel(w-.1,.24,pane,x,2.57,z,{ry:pi});
      sign(id,x,2.92+.2,front-.11,pi,1.5);
      partition(x-w/2,x+w/2,z-.063,lobby+.021);c.window(x,1.4,z,w-.3,2.5,{ry:pi,sky:1});
      spot({id,x,z:z-2.169,r:id==="exit"?1.72:1.201,pick:[x,1.386,z-.094,w-.17,2.73,.17],
        n:L("행정관 나가기","Leave the hall"),fn(){Rooms.close(false,id);return false;}});
    }
    vestibule(0,6.88,6.55,"exit");vestibule(entrance,3.54,6.101,"lounge");

    outside(c,{night,dusk,wet,rand,basic,pi,bay,limit});

    // ── 안내 벽: 나무 살 벽과 이름, 시계
    box(7.6,5.83,.16,slat,0,2.915,-3.30,no);put("bar-metal",0,0,-3.2,{size:[7.6,.08,.03],c:DARK});
    box(4.9,1.06,.05,basic(0xf1f0ec),0,2.62,-3.178,no);card(4.8,1.0,"title",0,2.62,-3.148);box(4.9,.02,.03,glow,0,3.165,-3.17,no);c.lamp(0,3.15,-3.15,4.8,.05,{c:0xffe2b8,i:2,down:0});
    const cy=4.472;put("bar-metal",0,cy-.56,-3.21,{size:[1.12,1.12,.04],c:WHITE});card(1.06,1.06,"dial",0,cy,-3.182);
    const hands=[.24,.40].map((len,i)=>{const pivot=group(0,cy,-3.168+i*.012);pivot.userData.live=true;box(i?.022:.034,len,.008,basic(0x25282c),0,len*.41,0,{to:pivot,cast:false});return pivot;});
    let last=-1;
    function syncClock(){
      const minute=Math.floor(K.hour()*60);if(minute===last)return;last=minute;
      hands[0].rotation.z=-TAU*minute/720;hands[1].rotation.z=-TAU*minute/60;
    }
    syncClock();c.anim(syncClock);
    partition(-3.86,3.86,rear,-3.098);

    // ── 둥근 안내대: 가운데 안내하는 사람이 선다
    const dz=-2.2;
    function arc(r,inside,height,y,m){
      const a=-.18*pi,b=1.18*pi,shape=new T.Shape();shape.absarc(0,0,r,a,b,false);
      shape.absarc(0,0,inside,b,a,true);shape.closePath();
      c.add(new T.Mesh(new T.ExtrudeGeometry(shape,{depth:height,curveSegments:42,bevelEnabled:false}),m),0,y+height,dz,{rx:pi/2,cast:false});
    }
    arc(1.86,1.43,.10,.0,dark);arc(1.92,1.435,.80,.10,c.surf("oak",{c:0xf2e6d6}));arc(1.95,1.38,.012,.905,glow);arc(2.02,1.30,.055,.92,c.surf("terrazzo",{c:0xe9e7e2,s:.55}));
    for(let i=0;i<69;i++){const a=pi*(-.18+i*1.36/68);put("bar-wood",1.93*Math.cos(a),.12,dz+1.93*Math.sin(a),{yaw:pi/2-a,size:[.045,.76,.028],c:0xc49a6a});}
    for(let i=0;i<9;i++){const a=pi*(-.12+i*1.24/8);c.lamp(1.98*Math.cos(a),.905,dz+1.98*Math.sin(a),.5,.03,{ry:pi/2-a,c:0xffe2b8,i:.8,down:1});}
    for(let i=-4;i<=4;i++){
      const x=i*.448,d=Math.sqrt(2.066**2-Math.max(0,Math.abs(x)-.224)**2);
      solid(x-.226,x+.226,dz-Math.min(1.18,d),dz+d);
    }
    card(1.0,.25,"visit",0,.55,-.236);
    // 가운데 큰 고리등
    for(const [r,y] of [[1.42,4.25],[1.05,3.98]]){
      const ring=new T.Mesh(new T.TorusGeometry(r,.026,8,64),glow);c.add(ring,0,y,-1.5,{rx:pi/2,cast:false});
      for(let i=0;i<8;i++){const a=i*TAU/8;c.lamp(r*Math.cos(a),y-.03,-1.5+r*Math.sin(a),.05,r*.75,{ry:-a,c:0xffecd0,i:1.6,down:1});}
      for(let i=0;i<4;i++){const a=pi/4+i*pi/2;put("bar-metal",r*Math.cos(a),y,-1.5+r*Math.sin(a),{size:[.005,roof-y,.005],c:DARK});}
    }

    // 번호 화면과 발권기: 이번 방문에만 남는다
    let state=0;
    function display(g,w,h){
      g.fillStyle="#071c2b";g.fillRect(0,0,w,h);
      const label=state===2?L("안내 완료","VISIT COMPLETE"):L("호출 번호","NOW SERVING");
      draw(g,text(label,state===2?"VISIT COMPLETE":"NOW SERVING"),w/2,h*.256,41,"#cae5f4",w-32);
      draw(g,state===2?"SNU":state?"A060":"A059",w/2,h*.824,126,state===2?"#a0e4cf":"#ffca68",w-40,"monospace",700);
    }
    const num=tex(512,236,display),monitor=basic(0xffffff,num),deskX=-.87;
    put("bar-metal",deskX,.975,-.875,{size:[.28,.014,.20],c:DARK});put("bar-metal",deskX,.98,-.88,{size:[.05,.28,.04],c:DARK});put("bar-metal",deskX,1.225,-.87,{size:[.84,.42,.035],c:DARK});panel(.804,.37,monitor,deskX,1.436,-.85);
    for(let j=0;j<4;j++)put("bar-white",.804,.976+j*.014,-.694,{yaw:.24+j*.056,size:[.27,.012,.204],c:j%2?0x2f4f6f:0xfffaf0});
    c.host({key:"admin-reception",role:"admin",top:"#364664",x:-.043,z:-1.566,dir:.03,tx:-1.143,tz:.271,
      name:L("안내 직원과 대화","Talk to the receptionist"),
      lines:[L("오른쪽 발권기에서 번호표를 뽑고 데스크 가운데로 오세요.","Take a ticket on the right and come to the middle of the desk."),
        L("총장잔디에서 쉬다가 중앙도서관 쪽으로 올라가면 아크로폴리스 광장이 나와요.","After a rest on the lawn, walk toward the Central Library to find Acropolis Square.")]});
    const dx=2.98;
    put("bar-metal",dx,0,.48,{size:[.50,.05,.40],c:DARK});put("bar-white",dx,.05,.48,{size:[.42,1.05,.30],c:0xe6e8e8});put("bar-white",dx,1.10,.48,{size:[.54,.50,.18],c:0xe6e8e8});put("bar-metal",dx,1.60,.48,{size:[.46,.15,.12],c:DARK});
    panel(.40,.115,monitor,dx,1.675,.543);card(.452,.226,"kiosk",dx,1.40,.573);put("bar-metal",dx,1.17,.575,{size:[.30,.03,.02],c:DARK});
    const ticket=group(dx,1.165,.59);ticket.userData.live=true;ticket.visible=false;
    card(.155,.11,"stub",0,-.043,.034,{to:ticket,rx:-.59});solid(2.673,3.293,.212,.748);
    let handed=0;
    c.anim((t,dt)=>{if(ticket.visible&&handed<1){handed=Math.min(1,handed+dt*2.41);ticket.scale.y=Math.max(.02,handed);}});
    spot({id:"ticket",x:dx,z:1.568,r:.883,pick:[dx,1.012,.49,.716,1.96,.65],n:L("방문 번호표 뽑기","Take a visitor ticket"),fn(){
      if(state===2)return L("이미 방문 도장을 받았어요.","You already received a visitor stamp.");
      if(state===1)return L("A060번, 가운데 안내 데스크로 와 주세요.","A060, please come to the centre desk.");
      state=1;ticket.visible=true;display(num.image.getContext("2d"),512,236);num.needsUpdate=true;
      return L("A060번이 나왔어요. 원형 데스크에서 방문 도장을 받아 보세요.","Your number is A060. Get your visitor stamp at the round desk.");
    }});
    const pass=group(.637,.982,-.473,.132);pass.visible=false;pass.userData.live=true;card(.205,.127,"badge",0,.004,0,{to:pass,rx:-pi/2});
    spot({id:"counter",x:.187,z:.568,r:.843,pick:[.314,.555,-.317,1.219,1.187,.639],n:L("방문 도장 받기","Get a visitor stamp"),fn(){
      if(state===0)return L("오른쪽 발권기에서 먼저 번호표를 뽑아 주세요.","Please get a ticket from the kiosk on the right.");
      if(state===2)return L("60동 방문 도장이 찍힌 카드예요.","Your card bears the Building 60 stamp.");
      state=2;ticket.visible=false;pass.visible=true;display(num.image.getContext("2d"),512,236);num.needsUpdate=true;
      return L("방문 카드에 도장을 찍었어요. 오른쪽 안내판에서 다음 산책길을 골라 보세요.","Your card is stamped. Check the board on the right for a campus walk.");
    }});

    // 산책 안내판
    const places=[
      [L("총장잔디","Lawn"),"Lawn",L("행정관 앞 잔디밭에서 잠깐 쉬어 가세요.","Take a breather on the lawn in front of the building.")],
      [L("아크로폴리스","Acropolis"),"Acropolis",L("중앙도서관과 학생회관 사이의 계단 광장을 찾아보세요.","Look for the stepped plaza between the Central Library and the Student Center.")],
      [L("자하연","Jahayeon"),"Jahayeon",L("연못에 비친 나무를 보려면 자하연으로 걸어가세요.","Walk to Jahayeon to see trees reflected in the pond.")]
    ];
    let selected=0;
    function routes(g,w,h){
      g.fillStyle="#25282c";g.fillRect(0,0,w,h);
      draw(g,text(L("캠퍼스 산책","Campus walks"),"Campus walks"),w/2,112,57,"#f4f2ec",455,undefined,800);
      g.fillStyle="#c49a6a";g.fillRect(38,157,w-76,3);
      for(let i=0;i<3;i++){
        const y=232+i*149;
        g.fillStyle=i===selected?"#f0ce8b":"#3a3f45";g.fillRect(32,y-29,w-64,118);
        const color=i===selected?"#25282c":"#f4f2ec";
        draw(g,"0"+(i+1),94,y+48,46,color,88);
        draw(g,text(places[i][0],places[i][1]),309,y+44,39,color,291);
      }
      draw(g,"SNU GWANAK",w/2,697,24,"#c49a6a",441);
    }
    const routeTex=tex(512,768,routes);
    put("bar-metal",5.42,0,-1.976,{size:[1.5,.04,.6],c:DARK});put("bar-metal",5.42,.04,-1.976,{size:[1.42,2.56,.08],c:DARK});panel(1.295,1.9,basic(0xffffff,routeTex),5.42,1.53,-1.932);
    solid(4.55,6.29,-2.308,-1.649);
    spot({id:"guide",x:5.42,z:-.344,r:1.04,pick:[5.42,1.354,-1.966,1.486,2.724,.282],n:L("다음 산책길 보기","Browse campus walks"),fn(){
      selected=(selected+1)%places.length;routes(routeTex.image.getContext("2d"),512,768);routeTex.needsUpdate=true;
      return places[selected][2];
    }});

    // ── 커먼즈의 천장: 창가와 렉처홀은 높고 콘크리트 보가 2.4m 마다 지나며, 보 윗모서리에 따뜻한 줄 조명, 보 사이는 회색 금속 망. 가운데 통로는 낮은 흰 천장
    const span=split-left,mx=(left+split)/2,deep=.98;
    panel(span,inner-hall,white,mx,LO,(inner+hall)/2,{rx:pi/2});
    for(const [z0,z1,s] of [[inner,front,1],[back,hall,-1]]){
      const len=z1-z0-deep,mz=(z0+z1-s*deep)/2,wall0=s>0?z1-deep/2:z0+deep/2;
      panel(span,z1-z0,white,mx,HI+.02,(z0+z1)/2,{rx:pi/2});
      for(let k=0;;k++){
        const x=split-k*step;if(x<left+.2)break;
        if(k){box(.36,.46,len,conc,x,HI-.21,mz,no);box(.024,.03,len-.04,glow,x+.195,HI-.075,mz,no);panel(len-.04,.42,wash,x+.183,HI-.24,mz,{ry:pi/2});c.lamp(x+.30,HI-.48,mz,.10,len-.2,{c:0xffe9cc,i:1.0,down:1});}
        const xa=Math.max(left,x-step+.27),xb=x-(k?.18:.1);if(xb-xa>.3)panel(xb-xa,len,mesh,(xa+xb)/2,HI-.06,mz,{rx:pi/2});
      }
      // 창 위로 내려온 흰 턱과 그 밑의 가는 홈, 낮은 천장과 만나는 공조 띠
      box(span,HI-LO,deep,white,mx,(HI+LO)/2,wall0,no);for(const u of [-.12,.06])box(span-.4,.006,.022,dark,mx,LO-.002,wall0+s*u,no);
      const z=s>0?inner:hall;box(span,HI-LO,.10,white,mx,(HI+LO)/2,z-s*.05,no);
      for(let k=0;k*step<span-.3;k++){const xb=split-k*step,xa=Math.max(left,xb-step);put("grille-band",(xa+xb)/2,LO+.14,z+.001*s,{yaw:s>0?0:pi,size:[xb-xa-.01,1,1],c:0xc4c5c4});}
    }
    box(.18,roof-HI+.02,front-rear,white,split,(roof+HI)/2,(front+rear)/2,no);
    box(.18,HI-LO,front-inner,white,split,(HI+LO)/2,(front+inner)/2,no);box(.18,HI-LO+.02,inner-rear+.1,white,split,(HI+LO)/2,(inner+rear)/2,no);
    for(let k=0;;k++){const x=split-1.2-k*step;if(x<limit+.4)break;for(const z of [-2.0,-3.05])lampAt(x,LO,z);}

    // ── 공유 회의실(유리 칸막이 안)
    const meeting=-14.4;
    solid(edge,split,back,rear);divider(edge,back,-4.202,white,HI);wall(edge,split,-9.121,white,HI);divider(split,-9.186,-3.811,white,HI);
    panel(bay-.2,5,white,meeting,LO-.02,-6.6,{rx:pi/2});for(const z of [-5.4,-7.7])for(const x of [-1.5,1.5]){put("light-line",meeting+x,LO-.016,z,{size:[2.2,1,1],c:0xffffff});c.lamp(meeting+x,LO-.09,z,2.18,.05,{c:0xfff6e8,i:1.4,down:1});}
    for(let j=0;j<=5;j++)put("bar-metal",meeting-3.2+j*1.28,0,-3.94,{size:[.05,LO,.08],c:FRAME});for(const y of [0,2.2,LO-.05])put("bar-metal",meeting,y,-3.94,{size:[6.45,.05,.08],c:FRAME});for(let j=0;j<5;j++)put("glass-pane",meeting-2.56+j*1.28,.05,-3.94,{size:[1.22,LO-.1,1]});
    box(6.4,.30,.008,basic(0xffffff,null,{transparent:true,opacity:.45,depthWrite:false}),meeting,1.25,-3.925,no);
    put("tv",meeting,1.05,-9.02,{size:[1.9,1.08,1]});panel(7,LO,navy,meeting,LO/2,-9.028);
    for(const x of [-1.05,1.05])put("bar-white",meeting+x,.70,-6.547,{size:[2.09,.03,1.3],c:0xf0f0ed});for(const x of [-1.6,0,1.6])put("bar-metal",meeting+x,0,-6.547,{size:[.06,.70,.9],c:FRAME});
    for(const a of sides){for(let i=-2;i<=2;i++)put("chair-oval",meeting+i*.80,0,-6.547+a*1.0,{yaw:a===1?pi:0,c:0xe3dccb});put("chair-oval",meeting+a*2.5,0,-6.547,{yaw:-a*pi/2,c:0xe3dccb});}
    sign("meet",meeting,2.60,-3.88,0,1.2);
    spot({id:"meeting",x:meeting+.486,z:-.495,r:1.062,pick:[meeting,1.512,-3.788,5.925,2.81,.302],
      n:L("회의실 안내","Meeting room"),fn(){
        return L("소규모 회의와 토론을 위한 12인실이에요.","A room for discussions and meetings of up to 12 people.");
      }});

    // ── 커먼즈의 끝: 라운지는 유리문으로 바깥이 보이고 안쪽은 검은 벽
    divider(left+.081,back,front,white,HI);wall(left,limit,-4.106,white,HI);solid(left,limit,-4.11,front);divider(limit,-4.111,inner,dark,HI);
    partition(limit-.092,limit+.092,inner,front);
    for(const [z,w] of [[inner,.10],[.55,.10],[2.55,.10],[front-.05,.12]])put("bar-metal",limit,0,z,{yaw:pi/2,size:[w,HI,.16],c:FRAME});
    for(const [y,t] of [[0,.04],[2.42,.16],[HI-.12,.12]])put("bar-metal",limit,y,(inner+front)/2,{yaw:pi/2,size:[front-inner,t,.15],c:FRAME});
    for(const s of sides)put("leaf-glass",limit+.02,.02,1.55+s*.49,{yaw:pi/2,size:[.96,2.38,1]});for(const s of sides)put("pull-bar",limit+.05,1,1.55+s*.09,{yaw:pi/2,size:[1,.7,1]});
    panel(front-inner,HI-.1,pane,limit+.03,HI/2,(front+inner)/2,{ry:pi/2});c.window(limit,HI/2,(front+inner)/2,front-inner-.3,HI-.3,{ry:pi/2,sky:1});put("exit-sign",limit+.09,2.62,1.55,{yaw:pi/2});
    // 접어 둔 칸막이 문: 라운지와 렉처홀이 하나로 열린다
    const axisX=axis;
    for(const a of sides){
      const x=axisX+a*9.53;for(let i=-2;i<=2;i++)put("bar-white",x+i*.11,.02,-4.62,{size:[.085,LO-.06,.90],c:0xdcdbd6});
      partition(x-.359,x+.359,-5.038,-3.901);
    }
    

    // ── 렉처홀: 아크로폴리스 쪽은 온통 유리, 남색으로 싼 기둥, 그 앞에 세운 큰 화면
    const posts=[left+.35,-4.5*bay,-3.5*bay,edge-.1],zs=back+.92;
    for(let i=0;i<3;i++){
      const a=posts[i]+(i?.47:0),b=posts[i+1]-(i<2?.47:0),at=grid(a,b,2.1);glazing(at,back+.12,0,[[0,.05],[LO-.13,.13]],.12,LO);
      for(let j=1;j<at.length-1;j++)put("bar-metal",at[j],0,back+.30,{size:[.24,LO,.26],c:0x8f8b82});at.forEach((x,j)=>{if(j%2===0&&j+1<at.length)slider(x,at[j+1],back+.20,1);});
    }
    for(const x of posts.slice(1,3)){box(.94,LO,.80,navy,x,LO/2,back+.42,no);partition(x-.47,x+.47,back,back+.82);}
    put("tv",-3.5*bay,1.05,back+.83,{size:[.72,1.26,1]});
    box(W-(right-edge),HI-LO,.2,conc,(left+edge)/2,(HI+LO)/2,back+.1,no);solid(left,edge,back,back+.45);
    // 왼쪽 끝에는 접어 넣은 객석, 오른쪽에는 펼친 객석
    const lx=axisX-10.43,rx=axisX+10.75;
    box(.10,2.92,7.3,navy,lx-.42,1.46,-7.8,no);box(.12,HI-2.92,7.3,white,lx-.40,(HI+2.92)/2,-7.8,no);
    for(const [id,z] of [["seat-bank-shut",-5.42],["seat-bank-shut",-6.93],["seat-bank-gap",-8.14],["seat-bank-shut",-9.35],["seat-bank-shut",-10.86+.0]])put(id,lx+.14,0,z,{yaw:pi/2,c:id==="seat-bank-gap"?0x343a47:0x3c4350});
    put("rail-sus",lx-.02,1.54,-10.75,{size:[1.0,.92,1]});put("rail-sus",lx-.44,1.54,-10.3,{yaw:pi/2,size:[.95,.92,1]});for(const j of [-1,0,1])put("nozzle-jet",lx-.335,3.36,-7.8+1.55*j,{yaw:pi/2});
    partition(lx-.841,lx+.841,-11.348,-4.557);
    box(.10,2.92,7.3,navy,rx-.09,1.46,-7.8,no);box(.12,HI-2.92,7.3,white,rx-.11,(HI+2.92)/2,-7.8,no);for(const j of [-1,0,1])put("nozzle-jet",rx-.175,3.36,-7.8+1.55*j,{yaw:-pi/2});
    for(let i=0;i<4;i++)put("seat-bank",axisX+6.42,0,-10.2+i*1.51,{yaw:-pi/2,c:0x3a3d42});
    for(const z of [-10.98,-4.9])for(let i=0;i<4;i++)put("rail-sus",axisX+7.4+i*.85,.30*(i+2),z,{size:[.85,.95,1]});
    solid(axisX+6.40,axisX+11.2,-11.348,-4.86);partition(axisX+10.6,axisX+11.4,-11.348,-4.557);
    // 화면을 보는 의자 줄(개관식 배치): 앞줄은 네모 통의자, 뒷줄은 타원 등판 의자
    for(const s of sides){
      for(let i=0;i<3;i++)put("arm-box",axisX+s*(1.75+i*.98),0,-8.45,{yaw:pi+(rand()-.5)*.06,c:i===1?0x3f78a8:0xc9b195});
      for(const [z,o] of [[-7.45,0],[-6.65,.28]])for(let i=0;i<5;i++){const hound=(i*3+(z*10|0)+(s>0?1:0))%4===0;put(hound?"chair-oval-hound":"chair-oval",axisX+s*(1.45+o+i*.60)+(rand()-.5)*.04,0,z+(rand()-.5)*.04,{yaw:pi+(rand()-.5)*.08,c:hound?0xffffff:i%2?0xd8b9a6:0xe3dccb,seed:Math.floor(rand()*255)});}
      solid(axisX+s*2.8-1.75,axisX+s*2.8+1.75,-8.85,-6.32);
    }
    put("podium-dark",axisX-3.35,0,zs+.35,{yaw:.2,c:0x2f3338});solid(axisX-3.75,axisX+2.72,back,zs+.32);

    // ── 라운지 가구: 작은 모임 단위. 자리는 한 가지 배치일 뿐이다
    const sofa=(x,z,ry,w,col)=>{put("sofa-2",x,0,z,{yaw:ry,size:[w,1,1],c:col});solid(x-w/2-.05,x+w/2+.05,z-.45,z+.45);};
    const oval=(x,z,yaw,col)=>put(col?"chair-oval":"chair-oval-hound",x,0,z,{yaw,c:col||0xffffff,seed:Math.floor(rand()*255)});
    const ring=(x,z,a,cols)=>{put("table-disc",x,0,z,{c:0xeeeeea});cols.forEach((col,i)=>{const r=a+i*TAU/cols.length;oval(x+.80*Math.sin(r),z+.80*Math.cos(r),r+pi+(rand()-.5)*.24,col);});solid(x-.98,x+.98,z-.98,z+.98);};
    // 사진에 나온 자리: 창을 보는 격자 소파, 마주 앉는 부클레 안락의자 둘, 그 사이의 낮은 원탁
    const nook=(x,z,flip=1)=>{put("sofa-check",x,0,z-.72,{yaw:.02});put("lounge-oak",x+flip*.92,0,z+1.02,{yaw:pi-flip*.42,c:0xd6cab4});put("lounge-oak",x-flip*.86,0,z+1.18,{yaw:pi+flip*.30,c:0x7f93a6});put("table-drum",x+flip*.03,0,z+.62,{c:0xf0efeb});solid(x-.92,x+.92,z-1.2,z-.24);solid(x-1.32,x+1.36,z+.26,z+1.5);};
    nook(-21.6,1.85);nook(-35.0,1.85,-1);
    ring(-31.55,2.3,.4,[0xd8b9a6,0,0xe3dccb,0xd8b9a6]);
    put("sofa-check",-28.18,0,3.02,{yaw:pi});solid(-29.08,-27.28,2.55,3.5);put("side-sled",-26.95,0,3.05,{c:0xeeeeea});solid(-27.2,-26.7,2.84,3.28);
    put("table-disc",-24.9,0,2.62,{c:0xeeeeea});put("arm-box",-25.75,0,2.62,{yaw:pi/2-.2,c:0xc9b195});put("arm-box",-24.1,0,2.75,{yaw:-pi/2+.15,c:0x3f78a8});solid(-26.2,-23.65,2.2,3.15);
    // 기둥 옆: 화분 나무와 낮은 화단, 파란 통의자와 흰 원탁, 크롬 다리 긴 의자
    put("arm-box",-23.55,0,-2.1,{yaw:pi/2-.25,c:0x3f78a8});put("table-disc",-22.7,0,-2.2,{c:0xeeeeea});put("bench-cush",-21.95,0,-2.15,{yaw:pi/2,size:[.5,1,1],c:0xe3dccb});solid(-24.0,-21.65,-2.6,-1.7);
    // 라운지에서 렉처홀 화면으로 바로 가는 가운데 길(x 축)은 비워 둔다
    for(const x of [-26.26,-27.39])put("bed-low",x,0,-1.45,{});solid(-28.0,-25.65,-1.75,-1.15);
    ring(-34.6,-2.35,.2,[0xe3dccb,0,0xd8b9a6]);ring(-30.42,-2.72,.9,[0xd8b9a6,0xe3dccb,0]);
    for(const [x,z,col] of [[-19.55,-2.6,0xe3dccb],[-18.95,-2.75,0x3f78a8]])put("pouf",x,0,z,{c:col});solid(-19.8,-18.7,-3.0,-2.35);
    put("bench-cush",axisX+3.6,0,-3.75,{size:[1.8,1,1],c:0xe3dccb});solid(axisX+2.65,axisX+4.55,-4.02,-3.48);
    for(const [x,z,s,col] of [[-23.0,3.0,1,0xb9b2a6],[-33.2,3.05,.95,0xb9b2a6],[-26.35,-2.35,.92,0xb9b2a6],[-36.3,-.15,.9,0x55585c],[-17.05,3.3,.86,0xb9b2a6],[9.6,3.1,1.05,0xb9b2a6],[-9.7,3.1,1.0,0xb9b2a6]]){put("tree-olive",x,0,z,{yaw:x*1.7,s,seed:(x*-7|0)&255,c:col});solid(x-.36,x+.36,z-.36,z+.36);}
    // 로비 쪽 소파
    sofa(7.3,3.23,pi,1.6,0x6b6e72);sofa(-7.2,3.23,pi,1.6,0xa58b6f);put("table-low",-7.2,0,2.25,{size:[1.0,.40,.5],c:0xeeeeea});solid(-7.75,-6.65,1.95,2.55);
    put("hydrant-box",limit+3.2,0,-4.016,{c:0xc9cccd});
    spot({id:"sofa",x:-26.051,z:1.106,r:1.109,pick:[-28.179,.44,3.05,1.9,.84,1.0],
      n:L("창가에서 쉬기","By the window"),fn(){
        return night?L("창밖 건물에 아직 불이 켜진 방이 몇 개 남았어요.","A handful of windows are still lit."):
          L("잔디밭 너머로 관악산 능선이 펼쳐져요.","The ridge of Gwanaksan rises beyond the lawn.");
      }});
    // 안내 표지
    sign("way",-7.147,2.35,-3.488,0,2.1);card(1.1,.22,"hours",entrance-2.35,1.62,front-.10,{ry:pi});card(1.1,.22,"quiet",-9.4,1.45,-3.488);
    for(const [id,x,z,ry] of [["hallway",-21.6,-3.92,0],["lounge2",-21.6,-3.96,pi],["lobby",split-.13,.953,-pi/2],["lounge2",split+.13,.953,pi/2]])sign(id,x,x>edge?3.08:2.54,z,ry,1.05);
    for(const s of sides)put("bar-metal",-21.6+s*.4,2.70,-3.94,{size:[.008,LO-2.70,.008],c:DARK});

    // 화면은 넘길 때만 다시 그린다
    const slides=[
      [L("행정관 1층","First floor"),"SNU COMMONS",L("라운지에 서서 렉처홀 너머를 보세요. 반대편이 아크로폴리스예요.",
        "From the lounge, look across the lecture hall toward the Acropolis.")],
      [L("두 개의 광장","Two squares"),"ACROPOLIS",L("계단 광장은 중앙도서관 쪽, 잔디광장은 출입구 쪽에 있어요.",
        "The stepped plaza faces the library. The lawn faces the main entrance.")],
      [L("렉처홀","Lecture hall"),"120",L("라운지와 이어지는 이 홀에서 120명 정도가 함께 강연을 들을 수 있어요.",
        "This hall can host about 120 listeners and opens onto the lounge.")]
    ];
    let page=0;
    function project(g,w,h){
      g.fillStyle=page===1?"#24423d":"#1c3349";g.fillRect(0,0,w,h);
      g.fillStyle="#c89e72";g.fillRect(38,38,4,h-76);
      g.textAlign="left";g.font="600 18px system-ui,sans-serif";g.fillStyle="#d8c194";
      g.fillText("SEOUL NATIONAL UNIVERSITY   60",72,78);
      g.fillStyle="#fbf6ed";g.font="bold 52px system-ui,sans-serif";g.fillText(en?I18N.t(slides[page][0]):slides[page][0],70,173,368);
      g.font="24px system-ui,sans-serif";g.fillText(slides[page][1],73,229,327);
      if(page===0){
        g.fillStyle="#72a8a4";g.fillRect(464,88,203,171);
        g.fillStyle="#faf6dd";g.fillRect(491,113,141,63);
        g.fillStyle="#18434c";g.fillRect(491,186,141,44);
        g.fillStyle="#edbd80";g.fillRect(634,188,77,62);
        for(let i=0;i<4;i++)g.fillRect(496+39*i,168,8,13);
      }else if(page===1){
        for(let j=0;j<7;j++){
          g.fillStyle="#fff2db";g.fillRect(458+j*26,88+(6-j)*22,34,14);
          g.fillStyle="#a6c095";g.fillRect(465+j*26,243,23,31-j*2);
        }
      }else{
        g.fillStyle="#ffeacc";
        for(let i=0;i<12;i++)for(let j=0;j<10;j++){g.beginPath();g.arc(478+i*17,99+j*18,5,0,TAU);g.fill();}
      }
      for(let i=0;i<3;i++){g.fillStyle=page===i?"#f5c579":"#61747a";g.fillRect(71+i*28,296,18,4);}
    }
    const screen=tex(768,352,project);
    put("bar-metal",axisX,.20,zs,{size:[5.36,2.50,.10],c:0x101214});panel(5.236,2.40,basic(0xfffbec,screen),axisX,1.45,zs+.056);
    for(const a of [-2.3,-.8,.8,2.3])put("bar-metal",axisX+a,0,zs-.12,{size:[.06,2.4,.30],c:0x17181a});
    spot({id:"screen",x:axis,z:-5.863,r:1.274,pick:[axis,1.45,back+.99,5.36,2.5,.17],
      n:L("다음 슬라이드","Next slide"),fn(){
        page=(page+1)%slides.length;
        project(screen.image.getContext("2d"),768,352);screen.needsUpdate=true;
        return slides[page][2];
      }});
  }
});
// 창밖 상자들을 한 덩어리로 이어 한 번에 그린다. 빛은 받지 않고, 면이 보는 쪽에 따라 밝기만 다르다. 결은 세계 좌표로 붙는 잔 얼룩 한 장
function scenery(T,tex,rand,k){
  const P=[],C=[],U=[],I=[],q=new T.Color(),B=new T.BoxGeometry(),bp=B.attributes.position,bn=B.attributes.normal,bi=B.index;
  const box=(w,h,d,col,x,y,z,lit=k)=>{// 가운데가 (x,y,z)
    q.set(col);const o=P.length/3;
    for(let i=0;i<24;i++){
      const X=x+bp.getX(i)*w,Y=y+bp.getY(i)*h,Z=z+bp.getZ(i)*d,nx=bn.getX(i),ny=bn.getY(i),nz=bn.getZ(i),l=lit*(ny>.5?1.04:ny<-.5?.46:nz>.5?.80:nz<-.5?.92:nx>.5?.72:.86);
      P.push(X,Y,Z);C.push(q.r*l,q.g*l,q.b*l);U.push(...(Math.abs(ny)>.5?[X/3,Z/3]:Math.abs(nx)>.5?[Z/3,Y/3]:[X/3,Y/3]));
    }
    for(let i=0;i<36;i++)I.push(o+bi.getX(i));
  };
  const mesh=()=>{
    const g=new T.BufferGeometry(),A=(a,n)=>new T.BufferAttribute(new Float32Array(a),n);g.setAttribute("position",A(P,3));g.setAttribute("color",A(C,3));g.setAttribute("uv",A(U,2));g.setIndex(I);B.dispose();
    const grain=tex(256,256,(x,w,h)=>{x.fillStyle="#f4f4f4";x.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const v=205+rand()*50|0;x.fillStyle=`rgba(${v},${v},${v},.55)`;const r=1+rand()*3;x.fillRect(rand()*w,rand()*h,r,r);}},1);
    return new T.Mesh(g,new T.MeshBasicMaterial({map:grain,vertexColors:true,toneMapped:false}));
  };
  return {box,mesh};
}
// 창밖: 앞은 돌기둥 처마와 총장잔디, 뒤는 새로 다듬은 아크로폴리스의 잔디 단과 흰 계단, 그 너머 중앙도서관. 옆은 두레문예관 쪽 옹벽과 나무
function outside(c,{night,dusk,wet,rand,basic,pi,bay,limit}){
  const {TH:T,panel,tex}=c,k=night?.20:wet?.72:dusk?.80:1,S=scenery(T,tex,rand,k),B=S.box;
  const sky=basic(night?0x5a6680:dusk?0xffd2a6:wet?0xc2ccd2:0xffffff,tex(1024,320,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,0,h*.7);a.addColorStop(0,"#6fb0dd");a.addColorStop(1,"#eef4f2");g.fillStyle=a;g.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){g.fillStyle=["#a3bcc8","#83a29f","#648a72","#4c7355"][j];g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=2)g.lineTo(x,150+30*j-34*Math.sin(x*.0061+j*1.2)-14*Math.cos(x*.017-j)-6*Math.sin(x*.061+j)-rand()*(3+j*2));g.lineTo(w,h);g.fill();}
  }));
  panel(300,70,sky,-14,22,92,{ry:pi});panel(300,70,sky,-14,26,-92);for(const s of [-1,1])panel(190,70,sky,-14+s*112,24,0,{ry:-s*pi/2});
  // 앞: 회색 화강석 바닥과 이음, 청회색 돌을 쌓은 기둥, 짙은 처마, 어두운 돌계단 네 단, 광장과 잔디
  B(66,.2,7.6,0xa3a4a1,-14,-.13,7.7);for(let i=0;i<56;i++)B(.012,.004,7.6,0x7e7f7d,-46.8+i*1.2,-.027,7.7);for(let j=0;j<7;j++)B(66,.004,.012,0x7e7f7d,-14,-.027,4.8+j*1.05);
  for(let i=0;i<4;i++)B(66,.16,.5,0x4d5052,-14,-.20-.15*i,11.6+.36*i);
  B(190,.2,14,0x9b9c98,-14,-.80,19);for(const x of [-34,-19,-5,9])B(1.1,.02,14,0xe4e2da,x,-.69,19);
  B(190,.3,70,0x86a35c,-14,-.80,61);B(190,.02,3.2,0xd4cfc2,-14,-.64,30);for(const x of [-31,3])B(2.6,.02,58,0xd4cfc2,x,-.635,56);
  for(let i=0;i<9;i++){const x=(i-5.5)*bay;for(let j=0;j<18;j++)for(const s of [-1,1]){const w=j%2?.52:.34,a=s<0?w:.86-w;B(a-.006,.334,.86,[0x6d7874,0x5f6a67,0x7b867f,0x68726f,0x737c74][(i*5+j*3+(s>0?2:0)+(j*j>>1))%5],x+(s<0?-.43+a/2:.43-a/2),.17+j*.34,6.9);}}
  B(66,.7,5.6,0x55534f,-14,6.42,6.9);
  for(const [x,z,w,h] of [[-54,70,30,14],[22,76,42,17],[-10,88,36,13]]){B(w,h,10,0xbba793,x,h/2-1,z);for(let f=0;f<4;f++)B(w-1,1.7,.3,0x54656f,x,1.6+f*h/4.4,z-5.1);}
  // 뒤: 좁은 포장, 낮은 돌턱과 난간, 잔디 단 여섯과 흰 계단
  B(66,.2,5.2,0xa3a4a1,-14,-.13,-14.3);for(let i=0;i<56;i++)B(.012,.004,5.2,0x7e7f7d,-46.8+i*1.2,-.027,-14.3);
  B(60,.62,.34,0xc6c3ba,-26,.28,-17.0);for(let i=0;i<31;i++)B(.03,.75,.03,0x55585a,-55.5+i*2,.96,-17.0);B(60,.04,.05,0x55585a,-26,1.34,-17.0);
  for(let i=0;i<6;i++){B(80,.5+i*.42,3.0,0x8aa75c,-26,(.5+i*.42)/2,-18.7-i*3);B(80,.14,.32,0xd9d6cc,-26,.50+i*.42,-17.32-i*3);for(let j=0;j<2;j++)B(7,.22,1.5,0xdedbd1,-21,.43+i*.42+j*.21,-17.9-i*3-j*1.5);}
  B(120,.3,18,0x9c9d99,-26,2.75,-44);
  // 중앙도서관: 어두운 돌 아래층 위로 세로 날개를 촘촘히 세운 콘크리트 세 층
  B(78,4.6,14,0x4c5356,-34,5.0,-60);B(82,14,16,0xb8b3a8,-34,14.4,-60);for(let f=0;f<3;f++){B(80,3.3,.4,0x4a5257,-34,9.9+f*4.3,-51.8);for(let i=0;i<41;i++)B(.42,3.5,1.1,0xc6c1b6,-74+i*2,9.9+f*4.3,-51.6);}
  B(40,12,14,0xcfd2d2,28,8.5,-66);for(let f=0;f<3;f++)B(38,1.7,.3,0x4f6270,28,5.6+f*3.6,-58.8);
  // 왼쪽 끝 유리문 밖
  B(12,.2,14,0xa3a4a1,limit-6.2,-.13,2);B(.4,3.0,14,0xc9c7c0,limit-7.4,1.4,2);B(14,.3,30,0x7f9c56,limit-14.5,2.75,2);
  c.add(S.mesh(),0,0,0,{cast:false});
  const leaf=basic(new T.Color(0xf6f4e6).multiplyScalar(k).getHex(),null,{alphaTest:.44,side:T.DoubleSide}),bark=basic(new T.Color(0x5a4a38).multiplyScalar(k).getHex()),spots=[];
  for(let i=0;i<16;i++)spots.push([-60+i*6.2+rand()*2,-.7,27+rand()*4+(i%3)*7,6.2+rand()*3.2]);for(let i=0;i<10;i++)spots.push([-54+i*6.1+rand()*2,.9+(i%4)*.55,-21-(i%4)*4.2-rand()*2,5.4+rand()*2.6]);for(let i=0;i<4;i++)spots.push([limit-10-(i%2)*3,2.8,-3+i*3.4,5.0+rand()*2]);
  const wood=new T.InstancedMesh(new T.PlaneGeometry(),leaf,spots.length*2),trunk=new T.InstancedMesh(new T.CylinderGeometry(.09,.15,1,6),bark,spots.length),m=new T.Matrix4();wood.visible=false;wood.userData.live=trunk.userData.live=true;
  leaf.map=new T.TextureLoader().load("tex/gate-zelkova.webp",()=>{wood.visible=true;})||null;if(leaf.map)leaf.map.colorSpace=T.SRGBColorSpace;
  spots.forEach(([x,y,z,s],i)=>{trunk.setMatrixAt(i,m.makeScale(1,s*.42,1).setPosition(x,y+s*.21,z));for(let j=0;j<2;j++){m.makeRotationY(rand()*.6+j*pi/2.1);wood.setMatrixAt(i*2+j,m.scale(new T.Vector3(s,s,1)).setPosition(x,y+s*.62,z+j*.02));}});
  c.scene.add(wood,trunk);
}
})();
