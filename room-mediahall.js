/* Central Library, public part of the 1F SNU Commons. 1 m per unit.
   Enter Gate 1 facing inward (-z), turn right into the installation.
   The 2024 plan establishes the entrance and 7.5 m column grid.
   https://designcampus.snu.ac.kr/competition/snu62/
   https://www.snu.ac.kr/about/president/news?bbsidx=152994&md=v
   https://www.snu.ac.kr/snunow/press?bbsidx=153130&md=v
   https://www.snu.ac.kr/brochure/slide/6.jpg
   This is a playable interpretation of the as-built photos, not a survey.
   Wing choice, screen edges, movable seats and finishes are estimates.
   Only the entrance, link and exhibition bay are accessible here. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-mediahall"])return;
const {L}=PlayKit,pi=Math.PI,H=3.62;
const left=-3.75,right=26.25,back=-11.95;
const x0=4.125,x1=25.875,front=-.235,far=-10.532,near=-6.568;
const a=front-far,b=x1-x0,d=front-near,wrap=a+b+d,height=3.148;
Rooms.register("gw-mediahall",{
  dong:"62",floor:1,batch:true,first:true,icon:"🌙",
  n:L("지식문화의 전당","SNU Commons"),
  sub:L("본관 1층, 미디어월","Main Library 1F, media wall"),
  bounds:{x0:left,x1:right,z0:back,z1:0},h:H,far:38,bg:0x070913,
  spawn:{x:0,z:-2.269,cam:0,pitch:.016},
  cams:[
    {id:"hall",n:L("미디어월","Media wall"),walk:"show",yaw:-2.165,pitch:.042},
    {id:"seat",n:L("앉아서 보기","Take a seat"),pos:[16.96,1.156,-6.342],look:[14.626,1.455,-.23],
      viewSpot:()=>"show"},
    {id:"end",n:L("건너편","Far side"),walk:"end",yaw:2.27,pitch:.055},
    {id:"study",n:L("열람실","Reading room"),walk:"study",yaw:0,pitch:.035},
    {id:"archive",n:L("4층 전시실","Exhibits on 4F"),walk:"archive",yaw:0,pitch:.035},
    {id:"exit",n:L("밖으로 나가기","Go outside"),walk:"exit",yaw:pi,pitch:.036}
  ],
  build
});
function build(c){
  const {TH:T,scene,mat,tex,box,cyl,panel,spot,solid,partition,low}=c;
  const no={cast:false},sides=[-1,1];
  const basic=(color,map=null,opts)=>new T.MeshBasicMaterial({color,map,toneMapped:false,...opts});
  const steel=mat(0xc7c9cb,.41,{metalness:.23}),wall=mat(0x53545b);
  const grey=mat(0x34353d),rim=mat(0x1b1b22),coal=mat(0x12131a);
  const black=basic(0x090911),light=basic(0xfff7df),green=basic(0x5efabb);
  const pane=basic(0xa7f3fb,null,{transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide});
  const twill=mat(0x5e5052),blue=mat(0x353649),linen=mat(0x736864);
  const sky=new T.HemisphereLight(0xfffcf6,0x8e9cac,1.375),key=new T.DirectionalLight(0xd3e9ff,1.31);
  key.position.set(-3,5,-1);scene.add(key,sky);
  const lightWash=new T.DirectionalLight(0xa080ff,1.24);
  lightWash.position.set(.3,.53,1.92);scene.add(lightWash);
  const visit=c.visitData;
  const shadow=[];
  function block(x,z,w,h,heavy=false){
    (heavy?partition:solid)(x-w/2,x+w/2,z-h/2,z+h/2);
    shadow.push([x,z,w+.38,h+.31]);
  }
  // A single unwrapped drawing covers the two corners without a seam.
  // The three studies are made for the game. No exhibit photographs, video,
  // clock, network or additional render pass are used.
  function paint(g,w,h,index){
    let seed=13675+index*719;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const tau=pi*2,ink=index===1,fall=index===2,W=wrap/height*320;
    g.save();g.scale(w/W,h/320);
    function sky(a,b,d,stops){
      const grad=g.createLinearGradient(0,a,0,b);
      stops.forEach(([y,col])=>grad.addColorStop(y,col));
      g.fillStyle=grad;g.fillRect(0,a,W,d);
    }
    function dot(x,y,r){
      g.beginPath();g.arc(x,y,r,0,tau);g.fill();
    }
    function mist(x,y,w,h,col){
      const a=g.createRadialGradient(0,0,0,0,0,1);
      a.addColorStop(0,col);a.addColorStop(1,col.slice(0,7)+"00");
      g.save();g.translate(x,y);g.scale(w,h);g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
    }
    function pin(x,y,n){
      g.beginPath();g.moveTo(x-n*2,y);g.lineTo(x+n*2,y);
      g.moveTo(x,y-n*3.3);g.lineTo(x,y+n*3.3);g.stroke();dot(x,y,n*.57);
    }
    function stars(n){
      g.fillStyle="#fffcd7";g.strokeStyle="#fff9dfb0";g.lineWidth=.68;
      for(let i=0;i<n;i++){
        const x=rnd()*W,y=rnd()*244,r=.41+1.04*Math.pow(rnd(),5);
        g.globalAlpha=.3+.69*rnd();
        if(i%57===0)pin(x,y,r*1.7);else dot(x,y,r);
      }
      g.globalAlpha=1;
    }
    if(index===0){
      // Jahayeon at dusk. The central opening in the ridge reflects the moon.
      const shore=210,mx=W*.537;
      sky(0,320,320,[[0,"#0c1d51"],[.31,"#3f58b0"],[.52,"#ed94a1"],[.69,"#feb681"],[1,"#14315f"]]);
      for(const x of [.064,.24,.63,.88])mist(x*W,56,496,166,"#16d0caaf");
      mist(mx,127,309,213,"#ffb575ae");
      for(let j=0;j<15;j++){
        const x=W*rnd(),y=59+96*rnd();
        mist(x,y,96+rnd()*320,3+rnd()*16,"#ffb9c860");
      }
      stars(1015);
      mist(mx,97,98,92,"#fff5b6c9");g.fillStyle="#fffddc";dot(mx,97,37);
      for(let i=0;i<5;i++){
        const y=x=>Math.min(shore,127+17*i+
          (22*Math.sin(x*.012+i*.38)+14*Math.sin(x*.023+i*1.15)+6*Math.sin(x*.049+i*2.4)+
            2*Math.sin(x*.172+i*3)-29*Math.cos(x*.0063+i*.23))*(1-.83*Math.exp(-Math.pow((x-mx)/166,2)))+
            26*Math.exp(-Math.pow((x-mx)/132,2)));
        g.fillStyle=["#ae6d9a","#775f9d","#415689","#244877","#102c57"][i];
        g.beginPath();g.moveTo(0,shore+1);
        for(let x=0;x<W+4;x+=3)g.lineTo(x,y(x)+rnd()*2.3);
        g.lineTo(W,shore+1);g.closePath();g.fill();
        if(i===3){
          g.fillStyle="#172e53";
          for(let x=0;x<W;x+=3)dot(x,y(x)+5,2+3*rnd());
        }
      }
      // Pin lights in the lower campus, broken up in the water below.
      for(let j=0;j<28;j++){
        const x=rnd()*W,y=194+rnd()*13;
        if(Math.abs(x-mx)<160)continue;
        for(let i=0;i<11;i++){
          g.fillStyle=rnd()<.68?"#ffd287":"#c0ffd8";
          g.fillRect(x+i*5,y+Math.floor(rnd()*2)*4,1+rnd()*3,1.6);
        }
        mist(x+24,y,67,17,"#ffbd5e36");
      }
      sky(shore,320,111,[[0,"#6390ce"],[.48,"#206695"],[1,"#0a2346"]]);
      mist(mx,215,271,92,"#feb776e8");
      for(let i=0;i<2260;i++){
        const s=rnd(),x=rnd()*W,y=shore+110*s;
        g.fillStyle=["#a4fff5a5","#0519366f","#ec8dad87","#f7c27b82"][i%4];
        g.fillRect(x,y,(1+s*14)*rnd()*2,.68+1.31*s);
      }
      for(let i=0;i<156;i++){
        const s=rnd(),x=mx+(rnd()-.5)*(.29+s)*114;
        g.fillStyle=s<.38?"#fff5ae":"#ffeb9cbd";g.fillRect(x,shore+107*s,2+rnd()*15,.65+rnd()*1.8);
      }
      for(let i=0;i<5;i++){
        const x=mx-187+31*i,y=76+i*i*1.36;
        g.strokeStyle="#31204e";g.lineWidth=1.6;
        g.beginPath();g.moveTo(x-8,y-5);g.quadraticCurveTo(x,y-2,x,y+2);
        g.quadraticCurveTo(x+5,y-5,x+11,y-6);g.stroke();
      }
      for(let j=0;j<21;j++){
        const x=W*rnd();if(Math.abs(x-mx)<275)continue;
        g.fillStyle="#082339";
        for(let i=0;i<23;i++){
          const xx=x+rnd()*81,high=15+rnd()*64,d=rnd()*36-18;
          g.beginPath();g.moveTo(xx,322);
          g.quadraticCurveTo(xx+d*.5,324-high*.66,xx+d,323-high);
          g.quadraticCurveTo(xx+d*.25,325-high*.66,xx-3,322);g.fill();
        }
      }
    }else{
      // Flow lines follow a long horizontal gesture. Ginkgo fans in one study,
      // cool shifting bands of light separated by fine contours in the other.
      sky(0,320,320,ink?[[0,"#040b31"],[.5,"#15276e"],[1,"#020e2b"]]:
        [[0,"#301649"],[.6,"#761747"],[1,"#171334"]]);
      for(let x=60;x<W;x+=468){
        mist(x,136+77*Math.sin(x*.03),456,243,ink?"#04aaca83":"#fa4e396d");
      }
      stars(1820);
      for(let i=0;i<(ink?128:43);i++){
        const a=i/(ink?127:42),p=a*2.24,b=a*2-1;
        g.lineWidth=i%13===0?2.27:i%4===0?1.13:.66;
        g.strokeStyle=ink?["#39ffd975","#6fcaf762","#a0fffbab","#d79affa8","#667ff588"][i%5]:
          ["#ffc96f9c","#fd559969","#e99e5b97","#ffe0a36e"][i%4];
        g.beginPath();
        for(let x=-10;x<W+20;x+=9){
          const y=164+(ink?69:21)*b+51*Math.sin(x*.006+p*.74)
            +47*Math.sin(x*.011-p*1.1)+26*Math.sin(x*.015+b*2.2)+12*Math.sin(x*.023+p);
          g.lineTo(x,y);
        }
        g.stroke();
      }
      if(fall){
        for(let j=0;j<288;j++){
          const x=rnd()*W,y=168+90*Math.sin(x*.006+2)+153*(rnd()-.5),s=3+39*Math.pow(rnd(),3);
          g.save();g.translate(x,y);g.rotate(tau*rnd());
          g.scale(s,s*(.33+.83*rnd()));
          g.fillStyle=["#f68443","#ffe67e","#ffbb2d","#efd49a","#ef6076","#ffefb2"][j%6];
          g.strokeStyle="#e89533";g.lineWidth=.027;
          g.beginPath();g.moveTo(0,.09);
          g.bezierCurveTo(-.16,-.38,-.77,-.18,-.87,-.57);
          g.quadraticCurveTo(-.52,-1.15,-.09,-1.05);g.lineTo(0,-.83);g.lineTo(.06,-1.04);
          g.quadraticCurveTo(.52,-1.11,.91,-.45);
          g.bezierCurveTo(.73,-.13,.27,-.2,0,.09);g.fill();
          g.beginPath();g.moveTo(0,.59);g.quadraticCurveTo(.09,.35,0,.04);g.stroke();
          if(s>13)for(let i=-3;i<=3;i++){
            g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.15*i,-.55,.233*i,-.94+.038*i*i);g.stroke();
          }
          g.restore();
        }
      }
      g.fillStyle="#ffffdf";g.strokeStyle="#ffffffda";g.lineWidth=.62;
      for(let j=0;j<90;j++){
        const x=rnd()*W,y=153+72*Math.sin(x*.006+.97)+(rnd()-.5)*93;
        mist(x,y,23,23,ink?"#7aeeff94":"#ffe17681");pin(x,y,1.6);
      }
    }
    g.restore();
  }
  const names=[L("자하연, 저녁","Jahayeon at dusk"),L("관악의 능선","Contours of Gwanak"),
    L("은행잎이 뜨는 날","Ginkgo in the air")];
  const colors=[0xcb96ca,0x62cffa,0xff9667];
  const art=tex(low?1792:3072,low?160:256,()=>{});
  const reflection=tex(low?192:384,low?16:32,()=>{});
  function exhibit(i){
    const panel=art.image,small=reflection.image;
    paint(panel.getContext("2d"),panel.width,panel.height,i);
    const g=small.getContext("2d");
    g.drawImage(panel,0,0,small.width,small.height);
    art.needsUpdate=reflection.needsUpdate=true;
    lightWash.color.set(colors[i]);
    visit.mediaIndex=i;
    return names[i];
  }
  exhibit(visit.mediaIndex??0);
  // The same coordinates drive the wall and a low-resolution virtual image
  // below the floor. The reflected perspective follows the camera for free.
  const points=[[x1,far],[x1,front],[x0,front],[x0,near]];
  const coords=[],uv=[],order=[],offsets=[0,a,a+b,wrap];
  for(let i=0;i<4;i++){
    const u=offsets[i]/wrap,p=i*2;
    for(let j=0;j<2;j++){
      coords.push(points[i][0],.045+height*j,points[i][1]);
      uv.push(u,j);
    }
    if(i<3)order.push(p,p+2,p+1,p+1,p+2,p+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(coords,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(order);
  geo.computeBoundingSphere();
  const face=c.add(new T.Mesh(geo,basic(0xffffff,art)),0,0,0,no);
  face.name="commons-media-wall";
  const virtual=c.add(new T.Mesh(geo,basic(0xffffff,reflection)),0,0,0,no);
  virtual.name="commons-media-reflection";virtual.scale.y=-1;
  // Both consoles switch the same picture. Keep the choice through floor transfers.
  const next=()=>exhibit((visit.mediaIndex+1)%names.length);
  const signal=basic(0xffffff,tex(224,128,(g,w,h)=>{
    g.fillStyle="#102238";g.fillRect(0,0,w,h);
    g.fillStyle="#e8fbff";g.font="bold 21px sans-serif";g.fillText("SNU  COMMONS",14,27);
    g.fillStyle="#96edef";g.beginPath();g.arc(113,79,31,0,2*pi);g.fill();
    g.fillStyle="#0f2445";g.beginPath();g.moveTo(104,64);g.lineTo(104,93);g.lineTo(129,79);g.fill();
  }));
  function consoleAt(id,x,z,k,n){
    const cx=x-1.042*k,cz=z-.827;
    box(.425,.079,.393,steel,cx,.041,cz,no);
    box(.107,.93,.158,grey,cx,.522,cz,no);
    const pitch=-.73,rot=k*.804;
    const tray=c.group(cx,1.054,cz,rot);
    tray.rotation.order="YXZ";tray.rotation.x=pitch;
    box(.61,.402,.062,rim,0,0,0,{to:tray,cast:false});
    panel(.538,.312,signal,0,0,.033,{to:tray});
    block(cx,cz,.58,.42);
    spot({id,x,z,r:1.29,n,pick:[cx,1.034,cz,.737,.66,.56],fn:next});
  }
  consoleAt("show",5.89,-5.217,1,L("다음 작품 보기","Show next work"));
  consoleAt("end",23.861,-6.414,-1,L("작품 바꾸기","Change the artwork"));
  // The lobby's warm diffuse downlights and the reflections on the gates
  // are painted into small reusable textures. They add no dynamic lights.
  const lobbyLeft=-3.75,lights=[-2.55,0,2.55];
  function wash(g,x,y,rx,ry,color){
    g.save();g.translate(x,y);g.scale(rx,ry);
    const grad=g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+"00");
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  }
  function brush(g,w,h){
    const gradient=g.createLinearGradient(0,0,w,-.11*h);
    for(const [u,v] of [[0,"#596368"],[.243,"#929b9d"],[.38,"#7f8588"],[.472,"#71767a"],
      [.53,"#9c9ea1"],[.593,"#b0b2b1"],[.712,"#a2a6a4"],[.846,"#737d81"],[1,"#484e56"]]){
      gradient.addColorStop(u,v);
    }
    g.fillStyle=gradient;g.fillRect(0,0,w,h);
    for(let i=0;i<h;i++){
      g.fillStyle=i%3?"#27292f13":"#fffdf319";g.fillRect(0,i,w,.6);
    }
    wash(g,w*.53,h*.16,w*.91,h*.5,"#ffecd35d");
    g.fillStyle="#191d25";g.fillRect(0,h-6,w,6);
  }
  const brushed=basic(0xefeded,tex(88,156,brush));
  const granite=basic(0xf6f6ff,tex(192,128,(g,w,h)=>{
    g.fillStyle="#373940";g.fillRect(0,0,w,h);
    wash(g,w*.51,-.07*h,w*.73,h*1.24,"#98958f54");
    for(let i=0;i<4931;i++){
      g.fillStyle=i%7<3?"#1b1d2952":"#ddd9c130";
      g.fillRect((71*i+i%23)%w,(i*19+i%11)%h,.64+i%4*.104,.7);
    }
    g.fillStyle="#181b27";g.fillRect(0,h-1,w,1);
  }));
  const soffit=basic(0xf8f7ff,tex(192,304,(g,w,h)=>{
    g.scale(w/7.5,h/-back);g.translate(-lobbyLeft,0);
    g.fillStyle="#878586";g.fillRect(lobbyLeft,0,7.5,-back);
    for(const x of lights)for(let z=-1;z>back;z-=2.35){
      wash(g,x,-z,2.02,2.13,"#fff0d982");
      wash(g,x,-z,.49,.493,"#fff8db77");
    }
  }));
  // Gate 1. A dark stone vestibule with open security lanes, a pale lid
  // and a view towards the column line. There is no turnstile across a lane.
  const vestibule=-lobbyLeft;
  panel(vestibule*2,-back,soffit,0,2.789,back/2,{rx:pi/2});
  for(const x of lights)for(let z=-1;z>back;z-=2.35){
    cyl(.133,.133,.019,steel,x,2.777,z,no);
    cyl(.102,.102,.029,light,x,2.775,z,no);
  }
  for(const m of [1,-1]){
    for(let j=0;j<4;j++){
      const z=-1.186-j*2.96;
      if(m>0&&j>1)continue;
      box(.181,H,2.96,grey,m*vestibule,H/2,z,no);
      for(let k=0;k<3;k++)box(.074,.888,2.935,granite,m*(vestibule-.107),.489+k*.906,z,no);
      box(.043,.083,2.957,steel,m*(vestibule-.166),.106,z,no);
    }
    const x=m*2.465;
    box(2.563,2.693,.103,grey,x,1.347,-.075,no);
    box(2.535,1.886,.063,granite,x,1.439,-.207,no);
    box(.101,2.652,.166,steel,m*1.245,1.327,-.15,no);
  }
  block(3.75,-3.196,.33,6.424,true);
  panel(2.41,2.566,light,0,1.33,-.035,{ry:pi});
  const outdoor=tex(512,296,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,"#98b9d3");sky.addColorStop(.464,"#e9f4ff");
    sky.addColorStop(.48,"#9eb698");sky.addColorStop(.679,"#7a8c7c");
    sky.addColorStop(.682,"#afafa9");sky.addColorStop(1,"#e9dfd4");
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    g.fillStyle="#606d6c";g.beginPath();g.moveTo(0,129);
    for(let x=0;x<=w;x+=4)g.lineTo(x,96+16*Math.sin(x*.013)+8*Math.cos(x*.05)+2*Math.sin(x*2));
    g.lineTo(w,162);g.lineTo(0,162);g.fill();
    g.fillStyle="#dfdbd3";g.fillRect(66,105,380,69);
    for(let j=0;j<3;j++)for(let i=0;i<46;i++){
      g.fillStyle=i%11<3?"#5d6e70":"#445260";g.fillRect(74+i*8,112+j*17,6,13);
    }
    g.fillStyle="#555e60";g.fillRect(117,160,68,21);
    g.fillStyle="#eae1cf";g.fillRect(137,161,22,21);
    for(let i=0;i<60;i++){
      const x=i*9;
      if(x>118&&x<212)continue;
      g.fillStyle=["#3e6462","#667a58","#6e8e59","#4e7353"][i%4];
      g.beginPath();g.arc(x,166+17*Math.sin(3.6*i),11+7*Math.cos(4.4*i),0,2*pi);g.fill();
    }
    g.fillStyle="#efeee4";g.fillRect(0,195,w,9);
    g.globalAlpha=.268;g.fillStyle="#9db8bf";g.fillRect(0,0,w,h);
  });
  panel(2.386,2.532,basic(0xffffff,outdoor),0,1.322,-.049,{ry:pi});
  for(const s of sides){
    box(.038,2.628,.142,steel,.029*s,1.323,-.106,no);
    box(.056,.662,.082,steel,.182*s,1.13,-.255,no);
    box(1.186,.104,.028,steel,.609*s,1.176,-.114,no);
  }
  function sign(x,y,z,w,h,ry,t,caption,ink="#eef9ff"){
    const map=tex(416,108,(g,w,h)=>{
      g.fillStyle="#232935";g.fillRect(0,0,w,h);
      g.fillStyle=ink;g.textAlign="center";
      g.font="bold 37px sans-serif";g.fillText(t,w/2,51,w-26);
      g.font="19px sans-serif";g.fillText(caption,w/2,87,w-26);
    });
    panel(w,h,basic(0xffffff,map),x,y,z,{ry});
  }
  sign(-3.568,1.582,-1.856,2.387,.61,pi/2,"SNU COMMONS",L("중앙도서관","MAIN LIBRARY"));
  sign(0,2.511,-.254,1.97,.406,pi,L("나가는 곳","Way out"),"GATE   1");
  spot({id:"exit",x:0,z:-.898,r:.815,n:L("밖으로 나가기","Go outside"),
    pick:[0,1.264,-.185,2.43,2.636,.185],fn(){Rooms.close();return false;}});
  for(let j=0;j<6;j++){
    const x=(j-2.5)*1.184,z=-4.695;
    block(x,z,.251,1.49);
    box(.251,.839,1.486,brushed,x,.423,z,no);
    box(.264,.109,1.521,rim,x,.881,z,no);
    box(.135,.013,.189,green,x,.941,z+.524,no);
    box(.183,.154,.022,coal,x,.795,z+.75,no);
    for(const m of sides){
      box(.062,.018,.025,green,x+.019*m,.807,z+.766,{rz:-m*.75,cast:false});
      box(.049,.015,.025,green,x+.018*m,.779,z+.766,{rz:-m*.75,cast:false});
    }
    box(.063,.348,.782,pane,x,1.084,z,no);
    box(.043,.101,1.492,rim,x,.053,z,no);
  }
  partition(left,right,back,back+.227);
  box(right-left,H,.227,wall,(left+right)/2,H/2,back+.105,no);
  function stop(x,id,title,floor,room){
    const z=back+.291;
    box(2.307,2.555,.16,rim,x,1.281,z,no);
    for(const s of sides){
      box(1.046,2.348,.041,steel,x+s*.536,1.183,z+.101,no);
      box(.991,2.303,.027,brushed,x+s*.538,1.184,z+.127,no);
      box(.058,.71,.106,steel,x+s*.16,1.035,z+.19,no);
    }
    sign(x,2.439,z+.228,1.887,.483,0,title,floor);
    spot({id,x,z:z+1.566,r:.982,n:title,pick:[x,1.31,z+.223,2.254,2.585,.238],
      fn(){IndoorAccess.goFloor(c.def.id,room);return false;}});
  }
  stop(-1.68,"study",L("본관 열람실","Reading room"),"MAIN LIBRARY","gw-library");
  stop(1.68,"archive",L("4층 전시실","Exhibits on 4F"),"HERITAGE LIBRARY","gw-heritage");
  sign(.04,2.439,-7.116,2.186,.523,0,L("미디어월   →","Media wall   →"),"SNU COMMONS","#a6e8f0");
  box(2.193,.543,.089,grey,.04,2.439,-7.182,no);
  // Narrow slats, exposed grid and cylindrical spot housings. Keep an
  // unobstructed east-west route behind the columns at 7.5 m centres.
  const span=right-3.75,middle=(3.75+right)/2;
  box(span,.084,-back,black,middle,H,back/2,no);
  box(.168,H,-back,coal,right-.068,H/2,back/2,no);
  box(.168,H,-back,grey,left+.042,H/2,back/2,no);
  box(span,H,.089,rim,middle,H/2,-.061,no);
  box(.135,H,6.48,rim,x0-.096,H/2,-3.32,no);
  partition(x1,right,far,0);
  partition(3.76,x1,front,0);
  partition(3.75,x0,near,0);
  for(let i=0;i<4;i++){
    const x=3.75+7.5*i,z=-7.05;
    box(.826,H,.837,grey,x,H/2,z,no);
    box(.751,3.16,.855,wall,x,1.633,z,no);
    box(.843,.158,.874,rim,x,.085,z,no);
    box(.851,.026,.881,steel,x,.179,z,no);
    block(x,z,.853,.867,true);
  }
  for(let i=0;i<24;i++){
    const x=4.176+i*.933;
    box(.037,.073,-back,rim,x,3.484,back/2,no);
    box(.033,H,.052,rim,x,H/2,back+.255,no);
  }
  for(let i=0;i<14;i++){
    const z=-.442-.862*i;
    box(span,.048,.053,grey,middle,3.43,z,no);
    if(i%3===1)box(span,.093,.212,coal,middle,3.54,z-.238,no);
    if(i%3)continue;
    for(let j=0;j<9;j++){
      const x=4.852+j*2.49;
      cyl(.099,.099,.212,coal,x,3.322,z,no);
      cyl(.061,.061,.018,(i+j)%4===1?light:grey,x,3.207,z,no);
      if((i+j)%4===0)box(.838,.028,.552,grey,x+.613,3.478,z+.436,no);
    }
  }
  for(let j=0;j<2;j++){
    const x=10.535+8.64*j;
    box(5.352,.406,.074,black,x,2.511,back+.309,no);
    sign(x,2.511,back+.356,1.781,.397,0,L("←    나가는 곳","←    Way out"),"GATE   1");
    for(const s of sides)box(1.403,.021,.018,steel,x+s*1.724,2.505,back+.354,no);
  }
  const seats=[
    [7.357,-4.246,0],[8.602,-5.314,1],[8.89,-3.901,2],[9.982,-4.989,1],
    [12.36,-3.92,0],[13.664,-4.916,2],[14.966,-5.891,1],
    [16.959,-6.342,2],[17.152,-4.988,1],[18.65,-4.554,0],
    [20.33,-5.371,1],[21.804,-4.561,2],[22.891,-3.898,0],[22.304,-5.857,1]
  ];
  for(const [x,z,k] of seats){
    const m=[blue,twill,linen][k];
    if(!k){
      box(.438,.061,.438,coal,x,.035,z,no);
      box(.493,.381,.493,m,x,.238,z,no);
      box(.486,.022,.486,m,x,.435,z,no);
      block(x,z,.496,.496);
    }else{
      const r=k===1?.417:.398;
      cyl(r-.055,r-.055,.054,rim,x,.027,z,no);
      cyl(r,r,.34,m,x,.211,z,no);
      cyl(r-.012,r,.045,m,x,.401,z,no);
      cyl(r-.04,r-.012,.026,m,x,.436,z,no);
      block(x,z,r*1.889,r*1.889);
    }
  }
  // Translucent stone over the virtual screen. Bake contacts once. A thin
  // bright edge follows the actual joints, the nearby seats anchor the wash.
  const W=right-left,D=-back;
  function floor(g,w,h){
    const sx=w/W,sz=h/D;
    g.save();g.scale(sx,sz);g.translate(-left,-back);
    g.fillStyle="#232128d8";g.fillRect(left,back,W,D);
    for(let i=0;i<50;i++)for(let j=0;j<20;j++){
      const x=left+i*.6,z=j*-.6;
      g.fillStyle=["#a49a930d","#7166770d","#0000030d","#170c260f","#464a5d14"][(i*3+j*14+i*j)%5];
      g.fillRect(x,z-.604,.601,.602);
      g.fillStyle="#090a1339";g.fillRect(x,z-.6,.012,.6);g.fillRect(x,z-.01,.6,.01);
    }
    for(const x of lights)for(let z=-1;z>back;z-=2.35){
      wash(g,x,z,2.18,2.59,"#e3dfd961");wash(g,x,z,.574,.802,"#ffefde21");
    }
    wash(g,0,.3,3.557,4.94,"#f5fcffcd");
    const grad=g.createLinearGradient(left,0,7,0);
    grad.addColorStop(0,"#60636afa");grad.addColorStop(.691,"#69697338");grad.addColorStop(1,"#16142000");
    g.fillStyle=grad;g.fillRect(left,back,11,D);
    for(const z of [-3.575,-5.849])for(let j=0;j<22;j++){
      const x=-3.29+.292*j;
      g.fillStyle="#d1a149";g.fillRect(x,z,.281,.279);
      g.fillStyle="#efc067";
      for(let k=0;k<5;k++)g.fillRect(x+.022+k*.051,z+.019,.028,.23);
    }
    function shade(x,z,w,h,dark){
      g.save();g.translate(x,z);g.scale(w,h);
      const t=g.createRadialGradient(0,0,.08,0,0,1);
      t.addColorStop(0,dark?"#080610e9":"#16121c81");t.addColorStop(.6,"#09070b25");t.addColorStop(1,"#09070b00");
      g.fillStyle=t;g.fillRect(-1,-1,2,2);g.restore();
    }
    for(const [x,z,u,v] of shadow){
      shade(x,z-.122,u*.857,v*.956,true);
      shade(x,z-.271,u*1.31,v*1.431,false);
    }
    g.restore();
  }
  const pavement=tex(low?1024:2048,low?416:832,floor);
  const tile=panel(W,D,basic(0xffffff,pavement,{transparent:true,depthWrite:true}),(left+right)/2,0,back/2,{rx:-pi/2});
  tile.renderOrder=-1;
  c.floor(tile);
}
})();
