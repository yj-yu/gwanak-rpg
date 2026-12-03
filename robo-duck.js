/* 로봇 쀽이 뺙이 (robo-duck.js) — window.RoboDuck
   사용자: "자하연 오리, 쀽이 뺙이 추가해줘", "공대에서 로봇 쀽이 뺙이를 만들고 있다 퀘스트로"
   실제 자하연 오리 쀽이(2019년 여름 떠남)와 뺙이(2022년 2월 떠남)는 대학신문 보도 근거(legends/p08 '자하연 오리 연대기').
   여기서는 그 오리들을 기억하는 공대 동아리 '꽥꽥공작소'(지어낸 이름)가 로봇 오리 두 마리를 만든다. 실제 오리를 살아 있는 것처럼 그리지 않는다.
   - 전설 'robo_duck'(legends/p31-robot-ducks.json) 다섯 단계: 302동 포스터 → 자하연 소리 채집 → 자하연식당 이야기(발은 말랑하게) → 302동 몸통 → 자하연 진수식.
   - 진수식 단계(4)부터 자하연에 로봇 오리 둘이 뜬다. 하얀 몸, 주황 부리, 머리 위 깜빡이는 안테나(쀽이 노랑, 뺙이 하늘색), 목에 같은 색 띠.
     물 위에서만 놀고 잉어는 쫓지 않는다. 가까이에서 E로 부르면 내 쪽으로 헤엄쳐 와서 녹음한 소리로 답한다(말풍선).
   - 부르기 보상은 게임 하루 한 번(Balance 'roboduck'). 둘을 한꺼번에 부르면 이스터에그 'rd_duet'.
   - 그리기 호출: 오리 몸 2, 안테나 불 2, 이름표 2(40m 안에서만), 표지판 1. 연못에서 200m 밖이면 모두 숨김. 매 프레임 계산은 오리 두 마리 위치뿐.
   ?roboduck=0 끄기. API: window.RoboDuck = {S, state, call(who), lstep, ducks} */
(function(){
"use strict";
if(window.RoboDuck)return;
const API=window.RoboDuck={state:"off"};
if(typeof document==="undefined"||/[?&]roboduck=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("robo-duck.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;   // 3D 글자에 쓸 때만. 짝은 L(...)로 등록해 둔다
const ST=K.store("roboduck",()=>({v:1,day:-1,calls:0,py:0,bya:0}));
const S=()=>ST.S;API.S=()=>ST.S;
K.cap("roboduck",{label:L("로봇 오리 부르기","Calling the robot ducks"),xp:25,money:0,rep:1,free:1});
const LG=()=>window.Legends;
const LAUNCH=4; // 전설 robo_duck 단계 번호(0 포스터, 1 소리, 2 식당, 3 몸통, 4 진수식)
const lstep=()=>T(()=>{const s=LG().S;if(s.done.robo_duck)return 9;const i=s.step.robo_duck;return i==null?-1:i;},-1);
API.lstep=lstep;

K.ready(G=>{
const TH=window.THREE;
// 자하연 가운데와 오리가 놀 반경(details.js 오리와 같은 방식)
let C=[76,150],R=6;
try{const pts=G.JAHA.p;let sx=0,sz=0;for(const p of pts){sx+=p[0];sz+=p[1];}C=[sx/pts.length,sz/pts.length];let rmin=1e9;for(const p of pts)rmin=Math.min(rmin,Math.hypot(p[0]-C[0],p[1]-C[1]));R=Math.max(2.5,rmin*0.6);}catch(_){}
const WY=(window.Jahayeon?.waterY??T(()=>G.hAt(C[0],C[1])-.03,0))+.09;
const NAMES={py:{ko:L("쀽이","Ppyuki"),say:L("쀽!","Ppyuk!"),led:0xffd23f},bya:{ko:L("뺙이","Byaki"),say:L("뺙!","Byak!"),led:0x5ec8ff}};
const SUB=L("로봇 오리","robot duck");

/* ───────── 오리 모양 (앞이 +x, 한 마리 한 메시) ───────── */
function duckMesh(band){const lib=T(()=>window.ASSETS._lib,null);if(!lib)return null;const {part,merge,box,cyl,ICO,CONE,MAT}=lib;
  const g=merge([part(ICO,"#f7f6f1",0,0.17,0,0,0,0,0.6,0.3,0.36),          // 몸
    part(CONE,"#f7f6f1",-0.34,0.25,0,0,0,Math.PI/2.4,0.16,0.2,0.16),          // 들린 꼬리
    part(ICO,"#f7f6f1",0.26,0.42,0,0,0,0,0.22,0.22,0.2),                      // 머리
    box("#f39c12",0.4,0.4,0,0.13,0.04,0.09),                                  // 부리
    box("#1d1d1d",0.33,0.46,0.085,0.03,0.03,0.02),box("#1d1d1d",0.33,0.46,-0.085,0.03,0.03,0.02), // 눈
    cyl(band,0.2,0.3,0,0.085,0.05),                                           // 목 띠(이름 색)
    box("#c9ccd1",-0.02,0.24,0.18,0.26,0.012,0.01),box("#c9ccd1",-0.02,0.24,-0.18,0.26,0.012,0.01), // 옆 이음새
    cyl("#8a8f96",0.24,0.6,0,0.012,0.18),                                     // 안테나 대
    part(ICO,"#f39c12",0.05,0.03,0.09,0,0,0,0.14,0.03,0.1),part(ICO,"#f39c12",0.05,0.03,-0.09,0,0,0,0.14,0.03,0.1)]); // 말랑 물갈퀴
  const m=new TH.Mesh(g,MAT);m.castShadow=false;m.receiveShadow=false;m.scale.setScalar(1.35);return m;}
const LEDG=new TH.SphereGeometry(0.035,8,6);
const D={};let built=false,sign=null;
function build(){if(built)return true;
  for(const k of ["py","bya"]){const n=NAMES[k];const band=k==="py"?"#ffd23f":"#5ec8ff";const m=duckMesh(band);if(!m)return false;
    const led=new TH.Mesh(LEDG,new TH.MeshBasicMaterial({color:n.led}));led.position.set(0.24,0.7,0);m.add(led);
    G.scene.add(m);
    let lab=null;try{lab=G.makeLabel(tr(n.ko),tr(SUB));lab.scale.multiplyScalar(0.42);G.scene.add(lab);}catch(_){}
    const a=k==="py"?0:Math.PI;
    D[k]={k,m,led,lab,a,w:k==="py"?0.16:0.11,r:R*(k==="py"?0.62:0.45),x:C[0]+Math.cos(a)*R*0.5,z:C[1]+Math.sin(a)*R*0.5,yaw:0,come:0,bub:null,bubT:0,spin:0};}
  built=true;API.ducks=D;return true;}
function placeSign(){if(sign)return;
  // 연못가에서 건물이 없는 자리, 덱 쪽(가운데에서 반경+2.5m)
  let best=null;for(let a=0;a<6.28;a+=0.39){const x=C[0]+Math.cos(a)*(R/0.6+2.5),z=C[1]+Math.sin(a)*(R/0.6+2.5);if(!T(()=>G.buildingAt(x,z,1.2),false)){best=[x,z,a];break;}}
  if(!best)return;try{sign=K.sign(best[0],best[1],[tr(L("로봇 쀽이 뺙이","Robot Ducks")),tr(L("쀽이, 뺙이를 기억하며","Remembering the ducks"))],{bg:"#f3ecd9",fg:"#2b2633",ry:-best[2]+Math.PI/2});}catch(_){}}

/* ───────── 말풍선 ───────── */
function say(d,txt){if(d.bub){G.scene.remove(d.bub);T(()=>{d.bub.material.map.dispose();d.bub.material.dispose();});d.bub=null;}
  const sp=T(()=>G.makeLabel(tr(txt)),null);if(!sp)return;sp.scale.multiplyScalar(0.5);G.scene.add(sp);d.bub=sp;d.bubT=2.6;}

/* ───────── 부르기 ───────── */
function call(who){if(!built||API.state!=="on")return false;const P=G.P;const ks=who==="both"?["py","bya"]:[who];
  // 내 쪽 물가 안쪽(반경 0.85) 자리로
  const dx=P.x-C[0],dz=P.z-C[1],dl=Math.hypot(dx,dz)||1;
  ks.forEach((k,i)=>{const d=D[k];const side=(i-(ks.length-1)/2)*0.9;const tx=C[0]+dx/dl*R*0.85-dz/dl*side,tz=C[1]+dz/dl*R*0.85+dx/dl*side;
    d.tx=tx;d.tz=tz;d.come=7;d.spin=0.8;setTimeout(()=>say(d,NAMES[k].say),250+i*450);S()[k]++;});
  S().calls++;K.snd("coin");
  let bonus="";if(S().day!==K.day()){S().day=K.day();const r=K.grant("roboduck","daily",{xp:25,rep:1,why:L("로봇 쀽이 뺙이와 인사","Said hi to robot Ppyuki and Byaki")});const t=K.gotTxt(r);if(t)bonus=" "+t;}
  ST.save();
  if(who==="both")try{LG().egg("rd_duet");}catch(_){}
  K.toast((who==="both"?L("쀽이와 뺙이가 나란히 헤엄쳐 온다.","Ppyuki and Byaki swim over side by side."):who==="py"?L("쀽이가 안테나를 깜빡이며 헤엄쳐 온다.","Ppyuki swims over, antenna blinking."):L("뺙이가 천천히 방향을 틀어 헤엄쳐 온다.","Byaki slowly turns and swims over."))+bonus);
  return true;}
API.call=call;
function card(){const memo=T(()=>LG().S.memo.robo_duck,"");
  G.cardOpen("🤖 "+L("로봇 쀽이 뺙이","Robot Ppyuki and Byaki"),L("자하연, 꽥꽥공작소","Jahayeon, Quack Quack Workshop"),
    `<p>${E(L("하얀 로봇 오리 두 마리가 물 위를 돈다. 안테나 불이 노랑이면 쀽이, 하늘색이면 뺙이. 물 위에서만 놀고, 잉어는 쫓지 않는다.","Two white robot ducks circle on the water. A yellow antenna light is Ppyuki, sky blue is Byaki. They only play on the water and never chase the carp."))}</p>`+
    `<p class="note">${E(L("원조 쀽이와 뺙이는 2018년부터 자하연에 살았던 집오리다. 이름은 울음소리에서 왔다.","The original Ppyuki and Byaki were farm ducks that lived on Jahayeon from 2018. Their names came from their quacks."))}</p>`+
    `<p class="note">${E(L("부른 횟수 {#}번 (쀽이 {#}, 뺙이 {#})","Calls: {#} (Ppyuki {#}, Byaki {#})",S().calls,S().py,S().bya))}</p>`);
  G.act(L("'쀽!' 하고 부르기","Call 'Ppyuk!'"),()=>{G.closeCard();call("py");},true);
  G.act(L("'뺙!' 하고 부르기","Call 'Byak!'"),()=>{G.closeCard();call("bya");});
  G.act(L("둘 다 부르기","Call both"),()=>{G.closeCard();call("both");});
  G.act(L("닫기","Close"),G.closeCard);K.snd("rumor");}
const near=()=>{const P=G.P;return !P.inside&&!P.riding&&Math.hypot(P.x-C[0],P.z-C[1])<R/0.6+10;};
K.spot(()=>API.state==="on"&&near(),card,()=>L("🤖 로봇 쀽이 뺙이 부르기","🤖 Call robot Ppyuki and Byaki"));

/* ───────── 매 프레임 ───────── */
const Y=new TH.Vector3(0,1,0);
let last=performance.now(),slow=9,show=false;
function frame(now){const dt=Math.min(0.1,(now-last)/1000);last=now;
  if(document.hidden){requestAnimationFrame(frame);return;}
  try{const P=G.P;
    if((slow+=dt)>0.5){slow=0;const on=lstep()>=LAUNCH;const dc=Math.hypot(P.x-C[0],P.z-C[1]);
      if(on&&dc<200){if(build()){API.state="on";placeSign();}}else if(!on)API.state="off";
      show=API.state==="on"&&dc<200&&!P.inside;
      for(const k in D){const d=D[k];d.m.visible=show;if(d.lab)d.lab.visible=show&&dc<40;if(d.bub)d.bub.visible=show;}}
    if(show){for(const k in D){const d=D[k];
      let tx,tz,sp;
      if(d.come>0){d.come-=dt;tx=d.tx;tz=d.tz;sp=1.1;}
      else{d.a+=d.w*dt;const r=d.r*(1+0.12*Math.sin(now/4100+(k==="py"?0:2)));tx=C[0]+Math.cos(d.a)*r;tz=C[1]+Math.sin(d.a)*r;sp=0.55;}
      const ex=tx-d.x,ez=tz-d.z,el=Math.hypot(ex,ez);
      if(el>0.05){const st=Math.min(el,sp*dt);d.x+=ex/el*st;d.z+=ez/el*st;const want=Math.atan2(ez,ex);let df=want-d.yaw;df=Math.atan2(Math.sin(df),Math.cos(df));d.yaw+=df*Math.min(1,dt*3);}
      else if(d.come>0){const want=Math.atan2(P.z-d.z,P.x-d.x);let df=want-d.yaw;df=Math.atan2(Math.sin(df),Math.cos(df));d.yaw+=df*Math.min(1,dt*3);}
      // 물 밖으로 나가지 않게
      const ox=d.x-C[0],oz=d.z-C[1],ol=Math.hypot(ox,oz);if(ol>R){d.x=C[0]+ox/ol*R;d.z=C[1]+oz/ol*R;}
      let yaw=d.yaw;if(d.spin>0){d.spin-=dt;yaw+=(0.8-d.spin)*Math.PI*2.5;}
      const bob=Math.sin(now/650+(k==="py"?0:1.7))*0.025;
      d.m.position.set(d.x,WY+bob,d.z);d.m.quaternion.setFromAxisAngle(Y,-yaw);
      d.led.material.color.setHex(Math.floor(now/(k==="py"?700:950))%2?NAMES[k].led:0x333333);
      if(d.lab)d.lab.position.set(d.x,WY+1.45,d.z);
      if(d.bub){d.bubT-=dt;if(d.bubT<=0){G.scene.remove(d.bub);T(()=>{d.bub.material.map.dispose();d.bub.material.dispose();});d.bub=null;}else d.bub.position.set(d.x,WY+1.9,d.z);}}}
  }catch(e){if(!API._err){API._err=1;console.warn("[robo-duck]",e);}}
  requestAnimationFrame(frame);}
requestAnimationFrame(frame);
Object.assign(API,{C,R,build,card,ready:true});
console.log("[ROBODUCK] ready");
});
})();
