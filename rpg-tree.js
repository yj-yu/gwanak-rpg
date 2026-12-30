/* 관악 RPG 통합 스킬트리 (rpg-tree.js) — window.Tree
   사용자 "스킬트리도 업데이트 하고 게임의 깊이를 높여", "스킬도 더 추가하고 업데이트해". 특성(rpg.js PERKS), 솜씨(rpg-grow), 전직(rpg-peak)을 한 화면에 묶는다.
   - 공통 트리 8갈래(📖 공부, 💪 몸, 🔧 손재주, 💬 말솜씨, 🧭 길눈, 🍚 요리, 🎨 예술, 🚩 리더십) 갈래마다 24노드:
     가운데 줄기 16노드(뿌리 하나에서 둘로 갈라졌다 셋이 되고 다시 모여 마지막 노드로), 오른쪽 곁가지 4노드, 고레벨 궁극 4노드(Lv 50 둘, Lv 100, Lv 150).
     옛 다섯 갈래의 0~15번 노드는 그대로(저장 호환), 16~23번이 새로 붙었다. 줄마다 Lv 1, 4, 8, 12, 18, 24, 30, 40, 50, 100, 150.
   - 직업 트리: 지금 신분증의 전직 갈래에 1차, 2차, 3차 전직마다 4노드(기본기, 비기, 요령, 숙련). 전직해야 열린다.
     직업 고유 기술(신분마다 셋, 직업 단계로 열림)은 skills-ext.js가 같은 탭 아래에 붙인다.
   - 노드 종류: 상시 p/pp(rpg-peak bon 키와 skills-ext 키: spd, slope, i_craft, i_buy, i_sell, i_gather, i_luck, i_busk, k_*, party, g_*, food, mpc, cdr),
     능력치 st(RPGX._.stat), 전투 기술 act(카드 전투와 몬스터 겨루기, MP), 생활 기술 ev(사건 카드 새 선택지),
     월드 기술 wa(skills-ext.js의 ACT: MP와 대기 시간, 빠른 칸 1~5, 기술 단계 1~5).
   - 포인트: (가진 신분증 최고 Lv − 1) + 솜씨 단계 합 + 명성 등급 + 고레벨 이정표(Lv 50 +3, Lv 100 +5, Lv 150 +8) + 다른 모듈(addSrc).
     다른 모듈이 점수를 쓰면 addSink. 초기화는 50,000원 + 쓴 점수당 3,000원(게임 돈).
   - 화면: 카드 안 SVG 노드 그래프. 노드를 누르면 아래에 지금 효과, 다음 단계 효과, 선행 노드, 레벨 조건과 '배우기'.
   - 레벨업 때 남은 점수 알림, Lv 50/100/150에 궁극 노드 알림.
   - 버튼: HUD.register("tree"), 역할 카드의 '🌳 스킬트리'. 저장 RPGSave.register("tree") (v1 그대로). 돈은 Cheat.need/cost.
   API: window.Tree = {T, NODES, BR, open(tab), learn(id), can(id), why(id), points(), reset(), rank(id), jobNodes(), acts(), bon(k), statB(k),
        addSrc(fn), addSink(fn), onReset(fn), fxHTML(n,r), wa()} */
(function(){
"use strict";
if(window.Tree)return;
const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
let G=null,A=null,R=null,X=null,PK=null;
const STN={INT:L("지능","INT"),STA:L("체력","STA"),CHA:L("매력","CHA"),LUK:L("운","LUK")};
const PKN={study:L("공부 인정","Study credit"),sta:L("체력 아끼기","Stamina saving"),gig:L("알바 수입","Part-time pay"),luck:L("사건 운","Event luck"),xp:L("경험치","XP"),paper:L("논문 진척","Thesis progress"),climb:L("오르막 기록","Climb record"),
 spd:L("평지 이동 속도","Walking speed"),slope:L("오르막, 계단 감속 줄이기","Less slowdown on slopes and stairs"),i_craft:L("제작 걸작 확률","Crafting masterpiece chance"),i_buy:L("가게 할인","Shop discount"),i_sell:L("판매가","Selling price"),
 i_gather:L("채집 두 개 확률","Double gather chance"),i_luck:L("드랍 운","Drop luck"),i_busk:L("버스킹 수입","Busking income"),
 k_study:L("공부 보상 경험치","Study reward XP"),k_explore:L("탐험, 수집 경험치","Exploration and collection XP"),k_battle:L("전투 경험치","Battle XP"),k_work:L("일 경험치","Work XP"),
 k_quest:L("의뢰, 퀘스트 경험치","Request and quest XP"),k_social:L("함께하기 경험치","Together play XP"),k_talk:L("대화 경험치","Conversation XP"),k_mini:L("놀이 활동 경험치","Play activity XP"),k_siege:L("공성전 경험치","Siege XP"),
 party:L("근처 파티원 한 명마다 경험치 (3명까지)","XP per nearby party member (up to 3)"),g_study:L("공부 솜씨 성장","Study skill growth"),g_body:L("몸 솜씨 성장","Body skill growth"),g_hand:L("손재주 솜씨 성장","Handiwork skill growth"),
 g_talk:L("말솜씨 솜씨 성장","Talk skill growth"),g_nav:L("길눈 솜씨 성장","Navigation skill growth"),food:L("식사 회복","Meal recovery"),mpc:L("기술 MP 절약","Skill MP saving"),cdr:L("기술 대기 시간 줄이기","Skill cooldown reduction")};
const ROWLV=[1,4,8,12,18,24,30,40,50,100,150];
/* 갈래 틀: [줄, 칸, 선행(any)]. 0~15 가운데 줄기, 16~19 곁가지(칸 3), 20~23 궁극 */
const TPL=[[0,1,[]],[1,0,[0]],[1,2,[0]],[2,0,[1]],[2,1,[1,2]],[2,2,[2]],[3,0,[3]],[3,1,[4]],[3,2,[5]],[4,0,[6]],[4,1,[7]],[4,2,[8]],[5,0,[9,10]],[5,2,[10,11]],[6,1,[12,13]],[7,1,[14]],
  [1,3,[0]],[3,3,[16]],[5,3,[17]],[7,3,[18]],[8,0,[15]],[8,2,[15]],[9,1,[20,21]],[10,1,[22]]];
const st=(k,v)=>({t:"st",k,v}),p=(k,v)=>({t:"p",k,v}),pp=v=>({t:"pp",v}),ev=id=>({t:"ev",id}),act=(cost,o)=>({t:"act",cost,...o}),wa=id=>({t:"wa",id});
const sv=k=>T_(()=>X._.stat(k),0);
/* 갈래마다 24개: [이름, 효과, 최대 단계]. 0~15는 옛 저장과 같은 자리 */
const BR={
 study:{n:"공부",e:"📖",nodes:[["예습 습관",p("study",0.03),3],["노트 정리",st("INT",1),3],["질문하는 버릇",ev("prof_hall"),1],["논리 폭격 II",act(15,{dmg:()=>sv("INT")*5,d:"지능×5 피해"}),1],
  ["도서관 지박령",p("study",0.04),3],["벼락치기 요령",p("xp",0.01),3],["반박의 기술",act(14,{dmg:()=>sv("INT")*3,fx:{vuln:2},d:"지능×3 피해, 2턴 흔들림"}),1],["집중의 방",st("INT",1),2],
  ["시험 운",p("luck",0.01),3],["증명 끝",act(28,{dmg:()=>sv("INT")*8,d:"지능×8 피해"}),1],["논문 감각",p("paper",0.05),3],["장학생의 여유",p("gig",0.02),2],
  ["학점의 신",st("INT",2),1],["통찰의 순간",p("xp",0.02),2],["연구의 길",p("study",0.06),2],["관악의 두뇌",act(40,{dmg:()=>sv("INT")*12,d:"지능×12 피해"}),1],
  [L("형광펜 요령","Highlighter Know-how"),p("k_study",0.04),3],[L("집중 모드","Focus Mode"),wa("focus"),5],[L("스터디 그룹","Study Group"),p("party",0.03),3],[L("공부 솜씨 가속","Study Skill Boost"),p("g_study",0.08),3],
  [L("학자의 체력","Scholar's Stamina"),pp({mpc:0.05,k_study:0.05}),3],[L("전교 1등 모드","Top of the School Mode"),wa("topmode"),5],
  [L("증명의 폭풍","Storm of Proofs"),act(55,{dmg:()=>sv("INT")*16,fx:{vuln:2},d:L("지능×16 피해, 2턴 흔들림","INT×16 damage, shaken 2 turns")}),1],[L("관악의 현자","Sage of Gwanak"),pp({study:0.1,xp:0.03,k_study:0.1}),1]]},
 body:{n:"몸",e:"💪",nodes:[["계단 체질",p("sta",0.02),3],["아침 조깅",st("STA",1),3],["공대 언덕 정복",p("climb",0.05),3],["어깨치기",act(14,{dmg:()=>sv("STA")*5,d:"체력 능력치×5 피해"}),1],
  ["지치지 않는 다리",p("sta",0.03),3],["언덕 요령",p("climb",0.05),2],["버티기",act(16,{heal:30,d:"체력 30 회복"}),1],["근지구력",st("STA",1),2],
  ["등산 호흡",p("sta",0.02),2],["돌진",act(26,{dmg:()=>sv("STA")*8,d:"체력 능력치×8 피해"}),1],["강철 허벅지",st("STA",2),1],["땀의 보상",p("gig",0.03),2],
  ["회복의 달인",act(25,{heal:50,d:"체력 50 회복"}),1],["마라톤 심장",p("sta",0.04),2],["관악 철인",p("climb",0.1),2],["불굴",act(30,{heal:20,fx:{power:3},d:"체력 20 회복, 다음 3번 공격 1.5배"}),1],
  [L("계단 다리","Stair Legs"),p("slope",0.06),3],[L("전력 질주","Full Sprint"),wa("sprint"),5],[L("숨 고르기","Catch Your Breath"),wa("breath"),5],[L("평지 보폭","Long Stride"),p("spd",0.03),3],
  [L("강철 폐","Iron Lungs"),pp({slope:0.08,sta:0.03}),3],[L("깔딱고개 돌파","Breakneck Pass Breaker"),wa("ridge"),5],
  [L("산사태 돌진","Landslide Charge"),act(60,{dmg:()=>sv("STA")*16,fx:{stun:1},d:L("체력 능력치×16 피해, 1턴 기절","STA×16 damage, stun 1 turn")}),1],[L("관악 철인 전설","Legendary Gwanak Ironman"),pp({spd:0.06,slope:0.15,sta:0.05}),1]]},
 hand:{n:"손재주",e:"🔧",nodes:[["손끝 감각",p("gig",0.03),3],["공구 다루기",st("INT",1),2],["응급 처치",act(12,{heal:25,d:"체력 25 회복"}),1],["랜선 마법",ev("wifi"),1],
  ["알바 요령",p("gig",0.04),3],["재료 눈썰미",st("LUK",1),2],["즉석 장치",act(16,{dmg:()=>sv("INT")*3,fx:{stun:1},d:"지능×3 피해, 1턴 기절"}),1],["실험 손놀림",p("paper",0.04),2],
  ["정리 정돈",p("study",0.02),2],["만능 수리",act(12,{fx:{weak:3},d:"상대 공격 30% 약화 3턴"}),1],["장인의 손",p("gig",0.05),2],["행운의 공구함",p("luck",0.015),2],
  ["기계 해부",act(26,{dmg:()=>sv("INT")*7+sv("LUK")*3,d:"지능×7+운×3 피해"}),1],["손재주 정점",st("INT",2),1],["작업 효율",p("xp",0.015),2],["관악의 장인",p("gig",0.1),1],
  [L("정밀한 손","Precise Hands"),p("i_craft",0.02),5],[L("즉석 수리","Quick Fix"),wa("fixit"),5],[L("채집 눈","Forager's Eye"),wa("forage"),5],[L("중고 장터 감각","Flea Market Sense"),p("i_sell",0.04),3],
  [L("명장의 도구함","Master's Toolbox"),pp({i_craft:0.03,i_gather:0.05}),3],[L("밤샘 공방","All-night Workshop"),wa("forge"),5],
  [L("기계 폭주","Machine Overdrive"),act(55,{dmg:()=>sv("INT")*8+sv("LUK")*4,hits:2,d:L("지능×8+운×4 피해 두 번","INT×8+LUK×4 damage twice")}),1],[L("관악의 명장","Master Craftsman of Gwanak"),pp({i_craft:0.06,gig:0.08,i_sell:0.06}),1]]},
 talk:{n:"말솜씨",e:"💬",nodes:[["인사성 II",st("CHA",1),3],["맞장구",p("luck",0.01),2],["다정한 목소리",ev("cheese"),1],["설득 II",act(12,{fx:{vuln:2},d:"상대가 받는 피해 +40% 2턴"}),1],
  ["학식 수다",p("luck",0.01),3],["수소문",ev("idcard"),1],["분위기 메이커",act(16,{heal:20,fx:{weak:2},d:"체력 20 회복, 상대 약화 2턴"}),1],["말빨",st("CHA",1),2],
  ["단톡방 관리",p("xp",0.01),3],["폭풍 질문 II",act(26,{dmg:()=>sv("CHA")*6,fx:{stun:1},d:"매력×6 피해, 1턴 기절"}),1],["사람 복",p("luck",0.015),2],["협상가",p("gig",0.03),2],
  ["연설",act(30,{dmg:()=>sv("CHA")*9,d:"매력×9 피해"}),1],["카리스마",st("CHA",2),1],["관악 인싸",p("xp",0.02),2],["관악의 목소리",act(35,{fx:{stun:2,vuln:2},d:"2턴 기절, 2턴 흔들림"}),1],
  [L("고양이 부르기","Call the Cats"),wa("cat"),5],[L("흥정","Haggling"),wa("haggle"),5],[L("동아리 분위기","Club Vibes"),p("k_social",0.05),3],[L("응원 함성","Cheer Shout"),wa("cheer"),5],
  [L("인싸의 여유","Social Ease"),pp({i_buy:0.03,k_talk:0.05}),3],[L("축제 무대","Festival Stage"),wa("stage"),5],
  [L("만장일치","Unanimous"),act(55,{dmg:()=>sv("CHA")*14,fx:{stun:2},d:L("매력×14 피해, 2턴 기절","CHA×14 damage, stun 2 turns")}),1],[L("관악의 목소리 전설","Legendary Voice of Gwanak"),pp({i_buy:0.04,k_talk:0.1,party:0.03}),1]]},
 nav:{n:"길눈",e:"🧭",nodes:[["길눈 트기",p("sta",0.02),3],["지도 암기",st("LUK",1),3],["지하 통로",ev("shower"),1],["숨은 지름길",p("climb",0.04),3],
  ["동 번호 박사",p("luck",0.01),3],["기습",act(14,{dmg:()=>sv("LUK")*5,hits:2,d:"운×5 피해 두 번"}),1],["탐험가의 감",p("xp",0.01),3],["행운의 발걸음",st("LUK",1),2],
  ["배달 동선",p("gig",0.03),2],["길 잃게 하기",act(20,{fx:{stun:2},d:"상대 2턴 기절"}),1],["야간 산행",p("sta",0.03),2],["별 보는 법",p("luck",0.015),2],
  ["급소 찌르기",act(26,{dmg:()=>sv("LUK")*9,d:"운×9 피해"}),1],["관악 지도 장인",st("LUK",2),1],["순례자",p("climb",0.08),2],["관악의 바람",act(36,{dmg:()=>sv("LUK")*6,hits:3,d:"운×6 피해 세 번"}),1],
  [L("보물 냄새","Nose for Treasure"),p("i_luck",0.03),5],[L("길 찾기 표시","Pathfinder Beacon"),wa("path"),5],[L("셔틀 시간표 감지","Shuttle Timetable Sense"),wa("shuttle"),5],[L("탐험 일지","Explorer's Log"),p("k_explore",0.05),3],
  [L("행운의 발자국","Lucky Footprints"),pp({i_luck:0.04,k_explore:0.04}),3],[L("행운의 동전","Lucky Coin"),wa("lucky"),5],
  [L("바람의 칼날","Blade of Wind"),act(55,{dmg:()=>sv("LUK")*9,hits:3,d:L("운×9 피해 세 번","LUK×9 damage three times")}),1],[L("관악 지도 그 자체","The Living Map of Gwanak"),pp({spd:0.04,i_luck:0.08,k_explore:0.1}),1]]},
 food:{n:L("요리","Cooking"),e:"🍚",nodes:[[L("학식 단골","Cafeteria Regular"),p("food",0.05),3],[L("칼질 기본기","Knife Basics"),p("i_craft",0.01),3],[L("식단 짜기","Meal Planning"),p("sta",0.02),3],[L("학식 레이더","Cafeteria Radar"),wa("radar"),5],
  [L("천원의 행복","The 1,000-won Joy"),p("i_buy",0.015),3],[L("도시락 싸기","Packed Lunch"),wa("lunchbox"),5],[L("든든한 아침","Hearty Breakfast"),p("food",0.06),3],
  [L("불맛 내기","Wok Fire"),act(16,{dmg:()=>sv("INT")*4+sv("STA")*2,d:L("지능×4+체력 능력치×2 피해","INT×4+STA×2 damage")}),1],
  [L("배식 알바 요령","Serving Shift Tricks"),p("gig",0.03),2],[L("매운맛 도전","Spicy Challenge"),act(20,{heal:30,fx:{power:2},d:L("체력 30 회복, 다음 2번 공격 1.5배","Recover 30 stamina, next 2 attacks ×1.5")}),1],
  [L("냉장고 파먹기","Fridge Raid"),p("i_gather",0.05),2],[L("식후 산책","After-meal Walk"),p("spd",0.02),2],[L("비법 육수","Secret Broth"),pp({food:0.08,sta:0.03}),2],[L("단체 주문 달인","Group Order Pro"),p("k_work",0.06),2],
  [L("학식의 정석","Cafeteria Fundamentals"),st("STA",2),1],[L("관악 밥심","Gwanak Rice Power"),act(30,{heal:60,d:L("체력 60 회복","Recover 60 stamina")}),1],
  [L("야식 감각","Late-night Snack Sense"),p("food",0.04),3],[L("커피 내리기","Pour-over Coffee"),wa("coffee"),5],[L("푸드트럭 정보통","Food Truck Insider"),p("i_buy",0.02),3],[L("영양 균형","Balanced Diet"),pp({food:0.05,mpc:0.04}),3],
  [L("학식 총괄","Head of the Cafeteria"),pp({food:0.1,gig:0.05}),3],[L("잔치 상","Feast Table"),wa("feast"),5],
  [L("솥뚜껑 강타","Pot Lid Smash"),act(55,{dmg:()=>sv("STA")*10+sv("INT")*6,d:L("체력 능력치×10+지능×6 피해","STA×10+INT×6 damage")}),1],[L("관악 밥상의 전설","Legend of the Gwanak Table"),pp({food:0.15,sta:0.06,gig:0.06}),1]]},
 art:{n:L("예술","Arts"),e:"🎨",nodes:[[L("스케치북","Sketchbook"),p("k_explore",0.03),3],[L("리듬감","Sense of Rhythm"),p("k_mini",0.04),3],[L("색감","Eye for Color"),st("CHA",1),2],[L("스케치 산책","Sketch Walk"),wa("sketch"),5],
  [L("버스킹 요령","Busking Tricks"),p("i_busk",0.05),3],[L("무대 매너","Stage Manners"),p("k_social",0.04),2],
  [L("즉흥 연주","Improvisation"),act(14,{heal:15,fx:{weak:2},d:L("체력 15 회복, 상대 약화 2턴","Recover 15 stamina, enemy weakened 2 turns")}),1],[L("사진 구도","Photo Composition"),p("k_explore",0.04),3],
  [L("영감의 순간","Moment of Inspiration"),p("xp",0.01),3],[L("앙코르","Encore"),wa("encore"),5],[L("공방 손끝","Studio Fingertips"),p("i_craft",0.015),2],[L("작품 판매","Selling Your Work"),p("i_sell",0.04),2],
  [L("관객 사로잡기","Captivate the Crowd"),act(26,{dmg:()=>sv("CHA")*7,fx:{stun:1},d:L("매력×7 피해, 1턴 기절","CHA×7 damage, stun 1 turn")}),1],[L("예술혼","Artist's Soul"),st("CHA",2),1],[L("전시회","Exhibition"),p("k_mini",0.08),2],
  [L("명작","Masterpiece"),act(36,{dmg:()=>sv("CHA")*10,fx:{vuln:2},d:L("매력×10 피해, 2턴 흔들림","CHA×10 damage, shaken 2 turns")}),1],
  [L("음감","Musical Ear"),p("k_mini",0.03),3],[L("조용한 감상","Quiet Appreciation"),wa("muse"),5],[L("포트폴리오","Portfolio"),p("i_sell",0.03),3],[L("캠퍼스 풍경화","Campus Landscapes"),pp({k_explore:0.04,luck:0.01}),3],
  [L("거장의 붓","Brush of a Master"),pp({k_mini:0.08,i_busk:0.08}),3],[L("관악 예술제","Gwanak Arts Festival"),wa("festival"),5],
  [L("대작의 울림","Resonance of a Great Work"),act(60,{dmg:()=>sv("CHA")*12,hits:2,d:L("매력×12 피해 두 번","CHA×12 damage twice")}),1],[L("관악의 예술가","Artist of Gwanak"),pp({k_mini:0.15,k_explore:0.08,i_busk:0.1}),1]]},
 lead:{n:L("리더십","Leadership"),e:"🚩",nodes:[[L("앞장서기","Taking the Lead"),p("party",0.02),3],[L("회의 진행","Running Meetings"),p("k_quest",0.04),3],[L("작전 지도","Battle Map"),p("k_battle",0.03),3],[L("집합!","Fall In!"),wa("rally"),5],
  [L("팀워크","Teamwork"),p("k_social",0.04),3],[L("방패 세우기","Raise the Shields"),act(14,{heal:10,fx:{weak:3},d:L("체력 10 회복, 상대 약화 3턴","Recover 10 stamina, enemy weakened 3 turns")}),1],
  [L("역할 분담","Dividing the Work"),p("party",0.02),2],[L("선봉","Vanguard"),act(22,{dmg:()=>sv("STA")*4+sv("CHA")*3,fx:{power:2},d:L("체력 능력치×4+매력×3 피해, 다음 2번 공격 1.5배","STA×4+CHA×3 damage, next 2 attacks ×1.5")}),1],
  [L("보급 담당","Supply Officer"),p("sta",0.02),2],[L("성벽 오르기","Scaling the Walls"),p("slope",0.05),2],[L("진군 나팔","March Bugle"),act(24,{fx:{vuln:2,weak:2},d:L("2턴 흔들림, 상대 약화 2턴","Shaken 2 turns, enemy weakened 2 turns")}),1],
  [L("전리품 분배","Sharing the Spoils"),p("i_luck",0.03),2],[L("지휘관의 눈","Commander's Eye"),p("k_battle",0.06),2],[L("깃발","The Banner"),st("CHA",2),1],[L("단결","Unity"),p("party",0.04),2],
  [L("총공격","All-out Attack"),act(38,{dmg:()=>sv("STA")*6+sv("CHA")*6,hits:2,d:L("체력 능력치×6+매력×6 피해 두 번","STA×6+CHA×6 damage twice")}),1],
  [L("공성 훈련","Siege Drill"),p("k_siege",0.05),3],[L("작전 타임","Time Out"),wa("tactic"),5],[L("동아리 연합","Club Alliance"),p("k_quest",0.04),3],[L("깃발 꽂기","Plant the Flag"),pp({k_siege:0.06,k_battle:0.03}),3],
  [L("총사령관","Supreme Commander"),pp({party:0.03,k_battle:0.06,k_siege:0.06}),3],[L("총동원령","General Mobilization"),wa("muster"),5],
  [L("관악 대첩","The Great Gwanak Victory"),act(60,{dmg:()=>(sv("STA")+sv("CHA"))*9,fx:{stun:1},d:L("(체력 능력치+매력)×9 피해, 1턴 기절","(STA+CHA)×9 damage, stun 1 turn")}),1],[L("관악의 사령관","Commander of Gwanak"),pp({party:0.05,k_battle:0.1,k_siege:0.12,k_quest:0.08}),1]]}};
const BKEYS=Object.keys(BR);
/* 생활 기술: 사건 카드 새 선택지 */
const EVX={
 prof_hall:["📖 논문 한 편 읽고 와서 질문한다",()=>{G.P.gpa=Math.min(4.3,G.P.gpa+0.05);A.xp(15);return "교수님이 그 논문 저자를 안다며 웃으셨다. 학점 +0.05";}],
 wifi:["🔧 벽의 유선 랜 포트를 찾아 꽂는다",()=>{A.xp(15);return "선 하나로 해결. 5분 전에 냈다.";}],
 cheese:["💬 급식소 봉사자에게 고양이 근황을 묻는다",()=>{A.st(10);G.P.rep+=2;A.xp(10);return "이름이 치즈가 아니라 '노랑이'였다. 인맥 +2, 체력 +10";}],
 idcard:["💬 같은 과 단톡방에 수소문해 직접 전해 준다",()=>{G.P.rep+=4;A.xp(20,"선행");return "주인이 음료를 사 들고 찾아왔다. 인맥 +4";}],
 shower:["🧭 지하 연결 통로로 건물 사이를 건넌다",()=>{A.xp(15,"길눈");return "아는 사람만 아는 통로. 우산 없이 도착했다.";}]};

/* ───────── 노드 목록 만들기 ───────── */
const rowCost=row=>row<3?1:row<6?2:row<8?3:row===8?4:row===9?5:6;
const NODES={};
for(const b of BKEYS)BR[b].nodes.forEach((nd,i)=>{const [row,col,req]=TPL[i];const id=b+i;NODES[id]={id,br:b,i,n:nd[0],fx:nd[1],max:nd[2],row,col,req:req.map(j=>b+j),lv:ROWLV[row],cost:rowCost(row),ult:row>=8};});
/* 직업 트리: 갈래(전직 1차 id)마다 1~3차 4노드씩 */
function jobNodes(){const P=window.Peak;if(!P||!R||!R.started)return [];const s=P.specOf&&P.specOf();if(!s)return [];const x=P.JOBX[s.id]||{};
  const main=Object.keys(s.cap||{INT:1})[0]||"INT";const keys=[Object.keys(s.p||{})[0]||"luck",Object.keys(x.p2||{})[0]||"luck",Object.keys(x.p3||{})[0]||"luck"];
  const names=[s.n,x.n2||s.n,x.n3||x.n2||s.n];const out=[];
  for(let g=1;g<=3;g++){const nm=names[g-1],k=keys[g-1]==="met"||keys[g-1]==="lect"||keys[g-1]==="desk"||keys[g-1]==="fix"||keys[g-1]==="guide"||keys[g-1]==="prop"?"luck":keys[g-1];
    const base=`j_${s.id}_${g}_`;const ok=()=>g===1?true:g===2?!!P.Z.adv[R.role]:!!P.Z.adv3[R.role];
    const mk=(i,n,fx,max,req,row)=>({id:base+i,br:"job",n,fx,max,req:req.map(r=>base+r),row,col:g-1,lv:[10,25,40][g-1],cost:g,stage:g,need:ok});
    out.push(mk("a",`${nm} 기본기`,p(k,k==="luck"?0.01:0.03),3,[],0),
      mk("b",`${nm} 비기`,act(12+6*g,{dmg:()=>sv(main)*(4+2*g),d:`${STN[main]}×${4+2*g} 피해`}),1,["a"],1),
      mk("c",`${nm} 요령`,g===2?act(10+4*g,{heal:20+10*g,d:`체력 ${20+10*g} 회복`}):p(g===1?"gig":"xp",g===1?0.03:0.02),g===2?1:2,["a"],2),
      mk("d",`${nm} 숙련`,st(main,1),g===3?3:2,["b","c"],3));}
  return out;}
const nodeOf=id=>NODES[id]||jobNodes().find(n=>n.id===id)||null;

/* ───────── 상태 ───────── */
const fresh=()=>({v:1,c:{},j:{},spent:0,resets:0});
let S=fresh();
const jr=()=>R&&R.started?(S.j[R.role]=S.j[R.role]||{}):{};
const rank=id=>{if(NODES[id])return S.c[id]||0;return (R&&R.started&&S.j[R.role]&&S.j[R.role][id])||0;};
const SRC=[],SINK=[],ONRESET=[];
const MILE=[[50,3],[100,5],[150,8]];
function points(){const P=window.Peak;const hl=T_(()=>P.hiLv(),R?R.lv:1)||1;const gr=T_(()=>Object.values(window.Grow.Z.sk).reduce((a,s)=>a+(s.l||0),0),0)||0;const rn=T_(()=>P.Z.rn.rank,0)||0;
  let ex=0;for(const f of SRC){try{ex+=Math.max(0,+f()||0);}catch(_){}}
  let ms=0;for(const [l,n] of MILE)if(hl>=l)ms+=n;
  let sk=0;for(const f of SINK){try{sk+=Math.max(0,+f()||0);}catch(_){}}
  const earned=Math.max(0,hl-1)+gr+rn+ex+ms;const spent=S.spent+sk;return {earned,spent,left:Math.max(0,earned-spent),from:{lv:Math.max(0,hl-1),grow:gr,rn,ex,ms,sink:sk}};}
function lvNow(){return Math.max(R?R.lv:1,T_(()=>window.Peak.hiLv(),1)||1);}
function why(id){const n=nodeOf(id);if(!n)return "없는 노드";const r=rank(id);if(r>=n.max)return "다 배웠어요";if(n.need&&!n.need())return `${n.stage}차 전직을 하면 열려요`;
  if(lvNow()<n.lv)return `Lv ${n.lv}부터`;if(n.req.length&&!n.req.some(q=>rank(q)>0))return "앞 노드를 먼저 (이어진 것 중 하나)";if(points().left<n.cost)return `점수 ${n.cost} 필요`;return "";}
const can=id=>!why(id);
function learn(id){if(!can(id))return false;const n=nodeOf(id);S.spent+=n.cost;if(NODES[id])S.c[id]=(S.c[id]||0)+1;else jr()[id]=(jr()[id]||0)+1;
  if(n.fx.t==="act")installActs();bonC=null;if(n.fx.t==="wa"&&rank(id)===1)T_(()=>window.Skills.autoBind(n.fx.id));try{A.renderUI();}catch(_){}G.toast(`🌳 ${n.n}${n.max>1?` ${rank(id)}단계`:""}`);return true;}
const RESET_BASE=50000,RESET_PER=3000;
const resetCost=()=>RESET_BASE+RESET_PER*points().spent;
function reset(){const c=resetCost();const P=G.P;if(!points().spent)return false;if(P.pay<T_(()=>Cheat.need(c),c)){G.toast("초기화 비용 "+c.toLocaleString()+"원이 필요해요");return false;}
  P.pay-=T_(()=>Cheat.cost(c),c);S.c={};S.j={};S.spent=0;S.resets++;for(const f of ONRESET)T_(f);installActs();bonC=null;G.toast("🌳 스킬트리를 초기화했어요");return true;}

/* ───────── 효과 ───────── */
let bonC=null;
function learnedAll(){const out=[];for(const id in S.c)if(S.c[id]>0&&NODES[id])out.push([NODES[id],S.c[id]]);if(R&&R.started){const jn=jobNodes();const m=S.j[R.role]||{};for(const n of jn)if(m[n.id]>0&&(!n.need||n.need()))out.push([n,m[n.id]]);}return out;}
function bon(k){if(!bonC||performance.now()-bonC.t>1000){const v={},s={};for(const [n,r] of learnedAll()){const f=n.fx;if(f.t==="p")v[f.k]=(v[f.k]||0)+f.v*r;else if(f.t==="pp")for(const q in f.v)v[q]=(v[q]||0)+f.v[q]*r;if(f.t==="st")s[f.k]=(s[f.k]||0)+f.v*r;}bonC={t:performance.now(),v,s};}return bonC.v[k]||0;}
function statB(k){bon("_");return bonC.s[k]||0;}
/* 전투 기술: rpg-deep SKILLS에 t_ 기술로 넣고, 배운 것만 D.skills에 getter(한 전투에 한 번) */
const used={};const ACTS={};
function actSkill(n){const id="t_"+n.id;if(ACTS[id])return ACTS[id];const f=n.fx;const mark=()=>{used[id]=T_(()=>X._deep.D.battles,0);};
  const sk={id,n:"🌳 "+n.n,d:f.d,branch:"tree",tier:9,req:[],max:1,kind:"active",cost:f.cost,hits:f.hits||1};
  if(f.dmg)Object.defineProperty(sk,"dmg",{enumerable:true,get(){mark();return f.dmg;}});
  if(f.heal)Object.defineProperty(sk,"heal",{enumerable:true,get(){mark();return f.heal;}});
  if(f.fx)Object.defineProperty(sk,"fx",{enumerable:true,get(){mark();return f.fx;}});
  ACTS[id]=sk;return sk;}
function installActs(){const D=T_(()=>X._deep.D,null),Ls=T_(()=>X._deep.SKILLS,null);if(!D||!Ls)return;const want=new Set();
  for(const [n] of learnedAll())if(n.fx.t==="act"){const sk=actSkill(n);want.add(sk.id);if(!Ls.includes(sk))Ls.push(sk);}
  for(const id of Object.keys(ACTS)){const d=Object.getOwnPropertyDescriptor(D.skills,id);
    if(want.has(id)){if(!d||!d.get||!d.get.__tree){const g=()=>window.Vitals?1:used[id]===T_(()=>X._deep.D.battles,-1)?0:1;g.__tree=1;Object.defineProperty(D.skills,id,{configurable:true,enumerable:true,get:g,set(){}});}}
    else if(d)delete D.skills[id];}
  installActs.obj=D.skills;}
/* 생활 기술: 사건 카드 선택지 */
function hookEvents(){const EV=A.EVENTS||[];for(const e of EV){const x=EVX[e.id];if(!x||e.__tree)continue;e.__tree=1;
  const node=Object.values(NODES).find(n=>n.fx.t==="ev"&&n.fx.id===e.id);if(!node)continue;const d=Object.getOwnPropertyDescriptor(e,"ch")||{value:e.ch};
  const base=()=>d.get?d.get.call(e):d.value;const opt=[x[0],x[1]];
  Object.defineProperty(e,"ch",{configurable:true,get(){const b=base()||[];return rank(node.id)>0?b.concat([opt]):b;},set(v){Object.defineProperty(e,"ch",{value:v,writable:true,configurable:true});}});}}

/* ───────── 효과 글 (번역이 낱말 단위로 되도록 글자와 숫자를 따로 둔다) ───────── */
const PCT=new Set(["study","sta","gig","luck","xp","paper","climb","spd","slope","i_craft","i_buy","i_sell","i_gather","i_luck","i_busk","food","mpc","cdr","party"]);
const fmtV=(k,v)=>{const x=v*100;return "+"+(Math.abs(x-Math.round(x))<0.05?Math.round(x):x.toFixed(1))+"%";};
const kvHTML=(k,v)=>`<span class="tr-k"><span>${E(PKN[k]||k)}</span> <b>${fmtV(k,v)}</b></span>`;
L("다음 단계","Next level");L("남은 점수 {#}","Points left {#}");L("⚡ 지금 쓰기","⚡ Use now");L("빠른 칸에 넣기","Put in a quick slot");L("지금","Now");L("아직 안 배움","Not learned yet");L("전투 기술","Battle skill");L("월드 기술","World skill");L("생활 기술","Life skill");L("상시 효과","Passive");L("능력치","Stat");
L("한 전투에 한 번","Once per battle");L("몬스터 겨루기에서도 쓴다","Also usable in monster bouts");L("사건 카드에 새 선택지","New choice on an event card");L("궁극","Ultimate");
function fxHTML(n,r){const f=n.fx;if(f.t==="p")return r>0?kvHTML(f.k,f.v*r):"";if(f.t==="pp")return r>0?Object.keys(f.v).map(k=>kvHTML(k,f.v[k]*r)).join(", "):"";
  if(f.t==="st")return r>0?`<span>${E(STN[f.k])}</span> <b>+${f.v*r}</b>`:"";
  if(f.t==="act")return `<span>${E(f.d)}</span>, <b>MP ${f.cost}</b>${window.Vitals?"":`, <span>${E(L("한 전투에 한 번","Once per battle"))}</span>`}`;
  if(f.t==="ev")return `<span>${E(L("사건 카드에 새 선택지","New choice on an event card"))}</span>: <span>${E((A.EVENTS.find(e=>e.id===f.id)||{}).t||f.id)}</span>`;
  if(f.t==="wa")return T_(()=>window.Skills.actHTML(f.id,Math.max(1,r)),"");return "";}
const kindOf=f=>f.t==="act"?L("전투 기술","Battle skill"):f.t==="wa"?L("월드 기술","World skill"):f.t==="ev"?L("생활 기술","Life skill"):f.t==="st"?L("능력치","Stat"):L("상시 효과","Passive");
function fxTxt(n){const f=n.fx;if(f.t==="p")return `${PKN[f.k]||f.k} ${fmtV(f.k,f.v)}`;if(f.t==="st")return `${STN[f.k]} +${f.v}`;if(f.t==="act")return `${f.d}, MP ${f.cost}`;return n.n;}

/* ───────── 화면 ───────── */
let tab="study",sel=null;
const W=300,RH=46;
function svgFor(list){const rows=Math.max(...list.map(n=>n.row))+1;const cols=Math.max(3,...list.map(n=>n.col+1));const cw=W/cols;const pos=n=>[cw/2+n.col*cw,24+n.row*RH];
  let h=`<svg class="tree-svg" viewBox="0 0 ${W} ${rows*RH+10}" width="100%" style="max-width:440px;display:block;margin:4px auto;touch-action:manipulation">`;
  const lvRows=new Set();for(const n of list)if(!lvRows.has(n.row)){lvRows.add(n.row);h+=`<text x="2" y="${26+n.row*RH}" font-size="8" fill="#6c7584">${n.lv}</text>`;}
  for(const n of list){const [x,y]=pos(n);for(const q of n.req){const m=list.find(o=>o.id===q);if(!m)continue;const [x2,y2]=pos(m);h+=`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${rank(q)>0?"#f0b33a":"#5a6270"}" stroke-width="2"/>`;}}
  for(const n of list){const [x,y]=pos(n);const r=rank(n.id),ok=can(n.id),on=r>0;const ic=n.fx.t==="act"?"⚔":n.fx.t==="st"?"✚":n.fx.t==="ev"?"💬":n.fx.t==="wa"?T_(()=>window.Skills.ACT[n.fx.id].i,"✦"):"●";
    const rad=n.ult?18:16;
    h+=`<g data-tn="${n.id}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${rad}" fill="${on?(n.ult?"#ffd166":"#f0b33a"):n.ult?"#2a2238":"#1d2430"}" stroke="${sel===n.id?"#fff":ok?"#2ec4b6":on?"#f0b33a":n.ult?"#b388ff":"#555"}" stroke-width="${sel===n.id?3:2}"/>
      <text x="${x}" y="${y+4}" text-anchor="middle" font-size="12" fill="${on?"#1d2430":ok?"#bfeee8":"#8a929e"}">${ic}</text>${n.max>1?`<text x="${x+13}" y="${y-11}" font-size="9" fill="#e8edf2">${r}/${n.max}</text>`:""}</g>`;}
  return h+"</svg>";}
function detail(n){const r=rank(n.id);const w=why(n.id);const reqs=n.req.map(q=>nodeOf(q)).filter(Boolean);
  let h=`<div class="doc tree-doc" style="margin-top:4px"><h4>${E(n.n)} <small>${n.max>1?`${r}/${n.max}`:r?"✅":""}</small></h4>`;
  h+=`<div class="note"><span>${E(kindOf(n.fx))}</span>${n.ult?` <b style="color:#b388ff">${E(L("궁극","Ultimate"))}</b>`:""}, Lv ${n.lv}, <span>${E(L("점수","Points"))}</span> ${n.cost}</div>`;
  const now=fxHTML(n,r),nxt=r<n.max?fxHTML(n,r+1):"";
  if(n.fx.t==="act"||n.fx.t==="ev")h+=`<div>${fxHTML(n,1)}</div>`;
  else{h+=`<div><b>${E(L("지금","Now"))}</b>: ${r?now:`<span>${E(L("아직 안 배움","Not learned yet"))}</span>`}</div>`;if(nxt)h+=`<div><b>${E(L("다음 단계","Next level"))}</b>: ${nxt}</div>`;}
  if(reqs.length)h+=`<div class="note"><span>${E(L("선행 (하나만 있으면 돼요)","Requires (any one)"))}</span>: ${reqs.map(q=>`${rank(q.id)>0?"✅":"⬜"} <span>${E(q.n)}</span>`).join(", ")}</div>`;
  if(w)h+=`<div class="note"><span>${E(w)}</span></div>`;
  return h+"</div>";}
function open(t){if(!G||!R||!R.started)return;if(t)tab=t;const pt=points();
  const tabs=[...BKEYS.map(b=>[b,BR[b].e+" "+BR[b].n]),["job","🎖️ 직업"],["etc","특성"]];
  let h=`<div class="tree-tabs" style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:4px">${tabs.map(([k,l])=>`<button type="button" data-tab="${k}" style="padding:4px 8px;min-height:32px;${tab===k?"outline:2px solid var(--amber)":""}">${E(l)}</button>`).join("")}</div>
   <p class="note"><b>${E(L("남은 점수","Points left"))} ${pt.left}</b> <small>(<span>${E(L("레벨","Level"))}</span> ${pt.from.lv}, <span>${E(L("솜씨","Skills"))}</span> ${pt.from.grow}, <span>${E(L("명성","Fame"))}</span> ${pt.from.rn}${pt.from.ms?`, <span>${E(L("고레벨 이정표","High-level milestones"))}</span> ${pt.from.ms}`:""}${pt.from.ex?`, <span>${E(L("백과","Codex"))}</span> ${pt.from.ex}`:""}, <span>${E(L("쓴 점수","Spent"))}</span> ${pt.spent})</small></p>`;
  let list=null;
  if(BKEYS.includes(tab)){list=Object.values(NODES).filter(n=>n.br===tab);h+=`<p class="note">${E(L("⚔ 전투 기술, ✚ 능력치, 💬 생활 기술, ● 상시 효과, 그림 아이콘은 월드 기술(빠른 칸 1~5). 청록 테두리는 지금 배울 수 있는 노드, 보라 테두리는 Lv 50, 100, 150 궁극 노드. 왼쪽 숫자는 필요 레벨.","⚔ battle skill, ✚ stat, 💬 life skill, ● passive, picture icons are world skills (quick slots 1 to 5). Teal border: learnable now, purple border: Lv 50, 100, 150 ultimate nodes. Numbers on the left are required levels."))}</p>`;}
  else if(tab==="job"){list=jobNodes();if(!list.length)h+=`<p class="note">1차 전직(Lv 10)을 하면 직업 트리가 열려요. 🏔️ 고학년 수첩에서 전직 시험을 보세요.</p>`;else h+=`<p class="note">왼쪽부터 1차, 2차, 3차 전직. 직업 트리는 신분증마다 따로예요.</p>`;
    h+=T_(()=>window.Skills.jobHTML(),"");}
  else{const perks=[...(R.perks||[])].map(k=>A.PERKS[k]).filter(Boolean);const sk=T_(()=>X._grow?Object.entries(window.Grow.Z.sk).map(([k,s])=>`${window.Grow.SK[k].e} ${window.Grow.SK[k].n} ${s.l}`).join(", "):"","");
    h+=`<h4 style="margin:6px 0 2px">레벨업 특성</h4>${perks.length?`<ul class="note">${perks.map(q=>`<li>${E(q.n)}: ${E(q.d)}</li>`).join("")}</ul>`:`<p class="note">아직 없어요.</p>`}<h4 style="margin:6px 0 2px">솜씨</h4><p class="note">${E(sk)} (솜씨 단계마다 트리 점수 1)</p><p class="note">기존 역할 전투 기술(스킬 포인트)은 아래 버튼에서.</p>`;}
  if(list&&list.length){h+=svgFor(list);const n=sel&&list.find(x=>x.id===sel);
    if(n)h+=detail(n);else h+=`<p class="note">노드를 눌러 보세요.</p>`;}
  G.cardOpen("🌳 스킬트리",`${T_(()=>A.roleOf().icon,"")} Lv ${R.lv}, ${L("남은 점수","Points left")} ${pt.left}`,h);
  const cur=list&&sel&&list.find(x=>x.id===sel);
  if(cur&&can(sel))G.act(`배우기: ${cur.n} (점수 ${cur.cost})`,()=>{learn(sel);open();},true);
  if(cur&&cur.fx.t==="wa"&&rank(sel)>0){G.act(L("⚡ 지금 쓰기","⚡ Use now"),()=>{G.closeCard();T_(()=>window.Skills.use(cur.fx.id));});G.act(L("빠른 칸에 넣기","Put in a quick slot"),()=>{T_(()=>window.Skills.bindCard(cur.fx.id,()=>open()));});}
  if(tab==="job")T_(()=>window.Skills.jobActs(()=>open("job")));
  if(tab==="etc")G.act("기존 전투 기술 트리",()=>T_(()=>X._deep.skillCard(()=>open("etc"))));
  if(pt.spent)G.act(`초기화 (${resetCost().toLocaleString()}원)`,()=>{if(reset())open();});
  G.act("닫기",G.closeCard,!cur);}
document.addEventListener("click",e=>{const t=e.target&&e.target.closest&&e.target.closest("[data-tn],[data-tab],.tree-open");if(!t)return;
  if(t.classList.contains("tree-open")){e.preventDefault();open();return;}if(!t.closest("#cbody"))return;e.preventDefault();
  if(t.dataset.tab){tab=t.dataset.tab;sel=null;open();}else{sel=t.dataset.tn;open();}});

/* ───────── 레벨업 알림 ───────── */
L("🌳 스킬 점수 {#}점이 남았어요","🌳 You have {#} skill points");L("스킬트리에서 새 노드를 배우세요","Learn new nodes in the skill tree");
L("🌟 Lv {#} 궁극 노드가 열렸다","🌟 Lv {#} ultimate nodes unlocked");L("갈래마다 끝에 보라 테두리 노드. 이정표 점수도 받았어요","Purple-bordered nodes at the end of each branch. You also got milestone points");
function lvNote(lv){const pt=points();const push=(title,text,key)=>{try{if(window.Notify&&Notify.push){const hint=key==="pts";Notify.push({type:"reward",title,text,icon:"🌳",priority:hint?1:2,read:hint,logOnly:hint,key:"tree:"+key,action:()=>open()});return;}}catch(_){}G.toast(title);};
  if(MILE.some(m=>m[0]===lv))push(`🌟 Lv ${lv} 궁극 노드가 열렸다`,"갈래마다 끝에 보라 테두리 노드. 이정표 점수도 받았어요","ult"+lv);
  else if(pt.left>0&&(pt.left<=3||lv%5===0))push(`🌳 스킬 점수 ${pt.left}점이 남았어요`,"스킬트리에서 새 노드를 배우세요","pts");}

/* ───────── 저장, 붙이기 ───────── */
function collect(){return JSON.parse(JSON.stringify(S));}
function applyS(o){S=fresh();if(o&&o.v===1){for(const id in o.c||{})if(NODES[id])S.c[id]=Math.max(0,Math.min(NODES[id].max,o.c[id]|0));S.j=o.j&&typeof o.j==="object"?o.j:{};S.resets=o.resets|0;
    let sp=0;for(const id in S.c)sp+=NODES[id].cost*S.c[id];for(const r in S.j)for(const id in S.j[r]){const m=/^j_\w+_(\d)_/.exec(id);sp+=(m?+m[1]:1)*(S.j[r][id]|0);}S.spent=sp;}
  bonC=null;setTimeout(installActs,0);}
function boot(){X=window.RPGX;PK=window.Peak;if(!X||!X._deep||!X._peak||!PK||!window.RPG||!window.RPG._||!window.__g||!window.__rpg||!window.RPGSave){setTimeout(boot,120);return;}
  G=window.__g;A=window.RPG._;R=window.__rpg;
  if(X._&&X._.stat&&!X._.stat.__tree){const f=X._.stat;X._.stat=k=>f(k)+(R.started?statB(k):0);X._.stat.__tree=1;}
  PK.addBon(k=>R.started?bon(k):0);
  const base={...X};const chain=(k,fn)=>{X[k]=(...a)=>{let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  const bst=X.statusHTML;X.statusHTML=()=>(bst?bst()||"":"")+`<p><button type="button" class="tree-open">🌳 스킬트리 (점수 ${points().left})</button></p>`;
  chain("frame",()=>{const now=performance.now();if(now-(boot.t||0)<700)return;boot.t=now;try{const D=X._deep.D;if(installActs.obj!==D.skills||learnedAll().some(([n])=>n.fx.t==="act"&&!(Object.getOwnPropertyDescriptor(D.skills,"t_"+n.id)||{}).get))installActs();}catch(e){}});
  chain("levelUp",lv=>{if(R.started)setTimeout(()=>T_(()=>lvNote(lv)),1200);});
  hookEvents();
  try{RPGSave.register("tree",{collect,apply:applyS});}catch(_){}
  const reg=(n)=>{if(window.HUD&&HUD.register){HUD.register("tree",{icon:"🌳",name:"스킬트리",fn:()=>open(),title:"공통, 직업 스킬트리"});return;}if(n<40)setTimeout(()=>reg(n+1),500);};reg(0);
  X._tree=window.Tree;console.log("[Tree] ready");}
window.Tree={addSrc:f=>{if(typeof f==="function")SRC.push(f);},addSink:f=>{if(typeof f==="function")SINK.push(f);},onReset:f=>{if(typeof f==="function")ONRESET.push(f);},
  get T(){return S;},acts:()=>learnedAll().filter(([n])=>n.fx.t==="act").map(([n])=>n).sort((a,b)=>b.fx.cost-a.fx.cost),
  wa:()=>learnedAll().filter(([n])=>n.fx.t==="wa").map(([n,r])=>[n.fx.id,r]),hookEvents:()=>hookEvents(),NODES,BR,TPL,ROWLV,PKN,open,learn,can,why,points,reset,resetCost,rank,jobNodes,bon,statB,collect,apply:applyS,installActs,fxHTML,fxTxt,lvNote,invalidate:()=>{bonC=null;}};
boot();
})();
