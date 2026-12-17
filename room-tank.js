/* SNU NAOE https://naoe.snu.ac.kr/research/facility lists the 42 towing
   tank as 110 m by 8 m and the carriage limit as 5 m/s. The walkways,
   observation booth, boat, braking game and waves are imagined, not a
   survey or a model of the facility's operating procedures. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-tank"])return;
const {L}=PlayKit,pi=Math.PI;
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const launch=L("예인 시작","Start tow"),rate=L("전차 속도","Speed"),wave=L("파도","Waves"),
 results=L("관제실 기록","Results"),replay=L("다시 보기","Replay"),exit=L("출구","Exit");
const guide=(id,n,yaw=0,pitch=0)=>({id,n,walk:id,yaw,pitch});
const goal=25,origin=50;
Rooms.register("gw-tank",{
 dong:"42",first:true,batch:true,icon:"⚓",h:9.2,far:158,
 n:L("42동 선형시험수조","Towing Tank 42"),
 sub:L("모형선의 중심을 25m 선에 멈추고 관제실에서 다시 보세요","Stop the boat's centre at 25 m and replay the run in the booth"),
 bounds:{x0:-9,x1:9,z0:-60,z1:66},spawn:{x:0,z:59.5,cam:0,pitch:.068},
 cams:[guide("start",launch,0,.105),guide("speed",rate,0,.12),guide("wave",wave,0,.12),
       guide("log",results,-.178,-.035),guide("replay",replay,.178,-.035),guide("exit",exit,pi,-.08)],
 build(c){
  const {TH:T,mat:M,box:B,cyl:C,panel:P,tex,solid,spot,visitData:d}=c;
  const night=PlayKit.hour()<6||PlayKit.hour()>=19,wet=PlayKit.rain();
  const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
  const iron=M(0x214453),metal=M(0x739595,.46),white=M(0xe1e7dc),blue=M(0x006584),
   yellow=M(0xf4ad30),orange=M(0xdf4b26),glass=M(0x133746,.28),ivory=flat(0xfff2d2),
   green=flat(0x73ffcd),amber=flat(0xffbe3a);
  const kit={...c,night,wet,flat,iron,metal,white,blue,yellow,orange,glass,ivory,green,amber};
  function sign(s,x,y,z,w,back=false){
   const map=tex(512,112,(g,W,H)=>{
    g.fillStyle="#123449";g.fillRect(0,0,W,H);g.fillStyle="#f3b545";g.fillRect(0,0,12,H);
    g.fillStyle="#f0faf7";g.font="bold 60px sans-serif";g.textBaseline="middle";g.textAlign="center";g.fillText(tr(s),260,57,466);
   });
   P(w,w*112/512,flat(0xffffff,map),x,y,z,{ry:back?pi:0});
  }
  hall(kit);
  const model=vessel(kit),surface=water(kit);
  d.speed=4;d.rough=false;
  let underway=false;
  function pose(t,dist,v,rough){
   const z=origin-dist,phase=1.65*z-3*t;
   const height=rough?.135:.023;
   model.boat.position.set(0,.16+height*Math.sin(phase),z);
   model.boat.rotation.x=-height*.44*Math.cos(phase);
   model.boat.rotation.z=height*.26*Math.sin(t*1.7);
   model.bridge.position.z=z-2.45;
   surface.clock.value=t;surface.amplitude.value=height;
   surface.ship.value=z;surface.speed.value=v;
  }
  pose(0,0,0,false);
  c.anim(t=>{if(!underway)pose(t,0,0,d.rough);});
  // Deck console. Repaint the two small surfaces only on input or finish.
  const panel=tex(768,320,()=>{}),log=tex(896,512,()=>{});
  function update(){
   const g=panel.image.getContext("2d");
   g.fillStyle="#092534";g.fillRect(0,0,768,320);
   g.textAlign="center";g.font="bold 46px sans-serif";g.fillStyle="#edb84b";
   g.fillText(tr(rate),192,64,335);g.fillText(tr(wave),576,64,335);
   g.font="bold 66px monospace";g.fillStyle="#a3ffe4";g.fillText(d.speed+" m/s",192,161);
   g.fillText(d.rough?"0.27 m":"0.05 m",576,161);
   g.strokeStyle="#47bed1";g.lineWidth=6;g.beginPath();
   for(let j=0;j<760;j+=3)g.lineTo(4+j,243+(d.rough?42:9)*Math.sin(.048*j));
   g.stroke();panel.needsUpdate=true;
   const p=log.image.getContext("2d");
   p.fillStyle="#072431";p.fillRect(0,0,896,512);
   p.fillStyle="#8ff4dc";p.font="bold 48px sans-serif";p.textAlign="center";
   p.fillText(tr(L("정지 위치","Stopping position")),448,70,814);
   const x=m=>48+800*m/35;
   for(let k=0;k<=35;k++){
    p.fillStyle=k===goal?"#ffbe4a":"#78b6c1";p.fillRect(x(k),286,3,k%5?10:24);
    if(k%5===0){p.font="26px monospace";p.fillText(k+"",x(k),344);}
   }
   p.fillStyle="#ffbe4a";p.fillRect(x(goal)-3,95,6,190);
   p.font="bold 35px monospace";p.fillText("25 m",x(goal),395);
   if(d.last){
    for(const [j,r] of [d.last,d.best].entries()){
     if(!r)continue;
     const y=134+j*85;
     p.fillStyle=j?"#f2c879":"#6df4de";p.fillRect(48,y,Math.max(2,x(r.distance)-48),19);
     p.font="bold 34px sans-serif";p.textAlign="left";
     p.fillText(tr(j?L("최고","Best"):L("최근","Last"))+"   "+r.distance.toFixed(2)+" m",48,y-10,475);
    }
    p.textAlign="center";p.font="bold 36px monospace";p.fillStyle="#fff";
    p.fillText(d.last.v+" m/s    "+(d.last.rough?"0.27":"0.05")+" m    "+d.last.time.toFixed(2)+" s",448,468);
   }else{
    p.font="bold 35px sans-serif";p.fillStyle="#eff7ff";
    p.fillText(tr(L("수조에서 먼저 출발하세요","Start a run at the tank")),448,466,820);
   }
   log.needsUpdate=true;
  }
  update();
  B(4.12,1.06,1.13,iron,-5.7,.53,57.12);
  B(4.19,.14,1.25,metal,-5.7,1.09,57.12);
  B(3.82,1.66,.13,iron,-5.7,1.99,56.83);
  P(3.67,1.53,flat(0xffffff,panel),-5.7,1.99,56.91);
  solid(-7.83,-3.54,56.48,57.76);
  for(const [id,n,x,col] of [["speed",rate,-6.64,amber],["wave",wave,-4.76,green]]){
   C(.25,.28,.15,iron,x,1.24,57.45);C(.19,.19,.085,col,x,1.35,57.45);
   spot({id,n,x,z:60.25,r:.67,pick:[x,1.8,57.21,1.78,2,1.1],fn(){
    if(id==="speed")d.speed=d.speed===5?3:d.speed+1;else d.rough=!d.rough;
    update();
    return id==="speed"?d.speed+" m/s   /   "+cue(d.speed):tr(d.rough?L("큰 물결","High waves"):L("잔물결","Low waves"));
   }});
  }
  // A booth with a door in the west wall. The player can walk around it
  // and back onto either of the long observation decks.
  for(const [a,b] of [[56,60],[63,66]]){
   B(.17,3.34,b-a,white,3.46,1.67,(a+b)/2);c.partition(3.36,3.56,a,b);
  }
  B(.24,.68,3,blue,3.46,3.01,61.5);
  for(const z of [60,63])B(.26,2.7,.12,iron,3.46,1.35,z);
  B(5.54,3.35,.19,blue,6.23,1.675,56.07);c.partition(3.38,9,55.96,56.18);
  B(5.62,.14,10,metal,6.2,3.42,61);
  B(3.32,.06,.46,ivory,6.2,3.31,61);
  B(4.34,2.54,.21,iron,6.2,1.83,56.37);
  P(3.82,2.26,flat(0xffffff,log),6.2,1.83,56.49);
  B(4.7,.74,.82,iron,6.2,.37,57.17);solid(3.82,8.58,56.18,57.64);
  sign(L("관제실","Control room"),6.2,2.64,55.95,3.24,true);
  for(const x of [5,7.4]){
   const play=x>6;
   C(.21,.21,.1,play?amber:green,x,.8,57.26);
   sign(play?replay:results,x,.42,57.61,1.7);
   spot({id:play?"replay":"log",n:play?replay:results,x,z:62.4,r:.83,
    pick:[x,1.52,56.88,2.12,2.8,1.38],fn(){
     if(!d.last)return L("수조에서 먼저 예인을 마치세요.","Finish a tow at the tank first.");
     if(!play)return summary(d.last);
     start(true);return false;
    }});
  }
  for(const s of [-1,1]){
   B(1.29,2.86,.13,blue,s*.665,1.43,65.89);B(.91,1.18,.07,glass,s*.665,1.85,65.8);
   B(.07,.46,.095,metal,s*.164,1.13,65.74);
  }
  sign(exit,0,3.17,65.81,2.25,true);
  spot({id:"exit",n:exit,x:0,z:64.52,r:.57,pick:[0,1.53,65.83,2.69,3.14,.25],fn(){Rooms.close();return false;}});
  sign("42    /    110 × 8 m",0,5.4,-59.93,8);
  solid(-2.85,-2.32,61.51,62.05);
  c.host({key:"tank",role:"student",x:-2.58,z:61.78,dir:2.04,top:"#e48c35",name:L("안내 학생에게 묻기","Ask the student guide"),
   lines:[L("예인 전차가 모형선을 끌어요. 노란 선에 닿기 조금 전에 제동을 걸어 보세요.","The carriage tows the model. Brake just before the yellow line."),
    L("오른쪽 관제실에서 마지막 주행을 위에서 다시 볼 수 있어요.","Watch your last run from above in the booth on the right.")]});
  spot({id:"start",n:launch,x:0,z:56.57,r:2.12,pick:[0,1.12,50,2.3,2.46,4.6],fn(){
   start(false);return false;
  }});
  function start(review){
   underway=true;
   run(c,review,pose,update,()=>{underway=false;});
  }
 }
});

function hall(c){
 const {TH:T,scene,box:B,panel:P,mat:M,tex,iron,metal,white,blue,yellow,ivory,night,wet,flat}=c;
 const tiles=tex(256,256,(g,w,h)=>{
  g.fillStyle="#98a4a6";g.fillRect(0,0,w,h);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   g.fillStyle=(i+j)%2?"#c3ccca":"#bec7c5";g.fillRect(i*64,j*64,63,63);
  }
  for(let k=0;k<1900;k++){g.fillStyle=k%2?"#ffffff31":"#2836401a";g.fillRect(k*77%251,k*29%233,1,1);}
 },4.5,31.5);
 c.shell({floor:M(0xffffff,.53,{map:tiles}),wall:0xcedade,ceil:0x829ba8,lights:[],
   amb:night?.88:wet?1.23:1.51,sky:night?0x8cadde:0xfafcff});
 const sun=new T.DirectionalLight(night?0xb5d5ff:wet?0xecf8ff:0xffedc7,night?.93:1.53);
 sun.position.set(-5,7,3);scene.add(sun);
 const fill=new T.DirectionalLight(0xfff0dd,1.11);fill.position.set(4,4,-2);scene.add(fill);
 scene.fog=new T.FogExp2(night?0x224056:0xb0cbd4,.012);
 const pane=flat(0xffffff,tex(512,168,(g,w,h)=>{
  const sky=g.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,night?"#102954":wet?"#8799ab":"#73b8e8");sky.addColorStop(1,night?"#ac795b":"#e3f6ff");
  g.fillStyle=sky;g.fillRect(0,0,w,h);
  for(let j=0;j<3;j++){
   g.fillStyle=(night?["#26324b","#16283c","#11222b"]:["#90a9b2","#557f76","#375949"])[j];g.beginPath();g.moveTo(0,h);
   for(let x=0;x<=w;x+=2)g.lineTo(x,66+j*32+23*Math.sin(x*pi/128+j)+Math.cos(x*.49)*6);
   g.lineTo(w,h);g.fill();
  }
  if(wet)for(let i=0;i<320;i++){g.fillStyle="#ffffff70";g.fillRect(i*77%w,51*i%h,1,10);}
 }));
 // The water surface covers the deck mesh. The continuous collision box
 // includes the carriage rails, so the walking avatar never enters the tank.
 c.solid(-4.66,4.66,-55.22,55.22);
 for(const s of [-1,1]){
  B(.45,.3,110.4,metal,4.28*s,.16,0);B(.149,.14,110.4,iron,4.28*s,.35,0);
  B(.14,.013,110.6,yellow,4.77*s,.011,0);
  B(.14,.015,110.6,white,5.02*s,.012,0);
  B(.31,1.42,126,blue,s*8.83,.71,3);
  B(.15,.15,126,iron,s*8.83,1.53,3);
  B(.13,.13,126,iron,s*8.83,6.46,3);
  for(let j=0;j<=20;j++){
   const z=-59.8+6.26*j;
   B(.31,8.87,.23,iron,s*8.69,4.43,z);
   if(j===20)break;
   P(6.14,2.33,pane,s*8.955,5.13,z+3.13,{ry:-s*pi/2});
   for(const h of [3.96,5.63,6.32])B(.11,.063,6.26,metal,s*8.85,h,z+3.13);
   for(let n=1;n<=3;n++)B(.11,2.32,.068,metal,s*8.85,5.14,z+n*1.565);
   B(.18,.18,3.64,iron,s*5.11,7.21,z,{rx:0,ry:pi/2});
   B(.95,.08,3.12,ivory,s*5.11,7.09,z);
  }
  for(let z=-55;z<=55;z+=2.5){
   B(.44,.027,.09,z%10===0?yellow:iron,s*4.98,.024,z);
   if(z%5===0)B(.69,.17,.36,metal,s*4.29,.13,z);
  }
  for(let j=0;j<9;j++){
   const z=-49+j*12;
   B(.17,1.73,4.2,white,s*8.6,2.33,z);
   for(let k=0;k<10;k++)B(.08,1.37,.084,metal,s*8.48,2.34,z-1.8+k*.4);
  }
 }
 for(let j=0;j<=20;j++){
  const z=-59.8+6.26*j;
  for(const y of [7.44,8.82])B(17.66,.18,.18,iron,0,y,z);
  for(let n=0;n<12;n++)B(.115,2,.117,metal,-7.92+n*1.44,8.12,z,{rz:n%2?.81:-.81});
 }
 for(const x of [-6,-2,2,6])B(.11,.11,125,metal,x,8.95,3);
 for(const s of [-1,1]){
  B(.28,1.32,.28,yellow,4.57*s,.67,origin-goal);
  B(.57,.29,.33,ivory,4.57*s,1.42,origin-goal);
 }
}

function vessel(c){
 const {TH:T,box:B,cyl:C,white,blue,iron,orange,yellow,glass,metal,green,ivory}=c;
 const boat=c.group(),bridge=c.group();
 boat.userData.live=bridge.userData.live=true;
 const b={to:boat},g={to:bridge};
 // The bow points down the negative Z axis.
 const hull=new T.Shape();
 hull.moveTo(-.51,-1.85);hull.lineTo(.51,-1.85);
 hull.quadraticCurveTo(1,1,0,2.2);hull.quadraticCurveTo(-1,1,-.51,-1.85);
 const profile=new T.ExtrudeGeometry(hull,{depth:.46,bevelSize:.05,bevelThickness:.04,bevelSegments:1,curveSegments:12});
 c.add(new T.Mesh(profile,orange),0,-.11,0,{...b,rx:-pi/2});
 c.add(new T.Mesh(new T.ShapeGeometry(hull,12),white),0,.395,0,{...b,rx:-pi/2});
 B(.96,.31,1.18,white,0,.55,.47,b);
 B(1.06,.32,.83,glass,0,.84,.47,b);
 B(1.17,.09,.98,blue,0,1.04,.47,b);
 B(.41,.065,.28,white,0,1.11,.7,b);
 B(.07,.87,.07,iron,0,1.49,.41,b);
 B(.56,.055,.08,white,0,1.72,.41,b);
 C(.063,.063,.095,green,0,1.98,.41,b);
 for(const s of [-1,1]){
  B(.042,.34,.05,white,.482*s,.84,.88,b);
  B(.09,.07,1.24,yellow,.51*s,.46,.46,b);
  C(.073,.086,.18,iron,.33*s,.49,1.53,b);
 }
 for(const s of [-1,1]){
  B(.51,.34,1.98,iron,s*4.28,.61,0,g);
  B(.29,2.09,.45,yellow,s*4.28,1.77,0,g);
  B(.21,1.59,.25,yellow,s*3.77,2.18,0,{...g,rz:-s*.73});
  B(.31,.15,.55,ivory,s*3.65,2.78,.05,g);
 }
 B(9.14,.45,.72,yellow,0,2.76,0,g);
 B(8.76,.09,.76,iron,0,2.66,0,g);
 B(1.04,.69,.96,iron,0,2.58,0,g);
 B(.44,.23,.08,green,0,2.54,.5,g);
 B(.085,1.43,.085,metal,0,1.58,0,g);
 B(.085,.085,1.59,metal,0,.88,.79,g);
 B(.08,.56,.08,metal,0,.62,1.57,g);
 return {boat,bridge};
}

// A single displaced surface, with procedural window glints and a wake.
// No additional reflection camera or texture fetch.
function water(c){
 const {TH:T,low,night,wet}=c;
 const uniforms={clock:{value:0},speed:{value:0},amplitude:{value:0},ship:{value:origin},
  lightLevel:{value:night?.48:wet?.78:1}};
 const material=new T.ShaderMaterial({uniforms,vertexShader:`
  uniform float clock, amplitude;
  varying vec2 tank;
  void main(){
   tank=vec2(position.x,-position.y);
   vec3 p=position;
   p.z+=amplitude*sin(1.65*tank.y-3.*clock);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,fragmentShader:`
  uniform float clock, speed, amplitude, ship, lightLevel;
  varying vec2 tank;
  void main(){
   float x=abs(tank.x), z=tank.y, aft=z-ship;
   float ripple=sin(z*6.5+clock*2.1+sin(tank.x*4.1-clock));
   float swell=cos(z*1.65-3.*clock);
   float bend=ripple*.12+swell*amplitude*2.;
   float strip=abs(fract((z+bend)/6.26)-.5);
   float windows=smoothstep(2.,3.8,x+bend)*(1.-smoothstep(.37,.48,strip));
   vec3 col=mix(vec3(.026,.29,.37),vec3(.18,.62,.7),.48+.26*swell+bend);
   col+=vec3(.34,.31,.28)*windows;
   col*=lightLevel*(1.-.48*(1.-smoothstep(.6,1.18,x))*(1.-smoothstep(1.65,2.4,abs(aft))));
   float wake=abs(x-.48-max(aft,0.)*.32-bend*.53);
   col+=vec3(.63,.86,.83)*(speed*.2)*smoothstep(-1.,1.,aft)*(1.-smoothstep(.04,.34,wake))*(1.-smoothstep(3.,11.,aft));
   float mark=abs(z-${(origin-goal).toFixed(1)});
   col=mix(col,vec3(1.,.8,.16),1.-smoothstep(.10,.16,mark));
   gl_FragColor=vec4(col,1.);
  }`});
 const mesh=c.add(new T.Mesh(new T.PlaneGeometry(8,110,low?2:4,low?330:660),material),0,.16,0,{rx:-pi/2,cast:false});
 mesh.userData.live=true;
 return uniforms;
}

const decel=2.5;
function cue(v){
 return tr(L("제동 추천 지점","Brake near"))+"  "+(goal-v*v/(2*decel)).toFixed(1)+" m";
}
function summary(r){
 const diff=r.distance-goal;
 const label=Math.abs(diff)<=1?L("성공","On target"):diff<0?L("목표 전","Short"):L("목표 초과","Overshot");
 return tr(label)+"  "+Math.abs(diff).toFixed(2)+" m  /  "+r.distance.toFixed(2)+" m";
}
function run(c,review,pose,update,cleanup){
 const d=c.visitData,{v,rough}=review?d.last:{v:d.speed,rough:d.rough};
 const brake=L("제동","Brake"),pause=L("일시 정지","Pause"),resume=L("재생","Play");
 const action={n:review?pause:brake,fn(){
  if(done)finish();
  else if(review){paused=!paused;action.n=paused?resume:pause;}
  else if(at===null)at=t;
  return false;
 }};
 let t=0,at=review?d.last.brake:null,paused=false,done=false;
 // Reach cruising speed in one second. Integrate analytically, including
 // braking during launch and the automatic stop after missing the target.
 const limit=.5+29/v;
 function track(dt,cam){
  if(done||paused)return;
  t+=dt;
  if(at===null&&t>=limit)at=limit;
  const u=Math.min(t,at??limit),a=Math.min(1,u);
  const initial=v*a,coast=Math.min(t-u,initial/decel);
  const dist=v*(a*a*.5+Math.max(0,u-1))+coast*(initial-decel*.5*coast);
  const speed=initial-decel*coast;
  pose(t,dist,speed,rough);
  const z=origin-dist;
  if(review){cam.position.set(0,6.86,z+.9);cam.lookAt(0,0,z-.38);}
  else{cam.position.set(.78,3.08,z+5.42);cam.lookAt(0,.66,z-.84);}
  if(at!==null&&coast>=initial/decel){
   done=true;
   if(!review){
    d.last={v,rough,brake:at,time:at+coast,distance:dist};
    if(!d.best||Math.abs(dist-goal)<Math.abs(d.best.distance-goal))d.best=d.last;
    update();
   }
   action.n=L("걷기로 돌아가기","Back to deck");
   Rooms.note(summary(d.last),4800);
  }else{
   const label=review?pause:at===null?brake:L("감속 중","Slowing");
   action.n=tr(label)+"  "+dist.toFixed(1)+" m";
  }
 }
 const finish=c.follow(action,track,cleanup);
 Rooms.note(review?tr(replay)+"  "+v+" m/s":cue(v),review?2400:11000);
}
})();
