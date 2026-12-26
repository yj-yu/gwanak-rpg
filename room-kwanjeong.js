/* 관정관(62-1동) 8층 8A열람실 '이성의 방'. 단위 m, +X 가 입구 쪽, -Z 가 관악산 쪽.
   728석, 가운데 통로, 가구와 천장, 창과 책장은 개관 사진에서, 방과 창 칸(1.25m)은 준공 단면과 외벽 모듈에서 읽었다.
     https://friends.snu.ac.kr/?mod=document&page_id=118&uid=786   https://friends.snu.ac.kr/?mod=document&page_id=118&uid=796
     https://lib.snu.ac.kr/about/floor-guide/central-lib-facility/kwanjeongbuilding/8f/
   줄 간격 2.5m, 책상 폭 1.4m, 책장이 꺾이는 자리는 사진 원근으로 셈한 어림이고 잰 값이 아니다(project/memory/gwanak-in-lib.md). 가방과 쪽지는 게임이 지어낸 것 */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-kwanjeong"])return;
const K=window.PlayKit,{L}=K;
const X=46.25,Z=14.375,H=4.5,pi=Math.PI,sides=[-1,1];
const rows=Array.from({length:16},(_,i)=>41.25-i*2.5).concat([-31.25,-33.75]);
const banks=[3.42,9.23],pitch=.91,deskW=5*pitch,top=.745;
const sill=Z-.985,bench=Z-2.26;
Rooms.register("gw-kwanjeong",{
  dong:"62-1",floor:8,first:true,batch:true,icon:"📖",
  kits:["in-lib","indoor-store"],
  n:L("관정관 8A 열람실","Kwanjeong Library 8A"),
  sub:L("이성의 방, 오른쪽 창가의 낡은 가방을 찾아보세요","Reason Hall, look for the satchel by the right windows"),
  h:H,far:2700,bounds:{x0:-X,x1:X,z0:-Z,z1:Z},
  spawn:{x:43.9,z:0,cam:pi/2,pitch:.01},
  sun:{dir:[.18,.56,-1],i:2.4},
  cams:[
    {id:"window",n:L("창가","Window"),viewSpot:()=>"weather",pos:[-.52,1.56,-Z+.95],look:[-.12,1.42,-Z-5.28]},
    {id:"seat",n:L("열람석","Desk"),viewSpot:()=>"lamp",pos:[43.05,1.36,-1.0],look:[40.6,.80,-3.0]},
    {id:"bag",n:L("낡은 가방","Satchel"),viewSpot:s=>s.read&&!s.replied?"reply":"note",
      pos:[5.83,1.382,-sill+.752],look:[6.242,.97,-sill+.057]},
    {id:"sky",n:L("풍경 전환","Change sky"),use:"weather"},
    {id:"lift",n:L("2층 헤리티지 라운지","2F Heritage Lounge"),use:"lift"},
    {id:"roof",n:L("5층 옥상정원","Rooftop garden 5F"),use:"roof"}
  ],
  *build(c){
    const {TH:T,scene,low,mat,tex,box,cyl,panel,solid,spot,visitData:stay}=c;
    // 긴 방이라 저품질에서도 맞은편 끝까지 부품이 보이게 한다(기본 90m 는 저품질에서 54m 로 준다)
    const near_=c.part;c.part=(id,x,y,z,o)=>near_(id,x,y,z,{far:160,...o});
    const en=window.I18N?.lang==="en";
    let seed=6201;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[rand()*a.length|0];
    const basic=(color,map=null,o={})=>new T.MeshBasicMaterial({color,map,toneMapped:false,...o});
    const no={cast:false};
    const ink=mat(0x212c33,.54),brass=mat(0xcaa064,.39,{metalness:.31}),metal=mat(0xb4b8ba,.32,{metalness:.7}),slate=mat(0x32434d,.81);
    const white=c.surf("paint",{c:0xe9e6de}),oak=c.surf("wood-panel",{c:0xcfa871}),slat=c.surf("wood-slat",{c:0xc09660});
    const lamp=basic(0xfff6df),paper=mat(0xfff7e7),stud=mat(0xf7d59c,.32);

    // 바닥은 짙은 파랑 카펫 타일, 천장은 회백색 결 있는 판
    c.floor(panel(2*X,2*Z,c.surf("carpet-tile",{c:0x2c4567}),0,0,0,{rx:-pi/2})).name="floor";
    panel(2*X,2*Z,c.surf("plaster",{c:0xc9c5bb}),0,H,0,{rx:pi/2});

    // 창밖 하늘: 게임 시각을 따르거나 이 방에서만 미리 본다. 게임 시계는 건드리지 않는다
    const light={day:1,dusk:0,rain:0,hour:12};
    let preset=stay.sky||0,glowOn=stay.lamps??true;
    const moods=[null,{h:18.28,r:0},{h:22,r:0},{h:14,r:1},{h:12,r:0}];
    const names=[L("캠퍼스 시간과 날씨로 돌아왔어요.","Following campus time and weather."),
      L("창밖 미리보기  노을","Sky preview  Sunset"),L("창밖 미리보기  야경","Sky preview  Night"),
      L("창밖 미리보기  소나기","Sky preview  Rain"),L("창밖 미리보기  맑은 낮","Sky preview  Daylight")];
    const clamp=v=>Math.min(1,Math.max(0,v));
    function updateLight(t,dt){
      const chosen=moods[preset],h=chosen?.h??K.hour(),r=chosen?.r??(K.rain()?1:0);
      const day=clamp(Math.min((h-5)/1.75,(19.6-h)/2.05));
      const dusk=Math.max(0,1-Math.min(Math.abs(h-6),Math.abs(h-18.28))/1.28)*(1-r);
      const a=dt?1-Math.exp(-3.4*dt):1;
      light.hour=h;light.day+=(day-light.day)*a;light.dusk+=(dusk-light.dusk)*a;light.rain+=(r-light.rain)*a;
    }
    updateLight(0,0);c.anim(updateLight);
    window.KwanjeongVista(c,light);
    yield;

    /* ── 창: 1.25m 칸마다 유리와 나무 타공판이 위아래로 엇갈린다. 양 긴 벽과 막다른 벽 ── */
    for(let i=0;i<74;i++){
      const x=(i-36.5)*1.25,odd=i%2;
      c.part(odd?"kj-win-a":"kj-win-b",x,0,-Z,{yaw:0});c.part(odd?"kj-win-b":"kj-win-a",-x,0,Z,{yaw:pi});
    }
    for(let i=0;i<23;i++)c.part(i%2?"kj-win-a":"kj-win-b",-X,0,(11-i)*1.25,{yaw:pi/2});
    // 빛은 유리만큼만 든다: 칸마다 넓은 유리(폭 0.86). 바깥 접힌 판이 절반쯤 가린다
    for(let i=0;i<74;i++){const x=(i-36.5)*1.25;c.window(x+.165,2.33,-Z+.02,.86,4.1,{ry:0,sky:.72});c.window(x-.165,2.33,Z-.02,.86,4.1,{ry:pi,sky:.72});}
    for(let i=0;i<23;i++)c.window(-X+.02,2.33,(11-i)*1.25-.165,.86,4.1,{ry:pi/2,sky:.72});
    // 위가 모이고 아래가 벌어진 트러스 기둥, 12.5m 간격
    for(const s of sides){
      for(let i=0;i<7;i++)c.part("kj-truss",38.75-i*12.5,0,s*(Z-.37),{yaw:s>0?pi:0});
      solid(-X,X,s*(Z-.60),s*Z);
    }
    solid(-X,-X+.4,-Z,Z);
    // 천장 홈: 2.5m 마다 방을 가로지르고, 네모 등이 2.9m 마다. 창가 토막은 둥근 매입등
    for(let i=0;i<36;i++){
      const x=43.75-i*2.5;
      for(const s of sides){
        for(let j=0;j<4;j++){const z=s*(1.45+2.9*j);c.part("kj-slot",x,H,z,{yaw:pi/2});c.lamp(x,H-.018,z,.25,1.2);}
        c.part("kj-slot-d",x,H,s*12.92,{yaw:pi/2});for(const o of [-.72,.72])c.lamp(x,H-.02,s*12.92+o,.13,.13,{i:1.2,c:0xfff1dc});
      }
    }
    yield;

    // Rain in two layers. Fine drops cling to the pane while streaks slide
    // past the sun fins. Build their shared tiles only on the first wet frame.
    let droplets,streaks;
    function rainLayer(moving){
      let seed=48;
      const rnd=()=>((seed=Math.imul(seed,1103515245)+12345>>>0)/4294967296);
      const map=tex(384,384,(g,w,h)=>{
        for(let i=0;i<(moving?98:370);i++){
          const x=rnd()*w,y=rnd()*h,r=.4+1.43*rnd()**3;
          g.globalAlpha=.38+.61*rnd();
          if(moving){
            g.strokeStyle="#eefbff96";g.lineWidth=.61+r*.26;
            g.beginPath();g.moveTo(x,y);g.lineTo(x-2,y+6+11*r);g.stroke();
          }else{
            g.fillStyle="#17415e80";g.beginPath();g.ellipse(x,y,r,r*1.4,.1,0,2*pi);g.fill();
            g.fillStyle="#fafdfe";g.beginPath();g.arc(x-.23*r,y+.53*r,.48*r,0,2*pi);g.fill();
          }
        }
      },moving?24:45,moving?1.22:2.19);
      const sheet=c.group(0,0,0);
      sheet.userData.live=true;
      const wet=basic(0xffffff,map,{transparent:true,depthWrite:false});
      for(const s of sides)panel(2*X,H,wet,0,H/2,s*(Z+(moving?.44:-.03)),{ry:s>0?pi:0,to:sheet}).renderOrder=moving?1:2;
      return {sheet,material:wet};
    }
    c.anim(t=>{
      if(light.rain>.01&&!droplets){droplets=rainLayer(false);streaks=rainLayer(true);}
      if(!droplets)return;
      droplets.sheet.visible=streaks.sheet.visible=light.rain>.01;
      if(!droplets.sheet.visible)return;
      droplets.material.opacity=.9*light.rain;streaks.material.opacity=.63*light.rain;
      streaks.material.map.offset.set(t*.13%1,t*1.45%1);
    });

    /* ── 나무 격자 책장: 바깥 덩어리(z 7.0~10.5)가 앞으로 나오고 안쪽(2.9~7.0)이 10m 물러난 꺾인 벽. 열 단 가운데 아래 서너 단에만 책 ── */
    const fascia=c.surf("wood-panel",{c:0xb58d58});
    // 한 면: (x,z)에서 (dx,dz) 쪽으로 len 만큼 1m 칸을 잇는다. yaw 는 앞이 보는 쪽
    function shelves(x,z,dx,dz,len,yaw){
      const n=Math.round(len),w=len/n,nx=Math.sin(yaw),nz=Math.cos(yaw);
      for(let i=0;i<n;i++){
        const a=x+dx*w*(i+.5)-nx*.18,b=z+dz*w*(i+.5)-nz*.18;
        c.part("kj-grid",a,0,b,{yaw,s:[w,1,1]});
        const full=rand()<.55?4:3;
        for(let r=0;r<full;r++){
          if(rand()<.08)continue;
          const k=(r===full-1?.55+rand()*.4:.93)*w,o=(w*.95-k)/2*(rand()<.5?-1:1);
          c.part(pick(["books-a","books-b","books-c"]),a+nx*.045+Math.cos(yaw)*o,.103+.42*r,b+nz*.045-Math.sin(yaw)*o,{yaw,size:[k/.86,1,1]});
        }
      }
    }
    for(const s of sides){
      const f=s>0?0:pi;// 창 쪽 면
      shelves(0,s*7,0,s,3.5,pi/2);shelves(-.37,s*7,-1,0,9.63,pi-f);
      shelves(-10,s*2.9,0,s,4.1,pi/2);shelves(-10.37,s*2.9,-1,0,16.96,pi-f);
      shelves(-.37,s*10.5,-1,0,26.96,f);shelves(-27.7,s*2.9,0,s,7.6,-pi/2);
      box(27.7,.2,3.5,fascia,-13.85,H-.1,s*8.75,no);box(17.7,.2,4.1,fascia,-18.85,H-.1,s*4.95,no);
      const slab=(x0,x1,z0,z1)=>c.partition(x0,x1,s*z0,s*z1);
      slab(-27.7,0,7,10.5);slab(-27.7,-10,2.9,7);
    }
    yield;

    /* ── 글자판 한 장과 입구 벽 ── */
    const plate=[["8A",L("이성의 방","Reading Room")],["8F",L("나가는 곳","Exit")],["2F",L("헤리티지 라운지","Heritage Lounge")],["5F",L("옥상정원","Roof garden")]];
    const face=tex(1024,768,(g,w,h)=>{
      g.fillStyle="#152d38";g.fillRect(0,0,w,h);
      plate.forEach(([a,b],i)=>{const y=i*192;g.fillStyle="#ffd282";g.fillRect(0,y+186,768,6);g.textAlign="left";g.font="bold 99px sans-serif";g.fillText(a,33,y+128,207);g.fillStyle="#c39e69";g.fillRect(254,y+38,3,112);
        g.fillStyle="#fffbed";g.font="bold 53px sans-serif";g.fillText(b,292,y+98,446);g.font="500 21px sans-serif";g.fillText("KWANJEONG   /   READING ROOM",295,y+137,435);});
      g.fillStyle="#0d7a46";g.fillRect(768,0,256,128);g.fillStyle="#eafff2";g.beginPath();g.arc(836,32,10,0,7);g.fill();g.lineCap="round";g.lineWidth=11;g.strokeStyle="#eafff2";
      for(const [a,b,d,e] of [[832,48,822,78],[822,78,846,94],[846,94,838,114],[822,78,806,98],[806,98,790,96],[830,52,852,66],[828,52,808,64]]){g.beginPath();g.moveTo(a,b);g.lineTo(d,e);g.stroke();}
      g.font="bold 34px sans-serif";g.fillText(L("비상구","Exit"),874,66,140);g.font="22px sans-serif";g.fillText("EXIT",876,100,140);
    });
    const spots=[];
    // 판 하나에 그림을 잘라 붙인다: [x,y,z,ry,폭,높이,[그림 자리]]
    const sign=(...a)=>spots.push(a);
    function label(i,width,height,x,y,z,ry=0){
      const nx=Math.sin(ry),nz=Math.cos(ry);
      box(width+.036,height+.03,.09,ink,x,y,z,{ry,cast:false});sign(x+nx*.05,y,z+nz*.05,ry,width,height,[0,i*192,768,192]);
    }
    const back=X-.19;
    box(.3,H,2*Z,white,X-.15,H/2,0,no);
    for(const s of sides){
      box(.164,H,12.88,oak,back-.164,H/2,s*7.8,no);
      panel(12.7,3.65,slat,back-.252,1.86,s*7.8,{ry:-pi/2});
      box(.086,.084,12.8,ink,back-.26,.045,s*7.8,no);
      box(.096,.05,12.8,lamp,back-.26,3.79,s*7.8,no);
      box(.105,2.71,1.23,slate,back-.154,1.355,s*.622,no);
      box(.052,2.21,1.069,mat(0x749098,.22),back-.232,1.47,s*.622,no);
      box(.063,.74,.046,brass,back-.293,1.104,s*.194,no);
    }
    for(const s of sides)for(let i=0;i<5;i++)c.lamp(back-.31,3.77,s*(2.64+2.56*i),.1,2.5,{i:.5,c:0xfff1dc});
    label(0,2.72,.67,back-.28,3.41,0,-pi/2);label(1,1.43,.351,back-.282,2.914,1.91,-pi/2);
    const loungeZ=5.79,roofZ=9.16;
    for(const liftZ of [loungeZ,roofZ]){
      box(.19,2.62,2.16,ink,back-.341,1.31,liftZ,no);
      for(const side of sides)box(.064,2.418,.971,metal,back-.472,1.21,liftZ+side*.493,no);
      box(.09,.33,.141,ink,back-.318,1.16,liftZ+1.23,no);
      cyl(.039,.039,.013,lamp,back-.368,1.09,liftZ+1.23,{rz:pi/2,cast:false});
      label(liftZ===loungeZ?2:3,1.73,.423,back-.321,2.94,liftZ,-pi/2);
    }
    // 가운데 통로 위에 매단 비상구 표지
    for(const x of [28.75,1.25,-23.75]){
      box(.05,.2,.42,ink,x,H-.42,0,no);box(.012,.34,.012,metal,x,H-.17,0,no);
      for(const s of sides)sign(x+s*.027,H-.42,0,s*pi/2,.40,.19,[768,0,256,128]);
    }
    {
      const p=[],n=[],u=[],ix=[];
      for(const [x,y,z,ry,w,h,[a,b,e,f]] of spots){
        const k=p.length/3,cx=Math.cos(ry),sx=Math.sin(ry);
        for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(x+cx*i*w/2,y+j*h/2,z-sx*i*w/2);n.push(sx,0,cx);u.push((a+(i+1)/2*e)/1024,1-(b+(1-j)/2*f)/768);}
        ix.push(k,k+1,k+2,k,k+2,k+3);
      }
      const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("normal",new T.Float32BufferAttribute(n,3));g.setAttribute("uv",new T.Float32BufferAttribute(u,2));g.setIndex(ix);
      c.add(new T.Mesh(g,basic(0xffffff,face)),0,0,0,no).name="kwanjeong-signs";
    }
    solid(X-.71,X,-Z,Z);
    spot({id:"exit",x:back-.97,z:0,r:.82,n:L("열람실 나가기","Leave the reading room"),fn(){Rooms.close();return false;}});
    spot({id:"lift",x:back-1.06,z:loungeZ,r:.904,n:L("엘리베이터로 2층 헤리티지 라운지 가기","Take the lift to the 2F Heritage Lounge"),
      fn(){IndoorAccess.goFloor("gw-kwanjeong","gw-studygarden");return false;}});
    spot({id:"roof",x:back-1.06,z:roofZ,r:.904,n:L("엘리베이터로 5층 옥상정원 가기","Take the lift to the 5F garden"),
      pick:[back-.528,1.36,roofZ,.097,2.71,2.1],
      fn(){IndoorAccess.goFloor("gw-kwanjeong","gw-roofwalk");return false;}});
    yield;

    /* ── 728석: 다섯 자리(0.91m)씩 마주 앉는 긴 책상 네 개가 한 줄 ── */
    const points=[],lights=[],marks=c.group(0,0,0);marks.name="kwanjeong-8a-seats";marks.userData={live:true,points};
    const chair=(x,z,yaw,loose=.1)=>{points.push([x,z]);c.part("kj-chair",x,0,z,{yaw:yaw+(rand()-.5)*loose});};
    const item=(id,x,y,z,yaw,o)=>c.part(id,x,y,z,Object.assign({yaw:yaw+(rand()-.5)*.25},o));
    // 쓰는 자리에 놓인 것. 앉은 사람은 (nx,nz) 쪽을 본다
    function things(x,z,nx,nz,yaw){
      const at=(f,s)=>[x+nx*f-nz*s,top,z+nz*f+nx*s],r=rand();
      if(r<.55)item("it-laptop",...at(.22,0),yaw,{c:pick([0xb9bcbe,0x3a3d41,0xe2e0da])});else item("it-note",...at(.20,0),yaw,{c:pick([0x22324a,0xa8322c,0x2c2e31])});
      if(rand()<.5)item("it-books",...at(.30,-.30),yaw,{c:pick([0x7a3b36,0x2f4a63,0xc9b88f,0x49604e])});
      if(rand()<.5)item("it-cup",...at(.36,.29),yaw,{c:pick([0x2f4a63,0xd9d5ca,0x6d7f6f,0xb5563f])});
    }
    for(const x of rows)for(const s of sides)for(const bank of banks){
      const z=bank*s;
      c.part("kj-table",x,0,z,{yaw:pi/2,size:[deskW-.012,1,1]});c.part("kj-leg",x,0,z,{yaw:pi/2});
      for(let k=-2;k<=2;k++){
        const w=z+k*pitch;lights.push([x,w]);
        for(const d of sides){
          const used=rand()<.3;chair(x+d*(used?.86+rand()*.07:.79+rand()*.04),w,-d*pi/2,used?.7:.12);
          if(used)things(x+d*.70,w,-d,0,d*pi/2);
        }
      }
    }
    for(const s of sides)for(const bank of banks){solid(2.6,42.4,s*(bank-deskW/2),s*(bank+deskW/2));solid(-34.9,-30.1,s*(bank-deskW/2),s*(bank+deskW/2));}
    // 창가 외줄 책상 네 개, 두 자리씩
    for(const s of sides)for(const near of [false,true]){
      const x=near?43.913:5.085,z=s*sill,w=near?2.62:3.59;
      box(w,.04,.668,oak,x,top-.02,z,no);box(w-.1,.075,.5,ink,x,top-.08,z,no);
      for(const d of sides){
        box(.08,top-.04,.08,ink,x+d*(w/2-.09),(top-.04)/2,z-s*.24,no);box(.08,top-.04,.08,ink,x+d*(w/2-.09),(top-.04)/2,z+s*.24,no);
        const px=x+d*(near?.624:1.04);chair(px,z-s*.60,s<0?pi:0);
        if(near||s>0)c.part("kj-lamp1",px,top,z+s*.18,{yaw:s<0?0:pi});
      }
      solid(x-w/2,x+w/2,s*(sill-.853),s*Z);
    }
    // 막다른 벽 앞의 낮은 검은 책상
    box(2.6,.04,.8,ink,-41.5,.70,0,{ry:pi/2,cast:false});for(const a of sides)box(.74,.68,.04,ink,-41.5,.34,a*1.22,no);solid(-41.95,-41.05,-1.32,1.32);

    /* ── 독서등: 켠 모양과 끈 모양을 같은 자리에 두고 바꿔 보인다 ── */
    const glowMap=tex(128,128,g=>{
      const p=g.createRadialGradient(64,64,5,64,64,64);
      p.addColorStop(0,"#ffedbcce");p.addColorStop(.61,"#ffd99849");p.addColorStop(1,"#ffc57600");
      g.fillStyle=p;g.fillRect(0,0,128,128);
    });
    const glow=basic(0xfff7e4,glowMap,{opacity:0,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
    const lit=lights.map(([x,z])=>[c.part("kj-lamp2",x,top,z,{yaw:pi/2}),c.part("kj-lamp2-off",x,top,z,{yaw:pi/2})]);
    for(const [x,z] of lights)panel(1.3,.84,glow,x,top+.004,z,{rx:-pi/2});
    const setLamps=()=>{for(const [a,b] of lit){a.hide(!glowOn);b.hide(glowOn);}glow.opacity=glowOn?.32:0;};setLamps();
    yield;

    // 책 한 권과 맞닿은 그늘
    const shadow=basic(0x160b00,glowMap,{transparent:true,opacity:.8,depthWrite:false});
    const contact=(x,z,w,d)=>panel(w,d,shadow,x,top+.002,z,{rx:-pi/2});
    const red=mat(0x994733);
    function book(x,z,ry,i){
      const p=c.group(x,top,z,ry),m=[red,slate,brass][i%3];
      box(.175,.035,.252,m,0,.018,0,{to:p});box(.171,.027,.24,paper,.004,.018,0,{to:p});
      box(.111,.001,.028,paper,0,.036,-.06,{to:p,cast:false});
      box(.185,.012,.013,ink,.032,.045,.022,{to:p,ry:-.26});
    }
    spot({id:"lamp",x:42.75,z:-1.05,r:.8,n:L("열람등 켜고 끄기","Toggle reading lights"),fn(){
      glowOn=!glowOn;stay.lamps=glowOn;setLamps();
      return glowOn?L("열람등을 켰어요.","Reading lights on."):L("열람등을 껐어요.","Reading lights off.");
    }});
    spot({id:"window",x:0,z:-Z+1.05,r:.91,n:L("창밖 내다보기","Look out the window"),fn(){
      Rooms.setCam("window");return L("풍경 전환을 누르면 이 자리에서 노을과 야경을 볼 수 있어요.","Choose Change sky for sunset or night views.");
    }});
    spot({id:"weather",x:1.71,z:-Z+1.26,r:.73,n:L("풍경 전환","Change sky"),fn(){
      preset=(preset+1)%moods.length;stay.sky=preset;return names[preset];
    }});
    // An old leather bag and a changing handwritten card in the corner.
    const patina=tex(512,256,(g,w,h)=>{
      g.fillStyle="#8a4932";g.fillRect(0,0,w,h);
      for(let i=0;i<16500;i++){
        const x=rand()*w,y=rand()*h;
        g.fillStyle=rand()<.5?"#431f114a":"#fbb78154";g.fillRect(x,y,1+rand()*1.6,.5+rand());
      }
      const shade=g.createLinearGradient(0,0,0,h);
      shade.addColorStop(0,"#ffd29b59");shade.addColorStop(.1,"#ffdeb623");shade.addColorStop(.93,"#461d1124");shade.addColorStop(1,"#361005ad");
      g.fillStyle=shade;g.fillRect(0,0,w,h);
      g.strokeStyle="#eccba496";g.lineWidth=2;g.setLineDash([7,5]);g.strokeRect(11,11,w-22,h-22);
    });
    const leather=mat(0xffffff,.68,{map:patina}),seam=mat(0x512d1e,.61);
    contact(6.317,-sill-.038,.76,.435);contact(5.926,-sill+.048,.321,.236);
    const bag=c.group(6.317,top+.001,-sill-.038,-.237);
    const strap=(w,h,d,m,x,y,z)=>box(w,h,d,m,x,y,z,{to:bag});
    strap(.401,.275,.141,leather,0,.146,0);
    strap(.417,.151,.164,seam,0,.205,.005);
    strap(.412,.14,.166,leather,0,.209,.008);
    const loop=new T.CatmullRomCurve3([[-.085,.283,0],[-.066,.354,0],[0,.368,0],[.066,.354,0],[.085,.283,0]].map(v=>new T.Vector3(...v)));
    c.add(new T.Mesh(new T.TubeGeometry(loop,16,.013,8,false),seam),0,0,0,{to:bag});
    strap(.071,.021,.009,brass,0,.241,.093);
    strap(.052,.004,.002,leather,0,.241,.098);
    for(const s of sides){
      strap(.046,.009,.046,brass,s*.085,.293,0);
      strap(.035,.225,.019,seam,s*.134,.15,.091);
      strap(.047,.053,.024,brass,s*.134,.105,.1);
      strap(.032,.031,.013,seam,s*.134,.106,.112);
      cyl(.006,.006,.006,brass,s*.134,.198,.103,{to:bag,rx:pi/2});
      for(let i=0;i<3;i++)cyl(.003,.003,.005,ink,s*.134,.137+i*.013,.102,{to:bag,rx:pi/2});
    }
    const memo=c.group(6.141,0.926,-sill+.133,-.23);memo.rotation.x=-.18;
    const cardTex=tex(512,384,(g,w,h)=>paint(g,w,h,0));
    function paint(g,w,h,i){
      g.fillStyle=["#ffdc82","#fff3d4","#b7ead7"][i];g.fillRect(0,0,w,h);
      g.fillStyle="#8f693a26";g.fillRect(0,0,w,41);
      for(let k=0;k<5;k++)g.fillRect(22,86+63*k,468,2);
      const lines=en?[["Stepped out","Back soon"],["Take a break.","You earned it."],["One page at a time.","You've got this."]]:
        [[L("자리 비움","Stepped out"),L("곧 옴","Back soon")],
         [L("가끔은 쉬어 가도","Take a break."),L("괜찮아.","You earned it.")],
         [L("한 장씩, 천천히.","One page at a time."),L("응원해!","You've got this.")]];
      g.fillStyle="#2d3a40";g.font="bold 58px serif";g.textAlign="center";
      g.fillText(lines[i][0],256,155,459);g.fillText(lines[i][1],256,241,454);
      g.fillStyle="#be6653";g.font="36px serif";g.fillText("8A    /    062",256,329);
    }
    panel(.229,.172,basic(0xffffff,cardTex),0,0,0,{to:memo});
    const pin=cyl(.009,.009,.008,red,0,.074,.006,{rx:pi/2,to:memo});pin.castShadow=false;
    const cards=c.group(5.926,top+.004,-sill+.048,.16);
    for(let i=0;i<6;i++)box(.142,.007,.113,i%2?paper:stud,0,.005+i*.007,0,{ry:rand()*.38,to:cards});
    const redraw=i=>{const e=cardTex.image;paint(e.getContext("2d"),e.width,e.height,i);cardTex.needsUpdate=true;};
    let read=!!stay.read,replied=!!stay.replied;
    if(read)redraw(replied?2:1);
    spot({id:"note",pick:[6.28,.97,-sill,.6,.52,.41],x:6.15,z:-bench,r:.92,n:L("가방의 쪽지 읽기","Read the note on the bag"),fn(){
      read=true;stay.read=true;redraw(replied?2:1);Rooms.setCam("bag");
      return replied?L("네가 쓴 쪽지가 맨 위에 놓여 있어요.","Your reply is on top."):
        L("“가끔은 쉬어 가도 괜찮아.” 답장을 남겨 볼까요?","“Take a break. You earned it.” Would you like to leave a reply?");
    }});
    book(4.074,-sill+.051,.09,2);
    spot({id:"reply",pick:[4.074,.83,-sill,.44,.18,.34],x:4.04,z:-bench,r:.79,n:L("응원 쪽지 남기기","Leave a note"),fn(){
      if(!read)return L("오른쪽 낡은 가방에 붙은 쪽지를 먼저 읽어 보세요.","First read the note on the bag to your right.");
      if(replied)return L("다음 사람이 읽을 수 있게 가방에 남겨 두었어요.","You left a note for the next reader.");
      replied=true;stay.replied=true;redraw(2);Rooms.setCam("bag");
      return L("“한 장씩, 천천히. 응원해!” 네 답장을 가방에 끼워 뒀어요.","“One page at a time. You've got this.” You tucked your reply into the bag.");
    }});
    c.host({key:"kwanjeong",role:"grad",top:"#425c65",x:-1.46,z:-Z+1.21,dir:.32,
      name:L("창가의 학생과 대화","Talk to the student"),
      lines:[L("오른쪽 창가에 누가 가방을 두고 갔어. 졸업한 선배라던데.","Someone left a bag by the windows on the right. I heard they already graduated."),
      L("시험 기간이면 거기에 쪽지가 하나씩 늘어나더라.","Every exam season, more notes turn up there.")]});
    solid(-1.63,-1.28,-Z+1.06,-Z+1.36);
  }
});
})();
