/* 46동 천문대 1층 관측 안내실과 2층 관측 돔 (room-observatory.js)
   근거: 천문학전공 누리집의 서울대학교 천문대 소개(1978년 40cm 망원경으로 열고, 2016년 10월 다시 짓기 시작해 2017년 5월 준공, 2018년 3월 27일 1m 반사망원경 설치, 10월 5일 개관).
   1m 망원경은 주경 뒤 접안통이 아니라 포크 팔 양옆(나스미스 자리)에 카메라와 분광기가 붙는 열린 트러스 경통이다. 방 안 사진은 구하지 못해 돔 크기, 벽, 안내실 배치는 어림이다.
   하늘과 천체 그림, 초점 놀이, 일지는 지어낸 것이다(실제 관측 자료가 아니다). */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-observatory"])return;
const {L}=PlayKit,pi=Math.PI,HP=pi/2,tau=pi*2,sides=[-1,1],off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const hall=L("46동 관측 안내실","Bldg 46 Hall"),dome=L("46동 관측 돔","Bldg 46 Dome");
const target=L("관측 대상","Target"),journal=L("관측 일지","Logbook"),eye=L("접안부","Eyepiece");
const names=[L("달","Moon"),L("토성","Saturn"),L("나선 은하","Spiral galaxy")];
const angles=[-.48,0,.51];
const orbit=L("공전 모형","Orrery"),exit=L("출구","Exit");
const liftUp=L("2층 관측 돔","2F Dome"),liftDown=L("1층 안내실","1F Hall");
function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
const R=4.4,WH=2.3,KD=1.1;// 돔 반지름, 둥근 벽 높이, 부품(반지름 4m)을 키우는 배율
const X=6.2,Z=5.2,HH=3.0; // 1층 반폭, 반길이, 천장
// 승강기 문: 1층은 앞벽 오른쪽, 돔은 둥근 벽의 비스듬한 자리
const LA=.86,liftAt=upper=>upper?[R*Math.sin(LA),R*Math.cos(LA),pi+LA]:[4.1,Z,pi];
for(const upper of [false,true]){
  const id=upper?"gw-dome":"gw-observatory",to=upper?"gw-observatory":"gw-dome";
  const lift=upper?liftDown:liftUp,[wx,wz,ry]=liftAt(upper),dx=wx+Math.sin(ry)*.95,dz=wz+Math.cos(ry)*.95;
  Rooms.register(id,{
    dong:"46",floor:upper?2:1,batch:true,first:true,icon:"🔭",n:upper?dome:hall,far:70,
    kits:upper?["in-eng-dome","in-eng-sky","indoor-door","indoor-fix"]:["in-eng-sky","indoor","indoor-desk","indoor-door","indoor-fix"],
    sub:upper?L("접안부에서 두 원이 겹칠 때 초점을 맞춰요","At the eyepiece, match the two circles"):
      L("왼쪽 관측실에서 대상을 고르고 2층으로 가세요","Pick a target in the control room on the left, then take the lift"),
    h:upper?WH+R:HH,bright:upper?.5:1,bg:upper?0x05070d:0xc9dbe6,bounds:upper?{x0:-R,x1:R,z0:-R,z1:R}:{x0:-X,x1:X,z0:-Z,z1:Z},
    spawn:upper?{x:0,z:2.75,cam:0,pitch:-.34}:{x:0,z:3.25,cam:.05,pitch:.05},
    liftSpawn:upper?{x:1.75,z:1.95,cam:.62,pitch:-.25}:{x:4.1,z:3.1,cam:.55,pitch:.05},
    cams:[
      upper?{id:"scope",walk:"scope",n:eye,pitch:-.1}:{id:"orbit",walk:"orbit",n:orbit,pitch:.3},
      upper?{id:"target",walk:"target",n:target,yaw:.86,pitch:.14}:{id:"target",walk:"target",n:target,yaw:HP,pitch:.1},
      upper?{id:"sky",pos:[-2.35,1.25,3.0],look:[.1,3.2,-.7],n:L("돔 전경","Dome view")}:
        {id:"journal",walk:"journal",n:journal,yaw:-HP,pitch:.02},
      {id:"lift",walk:"lift",n:lift,yaw:upper?pi+LA:pi,pitch:-.02},
      {id:"exit",walk:"exit",n:exit,yaw:pi,pitch:-.02}
    ],
    build:c=>build(c,upper,id,to,lift,wx,wz,ry,dx,dz)
  });
}
function* build(c,upper,id,to,lift,wx,wz,ry,dx,dz){
  const {TH:T,mat:M,box:B,cyl:C,panel:P,tex,spot,solid,visitData:data}=c;
  data.target??=0;data.seen??=0;
  const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
  const part=(id,x,y,z,o)=>c.part(id,x,y,z,{age:.08,...o});
  const navy=M(0x1c2a3a,.6),steel=M(0x8d959b,.42,{metalness:.4}),white=M(0xeeeeea,.6),dark=M(0x17191c,.5),brass=M(0xc99a4c,.32,{metalness:.55});
  // 문 둘: 나가는 문, 승강기
  part("elev-frame",wx,0,wz,{size:[1,2.1,1],yaw:ry});for(const s of sides)part("elev-leaf",wx+Math.cos(ry)*s*.25+Math.sin(ry)*.014,.01,wz-Math.sin(ry)*s*.25+Math.cos(ry)*.014,{size:[.5,2.09,1],yaw:ry});
  part("elev-panel",wx+Math.cos(ry)*.8+Math.sin(ry)*(upper?.09:0),1.05,wz-Math.sin(ry)*.8+Math.cos(ry)*(upper?.09:0),{yaw:ry});
  const ez=upper?R:Z;part("door-steel-in",0,0,ez-(upper?.035:0),{yaw:pi,c:upper?0x5f6569:0xd8d5cc});part("exit-sign",0,upper?2.19:2.36,ez-(upper?.06:0),{yaw:pi,s:upper?.8:1});
  const label=tex(384,84,(g,w,h)=>{g.fillStyle="#1c2a3a";g.fillRect(0,0,w,h);g.fillStyle="#fec468";g.fillRect(0,0,7,h);g.font="bold 42px sans-serif";g.textAlign="center";g.fillStyle="#fff6df";g.fillText((upper?"▼  ":"▲  ")+tr(lift),w/2,57,w-28);});
  P(1.1,.24,M(0xffffff,.6,{map:label}),wx+Math.sin(ry)*(upper?.075:.03)-Math.cos(ry)*(upper?0:1.25),upper?2.2:1.62,wz+Math.cos(ry)*(upper?.075:.03),{ry});
  if(!upper)solid(wx-.7,wx+.7,wz-.08,wz);
  spot({id:"exit",x:0,z:ez-.62,r:.34,pick:[0,1.1,ez-.05,1.1,2.2,.25],n:L("천문대 나가기","Leave the observatory"),fn(){Rooms.close();return false;}});
  spot({id:"lift",x:dx,z:dz,r:.6,pick:[wx,1.1,wz,1.2,2.2,1.2],n:lift,fn(){IndoorAccess.goFloor(id,to);return false;}});
  // 관측 대상 화면: 1층은 관측실 책상 위, 2층은 벽 쪽 조작반
  const screen=tex(512,256,()=>{}),g=screen.image.getContext("2d");
  function update(){
    g.fillStyle="#071729";g.fillRect(0,0,512,256);
    g.textAlign="center";g.font="bold 32px sans-serif";g.fillStyle="#a1bed7";g.fillText(tr(target),256,49,454);
    g.fillStyle="#ffcc80";g.font="bold 56px sans-serif";g.fillText(tr(names[data.target]),256,148,462);
    for(let i=0;i<3;i++){
      g.beginPath();g.arc(210+i*46,209,i===data.target?11:6,0,tau);
      g.fillStyle=i===data.target?"#ffb750":"#87a8c0";g.fill();
    }
    screen.needsUpdate=true;
  }
  update();yield;
  const kit={...c,part,flat,navy,steel,white,dark,brass,screen:flat(0xffffff,screen)};
  const [tx,tz,px,py,pz]=upper?[-1.72,2.22,-2.62,1.15,1.44]:[-3.35,-2.35,-4.95,1.2,-2.35];
  if(upper)yield* buildDome(kit);else yield* buildHall(kit);
  spot({id:"target",x:tx,z:tz,r:.8,pick:[px,py,pz,1.1,1.1,upper?.9:2.4],n:L("다음 관측 대상","Next target"),fn(){
    data.target=(data.target+1)%3;update();
    return tr(names[data.target])+"  /  "+tr(upper?eye:liftUp);
  }});
  const nx=upper?2.55:-1.55,nz=upper?-.15:.95;
  c.host({key:id,role:upper?"prof":"student",top:upper?"#86443a":"#275a85",x:nx,z:nz,dir:upper?-.9:.6,
    name:L("천문대 해설사와 대화","Talk to a guide"),
    lines:upper?[L("접안부에서 흰 원과 금빛 원을 겹쳐 보세요.","At the eyepiece, line up the white and gold circles."),
      L("관측을 마치면 1층 일지에 그림이 남아요.","Your sightings appear in the downstairs logbook.")]:
      [L("유리벽 안 관측실에서 대상을 정하고 출구 옆 승강기를 타세요.","Pick a target in the glass control room. The lift is by the exit."),
       L("오른쪽 일지에는 이번 방문에서 본 천체만 기록돼요.","The logbook on the right shows sightings from this visit.")]});
  solid(nx-.21,nx+.21,nz-.21,nz+.21);
}

/* ───────── 1층: 전시 자리와 유리벽 관측실 ───────── */
function* buildHall(c){
  const {TH:T,box:B,cyl:C,panel:P,tex,mat:M,flat,part,navy,white,dark,brass,screen,solid,visitData:data}=c;
  const wall=c.surf("paint",{c:0xf0f0ec}),floor=c.surf("porcelain",{c:0xb9bab6}),wood=c.surf("wood-panel",{c:0xc49a6c});
  c.floor(P(2*X,2*Z,floor,0,0,0,{rx:-HP}));P(2*X,2*Z,c.surf("ceil-600",{c:0xf3f2ee}),0,HH,0,{rx:HP});
  // 앞벽(문 쪽)과 왼쪽 벽은 막힌 벽, 오른쪽 벽과 뒷벽에 창
  P(2*X,HH,wall,0,HH/2,Z,{ry:pi});P(2*Z,HH,wall,-X,HH/2,0,{ry:HP});
  const sill=.95,head=2.35,wins=[[-.4,1.7],[2.2,4.3]];
  const T0=.26;{let u=-X;for(const [a,b] of wins){B(a-u,HH,T0,wall,(a+u)/2,HH/2,-Z-T0/2,off);B(b-a,sill,T0,wall,(a+b)/2,sill/2,-Z-T0/2,off);B(b-a,HH-head,T0,wall,(a+b)/2,(HH+head)/2,-Z-T0/2,off);u=b;}B(X-u,HH,T0,wall,(X+u)/2,HH/2,-Z-T0/2,off);}
  P(2*Z,HH,wall,X,HH/2,0,{ry:-HP});
  const view=flat(0xffffff,tex(c.low?512:1024,256,(g,w,h)=>{
    g.scale(w/1024,1);const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"#79b8e8");q.addColorStop(1,"#f6f3e4");g.fillStyle=q;g.fillRect(0,0,1024,h);
    const rnd=random(46);
    for(let j=0;j<4;j++){g.fillStyle=["#a2bcc8","#7f9b9f","#5b7f6d","#40684a"][j];for(let i=0;i<1024;i+=2)g.fillRect(i,96+28*j+26*Math.sin(.010*i+j*1.3)+8*Math.sin(.043*i)+rnd()*3,2,256);}
    for(let i=0;i<2200;i++){g.fillStyle=["#3f6238","#587d45","#6d8f4c","#7c9a54"][i%4];g.beginPath();g.arc(rnd()*1024,190+rnd()*70,3+rnd()*10,0,7);g.fill();}
  }));P(30,9,view,1,2.6,-Z-7);yield;
  for(const [a,b] of wins){const m=(a+b)/2,w=b-a;for(const s of sides){part("win-slide",m+s*w/4,sill,-Z-T0/2,{size:[w/2,head-sill,1],c:0xd3d6d7});part("blind-roll",m+s*w/4,head-(s>0?.34:.5),-Z+.045,{size:[w/2-.05,s>0?.34:.5,1],c:0xeceae3});}B(w,.03,.16,white,m,sill+.01,-Z-.05,off);c.window(m,(sill+head)/2,-Z-.02,w,head-sill,{sky:1});part("fcu",m,0,-Z+.125,{size:[1.8,1,1],c:0xe9e9e6});solid(m-.95,m+.95,-Z,-Z+.27);}
  for(const [x,z,w,ry] of [[0,Z,2*X,pi],[-X,0,2*Z,HP],[X,0,2*Z,-HP],[0,-Z,2*X,0]])part("skirt",x,0,z,{size:[w,1,1],c:0x5b5e61,yaw:ry});
  let next=0;c.anim(t=>{if(t<next)return;next=t+1;const h=PlayKit.hour(),night=h<6||h>=19;view.color.setHex(night?0x26376a:PlayKit.rain()?0x8fa1b5:h<8||h>=17?0xffb27a:0xffffff);});
  /* 유리벽 관측실: 모니터 여섯 대 책상 둘 */
  const gz=.15,gx=-2.45;
  for(let i=0;i<3;i++)if(i!==2)part("win-fix",-X+.62+i*1.24,0,gz,{size:[1.24,2.6,1],c:0x2f3235});B(3.75,HH-2.6,.09,wall,-X+1.875,(HH+2.6)/2,gz,off);B(.08,HH,.09,M(0x2f3235,.5),gx,HH/2,gz,off);
  for(let i=0;i<3;i++)part("win-fix",gx,0,-Z+.86+i*1.72,{size:[1.72,2.6,1],c:0x2f3235,yaw:HP});B(.09,HH-2.6,Z+gz,wall,gx,(HH+2.6)/2,(gz-Z)/2,off);
  c.partition(-X,-X+2.48,gz-.06,gz+.06);c.partition(gx-.06,gx+.06,-Z,gz+.04);
  for(const z of [-3.6,-1.1]){part("obs-desk",-X+.62,0,z,{yaw:-HP});part("chair-mesh",-X+1.55,0,z+.12,{c:0x1e1f21,yaw:-HP+.2*(z<-2?1:-1)});solid(-X,-X+1.05,z-1.22,z+1.22);solid(-X+1.2,-X+1.9,z-.25,z+.5);}
  // 큰 벽 화면: 지금 고른 대상
  B(.06,.92,1.76,dark,-X+.035,2.18,-2.35,off);P(1.68,.84,screen,-X+.07,2.18,-2.35,{ry:HP});
  yield;
  /* 가운데 공전 모형: 지름 1.3m 전시대 */
  const K=.42,by=.86;
  C(.66,.62,.82,c.surf("paint",{c:0xe8e8e3}),0,.41,-.35,{seg:48});C(.69,.69,.035,navy,0,.835,-.35,{seg:48});C(.62,.58,.05,dark,0,.025,-.35,{seg:48});solid(-.68,.68,-1.03,.33);
  const hood=new T.Mesh(new T.SphereGeometry(.66,c.low?24:40,c.low?10:18,0,tau,0,HP),M(0xdfeeee,.04,{transparent:true,opacity:.10,depthWrite:false}));c.add(hood,0,by,-.35,off);
  const base=c.group(0,by-.80*K,-.35);base.scale.setScalar(K);
  const sphere=new T.SphereGeometry(1,24,16);
  const ball=(m,x,y,z,r,to)=>{
    const b=c.add(new T.Mesh(sphere,m),x,y,z,{to,cast:false});b.scale.setScalar(r);return b;
  };
  ball(flat(0xffca55),0,1.41,0,.26,base);C(.037,.067,.58,brass,0,1.116,0,{to:base});
  const spin=c.group(0,by-.80*K,-.35);spin.scale.setScalar(K);spin.userData.live=true;const arms=[];
  for(let i=0;i<4;i++){
    const r=.48+i*.297;
    c.add(new T.Mesh(new T.TorusGeometry(r,.007,5,72),brass),0,.838,0,{rx:HP,cast:false,to:base});
    const arm=c.group(0,0,0,0,spin);arms.push(arm);
    C(.014,.03,.43+i*.121,brass,r,1.047+i*.0605,0,{to:arm});
    ball(M([0xbaac98,0xe6904b,0x549ee6,0xd65930][i],.6),r,1.263+i*.121,0,[.055,.087,.112,.068][i],arm);
  }
  let running=true;
  c.anim((t,dt)=>{if(running)for(let i=0;i<4;i++)arms[i].rotation.y+=dt*.53/(.48+i*.297)**1.5;});
  c.spot({id:"orbit",n:L("공전 모형 멈추기","Pause orrery"),x:0,z:1.2,r:.56,pick:[0,1.1,-.35,1.4,1,1.4],fn(s){
    running=!running;s.n=running?L("공전 모형 멈추기","Pause orrery"):L("공전 모형 돌리기","Start orrery");
    return L("안쪽 행성일수록 한 바퀴를 빨리 돌아요.","Inner planets complete an orbit sooner.");
  }});yield;
  /* 오른쪽 벽: 천문대 연대기 글판과 관측 일지. 연도는 누리집에 적힌 것 */
  const years=[["1978",L("40cm 망원경으로 문을 열다","Opens with a 40 cm telescope")],["2016",L("새 천문대를 짓기 시작하다","Rebuilding begins")],["2017",L("새 건물 준공","New building completed")],["2018",L("1m 망원경을 올리고 다시 열다","1 m telescope installed, reopens")]];
  const chart=tex(1024,320,(g,w,h)=>{
    sky(g,w,h,900);g.fillStyle="#0a1730b0";g.fillRect(0,0,w,h);g.fillStyle="#ffd794";g.font="bold 42px sans-serif";g.fillText(tr(L("관악의 밤하늘을 보아 온 시간","Watching the night over Gwanak")),36,64,940);
    g.fillStyle="#7f9cc4";g.fillRect(36,150,w-72,3);
    years.forEach(([y,t],i)=>{const x=60+i*238;g.fillStyle="#ffcf7d";g.beginPath();g.arc(x+8,151,9,0,tau);g.fill();g.font="bold 46px sans-serif";g.fillText(y,x-8,216);g.fillStyle="#e9f0fb";g.font="22px sans-serif";const words=tr(t).split(" ");let line="",k=0;for(const word of words){if((g.measureText(line+word)?.width||0)>204){g.fillText(line,x-6,252+k++*28);line="";}line+=word+" ";}g.fillText(line,x-6,252+k*28);});
  });
  B(.03,1.3,4.1,dark,X-.016,1.62,2.35,off);P(4.02,1.256,M(0xffffff,.7,{map:chart}),X-.034,1.62,2.35,{ry:-HP});yield;
  const log=tex(640,480,(g,w,h)=>{
    sky(g,w,h,430);
    g.textAlign="center";g.font="bold 47px sans-serif";g.fillStyle="#ffd794";
    g.fillText(tr(journal),w/2,73,555);
    for(let i=0;i<3;i++){
      const seen=data.seen&(1<<i);
      g.fillStyle=seen?"#68ebce":"#d1dbec";g.font="bold 40px sans-serif";g.fillText(tr(names[i]),w/2,170+i*118,280);
      g.beginPath();g.arc(112,153+i*118,43,0,tau);g.strokeStyle=g.fillStyle;g.lineWidth=3;g.stroke();
      if(seen){g.save();g.translate(112,153+i*118);g.scale(.16,.16);object(g,i);g.restore();}
      g.fillText(seen?"✓":"—",528,170+i*118);
    }
  });
  B(.05,1.26,1.66,dark,X-.026,1.6,-1.35,off);P(1.58,1.185,flat(0xffffff,log),X-.054,1.6,-1.35,{ry:-HP});B(.42,.04,1.5,wood,X-.21,.84,-1.35,off);for(const s of sides)B(.36,.82,.04,wood,X-.2,.41,-1.35+s*.7,off);solid(X-.44,X,-2.1,-.6);
  c.spot({id:"journal",x:4.55,z:-1.35,r:.81,pick:[X-.05,1.6,-1.35,.2,1.3,1.7],n:L("이번 방문 기록 읽기","Read this visit’s log"),fn(){
    const seen=names.filter((_,i)=>data.seen&(1<<i));
    return seen.length?tr(journal)+"  "+seen.length+"/3  "+seen.map(tr).join(", "):
      L("아직 비어 있어요. 2층 접안부에서 초점을 맞춰 보세요.","No sightings yet. Focus at the eyepiece on 2F.");
  }});
  /* 전시품: 혼천의, 앙부일구, 옛 굴절망원경 */
  for(const [id,x,z,h,w,ry] of [["armillary",3.0,-3.35,.72,.62,.4],["sundial-bowl",5.35,-3.55,.86,.52,0],["refractor",3.35,.95,.12,1.15,-2.3]]){
    B(w,h,w,white,x,h/2,z);B(w-.05,.04,w-.05,dark,x,.02,z,off);part(id,x,h,z,{yaw:ry,s:id==="armillary"?.95:1});solid(x-w/2,x+w/2,z-w/2,z+w/2);
  }
  part("bench-soft",-3.9,0,Z-.34,{size:[2.1,1,1],c:0x3a4a63,yaw:pi});solid(-5,-2.8,Z-.62,Z);
  // 천장 등: 판등 여섯, 전시품 위 매입등
  for(const [x,z] of [[-4.4,-3.4],[-4.4,-1.1],[-4.2,2.7],[-.3,2.7],[1.2,-3.3],[3.9,2.7]]){part("light-panel",x,HH,z,{size:[1.195,0,.295],c:0xffffff});c.lamp(x,HH-.012,z,1.16,.26,{c:0xfffaf0});}
  for(const [x,z] of [[-.5,-.3],[.5,-.3],[3,-2.7],[5,-3],[5.3,-1.3],[5.2,.7],[3.3,1.5]]){part("downlight",x,HH,z,{s:1,c:0xfff3de});c.lamp(x,HH-.012,z,.12,.12,{c:0xfff1da,i:7});}
  part("ac-cassette",2.2,HH,.2,{});part("ac-cassette",-4.3,HH,-2.25,{});part("smoke",0,HH,-3,{});part("extinguisher",.95,0,Z-.2,{yaw:pi});part("switch",-.78,1.2,Z,{yaw:pi});part("clock",-X,2.35,2.4,{yaw:HP,c:0x26282a});
}

/* ───────── 2층: 도는 돔과 1m 망원경 ───────── */
function* buildDome(c){
  const {TH:T,box:B,cyl:C,panel:P,tex,mat:M,flat,part,navy,white,steel,dark,brass,screen,visitData:data}=c;
  // 짙은 회색 바닥과 흰 회색 둥근 벽. 벽은 24칸 판
  const floor=c.surf("epoxy",{c:0x55595d});c.floor(P(2*R,2*R,floor,0,0,0,{rx:-HP}));
  const wall=c.add(new T.Mesh(new T.CylinderGeometry(R-.02,R-.02,WH,c.low?48:72,1,true),c.surf("paint",{c:0xd2d4d3,side:T.BackSide})),0,WH/2,0,off);wall.name="dome-wall";
  const n=24,step=tau/n,joint=M(0x9ea2a3,.6);
  for(let i=0;i<n;i++){
    const a=step*(i+.5),near=k=>Math.abs(Math.atan2(Math.sin(a-k),Math.cos(a-k)));
    if(near(0)>.16&&near(LA)>.18)B(.045,WH-.16,.05,joint,(R-.045)*Math.sin(a),WH/2+.02,(R-.045)*Math.cos(a),{ry:a,cast:false});
    if(near(0)>.2&&near(LA)>.2)B(2*R*Math.tan(step/2)+.01,.10,.03,M(0x4a4e51,.7),(R-.035)*Math.sin(a),.05,(R-.035)*Math.cos(a),{ry:a,cast:false});
  }
  for(let i=0;i<40;i++)for(let j=0;j<2;j++){const b=tau/40*(i+j/2),d=b+tau/80,q=R-.02;c.partition(q*Math.sin(b),q*Math.sin(d),q*Math.cos(b),q*Math.cos(d));}
  part("dome-track",0,WH,0,{size:[KD,KD,KD]});yield;
  // 밤하늘: 열린 틈으로 보인다
  const stars=flat(0xffffff,tex(c.low?1024:1536,512,(g,w,h)=>sky(g,w,h,2600)));stars.side=T.BackSide;
  c.add(new T.Mesh(new T.SphereGeometry(30,40,18,0,tau,0,pi*.56),stars),0,0,0,off).userData.noBake=true;yield;
  // 돔 껍질은 망원경을 따라 천천히 돈다. 굽기에는 처음 방향의 모양으로 들어간다
  const cap=c.group(0,WH,0);const shell=c.partMesh("dome-shell",{size:[1,1,1]});shell.rotation.y=pi;shell.scale.setScalar(KD);shell.material.side=T.DoubleSide;cap.add(shell);yield;
  // 받침: 둥근 콘크리트 단과 미끄럼 방지 띠
  C(1.62,1.66,.10,c.surf("conc",{c:0x9a9b99}),0,.05,0,{seg:56});C(1.68,1.68,.012,M(0xd9a62e,.7),0,.006,0,{seg:56,cast:false});
  c.solid(-1.4,1.4,-1.4,1.4);
  const mount=c.group(0,.10,0);mount.userData.live=true;
  const fork=c.partMesh("scope-fork",{});fork.rotation.y=pi;mount.add(fork);yield;
  const tube=c.group(0,2.45,0,0,mount);tube.rotation.x=-.91;const optics=c.partMesh("scope-tube",{});optics.rotation.y=pi;tube.add(optics);yield;
  let yaw=angles[data.target];cap.rotation.y=mount.rotation.y=yaw;
  c.anim((t,dt)=>{
    const d=angles[data.target]-yaw;if(Math.abs(d)<1e-5)return;
    yaw+=d*(1-Math.exp(-dt*1.6));mount.rotation.y=cap.rotation.y=yaw;
  });
  /* 접안대: 망원경 상을 받아 눈높이로 옮겨 보여 주는 대 */
  C(.17,.2,.03,dark,0,.015,1.86,{seg:28});C(.03,.035,1.32,steel,0,.68,1.86,{seg:16});B(.26,.20,.24,dark,0,1.40,1.84);C(.045,.05,.12,steel,0,1.44,2.0,{rx:HP,seg:20});C(.034,.045,.045,dark,0,1.44,2.075,{rx:HP,seg:20});
  for(let i=0;i<5;i++)C(.012,.012,.30,dark,0,1.36-.24*i,1.68-.05*i,{rx:.2,seg:6,cast:false});c.solid(-.2,.2,1.6,2.02);
  c.spot({id:"scope",x:0,z:2.42,r:.62,pick:[0,1.4,1.9,.5,.7,.6],n:L("접안부로 보기","Look through the eyepiece"),fn(){
    eyepiece(c);return false;
  }});
  /* 왼쪽 조작반, 오른쪽 옛 기록 */
  const q=c.group(-2.62,0,1.44,2.0),o={to:q,cast:false};
  B(.98,.94,.5,navy,0,.47,0,o);B(1.02,.035,.56,steel,0,.955,0,o);B(.96,.56,.05,dark,0,1.32,-.10,{...o,rx:-.14});const face=P(.88,.44,screen,0,1.325,-.071,{to:q});face.rotation.x=-.14;
  for(let i=-1;i<=1;i++)C(.02,.022,.014,flat([0xff5a3a,0xffc166,0x6de09a][i+1]),i*.09,.98,.14,o);c.solid(-3.1,-2.15,1.0,1.9);
  // 붉은 작업등 띠와 약한 벽등
  const red=flat(0xff4a2a);for(let i=0;i<12;i++){const a=tau/12*(i+.5);B(1.2,.018,.02,red,(R-.075)*Math.sin(a),WH-.20,(R-.075)*Math.cos(a),{ry:a,cast:false});c.lamp((R-.12)*Math.sin(a),WH-.215,(R-.12)*Math.cos(a),1.2,.05,{ry:a,c:0xff4326,i:.55});}
  for(const a of [2.3,3.98]){const x=(R-.10)*Math.sin(a),z=(R-.10)*Math.cos(a);B(.34,.16,.10,white,x,1.95,z,{ry:a,cast:false});c.lamp(x*.965,1.86,z*.965,.30,.08,{ry:a,c:0xfff0d8,i:11});}
  c.lamp(0,WH+R-.25,-.6,1.5,3.2,{c:0xb9ccff,i:.16});
  part("extinguisher",-3.62,0,-1.9,{yaw:1.1});B(.62,1.5,.32,white,3.0,.75,-2.75,{ry:-.83});c.solid(2.6,3.4,-3.15,-2.35);
}

function sky(g,w,h,count){
  const rnd=random(86),grad=g.createLinearGradient(0,0,w,h);
  grad.addColorStop(0,"#010717");grad.addColorStop(.54,"#19294c");grad.addColorStop(1,"#080d1a");
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(let i=0;i<count;i++){
    const k=.6+2*rnd()**6;
    g.fillStyle=["#f7d698","#87b6f1","#eff6ff"][i%3];g.globalAlpha=.25+.75*rnd();
    g.fillRect(w*rnd(),h*rnd(),k,k);
  }
  g.globalAlpha=1;
}
function object(g,i){
  const rnd=random(207);
  const disc=(x,y,r,color)=>{
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  };
  if(i===2){
    g.rotate(-.51);g.scale(1,.59);
    for(let j=0;j<12500;j++){
      const r=rnd()**.78*194,a=j%2*pi+.025*r+1.08*(rnd()+rnd()-1);
      g.globalAlpha=(1-r/208)*.68;
      disc(r*Math.cos(a),r*Math.sin(a),.5+3*rnd()**3,j%4?"#a5caff":"#ffc69e");
    }
    g.globalAlpha=1;
    const glow=g.createRadialGradient(0,0,3,0,0,60);
    glow.addColorStop(0,"#ffffec");glow.addColorStop(1,"#ffaf5500");disc(0,0,60,glow);
    return;
  }
  g.rotate(i?-.34:.37);
  const ring=a=>{
    for(let j=114;j<198;j+=2){
      g.beginPath();g.ellipse(0,0,j,j*.247,0,a,a+pi);
      g.lineWidth=2;g.strokeStyle=j>163&&j<171?"#392f28a0":j%6?"#e6cb9ec9":"#a59883ce";g.stroke();
    }
  };
  if(i)ring(pi);
  const r=i?87:154;
  g.save();disc(0,0,r,i?"#e4c494":"#d5d5cf");g.clip();
  if(i){
    for(let y=-r;y<r;y+=4){
      g.fillStyle=["#a56739aa","#e1ae76a1","#fff8cec0","#85644f98"][Math.floor(rnd()*4)];
      g.fillRect(-r,y,2*r,1+3*rnd());
    }
  }else{
    for(let j=0;j<2200;j++){
      const x=2*r*(rnd()-.5),y=2*r*(rnd()-.5),s=j<24?14+22*rnd():1+7*rnd()**4;
      disc(x,y,s,"#fff9ec66");disc(x-s*.16,y-s*.23,s,"#33384d42");
    }
  }
  const shade=g.createRadialGradient(-r*.56,-r*.37,0,-r*.44,-r*.32,1.42*r);
  shade.addColorStop(0,"#fffee72d");shade.addColorStop(.6,"#18233927");shade.addColorStop(.94,"#080f21ed");
  disc(0,0,r,shade);g.restore();
  if(i)ring(0);
}

function eyepiece(c){
  const data=c.visitData,i=data.target;
  function layer(n){const a=document.createElement("canvas");a.width=a.height=n;return a;}
  const lens=layer(640),sharp=layer(640),soft=layer(40),g=lens.getContext("2d"),p=sharp.getContext("2d");
  sky(p,640,640,1050);p.translate(320,320);object(p,i);
  soft.getContext("2d").drawImage(sharp,0,0,40,40);
  const zoomIn=L("확대","Zoom in"),zoomOut=L("축소","Zoom out");
  let phase=0,locked=false,zoom=false,dirty=true,ready=false,miss=0;
  const action={n:L("초점 고정","Lock focus"),fn(s){
    if(locked){zoom=!zoom;s.n=zoom?zoomOut:zoomIn;}
    else if(ready){locked=true;data.seen|=1<<i;s.n=zoomIn;}
    else miss=1.4;
    dirty=true;return false;
  }};
  function draw(dt){
    if(locked&&!dirty)return;
    dirty=false;phase+=dt*1.56;miss-=dt;
    const delta=locked?0:Math.cos(phase),k=zoom?450:320;
    ready=Math.abs(delta)<.23;
    g.fillStyle="#030712";g.fillRect(0,0,640,640);
    g.save();g.translate(320,320);
    g.beginPath();g.arc(0,0,262,0,tau);g.clip();
    g.drawImage(sharp,-k,-k,k*2,k*2);
    if(!locked){
      g.globalAlpha=Math.min(1,Math.abs(delta)*1.34);g.drawImage(soft,-k,-k,k*2,k*2);g.globalAlpha=1;
      for(const r of [217,217+delta*39]){
        g.beginPath();g.arc(0,0,r,0,tau);g.lineWidth=4;g.strokeStyle=ready?"#69ffb7":r===217?"#ffbf63":"#fafcff";g.stroke();
      }
    }
    g.restore();
    g.textAlign="center";g.fillStyle="#f3cf91";g.font="bold 32px sans-serif";
    g.fillText(tr(names[i])+"  /  "+tr(L("모의 관측","Simulation")),320,40,590);
    g.fillStyle=ready?"#69ffb7":"#f4f6ff";g.font="bold 28px sans-serif";
    g.fillText(tr(locked?L("일지에 기록했어요. 이동하면 돌아가요.","Logged. Move to return."):
      miss>0?L("초록색으로 바뀔 때 눌러 보세요.","Press when the circles turn green."):
      L("두 원이 겹치면 눌러요","Tap when the circles meet")),320,622,600);
  }
  draw(0);c.inspect(lens,action,draw);
}
})();
