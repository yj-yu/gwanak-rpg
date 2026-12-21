/* Student Center, first-floor cafeteria (63). Metres from the 6.8 m grid
   on the university's 1F plan, December 2025. The origin is X1 + 60,
   Y11 + 47.55 towards Y1. The dining wing turns at Y4.
   https://gsep.snu.ac.kr/boards/notice/39100/detail/news/notice/
   Capacity on the SNU Co-op dining guide is 380 upstairs at ground level,
   excluding B1. Seat spacing, colours, counter details and headroom are
   estimates. Dishes, table 63 and the sequence are local to this visit. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-dining"])return;
const {L}=PlayKit;
const en=()=>window.I18N?.lang==="en";
const sides=[-1,1],H=3.46,x0=-23.8,x1=14.8,z0=-18.7,z1=6.7;
const stations=[-5.05,-1.68,1.68,5.05],counter=-2.92,aisle=-1.055,seatZ=.27;
const names=[L("식판 받기","Trays"),L("비빔밥","Bibimbap"),L("김밥","Gimbap"),L("식기 반납","Tray return")];
const ids=["tray","bibimbap","gimbap","return"];
function service(i){
  return {id:i===1?"menu":ids[i],n:names[i],walk:ids[i],pitch:i===0?.36:i===3?.39:.425,
    focus:{x:stations[i],y:1.065,z:-4.12,within:2.4}};
}
Rooms.register("gw-dining",{
  n:L("학생회관 식당","Student Center Cafeteria"),icon:"🍚",dong:"63",floor:1,
  sub:L("배식대 01번에서 식판을 받아요","Start with a tray at counter 01"),
  enter:L("학관 식당 들어가기","Enter the cafeteria"),
  batch:true,first:true,pitch:.04,bounds:{x0,x1,z0,z1},h:H,far:120,
  spawn:{x:-21.84,z:-1.82,cam:-1.465},
  cams:[
    {id:"hall",n:L("식당 전경","Dining hall"),pos:[-21.82,2.18,4.21],look:[-6.7,1.23,-.46]},
    service(0),service(1),service(2),
    {id:"seat",n:L("63번 자리","Table 63"),walk:"eat",yaw:-Math.PI/2,pitch:.64,
      focus:{x:-.226,y:.89,z:seatZ,within:2.1}},
    service(3),
    {id:"wing",n:L("안쪽 홀","Side hall"),pos:[-9.47,1.64,-16.8],look:[-19.34,1.25,-5.12]}
  ],build
});
function build(c){
  const {TH,scene,low,box:B,cyl:C,panel:P,mat:M}=c,pi=Math.PI;
  let seed=6331;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const unlit=(map,color=0xffffff)=>new TH.MeshBasicMaterial({map,color,toneMapped:false});
  const oak=c.tex(384,256,(g,w,h)=>{
    g.fillStyle="#d4965e";g.fillRect(0,0,w,h);
    for(let i=0;i<3900;i++){
      g.fillStyle=i%3?"rgba(70,36,18,.08)":"rgba(255,232,179,.21)";
      g.fillRect(rand()*w-45,rand()*h,rand()*113,.25+rand());
    }
  });
  const wood=M(0xffffff,.42,{map:oak}),ink=M(0x203034,.54),cream=M(0xf4f2e9,.63),tile=M(0x326459,.32);
  const metal=M(0xb9c2bf,.37,{metalness:.3}),ceramic=M(0xfaf7ee,.18),clay=M(0xb85530,.49);
  const lit=M(0xfff8e9,.6,{emissive:0xfff4dd,emissiveIntensity:2.8});
  const porcelain=M(0xf5f1e8,.4),trim=M(0x898e88,.41),mint=M(0x76afa5,.34);
  const hour=PlayKit.hour(),day=Math.min(1,Math.max(0,Math.min(hour-6,19.8-hour)));
  const sunStrength=day*(PlayKit.rain()?.18:1);
  const W=x1-x0,D=z1-z0,X=(x0+x1)*.5,Z=(z0+z1)*.5;
  const tables=[],chairs=[],posts=[];
  function table(x,z,pairs,turned){
    const step=.61,length=step*pairs;
    tables.push({x,z,length,turned});
    for(let j=0;j<pairs;j++)for(const side of sides){
      const d=step*(j+.5-pairs/2),e=side*.566;
      chairs.push(turned?[x+e,z+d,side*pi/2]:[x+d,z+e,side>0?0:pi]);
    }
  }
  // Four ranks of short tables along the inner wall. Leave the long
  // north-south aisle by X8 clear all the way to the service counter.
  for(const x of [-22.08,-20.03,-17.98,-15.93,-13.88])
    for(const z of [-16.49,-13.14,-9.01,-5.56])table(x,z,4,true);
  // Along the windows, smaller end tables leave space by both entrances.
  for(const z of [seatZ,2.69,5.07]){
    table(-14.04,z,6);table(-8.85,z,7);
    table(-3.65,z,z===2.69?6:7);table(1.55,z,7);
    table(6.75,z,6);table(11.13,z,4);
  }
  for(const x of [-19.2,-12.4])for(const z of [z0+.16,-10.7,-3.9])posts.push([x,z]);
  for(const x of [-19.2,-12.4,-5.6,1.2,8])posts.push([x,z1-.11]);
  const floor=c.tex(low?1024:1536,low?672:1024,(g,w,h)=>{
    g.scale(w/W,h/D);g.translate(-x0,-z0);
    g.fillStyle="#8c877e";g.fillRect(x0,z0,W,D);
    for(let i=-40;i<25;i++)for(let j=-32;j<13;j++){
      g.fillStyle="hsl(39,9%,"+(77+rand()*5)+"%)";g.fillRect(i*.6,j*.6,.592,.592);
    }
    for(let i=0;i<34100;i++){
      g.fillStyle=i%2?"#3828201c":"#ffffff45";g.fillRect(x0+rand()*W,z0+rand()*D,.03,.023);
    }
    if(sunStrength>.01){
      const sun=g.createLinearGradient(0,z1,0,-.65);
      sun.addColorStop(0,"rgba(255,248,217,"+.79*sunStrength+")");sun.addColorStop(1,"#fff5dc00");
      g.fillStyle=sun;
      for(let i=-4;i<=20;i++){
        const x=i*1.7-19.2;
        g.beginPath();g.moveTo(x+.075,z1);g.lineTo(x-1.75,-.65);
        g.lineTo(x-.2,-.65);g.lineTo(x+1.625,z1);g.fill();
      }
    }
    function shade(x,z,w,d,a){
      g.save();g.translate(x,z);g.scale(w,d);
      const grad=g.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,"rgba(49,38,29,"+a+")");grad.addColorStop(1,"rgba(49,38,29,0)");
      g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
    }
    for(const {x,z,length,turned} of tables){
      const half=length*.81;
      shade(x,z,turned?1.4:half,turned?half:1.4,.62);
    }
    for(const [x,z] of chairs){
      shade(x,z,.43,.43,.38);
      for(const u of sides)for(const v of sides)shade(x+u*.18,z+v*.18,.078,.078,.83);
    }
    for(const [x,z] of posts)shade(x,z,1.08,.93,.67);
    shade(0,-4,11,1.4,.82);shade(10.8,-3.9,6,1.72,.67);
    shade(-6.85,-11,1.26,14,.68);
    for(const x of [x0,x1])shade(x,Z,1.4,D,.49);
    for(const z of [z0,z1])shade(X,z,W,1.12,.48);
  });
  const wall=c.tex(384,384,g=>{
    g.fillStyle="#52766d";g.fillRect(0,0,384,384);
    for(let i=0;i<6;i++)for(let j=0;j<12;j++){
      g.fillStyle="hsl(165,24%,"+(34+rand()*10)+"%)";g.fillRect(i*64+1,j*32+1,62,30);
      g.fillStyle="#ffffff29";g.fillRect(i*64+1,j*32+1,62,1.8);
    }
  },10,2.5);
  const ceiling=c.tex(192,192,(g,w,h)=>{
    g.fillStyle="#dadbd9";g.fillRect(0,0,w,h);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      g.fillStyle=i===j?"#f9faf8":"#fbfbf8";g.fillRect(1+i*48,1+j*48,46.5,46.5);
    }
    g.fillStyle="#777c77";for(let i=0;i<6;i++)g.fillRect(153,153+i*4.55,28,2.8);
  },W/4.8,D/4.8);
  const ground=c.floor(P(W,D,M(0xffffff,.64,{map:floor}),X,0,Z,{rx:-pi/2}));
  ground.name="floor";
  P(W,D,M(0xfffefa,.76,{map:ceiling,emissive:0xffffff,emissiveIntensity:.205}),X,H,Z,{rx:pi/2});
  for(const x of [x0,x1]){
    P(D,H,cream,x,H/2,Z,{ry:x===x0?pi/2:-pi/2});
    B(.06,.108,D,trim,x,.054,Z);
  }
  P(W,H,cream,X,H/2,z0);B(W,.142,.08,trim,X,.071,z0);
  // The kitchen occupies the corner of the L. Its inside return blocks
  // the third-person camera as well as the walkable floor.
  c.partition(-6.82,x1,z0,-6.54);
  c.partition(6.8,x1,-6.54,-3.86);
  B(.14,H,14.65,cream,-6.75,H/2,-11.37);
  P(13.6,H,M(0xffffff,.42,{map:wall}),0,H/2,-6.46);
  B(8,H,.14,cream,10.8,H/2,-3.93);
  B(.15,H,2.68,cream,6.85,H/2,-5.2);
  for(const [x,z] of posts){
    B(.52,H,.52,cream,x,H/2,z);
    B(.555,.135,.555,trim,x,.068,z);
    B(.583,.11,.583,cream,x,H-.055,z);
    c.partition(x-.27,x+.27,z-.27,z+.27);
  }
  // Long ranks of recessed lights and white soffits on the structural grid.
  for(const z of [-10.7,-3.9,6.4]){
    const side=z< -4;
    B(side?17:W,.27,.52,cream,side?-15.3:X,H-.13,z,{cast:false});
  }
  for(let j=0;j<10;j++)for(let i=0;i<14;i++){
    const x=x0+1.65+i*2.72,z=z0+1.46+j*2.47;
    if(x> -7.4&&z< -3.95)continue;
    B(.345,.052,1.19,trim,x,H-.026,z,{cast:false});
    B(.306,.009,1.15,lit,x,H-.055,z,{cast:false});
  }
  scene.add(new TH.HemisphereLight(0xfffefd,0xe5d9c9,1.79));
  const sunlight=new TH.DirectionalLight(0xfff3dd,.38+1.21*sunStrength);
  sunlight.position.set(2,8,6);scene.add(sunlight);
  const fill=new TH.DirectionalLight(0xe9f6ff,.56);fill.position.set(-6,3,-1);scene.add(fill);
  for(const x of [-3.36,3.36]){
    const down=new TH.PointLight(0xffebc6,6,4.4,1.83);
    down.position.set(x,2.4,-4.96);scene.add(down);
  }
  // The glazed edge faces the way to the lawn. Keep the covered terrace,
  // steps, trees and the nearby street fronts at different depths.
  const pane=M(0xdcedfa,.17,{transparent:true,opacity:.15,depthWrite:false});
  const sky=c.tex(768,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,day>.25?"#72b0e6":"#142243");
    grad.addColorStop(.72,day>.25?"#f7f7e8":"#545779");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){
      g.fillStyle=(day>.25?["#9ebcbd","#86aba1","#6d9780","#617d59"]:["#37445a","#2e4055","#1e3141","#142737"])[j];
      for(let i=0;i<w;i++)g.fillRect(i,129+j*12+18*Math.sin(i*.019+j)+6*Math.cos(i*.029)+rand()*4,1,h);
    }
  });
  const horizon=unlit(sky);
  P(158,54,horizon,0,8,71,{ry:pi});
  for(const s of sides)P(75,54,horizon,77*s,8,34,{ry:-s*pi/2});
  const outside=col=>M(new TH.Color(col).multiplyScalar(.118+.88*day).getHex(),.76);
  const slab=outside(0x9e9c90),lawn=outside(0x759453);
  P(156,67,lawn,0,-1.68,39.5,{rx:-pi/2});
  P(82,28,slab,0,-.76,21,{rx:-pi/2});
  B(W,.34,3.2,cream,X,-.174,8.22);
  for(let i=0;i<5;i++)B(W,.154,.34,slab,X,-.082-.15*i,9.93+.34*i);
  B(W,.32,3.58,cream,X,H-.02,8.3);
  // Simplified elevations of 60 and 24, located from the campus map.
  const concrete=outside(0xd7d6ce),glass=outside(0x536c7f);
  for(const [x,z,ry,w,h] of [[-22.2,39.5,-.395,21.8,20.3],[-28.79,82.8,1.176,85,20.3],[35.1,12.8,pi/2,34,18.6]]){
    const to=c.group(x,-1.72,z,ry);
    B(w,h,.4,concrete,0,h/2,0,{to});
    for(let f=0;f<5;f++)B(w-.3,2,.46,glass,0,h*(f+.49)/5,0,{to});
    const n=Math.round(w/2.5);
    for(let i=0;i<=n;i++)B(.25,h,.64,concrete,w*(i/n-.5),h/2,0,{to});
  }
  const leaves=unlit(null,new TH.Color().setScalar(.12+.82*day));leaves.alphaTest=.44;leaves.side=TH.DoubleSide;
  const trunks=outside(0x64513d),grove=new TH.InstancedMesh(new TH.PlaneGeometry(),leaves,17);
  grove.visible=false;
  leaves.map=new TH.TextureLoader().load("tex/gate-zelkova.webp",()=>{grove.visible=true;})||null;
  if(leaves.map)leaves.map.colorSpace=TH.SRGBColorSpace;
  for(let j=0;j<grove.count;j++){
    const x=-36+j*4.4+rand()*2,z=16+rand()*6+Math.abs(x)*.24,size=5+rand()*4;
    B(.23,4,.23,trunks,x,1,z);
    const m=new TH.Matrix4().makeRotationY(pi+(rand()-.5)*.4);
    grove.setMatrixAt(j,m.scale(new TH.Vector3(size*.92,size,1)).setPosition(x,2.85,z));
  }
  scene.add(grove);
  B(W,.39,.1,cream,X,.195,z1);
  B(W,.14,.21,trim,X,.39,z1-.045);
  P(W,3,pane,X,1.92,z1,{ry:pi});
  for(let i=0;i<22;i++)B(.082,H,.135,ink,-22.6+i*1.7,H*.5,z1);
  for(const y of [.403,2.47,3.32])B(W,.073,.132,ink,X,y,z1);
  for(const s of sides)B(.12,H,3.4,cream,s<0?x0:x1,H*.5,8.38);
  // One bent seat with a pale shell, a handhold and a dark steel frame.
  // Use vertex colours to keep all the chairs in one call, also on phones.
  function chairGeometry(){
    const pos=[],rgb=[],index=[],tint=new TH.Color();
    function face(color,a,b,d,e){
      const k=pos.length/3;tint.set(color);pos.push(...a,...b,...d,...e);
      for(let j=0;j<4;j++)rgb.push(tint.r,tint.g,tint.b);
      index.push(k,k+1,k+2,k,k+2,k+3);
    }
    function band(color,r,s){
      for(let i=0;i<4;i++)face(color,r[i],r[(i+1)%4],s[(i+1)%4],s[i]);
    }
    const rect=(x,y,z,w,d)=>[[x-w,y,z-d],[x+w,y,z-d],[x+w,y,z+d],[x-w,y,z+d]];
    const body=0xc8d4bd,rim=0x95b5a8,frame=0x58676b,light=0xdee0cf;
    const lower=rect(0,.422,0,.194,.184),upper=rect(0,.457,0,.213,.203);
    face(body,...upper);face(rim,...lower);band(rim,lower,upper);
    for(const a of sides){
      for(const b of sides){
        band(frame,rect(a*.18,0,b*.18,.012,.012),rect(a*.154,.426,b*.156,.013,.013));
      }
      const l=[a*.188,.463,.17],m=[a*.211,.607,.2],n=[a*.211,.808,.239];
      const tail=[a*.157,.463,.17],inner=[a*.172,.607,.2];
      face(rim,l,tail,inner,m);
      face(body,[0,.607,.222],m,n,[0,.806,.259]);
      face(light,[0,.806,.259],n,[a*.19,.845,.243],[0,.856,.263]);
      face(rim,m,[a*.211,.607,.22],[a*.211,.808,.259],n);
    }
    const geo=new TH.BufferGeometry();
    geo.setAttribute("position",new TH.Float32BufferAttribute(pos,3));
    geo.setAttribute("color",new TH.Float32BufferAttribute(rgb,3));
    geo.setIndex(index);geo.computeVertexNormals();return geo;
  }
  const seats=new TH.InstancedMesh(chairGeometry(),M(0xffffff,.67,{vertexColors:true,side:TH.DoubleSide}),chairs.length);
  seats.name="student-center-dining-seats";
  const m=new TH.Matrix4();
  for(const [i,[x,z,ry]] of chairs.entries()){
    m.makeRotationY(ry+(rand()-.5)*.073);seats.setMatrixAt(i,m.setPosition(x,0,z));
  }
  scene.add(seats);
  for(const {x,z,length:w,turned} of tables){
    const o={to:c.group(x,0,z,turned?pi/2:0)};
    B(w,.045,.77,wood,0,.728,0,o);
    B(w-.006,.019,.763,porcelain,0,.76,0,o);
    B(w-.15,.059,.49,ink,0,.678,0,o);
    for(const s of sides){
      for(const b of sides)B(.047,.66,.046,trim,s*(w/2-.103),.33,b*.291,o);
      B(.047,.064,.57,trim,s*(w/2-.103),.039,0,o);
    }
    B(.19,.11,.129,cream,0,.825,0,o);
    B(.107,.033,.011,porcelain,0,.896,0,o);
    const depth=.81;
    const dx=turned?depth:w/2,dz=turned?w/2:depth;
    c.solid(x-dx,x+dx,z-dz,z+dz);
  }
  // Frosted dividers beside the X8 service aisle, in the gaps between posts.
  for(const z of [-14.7,-7.3]){
    const run=z< -10?7.4:6.2;
    B(.068,1.16,run,porcelain,-12.4,.58,z);
    B(.078,.48,run,mint,-12.4,1.39,z);
    for(const i of sides)B(.09,1.65,.076,trim,-12.4,.825,z+i*(run*.5-.04));
    c.partition(-12.45,-12.35,z-run/2,z+run/2);
  }
  // Service line, tile backsplash, pass-through, rail, inset counter and queue signs.
  B(13.34,.88,1.1,wood,0,.44,-4.44);
  B(13.55,.095,1.2,cream,0,.925,-4.44);
  B(13.37,.11,.06,ink,0,.062,-3.875);
  for(let i=-37;i<=37;i++)B(.045,.74,.05,wood,i*.177,.49,-3.87);
  B(13.26,.025,.045,lit,0,.855,-3.846);
  B(13.36,.8,.6,metal,0,.4,-6.1);
  B(13.45,.085,.67,cream,0,.84,-6.1);
  B(13.82,.79,1.77,tile,0,2.99,-4.94);
  B(13.88,.078,1.79,wood,0,2.565,-4.94);
  B(13.6,.038,.07,lit,0,2.507,-4.12);
  for(const x of [-6.73,-3.38,0,3.38,6.73]){
    B(.105,2.56,.105,ink,x,1.28,-4.24);
    B(.18,H,.5,wood,x,H/2,-5.42);
  }
  c.partition(-6.82,6.8,-6.54,-3.84);
  c.host({key:"cafeteria",role:"staff",top:"#ece3ce",x:-4.33,z:-5.33,dir:.16,tx:-3.37,tz:counter,
    name:L("배식대에 물어보기","Ask the cafeteria staff"),
    lines:[L("식판은 1번에 있어요. 비빔밥과 김밥 중에 골라 주세요.","Grab a tray at counter 1, then choose bibimbap or gimbap."),
      L("오늘은 63번 자리가 비었어요. 다 드시면 오른쪽 끝에 반납해 주세요.","Table 63 is free today. Please return your tray at the far right.")]});
  const labels=["TRAYS","BIBIMBAP","GIMBAP","TRAY RETURN"];
  for(const [i,x] of stations.entries()){
    const map=c.tex(512,112,g=>{
      g.fillStyle="#133f39";g.fillRect(0,0,512,112);g.fillStyle="#f8b961";g.font="bold 64px sans-serif";g.fillText("0"+(i+1),26,78);
      g.fillRect(130,21,2,70);g.fillStyle="#fff4e0";g.font="bold 46px sans-serif";g.fillText(en()?labels[i]:names[i],158,63,345);
      g.font="bold 19px sans-serif";g.fillStyle="#dfdfc6";g.fillText(en()?"GWANAK    /    63":labels[i],161,92);
    });
    P(3.22,.70,unlit(map),x,3,-4.045);
    B(1.84,.115,.48,metal,x,1.98,-5.94);
    for(let i=-2;i<=2;i++){
      C(.14,.1,.17,ceramic,x+i*.325,2.12,-5.91);
      C(.112,.092,.17,metal,x+i*.325,.98,-6.08);
    }
  }
  for(const x of [-1.68,1.68]){
    for(let i=-2;i<=2;i++){
      B(.5,.065,.54,metal,x+i*.575,1,-4.64);
      B(.468,.018,.505,[tile,clay,cream,clay,tile][i+2],x+i*.575,1.038,-4.64);
    }
    B(3.02,.04,.51,metal,x,1.575,-4.64);
    B(2.96,.036,.05,lit,x,1.553,-4.45);
    for(const d of [-1,1])B(.052,.63,.054,metal,x+d*1.45,1.27,-4.47);
    P(2.88,.43,pane,x,1.338,-4.36,{rx:.11});
  }
  const tray=M(0x4b6460,.34),black=M(0x20271b,.24),egg=M(0xffad20,.3),green=M(0x609b3e,.44),red=M(0xcf4627,.34);
  for(const x of [-5.5,-4.76,5.05])for(let i=0;i<7;i++)B(.57,.026,.355,tray,x,1+.032*i,-4.23);
  for(const x of [-4.1,4.1]){
    C(.104,.09,.23,metal,x,1.09,-4.16);
    for(let n=0;n<12;n++)C(.007,.007,.29,wood,x+.065*Math.cos(n),1.23,-4.16+.065*Math.sin(n),{rz:.12*Math.cos(n)});
  }
  const creamRice=M(0xfaf0dd,.84);
  function meal(x,y,z,choice){
    const group=c.group(x,y,z),o={to:group,seg:18};
    B(.57,.015,.012,tray,0,.018,-.17,o);
    B(.57,.015,.012,tray,0,.018,.17,o);
    for(const i of [-1,1])B(.011,.017,.35,tray,.281*i,.019,0,o);
    B(.57,.022,.355,tray,0,0,0,o);
    C(.141,.107,.069,ceramic,-.073,.043,.011,o);
    if(!choice){
      C(.124,.125,.023,creamRice,-.073,.079,.011,o);
      for(let i=0;i<30;i++){
        const t=2*pi*i/30;
        B(.05+rand()*.025,.014,.015,[red,green,egg,black,green,red][Math.floor(i/5)],-.073+Math.cos(t)*.085,.098+rand()*.007,.011+Math.sin(t)*.085,{to:group,ry:-t+rand()*.36});
      }
      C(.061,.066,.014,ceramic,-.073,.109,.011,o);
      C(.028,.03,.019,egg,-.074,.124,.011,o);
    }else{
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const X=-.073+i*.065,Z=.011+j*.065;
        C(.032,.032,.04,black,X,.095,Z,o);
        C(.028,.028,.003,creamRice,X,.116,Z,o);
        C(.016,.016,.003,i===1?green:egg,X,.118,Z,o);
        B(.011,.003,.013,red,X+.006,.12,Z,o);
      }
    }
    for(const j of [-1,1]){
      C(.071,.053,.065,cream,.161,.044,j*.079,o);
      C(.063,.06,.008,j>0?clay:red,.161,.075,j*.079,o);
    }
    for(let i=0;i<17;i++)B(.014,.009,.012,[creamRice,green,black][i%3],.122+rand()*.076,.08,.046+rand()*.065,{to:group,ry:i});
    for(let i=0;i<10;i++)B(.023,.015,.016,[egg,red,clay][i%3],.126+rand()*.068,.08,-.115+rand()*.067,{to:group,ry:i});
    for(const i of [0,1])B(.007,.009,.23,metal,.247+i*.014,.018,0,o);
    return group;
  }

  // A complete serving is a single draw even while visibility changes.
  const dishMat=M(0xffffff,.49,{vertexColors:true});
  function combine(g){
    const positions=[],colors=[],normals=[],indices=[];
    g.children.forEach(m=>{
      m.updateMatrix();
      const geom=m.geometry.clone().applyMatrix4(m.matrix),p=geom.attributes.position,n=geom.attributes.normal;
      const start=positions.length/3,rgb=m.material.color;
      for(const index of geom.index.array)indices.push(start+index);
      for(let i=0;i<p.count;i++){
        positions.push(p.getX(i),p.getY(i),p.getZ(i));
        normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(rgb.r,rgb.g,rgb.b);
      }
      geom.dispose();
    });
    g.clear();
    const geo=new TH.BufferGeometry();
    for(const [name,data] of [["position",positions],["normal",normals],["color",colors]])
      geo.setAttribute(name,new TH.Float32BufferAttribute(data,3));
    geo.setIndex(indices);
    c.add(new TH.Mesh(geo,dishMat),0,0,0,{to:g});
    return g;
  }
  combine(meal(-1.68,.987,-4.084,0));combine(meal(1.68,.987,-4.084,1));
  const courses=[combine(meal(-.226,.782,seatZ,0)),combine(meal(-.226,.782,seatZ,1))];
  for(const group of courses){group.userData.live=true;group.visible=false;}
  const mast=c.tex(512,96,g=>{
    g.fillStyle="#133f39";g.fillRect(0,0,512,96);
    g.font="900 71px sans-serif";g.fillStyle="#ffbc61";g.fillText("63",20,75);
    g.fillStyle="#fff4dd";g.font="bold 47px sans-serif";g.fillText(en()?"STUDENT CENTER":L("학생회관 식당","Student Center Cafeteria"),135,67,352);
  });
  B(4.74,.85,.15,wood,10.7,2.42,-3.81);
  P(4.6,.782,unlit(mast),10.7,2.42,-3.72);
  const mural=c.tex(512,256,(g,w,h)=>{
    g.fillStyle="#efd7ae";g.fillRect(0,0,w,h);g.fillStyle="#df6c39";
    g.beginPath();g.arc(156,94,61,0,pi*2);g.fill();
    ["#e3a766","#439180","#24665d","#103c37"].forEach((col,j)=>{
      g.fillStyle=col;g.beginPath();g.moveTo(0,h);
      for(let i=0;i<=w;i+=4)g.lineTo(i,113+34*j+Math.sin(i*.02+j*3.3)*33+Math.cos(i*.039+j)*14+rand()*3);
      g.lineTo(w,h);g.closePath();g.fill();
    });
    g.fillStyle="#fff5db";g.font="bold 22px sans-serif";g.fillText("G W A N A K     /     6 3",25,228);
  });
  const print=unlit(mural);
  for(const x of [-9.88,-15.68,-21.41]){
    B(4.22,1.65,.095,wood,x,1.92,z0+.06);
    P(4.12,1.55,print,x,1.92,z0+.12);
  }
  // A blue band acknowledges the student meal fund. No donor names.
  const band=c.tex(1024,128,(g,w,h)=>{
    g.fillStyle="#2187b1";g.fillRect(0,0,w,h);
    for(let l=0;l<2;l++)for(let j=0;j<5;j++)for(let i=0;i<8;i++){
      g.fillStyle="rgba(219,247,247,"+(.28+rand()*.46)+")";
      g.fillRect(18+646*l+43*i,14+j*22,32,2);
    }
    g.font="bold 44px sans-serif";g.fillStyle="#fff";
    g.textAlign="center";g.fillText(en()?"1,000 WON MEALS":L("천원의 식사","1,000 won meals"),w*.5,81,286);
  });
  P(6.15,.77,unlit(band),10.7,1.36,-3.846);
  const out=c.tex(256,64,g=>{
    g.fillStyle="#176559";g.fillRect(0,0,256,64);g.fillStyle="#fffbef";g.font="700 37px sans-serif";g.fillText("↓    E X I T",24,46);
  });
  for(const s of sides){
    B(.1,2.54,1.27,tile,x0+.056,1.27,-1.7+s*.65);
    B(.08,1.68,1.15,metal,x0+.09,1.49,-1.7+s*.65);
    B(.09,.56,.042,ink,x0+.169,1.09,-1.7+s*.165);
    for(let n=0;n<7;n++)B(.099,H,.083,wood,x0+.055,H*.5,-1.7+s*(1.42+n*.148));
  }
  P(1.06,.27,unlit(out),x0+.073,2.82,-1.7,{ry:pi/2});
  c.spot({id:"exit",x:x0+.42,z:-1.7,r:.63,n:L("밖으로 나가기","Go outside"),fn:()=>{Rooms.close();return false;}});
  for(let i=0;i<38;i++)B(.11,H,.056,wood,-6.79,H/2,-18.54+i*.173);
  B(.14,1.23,8.02,wood,-6.81,.615,-7.95);
  for(const z of [-15.24,-8.21]){
    B(.125,1.88,4.24,wood,-6.856,2.12,z);
    P(4.05,1.71,print,-6.931,2.12,z,{ry:-pi/2});
  }
  // Palm fronds share the same folded blade. Silhouette stays detailed on phones.
  const blade=new TH.BufferGeometry();
  blade.setAttribute("position",new TH.Float32BufferAttribute([0,0,0,-.087,.44,.17,0,.55,.17,.087,.44,.17,0,.65,.64],3));
  blade.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);blade.computeVertexNormals();
  const plant=M(0x386b35,.67,{side:TH.DoubleSide});
  for(const x of [-7.61,13.87]){
    C(.36,.265,.65,clay,x,.325,-3.28);
    C(.327,.327,.04,ink,x,.65,-3.28);
    for(let i=0;i<(low?12:20);i++){
      const leaf=new TH.Mesh(blade,plant);
      leaf.scale.setScalar(.7+rand()*.58);leaf.rotation.order="YXZ";
      c.add(leaf,x,.635,-3.28,{ry:i*2.41,rx:rand()*.99-.68,cast:false});
    }
    c.solid(x-.36,x+.36,-3.64,-2.92);
  }
  // The table number marks the player's seat. The selected meal and empty dishes
  // switch in place. The action chain is repeatable but never pays out currency.
  const reserved=c.tex(192,96,g=>{
    g.fillStyle="#e99e3f";g.fillRect(0,0,192,96);
    g.fillStyle="#152e2a";g.font="bold 72px sans-serif";g.fillText("63",45,75);
  });
  const badge=unlit(reserved);
  B(.045,.234,.385,wood,.163,.883,seatZ);
  P(.381,.197,badge,.136,.898,seatZ,{ry:-pi/2});
  P(.39,.197,badge,-.283,.668,seatZ-.395,{ry:pi});
  const empty=c.group(-.226,.782,seatZ);empty.visible=false;empty.userData.live=true;
  B(.57,.022,.355,tray,0,0,0,{to:empty});
  C(.14,.107,.069,ceramic,-.073,.043,.011,{to:empty});
  C(.117,.117,.01,cream,-.073,.078,.011,{to:empty});
  let held=false,choice=-1,done=false;
  const reminder=()=>done?L("오른쪽 04번에 식판을 반납해요","Return the dishes at counter 04 on the right"):
    choice>=0?L("배식대 맞은편 63번 자리에 음식이 나왔어요","Your meal is at table 63 across from the counter"):
    held?L("02번 비빔밥이나 03번 김밥을 골라요","Choose bibimbap at 02 or gimbap at 03"):
    L("왼쪽 01번에서 먼저 식판을 받아요","Get a tray from counter 01 on the left");
  for(const [i,x] of stations.entries())c.spot({id:ids[i],x,z:counter,r:1.19,
    pick:[x,1.74,-4.11,3.22,3.24,.6],n:names[i],fn(){
    if(i===0)held=true;
    if((i===1||i===2)&&held&&choice===-1){
      choice=i-1;courses[choice].visible=true;
    }
    if(i===3&&done){
      held=false;choice=-1;done=false;empty.visible=false;
      return L("잘 먹었습니다! 식판은 반납대에 포개 두었어요.","All done! You stacked your tray at the return station.");
    }
    return reminder();
  }});
  c.spot({id:"eat",x:aisle,z:seatZ,r:.95,pick:[-.17,.836,seatZ,.82,.52,.83],n:L("63번 자리에서 식사하기","Eat at table 63"),fn(){
    if(choice<0||done)return reminder();
    courses[choice].visible=false;empty.visible=true;done=true;
    return choice===0?L("고추장에 비빈 따뜻한 밥 한 그릇을 비웠어요. 04번에 식판을 반납해요.","You finished a warm bowl of bibimbap. Return your tray at 04."):
      L("김밥과 따뜻한 국물로 한 끼를 마쳤어요. 04번에 식판을 반납해요.","Gimbap and hot soup hit the spot. Return your tray at 04.");
  }});
}
})();
