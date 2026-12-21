/* 핵심 재미 고리 (core-loop.js) — window.CoreLoop
   "왜 이 게임을 하는가"를 한곳에 모은다. 새 콘텐츠를 많이 만들기보다, 이미 있는 시스템(빛알, 탐험, 여행, 전설, 동아리, 생활, 목표, 멀티)을
   하루, 한 주, 한 학기 고리로 엮고, 보상은 돈, 경험치 대신 수집, 꾸미기, 칭호, 이야기로 준다. 설계 문서: project/docs/core-loop.md

   ── 하는 일 ──
, 첫걸음(온보딩): 처음 온 사람에게 '관악에 온 이유'(성장, 탐험, 사람, 이야기)를 묻고, 첫 목표 4개를 QuestNav 추적기에 올린다.
     1) 정문 해태 석상까지(자동 이동 G, ▶ 안내, 첫 보상 1분 안) 2) E로 말 걸기 3) 고른 이유에 맞는 곳(셔틀, 학식, 학관, 자하연, 킥보드 B 안내)
     4) 📅 오늘 카드 열기. 화면 위쪽 가운데 작은 띠로만 안내하고, 이미 하던 사람, 자동 테스트(webdriver)는 건너뛴다(?core=1이면 켬).
, 매일: 출석(실제 한국 날짜, 끊겨도 '휴강 쿠폰'으로 메우고, 모자라면 연속 기록을 절반만 깎는다), '오늘의 관악' 카드
     (날씨, 학식, 오늘의 사건, 공동 보스/번개 모임 시각, 친구 소식), 오늘의 목표 3개(여러 시스템에서 날짜 시드로 뽑음),
     럭키 장소 🍀(추적기에 올림)와 숨은 물건 🎁(위치는 힌트만, 가까이 가면 줍는다).
, 학기 여정: 무료 시즌 패스. 여정 도장 ★ 6개마다 한 단계, 30단계. 단계 보상은 칭호, 도장(이전 옷장에서는 꾸미기 해금),
     킥보드 색, 스티커, 이야기 장. 학기는 실제 날짜(3~8월 봄, 9~2월 가을)로 바뀌고, 도장은 영구.
     게임 속 학기 주간(RPGLife.semNow)마다 '주간 도전'(오늘의 목표 5개)이 하나씩.
, 이야기 '해태의 부탁' 10장: 관악산 불기운을 누르는 봉인(풍수사, 해태 물길, 시간의 조각, 봉인의 고리, 전설 '불의 산')을 잇는 메인 줄기.
     장은 여정 단계로 열리고, 과제는 기존 시스템의 진행으로 끝난다. 다음 장 제목은 미리 보인다.
, 졸업 앨범: 도감, 스탬프, 전설, 이스터에그, 빛알, 탐험, 동아리, NPC 우정, 칭호, 목표 ★, 밈, 스티커 진행률을 한 화면에, 10/25/50/75/100% 보상.
, 기록: 연속 출석, 최고 콤보, 학기별 여정, 같은 채널 접속자(레벨순)와 최근 본 사람.
, 손맛: 경험치, 돈이 늘 때 떠오르는 숫자, 레벨업, 새 칭호, 여정 단계 배너, 작은 폭죽, 콤보 표시. __uiPrefs.calm이면 움직임 없이 글자만.
     값은 바꾸지 않고 보여 주기만 한다(balance.js 상한 그대로). 이 파일이 주는 경험치는 출석 때 Balance.grant("daily") 한 번뿐.
, 화면: 상태판 📅 버튼(휴대폰 빠른 줄에도), 게임 메뉴 '여정' 탭(menus.js TABS에 한 줄), body.ui-clean이면 띠, 숫자 숨김.
, 저장: localStorage "gwanak-core-v1"(gwanak* 라서 멀티 서버 저장에도 실림) + RPGSave.register("core").
   외부 API: window.CoreLoop = {S, open(tab), today(), journey(tab), album(), addPts(n,why), skip(), reset(), render(body,tab), counters()} */
(function(){
"use strict";
if(window.CoreLoop)return;
const KEY="gwanak-core-v1";
const TEST=!!navigator.webdriver&&!/[?&]core=1/.test(location.search);
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const calm=()=>{try{return !!(window.__uiPrefs&&__uiPrefs.calm);}catch(_){return false;}};
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const hs=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
const dayKey=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const dayNum=k=>Math.floor(Date.parse(k+"T00:00:00Z")/864e5);
const kstMin=()=>{const w=T(()=>window.__net&&__net.worldMin&&__net.worldMin(),null);if(typeof w==="number"&&isFinite(w))return ((Math.floor(w)%1440)+1440)%1440;const d=new Date(Date.now()+9*3600e3);return d.getUTCHours()*60+d.getUTCMinutes();};
const hm=m=>{m=((Math.round(m)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");};
const season=()=>{const d=new Date(Date.now()+9*3600e3),y=d.getUTCFullYear(),m=d.getUTCMonth()+1;if(m>=3&&m<=8)return {id:y+"-spring",name:y+" 봄학기"};const yy=m<=2?y-1:y;return {id:yy+"-fall",name:yy+" 가을학기"};};
const WD=["일","월","화","수","목","금","토"];

/* ───────── 저장 ───────── */
const S0=()=>({v:1,intro:{done:false,style:null,step:0,near0:false,skipped:false,asked:false,min:false},
  att:{last:null,streak:0,best:0,total:0,shield:1,log:[]},
  day:{key:null,goals:[],bonus:false,lucky:null,luckyGot:false,gift:null,giftGot:false,shown:false,opened:false},
  week:{id:null,n:0,got:false},
  jp:{season:null,pts:0,tier:0,maxTier:0,hist:[],skin:null},
  story:{done:[],seen:[]},album:{claimed:[]},stk:{},trk:{},rec:{bestCombo:0,goalsDone:0}});
let S=S0(),fresh=true;
function load(){try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1){S=merge(o);fresh=false;}}catch(_){}}
function merge(o){const b=S0();for(const k of Object.keys(b)){if(o[k]&&typeof o[k]==="object"&&!Array.isArray(o[k]))b[k]=Object.assign(b[k],o[k]);else if(o[k]!==undefined)b[k]=o[k];}return b;}
let saveT=0;function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}}
function saveSoon(){clearTimeout(saveT);saveT=setTimeout(save,400);}
load();

/* ───────── 다른 모듈 읽기 (없으면 조용히 건너뜀) ───────── */
let G=null;const R=()=>window.__rpg||null;
const started=()=>!!T(()=>R().started,false);
const lv=()=>T(()=>R().lv,1)||1;
const toast=t=>{try{G.toast(t);}catch(_){}};
const haeN=()=>T(()=>__explore.hae.length,0);
const haeHas=i=>T(()=>__explore.hae.includes("h"+i),false);
const fragN=()=>T(()=>__explore.frag.length,0);
const stampN=()=>T(()=>Object.keys(Tour.S.stamps).length,0);
const legDone=id=>T(()=>!!Legends.S.done[id],false);
const clubN=()=>T(()=>Clubs.C.joined.length,0);
const ringN=()=>T(()=>__rpgid.rings.length,0);
const rep=()=>T(()=>G.P.rep,0);
const xz=c=>c?{x:c[0],z:c[1]}:null;
const bc=b=>{if(!b)return null;const n=b.door!=null&&G.NODES&&G.NODES[b.door];return n?{x:n[0],z:n[1]}:b.c?{x:b.c[0],z:b.c[1]}:null;};
const cen=p=>p&&p.length?[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]:null;
const hae=i=>()=>T(()=>xz(Explore.HAE[i].c),null);
const nextHae=()=>T(()=>{const got=new Set(__explore.hae);const P=G.P;let best=null,bd=1e18;for(const h of Explore.HAE){if(got.has(h.id))continue;const d=(h.c[0]-P.x)**2+(h.c[1]-P.z)**2;if(d<bd){bd=d;best=h;}}return best?xz(best.c):null;},null);
const SU=()=>T(()=>bc(G.SU),null),JAHA=()=>T(()=>xz(cen(G.JAHA.p)),null),LIB=()=>T(()=>bc(G.LIB),null);
const dist=p=>p&&G?Math.hypot(G.P.x-p.x,G.P.z-p.z):1e9;
const sumT=k=>T(()=>Object.values(__rpgz.t).reduce((a,t)=>a+(+t[k]||0),0),undefined);

/* 하루 목표, 첫걸음이 세는 값. 신분을 바꾸면 값이 튀므로 늘어난 만큼만 조금씩 더한다(아래 track) */
function counters(){const o={};const put=(k,f)=>{const v=T(f,undefined);if(typeof v==="number"&&isFinite(v))o[k]=v;};
  put("beads",()=>Collect.got.size);put("cells",()=>Explore.cells.size);put("frag",fragN);put("hae",haeN);put("stamps",stampN);
  put("legStep",()=>Object.keys(Legends.S.done).length+Object.keys(Legends.S.step).length);
  put("talks",()=>sumT("talks"));put("met",()=>R().met);put("walk",()=>sumT("walk"));
  put("meals",()=>R().cnt.meals);put("attend",()=>R().cnt.attend);put("study",()=>R().cnt.study);
  put("club",()=>Clubs.C.actN);put("board",()=>RPGLife.L().board.doneN);put("rides",()=>__rpgid.meta.rides);
  put("scoot",()=>window.Move&&Move.state().ride?1:0);put("jokes",()=>Memes.S.jokeN);put("cquiz",()=>ChatQuiz.S.win);
  put("rstory",()=>__rpgs.done.size*5+(__rpgs.story?__rpgs.step:0));
  put("jquest",()=>Object.values(JobQuests.Z.r).reduce((a,x)=>a+(x.i||0)+Object.keys(x.dd||{}).length,0));
  put("coop",()=>JobCoop.S.done+JobCoop.S.posted);
  return o;}
const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
const DG=[
 {id:"beads",k:"beads",n:3,t:"빛알 3개 줍기",ic:"✨",st:["collect","explore"]},
 {id:"cells",k:"cells",n:15,t:"안개 지도 15칸 걷어 내기",ic:"🗺️",st:["explore"]},
 {id:"stamp",k:"stamps",n:1,t:"새 여행 스탬프 1개",ic:"🧭",st:["explore","collect"]},
 {id:"leg",k:"legStep",n:1,t:"도시전설 하나 진행하기",ic:"🌙",st:["story"]},
 {id:"rstory",k:"rstory",n:1,t:L("역할 이야기 한 걸음 진행하기","Advance 1 step in a role story"),ic:"📖",st:["story","achieve"],need:()=>!!T(()=>__rpgs.story,null)},
 {id:"jquest",k:"jquest",n:1,t:L("직업 수첩 이야기나 할 일 1개","Complete 1 job notebook step or task"),ic:"📒",st:["story","achieve"],need:()=>!!window.JobQuests&&!!T(()=>JobQuests.D,null)},
 {id:"coop",k:"coop",n:1,t:L("상생 의뢰 올리거나 완수하기","Post or complete 1 co-op request"),ic:"🤝",st:["social","achieve"],need:()=>!!window.JobCoop&&!!JobCoop.ready},
 {id:"talk",k:"talks",n:3,t:"사람 3명과 이야기하기",ic:"💬",st:["social","story"]},
 {id:"meal",k:"meals",n:1,t:"학식 한 끼 먹기",ic:"🍱",st:["social","achieve"]},
 {id:"attend",k:"attend",n:1,t:"수업 한 번 출석",ic:"📚",st:["achieve"],need:()=>/^(student|grad|exchange|prof)$/.test(T(()=>R().role,""))},
 {id:"study",k:"study",n:30,t:"도서관에서 30분 공부",ic:"📖",st:["achieve"],need:()=>/^(student|grad|exchange|exam)$/.test(T(()=>R().role,""))},
 {id:"club",k:"club",n:1,t:"동아리 활동 1번",ic:"🎸",st:["social"],need:()=>clubN()>0},
 {id:"board",k:"board",n:1,t:"의뢰 게시판 의뢰 1개 끝내기",ic:"📌",st:["achieve","social"]},
 {id:"ride",k:"rides",n:1,t:"셔틀 한 번 타기",ic:"🚌",st:["explore"]},
 {id:"walk",k:"walk",n:800,t:"캠퍼스 800m 걷기",ic:"👟",st:["explore","achieve"]},
 {id:"frag",k:"frag",n:1,t:"시간의 조각 1개 찾기",ic:"⏳",st:["story","explore"],need:()=>fragN()<T(()=>Explore.FRAG.length,0)},
 {id:"joke",k:"jokes",n:1,t:"아재 교수의 개그 한 번 듣기",ic:"🤭",st:["social","story"]},
 {id:"cquiz",k:"cquiz",n:1,t:"단톡 퀴즈 한 문제 맞히기",ic:"💬",st:["social","achieve"],need:()=>!!window.ChatQuiz&&!ChatQuiz.off}];

/* ───────── 수집품 ───────── */
const STK=[["sakura","🌸","개강"],["iced","☕","아아"],["lib","📚","중도"],["bap","🍱","학식"],["bus","🚌","셔틀"],["cheese","🐱","치즈"],["duck","🦆","자하연 오리"],
 ["maple","🍂","단풍"],["mt","⛰️","관악산"],["fest","🎆","축제"],["night","🌙","밤 산책"],["haetae","🦁","해태"],["lucky","🍀","럭키"],["cap","🎓","학사모"],["enter","🪪","입학 도장"]];
const TRK=[["card","🪪","잃어버린 학생증"],["coffee","☕","반쯤 남은 아메리카노"],["note","📒","누군가의 필기 노트"],["key","🔑","동방 열쇠"],["scarf","🧣","목도리 한 짝"],
 ["band","🎫","축제 팔찌"],["pen","🖊️","끝이 씹힌 볼펜"],["chop","🥢","학식 젓가락"],["ruler","📐","제도용 삼각자"],["ear","🎧","한쪽 이어폰"],["acorn","🌰","다람쥐가 숨긴 도토리"],
 ["slip","🧧","행운 쪽지"],["floppy","💾","오래된 플로피 디스크"],["vial","🧪","라벨 없는 빈 시약병"],["ticket","🎟️","셔틀 회수권"],["photo","📸","필름 사진 한 장"],
 ["doll","🧸","열쇠고리 인형"],["clover","🍀","네잎클로버 책갈피"],["locker","🗝️","녹슨 사물함 열쇠"],["kite","🪁","나무에 걸린 연"]];
const SKINS={gold:["샤 골드","#d4a017"],maple:["관악 단풍","#d9542b"],night:["밤하늘","#2b3a8c"],cherry:["벚꽃","#f4a6c0"],rainbow:["해태 비취","#2fbf9f"]};
function giveStk(id,why){S.stk[id]=(S.stk[id]||0)+1;const s=STK.find(x=>x[0]===id);if(s)float(s[1]+" "+s[2]+" 스티커","#ffd36b");saveSoon();}

/* ───────── 학기 여정 ───────── */
const PER=6,MAXT=30;
const TIERS={1:{stk:"sakura"},2:{title:"관악 입문생"},3:{story:2},4:{skin:"gold"},5:{custom:"medal"},6:{story:3},7:{title:"개근의 맛"},8:{custom:"cape"},
 9:{story:4},10:{skin:"maple"},11:{title:"관악 산책가"},12:{custom:"gradcap"},13:{story:5},14:{stk:"fest"},15:{custom:"pethaetae"},16:{story:6},17:{title:"관악 소식통"},
 18:{skin:"night"},19:{story:7},20:{custom:"wings"},21:{title:"오늘도 출석"},22:{story:8},23:{skin:"cherry"},24:{custom:"crown"},25:{story:9},26:{title:"학기의 주인공"},
 27:{custom:"halo"},28:{stk:"cap"},29:{story:10},30:{title:"관악 개근왕",skin:"rainbow"}};
const CUSTN={medal:"메달",cape:"망토",gradcap:"학사모",pethaetae:"어깨 위 해태",wings:"날개",crown:"왕관",halo:"천사 고리",megaphone:L("메가폰","Megaphone"),fxfire:L("불꽃 효과","Flame effect")};
// 지금 옷장에서 입을 수 없는 보상은 여정표와 앨범에 도장으로 남는다.
// 획득 여부는 계속 jp.maxTier와 album.claimed를 쓴다.
const STAMPS={medal:L("메달 도장","Medal stamp"),cape:L("망토 도장","Cape stamp"),gradcap:L("학사모 도장","Graduation cap stamp"),
  pethaetae:L("해태 도장","Haetae stamp"),wings:L("날개 도장","Wings stamp"),crown:L("왕관 도장","Crown stamp"),
  halo:L("천사 고리 도장","Halo stamp"),megaphone:L("메가폰 도장","Megaphone stamp"),fxfire:L("불꽃 도장","Flame stamp")};
function souvenir(id){return window.Custom?.UNLOCK?.[id]?"꾸미기 "+CUSTN[id]:STAMPS[id];}
function rewardText(r){const a=[];if(r.title)a.push("칭호 「"+r.title+"」");if(r.custom)a.push(souvenir(r.custom));if(r.skin)a.push("킥보드 색 "+SKINS[r.skin][0]);if(r.stk){const s=STK.find(x=>x[0]===r.stk);a.push("스티커 "+(s?s[1]+s[2]:""));}if(r.story)a.push("이야기 "+r.story+"장");return a.join(", ");}
function giveTitle(t){try{window.RPGX._story.giveTitle(t);}catch(_){toast("칭호: "+t);}}
function seasonCheck(){const s=season();if(S.jp.season===s.id)return;if(S.jp.season&&S.jp.pts>0)S.jp.hist.unshift({id:S.jp.season,tier:S.jp.tier,pts:S.jp.pts});S.jp.hist=S.jp.hist.slice(0,8);S.jp.season=s.id;S.jp.pts=0;S.jp.tier=0;saveSoon();}
function addPts(n,why){if(!(n>0))return;seasonCheck();S.jp.pts+=n;float("+"+n+" ★ 여정"+(why?", "+why:""),"#f0b33a");
  const nt=Math.min(MAXT,Math.floor(S.jp.pts/PER));while(S.jp.tier<nt){S.jp.tier++;const t=S.jp.tier;const first=t>S.jp.maxTier;if(first)S.jp.maxTier=t;const r=TIERS[t]||{};
    if(first){if(r.title)giveTitle(r.title);if(r.stk)giveStk(r.stk);if(r.skin&&!S.jp.skin)S.jp.skin=r.skin;}
    banner("🎓","학기 여정 "+t+"단계!",rewardText(r)||"다음 단계까지 ★ "+PER+"개");confetti();snd("badge");}
  saveSoon();badgeDot();}
const tierOK=t=>S.jp.maxTier>=t;
function wrapUnlocks(){const C=window.Custom;if(!C||!C.UNLOCK)return false;
  const add=(id,cond,label)=>{const o=C.UNLOCK[id];if(!o||o._core)return;const f=o[1];o[1]=()=>{try{if(f())return true;}catch(_){}return !!cond();};o[0]=o[0]+", 또는 "+label;o._core=1;};
  for(const [t,r] of Object.entries(TIERS))if(r.custom)add(r.custom,()=>tierOK(+t),"학기 여정 "+t+"단계");
  add("megaphone",()=>S.album.claimed.includes(25),"졸업 앨범 25%");add("fxfire",()=>S.album.claimed.includes(75),"졸업 앨범 75%");
  return true;}

/* ───────── 이야기: 해태의 부탁 ───────── */
const CH=[
 {id:1,tier:0,t:"1장, 정문의 해태",open:"정문 옆 작은 해태 석상의 눈이 반짝인다. \"관악산은 불의 산이야. 옛사람들은 해태를 세워 불기운을 눌렀지. 그런데 요즘 봉인이 흐려졌어. 공부하고, 웃고, 함께 밥 먹는 사람들의 온기가 봉인을 채운단다. 네가 그 온기를 모아 줄래?\"",
  task:"정문 해태 석상 앞에 서기",cond:()=>S.intro.near0||haeHas(0),at:hae(0),end:"\"좋아, 약속했다. 매일 관악을 걸으며 온기를 모아 와. 학기 여정이 차오를수록 다음 이야기가 열릴 거야.\""},
 {id:2,tier:3,t:"2장, 물길을 잇다",open:"\"내 형제들이 캠퍼스 곳곳에 잠들어 있어. 해태끼리 물길이 이어지면 봉인이 튼튼해져.\"",task:"해태 석상 2곳 찾기",cond:()=>haeN()>=2,prog:()=>haeN()+"/2",at:nextHae,end:"물길이 열렸다. 찾은 해태끼리는 이제 눈 깜짝할 새 오갈 수 있다."},
 {id:3,tier:6,t:"3장, 불의 산",open:"\"내가 왜 여기 있는지 알려면 옛이야기부터 들어야 해. 관악당에 떠도는 '불의 산' 전설을 따라가 봐.\"",task:"전설 '불의 산, 관악' 풀기",cond:()=>legDone("fire"),onOpen:()=>{try{Legends.start("fire");}catch(_){}},end:"숭례문 현판, 해태, 연못. 불을 누르려던 옛사람들의 마음이 한 줄로 이어져 있었다."},
 {id:4,tier:9,t:"4장, 시간의 조각",open:"\"봉인은 기억으로도 채워져. 이 캠퍼스의 시간들이 조각나 땅에 묻혀 있어. 탐지기 소리에 귀를 기울여.\"",task:"시간의 조각 3개 찾기",cond:()=>fragN()>=3,prog:()=>fragN()+"/3",end:"조각을 맞추자 1975년, 이곳으로 처음 옮겨 오던 날의 소란이 들리는 것 같다."},
 {id:5,tier:13,t:"5장, 온기를 나누는 사람들",open:"\"혼자 모은 온기는 금방 식어. 함께 웃을 사람들이 필요해.\"",task:"동아리 가입 (또는 인맥 15)",cond:()=>clubN()>=1||rep()>=15,at:SU,end:"동방의 낡은 소파에서 나는 웃음소리. 해태가 \"이 온기야!\" 하고 꼬리를 흔든다."},
 {id:6,tier:16,t:"6장, 봉인의 고리",open:"\"관악에는 여러 얼굴이 있어. 학생, 교수, 조리원, 라이더… 한 얼굴을 깊이 살아 보면 고리가 하나 채워져.\"",task:"어느 신분이든 Lv 3 (봉인의 고리)",cond:()=>ringN()>=1||lv()>=3,end:"고리 하나가 딸깍 맞물렸다. 신분증 지갑 속 카드들이 살짝 따뜻하다."},
 {id:7,tier:19,t:"7장, 네 번째 물길",open:"\"물길이 반쯤 이어졌어. 산 쪽이 아직 뜨거워.\"",task:"해태 석상 4곳 찾기",cond:()=>haeN()>=4,prog:()=>haeN()+"/4",at:nextHae,end:"네 번째 물길이 열리자 버들골 쪽으로 서늘한 바람이 내려온다."},
 {id:8,tier:22,t:"8장, 관악을 걷는 사람",open:"\"봉인은 발걸음으로도 다져져. 이 캠퍼스를 구석구석 밟아 줘.\"",task:"여행 스탬프 12개",cond:()=>stampN()>=12,prog:()=>stampN()+"/12",end:"스탬프 수첩이 묵직하다. 지도에 없던 지름길이 몸에 익었다."},
 {id:9,tier:25,t:"9장, 꺼지지 않는 불",open:"\"밤에도 꺼지지 않는 불이 있어. 도서관 스탠드와 기숙사 창문의 불빛. 사실 그게 진짜 관악의 불이야.\"",task:"시간의 조각 6개 찾기",cond:()=>fragN()>=6,prog:()=>fragN()+"/6",at:LIB,end:"불은 누르는 게 아니라 옮겨 붙이는 것이었다. 해태가 처음으로 웃었다."},
 {id:10,tier:29,t:"10장, 봉인의 밤",open:"\"마지막이야. 여섯 해태를 모두 이어 줘.\"",task:"해태 석상 6곳 모두 찾기",cond:()=>haeN()>=6,prog:()=>haeN()+"/6",at:nextHae,title:"관악의 수호자",
  end:"여섯 물길이 하나로 이어지자 관악산 위로 시원한 바람이 분다. \"고마워. 불은 꺼진 게 아니라 네 안으로 옮겨 갔어. 다음 학기에 또 만나.\""}];
const chCur=()=>CH.find(c=>!S.story.done.includes(c.id))||null;
const chOpen=c=>!!c&&(c.id===1?(S.intro.done||S.intro.step>=1):tierOK(c.tier));
function storyTick(){const c=chCur();if(!c||!chOpen(c))return;
  if(!S.story.seen.includes(c.id)){S.story.seen.push(c.id);saveSoon();try{c.onOpen&&c.onOpen();}catch(_){}if(!TEST&&c.id>1)storyCard(c,false);}
  if(T(c.cond,false)){S.story.done.push(c.id);if(c.title)giveTitle(c.title);addPts(c.id===10?3:2,"이야기");banner("🦁",c.t+" 완료",c.end.slice(0,60)+(c.end.length>60?"…":""));snd("good");
    if(!TEST)setTimeout(()=>storyCard(c,true),900);saveSoon();}}
function storyCard(c,ended){const nx=CH.find(x=>x.id===c.id+1);
  overlay("🦁 해태의 부탁",`<div class="cl-story"><h3>${E(c.t)}</h3><p>${E(ended?c.end:c.open)}</p>${ended?"":`<p class="cl-task">▶ ${E(c.task)}${c.prog?` <b>${E(T(c.prog,""))}</b>`:""}</p>`}
   ${ended&&nx?`<p class="cl-next">다음: <b>${E(nx.t)}</b> — ${tierOK(nx.tier)?"지금 열려 있어요":"학기 여정 "+nx.tier+"단계에서 열려요"}</p>`:""}${ended&&!nx?`<p class="cl-next">이번 학기 이야기는 여기까지. 다음 학기에 새 이야기가 이어집니다.</p>`:""}</div>`,
   [[ended?"좋아":"알겠어",closeOv,true]].concat(!ended&&c.at?[["길 안내",()=>{closeOv();try{QuestNav.track("core:story");}catch(_){}}]]:[]));}

/* ───────── 졸업 앨범 ───────── */
function albumData(){const a=[];const put=(ic,n,f,g)=>{const v=T(f,null);if(!v||!(v[1]>0))return;a.push({ic,n,got:Math.min(v[0],v[1]),tot:v[1],grp:g});};
  put("🏛️","건물 도감",()=>[G.P.dexB.size,G.NAMED.length],"캠퍼스");put("🐈","고양이 도감",()=>[G.P.dexC.size,G.CATS.length],"캠퍼스");
  put("🧭","여행 스탬프",()=>[stampN(),Tour.LM.length],"캠퍼스");put("🗺️","탐험률",()=>[Math.round(Explore.totalPct()),100],"탐험");
  put("🔭","전망 포인트",()=>[__explore.vista.length,Explore.VISTA.length],"탐험");put("⏳","시간의 조각",()=>[fragN(),Explore.FRAG.length],"탐험");put("🦁","해태 석상",()=>[haeN(),Explore.HAE.length],"탐험");
  put("✨","빛알",()=>[Collect.got.size,Collect.SEEDS.length],"수집");put("⛳","녹슨 골프공",()=>[Collect.golfGot.size,Collect.BALLS.length],"수집");
  put("📖","역할 이야기",()=>[__rpgs.done.size,Object.keys(RPGX._story.STORIES).length],"이야기");
  put("📒",L("직업 수첩 이야기","Job notebook stories"),()=>[Object.values(JobQuests.Z.r).filter(x=>x.done).length,Object.keys(JobQuests.D.jobs).length],"이야기");
  put("🌙","도시전설",()=>[Object.keys(Legends.S.done).length,Legends.L.legends.length],"이야기");put("🥚","이스터에그",()=>[Object.keys(Legends.S.eggs).length,Legends.L.eggs.length],"이야기");
  put("🍱","학식 도감",()=>{const L=RPGLife.L();return [L.dish.length,new Set(Object.values(RPGLife.MENU).flat()).size+Object.keys(RPGLife.COMBO).length];},"생활");
  put("📖","관악 사실 카드",()=>[RPGLife.L().facts.length,RPGLife.FACTS.length],"생활");put("🤝","인연 카드",()=>[Object.keys(RPGLife.L().links).length,Object.keys(RPGLife.LINKS).length],"생활");
  put("💗","친해진 사람(♥1+)",()=>[Object.values(RPGLife.L().fr).filter(f=>(f.p||0)>=100).length,20],"사람");put("🎸","동아리",()=>[clubN(),3],"사람");
  put("🤝","상생 인장",()=>[JobCoop.S.seals,10],"사람");
  put("🏷️","칭호",()=>[__rpgs.titles.length,50],"성장");put("⭐","목표 ★",()=>[Object.values(__rpgz.stars).reduce((s,r)=>s+Object.values(r).reduce((a,b)=>a+b,0),0),408],"성장");
  put("😂","밈 사전",()=>[Object.keys(Memes.S.heard).length,Object.keys(Memes.M).length],"이야기");
  a.push({ic:"🏅",n:"스티커",got:STK.filter(s=>S.stk[s[0]]).length,tot:STK.length,grp:"관악 여정"});a.push({ic:"🎁",n:"숨은 물건",got:TRK.filter(s=>S.trk[s[0]]).length,tot:TRK.length,grp:"관악 여정"});
  a.push({ic:"🦁",n:"해태의 부탁",got:S.story.done.length,tot:CH.length,grp:"관악 여정"});return a;}
const albumPct=d=>{d=d||albumData();return d.length?Math.round(100*d.reduce((s,x)=>s+x.got/x.tot,0)/d.length):0;};
const ALBR={10:{title:"앨범 첫 장"},25:{get txt(){return souvenir("megaphone");}},50:{title:"관악 수집가"},75:{get txt(){return souvenir("fxfire");}},100:{title:"관악 졸업생",skin:"rainbow"}};
function albumTick(){const p=albumPct();for(const m of [10,25,50,75,100])if(p>=m&&!S.album.claimed.includes(m)){S.album.claimed.push(m);const r=ALBR[m];if(r.title)giveTitle(r.title);if(r.skin)S.jp.skin=S.jp.skin||r.skin;addPts(3,"앨범 "+m+"%");banner("📔","졸업 앨범 "+m+"%",r.title?"칭호 「"+r.title+"」":r.txt);saveSoon();}}

/* ───────── 늘어난 만큼 세기 ───────── */
let last=null,lastRole=null;
function track(){const c=counters();const role=T(()=>R().role,null);const out={};
  if(last&&role===lastRole)for(const k in c){if(last[k]===undefined)continue;const d=c[k]-last[k];if(d>0&&d<(k==="walk"?400:k==="cells"?40:k==="study"?120:12))out[k]=d;}
  last=c;lastRole=role;return out;}

/* ───────── 하루 ───────── */
function rollDay(){const k=dayKey();if(S.day.key===k)return false;const st=S.intro.style;const r=rng(hs(k+":"+T(()=>__net.me().id,"me")+":"+(st||"")));
  const pool=DG.filter(g=>{if(g.need&&!T(g.need,false))return false;return last?last[g.k]!==undefined:true;});const pick=[];
  const w=g=>(st&&g.st.includes(st)?3:1);while(pick.length<3&&pool.length){const tot=pool.reduce((s,g)=>s+w(g),0);let x=r()*tot,i=0;for(;i<pool.length;i++){x-=w(pool[i]);if(x<=0)break;}pick.push(pool.splice(Math.min(i,pool.length-1),1)[0]);}
  const names=T(()=>G.NAMED.filter(b=>b.door!=null&&b.name),[]);const lb=names.length?names[Math.floor(r()*names.length)]:null;let gb=names.length?names[Math.floor(r()*names.length)]:null;if(gb===lb&&names.length>1)gb=names[(names.indexOf(gb)+1)%names.length];
  let gift=null;if(gb){const p=bc(gb);const a=r()*Math.PI*2,d=14+r()*20;const nn=T(()=>G.nearestNode(p.x+Math.cos(a)*d,p.z+Math.sin(a)*d),null);const n=nn!=null&&G.NODES[nn];gift={x:n?n[0]:p.x,z:n?n[1]:p.z,near:gb.name,item:TRK[Math.floor(r()*TRK.length)][0]};}
  S.day={key:k,goals:pick.map(g=>({id:g.id,p:0,done:false})),bonus:false,lucky:lb?Object.assign({name:lb.name},bc(lb)):null,luckyGot:false,gift,giftGot:false,shown:false,opened:false};
  clearGift();saveSoon();badgeDot();return true;}
function attend(){const k=dayKey(),a=S.att;if(a.last===k)return;let note="";
  if(!a.last)a.streak=1;else{const gap=dayNum(k)-dayNum(a.last);if(gap===1)a.streak++;else if(gap>1){const miss=gap-1;if(a.shield>=miss){a.shield-=miss;a.streak++;note=`휴강 쿠폰 ${miss}장으로 연속 기록을 지켰어요`;}else{a.streak=Math.max(1,Math.floor(a.streak/2));note="연속 기록이 절반으로 줄었어요 (전부 사라지진 않아요)";}}}
  a.last=k;a.total++;a.best=Math.max(a.best,a.streak);if(a.streak%7===0&&a.shield<2){a.shield++;note=(note?note+", ":"")+"휴강 쿠폰 +1";}a.log=[k].concat(a.log).slice(0,30);
  const cyc=(a.streak-1)%7;giveStk(STK[(a.total-1)%12][0]);addPts(cyc===6?3:1,"출석");
  try{if(window.Balance&&Balance.grant)Balance.grant("daily","core:attend",{xp:20+Math.min(a.streak,10)*3,why:"출석"});else window.RPG._.xp(20,"출석");}catch(_){}
  if([7,14,30,50,100].includes(a.streak))giveTitle(a.streak+"일 개근");
  banner("📅",`출석 ${a.total}일째, 🔥 연속 ${a.streak}일`,note||(cyc===6?"7일째 보너스! 여정 ★3":"내일도 오면 연속 "+(a.streak+1)+"일"));snd("bell");saveSoon();}
function goalTick(inc){let ch=false;for(const g of S.day.goals){if(g.done)continue;const d=DG.find(x=>x.id===g.id);if(!d)continue;const v=inc[d.k];if(!v)continue;g.p=Math.min(d.n,g.p+v);ch=true;
    if(g.p>=d.n){g.done=true;S.rec.goalsDone++;addPts(1,"오늘의 목표");float(d.ic+" "+d.t+" 완료!","#7ed957");snd("good");weekAdd();}}
  if(!S.day.bonus&&S.day.goals.length&&S.day.goals.every(g=>g.done)){S.day.bonus=true;addPts(2,"오늘 목표 모두");banner("🌟","오늘의 목표 완료!","보너스 ★2, 내일 새 목표 3개");confetti();}
  if(ch)saveSoon();}
function weekAdd(){const id=T(()=>Math.floor(G.dayIdx()/7),0);if(S.week.id!==id)S.week={id,n:0,got:false};S.week.n++;if(!S.week.got&&S.week.n>=5){S.week.got=true;const s=T(()=>RPGLife.semNow(),null);addPts(3,"주간 도전");banner(s?s.icon:"📆",(s?s.name:"이번 주간")+" 도전 완료","오늘의 목표 5개, ★3");}}
const semName=()=>T(()=>{const s=RPGLife.semNow();return s.icon+" "+s.name;},"");

/* 숨은 물건 3D (스프라이트 하나, 가까울 때만 보임) */
let giftObj=null;
function clearGift(){if(giftObj){try{G.scene.remove(giftObj);giftObj.material.map.dispose();giftObj.material.dispose();}catch(_){}giftObj=null;}}
function giftTick(){const g=S.day.gift;if(!g||S.day.giftGot||!G||!window.THREE){clearGift();return;}const d=dist(g);
  if(!giftObj&&d<70){const cv=document.createElement("canvas");cv.width=cv.height=64;const x=cv.getContext("2d");const gr=x.createRadialGradient(32,32,4,32,32,31);gr.addColorStop(0,"rgba(255,230,140,.95)");gr.addColorStop(1,"rgba(255,230,140,0)");x.fillStyle=gr;x.fillRect(0,0,64,64);x.font="34px serif";x.textAlign="center";x.textBaseline="middle";x.fillText("🎁",32,34);
    const tx=new THREE.CanvasTexture(cv);giftObj=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthWrite:false}));giftObj.scale.set(1.5,1.5,1);giftObj.position.set(g.x,T(()=>G.hAt(g.x,g.z),0)+1.1,g.z);giftObj.name="coreGift";G.scene.add(giftObj);}
  if(giftObj){giftObj.visible=d<70;giftObj.position.y=T(()=>G.hAt(g.x,g.z),0)+1.1+Math.sin(performance.now()/400)*0.15;}
  if(d<3.5){S.day.giftGot=true;S.trk[g.item]=(S.trk[g.item]||0)+1;const t=TRK.find(x=>x[0]===g.item)||TRK[0];clearGift();addPts(1,"숨은 물건");banner(t[1],"숨은 물건 발견: "+t[2],"졸업 앨범에 붙였어요, 내일 또 숨어요");confetti();snd("coin");saveSoon();badgeDot();}}
function luckyTick(){const l=S.day.lucky;if(!l||S.day.luckyGot)return;if(dist(l)<24){S.day.luckyGot=true;giveStk("lucky");addPts(1,"럭키 장소");banner("🍀","오늘의 럭키 장소: "+l.name,"행운 스티커와 ★1");snd("good");saveSoon();badgeDot();}}

/* ───────── 첫걸음 ───────── */
const STYLES=[["achieve","🏆","성장하고 싶어서","레벨, 칭호, 목표 ★"],["explore","🧭","구석구석 보고 싶어서","탐험, 빛알, 여행 스탬프"],["social","🤝","사람 만나러","대화, 동아리, 함께하기"],["story","📖","이야기가 궁금해서","전설, 해태의 부탁"]];
const STEP3={explore:{t:"셔틀 한 번 타 보기",tip:"정류장에서 E로 탑승해요. 추적기 ▶(G)는 멀면 셔틀까지 알아서 골라 줘요.",k:"rides"},
 achieve:{t:"학생회관에서 학식 먹기",tip:"멀면 B로 공유 킥보드를 타요. 학관에 들어가(E) 식당에서 먹어요.",k:"meals",at:SU},
 social:{t:"학생회관 가 보기",tip:"동아리 방과 식당이 모인 곳. B 킥보드, 🌐로 다른 사람과 함께하기.",at:SU,near:true},
 story:{t:"자하연 가 보기",tip:"연못에 얽힌 전설이 많아요. B 킥보드로 빠르게, M 지도로 위치 확인.",at:JAHA,near:true}};
function introSteps(){const s3=STEP3[S.intro.style||"explore"]||STEP3.explore;return [
 {t:"정문 해태 석상 찾아가기",tip:"오른쪽 추적기의 ▶ 또는 G 키를 누르면 알아서 걸어가요. 휴대폰은 추적기를 톡.",at:hae(0),near:true,r:8},
 {t:"사람에게 말 걸기",tip:"가까운 사람 앞에서 E (휴대폰은 화면의 말풍선 버튼).",k:"talks",alt:"met"},
 Object.assign({r:30},s3),
 {t:"📅 오늘 카드 열어 보기",tip:"상태판의 📅 버튼. 매일 출석, 오늘의 목표, 럭키 장소가 여기 있어요.",open:true}];}
function isNewcomer(){if(!fresh)return false;const r=R();if(!r)return false;return (r.lv||1)<=1&&(r.xp||0)<60&&stampN()<2&&T(()=>Collect.got.size,0)<3&&!T(()=>__rpgs.titles.length,0);}
function introTick(inc){const I=S.intro;if(I.done)return;
  if(!I.style){I.asked=true;I.style="explore";saveSoon();try{QuestNav.track("core:intro");}catch(_){}pill();return;}
  const st=introSteps()[I.step];if(!st){finishIntro();return;}let ok=false;
  if(st.near||st.r&&st.at&&!st.k){const p=T(st.at,null);if(p&&dist(p)<(st.r||12))ok=true;}
  if(st.k&&(inc[st.k]||(st.alt&&inc[st.alt])))ok=true;if(st.open&&S.day.opened)ok=true;
  if(I.step===0&&ok)I.near0=true;
  if(ok){I.step++;I.min=true;/* 첫 단계 뒤로는 한 줄로 접어 둔다(목표는 추적기에도 있다) */const rw=[()=>{giveStk("enter");addPts(1,"첫걸음");},()=>addPts(1,"첫걸음"),()=>{giveStk("haetae");addPts(1,"첫걸음");},()=>{}][I.step-1];try{rw&&rw();}catch(_){}snd("good");confetti();
    if(I.step>=introSteps().length)finishIntro();else{float("첫걸음 "+I.step+"/4 ✔","#7ed957");}saveSoon();}
  pill();}
function finishIntro(){S.intro.done=true;giveTitle("관악 첫걸음");addPts(2,"첫걸음 완료");banner("🎒","관악 첫걸음 완료!","이제 매일 📅에서 오늘의 관악을 확인하세요. 해태의 부탁 2장은 여정 3단계에서.");saveSoon();pill();}
function askStyle(){overlay("🦁 자네는 왜 관악에 왔나?",`<p class="cl-lead">${E(CH[0].open)}</p><p class="cl-lead"><small>고른 이유에 맞춰 첫 목표와 매일의 목표가 달라져요. (언제든 여정 화면에서 바꿀 수 있어요)</small></p>
  <div class="cl-styles">${STYLES.map(s=>`<button type="button" data-st="${s[0]}"><b>${s[1]} ${E(s[2])}</b><small>${E(s[3])}</small></button>`).join("")}</div>`,[["나중에",()=>{closeOv();S.intro.style="explore";S.intro.min=true;saveSoon();pill();}]],true);
  const ov=$("core-ov");ov.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{S.intro.style=b.dataset.st;closeOv();saveSoon();snd("click");const s=STYLES.find(x=>x[0]===S.intro.style);toast(s[1]+" "+s[2]+" — 첫 목표를 추적기에 올렸어요");
    try{QuestNav.track("core:intro");}catch(_){}if(S.day.key===dayKey()&&!S.day.goals.some(g=>g.p>0)){S.day.key=null;rollDay();S.day.shown=true;}pill();});}
function skipIntro(){S.intro.done=true;S.intro.skipped=true;S.intro.style=S.intro.style||"explore";saveSoon();pill();}
function pill(){let el=$("core-pill");const I=S.intro;const st=!I.done&&I.style?introSteps()[I.step]:null;if(!st||TEST){if(el)el.hidden=true;return;}
  if(!el){el=document.createElement("div");el.id="core-pill";el.className="ui-keep";document.body.appendChild(el);}
  el.hidden=false;el.classList.toggle("min",!!I.min);
  el.innerHTML=`<button type="button" class="cl-pmain" aria-label="첫걸음 안내 펼치기/접기"><b>🎒 첫걸음 ${I.step+1}/4</b> ${E(st.t)}</button>${I.min?"":`<div class="cl-ptip">${E(st.tip)}</div><div class="cl-pacts"><button type="button" data-a="go">▶ 길 안내</button><button type="button" data-a="skip">건너뛰기</button></div>`}`;
  el.querySelector(".cl-pmain").onclick=()=>{I.min=!I.min;saveSoon();pill();};
  const go=el.querySelector('[data-a="go"]');if(go)go.onclick=()=>{if(st.open)today();else{try{QuestNav.track("core:intro");QuestNav.autoTo("core:intro");}catch(_){}}};
  const sk=el.querySelector('[data-a="skip"]');if(sk)sk.onclick=skipIntro;}

/* ───────── QuestNav 목표 ───────── */
function navGoals(){const out=[];if(!G)return out;
  const I=S.intro;if(!I.done&&I.style){const st=introSteps()[I.step];const p=st&&st.at?T(st.at,null):null;if(st&&p)out.push({id:"core:intro",title:"🎒 첫걸음: "+st.t,sub:st.tip.slice(0,40),kind:"main",x:p.x,z:p.z,priority:950,r:st.r||10});}
  const c=chCur();if(c&&chOpen(c)&&c.at&&!(c.id===1&&!I.done)){const p=T(c.at,null);if(p)out.push({id:"core:story",title:"🦁 "+c.t,sub:c.task,kind:"main",x:p.x,z:p.z,priority:70,r:14});}
  const l=S.day.lucky;if(l&&!S.day.luckyGot&&l.x!=null)out.push({id:"core:lucky",title:"🍀 오늘의 럭키 장소",sub:l.name,kind:"daily",x:l.x,z:l.z,priority:40,reward:30,r:22});
  return out;}

/* ───────── 손맛 ───────── */
let floats=[],fT=0;
function float(text,color){if(TEST)return;floats.push([text,color]);if(!fT)fT=setTimeout(flushFloat,120);}
function flushFloat(){fT=0;const list=floats.splice(0,3);floats=[];list.forEach(([t,c],i)=>{const el=document.createElement("div");el.className="cl-float"+(calm()?" calm":"");el.textContent=t;el.style.color=c||"#fff";el.style.top=(40-i*4.5)+"%";document.body.appendChild(el);setTimeout(()=>el.remove(),1500);});}
let bq=[],bOn=false;
function banner(ic,title,sub){bq.push([ic,title,sub]);if(!bOn)nextBanner();}
function nextBanner(){const b=bq.shift();if(!b){bOn=false;return;}bOn=true;const el=document.createElement("div");el.className="cl-banner"+(calm()?" calm":"");el.setAttribute("role","status");
  el.innerHTML=`<span class="ic">${E(b[0])}</span><div><b>${E(b[1])}</b>${b[2]?`<small>${E(b[2])}</small>`:""}</div>`;document.body.appendChild(el);setTimeout(()=>{el.classList.add("out");setTimeout(()=>{el.remove();nextBanner();},350);},2600);}
function confetti(){if(calm()||TEST)return;const box=document.createElement("div");box.className="cl-conf";const cols=["#f0b33a","#e9776b","#5ec2b0","#7f9cff","#ffd36b","#ff8fc4"];
  for(let i=0;i<16;i++){const s=document.createElement("i");const a=Math.random()*Math.PI*2,d=60+Math.random()*90;s.style.setProperty("--dx",Math.cos(a)*d+"px");s.style.setProperty("--dy",(Math.sin(a)*d-40)+"px");s.style.background=cols[i%cols.length];s.style.animationDelay=(Math.random()*0.08)+"s";box.appendChild(s);}
  document.body.appendChild(box);setTimeout(()=>box.remove(),1200);}
let W={lv:null,xp:null,pay:null,role:null,titles:null,t0:0},combo={n:0,t:0},xpAcc=0,payAcc=0,accT=0;
function watch(){const r=R();if(!r||!G||!started())return;const now=performance.now();const tl=T(()=>__rpgs.titles.length,0);
  if(W.role!==r.role||W.lv===null){W={lv:r.lv,xp:r.xp,pay:G.P.pay,role:r.role,titles:tl,t0:now};return;}
  if(now-W.t0>4000){
    if(r.lv===W.lv+1){banner("⬆️","레벨 업! Lv "+r.lv,T(()=>window.RPG._.ROLES[r.role].name,"")+", 능력이 한 단계 올랐어요");confetti();bump();}
    else if(r.lv===W.lv&&r.xp>W.xp&&r.xp-W.xp<5000){xpAcc+=r.xp-W.xp;bump();}
    const dp=G.P.pay-W.pay;if(dp>=100&&dp<200000){payAcc+=dp;bump();}
    if(tl>W.titles){const t=T(()=>__rpgs.titles[tl-1],"");banner("🏷️","새 칭호 「"+t+"」","캐릭터 머리 위 이름표에 붙었어요");}}
  W.lv=r.lv;W.xp=r.xp;W.pay=G.P.pay;W.titles=tl;
  if((xpAcc||payAcc)&&now-accT>700){accT=now;if(!calm()){if(xpAcc)float("+"+xpAcc+" XP","#9fe3ff");if(payAcc)float("+"+payAcc.toLocaleString()+"원","#ffd36b");}xpAcc=0;payAcc=0;}}
function bump(){const now=Date.now();combo.n=now-combo.t<25000?combo.n+1:1;combo.t=now;if(combo.n>S.rec.bestCombo){S.rec.bestCombo=combo.n;saveSoon();}
  let el=$("cl-combo");if(combo.n<3){if(el)el.hidden=true;return;}if(!el){el=document.createElement("div");el.id="cl-combo";document.body.appendChild(el);}el.hidden=false;el.textContent="콤보 ×"+combo.n;el.classList.remove("pop");void el.offsetWidth;if(!calm())el.classList.add("pop");
  clearTimeout(bump.t);bump.t=setTimeout(()=>{el.hidden=true;},25000);}

/* 킥보드 색 */
function skinTick(){if(!G||!window.Move)return;const on=T(()=>Move.state().ride,false);if(!on)return;const v=G.scene.getObjectByName("mvVehicle");if(!v)return;const sk=S.jp.skin&&SKINS[S.jp.skin];
  v.traverse(o=>{if(!o.isMesh||!o.material||!o.material.color)return;const m=o.material;if(m.userData.coreOrig==null){const h=m.color.getHexString();if(h!=="7ed957"&&h!=="e9776b")return;m.userData.coreOrig=h;}m.color.set(sk?sk[1]:"#"+m.userData.coreOrig);});}

/* ───────── 화면: 겹창 ───────── */
function busy(){const c=$("card");if(c&&!c.hidden)return true;if($("gm-title")||$("core-ov"))return true;if(document.querySelector("#gm-menu:not([hidden]),.ui-ov:not([hidden])"))return true;
  const l=$("loading");if(l&&!l.hidden&&getComputedStyle(l).display!=="none")return true;if(T(()=>Custom.isOpen,false))return true;return false;}
function overlay(title,html,acts,modal){closeOv();const ov=document.createElement("div");ov.id="core-ov";ov.className="cl-ov"+(modal?" modal":"");ov.setAttribute("role","dialog");ov.setAttribute("aria-label",title);
  ov.innerHTML=`<div class="cl-box"><div class="cl-head"><h2>${E(title)}</h2><button type="button" class="cl-x" aria-label="닫기">✕</button></div><div class="cl-body">${html}</div><div class="cl-acts"></div></div>`;
  document.body.appendChild(ov);ov.querySelector(".cl-x").onclick=closeOv;ov.addEventListener("click",e=>{if(e.target===ov)closeOv();});
  const ac=ov.querySelector(".cl-acts");for(const [l,f,p] of acts||[]){const b=document.createElement("button");b.type="button";b.textContent=l;if(p)b.className="pri";b.onclick=f;ac.appendChild(b);}snd("open");return ov;}
function closeOv(){const o=$("core-ov");if(o){o.remove();snd("close");}}
addEventListener("keydown",e=>{if(e.key==="Escape"&&$("core-ov")){e.stopPropagation();e.preventDefault();closeOv();}},true);

const bar=(p,c)=>`<span class="cl-bar"><i style="width:${cl(p,0,100)}%;${c?"background:"+c:""}"></i></span>`;
function nextAt(list){const m=kstMin();let best=1e9;for(const h of [0,1])for(const x of list){const t=Math.floor(m/60)*60+h*60+x;if(t>m-1&&t-m<best)best=t-m;}return {at:hm(m+best),in:Math.max(0,Math.round(best))};}
function todayHTML(){rollDay();const a=S.att,d=new Date(Date.now()+9*3600e3);const dots=[...Array(7)].map((_,i)=>`<i class="${i<((a.streak-1)%7+1)?"on":""}${i===6?" big":""}"></i>`).join("");
  const wx=T(()=>Mind.W.weather,null);const menu=T(()=>RPGLife.todayMenu("점심").join(", "),null);const ev=T(()=>{const e=Mind.eventToday();return e&&(e.name||e.n||e.title);},null);
  const boss=nextAt([20,50]),meet=nextAt([0,30]);const on=T(()=>__net.status()==="online",false);const ps=on?T(()=>__net.players().filter(p=>p.online&&p.sameCh),[]):[];
  const news=on?(ps.length?`지금 같은 채널 ${ps.length}명, ${ps.slice(0,2).map(p=>E(p.label||p.name)+" Lv"+(p.lv||1)).join(", ")}`:"지금 같은 채널엔 나뿐이에요"):"🌐 함께하기에 접속하면 친구 소식이 보여요";
  const goals=S.day.goals.map(g=>{const dd=DG.find(x=>x.id===g.id);if(!dd)return "";return `<li class="${g.done?"done":""}"><span>${dd.ic} ${E(dd.t)}</span>${bar(100*g.p/dd.n,g.done?"#7ed957":"")}<b>${g.done?"✔":(dd.k==="walk"?Math.floor(g.p)+"m":g.p+"/"+dd.n)}</b></li>`;}).join("");
  const c=chCur();const tier=S.jp.tier,inT=S.jp.pts-tier*PER;const nr=TIERS[tier+1];const gf=S.day.gift;
  return `<div class="cl-att"><div><b>🔥 연속 ${a.streak}일</b> <small>최고 ${a.best}, 총 ${a.total}일, 휴강 쿠폰 ${a.shield}장</small></div><div class="cl-dots">${dots}</div></div>
  <div class="cl-grid">${wx?`<div><small>날씨</small>${E(wx)}</div>`:""}${menu?`<div><small>오늘 점심 학식</small>${E(menu)}</div>`:""}<div><small>오늘의 관악</small>${E(ev||semName()||"평범한 하루")}</div>
   <div><small>⚔️ 다음 공동 보스</small>${boss.at} <em>(${boss.in}분 뒤)</em></div><div><small>⚡ 번개 모임</small>${meet.at} <em>(${meet.in}분 뒤)</em></div><div class="wide"><small>친구 소식</small>${news}</div></div>
  <h4>오늘의 목표 <small>하나에 ★1, 모두 하면 ★2 더</small></h4><ul class="cl-goals">${goals||"<li>불러오는 중…</li>"}</ul>
  <h4>오늘의 깜짝</h4><div class="cl-sur"><div>${S.day.luckyGot?"✔":"🍀"} 럭키 장소: <b>${E(S.day.lucky?S.day.lucky.name:"?")}</b> ${S.day.luckyGot?"":`<button type="button" data-a="lucky">길 안내</button>`}</div>
   <div>${S.day.giftGot?"✔ 찾았어요":"🎁 숨은 물건: <b>"+E(gf?gf.near:"?")+"</b> 근처 어딘가 (가까이 가면 반짝여요)"}</div></div>
  ${c?`<h4>🦁 해태의 부탁</h4><p class="cl-st">${chOpen(c)?`<b>${E(c.t)}</b> — ${E(c.task)}${c.prog?" <b>"+E(T(c.prog,""))+"</b>":""}`:`🔒 <b>${E(c.t)}</b>, 학기 여정 ${c.tier}단계에서 열려요`}</p>`:""}
  <h4>🎓 학기 여정 ${tier}/${MAXT}단계 <small>${E(season().name)}</small></h4>${bar(100*inT/PER,"#f0b33a")}<p class="cl-st"><small>${tier>=MAXT?"이번 학기 여정 완주!":`다음 단계까지 ★${PER-inT}, 보상: ${E(rewardText(nr||{})||"스티커")}`}</small></p>`;}
function today(){S.day.opened=true;S.day.shown=true;saveSoon();badgeDot();const ov=overlay("📅 오늘의 관악, "+(new Date(Date.now()+9*3600e3).getUTCMonth()+1)+"월 "+new Date(Date.now()+9*3600e3).getUTCDate()+"일 ("+WD[new Date(Date.now()+9*3600e3).getUTCDay()]+")",todayHTML(),[["학기 여정, 앨범",()=>journey("pass")],["닫기",closeOv,true]]);
  const lb=ov.querySelector('[data-a="lucky"]');if(lb)lb.onclick=()=>{closeOv();try{QuestNav.track("core:lucky");}catch(_){}};}

/* 여정 화면 (겹창, 게임 메뉴 탭 공용) */
const TABS=[["pass","🎓 학기 여정"],["story","🦁 이야기"],["album","📔 졸업 앨범"],["rec","🏆 기록"]];
function render(body,tab){tab=tab||"pass";let h=`<div class="cl-tabs">${TABS.map(t=>`<button type="button" data-t="${t[0]}" class="${t[0]===tab?"on":""}">${t[1]}</button>`).join("")}</div>`;
  if(tab==="pass"){const tier=S.jp.tier;h+=`<p class="cl-lead">${E(season().name)}, ★ ${S.jp.pts}, ${tier}/${MAXT}단계 ${semName()?", 게임 속 학기: "+E(semName()):""}</p>${bar(100*tier/MAXT,"#f0b33a")}
   <p class="cl-st"><small>${L("★ 모으는 법: 출석 1(7일째 3), 오늘의 목표 1씩, 모두 2, 럭키 장소 1, 숨은 물건 1, 이야기 장 2, 주간 도전 3 (오늘의 목표 5개), 앨범 단계 3.","Earn stars from attendance (1, or 3 on day 7), daily goals (1 each, 2 extra for all), lucky spots (1), hidden objects (1), story chapters (2), weekly challenges (3 for five daily goals) and album milestones (3).")} <span>${window.Custom?.UNLOCK?L("꾸미기 해금은 학기가 바뀌어도 남아요.","Unlocked cosmetics carry over to the next semester."):L("도장은 학기가 바뀌어도 여정표에 남아요.","Stamps stay on your journey list across semesters.")}</span></small></p>
   <ol class="cl-tiers">${Object.keys(TIERS).map(Number).map(t=>`<li class="${t<=tier?"got":t===tier+1?"next":""}"><b>${t}</b><span>${E(rewardText(TIERS[t]))}</span>${t<=S.jp.maxTier&&t>tier?"<em>지난 학기에 받음</em>":""}</li>`).join("")}</ol>
   <h4>킥보드 색</h4><div class="cl-skins"><button type="button" data-skin="" class="${!S.jp.skin?"on":""}">기본</button>${Object.entries(SKINS).map(([k,v])=>{const own=Object.entries(TIERS).some(([t,r])=>r.skin===k&&tierOK(+t))||(k==="rainbow"&&S.album.claimed.includes(100));return `<button type="button" data-skin="${k}" ${own?"":"disabled"} class="${S.jp.skin===k?"on":""}"><i style="background:${v[1]}"></i>${E(v[0])}${own?"":" 🔒"}</button>`;}).join("")}</div>
   <h4>나는 왜 관악에 왔나</h4><div class="cl-skins">${STYLES.map(s=>`<button type="button" data-style="${s[0]}" class="${S.intro.style===s[0]?"on":""}">${s[1]} ${E(s[2])}</button>`).join("")}</div><p class="cl-st"><small>내일부터 오늘의 목표가 이 이유에 맞게 더 자주 나와요.</small></p>`;}
  if(tab==="story"){h+=`<p class="cl-lead">관악산의 불기운을 누르는 봉인이 흐려졌다. 정문 해태의 부탁을 따라 봉인을 다시 채우자. 장은 학기 여정 단계로 열리고, 과제는 캠퍼스에서 한 일로 끝난다.</p><ol class="cl-ch">${CH.map(c=>{const d=S.story.done.includes(c.id),o=chOpen(c);
    return `<li class="${d?"got":o?"next":""}"><b>${E(c.t)}</b><span>${d?E(c.end):o?E(c.task)+(c.prog?", "+E(T(c.prog,"")):""):"🔒 학기 여정 "+c.tier+"단계에서 열림"}</span>${o&&!d?`<button type="button" data-ch="${c.id}">이야기 보기</button>`:""}</li>`;}).join("")}</ol>`;}
  if(tab==="album"){const d=albumData(),p=albumPct(d);const grp={};for(const x of d)(grp[x.grp]=grp[x.grp]||[]).push(x);
    h+=`<p class="cl-lead">관악 졸업 앨범 <b>${p}%</b>, 모든 수집을 한 장에. 10, 25, 50, 75, 100%마다 보상.</p>${bar(p,"#ff8fc4")}<p class="cl-st"><small>${[10,25,50,75,100].map(m=>(S.album.claimed.includes(m)?"✔ ":"")+m+"% "+(ALBR[m].title?"「"+ALBR[m].title+"」":"<span>"+E(ALBR[m].txt)+"</span>")).join(", ")}</small></p>
    ${Object.entries(grp).map(([g,xs])=>`<h4>${E(g)}</h4><ul class="cl-alb">${xs.map(x=>`<li><span>${x.ic} ${E(x.n)}</span>${bar(100*x.got/x.tot,x.got>=x.tot?"#7ed957":"")}<b>${x.got}/${x.tot}</b></li>`).join("")}</ul>`).join("")}
    <h4>스티커</h4><div class="cl-stk">${STK.map(s=>`<span class="${S.stk[s[0]]?"on":""}" title="${E(s[2])}">${S.stk[s[0]]?s[1]:"❔"}${S.stk[s[0]]>1?`<sub>${S.stk[s[0]]}</sub>`:""}</span>`).join("")}</div>
    <h4>숨은 물건</h4><div class="cl-stk">${TRK.map(s=>`<span class="${S.trk[s[0]]?"on":""}" title="${E(S.trk[s[0]]?s[2]:"???")}">${S.trk[s[0]]?s[1]:"❔"}</span>`).join("")}</div>`;}
  if(tab==="rec"){const a=S.att;const on=T(()=>__net.status()==="online",false);const ps=T(()=>__net.players(),[]);const me=T(()=>__net.me(),null);
    const ch=ps.filter(p=>p.online&&p.sameCh).concat(me&&on?[{label:(me.name||"나")+" (나)",lv:lv(),roleName:T(()=>window.RPG._.ROLES[R().role].name,""),title:T(()=>__rpgs.title,""),me:1}]:[]).sort((x,y)=>(y.lv||0)-(x.lv||0)).slice(0,10);
    const rec=ps.filter(p=>!p.online&&p.lastSeen).sort((x,y)=>(y.lastSeen||0)-(x.lastSeen||0)).slice(0,6);
    h+=`<div class="cl-grid"><div><small>연속 출석</small>🔥 ${a.streak}일 (최고 ${a.best})</div><div><small>출석한 날</small>${a.total}일</div><div><small>최고 콤보</small>×${S.rec.bestCombo}</div><div><small>끝낸 오늘의 목표</small>${S.rec.goalsDone}개</div><div><small>해태의 부탁</small>${S.story.done.length}/${CH.length}장</div><div><small>졸업 앨범</small>${albumPct()}%</div></div>
    ${S.jp.hist.length?`<h4>지난 학기</h4><ul class="cl-alb">${S.jp.hist.map(x=>`<li><span>${E(x.id.replace("-spring"," 봄").replace("-fall"," 가을"))}</span><b>${x.tier}단계, ★${x.pts}</b></li>`).join("")}</ul>`:""}
    <h4>지금 이 채널 (레벨순)</h4>${on?`<ol class="cl-rank">${ch.map(p=>`<li class="${p.me?"me":""}"><b>${E(p.label||p.name)}</b> Lv ${p.lv||1} <small>${E(p.roleName||"")}${p.title?", 「"+E(p.title)+"」":""}</small></li>`).join("")}</ol>`:`<p class="cl-st">🌐 함께하기에 접속하면 같은 채널 사람들과 기록을 견줄 수 있어요.</p>`}
    ${rec.length?`<h4>최근 다녀간 사람들</h4><ul class="cl-alb">${rec.map(p=>`<li><span>${E(p.label||p.name)}</span><b>Lv ${p.lv||1}</b></li>`).join("")}</ul>`:""}`;}
  body.innerHTML=h;
  body.querySelectorAll(".cl-tabs [data-t]").forEach(b=>b.onclick=()=>{snd("click");render(body,b.dataset.t);});
  body.querySelectorAll("[data-skin]").forEach(b=>b.onclick=()=>{S.jp.skin=b.dataset.skin||null;saveSoon();skinTick();render(body,"pass");});
  body.querySelectorAll("[data-style]").forEach(b=>b.onclick=()=>{S.intro.style=b.dataset.style;saveSoon();render(body,"pass");});
  body.querySelectorAll("[data-ch]").forEach(b=>b.onclick=()=>{const c=CH.find(x=>x.id===+b.dataset.ch);try{GameMenu.close();}catch(_){}storyCard(c,false);});}
function journey(tab){const ov=overlay("🎓 관악 여정","",[["닫기",closeOv,true]]);render(ov.querySelector(".cl-body"),tab);}

/* HUD 버튼 */
function badgeDot(){const n=!S.day.opened?1:0;for(const id of ["cl-btn","cl-qbtn"]){const b=$(id);if(b)b.classList.toggle("dot",n>0);}}
function addUI(){const btns=document.querySelector("#hud .btns");if(btns&&!$("cl-btn")){const b=document.createElement("button");b.type="button";b.id="cl-btn";b.className="ui-keep";b.textContent="📅 오늘";b.title="오늘의 관악, 출석, 학기 여정";b.onclick=today;const m=$("gm-btn");m&&m.nextSibling?btns.insertBefore(b,m.nextSibling):btns.prepend(b);}
  const q=document.querySelector("#hud .ui-quick");if(q&&!$("cl-qbtn")){const b=document.createElement("button");b.type="button";b.id="cl-qbtn";b.className="ui-ico";b.textContent="📅";b.setAttribute("aria-label","오늘의 관악");b.onclick=today;q.insertBefore(b,q.children[2]||null);}
  const GM=window.GameMenu;if(GM&&GM.render&&!GM.render.journey)GM.render.journey=body=>render(body,"pass");badgeDot();return !!$("cl-btn");}

/* ───────── 스타일 ───────── */
function css(){if($("cl-css"))return;const s=document.createElement("style");s.id="cl-css";s.textContent=`
#core-pill{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:60;max-width:min(420px,92vw);background:rgba(18,22,28,.9);color:#f3efe6;border:1px solid rgba(240,179,58,.55);border-radius:12px;padding:6px 10px;font-size:13px;box-shadow:0 4px 16px rgba(0,0,0,.35)}
#core-pill .cl-pmain{all:unset;cursor:pointer;display:block}#core-pill .cl-ptip{font-size:12px;color:#c9c3b6;margin-top:3px}#core-pill .cl-pacts{display:flex;gap:6px;margin-top:5px}
#core-pill .cl-pacts button{font-size:12px;padding:2px 8px;border-radius:8px;border:1px solid #555;background:#2a2f37;color:#fff;cursor:pointer}#core-pill .cl-pacts button[data-a=go]{background:#f0b33a;color:#1b1b1b;border-color:#f0b33a}
body.ui-clean #core-pill,body.ui-clean .cl-float,body.ui-clean #cl-combo{display:none!important}
.cl-ov{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.28)}
.cl-box{width:min(560px,94vw);max-height:86vh;display:flex;flex-direction:column;background:rgba(20,24,30,.97);color:#f3efe6;border:1px solid rgba(255,255,255,.12);border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.5);font-size:14px}
.cl-head{display:flex;align-items:center;padding:10px 14px 6px}.cl-head h2{flex:1;margin:0;font-size:17px}.cl-x{background:none;border:0;color:#aaa;font-size:18px;cursor:pointer}
.cl-body{padding:4px 14px 8px;overflow:auto}.cl-acts{display:flex;gap:8px;justify-content:flex-end;padding:8px 14px 12px}
.cl-acts button,.cl-body button{border-radius:8px;border:1px solid #4a505a;background:#2a2f37;color:#fff;padding:5px 11px;cursor:pointer;font:inherit;font-size:13px}.cl-acts .pri{background:#f0b33a;color:#1b1b1b;border-color:#f0b33a}
.cl-body h4{margin:12px 0 5px;font-size:14px}.cl-body h4 small,.cl-st small,.cl-grid small{color:#a9a395;font-weight:400}.cl-lead{color:#d8d2c4;margin:4px 0 8px}.cl-st{margin:4px 0}
.cl-bar{display:inline-block;width:100%;height:7px;border-radius:4px;background:#333a44;overflow:hidden;vertical-align:middle}.cl-bar i{display:block;height:100%;background:#5ec2b0;border-radius:4px}
.cl-att{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:#262b33;border-radius:10px;padding:7px 10px}.cl-dots{display:flex;gap:4px}.cl-dots i{width:12px;height:12px;border-radius:50%;background:#3b424d}.cl-dots i.on{background:#f0b33a}.cl-dots i.big{width:16px;height:16px;margin-top:-2px}
.cl-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}.cl-grid>div{background:#232830;border-radius:8px;padding:5px 8px;font-size:13px}.cl-grid>div.wide{grid-column:1/-1}.cl-grid small{display:block;font-size:11px}.cl-grid em{color:#a9a395;font-style:normal;font-size:12px}
.cl-goals,.cl-alb,.cl-tiers,.cl-ch,.cl-rank{list-style:none;margin:0;padding:0}.cl-goals li,.cl-alb li{display:grid;grid-template-columns:1fr 34% auto;gap:8px;align-items:center;padding:3px 0;font-size:13px}.cl-goals li.done span{color:#9fd79a}
.cl-sur>div{padding:3px 0;font-size:13px}.cl-sur button{padding:1px 8px;font-size:12px;margin-left:4px}
.cl-tabs{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px}.cl-tabs button.on,.cl-skins button.on{background:#f0b33a;color:#1b1b1b;border-color:#f0b33a}
.cl-tiers{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:5px}.cl-tiers li{background:#232830;border-radius:8px;padding:5px 7px;font-size:12px;opacity:.7}.cl-tiers li b{display:inline-block;min-width:22px;color:#f0b33a}.cl-tiers li.got{opacity:1;outline:1px solid #7ed95766}.cl-tiers li.next{opacity:1;outline:1px solid #f0b33a}.cl-tiers em{display:block;color:#a9a395;font-style:normal}
.cl-ch li{background:#232830;border-radius:8px;padding:7px 9px;margin-bottom:5px;font-size:13px;opacity:.65}.cl-ch li b{display:block}.cl-ch li.got,.cl-ch li.next{opacity:1}.cl-ch li.next{outline:1px solid #f0b33a}.cl-ch li button{margin-top:4px;font-size:12px}
.cl-skins{display:flex;gap:5px;flex-wrap:wrap}.cl-skins i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:4px}.cl-skins button:disabled{opacity:.45;cursor:default}
.cl-stk{display:flex;flex-wrap:wrap;gap:4px}.cl-stk span{width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:#232830;border-radius:8px;font-size:17px;opacity:.5;position:relative}.cl-stk span.on{opacity:1}.cl-stk sub{position:absolute;right:1px;bottom:0;font-size:9px}
.cl-rank li{padding:2px 0;font-size:13px}.cl-rank li.me{color:#f0b33a}
.cl-styles{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cl-styles button{text-align:left;padding:10px!important}.cl-styles small{display:block;color:#a9a395;margin-top:2px}
.cl-story h3{margin:4px 0 6px;font-size:16px}.cl-story p{line-height:1.6}.cl-task{color:#f0b33a}.cl-next{color:#c9c3b6;font-size:13px}
.cl-float{position:fixed;left:50%;transform:translate(-50%,0);z-index:70;font-weight:700;font-size:15px;text-shadow:0 2px 4px rgba(0,0,0,.7);pointer-events:none;animation:clUp 1.5s ease-out forwards}.cl-float.calm{animation:clFade 1.5s linear forwards}
@keyframes clUp{0%{opacity:0;transform:translate(-50%,10px)}15%{opacity:1}100%{opacity:0;transform:translate(-50%,-46px)}}@keyframes clFade{0%,70%{opacity:1}100%{opacity:0}}
.cl-banner{position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:80;display:flex;gap:10px;align-items:center;background:linear-gradient(90deg,rgba(40,32,14,.95),rgba(24,26,32,.95));color:#fff;border:1px solid #f0b33a;border-radius:12px;padding:8px 14px;max-width:min(460px,92vw);box-shadow:0 6px 24px rgba(0,0,0,.45);animation:clIn .35s ease-out;pointer-events:none}
.cl-banner .ic{font-size:24px}.cl-banner b{display:block;font-size:15px}.cl-banner small{display:block;color:#d8d2c4;font-size:12px}.cl-banner.out{opacity:0;transition:opacity .35s}.cl-banner.calm{animation:none}
@keyframes clIn{0%{opacity:0;transform:translate(-50%,-14px) scale(.96)}100%{opacity:1;transform:translate(-50%,0)}}
.cl-conf{position:fixed;left:50%;top:44%;z-index:75;pointer-events:none}.cl-conf i{position:absolute;width:7px;height:10px;border-radius:2px;animation:clPop 1.1s ease-out forwards}
@keyframes clPop{0%{transform:translate(0,0) rotate(0);opacity:1}100%{transform:translate(var(--dx),calc(var(--dy) + 90px)) rotate(540deg);opacity:0}}
#cl-combo{position:fixed;right:14px;top:46%;z-index:65;background:rgba(18,22,28,.85);color:#ffd36b;border:1px solid #ffd36b77;border-radius:10px;padding:3px 9px;font-weight:700;font-size:13px;pointer-events:none}#cl-combo.pop{animation:clCombo .3s ease-out}
@keyframes clCombo{0%{transform:scale(1.35)}100%{transform:scale(1)}}
#cl-btn.dot,#cl-qbtn.dot{position:relative}#cl-btn.dot::after,#cl-qbtn.dot::after{content:"";position:absolute;top:2px;right:2px;width:7px;height:7px;border-radius:50%;background:#e9776b}
@media (max-width:720px){.cl-ov{align-items:flex-end}.cl-box{width:100vw;max-height:80vh;border-radius:14px 14px 0 0}.cl-styles,.cl-grid{grid-template-columns:1fr}#core-pill{top:auto;bottom:calc(150px + env(safe-area-inset-bottom));font-size:12px}.cl-banner{top:auto;bottom:40%}#cl-combo{top:30%}}`;document.head.appendChild(s);}

/* ───────── 시작 ───────── */
let introChecked=false,tk=0;
function tick(){if(document.hidden)return;G=window.__g||G;if(!G||!G.P)return;tk++;
  try{watch();}catch(e){console.warn("core watch",e);}
  if(!started())return;
  if(!introChecked){introChecked=true;if(!S.intro.done&&(TEST||!isNewcomer())){S.intro.done=true;S.intro.skipped=true;}fresh=false;saveSoon();}
  const inc=track();seasonCheck();rollDay();
  if(S.att.last!==dayKey()&&tk>8)attend();
  try{introTick(inc);}catch(e){console.warn("core intro",e);}
  try{goalTick(inc);luckyTick();giftTick();}catch(e){console.warn("core day",e);}
  if(tk%4===0){try{storyTick();}catch(e){console.warn("core story",e);}try{skinTick();}catch(_){}}
  if(tk%20===0)try{albumTick();}catch(e){console.warn("core album",e);}
  if(!TEST&&S.intro.done&&!S.day.shown&&tk>20&&!busy()){S.day.shown=true;saveSoon();badgeDot();}}
function boot(){if(!window.__g||!window.__g.P||!document.querySelector("#hud .btns")){setTimeout(boot,400);return;}G=window.__g;css();
  let n=0;const ui=()=>{if(!addUI()&&n++<20)setTimeout(ui,500);else setTimeout(addUI,2000);};ui();
  let m=0;const wu=()=>{if(!wrapUnlocks()&&m++<20)setTimeout(wu,500);};wu();
  try{if(window.QuestNav&&QuestNav.register)QuestNav.register(navGoals,"핵심 고리");}catch(_){}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("core",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=merge(o);fresh=false;introChecked=false;save();pill();badgeDot();}}});}catch(_){}
  setInterval(tick,250);pill();}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();

window.CoreLoop={get S(){return S;},open:t=>t==="today"||!t?today():journey(t),today,journey,album:()=>journey("album"),addPts,skip:skipIntro,render,counters,albumData,albumPct,
  reset(){S=S0();fresh=true;introChecked=false;save();pill();},_:{rollDay,attend,CH,DG,TIERS}};
})();
