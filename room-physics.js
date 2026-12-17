/* Science Education, building 13. SNU's Jan 2017 room list identifies
   106 and 107 as physics labs (eng.snu.ac.kr, notice 441, file 178).
   Fictional open day: invented connecting door, apparatus, view and sizes.
   All geometry and textures are local. No campus or save dependencies. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-physics"])return;
const {L}=PlayKit,pi=Math.PI;
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const wave=L("진자 파동","Pendulums"),look=L("옆에서 보기","Side view"),
      light=L("빛의 색","Light"),gap=L("틈 간격","Slit spacing"),
      read=L("측정","Measure"),exit=L("출구","Exit");
const guide=(id,n,yaw=0,pitch=0)=>({id,walk:id,n,yaw,pitch});
const screen={x:5,y:2.42,z:-5.48,within:3.45};
const consoleGuide=(id,n,yaw)=>({...guide(id,n,yaw,-.123),focus:screen});
Rooms.register("gw-physics",{
 dong:"13",floor:1,first:true,batch:true,icon:"🔭",
 n:L("과학교육관 물리 실험실","Physics labs, Science Education"),
 sub:L("106호에서 진자를 움직이고 107호에서 빛의 무늬를 맞춰 보세요","Swing the pendulums in 106 and match the fringes in 107"),
 h:4.25,bounds:{x0:-10,x1:10,z0:-6,z1:6},spawn:{x:-5,z:4.12,cam:0,pitch:-.045},
 cams:[guide("wave",wave,0,-.065),guide("look",look,-1.25,-.08),
   consoleGuide("light",light,-.244),consoleGuide("gap",gap,.244),consoleGuide("read",read,0),guide("exit",exit,pi)],
 build(c){
  const {TH:T,box:B,panel:P,cyl:C,mat:M,scene,tex,solid,spot,low}=c;
  const night=PlayKit.hour()<6||PlayKit.hour()>=19,rain=PlayKit.rain();
  const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
  const navy=M(0x193143),ink=M(0x0c1527),wood=M(0xba7747),rim=M(0xf3c77d),
        steel=M(0x7998a1,.38),cream=M(0xe2e0d2),felt=M(0x184b4e),
        gold=flat(0xffcb62),white=flat(0xfff5cc),aqua=flat(0x58dfdc),off={cast:false};
  let seed=13;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function sign(text,x,y,z,w,ry=0){
   const map=tex(512,96,(g,W,H)=>{
    g.fillStyle="#102639";g.fillRect(0,0,W,H);g.fillStyle="#ffc05a";g.fillRect(0,0,11,H);
    g.fillStyle="#fff5df";g.textAlign="center";g.textBaseline="middle";g.font="bold 52px sans-serif";
    g.fillText(tr(text),W/2,H/2,474);
   });
   P(w,w*96/512,flat(0xffffff,map),x,y,z,{ry});
  }
  const floor=tex(low?960:1600,low?576:960,(g,w,h)=>{
   g.scale(w/20,h/12);g.translate(10,6);
   g.fillStyle="#454d51";g.fillRect(-10,-6,20,12);
   for(let x=-10;x<10;x++)for(let z=-6;z<6;z++){
    g.fillStyle=x<0?"hsl(35,19%,"+(70+rand()*4)+"%)":"hsl(215,24%,"+(23+rand()*4)+"%)";
    g.fillRect(x,z,.99,.99);
   }
   for(let i=0;i<16500;i++){g.fillStyle=i%2?"#ffffff28":"#00000025";g.fillRect(rand()*20-10,rand()*12-6,.026,.018);}
   g.fillStyle="#f7bc51";g.fillRect(-3.4,2.68,6.8,.044);
   for(let x=-3;x<=3;x+=.6){
    g.beginPath();g.moveTo(x,2.29);g.lineTo(x+.21,2.41);g.lineTo(x,2.53);g.fill();
   }
   for(const [x,z,a,b] of [[-5,-2.3,3.4,1.7],[5,-1.1,3.3,1.6],[-8.9,3.5,1,2],[-5,-5.4,5,1],[9.2,-2,1,3]]){
    g.save();g.translate(x,z);g.scale(a,b);
    const shade=g.createRadialGradient(0,0,0,0,0,1);shade.addColorStop(0,"#080c15be");shade.addColorStop(1,"#080c1500");
    g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
   }
   if(!night&&!rain){
    g.transform(1,0,-.46,1,0,0);g.fillStyle="#fff2b452";
    for(let i=0;i<5;i++)for(let j=0;j<2;j++)g.fillRect(-9.92+1.31*i,-4.55+j*1.94,1.23,1.83);
   }
  });
  c.shell({floor:M(0xffffff,.91,{map:floor}),wall:0xe1decd,ceil:0xdee0df,lights:[],
    sky:night?0x99bdea:0xfff9f1,amb:night?.85:rain?1.16:1.48});
  const sun=new T.DirectionalLight(night?0xffd9af:rain?0xd3edff:0xffe6bd,night?1.14:1.75);
  sun.position.set(4,6,-2);scene.add(sun);
  const key=new T.DirectionalLight(0xfff3e0,1);key.position.set(-3,5,4);scene.add(key);
  // Windows and distant foothills above the low cabinets.
  const view=tex(1024,320,(g,w,h)=>{
   const sky=g.createLinearGradient(0,0,0,h);
   sky.addColorStop(0,night?"#10183c":rain?"#899ca9":"#70bcec");sky.addColorStop(1,night?"#604e5e":"#fff1cb");
   g.fillStyle=sky;g.fillRect(0,0,w,h);
   for(let i=0;i<3;i++){
    g.fillStyle=night?["#384465","#24344c","#101e2b"][i]:["#8196a4","#577b77","#375856"][i];
    g.beginPath();g.moveTo(0,h);
    for(let x=0;x<=w;x+=4)g.lineTo(x,96+50*i+39*Math.sin(x/128+2*i)+10*Math.cos(x/24)+rand()*6);
    g.lineTo(w,h);g.fill();
   }
   g.fillStyle=night?"#4c4550":"#d2ab85";g.fillRect(530,184,372,140);
   for(let i=0;i<15;i++)for(let j=0;j<5;j++){
    g.fillStyle=night&&rand()>.38?"#f9d18a":"#334c5d";g.fillRect(538+i*24,199+24*j,18,16);
   }
   for(let i=0;i<190;i++){
    g.fillStyle=night?"#162831":rand()>.5?"#65814b":"#4b713a";g.beginPath();
    g.arc(rand()*w,280+rand()*60,rand()*54,0,2*pi);g.fill();
   }
   if(rain)for(let i=0;i<900;i++){g.fillStyle="#fff9";g.fillRect(rand()*w,rand()*h,1,rand()*14);}
  });
  P(9.6,2.93,flat(0xffffff,view),-5,2.53,-5.965);
  for(let i=0;i<=6;i++)B(.068,3,.13,navy,-9.8+1.6*i,2.54,-5.87);
  for(const y of [1.06,3.41,4])B(9.68,.08,.14,navy,-5,y,-5.86);
  B(9.6,1,.74,wood,-5,.5,-5.52);B(9.72,.08,.83,navy,-5,1.035,-5.52);
  solid(-9.86,-.14,-6,-5.1);
  for(let i=0;i<12;i++){
   const x=-9.4+i*.8;
   B(.77,.87,.035,cream,x,.51,-5.14);B(.21,.035,.06,steel,x,.81,-5.09);
   for(let j=0;j<4;j++)B(.108,.24+rand()*.18,.23,[felt,rim,wood,navy][(i+j)%4],x+j*.115-.18,1.23,-5.5);
  }
  // Dark optical bay. A wide opening connects the two rooms at floor level.
  B(9.98,4.21,.05,ink,5,2.11,-5.96);B(9.98,4.21,.05,ink,5,2.11,5.96);
  B(.06,4.21,12,navy,9.95,2.11,0);B(10,.06,12,ink,5,4.2,0);
  for(const [a,b] of [[-6,.94],[3.96,6]]){
   B(.18,4.25,b-a,cream,0,2.125,(a+b)/2);B(.025,4.22,b-a,navy,.098,2.11,(a+b)/2);
   c.partition(-.125,.125,a,b);
  }
  for(const z of [.94,3.96])B(.32,3.13,.13,wood,0,1.56,z);
  B(.3,1.18,3.1,navy,0,3.66,2.45);
  sign("107  /  "+tr(light),-.16,3.38,2.45,2.29,-pi/2);
  sign("106  /  "+tr(wave),.16,3.38,2.45,2.29,pi/2);
  for(const x of [-8,-5,-2,2,8])for(const z of [-3.8,0,3.8]){
   B(1.78,.115,.32,navy,x,4.09,z);
   B(1.73,.048,.27,x<0?white:aqua,x,4.02,z,off);
  }
  for(let j=0;j<2;j++){
   const x=-5.55+j*1.1;
   B(1.09,2.78,.13,wood,x,1.39,5.91);B(.79,1.35,.15,felt,x,1.86,5.89);B(.055,.38,.09,steel,j?-4.88:-5.12,1.24,5.78);
  }
  sign(exit,-5,3.08,5.82,2,pi);
  spot({id:"exit",n:exit,x:-5,z:5.04,r:.48,pick:[-5,1.4,5.91,2.2,2.8,.18],fn(){Rooms.close();return false;}});
  // Instrument cart, storage drawers and spare lenses.
  for(const [x,z] of [[-9.27,3.53],[9.3,-2.9],[9.3,.5]]){
   B(1.2,1.07,2.61,navy,x,.54,z);B(1.24,.075,2.68,wood,x,1.1,z);
   solid(x-.62,x+.62,z-1.34,z+1.34);
   for(let i=0;i<5;i++){
    B(.05,.16,2.4,steel,x-Math.sign(x)*.596,.16+i*.193,z);
    B(.07,.04,.52,navy,x-Math.sign(x)*.64,.16+i*.193,z);
   }
   for(let i=-1;i<=1;i++){
    C(.21,.25,.085,steel,x,1.18,z+i*.77);C(.024,.024,.46,navy,x,1.45,z+i*.77);
    C(.21,.21,.055,ink,x,1.71,z+i*.77,{rz:pi/2});C(.177,.177,.06,felt,x,1.71,z+i*.77,{rz:pi/2});
   }
  }
  solid(-2.42,-1.88,3.81,4.35);
  c.host({key:"physics",role:"student",x:-2.15,z:4.08,dir:-2.28,top:"#176d78",
   name:L("실험 도우미에게 묻기","Ask the lab guide"),lines:[
    L("같이 출발한 진자들이 서로 다른 길이 때문에 조금씩 엇갈려요. 옆에서 보면 물결이 잘 보여요.","The pendulums have different lengths, so they drift out of step. Watch the wave from the side."),
    L("107호에서 밝은 줄을 금색 눈금에 맞춰 보세요. 틈 사이를 좁히면 무늬가 넓어져요.","Align the bright fringes with the gold marks in 107. Closer slits spread the fringes apart.")
   ]});
  pendulums(c,{navy,steel,wood,gold,sign});
  optics(c,{navy,ink,steel,aqua,gold,sign,flat});
 }
});

function pendulums(c,{navy,steel,wood,gold,sign}){
 const {TH:T,box:B,mat:M,solid,spot,scene}=c;
 for(const x of [-7.36,-2.64]){
  B(.135,3.48,.16,navy,x,1.74,-2.3);
  B(.36,.16,1.96,steel,x,.14,-2.3);
  for(const s of [-1,1])B(.083,1.65,.082,wood,x,.91,-2.3+s*.398,{rx:-s*.49});
 }
 B(4.92,.19,.24,navy,-5,3.48,-2.3);
 B(4.8,.026,.025,gold,-5,3.45,-2.172);
 B(5,.24,2.06,navy,-5,.14,-2.3);
 B(4.87,.04,1.96,wood,-5,.28,-2.3);
 solid(-7.54,-2.46,-3.36,-1.24);
 sign("106  /  "+tr(wave),-5,.265,-1.258,1.84);
 // Small-angle model: 20 through 31 cycles in 60 simulated seconds.
 // Each instanced rod and sphere uses the same rigid pivot transform.
 const count=12,cycle=60,pivot=3.36;
 const bobs=new T.InstancedMesh(new T.SphereGeometry(.131,c.low?16:26,14),M(0xffffff,.23,{metalness:.18}),count);
 const rods=new T.InstancedMesh(new T.CylinderGeometry(.012,.012,1,6),M(0x33424d),count);
 scene.add(bobs,rods);
 const tmp=new T.Object3D(),lengths=[];
 for(let i=0;i<count;i++){
  lengths.push(9.81*(cycle/(2*pi*(20+i)))**2);
  bobs.setColorAt(i,new T.Color().setHSL(.055+.51*i/11,.82,.46));
  B(.067,.13,.09,steel,-6.595+i*.29,3.37,-2.3);
 }
 for(const mesh of [bobs,rods]){
  // A fixed conservative bound also covers later swings outside
  // the first frame. Skip both draw calls when facing the other lab.
  mesh.boundingSphere=new T.Sphere(new T.Vector3(-5,2.2,-2.3),2.48);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 }
 let t=0,mode=0;
 function pose(){
  for(let i=0;i<count;i++){
   const a=.32*Math.cos(2*pi*(20+i)*t/cycle),len=lengths[i];
   const x=-6.595+i*.29,y=-len*Math.cos(a),z=-len*Math.sin(a);
   tmp.rotation.x=a;tmp.position.set(x,pivot+y/2,-2.3+z/2);tmp.scale.set(1,len,1);
   tmp.updateMatrix();rods.setMatrixAt(i,tmp.matrix);
   tmp.position.set(x,pivot+y,-2.3+z);tmp.scale.setScalar(1);
   tmp.updateMatrix();bobs.setMatrixAt(i,tmp.matrix);
  }
  rods.instanceMatrix.needsUpdate=bobs.instanceMatrix.needsUpdate=true;
 }
 pose();
 c.anim((_,dt)=>{if(mode===2)return;t=(t+dt*(mode===1?.25:1))%cycle;pose();});
 const speed=L("속도 바꾸기","Change speed");
 spot({id:"wave",n:speed,x:-5,z:3.36,r:1.32,pick:[-5,1.78,-2.3,4.9,3.56,2],fn(){
  mode=(mode+1)%3;
  if(!mode){t=0;pose();return L("다시 출발했어요. 모형 시간으로 60초 후 다시 모여요.","Restarted. The pendulums realign after 60 simulated seconds.");}
  return mode===1?L("느리게 재생 중  ¼×","Slow motion  ¼×"):L("정지했어요. 한 번 더 누르면 처음부터 시작해요.","Paused. Press again to restart.");
 }});
 spot({id:"look",n:look,x:-8.56,z:-1.1,r:.75,fn(){
  let end;
  const action={n:L("실험대로 돌아가기","Back to bench"),fn(){end();return false;}};
  end=c.follow(action,(_,cam)=>{
   cam.position.set(-9.44,3.88,-.17);cam.lookAt(-5.56,1.86,-2.35);
  });
  return false;
 }});
}

function optics(c,{navy,ink,steel,aqua,gold,sign,flat}){
 const {box:B,cyl:C,panel:P,spot,solid}=c;
 const wavelengths=[450,530,630],colors=["#5683ff","#58ff98","#ff5947"],spacings=[.2,.3,.4];
 // Fraunhofer approximation. Screen distance 2 m, slit width 0.04 mm.
 // The wall magnifies a 52 mm strip. Targets are first-order maxima.
 const goals=[[1,0],[2,1],[0,2]];
 let wavelength=0,spacing=1,stage=0;
 const delta=(i,j)=>.002*wavelengths[i]/spacings[j];
 const map=c.tex(1024,512,()=>{}),g=map.image.getContext("2d");
 const heading=L("금색 눈금에 첫 밝은 줄 맞추기","Align the first bright fringe with gold");
 function draw(){
  const d=delta(wavelength,spacing),target=goals[stage];
  g.fillStyle="#050e20";g.fillRect(0,0,1024,512);
  g.textAlign="center";g.fillStyle="#fdcd76";g.font="bold 38px sans-serif";
  g.fillText(target?tr(heading):tr(L("실험 완료","Experiment complete")),512,64,980);
  g.fillStyle=colors[wavelength];
  for(let i=0;i<1024;i++){
   const x=(i-512)*52/1024,b=pi*x*.04/(.002*wavelengths[wavelength]);
   const intensity=(Math.cos(pi*x/d)*(b?Math.sin(b)/b:1))**2;
   g.globalAlpha=Math.sqrt(intensity);g.fillRect(i,127,1,221);
  }
  g.globalAlpha=1;
  g.fillStyle="#ffcf69";
  if(target)for(const s of [-1,1]){
   const x=512+s*delta(...target)*1024/52;
   for(const y of [106,356])g.fillRect(x-3,y,6,16);
   g.beginPath();g.moveTo(x-11,93);g.lineTo(x+11,93);g.lineTo(x,105);g.fill();
  }
  g.fillStyle="#fff7dc";g.font="bold 42px monospace";
  g.fillText(wavelengths[wavelength]+" nm     "+spacings[spacing].toFixed(2)+" mm     "+stage+"/3",512,425);
  g.fillStyle="#89d7e6";g.font="32px monospace";
  g.fillText("Δx = λL/d = "+d.toFixed(2)+" mm"+(target?"     →  "+delta(...target).toFixed(2)+" mm":""),512,479);
  map.needsUpdate=true;
 }
 B(4.43,2.36,.18,navy,5,2.42,-5.58);P(4.24,2.12,flat(0xffffff,map),5,2.42,-5.48);
 sign("107  /  "+tr(L("이중 틈","Double slit")),5,3.86,-5.51,2.55);
 for(const x of [3.25,6.75]){
  B(.15,.12,9,navy,x,4.084,-.8);
  B(.042,.018,8.98,flat(0x367e90),x,4.014,-.8);
 }
 for(const x of [1.2,2.2,7.8,8.8]){
  B(.06,3.65,.11,aqua,x,2,-5.77);
  for(let i=0;i<11;i++)B(.47,.115,.25,navy,x,1+i*.22,-5.71);
 }
 solid(2.75,7.25,-6,-5.4);
 B(5.02,.17,1.83,steel,5,.84,-1.05);B(4.95,.055,1.8,ink,5,.954,-1.05);
 solid(2.47,7.53,-2,-.11);
 for(const x of [2.7,7.3])for(const z of [-1.72,-.36])B(.18,.83,.18,navy,x,.42,z);
 for(let j=0;j<24;j++)for(const z of [-1.69,-1.5,-.54,-.35])C(.021,.021,.008,steel,2.7+j*.2,.985,z,{seg:6});
 const beam=flat(0xffffff);
 B(.36,.06,1.63,steel,5,1.025,-1.05);
 C(.123,.123,.55,navy,5,1.2,-.59,{rx:pi/2});
 C(.036,.036,.62,beam,5,1.2,-1.16,{rx:pi/2});
 B(.43,.45,.055,steel,5,1.24,-1.48);
 const slits=[];
 for(const s of [-1,1]){
  const slit=B(.023,.32,.06,beam,5+s*.06,1.26,-1.48);
  slit.userData.live=true;slits.push(slit);
 }
 for(const [x,name,col] of [[3.36,light,beam],[5,read,gold],[6.64,gap,aqua]]){
  sign(name,x,.782,-.115,1.28);
  C(.25,.26,.12,navy,x,1.04,-.47);C(.197,.197,.08,col,x,1.13,-.47);
 }
 function update(){
  beam.color.set(colors[wavelength]);
  slits.forEach((m,i)=>m.position.x=5+(i?1:-1)*spacings[spacing]*.3);
  draw();
 }
 update();
 const progress=()=>wavelengths[wavelength]+" nm  /  "+spacings[spacing].toFixed(2)+" mm  /  Δx "+delta(wavelength,spacing).toFixed(2)+" mm";
 spot({id:"light",n:L("파장 바꾸기","Change wavelength"),x:3.36,z:1.1,r:.6,pick:[3.36,1.05,-.47,1.2,.6,1],fn(){
  wavelength=(wavelength+1)%3;update();return progress();
 }});
 spot({id:"gap",n:L("틈 간격 바꾸기","Change spacing"),x:6.64,z:1.1,r:.6,pick:[6.64,1.05,-.47,1.2,.6,1],fn(){
  spacing=(spacing+1)%3;update();return progress();
 }});
 spot({id:"read",n:L("무늬 확인하기","Check fringes"),x:5,z:1.48,r:.6,pick:[5,1.06,-.47,1.28,.62,1],fn(){
  if(stage===3){stage=0;update();return L("새 측정을 시작했어요.","Starting a new round.");}
  const diff=delta(wavelength,spacing)-delta(...goals[stage]);
  if(Math.abs(diff)>.001)return diff>0?L("줄이 너무 멀어요. 파장을 줄이거나 틈 간격을 넓혀 보세요.","Too wide. Shorten the wavelength or move the slits apart."):
    L("줄이 너무 가까워요. 파장을 늘리거나 틈 간격을 좁혀 보세요.","Too narrow. Increase the wavelength or bring the slits closer.");
  stage++;draw();
  return tr(stage===3?L("세 무늬를 모두 맞췄어요!","All three patterns matched!"):L("일치해요. 다음 눈금을 확인하세요.","Matched. Check the next marks."))+"  "+stage+"/3";
 }});
}
})();
