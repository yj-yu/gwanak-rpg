/* Arts Research Center, 74. SNU Art lists Studio 101 and Woosuk Gallery
   on 2F. This paper bird installation, route and room dimensions are
   original game designs. Frames retain pose and light only for one visit. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-studio"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1],off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const studio=L("1층 영상제작스튜디오","1F Video Studio"),gallery=L("2층 우석갤러리","2F Woosuk Gallery");
const exit=L("출구","Exit"),title=L("관악산을 넘는 종이새","Paper Wings over Gwanak");
const capture=L("한 장 촬영","Capture frame"),pause=L("일시 정지","Pause"),play=L("재생","Play");
const lights=[L("햇살","Sunlight"),L("노을","Sunset"),L("달빛","Moonlight")];
const limit=8;
for(const upper of [false,true]){
  const id=upper?"gw-woosuk":"gw-studio",to=upper?"gw-studio":"gw-woosuk";
  const lift=upper?studio:gallery;
  const main=upper?L("상영대","Screening"):L("촬영대","Camera");
  const left=upper?L("재생 속도","Speed"):L("무대 조명","Stage light");
  const right=upper?L("한 장씩 보기","Step through"):L("편집대","Edit desk");
  const cam=(id,n,yaw=0,pitch=0)=>({id,walk:id,n,yaw,pitch});
  Rooms.register(id,{
    n:upper?gallery:studio,icon:"🎞",dong:"74",floor:upper?2:1,first:true,batch:true,
    sub:upper?title:L("종이새를 여러 번 찍고 2층에서 이어 보세요","Capture several frames, then play them upstairs"),
    bounds:{x0:-8.5,x1:8.5,z0:-7,z1:7},h:4.9,
    spawn:{x:0,z:4.42,cam:0,pitch:-.054},liftSpawn:{x:3.68,z:4.6,cam:.43,pitch:-.035},
    cams:[cam("stage",main,0,-.074),cam("left",left,0,.07),cam("right",right,0,.07),
      cam("lift",lift,pi,-.13),cam("exit",exit,pi,-.13)],
    build(c){
      const {TH:T,scene,box:B,cyl:C,panel:P,tex,mat:M,spot,solid,visitData:data}=c;
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const black=M(0x1e252c),steel=M(0x697986,.38),brass=M(0xc18d55,.4),
        white=M(0xf7efdf),oak=M(0xc48b60),ink=M(upper?0xb24f35:0x345268),
        led=flat(0xffefcc),amber=flat(0xffb962);
      data.frames??=[];data.light??=0;data.speed??=1;
      const frames=data.frames;
      let seed=7474;
      function rnd(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;}
      const floor=tex(1024,896,(g,w,h)=>{
        g.scale(w/17,h/14);g.translate(8.5,7);
        g.fillStyle=upper?"#c1b9ad":"#181b20";g.fillRect(-8.5,-7,17,14);
        for(let i=-9;i<9;i++)for(let j=-7;j<7;j++){
          g.fillStyle=upper?"#e6ded1":"#42464e";g.fillRect(i,j,.993,.993);
        }
        for(let i=0;i<19000;i++){
          g.fillStyle=i%2?"#30261920":"#fff9e31c";g.fillRect(17*rnd()-8.5,14*rnd()-7,.055,.02);
        }
        for(const [x,z,w,d] of [[0,-4.54,4.81,2.45],[-5,-2,2.3,1.25],[5,-2,2.3,1.25],[0,2.6,3,1]]){
          g.save();g.translate(x,z);g.scale(w,d);
          const a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,"#0b0d12bc");a.addColorStop(1,"#0b0d1200");
          g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
        }
        if(!upper){
          g.strokeStyle="#e8ab57";g.lineWidth=.042;g.setLineDash([.22,.12]);g.strokeRect(-2.78,-5.6,5.56,3.08);
          for(const x of [-5,0,5]){
            g.fillStyle="#ffe9b8";g.fillRect(x-.34,.43,.68,.065);g.fillRect(x-.035,.44,.07,.29);
          }
        }
      });
      c.shell({floor:M(0xffffff,.62,{map:floor}),wall:upper?white:0x222932,ceil:upper?0xe8e0d4:0x242934,
        lights:[],amb:upper?1.52:1.21,ground:0xc5bcc1});
      const sun=new T.DirectionalLight(0xfff1df,1.94);
      sun.position.set(-5,9,6);scene.add(sun);
      if(!c.low){
        sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.018;
        Object.assign(sun.shadow.camera,{left:-11,right:11,top:10,bottom:-10,near:.1,far:32});
      }
      function label(name,w,x,y,z,ry=0){
        const map=tex(512,96,(g,w,h)=>{
          g.fillStyle="#172532";g.fillRect(0,0,w,h);g.fillStyle="#ffbb73";g.fillRect(0,0,9,h);
          g.fillStyle="#fff4db";g.font="bold 54px sans-serif";g.textAlign="center";g.fillText(tr(name),258,67,465);
        });
        P(w,w*96/512,flat(0xffffff,map),x,y,z,{ry});
      }
      for(const x of [0,5.4]){
        const name=x?lift:exit;
        B(2.46,3.19,.25,black,x,1.595,6.8);
        for(const s of sides){
          B(1.1,2.58,.09,x?steel:oak,x+s*.566,1.3,6.62);
          B(.049,.69,.083,brass,x+s*.144,1.1,6.536);
          B(.031,2.74,.049,amber,x+s*1.166,1.37,6.6,off);
        }
        label(name,2.23,x,2.89,6.596,pi);
        label(x?(upper?"▼  1F":"▲  2F"):exit,.89,x,1.79,6.54,pi);
        solid(x-1.23,x+1.23,6.51,7);
        spot({id:x?"lift":"exit",n:name,x,z:5.23,r:x?.64:.42,pick:[x,1.53,6.66,2.42,3.06,.28],fn(){
          if(x)IndoorAccess.goFloor(id,to);else Rooms.close();
          return false;
        }});
      }
      for(const z of [-4,-.5,3.6]){
        B(16.8,.094,.1,black,0,4.74,z,off);
        for(const x of [-6,-3,0,3,6]){
          C(.063,.063,.29,black,x,4.58,z,off);
          C(.137,.136,.28,black,x,4.36,z,off);
          C(.116,.116,.024,led,x,4.21,z,off);
        }
      }
      function tripod(x,z,dir){
        const q=c.group(x,0,z,dir),o={to:q};
        for(let i=0;i<3;i++){
          const to=c.group(0,1.26,0,i*2*pi/3,q);
          C(.028,.021,1.33,steel,0,-.63,.21,{rx:-.32,to});
          C(.034,.034,.115,black,0,-1.2,.394,{rx:-.32,to});
        }
        B(.42,.29,.7,black,0,1.43,0,o);
        C(.123,.143,.29,black,0,1.43,-.481,{to:q,rx:pi/2});
        C(.139,.139,.03,brass,0,1.43,-.608,{to:q,rx:pi/2});
        B(.345,.192,.03,steel,0,1.44,.36,o);
        B(.25,.074,.33,black,0,1.65,0,o);
        solid(x-.46,x+.46,z-.46,z+.46);
      }
      if(!upper){
        for(const s of sides){
          tripod(s*2.52,-1.53,s*.71);
          for(let j=0;j<18;j++)B(.11,4.61,.53,j%2?black:ink,s*(8.32-j%2*.08),2.31,-6.6+j*.54,{ry:s*.29,cast:false});
          B(.076,3.9,1.51,steel,s*3.4,1.96,-4.55);
          B(.06,3.22,1.44,led,s*3.332,2.05,-4.55,off);
          c.partition(s*3.34,s*3.47,-5.31,-3.78);
          // Road cases and a coiled cable.
          for(let i=0;i<2;i++){
            const x=s*(5.03+i*1.56);
            B(1.43,.82,.88,black,x,.43,3.04);
            for(const y of [.09,.66,.85])B(1.46,.042,.91,steel,x,y,3.04,off);
            B(.38,.1,.026,brass,x,.499,3.49);
          }
          solid(s*4.28,s*7.36,2.57,3.51);
          const cord=new T.TorusGeometry(.308,.032,6,30);
          for(let i=0;i<3;i++)c.add(new T.Mesh(cord,black),s*5.03,.89+i*.052,3.04,{rx:pi/2});
        }
      }else{
        galleryWalls(c,{white,black,brass,oak,flat,sun,rnd});
        for(const x of [-1.33,1.33]){
          B(2.55,.15,.74,oak,x,.479,2.74);
          for(const s of sides)B(.095,.421,.57,black,x+s*.91,.21,2.74);
        }
        solid(-2.62,2.62,2.36,3.13);
      }
      const set=birdStage(c,{upper,black,white,brass,flat,rnd});
      label(upper?title:L("101   /   스톱 모션","101   /   STOP MOTION"),3.31,0,3.976,-5.31);
      // Frame lamps update on capture, undo or playback advance only.
      B(2.27,.129,.035,black,0,.677,-3.341,off);
      const lamps=[];
      for(let j=0;j<limit;j++){
        const lamp=B(.227,.071,.04,steel,(j-3.5)*.278,.677,-3.31,off);
        lamp.userData.live=true;lamps.push(lamp);
      }
      const displays=[];
      for(const s of sides){
        const x=5*s;
        B(2.47,.11,1.02,oak,x,.897,-1.99);
        for(const a of sides)B(.099,.86,.83,upper?white:black,x+a*1.06,.43,-1.99);
        B(1.19,1.067,.113,black,x,1.529,-2.09);
        const map=tex(448,384,()=>{});
        P(1.1,.94,flat(0xffffff,map),x,1.537,-2.026);
        displays.push(map);
        for(let k=-3;k<=3;k++){
          B(.084,.043,.26,black,x+k*.143,.97,-1.713);
          B(.075,.04,.066,k?white:amber,x+k*.143,1.01,-1.72+Math.cos(k)*.06);
        }
        solid(x-1.26,x+1.26,-2.53,-1.43);
      }
      let running=true,index=0,phase=0,delay=0;
      const count=()=>frames.length+" / "+limit;
      const speeds=[1,2,4];
      function lampsOnly(){
        lamps.forEach((l,i)=>l.material=upper&&i===index&&frames.length?amber:i<frames.length?led:steel);
      }
      function show(){
        lampsOnly();
        for(const [j,map] of displays.entries()){
          const g=map.image.getContext("2d");
          g.fillStyle=upper?"#45291e":"#101c2a";g.fillRect(0,0,448,384);
          g.textAlign="center";g.font="bold 53px sans-serif";g.fillStyle="#fff0d6";g.fillText(tr(j?right:left),224,83,403);
          g.fillStyle="#ffb459";g.font="bold 67px sans-serif";
          const value=j?(upper&&!running&&frames.length?index+1+" / "+frames.length:count()):upper?speeds[data.speed]+" fps":tr(lights[data.light]);
          g.fillText(value,224,212,403);
          for(let i=0;i<limit;i++){
            g.fillStyle=upper&&!running&&i===index&&frames.length?"#ffb459":i<frames.length?"#e4f9ff":"#886f5e";
            g.fillRect(20+i*52,292,42,48);
          }
          map.needsUpdate=true;
        }
      }
      function pose(){
        const frame=upper&&frames[index];
        set(frame?frame.phase:phase,frame?frame.light:data.light);
      }
      show();pose();
      c.anim((t,dt)=>{
        if(!running)return;
        if(upper&&frames.length){
          if(frames.length===1)return;
          delay+=dt*speeds[data.speed];
          if(delay<1)return;
          delay-=1;index=(index+1)%frames.length;lampsOnly();
        }else phase=(phase+dt*1.31*(upper?speeds[data.speed]/2:1))%(2*pi);
        pose();
      });
      const stage=spot({id:"stage",x:0,z:.39,r:1.16,n:upper?pause:capture,pick:[0,2.06,-4.47,6.12,4.19,2.37],fn(s){
        if(upper){
          running=!running;s.n=running?pause:play;show();
          return (frames.length?tr(L("내 영상","My sequence")):tr(L("예시 영상","Demo")))+"  /  "+tr(running?play:pause);
        }
        if(frames.length===limit)return L("8장을 채웠어요. 2층에서 보거나 편집대에서 마지막 장을 지우세요.","Eight frames ready. Play upstairs or undo at the edit desk.");
        frames.push({phase,light:data.light});show();
        return count()+"   "+tr(frames.length===1?L("날개가 움직일 때 한 번 더 찍어 보세요","Capture another wing position"):
          L("2층 우석갤러리에서 상영 중","Now showing at Woosuk Gallery on 2F"));
      }});
      spot({id:"left",x:-5,z:.12,r:.88,n:upper?L("재생 속도 바꾸기","Change speed"):L("조명 바꾸기","Change light"),
        pick:[-5,1.04,-2,2.46,2.1,1.04],fn(){
          if(upper)data.speed=(data.speed+1)%speeds.length;
          else data.light=(data.light+1)%lights.length;
          show();pose();
          return upper?speeds[data.speed]+" fps":tr(lights[data.light]);
        }});
      spot({id:"right",x:5,z:.12,r:.88,n:upper?L("다음 장 보기","Next frame"):L("마지막 장 지우기","Undo last frame"),
        pick:[5,1.04,-2,2.46,2.1,1.04],fn(){
          if(!frames.length)return L("1층에서 종이새를 찍어 보세요.","Capture the paper bird on 1F.");
          if(!upper){frames.pop();show();return tr(L("한 장 지웠어요","Last frame removed"))+"  "+count();}
          running=false;stage.n=play;index=(index+1)%frames.length;delay=0;show();pose();
          return (index+1)+" / "+frames.length+"  "+tr(lights[frames[index].light]);
        }});
      c.host({key:id,x:-3.65,z:1.42,dir:.72,top:upper?"#88513a":"#42688b",role:upper?"prof":"student",
        name:upper?L("전시 해설 듣기","Ask the curator"):L("촬영법 듣기","Ask about filming"),
        lines:upper?[L("촬영한 순서대로 이 무대에서 다시 움직여요.","The installation repeats the poses in the order you captured them."),
          L("오른쪽에서 한 장씩 보고 가운데에서 다시 재생해요.","Step through frames on the right. Resume at the centre.")]:
          [L("종이새를 눌러 다가간 뒤 원하는 순간마다 한 장씩 찍어요.","Tap the bird to approach, then capture each pose you like."),
           L("왼쪽에서 빛을 바꾸면 다음 장부터 새 빛이 담겨요.","The light on the left changes only future frames.")]});
      solid(-3.87,-3.43,1.2,1.64);
    }
  });
}

// A three-dimensional paper diorama. Each stored phase reconstructs the
// exact folds and wing angles without copying pixels from the WebGL buffer.
function birdStage(c,{upper,black,white,brass,flat,rnd}){
  const {TH:T,box:B,panel:P,mat:M}=c;
  const sky=flat(0xffffff),sun=flat(0xffffff),hills=[0,1,2].map(()=>flat(0xffffff));
  const tones=[[0xb3e0e8,0xff9250,0x7cabb4,0x467888,0x1e4953],
    [0xffcb88,0xff6651,0xcf7764,0x874658,0x482c47],
    [0x182949,0xffecbb,0x344772,0x23355b,0x10182f]];
  B(6.26,.74,2.42,upper?white:black,0,.37,-4.57);
  B(6.34,.05,2.45,brass,0,.752,-4.57);
  B(6.23,3.01,.18,black,0,2.25,-5.71);
  P(6.05,2.85,sky,0,2.247,-5.611);
  const disc=c.add(new T.Mesh(new T.CircleGeometry(.476,40),sun),1.65,2.98,-5.56,off);
  for(let i=0;i<3;i++){
    const path=new T.Shape();path.moveTo(-3,.794);
    for(let j=0;j<=86;j++){
      const x=j/86*6-3;
      path.lineTo(x,1.56-.267*i+.193*Math.sin(x*2.21+i*2.6)+.098*Math.sin(x*5.1)+rnd()*.116);
    }
    path.lineTo(3,.794);path.closePath();
    c.add(new T.Mesh(new T.ShapeGeometry(path),hills[i]),0,0,-5.43+i*.35,off);
  }
  for(const s of sides)B(.075,2.94,.22,brass,s*3.055,2.238,-5.59,off);
  c.solid(-3.18,3.18,-5.85,-3.32);
  // Origami crane. Long neck to the right, tail to the left. Separate
  // creased wings hinge on the spine rather than scaling a planar silhouette.
  const bird=c.group(0,2.14,-4.02,-.45);bird.userData.live=true;
  const paper=M(0xfff7d8,.8,{side:T.DoubleSide,emissive:0x483d28});
  const vermilion=M(0xeb5234,.61,{side:T.DoubleSide,emissive:0x661908});
  function fold(to,m,faces){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(faces.flat(2),3));geo.computeVertexNormals();
    return c.add(new T.Mesh(geo,m),0,0,0,{to});
  }
  const head=[.58,.51,0],throat=[.56,.406,0],tail=[-.99,.29,0],top=[0,.2,0],belly=[0,-.19,0];
  const wings=[];
  for(const s of sides){
    const front=[.29,.03,.088*s],back=[-.36,0,.073*s],neck=[.18,-.114,.033*s];
    fold(bird,paper,[[front,top,back],[back,belly,front],[back,tail,belly],[tail,back,top],
      [front,neck,head],[front,head,top],[neck,throat,head],[belly,neck,front]]);
    const w=c.group(0,.026,.056*s,0,bird);wings.push(w);
    const tip=[-.23,0,1.04*s],ridge=[-.067,.112,.46*s],a=[.268,0,0],b=[-.34,0,0];
    const cut=[a,b,ridge].map(p=>p.map((v,i)=>tip[i]+.26*(v-tip[i])));
    fold(w,paper,[[a,ridge,cut[2]],[a,cut[2],cut[0]],[b,cut[1],cut[2]],[b,cut[2],ridge],[b,ridge,a]]);
    fold(w,vermilion,[[cut[0],cut[2],tip],[cut[1],tip,cut[2]]]);
  }
  fold(bird,vermilion,[[head,throat,[.78,.366,0]]]);
  const shade=flat(0xffffff,c.tex(96,96,g=>{
    const grad=g.createRadialGradient(48,48,0,48,48,48);
    grad.addColorStop(0,"#24182185");grad.addColorStop(1,"#24182100");g.fillStyle=grad;g.fillRect(0,0,96,96);
  }));
  shade.transparent=true;shade.depthWrite=false;
  const shadow=P(1.47,.78,shade,0,.784,-4.02,{rx:-pi/2});
  let last=-1;
  return (phase,light)=>{
    if(light!==last){
      last=light;const palette=tones[light];
      sky.color.setHex(palette[0]);sun.color.setHex(palette[1]);disc.position.y=light===1?2.13:2.985;
      hills.forEach((m,i)=>m.color.setHex(palette[i+2]));
    }
    const beat=Math.sin(phase*2);
    bird.position.x=shadow.position.x=.62*Math.sin(phase);
    bird.position.y=2.083+.159*Math.cos(phase*2);
    bird.rotation.z=.083*Math.cos(phase*2+.31);
    bird.rotation.y=-.63+.23*Math.cos(phase);
    wings[0].rotation.x=.22+.79*beat;wings[1].rotation.x=-wings[0].rotation.x;
  };
}

function galleryWalls(c,{white,black,brass,oak,flat,sun,rnd}){
  const {box:B,panel:P,tex}=c;
  const hills=flat(0xffffff,tex(768,256,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,197);sky.addColorStop(0,"#88bcda");sky.addColorStop(1,"#fff9d8");
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){
      g.fillStyle=["#87a6b8","#6a8596","#4a7170","#284b43"][j];g.beginPath();g.moveTo(0,h);
      for(let i=0;i<=w;i++)g.lineTo(i,94+j*32+24*Math.cos(i*.018+j)+6*Math.sin(i*.078)+rnd()*j*4);
      g.lineTo(w,h);g.fill();
    }
    for(let i=0;i<960;i++){
      const x=rnd()*w,y=197+82*rnd()+20*Math.sin(.025*x);
      g.fillStyle=["#65834c","#b27741","#3c6538","#b99044"][i%4];g.beginPath();g.arc(x,y,3+rnd()*8,0,2*pi);g.fill();
    }
  }));
  for(const s of sides){
    P(10.5,2.81,hills,8.435*s,2.31,-.6,{ry:-s*pi/2});
    for(let j=-4;j<=4;j++)B(.11,2.9,.087,black,s*8.34,2.31,-.6+j*1.297,off);
    for(const y of [.892,3.745])B(.256,.088,10.64,oak,s*8.298,y,-.6,off);
    B(3.49,4.45,.19,white,s*5.52,2.226,-4.01);
    c.partition(s*3.78,s*7.27,-4.11,-3.91);
    for(let j=0;j<2;j++){
      const map=tex(256,384,(g,w,h)=>{
        const palette=["#f5dbab","#e36338","#20414b","#80aead"];
        g.fillStyle=palette[j?2:0];g.fillRect(0,0,w,h);
        g.fillStyle=palette[j?0:1];g.beginPath();g.arc(128,128,83,0,2*pi);g.fill();
        for(let k=0;k<7;k++){
          const y=190+24*k;
          g.fillStyle=palette[(k+j+1)%4];g.beginPath();g.moveTo(0,y);g.lineTo(116+s*47,y-73);
          g.lineTo(w,y+23);g.lineTo(w,h);g.lineTo(0,h);g.fill();
        }
      });
      const x=s*5.52-.78+j*1.56;
      B(1.432,2.135,.084,brass,x,2.49,-3.86);
      P(1.38,2.07,flat(0xffffff,map),x,2.49,-3.81);
    }
    // Free-standing partitions frame the two entrances to the screening room.
    B(2.87,3.81,.156,white,s*7.05,1.905,1.978);
    c.partition(s*5.62,s*8.5,1.89,2.06);
    for(let j=0;j<12;j++)B(.049,3.76,.067,oak,s*(5.74+.228*j),1.88,2.086,off);
  }
  let next=0;
  c.anim(t=>{
    if(t<next)return;next=t+1;
    const h=PlayKit.hour(),night=h<6||h>=19,wet=PlayKit.rain(),dusk=h<8||h>=17;
    hills.color.setHex(night?0x293665:wet?0x9caec0:dusk?0xffb46e:0xffffff);
    sun.position.x=8*Math.sin((h-12)*pi/14);
    sun.intensity=night?.48:wet?.93:1.94;
    sun.color.setHex(wet||night?0xb7c9f0:dusk?0xffae65:0xfff2e3);
  });
}
})();
