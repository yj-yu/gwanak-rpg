/* 알림 공통 (ui-notify.js) — window.Notify
   여러 모듈이 각자 띄우던 알림을 한곳으로 모은다.
   - 토스트: 오른쪽 위(미니맵 왼쪽)에 최대 3개, 저절로 사라짐. 같은 종류, 같은 글은 '×3'으로 묶는다.
   - 중요도 3단계: 1 일반(토스트), 2 중요(토스트, 조금 더 오래), 3 긴급(화면 위 가운데 배너, 예: 공동 보스 등장).
   - 알림 센터(🔔, 안 읽은 수 배지): 사라진 알림 기록, 종류별 탭(퀘스트, 보상, 친구/채팅, 보스/이벤트, 시스템), 모두 읽음,
     종류별 끄기(토스트 안 띄우고 기록만), 소리 끄기, 방해 금지(중요 이상만). 전투(부수기), 레이싱, 튜토리얼 중엔 자동으로 중요 이상만.
   - 기존 알림은 고치지 않고 받아 온다: __g.toast(...)는 Notify로 보내는 얇은 감싸개, 본체 안쪽 toast(), floatXP가 #toasts에 넣는 줄은
     잠깐 넣었다가(효과음, balance의 XP 표시 고침이 먼저 돈다) 바로 Notify로 옮긴다. core-loop 배너(.cl-banner)는 기록만 남긴다.
   - 알림을 누르면 action(함수) 실행, 없으면 종류별 기본 동작(퀘스트 → 퀘스트 탭, 보상 → 업적, 친구 → 채팅, 이벤트 → 지도의 그 장소).

   사용법:
     Notify.push({type:"quest"|"reward"|"social"|"event"|"system", title:"짧은 제목", text:"한 줄(선택)", icon:"📜",
                  priority:1|2|3, action:()=>{...} 또는 "quests"(게임 메뉴 탭 이름)|"map"|"chat"|"event", key:"묶음 키(선택)",
                  silent:true(소리 없이), logOnly:true(토스트 없이 기록만)}) → id
     Notify.dnd(on?) 방해 금지 켜기/끄기, Notify.busy(reason, on) 다른 모듈이 '지금 바쁨'(레이싱 등) 알리기
     Notify.open(tab?) 알림 센터 열기, Notify.close(), Notify.list(), Notify.unread, Notify.readAll(), Notify.on("push", fn)
   저장 localStorage "gwanak.notify.v1" {mute:{type:true}, snd:{type:false}, dnd, log:[최근 120개]} */
(()=>{
if(window.Notify)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const KEY="gwanak.notify.v1";
const TYPES=[["quest","📜","퀘스트"],["reward","🏅","보상"],["social","💬","친구, 채팅"],["event","⚔️","보스, 이벤트"],["system","⚙️","시스템"]];
const TN=Object.fromEntries(TYPES.map(t=>[t[0],t]));
let S={mute:{},snd:{},dnd:false,log:[],seen:0};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o)S=Object.assign(S,o);}catch(_){}
S.log=(S.log||[]).slice(0,120);
let sT=0;const save=()=>{clearTimeout(sT);sT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify({mute:S.mute,snd:S.snd,dnd:S.dnd,seen:S.seen,log:S.log.slice(0,120).map(x=>({id:x.id,type:x.type,title:x.title,text:x.text,icon:x.icon,priority:x.priority,at:x.at,n:x.n,read:x.read,act:typeof x.action==="string"?x.action:undefined}))}));}catch(_){}},500);};
let seq=Date.now()%1e6;const subs=[];const busyR=new Set();
const calm=()=>!!(window.__uiPrefs&&__uiPrefs.calm);
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const autoBusy=()=>{const b=document.body;if(!b)return false;return b.classList.contains("smash")||b.classList.contains("tut-on")||b.classList.contains("racing")||busyR.size>0;};
const quiet=()=>S.dnd||autoBusy();

function css(){if($("nt-css"))return;const s=document.createElement("style");s.id="nt-css";s.textContent=`
#toasts{opacity:0!important;pointer-events:none!important}
#nt-stack{position:fixed;z-index:12;top:calc(10px + env(safe-area-inset-top,0px));right:var(--hud-toast-right,calc(max(10px,env(safe-area-inset-right,0px)) + 196px));width:min(300px,calc(100vw - 20px));display:flex;flex-direction:column;gap:6px;pointer-events:none}
.nt-t{pointer-events:auto;display:flex;gap:8px;align-items:flex-start;background:#17222cf2;border:1px solid var(--line,#3a4b5c);border-left:4px solid var(--nc,#f0b33a);border-radius:10px;padding:7px 9px 7px 8px;color:var(--ink,#f3ecd9);font:13px/1.4 var(--body,system-ui);box-shadow:0 6px 18px #0007;cursor:pointer;position:relative}
.nt-t .ic{font-size:17px;line-height:1.2;flex:none}
.nt-t .tx{flex:1;min-width:0}.nt-t b{font-weight:600;display:block;overflow:hidden;text-overflow:ellipsis}.nt-t .s{color:var(--muted,#a7b3bd);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nt-t .n{flex:none;align-self:center;font:700 12px var(--body,system-ui);background:var(--nc,#f0b33a);color:#1b2733;border-radius:999px;padding:1px 7px}
.nt-t .x{position:absolute;right:3px;top:2px;background:none;border:0;color:var(--muted,#a7b3bd);font-size:12px;min-width:22px;min-height:22px;padding:0;opacity:0}
.nt-t:hover .x{opacity:1}
.nt-t.p2{border-color:var(--nc);background:#1d2b37f5}
@media (prefers-reduced-motion:no-preference){.nt-t{animation:ntIn .22s ease-out}.nt-t.out{animation:ntOut .25s ease-in forwards}}
body.ui-calm .nt-t{animation:none!important}
@keyframes ntIn{from{transform:translateX(16px);opacity:0}}@keyframes ntOut{to{transform:translateX(16px);opacity:0}}
#nt-banner{position:fixed;z-index:40;left:50%;top:calc(56px + env(safe-area-inset-top,0px));transform:translateX(-50%);min-width:min(420px,calc(100vw - 20px));max-width:calc(100vw - 20px);display:flex;gap:12px;align-items:center;background:linear-gradient(90deg,#3b1714f2,#5a211cf2);border:2px solid #e5534b;border-radius:14px;padding:10px 14px;color:#fff;font:14px/1.4 var(--body,system-ui);box-shadow:0 10px 36px #000a;cursor:pointer}
#nt-banner .ic{font-size:28px}#nt-banner b{font-family:var(--display,system-ui);font-weight:400;font-size:21px;display:block}
#nt-banner .go{margin-left:auto;background:#e5534b;color:#fff;border-color:#e5534b;min-height:40px;padding:0 14px;font-weight:600}
.nt-bell{position:relative}
.nt-bell .nb{position:absolute;top:-5px;right:-6px;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:#e5534b;color:#fff;font:700 10.5px/17px var(--body,system-ui);text-align:center}
.nt-bell .nb:empty{display:none}
.nt-bell.dnd::after{content:"🌙";position:absolute;left:-6px;bottom:-5px;font-size:10px}
#nt-center .ui-sheet{width:min(520px,100%);height:min(640px,100%)}
#nt-center .nt-tabs{display:flex;gap:4px;overflow-x:auto;padding:8px 12px 0;scrollbar-width:none}
#nt-center .nt-tabs button{flex:none;min-height:36px;border-radius:999px;padding:0 12px;font-size:13px}
#nt-center .nt-tabs button.on{background:var(--amber,#f0b33a);color:#1b2733;border-color:var(--amber,#f0b33a)}
#nt-center .nt-tabs .c{font-size:11px;opacity:.75;margin-left:3px}
#nt-list{flex:1;overflow:auto;padding:8px 12px;display:flex;flex-direction:column;gap:5px}
#nt-list .nt-r{display:flex;gap:9px;align-items:flex-start;text-align:left;border-radius:10px;padding:8px 10px;background:#ffffff08;border:1px solid transparent;font-size:13.5px;line-height:1.4;min-height:44px}
#nt-list .nt-r.new{border-color:#f0b33a66;background:#f0b33a12}
#nt-list .nt-r .ic{font-size:18px;flex:none}#nt-list .nt-r .tx{flex:1;min-width:0}#nt-list .nt-r .s{color:var(--muted,#a7b3bd);font-size:12px}
#nt-list .nt-r .tm{flex:none;color:var(--muted,#a7b3bd);font-size:11px;white-space:nowrap}
#nt-list .nt-r.p3{border-left:3px solid #e5534b}#nt-list .nt-r.p2{border-left:3px solid #f0b33a}
#nt-list .empty{color:var(--muted,#a7b3bd);padding:24px 4px;text-align:center}
#nt-center .nt-foot{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 12px 12px;border-top:1px solid var(--line,#3a4b5c)}
#nt-center .nt-foot button{min-height:40px}
#nt-set{padding:4px 12px 10px;display:grid;grid-template-columns:1fr auto auto;gap:4px 12px;align-items:center;font-size:13px;border-top:1px dashed var(--line,#3a4b5c)}
#nt-set label{display:flex;gap:5px;align-items:center;cursor:pointer;min-height:36px}
#nt-set input{width:18px;height:18px;accent-color:var(--amber,#f0b33a)}
body.ui-clean #nt-stack{display:none!important}
body.nt-intro .cl-banner{display:none!important}
@media (max-width:760px),(max-height:500px) and (pointer:coarse){
 #nt-stack{top:calc(var(--hud-right-b,170px) + 6px);right:max(8px,env(safe-area-inset-right,0px));width:min(250px,64vw)}
 .nt-t{font-size:12.5px;padding:5px 8px;align-items:center}
 .nt-t .s,.nt-t .x{display:none}.nt-t b{white-space:nowrap}.nt-t .ic{font-size:15px}
 #nt-banner{top:auto;bottom:calc(var(--hud-bar-h,64px) + 210px + env(safe-area-inset-bottom,0px))}
}`;document.head.appendChild(s);}

/* 종류 짐작(옛 알림 글에서) */
function guess(t){
  if(/업적 배지|칭호|레벨|Lv ?\d|XP|원$|\+\d+원|보상|스티커|★|획득|받았|도감|빛알|스탬프/.test(t))return /배지|칭호|레벨 ?업|Lv ?\d+ ?달성/.test(t)?["reward",2]:["reward",1];
  if(/보스|번개 모임|공동|격파/.test(t))return ["event",/등장|나타/.test(t)?3:2];
  if(/^퀘스트|부탁|의뢰|수업|결석|출석|목표|도착|과제|임무|이야기/.test(t))return ["quest",/결석/.test(t)?2:1];
  if(/님이|접속|채팅|하이파이브|쪽지|친구|인사/.test(t))return ["social",1];
  return ["system",1];}
const ICON={quest:"📜",reward:"🏅",social:"💬",event:"⚔️",system:"🔔"};
const COL={quest:"#7f9cff",reward:"#f0b33a",social:"#6fd69a",event:"#e5534b",system:"#a7b3bd"};

function defAction(n){const a=n.action;try{
  if(typeof a==="function")return a();
  const GM=window.GameMenu;
  if(typeof a==="string"){if(a==="map")return window.__ui&&__ui.openMap();if(a==="chat"){const t=$("ui-chatTog");if(t&&document.body.classList.contains("ui-chat-min"))t.click();return;}
    if(a==="event")return window.__ui&&__ui.showEvent&&__ui.showEvent();if(a==="today")return window.CoreLoop&&CoreLoop.today();if(GM&&GM.tabs&&GM.tabs.includes(a))return GM.open(a);}
  if(n.type==="quest")return GM&&GM.open("quests");if(n.type==="reward")return GM&&GM.open("ach");if(n.type==="event")return window.__ui&&__ui.showEvent&&__ui.showEvent();
  if(n.type==="social"){const t=$("ui-chatTog");if(t&&document.body.classList.contains("ui-chat-min"))t.click();else if(window.__net&&__net.openLobby)__net.openLobby();}}catch(e){console.warn("notify action",e);}}

/* 토스트 */
let stack=null;const live=[];
function stackEl(){if(!stack){css();stack=document.createElement("div");stack.id="nt-stack";stack.setAttribute("aria-live","polite");document.body.appendChild(stack);}return stack;}
const norm=s=>String(s||"").replace(/[\d,]+(\.\d+)?/g,"#").replace(/\s+/g," ").trim();
function toastOf(n){const key=n.key||(n.type+"|"+norm(n.title));
  const ex=live.find(t=>t.key===key);
  if(ex){ex.n++;ex.data=n;ex.el.querySelector("b").textContent=n.title;const s=ex.el.querySelector(".s");if(s)s.textContent=n.text||"";ex.el.querySelector(".n").textContent="×"+ex.n;ex.el.querySelector(".n").hidden=false;clearTimeout(ex.t);ex.t=setTimeout(()=>drop(ex),life(n));return;}
  const el=document.createElement("div");el.className="nt-t"+(n.priority>=2?" p2":"");el.style.setProperty("--nc",COL[n.type]||"#f0b33a");el.setAttribute("role","status");
  el.innerHTML=`<span class="ic">${E(n.icon||ICON[n.type])}</span><span class="tx"><b>${E(n.title)}</b>${n.text?`<span class="s">${E(n.text)}</span>`:""}</span><span class="n" hidden></span><button type="button" class="x" aria-label="알림 닫기">✕</button>`;
  const t={key,el,n:1,data:n};el.onclick=e=>{if(e.target.closest(".x")||isPhone()){drop(t);return;}drop(t);markRead(n.id);defAction(t.data);};
  stackEl().appendChild(el);live.push(t);t.t=setTimeout(()=>drop(t),life(n));
  while(live.length>(isPhone()?2:3))drop(live[0],true);}
const isPhone=()=>matchMedia("(max-width:760px),(max-height:500px) and (pointer:coarse)").matches;
// 휴대폰은 맨 위 한 줄에 하나씩, 더 짧게(화면을 오래 가리지 않게). 놓친 알림은 🔔 알림 센터에 남는다
const life=n=>isPhone()?(n.priority>=2?3600:2400):(n.priority>=2?6000:3800);
function drop(t,now){const i=live.indexOf(t);if(i<0)return;live.splice(i,1);clearTimeout(t.t);if(now||calm()){t.el.remove();return;}t.el.classList.add("out");setTimeout(()=>t.el.remove(),260);}

/* 첫 입장 조용히: 로딩, 모드, 정문 카드 동안 쌓이던 알림(한순간 10개)이 들어가자마자 줄줄이 뜨던 것을 막는다 */
const T0=Date.now();let startedAt=0;
function intro(){if(navigator.webdriver)return false;const r=window.__rpg;const now=Date.now();
  if(now-T0>180000)return false;
  if(!r||!r.started){startedAt=0;return true;}
  if(!startedAt)startedAt=now;
  const c=$("card");if(c&&!c.hidden&&now-startedAt<8000)startedAt=now;// 시작 직후 이어지는 안내 카드가 열려 있으면 그만큼 미룬다
  const on=now-startedAt<25000;document.body.classList.toggle("nt-intro",on);return on;}
setInterval(()=>{if(document.body&&!intro())document.body.classList.remove("nt-intro");},2000);
/* 토스트 간격: 휴대폰은 한 번에 한 줄이라 몰려 오면 앞의 것을 읽기도 전에 밀려난다. 2초 간격으로 세우고 밀린 것은 최근 2개만 */
let lastT=0,pend=[],pendT=0;
function pace(n){if(!isPhone())return toastOf(n);const now=Date.now(),key=n.key||(n.type+"|"+norm(n.title));
  if(live.some(t=>t.key===key))return toastOf(n);
  if(now-lastT>=2000&&!pend.length){lastT=now;return toastOf(n);}
  pend=pend.filter(x=>(x.key||(x.type+"|"+norm(x.title)))!==key);pend.push(n);
  pend.sort((a,b)=>b.priority-a.priority);if(pend.length>2)pend.length=2;
  if(!pendT)pendT=setTimeout(flushPend,Math.max(200,2000-(now-lastT)));}
function flushPend(){pendT=0;const n=pend.shift();if(!n)return;lastT=Date.now();toastOf(n);if(pend.length)pendT=setTimeout(flushPend,2000);}

/* 긴급 배너 */
let bannerT=0;
function banner(n){css();let b=$("nt-banner");if(!b){b=document.createElement("div");b.id="nt-banner";b.setAttribute("role","alert");document.body.appendChild(b);}
  b.innerHTML=`<span class="ic">${E(n.icon||"⚠️")}</span><span><b>${E(n.title)}</b>${E(n.text||"")}</span><button type="button" class="go">${n.action?"보러 가기":"확인"}</button>`;b.hidden=false;
  const close=()=>{b.hidden=true;clearTimeout(bannerT);};b.onclick=e=>{close();markRead(n.id);if(n.action||n.type==="event")defAction(n);};
  clearTimeout(bannerT);bannerT=setTimeout(close,7000);}

/* 기록, 센터 */
function push(o){if(!o)return null;if(typeof o==="string")o={title:o};
  const n={id:++seq,type:TN[o.type]?o.type:"system",title:String(o.title||o.text||""),text:o.title?(o.text||""):"",icon:o.icon||"",priority:Math.max(1,Math.min(3,o.priority|0||1)),action:o.action,key:o.key,at:Date.now(),n:1,read:false};
  if(!n.title)return null;
  const uoOff=!!(window.UIOpt&&UIOpt.noteOff&&UIOpt.noteOff(n.type,n.title+" "+n.text));// 설정 창 표시 › 알림 종류별 끄기(ui-options.js)
  // 같은 글이 3초 안에 다시 오면 기록은 하나로(×n)
  const last=S.log[0];if(last&&last.type===n.type&&norm(last.title)===norm(n.title)&&n.at-last.at<3000){last.n=(last.n||1)+1;last.at=n.at;last.title=n.title;last.read=false;n.id=last.id;}
  else{S.log.unshift(n);if(S.log.length>120)S.log.length=120;}
  const muted=!!S.mute[n.type];const q=quiet()&&n.priority<2;
  // 처음 들어온 직후(역할 고르기 전, 고른 뒤 25초)는 긴급 말고는 기록만. 시스템 안내는 읽은 것으로 둬서 🔔 숫자도 부풀리지 않는다
  const hush=intro()&&n.priority<3;if(hush&&n.priority<2)n.read=true;
  if(!o.logOnly&&!uoOff&&!muted&&!q&&!hush&&!document.body.classList.contains("tour-photo")){if(n.priority>=3)banner(n);else pace(n);}
  if(!o.silent&&!o.legacy&&!S.snd[n.type]&&!(q||muted||hush))snd(n.priority>=3?"bossAppear":n.type==="reward"?"badge":"toast");
  save();bell();if(centerOpen)renderList();for(const f of subs)try{f(n);}catch(_){}
  return n.id;}
function markRead(id){const x=S.log.find(l=>l.id===id);if(x&&!x.read){x.read=true;save();bell();}}
function readAll(){for(const x of S.log)x.read=true;save();bell();if(centerOpen)renderList();}
const unread=()=>S.log.reduce((a,x)=>a+(x.read?0:1),0);
function bell(){const n=unread();for(const b of document.querySelectorAll(".nt-bell")){const nb=b.querySelector(".nb");if(nb)nb.textContent=n?(n>99?"99+":String(n)):"";b.classList.toggle("dnd",quiet());b.title="알림 센터"+(n?`, 안 읽은 ${n}개`:"")+(quiet()?", 방해 금지":"");}}
function bellBtn(cls){const b=document.createElement("button");b.type="button";b.className="nt-bell "+(cls||"");b.innerHTML=`<span aria-hidden="true">🔔</span><span class="nb"></span>`;b.setAttribute("aria-label","알림 센터");b.onclick=e=>{e.stopPropagation();centerOpen?close():open();};setTimeout(bell,0);return b;}

let centerEl=null,centerOpen=false,tab="all",showSet=false;
function open(t){css();if(t)tab=t;if(!centerEl){centerEl=document.createElement("div");centerEl.id="nt-center";centerEl.className="ui-ov";centerEl.setAttribute("role","dialog");centerEl.setAttribute("aria-label","알림 센터");
    centerEl.innerHTML=`<div class="ui-sheet"><div class="ui-head"><h2>🔔 알림</h2><span class="sp"></span><button type="button" id="nt-dnd" aria-pressed="false">🌙 방해 금지</button><button type="button" class="ui-x" id="nt-x" aria-label="알림 닫기">✕</button></div>
      <div class="nt-tabs" role="tablist"></div><div id="nt-list"></div><div id="nt-set" hidden></div>
      <div class="nt-foot"><button type="button" id="nt-all">모두 읽음</button><button type="button" id="nt-clear">기록 지우기</button><span style="flex:1"></span><button type="button" id="nt-setb">⚙ 종류별 설정</button></div></div>`;
    document.body.appendChild(centerEl);centerEl.addEventListener("click",e=>{if(e.target===centerEl)close();});$("nt-x").onclick=close;
    $("nt-all").onclick=readAll;$("nt-clear").onclick=()=>{S.log=[];save();bell();renderList();};
    $("nt-setb").onclick=()=>{showSet=!showSet;renderSet();};$("nt-dnd").onclick=()=>{dnd(!S.dnd);};}
  centerEl.hidden=false;centerOpen=true;renderList();renderSet();snd("open");}
function close(){if(!centerEl||!centerOpen)return;centerEl.hidden=true;centerOpen=false;readAll();snd("close");}
function renderList(){if(!centerEl)return;const tabs=centerEl.querySelector(".nt-tabs");const cnt=t=>S.log.filter(x=>!x.read&&(t==="all"||x.type===t)).length;
  tabs.innerHTML=[["all","📋","전체"],...TYPES].map(t=>`<button type="button" role="tab" data-t="${t[0]}" class="${tab===t[0]?"on":""}" aria-selected="${tab===t[0]}">${t[1]} ${t[2]}${cnt(t[0])?`<span class="c">${cnt(t[0])}</span>`:""}</button>`).join("");
  tabs.querySelectorAll("button").forEach(b=>b.onclick=()=>{tab=b.dataset.t;renderList();});
  const d=$("nt-dnd");d.classList.toggle("on",!!S.dnd);d.setAttribute("aria-pressed",String(!!S.dnd));d.title=autoBusy()?"지금은 자동으로 중요 알림만 보여요(전투, 레이싱, 튜토리얼)":"켜면 중요, 긴급 알림만 토스트로 보여요";
  const L=S.log.filter(x=>tab==="all"||x.type===tab);const el=$("nt-list");
  if(!L.length){el.innerHTML=`<div class="empty">알림이 없어요.</div>`;return;}
  const ago=t=>{const s=Math.round((Date.now()-t)/1000);return s<60?"방금":s<3600?Math.floor(s/60)+"분 전":s<86400?Math.floor(s/3600)+"시간 전":Math.floor(s/86400)+"일 전";};
  el.innerHTML=L.slice(0,80).map(x=>`<button type="button" class="nt-r${x.read?"":" new"} p${x.priority}" data-id="${x.id}"><span class="ic">${E(x.icon||ICON[x.type])}</span><span class="tx">${E(x.title)}${x.n>1?` <b style="color:var(--amber)">×${x.n}</b>`:""}${x.text?`<br><span class="s">${E(x.text)}</span>`:""}</span><span class="tm">${ago(x.at)}</span></button>`).join("");
  el.querySelectorAll(".nt-r").forEach(b=>b.onclick=()=>{const x=S.log.find(l=>l.id===+b.dataset.id);if(!x)return;markRead(x.id);close();defAction({type:x.type,action:x.action||x.act});});}
function renderSet(){if(!centerEl)return;const el=$("nt-set");el.hidden=!showSet;if(!showSet)return;
  el.innerHTML=`<b style="grid-column:1/-1;margin-top:6px">종류별 설정</b><span></span><span class="note">토스트</span><span class="note">소리</span>`+TYPES.map(t=>`<span>${t[1]} ${t[2]}</span><label><input type="checkbox" data-m="${t[0]}" ${S.mute[t[0]]?"":"checked"}>보이기</label><label><input type="checkbox" data-s="${t[0]}" ${S.snd[t[0]]?"":"checked"}>소리</label>`).join("")+`<p class="note" style="grid-column:1/-1;margin:4px 0 0">끈 종류도 알림 센터 기록에는 남아요. 긴급 알림(보스 등장)은 방해 금지에서도 보여요.</p>`;
  el.querySelectorAll("[data-m]").forEach(i=>i.onchange=()=>{S.mute[i.dataset.m]=!i.checked;save();});
  el.querySelectorAll("[data-s]").forEach(i=>i.onchange=()=>{S.snd[i.dataset.s]=!i.checked;save();});}
function dnd(on){S.dnd=on===undefined?!S.dnd:!!on;save();bell();if(centerOpen)renderList();return S.dnd;}
addEventListener("keydown",e=>{if(e.key==="Escape"&&centerOpen){close();e.stopImmediatePropagation();}},true);

/* 옛 알림 받아 오기 */
function legacy(text,cls){text=String(text||"").trim();if(!text)return;const [type,pr]=guess(text);
  // 첫 글자가 그림 문자면 아이콘으로
  const m=text.match(/^(\p{Extended_Pictographic}️?)\s*/u);let icon="",title=text;if(m){icon=m[1];title=text.slice(m[0].length);}
  if(cls&&/t-bad/.test(cls)&&type==="system")return push({type:"system",title,icon:icon||"⚠️",priority:2,legacy:true});
  push({type,title,icon,priority:pr,legacy:true,action:type==="quest"&&/^퀘스트/.test(text)?"quests":undefined});}
function hookToasts(){const T=$("toasts");if(!T||T.__nt)return !!T;T.__nt=1;
  const orig=T.appendChild.bind(T);
  T.appendChild=function(n){try{const text=n&&n.textContent||"";const [type]=guess(text);
      // 꺼 둔 종류, 방해 금지 중 일반 알림은 소리(audio.js 관찰자)도 나지 않게 아예 넣지 않는다
      if(text&&(S.mute[type]||S.snd[type]||(quiet()&&guess(text)[1]<2))){legacy(text,n.className);return n;}}catch(_){}
    const r=orig(n);setTimeout(()=>{if(n.parentNode===T){const t=n.textContent;const c=n.className;n.remove();legacy(t,c);}},0);return r;};
  return true;}
function hookG(){const g=window.__g;if(!g||g.__ntToast)return !!(g&&g.__ntToast);g.__ntToast=1;const o=g.toast;
  // 다른 모듈이 부르는 __g.toast: 그대로 본체 toast로 보내면 위 hookToasts가 받아 온다(효과음, XP 표시 고침 유지)
  g.toast=function(t){return o.apply(this,arguments);};g.toast.__orig=o;return true;}
function hookBanners(){if(!window.MutationObserver||!document.body)return;
  new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(!n.classList)continue;
    if(n.classList.contains("cl-banner")){const t=(n.innerText||n.textContent||"").replace(/\s*\n\s*/g,", ").trim();if(t)push({type:"reward",title:t.slice(0,80),priority:2,logOnly:true,silent:true,action:"journey"});}}}).observe(document.body,{childList:true});}
function hookNet(){const N=window.__net;if(!N||!N.on||N.__nt)return !!(N&&N.__nt);N.__nt=1;
  try{N.on("event",e=>{if(!e)return;
    if(e.t==="bossUp")push({type:"event",priority:3,icon:"⚔️",title:"공동 보스 등장!",text:(e.name||"")+(e.spot?" @ "+e.spot:"")+", 다 같이 F로 공격",action:"event",key:"boss"});
    else if(e.t==="bossDown")push({type:"event",priority:2,icon:"🏆",title:"공동 보스 격파!",text:e.name||""});
    else if(e.t==="meetup")push({type:"event",priority:2,icon:"⚡",title:"번개 모임이 열렸어요",text:e.spot?e.spot+"에 10분 안에 모이기":"",action:"event",key:"meet"});
    else if(e.t==="join"&&e.name)push({type:"social",icon:"👋",title:e.name+"님이 들어왔어요",key:"join"});});}catch(_){}
  try{N.on("chat",m=>{if(!m||m.quiet||m.sys||(m.at&&Date.now()-m.at>20000))return;let me=null;try{me=N.me();}catch(_){}if(me&&m.id===me.id)return;
    push({type:"social",icon:"💬",title:(m.name||"누군가")+": "+String(m.m||"").slice(0,60),logOnly:true,silent:true,action:"chat",key:"chat"});});}catch(_){}
  return true;}
function boot(){css();stackEl();let n=0;const t=setInterval(()=>{const a=hookToasts(),b=hookG(),c=hookNet();if((a&&b&&c)||++n>120)clearInterval(t);},500);hookBanners();setInterval(bell,5000);}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();

window.Notify={push,open,close,dnd,busy(r,on){if(on)busyR.add(r);else busyR.delete(r);bell();},list:()=>S.log.slice(),get unread(){return unread()},readAll,bellBtn,
  on:(ev,fn)=>{if(ev==="push")subs.push(fn);},types:TYPES.map(t=>t[0]),get isOpen(){return centerOpen},_guess:guess};
})();
