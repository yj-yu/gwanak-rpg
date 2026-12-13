/* 관악산 노루 점핑 (roe-jump.js) — window.RoeJump
   사용자: "노루도 추가해. 관악 마운틴 노루 점핑 관련 퀘스트도 넣고."
   그 시절 면접에서 전해지는 이야기(서울신문 2019년 5월 20일 칼럼, 경향신문 1981년 1월 29일자 인용): 한국어 문장을 영어로 말해 보라는 질문에
   'Kwanak mountain 노루 jumping', 'teacher of 법대', 'you need no energy' 같은 답이 나왔다고 전해진다. 면접으로 떨어진 사람은 없었다.
   사용자 결정: 특정 인물을 그리지 않고, 세 표현은 면접 재현 단계에서 플레이어가 고르는 선택지로만 쓴다. 면접관은 지어낸 인물.
   - 전설 'roe_jump'(legends/p30-roe-jumping.json) 일곱 단계: 법대 앞 면접 재현 포스터 → 15동 면접 질문 셋(정답, 웃긴 직역 답, 엉뚱한 답) → 계곡길 입구 직역 시인과 시 첫 줄
     → 숲 가장자리에서 노루의 마음 얻기(이 파일: 뛰지 말고 다가가 가만히 6초, 깃발 roe_trust) → 노루를 따라 점프 코스 완주(깃발 roe_course) → 전망 바위.
   - 점프 코스: 공대 계곡길 숲길 약 160m(오르막). 빛나는 발자국을 따라 통나무 7개를 뛰어넘고, 개울 세 곳은 징검돌 사이를 뛰어 건넌다. 체크포인트 둘.
     점프는 Space 또는 J, 휴대폰은 오른쪽 아래 🦌 버튼. 한 번에 체력 2(모자라면 낮고 짧은 점프). 통나무에 걸리면 뒤로 밀리고, 물에 빠지거나 등산로를
     7m 넘게 벗어나면 마지막 체크포인트로. 기록과 점프는 실제 경과 시간(정지 시간 제외)을 쓴다.
   - 다 푼 뒤에는 '노루 점핑 타임 어택'(Scores 'deer_jump', 낮을수록 좋음). 게임 하루 한 번 완주 보너스(Balance 'roejump').
   - 노루를 처음 가까이서 보면 전설 도감 이스터에그 '관악산 노루를 만났다', 흰 노루는 '흰 노루'.
   - 'you need no energy!': 노루와 친해졌을 때, 코스 체크포인트에서 체력이 60 아래면 노루가 껑충 뛰며 머리 위에 말풍선을 띄우고 체력 +12(게임 하루 5번).
   - 직역 시인(지어낸 떠돌이 시인, 일화와 무관): 계곡길 입구에서 첫 줄, 노루와 눈 맞출 때 둘째 줄, 코스 체크포인트 두 곳에서 장면 시구(개울에 안 빠졌는지,
     통나무에 안 걸렸는지에 따라), 전망 바위에서 마지막 줄을 골라 영한 섞인 시 한 편이 된다. 다 풀면 낭독 카드, 시첩(BenchPoem)과 회상 카드에 저장.
   - 'teacher of 법대': 법대 앞 게시판의 영어 공부 쪽지(이스터에그 roe_lawnote). 어떤 인물도 그 답을 한 당사자나 아는 사람으로 그리지 않는다.
   - 점프 높이는 scene.onBeforeRender에서 내 아바타 높이에만 더한다(본체 수정 없음). 코스 소품은 그리기 호출 3개(소품, 물, 발자국), 450m 밖 숨김.
   ?roejump=0 끄기. API: window.RoeJump = {PTS, MEET, START, FINISH, LOGS, STREAMS, CPS, LEN, at, proj, water, jumpH, sim, S, start, stop, state} */
(function(){
"use strict";
if(window.RoeJump)return;
/* ───────── 코스 (순수 데이터, Node 테스트가 읽는다) ───────── */
const PTS=[[114,1557],[130,1583],[141,1615],[167,1670],[178,1704]]; // campus.json '서울대공대계곡길'(찻길에서 20m 넘게 떨어진 숲길 부분), 끝은 언덕 꼭대기 전망 바위
const MEET=[127,1558],START=PTS[0],FINISH=PTS[PTS.length-1],TRAILHEAD=[96,1300];
const CUM=[0];for(let i=1;i<PTS.length;i++)CUM.push(CUM[i-1]+Math.hypot(PTS[i][0]-PTS[i-1][0],PTS[i][1]-PTS[i-1][1]));
const LEN=CUM[CUM.length-1];
const LOGS=[16,30,58,70,82,118,138];
const STREAMS=[{a:40,b:49,stones:[41.5,44.5,47.5]},{a:96,b:108,stones:[97.5,100.5,103.5,106.5]},{a:146,b:152,stones:[147.5,150.5]}]; // 징검돌 지름 1.8m, 물 틈 1.2m
const CPS=[0,54,112];
const STONE_R=0.9,HALF=4,OFF=7,LOG_H=0.32,JT=0.62,JH=1.0,JT_W=0.42,JH_W=0.5,COST=2;
function at(s){s=Math.max(0,Math.min(LEN,s));let i=1;while(i<CUM.length-1&&CUM[i]<s)i++;const a=PTS[i-1],b=PTS[i],L=CUM[i]-CUM[i-1]||1,k=(s-CUM[i-1])/L;
  return {x:a[0]+(b[0]-a[0])*k,z:a[1]+(b[1]-a[1])*k,dx:(b[0]-a[0])/L,dz:(b[1]-a[1])/L};}
function proj(x,z){let best=null;for(let i=1;i<PTS.length;i++){const a=PTS[i-1],b=PTS[i],L=CUM[i]-CUM[i-1]||1,ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
  let t=(x-a[0])*ux+(z-a[1])*uz;t=Math.max(0,Math.min(L,t));const px=a[0]+ux*t,pz=a[1]+uz*t,d=Math.hypot(x-px,z-pz);
  if(!best||d<best.d){const side=Math.sign(ux*(z-a[1])-uz*(x-a[0]))||1;best={s:CUM[i-1]+t,d,side};}}return best;}
const water=s=>{for(const w of STREAMS)if(s>w.a&&s<w.b&&!w.stones.some(q=>Math.abs(s-q)<STONE_R))return w;return null;};
const jumpH=(t,weak)=>{const T=weak?JT_W:JT,H=weak?JH_W:JH;if(t<0||t>T)return 0;const k=t/T;return 4*H*k*(1-k);};
const cpBefore=s=>{let c=0;for(const q of CPS)if(q<=s+0.01)c=q;return c;};
/* 한 판 흉내(Node 테스트용): bot(s,h,air)가 참이면 그 자리에서 점프. 속도 v(m/s), dt 간격. 돌려주기 {done,time,fails} */
function sim(bot,o){o=o||{};const v=o.v||7,dt=o.dt||0.02;let s=0,t=0,jt=-1,weak=false,fails=0,st=o.st==null?100:o.st,prev=0;
  for(let n=0;n<200000&&s<LEN-2;n++){t+=dt;if(jt>=0){jt+=dt;if(jt>(weak?JT_W:JT))jt=-1;}const h=jt>=0?jumpH(jt,weak):0;
    if(jt<0&&bot(s,h)){weak=st<COST;if(!weak)st-=COST;jt=0;}
    prev=s;s+=v*dt;const H=jt>=0?jumpH(jt,weak):0;
    let fail=null;for(const g of LOGS)if(prev<g&&s>=g&&H<LOG_H){fail="log";s=g-2.5;break;}
    if(!fail&&H<0.05&&water(s))fail="water";
    if(fail){fails++;if(fail==="water"){s=cpBefore(s);jt=-1;}if(fails>400||t>3600)return {done:false,time:t,fails};}
    st=Math.min(100,st+dt*0.4);}
  return {done:s>=LEN-2,time:t,fails};}
const API=window.RoeJump={PTS,MEET,START,FINISH,TRAILHEAD,CUM,LEN,LOGS,STREAMS,CPS,STONE_R,HALF,OFF,LOG_H,JT,JH,at,proj,water,jumpH,sim,cpBefore,state:"idle"};
if(typeof document==="undefined"||/[?&]roejump=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("roe-jump.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;   // 3D 글자(말풍선, 표지판)에 쓸 때만. 짝은 L(...)로 등록해 둔다
const $=id=>document.getElementById(id);
const ST=K.store("roejump",()=>({v:1,best:0,runs:0,day:-1,seen:0,white:0,trust:false,course:false,buff:-1,buffN:0,mid:[0,0],poem:null,poemShown:false}));
const S=()=>ST.S;API.S=()=>ST.S;
K.cap("roejump",{label:L("노루 점핑","Roe deer jumping"),xp:120,money:6000,rep:3,free:2});
const LG=()=>window.Legends;
const ST_TRUST=5,ST_COURSE=6; // 전설 roe_jump 단계 번호(0 소개, 1~3 면접 질문 셋, 4 계곡길 입구)
const lstep=()=>T(()=>{const s=LG().S;if(s.done.roe_jump)return 9;const i=s.step.roe_jump;return i==null?-1:i;},-1);
const setFlag=f=>{try{LG().S.flags[f]=true;}catch(_){}};
const yAt=(G,x,z)=>T(()=>G.hAt(x,z)+(window.Roads&&Roads.lift?Roads.lift(x,z):0),0);

K.ready(G=>{
const TH=window.THREE;
// 저장된 깃발 되살리기(전설 저장과 따로 남겨 둔다)
setTimeout(()=>{if(S().trust)setFlag("roe_trust");if(S().course)setFlag("roe_course");},3000);
const CR=()=>T(()=>window.Critters.roe,null);

/* ───────── 화면: 진행 줄, 점프 버튼 ───────── */
const css=document.createElement("style");css.textContent=`#roe-hud{position:fixed;left:50%;transform:translateX(-50%);top:calc(58px + env(safe-area-inset-top,0px));z-index:5;padding:6px 14px;border-radius:12px;background:#1b2733e6;color:#f3ecd9;border:1px solid #f2c46b;font:600 15px 'IBM Plex Sans KR',sans-serif;font-variant-numeric:tabular-nums;pointer-events:none;text-align:center}
#roe-hud small{display:block;font-weight:400;opacity:.8;font-size:12px}
#roe-jbtn{position:fixed;right:calc(92px + env(safe-area-inset-right,0px));bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:6;width:84px;height:84px;border-radius:50%;border:3px solid #f2c46b;background:#3a2a1ee6;color:#fff3d6;font:700 15px 'IBM Plex Sans KR',sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none}
#roe-jbtn:active{transform:scale(.94);background:#5a3e26}`;document.head.appendChild(css);
const hud=document.createElement("div");hud.id="roe-hud";hud.hidden=true;document.body.appendChild(hud);
const jb=document.createElement("button");jb.type="button";jb.id="roe-jbtn";jb.hidden=true;jb.innerHTML="🦌<br>"+E(L("점프","Jump"));document.body.appendChild(jb);
jb.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();jump();});
function setHud(main,sub){if(main==null){hud.hidden=true;return;}hud.hidden=false;hud.innerHTML=E(main)+(sub?`<small>${E(sub)}</small>`:"");}

/* ───────── 점프 ───────── */
const J={t:-1,weak:false,h:0,lastY:NaN};
// Read-only visual motion state. The course keeps its existing height and obstacle physics.
API.motionState=()=>{const duration=J.weak?JT_W:JT,height=J.weak?JH_W:JH;
 return J.t>=0&&J.t<duration?{onGround:false,vy:4*height/duration*(1-2*J.t/duration)}:{onGround:true,vy:0};
};
function jump(){if(!(R.state==="run"||R.state==="count"))return false;if(J.t>=0)return false;const P=G.P;J.weak=(P.st||0)<COST;if(!J.weak)P.st=Math.max(0,P.st-COST);J.t=0;K.snd("tap");return true;}
addEventListener("keydown",e=>{if(!(R.state==="run"||R.state==="count"))return;const k=(e.key||"").toLowerCase();if(/^(INPUT|TEXTAREA)$/.test(T(()=>document.activeElement.tagName,"")))return;
  if(k===" "||k==="j"){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)jump();}
  else if(k==="escape"){e.preventDefault();e.stopImmediatePropagation();stop(L("노루 점핑을 그만뒀어요","You stopped the roe deer jumping"));}},true);
{const sc=G.scene,ob=sc.onBeforeRender;sc.onBeforeRender=function(){if(ob)try{ob.apply(this,arguments);}catch(_){}
  try{const o=G.P.obj;if(!o)return;if(J.h>0.001){if(Math.abs(o.position.y-J.lastY)>1e-6){o.position.y+=J.h;J.lastY=o.position.y;}}else J.lastY=NaN;}catch(_){}};}

/* ───────── 코스 소품 (가까이 갈 때 한 번 만든다) ───────── */
let props=null;
function build(){if(props)return props;const A=window.ASSETS;const lib=A&&A._lib;if(!lib)return null;const {part,merge,box,cyl,ICO,CYL,MAT}=lib;const parts=[];
  for(const s of LOGS){const p=at(s),nx=-p.dz,nz=p.dx,y=yAt(G,p.x,p.z),ry=Math.atan2(-nz,nx);
    parts.push(part(CYL,"#6b4a2e",p.x,y+0.22,p.z,0,ry,Math.PI/2,0.44,4.6,0.44));
    for(const e of [-1,1])parts.push(part(CYL,"#c9a777",p.x+nx*2.31*e,y+0.22,p.z+nz*2.31*e,0,ry,Math.PI/2,0.4,0.03,0.4));
    parts.push(box("#4f6b32",p.x+nx*0.8,y+0.46,p.z+nz*0.8,0.3,0.06,0.2,0,ry,0),box("#3e3022",p.x-nx*1.2,y+0.42,p.z-nz*1.2,0.1,0.12,0.1));}
  const wpos=[];
  for(const w of STREAMS){for(const q of w.stones){const p=at(q),y=yAt(G,p.x,p.z);parts.push(part(ICO,"#9aa0a3",p.x,y+0.08,p.z,0,q,0,1.8,0.34,1.7),part(ICO,"#b7bcbe",p.x+0.1,y+0.17,p.z,0,q,0,1.2,0.18,1.1));}
    for(const e of [-1,1])for(let s=w.a;s<w.b;s+=1.6){const p=at(s);const nx=-p.dz,nz=p.dx;parts.push(part(ICO,"#7d8487",p.x+nx*(HALF+0.4)*e,yAt(G,p.x,p.z)+0.1,p.z+nz*(HALF+0.4)*e,0,s,0,0.6,0.35,0.55));}
    const steps=Math.ceil((w.b-w.a)/0.8);for(let i=0;i<steps;i++){const s0=w.a+i*(w.b-w.a)/steps,s1=w.a+(i+1)*(w.b-w.a)/steps,p0=at(s0),p1=at(s1);
      const q=(p,e)=>[p.x-p.dz*HALF*e,yAt(G,p.x-p.dz*HALF*e,p.z+p.dx*HALF*e)+0.05,p.z+p.dx*HALF*e];
      const a=q(p0,-1),b=q(p0,1),c=q(p1,1),d=q(p1,-1);wpos.push(...a,...c,...b,...a,...d,...c);}}
  for(const s of CPS.slice(1)){const p=at(s);for(const e of [-1,1]){const x=p.x-p.dz*(HALF+0.6)*e,z=p.z+p.dx*(HALF+0.6)*e,y=yAt(G,x,z);
    parts.push(cyl("#7a5a3c",x,y+0.7,z,0.05,1.4),box("#e9776b",x+p.dx*0.22,y+1.25,z+p.dz*0.22,0.4,0.22,0.02,0,Math.atan2(p.dx,p.dz)+Math.PI/2,0),box("#f6f1e4",x+p.dx*0.22,y+1.25,z+p.dz*0.22,0.13,0.22,0.025,0,Math.atan2(p.dx,p.dz)+Math.PI/2,0));}}
  {const y=yAt(G,FINISH[0],FINISH[1]);parts.push(part(ICO,"#8d9396",FINISH[0]+2.5,y+0.4,FINISH[1]+1.5,0,0.4,0,3.2,1.1,2.4),part(ICO,"#a3a9ac",FINISH[0]+2.3,y+0.9,FINISH[1]+1.3,0,1,0,2.0,0.5,1.5));}
  const g=merge(parts);const m=new TH.Mesh(g,MAT);m.castShadow=false;m.receiveShadow=true;G.scene.add(m);
  const wg=new TH.BufferGeometry();wg.setAttribute("position",new TH.BufferAttribute(new Float32Array(wpos),3));wg.computeVertexNormals();
  const wm=new TH.Mesh(wg,new TH.MeshLambertMaterial({color:0x6fa9c9,transparent:true,opacity:0.72,depthWrite:false,emissive:0x0d2433}));wm.renderOrder=2;G.scene.add(wm);
  // 빛나는 발자국: 1.6m마다 좌우 번갈아
  const hg=(()=>{const sh=pts=>{const s=new TH.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));return new TH.ShapeGeometry(s);};
    const a=sh([[-0.015,-0.1],[-0.075,-0.075],[-0.09,0.03],[-0.055,0.11],[-0.015,0.09]]),b=sh([[0.015,-0.1],[0.015,0.09],[0.055,0.11],[0.09,0.03],[0.075,-0.075]]);
    const pos=[...a.toNonIndexed().attributes.position.array,...b.toNonIndexed().attributes.position.array];const r=new TH.BufferGeometry();r.setAttribute("position",new TH.BufferAttribute(new Float32Array(pos),3));r.rotateX(-Math.PI/2);r.scale(1.6,1,1.6);return r;})();
  const nH=Math.floor(LEN/1.6);const hm=new TH.InstancedMesh(hg,new TH.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0.8,depthWrite:false,blending:TH.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2}),nH);
  const M=new TH.Matrix4(),Q=new TH.Quaternion(),V=new TH.Vector3(),SC=new TH.Vector3(1,1,1),Y=new TH.Vector3(0,1,0);
  for(let i=0;i<nH;i++){const s=i*1.6+0.8,p=at(s),e=i%2?1:-1,x=p.x-p.dz*0.25*e,z=p.z+p.dx*0.25*e;Q.setFromAxisAngle(Y,Math.atan2(p.dx,p.dz));M.compose(V.set(x,yAt(G,x,z)+0.05,z),Q,SC);hm.setMatrixAt(i,M);}
  hm.frustumCulled=false;hm.renderOrder=3;G.scene.add(hm);
  props={m,wm,hm};return props;}
const signs=[];
function showProps(on,prints){if(on&&!props)build();if(!props)return;props.m.visible=props.wm.visible=on;props.hm.visible=on&&prints;
  if(on&&!signs.length){try{signs.push(K.sign(START[0]+3,START[1]-3,[tr(L("노루 점핑","Roe deer jumping")),tr(L("발자국을 따라 뛰어 보자","Follow the hoofprints"))],{bg:"#5a3e26"}));
    signs.push(K.sign(FINISH[0]-2.5,FINISH[1]-2,[tr(L("계곡 전망 바위","Valley overlook rock")),tr(L("관악산에 노루가 뛰논다","Roe deer frolic on Gwanaksan"))],{bg:"#2f5d2a"}));}catch(_){}}}

/* ───────── 노루와 친해지기 (전설 4단계) ───────── */
const TR={t:0,scared:0,toast:0};
function trustTick(rdt,pv){const C=CR();if(!C)return;const P=G.P;const d=Math.hypot(P.x-MEET[0],P.z-MEET[1]);
  if(d>140){if(TR.on){C.guideOff();TR.on=false;}setHud(null);return;}
  if(!TR.on){C.guideOn(MEET[0],MEET[1],0);TR.on=true;TR.t=0;}
  if(S().trust){setFlag("roe_trust");setHud(null);return;}
  const g=C.guide,dg=Math.hypot(P.x-g.x,P.z-g.z);
  if(TR.scared>0){TR.scared-=rdt;if(TR.scared<=0)C.goTo(MEET[0],MEET[1],3);setHud(L("🦌 노루가 놀랐어요","🦌 The deer got startled"),L("뛰지 말고 천천히 다가가 보자","Don't run, approach slowly"));return;}
  if(pv>9.5&&dg<30){TR.t=0;TR.scared=8;const p=at(42);C.goTo(p.x,p.z,9);if(performance.now()-TR.toast>15000){TR.toast=performance.now();K.toast(L("노루가 놀라 껑충 달아났다. 뛰지 말고 천천히!","The deer bounded away in fright. Don't run, go slowly!"));}return;}
  if(dg<9&&pv<1){TR.t+=rdt;}else if(dg>=9)TR.t=Math.max(0,TR.t-rdt*0.5);
  if(dg<26)setHud(dg<9?L("🦌 가만히... {#}/6초","🦌 Stay still... {#}/6 s",Math.min(6,Math.floor(TR.t))):L("🦌 천천히 다가가 9m 안에서 가만히 있기","🦌 Walk up slowly and stand still within 9 m"),L("숨을 고르고 노루와 눈을 맞춰 보자","Catch your breath and meet the deer's eyes"));else setHud(null);
  if(TR.t>=6){S().trust=true;ST.save();setFlag("roe_trust");setHud(null);const p=at(4);C.goTo(p.x,p.z,3);K.snd("good");cheer();}}

/* ───────── 점프 코스 경주 ───────── */
const R=API.R={state:"idle",t:0,s:0,cp:0,fails:0,count:0,mode:"quest",prevS:0,msg:0};
Object.defineProperty(API,"state",{get:()=>R.state});
const unlocked=()=>lstep()>=ST_COURSE;
function start(){const P=G.P;if(R.state!=="idle"||P.inside||P.riding)return false;if(!unlocked())return false;
  R.mode=lstep()===ST_COURSE?"quest":"attack";const p=at(0.5);P.x=p.x;P.z=p.z;P.yaw=Math.atan2(p.dx,p.dz);P.mt=null;P.route=[];
  R.state="count";R.count=3;R.t=0;R.s=0;R.cp=0;R.fails=0;R.prevS=0;R.wet=0;R.logF=0;J.t=-1;J.h=0;jb.hidden=false;showProps(true,true);
  const C=CR();if(C){const q=at(7);C.guideOn(q.x,q.z,-Math.atan2(q.dz,q.dx));}
  try{T(()=>Move.autorun(false,true));}catch(_){}
  K.toast(L("노루가 뒤를 돌아본다. 준비!","The deer looks back. Ready!"));K.snd("rumor");return true;}
function stop(msg){if(R.state==="idle")return;R.state="idle";J.t=-1;J.h=0;jb.hidden=true;setHud(null);if(msg)K.toast(msg);}
function back(to,msg,kind){if(kind)R[kind]=(R[kind]||0)+1;const P=G.P,p=at(to+0.5);P.x=p.x;P.z=p.z;P.yaw=Math.atan2(p.dx,p.dz);P.mt=null;R.prevS=to+0.5;J.t=-1;J.h=0;R.fails++;K.snd("bad");
  if(performance.now()-R.msg>900){R.msg=performance.now();K.toast(msg);}}
function finish(){const secs=Math.round(R.t*10)/10;R.state="idle";jb.hidden=true;J.h=0;J.t=-1;S().runs++;
  const first=!S().best||secs<S().best;if(first)S().best=secs;ST.save();
  const C=CR();if(C){C.goTo(FINISH[0]+3,FINISH[1]+4,6);}
  setHud(L("🦌 완주! {s}초","🦌 Finished! {s} s",secs.toFixed(1)),R.fails?L("넘어진 횟수 {#}","Stumbles: {#}",R.fails):L("한 번도 안 넘어졌다!","Not a single stumble!"));setTimeout(()=>{if(R.state==="idle")setHud(null);},6000);
  K.score("deer_jump",secs,{better:"low",unit:"s",name:L("노루 점핑 타임 어택","Roe deer jumping time attack")});
  let bonus="";if(S().day!==K.day()){S().day=K.day();ST.save();const r=K.grant("roejump","daily",{xp:60,money:3000,why:L("노루 점핑 완주","Roe deer jumping finish")});const t=K.gotTxt(r);if(t)bonus=" "+L("오늘의 완주 보너스 {s}","Today's finish bonus {s}",t);}
  if(R.mode==="quest"){S().course=true;ST.save();setFlag("roe_course");K.toast(L("노루를 따라 전망 바위까지 왔다! 기록 {s}초.","You followed the deer all the way to the overlook rock! Time {s} s.",secs.toFixed(1))+bonus);}
  else K.toast(L("노루 점핑 {s}초{s}","Roe deer jumping {s} s{s}",secs.toFixed(1),first?L(", 내 최고 기록!",", personal best!"):"")+bonus);
  K.snd("levelup");}
function raceTick(rdt){const P=G.P;
  if(R.state==="count"){R.count-=rdt;setHud(R.count>0?L("🦌 {#}","🦌 {#}",Math.ceil(R.count)):L("🦌 출발!","🦌 Go!"),L("Space 또는 J, 휴대폰은 🦌 버튼으로 점프","Jump with Space or J, or the 🦌 button on phones"));
    const p=at(0.5);P.x=p.x;P.z=p.z;if(R.count<=0){R.state="run";K.snd("good");}return;}
  if(R.state!=="run")return;if(P.inside||P.riding){stop(L("노루 점핑이 끝났어요","The roe deer jumping ended"));return;}
  R.t+=rdt;
  if(J.t>=0){J.t+=rdt;if(J.t>(J.weak?JT_W:JT))J.t=-1;}J.h=J.t>=0?jumpH(J.t,J.weak):0;
  const pr=proj(P.x,P.z);const s=pr.s;
  if(pr.d>OFF){back(cpBefore(R.prevS),L("등산로 밖은 식생 보호 구역이에요. 체크포인트로!","Off the trail is a plant protection zone. Back to the checkpoint!"));return;}
  if(pr.d<HALF+0.5){for(const g of LOGS)if(R.prevS<g&&s>=g&&J.h<LOG_H){back(g-2.5,L("통나무에 걸려 휘청! 뛰어넘자.","Tripped on a log! Jump over it."),"logF");return;}
    if(J.h<0.05&&water(s)){back(cpBefore(s),L("첨벙! 징검돌 사이는 뛰어 건너요.","Splash! Jump between the stepping stones."),"wet");return;}}
  R.prevS=s;const cp=cpBefore(s);if(cp>R.cp){R.cp=cp;K.snd("coin");pickMid(CPS.indexOf(cp));if((G.P.st||0)<60)cheer();else deerSay(L("jumping!","jumping!"));}
  // 안내 노루: 내 앞 9~13m를 껑충껑충
  const C=CR();if(C){const ahead=Math.min(LEN,s+11),q=at(ahead);C.goTo(q.x,q.z,Math.max(5,Math.min(12,(ahead-proj(C.guide.x,C.guide.z).s)*1.2)));}
  const ci=CPS.indexOf(R.cp);setHud(L("🦌 노루 점핑 {s}초","🦌 Roe deer jumping {s} s",R.t.toFixed(1)),L("체크포인트 {#}/{#}, 남은 거리 {#}m","Checkpoint {#}/{#}, {#} m to go",ci,CPS.length-1,Math.max(0,Math.round(LEN-s))));
  if(s>=LEN-2)finish();}

/* ───────── 직역 시인과 시 (각색: 떠돌이 '직역 시인'은 지어낸 인물, 1981년 일화와 무관) ─────────
   줄: 첫 줄(계곡길 입구 선택 rp1*), 둘째 줄(노루와 눈 맞추기 선택 rp2*), 코스 장면 두 줄(개울: 안 빠졌는지, 통나무: 안 걸렸는지), 마지막 줄(전망 바위 선택 rp3*).
   다 풀면 시를 읽어 주는 카드, 내 시첩(BenchPoem)과 회상 카드 끝에 남긴다. */
const PL={rp1a:L("Roe deer leap upon Mount Gwanak,","Roe deer leap upon Mount Gwanak,"),rp1b:L("On Gwanak's slope the roe deer spring,","On Gwanak's slope the roe deer spring,"),rp1c:L("Kwanak mountain 노루 jumping,","Kwanak mountain 노루 jumping,"),
  rp2a:L("두 귀가 쫑긋, 나도 숨을 멈춘다","two ears up, and I hold my breath"),rp2b:L("you need no energy, 가만히 있으면 된다","you need no energy, just stand still"),rp2c:L("풀 씹는 소리가 강의보다 또렷하다","its chewing is clearer than any lecture"),
  rp3a:L("관악산에서, 노루가, 뛰었다.","On Gwanaksan, a deer, jumped."),rp3b:L("teacher of 법대도 이 줄은 채점 못 하리","even the teacher of 법대 couldn't grade this line"),rp3c:L("jumping, jumping, 그리고 숨이 차다","jumping, jumping, and out of breath")};
const MID=[[L("징검돌 셋, 발자국 셋, 물소리 하나","three stepping stones, three hoofprints, one sound of water"),L("운동화가 먼저 개울을 건넜다, 나는 그다음에","my sneakers crossed the stream first, and I came after")],
  [L("통나무를 넘을 때마다 하늘이 한 뼘씩 가까워진다","with every log I clear, the sky comes a hand closer"),L("통나무에게 인사를 너무 깊게 했다","I bowed a little too deeply to a log")]];
function pickMid(i){if(R.mode!=="quest"||i<1||i>2)return;const k=i===1?(R.wet?1:0):(R.logF?1:0);const m=S().mid||(S().mid=[0,0]);m[i-1]=k;ST.save();
  K.toast(L("✒️ 시구를 주웠다: {s}","✒️ You picked up a line: {s}",tr(MID[i-1][k])));}
const pick=(pre,d)=>{const f=T(()=>LG().S.flags,{})||{};for(const c of ["a","b","c"])if(f[pre+c])return PL[pre+c];return PL[pre+d];};
function poem(){const m=S().mid||[0,0],l1=pick("rp1","a");const title=l1===PL.rp1c?L("〈노루 jumping〉","〈노루 jumping〉"):L("〈관악산 노루〉","〈Gwanaksan Roe Deer〉");
  return {title,lines:[l1,pick("rp2","a"),MID[0][m[0]||0],MID[1][m[1]||0],pick("rp3","a")]};}
API.poem=poem;
function poemCard(){const p=poem();const lines=p.lines.map(tr);
  G.cardOpen("✒️ "+tr(p.title),L("직역 시인과 함께 지은 시","A poem written with the Literal Poet"),`<div style="font-size:1.08em;line-height:1.7;margin:6px 0 10px">${lines.map(E).join("<br>")}</div><p>${E(L("시인이 낭독을 마치고 공책 한 장을 찢어 건넨다. \"영어 반, 한국어 반, 노루 하나. 완벽해. 틀린 번역 같은 건 없어. 마음이 건너가면 그게 번역이야.\"","The poet finishes reading, tears out a page, and hands it to you. \"Half English, half Korean, one deer. Perfect. There's no such thing as a wrong translation. If the heart gets across, that's translation.\""))}</p><p class="note">${E(L("시첩(✒️)과 회상 카드에 남았다.","Saved to your poem book (✒️) and memory card."))}</p>`);
  G.act(L("고마워요","Thanks"),G.closeCard,true);K.snd("badge");}
function savePoem(){const p=poem();S().poem=p;ST.save();
  try{const B=window.BenchPoem;if(B&&B.S&&Array.isArray(B.S.poems)&&!B.S.poems.some(q=>q.id===L("관악산 전망 바위","Gwanaksan overlook rock")&&q.roe)){B.S.poems.unshift({id:L("관악산 전망 바위","Gwanaksan overlook rock"),d:T(()=>G.dateOf(G.dayIdx()),""),l:[p.title].concat(p.lines),roe:1});localStorage.setItem("gwanak-poem-v1",JSON.stringify(B.S));}}catch(_){}
  try{const M=LG().S.mem&&LG().S.mem.roe_jump;if(M){M.end=p.title+" "+p.lines.join(" / ");localStorage.setItem("gwanak-legends-v1",JSON.stringify(LG().S));}}catch(_){}}
function poemWatch(){if(S().poemShown)return;if(!T(()=>LG().S.done.roe_jump,false))return;const c=$("card");if(c&&!c.hidden)return;S().poemShown=true;savePoem();poemCard();}

/* ───────── 직역 시인(지어낸 떠돌이 시인): 계곡길 입구, 산을 오르는 단계에선 전망 바위 ───────── */
const POET={obj:null,x:0,z:0};
const PSP={};function poetSpot(){const k=lstep();const top=k>=ST_COURSE&&k<9;const key=top?"t":"h";return PSP[key]||(PSP[key]=freeNear(top?[FINISH[0]+3,FINISH[1]-2]:[TRAILHEAD[0]+4,TRAILHEAD[1]+3]));}
function poetTick(){const P=G.P,sp=poetSpot();if(Math.hypot(P.x-sp[0],P.z-sp[1])>300){if(POET.obj)POET.obj.visible=false;return;}
  if(!POET.obj){let o=null;try{o=ASSETS.makePerson("club",{top:"#5b4a7a",bot:"#2f3340",extra:["bag"]});}catch(_){}if(!o)o=G.person("#5b4a7a");
    const lab=T(()=>G.makeLabel(tr(L("직역 시인","Literal Poet")),tr(L("떠돌이 시인","wandering poet"))),null);if(lab){lab.scale.multiplyScalar(0.55);lab.position.y=2.55;o.add(lab);}G.scene.add(o);POET.obj=o;}
  POET.x=sp[0];POET.z=sp[1];const o=POET.obj;o.visible=!P.inside;o.position.set(sp[0],yAt(G,sp[0],sp[1]),sp[1]);o.rotation.y=Math.atan2(P.x-sp[0],P.z-sp[1]);}
function poetCard(){const k=lstep();let t;
  if(k>=9&&S().poem){poemCard();return;}
  if(k<4)t=L("\"노루를 보고 영어 시를 쓰고 싶은데 영어도 한국어도 내 편이 아니야. 15동 면접 재현 부스에 다녀와 줄래? 거기 답들이 시보다 시 같대.\"","\"I want to write an English poem about the deer, but neither English nor Korean is on my side. Could you visit the interview booth in Bldg 15? They say the answers there are more poetic than poems.\"");
  else if(k===4)t=L("\"첫 줄을 같이 골라 줘. 바로 여기서.\"","\"Help me choose the first line. Right here.\"");
  else if(k===ST_TRUST)t=L("\"노루는 숲 가장자리에. 뛰면 시가 도망가. 가만히, 가만히.\"","\"The deer's at the forest edge. Run and the poem runs off. Still, stay still.\"");
  else t=L("\"발자국을 따라 뛰어 와. 장면마다 시구가 떨어져 있을 거야. 나는 꼭대기에서 기다릴게. 어떻게 먼저 왔냐고? 시인은 원래 그래.\"","\"Follow the hoofprints up. There'll be a line dropped at every scene. I'll wait at the top. How did I get here first? Poets just do.\"");
  G.cardOpen("✒️ "+L("직역 시인","Literal Poet"),L("떠돌이 시인(지어낸 인물)","wandering poet (fictional)"),`<p>${E(t)}</p>`);G.act(L("알겠어요","Got it"),G.closeCard,true);K.snd("rumor");}
K.spot(()=>POET.obj&&POET.obj.visible&&Math.hypot(G.P.x-POET.x,G.P.z-POET.z)<4,poetCard,()=>L("✒️ 직역 시인과 이야기하기","✒️ Talk to the Literal Poet"));

/* ───────── 노루 목격(이스터에그, 칭찬) ───────── */
addEventListener("gwanak:roe",e=>{const d=e.detail||{};if(d.type!=="seen")return;S().seen++;if(d.white)S().white++;ST.save();
  try{const LS=LG().S;if(!LS.eggs.roe_seen)LG().egg("roe_seen");if(d.white&&!LS.eggs.roe_white)LG().egg("roe_white");}catch(_){}
  });

/* ───────── 노루 머리 위 말풍선: 'you need no energy!' (기력 회복) ───────── */
const BUB={s:null,t:0};
function deerSay(txt){const C=CR();if(!C||!C.guide.active)return;if(BUB.s){G.scene.remove(BUB.s);T(()=>{BUB.s.material.map.dispose();BUB.s.material.dispose();});}
  const sp=T(()=>G.makeLabel(tr(txt)),null);if(!sp)return;sp.scale.multiplyScalar(0.45);G.scene.add(sp);BUB.s=sp;BUB.t=3.2;}
function bubTick(rdt){if(!BUB.s)return;const C=CR();BUB.t-=rdt;if(BUB.t<=0||!C||!C.guide.active){G.scene.remove(BUB.s);BUB.s=null;return;}const g=C.guide;BUB.s.position.set(g.x,yAt(G,g.x,g.z)+2.1,g.z);}
// 노루가 껑충 뛰며 기운을 북돋는다: 체력 +12 (체크포인트마다, 노루와 친해졌을 때). 게임 하루에 다섯 번까지
function cheer(){const P=G.P;if(S().buff!==K.day()){S().buff=K.day();S().buffN=0;}if((S().buffN||0)>=5)return false;S().buffN=(S().buffN||0)+1;ST.save();
  const mx=T(()=>window.Vitals.stMax,100)||100;P.st=Math.min(mx,(P.st||0)+12);deerSay(L("you need no energy!","you need no energy!"));
  K.toast(L("노루가 껑충 뛰자 머리 위에 'you need no energy!'가 떴다. 힘이 난다(체력 +12).","The deer bounds, and 'you need no energy!' pops up above it. You feel stronger (Stamina +12)."));return true;}

/* ───────── 법대 앞 게시판: 영어 공부 쪽지(이스터에그) ───────── */
const LAW=()=>{const b=T(()=>G.BYDONG.get("15"),null),c=T(()=>G.BYDONG.get("17"),null);const a=b&&b.c||[59.5,-33.9],d=c&&c.c||[72.2,-89.5];return [(a[0]+d[0])/2+14,(a[1]+d[1])/2];};
function freeNear(p){for(let r=0;r<30;r+=2)for(let a=0;a<6.28;a+=0.8){const x=p[0]+Math.cos(a)*r,z=p[1]+Math.sin(a)*r;if(!G.buildingAt(x,z,1.5))return [x,z];}return p;}
const NOTE=freeNear(LAW());
try{K.sign(NOTE[0],NOTE[1],[tr(L("영어 공부 쪽지","English study note")),tr(L("법대 교수 = ?","Law professor = ?"))],{bg:"#f3ecd9",fg:"#2b2633"});}catch(_){}
K.spot(()=>!G.P.inside&&Math.hypot(G.P.x-NOTE[0],G.P.z-NOTE[1])<3.5,()=>{try{if(!LG().S.eggs.roe_lawnote){LG().egg("roe_lawnote");return;}}catch(_){}
  G.cardOpen("📝 "+L("영어 공부 쪽지","English study note"),L("법대 앞 게시판","Law school notice board"),`<p>${E(L("법대 교수 = a professor of law. 그 아래 누가 덧붙였다: 'teacher of 법대도 뜻은 통함!'","Law professor = a professor of law. Someone added below: 'teacher of 법대 gets the meaning across too!'"))}</p>`);G.act(L("닫기","Close"),G.closeCard,true);},
  ()=>L("📝 게시판 쪽지 읽기","📝 Read the note on the board"));
K.spot(()=>R.state==="idle"&&unlocked()&&!G.P.inside&&Math.hypot(G.P.x-START[0],G.P.z-START[1])<7,start,()=>lstep()===ST_COURSE?L("🦌 노루 따라 점프 코스 시작","🦌 Start the jump course with the deer"):L("🦌 노루 점핑 타임 어택 (최고 {s})","🦌 Roe deer jumping time attack (best {s})",S().best?S().best.toFixed(1)+"s":"-"));

/* ───────── 매 프레임 ───────── */
let slow2=0,last=performance.now(),pv=0,px0=G.P.x,pz0=G.P.z,slow=0,farMountain=false;
function frame(now){const rdt=Math.min(0.1,(now-last)/1000);last=now;
  if(document.hidden||G.speed<=0){requestAnimationFrame(frame);return;}
  try{const P=G.P;const mv=Math.hypot(P.x-px0,P.z-pz0)/Math.max(0.001,rdt);px0=P.x;pz0=P.z;pv+=(mv-pv)*Math.min(1,rdt*6);
    if(R.state!=="idle")raceTick(rdt);
    else if(!farMountain){const k=lstep();
      if(k===ST_TRUST&&!P.inside)trustTick(rdt,pv);
      else if(TR.on&&k!==ST_TRUST){TR.on=false;}
      // 출발점의 안내 노루(4단계, 다 푼 뒤 타임 어택)
      if(k>=ST_COURSE&&!TR.on){const C=CR();const dS=Math.hypot(P.x-START[0],P.z-START[1]);if(C){if(dS<120&&!C.guide.active){const q=at(6);C.guideOn(q.x,q.z,-Math.atan2(q.dz,q.dx));}else if(dS>160&&C.guide.active)C.guideOff();}}}
    if((slow+=rdt)>0.5){slow=0;const dc=Math.hypot(P.x-146,P.z-1630);farMountain=dc>480&&R.state==="idle"&&!TR.on;const k=lstep();showProps(dc<450&&k>=ST_TRUST,k>=ST_COURSE||R.state!=="idle");}
    if(props&&props.hm.visible)props.hm.material.opacity=0.55+Math.sin(now/380)*0.25;
    if(BUB.s)bubTick(rdt);if((slow2+=rdt)>0.5){slow2=0;poetTick();poemWatch();}}catch(e){if(!API._err){API._err=1;console.warn("[roe-jump]",e);}}
  requestAnimationFrame(frame);}
requestAnimationFrame(frame);
Object.assign(API,{start,stop,jump,cheer,deerSay,NOTE,POET,poemCard,build,get J(){return J;},trust:()=>TR,ready:true});
console.log("[ROEJUMP] ready, course",Math.round(LEN)+"m");
});
})();
