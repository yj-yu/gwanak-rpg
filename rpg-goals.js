/* 관악 RPG 6차: 목표 수첩 (window.RPGGoals, 파일 rpg-goals.js). rpg-ids.js 다음에 로드한다.
   - 도전 과제: 신분 17종마다 8개, 과제마다 ★ 세 단계(동, 은, 금). 신분 하나에 ★ 24개, 모두 408개.
   - 숙련도: 그 신분의 ★ 수로 견습 → 숙련(6) → 달인(12) → 명인(18). 숙련: 그 신분 경험치 +5%, 달인: 체력 소모 −10%와 날마다 수당 3,000원,
     명인: 칭호와 모든 신분 경험치 +2%.
   - 오늘의 의뢰: 날마다 지금 신분에 맞는 작은 목표 3개. 다 하면 개근 도장, 연속 개근일수만큼 보상이 커진다.
   - 겸직 콤보: 두 신분을 모두 숙련 이상으로 올리면 열리는 조합 12개(콤보마다 경험치 +2%, 칭호).
   - 주간 목표 다음 단계: 첫 주 결산 뒤에는 주간 목표를 다 채울 때마다 목표치가 1.6배로 오른다.
   수치는 각 모듈이 이미 세고 있는 값(rpg.js R.cnt, rpg-more M, rpg-jobs __rpgj, rpg-ids 신분별 상태)과 여기서 새로 세는 걸음, 대화, 밤, 수입, 출근일, 셔틀을 쓴다. */
(function(){
"use strict";
const rr=()=>Math.random();
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const QUIET=!!navigator.webdriver&&!/[?&]rpg=1/.test(location.search);
let G=null,A=null,R=null,X=null,M=null,S=null;
/* 저장 상태: stars{role:{goalId:n}}, t{role:{walk,talks,night,earn,days,ride,lastDay}}, daily, streak, tier{role}, combos[], ranks{role} */
const Z={v:1,stars:{},t:{},daily:null,streak:0,streakDay:-9,dailyDone:0,tier:{},combos:[],ranks:{},peak:{}};
window.__rpgz=Z;
let lastXZ=null,lastPay=null,tickT=0,payHold=0,baseGoals={};
const tr=(role)=>Z.t[role||R.role]||(Z.t[role||R.role]={walk:0,talks:0,night:0,earn:0,days:0,ride:0,lastDay:-9});
const JJ=()=>window.__rpgj||{};            // rpg-jobs.js: 라이더, 지킴이, 오리 집계
const IS=k=>((window.__rpgid||{}).s||{})[k]||{}; // rpg-ids.js: 신분별 진행
const cnt=k=>R.cnt[k]||0;
const peak=(k,v)=>{const id=R.role+":"+k;if(v>(Z.peak[id]||0))Z.peak[id]=v;return Z.peak[id]||0;};

/* ───────── 도전 과제 ─────────
   [id, 이름, 설명, 값 함수, [동,은,금], 단위, 하루치(오늘의 의뢰용, 없으면 의뢰에 안 나옴)] */
const C=(id,n,d,f,th,u,day)=>({id,n,d,f,th,u:u||"",day:day||0});
const COMMON={
 walk:(n,d,th)=>C("walk",n,d,()=>Math.floor(tr().walk),th,"m",600),
 talks:(n,d,th)=>C("talks",n,d,()=>tr().talks,th,"번",4),
 night:(n,d,th)=>C("night",n,d,()=>Math.floor(tr().night),th,"분",0),
 earn:(n,d,th)=>C("earn",n,d,()=>Math.floor(tr().earn),th,"원",0),
 days:(n,d,th)=>C("days",n,d,()=>tr().days,th,"일",0),
 ride:(n,d,th)=>C("ride",n,d,()=>tr().ride,th,"번",1),
 meals:(n,d,th)=>C("meals",n,d,()=>cnt("meals"),th,"끼",1),
 study:(n,d,th)=>C("study",n,d,()=>Math.floor(cnt("study")),th,"분",60)};
const GOALS={
 student:[C("attend","출석부의 단골","수업에 출석하기. 지각도 출석이다",()=>cnt("attend"),[5,15,40],"회",2),
  COMMON.meals("학식 도장깨기","학식 먹기. 오늘의 메뉴는 묻지 않는다",[5,15,40]),
  COMMON.study("중도 지박령","도서관에서 버틴 시간",[120,480,1200]),
  C("gpa","학점 방어전","4.3 만점에서 살아남기",()=>peak("gpa",G.P.gpa),[3.3,3.8,4.2],"점"),
  COMMON.talks("밥약의 달인","사람들에게 말 걸기. 선배라면 더 좋다",[10,40,120]),
  COMMON.walk("3대 바보의 후예","걸어서 다닌 거리. 셔틀은 사치다",[3000,12000,40000]),
  COMMON.ride("낙동강 오리알 방지","셔틀 타기. 막차는 02:00",[3,12,30]),
  COMMON.night("새벽 감성","밤 10시~새벽 5시에 밖에 있던 시간",[60,240,720])],
 grad:[C("exp","돌았다… 드디어 돌았다","실험 돌리기",()=>cnt("exp"),[3,12,30],"회",1),
  C("paper","간단한 수정","논문 진척. 그림 3은 색만 바꾸면 된다",()=>peak("paper",Math.floor(R.s.paper||0)),[50,80,100],"%"),
  C("meet","랩미팅 생존자","지도교수 미팅, 면담 버티기",()=>cnt("meet"),[1,3,8],"회"),
  C("mental","멘탈 갑옷","멘탈 지키기 (가장 높았던 값)",()=>peak("mental",Math.round(R.s.mental||0)),[75,88,98],"점"),
  COMMON.night("연구실 불은 안 꺼진다","밤 10시~새벽 5시에 깨어 있던 시간",[120,480,1500]),
  COMMON.meals("학식이 유일한 낙","학식 먹기",[5,15,40]),
  COMMON.talks("같이 하소연하기","사람들과 이야기하기",[8,30,90]),
  COMMON.days("연구실의 나날","대학원생으로 보낸 날",[3,7,20])],
 prof:[C("lect","이건 시험에 나와요","강의 진행하기",()=>cnt("lect"),[3,10,30],"회",1),
  C("eval","강의평가 열어 볼 용기","강의평가 (가장 높았던 값)",()=>R.s.evalN?peak("eval",R.s.eval):0,[3.8,4.2,4.6],"점"),
  C("prop","금요일 18시 마감","연구비 제안서 진척",()=>peak("prop",Math.floor(R.s.prop||0)),[40,80,100],"%"),
  C("meet","좋은 질문입니다","대학원생 면담",()=>cnt("meet"),[2,6,15],"회",1),
  C("ppaper","리뷰어 2와의 전쟁","논문 진척",()=>peak("ppaper",Math.floor(R.s.paper||0)),[30,60,100],"%"),
  COMMON.talks("교수님이 먼저 인사하셨어","사람들에게 말 걸기",[8,30,90]),
  COMMON.walk("주차 자리 찾아 삼만리","걸어서 다닌 거리",[2000,8000,25000]),
  COMMON.days("정년까지 앞으로","교수로 보낸 날",[3,7,20])],
 staff:[C("desk","다음 분 오세요","민원 처리",()=>cnt("desk"),[10,40,120],"건",5),
  C("acc","규정집을 외운 사람","심사 정확도 (민원 5건 이상, 가장 높았던 값)",()=>cnt("desk")>=5?peak("acc",Math.round(100*cnt("deskOk")/cnt("desk"))):0,[70,85,95],"%"),
  C("fix","화장실 휴지 없음","시설 고장 처리",()=>cnt("fix"),[3,12,30],"건",1),
  C("offwork","깔끔한 마무리의 달인","하루 업무 깔끔히 마무리",()=>cnt("offwork"),[2,6,15],"번"),
  COMMON.talks("담당자가 맞습니다","사람들에게 말 걸기",[8,30,90]),
  COMMON.meals("오늘의 학식 정보통","학식 먹기",[5,15,40]),
  COMMON.walk("공문보다 발이 빠르다","걸어서 다닌 거리",[2000,8000,25000]),
  COMMON.days("근속","교직원으로 보낸 날",[3,7,20])],
 hiker:[C("stamps","스탬프 수집가","등산 스탬프",()=>R.stamps.size,[3,5,7],"개",1),
  C("climb","오르막이 평지","누적 오르막",()=>Math.floor(R.climb||0),[300,1200,4000],"m",150),
  C("guide","길 잃은 새내기 구조대","길 안내",()=>cnt("guide"),[2,6,15],"번"),
  C("summit","진짜 정상은 저기","능선 최고점 도달",()=>cnt("summit"),[1,2,5],"번"),
  COMMON.walk("관악 종주","걸어서 다닌 거리",[4000,15000,50000]),
  COMMON.talks("오이 나눔","산에서 캠퍼스에서 말 걸기",[6,25,80]),
  COMMON.meals("하산주 대신 학식","학식 먹기",[3,10,25]),
  COMMON.days("주말마다 온다","등산객으로 보낸 날",[3,7,20])],
 driver:[C("pax","만원 셔틀","승객 수송",()=>(M||{}).pax||0,[80,300,1000],"명",40),
  C("served","정류장의 약속","정류장 정차 처리",()=>(M||{}).stopsServed||0,[10,50,150],"곳",6),
  C("laps","순환의 미학","왕복 완주",()=>(M||{}).laps||0,[1,5,15],"번"),
  C("clean","무민원 운행","정차 20곳 이상에서 놓친 정류장 비율 낮추기 (점수)",()=>{const m=M||{};return (m.stopsServed||0)>=20?peak("clean",Math.round(100*(1-(m.missed||0)/((m.stopsServed||0)+(m.missed||0))))):0;},[80,92,98],"점"),
  COMMON.days("중간엔 안 서요","셔틀 기사로 보낸 날",[3,7,20]),
  COMMON.night("심야 셔틀","밤 10시 이후 운행한 시간",[30,120,400]),
  COMMON.earn("운행 수당","번 돈",[20000,80000,250000]),
  COMMON.walk("바퀴는 굴러간다","달린 거리",[5000,25000,90000])],
 cat:[C("snack","츄르 감별사","간식 얻기",()=>(M||{}).snack||0,[5,20,60],"번",3),
  C("nap","낮잠 장인","낮잠 잔 시간",()=>(M||{}).nap||0,[120,600,1800],"분",60),
  C("turf","명당은 내 것","영역 표시",()=>((M||{}).turf||{size:0}).size,[3,5,7],"곳"),
  C("photo","관악당 스타","사진 찍히기",()=>(M||{}).photo||0,[2,8,25],"번",1),
  COMMON.walk("담장 위의 산책","돌아다닌 거리",[1500,6000,20000]),
  COMMON.night("밤의 순찰대장","밤 10시~새벽 5시에 돌아다닌 시간",[60,300,900]),
  COMMON.talks("사람 길들이기","사람에게 다가가기",[5,20,60]),
  COMMON.days("아홉 목숨 중 하루","고양이로 보낸 날",[3,7,20])],
 rider:[C("deliv","콜의 굴레","배달 완료",()=>JJ().deliv||0,[5,25,80],"건",3),
  C("ontime","국물은 식지 않는다","제시간 배달",()=>JJ().ontime||0,[5,20,60],"건",2),
  C("dongs","걸어 다니는 동 번호부","외운 동 번호",()=>(JJ().dongs||[]).length,[5,15,30],"개"),
  C("tips","팁은 정직하다","받은 팁",()=>JJ().tips||0,[10000,50000,150000],"원"),
  COMMON.walk("주행 거리","달린 거리",[6000,30000,100000]),
  COMMON.night("야식 원정대의 은인","밤 10시~새벽 5시에 달린 시간",[60,300,900]),
  COMMON.earn("오늘도 수고했다","번 돈",[30000,120000,400000]),
  COMMON.days("비가 와도 간다","라이더로 보낸 날",[3,7,20])],
 guard:[C("patrol","손전등 불빛","순찰 지점 확인",()=>JJ().patrol||0,[10,40,120],"곳",5),
  C("guide","막차 타세요","늦은 학생 귀가 안내",()=>JJ().guide||0,[3,12,30],"명",1),
  C("nothing","아무것도 없습니다","같은 대답 하기",()=>JJ().nothing||0,[5,20,60],"번",2),
  C("calm","뒤돌지 않는 사람","들개 무사히 지나치기",()=>JJ().calm||0,[2,6,15],"번"),
  C("rounds","한 바퀴 더","순찰 한 바퀴 완주",()=>JJ().rounds||0,[1,5,15],"번"),
  COMMON.night("잠들지 않는 수호자","밤 10시~새벽 5시에 근무한 시간",[120,600,1800]),
  COMMON.walk("발로 지키는 캠퍼스","걸어서 다닌 거리",[4000,15000,50000]),
  COMMON.days("06:00 교대","지킴이로 보낸 날",[3,7,20])],
 duck:[C("ducklings","줄줄이 귀가","아기 오리 집에 데려오기",()=>JJ().ducklings||0,[5,15,45],"마리",2),
  C("refuse","빵은 사양합니다","빵 정중히 거절",()=>JJ().refuse||0,[3,12,35],"번",1),
  C("cross","셔틀도 멈춘다","오리 가족 길 건너기",()=>JJ().cross||0,[2,8,25],"번",1),
  C("swim","자하연 전세","자하연에서 수영한 시간",()=>Math.floor(JJ().swim||0),[30,150,500],"분",15),
  C("dphoto","꽥 한 번에 사진 열 장","사진 찍히기",()=>JJ().photo||0,[2,8,25],"번"),
  COMMON.walk("뒤뚱뒤뚱","돌아다닌 거리",[1500,6000,20000]),
  COMMON.talks("학번이 몇이니","사람에게 다가가기",[5,20,60]),
  COMMON.days("연못의 주인","오리로 보낸 날",[3,7,20])],
 cook:[C("served","식판은 돌아온다","배식",()=>IS("cook").served||0,[20,90,300],"명",10),
  C("regular","한 국자 더","단골 만들기",()=>IS("cook").regular||0,[3,12,35],"명",1),
  C("perfect","한 명도 빠짐없이","완벽한 배식",()=>IS("cook").perfect||0,[1,5,15],"회"),
  C("brk","천 원의 기적","천원의 아침 근무",()=>IS("cook").brk||0,[1,4,12],"번"),
  COMMON.earn("일당","번 돈",[60000,240000,800000]),
  COMMON.talks("오늘 국 뭐예요","사람들과 이야기하기",[6,25,80]),
  COMMON.days("새벽 출근","조리원으로 보낸 날",[3,7,20]),
  COMMON.walk("식자재 나르기","걸어서 다닌 거리",[1500,6000,20000])],
 exchange:[C("kor","▒가 사라진다","한국어 실력",()=>Math.round(IS("exchange").kor||0),[40,70,100],"점"),
  C("bucket","관악 버킷리스트","버킷리스트 채우기",()=>(IS("exchange").bucket||[]).length,[4,6,8],"개"),
  C("xch","서로의 말","언어교환",()=>IS("exchange").xch||0,[2,8,20],"회",1),
  C("attend","알아듣는 척","수업 출석",()=>cnt("attend"),[3,10,25],"회",1),
  COMMON.meals("젓가락 마스터","학식 먹기",[4,12,30]),
  COMMON.talks("밥약이 뭐예요","사람들에게 말 걸기",[10,40,120]),
  COMMON.ride("중간엔 안 선대요","셔틀 타기",[2,8,20]),
  COMMON.walk("산이 학교 안에 있네","걸어서 다닌 거리",[3000,12000,40000])],
 gosi:[C("prog","회독","진도",()=>Math.floor(IS("gosi").prog||0),[40,80,100],"%"),
  C("streak","집념","연속 공부 일수 (가장 길었던 기록)",()=>peak("streak",IS("gosi").streak||0),[2,4,7],"일"),
  C("mock","오답 노트 한 권 더","모의고사 응시",()=>IS("gosi").mock||0,[1,2,5],"회"),
  C("cup","컵밥 소믈리에","컵밥",()=>IS("gosi").cup||0,[3,12,35],"그릇",1),
  COMMON.study("순공 시간","도서관에서 버틴 시간",[240,1200,3600]),
  COMMON.night("열람실 마지막 불","밤 10시 이후 깨어 있던 시간",[60,300,900]),
  COMMON.days("D-며칠","고시생으로 보낸 날",[3,7,20]),
  COMMON.walk("독서실과 고시원 사이","걸어서 다닌 거리",[1500,6000,20000])],
 alum:[C("memo","그땐 그랬지","추억의 장소",()=>(IS("alum").memo||[]).length,[2,4,6],"곳"),
  C("treat","내리사랑","후배 밥 사주기",()=>IS("alum").treat||0,[2,6,15],"번",1),
  C("donate","천 원의 아침을 사는 사람","천원의 식사 기부",()=>IS("alum").donate||0,[10000,50000,150000],"원"),
  C("latte","말을 아끼는 선배","추억 3곳 이상 돌고도 라떼 게이지 낮게 유지 (점수)",()=>(IS("alum").memo||[]).length>=3?peak("latte",100-Math.round(IS("alum").latte||0)):0,[50,75,95],"점"),
  COMMON.talks("요즘은 어때요","후배들과 이야기하기",[8,30,90]),
  COMMON.meals("학식 가격표 앞에서","학식 먹기",[3,10,25]),
  COMMON.walk("없어진 건물 찾기","걸어서 다닌 거리",[2000,8000,25000]),
  COMMON.days("홈커밍","동문으로 보낸 날",[3,7,20])],
 visitor:[C("photos","인증샷 투어","인증샷",()=>(IS("visitor").photos||[]).length,[3,5,6],"곳"),
  C("giun","합격 기운","모은 합격 기운 (가장 높았던 값)",()=>peak("giun",Math.round(IS("visitor").giun||0)),[60,150,300],"점"),
  C("ask","공부 비법 수집","재학생에게 질문",()=>IS("visitor").ask||0,[3,10,25],"번",2),
  C("gathers","집합!","집합 성공",()=>IS("visitor").gathers||0,[2,6,15],"번",1),
  COMMON.talks("언니 오빠 누나 형","사람들에게 말 걸기",[8,30,90]),
  COMMON.walk("견학 만보기","걸어서 다닌 거리",[3000,12000,40000]),
  COMMON.meals("학식 맛있대","학식 먹기",[2,6,15]),
  COMMON.days("내년엔 내 학교","견학생으로 보낸 날",[2,5,12])],
 resident:[C("walks","산책 완주","강아지 산책 완주",()=>IS("resident").walks||0,[2,8,20],"번",1),
  C("routine","루틴의 힘","같은 시간 산책 연속 (가장 길었던 기록)",()=>peak("routine",IS("resident").streak||0),[2,4,7],"일"),
  C("greet","이웃사촌","이웃 인사",()=>IS("resident").greet||0,[5,25,80],"명",3),
  C("calm","침착한 보호자","강아지 달래기",()=>IS("resident").calm||0,[1,4,10],"번"),
  COMMON.walk("강아지가 가자는 대로","걸어서 다닌 거리",[4000,15000,50000]),
  COMMON.talks("개 이름만 아는 사이","사람들과 이야기하기",[6,25,80]),
  COMMON.meals("산책 끝 학식","학식 먹기",[2,6,15]),
  COMMON.days("동네 반장","주민으로 보낸 날",[3,7,20])],
 pungsu:[C("veins","지맥 읽기","다섯 지맥 찾기",()=>(IS("pungsu").veins||[]).length,[2,4,5],"곳"),
  C("mend","봉인 보강","봉인 보강",()=>IS("pungsu").mend||0,[3,12,30],"번",1),
  C("seal","불을 누르는 날","직접 본 가장 높은 봉인",()=>peak("seal",IS("pungsu").seal||0),[55,70,85],"%"),
  COMMON.night("봉인이 약한 시간","밤 10시~새벽 5시에 깨어 있던 시간",[60,300,900]),
  COMMON.walk("패철 들고 한 바퀴","걸어서 다닌 거리",[3000,12000,40000]),
  COMMON.talks("수상하게 아는 게 많다","사람들에게 말 걸기",[6,25,80]),
  COMMON.days("산이 조용한 날","풍수사로 보낸 날",[3,7,20]),
  C("rings","고리를 거는 사람","봉인의 고리",()=>{try{return window.RPGJobs.rings();}catch(_){return 0;}},[6,9,12],"개")]};
const RANKN=["견습","숙련","달인","명인"],RANKAT=[0,6,12,18];
const STARN=["","동","은","금"];
const starsOf=role=>Object.values(Z.stars[role]||{}).reduce((a,b)=>a+b,0);
const rankOf=role=>{const s=starsOf(role);let r=0;for(let i=0;i<RANKAT.length;i++)if(s>=RANKAT[i])r=i;return r;};
const roleN=role=>(A.ROLES[role]||{name:role}).name;
const fmtV=(v,u)=>(u==="점"&&v%1?v.toFixed(2):Math.floor(v).toLocaleString())+u;

/* ───────── 겸직 콤보: 두 신분 모두 숙련 이상 ───────── */
const COMBOS=[["student","alum","내리사랑","밥을 얻어먹던 사람이 밥을 사는 사람이 됐다"],["grad","prof","양쪽을 다 안다","'간단한 수정'을 받아도 보고 시켜도 봤다"],
 ["student","prof","교탁의 양쪽","질문하는 쪽과 질문받는 쪽을 다 해 봤다"],["staff","guard","낮과 밤의 행정","낮엔 도장으로, 밤엔 손전등으로 캠퍼스를 지킨다"],
 ["rider","hiker","산길 배달","301동이 평지로 보이기 시작했다"],["cook","student","식판의 양면","줄 서는 쪽과 담아 주는 쪽을 다 안다"],
 ["cat","duck","자하연 동맹","연못은 오리가, 벤치는 고양이가 맡기로 했다"],["driver","rider","바퀴 달린 사람들","오르막에서 나란히 달리면 서로 손을 든다"],
 ["hiker","pungsu","지맥 산행","산을 밟는 것과 산을 읽는 것은 같은 일이었다"],["exchange","visitor","처음 온 사람들","처음 본 관악을 기억하는 사람은 길을 잘 알려 준다"],
 ["gosi","grad","마감의 동지","시험일과 학회 마감은 같은 달력에 있다"],["resident","guard","동네의 눈","아침엔 산책으로, 밤엔 순찰로 같은 길을 돈다"]];
const comboOn=c=>rankOf(c[0])>=1&&rankOf(c[1])>=1;
const myCombos=()=>COMBOS.filter(comboOn);
const mastersN=()=>Object.keys(GOALS).filter(r=>rankOf(r)>=3).length;

/* ───────── 별, 숙련 판정 ───────── */
function title(t){try{X._story.giveTitle(t);}catch(_){}}
function checkStars(){if(!R.started)return;const role=R.role,list=GOALS[role];if(!list)return;const st=Z.stars[role]||(Z.stars[role]={});const before=rankOf(role);
  let shown=0,more=0;
  for(const g of list){let v=0;try{v=g.f()||0;}catch(_){}let n=0;for(const t of g.th)if(v>=t)n++;const had=st[g.id]||0;if(n<=had)continue;
    for(let k=had+1;k<=n;k++){A.xp(25*k,"도전");A.pay(2000*k);if(shown<3){shown++;G.toast(`${"★".repeat(k)} 도전 달성: ${g.n} (${STARN[k]}), +${(2000*k).toLocaleString()}원`);}else more++;}
    st[g.id]=n;try{window.__audio&&__audio.play("badge");}catch(_){}}
  if(more)G.toast(`그 밖에 ★ ${more}개를 더 받았다. 목표 수첩에서 확인하세요`);
  const after=rankOf(role);if(after>before){Z.ranks[role]=after;const ro=A.ROLES[role];
    const perk=["","이 신분의 경험치 +5%","체력 소모 −10%, 날마다 수당 3,000원",`칭호 「${ro.name} 명인」, 모든 신분의 경험치 +2%`][after];
    if(after===3)title(ro.name+" 명인");else if(after===2)title(ro.name+" 달인");
    G.post("관악당봇",`${ro.name} ${RANKN[after]}이(가) 나왔습니다 ${ro.icon}`);
    const show=()=>{G.cardOpen(`${ro.icon} ${ro.name} ${RANKN[after]}`,`숙련도 상승, ★ ${starsOf(role)}/${list.length*3}`,`<p>도전 과제의 별이 쌓여 <b>${E(RANKN[after])}</b>이(가) 됐다.</p><p class="note">특전: ${E(perk)}</p>`);G.act("목표 수첩 보기",()=>book(),true);G.act("닫기",G.closeCard);};
    if(QUIET)G.toast(`${ro.name} ${RANKN[after]}!`);else A.R.queue.push(show);}
  for(const c of COMBOS){const id=c[0]+"+"+c[1];if(Z.combos.includes(id)||!comboOn(c))continue;Z.combos.push(id);title(c[2]);G.toast(`🤝 겸직 콤보: ${c[2]} (${roleN(c[0])} + ${roleN(c[1])}), 경험치 +2%`);}}

/* ───────── 오늘의 의뢰 ───────── */
function rollDaily(){if(!R.started)return;const role=R.role,d=G.dayIdx();if(Z.daily&&Z.daily.day===d&&Z.daily.role===role)return;
  const pool=(GOALS[role]||[]).filter(g=>g.day>0);const pick=[];const p=pool.slice();while(pick.length<3&&p.length)pick.push(p.splice(Math.floor(rr()*p.length),1)[0]);
  Z.daily={day:d,role,items:pick.map(g=>{let b=0;try{b=g.f()||0;}catch(_){}return {g:g.id,need:g.day,base:b,done:false};}),all:false};}
function dailyProg(it){const g=(GOALS[Z.daily.role]||[]).find(x=>x.id===it.g);if(!g)return [0,it.need,null];let v=0;try{v=g.f()||0;}catch(_){}return [Math.max(0,Math.min(it.need,Math.floor(v-it.base))),it.need,g];}
function checkDaily(){const D=Z.daily;if(!D||D.role!==R.role||D.day!==G.dayIdx())return rollDaily();
  for(const it of D.items){if(it.done)continue;const [v,n,g]=dailyProg(it);if(g&&v>=n){it.done=true;A.xp(25,"의뢰");A.pay(2000);G.toast(`📋 오늘의 의뢰 완료: ${g.n} +2,000원`);}}
  if(!D.all&&D.items.length&&D.items.every(i=>i.done)){D.all=true;Z.streak=(Z.streakDay===D.day-1||Z.streakDay===D.day)?Z.streak+(Z.streakDay===D.day?0:1):1;Z.streakDay=D.day;Z.dailyDone++;
    const bonus=3000+1000*Math.min(7,Z.streak);A.pay(bonus);A.xp(40+10*Math.min(7,Z.streak),"개근");G.toast(`🗓️ 오늘의 의뢰 개근! 연속 ${Z.streak}일, +${bonus.toLocaleString()}원`);
    if(Z.streak===3)title("3일 개근");if(Z.streak===7)title("주간 개근왕");}}

/* ───────── 주간 목표 다음 단계 (첫 주 결산 뒤부터) ───────── */
function applyTier(role){const ro=A.ROLES[role];if(!ro)return;if(!baseGoals[role])baseGoals[role]=ro.goals.map(g=>g.slice());const t=Z.tier[role]||0;
  ro.goals=baseGoals[role].map(([k,l,n])=>[k,l,n>1?Math.round(n*Math.pow(1.6,t)/(n>=1000?100:1))*(n>=1000?100:1):n]);}
function checkTier(){if(!R.started||!R.weekDone)return;const role=R.role;let done=0;try{done=A.goalsDone();}catch(_){return;}if(done<1)return;
  const ro=A.ROLES[role];if(!baseGoals[role])baseGoals[role]=ro.goals.map(g=>g.slice());if(!baseGoals[role].some(g=>g[2]>1))return;
  Z.tier[role]=(Z.tier[role]||0)+1;const t=Z.tier[role];A.xp(120,"주간 목표");A.pay(10000);applyTier(role);A.renderUI();G.toast(`🎯 주간 목표 완수! ${t+1}단계 목표가 열렸다 (+10,000원)`);}

/* ───────── 화면 ───────── */
function injectCSS(){const c=document.createElement("style");c.textContent=`
.zg{display:grid;gap:5px;margin:6px 0}.zg .it{border:1px solid var(--line);border-radius:8px;padding:6px 9px}
.zg .it b{font-size:14px}.zg .it .st{float:right;color:var(--amber);letter-spacing:1px}.zg .it small{display:block;color:var(--muted);font-size:12px}
.zg .it .bar{margin-top:4px;height:4px}.zg .it.full{border-color:var(--amber)}
.zd{margin:4px 0 8px;padding-left:18px}.zd li.done{opacity:.6;text-decoration:line-through}
.zrank{font-family:var(--display);color:var(--amber);font-size:16px}
#goalSec ul{margin:2px 0 0;padding-left:18px}#goalSec li.done{opacity:.6;text-decoration:line-through}#goalSec .zs{float:right;font-size:12px;color:var(--amber)}
@media (max-width:760px){.zg .it b{font-size:13px}}`;document.head.appendChild(c);}
function goalRow(g,role,live){const st=(Z.stars[role]||{})[g.id]||0;let v=0;if(live){try{v=g.f()||0;}catch(_){}}const nx=g.th[Math.min(2,st)];const pct=st>=3?100:live?Math.min(100,100*v/nx):0;
  return `<div class="it${st>=3?" full":""}"><span class="st">${"★".repeat(st)}${"☆".repeat(3-st)}</span><b>${E(g.n)}</b><small>${E(g.d)}${live?`, ${E(fmtV(v,g.u))}${st<3?" / "+E(fmtV(nx,g.u))+" ("+STARN[st+1]+")":""}`:`, 목표 ${g.th.map(t=>fmtV(t,g.u)).join(" → ")}`}</small>${live&&st<3?`<div class="bar"><i style="width:${pct}%"></i></div>`:""}</div>`;}
function book(role){role=role||R.role;const ro=A.ROLES[role]||A.roleOf();const list=GOALS[role]||[];const live=R.started&&role===R.role;const rk=rankOf(role),s=starsOf(role);const nextAt=RANKAT[rk+1];
  let daily="";if(live){rollDaily();const D=Z.daily;daily=`<h4 style="margin:8px 0 2px">📋 오늘의 의뢰 <small class="note">연속 개근 ${Z.streak}일</small></h4><ul class="zd">${D.items.map(it=>{const [v,n,g]=dailyProg(it);return `<li class="${it.done?"done":""}">${E(g?g.n:"")} <span class="note">${v.toLocaleString()}/${n.toLocaleString()}${g?g.u:""}</span></li>`;}).join("")||"<li>오늘은 의뢰가 없어요</li>"}</ul>`;}
  const combos=COMBOS.filter(c=>c[0]===role||c[1]===role).map(c=>{const on=comboOn(c);const other=c[0]===role?c[1]:c[0];return `<li class="${on?"":"note"}">${on?"🤝":"🔒"} <b>${E(c[2])}</b>, ${E(roleN(other))}도 숙련 이상${on?", "+E(c[3]):""}</li>`;}).join("");
  G.cardOpen(`📒 목표 수첩`,`${ro.icon} ${ro.name}`,`<p><span class="zrank">${E(RANKN[rk])}</span>, ★ ${s}/${list.length*3}${nextAt?` <small class="note">(${RANKN[rk+1]}까지 ★ ${nextAt-s}개)</small>`:" <small class=\"note\">최고 등급</small>"}</p>
   <p class="note">숙련: 이 신분 경험치 +5%, 달인: 체력 소모 −10%, 날마다 3,000원, 명인: 칭호, 모든 신분 경험치 +2%${(Z.tier[role]||0)?`, 주간 목표 ${Z.tier[role]+1}단계`:""}</p>${daily}
   <h4 style="margin:8px 0 2px">⭐ 도전 과제</h4><div class="zg">${list.map(g=>goalRow(g,role,live)).join("")}</div>
   ${combos?`<h4 style="margin:8px 0 2px">🤝 겸직 콤보</h4><ul class="zd" style="list-style:none;padding-left:2px">${combos}</ul>`:""}`);
  G.act("닫기",G.closeCard,true);G.act("다른 신분의 수첩",overview);}
function overview(){const roles=Object.keys(GOALS).filter(r=>A.ROLES[r]);const tot=roles.reduce((a,r)=>a+starsOf(r),0);
  G.cardOpen("📒 목표 수첩, 전체",`★ ${tot}/${roles.length*24}, 겸직 콤보 ${myCombos().length}/${COMBOS.length}, 명인 ${mastersN()}`,`<div class="roles jgate" id="zov"></div><p class="note">해 본 적 없는 신분의 과제도 미리 볼 수 있어요. 별은 그 신분으로 지내는 동안에만 쌓입니다.</p>`);
  for(const r of roles){const ro=A.ROLES[r];let open=true;try{open=window.RPGJobs.list().find(x=>x.id===r).open;}catch(_){}const b=document.createElement("button");b.type="button";
    b.innerHTML=open?`<b>${ro.icon} ${E(ro.name)}</b><br><small>${E(RANKN[rankOf(r)])}, ★ ${starsOf(r)}/24</small>`:`<b>🔒 ???</b><br><small>아직 잠긴 신분</small>`;b.disabled=!open;if(open)b.onclick=()=>book(r);$("zov").appendChild(b);}
  G.act("닫기",G.closeCard,true);if(R.started)G.act("지금 신분으로",()=>book());}
function sidePanel(){const sec=$("goalSec");if(!sec||!R.started)return;const D=Z.daily;const role=R.role;if(!D||D.role!==role){sec.hidden=!GOALS[role];return;}sec.hidden=false;
  const list=$("goalDaily"),html=D.items.map(it=>{const [v,n,g]=dailyProg(it);return `<li class="${it.done?"done":""}">${E(g?g.n:"")} <span class="note">${v.toLocaleString()}/${n.toLocaleString()}</span></li>`;}).join("");
  if(list._h!==html){list.innerHTML=html;list._h=html;}
  const el=$("goalStars"),text=`${RANKN[rankOf(role)]} ★ ${starsOf(role)}/24`;
  if(el._h!==text){el.textContent=text;el._h=text;}}
function addUI(){const side=$("side"),rs=$("rpgSec");if(side&&rs&&!$("goalSec")){const sec=document.createElement("section");sec.id="goalSec";sec.hidden=true;
    sec.innerHTML=`<h2>오늘의 의뢰 <span class="zs" id="goalStars"></span></h2><ul id="goalDaily"></ul><div class="note"><a href="#" id="goalOpen">목표 수첩 열기</a></div>`;rs.insertAdjacentElement("afterend",sec);
    $("goalOpen").onclick=e=>{e.preventDefault();G=window.__g;book();};}
  const btns=document.querySelector("#hud .btns");if(btns&&!$("goalBtn")){const b=document.createElement("button");b.type="button";b.id="goalBtn";b.textContent="목표";b.title="목표 수첩";b.onclick=()=>{G=window.__g;R.started?book():overview();};btns.appendChild(b);}
  const GM=window.GameMenu;if(GM&&GM.render&&GM.render.char&&!GM._goals){GM._goals=true;const c0=GM.render.char;GM.render.char=body=>{c0(body);try{if(!R.started)return;const d=document.createElement("div");d.className="gm-sec";const role=R.role;
      d.innerHTML=`<h3>목표 수첩</h3><p>${E(roleN(role))} ${E(RANKN[rankOf(role)])}, ★ ${starsOf(role)}/24, 연속 개근 ${Z.streak}일, 겸직 콤보 ${myCombos().length}개</p>`;
      const b=document.createElement("button");b.type="button";b.className="gm-big";b.id="gm-goals";b.innerHTML="📒 목표 수첩 열기 <small>도전 과제, 오늘의 의뢰, 숙련도</small>";b.onclick=()=>{try{GM.close();}catch(_){}G=window.__g;book();};d.appendChild(b);body.appendChild(d);}catch(e){console.warn("RPGGoals menu",e);}};}
  if(!$("goalSec")||!$("goalBtn")||!(window.GameMenu&&window.GameMenu._goals))setTimeout(addUI,500);}

/* ───────── 저장 ───────── */
function hookSave(){const SV=window.RPGSave;if(!SV||SV._goals)return;SV._goals=true;const c0=SV.collect,a0=SV.apply;
  SV.collect=()=>{const o=c0();try{o.progress.goals=JSON.parse(JSON.stringify(Z));}catch(e){console.warn("RPGGoals ser",e);}return o;};
  SV.apply=(o,opt)=>{const ok=a0(o,opt);if(ok){try{const z=o.progress&&o.progress.goals;for(const k of ["stars","t","tier","ranks","peak"])Z[k]=(z&&z[k])||{};Z.combos=(z&&z.combos)||[];Z.daily=(z&&z.daily)||null;Z.streak=(z&&z.streak)||0;Z.streakDay=(z&&z.streakDay)??-9;Z.dailyDone=(z&&z.dailyDone)||0;
      for(const r of Object.keys(baseGoals))applyTier(r);if(R.started)applyTier(R.role);lastPay=null;lastXZ=null;payHold=performance.now()+1500;}catch(e){console.warn("RPGGoals de",e);}}return ok;};}

/* ───────── 붙이기 ───────── */
function boot(){X=window.RPGX;if(!X||!X._story||!X._more||!X._deep||!X._ids||!window.RPG||!window.RPG._||!window.RPGSave){setTimeout(boot,50);return;}
  A=window.RPG._;R=window.__rpg;M=window.__rpgm;S=window.__rpgs;injectCSS();
  const fillExtGoals=()=>{const JX=window.JobsExt;if(!JX||!JX.ROLES)return;
    for(const [id,ro] of Object.entries(JX.ROLES)){if(GOALS[id])continue;const gs=ro.goals||[];const list=[];
      for(const [k,nm,base] of gs){const b=Math.max(1,+base||2);list.push(C(k,nm,nm+" 해내기",()=>Math.floor(+JX.val(k)||0),[b,b*3,b*8],"회",Math.max(1,Math.ceil(b/2))));}
      if(!list.some(x=>x.id==="walk"))list.push(COMMON.walk("발로 뛰는 "+ro.name,"캠퍼스를 걸어서 다닌 거리",[2500,10000,30000]));
      if(id!=="squirrel"&&!list.some(x=>x.id==="talks"))list.push(COMMON.talks("반가운 얼굴","사람들과 인사하고 이야기하기",[6,24,75]));
      if(id!=="squirrel"&&!list.some(x=>x.id==="meals"))list.push(COMMON.meals("든든한 한 끼","학식 먹기",[3,10,25]));
      if(!list.some(x=>x.id==="days"))list.push(COMMON.days(ro.name+"의 하루",ro.name+"(으)로 보낸 날",[3,7,20]));
      if(!list.some(x=>x.id==="night"))list.push(COMMON.night("밤의 관악","밤 10시~새벽 5시에 깨어 있던 시간",[45,180,600]));
      if(!list.some(x=>x.id==="ride")&&id!=="squirrel")list.push(COMMON.ride("셔틀 단골","셔틀 타기",[2,8,20]));
      if(!list.some(x=>x.id==="earn"))list.push(COMMON.earn("차곡차곡","번 돈",[20000,80000,250000]));
      GOALS[id]=list.slice(0,8);}
    const exC=[["monk","hiker","산문의 도반","산길을 쓰는 마음과 산을 오르는 발걸음이 하나가 됐다"],["pastor","tutor","경청과 설명","끝까지 들어 주는 귀와 알기 쉽게 풀어 주는 입을 모두 갖췄다"],["butler","catphoto","고양이 수호대","밥그릇도 채우고 멀리서 화보도 남긴다"],["librarian","gosi","열람실의 주인","서가를 정리하는 손과 열람실을 지키는 눈을 다 안다"],["squirrel","duck","관악 자연 동맹","숲의 도토리와 연못의 물결을 모두 겪어 봤다"],["creator","reporter","관악 미디어","영상과 기사로 캠퍼스의 오늘을 기록한다"],["rotc","guard","빈틈없는 경계","새벽 구령과 한밤 순찰로 캠퍼스를 지킨다"],["clicker","student","시간표의 지배자","정각 클릭으로 공강까지 완벽한 학기를 설계한다"],["clubpres","busker","학생회관의 별","동아리 연합 회의부터 자하연 노을 공연까지 이끈다"],["gardener","yaksuman","관악의 사계절","자하연 꽃밭부터 약수정 물줄기까지 손으로 가꾼다"],["stargazer","pungsu","하늘과 땅의 이치","밤하늘의 별자리와 관악산의 지맥을 함께 읽는다"],["menuchef","cook","학식의 완성","새 레시피 개발부터 배식 러시까지 책임진다"],["tourguide","lostfound","캠퍼스 안내소","길 잃은 방문객도 주인 잃은 물건도 제자리를 찾아 준다"]];
    for(const c of exC)if(!COMBOS.some(x=>x[0]===c[0]&&x[1]===c[1]))COMBOS.push(c);};
  fillExtGoals();setTimeout(fillExtGoals,1200);hookSave();
  const base={...X};const chain=(k,fn)=>{X[k]=(...a)=>{let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  chain("start",role=>{G=window.__g;lastXZ=null;lastPay=null;payHold=performance.now()+1500;applyTier(role);tr(role);rollDaily();});
  chain("newDay",()=>{if(!R.started)return;if(rankOf(R.role)>=2)A.pay(3000);if(Z.streakDay<G.dayIdx()-1&&Z.streak>0){Z.streak=0;}rollDaily();});
  X.xpMul=()=>((base.xpMul?base.xpMul():1)||1)*(R.started&&rankOf(R.role)>=1?1.05:1)*(1+0.02*mastersN())*(1+0.02*Z.combos.length);
  X.staRefund=()=>((base.staRefund?base.staRefund():0)||0)+(R.started&&rankOf(R.role)>=2?0.1:0);
  const bs=X.statusHTML;X.statusHTML=()=>(bs?bs():"")+(R.started?`<h4 style="margin:6px 0 2px">목표 수첩</h4><p>${E(RANKN[rankOf(R.role)])}, ★ ${starsOf(R.role)}/24, 연속 개근 ${Z.streak}일, 겸직 콤보 ${Z.combos.length}개</p>`:"");
  chain("frame",(rdt,dt)=>{if(!G||!R.started)return;const P=G.P,t=tr();
    // 걸음: 순간이동(건물 출입, 불러오기, 셔틀 하차)은 빼려고 한 번에 30m 넘는 이동은 세지 않는다
    if(!P.inside){if(lastXZ){const d=Math.hypot(P.x-lastXZ[0],P.z-lastXZ[1]);if(d>0.2){if(d<30&&(!P.riding||R.role==="driver"))t.walk+=d;lastXZ=[P.x,P.z];}}else lastXZ=[P.x,P.z];}else lastXZ=null;
    const now=performance.now();if(now-tickT<1000)return;const el=tickT?Math.min(5,(now-tickT)/1000):0;tickT=now;
    const H=G.hourOf();if((H>=22||H<5)&&G.speed>0)t.night+=el*G.speed/10; // 게임 1분 = ×1에서 실제 10초
    if(t.lastDay!==G.dayIdx()){t.lastDay=G.dayIdx();t.days++;}
    if(P.riding&&!t._r){t.ride++;}t._r=!!P.riding;
    if(lastPay!=null&&now>payHold){const d=P.pay-lastPay;if(d>0&&d<300000)t.earn+=d;}lastPay=P.pay;
    try{checkStars();checkDaily();checkTier();sidePanel();}catch(e){console.warn("RPGGoals tick",e);}});
  const RP=window.RPG.__raw||window.RPG;const talk0=RP.talk;RP.talk=t=>{const r=talk0?talk0(t):undefined;try{if(R.started&&t&&t._zd!==G.dayIdx()+":"+R.role){t._zd=G.dayIdx()+":"+R.role;tr().talks++;}}catch(_){}return r;};
  try{X._more.TITLES.push(["z_star50","별 수집가",()=>Object.keys(GOALS).reduce((a,r)=>a+starsOf(r),0)>=50,"도전 과제 ★ 50개"],["z_star150","별이 쏟아지는 관악",()=>Object.keys(GOALS).reduce((a,r)=>a+starsOf(r),0)>=150,"도전 과제 ★ 150개"],
    ["z_combo3","겸직의 달인",()=>Z.combos.length>=3,"겸직 콤보 3개"],["z_daily10","의뢰 해결사",()=>Z.dailyDone>=10,"오늘의 의뢰 개근 10번"]);}catch(_){}
  addUI();
  X._goals={Z,GOALS,COMBOS,RANKN,starsOf,rankOf,checkStars,checkDaily,checkTier,rollDaily,book,overview,applyTier,tr};
  window.RPGGoals={book:r=>{G=window.__g;book(r);},overview:()=>{G=window.__g;overview();},stars:starsOf,rank:r=>RANKN[rankOf(r)],state:Z};}
boot();
})();
