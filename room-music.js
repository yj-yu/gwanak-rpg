/* 54동. https://music.snu.ac.kr/notice/14123?page=1 (SNU Music, 2026-10-01)
   The reopening notice lists practice rooms on floors 3–5. The shared 3F
   studio, floor plan, piano, mountain view and music are original game art. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-music"])return;
const {L}=PlayKit,pi=Math.PI,off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const exit=L("출구","Exit"),play=L("피아노 연주","Play piano"),tempo=L("메트로놈","Metronome");
const view=L("창가","Window"),notes=["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B","C⁵"];
const demo=[0,7,9,4,2,5,7,12],beatRates=[90,120,72];
const guide=(id,n,yaw,pitch)=>({id,walk:id,n,yaw,pitch});
const keyW=.0235;
Rooms.register("gw-music",{
  n:L("음악대학 3층 연습실","Music 3F Practice Room"),dong:"54",floor:3,batch:true,first:true,icon:"🎹",
  sub:L("피아노에서 여덟 음을 연주하고 다시 들어보세요","Play eight notes on the piano and listen back"),
  bounds:{x0:-4.3,x1:4.3,z0:-4.1,z1:4.1},h:3.65,
  spawn:{x:1.18,z:3.15,cam:.32,pitch:.065},liftSpawn:{x:1.18,z:3.15,cam:.32,pitch:.065},
  cams:[guide("piano",play,0,.39),guide("tempo",tempo,-pi/2,.28),guide("view",view,0,-.05),guide("exit",exit,pi,.01)],
  onClose:quiet,
  build(c){
    const {TH:T,mat:M,spot,solid}=c;
    const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
    const ink=M(0x1d1e27,.34),gold=M(0xeab771,.32,{metalness:.32}),walnut=M(0x80412a),
      maple=M(0xd4935b),felt=M(0x174454),milk=M(0xffebcb),lamp=flat(0xffeca9);
    const kit={...c,flat,ink,gold,walnut,maple,felt,milk,lamp};
    const sky=studio(kit),instrument=grand(kit),met=desk(kit);
    let beat=0,blue=false;
    const phrase=[];
    spot({id:"piano",n:play,x:0,z:1.68,r:.5,pick:[0,.81,-.66,1.57,1.45,2.1],fn(){
      keyboard(c,instrument,phrase,beatRates[beat]);return false;
    }});
    spot({id:"tempo",n:L("빠르기 바꾸기","Change tempo"),x:2.1,z:-.3,r:.56,pick:[3.69,1,-.3,.82,1.38,1.86],fn(){
      beat=(beat+1)%beatRates.length;met(beatRates[beat]);
      return tr(L("피아노 재생 속도","Piano playback"))+"  "+beatRates[beat]+" BPM";
    }});
    spot({id:"view",n:L("노을과 별빛 바꾸기","Switch sunset and starlight"),x:1.88,z:-2.35,r:.65,
      pick:[0,1.92,-3.99,7.4,2.81,.14],fn(){
        blue=!blue;sky(blue);
        return blue?L("별빛 아래의 관악산","Gwanak under the stars"):L("연습실에 비치는 저녁놀","Sunset in the studio");
      }});
    spot({id:"exit",n:exit,x:0,z:2.89,r:.41,pick:[0,1.21,3.96,1.5,2.45,.19],fn(){Rooms.close();return false;}});
    solid(-3.16,-2.7,-.38,.08);
    c.host({key:"pianist",role:"prof",top:"#564557",x:-2.93,z:-.15,dir:1.06,
      name:L("피아노 선생님에게 묻기","Ask the pianist"),
      lines:[L("피아노에 앉아 건반을 눌러 봐. 방금 친 여덟 음이 남아.","Tap the piano keys. The last eight notes stay on the score."),
        L("책상 위 메트로놈으로 다시 듣는 속도를 바꿀 수 있어.","Change the playback tempo at the metronome on the desk.")]});
  }
});

// Generate the mountain silhouettes, dusk haze and lights once per sky change.
function studio(c){
  const {TH:T,scene,low,tex,flat,mat:M,box:B,panel:P,cyl:C,solid,ink,maple,walnut,gold,lamp,felt,milk}=c;
  let seed=54;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  const grain=tex(512,512,(g,w,h)=>{
    for(let i=0;i<8;i++){
      g.fillStyle=["#ae6b45","#bc7b4f","#bb7951","#c38055","#b97951"][i%5];
      g.fillRect(64*i,0,64,h);
      g.fillStyle="#522d2480";g.fillRect(64*i,0,2,h);g.fillRect(64*i,i*161%h,64,2);
      for(let j=0;j<480;j++){
        g.fillStyle=j%3?"#ffdfb711":"#41180a13";g.fillRect(i*64+rnd()*64,rnd()*h,1,rnd()*120);
      }
    }
  },4,2);
  c.shell({floor:M(0xffffff,.45,{map:grain}),wall:0x62402f,ceil:0x392e2d,lights:[],amb:1.28,ground:0xe1bda4});
  const sun=new T.DirectionalLight(0xffcb8c,2.12);
  sun.position.set(3,4,-5);scene.add(sun);
  if(!low){
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.009;
    Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:18});
  }
  const pool=new T.PointLight(0xffddab,8,6,1.65);
  pool.position.set(0,2.77,.84);scene.add(pool);
  const panorama=tex(1536,576,()=>{});
  const sky=night=>{
    const g=panorama.image.getContext("2d"),w=1536,h=576;
    const grad=g.createLinearGradient(0,0,0,h*.81);
    const colors=night?["#101731","#2b4371","#577daf","#d8bbca"]:["#716795","#b67f95","#ffb080","#ffe9a6"];
    colors.forEach((col,i)=>grad.addColorStop([0,.32,.64,1][i],col));
    g.fillStyle=grad;g.fillRect(0,0,w,h);seed=54;
    function disc(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill();}
    if(night)for(let i=0;i<420;i++)disc(w*rnd(),h*rnd()*.55,.35+1.14*rnd(),"#fffbe2b0");
    const x=1025,y=night?110:232,r=night?29:57;
    const halo=g.createRadialGradient(x,y,r,x,y,380);
    halo.addColorStop(0,night?"#badfff40":"#ffd693c9");halo.addColorStop(1,"#ffca7300");
    disc(x,y,380,halo);disc(x,y,r,night?"#e4f0fa":"#fff7cf");
    for(let j=0;j<38;j++){
      g.fillStyle=night?"#eaf8ff07":"#fff3c220";
      g.beginPath();g.ellipse(w*rnd(),80+rnd()*220,40+200*rnd(),.5+4*rnd(),-.04,0,2*pi);g.fill();
    }
    for(let j=0;j<4;j++){
      g.fillStyle=(night?["#535483","#39466e","#273856","#14253e"]:["#d18775","#a66668","#714f60","#3d3d51"])[j];
      let rough=0;
      for(let i=0;i<w;i++){
        rough=rough*.86+1.5*(rnd()-.5);
        const u=i*.007+j*1.71;
        const line=284+j*51+40*Math.sin(u)+19*Math.sin(2.87*u)+7*Math.cos(u*8)+rough*2;
        g.fillRect(i,line,1,h);
      }
    }
    for(let i=0;i<w;){
      const width=32+Math.floor(58*rnd()),y=417+Math.round(127*rnd());
      g.fillStyle=night?"#16223b":"#4d4150";g.fillRect(i,y,width,h);
      g.fillRect(i+6,y-7,width*.32,8);
      g.fillStyle=night?"#31445c":"#765964";g.fillRect(i,y,width*.15,h);
      for(let a=i+width*.2;a<i+width-6;a+=9)for(let b=y+9;b<h;b+=14){
        g.fillStyle=rnd()<.22?"#ffda86":"#29273e";g.fillRect(a,b,5,7);
      }
      i+=width+3;
    }
    panorama.needsUpdate=true;
    sun.color.setHex(night?0x92bfff:0xffcb8c);sun.intensity=night?.92:2.12;
  };
  sky(false);
  P(7.84,2.94,flat(0xffffff,panorama),0,1.97,-4.045);
  for(let i=-2;i<=2;i++)B(.063,3,.092,ink,i*1.94,1.96,-3.96,off);
  for(const y of [.5,3.01,3.44])B(7.85,.068,.093,ink,0,y,-3.96,off);
  B(7.87,.084,.33,maple,0,.47,-3.91,off);
  solid(-4.3,4.3,-4.1,-3.73);
  // Scalloped acoustic fins and felt-lined side bays.
  for(const s of [-1,1]){
    for(let i=0;i<53;i++){
      const z=i*.15-3.9,d=.13+.07*Math.cos(i*.32);
      B(d,3.56,.065,i%4?maple:walnut,(4.29-d/2)*s,1.78,z,off);
    }
    for(let i=0;i<9;i++){
      const z=-3.4+i*.85;
      B(.09,1.48+.73*Math.cos(i*1.45),.74,felt,4.025*s,1.91,z,off);
      B(.04,.05,.72,gold,3.973*s,1.91,z,off);
    }
    B(.4,.05,8,lamp,s*4.02,3.44,0,off);
    solid(3.97*s,4.3*s,-4.1,4.1);
    for(let i=0;i<21;i++)B(.07,3.62,.12,maple,s*(.87+i*.16),1.81,4.02,off);
    B(.72,2.39,.11,walnut,s*.367,1.2,3.94);
    B(.55,1.36,.024,felt,s*.367,1.58,3.87);
    B(.036,.42,.091,gold,s*.126,1.04,3.81);
  }
  solid(-.78,.78,3.76,4.1);
  B(1.56,.14,.2,ink,0,2.46,3.96);
  const mark=tex(512,128,(g,w,h)=>{
    g.fillStyle="#193340";g.fillRect(0,0,w,h);g.fillStyle="#f2d3a1";
    g.textAlign="center";g.font="bold 57px sans-serif";g.fillText("54    /    3F    ↑    EXIT",256,86,474);
  });
  P(1.57,.39,flat(0xffffff,mark),0,2.82,3.86,{ry:pi});
  for(let i=0;i<19;i++){
    const z=i*.41-3.69;
    B(7.6,.084,.29,walnut,0,3.54,z,off);
    if(i%4===1)B(7.58,.023,.031,lamp,0,3.49,z,off);
  }
  for(const [r,y] of [[1.55,3.18],[1.24,2.96],[.96,2.74]]){
    for(let i=0;i<3;i++){
      const a=i*pi*2/3;
      B(.009,3.5-y,.009,gold,Math.cos(a)*r,(3.5+y)/2,Math.sin(a)*r-.46,off);
    }
    for(const [m,dy] of [[gold,0],[lamp,-.025]])
      c.add(new T.Mesh(new T.TorusGeometry(r,.026,7,72),m),0,y+dy,-.46,{rx:pi/2,cast:false});
  }
  const rug=tex(768,768,(g,w,h)=>{
    g.translate(w/2,h/2);g.fillStyle="#193746";g.fillRect(-384,-384,768,768);
    for(let j=0;j<9000;j++){g.fillStyle="#c2e5f017";g.fillRect(rnd()*w-384,rnd()*h-384,2,2);}
    for(const r of [312,318,363,368,379]){
      g.strokeStyle="#d4ad74";g.lineWidth=r===363?4:1.5;g.beginPath();g.arc(0,0,r,0,2*pi);g.stroke();
    }
    for(let i=0;i<116;i++){
      g.rotate(pi/58);g.fillStyle=i%4?"#b38463":"#e4ca93";g.fillRect(-2,326,4,i%4?18:29);
    }
  });
  c.add(new T.Mesh(new T.CircleGeometry(2.05,84),M(0xffffff,.94,{map:rug})),0,.007,-.5,{rx:-pi/2,cast:false});
  // Side bench with sheet folios and a cluster of brass-framed lamps.
  B(.69,.33,2.68,walnut,-3.61,.22,1.92);
  B(.78,.14,2.73,felt,-3.61,.458,1.92);
  B(.18,.52,2.73,felt,-3.9,.73,1.92);
  for(let i=0;i<3;i++){
    B(.38,.046,.31,i%2?gold:ink,-3.58,.55+i*.05,1.08,{ry:i*.24});
    B(.36,.03,.305,milk,-3.57,.55+i*.05,1.08,{ry:i*.24});
  }
  solid(-4.3,-3.19,.56,3.31);
  for(let i=0;i<3;i++){
    const x=-3.64+.23*i,z=-2.64-.24*i,y=1.45+.32*i;
    C(.026,.026,y,gold,x,y*.5,z);
    C(.184,.214,.041,ink,x,.026,z);
    C(.16,.21,.49,lamp,x,y,z,{seg:24,cast:false});
    C(.208,.208,.026,gold,x,y-.244,z,{seg:24});
  }
  solid(-3.91,-2.92,-3.42,-2.39);
  return sky;
}

function grand(c){
  const {TH:T,box:B,panel:P,cyl:C,mat:M,tex,solid,ink,gold,walnut,felt,lamp}=c;
  const black=M(0x252839,.25,{metalness:.1}),ivory=M(0xfff1cf,.35),red=M(0xa62223);
  // Curved bent rim, cast plate, open lid. Shape's Y points toward the tail.
  const rim=new T.Shape();
  rim.moveTo(-.749,0);rim.lineTo(.749,0);rim.lineTo(.749,.52);
  rim.bezierCurveTo(.749,1.41,.05,1.19,.01,1.97);
  rim.bezierCurveTo(-.02,2.54,-.749,2.53,-.749,2);rim.closePath();
  function profile(m,height,x,y,scale,angle=0){
    const geo=new T.ExtrudeGeometry(rim,{depth:height,bevelSegments:2,bevelSize:.008,bevelThickness:.005,curveSegments:20});
    geo.translate(.749,0,0);geo.rotateX(-pi/2);geo.rotateZ(angle);
    const mesh=c.add(new T.Mesh(geo,m),x,y,0);
    mesh.scale.setScalar(scale);
  }
  profile(black,.3,-.749,.675,1);
  profile(gold,.014,-.721,.98,.963);
  profile(black,.044,-.749,.998,1,.52);
  // Prop stick and diagonal braces above individual copper strings.
  function rod(a,b,w,m){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u);
    const p=u.lerp(v,.5);
    B(w,d.length(),w,m,p.x,p.y,p.z,off).quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  }
  rod([.644,.994,-.56],[.46,1.694,-.42],.032,black);
  rod([-.57,1.02,-2.04],[.53,1.02,-.47],.046,walnut);
  for(let i=0;i<84;i++){
    const x=-.634+i*.0152,depth=.55+1.53/(1+Math.exp(7.5*(x+.055)));
    rod([x,1.008,-.1],[x-.045,1.008,-depth],.0036,i%4?walnut:ink);
  }
  for(const [x,z] of [[-.66,.078],[.66,.078],[-.37,-2.1]]){
    C(.061,.061,.077,gold,x,.054,z,{rx:pi/2});
    C(.045,.042,.089,ink,x,.075,z,{rx:pi/2});
    C(.043,.038,.076,gold,x,.133,z);
    C(.066,.036,.49,black,x,.404,z,{seg:8});
    B(.155,.142,.157,black,x,.608,z);
    C(.077,.076,.018,gold,x,.53,z);
  }
  B(.21,.062,.16,black,0,.101,-.11);
  for(const s of [-1,1]){
    B(.035,.49,.065,black,s*.075,.365,-.11);
    B(.081,.17,.356,black,s*.708,.752,.164);
  }
  for(const x of [-.05,0,.05])B(.036,.025,.163,gold,x,.104,.004,{rx:-.13});
  B(1.49,.092,.361,black,0,.65,.168);
  B(1.485,.009,.013,gold,0,.669,.348);
  B(1.39,.064,.029,red,0,.733,.161);
  B(1.41,.209,.057,black,0,.877,.103,{rx:-.19});
  B(1.43,.008,.014,gold,0,.926,.115);
  const plaque=tex(768,112,(g,w,h)=>{
    g.fillStyle="#edbd7a";g.textAlign="center";g.font="bold 60px serif";
    g.fillText("G   W   A   N   A   K",w/2,77);
  });
  const logo=P(.31,.045,new T.MeshBasicMaterial({map:plaque,transparent:true,toneMapped:false}),0,.865,.137,{rx:-.19});
  B(.604,.343,.024,black,0,1.167,-.038,{rx:-.21});
  const paper=score(c);
  for(const s of [-1,1])P(.218,.288,paper,s*.11,1.16,-.014,{rx:-.21,ry:s*.04});
  B(.52,.018,.059,gold,0,1.011,.025);
  const keys=[];
  // An 88 key A0–C8 keyboard. C4–C5 move independently, all others batch.
  for(let i=0;i<52;i++){
    const x=(i-25.5)*keyW;
    function add(sharp){
      const mat=sharp?black:ivory,y=sharp?.763:.725;
      const obj=B(sharp?.012:.0227,sharp?.032:.041,sharp?.094:.155,
        i>=23&&i+(sharp?1:0)<=30?M(mat.color.getHex(),.35,{name:"key"+keys.length}):mat,
        x+(sharp?keyW*.5:0),y,sharp?.216:.243,off);
      if(i>=23&&i+(sharp?1:0)<=30){
        obj.userData.live=true;keys.push({obj,y});
      }
    }
    add(false);
    if(i<51&&![1,4].includes(i%7))add(true);
  }
  solid(-.76,.76,-1.32,.359);solid(-.76,.16,-2.43,-1.32);
  // Contact shadows on the woven rug also ground the instrument at low quality.
  const shade=tex(128,128,(g,w,h)=>{
    const v=g.createRadialGradient(64,64,0,64,64,64);
    v.addColorStop(0,"#0b0811ab");v.addColorStop(.65,"#0b08114b");v.addColorStop(1,"#0b081100");
    g.fillStyle=v;g.fillRect(0,0,w,h);
  });
  const soft=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false});
  for(const [x,z,w,h] of [[0,-.84,2.4,3.43],[0,.792,1.22,.78],[-.66,.078,.36,.38],[.66,.078,.36,.38],[-.37,-2.1,.38,.38]])
    P(w,h,soft,x,.009,z,{rx:-pi/2});
  B(.761,.093,.382,black,0,.417,.794);
  B(.764,.01,.388,gold,0,.446,.794);
  B(.78,.075,.401,ink,0,.485,.794);
  for(const x of [-.31,.31])for(const z of [.667,.92])B(.047,.38,.053,black,x,.202,z);
  for(let i=-2;i<=2;i++)for(const s of [-1,1])C(.012,.012,.006,black,i*.128,.523,.794+s*.089,off);
  solid(-.4,.4,.585,1);
  return {keys,logo};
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
  const {TH:T,box:B,cyl:C,panel:P,solid,ink,gold,maple,walnut,milk,felt,lamp,flat,tex}=c;
  B(.85,.112,2.51,maple,3.54,.79,-.32);
  for(const z of [.8,-1.44])B(.76,.74,.081,walnut,3.56,.37,z);
  solid(3.11,4.3,-1.59,.95);
  const paper=score(c);
  for(let i=0;i<4;i++){
    B(.37,.031,.43,i%2?ink:milk,3.47,.863+i*.035,.45,{ry:i*.077});
    P(.313,.421,paper,3.47,.881+i*.035,.45,{rx:-pi/2,rz:-pi/2});
  }
  C(.14,.148,.046,gold,3.55,.87,-1.11);
  C(.021,.021,.53,gold,3.55,1.157,-1.11);
  C(.113,.214,.16,felt,3.55,1.42,-1.11,{seg:28});
  C(.207,.207,.016,lamp,3.55,1.34,-1.11,{seg:28,cast:false});
  C(.069,.21,.45,walnut,3.58,1.071,-.3,{seg:4,ry:pi/4});
  B(.02,.405,.109,ink,3.48,1.085,-.3,{rz:-.22});
  for(let i=0;i<16;i++)B(.012,.003,i%4?.06:.094,gold,3.441+i*.0046,.957+i*.021,-.3,off);
  const arm=c.group(3.411,.949,-.3);
  arm.userData.live=true;
  B(.011,.357,.011,gold,0,.159,0,{to:arm});
  B(.03,.04,.047,gold,0,.194,0,{to:arm});
  B(.039,.107,.34,ink,3.314,.91,-.3);
  const tag=tex(400,104,()=>{});
  P(.316,.082,flat(0xffffff,tag),3.292,.91,-.3,{ry:-pi/2});
  let bpm,phase=0;
  function set(v){
    bpm=v;const g=tag.image.getContext("2d");
    g.fillStyle="#1c2127";g.fillRect(0,0,400,104);g.fillStyle="#ffd798";
    g.textAlign="center";g.font="bold 73px monospace";g.fillText(v+" BPM",200,77);tag.needsUpdate=true;
  }
  set(beatRates[0]);
  c.anim((_,dt)=>{phase+=dt*pi*bpm/60;arm.rotation.x=.55*Math.sin(phase);});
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

function keyboard(c,{keys,logo},phrase,bpm){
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
    logo.visible=true;layer.remove();quiet();
  });
  logo.visible=false; // The overhead close-up crops the maker’s mark on narrow screens.
  document.getElementById("rooms-cv").after(layer);
}
})();
