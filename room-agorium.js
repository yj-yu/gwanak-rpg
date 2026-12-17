/* SNU Gwanak Residence Halls, 920. Sarangchae hosts small concerts
   https://snudorm.snu.ac.kr/커뮤니티/문화생활/작은-음악회/
   https://snudorm.snu.ac.kr/생활안내/시설물-예약/다인홀/
   The B1 hall has roughly 120 seats. Layout, lift, instruments and
   arrangements below are game designs, not surveyed plans. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-agorium"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1];
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const lounge=L("아고리움 1층 사랑채","Agorium 1F Sarangchae"),hall=L("지하 1층 다인홀","B1 Dain Hall");
const edit=L("악보 만들기","Compose"),play=L("미리 듣기","Preview"),guide=L("공연 안내","Program"),
 show=L("무대 연주","Play on stage"),lights=L("무대 조명","Stage lights"),seat=L("앉아서 감상","Watch seated"),
 exit=L("출구","Exit"),back=L("걷기로 돌아가기","Back to floor");
const names=["C","D","E","G","A"],palette=[0xf9856a,0xfac758,0x75e2be,0x69bcff,0xc599ff];
const walk=(id,n,yaw=0,pitch=0)=>({id,n,walk:id,yaw,pitch});
for(const lower of [false,true]){
 const dest=lower?lounge:hall,depth=lower?11:7;
 Rooms.register(lower?"gw-dain":"gw-agorium",{
  dong:"920",floor:lower?-1:1,n:lower?hall:lounge,icon:"🎶",first:true,batch:true,h:lower?6.4:4.6,
  sub:lower?L("사랑채에서 만든 곡을 다섯 개의 종으로 연주해 보세요.","Play your Sarangchae tune on five bells."):
   L("색깔 핀으로 여덟 박자를 채우고 지하 공연장으로 내려가세요.","Set eight beats with coloured pins, then take the lift downstairs."),
  bounds:{x0:-8,x1:8,z0:-depth,z1:depth},spawn:{x:0,z:lower?7.2:3.55,cam:0,pitch:lower?-.055:-.047},
  liftSpawn:{x:-4,z:depth-2.05,cam:-.43,pitch:-.04},
  cams:[...lower?[walk("show",show,0,-.24),walk("lights",lights,0,.14),walk("seat",seat,0,-.08)]:
    [walk("edit",edit,0,-.12),walk("play",play,.31,-.08),walk("guide",guide,0,.04)],
    walk("lift",dest,pi,-.15),walk("exit",exit,pi,-.09)],
  build(c){build(c,lower,depth,dest);},onClose:quiet
 });
}
function build(c,lower,depth,dest){
 const {TH:T,box:B,panel:P,cyl:C,mat:M,tex,scene,solid,spot,visitData:d}=c;
 d.notes??=[0,2,3,1,4,3,2,0];d.theme??=0;
 const night=PlayKit.hour()<6||PlayKit.hour()>=19,rain=PlayKit.rain();
 const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
 const walnut=M(0x643a29),oak=M(0xb67a47),paper=M(0xf5e8c7),iron=M(0x172932),teal=M(0x16595b),
  brass=M(0xe7ae4e,.33,{metalness:.25}),lamp=flat(0xffedbf),colours=palette.map(v=>flat(v));
 const H=c.def.h;
 const floor=tex(512,512,(g,w,h)=>{
  for(let j=0;j<16;j++){
   g.fillStyle=(lower?["#242135","#252237"]:["#986347","#ac7752","#aa7552"])[j%(lower?2:3)];
   g.fillRect(0,j*32,w,32);
   g.fillStyle="#281a212e";g.fillRect(0,j*32,w,1);g.fillRect(j*109%w,j*32,2,32);
  }
  for(let i=0;i<3500;i++){g.fillStyle=i%2?"#fffadd12":"#130f1b18";g.fillRect(i*67%511,i*41%509,lower?2:8+i%36,1);}
 },3,depth*.36);
 c.shell({floor:M(0xffffff,.72,{map:floor}),wall:lower?0x35232a:0xeadac1,ceil:lower?0x171924:0xe7e2d4,
  lights:[],amb:lower?.86:night?.78:rain?1.12:1.47,sky:night?0xadbded:0xfff6e6});
 const sun=new T.DirectionalLight(lower?0xffd4a2:night?0xb8cbff:rain?0xe4efff:0xffe5b2,lower?1.85:night?.93:rain?1.22:1.95);
 sun.position.set(-4,6,4);scene.add(sun);
 const fill=new T.DirectionalLight(0xffe8cf,lower?.85:night?1.26:.78);fill.position.set(4,4,-2);scene.add(fill);
 const shadow=flat(0xffffff,tex(96,96,(g,w,h)=>{
  const a=g.createRadialGradient(48,48,0,48,48,48);
  a.addColorStop(0,"#130c18a8");a.addColorStop(.62,"#130c1860");a.addColorStop(1,"#130c1800");
  g.fillStyle=a;g.fillRect(0,0,w,h);
 }));
 shadow.transparent=true;shadow.depthWrite=false;
 const shade=(x,z,w,l,y=.015)=>P(w,l,shadow,x,y,z,{rx:-pi/2});
 function sign(s,x,y,z,w,reverse=false){
  const map=tex(512,96,(g,W,H)=>{
   g.fillStyle="#153134";g.fillRect(0,0,W,H);g.fillStyle="#ffdc98";g.textAlign="center";
   g.font="bold 54px sans-serif";g.fillText(tr(s),256,67,477);
  });
  P(w,w*96/512,flat(0xffffff,map),x,y,z,{ry:reverse?pi:0});
 }
 for(const s of sides){
  B(.15,.26,depth*2,walnut,7.91*s,.14,0);
  for(let j=-depth+2;j<depth;j+=3){
   B(.25,H,.22,walnut,7.82*s,H/2,j);
   C(.035,.035,.56,iron,s*4,H-.28,j);
   C(.2,.42,.29,lower?iron:brass,s*4,H-.65,j);
   C(.37,.37,.04,lamp,s*4,H-.804,j);
  }
 }
 for(const x of [-4,0]){
  const label=x?dest:exit;
  B(2.45,3.3,.24,iron,x,1.65,depth-.15);
  for(const s of sides){
   B(1.14,2.67,.14,x?brass:oak,x+s*.58,1.35,depth-.29);
   B(.05,.63,.09,iron,x+s*.11,1.21,depth-.4);
   if(!x)B(.63,.87,.04,teal,x+s*.6,1.95,depth-.37);
  }
  sign(label,x,2.96,depth-.29,2.38,true);
  if(x)sign(lower?"1F":"B1",x,1.95,depth-.38,1.38,true);
  solid(x-1.26,x+1.26,depth-.43,depth);
  spot({id:x?"lift":"exit",n:label,x,z:depth-1.45,r:.5,pick:[x,1.58,depth-.23,2.44,3.25,.48],fn(){
   if(x)IndoorAccess.goFloor(c.def.id,lower?"gw-agorium":"gw-dain");else Rooms.close();
   return false;
  }});
 }
 const kit={...c,flat,shade,sign,night,rain,oak,walnut,paper,iron,teal,brass,lamp,colours};
 if(lower)auditorium(kit);else sarangchae(kit);
}
function sarangchae(c){
 const {box:B,panel:P,cyl:C,tex,solid,spot,flat,shade,sign,night,rain,oak,walnut,paper,iron,teal,brass,lamp,colours,visitData:d}=c;
 const pane=flat(0xffffff,tex(640,384,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,night?"#112049":rain?"#697e97":"#76bdec");grad.addColorStop(1,night?"#ca855b":"#f3ebce");
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(let j=0;j<3;j++){
   g.fillStyle=(night?["#32435f","#152d39","#142321"]:["#889fa4","#54776d","#345b48"])[j];
   g.beginPath();g.moveTo(0,h);
   for(let x=0;x<=w;x+=2)g.lineTo(x,130+j*46+41*Math.sin(x*pi/160+j)+9*Math.sin(x*.47));
   g.lineTo(w,h);g.fill();
  }
  for(let j=0;j<4;j++){
   const x=j*172+8,y=201+31*(j%3);
   g.fillStyle=night?"#3a3647":"#d1b899";g.fillRect(x,y,138,189);
   for(let a=0;a<5;a++)for(let b=0;b<6;b++){g.fillStyle=night&&(a+b+j)%3?"#ffe3a3":"#35475b";g.fillRect(x+a*27+6,y+b*26+8,17,16);}
  }
  if(rain)for(let i=0;i<470;i++){g.fillStyle="#e3f3ff61";g.fillRect(i*139%639,i*61%383,1,16);}
 }));
 for(const s of sides){
  for(const z of [-3.5,2.5]){
   P(5.75,3.01,pane,s*7.96,2.36,z,{ry:-s*pi/2});
   for(const k of [-2,-1,0,1,2])B(.14,3.04,.062,iron,s*7.86,2.36,z+k*1.423);
   for(const y of [.85,3.04,3.88])B(.22,.086,5.84,oak,s*7.81,y,z);
  }
  for(let j=0;j<34;j++)B(.13,4.55,.21,j%3?oak:walnut,s*(.13+j*.235),2.28,-6.86);
  for(const z of [-3,1.2,4.3]){
   const x=s*5.61;
   C(.85,.85,.102,oak,x,.76,z);C(.125,.14,.72,iron,x,.36,z);
   shade(x,z,3.5,3.1);solid(x-1.34,x+1.34,z-1.06,z+1.06);
   for(const a of sides){
    B(.5,.12,.55,teal,x+a*1.04,.46,z);
    B(.095,.58,.57,teal,x+a*1.27,.78,z);
    for(const k of sides)B(.06,.45,.41,walnut,x+a*1.04+k*.17,.225,z);
   }
   B(.39,.045,.51,paper,x-.29,.845,z,{ry:-.21});C(.08,.07,.17,teal,x+.21,.9,z-.21);
  }
 }
 // Music stand with a physical 8 by 5 pinboard. Only the eight pins move.
 B(4.56,1.1,1.17,walnut,0,.55,-4.06);
 B(4.69,.12,1.28,oak,0,1.06,-4.06);shade(0,-4,6,2.1);solid(-2.36,2.36,-4.78,-3.39);
 for(const y of [.14,.89])B(4.48,.025,.036,brass,0,y,-3.46);
 for(const x of [-2.22,-.88,.88,2.22])B(.045,.77,.036,brass,x,.51,-3.46);
 // Inlaid equalizer on the front of the stand.
 for(let j=-6;j<=6;j++)B(.044,.16+.34*Math.abs(Math.cos(j*.88)),.036,brass,j*.113,.52,-3.46);
 B(3.61,2.21,.22,brass,0,2.24,-4.19);B(3.38,2.07,.16,iron,0,2.24,-4.03);
 sign(L("사랑채 작은 음악회","Sarangchae Concert"),0,3.72,-4.21,3.67);
 const pins=[];
 for(let i=0;i<8;i++){
  const x=(i-3.5)*.4;
  for(let j=0;j<5;j++)C(.088,.088,.025,teal,x,1.48+j*.38,-3.94,{rx:pi/2});
  const pin=C(.13,.14,.12,colours[d.notes[i]]||teal,x,1.48+d.notes[i]*.38,-3.85,{rx:pi/2});
  pin.userData.live=true;pins.push(pin);
 }
 function refresh(i){
  const pin=pins[i],n=d.notes[i];pin.visible=n>=0;
  if(n>=0){pin.material=colours[n];pin.position.y=1.48+n*.38;}
 }
 for(let i=0;i<8;i++)refresh(i);
 const pinScale=pins[0].scale.clone();
 c.anim(()=>{
  const k=sequence.length===8?currentBeat():-1;
  for(let i=0;i<8;i++)pins[i].scale.copy(pinScale).multiplyScalar(i===k?1.24:1);
 });
 spot({id:"edit",n:edit,x:0,z:1.52,r:1.21,pick:[0,2.23,-4,3.65,2.2,.48],fn(){
  editor(c,refresh);return false;
 }});
 C(.21,.23,.14,brass,1.98,1.2,-3.83);C(.16,.16,.08,lamp,1.98,1.31,-3.83);
 spot({id:"play",n:play,x:1.76,z:-.36,r:.72,pick:[1.98,1.29,-3.83,.62,.41,.56],fn(){return perform(d);}});
 // Magazine rack and music program.
 B(2.65,2.51,.44,walnut,-4.36,1.26,-6.43);
 for(let i=0;i<3;i++){
  B(2.7,.085,.56,oak,-4.36,.39+i*.68,-6.16);
  for(let k=0;k<5;k++){
   B(.4,.56,.08,[paper,teal,brass][(i+k)%3],-5.34+.49*k,.71+i*.68,-6.11,{rx:-.19});
   B(.29,.045,.04,iron,-5.34+.49*k,.85+i*.68,-6.04);
  }
 }
 sign(guide,-4.36,2.74,-6.07,2.26);solid(-5.74,-2.96,-6.82,-5.81);
 spot({id:"guide",n:guide,x:-3.62,z:-3.88,r:.65,pick:[-4.36,1.46,-6.25,2.73,2.92,.75],
  fn(){return L("사랑채에서 작은 음악회가 열려요. 핀을 한 번 더 누르면 한 박자 쉬어요.","Sarangchae hosts small concerts. Tap a pin again for a rest.");}});
 solid(2.77,3.27,-3.96,-3.46);
 c.host({key:"agorium",role:"admin",x:3.02,z:-3.71,dir:-.62,top:"#ce8c50",name:L("연주자에게 묻기","Ask the musician"),
  lines:[L("한 칸에 음 하나씩 골라 보세요. 왼쪽부터 차례로 연주돼요.","Pick one note per column. The tune plays from left to right."),
   L("승강기를 타고 지하 1층에 가면 같은 곡을 종으로 들을 수 있어요.","Take the lift to B1 to hear your tune played on bells.")]});
}

function auditorium(c){
 const {TH:T,box:B,panel:P,cyl:C,mat:M,tex,solid,spot,flat,shade,sign,oak,walnut,iron,brass,lamp,colours,visitData:d}=c;
 const velvet=M(0x862238),seatBack=M(0xb34545),black=M(0x161427);
 const themes=[L("별빛","Starlight"),L("노을","Sunset"),L("숲","Forest")];
 const glow=flat(0xffdd99),sky=tex(768,320,()=>{});
 function paint(){
  const g=sky.image.getContext("2d"),i=d.theme,a=g.createLinearGradient(0,0,0,320);
  a.addColorStop(0,["#100e38","#532354","#093634"][i]);a.addColorStop(1,["#416bb2","#ff975a","#40b496"][i]);
  g.fillStyle=a;g.fillRect(0,0,768,320);
  for(let k=0;k<168;k++){
   g.fillStyle=k%2?"#fff3d2":"#fff1a883";g.fillRect(k*113%764,k*31%320,k%3+1,k%3+1);
  }
  for(let j=0;j<4;j++){
   g.fillStyle="#07173249";g.beginPath();g.moveTo(0,320);
   for(let x=0;x<=768;x+=4)g.lineTo(x,175+29*j+32*Math.sin(x*.021+j)+12*Math.sin(x*.052+j));
   g.lineTo(768,320);g.fill();
  }
  sky.needsUpdate=true;glow.color.setHex([0x86ccff,0xff9068,0x70f4bc][i]);
 }
 paint();
 B(13.9,.55,4.51,walnut,0,.275,-8.71);B(14,.12,4.56,oak,0,.59,-8.71);
 B(13.94,.04,.055,glow,0,.48,-6.42);solid(-7,7,-11,-6.39);
 P(10.92,4.88,flat(0xffffff,sky),0,3.04,-10.89);
 B(10.12,.25,.31,brass,0,4.75,-8.68);
 sign(hall,0,5.52,-8.68,4.24);
 const bells=[],flashes=[];
 for(let j=0;j<5;j++){
  const x=(j-2)*1.79,y=-1.47+.14*j;
  const g=c.group(x,4.65,-8.68);g.userData.live=true;bells.push(g);
  const to={to:g,seg:24};
  C(.05,.05,-y,brass,0,y/2,0,to);
  C(.25,.48,.91,brass,0,y-.39,0,to);
  C(.48,.65,.24,colours[j],0,y-.965,0,to);
  C(.64,.64,.08,brass,0,y-1.1,0,to);
  C(.13,.12,.23,iron,0,y-1.24,0,to);
  const flash=C(.66,.66,.036,colours[j],x,.69,-8.68);
  flash.userData.live=true;flash.visible=false;flashes.push(flash);
  shade(x,-8.68,2,1.3,.661);
 }
 c.anim(()=>{
  const elapsed=clock(),index=currentBeat();
  for(let j=0;j<5;j++){
   const k=sequence.lastIndexOf(j,index);
   const t=k<0?Infinity:elapsed-k*interval;
   bells[j].rotation.z=t<1.5?.32*Math.sin(11*t)*Math.exp(-2.7*t):0;
   flashes[j].visible=index>=0&&sequence[index]===j;
  }
 });
 for(const s of sides){
  B(.22,4.09,.21,brass,4.92*s,2.69,-8.68);
  for(let j=0;j<12;j++)C(.139,.185,5.52,j%2?velvet:walnut,s*(5.26+j*.22),3.38,-7.58-j*.16);
  for(let j=0;j<19;j++){
   const z=-9+j*1.05;
   B(.23,5.85,.84,j%2?black:walnut,s*7.79,3,z);
   B(.27,3.1,.046,glow,s*7.75,3.24,z-.47);
  }
  // Ten rows, six places on either side. Keep cross aisles open.
  for(let row=0;row<10;row++){
   const z=-3.57+row*1.11+(row>=5?.98:0);
   for(let j=0;j<6;j++){
    const x=s*(1.37+.84*j);
    B(.73,.14,.59,velvet,x,.49,z);
    B(.73,.8,.145,seatBack,x,.73,z+.29,{rx:.104});
    B(.12,.44,.47,iron,x,.22,z);
    B(.082,.32,.56,walnut,x+s*.382,.55,z);
   }
   solid(s*.96,s*6.02,z-.31,z+.43);
   shade(s*3.48,z,6.65,1.36);
   B(.26,.027,.15,glow,s*.79,.028,z);
  }
 }
 B(1.28,1.12,.56,iron,5,.56,-5.98);
 B(1.31,.07,.61,brass,5,1.14,-5.98);solid(4.32,5.68,-6.32,-5.64);
 for(let i=-1;i<=1;i++)C(.13,.13,.071,colours[i+2],5+.35*i,1.22,-5.96);
 sign(lights,5,.78,-5.68,1.18);
 spot({id:"lights",n:lights,x:5,z:-4.59,r:.76,pick:[5,.68,-5.98,1.4,1.4,.64],fn(){
  d.theme=(d.theme+1)%3;paint();return themes[d.theme];
 }});
 spot({id:"show",n:show,x:0,z:-4.7,r:1.1,pick:[0,2.8,-8.69,9.7,4,1.35],fn(){return perform(d);}});
 spot({id:"seat",n:seat,x:0,z:5.32,r:1.1,pick:[1.37,.68,5.18,.8,1.25,1.2],fn(){
  const action={n:back,fn(){end();return false;}};
  const end=c.follow(action,(_,cam)=>{
   cam.position.set(1.37,1.32,5.03);cam.lookAt(0,2.82,-8.68);
  },quiet);
  Rooms.note(perform(d),4300);return false;
 }});
 solid(-6.97,-6.47,-5.89,-5.39);
 c.host({key:"dain",role:"admin",x:-6.72,z:-5.64,dir:.81,top:"#418386",name:L("무대 담당자에게 묻기","Ask the stage manager"),
  lines:[L("오른쪽 조명 탁자에서 무대 색을 바꾸고 객석에서 감상해 보세요.","Change the lighting on the right, then listen from a seat."),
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
  cam.position.set(0,2.24-.03*span,-3.85+span/(2*Math.tan(cam.fov*pi/360)));cam.rotation.set(0,0,0);
  layer.style.width=320/(span*cam.aspect)+"%";layer.style.height=190/span+"%";
 },()=>{layer.remove();quiet();});
}
})();
