/* Building 60. A fictional visitor hall for the game, with a room-local
   number dispenser. No appointments, persistent items or server requests. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-admin"])return;
const K=window.PlayKit,{L}=K;
Rooms.register("gw-admin",{
  dong:"60",first:true,batch:true,icon:"🏛️",
  n:L("행정관 방문 안내 홀","Administration Hall"),
  sub:L("60동 1층, 오른쪽 발권기에서 번호표를 뽑아 보세요","Bldg 60, 1F. Take a ticket on the right"),
  bounds:{x0:-8,x1:8,z0:-7,z1:7},h:5.85,
  spawn:{x:0,z:5.38,cam:0,pitch:-.068},
  cams:[
    {id:"desk",n:L("안내 데스크","Reception"),pos:[-2.74,1.77,2.38],look:[.36,1.34,-2.11]},
    {id:"ticket",n:L("번호표 발권기","Ticket kiosk"),pos:[2.48,1.51,1.73],look:[2.98,1.23,.53]},
    {id:"seats",n:L("창가 소파","Window seats"),pos:[-5.13,1.2,2.91],look:[-7.4,1.63,-.74]}
  ],
  build(c){
    const {TH:T,scene,low,mat,box,cyl,panel,tex,solid,spot,group}=c;
    const pi=Math.PI,TAU=2*pi,sides=[-1,1],en=window.I18N?.lang==="en";
    const text=(ko,other)=>en?other:ko;
    const h=K.hour(),night=h<6||h>=19,dusk=!night&&(h>=17||h<8),wet=K.rain();
    let seed=6060;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const basic=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
    const no={cast:false},cream=mat(0xf0eadc),trim=mat(0xd9b26a,.34,{metalness:.44});
    const bronze=mat(0x765830,.37,{metalness:.31}),navy=mat(0x142f49,.61),black=mat(0x1a2429,.49);
    const slate=mat(0x485861),paper=mat(0xfff8e8),amber=basic(0xffdfa0),glow=basic(0xfff5d8);
    const walnut=mat(0x553725),oak=mat(0xb27a4c,.68),pearl=mat(0xc8b599,.48),bark=mat(0x82553a);
    const draw=(g,s,x,y,size,col,max,font="sans-serif",weight=600)=>{
      g.fillStyle=col;g.font=weight+" "+size+"px "+font;g.textAlign="center";g.fillText(s,x,y,max);
    };
    // Aggregate and brass inlay, with the mullion pattern and occlusion baked
    // beneath each piece of furniture, also used when shadow maps are disabled.
    const floor=tex(low?704:1024,low?616:896,(g,w,h)=>{
      g.scale(w/16,h/14);g.translate(8,7);
      g.fillStyle="#766f65";g.fillRect(-8,-7,16,14);
      for(let k=-8;k<8;k++)for(let j=-7;j<7;j++){
        const v=156+Math.floor(10*rand());g.fillStyle="rgb("+v+","+(v-7)+","+(v-17)+")";
        g.fillRect(k,j,.986,.988);g.fillStyle="#ffffff35";g.fillRect(k,j,.985,.018);
      }
      g.lineWidth=.023;
      for(const r of [2.59,2.66,3.05,3.12]){
        g.strokeStyle=r>3?"#cca46a":"#796040";
        g.beginPath();g.arc(0,-2.2,r,0,TAU);g.stroke();
      }
      for(let i=0;i<96;i++){
        g.save();g.translate(0,-2.2);g.rotate(i*TAU/96);
        g.fillStyle=i%8?"#e1bd79":"#745434";g.fillRect(-.024,2.71,.048,i%8?.13:.28);g.restore();
      }
      for(const s of sides){g.fillStyle="#735637";g.fillRect(s*1.04,1,.022,6);g.fillStyle="#dfc17f";g.fillRect(s*1.09,1,.023,6);}
      if(!night&&!wet){
        g.save();g.transform(1,.335,0,1,-8,-2.68);
        const p=g.createLinearGradient(0,0,13,0);
        p.addColorStop(0,"#fff9dce3");p.addColorStop(.6,dusk?"#ffb95588":"#fff5cb88");p.addColorStop(1,"#ffe8b300");
        g.fillStyle=p;g.shadowBlur=8;g.shadowColor="#fffada98";
        for(let j=-4;j<4;j++)for(const [x,d] of [[.43,2.94],[3.55,5.33],[9.08,3.36]])g.fillRect(x,j*1.6+.03,d,1.44);
        g.restore();
      }
      const shadow=(x,z,a,b,k)=>{
        g.save();g.translate(x,z);g.scale(a,b);g.globalAlpha=k;
        const p=g.createRadialGradient(0,0,.07,0,0,1);
        p.addColorStop(0,"#150e08");p.addColorStop(.55,"#23170faa");p.addColorStop(1,"#23170f00");
        g.fillStyle=p;g.fillRect(-1,-1,2,2);g.restore();
      };
      shadow(0,-2.2,3.18,3.18,1);shadow(.9,-1.84,3.35,2.5,.51);
      shadow(2.98,.48,.82,.72,.97);shadow(3.36,.74,1.01,.56,.63);
      for(const s of sides){
        for(const z of [-1.83,2.18])shadow(6.73*s,z,1.1,2.37,.99);
        shadow(5.48*s,.21,.77,.77,.78);
        for(const z of [-4.73,4.8])shadow(6.53*s,z,1.01,1.02,.9);
        shadow(s*4,-6.64,8.06,.8,.59);shadow(s*4,6.82,7,.7,.72);
        for(const z of [-5.8,0,5.8])shadow(7.69*s,z,.94,1.38,.86);
        shadow(4.68*s,-5.6,1.23,1.14,.87);
      }
      shadow(3.56,-4.25,.98,.76,.84);
      const im=g.getImageData(0,0,w,h),a=im.data;
      for(let i=0;i<a.length;i+=4){
        const v=(rand()-.5)*12+(rand()<.026?(rand()-.4)*95:0);a[i]+=v;a[i+1]+=v;a[i+2]+=v;
      }
      g.putImageData(im,0,0);
    });
    const stone=tex(512,512,(g,w,h)=>{
      g.fillStyle="#d2c8b7";g.fillRect(0,0,w,h);
      for(let k=0;k<28;k++){
        let y=rand()*740-190;g.beginPath();g.moveTo(0,y);
        for(let x=0;x<=w;x+=4){y+=rand()*9-3.1;g.lineTo(x,y+Math.sin(x*.04+k)*7);}
        g.strokeStyle=k%3?"#fffef52e":"#826d5d20";g.lineWidth=rand()**3*5+.4;g.stroke();
      }
      const shade=g.createLinearGradient(0,0,0,h);
      shade.addColorStop(0,"#64472955");shade.addColorStop(.1,"#ffefcf3b");shade.addColorStop(.86,"#00000000");
      shade.addColorStop(1,"#27160762");g.fillStyle=shade;g.fillRect(0,0,w,h);
    },3,1);
    const limestone=mat(0xfffdf5,.58,{map:stone});
    c.shell({floor:mat(0xffffff,.43,{map:floor}),wall:limestone,ceil:0xe2daca,lights:[],
      amb:night?.84:1.29,sky:night?0xb8cbf3:0xfff8ed,ground:0xd1c4aa});
    const sun=new T.DirectionalLight(dusk?0xffd49a:0xfff7e1,night?.39:wet?.95:1.65);
    sun.position.set(-9,7,3);scene.add(sun);
    const fill=new T.DirectionalLight(0xffead2,night?1.03:.82);fill.position.set(1,5,5);scene.add(fill);
    const halo=new T.PointLight(0xffdc9d,night?13:8,8,2);halo.position.set(0,3.26,-2.2);scene.add(halo);
    // The view of the lawn wraps onto the rear corner bays.
    const lawn=tex(1024,512,(g,w,h)=>{
      const sky=g.createLinearGradient(0,0,0,h*.63);
      sky.addColorStop(0,night?"#12223d":wet?"#8396a4":dusk?"#7f98be":"#7eb7da");
      sky.addColorStop(1,night?"#5d708a":dusk?"#ffbc76":"#fff4cf");g.fillStyle=sky;g.fillRect(0,0,w,h);
      for(let k=0;k<3;k++){
        g.fillStyle=(night?["#323e55","#24344d","#192d3f"]:["#7f9ca6","#648682","#456958"])[k];
        g.beginPath();g.moveTo(0,h);
        for(let x=0;x<w+4;x+=3)g.lineTo(x,166+36*k+22*Math.sin(x*.017+k*3)+19*Math.cos(x*.026-k)-rand()*7);
        g.lineTo(w,h);g.fill();
      }
      for(const x of [61,451,736]){
        g.fillStyle=night?"#334250":"#ddd5c3";g.fillRect(x,218,213,108);
        for(let j=0;j<4;j++)for(let k=0;k<11;k++){
          g.fillStyle=night?(rand()<.35?"#ffcf77":"#182b48"):(rand()<.3?"#7e939e":"#4e6c7b");
          g.fillRect(x+6+k*18,225+j*22,16,15);
        }
      }
      g.fillStyle=night?"#202e2a":"#889d4e";g.fillRect(0,312,w,200);
      for(let i=0;i<4100;i++){
        g.fillStyle=i%2?"#fff99721":"#142f271f";g.fillRect(rand()*w,312+rand()*200,rand()*17,1);
      }
      g.fillStyle=night?"#454851":"#e2d6bd";g.fillRect(0,348,w,14);g.fillRect(0,456,w,38);
      const autumn=K.season()==="autumn";
      for(let j=0;j<=40;j++){
        const x=j*26+rand()*8,b=328+rand()*17,r=26+32*rand()+(j%10===0?41:0);
        g.fillStyle="#382d21";g.fillRect(x-3,b-1.8*r,6,1.8*r);
        for(let i=0;i<207;i++){
          const a=rand()*TAU,t=Math.sqrt(rand()),dx=Math.sin(a)*t,dz=Math.cos(a)*t;
          const hue=autumn?17+rand()*31:78+rand()*47,l=(night?12:39)-14*dz-8*dx+rand()*12;
          g.fillStyle="hsl("+hue+",40%,"+l+"%)";g.beginPath();g.arc(x+r*dx,b-1.71*r+dz*r,3+rand()*8,0,TAU);g.fill();
        }
      }
      g.fillStyle=night?"#12163280":"#ffefc62e";g.fillRect(0,0,w,h);
    });
    const vista=basic(0xffffff,lawn);
    panel(12.8,5.38,vista,-7.96,2.92,0,{ry:pi/2});
    for(let i=-4;i<=4;i++)box(.113,5.5,.069,black,-7.882,2.92,i*1.6,no);
    for(const y of [.31,1.22,4.51,5.49])box(.146,.067,12.84,black,-7.87,y,0,no);
    box(.36,.38,13.2,cream,-7.79,.19,0,no);
    // Fluted pilasters, gold shadow gaps, high bays.
    for(const s of sides){
      panel(3.19,5.02,vista,s*6.32,2.93,-6.954);
      for(const k of [-1,0,1])box(.063,5.32,.13,black,s*6.32+k*1.536,2.95,-6.9,no);
      for(const y of [1.17,4.45])box(3.31,.06,.11,black,s*6.32,y,-6.87,no);
      for(const z of [-5.8,0,5.8]){
        box(.52,5.85,.58,limestone,s*7.72,2.925,z,no);
        box(.62,.24,.74,bronze,s*7.66,.12,z,no);
        box(.66,.25,.82,pearl,s*7.64,5.67,z,no);
        for(let i=-3;i<=3;i++)box(.05,5.35,.024,pearl,s*7.452,2.898,z+i*.08,no);
      }
      for(let j=0;j<13;j++){
        const x=s*(3.38+.272*j);
        box(.111,.271,14,oak,x,5.709,0,no);
        if(j%6===0)box(.062,.021,13.88,glow,x,5.568,0,no);
      }
      box(.17,.42,14,cream,s*3.03,5.639,0,no);
      box(.036,.036,14,amber,s*2.932,5.701,0,no);
      for(let j=0;j<7;j++){
        const z=-6+j*2;
        box(.43,.055,.43,bronze,s*2.47,5.796,z,no);
        box(.363,.062,.363,glow,s*2.47,5.789,z,no);
      }
      box(.87,5.85,.88,limestone,s*4.68,2.925,-5.6,no);
      box(.997,.241,1.01,bronze,s*4.68,.121,-5.6,no);
      box(.984,.041,.97,trim,s*4.68,.261,-5.6,no);
      box(1.05,.46,1.07,cream,s*4.68,5.62,-5.6,no);
      solid(s*4.18,s*5.18,-6.1,-5.1);
      solid(s*7.38,s*8,-7,7);
    }
    for(let i=-13;i<=13;i++){
      box(.257,5.81,.25,i%3===0?oak:bark,i*.281,2.919,-6.831,no);
      box(.032,5.8,.048,walnut,i*.281-.092,2.918,-6.693,no);
    }
    for(const s of sides)box(.055,5.72,.09,amber,s*3.847,2.92,-6.705,no);
    box(6.22,2.03,.216,navy,0,2.42,-6.497,no);
    const title=tex(1024,320,(g,w,h)=>{
      const bg=g.createLinearGradient(0,0,w,h);
      bg.addColorStop(0,"#09233c");bg.addColorStop(.42,"#173c56");bg.addColorStop(1,"#092138");
      g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle="#d1ae73";g.lineWidth=3;g.strokeRect(8,8,w-16,h-16);
      g.fillStyle="#d5b071";g.fillRect(259,48,2,222);
      draw(g,"60",132,192,143,"#edca89",210,"serif");
      draw(g,"B U I L D I N G",132,249,19,"#ffeecc",205);
      draw(g,"S E O U L   N A T I O N A L   U N I V E R S I T Y",632,87,21,"#f1dcb8",658);
      draw(g,text(L("서울대학교 행정관","Administration Hall"),"Administration Hall"),632,194,79,"#fff8e4",692);
      draw(g,"I N F O R M A T I O N     /     1 F",632,259,25,"#e1c28a",597);
    });
    panel(6.142,1.94,basic(0xffffff,title),0,2.42,-6.374);
    for(const y of [1.385,3.455])box(6.25,.049,.28,trim,0,y,-6.489,no);
    // Brass-rimmed clock driven by the campus clock, not wall time.
    const dial=tex(256,256,(g,w,h)=>{
      g.fillStyle="#f8f0d6";g.fillRect(0,0,w,h);
      for(let k=0;k<60;k++){
        g.save();g.translate(128,128);g.rotate(k*TAU/60);g.fillStyle=k%5?"#9b967c":"#172b40";
        const a=k%5?1.1:3.4;g.fillRect(-a,-119,a*2,k%5?7:19);g.restore();
      }
      draw(g,"S N U",128,86,17,"#86653e",88,"serif");
    });
    const cy=4.472;
    cyl(.747,.747,.087,trim,0,cy,-6.54,{rx:pi/2,seg:56,cast:false});
    c.add(new T.Mesh(new T.CircleGeometry(.683,56),basic(0xffffff,dial)),0,cy,-6.481,no);
    const hands=[.306,.51].map((len,i)=>{
      const pivot=group(0,cy,-6.447+i*.025);pivot.userData.live=true;
      box(i?.034:.054,len,.021,navy,0,len*.41,0,{to:pivot,cast:false});return pivot;
    });
    cyl(.046,.046,.05,bronze,0,cy,-6.38,{rx:pi/2,cast:false});
    let last=-1;
    function syncClock(){
      const minute=Math.floor(K.hour()*60);if(minute===last)return;last=minute;
      hands[0].rotation.z=-TAU*minute/720;hands[1].rotation.z=-TAU*minute/60;
    }
    syncClock();c.anim(syncClock);
    // Open-backed annular service desk. Capped sectors leave the host standing inside.
    const dz=-2.2;
    function arc(r,inside,height,y,m){
      const a=-.18*pi,b=1.18*pi;
      const shape=new T.Shape();shape.absarc(0,0,r,a,b,false);
      shape.absarc(0,0,inside,b,a,true);shape.closePath();
      const mesh=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:height,curveSegments:low?24:42,bevelEnabled:false}),m);
      c.add(mesh,0,y+height,dz,{rx:pi/2,cast:false});
    }
    arc(1.885,1.43,.168,.007,bronze);arc(1.92,1.435,.772,.16,walnut);
    arc(1.976,1.349,.058,.906,amber);arc(2.043,1.29,.102,.954,cream);
    for(let i=0;i<101;i++){
      const a=pi*(-.18+i*1.36/100);
      box(.059,.704,.076,i%3?oak:bark,1.925*Math.cos(a),.537,dz+1.925*Math.sin(a),{ry:pi/2-a,cast:false});
    }
    for(let i=-4;i<=4;i++){
      const x=i*.448,D=Math.sqrt(2.066**2-Math.max(0,Math.abs(x)-.224)**2);
      solid(x-.226,x+.226,dz-Math.min(1.18,D),dz+D);
    }
    const info=tex(512,128,(g,w,h)=>{
      g.fillStyle="#102e40";g.fillRect(0,0,w,h);
      draw(g,text(L("방문 안내","Visitors"),"Visitors"),w/2,84,63,"#ffe2a9",440);
    });
    box(1.314,.335,.086,trim,0,.538,-.187,no);
    panel(1.29,.306,basic(0xffffff,info),0,.538,-.14);
    const torus=new T.TorusGeometry(1,.022,8,low?48:80);
    for(const [r,y] of [[2.01,4.194],[1.557,3.992]]){
      for(const [m,dy] of [[trim,.062],[glow,0]]){
        const o=new T.Mesh(torus,m);o.scale.set(r,r,1);
        c.add(o,0,y+dy,dz,{rx:pi/2,cast:false});
      }
      for(let i=0;i<4;i++){
        const a=pi/4+i*pi/2;box(.014,5.85-y,.014,black,r*Math.cos(a),(5.85+y)/2,dz+r*Math.sin(a),no);
      }
    }
    // Wait number and kiosk are deliberately tied to this visit only.
    let state=0;
    function display(g,w,h){
      g.fillStyle="#071c2b";g.fillRect(0,0,w,h);
      const label=state===2?L("안내 완료","VISIT COMPLETE"):L("호출 번호","NOW SERVING");
      draw(g,text(label,state===2?"VISIT COMPLETE":"NOW SERVING"),w/2,h*.256,41,"#cae5f4",w-32);
      draw(g,state===2?"SNU":state?"A060":"A059",w/2,h*.824,126,state===2?"#a0e4cf":"#ffca68",w-40,"monospace",700);
    }
    const num=tex(512,236,display),monitor=basic(0xffffff,num);
    const deskX=-.87;
    box(.32,.034,.237,black,deskX,1.07,-.875,no);
    box(.084,.25,.066,slate,deskX,1.2,-.876,no);
    box(.861,.429,.055,black,deskX,1.44,-.87,no);
    panel(.804,.37,monitor,deskX,1.44,-.838);
    for(let j=0;j<4;j++)box(.27,.019,.204,j%2?navy:paper,.804,1.07+j*.019,-.694,{ry:.24+j*.056,cast:false});
    box(.146,.167,.044,navy,.414,1.147,-.509,no);
    for(const x of [.37,.41,.45])box(.01,.143,.011,trim,x,1.261,-.507,no);
    c.host({key:"admin-reception",role:"admin",top:"#364664",x:-.043,z:-1.566,dir:.03,tx:-.977,tz:.184,
      name:L("안내 직원과 대화","Talk to the receptionist"),
      lines:[L("오른쪽 발권기에서 번호표를 뽑고 데스크 가운데로 오세요.","Take a ticket on the right and come to the middle of the desk."),
        L("총장잔디에서 쉬다가 중앙도서관 쪽으로 올라가면 아크로폴리스 광장이 나와요.","After a rest on the lawn, walk toward the Central Library to find Acropolis Square.")]});
    const dx=2.98;
    box(.627,.067,.52,black,dx,.036,.48);
    box(.368,1.07,.324,navy,dx,.591,.48);
    box(.391,.037,.351,trim,dx,1.027,.48);
    box(.54,.516,.232,cream,dx,1.317,.48);
    box(.431,.127,.064,black,dx,1.516,.595,no);
    panel(.401,.115,monitor,dx,1.516,.629);
    const kiosk=tex(512,256,(g,w,h)=>{
      g.fillStyle="#143650";g.fillRect(0,0,w,h);
      g.fillStyle="#75d6c5";g.fillRect(24,24,464,151);
      draw(g,text(L("번호표 뽑기","Get ticket"),"Get ticket"),256,128,72,"#102e38",412);
      draw(g,"S N U    /    6 0",256,226,31,"#ffe1a2",411);
    });
    panel(.452,.23,basic(0xffffff,kiosk),dx,1.309,.598);
    box(.323,.034,.041,black,dx,1.14,.605,no);
    const ticket=group(dx,1.128,.626);ticket.userData.live=true;ticket.visible=false;
    const stub=tex(256,192,(g,w,h)=>{
      g.fillStyle="#fff9dc";g.fillRect(0,0,w,h);draw(g,"A060",128,106,74,"#112731",228,"monospace");
      for(let i=22;i<234;i+=5){g.fillStyle="#112731";g.fillRect(i,137,1+rand()*3,28);}
    });
    panel(.155,.11,basic(0xffffff,stub),0,-.043,.034,{to:ticket,rx:-.59});
    solid(2.673,3.293,.212,.748);
    let handed=0;
    c.anim((t,dt)=>{if(ticket.visible&&handed<1){handed=Math.min(1,handed+dt*2.41);ticket.scale.y=Math.max(.02,handed);}});
    spot({id:"ticket",x:dx,z:.829,r:.778,n:L("방문 번호표 뽑기","Take a visitor ticket"),fn(){
      if(state===2)return L("이미 방문 도장을 받았어요.","You already received a visitor stamp.");
      if(state===1)return L("A060번, 가운데 안내 데스크로 와 주세요.","A060, please come to the centre desk.");
      state=1;ticket.visible=true;display(num.image.getContext("2d"),512,236);num.needsUpdate=true;
      return L("A060번이 나왔어요. 원형 데스크에서 방문 도장을 받아 보세요.","Your number is A060. Get your visitor stamp at the round desk.");
    }});
    const pass=group(.637,1.058,-.473,.132);pass.visible=false;pass.userData.live=true;
    const badge=tex(256,156,(g,w,h)=>{
      g.fillStyle="#fff2cd";g.fillRect(0,0,w,h);g.strokeStyle="#a73122";g.lineWidth=5;
      g.beginPath();g.arc(171,78,66,0,TAU);g.stroke();
      draw(g,"SNU",171,94,47,"#a73122",106,"serif");draw(g,"60",51,98,55,"#102839",85);
    });
    panel(.205,.127,basic(0xffffff,badge),0,.004,0,{to:pass,rx:-pi/2});
    spot({id:"counter",x:.187,z:.137,r:.85,n:L("방문 도장 받기","Get a visitor stamp"),fn(){
      if(state===0)return L("오른쪽 발권기에서 먼저 번호표를 뽑아 주세요.","Please get a ticket from the kiosk on the right.");
      if(state===2)return L("60동 방문 도장이 찍힌 카드예요.","Your card bears the Building 60 stamp.");
      state=2;ticket.visible=false;pass.visible=true;display(num.image.getContext("2d"),512,236);num.needsUpdate=true;
      return L("방문 카드에 도장을 찍었어요. 오른쪽 안내판에서 다음 산책길을 골라 보세요.","Your card is stamped. Check the board on the right for a campus walk.");
    }});
    // Lounge wings and planting.
    const cushion=mat(0x276363,.93),seatTop=mat(0x43807c,.97),leaves=[mat(0x376744),mat(0x547934),mat(0x1e4636)];
    for(const s of sides){
      for(const z of [-1.83,2.18]){
        const x=6.73*s;
        box(.794,.204,2.95,walnut,x,.267,z,no);
        for(let k=-1;k<=1;k++){
          box(.759,.159,.942,seatTop,x-s*.025,.435,z+k*.958,no);
          box(.19,.557,.95,cushion,x+s*.351,.674,z+k*.958,{rz:-s*.142,cast:false});
        }
        for(const d of sides){
          box(.808,.341,.096,oak,x,.527,z+d*1.482,no);
          for(const f of sides)box(.065,.219,.065,bronze,x+f*.283,.126,z+d*1.354,no);
        }
        solid(x-.456,x+.456,z-1.542,z+1.542);
      }
      const table=5.48*s;
      cyl(.302,.336,.057,bronze,table,.033,.21,{seg:24});
      cyl(.084,.136,.429,bronze,table,.26,.21);
      cyl(.53,.53,.07,limestone,table,.508,.21,{seg:32});
      for(let j=0;j<3;j++)box(.193,.022,.283,[navy,paper,oak][j],table,.558+j*.023,.22,{ry:.09+j*.168,cast:false});
      solid(table-.476,table+.476,-.28,.7);
      for(const z of [-4.73,4.8]){
        const x=6.53*s;
        cyl(.37,.274,.688,limestone,x,.365,z,{seg:24});
        cyl(.383,.383,.047,trim,x,.684,z,{seg:24});
        cyl(.342,.34,.04,walnut,x,.708,z,{seg:24});
        solid(x-.393,x+.393,z-.393,z+.393);
        for(let i=0;i<(low?20:34);i++){
          const frond=group(x,.716,z,i*2.4);frond.rotation.z=.15+.93*rand();
          const l=.62+.638*rand();
          cyl(.009,.019,l,leaves[2],0,l*.5,0,{seg:5,to:frond,cast:false});
          for(const side of sides){
            const leaf=cyl(.001,.098,l*.461,leaves[i%3],0,l*(side===1?.697:1.132),0,{to:frond,seg:6,cast:false});
            leaf.scale.z*=.137;leaf.rotation.z=side===1?pi:0;
          }
        }
      }
    }
    spot({id:"sofa",x:-6.061,z:2.18,r:.881,n:L("창가에서 쉬기","Rest at the window"),fn(){
      Rooms.setCam("seats");
      return night?L("창밖 건물에 아직 불이 켜진 방이 몇 개 남았어요.","A handful of windows are still lit."):
        L("잔디밭 너머로 관악산 능선이 펼쳐져요.","The ridge of Gwanaksan rises beyond the lawn.");
    }});
    // A visitor can browse three printed walk suggestions without starting a quest.
    const places=[
      [L("총장잔디","Lawn"),"Lawn",L("행정관 앞 잔디밭에서 잠깐 쉬어 가세요.","Take a breather on the lawn in front of the building.")],
      [L("아크로폴리스","Acropolis"),"Acropolis",L("중앙도서관과 학생회관 사이의 계단 광장을 찾아보세요.","Look for the stepped plaza between the Central Library and the Student Center.")],
      [L("자하연","Jahayeon"),"Jahayeon",L("연못에 비친 나무를 보려면 자하연으로 걸어가세요.","Walk to Jahayeon to see trees reflected in the pond.")]
    ];
    let selected=0;
    function routes(g,w,h){
      g.fillStyle="#152c42";g.fillRect(0,0,w,h);
      draw(g,text(L("캠퍼스 산책","Campus walks"),"Campus walks"),w/2,112,57,"#fff0d4",455);
      g.fillStyle="#c69750";g.fillRect(38,157,w-76,3);
      for(let i=0;i<3;i++){
        const y=232+i*149;
        g.fillStyle=i===selected?"#f0ce8b":"#284660";g.fillRect(32,y-29,w-64,118);
        const color=i===selected?"#183453":"#f4ece1";
        draw(g,"0"+(i+1),94,y+48,46,color,88,"serif");
        draw(g,text(places[i][0],places[i][1]),309,y+44,39,color,291);
      }
      draw(g,"S N U   /   G W A N A K",w/2,697,24,"#e2c699",441);
    }
    const routeTex=tex(512,768,routes);
    box(1.473,2.63,.148,navy,3.56,1.355,-4.25,no);
    box(1.73,.101,.646,bronze,3.56,.06,-4.25,no);
    box(1.372,1.996,.019,trim,3.56,1.53,-4.17,no);
    panel(1.295,1.9,basic(0xffffff,routeTex),3.56,1.53,-4.154);
    solid(2.69,4.425,-4.57,-3.927);
    spot({id:"guide",x:3.56,z:-3.76,r:.931,n:L("다음 산책길 보기","Browse campus walks"),fn(){
      selected=(selected+1)%places.length;routes(routeTex.image.getContext("2d"),512,768);routeTex.needsUpdate=true;
      return places[selected][2];
    }});
    // Quiet rear wall, service lifts and two glazed entrance doors.
    for(let k=0;k<11;k++)box(.148,5.79,.036,pearl,7.922,2.92,-5+k,no);
    for(const s of sides){
      const z=s*2.95;
      box(.212,3.12,2.58,navy,7.861,1.56,z,no);
      for(const d of sides)box(.102,2.711,1.042,slate,7.691,1.356,z+d*.538,no);
      box(.092,.078,.382,amber,7.674,2.909,z,no);
      box(6.631,1.16,.162,walnut,s*4.586,.581,6.893,no);
      for(let j=0;j<19;j++)box(.175,1.059,.084,bark,s*(1.473+j*.345),.553,6.794,no);
      box(6.622,.04,.239,trim,s*4.586,1.174,6.853,no);
      box(1.131,2.82,.186,navy,s*.582,1.41,6.853,no);
      box(.998,2.33,.084,slate,s*.582,1.506,6.733,no);
      box(.064,.806,.078,trim,s*.218,1.197,6.653,no);
      box(.119,2.92,.25,bronze,s*1.218,1.46,6.767,no);
    }
    const exit=tex(512,128,(g,w,h)=>{
      g.fillStyle="#143947";g.fillRect(0,0,w,h);
      draw(g,text(L("출구   /   EXIT","EXIT"),"EXIT"),256,87,57,"#fff8df",472);
    });
    box(2.56,.479,.32,navy,0,3.042,6.724,no);
    panel(1.762,.444,basic(0xffffff,exit),0,3.043,6.55,{ry:pi});
    spot({id:"exit",x:0,z:6.724,r:.72,n:L("행정관 나가기","Leave the hall"),fn(){Rooms.close();return false;}});
  }
});
})();
