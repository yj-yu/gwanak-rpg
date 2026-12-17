/* SNU Haedong Advanced Engineering Center, 303.
   https://haec.snu.ac.kr/node/2 and https://haec.snu.ac.kr/node/3
   Public 2F through-hall (393.43 m²), large screen, timber tiers, upper
   galleries and roof structure from the center's photographs. 304, 3F:
   conference room (112 m², 24–28 seats), projector, screen and microphones.
   The footprints approximate the published areas. Proportions, furnishings,
   lift positions and the two-floor kinetic light exhibition are game designs. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-haedong"])return;
const {L}=PlayKit,pi=Math.PI,no={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const hall=L("해동첨단공학관 2층 메인홀","Haedong Main Hall 2F");
const meeting=L("3층 304호 대회의실","3F Conference Room 304");
const lobby=L("2층 메인홀","2F Main Hall"),exit=L("출구","Exit");
const shapes=[L("물결","Wave"),L("매듭","Knot"),L("꽃잎","Petals")];
const hues=[L("바다","Ocean"),L("노을","Sunset"),L("오로라","Aurora")];
const palettes=[["#10d9fa","#5078ff","#d6ffff"],["#ff8951","#eb3469","#ffefaa"],["#5effc2","#bc60ff","#f5d9ff"]];
const ratios=[[1,2],[3,2],[5,4]];
const title=p=>tr(shapes[p.shape])+" / "+tr(hues[p.color]);
const cam=(id,n,yaw=0,pitch=0)=>({id,n,walk:id,yaw,pitch});
const send=L("2층에 보내기","Send to 2F"),pattern=L("파형","Waveform"),palette=L("빛깔","Color");
const sculpture=L("빛의 파동","Light waves"),bleachers=L("계단석","Terraces");

for(const upper of [false,true]){
  const id=upper?"gw-council":"gw-haedong";
  const x=upper?4.48:9,z=upper?6.25:393.43/36,h=upper?3.62:20.5;
  const guides=upper?[
    cam("shape",pattern,0,.28),cam("color",palette,0,.28),cam("send",send,0,.28),
    cam("lift",lobby,pi,-.16)
  ]:[
    cam("wave",sculpture,0,-.19),cam("seats",bleachers,-pi/2,-.22),
    cam("lift",meeting,0,-.11)
  ];
  Rooms.register(id,{
    dong:"303",floor:upper?3:2,first:true,batch:true,icon:"💡",
    n:upper?meeting:hall,sub:upper?
      L("파형과 빛깔을 골라 2층에 보내세요","Choose a waveform and color to send to the hall"):
      L("계단석에서 빛의 파동을 감상하세요","Watch the light waves from the terraces"),
    h,bounds:{x0:-x,x1:x,z0:-z,z1:z},
    spawn:upper?{x:-1.62,z:4.94,cam:-.23,pitch:.035}:{x:-1,z:7.32,cam:-.035,pitch:-.186},
    liftSpawn:upper?{x:1.44,z:4.63,cam:.25,pitch:.023}:{x:6.68,z:-7.76,cam:.986,pitch:-.16},
    cams:[...guides,cam("exit",exit,pi,-.12)],
    build(c){
      const {TH:T,mat:M,box:B,panel:P,tex,visitData:d}=c;
      d.live??={shape:0,color:0};d.preview??={...d.live};
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const dark=M(0x26292e),white=M(0xf7f6ef),metal=M(0x9ba4aa,.4,{metalness:.4});
      const lamp=flat(0xfff7de),edge=M(0x814830),blue=M(0x334756);
      const grain=tex(384,128,(g,w,h)=>{
        g.fillStyle="#d39662";g.fillRect(0,0,w,h);
        for(let i=0;i<560;i++){
          const x=i*43%500-116,y=(i*19.27)%h;
          g.strokeStyle=i%2?"#ffc9955c":"#73361638";
          g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+22,y-.8,x+68,y+2,x+112,y);g.stroke();
        }
      });
      const wood=M(0xfff8e7,.54,{map:grain});
      const kit={...c,id,x,z,h,d,upper,dark,white,metal,lamp,edge,blue,wood,flat};
      architecture(kit);
      if(upper)conference(kit);else atrium(kit);
      for(const isLift of [false,true]){
        const behind=upper||!isLift,s=behind?-1:1,dx=upper?(isLift?2.7:-2.7):isLift?6.68:-1;
        const dz=-s*(z-.32),n=isLift?(upper?lobby:meeting):exit;
        B(2.19,2.94,.24,dark,dx,1.47,dz,no);
        for(const a of [-1,1]){
          B(.962,2.46,.067,isLift?metal:wood,dx+a*.493,1.24,dz+s*.151,no);
          if(!isLift)B(.044,.83,.09,metal,dx+a*.12,1.13,dz+s*.218,no);
        }
        B(.11,.28,.09,dark,dx+1.205,1.27,dz+s*.075);
        B(.044,.044,.021,lamp,dx+1.205,1.25,dz+s*.13);
        const sign=tex(512,94,(g,w,h)=>{
          g.fillStyle=isLift?"#162a34":"#0a654b";g.fillRect(0,0,w,h);
          g.fillStyle="#f8faff";g.font="bold 51px sans-serif";g.textAlign="center";
          g.fillText((isLift?(upper?"▼  ":"▲  "):"↑  ")+tr(n),256,65,461);
        });
        P(1.96,.36,flat(0xffffff,sign),dx,2.695,dz+s*.147,{ry:behind?pi:0});
        c.solid(dx-1.14,dx+1.14,dz-s*.32,dz+s*.28);
        c.spot({id:isLift?"lift":"exit",n,x:dx,z:dz+s*1.98,r:.59,pick:[dx,1.48,dz,2.24,3,.53],fn(){
          if(isLift)IndoorAccess.goFloor(id,upper?"gw-haedong":"gw-council");
          else Rooms.close();
          return false;
        }});
      }
      const nx=upper?-3.78:-5.43,nz=upper?1.57:3.25;
      c.solid(nx-.22,nx+.22,nz-.22,nz+.22);
      c.host({key:id,role:"student",x:nx,z:nz,dir:1.06,top:"#256087",
        name:L("전시 도우미","Exhibition guide"),
        lines:upper?[
          L("영사막 앞 양쪽 조절대로 빛의 움직임과 색을 골라 보세요.","Try the two controls in front of the screen to change the movement and color."),
          L("가운데 버튼으로 보내면 메인홀에서 같은 모양이 빛으로 떠올라요.","Use the middle switch to see your design in lights downstairs.")]:
          [L("여기는 2층 메인홀이에요. 스크린 오른쪽이 엘리베이터예요.","Welcome to the main hall. The lift is to the right of the screen."),
           L("304호에서 빛의 파동을 직접 디자인해 보세요.","Design your own light waves in room 304.")]});
    }
  });
}

function architecture(c){
  const {TH:T,scene,mat:M,box:B,tex,upper,x,z,h,white,dark,lamp,low}=c;
  // Tiled floor with baked soft contact shadows, including on low settings.
  const floor=tex(low?512:1024,low?640:1024,(g,w,H)=>{
    g.scale(w/(2*x),H/(2*z));g.translate(x,z);
    g.fillStyle="#857e76";g.fillRect(-x,-z,x*2,z*2);
    for(let i=-12;i<12;i++)for(let j=-14;j<14;j++){
      const a=(i*71+j*j*59)%6;
      g.fillStyle=upper?'rgb('+(125+a)+','+(124+a)+','+(117+a)+')':'rgb('+(209+a)+','+(205+a)+','+(196+a)+')';
      g.fillRect(i*.9,j*.9,.89,.89);
    }
    for(let i=0;i<9000;i++){
      g.fillStyle=i%2?"#fff2":"#37271119";
      g.fillRect(2*x*((i*71%997)/997-.5),2*z*((i*i*167%1013)/1013-.5),.026,.018);
    }
    function shade(a,b,w,l,strength){
      g.save();g.translate(a,b);g.scale(w,l);
      const t=g.createRadialGradient(0,0,0,0,0,1);t.addColorStop(0,"#21160d");t.addColorStop(1,"#21160d00");
      g.fillStyle=t;g.globalAlpha=strength;g.fillRect(-1,-1,2,2);g.restore();
    }
    for(const s of [-1,1]){
      shade(x*s,0,1,z*1.75,.42);shade(0,z*s,x*1.6,1.1,.42);
      if(upper){
        shade(s*.96,0,1.82,5,.84);
        for(let j=0;j<10;j++)shade(s*1.62,(j-4.5)*.69,.51,.53,.68);
        for(const j of [-1,1])shade(j*.43,s*3.77,.6,.54,.56);
      }
    }
    if(!upper){
      shade(5.94,0,3.13,9.49,.78);shade(-1,-9.52,5.37,1.39,.58);
      for(let j=-2;j<=2;j++)shade(-7.72,j*4,1.44,1.38,.82);
      g.transform(1,.21,-.3,1,-2,-5);g.fillStyle="#fff4cc6b";
      for(let i=0;i<4;i++)for(let j=0;j<5;j++)g.fillRect(2.12*i,1.74*j,1.95,1.55);
    }
  });
  c.shell({floor:M(0xffffff,.71,{map:floor}),wall:white,ceil:white,lights:[],
    sky:0xfffcf7,ground:0xe1d5ca,amb:upper?1.46:1.69});
  const sun=new T.DirectionalLight(0xffecd7,upper?1.43:1.74);
  sun.position.set(upper?7:-8,13,6);scene.add(sun);
  if(!low){
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.018;
    const size=upper?8:15;
    Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:.1,far:45});
  }
  for(const s of [-1,1]){
    B(.077,.128,2*z,dark,s*(x-.05),.064,0,no);
    B(x*2,.125,.082,dark,0,.064,s*(z-.05),no);
    if(upper){
      for(let j=-2;j<=2;j++){
        B(.54,.09,1.47,dark,s*2.28,h-.081,j*2.34,no);
        B(.501,.035,1.415,lamp,s*2.28,h-.141,j*2.34,no);
      }
    }
  }
}

// One analytic curve drives the projector preview, hall and moving lamps.
function trace(p,t,out){
  const [a,b]=ratios[p.shape];
  out.x=Math.cos(a*t+.4);out.y=Math.sin(b*t);
}
function draw(g,p){
  const [start,end,accent]=palettes[p.color];
  const bg=g.createLinearGradient(0,0,0,540);
  bg.addColorStop(0,"#071326");bg.addColorStop(1,"#101b35");
  g.fillStyle=bg;g.fillRect(0,0,960,540);
  g.fillStyle="#8098bd5e";
  for(let i=0;i<48;i++)for(let j=0;j<27;j++)g.fillRect(10+i*20,10+j*20,1.3,1.3);
  const ink=g.createLinearGradient(135,0,810,0);
  ink.addColorStop(0,start);ink.addColorStop(.55,accent);ink.addColorStop(1,end);
  const uv={};
  g.strokeStyle=ink;
  for(let i=-10;i<=10;i++){
    g.globalAlpha=i===0?1:.17;g.lineWidth=i===0?4:1.7;g.beginPath();
    for(let j=0;j<=440;j++){
      trace(p,j*pi/220,uv);
      g.lineTo(480+uv.x*(317+i*3.2),270+uv.y*(173-i*1.8));
    }
    g.stroke();
  }
  g.globalAlpha=1;g.fillStyle=accent;g.font="bold 24px monospace";g.textAlign="left";
  g.fillText("303    /    HAEDONG",28,39);
  g.textAlign="right";g.fillText(ratios[p.shape].join(" : "),927,39);
  g.textAlign="center";g.font="bold 29px sans-serif";g.fillText(title(p),480,514,740);
}

function atrium(c){
  const {TH:T,box:B,panel:P,tex,h,z,d,wood,edge,dark,metal,white,blue,lamp,flat,solid,spot}=c;
  // Left gallery and the tall, offset timber frame above the entrance.
  const sky=flat(0xd0e9ff,tex(128,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,"#81bae2");grad.addColorStop(1,"#fff8e4");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
  }));
  const glazing=flat(0xffffff,tex(128,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,"#22303e");grad.addColorStop(.6,"#657d87");grad.addColorStop(1,"#354053");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.fillStyle="#d4e5ed1c";g.beginPath();g.moveTo(0,82);g.lineTo(w,47);g.lineTo(w,115);g.lineTo(0,151);g.fill();
    g.fillStyle="#fff3df90";g.fillRect(10,31,100,4);
  }));
  for(let j=-2;j<=2;j++){
    B(1.14,4.43,1.14,white,-7.72,2.215,j*4);
    B(1.27,.12,1.27,metal,-7.72,.062,j*4,no);
    solid(-8.37,-7.08,j*4-.65,j*4+.65);
  }
  for(let j=-4;j<5;j++){
    P(2.17,3.11,glazing,-8.82,1.69,j*2.2,{ry:pi/2});
    B(.12,3.25,.088,dark,-8.72,1.7,j*2.2-1.09,no);
  }
  solid(-9,-8.7,-z,z);
  for(let i=0;i<4;i++){
    const y=4.1+i*4.04;
    B(2.41,.42,2*z,white,-7.77,y,0,no);
    B(1.43,.4,2*z,white,8.28,y,0,no);
    B(.088,.065,2*z,lamp,7.61,y-.218,0,no);
    for(let j=-6;j<=6;j++){
      P(1.61,3.85,glazing,8.81,y+2,j*1.64,{ry:-pi/2});
      B(.12,3.83,.074,dark,8.68,y+2,j*1.64-.819,no);
      B(.05,1.19,.05,metal,7.65,y+.755,j*1.64,no);
    }
    for(let j=0;j<4;j++)B(.059,.056,2*z,dark,7.65,y+.45+j*.29,0,no);
    B(.12,.07,2*z,lamp,-6.68,y-.218,0,no);
    for(let j=-5;j<=5;j++){
      P(1.85,3.76,glazing,-8.2,y+2.1,j*1.91,{ry:pi/2});
      B(.59,3.74,.083,dark,-7.94,y+2.1,j*1.91-.95,no);
    }
    for(let j=-3;j<=3;j++){
      B(.34,3.82,.37,wood,-6.92,y+2,j*3.28,no);
      B(.63,.3,.64,white,-6.92,y+.26,j*3.28,no);
    }
    for(const side of [1,-1]){
      const near=side===-1;
      if(i===0)continue;
      B(near?17.8:15,.33,1.24,white,near?0:.47,y,side*(z-.67),no);
      for(let j=-4;j<=4;j++){
        P(1.64,3.73,glazing,.51+j*1.69,y+2,side*(z-.28),{ry:near?0:pi});
        B(.11,3.73,.17,dark,.51+j*1.69-.84,y+2,side*(z-.4),no);
      }
      for(let j=-6;j<=6;j++)B(.055,1.14,.055,metal,.55+j*1.17,y+.7,side*(z-1.32),no);
      B(14.42,.075,.1,dark,.55,y+1.25,side*(z-1.32),no);
      for(let j=0;j<3;j++)B(14.42,.027,.045,metal,.55,y+.38+j*.29,side*(z-1.32),no);
    }
    for(let j=-7;j<=7;j++)B(.061,1.14,.061,metal,-6.62,y+.7,j*1.51,no);
    for(let j=0;j<4;j++)B(.069,.051,2*z,dark,-6.62,y+.38+j*.29,0,no);
  }
  P(15.87,2*z,sky,.82,h-.04,0,{rx:pi/2});
  for(let j=-3;j<=3;j++){
    const a=j*3.23;
    B(15.78,.49,.31,wood,.92,h-.39,a,no);
    B(.37,15.7,.45,wood,8.22,12.05,a,no);
    B(.35,6.83,.26,wood,6.07,17.15,a,{rz:.72,cast:false});
    B(18.04,.32,.24,wood,0,12.21,a,no);
    for(let k=0;k<4;k++)B(.89,.041,.16,lamp,k*4.12-5.27,12.03,a,no);
  }
  for(let j=-3;j<=3;j++)B(.11,.12,2*z,metal,1+j*2.46,h-.12,0,no);
  // Stepped timber seating with slim worktops and a separate stair run.
  B(.24,4.2,21.6,white,8.86,2.1,0,no);
  for(let row=0;row<8;row++){
    const a=4.42+row*.61,y=(row+1)*.43;
    B(.61,y,11.3,wood,a,y*.5,-1.01,no);
    B(.62,.062,11.31,edge,a,y-.046,-1.01,no);
    B(.63,.055,11.33,wood,a,y+.021,-1.01,no);
    for(let k=0;k<3;k++){
      const level=y-(2-k)*.43/3,px=a+(k-1)*.203;
      B(.203,level,1.42,wood,px,level*.5,5.38,no);
      B(.022,.038,1.42,edge,px-.099,level-.041,5.38,no);
    }
    if(row%2===0)for(const dz of [-5.22,-2.41,.4,3.21]){
      B(.39,.064,2.16,wood,a,y+.34,dz);
      for(const u of [-1,1])B(.062,.351,.071,dark,a,y+.18,dz+u*.86);
    }
  }
  solid(4.09,9,-6.68,6.13);
  for(let i=-2;i<=2;i++){
    B(.067,.56,.067,dark,8.72,3.73,i*2.53,no);
  }
  B(.072,.052,13,dark,8.72,3.71,0,no);
  spot({id:"seats",n:L("계단석에서 보기","View from the terraces"),x:2.31,z:1.7,r:.93,pick:[6.48,1.31,-.23,4.76,2.6,12.63],fn(){
    const action={n:L("일어서기","Stand up"),fn(){end();return false;}};
    const end=c.follow(action,(_,cam)=>{
      cam.position.set(7.26,3.81,3.52);cam.lookAt(-2.7,3.84,-7.9);
    });
    return false;
  }});
  // Timber screen wall and the clear path at its right to the lift.
  B(11.19,7.1,.39,edge,-1.12,3.55,-z+.4,no);
  // Mipmapped slats stay stable even at a phone's lower render resolution.
  const slats=tex(320,512,(g,w,h)=>{
    g.fillStyle="#744327";g.fillRect(0,0,w,h);
    for(let i=0;i<10;i++){
      const a=i*32;
      g.fillStyle=["#ce8e5d","#d4996a","#d49869"][i%3];
      g.fillRect(a,0,28,h);g.fillStyle="#f3bd8b";g.fillRect(a,0,2,h);
      for(let k=0;k<28;k++){
        g.fillStyle=(k*i)%3?"#8f543521":"#f3c29638";
        g.fillRect(a+(k*37)%26,(k*137)%540-94,1,188);
      }
    }
  },11,1);
  P(11.18,7.09,c.mat(0xffffff,.59,{map:slats}),-1.12,3.55,-z+.602);
  B(11.08,.095,.093,lamp,-1.12,6.97,-z+.68,no);
  B(7.27,4.24,.26,dark,-1,3.47,-z+.788,no);
  const screen=flat(0xffffff,tex(960,540,g=>draw(g,d.live)));
  P(7.04,3.96,screen,-1,3.47,-z+.934);
  for(const s of [-1,1]){
    B(.48,1.19,.48,dark,-1+s*4.29,3.63,-z+.77,no);
    for(let i=0;i<13;i++)B(.35,.032,.031,blue,-1+s*4.29,3.09+.089*i,-z+1.015,no);
  }
  B(8.5,.17,.84,dark,-1,.086,-z+1.17,no);
  B(8.29,.028,.031,lamp,-1,.11,-z+1.599,no);
  solid(-6.74,4.45,-z,-z+1.62);
  // Only the light train moves. Its trail and lit cores use two instance
  // draws and no per-frame texture uploads. Preserve its phase on transfer.
  const count=45,colors=palettes[d.live.color];
  const balls=new T.InstancedMesh(new T.SphereGeometry(1,12,8),flat(0xffffff),count);
  const glow=tex(64,64,(g,w,h)=>{
    const grad=g.createRadialGradient(32,32,0,32,32,32);
    grad.addColorStop(0,"#fff");grad.addColorStop(.25,"#ffffff60");grad.addColorStop(1,"#ffffff00");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
  });
  const flare=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
  }),count);
  for(const obj of [balls,flare]){
    obj.frustumCulled=false;c.scene.add(obj);obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for(let i=0;i<count;i++)obj.setColorAt(i,new T.Color(colors[2]).lerp(new T.Color(colors[0]),i/count));
  }
  d.phase??=0;
  const matrix=new T.Matrix4(),uv={};
  function pose(){
    for(let i=0;i<count;i++){
      const a=d.phase-i*.023,r=.105*(1-i/count)+.007;
      trace(d.live,a,uv);
      const x=-1+uv.x*317*7.04/960,y=3.47-uv.y*173*3.96/540,b=-z+1.19+.122*Math.cos(a*4);
      balls.setMatrixAt(i,matrix.makeScale(r,r,r).setPosition(x,y,b));
      flare.setMatrixAt(i,matrix.makeScale(7*r,7*r,1).setPosition(x,y,b+.09));
    }
    balls.instanceMatrix.needsUpdate=flare.instanceMatrix.needsUpdate=true;
  }
  pose();
  c.anim((_,dt)=>{if(!d.paused){d.phase=(d.phase+dt*.74)%(pi*2);pose();}});
  const pause=L("빛 멈추기","Freeze light"),play=L("빛 움직이기","Move light");
  spot({id:"wave",n:d.paused?play:pause,x:-1,z:-.35,r:1.41,pick:[-1,3.47,-z+1,7.32,4.3,.91],fn(s){
    d.paused=!d.paused;s.n=d.paused?play:pause;return title(d.live);
  }});
  B(1.32,.013,.43,metal,-1,.011,-.35,no);
  for(let j=-2;j<=2;j++)B(.057,.015,.226,lamp,-1+j*.15,.023,-.35,no);
  // Glazed entrance and the landing behind the player.
  for(let j=-4;j<=4;j++){
    const a=j*1.93;
    P(1.92,6.98,sky,a,3.56,z-.096,{ry:pi});
    B(.095,7.22,.126,dark,a-.956,3.61,z-.19,no);
  }
  for(let j=1;j<=3;j++)B(17.94,.089,.134,dark,0,j*2.34,z-.189,no);
}

function conference(c){
  const {box:B,cyl:C,panel:P,spot,solid,tex,wood,white,metal,blue,lamp,dark,flat,d}=c;
  // 24 upholstered swivel seats, sockets, individual writing pads and microphones.
  B(2.35,.122,6.96,wood,0,.752,0);
  B(2.31,.062,6.93,dark,0,.666,0);
  B(.36,.021,5.39,dark,0,.82,0);
  for(const s of [-1,1])for(const a of [-1,1])B(.17,.64,.62,metal,s*.88,.32,a*2.77);
  for(const s of [-1,1]){
    for(let j=0;j<10;j++){
      const z=(j-4.5)*.69,x=1.64*s;
      B(.55,.104,.54,blue,x,.45,z);
      B(.115,.58,.54,blue,1.91*s,.742,z,{rz:-s*.092,cast:false});
      C(.041,.052,.35,metal,x,.207,z,no);C(.259,.26,.042,dark,x,.044,z,no);
      for(const side of [-1,1])B(.32,.061,.043,dark,x,.624,z+side*.253,no);
      B(.311,.023,.26,dark,.856*s,.828,z,no);
      B(.286,.012,.233,white,.86*s,.845,z,no);
      B(.238,.024,.019,blue,.85*s,.861,z+.079,{ry:s*.182,cast:false});
      B(.128,.043,.087,dark,.46*s,.843,z);
      C(.009,.012,.21,dark,.508*s,.942,z,{rz:-s*.44,cast:false});
      C(.023,.021,.064,dark,.568*s,1.047,z,{rz:-s*.75,cast:false});
    }
    for(const a of [-1,1]){
      const x=a*.436,z=s*3.77;
      B(.55,.104,.54,blue,x,.45,z);
      B(.54,.58,.115,blue,x,.742,s*4.01,{rx:s*.09,cast:false});
      C(.041,.052,.35,metal,x,.207,z,no);C(.26,.26,.042,dark,x,.044,z,no);
    }
  }
  solid(-2.02,2.02,-3.44,3.44);solid(-.76,.76,-4.12,4.12);
  B(.062,.35,.061,metal,0,3.45,.26,no);
  B(.62,.17,.48,white,0,3.204,.26);C(.076,.076,.056,blue,0,3.198,.008,{rx:pi/2});
  for(let i=-3;i<=3;i++){
    B(.18,3.58,1.66,wood,-4.36,1.79,i*1.71,no);
    B(.15,.049,1.65,lamp,-4.32,3.39,i*1.71,no);
  }
  const trees=flat(0xffffff,tex(1024,256,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,"#b8ddfa");sky.addColorStop(.49,"#fff3d6");
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    for(let j=0;j<3;j++){
      g.fillStyle=["#aec1c6","#719492","#406a64"][j];
      for(let i=0;i<w;i++){
        const y=84+j*38+33*Math.cos(.012*i+1.41*j)+9*Math.sin(.064*i)+4*Math.cos(.19*i);
        g.fillRect(i,y,1,h-y);
      }
    }
    for(let i=0;i<1450;i++){
      g.fillStyle=["#184638","#558350","#79934a","#8fa24c"][i%4];
      g.beginPath();g.arc(i*433%w,181+i*i*19%104+21*Math.cos(i*433%w*.044),4+i%12,0,2*pi);g.fill();
    }
  }));
  P(11.62,2.52,trees,4.4,1.95,0,{ry:-pi/2});
  for(let j=-4;j<=4;j++)B(.21,2.64,.076,dark,4.28,1.94,j*1.45,no);
  for(let j=0;j<6;j++)B(.25,.073,11.63,white,4.23,3.16-j*.091,0,{rz:.132,cast:false});
  B(.43,.075,11.65,wood,4.26,.648,0,no);solid(4,4.48,-5.87,5.87);
  const preview=tex(960,540,g=>draw(g,d.preview));
  B(4.68,2.74,.119,dark,0,1.92,-6.04,no);
  const display=flat(0xffffff,preview);
  P(4.54,2.554,display,0,1.92,-5.968);
  function refresh(){
    draw(preview.image.getContext("2d"),d.preview);preview.needsUpdate=true;
  }
  for(const i of [-1,0,1]){
    const id=i===0?"send":i<0?"shape":"color",n=i===0?send:i<0?pattern:palette;
    const x=i*1.63;
    B(.86,.068,.59,wood,x,.859,-5.42);B(.38,.84,.41,metal,x,.418,-5.42);
    B(.75,.16,.51,dark,x,.951,-5.42);
    B(.067,.28,.052,metal,x,1.104,-5.64,no);
    B(.636,.427,.042,dark,x,1.306,-5.64,no);
    P(.595,.335,display,x,1.334,-5.616);
    const caption=tex(384,48,(g,w,h)=>{
      g.fillStyle="#192433";g.fillRect(0,0,w,h);
      g.fillStyle="#ffffff";g.font="bold 35px sans-serif";g.textAlign="center";
      g.fillText(tr(n),w/2,37,350);
    });
    P(.5,.062,flat(0xffffff,caption),x,1.132,-5.616);
    C(.14,.15,.093,flat([0x54ecff,0xffc36b,0xf77baf][i+1]),x,1.052,-5.35,no);
    for(let j=-2;j<=2;j++)B(.038,.034,.025,lamp,x+j*.066,.958,-5.155,no);
    solid(x-.45,x+.45,-5.74,-5.11);
    spot({id,n,x,z:-4.57,r:.54,pick:[x,.767,-5.42,.94,1.534,.65],fn(){
      if(!i){
        d.live={...d.preview};d.paused=false;d.phase=0;
        return tr(L("2층 상영 중","On display on 2F"))+"   "+title(d.live);
      }
      d.preview[id]=(d.preview[id]+1)%3;refresh();return title(d.preview);
    }});
  }
}
})();
