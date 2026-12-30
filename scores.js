/* 랭킹과 리더보드 (scores.js) — window.Scores
   사용자 "수집 뿐만 아니라 랭킹도 만들어두자. 리더보드랑", "각 미니 게임에 랭킹도 넣어줘", "참여를 유도하면서 중독적으로".
   - 기록 모으기: 각 모듈이 이미 저장한 값(도감, 전설, 레이싱, 고학년 수첩, 미니게임 최고점 등)을 필요할 때만 읽는다(매 프레임 아님).
     새 놀이는 Scores.report(kind, value, {better:'high'|'low', unit, name}) 또는 PlayKit.score(...), 'gwanak:score' 이벤트로 보낸다.
   - 서버(함께하기): 바뀐 기록만 묶어서 {t:"score"}로 보낸다(40초 넘게 간격, 연결돼 있고 치트가 꺼져 있을 때만).
     순위는 화면을 열었을 때만 {t:"rank"}로 묻고 30초 동안 기억한다. 서버가 모르는 종류(server/rank.js 표에 없는 것)는 이 기기 랭킹에만.
   - 혼자 하기: 서버에 보내지 않고 '이 기기 랭킹'(내 기록과 명예의 벽)으로 보여 준다.
   - 화면: 아래 행동 줄의 🏆 랭킹(순위 변동, 새 기록이면 작은 배지, Scores.badge). 분야(성장, 수집, 기록, 미니게임), 탭(전체, 이번 주, 같은 채널, 우리 학과), 내 순위 강조와 변동(▲▼),
     다음 순위까지 남은 값, 주간 시즌 남은 시간, 주간 보상 미리보기, 새 기록 축하 알림과 공유 이미지(기록 카드).
   - 새 종류 넣기: 아래 K 표에 한 줄(이름, 단위, 방향). 서버 순위까지 올리려면 server/rank.js의 MG(또는 KINDS) 표에도 한 줄.
   저장: localStorage "gwanak-scores-v1" {best, meta, sent, last, aw, at} (모드별 칸). 테스트용 Scores._ */
(function(){
"use strict";
if(window.Scores)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined||v===null?d:v;}catch(_){return d;}};
function L(ko,en,...a){try{if(window.I18N&&I18N.L)I18N.L(ko,en);}catch(_){}if(!a.length)return ko;let i=0;return ko.replace(/\{[s#]\}/g,()=>{const v=a[i++];return v==null?"":String(v);});}
const J=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")||{};}catch(_){return {};}};
const nk=o=>o&&typeof o==="object"?Object.keys(o).length:0;
const G=()=>window.__g;
const KEY="gwanak-scores-v1";
let S={best:{},meta:{},sent:{},last:{},aw:{},at:{}};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&typeof o==="object")S=Object.assign(S,o);}catch(_){}
for(const k of ["best","meta","sent","last","aw","at"])if(!S[k]||typeof S[k]!=="object")S[k]={};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};

/* ───────── 종류 표 (한 곳). g: 분야, b: low면 적을수록 위, u: 단위, f: 시간 표시 ───────── */
const SEC="sec",MIN="min";
const K={
 lv:{g:"grow",e:"⭐",n:L("레벨","Level"),u:"Lv"},
 fame:{g:"grow",e:"🌟",n:L("명성 등급","Fame rank"),u:L("등급"," ranks")},
 wkch:{g:"grow",e:"🏅",n:L("주간 도전 달성","Weekly challenges cleared"),u:L("개","")},
 gig:{g:"grow",e:"💼",n:L("알바 수입","Part-time earnings"),u:L("원"," won")},
 quiz:{g:"grow",e:"❓",n:L("관악 상식 정답","Gwanak trivia answers"),u:L("문제","")},
 dex:{g:"dex",e:"📖",n:L("몬스터 도감","Monster dex"),u:L("종"," species"),tot:()=>T(()=>__wild.WILD.length,0)},
 legend:{g:"dex",e:"📜",n:L("전설 퀘스트 완료","Legend quests done"),u:L("개","")},
 clife:{g:"dex",e:"🧑‍🤝‍🧑",n:L("인물 도감","People met"),u:L("명","")},
 good:{g:"dex",e:"💛",n:L("함께한 미담","Kind deeds"),u:L("개",""),tot:()=>10},
 items:{g:"dex",e:"🎒",n:L("모은 아이템 종류","Item kinds collected"),u:L("종"," kinds")},
 orbs:{g:"dex",e:"✨",n:L("빛알과 골프공","Light orbs and golf balls"),u:L("개",""),tot:()=>268},
 shiny:{g:"dex",e:"🌟",n:L("빛나는 변종","Shiny variants"),u:L("종"," species")},
 mats:{g:"dex",e:"🧱",n:L("재료 도감","Material dex"),u:L("종"," kinds"),tot:()=>T(()=>ItemsData.MATS.length,0)},
 badges:{g:"dex",e:"🎖️",n:L("업적 배지","Achievement badges"),u:L("개","")},
 titles:{g:"dex",e:"🎗️",n:L("모은 칭호","Titles collected"),u:L("개","")},
 cells:{g:"dex",e:"🗺️",n:L("탐험한 칸","Explored cells"),u:L("칸","")},
 codex:{g:"dex",e:"📚",n:L("관악 백과 완성도","Gwanak codex completion"),u:"%"},
 abyss:{g:"rec",e:"🌀",n:L("관악 심연 최고 층","Gwanak abyss best floor"),u:L("층"," F")},
 hq:{g:"grow",e:"📋",n:L("고레벨 의뢰 완료","High-level requests done"),u:L("건","")},
 wboss:{g:"grow",e:"👹",n:L("주간 보스 처치","Weekly bosses defeated"),u:L("번","")},
 "mg.run400":{g:"mg",b:"low",f:SEC,e:"🏃",n:L("400m 달리기","400m dash")},
 "mg.duel":{g:"mg",b:"low",f:SEC,e:"⚔️",n:L("몬스터 겨루기 최단 시간","Fastest monster duel")},
 "mg.parking":{g:"mg",e:"🅿️",n:L("차 빼기 퍼즐 별","Parking puzzle stars"),u:"★"},
 "mg.gig_serve":{g:"mg",e:"🍱",n:L("배식 주문 기억","Cafeteria order memory"),u:L("점"," pts")},
 "mg.gig_staff":{g:"mg",e:"🎪",n:L("축제 스태프 안내","Festival staff guide"),u:L("점"," pts")},
 "mg.gig_shelf":{g:"mg",e:"📚",n:L("서가 정리","Shelf sorting"),u:L("점"," pts")},
 "mg.gig_tutor":{g:"mg",e:"✏️",n:L("과외 문제","Tutoring quiz"),u:L("문제","")},
 "mg.gig_lab":{g:"mg",e:"🧪",n:L("조교 타이밍","Lab assistant timing"),u:L("점"," pts")},
 "mg.gig_busk":{g:"mg",e:"🎸",n:L("버스킹 박자","Busking rhythm"),u:L("점"," pts")},
 "mg.gig_deliv":{g:"mg",e:"📦",n:L("퀵 배달 남은 시간","Delivery time to spare"),u:"%"},
 "mg.fish_biggest":{g:"mg",e:"🎣",n:L("가장 큰 물고기","Biggest fish"),u:"cm"},
 "mg.fish_dex":{g:"dex",e:"🐟",n:L("물고기 도감","Fish dex"),u:L("종"," species"),tot:()=>T(()=>Fishing.CATCH.length,0)},
 "mg.fish_week_rank":{g:"mg",b:"low",e:"🏆",n:L("주간 월척 대회 순위","Weekly big catch contest rank"),u:L("위","th")},
 "mg.farm_harvest":{g:"mg",e:"🥬",n:L("텃밭 한 번 수확","Garden harvest"),u:L("개"," pcs")},
 "mg.farm_orders":{g:"mg",e:"🧺",n:L("학식 납품","Cafeteria deliveries"),u:L("건"," orders")},
 "mg.rhythm_concert":{g:"mg",e:"🎼",n:L("정기 공연 합계","Concert total"),u:L("점"," pts")},
 "mg.sprint_100":{g:"mg",b:"low",f:SEC,e:"🏃",n:L("체육대회 100m","Sports day 100m")},
 "mg.relay_4x100":{g:"mg",b:"low",f:SEC,e:"🏃‍♀️",n:L("체육대회 400m 계주","Sports day 4x100m relay")},
 "mg.tug_wins":{g:"mg",e:"🪢",n:L("줄다리기 우승","Tug of war wins"),u:L("번","")},
 "mg.deer_jump":{g:"mg",b:"low",f:SEC,e:"🦌",n:L("노루 점핑 타임 어택","Roe deer jumping time attack")},
 "mg.radio_rating":{g:"mg",e:"📻",n:L("객원 DJ 청취율","Guest DJ rating"),u:"%"},
};
// 서버의 맨 위 종류(server/rank.js KINDS). 여기 있는 이름은 report해도 "mg."를 붙이지 않는다
const TOP=new Set(["lv","fame","dex","legend","clife","good","items","orbs","cells","wkch","gig","quiz","codex","abyss","hq","wboss","shiny","mats","badges","titles"]);
const GROUPS=[["grow",L("성장","Growth")],["dex",L("수집","Collection")],["rec",L("기록","Records")],["mg",L("미니게임","Minigames")]];
const LOW_FAM=/^(race|exp|raid|dboss)\./;
function meta(k){
  if(K[k])return K[k];
  const m=/^([a-z]+)\.(.+)$/.exec(k)||[];const fam=m[1],id=m[2];
  if(fam==="race"){const c=T(()=>Vehicles.courses().find(x=>x.id===id),null);return {g:"rec",b:"low",f:SEC,e:"🏁",n:L("레이싱: {s}","Race: {s}",c?c.name:id)};}
  if(fam==="exp"){const e=T(()=>Peak.EXPS[id],null);return {g:"rec",b:"low",f:MIN,e:e?e.e:"🗺️",n:L("숨은 탐험: {s}","Hidden route: {s}",e?e.n:id)};}
  if(fam==="raid"){const t=T(()=>Peak.TIERS[+id.slice(1)],null);return {g:"rec",b:"low",e:"🔥",n:L("연쇄 보스: {s}","Boss chain: {s}",t?t.n:id),u:L("턴"," turns")};}
  if(fam==="deep"){const g=T(()=>Peak.RG[id],null);return {g:"rec",e:g?g.e:"🕳️",n:L("고난도 지역 최고 층: {s}","Deep zone best floor: {s}",g?g.n:id),u:L("층"," F")};}
  if(fam==="dboss"){const lg=/lg$/.test(id),g=T(()=>Peak.RG[id.replace(/lg$/,"")],null);return {g:"rec",b:"low",e:"🗡️",n:L("지역 보스 최단 턴: {s}","Zone boss fewest turns: {s}",(g?g.n:id)+(lg?L(" 전설"," legend"):"")),u:L("턴"," turns")};}
  if(fam==="mg"&&/^rhythm_/.test(id)&&!S.meta[id]){return {g:"mg",e:"🎵",n:L("합주: {s}","Ensemble: {s}",id.slice(7)),u:L("점"," pts")};}
  if(fam==="mg"){const r=T(()=>MiniGames.REG.find(x=>x.id===id),null),mm=S.meta[id]||{};
    return {g:"mg",b:mm.b==="low"?"low":"high",e:r?r.icon:"🎮",n:mm.n||(r?r.name:id),u:mm.u||(mm.b==="low"?"":L("점"," pts"))};}
  return {g:"mg",e:"🎮",n:k};
}
const low=k=>meta(k).b==="low"||LOW_FAM.test(k);
const better=(k,a,b)=>b==null||(low(k)?a<b:a>b);
function fmt(k,v){if(v==null||!Number.isFinite(+v))return "-";const M=meta(k);v=+v;
  if(M.f===SEC){const m=Math.floor(v/60),s=v-m*60;return (m?m+":"+(s<10?"0":""):"")+s.toFixed(2)+(m?"":L("초","s"));}
  if(M.f===MIN)return L("{#}분","{#} min",Math.round(v*10)/10);
  if(M.u==="Lv")return "Lv "+v;
  return (Math.round(v*100)/100).toLocaleString()+(M.u||"");}

/* ───────── 기록 모으기(필요할 때만) ───────── */
const MG1={seat:"seat",hill:"hill",poem:"poem"},MG2=["tray","chat","escape","cat"],MG3={hoop:"hoop",pk:"pk",book:"books"},RES=["honest","page8","gpu","fit","coffee","reviewer"];
function harvest(){
  const o={},put=(k,v)=>{v=+v;if(Number.isFinite(v)&&v>0)o[k]=v;};
  put("lv",T(()=>window.__rpg.lv,0));
  const Z=T(()=>Peak.Z,null);
  if(Z){put("fame",T(()=>Z.rn.rank,0));put("wkch",Z.wkTotal);
    for(const [k,v] of Object.entries(T(()=>Z.exp.best,{})))put("exp."+k,v);
    for(const [k,v] of Object.entries(T(()=>Z.raid.best,{})))put("raid."+k,v);
    for(const [k,v] of Object.entries(T(()=>Z.deep.best,{})))put("deep."+k,v);
    for(const [k,v] of Object.entries(T(()=>Z.deep.turns,{}))){const id=k.replace(/:.*$/,"")+(/:/.test(k)?"lg":"");if(/^[a-z0-9]+$/.test(id))put("dboss."+id,v);}}
  put("gig",J("gwanak-gigs-v1").total);
  put("quiz",T(()=>RPGLife.L().quizOk,0));
  put("dex",nk(J("gwanak-wild-v1").reg));
  put("legend",nk(J("gwanak-legends-v1").done));
  {const c=J("gwanak-clife-v1");put("clife",nk(c.met));put("good",nk(c.kind));}
  {const W=window.__rpgw;if(W)put("items",Math.max(W.dex&&W.dex.size||0,new Set(W.bag||[]).size));}
  {const c=J("gwanak-collect-v1");put("orbs",(c.got||[]).length+(c.golf||[]).length);}
  put("cells",(J("gwanak-explore-v1").cells||[]).length);
  put("shiny",nk(J("gwanak-wild-v1").shiny));
  put("mats",T(()=>nk(Items.S.seen),0));
  put("badges",T(()=>G().P.badges.size,0));
  put("titles",T(()=>RPGX._story.S.titles.length,0));
  put("mg.fish_dex",nk(J("gwanak-fishing-v1").dex));
  for(const r of T(()=>Vehicles.records(),[]))if(r&&r.best)put("race."+r.id,r.best);
  const D1=window.__minigames||{};for(const [k,id] of Object.entries(MG1))put("mg."+id,T(()=>D1[k].best,0));
  put("mg.pack",T(()=>window.__pack.best,0));
  const D2=window.__minigames2||{};for(const id of MG2)put("mg."+id,T(()=>D2[id].best,0));
  const D3=J("gwanak-minigames3-v1");for(const [k,id] of Object.entries(MG3))put("mg."+id,T(()=>D3[k].best,0));put("mg.run400",T(()=>D3.run.best,0));
  const DR=window.__research||{};for(const id of RES)put("mg."+id,T(()=>DR[id].best,0));
  const DD=window.__deptgames||{};for(const [id,d] of Object.entries(DD))if(/^[a-z0-9]+$/.test(id)&&d&&typeof d==="object")put("mg."+id,d.best);
  {const P=J("gwanak-parking-v1");let n=0;for(const v of Object.values(P.done||{}))n+=+v||0;put("mg.parking",n);}
  for(const [k,v] of Object.entries(S.best))if(!(k in o))put(k,v);
  return o;
}

/* ───────── 서버 ───────── */
const N=()=>window.__net;
let lbOK=null,lastSend=0,sendT=0,pend=new Map(),cache=new Map(),lastAsk=0;
const isMulti=()=>T(()=>GwanakMode.isMulti(),false);
const cheat=()=>T(()=>!!Cheat.on,false);
const online=()=>isMulti()&&T(()=>N().status()==="online"&&!!N().me(),false);
const meId=()=>T(()=>N().me().id,"");
function canSend(){return online()&&lbOK!==false&&!cheat()&&!navigator.webdriver;}
const GAP=40e3;
function flush(){
  if(!canSend())return;
  const t=Date.now();if(t-lastSend<GAP){schedule(GAP-(t-lastSend)+200);return;}
  const id=meId();if(!id)return;
  if(t-(S.at._resend||0)>6*3600e3){S.at._resend=t;S.sent[id]={};}   // 6시간에 한 번은 전부 다시(서버가 하루 한도로 잘랐던 값을 따라잡게)
  const sent=S.sent[id]||(S.sent[id]={}),now=harvest(),diff={};let n=0;
  for(const [k,v] of Object.entries(now)){if(k==="lv")continue;if(sent[k]!==v){diff[k]=v;if(++n>=40)break;}}
  if(!n)return;
  if(!T(()=>N()._send({t:"score",s:diff}),false))return;
  lastSend=t;for(const [k,v] of Object.entries(diff))sent[k]=v;save();cache.clear();
  if(lbOK==null)setTimeout(()=>{if(lbOK==null)lbOK=false;},15000);   // 옛 서버는 답하지 않는다: 그때는 이 기기 랭킹만
}
function schedule(ms){clearTimeout(sendT);sendT=setTimeout(flush,Math.max(1000,ms||5000));}
function onMsg(m){if(!m||typeof m.t!=="string")return;
  if(m.t==="welcome"){lbOK=m.lb?true:null;if(m.you)schedule(8000);return;}
  if(m.t==="scored"){lbOK=true;return;}
  if(m.t==="rank"){lbOK=true;const key=m.k+"|"+m.s;if(!m.bad)cache.set(key,{at:Date.now(),v:m});const p=pend.get(key);if(p){pend.delete(key);p(m);}awards(m);
    // 다른 모듈(rpg-endgame.js 등)이 순위를 같이 받는다: window 'gwanak:rank' {k, s, top:[{n,v,r,id}], me, n, wk, end, aw}
    if(!m.bad)try{dispatchEvent(new CustomEvent("gwanak:rank",{detail:{k:m.k,s:m.s,top:(m.top||[]).map(x=>({n:dname(x),v:x.v,r:x.r,id:x.id,me:x.id===meId()})),me:m.me||null,n:m.n,wk:m.wk,end:m.end,aw:m.aw||[]}}));}catch(_){}}}
/* 친구 목록(다른 모듈의 window.Friends)이 있으면 그 id들. 없으면 null(같은 채널 탭으로 대신) */
function friendIds(){const F=window.Friends;if(!F)return null;const a=T(()=>typeof F.list==="function"?F.list():typeof F.ids==="function"?F.ids():typeof F.all==="function"?F.all():Array.isArray(F)?F:null,null);
  if(!Array.isArray(a))return null;return new Set(a.map(x=>x&&typeof x==="object"?x.id:x).filter(Boolean));}
function ask(k,s){
  const key=k+"|"+s,c=cache.get(key);if(c&&Date.now()-c.at<30000)return Promise.resolve(c.v);
  if(!online()||lbOK===false)return Promise.resolve(null);
  return new Promise(res=>{const go=()=>{lastAsk=Date.now();pend.set(key,res);if(!T(()=>N()._send({t:"rank",k,s}),false)){pend.delete(key);res(null);}
      setTimeout(()=>{if(pend.get(key)===res){pend.delete(key);res(null);}},6000);};
    const w=1300-(Date.now()-lastAsk);if(w>0)setTimeout(go,w);else go();});
}
/* 지난주 상위 3위: 칭호와 뱃지(한 주에 한 번) */
function awards(m){for(const a of m.aw||[]){const key=(m.wk-1)+":"+a.k;if(S.aw[key])continue;S.aw[key]=1;save();
  const M=meta(a.k),t=a.r===1?L("이번 주 관악 1등","Gwanak No. 1 of the week"):L("이번 주 시상대","Weekly podium");
  try{RPGX._story.giveTitle(t);}catch(_){}try{G().badge("rank_w"+a.r,a.r===1?L("주간 랭킹 1위","Weekly rank 1"):L("주간 랭킹 시상대","Weekly podium"));}catch(_){}
  notify(L("🏆 지난주 {s} {#}위! 칭호 '{s}'","🏆 Last week {s}: rank {#}! Title '{s}'",M.n,a.r,t));}}

/* ───────── 새 기록 알림 ───────── */
function notify(t,o={src:"rank"}){try{if(window.FunHub&&FunHub.notify){FunHub.notify(t,o);return;}}catch(_){}try{G().toast(t);}catch(_){}}
let celebAt={};
function celebrate(k,v,old){const t=Date.now();if(t-(celebAt[k]||0)<20000)return;celebAt[k]=t;const M=meta(k);
  notify(old==null?L("🏆 첫 기록! {s} {s}","🏆 First record! {s} {s}",M.n,fmt(k,v)):L("🏆 새 기록! {s} {s} (전 {s})","🏆 New record! {s} {s} (was {s})",M.n,fmt(k,v),fmt(k,old)),{src:"rank",type:"reward",key:"pb:"+k});}
/* report: 새 놀이가 부르는 공통 입구. 최고 기록이면 저장하고, 함께하기면 묶어서 서버로 */
function report(kind,value,o){o=o||{};kind=String(kind||"").toLowerCase().replace(/[^a-z0-9_.]/g,"").slice(0,28);value=+value;if(!kind||!Number.isFinite(value))return false;
  if(cheat())return false;
  if(kind==="lv")return false;
  const k=/\./.test(kind)||TOP.has(kind)?kind:"mg."+kind,id=k.replace(/^mg\./,"");
  let changed=false;
  if(k.startsWith("mg.")&&!K[k]){const m=S.meta[id]||{};const nm={b:o.better==="low"?"low":"high",u:o.unit!=null?String(o.unit).slice(0,12):m.u,n:o.name?String(o.name).slice(0,30):m.n};if(JSON.stringify(nm)!==JSON.stringify(m)){S.meta[id]=nm;changed=true;}}
  const old=S.best[k]!=null?S.best[k]:null;
  if(!better(k,value,old)){if(changed)save();return false;}
  S.best[k]=value;S.at[k]=Date.now();save();
  if(!o.quiet)celebrate(k,value,old);
  schedule(4000);return true;}
addEventListener("gwanak:score",e=>{const d=e&&e.detail;if(d)report(d.kind,d.value,d);});

/* ───────── 화면 ───────── */
let UI={k:"lv",s:"all",g:"grow"};
function css(){if($("sc-css"))return;const st=document.createElement("style");st.id="sc-css";st.textContent=`
#sc-root{font-size:14px}#sc-root .tabs{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}#sc-root .tabs button{flex:1 1 auto;min-height:34px;padding:4px 8px;border-radius:9px;border:1px solid #ffffff2a;background:#ffffff10;color:inherit;font:inherit;font-size:13px;cursor:pointer}
#sc-root .tabs button.on{background:#f0b33a;color:#1b1305;border-color:#f0b33a;font-weight:700}
#sc-root select{width:100%;min-height:36px;margin:4px 0;border-radius:9px;background:#1b252c;color:inherit;border:1px solid #ffffff2a;font:inherit}
#sc-root .season{display:flex;justify-content:space-between;gap:6px;font-size:12px;color:#d9cfb8;background:#ffffff0c;border-radius:9px;padding:5px 8px;margin:4px 0}
#sc-root .mine{border:1px solid #f0b33a;background:#f0b33a1c;border-radius:10px;padding:6px 9px;margin:6px 0}#sc-root .mine b{font-size:17px}
#sc-root .up{color:#6fdc8c}#sc-root .dn{color:#ff8a7a}#sc-root .note{font-size:12px;opacity:.8}
#sc-root ol{list-style:none;margin:4px 0;padding:0;max-height:46vh;overflow:auto}#sc-root ol li{display:grid;grid-template-columns:2.4em minmax(0,1fr) auto;gap:6px;align-items:center;padding:4px 6px;border-bottom:1px solid #ffffff12}
#sc-root ol li>span{min-width:0;overflow-wrap:anywhere;word-break:keep-all}
#sc-root ol li.me{background:#f0b33a26;border-radius:8px;font-weight:700}#sc-root ol li .r{text-align:right;color:#f0b33a;font-weight:700}#sc-root ol li small{opacity:.7;font-size:11px}#sc-root ol li .v{font-variant-numeric:tabular-nums;white-space:nowrap}
#sc-root ul.rw{display:block;font-size:12px;margin:4px 0;padding:0;list-style:none}#sc-root ul.rw li{display:block;width:auto;min-width:0;padding:2px 0;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;line-height:1.45}
#sc-root .mine.m1{border-color:#ffd36a;box-shadow:0 0 14px #ffd36a88;animation:scGlow 2.4s ease-in-out infinite}#sc-root .mine.m2{border-color:#dfe6ee;box-shadow:0 0 12px #dfe6ee66}#sc-root .mine.m3{border-color:#e0a26a;box-shadow:0 0 12px #e0a26a66}
#sc-root .mine .medal{float:right;font-size:30px;line-height:1;filter:drop-shadow(0 0 6px #ffd36a)}#sc-root .mine .pct{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:9px;background:#ffffff18;font-size:12px}
#sc-root .mine .pb{display:inline-block;margin:3px 0 0;padding:1px 8px;border-radius:9px;background:#6fdc8c33;color:#bff5cc;font-size:12px;font-weight:700}
#sc-root .mine.pop{animation:scPop .7s cubic-bezier(.2,1.6,.4,1)}#sc-root .conf{position:absolute;pointer-events:none;font-size:18px;animation:scConf 1.3s ease-out forwards}
@keyframes scGlow{50%{box-shadow:0 0 22px #ffd36acc}}@keyframes scPop{0%{transform:scale(.9)}60%{transform:scale(1.05)}100%{transform:scale(1)}}@keyframes scConf{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(var(--dx),-70px) rotate(200deg)}}
#sc-root .mine{position:relative}.sc-line{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;margin-top:6px;color:#e9dfc6}.sc-line button{min-height:34px;flex:0 0 auto;padding:0 10px;border-radius:9px;border:1px solid #f0b33a;background:#f0b33a22;color:inherit;cursor:pointer;font:inherit}
body.phone #sc-root{font-size:13px}body.phone #sc-root ol{max-height:40vh}body.phone #sc-root .tabs button{min-height:38px}`;document.head.appendChild(st);}
function kindsFor(g){const h=harvest();const ks=new Set();
  for(const [k,m] of Object.entries(K))if(m.g===g)ks.add(k);
  for(const k of Object.keys(h))if(meta(k).g===g)ks.add(k);
  if(g==="rec"){for(const c of T(()=>Vehicles.courses(),[]))ks.add("race."+c.id);for(const k of Object.keys(T(()=>Peak.EXPS,{})))ks.add("exp."+k);}
  if(g==="mg")for(const r of T(()=>MiniGames.REG,[]))ks.add("mg."+r.id);
  return [...ks].sort((a,b)=>(h[b]!=null)-(h[a]!=null)||String(meta(a).n).localeCompare(String(meta(b).n)));}
function seasonLeft(end){const now=T(()=>N().now(),Date.now());const ms=Math.max(0,(end||nextMon())-now),d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/3.6e6),m=Math.floor(ms%3.6e6/6e4);
  return d?L("{#}일 {#}시간","{#}d {#}h",d,h):L("{#}시간 {#}분","{#}h {#}m",h,m);}
function nextMon(){const KST=9*3600e3,DAY=864e5,d=Math.floor((Date.now()+KST)/DAY),w=Math.floor((d-4)/7);return (w+1)*7*DAY+4*DAY-KST;}
const dname=x=>x.dup&&x.tag?x.name+"#"+x.tag:x.name;
async function render(){
  const root=$("sc-root");if(!root)return;css();const k=UI.k,M=meta(k),h=harvest(),mine=h[k];markPB(h);
  const multi=isMulti(),net=online()&&lbOK!==false;
  const fr=friendIds();
  const scopes=[["all",L("전체","All")],["week",L("이번 주","This week")],fr?["fr",L("친구","Friends")]:null,["ch",L("같은 채널","My channel")],["dept",L("우리 학과","My dept")]].filter(Boolean);
  if(UI.s==="fr"&&!fr)UI.s="ch";
  let html=`<div class="tabs">${GROUPS.map(([g,n])=>`<button type="button" data-g="${g}" class="${UI.g===g?"on":""}">${E(n)}</button>`).join("")}</div>
   <select id="sc-kind">${kindsFor(UI.g).map(x=>`<option value="${E(x)}"${x===k?" selected":""}>${E(meta(x).e+" "+meta(x).n)}${h[x]!=null?" ("+E(fmt(x,h[x]))+(tot(x)?" / "+tot(x):"")+")":""}</option>`).join("")}</select>`;
  if(net)html+=`<div class="tabs">${scopes.map(([s,n])=>`<button type="button" data-s="${s}" class="${UI.s===s?"on":""}">${E(n)}</button>`).join("")}</div>`;
  html+=`<div class="season"><span>⏳ ${E(L("주간 시즌 끝까지 {s}","Weekly season ends in {s}",seasonLeft()))}</span><span>${E(L("월요일 0시 새 시즌","New season Monday 0:00 KST"))}</span></div><div id="sc-body"><p class="note">${E(L("불러오는 중…","Loading…"))}</p></div>`;
  root.innerHTML=html;
  const body=$("sc-body");
  if(!net){
    let tip=multi?(cheat()?L("치트를 켠 동안의 기록은 서버 랭킹에 올리지 않아요.","Records made with cheats on stay off the server board."):lbOK===false?L("서버가 아직 랭킹을 몰라요. 지금은 이 기기 랭킹만 보여요.","The server does not know rankings yet. Showing this device only."):L("서버에 연결되면 전체 순위가 보여요.","Connect to the server to see everyone's ranks.")):L("혼자 하기 기록은 이 기기 랭킹으로만 보여요. 함께하기에서 전체 순위에 도전해 보세요.","Solo records stay on this device. Try Play Together to compete with everyone.");
    body.innerHTML=`<div class="mine">${E(M.e+" "+M.n)}<br><b>${E(fmt(k,mine))}</b>${tot(k)&&mine!=null?` <small>/ ${tot(k)} (${Math.round(100*mine/tot(k))}%)</small>`:""} <small>${E(L("이 기기 최고 기록","Best on this device"))}</small></div><p class="note">${E(tip)}</p>${rewards()}`;
    return;}
  let r=await ask(k,UI.s==="fr"?"all":UI.s);if(!$("sc-body")||UI.k!==k)return;
  if(r&&!r.bad&&UI.s==="fr"){const me=meId();const top=r.top.filter(x=>fr.has(x.id)||x.id===me).map((x,i)=>Object.assign({},x,{r:i+1}));const mi=top.findIndex(x=>x.id===me);
    r=Object.assign({},r,{top,n:top.length,me:mi>=0?{r:mi+1,v:top[mi].v,up:mi>0?top[mi-1].v:null}:null});}
  if(!r||r.bad){body.innerHTML=`<div class="mine"><b>${E(fmt(k,mine))}</b> <small>${E(L("내 기록","My record"))}</small></div><p class="note">${E(r&&r.bad?L("이 기록은 아직 서버 랭킹이 없어요. 이 기기에만 남아요.","This record has no server board yet. It stays on this device."):L("순위를 받지 못했어요. 잠시 뒤에 다시 열어 보세요.","Could not load ranks. Try again shortly."))}</p>`;return;}
  if(r.end)body.dataset.end=r.end;
  const lk=k+"|"+UI.s,prev=S.last[lk];let delta="";
  let went=0;if(r.me&&prev&&prev>r.me.r)went=prev-r.me.r;
  if(r.me){if(prev&&prev!==r.me.r)delta=prev>r.me.r?`<span class="up">▲${prev-r.me.r}</span>`:`<span class="dn">▼${r.me.r-prev}</span>`;S.last[lk]=r.me.r;save();}
  let gap="";if(r.me&&r.me.up!=null){const d=Math.abs(r.me.up-r.me.v);gap=d===0?L("바로 위와 같은 기록이에요. 조금만 더!","Tied with the one above. Just a bit more!"):L("다음 순위까지 {s}","{s} to the next rank",fmt(k,low(k)?d:Math.max(1,d)).replace(/^Lv /,""));}
  else if(r.me&&r.me.r===1)gap=L("1위! 자리를 지켜요","Rank 1! Hold the spot");
  const wkMode=UI.s==="week";
  const rr=r.me&&r.me.r,cls=rr&&rr<=3?" m"+rr:"",medal=rr&&rr<=3?`<span class="medal">${["🏆","🥈","🥉"][rr-1]}</span>`:"";
  const pct=rr&&r.n>=3?`<span class="pct">${E(L("상위 {#}%","Top {#}%",Math.max(1,Math.ceil(100*rr/r.n))))}</span>`:"";
  const pb=S.at[k]&&Date.now()-S.at[k]<864e5?`<br><span class="pb">🆕 ${E(L("개인 최고 기록 갱신!","New personal best!"))}</span>`:"";
  {const had=crown();if(UI.s==="all"&&rr===1&&r.n>=3){S.crown={k,at:Date.now()};save();}else if(UI.s==="all"&&rr&&rr>1&&S.crown&&S.crown.k===k){S.crown=null;save();}
   if(had!==crown()){try{RPGX._story.setTag();}catch(_){}if(crown())notify(L("👑 1위! 이름표에 왕관이 붙었어요","👑 Rank 1! A crown now sits on your name tag"));}}
  body.innerHTML=`<div class="mine${cls}">${medal}${r.me?`<b>${E(L("{#}위","Rank {#}",r.me.r))}</b> ${delta} <small>/ ${r.n}</small>${pct} ${E(fmt(k,r.me.v))}${pb}${wkMode&&!low(k)&&M.g!=="mg"?" "+E(L("(이번 주 늘어난 양)","(gained this week)")):""}<br><small>${E(gap)}</small>`:`${E(L("아직 순위에 없어요. 기록을 내면 1분 안에 올라가요.","Not ranked yet. Set a record and it shows up within a minute."))}${mine!=null?` <small>${E(L("내 기록","My record"))} ${E(fmt(k,mine))}</small>`:""}`}</div>
   <ol>${r.top.map(x=>`<li class="${x.id===meId()?"me":""}"><span class="r">${x.r<=3?["🥇","🥈","🥉"][x.r-1]:x.r}</span><span>${x.on?"🟢 ":""}${E(dname(x))} <small>Lv ${E(x.lv)}${x.title?" "+E(x.title):""}</small></span><span class="v">${E(fmt(k,x.v))}</span></li>`).join("")||`<li><span></span><span>${E(L("아직 아무도 없어요. 첫 기록의 주인공이 되어 보세요!","Nobody yet. Be the first!"))}</span><span></span></li>`}</ol>${rewards()}`;
  if(went>0)cheer(body.querySelector(".mine"),went);
  const sn=root.querySelector(".season span");if(sn&&r.end)sn.textContent="⏳ "+L("주간 시즌 끝까지 {s}","Weekly season ends in {s}",seasonLeft(r.end));
}
/* 순위가 오르면: 카드가 통통, 색종이, 효과음 */
function cheer(el,n){if(!el)return;el.classList.remove("pop");void el.offsetWidth;el.classList.add("pop");
  try{window.__audio&&__audio.play(n>=3?"levelup":"badge");}catch(_){}
  for(let i=0;i<10;i++){const s=document.createElement("span");s.className="conf";s.textContent=["🎉","✨","⭐","🎊"][i%4];s.style.left=(8+i*9)+"%";s.style.top="40%";s.style.setProperty("--dx",(Math.random()*60-30)+"px");el.appendChild(s);setTimeout(()=>s.remove(),1400);}
  notify(L("📈 순위 {#}계단 상승!","📈 Up {#} places!",n));}
const tot=k=>{const M=meta(k);return M.tot?T(()=>M.tot(),0):0;};
/* 왕관: 전체 탭 1위(3명 이상)를 본 뒤 하루 동안. 이름표 칭호 앞에 👑(net.js가 공개 정보에 싣는다, 서버 변경 없음) */
function crown(){return !!(S.crown&&Date.now()-S.crown.at<864e5);}
function rewards(){return `<p class="note" style="margin:6px 0 2px">${E(L("주간 보상 미리보기 (이번 주 탭 기준, 월요일에 지급)","Weekly rewards preview (This week tab, given on Monday)"))}</p><ul class="rw"><li>🥇 ${E(L("1위: 칭호 '이번 주 관악 1등'과 뱃지","Rank 1: title 'Gwanak No. 1 of the week' and a badge"))}</li><li>🥈🥉 ${E(L("2~3위: 칭호 '이번 주 시상대'와 뱃지","Rank 2 to 3: title 'Weekly podium' and a badge"))}</li></ul>`;}
function open(k,s){const g=G();if(!g||!g.cardOpen)return;
  S.opened=Date.now();rkNow=null;save();
  if(k){k=/\./.test(k)||K[k]||TOP.has(k)?k:"mg."+k;UI.k=k;UI.g=meta(k).g;}
  if(s)UI.s=s;
  g.cardOpen("🏆 "+L("랭킹","Rankings"),L("기록을 깨고 순위를 올려 보세요","Break records and climb the board"),`<div id="sc-root"></div>`);
  const root=$("sc-root");
  root.onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.g){UI.g=b.dataset.g;const ks=kindsFor(UI.g);if(!ks.includes(UI.k))UI.k=ks[0]||"lv";render();}else if(b.dataset.s){UI.s=b.dataset.s;render();}};
  root.onchange=e=>{if(e.target.id==="sc-kind"){UI.k=e.target.value;render();}};
  render();
  try{g.act("📸 "+L("기록 카드","Record card"),()=>shareCard(UI.k));}catch(_){}
  if(T(()=>typeof Peak.card==="function",false))try{g.act("📜 "+L("명예의 벽","Hall of fame"),()=>Peak.card());}catch(_){}
  try{g.act(L("닫기","Close"),()=>g.closeCard(),true);}catch(_){}
  flush();
}
/* 기록 카드: 자랑용 그림 한 장(내려받기, 휴대폰은 공유) */
function shareCard(k){const g=G();const M=meta(k),h=harvest(),v=h[k];const c=cache.get(k+"|all"),me=c&&c.v&&c.v.me;
  const cv=document.createElement("canvas");cv.width=720;cv.height=400;const x=cv.getContext("2d");
  const gr=x.createLinearGradient(0,0,720,400);gr.addColorStop(0,"#16323d");gr.addColorStop(1,"#3b2a14");x.fillStyle=gr;x.fillRect(0,0,720,400);
  x.fillStyle="#f0b33a";x.fillRect(0,0,720,8);x.fillStyle="#f6efe1";x.textAlign="left";
  x.font="700 26px sans-serif";x.fillText("🏆 "+L("관악 RPG 랭킹","Gwanak RPG Rankings"),36,62);
  x.font="600 30px sans-serif";x.fillText(M.e+" "+M.n,36,140);
  x.font="800 72px sans-serif";x.fillStyle="#ffd36a";x.fillText(fmt(k,v),36,236);
  x.font="600 28px sans-serif";x.fillStyle="#f6efe1";x.fillText(me?L("전체 {#}위 / {#}명","Rank {#} of {#}",me.r,c.v.n):L("이 기기 최고 기록","Best on this device"),36,296);
  const nm=T(()=>N().me().name,"")||T(()=>window.__rpg.name,"");x.font="22px sans-serif";x.fillStyle="#d9cfb8";x.fillText((nm?nm+"  ":"")+new Date().toLocaleDateString(),36,356);
  let url="";try{url=cv.toDataURL("image/png");}catch(_){}
  g.cardOpen("📸 "+L("기록 카드","Record card"),M.n,`<img src="${url}" alt="" style="width:100%;border-radius:10px"><p class="note">${E(L("길게 누르거나 내려받아 자랑해 보세요.","Long-press or download to show it off."))}</p><p><a href="${url}" download="gwanak-record.png">⬇️ ${E(L("내려받기","Download"))}</a></p>`);
  if(navigator.share&&navigator.canShare)try{g.act("📤 "+L("공유","Share"),()=>{cv.toBlob(b=>{const f=new File([b],"gwanak-record.png",{type:"image/png"});if(navigator.canShare({files:[f]}))navigator.share({files:[f],title:L("관악 RPG 기록","Gwanak RPG record")}).catch(()=>{});},"image/png");});}catch(_){}
  try{g.act(L("랭킹으로","Back to rankings"),()=>open(k),true);}catch(_){}}
/* 미니게임 결과 한 줄: 내 기록, (알면) 순위, 🏆 랭킹 보기 */
function lineHTML(k){const kk=/\./.test(k)?k:"mg."+k,v=harvest()[kk],c=cache.get(kk+"|all"),me=c&&c.v&&c.v.me;
  return `<div class="sc-line"><span>🏆 ${E(L("내 기록","My best"))} <b>${E(fmt(kk,v))}</b>${me?" "+E(L("전체 {#}위","rank {#}",me.r)):""}</span><button type="button" data-sc-open="${E(kk)}">${E(L("🏆 랭킹 보기","🏆 See rankings"))}</button></div>`;}
function attach(box,k){if(!box)return;css();const old=box.querySelector(".sc-line");if(old)old.remove();box.insertAdjacentHTML("beforeend",lineHTML(k));}
try{document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-sc-open]");if(!b)return;const k=b.dataset.scOpen;try{window.MiniGames&&MiniGames.cur&&MiniGames.close();}catch(_){}open(k);});}catch(_){}
/* 미니게임 공통 틀(minigames.js)이 판이 끝날 때 부른다 */
function mgDone(id,box){if(!id)return;const k="mg."+id,v=harvest()[k];if(v!=null)report(k,v);attach(box,k);}

/* ───────── 시작 ───────── */
(function wait(n){const g=G();
  if(!g||!window.HUD||!HUD.register){if(n<120)setTimeout(()=>wait(n+1),500);return;}
  // 🏆 랭킹은 아래 행동 줄의 상시 버튼(ui-polish.js #hx-rank)이라 더보기에는 넣지 않는다
  try{window.FunHub&&FunHub.add&&FunHub.add("rank",{label:"🏆 "+L("랭킹","Rankings"),sub:L("전체, 이번 주, 같은 채널, 우리 학과","All, this week, my channel, my dept"),fn:()=>open()});}catch(_){}
})(0);
(function hook(n){if(window.__net&&__net.on){try{__net.on("msg",onMsg);}catch(_){}return;}if(n<200)setTimeout(()=>hook(n+1),500);})(0);
// 시간 기록(레이싱, 탐험, 보스 턴)이 좋아지면 축하. 함께하기면 바뀐 것을 묶어 보낸다(40초 넘게 간격)
let seen=null;
/* 모아 읽은 값이 전보다 좋아지면 개인 최고 기록 시각을 남긴다(배지 표시용) */
function markPB(h){let ch=false;S.pv=S.pv||{};for(const [k,v] of Object.entries(h)){const p=S.pv[k];if(p==null||better(k,v,p)){if(p!=null)S.at[k]=Date.now();S.pv[k]=v;ch=true;}}if(ch)save();}
setInterval(()=>{if(document.hidden)return;const mp=online();if(!mp&&!$("sc-root"))return;
  const h=harvest();markPB(h);if(seen)for(const [k,v] of Object.entries(h))if(LOW_FAM.test(k)&&seen[k]!=null&&v<seen[k])celebrate(k,v,seen[k]);seen=h;if(mp)flush();},45000);
/* 행동 줄 🏆 배지: 함께하기 중이면 5분마다 마지막으로 본 분야의 전체 순위를 한 번 물어(30초 캐시) 지난번 본 순위와 비교,
   아니면 지난번 랭킹을 연 뒤 새 개인 기록이 생겼는지. 랭킹을 열면 지워진다 */
let rkNow=null;
function badge(){if(rkNow&&rkNow.prev&&rkNow.r!==rkNow.prev)return {d:rkNow.prev-rkNow.r};const o=S.opened||0;return Object.values(S.at).some(t=>t>o)?{pb:true}:null;}
setInterval(()=>{if(document.hidden||!online()||lbOK===false||$("sc-root")||navigator.webdriver)return;const k=UI.k||"lv";
  ask(k,"all").then(r=>{if(r&&!r.bad&&r.me)rkNow={k,r:r.me.r,prev:S.last[k+"|all"]||null};}).catch(()=>{});},300000);
window.Scores={report,open,badge,harvest,crown,lineHTML,attach,mgDone,meta,fmt,K,ask,flush,get lbOK(){return lbOK;},_:{S,onMsg,low}};
})();
