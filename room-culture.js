/* 73동 문화관(뉴하우스) 콘서트홀 미리보기. 지금 공사 중인 건물이다.
   확인한 것: 빈야드(포도밭) 형, 900석 남짓(문화예술원 https://culture.snu.ac.kr/spaces/), 934석(2025년 5월 공사 안내
   https://ece.snu.ac.kr/community/campus-life?bbsidx=56537&md=v), 겉모습이 각진 다각형 덩어리(2025년 7월 기공식 조감도).
   어림: 공개된 내부 그림이 없어 단의 배치와 높이, 꺾인 나무 벽, 매단 반사판, 의자, 조명, 음악은 모두 이 게임의 해석이다. */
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
  dong:"73",icon:"🎹",batch:true,first:true,h:13.4,live:true,bright:.32,kits:["in-show-stage","in-art","indoor-fix","indoor-door"],
  n:L("문화관 뉴하우스 콘서트홀 미리보기","New House concert hall preview"),
  sub:L("공사 계획을 바탕으로 상상한 공연장입니다. 피아노 앞에서 연주를 시작하세요.",
    "An imagined hall based on the renovation plans. Start playing by the piano."),
  bounds:{x0:-15,x1:15,z0:-16,z1:15},bg:0x120e0c,
  spawn:{x:0,z:3.5,cam:0,pitch:-.24},
  cams:[cam("play",play,0,-.16),cam("song",song,-.33,.04),cam("light",light,.33,.04),
    {id:"view",n:view,pos:[8,5.13,11.7],look:[-.4,2.6,-5]},
    cam("exit",exit,pi,-.09)],
  onOpen(){document.addEventListener("visibilitychange",silence);},
  onClose(){document.removeEventListener("visibilitychange",silence);stop();performanceData=null;},
  *build(c){
    const {TH:T,mat:M,panel:P,solid,spot,tex,scene,visitData:d}=c;
    const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
    const accent=flat(moods[0][1]),rim=flat(0xffb960);
    const wash=new T.PointLight(0x798bff,46,17);wash.position.set(0,7.4,-13.2);scene.add(wash);
    const key=new T.PointLight(0xffe2b8,9,12);key.position.set(-.6,4.6,-4.4);scene.add(key);
    if(!c.baked)scene.add(new T.HemisphereLight(0xffe9d2,0x8a6a52,1.1));
    const kit={...c,...mason(c),flat,accent,rim};
    yield* seating(kit);
    walls(kit);yield;
    ceiling(kit);stage(kit);
    const animate=mobile(kit);yield;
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
    const {at,paint,metal}=kit;
    for(const s of sides){
      const x=s*3.62,left=s<0;
      const map=tex(512,210,()=>{});screens.push([map,left]);
      // 무대 앞 안내 단말 둘: 왼쪽은 곡, 오른쪽은 조명
      at(1.5,1.04,.42,paint(0x2b2522),x,.52,-1.66);at(1.62,.05,.56,paint(0xb98a5c),x,1.065,-1.66);
      at(1.47,.66,.05,paint(0x171416),x,1.44,-1.75,{rx:-.21});P(1.38,.567,flat(0xffffff,map),x,1.447,-1.716,{rx:-.21});
      at(1.5,.05,.36,paint(0x100e0f),x,.03,-1.66);for(let i=-5;i<=5;i++)at(.074,.02,.075,metal(i%3?0xc79a55:0xd7dde2),x+i*.128,1.10,-1.44);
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
      wash.intensity=46+wave*30;key.intensity=9+wave*5;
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
    yield;kit.pour();
  }
});
function silence(){if(document.hidden){stop();if(performanceData)performanceData.running=false;}}

/* 재료마다 한 덩어리로 모으는 도구(면은 앞에서 볼 때 반시계 방향) */
const CUBE=[[[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]],[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]],[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]],
  [[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]],[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]],[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]];
function mason(c){
  const T=c.TH,bags=new Map(),M=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),O=new T.Vector3(),ONE=new T.Vector3(1,1,1),V=new T.Vector3();
  const matte=c.mat(0xffffff,.62,{vertexColors:true}),shiny=c.mat(0xffffff,.32,{vertexColors:true,metalness:.7}),lamp=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const tint=new Map(),rgb=h=>{let a=tint.get(h);if(!a){const k=new T.Color(h);tint.set(h,a=[k.r,k.g,k.b]);}return a;};
  function tri(k,A,B,D){
    const m=k.isMaterial?k:k.m;let b=bags.get(m);if(!b)bags.set(m,b={p:[],n:[],c:m.vertexColors?[]:null});
    const a=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],d=[D[0]-A[0],D[1]-A[1],D[2]-A[2]],n=[a[1]*d[2]-a[2]*d[1],a[2]*d[0]-a[0]*d[2],a[0]*d[1]-a[1]*d[0]],l=Math.hypot(n[0],n[1],n[2])||1,q=b.c&&rgb(k.h);
    for(const P of [A,B,D]){b.p.push(P[0],P[1],P[2]);b.n.push(n[0]/l,n[1]/l,n[2]/l);if(q)b.c.push(q[0],q[1],q[2]);}
  }
  const quad=(k,A,B,C,D)=>{tri(k,A,B,C);tri(k,A,C,D);};
  function at(w,h,d,k,x,y,z,o={},f=null){
    M.compose(O.set(x,y,z),Q.setFromEuler(E.set(o.rx||0,o.ry||0,o.rz||0)),ONE);
    for(const F of CUBE)quad(k,...F.map(p=>{V.set(p[0]*w,p[1]*h,p[2]*d).applyMatrix4(M);return f?f(V.x,V.y,V.z):[V.x,V.y,V.z];}));
  }
  function pour(){for(const [m,b] of bags){
    const g=new T.BufferGeometry(),F=a=>new T.Float32BufferAttribute(a,3);g.setAttribute("position",F(b.p));g.setAttribute("normal",F(b.n));if(b.c)g.setAttribute("color",F(b.c));
    const o=c.add(new T.Mesh(g,m),0,0,0,off);o.receiveShadow=false;if(m.userData.walk)c.floor(o);
  }}
  const oak=c.surf("wood-panel",{c:0x9c7858}),perf=c.surf("wood-perf",{c:0x947255}),ground=c.surf("oak",{c:0x6f5038,tint:1}),deck=c.surf("maple",{c:0xc99d6c,tint:1}),night=c.surf("paint",{c:0x2c2724});
  ground.userData.walk=true;
  return {tri,quad,at,pour,oak,perf,ground,deck,night,paint:h=>({m:matte,h}),metal:h=>({m:shiny,h}),glow:h=>({m:lamp,h})};
}

function* seating(c){
  const {quad,at,oak,ground,paint,metal,glow,partition,solid}=c,cap=paint(0x3b2a20),line=glow(0xffd9a0),pitch=.81;
  const cloth=[0x6f2430,0x7a2b36,0x641f2b],r=(s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296))(934);
  let total=0;
  /* 단 하나: 자기 앞(-z)이 무대 쪽인 좌표로 짓는다. brk 번째 줄부터 step 만큼 더 높여 난간으로 나눈다 */
  function* bank(x,z,y,angle,rows,count,extra,rise,width,brk,step){
    const cs=Math.cos(angle),sn=Math.sin(angle),W=(a,b,e)=>[x+a*cs+e*sn,b,z+e*cs-a*sn],w=width/2;
    const high=j=>y+rise*j+(j>=brk?step:0);
    // 꺾인 나무 난간: 조금씩 앞뒤로 어긋난 판과 짙은 손스침, 밑의 가는 불빛
    function rail(e,a,b,lo,hi,face=-1){
      const n=Math.max(1,Math.round((b-a)/1.32)),k=(b-a)/n;
      for(let i=0;i<n;i++){
        const p=a+k*i,q=p+k,o1=i%2?.07:0,o2=i%2?0:.07,A=e+face*o1,B=e+face*o2,t=face*.10;
        const F=[W(q,lo,B),W(p,lo,A),W(p,hi,A+t),W(q,hi,B+t)];face<0?quad(oak,...F):quad(oak,F[1],F[0],F[3],F[2]);
        const G=[W(p,lo,A-face*.05),W(q,lo,B-face*.05),W(q,hi,B-face*.05),W(p,hi,A-face*.05)];face<0?quad(oak,...G):quad(oak,G[1],G[0],G[3],G[2]);
      }
      at(b-a,.045,.24,cap,(a+b)/2,hi+.02,e+face*.06,{},W);at(b-a,.012,.03,line,(a+b)/2,hi-.012,e+face*.165,{},W);
    }
    for(let j=0;j<rows;j++){
      const h=high(j),e=j*pitch,prev=j?high(j-1):h-.02;
      quad(ground,W(-w,h,e+pitch),W(w,h,e+pitch),W(w,h,e),W(-w,h,e));
      if(j&&j!==brk)quad(ground,W(w,prev,e),W(-w,prev,e),W(-w,h,e),W(w,h,e));
      quad(paint(0x9c7a58),W(-w,h+.002,e+.05),W(w,h+.002,e+.05),W(w,h+.002,e),W(-w,h+.002,e));
      // 옆면: 줄을 따라 오르는 낮은 옆 난간
      for(const s of [-1,1]){
        const a=s*w,lo=0,hi=h+.62,A=[W(a,lo,e),W(a,lo,e+pitch),W(a,hi,e+pitch),W(a,hi,e)],B=[W(a-s*.06,h,e),W(a-s*.06,h,e+pitch),W(a-s*.06,hi,e+pitch),W(a-s*.06,hi,e)];
        s<0?(quad(oak,...A),quad(oak,B[1],B[0],B[3],B[2])):(quad(oak,A[1],A[0],A[3],A[2]),quad(oak,...B));
        at(.12,.04,pitch+.02,cap,a-s*.03,hi+.02,e+pitch/2,{},W);
      }
      const n=count+(j>=rows-extra?1:0);
      for(let i=0;i<n;i++){const a=(i-(n-1)/2)*.564,p=W(a,h,e+.46);c.part("seat-hall",p[0],p[1],p[2],{yaw:angle+pi,c:cloth[Math.floor(r()*3)],age:.05,size:[1.03,1,1]});total++;}
      yield;
    }
    rail(-.01,-w,w,0,y+.74);if(brk<rows)rail(brk*pitch-.03,-w,w,high(brk-1),high(brk)+.72);
    const back=rows*pitch,top=high(rows-1)+1.12;
    quad(oak,W(-w,0,back+.06),W(w,0,back+.06),W(w,top,back+.06),W(-w,top,back+.06));quad(oak,W(w,high(rows-1),back),W(-w,high(rows-1),back),W(-w,top,back),W(w,top,back));at(width,.05,.14,cap,0,top+.02,back+.03,{},W);for(const s of [-1,1])at(.07,top,.09,oak,s*(w-.032),top/2,back+.02,{},W);
  }
  yield* bank(0,-10.33,1.45,pi,7,28,0,.315,16.1,4,.32);
  for(const s of sides){
    yield* bank(7.55*s,-4.92,1.11,s*pi/2,9,18,0,.39,10.56,4,.45);
    yield* bank(6.82*s,1.78,.12,0,12,17,3,.226,10.57,5,.42);
    partition(s*1.46,s*12.22,1.69,11.62);partition(s*7.38,s*15,-2.1,.54);
    // 가운데 통로의 발밑등
    for(let i=0;i<6;i++){const z=2.6+i*1.62;c.part("step-light",s*1.535,.22,z,{yaw:-s*pi/2,age:.04});c.lamp(s*1.50,.22,z,.03,.08,{c:0xffe2b0,i:7});at(.012,.008,1.62,line,s*1.52,.006,z);}
  }
  if(total!==934)console.warn("[rooms] 문화관 좌석",total);
}

/* 꺾인 나무 벽: 겉모습의 각진 덩어리처럼 여덟 면으로 돌고, 면마다 작은 삼각면이 앞뒤로 어긋나 소리를 흩는다 */
const RING=[[-9.2,-15.98],[9.2,-15.98],[14.98,-10.6],[14.98,6.6],[11.9,14.98],[-11.9,14.98],[-14.98,6.6],[-14.98,-10.6]];
function walls(c){
  const {quad,tri,at,oak,perf,night,paint,glow,accent,solid,part}=c,levels=[2.7,4.5,6.3,8.3,10.3,12.2],r=(s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296))(73);
  for(let e=0;e<8;e++){
    const [ax,az]=RING[e],[bx,bz]=RING[(e+1)%8],len=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/len,uz=(bz-az)/len,nx=-uz,nz=ux,n=Math.max(2,Math.round(len/1.55));
    // u 는 벽을 따라, d 는 방 안쪽으로 나온 정도
    const at3=(u,y,d)=>[ax+ux*u+nx*d,y,az+uz*u+nz*d],node=[];
    for(let i=0;i<=n;i++)node.push(levels.map((y,j)=>{const end=i===0||i===n;return at3(len*i/n,y+(j&&j<5?(r()-.5)*.5:0),end||!j?.06:((i+j)%2?.46:.05)+r()*.1);}));
    quad(perf,at3(0,0,.06),at3(len,0,.06),at3(len,2.7,.06),at3(0,2.7,.06));
    for(let i=0;i<n;i++)for(let j=0;j<5;j++){
      const A=node[i][j],B=node[i+1][j],C=node[i+1][j+1],D=node[i][j+1];
      if((i+j)%2){tri(oak,A,B,C);tri(oak,A,C,D);}else{tri(oak,A,B,D);tri(oak,B,C,D);}
    }
    for(let i=0;i<n;i++)quad(night,node[i][5],node[i+1][5],at3(len*(i+1)/n,13.4,.02),at3(len*i/n,13.4,.02));
    const yaw=Math.atan2(nx,nz),mid=at3(len/2,2.72,.09);
    at(len,.05,.07,paint(0x3b2a20),mid[0],2.71,mid[2],{ry:yaw});at(len-.2,.012,.02,glow(0xffd9a0),mid[0]+nx*.03,2.68,mid[2]+nz*.03,{ry:yaw});
    c.lamp(mid[0]+nx*.16,2.64,mid[2]+nz*.16,len-.6,.08,{ry:yaw,c:0xffe6c6,i:1.1});
    at(len,.12,.03,paint(0x2a1f19),mid[0]-nx*.02,.06,mid[2]-nz*.02,{ry:yaw});
  }
  // 합창석 뒤 벽의 가는 빛줄기: 조명 단추에 따라 빛깔이 바뀐다
  for(let i=-6;i<=6;i++)if(i)at(.035,5.2-Math.abs(i)*.22,.03,accent,i*1.32,6.6+.12*Math.abs(i),-15.42);
  for(const s of sides){c.partition(s*14.31,s*15,.46,15);solid(s*12.6,s*15,10.6,15);solid(s*11.3,s*15,13.4,15);}
  c.partition(-15,15,14.5,15);
  // 뒤쪽 두 짝 문과 유도등
  c.part("door-steel-2",0,0,14.9,{yaw:pi,c:0x5a3f2c,age:.05});c.part("exit-sign",0,2.42,14.9,{yaw:pi,age:.04});
  for(const s of sides)c.part("hydrant-box",s*3.6,0,14.9,{yaw:pi,c:0xc9cccd,age:.05});
}

/* 천장: 짙은 면 아래 걸이봉과 조명, 무대 위에 매단 나무 반사판 */
function ceiling(c){
  const {quad,at,night,paint,glow}=c,H=13.4;
  quad(night,[-15,H,-16],[15,H,-16],[15,H,15],[-15,H,15]);
  for(const z of [-13.4,-9.9,-6.2,-2.4,1.6,5.6,9.6])for(let i=0;i<5;i++)c.part("grid-pipe",(i-2)*4.6,12.75,z,{size:[4.6,1,1],age:.05});
  const lamp=(x,y,z,yaw,i,down=.45)=>{c.part("spot-stage",x,y,z,{yaw,age:.05});c.lamp(x+Math.sin(yaw)*.25,y-.42,z+Math.cos(yaw)*.25,.16,.16,{c:0xfff3e2,i});};
  for(let i=0;i<8;i++)lamp((i-3.5)*1.9,12.75,1.6,pi-(i-3.5)*.12,30);
  for(let i=0;i<6;i++)lamp((i-2.5)*2.3,12.75,-9.9,(i-2.5)*-.2,22);
  for(const s of sides)for(let i=0;i<3;i++)lamp(s*7.9,12.75,-7.8+i*2.4,-s*pi/2,18);
  // 객석 위 작은 매입등: 공연 전처럼 은은하게
  for(const x of [-12,-8,-4,4,8,12])for(const z of [3.4,7.2,11]){if(Math.abs(x)>11&&z>10)continue;c.part("downlight",x,H,z,{s:1.4,age:.05});c.lamp(x,H-.02,z,.2,.2,{c:0xffeed8,i:9});}
  for(const s of sides)for(const z of [-9,-6,-3,0]){c.part("downlight",s*11.6,H,z,{s:1.4,age:.05});c.lamp(s*11.6,H-.02,z,.2,.2,{c:0xffeed8,i:7});}
  for(const x of [-6,-2,2,6]){c.part("downlight",x,H,-14.2,{s:1.4,age:.05});c.lamp(x,H-.02,-14.2,.2,.2,{c:0xffeed8,i:7});}
  // 음향 반사판: 다섯 줄로 엇갈려 매단 휜 나무판
  const rows=[[-10.2,10.3,5],[-7.6,10.9,4],[-5.0,11.1,5],[-2.4,10.9,4],[.3,10.5,5],[3.0,10.1,4]];
  rows.forEach(([z,y,n],j)=>{for(let i=0;i<n;i++){const x=(i-(n-1)/2)*2.92,k=y-Math.abs(x)*.05;c.part("reflector",x,k,z,{size:[2.6,H-k,1],c:j%2?0xcfa877:0xc99e6b,age:.05,yaw:0});}});
}

/* 무대: 단풍나무 마루, 앞면은 세로 살, 가운데 그랜드 피아노 */
function stage(c){
  const {quad,tri,at,deck,oak,paint,metal,glow,rim,solid}=c,Y0=.73,edge=[[-7.36,-3.5],[-5.3,-2.05],[5.3,-2.05],[7.36,-3.5]];
  const top=[[-7.36,-10.33],...edge,[7.36,-10.33]];for(let i=1;i<5;i++)tri(deck,[top[0][0],Y0,top[0][1]],[top[i][0],Y0,top[i][1]],[top[i+1][0],Y0,top[i+1][1]]);
  for(let i=0;i<3;i++){
    const [x0,z0]=edge[i],[x1,z1]=edge[i+1],len=Math.hypot(x1-x0,z1-z0),yaw=-Math.atan2(z1-z0,x1-x0),n=Math.round(len/.12),nx=-(z1-z0)/len,nz=(x1-x0)/len;
    quad(paint(0x2a1f19),[x0,0,z0],[x1,0,z1],[x1,Y0,z1],[x0,Y0,z0]);
    for(let k=0;k<n;k++){const t=(k+.5)/n;at(.07,Y0-.1,.03,oak,x0+(x1-x0)*t+nx*.02,(Y0-.1)/2+.03,z0+(z1-z0)*t+nz*.02,{ry:yaw});}
    at(len+.04,.05,.09,paint(0xb98a5c),(x0+x1)/2+nx*.01,Y0-.024,(z0+z1)/2+nz*.01,{ry:yaw});at(len,.012,.02,rim,(x0+x1)/2+nx*.05,Y0-.06,(z0+z1)/2+nz*.05,{ry:yaw});
  }
  solid(-15,15,-16,-2.01);
  quad(c.ground,[-15,0,15],[15,0,15],[15,0,-3.6],[-15,0,-3.6]);
  // 합창석 앞 낮은 단 하나와 보면대
  at(11.2,.2,1.7,deck,0,Y0+.1,-9.35);for(let i=0;i<7;i++){const x=(i-3)*1.5;c.part("music-stand",x,Y0+.2,-9.15,{yaw:pi+(i-3)*.04,age:.05});}
  // 피아노: 건반이 왼쪽, 뚜껑이 객석 쪽으로 열린다. 가운데 여덟 건반은 따로 놓는다
  const yaw=-pi/2+.10,px=-1.42,pz=-5.0,cs=Math.cos(yaw),sn=Math.sin(yaw),K=(x,y,z)=>[px+x*cs+z*sn,Y0+y,pz+z*cs-x*sn],kw=.0235;
  c.part("piano-grand",px,Y0,pz,{yaw,age:.03});c.part("piano-bench",...K(0,0,.42),{yaw,c:0x17181b,age:.04});
  for(let i=23;i<31;i++){at(kw-.001,.017,.15,paint(0xf1ece0),(i-25.5)*kw,.7370,-.105,{},K);if(i<30&&![1,4].includes(i%7))at(.0105,.012,.095,paint(0x141315),(i-25)*kw,.7505,-.132,{},K);}
}

function mobile(c){
  const {TH:T,box:B,cyl:C,accent,rim,mat:M}=c,brass=M(0x2a2624,.4,{metalness:.5}),lit=new T.MeshBasicMaterial({color:0xffdda3,toneMapped:false}),ice=lit;
  // A pair of fixed lighting trusses suspends a kinetic chandelier. One
  // instanced draw updates all pendants, with the tops of the wires anchored.
  const n=c.low?48:84,shape=new T.OctahedronGeometry(1);
  const jewels=new T.InstancedMesh(shape,accent,n);
  const strings=new T.InstancedMesh(new T.BoxGeometry(),brass,n);
  for(const mesh of [jewels,strings]){
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.userData.live=true;c.scene.add(mesh);
  }
  for(const r of [3.71,4.1]){
    for(const [y,m] of [[9.9,brass],[9.82,rim]]){
      c.add(new T.Mesh(new T.TorusGeometry(r,.035,7,80),m),0,y,-5.89,{rx:pi/2,cast:false});
    }
    for(let i=0;i<8;i++){
      const a=i*pi/4;
      B(.012,3.5,.012,brass,r*Math.sin(a),11.64,-5.89+r*Math.cos(a),off);
    }
  }
  const p=new T.Object3D();
  const positions=Array.from({length:n},(_,i)=>{
    const a=i*2*pi/n,r=i%2?3.71:4.1,x=r*Math.sin(a),z=-5.89+r*Math.cos(a);
    C(.035,.045,.08,i%2?lit:ice,x,9.68,z,off);
    return {x,z,a};
  });
  function update(t,wave,note,playing){
    for(let i=0;i<n;i++){
      const {x,z,a}=positions[i];
      const lift=Math.sin(a*3+t*1.36)*.77+Math.cos(a*4+t*.44)*.42;
      const along=Math.cos(a*2-note*pi/12);
      const y=6.85+lift+(playing?.47*Math.sin(a*5+t*2):0);
      p.position.set(x,y,z);p.scale.set(.06,.26+.36*wave*(.5+.5*along),.06);
      p.updateMatrix();jewels.setMatrixAt(i,p.matrix);
      p.position.y=(y+9.75)/2;p.scale.set(.007,9.75-y,.007);
      p.updateMatrix();strings.setMatrixAt(i,p.matrix);
    }
    jewels.instanceMatrix.needsUpdate=true;strings.instanceMatrix.needsUpdate=true;
  }
  update(0,0,0,false);return update;
}
})();
