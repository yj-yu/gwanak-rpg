/* Central Library, public part of the 1F SNU Commons. 1 m per unit.
   Enter Gate 1 facing inward (-z), turn right into the installation.
   The 2024 plan establishes the entrance and 7.5 m column grid.
   https://designcampus.snu.ac.kr/competition/snu62/
   https://www.snu.ac.kr/about/president/news?bbsidx=152994&md=v
   https://www.snu.ac.kr/snunow/press?bbsidx=153130&md=v
   https://www.snu.ac.kr/brochure/slide/6.jpg
   This is a playable interpretation of the as-built photos, not a survey.
   Wing choice, screen edges, movable seats and finishes are estimates.
   Only the entrance, link and exhibition bay are accessible here.
   부품은 indoor-fix, indoor-door, indoor-floor, in-lib. 빛은 room-light/gw-mediahall 에 굽는다.
   화면은 c.window 로 빛을 내고, 바닥의 비친 화면은 바닥 아래에 뒤집어 놓은 같은 판이다. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-mediahall"])return;
const {L}=PlayKit,pi=Math.PI,H=3.62,base=typeof document==="undefined"?"":document.currentScript?.src||location.href;
const left=-3.75,right=26.25,back=-11.95;
const x0=4.125,x1=25.875,front=-.235,far=-10.532,near=-6.568;
const a=front-far,b=x1-x0,d=front-near,wrap=a+b+d,height=3.148;
Rooms.register("gw-mediahall",{
  dong:"62",floor:1,batch:true,first:true,icon:"🌙",
  n:L("지식문화의 전당","SNU Commons"),
  sub:L("본관 1층, 미디어월","Main Library 1F, media wall"),
  bounds:{x0:left,x1:right,z0:back,z1:0},h:H,far:38,bg:0x070913,bright:.62,
  kits:["indoor-fix","indoor-door","indoor-floor","in-lib"],bake:{env:[11,1.5,-5.2]},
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
function* build(c){
  const {TH:T,scene,mat,tex,box,cyl,panel,spot,solid,partition,low}=c;
  const no={cast:false},sides=[-1,1],surf=c.surf;
  const basic=(color,map=null,opts)=>new T.MeshBasicMaterial({color,map,toneMapped:false,...opts});
  const flat=m=>{m.userData.noBake=true;return m;};
  const steel=mat(0xb9bdc1,.36,{metalness:.55});
  const stone=surf("granite",{c:0x3f4148,tint:1,r:-.08}),dark=surf("paint",{c:0x2b2c33});
  const black=surf("paint",{c:0x0d0e12}),rim=mat(0x17181d,.5),lid=surf("paint",{c:0xc4c0ba});
  const visit=c.visitData;
  function block(x,z,w,h,heavy=false){(heavy?partition:solid)(x-w/2,x+w/2,z-h/2,z+h/2);}
  // A single unwrapped drawing covers the two corners without a seam.
  // The three studies are made for the game. No exhibit photographs, video,
  // clock, network or additional render pass are used.
  function* paint(g,w,h,index){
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
      yield;sky(0,320,320,[[0,"#0c1d51"],[.31,"#3f58b0"],[.52,"#ed94a1"],[.69,"#feb681"],[1,"#14315f"]]);
      for(const x of [.064,.24,.63,.88])mist(x*W,56,496,166,"#16d0caaf");
      mist(mx,127,309,213,"#ffb575ae");
      for(let j=0;j<15;j++){
        const x=W*rnd(),y=59+96*rnd();
        mist(x,y,96+rnd()*320,3+rnd()*16,"#ffb9c860");
      }
      yield;stars(1015);yield;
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
        yield;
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
      yield;
      sky(shore,320,111,[[0,"#6390ce"],[.48,"#206695"],[1,"#0a2346"]]);
      mist(mx,215,271,92,"#feb776e8");
      for(let i=0;i<2260;i++){
        const s=rnd(),x=rnd()*W,y=shore+110*s;
        g.fillStyle=["#a4fff5a5","#0519366f","#ec8dad87","#f7c27b82"][i%4];
        g.fillRect(x,y,(1+s*14)*rnd()*2,.68+1.31*s);
      }
      yield;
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
        if(j%5===4)yield;
      }
    }else{
      // Flow lines follow a long horizontal gesture. Ginkgo fans in one study,
      // cool shifting bands of light separated by fine contours in the other.
      sky(0,320,320,ink?[[0,"#040b31"],[.5,"#15276e"],[1,"#020e2b"]]:
        [[0,"#301649"],[.6,"#761747"],[1,"#171334"]]);
      for(let x=60;x<W;x+=468){
        mist(x,136+77*Math.sin(x*.03),456,243,ink?"#04aaca83":"#fa4e396d");
      }
      yield;stars(1820);yield;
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
        if(i%6===5)yield;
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
          if(j%48===47)yield;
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
  const glow=basic(0xffffff,tex(64,64,(g,w,h)=>{
    const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"#ffffff");q.addColorStop(.34,"#6f6f6f");q.addColorStop(1,"#000000");
    g.fillStyle=q;g.fillRect(0,0,w,h);
  }),{transparent:true,opacity:.17,blending:T.AdditiveBlending,depthWrite:false});
  // 그림은 뒤판에 여러 프레임에 나눠 그리고, 다 되면 한 번에 화면으로 옮긴다
  const sheet=tex(low?1792:3072,low?160:256,()=>{}).image;
  let turn=0;
  function show(i){
    const small=reflection.image;
    art.image.getContext("2d").drawImage(sheet,0,0);
    small.getContext("2d").drawImage(sheet,0,0,small.width,small.height);
    glow.color.set(colors[i]);art.needsUpdate=reflection.needsUpdate=true;
  }
  function exhibit(i){
    const job=paint(sheet.getContext("2d"),sheet.width,sheet.height,i),mine=++turn;
    visit.mediaIndex=i;
    const step=()=>{
      if(mine!==turn)return;
      const t=performance.now();let s;
      do s=job.next();while(!s.done&&performance.now()-t<6);
      if(s.done)show(i);else requestAnimationFrame(step);
    };
    if(typeof requestAnimationFrame==="function")requestAnimationFrame(step);else{while(!job.next().done);show(i);}
    return names[i];
  }
  const first=visit.mediaIndex??0;visit.mediaIndex=first;
  yield* paint(sheet.getContext("2d"),sheet.width,sheet.height,first);
  show(first);yield;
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
  const face=flat(c.add(new T.Mesh(geo,basic(0xffffff,art)),0,0,0,no));
  face.name="commons-media-wall";
  const virtual=flat(c.add(new T.Mesh(geo,basic(0xffffff,reflection)),0,0,0,no));
  virtual.name="commons-media-reflection";virtual.scale.y=-1;
  // 화면이 내는 빛. 넓은 화면을 2m 남짓한 조각으로 나눠 적는다(한 덩어리면 구운 빛에 얼룩이 생긴다)
  const mid=.045+height/2,cell=(n,f)=>{for(let i=0;i<n;i++)f((i+.5)/n);};
  cell(10,t=>c.window(x0+b*t,mid,front-.02,b/10,height,{ry:pi,sky:.075}));
  cell(5,t=>c.window(x1-.02,mid,far+a*t,a/5,height,{ry:-pi/2,sky:.075}));
  cell(3,t=>c.window(x0+.02,mid,near+d*t,d/3,height,{ry:pi/2,sky:.075}));
  // 화면 앞 바닥에 번지는 그림 빛
  const spill=(x,z,w,ry)=>{const m=flat(panel(w,2.6,glow,x,.006,z,{rx:-pi/2}));m.rotation.order="YXZ";m.rotation.y=ry;m.renderOrder=1;};
  spill((x0+x1)/2,front-1.3,b-.1,pi);spill(x1-1.3,(far+front)/2,a-.1,pi/2);spill(x0+1.3,(near+front)/2,d-.1,-pi/2);

  // ── 글자판 한 장: 안내 여섯, 화면대 그림 ──
  const label=[["SNU COMMONS",L("중앙도서관","Main Library")],[L("나가는 곳","Way out"),"GATE   1"],[L("본관 열람실","Reading room"),"MAIN LIBRARY"],
    [L("4층 전시실","Exhibits on 4F"),"HERITAGE LIBRARY"],[L("미디어월   →","Media wall   →"),"SNU COMMONS"],[L("←    나가는 곳","←    Way out"),"GATE   1"]];
  const board=tex(1024,512,(g,w,h)=>{
    g.fillStyle="#1e232d";g.fillRect(0,0,w,h);g.textAlign="center";
    label.forEach(([t,s],i)=>{
      const x=(i%2)*448,y=(i>>1)*120;
      g.fillStyle="#232935";g.fillRect(x,y,448,120);
      g.fillStyle=i===4?"#a6e8f0":"#eef9ff";g.font="bold 40px sans-serif";g.fillText(t,x+224,y+57,420);
      g.font="21px sans-serif";g.fillText(s,x+224,y+95,420);
    });
    g.save();g.translate(0,368);g.fillStyle="#102238";g.fillRect(0,0,224,130);
    g.textAlign="left";g.fillStyle="#e8fbff";g.font="bold 21px sans-serif";g.fillText("SNU  COMMONS",14,27);
    g.fillStyle="#96edef";g.beginPath();g.arc(113,79,31,0,2*pi);g.fill();
    g.fillStyle="#0f2445";g.beginPath();g.moveTo(104,64);g.lineTo(104,93);g.lineTo(129,79);g.fill();g.restore();
  });
  const print=basic(0xe9edf2,board),cards=[];
  function card(i,x,y,z,w,h,o={}){
    const g=new T.PlaneGeometry(w,h),q=g.attributes.uv,[u,v,s,t]=i<0?[0,368,224,130]:[(i%2)*448,(i>>1)*120,448,120];
    for(let k=0;k<4;k++)q.setXY(k,(u+q.getX(k)*s)/1024,1-(v+(1-q.getY(k))*t)/512);
    const m=flat(new T.Mesh(g,print));m.position.set(x,y,z);m.rotation.set(o.rx||0,o.ry||0,0,"YXZ");m.updateMatrix();g.applyMatrix4(m.matrix);cards.push(g);
  }
  // Both consoles switch the same picture. Keep the choice through floor transfers.
  const next=()=>exhibit((visit.mediaIndex+1)%names.length);
  function consoleAt(id,x,z,k,n){
    const cx=x-1.042*k,cz=z-.827,rot=k*.804;
    c.part("mh-console",cx,0,cz,{yaw:rot,age:.05});
    const nx=Math.sin(rot),nz=Math.cos(rot),up=.0335;
    card(-1,cx+nx*up*Math.cos(.73),1.054+up*Math.sin(.73),cz+nz*up*Math.cos(.73),.538,.312,{rx:-.73,ry:rot});
    block(cx,cz,.58,.42);
    spot({id,x,z,r:1.29,n,pick:[cx,1.034,cz,.737,.66,.56],fn:next});
  }
  consoleAt("show",5.89,-5.217,1,L("다음 작품 보기","Show next work"));
  consoleAt("end",23.861,-6.414,-1,L("작품 바꾸기","Change the artwork"));

  // ── 1번 출입구 ── 짙은 돌벽, 환한 낮은 천장, 열려 있는 출입 게이트
  const hall=3.75,low_=2.789,lights=[-2.55,0,2.55];
  panel(hall*2,-back,lid,0,low_,back/2,{rx:pi/2});box(.12,H-low_,-back,dark,hall+.06,(H+low_)/2,back/2,no);
  for(const x of lights)for(let z=-1;z>back;z-=2.35){
    c.part("downlight",x,low_,z,{s:1.35,c:0xfff3de});c.lamp(x,low_-.012,z,.19,.19,{i:13,c:0xfff1dc});
  }
  for(const [x,z] of [[-1.3,-2.2],[1.3,-6.9],[-1.3,-9.2]])c.part("sprinkler",x,low_,z);
  c.part("smoke",1.3,low_,-3.4);c.part("smoke",-1.3,low_,-8);c.part("cctv-ceil",-2.9,low_,-6);c.part("speaker-ceil",1.3,low_,-9.2);c.part("speaker-ceil",-1.3,low_,-4.4);
  yield;
  for(const m of [1,-1])for(let j=0;j<4;j++){
    const z=-1.49-j*2.99;
    if(m>0&&j>1)continue;
    box(.181,H,2.99,dark,m*hall,H/2,z,no);
    for(let q=0;q<3;q++)box(.05,.916,2.975,stone,m*(hall-.115),.07+.46+q*.924,z,no);
    box(.06,.066,2.99,rim,m*(hall-.117),.033,z,no);
  }
  for(const m of [1,-1]){
    box(2.52,low_,.16,dark,m*2.47,low_/2,.02,no);box(2.42,2.66,.05,stone,m*2.44,1.40,-.085,no);
    box(.07,2.62,.16,steel,m*1.225,1.31,-.05,no);
  }
  box(2.52,.17,.16,steel,0,2.70,-.05,no);
  block(3.75,-3.196,.33,6.424,true);
  // 유리문 두 짝과 문밖
  for(const m of sides){
    c.part("leaf-glass",m*.595,.012,-.045,{size:[1.165,2.585,1]});
    c.part("pull-bar",m*.10,1.10,-.075,{yaw:pi,size:[.03,.9,1]});
  }
  const hour=window.PlayKit.hour?.()??12,light=Math.min(1,Math.max(0,Math.min((hour-5)/1.75,(19.6-hour)/2.05)));
  const day=new T.Color(0x1d2b47).lerp(new T.Color(0xffffff),light),street=basic(day);
  flat(panel(9.6,4.8,street,0,1.62,3.2,{ry:pi}));// 문밖은 광장 건너 행정관. 캠퍼스에서 이 문 앞을 찍은 그림이다
  if(base)new T.TextureLoader().load(new URL("tex/view/gate1.webp",base).href,t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;street.map=t;street.needsUpdate=true;},undefined,()=>{});
  flat(panel(9.6,3.2,basic(new T.Color(0xcfc9bd).multiply(day)),0,-.01,1.6,{rx:-pi/2}));
  c.window(0,1.33,-.10,2.3,2.5,{ry:pi,sky:.26});// 깊은 처마 안이라 하늘빛이 약하다
  c.part("exit-sign",0,2.50,-.14,{yaw:pi});
  card(0,-3.606,1.60,-1.856,2.30,.616,{ry:pi/2});box(.05,.70,2.40,rim,-3.632,1.60,-1.856,no);
  card(1,1.86,2.42,-.125,1.10,.295,{ry:pi});
  c.part("umb-bag",-2.7,0,-.42,{yaw:pi});solid(-3.0,-2.4,-.62,-.12);
  spot({id:"exit",x:0,z:-.898,r:.815,n:L("밖으로 나가기","Go outside"),
    pick:[0,1.264,-.185,2.43,2.636,.185],fn(){Rooms.close();return false;}});
  for(let j=0;j<6;j++){
    const x=(j-2.5)*1.184,z=-4.695;
    block(x,z,.251,1.49);c.part("gate-lane-open",x,0,z,{c:0x1fc268,s:[1.12,1,1.13],age:.05});
  }
  yield;
  // ── 뒷벽: 승강기 둘, 안내 ──
  partition(left,right,back,back+.227);
  box(right-left,H,.227,dark,(left+right)/2,H/2,back+.105,no);
  function stop(x,id,title,k,room){
    const z=back+.219;
    box(2.50,2.70,.05,stone,x,1.35,z+.02,no);
    c.part("elev-frame",x,0,z+.045,{size:[1.42,2.38,1]});
    for(const s of sides)c.part("elev-leaf",x+s*.31,.01,z+.06,{size:[.615,2.09,1]});
    c.part("elev-panel",x+.92,1.15,z+.05);
    card(k,x,2.555,z+.075,1.30,.348);
    spot({id,x,z:back+.291+1.566,r:.982,n:title,pick:[x,1.31,z+.15,2.254,2.585,.238],
      fn(){IndoorAccess.goFloor(c.def.id,room);return false;}});
  }
  stop(-1.68,"study",L("본관 열람실","Reading room"),2,"gw-library");
  stop(1.68,"archive",L("4층 전시실","Exhibits on 4F"),3,"gw-heritage");
  box(2.193,.56,.089,rim,.04,2.439,-7.182,no);card(4,.04,2.439,-7.135,2.05,.55);
  for(const x of [-1,1.08])c.part("light-wire",x,low_,-7.182,{size:[.05,.10,1]});
  // ── 전시 공간 ── 검은 천장 아래 가는 살과 원통 등, 7.5m 간격 기둥, 기둥 뒤로 트인 동서 통로
  const span=right-3.75,middle=(3.75+right)/2;
  box(span,.084,-back,black,middle,H+.02,back/2,no);
  box(.168,H,-back,dark,right-.068,H/2,back/2,no);
  box(span,H,.089,black,middle,H/2,-.061,no);
  box(.135,H,6.48,dark,x0-.096,H/2,-3.32,no);
  for(const [x,z,w,q] of [[(x0+x1)/2,front+.03,b+.12,0],[x1+.03,(far+front)/2,a+.12,1]]){// 화면의 검은 테
    for(const y of [.022,.045+height+.02])box(q?.05:w,.045,q?w:.05,rim,x,y,z,no);
  }
  partition(x1,right,far,0);
  partition(3.76,x1,front,0);
  partition(3.75,x0,near,0);
  for(let i=0;i<4;i++){
    const x=3.75+7.5*i,z=-7.05;
    c.part("column-wrap",x,0,z,{size:[.80,H,.80],c:0x4a4c54,age:.05});box(.845,.09,.845,rim,x,.045,z,no);
    block(x,z,.853,.867,true);
  }
  yield;
  for(let i=0;i<24;i++){
    const x=4.176+i*.933;
    box(.037,.073,-back,rim,x,3.484,back/2,no);
    box(.033,H,.052,rim,x,H/2,back+.255,no);
  }
  for(let i=0;i<14;i++){
    const z=-.442-.862*i;
    box(span,.048,.053,rim,middle,3.43,z,no);
    if(i%3===1)c.part("duct-rect",middle,3.56,z-.238,{size:[span-.6,.12,.34],c:0x1a1b20});
    if(i%3)continue;
    for(let j=0;j<9;j++){
      const x=4.852+j*2.49,on=(i+j)%3===1;
      c.part("mh-spot",x,3.45,z,{c:on?0xfff1d8:0x26272b});
      if(on)c.lamp(x,3.19,z,.07,.07,{i:95,c:0xfff0d8});
    }
  }
  for(let j=0;j<2;j++){
    const x=10.535+8.64*j;
    box(5.352,.406,.074,rim,x,2.511,back+.309,no);
    card(5,x,2.511,back+.349,1.48,.396);
    for(const s of sides)box(1.403,.021,.018,steel,x+s*1.724,2.505,back+.354,no);
  }
  c.part("hydrant-box",6.6,.95,back+.219,{c:0x33353c});c.part("extinguisher",7.35,0,back+.36);
  c.part("exit-hang",14.9,H-.12,-9.3,{yaw:pi/2,size:[.41,.62,1]});
  c.part("sign-stand",4.66,0,-7.86,{c:0x26282a,yaw:.35});solid(4.44,4.88,-8.04,-7.68);
  // ── 앉는 자리 ──
  const seats=[
    [7.357,-4.246,0],[8.602,-5.314,1],[8.89,-3.901,2],[9.982,-4.989,1],
    [12.36,-3.92,0],[13.664,-4.916,2],[14.966,-5.891,1],
    [16.959,-6.342,2],[17.152,-4.988,1],[18.65,-4.554,0],
    [20.33,-5.371,1],[21.804,-4.561,2],[22.891,-3.898,0],[22.304,-5.857,1]
  ],cloth=[0x353649,0x5e5052,0x736864];
  seats.forEach(([x,z,k],i)=>{
    if(!k){c.part("mh-cube",x,0,z,{c:cloth[0],yaw:i*.7,age:.06});block(x,z,.496,.496);}
    else{const r=k===1?.417:.398;c.part("mh-pouf",x,0,z,{c:cloth[k],yaw:i*1.3,s:[r/.417,1,r/.417],age:.06});block(x,z,r*1.889,r*1.889);}
  });
  // ── 바닥 ── 비치는 짙은 돌: 비스듬히 볼수록 아래의 뒤집힌 화면이 더 비친다
  const tile=surf("porcelain",{c:0x47464d,tint:1,r:-.14}),under=tile.onBeforeCompile,key=tile.customProgramCacheKey;
  tile.transparent=true;
  tile.onBeforeCompile=function(sh,r){under.call(this,sh,r);sh.fragmentShader=sh.fragmentShader.replace("#include <opaque_fragment>",
    "diffuseColor.a=mix(.96,.44,pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),3.));\n#include <opaque_fragment>");};
  tile.customProgramCacheKey=()=>key()+"|gloss";
  const ground=panel(right-left,-back,tile,(left+right)/2,0,back/2,{rx:-pi/2});
  ground.renderOrder=-1;c.floor(ground);
  // 바닥에 비친 낮은 천장과 문. 화면 비침과 같은 방법이다
  flat(panel(hall*2-.3,-back,basic(0x55524e),0,-low_,back/2,{rx:-pi/2}));
  const lamp=basic(0xfff1dc);for(const x of lights)for(let z=-1;z>back;z-=2.35)flat(cyl(.09,.09,.01,lamp,x,-low_+.01,z,{seg:12,cast:false}));
  flat(panel(2.3,2.6,basic(new T.Color(0xaeb8bd).multiply(day)),0,-1.3,-.06,{ry:pi}));
  const dots=surf("rubber",{c:0xc79a3c,tint:1,s:.38});// 노란 점자 블록
  for(const z of [-3.575,-5.849])for(let j=0;j<22;j++)box(.284,.006,.284,dots,-3.066+.292*j,.002,z,no);
  const all=merge(T,cards),m=flat(new T.Mesh(all,print));scene.add(m);for(const g of cards)g.dispose();
}
function merge(T,list){
  const p=[],n=[],u=[],i=[];
  for(const g of list){const o=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);u.push(...g.attributes.uv.array);for(const k of g.index.array)i.push(k+o);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("normal",new T.Float32BufferAttribute(n,3));g.setAttribute("uv",new T.Float32BufferAttribute(u,2));g.setIndex(i);return g;
}
})();
