/* 두레문예관 67동. 1층 공연장(검은 상자에 계단식 객석)과 연습실
   근거: https://culture.snu.ac.kr/spaces/ (무대에서 객석을 본 사진, "블랙박스 형태에 가변형 좌석시스템"),
   학생처 시설현황(공연장 410.63제곱미터, 연습실 7개 호실). 방 크기는 넓이와 사진 비율로 셈했다.
   연습실은 안을 찍은 사진을 찾지 못해 어림했다. 드럼과 건반, 조명 놀이는 게임이 더한 것이다. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-dure"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1];
const hall=L("공연장","Theater"),studio=L("연습실","Studio");
// 객석: 앞줄 z 1.9, 줄 간격 0.85, 단 높이 0.36, 아홉 줄. 통로는 반 단씩 오른다. 맨 뒤 층계참 높이 3.24m
const Z0=1.9,RUN=.85,UP=.36,ROWS=9,TOP=UP*ROWS,BACK=Z0+RUN*ROWS;
function climb(x,z,smooth){
  if(Math.abs(x)>6.72)return 0;
  const t=(z-Z0+RUN/2)/(RUN/2);
  return Math.max(0,Math.min(ROWS*2,smooth?t+.35:Math.floor(t)+1))*UP/2;
}
const rhythms=[[0,4],[0,3,4,6],[0,1,3,5,6]];
const phrases=[[0,4,7,12,7,4,2,4],[0,7,9,7,4,2,0,-3],[12,9,7,4,2,4,7,9]];
const step=.27;
// One locally synthesized loop. No files, timers, microphone or save writes.
// Close the context on transfer too. Only the pattern numbers cross floors.
let audio=null,loop=null,epoch=0;
function silenceHidden(){
  if(document.hidden)stop();
}
function stop(){
  if(!audio)return;
  document.removeEventListener("visibilitychange",silenceHidden);
  audio.close().catch(()=>{});audio=null;loop=null;
}
function play(data){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return false;
  let prefs=window.__audio?.S;
  if(!prefs)try{prefs=JSON.parse(localStorage.getItem("gwanak.audio.v1"));}catch(_){}
  if(prefs?.mute||prefs?.master===0||prefs?.sfx===0)return false;
  try{
    if(!audio){
      audio=new AC();
      document.addEventListener("visibilitychange",silenceHidden);
    }
    const ctx=audio,rate=ctx.sampleRate;
    const buffer=ctx.createBuffer(1,Math.round(rate*step*8),rate),samples=buffer.getChannelData(0);
    for(let i=0;i<8;i++){
      const beat=rhythms[data.beat].includes(i),hz=220*2**(phrases[data.tune][i]/12);
      const a=Math.round(rate*i*step),b=Math.round(rate*(i+1)*step);
      for(let j=a;j<b;j++){
        const t=(j-a)/rate,u=2*pi*hz*t;
        const key=Math.sin(u)+.27*Math.sin(2*u)+.14*Math.sin(3*u);
        const kick=beat?.42*Math.sin(2*pi*(55*t+2.1*(1-Math.exp(-42*t))))*Math.exp(-17*t):0;
        const tap=i%2?.095*Math.sin(2*pi*1160*t)*Math.exp(-65*t):0;
        samples[j]=(kick+tap+.21*key*Math.exp(-11*t))*Math.min(1,t*450,(b-j)/rate*130);
      }
    }
    const source=ctx.createBufferSource(),volume=ctx.createGain();
    volume.gain.value=Math.min(1,(prefs?.sfx??.8)*(prefs?.master??.8));
    source.buffer=buffer;source.loop=true;source.connect(volume);volume.connect(ctx.destination);
    if(loop)loop.stop();
    loop=source;epoch=ctx.currentTime;
    source.start();ctx.resume().catch(()=>{if(audio===ctx)stop();});
    return true;
  }catch(_){stop();return false;}
}
for(const practice of [false,true]){
  const id=practice?"gw-rehearsal":"gw-dure",other=practice?"gw-dure":"gw-rehearsal";
  const X=practice?6:8.75,Z=practice?7.2:11.75,H=practice?3.05:7;
  Rooms.register(id,{
    dong:"67",batch:true,first:true,icon:"🎹",kits:practice?["in-show-stage","indoor","indoor-fix","indoor-door","in-art","in-art-upright"]:["in-show-stage","indoor","indoor-fix","indoor-door"],
    n:practice?L("두레문예관 연습실","Dure rehearsal room"):L("두레문예관 공연장","Dure black box"),
    sub:practice?L("드럼과 건반을 조합하고 공연장으로 가져가세요","Mix drums and keys, then take your loop to the stage"):
      L("객석 통로 계단을 따라 무대까지 내려가 보세요","Take the aisle steps down to the stage"),
    h:H,far:practice?undefined:70,bright:practice?.92:1.3,live:!practice,bounds:{x0:-X,x1:X,z0:-Z,z1:Z},level:practice?null:climb,
    spawn:practice?{x:0,z:6.1,cam:0,pitch:.0}:{x:-2.4,z:10.55,cam:-.14,pitch:-.27},
    liftSpawn:practice?{x:4.6,z:-5.25,cam:2.53,pitch:.0}:{x:6.6,z:-9.4,cam:2.3,pitch:.02},
    cams:[
      {id:"play",n:practice?L("합주 / 정지","Play / stop"):L("공연 / 정지","Show / stop"),use:"play"},
      {id:"drums",n:practice?L("리듬 변경","Rhythm"):L("무대 조명","Lights"),use:practice?"beat":"lights"},
      {id:"keys",n:practice?L("선율 변경","Melody"):L("객석 보기","Audience"),...(practice?{use:"tune"}:{pos:[.6,1.72,-6.4],look:[-.2,2.3,6]})},
      {id:"lift",n:practice?hall:studio,use:"lift"}
    ],
    onClose:stop,
    build(c){
      const {TH:T,scene,mat,box,panel:P,cyl,tex,spot,solid,low,visitData:data}=c;
      data.beat??=0;data.tune??=0;
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false}),off={cast:false};
      const at=(w,h,d,m,x,y,z,o=off)=>box(w,h,d,m,x,y,z,o);
      const black=c.surf("paint",{c:0x2a2a2d}),steel=mat(0x2a2c2f,.5,{metalness:.3});
      // 글자는 한 장에 모은다
      const words=[["lift",practice?hall:studio],["exit",L("나가는 곳","Exit")]];
      const labels=flat(0xffffff,tex(512,192,(g,w)=>{
        words.forEach(([,t],i)=>{g.fillStyle=practice?"#efece4":"#1b1c1e";g.fillRect(0,i*96,w,96);g.fillStyle=practice?"#33302b":"#e9e4d6";g.textAlign="center";g.textBaseline="middle";g.font="bold 52px sans-serif";g.fillText(window.I18N?.lang==="en"?I18N.t(t):t,w/2,i*96+50,w-36);});
      }));
      function word(i,w,x,y,z,ry=0){
        const geo=new T.PlaneGeometry(w,w*96/512),uv=geo.attributes.uv;for(let j=0;j<4;j++)uv.setY(j,1-(i+1-uv.getY(j))/2);
        return c.add(new T.Mesh(geo,labels),x,y,z,{ry,cast:false});
      }
      const bulbs=Array.from({length:8},()=>flat(0xc58b59));
      let running=false,visualOnly=false,started=0,clock=0,last=-1,theme=0,haze=null,wash=null;
      const tones=[0xffb367,0x62dfff,0xff6c98];
      const oz=practice?.55:-1.9;// 악기 자리의 앞뒤 옮김
      if(practice)rehearsal();else theater();

      function theater(){
        const floor=P(17.5,23.5,c.surf("rubber",{c:0x3b3c40}),0,0,0,{rx:-pi/2});floor.name="floor";c.floor(floor);
        P(17.5,H,black,0,H/2,-Z);P(17.5,H,black,0,H/2,Z,{ry:pi});for(const s of sides)P(23.5,H,black,s*X,H/2,0,{ry:-s*pi/2});P(17.5,23.5,c.surf("paint",{c:0x1c1c1f}),0,H,0,{rx:pi/2});
        // 계단식 객석: 검은 단, 밝은 합판 긴 의자 세 덩어리, 통로 둘
        const deck=c.surf("rubber",{c:0x333437}),nose=mat(0x8d8f92,.5,{metalness:.4}),blocks=[[-6.6,-2.9],[-1.9,1.9],[2.9,6.6]];
        for(let k=0;k<ROWS;k++){
          const z=Z0+RUN*k,y=UP*(k+1),d=k===ROWS-1?Z-z:RUN;
          at(13.4,y,d,deck,0,y/2,z+d/2);
          for(const [a,b] of blocks)c.part("bench-ply",(a+b)/2,y,z+RUN-.23,{yaw:pi,size:[b-a,1,1],c:0xc9a877,age:.08,seed:k*7+a*3|0});
          for(const s of sides){
            at(1.0,y-UP/2,RUN/2,deck,s*2.4,(y-UP/2)/2,z-RUN/4);
            for(const [q,w] of [[y-UP/2,z-RUN/2],[y,z]])at(1.0,.018,.03,nose,s*2.4,q-.006,w+.012);
            c.part("step-light",s*2.4,y-UP+.05,z-RUN/2-.002,{yaw:pi,age:.05});c.lamp(s*2.4,y-UP+.05,z-RUN/2-.03,.08,.03,{c:0xffe2b0,i:7});
            c.part("rail-bars",s*6.66,y,z+RUN/2,{yaw:pi/2,size:[RUN,1,1],c:0x17181a,age:.06});
          }
        }
        for(const [a,b] of blocks){solid(a,b,Z0,BACK-.05);c.part("rail-pipe",(a+b)/2,TOP,BACK+.04,{size:[b-a,1,1],c:0x17181a,age:.06});solid(a,b,BACK-.05,BACK+.12);}
        for(const s of sides){solid(s*6.6,s*6.78,Z0-.4,Z);c.part("rail-bars",s*6.66,TOP,BACK+.75,{yaw:pi/2,size:[1.3,1,1],c:0x17181a,age:.06});c.part("rail-bars",s*6.66,TOP,BACK+1.7,{yaw:pi/2,size:[.8,1,1],c:0x17181a,age:.06});
          solid(s*6.7,s*8.75,8.4,Z);for(let i=0;i<2;i++)c.part("drape",s*(7.2+i*1.0),0,8.45,{yaw:pi,size:[1.05,6.3,1],c:0x17171a,age:.05});}
        // 뒤벽: 문 둘, 앞으로 나온 밝은 보, 조정실의 낮고 넓은 창 셋
        for(const s of sides){c.part("door-steel-2",s*5.0,TOP,Z,{yaw:pi,c:0x4a4c4f,age:.06});c.part("exit-sign",s*5.0,TOP+2.32,Z-.004,{yaw:pi,age:.04});}
        word(1,1.1,5.0,TOP+2.62,Z-.02,pi);
        at(7.4,.52,1.15,c.surf("paint",{c:0xb9b5aa}),0,TOP+2.55,Z-.57);c.part("projector",0,TOP+1.98,Z-.95,{yaw:pi,size:[1,.31,1],age:.05});
        const booth=flat(0xcfe3d6);P(6.6,.70,booth,0,TOP+3.27,Z-.02,{ry:pi});for(let i=-1;i<=1;i++)c.part("win-slide",i*2.15,TOP+2.95,Z-.06,{yaw:pi,size:[1.95,.62,1],c:0xf1f1ee,age:.05});
        c.lamp(0,TOP+3.2,Z-.25,6.2,.3,{c:0xdcefe2,i:.35});
        // 조명 조정대(층계참 가운데)
        at(1.75,.06,.62,c.surf("paint",{c:0x3a3b3e}),0,TOP+.80,10.30);for(const s of sides)at(.05,.78,.55,steel,s*.82,TOP+.39,10.30);at(1.35,.07,.46,mat(0x26282b,.5),0,TOP+.865,10.30,{rx:.10,cast:false});
        for(let i=0;i<8;i++){const x=(i-3.5)*.15;at(.012,.012,.30,mat(0x55585b,.5),x,TOP+.91,10.30);at(.05,.035,.045,bulbs[i],x,TOP+.925,10.30+.10*Math.sin(i*2));}
        solid(-.95,.95,9.9,10.65);
        spot({id:"lights",x:0,z:11.15,n:L("무대 색 바꾸기","Change stage colour"),fn(){
          theme=(theme+1)%3;refresh(last);
          return [L("호박색 조명","Amber lights"),L("푸른 조명","Blue lights"),L("분홍 조명","Rose lights")][theme];
        }});
        // 벽의 가로 배관과 검은 막, 천장 조명 격자
        for(const s of sides)for(const y of [2.35,4.4])for(let i=0;i<5;i++)c.part("grid-pipe",s*(X-.14),y,-9.4+i*4.7,{yaw:pi/2,size:[4.7,1,1],age:.05});
        for(let i=0;i<9;i++)c.part("drape",-7.9+i*1.42,0,-Z+.35,{size:[1.5,6.4,1],c:0x17171a,age:.05});
        for(const s of sides)for(let i=0;i<3;i++)c.part("drape",s*(X-.35),0,-10.6+i*2.9,{yaw:-s*pi/2,size:[1.6,6.4,1],c:0x17171a,age:.05});
        const bars=[-9.6,-7.0,-4.4,-1.6,1.4,4.6,7.6];
        for(const z of bars)for(let i=0;i<4;i++)c.part("grid-pipe",-6.45+i*4.3,6.35,z,{size:[4.3,1,1],age:.05});
        for(const x of [-5.6,0,5.6])for(let i=0;i<5;i++)c.part("grid-pipe",x,6.41,-8.4+i*4.1,{yaw:pi/2,size:[4.1,1,1],age:.05});
        // 묶음 둘과 낱개: 앞쪽 걸이봉에서 무대를 비춘다
        const beam=(x,z,a,i)=>c.lamp(x+Math.sin(a)*.25,5.86,z+Math.cos(a)*.25,.15,.15,{c:0xffe6c2,i});
        for(const s of sides)for(let i=0;i<5;i++){const a=pi-s*(.10+i*.07);c.part("spot-stage",s*(2.2+i*.62),6.35,1.4,{yaw:a,age:.06});beam(s*(2.2+i*.62),1.4,a,20);}
        for(const [x,z,y] of [[-5.2,-1.6,pi+.5],[-.4,-1.6,pi],[5.0,-1.6,pi-.5],[-6.2,4.6,pi+.2],[6.2,4.6,pi-.2],[0,4.6,pi]]){c.part("spot-stage",x,6.35,z,{yaw:y,age:.06});beam(x,z,y,10);}
        for(let i=0;i<8;i++){
          const x=(i-3.5)*1.35;c.part("spot-par",x,6.35,-7.0,{c:0xffdca8,age:.05});
          cyl(.098,.098,.012,bulbs[i],x,6.35-.24-.045,-7.0+.055,{rx:.90,cast:false});c.lamp(x,6.02,-6.92,.2,.2,{c:0xffdcae,i:44});
        }
        for(const x of [-5.4,0,5.4])for(const z of [4.6,8.6]){c.part("downlight",x,H-.004,z,{s:1.4,age:.05});c.lamp(x,H-.03,z,.2,.2,{c:0xffeed8,i:5});}
        const cone=new T.CylinderGeometry(.10,1.05,5.6,low?12:24,1,true);
        haze=flat(0xffffff,tex(32,128,(g,w,h)=>{const v=g.createLinearGradient(0,0,0,h);v.addColorStop(0,"#ffffff66");v.addColorStop(.23,"#ffffff30");v.addColorStop(.87,"#ffffff0e");v.addColorStop(1,"#ffffff00");g.fillStyle=v;g.fillRect(0,0,w,h);}));
        Object.assign(haze,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
        for(const x of [-4.05,-1.35,1.35,4.05])c.add(new T.Mesh(cone,haze),x,3.15,-6.2,{rx:.30,cast:false});
        wash=new T.PointLight(0xffac58,14,11,2);wash.position.set(0,4.4,-4.6);scene.add(wash);
        // 아직 굽지 않았을 때의 어림 등. 실시간 등이 있는 방에는 엔진이 어림 등을 달지 않는다
        if(!c.baked){scene.add(new T.HemisphereLight(0xfff2e2,0x7a6e62,5));const d=new T.DirectionalLight(0xffe9cc,2.2);d.position.set(1,6,5);scene.add(d);}
        // 무대 바닥 표시 테이프와 스피커
        const tape=mat(0xd9d4c4,.8);for(const [x,z,r] of [[-1.7,-4.4,0],[1.7,-4.4,0],[0,-7.6,0]]){at(.34,.004,.03,tape,x,.003,z);at(.03,.004,.34,tape,x,.003,z);}
        for(const s of sides){c.part("speaker-hang",s*(X-.02),4.9,-1.2,{yaw:-s*(pi/2+.35),age:.05,s:1.3});c.part("wedge",s*1.35,0,-2.75,{yaw:pi,age:.06});}
        // 연습실로 가는 무대 뒤 문
        at(1.1,H,.7,black,7.9,H/2,-Z+.35);c.part("door-steel-in",6.6,0,-Z+.02,{c:0x4a4c4f,age:.06});c.part("elev-panel",7.25,1.05,-Z+.03,{age:.04});word(0,.95,6.6,2.42,-Z+.05);c.part("exit-hang",6.6,2.75,-Z+.5,{size:[1,3.2,1],age:.04});
        solid(-X,5.6,-Z,-Z+.55);solid(7.4,X,-Z,-Z+.75);
        spot({id:"exit",x:5.0,z:11.05,r:.72,n:L("두레문예관 나가기","Leave Dure"),fn(){Rooms.close();return false;}});
        spot({id:"lift",x:6.6,z:-10.75,r:.9,n:studio,fn(){IndoorAccess.goFloor(id,other);return false;}});
      }
      function rehearsal(){
        const wall=c.surf("paint",{c:0xe7e4dc}),floor=P(12,14.4,c.surf("maple",{c:0xc6a57c,tint:1}),0,0,0,{rx:-pi/2});floor.name="floor";c.floor(floor);
        for(const s of sides)P(14.4,H,wall,s*X,H/2,0,{ry:-s*pi/2});P(12,H,wall,0,H/2,Z,{ry:pi});P(12,14.4,c.surf("ceil-600",{c:0xe6e9ed}),0,H,0,{rx:pi/2});
        // 앞쪽 벽: 미닫이창 셋과 바깥 산
        const y0=1.0,y1=2.55;P(12,y0,wall,0,y0/2,-Z);P(12,H-y1,wall,0,(H+y1)/2,-Z);for(const [a,b] of [[-6,-4.62],[-1.74,-1.38],[1.38,1.74],[4.62,6]])P(b-a,y1-y0,wall,(a+b)/2,(y0+y1)/2,-Z);
        const sky=flat(0xffffff,tex(768,192,(g,w,h)=>{
          const v=g.createLinearGradient(0,0,0,h);v.addColorStop(0,"#8dc0e2");v.addColorStop(.7,"#f2f0e2");g.fillStyle=v;g.fillRect(0,0,w,h);
          for(let j=0;j<4;j++){g.beginPath();g.moveTo(0,h);for(let i=0;i<=w;i+=3)g.lineTo(i,72+j*26+15*Math.sin(i*.018+j)+7*Math.sin(i*.059-j)+3*Math.sin(i*.28));g.lineTo(w,h);g.fillStyle=["#93adb2","#77988f","#587a68","#3f5f4c"][j];g.fill();}
        }));
        P(10.2,2.0,sky,0,1.75,-Z-.16);
        for(let i=-1;i<=1;i++){c.part("win-slide",i*3.12,y0,-Z,{size:[2.88,y1-y0,1],c:0xd3d6d7,age:.05});c.window(i*3.12,(y0+y1)/2,-Z,2.8,y1-y0,{ry:0,sky:1});}
        let next=-1;
        c.anim(t=>{if(t<next)return;next=t+1;const hour=PlayKit.hour(),wet=PlayKit.rain(),night=hour<6||hour>=19,dusk=hour<8||hour>=17;sky.color.setHex(night?0x283967:wet?0xa1bac9:dusk?0xffb47e:0xffffff);});
        // 왼쪽 벽 전신 거울과 가로봉, 오른쪽 벽 흡음판
        for(let i=0;i<9;i++)c.part("mirror",-X,.18,-4.9+i*1.2,{yaw:pi/2,size:[1.19,2.15,1],age:.03});
        for(let i=0;i<4;i++)c.part("barre",-X+.01,0,-3.95+i*2.7,{yaw:pi/2,size:[2.7,1,1],c:0xc79f6d,age:.06});solid(-X,-X+.38,-5.6,5.7);
        for(let i=0;i<7;i++)c.part("panel-acoustic",X,.62,-5.4+i*1.35,{yaw:-pi/2,size:[1.25,1.85,1],c:i%2?0x8b8f8a:0x55606a,age:.06});
        for(let i=0;i<4;i++)c.part("panel-acoustic",-3.9+i*1.3,.62,Z,{yaw:pi,size:[1.2,1.85,1],c:0xb7a98f,age:.06});
        for(const s of sides)at(.012,.10,14.4,mat(0x6f6a60,.7),s*(X-.007),.05,0);
        for(const x of [-3.6,0,3.6])for(const z of [-4.8,-1.6,1.6,4.8]){c.part("light-panel",x,H,z,{size:[1.195,0,.295],c:0xfffdf6,age:.03});c.lamp(x,H-.02,z,1.19,.29,{c:0xeaf1ff,i:1.1});}
        for(const [x,z] of [[-1.8,0],[1.8,0]])c.part("ac-cassette",x,H,z,{age:.05});
        // 보면대, 접이의자, 풍물 악기 거치대, 세워 둔 의자 더미
        for(const s of sides)for(const [z,a] of [[-.2,.3],[1.5,.5]]){c.part("music-stand",s*2.3,0,z,{yaw:-s*a,c:0x1b1c1f,age:.06});c.part("chair-fold",s*2.45,0,z+.66,{yaw:pi-s*a*.8,c:0x232527,age:.08});solid(s*1.95,s*2.75,z-.25,z+.95);}
        c.part("rack-drum",X-.36,0,3.0,{yaw:-pi/2,size:[2.6,1,1],c:0x8a6240,age:.08});
        for(let i=0;i<4;i++)c.part("janggu",X-.40,.125,2.0+i*.62,{yaw:.05*i,c:i%2?0x6b4226:0x7a2a1f,age:.08,s:.98});
        for(let i=0;i<3;i++)c.part("buk",X-.40,.77,2.15+i*.75,{yaw:.1*i,c:0x6b3a22,age:.08});
        c.part("jing",X-.40,1.47,2.2,{yaw:-pi/2,age:.06});c.part("jing",X-.40,1.47,2.75,{yaw:-pi/2,age:.06});for(let i=0;i<3;i++)c.part("kkwaenggwari",X-.40,1.47,3.2+i*.34,{yaw:-pi/2,age:.06});solid(X-.75,X,1.6,4.4);
        for(let i=0;i<8;i++)c.part("chair-stack",-5.0+i*.03,i*.075,6.55,{yaw:pi/2,c:0x5b6063,age:.08});for(let i=0;i<6;i++)c.part("chair-stack",-4.3+i*.03,i*.075,6.6,{yaw:pi/2,c:0x5b6063,age:.08});solid(-5.35,-3.85,6.2,7.2);
        // 문 둘
        c.part("door-wood",0,0,Z,{yaw:pi,c:0xc49a6c,age:.06});c.part("exit-sign",0,2.38,Z-.004,{yaw:pi,age:.04});word(1,.9,0,2.68,Z-.012,pi);
        c.part("elev-frame",4.6,0,-Z+.06,{size:[1.1,2.1,1],age:.05});for(const s of sides)c.part("elev-leaf",4.6+s*.275,0,-Z+.05,{size:[.55,2.09,1],age:.05});at(2.6,H,.10,wall,4.7,H/2,-Z+.02);c.part("elev-panel",5.45,1.05,-Z+.075,{age:.04});word(0,1.1,4.6,2.62,-Z+.10);
        c.part("clock",-5.3,2.3,-Z+.004,{c:0x232527,age:.04});c.part("speaker-wall",-3.05,2.7,-Z+.01,{c:0x232527,age:.05});
        spot({id:"exit",x:0,z:6.35,r:.6,n:L("두레문예관 나가기","Leave Dure"),fn(){Rooms.close();return false;}});
        spot({id:"lift",x:4.6,z:-6.3,r:.85,n:hall,fn(){IndoorAccess.goFloor(id,other);return false;}});
        // 여덟 박자 등: 창 위 가는 등 줄
        at(3.2,.10,.05,steel,0,2.78,-Z+.03);for(let i=0;i<8;i++)at(.32,.05,.02,bulbs[i],(i-3.5)*.39,2.78,-Z+.062);
      }
      // 드럼과 건반. 무대와 통로가 이어지게 바닥에 바로 둔다
      const dz=-4.4+oz,kz=-4.6+oz;
      c.part("drums",-2.56,0,dz,{c:0x1f6f63,age:.05});
      const plates=[[-.80,.86,-.16,.89,0,0],[-.80,.835,-.16,.89,pi,0],[-.52,1.18,.34,1.02,.22,.17],[.62,1.10,.24,1.27,.26,-.20]].map(([x,y,z,s,rx,rz])=>{
        const m=c.partMesh("cymbal",{m:.8,r:.26});m.scale.setScalar(s);m.rotation.set(rx,0,rz);c.add(m,-2.56+x,y,dz+z,off);m.rotation.set(rx,0,rz);m.userData.live=true;m.userData.rx=rx;return m;});
     c.part("drum-seat",-2.62,0,dz-.86,{age:.05});solid(-3.75,-1.45,dz-1.15,dz+.75);
      if(practice){c.part("piano-upright",2.65,0,kz-.35,{age:.05});c.part("piano-bench",2.65,0,kz+.72,{c:0x17181b,age:.05});solid(1.85,3.45,kz-.45,kz+1.0);}
      else{c.part("stage-keys",2.65,0,kz,{age:.05,yaw:-.12});c.part("drum-seat",2.72,0,kz-.72,{age:.05});c.part("amp",4.15,0,kz-.5,{yaw:-.25,age:.06});c.part("amp",-4.6,0,dz-.3,{yaw:.3,age:.06});solid(1.9,4.55,kz-1.05,kz+.32);solid(-5.0,-4.2,dz-.6,dz);}
      c.part("mic-stand",0,0,-3.35+oz,{c:0x17181a,age:.05});solid(-.16,.16,-3.51+oz,-3.19+oz);
      const board=practice?L("합주 시작 / 정지","Start or stop rehearsal"):L("공연 시작 / 정지","Start or stop show");
      function refresh(i){
        for(let j=0;j<8;j++)bulbs[j].color.setHex(j===i?0xffffed:rhythms[data.beat].includes(j)?tones[theme]:0x594343);
        if(haze){haze.color.setHex(tones[theme]);haze.opacity=i<0?.4:rhythms[data.beat].includes(i)?.95:.66;}
        plates.forEach((m,j)=>{m.rotation.x=m.userData.rx+(i>=0&&(j<2?i%2===0:rhythms[data.beat].includes(i))?(j===1?-.05:.07):0);});
        if(wash){wash.color.setHex(tones[theme]);wash.intensity=i<0?14:rhythms[data.beat].includes(i)?26:12;}
      }
      refresh(-1);
      c.anim(t=>{
        clock=t;
        if(!running||document.hidden)return;
        if(!audio&&!visualOnly){running=false;last=-1;refresh(-1);return;}
        if(audio&&window.__audio?.S.mute){stop();return;}
        const elapsed=audio?.state==="running"?audio.currentTime-epoch:clock-started;
        const i=Math.floor(elapsed/step)%8;
        if(i!==last){last=i;refresh(i);}
      });
      function toggle(){
        if(running){running=false;last=-1;stop();refresh(-1);return L("연주를 멈췄어요.","Playback stopped.");}
        started=clock;running=true;last=-1;
        visualOnly=!play(data);
        if(visualOnly)return L("소리 없이 조명으로 박자를 표시해요.","The lights show the beat without sound.");
        return practice?L("여덟 박자가 반복돼요. 리듬이나 선율을 바꿔 보세요.","Eight beats on repeat. Try another rhythm or melody."):
          L("연습실에서 고른 리듬과 선율로 공연을 시작했어요.","Playing your rehearsal mix on stage.");
      }
      spot({id:"play",x:0,z:-2.75+oz,r:.99,n:board,pick:[0,1.2,-3.35+oz,.5,1.7,.5],fn:toggle});
      function change(part){
        data[part]=(data[part]+1)%3;
        if(running){visualOnly=!play(data);if(visualOnly)stop();started=clock;last=-1;}
        refresh(-1);
        return (part==="beat"?[L("두 박자","Two strikes"),L("엇박자","Syncopation"),L("몰아치기","Drum fill")]:
          [L("오르는 가락","Rising phrase"),L("건너뛰는 가락","Skipping phrase"),L("내려오는 가락","Descending phrase")])[data[part]];
      }
      spot({id:"beat",x:-2.56,z:dz+1.05,n:L("드럼 리듬 변경","Change drum rhythm"),pick:[-2.56,.7,dz,2,1.4,1.4],fn:()=>change("beat")});
      spot({id:"tune",x:2.65,z:kz+(practice?1.35:.72),n:L("건반 선율 변경","Change piano melody"),pick:[2.65,.8,kz,1.6,1.3,.9],fn:()=>change("tune")});
      c.host({key:id,role:"club",top:"#285769",...(practice?{x:-3.2,z:4.3,dir:1.1}:{x:4.1,z:.55,dir:pi}),
        name:L("공연 동아리원과 대화","Talk to a club member"),
        lines:[practice?L("창가 오른쪽 승강기를 타면 1층 공연장 무대 뒤로 내려가요.","The lift by the window goes down to the back of the stage."):L("무대 오른쪽 뒤 문으로 나가면 연습실로 올라가는 승강기가 있어요.","The door at the back right of the stage leads to the lift for the rehearsal room."),
          L("드럼과 건반에서 한 가지씩 골라요. 마이크 앞에서 두 소리를 함께 들어 보세요.","Pick a drum part and a piano part. Try them together at the mic.")]});
      practice?solid(-3.38,-3.02,4.12,4.48):solid(3.92,4.28,.37,.73);
    }
  });
}
})();
