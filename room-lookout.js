/* 75-1. Public floor uses from SNU Co-op's dining and convenience store
   directories. Compressed rooms, two lift doors, tasting trail and menus
   are fictional. Food choices are local to a visit, never campus purchases. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-lookout"])return;
const {L}=PlayKit,pi=Math.PI,off={cast:false},sides=[-1,1];
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const stops=[
  ["gw-lookout",L("3층 제3식당","3F Cafeteria"),L("배식대","Counter"),L("돼지국밥","Pork soup"),L("뚝배기 불고기","Bulgogi")],
  ["gw-foodcourt",L("4층 푸드코트","4F Food Court"),L("편의점","Store"),L("딸기우유","Strawberry milk"),L("바나나우유","Banana milk")],
  ["gw-duremidam",L("5층 두레미담","5F Duremidam"),L("다과상","Tea bar"),L("녹차","Green tea"),L("오미자차","Omija tea")]
];
const view=L("창가 자리","Window seat"),exit=L("출구","Exit");
for(const [level,[id,n,counter]] of stops.entries()){
  const destinations=stops.filter(a=>a[0]!==id);
  const walk=(id,n,pitch=0,yaw=0)=>({id,walk:id,n,pitch,yaw});
  Rooms.register(id,{
    n,icon:"🍱",dong:"75-1",floor:3+level,first:true,batch:true,h:4,far:240,
    sub:L("왼쪽에서 고르고 오른쪽 창가에서 맛보세요","Pick on the left, taste by the right window"),
    bounds:{x0:-9,x1:9,z0:-7,z1:7},spawn:{x:0,z:4.18,cam:0,pitch:.045},
    liftSpawn:{x:-3.18,z:4.83,cam:-.37,pitch:.06},
    cams:[walk("pick",counter,-.048),walk("taste",view,.39),
      ...destinations.map((d,i)=>walk("lift"+i,d[1],-.12,pi)),walk("exit",exit,-.15,pi)],
    build(c){build(c,level,destinations);}
  });
}

function build(c,level,destinations){
  const {TH:T,low,box:B,cyl:C,panel:P,mat:M,tex,solid,spot,visitData:data}=c;
  const store=level===1,tea=level===2,[id,title,counter,one,two]=stops[level];
  const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
  const oak=M(0xffffff,.5,{map:tex(256,128,(g,w,h)=>{
    g.fillStyle=tea?"#ab6039":"#deae74";g.fillRect(0,0,w,h);
    for(let i=0;i<1200;i++){
      g.fillStyle=i%2?"#56261218":"#fff1c831";
      g.fillRect(i*79%353-93,(i*73.4)%h,24+i%91,.7);
    }
  })});
  const frame=M(tea?0x512d24:0x1b3539),paper=M(0xfff6dc),brass=M(0xd2a557,.32,{metalness:.33});
  const accent=M([0x20766d,0xac4230,0x834434][level]),light=flat(0xffe6b6),black=M(0x2d2528);
  const floor=tex(1024,768,(g,w,h)=>{
    g.scale(w/18,h/14);g.translate(9,7);
    g.fillStyle=tea?"#8e5836":"#aca698";g.fillRect(-9,-7,18,14);
    const d=tea?.27:.82,a=tea?2.4:.82;
    for(let j=0;j*d<14;j++)for(let i=-1;i*a<18;i++){
      g.fillStyle=tea?["#c28b57","#c88f5e","#cc9964"][(i+2+j*5)%3]:store?"#ddd3bc":"#c5cec7";
      g.fillRect(i*a-9+(tea?j%3*.8:0),j*d-7,a-.011,d-.009);
    }
    for(const [x,z,r,s] of [[-5,-1.7,4.5,1.9],[4,-4.54,2.3,1.67],[5,1.9,3.1,1.8],[-5,2.64,2.7,1.35]]){
      g.save();g.translate(x,z);g.scale(r,s);
      const grad=g.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,"#301a12ab");grad.addColorStop(1,"#301a1200");
      g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
    }
  });
  c.shell({floor:M(0xffffff,.62,{map:floor}),wall:tea?0xe3c896:0xf0ece0,ceil:tea?0xc99563:0xefe8d6,
    openFront:true,lights:[],amb:1.48,ground:0xe0cdc0});
  vista(c,level,flat,frame,oak);
  function sign(text,x,y,z,w,back=false){
    const map=tex(512,104,(g,w,h)=>{
      g.fillStyle=["#104942","#872c22","#4e2924"][level];g.fillRect(0,0,w,h);
      g.fillStyle="#ffc97c";g.fillRect(0,0,w,5);
      g.fillStyle="#fff6da";g.textAlign="center";g.font="bold 62px sans-serif";g.fillText(tr(text),256,76,w-34);
    });
    P(w,w*104/512,flat(0xffffff,map),x,y,z,{ry:back?pi:0});
  }
  for(const x of [-5,0,5]){
    const k=x<0?0:1,d=destinations[k],name=x?d[1]:exit;
    B(2.37,3,.23,frame,x,1.5,6.79);
    for(const s of sides){
      B(1.05,2.49,.07,x?brass:accent,x+s*.546,1.26,6.64);
      B(.034,.58,.065,light,x+s*.12,1.19,6.565);
    }
    sign(name,x,2.735,6.59,2.02,true);sign(x?(stops.indexOf(d)+3)+"F":exit,x,1.87,6.56,1.03,true);
    solid(x-1.2,x+1.2,6.52,7);
    spot({id:x?"lift"+k:"exit",n:name,x,z:5.29,pick:[x,1.5,6.74,2.32,3,.37],r:x?.64:.44,fn(){
      if(x)IndoorAccess.goFloor(id,d[0]);else Rooms.close();
      return false;
    }});
  }
  for(const x of [-5,0,5])for(const z of [-4.6,.25,4.65]){
    if(tea){
      if(x===0)B(18,.23,.21,frame,0,3.86,z,off);
      C(.02,.02,.57,frame,x,3.58,z,off);
      C(.24,.32,.49,light,x,3.16,z,{seg:16,cast:false});
      for(const y of [2.92,3.39])C(.29,.29,.046,frame,x,y,z,off);
    }else{
      B(2.58,.09,.45,frame,x,3.89,z,off);B(2.46,.035,.36,light,x,3.82,z,off);
    }
  }
  if(tea){
    // Walk through open lattice doors, with an unobstructed path to the table.
    for(const [x,w] of [[2,1.56],[7.07,3.86]]){
      c.partition(x-w/2,x+w/2,-1.17,-.97);
      B(w,3.68,.1,paper,x,1.84,-1.07);
      for(let i=0;i<=Math.round(w/.3);i++)B(.044,3.76,.17,frame,x-w/2+w*i/Math.round(w/.3),1.88,-1.07);
      for(let i=0;i<8;i++)B(w,.044,.19,frame,x,.28+i*.46,-1.07);
    }
    B(7.8,.91,.2,frame,5.1,3.34,-1.07);
    sign(view,3.97,3.32,-.95,2.05);
    B(.13,3.86,5.88,paper,1.24,1.93,-4.04);
    c.partition(1.16,1.32,-7,-1.08);
    for(let i=0;i<15;i++)B(.21,3.87,.064,frame,1.24,1.94,-1.22-i*.39);
  }else{
    B(2.45,.56,.1,frame,4,3.14,-3.91);
    sign(view,4,3.14,-3.84,2.34);
    for(const x of [3.19,4.81])C(.014,.014,.59,frame,x,3.7,-3.9,off);
  }
  function table(x,z,round=false){
    if(round){
      C(1,1,.094,oak,x,.781,z,{seg:28});C(.09,.15,.75,frame,x,.37,z);C(.54,.57,.08,frame,x,.045,z);
    }else{
      B(2.38,.106,1.03,oak,x,.78,z);
      for(const a of sides)for(const b of sides)B(.09,.75,.09,frame,x+a*1.06,.375,z+b*.4);
    }
    for(const s of sides){
      const dx=x+s*(round?1.13:1.33);
      B(.52,.1,.56,tea?accent:oak,dx,.46,z);
      B(.07,.6,.55,accent,dx+s*.24,.76,z);
      for(const a of sides)B(.35,.426,.054,frame,dx,.213,z+a*.21);
    }
    if(z>0||x>6){
      B(.29,.164,.192,frame,x,.91,z,off);
      B(.158,.102,.032,paper,x,1.035,z,{rz:.18,cast:false});
      for(const s of sides){
        C(.079,.067,.18,paper,x+s*.269,.92,z,off);
        C(.062,.062,.006,brass,x+s*.269,1.014,z,off);
      }
    }
    solid(x-1.62,x+1.62,z-(round?1.03:.57),z+(round?1.03:.57));
  }
  table(4,-4.56);table(5,1.91,store);
  if(!tea)table(7.3,-4.56);
  if(!store)table(-5,2.64);
  const choices=[one,two],key="dish"+level;
  data[key]??=-1;data.stamps??=0;
  const choice=()=>data[key];
  const selected=()=>tr(choices[choice()]);
  const red=M(0xc04430),green=M(0x53814c),yellow=M(0xffc04c);
  const flavors=store?[M(0xff91a6),yellow]:tea?[green,red]:[M(0xd9b885),M(0x794223)];
  // The pick-up station is different on each floor.
  sign(title,-5,3.12,-2,4.12);
  B(4.21,.94,.13,frame,-5,3.12,-2.08);
  for(const x of [-6.72,-3.28])C(.025,.025,.49,frame,x,3.77,-2,off);
  B(5.62,.95,1.12,accent,-5,.48,-1.69);
  B(5.76,.09,1.17,oak,-5,.996,-1.69);
  for(let j=0;j<24;j++)B(.035,.83,.046,brass,-7.68+j*.23,.485,-1.11,off);
  solid(-7.91,-2.09,-2.32,-1.05);
  // East wall. Two food court hatches, or a timber-lined dining alcove.
  if(store){
    for(const [j,name] of [L("국수","Noodles"),L("덮밥","Rice bowls")].entries()){
      const z=-.85+j*3.84;
      B(.16,3.16,3.8,frame,8.875,1.58,z);
      B(.73,1,3.73,j?accent:oak,8.57,.5,z);
      B(.91,.1,3.79,paper,8.5,1.02,z);
      B(.39,.12,3.74,light,8.54,2.39,z);
      B(.34,.73,3.75,j?oak:accent,8.69,2.8,z);
      const menu=tex(512,96,(g,w,h)=>{
        g.fillStyle=j?"#204b4a":"#8a2e1c";g.fillRect(0,0,w,h);
        g.font="bold 57px sans-serif";g.fillStyle="#fff2bf";g.textAlign="center";
        g.fillText("0"+(j+1)+"   "+tr(name),256,67,470);
      });
      P(3.58,.67,flat(0xffffff,menu),8.49,2.8,z,{ry:-pi/2});
      for(let k=0;k<4;k++){
        C(.224,.138,.15,paper,8.38,1.15,z-.93+k*.62,off);
        C(.201,.201,.02,j?red:yellow,8.38,1.23,z-.93+k*.62,off);
      }
    }
    solid(8.04,9,-2.76,4.93);
  }else{
    B(.09,1.12,13.9,frame,8.94,.56,0,off);
    for(let i=0;i<36;i++)B(.15,tea?3.98:1.16,.07,oak,8.87,tea?2:.58,-6.75+i*.385,off);
    for(const z of [-3.65,.3,4.25]){
      B(.15,1.49,1.56,frame,8.77,2.19,z,off);
      B(.17,1.37,1.44,paper,8.75,2.19,z,off);
      C(.39,.39,.043,accent,8.63,2.34,z,{rz:pi/2,seg:28,cast:false});
      for(const s of sides)B(.052,.32,.94,brass,8.588,1.91,z+s*.15,{rx:s*.36,cast:false});
    }
  }
  if(store){
    // A pair of refrigerated displays and a free-standing convenience aisle.
    for(const [x,z] of [[-5,-1.72],[-5,2.7]]){
      B(4.54,1.43,.4,frame,x,z<0?1.75:.72,z-.22);
      const base=z<0?1.06:.09;
      for(let row=0;row<3;row++){
        const y=base+row*.44;
        B(4.55,.05,.6,paper,x,y,z,off);
        for(let j=0;j<15;j++){
          const u=x-2.05+.29*j;
          if(z<0){
            C(.106,.1,.248,flavors[j<8?0:1],u,y+.16,z+.15,off);
            C(.062,.105,.071,paper,u,y+.32,z+.15,off);
          }else B(.22,.34,.24,[red,yellow,green,paper][(row+j)%4],u,y+.2,z+.14,off);
        }
      }
    }
    solid(-7.34,-2.66,2.2,3.06);
  }else if(tea){
    for(let i=0;i<3;i++)B(4.41,.064,.39,frame,-5,1.34+i*.54,-2.98);
    for(let i=0;i<8;i++){
      const x=-6.8+i*.51;
      C(.12,.18,.33,i%2?frame:green,x,1.54,-2.98);
      C(.14,.14,.055,brass,x,1.73,-2.98);
      C(.18,.09,.18,paper,x,2,-2.98);
    }
    solid(-7.28,-2.72,-3.23,-2.74);
    for(const x of [-5.98,-4.02]){
      C(.23,.3,.37,black,x,1.23,-1.59);
      C(.09,.27,.09,brass,x,1.45,-1.59);
      C(.055,.096,.33,black,x+.3,1.29,-1.59,{rz:-.87});
      c.add(new T.Mesh(new T.TorusGeometry(.21,.029,7,20),brass),x,1.48,-1.59,off);
    }
  }else{
    for(const x of [-7.6,-2.4])B(.065,1.51,.065,frame,x,1.78,-1.68);
    B(5.65,.12,1.07,frame,-5,2.51,-1.68);
    B(5.41,.045,.76,light,-5,2.42,-1.68);
    for(let i=0;i<7;i++){
      const x=-7.19+i*.73;
      C(.314,.26,.25,black,x,1.17,-1.67);
      C(.279,.279,.025,[red,green,yellow,paper][i%4],x,1.298,-1.67,off);
    }
    for(const x of [-6.3,-3.7]){
      B(2.37,.98,.9,frame,x,.49,-4.52);
      for(let i=0;i<5;i++)for(let j=0;j<7;j++)C(.18,.168,.064,paper,x-.83+i*.41,1+j*.071,-4.48,off);
      solid(x-1.21,x+1.21,-5,-4.04);
    }
  }
  // Both rows must fit a portrait viewport at the guided stopping point.
  const board=tex(512,448,()=>{}),g=board.image.getContext("2d");
  B(.945,.84,.075,frame,-5,1.67,-1.089);
  B(.085,.3,.07,brass,-5,1.15,-1.11);
  P(.9,.79,flat(0xffffff,board),-5,1.67,-1.042);
  function update(){
    g.fillStyle="#172e30";g.fillRect(0,0,512,448);
    g.textAlign="center";g.fillStyle="#ffe1a5";g.font="bold 61px sans-serif";g.fillText(tr(counter),256,86,450);
    choices.forEach((name,i)=>{
      g.fillStyle=choice()===i?"#ffd182":"#344d50";g.fillRect(18,123+159*i,476,145);
      g.fillStyle=choice()===i?"#231d18":"white";g.font="bold 60px sans-serif";g.fillText(tr(name),256,216+159*i,438);
    });
    board.needsUpdate=true;
  }
  update();
  const dish=c.group(4,.836,-4.46);dish.userData.live=true;
  const o={to:dish,seg:24,cast:false};
  B(1.08,.042,.69,frame,0,.025,0,o);
  C(.195,.134,.15,paper,.242,.128,0,o);
  C(.179,.179,.02,tea?yellow:paper,.242,.202,0,o);
  const r=store?.094:tea?.119:.215;
  const fill=C(r,r,store?.34:.02,flavors[0],-.188,store?.225:.226,0,o);
  if(store){
    C(.058,r,.072,paper,-.188,.422,0,o);
    C(.065,.065,.036,red,-.188,.476,0,o);
    B(.118,.127,.013,paper,-.188,.23,.087,o);
  }else{
    C(r+.019,r*.74,.17,tea?paper:black,-.188,.138,0,o);
    for(const s of sides)B(.426,.016,.014,brass,.163,.063,.247+s*.023,o);
    if(!tea)for(let j=0;j<7;j++)B(.065,.033,.05,j%2?green:red,-.188+.115*Math.sin(j),.244,.115*Math.cos(j),{...o,ry:j});
  }
  // Soft steam uses one small reusable cutout, not a particle emitter.
  if(!store){
    const steam=flat(0xffffff,tex(96,128,g=>{
      for(let i=0;i<30;i++){
        const x=48+17*Math.sin(i*.31),y=125-3.6*i;
        const grad=g.createRadialGradient(x,y,0,x,y,20);
        grad.addColorStop(0,"#fffaf16e");grad.addColorStop(1,"#fffaf100");
        g.fillStyle=grad;g.fillRect(x-20,y-20,40,40);
      }
    }));
    steam.transparent=true;steam.depthWrite=false;
    const vapor=P(.15,.27,steam,-.188,.401,0,o);
    c.anim(t=>{
      if(!dish.visible)return;
      vapor.position.x=-.188+.025*Math.sin(3*t);
      vapor.position.y=.4+.029*Math.cos(3*t);
      steam.opacity=.26+.132*Math.cos(3*t);
    });
  }
  function plate(){
    dish.visible=choice()>=0;
    if(dish.visible)fill.material=flavors[choice()];
  }
  plate();
  const stamp=tex(512,128,()=>{}),ctx=stamp.image.getContext("2d");
  B(.93,.256,.07,frame,4,1.37,-4.981);
  for(const s of sides)B(.034,.42,.04,brass,4+s*.387,1.045,-4.986);
  P(.883,.22,flat(0xffffff,stamp),4,1.37,-4.94);
  function mark(){
    ctx.fillStyle="#f7eac8";ctx.fillRect(0,0,512,128);
    ctx.textAlign="center";ctx.font="bold 59px sans-serif";
    for(let i=0;i<3;i++){
      const x=91+i*165;
      ctx.fillStyle=data.stamps&(1<<i)?"#a43722":"#a8997c";ctx.fillRect(x-71,10,142,108);
      ctx.fillStyle="#fff7ec";ctx.fillText(i+3+"F",x,84);
    }
    stamp.needsUpdate=true;
  }
  mark();
  spot({id:"pick",pick:[-5,1.6,-1.11,.97,1,.19],x:-5,z:.46,r:.93,n:L("메뉴 고르기","Choose an item"),fn(){
    data[key]=(choice()+1)%2;plate();update();
    return selected()+"  /  "+tr(L("오른쪽 창가에 차렸어요","Served by the window on the right"));
  }});
  spot({id:"taste",pick:[4,1.09,-4.56,2.39,.85,1.04],x:4,z:-2.91,r:.85,n:L("맛보고 도장 찍기","Taste and stamp"),fn(){
    if(choice()<0)return L("왼쪽에서 먼저 메뉴를 골라 주세요.","Choose something on the left first.");
    data.stamps|=1<<level;mark();
    if(data.stamps===7)return L("전망대 세 층을 다 맛봤어요!","You tasted all three floors!");
    return selected()+"  /  "+tr(L("이번 방문 도장","Stamps this visit"))+" "+[1,2,4].filter(b=>b&data.stamps).length+"/3";
  }});
  c.host({x:-1.64,z:-1.99,dir:.39,key:id,role:"student",top:["#286d63","#ab412b","#635244"][level],
    name:L("식당 안내 듣기","Ask about dining"),
    lines:[L("층마다 창가에서 맛보면 도장이 하나씩 찍혀요.","Taste at each window seat to stamp your card."),
      [L("배식대에서 또 누르면 다른 뚝배기로 바꿀 수 있어요.","Press again at the counter to switch bowls."),
       L("편의점에서 우유를 고르면 디저트도 따라와요.","Pick a milk at the store and get a dessert too."),
       L("나무 살문 사이로 들어가면 차를 마실 자리가 보여요.","Go through the lattice doors to find your tea table.")][level]]});
  solid(-1.87,-1.41,-2.22,-1.76);
}

// A real gap in the front wall gives the trees, nearby blocks and ridgeline
// different parallax. X, Z offsets and heights from campus.json (75-1 centre).
// Terrain falloff, planting, distant hills and facades are approximations.
function vista(c,level,flat,frame,oak){
  const {TH:T,low,tex,box:B,panel:P,mat:M,scene}=c;
  let seed=751;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sky=flat(0xffffff,tex(1024,512,(g,w,h)=>{
    const grad=g.createLinearGradient(0,48,0,264);
    grad.addColorStop(0,"#4799d9");grad.addColorStop(1,"#fff7dc");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){
      g.fillStyle=["#98b5c4","#7796a2","#4b7069","#294f43"][j];
      g.beginPath();g.moveTo(0,h);
      for(let i=0;i<=w;i++)g.lineTo(i,207+j*21+17*Math.cos(i*.025+j)+7*Math.sin(i*.09-j)+rnd()*(2+j*4));
      g.lineTo(w,h);g.fill();
    }
  }));
  sky.side=T.BackSide;
  c.add(new T.Mesh(new T.CylinderGeometry(188,188,305,64,1,true),sky),0,0,0,off);
  const facade=M(0xffffff,.82,{map:tex(128,96,(g,w,h)=>{
    g.fillStyle="#ddcdb8";g.fillRect(0,0,w,h);
    g.fillStyle="#b9a68f";g.fillRect(0,0,w,6);
    for(let j=0;j<4;j++){
      g.fillStyle=j%2?"#415867":"#597581";g.fillRect(j*32+1,14,29,54);
      g.fillStyle="#9fb4bd";g.fillRect(j*32+1,15,29,11);
    }
  })});
  const drop=level*4;
  for(const [x,z,w,h] of [[-5,-134,84,24],[86,-140,34,16.4],[-13,-51,48,16.4],[128,-67,72,20.2]]){
    const roof=h-12-drop+z*.049;
    B(w,h,14,frame,x,roof-h/2,z,off);
    const nx=Math.round(w/6),ny=Math.round(h/4);
    for(let j=0;j<nx;j++)for(let k=0;k<ny;k++)
      P(w/nx+.015,h/ny+.01,facade,x-w/2+(j+.5)*w/nx,roof-(k+.5)*h/ny,z+7.04);
    B(w+.62,.47,15,oak,x,roof,z,off);
  }
  const leaves=flat(0xffffff,tex(1024,256,(g,w,h)=>{
    g.fillStyle="#233b31";g.fillRect(0,146,w,110);
    for(let j=0;j<60;j++){
      const x=rnd()*w,y=33+66*rnd();
      g.fillStyle="#473729";g.fillRect(x-2.5,y,5,h);
      for(let i=0;i<22;i++){
        const a=rnd()*2*pi,r=rnd()*28,u=x+r*Math.cos(a),v=y+1.23*r*Math.sin(a);
        const tint=68+Math.floor(rnd()*40),lum=22+rnd()*10-6*Math.sin(a);
        g.fillStyle="hsl("+tint+",34%,"+lum+"%)";
        g.beginPath();g.arc(u,v,12,0,2*pi);g.fill();
        g.fillStyle="hsl("+tint+",37%,"+(lum+12)+"%)";
        for(let k=0;k<44;k++)g.fillRect(u+rnd()*26-13,v+rnd()*18-14,1+rnd()*3,2);
      }
    }
  }));
  leaves.alphaTest=.5;
  P(126,27,leaves,0,-10-drop,-35);
  const nearTrees=P(55,19,leaves,0,-9.6-drop*.54,-16);
  nearTrees.scale.x*=-1;
  B(18,.63,.16,frame,0,.315,-6.92,off);
  B(18,.49,.16,frame,0,3.76,-6.92,off);
  B(18,.087,.43,oak,0,.673,-6.78,off);
  for(let j=-4;j<=4;j++){
    B(level===2?.085:.26,3,.2,frame,j*2.18,2.09,-6.87,off);
    if(level!==2)B(.056,3,.26,oak,j*2.18,2.09,-6.87,off);
  }
  B(18,.072,.14,frame,0,2.98,-6.83,off);
  const sun=new T.DirectionalLight(0xffefd8,1.84);sun.position.set(-6,8,-6);scene.add(sun);
  if(!low){
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.025;
    Object.assign(sun.shadow.camera,{left:-12,right:12,top:11,bottom:-11,near:.1,far:32});
  }
  let last="";
  const update=()=>{
    const h=PlayKit.hour(),wet=PlayKit.rain(),night=h<6||h>=19,dusk=h<8||h>=17;
    const key=Math.floor(h*6)+"/"+wet;
    if(key===last)return;last=key;
    sun.position.x=9*Math.sin((h-12)*pi/13);
    sun.position.y=dusk?4:8;
    sun.intensity=night?.25:wet?.68:dusk?1.42:1.95;
    sun.color.setHex(night||wet?0xbacaff:dusk?0xffab62:0xffefdf);
    sky.color.setHex(night?0x213964:wet?0xafbfc6:dusk?0xffa45e:0xffffff);
    leaves.color.setHex(night?0x40567e:wet?0x93aab5:dusk?0xffb477:0xffffff);
    facade.color.setHex(night?0x506088:wet?0xa4b4ba:0xffffff);
  };
  update();let next=1;
  c.anim(t=>{if(t>=next){update();next=t+1;}});
}
})();
