/* 73, New House, a preview of a venue under construction.
   SNU Arts Institute https://culture.snu.ac.kr/spaces/ describes the planned
   vineyard hall. The May 2025 project notice gives a capacity of 934:
   https://ece.snu.ac.kr/community/campus-life?bbsidx=56537&md=v
   The terrace arrangement, dimensions, piano, mobile, organ front, lighting
   and music below are an original interpretation, not a surveyed floor plan. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-culture"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1],off={cast:false};
const exit=L("출구","Exit"),play=L("연주 / 정지","Play / stop"),song=L("곡 고르기","Choose a piece"),
  light=L("무대 조명","Stage lighting"),view=L("객석 전망","Balcony view");
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const scores=[
  [L("자하연에 뜬 달","Moon over Jahayeon"),.39,[0,7,12,16,14,7,4,7,2,9,14,17,16,12,7,4],[-24,-20,-22,-19]],
  [L("잔디광장의 왈츠","Waltz on the lawn"),.27,[7,12,16,14,12,7,9,14,17,16,14,9,11,14,19,16,14,12],[-24,-20,-22,-19,-17,-24]],
  [L("안개 낀 능선","Mist on the ridge"),.54,[0,3,10,12,7,5,3,10,8,3,7,2,3,0,-2,0],[-24,-21,-28,-29]]
];
const moods=[
  [L("달빛","Moonlight"),0x92d9ff,0xffc57e,0x798bff],
  [L("저녁놀","Sunset"),0xffae82,0xff7a6c,0xcf7090],
  [L("오로라","Aurora"),0x65ffdf,0x99c6ff,0xab7bff]
];
// Start only on an explicit action. The same score drives the lamps when
// the game is muted or Web Audio is unavailable.
let audio,performanceData;
function stop(){
  if(audio){audio.close().catch(()=>{});audio=null;}
}
function sound([,step,melody,bass]){
  const AC=window.AudioContext||window.webkitAudioContext;
  let prefs=window.__audio?.S;
  if(!prefs)try{prefs=JSON.parse(localStorage.getItem("gwanak.audio.v1"));}catch(_){}
  if(!AC||prefs?.mute||prefs?.master===0||prefs?.sfx===0)return;
  try{
    const ctx=audio=new AC(),rate=ctx.sampleRate;
    const buffer=ctx.createBuffer(1,Math.round(step*melody.length*rate),rate);
    const data=buffer.getChannelData(0);
    // Fold decays across the loop seam. Short, quiet delayed taps supply a
    // hall tail without creating an oscillator, delay or timer per note.
    function bell(when,note,gain){
      const base=Math.round(when*rate),freq=2*pi*261.626*2**(note/12);
      for(let i=0;i<rate*1.7;i++){
        const t=i/rate,u=freq*t,fall=Math.exp(-3.7*t);
        const y=gain*fall*Math.min(1,180*t,10*(1.7-t))*
          (Math.sin(u)+.43*Math.sin(2.001*u)*fall+.19*Math.sin(4.011*u)*fall);
        data[(base+i)%data.length]+=y;
        data[(base+i+Math.round(.19*rate))%data.length]+=.16*y;
      }
    }
    melody.forEach((note,i)=>bell(i*step,note,.18));
    bass.forEach((note,i)=>bell(i*step*melody.length/bass.length,note,.13));
    const src=ctx.createBufferSource(),vol=ctx.createGain();
    vol.gain.value=Math.min(1,(prefs?.master??.8)*(prefs?.sfx??.7));
    src.buffer=buffer;src.loop=true;src.connect(vol);vol.connect(ctx.destination);src.start();
    ctx.resume().catch(()=>{if(audio===ctx)stop();});
  }catch(_){stop();}
}
function cam(id,n,yaw=0,pitch=-.23){
  return {id,n,walk:id,yaw,pitch};
}
Rooms.register("gw-culture",{
  dong:"73",icon:"🎹",batch:true,first:true,h:14,
  n:L("문화관 뉴하우스 콘서트홀 미리보기","New House concert hall preview"),
  sub:L("공사 계획을 바탕으로 상상한 공연장입니다. 피아노 앞에서 연주를 시작하세요.",
    "An imagined hall based on the renovation plans. Start playing by the piano."),
  bounds:{x0:-15,x1:15,z0:-16,z1:15},
  spawn:{x:0,z:3.5,cam:0,pitch:-.24},
  cams:[cam("play",play,0,-.16),cam("song",song,-.33,.04),cam("light",light,.33,.04),
    {id:"view",n:view,pos:[8,5.13,11.7],look:[-.4,2.6,-5]},
    cam("exit",exit,pi,-.09)],
  onOpen(){document.addEventListener("visibilitychange",silence);},
  onClose(){document.removeEventListener("visibilitychange",silence);stop();performanceData=null;},
  build(c){
    const {TH:T,mat:M,box:B,panel:P,solid,spot,tex,scene,visitData:d}=c;
    const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
    const dark=M(0x231b22),oak=M(0xb26a40),honey=M(0xd29257),brass=M(0xf7bd73,.35,{metalness:.23});
    const lit=flat(0xffdda3),rim=flat(0xffb960),accent=flat(moods[0][1]),ice=flat(0xdbefff);
    const ivory=M(0xfff0ce);
    const wood=tex(512,256,(g,w,h)=>{
      g.fillStyle="#754330";g.fillRect(0,0,w,h);
      for(let j=0;j<16;j++){
        const y=j*16;
        g.fillStyle=["#cd8756","#d49c67","#dfa563","#c9915c","#e2ab74"][j%5];
        g.fillRect(0,y,w,15);g.fillStyle="#69341999";g.fillRect((j*133)%w,y,1,15);
        for(let k=0;k<22;k++){
          g.fillStyle=k%2?"#81401920":"#ffedcd20";
          g.fillRect((k*73+j*141)%w,y+(k*7+j*11)%15,80+Math.sin(j*k)*60,.74);
        }
      }
    },4,3);
    c.shell({wall:dark,floor:M(0x592631),ceil:0x1c1521,sky:0xffdfcc,ground:0xc28d80,amb:1.19,lights:[]});
    const fill=new T.DirectionalLight(0xffead4,1.14);fill.position.set(-4,12,4);scene.add(fill);
    const key=new T.PointLight(0xffdda8,61,15);key.position.set(-1,4,-4.1);scene.add(key);
    const wash=new T.PointLight(0x798bff,143,21);wash.position.set(0,6.2,-11.4);scene.add(wash);
    const kit={...c,flat,dark,oak,honey,brass,lit,rim,ice,accent,ivory};
    // The aisle stays level. The tiered banks wrap around all four sides.
    seating(kit);
    auditorium(kit);
    B(14.76,.65,8.28,oak,0,.325,-6.2,off);
    B(14.87,.08,8.35,M(0xffebcf,.7,{map:wood}),0,.69,-6.2,off);
    for(const y of [.12,.57])B(14.81,.034,.036,rim,0,y,-2.05,off);
    for(let i=-36;i<=36;i++)B(.062,.38,.043,honey,i*.2,.35,-2.04,off);
    solid(-15,15,-16,-2.01);
    piano(kit);
    const animate=mobile(kit);
    performanceData=d;d.piece=0;d.mood=0;d.running=false;
    let clock=0;
    const screens=[];
    function refresh(){
      const mood=moods[d.mood];
      accent.color.setHex(mood[1]);rim.color.setHex(mood[2]);wash.color.setHex(mood[3]);
      for(const [map,left] of screens){
        const g=map.image.getContext("2d");
        g.fillStyle="#1c1622";g.fillRect(0,0,512,210);
        g.fillStyle=left?"#ffcb7f":"#94d9ff";g.font="bold 33px sans-serif";
        g.fillText(left?"01     PROGRAM":"02     LIGHT",31,57);
        g.fillStyle="#fff7eb";g.font="bold 49px sans-serif";
        g.fillText(tr(left?scores[d.piece][0]:mood[0]),31,136,450);
        for(let i=0;i<3;i++){
          g.fillStyle=i===(left?d.piece:d.mood)?"#ffcc83":"#53475b";g.fillRect(31+i*154,170,141,6);
        }
        map.needsUpdate=true;
      }
    }
    function start(){
      stop();clock=0;d.running=true;sound(scores[d.piece]);
    }
    function pause(){stop();d.running=false;}
    for(const s of sides){
      const x=s*3.62,left=s<0;
      const map=tex(512,210,()=>{});screens.push([map,left]);
      B(1.67,1.12,.59,dark,x,.56,-1.63,off);
      B(1.74,.084,.67,honey,x,1.15,-1.63,off);
      B(1.47,.66,.082,dark,x,1.46,-1.75,{rx:-.21,cast:false});
      P(1.38,.567,flat(0xffffff,map),x,1.47,-1.7,{rx:-.21});
      B(1.51,.022,.2,rim,x,.92,-1.338,off);
      B(1.64,.085,.08,brass,x,.08,-1.326,off);
      for(let i=-5;i<=5;i++)B(.074,.025,.075,i%3?brass:ice,x+i*.128,1.205,-1.43,off);
      solid(x-.87,x+.87,-2,-1.27);
      spot({id:left?"song":"light",x:x-s*.53,z:.41,r:.78,n:left?song:light,pick:[x,1,-1.67,1.76,1.83,.73],fn(){
        if(left){
          d.piece=(d.piece+1)%scores.length;
          start();refresh();return scores[d.piece][0];
        }
        d.mood=(d.mood+1)%moods.length;
        refresh();return moods[d.mood][0];
      }});
    }
    refresh();
    spot({id:"play",x:0,z:.4,r:1,n:play,pick:[0,1.72,-4.67,4.42,2.24,2.89],fn(){
      if(d.running){pause();return L("연주를 멈췄어요.","Performance stopped.");}
      start();return scores[d.piece][0];
    }});
    c.anim((_,dt)=>{
      if(d.running&&window.__audio?.S.mute&&audio)pause();
      clock+=dt;
      const [,step,melody]=scores[d.piece];
      const t=audio?.state==="running"?audio.currentTime:clock;
      const beat=t/step,j=Math.floor(beat),wave=d.running?Math.exp(-3*(beat-j)):0;
      animate(t,wave,melody[j%melody.length],d.running);
      wash.intensity=143+wave*75;key.intensity=61+wave*13;
    });
    const nx=-5.65;
    solid(nx-.25,nx+.25,-.26,.26);
    c.host({key:"culture",role:"student",x:nx,z:0,dir:1.04,top:"#3b5379",name:L("공연 안내","Concert guide"),
      lines:[
        L("공사 중인 73동이 어떻게 바뀔지 상상해 봤어요. 객석 934개가 무대를 감싸요.",
          "We imagined how Building 73 might look after renovations. The stage is surrounded by 934 seats."),
        L("왼쪽에서 곡을 바꾸고 오른쪽에서 조명을 골라 보세요. 천장의 빛이 선율을 따라 움직여요.",
          "Pick music on the left and lights on the right. The lights overhead follow the melody.")
      ]});
    spot({id:"exit",x:0,z:13.15,r:.68,n:exit,pick:[0,1.8,14.8,2.64,3.54,.36],fn(){Rooms.close();return false;}});
  }
});
function silence(){if(document.hidden){stop();if(performanceData)performanceData.running=false;}}

function seating(c){
  const {TH:T,scene,box:B,mat:M,dark,oak,honey,brass,lit,rim,partition}=c;
  const points=[];
  // Each terrace is a local coordinate frame looking down its negative Z.
  function bank(x,z,y,angle,rows,count,extra,rise,width){
    const to=c.group(x,y,z,angle),o={to,cast:false};
    const cs=Math.cos(angle),sn=Math.sin(angle);
    const pitch=.81;
    for(let j=0;j<rows;j++){
      const n=count+(j>=rows-extra?1:0),h=rise*j,depth=j*pitch+.405;
      const height=y+h;
      B(width,height,pitch,oak,0,h-height/2,depth,o);
      B(width,.048,pitch,dark,0,h+.015,depth,o);
      for(const s of sides){
        B(.073,.27,pitch,honey,s*width/2,h-.1,depth,o);
        B(.078,.036,pitch*.8,lit,s*width/2,h-.088,depth,o);
      }
      for(let i=0;i<n;i++){
        const xx=(i-(n-1)/2)*.564;
        points.push([x+xx*cs+depth*sn,height,z+depth*cs-xx*sn,angle]);
      }
    }
    for(const end of [0,rows*pitch]){
      const h=end?rise*(rows-1)+.86:.65;
      B(width,h+y,.091,oak,0,(h-y)/2,end,o);
      B(width,.077,.1,brass,0,h,end,o);
      B(width,.055,.12,rim,0,h-.16,end,o);
      for(let i=0;i<width*3;i++)B(.13,h+y-.33,.127,honey,-width/2+.16+i*.33,(h-y)/2-.14,end,o);
    }
  }
  bank(0,-10.33,1.45,pi,7,28,0,.315,16.1);
  for(const s of sides){
    bank(7.55*s,-4.92,1.11,s*pi/2,9,18,0,.39,10.56);
    bank(6.82*s,1.78,.12,0,12,17,3,.226,10.57);
    partition(s*1.46,s*12.22,1.69,11.62);
    partition(s*7.38,s*15,-2.1,.54);
  }
  // 196 choir, 324 side, 414 stalls. Allocate the shared meshes directly
  // to avoid constructing thousands of separate objects on entry.
  const block=new T.BoxGeometry(),part=new T.Object3D();
  function seats(mat,w,h,d,x,y,z,lean=0){
    const m=new T.InstancedMesh(block,mat,points.length);
    m.name="vineyard-seats";
    part.scale.set(w,h,d);
    points.forEach(([px,py,pz,a],i)=>{
      part.position.set(px+x*Math.cos(a)+z*Math.sin(a),py+y,pz+z*Math.cos(a)-x*Math.sin(a));
      part.rotation.set(lean,a,0,"YXZ");part.updateMatrix();m.setMatrixAt(i,part.matrix);
    });
    scene.add(m);
  }
  const red=M(0x891e35),velvet=M(0xbc4148);
  seats(dark,.32,.39,.31,0,.2,.047);
  seats(red,.495,.13,.456,0,.445,0);
  seats(red,.51,.628,.121,0,.705,.225,.13);
  seats(velvet,.442,.435,.125,0,.754,.173,.13);
  seats(honey,.06,.08,.484,.26,.64,.047);
  seats(brass,.107,.048,.025,0,.918,.313,.13);
}

function auditorium(c){
  const {TH:T,box:B,panel:P,cyl:C,mat:M,tex,flat,dark,oak,honey,brass,rim,lit,accent,ice}=c;
  const pipe=M(0xf4e6d3,.27,{metalness:.33});
  for(const s of sides){
    // Reflector blades and ribbons of indirect light around the terraces.
    for(let i=0;i<34;i++){
      const z=-15.5+.91*i,h=9.9+1.3*Math.cos(i*.54);
      B(.42,h,.79,i%3===1?honey:oak,s*14.739,h/2,z,{ry:s*.21,cast:false});
      B(.45,.095,.792,lit,s*14.737,h,z,{ry:s*.21,cast:false});
      for(let k=0;k<3;k++)B(.143,h,.066,dark,s*14.518,h/2,z+(k-1)*.208,off);
      if(i%3===1)B(.092,h*.44,.067,rim,s*14.393,h*.63,z,off);
    }
    c.partition(s*14.31,s*15,.46,15);
    // Reed and flute ranks rise on either side of the circular glass.
    for(let i=0;i<29;i++){
      const x=s*(4.23+i*.334),y=7.38+.82*Math.cos(i*.51)+1.26*Math.sin(i*.23)+1.16*Math.sin(i*.07);
      C(.147,.147,y,pipe,x,3.56+y/2,-15.38,off);
      C(.149,.149,.26,dark,x,5.52+i*.03,-15.38,off);
      for(const p of [3.94,5.66+i*.03,y+3.5])C(.158,.158,.068,brass,x,p,-15.38,off);
      B(.03,y-.16,.03,lit,x-.06,3.56+y/2,-15.24,off);
    }
    for(let j=0;j<6;j++){
      const x=s*(3.31+1.96*j),y=13.22-.19*j;
      B(1.83,.183,30,honey,x,y,-.22,{rz:-.097*s,cast:false});
      B(.054,.16,30,rim,x-s*.885,y-.14,-.22,off);
      for(let k=0;k<11;k++)C(.09,.09,.105,lit,x,y-.15,-14+k*2.72,off);
    }
    // Woven handrails pick up the same rhythm all the way to the doors.
    for(let k=0;k<17;k++){
      const x=s*(1.62+k*.782);
      B(.716,10,.19,k%2?honey:oak,x,5,14.87,off);
      B(.037,6,.069,lit,x,6.1,14.724,off);
      B(.093,10,.114,dark,x-.21,5,14.741,off);
    }
    B(1.296,3.17,.24,dark,s*.664,1.585,14.82,off);
    B(1.13,2.93,.05,oak,s*.664,1.465,14.67,off);
    B(.051,.91,.12,brass,s*.162,1.39,14.57,off);
    B(.054,.009,12,lit,s*1.29,.006,7.22,off);
  }
  c.partition(-15,15,14.5,15);
  const sign=tex(512,128,(g,w,h)=>{
    g.fillStyle="#0b5348";g.fillRect(0,0,w,h);
    g.font="bold 80px sans-serif";g.textAlign="center";g.fillStyle="#fffce1";g.fillText("↑  EXIT",w/2,93);
  });
  P(1.71,.4275,flat(0xffffff,sign),0,3.6,14.68,{ry:pi});
  const glass=tex(768,768,g=>{
    g.translate(384,384);
    const sky=g.createLinearGradient(0,-384,0,384);
    for(const [p,col] of [[0,"#061331"],[.43,"#184f80"],[.71,"#d59269"],[1,"#9d5548"]])sky.addColorStop(p,col);
    g.fillStyle=sky;g.fillRect(-384,-384,768,768);
    const disc=(x,y,r,col)=>{g.beginPath();g.arc(x,y,r,0,2*pi);g.fillStyle=col;g.fill();};
    for(let i=0;i<190;i++)disc((i*397)%766-383,(i*1171)%461-398,1+(i%5)*.33,"#fff3d5");
    const glow=g.createRadialGradient(0,-67,0,0,-67,279);
    glow.addColorStop(0,"#fffcc7");glow.addColorStop(.36,"#ffe59288");glow.addColorStop(1,"#fff08000");
    disc(0,-67,279,glow);disc(0,-67,105,"#fff8c8");
    for(let j=0;j<5;j++){
      g.beginPath();g.moveTo(-390,389);
      for(let i=-390;i<=390;i++){
        const y=74+j*57+45*Math.sin(i*.01+j*3.28)+20*Math.sin(i*.022+j)+6*Math.cos(i*.16+j);
        g.lineTo(i,y);
      }
      g.lineTo(390,389);g.fillStyle=["#ae7970","#835973","#413c64","#253057","#101934"][j];g.fill();
    }
    for(let i=0;i<36;i++){
      g.rotate(pi/18);
      g.fillStyle="#191523";g.fillRect(-2,187,4,208);
      g.fillStyle="#ffc677";g.fillRect(-1,187,1,208);
    }
  });
  c.add(new T.Mesh(new T.CircleGeometry(3.94,96),flat(0xffffff,glass)),0,8.59,-15.57,off);
  for(const [r,w,m] of [[4.09,.12,brass],[3.99,.039,rim],[3.84,.044,lit],[3.53,.023,brass],[1.92,.021,brass]]){
    c.add(new T.Mesh(new T.TorusGeometry(r,w,7,96),m),0,8.59,-15.46,off);
  }
  for(let j=0;j<26;j++){
    const a=pi*2*j/26;
    C(.07,.07,.14,accent,3.693*Math.cos(a),8.59+3.693*Math.sin(a),-15.45,off);
  }
}

function piano(c){
  const {TH:T,box:B,panel:P,cyl:C,tex,dark,brass,flat,ivory,mat:M}=c;
  const piano=M(0x171427,.22,{metalness:.16}),gold=M(0xf3b45f,.49);
  const to=c.group(0,.73,-4.94,-.53),o={to,cast:false};
  const halo=tex(192,192,g=>{
    const r=g.createRadialGradient(96,96,0,96,96,96);
    r.addColorStop(0,"#1c0e11bf");r.addColorStop(.5,"#1c0e1191");r.addColorStop(1,"#1c0e1100");
    g.fillStyle=r;g.fillRect(0,0,192,192);
  });
  const shadow=flat(0xffffff,halo);shadow.transparent=true;shadow.depthWrite=false;
  P(4.2,5.7,shadow,0,.01,-.13,{to,rx:-pi/2});
  P(1.8,.92,shadow,0,.01,1.95,{to,rx:-pi/2});
  // Curved tail, concert harp, lyre, brass pedals and individually modelled keys.
  const outline=new T.Shape();
  outline.moveTo(-1.03,1.25);outline.lineTo(1.03,1.25);outline.lineTo(1.03,.54);
  outline.bezierCurveTo(1.03,-.26,.18,-.12,.13,-1.23);
  outline.bezierCurveTo(.13,-2.13,-1.03,-2.3,-1.03,-1.42);outline.closePath();
  function plate(h,y,m,parent=to){
    const geo=new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false,curveSegments:12});
    c.add(new T.Mesh(geo,m),0,y+h,0,{rx:pi/2,to:parent,cast:false});
  }
  plate(.41,.796,piano);plate(.029,1.208,gold);
  const lid=c.group(-1.03,1.29,0,0,to);lid.rotation.z=.549;
  plate(.058,0,piano,c.group(1.03,0,0,0,lid));
  B(.031,1.04,.031,brass,.61,1.676,.41,{...o,rz:-.17});
  for(let i=0;i<41;i++){
    const len=i<22?2.63-i*.015:1.31-(i-22)*.029;
    B(.011,.019,len,dark,i*.048-.95,1.245,1.06-len/2,o);
  }
  for(const [x,z] of [[-.93,1.14],[.93,1.14],[-.45,-1.59]]){
    C(.089,.045,.79,piano,x,.437,z,o);
    C(.068,.068,.097,brass,x,.049,z,o);
  }
  for(const s of sides){
    B(.077,.69,.1,piano,s*.136,.451,.727,o);
    B(.092,.26,.479,piano,s*.982,.95,1.377,o);
    for(const z of [1.83,2.16])B(.062,.58,.06,dark,s*.459,.29,z,o);
  }
  B(.41,.1,.14,piano,0,.128,.727,o);
  for(let i=-1;i<=1;i++)B(.054,.036,.19,brass,i*.101,.11,.869,o);
  B(1.112,.15,.564,piano,0,.596,2,o);
  B(1.91,.122,.384,piano,0,.852,1.413,o);
  for(let i=0;i<52;i++){
    const x=(i-25.5)*.0356;
    B(.033,.053,.338,ivory,x,.941,1.422,o);
    if(![1,4].includes(i%7)&&i<51)B(.019,.057,.198,dark,x+.0178,.984,1.356,o);
  }
  B(1.04,.478,.037,piano,0,1.454,1.178,{...o,rx:-.24});
  const sheet=M(0xfff0db,.9,{map:tex(256,256,g=>{
    g.fillStyle="#fff9ea";g.fillRect(0,0,256,256);g.fillStyle="#362c2b";
    g.font="bold 12px serif";g.textAlign="center";g.fillText("Nocturne",128,21);
    for(let j=0;j<6;j++){
      const y=36+j*35;
      for(let k=0;k<5;k++)g.fillRect(14,y+k*4,228,1.4);
      for(let k=0;k<15;k++){
        const x=22+k*15,v=y+16-2*((k*7+j*3)%9);
        g.beginPath();g.ellipse(x,v,4,3,-.3,0,pi*2);g.fill();g.fillRect(x+3,v-12,1.7,12);
      }
    }
  })});
  for(const s of sides){
    P(.42,.407,sheet,s*.221,1.461,1.222,{to,rx:-.24,ry:.098*s});
    B(.036,.026,.039,brass,s*.442,1.267,1.279,o);
  }
  B(1.87,.019,.013,brass,0,1.167,1.253,o);
  B(1.913,.013,.015,brass,0,.838,1.607,o);
  B(.19,.049,.015,brass,0,1.063,1.253,o);
}

function mobile(c){
  const {TH:T,box:B,cyl:C,brass,lit,accent,ice,rim}=c;
  // A pair of fixed lighting trusses suspends a kinetic chandelier. One
  // instanced draw updates all pendants, with the tops of the wires anchored.
  const n=c.low?48:84,shape=new T.OctahedronGeometry(1);
  const jewels=new T.InstancedMesh(shape,accent,n);
  const strings=new T.InstancedMesh(new T.BoxGeometry(),brass,n);
  for(const mesh of [jewels,strings]){
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;c.scene.add(mesh);
  }
  for(const r of [3.71,4.1]){
    for(const [y,m] of [[9.9,brass],[9.82,rim]]){
      c.add(new T.Mesh(new T.TorusGeometry(r,.068,7,80),m),0,y,-5.89,{rx:pi/2,cast:false});
    }
    for(let i=0;i<8;i++){
      const a=i*pi/4;
      B(.032,4.18,.032,brass,r*Math.sin(a),11.94,-5.89+r*Math.cos(a),off);
    }
  }
  const p=new T.Object3D();
  const positions=Array.from({length:n},(_,i)=>{
    const a=i*2*pi/n,r=i%2?3.71:4.1,x=r*Math.sin(a),z=-5.89+r*Math.cos(a);
    C(.09,.11,.15,i%2?lit:ice,x,9.68,z,off);
    return {x,z,a};
  });
  function update(t,wave,note,playing){
    for(let i=0;i<n;i++){
      const {x,z,a}=positions[i];
      const lift=Math.sin(a*3+t*1.36)*.77+Math.cos(a*4+t*.44)*.42;
      const along=Math.cos(a*2-note*pi/12);
      const y=6.85+lift+(playing?.47*Math.sin(a*5+t*2):0);
      p.position.set(x,y,z);p.scale.set(.105,.42+.44*wave*(.5+.5*along),.105);
      p.updateMatrix();jewels.setMatrixAt(i,p.matrix);
      p.position.y=(y+9.75)/2;p.scale.set(.013,9.75-y,.013);
      p.updateMatrix();strings.setMatrixAt(i,p.matrix);
    }
    jewels.instanceMatrix.needsUpdate=true;strings.instanceMatrix.needsUpdate=true;
  }
  update(0,0,0,false);return update;
}
})();
