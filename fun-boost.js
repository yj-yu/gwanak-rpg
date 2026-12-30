/* 재미 더하기 (fun-boost.js) — window.FunBoost
   2026-11-30 밸런스 점검("재미를 극대화할 수 있게"). 벌을 주는 장치 없이 '돌아오면 반갑게, 다음 목표는 또렷하게'.
   1) 휴식 보너스: 게임을 끄거나 창을 내려 두고 실제로 쉰 시간만큼(10분 넘게) 보너스가 모인다. 1시간에 지금 레벨 필요 경험치의 5%,
      최대 40%(약 8시간이면 가득). 모인 동안 얻는 경험치에 50%를 더 준다(보너스가 바닥날 때까지). 연속 접속 같은 조건은 없다.
      endgame의 휴식 안내(☕)를 따라 쉬고 오면 그만큼 보너스가 된다.
   2) 오늘의 첫 걸음: 실제 날짜가 바뀐 뒤 처음 들어오면 휴식 보너스에 필요 경험치의 10%를 더 얹는다(빠진 날이 있어도 손해 없음).
   3) 레벨 이정표: 레벨이 오를 때마다 '다음 목표: Lv 10 1차 전직(2레벨 남음)' 같은 안내. 5레벨마다 이정표 보상(관악페이 Lv×2,000원, 최대 10만 원).
      신분증(역할)마다 한 번씩만.
   4) 파티 따라잡기: 함께하기 파티원이 60m 안에 있고 나보다 5레벨 이상 높으면 내가 얻는 경험치 +25%(15레벨 이상이면 +50%).
      실제 하루에 지금 레벨 필요 경험치만큼까지.
   보너스는 모두 '얻은 경험치'를 1초마다 보고 더한다(rpg.js xp()를 고치지 않음). Balance.pass로 하루 상한을 다시 거치지 않는다(이미 상한을 지난 양에만 붙으므로).
   총장, 치트 판, 자동 테스트(navigator.webdriver, ?fb=1이면 켬)에서는 쉰다.
   저장: RPGSave.register("funboost") {v, pool, ms, party:{d,n}}, 기기 localStorage "gwanak.funboost.v1" {seen, day}(실제 시간 기준).
   API: window.FunBoost = {S, state(), chip(), nextGoal(lv), _tick(), _away(sec)} */
(function(){
"use strict";
if(window.FunBoost)return;
const L=(k,e,...a)=>{let s=window.I18N&&I18N.L?I18N.L(k,e):k;if(a.length){let i=0;s=s.replace(/\{[s#]\}/g,()=>a[i]==null?"":String(a[i++]));}return s;};
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const QUIET=!!navigator.webdriver&&!/[?&]fb=1/.test(location.search);
const LS="gwanak.funboost.v1";
const CFG={AWAY_MIN:600,RATE:0.05,POOL_MAX:0.4,FIRST:0.1,BONUS:0.5,MS_EVERY:5,MS_WON:2000,MS_MAX:100000,PARTY_R:60,PARTY_GAP:5,PARTY_GAP2:15,PARTY_DAY:1.0};
let S={v:1,pool:0,ms:{},party:{d:"",n:0},got:{rest:0,party:0,ms:0}};
let D={seen:0,day:""};try{Object.assign(D,JSON.parse(localStorage.getItem(LS)||"{}"));}catch(_){}
const saveD=()=>{try{localStorage.setItem(LS,JSON.stringify(D));}catch(_){}};
let G=null,A=null,R=null,last=null,hiddenAt=0;
const today=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
const needAt=lv=>T(()=>A.needAt(lv),lv<=10?60+40*lv:lv<=40?460+20*(lv-10):1060+12*(lv-40));
const need=()=>needAt(T(()=>R.lv,1));
const off=()=>QUIET||!R||!R.started||R.role==="president"||T(()=>window.Cheat.free,false);
function note(title,text,icon,logOnly=false){if(QUIET)return;try{if(window.Notify&&Notify.push){Notify.push({type:"reward",title,text:text||"",icon:icon||"✨",priority:1,key:"fb:"+title,logOnly,read:logOnly});return;}}catch(_){}T(()=>G.toast(title+(text?", "+text:"")));}

/* ── 1, 2) 휴식 보너스 ── */
function addPool(frac,capFrac){const n=need(),cap=n*(capFrac||CFG.POOL_MAX);const before=S.pool;S.pool=Math.min(cap,Math.max(S.pool,0)+n*frac);return Math.round(S.pool-before);}
function away(sec){if(off()||!(sec>=CFG.AWAY_MIN))return 0;const add=addPool(sec/3600*CFG.RATE);
  if(add>=5)note(L("☕ 잘 쉬고 왔어요","☕ Welcome back, well rested"),L("휴식 보너스 {#} XP: 다음 경험치에 50% 더","Rest bonus {#} XP: +50% on upcoming XP",Math.round(S.pool)),"☕");return add;}
function firstOfDay(){const d=today();if(D.day===d)return;const was=D.day;D.day=d;saveD();if(!was||off())return;
  const add=addPool(CFG.FIRST,CFG.POOL_MAX+CFG.FIRST);if(add>0)note(L("☀️ 오늘의 첫 걸음","☀️ First steps today"),L("휴식 보너스 +{#} XP. 오늘도 천천히 둘러봐요","Rest bonus +{#} XP. Take your time today",add),"☀️");}

/* ── 3) 레벨 이정표 ── */
const GOALS=[[4,L("처음 1시간 뒤에도 쑥쑥 크는 구간이 이어져요","Fast growth continues past your first hour")],[10,L("1차 전직과 전문 기술 (🏔️ 고학년 수첩)","First job advancement and a specialty skill (🏔️ senior notebook)")],
  [18,L("스킬트리 다섯째 줄","Skill tree row 5")],[20,L("명성, 고레벨 의뢰, 주간 보스","Fame, high-level requests, weekly boss")],[25,L("2차 전직","Second job advancement")],
  [30,L("무한 층 던전 관악 심연 (301동)","Endless dungeon Gwanak Abyss (Bldg 301)")],[40,L("3차 전직과 스킬트리 마지막 줄","Third job advancement and the last skill tree row")]];
function nextGoal(lv){for(const [l,t] of GOALS)if(l>lv)return {lv:l,t};const l=Math.floor(lv/10)*10+10;return {lv:l,t:L("명성 등급과 학기 유산을 이어 쌓기","Keep stacking fame ranks and semester legacies")};}
function msReward(lv){return Math.min(CFG.MS_MAX,lv*CFG.MS_WON);}
function onLevel(lv){if(off())return;const g=nextGoal(lv);const left=g.lv-lv;
  let txt=L("다음 목표: Lv {#} {s} ({#}레벨 남음)","Next goal: Lv {#} {s} ({#} levels to go)",g.lv,g.t,left);
  const k=R.role+":"+lv;
  if(lv%CFG.MS_EVERY===0&&!S.ms[k]){S.ms[k]=1;const won=msReward(lv);
    T(()=>{const B=window.Balance;if(B&&B.pass)B.pass(()=>{G.P.pay+=won;});else G.P.pay+=won;});S.got.ms+=won;
    note(L("🎉 Lv {#} 이정표","🎉 Lv {#} milestone",lv),L("관악페이 +{#}원. {s}","+{#} won GwanakPay. {s}",won.toLocaleString(),txt),"🎉");return;}
  note(L("🧭 Lv {#} 달성","🧭 Reached Lv {#}",lv),txt,"🧭",true);}

/* ── 4) 파티 따라잡기 ── */
function partyRate(){const NW=window.NetWho;if(!NW||!NW.party)return 0;const pt=T(()=>NW.party(),null);if(!pt||!pt.m||pt.m.length<2)return 0;
  const ps=T(()=>NW._people().list,[])||[];const P=G.P;let gap=0;
  for(const id of pt.m){const p=ps.find(q=>q.id===id);if(!p||p.x==null||Math.hypot(p.x-P.x,p.z-P.z)>CFG.PARTY_R)continue;gap=Math.max(gap,(+p.lv||1)-R.lv);}
  return gap>=CFG.PARTY_GAP2?0.5:gap>=CFG.PARTY_GAP?0.25:0;}

/* ── 얻은 경험치 지켜보기 ── */
function snap(){return {lv:R.lv,xp:R.xp,role:R.role};}
function gained(a,b){if(a.role!==b.role)return null;if(b.lv===a.lv)return b.xp-a.xp;if(b.lv<a.lv||b.lv-a.lv>2)return null;
  let g=needAt(a.lv)-a.xp;for(let l=a.lv+1;l<b.lv;l++)g+=needAt(l);return g+b.xp;}
function give(n,why){n=Math.round(n);if(n<1)return 0;const B=window.Balance;const f=()=>A.xp(Math.max(1,Math.round(n/T(()=>A.mulEff(),1))),why);
  T(()=>{if(B&&B.pass)B.pass(f);else f();});return n;}
let acc={rest:0,party:0};
function tick(){if(!R||!R.started){last=null;return;}if(off()){last=snap();return;}
  if(!last){last=snap();return;}const now=snap();const g=gained(last,now);last=now;
  if(g==null||g<=0||g>3*needAt(now.lv))return;   // 불러오기, 역할 바꾸기, 큰 덩어리(전직 등)는 건너뛴다
  if(S.pool>0){const b=Math.min(S.pool,g*CFG.BONUS);S.pool-=b;acc.rest+=b;if(S.pool<0.5){S.pool=0;}}
  const pr=partyRate();if(pr>0){const d=today();if(S.party.d!==d)S.party={d,n:0};const room=Math.max(0,need()*CFG.PARTY_DAY-S.party.n);const b=Math.min(room,g*pr);S.party.n+=b;acc.party+=b;}
  if(acc.rest>=1){const n=Math.floor(acc.rest);acc.rest-=n;give(n,L("휴식 보너스","Rest bonus"));S.got.rest+=n;if(S.pool===0)note(L("휴식 보너스를 다 썼어요","Rest bonus used up"),L("쉬고 오면 다시 모여요","It refills while you take a break"),"☕");}
  if(acc.party>=1){const n=Math.floor(acc.party);acc.party-=n;give(n,L("파티 따라잡기","Party catch-up"));S.got.party+=n;}
  last=snap();}
function chip(){if(off()||!(S.pool>=1))return "";return L("😴 휴식 +50% ({#} XP)","😴 Rested +50% ({#} XP)",Math.round(S.pool));}
function state(){return {pool:Math.round(S.pool),max:Math.round(need()*CFG.POOL_MAX),party:partyRate(),next:R&&nextGoal(R.lv),got:{...S.got},day:D.day,off:off()};}

/* ── 연결 ── */
function boot(){G=window.__g;A=window.RPG&&window.RPG._;R=window.__rpg;if(!G||!G.P||!A||!R||!window.RPGX||!window.RPGSave){setTimeout(boot,300);return;}
  try{RPGSave.register("funboost",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign({v:1,pool:0,ms:{},party:{d:"",n:0},got:{rest:0,party:0,ms:0}},o);}last=null;}});}catch(_){}
  const X=window.RPGX;const bl=X.levelUp;X.levelUp=(...a)=>{const r=bl?bl(...a):undefined;try{onLevel(+a[0]);}catch(e){console.warn("[FunBoost]",e);}return r;};
  let started=false;
  setInterval(()=>{if(!R.started)return;
    if(!started){started=true;if(D.seen)away((Date.now()-D.seen)/1000);firstOfDay();}
    if(!document.hidden){D.seen=Date.now();if(Math.floor(D.seen/1000)%15===0)saveD();}
    tick();},1000);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){hiddenAt=Date.now();D.seen=hiddenAt;saveD();}else if(hiddenAt){const s=(Date.now()-hiddenAt)/1000;hiddenAt=0;if(started)away(s);firstOfDay();}});
  addEventListener("beforeunload",()=>{D.seen=Date.now();saveD();});
  console.log("[FunBoost] ready");}
window.FunBoost={get S(){return S;},CFG,state,chip,nextGoal,msReward,_tick:tick,_away:away,_first:firstOfDay,_gained:gained};
boot();
})();
