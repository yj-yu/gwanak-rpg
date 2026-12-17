/* SNU POSCO Sports Center (71-2). spolex.snu.ac.kr/intro/intro01.php lists
   the 3F pool and 4F overlook. SNU yearbooks describe nine 25 m lanes.
   Deck, gallery, lighting and activities are game interpretations.
   This is a pacing game. Timing uses game seconds, not a physical stopwatch. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-pool"])return;
const {L}=PlayKit,pi=Math.PI,tau=pi*2,sides=[-1,1],off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const pool=L("3층 수영장","3F Pool"),view=L("4층 수영장 전망대","4F Pool Overlook");
const start=L("25m 출발","Start 25 m"),replay=L("기록 재생","Replay swim"),exit=L("출구","Exit");
const best=L("최고 기록","Personal best"),pace=L("목표 시간","Target time"),camera=L("관람 시점","Replay camera");
const empty=L("3층 5번 레인에서 먼저 완주해 보세요.","Finish lane 5 on the third floor first.");
const time=t=>t.toFixed(2)+" s";
const goals=[18,15,13];
const splits=L("구간 기록","Split times");
function halves(last){
  return time(last.half)+"   /   "+time(last.time-last.half);
}
for(const upper of [false,true]){
  const id=upper?"gw-poolview":"gw-pool",to=upper?"gw-pool":"gw-poolview";
  const lift=upper?pool:view,main=upper?replay:start;
  const cam=(id,n,pitch,yaw=0)=>({id,walk:id,n,pitch,yaw});
  const front=upper?13.86:-17;
  Rooms.register(id,{
    dong:"71-2",floor:upper?4:3,n:upper?view:pool,icon:"🏊",first:true,batch:true,
    sub:upper?L("난간에서 마지막 25m 기록을 다시 보세요","Replay your last swim at the railing"):
      L("5번 레인에서 시작하고 박자에 맞춰 누르세요","Start at lane 5 and tap in rhythm"),
    bounds:{x0:-14,x1:14,z0:front,z1:20.65},h:upper?7:11,far:84,
    spawn:{x:0,z:17.92,cam:0,pitch:upper?.26:.076},
    liftSpawn:{x:6.1,z:18.47,cam:.72,pitch:upper?.24:.078},
    cams:[cam("lane",main,upper?.35:.22),cam("settings",upper?camera:pace,.04),
      cam("record",best,.04),cam("lift",lift,-.19,pi),cam("exit",exit,-.18,pi),
      ...(upper?[]:[cam("splits",splits,-.24)])],
    build(c){
      const {TH:T,visitData:data,mat:M,box:B,cyl:C,panel:P,tex,spot,solid}=c;
      data.goal??=0;data.side??=false;
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const navy=M(0x143751),metal=M(0x7b939a,.29,{metalness:.21}),white=M(0xf1f4ed,.44),
        blue=M(0x127aa7),orange=M(0xfa6a23),wood=M(0xd29b61),led=flat(0xf9f4db);
      const kit={...c,upper,y:upper?-4:0,flat,navy,metal,white,blue,orange,wood,led};
      hall(kit);
      basin(kit);
      function tag(name,x,y,z,w,back=false){
        const map=tex(512,104,(g,w,h)=>{
          g.fillStyle="#102e46";g.fillRect(0,0,w,h);
          g.fillStyle="#4de0cf";g.fillRect(0,0,10,h);
          g.fillStyle="#f2feff";g.textAlign="center";g.font="bold 57px sans-serif";
          g.fillText(tr(name),260,74,478);
        });
        P(w,w*104/512,flat(0xffffff,map),x,y,z,{ry:back?pi:0});
      }
      for(const x of [0,8]){
        B(2.58,3.28,.24,navy,x,1.64,20.43);
        for(const s of sides){
          B(1.15,2.61,.068,x?metal:blue,x+s*.59,1.32,20.26);
          B(.05,.78,.06,led,x+s*.18,1.16,20.18,off);
        }
        tag(x?lift:exit,x,2.95,20.26,2.41,true);
        tag(x?(upper?"▼ 3F":"▲ 4F"):exit,x,1.84,20.14,1,true);
        solid(x-1.31,x+1.31,20.13,20.65);
        spot({id:x?"lift":"exit",x,z:18.99,r:x?.62:.38,n:x?lift:exit,pick:[x,1.64,20.34,2.58,3.28,.42],fn(){
          if(x)IndoorAccess.goFloor(id,to);else Rooms.close();
          return false;
        }});
      }
      const boards=[];
      for(const s of sides){
        const x=5.75*s,z=14.62;
        B(1.82,.82,.55,navy,x,.42,z);
        B(1.93,.082,.67,metal,x,.865,z);
        B(1.74,1.27,.12,navy,x,1.562,z);
        for(let k=-2;k<=2;k++)C(.064,.073,.045,k?white:orange,x+.2*k,.937,z+.18,off);
        const map=tex(512,352,()=>{});
        P(1.635,1.125,flat(0xffffff,map),x,1.56,z+.068);boards.push(map);
        solid(x-.98,x+.98,z-.36,z+.36);
        const key=s<0?"settings":"record";
        spot({id:key,x,z:17,r:.92,pick:[x,1.1,z,1.9,2.2,.71],
          n:s>0?L("기록 확인","Check times"):upper?L("관람 시점 바꾸기","Switch replay camera"):L("목표 시간 바꾸기","Change target time"),
          fn(){
            if(s>0)return data.last?tr(L("최근 기록","Last swim"))+" "+time(data.last.time)+"  /  "+tr(best)+" "+time(data.best):empty;
            if(upper)data.side=!data.side;else data.goal=(data.goal+1)%goals.length;
            update();
            return tr(upper?camera:pace)+"  "+setting();
          }});
      }
      // The finish board is visible from both floors. Walking around the
      // pool lets the player compare the two halves of the last swim.
      const board=tex(768,216,()=>{}),by=kit.y+2.28;
      B(4.92,1.44,.18,navy,0,by,-16.59,off);
      P(4.8,1.35,flat(0xffffff,board),0,by,-16.49);
      if(!upper){
        solid(-2.47,2.47,-17,-16.47);
        spot({id:"splits",x:0,z:-13.85,r:1.16,n:splits,pick:[0,by,-16.59,4.92,1.44,.24],
          fn(){return data.last?tr(splits)+"   "+halves(data.last):empty;}});
      }
      function setting(){return upper?tr(data.side?L("측면","Side"):L("위에서","Overhead")):goals[data.goal]+" s";}
      function update(){
        const panel=board.image.getContext("2d");
        panel.fillStyle="#081e31";panel.fillRect(0,0,768,216);panel.textAlign="center";
        // Keep both splits in the middle 1.45 m so portrait visitors
        // standing at the end of the lane can see both times at once.
        panel.fillStyle="#478ba6";panel.font="bold 84px sans-serif";
        panel.fillText("SNU",130,138,190);panel.fillText("05",638,138);
        for(const x of [246,519])panel.fillRect(x,30,3,156);
        const last=data.last;
        if(last){
          for(let i=0;i<2;i++){
            panel.fillStyle="#94dfec";panel.font="bold 34px sans-serif";
            panel.fillText(i?"12.5 – 25 m":"0 – 12.5 m",384,40+103*i,225);
            panel.fillStyle="#ffbc66";panel.font="bold 50px monospace";
            panel.fillText(time(i?last.time-last.half:last.half),384,93+103*i,225);
          }
        }else{
          panel.fillStyle="#94dfec";panel.font="bold 50px sans-serif";
          panel.fillText(tr(pace),384,78,224);
          panel.fillStyle="#ffbc66";panel.font="bold 78px monospace";
          panel.fillText(goals[data.goal]+" s",384,167,224);
        }
        board.needsUpdate=true;
        boards.forEach((map,i)=>{
          const g=map.image.getContext("2d");
          g.fillStyle="#081e31";g.fillRect(0,0,512,352);g.textAlign="center";
          g.font="bold 54px sans-serif";g.fillStyle="#94dfec";
          g.fillText(tr(i?best:upper?camera:pace),256,80,470);
          g.fillStyle="#ffbc66";g.font="bold 80px sans-serif";
          g.fillText(i?data.best?time(data.best):"--.-- s":setting(),256,211,470);
          g.fillStyle="#daecff";g.font="bold 40px monospace";g.fillText("05    /    25 m",256,310);
          map.needsUpdate=true;
        });
      }
      update();
      if(upper){
        for(const s of sides){
          B(12.34,.085,.085,metal,s*7.79,1.08,14.025);
          B(12.34,.051,.064,metal,s*7.79,.46,14.025);
          for(let j=0;j<11;j++)B(.057,1.08,.062,metal,s*(1.65+1.217*j),.54,14.025);
        }
        B(3.34,1.05,.14,navy,0,.53,14.025);
        tag(replay,2.42,.78,14.106);
        solid(-14,14,13.86,14.12);
      }else{
        solid(-10.38,10.38,-12.93,13.17);
        tag("05   /   25 m",0,.43,13.17,1.24);
      }
      for(const s of sides){
        for(const z of upper?[16.3]:[-6,0,6,16.3]){
          const x=s*12.69;
          for(let k=0;k<3;k++)B(.159,.074,3.31,wood,x+.186*(k-1),.49,z);
          for(const k of sides)B(.47,.46,.097,metal,x,.23,z+k*1.27);
          solid(x-.31,x+.31,z-1.69,z+1.69);
        }
      }
      const swim=swimmer(kit);
      spot({id:"lane",x:0,z:upper?15.88:15.04,r:1.09,n:main,
        pick:upper?[0,.73,14,3.4,1.43,.23]:[0,.55,12.59,2.18,1.33,1.4],
        fn(){if(upper&&!data.last)return empty;run(kit,swim,update);return false;}});
      c.host({key:id,role:"student",top:upper?"#285998":"#e36222",x:-2.92,z:15.87,dir:.84,
        name:L("코치에게 묻기","Ask the coach"),
        lines:upper?[L("가운데 난간에서 마지막으로 완주한 경기를 볼 수 있어요.","Replay your last completed swim at the middle railing."),
          L("왼쪽 화면에서 측면과 위쪽 시점을 바꿔 보세요.","Switch between side and overhead views at the left screen.")]:
          [L("주황색 모자가 내 선수예요. 반초 간격으로 누르면 빨라져요.","Look for the orange cap. Tap every half second to speed up."),
           L("왼쪽에서 목표를 고르고 오른쪽에서 최고 기록을 보세요.","Choose your target on the left and check your best on the right.")]});
      solid(-3.14,-2.7,15.65,16.09);
    }
  });
}

function hall(c){
  const {TH:T,upper,y,flat,box:B,panel:P,mat:M,tex,navy,metal,white,wood,led,scene}=c;
  const tiles=tex(384,384,(g,w,h)=>{
    g.fillStyle="#9aadae";g.fillRect(0,0,w,h);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      g.fillStyle=upper?["#ceb899","#d4bd9e"][(i+j)%2]:["#d8e2db","#dce3df"][(i+j)%2];
      g.fillRect(i*48,j*48,47,47);
    }
  },8,upper?2:10);
  c.shell({floor:M(0xffffff,.4,{map:tiles}),openFront:true,wall:0xc0d6d5,ceil:0xd8dfde,lights:[],amb:1.54,ground:0x99babb});
  if(upper){
    P(28,30.86,M(0xffffff,.62,{map:tiles}),0,y,-1.57,{rx:-pi/2});
    B(28,4,.25,navy,0,-2,13.9,off);
  }else{
    B(28,.32,6.8,navy,0,3.83,17.3,off);
    B(28,.09,.16,metal,0,5.1,14,off);
    for(let j=-11;j<=11;j++)B(.061,1.12,.065,metal,j*1.24,4.55,14,off);
    for(const x of [-8,-4,0,4,8])B(2.7,.06,.36,led,x,3.64,16.89,off);
  }
  // Segmental roof ribs recall the curved metal shell of the exterior.
  for(let i=-8;i<8;i++){
    const a=i*pi/22,b=(i+1)*pi/22;
    const x=15.4*(Math.sin(a)+Math.sin(b))/2,h=y+3.64+7*(Math.cos(a)+Math.cos(b))/2;
    const dx=15.4*(Math.sin(b)-Math.sin(a)),dy=7*(Math.cos(b)-Math.cos(a));
    const len=Math.hypot(dx,dy)+.035,rz=Math.atan2(dy,dx);
    B(len,.106,32,white,x,h,-1.3,{rz,cast:false});
    for(let j=0;j<7;j++)B(len,.19,.21,metal,x,h-.12,-16.1+j*4.91,{rz,cast:false});
  }
  for(const s of sides){
    B(.17,6.62,31,white,s*13.88,y+3.3,-1.49,off);
    B(.23,.69,31,navy,s*13.79,y+1.13,-1.49,off);
    for(let j=0;j<7;j++){
      B(.27,6.86,.27,metal,s*13.73,y+3.43,-16.1+j*4.91,off);
      for(const x of [3.72,9.48])B(.24,.092,2.82,led,s*x,y+(x<5?9.81:8.36),-14.9+j*4.57,off);
    }
  }
  let seed=712;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const view=flat(0xffffff,tex(1024,512,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,400);
    grad.addColorStop(0,"#66b3cc");grad.addColorStop(1,"#e8f1d2");g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){
      g.fillStyle=["#87aab3","#618694","#406c6c","#275657"][j];
      g.beginPath();g.moveTo(0,h);
      for(let i=0;i<=w;i++)g.lineTo(i,230+j*45+51*Math.cos(i*.013+j)+11*Math.sin(i*.045)+j*6*rnd());
      g.lineTo(w,h);g.fill();
    }
    for(let i=0;i<1500;i++){
      const x=rnd()*w,y=431+rnd()*96+26*Math.sin(.029*x);
      g.fillStyle=["#35583a","#94a951","#547a3b","#647c34"][i%4];
      g.beginPath();g.arc(x,y,rnd()*12+2,0,tau);g.fill();
    }
  }));
  P(28,11.12,view,0,y+5.5,-16.99);
  for(let x=-7;x<=7;x++)B(.115,10.96,.15,navy,x*1.98,y+5.48,-16.88,off);
  for(let j=0;j<5;j++)B(28,.094,.13,metal,0,y+.91+j*2.27,-16.82,off);
  B(28,1.28,.17,white,0,y+.64,-16.77,off);
  const sunlight=new T.DirectionalLight(0xfff0d4,1.93);scene.add(sunlight);
  if(!c.low){
    sunlight.castShadow=true;sunlight.shadow.mapSize.set(1024,1024);sunlight.shadow.normalBias=.024;
    Object.assign(sunlight.shadow.camera,{left:-22,right:22,top:18,bottom:-18,near:.2,far:65});
  }
  let next=-1;
  function illuminate(t){
    if(t<next)return;next=t+1;
    const h=PlayKit.hour(),night=h<6||h>=19,wet=PlayKit.rain(),dusk=h<8||h>=17;
    sunlight.position.set(Math.sin((h-12)*pi/14)*18,20,-19);
    sunlight.intensity=night?.48:wet?.89:dusk?1.38:1.93;
    sunlight.color.setHex(night||wet?0xbdd9ff:dusk?0xffbb71:0xfff5db);
    view.color.setHex(night?0x203968:wet?0x91aab5:dusk?0xffab6c:0xffffff);
  }
  illuminate(0);c.anim(illuminate);
}

function basin(c){
  const {TH:T,box:B,panel:P,cyl:C,mat:M,tex,flat,white,navy,blue,orange,metal,y}=c;
  // Baked tile lines and depth falloff. Only two texture offsets change,
  // with no reflection camera, framebuffer copy or per-frame texture upload.
  const bed=tex(900,1000,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,"#0d89b3");grad.addColorStop(.45,"#58d5da");grad.addColorStop(1,"#047ca8");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.fillStyle="#b7f9ff56";
    for(let i=0;i<h;i+=10){g.fillRect(0,i,w,.69);g.fillRect(i,0,.69,h);}
    for(let i=0;i<9;i++){
      const x=50+i*100;
      g.fillStyle="#124c6c";g.fillRect(x-5,74,10,852);
      for(const v of [74,916])g.fillRect(x-22,v,44,10);
      g.fillStyle="#003d5d59";g.fillRect(x-48,0,6,h);
    }
    for(let i=0;i<6;i++){
      g.fillStyle="#e3ffff46";g.beginPath();g.moveTo(0,40+145*i);g.lineTo(w,257+145*i);
      g.lineTo(w,292+145*i);g.lineTo(0,75+145*i);g.fill();
    }
    for(let i=0;i<40;i++){
      g.strokeStyle="#04395b0a";g.lineWidth=1.22;g.strokeRect(i,i,w-2*i,h-2*i);
    }
  });
  P(20.25,25,M(0xffffff,.26,{map:bed}),0,y+.014,0,{rx:-pi/2});
  const wave=tex(256,256,(g,w,h)=>{
    // Tile a periodic caustic field. Reuse the source for the cross swell.
    const pixels=g.createImageData(w,h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=tau*i/w,v=tau*j/h;
      const a=Math.sin(4*u+2*Math.sin(v*3))+Math.sin(5*v+.86*Math.sin(4*u))+Math.sin(8*u-6*v);
      const k=4*(j*w+i);
      pixels.data[k]=181;pixels.data[k+1]=250;pixels.data[k+2]=255;
      pixels.data[k+3]=Math.round(116*Math.exp(-a*a*9)+26);
    }
    g.putImageData(pixels,0,0);
  },5,11);
  const cross=wave.clone();cross.repeat.set(7,8);cross.needsUpdate=true;
  for(const map of [wave,cross]){
    const m=flat(0xffffff,map);m.transparent=true;m.opacity=map===wave?.71:.43;m.depthWrite=false;
    P(20.25,25,m,0,y+.023,0,{rx:-pi/2});
  }
  c.anim(t=>{wave.offset.set(t*.035,t*.086);cross.offset.set(-t*.074,-t*.036);});
  for(let j=0;j<=9;j++){
    const x=(j-4.5)*2.25;
    for(let k=0;k<50;k++){
      const m=k<6||k>=44?orange:k%2?white:j===4||j===5?navy:blue;
      C(.065,.065,.487,m,x,y+.082,-12.25+k*.5,{rx:pi/2,seg:7,cast:false});
    }
  }
  const nums=tex(900,108,(g,w,h)=>{
    g.fillStyle="#123450";g.fillRect(0,0,w,h);
    g.textAlign="center";g.font="bold 81px monospace";
    for(let i=0;i<9;i++){g.fillStyle=i===4?"#ffb54c":"#f0fffe";g.fillText(i+1,50+i*100,84);}
  });
  const numbers=flat(0xffffff,nums);
  for(const s of sides){
    B(.24,.1,25.44,white,s*10.27,y+.052,0,off);
    B(20.62,.08,.21,white,0,y+.04,12.605*s,off);
    B(20.42,.038,.23,metal,0,y+.024,12.83*s,off);
    B(.11,2.56,.11,metal,s*10.72,y+1.28,-7.55,off);
    B(.11,2.56,.11,metal,s*10.72,y+1.28,7.55,off);
    if(!c.upper)for(const z of [-7.55,7.55])c.solid(s*10.72-.06,s*10.72+.06,z-.06,z+.06);
  }
  const flag=new T.BufferGeometry();
  flag.setAttribute("position",new T.Float32BufferAttribute([-.286,0,0,.286,0,0,0,-.36,0],3));flag.computeVertexNormals();
  const colors=[0xef653b,0xffffff,0x145882].map(col=>M(col,.71,{side:T.DoubleSide}));
  for(const z of [-7.55,7.55]){
    B(21.43,.022,.022,navy,0,y+2.49,z,off);
    for(let j=0;j<33;j++)c.add(new T.Mesh(flag,colors[j%3]),(j-16)*.643,y+2.49,z,off);
  }
  for(let i=-4;i<=4;i++){
    const x=i*2.25;
    B(.53,.56,.48,white,x,y+.29,12.88,off);
    B(.82,.091,.64,i===0?orange:blue,x,y+.61,12.88,off);
    B(.52,.33,.37,navy,x,y+.175,-12.91,off);
  }
  // Lane numbers are a single strip of quads sharing one atlas and draw.
  const geo=new T.BufferGeometry(),vertices=[],uv=[];
  for(let i=0;i<9;i++)for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    vertices.push((i-4)*2.25+(u-.5)*.48,y+.035+.31*v,-12.716);uv.push((i+u)/9,v);
  }
  geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  c.add(new T.Mesh(geo,numbers),0,0,0,off);
}

// Articulated freestyle figure in a full-length suit. Above-water recovery
// alternates with the pull below the surface. Reuse the geometry for the cap,
// limbs and a small wake; nothing new is allocated for each stroke.
function swimmer(c){
  const {TH:T,y,mat:M,flat}=c;
  const group=c.group(0,y+.07,11.54);group.userData.live=true;group.visible=false;
  const suit=M(0x152f4d),stripe=M(0x2c95ae),cap=M(0xff6422),foam=flat(0xc9ffff);
  const sphere=new T.SphereGeometry(1,12,8);
  const oval=(to,m,x,h,z,a,b,d)=>{
    const mesh=c.add(new T.Mesh(sphere,m),x,h,z,{to,cast:false});mesh.scale.set(a,b,d);return mesh;
  };
  const body=c.group(0,0,0,0,group);
  oval(body,suit,0,0,-.13,.213,.143,.451);
  oval(body,stripe,0,.061,-.34,.242,.095,.14);
  oval(body,cap,0,.05,-.566,.13,.151,.17);
  oval(body,suit,0,.039,-.696,.102,.069,.064);
  const arms=[],legs=[],spray=[];
  for(const s of sides){
    const arm=c.group(s*.216,0,-.39,0,body);
    oval(arm,suit,0,0,-.155,.07,.069,.19);
    const elbow=c.group(0,0,-.306,0,arm);
    oval(elbow,stripe,0,0,-.187,.059,.049,.213);
    const leg=c.group(s*.091,0,.147,0,group);
    oval(leg,suit,0,0,.21,.089,.084,.275);
    const knee=c.group(0,0,.45,0,leg);
    oval(knee,suit,0,0,.184,.065,.065,.231);
    oval(knee,stripe,0,.026,.436,.062,.049,.125);
    arms.push({arm,elbow});legs.push({leg,knee});
    for(let j=0;j<5;j++)spray.push(oval(group,foam,0,0,0,.043,.017,.082));
  }
  const marker=c.box(1.82,.027,.114,flat(0xffbd38),0,y+.065,12.42,off);
  marker.userData.live=true;marker.visible=false;
  return {
    hide(){group.visible=marker.visible=false;},
    pose(t,d,goal){
      group.visible=marker.visible=true;
      group.position.z=11.32-d*.914;
      marker.position.z=12.42-24.84*Math.min(1,t/goal);
      const a=d*2.98;
      body.rotation.z=.32*Math.sin(a);
      group.position.y=y+.045+.018*Math.sin(2*a);
      for(let i=0;i<2;i++){
        const p=a+i*pi,k=3*a+i*pi;
        // Upper arm moves from extension to submerged pull, then recovery.
        arms[i].arm.rotation.x=-p;
        arms[i].arm.rotation.y=sides[i]*.26*Math.sin(p);
        arms[i].elbow.rotation.x=-.22-1.13*Math.max(0,-Math.sin(p));
        legs[i].leg.rotation.x=.179*Math.sin(k);
        legs[i].knee.rotation.x=-.23*Math.max(0,Math.sin(k+.6));
      }
      for(let j=0;j<spray.length;j++){
        const f=(j*.173+t*1.67)%1;
        spray[j].position.set((j%2?1:-1)*(.13+.34*f),.018+.092*Math.sin(f*pi),.8+1.07*f);
      }
    }
  };
}

function run(c,swim,update){
  const {upper,visitData:data,y}=c,last=data.last;
  const goal=upper?last.goal:goals[data.goal],samples=[0];
  const stroke=L("팔 젓기","Stroke"),back=L("걷기로 돌아가기","Back to deck"),pause=L("일시 정지","Pause"),play=L("계속 보기","Resume");
  let t=0,d=0,half=0,boost=0,press=-1,paused=false,done=false,finish,whole=-1;
  const action={n:upper?pause:stroke,fn(s){
    if(done){finish();return false;}
    if(upper){paused=!paused;s.n=paused?play:pause;return false;}
    const delta=t-press;
    if(delta>=.32){
      boost=delta<.8?1:.58;
      press=t;
    }
    return false;
  }};
  function track(dt,cam){
    if(done||paused)return;
    if(upper){
      t=Math.min(last.time,t+dt);
      const i=Math.min(Math.floor(t*10),last.samples.length-2);
      const end=i===last.samples.length-2?last.time:(i+1)/10;
      const a=last.samples[i],b=last.samples[i+1];
      d=t>=last.time?25:a+(b-a)*(t-i/10)/Math.max(.00001,end-i/10);
    }else{
      // Fixed integration steps bound the error when rendering is slow.
      for(let left=dt;left>1e-8&&d<25;){
        const speed=1.28+.97*boost;
        const step=Math.min(left,.02,(25-d)/speed);
        const previous=d;
        t+=step;left-=step;d+=speed*step;boost=Math.max(0,boost-.81*step);
        if(previous<12.5&&d>=12.5)half=t-(d-12.5)/speed;
        if(t>=samples.length/10){
          samples.push(previous+speed*(step-(t-samples.length/10)));
        }
      }
      if(d>=25-1e-7){
        d=25;
        if((samples.length-1)/10<t-1e-7)samples.push(25);
        else samples[samples.length-1]=25;
        data.last={time:t,half,goal,samples};data.best=Math.min(data.best??Infinity,t);
        update();
      }
    }
    swim.pose(t,d,goal);
    const z=11.32-d*.914;
    if(upper&&data.side){
      cam.position.set(6.4,y+3.51,z);cam.lookAt(0,y,z);
    }else{
      cam.position.set(0,y+(upper?6.82:1.93),z+(upper?1.21:3.37));cam.lookAt(0,y,z-(upper?.22:1.09));
    }
    if(d>=25){
      done=true;action.n=back;
      const result=upper?replay:t<=goal?L("목표 달성","Target met"):L("완주","Finished");
      Rooms.note(tr(result)+"   "+time(t)+"   /   "+tr(best)+" "+time(data.best),8000);
    }else if(!upper&&whole!==Math.floor(d)){
      whole=Math.floor(d);action.n=tr(stroke)+"   "+whole+" / 25 m";
    }
  }
  finish=c.follow(action,track,()=>swim.hide());
  Rooms.note(tr(upper?replay:L("반초마다 눌러 노란 선을 앞질러 보세요","Tap every half second to beat the yellow line"))+"   "+goal+" s",2900);
}
})();
