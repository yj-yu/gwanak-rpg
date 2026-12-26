/* 농생대 200동 2층 로비와 졸업 포토존 (room-bloom.js)
   근거: 졸업 포토존을 2층 로비 생명관 쪽에 둔다는 농생대 공지(cals.snu.ac.kr, bbsidx=11431)와 산림환경학전공의 학위수여식 안내, 건물 바깥은 로드뷰의 적갈색 벽돌과 회색 창틀.
   로비 안 사진은 구하지 못했다. 화강석 바닥, 벽돌 기둥, 한쪽 유리벽, 실내 화단과 포토존의 배치와 크기는 어림이고 사진 벽과 꽃바람은 지어낸 것이다.
   벽에 거는 사진은 이번 방문 동안만 남는다. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-bloom"])return;
const {L}=PlayKit,pi=Math.PI,HP=pi/2,tau=2*pi,sides=[-1,1],off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const shot=L("포토존","Photo spot"),album=L("사진 벽","Photo wall"),sky=L("하늘","Sky"),
  petals=L("꽃바람","Petal breeze"),exit=L("출구","Exit"),pond=L("연못","Pond");
const cam=(id,n,yaw,pitch)=>({id,n,walk:id,yaw,pitch});
const X=6.6,Z=7.2,H=3.7,AZ=-5.55,BZ=-6.35,PZ=-2.7;// 방의 반폭, 반길이, 천장, 꽃 문, 배경막, 사진 찍는 자리
const PX=-4.75,PC=.9;                              // 실내 화단의 가운데
Rooms.register("gw-bloom",{
  n:L("200동 2층 로비  |  꽃비 포토존","200  /  2F Lobby  |  Blossom Photo Spot"),icon:"🌸",dong:"200",floor:2,first:true,batch:true,
  kits:["indoor-floor","indoor-desk","indoor-door","indoor-fix"],far:80,bg:0xc9dbe6,
  sub:L("농생대 로비의 졸업 포토존에서 사진을 찍어 벽에 걸어 보세요","Take a graduation photo in the CALS lobby and hang it on the wall"),
  h:H,camDist:3.2,bounds:{x0:-X,x1:X,z0:-Z,z1:Z},spawn:{x:0,z:4.9,cam:0,pitch:.02},sun:{dir:[-.72,.6,.34],i:.9},
  cams:[cam("photo",shot,0,.01),cam("sky",sky,-.5,.12),cam("wind",petals,.5,.12),
    cam("pond",pond,HP,.46),cam("album",album,-HP,0),cam("exit",exit,pi,.02)],
  build
});
function* build(c){
  const {TH:T,scene,tex,mat:M,box:B,cyl:C,panel:P,solid,spot,low}=c;
  let seed=23457;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const basic=(color,map=null,opt)=>new T.MeshBasicMaterial({color,map,toneMapped:false,...opt});
  const part=(id,x,y,z,o)=>c.part(id,x,y,z,{age:.08,...o});
  const mesh=(g,m,x=0,y=0,z=0,o)=>c.add(new T.Mesh(g,m),x,y,z,{cast:false,...o});
  const frame=0xc9cdcf,white=M(0xf3f2ee,.6),dark=M(0x26292c,.5),bulb=basic(0xffedbd);
  const wall=c.surf("paint",{c:0xefeee9}),brick=c.surf("brick",{c:0x92604d}),granite=c.surf("granite",{c:0xd0ccc3,s:.7}),stone=c.surf("granite",{c:0x9d988f,s:.6});
  /* 바닥, 천장, 벽 */
  c.floor(P(2*X,2*Z,granite,0,0,0,{rx:-HP}));P(2*X,2*Z,c.surf("paint",{c:0xf5f4f0}),0,H,0,{rx:HP});
  P(2*X,H,wall,0,H/2,-Z);P(2*Z,H,wall,X,H/2,0,{ry:-HP});
  for(const [x,z,w,yaw] of [[0,-Z,2*X,0],[X,0,2*Z,-HP]])part("skirt",x,0,z,{size:[w,1.4,1],c:0x6e6a63,yaw});
  const TK=.28,fw=3.9,fh=2.62;
  for(const s of sides)B(X-fw/2+TK,H,TK,brick,s*(X+TK+fw/2)/2,H/2,Z+TK/2,off);B(fw,H-fh,TK,brick,0,(H+fh)/2,Z+TK/2,off);
  // 왼쪽 유리벽: 세로대 아홉, 가로대 셋
  const gy=3.36,n=8,gu=1.6,x0=-X-.1;
  for(const s of sides)B(TK,H,Z-n*gu/2+.1,wall,-X-TK/2,H/2,s*(Z+n*gu/2+.1)/2,off);B(TK,H-gy,n*gu,wall,-X-TK/2,(H+gy)/2,0,off);
  for(let i=0;i<=n;i++)part("mullion",x0,0,(i-n/2)*gu,{size:[1,gy,1],c:frame,yaw:HP});
  for(let i=0;i<n;i++){const z=(i+.5-n/2)*gu;for(const y of [.04,2.36,gy-.04])part("transom",x0,y,z,{size:[gu-.06,1,1],c:frame,yaw:HP});part("glass-pane",x0,.07,z,{size:[gu-.06,2.26,1],yaw:HP});part("glass-pane",x0,2.39,z,{size:[gu-.06,gy-2.46,1],yaw:HP});}
  c.window(-X-.02,gy/2,0,n*gu-.1,gy-.1,{ry:HP,sky:1});
  // 현관: 유리문 두 짝과 옆 유리
  const zc=Z+TK/2;
  for(const x of [-fw/2+.03,-.98,.98,fw/2-.03])part("mullion",x,0,zc,{size:[1,fh,1],c:frame,yaw:pi});
  for(const y of [2.24,fh-.03])part("transom",0,y,zc,{size:[1.9,1,1],c:frame,yaw:pi});part("glass-pane",0,2.27,zc,{size:[1.9,.28,1]});
  for(const s of sides){part("leaf-glass",s*.478,.012,zc,{size:[.945,2.2,1]});part("pull-bar",s*.1,.8,zc-.012,{size:[1,.62,1],yaw:pi});const m=s*(.98+fw/2)/2,w=fw/2-1.04;for(const y of [.04,2.24,fh-.03])part("transom",m,y,zc,{size:[w,1,1],c:frame,yaw:pi});part("glass-pane",m,.07,zc,{size:[w,2.14,1]});part("glass-pane",m,2.27,zc,{size:[w,.28,1]});}
  c.window(0,fh/2,Z-.02,fw-.1,fh-.1,{ry:pi,sky:1});part("exit-hang",0,H-.72,Z-.6,{size:[1,.72,1]});
  c.floor(P(2.4,1.4,c.surf("rubber",{c:0x3c4043}),0,.004,Z-.76,{rx:-HP}));part("umb-bag",2.3,0,Z-.3,{yaw:pi});solid(2.05,2.55,Z-.5,Z);
  yield;
  // 바깥: 테라스 포장과 나무, 관악산 자락
  const pave=c.surf("granite",{c:0xa49e94});P(12,40,pave,-X-TK-6,-.02,0,{rx:-HP});P(40,10,pave,0,-.021,Z+TK+5,{rx:-HP});
  // 그림이 커서 한 번에 그리면 화면이 멈칫한다. 조금씩 그리며 쉰다
  const far=tex(low?512:1024,256,()=>{}),view=basic(0xffffff,far);{const g=far.image.getContext("2d"),h=256;
    g.scale((low?512:1024)/1024,1);const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"#8fc0e6");q.addColorStop(.5,"#e6f0ee");q.addColorStop(1,"#dbe1b4");g.fillStyle=q;g.fillRect(0,0,1024,h);
    for(let k=0;k<3;k++){g.fillStyle=["#a4bac0","#87a292","#688567"][k];for(let i=0;i<1024;i+=2)g.fillRect(i,74+27*k+21*Math.sin(.013*i+k)+12*Math.cos(.031*i)+2*rnd(),2,220);yield;}
    for(let k=0;k<3;k++){const x=120+k*330,y=130+rnd()*20;g.fillStyle="#a06a55";g.fillRect(x,y,150,140);g.fillStyle="#c9d3d6";for(let i=0;i<8;i++)for(let j=0;j<5;j++)g.fillRect(x+8+i*17,y+10+j*19,12,9);}
    for(let i=0;i<3200;i++){if(i%240===239)yield;const x=rnd()*1024,y=196+60*rnd()+16*Math.sin(x*.021);g.beginPath();g.arc(x,y,2+rnd()*12,0,tau);g.fillStyle=["#5d7b4d","#7c974f","#93a652","#628548","#e9b9c0"][i%23===0?4:i%4];g.fill();}
  far.needsUpdate=true;}
  P(56,14,view,-X-13,4.4,0,{ry:HP});P(56,14,view,0,4.4,Z+12,{ry:pi});yield;
  /* 천장 등과 설비, 벽돌 기둥 넷 */
  for(const x of [-4.9,-1.65,1.65,4.9])for(const z of [-5.7,-2.85,0,2.85,5.7]){part("downlight",x,H,z,{s:1.35,c:0xffffff});c.lamp(x,H-.015,z,.18,.18,{c:0xfffaf0,i:9});}
  for(const s of sides){part("diffuser",s*3.3,H,1.4);part("diffuser",s*3.3,H,-4.2);part("smoke",s*1.65,H,1.4);for(const z of [-4.2,4.2])part("sprinkler",s*3.25,H,z+.7);}
  for(const x of [-3.4,3.4])for(const z of [-1.4,3.3]){B(.62,H,.62,brick,x,H/2,z);B(.70,.14,.70,stone,x,.07,z,off);solid(x-.35,x+.35,z-.35,z+.35);}
  /* 오른쪽 벽: 승강기 둘, 층 안내, 소화전, 게시판 */
  for(const z of [1.35,3.35]){part("elev-frame",X,0,z,{size:[1,2.1,1],yaw:-HP});for(const s of sides)part("elev-leaf",X-.012,.01,z+s*.25,{size:[.5,2.09,1],yaw:-HP});}part("elev-panel",X,1.05,2.35,{yaw:-HP});
  part("panel-sign",X,.92,.1,{size:[.8,1.24,1],c:0x2f3a45,yaw:-HP});part("hydrant-box",X,0,5.0,{c:0xc9cccd,yaw:-HP});part("board-pin",X,.9,-5.55,{size:[1.8,1.2,1],c:0x6f7f6a,yaw:-HP});
  part("door-steel-2",4.55,0,-Z,{c:0xd8d5cc});part("exit-sign",4.55,2.36,-Z);part("plant-fig",X-.5,0,-6.65,{c:0xefece4});part("plant-palm",-X+.95,0,6.25,{c:0xefece4,s:.95});solid(X-.8,X,-Z,-6.35);solid(-X,-X+1.3,5.85,Z);
  for(const z of [4.45,-3.05]){part("bench-soft",-X+.55,0,z,{size:[2.1,1,1],c:0x3f5a52,yaw:HP});solid(-X,-X+.82,z-1.08,z+1.08);}
  for(const s of sides)part("bench-soft",3.4+s*.235,0,.95,{size:[2.3,1,1],c:0x7d5a3c,yaw:HP});solid(2.9,3.9,-.25,2.15);
  // 글판: 그림 한 장에 층 안내, 생명관 이름, 포토존 표지 둘
  const card=M(0xffffff,.6,{map:tex(512,1024,(g,w)=>{
    g.fillStyle="#2f3a45";g.fillRect(0,0,w,768);g.fillStyle="#f2f4f4";g.font="bold 96px sans-serif";g.fillText("200",34,112);g.font="bold 31px sans-serif";g.fillText(tr(L("농업생명과학대학","College of Agriculture and Life Sciences")),36,162,440);
    g.fillStyle="#9fb0bb";g.fillRect(36,188,440,2);[["3 - 9F",L("연구실, 실험실","Offices, laboratories")],["2F",L("로비, 생명관 연결","Lobby, Life Sciences link")],["1F",L("강의실","Classrooms")]].forEach(([f,s],i)=>{const y=262+i*150;g.fillStyle=i===1?"#e39a86":"#9fb0bb";g.fillRect(36,y-44,6,86);g.fillStyle="#f2f4f4";g.font="bold 50px sans-serif";g.fillText(f,62,y);g.font="27px sans-serif";g.fillText(tr(s),62,y+40,400);});
    g.fillStyle="#f1f0eb";g.fillRect(0,768,w,64);g.fillStyle="#24323b";g.font="bold 40px sans-serif";g.textAlign="center";g.fillText(tr(L("생명관","Life Sciences")),w/2,815,w-30);
    [["☾",L("하늘 바꾸기","Change the sky")],["❀",L("꽃바람 켜기","Petal breeze")]].forEach(([e,s],k)=>{const x=k*256;g.fillStyle="#fdf6ea";g.fillRect(x,832,256,184);g.strokeStyle="#d9a59a";g.lineWidth=4;g.strokeRect(x+9,841,238,166);g.fillStyle="#b9594c";g.font="72px serif";g.fillText(e,x+128,922);g.fillStyle="#6a3a30";g.font="bold 33px sans-serif";g.fillText(tr(s),x+128,982,220);});
  })});
  const crop=(w,h,a,b,x,y,z,o,u0=0,u1=1)=>{const g=new T.PlaneGeometry(w,h),u=g.attributes.uv;for(let j=0;j<4;j++)u.setXY(j,u0+(u1-u0)*u.getX(j),1-(b-(b-a)*u.getY(j))/1024);return mesh(g,card,x,y,z,o);};
  crop(.76,1.14,0,768,X-.024,1.54,.1,{ry:-HP});crop(1.1,.138,768,832,4.55,2.62,-Z+.008);
  yield;
  /* 실내 화단과 작은 연못 */
  const pw=1.9,pd=3.2,ph=.42;
  for(const s of sides){B(.14,ph,pd,stone,PX+s*(pw/2-.07),ph/2,PC);B(pw,ph,.14,stone,PX,ph/2,PC+s*(pd/2-.07));B(.2,.03,pd+.06,granite,PX+s*(pw/2-.07),ph+.015,PC,off);B(pw+.06,.03,.2,granite,PX,ph+.014,PC+s*(pd/2-.07),off);}
  solid(PX-pw/2-.03,PX+pw/2+.03,PC-pd/2-.03,PC+pd/2+.03);
  P(pw-.28,pd-.28,M(0x3f3226,1),PX,.33,PC,{rx:-HP});
  yield;const pool=tex(512,512,(g,w,h)=>{
    g.fillStyle="#3c5a52";g.fillRect(0,0,w,h);
    for(let i=0;i<900;i++){const v=70+rnd()*90|0;g.fillStyle=`rgb(${v+8},${v+4},${v-12})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,5+rnd()*13,4+rnd()*9,rnd()*3,0,tau);g.fill();}
    const q=g.createRadialGradient(256,256,40,256,256,300);q.addColorStop(0,"rgba(16,64,62,.55)");q.addColorStop(1,"rgba(10,40,40,.86)");g.fillStyle=q;g.fillRect(0,0,w,h);
  });
  yield;const wx=PX+.12,water=mesh(new T.CircleGeometry(1,40),M(0xffffff,.05,{map:pool,metalness:.1}),wx,.352,PC,{rx:-HP});water.scale.set(.53,1.17,1);water.userData.live=true;
  const lump=new T.IcosahedronGeometry(1,2);{const p=lump.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.multiplyScalar(1+.13*Math.sin(v.x*5.1+v.y*3.7)+.09*Math.sin(v.z*7.3-v.y*4.1));p.setXYZ(i,v.x,v.y,v.z);}lump.computeVertexNormals();}
  const rocks=[M(0x8d897f,.9),M(0x77736a,.9)];
  for(let i=0;i<17;i++){const a=i/17*tau+rnd()*.2,k=.08+rnd()*(Math.sin(a)>.4?.035:.09),m=mesh(lump,rocks[i%2],wx+Math.sin(a)*(.53+.03*rnd()),.35,PC+Math.cos(a)*(1.17+.04*rnd()),{ry:rnd()*6});m.scale.set(k*1.25,k*.75,k);}
  const dummy=new T.Object3D(),tint=new T.Color();
  function many(geo,material,count){const m=new T.InstancedMesh(geo,material,count);m.userData.live=true;m.frustumCulled=false;scene.add(m);return m;}
  const put=(m,i,x,y,z,rx,ry,rz,sx,sy,sz)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);};
  // 잎 하나: 휘어 늘어지는 가는 띠. 고사리와 맥문동처럼 포기로 심는다
  const blade=new T.PlaneGeometry(.028,1,2,5);{const p=blade.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)+.5,w=1-Math.pow(t,3)*.92;p.setXYZ(i,p.getX(i)*w,t-.34*t*t,.62*t*t+Math.abs(p.getX(i))*.35);}blade.computeVertexNormals();}
  const tufts=low?26:42,per=9,grass=many(blade,M(0xffffff,.75,{side:T.DoubleSide}),tufts*per),greens=[0x3f6b3c,0x5b8a45,0x7a9c52,0x2f5a3a];
  for(let k=0,i=0;k<tufts;k++){let x,z,guard=0;do{x=PX+(rnd()-.5)*(pw-.42);z=PC+(rnd()-.5)*(pd-.42);}while(((x-wx)/.72)**2+((z-PC)/1.36)**2<1&&guard++<60);const h=.2+rnd()*.26;
    for(let j=0;j<per;j++,i++){put(grass,i,x,.33,z,0,j*2.4+rnd(),0,1+rnd()*.5,h*(.8+rnd()*.4),h);grass.setColorAt(i,tint.set(greens[(k+j%2)%4]).multiplyScalar(.85+rnd()*.3));}}
  part("plant-bamboo",PX-.58,.02,PC-1.05,{c:0x4a4d50});part("plant-fig",PX-.6,0,PC+1.08,{c:0x4a4d50,s:1.1});
  // 비단잉어 여섯: 몸, 꼬리, 지느러미를 한 모양으로 합쳐 한 번에 그린다
  function fuse(list){const V=[],N=[],I=[];let b=0;for(const [g0,x,y,z,sx,sy,sz] of list){dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();const g=g0.clone().applyMatrix4(dummy.matrix),p=g.attributes.position,q=g.attributes.normal;
    for(let i=0;i<p.count;i++){V.push(p.getX(i),p.getY(i),p.getZ(i));N.push(q.getX(i),q.getY(i),q.getZ(i));}for(let i=0;i<g.index.count;i++)I.push(b+g.index.getX(i));b+=p.count;}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(V,3));g.setAttribute("normal",new T.Float32BufferAttribute(N,3));g.setIndex(I);return g;}
  const ball=new T.SphereGeometry(1,12,8);
  const koi=many(fuse([[ball,0,0,0,.032,.022,.125],[ball,0,0,-.14,.034,.006,.045],[ball,-.036,-.004,.04,.026,.004,.02],[ball,.036,-.004,.04,.026,.004,.02]]),M(0xffffff,.35),6),fish=[];
  for(let i=0;i<6;i++){koi.setColorAt(i,tint.set([0xf08a3a,0xf6ead8,0xd9492a][i%3]));fish.push({x:wx,z:PC,a:0});}
  let feeding=0;
  spot({id:"pond",n:L("비단잉어 부르기","Call the koi"),x:-2.95,z:PC,r:.72,pick:[PX+.3,.5,PC,1.6,.5,2.8],fn(){
    feeding=9;return L("수면 위로 잉어 여섯 마리가 모여들어요.","Six koi gather at the water's edge.");
  }});
  yield;
  /* 졸업 포토존: 배경막, 꽃 문, 풍선, 깔개, 발자국 표시 */
  let night=false;const bw=3.4,bh=2.5;
  const bud=tex(144,48,(g)=>{["#fff3ee","#ffc3cf","#f79fb5","#e6ccf3","#c79ac4","#b184ad"].forEach((k,i)=>{const x=12+24*i,y=24;g.fillStyle=k;for(let j=0;j<5;j++){const a=j*tau/5;g.beginPath();g.ellipse(x+5.4*Math.cos(a),y+5.4*Math.sin(a),6,4.4,a,0,tau);g.fill();}});}).image;
  function scenery(g,w,h){// 관악산 노을 또는 달밤, 위쪽 귀에 벚꽃 가지
    const q=g.createLinearGradient(0,0,0,h);(night?["#101c3d","#34406f","#a86a86","#3a4866"]:["#8cc3e0","#f3d3bb","#ffc08a","#f6c99f"]).forEach((k,i)=>q.addColorStop([0,.42,.68,1][i],k));g.fillStyle=q;g.fillRect(0,0,w,h);
    const sx=w*.5,sy=h*.53,r=g.createRadialGradient(sx,sy,8,sx,sy,h*.5);r.addColorStop(0,night?"#f9f2d9a8":"#fff8c8");r.addColorStop(1,"#ffd59900");g.fillStyle=r;g.fillRect(0,0,w,h);g.fillStyle=night?"#fdf7df":"#fff6da";g.beginPath();g.arc(sx,sy,h*(night?.06:.08),0,tau);g.fill();
    let s=123;const R=()=>((s=Math.imul(s,16807)>>>0)/4294967296);if(night)for(let i=0;i<260;i++){g.fillStyle="#fffbd69c";g.fillRect(R()*w,R()*h*.5,1.6,1.6);}
    (night?["#50466b","#383655","#242f49","#14263a"]:["#d19a86","#a0867f","#5f7078","#3a5753"]).forEach((k,j)=>{g.fillStyle=k;g.beginPath();g.moveTo(0,h);for(let i=0;i<=w;i+=2){const t=i/w*tau;g.lineTo(i,h*(.6+j*.09+.06*Math.sin(t*1.5+j)+.028*Math.sin(5*t+j*4)+.012*Math.cos(11*t)+.008*Math.cos(27*t+j)));}g.lineTo(w,h);g.fill();});
    for(const d of sides){g.save();g.translate(d<0?0:w,0);g.scale(-d,1);g.strokeStyle=night?"#2a2233":"#5b4034";g.lineCap="round";for(let k=0;k<6;k++){g.lineWidth=9-k;g.beginPath();g.moveTo(-10,30+k*24);g.quadraticCurveTo(w*.12,20+k*30,w*(.2+R()*.14),60+k*44+R()*30);g.stroke();}
      for(let i=0;i<330;i++){const t=R(),x=t*w*.36,y=10+R()*h*(.36-.3*t)+x*.12,z=4+R()*7;g.drawImage(bud,24*(i%3+(night?3:0)),12,24,24,x-z,y-z,2*z,2*z);}g.restore();}
    g.textAlign="center";g.fillStyle=night?"#fff3d6":"#5a2f3a";g.font="bold 50px sans-serif";g.fillText(tr(L("졸업을 축하합니다","Congratulations, graduates")),w/2,h*.36,w*.4);g.font="20px sans-serif";g.fillText("COLLEGE OF AGRICULTURE AND LIFE SCIENCES",w/2,h*.405,w*.38);
  }
  yield;const vista=tex(1024,752,scenery);yield;P(bw,bh,M(0xffffff,.8,{map:vista}),0,bh/2+.1,BZ+.026);
  B(bw+.06,bh+.06,.03,white,0,bh/2+.1,BZ);for(const s of sides){B(.05,bh+.12,.05,dark,s*(bw/2+.04),bh/2+.06,BZ-.03);B(.06,.03,.7,dark,s*(bw/2+.04),.015,BZ-.02);}solid(-bw/2-.1,bw/2+.1,BZ-.4,BZ+.36);
  c.floor(P(4.1,2.3,c.surf("fabric",{c:0xd8cbb8}),0,.008,-5.2,{rx:-HP}));
  const R0=1.04,LY=1.22,metal=M(0xf4f1ea,.4,{metalness:.2});
  mesh(new T.TorusGeometry(R0,.016,7,40,pi),metal,0,LY,AZ);for(const s of sides){C(.016,.016,LY,metal,s*R0,LY/2,AZ,off);B(.34,.02,.34,metal,s*R0,.02,AZ,off);solid(s*R0-.2,s*R0+.2,AZ-.2,AZ+.2);}
  const along=t=>{const l=t*(2*LY+pi*R0);if(l<LY)return [-R0,l];if(l<LY+pi*R0){const a=pi-(l-LY)/R0;return [R0*Math.cos(a),LY+R0*Math.sin(a)];}return [R0,LY-(l-LY-pi*R0)];};
  yield;const spray=tex(512,256,g=>{// 왼쪽은 꽃송이, 오른쪽은 잎가지
    g.clearRect(0,0,512,256);for(let j=0;j<78;j++){const a=rnd()*tau,d=Math.sqrt(rnd())*98,x=128+d*Math.cos(a),y=128+d*Math.sin(a),r=11+rnd()*13;
      for(let k=0;k<5;k++){const b=k*tau/5+a;g.fillStyle=["#ffffff","#f4e6e4","#ead2d2"][(j+k)%3];g.beginPath();g.ellipse(x+.52*r*Math.cos(b),y+.52*r*Math.sin(b),r*.6,r*.45,b,0,tau);g.fill();}g.fillStyle="#d9a441";g.beginPath();g.arc(x,y,r*.16,0,tau);g.fill();}
    for(let k=0;k<9;k++){const a=k*tau/9+rnd()*.4;g.save();g.translate(384,128);g.rotate(a);g.strokeStyle="#c9d2c0";g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(112,0);g.stroke();for(let j=1;j<8;j++)for(const s of sides){g.fillStyle=["#ffffff","#dfe6d8","#c7d3bd"][(j+k)%3];g.beginPath();g.ellipse(j*15,s*9,11,6,s*.6,0,tau);g.fill();}g.restore();}
  });
  yield;const tuft=half=>{const V=[],U=[],N=[],I=[];for(let k=0;k<3;k++){const a=k*pi/3,x=Math.cos(a)*.5,z=Math.sin(a)*.5;V.push(-x,-.5,-z,x,-.5,z,x,.5,z,-x,.5,-z);U.push(half/2,0,half/2+.5,0,half/2+.5,1,half/2,1);for(let j=0;j<4;j++)N.push(0,.35,.94);const b=k*4;I.push(b,b+1,b+2,b,b+2,b+3);}const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(V,3));g.setAttribute("uv",new T.Float32BufferAttribute(U,2));g.setAttribute("normal",new T.Float32BufferAttribute(N,3));g.setIndex(I);return g;};
  const petalMat=M(0xffffff,.8,{map:spray,alphaTest:.42,side:T.DoubleSide});
  const spots=[];for(let i=0;i<34;i++)spots.push(.05+.6*Math.pow(rnd(),.8));for(let i=0;i<12;i++)spots.push(.86+.13*rnd());
  const flowers=many(tuft(0),petalMat,spots.length),leaves=many(tuft(1),petalMat,spots.length);
  spots.forEach((t,i)=>{const [x,y]=along(t),j=()=>(rnd()-.5)*.2,k=.2+rnd()*.2;put(flowers,i,x+j(),Math.max(.1,y+j()),AZ+.04+j()*.6,rnd()-.5,rnd()*3,rnd()*6,k,k,k);flowers.setColorAt(i,tint.set([0xffffff,0xffd9dc,0xf3a9b4,0xfbe3c4,0xe98fa0][i%5]));
    put(leaves,i,x+j()*1.4,Math.max(.12,y+j()*1.4),AZ-.02+j()*.6,rnd()-.5,rnd()*3,rnd()*6,k*1.35,k*1.35,k*1.35);leaves.setColorAt(i,tint.set([0x6f8f62,0x8aa67a,0x557a55][i%3]));});
  const pack=[];for(const [s,y0,y1,m] of [[-1,.08,1.35,30],[1,1.15,2.45,26]])for(let i=0;i<m;i++){const t=i/m;pack.push([s*(bw/2+.06+(rnd()-.35)*.34*(1-.4*t)),y0+(y1-y0)*(s<0?1-Math.pow(1-t,1.4):t)+(rnd()-.5)*.12,BZ+.12+rnd()*.3,.075+rnd()*.075]);}
  const balloons=many(new T.SphereGeometry(1,low?12:18,low?8:12),M(0xffffff,.22),pack.length);pack.forEach(([x,y,z,r],i)=>{put(balloons,i,x,Math.max(r,y),z,0,0,0,r,r*1.12,r);balloons.setColorAt(i,tint.set([0xf6efe3,0xf0b8b4,0xa9b89a,0xe9d3b6,0xf8dcd8][i%5]));});
  // 알전구: 달밤에만 켜진다
  const lights=many(new T.SphereGeometry(.02,8,6),bulb,34);for(let i=0;i<34;i++){const u=i/33,x=-bw/2+u*bw;put(lights,i,x,bh+.02-.16*Math.sin(u*3*pi)**2,BZ+.06,0,0,0,1,1,1);}lights.visible=false;
  // 사진 찍는 자리와 표지 둘
  const mark=tex(256,256,g=>{g.clearRect(0,0,256,256);g.fillStyle="#f7f2e8";g.beginPath();g.arc(128,128,124,0,tau);g.fill();g.strokeStyle="#c9645a";g.lineWidth=7;g.beginPath();g.arc(128,128,112,0,tau);g.stroke();g.fillStyle="#8a4a3c";for(const s of sides){g.beginPath();g.ellipse(128+s*27,118,15,28,s*.12,0,tau);g.fill();g.beginPath();g.ellipse(128+s*24,162,11,13,0,0,tau);g.fill();}g.font="bold 30px sans-serif";g.textAlign="center";g.fillText("PHOTO",128,70);});
  P(1.1,1.1,M(0xffffff,.6,{map:mark,transparent:true,depthWrite:false}),0,.006,PZ,{rx:-HP});
  const SKX=2.75,SKZ=-3.25,STX=2.35,STZ=-4.2;
  sides.forEach((s,k)=>{const yaw=Math.atan2(s*(SKX-STX),SKZ-STZ),g=c.group(s*STX,0,STZ);g.rotation.y=yaw;part("sign-stand",s*STX,0,STZ,{c:0xc9cccd,yaw});crop(.385,.277,832,1016,0,1.13,.012,{rx:-.42,to:g},k*.5,k*.5+.5);solid(s*STX-.18,s*STX+.18,STZ-.18,STZ+.18);});
  yield;
  spot({id:"sky",x:-SKX,z:SKZ,n:L("노을과 달빛 바꾸기","Sunset or moonlight"),pick:[-STX,.9,STZ,.5,1.1,.4],r:.6,fn(){
    night=!night;scenery(vista.image.getContext("2d"),1024,752);vista.needsUpdate=true;lights.visible=night;
    return night?L("배경막이 달밤으로 바뀌고 알전구가 켜져요.","The backdrop turns to moonlight and the string lights come on."):L("배경막이 노을로 바뀌어요.","The backdrop turns to sunset.");
  }});
  let breeze=false;
  spot({id:"wind",x:SKX,z:SKZ,n:L("꽃바람 켜고 끄기","Toggle blossom breeze"),pick:[STX,.9,STZ,.5,1.1,.4],r:.6,fn(){
    breeze=!breeze;
    return breeze?L("꽃비가 내려요. 포토존에서 사진을 찍어 보세요.","Catch the falling petals at the photo spot."):L("바람이 잦아들어요.","The breeze settles.");
  }});
  // 날리는 꽃잎과 바닥에 떨어진 꽃잎
  const leaf=new T.SphereGeometry(1,6,4),pink=M(0xf6c3c8,.8),drift=many(leaf,pink,low?118:240);drift.instanceMatrix.setUsage(T.DynamicDrawUsage);drift.visible=false;koi.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const fallen=many(leaf,pink,90);for(let i=0;i<90;i++){const a=rnd()*tau,d=Math.sqrt(rnd());put(fallen,i,d*2*Math.cos(a),.013,-5.0+d*1.25*Math.sin(a),0,rnd()*6,0,.017,.003,.027);}
  let phase=0,approach=0;
  c.anim((t,dt)=>{
    drift.visible=breeze;
    if(breeze){phase+=dt*1.1;
      for(let i=0;i<drift.count;i++){
        const u=(i*.618)%1,v=(i*.377)%1,y=3.4-(i*1.73+phase*.9)%3.38;
        put(drift,i,(u-.5)*4.4+Math.cos(phase+i)*.28,y,-5.9+v*3.6+Math.sin(phase*.8+i)*.22,phase*2.1+i,i*2.4,phase*3+i,.019,.004,.031);
      }
      drift.instanceMatrix.needsUpdate=true;
    }
    feeding=Math.max(0,feeding-dt);approach+=(Number(feeding>0)-approach)*(1-Math.exp(-dt*1.7));
    fish.forEach((f,i)=>{
      const a=i*1.05+t*(.34+i*.016)*(i%2?1:-1),k=.55+.07*(i%4);
      const x=(1-approach)*(wx+.47*k*Math.cos(a))+approach*(wx+.24+.08*Math.cos(a)-(i%2)*.1);
      const z=(1-approach)*(PC+1.05*k*Math.sin(a))+approach*(PC+(i-2.5)*.14+.05*Math.sin(a));
      const to=Math.hypot(x-f.x,z-f.z)>1e-4?Math.atan2(x-f.x,z-f.z):f.a;
      f.a+=Math.atan2(Math.sin(to-f.a),Math.cos(to-f.a))*(1-Math.exp(-7*dt));f.x=x;f.z=z;
      put(koi,i,x,.356,z,0,f.a+.16*Math.sin(t*5+i),0,1,1,1);
    });
    koi.instanceMatrix.needsUpdate=true;
  });
  fish.forEach((f,i)=>{const a=i*1.05;f.x=wx+.35*Math.cos(a);f.z=PC+.7*Math.sin(a);f.a=a;put(koi,i,f.x,.356,f.z,0,a,0,1,1,1);});
  // 사진 벽: 액자 하나에 최근 사진을 건다. 게임 화면만 담는다
  const photo=tex(1024,768,(g,w,h)=>{
    g.fillStyle="#f5efe3";g.fillRect(0,0,w,h);g.strokeStyle="#cdbfa8";g.lineWidth=3;g.setLineDash([14,12]);g.strokeRect(60,60,w-120,h-120);g.setLineDash([]);
    g.fillStyle="#7a5a4c";g.font="bold 58px sans-serif";g.textAlign="center";g.fillText(tr(album),w/2,360);
    g.font="34px sans-serif";g.fillText(tr(L("포토존에서 찍은 사진이 여기에 걸려요","Your graduation photo goes here")),w/2,432,w-180);
  });
  B(.05,1.66,2.16,M(0xb98d5f,.5),X-.025,1.62,PZ);P(2.04,1.53,basic(0xf4f2ee,photo),X-.056,1.62,PZ,{ry:-HP});
  let edition=0,print;
  const mount=canvas=>{
    // 세로든 가로든 찍은 화면 비율 그대로 한 장만 간직하고, 벽 액자 그림에도 옮겨 그린다
    print??=document.createElement("canvas");
    const k=1152/Math.max(canvas.width,canvas.height);
    const a=Math.round(canvas.width*k),b=Math.round(canvas.height*k);
    const w=print.width=a+56,h=print.height=b+116;
    const g=print.getContext("2d");
    g.fillStyle="#fffaf0";g.fillRect(0,0,w,h);g.drawImage(canvas,28,28,a,b);
    g.fillStyle="#5a2f3a";g.textAlign="left";g.font="italic 42px serif";g.fillText("Blossom Day",28,h-32,w*.44);
    g.textAlign="right";g.font="23px serif";g.fillText((night?"MOONLIGHT":"SUNSET")+"   /   CALS   #"+(++edition),w-28,h-33,w*.41);
    const f=photo.image.getContext("2d"),scale=Math.min(984/w,728/h);
    f.fillStyle="#efe7d8";f.fillRect(0,0,1024,768);
    f.drawImage(print,(1024-w*scale)/2,(768-h*scale)/2,w*scale,h*scale);
    photo.needsUpdate=true;
    Rooms.note(L("사진을 오른쪽 벽에 걸었어요. 나가면 사진이 사라져요.","Photo hung on the wall for this visit only."));
  };
  spot({id:"photo",n:L("지금 보는 장면 찍기","Photograph this view"),x:0,z:PZ,r:.58,pick:[0,.03,PZ,1.24,.09,1.24],fn(){
    c.snapshot(mount);return false;
  }});
  spot({id:"album",n:L("사진 크게 보기","View print"),x:5.0,z:PZ,r:.8,pick:[X-.05,1.62,PZ,.2,1.7,2.2],fn(){
    if(!edition)return L("포토존에서 먼저 사진을 찍어 보세요.","Take a picture at the photo spot first.");
    const dismiss=c.inspect(print,{n:L("사진 닫기","Close print"),fn(){dismiss();return false;}},()=>{});
    return false;
  }});
  spot({id:"exit",x:0,z:Z-1.0,n:L("밖으로 나가기","Go outside"),r:.5,pick:[0,1.1,Z,2,2.3,.3],fn(){Rooms.close();return false;}});
  c.host({key:"calsGarden",role:"student",x:1.95,z:-.9,dir:-.45,tx:1.3,tz:.15,top:"#49765d",
    name:L("졸업생과 이야기하기","Talk to the graduate"),lines:[
      L("졸업식 날이면 이 로비가 사진 찍는 사람들로 가득해요. 바닥의 발자국 표시에서 사진을 찍어 보세요.","On graduation day this lobby fills with people taking photos. Stand on the footprints to take yours."),
      L("3인칭으로 바꾸면 나도 사진에 나와요. 달밤 배경과 꽃바람을 함께 켜는 게 제일 예뻐요.","Switch to third person for a self-portrait. Try the moonlit backdrop with the petal breeze.")]});
  solid(1.72,2.18,-1.13,-.67);
}
})();
