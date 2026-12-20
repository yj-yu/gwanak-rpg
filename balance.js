/* 관악 RPG 밸런스, 부정 보상 막기 (balance.js) — window.Balance
   게임 파일을 고치지 않고 보상이 결국 지나가는 '상태 값' 세 곳을 감싼다.
, 경험치  window.__rpg.xp   (rpg.js의 xp(), RPG._.xp, RPGSave.grant, fun/tour/legends/net 모두 여기로 더한다)
, 돈      __g.P.pay          (관악페이: 퀘스트, 전설 fx, 운세, 의뢰, 보스 보상 등 직접 더하는 곳 포함)
, 인맥    __g.P.rep,  체력 __g.P.st(공짜 쉼터, 애교 같은 소품/대화 보상일 때만)
   값이 늘 때(+)만 gate()를 거쳐 깎고, 줄 때(−, 지출, 레벨업 차감)는 그대로 둔다. 저장 불러오기, 역할 시작, 총장은 건드리지 않는다.

   규칙(자세한 수치, 근거는 project/docs/game-design-balance.md):
   1) 같은 대상 반복 감소: (종류, 대상) 키마다 게임 하루에 free번까지 100%, 그 뒤 ½씩(50→25→12.5%…). 하루가 바뀌면 회복.
   2) 종류별 하루 상한(소프트): 상한까지 100%, 넘으면 20%, 두 배를 넘으면 5%. 80% 근처에서 안내.
   3) 연타: 같은 키 보상 사이 실시간 0.9초 미만이면 0. 8초 안에 보상 10번이면 4초간 0 + '천천히'. E/Space 자동 반복(누르고 있기)은 무시.
   4) 배속 악용: 하루 회복량 = 지난 회복 뒤 흐른 '실제 시간' / 8분 (최대 100%). ×1이면 게임 하루가 실제 4시간이라 늘 100%,
      ×60, 잠자기 반복으로 하루를 빨리 넘기면 조금씩만 회복.
   5) 다시 굴리기 막기: 버튼 클릭, E 처리 동안 Math.random을 (캐릭터 소금, 게임 날짜, 대상, 오늘 몇 번째) 시드 난수로 바꾼다.
      저장을 불러와 같은 행동을 다시 해도 결과가 같다. 횟수는 세이브(ext.balance)에 같이 저장.
   6) 성장 곡선: 실제 플레이 첫 60분과 Lv 4까지는 그대로, 그 뒤 경험치 ×1/(1+0.02(Lv−4)). 2026-11-30 0.03→0.02: Lv 20~40이 한 레벨 100분 넘게 걸리는 골짜기였다(tools/balsim.js, project/memory/balance-audit.md). 2026-11-29 고레벨 조정: 0.1이면 Lv 30까지 약 10주라 0.03으로(rpg.js need()도 Lv 10 뒤 완만하게, 하루 700 XP 기준 Lv 20 약 2주, Lv 30 약 4.5주). 레벨 상한을 없애며 곡선 배율은 Lv 30에서 멈춘다(CURVE_TO, 그 뒤 rpg.js need()가 Lv당 6씩만 늘어 Lv 50 약 12주, Lv 100 약 35주).
   7) 피로: 체력 10 미만이면 공부, 일, 소품, 탐험 보상 ×0.6.
   8) 생활비: 게임 이틀째부터 아침마다 신분별 고정 지출(통신비, 생필품 등, 기숙사생 기준). 돈이 모자라면 0원이 되고 체력 −10.
   처음 60분(실제 플레이)은 너그럽게: 상한 ×1.5, 반복 감소 free +1, 곡선 끔.
   총장(president, 디버그 역할)은 모든 제한을 무시한다.

   API: Balance.gate(kind,target,amount,cur="xp") → 지급할 양(기록도 남김), Balance.grant(kind,target,{xp,money,rep}) → 깎은 뒤 지급,
        Balance.today() → {day, kinds:{kind:{label,xp,cap,left,...}}, pct}, Balance.caps, Balance.seed(key) → 0~1 결정적 난수 함수,
        Balance.pass(fn) → 제한 없이 fn 실행, Balance.log(최근 판정), Balance.stats(), Balance.ctx(), Balance.cfg.
   index.html 위치: net.js 다음 아무 곳(혼자 __g, __rpg를 기다림). 늦게 붙어도(테스트의 addScriptTag) 그대로 동작. */
(function(){
"use strict";
if(window.Balance&&window.Balance.ready)return;
const LS="gwanak.balance.v1";
const CFG={REAL_DAY_SEC:480,GAP_MS:900,SPAM_N:10,SPAM_WIN:8000,SPAM_COOL:4000,HALF:0.5,
  OVER1:0.2,OVER2:0.05,GRACE_MIN:60,GRACE_CAP:1.5,CURVE_FROM:4,CURVE_K:0.02,CURVE_TO:30,FATIGUE_ST:10,FATIGUE_MUL:0.6,WARN:0.8};
/* 종류별 하루 상한(원래 게임이 주려던 양 기준, 곡선 적용 전). free = 같은 대상 100% 횟수. 수치는 정상 플레이 측정(tests/balancetest.js) 기준 */
const CAPS={
  prop:   {label:"소품, 쉼터", xp:60,  money:5000,  rep:5,  free:2},
  talk:   {label:"대화, 관계", xp:140, money:6000,  rep:12, free:2},
  event:  {label:"사건 카드", xp:160, money:15000, rep:10, free:2},
  quest:  {label:"부탁, 의뢰", xp:420, money:40000, rep:15, free:3},
  study:  {label:"수업, 공부", xp:320, money:10000, rep:6,  free:3},
  work:   {label:"일, 근무",   xp:380, money:60000, rep:10, free:4},
  explore:{label:"탐험, 수집", xp:520, money:20000, rep:10, free:4},
  battle: {label:"전투, 보스", xp:450, money:20000, rep:5,  free:3},   // 2026-11-30 300→450: 몬스터 겨루기가 이쪽으로 오며(전에는 기타 260에 섞여 10판쯤이면 20%로 깎임)
  social: {label:"멀티, 함께", xp:200, money:12000, rep:10, free:3},
  daily:  {label:"하루 보상", xp:300, money:25000, rep:10, free:6},
  misc:   {label:"기타",      xp:260, money:20000, rep:10, free:3},
  orb:    {label:"회복 구슬", xp:0,   money:0,     rep:0,  st:400, free:999}};   // orbs.js: 값 단위 = 회복 %(하루 400%까지 100%)
const KIND_RE=[
  ["battle",/보스|던전|전투|격파|AI 조교|승리|관악 몬스터(?! 도감)|몬스터 겨루기|겨루기 승리/],
  ["social",/하이파이브|번개|부재중|함께|공동|MVP/],
  ["daily", /운세|하루 정산|개근|주간 목표|도전 달성|생활비 장학|출석 체크/],
  ["quest", /부탁|의뢰|퀘스트|체인|꾸러미|심부름|단체 주문|오늘의 관악|미션|도전|분실물/],
  ["work",  /민원|배식|손질|신메뉴|승객|왕복|운행|시설|배달|순찰|칼퇴|깔끔한 마무리|서류|연구비|제작|근무|퇴근|창구|제안서|논문|실험|팁/],
  ["study", /출석|강의|수업|공부|순공|모의고사|면담|질문|정답|퀴즈|역사|시험|학점/],
  ["explore",/스탬프|명소|명물|도감|코스|쪽지|사진|게서|구간|보물|영역|전설|미스터리|이스터에그|한정|인증샷|버킷|연주대|정상|탐험|여행|발견|칭호/],
  ["prop",  /자판기|파라솔|쉬기|자하연|오리 구경|멍 때리기|게시판|현수막|킥보드|커피컵|분리수거|택배|눈사람|낙엽|벚꽃|안내판|안내도|입구에서|비둘기|낮잠|투표|포스터/],
  ["talk",  /대화|우정|인연|선물|이야기|♥|하트|동료|애교|간식|소문|밥약|언어교환|인맥|추억|안내|친밀/]];
const TALK_OVERRIDE=["battle","social","daily","quest","work","study"];
const EXEMPT_RE=/자기|퇴근 \(다음 날|귀가 \(다음 날|먹기|아침 \(|학식|김밥|생수|푸드트럭|컵밥|직원 식사|천원/; // 체력 회복은 돈, 시간을 내는 정상 회복

/* ── 상태 ── */
let G=null,R=null,ready=false;
const S={v:1,salt:"",day:null,used:{},dr:{},seedN:{},spent:{},living:-1,got:{},req:{}};   // 세이브(ext.balance)에 들어가는 것
let L={play:0,lastReset:0,hud:0,firstAt:0};                                               // 기기(localStorage): 실제 시간 기준
try{Object.assign(L,JSON.parse(localStorage.getItem(LS)||"{}"));}catch(_){}
const saveL=()=>{try{localStorage.setItem(LS,JSON.stringify(L));}catch(_){}};
if(!L.lastReset)L.lastReset=Date.now();if(!L.firstAt)L.firstAt=Date.now();
const newSalt=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
S.salt=newSalt();
const LOG=[];const log=o=>{LOG.push(o);if(LOG.length>200)LOG.splice(0,LOG.length-200);};
let bypass=0,tok=null,tokSeq=0,spamUntil=0,spamTimes=[],lastNote={},lastCut=null;
const now=()=>Date.now();
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const isPres=()=>{try{return (window.__rpg&&window.__rpg.role)==="president";}catch(_){return false;}};
const dayNow=()=>{try{return G.dayIdx();}catch(_){return 0;}};
const grace=()=>L.play<CFG.GRACE_MIN*60;
const lv=()=>{try{return (R&&R.lv)||1;}catch(_){return 1;}};
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ── 결정적 난수 ── */
function hash(str){let h1=0xdeadbeef^str.length,h2=0x41c6ce57^str.length;for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return (h2>>>0)*4294967296+(h1>>>0);}
function seed(key){let a=hash(S.salt+"|"+key)%4294967296>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

/* ── 하루 넘김: 실제 시간만큼만 회복 ── */
function rollover(){const d=dayNow();if(S.day===null){S.day=d;return;}if(d===S.day)return;
  const f=cl((now()-L.lastReset)/1000/CFG.REAL_DAY_SEC,0,1);
  for(const k of Object.keys(S.used)){const u=S.used[k];for(const c of Object.keys(u))u[c]=Math.round(u[c]*(1-f));}
  for(const k of Object.keys(S.dr)){S.dr[k]=S.dr[k]*(1-f);if(S.dr[k]<0.05)delete S.dr[k];}
  S.seedN={};   // 시드 횟수는 날짜가 키에 들어가므로 비워도 된다
  if(f>0)L.lastReset=now();saveL();
  const prev=S.day;S.day=d;S.lastRefill=f;
  if(f<0.999&&d>prev)note("refill",`⏩ 빨리 넘긴 하루라 오늘 보상 한도가 ${Math.round(f*100)}%만 회복됐어요 (실제 시간 기준)`,0);
  living(d);}

/* ── 생활비(돈 소모처) ── */
const LIVING={student:6000,grad:5000,prof:0,staff:3000,hiker:2000,driver:3000,cat:0,cook:3000,rider:4000,guard:3000,duck:0,exchange:6000,gosi:7000,alum:0,visitor:0,resident:0,pungsu:2000,president:0};
const LIVING_WHY={student:"기숙사비, 통신비, 생필품",grad:"연구실 간식, 통신비",staff:"출퇴근 교통비",hiker:"등산로 입구 김밥",driver:"작업복 세탁",cook:"위생복 세탁",rider:"오토바이 기름값, 보험",guard:"야간 간식",exchange:"통신비, 생필품",gosi:"독서실, 컵밥",pungsu:"부적 종이"};
function living(d){if(isPres()||(window.Cheat&&Cheat.free)||!R||!R.started)return;if(d<1||S.living>=d)return;S.living=d;const role=R.role;const c=LIVING[role]==null?3000:LIVING[role];if(!c)return;
  const P=G.P;bypass++;try{if(P.pay>=c){P.pay-=c;spend("living",c);note("living",`🧾 생활비 −${c.toLocaleString()}원 (${LIVING_WHY[role]||"생활비"})`,0);}
    else{const had=Math.max(0,P.pay);P.pay=0;spend("living",had);P.st=Math.max(0,P.st-10);note("living",`🧾 생활비가 모자라 끼니를 줄였다 (−${had.toLocaleString()}원, 체력 −10). 의뢰, 알바로 벌어 두세요`,0);}}finally{bypass--;}}
function spend(k,n){S.spent[k]=(S.spent[k]||0)+n;}

/* ── 맥락: 지금 이 보상이 어떤 행동에서 나왔나 ── */
const cardTitle=()=>{const w=document.getElementById("cwho");if(!w||document.getElementById("card").hidden)return "";const c=w.cloneNode(true);c.querySelectorAll("small").forEach(x=>x.remove());return c.textContent.trim().slice(0,40);};
const cardSub=()=>{const w=document.getElementById("cwho");const s=w&&w.querySelector("small");return s?s.textContent.trim().slice(0,40):"";};
const cell=()=>{try{return Math.round(G.P.x/12)+","+Math.round(G.P.z/12);}catch(_){return "0,0";}};
const norm=s=>String(s||"").replace(/[\d,]+(원|분|시간|XP)?/g,"#").replace(/\s+/g," ").trim().slice(0,48);
function isNpc(title){try{return !!title&&G.npcs.some(n=>n.name===title)||(G.CATS||[]).some(c=>c.name===title);}catch(_){return false;}}
/* 종류 고르기: 사건 카드 > (NPC 대화면 퀘스트, 공부 같은 큰 종류만 보고 나머지는 대화) > 문구 정규식 > 기본 */
function classify(text,src,sub){if(/^사건/.test(sub||""))return "event";
  if(src==="talk"){for(const [k,re] of KIND_RE)if(TALK_OVERRIDE.includes(k)&&re.test(text))return k;return "talk";}
  for(const [k,re] of KIND_RE)if(re.test(text))return k;return "misc";}
function startTok(src,label){const title=src==="e"?"":cardTitle();const hint=src==="e"?(document.getElementById("hint")||{}).innerText||"":"";
  const npc=src==="click"&&isNpc(title);
  const base=src==="e"?"E:"+norm(hint):norm(title)+"|"+norm(label);
  const key=base+"@"+(npc?"npc":cell());
  const text=[title,cardSub(),label,hint].join(" ");
  tok={id:++tokSeq,src:npc?"talk":src,key,text,title,sub:src==="e"?"":cardSub(),label,t:now(),hits:{},cut:0,gave:0,why:""};
  const me=tok;setTimeout(()=>endTok(me),0);   // 버블 단계까지 못 가는 클릭(stopPropagation)이어도 바로 원래 난수로
  // 결정적 난수
  const sk=S.day+"|"+key;const n=S.seedN[sk]=(S.seedN[sk]||0)+1;
  tok.rand=seed(sk+"|"+n);tok.mr=Math.random;Math.random=tok.rand;return tok;}
function endTok(t){if(!t||tok!==t)return;Math.random=t.mr;tok=null;
  if(t.gave>0){spamTimes.push(now());spamTimes=spamTimes.filter(x=>now()-x<CFG.SPAM_WIN);if(spamTimes.length>=CFG.SPAM_N&&!isPres()){spamUntil=now()+CFG.SPAM_COOL;spamTimes=[];}}
  if(t.cut>0&&t.reason)note(t.reason,t.msg,1);
  hud();}

/* ── 판정 ── */
function capOf(kind,cur){const c=CAPS[kind]||CAPS.misc;return (c[cur]||0)*(grace()?CFG.GRACE_CAP:1);}
function curve(){if(grace())return 1;const l=Math.min(lv(),CFG.CURVE_TO);return l<=CFG.CURVE_FROM?1:1/(1+CFG.CURVE_K*(l-CFG.CURVE_FROM));}
/* gate(kind,target,amount,cur,{user}) → 지급할 양. user=true면 연타, 반복 규칙까지 */
function gate(kind,target,amount,cur,opt){cur=cur||"xp";opt=opt||{};amount=+amount||0;if(!(amount>0))return amount;
  if(isPres()||!ready&&!G)return amount;rollover();kind=CAPS[kind]?kind:"misc";
  const c=CAPS[kind];let f=1,why=[];const user=!!opt.user;const t=opt.tok;
  // 3) 연타
  if(user&&now()<spamUntil){f=0;why.push("spam");}
  // 1) 같은 대상 반복
  const k=kind+"|"+(target||"?");const free=c.free+(grace()?1:0);
  if(f>0&&user){let n=S.dr[k]||0;const first=!(t&&t.hits[k]);
    if(first&&t){const lt=S.drT&&S.drT[k];if(lt&&now()-lt<CFG.GAP_MS){f=0;why.push("gap");}}
    if(f>0){const df=n<free?1:Math.pow(CFG.HALF,Math.floor(n-free)+1);if(df<1){f*=df;why.push("dr×"+(Math.round(df*100)/100));}}
    if(t){if(first){t.hits[k]=f;S.dr[k]=n+1;(S.drT=S.drT||{})[k]=now();}else f=Math.min(f,t.hits[k]);}}
  // 2) 하루 상한(소프트)
  let raw=amount*f;const cap=capOf(kind,cur);const u=(S.used[kind]=S.used[kind]||{});const used=u[cur]||0;
  let out=raw;if(cap>0&&raw>0){const a=Math.max(0,Math.min(raw,cap-used)),b=Math.max(0,Math.min(raw-a,2*cap-Math.max(used,cap))),r=raw-a-b;out=a+b*CFG.OVER1+r*CFG.OVER2;if(out<raw)why.push("cap");}
  u[cur]=used+raw;
  // 7) 피로
  if(out>0&&/study|work|prop|explore/.test(kind)&&G&&G.P&&G.P.st<CFG.FATIGUE_ST&&cur!=="st"){out*=CFG.FATIGUE_MUL;why.push("tired");}
  // 6) 곡선
  if(cur==="xp")out*=curve();
  out=cur==="money"?Math.round(out/100)*100:cur==="st"||cur==="rep"?Math.floor(out+(cur==="rep"?0.0:0.5)):Math.round(out);
  if(out>amount)out=amount;
  (S.req[kind]=S.req[kind]||{})[cur]=(S.req[kind][cur]||0)+amount;(S.got[kind]=S.got[kind]||{})[cur]=(S.got[kind][cur]||0)+out;
  log({t:now(),day:S.day,kind,target,cur,amount,out,why:why.join(","),user});
  // 안내
  if(cap>0&&used<cap*CFG.WARN&&used+raw>=cap*CFG.WARN&&used+raw<cap)note("warn"+kind,`📊 오늘 '${c.label}' 보상이 80% 찼어요. 다른 종류의 일도 해 보세요`,0);
  if(cap>0&&used<cap&&used+raw>=cap)note("cap"+kind,`📉 오늘 '${c.label}' 보상 한도를 넘었어요. 이제부터 보상이 크게 줄어요 (내일 회복)`,0);
  if(t&&out<amount){t.cut+=amount-out;
    if(why.includes("spam")){t.reason="spam";t.msg="🐢 천천히! 너무 빠르게 반복한 보상은 무시돼요";}
    else if(why.includes("gap")){t.reason="gap";t.msg="🐢 천천히! 같은 행동을 연달아 하면 보상이 없어요";}
    else if(why.some(w=>w.startsWith("dr"))&&!t.reason){t.reason="dr";t.msg=`🔁 같은 대상 반복이라 보상이 줄었어요 (${why.find(w=>w.startsWith("dr")).slice(2)}). 하루가 지나면 회복돼요`;}
    else if(why.includes("tired")&&!t.reason){t.reason="tired";t.msg="😮‍💨 지쳐서 집중이 안 된다. 보상 ×0.6 (밥, 잠으로 체력 회복)";}}
  if(t)t.gave+=out;
  return out;}

/* ── 상태 값 가로채기 ── */
const RESTORE_RE=/\bat (?:[\w$.]+\.)?(apply|restore|startRole|v1toV2|importFile|begin|reset)\b/;
function inRestore(){if(bypass>0)return true;try{return RESTORE_RE.test(new Error().stack||"");}catch(_){return false;}}
function hook(obj,prop,cur,filter){if(!obj)return false;const d=Object.getOwnPropertyDescriptor(obj,prop);if(d&&d.get&&d.get.__bal)return true;
  let v=obj[prop];const get=()=>v;get.__bal=1;
  Object.defineProperty(obj,prop,{configurable:true,enumerable:true,get,set(nv){
    if(cur==="money"&&typeof nv==="number"&&typeof v==="number"&&nv<v&&window.Cheat&&Cheat.free&&!inRestore())return;   // 치트(혼자 하기 전용): 돈이 줄지 않는다
    if(typeof nv!=="number"||typeof v!=="number"||!(nv>v)||!isFinite(nv)){if(typeof nv==="number"&&typeof v==="number"&&nv<v&&cur==="money"&&!inRestoreCheap())spend(tok?norm(tok.title||tok.label):"etc",v-nv);v=nv;return;}
    if(bypass>0||isPres()){v=nv;return;}
    const delta=nv-v;const c=ctxFor(cur);if(filter&&!filter(c)){v=nv;return;}
    if(inRestore()){v=nv;return;}
    const g=gate(c.kind,c.target,delta,cur,{user:c.user,tok:tok});
    if(cur==="xp"&&g<delta)lastCut={req:delta,got:g,t:performance.now()};
    v=v+g;}});return true;}
const inRestoreCheap=()=>bypass>0;
/* 하루 정산의 '오늘 경험치'(R.xpDay)도 깎인 양으로: rpg.js xp()가 R.xp 바로 뒤에 같은 n을 더한다 */
function hookXpDay(){const d=Object.getOwnPropertyDescriptor(R,"xpDay");if(d&&d.get&&d.get.__bal)return;let v=R.xpDay||0;const get=()=>v;get.__bal=1;
  Object.defineProperty(R,"xpDay",{configurable:true,enumerable:true,get,set(nv){if(typeof nv==="number"&&nv>v&&lastCut&&performance.now()-lastCut.t<5&&Math.abs(nv-v-lastCut.req)<1e-9){v+=lastCut.got;lastCut.day=1;return;}v=nv;}});}
/* 이번 값 변화의 맥락. why(경험치 이유)는 RPG._.xp 감싸기에서 잠깐 남긴다 */
let curWhy="",curWhyT=0;
function ctxFor(cur){const why=performance.now()-curWhyT<5?curWhy:"";
  if(tok){if(why)tok.why=why;const kind=classify(why+" "+tok.text,tok.src,tok.sub);return {kind,target:tok.key,user:true,why};}
  return {kind:why?classify(why,""):"misc",target:"auto:"+(norm(why)||cur),user:false,why};}
function wrapXp(){try{const A=window.RPG&&window.RPG._;if(!A||!A.xp||A.xp.__bal)return;const f=A.xp;const w=function(n,why){curWhy=why||"";curWhyT=performance.now();try{return f.apply(this,arguments);}finally{curWhy="";}};w.__bal=1;A.xp=w;}catch(_){}}
function wrapSave(){const RS=window.RPGSave;if(!RS||RS.__bal)return;RS.__bal=1;
  for(const k of ["apply","load","importFile"])if(typeof RS[k]==="function"){const f=RS[k];RS[k]=function(){bypass++;let r;try{r=f.apply(this,arguments);}catch(e){bypass--;throw e;}
    if(r&&typeof r.then==="function")return r.finally(()=>bypass--);bypass--;return r;};}
  if(typeof RS.register==="function")RS.register("balance",{collect:()=>({v:1,salt:S.salt,day:S.day,used:S.used,dr:S.dr,seedN:S.seedN,spent:S.spent,living:S.living}),
    apply:o=>{if(o&&o.v===1){S.salt=o.salt||S.salt;S.day=o.day??null;S.used=o.used||{};S.dr=o.dr||{};S.seedN=o.seedN||{};S.spent=o.spent||{};S.living=o.living??-1;}else{S.used={};S.dr={};S.seedN={};S.living=-1;}hud();}});}

/* ── 입력: 클릭, E 키 맥락, 자동 반복 무시 ── */
function onClickCap(e){const b=e.target&&e.target.closest&&e.target.closest("#cacts button, #hint");if(!b||b.disabled)return;
  if(b.id==="hint"){startTok("e","");return;}startTok("click",b.textContent||"");}
function onKeyCap(e){if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const k=(e.key||"").toLowerCase();
  if(k==="e"||e.key===" "){if(e.repeat&&!isPres()){e.stopImmediatePropagation();e.preventDefault();return;}const cardOpen=!document.getElementById("card").hidden;if(!cardOpen)startTok("e","");}
  if(k==="f"&&e.repeat&&!isPres()){e.stopImmediatePropagation();}   // 공동 보스: 누르고 있기 자동 연타 막기(한 번씩 눌러야 함)
  if(k==="enter"&&!document.getElementById("card").hidden){const b=document.activeElement&&document.activeElement.closest&&document.activeElement.closest("#cacts button");if(b)startTok("click",b.textContent||"");}}
function onEnd(){if(tok)endTok(tok);}

/* ── 안내, 화면 ── */
function note(k,msg,throttle){const t=now();if(lastNote[k]&&t-lastNote[k]<(throttle?6000:60000))return;lastNote[k]=t;try{G.toast(msg);}catch(_){}}
function fixFloat(){const box=document.getElementById("toasts");if(!box||box.__bal)return;box.__bal=1;
  new MutationObserver(ms=>{if(!lastCut||performance.now()-lastCut.t>80)return;for(const m of ms)for(const n of m.addedNodes){const tx=n.textContent||"";const mm=tx.match(/^\+(\d+) XP(.*)$/);
    if(mm&&+mm[1]===lastCut.req){n.textContent=lastCut.got>0?`+${lastCut.got} XP${mm[2]} (줄어듦)`:`+0 XP${mm[2]}`;if(lastCut.got<=0)n.style.opacity="0.6";lastCut=null;}}}).observe(box,{childList:true});}
function today(){rollover();const kinds={};let tot=0,left=0;
  for(const [k,c] of Object.entries(CAPS)){const u=(S.used[k]||{}).xp||0,cap=capOf(k,"xp");kinds[k]={label:c.label,xp:Math.round(u),cap:Math.round(cap),left:Math.max(0,Math.round(cap-u)),pct:cap?Math.min(1,u/cap):0,
    money:Math.round((S.used[k]||{}).money||0),capMoney:Math.round(capOf(k,"money"))};tot+=cap;left+=Math.max(0,cap-u);}
  return {day:S.day,grace:grace(),playMin:Math.round(L.play/60),curve:Math.round(curve()*100)/100,refill:S.lastRefill==null?1:S.lastRefill,spamUntil,kinds,pct:tot?left/tot:1,spent:{...S.spent},pres:isPres()};}
let hudEl=null,hudT=0;
function hud(){const t=performance.now();if(t-hudT<400)return;hudT=t;if(!document.body)return;
  if(!hudEl){hudEl=document.createElement("div");hudEl.id="bal-chip";document.body.appendChild(hudEl);
    const st=document.createElement("style");st.textContent=`#bal-chip{position:fixed;right:10px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:4;font:12px/1.35 system-ui,sans-serif;color:#e8edf2;background:rgba(20,26,34,.72);border-radius:10px;padding:4px 8px;cursor:pointer;user-select:none;max-width:230px;backdrop-filter:blur(3px)}
#bal-chip .bar{height:3px;background:#3a4552;border-radius:2px;margin-top:2px;overflow:hidden}#bal-chip .bar i{display:block;height:100%;background:#7fd18b}#bal-chip .bar i.hi{background:#e8b04a}#bal-chip .bar i.over{background:#e0625a}
#bal-chip .row{display:flex;justify-content:space-between;gap:8px;margin-top:3px}#bal-chip .note{opacity:.7;font-size:11px;margin-top:4px}
body.ui-clean #bal-chip,body.pr-open #bal-chip,body.smash #bal-chip{display:none!important}@media (max-width:760px){#bal-chip{bottom:auto;top:calc(54px + env(safe-area-inset-top,0px));right:6px;font-size:11px}}`;document.head.appendChild(st);
    hudEl.onclick=()=>{L.hud=L.hud?0:1;saveL();hudT=0;hud();};}
  if(!ready||!R||!R.started){hudEl.hidden=true;return;}hudEl.hidden=false;
  const d=today();if(d.pres){hudEl.innerHTML="👑 보상 제한 없음";return;}
  const pct=Math.round(d.pct*100);const sp=now()<spamUntil;
  const near=Object.values(d.kinds).filter(k=>k.pct>=CFG.WARN).map(k=>k.label);
  // 넉넉할 때는 숨긴다(화면 잔소리 줄이기, 2026-12-20). 한도가 1/4 아래로 내려가거나 곧 다 차는 보상이 있을 때만 보인다
  if(pct>25&&!near.length&&!L.hud&&!sp){hudEl.hidden=true;return;}
  let h=`<span title="오늘 받을 수 있는 보상이 얼마나 남았는지 (게임 하루마다 회복)">🎯 오늘 보상 ${pct}%${sp?", 🐢 천천히":""}${near.length&&!L.hud?", ⚠ "+E(near[0]):""}</span>`;
  const fb=window.FunBoost&&FunBoost.chip?FunBoost.chip():"";if(fb)h+=`<div class="note" style="margin-top:2px;opacity:.9">${E(fb)}</div>`;
  if(L.hud){h+=Object.entries(d.kinds).filter(([k,v])=>v.xp>0||["quest","study","explore","talk"].includes(k)).map(([k,v])=>`<div class="row"><span>${E(v.label)}</span><span>${v.left}/${v.cap}</span></div><div class="bar"><i class="${v.pct>=1?"over":v.pct>=CFG.WARN?"hi":""}" style="width:${Math.round(v.pct*100)}%"></i></div>`).join("");
    h+=`<div class="note">${d.grace?`첫 ${CFG.GRACE_MIN}분은 너그럽게(한도 ×${CFG.GRACE_CAP}), `:""}경험치 배율 ×${d.curve}, 같은 대상 반복은 점점 줄고, 한도를 넘으면 20%만${d.refill<1?`, 오늘 회복 ${Math.round(d.refill*100)}%`:""}</div>`;}
  hudEl.innerHTML=h;}

/* ── 연결 ── */
function boot(){G=window.__g;R=window.__rpg;if(!G||!G.P||!R||!window.RPG){setTimeout(boot,200);return;}
  hook(R,"xp","xp");hook(G.P,"pay","money");hookXpDay();hook(G.P,"rep","rep");
  hook(G.P,"st","st",c=>c.user&&/prop|talk/.test(c.kind)&&!EXEMPT_RE.test(tok?tok.text:""));
  wrapXp();wrapSave();fixFloat();
  addEventListener("click",onClickCap,true);addEventListener("click",onEnd,false);
  addEventListener("keydown",onKeyCap,true);addEventListener("keydown",onEnd,false);
  ready=true;B.ready=true;rollover();hud();
  let last=performance.now();setInterval(()=>{const t=performance.now(),dt=Math.min(5,(t-last)/1000);last=t;if(R.started&&!document.hidden){L.play+=dt;if(Math.floor(L.play)%15===0)saveL();}
    if(!window.RPG._.xp.__bal)wrapXp();if(window.RPGSave&&!window.RPGSave.__bal)wrapSave();rollover();if(tok&&now()-tok.t>1500)endTok(tok);hudT=0;hud();},1000);
  addEventListener("beforeunload",saveL);
  console.log("[Balance] ready");}

/* 밖에서 부르는 gate/grant: 같은 순간(한 이벤트 처리 안)의 여러 번 호출은 한 토큰으로 본다(경험치+돈을 같이 줘도 두 번째가 연타로 잘리지 않게) */
let extTok=null;const ext=()=>{if(tok)return tok;if(!extTok){extTok={hits:{},cut:0,gave:0};setTimeout(()=>{extTok=null;},0);}return extTok;};
const B=window.Balance={ready:false,cfg:CFG,caps:CAPS,gate:(kind,target,amount,cur)=>gate(kind,target,amount,cur||"xp",{user:true,tok:ext()}),
  grant(kind,target,o){o=o||{};const out={},t=ext();if(o.xp)out.xp=gate(kind,target,o.xp,"xp",{user:true,tok:t});if(o.money)out.money=gate(kind,target,o.money,"money",{user:true,tok:t});if(o.rep)out.rep=gate(kind,target,o.rep,"rep",{user:true,tok:t});
    bypass++;try{const A=window.RPG&&window.RPG._;if(out.xp)A.xp(out.xp,o.why||"");if(out.money)G.P.pay+=out.money;if(out.rep)G.P.rep+=out.rep;}finally{bypass--;}return out;},
  today,seed:key=>seed(String(key)),pass(fn){bypass++;try{return fn();}finally{bypass--;}},
  log:LOG,stats:()=>({req:JSON.parse(JSON.stringify(S.req)),got:JSON.parse(JSON.stringify(S.got)),spent:{...S.spent}}),ctx:()=>tok&&{...tok,rand:undefined,mr:undefined},
  state:()=>S,local:()=>L,classify,curve,
  _reset(o){o=o||{};S.used={};S.dr={};S.drT={};S.seedN={};S.req={};S.got={};S.spent={};spamUntil=0;spamTimes=[];lastNote={};LOG.length=0;if(o.play!=null)L.play=o.play;L.lastReset=o.lastReset??now();S.day=dayNow();if(o.living!=null)S.living=o.living;}};
boot();
})();
