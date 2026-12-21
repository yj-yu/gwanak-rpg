/* 직업 이야기와 직업 수첩 (jobquests.js) — window.JobQuests
   사용자 "각 직업들이 퀘스트가 재밌게 잘 구성해보자".
   - 모든 신분(기본, 해금, 히든, jobs-ext의 새 신분과 재밌는 직업)에 직업 이야기 하나: 실제 캠퍼스 장소 4~5걸음, 고르는 길(깃발)이 끝맺음을 바꾼다.
     걸음마다 st(필요한 직업 단계). 단계 N+1의 조건에 "직업 이야기 k걸음"을 더해(JobsExt.LAD) 이야기가 전직을 끌고 간다.
   - 직업마다 날마다(또는 주마다) 하는 작은 일 2~3가지. 보상은 Balance.grant로 적게.
   - 이야기를 끝내면 칭호(Peak._ext.title), 옷장 꾸미기(Cosmetics.grant), 직업 기념품(RPGX._.ITEMS에 등록, 장신구).
   - 직업 수첩 카드(HUD 메뉴, 옆 칸 한 줄, 상태 창 버튼): 이야기 진행, 다음 걸음 힌트, 오늘 할 일. 길 안내는 QuestNav.
   자료: jobquests.json (게임이 뜬 뒤 쉬는 틈에 한 번 fetch, 약 200KB, 압축 전송 시 훨씬 작음). 영어는 항목의 en, 불러온 뒤 I18N.data.
   직업 숙련(직업 경험치)과 깨알 롤플레이(직업 행동 버튼, NPC가 직업을 알아봄, 아침 루틴 알림, 추천 복장)는 아래 절 참고. 자료의 grow, rp.
   걸음 k: "go"(자리 at에 가면 이야기 카드, w는 시간대), "cnt"(값 c를 g만큼 더 올리기). at: rpg-peak tgP 키, 이 파일의 EX 키, "b:동번호".
   저장 RPGSave.register("jobquests"): {v:1,r:{역할:{i,b,f,dd,db,done}}}. 옛 세이브는 빈 상태로 시작.
   API: window.JobQuests = {D, Z, open(), cur(role), place(at), val(c), steps(role), collect, apply, _test:{complete(), daily(id)}} */
(function(){
"use strict";
if(window.JobQuests)return;
const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
const tr=s=>{try{return window.I18N&&I18N.lang==="en"&&I18N.t?I18N.t(s):s;}catch(_){return s;}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined||v===null||Number.isNaN(v)?d:v;}catch(_){return d;}};
const $=id=>document.getElementById(id);
const QUIET=!!(typeof navigator!=="undefined"&&navigator.webdriver)&&!/[?&]rpg=1/.test((typeof location!=="undefined"&&location.search)||"");
let G=null,A=null,R=null,X=null,PX=null,JX=null,D=null;
const fresh=()=>({v:1,r:{}});let Z=fresh();
const my=role=>Z.r[role]||(Z.r[role]={i:0,b:null,f:{},dd:{},db:{},done:0,jx:0});
const day=()=>T(()=>G.dayIdx(),0),H=()=>T(()=>G.hourOf(),12);
const role=()=>R&&R.started?R.role:null;

/* ───────── 시간대 ───────── */
const WIN={dawn:[4,7.5,L("새벽 4시에서 7시 반 사이","between 4 and 7:30 AM")],morn:[6,10,L("아침 6시에서 10시 사이","between 6 and 10 AM")],
 day:[9,18,L("낮 9시에서 6시 사이","between 9 AM and 6 PM")],eve:[17,21,L("저녁 5시에서 9시 사이","between 5 and 9 PM")],
 night:[20,29,L("밤 8시에서 새벽 5시 사이","between 8 PM and 5 AM")],late:[1,4.5,L("새벽 1시에서 4시 반 사이","between 1 and 4:30 AM")]};
const inWin=w=>{const a=w&&WIN[w];if(!a)return true;const h=H();return a[1]>24?(h>=a[0]||h<a[1]-24):(h>=a[0]&&h<a[1]);};

/* ───────── 자리 ───────── */
const cen=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
const poiP=(re,label,fb,r)=>{const p=T(()=>G.poiBy(re),null);const c=p?[p.c[0],p.c[1]]:fb;return c?{c,label,r:r||28,point:true}:null;};
const EX={
 entry:()=>poiP(/^관악산입구 \/ 관악산역$/,L("관악산 입구","Gwanaksan trail entrance"),[-328,-561],30),
 dulle:()=>poiP(/둘레길 호암산 코스1 스탬프/,L("서울둘레길 스탬프함","Seoul Trail stamp box"),[-362,-614],26),
 nocheon:()=>window.Pungsan?.seats?{c:window.Pungsan.seats.slice(),label:L("풍산마당 객석","Pungsan Madang seating"),r:34,point:true}:poiP(/^노천강당$/,L("노천강당","Open-air Amphitheater"),null,34)||{c:[G.GATE[0],G.GATE[1]],label:L("정문","Main Gate"),r:30,point:true},
 back:()=>poiP(/^서울대후문\.연구공원$/,L("후문 연구공원","Back Gate Research Park"),null,32)||{c:[G.GATE[0],G.GATE[1]],label:L("정문","Main Gate"),r:30,point:true},
 // 깔딱고개: 자운암과 능선 최고 지점 사이 가운데에서 가장 가까운 '자운암능선' 산길 점(예전 가운데 점은 길 없는 숲 비탈이었다)
 kkal:()=>{if(EX.kkal.c)return {c:EX.kkal.c.slice(),label:L("깔딱고개","Kkaldak Pass"),r:30,point:true};const a=T(()=>PX.tgP.jaun().c,[278,1452]),b=T(()=>PX.topPt().c,[278,1600]);const m=[a[0]*0.5+b[0]*0.5,a[1]*0.5+b[1]*0.5];
   let best=null;for(const w of T(()=>G.D.r,[])||[]){if(w.n!=="자운암능선")continue;for(const q of w.p){const d=Math.hypot(q[0]-m[0],q[1]-m[1]);if(!best||d<best[0])best=[d,q];}}
   const c=best&&best[0]<160?[best[1][0],best[1][1]]:m;if(best)EX.kkal.c=c;return {c:c.slice(),label:L("깔딱고개","Kkaldak Pass"),r:30,point:true};},
 ridge:()=>{const t=T(()=>PX.topPt(),null);return t?{c:t.c,label:L("연주대 방향 능선","Ridge toward Yeonjudae"),r:28,point:true}:null;}};
const KEYS=["lib","su","admin","lab","office","lect","food","eng","kyu","dorm","gate","budle","yaksu","pagoda","camp","top","jaun","rotc","jaha",...Object.keys(EX)];
function place(at){if(!at||!G)return null;
  if(at.startsWith("b:")){const d=at.slice(2);const b=T(()=>G.BYDONG.get(d)||G.BYDONG.get(+d),null);return b||G.LIB;}
  if(EX[at])return T(EX[at],null);return T(()=>PX.tgP[at](),null);}
const plabel=tg=>tg?tr(tg.label||tg.name||""):"";
const atTg=tg=>!!(tg&&PX&&T(()=>PX.atTg(tg),false));
const cardFree=()=>{const c=$("card");return !c||c.hidden;};

/* ───────── 값 ───────── */
function val(c){if(!c)return 0;
  if(c.startsWith("gv:"))return Math.floor(+T(()=>A.goalVal(c.slice(3)),0)||0);
  if(c.startsWith("jj:")){const v=T(()=>window.__rpgj[c.slice(3)],0);return Array.isArray(v)?v.length:+v||0;}
  if(PX&&PX.cV[c])return Math.floor(+T(()=>PX.cV[c](),0)||0);
  return Math.floor(+T(()=>JX.val(c),0)||0);}

/* ───────── 직업 기념품 (장신구, 이야기를 끝내면) ───────── */
const KEEP={
 student:["🖍️",L("첫 학기 형광펜","First-semester highlighter"),{INT:1,LUK:1}],grad:["🧫",L("마지막 실험 노트","The last lab notebook"),{INT:2}],
 prof:["🖋️",L("첫 강의 분필 토막","Chalk stub from the first lecture"),{CHA:1,INT:1}],staff:["📎",L("행정관 황금 클립","Golden paper clip of the Admin Building"),{CHA:1,LUK:1}],
 hiker:["🪨",L("능선 조약돌","Ridge pebble"),{STA:2}],rider:["🔑",L("단골집 열쇠고리","Regulars' keyring"),{STA:1,LUK:1}],
 guard:["🔦",L("새벽 세 시 손전등","3 AM flashlight"),{STA:1,CHA:1}],driver:["🚏",L("정류장 표지 배지","Bus stop sign pin"),{STA:1,LUK:1}],
 cook:["🥄",L("국자 모양 책갈피","Ladle bookmark"),{STA:1,CHA:1}],exchange:["🗺️",L("손글씨 관악 지도","Hand-drawn Gwanak map"),{CHA:1,LUK:1}],
 gosi:["⏱️",L("낡은 초시계","Worn stopwatch"),{INT:2}],alum:["📸",L("학번 단체 사진","Class-year group photo"),{CHA:2}],
 visitor:["🎫",L("견학 기념 입장권","Campus visit ticket stub"),{LUK:2}],resident:["🦮",L("산책 목줄 리본","Walk leash ribbon"),{STA:1,CHA:1}],
 pungsu:["🧭",L("손때 묻은 나침반","Well-worn compass"),{LUK:1,INT:1}],cat:["🐟",L("멸치 모양 방울","Anchovy charm"),{LUK:2}],
 duck:["🪶",L("반짝 깃털","Shiny feather"),{CHA:1,LUK:1}],monk:["🍵",L("찻잔 받침 나무","Wooden teacup stand"),{STA:1,CHA:1}],
 pastor:["🕯️",L("작은 초 한 자루","A small candle"),{CHA:2}],butler:["🥣",L("이름 새긴 물그릇","Water bowl with names"),{CHA:1,LUK:1}],
 librarian:["🔖",L("은빛 청구기호 책갈피","Silver call-number bookmark"),{INT:2}],squirrel:["🌰",L("황금 도토리","Golden acorn"),{LUK:2}],
 creator:["🎞️",L("첫 영상 필름 열쇠고리","First-video film keyring"),{CHA:2}],rotc:["🎗️",L("동기 이름 새긴 인식표","Tag engraved with classmates' names"),{STA:1,CHA:1}],
 clicker:["⌨️",L("반짝이는 엔터 키캡","Shiny Enter keycap"),{LUK:2}],clubpres:["🗝️",L("동아리방 열쇠 꾸러미","Club room key ring"),{CHA:2}],
 gardener:["🌱",L("씨앗 봉투","Seed packet"),{STA:1,LUK:1}],catphoto:["🖼️",L("고양이 엽서 묶음","Cat postcard set"),{CHA:1,LUK:1}],
 stargazer:["🔭",L("작은 별 지도","Pocket star chart"),{INT:1,LUK:1}],menuchef:["🧂",L("비밀 양념 병","Secret seasoning jar"),{STA:1,CHA:1}],
 tourguide:["🚩",L("투어 깃발 배지","Tour flag pin"),{CHA:2}],tutor:["✏️",L("빨간 동그라미 연필","Red-circle pencil"),{INT:1,CHA:1}],
 reporter:["📰",L("1면 기사 스크랩","Front-page clipping"),{INT:1,CHA:1}],cheer:["📣",L("작은 응원 메가폰","Mini cheer megaphone"),{CHA:1,STA:1}],
 lostfound:["🏷️",L("주인 찾은 물건 꼬리표","Returned-item tag"),{LUK:1,CHA:1}],busker:["🎸",L("기타 피크 목걸이","Guitar pick necklace"),{CHA:2}],
 yaksuman:["🫗",L("약수 바가지","Spring water dipper"),{STA:2}],president:["👑",L("총장실 만년필","President's Office Fountain Pen"),{CHA:2,INT:1}]};
const SN={STA:L("체력","STA"),INT:L("지능","INT"),CHA:L("매력","CHA"),LUK:L("운","LUK")};
function regItems(){const I=T(()=>X._.ITEMS,null);if(!I)return false;
  for(const r in KEEP){const id="jq_"+r;if(I[id])continue;const [ic,n,fx]=KEEP[r];
    I[id]={n:ic+" "+n,slot:"acc",fx,d:L("직업 이야기를 끝낸 증표.","Keepsake for finishing a job story.")+" "+Object.entries(fx).map(([k,v])=>SN[k]+" +"+v).join(", "),rar:2,v:5000};}
  return true;}

/* ───────── 보상, 알림 ───────── */
function gr(kind,key,o){const B=window.Balance;if(B&&B.grant)return T(()=>B.grant(kind,key,o),{});const r={};if(o.xp){T(()=>A.xp(o.xp,o.why||""));r.xp=o.xp;}if(o.money){G.P.pay+=o.money;r.money=o.money;}if(o.rep){G.P.rep+=o.rep;r.rep=o.rep;}return r;}
function note(t,txt){if(QUIET)return;try{if(window.Notify&&Notify.push){Notify.push({type:"quest",title:t,text:txt||"",icon:"📒",priority:2,key:"jq:"+t,action:()=>open()});return;}}catch(_){}T(()=>G.toast(t+(txt?", "+txt:"")));}
const rwTxt=r=>{const a=[];if(r&&r.xp)a.push(L("경험치","XP")+" +"+r.xp);if(r&&r.money)a.push("+"+r.money.toLocaleString()+L("원"," won"));if(r&&r.rep)a.push(L("인맥","Connections")+" +"+r.rep);return a.join(", ");};
function fxApply(fx,key){if(!fx)return "";const r=gr("quest",key,{xp:fx.xp||0,money:fx.money||0,rep:fx.rep||0,why:L("직업 이야기","Job story")});if(fx.st)T(()=>A.st(fx.st));return rwTxt(r);}

/* ───────── 이야기 ───────── */
const job=r=>D&&D.jobs&&D.jobs[r]||null;
const steps=r=>(job(r)||{}).steps||[];
const stage=r=>+T(()=>JX.stageOf(r),0)||0;
const stName=(r,s)=>T(()=>JX.name(r,s),"");
function cur(r){r=r||role();const j=job(r);if(!j)return null;const s=my(r);return s.done?null:j.steps[s.i]||null;}
const avail=(r,st)=>!!st&&stage(r)>=(st.st||0);
let busy=0,cool=0;
function waitToWin(w){const a=w&&WIN[w];if(!a||inWin(w))return false;const h=H();let dh=a[0]-h;if(dh<=0)dh+=24;G.skipMinutes(Math.min(720,Math.ceil(dh*60)+5));return inWin(w);}
function tick(){if(!D||!role())return;const r=role(),j=job(r);if(!j)return;const s=my(r);
  if(busy){if(cardFree()){busy=0;cool=Date.now()+1500;}return;}
  daily(r);growTick(r);rpTick(r);if(hudAct.r!==r){hudAct.r=r;hudAct();}
  const st=cur(r);if(!st||!avail(r,st))return;
  if(st.k==="cnt"){if(s.b==null)s.b=val(st.c);if(val(st.c)-s.b>=st.g)complete(r);return;}
  if(Date.now()<cool||!cardFree()||G.P.riding)return;
  if(inWin(st.w)&&atTg(place(st.at)))complete(r);}
function complete(r,pick){const j=job(r),s=my(r),st=j.steps[s.i];if(!st)return;const n=s.i+1,tot=j.steps.length;
  const key="jq:"+r+":"+s.i;
  const fin=(ch)=>{busy=0;if(ch&&ch.f)s.f[ch.f]=1;const extra=ch?fxApply(ch.fx,key+":c"):"";
    const rw=gr("quest",key,{xp:40+30*(st.st||0),money:2000+1500*(st.st||0),why:L("직업 이야기","Job story")});
    jxAdd(r,60+30*(st.st||0));s.i++;s.b=null;if(s.i>=tot){finish(r,ch,rw,extra);return {rw,extra};}
    const nx=j.steps[s.i];const lock=!avail(r,nx);
    if(lock)note("📒 "+tr(j.n),L("다음 이야기는 이 단계에서 열려요","The next chapter opens at this stage")+": "+stName(r,nx.st||0));
    else note("📒 "+tr(j.n)+" "+s.i+"/"+tot,tr(nx.d));
    return {rw,extra,lock,nx};};
  if(QUIET||pick!=null){const ch=st.c&&st.c[pick||0];return fin(ch||null);}
  busy=1;
  const xr=st.x&&played(st.x.r)?`<p class="note">🤝 ${E(tr(st.x.t))}</p>`:"";
  G.cardOpen("📒 "+tr(j.n),`${n}/${tot}: ${tr(st.d)}`,`<p>${E(tr(st.t))}</p>${xr}`);
  const after=(ch)=>{const o=fin(ch);if(!o)return;if(s.done)return;
    $("cbody").innerHTML=(ch?`<p>${E(tr(ch.r))}</p>`:`<p>${E(tr(st.t))}</p>`)+`<p class="note">${E(rwTxt(o.rw))}${o.extra?", "+E(o.extra):""}</p>`+
      (o.nx?`<p class="note">${o.lock?"🔒 "+E(L("다음 걸음은 이 단계에서","Next step at stage"))+": <b>"+E(stName(r,o.nx.st||0))+"</b>. "+E(L("직업 단계 시험을 먼저 통과하세요.","Pass the job stage trial first.")):"➡️ "+E(tr(o.nx.d))}</p>`:"");
    $("cacts").innerHTML="";G.act(L("확인","OK"),G.closeCard,true);};
  if(st.c&&st.c.length){for(const ch of st.c)G.act(tr(ch.l),()=>after(ch),false);}
  else G.act(L("확인","OK"),()=>after(null),true);}
function finish(r,ch,rw0,ex0){const j=job(r),s=my(r);s.done=1;
  const rw=gr("quest","jq:"+r+":done",{xp:300,money:20000,rep:5,why:L("직업 이야기 완료","Job story complete")});
  T(()=>PX.title(j.title,true));let cos="";if(j.cos&&window.Cosmetics){const ok=T(()=>Cosmetics.grant(j.cos,L("직업 이야기","Job story"),true),false);cos=T(()=>Cosmetics.info(j.cos).n,"")||"";if(!ok&&cos)cos+=" "+L("(이미 있음)","(already owned)");}
  let item="";if(regItems()&&T(()=>X._.ITEMS["jq_"+r],null)){T(()=>X._.give("jq_"+r,true));item=X._.ITEMS["jq_"+r].n;}
  T(()=>{if(!(window.Cheat&&(Cheat.used||Cheat.free)))G.post(L("관악당봇","Gwanak Bot"),`📒 ${A.roleOf().icon} ${tr(j.n)}: ${L("이야기를 끝낸 사람이 나왔습니다","someone finished this story")}`);});
  T(()=>window.__audio&&__audio.play("levelup"));
  if(QUIET)return;
  const ev=Object.keys(j.ev||{}).filter(f=>s.f[f]).map(f=>`<p>${E(tr(j.ev[f]))}</p>`).join("");
  const show=()=>{G.cardOpen("📒 "+tr(j.n),L("이야기 완료","Story complete"),`${ch&&ch.r?`<p>${E(tr(ch.r))}</p>`:""}<p>${E(tr(j.end))}</p>${ev}<p><b>${E(L("칭호","Title"))}: ${E(tr(j.title))}</b></p>`+
    `<p class="note">${E(rwTxt(rw))}${cos?"<br>👕 "+E(cos):""}${item?"<br>🎁 "+E(item):""}</p>`);G.act(L("고맙습니다","Thank you"),G.closeCard,true);};
  if(cardFree())show();else setTimeout(show,600);}
const played=r=>!!r&&(role()===r||!!T(()=>X._ids.J.wallet[r],null));

/* ───────── 날마다, 주마다 할 일 ───────── */
const per=d=>d.wk?"w"+Math.floor(day()/7):"d"+day();
function dDone(r,d){return my(r).dd[d.id]===per(d);}
function daily(r){const j=job(r);if(!j||!j.daily)return;const s=my(r);
  for(const d of j.daily){if(dDone(r,d))continue;
    if(d.k==="cnt"){const b=s.db[d.id];if(!b||b[0]!==per(d)){s.db[d.id]=[per(d),val(d.c)];continue;}if(val(d.c)-b[1]>=d.g)dFin(r,d);}
    else if(inWin(d.w)&&atTg(place(d.at)))dFin(r,d);}}
function dFin(r,d){const s=my(r);s.dd[d.id]=per(d);const g=d.g&&typeof d.g==="object"?d.g:(d.r||{});
  const rw=gr("work","jqd:"+r+":"+d.id,{xp:g.xp||20,money:g.money||0,rep:g.rep||0,why:tr(d.d)});
  jxAdd(r,d.wk?60:25);
  if(!QUIET)T(()=>G.toast(`${d.wk?"🗓️":"☀️"} ${tr(d.d)}: ${tr(d.t)} ${rwTxt(rw)}`));}

/* ───────── 직업 숙련(직업 경험치): 직업마다 다른 행동으로 자란다 ─────────
   job.grow.src = [[값 키, 1단위당 직업 경험치]]. 값이 늘어난 만큼 더한다(역할을 바꾼 직후, 한 번에 너무 크게 뛴 값은 세지 않음).
   "still"은 밖에서 가만히 머문 분(명상). 이야기 걸음 +60, 날마다 할 일 +25, 주마다 +60, 직업 행동 +5(하루 3번).
   숙련 Lv = floor(sqrt(경험치/40)). 단계 N의 조건에 숙련 Lv JLV[N]을 더한다. 일반 레벨 경험치(Balance)와는 따로 센다. */
const JLV=[0,2,4,7,10];
const jlv=x=>Math.floor(Math.sqrt(Math.max(0,x||0)/40));
const jneed=l=>40*l*l;
function jxAdd(r,n){if(!n||!r)return;const s=my(r);const b=jlv(s.jx);s.jx=Math.round(((s.jx||0)+n)*10)/10;const a=jlv(s.jx);
  if(a>b)note("🌱 "+L("직업 숙련","Job mastery")+" Lv "+a,tr(((job(r)||{}).grow||{}).how||""));}
let lastRole=null,lastPos=null;
function growTick(r){const j=job(r);if(!j||!j.grow)return;const s=my(r);s.js=s.js||{};
  if(lastRole!==r){lastRole=r;s.js={};}
  const P=G.P;const still=lastPos&&!P.inside&&!P.riding&&Math.hypot(P.x-lastPos[0],P.z-lastPos[1])<0.05;lastPos=[P.x,P.z];
  if(still)s.sec=(s.sec||0)+1;
  for(const [c,w] of j.grow.src){const v=c==="still"?Math.floor((s.sec||0)/60):val(c);
    if(s.js[c]==null){s.js[c]=v;continue;}const d=v-s.js[c];s.js[c]=v;if(d>0&&d*w<=400)jxAdd(r,d*w);}}

/* ───────── 깨알 롤플레이: 직업 행동, NPC가 알아보기, 아침 루틴, 복장 제안 ───────── */
let bub=null,bubT=0;
function meBubble(txt){try{if(bub){G.P.obj.remove(bub);bub.material.map&&bub.material.map.dispose();bub.material.dispose();bub=null;}
  if(!G.makeLabel)return;bub=G.makeLabel(txt);bub.scale.multiplyScalar(0.42);bub.position.y=2.9;G.P.obj.add(bub);clearTimeout(bubT);
  bubT=setTimeout(()=>{try{G.P.obj.remove(bub);bub.material.map&&bub.material.map.dispose();bub.material.dispose();}catch(_){}bub=null;},2800);}catch(_){}}
function nearNpc(rad){let best=null,bd=rad*rad;for(const n of (G.npcs||[])){if(!n||n.inside||n.vis===false)continue;const d=(n.x-G.P.x)**2+(n.z-G.P.z)**2;if(d<bd){bd=d;best=n;}}return best;}
function doAct(){const r=role(),j=job(r);if(!j||!j.rp)return;const a=j.rp.act;if(G.P.inside||G.P.riding){G.toast(L("밖에서 할 수 있어요","You can do this outside"));return;}
  T(()=>Emote.pose(a.p||"wave",{dur:2.2}));meBubble(a.e+" "+tr(a.s));
  const n=nearNpc(9);if(n)setTimeout(()=>T(()=>G.say(n,tr(j.rp.re))),900);
  const s=my(r);if(s.actD!==day()){s.actD=day();s.actN=0;}
  if(s.actN<3){s.actN++;jxAdd(r,5);if(n)gr("social","jqact:"+r+":"+(n.name||"npc"),{xp:4,why:tr(a.l)});}}
let seenT=0;
function rpTick(r){const j=job(r);if(!j||!j.rp||QUIET)return;const s=my(r);const h=H();
  if(s.mornD!==day()&&h>=5&&h<12&&cardFree()){s.mornD=day();T(()=>G.toast(`☀️ ${tr(j.rp.hi)} ${tr(j.rp.morn)}`));}
  if(!s.welcome&&cardFree()){s.welcome=1;const cn=T(()=>window.Cosmetics?.info(j.cos)?.n,"");
    note("📒 "+tr(j.n),L("직업 수첩에서 이야기와 오늘 할 일을 볼 수 있어요","See your story and today's tasks in the job notebook")+(cn?`. 👕 ${L("추천 복장","Suggested outfit")}: ${cn}`:""));}
  const now=Date.now();if(now-seenT<20000||G.P.inside)return;seenT=now;
  const n=nearNpc(10);if(!n||n._jqSeen===day()+":"+r||Math.random()>0.4)return;n._jqSeen=day()+":"+r;
  const ls=j.rp.npc||[];if(ls.length)T(()=>G.say(n,tr(ls[Math.floor(Math.random()*ls.length)])));}
function hudAct(){const r=role(),j=job(r);if(!window.HUD||!HUD.register)return;
  if(!j||!j.rp){T(()=>HUD.unregister("jobact"));return;}
  T(()=>HUD.register("jobact",{icon:j.rp.act.e,name:tr(j.rp.act.l),fn:doAct,title:L("직업 행동","Job action")}));T(()=>HUD.refresh());}

/* ───────── 이야기가 전직을 끌고 간다: 단계 조건에 더하기 ───────── */
function hookLadder(){const LAD=T(()=>JX.LAD,null);if(!LAD||!D)return;
  for(const r in D.jobs){const l=LAD[r];if(!l||!l.s)continue;const q=D.jobs[r].steps;
    for(let st=1;st<=4;st++){const need=q.filter(x=>(x.st||0)<st).length,prev=q.filter(x=>(x.st||0)<st-1).length;if(!need||need===prev||!l.s[st-1])continue;
      const cs=l.s[st-1][1];if(cs.some(c=>c._jq))continue;
      cs.push({_jq:1,d:"📒 "+tr(D.jobs[r].n),g:need,v:()=>{const s=Z.r[r];return s?(s.done?q.length:s.i):0;}});}
    if(D.jobs[r].grow)for(let st=1;st<=4;st++){const cs=l.s[st-1]&&l.s[st-1][1];if(!cs||cs.some(c=>c._jl))continue;
      cs.push({_jl:1,d:"🌱 "+L("직업 숙련 Lv","Job mastery Lv"),g:JLV[st],v:()=>jlv((Z.r[r]||{}).jx)});}}}

/* ───────── 직업 수첩 카드 ───────── */
function hintOf(r,st){if(!st)return "";const s=my(r);
  if(!avail(r,st))return "🔒 "+L("이 단계가 되면 열려요","Opens at stage")+": "+stName(r,st.st||0);
  if(st.k==="cnt"){const p=s.b==null?0:Math.max(0,val(st.c)-s.b);return `📈 ${Math.min(st.g,p).toLocaleString()}/${(+st.g).toLocaleString()}`;}
  const tg=place(st.at);return `📍 ${plabel(tg)}${st.w&&WIN[st.w]?" ⏰ "+WIN[st.w][2]:""}`;}
function open(){if(!G)return;const r=role();if(!r){G.toast(L("먼저 신분을 골라 입학하세요","Pick an identity and enroll first"));return;}
  if(!D){load();G.toast(L("직업 수첩을 펴는 중","Opening the job notebook"));setTimeout(()=>D&&open(),900);return;}
  const j=job(r),ro=A.roleOf();
  if(!j){G.cardOpen(L("📒 직업 수첩","📒 Job notebook"),`${ro.icon} ${ro.name}`,`<p>${E(L("이 신분의 이야기는 아직 준비 중이에요.","This identity's story is still being written."))}</p>`);G.act(L("닫기","Close"),G.closeCard,true);return;}
  const s=my(r),q=j.steps,cs=cur(r);
  let h=`<p class="note">${E(tr(j.pitch||""))}</p>`;
  if(j.rp)h+=`<p>💬 <i>${E(tr(j.rp.hi))}</i></p>`;
  if(j.grow){const lv=jlv(s.jx),a=jneed(lv),b=jneed(lv+1),pc=Math.max(0,Math.min(100,Math.round(((s.jx||0)-a)/(b-a)*100)));
    h+=`<p style="margin:4px 0">🌱 ${E(L("직업 숙련","Job mastery"))} <b>Lv ${lv}</b> <small>${Math.floor(s.jx||0)}/${b}</small></p><div style="height:8px;background:#0002;border-radius:4px;overflow:hidden"><div style="height:100%;width:${pc}%;background:#6bbf59"></div></div>`+
      `<p class="note">${E(L("이 직업은 이렇게 성장해요","How this job grows"))}: ${E(tr(j.grow.how))}</p>`;
    const nst=stage(r)+1;if(nst<=4)h+=`<p class="note">🪜 ${E(stName(r,nst))}: ${E(L("직업 숙련 Lv","Job mastery Lv"))} ${lv}/${JLV[nst]}</p>`;}
  h+=`<ol style="margin:4px 0;padding-left:20px">`;
  q.forEach((st,i)=>{const done=s.done||i<s.i,now=!s.done&&i===s.i;
    h+=`<li style="margin:4px 0${now?";font-weight:600":""}">${done?"✅":now?(avail(r,st)?"🔸":"🔒"):"▫️"} ${E(done||now?tr(st.d):L("???","???"))}`+
      `${st.st?` <small>(${E(stName(r,st.st))})</small>`:""}${now?`<br><small>${E(hintOf(r,st))}</small>`:""}</li>`;});
  h+=`</ol>`;
  if(s.done)h+=`<p>🏅 ${E(L("완료","Done"))}: <b>${E(tr(j.title))}</b></p>`;
  else{const nst=stage(r)+1;if(nst<=4){const need=q.filter(x=>(x.st||0)<nst).length;if(need)h+=`<p class="note">🪜 ${E(L("다음 단계","Next stage"))} <b>${E(stName(r,nst))}</b>: ${E(L("이야기","story"))} ${Math.min(need,s.i)}/${need} ${E(L("걸음이 조건에 들어가요","steps count toward it"))}</p>`;}}
  if(j.daily&&j.daily.length){h+=`<h4 style="margin:8px 0 2px">${E(L("오늘 할 일","Today's tasks"))}</h4><ul style="margin:0;padding-left:18px">`;
    for(const d of j.daily){const ok=dDone(r,d);let pr="";if(!ok&&d.k==="cnt"){const b=s.db[d.id];const p=b&&b[0]===per(d)?Math.max(0,val(d.c)-b[1]):0;pr=` ${Math.min(d.g,p).toLocaleString()}/${(+d.g).toLocaleString()}`;}
      else if(!ok){pr=" 📍"+plabel(place(d.at))+(d.w&&WIN[d.w]?" ⏰ "+WIN[d.w][2]:"");}
      h+=`<li style="margin:3px 0">${ok?"✅":d.wk?"🗓️":"☀️"} ${E(tr(d.d))}<small>${E(pr)}</small></li>`;}
    h+=`</ul>`;}
  if(j.cos){const cn=T(()=>window.Cosmetics?.info(j.cos)?.n,"");if(cn)h+=`<p class="note">👕 ${E(L("추천 복장","Suggested outfit"))}: ${E(cn)} ${T(()=>Cosmetics.owned(j.cos),false)?"✅":"("+E(L("이야기를 끝내면 받아요","earned by finishing the story"))+")"}</p>`;}
  G.cardOpen(L("📒 직업 수첩","📒 Job notebook"),`${ro.icon} ${ro.name}: ${tr(j.n)}`,h);
  if(cs&&avail(r,cs)&&cs.k!=="cnt"){
    const here=atTg(place(cs.at));
    if(here&&inWin(cs.w))G.act("📒 "+tr(cs.d),()=>complete(r),true);
    else if(here&&cs.w&&WIN[cs.w])G.act("⏰ "+WIN[cs.w][2]+" "+L("기다려서 진행","Wait & continue"),()=>{if(waitToWin(cs.w))complete(r);},true);
    else if(window.QuestNav)G.act(L("🧭 길 안내","🧭 Guide me"),()=>{T(()=>QuestNav.track("jq:"+r+":"+s.i));G.closeCard();},true);
  }
  const jd=T(()=>JX.JOB[r],null);const spotAct=jd&&jd.act&&!G.P.inside?T(()=>jd.act(),null):null;
  if(spotAct)G.act(spotAct[0],()=>{G.closeCard();spotAct[1]();},true);
  if(jd&&jd.abil)G.act(jd.abil[0],()=>{G.closeCard();jd.abil[1]();});
  if(j.rp)G.act(`${j.rp.act.e} ${tr(j.rp.act.l)}`,()=>{G.closeCard();doAct();});
  const wardrobe=window.CampusAvatar||window.Custom;
  if(wardrobe?.open)G.act(L("👕 옷장","👕 Wardrobe"),()=>{G.closeCard();wardrobe.open();});
  if(window.JobCoop){G.act(L("🤝 상생 의뢰판","🤝 Co-op Board"),()=>T(()=>JobCoop.open()));G.act(L("🧭 지금 뭐 하지?","🧭 What now?"),()=>T(()=>JobCoop.compass()));}
  if(window.JobsExt)G.act(L("🪜 직업 단계","🪜 Job stages"),()=>T(()=>JobsExt.card()));
  G.act(L("닫기","Close"),G.closeCard,true);}

/* ───────── 불러오기, 저장, 붙이기 ───────── */
let loading=0;
function load(){if(D||loading)return;loading=1;fetch("jobquests.json").then(r=>r.json()).then(o=>{T(()=>I18N.data(o));D=o;hookLadder();setTimeout(hookLadder,4000);}).catch(e=>{loading=0;console.warn("jobquests load",e);});}
function collect(){const o=JSON.parse(JSON.stringify(Z));for(const k in o.r)delete o.r[k].js;return o;}
function apply(o){Z=fresh();if(o&&o.v===1&&o.r&&typeof o.r==="object")for(const k in o.r){const s=o.r[k];if(!s||typeof s!=="object")continue;
  Z.r[k]={i:Math.max(0,Math.floor(+s.i||0)),b:s.b==null?null:+s.b,f:s.f&&typeof s.f==="object"?s.f:{},dd:s.dd&&typeof s.dd==="object"?s.dd:{},db:s.db&&typeof s.db==="object"?s.db:{},done:s.done?1:0,jx:Math.max(0,+s.jx||0),sec:Math.max(0,+s.sec||0),mornD:s.mornD,welcome:s.welcome?1:0,actD:s.actD,actN:+s.actN||0};}}
function boot(){X=window.RPGX;if(!X||!X._||!X._.ITEMS||!window.RPG||!window.RPG._||!window.__g||!window.__rpg||!window.Peak||!window.Peak._ext||!window.JobsExt||!window.RPGSave){setTimeout(boot,300);return;}
  G=window.__g;A=window.RPG._;R=window.__rpg;PX=window.Peak._ext;JX=window.JobsExt;
  regItems();
  try{RPGSave.register("jobquests",{collect,apply});}catch(_){}
  const later=()=>load();if(window.requestIdleCallback)requestIdleCallback(later,{timeout:6000});else setTimeout(later,2500);
  setInterval(()=>{try{tick();}catch(e){console.warn("jobquests tick",e);}},1000);
  try{window.HUD&&HUD.register("jobquests",{icon:"📒",name:L("직업 수첩","Job notebook"),fn:open,title:L("직업 이야기, 오늘 할 일","Job story, today's tasks")});}catch(_){}
  const bb=X.bcard,bi=X.interact,bh=X.hint;
  X.bcard=(b,...a)=>{const res=bb?bb(b,...a):undefined;try{const r=role(),st=r&&D&&cur(r);if(st&&avail(r,st)&&st.k!=="cnt"){const tg=place(st.at);
    if(tg&&(tg.pred?tg.pred(b):tg===b)){if(inWin(st.w))G.act("📒 "+tr(st.d),()=>complete(r),true);
      else if(st.w&&WIN[st.w])G.act("⏰ "+WIN[st.w][2]+" "+L("기다려서 진행","Wait & continue")+": "+tr(st.d),()=>{if(waitToWin(st.w))complete(r);},true);}}}catch(_){}return res;};
  X.interact=(...a)=>{try{const r=role(),st=r&&D&&cur(r);if(st&&avail(r,st)&&st.k!=="cnt"&&!G.P.inside&&!G.P.riding&&cardFree()&&atTg(place(st.at))){
    if(inWin(st.w)){complete(r);return true;}if(st.w&&WIN[st.w]&&waitToWin(st.w)){complete(r);return true;}}}catch(_){}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{try{if(!h&&!G.P.inside&&!G.P.riding){const r=role(),st=r&&D&&cur(r);if(st&&avail(r,st)&&st.k!=="cnt"&&atTg(place(st.at))){
    return inWin(st.w)?`<kbd>E</kbd> 📒 ${E(tr(st.d))}`:`<kbd>E</kbd> ⏰ ${E(WIN[st.w][2])} (${E(tr(st.d))})`;}}}catch(_){}return bh?bh(h,...a):undefined;};
  const bsh=X.sideHTML;X.sideHTML=()=>{const prev=bsh?bsh()||"":"";const r=role();if(!r||!D)return prev;const st=cur(r);if(!st)return prev;const j=job(r);
    return prev+`<div class="note jq-line" style="cursor:pointer">📒 ${E(tr(j.n))} ${my(r).i+1}/${j.steps.length}${avail(r,st)?"":" 🔒"}</div>`;};
  const bst=X.statusHTML;X.statusHTML=()=>(bst?bst()||"":"")+(role()?`<p><button type="button" class="jq-open">${E(L("📒 직업 수첩","📒 Job notebook"))}</button></p>`:"");
  document.addEventListener("click",e=>{if(e.target&&e.target.closest&&e.target.closest(".jq-line,.jq-open")){e.preventDefault();open();}});
  try{window.QuestNav&&QuestNav.register(()=>{const r=role();if(!r||!D)return [];const st=cur(r);if(!st||!avail(r,st)||st.k==="cnt")return [];const j=job(r);
    const o={id:"jq:"+r+":"+my(r).i,title:`📒 ${tr(j.n)} ${my(r).i+1}/${j.steps.length}`,sub:tr(st.d)+(st.w&&WIN[st.w]?" ⏰ "+WIN[st.w][2]:""),kind:"side",reward:40+30*(st.st||0)};const tg0=place(st.at);const tg=PX&&PX.pickTg?PX.pickTg(tg0):tg0;
    if(!tg)return [];if(tg.point){o.x=tg.c[0];o.z=tg.c[1];o.r=tg.r||22;}else{o.b=tg;}return [o];},L("직업 이야기","Job story"));}catch(_){}
  console.log("[JobQuests] ready");}
window.JobQuests={get D(){return D;},get Z(){return Z;},KEYS,WIN,KEEP,open,cur,place,val,steps,load,collect,apply,hookLadder,
  jlv:r=>jlv(my(r||role()).jx),doAct,jxAdd,
  _test:{complete:(p)=>{const r=role();return r?complete(r,p==null?0:p):null;},daily:id=>{const r=role(),j=job(r);const d=j&&j.daily.find(x=>x.id===id);if(d)dFin(r,d);}}};
boot();
})();
