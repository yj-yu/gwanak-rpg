// 관악 택시의 호출, 차도 경로, 승하차와 요금. 목적지 창과 운행 HUD는 필요할 때 읽는다.
(function(){
"use strict";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const KEY="gwanak.taxi.v1";let SV={recent:[]};try{Object.assign(SV,JSON.parse(localStorage.getItem(KEY)||"{}")||{});}catch(_){}
const saveSV=()=>{try{localStorage.setItem(KEY,JSON.stringify(SV));}catch(_){}};
const V=30;// m/s
const CAR=t=>/trunk|primary|secondary|tertiary|residential|living|unclassified|service/.test(t);
let G=null;
// 상태: idle → coming(오는 중) → waiting(손님 기다림) → riding(운행) → leaving(떠남)
const T={st:"idle",obj:null,path:null,seg:0,u:0,x:0,z:0,yaw:0,dest:null,pickup:null,rideDist:0,fareNow:0,waitT:0,leaveT:0,ff:false};
const toast=t=>{try{G.toast(t);}catch(_){}};
const isPres=()=>{try{return !!(window.President&&President.on);}catch(_){return false;}};
const hour=()=>G.hourOf();
const night=()=>{const h=hour();return h>=22||h<4;};
function fareOf(d){if(isPres()||Cheat.free)return 0;let f=4800+Math.ceil(Math.max(0,d-1600)/131)*100;if(night())f=Math.round(f*1.2/100)*100;return f;}
const won=n=>n.toLocaleString()+"원";

/* ───────── 차도 ───────── */
let CARPTS=null;// 차도 꼭짓점 격자
function buildCar(){CARPTS=new Map();for(const r of G.D.r||[]){if(!CAR(r.t)||!r.p)continue;for(const p of r.p){const k=Math.floor(p[0]/40)+","+Math.floor(p[1]/40);if(!CARPTS.has(k))CARPTS.set(k,[]);CARPTS.get(k).push(p);}}}
function nearCarNode(x,z){let best=null,bd=1e9;for(let r=0;r<8&&!best;r++){const gx=Math.floor(x/40),gz=Math.floor(z/40);for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const l=CARPTS.get((gx+i)+","+(gz+j));if(l)for(const p of l){const d=Math.hypot(p[0]-x,p[1]-z);if(d<bd){bd=d;best=p;}}}}
  if(!best)return G.nearestNode(x,z);const n=G.nearestNode(best[0],best[1]);return n;}
function route(a,b){if(a<0||b<0)return null;let p=G.astar(a,b,true);if(!p)p=G.astar(a,b,false);if(!p)return null;return p.map(i=>[G.NODES[i][0],G.NODES[i][1]]);}
const plen=p=>{let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return s;};
// 우측 통행: 진행 방향 오른쪽으로 1.8m 비켜 달린다
function laneOff(p){if(p.length<2)return p.slice();const out=[];for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
  const o=(i===0||i===p.length-1)?2.6:1.8;out.push([p[i][0]-dz*o,p[i][1]+dx*o]);}return out;}
function plan(ax,az,bx,bz){if(!G)return {ok:false};const p=route(nearCarNode(ax,az),nearCarNode(bx,bz));if(!p)return {ok:false};
  const d=plen(p)+Math.hypot(p[0][0]-ax,p[0][1]-az)*0+0;const walk=Math.hypot(p[p.length-1][0]-bx,p[p.length-1][1]-bz);
  return {ok:true,dist:Math.round(d),min:Math.round((1.2+d/(V*10)+walk/80)*G.clockRate*10)/10,fare:fareOf(d),walk:Math.round(walk)};}

/* ───────── 택시 모형 ───────── */
const L=(ko,en)=>window.I18N?.L(ko,en)??ko;
let nextTaxi=Math.random()<.5?"sonata":"cybercab";
function makeObj(model,body=FleetModels.create(model,undefined,true)){
  const g=new THREE.Group();g.name="taxi";g.add(body);g.userData.body=body;
  FleetModels.occupant(body,0,model==="sonata");
  const name=model==="cybercab"?L("무인 사이버캡","Driverless Cybercab"):L("쏘나타 택시","Sonata taxi");
  const lab=G.makeLabel(name);lab.scale.multiplyScalar(.45);lab.position.y=2.8;g.add(lab);g.userData.lab=lab;G.scene.add(g);return g;
}
function dropObj(){
  if(!T.obj)return;
  const body=T.obj.userData.body,lab=T.obj.userData.lab;
  const actor=T.ambient;
  if(actor){
    body.removeFromParent();G.scene.add(body);
    body.position.copy(actor.position);body.quaternion.copy(actor.rotation);
    delete body.userData.vp;actor.t.taken=false;T.ambient=null;for(const seat of [0,1]){FleetModels.occupant(body,seat,false);FleetModels.door(body,seat,0);}
  }
  T.obj.removeFromParent();lab.material.map?.dispose();lab.material.dispose();T.obj=null;
}
function hailAmbient(car){
  if(!G||car.model!=="cybercab"||!car.t||car.t.taken||T.st==="riding"||G.P.riding||window.Vehicles?.riding())return false;
  if(T.st!=="idle"){if(T.st==="waiting"||T.st==="coming")pickDest();return true;}
  const t=car.t,body=t.o;
  T.ambient={t,position:body.position.clone(),rotation:body.quaternion.clone()};t.taken=true;
  T.model="cybercab";T.x=body.position.x;T.z=body.position.z;T.yaw=body.rotation.y;
  body.position.set(0,0,0);body.rotation.set(0,0,0);
  T.pickup=[T.x,T.z];T.obj=makeObj(T.model,body);T.st="waiting";T.waitT=0;T.asked=true;T.dest=null;
  place();pickDest();hud();return true;
}

/* ───────── 부르기, 목적지 ───────── */
function call(){if(!G)return false;const P=G.P;
  if(T.st==="riding"){exitHere();return true;}
  if(P.inside){toast("건물 밖에서 택시를 부를 수 있어요");return false;}if(P.riding){toast("셔틀에서 내린 뒤에 불러 주세요");return false;}if(G.SM&&G.SM.on)return false;
  if(T.st==="coming"||T.st==="waiting"){pickDest();return true;}
  if(window.Vehicles?.riding())return false;
  const pn=nearCarNode(P.x,P.z);if(pn<0){toast("근처에 차도가 없어요");return false;}const pu=[G.NODES[pn][0],G.NODES[pn][1]];
  // 120~260m 떨어진 차도에서 출발
  let path=null;for(let k=0;k<14&&!path;k++){const a=Math.random()*6.28,r=120+Math.random()*140;const sn=nearCarNode(pu[0]+Math.cos(a)*r,pu[1]+Math.sin(a)*r);if(sn===pn)continue;const p=route(sn,pn);if(p&&p.length>1&&plen(p)<700)path=p;}
  if(!path)path=[[pu[0]+20,pu[1]],pu];
  T.pickup=pu;startPath(path);T.st="coming";dropObj();T.model=nextTaxi;nextTaxi=T.model==="sonata"?"cybercab":"sonata";T.asked=false;T.obj=makeObj(T.model);place();
  const eta=Math.max(1,Math.round(plen(path)/V));
  toast(`🚕 택시를 불렀어요. 약 ${eta}초 뒤 도착, 목적지를 골라 주세요`);try{window.__audio&&__audio.play("open");}catch(_){}
  if(!T.dest)pickDest();hud();return true;}
function startPath(p,fromStop=false){const start=[T.x,T.z];T.path=laneOff(p);if(fromStop)T.path[0]=start;T.seg=0;T.u=0;T.x=T.path[0][0];T.z=T.path[0][1];}
function go(x,z,label){if(!G)return false;T.dest={x,z,label:label||"고른 곳"};SV.recent=[T.dest,...SV.recent.filter(r=>r.label!==T.dest.label)].slice(0,5);saveSV();
  if(T.st==="idle"||T.st==="leaving")call();else if(T.st==="riding")rideTo(T.dest);
  if(T.st==="waiting"||T.st==="coming"){const pl=plan(T.pickup[0],T.pickup[1],x,z);toast(`🚕 목적지: ${T.dest.label}${pl.ok?`, 예상 ${won(pl.fare)}, 약 ${Math.ceil(pl.min)}분`:""}`);}
  G.closeCard();hud();return true;}
const taxiScript=new URL(document.currentScript?.src||document.baseURI);
let view,loading=false,failed=false,speech=null;
function loadView(retry=false){
  if(view||loading||(failed&&!retry))return;
  loading=true;failed=false;
  const script=document.createElement("script");script.src=new URL("taxi-ui.js"+taxiScript.search,taxiScript);
  script.onload=script.onerror=()=>{
    loading=false;script.remove();
    const marker=$("tx-loading"),open=marker&&!$("card").hidden;
    if(!window.createTaxiView){
      failed=true;
      if(open){marker.textContent=L("목적지 창을 불러오지 못했어요.","The destination menu could not load.");G.act(L("다시 시도","Retry"),pickDest,true);}
      return;
    }
    view=window.createTaxiView({G,T,SV,$,E,L,won,isPres,night,fareOf,plan,go,cancel,fastForward,exitHere,board,toast,plen,V});
    view.hud();
    if(open)view.pickDest();
    if(speech&&speech.cab===T.obj)view.say(speech.kind);
    speech=null;
  };
  document.head.appendChild(script);
}
addEventListener("online",()=>{if(failed&&T.obj)loadView(true);});
function closePendingPicker(){if($("tx-loading")&&!$("card").hidden)G.closeCard();}
function pickDest(){
  if(!G)return;
  if(view){view.pickDest();return;}
  G.cardOpen(isPres()?"👑 의전 차량":"🚕 관악 택시","",`<p id="tx-loading" class="note">${L("불러오는 중…","Loading…")}</p>`);
  if(T.st==="coming"||T.st==="waiting")G.act("택시 취소",()=>{cancel();G.closeCard();});
  G.act("닫기",G.closeCard);loadView(true);
}
function say(kind){
  if(view)return view.say(kind);
  speech={kind,cab:T.obj};loadView();
}
function cancel(){if(T.st==="riding"){exitHere();return;}if(T.st==="coming"||T.st==="waiting"){toast("택시를 취소했어요");leave();}}

/* ───────── 탑승, 운행, 하차 ───────── */
function board(){const P=G.P;if(T.st!=="waiting"||P.riding||window.Vehicles?.riding())return;if(!T.dest){toast("목적지를 먼저 골라 주세요");pickDest();return;}
  const pl=plan(T.x,T.z,T.dest.x,T.dest.z);if(!pl.ok){toast("거기까지 가는 차도를 못 찾았어요");return;}
  if(Cheat.need(pl.fare)>P.pay){toast(`관악페이가 모자라요 (예상 ${won(pl.fare)}, 가진 돈 ${won(P.pay)})`);G.cardOpen("🚕 요금이 모자라요","관악페이 "+won(P.pay),`<p>예상 요금은 ${won(pl.fare)}이에요. 가까운 곳으로 바꾸거나 셔틀을 타 보세요.</p>`);G.act("목적지 바꾸기",pickDest,true);G.act("택시 보내기",()=>{G.closeCard();cancel();});return;}
  if(P.mt){P.mt=null;P.route=[];}
  T.rideDist=0;T.fareNow=0;P.mtB=null;
  const side=(P.x-T.x)*Math.cos(T.yaw)-(P.z-T.z)*Math.sin(T.yaw);
  T.seat=T.model==="cybercab"?Number(side<=0):3;
  T.st="riding";T.doorWait=1.35;
  taxicabTransition(false);
  rideTo(T.dest);say("hello");hud();}
function rideTo(d){const p=route(nearCarNode(T.x,T.z),nearCarNode(d.x,d.z));if(!p){toast("길을 못 찾았어요");exitHere();return;}startPath([[T.x,T.z],...p],true);T.lineT=8;}
function taxicabTransition(leaving,dest){
  const index=T.seat,body=T.obj?.userData.body;
  if(!body)return;
  const car={x:T.x,z:T.z,yaw:T.yaw,model:T.model,kind:"car"};
  if(leaving)FleetModels.occupant(body,index,false);
  if(window.VehicleEntry)VehicleEntry.transition(G,car,body,G.P.obj,index,leaving,dest);
  else FleetModels.occupant(body,index,!leaving);
}
function exitHere(arrived){const P=G.P;if(T.st!=="riding")return;T.st="exiting";
  place();const body=T.obj.userData.body;
  const outside=FleetModels.entry(body,T.seat);outside.x+=Math.sign(outside.x)*.36;
  body.localToWorld(outside);
  const f=G.freeSpot(outside.x,outside.z,T.x,T.z);P.x=f[0];P.z=f[1];taxicabTransition(true,{x:P.x,z:P.z});T.doorWait=1.35;
  const fare=fareOf(T.rideDist);if(fare>0){try{if(window.RPG&&RPG._&&RPG._.pay)RPG._.pay(-fare);else P.pay-=fare;}catch(_){P.pay-=fare;}}
  G.markSide&&G.markSide();
  toast(arrived?`🚕 ${T.dest?T.dest.label:""} 도착, ${fare?won(fare):"👑 무료"} (${(T.rideDist/1000).toFixed(1)}km)`:`🚕 여기서 내렸어요, ${fare?won(fare):"👑 무료"}`);setTimeout(()=>say("bye"),900);
  if(arrived&&T.dest&&Math.hypot(T.dest.x-P.x,T.dest.z-P.z)>4){const b=G.buildingAt(T.dest.x,T.dest.z,6);G.walkTo(T.dest.x,T.dest.z,b||null);}
  try{if(window.RPG&&RPG._&&RPG._.R&&RPG._.R.cnt)RPG._.R.cnt.taxi=(RPG._.R.cnt.taxi||0)+1;}catch(_){}
  T.dest=null;leave();hud();}
function leave(){closePendingPicker();T.st="leaving";T.leaveT=6;const P=G.P;// 앞으로 쭉 가다가 사라진다
  const a=T.yaw;const p=[[T.x,T.z],[T.x+Math.sin(a)*120,T.z+Math.cos(a)*120]];T.path=p;T.seg=0;T.u=0;hud();}
function fastForward(){if(T.st!=="riding"||!T.path)return;let rem=0;for(let i=T.seg;i<T.path.length-1;i++)rem+=Math.hypot(T.path[i+1][0]-T.path[i][0],T.path[i+1][1]-T.path[i][1]);rem-=T.u;
  const min=Math.max(0,rem/(V*60/10));try{G.skipMinutes(min);}catch(_){}T.rideDist+=rem;const e=T.path[T.path.length-1];T.x=e[0];T.z=e[1];T.seg=T.path.length-1;T.u=0;arrive();}
function arrive(){if(T.st==="coming"){T.st="waiting";T.waitT=0;toast("🚕 택시가 도착했어요! 가까이 가면 탑승 (X로 바로 타기)");const P=G.P;if(Math.hypot(T.x-P.x,T.z-P.z)>6&&!P.mt)G.walkTo(T.x,T.z,null);hud();}
  else if(T.st==="riding")exitHere(true);else if(T.st==="leaving"){dropObj();T.st="idle";hud();}}
// 길 따라 거리 s만큼 전진
function advance(s){while(s>1e-6&&T.path&&T.seg<T.path.length-1){const a=T.path[T.seg],b=T.path[T.seg+1];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);const left=L-T.u;
    if(s<left){T.u+=s;if(T.st==="riding")T.rideDist+=s;s=0;}else{s-=left;if(T.st==="riding")T.rideDist+=left;T.seg++;T.u=0;}}
  if(!T.path)return true;if(T.seg>=T.path.length-1){const e=T.path[T.path.length-1];T.x=e[0];T.z=e[1];return true;}
  const a=T.path[T.seg],b=T.path[T.seg+1];const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;T.x=a[0]+(b[0]-a[0])*T.u/L;T.z=a[1]+(b[1]-a[1])*T.u/L;const ty=Math.atan2(b[0]-a[0],b[1]-a[1]);let d=ty-T.yaw;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;T.yaw+=d*0.25;return false;}
function place(){if(!T.obj)return;
  // 언덕 자세: 앞뒤, 좌우 바퀴 높이로 차 전체를 기울이고 도로 메시와 같은 높이에 붙인다(vehicle-pose.js). 없으면 예전처럼 앞뒤만
  if(window.VehPose){VehPose.pose(T.obj,T.x,T.z,T.yaw,VehPose.TAXI);if(T.obj.userData.body)T.obj.userData.body.rotation.x=0;return;}
  T.obj.position.set(T.x,G.hAt(T.x,T.z),T.z);T.obj.rotation.y=T.yaw;
  const f=2,h1=G.hAt(T.x+Math.sin(T.yaw)*f,T.z+Math.cos(T.yaw)*f),h0=G.hAt(T.x-Math.sin(T.yaw)*f,T.z-Math.cos(T.yaw)*f);if(T.obj.userData.body)T.obj.userData.body.rotation.x=-Math.atan2(h1-h0,2*f);}
function frame(rdt){if(!G||T.st==="idle"||G.speed<=0)return;const P=G.P;
  if(T.doorWait>0)T.doorWait=Math.max(0,T.doorWait-rdt);
  else if(T.st==="coming"||T.st==="riding"||T.st==="leaving"){// 출발, 정차 때 천천히
    let v=V;if(T.st==="riding"&&T.path){const e=T.path[T.path.length-1];const dl=Math.hypot(e[0]-T.x,e[1]-T.z);if(dl<25)v*=Math.max(0.35,dl/25);}
    if(window.VehPose&&T.obj)v*=VehPose.mul(T.obj);// 오르막은 조금 느리게, 내리막은 조금 빠르게
    const done=advance(v*rdt);if(done)arrive();
    if(T.st==="leaving"){T.leaveT-=rdt;if(T.leaveT<=0){dropObj();T.st="idle";hud();}}}
  if(T.st==="waiting"){T.waitT+=rdt;const d=Math.hypot(T.x-P.x,T.z-P.z);if(d<7&&!P.inside&&!P.riding&&!window.Vehicles?.riding()){if(T.dest)board();else if(!T.asked){T.asked=true;pickDest();}}
    if(T.waitT>180){toast("🚕 택시가 기다리다 떠났어요");leave();}}
  if(T.st==="riding"){if(P.inside||P.riding){T.st="leaving";leave();}else{P.mt=null;P.route=[];P.x=T.x;P.z=T.z;P.yaw=T.yaw;}
    T.lineT=(T.lineT||8)-rdt;if(T.lineT<=0){T.lineT=14+Math.random()*10;say("ride");}}
  place();hudTick(rdt);}

/* ───────── 화면 ───────── */
function css(){if($("tx-css"))return;const s=document.createElement("style");s.id="tx-css";s.textContent=`
#tx-btn{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(252px + env(safe-area-inset-bottom,0px));display:none;width:48px;height:48px;border-radius:50%;font-size:22px;padding:0;background:#1b2733b3;border:1px solid #f2c23099;z-index:3;box-shadow:0 4px 12px #0005}
body.touch #tx-btn{display:block}#tx-btn.on{background:#f2c230}
body.smash #tx-btn,body.ui-typing #tx-btn{display:none!important}`;document.head.appendChild(s);}
function buildUI(){css();const b=document.createElement("button");b.type="button";b.id="tx-btn";b.textContent="🚕";b.setAttribute("aria-label","택시 부르기");b.onclick=()=>call();document.body.appendChild(b);
  const add=()=>{const btns=document.querySelector("#hud .btns");if(!btns){setTimeout(add,400);return;}if($("txHudBtn"))return;const x=document.createElement("button");x.type="button";x.id="txHudBtn";x.textContent="🚕 택시";x.title="택시 부르기 (X)";x.onclick=()=>call();btns.appendChild(x);};add();}
let hudAcc=0;
function hud(){
  if(view)view.hud();
  else if(T.st!=="idle"&&T.st!=="leaving")loadView();
}
function hudTick(rdt){hudAcc+=rdt;if(hudAcc>0.4){hudAcc=0;hud();}}

/* 큰 지도: '🚕 택시로' 버튼 (건물, 빈 곳, 이벤트 패널 모두) */
function mapWatch(){const add=()=>{const pk2=$("ui-pick");if(!pk2)return;const goB=pk2.querySelector("#ui-go");const acts=goB&&goB.parentNode;if(!acts||acts.querySelector("#tx-go"))return;
    const b=document.createElement("button");b.type="button";b.id="tx-go";b.textContent="🚕 택시로";b.style.cssText="border-color:#f2c230";
    b.onclick=()=>{if(window.Move&&Move.interceptNextWalk){Move.interceptNextWalk((x,z,bb)=>{go(x,z,(bb&&bb.label)||"지도에서 고른 곳");});goB.click();}else{const q=window.Move&&Move.lastPick;if(q)go(q.x,q.z,"지도에서 고른 곳");}try{__ui.closeMap();}catch(_){}};
    acts.insertBefore(b,goB.nextSibling);};
  const watch=()=>{const pk2=$("ui-pick");if(!pk2){setTimeout(watch,800);return;}new MutationObserver(add).observe(pk2,{childList:true,subtree:true});add();};watch();}

/* 입력: X 부르기, 탑승 중 방향키, E, Space, 힌트 누르기 = 여기서 내리기 */
addEventListener("keydown",e=>{if(!G)return;const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;const k=(e.key||"").toLowerCase();
  if(T.st==="riding"&&(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","e"," "].includes(k))){e.stopPropagation();e.preventDefault();if(!e.repeat)exitHere();return;}
  if(k==="x"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){if((window.GameMenu&&GameMenu.isOpen)||$("gm-pause")||$("gm-title"))return;if(G.SM&&G.SM.on)return;
    if(T.st==="waiting"&&Math.hypot(T.x-G.P.x,T.z-G.P.z)<45){G.P.x=T.x;G.P.z=T.z;board();}else call();}},true);
document.addEventListener("click",e=>{if(T.st!=="riding")return;if(e.target&&e.target.closest&&e.target.closest("#hint")){e.stopPropagation();e.preventDefault();exitHere();}},true);
document.addEventListener("pointerdown",e=>{if(T.st==="riding"&&e.target&&e.target.closest&&e.target.closest("#joy")){exitHere();}},true);

/* 훅: 프레임, 힌트(탑승 중 문구) */
const MINE={frame(rdt){try{frame(rdt);}catch(e){console.warn("Taxi frame",e);}},
  hint(h){if(T.st==="riding")return `🚕 택시 이동 중, 방향키, <kbd>E</kbd>로 여기서 내리기`;if(T.st==="waiting"&&!G.P.riding)return h||`🚕 택시가 기다려요, 다가가거나 <kbd>X</kbd>로 바로 타기`;return undefined;}};
const prevD=Object.getOwnPropertyDescriptor(window,"RPG");let baseVal=window.RPG||{};
const getBase=()=>prevD&&prevD.get?prevD.get():baseVal;
function compose(k){const b=getBase()[k];const mine=MINE[k];if(!mine)return b;
  return function(...a){let r;if(b){try{r=b(...a);}catch(e){console.warn("RPG "+k,e);}}
    if(k==="hint"){const h=r!==undefined?r:a[0];let r2;try{r2=mine(h);}catch(e){}return r2!==undefined?r2:r;}
    let r2;try{r2=mine(...a);}catch(e){console.warn("Taxi "+k,e);}return r!==undefined?r:r2;};}
const px=new Proxy({},{get(t,k){return k in MINE?compose(k):getBase()[k];},set(t,k,v){getBase()[k]=v;return true;},has(t,k){return k in MINE||k in getBase();}});
try{Object.defineProperty(window,"RPG",{configurable:true,get(){return px;},set(v){if(prevD&&prevD.set)prevD.set(v);else baseVal=v||{};}});}catch(e){window.RPG=px;}

function calledSedan(){
  if(T.model!=="sonata"||!(T.st==="waiting"||T.st==="coming")||!T.obj)return [];
  const cab=T.obj,body=cab.userData.body;
  if(!cab.userData.car){
    const car={id:"x:sonata:"+crypto.randomUUID(),model:"sonata",source:"traffic",
      visible:()=>T.obj===cab&&T.st==="waiting",
      take(){
        if(T.obj!==cab)return null;
        closePendingPicker();body.removeFromParent();dropObj();T.st="idle";T.dest=null;hud();
        return {mesh:body,restore:()=>body.removeFromParent()};
      }};
    cab.userData.car=car;
  }
  return [Object.assign(cab.userData.car,{x:T.x,z:T.z,y:cab.position.y,ry:T.yaw})];
}
function init(g){G=g;window.CampusCars?.registerDynamic(calledSedan);buildCar();buildUI();mapWatch();
  // 위치 표시: 본체가 '셔틀 안'이라고 쓰면 택시 안으로 바꾼다
  const lbl=()=>isPres()?"👑 의전 차량 안":"🚕 택시 안";const w=$("where");if(w)new MutationObserver(()=>{if(T.st==="riding"&&w.textContent!==lbl())w.textContent=lbl();}).observe(w,{childList:true,characterData:true,subtree:true});
  // 탑승 중에는 그리기 직전에 플레이어를 숨긴다(본체 P.riding은 셔틀 전용이라 쓰지 않음)
  const r=G.renderer;if(r&&!r.__txHook){r.__txHook=1;const orig=r.render.bind(r);r.render=function(sc,cam){if(T.st==="riding"&&G.P.obj)G.P.obj.visible=false;return orig(sc,cam);};}
}
const wait=setInterval(()=>{const g=window.__g;if(g&&g.P&&g.D&&g.astar&&g.NODES&&g.scene&&window.THREE){clearInterval(wait);init(g);}},250);

window.Taxi={hailAmbient,obj:()=>T.obj,riding:()=>T.st==="riding",call,go,plan,cancel,pickDest,fastForward,exit:()=>exitHere(),state:()=>({st:T.st,x:T.x,z:T.z,dest:T.dest,rideDist:Math.round(T.rideDist),fare:fareOf(T.rideDist),model:T.obj?T.model:null,yaw:T.yaw}),fareOf};
})();
