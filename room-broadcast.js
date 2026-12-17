/* SNU's broadcasting studio at the IBK Communication Center
   https://www.snu.ac.kr/about/president/news?bbsidx=121499&md=v
   Fictional set, floor plan, miniature scenery and local rehearsal.
   Only the existing room camera is used. No recording or streaming. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-broadcast"])return;
const {L}=PlayKit,pi=Math.PI;
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const host=L("A 진행자","A Presenter"),model=L("B 관악 모형","B Campus"),
 weather=L("날씨 바꾸기","Change weather"),direct=L("방송 연습","Rehearsal"),
 report=L("연출 기록","Scorecard"),exit=L("출구","Exit"),back=L("걷기로 돌아가기","Back to floor");
const walk=(id,n,yaw=0,pitch=0)=>({id,walk:id,n,yaw,pitch});
const sides=[-1,1];
Rooms.register("gw-broadcast",{
 dong:"64",first:true,batch:true,h:5.6,icon:"🎥",
 n:L("64동 방송영상스튜디오","Broadcast Studio 64"),
 sub:L("카메라를 확인하고 뒤쪽 조정실에서 방송을 연습하세요.","Check the cameras and rehearse in the control room behind you."),
 bounds:{x0:-8,x1:8,z0:-9,z1:9},spawn:{x:0,z:1.18,cam:0,pitch:-.035},
 cams:[walk("a",host),walk("b",model),walk("weather",weather,.58,.075),
       walk("direct",direct,-.166,.08),walk("report",report,.166,.08),walk("exit",exit,pi,-.11)],
 build(c){
  const {TH:T,mat:M,box:B,cyl:C,panel:P,tex,spot,solid,scene}=c;
  const night=PlayKit.hour()<6||PlayKit.hour()>=19;
  const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
  const black=M(0x151d2a),steel=M(0x485465,.43),white=M(0xf2ede7),
   teal=M(0x106978),navy=M(0x122956),oak=M(0xcc8152),red=flat(0xff534d),
   aqua=flat(0x68efd7),ivory=flat(0xfff0cd),blue=flat(0x679bff);
  const kit={...c,black,steel,white,teal,navy,oak,red,aqua,ivory,blue,flat,night};
  // Bake the softbox pools and contact shadows into the floor. The
  // mobile path shares the floor draw and needs no shadow-map pass.
  const px=c.low?32:56;
  const floor=tex(16*px,18*px,(g,w,h)=>{
   g.fillStyle="#323948";g.fillRect(0,0,w,h);
   for(let j=0;j<8800;j++){g.fillStyle=j%2?"#ffffff10":"#00000021";g.fillRect(j*57%(w-1),j*31%(h-5),3,1);}
   g.strokeStyle="#212a39";g.lineWidth=1.5;
   for(let x=0;x<8;x++)for(let y=0;y<9;y++)g.strokeRect(x*2*px,y*2*px,2*px,2*px);
   function pool(x,z,rx,rz,color){
    g.save();g.translate((x+8)*px,(z+9)*px);g.scale(rx*px,rz*px);
    const grad=g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,color);grad.addColorStop(.62,color+"83");grad.addColorStop(1,color+"00");
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
   }
   for(const s of sides){
    pool(2.65*s,-4.9,4.9,4.8,s<0?"#638a9a":"#627dac");
    pool(2.65*s,-1.44,1.15,1,"#10131e");
    pool(6.42*s,7.6,2.2,1.31,"#090d14");
   }
   pool(-2.65,-5.87,2.13,2.17,"#061324");
   pool(2.65,-6.9,3.18,2.62,"#061324");
   pool(0,4.44,4.57,1.38,"#0a0e19");
  });
  c.shell({floor:M(0xffffff,.62,{map:floor}),wall:0x283346,ceil:0x192235,lights:[],amb:1.5});
  for(const s of sides){
   const key=new T.DirectionalLight(s>0?0xffe1bc:0xb3d6ff,s>0?1.95:1.34);
   key.position.set(5*s,6,s>0?3:-2);scene.add(key);
  }
  // Acoustic fins, lighting grid, suspended softboxes and cables.
  for(const s of sides){
   for(let j=0;j<60;j++)B(.16,4.86,.14,j%5?black:steel,7.86*s,2.48,-8.85+j*.3);
   for(const z of [-7.5,-4.5,-1.5,1,5,7.7])B(7.94,.12,.13,steel,4*s,5.17,z);
   for(const x of [1,4,6.8])B(.1,.12,17.96,black,x*s,5.32,0);
   for(const x of [1,4.65])for(const z of [-7.5,-1.5,5]){
    B(.08,.56,.08,steel,x*s,4.94,z);
    B(1.32,.26,.86,black,x*s,4.6,z,{rx:.48});
    B(1.24,.045,.78,ivory,x*s,4.47,z-.067,{rx:.48});
   }
   for(let j=0;j<14;j++)B(.12,4.4,.16,oak,s*(5.3+j*.19),2.21,-8.86);
   for(const y of [.18,4.28])B(15.84,.05,.09,aqua,0,y,s*8.74);
  }
  for(const x of [-2.65,2.65]){
   B(5.12,4.16,.18,navy,x,2.15,-8.77);
   for(const y of [.3,4])B(4.9,.055,.1,blue,x,y,-8.65);
   for(const s of sides)B(.048,3.75,.08,aqua,x+s*2.43,2.15,-8.65);
  }
  const title=tex(768,448,(g,w,h)=>{
   const grad=g.createLinearGradient(0,0,w,h);
   grad.addColorStop(0,"#102963");grad.addColorStop(1,"#0294ae");g.fillStyle=grad;g.fillRect(0,0,w,h);
   g.strokeStyle="#92fff658";g.lineWidth=4;
   for(let j=0;j<14;j++){g.beginPath();g.ellipse(550,250,190,j*13+1,-.45,0,2*pi);g.stroke();}
   g.fillStyle="#f05147";g.fillRect(55,64,146,54);
   g.fillStyle="white";g.font="bold 42px sans-serif";g.fillText("64",99,106);
   g.textAlign="center";g.font="bold 58px sans-serif";g.fillText(tr(L("관악 소식","Campus News")),384,212,342);
  });
  P(4.74,3.04,flat(0xffffff,title),-2.65,2.32,-8.64);
  // Presenter and curved news desk.
  C(1.54,1.35,.84,navy,-2.65,.46,-5.87,{seg:40});
  for(const y of [.13,.81])C(1.55,1.55,.042,aqua,-2.65,y,-5.87,{seg:40});
  C(1.6,1.6,.096,white,-2.65,.93,-5.87,{seg:40});
  B(.55,.018,.36,white,-2.94,.99,-6.62,{ry:-.1});
  C(.09,.12,.052,black,-2.25,1,-6.55);
  B(.024,.38,.024,steel,-2.25,1.17,-6.7,{rx:-.85});
  C(.067,.067,.2,black,-2.25,1.33,-6.86,{rx:-.85});
  solid(-4.28,-1.02,-7.85,-4.25);
  c.host({key:"news",role:"admin",x:-2.65,z:-7.54,dir:0,tx:-2.65,tz:-3.85,
   name:L("진행자에게 묻기","Ask the presenter"),top:"#e5ba7b",
   lines:[L("제 쪽은 A, 오른쪽 날씨 모형은 B예요. 뒤쪽 조정실에서 화면을 바꿔 보세요.","I'm on A and the weather set is on B. Switch shots in the control room behind you."),
    L("매 지시의 마지막 0.5초 동안 화면을 유지하세요. 같은 지시가 나오면 그대로 두세요.","Hold the requested shot for the last half second of each cue. If it repeats, stay on that camera.")]});
  const change=miniature(kit);
  spot({id:"weather",n:weather,x:4.56,z:-3.5,r:.87,pick:[2.65,1.55,-6.9,4.2,3.11,3.4],fn:change});
  const lights=[];
  for(const s of sides){
   const x=s*2.65,z=-1.44;
   for(let j=0;j<3;j++){
    const a=j*pi*2/3,leg=c.group(x,0,z,a);
    B(.06,1.43,.06,steel,0,.68,.23,{to:leg,rx:-.34});
    B(.16,.14,.2,black,0,.08,.46,{to:leg});
   }
   B(.45,.36,.74,black,x,1.47,z);
   C(.19,.145,.45,steel,x,1.51,z-.52,{rx:pi/2});
   C(.166,.166,.03,navy,x,1.51,z-.756,{rx:pi/2});
   B(.66,.44,.12,steel,x,1.53,z+.39);
   const letter=s<0?"A":"B";
   const screen=tex(192,112,(g,w,h)=>{
    g.fillStyle="#101a28";g.fillRect(0,0,w,h);g.fillStyle=s<0?"#8dfff0":"#ffb665";
    g.font="bold 78px sans-serif";g.textAlign="center";g.fillText(letter,96,85);
   });
   P(.59,.36,flat(0xffffff,screen),x,1.53,z+.455);
   const light=B(.19,.09,.12,red,x,1.76,z+.25);light.userData.live=true;light.visible=false;lights.push(light);
   solid(x-.58,x+.58,z-.81,z+.55);
   spot({id:letter.toLowerCase(),n:s<0?host:model,x,z:.48,r:.81,pick:[x,1.1,z,1.1,2,1.48],
    fn(){view(s>0?1:0);return false;}});
  }
  const update=booth(kit,view);
  function view(shot){
   const live=shot==null;
   const reset=()=>{for(const light of lights)light.visible=false;};
   function aim(cam,index){
    lights[0].visible=!index;lights[1].visible=!!index;
    // Crop the set for the active lens without modifying the walking FOV.
    const x=index?2.65:-2.65;
    const narrow=cam.aspect<.8;
    cam.position.set(x,index?2.22:1.62,index?(narrow?-2.32:-3.4):(narrow?-4.73:-5.48));
    cam.lookAt(x,index?1.67:1.53,index?-6.8:-7.54);
   }
   if(live){rehearse(c,aim,reset,update);return;}
   const action={n:back,fn(){end();return false;}};
   const end=c.follow(action,(_,cam)=>aim(cam,shot),reset);
   Rooms.note(tr(shot?model:host),2400);
  }
 }
});

// An invented tabletop view of Gwanaksan, the main gate and Jahayeon.
function miniature(c){
 const {TH:T,box:B,cyl:C,panel:P,mat:M,tex,flat,white,oak,steel,teal,night,visitData:d}=c;
 const modes=[L("맑음","Clear"),L("소나기","Shower"),L("밤","Night")];
 d.mode=PlayKit.rain()?1:night?2:0;
 B(4.28,.89,3.36,teal,2.65,.45,-6.94);
 B(4.4,.08,3.4,oak,2.65,.93,-6.94);
 B(4.3,.04,3.28,M(0x679557),2.65,.99,-6.94);
 c.solid(.45,4.85,-8.65,-5.23);
 const sky=tex(640,384,()=>{});
 P(4.74,3.33,flat(0xffffff,sky),2.65,2.18,-8.64);
 for(const [x,h,r] of [[1.15,.98,.61],[1.8,1.26,.65],[2.48,1.16,.54],[3.22,1.44,.69],[4.1,.96,.62]]){
  C(.05,r,h,M(0x296259),x,1+h/2,-8.03,{seg:7});
  C(.035,r*.55,h*.66,M(0x527f5a),x+.15,1+h*.33,-7.62,{seg:6});
 }
 const windows=flat(0x317498);
 for(const [x,z,h] of [[1.36,-7.24,.51],[2.1,-7.23,.67],[2.85,-7.23,.39],[3.74,-7.21,.48]]){
  B(.63,h,.4,white,x,1+h/2,z);
  B(.69,.045,.45,steel,x,1+h,z);
  for(let j=1;j<h*9;j++)B(.56,.055,.41,windows,x,1+j*.106,z);
 }
 for(let i=0;i<17;i++){
  const x=i<8?1+i*.45:i%2?1.02:4.37,z=i<8?-6.86:-6.49+(i-8)*.123;
  C(.025,.03,.17,oak,x,1.08,z);
  C(.013,.115,.26,teal,x,1.26,z);
 }
 const pond=C(.62,.62,.034,flat(0x51cce0),3.51,1.028,-6.12,{seg:32});
 pond.scale.z*=.63;
 B(.43,.024,1.43,steel,2.22,1.023,-6.05);
 for(let j=0;j<6;j++)B(.023,.008,.098,white,2.22,1.039,-5.46-j*.22);
 const gate=M(0xc2cdd2,.32,{metalness:.33});
 // Match the paired inclined beams and separate tower in assets.js.
 for(const s of sides){
  for(const z of [-5.94,-5.82])B(.91,.084,.06,gate,2.22+s*.325,1.34,z,{rz:-s*Math.atan2(.625,.65)});
  B(.11,.056,.19,steel,2.22+s*.65,1.04,-5.88);
  B(.053,1.05,.06,gate,3.07+s*.046,1.54,-6.03);
 }
 for(const y of [1.73,1.86,2.05])B(.22,.043,.084,gate,3.09,y,-6.03);
 // One line buffer. Only its vertical offset changes in rain mode.
 const drops=[];
 for(let i=0;i<(c.low?128:270);i++){
  const x=.62+i*83%401/100,y=1.19+i*67%188/100,z=-8.3+i*59%289/100;
  drops.push(x,y,z,x+.016,y-.085,z);
 }
 const lines=c.add(new T.LineSegments(new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(drops,3)),
   new T.LineBasicMaterial({color:0xa8dcff,toneMapped:false})),0,0,0);
 c.anim(t=>{if(lines.visible)lines.position.y=.2-(t*1.16)%.27;});
 function draw(){
  const i=d.mode,g=sky.image.getContext("2d");
  const grad=g.createLinearGradient(0,0,0,384);
  grad.addColorStop(0,["#1567b4","#273752","#09102d"][i]);grad.addColorStop(1,["#baffff","#aec7d4","#984876"][i]);
  g.fillStyle=grad;g.fillRect(0,0,640,384);
  if(i===2)for(let j=0;j<96;j++){g.fillStyle="#fff";g.fillRect(j*77%638,j*37%230,2,2);}
  g.fillStyle=["#ffcd54","#a9b8c1","#fff9e1"][i];
  for(let j=0;j<(i===1?5:1);j++){
   g.beginPath();g.arc(479+j*25,90+(j%2)*8,i===1?25:38,0,2*pi);g.fill();
  }
  g.fillStyle="white";g.font="bold 53px sans-serif";g.fillText(tr(modes[i]),124,100,280);
  sky.needsUpdate=true;lines.visible=i===1;windows.color.setHex(i===2?0xffcd68:0x317498);
 }
 draw();
 return ()=>{d.mode=(d.mode+1)%3;draw();return tr(model)+"   /   "+tr(modes[d.mode]);};
}

function booth(c,view){
 const {TH:T,box:B,panel:P,cyl:C,spot,tex,flat,black,steel,oak,ivory,red,aqua,blue,visitData:d}=c;
 const glass=new T.MeshBasicMaterial({color:0x68aceb,transparent:true,opacity:.09,depthWrite:false});
 // Two open sound doors flank the control room window.
 for(const s of sides){
  B(2.38,5.6,.22,black,s*6.81,2.8,2.2);
  c.partition(...(s<0?[-8,-5.62]:[5.62,8]),2.08,2.32);
  B(2.62,2.55,.22,steel,s*4.31,4.325,2.2);
  for(const x of [3,5.62])B(.12,3.04,.29,oak,x*s,1.52,2.2);
  B(2.63,.07,.32,aqua,s*4.31,3,2.2);
  B(2.58,.012,.3,steel,s*4.31,.009,2.2);
  B(1.28,2.88,.12,steel,.67*s,1.44,8.9);
  B(.88,1.16,.14,black,.67*s,1.71,8.87);
  B(.08,.55,.11,ivory,.14*s,1.13,8.74);
  for(let k=0;k<2;k++){
   const x=s*(5.8+k*1.28);
   B(1.16,2.8,.84,black,x,1.41,7.68);
   for(let j=0;j<12;j++){
    B(1,.18,.88,steel,x,.21+j*.214,7.68);
    for(let i=0;i<6;i++)B(.055,.044,.03,(i+j)%4?aqua:red,x+.42-i*.12,.22+j*.214,7.22);
   }
  }
  c.solid(s*5.15,s*7.73,7.18,8.16);
 }
 c.partition(-3,3,2.08,2.32);
 B(6,.91,.2,black,0,.455,2.2);B(6,2.21,.2,black,0,4.5,2.2);
 B(6,2.48,.05,glass,0,2.15,2.2);
 for(const y of [.92,3.37])B(6,.076,.24,oak,0,y,2.2);
 const label=tex(512,90,(g,w,h)=>{
  g.fillStyle="#862421";g.fillRect(0,0,w,h);g.fillStyle="white";g.textAlign="center";g.font="bold 58px sans-serif";
  g.fillText(tr(L("조정실","Control Room")),256,65,472);
 });
 P(3.88,.68,flat(0xffffff,label),0,3.91,2.07,{ry:pi});
 B(5.76,.83,1.38,black,0,.42,4.44);B(5.89,.095,1.46,oak,0,.87,4.44);
 c.solid(-2.98,2.98,3.67,5.21);
 const monitor=tex(768,336,()=>{});
 B(2.32,1.09,.14,black,0,1.69,4.07);
 P(2.18,.954,flat(0xffffff,monitor),0,1.69,4.15);
 for(const s of sides){
  B(.77,1.15,.45,steel,s*2.12,1.5,4.14);
  for(const y of [1.33,1.83])C(y<1.5?.29:.13,.18,.15,black,s*2.12,y,4.39,{rx:pi/2});
  for(let k=0;k<13;k++){
   const x=s*(.22+k*.19);
   B(.05,.02,.4,black,x,.93,4.79);
   B(.13,.06,.1,ivory,x,.97,4.71+k%4*.048);
   B(.125,.04,.084,[blue,aqua,red][k%3],x,.95,5.046);
  }
 }
 spot({id:"direct",n:direct,x:-.58,z:7.47,r:.53,pick:[-1.38,1.46,4.47,2.74,1.95,1.48],fn(){view();return false;}});
 spot({id:"report",n:report,x:.58,z:7.47,r:.53,pick:[1.38,1.46,4.47,2.74,1.95,1.48],
  fn(){return d.last?result(d):L("먼저 왼쪽에서 방송 연습을 시작하세요.","Start a rehearsal on the left first.");}});
 spot({id:"exit",n:exit,x:0,z:8.53,r:.4,pick:[0,1.5,8.84,2.6,3,.26],fn(){Rooms.close();return false;}});
 function update(){
  const g=monitor.image.getContext("2d");
  g.fillStyle="#09162b";g.fillRect(0,0,768,336);g.textAlign="center";g.font="bold 52px sans-serif";g.fillStyle="#ecfafb";
  g.fillText(d.last?result(d):tr(L("카메라 전환 연습","Camera rehearsal")),384,76,704);
  for(let j=0;j<4;j++){
   g.fillStyle=!d.last?"#294175":d.last[j]?"#077967":"#a62e35";g.fillRect(34+j*178,112,164,101);
   g.fillStyle="white";g.fillText(d.last?(d.cues[j]?"B":"A"):String(j+1),116+j*178,182);
  }
  g.fillStyle="#82f6e1";g.font="bold 44px sans-serif";g.fillText(tr(direct),188,295,314);g.fillText(tr(report),578,295,314);
  monitor.needsUpdate=true;
 }
 update();return update;
}
function result(d){
 return tr(L("성공","Correct"))+"  "+d.last.filter(Boolean).length+"/4    "+tr(L("최고 기록","Best"))+"  "+d.best+"/4";
}

// Four live cues. Hold the requested shot through the last half-second.
// An interrupted rehearsal never replaces the last completed scorecard.
function rehearse(c,aim,reset,update){
 const d=c.visitData,cues=d.round%2?[0,0,1,0]:[1,0,0,1],marks=[];
 const hold=L("그대로 유지","Hold this shot"),target=L("전환하세요","Switch now");
 let shot=0,time=0,changed=0,done=false;
 function prompt(){
  const i=marks.length;
  Rooms.note((i+1)+"/4   "+tr(cues[i]?model:host)+"   /   "+tr(shot===cues[i]?hold:target),8500);
 }
 function label(){
  const left=Math.ceil((marks.length+1)*4-time);
  action.n=(shot?"B → A":"A → B")+"   "+left+" s";
 }
 const action={fn(){
  if(done)end();
  else{shot=1-shot;changed=time;prompt();label();}
  return false;
 }};
 label();
 const end=c.follow(action,(dt,cam)=>{
  aim(cam,shot);
  if(done)return;
  time+=dt;
  const at=(marks.length+1)*4;
  if(time+1e-8>=at){
   marks.push(shot===cues[marks.length]&&changed<=at-.5+1e-8);
   if(marks.length===4){
    done=true;d.last=marks;d.cues=cues;d.round=(d.round||0)+1;
    d.best=Math.max(d.best||0,marks.filter(Boolean).length);update();
    Rooms.note(result(d),6000);action.n=back;return;
   }
   prompt();
  }
  label();
 },reset);
 prompt();
}
})();
