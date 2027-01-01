/* 관악 RPG 5차: 신분 시스템 (window.RPGJobs, 파일 rpg-ids.js). rpg-jobs.js(라이더, 지킴이, 오리) 다음에 로드한다.
   - 첫 화면을 "자네는 뭐 하러 관악에 왔나?"로 바꾼다. 손에 든 물건이 곧 신분이다.
   - 신분증 지갑: 한 캐릭터가 신분증 여러 장을 갖고 정문에서 갈아 끼운다. 레벨, 특성, 스킬, 역할 수치는 신분증마다 따로,
     관악페이, 가방, 칭호, 도감, 부탁은 함께 쓴다.
   - 새 신분 7종: 학관 조리원, 교환학생, 고시생, 동문, 견학생, 동네 주민, 풍수사(히든).
     배달 라이더, 캠퍼스 지킴이, 자하연 오리의 놀이는 rpg-jobs.js 것을 그대로 쓰고, 여기서는 정문 검문, 지갑, 해금에만 올린다.
     셔틀 기사, 지킴이, 고양이, 오리는 해금 신분. 처음부터 열린 신분은 새내기, 대학원생, 교수, 교직원, 등산객, 배달 라이더.
   - 해금은 메뉴가 아니라 캠퍼스에서 한 일로 열린다. 봉인의 고리: 신분 하나가 Lv 3이 되면 고리 하나(경험치 +3%).
   - 같은 사건, 다른 풀이: 잔디광장, 벙커 초소, 직통 셔틀 사건은 신분마다 선택지가 다르다.
   설계 문서: 프로젝트 문서 「직업-시스템-설계」. 사실 관계는 소스북 두 권과 rpg-more.js의 역사 퀴즈를 따랐고 문장은 직접 썼다.
   규칙: 실존 인물 이름 없음, 들개, 고양이를 해치는 선택지 없음, 견학생(미성년)은 술 관련 선택지 없음. */
(function(){
"use strict";const L=(ko,en)=>{try{return window.I18N&&I18N.L?I18N.L(ko,en):ko;}catch(_){return ko;}};
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const won=n=>Math.round(n).toLocaleString()+"원";
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const QUIET=!!navigator.webdriver&&!/[?&]rpg=1/.test(location.search);
const ALLOPEN=/[?&]jobs=all/.test(location.search);
let G=null,A=null,R=null,W=null,S=null,X=null,D=null,M=null,CNT0=null;

/* ───────── 저장되는 상태 ───────── */
const OPEN=["student","grad","prof","staff","hiker","rider"];
const J={v:1,wallet:{},unlocked:new Set(OPEN),meta:{rides:0,meals:0,study:0,tourTalk:0,nightBudle:0,jaha:0,switches:0,maxLv:1},sub:{},subDone:{},s:{},rings:[],gigDay:-1,told:[]};
let cool=0,lastMeals=0,lastStudy=0,wasRiding=false,tickT=0,dogSprite=null,lastMin=-1,atJaha=false,gateT=0;
window.__rpgid=J;

/* ───────── 새 역할 (rpg.js ROLES 형식) ───────── */
const NEWROLES={
 cook:{name:"학관 조리원",icon:"🍚",color:"#f4f4f4",tag:"조리원",
   pitch:"천 원의 아침을 만드는 쪽입니다. 식사 시간에 식당에서 배식을 열고 손님마다 원하는 대로 담아 주세요. 한 국자 더 얹어 주면 단골이 됩니다.",
   ability:"배식(손님 6명씩), 재료 손질로 실수 한 번 만회, 직원 식사 무료",
   goals:[["served","배식",40],["regular","단골 만들기",6],["perfect","완벽한 배식",2],["brk","천원의 아침 근무",2]]},
 exchange:{name:"교환학생",icon:"🌍",color:"#5aa9e6",tag:"교환학생",
   pitch:"한국어가 서툴러서 사람들 말이 군데군데 ▒▒ 처럼 들립니다. 말을 걸고, 언어교환을 하고, 수업을 들을수록 또렷해져요. 관악 버킷리스트도 채워 보세요.",
   ability:"언어교환(한국어 실력 +), 학생증으로 학식, 도서관 이용, 버킷리스트",
   goals:[["kor","한국어 실력",60],["bucket","관악 버킷리스트",6],["friends","아는 사람",8],["xch","언어교환",4]]},
 gosi:{name:"고시생",icon:"📚",color:"#7a6f5d",tag:"고시생",
   pitch:"도서관에서 순공 시간을 쌓습니다. 하루도 안 거르면 집념이 붙어 진도가 빨라져요. 금요일엔 모의고사, 끼니는 컵밥.",
   ability:"집념(연속 공부 일수만큼 진도 가속), 컵밥(싸고 빠른 식사)",
   goals:[["prog","진도(%)",100],["streak","연속 공부(일)",4],["mock","모의고사 응시",1],["cup","컵밥",5]]},
 alum:{name:"동문",icon:"🎓",color:"#8d6e63",tag:"동문",
   pitch:"오랜만에 모교에 왔습니다. 추억의 장소를 돌며 '나 때는'을 떠올리고, 후배에게 밥을 사고, 천원의 식사에 기부합니다. 라떼 게이지가 너무 차면 후배들이 슬슬 피해요.",
   ability:"'나 때는'(추억의 장소에서 옛 모습 떠올리기), 밥 사주기, 기부",
   goals:[["memo","추억의 장소",6],["treat","후배 밥 사주기",3],["donate","천원의 식사 기부(원)",30000],["latteLow","라떼 게이지 50 이하로 마무리",1]]},
 visitor:{name:"견학생",icon:"🚌",color:"#ff8fc4",tag:"견학생",
   pitch:"관광버스를 타고 온 고등학생입니다. 명소에서 인증샷을 찍어 합격 기운을 모으고, 재학생에게 공부 비법을 물어보세요. 선생님이 '집합!'을 외치면 학생회관 앞으로.",
   ability:"인증샷(합격 기운 +), 재학생에게 질문, 집합 시간 지키기",
   goals:[["photos","인증샷",6],["giun","합격 기운",100],["ask","재학생에게 질문",5],["gather","집합 성공",3]]},
 resident:{name:"동네 주민",icon:"🐕",color:"#6fbf73",tag:"주민",
   pitch:"강아지와 캠퍼스를 한 바퀴 산책합니다. 날마다 같은 시간에 나오면 루틴이 붙어요. 강아지는 가고 싶은 데로 가고, 버들골에서는 조심해야 합니다.",
   ability:"강아지 산책, 이웃 인사(인맥 +), 침착하게 달래기",
   goals:[["walks","산책 완주",4],["routine","같은 시간 루틴(일)",3],["greet","이웃 인사",10],["calm","강아지 달래기",2]]},
 pungsu:{name:"풍수사",icon:"🧭",color:"#9c6ade",tag:"풍수사",
   pitch:"기운의 흐름이 보입니다. 사람들이 공부하는 만큼 관악산 불기운을 누르는 봉인이 차오릅니다. 다섯 지맥을 읽고, 봉인이 약한 밤에 보강하세요.",
   ability:"봉인 게이지 보기, 지맥 읽기, 봉인 보강",
   goals:[["veins","지맥 읽기",5],["mend","봉인 보강",5],["sealHi","봉인 70% 이상 목격",1],["friends","아는 사람",6]]}
};
const RANKS={cook:["조리 보조","조리원","배식의 달인","조리장","학관의 전설"],exchange:["새 교환학생","한국어 초급","한국어 중급","거의 관악인","명예 관악인"],
 gosi:["고시 새내기","독서실 주민","순공 장인","합격 유력","전설의 합격자"],alum:["졸업 1년차","선배님","대선배","기부왕","관악의 어른"],
 visitor:["견학 온 고1","견학 온 고2","수험생","합격 기운 충만","예비 새내기"],resident:["산책 초보","동네 산책러","관악 산책러","동네 반장","관악의 이웃"],
 pungsu:["풍수 견습","지관","풍수사","봉인 관리자","관악의 지킴"]};
const BASE={driver:{STA:5,INT:3,CHA:4,LUK:2},cat:{STA:4,INT:2,CHA:5,LUK:6},duck:{STA:4,INT:2,CHA:5,LUK:6},rider:{STA:6,INT:3,CHA:2,LUK:3},guard:{STA:5,INT:3,CHA:3,LUK:3},cook:{STA:5,INT:2,CHA:5,LUK:2},
 exchange:{STA:3,INT:4,CHA:4,LUK:3},gosi:{STA:2,INT:7,CHA:1,LUK:3},alum:{STA:2,INT:4,CHA:5,LUK:4},visitor:{STA:4,INT:3,CHA:3,LUK:5},resident:{STA:5,INT:2,CHA:5,LUK:3},pungsu:{STA:3,INT:5,CHA:3,LUK:6}};
const HEADS={duck:["자하연 오리 가족 완전체 목격담","빵 거절하는 오리, 관악당 화제"],driver:["셔틀 1호차, 오늘도 정시 운행","뛰어오는 학생 기다려 준 기사님 미담"],cat:["자하연 고양이 미모 화제","학관 뒤 그늘 명당 주인 바뀌었다"],
 rider:["301동까지 8분, 전설의 배달 기록","야식 콜 폭주한 시험 전날 밤"],guard:["새벽 순찰 덕에 열린 창문 닫혔다","공대 뒤 초소, 오늘도 '아무것도 없습니다'"],
 cook:["오늘 학관 국이 유난히 진했다는 후기","'한 국자 더' 미담 관악당 1위"],exchange:["교환학생이 학식 식판 탑 쌓기 성공","언어교환 모임 자리 모자라"],
 gosi:["중도 열람실 개근자 누구냐","컵밥 줄이 학식 줄을 이겼다"],alum:["어느 선배가 후배 밥 사 줬다는 미담","천원의 식사 기부함이 또 찼다"],
 visitor:["정문 앞 인증샷 줄 20m","견학 온 고등학생들 합격 기운 받아 갔다"],resident:["아침마다 오는 강아지 이름 뭐냐","버들골 산책 예절 지키는 주민 칭찬 글"],pungsu:["봉인 게이지가 올랐다는 알 수 없는 소문","정문 앞 할아버지 옆에 새 사람이 섰다"]};
const SKX=(id,n,d,tier,req,kind,cost,extra)=>({id,n,d,branch:"sig",tier,req,max:1,kind,cost:cost||0,...(extra||{})});
const stat=k=>X._.stat(k);
const SIG={
 cook:[SKX("ladle","국자 휘두르기","전투: 체력×5 피해",1,[],"active",15,{dmg:()=>stat("STA")*5}),SKX("warmrice","따뜻한 밥 한 공기","전투: 체력 35 회복",2,["ladle"],"active",15,{heal:35}),SKX("onemore","한 국자 더","주는 피해 10% 증가",3,["warmrice"],"passive")],
 exchange:[SKX("gesture","바디랭귀지","전투: 매력×4 피해",1,[],"active",12,{dmg:()=>stat("CHA")*4}),SKX("homefood","고향 음식","전투: 체력 30 회복",2,["gesture"],"active",14,{heal:30}),SKX("polyglot","두 언어로 생각하기","주는 피해 10% 증가",3,["homefood"],"passive")],
 gosi:[SKX("grit","집념","전투: 다음 3번 공격 1.5배",1,[],"active",15,{fx:{power:3}}),SKX("pastq","기출 폭격","전투: 지능×6 피해",2,["grit"],"active",25,{dmg:()=>stat("INT")*6}),SKX("cupbob","컵밥의 힘","받는 피해 15% 감소",3,["pastq"],"passive")],
 alum:[SKX("backthen","나 때는 말이야","전투: 상대 2턴 기절",1,[],"active",18,{fx:{stun:2}}),SKX("treat","밥 한 끼 사기","전투: 체력 35 회복",2,["backthen"],"active",15,{heal:35}),SKX("network","동문 인맥","주는 피해 10% 증가",3,["treat"],"passive")],
 visitor:[SKX("selfie","인증샷 플래시","전투: 상대 1턴 기절",1,[],"active",12,{fx:{stun:1}}),SKX("pray","합격 기원","전투: 운×6 피해",2,["selfie"],"active",18,{dmg:()=>stat("LUK")*6}),SKX("youth","수험생의 기세","주는 피해 10% 증가",3,["pray"],"passive")],
 resident:[SKX("bark","왈!","전투: 상대 공격력 30% 감소 (3턴)",1,[],"active",10,{fx:{weak:3}}),SKX("stroll","산책 한 바퀴","전투: 체력 30 회복",2,["bark"],"active",14,{heal:30}),SKX("routine","루틴의 힘","받는 피해 15% 감소",3,["stroll"],"passive")],
 pungsu:[SKX("vein","지맥 누르기","전투: 상대가 받는 피해 +40% (2턴)",1,[],"active",12,{fx:{vuln:2}}),SKX("water","수기 끌어오기","전투: 운×5+지능×2 피해",2,["vein"],"active",20,{dmg:()=>stat("LUK")*5+stat("INT")*2}),SKX("seal","봉인의 숨","전투: 3턴마다 체력 10 회복",3,["water"],"passive")]};

/* ───────── 신분 카탈로그: 손에 든 물건, 시작 지점, 약점, 해금 ───────── */
const metN=()=>G.npcs.reduce((a,n)=>a+(n.met?1:0),0);
const owned=id=>!!J.wallet[id]||(R&&R.started&&R.role===id);
const lvOf=id=>(R&&R.started&&R.role===id)?R.lv:(J.wallet[id]?J.wallet[id].lv:0);
const hikeStamps=()=>(R.role==="hiker"?R.stamps.size:((J.wallet.hiker||{}).stamps||[]).length);
const ringCount=()=>CAT.filter(c=>lvOf(c.id)>=3).length;
const CAT=[
 {id:"student",hand:"합격통지서",hi:"📜",from:"정문",weak:"길을 모른다, 수강신청, 시험기간",grp:"학내"},
 {id:"grad",hand:"실험 노트",hi:"📓",from:"대학원 기숙사 → 연구실",weak:"지도교수 호출, 일요일 자정 마감",grp:"학내"},
 {id:"prof",hand:"임용장",hi:"📄",from:"맡은 강의동 연구실",weak:"쌓이는 메일, 강의평가, 금요일 제안서 마감",grp:"학내"},
 {id:"staff",hand:"공무원증",hi:"🪪",from:"행정관(60동)",weak:"몰리는 민원, 학기 초 서류 더미, 18시면 창구 마감",grp:"학내",
  subs:[["support","학생지원과","학생과 처음 인사하면 인맥 +1 추가"],["facility","시설과","업무용 카트: 이동 속도 +15%"],["hq","본부","직책 수당: 날마다 2,000원"]]},
 {id:"hiker",hand:"등산 스틱",hi:"🥾",from:"관악산 입구",weak:"해가 지면 위험, 도서관, 연구동은 로비까지만",grp:"외부",
  subs:[["red","빨간 조끼 산악회","체력 소모 추가 15% 감소"],["neon","형광 조끼 산악회","운 +2"],["blue","파란 조끼 산악회","매력 +2"]]},
 {id:"rider",hand:"배달 헬멧",hi:"⛑️",from:"정문 라이더 대기소",weak:"시간 제한, 엘리베이터, 건물은 로비까지만",grp:"외부"},
 {id:"guard",hand:"손전등",hi:"🔦",from:"정문 초소",weak:"낮에는 할 일이 적다",grp:"학내",
  lock:"밤 10시 넘어 버들골에 가 보기",test:()=>J.meta.nightBudle>0,prog:()=>J.meta.nightBudle?"완료":"아직"},
 {id:"driver",hand:"운전대",hi:"🚌",from:"셔틀 1호차 운전석",weak:"배차 시간, 놓친 정류장 민원",grp:"학내",
  lock:"셔틀 5번 타기",test:()=>J.meta.rides>=5,prog:()=>`${Math.min(5,J.meta.rides)}/5`},
 {id:"cook",hand:"국자",hi:"🥄",from:"학생회관 식당",weak:"새벽 출근, 식사 시간에만 일이 몰린다",grp:"학내",
  lock:"학식 8번 먹기 (또는 천원의 아침 3번)",test:()=>J.meta.meals>=8||(M&&M.brk>=3),prog:()=>`${Math.min(8,J.meta.meals)}/8`},
 {id:"exchange",hand:"여권",hi:"🛂",from:"관악사",weak:"처음엔 말이 반쯤 안 들린다",grp:"학내",
  lock:"아는 사람 12명 만들기",test:()=>metN()>=12,prog:()=>`${Math.min(12,metN())}/12`},
 {id:"gosi",hand:"법전",hi:"📕",from:"중앙도서관",weak:"돈, 유혹, 계절 감각",grp:"외부",
  lock:"도서관에서 누적 180분 공부하기",test:()=>J.meta.study>=180,prog:()=>`${Math.min(180,Math.floor(J.meta.study))}/180분`},
 {id:"alum",hand:"졸업장",hi:"🎓",from:"정문 (홈커밍)",weak:"지금 지리를 모른다, 라떼 게이지",grp:"외부",
  lock:"어느 신분으로든 Lv 4 달성하기",test:()=>J.meta.maxLv>=4,prog:()=>`최고 Lv ${J.meta.maxLv}/4`},
 {id:"visitor",hand:"견학 명찰",hi:"🏷️",from:"정문 (관광버스)",weak:"선생님의 '집합!', 해가 지면 버스가 떠난다",grp:"외부",
  lock:"관광객과 3번 이야기하기",test:()=>J.meta.tourTalk>=3,prog:()=>`${Math.min(3,J.meta.tourTalk)}/3`},
 {id:"resident",hand:"산책 줄",hi:"🦮",from:"정문",weak:"강아지가 가고 싶은 데로 간다",grp:"외부",
  lock:"등산객으로 스탬프 3개 모으기",test:()=>hikeStamps()>=3,prog:()=>`${Math.min(3,hikeStamps())}/3`},
 {id:"cat",hand:"(아무것도 안 들었다. 고양이니까)",hi:"🐾",from:"자하연",weak:"건물 출입 불가, 사람 음식",grp:"히든",
  lock:"캠퍼스 고양이 3마리 모두 만나기",test:()=>G.P.dexC.size>=3,prog:()=>`${Math.min(3,G.P.dexC.size)}/3`},
 {id:"duck",hand:"(물갈퀴뿐이다. 오리니까)",hi:"🦆",from:"자하연",weak:"건물 출입 불가, 빵, 셔틀 도로",grp:"히든",
  lock:"자하연에 다섯 번 들르기",test:()=>J.meta.jaha>=5,prog:()=>`${Math.min(5,J.meta.jaha||0)}/5`},
 {id:"pungsu",hand:"나침반(패철)",hi:"🧭",from:"정문, 할아버지 옆",weak:"보이는 만큼 책임도 는다",grp:"히든",
  lock:"봉인의 고리 5개 (신분 5개를 Lv 3까지)",test:()=>ringCount()>=5,prog:()=>`${Math.min(5,ringCount())}/5`}
];
const catOf=id=>CAT.find(c=>c.id===id);
const isOpen=id=>ALLOPEN||J.unlocked.has(id)||owned(id);

/* ───────── 위치 도우미 ───────── */
const cen=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
const door=b=>b?(G.NODES[b.door]?[G.NODES[b.door][0],G.NODES[b.door][1]]:[b.c[0],b.c[1]]):null;
const engB=()=>{const l=G.LABS.filter(b=>b.c[1]>400);return l[0]||G.LABS[0]||G.LIB;};
const PT={gate:()=>[G.GATE[0],G.GATE[1]],jaha:()=>G.JAHA?cen(G.JAHA.p):null,budle:()=>G.BUDLE?cen(G.BUDLE.p):null,lib:()=>door(G.LIB),su:()=>door(G.SU),
 admin:()=>door(G.ADMIN),dorm:()=>door(G.DORMS[0]),eng:()=>door(engB()),food:()=>door(G.FOODS[0])};
const PN={gate:"정문",jaha:"자하연",budle:"버들골",lib:"중앙도서관 앞",su:"학생회관 앞",admin:"잔디광장(행정관 앞)",dorm:"관악사",eng:"공대 언덕",food:"식당 앞"};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const near=(c,r)=>!!c&&Math.hypot(G.P.x-c[0],G.P.z-c[1])<(r||26);
const night=()=>{const h=G.hourOf();return h>=21||h<5;};
const nightKey=()=>G.hourOf()<5?G.dayIdx()-1:G.dayIdx();
function moveTo(c){if(!c)return;const P=G.P;if(P.inside&&G.exitBuilding)G.exitBuilding();const f=G.freeSpot(c[0],c[1],c[0]+1,c[1]+1);P.x=f[0];P.z=f[1];P.mt=null;P.route=[];}
function setJobQuest(title,c,label){const P=G.P;P.quests=P.quests.filter(q=>!(q.rpg&&q.kind==="job"));
  if(c)P.quests.unshift({rpg:true,kind:"job",type:"rpg",target:{c:[c[0],c[1]],top:G.hAt(c[0],c[1])-6,label:label||"",point:true},title,from:{name:A.roleOf().name,rel:0},done:false});G.markSide();}
/* 선택지 카드: choices=[[label,fn→결과 문장]] */
function ask(title,sub,body,choices,after){cool=performance.now()+2500;G.cardOpen(title,sub||"",`<div class="evc"><p>${body}</p></div>`);
  choices.forEach(([lbl,fn],i)=>G.act(lbl,()=>{const out=fn();$("cbody").innerHTML=`<div class="evc"><p>${body}</p></div><p><b>${E(lbl)}</b> → ${E(out||"")}</p>`;$("cacts").innerHTML="";
    G.act("계속",()=>{G.closeCard();if(after)after();},true);A.renderUI();},i===0));}
const idle=()=>$("card").hidden&&!G.P.inside&&!G.P.riding&&performance.now()>cool;
const js=()=>J.s[R.role]||(J.s[R.role]={});
const hasId=(arr,id)=>arr.indexOf(id)>=0;

const JOB={};

/* ───────── 학관 조리원 ───────── */
const ORDERS=[["밥 많이 주세요! 오늘 체육 수업이라서요.","밥 한 주걱 더",["국을 더 붓는다","반찬을 뺀다"]],["국은 빼 주세요.","국 없이 담기",["국을 가득 담는다","밥을 뺀다"]],
 ["조금만 주세요. 남기기 싫어서요.","반만 담기",["평소대로 담는다","산처럼 쌓는다"]],["땅콩 알레르기가 있어요. 견과류 반찬은 빼 주세요.","견과류 반찬 빼기",["견과류 반찬을 듬뿍","못 들은 척한다"]],
 ["김치 많이요!","김치 듬뿍",["김치를 뺀다","국을 더 붓는다"]],["오늘 메뉴가 뭐예요?","메뉴 알려 주고 기본으로 담기",["말없이 담는다","모른다고 한다"]],
 ["(말없이 식판만 내민다. 이어폰을 꽂고 있다.)","기본으로 담기",["어깨를 두드려 깨운다","반만 담는다"]],["저… 한 국자만 더 주시면 안 돼요?","한 국자 더 🥄",["규정상 안 된다고 한다","못 들은 척한다"]],
 ["계란말이 한 조각만 더요. 오늘 생일이에요.","한 조각 더, 생일 축하해요",["생일은 증빙이 필요하다고 한다","계란말이를 뺀다"]]];
function mealNow(){const h=G.hourOf();return h>=7&&h<9.5?"아침":h>=11&&h<14?"점심":h>=17&&h<19.5?"저녁":null;}
function serve(b,i,ok,st){const s=js();const N=6;if(i>=N){const forgiven=ok<N&&s.prep>0&&ok===N-1;if(forgiven){s.prep--;ok=N;}const perfect=ok===N;
    s.served=(s.served||0)+ok;if(perfect)s.perfect=(s.perfect||0)+1;if(st.meal==="아침")s.brk=(s.brk||0)+1;s.regular=(s.regular||0)+st.reg;A.pay(30000);A.xp(20+ok*4,"배식");s.shift=G.dayIdx()+":"+st.meal;
    G.cardOpen("🍚 배식 끝",`${st.meal}, ${ok}/${N}명 만족`,`<p>${perfect?"한 명도 빠짐없이 원하는 대로 담아 줬다. 식판이 깨끗하게 돌아온다.":"몇 명은 고개를 갸웃하며 지나갔다. 그래도 줄은 끊기지 않았다."}${forgiven?" (미리 손질해 둔 재료 덕에 실수 하나를 만회했다.)":""}</p><p class="note">일당 30,000원, 단골 +${st.reg}</p>`);
    if(perfect&&rr()<0.6)G.post("익명",pk(["오늘 학관 배식 선생님 천사심","'한 국자 더' 진짜 해 주심. 눈물","학관 국이 유난히 진했다"]));G.act("앞치마 풀기",()=>G.renderBuildingCard(b),true);A.renderUI();return;}
  const o=pk(ORDERS);const opts=[o[1],...o[2]].sort(()=>rr()-.5);
  G.cardOpen("🍚 배식 중",`${st.meal}, 손님 ${i+1}/${N}`,`<p>"${E(o[0])}"</p>`);
  for(const t of opts)G.act(t,()=>{const good=t===o[1];if(good&&/한 국자 더|한 조각 더/.test(t))st.reg++;serve(b,i+1,ok+(good?1:0),st);});}
JOB.cook={
 start(){const s=js();s.served=s.served||0;s.prep=s.prep||0;G.P.tt=[];G.P.profOf=new Map();G.P.major=null;moveTo(PT.su());setJobQuest("🍚 식사 시간에 식당에서 배식 열기",PT.su(),"학생회관");},
 bcard(b){if(!(b.k==="food"||b===G.SU))return;const s=js(),m=mealNow();
   if(m&&s.shift!==G.dayIdx()+":"+m)G.act(`🍚 ${m} 배식 시작 (손님 6명)`,()=>serve(b,0,0,{meal:m,reg:0}),true);
   else if(!m)G.act("🥬 재료 손질 (30분, 다음 배식 실수 1번 만회)",()=>{G.skipMinutes(30);s.prep=Math.min(3,(s.prep||0)+1);A.xp(8,"손질");G.renderBuildingCard(b);});
   G.act("🍲 직원 식사 (무료, 체력 +40)",()=>{if(s.ate===G.dayIdx()+":"+Math.floor(G.hourOf()/6))return G.toast("방금 먹었어요");s.ate=G.dayIdx()+":"+Math.floor(G.hourOf()/6);A.st(40);G.toast("남은 반찬이 제일 맛있다. 체력 +40");});},
 tip(){const m=mealNow();return m?`${m} 배식 시간! 학생회관이나 식당 건물에 들어가 '배식 시작'.`:"식사 시간(7~9:30, 11~14, 17~19:30)이 아니면 식당에서 재료를 손질해 두세요.";},
 rows(){const s=js();return [["배식",(s.served||0)+"명"],["단골",(s.regular||0)+"명"],["완벽",(s.perfect||0)+"회"],["손질",(s.prep||0)+"번 남음"]];},
 goal(k){const s=js();return {served:s.served||0,regular:s.regular||0,perfect:s.perfect||0,brk:s.brk||0}[k];},
 intro(){return `<p>천원의 아침은 2015년 학생회관 식당에서 시작됐습니다. 오늘은 당신이 국자를 잡습니다.</p>`;}};

/* ───────── 교환학생 ───────── */
const BUCKET=[["meal","학식 먹어 보기",()=>Object.keys(G.P.ateMeal||{}).length>0],["bus","셔틀 타 보기",()=>!!G.P.riding],["gate","정문 '샤' 앞에서 사진",()=>near(PT.gate(),45)],
 ["lib","중앙도서관 들어가 보기",()=>G.P.inside===G.LIB],["jaha","자하연 한 바퀴",()=>near(PT.jaha(),45)],["budle","버들골 잔디에 앉기",()=>near(PT.budle(),60)],
 ["hill","공대 언덕 올라가 보기",()=>G.P.z>650&&!G.P.riding],["cat","캠퍼스 고양이 만나기",()=>G.P.dexC.size>0]];
function garble(txt,kor){const p=cl((70-kor)/100,0,0.65);if(p<=0)return txt;return txt.replace(/[가-힣]/g,ch=>rr()<p?"▒":ch);}
JOB.exchange={
 start(){const s=js(),P=G.P;s.kor=s.kor==null?10:s.kor;s.bucket=s.bucket||[];s.xch=s.xch||0;
   if(!s.tt){P.tt=G.buildTT(c=>G.isUG(c)&&c.cap>=20,6,2);s.tt=true;}P.profOf=new Map();P.major="교환학생";moveTo(PT.dorm());setJobQuest("🌍 관악 버킷리스트 채우기",PT.gate(),"정문");},
 tick(){const s=js();for(const [id,n,f] of BUCKET){if(hasId(s.bucket,id))continue;let ok=false;try{ok=f();}catch(_){}if(ok){s.bucket.push(id);A.xp(20,"버킷리스트");G.toast(`버킷리스트 ✔ ${n} (${s.bucket.length}/${BUCKET.length})`);}}},
 minute(){const s=js();if(R.cnt.attend>(s.att||0)){s.kor=cl(s.kor+3*(R.cnt.attend-(s.att||0)),0,100);s.att=R.cnt.attend;}},
 talk(t){const s=js();const p=$("cbody").querySelector("p");if(p&&!p.dataset.g){p.dataset.g=1;p.textContent=garble(p.textContent,s.kor);}
   if(t._kd!==G.dayIdx()){t._kd=G.dayIdx();s.kor=cl(s.kor+2,0,100);}
   if(/fresh|senior|grad|club/.test(t.arch)&&t._xd!==G.dayIdx())G.act("🗣️ 언어교환 (20분)",()=>{t._xd=G.dayIdx();G.skipMinutes(20);s.kor=cl(s.kor+6,0,100);s.xch++;t.rel=(t.rel||0)+1;A.xp(12,"언어교환");
     $("cbody").innerHTML=`<p>${E(pk(["\"'밥약'은 밥 약속이에요. 선배가 사는 거예요.\"","\"건물은 이름 말고 번호로 불러요. 301동, 이렇게.\"","\"'샤'는 사실 ㄱ, ㅅ, ㄷ이에요.\"","\"학식은 '학생 식당'의 줄임말이에요. 다 줄여요, 우리는.\""]))}</p><p class="note">한국어 실력 ${Math.round(s.kor)}, 대신 내 나라 말로 인사하는 법을 알려 줬다.</p>`;$("cacts").innerHTML="";G.act("닫기",G.closeCard,true);A.renderUI();});},
 tip(){const s=js();const nx=BUCKET.find(b=>!hasId(s.bucket,b[0]));return `한국어 ${Math.round(s.kor)}/100. 사람들과 이야기하고 언어교환을 하면 말이 또렷해져요.${nx?" 다음 버킷리스트: "+nx[1]+".":""}`;},
 rows(){const s=js();return [["한국어",Math.round(s.kor||0)],["버킷리스트",(s.bucket||[]).length+"/"+BUCKET.length],["언어교환",(s.xch||0)+"회"],["출석",R.cnt.attend+"회"]];},
 goal(k){const s=js();return {kor:Math.round(s.kor||0),bucket:(s.bucket||[]).length,xch:s.xch||0}[k];},
 intro(){return `<p>버킷리스트: ${BUCKET.map(b=>E(b[1])).join(", ")}.</p><p class="note">처음엔 대화가 군데군데 ▒로 보입니다. 고장이 아니에요.</p>`;}};

/* ───────── 고시생 ───────── */
JOB.gosi={
 start(){const s=js();s.prog=s.prog||0;s.streak=s.streak||0;s.lastDay=s.lastDay==null?-9:s.lastDay;G.P.tt=[];G.P.profOf=new Map();G.P.major=null;moveTo(PT.lib());setJobQuest("📚 중앙도서관에서 순공",PT.lib(),"중앙도서관");},
 bcard(b){const s=js();
   if(b.k==="library"){const mul=1+0.25*Math.min(6,s.streak);G.act(`📚 순공 2시간 (집념 ×${mul.toFixed(2)})`,()=>{const d=G.dayIdx();if(s.lastDay!==d){s.streak=s.lastDay===d-1?s.streak+1:1;s.lastDay=d;}
       G.skipMinutes(120);A.st(-12);const g=6*(1+0.25*Math.min(6,s.streak));s.prog=cl(s.prog+g,0,100);A.xp(18,"순공");G.toast(`진도 +${g.toFixed(1)}%, 연속 ${s.streak}일째`);if(s.prog>=100&&!s.done){s.done=true;try{X._story.giveTitle("순공 장인");}catch(_){}}G.renderBuildingCard(b);},true);
     if(G.wday()===4&&s.mockDay!==G.dayIdx())G.act("📝 금요 모의고사 (3시간)",()=>{s.mockDay=G.dayIdx();G.skipMinutes(180);A.st(-20);s.mock=(s.mock||0)+1;const sc=Math.round(cl(35+s.prog*0.55+rr()*14+stat("LUK"),0,100));A.xp(30+Math.round(sc/4),"모의고사");
       G.cardOpen("📝 모의고사 결과",sc+"점",`<p>${sc>=80?"합격선을 넘었다. 답안지를 접어 가방 깊숙이 넣었다.":sc>=60?"아슬아슬하다. 틀린 문제는 전부 지난주에 본 것이다.":"아직 멀었다. 오답 노트가 한 권 더 생겼다."}</p>`);G.act("다시 자리로",()=>G.renderBuildingCard(b),true);});}
   if(b.k==="food"||b===G.SU)G.act("🍱 컵밥으로 때우기 (3,000원, 10분)",()=>{G.P.pay-=3000;G.skipMinutes(10);A.st(35);s.cup=(s.cup||0)+1;G.toast("컵밥 "+s.cup+"그릇째. 체력 +35");G.renderBuildingCard(b);});},
 newDay(){const s=js();if(s.lastDay<G.dayIdx()-1&&s.streak>0){s.streak=0;G.toast("어제 공부를 걸렀다. 집념이 흩어졌다");}},
 tip(){const s=js();return `진도 ${Math.floor(s.prog||0)}%, 연속 ${s.streak||0}일. 도서관에서 '순공 2시간'. 하루라도 거르면 집념이 0으로.${G.wday()===4?" 오늘은 금요일, 모의고사 날!":""}`;},
 rows(){const s=js();return [["진도",Math.floor(s.prog||0)+"%"],["연속",(s.streak||0)+"일"],["모의고사",(s.mock||0)+"회"],["컵밥",(s.cup||0)+"그릇"]];},
 goal(k){const s=js();return {prog:Math.floor(s.prog||0),streak:s.streak||0,mock:s.mock||0,cup:s.cup||0}[k];},
 intro(){return `<p>집념: 연속으로 공부한 날마다 진도 속도 +25% (최대 6일). 금요일에는 도서관에서 모의고사를 볼 수 있어요.</p>`;}};

/* ───────── 동문 ───────── */
const MEMO=[["gate","정문","정문 조형물은 '샤'가 아니라 ㄱ, ㅅ, ㄷ이다. 개교 60주년이던 2006년에 색을 입히고 불을 달았다. 나 때는 밤이면 그냥 시커먼 철 구조물이었다."],
 ["jaha","자하연","이 연못에는 2000년대 초반까지 오작교라는 다리가 있었다. 요즘 후배들은 거의 모른다. 얼마 전엔 학생들이 실뭉치로 다리를 다시 이어 봤다고 한다."],
 ["lib","중앙도서관 앞","새 도서관 건물이 옛 중도를 감싸듯 들어서기 전에는 열람실 자리가 훨씬 모자랐다. 가방으로 자리 맡는 풍경만은 그대로다."],
 ["su","학생회관","천 원짜리 아침은 2015년에 생겼다. 나 때는 없었다. 있었으면 1교시에 덜 졸았을 텐데."],
 ["admin","잔디광장","행정관 앞 잔디는 한때 밟으면 안 되는 '총장잔디'였다. 2022년에 누구나 쉬는 잔디광장이 됐다. 지금은 요가 수업을 한다."],
 ["budle","버들골","이 캠퍼스 자리는 원래 골프장이었다. 1975년에 흩어져 있던 단과대들이 관악으로 모였다. 숲에서 녹슨 골프공이 나오는 이유다."]];
JOB.alum={
 start(){const s=js();s.memo=s.memo||[];s.latte=s.latte||0;s.treat=s.treat||0;s.donate=s.donate||0;G.P.tt=[];G.P.profOf=new Map();G.P.major=null;moveTo(PT.gate());if(!s.gift){s.gift=true;A.pay(80000);G.toast("직장인의 지갑: 관악페이 +80,000원");}alumSync();},
 tick(){const s=js();if(!idle())return;for(const [id,n,txt] of MEMO){if(hasId(s.memo,id)||!near(PT[id](),34))continue;s.memo.push(id);alumSync();
     ask("🎓 나 때는… "+n,"추억의 장소 "+s.memo.length+"/"+MEMO.length,E(txt),[
      ["조용히 추억한다",()=>{s.latte=cl(s.latte-5,0,100);A.xp(22,"추억");return "혼자 웃었다. 지나가던 학생이 이상하게 쳐다봤다.";}],
      ["지나가는 후배를 붙잡고 들려준다",()=>{s.latte=cl(s.latte+18,0,100);A.xp(14,"추억");G.P.rep+=1;return `"아… 네, 선배님." 라떼 게이지 ${Math.round(s.latte)}. 인맥 +1`;}]]);
     if(s.memo.length===MEMO.length)try{X._story.giveTitle("관악의 산증인");}catch(_){}return;}
   if(s.latte>=70&&rr()<0.02){s.latte-=25;G.P.rep=Math.max(0,G.P.rep-1);G.toast("후배들이 슬슬 자리를 피한다. 라떼가 너무 진했다 (인맥 −1)");}},
 talk(t){const s=js();if(/fresh|senior|grad|club/.test(t.arch)&&t._td!==G.dayIdx())G.act("🍚 밥 사주기 (−8,000원)",()=>{if(G.P.pay<Cheat.need(8000))return G.toast("관악페이가 모자라요");t._td=G.dayIdx();G.P.pay-=8000;s.treat++;t.rel=(t.rel||0)+3;s.latte=cl(s.latte-6,0,100);A.xp(18,"밥약");
     $("cbody").innerHTML=`<p>"선배님 잘 먹겠습니다!" 밥을 먹는 동안은 묻는 말에만 대답했다. 그게 제일 좋은 선배라고 들었다.</p><p class="note">친밀도 +3, 라떼 게이지 ${Math.round(s.latte)}</p>`;$("cacts").innerHTML="";G.act("닫기",G.closeCard,true);A.renderUI();});},
 bcard(b){const s=js();if(b===G.SU)G.act("💝 천원의 식사에 기부 (10,000원)",()=>{if(G.P.pay<Cheat.need(10000))return G.toast("관악페이가 모자라요");G.P.pay-=10000;s.donate+=10000;G.P.rep+=2;A.xp(15,"기부");G.toast("후배 열 명의 아침이 됐다. 인맥 +2");if(s.donate>=30000)G.badge("donor","천원의 식사 기부자");G.renderBuildingCard(b);});},
 tip(){const s=js();const nx=MEMO.find(m=>!hasId(s.memo,m[0]));return (nx?`다음 추억의 장소: ${nx[1]}. `:"추억의 장소를 다 돌았어요. ")+`라떼 게이지 ${Math.round(s.latte||0)} (50 넘으면 주의).`;},
 rows(){const s=js();return [["추억",(s.memo||[]).length+"/"+MEMO.length],["밥 사주기",(s.treat||0)+"번"],["기부",won(s.donate||0)],["라떼",Math.round(s.latte||0)]];},
 goal(k){const s=js();return {memo:(s.memo||[]).length,treat:s.treat||0,donate:s.donate||0,latteLow:(s.memo||[]).length>=3&&(s.latte||0)<=50?1:0}[k];},
 intro(){return `<p>추억의 장소: ${MEMO.map(m=>E(m[1])).join(", ")}. 후배에게 들려주면 인맥이 오르지만 라떼 게이지도 찹니다.</p>`;}};
function alumSync(){const s=js();const nx=MEMO.find(m=>!hasId(s.memo,m[0]));if(nx)setJobQuest("🎓 추억의 장소: "+nx[1],PT[nx[0]](),nx[1]);else setJobQuest("",null);}

/* ───────── 견학생 ───────── */
const SHOTS=[["gate","정문"],["lib","중앙도서관"],["jaha","자하연"],["admin","잔디광장"],["su","학생회관"],["eng","공대 언덕"]];
const TIPS=["\"비법은 없고… 잠을 줄이지 마. 진짜야.\"","\"오답 노트는 예쁘게 쓰는 게 아니라 다시 보는 거야.\"","\"학식 맛있어. 그거 먹으러 온다고 생각해.\"","\"합격하면 건물 번호부터 외워. 301동이 제일 멀어.\"","\"수강신청은 입시보다 어렵다. 각오해.\"","\"떨어져도 길은 많더라. 근데 일단 붙고 얘기하자.\""];
const GATHER=[10.5,13,15.5];
JOB.visitor={
 start(){const s=js();s.photos=s.photos||[];s.giun=s.giun||0;s.ask=s.ask||0;s.gathers=s.gathers||0;G.P.tt=[];G.P.profOf=new Map();G.P.major=null;moveTo(PT.gate());visSync();},
 tick(){const s=js();
   if(s.call&&G.t>s.call.due){s.call=null;s.late=(s.late||0)+1;s.giun=cl(s.giun-10,0,200);G.toast("집합에 늦었다! 선생님 눈초리… 합격 기운 −10");visSync();}
   if(s.call&&near(PT.su(),40)){s.call=null;s.gathers++;s.giun+=8;A.xp(18,"집합");G.toast(`집합 성공 (${s.gathers}번째). 인원 점검 끝! 합격 기운 +8`);visSync();}
   if(!idle())return;for(const [id,n] of SHOTS){if(hasId(s.photos,id)||!near(PT[id](),34))continue;s.photos.push(id);s.giun+=12;A.xp(16,"인증샷");G.toast(`📸 ${n} 인증샷! 합격 기운 +12 (${s.photos.length}/${SHOTS.length})`);
     if(id==="gate")G.post("익명","정문 앞에 교복 입은 애들 단체 사진 찍는 중. 귀엽다");if(s.photos.length===SHOTS.length)try{X._story.giveTitle("예비 새내기");}catch(_){}visSync();return;}},
 minute(m){const s=js();const md=m%1440;for(const h of GATHER)if(md===Math.round(h*60)&&!s.call){s.call={due:G.t+45};G.toast("📣 선생님: \"집합! 45분 안에 학생회관 앞으로!\"");visSync();}
   if(md===18*60)G.toast("해가 진다. 관광버스가 곧 떠난다. 오늘 견학은 여기까지!");},
 talk(t){const s=js();if(/fresh|senior|grad/.test(t.arch)&&t._ad!==G.dayIdx())G.act("❓ 공부 비법 묻기",()=>{t._ad=G.dayIdx();s.ask++;s.giun+=5;A.xp(10,"질문");$("cbody").innerHTML=`<p>${E(pk(TIPS))}</p><p class="note">합격 기운 +5</p>`;$("cacts").innerHTML="";G.act("닫기",G.closeCard,true);A.renderUI();});},
 bcard(b){$("cbody").insertAdjacentHTML("beforeend",`<p class="note">🏷️ 견학 명찰로는 구경만 할 수 있어요.</p>`);stripActs(/공부하기|자기$/);},
 tip(){const s=js();if(s.call)return `집합! 학생회관 앞으로 ${Math.max(0,Math.ceil(s.call.due-G.t))}분 안에.`;const nx=SHOTS.find(x=>!hasId(s.photos,x[0]));return nx?`다음 인증샷: ${nx[1]}. 재학생에게 말을 걸어 공부 비법도 물어보세요.`:"인증샷을 다 찍었어요! 재학생에게 질문하며 기운을 모으세요.";},
 rows(){const s=js();return [["인증샷",(s.photos||[]).length+"/"+SHOTS.length],["합격 기운",Math.round(s.giun||0)],["질문",(s.ask||0)+"번"],["집합",(s.gathers||0)+"번"]];},
 goal(k){const s=js();return {photos:(s.photos||[]).length,giun:Math.round(s.giun||0),ask:s.ask||0,gather:s.gathers||0}[k];},
 intro(){return `<p>인증샷 명소: ${SHOTS.map(x=>E(x[1])).join(", ")}. 선생님은 10:30, 13:00, 15:30에 학생회관 앞으로 집합을 겁니다.</p>`;}};
function visSync(){const s=js();if(s.call)return setJobQuest("📣 집합! 학생회관 앞으로",PT.su(),"학생회관");const nx=SHOTS.find(x=>!hasId(s.photos,x[0]));if(nx)setJobQuest("📸 인증샷: "+nx[1],PT[nx[0]](),nx[1]);else setJobQuest("",null);}

/* ───────── 동네 주민 ───────── */
const WALK=["jaha","admin","budle","gate"];
const DOGN=["보리","콩이","두부","초코","호두","감자"];
function dogSpot(id){const s=js(),dn=s.dog;
  if(id==="budle"&&rr()<0.6)return ask("🐕 산책: 버들골","저쪽에 들개 무리",`버들골 가장자리에 들개 몇 마리가 보인다. ${E(dn)}의 귀가 쫑긋 선다. 짖기 직전이다.`,[
    ["줄을 짧게 잡고 눈을 피한 채 천천히 옆길로",()=>{s.calm=(s.calm||0)+1;A.xp(20,"침착");return `${dn}를 달래며 돌아갔다. 들개들은 관심 없다는 듯 누웠다.`;}],
    ["간식을 반대쪽에 내려놓고 조용히 물러나기",()=>{s.calm=(s.calm||0)+1;A.xp(18,"침착");return "들개들의 시선이 간식으로 갔다. 그 틈에 빠져나왔다.";}],
    ["뒤돌아 뛴다",()=>{A.st(-20);return `뛰면 쫓아온다. ${dn}가 먼저 지쳐서 안고 내려왔다. 체력 −20. 다음엔 뛰지 말자.`;}]]);
  const ev=pk([["냄새 맡기",`${dn}가 가로등 밑에서 꼼짝도 안 한다. 중요한 소식이 적혀 있는 모양이다.`,[["기다려 준다 (5분)",()=>{G.skipMinutes(5);A.xp(10);return "소식을 다 읽었다. 답장도 남겼다.";}],["살살 끌어 본다",()=>{A.xp(6);return `${dn}가 한숨을 쉬었다. 개도 한숨을 쉰다.`;}]]],
   ["학생들",`"어머, 강아지다!" 학생 셋이 쪼그려 앉는다. ${dn}는 이미 배를 보이고 있다.`,[["인사시켜 준다",()=>{s.greet=(s.greet||0)+2;G.P.rep+=1;A.xp(12);return "이웃 인사 +2, 인맥 +1. 시험기간의 유일한 낙이라고 했다.";}],["갈 길이 바쁘다",()=>{A.xp(4);return `${dn}가 세 번 뒤돌아봤다.`;}]]],
   ["다른 길",`${dn}가 갑자기 반대쪽 오르막으로 가고 싶어 한다. 눈빛이 단호하다.`,[["오늘은 네가 대장이다",()=>{A.st(-8);A.xp(14);return "오르막을 한 번 더 올랐다. 체력 −8. 강아지는 행복하다.";}],["원래 코스로 설득한다",()=>{A.xp(8);return "간식 하나로 합의를 봤다.";}]]]]);
  ask("🐕 산책: "+PN[id],ev[0],E(ev[1]),ev[2]);}
JOB.resident={
 start(){const s=js();s.dog=s.dog||pk(DOGN);s.walks=s.walks||0;s.streak=s.streak||0;s.greet=s.greet||0;G.P.tt=[];G.P.profOf=new Map();G.P.major=null;moveTo(PT.gate());resSync();},
 tick(){const s=js();const d=G.dayIdx();if(s.walkDay!==d&&!s.on&&G.hourOf()>=5){s.on=true;s.idx=0;resSync();}
   if(!s.on||!idle())return;const id=WALK[s.idx];if(!near(PT[id](),34))return;s.idx++;
   if(s.idx>=WALK.length){s.on=false;s.walkDay=d;s.walks++;const h=Math.floor(G.hourOf());s.streak=(s.lastDay===d-1&&Math.abs(h-(s.lastH||0))<=1)?s.streak+1:1;s.lastDay=d;s.lastH=h;A.xp(40+5*s.streak,"산책 완주");A.st(10);
     G.toast(`산책 완주! ${s.dog}가 만족했다, 루틴 ${s.streak}일째`);if(s.streak===3)G.post("익명",`아침마다 오는 강아지 이름 ${s.dog}래. 드디어 알아냄`);resSync();return;}
   resSync();dogSpot(id);},
 talk(t){const s=js();if(t._gd!==G.dayIdx()){t._gd=G.dayIdx();s.greet++;}},
 bcard(b){$("cbody").insertAdjacentHTML("beforeend",`<p class="note">🐕 ${E(js().dog)}는 문 앞에서 기다립니다. 금방 나오세요.</p>`);stripActs(/공부하기|자기$/);},
 tip(){const s=js();return s.on?`산책 ${s.idx}/${WALK.length}: 다음은 ${PN[WALK[s.idx]]}. 어제와 같은 시간대에 끝내면 루틴 +1.`:"오늘 산책은 끝! 내일 같은 시간에 또 만나요. 사람들과 인사하면 이웃이 늘어요.";},
 rows(){const s=js();return [["강아지",s.dog||"-"],["산책",(s.walks||0)+"회"],["루틴",(s.streak||0)+"일"],["이웃",(s.greet||0)+"명"]];},
 goal(k){const s=js();return {walks:s.walks||0,routine:s.streak||0,greet:s.greet||0,calm:s.calm||0}[k];},
 intro(){return `<p>오늘의 산책 친구는 <b>${E(js().dog)}</b>. 코스: ${WALK.map(k=>E(PN[k])).join(" → ")}.</p><p class="note">들개를 만나면 뛰지 않습니다. 눈을 피하고 천천히 옆길로.</p>`;}};
function resSync(){const s=js();if(s.on&&WALK[s.idx])setJobQuest(`🐕 산책 ${s.idx+1}/${WALK.length}: ${PN[WALK[s.idx]]}`,PT[WALK[s.idx]](),PN[WALK[s.idx]]);else setJobQuest("",null);}
function dogOn(on){
  const P=G.P;
  if(dogSprite){
    if(on&&dogSprite.parent===P.obj)return;
    dogSprite.removeFromParent();
    dogSprite.material.map?.dispose();
    dogSprite.material.dispose();
    dogSprite=null;
  }
  if(!on)return;
  try{dogSprite=G.makeLabel("🐕");dogSprite.scale.multiplyScalar(0.55);dogSprite.position.set(1.3,0.9,0.4);P.obj.add(dogSprite);}catch(_){}
}

/* ───────── 풍수사 (히든) ───────── */
const VEIN=[["gate","정문","열쇠 모양의 쇠붙이가 산을 향해 서 있다. 차갑고 단단한 기운.","금(金)"],["jaha","자하연","관악산에서 내려온 물이 고여 노을빛을 받는다. 불을 식히는 기운.","수(水)"],
 ["lib","중앙도서관 앞","종이와 나무 책상, 자라는 사람들. 위로 뻗는 기운.","목(木)"],["budle","버들골","잔디가 덮은 너른 흙. 모든 것을 받아 주는 기운.","토(土)"],["eng","공대 언덕","산과 가장 가까운 곳. 해가 제일 먼저 닿는 자리. 뜨거운 기운.","화(火)"]];
const OHENG=["금(金)","수(水)","목(木)","토(土)","화(火)"];
function sealNow(){const ns=G.npcs;let st=0;for(const n of ns){const k=n.loc&&n.loc.k;if(k==="library"||k==="lecture"||k==="lab")st++;}const h=G.hourOf();const base=ns.length?st/ns.length:0;return Math.round(cl(28+base*95+(h>=9&&h<18?6:0),5,100));}
JOB.pungsu={
 start(){const s=js();s.veins=s.veins||[];s.mend=s.mend||0;G.P.tt=[];G.P.profOf=new Map();G.P.major=null;moveTo(PT.gate());punSync();},
 tick(){const s=js();s.seal=sealNow();if(s.seal>=70)s.hi=1;if(!idle())return;
   for(const [id,n,txt,ans] of VEIN){if(!near(PT[id](),34))continue;
     if(!hasId(s.veins,id)){s.veins.push(id);punSync();const opts=[ans,...OHENG.filter(o=>o!==ans).sort(()=>rr()-.5).slice(0,2)].sort(()=>rr()-.5);
       return ask("🧭 지맥: "+n,"패철의 바늘이 떤다",E(txt)+" 이곳의 기운은?",opts.map(o=>[o,()=>{if(o===ans){s.mend++;A.xp(35,"지맥");return "바늘이 멎었다. 맞게 읽었다. 봉인 보강 +1";}A.xp(12);return `바늘이 헛돈다. 이곳은 ${ans}의 자리다. 그래도 지맥은 찾았다.`;}]),()=>{if(s.veins.length===VEIN.length)try{X._story.giveTitle("관악 풍수사");}catch(_){}});}
     if(s.seal<55&&s.mendKey!==G.dayIdx()+":"+id){s.mendKey=G.dayIdx()+":"+id;s.mend++;A.xp(25,"봉인 보강");cool=performance.now()+2500;G.toast(`${n}의 지맥을 다독였다. 봉인이 약한 시간에 한 보강 (+1)`);return;}}},
 tip(){const s=js();const nx=VEIN.find(v=>!hasId(s.veins||[],v[0]));return `봉인 ${s.seal||sealNow()}%. 공부하는 사람이 많을수록 차오른다. ${nx?"다음 지맥: "+nx[1]+".":"밤이나 주말처럼 봉인이 55% 아래일 때 지맥을 찾아가 보강하세요."}`;},
 rows(){const s=js();return [["봉인",(s.seal||sealNow())+"%"],["지맥",(s.veins||[]).length+"/"+VEIN.length],["보강",(s.mend||0)+"회"],["고리",ringCount()+"개"]];},
 goal(k){const s=js();return {veins:(s.veins||[]).length,mend:s.mend||0,sealHi:s.hi?1:0}[k];},
 intro(){return `<p>풍수 속설에 관악산은 불기운이 센 산입니다. 이 게임에서는 캠퍼스가 그 불을 누르는 봉인이고, 사람들의 공부가 봉인을 채웁니다. (속설을 빌린 게임 설정입니다.)</p><p>지금 봉인: <b>${sealNow()}%</b></p>`;}};
function punSync(){const s=js();const nx=VEIN.find(v=>!hasId(s.veins,v[0]));if(nx)setJobQuest("🧭 지맥 읽기: "+nx[1],PT[nx[0]](),nx[1]);else setJobQuest("",null);}

/* 기존 역할에 붙는 약점, 부업 */
function stripActs(re){for(const b of [...$("cacts").querySelectorAll("button")])if(re.test(b.textContent))b.remove();}
function commonBcard(b){
  if(R.role==="hiker"&&(b.k==="library"||b.k==="lab")){$("cbody").insertAdjacentHTML("beforeend",`<p class="note">🥾 방문증으로는 로비까지만. 화장실은 쓸 수 있다. 등산객에게 가장 중요한 정보다.</p>`);stripActs(/공부하기/);}
  if(/student|exchange/.test(R.role)&&b.k==="library"&&J.gigDay!==G.dayIdx())G.act("📗 근로장학: 서가 정리 (1시간, +9,000원)",()=>{J.gigDay=G.dayIdx();G.skipMinutes(60);A.pay(9000);A.st(-6);A.xp(10,"근로");G.toast("책 수레 세 대를 비웠다. +9,000원");G.renderBuildingCard(b);});}

/* ───────── 같은 사건, 다른 풀이 ───────── */
const byRole=map=>map[R.role]||map._;
const CROSS=[
 {id:"x_lawn",t:"잔디광장 한가운데",b:"행정관 앞 잔디광장. 가로지르면 3분이 줄어든다. 예전엔 밟으면 안 되는 '총장잔디'였다는 자리다.",when:()=>near(PT.admin(),160)&&G.hourOf()>=8&&G.hourOf()<20,
  get ch(){return byRole({
   _:[["가로질러 걷는다",()=>{A.xp(8);return "아무도 뭐라 하지 않는다. 2022년부터는 누구나 쉬는 광장이다.";}],["그래도 돌아간다",()=>{A.xp(5);return "습관은 무섭다.";}]],
   staff:[["가로질러 걷는다",()=>{A.xp(8);return "발이 잠깐 멈칫했다. 선배 직원들은 여기서 호루라기를 불었다고 했다.";}],["잔디 상태를 점검한다 (업무)",()=>{A.xp(14);return "축제 뒤라 듬성듬성하다. 시설과에 보식 요청 공문을 올렸다.";}]],
   prof:[["가로질러 걷는다",()=>{A.xp(8);return "학생들이 인사한다. 요가 수업 한가운데를 지나온 걸 뒤늦게 알았다.";}],["잔디에 앉아 야외 수업을 상상한다",()=>{A.xp(12);return "다음 주 날씨가 좋으면 해 볼까. 강의평가가 오를지도 모른다.";}]],
   hiker:[["\"여기도 등산로 아니었소?\"",()=>{A.xp(12);return "스틱 소리를 내며 가로질렀다. 돗자리 편 학생들이 길을 터 줬다.";}],["잔디에서 오이를 꺼낸다",()=>{A.st(12);return "등산의 절반은 간식이다. 체력 +12";}]],
   cat:[["한가운데 눕는다",()=>{A.st(15);A.xp(10);return "아무도 쫓아내지 못한다. 사진만 열두 장 찍혔다. 체력 +15";}],["요가 매트 위에 올라간다",()=>{A.xp(14);return "강사님이 '오늘의 선생님'이라고 소개했다.";}]],
   duck:[["뒤뚱뒤뚱 가로지른다",()=>{A.xp(12);return "요가 수업이 잠깐 멈췄다. 전원이 휴대폰을 꺼냈다.";}],["잔디에서 벌레를 찾는다",()=>{A.st(10);return "빵보다 훨씬 낫다. 체력 +10";}]],
   alum:[["\"나 때는 여기 못 밟았어\"",()=>{const s=js();s.latte=cl((s.latte||0)+10,0,100);A.xp(10);return "옆의 후배가 '아 네…' 했다. 라떼 게이지 +10";}],["말없이 한 번 밟아 본다",()=>{A.xp(16);return "이십 년 만의 소원 성취. 생각보다 푹신하다.";}]],
   guard:[["테두리를 따라 순찰한다",()=>{A.xp(10);return "밤에 누가 두고 간 돗자리를 분실물로 접수했다.";}],["가로질러 걷는다",()=>{A.xp(8);return "이제는 지킬 잔디가 아니라 지킬 사람들이 있다.";}]],
   visitor:[["잔디에서 단체 점프샷",()=>{const s=js();s.giun=(s.giun||0)+6;A.xp(10);return "일곱 번 만에 전원이 떴다. 합격 기운 +6";}],["가로질러 걷는다",()=>{A.xp(8);return "대학생이 된 기분이 3분쯤 들었다.";}]]});}},
 {id:"x_bunker",t:"공대 뒤편의 초소",b:"공대 뒤 산자락에 작은 초소와 철문이 있다. 지나가는 사람마다 한 번씩 쳐다본다. 지하에 로봇이 있다는 소문이 수십 년째 돈다.",when:()=>G.P.z>600&&!G.P.inside,
  get ch(){return byRole({
   _:[["경비에게 물어본다",()=>{A.xp(8);return "\"여기엔 아무것도 없습니다.\" 열 번을 물어도 같았다.";}],["그냥 지나간다",()=>{A.xp(4);return "궁금한 채로 사는 것도 관악의 전통이다.";}]],
   staff:[["협조 공문을 보내 본다",()=>{A.xp(14);return "3주 뒤 회신이 왔다. '해당 없음.' 문서 번호만 남았다.";}],["그냥 지나간다",()=>{A.xp(4);return "창구에 기다리는 사람이 있다. 궁금증은 내일로.";}]],
   prof:[["동료 교수에게 물어본다",()=>{A.xp(10);return "\"좋은 질문입니다.\" 그리고 화제가 연구비로 넘어갔다.";}],["그냥 지나간다",()=>{A.xp(4);return "내 연구 분야가 아니다.";}]],
   hiker:[["산 쪽에서 내려와 뒤편으로 가 본다",()=>{A.xp(12);A.st(-6);return "한참 돌아 도착한 곳에 같은 경비가 서 있었다. \"여기엔 아무것도 없습니다.\"";}],["그냥 지나간다",()=>{A.xp(4);return "등산로가 아니면 관심 없다.";}]],
   rider:[["\"배달 왔는데요\"",()=>{A.xp(12);return "\"시킨 사람 없습니다.\" 문은 열리지 않았다. 주소를 다시 봤다. 302동이었다.";}],["그냥 지나간다",()=>{A.xp(4);return "콜이 밀려 있다.";}]],
   cat:[["철문 밑 틈으로 들여다본다",()=>{A.xp(14);return "어둡고, 서늘하고, 정말로 아무것도 없었다. 아마도.";}],["경비 무릎에 올라간다",()=>{A.xp(12);A.st(8);return "\"…너는 봐준다.\" 처음으로 다른 대사가 나왔다.";}]],
   guard:[["교대 근무자에게 인수인계를 받는다",()=>{A.xp(12);return "인수인계 사항은 한 줄이었다. '아무것도 없음.'";}],["철문 자물쇠를 점검한다",()=>{A.xp(10);return "이상 없음. 수십 년째 이상 없음.";}]],
   pungsu:[["패철을 꺼내 본다",()=>{A.xp(16);return "바늘이 아래가 아니라 옆을 가리킨다. 기운은 벙커가 아니라 그 옆 물길에 있다.";}],["그냥 지나간다",()=>{A.xp(4);return "보이는 것만이 다는 아니다.";}]]});}},
 {id:"x_302",t:"줄이 유난히 짧은 셔틀",b:"정류장에 '직통 302동' 셔틀이 서 있다. 다른 줄은 길고 이 줄만 짧다. 직통이라 중간에는 서지 않는다.",when:()=>G.hourOf()>=8&&G.hourOf()<11&&near(PT.gate(),220),
  get ch(){return byRole({
   _:[["짧은 줄에 선다",()=>{A.st(-8);A.xp(12);return "중간에 내리려 했지만 \"중간엔 안 서요.\" 302동까지 가서 걸어 내려왔다. 체력 −8";}],["긴 줄에 선다",()=>{A.xp(6);return "이유 없는 짧은 줄은 없다.";}]],
   prof:[["차가 있으니 안 탄다",()=>{A.xp(10);return "대신 주차 자리를 찾아 15분을 돌았다.";}],["오늘은 셔틀을 타 본다",()=>{A.xp(12);return "학생들이 갑자기 조용해졌다. 302동에서 다 같이 내렸다.";}]],
   staff:[["통근 셔틀 시간표를 이미 안다",()=>{A.xp(10);return "다음 순환 셔틀은 4분 뒤다. 느긋하게 기다렸다.";}],["짧은 줄에 선다",()=>{A.st(-8);A.xp(8);return "알면서 탔다. 302동 시설 점검이 있었던 걸로 하자. 체력 −8";}]],
   hiker:[["걸어간다",()=>{A.xp(14);return "셔틀보다 4분 늦게 도착했다. 숨도 안 찼다.";}],["셔틀 기사님께 길을 묻는다",()=>{A.xp(8);return "\"산은 저쪽, 그리고 중간엔 안 서요.\"";}]],
   driver:[["내려 달라는 학생에게 대답한다",()=>{A.xp(12);return "\"중간엔 안 서요.\" 하루에 스무 번쯤 하는 말이다.";}],["오늘만 중간에 세워 준다",()=>{G.P.rep+=2;A.xp(8);return "학생은 감격했고, 배차 간격은 2분 밀렸다. 인맥 +2";}]],
   rider:[["스쿠터로 셔틀을 앞지른다",()=>{A.xp(12);return "오르막에서 셔틀과 나란히 달렸다. 기사님이 손을 들어 줬다.";}],["셔틀 뒤를 따라간다",()=>{A.xp(6);return "바람막이로는 최고다.";}]],
   visitor:[["짧은 줄에 선다",()=>{const s=js();s.giun=cl((s.giun||0)-4,0,200);A.xp(10);return "302동까지 끌려갔다. 선생님 전화가 세 통 와 있다. 합격 기운 −4";}],["선생님 뒤만 따라간다",()=>{A.xp(6);return "오늘의 생존 전략.";}]]});}}
];
const NEWEVENTS=[
 {id:"rd_elev",t:"엘리베이터가 안 온다",b:"배달지는 7층. 엘리베이터는 12층에서 내려올 생각이 없다.",roles:["rider"],when:()=>true,ch:[["계단으로 뛴다",()=>{A.st(-12);A.xp(12);return "국물은 무사하다. 체력 −12";}],["기다린다 (4분)",()=>{G.skipMinutes(4);return "층마다 섰다. 시간만 갔다.";}]]},
 {id:"rd_bell",t:"벨을 눌렀는데 아무도 없다",b:"연구실 문은 잠겨 있고 전화는 안 받는다. 문에 '실험 중' 팻말.",roles:["rider"],when:()=>true,ch:[["문 앞에 두고 사진을 보낸다",()=>{A.xp(10);return "5분 뒤 답장: '감사합니다 ㅠㅠ 실험이 안 끝나서요'";}],["옆 방에 맡긴다",()=>{G.P.rep++;A.xp(8);return "옆 연구실 사람과 안면을 텄다. 인맥 +1";}]]},
 {id:"rd_dong",t:"동 번호가 헷갈린다",b:"주문서에 '31-1동'. 31동 옆일 것 같지만 관악의 번호는 그렇게 정직하지 않다.",roles:["rider"],when:()=>true,ch:[["지도를 열어 확인한다",()=>{A.xp(12);return "확인하길 잘했다. 번호 순서와 위치는 별개였다.";}],["감으로 간다",()=>{const ok=rr()<0.4;A.xp(ok?16:4);return ok?"감이 맞았다! 라이더 3년 차의 촉.":"아니었다. 언덕을 한 번 더 넘었다.";}]]},
 {id:"gd_umbrella",t:"분실물 우산 서른 개",b:"숙직실 분실물 상자에 검은 우산만 서른 개다. 전부 똑같이 생겼다.",roles:["guard"],when:()=>true,ch:[["번호표를 붙여 정리한다",()=>{A.xp(12);return "서른 개에 서른 장. 내일이면 서른한 개가 된다.";}],["비 오는 날 무료 대여함으로 만든다",()=>{G.P.rep+=2;A.xp(14);return "관악당에 미담이 올라왔다. 인맥 +2";}]]},
 {id:"gd_keys",t:"열쇠 꾸러미",b:"허리춤의 마스터키 꾸러미에 용도를 모르는 열쇠가 하나 있다. 선배도, 선배의 선배도 모른다.",roles:["guard"],when:()=>true,ch:[["그대로 달고 다닌다",()=>{A.xp(8);return "언젠가 맞는 문이 나타날 것이다.";}],["순찰하며 문마다 넣어 본다",()=>{A.xp(12);return "맞는 문은 없었지만 덜 잠긴 문 하나를 찾아 잠갔다.";}]]},
 {id:"ck_soup",t:"국이 모자란다",b:"배식 줄은 아직 서른 명인데 국통 바닥이 보인다.",roles:["cook"],when:()=>!!mealNow(),ch:[["급히 한 통 더 끓인다",()=>{A.st(-10);A.xp(14);return "5분 만에 끓여 냈다. 줄은 끊기지 않았다. 체력 −10";}],["국자를 조금 작게 뜬다",()=>{A.xp(6);return "아무도 모른다. 나만 안다.";}]]},
 {id:"ck_thanks",t:"식판 위의 쪽지",b:"돌아온 식판에 포스트잇이 붙어 있다. '오늘 국 진짜 맛있었어요. 시험 잘 볼게요.'",roles:["cook"],when:()=>true,ch:[["조리실 벽에 붙인다",()=>{A.xp(14);A.st(8);return "벽에 쪽지가 일곱 장이 됐다. 체력 +8";}],["앞치마 주머니에 넣는다",()=>{A.xp(10);return "퇴근길에 한 번 더 읽었다.";}]]},
 {id:"ex_word",t:"처음 듣는 말",b:"옆자리 학생들이 '밥약', '중도', '공깡'이라고 한다. 사전에는 없다.",roles:["exchange"],when:()=>true,ch:[["무슨 뜻인지 물어본다",()=>{const s=js();s.kor=cl((s.kor||0)+5,0,100);A.xp(12);return "밥 약속, 중앙도서관, 공대 간이식당. 전부 줄임말이었다. 한국어 +5";}],["알아듣는 척 웃는다",()=>{A.xp(4);return "웃었더니 같이 가자고 한다. 어디로 가는지는 모른다.";}]]},
 {id:"ex_home",t:"집에서 온 영상통화",b:"시차 때문에 새벽에 전화가 왔다. 가족들이 화면 너머로 손을 흔든다.",roles:["exchange"],when:()=>true,ch:[["캠퍼스를 보여 주며 통화한다",()=>{A.st(10);A.xp(10);return "\"산이 학교 안에 있네?\" 맞다. 체력 +10";}],["내일 다시 걸겠다고 한다",()=>{A.xp(4);return "수업이 5분 뒤다.";}]]},
 {id:"gs_friend",t:"친구의 합격 소식",b:"단톡방에 '붙었다!!!'가 올라왔다. 같이 공부하던 친구다.",roles:["gosi"],when:()=>true,ch:[["진심으로 축하하고 자리로 돌아간다",()=>{A.xp(14);return "축하는 3분, 공부는 3시간. 다음은 내 차례다.";}],["오늘은 일찍 접는다",()=>{A.st(20);return "이런 날도 있어야 한다. 체력 +20";}]]},
 {id:"gs_algo",t:"알고리즘의 유혹",b:"쉬는 시간 5분만 보려던 영상이 '합격생 브이로그 12편 몰아보기'로 이어진다.",roles:["gosi"],when:()=>true,ch:[["폰을 사물함에 넣는다",()=>{const s=js();s.prog=cl((s.prog||0)+2,0,100);A.xp(12);return "사물함 문이 닫히는 소리가 상쾌하다. 진도 +2%";}],["딱 한 편만",()=>{G.skipMinutes(40);return "세 편을 봤다. 40분이 사라졌다.";}]]},
 {id:"al_bldg",t:"건물이 없다",b:"수업 듣던 건물 자리에 처음 보는 유리 건물이 서 있다. 지도를 봐도 모르겠다.",roles:["alum"],when:()=>true,ch:[["지나가는 학생에게 길을 묻는다",()=>{G.P.rep++;A.xp(10);return "\"아, 거기 몇 년 전에 새로 지었어요.\" 인맥 +1. 선배가 후배에게 길을 묻는 날이 왔다.";}],["기억을 믿고 걷는다",()=>{A.st(-8);A.xp(6);return "기억 속 지름길은 공사 펜스로 막혀 있었다. 체력 −8";}]]},
 {id:"al_price",t:"학식 가격표",b:"식당 가격표 앞에서 멈춰 섰다. 나 때는 이 돈이면 세 끼였다.",roles:["alum"],when:()=>true,ch:[["속으로만 생각한다",()=>{A.xp(12);return "말하지 않았다. 성장했다.";}],["옆 사람에게 말한다",()=>{const s=js();s.latte=cl((s.latte||0)+12,0,100);A.xp(6);return "\"아 그러셨구나…\" 라떼 게이지 +12";}]]},
 {id:"vs_lost",t:"일행을 놓쳤다",b:"사진 찍다 고개를 드니 우리 반이 안 보인다. 건물이 다 비슷하게 생겼다.",roles:["visitor"],when:()=>G.hourOf()<17,ch:[["재학생에게 학생회관을 묻는다",()=>{const s=js();s.ask=(s.ask||0)+1;A.xp(12);return "\"저기 63동이요.\" 번호로 알려 줬다. 질문 +1";}],["높은 데로 올라가 찾는다",()=>{A.st(-10);A.xp(8);return "언덕 위에서 우리 반 깃발이 보였다. 체력 −10";}]]},
 {id:"vs_hood",t:"과잠",b:"과잠 입은 대학생 무리가 지나간다. 등에 학과 이름이 크게 적혀 있다.",roles:["visitor"],when:()=>true,ch:[["어느 과가 좋은지 물어본다",()=>{const s=js();s.ask=(s.ask||0)+1;s.giun=(s.giun||0)+4;A.xp(10);return "\"다 힘들어. 좋아하는 걸로 와.\" 질문 +1, 합격 기운 +4";}],["눈에 담아만 둔다",()=>{A.xp(6);return "내년엔 내 등에도.";}]]},
 {id:"rs_neighbor",t:"산책 동지",b:"매일 같은 시간에 마주치는 다른 강아지 보호자다. 서로 개 이름만 안다.",roles:["resident"],when:()=>true,ch:[["오늘은 사람 이름도 물어본다",()=>{const s=js();s.greet=(s.greet||0)+1;G.P.rep+=2;A.xp(12);return "3년 만에 통성명했다. 인맥 +2";}],["개들끼리만 인사시킨다",()=>{A.xp(6);return "개들은 벌써 절친이다.";}]]},
 {id:"rs_poop",t:"배변 봉투",b:"봉투가 주머니에 하나도 없다. 하필 지금.",roles:["resident"],when:()=>true,ch:[["매점까지 뛰어가 사 온다",()=>{A.st(-8);A.xp(14);G.P.pay-=1000;return "깨끗이 치웠다. 캠퍼스를 빌려 쓰는 예의. 체력 −8, −1,000원";}],["지나가던 주민에게 하나 얻는다",()=>{G.P.rep++;A.xp(10);return "산책러의 인류애. 인맥 +1";}]]},
 {id:"ps_exam",t:"시험기간의 열기",b:"도서관 쪽에서 기운이 솟는다. 사람들이 공부하는 만큼 산의 불이 눌린다. 그런데 시험이 끝나면?",roles:["pungsu"],when:()=>true,ch:[["도서관 앞 지맥을 다독인다",()=>{const s=js();s.mend=(s.mend||0)+1;A.xp(14);return "오늘 치 봉인은 넉넉하다. 보강 +1";}],["공부만으로는 모자란다고 적어 둔다",()=>{A.xp(12);return "수첩에 썼다. '놀아야 오래 버틴다.'";}]]},
 {id:"gig_tutor",t:"과외 가는 날",b:"저녁 7시 과외다. 학부모님이 문을 열자마자 묻는다. \"선생님, 몇 학번이세요?\"",roles:["student","grad","gosi"],when:()=>G.hourOf()>=17&&G.hourOf()<20,ch:[["두 시간 꽉 채워 가르친다",()=>{G.skipMinutes(120);A.pay(40000);A.st(-15);A.xp(14);return "관악페이 +40,000원, 체력 −15. 간식으로 과일이 나왔다.";}],["오늘은 미룬다",()=>"학부모님 답장: '네 선생님^^' 웃음 표시가 무섭다."]]},
 ...CROSS];

/* 지갑에 다른 신분증이 있으면 사람들이 가끔 알아본다 */
const ECHO={student:"\"혹시 지난번에 수강신청 망했다고 울던 새내기 아니에요?\" …닮은 사람일 것이다.",grad:"\"연구동에서 새벽에 뵌 것 같은데…\" 상대가 고개를 갸웃한다.",prof:"상대가 흠칫한다. \"…교수님? 아, 아니구나. 죄송해요.\"",
 staff:"\"행정관 창구에 계시던 분 닮았어요. 서류 빈칸 같이 채워 주시던…\"",hiker:"\"어제 스틱 짚고 잔디광장 가로지르신 분 아니에요?\"",rider:"\"지난번에 301동까지 8분 만에 오신 라이더님 닮았는데.\"",guard:"\"밤에 손전등 들고 계시던 분 같은데… 그땐 감사했어요.\"",
 driver:"\"기사님? 오늘은 운전 안 하세요? 중간에 안 서 주시던…\"",cook:"\"한 국자 더 주시던 분이다!\" 표정이 환해진다.",exchange:"\"언어교환 때 뵌 분 맞죠? 한국어 엄청 느셨네요.\"",gosi:"\"중도 3층 창가 자리 주인이시죠? 맨날 계시던데.\"",
 alum:"\"저번에 밥 사 주신 선배님 닮았어요. 라떼 얘기 하시던…\"",visitor:"\"견학 왔던 학생 아니에요? 벌써 이렇게…\" 세월이 이상하게 흐른다.",resident:"\"강아지는요? 오늘은 혼자 오셨네요.\"",cat:"상대가 한참 쳐다본다. \"…이상하게 자하연 고양이 생각이 나네.\""};

/* ───────── 소속(갈래) ───────── */
function subName(role){const c=catOf(role);if(!c||!c.subs)return "";const k=J.sub[role]||c.subs[0][0];return (c.subs.find(s=>s[0]===k)||c.subs[0])[1];}
function applySub(role){const P=G.P;if(role!=="rider")P.spdMul=1;P.slopeMul=1;const k=J.sub[role]||((catOf(role)||{}).subs||[[null]])[0][0]; // 라이더 속도는 rpg-jobs.js가 정한다
  if(role==="hiker")P.slopeMul=0.5;
  if(role==="rider")P.slopeMul=0.3;
  if(role==="staff"&&k==="facility")P.spdMul=1.15;
  if(!J.subDone[role]){J.subDone[role]=1;if(role==="hiker"&&k==="neon")W.stats.LUK+=2;if(role==="hiker"&&k==="blue")W.stats.CHA+=2;}}

/* ───────── 신분증 지갑: 갈아 끼우기 ───────── */
function snap(){const P=G.P;return {lv:R.lv,xp:R.xp,perks:[...R.perks],s:{...R.s},cnt:{...R.cnt},stamps:[...R.stamps],climb:R.climb||0,dept:R.dept||null,lab:R.lab?R.lab.i:null,office:R.office?R.office.i:null,
  major:P.major||null,tt:(P.tt||[]).map(c=>c.code),club:R.club||null,stats:{...W.stats},skills:{...D.skills},sp:D.sp,spGot:D.spGot,step:S.story&&S.story.role===R.role?S.step:null};}
function begin(role,opt){opt=opt||{};if(!A.ROLES[role])return false;const P=G.P;const switching=R.started&&R.role!==role;
  if(R.started)J.wallet[R.role]=snap();
  const had=J.wallet[role];
  if(role==="prof"&&!opt.dept){if(had&&had.dept)opt.dept=had.dept;else{const cnt=new Map();for(const c of G.COURSES)if(G.isUG(c)&&c.cap>=10)cnt.set(c.dept,(cnt.get(c.dept)||0)+1);opt.dept=pk([...cnt.keys()].filter(d=>cnt.get(d)>=4));}}
  if(R.started||had){R.lv=1;R.xp=0;R.perks=new Set();for(const k in R.cnt)R.cnt[k]=CNT0[k]||0;R.stamps=new Set();R.climb=0;R.club=null;D.skills={};D.sp=0;D.spGot=0;}
  if(P.inside&&G.exitBuilding)G.exitBuilding();G.closeCard();dogOn(false);
  A.startRole(role,opt);
  if(had){R.lv=had.lv;R.xp=had.xp;R.perks=new Set(had.perks);R.s={...had.s};Object.assign(R.cnt,had.cnt);R.stamps=new Set(had.stamps);R.climb=had.climb||0;R.club=had.club||null;
    if(had.lab!=null&&G.B[had.lab])R.lab=G.B[had.lab];if(had.office!=null&&G.B[had.office])R.office=G.B[had.office];
    if(had.tt&&had.tt.length){const by=new Map(G.COURSES.map(c=>[c.code,c]));P.tt=had.tt.map(k=>by.get(k)).filter(Boolean);}if(had.major)P.major=had.major;
    W.stats={...had.stats};X._.W.stats=W.stats;D.skills={...had.skills};D.sp=had.sp||0;D.spGot=had.spGot||0;
    if(X._story&&X._story.STORIES[role]&&!S.done.has(X._story.STORIES[role].id)){S.story={role};S.step=had.step!=null?had.step:0;}else if(S.story&&S.story.role!==role){S.story=null;}try{X._story&&X._story.syncQuest();}catch(_){}
    G.newDayClasses();resume();}
  if(switching){J.meta.switches++;G.toast(`신분증을 갈아 끼웠다: ${A.ROLES[role].icon} ${A.ROLES[role].name}${had?" Lv "+had.lv:""}`);}
  J.unlocked.add(role);A.renderUI();G.markSide();
  if(opt.fast){const ro=A.ROLES[role];G.toast(`${ro.icon} ${ro.name}${L("(으)로 시작! 시간표와 할 일은 오른쪽 목표에 있어요"," started! Your schedule and goals are on the right")}`);}
  else if(!opt.quiet){if(role==="student"&&!had)G.pickMajor(true);else A.intro();}
  else if(role==="student"&&!had)A.R.queue.push(()=>G.pickMajor(true));
  try{window.RPGSave&&window.RPGSave.save("auto",true);}catch(_){}
  return true;}
/* 불러오기 뒤: 퀘스트 화살표, 강아지, 속도 다시 맞추기 */
function resume(){if(!R.started)return;applySub(R.role);dogOn(R.role==="resident");const P=G.P;const d=JOB[R.role];if(!d)return;P.quests=P.quests.filter(q=>!(q.rpg&&q.kind==="job"));js();
  if(R.role==="alum")alumSync();else if(R.role==="visitor")visSync();else if(R.role==="resident")resSync();else if(R.role==="pungsu")punSync();}

/* ───────── 화면: 정문 앞 검문(첫 화면), 신분증 발급, 지갑 ───────── */
function injectCSS(){const css=document.createElement("style");css.textContent=`
.roles.jgate{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:6px;margin-top:8px}
.jgate button{text-align:left;padding:8px 10px;line-height:1.35;position:relative}
.jgate button b{font-size:14px}.jgate button .hd{display:block;font-size:12px;color:var(--amber)}
.jgate button[disabled]{opacity:.55}.jgate h4{grid-column:1/-1;margin:6px 0 0;font-size:12px;color:var(--muted);font-weight:400;letter-spacing:.04em}
.jq{border-left:3px solid var(--amber);padding:2px 0 2px 10px;margin:4px 0 6px;font-size:15px}
.jrings{letter-spacing:3px;font-size:15px;color:var(--amber)}
.jsub{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:6px 0}
.jsub button{text-align:left;padding:7px 9px}.jsub button.on{outline:2px solid var(--amber)}
@media (max-width:760px){.roles.jgate{grid-template-columns:1fr 1fr;gap:5px}.roles.jgate button{padding:6px 7px}.roles.jgate button b{font-size:13px}.roles.jgate button small{font-size:11px}.jsub{grid-template-columns:1fr}}
#net-lobby .jobs{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 2px}
#net-lobby .jobs button{padding:5px 9px;border-radius:99px;font-size:13px}
#net-lobby .jobs button.on{outline:2px solid #f0b33a;font-weight:700}
#net-lobby .jobs button[disabled]{opacity:.45}`;document.head.appendChild(css);}
function grid(el,onPick,openOnly){const groups=[["학내","캠퍼스 사람들"],["외부","캠퍼스를 드나드는 사람들"],["히든","???"]];
  for(const [g,gn] of groups){const list=CAT.filter(c=>c.grp===g&&(!openOnly||isOpen(c.id))).sort((a,b)=>(isOpen(b.id)?1:0)-(isOpen(a.id)?1:0));if(!list.length)continue;const h=document.createElement("h4");h.textContent=gn;el.appendChild(h);
    for(const c of list){const ro=A.ROLES[c.id];if(!ro)continue;const open=isOpen(c.id);const b=document.createElement("button");b.type="button";
      const lv=lvOf(c.id);
      if(open){b.dataset.role=c.id;b.innerHTML=`<span class="hd">${c.hi} ${E(c.hand)}</span><b>${ro.icon} ${E(ro.name)}</b>${lv?` <small>Lv ${lv}${lv>=3?" ◉":""}${window.RPGGoals?", "+window.RPGGoals.rank(c.id):""}</small>`:""}<br><small>${E(c.from)}에서 시작</small>`;b.onclick=()=>onPick(c.id);}
      else{b.disabled=true;b.dataset.lock=c.id;b.innerHTML=`<span class="hd">🔒 ${g==="히든"?"???":E(c.hand)}</span><b>${g==="히든"?"❔ 숨은 신분":ro.icon+" "+E(ro.name)}</b><br><small>${E(c.lock)}, ${E(c.prog())}</small>`;}
      el.appendChild(b);}}}
function gate(){
  // The initial role picker can open before the first role's start hook has run.
  G=window.__g;if(!G)return;
  if(R.started)return wallet();
  // 처음 시작은 한 번 누르면 바로 들어간다(2026-12-20 정리): 열린 신분만 보이고, 확인 카드, 수강신청 카드, 소개 카드 없이 시작. 잠긴 신분과 자세한 설명은 나중에 지갑에서
  G.cardOpen("관악 정문 앞",L("누구로 시작할까요?","Who are you?"),
   `<p class="jq">${L("\"자네는 뭐 하러 관악에 왔나?\"","\"What brings you to Gwanak?\"")}</p>
    <div class="roles jgate" id="roleGrid"></div><p class="note">${L("신분은 나중에 정문에서 바꿀 수 있고, 다른 신분은 지내다 보면 열려요.","You can switch at the main gate later, and more roles unlock as you play.")}</p>`);
  grid($("roleGrid"),quick,true);
  // rpg-jobs.js(라이더, 지킴이, 오리)는 조금 늦게 붙는다. 아직이면 잠깐 뒤 다시 그린다
  if(!A.ROLES.rider){clearTimeout(gateT);gateT=setTimeout(()=>{if(!R.started&&!$("card").hidden&&$("roleGrid")&&/정문/.test($("cwho").textContent))gate();},200);}
  G.act(L("새내기로 바로 시작","Start as a freshman"),()=>begin("student",{fast:true}),true);
  // 저장된 진행이 있으면 맨 앞에 이어하기를 둔다. (정문 카드가 rpg-deep이 붙여 둔 이어하기, 저장 슬롯 버튼을 지우고 새로 그리기 때문 — BUG-013)
  try{const SV=window.RPGSave,L=SV?SV.list().filter(x=>!x.empty):[];if(L.length){const best=L.sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt)))[0];
    const b=G.act(`▶ 이어하기: ${best.roleName||best.role} Lv ${best.level}`,()=>SV.load(best.slot),true);$("cacts").insertBefore(b,$("cacts").firstChild);
    G.act("💾 저장 슬롯",()=>SV.saveCard(()=>gate()));}}catch(_){}}
/* 처음 시작: 고르면 바로 들어간다. 교수만 학과를 한 번 고른다 */
function quick(id){if(!isOpen(id))return false;if(id==="prof")return profPick();return begin(id,{fast:true});}
function issue(id){const c=catOf(id),ro=A.ROLES[id],had=J.wallet[id];if(!c||!ro||!isOpen(id)){if(c&&c.lock)G.toast(`🔒 ${c.lock}`);return false;}
  if(id==="prof"&&!had&&!(R.started&&R.role==="prof"))return profPick();
  const subs=c.subs&&!had?`<p style="margin-top:8px"><b>소속 고르기</b></p><div class="jsub" id="jsub"></div>`:c.subs?`<p class="note">소속: ${E(subName(id))}</p>`:"";
  G.cardOpen(`${c.hi} ${c.hand}`,`${ro.icon} ${ro.name} 신분증 ${had?", Lv "+had.lv:"발급"}`,
   `<p class="jq">${E((Array.isArray(GREET[id])?pk(GREET[id]):GREET[id])||"\"그래, 들어가 보게.\"")}</p><p>${E(ro.pitch)}</p>
    <dl class="sum"><dt>시작하는 곳</dt><dd>${E(c.from)}</dd><dt>능력</dt><dd>${E(ro.ability)}</dd><dt>약점</dt><dd>${E(c.weak)}</dd></dl>${subs}
    <ul>${ro.goals.map(g=>`<li>${E(g[1])}${g[2]>1?" "+g[2].toLocaleString():""}</li>`).join("")}</ul>`);
  if(c.subs&&!had){if(!J.sub[id])J.sub[id]=c.subs[0][0];const el=$("jsub");const draw=()=>{el.innerHTML="";for(const [k,n,d] of c.subs){const b=document.createElement("button");b.type="button";b.className=J.sub[id]===k?"on":"";b.innerHTML=`<b>${E(n)}</b><br><small>${E(d)}</small>`;b.onclick=()=>{J.sub[id]=k;draw();};el.appendChild(b);}};draw();}
  G.act(R.started?"이 신분증으로 갈아 끼운다":"이 신분으로 들어간다",()=>go(id),true);G.act("다른 물건을 본다",()=>R.started?wallet():gate());}
function profPick(){const cols=[...new Set(G.COURSES.filter(c=>G.isUG(c)&&c.cap>=10).map(c=>c.college))];const cnt=new Map();for(const c of G.COURSES)if(G.isUG(c)&&c.cap>=10)cnt.set(c.dept,(cnt.get(c.dept)||0)+1);
  G.cardOpen("📄 임용장","어느 학과 교수인가요?",`<p class="jq">"허, 교수님이셨구먼. 어느 학과 소속이신가?"</p><p>고른 단과대에서 이번 학기 강좌가 많은 학과 하나를 맡아요. 강의 과목, 요일, 시간, 강의실은 실제 수강편람 그대로예요.</p><div class="majors" id="colGrid"></div>`);
  for(const col of cols){const deps=[...cnt.keys()].filter(d=>G.COURSES.some(c=>c.dept===d&&c.college===col)&&cnt.get(d)>=4);if(!deps.length)continue;
    const b=document.createElement("button");b.type="button";b.innerHTML=`<b>${E(col)}</b><br><small>${deps.length}개 학과</small>`;b.onclick=()=>go("prof",{dept:pk(deps),fast:!R.started});$("colGrid").appendChild(b);}
  G.act("뒤로",()=>R.started?wallet():gate());}
function go(id,opt){if(!isOpen(id))return false;if(R.started&&R.role!==id&&!near(PT.gate(),90)){G.skipMinutes(30);G.toast("정문까지 다녀왔다 (30분)");}begin(id,opt);}
/* 값이 배열이면 볼 때마다 하나를 고른다(새내기 첫인사는 여러 벌) */
const GREET={student:["\"합격통지서라… 축하하네. 저 문의 'ㄱㅅㄷ'은 '국립 서울 대학교'일세. 한 학기만 다녀 보게. '걸어서 산을 등반'으로 읽힐 테니.\"",
  "\"합격통지서라… 지도는 챙겼는가? 강의실이 '43-1동'처럼 생겼다네. 번지수가 아니라 건물 이름일세. 첫 달은 다들 헤매니 걱정 말게.\"",
  "\"합격통지서라… 그 종이는 오늘까지일세. 내일부터 자네 손에 쥐어질 종이는 수강신청 대기번호뿐이야.\"",
  "\"합격통지서구먼. 그런데 자네, 등산화는 챙겼는가? …농담 같지? 3월 말에 다시 얘기하세.\""],
 grad:"\"실험 노트구먼. 저 위 연구동은 밤에도 불이 안 꺼지지. 졸업은 언제냐고? …허허, 그건 묻는 게 아닐세. 몸이나 챙기게.\"",
 staff:"\"공무원증이구먼. 이 학교가 굴러가는 건 자네들 덕이지. 여섯 시엔 꼭 퇴근하게.\"",hiker:"\"등산 스틱이라. 산은 저 뒤일세. 걱정 말게, 여기 학생들도 매일 등산을 하네. 저들은 그걸 '등교'라고 부르지. 해 지기 전엔 내려오게.\"",
 rider:"\"헬멧을 보니 바쁜 사람이구먼. 여기 건물은 이름 말고 번호로 찾아야 하네. 301동이 제일 높은 데 있어.\"",guard:"\"손전등… 밤의 관악을 보는 사람이구먼. 버들골에서 누가 술을 권하거든 이름을 물어보게.\"",
 driver:"\"운전대를 잡았구먼. 학생들이 중간에 세워 달라고 할 걸세. 뭐라고 대답할지는 알지?\"",cook:"\"국자라. 천 원짜리 아침 한 끼가 이 학교를 버티게 하지. 한 국자 더 주는 건 자네 재량일세.\"",
 exchange:"\"먼 데서 왔구먼. 말이 좀 안 들려도 걱정 말게. 밥을 같이 먹으면 금방 들리네.\"",gosi:"\"법전이 손때가 탔구먼. 하루도 거르지 않는 사람을 산이 좋아하지.\"",
 alum:"\"졸업장… 오랜만일세. 많이 변했지? 자네 다니던 건물은 아마 없을 걸세. 공사 펜스만 그 자리 그대로지.\"",visitor:"\"명찰을 보니 견학 온 학생이구먼. 정문에서 사진부터 찍게. 기운이 좋은 자리야.\"",
 resident:"\"산책 줄이구먼. 강아지는 이 학교 지리를 자네보다 잘 알 걸세.\"",duck:"\"…꽥? 허허, 자하연 식구구먼. 빵은 받아먹지 말게. 배탈 나네.\"",cat:"\"…야옹? 허허, 자네는 물어볼 것도 없지. 들어가게. 짠 음식은 받아먹지 말고.\"",
 pungsu:"\"패철을 들었구먼. 드디어 보이는가? 이 학교가 뭘 누르고 있는지.\""};
function wallet(){const n=ringCount();const tot=CAT.length;const cur=R.started?A.roleOf():null;
  G.cardOpen("🪪 신분증 지갑",cur?`지금: ${cur.icon} ${cur.name} Lv ${R.lv}`:"아직 신분 없음",
   `<p>신분증마다 레벨, 특성, 스킬, 목표는 따로, 관악페이, 가방, 칭호, 도감은 함께 씁니다. 정문에서는 바로, 다른 곳에서는 정문까지 다녀오느라 30분이 걸려요.</p>
    <p><span class="jrings">${"◉".repeat(n)}${"○".repeat(Math.max(0,tot-n))}</span><br><small class="note">봉인의 고리 ${n}/${tot}, 신분 하나를 Lv 3까지 키우면 고리 하나. 고리마다 모든 신분의 경험치 +3%${n>=5?"":", 5개면 숨은 신분이 열립니다"}</small></p>
    <p class="note">지금 관악의 봉인 ${sealNow()}%, 공부하는 사람이 많을수록 차오릅니다. 풍수사가 되면 직접 읽고 보강할 수 있어요.</p>
    <div class="roles jgate" id="roleGrid"></div>`);
  grid($("roleGrid"),id=>{if(R.started&&R.role===id)return G.toast("지금 쓰고 있는 신분증이에요");issue(id);});
  if(window.JobCoop){G.act("🤝 상생 의뢰판",()=>window.JobCoop.open());G.act("🧭 지금 뭐 하지?",()=>window.JobCoop.compass());}if(window.RPGGoals)G.act("📒 목표 수첩",()=>window.RPGGoals.overview());G.act("닫기",G.closeCard,true);}

/* ───────── 해금 ───────── */
function checkUnlocks(){if(!R.started)return;J.meta.maxLv=Math.max(J.meta.maxLv,R.lv);crossroads();
  const rings=CAT.filter(c=>lvOf(c.id)>=3).map(c=>c.id);for(const id of rings)if(!hasId(J.rings,id)){J.rings.push(id);const k=J.rings.length;
    G.toast(`◉ 봉인의 고리 ${k}개째: ${A.ROLES[id].name} Lv 3, 모든 신분 경험치 +${k*3}%`);try{window.__audio&&__audio.play("badge");}catch(_){}G.post("관악당봇",`정문 열쇠에 고리가 하나 더 걸렸습니다 (${k}개째)`);
    if(k===3)try{X._story.giveTitle("세 개의 고리");}catch(_){}if(k===8)try{X._story.giveTitle("관악의 모든 얼굴");}catch(_){}}
  for(const c of CAT){if(!c.test||J.unlocked.has(c.id))continue;let ok=false;try{ok=c.test();}catch(_){}if(!ok)continue;J.unlocked.add(c.id);const ro=A.ROLES[c.id];
    G.toast(`🪪 새 신분증 발급 가능: ${ro.icon} ${ro.name}`);try{window.__audio&&__audio.play("badge");}catch(_){}
    if(!QUIET)A.R.queue.push(()=>{G.cardOpen("🪪 새 신분이 열렸다",`${ro.icon} ${ro.name}`,`<p class="jq">${E(UNLOCKTXT[c.id]||"정문 앞 할아버지가 무언가를 내민다.")}</p><p>${E(ro.pitch)}</p><p class="note">HUD의 '신분증' 버튼 → 지갑에서 갈아 끼울 수 있어요.</p>`);G.act("지갑 열기",wallet,true);G.act("나중에",G.closeCard);});}}
/* 정석 루트: 새내기 Lv 5 = 졸업 갈림길, 대학원생 Lv 5 = 학위 수여. 바로 고를 수도 있지만 올라온 사람에겐 칭호가 붙는다 */
function crossroads(){if(QUIET)return;
  if(R.role==="student"&&R.lv>=5&&!J.meta.grad1){J.meta.grad1=1;A.R.queue.push(()=>{G.cardOpen("🎓 졸업 갈림길","새내기 Lv 5, 졸업 학점 계산기를 조용히 닫았다",`<p>어느새 졸업이 보인다. 단톡방에는 '대학원 vs 취업' 투표가 또 올라왔다. 무한 루프다.</p><p class="note">고른 길의 신분증이 지갑에 생깁니다. 새내기 신분증은 그대로 남아요.</p>`);
    const pick=(id,title,txt)=>()=>{J.unlocked.add(id);J.meta.path=id;try{X._story.giveTitle(title);}catch(_){}$("cbody").innerHTML=`<p>${E(txt)}</p>`;$("cacts").innerHTML="";G.act("지갑 열기",wallet,true);G.act("나중에",G.closeCard);};
    G.act("취업한다 → 동문",pick("alum","사회 초년생","첫 월급으로 후배 밥을 사러 올 날을 생각했다. 졸업장이 지갑에 들어왔다."),true);
    G.act("대학원에 간다 → 대학원생",pick("grad","정석 루트","\"대학원은 선택이 아니라 운명\"이라던 선배의 말이 떠올랐다. 실험 노트를 받았다."));
    G.act("고시를 본다 → 고시생",pick("gosi","배수진","녹두거리 고시원에 방을 잡았다. 법전이 지갑보다 무겁다."));
    G.act("일단 휴학한다",()=>{J.meta.path="rest";A.st(100);try{X._story.giveTitle("휴학생");}catch(_){}$("cbody").innerHTML="<p>휴학 신청 페이지를 열었다 닫았다 열었다. 이번엔 눌렀다. 체력이 가득 찼다. 갈림길은 어디 가지 않는다.</p>";$("cacts").innerHTML="";G.act("닫기",G.closeCard,true);});});}
  if(R.role==="grad"&&R.lv>=5&&!J.meta.grad2){J.meta.grad2=1;A.R.queue.push(()=>{G.cardOpen("🎓 학위 수여","대학원생 Lv 5",`<p>지도교수님이 처음으로 '간단한 수정' 없이 서명했다. 서명하는 교수님 손이 나보다 더 떨렸다.</p><p class="note">${J.meta.path==="grad"?"새내기부터 올라온 정석 루트! ":""}교수 신분증에 칭호가 붙습니다.</p>`);
    try{X._story.giveTitle(J.meta.path==="grad"?"정석으로 올라온 박사":"박사");}catch(_){}G.act("임용장을 받으러 간다 (지갑)",wallet,true);G.act("나중에",G.closeCard);});}}
const UNLOCKTXT={guard:"밤의 버들골 게시판에 종이 한 장이 붙어 있다. '야간 근무자 모집. 손전등 지급.'",driver:"자주 타다 보니 기사님이 말을 건다. \"학생, 운전면허 있어? 1호차 자리가 비는데.\"",
 cook:"식당 여사님이 식판을 받으며 말한다. \"맨날 오네. 아예 이쪽에서 일해 볼래?\"",exchange:"아는 사람이 늘자 국제 교류 동아리에서 연락이 왔다. \"교환학생 버디 해 볼래요? 아니, 직접 교환학생이 돼 보는 건?\"",
 gosi:"열람실 단골 자리 옆 사람이 쪽지를 건넨다. '스터디 한 자리 남았어요. 금요일마다 모의고사 봅니다.'",alum:"시간이 흘렀다. 우편함에 봉투가 왔다. 졸업장이다.",
 visitor:"관광객들이 묻는다. \"학교 구경은 어디서부터 해요?\" 문득, 처음 여기 왔던 날이 궁금해진다.",resident:"산에서 자주 마주치던 동네 분이 줄을 내민다. \"우리 애 산책 좀 같이 가 줄래요? 캠퍼스 한 바퀴.\"",
 duck:"자하연에 자주 오다 보니 오리들이 길을 비켜 주지 않는다. 식구로 치는 모양이다. 꽥.",cat:"세 마리와 모두 인사를 텄다. 눈을 깜빡이니 세상이 낮아졌다. 야옹.",pungsu:"다섯 개의 고리가 걸렸다. 정문 앞 할아버지가 패철을 내민다. \"이제 자네도 보일 걸세.\""};

/* ───────── 저장에 끼우기 ───────── */
function ser(){if(R.started)J.wallet[R.role]=snap();return {v:1,wallet:J.wallet,unlocked:[...J.unlocked],meta:J.meta,sub:J.sub,subDone:J.subDone,s:J.s,rings:J.rings,gigDay:J.gigDay};}
function de(o){if(!o||o.v!==1)return;J.wallet=o.wallet||{};J.unlocked=new Set([...OPEN,...(o.unlocked||[])]);Object.assign(J.meta,o.meta||{});J.sub=o.sub||{};J.subDone=o.subDone||{};J.s=o.s||{};J.rings=o.rings||[];J.gigDay=o.gigDay??-1;}
function hookSave(){const SV=window.RPGSave;if(!SV||SV._jobs)return;SV._jobs=true;const c0=SV.collect,a0=SV.apply,p0=SV.presence;
  SV.collect=()=>{const o=c0();try{o.progress.jobs=ser();}catch(e){console.warn("RPGJobs ser",e);}return o;};
  SV.apply=(o,opt)=>{const ok=a0(o,opt);if(ok){try{de(o.progress&&o.progress.jobs);if(o.character)J.unlocked.add(o.character.role);resume();A.renderUI();}catch(e){console.warn("RPGJobs de",e);}}return ok;};
  SV.presence=()=>{const p=p0();try{if(!p.sched||!p.sched.length)p.sched=SCHED[p.role]||p.sched;if(LOOK[p.role]&&typeof p.look==="string")p.look=LOOK[p.role];}catch(_){}return p;};}
const LOOK={exchange:"fresh",gosi:"senior",alum:"prof",visitor:"tour",resident:"hiker",pungsu:"prof"};
const SCHED={cook:[{h:7,m:0,b:"학생회관",what:"천원의 아침 배식"},{h:11,m:0,b:"학생회관",what:"점심 배식"},{h:15,m:0,b:"자하연",what:"휴식"},{h:17,m:0,b:"학생회관",what:"저녁 배식"}],
 exchange:[{h:9,m:30,b:"중앙도서관",what:"한국어 공부"},{h:12,m:0,b:"학생회관",what:"학식 체험"},{h:14,m:0,b:"자하연",what:"언어교환"},{h:17,m:0,b:"버들골",what:"버킷리스트"},{h:22,m:0,b:"관악사",what:"귀가"}],
 gosi:[{h:8,m:0,b:"중앙도서관",what:"순공"},{h:12,m:0,b:"학생회관",what:"컵밥"},{h:13,m:0,b:"중앙도서관",what:"순공"},{h:22,m:30,b:"정문",what:"귀가"}],
 alum:[{h:10,m:0,b:"정문",what:"추억 여행"},{h:12,m:0,b:"학생회관",what:"후배 밥 사는 중"},{h:14,m:0,b:"자하연",what:"나 때는…"},{h:17,m:0,b:"정문",what:"귀가"}],
 visitor:[{h:10,m:0,b:"정문",what:"인증샷"},{h:10,m:30,b:"학생회관",what:"집합"},{h:13,m:0,b:"학생회관",what:"집합"},{h:14,m:0,b:"중앙도서관",what:"견학"},{h:16,m:0,b:"정문",what:"버스 탑승"}],
 resident:[{h:7,m:0,b:"정문",what:"강아지 산책"},{h:7,m:40,b:"자하연",what:"강아지 산책"},{h:8,m:20,b:"버들골",what:"강아지 산책"},{h:9,m:0,b:"정문",what:"귀가"}],
 pungsu:[{h:9,m:0,b:"정문",what:"지맥 살피는 중"},{h:13,m:0,b:"자하연",what:"수기 읽는 중"},{h:18,m:0,b:"버들골",what:"봉인 보강"},{h:22,m:0,b:"정문",what:"패철 닦는 중"}]};

/* ───────── 붙이기 ───────── */
function boot(){X=window.RPGX;if(!X||!X._story||!X._more||!X._deep||!window.RPG||!window.RPG._){setTimeout(boot,50);return;}
  A=window.RPG._;R=window.__rpg;W=window.__rpgw;S=window.__rpgs;D=window.__rpgd;M=window.__rpgm;CNT0={...R.cnt};
  Object.assign(A.ROLES,NEWROLES);Object.assign(X._deep.SIG,SIG);for(const e of NEWEVENTS)A.EVENTS.push(e);
  injectCSS();hookSave();
  const sj=k=>J.s[k]||{};const nOwned=()=>CAT.filter(c=>owned(c.id)).length;
  X._more.TITLES.push(["ids3","세 얼굴의 관악인",()=>nOwned()>=3,"신분증 3장"],["ids8","여덟 겹의 삶",()=>nOwned()>=8,"신분증 8장"],["ids16","관악 그 자체",()=>nOwned()>=CAT.length,"신분증 전부"],
   ["ck100","국자의 달인",()=>(sj("cook").served||0)>=100,"배식 100명"],["ck_reg","한 국자 더",()=>(sj("cook").regular||0)>=15,"단골 15명"],["ex100","명예 관악인",()=>(sj("exchange").kor||0)>=100,"한국어 실력 100"],
   ["gs100","합격 수기 작성자",()=>(sj("gosi").prog||0)>=100&&(sj("gosi").mock||0)>=1,"진도 100%와 모의고사"],["al_good","밥 잘 사 주는 선배",()=>(sj("alum").treat||0)>=5&&(sj("alum").latte||0)<=20,"밥 5번, 라떼 게이지 20 이하"],
   ["vs200","합격 기운 만땅",()=>(sj("visitor").giun||0)>=200,"합격 기운 200"],["rs5","루틴의 힘",()=>(sj("resident").streak||0)>=5,"같은 시간 산책 5일"],["ps_all","봉인 관리자",()=>(sj("pungsu").mend||0)>=10,"봉인 보강 10번"]);
  const base={...X};const chain=(k,fn,first)=>{X[k]=(...a)=>{if(first){const r0=fn(...a);if(r0!==undefined)return r0;return base[k]?base[k](...a):undefined;}let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  const jd=()=>R.started?JOB[R.role]:null;
  chain("start",role=>{G=window.__g;W=window.__rpgw;if(BASE[role])W.stats={...BASE[role]};cool=performance.now()+1500;
    if(JOB[role]){G.P.tt=G.P.tt||[];if(role!=="exchange"){/* 수업 없는 신분 */}js();}
    applySub(role);dogOn(role==="resident");
    const d=JOB[role];if(d&&d.start){J.s[role]=J.s[role]||{};try{d.start();}catch(e){console.warn("RPGJobs start",e);}}
    if(window.ASSETS&&window.ASSETS.setPlayerLook&&LOOK[role]){try{if(window.ASSETS.ROLE_LOOK)Object.assign(window.ASSETS.ROLE_LOOK,LOOK);window.ASSETS.setPlayerLook(role);}catch(_){}}
    J.unlocked.add(role);lastMeals=R.cnt.meals;lastStudy=R.cnt.study;});
  chain("picker",()=>{G=window.__g;gate();});
  chain("rankName",()=>{const l=RANKS[R.role];if(!l)return;const ro=A.roleOf();const rk=l[Math.min(l.length-1,Math.floor((R.lv-1)/3))];return rk===ro.name||rk.endsWith(ro.name)?rk:`${ro.name}, ${rk}`;},true);
  chain("goalVal",k=>{const d=jd();if(d&&d.goal){const v=d.goal(k);if(v!==undefined)return v;}},true);
  chain("tip",()=>{const d=jd();if(d&&d.tip)return d.tip();},true);
  chain("intro",()=>{const d=jd();const sn=subName(R.role);return (d&&d.intro?d.intro():"")+(sn&&!JOB[R.role]?`<p class="note">소속: ${E(sn)}</p>`:"");});
  chain("statRows",()=>{const d=jd();if(d&&d.rows)return d.rows();});
  chain("bcard",b=>{if(!R.started)return;const d=jd();try{if(d&&d.bcard)d.bcard(b);commonBcard(b);}catch(e){console.warn("RPGJobs bcard",e);}});
  chain("newDay",()=>{const d=jd();if(d&&d.newDay)d.newDay();if(R.role==="staff"&&J.sub.staff==="hq"){A.pay(2000);}});
  chain("levelUp",()=>{checkUnlocks();});
  X.xpMul=()=>((base.xpMul?base.xpMul():1)||1)*(1+0.03*J.rings.length);
  X.staRefund=()=>((base.staRefund?base.staRefund():0)||0)+(R.role==="hiker"&&(J.sub.hiker||"red")==="red"?0.15:0);
  X.heads=()=>HEADS[R.role];
  const bs=X.statusHTML;X.statusHTML=()=>(bs?bs():"")+`<h4 style="margin:6px 0 2px">신분증 지갑</h4><p>신분증 ${CAT.filter(c=>owned(c.id)).length}장, 봉인의 고리 <span class="jrings">${"◉".repeat(ringCount())||"없음"}</span>${subName(R.role)?", 소속 "+E(subName(R.role)):""}</p>`;
  chain("frame",()=>{if(!G||!R.started)return;
    {const cm=Math.floor(G.t);if(lastMin<0||cm<lastMin||cm-lastMin>240)lastMin=cm;while(lastMin<cm){lastMin++;try{onMinute(lastMin);}catch(e){console.warn("RPGJobs minute",e);}}}
    const now=performance.now();if(now-tickT<500)return;tickT=now;
    const P=G.P;if(P.riding&&!wasRiding)J.meta.rides++;wasRiding=!!P.riding;
    if(night()&&G.hourOf()>=22&&!P.inside&&near(PT.budle(),110))J.meta.nightBudle=1;
    {const nj=!P.inside&&near(PT.jaha(),45);if(nj&&!atJaha)J.meta.jaha=(J.meta.jaha||0)+1;atJaha=nj;}
    const d=jd();if(d&&d.tick){try{d.tick();}catch(e){console.warn("RPGJobs tick",e);}}});
  // rpg.js의 고리(대화, 분 단위)는 window.RPG에 직접 건다: npc-mind가 RPG를 감싸도 _ 는 그대로다
  const RP=window.RPG.__raw||window.RPG;const talk0=RP.talk;
  RP.talk=t=>{const r=talk0?talk0(t):undefined;try{if(R.started){if(t.arch==="tour"&&t._tt!==G.dayIdx()){t._tt=G.dayIdx();J.meta.tourTalk++;}const d=jd();if(d&&d.talk)d.talk(t);
      if(R.role==="staff"&&J.sub.staff!=="facility"&&J.sub.staff!=="hq"&&/fresh|senior/.test(t.arch)&&t._sd!==G.dayIdx()){t._sd=G.dayIdx();G.P.rep++;}
      if(t._ed!==G.dayIdx()&&rr()<0.18){const others=Object.keys(J.wallet).filter(k=>k!==R.role&&ECHO[k]);if(others.length){t._ed=G.dayIdx();$("cbody").insertAdjacentHTML("beforeend",`<p class="note">${E(ECHO[pk(others)])}</p>`);}}}}catch(e){console.warn("RPGJobs talk",e);}return r;};
  // 분 단위 일은 frame에서 게임 시각이 넘어갈 때 처리한다 (RPG.minute는 npc-mind가 합성하므로 건드리지 않는다)
  const onMinute=m=>{if(R.cnt.meals>lastMeals)J.meta.meals+=R.cnt.meals-lastMeals;lastMeals=R.cnt.meals;if(R.cnt.study>lastStudy)J.meta.study+=R.cnt.study-lastStudy;lastStudy=R.cnt.study;
    const d=jd();if(d&&d.minute)d.minute(m);if(m%5===0)checkUnlocks();};
  A.rolePicker=gate;
  const add=()=>{const btns=document.querySelector("#hud .btns");if(!btns){setTimeout(add,300);return;}if($("jobBtn"))return;const b=document.createElement("button");b.type="button";b.id="jobBtn";b.textContent="신분증";b.title="신분증 지갑";b.onclick=()=>{G=window.__g;R.started?wallet():gate();};btns.appendChild(b);};add();
  // 게임 메뉴(Tab) 캐릭터 쪽에도 지갑 버튼: 휴대폰 HUD에는 '신분증' 버튼이 접혀 안 보인다
  const hookMenu=()=>{const GM=window.GameMenu;if(!GM||!GM.render||!GM.render.char){setTimeout(hookMenu,400);return;}if(GM._jobs)return;GM._jobs=true;const c0=GM.render.char;
    GM.render.char=body=>{c0(body);try{const d=document.createElement("div");d.className="gm-sec";const n=ringCount();
      d.innerHTML=`<h3>신분증 지갑</h3><p>신분증 ${CAT.filter(c=>owned(c.id)).length}장, 봉인의 고리 <span class="jrings">${"◉".repeat(n)||"아직 없음"}</span>${n?` (경험치 +${n*3}%)`:""}</p>`;
      const b=document.createElement("button");b.type="button";b.className="gm-big";b.id="gm-wallet";b.innerHTML="🪪 지갑 열기 <small>다른 신분증으로 갈아 끼우기</small>";b.onclick=()=>{try{GM.close();}catch(_){}G=window.__g;R.started?wallet():gate();};d.appendChild(b);body.appendChild(d);}catch(e){console.warn("RPGJobs menu",e);}};};hookMenu();
  X._ids={J,CAT,JOB,gate,wallet,issue,begin,resume,checkUnlocks,sealNow,ringCount,ser,de};
  window.RPGJobs={list:()=>CAT.filter(c=>A.ROLES[c.id]).map(c=>({id:c.id,name:A.ROLES[c.id].name,icon:A.ROLES[c.id].icon,hand:c.hand,open:isOpen(c.id),lock:c.lock||"",lv:lvOf(c.id)})),
    current:()=>R.started?R.role:null,started:()=>!!R.started,begin:(role,opt)=>{G=window.__g;return isOpen(role)?begin(role,opt):false;},wallet:()=>{G=window.__g;wallet();},gate:()=>{G=window.__g;gate();},rings:ringCount,state:J};}
boot();
})();
