/* 규장각한국학연구원 103동 지하 1층 전시실.
   동선과 진열장 줄은 연구원 전시 안내 평면, 껍데기와 가구는 2021~2026년 공개 사진을 눈으로 보고 맞췄다
   (근거와 치수: project/memory/gwanak-indoor-show.md). 책장, 지도, 영상은 지어낸 것이고 실제 유물 그림이 아니다. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-kyujanggak"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1];
// 화각 60/74도에 맞춰 책과 영상이 화면에 꽉 차는 자리. 가로로 든 휴대폰은 오른쪽 단추 자리를 비운다
function lens(){
  const w=window.innerWidth||1280,h=window.innerHeight||720,a=w/h;
  const widePad=h<=470&&w>=520&&(w<=880||window.matchMedia?.("(pointer:coarse)").matches);
  return {half:a*Math.tan((a<.8?37:30)*pi/180),offset:widePad?.101:0};
}
function bookEye(){
  const {half,offset}=lens();
  const d=Math.min(3.55,Math.max(offset?1.482:1.192,(1.001+offset)/half));
  // 천장(3.06m) 아래에 머물도록 높이를 누르고, 모자란 거리는 뒤로 물러나 채운다
  const up=Math.min(H-.2-1.22,.88*d);
  return [offset,1.22+up,-2.2+Math.max(.475*d,Math.sqrt(Math.max(0,d*d-up*up)))];
}
function filmEye(){
  const {half}=lens(),d=Math.min(9.3,Math.max(3.5,2.86/half));
  return [0,1.86,-6.43+d];
}
function reframe(){
  for(const id of ["book","art"]){
    if(document.querySelector('#rmCams button[data-cam="'+id+'"][aria-pressed="true"]'))Rooms.setCam(id);
  }
}
const H=3.06,bounds={x0:-26.85,x1:11.25,z0:-13.45,z1:10.65};// 벽보다 0.35m 바깥(구운 빛의 벽 지도가 진열장 뒷면에 걸리지 않게)
Rooms.register("gw-kyujanggak",{
  dong:"103",batch:true,first:true,icon:"📜",kits:["in-show","in-show-old","indoor"],
  n:L("규장각 지하 1층 전시실","Kyujanggak B1 Gallery"),
  sub:L("안내대 앞에서 오른쪽으로 돌면 전시가 시작돼요","Turn right at the desk to start the exhibition"),
  bounds,h:H,bright:.55,spawn:{x:-24.42,z:-10.16,cam:-pi/2+.123,pitch:-.054},
  cams:[
    {id:"book",n:L("그림책","Folio"),viewSpot:()=>"folio",get pos(){return bookEye();},get look(){return [lens().offset,1.22,-2.2];}},
    {id:"art",n:L("산수 영상","Landscape film"),viewSpot:()=>"screen",get pos(){return filmEye();},look:[0,2.0,-6.43]},
    {id:"gallery",n:L("전시실 전경","Overview"),pos:[8.9,2.3,-7.0],look:[-6.4,1.3,-10.6]},
    {id:"turn",n:L("책장 넘기기","Turn page"),use:"folio"},
    {id:"read",n:L("책상으로 걷기","Walk to the desk"),walk:"folio",yaw:0,pitch:.189,focus:{x:0,y:1.23,z:-2.2,within:3.16}},
    {id:"stamp",n:L("도장 찍는 곳","Stamp desk"),walk:"seal",yaw:0,pitch:.251,focus:{x:1.1,y:1.11,z:-2.2,within:2.8}},
    {id:"entrance",n:L("출구로 걷기","Walk to the exit"),walk:"exit",yaw:pi/2}
  ],
  onOpen(){window.addEventListener("resize",reframe);},
  onClose(){window.removeEventListener("resize",reframe);},
  build(c){
    const {TH:T,scene,mat,tex,box:B,cyl:C,panel:P,solid,spot}=c;
    const en=window.I18N?.lang==="en",say=t=>en?I18N.t(t):t,no={cast:false};
    const basic=(map,color=0xffffff)=>new T.MeshBasicMaterial({map,color,toneMapped:false});
    const circle=(g,x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill();};
    const sequence=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
    const random=sequence(103);
    // 재료: 꿀색 대리석, 회녹색 철판, 회백 패널, 적갈색 나무 문틀, 로비 화강석
    const honey=c.surf("marble",{c:0xb08a56}),band=c.surf("granite",{c:0x8b8781}),lobby=c.surf("granite",{c:0xa7a199}),
      stone=c.surf("granite",{c:0xa5a29d}),wallM=c.surf("paint",{c:0xcfcabd}),olive=c.surf("paint",{c:0xaba892}),
      cream=c.surf("paint",{c:0xe8ebf0}),portal=c.surf("wood-panel",{c:0x7c5136}),oak=c.surf("deco-oak",{c:0xa8764c,tint:1}),
      base=mat(0x211f1c,.6),nickel=mat(0xb9babb,.3,{metalness:.75}),seam=mat(0x9c988d,.45,{metalness:.4}),shade=mat(0x2b2621,.7),
      red=mat(0x8d3324),paper=mat(0xf3e9d2),ivory=mat(0xf0dcb0),tea=mat(0xc89742);
    const beam=(w,h,d,m,x,y,z,ry=0)=>B(w,h,d,m,x,y,z,{cast:false,ry});
    const OLIVE=0xaba892;
    // 바닥과 천장
    const floor=P(37.4,23.4,honey,-7.8,0,-1.4,{rx:-pi/2});floor.name="floor";c.floor(floor);
    P(37.4,23.4,cream,-7.8,H,-1.4,{rx:pi/2});
    P(5.8,6.13,lobby,-23.6,.004,-10.035,{rx:-pi/2});
    for(const [x,z,w,d] of [[-17.76,-6.8,5.4,.62],[-14.82,-10.4,.62,3.9],[3.9,-1.17,.62,5.62],[7.1,-1.4,.36,21.8],[-5.4,7.2,18.9,.36]])P(w,d,band,x,.003,z,{rx:-pi/2});
    function wall(x0,x1,z0,z1,m=wallM,open=0){
      const x=(x1+x0)/2,z=(z1+z0)/2,w=x1-x0,d=z1-z0;
      beam(w,H,d,m,x,H/2,z);beam(w+.012,.085,d+.012,base,x,.0425,z);beam(w+.004,.018,d+.004,base,x,H-.012,z);
      if(!open)c.partition(x0,x1,z0,z1);
    }
    // 세로 금속 이음(1.1m 마다)
    const joints=(x0,x1,z,face)=>{const n=Math.round(Math.abs(x1-x0)/1.1);for(let i=1;i<n;i++)beam(.010,H-.12,.006,seam,x0+(x1-x0)*i/n,H/2,z+.003*face);};
    const jointsZ=(z0,z1,x,face)=>{const n=Math.round(Math.abs(z1-z0)/1.1);for(let i=1;i<n;i++)beam(.006,H-.12,.010,seam,x+.003*face,H/2,z0+(z1-z0)*i/n);};

    // 진열장 하나와 그 안: 앞면 가운데(x, z), 방향 a. lay 는 놓는 차림 번호
    const put=(x,z,a)=>(id,lx,y,lz,o={})=>{
      const s=Math.sin(a),k=Math.cos(a),r=o.rx||0,h=(a+(o.yaw||0))/2,t=r/2;
      const q=[Math.cos(h)*Math.sin(t),Math.sin(h)*Math.cos(t),-Math.sin(h)*Math.sin(t),Math.cos(h)*Math.cos(t)];
      return c.part(id,x+lx*k+lz*s,y,z-lx*s+lz*k,{age:.05,...o,q});
    };
    const covers=[0xc99a45,0x31507a,0x8a3a2e,0xd8d0bb,0x4a5a48],books=["a","b","c","d"];
    function lay(p,w,k,y,z0){
      // 경사 받침 위 펼친 책, 쌓은 책, 궤, 두루마리를 칸마다 다르게
      const n=Math.max(2,Math.round(w/1.35));
      for(let i=0;i<n;i++){
        const x=(i-(n-1)/2)*(w-.5)/n,kind=(k*3+i*2+(k>>1))%7,jig=(random()-.5)*.06;
        if(kind<3||kind===6){
          const cloth=kind===1?0x7d2a24:0xb9b6a2;
          p("slant",x+jig,y,z0,{size:[kind===6?.92:.62,1,1],c:cloth});
          p(kind===6?"book-open-e":"book-open-"+books[(k+i)%4],x+jig,y+.128,z0,{rx:.415});
        }else if(kind===3){p("plinth",x,y,z0-.05,{size:[.42,.14,.44],c:0xdedbcf});p("book-pile",x,y+.14,z0-.05,{c:covers[(k+i)%5],yaw:.12*(i%2?1:-1)});}
        else if(kind===4)p("scroll-open",x,y+.004,z0+.02,{});
        else if(k%2)p("chest-book",x,y,z0-.10,{s:.86});
        else{p("book-case",x-.17,y,z0-.06,{c:0x2c4468,yaw:.1});p("book-shut",x+.18,y,z0+.05,{c:covers[(k+i+2)%5],yaw:-.18});}
        p("card",x+(kind===4?.42:.30),y,z0+.27,{});
      }
    }
    let n=0;
    function wallCase(x,z,a,w){
      const p=put(x,z,a),k=n++;p("case-wall",0,0,0,{size:[w,H/3,1],c:OLIVE,age:.08});
      const y=.735*H/3;lay(p,w,k,y,-.36);
      for(let i=0;i<(w>4.4?2:1);i++){
        const u=(i-(w>4.4?.5:0))*w*.5+(k%2?.22:-.22);
        p((k+i)%4===1?"map-sheet":"board-"+"abc"[(k+i)%3],u,y+(k+i)%4===1?y+.12:y+.16,-.712,{s:(k+i)%4===1?.94:.9});
      }
      const s=Math.sin(a),q=Math.cos(a);c.lamp(x-.10*s,2.285,z-.10*q,w-.2,.08,{ry:a,c:0xf6f6fc,i:.9});
    }
    // 바깥 고리: 위 넷, 오른쪽 셋, 아래 다섯, 왼쪽 하나. 안쪽: 영상실 둘레 둘
    const row=(centres,w,at)=>centres.forEach(u=>at(u,w));
    row([-10.81,-4.72,1.95,7.76],4.82,(x,w)=>wallCase(x,-12.34,0,w));
    row([-6.96,-.31,6.09],5.0,(z,w)=>wallCase(10.14,z,-pi/2,w));
    row([-17.57,-11.35,-5.05,1.32,7.68],4.82,(x,w)=>wallCase(x,9.54,pi,w));
    wallCase(-19.94,-1.13,pi/2,5.0);wallCase(-14.85,-1.13,-pi/2,5.0);wallCase(-10.35,-6.75,pi,4.85);
    c.partition(-14.8,10.9,-13.1,-12.31);c.partition(10.11,10.9,-13.1,10.3);c.partition(-20.7,10.9,9.51,10.3);c.partition(-20.7,-19.91,-5.41,3.14);
    const post=(x0,x1,z0,z1)=>wall(x0,x1,z0,z1,olive,1);
    for(const [a,b] of [[-14.80,-13.22],[-8.40,-7.13],[-2.31,-.46],[4.36,5.35],[10.17,10.9]])post(a,b,-13.1,-12.34);
    for(const [a,b] of [[-12.34,-9.46],[-4.46,-2.81],[2.19,3.59],[8.59,10.3]])post(10.14,10.9,a,b);
    for(const [a,b] of [[-20.7,-19.98],[-15.16,-13.76],[-8.94,-7.46],[-2.64,-1.09],[3.73,5.27],[10.09,10.14]])post(a,b,9.54,10.3);
    for(const [a,b] of [[-5.41,-3.63],[1.37,3.14]])post(-20.7,-19.94,a,b);
    // 기둥에 거는 세로 천 배너
    const flags=[0xd8c9a6,0x7d3a30,0x35505f,0xcfc7b0];
    [[-7.77,-12.335,0],[-1.38,-12.335,0],[10.135,-3.63,-pi/2],[10.135,2.89,-pi/2],[-14.46,9.535,pi],[-1.86,9.535,pi],[4.5,9.535,pi],[-8.2,9.535,pi],[-14.02,-12.335,0]]
      .forEach(([x,z,a],i)=>c.part("banner-"+"ab"[i%2],x,.20,z,{yaw:a,c:flags[i%4],age:.05,s:.98}));
    // 가운데 영상실(막힌 덩어리)과 'ㄷ' 자 진열장 방
    c.partition(-14.85,-4.09,-6.75,4.41);
    const skin=(x0,x1,z0,z1)=>wall(x0,x1,z0,z1,wallM,1);
    skin(-14.85,-12.78,-6.75,-5.9);skin(-7.92,-4.09,-6.75,-6.53);skin(-14.85,-14.0,-6.75,-3.63);skin(-14.85,-14.0,1.37,4.41);skin(-14.85,-4.09,4.19,4.41);skin(-4.31,-4.09,-6.75,4.41);
    wall(-4.09,4,-6.75,-6.53);wall(-4.09,4,4.19,4.41);wall(3.78,4,-6.53,-4.01);wall(3.78,4,1.65,4.19);
    joints(-7.9,4,-6.75,-1);joints(-14.8,4,4.41,1);jointsZ(-6.5,4.1,-4.09,1);joints(-4,3.7,-6.53,1);joints(-4,3.7,4.19,-1);
    // 영상실 입구: 검은 휘장이 드리운 문
    beam(1.5,2.36,.10,shade,-5.98,1.18,-6.77);beam(1.30,2.26,.04,mat(0x0e0e10,1),-5.98,1.13,-6.80);
    for(let i=0;i<13;i++)C(.045,.05,2.22,mat(0x17171a,1),-6.56+i*.097,1.12,-6.80,{...no,seg:8});
    // 로비 벽(화강석)과 들어오는 길
    wall(-26.5,-20.7,-6.97,10.3,stone);wall(-20.81,-20.58,-8.51,-6.97,stone);wall(-20.81,-20.58,-13.1,-11.81,stone);wall(-14.85,-14.66,-9.04,-6.75);
    P(5.8,H,stone,-23.6,H/2,-13.09);P(6.13,H,stone,-26.49,H/2,-10.03,{ry:pi/2});P(5.93,H,wallM,-17.70,H/2,-13.09);
    beam(5.75,.085,.012,base,-17.7,.0425,-13.08);joints(-20.5,-14.9,-13.09,1);
    for(const z of [-5.54,3.27]){wall(-20.7,-19.18,z-.13,z+.13);wall(-16.61,-14.85,z-.13,z+.13);}
    // 적갈색 나무 문틀: 기둥 폭 0.45, 위 0.4, 안 높이 2.4m
    function gate(x,z,w,turn=0){
      const g=c.group(x,0,z,turn),put=(l,h,d,m,u,y,v=0)=>B(l,h,d,m,u,y,v,{to:g,cast:false});
      put(w+.02,H-2.8,.30,wallM,0,(H+2.8)/2);put(w,.40,.62,portal,0,2.60);
      for(const s of sides){put(.45,2.40,.62,portal,(w/2-.225)*s,1.20);put(.46,.05,.64,base,(w/2-.225)*s,.025);}
      const co=Math.cos(turn),si=Math.sin(turn);
      for(const s of sides){const u=(w/2-.225)*s;solid(x+u*co-.32,x+u*co+.32,z-u*si-.32,z-u*si+.32);}
    }
    gate(-17.755,-6.80,5.70);gate(-14.82,-10.93,4.10,pi/2);gate(3.89,-1.17,5.70,pi/2);
    // 유리 미닫이문 네 짝: 안쪽 두 짝이 열려 있다
    function sliding(x,open){
      for(const s of sides){
        const z=-10.16+1.235*s;c.part("glass-wall",x,0,z,{size:[.82,2.42,1],yaw:pi/2,age:.05});
        c.part("glass-wall",x+.075,0,open?z:-10.16+.41*s,{size:[.82,2.42,1],yaw:pi/2,age:.05});
        c.part("pull-long",x+.082,.82,open?z-s*.33:-10.16+.10*s,{size:[1,.62,1],yaw:pi/2,age:.05});
        beam(.12,2.5,.07,nickel,x+.03,1.25,-10.16+1.66*s);solid(x-.1,x+.16,z-.42,z+.42);
      }
      beam(.24,.16,3.36,nickel,x+.03,2.50,-10.16);beam(.20,.012,3.3,nickel,x+.03,.007,-10.16);
    }
    sliding(-20.72,true);beam(.23,H-2.58,3.32,stone,-20.695,(H+2.58)/2,-10.16);
    sliding(-26.36,false);P(3.2,2.42,mat(0xd9d3c6,.9),-26.47,1.21,-10.16,{ry:pi/2});P(3.2,.5,mat(0x9a958c,.6),-26.465,.25,-10.16,{ry:pi/2});
    // 안내대, 의자, 소책자 선반
    beam(.62,.96,2.40,oak,-16.52,.48,-11.86);beam(.74,.035,2.52,mat(0xd9d5ca,.35),-16.52,.978,-11.86);beam(.60,.08,2.36,base,-16.53,.04,-11.86);
    beam(.03,.34,.54,mat(0x17181a,.4),-16.42,1.24,-12.2);beam(.05,.16,.06,base,-16.38,1.06,-12.2);beam(.2,.012,.22,base,-16.38,1.0,-12.2);
    c.part("chair-mesh",-15.62,0,-12.35,{yaw:-pi/2+.35,c:0x2f3236,age:.06});
    solid(-16.931,-16.11,-13.10,-10.62);solid(-15.9,-15.35,-12.65,-12.05);solid(-15.87,-15.35,-11.51,-10.98);
    c.part("board-b",-18.9,1.12,-13.085,{age:.05});c.part("board-c",-17.7,1.12,-13.085,{age:.05});
    c.part("plinth",-18.3,0,-12.82,{size:[1.7,.82,.42],c:0xcfcabd,age:.05});c.part("book-case",-18.7,.82,-12.80,{c:0x2c4468,age:.05});c.part("book-shut",-18.2,.82,-12.78,{c:0xc99a45,yaw:.2,age:.05});c.part("book-shut",-17.8,.82,-12.80,{c:0x8a3a2e,yaw:-.12,age:.05});
    solid(-19.2,-17.4,-13.1,-12.58);
    // 로비의 접이 지도 넉 장
    beam(4.7,1.62,.05,portal,-23.6,1.66,-13.06);
    for(let i=0;i<4;i++)c.part("map-sheet",-23.6+(i-1.5)*1.09,i%2?2.34:1.0,-13.03,{s:1.05,age:.05,q:i%2?[0,0,1,0]:[0,0,0,1]});
    c.part("card-wall",-20.98,1.25,-13.08,{s:1.3,age:.04});c.part("stanchion",-25.4,0,-12.25,{age:.05});c.part("stanchion",-21.8,0,-12.25,{age:.05});
    beam(3.6,.022,.022,red,-23.6,.80,-12.25);for(let i=0;i<4;i++){c.part("spot",-23.6+(i-1.5)*1.25,H,-11.75,{yaw:pi,c:0xf0efec,age:.04});c.lamp(-23.6+(i-1.5)*1.25,H-.2,-11.85,.08,.08,{c:0xf6f6fc,i:14});}solid(-25.55,-21.65,-13.1,-12.12);

    // 책상형 진열장 두 개씩 세 벌과 그 위 긴 설명판
    const plate=basic(tex(1024,176,(g,w,h)=>{
      g.fillStyle="#efece3";g.fillRect(0,0,w,h);g.fillStyle="#7a3a2a";g.fillRect(30,24,170,12);
      for(let k=0;k<4;k++){g.fillStyle="#6b6e70";for(let j=0;j<9;j++)g.fillRect(30+k*248,54+j*12,(j===8?90:178)+random()*26,3);
        if(k%2){g.fillStyle="#d9cfb4";g.fillRect(30+k*248,52,208,104);g.strokeStyle="#5d5140";g.lineWidth=3;for(let j=0;j<7;j++){g.beginPath();for(let x=0;x<200;x+=6)g.lineTo(34+k*248+x,72+j*12+Math.sin(x*.05+j)*5);g.stroke();}}}
    }));
    function desks(x,z,a){
      const s=Math.sin(a),k=Math.cos(a);
      for(const i of sides){
        const u=i*.955,p=put(x+u*k,z-u*s,a);p("case-desk",0,0,0,{size:[1.9,1,1],c:0x3f3833,age:.08});
        // 받침 기울기에 맞춰 눕힌 책과 카드(앞이 낮다)
        const y=v=>.755+.305*(v+.43)/.84;
        const m=n++;p("book-open-"+books[m%4],-.42,y(0)+.012,0,{rx:.347});p(m%2?"book-open-"+books[(m+1)%4]:"book-shut",.42,y(.02)+.012,-.02,{rx:.347,c:covers[m%5]});
        p("card",-.42,y(-.27)+.006,.27,{});p("card",.42,y(-.27)+.006,.27,{});
      }
      P(3.5,.60,plate,x-.455*s,1.72,z-.455*k,{ry:a});
      const w=1.95*Math.abs(k)+.47*Math.abs(s),d=1.95*Math.abs(s)+.47*Math.abs(k);solid(x-w,x+w,z-d,z+d);
      c.lamp(x-.05*s,1.36,z-.05*k,3.4,.03,{ry:a,c:0xf6f6fc,i:.9});
    }
    desks(-3.61,-1.17,pi/2);desks(0,3.71,pi);
    for(const i of sides){const p=put(i*.955,-6.05,0);p("case-desk",0,0,0,{size:[1.9,1,1],c:0x3f3833,age:.08});p("scroll-open",0,.935,-.02,{rx:.347});p("card",.5,.81,.27,{});}
    solid(-4.145,4.145,-7,-5.62);

    // 천장: 가장자리에서 들어온 검은 레일 홈과 스포트, 둥근 매입등
    const slot=(x0,z0,x1,z1,aim)=>{
      const w=Math.abs(x1-x0),d=Math.abs(z1-z0),len=w+d,wide=w>d;
      c.part("slot",(x0+x1)/2,H,(z0+z1)/2,{size:[len,1,1],yaw:wide?0:pi/2,age:.04});
      const k=Math.max(2,Math.round(len/1.7));
      for(let i=0;i<k;i++){const t=(i+.5)/k,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;c.part("spot",x,H-.002,z,{yaw:aim+(i%2?.22:-.22),c:0xf0efec,age:.04});
        c.lamp(x+Math.sin(aim)*.10,H-.20,z+Math.cos(aim)*.10,.08,.08,{c:0xf6f6fc,i:9});}
    };
    slot(-14.0,-11.15,9.0,-11.15,pi);slot(-14.0,-7.85,3.6,-7.85,0);slot(8.95,-11.15,8.95,8.35,pi/2);slot(5.1,-7.85,5.1,5.5,-pi/2);
    slot(-19.0,8.35,8.95,8.35,0);slot(-14.0,5.5,3.6,5.5,pi);slot(-18.75,-5.0,-18.75,2.9,-pi/2);slot(-16.05,-5.0,-16.05,2.9,pi/2);
    slot(-2.9,-5.0,2.9,-5.0,pi);slot(-2.75,-4.6,-2.75,2.5,-pi/2);slot(-2.9,2.75,2.9,2.75,0);
    for(const x of [-24.82,-22.4,-19.3,-16.4,-12.6,-9.2,-5.8,-2.4,1.0,4.4,7.05])for(const z of [-10.2,-9.5,-4.4,-1.2,2.0,6.95]){
      const foyer=x<-20.7;if(foyer!==(z===-10.2)&&(foyer||z===-10.2))continue;
      if(foyer?z>-7:x<-15&&z>-7&&Math.abs(x+17.4)>2||x>-15&&x<4.2&&z>-7&&z<4.5)continue;
      c.part("downlight",x,H,z,{s:.9,age:.04});c.lamp(x,H-.01,z,.14,.14,{c:0xf6f6fc,i:foyer?12:9});
    }
    // 막힌 영상실 안의 등: 보이지 않지만 구운 빛의 평균과 반사 그림이 방 한가운데(영상실)를 기준으로 셈한다
    for(const x of [-12.6,-9.5,-6.4])for(const z of [-4.6,-1.2,2.2])c.lamp(x,H-.01,z,.14,.14,{c:0xf6f6fc,i:9});
    // 바닥 매입등(영상실 둘레)
    for(let i=0;i<6;i++)c.part("uplight",-13.6+i*3.1,.001,4.82,{s:.7,age:.05});

    // 안내 글자는 그림 한 장에 모아 나눠 쓴다
    const words=[
      ["title",L("규장각 전시실","Kyujanggak Gallery"),"#3a2a20","#f4ead6"],["go",L("전시실  →","Gallery  →"),"#3d4a45","#f4ead6"],
      ["desk",L("안내","Information"),"#d9d5ca","#3a2a20"],["film",L("영상실","Film room"),"#17171a","#e9dcc0"],
      ["out",L("나가는 곳","EXIT"),"#1d5a3a","#f2fff4"],["folio",L("그림책  →","Folio  →"),"#523728","#f4ead6"]];
    const labels=basic(tex(512,words.length*96,(g,w)=>{
      words.forEach(([,t,bg,ink],i)=>{g.fillStyle=bg;g.fillRect(0,i*96,w,96);g.fillStyle=ink;g.font="bold 50px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(say(t),w/2,i*96+50,w-40);});
    }));
    function word(key,w,x,y,z,ry=0){
      const i=words.findIndex(q=>q[0]===key),k=words.length,geo=new T.PlaneGeometry(w,w*96/512),uv=geo.attributes.uv;
      for(let j=0;j<4;j++)uv.setY(j,1-(i+1-uv.getY(j))/k);
      return c.add(new T.Mesh(geo,labels),x,y,z,{ry,cast:false});
    }
    word("title",2.3,-20.845,2.80,-10.16,-pi/2);word("go",1.2,-14.88,1.55,-7.9,-pi/2);word("desk",.74,-16.835,.66,-11.3,-pi/2);
    word("film",.86,-5.98,2.52,-6.80,pi);word("folio",1.3,-7.2,1.6,4.425,0);word("out",1.0,-26.22,2.78,-10.16,pi/2);
    c.part("board-a",-11.2,.95,4.42,{age:.05});c.part("board-c",-9.9,.95,4.42,{age:.05});c.part("board-b",.4,.95,4.42,{age:.05});c.part("board-a",1.7,.95,4.42,{age:.05});

    // 지어낸 산수 그림. 영상 벽과 체험용 그림책이 함께 쓴다
    function landscape(g,style){
      const rng=sequence(103+style),autumn=style===1,winter=style===2;
      const sky=g.createLinearGradient(0,0,0,512);
      sky.addColorStop(0,winter?"#284760":autumn?"#853c33":"#10494e");
      sky.addColorStop(.61,winter?"#dfeafa":"#f2cf95");sky.addColorStop(1,"#fdf5d2");
      g.fillStyle=sky;g.fillRect(0,0,1024,512);
      circle(g,284,121,42,winter?"#fff9dc":"#ec5933");
      circle(g,755,97,32,"#fff9dc");
      for(let j=0;j<51;j++){
        const x=rng()*1090,y=45+rng()*168;
        g.fillStyle="#fff8d425";g.beginPath();g.ellipse(x,y,20+rng()*120,1+rng()*3,0,0,pi*2);g.fill();
      }
      const palette=winter?["#ccdced","#a0bbce","#7e9ab2","#557691","#355266","#203c4e"]:
        autumn?["#edd3a4","#d5a169","#cd7843","#974637","#6b3534","#3b3436"]:
        ["#bedaac","#82b09b","#438683","#276261","#153e42","#112d32"];
      for(let j=0;j<6;j++){
        g.beginPath();g.moveTo(0,510);
        for(let x=0;x<=1024;x+=2){
          const y=201+j*43-(65*Math.cos((x-512+j*17)/35)+28*Math.cos(x/16+j)+12*Math.sin(x/8))*(.84-j*.065)-rng()*5;
          g.lineTo(x,y);
        }
        g.lineTo(1024,510);g.closePath();
        g.fillStyle=palette[j];g.fill();g.strokeStyle="#fff1bdab";g.lineWidth=1.65;g.stroke();
        g.save();g.clip();
        for(let k=0;k<490;k++){
          const x=rng()*1024,y=120+rng()*360;
          g.beginPath();g.moveTo(x,y);g.lineTo(x+rng()*13-8,y+8+rng()*17);
          g.strokeStyle=k%2?"#092b342e":"#ffeebb25";g.lineWidth=.78+rng();g.stroke();
        }
        g.restore();
      }
      for(const s of sides){
        g.save();g.translate(s>0?0:1024,0);g.scale(s,1);
        g.beginPath();g.moveTo(33,512);g.bezierCurveTo(122,455,77,347,129,228);
        g.strokeStyle="#33251a";g.lineWidth=21;g.stroke();
        for(let j=0;j<10;j++){
          const x=j%2?38+rng()*34:136+rng()*94,y=173+j*22;
          g.beginPath();g.moveTo(128-j*3,y+54);g.lineTo(x,y);
          g.strokeStyle="#35291e";g.lineWidth=8;g.stroke();
          for(let i=0;i<16;i++){
            const r=8+rng()*19,X=x+(rng()-.5)*103,Y=y-rng()*20;
            circle(g,X,Y,r,winter?"#d5e6ed":"#bf9f54");circle(g,X,Y+3,r,autumn?"#923324":winter?"#213d48":"#102c2b");
          }
        }
        g.restore();
      }
      g.fillStyle=winter?"#8fbacc":"#467b76";g.fillRect(0,455,1024,57);
      for(let i=0;i<135;i++){
        const x=rng()*1024,y=458+rng()*54;
        g.strokeStyle="#fff1baaf";g.lineWidth=1.75;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+8,y-6,x+18,y);g.stroke();
      }
    }
    // 'ㄷ' 자 방 안쪽 벽: 벽을 채운 산수 영상(지어낸 그림). 안개가 천천히 지나간다
    const art=tex(1024,512,g=>landscape(g,0)),fw=5.6,fh=1.72;art.repeat.set(.94,.60);art.offset.set(.03,.275);
    const face=basic(art);beam(fw+.10,fh+.10,.04,mat(0x141416,.7),0,2.06,-6.515);
    const film=P(fw,fh,face,0,2.06,-6.49);film.userData.live=true;
    const haze=tex(256,64,(g,w,h)=>{for(let i=0;i<26;i++){const x=random()*w,y=20+random()*30,r=10+random()*26,f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,"rgba(255,250,232,.20)");f.addColorStop(1,"rgba(255,250,232,0)");g.fillStyle=f;g.fillRect(0,0,w,h);}},1,1);
    const mist=new T.MeshBasicMaterial({map:haze,transparent:true,depthWrite:false,toneMapped:false}),veil=P(fw,fh,mist,0,2.06,-6.482);veil.userData.live=true;
    c.window(0,2.06,-6.44,fw,fh,{ry:0,sky:.16});
    const calm=!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    c.anim(t=>{if(!calm)haze.offset.x=t*.012%1;});
    spot({id:"screen",pick:[0,2.06,-6.45,fw,fh,.2],x:0,z:-5.12,n:L("영상 빛깔 바꾸기","Change the film's light"),r:.84,fn(){
      const dim=face.color.r===1;
      face.color.setHex(dim?0xaedafa:0xffffff);Rooms.setCam("art");
      return dim?L("푸른빛 아래 겹겹이 놓인 능선을 따라가 보세요.","Trace the layers of ridges in the cool light."):
        L("따뜻한 빛이 돌아오고 소나무의 금빛 윤곽이 드러납니다.","Warm light reveals the gold outlines of the pines.");
    }});

    // 체험용 그림책을 놓은 낮은 탁자와 도장
    const z=-2.2,green=c.surf("fabric",{c:0x55665a}),metal=mat(0x3a3431,.45,{metalness:.35});
    beam(3.05,.045,1.30,oak,0,.995,z);beam(2.90,.10,1.16,metal,0,.92,z);
    for(const s of sides){beam(.05,.87,1.10,metal,s*1.36,.435,z);beam(.34,.02,1.16,metal,s*1.36,.01,z);}
    beam(2.70,.34,.03,metal,0,.62,z-.35);solid(-1.54,1.54,z-.67,z+.67);
    c.part("book-pile",-1.12,1.018,z-.05,{c:0x31507a,yaw:.17,age:.05});c.part("card",-.98,1.018,z+.42,{age:.04});
    c.part("seal-box",1.10,1.018,z-.08,{c:0xc9a55a,age:.05,s:1.05});beam(.20,.022,.18,red,1.12,1.03,z+.26);beam(.16,.012,.14,mat(0x5a1510,.6),1.12,1.044,z+.26);
    for(const x of [-.7,.7]){c.part("downlight",x,H,z+.2,{s:1,age:.04});c.lamp(x,H-.01,z+.2,.14,.14,{c:0xf6f6fc,i:14});}
    const cradle=c.group(0,1.227,z);
    cradle.rotation.x=-1.076;
    B(1.704,.89,.05,green,0,0,-.061,{to:cradle});
    B(1.64,.855,.039,tea,0,0,-.029,{to:cradle});
    for(const s of sides){
      B(.77,.796,.067,ivory,s*.39,0,.025,{to:cradle});
      for(let k=0;k<5;k++)B(.033,.016,.066,red,s*.785,k*.153-.306,.028,{to:cradle,cast:false});
    }
    const titles=[
      (en?"Painted hills":L("산수 그림책","Painted hills")),(en?"Autumn ridges":L("단풍이 드는 날","Autumn ridges")),(en?"Pines in snow":L("눈 내린 솔숲","Pines in snow"))
    ];
    const lines=[
      L("산등성이 사이로 금실처럼 이어지는 선을 찾았나요?","Can you find the thread of gold between the ridges?"),
      L("나뭇잎이 붉어지니 멀리 있던 능선이 가까워 보여요.","Red foliage brings the distant peaks closer."),
      L("눈을 이고 선 소나무가 보이나요? 오른쪽에 기념 도장이 있어요.","See the snow on the pines? There is a souvenir seal on the right.")
    ];
    let page=0,sealed=false;
    function paint(g,w,h){
      g.fillStyle="#e8c792";g.fillRect(0,0,w,h);
      const rng=sequence(1314+page);
      for(const a of [0,w/2]){
        const f=g.createLinearGradient(a,0,a+512,0);
        f.addColorStop(0,a?"#926239":"#f5dfa9");f.addColorStop(.16,"#fff1c9");f.addColorStop(.85,"#f6e4ba");
        f.addColorStop(1,a?"#f5dfa9":"#926239");g.fillStyle=f;g.fillRect(a,0,512,h);
        for(let i=0;i<2500;i++){g.fillStyle="#5f33101d";g.fillRect(a+512*rng(),h*rng(),rng()*3.2,1);}
        g.strokeStyle="#714a2f";g.lineWidth=2;g.strokeRect(a+30,25,452,462);
        g.lineWidth=1;g.strokeRect(a+38,33,436,446);
      }
      g.save();g.translate(54,49);g.scale(.394,.81);landscape(g,page);g.restore();
      g.textAlign="center";g.fillStyle="#36251a";g.font="bold 52px serif";g.fillText(titles[page],768,208,400);
      g.fillStyle="#704524";g.font="22px serif";g.fillText((en?"Kyujanggak Gallery":L("규장각 전시실","Kyujanggak Gallery")),768,271,398);
      g.fillText("0"+(page+1)+"  /  03",768,347);
      if(sealed){
        g.save();g.translate(904,400);g.rotate(-.13);g.fillStyle="#a7331b";g.fillRect(-48,-48,96,96);
        g.strokeStyle="#ffe5b5";g.lineWidth=3;g.strokeRect(-42,-42,84,84);
        g.fillStyle="#ffe5b5";g.font="bold 30px serif";g.fillText((en?"103":L("기념","103")),0,10,74);g.restore();
      }
    }
    const pages=tex(1024,512,paint);
    P(1.55,.787,basic(pages),0,0,.061,{to:cradle});
    const flip=c.group(0,0,.064,0,cradle);flip.userData.live=true;flip.visible=false;
    const sheet=mat(0xffedbc,.92,{side:T.DoubleSide});
    P(.771,.787,sheet,.386,0,0,{to:flip});
    const repaint=()=>{paint(pages.image.getContext("2d"),1024,512);pages.needsUpdate=true;};
    const motion=!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let progress=1;
    c.anim((t,dt)=>{
      if(!flip.visible)return;
      progress=Math.min(1,progress+dt*2.9);
      flip.rotation.y=-pi*progress*progress*(3-2*progress);
      if(progress>=1)flip.visible=false;
    });
    spot({id:"folio",pick:[0,1.23,-2.17,1.71,.516,.878],x:0,z:-.694,r:.86,n:L("그림책 넘기기","Turn the illustrated page"),fn(){
      page=(page+1)%titles.length;repaint();progress=0;flip.visible=motion;flip.rotation.y=0;
      Rooms.setCam("book");return lines[page];
    }});
    spot({id:"seal",pick:[1.116,1.14,-2.14,.436,.4,.578],x:1.1,z:-.694,r:.73,n:L("기념 도장 찍기","Stamp the gallery book"),fn(){
      Rooms.setCam("book");
      if(sealed)return L("오른쪽 아래에 기념 도장을 찍어 두었어요.","Your stamp is in the lower right corner.");
      sealed=true;repaint();return L("전시용 그림책에 기념 도장을 찍었어요.","You stamped the gallery’s illustrated book.");
    }});
    c.host({key:"kyujanggak",role:"grad",top:"#274543",x:-15.61,z:-11.25,dir:-pi/2,tx:-17.319,tz:-11.23,
      name:L("전시 안내원과 대화","Talk to the guide"),
      lines:[L("정조가 세운 왕실 도서관 규장각에서 시작된 이야기예요.","This story begins with Kyujanggak, the royal library founded by King Jeongjo."),
        L("가운데 그림책은 체험용이에요. 책장을 넘기면 같은 산의 계절이 바뀌어요.","The gallery book is for visitors. Turn the pages to see the same hills in different seasons.")]});
    spot({id:"exit",x:-25.55,z:-10.16,r:.72,n:L("전시실 나가기","Leave the gallery"),fn(){Rooms.close();return false;}});
  }
});
})();
