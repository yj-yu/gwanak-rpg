/* 100동. Field of view and proportions after VOID's photos and SNU ICA's
   2025 performance. The depth, furnishings and short arrangement are game art.
   https://www.voidarch.com/amphi
   https://culture.snu.ac.kr/event/pilot-build/
   https://www.snu.ac.kr/snunow/snu_story?bbsidx=122079&md=v */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-pungsan"])return;
const {L}=PlayKit,pi=Math.PI;
const drums=L("드럼","Drums"),mix=L("사운드 체크","Soundcheck");
const program=L("공연 안내","Programme"),exit=L("출구","Exit");
const guide=(id,n,yaw,pitch,focus)=>({id,n,walk:id,yaw,pitch,focus});
const bay=1.05,half=7*bay,door=2*bay;
const spawn={x:door,z:-2.31,cam:-1.451,pitch:-.047};
Rooms.register("gw-pungsan",{
  n:L("풍산마당 1층 공연 준비","Pungsan Madang 1F Soundcheck"),
  sub:L("소리를 한 겹씩 더해 보세요","Build up a four-bar groove"),
  dong:"100",icon:"🥁",floor:1,first:true,batch:true,
  h:5.2,far:154,bounds:{x0:-6.55,x1:12.45,z0:-9.6,z1:-.07},bg:0xc9e6f4,
  spawn,camDist:1.72,
  cams:[guide("rack",mix,1.947,.289,{x:-3,y:1.05,z:-1.5,within:3}),
    guide("drum",drums,pi,.324),guide("program",program,.42,.106),
    guide("exit",exit,pi,.035)],
  onClose:quiet,
  build(c){
    const {TH:T,mat:M,spot}=c;
    const flat=(color,o)=>new T.MeshBasicMaterial({color,toneMapped:false,...o});
    const hour=PlayKit.hour();
    const kit={...c,flat,night:hour<6||hour>=18,rain:PlayKit.rain(),
      jet:M(0x242735,.65),black:M(0x171c22,.6),gold:M(0xd8a358,.3,{metalness:.35}),
      silver:M(0xb1b6b8,.34,{metalness:.28}),milk:M(0xfff8e9),red:M(0xa23e27,.31),
      plaster:M(0xefece6,1,{side:T.DoubleSide}),beam:flat(0xfffcdf)};
    hall(kit);forecourt(kit);
    const control=stage(kit);
    spot({id:"rack",n:mix,x:-.50,z:-2.09,r:.58,pick:[-1.8,.7,-1.68,1.3,1.58,1.1],
      fn:control.layer});
    spot({id:"drum",n:L("드럼 한 마디","Play a drum fill"),x:-4.42,z:-3.18,r:.51,
      pick:[-4.46,.84,-1.18,2.09,1.78,1.92],fn:control.fill});
    spot({id:"program",n:program,x:7.56,z:-2.78,r:.71,pick:[6.47,1.08,-4.98,1.02,2,.68],
      fn:()=>L("2015년, 노천강당 자리에 풍산마당이 문을 열었어요.","Pungsan Madang opened on the site of the outdoor auditorium in 2015.")});
    spot({id:"exit",n:exit,x:door,z:-1.39,r:.41,pick:[door,1.25,-.06,bay*2,2.5,.2],
      fn(){Rooms.close();return false;}});
  }
});

// The glass faces +z. Its 14 bays, crown and off-centre doors share
// dimensions with the street model. Follow the back of the stage as it turns.
const radius=11.38;
const rear=x=>14.9-Math.sqrt(radius*radius-Math.min(10.22,Math.abs(x))**2);
const far=d=>half+6.3*(1-Math.exp(-d/1.48));
function height(u,d=0){
  const arch=Math.pow(Math.max(0,1-Math.abs(u)**3),.55);
  return (4.5-.4725*u+.52*(1-Math.exp(-d*.7)))*arch;
}
function roof(x,d){
  return height((x+half)*2/(half+far(d))-1,d);
}
function triangles(c,mat,name){
  const {TH:T}=c,pos=[],idx=[],uv=[];
  function row(p,u=0,v=0){uv.push(u,v);pos.push(...p);return pos.length/3-1;}
  function quad(i,j,k,l){idx.push(i,j,k,i,k,l);}
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
    const m=c.add(new T.Mesh(g,mat),0,0,0,{cast:false});m.name=name;return m;
  }
  return {row,quad,finish};
}


function hall(c){
  const {TH:T,scene,add,mat:M,box,cyl,tex,panel,plaster,jet,beam,flat,partition}=c;
  scene.add(new T.HemisphereLight(0xfff9ef,0xa4978a,1.82));
  const sun=add(new T.DirectionalLight(0xfff2dc,1.66),-3.5,6.9,8.8);
  if(!c.low){
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
    sun.shadow.bias=-.00034;sun.shadow.normalBias=.017;
    Object.assign(sun.shadow.camera,{left:-8,right:9,top:6,bottom:-6,near:.1,far:26});
  }
  add(new T.PointLight(0xfff9e6,9,8,1.62),6.4,3.6,-3.64);
  if(c.night)sun.intensity=.26;
  else if(c.rain)sun.intensity=.69;
  let seed=1305;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const board=tex(512,512,(g,w,h)=>{
    g.fillStyle="#d7cebe";g.fillRect(0,0,w,h);
    for(let i=0;i<24;i++){
      const y=i*h/24,tone=183+Math.floor(34*random());
      g.fillStyle="rgb("+(tone+11)+","+tone+","+(tone-12)+")";g.fillRect(0,y,w,h/24-.46);
      for(let n=0;n<75;n++){
        const x=random()*w,l=12+random()*160,d=y+random()*h/24;
        g.fillStyle=random()>.48?"#fff6e430":"#5346321d";
        g.fillRect(x,d,l,.27+random()*.83);
        if(x+l>w)g.fillRect(x-w,d,l,1);
      }
      g.fillStyle="#42301b47";g.fillRect(w*random(),y,.8,h/24);
      g.fillStyle="#fff9ec70";g.fillRect(0,y,w,.66);
    }
  },7.22,3.15);
  c.floor(panel(21.4,10.6,M(0xffffff,.56,{map:board}),3.22,0,-5.29,{rx:-pi/2}));
  const halo=tex(64,64,g=>{
    const a=g.createRadialGradient(32,32,1,32,32,31.5);
    a.addColorStop(0,"rgba(255,255,255,1)");a.addColorStop(.53,"rgba(255,255,255,.58)");
    a.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=a;g.fillRect(0,0,64,64);
  });
  const smudge=(color,opacity)=>flat(color,{map:halo,transparent:true,opacity,depthWrite:false});
  const shade=smudge(0x342a20,.38),pool=smudge(0xfffce7,.55),bloom=smudge(0xfffffb,.28);
  c.shadow=(x,z,w,l,y=.009)=>panel(w,l,shade,x,y,z,{rx:-pi/2});

  // Wide plaster vault folding into the long side of the shell.
  const shell=triangles(c,plaster,"pungsan-vault"),cols=48;
  for(let j=0;j<=36;j++){
    const d=10.45*(j/36)**1.32;
    for(let i=0;i<=cols;i++){
      const u=-Math.cos(pi*i/cols);
      const k=shell.row([(1+u)*(half+far(d))/2-half,height(u,d),-d]);
      if(i&&j)shell.quad(k-cols-2,k-1,k,k-cols-1);
    }
    if(j){
      const near=10.45*((j-1)/36)**1.32;
      partition(far(near)-.56,14,-d,-near);
    }
  }
  shell.finish();
  const wash=tex(768,192,(g,w,h)=>{
    const base=g.createLinearGradient(0,h,0,0);
    for(const [q,t] of [[0,"#989085"],[.055,"#cbc4bb"],[.38,"#eae6df"],[.75,"#e9e5dd"],[1,"#b1a797"]])base.addColorStop(q,t);
    g.fillStyle=base;g.fillRect(0,0,w,h);
    for(let i=-4;i<=8;i+=2){
      const x=w*(i+half)/21.08;
      const pool=g.createRadialGradient(x,h-13,1,x,h-13,43);
      pool.addColorStop(0,"#fffce5");pool.addColorStop(.46,"#fff2c454");pool.addColorStop(1,"#fff7ed00");
      g.fillStyle=pool;g.fillRect(x-44,h-59,88,59);
    }
  });
  const wall=triangles(c,M(0xfffcf7,.91,{map:wash,side:T.DoubleSide}),"pungsan-curve");
  for(let i=0;i<=68;i++){
    const x=-7.35+i*.31,d=rear(x);
    const k=wall.row([x,-.02,-d],i/68,0);wall.row([x,5.9,-d],i/68,1);
    if(i){
      wall.quad(k-2,k-1,k+1,k);
      partition(x-.31,x,-11,-Math.min(d,rear(x-.31)));
    }
  }
  wall.finish();
  for(let i=-5;i<=8;i++){
    const d=rear(i)-.092;
    c.shadow(i,-d,2.88,.83);
    if(i%2===0){
      cyl(.085,.085,.027,jet,i,.012,-d+.11);
      cyl(.064,.064,.008,beam,i,.028,-d+.11);
    }
  }
  // Daylight through the circular rooflights. Use separate curved insets
  // so each rim follows the normal of the vault without a second camera.
  const shadeWell=M(0xbfb49e,.82,{side:T.DoubleSide});
  const lens=flat(0xfffcf0,{side:T.DoubleSide});
  const spot=flat(c.night?0xffdb92:0xfff9e8,{transparent:true,opacity:c.night||c.rain ? .14 : .77,depthWrite:false});
  for(const [x,d,r] of [[-2.1,2.71,.46],[1.81,2.12,.54],[5.03,2.92,.48],[8.07,3.8,.43],[10.8,6.41,.36]]){
    const h=roof(x,d),gx=(roof(x+.01,d)-roof(x-.01,d))*50,gz=(roof(x,d-.01)-roof(x,d+.01))*50;
    const tilt=new T.Vector3(-gx,1,-gz).normalize();
    const rim=cyl(r+.012,r+.023,.071,shadeWell,x,h-.081,-d,{seg:32,cast:false});
    rim.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),tilt);
    const light=cyl(r,r,.075,lens,x,h-.088,-d,{seg:32,cast:false});
    light.quaternion.copy(rim.quaternion);
    panel(5*r,5*r,bloom,x,h-.176,-d,{rx:pi/2});
    panel(6*r,4.6*r,pool,x+.26,.013,-d+.42,{rx:-pi/2});
    cyl(1.01*r,r,.004,spot,
      x+.26,.012,-d+.42,{seg:36,cast:false}).scale.z*=.86;
  }
  for(const [x,z] of [[-2.03,-.27],[-.18,-.27],[3.8,-.25],[5.46,-1.65],[8.17,-2.19]]){
    c.shadow(x,z,.81,.57);
    cyl(.125,.125,.032,jet,x,.016,z);
    cyl(.062,.062,1.75,jet,x,.875,z);
    cyl(.061,.061,.43,beam,x,1.95,z);
    cyl(.066,.066,.035,jet,x,2.18,z);
    c.solid(x-.08,x+.08,z-.08,z+.08);
  }
  stairs(c);
  entrance(c);
}


function stairs(c){
  const {box,panel,cyl,mat:M,tex,flat,plaster,jet,silver}=c;
  const run=.284,rise=.167,steps=17,mid=10.55,lip=-4.34;
  const stone=M(0x918b81),sides=M(0xe5e1d7);
  for(let i=0;i<steps;i++){
    const z=lip-run*(i+.5),h=rise*(i+1);
    box(1.98,h,run,stone,mid,h/2,z);
    box(1.99,.022,run+.02,sides,mid,h+.003,z+.007);
    box(1.94,.009,.028,jet,mid,h+.017,z+.081);
  }
  c.solid(mid-1.18,mid+1.18,-10.4,lip);
  const slope=Math.atan2(rise,run),len=steps*Math.hypot(run,rise);
  for(const side of [-1,1]){
    const x=mid+side*1.044;
    box(.143,1.43,len,plaster,x,1.63,lip-steps*run/2,{rx:slope});
    box(.068,.063,len,silver,x-side*.096,2.42,lip-steps*run/2,{rx:slope});
    for(let i=0;i<4;i++)box(.058,.29,.071,silver,x-side*.091,1.26+i*rise*5,lip-.26-i*run*5);
  }
  box(2.37,steps*rise,.84,stone,mid,steps*rise/2,lip-run*steps-.42);
  box(2.28,1.6,.12,M(0x554f47),mid,3.6,-9.87);
  c.shadow(mid,lip,3.29,.99);
  // A portable event board, separate from the upstairs club space.
  const sign=tex(256,384,g=>{
    g.fillStyle="#182f3c";g.fillRect(0,0,256,384);
    g.lineWidth=4;
    for(let i=0;i<14;i++){
      g.strokeStyle=i%3===0?"#fb774b":"#ffd493";
      g.beginPath();g.arc(215,230,42+i*10,.25*pi,1.55*pi);g.stroke();
    }
    g.fillStyle="#fff2d6";g.font="bold 71px sans-serif";g.fillText("100",17,70);
    g.font="bold 18px sans-serif";g.fillText("PUNGSAN MADANG",19,105);
    g.font="bold 16px sans-serif";g.fillText("SOUNDCHECK",20,358);
  });
  const x=6.47,z=-4.98,stand=c.group(x,0,z,.55);
  box(.94,1.46,.062,jet,0,1.18,0,{to:stand});
  panel(.88,1.35,flat(0xffffff,{map:sign}),0,1.18,.034,{to:stand});
  for(const s of [-1,1]){
    box(.045,.52,.045,jet,s*.32,.26,0,{to:stand});
    box(.071,.052,.44,jet,s*.32,.027,0,{to:stand});
  }
  c.shadow(x,z,1.52,.97);
  c.solid(x-.41,x+.41,z-.4,z+.4);
}

function entrance(c){
  const {TH:T,box,flat,jet,silver,beam}=c;
  // Fit the same mullion pitch, off-centre entrance and lights as the outside.
  const panes=triangles(c,flat(0xbad8e4,{side:T.DoubleSide,transparent:true,opacity:.095,depthWrite:false}),"pungsan-glass");
  for(let i=-28;i<=28;i++){
    const u=i/28,x=u*half,h=height(u);
    const k=panes.row([x,0,0]);panes.row([x,Math.max(.001,h),0]);
    if(i>-28)panes.quad(k-2,k-1,k+1,k);
    if(i%4===0&&h>0)box(.056,h,.069,jet,x,h/2,.023);
  }
  panes.finish();
  box(12.84,.057,.068,jet,0,2.408,.021);
  box(14.57,.057,.073,jet,0,.031,.021);
  const steel=c.mat(0x706f66,.46);
  for(const s of [-1,1]){
    const x=door+s*bay;
    box(.148,2.64,.57,steel,x,1.32,-.204);
    box(.056,2.44,.055,jet,door+s*.031,1.23,-.142);
    box(.032,.94,.035,silver,door+s*.13,1.23,-.23);
    for(const y of [.8,1.66])box(.023,.022,.1,silver,door+s*.13,y,-.185);
    box(1,.071,.07,silver,door+s*.526,.075,-.148);
    c.solid(x-.081,x+.081,-.51,0);
  }
  box(2.26,.202,.6,steel,door,2.56,-.205);
  box(.38,.155,.059,beam,door,2.6,-.53);
  box(.34,.114,.012,flat(0x1b986d),door,2.6,-.565);
  for(const x of [door-.075,door+.075])box(.055,.068,.017,beam,x,2.6,-.575);
  c.shadow(door,-.06,3,.59);
}


// Approximate, static view from just inside the entrance. Positions in metres
// transformed from campus.json (OpenStreetMap contributors). No campus load.
function forecourt(c){
  const {TH:T,mat:M,tex,flat,panel,box,night,rain}=c;
  const sky=night?0x0a1421:rain?0x9ea9b6:0x87b1d8;
  c.scene.background=new T.Color(sky);
  c.scene.fog=new T.Fog(sky,night?18:rain?22:45,night?97:rain?128:192);
  let seed=42;
  const rnd=()=>((seed=Math.imul(seed,1103515245)+12345>>>0)/4294967296);
  const hill=tex(1024,256,(g,w,h)=>{
    const air=g.createLinearGradient(0,0,0,h);
    air.addColorStop(0,night?"#0a1421":rain?"#9ea9b6":"#87b1d8");
    air.addColorStop(.7,night?"#303752":rain?"#ccd5db":"#faf7e8");
    g.fillStyle=air;g.fillRect(0,0,w,h);
    for(let j=0;j<3;j++){
      g.fillStyle=(night?["#162032","#101b2c","#0f1721"]:["#728d97","#526f6b","#405e4d"])[j];
      g.beginPath();g.moveTo(0,h);
      for(let i=0;i<=w;i++)g.lineTo(i,132+24*j+17*Math.sin(i*.035+j*4)+27*Math.sin(i*.011+j*.6)+rnd()*7);
      g.lineTo(w,h);g.closePath();g.fill();
    }
  });
  const backdrop=flat(0xffffff,{map:hill,fog:false});
  for(const a of [-1.22,0,1.22])panel(169,68,backdrop,108*Math.sin(a),15,108*Math.cos(a),{ry:pi+a});
  const lawn=flat(night?0x23332b:0x82975b,{side:T.DoubleSide});
  const walk=flat(night?0x596376:0xbcbab3,{side:T.DoubleSide});
  const road=flat(night?0x303a4c:0x777a79,{side:T.DoubleSide});
  const strip=triangles(c,lawn,"pungsan-lawn");
  // The roundabout is below the lobby. Follow the drop measured in the game.
  const levels=[[0,-.04],[3,-.04],[4,-.29],[6,-1.34],[8,-2.74],[10,-4.16],[12,-5.75],
    [16,-6.71],[21,-6.96],[26,-7.04],[34,-7.16],[43,-7.55],[54,-7.4],[76,-6.4],[96,-5.1]];
  for(const [z,y] of levels){
    const k=strip.row([-99,y,z]);strip.row([99,y,z]);
    if(z)strip.quad(k-2,k-1,k+1,k);
  }
  strip.finish();
  const apron=triangles(c,walk,"pungsan-porch");
  for(const [z,y] of levels.slice(0,4)){
    const k=apron.row([-10,y+.029,z]);apron.row([11.9,y+.029,z]);
    if(z)apron.quad(k-2,k-1,k+1,k);
  }
  apron.finish();
  const ring=triangles(c,road,"pungsan-turn");
  for(let i=0;i<=48;i++){
    const a=2*pi*i/48;
    const arc=r=>[-5.1+Math.sin(a)*r,-7.05-.32*Math.cos(a),33.14+Math.cos(a)*r];
    const k=ring.row(arc(7));ring.row(arc(13));
    if(i)ring.quad(k-2,k-1,k+1,k);
  }
  ring.finish();
  const facade=flat(night?0x151921:0x545960);
  const shade=flat(night?0x111823:0x333e46);
  const panes=flat(night?0xffd790:0x8ba2a6);
  const frame=(x,z,y,w,h,d,yaw,rows,cols)=>{
    const block=c.group(x,y,z,yaw);
    box(w,h,d,facade,0,h/2,0,{to:block,cast:false});
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const m=night&&rnd()>.27?shade:panes;
      box(w/cols*.78,h/rows*.66,.19,m,(i+.5-cols/2)*w/cols,h*(j+.56)/rows,-d/2,{to:block,cast:false});
    }
  };
  frame(-35.3,68.3,-7.05,15.6,8.4,8.69,.238,2,5);
  frame(-37,103,-6.7,44,16.4,14,.2,4,17);
  frame(33,116,-5.3,68,16.4,21,-.33,4,23);
  const crown=tex(256,320,(g,w,h)=>{
    g.fillStyle="#5b463b";g.fillRect(122,124,12,h-124);
    for(let i=0;i<134;i++){
      const t=2*pi*rnd(),r=Math.sqrt(rnd()),x=128+Math.cos(t)*r*104,y=124+Math.sin(t)*r*94;
      const v=Math.floor(68+(190-y)*.32+27*rnd());
      for(let j=0;j<37;j++){
        g.fillStyle="rgb("+Math.floor(.73*v)+","+v+","+Math.floor(.43*v)+")";
        g.beginPath();g.arc(x+21*rnd()-10,y+25*rnd()-10,2+5*rnd(),0,2*pi);g.fill();
      }
    }
  });
  const leaves=flat(night?0x445577:rain?0xbcc9cd:0xffffff,{map:crown,alphaTest:.5,side:T.DoubleSide});
  function tree(x,y,z,h){
    panel(.83*h,h,leaves,x,y+h*.5,z,{ry:Math.atan2(x,z)});
  }
  for(const p of [[2.9,-5.9,13.3,7.9],[9.4,-4.5,9.6,9.35],[15,-3.7,11.3,8.68],
    [-18.6,-6.5,20,10.9],[-22.7,-6.6,29,12],[-42,-6.5,37,11.24]])tree(...p);
  for(let i=0;i<58;i++)tree(-71+144*rnd(),-7.3,47+rnd()*33,8+8*rnd());
}


function stage(c){
  const {TH:T,mat:M,cyl,box,add,jet,black,silver,gold,red,milk,flat,beam}=c;
  // Just enough backline for a small campus band. Leave a continuous aisle
  // between the carpet, the letter board and the inside of the stage wall.
  box(4.64,.014,2.12,M(0x5d2b25),-3.66,.009,-1.32);
  for(const z of [-.34,-2.3])box(4.6,.004,.035,gold,-3.66,.018,z);
  c.solid(-6.19,-1.27,-2.37,-.09);
  function strut(a,b,w,m=silver){
    const p=new T.Vector3(...a),q=new T.Vector3(...b),mid=p.clone().lerp(q,.5);
    const rod=cyl(w,w,q.distanceTo(p),m,mid.x,mid.y,mid.z,{seg:6});
    rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());
  }
  function stand(x,z,h,m=silver){
    cyl(.016,.019,h,m,x,h/2+.023,z);
    for(let i=0;i<3;i++){
      const t=i*2*pi/3;
      strut([x,.218,z],[x+.22*Math.sin(t),.041,z+.22*Math.cos(t)],.014,m);
    }
  }
  for(const [x,z,w,d] of [[-4.5,-1.3,2.7,1.84],[-4.4,-1.55,1.35,.89],[-2.97,-1.1,1.23,1.22],
    [-1.89,-1.72,1.06,1.12],[-5.74,-1.56,1.26,.94],[-1.36,-.65,1.27,.98],[-3.52,-2.02,.74,.56]]){
    c.shadow(x,z,w,d,.024);
  }
  const skin=M(0xedeade,.69),bronze=M(0xd29940,.3,{metalness:.25});
  function drum(x,y,z,r,depth,bass=false){
    const o={seg:20,rx:bass?pi/2:0};
    cyl(r,r,depth,red,x,y,z,o);
    for(const s of [-1,1]){
      const off=s*depth/2;
      const disc=(r,w,k,f)=>cyl(r,r,w,k,x,y+(bass?0:off+s*f),z+(bass?off+s*f:0),o);
      disc(r+.014,.038,silver,0);
      disc(r-.009,.014,skin,.017);
    }
    for(let i=0;i<8;i++){
      const a=2*pi*i/8,v=(r+.013)*Math.sin(a);
      cyl(.009,.009,depth,silver,x+(r+.013)*Math.cos(a),y+(bass?v:0),z+(bass?0:v),{...o,seg:6});
    }
    if(!bass)stand(x,z,y-.09);
  }
  drum(-4.4,.374,-1.52,.338,.45,true);
  cyl(.059,.059,.028,jet,-4.50,.239,-1.782,{rx:pi/2});
  for(const s of [-1,1]){
    strut([-4.4+s*.239,.311,-1.62],[-4.4+s*.45,.04,-1.73],.019);
    drum(-4.4+s*.186,.861,-1.49,.161+.019*s,.22);
  }
  drum(-4.95,.55,-1.03,.228,.39);
  drum(-3.94,.659,-1.02,.203,.15);
  stand(-4.4,-.48,.418,jet);
  cyl(.175,.168,.083,black,-4.4,.458,-.48);
  const hats=[];
  for(const [x,z,h,r] of [[-5.14,-1.88,1.24,.305],[-4.81,-.71,1.15,.23],[-3.80,-1.792,1.144,.26],[-3.63,-1.057,.915,.176]]){
    stand(x,z,h+.032);
    const cym=c.group(x,h,z);
    cym.userData.live=true;
    cyl(.058,r,.037,bronze,0,0,0,{to:cym,seg:21});
    cyl(.021,.067,.034,gold,0,.034,0,{to:cym,seg:13});
    if(r<.18)cyl(.175,.068,.022,bronze,x,h-.045,z);
    hats.push(cym);
  }

  const grille=M(0x34333a,.89);
  const cabinet=(x,z,s)=>{
    c.shadow(x,z,1.23,.96);
    box(.66,.79,.41,black,x,.404+s,z);
    box(.588,.69,.022,grille,x,.402+s,z-.21);
    for(const y of [.293,.612]){
      const r=y<.5?.197:.082;
      cyl(r,r+.015,.049,jet,x,y+s,z-.222,{rx:pi/2});
      cyl(r*.9,r*.81,.031,black,x,y+s,z-.24,{rx:pi/2});
      cyl(r*.44,r*.44,.021,grille,x,y+s,z-.257,{rx:pi/2});
    }
    box(.099,.021,.014,silver,x,.734+s,z-.229);
  };
  for(const x of [-5.74,-1.36]){
    const z=x<-5?-1.56:-.65;
    cabinet(x,z,.03);cabinet(x,z,.835);
  }
  box(.87,.52,.34,jet,-2.89,.289,-.64);
  box(.78,.381,.028,grille,-2.89,.271,-.821);
  box(.8,.071,.04,bronze,-2.89,.512,-.825);
  for(let i=0;i<8;i++)cyl(.013,.015,.022,black,-3.208+.067*i,.51,-.857,{rx:pi/2});
  // Carved electric guitar on a stand.
  const guitar=c.group(-2.98,.379,-1.22,-.29);
  guitar.rotation.z=.16;guitar.rotation.x=.098;
  stand(-2.98,-1.18,.57,jet);
  const contour=new T.Shape();
  contour.moveTo(-.022,.256);
  contour.bezierCurveTo(-.12,.335,-.183,.209,-.152,.084);
  contour.bezierCurveTo(-.12,.003,-.228,-.052,-.19,-.155);
  contour.bezierCurveTo(-.138,-.313,.202,-.247,.196,-.113);
  contour.bezierCurveTo(.201,-.053,.094,.015,.133,.095);
  contour.bezierCurveTo(.186,.211,.116,.255,.075,.155);
  contour.lineTo(-.022,.256);
  const maple=M(0xc78438,.27);
  add(new T.Mesh(new T.ExtrudeGeometry(contour,{depth:.044,bevelSize:.008,bevelThickness:.009,
    curveSegments:6,bevelSegments:1}),maple),0,0,0,{to:guitar});
  const part=(x,y,z,w,h,d,m)=>box(w,h,d,m,x,y,z,{to:guitar});
  part(0,.43,.014,.066,.694,.032,jet);
  part(0,.841,0,.091,.186,.034,maple);
  part(0,.017,-.032,.132,.068,.017,milk);
  part(0,-.074,-.032,.124,.031,.023,jet);
  for(let i=0;i<16;i++)part(0,.17+.036*i,-.009,.067,.004,.005,silver);
  for(let i=0;i<6;i++){
    part((i-2.5)*.009,.383,-.039,.002,.885,.002,silver);
    part(i%2?.055:-.055,.779+.026*i,-.006,.024,.015,.014,silver);
  }
  stand(-3.52,-2.02,1.32,black);
  strut([-3.57,1.29,-2.1],[-3.283,1.57,-1.85],.014,black);
  cyl(.043,.034,.157,black,-3.274,1.581,-1.86,{rx:1.43});
  cyl(.047,.047,.079,silver,-3.274,1.59,-1.958,{rx:1.43});

  const desk=c.group(-1.886,.958,-1.717,-1.234);
  desk.rotation.x=-.415;
  stand(-1.886,-1.717,.90,black);
  const face=(x,y,z,w,h,d,m)=>box(w,h,d,m,x,y,z,{to:desk});
  face(0,0,0,.908,.139,.546,black);
  face(0,.062,0,.874,.036,.504,grille);
  const faders=[];
  for(let i=0;i<8;i++){
    const x=-.379+i*.081;
    face(x,.076,-.012,.016,.019,.23,black);
    face(x,.104,.164,.043,.05,.049,i<4?gold:red);
    const lever=face(x,.097,.033,.051,.029,.039,milk);
    lever.userData.live=true;faders.push(lever);
  }
  face(.303,.086,.037,.198,.025,.33,black);
  const leds=[flat(0x68ffc1),flat(0xffc559),flat(0xff665c)],bars=[];
  for(let i=0;i<3;i++){
    const g=c.group(.241+i*.061,.114,-.104,0,desk);
    g.userData.live=true;
    box(.043,.012,.28,leds[i],0,0,.14,{to:g});bars.push(g);
  }
  face(.008,.087,-.205,.798,.017,.021,beam);
  return performanceControls(c,{faders,bars,hats});
}


let cancel=null;
function quiet(){cancel?.();}
function hidden(){if(document.hidden)quiet();}
function volume(){
  let s=window.__audio?.S;
  if(!s)try{s=JSON.parse(localStorage.getItem("gwanak.audio.v1"));}catch(_){}
  return s?.mute?0:Math.min(1,Math.max(0,(s?.sfx??.8)*(s?.master??.8)));
}

// Short original phrases. No playback until a visitor interacts. The same
// eighth-note clock drives the strips on the desk even when sound is muted.
function synth(layer,fill){
  const Audio=window.AudioContext||window.webkitAudioContext,level=volume();
  if(!Audio||!level||document.hidden)return null;
  let a;
  try{
    a=new Audio();
    if(a.state==="suspended")a.resume().catch(()=>{});
    const beat=.25,start=a.currentTime+.024;
    function note(t,hz,end,duration,amp,wave="sine"){
      const osc=a.createOscillator(),gain=a.createGain(),at=start+t*beat;
      osc.type=wave;osc.frequency.setValueAtTime(hz,at);
      if(end!==hz)osc.frequency.exponentialRampToValueAtTime(end,at+duration*.73);
      gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(level*amp,at+.006);
      gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
      osc.connect(gain);gain.connect(a.destination);osc.start(at);osc.stop(at+duration+.016);
    }
    const noise=a.createBuffer(1,Math.ceil(.14*a.sampleRate),a.sampleRate);
    const values=noise.getChannelData(0);
    let previous=0;
    for(let j=0;j<values.length;j++){
      const v=Math.random()-.5;values[j]=v-previous;previous=v;
    }
    function hit(i,len,amp){
      const at=start+i*beat,voice=a.createBufferSource(),gain=a.createGain();
      voice.buffer=noise;
      gain.gain.setValueAtTime(level*amp,at);gain.gain.exponentialRampToValueAtTime(.0001,at+len);
      voice.connect(gain);gain.connect(a.destination);voice.start(at);voice.stop(at+len+.008);
    }
    const melody=[0,7,12,14,10,7,5,3,7,12,15,19,17,10,7,0];
    for(let i=0;i<(fill?8:32);i++){
      const k=i%8;
      if(fill||i>27){
        const h=[203,180,174,156,196,146,123,91][k];
        note(i,h*1.18,h*.88,.23,.15);
        hit(i,.072,.107);
      }else{
        if(k===0||k===3||k===4)note(i,145,42,.305,.26);
        if(k===2||k===6){hit(i,.135,.204);note(i,190,169,.134,.097,"triangle");}
      }
      hit(i,.047,k%2?.061:.028);
      if(fill)continue;
      if(layer>=2&&(k===0||k===3||k===5||k===7)){
        const hz=[65.41,87.31,110,98][i>>3]*(k===3?1.5:1);
        note(i,hz,hz,.39,.184,"triangle");
      }
      if(layer===3&&i%2===0){
        const hz=261.626*2**(melody[i/2]/12);
        note(i,hz,hz,.427,.128);note(i,hz*2,hz*2,.197,.052);
      }
    }
    return a;
  }catch(_){a?.close().catch(()=>{});return null;}
}
function performanceControls(c,{faders,bars,hats}){
  const prompts=[L("연주 멈춤","Stopped"),L("드럼으로 시작","Start with drums"),
    L("베이스 합류","Add the bass"),L("세 악기가 함께","Full band")];
  let layer=0,playing=false,start=0,audio=null,solo=false,last=-1;
  function set(a){
    for(let i=0;i<bars.length;i++)bars[i].scale.z=a[i]||.018;
    for(let i=0;i<hats.length;i++)hats[i].rotation.x=a[i%3]*.096;
    for(let i=0;i<faders.length;i++)faders[i].position.z=-.077+.144*a[i%3];
  }
  const off=[0,0,0];set(off);
  function play(n,fill){
    quiet();
    if(typeof document!=="undefined"&&document.hidden)return;
    audio=synth(n,fill);
    const now=performance.now();
    playing=true;start=now;solo=fill;last=-1;set([1,n>=2?.66:0,n>=3?.56:0]);
    if(typeof document!=="undefined")document.addEventListener("visibilitychange",hidden);
    cancel=()=>{
      playing=false;cancel=null;
      if(audio)audio.close().catch(()=>{});
      audio=null;set(off);
      if(typeof document!=="undefined")document.removeEventListener("visibilitychange",hidden);
    };
  }
  c.anim(()=>{
    if(!playing)return;
    const t=(performance.now()-start)/250;
    if(t>=(solo?8:32)){quiet();return;}
    const tick=Math.floor(t*6);if(last===tick)return;
    last=tick;
    const s=tick%6,k=tick/6|0;
    set([(.95-.12*s)*(k%2?.61:1),solo||layer<2?0:.52+.34*Math.sin(t*2),
      solo||layer<3?0:.93-.061*(tick%12)]);
  });
  return {
    layer(){
      layer=(layer+1)%4;
      if(layer)play(layer,false);else quiet();
      return prompts[layer];
    },
    fill(){
      layer=0;play(1,true);
      return L("드럼 한 마디 연주 중","Playing a one-bar drum fill");
    }
  };
}
})();
