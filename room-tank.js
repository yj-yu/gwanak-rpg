/* 42동 선형수조실험동의 예인수조 (room-tank.js)
   근거: 조선해양공학과 연구시설 안내(수조 110 x 8 x 3.5m, 상자보형 예인 전차)와 수조 전경 사진, 대학신문 2023-03-05(4m 모형선).
   사진대로: 창이 없는 길고 낮은 방, 어두운 골판 천장, 흰 벽 위쪽에 같은 간격으로 이어진 아래 비춤 등, 벽을 따라 늘어진 전차 전원 케이블과 붉은 전선,
   레일과 좁은 통로, 거의 검고 거울 같은 물, 멀리 보이는 초록 전차. 물 위의 등과 전차 그림자는 셰이더가 방 상자에 비춰 바로 계산한다(비춤 카메라 없음).
   조작반과 관제실의 자리, 제동 놀이는 지어낸 것이고 실제 운영 방법이 아니다. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-tank"])return;
const {L}=PlayKit,pi=Math.PI,HP=pi/2,no={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const launch=L("예인 시작","Start tow"),rate=L("전차 속도","Speed"),wave=L("파도","Waves"),
 results=L("관제실 기록","Results"),replay=L("다시 보기","Replay"),exit=L("출구","Exit");
const guide=(id,n,yaw=0,pitch=0)=>({id,n,walk:id,yaw,pitch});
const goal=25,origin=50;
const W=6.2,H=4.6,Z0=-60,Z1=66,WL=-.07,RAIL=.494;// 반폭, 천장, 두 끝, 물 높이, 레일 윗면
Rooms.register("gw-tank",{
 dong:"42",first:true,batch:true,icon:"⚓",h:H,far:158,bg:0x1c1a18,bright:.86,
 kits:["in-eng-tank","indoor-fix","indoor-door","indoor"],
 n:L("42동 선형시험수조","Towing Tank 42"),
 sub:L("모형선의 중심을 25m 선에 멈추고 관제실에서 다시 보세요","Stop the boat's centre at 25 m and replay the run in the booth"),
 bounds:{x0:-W,x1:W,z0:Z0,z1:Z1},spawn:{x:0,z:60.3,cam:0,pitch:.03},
 cams:[guide("start",launch,0,.12),guide("speed",rate,0,.03),guide("wave",wave,0,.03),
       guide("log",results,-.16,-.03),guide("replay",replay,.16,-.03),guide("exit",exit,pi,-.02)],
 build(c){return hall(c);}
});
function* hall(c){
 const {TH:T,mat:M,box:B,cyl:C,panel:P,tex,solid,spot,visitData:d}=c;
 const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
 const part=(id,x,y,z,o)=>c.part(id,x,y,z,{age:.16,far:200,...o});
 const steel=M(0x2b3033,.5,{metalness:.35}),grey=M(0x8a9296,.5,{metalness:.3}),body=M(0x4c5a60,.55),yellow=M(0xe0a92c,.55),amber=flat(0xffbe3a),green=flat(0x73ffcd);
 const wall=c.surf("paint",{c:0xe6e6e1}),floor=c.surf("epoxy",{c:0x7d8a92}),len=Z1-Z0,mid=(Z0+Z1)/2;

 /* 방: 양옆 좁은 통로와 앞뒤 마당만 바닥이 있고 가운데는 물 */
 for(const s of [-1,1])c.floor(P(W-4.5,110.4,floor,s*(W+4.5)/2,0,0,{rx:-HP}));
 c.floor(P(2*W,Z1-55.2,floor,0,0,(Z1+55.2)/2,{rx:-HP}));P(2*W,-55.2-Z0,floor,0,0,(Z0-55.2)/2,{rx:-HP});
 for(const s of [-1,1])P(len,H,wall,s*W,H/2,mid,{ry:-s*HP});P(2*W,H,wall,0,H/2,Z0);P(2*W,H,wall,0,H/2,Z1,{ry:pi});
 P(2*W,len,c.surf("ceil-metal",{c:0x4d453d}),0,H,mid,{rx:HP});
 const rib=M(0x3a342e,.7);for(let z=Z0+3;z<Z1;z+=5.5)B(2*W,.24,.16,rib,0,H-.12,z,no);
 c.solid(-4.66,4.66,-55.3,55.3);
 yield;
 for(const s of [-1,1]){
  for(let j=0;j<44;j++)part("tank-rail",s*4.30,0,-53.75+j*2.5,{size:[2.5,1,1],yaw:-s*HP});
  // 통로 쪽 얇은 난간
  for(const y of [.55,1.02])C(.017,.017,110,yellow,s*4.74,y,0,{rx:HP,seg:6,cast:false});for(let j=0;j<=44;j++)B(.03,1.02,.03,yellow,s*4.74,.51,-55+j*2.5,no);
  for(let j=0;j<22;j++){const z=-54+j*5.5;part("tank-light",s*W,3.66,z,{yaw:-s*HP});c.lamp(s*(W-.24),3.55,z,.16,1.15,{c:0xfdfbf2,i:2.4});}
  part("skirt",s*W,0,mid,{size:[len,1,1],c:0x55585a,yaw:-s*HP});
 }
 for(let j=0;j<92;j++)part("tank-cable",-W,4.28,-54.6+j*1.2,{yaw:HP});
 B(.03,.03,len-2,M(0xb3261e,.6),W-.05,4.12,mid,no);B(.10,.06,len-2,grey,W-.06,4.26,mid,no);// 붉은 전선과 전선관
 for(let j=0;j<8;j++)part("wave-maker",-3.5+j,WL,-53.9,{});for(let j=0;j<4;j++)part("wave-beach",-3+j*2,WL,53.4,{size:[1.98,1,1],yaw:pi});
 // 조파기 뒤 막음과 수조 끝벽
 for(const z of [-55.25,55.25])B(8.6,.5,.34,c.surf("conc",{c:0xa9a8a3}),0,.09,z,no);
 yield;

 /* 거리 표지: 5m 마다 벽에 작은 판, 25m 에 노란 기둥 */
 const nums=tex(256,64*8,(g,w)=>{for(let k=0;k<8;k++){g.fillStyle=k===5?"#f0b63a":"#f2f1ea";g.fillRect(0,64*k,w,64);g.fillStyle="#22303a";g.font="bold 46px sans-serif";g.textAlign="center";g.fillText(k*5+" m",w/2,64*k+48);}}),numM=M(0xffffff,.7,{map:nums});
 for(let k=0;k<8;k++){const g=new T.PlaneGeometry(.62,.155),u=g.attributes.uv;for(let j=0;j<4;j++)u.setY(j,1-(k+1-u.getY(j))/8);for(const s of [-1,1])c.add(new T.Mesh(g,numM),s*(W-.012),1.75,origin-k*5,{ry:-s*HP,cast:false});}
 for(const s of [-1,1]){B(.10,1.15,.10,yellow,4.57*s,.92,origin-goal,no);C(.055,.055,.09,amber,4.57*s,1.54,origin-goal,{seg:10,cast:false});}
 function sign(s,x,y,z,w,back=false){
  const map=tex(512,112,(g,Q,h)=>{
   g.fillStyle="#22343d";g.fillRect(0,0,Q,h);g.fillStyle="#e0a92c";g.fillRect(0,0,10,h);
   g.fillStyle="#f0faf7";g.font="bold 58px sans-serif";g.textBaseline="middle";g.textAlign="center";g.fillText(tr(s),260,57,466);
  });
  P(w,w*112/512,M(0xffffff,.6,{map}),x,y,z,{ry:back?pi:0});
 }
 sign("42    /    110 × 8 m",0,2.9,Z0+.02,5);

 /* 모형선, 예인 전차, 물 */
 const boat=c.group(),bridge=c.group();boat.userData.live=bridge.userData.live=true;
 const hull=c.partMesh("ship-model",{c:0x2e6f8f});hull.rotation.y=pi;boat.add(hull);
 yield;const cart=c.partMesh("tow-carriage",{});cart.rotation.y=pi;cart.position.y=RAIL;bridge.add(cart);
 const to={to:bridge,cast:false};// 전차 뒤에서 모형선 가운데로 뻗은 예인대
 B(.12,.12,2.1,yellow,0,1.02,2.75,to);B(.09,.86,.09,grey,0,.62,3.62,to);B(.3,.06,.3,steel,0,.21,3.62,to);
 yield;const surface=water(c);
 d.speed=4;d.rough=false;
 let underway=false;
 function pose(t,dist,v,rough){
  const z=origin-dist,phase=1.65*z-3*t;
  const height=rough?.135:.012;
  boat.position.set(0,WL+height*.75*Math.sin(phase),z);
  boat.rotation.x=-height*.44*Math.cos(phase);
  boat.rotation.z=height*.26*Math.sin(t*1.7);
  bridge.position.z=z-3.62;
  surface.clock.value=t;surface.amplitude.value=height;
  surface.ship.value=z;surface.speed.value=v;
 }
 pose(0,0,0,false);
 c.anim(t=>{if(!underway)pose(t,0,0,d.rough);});
 yield;

 /* 조작반과 기록 화면. 바뀔 때만 다시 그린다 */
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
 update();yield;
 // 왼쪽 마당의 조작반: 비스듬한 상판, 화면, 돌림 손잡이 둘
 const cx=-4.15,cz=57.25;
 B(2.7,.86,.62,body,cx,.43,cz);B(2.76,.05,.74,steel,cx,.90,cz+.04,{rx:.16,cast:false});B(2.5,.06,.5,steel,cx,.03,cz,no);
 B(2.1,.95,.07,steel,cx,1.52,cz-.16);P(1.98,.825,flat(0xffffff,panel),cx,1.52,cz-.12);B(.08,.3,.05,steel,cx,.98,cz-.17,no);
 solid(cx-1.4,cx+1.4,cz-.45,cz+.45);
 for(const [id,n,x,col] of [["speed",rate,-4.75,amber],["wave",wave,-3.55,green]]){
  C(.075,.085,.05,steel,x,.955,cz+.12,{seg:20,cast:false});C(.05,.05,.02,col,x,.99,cz+.12,{seg:20,cast:false});B(.012,.05,.10,M(0xe8e8e4,.4),x,.985,cz+.12,no);
  spot({id,n,x,z:58.75,r:.58,pick:[x,1.25,cz,1.15,1.3,.8],fn(){
   if(id==="speed")d.speed=d.speed===5?3:d.speed+1;else d.rough=!d.rough;
   update();
   return id==="speed"?d.speed+" m/s   /   "+cue(d.speed):tr(d.rough?L("큰 물결","High waves"):L("잔물결","Low waves"));
  }});
 }
 yield;

 /* 오른쪽 관제실: 수조가 보이는 창, 기록 화면, 책상 */
 const bx=1.95,bz=56.2,sill=.95,head=2.15,BH=2.75,frame={c:0x2f3235},inner=c.surf("paint",{c:0xdfe1de});
 B(W-bx,sill,.14,inner,(W+bx)/2,sill/2,bz);B(W-bx,BH-head,.14,inner,(W+bx)/2,(BH+head)/2,bz,no);
 for(const [a,b] of [[bx,2.05],[2.95,5.2],[6.1,W]])B(b-a,head-sill,.14,inner,(a+b)/2,(head+sill)/2,bz,no);
 for(const x of [2.5,5.65])part("win-fix",x,sill,bz,{size:[.9,head-sill,1],...frame});c.partition(bx-.07,W,bz-.12,bz+.12);
 for(const [a,b] of [[bz,60.6],[62.6,Z1]]){// 옆벽: 문 자리 하나, 창 두 칸
  const w=b-a;B(.14,sill,w,inner,bx,sill/2,(a+b)/2);B(.14,BH-head,w,inner,bx,(BH+head)/2,(a+b)/2,no);for(const z of [a+.2,b-.2])B(.14,head-sill,.4,inner,bx,(head+sill)/2,z,no);
  const k=Math.max(1,Math.round((w-.8)/1.5));for(let i=0;i<k;i++)part("win-fix",bx,sill,a+.4+(i+.5)*(w-.8)/k,{size:[(w-.8)/k,head-sill,1],yaw:HP,...frame});c.partition(bx-.1,bx+.1,a,b);
 }
 B(.16,BH-2.2,2.0,inner,bx,(BH+2.2)/2,61.6,no);for(const z of [60.6,62.6])B(.17,2.2,.07,M(0x2f3235,.5),bx,1.1,z,no);
 P(W-bx,Z1-bz,c.surf("ceil-600",{c:0xf0efea}),(W+bx)/2,BH,(Z1+bz)/2,{rx:HP});B(W-bx+.1,.08,Z1-bz,M(0x5a5f62,.6),(W+bx)/2,BH+.06,(Z1+bz)/2,no);
 for(const z of [58.2,61.2,64.2]){part("light-panel",4.1,BH,z,{size:[1.195,0,.295],c:0xffffff});c.lamp(4.1,BH-.012,z,1.16,.26,{c:0xfffaf0});}
 B(2.36,1.36,.06,steel,4.08,1.62,bz+.12);P(2.28,1.30,flat(0xffffff,log),4.08,1.62,bz+.155);
 B(3.7,.04,.7,M(0xe3e0d8,.5),4.1,.73,bz+.62);for(const x of [2.35,5.85])B(.05,.72,.62,body,x,.36,bz+.62,no);B(3.5,.4,.03,body,4.1,.5,bz+.32,no);solid(bx,W,bz,bz+1.0);
 for(const [x,yaw] of [[3.1,.2],[5.1,-.25]]){part("chair-mesh",x,0,bz+1.35,{c:0x1e1f21,yaw:pi+yaw});}solid(2.75,5.45,bz+1.0,bz+1.68);
 for(const [x,col] of [[3.1,green],[5.1,amber]]){B(.34,.05,.22,steel,x,.775,bz+.7,no);C(.035,.035,.03,col,x+.09,.81,bz+.7,{seg:14,cast:false});}
 const plate=tex(512,128,(g,w,h)=>{g.fillStyle="#22343d";g.fillRect(0,0,w,h);g.fillStyle="#f0faf7";g.font="bold 62px sans-serif";g.textAlign="center";g.fillText(tr(L("관제실","Control room")),w/2,84,w-40);});
 P(1.3,.325,M(0xffffff,.6,{map:plate}),bx-.09,2.46,61.6,{ry:-HP});
 for(const x of [3.1,5.1]){
  const play=x>4;
  spot({id:play?"replay":"log",n:play?replay:results,x,z:59.2,r:.83,
   pick:[x,1.3,bz+.35,1.9,2.0,1.0],fn(){
    if(!d.last)return L("수조에서 먼저 예인을 마치세요.","Finish a tow at the tank first.");
    if(!play)return summary(d.last);
    start(true);return false;
   }});
 }
 // 마당의 등, 문, 안내
 for(const x of [-3.9,-.6])for(const z of [57.6,60.6,63.6]){part("light-line",x,H-.35,z,{size:[1.5,1,1],c:0xffffff});for(const s of [-.55,.55])part("light-wire",x+s,H-.35,z,{size:[1,.35,1]});c.lamp(x,H-.42,z,1.44,.05,{c:0xfffaf0,i:3});}
 part("door-steel-2",0,0,Z1,{yaw:pi,c:0x5f7f94});part("exit-sign",0,2.42,Z1,{yaw:pi});part("extinguisher",-1.4,0,Z1-.2,{yaw:pi});part("hydrant-box",-2.9,0,Z1,{yaw:pi,c:0xc9cccd});part("switch",1.25,1.2,Z1,{yaw:pi});
 part("skirt",0,0,Z1,{size:[2*W,1,1],c:0x55585a,yaw:pi});solid(-1.1,1.1,Z1-.12,Z1);solid(-3.3,-2.5,Z1-.28,Z1);
 // 예비 모형선: 받침대 위에 마른 채로 둔 선체
 part("ship-model",-5.35,.92,62.3,{c:0x9c3b2c,yaw:0});for(const z of [61.1,63.4]){B(.72,.06,.08,grey,-5.35,.62,z,no);for(const s of [-1,1]){B(.05,.62,.05,grey,-5.35+s*.32,.31,z,no);B(.05,.26,.10,yellow,-5.35+s*.30,.76,z,no);}}B(.05,.05,2.3,grey,-5.35,.2,62.25,no);solid(-5.8,-4.9,60.1,64.6);
 spot({id:"exit",n:exit,x:0,z:64.75,r:.57,pick:[0,1.2,Z1-.08,2,2.4,.25],fn(){Rooms.close();return false;}});
 solid(-2.3,-1.8,61.6,62.1);
 c.host({key:"tank",role:"student",x:-2.05,z:61.85,dir:2.04,top:"#e48c35",name:L("안내 학생에게 묻기","Ask the student guide"),
  lines:[L("예인 전차가 모형선을 끌어요. 노란 선에 닿기 조금 전에 제동을 걸어 보세요.","The carriage tows the model. Brake just before the yellow line."),
   L("오른쪽 관제실에서 마지막 주행을 위에서 다시 볼 수 있어요.","Watch your last run from above in the booth on the right.")]});
 spot({id:"start",n:launch,x:0,z:56.5,r:1.95,pick:[0,.6,50,2.3,2.0,4.6],fn(){
  start(false);return false;
 }});
 function start(review){
  underway=true;
  run(c,review,pose,update,()=>{underway=false;});
 }
}

// 물 한 장. 눈에서 물로, 물에서 방의 벽, 천장, 등, 전차로 튀는 빛을 식으로 바로 구한다
function water(c){
 const {TH:T,low}=c;
 const uniforms={clock:{value:0},speed:{value:0},amplitude:{value:0},ship:{value:origin}};
 const material=new T.ShaderMaterial({uniforms,vertexShader:`
  uniform float clock, amplitude;
  varying vec3 at;
  void main(){
   vec3 p=position;at=vec3(p.x,0.,-p.y);
   p.z+=amplitude*sin(1.65*at.z-3.*clock);at.y=p.z;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,fragmentShader:`
  uniform float clock, speed, amplitude, ship;
  varying vec3 at;
  float ha(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1.,0.)),f.x),mix(ha(i+vec2(0.,1.)),ha(i+vec2(1.,1.)),f.x),f.y);}
  float bar(float v,float a,float b,float w){return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v));}
  vec3 room(vec3 p,vec3 r,float soft){
   r.y=max(r.y,.004);
   float tx=(sign(r.x)*${W.toFixed(2)}-p.x)/(abs(r.x)<1e-4?1e-4:r.x),ty=${(H-WL).toFixed(2)}/r.y,tz=((r.z>0.?${Z1.toFixed(1)}:${Z0.toFixed(1)})-p.z)/(abs(r.z)<1e-4?1e-4:r.z);
   float t=min(tx,min(ty,tz));vec3 h=p+r*t;
   vec3 col;
   if(t==ty)col=vec3(.050,.040,.032);
   else if(t==tz)col=vec3(.40,.40,.38);
   else{
    // 흰 벽: 등 아래가 밝고 위로 갈수록 어둡다. 등은 5.5m 마다
    float k=abs(fract((h.z+54.)/5.5+.5)-.5)*5.5;
    col=vec3(.50,.50,.47)*(.42+.75*exp(-1.1*(h.y-2.7)*(h.y-2.7))*(.65+.35*exp(-.35*k*k)));
    col*=1.-.75*smoothstep(3.8,4.35,h.y);
    float w=soft*t*.6+.015;
    col+=vec3(9.,8.9,8.5)*bar(h.y,3.50,3.62,w)*(1.-smoothstep(.56,.68+w,k))*min(1.,.12/(.12+w*1.4));
   }
   // 초록 전차: 상자보 하나로 보고 광선이 먼저 닿는 면의 색을 준다
   vec3 iv=1./vec3(abs(r.x)<1e-4?1e-4:r.x,r.y,abs(r.z)<1e-4?1e-4:r.z),a=(vec3(-4.5,.36,ship-5.4)-p)*iv,b=(vec3(4.5,1.46,ship-1.86)-p)*iv,lo=min(a,b),hi=max(a,b);
   float tn=max(lo.x,max(lo.y,lo.z)),tf=min(hi.x,min(hi.y,hi.z));
   if(tn>0.&&tn<tf&&tn<t){float gy=p.y+r.y*tn;col=tn==lo.y?vec3(.010,.030,.016):mix(vec3(.030,.115,.052),vec3(.35,.24,.03),step(1.38,gy));}
   return col;
  }
  void main(){
   float x=at.x,z=at.z,aft=z-ship;
   float r1=sin(z*5.3+clock*1.7+sin(x*3.1-clock*.8)),r2=sin(x*5.7+z*2.1-clock*1.3);
   float near=exp(-.05*distance(cameraPosition,at));
   // 지나간 자리의 물결
   float vee=abs(abs(x)-.30-max(aft+1.6,0.)*.27),on=min(1.,speed*.3),trail=smoothstep(-2.4,-1.4,aft)*(1.-smoothstep(6.,20.,aft))*on;
   float bow=trail*exp(-vee*vee*26.),wash=on*smoothstep(1.7,2.3,aft)*(1.-smoothstep(5.,13.,aft))*exp(-x*x*(3.4-.12*min(aft,14.)));
   vec2 q=vec2(x*8.,z*3.1+clock*.6);float g1=ns(q),g2=ns(q*2.7+7.3),mess=bow*.8+wash;
   float rip=.0035+amplitude*.10+.05*mess;
   vec3 n=normalize(vec3(-rip*(r2+(g1-.5)*7.*mess),1.,-amplitude*1.65*cos(1.65*z-3.*clock)-rip*(r1+(g2-.5)*7.*mess)));
   vec3 v=normalize(cameraPosition-at),r=reflect(-v,n);
   float f=.02+.98*pow(1.-clamp(dot(n,v),0.,1.),5.);
   vec3 col=vec3(.0045,.0125,.0135)+room(at,r,rip*2.+.004*(1.-near))*f;
   col+=vec3(.40,.45,.44)*smoothstep(.62,1.05,g1*.55+g2*.45+mess*.55-.12)*min(1.,mess*1.6);
   // 물에 잠긴 뱃전의 그늘
   col*=1.-.6*(1.-smoothstep(.22,.55,abs(x)))*(1.-smoothstep(1.7,2.3,abs(aft)));
   col=mix(col,vec3(.85,.55,.07),(1.-smoothstep(.035,.07,abs(z-${(origin-goal).toFixed(1)})))*.85);
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
 const mesh=c.add(new T.Mesh(new T.PlaneGeometry(8.2,110.2,1,low?330:660),material),0,WL,0,{rx:-HP,cast:false});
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
  if(review){cam.position.set(0,4.2,z+.9);cam.lookAt(0,0,z-.5);}
  else{cam.position.set(1.15,2.75,z+4.9);cam.lookAt(0,.35,z-1.1);}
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
