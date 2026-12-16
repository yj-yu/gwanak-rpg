/* 71. SNU Sports (athletics.snu.ac.kr/facility/list and /competition/total)
   lists table tennis and basketball. Shared doorway, proportions, finishes
   and sight lines are an original game layout, not a survey. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-gym"])return;
const {L}=PlayKit,pi=Math.PI;
const hoops=L("자유투","Free throw"),ping=L("탁구","Table tennis"),exit=L("출구","Exit");
const courtZ=-2.6,tableX=12.65;
Rooms.register("gw-gym",{
  dong:"71",batch:true,first:true,icon:"🏀",
  n:L("71동 종합체육관","Bldg 71 Gymnasium"),
  sub:L("종목을 누르면 걸어가요. 도착하면 한 번 더 누르세요.","Pick a sport to walk there. Press again to play."),
  bounds:{x0:-9,x1:17,z0:-10,z1:10},h:8.4,
  spawn:{x:0,z:6.98,cam:0,pitch:-.045},
  cams:[
    {id:"hoops",n:hoops,walk:"shot",pitch:-.25},
    {id:"ping",n:ping,walk:"rally",pitch:.32},
    {id:"out",n:exit,walk:"exit",yaw:pi,pitch:-.23}
  ],
  build(c){
    const {TH:T,scene,low,mat,tex,panel,box,cyl,solid,spot,anim}=c;
    const sides=[-1,1],off={cast:false};
    const navy=mat(0x13294b),steel=mat(0x435165,.48),timber=mat(0xa46b45),ivory=mat(0xf5eedb),
      red=mat(0xc63026),blue=mat(0x205799),rubber=mat(0x212935);
    const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
    const lamp=flat(0xfff4d3),white=flat(0xfffdf8);
    function plaque(text,x,y,z,width,ry=0){
      const map=tex(512,128,(g,w,h)=>{
        g.fillStyle="#112d51";g.fillRect(0,0,w,h);
        g.fillStyle="#fdcd61";g.fillRect(0,0,12,h);
        g.fillStyle="#fff";g.font="bold 57px sans-serif";g.textAlign="center";
        g.fillText(window.I18N?.lang==="en"?I18N.t(text):text,w/2,84,466);
      });
      panel(width,width/4,flat(0xffffff,map),x,y,z,{ry});
    }
    function pool(g,x,z,a,b,color){
      g.save();g.translate(x,z);g.scale(a,b);
      const f=g.createRadialGradient(0,0,0,0,0,1);
      f.addColorStop(0,color);f.addColorStop(1,color.slice(0,7)+"00");
      g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
    }
    // Court lines and contact lighting baked into a single surface.
    const floor=tex(low?1024:2048,low?768:1536,(g,w,h)=>{
      g.scale(w/26,h/20);g.translate(9,10);
      let seed=71;
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      for(let i=0;i<100;i++){
        const z=i*.2-10;
        for(let x=-12+rand()*2;x<9;x+=2.55){
          const n=rand()*24|0;
          g.fillStyle='rgb('+(189+n)+','+(132+n)+','+(72+n)+')';
          g.fillRect(x,z,2.58,.22);
          g.fillStyle="#4f210728";g.fillRect(x,z,2.55,.016);g.fillRect(x,z,.012,.2);
          for(let j=0;j<7;j++)g.fillRect(x+rand(),z+rand()*.2,rand()*1.35,.009);
        }
      }
      g.fillStyle="#124989cf";g.fillRect(-2.45,-8.4,4.9,5.8);
      g.strokeStyle="#fff9dc";g.lineWidth=.062;
      g.strokeRect(-7.5,-8.4,15,16.8);g.strokeRect(-2.45,-8.4,4.9,5.8);
      const ring=(x,z,r,start=0,end=2*pi)=>{
        g.beginPath();g.arc(x,z,r,start,end);g.stroke();
      };
      ring(0,courtZ,1.8);ring(0,-7.2,1.24,0,pi);ring(0,8.4,1.8,pi,2*pi);
      g.beginPath();g.moveTo(-6.6,-8.4);g.lineTo(-6.6,-5.55);
      g.arc(0,-7.2,6.804,pi-.245,.245,true);g.lineTo(6.6,-8.4);g.stroke();
      for(const s of sides)for(let i=0;i<4;i++)g.fillRect(s*2.48-.08,-7+i,.16,.05);
      g.fillStyle="#15335b";g.font="bold 1.7px sans-serif";g.textAlign="center";g.fillText("S N U",0,5.46);
      g.fillStyle="#1a5299";g.fillRect(-2.15,5.79,4.3,.098);
      g.fillStyle="#34766d";g.fillRect(8.5,-10,8.5,20);
      for(let j=0;j<22000;j++){
        g.fillStyle=j%2?"#0b423422":"#c7e3dc18";g.fillRect(8.5+rand()*8.5,-10+rand()*20,.035,.035);
      }
      for(const z of [-5.5,0,6])pool(g,tableX,z,1.65,2.52,"#071810ca");
      for(const x of [-6,-2,2,6])for(const z of [-6,0,6])pool(g,x,z,.97,3.92,"#ffefd936");
      for(let i=0;i<3;i++)pool(g,-8.23,i*4-4,1.25,3,"#271511bd");
      pool(g,0,-9.2,2,1,"#160f11b1");
    });
    c.shell({floor:mat(0xffffff,.45,{map:floor}),wall:0xd6d2c8,ceil:0x54677b,lights:[],
      amb:1.42,sky:0xfff9ec,ground:0xcdbca6});
    const sun=new T.DirectionalLight(0xffe6c5,1.8);sun.position.set(-7,12,5);scene.add(sun);
    if(!low){
      sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.014;
      Object.assign(sun.shadow.camera,{left:-16,right:16,bottom:-16,top:16,near:.1,far:37});
    }
    const fill=new T.DirectionalLight(0xe1ecff,.87);fill.position.set(6,4,-7);scene.add(fill);
    const panes=flat(0xffffff,tex(768,192,(g,w,h)=>{
      const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,"#82c2ec");grad.addColorStop(1,"#fff5db");
      g.fillStyle=grad;g.fillRect(0,0,w,h);
      for(let i=0;i<4;i++){
        g.beginPath();g.moveTo(0,h);
        for(let x=0;x<w;x++)g.lineTo(x,96+i*27+19*Math.sin(.02*x+i)+10*Math.cos(.05*x-i)+i*2*Math.sin(x*.83));
        g.lineTo(w,h);g.fillStyle=["#94b6c7","#779ea3","#527e7a","#29594d"][i];g.fill();
      }
    }));
    let update=-1;
    anim(t=>{
      if(t<update)return;update=t+1;
      const h=PlayKit.hour(),wet=PlayKit.rain(),night=h<6||h>=19,dusk=h<8||h>=17;
      panes.color.setHex(night?0x21355e:wet?0x94a6b8:dusk?0xffad73:0xffffff);
      sun.color.setHex(wet||night?0xb4d4ff:dusk?0xffac72:0xffedce);
      sun.intensity=night?.3:wet?.8:dusk?1.32:1.88;sun.position.z=h<12?5:-5;
    });
    for(const s of sides){
      const x=s<0?-8.91:16.91;
      panel(19.8,3,panes,x,5.44,0,{ry:-s*pi/2});
      for(let i=-6;i<=6;i++)box(.15,3.25,.064,steel,x-s*.08,5.44,i*1.55,off);
      for(const y of [3.91,5.8,6.96])box(.15,.08,20,steel,x-s*.08,y,0,off);
      for(let i=0;i<20;i++)box(.11,2.12,.982,blue,x,1.09,i-9.5,off);
      for(let i=0;i<26;i++)box(.112,2.12,.98,blue,i-8.5,1.09,s*9.88,{ry:pi/2,cast:false});
      for(let i=0;i<79;i++)box(.11,3.91,.085,timber,i*.327-8.78,4.48,s*9.89,off);
      box(26,.27,.12,navy,4,2.34,s*9.88,off);
    }
    for(let i=-2;i<=2;i++){
      const z=i*4.02;
      for(const y of [7.22,8.19])box(26,.116,.152,steel,4,y,z,off);
      for(let j=0;j<20;j++)box(.071,1.62,.075,steel,-8.35+j*1.3,7.71,z,{rz:j%2?.93:-.93,cast:false});
      for(let j=0;j<6;j++){
        const x=-6.75+j*4.3;
        box(2.34,.12,.49,navy,x,7.11,z,off);box(2.22,.04,.41,lamp,x,7.02,z,off);
      }
    }
    // The two halls share an open, padded portal. No scene swap or teleport.
    for(const [a,b] of [[-10,1.14],[4.66,10]]){
      const z=(a+b)/2;
      box(.28,8.4,b-a,ivory,8.5,4.2,z,off);
      for(const s of sides)box(.063,2.15,b-a,navy,8.5+s*.17,1.08,z,off);
      c.partition(8.29,8.71,a,b);
    }
    for(const z of [1.2,4.6])box(.45,3.35,.11,blue,8.5,1.67,z,off);
    box(.31,5.08,3.52,ivory,8.5,5.86,2.9,off);
    box(.42,.07,3.52,lamp,8.5,3.31,2.9,off);
    plaque(L("탁구장","Table tennis"),8.31,3.81,2.9,3.18,-pi/2);
    plaque(L("농구장","Basketball"),8.69,3.81,2.9,3.18,pi/2);
    for(const s of sides){
      box(1.23,2.78,.13,navy,s*.625,1.39,9.72,off);
      box(.96,1.62,.06,mat(0x69919d),s*.625,1.77,9.63,off);
      box(.05,.67,.12,ivory,s*.18,1.19,9.51,off);
    }
    plaque(L("나가는 곳","Exit"),0,3.19,9.68,2.55,pi);
    solid(-1.25,1.25,9.43,10);
    spot({id:"exit",x:0,z:8.11,r:.62,n:L("체육관 나가기","Leave the gym"),fn(){Rooms.close();return false;}});
    // Three timber bleacher sections.
    for(const z of [-4,0,4]){
      for(let row=0;row<2;row++){
        const x=-7.91-row*.61,y=.47+row*.36;
        box(.56,y,3.74,navy,x,y/2,z,off);
        for(let i=-2;i<=2;i++)box(.098,.052,3.76,timber,x+i*.107,y,z,off);
        for(let i=-2;i<=2;i++){
          box(.425,.083,.65,blue,x,y+.08,z+i*.72,off);
          box(.07,.38,.65,blue,x-.21,y+.24,z+i*.72,off);
        }
      }
      solid(-8.97,-7.6,z-1.89,z+1.89);
    }
    // Backboard, net, braced base, two hanging banners.
    const orange=mat(0xff5220,.41);
    for(const s of sides){
      box(.17,3.83,.19,steel,s*.42,1.94,-9.26);
      box(.113,.113,1.73,steel,s*.42,3.25,-8.51);
      box(.114,.109,2.16,steel,s*.42,2.61,-8.51,{rx:.662});
      box(1.16,3.37,.075,s<0?blue:navy,s*4.61,5.1,-9.68,off);
      plaque(s<0?"SNU":"71",s*4.61,5.43,-9.6,1.11);
      for(let j=0;j<3;j++)box(1.12,.062,.045,lamp,s*4.61,3.71+j*.127,-9.61,off);
    }
    box(1.65,1.77,1.02,blue,0,.89,-9.21);solid(-.85,.85,-9.86,-8.65);
    box(1.92,1.18,.08,ivory,0,3.49,-7.67);
    for(const s of sides){
      box(.04,.51,.01,red,s*.32,3.31,-7.62,off);
      box(.67,.04,.01,red,0,3.31+s*.236,-7.62,off);
      box(.041,1.18,.09,navy,s*.95,3.49,-7.66,off);
      box(1.91,.04,.09,navy,0,3.49+s*.577,-7.66,off);
    }
    box(.19,.062,.22,orange,0,3.05,-7.53,off);
    c.add(new T.Mesh(new T.TorusGeometry(.24,.021,8,40),orange),0,3.05,-7.2,{rx:pi/2,cast:false});
    const net=mat(0xfaf5e7,.8,{wireframe:true});
    c.add(new T.Mesh(new T.CylinderGeometry(.23,.157,.38,12,3,true),net),0,2.85,-7.2,off);
    // Shared meter: the ball should be released in the green interval.
    function meter(x,y,z,w){
      box(w+.08,w*.134,.07,navy,x,y,z,off);
      box(w,.055*w,.015,flat(0xffba55),x,y,z+.043,off);
      box(.30*w,.055*w,.016,flat(0x60e9a7),x,y,z+.055,off);
      const cursor=box(w*.036,w*.12,.025,white,x,y,z+.075,off);
      cursor.userData.live=true;
      return u=>{cursor.position.x=x+u*w*.5;};
    }
    function scoreboard(x,y,z,w,label){
      const map=tex(512,128,()=>{});
      const g=map.image.getContext("2d");
      panel(w,w/4,flat(0xffffff,map),x,y,z);
      return (a,b)=>{
        g.fillStyle="#091729";g.fillRect(0,0,512,128);
        g.textAlign="center";g.fillStyle="#eef6ff";g.font="bold 42px sans-serif";
        g.fillText(window.I18N?.lang==="en"?I18N.t(label):label,122,80,212);
        g.fillStyle="#ffce60";g.font="bold 64px monospace";g.fillText(a+" / "+b,364,86,249);
        map.needsUpdate=true;
      };
    }
    const shotScore=scoreboard(0,5.02,-7.8,3.36,hoops);
    const shotBar=meter(0,4.41,-7.76,2.31);
    const leather=tex(384,192,(g,w,h)=>{
      g.fillStyle="#f47a22";g.fillRect(0,0,w,h);
      g.strokeStyle="#342127";g.lineWidth=5;
      for(let i=0;i<4;i++){g.beginPath();g.moveTo(i*96,0);g.lineTo(i*96,h);g.stroke();}
      for(const s of sides){
        g.beginPath();
        for(let i=0;i<=w;i++)g.lineTo(i,96+s*48*Math.cos(4*pi*i/w));g.stroke();
      }
    });
    const ball=c.add(new T.Mesh(new T.SphereGeometry(.121,24,16),mat(0xffffff,.74,{map:leather})),0,.13,-3.37);
    ball.userData.live=true;
    const shadow=flat(0xffffff,tex(64,64,g=>pool(g,32,32,32,32,"#0b1424ae")));
    shadow.transparent=true;shadow.depthWrite=false;
    const dot=panel(.49,.49,shadow,0,.007,0,{rx:-pi/2});dot.userData.live=true;
    let attempts=0,made=0,aim=0,flight=null;
    shotScore(0,0);
    spot({id:"shot",x:0,z:courtZ,r:.78,n:L("초록 구간에서 슛","Shoot in the green zone"),fn(){
      if(flight)return false;
      // Sample the last displayed cursor, not wall time between slow frames.
      const hit=Math.abs(aim)<=.3;
      flight={t:0,hit,dx:hit?aim*.28:Math.sign(aim)*(.37+.48*Math.abs(aim))};
      return false;
    }});
    anim((t,dt)=>{
      if(!flight){aim=Math.sin(t*2.32);shotBar(aim);ball.position.set(0,.126,-3.37);}
      else{
        const f=flight,time=f.t+=dt,duration=1.05,u=time/duration;
        if(time<=duration){
          ball.position.set(f.dx*u,1.51+1.54*u+4.905*time*(duration-time),-3.42-3.78*u);
        }else{
          if(!f.scored){
            f.scored=true;attempts++;if(f.hit)made++;shotScore(made,attempts);
            Rooms.note(f.hit?L("골인!","Swish!"):L("다음엔 흰 표시를 초록 안에 맞춰 보세요.","Try to stop the white mark in the green zone."),1050);
          }
          const a=time-duration;
          const v=4.905*duration-1.54/duration;
          const land=(Math.sqrt(v*v+19.62*(3.05-.121))-v)/9.81;
          const b=a-land;
          const height=b<0?3.05-v*a-4.905*a*a:.121+Math.max(0,3.1*b-4.905*b*b);
          ball.position.set(f.dx*(1+.26*a),height,-7.2-.83*a);
          if(b>.65)flight=null;
        }
        ball.rotation.x=-time*7;
      }
      dot.position.set(ball.position.x,.007,ball.position.z);
      shadow.opacity=Math.max(.23,1-ball.position.y*.18);
    });
    // Three tables, one with a rally trainer. Front and rear aisles stay clear.
    const tops=mat(0x1b5384,.61);
    for(const z of [-5.5,0,6]){
      box(1.525,.066,2.74,tops,tableX,.73,z);
      for(const s of sides){
        box(.019,.009,2.73,white,tableX+s*.736,.766,z,off);
        box(1.5,.009,.02,white,tableX,.766,z+s*1.348,off);
        box(.026,.216,.023,steel,tableX+s*.81,.83,z,off);
        for(const j of sides)box(.057,.7,.057,steel,tableX+s*.63,.35,z+j*1.08,off);
      }
      box(.01,.009,2.73,white,tableX,.766,z,off);
      box(1.6,.148,.016,navy,tableX,.84,z,off);
      box(1.65,.012,.018,white,tableX,.922,z,off);
      solid(tableX-.83,tableX+.83,z-1.38,z+1.38);
    }
    plaque(ping,tableX,3.19,-9.64,4.68);
    const rallyScore=scoreboard(tableX,1.65,-1.68,1.83,L("연속 / 최고","Run / best"));
    const rallyBar=meter(tableX,1.28,-1.64,1.44);
    for(const s of sides)box(.045,1.88,.046,steel,tableX+.868*s,.94,-1.75,off);
    solid(tableX-.93,tableX+.93,-1.85,-1.58);
    const small=c.add(new T.Mesh(new T.SphereGeometry(.048,14,10),lamp),tableX,1,-1.2,off);
    small.userData.live=true;
    const bat=c.group(tableX+.29,1.02,1.37);bat.userData.live=true;
    cyl(.126,.126,.03,red,0,0,0,{rx:pi/2,to:bat,cast:false});
    box(.051,.17,.04,timber,0,-.175,0,{to:bat,cast:false});
    let streak=0,best=0,phase=0,returned=false,missed=false;
    rallyScore(0,0);
    spot({id:"rally",x:tableX,z:2.63,r:.72,n:L("초록 구간에서 받아치기","Return in the green zone"),fn(){
      if(returned||missed||phase>=1)return false;
      if(phase<.7){
        missed=true;
        streak=0;rallyScore(streak,best);
        Rooms.note(L("조금 빨랐어요. 공이 한 번 튄 뒤에 눌러 보세요.","Too early. Wait for one bounce on your side."),1250);
        return false;
      }
      returned=true;streak++;best=Math.max(streak,best);rallyScore(streak,best);
      return false;
    }});
    anim((t,dt)=>{
      phase+=dt*(.8+Math.min(streak,10)*.024);
      if(phase>=1&&!returned&&streak){streak=0;rallyScore(streak,best);}
      if(phase>=1.72){
        phase=0;returned=false;missed=false;
      }
      const u=phase<=1?phase:1-(phase-1)/.72;
      const bounce=Math.abs(u-.67);
      small.position.set(tableX+.17*u,.812+1.9*bounce-2.22*bounce*bounce,-1.33+2.67*u);
      small.visible=phase<1||returned;
      bat.rotation.x=returned?-.94*Math.sin(pi*Math.min(1,(phase-.7)*1.5)):0;
      rallyBar(missed?-1:phase<1?Math.max(-1,(phase-.85)*2):1);
    });
    c.host({key:"gym-71",role:"club",top:"#144582",x:-3.12,z:5.82,dir:1.13,
      name:L("체육 동아리원과 대화","Talk to a sports club member"),
      lines:[L("자유투 선에서 흰 표시가 초록 안에 들어오면 슛을 눌러요.","On the line, shoot when the white mark reaches green."),
        L("오른쪽 문 너머 탁구장에서는 가운데 탁자에서 연속 기록을 세울 수 있어요.","Go through the right doorway and try a streak at the middle table.")]});
    solid(-3.31,-2.93,5.63,6.02);
  }
});
})();
