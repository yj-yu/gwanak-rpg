/* CALS, 200. The graduation photo spot on the Life Sciences side of the
   second-floor lobby is from https://cals.snu.ac.kr/board/notice?bbsidx=11431&bm=v
   The glass garden, flowering tree, pool and vista are a fictional installation.
   The photograph on the wall exists only for this visit. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-bloom"])return;
const {L}=PlayKit,pi=Math.PI,tau=2*pi;
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const shot=L("포토존","Photo spot"),album=L("사진 벽","Photo wall"),sky=L("하늘","Sky"),
  petals=L("꽃바람","Petal breeze"),exit=L("출구","Exit"),pond=L("연못","Pond");
const cam=(id,n,yaw,pitch)=>({id,n,walk:id,yaw,pitch});
Rooms.register("gw-bloom",{
  n:L("200동 2층  |  꽃비 정원","200  /  2F  |  Blossom Court"),icon:"🌸",dong:"200",floor:2,first:true,batch:true,
  sub:L("농생대 로비 포토존에서 상상한 유리 정원","An imaginary garden at the CALS photo spot"),
  h:8.4,camDist:3.2,bounds:{x0:-8,x1:8,z0:-9,z1:9},spawn:{x:-.86,z:7.26,cam:-.105,pitch:-.19},
  cams:[cam("photo",shot,0,-.187),cam("sky",sky,-.62,-.18),cam("wind",petals,.62,-.18),
    cam("pond",pond,-.65,.58),cam("album",album,pi,.02),cam("exit",exit,pi,-.1)],
  build
});
function build(c){
  const {TH:T,scene,tex,mat,box,panel,solid,spot,low}=c;
  let seed=23457;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const basic=(color,map=null,opt)=>new T.MeshBasicMaterial({color,map,toneMapped:false,...opt});
  const moss=mat(0x67854b,.97),dark=mat(0x122f32,.61),gold=mat(0xd3a060,.38,{metalness:.24}),
    black=mat(0x252834,.54),stone=mat(0xeed7b1,.76),bulb=basic(0xffedbd),brass=basic(0xf2be74);
  const wood=mat(0xc78758,.72,{map:tex(192,64,(g,w,h)=>{
    g.fillStyle="#fceacf";g.fillRect(0,0,w,h);
    for(let i=0;i<700;i++){g.fillStyle=i%2?"#49291115":"#f9edbc3c";g.fillRect(rnd()*w,rnd()*h,64*rnd(),rnd());}
  })});
  const floor=tex(low?768:1536,low?864:1728,(g,w,h)=>{
    g.scale(w/16,h/18);g.translate(8,9);g.fillStyle="#5c5148";g.fillRect(-8,-9,16,18);
    for(let i=0;i<16;i++)for(let j=0;j<18;j++){
      const v=149+(rnd()*18|0);
      g.fillStyle='rgb('+v+','+(v-10)+','+(v-26)+')';g.fillRect(i-8,j-9,.989,.989);
      g.fillStyle="#ffffff45";g.fillRect(i-8,j-9,.987,.011);
    }
    for(let j=0;j<13000;j++){
      g.fillStyle=j%2?"#fff1":"#220e000d";g.fillRect(rnd()*16-8,rnd()*18-9,.13*rnd(),.016);
    }
    g.save();g.transform(1,.23,-.55,1,0,0);
    const sun=g.createLinearGradient(-9,0,8,0);
    sun.addColorStop(0,"#ffefd491");sun.addColorStop(1,"#ffe7960c");
    g.fillStyle=sun;
    for(let i=-6;i<6;i++)for(let j=-5;j<5;j++)g.fillRect(i*2.4,j*2.43,2.24,2.34);
    g.restore();
    function shade(x,z,r,b,a){
      const f=g.createRadialGradient(x,z,b*r,x,z,r);
      f.addColorStop(0,a);f.addColorStop(1,"#1c111100");g.fillStyle=f;g.fillRect(x-r,z-r,2*r,2*r);
    }
    shade(0,-1.25,3.98,.75,"#0d1f1ec9");
    for(let j=0;j<350;j++){
      const t=tau*rnd(),d=4.1*Math.sqrt(rnd());
      shade(1.6+d*Math.cos(t),-.3+d*Math.sin(t),rnd()*.64,.15,"#2216051a");
    }
    for(const s of [-1,1]){
      for(let j=-8;j<9;j++)shade(7.62*s,j,1.58,.17,"#160c0575");
      for(let i=-7;i<8;i++)shade(i,8.76*s,1.53,.2,"#160c057a");
      shade(s*4,3.3,.8,.4,"#431f0d92");
      for(let j=-2;j<=2;j++)shade(s*5.55,j*.67,1.04,.29,"#1e110c86");
      g.fillStyle="#c19b55";g.fillRect(1.36*s,1.84,.032,7.2);
    }
    for(let j=0;j<800;j++){
      const t=rnd()*tau,d=3.24+Math.pow(rnd(),2)*3;
      g.fillStyle=["#f0b3a9","#fbe4d2","#e599a3"][j%3];
      g.beginPath();g.ellipse(Math.cos(t)*d,Math.sin(t)*d-1.25,.018,.037,t*2,0,tau);g.fill();
    }
  });
  c.shell({floor:mat(0xffffff,.79,{map:floor}),ceil:0x183637,wall:0x183637,lights:[],amb:1.64,sky:0xfffcf5,ground:0xedd1be});
  const amb=scene.children.find(m=>m.isHemisphereLight);
  const key=c.add(new T.DirectionalLight(0xffddab,2.34),-7,9,4);
  const back=c.add(new T.DirectionalLight(0xffdeeb,1.34),3,5,-4);
  const lamp=c.add(new T.PointLight(0xffad65,18,9,1.65),0,1.63,-.1);
  // One seamless painted skyline per exposure, shared by all three walls.
  let night=false;
  function horizon(g,w,h){
    const grad=g.createLinearGradient(0,0,0,h);
    for(const [i,col] of (night?["#0d1937","#333f73","#b6738b","#374660"]:["#72b7d9","#f3d1b7","#ffb776","#f9cda4"]).entries())
      grad.addColorStop([0,.38,.64,1][i],col);
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    const glow=g.createRadialGradient(.278*w,.392*h,8,.278*w,.392*h,.5*h);
    glow.addColorStop(0,night?"#f9f2d9ad":"#fff8bb");glow.addColorStop(1,"#ffd59900");
    g.fillStyle=glow;g.fillRect(0,0,w,h);g.fillStyle="#fff6da";
    g.beginPath();g.arc(w*.278,h*.392,h*(night?.049:.075),0,tau);g.fill();
    let s=123;const rand=()=>((s=Math.imul(s,16807)>>>0)/4294967296);
    for(let j=0;j<520;j++){
      g.fillStyle=night?"#fffbd69c":"#fff5de21";
      g.fillRect(rand()*w,rand()*h*.55,night?1.1:rand()*94,rand()*2);
    }
    const ridge=night?["#50466b","#383655","#242f49","#14263a"]:["#c99080","#957b7e","#586875","#344e55"];
    for(let j=0;j<ridge.length;j++){
      g.fillStyle=ridge[j];g.beginPath();g.moveTo(0,h);
      for(let i=0;i<=w;i++){
        const t=i/w*tau;
        const v=.57+j*.105+.088*Math.sin(t*2+j)+.035*Math.sin(5*t+j*4)+.016*Math.cos(11*t)+.009*Math.cos(25*t+j)+rand()*.017;
        g.lineTo(i,v*h);
      }
      g.lineTo(w,h);g.fill();
      if(j===2)for(let k=0;k<50;k++){
        const x=rand()*w,y=h*(.81+rand()*.14);
        g.fillStyle=night?"#202d48":"#475564";g.fillRect(x,y,42,h-y);
        g.fillStyle=night?"#ffd5a4":"#fcdfa6";
        for(let i=0;i<6;i++)for(let v=0;v<5;v++)if(rand()>.53)g.fillRect(x+3+6*i,y+4+v*8,3,3);
      }
    }
  }
  const vista=tex(1536,768,horizon),glass=basic(0xffffff,vista);
  const roof=basic(0xb3cdd7);
  panel(15.97,8.28,glass,0,4.21,-8.96);
  panel(16,18,roof,0,8.38,0,{rx:pi/2});
  for(const s of [-1,1])panel(18,8.28,glass,s*7.96,4.21,0,{ry:-s*pi/2});
  // Five bays of curved wrought metal tracery, thin gilded reveals, paired ribs.
  const arch=new T.TorusGeometry(1.49,.056,7,30,pi);
  for(let i=-2;i<=2;i++){
    const x=i*3.12;
    c.add(new T.Mesh(arch,dark),x,5.76,-8.73);
    for(const s of [-1,1]){
      box(.085,5.76,.14,dark,x+1.49*s,2.88,-8.73);
      box(.034,5.76,.17,gold,x+1.445*s,2.88,-8.73);
    }
    for(let j=-1;j<=1;j++)box(.048,7.92,.09,dark,x+j*.745,4.2,-8.82);
  }
  for(const y of [.8,2.94,5.76,7.38,8.19])box(16,.115,.23,dark,0,y,-8.71);
  box(16,.75,.49,stone,0,.375,-8.71);
  for(let j=-6;j<=6;j++)box(.092,.13,18,dark,j*1.27,8.19,0);
  for(let j=-4;j<=4;j++){
    const z=j*2.12;
    box(16,.19,.135,dark,0,8.11,z);
    for(const s of [-1,1]){
      const x=s*7.76;
      box(.21,8.24,.14,dark,x,4.12,z);
      box(.18,7.9,.045,gold,x-s*.027,4.08,z);
      box(.075,7.8,.062,dark,x,4,z+1.06);
      box(.164,3.76,.143,dark,x*.837,6.82,z,{rz:s*.754});
      box(.055,3.71,.165,gold,x*.841,6.91,z,{rz:s*.754});
    }
  }
  for(const s of [-1,1])for(const y of [.74,2.94,5.76,7.38])box(.2,.118,18,dark,7.74*s,y,0);
  // Gallery wall and doors on the life sciences side.
  for(let i=-49;i<=49;i++){
    const x=i*.16;
    box(.123,8.3,.19,wood,x,4.15,8.8);
  }
  for(const s of [-1,1]){
    box(1.47,3.42,.25,dark,s*.76,1.71,8.58);
    box(1.24,2.86,.18,black,s*.76,1.74,8.42);
    box(.048,1.14,.08,gold,s*.24,1.35,8.25);
    box(15.8,.085,.15,gold,0,s>0?4.72:5.05,8.52);
  }
  function sign(text,x,y,z,w,h,ry=0){
    const map=tex(768,128,(g,u,v)=>{
      g.fillStyle="#112e2b";g.fillRect(0,0,u,v);g.fillStyle="#ffeabb";g.textAlign="center";g.font="500 60px serif";g.fillText(tr(text),u/2,85,u*.89);
    });
    panel(w,h,basic(0xffffff,map),x,y,z,{ry});
  }
  sign("C A L S    /    2 F     ↑    E X I T",0,3.82,8.51,3.92,.64,pi);
  sign(L("생명관     /     졸업 포토존","Life Sciences     /     Photo Spot"),-4.7,3.82,8.51,4.36,.65,pi);
  spot({id:"exit",x:0,z:7.53,n:L("밖으로 나가기","Go outside"),r:.45,pick:[0,1.71,8.5,3.06,3.5,.36],fn(){Rooms.close();return false;}});
  const oz=-1.25;
  // Concentric coping and a shaded pool. Segmented collision permits hugging the rim.
  const disc=(r,y,h,m)=>c.cyl(r,r,h,m,0,y,oz,{seg:72,cast:false});
  disc(3.18,.115,.23,dark);disc(3.21,.227,.042,brass);disc(3.26,.31,.131,stone);
  disc(3.06,.375,.036,gold);
  for(let i=-7;i<=7;i++){
    const half=Math.sqrt(3.23**2-(i*.425)**2);
    solid(-half,half,oz+i*.425-.2125,oz+i*.425+.2125);
  }
  const pool=tex(512,512,(g,w,h)=>{
    const hue=g.createRadialGradient(256,256,0,256,256,256);
    for(const [a,col] of [[0,"#09292c"],[.5,"#165b5e"],[.88,"#38837e"],[1,"#0e3b3a"]])hue.addColorStop(a,col);
    g.fillStyle=hue;g.fillRect(0,0,w,h);
    for(let j=0;j<2000;j++){
      g.strokeStyle=j%2?"#f9e2c738":"#0221384d";g.lineWidth=.35+rnd();
      const a=tau*rnd();
      g.beginPath();g.arc(256,256,256*rnd(),a,a+rnd()*.18);g.stroke();
    }
  });
  const ripple=basic(0xffffff,pool);
  const water=c.add(new T.Mesh(new T.CircleGeometry(2.985,72),ripple),0,.397,oz,{rx:-pi/2,cast:false});
  water.userData.live=true;
  const rock=new T.IcosahedronGeometry(1,1),leaf=new T.SphereGeometry(1,7,5);
  const smooth=new T.SphereGeometry(1,14,9);
  function shape(geo,m,x,y,z,a,b,d,opt){
    const mesh=c.add(new T.Mesh(geo,m),x,y,z,{cast:false,...opt});
    mesh.scale.set(a,b,d);return mesh;
  }
  for(let i=0;i<24;i++){
    const a=i*2.4,r=.04+Math.sqrt(rnd())*.85;
    shape(rock,i%4?moss:black,r*Math.sin(a),.44,oz+r*Math.cos(a),.55,.17+rnd()*.21,.34,{ry:a});
  }
  const fish=[];
  for(let i=0;i<6;i++){
    const body=c.group();body.userData.live=true;fish.push(body);
    const skin=basic([0xf89242,0xffe6bf,0xf06531][i%3]);
    shape(smooth,skin,0,0,0,.089,.02,.25,{to:body});
    shape(leaf,bulb,0,.019,.062,.067,.01,.076,{to:body});
    shape(leaf,skin,0,0,-.25,.095,.011,.11,{to:body});
  }
  let feeding=0;
  spot({id:"pond",n:L("비단잉어 부르기","Call the koi"),x:-2.48,z:1.98,r:.72,pick:[-1.56,.414,.65,1.75,.12,1.48],fn(){
    feeding=9;return L("수면 위로 잉어 여섯 마리가 모여들어요.","Six koi gather at the water's edge.");
  }});
  // One tapered branch geometry at every scale. The layered blossom sprays use
  // alpha cutouts in three planes to keep the silhouette open from all angles.
  const bark=mat(0x513426,.96,{map:tex(128,256,(g,w,h)=>{
    g.fillStyle="#d0c4b1";g.fillRect(0,0,w,h);
    for(let j=0;j<530;j++){g.fillStyle=j%2?"#1512133e":"#fde5ce3b";g.fillRect(rnd()*w,rnd()*h,rnd()*3,rnd()*42);}
  })});
  const spray=tex(256,256,(g,w,h)=>{
    for(let j=0;j<135;j++){
      const a=rnd()*tau,d=Math.sqrt(rnd())*109,x=128+d*Math.cos(a),y=128+d*Math.sin(a),r=4+rnd()*8;
      g.fillStyle=["#fff6ee","#ffa5ba","#ee7c9b","#ffdacb","#f9b9cf"][j%5];
      for(let k=0;k<5;k++){
        const b=k*tau/5+a;
        g.beginPath();g.ellipse(x+.52*r*Math.cos(b),y+.52*r*Math.sin(b),r*.59,r*.43,b,0,tau);g.fill();
      }
      g.fillStyle="#b44558";g.beginPath();g.arc(x,y,1.9,0,tau);g.fill();
    }
  });
  const flowers=[0xfff8e8,0xffc6ce,0xe48ca8].map(col=>basic(col,spray,{side:T.DoubleSide,alphaTest:.42}));
  const V=T.Vector3,up=new V(0,1,0);
  function limb(p,q,r){
    const delta=q.clone().sub(p),mid=p.clone().lerp(q,.5);
    const m=c.cyl(r*.68,r,delta.length()+r*.71,bark,mid.x,mid.y,mid.z,{cast:false,seg:9});
    m.quaternion.setFromUnitVectors(up,delta.normalize());
  }
  function blossom(q,r){
    for(let j=0;j<3;j++){
      const s=r*(.88+.21*rnd());
      panel(s*1.28,s*.89,flowers[j],q.x,q.y+.19*r*(1-j),q.z,{rx:(rnd()-.5)*1.97,ry:j*pi/3+rnd(),rz:(rnd()-.5)*1.56});
    }
  }
  function fork(p,a,d,h,width,depth){
    const q=p.clone().add(new V(d*Math.cos(a),h,d*Math.sin(a)));
    limb(p,q,width);
    if(depth<=1)blossom(q,.77+.54*rnd());
    if(!depth)return;
    for(const dir of [-1,1]){
      fork(q,a+dir*(.35+.69*rnd()),d*(.54+.38*rnd()),.44*h+rnd()*.79-.35,width*.57,depth-1);
    }
  }
  const root=new V(0,.45,oz),bend=new V(-.39,1.62,oz),crown=new V(.13,2.79,oz-.09);
  limb(root,bend,.46);limb(bend,crown,.34);
  for(let i=0;i<11;i++){
    const a=i*2.4;
    const toe=new V(.95*Math.cos(a),.51,oz+.95*Math.sin(a));
    const join=new V(-.16+.32*Math.cos(a),.84,oz+.32*Math.sin(a));
    limb(join,toe,.167);limb(bend,join,.128);
    const high=i%3===0;
    fork(i<2?bend:crown,a,high?.67:1.23+rnd()*.42,high?1.44+rnd()*.29:.58+rnd()*.51,.138+rnd()*.07,3);
  }
  // Pendants of frosted glass with a low-intensity halo on a single shared map.
  const halo=basic(0xffba68,tex(64,64,g=>{
    const grad=g.createRadialGradient(32,32,1,32,32,32);
    grad.addColorStop(0,"#ffffffa1");grad.addColorStop(.28,"#ffffff46");grad.addColorStop(1,"#ffffff00");
    g.fillStyle=grad;g.fillRect(0,0,64,64);
  }),{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const x=s*(4.48+rnd()*1.48),z=-6+j*1.99,y=3.21+rnd()*2.34;
      c.cyl(.012,.012,8.3-y,dark,x,(8.3+y)/2,z);
      c.cyl(.095,.13,.18,gold,x,y+.22,z);
      shape(smooth,bulb,x,y,z,.181,.23,.181);panel(1.64,1.64,halo,x,y,z);
    }
    // Continuous planting beds, ferns and backed benches.
    box(.97,.74,17.6,dark,7.43*s,.37,0);
    box(1.04,.05,17.68,gold,7.43*s,.74,0);
    box(.94,.04,17.58,moss,7.43*s,.78,0);
    solid(s*6.89,s*8,-9,9);
    const greens=[mat(0x286550),mat(0x80a855),mat(0x387451),mat(0x558a43)];
    for(let j=0;j<36;j++){
      const x=s*(7.08+.49*rnd()),z=-8.47+j*.49;
      for(let i=0;i<(low?7:12);i++){
        const a=i*2.4,h=.24+rnd()*.52;
        shape(leaf,greens[(j+i)%4],x+.22*Math.sin(a),.76+h*.55,z+.22*Math.cos(a),.105,.023,h,{ry:a,rx:-.48-.97*rnd()});
      }
    }
    const x=s*5.55;
    for(const dz of [-1.39,1.39]){
      box(.82,.47,.15,dark,x,.235,dz);
      box(.13,.94,.13,dark,x+s*.36,.47,dz);
    }
    for(let i=0;i<6;i++)box(.127,.08,3.54,wood,x+(i-2.5)*.14,.48,0);
    for(let i=0;i<3;i++)box(.113,.135,3.54,wood,x+s*(.38+.021*i),.69+i*.16,0);
    solid(x-.44,x+.49,-1.76,1.76);
    c.cyl(.305,.38,1.02,dark,s*4,.51,3.3);
    c.cyl(.34,.34,.054,gold,s*4,1.055,3.3);
    shape(smooth,bulb,s*4,1.17,3.3,.148,.14,.148);
    solid(s*4-.38,s*4+.38,2.92,3.68);
    sign(s===1?"02    /    B L O O M":"01    /    S K Y",s*4,.72,3.67,.53,.12);
  }
  function exposure(){
    key.intensity=night?.49:2.34;amb.intensity=night?.86:1.64;back.intensity=night?.66:1.34;
    lamp.intensity=night?32:18;key.color.set(night?0x9caeff:0xffddab);
    roof.color.set(night?0x242e56:0xb3cdd7);ripple.color.set(night?0x8eb3ce:0xffffff);
    flowers.forEach((m,i)=>m.color.set((night?[0xe6ccf3,0xd090c8,0x95587e]:[0xfff8e8,0xffc6ce,0xe48ca8])[i]));
    horizon(vista.image.getContext("2d"),vista.image.width,vista.image.height);vista.needsUpdate=true;
  }
  spot({id:"sky",x:-4,z:4.41,n:L("노을과 달빛 바꾸기","Sunset or moonlight"),pick:[-4,.74,3.3,.83,1.52,.86],r:.67,fn(){
    night=!night;exposure();
    return night?L("달이 뜨자 꽃 사이에 반딧불이 켜져요.","Fireflies glow among the moonlit blossoms."):L("노을이 유리천장을 물들여요.","Sunset washes over the glass roof.");
  }});
  let breeze=false;
  spot({id:"wind",x:4,z:4.41,n:L("꽃바람 켜고 끄기","Toggle blossom breeze"),pick:[4,.74,3.3,.83,1.52,.86],r:.67,fn(){
    breeze=!breeze;
    return breeze?L("꽃비가 내려요. 포토존에서 사진을 찍어 보세요.","Catch the falling petals at the photo spot."):L("바람이 잦아들어요.","The breeze settles.");
  }});
  const drift=new T.InstancedMesh(leaf,basic(0xffced1),low?118:240);
  const lights=new T.InstancedMesh(smooth,bulb,36);
  const dummy=new T.Object3D();
  for(const m of [drift,lights]){
    m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);
  }
  let phase=0,approach=0;
  c.anim((t,dt)=>{
    phase+=dt*(breeze?1.22:.52);
    drift.count=breeze?(low?118:240):29;
    for(let i=0;i<drift.count;i++){
      const a=i*2.4+phase*.33,d=1.1+(i*5.34)%2.5,y=4.45-(i*1.73+phase)%4.05;
      dummy.position.set(d*Math.cos(a)+Math.cos(phase+i)*.31,y,oz+d*Math.sin(a));
      dummy.scale.set(.022,.004,.039);dummy.rotation.set(phase*2.12+i,a,phase*3+i);dummy.updateMatrix();drift.setMatrixAt(i,dummy.matrix);
    }
    drift.instanceMatrix.needsUpdate=true;
    lights.visible=night;
    if(night){
      for(let i=0;i<lights.count;i++){
        const a=i*2.4+t*.19,d=1.6+.85*Math.cos(i+t*.53);
        dummy.position.set(Math.cos(a)*d,1.72+Math.sin(i*.915+t*.52)*1.04,oz+Math.sin(a)*d);
        dummy.scale.setScalar(.019+.013*Math.sin(t*2+i));dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix);
      }
      lights.instanceMatrix.needsUpdate=true;
    }
    feeding=Math.max(0,feeding-dt);approach+=(Number(feeding>0)-approach)*(1-Math.exp(-dt*1.7));
    water.rotation.z=.085*Math.sin(t*.32);
    for(const [i,m] of fish.entries()){
      const a=i*2.4+t*(.36+i*.016),dist=1.74+.16*i;
      const x=(1-approach)*dist*Math.cos(a)+approach*(-1.41+(i%3-1)*.48+.19*Math.cos(a));
      const z=oz+(1-approach)*dist*Math.sin(a)+approach*(1.71+(i<3?.28:-.24)+.18*Math.sin(a));
      const angle=Math.atan2(x-m.position.x,z-m.position.z);
      m.rotation.y+=Math.atan2(Math.sin(angle-m.rotation.y),Math.cos(angle-m.rotation.y))*(1-Math.exp(-7*dt));
      m.position.set(x,.413,z);
    }
  });
  // One postcard, reused across every shot. The photo contains just the game view.
  const photo=tex(1024,768,(g,w,h)=>{
    g.fillStyle="#f5e6cf";g.fillRect(0,0,w,h);g.fillStyle="#224840";g.fillRect(32,32,w-64,h-135);
    g.fillStyle="#ffd3b9";g.font="italic 94px serif";g.textAlign="center";g.fillText("Blossom Court",w/2,360);
    g.font="36px serif";g.fillText(tr(L("포토존에서 찍은 사진이 여기에 걸려요","Your garden portrait goes here")),w/2,475);
  });
  box(3.72,2.84,.28,dark,-4.7,1.84,8.49);box(3.63,2.75,.25,gold,-4.7,1.84,8.4);
  panel(3.54,2.655,basic(0xffffff,photo),-4.7,1.84,8.255,{ry:pi});
  solid(-6.56,-2.84,8.23,9);
  let edition=0,print;
  const mount=canvas=>{
    // Frame the native portrait or landscape for close inspection. Keep just
    // one bounded print and the existing wall texture, including on rotation.
    print??=document.createElement("canvas");
    const k=1152/Math.max(canvas.width,canvas.height);
    const a=Math.round(canvas.width*k),b=Math.round(canvas.height*k);
    const w=print.width=a+56,h=print.height=b+116;
    const g=print.getContext("2d");
    g.fillStyle="#fff3df";g.fillRect(0,0,w,h);g.drawImage(canvas,28,28,a,b);
    g.fillStyle="#153f3c";g.font="italic 42px serif";g.fillText("Blossom Court",28,h-32,w*.44);
    g.textAlign="right";g.font="23px serif";g.fillText((night?"MOONLIGHT":"SUNSET")+"   /   CALS   #"+(++edition),w-28,h-33,w*.41);
    const frame=photo.image.getContext("2d"),scale=Math.min(984/w,728/h);
    frame.fillStyle="#193b36";frame.fillRect(0,0,1024,768);
    for(let i=0;i<18;i++){
      frame.strokeStyle="#dbba804a";frame.lineWidth=2;
      frame.beginPath();frame.ellipse(512,384,165+i*27,85+i*21,.61,0,tau);frame.stroke();
    }
    frame.drawImage(print,(1024-w*scale)/2,(768-h*scale)/2,w*scale,h*scale);
    photo.needsUpdate=true;
    Rooms.note(L("사진을 생명관 쪽 벽에 걸었어요. 나가면 사진이 사라져요.","Photo hung on the wall for this visit only."));
  };
  const ring=new T.RingGeometry(.58,.606,54);
  c.add(new T.Mesh(ring,bulb),0,.012,5.02,{rx:-pi/2});
  c.add(new T.Mesh(new T.RingGeometry(.644,.66,54),gold),0,.013,5.02,{rx:-pi/2});
  spot({id:"photo",n:L("지금 보는 장면 찍기","Photograph this view"),x:0,z:5.02,r:.58,pick:[0,.03,5.02,1.24,.09,1.24],fn(){
    c.snapshot(mount);return false;
  }});
  spot({id:"album",n:L("사진 크게 보기","View print"),x:-4.7,z:5.92,r:.92,pick:[-4.7,1.84,8.34,3.7,2.8,.26],fn(){
    if(!edition)return L("포토존에서 먼저 사진을 찍어 보세요.","Take a picture at the photo spot first.");
    const dismiss=c.inspect(print,{n:L("사진 닫기","Close print"),fn(){dismiss();return false;}},()=>{});
    return false;
  }});
  c.host({key:"calsGarden",role:"student",x:3.58,z:5.9,dir:-1.29,tx:2.55,tz:5.9,top:"#49765d",
    name:L("졸업생과 이야기하기","Talk to the graduate"),lines:[
      L("여기는 졸업 사진을 찍던 로비를 정원으로 꾸며 봤어요. 나무 앞 금색 원에서 사진을 찍어 보세요.","We turned the graduation photo spot into a garden. Stand in the golden circle to take a photo."),
      L("3인칭으로 바꾸면 나도 사진에 나와요. 달빛과 꽃비를 함께 켜는 게 제일 예뻐요.","Switch to third person for a self-portrait. Try moonlight and falling petals together.")]});
  solid(3.35,3.81,5.67,6.13);
}
})();
