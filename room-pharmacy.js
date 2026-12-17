/* Bldg 21, Pharmacy Museum. Floor uses, dates and exhibit types:
   https://pharmacymuseum.snu.ac.kr/상설전시/
   The architecture, book illustrations, souvenirs, balance puzzle, lift
   layout and stamp trail are original game designs, not measured plans. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-pharmacy"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1];
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const floors=[
 {id:"gw-pharmacy",f:1,n:L("1층 가산약학역사실","1F Gasan History Gallery"),
  hint:L("책장을 넘겨 두 연도를 읽고 인장을 찍어 보세요.","Read both dates in the book, then press the seal."),
  a:L("연대기","Chronicle"),b:L("인장","Seal")},
 {id:"gw-exchange",f:3,n:L("3층 백우현홀","3F Baek Woo Hyun Hall"),
  hint:L("회전대에서 별 모양 기념품을 찾아 엽서에 담으세요.","Turn the display to the star, then print a postcard."),
  a:L("회전대","Carousel"),b:L("엽서","Postcard")},
 {id:"gw-balance",f:4,n:L("4층 약학전시홀","4F Pharmacy Exhibition Hall"),
  hint:L("두 종류의 추로 저울의 수평을 맞춰 보세요.","Level the balance using two kinds of weights."),
  a:L("1g 추","1 g weight"),b:L("2g 추","2 g weight")}
];
const card=L("관람권","Museum pass"),exit=L("출구","Exit");
const walk=(id,n,yaw=0,pitch=0,focus)=>({id,n,walk:id,yaw,pitch,focus});
for(const [i,stop] of floors.entries()){
 const others=floors.filter(d=>d!==stop);
 const focus=i===2?{x:0,y:1.87,z:-2.7,within:3.5}:null;
 Rooms.register(stop.id,{
  dong:"21",floor:stop.f,n:stop.n,sub:stop.hint,icon:"🏛",batch:true,first:true,h:4.8,
  bounds:{x0:-8,x1:8,z0:-7,z1:7},spawn:{x:0,z:4.2,cam:0,pitch:-.04},
  liftSpawn:{x:-3.38,z:4.64,cam:-.43,pitch:-.06},
  cams:[walk("a",stop.a,i===2?-.19:0,-.072,focus),
        walk("b",stop.b,i===2?.19:0,i===2?-.072:.088,focus),walk("card",card,0,-.062),
        ...others.map((o,j)=>walk("to"+o.f,o.f+"F",pi,-.11)),walk("exit",exit,pi,-.1)],
  build(c){gallery(c,i,stop,others);}
 });
}
function gallery(c,i,stop,others){
 const {TH:T,box:B,panel:P,cyl:C,mat:M,tex,solid,spot,scene,visitData:d,low}=c;
 d.seals??=0;d.page??=0;d.object??=0;d.ones??=0;d.twos??=0;
 const night=PlayKit.hour()<6||PlayKit.hour()>=19,wet=PlayKit.rain();
 const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
 const paper=M(0xffefcb),charcoal=M(0x29282a),brass=M(0xd89d49,.32,{metalness:.28}),
       trim=M([0x592e21,0x103c51,0x283932][i]),accent=M([0x9a382a,0x087e86,0x46735c][i]),
       lamp=flat(0xffe6ac),wood=M(0xffffff,.64,{map:tex(256,128,(g,w,h)=>{
        g.fillStyle=["#ac6741","#ce9c68","#8c6441"][i];g.fillRect(0,0,w,h);
        for(let k=0;k<420;k++){g.fillStyle=k%2?"#ffe2ab30":"#35150526";g.fillRect(k*59%371-91,k*17.32%h,8+k%84,.83);}
       })});
 const ring=(r,t,m,x,y,z,to)=>c.add(new T.Mesh(new T.TorusGeometry(r,t,6,low?32:56),m),x,y,z,{to,cast:false});
 function sign(s,x,y,z,w,back=false){
  P(w,w*.216,flat(0xffffff,tex(512,112,(g,W,H)=>{
   g.fillStyle=["#4c241e","#0b3346","#1e3e36"][i];g.fillRect(0,0,W,H);
   g.lineWidth=4;g.strokeStyle="#e8ba71";g.strokeRect(6,6,W-12,H-12);
   g.fillStyle="#fff5da";g.font="bold 55px sans-serif";g.textAlign="center";g.textBaseline="middle";
   g.fillText(tr(s),256,56,470);
  })),x,y,z,{ry:back?pi:0});
 }
 const floor=tex(low?768:1280,low?672:1120,(g,w,h)=>{
  g.scale(w/16,h/14);g.translate(8,7);g.fillStyle="#84664b";g.fillRect(-8,-7,16,14);
  const a=i===0?2:1,b=i===0?.32:1;
  for(let j=0;j<14/b;j++)for(let k=-1;k<16/a;k++){
   g.fillStyle=["#cd9869","#e4ded0","#b1b9af"][i];g.fillRect(-8+k*a+(i?0:j%3*.65),-7+j*b,a-.012,b-.012);
   g.fillStyle="rgba(76,46,24,"+((j*17+k*3)%7*.012+.02)+")";g.fillRect(-8+k*a+(i?0:j%3*.65),-7+j*b,a,b);
  }
  g.fillStyle=["#7d302a","#135665","#32574c"][i];g.fillRect(-1.48,-3,2.96,10);
  for(const s of sides){g.fillStyle="#dbb576";g.fillRect(s*1.36,-3,.037,10);}
  for(const [x,z,w,h] of [[0,-2.7,3.4,1.7],[-5,-1.5,2,1],[5,-1.5,2,1],[0,-6.55,8,1.6]]){
   g.save();g.translate(x,z);g.scale(w,h);
   const shade=g.createRadialGradient(0,0,0,0,0,1);
   shade.addColorStop(0,"#210f04d0");shade.addColorStop(1,"#210f0400");g.fillStyle=shade;
   g.fillRect(-1,-1,2,2);g.restore();
  }
  if(!night&&!wet){
   g.fillStyle="#fff3c73a";g.transform(1,0,-.36,1,0,0);
   for(let j=0;j<6;j++)for(let k=0;k<2;k++)g.fillRect(-7+j*1.91,-5.8+k*1.62,1.81,1.52);
  }
 });
 c.shell({floor:M(0xffffff,.64,{map:floor}),wall:[0xe4ceb1,0xe0ebe7,0xc9d3ca][i],
  ceil:i===0?0xcd9f75:0xf2eee2,lights:[],amb:night?.85:wet?1.24:1.57,sky:night?0x96acd7:0xfffbef});
 const key=new T.DirectionalLight(night?0xffdfb4:0xfff3e1,1.48);
 key.position.set(3,6,5);scene.add(key);
 const sky=new T.DirectionalLight(wet?0xa5d1f9:0xffe1a5,night?.34:1.23);
 sky.position.set(-4,5,-6);scene.add(sky);
 const view=tex(1024,256,(g,w,h)=>{
  const sky=g.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,night?"#11213e":wet?"#879fae":"#69b4e3");sky.addColorStop(1,night?"#9a6f6e":"#fff0cd");
  g.fillStyle=sky;g.fillRect(0,0,w,h);
  for(let j=0;j<3;j++){
   g.fillStyle=(night?["#414962","#2a394c","#142b32"]:["#7995a3","#537573","#395b50"])[j];
   g.beginPath();g.moveTo(0,h);
   for(let x=0;x<=w;x+=4)g.lineTo(x,65+j*46+35*Math.cos(x/124+j)+10*Math.sin(x*.058)+6*Math.cos(x*.32));
   g.lineTo(w,h);g.fill();
  }
  for(const x of [42,402,725]){
   const y=98+i*29+Math.cos(x)*23;
   g.fillStyle=night?"#544548":"#c3a38b";g.fillRect(x,y,262,196);
   for(let n=0;n<11;n++)for(let j=0;j<6;j++){
    g.fillStyle=night&&(n*7+j)%4?"#ffd49a":"#344857";g.fillRect(x+9+22*n,y+10+j*21,16,14);
   }
  }
  for(let n=0;n<190;n++){
   g.fillStyle=night?"#162a2b":n%2?"#6b854d":"#546939";g.beginPath();
   g.arc(n*79%w,187+34*i+36*Math.sin(n)+19*Math.cos(n*9),18+n%24,0,2*pi);g.fill();
  }
  if(wet)for(let n=0;n<600;n++){g.fillStyle="#ffffff60";g.fillRect(n*71%w,n*51%h,1,4+n%11);}
 });
 P(14.6,3.47,flat(0xffffff,view),0,2.62,-6.96);
 for(let j=0;j<9;j++)B(.086,3.6,.17,trim,-7.3+1.825*j,2.62,-6.84);
 for(const y of [.92,3.6,4.36])B(14.7,.094,.19,trim,0,y,-6.84);
 B(15,1,.88,wood,0,.5,-6.41);B(15.1,.08,.97,trim,0,1.04,-6.41);
 solid(-7.56,7.56,-7,-5.91);
 for(const s of sides){
  for(const z of [-5,0,4.86]){
   B(.27,4.8,.34,trim,s*7.82,2.4,z);
   B(.3,.72,.4,wood,s*7.8,.36,z);
  }
  for(let j=0;j<3;j++){
   const z=-3.6+3.6*j;
   B(.2,2.5,2.68,trim,s*7.84,2.15,z);
   for(let r=0;r<4;r++){
    B(.54,.066,2.68,wood,s*7.67,1.02+r*.57,z);
    for(let k=0;k<7;k++){
     const x=s*7.61,p=z+(k-3)*.34,y=1.06+r*.57;
     if(!i){
      B(.26,.47,.31,wood,x,y+.237,p);
      B(.027,.12,.2,paper,x-s*.14,y+.27,p);B(.065,.055,.08,brass,x-s*.17,y+.19,p);
     }else if(i===1){
      const h=.32+.04*((j+r+k)%4);
      B(.25,h,.27,[accent,brass,trim,paper][(j+r+k)%4],x,y+h/2,p);
      B(.04,.028,.27,brass,x-s*.12,y+.31,p);
     }else{
      C(.106,.122,.24,k%2?paper:accent,x,y+.13,p);
      C(.07,.07,.106,brass,x,y+.3,p);
     }
    }
   }
  }
  solid(s*7.31,s*8,-5.1,5.1);
 }
 for(const z of [-4,.32,4.5]){
  B(16,.25,.23,trim,0,4.62,z);
  for(const x of [-5,0,5]){
   C(.019,.019,.51,brass,x,4.29,z);
   C(.2,.39,.24,trim,x,3.98,z);C(.35,.35,.06,lamp,x,3.843,z);
  }
 }
 for(const x of [-5,0,5]){
  const dest=others[x<0?0:1],n=x?dest.n:exit;
  B(2.5,3.21,.18,trim,x,1.61,6.83);
  for(const s of sides){
   B(1.1,2.58,.094,x?brass:wood,x+s*.56,1.32,6.68);
   B(.04,.61,.085,lamp,x+s*.125,1.26,6.57);
  }
  sign(n,x,2.91,6.67,2.31,true);sign(x?dest.f+"F":exit,x,1.99,6.58,1.31,true);
  solid(x-1.26,x+1.26,6.5,7);
  spot({id:x?"to"+dest.f:"exit",n,x,z:5.35,r:.5,pick:[x,1.55,6.73,2.46,3.1,.39],fn(){
   if(x)IndoorAccess.goFloor(stop.id,dest.id);else Rooms.close();
   return false;
  }});
 }
 const table=(x,z,w,depth,h)=>{
  B(w,h-.08,depth,trim,x,h/2-.04,z);
  B(w+.07,.09,depth+.08,wood,x,h-.045,z);
  B(w,.035,depth+.02,brass,x,h-.16,z);
  solid(x-w*.5-.05,x+w*.5+.05,z-depth*.5-.05,z+depth*.5+.05);
 };
 table(5,-1.5,2.98,1.12,.85);
 const ticket=tex(768,512,()=>{}),g=ticket.image.getContext("2d");
 B(2.65,1.8,.11,trim,5,1.83,-1.53);P(2.53,1.69,flat(0xffffff,ticket),5,1.83,-1.463);
 function draw(){
  g.fillStyle="#fff0ce";g.fillRect(0,0,768,512);g.lineWidth=5;g.strokeStyle="#ba8043";g.strokeRect(14,14,740,484);
  g.fillStyle="#482a1c";g.textAlign="center";g.font="bold 50px sans-serif";
  g.fillText(tr(L("약학박물관 관람권","Pharmacy Museum Pass")),384,98,675);
  g.font="28px monospace";g.fillText("SNU   /   21     1915 — 2015",384,150);
  for(const [j,v] of floors.entries()){
   const stamped=d.seals&(1<<j);
   g.save();g.translate(162+222*j,289);g.rotate(stamped?[-.16,.08,-.11][j]:0);
   g.strokeStyle=g.fillStyle=stamped?["#a83927","#0c6576","#30715b"][j]:"#cebfa8";
   for(const r of [77,87]){g.beginPath();g.arc(0,0,r,0,pi*2);g.stroke();}
   g.font="bold 54px monospace";g.fillText(v.f+"F",0,15);
   if(stamped){g.font="bold 27px sans-serif";g.fillText("SNU",0,-36);g.fillText("✓",0,53);}
   g.restore();
  }
  g.font="bold 34px sans-serif";g.fillStyle="#713b24";g.fillText(status(),384,455,684);ticket.needsUpdate=true;
 }
 function status(){
  const n=floors.filter((_,j)=>d.seals&(1<<j)).length;
  return tr(n===3?L("세 전시실 관람 완료","All three galleries complete"):L("모은 도장","Stamps collected"))+"  "+n+"/3";
 }
 function stamp(){
  d.seals|=1<<i;draw();return status();
 }
 draw();
 spot({id:"card",n:card,x:5,z:2.78,r:1.16,pick:[5,1.61,-1.5,3,2.84,1.2],fn(){
  return status()+(d.seals===7?"":"   /   "+floors.filter((_,j)=>!(d.seals&(1<<j))).map(f=>f.f+"F").join("  "));
 }});
 solid(2.97,3.51,3.29,3.83);
 c.host({key:stop.id,role:"admin",x:3.24,z:3.56,dir:-1.59,top:["#7b3728","#264965","#345849"][i],
   name:L("해설사에게 묻기","Ask the guide"),lines:[stop.hint,L("층마다 도장을 모아 오른쪽 관람권을 확인하세요. 밖으로 나가면 새 관람이 시작돼요.","Check your stamps on the pass to the right. Leaving the building starts a new visit.")]});
 const kit={...c,flat,ring,wood,paper,brass,trim,charcoal,accent,sign,table,stamp,status};
 if(i===0)historyHall(kit);else if(i===1)exchangeHall(kit);else instruments(kit);
}

function historyHall(c){
 const {box:B,cyl:C,panel:P,tex,flat,wood,paper,brass,trim,accent,table,spot,sign,visitData:d}=c;
 table(0,-2.7,4.32,1.42,.87);
 // Upright folio, original illustrations rather than scans of the records.
 const left=tex(512,640,()=>{}),right=tex(512,640,()=>{});
 for(const s of sides){
  B(1.63,2.01,.14,accent,s*.815,1.96,-2.74);
  B(1.54,1.92,.095,paper,s*.795,1.96,-2.63);
  P(1.51,1.89,flat(0xffffff,s<0?left:right),s*.795,1.96,-2.575);
 }
 C(.063,.063,2.08,brass,0,1.96,-2.65);
 function page(){
  for(const [index,map] of [left,right].entries()){
   const g=map.image.getContext("2d");
   g.fillStyle=d.page?"#f5ead3":"#eddbb4";g.fillRect(0,0,512,640);
   g.strokeStyle="#864b27";g.lineWidth=4;g.strokeRect(19,19,474,602);
   g.fillStyle="#713320";g.textAlign="center";
   if(!index){
    g.font="bold 134px serif";g.fillText(d.page?"2015":"1915",256,240);
    g.fillRect(66,285,380,4);g.font="bold 43px sans-serif";
    g.fillText(tr(d.page?L("약학 교육 100년","A century of teaching"):L("조선약학강습소","Chosun Pharmacy School")),256,395,408);
    g.font="32px monospace";g.fillText(d.page?"II   /   II":"I   /   II",256,557);
   }else{
    g.fillStyle="#efe0bd";g.fillRect(48,85,416,427);
    const count=d.page?4:2;
    for(let j=0;j<count;j++){
     const y=449-j*83;
     g.fillStyle="#9e6543";g.fillRect(64,y-65,384,76);g.fillStyle="#3c514a";
     for(let k=0;k<8;k++)g.fillRect(77+k*46,y-52,32,48);
     g.fillStyle="#f5d895";g.fillRect(57,y+6,398,7);
    }
    const y=446-(count-1)*83;
    g.fillStyle="#633926";g.beginPath();g.moveTo(39,y-62);g.lineTo(256,y-149);g.lineTo(473,y-62);g.fill();
    g.font="32px serif";g.fillText(tr(L("상상도","Illustration")),256,574);
   }
   map.needsUpdate=true;
  }
 }
 page();
 const leaf=c.group(0,1.96,-2.54);leaf.userData.live=true;leaf.visible=false;
 B(1.54,1.91,.014,paper,.77,0,0,{to:leaf});B(.045,1.88,.022,brass,1.47,0,0,{to:leaf});
 let turn=1;
 c.anim((_,dt)=>{if(turn<1){turn=Math.min(1,turn+dt*2.2);leaf.rotation.y=-pi*turn;leaf.visible=turn<1;}});
 sign(L("약학 교육의 한 세기","A century of pharmacy"),0,.53,-1.973,2.95);
 spot({id:"a",n:L("책장 넘기기","Turn page"),x:0,z:2.45,r:1.33,pick:[0,1.91,-2.7,3.39,2.25,.55],fn(){
  d.page=1-d.page;turn=0;page();
  return d.page?L("2015년은 약학 교육 100주년이에요. 왼쪽 인장을 눌러 보세요.","2015 marked the centennial. Press the seal on the left."):
   L("1915년 조선약학강습소가 문을 열었어요.","The school's first pharmacy course opened in 1915.");
 }});
 table(-5,-1.5,2.62,1.32,.92);
 for(const s of sides)C(.061,.09,1.67,brass,-5+s*.77,1.77,-1.52);
 B(1.89,.18,.41,trim,-5,2.56,-1.52);
 B(1.49,.05,.88,paper,-5,.974,-1.49);const ink=C(.36,.36,.02,accent,-5,1.009,-1.49);
 ink.userData.live=true;ink.visible=!!(d.seals&1);
 const press=c.group(-5,1.64,-1.49);press.userData.live=true;
 C(.086,.086,1.54,brass,0,.75,0,{to:press});C(.33,.45,.21,accent,0,0,0,{to:press});
 C(.42,.42,.055,brass,0,-.12,0,{to:press});
 B(.96,.11,.14,wood,0,1.49,0,{to:press});
 let pressing=0;
 c.anim((_,dt)=>{if(pressing>0){pressing=Math.max(0,pressing-dt*1.6);press.position.y=1.64-.48*Math.sin(pi*pressing);
  if(pressing<=.5)ink.visible=true;}});
 sign("1915   /   2015",-5,.58,-.817,2.18);
 spot({id:"b",n:L("기념 인장 찍기","Press the seal"),x:-5,z:1.76,r:1.02,pick:[-5,1.75,-1.5,2,3,1.31],fn(){
  if(!d.page)return L("가운데 책에서 100주년을 찾아보세요.","Find the centennial in the central book.");
  pressing=1;return c.stamp();
 }});
}

function exchangeHall(c){
 const {TH:T,box:B,cyl:C,panel:P,tex,flat,paper,brass,wood,trim,accent,sign,solid,spot,visitData:d}=c;
 const names=[L("돛단배","Sailboat"),L("종탑","Bell tower"),L("별","Star")];
 // Three invented keepsakes on a motorized turntable.
 for(const [r,y,h,m] of [[2.05,.14,.28,trim],[1.72,.54,.56,accent],[1.93,.84,.09,brass],[1.86,.95,.13,wood]])
  C(r,r,h,m,0,y,-2.7,{seg:40});
 solid(-2.06,2.06,-4.76,-.64);
 C(.09,.14,2.64,brass,0,2.24,-2.7);
 C(1.78,1.99,.2,trim,0,3.64,-2.7,{seg:36});
 C(1.98,1.98,.046,brass,0,3.51,-2.7,{seg:36});
 const rotor=c.group(0,1.02,-2.7);rotor.userData.live=true;
 const step=pi*2/3;rotor.rotation.y=-d.object*step;
 let target=rotor.rotation.y;
 for(let j=0;j<3;j++){
  const a=j*step,obj=c.group(1.22*Math.sin(a),0,1.22*Math.cos(a),a,rotor);
  C(.56,.61,.19,trim,0,.1,0,{to:obj});C(.46,.46,.06,brass,0,.224,0,{to:obj});
  if(!j){
   C(.55,.32,.26,wood,0,.39,0,{to:obj,seg:6}).scale.z*=.55;
   B(.042,1.09,.042,brass,0,1,0,{to:obj});
   const sail=new T.Shape();sail.moveTo(.04,.64);sail.lineTo(.5,.64);sail.lineTo(.04,1.5);sail.closePath();
   c.add(new T.Mesh(new T.ShapeGeometry(sail),c.mat(0xfff8dc,.8,{side:T.DoubleSide})),0,0,0,{to:obj});
  }else if(j===1){
   B(.52,.95,.52,paper,0,.74,0,{to:obj});C(0,.56,.47,accent,0,1.45,0,{to:obj,seg:4,ry:pi/4});
   C(.16,.16,.045,brass,0,.94,.26,{to:obj,rx:pi/2});
  }else{
   C(.038,.038,.52,brass,0,.47,0,{to:obj});
   const star=new T.Shape();
   for(let k=0;k<10;k++){const a=k*pi/5,r=k%2?.264:.56;star[k?"lineTo":"moveTo"](-r*Math.sin(a),r*Math.cos(a));}
   star.closePath();
   c.add(new T.Mesh(new T.ExtrudeGeometry(star,{depth:.08,bevelThickness:.04,bevelSize:.03,bevelSegments:1}),brass),0,1,-.04,{to:obj});
  }
 }
 c.anim((_,dt)=>{if(Math.abs(target-rotor.rotation.y)>.0001)rotor.rotation.y+=(target-rotor.rotation.y)*(1-Math.exp(-7*dt));});
 sign(L("국제교류 기념품","Exchange keepsakes"),0,.51,-.933,2.5);
 spot({id:"a",n:L("기념품 돌리기","Turn the display"),x:0,z:2.47,r:1.3,pick:[0,1.86,-2.7,3.85,3.7,3.85],fn(){
  d.object=(d.object+1)%3;target-=step;
  return tr(names[d.object])+"   /   "+tr(d.object===2?L("왼쪽에서 엽서를 찍어 보세요.","Print a postcard on the left."):L("별을 찾아보세요.","Look for the star."));
 }});
 c.table(-5,-1.5,2.77,1.26,.93);
 B(2.56,1.74,.16,trim,-5,1.77,-1.5);
 const art=tex(640,416,()=>{}),g=art.image.getContext("2d");
 P(2.42,1.58,flat(0xffffff,art),-5,1.77,-1.41);
 function print(){
  g.fillStyle="#fcf0cc";g.fillRect(0,0,640,416);
  for(let j=0;j<31;j++){g.fillStyle=j%2?"#ad4432":"#12527a";g.fillRect(5+j*21,6,13,10);g.fillRect(5+j*21,400,13,10);}
  g.fillStyle="#184455";g.font="bold 44px serif";g.fillText("SNU   /   21",45,84);
  for(let j=0;j<3;j++){
   g.fillStyle=["#8aada7","#438180","#1b4d50"][j];g.beginPath();g.moveTo(16,382);
   for(let x=16;x<625;x+=5)g.lineTo(x,205+50*j+32*Math.sin(x/65+j)+8*Math.cos(x/16));g.lineTo(624,382);g.fill();
  }
  g.font="bold 142px sans-serif";g.fillStyle=d.seals&2?"#dc762a":"#baab92";g.fillText(d.seals&2?"★":"☆",437,180);
  art.needsUpdate=true;
 }
 print();
 spot({id:"b",n:L("엽서 찍기","Print postcard"),x:-5,z:2.45,r:1.14,pick:[-5,1.64,-1.5,2.77,2.6,1.27],fn(){
  if(d.object!==2)return L("가운데 회전대에서 별을 찾아보세요.","Find the star on the central carousel.");
  const msg=c.stamp();print();return msg;
 }});
}

function instruments(c){
 const {box:B,cyl:C,group:G,wood,paper,brass,trim,accent,charcoal,table,ring,spot,sign,visitData:d}=c;
 table(0,-2.7,5.2,1.92,.83);
 for(const [r,h,y,m] of [[.64,.12,.9,trim],[.52,.1,1.01,brass],[.092,1.94,1.92,brass],[.18,.14,2.79,trim]])
  C(r,r,h,m,0,y,-2.78);
 ring(.57,.042,brass,0,2.94,-2.86);
 B(.045,.21,.04,accent,0,3.44,-2.79);
 // Fixed ticks behind the moving pointer help distinguish small imbalances.
 for(let k=-4;k<=4;k++){
  const a=k*.063;
  B(.023,k===0?.185:.086,.04,k===0?accent:trim,-.534*Math.sin(a),2.81+.534*Math.cos(a),-2.79,{rz:a});
 }
 const beam=G(0,2.81,-2.7);beam.userData.live=true;
 B(3.12,.11,.11,brass,0,0,0,{to:beam});
 B(.039,.61,.042,charcoal,0,.31,.08,{to:beam});
 C(.118,.118,.18,trim,0,0,0,{to:beam,rx:pi/2});
 const pans=[];
 for(const s of sides){
  const pan=G(s*1.4,0,0,0,beam);pans.push(pan);
  for(const k of sides)B(.021,1.31,.021,brass,k*.245,-.603,0,{rz:k*.385,to:pan});
  C(.596,.43,.12,brass,0,-1.26,0,{to:pan,seg:24});
 }
 C(.28,.32,.52,trim,0,-.94,0,{to:pans[0]});C(.15,.14,.14,brass,0,-.62,0,{to:pans[0]});
 const one=C(.09,.105,.21,paper,-.36,-1.095,0,{to:pans[1]});
 const two=[-.115,.125,.365].map(x=>C(.108,.116,.33,accent,x,-1.035,0,{to:pans[1]}));
 const mass=()=>d.ones+2*d.twos;
 let angle=0;
 function weigh(){
  one.visible=!!d.ones;two.forEach((o,j)=>o.visible=j<d.twos);
  angle=(5-mass())*.052;
 }
 function pose(a){beam.rotation.z=a;for(const pan of pans)pan.rotation.z=-a;}
 weigh();pose(angle);
 c.anim((_,dt)=>{if(beam.rotation.z!==angle){
  const diff=angle-beam.rotation.z;pose(Math.abs(diff)<.0001?angle:angle-diff*Math.exp(-7*dt));
 }});
 for(const [j,s] of sides.entries()){
  const x=s*1.34;
  sign(j?"2 g":"1 g",x,.51,-1.696,1.27);
  spot({id:j?"b":"a",n:j?L("2g 추 바꾸기","Cycle 2 g weights"):L("1g 추 바꾸기","Toggle 1 g weight"),
   x:s*1.22,z:3.65,r:.85,pick:[x,.52,-1.73,1.78,.86,.26],fn(){
    if(j)d.twos=(d.twos+1)%4;else d.ones=1-d.ones;
    weigh();
    if(mass()===5)return tr(L("수평이에요!","Balanced!"))+"  "+c.stamp();
    return mass()+" g   /   "+tr(mass()<5?L("오른쪽이 가벼워요.","Right pan is lighter."):L("오른쪽이 무거워요.","Right pan is heavier."));
   }});
 }
 table(-5,-1.5,2.68,1.31,.95);
 // Microscope and stone mortar on the instrument bench.
 C(.44,.55,.18,charcoal,-5.54,1.04,-1.5);
 B(.16,1.15,.16,brass,-5.82,1.66,-1.54);
 B(.72,.07,.54,trim,-5.48,1.51,-1.51);B(.45,.11,.14,brass,-5.61,2.12,-1.51);
 C(.135,.11,.78,charcoal,-5.39,2.16,-1.51);
 C(.154,.154,.13,brass,-5.39,2.51,-1.51);
 C(.15,.15,.18,brass,-5.82,1.84,-1.4,{rx:pi/2});
 C(.49,.26,.43,paper,-4.46,1.18,-1.5);
 C(.394,.39,.015,trim,-4.46,1.4,-1.5);
 C(.073,.118,.77,wood,-4.36,1.65,-1.5,{rz:-.48});
 sign(L("현미경과 약절구","Microscope and mortar"),-5,.58,-.822,2.14);
}
})();
