/* 이동 편의 (movement.js) — 관악 RPG
   최신 오픈월드, 모바일 게임(원신, 젤다, WoW, GTA, 포켓몬고 등)의 조작 편의를 참고했다. 본체(index.html)는 바꾸지 않고
   window.__g(P, keys, joy, camera, hAt, buildingAt, walkTo …)와 HK "frame" 고리(window.RPG 프록시)만 쓴다.

   ── 조작 ──
, 달리기 고정: CapsLock 또는 Shift 두 번 톡톡(고정 중 Shift를 누르고 있으면 걷기). W 두 번 톡톡 → 누르는 동안 달리기.
, 자동 달리기: R(부수기 모드 제외) 또는 휴대폰 ⇡ 버튼. 카메라가 보는 쪽으로 계속 간다(시점을 돌려 방향 바꾸기). S, W, 조이스틱, 화면 탭으로 멈춤.
, 공유 킥보드: B 또는 휴대폰 🛴 버튼으로 바로 타고 반납. 걷기의 약 3배(오르막 느리게, 내리막 빠르게). 잠금 해제 500원 + 게임 1분당 100원
           (밤 22~04시 할증 20%), 배터리 게임 15분 → 자동 반납 후 10분 충전. 건물 안, 셔틀, 택시에 들어가면 반납, 계단, 잔디 위는 내려서 끌고 감.
           사람 NPC와 부딪히면 느려짐. 첫 탑승 때 '헬멧 착용!'. 총장은 무료, 무제한. window.Balance.gate('scooter',…)가 false면 못 탐.
           설정에서 '내 자전거'(무료 ×2.8)로 바꿀 수 있다.
, 경사 보정: 오르막, 계단에서 덜 느려지고, 건물 벽에 비스듬히 부딪히면 벽을 따라 미끄러진다.
, 땅 더블클릭 / 길게 누르기: 그 지점까지 달려서 간다(한 번 누르기는 원래대로 걷기). 목적지에 링 표시.
, 큰 지도 빈 곳 웨이포인트, 이동 수단 고르기는 quest-nav.js 몫. 여기서는 Move.walkTo(x,z,{run,label,b}) API만 준다.
, 휴대폰: 조이스틱 크기, 데드존, 끝까지 밀면 달리기. 설정은 상태판 '이동' 버튼.
   설정 저장 localStorage "gwanak.move.v1". 걸음 속도는 본체 규칙(걷기 8, 달리기 14 m/s) 위에 배율만 곱한다.

   ── API (window.Move) ──
   scooter(on?) → 공유 킥보드 타기/반납(성공 여부), scooterState() → {on,riding,battery,minsLeft,fare,cooldown,cost:{unlock,perMin},mult,president},
   walkTo(x,z,{run,label,b,door}) → 건물이면 입구까지 길 찾아 걷기(run이면 달리기), S, set(k,v), ride(on?), autorun(on?), runLock(on?), tp(x,z,opt?) → 순간이동(내 화면만), back(), hist,
   free = {on, noclip, fly, alt, mult}   // 총장(president.js)의 비행, 벽 통과, 속도 배율. free.on이면 이동을 이 파일이 직접 처리
   mult  // 벽 통과가 아닐 때의 속도 배율(1~10, 총장용)
   interceptNextWalk(fn)  // 다음 __g.walkTo(x,z,b) 한 번을 가로채 fn(x,z,b)로 (큰 지도 '순간이동' 버튼용)
   on(ev, fn)  'mappick'(x,z,el) 'tp'(x,z) 'ride'(on) 'autorun'(on)
   onSteps(x,z), openSettings(), state() */
(function(){
"use strict";
const KEY="gwanak.move.v1";
const DEF={vehicle:"share",helmet:false,slope:true,slide:true,dblRun:true,tapRun:true,marker:true,joySize:1,joyDead:0.12,joyRun:true,debug:false};
let S={...DEF};try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||"{}")||{});}catch(_){}
if(S.vehicle==="kick")S.vehicle="share";
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const LS={};const on=(k,f)=>{(LS[k]=LS[k]||[]).push(f);return ()=>{LS[k]=LS[k].filter(x=>x!==f);};};
const emit=(k,...a)=>{for(const f of LS[k]||[])try{f(...a);}catch(e){console.warn("Move "+k,e);}};
// 공유 킥보드: 잠금 해제 500원 + 게임 1분당 100원(밤 22~04시 20% 할증), 배터리 게임 15분, 다 쓰면 게임 10분 충전(쿨타임). 총장은 무료, 무제한
const SHARE={unlock:500,perMin:100,battery:15,cool:10,night:1.2};
const VEH={share:{name:"공유 킥보드",icon:"🛴",mult:3,up:3,down:2,downMax:0.6,share:true},bike:{name:"자전거",icon:"🚲",mult:2.8,up:5,down:3.5,downMax:0.8}};
let G=null;
const st={phys:{},prev:null,auto:false,lock:false,sprint:false,joyRun:false,runTo:false,wrote:false,ride:false,rideOk:true,stepsMsg:0,lastTapW:0,lastTapShift:0,hist:[],myJoy:{on:false},curAlt:0,vMesh:null,vKind:null,ring:null,lastPick:null,intercept:null};
const free={on:false,noclip:false,fly:false,alt:25,mult:1};
const MV={get S(){return S;},free,mult:1,on};
const typing=e=>{const t=e&&e.target;return !!(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName));};
const toast=t=>{try{G.toast(t);}catch(_){}};
const MOVEK=["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"];

/* ───────── 계단(OSM highway=steps) 격자 ───────── */
let STEPG=null;
function buildSteps(){STEPG=new Map();const R=(G.D&&G.D.r)||[];for(const r of R){if(r.t!=="steps"||!r.p)continue;
  for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];const x0=Math.floor(Math.min(a[0],b[0])/20)-1,x1=Math.floor(Math.max(a[0],b[0])/20)+1,z0=Math.floor(Math.min(a[1],b[1])/20)-1,z1=Math.floor(Math.max(a[1],b[1])/20)+1;
    for(let gx=x0;gx<=x1;gx++)for(let gz=z0;gz<=z1;gz++){const k=gx+","+gz;if(!STEPG.has(k))STEPG.set(k,[]);STEPG.get(k).push([a,b]);}}}}
function segD(px,pz,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L,0,1);return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t);}
function onSteps(x,z){try{if(window.LibStair&&LibStair.ready&&LibStair.inStair(x,z))return true;}catch(_){}if(!STEPG)return false;const l=STEPG.get(Math.floor(x/20)+","+Math.floor(z/20));if(!l)return false;for(const [a,b] of l)if(segD(x,z,a,b)<2.4)return true;return false;}

/* 잔디(OSM grass, meadow, pitch, garden) */
let GRASS=null;
function buildGrass(){GRASS=[];for(const a of (G.D&&G.D.a)||[]){if(!/^(grass|meadow|pitch|garden)$/.test(a.t)||!a.p||a.p.length<3)continue;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of a.p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}GRASS.push({p:a.p,bb:[x0,z0,x1,z1]});}}
function pipP(x,z,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function onGrass(x,z){if(!GRASS)return false;for(const g of GRASS){if(x<g.bb[0]||x>g.bb[2]||z<g.bb[1]||z>g.bb[3])continue;if(pipP(x,z,g.p)){// 잔디 안이라도 길 위면 괜찮다
      try{const n=G.nearestNode(x,z);if(n>=0&&Math.hypot(G.NODES[n][0]-x,G.NODES[n][1]-z)<2.5)return false;}catch(_){}return true;}}return false;}

/* ───────── 이동 도우미 ───────── */
const B=()=>G.D.bounds;
const inB=(x,z)=>{const b=B();return x>b[0]+2&&x<b[2]-2&&z>b[1]+2&&z<b[3]-2;};
// 충돌을 보며 (ex,ez)만큼 잘게 나눠 민다. 실제로 간 비율을 돌려준다
function push(ex,ez,noclip){const P=G.P,L=Math.hypot(ex,ez);if(L<1e-5)return 1;const n=Math.min(400,Math.ceil(L/0.8));let k=0;
  for(;k<n;k++){const nx=P.x+ex/n,nz=P.z+ez/n;if(!inB(nx,nz))break;
    if(!noclip&&(G.buildingAt(nx,nz)||window.EngineeringFalls?.crossesFace?.(P.x,P.z,nx,nz)))break;
    P.x=nx;P.z=nz;
  }return k/n;}
function camFwd(){const v=new THREE.Vector3();G.camera.getWorldDirection(v);const L=Math.hypot(v.x,v.z)||1;return [v.x/L,v.z/L];}
function inputDir(keysSrc,joySrc){const k=keysSrc;let ix=0,iz=0;if(k.w||k.arrowup)iz++;if(k.s||k.arrowdown)iz--;if(k.a||k.arrowleft)ix--;if(k.d||k.arrowright)ix++;
  if(joySrc&&joySrc.on){ix+=G.joy.x;iz-=G.joy.y;}if(!ix&&!iz)return null;const [fx,fz]=camFwd(),rx=-fz,rz=fx;let vx=fx*iz+rx*ix,vz=fz*iz+rz*ix;const L=Math.hypot(vx,vz)||1;return [vx/L,vz/L];}
const riding=()=>st.ride&&st.rideOk;

/* ───────── 매 프레임 (본체 playerStep 직후) ───────── */
function frame(rdt){if(!G||!G.P)return;const P=G.P,moving=G.speed>0;
  // 상태 정리
  const blocked=P.inside||P.riding||(G.SM&&G.SM.on)||!!(window.Taxi&&Taxi.riding&&Taxi.riding())||!!(window.Vehicles&&Vehicles.driving&&Vehicles.driving());
  if(blocked&&st.auto)setAuto(false,true);
  if(st.ride&&VEH[S.vehicle].share)shareTick(blocked);
  const stepsNow=!blocked&&onSteps(P.x,P.z),grassNow=!blocked&&!stepsNow&&st.ride&&onGrass(P.x,P.z);
  const ok=!blocked&&!stepsNow&&!grassNow;
  if(st.ride&&(stepsNow||grassNow)&&st.rideOk&&performance.now()-st.stepsMsg>6000){st.stepsMsg=performance.now();toast((stepsNow?"계단이에요. ":"잔디 위는 못 타요. ")+VEH[S.vehicle].name+"에서 내려 끌고 걸어요");}
  st.rideOk=ok;
  if(free.on&&!blocked&&moving)freeStep(rdt);
  else if(!blocked&&moving&&st.prev){
    const dx=P.x-st.prev[0],dz=P.z-st.prev[1],d=Math.hypot(dx,dz);const maxB=14*rdt*1.25+0.6;
    if(d>1e-4&&d<maxB){const h0=G.standingHeight(st.prev[0],st.prev[1]),h1=G.standingHeight(P.x,P.z),s=(h1-h0)/d,up=Math.max(0,s);
      let m=1;
      if(riding()){const V=VEH[S.vehicle]||VEH.share;const g=s>0?1/(1+V.up*s):1+Math.min(V.downMax,-s*V.down);m=V.mult*g*(1+4*up);
        // 탈것은 체력을 덜 쓴다: 본체가 깎은 몫을 대부분 돌려준다
        const run=!!G.keys.shift;const drain=up*d*0.35+d*0.006*(run?3:1);P.st=Math.min((window.Vitals?Vitals.stMax:100),P.st+drain*(V.share?0.95:0.75));m*=npcBump();}
      else if(S.slope&&up>0){m=(1+4*up)/(1+(stepsNow?1.6:2)*up);}
      m*=MV.mult||1;
      if(Math.abs(m-1)>0.01){let ex=dx*(m-1),ez=dz*(m-1);
        if(P.mt){const left=Math.hypot(P.mt[0]-P.x,P.mt[1]-P.z)-0.6,L=Math.hypot(ex,ez);if(m>1&&L>Math.max(0,left)){const f=Math.max(0,left)/(L||1);ex*=f;ez*=f;}}
        push(ex,ez,false);}}
    // 벽 미끄러지기: 키, 조이스틱으로 벽에 비스듬히 부딪혔을 때
    if(S.slide&&!P.mt){const v=inputDir(G.keys,G.joy);const exp=8*rdt;if(v&&d<exp*0.2)slide(v,exp*(riding()?VEH[S.vehicle].mult:1)*(MV.mult||1));}}
  // 키 상태를 본체에 넘김(다음 프레임에 반영)
  if(st.auto){if(G.joy.on||st.phys.s||st.phys.arrowdown)setAuto(false);else if(!free.on)G.keys.w=true;}
  if(st.runTo&&!P.mt)st.runTo=false;
  const want=(st.lock?!st.phys.shift:false)||st.sprint||st.joyRun||st.runTo||(st.lock===false&&!!st.phys.shift);
  const mine=st.lock||st.sprint||st.joyRun||st.runTo;
  if(mine){G.keys.shift=want;st.wrote=true;}else if(st.wrote){G.keys.shift=!!st.phys.shift;st.wrote=false;}
  vehicleMesh();ringStep();hudChip();
  st.prev=blocked?null:[P.x,P.z];}

function slide(v,len){const P=G.P;const b=G.buildingAt(P.x+v[0]*1.2,P.z+v[1]*1.2)||G.facing;if(!b||!b.p)return;
  let best=null,bd=1e9;for(let k=0,m=b.p.length-1;k<b.p.length;m=k++){const d=segD(P.x,P.z,b.p[m],b.p[k]);if(d<bd){bd=d;best=[b.p[m],b.p[k]];}}if(!best||bd>6)return;
  let tx=best[1][0]-best[0][0],tz=best[1][1]-best[0][1];const L=Math.hypot(tx,tz)||1;tx/=L;tz/=L;const pr=v[0]*tx+v[1]*tz;if(Math.abs(pr)<0.12)return;
  const f=push(tx*pr*len,tz*pr*len,false);if(f<0.5){push(v[0]*len*0.7,0,false);push(0,v[1]*len*0.7,false);}}

/* 총장: 비행, 벽 통과, 배율. 움직임 키는 본체에 안 넘기고 여기서 직접 */
function freeStep(rdt){const P=G.P;const v=inputDir(st.phys,st.myJoy);
  if(v){P.mt=null;P.route=[];P.mtB=null;if(st.auto)setAuto(false);}
  const dir=v||(st.auto?camFwd():null);
  if(dir){const run=((!!st.phys.shift)!==st.lock)||st.joyRun||st.runTo;const s=(run?14:8)*(free.fly?2.2:1)*(free.mult||1)*rdt;
    push(dir[0]*s,dir[1]*s,free.noclip||free.fly);P.yaw=Math.atan2(dir[0],dir[1]);}
  if(st.phys.pageup)free.alt=clamp(free.alt+40*rdt,2,400);if(st.phys.pagedown)free.alt=clamp(free.alt-40*rdt,0,400);}
function flyOffset(rdt){const P=G.P;let target=0;
  if(free.on&&free.fly&&!P.inside&&!P.riding){target=free.alt;const b=G.buildingAt(P.x,P.z);if(b&&b.top!=null)target=Math.max(target,b.top-G.hAt(P.x,P.z)+1.5);}
  st.curAlt+=(target-st.curAlt)*Math.min(1,rdt*4);if(Math.abs(st.curAlt)<0.02)st.curAlt=0;return st.curAlt;}
function hookRender(){const r=G.renderer;if(!r||r.__mvHook)return;r.__mvHook=1;const orig=r.render.bind(r);let lt=performance.now();
  r.render=function(sc,cam){const now=performance.now(),dt=Math.min(0.1,(now-lt)/1000);lt=now;const off=flyOffset(G.speed>0?dt:0);
    if(cam===G.camera)scooterPose();
    if(off&&cam===G.camera){G.P.obj.position.y+=off;cam.position.y+=off;}return orig(sc,cam);};}
// 킥보드, 자전거를 탈 때 언덕 자세: 앞뒤 바퀴 높이로 앞뒤 기울기, 노면(인도는 연석 위) 높이에 붙임. 내리면 바로 세운다(vehicle-pose.js)
function scooterPose(){const P=G.P,VP=window.VehPose;if(!VP||!P||!P.obj)return;const on=!!(st.vMesh&&st.vMesh.visible&&riding()&&!P.inside&&!P.riding&&!free.fly);
  if(on){VP.pose(P.obj,P.x,P.z,P.yaw,VP.SCOOTER);st.posed=true;}else if(st.posed){VP.reset(P.obj);st.posed=false;}}
function setFree(o){Object.assign(free,o||{});free.on=!!(free.noclip||free.fly||free.forceOwn);
  if(free.on){for(const k of MOVEK)G.keys[k]=false;if(G.joy.on){st.myJoy.on=true;G.joy.on=false;}}
  else{for(const k of MOVEK)G.keys[k]=!!st.phys[k];if(st.myJoy.on){G.joy.on=true;}st.myJoy.on=false;
    const P=G.P;if(!P.inside&&G.buildingAt(P.x,P.z)){const f=G.freeSpot(P.x,P.z,P.x+1,P.z);P.x=f[0];P.z=f[1];}}
  emit("free",{...free});}

/* ───────── 순간이동 (내 화면 안에서만. 서버에는 평소처럼 좌표만 간다) ───────── */
function tp(x,z,opt){opt=opt||{};const P=G.P;if(!isFinite(x)||!isFinite(z))return false;
  if(!opt.noHist){st.hist.push([P.x,P.z]);if(st.hist.length>30)st.hist.shift();}
  if(P.riding){P.riding=null;P.busDest=null;}if(P.inside){try{G.exitBuilding();}catch(_){P.inside=null;}}
  const b=G.D.bounds;x=clamp(x,b[0]+5,b[2]-5);z=clamp(z,b[1]+5,b[3]-5);
  let p=[x,z];if(!(free.on&&(free.noclip||free.fly))&&G.buildingAt(x,z)){p=G.freeSpot(x,z,x+1,z+1);}
  P.x=p[0];P.z=p[1];P.mt=null;P.route=[];P.mtB=opt.b||null;st.prev=null;if(st.auto)setAuto(false,true);
  if(opt.toast!==false)toast("✨ 순간이동"+(opt.label?": "+opt.label:""));emit("tp",P.x,P.z,opt);return true;}
function back(){const h=st.hist.pop();if(!h){toast("되돌아갈 위치가 없어요");return false;}return tp(h[0],h[1],{noHist:true,label:"이전 위치"});}

/* ───────── 탈것 ───────── */
const isPres=()=>{try{return !!(window.President&&President.on);}catch(_){return false;}};
const nightNow=()=>{try{const h=G.hourOf();return h>=22||h<4;}catch(_){return false;}};
const payMoney=n=>{if(!n)return;try{if(window.RPG&&RPG._&&RPG._.pay)RPG._.pay(-n);else G.P.pay-=n;}catch(_){G.P.pay-=n;}try{G.markSide&&G.markSide();}catch(_){}};
function balanceGate(o){try{const B=window.Balance;if(B&&typeof B.gate==="function"){const r=B.gate("scooter",o);if(r===false)return {ok:false,msg:"지금은 공유 킥보드를 탈 수 없어요"};if(r&&r.ok===false)return {ok:false,msg:r.msg||r.reason||"지금은 공유 킥보드를 탈 수 없어요"};}}catch(_){}return {ok:true};}
function shareStart(){const P=G.P;if(isPres()){st.share={t0:G.t,bill:G.t,fare:0,free:true};return true;}
  if(st.coolUntil&&G.t<st.coolUntil){toast(`🔋 공유 킥보드 충전 중, ${Math.ceil(st.coolUntil-G.t)}분 뒤에 탈 수 있어요`);return false;}
  const per=Math.round(SHARE.perMin*(nightNow()?SHARE.night:1));const need=SHARE.unlock+per;
  if(P.pay<Cheat.need(need)){toast(`관악페이가 모자라요, 잠금 해제 ${SHARE.unlock}원 + 1분 ${per}원`);return false;}
  const g=balanceGate({unlock:SHARE.unlock,perMin:per,battery:SHARE.battery,pay:P.pay});if(!g.ok){toast(g.msg);return false;}
  payMoney(SHARE.unlock);st.share={t0:G.t,bill:G.t,fare:SHARE.unlock,per};
  if(!S.helmet){S.helmet=true;save();try{G.cardOpen("🪖 헬멧 착용!","공유 킥보드 첫 탑승",`<p>안전 운행하세요. 헬멧을 꼭 쓰고, 사람 많은 길에서는 천천히. 사람과 부딪히면 속도가 줄어요.</p><p class="note">요금: 잠금 해제 ${SHARE.unlock}원 + 게임 1분당 ${SHARE.perMin}원 (밤 22~04시 할증 20%), 배터리 게임 ${SHARE.battery}분, 다 쓰면 ${SHARE.cool}분 충전, 건물 안, 계단, 잔디 위는 못 타요, <kbd>B</kbd>로 반납</p>`);G.act("헬멧 썼어요!",G.closeCard,true);}catch(_){}}
  else toast("🪖 헬멧 착용! 안전 운행하세요");return true;}
function shareEnd(why){const sh=st.share;st.share=null;if(!sh)return;const mins=Math.max(0,G.t-sh.t0);
  toast(`🛴 공유 킥보드 반납${why?" ("+why+")":""}, ${Math.round(mins)}분, ${sh.free?"👑 무료":sh.fare.toLocaleString()+"원"}`);}
function shareTick(blocked){const sh=st.share;if(!sh)return;
  if(blocked){st.ride=false;shareEnd(G.P.inside?"건물에 들어가서":"탈것을 바꿔서");syncBtns();return;}
  if(sh.free)return;
  while(G.t-sh.bill>=1){sh.bill+=1;const per=Math.round(SHARE.perMin*(nightNow()?SHARE.night:1));if(G.P.pay<Cheat.need(per)){st.ride=false;shareEnd("잔액 부족");syncBtns();return;}payMoney(per);sh.fare+=per;}
  if(G.t-sh.t0>=SHARE.battery){st.ride=false;st.coolUntil=G.t+SHARE.cool;shareEnd("배터리 바닥");toast(`🔋 배터리가 다 됐어요. ${SHARE.cool}분 충전 뒤에 다시 탈 수 있어요`);syncBtns();}}
function scooterState(){const sh=st.share,t=G?G.t:0;const pres=isPres();return {on:!!(st.ride&&VEH[S.vehicle].share),riding:riding()&&VEH[S.vehicle].share,president:pres,
  battery:sh?(sh.free?1:Math.max(0,1-(t-sh.t0)/SHARE.battery)):1,minsLeft:sh?(sh.free?Infinity:Math.max(0,SHARE.battery-(t-sh.t0))):SHARE.battery,fare:sh?sh.fare:0,
  cooldown:st.coolUntil&&t<st.coolUntil&&!pres?st.coolUntil-t:0,cost:{unlock:pres?0:SHARE.unlock,perMin:pres?0:Math.round(SHARE.perMin*(nightNow()?SHARE.night:1))},mult:VEH.share.mult};}
// 사람 NPC와 부딪히면 속도 줄이기
let bumpT=0;
function npcBump(){const P=G.P;let m=1;const fx=Math.sin(P.yaw),fz=Math.cos(P.yaw);for(const n of G.npcs){if(!n.vis)continue;const dx=n.x-P.x,dz=n.z-P.z;if(Math.abs(dx)>2.6||Math.abs(dz)>2.6)continue;const d=Math.hypot(dx,dz);if(d<2.4&&(dx*fx+dz*fz)>-0.3){m=0.3;
    if(performance.now()-bumpT>3000){bumpT=performance.now();try{G.say(n,["앗, 조심하세요!","킥보드는 천천히요!","깜짝이야!"][Math.floor(Math.random()*3)]);}catch(_){}toast("🛴 사람이 있어요. 천천히!");}break;}}return m;}
function setRide(v){const nv=v===undefined?!st.ride:!!v;if(nv===st.ride)return st.ride;if(nv&&G&&G.P.role==="cat"){toast("고양이는 킥보드를 못 타요. 냥.");return false;}
  const V=VEH[S.vehicle];
  if(nv){const P=G.P;if(P.inside||P.riding||(window.Taxi&&Taxi.riding&&Taxi.riding())||(window.Vehicles&&Vehicles.driving&&Vehicles.driving())){toast("밖에서 걸을 때만 탈 수 있어요");return false;}if(onSteps(P.x,P.z)||(V.share&&onGrass(P.x,P.z))){toast("계단, 잔디 위에서는 못 타요. 길로 나가 주세요");return false;}
    if(V.share&&!shareStart())return false;}
  else if(st.share)shareEnd();
  st.ride=nv;toast(nv?`${V.icon} ${V.name} 탑승 (B로 ${V.share?"반납":"내리기"})`:"걸어서 이동");try{window.__audio&&__audio.play(nv?"open":"close");}catch(_){}
  emit("ride",nv);syncBtns();return st.ride;}
function buildVehicle(kind){const T=THREE,g=new T.Group();g.name="mvVehicle";
  const dark=new T.MeshLambertMaterial({color:"#22272c"}),body=new T.MeshLambertMaterial({color:kind==="share"?"#7ed957":"#e9776b"}),metal=new T.MeshLambertMaterial({color:"#c9d3db"});
  const wheel=r=>{const m=new T.Mesh(new T.TorusGeometry(r,r*0.28,6,14),dark);m.rotation.y=Math.PI/2;return m;};
  if(kind==="share"){const deck=new T.Mesh(new T.BoxGeometry(0.22,0.06,0.95),body);deck.position.y=0.12;g.add(deck);
    const w1=wheel(0.11);w1.position.set(0,0.11,0.5);const w2=wheel(0.11);w2.position.set(0,0.11,-0.45);g.add(w1,w2);
    const stem=new T.Mesh(new T.CylinderGeometry(0.025,0.025,1.05,6),metal);stem.position.set(0,0.66,0.52);stem.rotation.x=-0.12;g.add(stem);
    const bar=new T.Mesh(new T.CylinderGeometry(0.02,0.02,0.5,6),dark);bar.rotation.z=Math.PI/2;bar.position.set(0,1.17,0.58);g.add(bar);}
  else{const w1=wheel(0.33);w1.position.set(0,0.33,0.55);const w2=wheel(0.33);w2.position.set(0,0.33,-0.55);g.add(w1,w2);
    const tube=(a,b,r)=>{const A=new T.Vector3(...a),Bv=new T.Vector3(...b),L=A.distanceTo(Bv);const m=new T.Mesh(new T.CylinderGeometry(r,r,L,6),body);m.position.copy(A).add(Bv).multiplyScalar(0.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),Bv.clone().sub(A).normalize());return m;};
    g.add(tube([0,0.33,-0.55],[0,0.85,-0.1],0.03),tube([0,0.85,-0.1],[0,0.9,0.45],0.03),tube([0,0.33,0.55],[0,0.95,0.48],0.03),tube([0,0.33,-0.55],[0,0.45,0.1],0.03),tube([0,0.45,0.1],[0,0.85,-0.1],0.03));
    const bar=new T.Mesh(new T.CylinderGeometry(0.02,0.02,0.55,6),dark);bar.rotation.z=Math.PI/2;bar.position.set(0,1.0,0.48);g.add(bar);
    const seat=new T.Mesh(new T.BoxGeometry(0.14,0.05,0.26),dark);seat.position.set(0,0.9,-0.12);g.add(seat);}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;}
function vehicleMesh(){const P=G.P;const show=riding()&&P.obj.visible!==false&&!free.fly;
  if(show&&(!st.vMesh||st.vKind!==S.vehicle)){if(st.vMesh)P.obj.remove(st.vMesh);st.vMesh=buildVehicle(S.vehicle);st.vKind=S.vehicle;P.obj.add(st.vMesh);}
  if(st.vMesh){if(st.vMesh.parent!==P.obj)P.obj.add(st.vMesh);st.vMesh.visible=show;const s=1/(P.obj.scale.x||1);st.vMesh.scale.setScalar(s);}}

/* ───────── 자동 달리기, 달리기 고정 ───────── */
function setAuto(v,quiet){const nv=v===undefined?!st.auto:!!v;if(nv===st.auto)return;
  if(nv&&G&&(G.P.inside||G.P.riding||(G.SM&&G.SM.on)))return;
  st.auto=nv;if(!nv&&G){G.keys.w=!!st.phys.w;}if(nv){try{if(window.QuestNav&&QuestNav.auto)QuestNav.stop(true);}catch(_){} if(G)G.P.mt=null;}
  if(!quiet)toast(nv?"⇡ 자동 달리기 (R, S로 멈춤, 시점을 돌려 방향 바꾸기)":"자동 달리기 멈춤");emit("autorun",nv);syncBtns();}
function setLock(v){st.lock=v===undefined?!st.lock:!!v;toast(st.lock?"🏃 달리기 고정 (CapsLock, Shift 두 번으로 풀기, Shift 누르면 걷기)":"달리기 고정 풀림");syncBtns();}

const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
function toggleFpv(v){if(!G||!G.setFpv)return false;if(G.SM&&G.SM.on){toast(L("부수기 모드에서는 1인칭을 쓸 수 없어요","First-person is disabled in smash mode"));return false;}
  const on=G.setFpv(v);return on;}
function onFpv(on){document.body.classList.toggle("fpv-on",!!on);
  let xh=$("mv-xh");if(on&&!xh){xh=document.createElement("div");xh.id="mv-xh";document.body.appendChild(xh);}if(xh)xh.hidden=!on;
  toast(on?L("👁️ 1인칭 시점 (C 키 또는 멀리 － 버튼으로 3인칭 복귀)","👁️ First-person view (Press C or zoom out － for 3rd-person)"):L("🎥 3인칭 시점","🎥 Third-person view"));
  try{window.__audio&&__audio.play(on?"open":"close");}catch(_){}
  emit("fpv",!!on);syncBtns();}

/* ───────── 입력 ───────── */
function onKeyDown(e){const k=(e.key||"").toLowerCase();if(typing(e))return;
  if(MOVEK.includes(k)||k==="shift"||k==="pageup"||k==="pagedown"){
    if(k==="shift"&&!e.repeat){const now=performance.now();if(S.dblRun&&now-st.lastTapShift<320){setLock();st.lastTapShift=0;}else st.lastTapShift=now;}
    if(k==="w"&&!e.repeat){const now=performance.now();if(st.auto){setAuto(false);}else if(S.dblRun&&now-st.lastTapW<300)st.sprint=true;st.lastTapW=now;}
    st.phys[k]=true;
    if(free.on&&(MOVEK.includes(k)||k==="pageup"||k==="pagedown")){e.stopPropagation();if(k.startsWith("page"))e.preventDefault();}
    return;}
  if(e.key==="CapsLock"){setLock();return;}
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||!G)return;
  if((window.GameMenu&&GameMenu.isOpen)||$("gm-pause")||$("gm-title"))return;
  if(k==="r"&&!(G.SM&&G.SM.on)){setAuto();}
  else if(k==="b"&&!(G.SM&&G.SM.on)){setRide();}
  else if((k==="c"||e.key==="ㅊ")&&!(G.SM&&G.SM.on)&&!document.body.classList.contains("tour-photo")&&!(window.Tour&&Tour.PH&&Tour.PH.on)){toggleFpv();}}
function onKeyUp(e){const k=(e.key||"").toLowerCase();if(k in st.phys||MOVEK.includes(k)||k==="shift"){st.phys[k]=false;if(k==="w")st.sprint=false;
  if(free.on&&MOVEK.includes(k))e.stopPropagation();}}
addEventListener("keydown",onKeyDown,true);addEventListener("keyup",onKeyUp,true);
addEventListener("blur",()=>{for(const k in st.phys)st.phys[k]=false;st.sprint=false;});

function wireCanvas(){const cv=G.renderer&&G.renderer.domElement;if(!cv)return;let down=null,lp=null;
  cv.addEventListener("pointerdown",e=>{down={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId,m:0};clearTimeout(lp);
    if(e.pointerType!=="mouse")lp=setTimeout(()=>{if(down&&down.m<10&&S.tapRun)down.long=true;},450);});
  cv.addEventListener("pointermove",e=>{if(down&&e.pointerId===down.id)down.m+=Math.abs(e.movementX||0)+Math.abs(e.movementY||0);});
  cv.addEventListener("pointerup",e=>{clearTimeout(lp);if(!down||e.pointerId!==down.id)return;const d=down;down=null;
    const moved=Math.hypot(e.clientX-d.x,e.clientY-d.y);if(moved>8||d.m>12)return;
    if(st.auto)setAuto(false);
    if(d.long)setTimeout(()=>{if(G.P.mt){st.runTo=true;toast("목적지까지 달려가요");}},30);});
  cv.addEventListener("dblclick",()=>{if(!S.tapRun)return;setTimeout(()=>{if(G.P.mt){st.runTo=true;}},30);});}
// 조이스틱: 크기, 데드존, 끝까지 밀면 달리기. 본체 핸들러 뒤에 다시 계산한다
function wireJoy(){const J=$("joy"),K=$("knob");if(!J)return;applyJoy();
  const set=e=>{const r=J.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=(e.clientX-cx)/(r.width/2),dy=(e.clientY-cy)/(r.height/2);const L=Math.hypot(dx,dy);if(L>1){dx/=L;dy/=L;}
    const m=Math.min(1,L),dz=S.joyDead;const j=G.joy;if(m<dz){j.x=0;j.y=0;}else{const k=(m-dz)/(1-dz)/(m||1);j.x=dx*k;j.y=dy*k;}
    const rad=r.width/2-27;K.style.transform=`translate(${dx*rad}px,${dy*rad}px)`;st.joyRun=S.joyRun&&L>=0.93;};
  J.addEventListener("pointerdown",e=>{set(e);if(st.auto)setAuto(false);if(free.on){st.myJoy.on=true;G.joy.on=false;}});
  J.addEventListener("pointermove",e=>{if(G.joy.on||st.myJoy.on)set(e);if(free.on&&G.joy.on){st.myJoy.on=true;G.joy.on=false;}});
  const end=()=>{st.joyRun=false;st.myJoy.on=false;};J.addEventListener("pointerup",end);J.addEventListener("pointercancel",end);}
function applyJoy(){const J=$("joy");if(!J)return;const s=Math.round(124*(S.joySize||1));J.style.width=J.style.height=s+"px";J.style.opacity="";}

/* ───────── 큰 지도: 누른 지점 기록(빈 곳 웨이포인트, 이동 수단 창은 quest-nav.js 몫) → Move.lastPick, 'mappick' 이벤트 ───────── */
function wrapG(){const bAt=G.buildingAt;if(!bAt.__mv){const f=function(x,z,pad){st.lastQ={x,z,pad,t:performance.now()};return bAt.apply(this,arguments);};f.__mv=1;G.buildingAt=f;}
  const wTo=G.walkTo;if(!wTo.__mv){const f=function(x,z,b){if(st.intercept){const fn=st.intercept;st.intercept=null;try{return fn(x,z,b);}catch(e){console.warn(e);}return;}return wTo.apply(this,arguments);};f.__mv=1;G.walkTo=f;}}
document.addEventListener("pointerup",e=>{if(!G||!e.target||e.target.id!=="ui-mapc")return;const q=st.lastQ;if(!q||q.pad!==2||performance.now()-q.t>80)return;
  st.lastPick={x:q.x,z:q.z};const pk=$("ui-pick");if(!pk)return;
  setTimeout(()=>{   emit("mappick",q.x,q.z,pk);},0);});

/* ───────── 목적지 링 ───────── */
function ringStep(){const P=G.P;if(!st.ring){const T=THREE;const m=new T.Mesh(new T.RingGeometry(1.1,1.6,28),new T.MeshBasicMaterial({color:"#f3ecd9",transparent:true,opacity:0.8,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.renderOrder=4;m.visible=false;G.scene.add(m);st.ring=m;}
  let show=false;if(S.marker&&P.mt&&!P.inside&&!P.riding&&!(window.QuestNav&&QuestNav.auto)){const t=P.route&&P.route.length?P.route[P.route.length-1]:P.mt;if(t){show=true;const s=1+0.15*Math.sin(performance.now()/180);st.ring.position.set(t[0],G.standingHeight(t[0],t[1])+0.15,t[1]);st.ring.scale.setScalar(s);st.ring.material.color.set(st.runTo?"#f0b33a":"#f3ecd9");}}
  st.ring.visible=show;}

/* ───────── 화면: 상태 칩, 휴대폰 버튼, 설정 ───────── */
function css(){if($("mv-css"))return;const s=document.createElement("style");s.id="mv-css";s.textContent=`
#mv-chip{position:fixed;left:max(64px,calc(env(safe-area-inset-left,0px) + 64px));bottom:calc(218px + env(safe-area-inset-bottom,0px));z-index:3;display:flex;flex-wrap:wrap;gap:5px;max-width:46vw;pointer-events:none}
#mv-chip span{background:#1b2733cc;color:#f3ecd9;border:1px solid #ffffff30;border-radius:999px;padding:3px 10px;font-size:12px;white-space:nowrap}
#mv-btns{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(140px + env(safe-area-inset-bottom,0px));display:none;flex-direction:column;gap:8px;z-index:3}
body.touch #mv-btns{display:flex}
#mv-btns button{width:48px;height:48px;border-radius:50%;font-size:21px;padding:0;background:#1b2733b3;color:#f3ecd9;border:1px solid #ffffff40;box-shadow:0 4px 12px #0005}
#mv-btns button.on,#fpvBtn.on{background:var(--amber,#f0b33a);color:#1b2733}
#mv-xh{position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#fff9;border:1px solid #1b273399;pointer-events:none;z-index:2;box-shadow:0 0 6px #0006}
body.smash #mv-btns,body.smash #mv-chip,body.smash #mv-xh,body.ui-typing #mv-btns,body.ui-clean #mv-chip,body.ui-clean #mv-xh{display:none!important}
body.ui-clean #mv-btns button{opacity:.55}
.mv-set label{display:flex;align-items:center;gap:8px;margin:5px 0}
.mv-set .seg{display:inline-flex;gap:4px}.mv-set .seg button.on{background:var(--amber,#f0b33a);color:#1b2733}
.mv-set dl{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;margin:6px 0;font-size:12.5px}.mv-set dt{white-space:nowrap}
@media (max-width:760px){#mv-chip{left:76px;bottom:calc(166px + env(safe-area-inset-bottom,0px))}}`;document.head.appendChild(s);}
function buildUI(){css();
  const chip=document.createElement("div");chip.id="mv-chip";chip.setAttribute("aria-live","polite");document.body.appendChild(chip);
  const bt=document.createElement("div");bt.id="mv-btns";bt.innerHTML=`<button type="button" id="mv-fpv" aria-label="${E(L("1인칭 시점","First-person view"))}">👁️</button><button type="button" id="mv-ride" aria-label="탈것 타기">🛴</button><button type="button" id="mv-auto" aria-label="자동 달리기">⇡</button>`;document.body.appendChild(bt);
  $("mv-fpv").onclick=()=>toggleFpv();$("mv-ride").onclick=()=>setRide();$("mv-auto").onclick=()=>setAuto();
  const add=()=>{const btns=document.querySelector("#hud .btns");if(!btns){setTimeout(add,400);return;}
    if(!$("fpvBtn")){const fb=document.createElement("button");fb.type="button";fb.id="fpvBtn";fb.textContent="👁️ "+L("1인칭","1st-Person");fb.title=L("1인칭 / 3인칭 시점 전환 (C 키 또는 끝까지 확대)","Toggle 1st / 3rd person view (C key or zoom all the way in)");fb.onclick=()=>toggleFpv();
      const zo=$("zout");if(zo&&zo.parentElement===btns)btns.insertBefore(fb,zo.nextSibling);else btns.appendChild(fb);}
    if(!$("mvSetBtn")){const b=document.createElement("button");b.type="button";b.id="mvSetBtn";b.textContent="이동";b.title="이동 편의 설정 (탈것 B, 자동 달리기 R, 달리기 고정 CapsLock)";b.onclick=openSettings;btns.appendChild(b);}
    syncBtns();};add();
  try{window.HUD&&HUD.register("fpv",{icon:"👁️",name:L("1인칭 시점","1st-Person View"),fn:()=>toggleFpv(),title:L("1인칭 / 3인칭 시점 전환 (C)","Toggle 1st / 3rd person view (C)"),top:true});}catch(_){}
  syncBtns();}
let chipKey="";
function hudChip(){const c=$("mv-chip");if(!c)return;const a=[];if(G&&G.fpv)a.push("👁️ "+L("1인칭","1st-Person"));if(st.ride){const V=VEH[S.vehicle];let t=st.rideOk?`${V.icon} ${V.name}`:`${V.icon} 내려서 끄는 중`;if(V.share&&st.share){const ss=scooterState();t+=ss.president?", 👑 무료":`, 🔋${Math.round(ss.battery*100)}%, ${ss.fare.toLocaleString()}원${nightNow()?" 🌙":""}`;}a.push(t);}
  else{const ss=G?scooterState():null;if(ss&&ss.cooldown>0)a.push(`🔋 킥보드 충전 ${Math.ceil(ss.cooldown)}분`);}if(st.auto)a.push("⇡ 자동 달리기");if(st.lock)a.push("🏃 달리기 고정");
  if(free.fly)a.push(`🕊️ 비행 ${Math.round(free.alt)}m`);else if(free.noclip)a.push("👻 벽 통과");if((free.on?free.mult:MV.mult)>1)a.push(`⚡ ×${free.on?free.mult:MV.mult}`);
  const k=a.join("|");if(k===chipKey)return;chipKey=k;c.innerHTML=a.map(x=>`<span>${E(x)}</span>`).join("");}
function syncBtns(){const r=$("mv-ride"),a=$("mv-auto"),f=$("mv-fpv"),fb=$("fpvBtn"),on=!!(G&&G.fpv);
  if(r){r.classList.toggle("on",st.ride);r.textContent=VEH[S.vehicle].icon;}if(a)a.classList.toggle("on",st.auto);
  if(f)f.classList.toggle("on",on);if(fb)fb.classList.toggle("on",on);}
function set(k,v){S[k]=v;save();if(k==="joySize"||k==="joyDead")applyJoy();syncBtns();emit("set",k,v);}
function openSettings(){if(!G)return;const seg=(k,opts)=>`<span class="seg">${opts.map(([v,l])=>`<button type="button" data-k="${k}" data-v="${v}" class="${String(S[k])===String(v)?"on":""}">${E(l)}</button>`).join("")}</span>`;
  const chk=(k,l)=>`<label><input type="checkbox" data-k="${k}" ${S[k]?"checked":""}> ${E(l)}</label>`;
  G.cardOpen("이동 편의","탈것, 달리기, 조이스틱",`<div class="mv-set">
   <dl><dt><kbd>C</kbd> 👁️</dt><dd>${E(L("1인칭 / 3인칭 시점 전환 (마우스 휠이나 ＋로 끝까지 확대해도 1인칭)","Toggle 1st / 3rd person view (or zoom all the way in with wheel / ＋)"))}</dd>
   <dt><kbd>B</kbd> 🛴</dt><dd>공유 킥보드 타기, 반납 (건물 안, 셔틀, 계단, 잔디에서는 못 탐)</dd><dt><kbd>R</kbd> ⇡</dt><dd>자동 달리기, 시점을 돌려 방향, <kbd>S</kbd>로 멈춤</dd>
   <dt><kbd>CapsLock</kbd></dt><dd>달리기 고정 (Shift 두 번 톡톡도 됨, 고정 중 Shift는 걷기)</dd><dt><kbd>W</kbd><kbd>W</kbd></dt><dd>두 번 톡톡 누르고 있으면 달리기</dd>
   <dt>더블클릭</dt><dd>그 지점까지 달려가기 (휴대폰은 길게 누르기)</dd><dt><kbd>M</kbd> 지도</dt><dd>빈 곳을 눌러도 '여기로 걷기'</dd></dl>
   <div style="margin:6px 0"><button type="button" id="mv-fpv-tog" class="${G.fpv?"on":""}">👁️ ${E(G.fpv?L("지금: 1인칭 시점 (누르면 3인칭)","Current: 1st-Person (tap for 3rd-Person)"):L("1인칭 시점 켜기","Turn on 1st-Person View"))}</button></div>
   <div>탈것 ${seg("vehicle",[["share","🛴 공유 킥보드 ×3 (유료)"],["bike","🚲 내 자전거 ×2.8 (무료)"]])}</div>
   <p class="note">공유 킥보드: 잠금 해제 ${SHARE.unlock}원 + 게임 1분당 ${SHARE.perMin}원(밤 22~04시 할증 20%), 배터리 게임 ${SHARE.battery}분, 다 쓰면 ${SHARE.cool}분 충전. 잔디, 계단, 건물 안은 못 타고, 사람과 부딪히면 느려져요. 총장은 무료, 무제한. 자전거는 공짜지만 오르막이 힘든 대신 내리막에서 아주 빨라요.</p>
   ${chk("slope","오르막, 계단 보정 (덜 느려짐)")}${chk("slide","벽에 비스듬히 부딪히면 벽 따라 미끄러지기")}${chk("dblRun","두 번 톡톡 달리기 (W, Shift)")}${chk("tapRun","더블클릭, 길게 누르기로 달려가기")}${chk("marker","목적지 링 표시")}
   <h4 style="margin:8px 0 2px">휴대폰 조이스틱</h4>
   <div>크기 ${seg("joySize",[[0.85,"작게"],[1,"보통"],[1.2,"크게"],[1.4,"아주 크게"]])}</div>
   <div style="margin-top:4px">데드존 ${seg("joyDead",[[0.06,"민감"],[0.12,"보통"],[0.22,"둔하게"]])}</div>
   ${chk("joyRun","조이스틱을 끝까지 밀면 달리기")}
   <h4 style="margin:8px 0 2px">고급</h4>${chk("debug","디버그 모드 (역할 고르기에 '총장 (디버그)' 보이기)")}</div>`);
  const cb=$("cbody");const ft=cb.querySelector("#mv-fpv-tog");if(ft)ft.onclick=()=>{toggleFpv();openSettings();};
  cb.querySelectorAll("button[data-k]").forEach(b=>b.onclick=()=>{const k=b.dataset.k,v=b.dataset.v;set(k,isNaN(+v)?v:+v);openSettings();});
  cb.querySelectorAll("input[data-k]").forEach(i=>i.onchange=()=>set(i.dataset.k,i.checked));
  G.act("닫기",G.closeCard,true);}

/* ───────── 훅 연결 (tour.js와 같은 방식으로 window.RPG를 감싼다) ───────── */
const MINE={frame(rdt){try{frame(rdt);}catch(e){console.warn("Move frame",e);}}};
const prevD=Object.getOwnPropertyDescriptor(window,"RPG");let baseVal=window.RPG||{};
const getBase=()=>prevD&&prevD.get?prevD.get():baseVal;
function compose(k){const b=getBase()[k];const mine=MINE[k];if(!mine)return b;
  return function(...a){let r;if(b){try{r=b(...a);}catch(e){console.warn("RPG "+k,e);}}let r2;try{r2=mine(...a);}catch(e){console.warn("Move "+k,e);}return r!==undefined?r:r2;};}
const px=new Proxy({},{get(t,k){return k in MINE?compose(k):getBase()[k];},set(t,k,v){getBase()[k]=v;return true;},has(t,k){return k in MINE||k in getBase();}});
try{Object.defineProperty(window,"RPG",{configurable:true,get(){return px;},set(v){if(prevD&&prevD.set)prevD.set(v);else baseVal=v||{};}});}catch(e){window.RPG=px;}

function init(g){G=g;buildSteps();buildGrass();wrapG();hookRender();wireCanvas();wireJoy();buildUI();
  try{if(window.QuestNav&&QuestNav.on)QuestNav.on("auto",()=>{if(st.auto)setAuto(false,true);});}catch(_){}}
const wait=setInterval(()=>{const g=window.__g;if(g&&g.P&&g.camera&&g.D&&g.renderer&&window.THREE){clearInterval(wait);init(g);}},200);

function walkTo(x,z,opt){opt=opt||{};if(!G)return false;const P=G.P;if(P.riding){toast("셔틀, 택시에서 내린 뒤에 걸어요");return false;}if(P.inside)G.exitBuilding();
  const b=opt.b!==undefined?opt.b:G.buildingAt(x,z,6);let tx=x,tz=z;if(b&&b.door!=null&&G.NODES[b.door]&&opt.door!==false){tx=G.NODES[b.door][0];tz=G.NODES[b.door][1];}
  if(window.Vehicles?.driving()){window.QuestNav?.trackPoint(tx,tz,opt.label||b?.label,{inside:b});return true;}
  if(st.auto)setAuto(false,true);G.walkTo(tx,tz,b||null);st.runTo=!!opt.run;if(opt.label)toast((opt.run?"🏃 ":"🚶 ")+opt.label+(opt.run?"까지 달려가요":"(으)로 걸어가요"));return true;}
Object.assign(MV,{scooter:v=>setRide(v===undefined?undefined:!!v),scooterState:()=>G?scooterState():null,SHARE,walkTo,set,ride:setRide,autorun:setAuto,runLock:setLock,fpv:toggleFpv,onFpv,tp,back,get hist(){return st.hist;},setFree,onSteps,openSettings,VEH,
  interceptNextWalk(fn){st.intercept=fn;setTimeout(()=>{if(st.intercept===fn)st.intercept=null;},500);},
  get lastPick(){return st.lastPick;},state:()=>({fpv:!!(G&&G.fpv),ride:st.ride,rideOk:st.rideOk,auto:st.auto,lock:st.lock,runTo:st.runTo,free:{...free},mult:MV.mult,alt:st.curAlt,steps:G?onSteps(G.P.x,G.P.z):false})});
window.Move=MV;
})();
