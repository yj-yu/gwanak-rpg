/* 중앙도서관 본관(62동) 제3A열람실 (가). 도서관 좌석 배치도의 225석을 줄, 좌석 간격 0.9m, 칸막이, 게이트, 계단실과 화장실 자리까지 같은 치수로 옮겼다.
   배치도에 없는 것(마감 색, 천장 등, 기둥, 창밖, 안내판)은 같은 건물 사진에서 읽은 것과 추정이다. 근거와 추정 구분: project/memory/gwanak-in-lib.md */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-library"])return;
const {L}=PlayKit,PI=Math.PI;
const X0=-18.4,X1=18.4,Z0=-10.5,Z1=10.5,H=2.9;
// 책상 줄 [가운데 x, 시작 z, 길이(0.9m 좌석 단위), 왼쪽 좌석, 오른쪽 좌석]
const ROWS=[[-16.73,-10.35,8,8,8],[-13.44,-10.35,8,8,8],[-10.19,-10.35,8,8,7],[-6.9,-10.35,8,8,8],[-3.65,-10.35,8,8,8],[-.36,-10.35,8,8,8],[2.89,-10.35,7,7,7],[6.18,-10.35,8,8,8],
  [-16.73,-1.72,10,10,10],[-13.44,.09,8,8,8],[-10.19,.09,8,8,8],[12.9,-2.76,12,12,12],[16.1,-2.76,12,12,12]];
const CARREL=8;// 이 줄 뒤쪽 여섯 자리씩은 칸막이 좌석
const CORE=[-8.2,6.5,-.95,6.15];// 계단실, 갱, 화장실
Rooms.register("gw-library",{
  dong:"62",batch:true,first:true,icon:"📚",pitch:.03,far:90,
  kits:["in-lib","indoor","indoor-desk","indoor-store","indoor-fix","indoor-door"],
  n:L("본관 제3A열람실","Main Library Reading Room 3A"),
  sub:L("62동 본관, 225석","Bldg 62, Main Library, 225 seats"),
  enter:L("열람실 들어가기","Enter the reading room"),
  h:H,bounds:{x0:X0,x1:X1,z0:Z0,z1:Z1},spawn:{x:8.75,z:-2.05,yaw:-PI/2,cam:PI/2},
  liftSpawn:{x:-5.2,z:-1.95,yaw:PI,cam:0},
  sun:{dir:[-.62,.62,-.48],i:2.2},
  cams:[
    {id:"rows",n:L("책상 줄","Desk rows"),pos:[7.1,1.72,-2.0],look:[-9,1.0,-5.2]},
    {id:"window",n:L("창가 자리","Window seats"),pos:[-14.9,1.45,8.7],look:[-18.4,1.35,2.2]},
    {id:"gate",n:L("출입 게이트","Entry gates"),pos:[8.3,1.68,-5.9],look:[14.4,1.05,-8.7]},
    {id:"heritage",n:L("4층 전시실","Exhibits on 4F"),walk:"up",yaw:PI,pitch:.02},
    {id:"media",n:L("1층 미디어월","Media wall on 1F"),walk:"media",yaw:PI,pitch:.03}
  ],
  *build(c){
    const {TH:T,low}=c;
    const hour=PlayKit.hour(),night=hour<6||hour>=19,dusk=!night&&(hour<8||hour>=17),rain=PlayKit.rain(),season=PlayKit.season?.()||"autumn";
    let seed=225;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[rand()*a.length|0];
    const floor=c.surf("terrazzo",{c:0xd0cdc5}),paint=c.surf("paint",{c:0xeeebe3}),ceil=c.surf("ceil-tile",{c:0xf6f5f1}),clad=c.surf("wood-panel",{c:0xc0966a}),
      base=c.mat(0x57534d,.6),metal=c.mat(0x8d9498,.4,{metalness:.5}),steel=c.mat(0xc6cacc,.3,{metalness:.8});
    c.floor(c.panel(X1-X0,Z1-Z0,floor,0,0,0,{rx:-PI/2})).name="floor";
    c.panel(X1-X0,Z1-Z0,ceil,0,H,0,{rx:PI/2});

    /* ── 벽: 한 면을 구멍(창, 문)을 빼고 판으로 채운다 ── */
    function wall(axis,at,a,b,ry,holes=[],m=paint){
      const put=(p,q,y0,y1,k)=>{if(q-p<.002||y1-y0<.002)return;const w=q-p,h=y1-y0,u=(p+q)/2,y=(y0+y1)/2;axis==="x"?c.panel(w,h,k,u,y,at,{ry}):c.panel(w,h,k,at,y,u,{ry});};
      const foot=(p,q)=>{const o=.006,s=axis==="x"?Math.cos(ry)*o:Math.sin(ry)*o;if(q-p>.02)axis==="x"?c.panel(q-p,.1,base,(p+q)/2,.05,at+s,{ry}):c.panel(q-p,.1,base,at+s,.05,(p+q)/2,{ry});};
      let s=a;for(const [p,q,y0,y1] of holes){put(s,p,0,H,m);put(p,q,0,y0,m);put(p,q,y1,H,m);foot(s,p);if(y0>.1)foot(p,q);s=q;}put(s,b,0,H,m);foot(s,b);
    }
    // 가운데가 0 인 두께 있는 칸막이벽
    function thick(axis,at,a,b,holes=[]){
      const t=.07;wall(axis,at+t,a,b,axis==="x"?0:PI/2,holes);wall(axis,at-t,a,b,axis==="x"?PI:-PI/2,holes);
      for(const [p,q,y0,y1] of holes)for(const e of [p,q])axis==="x"?c.box(.012,y1-y0,.14,paint,e,(y0+y1)/2,at):c.box(.14,y1-y0,.012,paint,at,(y0+y1)/2,e);
      let s=a;for(const [p,q,y0] of holes)if(y0<.3){axis==="x"?c.partition(s,p,at-t,at+t):c.partition(at-t,at+t,s,p);s=q;}
      axis==="x"?c.partition(s,b,at-t,at+t):c.partition(at-t,at+t,s,b);
      for(const [p,q,,y1] of holes)axis==="x"?c.box(q-p,.012,.14,paint,(p+q)/2,y1,at):c.box(.14,.012,q-p,paint,at,y1,(p+q)/2);
    }
    const W=1.03,win=x=>[x-W,x+W,.80,2.72];
    const north=[],west=[];for(let i=0;i<10;i++)north.push(-16.6+2.5*i);for(let i=0;i<4;i++)north.push(9.3+2.5*i);for(let i=0;i<8;i++)west.push(-8.75+2.5*i);
    wall("x",Z0,X0,X1,0,north.map(win));wall("z",X0,Z0,Z1,PI/2,west.map(win));
    wall("x",Z1,X0,X1,PI);wall("z",X1,Z0,Z1,-PI/2,[[-8.95,-7.45,0,2.2],[-1.6,.1,0,2.2]]);
    thick("z",7.77,Z0,-3.1);thick("x",-3.1,7.7,X1,[[8.4,10,0,2.14]]);
    thick("z",10.57,-5.7,-3.17);thick("x",-5.7,10.5,X1,[[11.5,14.6,1.0,2.1]]);
    yield;

    /* ── 창: 짙은 갈색 두 짝 창과 비스듬한 콘크리트 상자, 상아색 세로 블라인드 ── */
    const blinds=[];
    const window_=(x,z,yaw,far)=>{
      c.part("mb-win",x,0,z,{yaw});
      const nx=Math.sin(yaw),nz=Math.cos(yaw);c.window(x+nx*.01,1.76,z+nz*.01,2.06,1.92,{ry:yaw,sky:1});
      // 친 것, 반쯤 친 것, 한쪽에 모아 걷은 것이 창마다 다르다. 창가 스위치로 한꺼번에 치거나 되돌린다
      const open=far?0:pick([0,0,0,.52,1,1]),side=rand()<.5?-1:1,at=[x+nx*.075,2.795,z+nz*.075],cloth=0xeee8da;
      const b={open,now:open,cover:null,stack:null};
      const pose=()=>{const w=Math.max(.3,b.now)*1.03,o=side*(1.03-w);return [at[0]+Math.cos(yaw)*o,at[1],at[2]-Math.sin(yaw)*o,{yaw,s:[w,1,1],c:cloth}];};
      b.cover=c.part("vblind",...pose());b.stack=c.part("vblind-side",...at,{yaw:side<0?yaw:yaw+PI,c:cloth});
      b.show=()=>{const rolled=b.now<.05;b.cover.hide(rolled);b.stack.hide(!rolled);if(!rolled)b.cover.set(...pose());};b.show();blinds.push(b);
    };
    for(const x of north)window_(x,Z0,0,x>8);
    for(const z of west)window_(X0,z,PI/2);
    let shut=false;
    c.anim((t,dt)=>{for(const b of blinds){const to=shut?1:b.open;if(Math.abs(to-b.now)<.004)continue;b.now+=(to-b.now)*(1-Math.exp(-4.5*dt));if(Math.abs(to-b.now)<.004)b.now=to;b.show();}});
    // 창밖: 인문대 쪽 나무와 건물. 한 장을 두 벽 바깥에 멀찍이 세워 걸을 때 어긋나 보인다
    const view=c.tex(1024,512,(g,w,h)=>{
      const a=g.createLinearGradient(0,0,0,h*.55);a.addColorStop(0,night?"#0f1a30":rain?"#9aa7b0":dusk?"#8fa3c4":"#86b9dc");a.addColorStop(1,night?"#2f3d57":rain?"#c6ccd0":dusk?"#f3c99a":"#e6f0f2");g.fillStyle=a;g.fillRect(0,0,w,h);
      const ridge=(y,k,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=4)g.lineTo(x,h*y-k*Math.sin(x*.0061+y*9)-k*.45*Math.sin(x*.017+y*31)-k*.12*Math.sin(x*.061));g.lineTo(w,h);g.fill();};
      ridge(.44,26,night?"#1c2a3a":rain?"#8f9ca1":"#8ba4a6");ridge(.49,17,night?"#182530":rain?"#76857f":"#6a8778");
      // 네다섯 층짜리 회백색과 모래색 강의동
      for(const [x,bw,top,col] of [[40,250,.415,"#cfc6b6"],[330,205,.45,"#b9afa0"],[575,270,.40,"#d6d0c4"],[880,190,.435,"#bfb4a4"]]){
        g.fillStyle=night?"#262f38":rain?"#a9a69f":col;g.fillRect(x,h*top,bw,h*.4);g.fillStyle=night?"#1c242c":"#8d8578";g.fillRect(x,h*top,bw,4);
        for(let r=0;r<5;r++){g.fillStyle=night?"#1a222b":"#59666c";g.fillRect(x+8,h*top+13+r*21,bw-16,10);
          for(let i=0;i<bw/17-1;i++){if(night&&rand()<.4){g.fillStyle=pick(["#ffdba0","#f3e6c4"]);g.fillRect(x+10+i*17,h*top+13+r*21,13,10);}else if(rand()<.3){g.fillStyle=night?"#222c36":"#a9b8bc";g.fillRect(x+10+i*17,h*top+13+r*21,13,10);}g.fillStyle=night?"#262f38":col;g.fillRect(x+7+i*17,h*top+13+r*21,3,10);}}
      }
      const leaf={spring:["#8fae5e","#6f9350","#a7bd74","#557a46"],summer:["#4f7a41","#3f6838","#688f4e","#345a34"],autumn:["#9a8440","#b0702f","#6f7f3f","#8c5a2c"],winter:["#6d6455","#7c7263","#5b5548","#4f6148"]}[season]||["#4f7a41","#3f6838","#688f4e","#345a34"];
      for(let k=0;k<3;k++)for(let i=0;i<(k?34:26);i++){
        const x=(i+.5)*w/(k?34:26)+(rand()-.5)*30,y=h*(.545+k*.12)+rand()*30-(rand()<.3?26:0),r=(24+rand()*20)*(1+k*.28),col=leaf[(i*7+k*3+(rand()*2|0))%4];
        g.fillStyle=night?"#141c1c":"#00000033";g.beginPath();g.ellipse(x,y+r*.55,r,r*.8,0,0,7);g.fill();
        for(let j=0;j<44;j++){const t=rand()*6.283,d=Math.sqrt(rand())*r,u=Math.sin(t)*d;g.globalAlpha=night?.5:.8;g.fillStyle=night?pick(["#1a2622","#22302a","#16201e"]):col;g.beginPath();g.ellipse(x+Math.cos(t)*d,y+u*.85,3+rand()*r*.16,2+rand()*r*.12,rand()*3,0,7);g.fill();
          if(!night&&u<0){g.globalAlpha=.22;g.fillStyle=rain?"#cfd6d2":"#fff3c4";g.beginPath();g.ellipse(x+Math.cos(t)*d-2,y+u*.85-2,2+rand()*r*.09,1.6+rand()*r*.06,0,0,7);g.fill();}}
        g.globalAlpha=1;
      }
    });
    const sky=new T.MeshBasicMaterial({map:view,toneMapped:false});
    c.panel(76,38,sky,-2,.2,-27,{cast:false});c.panel(76,38,sky,-35,.2,2,{ry:PI/2,cast:false});
    yield;

    /* ── 가운데 덩어리: 계단실, 갱, 화장실 ── */
    const [a0,a1,b0,b1]=CORE;
    const door=u=>[u-.5,u+.5,0,2.15];// 문짝은 벽 속에 물러나 있어 벽을 비운다
    wall("x",b0,a0,a1,PI,[door(-5.71),door(-4.69)]);wall("x",b1,a0,a1,0);wall("z",a0,b0,b1,-PI/2);wall("z",a1,b0,b1,PI/2,[door(1.54),door(3.35)]);c.partition(a0,a1,b0,b1);
    // 기둥을 감싼 꿀색 나무판. 배치도에서 좌석이 빠진 두 자리에 기둥이 선다
    const column=(x,z,w=.75,d=.75)=>{c.box(w,H-.1,d,clad,x,(H+.1)/2,z);c.box(w+.012,.1,d+.012,base,x,.05,z);};
    for(const [x,z] of [[-9.2,-3.55],[2.89,-3.55]]){column(x,z);c.partition(x-.375,x+.375,z-.375,z+.375);}
    for(const x of [a0+.375,-.85,a1-.375]){column(x,b0,.75,.09);column(x,b1,.75,.09);}
    for(const x of [-15.7,-8.2,-.7,6.8,14.3])column(x,Z1-.07,.75,.16);
    // 계단실 철문 두 짝과 화장실 문
    for(const x of [-5.71,-4.69])c.part("door-wood",x,0,b0,{yaw:PI,c:0x9aa3a6});
    for(const z of [1.54,3.35])c.part("door-wood",a1,0,z,{yaw:PI/2,c:0xb98a55});
    const beyond=c.mat(0x8f918d,.9);c.panel(2.2,2.3,beyond,-5.2,1.15,b0+.9,{ry:PI});c.panel(2.9,2.3,beyond,a1-.9,1.15,2.45,{ry:PI/2});
    // 게이트 쪽으로 열어 둔 두짝 유리문
    c.part("frame-door",9.2,0,-3.03,{size:[1.6,2.14,1],c:0x8c9094});c.part("frame-door",9.2,0,-3.17,{yaw:PI,size:[1.6,2.14,1],c:0x8c9094});
    for(const s of [-1,1]){const x=9.2+s*.76;c.part("leaf-glass",x,0,-3.58,{yaw:s*PI/2,size:[.76,2.1,1]});c.part("pull-bar",x-s*.012,.85,-3.86,{yaw:-s*PI/2,size:[1,.6,1]});c.solid(x-.03,x+.03,-3.96,-3.1);}
    // 바깥 복도 문(오른쪽 위)과 (나) 열람실 쪽 트임
    const hall=(z0,z1)=>{const z=(z0+z1)/2,d=z1-z0+1.2,x=X1+1.1;c.panel(2.2,d,floor,x,.002,z,{rx:-PI/2});c.panel(2.2,d,ceil,x,2.5,z,{rx:PI/2});c.panel(d,2.6,paint,X1+2.2,1.25,z,{ry:-PI/2});c.panel(2.2,2.6,paint,x,1.25,z-d/2);c.panel(2.2,2.6,paint,x,1.25,z+d/2,{ry:PI});
      c.part("light-panel",x,2.5,z,{size:[.595,0,.595]});c.lamp(x,2.49,z,.6,.6,{i:1});
      c.part("frame-door",X1,0,z,{yaw:-PI/2,size:[z1-z0,2.2,1],c:0x8c9094});for(const s of [-1,1]){c.part("leaf-glass",X1+.03,0,z+s*((z1-z0)/4),{yaw:-PI/2,size:[(z1-z0)/2-.05,2.15,1]});c.part("pull-bar",X1+.018,.85,z+s*.1,{yaw:-PI/2,size:[1,.6,1]});}};
    hall(-8.95,-7.45);hall(-1.6,.1);
    // 출입 게이트 다섯 대, 좌석 배정기, 수위실 창구
    for(let i=0;i<5;i++)c.part("gate-lane",12.5,0,-10.02+.96*i,{yaw:PI/2,c:i===4?0xe0553f:0x58e07a});
    c.solid(11.7,13.3,Z0,-5.7);
    for(const x of [15.6,16.4])c.part("kiosk",x,0,-6.02,{yaw:PI,c:0x2f5f8f});
    c.box(3.1,.04,.42,clad,13.05,1.0,-5.7);c.panel(3.1,1.08,new T.MeshStandardMaterial({color:0xcfe0e0,roughness:.06,transparent:true,opacity:.16,depthWrite:false}),13.05,1.56,-5.7,{ry:PI});
    c.part("desk-office",12.9,0,-4.95,{yaw:0,size:[1.4,1,1],c:0xe0d8c8});c.part("chair-mesh",12.75,0,-4.2,{yaw:PI-.3,c:0x1e1f21});c.part("cabinet",16.4,0,-3.4,{yaw:PI,size:[1.8,1.85,1],c:0xb9bdbe});
    yield;

    /* ── 225석 ── */
    const seats=[];
    ROWS.forEach(([x,z,n,l,r],k)=>{
      for(let i=0;i<n;i+=2){const m=Math.min(2,n-i);c.part("table-lib",x,0,z+.9*(i+m/2),{yaw:PI/2,size:[.9*m-.008,.735,1.2],c:0xeae4d5});}
      for(const [s,cnt] of [[-1,l],[1,r]])for(let i=0;i<cnt;i++)seats.push({x,s,z:z+.45+.9*i,k,i});
      c.solid(x-1.12,x+1.12,z,z+.9*n);
      if(k===2)for(const i of [5,7])c.part("lib-outlet",x,.735,z+.9*i,{yaw:PI/2});// 전원 좌석
    });
    let used=0;const quiet=[12.9,-1,4.89];
    for(const q of seats){
      const empty=q.x===quiet[0]&&q.s===quiet[1]&&Math.abs(q.z-quiet[2])<.3,busy=!empty&&rand()<(q.k===CARREL||q.k===0?.62:.40);q.busy=busy;if(busy)used++;
      const face=-q.s*PI/2,out=busy?.80+rand()*.17:.66+rand()*.05;
      c.part("chair-stack",q.x+q.s*out,0,q.z+(rand()-.5)*.07,{yaw:face+(rand()-.5)*(busy?.5:.09),c:0x2b2c2e});
      if(!busy)continue;
      const put=(id,fwd,side,o={})=>c.part(id,q.x+q.s*(.6-fwd),.735,q.z+q.s*side,Object.assign({yaw:face+PI+(rand()-.5)*.24},o)),r=rand();
      if(r<.5)put("it-laptop",.24,.02,{c:pick([0xb9bcbe,0x3a3d41,0xe2e0da])});else put("it-note",.22,.03,{c:pick([0x22324a,0xa8322c,0x2c2e31])});
      if(rand()<.55)put("it-books",.33,-.31,{c:pick([0x7a3b36,0x2f4a63,0xc9b88f,0x49604e])});
      if(rand()<.55)put("it-cup",.40,.30,{c:pick([0x2f4a63,0xd9d5ca,0x6d7f6f,0xb5563f])});
      if(rand()<.42)c.part("it-bag",q.x+q.s*(out+.06),0,q.z+.40,{yaw:face+PI+(rand()-.5)*.6,c:pick([0x2b3038,0x4a5a4c,0x7a5a42,0x3b4d68])});
    }
    // 칸막이 좌석 열두 자리: 가운데와 옆 칸막이, 긴 열람등
    const [kx,kz]=ROWS[CARREL],bulb=new T.MeshStandardMaterial({color:0xfff6e4,emissive:0xffe9c4,emissiveIntensity:1.5,roughness:.4}),black=c.mat(0x2a2c2e,.5);
    for(let i=0;i<3;i++)c.part("lib-screen",kx,.735,kz+.9*(5+2*i),{yaw:PI/2,size:[1.78,1,1],c:0xc98a4e});
    for(let i=4;i<=10;i++)c.part("lib-screen",kx,.735,kz+.9*i+(i===10?-.02:0),{size:[1.12,1,1],c:0xc98a4e});
    const glow=c.tex(128,64,(g,w,h)=>{g.save();g.scale(w,h);const a=g.createRadialGradient(.5,.5,.05,.5,.5,.5);a.addColorStop(0,"#ffe2ad99");a.addColorStop(.6,"#ffcf8038");a.addColorStop(1,"#ffcf8000");g.fillStyle=a;g.fillRect(0,0,1,1);g.restore();});
    const shine=new T.MeshBasicMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.75});
    for(let i=0;i<3;i++){const z=kz+.9*(5+2*i);c.box(.05,.014,1.6,black,kx,1.212,z);c.box(.036,.006,1.56,bulb,kx,1.202,z,{cast:false});for(const e of [-.68,.68])c.box(.014,.44,.014,black,kx,.95,z+e);
      for(const s of [-1,1])c.panel(1.7,.54,shine,kx+s*.31,.739,z,{rx:-PI/2,rz:PI/2,cast:false});}
    yield;

    /* ── 천장 매입등: 책상 줄마다 한 줄, 통로에 가로로 ── */
    const line=(x,z,n,step)=>{for(let i=0;i<n;i++)c.part("light-panel",x,H,z+step*i,{size:[.295,0,1.195]});c.lamp(x,H-.012,z+step*(n-1)/2,.3,step*(n-1)+1.2,{i:.8});};
    for(const [x,z,n] of ROWS){const m=Math.max(2,Math.round(n*.9/1.5)),s=n*.9/m;line(x,z+s/2,m,s);}
    const across=(z,xs)=>{for(const x of xs)c.part("light-panel",x,H,z,{size:[1.195,0,.295]});c.lamp((xs[0]+xs[xs.length-1])/2,H-.012,z,xs[xs.length-1]-xs[0]+1.2,.3,{i:.42});};
    across(-2.05,[-15.4,-12.4,-9.4,-6.4,-3.4,-.4,2.6,5.6,8.6]);across(8.95,[-16.4,-13.2,-10,-6.8,-3.6,-.4,2.8,6,9.2,12.4,15.6]);
    across(-4.3,[8.35,9.75]);across(-8.1,[9.2,11.2,14.4,16.6]);across(-4.4,[12.2,15.4]);
    for(const [x,z] of [[-11.8,-2.05],[.9,-2.05],[-14.6,8.95],[-2,8.95],[9.2,2.1],[14.5,8.95]])c.part("ac-cassette",x,H,z);

    /* ── 글자판 한 장: 좌석 배치도, 방 이름, 층 안내, 화장실, 비상구, 포스터, 시계 ── */
    const board=c.tex(1024,512,(g,w,h)=>{
      const F="'Noto Sans KR','Apple SD Gothic Neo',sans-serif",box=(x,y,a,b,col)=>{g.fillStyle=col;g.fillRect(x,y,a,b);},say=(t,x,y,size,col,al="left",max)=>{g.font=(size>20?"700 ":"500 ")+size+"px "+F;g.fillStyle=col;g.textAlign=al;g.fillText(t,x,y,max);};
      box(0,0,w,h,"#e9e6de");
      // 좌석 배치도: 방과 같은 자료로 그린다. 짙은 칸이 쓰는 자리
      box(0,0,520,304,"#f7f6f2");const S=13.6,U=x=>10+(x-X0)*S,V=z=>10+(z-Z0)*S*.985;g.strokeStyle="#4a5560";g.lineWidth=2;g.strokeRect(U(X0),V(Z0),36.8*S,21*S*.985);
      box(U(a0),V(b0),(a1-a0)*S,(b1-b0)*S*.985,"#cfd3d5");g.strokeRect(U(7.7),V(Z0),(X1-7.7)*S,7.4*S*.985);say(L("계단","Stairs"),U(-5.8),V(2.9),13,"#4a5560","center",60);say(L("화장실","WC"),U(3.8),V(2.9),13,"#4a5560","center",70);say(L("게이트","Gates"),U(13),V(-6.6),13,"#4a5560","center",90);
      for(const q of seats)box(U(q.x+q.s*.62)-5,V(q.z)-4.6,10,9.2,q.busy?"#30557f":"#b7cfe2");
      box(520,0,504,120,"#24405c");say(L("제3A열람실 (가)","Reading Room 3A-1"),548,58,40,"#ffffff","left",450);say("Main Library Reading Room 3A",550,94,21,"#c9d8e6","left",450);
      for(const [x,f,t,e] of [[520,"4F",L("헤리티지 라이브러리","Heritage Library"),"HERITAGE LIBRARY"],[772,"1F",L("지식문화의 전당","SNU Commons"),"SNU COMMONS"]]){box(x,120,252,152,"#2b2f34");box(x+18,206,216,2,"#d8b272");say(f,x+20,190,58,"#ffffff");say(t,x+20,233,20,"#f1e6d2","left",214);say(e,x+20,257,13,"#a8adb2","left",214);}
      for(const [x,col,skirt] of [[520,"#2d5f93",0],[646,"#b2493f",1]]){box(x,272,126,126,"#f7f6f2");g.fillStyle=col;g.beginPath();g.arc(x+63,298,11,0,7);g.fill();g.beginPath();if(skirt){g.moveTo(x+52,313);g.lineTo(x+74,313);g.lineTo(x+88,356);g.lineTo(x+38,356);}else g.rect(x+45,313,36,44);g.fill();box(x+50,357,11,30,col);box(x+66,357,11,30,col);}
      box(772,272,252,126,"#0d7a46");g.fillStyle="#eafff2";g.beginPath();g.arc(836,302,10,0,7);g.fill();g.save();g.lineCap="round";g.lineWidth=11;g.strokeStyle="#eafff2";for(const p of [[832,318,822,348],[822,348,846,364],[846,364,838,384],[822,348,806,368],[806,368,790,366],[830,322,852,336],[828,322,808,334]]){g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.stroke();}g.restore();say(L("비상구","Exit"),874,336,36,"#eafff2","left",140);say("EXIT",876,372,24,"#c5f2d8","left",140);
      // 지어낸 포스터 세 장: 글 대신 색면과 줄
      for(let i=0;i<3;i++){const x=i*173,cols=[["#f2ead8","#d9733f","#2f4a63"],["#dfe8e4","#3f7f6a","#e0b050"],["#ece4ea","#6a4b78","#e08a6a"]][i];box(x+4,308,165,200,cols[0]);g.fillStyle=cols[1];if(i===0){g.beginPath();g.arc(x+86,386,48,0,7);g.fill();}else if(i===1){for(let j=0;j<5;j++)box(x+26+j*26,346+j*9,18,96-j*9,j%2?cols[2]:cols[1]);}else{g.beginPath();g.moveTo(x+24,430);g.lineTo(x+86,336);g.lineTo(x+148,430);g.fill();g.fillStyle=cols[2];g.beginPath();g.arc(x+112,360,16,0,7);g.fill();}for(let j=0;j<4;j++)box(x+24,454+j*11,j%3===2?74:122,4,cols[2]);}
      // 시계
      g.save();g.translate(577,455);g.fillStyle="#fbfaf6";g.beginPath();g.arc(0,0,57,0,7);g.fill();g.fillStyle="#22272b";for(let i=0;i<60;i++){g.fillRect(-1,43,2,i%5?4:9);g.rotate(PI/30);}for(const [k,l,q] of [[hour/12,27,5],[hour%1,40,3]]){g.save();g.rotate(k*2*PI);g.fillRect(-q/2,-l,q,l+7);g.restore();}g.restore();
      box(634,398,390,114,"#24405c");say(L("제3A열람실 (나)","Reading Room 3A-2"),658,452,32,"#ffffff","left",300);say("→",984,464,44,"#ffffff","center");say("Reading Room 3A-2",660,484,18,"#c9d8e6","left",300);
    });
    const quads=(list,m,name)=>{const p=[],n=[],u=[],ix=[];for(const [x,y,z,ry,w,h,[a,b,e,f]] of list){const k=p.length/3,cx=Math.cos(ry),sx=Math.sin(ry);for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(x+cx*i*w/2,y+j*h/2,z-sx*i*w/2);n.push(sx,0,cx);u.push((a+(i+1)/2*e)/1024,1-(b+(1-j)/2*f)/512);}ix.push(k,k+1,k+2,k,k+2,k+3);}
      const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("normal",new T.Float32BufferAttribute(n,3));g.setAttribute("uv",new T.Float32BufferAttribute(u,2));g.setIndex(ix);const o=c.add(new T.Mesh(g,m),0,0,0,{cast:false});o.name=name;return o;};
    const E=.024,f0=b0-E,mapZ=-3.03+E;
    quads([[10.95,1.52,mapZ,0,1.16,.68,[0,0,520,304]],[9.2,2.42,-3.03+E,0,1.55,.37,[520,0,504,120]],[9.2,2.42,-3.17-E,PI,1.55,.37,[520,0,504,120]],
      [-6.75,1.55,f0,PI,.62,.374,[520,120,252,152]],[-3.65,1.55,f0,PI,.62,.374,[772,120,252,152]],
      [a1+E,1.62,.86,PI/2,.2,.2,[520,272,126,126]],[a1+E,1.62,2.67,PI/2,.2,.2,[646,272,126,126]],
      [X1-E,2.42,-.75,-PI/2,1.4,.41,[634,398,390,114]],
      [1.6,1.62,f0,PI,.46,.553,[0,304,173,208]],[2.25,1.62,f0,PI,.46,.553,[173,304,173,208]],[2.9,1.62,f0,PI,.46,.553,[346,304,173,208]]],c.mat(0xffffff,.55,{map:board}),"reading-room-signs");
    const lit=new T.MeshBasicMaterial({map:board,toneMapped:false});
    quads([[9.2,2.72,-3.03+E,0,.36,.18,[772,272,252,126]],[-5.2,2.42,f0-.02,PI,.36,.18,[772,272,252,126]],[X1-E,2.42,-8.2,-PI/2,.36,.18,[772,272,252,126]]],lit,"reading-room-exit");
    c.box(1.22,.74,.03,steel,10.95,1.52,-3.03+.008);c.box(2.1,.72,.022,c.surf("felt",{c:0x7f8f86}),2.25,1.62,b0-.006);
    {const r=new T.CircleGeometry(.19,32),uv=r.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(577+(uv.getX(i)-.5)*114)/1024,1-(455-(uv.getY(i)-.5)*114)/512);c.cyl(.205,.205,.04,black,-.85,2.45,b0-.06,{rx:PI/2,seg:28});c.add(new T.Mesh(r,c.mat(0xffffff,.55,{map:board})),-.85,2.45,b0-.083,{ry:PI,cast:false});}
    // 반납 수레 둘과 소식지 선반
    c.part("book-truck",6.84,0,5.25,{yaw:PI/2,c:0x5f7f94});c.solid(6.5,7.15,4.85,5.68);c.part("book-truck",-8.55,0,5.3,{yaw:-PI/2,c:0xc9803f});c.solid(-8.9,-8.2,4.9,5.7);
    c.part("mag-rack",a1+.21,0,.22,{yaw:PI/2,c:0xb98d5f});c.solid(a1,a1+.42,-.26,.7);

    /* ── 사람과 둘러볼 곳 ── */
    c.host({key:"reader",role:"grad",top:"#5e7d74",x:-12.2,z:9.3,dir:2.6,
      name:L("창가의 대학원생과 대화","Talk to the graduate student"),
      lines:[L("이 방에는 책장이 없고 책상만 225자리예요. 저는 인문대 쪽 창가가 좋아요. 나무가 보이거든요.","No shelves in here, just 225 desks. I like the windows on the Humanities side. You can see the trees."),
        L("누가 빨간 식물도감을 반납 수레에 두고 갔어요. 화장실 옆 파란 수레예요. 빈자리에서 펼쳐 보세요.","Someone left a red field guide on the blue book truck by the washrooms. Open it at an empty seat.")]});
    c.solid(-12.45,-11.95,9.05,9.55);
    c.spot({id:"shade",x:-17.55,z:8.6,pick:[X0+.1,1.7,8.75,.3,2,2.1],n:L("블라인드 조절","Adjust the blinds"),fn(){shut=!shut;return shut?L("블라인드를 모두 쳤어요.","Blinds closed."):L("블라인드를 다시 걷었어요.","Blinds drawn back.");}});
    c.spot({id:"exit",x:10.75,z:-8.1,r:.95,pick:[12.5,.6,-8.1,1.4,1.2,4.6],n:L("밖으로 나가기","Go outside"),fn:()=>{Rooms.close();return false;}});
    c.spot({id:"up",x:-6.75,z:-1.65,r:.79,pick:[-6.75,1.55,b0-.02,.7,.46,.1],n:L("4층 전시실로","4F exhibits"),fn(){IndoorAccess.goFloor(c.def.id,"gw-heritage");return false;}});
    c.spot({id:"media",x:-3.65,z:-1.65,r:.79,pick:[-3.65,1.55,b0-.02,.7,.46,.1],n:L("1층 미디어월로","1F media wall"),fn(){IndoorAccess.goFloor(c.def.id,"gw-mediahall");return false;}});
    c.spot({id:"seats",x:10.95,z:-2.45,r:.8,pick:[10.95,1.52,-3,1.2,.72,.12],n:L("좌석 배치도","Seat map"),fn:()=>L("225석 가운데 지금 {#}석을 쓰고 있어요. 짙은 칸이 쓰는 자리예요.","{#} of 225 seats are in use. Dark squares are taken.",used)});

    /* ── 식물도감 찾기: 수레에서 꺼내 빈자리에서 읽고 돌려 놓는다 ── */
    const red=c.mat(0x8c3825,.6),paper=c.mat(0xeee7d5,.9),guide=c.group(6.98,.985,5.25,PI/2);guide.userData.live=true;guide.rotation.x=0;
    c.box(.21,.285,.036,red,0,0,0,{to:guide});c.box(.10,.04,.003,paper,0,.05,.02,{to:guide});c.box(.202,.27,.026,paper,.006,0,0,{to:guide});
    const spread=c.tex(512,320,(g,w,h)=>{
      g.fillStyle="#efe8cd";g.fillRect(0,0,w,h);
      for(let p=0;p<2;p++){const x=28+p*256;g.fillStyle="#184544";
        if(!p){g.font="600 17px serif";g.fillText("GWANAKSAN",x,36);}
        else for(let j=0;j<5;j++){g.beginPath();g.moveTo(x,125);for(let i=0;i<202;i++)g.lineTo(x+i,52+10*j+14*Math.sin(i*.05+j)+rand()*7);g.lineTo(x+202,125);g.fillStyle=["#92b0b7","#7d999e","#557877","#3e6566","#244340"][j];g.fill();}
        g.fillStyle="#252624";for(let j=0;j<(p?17:28);j++)g.fillRect(x,52+j*8+(p?90:0),j%6===5?125:165+rand()*35,2);
        const a=g.createLinearGradient(256,0,p?301:211,0);a.addColorStop(0,"#55321790");a.addColorStop(1,"transparent");g.fillStyle=a;g.fillRect(p?256:211,0,45,h);}
    });
    const open=c.group(12.58,.735,4.89,-PI/2);open.userData.live=true;open.visible=false;
    c.box(.44,.008,.30,red,0,.005,0,{to:open});c.box(.425,.02,.285,paper,0,.019,0,{to:open});c.panel(.425,.285,c.mat(0xffffff,.87,{map:spread}),0,.0296,0,{rx:-PI/2,to:open});
    let held=false,read=false,on=true;
    c.spot({id:"guide",x:7.75,z:5.25,r:.95,pick:[6.9,.8,5.25,.6,1.1,.9],n:L("관악산 식물도감","Gwanaksan field guide"),fn(){
      if(!held){held=true;guide.visible=false;return L("도감을 꺼냈어요. 뒤쪽 긴 책상의 빈자리로 가져가세요.","Field guide in hand. Take it to the empty seat at the long desk behind you.");}
      if(!read)return L("뒤쪽 긴 책상 가운데 빈자리에서 도감을 펼쳐 보세요.","Open the guide at the empty seat halfway along the long desk.");
      held=read=false;guide.visible=true;open.visible=false;return L("도감을 수레에 다시 꽂았어요.","You put the field guide back on the truck.");
    }});
    c.spot({id:"read",x:11.35,z:4.89,r:.83,pick:[12.5,.85,4.89,.8,.5,.9],n:L("도감 펼치기","Read the field guide"),fn(){
      if(!held)return L("화장실 옆 파란 반납 수레에서 붉은 도감을 찾아보세요.","Look for the red book on the blue truck by the washrooms.");
      read=true;open.visible=true;return L("소나무는 바늘잎이 두 장씩, 잣나무는 다섯 장씩 모여 납니다. 다 읽으면 수레에 돌려주세요.","Red pine needles grow in pairs. Korean pine needles grow in fives. Return the guide when finished.");
    }});
    c.spot({id:"lamps",x:-15.08,z:4.6,r:.82,pick:[kx,1.1,4.6,1.2,.8,5.4],n:L("열람등 스위치","Reading light switch"),fn(){
      on=!on;bulb.emissiveIntensity=on?1.5:0;shine.opacity=on?.75:0;return on?L("칸막이 자리의 열람등을 켰어요.","Lights on at the divided seats."):L("칸막이 자리의 열람등을 껐어요.","Lights off at the divided seats.");
    }});
  }
});
})();
