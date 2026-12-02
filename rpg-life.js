/* 관악 RPG 5차(생활): 식당 조리사 역할의 일과(배식 러시, 재료 손질, 신메뉴 개발, 단골 수첩), 역할 사이의 인연 사건,
   학기 달력 이벤트 주간 퀘스트 체인, 일일, 주간 의뢰 게시판(템플릿 36종), 관계, 선물, 생일, 하트 이야기(생활 시뮬레이션식),
   학식 도감, 관악 사실 카드, 인연 카드, 공동체 꾸러미(수집 도감), 관악 상식 퀴즈 확장.
   rpg-deep.js 다음에 붙는다(index.html에 태그가 없으면 rpg-deep.js가 문서 로드 후 이 파일을 불러온다).
   상태는 window.RPGSave.register("life", ...)로 저장 파일의 ext.life에 들어간다(SAVE_FORMAT.md).
   인물, 이야기는 모두 지어낸 것이고 실존 인물 이름은 쓰지 않는다. 사실 퀴즈는 아래 FACTS 주석의 공개 출처. */
(function(){
"use strict";
if(window.__rpgLife)return;window.__rpgLife=true;
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)],cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const QUIET=!!navigator.webdriver&&!/[?&]rpg=1/.test(location.search);
const hs=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h;};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rr()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
let G=null,A=null,R=null,W=null,S=null,M=null,D=null,X=null;
const fresh=()=>({v:1,
  cook:{serve:0,ok:0,tot:0,rush:0,perfect:0,menus:[],prep:0,regs:{},seen:{},special:null,rushDone:[],lastRush:null},
  sem:{cur:null,step:0,base:null,occ:null,done:{}},
  board:{day:-1,week:-1,offers:[],weekly:[],active:[],doneN:0,coin:0,streak:0,lastDay:-1,seq:0},
  fr:{},links:{},facts:[],dish:[],bundles:[],quizOk:0,gifts:0,
  cnt:{talk:0,walk:0,catpet:0,mats:0,rides:0,visits:0,talkA:{}},
  day:{oh:-1,vip:-1,doc:-1,greet:-1,cookcat:-1,lost:-1,errand:-1},ohReq:null,errand:false,lostId:false,absent:[],waitedSeen:0});
let L=fresh();
window.__rpgl=()=>L;
const day=()=>G.dayIdx(),H=()=>G.hourOf(),wd=()=>G.wday();
const card=(t,s,h)=>G.cardOpen(t,s,h);
const xp=(n,why)=>A.xp(n,why);
const give=id=>{if(X._.ITEMS[id])X._.give(id,true);};
const bn=b=>b?(b.label||b.name||""):"";
const npcKey=n=>n.id+":"+n.name;
const archL=a=>(G.ARCH[a]||{}).label||a;

/* ───────── 장소 ───────── */
const bld=re=>()=>G.NAMED.find(b=>re.test(b.name))||null;
const area=n=>()=>{const a=G.D.a.find(a=>a.n===n);if(!a)return null;const c=[a.p.reduce((s,p)=>s+p[0],0)/a.p.length,a.p.reduce((s,p)=>s+p[1],0)/a.p.length];return {c,top:G.hAt(c[0],c[1])-6,label:n,point:true,r:40};};
const poi=(re,label,r)=>()=>{const p=G.poiBy(re);if(!p)return null;return {c:p.c,top:G.hAt(p.c[0],p.c[1])-6,label,point:true,r:r||22};};
const gate=()=>({c:[G.GATE[0],G.GATE[1]],top:G.hAt(G.GATE[0],G.GATE[1])-6,label:"정문",point:true,r:30});
const doorPt=b=>{const d=G.NODES[b.door]||[b.c[0],b.c[1]];return {c:[d[0],d[1]],top:G.hAt(d[0],d[1])-6,label:bn(b),point:true,r:22};};
const kitchen=()=>G.FOODS.find(b=>/학생회관/.test(b.name))||G.SU||G.FOODS[0];
const isFood=b=>!!b&&(G.FOODS.includes(b)||b===G.SU);
const mealNow=()=>{const h=H();return h>=7.5&&h<9?"아침":h>=11.5&&h<14?"점심":h>=17.5&&h<19.5?"저녁":null;};

/* ───────── 새 아이템 ───────── */
const LIFE_ITEMS={
 dosirak:{n:"조리사 도시락",slot:"use",st:55,d:"주방에서 싸 준 도시락. 체력 +55"},
 riceball:{n:"주먹밥",slot:"use",st:25,d:"남은 밥으로 만든 주먹밥. 체력 +25"},
 ladle:{n:"황금 국자",slot:"acc",fx:{STA:2,CHA:3},d:"배식의 달인 증표. 체력 +2, 매력 +3"},
 apron:{n:"관악 앞치마",slot:"body",fx:{STA:2,LUK:1},d:"학생회관 주방 지급품. 체력 +2, 운 +1"},
 catbell:{n:"고양이 방울",slot:"acc",fx:{LUK:2,CHA:1},d:"고양이 꾸러미 보상. 운 +2, 매력 +1"},
 armband:{n:"해결사 완장",slot:"acc",fx:{CHA:2,INT:1,LUK:1},d:"의뢰 게시판 단골의 완장. 매력 +2, 지능, 운 +1"},
 friendpin:{n:"우정 배지",slot:"acc",fx:{CHA:3},d:"절친에게 받은 배지. 매력 +3"},
 tumbler:{n:"생협 텀블러",slot:"acc",fx:{STA:1,INT:1},d:"아침 꾸러미 보상. 체력, 지능 +1"},
 semcrown:{n:"학기 개근 메달",slot:"acc",fx:{STA:1,INT:1,CHA:1,LUK:1},d:"이벤트 주간 체인 3개 완주. 모든 능력치 +1"}};

/* ───────── 관악 상식 (사실 카드) ─────────
   출처: 서울대학교 학교 상징(UI) https://www.snu.ac.kr/about/symbol/ui (교훈, 정장, 교문 심볼, 교색, 이니셜 로고) */
const FACTS=[
 {id:"f_motto",q:"교훈 'VERITAS LUX MEA'의 뜻은?",a:"진리는 나의 빛",w:["빛은 나의 길","나는 진리를 찾는다"],x:"라틴어로 '진리는 나의 빛'. 정장(문장)의 펼쳐진 책에 적혀 있다."},
 {id:"f_gate",q:"정문 조형물이 본뜬 글자는?",a:"국립서울대 머리글자 ㄱ, ㅅ, ㄷ",w:["SNU 영문 머리글자","관악산 봉우리 세 개"],x:"교문 심볼은 '국립서울대'의 머리글자 ㄱㅅㄷ을 상징한다. 흔히 '샤'라고 부른다."},
 {id:"f_book",q:"학교 정장의 펼쳐진 책 위 글귀는 어느 언어일까?",a:"라틴어",w:["한문","영어"],x:"라틴어 VERITAS LUX MEA."},
 {id:"f_laurel",q:"정장의 월계관이 뜻하는 것은?",a:"으뜸가는 학문적 영예",w:["관악산의 숲","운동부의 우승"],x:"월계관은 승리와 학문적 업적, 곧 학문적 영예의 전당을 뜻한다."},
 {id:"f_torch",q:"정장에서 '지식 탐구로 겨레의 길을 밝힌다'는 뜻을 담은 것은?",a:"펜과 횃불",w:["열쇠와 등불","붓과 별"],x:"펜과 횃불이 그 의지를 나타낸다."},
 {id:"f_colors",q:"서울대 교색은 몇 가지일까?",a:"5가지",w:["2가지","3가지"],x:"SNU Blue, Beige, Gray, Gold, Silver 다섯 가지."},
 {id:"f_logo",q:"S, N, U를 응용한 이니셜 로고가 만들어진 해는?",a:"2006년",w:["1996년","2016년"],x:"2006년. 하트로 감싼 '사랑해요, 서울대' 등 세 가지 버전이 있다."},
 /* 출처: 서울대학교 연혁 https://www.snu.ac.kr/about/history/timeline */
 {id:"f_found",q:"국립서울대학교 개교일은?",a:"1946년 10월 15일",w:["1946년 3월 2일","1950년 10월 15일"],x:"1946년 10월 15일, 9개 대학과 대학원으로 출범했다."},
 {id:"f_site",q:"관악캠퍼스 부지(관악산 서북 지역)가 선정된 해는?",a:"1970년",w:["1965년","1975년"],x:"1970년 캠퍼스 통합 이전 부지로 선정, 1971년 기공식."},
 {id:"f_move",q:"관악캠퍼스로 이전을 시작한 해는?",a:"1975년",w:["1971년","1980년"],x:"1975년 1월 이전 개시, 3월 관악에서 첫 입학식."},
 {id:"f_lib",q:"관악 중앙도서관이 처음 문을 연 해는?",a:"1975년",w:["1985년","1995년"],x:"1975년 5월 개관. 관악 이전과 같은 해다."},
 {id:"f_eng",q:"공과대학이 관악으로 옮겨 오며 캠퍼스 종합화가 끝난 해는?",a:"1980년",w:["1975년","1990년"],x:"1980년. 그래서 공대는 캠퍼스 가장 위쪽 언덕에 자리 잡았다."},
 {id:"f_corp",q:"서울대가 '국립대학법인'으로 전환한 해는?",a:"2011년",w:["2001년","2016년"],x:"2011년 12월 법인화."},
 {id:"f_kj",q:"관정도서관이 개관한 해는?",a:"2015년",w:["2005년","2020년"],x:"2015년 2월 개관. 중앙도서관 옆 새 건물이다."},
 {id:"f_pc",q:"강원도의 평창캠퍼스가 완공된 해는?",a:"2014년",w:["2008년","2020년"],x:"2014년 완공. 그린바이오 연구의 거점이다."},
 {id:"f_su",q:"제1대 총학생회가 출범한 해는?",a:"1960년",w:["1946년","1975년"],x:"1960년 5월."},
 {id:"f_80",q:"2026년은 개교 몇 주년일까?",a:"80주년",w:["70주년","100주년"],x:"1946년 개교 기준 80주년. 2025년은 종합화 50주년이었다."},
 /* 출처: 서울대 국제협력본부 식당 안내 https://oga.snu.ac.kr/isss/campus-life/foods-cafeterias/ */
 {id:"f_caf",q:"관악캠퍼스의 식당, 카페는 대략 몇 곳일까?",a:"30곳 넘게",w:["10곳 정도","5곳 정도"],x:"30곳이 넘는다. 생협이 많은 식당을 운영한다."},
 {id:"f_price",q:"교내 식당 한 끼 가격대로 안내된 범위는?",a:"약 2,200~15,000원",w:["약 500~1,000원","약 20,000원 이상"],x:"주로 한식, 밥이나 면에 국과 반찬 서너 가지."},
 {id:"f_63",q:"학생회관은 몇 동일까?",a:"63동",w:["60동","83동"],x:"63동. 식당, 서점, 동아리방이 모여 있다. (행정관은 60동)"},
 {id:"f_621",q:"관정도서관의 동 번호는?",a:"62-1동",w:["62동","64동"],x:"62-1동. 중앙도서관이 62동이라 가지 번호가 붙었다."},
 {id:"f_113",q:"동원관(기숙사 쪽 식당 건물)은 몇 동일까?",a:"113동",w:["901동","63동"],x:"113동."},
 {id:"f_choice",q:"교내 식당 점심, 저녁은 보통 메뉴를 몇 가지 고를 수 있을까?",a:"2~3가지",w:["1가지","10가지 이상"],x:"식당마다 점심, 저녁에 두세 가지 메뉴를 낸다."}];

/* ───────── 학식 메뉴 ───────── */
const MENU={아침:["북엇국 백반","황태해장국","계란밥 정식","콩나물국밥","토스트 세트"],
 점심:["제육덮밥","돈까스","산채비빔밥","순두부찌개","카레라이스","짜장면","치킨마요","잔치국수"],
 저녁:["김치찌개","닭볶음탕","오징어덮밥","부대찌개","소불고기","떡볶이 세트"]};
const ALL_MENU=[...new Set(Object.values(MENU).flat())];
const ING=["쌀","김치","두부","계란","돼지고기","닭고기","생선","채소","면","치즈"];
const COMBO={"계란+쌀":["관악 오므라이스","노란 계란옷이 공대 언덕만큼 봉긋하다."],"김치+돼지고기":["김치 제육 덮밥","맵고 달고, 과제 하나쯤은 잊게 한다."],
 "김치+두부":["두부김치","교수 점심 단골 메뉴가 될 상."],"닭고기+채소":["학관식 닭갈비","철판이 없어도 불맛은 낸다."],"생선+채소":["고등어 무조림","무가 제일 맛있다는 걸 모두 안다."],
 "면+채소":["비빔국수","여름 기말 기간 필수품."],"돼지고기+면":["관악 짜장면","단무지는 두 개까지."],"면+치즈":["치즈 라볶이","대학원생 야식 1순위."],
 "돼지고기+치즈":["치즈 돈까스","자르면 치즈가 버들골까지 늘어난다."],"김치+쌀":["김치볶음밥","남은 밥과 김치의 기적."],"계란+채소":["채소 계란찜","부드럽고 든든한 아침."],
 "닭고기+쌀":["닭가슴살 덮밥","운동부가 줄을 선다."],"두부+채소":["두부 샐러드 (비건)","채식 학생이 반가워한다."],"생선+쌀":["연어 덮밥","오늘만 특별히."],
 "계란+면":["계란 라면","시험 기간의 위로."],"계란+치즈":["치즈 오믈렛","천원의 아침 특식 후보."]};
function menuFor(b,meal,d){const L0=MENU[meal]||MENU.점심;return L0[(hs(bn(b))+d*7)%L0.length];}
function addDish(name,how){if(!name||L.dish.includes(name))return false;L.dish.push(name);G.toast(`학식 도감 +1: ${name}${how?" ("+how+")":""}`);return true;}

/* ───────── 진행 측정(의뢰, 체인 공용) ───────── */
function roleActs(){const c=R.cnt;let n=(c.attend||0)+(c.lect||0)+(c.desk||0)+(c.fix||0)+(c.exp||0)+(c.guide||0)+(c.meet||0)+(M.stopsServed||0)+(M.snack||0)+(M.turf?M.turf.size:0)+L.cook.rush*2+Math.floor(L.cook.serve/4);
  try{const j=window.__rpgj;if(j)n+=(j.deliv||0)+(j.patrol||0)+(j.guide||0)+(j.calm||0);}catch(_){}
  try{const all=window.__rpgid&&window.__rpgid.s;if(all)for(const rk in all){const is=all[rk];if(!is||typeof is!=="object")continue;for(const k in is){if(typeof is[k]==="number"&&is[k]>0&&!/Day$|T$|D$/i.test(k))n+=Math.floor(is[k]);else if(Array.isArray(is[k]))n+=is[k].length;}}}catch(_){}
  try{const zr=window.JobsExt&&JobsExt.Z&&JobsExt.Z.r;if(zr)for(const rk in zr){const jx=zr[rk];if(!jx||typeof jx!=="object")continue;for(const k in jx){if(!/^_|^d_|D$|T$/.test(k)){if(typeof jx[k]==="number"&&jx[k]>0)n+=Math.floor(jx[k]);else if(Array.isArray(jx[k]))n+=jx[k].length;}}}}catch(_){}
  try{const jd=window.JobDepth&&JobDepth.S&&JobDepth.S();if(jd&&jd.shifts)n+=jd.shifts;}catch(_){}
  try{const jq=window.JobQuests&&JobQuests.Z&&JobQuests.Z.r;if(jq)for(const rk in jq){const s=jq[rk];if(s){if(s.dd)n+=Object.keys(s.dd).length;if(s.actN)n+=s.actN;}}}catch(_){}
  try{if(A&&A.goalVal)n+=(A.goalVal("prTp")||0)+(A.goalVal("prGreet")||0);}catch(_){}
  return n;}
// Wild has its own persisted PvE win counter, separate from dungeon/boss wins.
function wildWins(){try{const live=window.Wild&&window.Wild.S;const state=live||JSON.parse(localStorage.getItem("gwanak-wild-v1")||"null");const n=state&&state.win;return Number.isSafeInteger(n)&&n>=0?n:0;}catch(_){return 0;}}
function snap(){const c=L.cnt;const isCk=(((window.__rpgid||{}).s||{}).cook||{}).served||0;const o={talk:c.talk,meals:R.cnt.meals,study:Math.floor(R.cnt.study),walk:Math.floor(c.walk),climb:Math.floor(R.climb),catpet:c.catpet,mats:c.mats,rides:c.rides,
  roleAct:roleActs()+isCk,wins:D.wins,wildWins:wildWins(),quiz:L.quizOk,visits:c.visits,gifts:L.gifts,dish:L.dish.length,serve:Math.max(L.cook.serve,isCk)};for(const k in c.talkA)o["talk_"+k]=c.talkA[k];return o;}
const sv=k=>snap()[k]||0;

/* ───────── 인연(역할 사이 사건) ───────── */
const LINKS={
 roll:{n:"출석 부르기",d:"교수가 강의실에서 수강생 NPC의 출석을 부른다"},
 absent:{n:"결석 사유서",d:"출석에 빠진 학생이 다음 날 교수에게 사정을 털어놓는다"},
 oh_prof:{n:"면담 시간",d:"교수 연구실에 학생이 면담하러 찾아온다"},
 oh_stu:{n:"연구실 노크",d:"학생이 교수 연구실에 면담을 신청하고 찾아간다"},
 vip:{n:"특별 민원",d:"교직원 창구에 교수, 대학원생, 조리사, 기사, 등산객이 서류를 들고 온다"},
 doc:{n:"서류 한 장",d:"다른 역할이 행정관 창구에서 서류를 뗀다"},
 errand:{n:"교수님 부탁",d:"대학원생이 지도교수의 연구비 서류를 행정관에 낸다"},
 line:{n:"배식 줄",d:"교수도 대학원생도 새내기도 같은 줄에 서서 조리사에게 식판을 받는다"},
 rushprof:{n:"교수님도 줄을 선다",d:"조리사의 배식 러시에 교수 손님이 온다"},
 cookcat:{n:"뒷문의 생선",d:"고양이가 식당 뒷문에서 조리사에게 생선 자투리를 얻는다"},
 leftcat:{n:"고양이 급식소",d:"조리사가 남은 재료로 고양이 급식소를 채운다"},
 lost:{n:"산에서 주운 학생증",d:"등산객이 주운 학생증을 행정관 분실물 센터에 맡긴다"},
 greet:{n:"기사님 안녕하세요",d:"셔틀에 오르며 기사에게 인사한다"},
 thanks:{n:"캔커피 한 개",d:"기사가 기다려 준 학생이 다음 날 캔커피를 들고 온다"}};
function link(id,quiet){L.links[id]=(L.links[id]||0)+1;if(L.links[id]===1){xp(25,"인연");if(!quiet)G.toast(`인연 카드: ${LINKS[id].n} (${Object.keys(L.links).length}/${Object.keys(LINKS).length})`);}}

/* ───────── 관계, 선물 (생활 시뮬레이션식 하트) ───────── */
const PREF={fresh:{love:["choco","kimbap","postcard","riceball"],like:["americano","cap","yarn","dosirak"],hate:["chip","wire"]},
 senior:{love:["americano","seat","energy"],like:["paper","kimbap","dosirak"],hate:["fur"]},
 grad:{love:["energy","americano","chip","dosirak"],like:["bean","glasses","wire"],hate:["yarn"]},
 prof:{love:["oldbook","pottery","bean"],like:["paper","postcard","herb","riceball"],hate:["energy","fur"]},
 club:{love:["yarn","postcard","cap"],like:["choco","americano","riceball"],hate:["paper"]},
 staff:{love:["herb","bean","dosirak"],like:["kimbap","choco","yarn"],hate:["chip"]},
 tour:{love:["sha_key","postcard","ducky"],like:["starmap","cap","kimbap"],hate:["paper","wire"]}};
const HEART_EV={
 fresh:[[3,"새내기의 고백","\"사실 저 아직 자하연이 어딘지 몰라요...\" 둘이 같이 걸어가 연못 앞에 섰다. 새내기가 휴대폰 배경을 바꿨다."],[6,"과잠 맞추던 날","\"우리 과 과잠 디자인 투표했는데, 제가 낸 게 뽑혔어요!\" 등판의 '샤' 무늬가 반짝인다."]],
 senior:[[3,"선배의 졸업 고민","\"졸업요건 하나가 남았어. 교양 한 과목.\" 같이 수강편람을 넘기다가 둘 다 웃음이 터졌다."],[6,"마지막 학기","\"내가 아는 지름길 다 알려 줄게.\" 지도에 없는 계단 세 곳을 배웠다."]],
 grad:[[3,"새벽의 연구실","새벽 2시, 연구실 불빛 아래 컵라면 두 개. \"이 실험만 되면 졸업이야.\" 그 말을 일곱 번째 들었다."],[6,"학회 발표 연습","빈 세미나실에서 발표 연습을 들어 줬다. 마지막 장에서 대학원생이 처음으로 자신 있게 웃었다."]],
 prof:[[3,"연구실의 화분","연구실 창가의 시든 화분. \"학생 때부터 키우던 거예요.\" 같이 물을 주고 분갈이를 했다."],[6,"교수님의 첫 강의","\"내 첫 강의 때 학생이 세 명이었어요.\" 오래된 출석부를 보여 주며 웃는다."]],
 club:[[3,"동아리방 대청소","먼지 쌓인 트로피 사이에서 20년 전 공연 사진을 찾았다. 회장이 사진을 벽에 다시 걸었다."],[6,"정기 공연","맨 앞줄 자리를 맡아 줬다. 앙코르 곡이 끝나고 무대 위에서 손을 흔든다."]],
 staff:[[3,"주방 뒤편","\"이 국 간 좀 봐 줄래요?\" 커다란 솥 앞에서 처음으로 맛을 봤다. 조금 짰다고 말하자 물을 반 국자 더 붓는다."],[6,"30년 국자","\"이 국자로 몇 명을 먹였을까요.\" 손잡이가 닳은 국자를 잠깐 쥐여 줬다."]],
 tour:[[3,"관광객의 지도","손그림 지도에 '꼭 가 볼 곳'을 적어 줬다. 관광객이 그 위에 작은 하트를 그렸다."],[6,"엽서 한 장","\"집에 가서 보낼게요.\" 며칠 뒤, 정말로 바다 건너 엽서가 학생회관 우편함에 도착했다."]]};
const frOf=n=>{const k=npcKey(n);return L.fr[k]||(L.fr[k]={p:0,g:-1,t:-1,ev:[]});};
const hearts=n=>Math.min(10,Math.floor(frOf(n).p/100));
const bday=n=>(n.id*7+3)%28;
const isBday=n=>day()%28===bday(n);
function addFr(n,pts){const f=frOf(n);const h0=hearts(n);f.p=cl(f.p+pts,0,1000);const h1=hearts(n);if(h1>h0){n.rel=(n.rel||0)+(h1-h0);G.toast(`${n.name} ♥ ${h1}`);if(h1===8){give("friendpin");G.toast(`${n.name}이(가) 우정 배지를 줬다!`);}}}
function heartStr(n){const h=hearts(n);return "♥".repeat(h)+"♡".repeat(Math.max(0,10-h));}
function giftable(){const ids=[...new Set(W.bag.filter(id=>X._.ITEMS[id]))];const mats=Object.entries(D.mat).filter(([k,v])=>v>0).map(([k])=>"m:"+k);return [...ids,...mats];}
function giftName(g){return g.startsWith("m:")?(X._deep.MATS[g.slice(2)]||g):(X._.ITEMS[g]||{n:g}).n;}
function giftCard(n){const list=giftable();card("🎁 선물하기",`${n.name} (${archL(n.arch)}), ${heartStr(n)}${isBday(n)?", 🎂 오늘 생일!":""}`,`<p class="note">하루에 한 번 선물할 수 있어요. 좋아하는 걸 주면 크게 친해져요${isBday(n)?" (생일엔 두 배)":""}.</p><div class="perks" id="giftGrid"></div>${list.length?"":'<p>가방이 비었어요. 재료나 소모품을 모아 오세요.</p>'}`);
  const current=lifeCardGuard("giftGrid");
  for(const g of list.slice(0,14)){const b=document.createElement("button");b.type="button";b.textContent=giftName(g);b.onclick=()=>{if(current())gift(n,g);};$("giftGrid").appendChild(b);}
  G.act("닫기",()=>{if(current())G.closeCard();},true);}
function gift(n,g){const f=frOf(n);if(f.g===day()){G.toast("오늘은 이미 선물했어요");return false;}
  if(g.startsWith("m:")){const k=g.slice(2);if(!(D.mat[k]>0))return false;D.mat[k]--;}else{const i=W.bag.indexOf(g);if(i<0)return false;W.bag.splice(i,1);}
  const id=g.replace(/^m:/,"");const p=PREF[n.arch]||PREF.fresh;let pts=20,re="고마워요.",face="🙂";
  if(id==="goldtray"||id==="ladle"){pts=90;re="이, 이걸 저한테요?!";face="😍";}else if(p.love.includes(id)){pts=80;re=pk(["완전 제 취향이에요!","어떻게 알았어요? 최고!","이거 진짜 갖고 싶었어요!"]);face="😍";}
  else if(p.like.includes(id)){pts=45;re=pk(["오, 좋네요. 잘 쓸게요.","센스 있다!"]);face="😊";}else if(p.hate.includes(id)){pts=-20;re=pk(["음... 이건 좀...","아, 네... 감사해요(?)"]);face="😕";}
  if(isBday(n))pts*=2;f.g=day();L.gifts++;addFr(n,pts);n.met=true;
  card("🎁 "+n.name,face+" "+heartStr(n),`<p>${E(n.name)}: "${E(re)}"</p><p class="note" id="lifeGiftResult">${E(giftName(g))}, 우정 ${pts>0?"+":""}${pts}${isBday(n)?" (생일 두 배)":""}</p>`);const current=lifeCardGuard("lifeGiftResult");G.act("닫기",()=>{if(current())G.closeCard();},true);xp(5);return true;}
function heartEvent(n){const evs=HEART_EV[n.arch]||[];const f=frOf(n);return evs.find(e=>hearts(n)>=e[0]&&!f.ev.includes(e[0]))||null;}

/* ───────── 학기 달력과 이벤트 주간 체인 ─────────
   npc-mind.js의 Mind.eventToday()가 오늘 이벤트를 주면 그걸 따르고, 없으면 '축약 학기'(게임 7일 = 한 단계)로 돈다. */
const SEM=[{id:"open",name:"개강 주간",icon:"🌸"},{id:"fair",name:"동아리 박람회",icon:"🎪"},{id:"exam",name:"중간고사",icon:"📝"},{id:"fest",name:"봄 축제",icon:"🎆"},{id:"exam2",name:"기말고사",icon:"📚"},{id:"vac",name:"여름방학",icon:"🏖️"}];
function semNow(){let id=null;try{const e=window.Mind&&window.Mind.eventToday&&window.Mind.eventToday();if(e&&e.id)id=e.id;}catch(_){}
  if(!SEM.some(s=>s.id===id))id=SEM[Math.floor(day()/7)%SEM.length].id;return SEM.find(s=>s.id===id);}
const CHAINS={
 open:{name:"새 학기 첫 주",title:"개강 요정",reward:{xp:120,money:5000,items:["sha_key"]},steps:[
  {at:gate,title:"정문 '샤' 앞에서 개강 인증샷",txt:"정문 조형물은 '국립서울대' 머리글자 ㄱ, ㅅ, ㄷ을 본떴다. 찰칵, 새 학기가 시작됐다."},
  {at:()=>G.SU,btn:"생협에서 새 학기 준비물 사기",title:"학생회관에서 준비물 챙기기",txt:"공책, 형광펜, 이름표. 계산대 줄이 정문 셔틀 줄만큼 길다."},
  {talk:"fresh",title:"길 잃은 새내기 돕기",txt:"\"혹시 500동이 어디예요?\" 지도 앱보다 동 번호를 아는 사람이 더 빠르다."},
  {do:"roleAct",n:2,title:"첫 일과 해내기 (본업 2번)",txt:"수업이든 민원이든 배식이든, 첫 주를 몸으로 익혔다."}]},
 fair:{name:"동아리 박람회 순례",title:"박람회 순례자",reward:{xp:150,mats:{yarn:2},items:["postcard"]},steps:[
  {at:()=>G.SU,title:"학생회관 앞 부스 거리",txt:"천막 수십 개. 사탕과 전단이 양손 가득 쥐어진다."},
  {talk:"club",title:"동아리 회장의 영업 듣기",txt:"\"우리 동아리는 MT가 두 번이에요!\" 장점 다섯 개 중 세 개가 MT다."},
  {at:area("버들골"),title:"버들골 버스킹 구경",txt:"풍산마당 쪽에서 기타 소리. 박수 한 번에 동아리 하나가 정해지기도 한다."},
  {do:"talk",n:4,title:"사람 4명과 이야기하기",txt:"전단 대신 대화로. 박람회는 결국 사람 구경이다."},
  {at:()=>G.SU,btn:"가입 원서 내기 / 후원하기",title:"원서 내기",txt:"원서를 내고 동아리방 위치를 받았다. 다음 주 신입 환영회!"}]},
 exam:{name:"중간고사 자리 전쟁",title:"중간고사 생존자",reward:{xp:180,items:["seat","seat"],money:3000},steps:[
  {at:()=>G.LIB,btn:"열람실 빈자리 찾기",title:"중앙도서관 자리 잡기",txt:"빈자리마다 '자리 비움 10:20' 쪽지. 쪽지들이 자리를 지킨다. 겨우 창가 한 자리."},
  {do:"study",n:60,title:"도서관 공부 60분",txt:"형광펜 한 자루를 다 썼다."},
  {talk:"senior",title:"선배에게 시험 경향 묻기",txt:"\"족보는 없어. 교재 연습문제를 다 풀어.\" 가장 정직하고 가장 무서운 조언."},
  {do:"meals",n:1,title:"밥 한 끼 챙겨 먹기",txt:"시험 기간일수록 밥은 거르지 말자. 식판을 싹 비웠다."},
  {at:()=>G.LIB,btn:"시험 보기 (관악 상식 3문제)",quiz:3,title:"시험 보기",txt:"시험지를 내고 나오는 길, 하늘이 유난히 파랗다."}]},
 fest:{name:"축제를 살려라",title:"축제의 기획자",reward:{xp:200,money:10000,items:["cap"]},steps:[
  {at:()=>G.ADMIN,btn:"부스 운영 허가 서류 내기",title:"행정관에서 부스 허가 받기",txt:"서류 세 장, 도장 두 개. 교직원이 '전기 용량' 칸에 밑줄을 그어 준다."},
  {at:area("자하연"),title:"자하연에서 장식 재료 모으기",txt:"연못가에서 리본과 실을 주웠다. 오작교 실뭉치 프로젝트의 후예다."},
  {talk:"club",title:"공연 리허설 봐 주기",txt:"드럼이 반 박자 빠르다. 말해 줄까 말까... 말해 줬다. 고맙단다."},
  {talk:"staff",title:"식당 조리사와 먹거리 상의",txt:"\"떡꼬치는 우리 주방에서 해 볼게요.\" 학식 조리사의 숨은 실력."},
  {at:area("버들골"),title:"버들골 무대에서 축제 즐기기",txt:"조명이 켜지고 첫 곡이 울린다. 오늘 캠퍼스는 모두의 것."}]},
 exam2:{name:"종강을 향한 마지막 스퍼트",title:"종강 요정",reward:{xp:220,items:["glasses"],money:5000},steps:[
  {at:()=>G.LIB,title:"도서관 오픈런",txt:"문 열기 10분 전, 이미 줄이 계단까지."},
  {talk:"grad",title:"조교에게 질문하기",txt:"\"채점 기준은 공지대로예요.\" 조교도 기말이 무섭다."},
  {do:"study",n:90,title:"도서관 공부 90분",txt:"마지막 장까지 넘겼다."},
  {at:area("버들골"),title:"버들골에서 바람 쐬기",txt:"잔디에 누워 3분. 구름이 시험 범위를 덮어 준다."},
  {at:()=>G.LIB,btn:"기말 시험 보기 (관악 상식 3문제)",quiz:3,title:"기말 시험",txt:"마지막 답안을 냈다. 종강이다!"}]},
 vac:{name:"관악의 방학",title:"방학의 여유",reward:{xp:160,items:["starmap"]},steps:[
  {at:gate,title:"텅 빈 정문 앞",txt:"셔틀 줄이 없다. 정문이 낯설게 넓다."},
  {at:bld(/^규장각/),btn:"전시실 둘러보기",title:"규장각 전시 보기",txt:"옛 책장의 냄새. 방학이라 전시실이 조용하다."},
  {at:bld(/^박물관$/),btn:"상설 전시 보기",title:"박물관 상설전",txt:"토기 하나 앞에서 10분을 서 있었다."},
  {at:poi(/^관악산입구 \/ 관악산역$/,"관악산 입구",25),title:"관악산 입구까지 산책",txt:"방학의 관악산은 등산객 차지. 다람쥐도 여유롭다."},
  {at:area("자하연"),title:"자하연 고양이에게 방학 인사",txt:"치즈가 하품을 한다. 개강까지 잘 지내."}]}};
function adapt(sp){if(!sp)return sp;const r=R.role;const L0=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
  if(r==="driver"&&(sp.at||sp.talk||sp.quiz||sp.do==="study"||sp.do==="meals"||sp.do==="talk"))return {...sp,at:null,talk:null,btn:null,quiz:0,do:"roleAct",n:2,title:sp.title+" → "+((window.I18N&&I18N.L)?I18N.L("셔틀 운행으로 대신 (정차 2번)","Substitute with shuttle driving (2 stops)"):"셔틀 운행으로 대신 (정차 2번)")};
  if(r==="cat"||r==="duck"||r==="squirrel"){const nm=r==="duck"?L0("오리","Duck"):r==="squirrel"?L0("다람쥐","Squirrel"):L0("고양이","Cat");
    if(sp.quiz)return {...sp,at:null,btn:null,quiz:0,do:"walk",n:100,title:nm+" "+((window.I18N&&I18N.L)?I18N.L("산책으로 대신 (100m)","Substitute with a walk (100m)"):"산책으로 대신 (100m)")};
    if(sp.talk||sp.do==="study"||sp.do==="meals"||sp.do==="talk")return {...sp,talk:null,do:"walk",n:sp.do==="study"?sp.n*5:250,title:sp.title+" → "+nm+" "+((window.I18N&&I18N.L)?I18N.L("산책으로 대신","walk instead"):"산책으로 대신")};
    if(sp.at){const t=sp.at();if(t&&!t.point)return {...sp,at:()=>doorPt(t),btn:null,title:sp.title+" (문 앞까지)"};}}
  if((r==="hiker"||r==="rider"||r==="visitor")&&sp.do==="study")return {...sp,do:"walk",n:sp.n*5,title:sp.title+" → "+((window.I18N&&I18N.L)?I18N.L("캠퍼스 산책으로 대신","Substitute with campus walk"):"캠퍼스 산책으로 대신")};
  return sp;}
const semChain=()=>L.sem.cur?CHAINS[L.sem.cur]:null;
const semStep=()=>{const c=semChain();return c?adapt(c.steps[L.sem.step]):null;};
const stepTarget=sp=>{if(!sp||!sp.at)return null;try{return sp.at();}catch(_){return null;}};
function semBegin(){const sp=semStep();L.sem.base=sp&&sp.do?sv(sp.do):null;syncQuests();}
function semCheck(){const w=semNow();const occ=w.id+":"+Math.floor(day()/7);if(L.sem.occ===occ)return;L.sem.occ=occ;L.sem.cur=w.id;L.sem.step=0;semBegin();
  const c=CHAINS[w.id];if(!QUIET)A.R.queue.push(()=>{card(`${w.icon} 이벤트 주간: ${w.name}`,`퀘스트 체인, ${c.steps.length}단계`,`<p><b>${E(c.name)}</b></p><p class="note">끝까지 하면 칭호 「${E(c.title)}」와 보상. 노란 화살표나 퀘스트 목록을 따라가세요. 달력은 캐릭터 → 📅.</p>`);G.act("좋아!",G.closeCard,true);G.act("📅 학기 달력",calendarCard);});}
function semAdvance(){const c=semChain(),sp=semStep();if(!c||!sp)return;L.sem.step++;xp(30,"이벤트 주간");A.R.log.push(`${c.name}: ${sp.title}`);
  const last=L.sem.step>=c.steps.length;let html=`<p>${E(sp.txt||"")}</p>`;
  if(last){const id=L.sem.cur,rw=c.reward;L.sem.done[id]=(L.sem.done[id]||0)+1;L.sem.cur=null;
    if(rw.money)G.P.pay+=rw.money;for(const it of rw.items||[])give(it);for(const [k,n] of Object.entries(rw.mats||{}))X._deep.addMat(k,n);xp(rw.xp,"체인 완주");
    if(L.sem.done[id]===1){try{X._story.giveTitle(c.title);}catch(_){}G.badge("sem_"+id,c.name+" 완주");}
    if(Object.keys(L.sem.done).length===3&&!W.bag.includes("semcrown"))give("semcrown");
    G.post("관악당봇",`'${c.name}' 체인을 끝낸 사람이 나왔습니다`);
    html+=`<p><b>체인 완주!</b> ${L.sem.done[id]===1?`칭호 「${E(c.title)}」, `:""}경험치 ${rw.xp}${rw.money?`, 관악페이 ${rw.money.toLocaleString()}원`:""}${(rw.items||[]).length?", "+rw.items.map(i=>E((X._.ITEMS[i]||{n:i}).n)).join(", "):""}</p>`;}
  else html+=`<p class="note">다음: ${E(semStep().title)}</p>`;
  semBegin();return html;}
function semShow(html){card("📅 "+(CHAINS[(semNow()||{}).id]||{name:"이벤트 주간"}).name,"",html);G.act("계속",G.closeCard,true);}

/* ───────── 퀴즈 (사실 카드) ───────── */
function quizPool(){const old=(X._more&&X._more.HIST||[]).map((h,i)=>({id:h.id||("h"+i),...h}));return [...FACTS,...old.filter(h=>!FACTS.some(f=>f.q===h.q))];}
function learn(id){if(id&&!L.facts.includes(id)){L.facts.push(id);G.toast(`관악 사실 카드 +1 (${L.facts.length}/${quizPool().length})`);}}
// Select unseen facts first, then previously learned facts, without repeating a question.
function quizCard(n,title,onDone){const pool=quizPool();const un=shuf(pool.filter(f=>!L.facts.includes(f.id))),known=shuf(pool.filter(f=>L.facts.includes(f.id)));const qs=[...un,...known].filter((f,i,a)=>a.findIndex(x=>x.q===f.q)===i).slice(0,n);
  const owner=L;let i=0,ok=0,finished=false;
  const next=()=>{if(L!==owner||finished)return;if(i>=qs.length){finished=true;onDone&&onDone(ok,qs.length);return;}const f=qs[i],opts=shuf([f.a,...f.w]);
    card(title||"관악 퀴즈",`${i+1}/${qs.length}`,`<p id="lifeQuizQuestion">${E(f.q)}</p>`);
    const current=lifeCardGuard("lifeQuizQuestion");let answered=false;
    opts.forEach((o,k)=>G.act(o,()=>{if(answered||!current())return;answered=true;const right=o===f.a;if(right){ok++;L.quizOk++;learn(f.id);xp(12,"정답");}i++;$("cbody").innerHTML=`<p id="lifeQuizFeedback">${right?"⭕ 정답!":"❌ 아쉽!"} ${E(f.x)}</p>`;$("cacts").innerHTML="";
      const feedback=lifeCardGuard("lifeQuizFeedback");let advanced=false;
      G.act(i<qs.length?"다음 문제":"결과 보기",()=>{if(advanced||!feedback())return;advanced=true;next();},true);},k===0));};
  next();}

/* ───────── 의뢰 게시판 (템플릿 36종) ─────────
   kind: visit(건물), area(장소), night(밤 장소), deliver(사람→건물), cnt(측정값 key가 n만큼 늘기) */
const NOT={visit:["driver","cat","duck","squirrel"],deliver:["driver","cat","duck","squirrel"],night:["driver"],area:["driver"],cnt_talk:["driver","cat","duck","squirrel"],cnt_study:["driver","cat","duck","squirrel","hiker","rider","visitor"],cnt_meals:["driver","cat","duck","squirrel"],cnt_gifts:["cat","driver","duck","squirrel"],cnt_rides:["driver","cat","duck","squirrel"],cnt_catpet:["cat","duck","squirrel"],cnt_dish:["cat","driver","duck","squirrel"],cnt_serve:["student","grad","prof","staff","hiker","driver","cat","duck","squirrel"]};
const randB=()=>{const P=G.P;const pool=G.NAMED.filter(b=>b.inCampus!==false&&b.k!=="other"&&b.label);const far=pool.filter(b=>Math.hypot(b.c[0]-P.x,b.c[1]-P.z)>120&&Math.hypot(b.c[0]-P.x,b.c[1]-P.z)<700);return pk(far.length?far:pool);};
const T=(id,kind,title,ask,o)=>({id,kind,title,ask,...o});
const TPL=[
 T("umbrella","visit","{b}에 두고 온 우산 찾아오기","어제 비 올 때 {b}에 우산을 두고 왔어요. 파란 장우산이에요.",{xp:30,money:3000}),
 T("poster","visit","{b} 게시판에 포스터 붙이기","동아리 공연 포스터예요. {b} 1층 게시판에 붙여 주세요.",{xp:30,money:2000,mats:{paper:1}}),
 T("vending","visit","{b} 자판기 품절 확인","{b} 자판기에 제 최애 음료가 아직 있는지 봐 주세요. 진지합니다.",{xp:25,money:2500}),
 T("printer","visit","{b} 프린터 용지 채우기","{b} 공용 프린터에 종이가 떨어졌대요. 한 묶음 갖다 놔 주세요.",{xp:30,money:3000}),
 T("lostcard","visit","{b} 분실물 함에 지갑 맡기기","길에서 지갑을 주웠어요. {b} 분실물 함이 제일 가까워요.",{xp:35,money:2000,rep:1}),
 T("plant","visit","{b} 로비 화분에 물 주기","방학 전에 {b} 로비 화분 당번을 맡았는데 깜빡했어요...",{xp:25,money:2000,mats:{herb:1}}),
 T("seatcheck","visit","{b} 세미나실 빈자리 확인","오늘 스터디 장소로 {b} 세미나실이 비었는지 봐 주실래요?",{xp:25,money:2500}),
 T("survey_fresh","cnt","새내기 {n}명에게 설문 받기","'새내기 생활 만족도' 설문이에요. 새내기 {n}명만!",{key:"talk_fresh",n:[2,3],xp:35,money:3000}),
 T("survey_grad","cnt","대학원생 {n}명 연구 참여자 모집","실험 참여자를 구해요. 대학원생 {n}명에게 말 걸어 주세요.",{key:"talk_grad",n:[1,2],xp:35,money:4000}),
 T("club_promo","cnt","동아리 회장 {n}명과 연합 공연 의논","연합 공연을 하려고요. 동아리 회장 {n}명과 이야기해 주세요.",{key:"talk_club",n:[1,2],xp:35,mats:{yarn:1}}),
 T("senior_tip","cnt","고학번 {n}명에게 수강 후기 듣기","다음 학기 시간표 짜는 중이에요. 고학번 {n}명 후기 부탁!",{key:"talk_senior",n:[2,2],xp:30,money:3000}),
 T("staff_thanks","cnt","식당 조리사에게 감사 인사","매일 밥 주시는 분들께 고맙다고 전해 주세요.",{key:"talk_staff",n:[1,1],xp:25,rep:2}),
 T("tour_guide","cnt","관광객 {n}명 안내하기","정문에서 길을 묻는 관광객이 많대요. {n}명만 도와주세요.",{key:"talk_tour",n:[1,2],xp:30,money:3000}),
 T("prof_q","cnt","교수님께 질문 대신 하기","수업 끝나고 질문을 못 했어요. 교수님을 만나면 대신 여쭤봐 주세요.",{key:"talk_prof",n:[1,1],xp:35,money:2000}),
 T("hello","cnt","아무나 {n}명과 안부 나누기","오늘의 관악 인싸 챌린지: {n}명에게 인사하기.",{key:"talk",n:[4,6],xp:30,money:2000}),
 T("meal","cnt","학식 {n}끼 먹고 후기 남기기","학식 리뷰 블로그를 써요. {n}끼만 먹어 보고 알려 주세요.",{key:"meals",n:[1,2],xp:25,money:4000}),
 T("study","cnt","도서관 {n}분 공부 인증","스터디 벌금 면제 조건: 도서관 {n}분.",{key:"study",n:[45,90],xp:35,mats:{paper:2}}),
 T("walk","cnt","캠퍼스 {n}m 산책","하루 만 보 챌린지 중이에요. 같이 {n}m 걸어요.",{key:"walk",n:[700,1400],xp:30,money:2000}),
 T("climb","cnt","오르막 {n}m 오르기","공대 언덕 정복 동호회 가입 조건: 오르막 {n}m.",{key:"climb",n:[60,140],xp:40,mats:{herb:1}}),
 T("catpet","cnt","고양이 {n}번 쓰다듬기","고양이 급식 동아리예요. 아이들 컨디션 체크(쓰다듬기) {n}번!",{key:"catpet",n:[2,3],xp:30,mats:{fur:1}}),
 T("mats","cnt","재료 {n}개 모으기","공방 수업 재료가 모자라요. 아무 재료나 {n}개!",{key:"mats",n:[3,5],xp:35,money:3000}),
 T("ride","cnt","셔틀 {n}번 타 보기","셔틀 노선 앱 베타 테스트 중이에요. {n}번 타 주세요.",{key:"rides",n:[1,2],xp:25,money:3000}),
 T("work","cnt","본업 {n}번 해내기","관악당 '오늘도 일하는 사람들' 연재 취재 협조: 본업 {n}번.",{key:"roleAct",n:[2,4],xp:40,money:4000}),
 T("battle","cnt","전투 1번 이기기","보스든 지하 실험실이든, 이긴 무용담을 들려주세요.",{key:"wins",n:[1,1],xp:45,money:3000}),
 T("wildpatrol","cnt","관악 몬스터 겨루기 {n}승","탐험 동아리의 가상 몬스터 관찰 일지예요. 캠퍼스를 돌아다니며 몬스터 겨루기에서 {n}번 이겨 주세요.",{key:"wildWins",n:[1,2],xp:40,money:3000}),
 T("quiz","cnt","관악 퀴즈 {n}개 맞히기","교양 수업 발표 준비 중이에요. 관악 상식 {n}개만!",{key:"quiz",n:[1,2],xp:30,money:2000}),
 T("jaha","area","자하연 연못 사진 찍기","학보 표지 사진이 필요해요. 자하연 연못 한 장!",{area:"자하연",xp:30,money:3000}),
 T("budle","area","버들골 잔디 상태 보고","주말 동아리 행사 전에 버들골 잔디가 괜찮은지 봐 주세요.",{area:"버들골",xp:30,money:3000}),
 T("gatepic","area","정문 '샤' 인증샷 대행","부모님이 정문 사진을 보고 싶어 하세요. 대신 찍어 주실래요?",{area:"정문",xp:25,money:3000}),
 T("hikein","area","관악산 입구 안내판 확인","산악부 공지: 관악산 입구 안내판의 등산로 통제 여부 확인 부탁.",{area:"관악산 입구",xp:40,mats:{herb:2}}),
 T("nightlib","night","밤 10시 넘어 도서관 불빛 확인","'중도 불은 언제 꺼지나' 내기를 했어요. 밤 10시 넘어 가 봐 주세요.",{area:"도서관",xp:40,money:4000}),
 T("nightgate","night","밤 정문 조명 사진","밤에 빛나는 정문 사진이 필요해요. 밤 10시 넘어서!",{area:"정문",xp:40,money:4000}),
 T("note","deliver","고학번의 노트를 {b}에 전달","고학번에게 노트를 받아 {b}에 갖다 주세요.",{arch:"senior",xp:45,money:4000}),
 T("lunchbox","deliver","조리사의 도시락을 {b}에 배달","식당 조리사가 {b}에서 점심을 놓친 분께 도시락을 보낸대요.",{arch:"staff",xp:45,money:3000,items:["riceball"]}),
 T("report","deliver","대학원생의 보고서를 {b}에 제출","대학원생이 마감에 쫓겨요. 보고서를 받아 {b}에 내 주세요.",{arch:"grad",xp:45,money:5000}),
 T("routecheck","relay",I18N.L("{b} 길 안내 점검","Check directions to {b}"),I18N.L("탐험 동아리에서 안내도를 확인해요. 고학번에게 점검표를 받아 {b}에 들른 뒤 고학번에게 결과를 알려 주세요.","The exploration club is checking its map. Collect a checklist from a senior, visit {b}, then report back to a senior."),{arch:"senior",xp:55,money:4000}),
 T("gift","cnt","누군가에게 선물하기","관악 친절 캠페인: 오늘 한 명에게 작은 선물을.",{key:"gifts",n:[1,1],xp:30,money:2000}),
 T("dish","cnt","학식 도감 새 메뉴 {n}개","학식 지도 앱에 넣을 메뉴를 모아요. 새 메뉴 {n}개!",{key:"dish",n:[1,2],xp:35,money:3000}),
 T("serve","cnt","배식 {n}명 해내기","(조리사 전용) 영양사 선생님 부탁: 오늘 {n}명 배식!",{key:"serve",n:[10,16],xp:40,money:5000})];
const tplOk=t=>{const k=t.kind==="cnt"?"cnt_"+t.key.replace(/_.*/,""):t.kind==="relay"?"deliver":t.kind;return !(NOT[k]||[]).includes(R.role)&&!(t.key==="serve"&&R.role!=="cook");};
const areaT=n=>n==="정문"?gate():n==="관악산 입구"?poi(/^관악산입구 \/ 관악산역$/,"관악산 입구",25)():n==="도서관"?(G.LIB?doorPt(G.LIB):null):area(n)();
const CLIENTS=["관악당 익명","동아리 연합회","학생회관 게시판","고학번 선배","대학원 총학생회","생협","관악 산악부","학보사"];
function mkReq(weekly){const pool=TPL.filter(tplOk);const t=pk(pool);const r={uid:++L.board.seq,tpl:t.id,kind:t.kind,weekly:!!weekly,client:pk(CLIENTS),done:false,phase:0};
  const mul=weekly?3:1;
  if(t.kind==="visit"||t.kind==="deliver"||t.kind==="relay"){const b=randB();r.b=b.i;r.bl=bn(b);}
  if(t.kind==="cnt"){r.key=t.key;const [a,b]=t.n;r.n=Math.round((a+Math.floor(rr()*(b-a+1)))*mul);if(t.key==="walk")r.n=Math.round(r.n/50)*50;}
  if(t.area)r.area=t.area;if(t.arch)r.arch=t.arch;
  const fill=s=>s.replace("{b}",r.bl||"").replace("{n}",r.n);r.title=(weekly?"⭐ ":"")+fill(t.title);r.ask=fill(t.ask);
  r.rw={xp:t.xp*mul,money:(t.money||0)*mul,mats:t.mats||null,items:t.items||null,rep:t.rep||0,coin:weekly?3:1};return r;}
function boardRefresh(force){const B=L.board,d=day(),w=Math.floor(d/7);let ch=false;
  if(B.day!==d||force){B.day=d;B.offers=[mkReq(),mkReq(),mkReq()];ch=true;}
  if(B.week!==w||force){B.week=w;B.weekly=[mkReq(true),mkReq(true)];ch=true;}
  if(ch&&R.started&&!force)G.toast("📌 의뢰 게시판에 새 의뢰가 올라왔어요");}
// Resolve the closest currently visible NPC, not the first NPC in spawn order.
function nearestRequestNpc(arch){const P=G.P;let best=null,d=Infinity;
  for(const n of G.npcs){if(!n.vis||n.arch!==arch||!Number.isFinite(n.x)||!Number.isFinite(n.z))continue;const dx=n.x-P.x,dz=n.z-P.z,dd=dx*dx+dz*dz;if(dd<d){best=n;d=dd;}}return best;}
function reqTarget(r){if(r.kind==="visit"||((r.kind==="deliver"||r.kind==="relay")&&r.phase===1))return G.B[r.b]||null;if(r.kind==="area"||r.kind==="night")return areaT(r.area);
  if((r.kind==="deliver"&&r.phase===0)||(r.kind==="relay"&&(r.phase===0||r.phase===2)))return {get c(){const n=nearestRequestNpc(r.arch);return n?[n.x,n.z]:[G.P.x,G.P.z];},get top(){const n=nearestRequestNpc(r.arch);return n?G.hAt(n.x,n.z)-8:-999;},label:archL(r.arch)};return null;}
function relayActive(r,phase){return !!r&&r.kind==="relay"&&!r.done&&r.phase===phase&&L.board.active.includes(r);}
function relayNpc(r,t,phase){if(!relayActive(r,phase)||!t||t.arch!==r.arch)return false;
  if(phase===0){r.phase=1;syncQuests();G.toast(I18N.L("점검표를 받았어요. 안내된 건물에 들러 주세요.","Checklist collected. Visit the indicated building."));}
  else if(phase===2)reqDone(r);else return false;return true;}
function relayVisit(r,b){if(!b||!relayActive(r,1)||G.B[r.b]!==b)return false;r.phase=2;syncQuests();G.toast(I18N.L("건물 점검 완료! 고학번에게 결과를 알려 주세요.","Building checked! Report back to a senior."));return true;}
function relayQuestTitle(r){const t=r.phase===0?I18N.L("📌 {s} (점검표 받기)","📌 {s} (Collect checklist)"):r.phase===1?I18N.L("📌 {s} (건물 점검)","📌 {s} (Inspect building)"):I18N.L("📌 {s} (결과 전달)","📌 {s} (Report findings)");return t.replace("{s}",()=>r.title);}
function reqProg(r){if(r.done)return 1;if(r.kind==="cnt")return cl((sv(r.key)-r.base)/r.n,0,1);if(r.kind==="deliver")return r.phase*0.5;if(r.kind==="relay")return cl(r.phase/3,0,1);return 0;}
function accept(r){boardRefresh();const B=L.board;if(!r||r.done||B.active.some(x=>x.uid===r.uid)||(!B.offers.includes(r)&&!B.weekly.includes(r)))return false;if(B.active.filter(x=>!x.done).length>=4){G.toast("진행 중인 의뢰는 최대 4개");return false;}
  B.offers=B.offers.filter(x=>x!==r);B.weekly=B.weekly.filter(x=>x!==r);if(r.kind==="cnt")r.base=sv(r.key);B.active.push(r);syncQuests();G.toast("의뢰 수락: "+r.title);return true;}
function reqDone(r){const B=L.board;if(!r||r.done||!B.active.includes(r)||(r.kind==="relay"&&r.phase!==2))return;r.done=true;const rw=r.rw,P=G.P;if(rw.money)P.pay+=rw.money;if(rw.rep)P.rep+=rw.rep;for(const [k,n] of Object.entries(rw.mats||{}))X._deep.addMat(k,n);for(const it of rw.items||[])give(it);
  B.coin+=rw.coin;B.doneN++;xp(rw.xp,"의뢰");if(B.lastDay!==day()){B.streak=B.lastDay===day()-1?B.streak+1:1;B.lastDay=day();if(B.streak>1&&B.streak%3===0){B.coin+=2;G.toast(`의뢰 연속 ${B.streak}일! 관악 코인 +2`);}}
  G.toast(`의뢰 완료: ${r.title}, 경험치 ${rw.xp}${rw.money?", "+rw.money.toLocaleString()+"원":""}, 코인 +${rw.coin}`);try{window.__audio&&__audio.play("badge");}catch(_){}
  B.active=B.active.filter(x=>!x.done);syncQuests();}
const SHOP=[["americano",1],["kimbap",1],["seat",2],["riceball",1],["dosirak",2],["hoodie",6],["sneakers",6],["catbell",8],["armband",12]];
// A replaced/closed card or restored character state must not retain live actions.
function lifeCardGuard(id){const marker=$(id),owner=L;return ()=>!!marker&&L===owner&&!!$("card")&&!$("card").hidden&&$(id)===marker;}
// A cancelled request leaves the board without granting rewards or reopening an expired offer.
function abandonRequest(r){const B=L.board;if(!r||r.done||!B.active.includes(r))return false;
  B.active=B.active.filter(x=>x!==r);syncQuests();G.toast(I18N.L("의뢰를 포기했어요. 보상은 지급되지 않아요.","Request abandoned. No reward was granted."));return true;}
function confirmAbandon(r){if(!r||r.done||!L.board.active.includes(r))return;
  card(I18N.L("의뢰 포기","Abandon request"),r.title,`<p id="lifeDropMarker">${E(I18N.L("진행 상황을 잃고 보상을 받지 못합니다. 이 의뢰는 다시 수락할 수 없어요.","Progress will be lost and no reward granted. This request cannot be accepted again."))}</p>`);
  const current=lifeCardGuard("lifeDropMarker");
  G.act(I18N.L("의뢰 포기 확정","Confirm abandonment"),()=>{if(!current())return;abandonRequest(r);boardCard();},true);
  G.act(I18N.L("계속 진행","Keep request"),()=>{if(current())boardCard();},true);}
function boardCard(){boardRefresh();const B=L.board;const back=boardCard;
  const row=(r,act)=>`<div class="doc" style="margin:4px 0"><h4>${E(r.title)}</h4><div style="display:block"><small>${E(r.client)}: "${E(r.ask)}"</small></div><div><small class="note">보상: 경험치 ${r.rw.xp}${r.rw.money?`, ${r.rw.money.toLocaleString()}원`:""}${r.rw.mats?", 재료":""}${r.rw.items?", 아이템":""}, 코인 ${r.rw.coin}</small>${act?`<button type="button" data-acc="${r.uid}">수락</button>`:`<small><b>${Math.round(reqProg(r)*100)}%</b></small> <button type="button" data-drop="${r.uid}">${E(I18N.L("포기","Abandon"))}</button>`}</div></div>`;
  card("📌 의뢰 게시판",`관악 코인 ${B.coin}, 완료 ${B.doneN}건, 연속 ${B.streak}일, 오늘 ${G.dateOf(day())}`,
   `${B.active.length?`<h4 style="margin:4px 0">진행 중</h4>${B.active.map(r=>row(r,false)).join("")}`:""}<h4 style="margin:6px 0 2px">오늘의 의뢰</h4>${B.offers.map(r=>row(r,true)).join("")||'<p class="note">오늘 의뢰는 다 받았어요. 내일 새로 올라와요.</p>'}
    <h4 style="margin:6px 0 2px">이번 주 특별 의뢰</h4>${B.weekly.map(r=>row(r,true)).join("")||'<p class="note">다음 주에 새로 올라와요.</p>'}<p class="note" id="lifeBoardMarker">완료하면 자동으로 보상을 받아요. 사흘 연속 완료마다 코인 보너스.</p>`);
  const current=lifeCardGuard("lifeBoardMarker");
  document.querySelectorAll("#cbody [data-acc]").forEach(b=>b.onclick=()=>{if(!current())return;const r=[...B.offers,...B.weekly].find(x=>x.uid===+b.dataset.acc);if(r)accept(r);back();});
  document.querySelectorAll("#cbody [data-drop]").forEach(b=>b.onclick=()=>{if(!current())return;const r=B.active.find(x=>x.uid===+b.dataset.drop);if(r)confirmAbandon(r);});
  G.act("🪙 코인 상점",()=>{if(current())coinShop();});G.act("닫기",()=>{if(current())G.closeCard();},true);}
function coinShop(){const B=L.board;card("🪙 관악 코인 상점",`코인 ${B.coin}`,`<div class="perks" id="coinGrid"></div>`);
  const current=lifeCardGuard("coinGrid");
  for(const [id,c] of SHOP){const it=X._.ITEMS[id];if(!it)continue;const b=document.createElement("button");b.type="button";b.disabled=B.coin<c;b.innerHTML=`<b>${E(it.n)}</b>, 🪙${c}<br><small>${E(it.d)}</small>`;b.onclick=()=>{if(!current()||B.coin<c)return;B.coin-=c;give(id);G.toast("교환: "+it.n);coinShop();};$("coinGrid").appendChild(b);}
  G.act("게시판으로",()=>{if(current())boardCard();},true);}

/* ───────── 공동체 꾸러미 (수집 납품) ───────── */
const BUNDLES=[
 {id:"morning",n:"아침 꾸러미",need:{bean:3,paper:2},cnt:{meals:3},rw:{items:["tumbler"],money:5000},d:"천원의 아침을 지키는 사람들에게"},
 {id:"mountain",n:"관악산 꾸러미",need:{herb:4,yarn:1},rw:{items:["boots"],money:3000},d:"산악부 구조함 비품"},
 {id:"eng",n:"공대 꾸러미",need:{wire:3,chip:2},rw:{items:["glasses"],money:3000},d:"301동 메이커 공방 기부"},
 {id:"cats",n:"고양이 꾸러미",need:{fur:3,herb:1},cnt:{catpet:3},rw:{items:["catbell"]},d:"고양이 급식 동아리 겨울집"},
 {id:"library",n:"도서관 꾸러미",need:{paper:5},cnt:{study:60},rw:{items:["seat","seat","oldbook"]},d:"열람실 공용 필기구함"},
 {id:"kitchen",n:"학식 꾸러미",need:{bean:2},cnt:{dish:5},rw:{items:["apron","dosirak"]},d:"학생회관 주방 응원"}];
const bundleOk=b=>Object.entries(b.need).every(([k,n])=>(D.mat[k]||0)>=n)&&Object.entries(b.cnt||{}).every(([k,n])=>sv(k)>=n);
function bundleCard(){const MATS=X._deep.MATS;card("🧺 공동체 꾸러미",`${L.bundles.length}/${BUNDLES.length} 완성, 학생회관 게시판`,`<p class="note">재료를 모아 납품하면 캠퍼스가 조금 좋아지고 보상을 받아요. 모두 채우면 칭호 「관악 공동체의 영웅」.</p><div class="perks" id="bunGrid"></div>`);
  const current=lifeCardGuard("bunGrid");
  for(const b of BUNDLES){const done=L.bundles.includes(b.id);const bt=document.createElement("button");bt.type="button";bt.disabled=done||!bundleOk(b);
    const need=[...Object.entries(b.need).map(([k,n])=>`${MATS[k]} ${Math.min(D.mat[k]||0,n)}/${n}`),...Object.entries(b.cnt||{}).map(([k,n])=>`${{meals:"학식",catpet:"고양이 쓰다듬기",study:"공부(분)",dish:"학식 도감"}[k]} ${Math.min(sv(k),n)}/${n}`)].join(", ");
    bt.innerHTML=`<b>${done?"✅ ":""}${E(b.n)}</b>, ${E(need)}<br><small>${E(b.d)}, 보상 ${E((b.rw.items||[]).map(i=>(X._.ITEMS[i]||{n:i}).n).join(", "))}${b.rw.money?", "+b.rw.money.toLocaleString()+"원":""}</small>`;
    bt.onclick=()=>{if(!current()||L.bundles.includes(b.id)||!bundleOk(b))return;for(const [k,n] of Object.entries(b.need))D.mat[k]-=n;L.bundles.push(b.id);for(const it of b.rw.items||[])give(it);if(b.rw.money)G.P.pay+=b.rw.money;xp(60,"꾸러미");G.toast("꾸러미 완성: "+b.n);
      if(L.bundles.length===BUNDLES.length){try{X._story.giveTitle("관악 공동체의 영웅");}catch(_){}G.post("관악당봇","누군가 공동체 꾸러미를 모두 채웠습니다. 캠퍼스가 반짝인다");}bundleCard();};$("bunGrid").appendChild(bt);}
  G.act("닫기",()=>{if(current())G.closeCard();},true);}

/* ───────── 도감 ───────── */
function dexCard(tab){tab=tab||"dish";const pool=quizPool();const tabs={dish:"🍱 학식",facts:"📖 사실",links:"🤝 인연",friends:"💗 관계",weeks:"📅 주간"};
  let body="";
  if(tab==="dish"){const all=[...ALL_MENU,...Object.values(COMBO).map(c=>c[0])];body=`<p class="note">학식을 먹거나(모든 역할), 배식하거나, 신메뉴를 개발하면 채워져요. ${L.dish.length}/${all.length}</p><div class="roles">${all.map(n=>`<div class="doc">${L.dish.includes(n)?"🍱 "+E(n):"❔ ???"}</div>`).join("")}</div>`;}
  if(tab==="facts")body=`<p class="note">관악 퀴즈를 맞히면 카드가 열려요. ${L.facts.length}/${pool.length}</p><ul>${pool.map(f=>L.facts.includes(f.id)?`<li><b>${E(f.a)}</b>, <small>${E(f.x)}</small></li>`:`<li class="note">🔒 ${E(f.q)}</li>`).join("")}</ul>`;
  if(tab==="links")body=`<p class="note">다른 역할과 얽히는 사건. 역할을 바꿔 가며 모아 보세요. ${Object.keys(L.links).length}/${Object.keys(LINKS).length}</p><ul>${Object.entries(LINKS).map(([k,v])=>L.links[k]?`<li><b>${E(v.n)}</b> ×${L.links[k]}, <small>${E(v.d)}</small></li>`:`<li class="note">🔒 ???, ${E(v.d)}</li>`).join("")}</ul>`;
  if(tab==="friends"){const L2=G.npcs.filter(n=>L.fr[npcKey(n)]).sort((a,b)=>frOf(b).p-frOf(a).p).slice(0,14);body=`<p class="note">말을 걸면 하루 한 번 우정 +10, 선물로 크게 오릅니다. 하트 3, 6에서 이야기, 8에서 선물.</p>${L2.length?`<ul>${L2.map(n=>`<li>${E(n.name)} (${E(archL(n.arch))}) ${heartStr(n)}${isBday(n)?" 🎂":""}</li>`).join("")}</ul>`:'<p>아직 친해진 사람이 없어요.</p>'}`;}
  if(tab==="weeks")body=`<ul>${SEM.map(s=>`<li>${s.icon} <b>${E(s.name)}</b>, ${E(CHAINS[s.id].name)} ${L.sem.done[s.id]?`✅ ×${L.sem.done[s.id]} 「${E(CHAINS[s.id].title)}」`:"⬜"}</li>`).join("")}</ul>`;
  card("📚 관악 도감",tabs[tab],body);for(const k in tabs)if(k!==tab)G.act(tabs[k],()=>dexCard(k));G.act("닫기",G.closeCard,true);}
function calendarCard(){const now=semNow(),wk=Math.floor(day()/7);let me=null;try{me=window.Mind&&window.Mind.eventToday&&window.Mind.eventToday();}catch(_){}
  const c=semChain(),sp=semStep();const bd=G.npcs.filter(n=>isBday(n)&&n.met).slice(0,4);
  card("📅 학기 달력",`${G.dateOf(day())}, ${wk+1}주차, 지금: ${now.icon} ${now.name}`,
   `<p class="note">이벤트 주간마다 퀘스트 체인이 열려요.${me?` 캠퍼스 소식: <b>${E(me.name)}</b>, ${E(me.desc||"")}`:" (게임 7일마다 다음 주간으로 넘어가요)"}</p>
    <ol>${SEM.map((s,i)=>`<li${s.id===now.id?' style="color:var(--amber)"':""}>${s.icon} ${E(s.name)}, ${E(CHAINS[s.id].name)} ${L.sem.done[s.id]?"✅":""}</li>`).join("")}</ol>
    ${c&&sp?`<p>진행 중: <b>${E(c.name)}</b> ${L.sem.step+1}/${c.steps.length}, ${E(sp.title)}${sp.do?` (${Math.max(0,sv(sp.do)-(L.sem.base||0))}/${sp.n})`:""}</p>`:`<p class="note">이번 주 체인은 ${L.sem.done[now.id]?"완주했어요!":"아직 시작 전이에요."}</p>`}
    ${bd.length?`<p>🎂 오늘 생일: ${bd.map(n=>E(n.name)).join(", ")} (선물 두 배)</p>`:""}`);
  G.act("📌 의뢰",boardCard);G.act("📚 도감",()=>dexCard("weeks"));G.act("닫기",G.closeCard,true);}
function lifeHub(){card("🌿 관악 생활","의뢰, 달력, 도감, 꾸러미",`<p>코인 ${L.board.coin}, 의뢰 ${L.board.doneN}건, 학식 도감 ${L.dish.length}, 사실 카드 ${L.facts.length}, 인연 ${Object.keys(L.links).length}/${Object.keys(LINKS).length}, 꾸러미 ${L.bundles.length}/${BUNDLES.length}</p>`);
  G.act("📌 의뢰 게시판",boardCard,true);G.act("📅 학기 달력",calendarCard);G.act("📚 도감",()=>dexCard());G.act("🧺 꾸러미",bundleCard);if(R.role==="cook")G.act("📒 단골 수첩",regCard);G.act("닫기",G.closeCard);}

/* ───────── 식당 조리사 ───────── */
const SIZES=["적게","보통","많이"],EXTRAS=["없음","김치 더","계란후라이"];
function prefOf(n){const a=n.arch,h=n.id*13;const size=a==="grad"?2:a==="prof"?0:a==="senior"?(h%2?2:1):1;const extra=a==="prof"?1:a==="fresh"?2:h%3;return {size,extra};}
const rushKey=meal=>day()+":"+meal;
function todayMenu(meal){const L0=MENU[meal];const o=day()*3;const m=[L0[o%L0.length],L0[(o+1)%L0.length],L0[(o+2)%L0.length]];return [...new Set(m)];}
function lineFor(b,N){const inB=G.npcs.filter(n=>n.loc===b&&n.arch!=="staff");const others=shuf(G.npcs.filter(n=>n.arch!=="staff"&&n.arch!=="tour"&&!inB.includes(n)));const L0=[...shuf(inB),...others].slice(0,N);
  if(!L0.some(n=>n.arch==="prof")){const pr=G.npcs.find(n=>n.arch==="prof");if(pr&&L0.length>3)L0[2+Math.floor(rr()*(L0.length-2))]=pr;}return L0;}
function rush(b,opt){opt=opt||{};const meal=opt.meal||mealNow()||"점심";const C=L.cook;if(C.rushDone.includes(rushKey(meal))&&!opt.force){G.toast("이번 끼니 배식은 끝났어요");return null;}
  if(L._rush?.active?.()){G.toast("진행 중인 배식을 먼저 마쳐 주세요");return null;}
  C.rushDone.push(rushKey(meal));C.rushDone=C.rushDone.slice(-12);
  const menu=todayMenu(meal);const sp=C.special;if(sp)menu.push(sp);const N=(meal==="아침"?6:8)+(sp?2:0);const line=lineFor(b,N);while(line.length<N)line.push({id:900+line.length,name:pk(["익명의 새내기","급한 고학번","배고픈 대학원생"]),arch:pk(["fresh","senior","grad"]),fake:true});
  const kitchenSk=(D.skills.kitchen||0)?2:0;const st={i:0,ok:0,miss:0,combo:0,maxC:0,tips:0,line,menu,meal,b,sel:[null,null,null],t0:0,lim:0};
  const order=n=>{const reg=C.regs[npcKey(n)];const p=prefOf(n);let main=menu[(n.id+day())%menu.length];if(sp&&rr()<0.45)main=sp;return {main,size:p.size,extra:p.extra,reg:!!reg&&rr()<0.6};};
  const owner=L;let timer=null,phase="start",guard=()=>true,finished=false;
  const active=()=>L===owner&&owner._rush===st&&!finished;
  const live=()=>active()&&guard();
  const stop=()=>{if(timer!==null){clearInterval(timer);if(owner._tm===timer)owner._tm=null;timer=null;}};
  const finish=()=>{if(!live()||phase!=="feedback"||st.i<N)return;finished=true;stop();C.rush++;C.prep=0;C.lastRush={ok:st.ok,n:N,maxC:st.maxC,day:day(),meal};if(st.ok===N){C.perfect++;}
    const acc=st.ok/N;const grade=acc>=1?"S":acc>=0.85?"A":acc>=0.65?"B":"C";const gx=st.ok*6+st.maxC*3+(grade==="S"?30:0);xp(gx,"배식");G.P.pay+=st.tips;A.st(-10);G.skipMinutes(40);
    if(sp&&acc>=0.65){C.special=null;}
    if(st.line.some(n=>n.arch==="prof"&&!n.fake))link("rushprof");
    G.post("익명",pk([`오늘 ${bn(b)} ${meal} 배식 엄청 빨랐다`,`${bn(b)} ${meal} 줄이 금방 줄었음. 조리사님 무슨 일`,`${bn(b)} ${meal}에 ${sp||menu[0]} 맛있었다`]));
    card(`🍱 ${meal} 배식 끝, 등급 ${grade}`,bn(b),`<p>배식 ${N}명, 정확 ${st.ok}명, 최고 콤보 ${st.maxC}, 팁 ${st.tips.toLocaleString()}원, 경험치 ${gx}</p><p id="rushResult">남은 반찬은 어떻게 할까요?</p>`);
    const resultGuard=lifeCardGuard("rushResult");let claimed=false;
    const claim=fn=>()=>{if(claimed||!resultGuard())return;claimed=true;fn();};
    G.act("푸드뱅크에 기부 (인맥 +2)",claim(()=>{G.P.rep+=2;xp(10);G.toast("지역 푸드뱅크로 보냈다");G.renderBuildingCard(b);}),true);
    G.act("고양이 급식소 채우기",claim(()=>{for(const c of G.CATS)c.aff++;link("leftcat");X._deep.addMat("fur");G.toast("고양이들이 줄을 섰다. 고양이 털 주움");G.renderBuildingCard(b);}));
    G.act("직원 식사 (체력 +30)",claim(()=>{A.st(30);if(rr()<0.5)give("riceball");G.toast("배식 끝의 밥이 제일 맛있다");G.renderBuildingCard(b);}));
    A.renderUI();return st;};
  const serve=(sel,timeout)=>{if(!live()||phase!=="order")return;phase="feedback";stop();const n=st.line[st.i];const o=st.ord;const right=!timeout&&sel[0]===o.main&&sel[1]===o.size&&sel[2]===o.extra;C.tot++;C.serve++;
    let msg;if(right){st.ok++;C.ok++;st.combo++;st.maxC=Math.max(st.maxC,st.combo);const left=st.lim?Math.max(0,1-(performance.now()-st.t0)/1000/st.lim):0.5;const tip=Math.round(left*8)*100+(st.combo>=3?200:0);st.tips+=tip;
      msg=`⭕ ${pk(["감사합니다!","잘 먹겠습니다!","딱 원하던 거예요!","역시 학관!"])}${tip?` 팁 ${tip}원`:""}${st.combo>=3?`, 콤보 ${st.combo}`:""}`;
      if(!n.fake){n.rel=(n.rel||0)+1;n.met=true;addFr(n,8);const k=npcKey(n);C.seen[k]=(C.seen[k]||0)+1;if(C.seen[k]>=2&&!C.regs[k]){C.regs[k]={name:n.name,arch:n.arch};msg+=`, 📒 단골 등록: ${n.name}`;}}}
    else{st.miss++;st.combo=0;msg=timeout?"⌛ 너무 오래 걸려서 손님이 다른 줄로 갔다.":`❌ "${pk(["어... 이거 제가 시킨 거 아닌데요.","저 계란 안 먹어요...","밥 많이 달라고 했는데!"])}"`;}
    st.i++;$("cbody").innerHTML=`<p id="rushFeedback">${E(msg)}</p>`;$("cacts").innerHTML="";guard=lifeCardGuard("rushFeedback");const current=guard;
    const advance=()=>{if(current())(st.i>=N?finish:next)();};G.act(st.i>=N?"배식 마치기":"다음 손님",advance,true);if(opt.auto)advance();};
  const next=()=>{if(!live()||(phase!=="start"&&phase!=="feedback")||st.i>=N)return;phase="order";const n=st.line[st.i];const o=order(n);st.ord=o;st.sel=[null,null,null];
    const say=o.reg?"늘 먹던 걸로요!":`${o.main}, 밥 ${SIZES[o.size]}${o.extra?`, ${EXTRAS[o.extra]}`:""} 주세요.`;
    const prof=n.arch==="prof"?" <small class=\"note\">(교수님도 식판을 들고 줄을 서셨다)</small>":"";
    const regTip=o.reg?`<details><summary class="note">📒 단골 수첩 보기</summary><p class="note">${E(n.name)}: 밥 ${SIZES[o.size]}, ${EXTRAS[o.extra]}</p></details>`:"";
    const grp=(lab,arr,k)=>`<div style="margin:4px 0"><small class="note">${lab}</small><div class="btns" style="display:flex;flex-wrap:wrap;gap:4px">${arr.map((v,i)=>`<button type="button" data-g="${k}" data-v="${E(k===0?v:i)}">${E(v)}</button>`).join("")}</div></div>`;
    card(`🍱 ${meal} 배식 러시 ${st.i+1}/${N}`,`${bn(b)}, 정확 ${st.ok}, 콤보 ${st.combo}${sp?", 특식 "+sp:""}`,
      `<p><b>${E(n.name)}</b> (${E(archL(n.arch))}): "${E(say)}"${prof}</p>${regTip}<div class="bar"><i id="rushBar" style="width:100%;background:var(--amber)"></i></div>${grp("메뉴",menu,0)}${grp("밥 양",SIZES,1)}${grp("추가",EXTRAS,2)}`);
    guard=lifeCardGuard("rushBar");const current=guard;
    document.querySelectorAll("#cbody [data-g]").forEach(bt=>bt.onclick=()=>{if(!active()||!current()||phase!=="order")return;const g=+bt.dataset.g;st.sel[g]=g===0?bt.dataset.v:+bt.dataset.v;document.querySelectorAll(`#cbody [data-g="${g}"]`).forEach(x=>x.className=x===bt?"pri":"");});
    G.act("내보내기 ▶",()=>{if(current())serve(st.sel);},true);G.act("러시 중단",()=>{if(!active()||!current()||phase!=="order")return;stop();phase="feedback";st.i=N;finish();});
    st.lim=QUIET||opt.auto?0:Math.max(6,11+C.prep*2+kitchenSk-Math.min(4,st.i*0.4));st.t0=performance.now();
    if(st.lim){const handle=setInterval(()=>{if(!active()||!current()||phase!=="order"){clearInterval(handle);if(owner._tm===handle)owner._tm=null;if(timer===handle)timer=null;return;}const bar=$("rushBar");const f=1-(performance.now()-st.t0)/1000/st.lim;bar.style.width=Math.max(0,f*100)+"%";if(f<=0)serve(st.sel,true);},100);timer=handle;owner._tm=handle;}
    if(opt.auto){const right=opt.auto==="perfect"||rr()<0.7;serve(right?[o.main,o.size,o.extra]:[o.main,(o.size+1)%3,o.extra]);}};
  st.api={serve,next,st,finish};st.active=live;L._rush=st;next();return st;}
function prepCard(b){const C=L.cook;if(C.prep>=3){G.toast("손질해 둔 재료가 충분해요");return;}G.skipMinutes(30);C.prep++;A.st(-4);xp(8,"손질");X._deep.addMat(pk(["bean","herb"]));G.toast(`재료 손질 ${C.prep}/3, 다음 배식 제한 시간 +2초`);G.renderBuildingCard(b);}
function devCard(b){const sel=new Set(),role=R.role;const owner=L;
  const draw=()=>{if(L!==owner||R.role!==role)return;const known=Object.entries(COMBO).filter(([,c])=>L.cook.menus.includes(c[0]));
    const undiscovered=Object.entries(COMBO).filter(([,c])=>!L.cook.menus.includes(c[0]));
    const hint=undiscovered.length&&undiscovered[day()%undiscovered.length][0].split("+")[0];
    card("🧪 신메뉴 개발","재료 두 가지를 고르세요 (재료비 3,000원, 1시간)",`<div class="roles" id="ingGrid"></div><p class="note">개발한 메뉴는 다음 배식의 '오늘의 특식'이 되고 학식 도감에 올라가요. 개발 ${known.length}/${Object.keys(COMBO).length}</p><p class="note">${hint?E(I18N.L("오늘의 힌트: {s}로 아직 모르는 요리를 만들 수 있어요.","Today's hint: try a new recipe with {s}.").replace("{s}",()=>hint)):E(I18N.L("모든 조리법을 발견했어요!","All recipes discovered!"))}</p><div id="lifeRecipeBook"></div>`);
    const current=lifeCardGuard("ingGrid"),valid=()=>current()&&R.role===role;let submitted=false;
    for(const g of ING){const bt=document.createElement("button");bt.type="button";bt.textContent=(sel.has(g)?"✅ ":"")+g;bt.onclick=()=>{if(!valid()||submitted)return;if(sel.has(g))sel.delete(g);else if(sel.size<2)sel.add(g);draw();};$("ingGrid").appendChild(bt);}
    for(const [key,c] of known){const bt=document.createElement("button");bt.type="button";bt.textContent=c[0]+" ("+key.replace("+"," + ")+")";bt.onclick=()=>{if(!valid()||submitted)return;sel.clear();for(const g of key.split("+"))sel.add(g);draw();};$("lifeRecipeBook").appendChild(bt);}
    const go=G.act("조리해 보기",()=>{if(!valid()||submitted||sel.size!==2)return;if(G.P.pay<Cheat.need(3000)){G.toast("관악페이가 모자라요");return;}submitted=true;develop([...sel],b);},true);go.disabled=sel.size!==2;G.act("닫기",()=>{if(valid())G.renderBuildingCard(b);});};draw();}
function develop(two,b){const P=G.P;if(!Array.isArray(two)||two.length!==2||new Set(two).size!==2||two.some(g=>!ING.includes(g)))return null;if(P.pay<Cheat.need(3000)){G.toast("관악페이가 모자라요");return null;}P.pay-=3000;G.skipMinutes(60);A.st(-6);
  const k=two.slice().sort().join("+");const c=COMBO[k];let html;
  if(c){const isNew=!L.cook.menus.includes(c[0]);if(isNew){L.cook.menus.push(c[0]);xp(40,"신메뉴");}addDish(c[0],"개발");L.cook.special=c[0];html=`<p>🍽️ <b>${E(c[0])}</b>${isNew?" (새 메뉴!)":""}</p><p>${E(c[1])}</p><p class="note">다음 배식의 오늘의 특식으로 올라가요. 손님 +2명, 특식을 시키는 손님이 많아져요.</p>`;
    if(L.cook.menus.length===Object.keys(COMBO).length)G.badge("allmenu","학식 메뉴 전부 개발");}
  else{xp(5);html=`<p>${E(two.join("과 "))}... 실험작이 나왔다. 동료 조리사가 "음, 독창적이네요"라고 했다.</p><p class="note">다른 조합을 시도해 보세요.</p>`;}
  card("🧪 신메뉴 개발","",`<div id="lifeRecipeResult">${html}</div>`);const current=lifeCardGuard("lifeRecipeResult");G.act("주방으로",()=>{if(current())G.renderBuildingCard(b);},true);return c?c[0]:null;}
function regCard(){const regs=Object.entries(L.cook.regs);card("📒 단골 수첩",`단골 ${regs.length}명`,regs.length?`<ul>${regs.map(([k,r])=>{const id=+k.split(":")[0];const n=G.npcs.find(x=>x.id===id);const p=n?prefOf(n):{size:1,extra:0};return `<li><b>${E(r.name)}</b> (${E(archL(r.arch))}), 밥 ${SIZES[p.size]}, ${EXTRAS[p.extra]}</li>`;}).join("")}</ul><p class="note">"늘 먹던 걸로"라고 하면 여기 적힌 대로!</p>`:'<p>같은 손님에게 두 번 정확히 배식하면 단골이 돼요.</p>');G.act("닫기",G.closeCard,true);}
const COOK_EVENTS=[
 {id:"c_gas",t:"가스 불이 꺼졌다",b:"점심 30분 전, 대형 솥의 불이 꺼졌다. 국이 미지근하다.",roles:["cook"],when:()=>H()>=10&&H()<12,
  ch:[["시설팀에 바로 연락",()=>{G.skipMinutes(20);link("doc",true);return "교직원이 10분 만에 왔다. 행정관과 주방은 한 팀이다.";}],["보조 화구로 버틴다",()=>{A.st(-12);xp(15);return "팔이 떨어질 것 같지만 국은 끓었다. 체력 −12";}]]},
 {id:"c_insp",t:"위생 점검",b:"보건 담당자가 주방 위생 점검을 나왔다. 냉장고 온도계부터 본다.",roles:["cook"],when:()=>H()>=9&&H()<17,
  ch:[["점검표대로 하나씩 안내",()=>{xp(20);G.P.rep+=2;return "모든 항목 통과. 주방 벽에 '우수' 스티커가 붙었다.";}],["배식 준비가 급하다며 미룬다",()=>rr()<0.5?"다음 주로 미뤄졌다.":(G.P.rep-=1,"점검표에 '협조 미흡'이 적혔다.")]]},
 {id:"c_mt",t:"동아리 MT 도시락 주문",b:"동아리 회장이 '내일 아침 도시락 40개요!' 하고 숨을 고른다.",roles:["cook"],when:()=>H()>=13&&H()<18,
  ch:[["받는다 (밤에 준비)",()=>{A.st(-15);G.P.pay+=20000;give("dosirak");xp(25,"단체 주문");return "도시락 40개 완성. 관악페이 +20,000원, 하나는 내 몫.";}],["주방 사정상 거절",()=>"회장이 아쉬워했지만 이해했다."]]},
 {id:"c_allergy",t:"알레르기 손님",b:"새내기가 '혹시 땅콩 들어가요?' 하고 조심스럽게 묻는다.",roles:["cook"],when:()=>H()>=11&&H()<14,
  ch:[["원재료표를 꺼내 확인해 준다",()=>{xp(15);G.P.rep+=2;return "땅콩 소스가 있는 반찬을 빼고 따로 담아 줬다. 새내기가 몇 번이나 고개를 숙였다.";}],["아마 없을 거라고 말한다",()=>rr()<0.6?"다행히 정말 없었다. 다음엔 꼭 확인하자.":(G.P.rep-=2,"땅콩 가루가 들어 있었다! 다행히 먹기 전에 알아챘다.")]]},
 {id:"c_rice",t:"쌀 배송 지연",b:"쌀 트럭이 정문 앞 공사로 늦는다는 연락.",roles:["cook"],when:()=>H()>=6&&H()<11,
  ch:[["면 요리로 메뉴 변경",()=>{L.cook.special="잔치국수";addDish("잔치국수","대체 메뉴");return "오늘의 특식: 잔치국수. 의외로 반응이 좋다.";}],["셔틀 기사에게 짐칸 부탁",()=>{link("greet",true);xp(15);return "셔틀 기사가 쌀 두 포대를 실어다 줬다. 기사님 커피는 내가 산다.";}]]},
 {id:"c_rain",t:"비 오는 날 국물 폭주",b:"창밖에 비가 쏟아지자 국 리필 요청이 두 배가 됐다.",roles:["cook"],when:()=>H()>=11&&H()<19,
  ch:[["국자를 두 개 든다",()=>{A.st(-10);xp(20);L.cook.serve+=5;return "양손 국자. 배식 인원 +5.";}],["리필은 한 번만 공지",()=>"공지를 붙였다. 아쉬운 표정들이 지나간다."]]},
 {id:"c_brk",t:"천원의 아침 재료 부족",b:"천원의 아침 줄이 예상보다 30명 많다. 반찬이 모자라다.",roles:["cook"],when:()=>H()>=7&&H()<9,
  ch:[["계란후라이를 바로 부친다",()=>{A.st(-8);xp(20);G.P.rep+=2;return "계란후라이 30장. 줄 끝 학생까지 따뜻한 아침.";}],["김으로 대체",()=>{xp(8);return "김 한 봉씩. 아무도 불평하지 않았다. 천 원이니까.";}]]},
 {id:"c_cat",t:"뒷문의 노란 고양이",b:"주방 뒷문 앞에 치즈가 앉아 있다. 생선 손질하는 날인 걸 아는 눈치다.",roles:["cook"],when:()=>H()>=13&&H()<17,
  ch:[["간 안 한 자투리를 조금",()=>{for(const c of G.CATS)if(c.name==="치즈")c.aff+=2;link("cookcat",true);xp(10);return "치즈가 골골송을 불렀다. 고양이 급식 동아리에도 알려 두자.";}],["주방 앞은 위험하다며 쫓는다",()=>"치즈는 서운한 듯 자하연 쪽으로 걸어갔다."]]}];

/* ───────── 역할 사이 사건 구현 ───────── */
function rollCall(b,cls){if(R.role!=="prof"||!cls||cls.b!==b||!G.P.classes.includes(cls)||cls._roll||!["done","late"].includes(cls.st))return;cls._roll=true;const enrolled=G.npcs.filter(n=>n.tt&&cls.c&&n.tt.includes(cls.c));let here=enrolled.filter(n=>n.loc===b||(n.vis&&Math.hypot(n.x-b.c[0],n.z-b.c[1])<60));
  if(!here.length&&enrolled.length)here=enrolled.filter(()=>rr()<0.65);const absent=enrolled.filter(n=>!here.includes(n));
  for(const n of here){n.rel=(n.rel||0)+1;n.met=true;}L.absent=absent.map(n=>n.id).slice(0,4);R.s.evalBonus=(R.s.evalBonus||0)+0.04*here.length;xp(10+3*here.length,"출석");link("roll");
  card("📋 출석 부르기",`${cls.name}, 수강 NPC ${enrolled.length}명`,`<p id="lifeRollMarker">${here.length?here.map(n=>`✅ ${E(n.name)}`).join(", "):"(아직 아무도 오지 않았다)"}</p>${absent.length?`<p class="note">결석: ${absent.map(n=>E(n.name)).join(", ")}, 내일 마주치면 사정을 들어 보세요.</p>`:""}<p class="note">출석한 학생과 친밀도 +1, 다음 강의평가에 보너스.</p>`);
  const current=lifeCardGuard("lifeRollMarker");G.act("강의하러 가기",()=>{if(current())G.renderBuildingCard(b);},true);}
const VIP=[
 {who:"prof",t:"연구비 영수증 정산",mk:ok=>({rows:[["신청 금액","1,250,000원"],["영수증 합계",ok?"1,250,000원":"1,520,000원"],["사용 기간","연구 기간 안"]],why:"영수증 합계가 신청 금액과 같아야 한다"})},
 {who:"grad",t:"학위청구논문 제출",mk:ok=>({rows:[["논문 제목","온도 보정 기반 측정 오차 연구"],["심사위원 서명",ok?"3/3":"2/3"],["제출 기한","이번 주 금요일"]],why:"심사위원 서명 3개가 모두 있어야 한다"})},
 {who:"staff",t:"조리사 위생교육 수료 확인",label:"식당 조리사",mk:ok=>({rows:[["교육명","집단급식소 위생교육"],["수료일",ok?"2025.09.10":"2024.11.02"],["유효기간","수료 후 1년"]],why:"수료 후 1년이 지나지 않아야 한다(오늘 2026년 3월)"})},
 {who:"driver",t:"셔틀 운행일지 제출",label:"셔틀 기사",mk:ok=>({rows:[["운행 시작","07:50"],["운행 종료",ok?"16:40":"21:30"],["휴게 시간","1시간"]],why:"하루 운행은 휴게를 빼고 9시간을 넘지 않아야 한다"})},
 {who:"tour",t:"분실물 수령",label:"등산객",mk:ok=>({rows:[["분실물","등산 스틱"],["신분증 이름",ok?"신청서와 같음":"신청서와 다름"],["분실 장소","관악산 입구"]],why:"신분증 이름이 신청서와 같아야 한다"})}];
function vipDesk(b){const opened=day();if(L.day.vip===opened)return;const v=pk(VIP);const ok=rr()<0.55;const doc=v.mk(ok);const n=G.npcs.find(x=>x.arch===v.who)||{name:"방문객"};const who=v.label||archL(v.who);
  card("⭐ 특별 민원",`${who} ${n.name}, ${v.t}`,`<p id="lifeVipMarker">${E(n.name)}(${E(who)}): "${E(pk(["오늘 꼭 처리돼야 해서요.","창구가 여기 맞죠?","서류 다 챙겨 왔어요!"]))}"</p><div class="doc">${doc.rows.map(([a,c])=>`<div><span>${E(a)}</span><b>${E(c)}</b></div>`).join("")}</div><p class="note">규정: ${E(doc.why)}</p>`);
  const current=lifeCardGuard("lifeVipMarker");let decided=false;
  const decide=appr=>{if(decided||!current()||day()!==opened||L.day.vip===opened)return;decided=true;L.day.vip=opened;const right=appr===ok;R.cnt.desk++;if(right){R.cnt.deskOk++;xp(25,"특별 민원");if(n.id!=null){n.rel=(n.rel||0)+1;n.met=true;}}link("vip");
    $("cbody").innerHTML=`<p id="lifeVipResult">${right?"✅ 올바른 처리":"❌ 잘못된 처리"}, ${E(doc.why)}</p>`;$("cacts").innerHTML="";const result=lifeCardGuard("lifeVipResult");G.act("창구로",()=>{if(result())G.renderBuildingCard(b);},true);};
  G.act("승인",()=>decide(true),true);G.act("반려",()=>decide(false));}
const DOCNEED={student:["장학금용 재학증명서","장학 서류 접수! 관악페이 +10,000원 (생활비 장학금 선지급)",()=>{G.P.pay+=10000;}],
 grad:["연구실 출입증 갱신","출입증 갱신 완료. 새벽 실험도 문제없다. 멘탈 +8",()=>A.mental(8)],
 prof:["연구비 집행 내역 확인서","확인서 발급. 제안서에 첨부할 수 있다. 제안서 +5%",()=>A.stat("prop",5,0,100)],
 cook:["보건증 갱신 확인","보건증 갱신 확인. 위생 점검 걱정 끝. 인맥 +1",()=>{G.P.rep++;}],
 driver:["운행일지 제출","운행일지 제출 완료. 정시 운행 표창 후보에 올랐다. 인맥 +1",()=>{G.P.rep++;}],
 hiker:["캠퍼스 방문증","방문증 발급. 캠퍼스 건물에 들러도 눈치 보지 않는다. 체력 +10",()=>A.st(10)]};
function docDesk(b){const opened=day(),role=R.role;const ordinary=()=>L.day.doc!==day(),errand=()=>role==="grad"&&L.errand,lost=()=>role==="hiker"&&L.lostId;
  if(!ordinary()&&!errand()&&!lost())return;
  const d=DOCNEED[role]||DOCNEED.student;
  card("📄 민원 창구",`행정관, ${d[0]}`,`<p id="lifeDocMarker">번호표 기계 앞. 대기 7명. 창구의 교직원이 "다음 분~" 하고 부른다.</p>`);
  const current=lifeCardGuard("lifeDocMarker");let decided=false;
  const valid=()=>!decided&&current()&&day()===opened&&R.role===role;
  const result=html=>{$("cbody").innerHTML=`<p id="lifeDocResult">${html}</p>`;$("cacts").innerHTML="";const visible=lifeCardGuard("lifeDocResult");G.act("확인",()=>{if(visible())G.renderBuildingCard(b);},true);};
  const done=machine=>{if(!valid()||(!ordinary()&&!errand()))return;decided=true;
    const daily=ordinary(),extra=errand();if(daily)L.day.doc=opened;if(extra)L.errand=false;
    let note="";if(machine){if(rr()<0.5+(X.luck?X.luck():0)){G.skipMinutes(3);note="무인 발급기로 3분 만에!";}else{G.skipMinutes(25);note="발급기가 '본인 인증 실패'를 띄워서 결국 창구로 갔다.";}}else G.skipMinutes(20);
    if(daily){d[2]();xp(20,"서류");link("doc");}
    if(extra){A.mental(10);xp(20,"부탁");link("errand");syncQuests();note+=(note?" ":"")+"지도교수님 연구비 서류도 같이 냈다. 멘탈 +10";}
    result((daily?E(d[1]):"")+(daily&&note?", ":"")+E(note));};
  if(ordinary()||errand()){G.act("번호표 뽑고 기다리기 (20분)",()=>done(false),true);G.act("무인 발급기 시도 (운)",()=>done(true));}
  if(lost())G.act("🪪 주운 학생증 맡기기",()=>{if(!valid()||!lost())return;decided=true;L.lostId=false;G.P.rep+=3;xp(30,"분실물");link("lost");syncQuests();G.post("익명","관악산에서 잃어버린 학생증 행정관에서 찾았어요. 주워 주신 등산객분 감사합니다");result("분실물 센터에 맡겼다. 한 시간 뒤 관악당에 감사 글이 올라왔다. 인맥 +3");});}
function lineUp(b,meal){const opened=day(),role=R.role;if(b?.k!=="food"||!meal||mealNow()!==meal||G.P.ateMeal[meal]||["cook","cat","duck","squirrel"].includes(role))return;const pool=shuf(G.npcs.filter(n=>n.arch!=="staff"&&n.arch!=="tour"));const q=[];const pr=pool.find(n=>n.arch==="prof"),gr=pool.find(n=>n.arch==="grad"),fr=pool.find(n=>n.arch==="fresh");for(const n of [fr,pr,gr])if(n)q.push(n);
  const cook=G.npcs.filter(n=>n.arch==="staff").sort((a,b2)=>(frOf(b2).p+(b2.rel||0)*30)-(frOf(a).p+(a.rel||0)*30))[0];const dish=menuFor(b,meal,day());
  const chat=pk([["교수","오늘은 줄이 짧네요. 지난주엔 15분 섰어요."],["대학원생","(노트북을 끼고) 이거 먹고 바로 실험 들어가야 해..."],["새내기","저 이 메뉴 처음 먹어 봐요!"],["교수","학생 때도 이 식당 국이 제일 맛있었죠."]]);
  const bonus=cook&&((cook.rel||0)>=2||hearts(cook)>=1);
  card("🍽️ 배식 줄",`${bn(b)}, ${meal}, 오늘 메뉴 ${dish}`,`<p id="lifeLineMarker">앞에 ${q.map(n=>`${E(n.name)}(${E(archL(n.arch))})`).join(", ")}. ${E(chat[0])}: "${E(chat[1])}"</p>${cook?`<p>조리사 ${E(cook.name)}: "${E(bonus?"오, 또 왔네요! 반찬 하나 더 줄게요.":"맛있게 드세요~")}"</p>`:""}`);
  const current=lifeCardGuard("lifeLineMarker");let settled=false;
  const choose=()=>{if(settled||!current()||R.role!==role||day()!==opened||mealNow()!==meal||G.P.ateMeal[meal])return false;settled=true;return true;};
  G.act("식판 받기",()=>{if(!choose())return;G.renderBuildingCard(b);const btn=[...document.querySelectorAll("#cacts button")].find(x=>x.dataset?.key===meal+" 먹기"||x.textContent.trim()===meal+" 먹기");if(!btn||btn.disabled)return;btn.click();if(!G.P.ateMeal[meal])return;link("line");if(cook){cook.met=true;addFr(cook,10);}if(bonus){A.st(15);G.toast("덤: 반찬 하나 더! 체력 +15");}},true);
  if(q[0]&&frOf(q[0]).t!==opened)G.act(`${q[0].name}에게 말 걸기`,()=>{if(!choose()||frOf(q[0]).t===opened)return;const n=q[0];frOf(n).t=opened;n._lifeTalk=opened;n.rel=(n.rel||0)+1;n.met=true;L.cnt.talk++;L.cnt.talkA[n.arch]=(L.cnt.talkA[n.arch]||0)+1;G.toast(`${n.name}와 줄 서며 수다. 친밀도 +1`);link("line");G.renderBuildingCard(b);});}
function ohProf(b){const opened=day(),role=R.role;if(L.day.oh===opened)return;const studs=G.npcs.filter(n=>(n.arch==="fresh"||n.arch==="senior")&&G.P.tt.some(c=>n.tt&&n.tt.includes(c)));const n=pk(studs.length?studs:G.npcs.filter(n=>n.arch==="fresh"||n.arch==="senior"));if(!n)return;
  const topic=pk([["진로 상담","\"대학원과 취업 사이에서 고민돼요.\""],["성적 문의","\"중간고사 3번 문제 채점이 궁금해서요.\""],["추천서 부탁","\"교환학생 지원에 추천서가 필요해요.\""]]);
  card("🚪 면담 시간",`${n.name} (${archL(n.arch)}), ${topic[0]}`,`<p id="lifeOhProfMarker">노크 소리. ${E(n.name)}: ${E(topic[1])}</p>`);
  const current=lifeCardGuard("lifeOhProfMarker");let settled=false;
  const choose=()=>{if(settled||!current()||R.role!==role||day()!==opened||L.day.oh===opened)return false;settled=true;L.day.oh=opened;return true;};
  const end=t=>{link("oh_prof");n.rel=(n.rel||0)+2;n.met=true;addFr(n,15);$("cbody").innerHTML=`<p id="lifeOhProfResult">${E(t)}</p>`;$("cacts").innerHTML="";const result=lifeCardGuard("lifeOhProfResult");G.act("연구실로",()=>{if(result())G.renderBuildingCard(b);},true);};
  G.act("차 한 잔 내주며 길게 듣기 (40분)",()=>{if(!choose())return;G.skipMinutes(40);R.s.evalBonus=(R.s.evalBonus||0)+0.2;xp(30,"면담");end("학생이 한결 밝아진 얼굴로 나갔다. 강의평가에 좋은 영향.");},true);
  G.act("핵심만 짧게 (15분)",()=>{if(!choose())return;G.skipMinutes(15);A.stat("paper",2,0,100);xp(15);end("요점만 정리해 줬다. 남은 시간에 논문을 조금 썼다. 논문 +2%");});}
function ohStu(b){const req=L.ohReq,role=R.role,opened=day();if(!req||G.B[req.b]!==b)return;const pr=G.npcs.find(n=>n.id===req.id)||{name:"교수님"};
  card("🚪 연구실 면담",`${pr.name}, ${bn(b)}`,`<p id="lifeOhStuMarker">문을 두드리자 "들어와요" 하는 목소리. 책이 천장까지 쌓여 있다.</p>`);
  const current=lifeCardGuard("lifeOhStuMarker");let settled=false;
  const choose=()=>{if(settled||!current()||R.role!==role||day()!==opened||L.ohReq!==req)return false;settled=true;L.ohReq=null;syncQuests();return true;};
  const end=t=>{link("oh_stu");if(pr.id!=null){pr.rel=(pr.rel||0)+2;addFr(pr,20);}$("cbody").innerHTML=`<p id="lifeOhStuResult">${E(t)}</p>`;$("cacts").innerHTML="";const result=lifeCardGuard("lifeOhStuResult");G.act("나가기",()=>{if(result())G.renderBuildingCard(b);},true);};
  G.act("진로 상담",()=>{if(!choose())return;G.skipMinutes(30);xp(25,"면담");G.P.rep+=1;end("\"하고 싶은 게 생기면 그때 다시 와요. 문은 늘 열려 있어요.\" 인맥 +1");},true);
  G.act("성적, 공부법 질문",()=>{if(!choose())return;G.skipMinutes(30);G.P.gpa=Math.min(4.3,G.P.gpa+0.04);xp(20);end("교재의 어디를 다시 볼지 짚어 줬다. 학점 +0.04");});
  G.act("대학원 이야기 듣기",()=>{if(!choose())return;G.skipMinutes(40);xp(30);if(rr()<0.5)give("oldbook");end("연구실 견학을 시켜 줬다. 대학원생 선배들이 손을 흔든다.");});}

/* ───────── 퀘스트 목록 동기화 ───────── */
function syncQuests(){if(!G||!R.started)return;const P=G.P;P.quests=P.quests.filter(q=>!(q.rpg&&(q.kind==="sem"||q.kind==="board"||q.kind==="link")));
  const c=semChain(),sp=semStep();
  if(c&&sp){const t=stepTarget(sp);let tg=t;if(sp.talk)tg={get c(){const n=G.npcs.find(n=>n.vis&&n.arch===sp.talk);return n?[n.x,n.z]:[P.x,P.z];},get top(){const n=G.npcs.find(n=>n.vis&&n.arch===sp.talk);return n?G.hAt(n.x,n.z)-8:-999;},label:sp.talk};
    if(!tg)tg={get c(){return [G.P.x,G.P.z];},top:-999,label:""};
    const prog=sp.do?` (${Math.max(0,sv(sp.do)-(L.sem.base||0))}/${sp.n})`:"";P.quests.push({rpg:true,kind:"sem",type:"rpg",target:tg,title:`📅 ${c.name} ${L.sem.step+1}/${c.steps.length}: ${sp.title}${prog}`,from:{name:"이벤트 주간",rel:0},done:false});}
  for(const r of L.board.active){if(r.done)continue;const t=reqTarget(r);if(!t)continue;P.quests.push({rpg:true,kind:"board",type:"rpg",target:t,title:r.kind==="relay"?relayQuestTitle(r):`📌 ${r.title}${r.kind==="deliver"?(r.phase?" (전달하러 가기)":` (${archL(r.arch)} 찾기)`):""}`,from:{name:"의뢰 게시판",rel:0},done:false,uid:r.uid});}
  if(L.ohReq){const pr=G.npcs.find(n=>n.id===L.ohReq.id);const b=G.B[L.ohReq.b];if(b)P.quests.push({rpg:true,kind:"link",type:"rpg",target:b,title:`🚪 ${pr?pr.name:"교수님"} 연구실 면담 (평일 13~18시, ${bn(b)})`,from:{name:"면담 신청",rel:0},done:false});}
  if(L.errand&&G.ADMIN)P.quests.push({rpg:true,kind:"link",type:"rpg",target:G.ADMIN,title:"📎 지도교수님 부탁: 행정관에 연구비 서류 내기",from:{name:"지도교수",rel:0},done:false});
  if(L.lostId&&G.ADMIN)P.quests.push({rpg:true,kind:"link",type:"rpg",target:G.ADMIN,title:"🪪 주운 학생증을 행정관 분실물 센터에",from:{name:"관악산",rel:0},done:false});
  G.markSide();}

/* ───────── 매 프레임 측정 ───────── */
const T0={pos:null,inside:null,riding:false,aff:null,mats:null,meals:null,tick:0,min:-1};
function tick(){const P=G.P;
  // 걸음
  if(!P.inside&&!P.riding){if(T0.pos){const d=Math.hypot(P.x-T0.pos[0],P.z-T0.pos[1]);if(d<30)L.cnt.walk+=d;}T0.pos=[P.x,P.z];}else T0.pos=null;
  // 건물 들어감
  if(P.inside!==T0.inside){T0.inside=P.inside;if(P.inside)L.cnt.visits++;}
  // 셔틀
  const rd=!!P.riding;if(rd&&!T0.riding){L.cnt.rides++;if(["student","grad","prof","staff","cook","hiker"].includes(R.role)&&L.day.greet!==day()){L.day.greet=day();G.P.rep++;G.toast("🚌 \"기사님 안녕하세요!\" 기사님이 손을 들어 답했다");link("greet");}}T0.riding=rd;
  // 고양이, 재료
  const aff=G.CATS.reduce((a,c)=>a+c.aff,0);if(T0.aff!==null&&aff>T0.aff)L.cnt.catpet+=aff-T0.aff;T0.aff=aff;
  const mt=Object.values(D.mat).reduce((a,b)=>a+b,0);if(T0.mats!==null&&mt>T0.mats)L.cnt.mats+=mt-T0.mats;T0.mats=mt;
  // 학식 도감 (모든 역할)
  const meals=Object.keys(P.ateMeal).length;if(T0.meals!==null&&meals>T0.meals){const meal=Object.keys(P.ateMeal).pop();addDish(menuFor(P.inside||kitchen(),meal,day()),"먹음");}T0.meals=meals;
  // 이벤트 주간 체인
  semCheck();const sp=semStep();
  if(sp){if(sp.at&&!sp.btn){const t=stepTarget(sp);if(t){const hit=t.point?Math.hypot(P.x-t.c[0],P.z-t.c[1])<(t.r||22)&&!P.inside:P.inside===t;if(hit){const html=semAdvance();if(QUIET)G.toast("이벤트 주간 진행");else A.R.queue.push(()=>semShow(html));}}}
    else if(sp.do&&!sp.quiz){if(sv(sp.do)-(L.sem.base||0)>=sp.n){const html=semAdvance();if(QUIET)G.toast("이벤트 주간 진행");else A.R.queue.push(()=>semShow(html));}}}
  // 의뢰
  boardRefresh();
  for(const r of L.board.active){if(r.done)continue;
    if(r.kind==="cnt"&&sv(r.key)-r.base>=r.n)reqDone(r);
    else if(r.kind==="visit"&&P.inside&&P.inside===G.B[r.b])reqDone(r);
    else if(r.kind==="deliver"&&r.phase===1&&P.inside&&P.inside===G.B[r.b])reqDone(r);
    else if(r.kind==="relay"&&r.phase===1&&P.inside)relayVisit(r,P.inside);
    else if((r.kind==="area"||(r.kind==="night"&&(H()>=22||H()<4)))&&!P.inside){const t=areaT(r.area);if(t&&Math.hypot(P.x-t.c[0],P.z-t.c[1])<(t.r||25))reqDone(r);}}
  // 등산객: 바위틈의 학생증
  if(R.role==="hiker"&&!L.lostId&&L.day.lost!==day()&&!P.inside&&G.hAt(P.x,P.z)+G.BASE>170&&rr()<0.004){L.day.lost=day();L.lostId=true;G.toast("🪪 바위틈에서 학생증을 주웠다. 행정관 분실물 센터에 맡기자");syncQuests();}
  // 기사: 기다려 준 학생의 답례 (다음 날)
  if(R.role==="driver"&&!QUIET&&(M.waited||0)>L.waitedSeen&&day()>(M.waitDay??day())&&H()>=8){L.waitedSeen=M.waited;A.R.queue.push(()=>A.runEvent({id:"thanks"+Date.now(),t:"캔커피 한 개",b:"정류장에서 어제 기다려 준 학생이 캔커피를 내민다. \"어제 덕분에 시험 안 늦었어요!\"",ch:[["고맙게 받는다",()=>{A.st(15);G.P.rep+=2;link("thanks");return "달달한 캔커피. 오늘 운전은 더 부드럽다. 체력 +15";}],["\"정시 운행이 원칙이라...\" 하며 웃는다",()=>{G.P.rep+=1;link("thanks");return "학생이 웃으며 커피를 운전석 옆에 두고 내렸다.";}]]}));}
  // 퀘스트 제목의 진행률 갱신
  if(++T0.tick%6===0)syncQuests();}
function minuteTick(){const m=Math.floor(G.t%1440);if(m===T0.min)return;T0.min=m;if(R.role!=="cook"||QUIET)return;
  const say={390:"🍳 06:30 출근. 재료 손질로 배식 준비를 하세요",450:"🍱 07:30 아침 배식 시작! 식당 건물에서 배식 러시",690:"🍱 11:30 점심 배식 시작!",1050:"🍱 17:30 저녁 배식 시작!",1170:"🌙 19:30 배식 끝. 퇴근하거나 신메뉴를 연구하세요"}[m];if(say)G.toast(say);}

/* ───────── 저장 ───────── */
function collectLife(){const o=JSON.parse(JSON.stringify({...L,_tm:undefined,_rush:undefined}));delete o._tm;delete o._rush;return o;}
function applyLife(o){if(L._tm!=null)clearInterval(L._tm);const f=fresh();L=o&&o.v===1?{...f,...o,cook:{...f.cook,...(o.cook||{})},sem:{...f.sem,...(o.sem||{})},board:{...f.board,...(o.board||{})},cnt:{...f.cnt,...(o.cnt||{}),talkA:{...((o.cnt||{}).talkA||{})}},day:{...f.day,...(o.day||{})}}:f;
  for(const k of Object.keys(T0))if(k!=="tick")T0[k]=k==="riding"?false:k==="min"?-1:null;if(G&&R&&R.started)syncQuests();}

/* ───────── 연결 ───────── */
function boot(){X=window.RPGX;if(!X||!X._deep||!X._more||!X._story||!window.RPG||!window.RPG._||!window.__g){setTimeout(boot,60);return;}
  A=window.RPG._;R=window.__rpg;W=window.__rpgw;S=window.__rpgs;M=window.__rpgm;D=window.__rpgd;G=window.__g;
  Object.assign(X._.ITEMS,LIFE_ITEMS);
  for(const e of COOK_EVENTS)if(!A.EVENTS.some(x=>x.id===e.id))A.EVENTS.push(e);
  // 기존 역사 퀴즈에도 새 사실을 섞는다
  if(X._more.HIST)for(const f of FACTS)if(!X._more.HIST.some(h=>h.q===f.q))X._more.HIST.push(f);
  // 업적 칭호
  const TT=X._more.TITLES;const addT=(id,n,c,how)=>{if(!TT.some(t=>t[0]===id))TT.push([id,n,c,how]);};
  addT("ladle100","국자의 달인",()=>L.cook.serve>=100,"배식 100명");addT("rushS","배식 러시 S랭크",()=>L.cook.perfect>=1,"한 번의 러시를 모두 정확히");addT("chef3","학식 개발자",()=>L.cook.menus.length>=3,"신메뉴 3개 개발");
  addT("regs5","단골 부자",()=>Object.keys(L.cook.regs).length>=5,"단골 5명");addT("req5","해결사 견습",()=>L.board.doneN>=5,"의뢰 5건");addT("req20","관악 해결사",()=>L.board.doneN>=20,"의뢰 20건");
  addT("streak3","꾸준함의 관악인",()=>L.board.streak>=3,"의뢰 3일 연속");addT("links6","인연 수집가",()=>Object.keys(L.links).length>=6,"인연 카드 6장");addT("sem3","학기 개근",()=>Object.keys(L.sem.done).length>=3,"이벤트 주간 체인 3개");
  addT("facts15","관악 박사",()=>L.facts.length>=15,"사실 카드 15장");addT("heart6","절친 만들기",()=>G.npcs.some(n=>L.fr[npcKey(n)]&&hearts(n)>=6),"누군가와 ♥6");addT("gift10","선물의 달인",()=>L.gifts>=10,"선물 10번");
  addT("dish15","학식 탐험가",()=>L.dish.length>=15,"학식 도감 15개");addT("bundle6","관악 공동체의 영웅",()=>L.bundles.length>=6,"꾸러미 6개");
  const base={...X};const chain=(k,fn,first)=>{X[k]=(...a)=>{if(first){const r0=fn(...a);if(r0!==undefined)return r0;return base[k]?base[k](...a):undefined;}let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  const startCook=()=>{const P=G.P;P.tt=[];P.profOf=new Map();P.major=null;const k=kitchen();if(k){const d=G.NODES[k.door]||[k.c[0],k.c[1]];const f=G.freeSpot(d[0],d[1],k.c[0],k.c[1]);P.x=f[0];P.z=f[1];}};
  const lookFix=(n)=>{if(R.role!=="cook")return;const AS=window.ASSETS;if(AS&&AS.ready&&AS.setPlayerLook){try{AS.setPlayerLook("staff");}catch(_){}}else if((n||0)<120)setTimeout(()=>lookFix((n||0)+1),500);};
  chain("start",role=>{G=window.__g;if(role==="cook"){startCook();lookFix();}boardRefresh();setTimeout(syncQuests,0);});
  chain("goalVal",k=>{const C=L.cook;switch(k){case "cServe":case "served":return Math.max(C.serve,(((window.__rpgid||{}).s||{}).cook||{}).served||0);case "cRush":return C.rush;case "cMenu":return C.menus.length;case "cAcc":return C.tot>=20&&C.ok/C.tot>=0.85?1:0;case "cReg":case "regular":return Math.max(Object.keys(C.regs).length,(((window.__rpgid||{}).s||{}).cook||{}).regular||0);case "perfect":return Math.max(C.perfect||0,(((window.__rpgid||{}).s||{}).cook||{}).perfect||0);}},true);
  chain("tip",()=>{if(R.role!=="cook")return;const m=mealNow(),h=H();const k=kitchen();if(m)return L.cook.rushDone.includes(rushKey(m))?`${m} 배식 끝! 남은 시간엔 신메뉴 개발이나 단골 챙기기.`:`지금 ${m} 배식 시간! 식당 건물(${bn(k)} 등)에 들어가 '배식 러시'.`;
    if(h<7.5)return `06:00~07:30 주방에서 재료 손질 (손질 ${L.cook.prep}/3, 배식 제한 시간 +2초씩).`;if(h>=19.5)return "오늘 배식 끝. 퇴근하거나 내일 특식을 개발하세요.";return `배식 사이 시간: 신메뉴 개발(특식 ${L.cook.special||"없음"}), 학생에게 말 걸어 단골 만들기.`;},true);
  chain("intro",()=>{if(R.role==="cook")return `<p>근무지: <b>${E(bn(kitchen()))}</b> 주방. 아침 7:30, 점심 11:30, 저녁 17:30에 배식 러시가 열려요. 주문(메뉴, 밥 양, 추가)을 맞추면 팁과 콤보, 같은 손님을 두 번 맞추면 단골이 됩니다.</p>`;});
  chain("weekStory",()=>{if(R.role==="cook"){const C=L.cook;return `배식 ${C.serve}명, 정확도 ${C.tot?Math.round(100*C.ok/C.tot):0}%, 단골 ${Object.keys(C.regs).length}명, 신메뉴 ${C.menus.length}개.`;}});
  const bsr=base.statRows;X.statRows=()=>{const a=(bsr?bsr():null)||[];if(R.role!=="cook")return a;const C=L.cook;return [["배식",C.serve+"명"],["정확도",C.tot?Math.round(100*C.ok/C.tot)+"%":"-"],["단골",Object.keys(C.regs).length+"명"],["특식",C.special||"없음"],...a];};
  const bsh=base.sideHTML;X.sideHTML=()=>{const prev=bsh?bsh()||"":"";const act=L.board.active.filter(r=>!r.done);const c=semChain(),sp=semStep();
    return prev+(c&&sp?`<div class="note">📅 ${E(c.name)} ${L.sem.step+1}/${c.steps.length}: ${E(sp.title)}${sp.do?` ${Math.max(0,sv(sp.do)-(L.sem.base||0))}/${sp.n}`:""}</div>`:"")+(act.length?`<div class="note">📌 ${act.map(r=>`${E(r.title)} ${Math.round(reqProg(r)*100)}%`).join(", ")}</div>`:"");};
  chain("bcard",b=>{const P=G.P,h=H(),w=wd(),role=R.role;if(role==="cat"||role==="duck"||role==="squirrel")return;
    // 이벤트 주간 버튼 단계 및 실내 대화 폴백
    const sp=semStep();if(sp&&sp.btn&&stepTarget(sp)===b)G.act("📅 "+sp.btn,()=>{if(sp.quiz){quizCard(sp.quiz,"📝 "+sp.title,(ok,n)=>{if(ok>=Math.ceil(n*2/3)){const html=semAdvance();semShow(`<p>${ok}/${n} 정답!</p>`+html);}else{G.skipMinutes(30);card("📝 아쉽게 탈락",`${ok}/${n}`,"<p>30분 복습하고 다시 도전하세요.</p>");G.act("다시",()=>G.renderBuildingCard(b),true);}});return;}
      const html=semAdvance();semShow(html);},true);
    else if(sp&&sp.talk&&(b===G.SU||b===G.LIB||(G.npcs||[]).some(n=>n.loc===b&&n.arch===sp.talk)))G.act("📅 "+sp.title,()=>{const html=semAdvance();semShow(html);},true);
    // 의뢰 게시판, 꾸러미
    if(b===G.SU){G.act("📌 의뢰 게시판",boardCard);G.act("🧺 공동체 꾸러미",bundleCard);}
    // 조리사
    if(role==="cook"&&isFood(b)){const m=mealNow();if(m&&!L.cook.rushDone.includes(rushKey(m)))G.act(`🍱 ${m} 배식 러시 시작`,()=>rush(b),true);
      if(!m&&L.cook.prep<3&&(h<7.5||(h>=9&&h<11.5)||(h>=14&&h<17.5)))G.act(`🔪 재료 손질 (30분, ${L.cook.prep}/3)`,()=>prepCard(b));
      if(!m&&h>=9&&h<20)G.act("🧪 신메뉴 개발 (1시간)",()=>devCard(b));G.act("📒 단골 수첩",regCard);if(h>=19.5)G.act("퇴근 (다음 날 08:00)",()=>{xp(5);G.sleep();});}
    // 줄 서기 (조리사 말고 모두)
    if(!["cook","cat","duck","squirrel"].includes(role)&&isFood(b)){const m=mealNow();if(m&&!P.ateMeal[m]&&b.k==="food"){$("cbody").insertAdjacentHTML("beforeend",'<span id="lifeLineEntry" hidden></span>');const current=lifeCardGuard("lifeLineEntry");G.act("🍽️ 배식 줄 서기",()=>{if(current())lineUp(b,m);});}}
    // 교수: 출석 부르기, 면담 시간
    if(role==="prof"){const cls=P.classes.find(c=>c.b===b&&(c.st==="done"||c.st==="late")&&!c._roll);if(cls){$("cbody").insertAdjacentHTML("beforeend",'<span id="lifeRollEntry" hidden></span>');const current=lifeCardGuard("lifeRollEntry");G.act("📋 출석 부르기",()=>{if(current())rollCall(b,cls);});}
      if(b===R.office&&h>=15&&h<18&&w<5&&L.day.oh!==day())G.act("🚪 면담 시간 열기",()=>ohProf(b));}
    // 학생: 면담 신청한 연구실
    if(L.ohReq&&G.B[L.ohReq.b]===b&&h>=13&&h<18&&w<5)G.act("🚪 연구실 면담",()=>ohStu(b),true);
    // 행정관
    if(b===G.ADMIN&&h>=9&&h<18&&w<5){if(role==="staff"&&L.day.vip!==day())G.act("⭐ 특별 민원 (다른 신분)",()=>vipDesk(b));
      if(role!=="staff"&&(L.day.doc!==day()||L.errand||L.lostId))G.act(L.errand?"📎 연구비 서류 내기":L.lostId?"🪪 분실물 센터":"📄 민원 창구에서 서류 떼기",()=>docDesk(b),L.errand||L.lostId);}});
  chain("storyTalk",t=>{const P=G.P,role=R.role;
    if(t._lifeTalk!==day()){t._lifeTalk=day();L.cnt.talk++;L.cnt.talkA[t.arch]=(L.cnt.talkA[t.arch]||0)+1;const f=frOf(t);if(f.t!==day()){f.t=day();addFr(t,10);}}
    // 관계 줄
    const body=$("cbody");if(body)body.insertAdjacentHTML("beforeend",`<p class="note" id="lifeTalkMarker">${heartStr(t)}${isBday(t)?", 🎂 오늘 생일!":""}</p>`);
    const current=lifeCardGuard("lifeTalkMarker");
    if(frOf(t).g!==day())G.act("🎁 선물",()=>{if(current()&&frOf(t).g!==day())giftCard(t);});
    const ev=heartEvent(t);if(ev)G.act(`💗 이야기 (♥${ev[0]})`,()=>{if(!current()||heartEvent(t)!==ev)return;frOf(t).ev.push(ev[0]);xp(30,"우정");if(ev[0]>=6)give(pk(["postcard","choco","americano"]));card("💗 "+ev[1],`${t.name}, ${heartStr(t)}`,`<p id="lifeHeartResult">${E(ev[2])}</p>`);const result=lifeCardGuard("lifeHeartResult");G.act("닫기",()=>{if(result())G.closeCard();},true);},true);
    // 의뢰: 전달 받기
    for(const r of L.board.active)if(!r.done&&r.kind==="deliver"&&r.phase===0&&t.arch===r.arch){G.act("📌 의뢰 물건 받기",()=>{if(!current()||!L.board.active.includes(r)||r.done||r.phase!==0)return;r.phase=1;syncQuests();G.toast(`받았다! ${r.bl}로 가져가세요`);G.closeCard();},true);break;}
    // Relay: collect a checklist, inspect a building, then return to an NPC of the same team.
    for(const r of L.board.active)if(r.kind==="relay"&&!r.done&&t.arch===r.arch&&(r.phase===0||r.phase===2)){const phase=r.phase;G.act(phase===0?I18N.L("📌 점검표 받기","📌 Collect checklist"):I18N.L("📌 점검 결과 전달","📌 Report findings"),()=>{if(current()&&relayNpc(r,t,phase))G.closeCard();},true);break;}
    // 이벤트 주간: 대화 단계
    const sp=semStep();if(sp&&sp.talk&&sp.talk===t.arch){const occurrence=L.sem.occ,step=L.sem.step;G.act("📅 "+sp.title,()=>{if(!current()||L.sem.occ!==occurrence||L.sem.step!==step||semStep()!==sp)return;const html=semAdvance();semShow(html);},true);}
    // 인연
    if(role==="student"&&t.arch==="prof"&&!L.ohReq&&L.day.oh!==day())G.act("📅 면담 신청",()=>{const c=t.tt&&t.tt.find(c=>c.slots&&c.slots[0]);const b=c?c.slots[0].b:pk(G.LECTS);L.ohReq={id:t.id,b:b.i};L.day.oh=day();syncQuests();G.toast(`면담 약속: ${bn(b)} (평일 13~18시)`);G.closeCard();});
    if(role==="grad"&&t.arch==="prof"&&!L.errand&&L.day.errand!==day())G.act("📎 교수님 부탁 받기",()=>{L.errand=true;L.day.errand=day();syncQuests();G.toast("행정관에 연구비 서류를 내 달래요");G.closeCard();});
    if(role==="prof"&&L.absent.includes(t.id))G.act("결석 사유 듣기",()=>{L.absent=L.absent.filter(x=>x!==t.id);t.rel=(t.rel||0)+1;link("absent");xp(15);$("cbody").innerHTML=`<p>${E(t.name)}: "${E(pk(["셔틀을 놓쳐서 공대 언덕을 뛰어 올라가다가... 죄송합니다.","감기에 걸렸어요. 진단서 낼게요.","알바가 늦게 끝나서요. 다음엔 꼭 갈게요."]))}"</p><p class="note">사정을 들어 주자 친밀도 +1</p>`;$("cacts").innerHTML="";G.act("닫기",G.closeCard,true);});
    if(role==="cook"&&t.arch!=="staff"&&t._rb!==day())G.act("🍙 주먹밥 건네기",()=>{t._rb=day();t.rel=(t.rel||0)+1;addFr(t,25);const k=npcKey(t);L.cook.seen[k]=(L.cook.seen[k]||0)+1;xp(8);G.toast(`${t.name}: "와, 감사합니다! 내일 점심에 꼭 갈게요"`);G.closeCard();});});
  chain("interact",()=>{if(R.role!=="cat"||G.P.inside)return;const P=G.P,h=H();if(h<13||h>=17||L.day.cookcat===day())return;
    const f=G.FOODS.find(b=>{const d=G.NODES[b.door]||b.c;return Math.hypot(P.x-d[0],P.z-d[1])<16;});if(!f)return;L.day.cookcat=day();M.snack=(M.snack||0)+1;A.st(25);xp(15,"생선");link("cookcat");
    const cook=G.npcs.find(n=>n.arch==="staff");card("🐟 뒷문의 생선",bn(f),`<p>뒷문이 열리고 조리사${cook?" "+E(cook.name):""}가 쪼그려 앉는다. "간 안 한 거야. 조금만." 생선 자투리를 얻었다! 체력 +25</p>`);G.act("냐아",G.closeCard,true);return true;},true);
  chain("hint",hint=>{if(R.role!=="cat"||G.P.inside)return;const P=G.P,h=H();if(h<13||h>=17||L.day.cookcat===day())return;const f=G.FOODS.find(b=>{const d=G.NODES[b.door]||b.c;return Math.hypot(P.x-d[0],P.z-d[1])<16;});if(f)return "<kbd>E</kbd> 식당 뒷문에서 야옹 (생선 자투리?)";},true);
  chain("frame",()=>{if(!G||!R.started)return;const now=performance.now();if(now-(T0.lt||0)<500)return;T0.lt=now;try{tick();minuteTick();}catch(e){console.warn("life tick",e);}});
  const bs=base.statusHTML;X.statusHTML=()=>(bs?bs():"")+`<h4 style="margin:6px 0 2px">관악 생활</h4><p>의뢰 ${L.board.doneN}건, 코인 ${L.board.coin}, 학식 도감 ${L.dish.length}, 사실 카드 ${L.facts.length}, 인연 ${Object.keys(L.links).length}/${Object.keys(LINKS).length}${R.role==="cook"?`, 배식 ${L.cook.serve}명, 단골 ${Object.keys(L.cook.regs).length}명`:""}</p>`;
  // 사실 퀴즈 사건 (가끔)
  chain("newDay",()=>{if(!R.started)return;boardRefresh();if(QUIET||rr()>0.35)return;A.R.queue.push(()=>quizCard(1,"🧠 관악 상식 한 문제",(ok)=>{card("🧠 관악 상식",ok?"정답":"오답",`<p class="note">사실 카드 ${L.facts.length}/${quizPool().length}, 캐릭터 → 📚 도감에서 모아 보기</p>`);G.act("닫기",G.closeCard,true);}));});
  if(window.RPGSave&&window.RPGSave.register)window.RPGSave.register("life",{collect:collectLife,apply:applyLife});
  // HUD 버튼 하나
  const add=()=>{const btns=document.querySelector("#hud .btns");if(!btns){setTimeout(add,300);return;}if($("lifeBtn"))return;const b=document.createElement("button");b.type="button";b.id="lifeBtn";b.textContent="생활";b.title="의뢰 게시판, 학기 달력, 도감, 꾸러미";b.onclick=lifeHub;btns.appendChild(b);};add();
  // 늦게 붙었을 때: 이미 열린 역할 고르기 카드에 조리사 버튼, 이미 시작한 조리사 위치
  const grid=$("roleGrid");if(grid&&!grid.classList.contains("jgate")&&!grid.querySelector('[data-role="cook"]')&&A.ROLES.cook){const ro=A.ROLES.cook;const bt=document.createElement("button");bt.type="button";bt.dataset.role="cook";bt.innerHTML=`<b>${ro.icon} ${E(ro.name)}</b><br><small>${E(ro.pitch)}</small>`;bt.onclick=()=>{A.startRole("cook");A.intro();};grid.appendChild(bt);}
  if(R.started){boardRefresh();syncQuests();lookFix();}
  window.RPGLife={L:()=>L,open:t=>({board:boardCard,calendar:calendarCard,dex:dexCard,bundles:bundleCard,regs:regCard,hub:lifeHub}[t]||lifeHub)(),
    boardCard,calendarCard,dexCard,bundleCard,lifeHub,regCard,coinShop,rush,develop,prepCard,devCard,gift,giftCard,hearts,heartStr,addFr,quizCard,learn,link,semNow,semAdvance,semStep,syncQuests,boardRefresh,accept,reqDone,mkReq,
    snap,menuFor,todayMenu,collect:collectLife,apply:applyLife,LINKS,TPL,FACTS,CHAINS,SEM,BUNDLES,COMBO,MENU,PREF,COOK_EVENTS,VIP,rollCall,vipDesk,docDesk,lineUp,ohProf,ohStu};
  X._life=window.RPGLife;}
boot();
})();
