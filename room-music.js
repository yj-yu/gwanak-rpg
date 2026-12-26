/* 54동 음악대학 3층 연습실.
   Sources: the renovated practice room and ensemble room photos on music.snu.ac.kr (donation and Arts Hall pages, seen in image search),
   www.snu.or.kr/new/?p=21161 (renovation project), masilwide.com/seoul-university-3 (building outline),
   music.snu.ac.kr/notice/14123 (practice rooms on floors 3 to 5).
   From the photos: a long narrow room lined with grooved light oak panels, two recessed light lines, black tracks with white
   cylinder spots, pale oak floor, a white framed glass door to a sky blue corridor, narrow tall black window frames.
   Estimated: room number, size for a grand piano (4.2 x 7.4 x 2.65 m), window positions and the outside view. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-music"])return;
const {L}=PlayKit,pi=Math.PI,off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const exit=L("출구","Exit"),play=L("피아노 연주","Play piano"),tempo=L("메트로놈","Metronome");
const view=L("창가","Window"),notes=["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B","C⁵"];
const demo=[0,7,9,4,2,5,7,12],beatRates=[90,120,72];
const guide=(id,n,yaw,pitch)=>({id,walk:id,n,yaw,pitch});
const keyW=.0235,X=2.1,ZN=-3.9,ZS=3.5,H=2.65;
Rooms.register("gw-music",{
  n:L("음악대학 3층 연습실","Music 3F Practice Room"),dong:"54",floor:3,batch:true,first:true,icon:"🎹",
  kits:["in-art","indoor","indoor-fix"],
  sub:L("피아노에서 여덟 음을 연주하고 다시 들어보세요","Play eight notes on the piano and listen back"),
  bounds:{x0:-X,x1:X,z0:ZN,z1:ZS+1.86},h:H,far:110,bright:.88,
  spawn:{x:1.18,z:2.95,cam:.30,pitch:.065},liftSpawn:{x:1.18,z:2.95,cam:.30,pitch:.065},
  cams:[guide("piano",play,0,.39),guide("tempo",tempo,-pi/2,.42),guide("view",view,0,-.02),guide("exit",exit,pi,.01)],
  onClose:quiet,
  *build(c){
    const {mat:M,spot,solid}=c,A=window.ArtRooms(c);
    const kit={...c,A,flat:(color,map=null)=>new c.TH.MeshBasicMaterial({color,map,toneMapped:false}),black:M(0x111113,.22),ivory:M(0xf0ece0,.35)};
    studio(kit);yield;const instrument=grand(kit),met=desk(kit);solid(-X,X,ZS-.07,ZS+1.86);// the corridor is only seen through the door
    let beat=0,blue=false;
    const phrase=[];
    spot({id:"piano",n:play,x:0,z:1.68,r:.5,pick:[0,.81,-.66,1.57,1.45,2.1],fn(){
      keyboard(c,instrument,phrase,beatRates[beat]);return false;
    }});
    spot({id:"tempo",n:L("빠르기 바꾸기","Change tempo"),x:1.22,z:-.3,r:.5,pick:[1.84,.86,-.3,.5,.5,1.2],fn(){
      beat=(beat+1)%beatRates.length;met(beatRates[beat]);
      return tr(L("피아노 재생 속도","Piano playback"))+"  "+beatRates[beat]+" BPM";
    }});
    spot({id:"view",n:L("노을과 별빛 바꾸기","Switch sunset and starlight"),x:.95,z:-2.75,r:.65,
      pick:[0,1.3,ZN,2.9,2.1,.2],fn(){
        blue=!blue;A.mood=blue?0x24365e:0xffb486;
        return blue?L("별빛 아래의 관악산","Gwanak under the stars"):L("연습실에 비치는 저녁놀","Sunset in the studio");
      }});
    spot({id:"exit",n:exit,x:0,z:2.79,r:.41,pick:[0,1.1,ZS,1.1,2.2,.2],fn(){Rooms.close();return false;}});
    solid(-1.68,-1.24,-.62,-.18);
    c.host({key:"pianist",role:"prof",top:"#564557",x:-1.46,z:-.4,dir:1.06,
      name:L("피아노 선생님에게 묻기","Ask the pianist"),
      lines:[L("피아노에 앉아 건반을 눌러 봐. 방금 친 여덟 음이 남아.","Tap the piano keys. The last eight notes stay on the score."),
        L("벽 쪽 메트로놈으로 다시 듣는 속도를 바꿀 수 있어.","Change the playback tempo at the metronome by the wall.")]});
    yield* A.done();
  }
});

// Grooved oak box, light lines, tracks, two tall windows, glass door and the corridor behind it.
function studio(c){
  const {A,box:B,cyl:C,solid,surf,part,mat:M,flat}=c;
  const oak=A.lying("wood-perf",{c:0xb99f7e}),board=surf("wood-perf",{c:0xb99f7e}),frame=M(0x1b1d1f,.5),white=surf("paint",{c:0xeceae4}),blue=surf("paint",{c:0x9cc4dd}),track=M(0x141517,.5),can=M(0xf1f1ee,.45),hot=flat(0xfff3dc);
  const put=(id,x,y,z,o={})=>part(id,x,y,z,{age:.05,...o});
  A.quads([[-X,X,ZN,ZS]],surf("oak",{c:0xb7ab98,tint:true}),{floor:true});
  for(const s of [-1,1]){B(.12,H+.3,ZS-ZN+.2,oak,s*(X+.06),(H+.3)/2,(ZN+ZS)/2);B(.018,.07,ZS-ZN,M(0x8d7657,.6),s*(X-.009),.035,(ZN+ZS)/2,off);for(let i=1;i<4;i++)B(.008,H,.006,frame,s*(X-.002),H/2,ZN+i*1.85,off);}
  // Ceiling: grooved panels, the middle bay raised by 10 cm
  for(const s of [-1,1]){B(.92,.1,ZS-ZN,board,s*(X-.46),H+.05,(ZN+ZS)/2,off);B(.03,.095,ZS-ZN,white,s*(X-.935),H+.0525,(ZN+ZS)/2,off);}
  B(2.4,.1,ZS-ZN,board,0,H+.15,(ZN+ZS)/2,off);
  for(const s of [-1,1])for(let i=0;i<3;i++){const z=ZN+1.35+i*2.35;put("light-line",s*1.42,H+.062,z,{yaw:pi/2,size:[2.2,1,1],c:0xffffff});c.lamp(s*1.42,H-.006,z,.055,2.2,{c:0xfff4e0,i:4,down:1});}
  for(const x of [-.86,0,.86]){B(.034,.03,6.6,track,x,H+.085,-.2,off);
    for(let i=0;i<5;i++){const z=-3+i*1.42+(x?.2:0);if(!x&&i===2)continue;B(.03,.05,.10,track,x,H+.05,z,off);C(.036,.036,.15,can,x,H-.05,z,{rx:x*.5,rz:-x*.35,seg:16});C(.028,.028,.006,hot,x-x*.03,H-.126,z+x*.04,{rx:x*.5,rz:-x*.35,seg:14,cast:false});c.lamp(x,H-.13,z,.06,.06,{c:0xffeccb,i:9,down:1});}}
  put("ac-cassette",0,H+.1,-.16);
  // Two narrow windows with black frames, a transom at two thirds
  const w=.62,y0=.42,y1=2.32,xs=[-.95,.95];let a=-X;
  for(const x of [...xs,null]){const b=x==null?X:x-w/2;B(b-a,H+.3,.24,oak,(a+b)/2,(H+.3)/2,ZN-.12);a=x+w/2;}
  for(const x of xs){
    B(w,y0,.24,oak,x,y0/2,ZN-.12);B(w,H+.3-y1,.24,oak,x,(H+.3+y1)/2,ZN-.12);B(w+.02,.03,.27,white,x,y0+.015,ZN-.115,off);
    for(const s of [-1,1])B(.05,y1-y0,.07,frame,x+s*(w/2-.025),(y0+y1)/2,ZN-.17,off);for(const y of [y0+.055,1.68,y1-.025])B(w,.05,.07,frame,x,y,ZN-.17,off);
    B(.02,.10,.03,frame,x-w/2+.06,1.1,ZN-.12,off);c.window(x,(y0+y1)/2,ZN-.16,w-.1,y1-y0-.1,{ry:0,sky:1});
  }
  const gl=c.panel(2.6,2,A.glass,0,1.37,ZN-.175);gl.userData.live=true;
  A.sky(0,6,-60,120,44,0,17);A.woods([-15,15,-9,1.0,-15,-9.5],120,3.0,{seed:54});A.woods([-26,26,-8,2.2,-27,-19],90,4.2,{seed:5});
  // Glass door to the corridor
  const d=.53;for(const s of [-1,1])B(X-d,H+.3,.2,oak,s*(X+d)/2,(H+.3)/2,ZS+.1);B(2*d,H+.3-2.17,.2,oak,0,(H+.3+2.17)/2,ZS+.1);
  put("door-sound",0,0,ZS+.075,{yaw:pi,c:0xeceae4});
  A.quads([[-3.4,3.4,ZS+.02,ZS+1.9]],surf("terrazzo",{c:0xb9b6ad}));B(6.8,2.7,.1,blue,0,1.35,ZS+1.9);B(6.8,.1,1.9,white,0,2.62,ZS+1.0,off);for(const s of [-1,1])B(.1,2.7,1.9,blue,s*3.4,1.35,ZS+.95,off);
  put("light-line",0,2.57,ZS+1.0,{size:[2.4,1,1],c:0xffffff});c.lamp(0,2.5,ZS+1.0,2.4,.06,{c:0xffffff,i:4,down:1});A.sign(["3F"],1.05,1.7,ZS+1.84,.34,.34,{ry:pi,bg:"#f3f1ea",fg:"#2b3f55"});
  // Folding chairs, music stands, air purifier by the walls
  for(const [x,z,r] of [[-1.62,1.35,1.3],[-1.64,2.02,1.62],[1.62,1.75,-1.45]]){put("chair-fold",x,0,z,{yaw:r,c:0x232527});solid(x-.26,x+.26,z-.26,z+.26);}
  put("music-stand-wood",-1.02,0,1.62,{yaw:.9});put("music-stand",-1.62,0,-2.55,{yaw:.7,c:0x1b1c1f});put("music-stand",-1.28,0,-3.05,{yaw:.3,c:0x1b1c1f});solid(-1.9,-1.0,-3.4,-2.3);
  put("air-box",1.72,0,2.62,{yaw:-pi/2});solid(1.55,X,2.4,2.85);
}

function grand(c){
  const {box:B,panel:P,solid,part,black,ivory}=c;
  part("piano-grand",0,0,.348,{age:.03});part("piano-bench",0,0,.80,{c:0x17181b,age:.05});
  const paper=score(c);
  for(const s of [-1,1])P(.205,.273,paper,s*.106,1.128,-.052,{rx:-.384,ry:s*.03});
  const keys=[];
  // C4 to C5 move independently. The other 75 keys belong to the piano part.
  for(let i=23;i<=30;i++){
    const x=(i-25.5)*keyW;
    function add(sharp){
      const mat=sharp?black:ivory,y=sharp?.741:.725;
      const obj=B(sharp?.0105:.0225,sharp?.032:.041,sharp?.096:.150,c.mat(mat.color.getHex(),.35,{name:"key"+keys.length}),
        x+(sharp?keyW*.5:0),y,sharp?.216:.243,off);
      obj.userData.live=true;keys.push({obj,y});
    }
    add(false);
    if(i<30&&![1,4].includes(i%7))add(true);
  }
  solid(-.78,.78,-.95,.37);solid(-.78,.2,-1.76,-.95);solid(-.36,.36,.60,1);
  return {keys};
}
function score(c){
  return c.flat(0xffffff,c.tex(360,480,(g,w,h)=>{
    g.fillStyle="#f3e1bd";g.fillRect(0,0,w,h);
    g.textAlign="center";g.font="italic bold 27px serif";g.fillStyle="#392a1c";g.fillText("Andante",180,43);
    for(let i=0;i<6;i++){
      const y=81+i*62;
      for(let j=0;j<5;j++)g.fillRect(27,y+j*7,306,1.45);
      for(let j=0;j<4;j++)g.fillRect(27+j*102,y,2,29);
      for(let j=0;j<12;j++){
        const x=41+25.5*j,v=y+26-demo[(i*12+j)%8]*2;
        g.beginPath();g.ellipse(x,v,6,4,-.38,0,2*pi);g.fill();
        g.fillRect(x+4,v-23,1.7,23);
      }
    }
  }));
}
function desk(c){
  const {A,box:B,panel:P,solid,part,surf,mat:M,flat,tex}=c;
  // Low side table with the metronome and a few scores
  const top=surf("deco-oak",{c:0xcdb692,tint:true}),leg=M(0x2a2c2f,.5),z0=-.3,x0=1.86;
  B(.46,.03,1.2,top,x0,.735,z0);for(const s of [-1,1])for(const k of [-1,1])B(.03,.72,.03,leg,x0+k*.20,.36,z0+s*.56);for(const s of [-1,1])B(.40,.03,.03,leg,x0,.68,z0+s*.56,off);
  solid(1.6,X,-.92,.32);
  const paper=score(c),milk=M(0xf3efe2,.85);
  for(let i=0;i<4;i++)B(.225,.012,.30,i%2?M(0x37506b,.7):milk,x0,.757+i*.012,-.03,{ry:pi/2+i*.07});
  P(.215,.287,paper,x0,.8005,-.03,{rx:-pi/2,rz:-pi/2-.21});
  part("metronome",x0,.75,-.42,{yaw:-pi/2,age:.04});
  const arm=c.group(x0-.052,.75+.045,-.42);
  arm.userData.live=true;arm.rotation.z=-.19;
  const swing=c.group(0,0,0,0,arm);B(.0025,.165,.0035,A.steel,0,.0825,0,{to:swing,cast:false});B(.008,.018,.020,A.steel,0,.118,0,{to:swing,cast:false});
  const tag=tex(400,104,()=>{});
  B(.02,.062,.21,M(0x17191b,.5),x0-.16,.782,-.42);P(.20,.052,flat(0xffffff,tag),x0-.171,.783,-.42,{ry:-pi/2});
  let bpm,phase=0;
  function set(v){
    bpm=v;const g=tag.image.getContext("2d");
    g.fillStyle="#101214";g.fillRect(0,0,400,104);g.fillStyle="#ff8a4a";
    g.textAlign="center";g.font="bold 73px monospace";g.fillText(v+" BPM",200,77);tag.needsUpdate=true;
  }
  set(beatRates[0]);
  c.anim((_,dt)=>{phase+=dt*pi*bpm/60;swing.rotation.x=.45*Math.sin(phase);});
  return set;
}

// The room never opens a microphone or starts a background track. One short
// synthesized chord or phrase per gesture, released on departure or tab hide.
let audio=null;
function hide(){if(document.hidden)quiet();}
function quiet(){
  if(!audio)return;
  const ctx=audio;audio=null;
  document.removeEventListener("visibilitychange",hide);
  ctx.close().catch(()=>{});
}
function volume(){
  let s=window.__audio?.S;
  if(!s)try{s=JSON.parse(localStorage.getItem("gwanak.audio.v1"));}catch(_){}
  return s?.mute?0:Math.max(0,Math.min(1,(s?.sfx??.8)*(s?.master??.8)));
}
function sound(seq,step){
  const AC=window.AudioContext||window.webkitAudioContext,level=volume();
  if(!AC||!level||document.hidden)return false;
  try{
    if(!audio){
      audio=new AC();document.addEventListener("visibilitychange",hide);
    }
    const a=audio;
    if(a.state!=="running")a.resume().catch(()=>{if(audio===a)quiet();});
    const start=a.currentTime;
    for(const [i,key] of seq.entries()){
      const at=start+i*step,base=261.6256*2**(key/12);
      // The upper partials die sooner, leaving a soft unison tail.
      for(const [ratio,loud,dur] of [[1,.134,1.61],[1.002,.051,1.35],[2.006,.061,.68],[3.011,.024,.31]]){
        const osc=a.createOscillator(),gain=a.createGain();
        osc.frequency.value=base*ratio;
        gain.gain.setValueAtTime(0,at);
        gain.gain.linearRampToValueAtTime(level*loud,at+.008);
        gain.gain.exponentialRampToValueAtTime(.0001,at+dur);
        osc.connect(gain);gain.connect(a.destination);osc.start(at);osc.stop(at+dur+.01);
      }
    }
    return true;
  }catch(_){quiet();return false;}
}

function keyboard(c,{keys},phrase,bpm){
  const layer=document.createElement("div");
  layer.id="music-keys";
  layer.style.cssText="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);touch-action:none";
  for(const edge of ["left","right"]){
    const mask=document.createElement("div");
    mask.style.cssText="position:absolute;top:-20%;height:140%;width:50vw;"+edge+":100%;background:linear-gradient(to "+edge+",#08101d56,#08101da1 72%,#08101db8);mask-image:linear-gradient(transparent,black 16%,black 84%,transparent)";
    layer.appendChild(mask);
  }
  const strip=document.createElement("div");
  strip.style.cssText="position:absolute;bottom:calc(100% + 26px);width:100%;display:flex;align-items:center;gap:8px;color:#fff3d6;background:#112937ed;border-radius:9px";
  layer.appendChild(strip);
  const status=document.createElement("span");
  status.style.cssText="flex:1;padding-left:10px;font:bold clamp(11px,3vw,16px) system-ui;text-align:center;white-space:nowrap";
  status.setAttribute("role","status");strip.appendChild(status);
  const reset=document.createElement("button");reset.type="button";reset.textContent=tr(L("지우기","Clear"));strip.appendChild(reset);
  const listen=L("다시 듣기","Play back"),sample=L("예시 듣기","Play example");
  const step=30/bpm;
  let scheduled=[],silent=false;
  function refresh(){
    status.textContent=(silent?"♪ ×   ":"")+(phrase.length?phrase.map(n=>notes[n]).join(" "):tr(L("건반을 눌러 보세요","Tap the keys")));
    replay.n=phrase.length?listen:sample;
  }
  function cancel(){
    if(scheduled.length)quiet();
    scheduled=[];
  }
  const replay={n:sample,fn(){
    cancel();
    const seq=phrase.length?phrase:demo,now=performance.now();
    scheduled=seq.map((n,i)=>({n,at:now+i*step*1000}));
    silent=!sound(seq,step);refresh();return false;
  }};
  reset.onclick=()=>{cancel();phrase.length=0;refresh();};
  refresh();
  function strike(i){
    cancel();phrase.push(i);if(phrase.length>8)phrase.shift();
    keys[i].until=performance.now()+208;
    silent=!sound([i],0);refresh();
  }
  // Transparent semantic hit areas track the actual moving 3D keys. A tap
  // or a keyboard-activated button plays the same note; no global handlers.
  for(const [i,k] of keys.entries()){
    const el=document.createElement("button"),sharp=notes[i].includes("♯");
    el.type="button";el.textContent=notes[i];el.dataset.note=String(i);
    el.style.cssText="position:absolute;border-radius:2px;display:flex;align-items:flex-end;justify-content:center;padding:0 0 6px;background:transparent;font:bold clamp(10px,2.8vw,16px) system-ui;color:"+(sharp?"#ffe9b3":"#653424")+";z-index:"+(sharp?2:1);
    el.onpointerdown=e=>{if(e.button===0)strike(i);};
    el.onclick=e=>{if(!e.detail)strike(i);};
    k.el=el;k.until=0;
    layer.appendChild(el);
  }
  // The exposed upper ends of the white keys are narrower between sharps.
  layer.onpointerdown=e=>{
    if(e.target!==layer||e.button!==0)return;
    const bounds=layer.getBoundingClientRect();
    const column=Math.floor(8*(e.clientX-bounds.left)/bounds.width);
    if(column>=0&&column<8)strike([0,2,4,5,7,9,11,12][column]);
  };
  let previousWidth=0,previousHeight=0;
  function track(_,camera){
    if(previousWidth!==innerWidth||previousHeight!==innerHeight){
      previousWidth=innerWidth;previousHeight=innerHeight;
      const cx=keyW,cz=.243,h=Math.max(.317,.232/camera.aspect);
      const eye=.7455+h/(2*Math.tan(camera.fov*pi/360));
      camera.position.set(cx,eye,cz);camera.rotation.set(-pi/2,0,0);
      const w=keyW*8,depth=.155;
      layer.style.width=100*w/(h*camera.aspect)+"%";layer.style.height=100*depth/h+"%";
      for(const {obj,el,y} of keys){
        const kIsSharp=obj.scale.z<.1,q=(eye-.7455)/(eye-y-obj.scale.y/2),s=el.style;
        s.width=100*obj.scale.x*q/w+"%";s.height=kIsSharp?100*obj.scale.z*q/depth+"%":"35%";
        s.left=50+100*(obj.position.x-cx-obj.scale.x/2)*q/w+"%";
        s.top=kIsSharp?50+100*(obj.position.z-cz-obj.scale.z/2)*q/depth+"%":"65%";
      }
    }
    const now=performance.now();
    if(audio&&window.__audio?.S.mute)quiet();
    while(scheduled.length&&scheduled[0].at<=now){
      const item=scheduled.shift();keys[item.n].until=item.at+192;
    }
    for(const k of keys){
      const down=now<k.until;
      k.obj.position.y=k.y-(down?.008:0);
      k.obj.material.emissive.setHex(down?0xff740d:0);
    }
  }
  c.follow(replay,track,()=>{
    for(const k of keys){k.obj.position.y=k.y;k.obj.material.emissive.setHex(0);delete k.el;}
    layer.remove();quiet();
  });
  document.getElementById("rooms-cv").after(layer);
}
})();
