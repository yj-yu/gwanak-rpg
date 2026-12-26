/* 행정관(60동) 1층과 2026년 10월에 문을 연 SNU 커먼즈.
   평면 https://health.snu.ac.kr/일반공지/?mod=document&uid=5891 (첨부 1). 주출입구가 x=0 이고 커먼즈 출입구는 왼쪽으로 두 칸이다. 도면에 치수가 없어 한 칸을 7.2m 로 어림했다.
   라운지 https://en.snu.ac.kr/snunow/snu_media/news?md=v&bbsidx=177740 렉처홀 https://www.snunews.com/news/articleView.html?idxno=35688
   개관식 https://www.snu.ac.kr/snunow/snu_story?md=v&bbsidx=177683 의 사진을 눈으로 보고 점박이 회색 바닥, 회색 네모 기둥, 짙은 회색 창틀, 노출 콘크리트 보와 그 옆의 따뜻한 줄 조명,
   가운데의 낮은 흰 천장과 금속 그릴 띠, 수납식 객석, 아크로폴리스 쪽 유리 앞의 큰 화면, 가구의 종류와 색을 맞췄다. 가구 자리와 개수, 안내 로비의 재료는 어림이다.
   번호표, 도장, 산책 안내, 슬라이드는 이번 방문에만 남는 놀이다. 부품 묶음은 tools/blender/kit/in_food_lounge.py */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-admin"])return;
const K=window.PlayKit,{L}=K;
const pi=Math.PI,TAU=pi*2,sides=[-1,1],bay=7.2;
const left=-39.87,right=10.77,back=-11.614,front=4.08,lobby=6.68;
const entrance=-2*bay,axis=-4*bay,split=-1.5*bay;
Rooms.register("gw-admin",{
  dong:"60",floor:1,first:true,batch:true,icon:"🏛️",far:90,
  kits:["in-food-lounge","in-food","indoor","indoor-desk","indoor-fix","indoor-door","indoor-floor"],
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
    const terrazzo=c.surf("terrazzo",{c:0xdedbd5}),conc=c.surf("conc",{c:0xd2cdc5}),white=c.surf("paint",{c:0xf1f0ec}),pier=c.surf("granite",{c:0xc9c5bf}),stone=c.surf("stone",{c:0xd9d4ca}),mesh=c.surf("ceil-metal",{c:0xc4bbb0}),navy=c.surf("felt",{c:0x232a36}),oak=c.surf("wood-slat",{c:0xc49a6a}),dark=c.surf("paint",{c:0x2a2d31});
    const pane=basic(0xc6e3ef,null,{transparent:true,opacity:.07,side:T.DoubleSide,depthWrite:false});
    const rear=-3.585,roof=5.85,W=right-left,D=lobby-back,HI=3.95,LO=2.95,edge=-2.5*bay,limit=-37.198,inner=-1.6,hall=-4.35;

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
    const f=c.floor(panel(W,D,terrazzo,left+W/2,0,back+D/2,{rx:-pi/2}));f.name="floor";
    // 벽: 두께가 있는 판. partition 은 카메라도 막는다
    const wall=(a,b,z,m=white,t=roof,y=0)=>{box(b-a,t-y,.18,m,(a+b)/2,(t+y)/2,z,no);partition(a,b,z-.09,z+.09);};
    const divider=(x,a,b,m=white,t=roof)=>{box(.18,t,b-a,m,x,t/2,(a+b)/2,no);partition(x-.092,x+.092,a,b);};
    const lampAt=(x,y,z,s=1)=>{put("downlight",x,y,z,{s,c:0xfff3df});c.lamp(x,y-.012,z,.12*s,.12*s,{c:0xffeed6,i:1.5,down:1});};
    const line=(x,y,z,len,turn,col=0xffe2b8,i=1)=>c.lamp(x,y,z,turn?.05:len,turn?len:.05,{c:col,i,down:1});

    // ── 안내 로비: 두 층 높이
    solid(split,right,back,rear-.02);wall(split,right,rear,stone);divider(right-.082,rear,front);
    panel(right-split,front-rear,white,(split+right)/2,roof,(front+rear)/2,{rx:pi/2});
    for(let i=0;i<6;i++)for(const z of [-1.7,.35,2.4]){const x=split+1.9+i*3.55;put("light-line",x,roof+.004,z,{size:[2.2,1,1],c:0xffffff});c.lamp(x,roof-.075,z,2.18,.05,{c:0xfff6e8,i:1.6,down:1});}
    for(const x of [6.354,9.191]){
      put("elev-frame",x,0,-3.49,{size:[1.1,2.2,1]});for(const s of sides)put("elev-leaf",x+s*.275,.01,-3.54,{size:[.548,2.19,1]});put("elev-panel",x-.92,1.1,-3.49,{});
      partition(x-1.237,x+1.237,rear,-3.254);
    }
    put("exit-sign",7.77,2.5,-3.49,{});

    // ── 기둥
    function pillar(x,z,t){
      box(.70,t,.70,pier,x,t/2,z,no);put("bar-metal",x,0,z,{size:[.715,.06,.715],c:DARK});partition(x-.39,x+.39,z-.396,z+.396);
    }
    for(const x of [-4.5*bay,-3.5*bay,edge,split]){pillar(x,-1.217,x===split?roof:LO+.02);pillar(x,rear,LO+.02);}

    // ── 창: 바닥까지 오는 짙은 회색 알루미늄 미닫이
    for(const [xa,xb] of [[left,-16.167],[-12.643,-3.382],[3.499,right]]){
      const span=xb-xa,mid=(xa+xb)/2,n=Math.round(span/1.62);
      box(span,roof-3.1,.24,conc,mid,(roof+3.1)/2,front+.03,no);
      for(let i=0;i<=n;i++)put("bar-metal",xa+span*i/n,0,front,{size:[.06,3.1,.15],c:FRAME});
      for(const [y,t,d] of [[0,.05,.16],[3.02,.09,.16]])put("bar-metal",mid,y,front,{size:[span,t,d],c:FRAME});
      for(let i=0;i<n;i++){
        const u=xa+span*(i+.5)/n,v=span/n-.05,off=i%2?.03:-.03;
        for(const s of sides)put("bar-metal",u+s*(v/2-.02),.05,front+off,{size:[.05,2.97,.045],c:FRAME});
        for(const y of [.05,2.95])put("bar-metal",u,y,front+off,{size:[v,.07,.045],c:FRAME});
        if(i%2)put("pull-bar",u-v/2+.05,1.0,front-.02,{yaw:pi,size:[1,.32,1]});
      }
      panel(span,3,pane,mid,1.55,front+.05,{ry:pi});
      partition(xa,xb,front-.073,front+.105);
      const k=Math.max(1,Math.round(span/5));for(let i=0;i<k;i++)c.window(xa+span*(i+.5)/k,1.56,front,span/k-.2,2.9,{ry:pi,sky:1});
    }
    function vestibule(x,w,z,id,title){
      const d=z-front,mid=front+d/2,n=w>4?2:1;
      box(w,roof-2.95,.24,id==="exit"?stone:conc,x,(roof+2.95)/2,front+.03,no);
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

    outside(c,{night,dusk,wet,rand,basic,pi,bay});

    // ── 안내 벽: 나무 살 벽과 이름, 시계
    box(7.6,5.83,.16,oak,0,2.915,-3.30,no);put("bar-metal",0,0,-3.2,{size:[7.6,.08,.03],c:DARK});
    box(4.9,1.06,.05,basic(0xf1f0ec),0,2.62,-3.18,no);card(4.8,1.0,"title",0,2.62,-3.148);line(0,3.24,-3.12,4.8,false,0xffe2b8,1.4);put("light-line",0,3.24,-3.13,{size:[4.8,1,1],c:0xffe2b8});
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
    arc(1.86,1.43,.10,.0,dark);arc(1.92,1.435,.80,.10,c.surf("oak",{c:0xf2e6d6}));arc(1.95,1.38,.012,.905,basic(0xffe6bf));arc(2.02,1.30,.055,.92,c.surf("terrazzo",{c:0xf4f2ee}));
    for(let i=0;i<69;i++){const a=pi*(-.18+i*1.36/68);put("bar-wood",1.93*Math.cos(a),.12,dz+1.93*Math.sin(a),{yaw:pi/2-a,size:[.045,.76,.028],c:0xc49a6a});}
    for(let i=0;i<9;i++){const a=pi*(-.12+i*1.24/8);c.lamp(1.98*Math.cos(a),.905,dz+1.98*Math.sin(a),.5,.03,{ry:pi/2-a,c:0xffe2b8,i:.8,down:1});}
    for(let i=-4;i<=4;i++){
      const x=i*.448,d=Math.sqrt(2.066**2-Math.max(0,Math.abs(x)-.224)**2);
      solid(x-.226,x+.226,dz-Math.min(1.18,d),dz+d);
    }
    card(1.0,.25,"visit",0,.55,-.236);
    // 가운데 큰 고리등
    for(const [r,y] of [[1.9,4.3],[1.45,4.05]]){
      const ring=new T.Mesh(new T.TorusGeometry(r,.028,8,72),basic(0xfff1d8));c.add(ring,0,y,dz,{rx:pi/2,cast:false});
      for(let i=0;i<10;i++){const a=i*TAU/10;c.lamp(r*Math.cos(a),y-.03,dz+r*Math.sin(a),.05,r*.6,{ry:-a,c:0xffecd0,i:1,down:1});}
      for(let i=0;i<4;i++){const a=pi/4+i*pi/2;put("light-wire",r*Math.cos(a),y,dz+r*Math.sin(a),{size:[1,roof-y,1]});}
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

    // ── 커먼즈의 천장: 창가와 렉처홀은 높고 콘크리트 보가 드러난다. 가운데 통로는 낮은 흰 천장
    const span=split-left,mx=(left+split)/2;
    panel(span,inner-hall,white,mx,LO,(inner+hall)/2,{rx:pi/2});
    for(const [z0,z1] of [[inner,front],[back,hall]]){
      const len=z1-z0,mz=(z0+z1)/2;
      panel(span,len,conc,mx,HI,mz,{rx:pi/2});
      for(let i=0;i<=8;i++){
        const x=split-.18-i*3.6;if(x<left)break;box(.34,.55,len,conc,x,HI-.275,mz,no);
        if(x-3.6<left-.4)continue;
        panel(2.9,len-.2,mesh,x-1.8,HI-.30,mz,{rx:pi/2});
        for(const s of [0,1]){const u=x-.17-.12-s*(3.6-.58);put("light-line",u,HI-.20,mz,{yaw:pi/2,size:[len-.3,1,1],c:0xffdfb0});c.lamp(u,HI-.27,mz,.05,len-.3,{c:0xffdcaa,i:.9,down:1});}
      }
    }
    for(const [z,s] of [[inner,1],[hall,-1]]){
      box(span,HI-LO,.10,white,mx,(HI+LO)/2,z-s*.05,no);
      for(let i=0;i<8;i++)put("grille-strip",split-1.95-i*3.6,LO+.30,z,{yaw:s>0?0:pi,size:[3.4,1,1],c:SILVER});
    }
    box(.18,roof-HI+.02,front-rear,white,split,(roof+HI)/2,(front+rear)/2,no);box(.18,HI-LO,.7,white,split,(HI+LO)/2,-1.6,no);
    for(let i=0;i<14;i++)for(const z of [-2.1,-3.75])if(split-1.1-i*2.05>limit)lampAt(split-1.1-i*2.05,LO,z,.9);

    // ── 공유 회의실(유리 칸막이 안)
    const meeting=-14.4;
    solid(edge,split,back,rear);divider(edge,back,-4.202,white,HI);wall(edge,split,-9.121,white,HI);divider(split,-9.186,-3.811,white,HI);
    panel(bay-.2,5,white,meeting,LO-.02,-6.6,{rx:pi/2});for(const z of [-5.4,-7.7])for(const x of [-1.5,1.5]){put("light-line",meeting+x,LO-.016,z,{size:[2.2,1,1],c:0xffffff});c.lamp(meeting+x,LO-.09,z,2.18,.05,{c:0xfff6e8,i:1.4,down:1});}
    for(let j=0;j<=5;j++)put("bar-metal",meeting-3.2+j*1.28,0,-3.94,{size:[.05,LO,.08],c:FRAME});for(const y of [0,2.2,LO-.05])put("bar-metal",meeting,y,-3.94,{size:[6.45,.05,.08],c:FRAME});for(let j=0;j<5;j++)put("glass-pane",meeting-2.56+j*1.28,.05,-3.94,{size:[1.22,LO-.1,1]});
    box(6.4,.30,.008,basic(0xffffff,null,{transparent:true,opacity:.45,depthWrite:false}),meeting,1.25,-3.925,no);
    put("tv",meeting,1.05,-9.02,{size:[1.9,1.08,1]});panel(5.8,LO,navy,meeting,LO/2,-9.028);
    for(const x of [-1.05,1.05])put("bar-white",meeting+x,.70,-6.547,{size:[2.09,.03,1.3],c:0xf0f0ed});for(const x of [-1.6,0,1.6])put("bar-metal",meeting+x,0,-6.547,{size:[.06,.70,.9],c:FRAME});
    for(const a of sides){for(let i=-2;i<=2;i++)put("chair-oval",meeting+i*.80,0,-6.547+a*1.0,{yaw:a===1?pi:0,c:0xe3dccb});put("chair-oval",meeting+a*2.5,0,-6.547,{yaw:-a*pi/2,c:0xe3dccb});}
    sign("meet",meeting,2.60,-3.88,0,1.2);
    spot({id:"meeting",x:meeting+.486,z:-.495,r:1.062,pick:[meeting,1.512,-3.788,5.925,2.81,.302],
      n:L("회의실 안내","Meeting room"),fn(){
        return L("소규모 회의와 토론을 위한 12인실이에요.","A room for discussions and meetings of up to 12 people.");
      }});

    // ── 커먼즈의 끝과 옆벽
    divider(left+.081,back,front,white,HI);divider(limit,-4.111,-1.051,dark,HI);wall(left,limit,-4.106,white,HI);solid(left,limit,-4.11,front);divider(limit,-1.051,front,dark,HI);
    for(const s of sides)put("leaf-glass",limit+.10,.01,-2.6+s*.49,{yaw:pi/2,size:[.96,2.25,1]});for(const s of sides)put("pull-bar",limit+.12,1,-2.6+s*.10,{yaw:pi/2,size:[1,.7,1]});put("frame-door",limit+.095,0,-2.6,{yaw:pi/2,size:[1.98,2.28,1],c:FRAME});put("exit-sign",limit+.1,2.5,-2.6,{yaw:pi/2});
    // 접어 둔 칸막이 문: 라운지와 렉처홀이 하나로 열린다
    const axisX=axis;
    for(const a of sides){
      const x=axisX+a*9.53;for(let i=-2;i<=2;i++)put("bar-white",x+i*.11,.02,-4.45,{size:[.085,LO-.06,1.05],c:0xdcdbd6});
      partition(x-.359,x+.359,-5.038,-3.901);
    }
    put("bar-metal",axisX,LO-.03,-4.45,{size:[18.4,.03,.12],c:SILVER});

    // ── 렉처홀: 아크로폴리스 쪽 유리, 그 앞의 큰 화면
    for(const a of sides){
      const x=axisX+a*8.3,w=4.9;
      for(let j=0;j<=3;j++)put("bar-metal",x-w/2+w*j/3,0,back+.12,{size:[.06,3.1,.15],c:FRAME});for(const y of [0,2.4,3.05])put("bar-metal",x,y,back+.12,{size:[w,.06,.14],c:FRAME});
      panel(w,3.05,pane,x,1.55,back+.1);box(w+.2,HI-3.1,.2,conc,x,(HI+3.1)/2,back+.1,no);c.window(x,1.55,back+.1,w-.2,2.9,{ry:0,sky:1});
    }
    wall(axisX-5.9,axisX+5.9,back+.071,white,HI);panel(11.8,HI,navy,axisX,HI/2,back+.166);
    box(6.4,.20,1.8,c.surf("oak",{c:0xefe2cf}),axisX,.10,back+1.138,no);put("bar-metal",axisX,.17,back+2.04,{size:[6.42,.035,.03],c:SILVER});solid(axisX-3.313,axisX+3.313,back,back+2.091);
    // 왼쪽 벽에는 접어 넣은 객석, 오른쪽에는 펼친 객석
    const lx=axisX-10.43,rx=axisX+10.75;
    box(.10,HI,7.0,navy,lx-.42,HI/2,-7.93,no);box(.10,HI-1.75,7.0,white,lx-.36,(HI+1.75)/2,-7.93,no);
    for(let i=0;i<4;i++)put("seat-bank-shut",lx+.16,0,-10.0+i*1.51,{yaw:pi/2,c:0x232a36});
    for(let i=0;i<4;i++)put("rail-sus",lx+.0,1.58,-10.0+i*1.51,{yaw:pi/2,size:[1.5,.78,1]});for(const j of [-1,0,1])put("nozzle-jet",lx-.30,3.05,-7.73+1.9*j,{yaw:pi/2});
    partition(lx-.841,lx+.841,-11.348,-4.557);
    box(.10,HI,7.0,navy,rx+.05,HI/2,-7.93,no);box(.08,.8,7.0,white,rx+.0,3.45,-7.93,no);for(const j of [-1,0,1])put("nozzle-jet",rx-.05,3.45,-7.73+1.9*j,{yaw:-pi/2});
    for(let i=0;i<4;i++)put("seat-bank",axisX+6.42,0,-10.2+i*1.51,{yaw:-pi/2,c:0x3a3d42});
    for(const z of [-10.98,-4.9])for(let i=0;i<4;i++)put("rail-sus",axisX+7.4+i*.85,.30*(i+2)-.0,z,{size:[.85,.95,1],tilt:[0,0]});
    solid(axisX+6.40,axisX+11.2,-11.348,-4.86);partition(axisX+10.6,axisX+11.4,-11.348,-4.557);
    // 가운데 의자 줄(개관식 배치)
    const seatCols=[-5.1,-4.55,-4.0,-3.45,-2.9,-2.35,2.35,2.9,3.45,4.0,4.55,5.1];
    for(const z of [-8.75,-7.85,-6.95])for(const u of seatCols){put("chair-oval",axisX+u+(rand()-.5)*.04,0,z+(rand()-.5)*.04,{yaw:pi+(rand()-.5)*.06,c:(u*10+z*7|0)%5===0?0x6b6e72:rand()<.5?0xd8b9a6:0xe3dccb,seed:Math.floor(rand()*255)});}
    for(const s of sides)solid(axisX+s*3.725-1.68,axisX+s*3.725+1.68,-9.05,-6.6);
    put("podium-dark",axisX-2.3,.20,back+1.0,{c:0x2f3338});

    // ── 라운지 가구: 작은 모임 단위. 자리는 한 가지 배치일 뿐이다
    const round=(x,z,a,cols,kind="chair-oval")=>{
      put("table-disc",x,0,z,{c:0xeeeeea});
      cols.forEach((col,i)=>{const r=a+i*TAU/cols.length;put(kind,x+.80*Math.sin(r),0,z+.80*Math.cos(r),{yaw:r+pi+(rand()-.5)*.2,c:col});});
      solid(x-.95,x+.95,z-.95,z+.95);
    };
    const pair=(x,z,ry,a,b)=>{// 낮은 탁자를 끼고 앉는 안락의자 둘
      const C=Math.cos(ry),S=Math.sin(ry),at=(u,v)=>[x+u*C+v*S,z-u*S+v*C];
      for(const [s,col] of [[-1,a],[1,b]]){const [X,Z]=at(s*.98,0);put("lounge-oak",X,0,Z,{yaw:ry-s*pi/2+s*.18,c:col});}
      const [X,Z]=at(0,.05);put("side-sled",X,0,Z,{yaw:ry,c:0xeeeeea});const e=Math.abs(C)*1.42+Math.abs(S)*.5,f=Math.abs(S)*1.42+Math.abs(C)*.5;solid(x-e,x+e,z-f,z+f);
    };
    const sofa=(x,z,ry,w,col)=>{put("sofa-2",x,0,z,{yaw:ry,size:[w,1,1],c:col});solid(x-w/2-.05,x+w/2+.05,z-.45,z+.45);};
    pair(-35.0,2.35,.08,0xd6cab4,0x7f93a6);round(-31.8,2.45,.4,[0xd8b9a6,0x4f6f95,0xd8b9a6]);
    sofa(-28.18,3.33,pi,1.7,0x8a6a4a);put("table-low",-28.18,0,2.18,{size:[1.2,.40,.5],c:0xeeeeea});solid(-28.831,-27.527,1.819,2.418);
    pair(-24.2,2.6,-.12,0x7f93a6,0xd6cab4);for(const [dx,a,col] of [[-.62,.7,0xe3dccb],[.62,-.7,0x4f6f95]])put("tub-chair",-20.75+dx,0,2.75,{yaw:a+pi,c:col});put("side-sled",-20.75,0,2.35,{c:0xeeeeea});solid(-21.85,-19.65,2.05,3.4);
    round(-34.4,-.05+.0,.2,[0xe3dccb,0x6b6e72]);
    put("bench-cush",axisX+3.6,0,-3.05,{size:[1.8,1,1],c:0xa9763f});put("bench-cush",axisX-3.6,0,-3.05,{size:[1.8,1,1],c:0xd6cab4});for(const s of sides)solid(axisX+s*3.6-.95,axisX+s*3.6+.95,-3.32,-2.78);
    for(const [x,z] of [[-36.45,-.35],[-26.2,3.35],[-22.55,3.3],[-17.05,3.35],[9.75,3.2]]){put("tree-olive",x,0,z,{yaw:x*1.7,seed:(x*-7|0)%200});solid(x-.34,x+.34,z-.34,z+.34);}
    for(let i=0;i<2;i++)put("bed-low",-30.0+i*1.2+.0,0,-1.25,{});solid(-30.65,-28.15,-1.5,-1.0);
    // 로비 쪽 소파
    sofa(7.52,3.23,pi,1.6,0x6b6e72);sofa(-7.2,3.23,pi,1.6,0xa58b6f);put("table-low",-7.2,0,2.25,{size:[1.0,.40,.5],c:0xeeeeea});solid(-7.75,-6.65,1.95,2.55);put("tree-olive",-9.5,0,3.3,{yaw:2.2});solid(-9.85,-9.15,2.95,3.65);
    put("hydrant-box",limit+3.2,0,-4.016,{c:0xc9cccd});
    spot({id:"sofa",x:-26.051,z:1.106,r:1.109,pick:[-28.179,.486,3.338,2.49,.848,1.058],
      n:L("창가에서 쉬기","By the window"),fn(){
        return night?L("창밖 건물에 아직 불이 켜진 방이 몇 개 남았어요.","A handful of windows are still lit."):
          L("잔디밭 너머로 관악산 능선이 펼쳐져요.","The ridge of Gwanaksan rises beyond the lawn.");
      }});
    // 안내 표지
    sign("way",-7.147,2.35,-3.488,0,2.1);card(1.1,.22,"hours",entrance-2.35,1.62,front-.10,{ry:pi});card(1.1,.22,"quiet",-9.4,1.45,-3.488);
    for(const [id,x,z,ry] of [["hallway",-24.509,-3.72,0],["lounge2",-24.509,-3.76,pi],["lobby",split-.36,.953,-pi/2],["lounge2",split-.32,.953,pi/2]])sign(id,x,2.62,z,ry,1.05);
    for(const s of sides)put("light-wire",-24.509+s*.4,2.82,-3.74,{size:[1,LO-2.82,1]});for(const s of sides)put("light-wire",split-.34,2.82,.953+s*.4,{size:[1,HI-2.82,1]});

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
    put("bar-metal",axisX,.42,back+.33,{size:[5.64,2.58,.10],c:0x101214});panel(5.501,2.521,basic(0xfffbec,screen),axisX,1.71,back+.386);
    for(const a of sides)put("bar-metal",axisX+a*3.25,1.9,back+.36,{size:[.26,.66,.26],c:0x17181a});
    c.lamp(axisX,1.7,back+.40,5.4,2.4,{c:0x9fb4c8,i:.25,down:0});
    spot({id:"screen",x:axis,z:-5.863,r:1.274,pick:[axis,1.716,back+.459,5.597,2.55,.15],
      n:L("다음 슬라이드","Next slide"),fn(){
        page=(page+1)%slides.length;
        project(screen.image.getContext("2d"),768,352);screen.needsUpdate=true;
        return slides[page][2];
      }});
  }
});
// 창밖: 앞은 총장잔디, 뒤는 아크로폴리스 계단과 중앙도서관. 빛을 받지 않는 재질이라 시간에 맞춰 색만 바꾼다
function outside(c,{night,dusk,wet,rand,basic,pi,bay}){
  const {TH:T,box,panel,tex}=c,no={cast:false},k=night?.22:wet?.74:dusk?.82:1;
  const out=(col,r=1)=>basic(new T.Color(col).multiplyScalar(k*r).getHex());
  const sky=basic(night?0x6a7690:dusk?0xffd2a6:wet?0xc2ccd2:0xffffff,tex(1024,320,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,0,h*.7);a.addColorStop(0,"#6fb0dd");a.addColorStop(1,"#eef4f2");g.fillStyle=a;g.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){g.fillStyle=["#a3bcc8","#83a29f","#648a72","#4c7355"][j];g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=2)g.lineTo(x,150+30*j-34*Math.sin(x*.0061+j*1.2)-14*Math.cos(x*.017-j)-6*Math.sin(x*.061+j)-rand()*(3+j*2));g.lineTo(w,h);g.fill();}
  }));
  panel(260,64,sky,-14,20,92,{ry:pi});panel(260,64,sky,-14,24,-92);for(const s of [-1,1])panel(190,64,sky,-14+s*110,20,0,{ry:-s*pi/2});
  // 앞: 화강석 바닥, 네모 돌기둥, 잔디와 길
  const granite=out(0xb9b5ac),post=out(0x6f7072),grass=out(0x7f9c56),path=out(0xcfc8b8),brick=out(0xb7a18b);
  panel(64,7,granite,-13.3,-.03,7.6,{rx:-pi/2});for(let i=0;i<40;i++)box(.012,.004,7,out(0x908c84),-45+i*1.6,-.027,7.6,no);
  for(let i=0;i<5;i++)box(64,.15,.4,granite,-13.3,-.12-.15*i,11.2+.4*i,no);
  panel(180,80,grass,-14,-.9,53,{rx:-pi/2});panel(180,3.4,path,-14,-.88,15.6,{rx:-pi/2});for(const x of [-30,2])panel(3,60,path,x,-.87,46,{rx:-pi/2});
  for(let i=-5;i<=3;i++)box(.78,7.6,.80,post,(i-.5)*bay,3.8,6.75,no);box(64,.5,3.4,out(0x565a5e),-13.3,6.1,6.6,no);
  for(const [x,z,w,h] of [[-52,64,30,15],[24,70,40,17],[-8,84,34,13]]){box(w,h,10,brick,x,h/2-1,z,no);for(let f=0;f<4;f++)box(w-1,1.7,.2,out(0x4f616c),x,1.4+f*h/4.4,z-5.1,no);}
  // 뒤: 아크로폴리스의 돌계단과 도서관
  panel(60,5,granite,-24,-.03,-14.3,{rx:-pi/2});for(let i=0;i<14;i++)box(46,.34,.95,i%2?granite:out(0xa6a299),-26,.05+i*.17,-17.2-i*.92,no);
  box(74,16,12,out(0xcfcabf),-30,9.5,-46,no);for(let f=0;f<4;f++)box(72,2.0,.3,out(0x55656f),-30,4.8+f*3.5,-39.8,no);for(let i=0;i<15;i++)box(.8,15,.7,out(0xdad5ca),-66+i*5.1,9.2,-39.5,no);
  const leaf=basic(new T.Color(0xf2f2e6).multiplyScalar(k).getHex(),null,{alphaTest:.44,side:T.DoubleSide}),spots=[];
  for(let i=0;i<15;i++)spots.push([-58+i*6.4+rand()*2,17.6+rand()*3+(i%3)*4,5.2+rand()*3.4]);for(let i=0;i<9;i++)spots.push([-52+i*6.6+rand()*2,-31-rand()*4,6+rand()*3]);
  const wood=new T.InstancedMesh(new T.PlaneGeometry(),leaf,spots.length*2),m=new T.Matrix4();wood.visible=false;wood.userData.live=true;
  leaf.map=new T.TextureLoader().load("tex/gate-zelkova.webp",()=>{wood.visible=true;})||null;if(leaf.map)leaf.map.colorSpace=T.SRGBColorSpace;
  spots.forEach(([x,z,s],i)=>{box(.2,3,.2,out(0x5a4a38),x,z<0?2.6:.4,z,no);for(let j=0;j<2;j++){m.makeRotationY(rand()*.6+j*pi/2.1);wood.setMatrixAt(i*2+j,m.scale(new T.Vector3(s,s,1)).setPosition(x,(z<0?2.6:-.4)+s*.52,z+j*.02));}});
  c.scene.add(wood);
}
})();
