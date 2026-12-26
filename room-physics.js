/* 13동 과학교육관 1층 물리 실험실 (room-physics.js)
   근거: 1층 106, 107호가 물리 실험실이라는 것은 공대 공지의 2017년 1월 호실 목록(eng.snu.ac.kr, notice 441).
   방 안 사진은 구하지 못해 국내 대학 일반물리 실험실에서 흔한 모습으로 어림했다: 여섯 조의 검은 상판 실험대와 등받이 없는 의자, 에어트랙과 송풍기,
   오실로스코프, 직류 전원, 전선 걸이, 유리문 기구장, 개수대, 앞쪽 시연대 둘. 크기(12 x 10 x 2.9m)와 배치는 어림이고 진자와 빛 놀이는 지어낸 것이다. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-physics"])return;
const {L}=PlayKit,pi=Math.PI,HP=pi/2,sides=[-1,1],off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const wave=L("진자 파동","Pendulums"),look=L("옆에서 보기","Side view"),
      light=L("빛의 색","Light"),gap=L("틈 간격","Slit spacing"),
      read=L("측정","Measure"),exit=L("출구","Exit");
const X=6,Z=5,H=2.9,DZ=-3.35,DY=.85,WX=-2.5,OX=2.45;// 방의 반폭, 반길이, 천장, 앞 시연대의 자리와 높이, 진자와 광학대의 가운데
const guide=(id,n,yaw=0,pitch=0)=>({id,walk:id,n,yaw,pitch});
const screen={x:OX,y:1.44,z:-4.9,within:3.3},SX=.72,SZ=-1.85;
const consoleGuide=(id,n,k)=>({...guide(id,n,Math.atan2(k*SX,SZ-screen.z),.04),focus:screen});
Rooms.register("gw-physics",{
 dong:"13",floor:1,first:true,batch:true,icon:"🔭",far:70,bg:0xc9dbe6,
 kits:["in-eng-lab","indoor-desk","indoor-store","indoor-fix","indoor-door","indoor-small"],
 n:L("과학교육관 물리 실험실","Physics labs, Science Education"),
 sub:L("왼쪽 시연대에서 진자를 움직이고 오른쪽에서 빛의 무늬를 맞춰 보세요","Swing the pendulums on the left bench and match the fringes on the right"),
 h:H,bounds:{x0:-X,x1:X,z0:-Z,z1:Z},spawn:{x:0,z:3.95,cam:0,pitch:.08},
 cams:[guide("wave",wave,0,.07),guide("look",look,-HP,.06),
   consoleGuide("light",light,-1),consoleGuide("gap",gap,0),consoleGuide("read",read,1),guide("exit",exit,-HP,.02)],
 *build(c){
  const {TH:T,box:B,panel:P,mat:M,tex,solid,spot}=c;
  let seed=13;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const flat=(color,map=null,o)=>new T.MeshBasicMaterial({color,map,toneMapped:false,...o});
  const part=(id,x,y,z,o)=>c.part(id,x,y,z,{age:.08,...o});
  const ink=M(0x17191b,.32),steel=M(0xc4c8c7,.45,{metalness:.3}),white=M(0xf1f0ec,.6);
  const wall=c.surf("paint",{c:0xebeae4}),floor=c.surf("vinyl",{c:0xc2c4be}),ceil=c.surf("ceil-tile",{c:0xf0eee8});
  c.floor(P(2*X,2*Z,floor,0,0,0,{rx:-HP}));P(2*X,2*Z,ceil,0,H,0,{rx:HP});
  P(2*X,H,wall,0,H/2,-Z);P(2*X,H,wall,0,H/2,Z,{ry:pi});P(2*Z,H,wall,X,H/2,0,{ry:-HP});
  for(const [x,z,w,yaw] of [[0,-Z,2*X,0],[0,Z,2*X,pi],[X,0,2*Z,-HP]])part("skirt",x,0,z,{size:[w,1,1],c:0x55585a,yaw});
  // 창가: 네 짝 미닫이 셋, 두루마리 가림막, 창 밑 냉난방 상자
  const sill=.9,head=2.48,TK=.24,put=(a,b,lo,hi)=>B(TK,hi-lo,b-a,wall,-X-TK/2,(lo+hi)/2,(a+b)/2,off);let u=-Z-.1;
  for(const m of [-3.3,0,3.3]){
   const a=m-1.35,b=m+1.35;put(u,a,0,H);put(a,b,0,sill);put(a,b,head,H);u=b;
   for(const s of sides){const d=.26+rand()*.8;part("win-slide",-X-TK/2,sill,m+s*.675,{size:[1.35,head-sill,1],c:0xd3d6d7,yaw:HP});
    part("blind-roll",-X+.045,head-d,m+s*.675,{size:[1.3,d,1],c:0xe9e7df,yaw:HP});part("fcu",-X+.125,0,m+s*.65,{size:[1.24,1,1],c:0xdedcd3,yaw:HP});}
   B(.16,.03,2.74,white,-X-.05,sill+.012,m,off);c.window(-X-.02,(sill+head)/2,m,2.7,head-sill,{ry:HP,sky:1});solid(-X,-X+.27,a,b);
  }
  put(u,Z+.1,0,H);yield;
  // 그림이 커서 한 번에 그리면 화면이 멈칫한다. 조금씩 그리며 쉰다
  const far=tex(c.low?512:1024,256,()=>{}),view=flat(0xffffff,far);{const g=far.image.getContext("2d"),h=256;
   g.scale((c.low?512:1024)/1024,1);const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"#9cc4e4");q.addColorStop(.5,"#e6f0ee");q.addColorStop(1,"#dbe1b4");g.fillStyle=q;g.fillRect(0,0,1024,h);
   for(let k=0;k<3;k++){g.fillStyle=["#a9bcbc","#8fa695","#6f8a6c"][k];for(let i=0;i<1024;i+=2)g.fillRect(i,88+27*k+17*Math.sin(.017*i+k)+12*Math.cos(.037*i)+2*rand(),2,200);yield;}
   for(let k=0;k<6;k++){const x=k*187-30,y=136+rand()*44;g.fillStyle=k%2?"#c9b79f":"#cfcbbb";g.fillRect(x,y,120,150);g.fillStyle="#7f929b";for(let i=0;i<9;i++)for(let j=0;j<6;j++)g.fillRect(x+7+i*12.4,y+10+j*17,8,10);}
   for(let i=0;i<2400;i++){if(i%240===239)yield;const x=rand()*1024,y=208+54*rand()+12*Math.sin(x*.025);g.beginPath();g.arc(x,y,2+rand()*11,0,pi*2);g.fillStyle=["#617e50","#819451","#95a853","#67864a","#789748"][i%5];g.fill();}
  far.needsUpdate=true;}
  P(44,11,view,-X-9,3.3,0,{ry:HP});yield;
  // 천장: LED 판등 네 줄, 냉난방기 둘, 감지기
  for(const x of [-4.2,-1.4,1.4,4.2])for(const z of [-3.6,-1.2,1.2,3.6]){part("light-panel",x,H,z,{size:[1.195,0,.295],c:0xffffff});c.lamp(x,H-.012,z,1.16,.26,{c:0xfffaf0});}
  for(const s of sides){part("ac-cassette",s*2.8,H,s*1.2-1.2+.02);part("smoke",s*2.8,H,2.3);for(const z of [-2.5,2.5])part("sprinkler",s*4.9,H,z);}
  // 앞벽: 화이트보드, 스크린, 시계
  part("board",-2.45,.9,-Z,{size:[3.5,1.2,1],c:0xf4f5f3});part("clock",-.1,2.42,-Z);part("speaker-wall",.55,2.3,-Z,{c:0xe9e9e6});
  P(3.36,1.08,M(0xffffff,.8,{transparent:true,depthWrite:false,map:tex(1024,329,(g,w,h)=>{
   g.scale(w/1024,h/329);g.lineCap="round";const pen=(c,s,x,y,f="600 40px sans-serif")=>{g.fillStyle=c;g.font=f;g.fillText(s,x,y);},line=(c,w,p)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();};
   pen("#20303c",tr(L("오늘의 실험","Today's experiments")),20,40,"bold 27px sans-serif");line("#b8432c",2,[[20,52],[250,52]]);
   pen("#24405a","T = 2π √( ℓ / g )",28,98,"italic 30px serif");pen("#24405a","Δx = λ L / d",28,146,"italic 30px serif");
   line("#30444f",2,[[846,40],[846,84]]);line("#30444f",2,[[846,94],[846,104]]);line("#30444f",2,[[846,114],[846,160]]);line("#3d8a4c",1.5,[[800,99],[846,89],[976,62]]);line("#3d8a4c",1.5,[[800,99],[846,109],[976,62]]);line("#30444f",2,[[976,36],[976,164]]);
   for(let i=-3;i<=3;i++){g.fillStyle=`rgba(61,138,76,${1-Math.abs(i)*.24})`;g.fillRect(979,94+i*17,10,6);}pen("#30444f","d",826,105,"italic 19px serif");pen("#30444f","L",904,184,"italic 21px serif");line("#8a979d",1,[[850,164],[972,164]]);
   for(let i=0;i<16;i++){const x=rand()*1024,y=rand()*329,q=g.createRadialGradient(0,0,0,0,0,90);q.addColorStop(0,"rgba(70,90,110,.05)");q.addColorStop(1,"rgba(70,90,110,0)");g.save();g.translate(x,y);g.rotate(-.3);g.scale(1,.3);g.fillStyle=q;g.fillRect(-90,-90,180,180);g.restore();}
  })}),-2.45,1.5,-Z+.034);
  part("podium",0,0,-4.15,{c:0xd9d6cd});solid(-.62,.62,-4.55,-3.8);part("laptop",.42,1.0,-4.2,{yaw:pi+.2});
  yield;
  // 시연대 둘: 검은 상판, 철제 다리, 아래 선반
  const demo=(x,z,w,d,y=DY)=>{B(w,.03,d,ink,x,y-.015,z);B(w-.1,.07,d-.1,steel,x,y-.065,z,off);B(w-.12,.02,d-.14,steel,x,.24,z,off);for(const s of sides)for(const t of sides)B(.045,y-.1,.045,steel,x+s*(w/2-.05),(y-.1)/2,z+t*(d/2-.05),off);solid(x-w/2-.02,x+w/2+.02,z-d/2-.02,z+d/2+.02);};
  demo(WX,DZ,1.95,.75);demo(OX,DZ,1.95,.75);demo(-5.2,-4.45,.9,.7,.75);
  part("vdg-ball",-5.2,.75,-4.5,{yaw:.3});part("binders",WX+.45,.25,DZ,{yaw:.1});part("blower",WX-.4,.25,DZ+.05,{yaw:.4});part("power-dc",OX+.55,.25,DZ+.05);part("func-gen",OX+.2,.25,DZ+.05);
  // 이름판: 그림 한 장에 다섯 칸
  const names=["106   "+tr(wave),"106   "+tr(L("이중 틈","Double slit")),tr(light),tr(gap),tr(read)],plate=M(0xffffff,.55,{map:tex(512,72*5,(g,W)=>names.forEach((s,k)=>{g.fillStyle=k<2?"#1d3448":"#f3f2ec";g.fillRect(0,72*k,W,72);g.fillStyle=k<2?"#ffc05a":"#1d3448";g.fillRect(0,72*k,9,72);g.font="bold 42px sans-serif";g.fillStyle=k<2?"#fff7e2":"#1d3448";g.textAlign="center";g.fillText(s,W/2+4,72*k+51,W-40);}))});
  const sign=(k,x,y,z,w)=>{const g=new T.PlaneGeometry(w,w*72/512),q=g.attributes.uv;for(let j=0;j<4;j++)q.setY(j,1-(k+1-q.getY(j))/5);c.add(new T.Mesh(g,plate),x,y,z,off);};
  sign(0,WX,DY-.075,DZ+.331,.5);sign(1,OX,.62-.16,DZ+.312,.5);[[2,-SX],[3,0],[4,SX]].forEach(([k,x])=>sign(k,OX+x*.92,DY-.066,DZ+.331,.42));
  yield;
  // 학생 실험대 여섯 조: 1.8m 책상 둘씩, 의자 넷씩
  const rows=[-.8,.95,2.65],seat=(x,z)=>part("stool-lab",x+rand()*.08-.04,0,z+rand()*.12-.06,{yaw:rand()*pi,c:0x2b4467});
  const scope=(x,z)=>{part("oscope",x-.52,DY,z-.21,{yaw:.05-rand()*.1});part("func-gen",x-.16,DY,z-.2);part("multimeter",x+.18,DY,z+.2,{yaw:rand()*.5-.2});part("papers",x-.42,DY,z+.2,{yaw:rand()*.4-.2});};
  const supply=(x,z)=>{part("power-dc",x+.5,DY,z-.18,{yaw:-.08});part("multimeter",x+.12,DY,z+.2,{yaw:.2});part("multimeter",x-.36,DY,z+.22,{yaw:-.15});part("laptop",x-.4,DY,z-.21,{yaw:.12});};
  const spring=(x,z)=>{part("stand-rod",x-.5,DY,z-.21);part("stand-rod",x+.2,DY,z-.21,{yaw:.1});part("book-open",x-.15,DY,z+.21,{yaw:.06});part("mug",x+.6,DY,z+.22);};
  const track=(x,z)=>{const y=DY+.163;part("air-track",x,DY,z+.2,{yaw:pi});part("glider",x-.34,y,z+.2,{c:0xc8402f});part("glider",x+.36,y,z+.2,{c:0x2f63b5});
   part("stool-lab",x-1.0,0,z+.705,{c:0x2b4467});part("blower",x-1.0,.58,z+.705);part("laptop",x+1.35,DY,z-.16,{yaw:-.2});part("papers",x+1.4,DY,z+.22,{yaw:.25});};
  const plan=[[scope,supply],[track],[spring,scope],[spring,scope],[supply,spring],[track]];
  plan.forEach((f,i)=>{const x=(i<3?-1:1)*2.5,z=rows[i%3];
   for(const s of sides)part("lab-bench",x+s*.9,0,z);
   if(f.length>1)f.forEach((q,k)=>q(x+(k?.9:-.9),z));else f[0](x,z);
   for(const k of f.length>1?[-1.35,-.45,.45,1.35]:[-1.5,-.35,.45,1.35])seat(x+k,z+.62);
   solid(x-1.82,x+1.82,z-.39,z+.8);});
  part("backpack",.92,0,rows[1]+.5,{yaw:-.4,c:0x35506e});part("backpack",-4.05,0,rows[2]+.55,{yaw:.5,c:0x7a3032});
  yield;
  // 뒷벽: 유리문 기구장 넷, 전선 걸이, 개수대, 철제 캐비닛
  [["power-dc","func-gen"],["oscope","multimeter"],["func-gen","stand-rod"],["multimeter","power-dc"]].forEach((k,i)=>{const x=-5.0+i*.92;part("cabinet-glass",x,0,Z-.21,{size:[.9,1.8,1],c:0xe6e7e5,yaw:pi});
   for(let j=0;j<3;j++)for(const s of sides){const id=k[j%2];if(id==="stand-rod")continue;part(id,x+s*.21,.765+j*.345,Z-.2,{yaw:pi+rand()*.2-.1});}});
  part("cable-rack",-1.18,0,Z,{yaw:pi});part("cable-rack",-.42,0,Z,{yaw:pi});part("lab-sink",.75,0,Z-.375,{size:[1.2,1,1],c:0xe9ebea,yaw:pi});
  for(const x of [1.85,2.76])part("cabinet",x,0,Z-.2,{size:[.9,1.85,1],c:0xb9bdbe,yaw:pi});
  solid(-5.5,-1.75,Z-.43,Z);solid(-1.75,0,Z-.1,Z);solid(.12,1.38,Z-.77,Z);solid(1.38,3.24,Z-.43,Z);
  // 복도 쪽 벽: 문 둘, 안전 수칙 판, 소화기
  const poster=tex(512,341,(g,w,h)=>{const rules=[L("레이저를 눈에 비추지 않아요","Keep lasers away from eyes"),L("회로를 확인하고 전원을 켜요","Check the circuit, then power on"),L("무거운 추는 낮은 곳에 둬요","Store heavy weights low"),L("쓴 기구는 제자리에 돌려놔요","Return equipment to its place"),L("다치면 바로 알려요","Report any injury at once")];
   g.fillStyle="#f7f6ef";g.fillRect(0,0,w,h);g.fillStyle="#1f6b4a";g.fillRect(0,0,w,64);g.fillStyle="#fff";g.font="bold 34px sans-serif";g.fillText(tr(L("실험실 안전 수칙","Lab safety rules")),24,44);
   rules.forEach((s,i)=>{const y=108+i*49;g.fillStyle="#1f6b4a";g.beginPath();g.arc(36,y-9,15,0,2*pi);g.fill();g.fillStyle="#fff";g.font="bold 20px sans-serif";g.textAlign="center";g.fillText(i+1,36,y-2);g.textAlign="left";g.fillStyle="#26343c";g.font="26px sans-serif";g.fillText(tr(s),64,y,w-80);});});
  part("board-pin",X,.95,.55,{size:[1.9,1.2,1],c:0x8d9194,yaw:-HP});P(1.36,.906,M(0xffffff,.7,{map:poster}),X-.026,1.55,.55,{ry:-HP});
  for(const z of [3.95,-4.05]){part("door-wood",X,0,z,{yaw:-HP,c:0xc49a6c});part("exit-sign",X,2.34,z,{yaw:-HP});part("switch",X,1.2,z-.68,{yaw:-HP});part("outlet",X,.3,z-1.1,{yaw:-HP});}
  part("extinguisher",X-.17,0,2.95,{yaw:-HP});part("coat-rack",X-.32,0,-2.75,{c:0x26282a});solid(X-.52,X,-2.95,-2.55);
  spot({id:"exit",n:exit,x:X-.66,z:3.95,r:.48,pick:[X-.05,1.1,3.95,.2,2.2,1.1],fn(){Rooms.close();return false;}});
  c.host({key:"physics",role:"student",x:0,z:-2.75,dir:.15,top:"#176d78",
   name:L("실험 도우미에게 묻기","Ask the lab guide"),lines:[
    L("같이 출발한 진자들이 서로 다른 길이 때문에 조금씩 엇갈려요. 옆에서 보면 물결이 잘 보여요.","The pendulums have different lengths, so they drift out of step. Watch the wave from the side."),
    L("오른쪽 시연대에서 밝은 줄을 금색 눈금에 맞춰 보세요. 틈 사이를 좁히면 무늬가 넓어져요.","On the right bench, align the bright fringes with the gold marks. Closer slits spread the fringes apart.")
   ]});
  solid(-.22,.22,-2.97,-2.53);yield;
  pendulums(c);
  optics(c,{part,flat});
 }
});

function pendulums(c){
 const {TH:T,mat:M,spot,scene}=c,count=12,cycle=60,first=36,px=WX-.688,pivot=DY+.93;
 c.part("wave-frame",WX,DY,DZ,{age:.06});
 // 60초 동안 36번에서 47번까지 흔들리는 길이. 작은 각 근사이고 공과 실은 같은 회전축을 쓴다
 const bobs=new T.InstancedMesh(new T.SphereGeometry(.03,c.low?14:24,12),M(0xffffff,.22,{metalness:.12}),count);
 const rods=new T.InstancedMesh(new T.CylinderGeometry(.0016,.0016,1,5),M(0x3b4650,.5),count);
 bobs.userData.live=rods.userData.live=true;scene.add(bobs,rods);
 const tmp=new T.Object3D(),lengths=[];
 for(let i=0;i<count;i++){
  lengths.push(9.81*(cycle/(2*pi*(first+i)))**2);
  bobs.setColorAt(i,new T.Color().setHSL(.055+.51*i/11,.82,.46));
 }
 for(const mesh of [bobs,rods]){
  // 흔들려도 벗어나지 않는 넉넉한 둘레. 다른 쪽을 볼 때는 두 번의 그리기를 건너뛴다
  mesh.boundingSphere=new T.Sphere(new T.Vector3(WX,DY+.55,DZ),1.05);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 }
 let t=0,mode=0;
 function pose(){
  for(let i=0;i<count;i++){
   const a=.32*Math.cos(2*pi*(first+i)*t/cycle),len=lengths[i];
   const x=px+i*.125,y=-len*Math.cos(a),z=-len*Math.sin(a);
   tmp.rotation.x=a;tmp.position.set(x,pivot+y/2,DZ+z/2);tmp.scale.set(1,len,1);
   tmp.updateMatrix();rods.setMatrixAt(i,tmp.matrix);
   tmp.position.set(x,pivot+y,DZ+z);tmp.scale.setScalar(1);
   tmp.updateMatrix();bobs.setMatrixAt(i,tmp.matrix);
  }
  rods.instanceMatrix.needsUpdate=bobs.instanceMatrix.needsUpdate=true;
 }
 pose();
 c.anim((_,dt)=>{if(mode===2)return;t=(t+dt*(mode===1?.25:1))%cycle;pose();});
 const speed=L("속도 바꾸기","Change speed");
 spot({id:"wave",n:speed,x:WX,z:SZ,r:1.05,pick:[WX,DY+.5,DZ,1.7,1.05,.6],fn(){
  mode=(mode+1)%3;
  if(!mode){t=0;pose();return L("다시 출발했어요. 모형 시간으로 60초 후 다시 모여요.","Restarted. The pendulums realign after 60 simulated seconds.");}
  return mode===1?L("느리게 재생 중  ¼×","Slow motion  ¼×"):L("정지했어요. 한 번 더 누르면 처음부터 시작해요.","Paused. Press again to restart.");
 }});
 spot({id:"look",n:look,x:WX-1.75,z:DZ,r:.62,fn(){
  let end;
  const action={n:L("실험대로 돌아가기","Back to bench"),fn(){end();return false;}};
  end=c.follow(action,(_,cam)=>{
   cam.position.set(WX-1.15,DY+.52,DZ+.62);cam.lookAt(WX+.12,DY+.44,DZ-.02);
  });
  return false;
 }});
}

function optics(c,{part,flat}){
 const {TH:T,box:B,cyl:C,panel:P,mat:M,spot}=c;
 const wavelengths=[450,530,630],colors=["#5683ff","#58ff98","#ff5947"],spacings=[.2,.3,.4];
 // 프라운호퍼 근사. 스크린까지 2m, 틈 너비 0.04mm. 벽 화면은 52mm 폭을 카메라로 키운 것이고 금색 눈금은 첫 밝은 줄이 올 자리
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
 const sw=2.6,sh=1.3,sy=1.82;
 part("screen",OX,sy-sh/2-.05,-Z+.02,{size:[sw+.09,sh+.13,1]});P(sw,sh,flat(0xffffff,map),OX,sy,-Z+.095);
 part("projector",OX,H-.42,-2.1,{size:[1,.42,1],yaw:pi});
 // 광학대: 레이저, 이중 틈 틀, 렌즈, 흰 가림판이 한 줄. 빛줄기 색만 바뀐다
 const rz=DZ-.1,ry=DY+.225,beam=flat(0xffffff),glow=flat(0xffffff,null,{transparent:true,opacity:.35,depthWrite:false});
 part("optic-rail",OX,DY,rz,{size:[1.0001,1,1]});part("power-dc",OX-.8,DY,rz-.04,{yaw:.15});
 C(.0225,.0225,.02,beam,OX-.386,ry,rz,{rz:HP,cast:false});C(.0024,.0024,.235,beam,OX-.258,ry,rz,{rz:HP,cast:false,seg:6});C(.0018,.0018,.65,glow,OX+.19,ry,rz,{rz:HP,cast:false,seg:6});
 const fringe=new T.PlaneGeometry(.19,.05);fringe.attributes.uv.set([.12,.73,.88,.73,.12,.35,.88,.35]);c.add(new T.Mesh(fringe,flat(0xffffff,map)),OX+.5145,ry,rz,{ry:-HP,cast:false});
 // 갈아 끼우는 레이저 셋과 틈 필름 셋. 지금 쓰는 것 앞에 작은 등이 켜진다
 const tray=M(0x2a2e32,.5),card=M(0xeceae2,.6),dz=DZ+.2,lx=OX-SX*.92;
 B(.34,.018,.15,tray,lx,DY+.009,dz);colors.forEach((k,i)=>{const x=lx+(i-1)*.1;C(.015,.015,.12,tray,x,DY+.034,dz-.01,{rx:HP,cast:false});C(.0155,.0155,.012,flat(k),x,DY+.034,dz+.052,{rx:HP,cast:false});});
 B(.34,.03,.07,M(0xb98d5f,.6),OX,DY+.015,dz);spacings.forEach((s,i)=>{const x=OX+(i-1)*.1;B(.07,.085,.004,card,x,DY+.072,dz,off);for(const k of sides)B(.004,.045,.002,tray,x+k*(.004+s*.022),DY+.075,dz+.003,off);});
 part("papers",OX+SX*.92,DY,dz,{yaw:.12});B(.2,.004,.03,M(0xc9cdcf,.3,{metalness:.6}),OX+SX*.92,DY+.036,dz+.02,{ry:.2,cast:false});
 const dots=[lx,OX].map(x=>{const m=B(.022,.008,.022,flat(0xffc84a),x,DY+.022,dz+.1,off);m.userData.live=true;return m;});
 function update(){
  beam.color.set(colors[wavelength]);glow.color.set(colors[wavelength]);
  dots[0].position.x=lx+(wavelength-1)*.1;dots[1].position.x=OX+(spacing-1)*.1;
  draw();
 }
 update();
 const progress=()=>wavelengths[wavelength]+" nm  /  "+spacings[spacing].toFixed(2)+" mm  /  Δx "+delta(wavelength,spacing).toFixed(2)+" mm";
 spot({id:"light",n:L("파장 바꾸기","Change wavelength"),x:OX-SX,z:SZ,r:.34,pick:[lx,DY+.1,DZ+.1,.5,.4,.6],fn(){
  wavelength=(wavelength+1)%3;update();return progress();
 }});
 spot({id:"gap",n:L("틈 간격 바꾸기","Change spacing"),x:OX,z:SZ,r:.34,pick:[OX,DY+.1,DZ+.1,.55,.4,.6],fn(){
  spacing=(spacing+1)%3;update();return progress();
 }});
 spot({id:"read",n:L("무늬 확인하기","Check fringes"),x:OX+SX,z:SZ,r:.34,pick:[OX+SX*.92,DY+.1,DZ+.1,.5,.4,.6],fn(){
  if(stage===3){stage=0;update();return L("새 측정을 시작했어요.","Starting a new round.");}
  const diff=delta(wavelength,spacing)-delta(...goals[stage]);
  if(Math.abs(diff)>.001)return diff>0?L("줄이 너무 멀어요. 파장을 줄이거나 틈 간격을 넓혀 보세요.","Too wide. Shorten the wavelength or move the slits apart."):
    L("줄이 너무 가까워요. 파장을 늘리거나 틈 간격을 좁혀 보세요.","Too narrow. Increase the wavelength or bring the slits closer.");
  stage++;draw();
  return tr(stage===3?L("세 무늬를 모두 맞췄어요!","All three patterns matched!"):L("일치해요. 다음 눈금을 확인하세요.","Matched. Check the next marks."))+"  "+stage+"/3";
 }});
}
})();
