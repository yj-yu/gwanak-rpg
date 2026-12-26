/* IBK커뮤니케이션센터(64동) 방송영상스튜디오. 2015년 개관식 사진 https://www.snu.ac.kr/about/president/news?bbsidx=121499&md=v 을 눈으로 보고
   회색 직물 흡음판과 흰 이음 몰딩, 검은 무광 타일, 흰 철제 쌍문과 짙은 틀, 비상구등, 벽 단자함과 케이블, 놋쇠 현판, 천장에 붙은 두 줄 형광등을 맞췄다.
   사진에는 문 앞만 나온다. 촬영 구역의 천장 높이 3.4m, 조명 격자와 카메라, 뉴스 데스크, 녹색 배경, 창 너머 부조정실의 자리는 같은 크기 방송 스튜디오의 흔한 모습으로 어림했다.
   관악 모형과 날씨 바꾸기, 네 번 화면을 넘기는 연습은 지어낸 놀이다. 이 방의 카메라만 쓰고 녹화나 송출은 없다. 부품은 tools/blender/kit/in_food_stage.py */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-broadcast"])return;
const {L}=PlayKit,pi=Math.PI,H=3.4;
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const host=L("A 진행자","A Presenter"),model=L("B 관악 모형","B Campus"),
 weather=L("날씨 바꾸기","Change weather"),direct=L("방송 연습","Rehearsal"),
 report=L("연출 기록","Scorecard"),exit=L("출구","Exit"),back=L("걷기로 돌아가기","Back to floor");
const walk=(id,n,yaw=0,pitch=0)=>({id,walk:id,n,yaw,pitch});
const sides=[-1,1];
Rooms.register("gw-broadcast",{
 dong:"64",first:true,batch:true,h:H,far:60,icon:"🎥",
 kits:["in-food-stage","indoor","indoor-fix","indoor-small"],bake:{target:.80},
 n:L("64동 방송영상스튜디오","Broadcast Studio 64"),
 sub:L("카메라를 확인하고 뒤쪽 조정실에서 방송을 연습하세요.","Check the cameras and rehearse in the control room behind you."),
 bounds:{x0:-8,x1:8,z0:-9,z1:9},spawn:{x:0,z:1.18,cam:0,pitch:-.035},
 cams:[walk("a",host),walk("b",model),walk("weather",weather,.58,.075),
       walk("direct",direct,-.166,.08),walk("report",report,.166,.08),walk("exit",exit,pi,-.11)],
 build(c){
  const {TH:T,mat:M,panel:P,tex,spot,solid}=c,night=PlayKit.hour()<6||PlayKit.hour()>=19;
  const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
  const put=(id,x,y,z,o)=>c.part(id,x,y,z,{age:.05,...o}),B=(w,h,d,m,x,y,z,o)=>c.box(w,h,d,m,x,y,z,{cast:false,...o});
  const felt=c.surf("felt",{c:0x8b8d8f}),wall=c.surf("paint",{c:0x9a9c9e}),black=M(0x17181b,.6),lamp=(x,y,z,w,d,i,col=0xfff6ea,down=1)=>c.lamp(x,y,z,w,d,{c:col,i,down});
  // 두 줄 형광등: 갓이 없어 위로도 빛이 퍼진다
  const tube=(x,z,yaw=0)=>{const [w,d]=yaw?[.22,1.2]:[1.2,.22];put("light-tube",x,H,z,{yaw,c:0xeef0ee});lamp(x,H-.31,z,w,d,2.2,0xfffaf1);lamp(x,H-.62,z,w+.5,d+.6,1.6,0xfffaf1,0);};
  const bits=pile(c),glow=pile(c),kit={...c,flat,night,bits,glow,put,B,black,lamp,tube};
  // 바닥은 검은 무광 타일, 천장은 흡음판과 흰 이음
  // 굽기에서만 되비침 색을 따로 준다: 검은 바닥과 녹색 천의 빛이 그대로 천장에 묻으면 사진의 회색 천장이 어둡고 푸르스름해진다
  const bounce=(m,col)=>{if(m.userData.surf)m.userData.surf.c=col;return m;};
  const f=c.floor(P(16,18,bounce(c.surf("porcelain",{c:0x26272a,s:.75,r:.22}),0x5c5c5e),0,0,0,{rx:-pi/2}));f.name="floor";P(16,18,felt,0,H,0,{rx:pi/2});
  for(let i=-6;i<=6;i++)bits.box(.012,.006,18,0xf0f0ee,i*1.2,H-.002,0);for(let i=-14;i<=14;i++)bits.box(16,.006,.012,0xf0f0ee,0,H-.002,i*.6);
  // 벽: 1.2 x 0.66 흡음판을 아래부터 다섯 단. 검은 걸레받이와 흰 모서리 몰딩
  const tiles=(n,at,skip)=>{for(let i=0;i<n;i++)for(let r=0;r<5;r++)if(!skip?.(i,r)){const [x,z,yaw,w]=at(i);put("panel-felt",x,.1+r*.66,z,{yaw,size:[w,.66,1],c:0x8b8d8f});}};
  for(const s of sides){
   P(18,H,wall,8*s,H/2,0,{ry:-s*pi/2});P(16,H,wall,0,H/2,9*s,{ry:s>0?pi:0});tiles(15,i=>[7.99*s,-8.4+i*1.2,-s*pi/2,1.2]);bits.box(.02,.1,18,0x1a1b1d,7.985*s,.05,0);bits.box(16,.1,.02,0x1a1b1d,0,.05,8.985*s);
   for(const z of [-9,9])bits.box(.05,H,.05,0xf0f0ee,7.98*s,H/2,z*.998);
  }
  tiles(13,i=>[-7.385+i*1.2308,-8.99,0,1.2308]);tiles(13,i=>[-7.385+i*1.2308,8.99,pi,1.2308],(i,r)=>i>4&&i<8&&r<4);
  // 조명 격자: 천장에서 내린 검은 파이프와 LED 평판등, 프레넬
  const y=2.96;for(const z of [-7.9,-6.0,-4.3,-2.6,-.9,.8])put("pipe-x",0,y,z,{size:[15.4,1,1],c:0x1c1d1f});
  for(const x of [-5.6,-1.9,1.9,5.6]){put("pipe-x",x,y+.05,-3.55,{yaw:pi/2,size:[10.4,1,1],c:0x1c1d1f});for(const z of [-7.9,-4.3,-.9])bits.box(.016,H-y,.016,0x2a2c2f,x,(H+y)/2,z);}
  for(const a of sides)for(const b of sides){
   const x=a*2.65+b*1.25;put("light-soft",x,y,-4.3,{yaw:pi+b*a*.0,tilt:[-.62,0]});lamp(x,y-.52,-4.45,.55,.32,3.4);
   put("light-fresnel",x*.98,y,-7.9,{tilt:[.85,0]});lamp(x*.98,y-.5,-7.82,.2,.2,4.2,0xffe9cc);
   put("light-fresnel",a*2.65+b*1.9,y,-2.6,{yaw:pi,tilt:[-.42,0]});lamp(a*2.65+b*1.9,y-.5,-2.72,.2,.2,3.4,0xffefdb);
  }
  for(const x of [-5.6,0,5.6]){put("light-soft",x,y,-.9,{yaw:x?-Math.sign(x)*pi/2:pi,tilt:x?[0,Math.sign(x)*.5]:[-.7,0]});lamp(x*.97,y-.5,-1,.5,.3,2.2);}
  for(const s of sides)for(const z of [-6.9,-3.4,.9])tube(s*(z===.9?3.6:6.7),z,z===.9?0:pi/2);
  // ── A 자리: 뉴스 데스크와 배경 화면
  const title=tex(768,448,(g,w,h)=>{
   const grad=g.createLinearGradient(0,0,w,h);
   grad.addColorStop(0,"#102963");grad.addColorStop(1,"#0294ae");g.fillStyle=grad;g.fillRect(0,0,w,h);
   g.strokeStyle="#92fff658";g.lineWidth=4;
   for(let j=0;j<14;j++){g.beginPath();g.ellipse(550,250,190,j*13+1,-.45,0,2*pi);g.stroke();}
   g.fillStyle="#f05147";g.fillRect(55,64,146,54);
   g.fillStyle="white";g.font="bold 42px sans-serif";g.fillText("64",99,106);
   g.textAlign="center";g.font="bold 58px sans-serif";g.fillText(tr(L("관악 소식","Campus News")),384,212,342);
  });
  const navy=c.surf("paint",{c:0x1c2a4a});
  for(const x of [-2.65,2.65]){B(5.1,2.92,.16,navy,x,1.46,-8.86);for(const s of sides){bits.box(.05,2.86,.05,0xb9bcbe,x+s*2.50,1.46,-8.76);glow.box(.022,2.7,.02,0x8fdcff,x+s*2.44,1.46,-8.765);}bits.box(5.0,.04,.06,0xb9bcbe,x,2.90,-8.76);}
  P(4.44,2.59,flat(0xffffff,title),-2.65,1.53,-8.765);
  put("desk-news",-2.65,0,-6.55,{c:0x24344f});put("papers",-2.92,.772,-6.72,{yaw:pi+.1});put("mug",-2.10,.772,-6.70,{yaw:1,c:0xf0eee8});put("laptop",-3.38,.772,-6.62,{yaw:pi+.25,c:0x3a3d41});
  bits.box(.05,.012,.09,0x1b1c1e,-2.40,.780,-6.62);bits.box(.006,.24,.006,0x2a2c2f,-2.40,.89,-6.66,0,-.42);bits.box(.022,.022,.05,0x17181a,-2.40,1.005,-6.73);
  bits.box(4.6,.012,3.0,0x3a3d42,-2.65,.006,-7.05);solid(-4.02,-1.28,-7.85,-5.95);solid(-5.2,-.1,-9,-8.7);solid(.1,5.2,-9,-8.7);
  c.host({key:"news",role:"admin",x:-2.65,z:-7.38,dir:0,tx:-2.65,tz:-3.85,
   name:L("진행자에게 묻기","Ask the presenter"),top:"#e5ba7b",
   lines:[L("제 쪽은 A, 오른쪽 날씨 모형은 B예요. 뒤쪽 조정실에서 화면을 바꿔 보세요.","I'm on A and the weather set is on B. Switch shots in the control room behind you."),
    L("매 지시의 마지막 0.5초 동안 화면을 유지하세요. 같은 지시가 나오면 그대로 두세요.","Hold the requested shot for the last half second of each cue. If it repeats, stay on that camera.")]});
  const change=miniature(kit);
  spot({id:"weather",n:weather,x:4.56,z:-3.5,r:.87,pick:[2.65,1.45,-6.9,4.2,2.8,3.4],fn:change});
  // ── 카메라 두 대: 켜진 쪽의 붉은 등만 바뀐다
  const lights=[],tags=tex(256,64,g=>{["A","B"].forEach((t,i)=>{g.fillStyle="#101a28";g.fillRect(i*128,0,128,64);g.fillStyle=i?"#ffb665":"#8dfff0";g.font="bold 54px sans-serif";g.textAlign="center";g.fillText(t,64+i*128,51);});}),tag=flat(0xffffff,tags);
  sides.forEach((s,i)=>{
   const x=s*2.65,z=-1.44;put("cam-studio",x,0,z,{yaw:pi,seed:i*90});
   const g=new T.PlaneGeometry(.20,.10),u=g.attributes.uv;for(let k=0;k<4;k++)u.setX(k,(i+u.getX(k))/2);bits.box(.21,.11,.012,0x17181a,x,1.745,-1.246,0,-.2);c.add(new T.Mesh(g,tag),x,1.7465,-1.2385,{rx:-.2,cast:false});
   const light=c.add(new T.Mesh(new T.BoxGeometry(.07,.035,.05),flat(0xff4038)),x,1.515,-1.70,{cast:false});light.userData.live=true;light.visible=false;lights.push(light);
   solid(x-.5,x+.5,-2.24,-.86);
   spot({id:i?"b":"a",n:s<0?host:model,x,z:.48,r:.81,pick:[x,1.1,z,1.1,2,1.48],
    fn(){view(s>0?1:0);return false;}});
  });
  // ── 옆벽: 녹색 배경천, 단자함과 케이블, 스피커, 진행자가 보는 모니터
  const green=bounce(c.surf("fabric",{c:0x2c9c48}),0x74887a);P(4.4,2.7,green,-7.90,1.40,-2.6,{ry:pi/2});P(1.5,4.4,green,-7.14,.007,-2.6,{rx:-pi/2});put("pipe-x",-7.88,2.77,-2.6,{yaw:pi/2,size:[4.6,1.5,1.5],c:0xb9bcbd});bits.box(.03,.02,4.4,0xe8e8e4,-6.38,.012,-2.6);
  put("wall-box",7.985,.32,-.4,{yaw:-pi/2});put("wall-box",-7.985,.32,.9,{yaw:pi/2});put("wall-box",7.985,.32,6.0,{yaw:-pi/2});for(const s of sides)put("speaker-wall",7.98*s,2.55,-3.4,{yaw:-s*pi/2,c:0x232527});put("cctv-ceil",-6.6,H,1.1,{});put("clock",7.98,2.35,.4,{yaw:-pi/2,c:0x232527});
  {const x=0,z=-3.2;bits.box(.5,.03,.4,0x1c1d1f,x,.05,z);bits.box(.05,.40,.05,0x2a2c2f,x,.24,z);bits.box(1.02,.62,.05,0x17181a,x,.62,z-.02,pi,.32);const m=P(.96,.56,flat(0xb9c4cc,title),x,.622,z-.054,{ry:pi});m.rotation.order="YXZ";m.rotation.x=-.32;solid(x-.5,x+.5,z-.25,z+.25);}
  for(const q of [[[-2.4,.01,-.5],[-1.9,.01,.6],[-3.2,.01,1.5],[-5.6,.01,1.4],[-7.85,.02,.95]],[[2.4,.01,-.5],[3.0,.01,.7],[4.8,.01,.4],[7.85,.02,-.3]]])c.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(q.map(p=>new T.Vector3(...p))),32,.007,5),black),0,0,0,{cast:false});
  const update=booth(kit,view);
  c.add(bits.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.6})),0,0,0,{cast:false});c.add(glow.mesh(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})),0,0,0,{cast:false});
  function view(shot){
   const live=shot==null;
   const reset=()=>{for(const light of lights)light.visible=false;};
   function aim(cam,index){
    lights[0].visible=!index;lights[1].visible=!!index;
    // Crop the set for the active lens without modifying the walking FOV.
    const x=index?2.65:-2.65;
    const narrow=cam.aspect<.8;
    cam.position.set(x,index?2.12:1.52,index?(narrow?-2.6:-3.7):(narrow?-4.5:-5.2));
    cam.lookAt(x,index?1.42:1.36,index?-6.9:-7.4);
   }
   if(live){rehearse(c,aim,reset,update);return;}
   const action={n:back,fn(){end();return false;}};
   const end=c.follow(action,(_,cam)=>aim(cam,shot),reset);
   Rooms.note(tr(shot?model:host),2400);
  }
 }
});

// 작은 상자와 원뿔을 한 덩어리로 이어 붙여 한 번에 그린다. 색은 꼭짓점에 담는다
function pile(c){
 const {TH:T}=c,P=[],N=[],C=[],I=[],q=new T.Color(),m=new T.Matrix4(),e=new T.Euler(),v=new T.Vector3(),cube=new T.BoxGeometry(),shapes=new Map();
 const push=(g,w,h,d,col,x,y,z,ry,rx,rz)=>{
  const p=g.attributes.position,n=g.attributes.normal,o=P.length/3;q.set(col);m.makeRotationFromEuler(e.set(rx||0,ry||0,rz||0,"YXZ")).setPosition(x,y,z);
  for(let i=0;i<p.count;i++){v.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d).applyMatrix4(m);P.push(v.x,v.y,v.z);v.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).normalize().transformDirection(m);N.push(v.x,v.y,v.z);C.push(q.r,q.g,q.b);}
  for(let i=0;i<g.index.count;i++)I.push(o+g.index.getX(i));
 };
 return {box:(w,h,d,col,x,y,z,ry,rx,rz)=>push(cube,w,h,d,col,x,y,z,ry,rx,rz),
  cone(r0,r1,h,col,x,y,z,seg=10,rz){const k=(r0/r1).toFixed(2)+"/"+seg;let g=shapes.get(k);if(!g)shapes.set(k,g=new T.CylinderGeometry(r0/r1,1,1,seg));push(g,r1,h,r1,col,x,y,z,0,0,rz);},
  mesh(mat){const g=new T.BufferGeometry(),A=a=>new T.BufferAttribute(new Float32Array(a),3);g.setAttribute("position",A(P));g.setAttribute("normal",A(N));g.setAttribute("color",A(C));g.setIndex(I);cube.dispose();for(const s of shapes.values())s.dispose();return new T.Mesh(g,mat);}};
}

// 관악산과 정문, 자하연을 상 위에 줄여 놓은 지어낸 모형. 날씨를 바꾸면 하늘 그림과 건물 창빛, 비만 바뀐다
function miniature(c){
 const {TH:T,panel:P,tex,flat,night,visitData:d,bits,B}=c;
 const modes=[L("맑음","Clear"),L("소나기","Shower"),L("밤","Night")];
 d.mode=PlayKit.rain()?1:night?2:0;
 B(4.2,.80,3.2,c.surf("paint",{c:0x2b3038}),2.65,.45,-6.94);bits.box(4.1,.05,3.1,0x141517,2.65,.025,-6.94);
 B(4.34,.07,3.34,c.surf("oak",{c:0xc9a67c}),2.65,.885,-6.94);for(const s of sides)bits.box(.012,.76,3.0,0x1c2026,2.65+s*1.05,.46,-5.338+.0,pi/2);
 bits.box(4.2,.03,3.2,0x6f9a58,2.65,.93,-6.94);c.solid(.45,4.85,-8.7,-5.23);
 const sky=tex(640,384,()=>{});
 P(4.44,2.664,flat(0xffffff,sky),2.65,1.53,-8.765);
 for(const [x,h,r,z] of [[1.0,.72,.66,-8.12],[1.62,.98,.78,-8.16],[2.36,.90,.70,-8.10],[3.16,1.16,.88,-8.14],[3.98,.82,.76,-8.10],[4.42,.56,.50,-7.92]]){
  bits.cone(.03,r,h,0x3a6b54,x,.94+h/2,z,9);bits.cone(.02,r*.62,h*.62,0x54835a,x+.20,.94+h*.31,z+.42,8);bits.cone(.02,r*.5,h*.44,0x6d9a5e,x-.26,.94+h*.22,z+.50,8);
 }
 const win=pile(c);
 for(const [x,z,h,w] of [[1.30,-7.10,.46,.70],[2.06,-7.06,.60,.52],[2.78,-7.10,.36,.66],[3.66,-7.04,.44,.80],[4.32,-6.72,.30,.42]]){
  bits.box(w,h,.36,0xe6e2d8,x,.945+h/2,z);bits.box(w+.04,.03,.40,0x8d9296,x,.96+h,z);
  for(let j=1;j<h*9;j++)win.box(w-.08,.042,.366,0xffffff,x,.955+j*.106,z);
 }
 for(let i=0;i<26;i++){
  const x=i<11?.86+i*.36:i%2?.78+(i%3)*.12:4.40-(i%4)*.13,z=i<11?-6.66+(i%3)*.10:-6.42+(i-11)*.070;
  bits.cone(.011,.014,.12,0x7a5c40,x,1.0,z,5);bits.cone(.006,.075+.02*(i%3),.20+.03*(i%4),[0x3f7a4c,0x5b8f4e,0xb98a3c,0x4a8557][i%4],x,1.15,z,8);
 }
 // 자하연 못, 길, 정문의 기운 보와 따로 선 탑
 const pond=c.cyl(.62,.62,.02,flat(0x51b6d0),3.51,.952,-5.98,{seg:32,cast:false});pond.scale.z*=.55;for(let i=0;i<18;i++){const a=i*pi/9;bits.box(.10,.03,.05,0xb5b0a4,3.51+.645*Math.cos(a),.957,-5.98+.36*Math.sin(a),-a);}
 bits.box(.40,.012,1.30,0x6a6f74,2.16,.952,-6.02);for(let j=0;j<6;j++)bits.box(.020,.004,.09,0xf4f2ea,2.16,.960,-5.48-j*.20);
 for(const s of sides){for(const z of [-5.90,-5.80])bits.box(.82,.066,.045,0xc3ccd0,2.16+s*.30,1.255,z,0,0,-s*Math.atan2(.56,.60));bits.box(.10,.05,.17,0x6f757a,2.16+s*.60,.965,-5.85);bits.box(.044,.86,.05,0xc3ccd0,2.94+s*.04,1.38,-5.98);}
 for(const y of [1.54,1.65,1.80])bits.box(.18,.036,.07,0xc3ccd0,2.95,y,-5.98);
 const windows=flat(0x317498);c.add(win.mesh(windows),0,0,0,{cast:false});
 // One line buffer. Only its vertical offset changes in rain mode.
 const drops=[];
 for(let i=0;i<(c.low?128:270);i++){
  const x=.62+i*83%401/100,y=1.12+i*67%158/100,z=-8.3+i*59%289/100;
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

// 부조정실: 유리창 너머 촬영 구역을 보는 진행석 셋, 장비 랙, 흰 철제 쌍문
function booth(c,view){
 const {TH:T,panel:P,spot,tex,flat,bits,glow,put,B,black,tube,visitData:d}=c,z0=2.2;
 const felt=c.surf("felt",{c:0x8b8d8f}),frame=0x33363a,door=2.38;
 for(const s of sides){
  B(2.38,H,.2,felt,s*6.81,H/2,z0);c.partition(...(s<0?[-8,-5.62]:[5.62,8]),2.08,2.32);
  B(2.62,H-door,.2,felt,s*4.31,(H+door)/2,z0);for(const x of [3,5.62])bits.box(.07,door,.26,frame,x*s,door/2,z0);bits.box(2.69,.07,.26,frame,s*4.31,door,z0);bits.box(2.6,.012,.24,0x8d9195,s*4.31,.006,z0);
  for(const z of [z0-.103,z0+.103]){for(const y of [.76,1.42,2.08,2.74])bits.box(2.38,.012,.006,0xf0f0ee,s*6.81,y,z);for(const x of [6.21,7.41])bits.box(.012,H,.006,0xf0f0ee,s*x,H/2,z);bits.box(2.62,.012,.006,0xf0f0ee,s*4.31,2.74,z);}
  // 장비 랙: 층층이 끼운 기계와 작은 표시등
  for(let k=0;k<2;k++){
   const x=s*(5.8+k*1.28);bits.box(.64,2.05,.80,0x1a1b1e,x-.31,1.03,7.68);bits.box(.64,2.05,.80,0x1a1b1e,x+.31,1.03,7.68);
   for(const u of [-.31,.31])for(let j=0;j<17;j++){const tall=(j*5+k*3+(u>0?2:0))%4,y=.16+j*.112;bits.box(.54,.098,.02,[0x2c2e32,0x3b3e43,0x25272a,0x4a4d52][tall],x+u,y,7.275);if(tall!==2)for(let i=0;i<4;i++)glow.box(.012,.012,.006,(i+j)%5?0x4fe0a8:0xffa04a,x+u-.20+i*.034,y+.012,7.262);if(tall===1)bits.box(.20,.052,.008,0x14161a,x+u+.10,y,7.262);}
   for(const u of [-.62,0,.62])bits.box(.03,2.05,.03,0x0f1012,x+u,1.03,7.27);
  }
  c.solid(s*5.15,s*7.73,7.18,8.16);
  for(const z of [4.6,7.3])tube(s*2.6,z);put("diffuser",s*5.4,H,5.6,{});
 }
 c.partition(-3,3,2.08,2.32);
 B(6,.90,.2,felt,0,.45,z0);B(6,H-2.62,.2,felt,0,(H+2.62)/2,z0);
 P(5.94,1.72,new T.MeshBasicMaterial({color:0xa8c8d8,transparent:true,opacity:.08,depthWrite:false,side:T.DoubleSide}),0,1.76,z0);
 for(const y of [.92,2.60])bits.box(6,.06,.26,frame,0,y,z0);for(const x of [-2.97,-.99,.99,2.97])bits.box(.05,1.70,.22,frame,x,1.76,z0);
 // 촬영 구역에서 보이는 조정실 이름과 붉은 등, 문 옆 놋쇠 현판
 const label=tex(512,192,g=>{
  g.fillStyle="#862421";g.fillRect(0,0,512,96);g.fillStyle="white";g.textAlign="center";g.font="bold 58px sans-serif";g.fillText(tr(L("조정실","Control Room")),256,68,472);
  g.fillStyle="#b8934a";g.fillRect(0,96,512,96);g.fillStyle="#8c6a2c";g.fillRect(6,102,500,3);g.fillRect(6,183,500,3);g.fillStyle="#3a2a12";g.font="bold 40px serif";g.fillText(tr(L("방송영상스튜디오","Broadcast Studio")),256,158,480);
 }),print=flat(0xffffff,label);
 const strip=(w,h,k,x,y,z,ry)=>{const g=new T.PlaneGeometry(w,h),u=g.attributes.uv;for(let i=0;i<4;i++)u.setY(i,(1-k+u.getY(i))/2);return c.add(new T.Mesh(g,print),x,y,z,{ry,cast:false});};
 strip(1.9,.356,0,0,3.0,z0-.112,pi);strip(.62,.116,1,1.42,1.62,8.955,pi);bits.box(.66,.15,.02,0x8f6f34,1.42,1.62,8.968);
 // 진행석 셋과 의자, 위에 세운 큰 모니터
 for(const i of [-1,0,1]){put("desk-switch",i*2.04,0,4.36,{seed:i*60+90});put("chair-mesh",i*2.04+.05*i,0,5.28,{yaw:pi+i*.22,c:0x1e1f21});}
 c.solid(-3.06,3.06,3.67,5.62);
 const monitor=tex(768,336,()=>{}),show=flat(0xffffff,monitor);
 bits.box(2.40,1.12,.06,0x141517,0,2.02,3.62);P(2.32,1.015,show,0,2.02,3.655);for(const x of [-.9,.9])bits.box(.06,1.5,.06,0x2a2c2f,x,.75,3.58);
 for(const s of sides){put("tv",7.98*s,1.50,4.6,{yaw:-s*pi/2,size:[1.45,.83,1]});P(1.40,.6125,show,7.905*s,1.915,4.6,{ry:-s*pi/2});}
 put("door-steel2",0,0,8.985,{yaw:pi,c:0xdcdcd8});put("exit-sign",0,2.34,8.985,{yaw:pi});put("switch",1.14,1.2,8.985,{yaw:pi});put("extinguisher",-1.3,0,8.78,{yaw:pi});put("hydrant-box",-2.4,0,8.985,{yaw:pi});put("cctv-ceil",1.8,H,8.3,{});put("smoke",0,H,6.2,{});
 spot({id:"direct",n:direct,x:-.58,z:7.47,r:.53,pick:[-1.2,1.75,3.9,2.2,1.6,.9],fn(){view();return false;}});
 spot({id:"report",n:report,x:.58,z:7.47,r:.53,pick:[1.2,1.75,3.9,2.2,1.6,.9],
  fn(){return d.last?result(d):L("먼저 왼쪽에서 방송 연습을 시작하세요.","Start a rehearsal on the left first.");}});
 spot({id:"exit",n:exit,x:0,z:8.53,r:.4,pick:[0,1.2,8.92,2.0,2.4,.2],fn(){Rooms.close();return false;}});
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
