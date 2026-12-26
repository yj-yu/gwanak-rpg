/* 관악학생생활관 아고리움 920동. 1층 사랑채(공부와 독서, 작은 음악회)와 지하 1층 다인홀(120여 석 강연장)
   근거: https://snudorm.snu.ac.kr 생활관소개 > 시설예약(다인홀 전경 사진), 작은 음악회 공지(선착순 50명)
   다인홀은 사진에 맞췄다: 평평한 바닥, 두 층 천장과 간접등, 주황 갈색 나무 걸레받이와 나무살 벽, 연수 책상과 메시 의자.
   사랑채는 안을 찍은 사진을 찾지 못해 같은 건물의 마감으로 어림했다. 종과 악보 놀이는 게임이 더한 것이다. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-agorium"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1];
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const lounge=L("아고리움 1층 사랑채","Agorium 1F Sarangchae"),hall=L("지하 1층 다인홀","B1 Dain Hall");
const edit=L("악보 만들기","Compose"),play=L("미리 듣기","Preview"),guide=L("공연 안내","Program"),
 show=L("종 울리기","Ring the bells"),lights=L("화면 배경 바꾸기","Change the screen"),seat=L("앉아서 감상","Watch seated"),
 exit=L("출구","Exit"),back=L("걷기로 돌아가기","Back to floor");
const names=["C","D","E","G","A"],palette=[0xf9856a,0xfac758,0x75e2be,0x69bcff,0xc599ff];
const walk=(id,n,yaw=0,pitch=0)=>({id,n,walk:id,yaw,pitch});
const TOP=[3.3,3.12],LOW=[2.92,2.72];// 가운데 천장과 둘레 낮은 천장 높이(사랑채, 다인홀)
for(const lower of [false,true]){
 const dest=lower?lounge:hall,depth=lower?11:7;
 Rooms.register(lower?"gw-dain":"gw-agorium",{
  dong:"920",floor:lower?-1:1,n:lower?hall:lounge,icon:"🎶",first:true,batch:true,h:TOP[+lower],
  kits:["indoor","indoor-desk","indoor-fix","indoor-door","indoor-floor","in-show-stage",...(lower?[]:["indoor-store","indoor-small","in-art","in-art-upright"])],
  sub:lower?L("사랑채에서 만든 곡을 다섯 개의 종으로 연주해 보세요.","Play your Sarangchae tune on five bells."):
   L("색깔 핀으로 여덟 박자를 채우고 지하 다인홀로 내려가세요.","Set eight beats with coloured pins, then take the lift down to Dain Hall."),
  bounds:{x0:-8,x1:8,z0:-depth,z1:depth},bright:lower?.86:.84,spawn:{x:0,z:lower?8.9:3.55,cam:0,pitch:lower?-.03:-.047},
  liftSpawn:{x:-4,z:depth-2.05,cam:-.43,pitch:-.04},
  cams:[...lower?[walk("show",show,0,.02),walk("lights",lights,0,.14),walk("seat",seat,0,-.04)]:
    [walk("edit",edit,0,-.05),walk("play",play,.31,-.02),walk("guide",guide,.2,.04)],
    walk("lift",dest,pi,-.05),walk("exit",exit,pi,-.03)],
  build(c){build(c,lower,depth,dest);},onClose:quiet
 });
}
function build(c,lower,depth,dest){
 const {TH:T,box:B,panel:P,mat:M,tex,solid,spot,visitData:d}=c;
 d.notes??=[0,2,3,1,4,3,2,0];d.theme??=0;
 const night=PlayKit.hour()<6||PlayKit.hour()>=19,rain=PlayKit.rain(),off={cast:false};
 const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
 const H=TOP[+lower],F=LOW[+lower],IN=5.55,DEEP=depth-2.35;
 // 마감: 미색 벽, 주황 갈색 나무 걸레받이와 나무살, 갈색 무늬 흡음 천장, 흰 둘레 천장
 const wall=c.surf("paint",{c:0xeae4d7}),wood=c.surf("wood-panel",{c:0xa9744e}),slat=c.surf("wood-slat",{c:0xa06f4c}),
  field=lower?c.surf("ceil-tile",{c:0x9c8e70}):c.surf("wood-perf",{c:0xc9a274}),white=c.surf("paint",{c:0xf1efe9}),
  cove=flat(lower?0xe9ffdf:0xfff0d4),dark=M(0x1d1e20,.5),steel=M(0xb9bcbe,.32,{metalness:.75}),brass=M(0xc79a4c,.33,{metalness:.55});
 const at=(w,h,l,m,x,y,z,o=off)=>B(w,h,l,m,x,y,z,o);
 const floor=P(16,depth*2,lower?c.surf("porcelain",{c:0x4f4f50}):c.surf("oak",{c:0xb78f63,tint:1}),0,0,0,{rx:-pi/2});floor.name="floor";c.floor(floor);
 P(16,H,wall,0,H/2,-depth);P(16,H,wall,0,H/2,depth,{ry:pi});
 if(lower)for(const s of sides)P(depth*2,H,wall,8*s,H/2,0,{ry:-s*pi/2});
 // 천장: 가운데가 한 단 높고 그 틈에 간접등이 숨는다. 낮은 쪽 끝은 둥글다
 P(IN*2+.6,DEEP*2+.6,field,0,H-.002,0,{rx:pi/2});
 for(const s of sides){
  at(8-IN,H-F,depth*2,white,s*(8+IN)/2,(H+F)/2,0);at(IN*2,H-F,depth-DEEP,white,0,(H+F)/2,s*(depth+DEEP)/2);
  c.cyl((H-F)/2,(H-F)/2,DEEP*2,white,s*IN,(H+F)/2,0,{rx:pi/2,seg:16,cast:false});c.cyl((H-F)/2,(H-F)/2,IN*2,white,0,(H+F)/2,s*DEEP,{rz:pi/2,seg:16,cast:false});
  at(.03,.03,DEEP*2-.4,cove,s*(IN-(H-F)/2-.03),H-.03,0);at(IN*2-.4,.03,.03,cove,0,H-.03,s*(DEEP-(H-F)/2-.03));
  c.lamp(s*(IN-(H-F)/2-.03),H-.05,0,.05,DEEP*2-.4,{c:lower?0xf0ffe8:0xfff0d4,i:1.1});c.lamp(0,H-.05,s*(DEEP-(H-F)/2-.03),IN*2-.4,.05,{c:lower?0xf0ffe8:0xfff0d4,i:1.1});
  // 걸레받이
  at(.022,.12,depth*2,wood,s*7.988,.06,0);at(16,.12,.022,wood,0,.06,s*(depth-.012));
 }
 const light=(x,y,z,s,i)=>{c.part("downlight",x,y,z,{s,age:.04,c:0xfff3de});c.lamp(x,y-.012,z,.14*s,.14*s,{c:0xfff6ea,i:i*6});};
 for(let j=0;j<(lower?6:3);j++)for(const x of [-3.7,0,3.7])light(x,H-.004,(j-(lower?2.5:1))*(lower?2.7:3),1.55,1.5);
 for(const s of sides)for(let j=0;j<(lower?8:5);j++)light(s*6.8,F,(j-(lower?3.5:2))*2.7,.85,.8);
 for(const s of sides)for(const x of [-4,-1.3,1.3,4])light(x,F,s*(depth-1.15),.85,.8);
 c.part("ac-cassette",-1.9,H-.004,-1.6,{age:.05});c.part("ac-cassette",1.9,H-.004,lower?4.2:1.6,{age:.05});
 if(lower)c.part("ac-cassette",-1.9,H-.004,-6.2,{age:.05});
 for(const [x,z] of [[-5.9,-2.4],[5.9,3.1]])c.part("smoke",x,F,z,{age:.04});
 // 글자는 그림 한 장에 모은다
 const words=[["lift",dest],["exit",exit],["floor",lower?"B1":"1F"],["hall",lower?hall:L("사랑채 작은 음악회","Sarangchae Concert")],["guide",guide]];
 const labels=flat(0xffffff,tex(512,words.length*96,(g,w)=>{
  words.forEach(([k,t],i)=>{const bg=k==="hall"&&!lower?"#6f3f24":k==="floor"?"#1b1d20":"#efece4";g.fillStyle=bg;g.fillRect(0,i*96,w,96);g.fillStyle=k==="floor"?"#ffb14a":bg==="#efece4"?"#33302b":"#fff1d8";g.textAlign="center";g.textBaseline="middle";g.font="bold 52px sans-serif";g.fillText(tr(t),w/2,i*96+50,w-36);});
 }));
 function word(key,w,x,y,z,ry=0){
  const i=words.findIndex(q=>q[0]===key),k=words.length,geo=new T.PlaneGeometry(w,w*96/512),uv=geo.attributes.uv;
  for(let j=0;j<4;j++)uv.setY(j,1-(i+1-uv.getY(j))/k);
  return c.add(new T.Mesh(geo,labels),x,y,z,{ry,cast:false});
 }
 // 승강기와 나가는 문(뒤쪽 벽)
 const z=depth;
 c.part("elev-frame",-4,0,z,{yaw:pi,size:[1.1,2.1,1],age:.05});for(const s of sides)c.part("elev-leaf",-4+s*.275,0,z-.01,{yaw:pi,size:[.55,2.09,1],age:.05});
 c.part("elev-panel",-4.95,1.1,z-.004,{yaw:pi,age:.04});word("lift",1.5,-4,2.52,z-.03,pi);
 c.part("frame-door",0,0,z,{yaw:pi,size:[1.92,2.2,1],c:0x5a4636,age:.05});
 for(const s of sides){c.part("leaf-glass",s*.47,0,z-.03,{yaw:pi,size:[.93,2.16,1],age:.05});c.part("pull-bar",s*.11,.75,z-.045,{yaw:pi,size:[1,.7,1],age:.05});}
 P(1.86,2.14,flat(night?0x1d2734:lower?0x77736a:0xcfdce0),0,1.08,z-.006,{ry:pi});
 c.part("exit-sign",0,2.42,z-.004,{yaw:pi,age:.04});
 for(const [x,w] of [[-4,.8],[0,1.05]])solid(x-w,x+w,z-.35,z);
 spot({id:"lift",n:dest,x:-4,z:z-1.45,r:.5,pick:[-4,1.2,z-.1,1.7,2.6,.4],fn(){IndoorAccess.goFloor(c.def.id,lower?"gw-agorium":"gw-dain");return false;}});
 spot({id:"exit",n:exit,x:0,z:z-1.45,r:.5,pick:[0,1.2,z-.1,2,2.5,.4],fn(){Rooms.close();return false;}});
 c.part("extinguisher",-2.5,0,z-.16,{yaw:pi,age:.05});c.part("switch",1.35,1.15,z-.004,{yaw:pi,age:.04});c.part("thermostat",1.55,1.15,z-.004,{yaw:pi,age:.04});
 const kit={...c,flat,at,wall,wood,slat,white,cove,dark,steel,brass,word,night,rain,H,F,depth,colours:palette.map(v=>flat(v))};
 if(lower)dain(kit);else sarangchae(kit);
}
const BOARD=1.87,PIN=1.11;// 악보판 가운데와 맨 아랫줄 핀 높이
function sarangchae(c){
 const {TH:T,box:B,panel:P,cyl:C,tex,solid,spot,flat,at,wall,wood,slat,dark,brass,word,night,rain,H,F,colours,visitData:d}=c;
 // 창: 붙박이 유리 넷씩 두 묶음, 바깥은 기숙사 마당과 산
 const pane=flat(0xffffff,tex(640,320,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,night?"#112049":rain?"#697e97":"#8fc4ea");grad.addColorStop(1,night?"#4a4458":"#eef0e2");g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(let j=0;j<3;j++){
   g.fillStyle=(night?["#32435f","#152d39","#142321"]:["#93a8ac","#5f8074","#46694f"])[j];g.beginPath();g.moveTo(0,h);
   for(let x=0;x<=w;x+=4)g.lineTo(x,96+j*34+26*Math.sin(x*pi/160+j)+6*Math.sin(x*.27+j));g.lineTo(w,h);g.fill();
  }
  for(let j=0;j<4;j++){
   const x=j*168+16,y=150+22*(j%3);g.fillStyle=night?"#3a3647":"#cbb59a";g.fillRect(x,y,120,170);
   for(let a=0;a<5;a++)for(let b=0;b<5;b++){g.fillStyle=night&&(a+b+j)%3?"#ffe3a3":"#46566a";g.fillRect(x+a*23+7,y+b*28+10,13,17);}
  }
  g.fillStyle=night?"#101a18":"#5f7f4e";g.fillRect(0,h-34,w,34);
  if(rain)for(let i=0;i<240;i++){g.fillStyle="#e3f3ff50";g.fillRect(i*139%639,i*61%319,1,12);}
 }));
 for(const s of sides){
  const y0=.86,y1=2.56,ry=-s*pi/2;
  P(14,y0,wall,s*8,y0/2,0,{ry});P(14,H-y1,wall,s*8,(H+y1)/2,0,{ry});
  for(const [a,b] of [[-7,-6.34],[-.66,-.34],[5.34,7]])P(b-a,y1-y0,wall,s*8,(y0+y1)/2,(a+b)/2,{ry});
  for(const z of [-3.5,2.5]){
   P(5.68,1.74,pane,s*8.10,1.71,z,{ry});at(.16,.035,5.72,wood,s*7.93,y0-.01,z);
   for(let i=0;i<4;i++)c.part("win-fix",s*8.0,y0,z+(i-1.5)*1.42,{yaw:ry,size:[1.42,1.70,1],c:0xd3d6d7,age:.05});
   for(const i of [0,3])c.part("blind-roll",s*7.93,1.98,z+(i-1.5)*1.42,{yaw:ry,size:[1.38,.56,1],c:0xeceae3,age:.05});
   c.window(s*8.02,1.71,z,5.6,1.7,{ry,sky:1});
  }
 }
 // 앞쪽: 나무살 벽과 낮은 무대
 P(9.2,H,slat,0,H/2,-6.985);at(6.4,.15,3.0,wood,0,.075,-5.45);at(6.42,.012,3.02,c.surf("maple",{c:0xc9a274,tint:1}),0,.153,-5.45);solid(-3.2,3.2,-6.95,-3.95);
 word("hall",2.7,0,2.76,-6.96);
 // 악보판: 여덟 박자, 다섯 음. 핀만 움직인다
 for(const s of sides){at(.05,BOARD+1.06,.05,wood,s*1.74,(BOARD+1.06)/2,-4.12);at(.05,.05,.70,wood,s*1.74,.025,-4.12);}
 at(3.50,2.15,.05,wood,0,BOARD,-4.13);at(3.38,2.03,.05,c.surf("felt",{c:0x24483f}),0,BOARD,-4.06);solid(-1.9,1.9,-4.6,-3.6);
 const pins=[],hole=c.mat(0x3b665a,.8);
 for(let i=0;i<8;i++){
  const x=(i-3.5)*.4;at(.006,2.0,.006,hole,x-.2,BOARD,-4.033);
  for(let j=0;j<5;j++)C(.030,.030,.012,hole,x,PIN+j*.38,-4.03,{rx:pi/2,cast:false,seg:10});
  const pin=C(.105,.115,.05,colours[d.notes[i]]||hole,x,PIN+d.notes[i]*.38,-4.005,{rx:pi/2,cast:false});pin.userData.live=true;pins.push(pin);
 }
 function refresh(i){const pin=pins[i],n=d.notes[i];pin.visible=n>=0;if(n>=0){pin.material=colours[n];pin.position.y=PIN+n*.38;}}
 for(let i=0;i<8;i++)refresh(i);
 const pinScale=pins[0].scale.clone();
 c.anim(()=>{const k=sequence.length===8?currentBeat():-1;for(let i=0;i<8;i++)pins[i].scale.copy(pinScale).multiplyScalar(i===k?1.24:1);});
 spot({id:"edit",n:edit,x:0,z:1.52,r:1.21,pick:[0,BOARD,-4.05,3.6,2.2,.48],fn(){editor(c,refresh);return false;}});
 at(.26,.96,.26,wood,2.28,.48,-3.72);C(.085,.09,.05,brass,2.28,.985,-3.72);C(.06,.06,.03,flat(0xffedbf),2.28,1.02,-3.72);solid(2.12,2.44,-3.9,-3.55);
 spot({id:"play",n:play,x:1.76,z:-.36,r:.72,pick:[2.28,.98,-3.72,.5,.5,.5],fn(){return perform(d);}});
 // 무대 왼쪽 업라이트 피아노, 오른쪽 보면대와 의자
 c.part("piano-upright",-2.35,.16,-6.55,{age:.05});c.part("piano-bench",-2.35,.16,-5.62,{c:0x17181b,age:.05});
 for(const [x,z,a] of [[1.6,-5.5,.3],[2.6,-5.2,-.1]]){c.part("music-stand",x,.16,z,{yaw:a+pi,c:0x1b1c1f,age:.05});c.part("chair-fold",x+.05,.16,z-.62,{yaw:a,c:0x232527,age:.06});}
 // 공연 안내: 잡지 진열대와 책장
 for(const i of [0,1])c.part("mag-rack",-4.55+i*.98,0,-6.76,{c:0xb98d5f,age:.06});word("guide",.9,-4.06,1.86,-6.95);solid(-5.1,-3.05,-6.98,-6.5);
 for(let i=0;i<2;i++){const x=-6.95+i*.92;c.part("shelf-wood",x,0,-6.83,{size:[.92,1.8,1],c:0xb98d5f,age:.06});for(let k=0;k<5;k++)c.part(["books-a","books-b","books-c"][(i+k)%3],x,.08+k*.344,-6.80,{size:[.92,1,1],age:.08});}
 for(let i=0;i<3;i++){const x=4.9+i*.92;c.part("shelf-wood",x,0,-6.83,{size:[.92,1.8,1],c:0xb98d5f,age:.06});for(let k=0;k<5;k++)c.part(["books-b","books-c","books-a","books-set"][(i+k*2)%4],x,.08+k*.344,-6.80,{size:[.92,1,1],c:[0x5d2a2e,0x26364f,0x2f4a3c][(i+k)%3],age:.08});}
 solid(-7.45,-5.55,-6.98,-6.6);solid(4.4,7.3,-6.98,-6.6);
 spot({id:"guide",n:guide,x:-3.62,z:-3.88,r:.65,pick:[-4.06,.9,-6.6,2,1.9,.6],
  fn(){return L("사랑채에서 작은 음악회가 열려요. 핀을 한 번 더 누르면 한 박자 쉬어요.","Sarangchae hosts small concerts. Tap a pin again for a rest.");}});
 // 오른쪽: 공부하는 긴 탁자. 왼쪽: 소파 자리
 const r=(i=>()=>((i=Math.imul(i,1664525)+1013904223>>>0)/4294967296))(920);
 for(const z of [-2.9,.55]){
  c.part("table-lib",5.75,0,z,{size:[2.4,.735,1.2],yaw:pi/2,c:0xb98d5f,age:.06});c.part("lib-lamp",5.75,.735,z,{yaw:pi/2,c:0x2a2c2e,age:.05});solid(5.05,6.45,z-1.3,z+1.3);
  for(const s of sides)for(const u of [-.75,0,.75])if(r()<.86)c.part("chair-lib",5.75+s*.86,0,z+u+(r()-.5)*.08,{yaw:-s*pi/2+(r()-.5)*.5,c:0x9a6f45,age:.08});
  c.part("laptop",5.5,.737,z-.7,{yaw:-pi/2,c:0xb9bcbf,age:.05});c.part("book-stack",6.05,.737,z+.62,{yaw:.4,age:.08});c.part("book-open",5.5,.737,z+.35,{yaw:-pi/2,age:.06});c.part("tumbler",5.62,.737,z-.32,{c:0x2f4a5f,age:.05});
 }
 for(const [x,z,a] of [[-6.95,-2.9,pi/2],[-6.95,-1.1,pi/2],[-4.55,-2.0,-pi/2]])c.part("sofa-2",x,0,z,{yaw:a,size:[1.5,1,1],c:0x5d6368,age:.08});
 c.part("table-low",-5.8,0,-2.0,{yaw:pi/2,size:[1.1,.42,.55],c:0x7a5a40,age:.06});c.part("papers",-5.8,.42,-1.8,{age:.05});c.part("mug",-5.72,.42,-2.3,{c:0xc9803f,age:.05});
 solid(-7.5,-6.4,-3.8,-.2);solid(-6.15,-5.45,-2.6,-1.4);solid(-5.05,-4.05,-2.9,-1.1);
 for(const [x,z] of [[-6.2,1.9],[-6.2,4.1]]){
  c.part("table-cafe",x,0,z,{c:0xc79c69,age:.06});for(let i=0;i<3;i++){const a=i*2.1+z;c.part("chair-cafe",x+Math.sin(a)*.78,0,z+Math.cos(a)*.78,{yaw:a+pi,c:[0xefeeea,0xd8a63c,0x7f9a8a][i],age:.08});}
  solid(x-1.05,x+1.05,z-1.05,z+1.05);
 }
 // 음악회 의자 두 줄
 for(const s of sides)for(const z of [2.75,3.75]){for(let i=0;i<4;i++)c.part("chair-stack",s*(1.45+i*.60),0,z+(r()-.5)*.06,{yaw:pi+(r()-.5)*.12,c:0xe8e6df,age:.08});solid(s*1.2,s*3.55,z-.3,z+.3);}
 c.part("plant-fig",7.45,0,2.7,{c:0xefece4,s:1.05,age:.05});c.part("plant-palm",7.1,0,5.9,{c:0xefece4,s:.85,age:.05});c.part("plant-snake",-7.6,0,.3,{c:0x4a4d50,age:.05});c.part("water",3.9,0,6.76,{yaw:pi,c:0xf1f1ee,age:.05});c.part("clock",4.6,2.2,6.99,{yaw:pi,c:0x232527,age:.04});
 solid(7.1,7.8,2.35,3.05);solid(6.5,7.7,5.3,6.5);solid(3.65,4.15,6.5,7);
 solid(2.77,3.27,-3.96,-3.46);
 c.host({key:"agorium",role:"admin",x:3.02,z:-3.71,dir:-.62,top:"#ce8c50",name:L("연주자에게 묻기","Ask the musician"),
  lines:[L("한 칸에 음 하나씩 골라 보세요. 왼쪽부터 차례로 연주돼요.","Pick one note per column. The tune plays from left to right."),
   L("승강기를 타고 지하 1층에 가면 같은 곡을 종으로 들을 수 있어요.","Take the lift to B1 to hear your tune played on bells.")]});
}

function dain(c){
 const {TH:T,panel:P,cyl:C,tex,solid,spot,flat,at,wood,slat,dark,steel,word,H,F,depth,colours,visitData:d}=c;
 const themes=[L("별빛","Starlight"),L("노을","Sunset"),L("숲","Forest")];
 // 앞벽: 가운데 흰 스크린, 오른쪽 나무살 벽
 const SW=4.7,SH=SW*320/768,SY=1.62,sky=tex(768,320,()=>{});
 function paint(){
  const g=sky.image.getContext("2d"),i=d.theme,a=g.createLinearGradient(0,0,0,320);
  a.addColorStop(0,["#181a48","#6b3358","#0f4038"][i]);a.addColorStop(1,["#5b83c0","#ffab74","#5fb79a"][i]);g.fillStyle=a;g.fillRect(0,0,768,320);
  for(let k=0;k<120;k++){g.fillStyle=k%2?"#fff3d2":"#fff1a883";g.fillRect(k*113%764,k*31%200,k%3+1,k%3+1);}
  for(let j=0;j<4;j++){
   g.fillStyle="#07173240";g.beginPath();g.moveTo(0,320);for(let x=0;x<=768;x+=4)g.lineTo(x,165+27*j+28*Math.sin(x*.021+j)+10*Math.sin(x*.052+j));g.lineTo(768,320);g.fill();
  }
  for(let j=0;j<5;j++){g.strokeStyle="#fff8e6cc";g.lineWidth=4;g.beginPath();g.arc(384+(j-2)*112,236,34,0,pi*2);g.stroke();}
  sky.needsUpdate=true;
 }
 paint();
 c.part("screen",0,SY-SH/2-.04,-depth+.06,{size:[SW+.10,F-SY+SH/2+.03,1],age:.04});
 const face=P(SW,SH,flat(0xffffff,sky),0,SY,-depth+.13);face.userData.live=true;
 P(4.55,F,slat,5.72,F/2,-depth+.02);P(4.6,F,slat,7.98,F/2,-depth+2.3,{ry:-pi/2});at(.05,F,.05,wood,3.43,F/2,-depth+.03);
 word("hall",1.7,-5.6,2.3,-depth+.03);
 // 종 틀을 얹은 탁자. 음마다 종이 흔들리고 화면의 동그라미가 켜진다
 const bz=-7.55,k=1.55,top=.735;
 c.part("table-meet",0,0,bz,{size:[2.7,.73,.9],c:0xd8c19c,age:.06});c.part("bell-frame",0,top,bz,{s:k,c:0xa9744e,age:.05});solid(-1.4,1.4,bz-.5,bz+.5);
 const bells=[],flashes=[];
 for(let j=0;j<5;j++){
  const x=(j-2)*.24*k,bell=c.partMesh("bell-hang",{m:.8,r:.28});bell.scale.setScalar(k*(1.12-.07*j));c.add(bell,x,top+.395*k,bz,{cast:false});bell.userData.live=true;bells.push(bell);C(.066,.070,.024,colours[j],0,-.142,0,{to:bell,cast:false});
  const flash=C(.20,.20,.01,colours[j],(j-2)*SW*112/768,SY+SH*(.5-236/320),-depth+.14,{rx:pi/2,cast:false});flash.userData.live=true;flash.visible=false;flashes.push(flash);
 }
 c.anim(()=>{
  const elapsed=clock(),index=currentBeat();
  for(let j=0;j<5;j++){
   const q=sequence.lastIndexOf(j,index),t=q<0?Infinity:elapsed-q*interval;
   bells[j].rotation.x=t<1.5?.42*Math.sin(11*t)*Math.exp(-2.7*t):0;flashes[j].visible=index>=0&&sequence[index]===j;
  }
 });
 // 왼쪽 앞 강연대, 오른쪽 앞 장비장
 c.part("lectern",-3.5,0,-7.9,{yaw:.25,c:0xd3b183,age:.05});solid(-3.95,-3.05,-8.3,-7.5);
 at(.62,.98,.52,dark,5,.49,-5.98);at(.66,.03,.56,wood,5,.995,-5.98);solid(4.62,5.38,-6.32,-5.64);
 for(let i=-1;i<=1;i++)C(.045,.05,.022,colours[i+2],5+.15*i,1.02,-5.92,{cast:false});at(.44,.10,.01,c.mat(0x2f4a5a,.4),5,.80,-5.715);at(.44,.10,.01,c.mat(0x33363a,.4),5,.62,-5.715);
 spot({id:"lights",n:lights,x:5,z:-4.59,r:.76,pick:[5,.6,-5.98,.9,1.2,.64],fn(){d.theme=(d.theme+1)%3;paint();return themes[d.theme];}});
 spot({id:"show",n:show,x:0,z:-4.7,r:1.1,pick:[0,1.1,bz,2.6,1.2,.9],fn(){return perform(d);}});
 c.part("projector",3.1,F-.05,-3.4,{yaw:pi,size:[1,H-F+.05,1],age:.05});
 for(const s of sides){c.part("speaker-wall",s*3.0,2.25,-depth+.03,{c:0x232527,age:.05});}
 // 연수 책상 아홉 줄: 가운데 통로 양쪽에 2인 책상 셋씩, 의자는 검은 메시 사이에 노랑과 연두가 섞인다
 const r=(i=>()=>((i=Math.imul(i,1664525)+1013904223>>>0)/4294967296))(120);
 for(let row=0;row<9;row++){
  const z=-3.35+row*1.22+(row>4?.75:0);
  for(const s of sides){
   for(let j=0;j<3;j++){
    const x=s*(1.78+j*1.54);c.part("desk-flip",x,0,z+(r()-.5)*.03,{size:[1.5,.73,.5],yaw:pi+(r()-.5)*.02,c:0xd9b88a,age:.07});
    for(const u of [-.36,.36]){
     const q=r(),o={yaw:pi+(r()-.5)*.7,age:.08},px=x+u+(r()-.5)*.08,pz=z+.52+r()*.16;
     if(q<.80)c.part("chair-mesh",px,0,pz,{...o,c:0x1e1f21});else c.part("chair-stack",px,0,pz,{...o,c:q<.9?0xe0c21a:0x9fb83a});
    }
   }
   solid(s*1.0,s*5.66,z-.27,z+.72);
  }
 }
 for(let i=0;i<9;i++)if(i<3||i>4)c.part("chair-stack",1.9+i*.62,0,depth-.42,{yaw:pi,c:i%3?0xe8e6df:0xe0c21a,age:.08});solid(1.6,7.3,depth-.72,depth);
 spot({id:"seat",n:seat,x:0,z:5.32,r:1.1,pick:[1.42,.68,5.5,.8,1.25,1.0],fn(){
  const action={n:back,fn(){end();return false;}};
  const end=c.follow(action,(_,cam)=>{cam.position.set(1.42,1.22,4.9);cam.lookAt(0,1.45,-depth);},quiet);
  Rooms.note(perform(d),4300);return false;
 }});
 solid(-6.97,-6.47,-5.89,-5.39);
 c.host({key:"dain",role:"admin",x:-6.72,z:-5.64,dir:.81,top:"#418386",name:L("행사 담당자에게 묻기","Ask the event manager"),
  lines:[L("오른쪽 장비장에서 화면 배경을 바꾸고 자리에 앉아 감상해 보세요.","Change the screen at the cabinet on the right, then listen from a seat."),
   L("악보를 고치려면 1층 사랑채로 올라가세요.","Take the lift to Sarangchae to edit the score.")]});
}

// One synthesized phrase per user gesture. Never retain a room or any
// audio nodes in visitData. Silent devices get the same visual playback.
const interval=.46;
let audio=null,sequence=[],start=0,voices=[];
function clock(){return performance.now()/1000-start;}
function currentBeat(){const k=Math.floor(clock()/interval);return k>=0&&k<sequence.length?k:-1;}
function hide(){if(document.hidden)quiet();}
function stopNotes(){
 sequence=[];
 for(const tone of voices){tone.stop();tone.disconnect();}
 voices=[];
}
function quiet(){
 stopNotes();
 if(typeof document!=="undefined")document.removeEventListener("visibilitychange",hide);
 if(audio){audio.close().catch(()=>{});audio=null;}
}
function playNotes(notes){
 stopNotes();
 const AC=window.AudioContext||window.webkitAudioContext;
 let settings=window.__audio?.S;
 if(!settings)try{settings=JSON.parse(localStorage.getItem("gwanak.audio.v1"));}catch(_){}
 const volume=settings?.mute?0:Math.min(1,Math.max(0,(settings?.sfx??.8)*(settings?.master??.8)));
 if(typeof document!=="undefined")document.addEventListener("visibilitychange",hide);
 if(AC&&volume)try{
  const ctx=audio??=new AC();
  if(ctx.state!=="running")ctx.resume().catch(()=>{if(audio===ctx)quiet();});
  const base=ctx.currentTime;
  notes.forEach((note,i)=>{
   if(note<0)return;
   const hz=261.626*2**([0,2,4,7,9][note]/12),at=base+interval*i;
   for(const [ratio,level] of [[1,.17],[2.003,.065],[3.99,.027]]){
    const tone=ctx.createOscillator(),amp=ctx.createGain();
    tone.frequency.value=hz*ratio;
    amp.gain.setValueAtTime(0,at);amp.gain.linearRampToValueAtTime(level*volume,at+.01);
    amp.gain.exponentialRampToValueAtTime(.0001,at+1.21);
    tone.connect(amp);amp.connect(ctx.destination);tone.start(at);tone.stop(at+1.22);voices.push(tone);
   }
  });
 }catch(_){quiet();}
 sequence=notes.slice();start=performance.now()/1000;
}
function perform(d){
 if(d.notes.every(n=>n<0))return L("먼저 사랑채 악보에 핀을 꽂아 주세요.","Set a pin in Sarangchae first.");
 playNotes(d.notes);return "♫  "+d.notes.map(n=>names[n]??"–").join(" ");
}

function editor(c,refresh){
 quiet();
 const d=c.visitData,layer=document.createElement("div");
 layer.id="agorium-score";layer.style.cssText="position:absolute;left:50%;top:47%;transform:translate(-50%,-50%);display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(5,1fr);touch-action:manipulation";
 const hint=document.createElement("div");
 hint.style.cssText="position:absolute;bottom:100%;left:0;width:100%;display:flex;align-items:center;justify-content:space-between;color:#fff5ce;background:#11282feb;border-radius:8px;font:bold 14px system-ui;";
 const status=document.createElement("span");status.style.paddingLeft="8px";
 status.setAttribute("role","status");
 const listen=document.createElement("button");listen.type="button";listen.textContent=tr(play);
 listen.onclick=()=>{status.textContent=perform(d);};
 hint.append(status,listen);layer.appendChild(hint);
 const buttons=[];
 function repaint(){
  for(const {el,i,n} of buttons){
   const on=d.notes[i]===n;el.setAttribute("aria-pressed",String(on));
   el.style.color=on?"#151b28":"#d4e7de";
  }
  status.textContent="♫  "+d.notes.map(n=>names[n]??"–").join(" ");
 }
 for(let n=4;n>=0;n--)for(let i=0;i<8;i++){
  const el=document.createElement("button");el.type="button";
  el.dataset.beat=String(i);el.dataset.pitch=names[n];el.textContent=names[n];
  el.setAttribute("aria-label",(i+1)+"  "+names[n]);
  el.style.cssText="padding:0;background:transparent;border:1px solid #d7dfce22;border-radius:4px;font:bold clamp(11px,2.9vw,18px) system-ui;";
  el.onclick=()=>{
   const value=d.notes[i]===n?-1:n;d.notes[i]=value;
   if(value<0)stopNotes();else playNotes([value]);
   refresh(i);repaint();
  };
  layer.appendChild(el);buttons.push({el,i,n});
 }
 repaint();document.getElementById("rooms-ov").appendChild(layer);
 const action={n:L("악보 닫기","Close score"),fn(){end();return false;}};
 let width,height;
 const end=c.follow(action,(_,cam)=>{
  if(width===innerWidth&&height===innerHeight)return;
  width=innerWidth;height=innerHeight;
  const span=Math.max(3.2/(.94*cam.aspect),1.9/Math.min(.52,Math.max(.32,1-253/height)));
  cam.position.set(0,BOARD-.03*span,-3.98+span/(2*Math.tan(cam.fov*pi/360)));cam.rotation.set(0,0,0);
  layer.style.width=320/(span*cam.aspect)+"%";layer.style.height=190/span+"%";
 },()=>{layer.remove();quiet();});
}
})();
