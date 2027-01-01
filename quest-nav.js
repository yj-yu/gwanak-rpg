/* 퀘스트 추적, 길안내와 자동 이동. 조작법과 모듈 구조는 project/memory/gwanak-quest-nav.md 참고.
   ── 다른 모듈이 목표를 넣는 법 (API) ──
   window.QuestNav = {
     register(fn, name?) → unregister()   // fn(G) 는 1초마다 불리며 목표 배열을 돌려준다(예외는 무시)
     list()      → 정규화된 목표 배열(점수 순)   current() → 추적 중 목표(없으면 null)
     track(id)   추적 전환 (null/없으면 추천 목표)  toggleTrack(id) 같은 목표 다시 누르면 해제  untrack()
     autoTo(id?, {bus:true|false}?)  자동 이동 시작(기본: 추적 중 목표)   stop()  자동 이동 멈춤
     trackPoint(x, z, title, opts?) → id   지도 한 점을 임시 목표로(opts: kind, sub, inside:건물)
     recommend() → 추천 목표 최대 3개 [{item, why}]
     go(id, 'walk'|'bus'|'taxi'|'tp'|'auto')  한 번에 출발   modes(id?) → {walk, bus, taxi:{min,fare}, tp, free}
     waypoint(x, z, append?) → id   waypoints()   clearWaypoints()   teleport(id)(총장)
     on(event, fn)  'track' | 'arrive' | 'auto' | 'cancel' | 'done'
     settings, set(key, value), refresh(), path()(테스트용: 현재 경로 정보)
   }
   provider가 돌려주는 목표 하나:
     { id:"rpg:boss:1",            // 판 안에서 변하지 않는 문자열(필수)
       title:"⚔️ 보스: 조교",       // 추적기 제목
       sub:"301동 지하",            // 한 줄 설명(선택)
       kind:"main"|"class"|"side"|"tour"|"event"|"daily",
       // 위치는 셋 중 하나
       place:"301동" | "중앙도서관" | "자하연",   // 동 번호, 건물 이름, __net.place 가 아는 장소 이름
       b: G.B[...],                               // 또는 건물 객체(입구 = G.NODES[b.door])
       x: 120, z: -40,                            // 또는 미터 좌표(x 동쪽, z 남쪽)
       inside:true,                // 건물 안이 목표면 true(입구까지 안내 후 'E로 들어가기')
       priority:60,                // 클수록 먼저(기본: kind별). 1000 이상이면 '긴급'
       until: Date.now()+600000,   // 실제 시각(ms) 마감(선택) → 시간 제한 추천
       startsIn: 12,               // 시작까지 게임 분(선택, 수업 등)
       reward: 30,                 // 보상 크기 0~100 대략(선택) → 보상 추천
       r: 12,                      // 도착 반경 m(선택)
       done:false }                // true면 목록에서 뺀다
   예) QuestNav.register(G => (myQuests.filter(q=>!q.done).map(q => ({id:"my:"+q.id, title:q.name, kind:"side", place:q.where}))), "내 모듈");
   P.quests 에 {target:건물|{c:[x,z],top,label}, title, kind} 로 넣는 기존 방식도 그대로 자동 인식된다.
*/
(()=>{"use strict";
const KEY="gwanak.nav.v1";
const DEF={trail:true,marker:true,edge:true,mini:true,run:true,autoNext:true,bus:true,autoEnter:false,fold:null,track:null,manualOff:false};
let S=Object.assign({},DEF);try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||"{}")||{});}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0");};
const distTxt=d=>d<1000?Math.max(1,Math.round(d/5)*5)+"m":(d/1000).toFixed(1)+"km";
const WALK=80,RUN=125; // 1배에서 게임 1분에 걷기 80m, 뛰기(언덕 감안) 약 125m
const walkPerMinute=()=>(S.run?RUN:WALK)/G.clockRate;
const KIND={
  class:{n:"수업",ic:"🎓",col:"#ffd36b",pri:120},
  main:{n:"메인",ic:"📖",col:"#f0b33a",pri:90},
  event:{n:"이벤트",ic:"⚡",col:"#ff7ab6",pri:80},
  side:{n:"부탁",ic:"❗",col:"#5ec2b0",pri:60},
  daily:{n:"일일",ic:"📌",col:"#8fd3ff",pri:50},
  tour:{n:"여행",ic:"📸",col:"#e9776b",pri:40}};
// P.quests 의 kind/type → 우리 분류
const QK={story:"main",legend:"event",boss:"event",sem:"event",board:"daily",tour:"tour",hike:"tour",link:"side",fix:"side",meet:"class",deliver:"side",cat:"side",food:"side"};

let G=null;const providers=[];const listeners={};
const emit=(ev,...a)=>{for(const f of listeners[ev]||[])try{f(...a);}catch(e){console.warn("QuestNav",ev,e);}};
let items=[],byId=new Map(),lastList=0;
let trackedId=null,lastTitle="";const arrived=new Set(),arriveShown=new Set(),alerted=new Set(),customs=new Map();
let auto=null,path=null,lastAttempt=null,busPlan=null,busT=0;
const driving=()=>!!window.Vehicles?.riding();
const inTaxi=()=>!!window.Taxi?.riding();
const L=window.I18N?.L||((ko)=>ko);
const noRoad=L("연결된 차도를 찾을 수 없어요","No connected road route");
const roadArrival=L("차도 도착, 하차 후 목적지까지 도보","Road approach reached, continue on foot");
const roadRoute=L("차도 경로 {s}","Driving route {s}");
const roadDirections=L("차량 길안내","Driving directions");
const sfx=n=>{try{window.__audio&&__audio.play&&__audio.play(n);}catch(_){}};
const toastT=new Map();const toast=(m,gap)=>{const now=performance.now(),k=String(m);if(now-(toastT.get(k)||-1e9)<(gap||4000))return;toastT.set(k,now);if(toastT.size>60)for(const [x,t] of toastT)if(now-t>120000)toastT.delete(x);try{G.toast(m);}catch(_){}}; // 같은 알림은 일정 시간 안에 한 번만(BUG-020)
const isB=o=>!!(o&&Array.isArray(o.p)&&o.c&&o.door!=null);

/* ───────── 장소 이름 → 좌표 ───────── */
const placeCache=new Map();
function resolvePlace(name){if(!name)return null;name=String(name).trim();if(placeCache.has(name))return placeCache.get(name);let r=null;
  try{const m=name.match(/^(\d+(?:-\d+)?)\s*동?$/);if(m&&G.BYDONG&&G.BYDONG.get(m[1])){const b=G.BYDONG.get(m[1]);r={x:b.c[0],z:b.c[1],b};}}catch(_){}
  if(!r)try{const b=G.B.find(b=>b.label&&(b.label===name||b.name===name))||G.B.find(b=>b.label&&b.label.replace(/\s/g,"").includes(name.replace(/\s/g,"")));if(b)r={x:b.c[0],z:b.c[1],b};}catch(_){}
  if(!r)try{if(window.__net&&__net.place){const p=__net.place(name);if(p)r={x:p[0],z:p[1],b:null};}}catch(_){}
  if(!r)try{const p=G.poiBy(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")));if(p)r={x:p.c[0],z:p.c[1],b:null};}catch(_){}
  if(r)placeCache.set(name,r);return r;}

/* ───────── 기본 목표 모으기 (다른 전역은 읽기만) ───────── */
function coreProvider(){const out=[],P=G.P,nowM=G.t%1440,h=G.hourOf();
  // 다음 수업
  const nc=(P.classes||[]).find(c=>c.st==="todo"&&h<c.h+0.5&&c.b);
  if(nc){const si=Math.round(nc.h*60-nowM);
    out.push({id:"class:"+nc.name+":"+nc.h,title:nc.name,sub:(si>0?`${si}분 뒤 시작`:"수업 중, 지금 들어가면 출석")+", "+(nc.room||nc.b.label),kind:"class",b:nc.b,inside:true,
      priority:si<=10?1000+(10-si):120-Math.min(60,si/6),startsIn:si,reward:35,match:[fmt(nc.h*60)+" "+nc.name]});}
  // P.quests: 기본 부탁 + RPG, 여행, 도시전설, 의뢰 등 모든 모듈이 넣는 퀘스트
  for(const q of P.quests||[]){if(!q||q.done)continue;const k=q.kind||q.type;const kind=QK[k]||(q.rpg?"main":"side");let o=null;const tg=q.target;
    const base={title:q.title,sub:q.from&&q.from.name?q.from.name:"",kind,match:[q.title]};
    if(q.type==="cat"){const c=(G.CATS||[]).find(c=>c.name===q.target);if(!c)continue;o={...base,x:c.x,z:c.z,moving:true,r:8,sub:base.sub+", 고양이는 돌아다녀요"};}
    else if(isB(tg))o={...base,b:tg,inside:q.type==="deliver"||q.type==="food"||kind==="class"||!!q.rpg};
    else if(tg&&tg.c){const lost=tg.top===-999;if(lost&&!tg.label)continue;const c=tg.c;o={...base,x:c[0],z:c[1],r:tg.r?Math.max(8,Math.min(40,tg.r)):10};
      // 말 걸기 목표처럼 좌표가 getter(움직이는 NPC)면 따라가고, 그 NPC가 근처에 없어 좌표가 내 위치로 대신 채워졌으면 도착으로 치지 않는다(BUG-020)
      if(Object.getOwnPropertyDescriptor(tg,"c")&&Object.getOwnPropertyDescriptor(tg,"c").get)o.moving=true;if(lost){o.noArrive=true;o.sub=(o.sub?o.sub+", ":"")+"지금 근처에 없어요";}}
    else continue;
    const tl=isB(tg)?tg.i:tg&&tg.c?(tg.label?"@"+tg.label:Math.round(tg.c[0])+","+Math.round(tg.c[1])):q.target; // 좌표가 움직여도 id가 바뀌지 않게 이름 우선(BUG-020)
    o.id="pq:"+(q.uid||k+":"+(q.lm||q.boss||tl)+":"+String(q.title||"").replace(/[\d/()\s]+/g,""));
    if(Array.isArray(q.reward))o.reward=Math.min(100,q.reward[0]*10+q.reward[1]/400);else if(kind==="main")o.reward=40;else if(k==="boss")o.reward=60;
    out.push(o);}
  // 공동 보스, 번개 모임
  const N=window.__net;if(N&&N.place){let B=null,M=null;try{B=N.boss;M=N.meetup;}catch(_){}
    try{if(B&&B.hp>0&&B.spot){const p=N.place(B.spot);if(p)out.push({id:"net:boss:"+(B.id||B.spot),title:"⚔️ 공동 보스 "+(B.name||""),sub:B.spot+", 다 같이 F로 공격",kind:"event",x:p[0],z:p[1],r:35,until:B.until,priority:260,reward:70});}}catch(_){}
    try{if(M&&!M.done&&M.spot){const p=N.place(M.spot);if(p)out.push({id:"net:meet:"+M.spot+":"+(M.until||""),title:"⚡ 번개 모임",sub:M.spot+", 40m 안에 모이기",kind:"event",x:p[0],z:p[1],r:30,until:M.until,priority:240,reward:50});}}catch(_){}}
  // 점심 / 잠
  const near=(L)=>{let best=null,bd=1e9;for(const b of L||[]){if(b.collapsed)continue;const d=Math.hypot(b.c[0]-P.x,b.c[1]-P.z);if(d<bd){bd=d;best=b;}}return best;};
  if(h>=11.5&&h<14&&!(P.ateMeal&&P.ateMeal["점심"])){const f=near(G.FOODS);if(f)out.push({id:"daily:lunch",title:"점심 먹기",sub:`${f.label}, 14:00까지, 체력 회복`,kind:"daily",b:f,inside:true,priority:55+(h>13.3?40:0),reward:20});}
  if(h>=21||h<2){const d=near(G.DORMS);if(d)out.push({id:"daily:sleep",title:"관악사에서 자기",sub:`${d.label}, 체력 회복, 다음 날로`,kind:"daily",b:d,inside:true,priority:45+(h>=23||h<2?40:0),reward:15});}
  // 가까운 여행 명소(진행 중인 코스가 없을 때만, 추천용)
  const T=window.Tour;if(T&&T.LM&&T.POS&&!(P.quests||[]).some(q=>!q.done&&q.kind==="tour")){let best=null,bd=1e9;const st=(T.S&&T.S.stamps)||{};
    for(const L of T.LM){const q=T.POS[L.id];if(!q||!q.c||st[L.id])continue;const d=Math.hypot(q.c[0]-P.x,q.c[1]-P.z);if(d<bd){bd=d;best=L;}}
    if(best){const q=T.POS[best.id];out.push({id:"tour:lm:"+best.id,title:"📸 명소 스탬프: "+best.name,sub:"가까운 미방문 명소",kind:"tour",x:q.c[0],z:q.c[1],r:Math.max(10,Math.min(30,q.r||12)),priority:20,reward:15});}}
  for(const c of customs.values())out.push(c);
  return out;}

/* ───────── 정규화, 점수 ───────── */
function norm(raw,src){if(!raw||raw.done||!raw.id)return null;let b=isB(raw.b)?raw.b:isB(raw.inside)?raw.inside:null,x=raw.x,z=raw.z;
  if(b){x=b.c[0];z=b.c[1];}
  else if(typeof x!=="number"||typeof z!=="number"){const r=resolvePlace(raw.place);if(!r)return null;x=r.x;z=r.z;if(r.b){b=r.b;}}
  if(!isFinite(x)||!isFinite(z))return null;
  const kind=KIND[raw.kind]?raw.kind:"side",K=KIND[kind];
  let gx=x,gz=z;if(b&&G.NODES[b.door]){gx=G.NODES[b.door][0];gz=G.NODES[b.door][1];}
  const gy=G.standingHeight(x,z);const top=typeof raw.y==="number"?raw.y:b?Math.max(b.top||gy+12,gy+6)+4:gy+4;
  return {id:String(raw.id),title:String(raw.title||"목표"),sub:raw.sub||"",kind,icon:raw.icon||K.ic,col:raw.col||K.col,x,z,b,inside:!!(b&&(raw.inside!==false)),gx,gz,gy,top,
    priority:typeof raw.priority==="number"?raw.priority:K.pri,until:raw.until||0,startsIn:raw.startsIn,reward:raw.reward||0,moving:!!raw.moving,noArrive:!!raw.noArrive,r:raw.r||(b?9:10),src,match:raw.match||[raw.title],raw};}
function score(it,d){let s=it.priority-d/25+(it.reward||0)*0.6;if(it.until){const left=(it.until-Date.now())/60000;if(left>0&&left<15)s+=60;}return s;}
function refresh(force){if(!G)return items;const now=performance.now();if(!force&&now-lastList<900)return items;lastList=now;const P=G.P;
  const raw=[];const run=(fn,name)=>{try{const r=fn(G);if(Array.isArray(r))for(const o of r)raw.push([o,name]);}catch(e){if(!fn.__warned){fn.__warned=1;console.warn("QuestNav provider 오류",name,e);}}};
  run(coreProvider,"core");run(wpProvider,"waypoint");for(const p of providers)run(p.fn,p.name);
  const seen=new Map();for(const [o,name] of raw){const it=norm(o,name);if(!it||seen.has(it.id))continue;it.d=Math.hypot(it.x-P.x,it.z-P.z);it.score=score(it,it.d);seen.set(it.id,it);}
  items=[...seen.values()].sort((a,b)=>b.score-a.score);byId=seen;return items;}
function recommend(){const L=refresh();if(!L.length)return [];const out=[],used=new Set();const add=(it,why)=>{if(it&&!used.has(it.id)&&out.length<3){used.add(it.id);out.push({item:it,why});}};
  const urgent=L.find(i=>i.priority>=1000);if(urgent)add(urgent,"⏰ 곧 시작");
  const timed=L.filter(i=>i.until&&i.until>Date.now()).sort((a,b)=>a.until-b.until)[0];if(timed)add(timed,"⏳ 시간 제한");
  add(L[0],"★ 추천");
  const nearI=[...L].sort((a,b)=>a.d-b.d)[0];if(nearI)add(nearI,"📍 가까움");
  const rich=[...L].sort((a,b)=>(b.reward||0)-(a.reward||0))[0];if(rich&&rich.reward)add(rich,"🎁 보상 큼");
  for(const it of L)add(it,"");return out;}

/* ───────── 추적 ───────── */
function current(){const it=trackedId?byId.get(trackedId)||null:null;if(it)lastTitle=it.title;return it;}
function track(id,quiet){refresh(true);if(id&&!byId.has(id)){id=null;}
  if(!id){const r=recommend()[0];id=r?r.item.id:null;}
  if(id===trackedId)return current();
  if(auto&&auto.id!==id)stop(true);
  lastAttempt=null;
  trackedId=id;S.track=id;if(id)S.manualOff=false;save();path=null;busPlan=null;busT=0;
  const it=current();if(it&&!quiet){sfx("click");}emit("track",it);renderTracker(true);syncMenuTracking();return it;}
// Explicit cancellation is a persistent navigation preference, not a timed pause.
function untrack(){
  trackedId=null;lastTitle="";S.track=null;S.manualOff=true;save();
  path=null;lastAttempt=null;busPlan=null;busT=0;modeC=null;
  stop(true);
  if(trail)trail.count=0;if(marker)marker.visible=false;
  if(pin)pin.hidden=true;if(miniOv)miniOv.style.display="none";if(autoEl)autoEl.hidden=true;
  renderTracker(true);syncMenuTracking();emit("track",null);
}
function toggleTrack(id){refresh(true);if(!id||!byId.has(id))return null;
  if(id===trackedId){untrack();sfx("click");return null;}
  return track(id);}
function trackPoint(x,z,title,o){o=o||{};const id="pt:"+Math.round(x)+","+Math.round(z);customs.set(id,{id,title:title||"지도 표시",sub:o.sub||"직접 찍은 목표",kind:o.kind||"side",x,z,b:isB(o.inside)?o.inside:undefined,inside:!!o.inside,priority:o.priority||200,r:o.r||10});refresh(true);track(id);return id;}

/* ───────── 경로 ───────── */
// Keep the building/entrance as the objective. Only the visual destination moves to the road.
function displayTarget(it){
  if(!it||inTaxi())return null;
  if(!driving())return it;
  if(path?.id!==it.id||path.mode!=="drive")return null;
  if(path.objective!==it){
    const [x,z]=path.approach,y=window.Roads.vehH(x,z);
    path.objective=it;path.display={...it,x,z,gx:x,gz:z,gy:y,top:y+4,b:null};
  }
  return path.display;
}
// 보행 그래프 길이 건물을 가로지르면(OSM 통로 등) 플레이어가 벽에 막히므로, 막힌 구간은 건물 바깥 사각형을 돌아가게 고친다
function aroundRect(E,X,r){const C=[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]];
  const proj=p=>{let best=null;for(let i=0;i<4;i++){const a=C[i],b=C[(i+1)%4],dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1e-6,t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L,0,1),q=[a[0]+dx*t,a[1]+dz*t],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(!best||d<best.d)best={i,q,d};}return best;};
  const pe=proj(E),px=proj(X);if(pe.i===px.i)return [pe.q,px.q];
  const cw=[pe.q];for(let i=pe.i;i!==px.i;i=(i+1)%4)cw.push(C[(i+1)%4]);cw.push(px.q);
  const ccw=[pe.q];for(let i=pe.i;i!==px.i;i=(i+3)%4)ccw.push(C[i]);ccw.push(px.q);
  const len=L=>{let s=0;for(let i=1;i<L.length;i++)s+=Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]);return s;};return len(cw)<=len(ccw)?cw:ccw;}
function repair(pts,tb){if(!G.buildingAt||pts.length<2)return pts;const Sm=[];
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/1.5));for(let k=0;k<n;k++){const t=k/n;Sm.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,k===0]);}}
  Sm.push([pts[pts.length-1][0],pts[pts.length-1][1],true]);
  const hit=q=>{let b=null;try{b=G.buildingAt(q[0],q[1]);}catch(_){}return b&&b!==tb?b:null;};
  const out=[[pts[0][0],pts[0][1]]];
  for(let j=1;j<Sm.length;j++){const b=hit(Sm[j]);if(!b){if(Sm[j][2]||j===Sm.length-1)out.push([Sm[j][0],Sm[j][1]]);continue;}
    let k=j;const r=[b.bb[0],b.bb[1],b.bb[2],b.bb[3]];let hb;while(k<Sm.length&&(hb=hit(Sm[k]))){r[0]=Math.min(r[0],hb.bb[0]);r[1]=Math.min(r[1],hb.bb[1]);r[2]=Math.max(r[2],hb.bb[2]);r[3]=Math.max(r[3],hb.bb[3]);k++;}
    if(k>=Sm.length)break;// 끝이 건물 안이면 마지막 빈 곳까지
    r[0]-=2.5;r[1]-=2.5;r[2]+=2.5;r[3]+=2.5;const E=Sm[j-1],X=Sm[k];
    for(const q of aroundRect(E,X,r))out.push(q);out.push([X[0],X[1]]);j=k;}
  return out;}
function lotWalk(x,z){
  const w=window.RetainingWalls,p=G.P;
  return w?.onDeck&&(w.onDeck(p.x,p.z)||w.onDeck(x,z)||Math.abs(p.x-x)<30&&Math.abs(p.z-z)<30&&w.crosses?.([p.x,p.z],[x,z]));
}
function route(gx,gz,tb){const P=G.P;let pts=[[P.x,P.z]];
  if(G.walkPath&&lotWalk(gx,gz))return [pts[0],...G.walkPath(gx,gz)];
  if(Math.hypot(gx-P.x,gz-P.z)>30){let nodes=null;try{nodes=G.astar(G.nearestNode(P.x,P.z),G.nearestNode(gx,gz));}catch(_){}
    if(nodes)for(const i of nodes){const n=G.NODES[i];const l=pts[pts.length-1];if(Math.hypot(n[0]-l[0],n[1]-l[1])>0.5)pts.push([n[0],n[1]]);}}
  pts.push([gx,gz]);pts=trimBack(pts);
  const wall=window.RetainingWalls;
  if(G.walkPath&&wall?.crosses&&pts.some((p,i)=>i&&wall.crosses(pts[i-1],p)))
    return [pts[0],...G.walkPath(gx,gz)];
  pts=repair(pts,tb);
  return pts;}
/* 가장 가까운 길목이 내 뒤(또는 목표 너머)에 있으면 거기까지 갔다가 되돌아오는 꺾임이 생긴다(건의: "자동 이동하면 가끔 돌아가요").
   내가(목표가) 다음 길 구간 위 12m 안에 이미 있으면 그 길목을 건너뛴다 */
function onSeg(p,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz;if(L<1)return false;const t=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L;if(t<=0.02||t>=0.98)return false;return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t)<12;}
function trimBack(pts){for(let k=0;k<3&&pts.length>=3&&onSeg(pts[0],pts[1],pts[2]);k++)pts.splice(1,1);
  for(let k=0;k<3&&pts.length>=3;k++){const n=pts.length;if(!onSeg(pts[n-1],pts[n-3],pts[n-2]))break;pts.splice(n-2,1);}return pts;}
function computePath(it,mode=driving()?"drive":"walk"){
  const {gx,gz}=it,P=G.P;
  lastAttempt={id:it.id,mode,gx,gz,x:P.x,z:P.z,ready:!!window.Roads?.ready,time:performance.now()};
  let pts,approach=null;
  if(mode==="drive"){
    const road=window.Roads?.drivingRoute?.(P.x,P.z,gx,gz);
    if(!road?.points?.length){path=null;return null;}
    pts=road.points;approach=road.approach;
  }else pts=route(gx,gz,it.b);
  const cum=[0];
  for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const total=cum[cum.length-1];
  path={id:it.id,mode,approach,pts,cum,total,i:0,along:0,off:0,left:total};
  return path;
}
function progress(){if(!path)return;const P=G.P,pts=path.pts;
  if(pts.length===1){path.left=path.off=Math.hypot(P.x-pts[0][0],P.z-pts[0][1]);return;}
  let best=Infinity,bi=path.i,bt=0;
  for(let i=Math.max(0,path.i-3);i<Math.min(pts.length-1,path.i+40);i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1e-6;const t=clamp(((P.x-a[0])*dx+(P.z-a[1])*dz)/L,0,1);const d=Math.hypot(P.x-a[0]-dx*t,P.z-a[1]-dz*t);if(d<best){best=d;bi=i;bt=t;}}
  path.i=bi;path.off=best;path.along=path.cum[bi]+bt*(path.cum[bi+1]-path.cum[bi]||0);path.left=Math.max(0,path.total-path.along)+best;}
function ensurePath(it){
  if(!it||it.noArrive||G.P.riding||inTaxi()){path=null;lastAttempt=null;return null;}
  const mode=driving()?"drive":"walk",now=performance.now(),last=lastAttempt;
  const changed=!last||last.mode!==mode||last.id!==it.id||
    Math.hypot(last.gx-it.gx,last.gz-it.gz)>(it.moving?10:3);
  const retry=!path&&last&&(last.ready!==!!window.Roads?.ready||
    (now-last.time>750&&Math.hypot(G.P.x-last.x,G.P.z-last.z)>5));
  if(changed||retry)computePath(it,mode);
  if(!path)return null;
  progress();
  if(path.off>(mode==="drive"?8:16)&&now-lastAttempt.time>700){computePath(it,mode);progress();}
  return path;
}
function pointAt(d){const p=path,pts=p.pts;d=clamp(d,0,p.total);let i=Math.max(0,Math.min(p.i,pts.length-2));while(i>0&&p.cum[i]>d)i--;while(i<pts.length-2&&p.cum[i+1]<d)i++;
  const a=pts[i],b=pts[i+1],L=(p.cum[i+1]-p.cum[i])||1e-6,t=clamp((d-p.cum[i])/L,0,1);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,b[0]-a[0],b[1]-a[1]];}
const pathLeft=it=>path&&it&&path.id===it.id?path.left:it?it.d*1.3:0;

/* ───────── 셔틀 제안 ───────── */
// 셔틀 스레드의 window.Shuttle.plan(ax,az,bx,bz)가 있으면 그것을, 없으면 __g.STOPS/busEta로 어림한다
const stopName=s=>s==null?"정류장":typeof s==="object"?(s.name||s.label||s.id||"정류장"):String(s);
function planShuttle(it){const SH=window.Shuttle;if(!SH||typeof SH.plan!=="function")return undefined;const P=G.P;let r=null;
  try{r=SH.plan(P.x,P.z,it.gx,it.gz,{walkV:S.run?RUN:WALK});}catch(e){return undefined;}if(!r)return null;
  const walk=Math.round(r.walkMin!=null?r.walkMin:pathLeft(it)/walkPerMinute()),bus=r.busMin!=null?Math.round(r.busMin):null;
  if(!r.board||!r.alight||bus==null)return {ext:true,none:true,walk};
  const bx=r.board.x!=null?r.board.x:r.board.c&&r.board.c[0],bz=r.board.z!=null?r.board.z:r.board.c&&r.board.c[1];
  return {ext:true,raw:r,A:{name:r.board.name||stopName(r.board.stop),c:[bx,bz],id:r.board.stop},B:{name:r.alight.name||stopName(r.alight.stop),c:[r.alight.x!=null?r.alight.x:r.alight.c&&r.alight.c[0],r.alight.z!=null?r.alight.z:r.alight.c&&r.alight.c[1]],id:r.alight.stop},
    dA:Math.hypot(bx-P.x,bz-P.z),eta:Math.round(r.waitMin||0),total:bus,walk,fast:r.best==="bus"};}
function planBus(it,any){if(!it)return null;const ex=planShuttle(it);if(ex!==undefined)return ex&&!ex.none&&(any||ex.fast||ex.total<=ex.walk+4)?ex:null;
  if(!G.STOPS||G.STOPS.length<2)return null;const P=G.P;const walkLen=pathLeft(it);if(walkLen<650)return null;
  const near=(x,z)=>{let best=null,bd=1e9;for(const s of G.STOPS){const d=Math.hypot(s.c[0]-x,s.c[1]-z);if(d<bd){bd=d;best=s;}}return [best,bd];};
  const [A,dA]=near(P.x,P.z),[Bs,dB]=near(it.gx,it.gz);if(!A||!Bs||A===Bs)return null;
  const ia=G.STOPS.indexOf(A),ib=G.STOPS.indexOf(Bs);let ride=0;for(let i=Math.min(ia,ib);i<Math.max(ia,ib);i++){const s=G.STOPS[i].c,t=G.STOPS[i+1].c;ride+=Math.hypot(t[0]-s[0],t[1]-s[1])*1.25/300+0.3;}
  let eta=99;try{eta=G.busEta(A);}catch(_){}
  const sp=walkPerMinute();const walkA=dA*1.3/sp,walkB=dB*1.3/sp,walk=walkLen/sp;
  const total=Math.max(walkA,eta)+(ride+0.5)*G.clockRate+walkB;
  if(!any&&(total>walk+4||walk<5))return null;
  return {A,B:Bs,dA,eta:Math.round(eta),total:Math.round(total),walk:Math.round(walk),fast:total<walk-1};}

function busWait(pl){try{const SH=window.Shuttle;if(pl.ext&&SH&&SH.nextBus){const n=SH.nextBus(pl.A.id);const m=typeof n==="number"?n:n&&(n.min!=null?n.min:n.eta!=null?n.eta:n.waitMin);if(m!=null)return Math.max(0,Math.round(m));}return G.busEta(pl.A);}catch(_){return "?";}}
/* ───────── 자동 이동 ───────── */
const userInput=()=>{const k=G.keys||{};return !!(k.w||k.a||k.s||k.d||k.arrowup||k.arrowdown||k.arrowleft||k.arrowright||(G.joy&&G.joy.on));};
function walk(x,z,b){const P=G.P;let pts;const it=byId.get(auto.id);
  // Follow the ramp to its last point. Turning early by the usual 1.2 m
  // can clip the rail when coming up from the street.
  if(G.walkTo&&lotWalk(x,z))G.walkTo(x,z,b,true);
  else{
    if(it&&Math.abs(x-it.gx)<0.01&&Math.abs(z-it.gz)<0.01){computePath(it);progress();pts=path.pts.slice(1);}else pts=route(x,z,b).slice(1);
    P.mtB=b||null;P.route=pts.map(q=>[q[0],q[1]]);P.mt=P.route.shift()||null;
  }
  auto.route=P.route;auto.lastWalk=performance.now();auto.chk=performance.now();auto.chkLeft=1e9;setRun(true);}
function setRun(on){if(!G.keys)return;if(on&&S.run){G.keys.shift=true;auto&&(auto.shift=true);}else if(auto&&auto.shift){G.keys.shift=false;auto.shift=false;}}
function autoTo(id,opt){opt=opt||{};if(!G)return false;refresh(true);if(id)track(id,true);let it=current();if(!it){track(null,true);it=current();}
  if(!it){toast("갈 목표가 없어요. 사람들에게 말을 걸어 부탁을 받아 보세요");return false;}
  const P=G.P;if(G.SM&&G.SM.on){toast("부수기 모드에서는 자동 이동을 쓸 수 없어요");return false;}
  if(driving()){if(auto)stop(true);ensurePath(it);renderTracker(true);return !!path;}
  if(inTaxi())return false;
  if(P.inside===it.b&&it.b){toast("이미 도착했어요: "+it.title);return false;}
  if(it.noArrive){toast("찾는 사람이 지금 근처에 없어요: "+it.title);return false;}
  if(P.riding){toast("셔틀에서 내린 뒤 자동 이동할게요");auto={id:it.id,leg:"waitAlight",tries:0};renderTracker(true);return true;}
  if(P.inside){try{G.exitBuilding();}catch(_){}}
  if(auto)stop(true);
  auto={id:it.id,leg:"walk",tries:0,start:performance.now()};
  let plan=opt.bus===false?null:opt.bus?planBus(it,true):S.bus?planBus(it):null;if(plan&&!opt.bus&&!plan.fast)plan=null;if(opt.bus&&!plan)toast("탈 수 있는 셔틀이 없어서 걸어가요");
  if(plan){auto.leg="toStop";auto.plan=plan;walk(plan.A.c[0],plan.A.c[1],null);toast(`🚌 ${plan.A.name} 정류장으로 가요, 다음 셔틀 약 ${plan.eta}분`);}
  else{walk(it.gx,it.gz,it.b);toast(`▶ 자동 이동: ${it.title} (${distTxt(pathLeft(it))}), 방향키를 누르면 멈춰요`);}
  sfx("open");emit("auto",it);renderTracker(true);return true;}
function stop(quiet,why){if(!auto)return;setRun(false);const a=auto;auto=null;const P=G.P;
  if(quiet!=="keep"&&P.route===a.route){P.mt=null;P.route=[];}
  if(!quiet){toast(why||"자동 이동을 멈췄어요");sfx("close");}if(quiet!=="keep")emit("cancel",a.id,why||"");renderTracker(true);}
function arrivedAt(it){const P=G.P;if(it.noArrive||driving()||inTaxi())return false;if(it.b){if(P.inside===it.b)return true;if(G.facing===it.b)return true;if(Math.hypot(P.x-it.gx,P.z-it.gz)<it.r)return true;return false;}
  return Math.hypot(P.x-it.x,P.z-it.z)<it.r;}
function onArrive(it,byAuto){if(arrived.has(it.id))return;arrived.add(it.id);sfx("good");
  const msg=it.b&&it.inside&&G.P.inside!==it.b?`📍 도착: ${it.title}, E로 ${it.b.label||"건물"} 들어가기`:`📍 도착: ${it.title}`;if(!arriveShown.has(it.title)){arriveShown.add(it.title);if(arriveShown.size>200)arriveShown.delete(arriveShown.values().next().value);toast(msg,60000);}emit("arrive",it); // 도착 알림은 목표(제목)당 한 번(BUG-020)
  if(it.b&&it.inside&&S.autoEnter&&byAuto&&!G.P.inside){setTimeout(()=>{try{if(!S.manualOff&&trackedId===it.id&&!G.P.inside&&!G.P.riding&&!driving()&&!inTaxi())G.enterBuilding(it.b);}catch(_){}},400);}
  if(it.id.startsWith("pt:")){customs.delete(it.id);}
  if(it.id.startsWith("wp:")){const i=wps.findIndex(w=>w.id===it.id);if(i>=0)wps.splice(i,1);refresh(true);
    if(wps.length){const nx=wps[0],m=wpMode;track(nx.id,true);toast(`📍 다음 웨이포인트: ${nx.name}`);if(!driving()&&(byAuto||m==="taxi"||m==="bus"))setTimeout(()=>{if(!S.manualOff&&trackedId===nx.id)go(nx.id,m==="tp"?"walk":(m||"auto"));},700);}}}
function autoStep(){if(!auto)return;const P=G.P;const it=byId.get(auto.id);
  if(driving()||inTaxi()){stop(true);return;}
  if(!it){stop("keep");return;}
  if(userInput()){stop(false,"방향키 입력으로 자동 이동을 멈췄어요");return;}
  if(G.SM&&G.SM.on){stop(true);return;}
  if(auto.leg==="waitAlight"){if(!P.riding){const id=auto.id;auto=null;autoTo(id,{bus:false});}return;}
  if(auto.leg==="bus"){if(P.riding){auto.rode=true;return;}if(!auto.rode&&performance.now()-(auto.busT||0)<4000)return;auto.leg="walk";walk(it.gx,it.gz,it.b);return;}
  if(auto.leg==="wait"){if(P.riding){auto.leg="bus";return;}
    let bb=null;try{bb=G.boardableBus();}catch(_){}const SH=window.Shuttle,pl=auto.plan;
    if(pl.ext&&SH&&typeof SH.board==="function"){const now=performance.now();if(now-(auto.boardT||0)<600)return;auto.boardT=now;
      let ready=!!bb;try{if(!ready&&SH.nextBus){const n=SH.nextBus(pl.A.id);const m=typeof n==="number"?n:n&&(n.min!=null?n.min:n.eta!=null?n.eta:n.waitMin);ready=m!=null&&m<=0.15;}}catch(_){}
      if(ready){let ok=false;try{ok=SH.board(pl.B.id);}catch(_){}if(ok||P.riding){try{SH.alightAt&&SH.alightAt(pl.B.id);}catch(_){}auto.leg="bus";auto.busT=performance.now();toast(`🚌 셔틀 탑승, ${pl.B.name}에서 내려 마저 걸어가요`);sfx("click");renderTracker(true);}}
      return;}
    if(bb){P.riding=bb;bb.hold=0;const dest=(G.STOPS||[]).find(st=>st===pl.B||st.name===pl.B.name)||pl.B;P.busDest=dest;P.walkFlag=false;P.mt=null;auto.leg="bus";auto.busT=performance.now();toast(`🚌 셔틀 탑승, ${pl.B.name}에서 내려 마저 걸어가요`);sfx("click");renderTracker(true);}
    return;}
  if(P.inside){if(it.b&&P.inside===it.b){onArrive(it,true);stop(true);}return;}
  if(P.riding)return;
  // 다른 곳을 눌러 걷기 시작했으면(새 경로) 자동 이동은 양보
  if(P.route!==auto.route){stop(true);return;}
  if(it.moving&&performance.now()-auto.lastWalk>3000){walk(it.gx,it.gz,it.b);return;}
  if(auto.leg==="toStop"){const A=auto.plan.A;if(Math.hypot(P.x-A.c[0],P.z-A.c[1])<16){auto.leg="wait";P.mt=null;toast(`${A.name} 정류장 도착, 셔틀 약 ${busWait(auto.plan)}분, E를 누르면 빨리 감기`);renderTracker(true);return;}
    if(!P.mt){if(++auto.tries>3){stop(false,"정류장까지 길을 찾지 못했어요");return;}walk(A.c[0],A.c[1],null);}return;}
  if(arrivedAt(it)){const keepB=P.mtB;onArrive(it,true);stop("keep");P.mtB=keepB;return;}
  // 막힘 감지: 2.5초(실제) 동안 2m도 못 줄었으면 지금 자리에서 길을 다시 찾는다
  if(P.mt&&G.speed>0&&performance.now()-auto.chk>2500){const left=path&&path.id===it.id?path.left:1e9;
    if(auto.chkLeft-left<2){if(++auto.tries>5){stop(false,"길이 막혔어요. 직접 조금 움직여 주세요");return;}walk(it.gx,it.gz,it.b);return;}
    auto.chk=performance.now();auto.chkLeft=left;}
  if(!P.mt){// 길 끝인데 아직 아님: 건물에 막혔거나 경로가 짧게 끝남
    if(Math.hypot(P.x-it.gx,P.z-it.gz)<Math.max(22,it.r*2)){if(it.noArrive){stop(false,"찾는 사람이 근처에 없어요. 조금 뒤에 다시 해 보세요");return;}onArrive(it,true);stop("keep");return;}
    if(++auto.tries>5){stop(false,"길이 막혔어요. 직접 조금 움직여 주세요");return;}walk(it.gx,it.gz,it.b);}}

/* ───────── 3D 표시 ───────── */
let trail=null,marker=null,TR_N=40;const tmpM=new THREE.Matrix4(),tmpV=new THREE.Vector3(),tmpC=new THREE.Color(),trailColor=new THREE.Color();
let lastDraw=-Infinity;
function build3D(){const sc=G.scene;
  const sh=new THREE.Shape();sh.moveTo(0,0.75);sh.lineTo(1.05,-0.25);sh.lineTo(1.05,-0.75);sh.lineTo(0,0.22);sh.lineTo(-1.05,-0.75);sh.lineTo(-1.05,-0.25);sh.closePath();
  const geo=new THREE.ShapeGeometry(sh);geo.rotateX(Math.PI/2);// +Y 방향 화살표를 바닥(+Z 방향)에 눕힌다
  // Arrows and the terrain-following ring each have one layer of triangles.
  const mat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.95,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,fog:false,toneMapped:false});
  trail=new THREE.InstancedMesh(geo,mat,TR_N);trail.name="quest-navigation-trail";trail.instanceMatrix.setUsage(THREE.DynamicDrawUsage);trail.frustumCulled=false;trail.renderOrder=3;
  for(let i=0;i<TR_N;i++){trail.setColorAt(i,tmpC.set(0,0,0));}trail.count=0;sc.add(trail);
  marker=new THREE.Group();marker.name="quest-navigation-marker";marker.visible=false;
  const cv=document.createElement("canvas");cv.width=4;cv.height=64;const cx=cv.getContext("2d");const gr=cx.createLinearGradient(0,0,0,64);gr.addColorStop(0,"rgba(255,255,255,0)");gr.addColorStop(0.6,"rgba(255,255,255,0.35)");gr.addColorStop(1,"rgba(255,255,255,0.9)");cx.fillStyle=gr;cx.fillRect(0,0,4,64);
  const bt=new THREE.CanvasTexture(cv);
  // Keep the gradient's back-then-front blend order without changing a material's side on every draw.
  const beamBack=new THREE.MeshBasicMaterial({map:bt,color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.BackSide,fog:false,toneMapped:false});
  const beamFront=beamBack.clone();beamFront.side=THREE.FrontSide;beamFront.color=beamBack.color;
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.32,.7,70,14,1,true),beamBack);
  beam.add(new THREE.Mesh(beam.geometry,beamFront));beam.position.y=35;
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(1.7,0),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.95,fog:false,toneMapped:false}));
  const ring=new THREE.Mesh(new THREE.RingGeometry(2.9,3.2,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.8,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,fog:false,toneMapped:false}));ring.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);ring.frustumCulled=false;
  marker.add(beam,gem,ring);marker.userData={beam,gem,ring};sc.add(marker);window.Labels&&Labels.register("marker",marker);}
window.addEventListener("gwanak:galleryview",()=>draw3D(performance.now(),true));
let was3DHide=false;
function draw3D(now,force=false){if(!trail||(!force&&now-lastDraw<60))return;lastDraw=now;const P=G.P,it=displayTarget(current());
  const hide=!it||(G.SM&&G.SM.on)||!!window.FieldLink?.view;
  if(hide&&was3DHide&&!force){return;}was3DHide=hide;
  // 바닥 화살표 (앞 110m만, 0.5m 구간 높이 캐시로 standingHeight 호출 95% 절감)
  let n=0;
  if(!hide&&S.trail&&path&&!P.inside&&!P.riding&&path.left>6){const col=trailColor.set(it.col);const SP=3.6,LEN=110,phase=(now/1000*4.5)%SP;const d0=path.along;
    const rdReady=(window.Roads?.ready?1:0)+(window.GatePlaza?.ready?2:0);
    if(!path.hCache||path.hReady!==rdReady){path.hCache=new Map();path.hReady=rdReady;}
    const hc=path.hCache,floor=path.mode==="drive"?window.Roads.vehH:G.standingHeight;
    for(let k=0;n<TR_N;k++){const d=d0+2.5+k*SP+phase;if(d>d0+LEN||d>path.total-2)break;const [x,z,dx,dz]=pointAt(d);
      const f=Math.min(1,(d-d0-1.5)/4)*Math.min(1,(d0+LEN-d)/30)*Math.min(1,(path.total-d)/6);
      const size=path.mode==="drive"?1.15:.68+.47*Math.min(1,(d-d0)/35);
      const length=Math.hypot(dx,dz)||1, fx=dx/length, fz=dz/length;
      const bk=Math.round(d*2);let hs=hc.get(bk);
      if(!hs){const y=floor(x,z);hs=[y,floor(x+fz,z-fx)-y,floor(x+fx,z+fz)-y];hc.set(bk,hs);}
      tmpM.set(fz*size,0,fx*size,x, hs[1]*size,1,hs[2]*size,hs[0]+0.14, -fx*size,0,fz*size,z, 0,0,0,1);
      trail.setMatrixAt(n,tmpM);
      trail.setColorAt(n,tmpC.copy(col).multiplyScalar(0.25+0.75*Math.max(0,f)));n++;}}
  else if(!hide&&S.trail&&!P.inside&&!P.riding&&P.mt&&!auto){/* 다른 곳을 눌러 걷는 중이면 그 길도 흰 화살표로 */}
  trail.count=n;if(n){trail.instanceMatrix.needsUpdate=true;if(trail.instanceColor)trail.instanceColor.needsUpdate=true;}
  // 목표 마커: 빛기둥 + 떠 있는 보석 + 바닥 고리
  const show=!hide&&S.marker&&!it.noArrive&&!(it.b&&P.inside===it.b);marker.visible=show;
  if(show){const u=marker.userData,col=tmpC.set(it.col);u.beam.material.color.copy(col);u.gem.material.color.copy(col);u.ring.material.color.copy(col);
    const d=Math.hypot(P.x-it.x,P.z-it.z);const near=d<25;
    marker.position.set(it.x,it.gy,it.z);u.gem.position.y=(it.top-it.gy)+Math.sin(now/350)*0.6;u.gem.rotation.y=now/500;u.gem.scale.setScalar(clamp(d/60,.34,4));
    u.beam.material.opacity=u.beam.children[0].material.opacity=clamp((d-25)/55,0,.78);
    u.beam.visible=!near&&!driving();u.gem.visible=!driving();u.beam.scale.set(clamp(d/120,1,5),1,clamp(d/120,1,5));const pul=(now/1100)%1;const baseR=it.b?Math.min(3.5,1+Math.max(it.b.bb[2]-it.b.bb[0],it.b.bb[3]-it.b.bb[1])/14):1;const radius=baseR*(1+pul*0.6);
    u.ring.material.opacity=0.68*(1-pul);
    u.ring.scale.set(radius,1,radius);
    const rKey=`${!!window.GatePlaza?.ready},${path?.mode},${it.gx.toFixed(1)},${it.gz.toFixed(1)},${baseR.toFixed(2)}`;
    if(u.ringKey!==rKey){u.ringKey=rKey;
      const floor=path?.mode==="drive"?window.Roads.vehH:G.standingHeight;
      const y=floor(it.gx,it.gz);u.ringY=y;
      const vertices=u.ring.geometry.attributes.position;
      for(let i=0;i<vertices.count;i++){
        const x=it.gx+baseR*1.3*vertices.getX(i),z=it.gz+baseR*1.3*vertices.getZ(i);
        vertices.setY(i,floor(x,z)-y+0.14);
      }
      vertices.needsUpdate=true;
    }
    u.ring.position.set(it.gx-it.x,(u.ringY??it.gy)-it.gy,it.gz-it.z);
  }}

/* ───────── 화면(DOM) ───────── */
const CSS=`
#qn-tracker{position:fixed;right:max(10px,env(safe-area-inset-right,0px));top:calc(10px + env(safe-area-inset-top,0px));width:262px;z-index:3;padding:7px 8px 8px;font-size:12.5px;display:flex;flex-direction:column;gap:5px;max-height:calc(100% - 200px);overflow:auto;box-shadow:0 6px 20px #0006}
#qn-tracker .qh{display:flex;align-items:center;gap:5px}
#qn-tracker .qh b{font-family:var(--display);font-weight:400;font-size:15px;color:var(--amber);flex:1;white-space:nowrap}
#qn-tracker .qh button{padding:2px 7px;font-size:12px;line-height:1.3}
#qn-tracker .qh .qa{background:#5ec2b022;border-color:#5ec2b0;color:#bff3e8}
#qn-tracker .qh .qa.on{background:var(--rose);border-color:var(--rose);color:#1b2733}
#qn-tracker .qr{display:flex;gap:6px;align-items:flex-start;padding:5px 6px;border-radius:8px;border:1px solid transparent;cursor:pointer;position:relative}
#qn-tracker .qr:hover{background:#ffffff0d}
#qn-tracker .qr.on{background:#ffffff12;border-color:var(--qc,#f0b33a)}
#qn-tracker .qr.on::before{content:"";position:absolute;left:-1px;top:6px;bottom:6px;width:3px;border-radius:3px;background:var(--qc,#f0b33a)}
#qn-tracker .qr .ic{font-size:15px;line-height:1.2;width:20px;text-align:center;flex:none}
#qn-tracker .qr .tx{flex:1;min-width:0}
#qn-tracker .qr .t{font-weight:600;line-height:1.3;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#qn-tracker .qr:not(.on) .t{font-weight:500;color:#e6dfcc}
#qn-tracker .qr .s{color:var(--muted);font-size:11px;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#qn-tracker .qr .m{font-size:11.5px;color:var(--qc,#f0b33a);font-variant-numeric:tabular-nums;margin-top:1px}
#qn-tracker .qr .urg{color:#ff9a8f;font-weight:600}
#qn-tracker .qr .go{flex:none;padding:3px 7px;font-size:12px;align-self:center}
#qn-tracker .qr .tp{flex:none;padding:3px 5px;font-size:12px;align-self:center;margin-right:-2px}
#qn-tracker .qr .go.on{background:var(--rose);border-color:var(--rose);color:#1b2733}
#qn-tracker .qtag{display:inline-block;font-size:10px;padding:0 5px;border-radius:6px;background:#ffffff14;color:#d9d2bf;margin-right:4px;vertical-align:1px}
#qn-tracker .qsec{font-size:10.5px;color:var(--muted);margin:2px 2px 0}
#qn-tracker .qbus{border:1px dashed #2e8b57;background:#2e8b5718;border-radius:8px;padding:5px 7px;font-size:11.5px;line-height:1.4}
#qn-tracker .qbus button{margin-top:4px;padding:2px 8px;font-size:11.5px}
#qn-tracker .qin{border:1px solid var(--amber);border-radius:8px;padding:5px 7px;font-size:11.5px;display:flex;gap:6px;align-items:center}
#qn-tracker .qin button{padding:2px 8px;font-size:11.5px}
#qn-tracker .qset{display:flex;flex-direction:column;gap:3px;font-size:11.5px;border-top:1px dashed var(--line);padding-top:5px}
#qn-tracker .qset label{display:flex;gap:6px;align-items:center;cursor:pointer}
#qn-tracker .qempty{color:var(--muted);font-size:11.5px;padding:2px 4px}
#qn-tracker.fold .qr:not(.on),#qn-tracker.fold .qsec,#qn-tracker.fold .qrec{display:none}
#qn-tracker.fold .qr.on .s{display:none}
#qn-pin{position:fixed;left:0;top:0;z-index:2;pointer-events:none;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:1px;font:600 12px var(--body);color:#fff;text-shadow:0 1px 3px #000c,0 0 2px #000;white-space:nowrap;will-change:transform}
#qn-pin .pd{background:#1b2733cc;border:1px solid var(--qc,#f0b33a);border-radius:10px;padding:1px 7px;font-variant-numeric:tabular-nums}
#qn-pin .pt{max-width:180px;overflow:hidden;text-overflow:ellipsis;font-size:11px;opacity:.9}
#qn-pin .pa{width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:16px solid var(--qc,#f0b33a);filter:drop-shadow(0 1px 2px #000a);display:none}
#qn-pin.edge{transform:translate(-50%,-50%)}
#qn-pin.edge .pa{display:block}
#qn-pin.edge .pt{display:none}
#qn-auto{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(64px + env(safe-area-inset-bottom,0px));z-index:3;padding:6px 12px 6px 10px;font-size:13px;display:flex;gap:8px;align-items:center;border-color:#5ec2b0;box-shadow:0 0 18px #5ec2b055}
#qn-auto .dot{width:9px;height:9px;border-radius:50%;background:#5ec2b0;animation:qnp 1s infinite}
#qn-auto button{padding:2px 8px;font-size:12px}
@keyframes qnp{50%{opacity:.25}}
#qn-miniov{position:fixed;pointer-events:none;z-index:2}
.qmodes{display:flex;gap:4px;flex-wrap:wrap}
.qmodes .qm{flex:1 1 0;min-width:52px;display:flex;flex-direction:column;align-items:center;gap:0;padding:3px 4px;font-size:11px;line-height:1.25;border-radius:8px}
.qmodes .qm .mi{font-size:15px;line-height:1.1}
.qmodes .qm b{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.qmodes .qm small{font-size:10px;color:var(--muted);text-align:center}
.qmodes .qm.best{border-color:#5ec2b0;background:#5ec2b026}
.qmodes.big .qm{min-width:70px;padding:5px 6px}
.qmodes.big .qm .mi{font-size:19px}
.qn-pick{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.qn-pa{display:flex;gap:4px;flex-wrap:wrap}
.qn-pa button{padding:2px 8px;font-size:11.5px}
#qn-auto[hidden],#qn-pin[hidden],#qn-tracker[hidden],#qn-tracker [hidden],#qn-tracker.qn-driving{display:none!important}
body.ui-clean #qn-tracker,body.ui-clean #qn-pin,body.ui-clean #qn-miniov,body.smash #qn-tracker,body.smash #qn-pin,body.smash #qn-auto,body.smash #qn-miniov{display:none!important}
body.ui-calm #qn-auto .dot{animation:none}
@media (max-width:760px){
 #qn-tracker{top:calc(var(--ui-top-c,var(--ui-hud-b,110px)) + 6px);right:max(8px,env(safe-area-inset-right,0px));width:min(250px,62vw);max-height:46vh;padding:5px 6px;font-size:12px}
 #qn-tracker.fold{width:min(210px,56vw)}
 #qn-tracker .qh b{font-size:13px}
 #qn-tracker .qh .qk{display:none}
 #qn-auto{bottom:calc(150px + env(safe-area-inset-bottom,0px))}
}`;
let T=null,pin=null,autoEl=null,miniOv=null,rowsKey="",setOpen=false;
let qBody=null,qX=null,qA=null,qRows=[],lastXH="",lastAutoOn=null,pinA=null,pinT=null,pinD=null,autoTxt=null;
let actionKey="",pinDistance="",pinTitle="",pinCol="",pinEdge=null,pinRot="",pinXY="",layKey="",miniRect=null,miniRectT=0,miniVis=false,miniStyleKey="";
// 가로로 든 휴대폰(높이 500 이하 터치)도 휴대폰으로: 추적기를 접은 채 시작(2026-11-30)
const mobile=()=>innerWidth<760||(innerHeight<=500&&matchMedia("(pointer:coarse)").matches);
addEventListener("resize",()=>{miniRectT=0;frC=null;layKey="";try{if(T&&S.fold==null)applyFold();}catch(_){}});
function buildDOM(){const st=document.createElement("style");st.id="qn-css";st.textContent=CSS;document.head.appendChild(st);
  T=document.createElement("div");T.id="qn-tracker";T.className="panel";T.setAttribute("aria-label","퀘스트 추적기");
  T.innerHTML=`<div class="qh"><b>🧭 목표</b><button type="button" class="qa" title="자동 이동 (G)">▶ 자동 <span class="qk">G</span></button><button type="button" class="qs" title="길안내 설정">⚙</button><button type="button" class="qf" title="접기/펴기">▴</button></div><div class="qbody"></div><div class="qx"></div><div class="qset" hidden></div>`;
  document.body.appendChild(T);
  qBody=T.querySelector(".qbody");qX=T.querySelector(".qx");qA=T.querySelector(".qa");
  qA.onclick=e=>{e.stopPropagation();auto?stop():autoTo();};
  T.querySelector(".qf").onclick=e=>{e.stopPropagation();S.fold=!T.classList.contains("fold");save();applyFold();};
  T.querySelector(".qs").onclick=e=>{e.stopPropagation();setOpen=!setOpen;renderSettings();};
  T.addEventListener("click",e=>{const tpb=e.target.closest(".tp");if(tpb){e.stopPropagation();const r=tpb.closest(".qr");if(r)teleport(r.dataset.id);return;}const go=e.target.closest(".go");const row=e.target.closest(".qr");
    if(go&&row){e.stopPropagation();const id=row.dataset.id;if(auto&&auto.id===id)stop();else autoTo(id);return;}
    if(row){toggleTrack(row.dataset.id);return;}
    const md=e.target.closest("[data-mode]");if(md){go(md.dataset.id,md.dataset.mode);return;}const bb=e.target.closest("[data-bus]");if(bb){autoTo(trackedId,{bus:true});return;}
    const en=e.target.closest("[data-enter]");if(en){const it=current();if(it&&it.b&&!driving()&&!inTaxi()){try{G.enterBuilding(it.b);}catch(_){}}return;}});
  pin=document.createElement("div");pin.id="qn-pin";pin.setAttribute("aria-hidden","true");pin.innerHTML=`<div class="pa"></div><div class="pt"></div><div class="pd"></div>`;pin.hidden=true;document.body.appendChild(pin);
  pinA=pin.querySelector(".pa");pinT=pin.querySelector(".pt");pinD=pin.querySelector(".pd");
  autoEl=document.createElement("div");autoEl.id="qn-auto";autoEl.className="panel";autoEl.hidden=true;autoEl.innerHTML=`<span class="dot"></span><span class="at">자동 이동 중</span><button type="button">멈춤</button>`;autoTxt=autoEl.querySelector(".at");autoEl.querySelector("button").onclick=()=>stop();document.body.appendChild(autoEl);
  applyFold();renderSettings();}
function applyFold(){const f=S.fold==null?mobile():!!S.fold;T.classList.toggle("fold",f);const b=T.querySelector(".qf");b.textContent=f?"▾":"▴";b.title=f?"목표 목록 펴기":"접기";}
const SETS=[["trail","바닥 경로 화살표"],["marker","목표 빛기둥, 마커"],["edge","화면 가장자리 방향 표시"],["mini","미니맵, 큰 지도 경로선"],["run","자동 이동 때 뛰기 (끄면 걷기)"],["autoNext","끝나면 다음 목표 자동 추적"],["bus","가장 빠른 방법 자동 선택(셔틀 포함)"],["autoEnter","도착하면 건물에 자동으로 들어가기"]];
// 총장(디버그 역할, president.js): 자동 이동 대신 순간이동
function canTp(){const Pr=window.President;return !!(Pr&&Pr.on&&(typeof Pr.teleport==="function"||typeof Pr.tp==="function"));}
function teleport(id){const it=byId.get(id);const Pr=window.President;if(!it||!canTp())return false;stop(true);track(id,true);
  let ok=false;try{ok=(Pr.teleport||Pr.tp).call(Pr,it.gx,it.gz,it.title,it.b||undefined);}catch(e){console.warn("QuestNav teleport",e);}
  if(ok!==false){path=null;sfx("good");}return ok;}
function renderSettings(){const el=T.querySelector(".qset");el.hidden=!setOpen;if(!setOpen)return;
  el.innerHTML=SETS.map(([k,l])=>`<label><input type="checkbox" data-k="${k}" ${S[k]?"checked":""}> ${esc(l)}</label>`).join("")+`<div class="note">G 자동 이동, N 다음 목표, 방향키를 누르면 자동 이동이 멈춰요</div>`;
  el.querySelectorAll("input").forEach(i=>i.onchange=()=>{set(i.dataset.k,i.checked);});}
function set(k,v){if(!(k in DEF))return;S[k]=v;save();if(k==="fold")applyFold();renderSettings();renderTracker(true);}
function rowMeta(it){const left=pathLeft(it);const sp=walkPerMinute();const min=Math.max(1,Math.round(left/sp));let extra="";
  if(it.startsIn!=null){extra=it.startsIn>0?`, <span class="${it.startsIn<=10?"urg":""}">시작까지 ${it.startsIn}분</span>`:`, <span class="urg">진행 중</span>`;if(it.startsIn>0&&min>it.startsIn)extra+=` <span class="urg">늦어요!</span>`;}
  else if(it.until){const s=Math.max(0,Math.round((it.until-Date.now())/1000));extra=`, <span class="urg">⏳ ${s>=60?Math.floor(s/60)+"분 "+String(s%60).padStart(2,"0")+"초":s+"초"}</span>`;}
  if(it.noArrive)return "찾는 사람이 지금 근처에 없어요"+extra; // 내 위치로 대신 채운 좌표라 거리·도착을 보이지 않는다(BUG-020)
  if(driving()&&it.id===trackedId){
    if(!path||path.mode!=="drive"||path.id!==it.id)return noRoad;
    if(path.left<9)return roadArrival;
    return roadRoute.replace("{s}",distTxt(path.left));
  }
  if(arrivedAt(it))return `도착!${it.b&&it.inside&&G.P.inside!==it.b?", E로 들어가기":""}`+extra;
  return `${it===current()&&path&&path.id===it.id?"":"약 "}${distTxt(left)}, ${S.run?"뛰어서":"걸어서"} ${min}분`+extra;}
function renderTracker(force){if(!T||!G)return;const goals=refresh();const cur=current();
  // 차에 타면 목표 패널을 숨긴다(CSS .qn-driving). 목록 갱신과 그리기는 그대로 돌려 내릴 때 바로 맞는 내용이 보이게 한다
  const inVehicle=driving();if(T.classList.contains("qn-driving")!==inVehicle)T.classList.toggle("qn-driving",inVehicle);
  const rec=recommend();const others=rec.filter(r=>!cur||r.item.id!==cur.id).slice(0,cur?1:3);/* 추적 중이면 다음 후보는 하나만(화면 덜 가리기) */
  const key=(driving()?"drive:":"walk:")+(cur?cur.id+"|"+cur.title:"-")+"#"+others.map(r=>r.item.id+r.item.title+r.why).join("|")+"#"+(auto?auto.id+auto.leg:"")+"#"+goals.length+(canTp()?"T":"")+(S.manualOff?"|off":"");
  if(force||key!==rowsKey){
    const row=(it,on,why)=>`<div class="qr${on?" on":""}" data-id="${esc(it.id)}" style="--qc:${it.col}" title="${on?L("다시 누르면 추적 해제","Click again to stop tracking"):L("눌러서 추적","Click to track")}"><span class="ic">${esc(it.icon)}</span><div class="tx"><div class="t">${why?`<span class="qtag">${esc(why)}</span>`:""}${esc(it.title)}</div>${it.sub?`<div class="s">${esc(it.sub)}</div>`:""}<div class="m"></div></div>${canTp()?`<button type="button" class="tp" title="총장 순간이동">✨</button>`:""}<button type="button" class="go${auto&&auto.id===it.id?" on":""}" title="${driving()?roadDirections:auto&&auto.id===it.id?"자동 이동 멈춤":"여기로 자동 이동"}">${auto&&auto.id===it.id?"■":"▶"}</button></div>`;
    let h="";if(cur)h+=row(cur,true,"");else if(S.manualOff&&goals.length)h+=`<div class="qempty">${L("길 안내 꺼짐","Navigation off")}</div>`;else if(!goals.length)h+=`<div class="qempty">지금은 목표가 없어요. 사람들에게 말을 걸거나 지도(M)에서 가고 싶은 곳을 골라 보세요.</div>`;
    if(others.length)h+=`<div class="qsec">${cur?"다음 후보":"추천 목표, 눌러서 추적"}</div><div class="qrec">${others.map(r=>row(r.item,false,r.why)).join("")}</div>`;
    qBody.innerHTML=h;rowsKey=key;
    qRows=[];for(const el of qBody.querySelectorAll(".qr"))qRows.push({id:el.dataset.id,m:el.querySelector(".m"),h:""});}
  // 거리, 시간 줄은 바뀔 때만(innerHTML 직렬화 회피)
  for(let i=0;i<qRows.length;i++){const qr=qRows[i],it=byId.get(qr.id);if(!it)continue;const v=rowMeta(it);if(qr.h!==v){qr.h=v;qr.m.innerHTML=v;}}
  const autoOn=!!auto;if(autoOn!==lastAutoOn){lastAutoOn=autoOn;qA.classList.toggle("on",autoOn);}
  const action=driving()?roadDirections:auto?"■ 멈춤":`▶ 자동 <span class="qk">G</span>`;
  if(action!==actionKey){actionKey=action;qA.innerHTML=action;}
  // 셔틀 제안 / 입장 안내
  let xh="";const P=G.P;
  if(cur&&!auto&&!driving()&&!inTaxi()&&!P.riding&&!P.inside&&!arrivedAt(cur)){const m=modesFor(cur);
    if(m&&m.walk>=5){xh=modeBar(cur,false);/* 걸어서 5분 안이면 교통수단 비교를 띄우지 않는다 */
      if(m.bus){const bp=m.bus;xh+=`<div class="qbus">🚌 <b>셔틀 타면 ${bp.total}분</b> / 걸으면 ${m.walk}분${m.free==="bus"?", <b style=\"color:#8fe3b0\">셔틀이 빨라요</b>":""}<br>${esc(bp.A.name)} 정류장 ${distTxt(bp.dA)}, 다음 셔틀 약 ${bp.eta}분 → ${esc(bp.B.name)} 하차${m.free==="bus"&&S.bus?`<br><span class="note">자동 이동(▶, G)은 셔틀로 가요</span>`:""}</div>`;}}}
  if(auto&&auto.plan&&(auto.leg==="toStop"||auto.leg==="wait"||auto.leg==="bus")){const pl=auto.plan;const eta=busWait(pl);
    xh=`<div class="qbus">🚌 ${auto.leg==="toStop"?`${esc(pl.A.name)} 정류장으로 가는 중, 다음 셔틀 약 ${eta}분`:auto.leg==="wait"?`${esc(pl.A.name)}에서 셔틀 기다리는 중, 약 ${eta}분, <kbd>E</kbd> 빨리 감기`:`셔틀 타는 중, ${esc(pl.B.name)}에서 내려 마저 걸어가요`}</div>`;}
  if(cur&&cur.b&&cur.inside&&!P.inside&&!P.riding&&arrivedAt(cur))xh+=`<div class="qin">🚪 <span style="flex:1">${esc(cur.b.label||"건물")} 입구예요</span><button type="button" class="pri" data-enter>들어가기 (E)</button></div>`;
  if(lastXH!==xh){lastXH=xh;qX.innerHTML=xh;}}
// The HUD stylesheet positions #qn-tracker beside the minimap at every viewport size.
function layout(){if(!T||$("hx-css")?.sheet?.disabled===false)return;if(T.classList.contains("pn-moved"))return;/* 사용자가 끌어서 옮긴 위치(ui-panels.js)는 건드리지 않는다 */if(mobile()){if(layKey!=="m"){layKey="m";T.style.top="";T.style.right="";T.style.maxHeight="";}return;}
  const side=$("side");let top=10,right=10;
  if(side&&!side.hidden&&getComputedStyle(side).display!=="none"&&!document.body.classList.contains("ui-clean")){const r=side.getBoundingClientRect();
    if(r.height>0){const h=T.offsetHeight||160;if(r.bottom+8+Math.min(h,240)<innerHeight-170)top=r.bottom+8;else if(r.left-8-270>250){right=innerWidth-r.left+8;const tl=r.left-8-262;top=tl>innerWidth/2+235?10:Math.min(220,Math.max(10,innerHeight-170-h));}else top=Math.min(r.bottom+8,innerHeight-330);}}
  const mh=Math.max(150,innerHeight-top-170),lk=top+"|"+right+"|"+mh;
  if(lk!==layKey){layKey=lk;T.style.top=top+"px";T.style.right=right+"px";T.style.maxHeight=mh+"px";}}
// 목표 위 거리 표시 / 화면 밖이면 가장자리 화살표(원신처럼 화면 가운데 둘레 타원 위, 패널은 피해서)
let frC=null,frT=0,miniObs=false;
function freeRect(){const now=performance.now();if(frC&&now-frT<8000)return frC;frT=now;const W=innerWidth,H=innerHeight;let l=0,t=0,r=W,b=H-56;
  const vis=e=>e&&!e.hidden&&getComputedStyle(e).display!=="none"&&!document.body.classList.contains("ui-clean");
  const hud=$("hud");if(vis(hud)){const q=hud.getBoundingClientRect();if(q.width<W/2)l=Math.max(l,q.right);else t=Math.max(t,q.bottom);}
  for(const e of [$("side"),T]){if(!vis(e))continue;const q=e.getBoundingClientRect();if(!q.width)continue;if(q.width<W/2&&q.left>W/2)r=Math.min(r,q.left);else if(q.top>H/2)b=Math.min(b,q.top);else if(q.width<W/2)t=Math.max(t,Math.min(q.bottom,H/2));}
  if(document.body.classList.contains("phone")){t=Math.max(t,116);b=Math.min(b,H-270);}
  else if(W>760&&vis($("hx-bar"))){
    // PC 행동 줄 64px 위에 상호작용, 이동, 수집 안내가 쌓인다. 안내가 뜨기 전에도 자리를 비운다.
    b=Math.min(b,H-196);
    const row=$("hx-now");if(vis(row))t=Math.max(t,Math.min(row.getBoundingClientRect().bottom,b-120));
  }
  if(r-l<200){l=0;r=W;}if(b-t<120){t=0;b=H;}frC=[l,t,r,b];return frC;}
function drawPin(){
  // Vehicle navigation uses road arrows and the minimap; screen-space labels obscure the car.
  if(driving()){if(!pin.hidden)pin.hidden=true;return;}
  const it=displayTarget(current());const P=G.P;
  if(!it||it.noArrive||!S.edge||(G.SM&&G.SM.on)||(it.b&&P.inside===it.b)||!$("card").hidden&&P.inside){if(!pin.hidden)pin.hidden=true;return;}
  const cam=G.camera;tmpV.set(it.x,it.top+3.2,it.z).project(cam);const W=innerWidth,H=innerHeight;
  let sx=(tmpV.x+1)/2*W,sy=(1-tmpV.y)/2*H;const behind=tmpV.z>1;const m=46;
  const d=pathLeft(it);const off=behind||sx<m||sx>W-m||sy<m+20||sy>H-m;
  if(!off&&Math.hypot(P.x-it.x,P.z-it.z)<14){if(!pin.hidden)pin.hidden=true;return;}
  if(pin.hidden)pin.hidden=false;
  if(it.col!==pinCol){pinCol=it.col;pin.style.setProperty("--qc",it.col);}
  if(off!==pinEdge){pinEdge=off;pin.classList.toggle("edge",off);}
  const distance=`${it.icon} ${distTxt(d)}`;
  if(distance!==pinDistance){pinDistance=distance;pinD.textContent=distance;}
  if(it.title!==pinTitle){pinTitle=it.title;pinT.textContent=it.title;}
  if(off){let dx=sx-W/2,dy=sy-H/2;if(behind){dx=-dx;dy=-dy;if(Math.abs(dy)<1)dy=1;}
    const fr=freeRect(),cx=(fr[0]+fr[2])/2,cy=(fr[1]+fr[3])/2,rx=Math.max(40,(fr[2]-fr[0])/2-34),ry=Math.max(40,(fr[3]-fr[1])/2-30);
    const a=Math.atan2(dy,dx);sx=cx+Math.cos(a)*rx;sy=cy+Math.sin(a)*ry;
    const rot=`rotate(${(a+Math.PI/2).toFixed(2)}rad)`;if(rot!==pinRot){pinRot=rot;pinA.style.transform=rot;}}
  const x=sx.toFixed(1)+"px",y=sy.toFixed(1)+"px",xy=x+" "+y;
  if(xy!==pinXY){pinXY=xy;if("translate" in pin.style)pin.style.translate=xy;else{pin.style.left=x;pin.style.top=y;}}}
function mapPath(P){
  const start=path.mode==="drive"&&path.pts.length>1?pointAt(path.along):[P.x,P.z];
  return [start,...path.pts.slice(path.i+1)];
}
// 미니맵 위 경로선 (미니맵은 북쪽 위, 캔버스 1px ≈ 2.2m, 가운데가 나)
function drawMini(){const mini=$("mini");const it=displayTarget(current());
  if(!mini||!S.mini||!it||document.body.classList.contains("ui-clean")){if(miniOv&&miniVis){miniOv.style.display="none";miniVis=false;}return;}
  if(!miniObs){miniObs=true;if(window.ResizeObserver)new ResizeObserver(()=>{miniRectT=0;}).observe(mini);if(window.Panels)Panels.on("change",()=>{miniRectT=0;frC=null;});}
  const now=performance.now();
  if(!miniRect||!miniRectT||now-miniRectT>8000){miniRectT=now;miniRect=getComputedStyle(mini).display==="none"?null:mini.getBoundingClientRect();}
  if(!miniRect||!miniRect.width){if(miniOv&&miniVis){miniOv.style.display="none";miniVis=false;}return;}
  if(!miniOv){miniOv=document.createElement("canvas");miniOv.id="qn-miniov";miniOv.setAttribute("aria-hidden","true");document.body.appendChild(miniOv);}
  const r=miniRect,dpr=Math.min(2,devicePixelRatio||1);
  if(!miniVis){miniOv.style.display="block";miniVis=true;}
  const sk=r.left+","+r.top+","+r.width+","+r.height;
  if(sk!==miniStyleKey){miniStyleKey=sk;Object.assign(miniOv.style,{left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px"});}
  const W=Math.round(r.width*dpr),H=Math.round(r.height*dpr);if(miniOv.width!==W||miniOv.height!==H){miniOv.width=W;miniOv.height=H;}
  const c=miniOv.getContext("2d");c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,r.width,r.height);const P=G.P,w=r.width,h=r.height,k=r.width/(mini.width*2.2);
  const to=(x,z)=>[(x-P.x)*k+w/2,(z-P.z)*k+h/2];
  if(path&&path.id===it.id){c.lineCap="round";c.lineJoin="round";const pts=mapPath(P);
    for(const [lw,col] of [[5,"#1b2733aa"],[2.6,it.col]]){c.strokeStyle=col;c.lineWidth=lw;c.beginPath();pts.forEach((p,i)=>{const q=to(p[0],p[1]);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);});c.stroke();}}
  for(let i=1;i<wps.length;i++){const [qx,qy]=to(wps[i].x,wps[i].z);if(qx<0||qx>w||qy<0||qy>h)continue;c.fillStyle=WPC;c.strokeStyle="#1b2733";c.lineWidth=1.5;c.beginPath();c.arc(qx,qy,4,0,7);c.fill();c.stroke();}
  let [x,y]=to(it.x,it.z);const inside=x>6&&x<w-6&&y>6&&y<h-6;x=clamp(x,7,w-7);y=clamp(y,7,h-7);
  c.fillStyle=it.col;c.strokeStyle="#1b2733";c.lineWidth=2;c.beginPath();if(inside){c.arc(x,y,5.5,0,7);}else{c.arc(x,y,4.5,0,7);}c.fill();c.stroke();
  c.fillStyle="#1b2733";c.font="bold 8px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(inside?"★":"›",x,y+0.5);}
// 큰 지도(ui.js #ui-mapc)에 경로선: 지도 그리기 끝(축척 막대)에 맞춰 같은 좌표계로 덧그린다
function hookBigMap(){const mc=$("ui-mapc");if(!mc||mc.__qn)return;const c=mc.getContext("2d");if(!c)return;mc.__qn=1;
  let lastTr=null;const tr=c.translate.bind(c),fr=c.fillRect.bind(c);
  c.translate=(x,y)=>{lastTr=[x,y];return tr(x,y);};
  c.fillRect=(x,y,w,h)=>{const r=fr(x,y,w,h);try{const rc=mc.getBoundingClientRect();if(h===3&&Math.abs(y-(rc.height-16))<1.5&&lastTr&&w>0){mapXf={s:w/100,mx:lastTr[0],my:lastTr[1],px:G.P.x,pz:G.P.z};bigMapDraw(c,w/100,lastTr,rc.width,rc.height);}}catch(_){}return r;};}
function bigMapDraw(c,s,me,w,h){if($("ui-map")?.classList.contains("hiking"))return;const P=G.P;const X=x=>(x-P.x)*s+me[0],Z=z=>(z-P.z)*s+me[1];
  if(wps.length){c.save();c.setLineDash([5,5]);c.lineWidth=2.5;c.strokeStyle=WPC;c.beginPath();wps.forEach((q,i)=>i?c.lineTo(X(q.x),Z(q.z)):c.moveTo(X(q.x),Z(q.z)));if(wps.length>1&&!driving()&&!S.manualOff)c.stroke();c.setLineDash([]);
    wps.forEach((q,i)=>{const x=X(q.x),y=Z(q.z);c.fillStyle=WPC;c.strokeStyle="#1b2733";c.lineWidth=2;c.beginPath();c.arc(x,y,9,0,7);c.fill();c.stroke();c.fillStyle="#1b2733";c.font="700 11px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(String(i+1),x,y+0.5);});c.restore();}
  const it=displayTarget(current());if(!it||!S.mini)return;
  c.save();c.setLineDash([]);c.lineCap="round";c.lineJoin="round";
  if(path&&path.id===it.id){const pts=mapPath(P);
    for(const [lw,col] of [[7,"#ffffffcc"],[4,it.col]]){c.strokeStyle=col;c.lineWidth=lw;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(X(p[0]),Z(p[1])):c.moveTo(X(p[0]),Z(p[1])));c.stroke();}}
  let x=X(it.x),y=Z(it.z);const off=x<14||x>w-14||y<14||y>h-14;x=clamp(x,16,w-16);y=clamp(y,16,h-16);
  c.fillStyle=it.col;c.strokeStyle="#1b2733";c.lineWidth=2.5;c.beginPath();c.moveTo(x,y);c.arc(x,y-14,9,Math.PI*0.75,Math.PI*0.25);c.closePath();c.fill();c.stroke();
  c.fillStyle="#1b2733";c.font="12px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(it.icon,x,y-14.5);
  c.font="600 12px 'IBM Plex Sans KR',sans-serif";c.textAlign=x>w-140?"right":"left";const lx=x>w-140?x-14:x+14;const lab=(off?"→ ":"")+it.title+", "+distTxt(pathLeft(it));
  c.lineWidth=3.5;c.strokeStyle="#fff";c.strokeText(lab,lx,y-16);c.fillStyle="#1b2733";c.fillText(lab,lx,y-16);c.restore();}
// 게임 메뉴(Tab→퀘스트) 줄마다 '추적' 단추를 붙인다(menus.js는 고치지 않음)
function syncMenuTracking(){
  for(const b of document.querySelectorAll("button[data-qn-track]")){
    const on=b.dataset.qnTrack===trackedId,txt=on?L("추적 해제","Stop tracking"):L("📍 추적","📍 Track");
    if(b.textContent!==txt)b.textContent=txt;
    b.setAttribute("aria-pressed",String(on));b.title=on?L("길 안내 끄기","Turn off navigation"):L("이 목표를 추적하고 길을 표시","Track and show route");
  }
}
function decorateMenu(){const rows=document.querySelectorAll(".gm-q:not(.done):not([data-qn])");if(!rows.length)return;refresh();
  for(const el of rows){el.dataset.qn="1";const t=(el.querySelector(".t")||{}).textContent||"";const it=items.find(i=>i.match&&i.match.some(m=>m===t))||items.find(i=>i.title===t);if(!it)continue;
    const b=document.createElement("button");b.type="button";b.className="go qn-go";b.dataset.qnTrack=it.id;b.textContent=trackedId===it.id?L("추적 해제","Stop tracking"):L("📍 추적","📍 Track");b.title=trackedId===it.id?L("길 안내 끄기","Turn off navigation"):L("이 목표를 추적하고 길을 표시","Track and show route");b.setAttribute("aria-pressed",String(trackedId===it.id));b.style.marginLeft="4px";
    b.onclick=e=>{e.stopPropagation();toggleTrack(it.id);};el.appendChild(b);
    const a=document.createElement("button");a.type="button";a.className="go qn-go";a.textContent="▶";a.title="자동 이동";a.style.marginLeft="4px";
    a.onclick=e=>{e.stopPropagation();try{window.GameMenu&&GameMenu.close&&GameMenu.close();}catch(_){}autoTo(it.id);};el.appendChild(a);}}

/* ───────── 이동 수단 비교: 걷기, 셔틀, 택시, 순간이동 ───────── */
let modeC=null;
const won=n=>(Math.round((n||0)/100)*100).toLocaleString()+"원";
function modesFor(it){if(!it)return null;const now=performance.now();if(modeC&&modeC.id===it.id&&modeC.rate===G.clockRate&&now-modeC.t<2000)return modeC;const P=G.P;
  let walk=Math.max(1,Math.round(pathLeft(it)/walkPerMinute()));
  let bus=null;try{bus=planBus(it,true);}catch(_){}const walkX=bus&&bus.ext&&bus.walk?bus.walk:null;if(bus&&(bus.none||!bus.A))bus=null;if(walkX)walk=Math.max(1,walkX);
  let taxi=null;const TX=window.Taxi;if(TX&&typeof TX.plan==="function"&&typeof TX.go==="function"&&Math.hypot(it.gx-P.x,it.gz-P.z)>120){try{const r=TX.plan(P.x,P.z,it.gx,it.gz);if(r&&r.ok!==false&&r.min!=null)taxi={min:Math.max(1,Math.ceil(r.min)),fare:r.fare||0};}catch(_){}}
  modeC={id:it.id,t:now,rate:G.clockRate,walk,bus,taxi,tp:canTp(),free:bus&&bus.total<walk-1?"bus":"walk"};return modeC;}
function modeBar(it,big){
  if(driving())return `<div class="qmodes"><button type="button" class="qm best" data-mode="drive" data-id="${esc(it.id)}">🚗 ${roadDirections}</button></div>`;
  const m=modesFor(it);if(!m)return "";
  const b=(k,ic,lab,sub,best)=>`<button type="button" class="qm${best?" best":""}" data-mode="${k}" data-id="${esc(it.id)}" title="${esc(lab)}${best?", 자동 이동(G)이 고르는 방법":""}"><span class="mi">${ic}</span><b>${esc(sub)}</b>${big?`<small>${esc(lab)}</small>`:""}</button>`;
  let h=b("walk","🚶","걷기, 자동 이동",m.walk+"분",m.free==="walk");
  if(m.bus)h+=b("bus","🚌",`셔틀, ${m.bus.A.name} → ${m.bus.B.name}`,m.bus.total+"분",m.free==="bus"&&S.bus);
  if(m.taxi)h+=b("taxi","🚕","택시, "+won(m.taxi.fare),m.taxi.min+"분 "+won(m.taxi.fare),false);
  if(m.tp)h+=b("tp","👑","총장 순간이동","즉시",false);
  return `<div class="qmodes${big?" big":""}">${h}</div>`;}
// 한 번에 출발: walk | bus | taxi | tp | auto(돈 안 드는 가장 빠른 쪽)
function go(id,mode){refresh(true);const it=byId.get(id);if(!it)return false;wpMode=mode||"auto";
  if(driving()){track(id,true);ensurePath(it);return !!path;}
  if(mode==="tp")return teleport(id);
  if(mode==="taxi"){const TX=window.Taxi;if(!TX||!TX.go)return false;stop(true);track(id,true);try{if(G.P.inside)G.exitBuilding();}catch(_){}let ok=false;try{ok=TX.go(it.gx,it.gz,it.title.replace(/^📍\s*/,""));}catch(e){console.warn(e);}sfx("click");renderTracker(true);return ok!==false;}
  if(mode==="bus")return autoTo(id,{bus:true});
  if(mode==="walk")return autoTo(id,{bus:false});
  return autoTo(id);}

/* ───────── 웨이포인트: 큰 지도를 눌러 핀 찍기(Shift+클릭, ＋ 경유지 = 순서대로 여러 개), 오른쪽 클릭, 길게 누르기로 지우기 ───────── */
let wps=[],wpSeq=0,wpMode=null,addMode=false,suppressPick=0,mapXf=null,pickShift=false;
const WPC="#7fe3ff";
function wpName(x,z,b){if(b)return b.label||"이름 없는 건물";let best=null,bd=70;for(const p of (G.D&&G.D.poi)||[]){if(!p.n)continue;const d=Math.hypot(p.c[0]-x,p.c[1]-z);if(d<bd){bd=d;best=p.n;}}return best?best+" 근처":"지도에 찍은 곳";}
function wpProvider(){if(!wps.length)return [];const w=wps[0];
  return [{id:w.id,title:"📍 "+w.name,sub:wps.length>1?`웨이포인트 1/${wps.length}, 다음: ${wps[1].name}`:"지도에서 찍은 곳",kind:"side",icon:"📍",col:WPC,x:w.x,z:w.z,b:w.b||undefined,inside:!!w.b,priority:500,r:w.b?9:8,match:[]}];}
function addWp(x,z,append){let b=null;try{b=G.buildingAt(x,z,2);}catch(_){}const w={id:"wp:"+(++wpSeq),x,z,b,name:wpName(x,z,b)};
  if(!append)wps=[w];else wps.push(w);refresh(true);if(!append||wps.length===1)track(wps[0].id,true);else renderTracker(true);sfx("click");return w;}
function delWp(id){const i=wps.findIndex(w=>w.id===id);if(i<0)return;wps.splice(i,1);if(i===0){if(auto&&auto.id===id)stop(true);refresh(true);if(trackedId===id){trackedId=null;track(wps.length?wps[0].id:null,true);}}renderTracker(true);toast("📍 핀을 지웠어요");}
function clearWps(){const ids=wps.map(w=>w.id);wps=[];refresh(true);if(ids.includes(trackedId)){stop(true);trackedId=null;track(null,true);}renderTracker(true);}
function nearestWpPx(cx,cy,maxPx){if(!mapXf)return null;let best=null,bd=maxPx;for(const w of wps){const q=xfTo(w.x,w.z);const d=Math.hypot(q[0]-cx,q[1]-cy);if(d<bd){bd=d;best=w;}}return best;}
const xfTo=(x,z)=>[(x-mapXf.px)*mapXf.s+mapXf.mx,(z-mapXf.pz)*mapXf.s+mapXf.my];
const xfFrom=(sx,sy)=>[(sx-mapXf.mx)/mapXf.s+mapXf.px,(sy-mapXf.my)/mapXf.s+mapXf.pz];
function onMapPick(x,z,pk){if(performance.now()<suppressPick||!G)return;if(G.SM&&G.SM.on)return;
  const w=addWp(x,z,addMode||pickShift);addMode=false;pickShift=false;showPick(w,pk);}
function showPick(w,pk){pk=pk||$("ui-pick");if(!pk||!wps.length)return;const first=byId.get(wps[0].id);if(!first)return;ensurePath(first);modeC=null;
  const idx=wps.indexOf(w);const d=pathLeft(first);
  const html=`<div class="qn-pick"><div class="note">${wps.length>1?`웨이포인트 ${idx+1}/${wps.length}, 1번(${esc(wps[0].name)})부터 순서대로 가요`:`📍 웨이포인트, 여기서 ${distTxt(d)}`}</div>${modeBar(first,true)}
    <div class="qn-pa"><button type="button" data-qa="add" class="${addMode?"on":""}">＋ 경유지 추가</button><button type="button" data-qa="del">🗑 핀 지우기</button>${wps.length>1?`<button type="button" data-qa="clr">모두 지우기</button>`:""}</div>
    <div class="note">Shift+클릭 = 경유지 추가, 오른쪽 클릭/길게 누르기 = 핀 지우기</div></div>`;
  const old=pk.querySelector(".qn-pick");if(old)old.remove();
  if(w.b&&!pk.hidden){pk.insertAdjacentHTML("beforeend",html);const g0=pk.querySelector("#ui-go");if(g0)g0.style.display="none";}
  else{pk.innerHTML=`<h3>📍 ${esc(w.name)}</h3>`+html;pk.hidden=false;}
  const box=pk.querySelector(".qn-pick");
  box.querySelectorAll("[data-mode]").forEach(b=>b.onclick=e=>{e.stopPropagation();try{window.__ui&&__ui.closeMap();}catch(_){}go(b.dataset.id,b.dataset.mode);});
  box.querySelector('[data-qa="add"]').onclick=e=>{e.stopPropagation();addMode=!addMode;e.currentTarget.classList.toggle("on",addMode);if(addMode)toast("지도에서 다음 경유지를 눌러 주세요");};
  box.querySelector('[data-qa="del"]').onclick=e=>{e.stopPropagation();delWp(w.id);pk.hidden=true;};
  const c=box.querySelector('[data-qa="clr"]');if(c)c.onclick=e=>{e.stopPropagation();clearWps();pk.hidden=true;toast("📍 핀을 모두 지웠어요");};}
function hookMapInput(){const mc=$("ui-mapc");if(!mc||mc.__qnIn)return;mc.__qnIn=1;
  let lp=null;
  mc.addEventListener("pointerdown",e=>{pickShift=!!e.shiftKey;if(e.button!==0){suppressPick=performance.now()+700;return;}const r=mc.getBoundingClientRect();const st={x:e.clientX,y:e.clientY,cx:e.clientX-r.left,cy:e.clientY-r.top};
    lp=st;st.t=setTimeout(()=>{if(lp!==st)return;const w=nearestWpPx(st.cx,st.cy,32);if(w){suppressPick=performance.now()+900;delWp(w.id);const pk=$("ui-pick");if(pk)pk.hidden=true;}},650);},true);
  mc.addEventListener("pointermove",e=>{if(lp&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>8){clearTimeout(lp.t);lp=null;}},true);
  mc.addEventListener("pointerup",e=>{if(lp){clearTimeout(lp.t);const st=lp;lp=null;
      // movement.js 의 'mappick'이 없을 때만 직접 좌표를 구한다
      if(!(window.Move&&Move.on&&Move.__qn)&&mapXf&&Math.hypot(e.clientX-st.x,e.clientY-st.y)<8){const q=xfFrom(st.cx,st.cy);setTimeout(()=>onMapPick(q[0],q[1],$("ui-pick")),0);}}},true);
  mc.addEventListener("contextmenu",e=>{e.preventDefault();const r=mc.getBoundingClientRect();const w=nearestWpPx(e.clientX-r.left,e.clientY-r.top,32);if(w){delWp(w.id);const pk=$("ui-pick");if(pk)pk.hidden=true;}});}
function hookMove(){const M=window.Move;if(!M||typeof M.on!=="function"||M.__qn)return;M.__qn=1;M.on("mappick",(x,z,el)=>onMapPick(x,z,el));}

/* ───────── 루프 ───────── */
let lastUI=0,lastSlow=0,started=false;
function slowTick(){const P=G.P;refresh(true);
  // 수업 10분 전: 강의실 최우선
  const urgent=items.find(i=>i.kind==="class"&&i.priority>=1000);
  if(urgent&&!alerted.has(urgent.id)){alerted.add(urgent.id);if(!S.manualOff&&trackedId!==urgent.id)track(urgent.id,true);toast(`⏰ ${urgent.title} ${urgent.startsIn>0?urgent.startsIn+"분 전":"시작"}! ${urgent.b&&urgent.b.label||""}, G로 자동 이동`);sfx("toast");}
  // 추적 중 목표가 사라짐(완료) → 다음 목표
  // 같은 제목의 목표가 id만 바뀌어 다시 나타났으면 완료가 아니다: 조용히 이어서 추적(BUG-020)
  if(trackedId&&!byId.has(trackedId)&&lastTitle){const same=items.find(i=>i.title===lastTitle);if(same){if(arrived.has(trackedId))arrived.add(same.id);trackedId=same.id;S.track=same.id;path=null;if(auto&&auto.id!==same.id)auto.id=same.id;}}
  if(trackedId&&!byId.has(trackedId)){const was=trackedId;const wasAuto=auto&&auto.id===was;if(wasAuto)stop("keep");trackedId=null;path=null;emit("done",was);
    if(S.autoNext&&items.length){const r=recommend()[0];if(r){const wasT=lastTitle;track(r.item.id,true);if(r.item.title!==wasT){toast(`✔ 목표 완료 → 다음 목표: ${r.item.title}`,60000);sfx("good");}}}
    else{renderTracker(true);}}
  if(!S.manualOff&&!trackedId&&items.length&&(S.autoNext||!started)){const sv=S.track&&byId.has(S.track)?S.track:null;track(sv,true);}
  started=true;
  // 도착(직접 걸어서 와도)
  const cur=current();if(cur&&!auto&&arrivedAt(cur))onArrive(cur,false);
  if(cur&&!arrivedAt(cur)&&Math.hypot(P.x-cur.x,P.z-cur.z)>Math.max(40,cur.r*3))arrived.delete(cur.id);}
function loop(now){requestAnimationFrame(loop);if(!G||document.hidden)return;
  try{if(now-lastSlow>1000){lastSlow=now;slowTick();}
    const it=current();ensurePath(it);autoStep();
    if(path?.mode==="drive"&&it?.id===wps[0]?.id&&wps.length>1&&path.left<8)onArrive(it,false);
    draw3D(now);
    if(now-lastUI>180){lastUI=now;layout();drawMini();renderTracker(false);
      if(window.__ui&&__ui.mapOpen){hookBigMap();hookMapInput();}
      if(!window.Move?.__qn)hookMove();
      if(window.GameMenu&&GameMenu.isOpen)decorateMenu();
      {const ah=driving()||!auto||!$("card").hidden;if(autoEl.hidden!==ah)autoEl.hidden=ah;}if(auto){const c=current();const v=auto.leg==="wait"?"셔틀 기다리는 중":auto.leg==="bus"?"셔틀 타는 중":`${S.run?"자동 이동(뛰기)":"자동 이동"}, ${c?c.title:""}, ${c?distTxt(pathLeft(c)):""}`;if(autoTxt.textContent!==v)autoTxt.textContent=v;}}
    drawPin();}catch(e){if(!loop.__w){loop.__w=1;console.warn("QuestNav loop",e);}}}
function onKey(e){if(!G)return;const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;const k=e.key.toLowerCase();
  if(G.SM&&G.SM.on)return;if((window.GameMenu&&GameMenu.isOpen)||document.getElementById("gm-pause")||document.getElementById("gm-title"))return;
  if(k==="g"){auto?stop():autoTo();}
  else if(k==="n"){const L=refresh(true);if(!L.length)return;const i=L.findIndex(x=>x.id===trackedId);const nx=L[(i+1)%L.length];track(nx.id);toast(`🧭 추적: ${nx.title}`);}}
const MOVEK=new Set(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"]);
function onMoveKey(e){if(!auto||!G)return;const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;if(MOVEK.has(e.key.toLowerCase()))stop(false,"방향키 입력으로 자동 이동을 멈췄어요");}
function init(g){G=g;addEventListener("keydown",onMoveKey,true);setTimeout(()=>{const j=$("joy");j&&j.addEventListener("pointerdown",()=>{if(auto)stop(false,"조이스틱 입력으로 자동 이동을 멈췄어요");});},0);try{build3D();}catch(e){console.warn("QuestNav 3D",e);}buildDOM();addEventListener("keydown",onKey);addEventListener("resize",()=>{applyFold();layout();});
  trackedId=null;requestAnimationFrame(loop);}

window.QuestNav={register(fn,name){if(typeof fn!=="function")return ()=>{};const p={fn,name:name||fn.name||"provider"};providers.push(p);lastList=0;return ()=>{const i=providers.indexOf(p);if(i>=0)providers.splice(i,1);lastList=0;};},
  list:()=>refresh(true).slice(),current,track,toggleTrack,untrack,autoTo,stop:()=>stop(),trackPoint,recommend,teleport,go,modes:id=>modesFor(id?byId.get(id):current()),waypoint:(x,z,append)=>addWp(x,z,!!append).id,waypoints:()=>wps.map(w=>({id:w.id,x:w.x,z:w.z,name:w.name})),clearWaypoints:clearWps,refresh:()=>refresh(true),
  on(ev,fn){(listeners[ev]=listeners[ev]||[]).push(fn);},get settings(){return Object.assign({},S);},set,
  get auto(){return auto?{id:auto.id,leg:auto.leg}:null;},path:()=>path?{id:path.id,mode:path.mode,approach:path.approach?.slice()??null,total:path.total,left:path.left,n:path.pts.length,off:path.off,pts:path.pts.map(q=>[q[0],q[1]])}:null,KIND};
const wait=setInterval(()=>{const g=window.__g;if(g&&g.P&&g.scene&&g.camera&&g.astar&&window.THREE){clearInterval(wait);init(g);}},250);
})();
