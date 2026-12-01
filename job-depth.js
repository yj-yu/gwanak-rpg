/* 관악 직업 심화 시스템 (job-depth.js) — window.JobDepth
   38개 전 신분의 직업 깊이를 크게 끌어올리는 쉬는 틈(idle-mods.js) 확장 모듈.
   1) 38개 신분 고유 3라운드 '본업 현장 시프트 (startShift)':
      - Round 1: 신분별 캠퍼스 현장 돌발 딜레마 (3가지 전략 선택지)
      - Round 2: 신분별 본업 숙련 타이밍 미니게임 (캔버스 3회 판정, Space/클릭 지원)
      - Round 3: 현장 피날레 변주 (안정 정석 마무리 vs 장인의 승부수) -> S/A/B 등급 & 직업 숙련 EXP + 특성 포인트
   2) 38개 신분별 '2갈래 직업 전문화 특성 (Perks, 총 76종)' Lv.1~3 성장:
      - 특성 선택 & 강화 후 '집중 오라' 발동 시 Skills.addBuff로 실전 월드 버프(이속, 오르막, 공부, 논문, 운, 알바 등) 부여
      - 현장 시프트 내 타이밍 구역 확장(zone) / 보상 증가(pay) / 피날레 보정(clutch) 효과 동시 적용
   3) 10대 '교차 커리어 시너지 (Cross-Role Synergies)':
      - 지갑의 신분증 2종(기본 공명) 또는 3종(완전 공명 + 영구 칭호) 조합으로 10분 시너지 오라 발동
   4) 관악 직업 명함 & 38직업 마스터리 포트폴리오 (openDossier):
      - 신분별 숙련 등급(수습 -> 숙련 -> 장인 -> 마스터 -> 전설), 연승, S등급 횟수 추적
   저장: localStorage gwanak-jobdepth-v1 + RPGSave.register("jobdepth"). ?jobdepth=0 끄기.
   API: window.JobDepth = { ready, off, DEPTH, SYNERGIES, RANKS, openHub, startShift, pickPerk, upgradePerk, activateFocus, activateSynergy, getRoleState, getMasteryStats, openDossier, S } */
(function(){
"use strict";
if(window.JobDepth)return;
const API=window.JobDepth={ready:false};
if(typeof document==="undefined"||/[?&]jobdepth=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("job-depth.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("jobdepth",()=>({
  v:1,
  pts:1,
  shifts:0,
  sRanks:0,
  streak:0,
  bestStreak:0,
  day:-1,
  dayShifts:0,
  roles:{},
  synTitles:{},
  claimed:{},
  mentorDay:-1,
  campDone:{}
}));
const S=()=>ST.S;API.S=S;
// Cross-module mastery rewards must persist through the owning store.
API.addMasteryPoints=n=>{
  const st=S(),next=(st.pts||0)+n;
  if(!Number.isSafeInteger(n)||n<=0||!Number.isSafeInteger(next)||next<0)return false;
  st.pts=next;ST.save();return true;
};
K.cap("jobdepth",{label:L("직업 현장 시프트","Job Field Shifts"),xp:260,money:45000,rep:10,free:8});

/* ───────── 5단계 직업 숙련 등급 ───────── */
const RANKS=[
  {lv:0,xp:0,n:L("수습","Apprentice"),star:"★☆☆☆☆",col:"#8d99ae"},
  {lv:1,xp:40,n:L("숙련","Skilled"),star:"★★☆☆☆",col:"#52b788"},
  {lv:2,xp:120,n:L("장인","Artisan"),star:"★★★☆☆",col:"#4ea8de"},
  {lv:3,xp:250,n:L("마스터","Master"),star:"★★★★☆",col:"#f4a261"},
  {lv:4,xp:450,n:L("전설","Legend"),star:"★★★★★",col:"#ffd166"}
];
API.RANKS=RANKS;

function rankOf(mxp){
  let r=RANKS[0];
  for(const x of RANKS)if((mxp||0)>=x.xp)r=x;
  return r;
}

/* ───────── 특성 생성 헬퍼 ───────── */
const P=(id,i,n,d,b,shiftFx)=>({id,i,n,d,b,shiftFx});
const D=(place,shift,craft,dilemma,opts,twist,perks)=>({place,shift,craft,dilemma,opts,twist,perks});

/* ───────── 38개 전 신분 심화 데이터 (현장 시프트 + 2갈래 전문 특성 = 76종) ───────── */
const DEPTH={
  student:D(
    L("중앙도서관과 강의동","Central Library & Lecture Halls"),
    L("발표 20분 전 팀플 구출 작전","20-Min-Before-Class Team Rescue"),
    L("발표 슬라이드 핵심 전환","Slide Deck Key Transition"),
    L("전공 발표 20분 전, 발표를 맡은 조원이 급체로 연락이 왔다. 자료는 공유 문서에 반쯤 올라와 있다.","20 minutes before a major presentation, your teammate gets stomach flu. Half the slides are in the shared doc."),
    [
      [L("핵심 3장만 압축해 내가 발표 맡기","Condense to 3 core slides and present"),34,L("간결한 도표 세 장으로 교수님 고개를 끄덕이게 했다!","Three clean charts got the professor nodding along!")],
      [L("조원들과 역할 나눠 실시간 동시 편집","Split slides live with teammates"),30,L("커서 네 개가 동시에 움직여 기적처럼 발표안을 완성했다.","Four cursors moved at once and miraculously finished the deck.")],
      [L("질의응답 예상 리스트부터 먼저 세우기","Draft the Q&A defense sheet first"),27,L("날카로운 질문에도 막힘없이 대답해 박수를 받았다.","Answered sharp questions smoothly and earned applause.")]
    ],
    {
      q:L("발표 직후 교수님이 '혹시 추가 실험 아이디어 있나요?'라고 물었다.","Right after presenting, the professor asks: 'Any follow-up ideas?'"),
      safe:[L("한계점을 솔직히 정리해 깔끔하게 마무리","Summarize limitations cleanly"),20,L("성실한 태도로 좋은 인상을 남겼다.","Left a great impression with honest reflection.")],
      bold:[L("방금 떠오른 캠퍼스 실측 아이디어를 즉석 제안","Pitch a fresh campus field-study idea"),34,L("교수님이 '다음 학기 소논문 주제로 딱이네!'라며 메모했다!","The professor jotted it down: 'Perfect mini-paper topic!'")]
    },
    [
      P("st_note","📒",L("시험 족보 정독가","Exam Archive Ace"),L("공부 효율 +18%, 시프트 타이밍 판정 구역 확대","Study +18%, wider timing zone in shifts"),{study:0.18,k_study:0.15},"zone"),
      P("st_team","🤝",L("팀플 조율 마스터","Teamplay Maestro"),L("사교 경험치 +20% 및 인맥 운 상승, 시프트 보상 증가","Social XP +20% & luck boost, higher shift payout"),{k_social:0.2,luck:0.03},"pay")
    ]
  ),
  grad:D(
    L("301동과 공대 연구실","Bldg 301 & Engineering Labs"),
    L("랩 세미나 10분 전 긴급 디버깅","Lab Seminar 10-Min Emergency Debug"),
    L("피펫 10마이크로리터 정밀 눈금","10uL Precision Pipette Calibration"),
    L("주간 랩 세미나 10분 전, 방금 돌린 그래프의 범례 축이 뒤집혀 출력됐다. 지도교수님이 복도 끝에서 걸어온다.","10 minutes before lab seminar, the plot axes came out flipped. Your advisor is walking down the hall."),
    [
      [L("원본 스크립트 로그부터 침착하게 역추적","Trace the raw script log calmly"),35,L("단위 변환 한 줄을 고쳐 깨끗한 수렴 곡선을 뽑아냈다!","Fixed one unit conversion line and produced a crisp convergence plot!")],
      [L("랩 선배와 화이트보드에 수식 검산","Cross-check math with a lab senior"),31,L("둘이서 3분 만에 부호 오류를 찾아내고 하이파이브를 했다.","Spotted the sign flip in 3 minutes and shared a high-five.")],
      [L("오류 원인 자체를 '실패 사례 분석' 슬라이드로 추가","Add the bug as an ablation insight slide"),28,L("교수님이 '오, 이 반례 분석이 제일 알차네'라며 웃었다.","Advisor smiled: 'Honestly, this failure analysis is the best part.'")]
    ],
    {
      q:L("세미나 끝무렵, 리뷰어 2번 스타일의 날카로운 질문이 들어왔다.","Near the end of seminar, a Reviewer-2-style question lands."),
      safe:[L("가정 범위를 명확히 짚어 차분히 답변","Clarify the assumption bounds calmly"),22,L("흔들림 없는 논리로 질문을 무사히 넘겼다.","Navigated the question with steady logic.")],
      bold:[L("실시간 노트북 벤치마크를 띄워 수치로 증명","Run a live benchmark on screen to prove it"),36,L("세미나실 전체에서 감탄이 터졌다! 논문 진척이 껑충 뛰었다!","Gasps across the seminar room! Paper progress leaped forward!")]
    },
    [
      P("gr_pipe","🧪",L("황금 손 실험가","Golden-Hands Experimenter"),L("논문 진척 +20%, 시프트 타이밍 구역 확대","Paper +20%, wider shift timing zone"),{paper:0.2,k_study:0.15},"zone"),
      P("gr_rev","📑",L("리뷰어 설득 장인","Rebuttal Tactician"),L("경험치 +4% 및 지능 시너지, 피날레 승부수 보정","XP +4% & study boost, stronger finale clutch"),{xp:0.04,study:0.15},"clutch")
    ]
  ),
  prof:D(
    L("강의동과 교수 연구실","Lecture Halls & Faculty Office"),
    L("명강의와 학회 기조연설 준비","Signature Lecture & Keynote Prep"),
    L("칠판 수식 일필휘지 판서","One-Stroke Chalkboard Proof"),
    L("전공 대강의 시작 직전, 프로젝터 HDMI가 먹통이 됐다. 학생 120명이 노트북을 펼치고 기다리고 있다.","Right before a 120-student lecture, the projector HDMI dies. Everyone waits with laptops open."),
    [
      [L("분필을 들고 칠판 정중앙에 직관적 그림부터 그리기","Grab chalk and draw an intuitive diagram"),35,L("'와, PPT보다 칠판 강의가 훨씬 이해 잘 돼요!' 박수가 나왔다.","'Whoa, chalk is way clearer than slides!' Applause broke out.")],
      [L("앞줄 학생들과 즉석 질문 토의로 분위기 열기","Open with live Q&A from the front row"),31,L("강의실에 활기가 돌며 조교가 케이블을 고칠 시간을 벌었다.","Energy filled the hall while the TA swapped the cable.")],
      [L("오늘 핵심 정리 5줄을 먼저 구두 브리핑","Deliver a 5-point verbal roadmap first"),28,L("학생들이 흐름을 먼저 잡아 이후 진도가 2배 빨라졌다.","Students grasped the big picture and followed twice as fast.")]
    ],
    {
      q:L("수업 후 학부생 다섯 명이 연구실 진학 상담을 요청했다.","After class, five undergrads ask about joining your lab."),
      safe:[L("연구실 소개 자료와 면담 일정을 차분히 안내","Share lab intro and schedule office hours"),22,L("체계적인 안내에 학생들이 안심하고 돌아갔다.","Students left reassured by the clear schedule.")],
      bold:[L("커피를 타 주며 자하연까지 걸으며 진로 토크","Grab coffee and walk to Jahayeon for mentoring"),35,L("훗날 학계를 이끌 미래 제자들과 깊은 인연이 시작됐다!","A lasting bond began with future scholars!")]
    },
    [
      P("pf_lect","📐",L("관악 명강의 석학","Eminent Gwanak Lecturer"),L("공부 및 말솜씨 효율 +22%, 시프트 보상 증가","Study & talk +22%, higher shift payout"),{k_study:0.22,k_talk:0.2},"pay"),
      P("pf_ment","☕",L("따뜻한 지도교수","Warm Academic Mentor"),L("인맥 및 사교 성장 +22%, 피날레 보정","Social growth +22%, finale clutch bonus"),{k_social:0.22,party:0.05},"clutch")
    ]
  ),
  staff:D(
    L("행정관과 단과대 행정실","Admin Bldg & College Offices"),
    L("개강 주간 행정 창구 특급 처리","Opening-Week Admin Desk Rush"),
    L("결재 서류 정위치 직인","Precision Official Stamp"),
    L("개강 첫날 오전 11시 40분, 장학금 신청과 수강 확인 창구에 학생 스무 명이 한꺼번에 몰렸다.","Opening day 11:40 AM: twenty students queue at once for scholarship and enrollment forms."),
    [
      [L("유형별로 3개 창구 동선을 즉시 분류 안내","Sort queues into 3 express lanes by form type"),35,L("대기 시간이 절반으로 줄어 학생들 얼굴이 환해졌다!","Wait time dropped in half and every face lit up!")],
      [L("자주 틀리는 서류 항목을 큰 화이트보드에 미리 게시","Post a quick checklist of common form mistakes"),31,L("재접수 건수가 0건이 되며 처리 속도가 로켓처럼 빨라졌다.","Zero re-submissions; processing flew like a rocket.")],
      [L("점심 교대 조를 짜서 쉬지 않고 창구 유지","Coordinate staggered lunch shifts smoothly"),28,L("직원도 학생도 모두 제시간에 점심을 챙겼다.","Both staff and students made lunch right on time.")]
    ],
    {
      q:L("마감 5분 전, 교환학생이 서류 양식을 잘못 적어 와 당황하고 있다.","5 minutes before closing, an exchange student brings the wrong form in a panic."),
      safe:[L("내일 오전 우선 접수표를 챙겨 안심시키기","Issue a next-morning priority ticket"),22,L("안도한 학생이 연신 고개를 숙이며 감사했다.","The relieved student bowed in deep thanks.")],
      bold:[L("영문 체크리스트를 직접 같이 채워 당일 마감 통과","Help fill the English form together before closing"),35,L("행정관 최고의 해결사라는 칭찬이 캠퍼스에 퍼졌다!","Word spread of the Admin Building's finest problem solver!")]
    },
    [
      P("sf_fast","🔏",L("원스톱 결재 달인","One-Stop Approval Pro"),L("일 경험치 +25% 및 이동속도 +15%, 시프트 보상 증가","Work XP +25% & speed +15%, higher shift payout"),{k_work:0.25,spd:0.15},"pay"),
      P("sf_calm","📋",L("행정관 멀티태스커","Admin Multitasker"),L("체력 절약 +12%, 타이밍 판정 구역 확대","Stamina saved +12%, wider timing zone"),{sta:0.12,k_social:0.15},"zone")
    ]
  ),
  hiker:D(
    L("관악산 능선과 연주대 길","Gwanaksan Ridge & Yeonjudae Trail"),
    L("관악산 안개 능선 안전 산행","Misty Gwanaksan Ridge Escort"),
    L("바위 구간 스틱 리듬 짚기","Rock-Step Trekking Pole Rhythm"),
    L("약수정 위 갈림길에 갑자기 짙은 산안개가 내려앉았다. 운동화 차림의 초보 등산객들이 길을 망설이고 있다.","Sudden mountain mist blankets the Yaksujeong fork. Novice hikers in sneakers hesitate at the split."),
    [
      [L("스틱으로 바위 발디딤을 짚어 주며 안전한 완만길 안내","Guide them along the safer slope with trekking poles"),35,L("모두 미끄러지지 않고 무사히 쉼터까지 내려왔다!","Everyone reached the shelter safely without a single slip!")],
      [L("배낭의 따뜻한 보온병 차와 여분 방풍막 나눠 주기","Share warm thermos tea and a spare windbreaker"),31,L("차가운 능선 바람 속에서 따뜻한 정이 피어났다.","Warmth bloomed against the chilly ridge wind.")],
      [L("이정표와 하산 소요 시간을 지도와 함께 또렷이 설명","Explain trail markers and descent time clearly"),28,L("초보 등산객들이 자신감을 되찾고 안전하게 하산했다.","The novices regained confidence and descended safely.")]
    ],
    {
      q:L("안개가 걷히며 능선 너머로 서울 전경이 눈부시게 펼쳐졌다!","The mist parts, revealing a dazzling panorama of Seoul!"),
      safe:[L("충분히 스트레칭하고 무릎 보호하며 여유롭게 하산","Stretch well and descend gently to protect knees"),22,L("상쾌한 산바람을 안고 완벽한 산행을 마무리했다.","Finished a refreshing hike with happy knees.")],
      bold:[L("연주대 바위 전망까지 마지막 200m를 단숨에 주파","Sprint the final 200m to the ridge overlook"),35,L("구름 위의 정상에서 관악산의 기운을 온몸으로 받았다!","Soaked in Gwanaksan's ridge energy above the clouds!")]
    },
    [
      P("hk_goat","⛰️",L("관악산 산양 발걸음","Mountain Goat Stride"),L("오르막 속도 +35% 및 체력 절약, 타이밍 구역 확대","Uphill +35% & stamina save, wider timing zone"),{slope:0.35,sta:0.12},"zone"),
      P("hk_cuc","🥒",L("정상 오이 보급대장","Summit Cucumber Captain"),L("탐험 경험치 +25% 및 행운 +3%, 피날레 보정","Explore XP +25% & luck +3%, finale clutch"),{k_explore:0.25,luck:0.03},"clutch")
    ]
  ),
  rider:D(
    L("캠퍼스 순환도로와 기숙사","Campus Loop & Dorms"),
    L("점심 피크 관악 동번호 초고속 배달","Lunch-Peak Campus Delivery Dash"),
    L("언덕 코너 국물 수평 유지","Hill-Corner Broth Balance"),
    L("점심 12시 15분, 301동과 919동 기숙사 주문이 동시에 들어왔다. 배달통 안에는 국물이 찰랑이는 짬뽕 두 그릇.","12:15 PM rush: orders to Bldg 301 and Dorm 919 arrive together, with two brimming bowls of soup."),
    [
      [L("301동 지름길부터 타고 내리막 탄력으로 기숙사 직행","Hit Bldg 301 shortcut first, then coast down to dorms"),35,L("국물 한 방울 안 흘리고 두 곳 모두 예상보다 6분 빨리 도착!","Not a single drop spilled; arrived 6 minutes early at both!")],
      [L("배달통 완충 패드를 이중 고정해 안전 주행 우선","Double-brace the thermal box for smooth riding"),31,L("면이 전혀 불지 않은 완벽한 상태로 별점 5점을 받았다.","Noodles stayed firm and earned double 5-star reviews.")],
      [L("주문 학생에게 실시간 도착 예정 문자를 먼저 전송","Send proactive ETA pings to both students"),28,L("학생들이 문 앞에서 바로 받아 대기 시간 0초를 기록했다.","Students met you at the door with zero waiting.")]
    ],
    {
      q:L("마지막 배달지인 공대 언덕에 소나기가 뚝뚝 떨어지기 시작했다!","Raindrops begin falling on the final Engineering Hill drop!"),
      safe:[L("방수 커버를 단단히 씌우고 서행 안전 배달","Latch the rain cover tightly and ride safe"),22,L("무사고 완주로 믿음직한 단골 라이더가 됐다.","Zero-incident finish earned loyal regular trust.")],
      bold:[L("지붕 있는 회랑 루트를 정확히 이어 젖지 않고 칼배송","Thread the covered walkway shortcuts for dry delivery"),35,L("감동한 연구실 학생이 시원한 캔커피와 팁을 건넸다!","Delighted lab students handed you iced coffee and a tip!")]
    },
    [
      P("rd_gps","🗺️",L("동 번호 인간 내비","Human Building GPS"),L("이동속도 +25% 및 오르막 +25%, 시프트 보상 증가","Speed +25% & uphill +25%, higher shift payout"),{spd:0.25,slope:0.25},"pay"),
      P("rd_bal","🍜",L("국물 수평 장인","Zero-Spill Balance"),L("알바 수입 +15% 및 일 경험치 +20%, 타이밍 구역 확대","Gig pay +15% & work XP +20%, wider timing zone"),{gig:0.15,k_work:0.2},"zone")
    ]
  ),
  guard:D(
    L("정문 초소와 캠퍼스 야간 순찰로","Main Gate & Night Patrol Paths"),
    L("관악 캠퍼스 안전 순찰과 귀가 지원","Campus Safety Patrol & Late Escort"),
    L("어두운 골목 손전등 정밀 스캔","Dark-Alley Beam Sweep"),
    L("해 질 녘 버들골 뒤편 가로등 하나가 깜빡거린다. 마침 도서관에서 내려오던 새내기가 발걸음을 멈칫하고 있다.","At dusk, a streetlight behind Budeulgol flickers. A freshman walking from the library hesitates."),
    [
      [L("환하게 손전등을 비추며 셔틀 정류장까지 안전 동행","Illuminate the path and escort them to the shuttle stop"),35,L("'지킴이님 덕분에 안심하고 가요!' 환한 인사가 돌아왔다.","'I feel so much safer thanks to you!' A bright wave followed.")],
      [L("시설팀에 가로등 위치를 바로 접수하고 임시 반사콘 설치","Log the streetlight repair and set a safety cone"),31,L("다음 날 바로 수리가 잡히며 캠퍼스 안전망이 탄탄해졌다.","Repair scheduled for tomorrow; campus safety tightened.")],
      [L("근처 지름길 안전 동선과 비상벨 위치를 친절히 안내","Point out the bright path and emergency call boxes"),28,L("새내기가 고개를 끄덕이며 지도를 사진으로 남겼다.","The freshman nodded and snapped a photo of the safe route.")]
    ],
    {
      q:L("순찰 막바지, 잔디밭 수풀 속에서 바스락거리는 소리가 들린다!","Near patrol's end, something rustles in the lawn bushes!"),
      safe:[L("천천히 불빛을 낮춰 비추며 정체 확인","Lower the beam gently and inspect"),22,L("잠든 캠퍼스 고양이였다! 놀라지 않게 조용히 물러났다.","Just a sleepy campus cat! You backed away quietly.")],
      bold:[L("기민하게 주변까지 훑어 분실 학생증과 우산까지 회수","Sweep the whole corner and recover a lost ID and umbrella"),35,L("분실물 센터 인계까지 완벽! 캠퍼스의 든든한 수호자다!","Logged at Lost & Found! True guardian of Gwanak!")]
    },
    [
      P("gd_beam","🔦",L("든든한 야간 등대","Steadfast Night Beacon"),L("전투 효율 +20% 및 행운 +3%, 타이밍 구역 확대","Battle +20% & luck +3%, wider timing zone"),{k_battle:0.2,luck:0.03},"zone"),
      P("gd_whis","📯",L("관악 안전 반장","Campus Safety Captain"),L("일 경험치 +22% 및 체력 절약, 피날레 보정","Work XP +22% & stamina save, finale clutch"),{k_work:0.22,sta:0.12},"clutch")
    ]
  ),
  duck:D(
    L("자하연 연못과 돌다리","Jahayeon Pond & Stone Bridge"),
    L("자하연 오리 대행진 작전","Grand Jahayeon Duck Parade"),
    L("아기 오리 7마리 박자 맞추기","7-Duckling Waddle Rhythm"),
    L("자하연 횡단보도 앞, 셔틀버스와 학생들이 오고 가는 사이로 오리 가족이 햇볕 좋은 잔디로 건너가야 한다.","By the Jahayeon crossing, the duck family wants to cross to the sunny grass amid busy campus traffic."),
    [
      [L("당당하게 가슴을 펴고 꽥! 한 번 외치며 일렬 행진","Puff out your chest, quack once, and lead single-file"),35,L("모든 차량과 사람이 미소 지으며 멈춰 카메라를 들었다!","Every bus and student smiled, stopped, and raised cameras!")],
      [L("돌다리 아래 물길 지름길로 우아하게 수영 우회","Glide smoothly via the stone-bridge water shortcut"),31,L("물결 위 은빛 파문이 퍼지며 최고의 풍경이 완성됐다.","Silvery ripples framed the prettiest pond scene of the day.")],
      [L("로봇 오리 쀽이 뺙이에게 신호를 보내 선두 호위 요청","Signal robo-ducks Ppyuki and Byaki to escort"),28,L("진짜 오리와 로봇 오리의 환상 콜라보에 관중이 환호했다!","Real and robo-ducks teamed up to cheering onlookers!")]
    ],
    {
      q:L("잔디밭에 도착하자 관광객이 과자를 꺼내려 한다!","At the lawn, a visitor starts reaching for salty crackers!"),
      safe:[L("고개를 휙 돌려 무시하고 우아하게 깃털 손질","Turn away regally and preen your feathers"),22,L("자하연 오리의 품격을 지켜 건강한 오후를 보냈다.","Kept your pond dignity and healthy appetite.")],
      bold:[L("귀여운 뒤뚱 춤으로 시선을 돌려 '먹이 금지' 팻말 앞 포즈","Waddle-dance right beside the 'Do Not Feed' sign"),35,L("관광객이 웃으며 과자를 넣고 최고의 인생샷만 찍어 갔다!","The visitor laughed, put away the snack, and took a great photo!")]
    },
    [
      P("dk_king","👑",L("자하연 절대 통행권","Pond Right-of-Way"),L("사교 경험치 +25% 및 이동속도 +15%, 시프트 보상 증가","Social XP +25% & speed +15%, higher shift payout"),{k_social:0.25,spd:0.15},"pay"),
      P("dk_swim","🪷",L("연못 물결 장인","Rippling Pond Grace"),L("행운 +4% 및 체력 절약, 타이밍 구역 확대","Luck +4% & stamina save, wider timing zone"),{luck:0.04,sta:0.12},"zone")
    ]
  ),
  driver:D(
    L("정문과 순환 셔틀 노선","Main Gate & Shuttle Loop"),
    L("1교시 직전 셔틀 러시아워 돌파","Pre-9AM Shuttle Rush Hour"),
    L("정류장 황색선 정위치 정차","Yellow-Line Precision Stop"),
    L("오전 8시 48분, 정문 셔틀 줄이 끝없이 이어졌고 공대 방향 버스가 막 출발 직전이다. 저 멀리 학생 둘이 전력 질주 중이다.","8:48 AM: the Main Gate shuttle queue stretches forever, and two students are sprinting toward the closing doors."),
    [
      [L("3초만 여유 있게 기다려 문을 열고 미소로 탑승 안내","Wait 3 generous seconds and wave them aboard"),35,L("'기사님 정말 감사합니다!' 버스 안에 훈훈한 공기가 돌았다.","'Thank you so much, driver!' Warmth filled the bus.")],
      [L("마이크로 '가방은 앞으로, 뒤로 반 걸음!' 테트리스 지휘","Call out 'Backpacks forward, half step back!'"),31,L("기적처럼 열 명이 더 타며 1교시 지각 위기를 구했다!","Miraculously fit ten more riders and saved 1st period!")],
      [L("무전으로 다음 배차 간격을 확인해 줄 선 학생들에게 안내","Radio the next bus ETA for the waiting queue"),28,L("'다음 차 2분 뒤입니다!' 줄 선 모두가 안심하고 기다렸다.","'Next shuttle in 2 min!' Everyone in line breathed easy.")]
    ],
    {
      q:L("공대 301동 급경사 커브길에 낙엽이 수북이 쌓여 있다!","Fallen leaves coat the steep curve up to Bldg 301!"),
      safe:[L("엔진 브레이크로 부드럽게 감속해 흔들림 없이 통과","Ease into engine braking for a silky climb"),22,L("서 있던 승객 한 명도 흔들리지 않은 명품 주행이었다.","Not a single standing rider swayed. Masterful driving.")],
      bold:[L("완벽한 변속 리듬으로 정시 도착 0초 오차 달성","Nail the gear rhythm for a 0-second-error arrival"),35,L("내리는 학생들마다 엄지를 척 들어 올렸다! 관악의 수호천사!","Every exiting student flashed a thumbs-up! Campus hero!")]
    },
    [
      P("dv_tet","🚌",L("테트리스 승차 지휘관","Tetris Boarding Chief"),L("알바 수입 +15% 및 일 경험치 +25%, 시프트 보상 증가","Gig pay +15% & work XP +25%, higher shift payout"),{gig:0.15,k_work:0.25},"pay"),
      P("dv_hill","⛰️",L("301동 언덕 마스터","Bldg 301 Hill Master"),L("이동속도 +20% 및 오르막 +25%, 타이밍 구역 확대","Speed +20% & uphill +25%, wider timing zone"),{spd:0.2,slope:0.25},"zone")
    ]
  ),
  cat:D(
    L("자하연 돌담과 햇볕 벤치","Jahayeon Wall & Sunny Benches"),
    L("관악 햇살 명당 사수 작전","Sunny-Spot Turf Diplomacy"),
    L("집사 심장 저격 꾹꾹이 박자","Heart-Melting Knead Rhythm"),
    L("오후 2시 가장 따뜻한 자하연 돌담 명당에 까치 세 마리가 먼저 앉아 수다를 떨고 있다. 낮잠 시간이 임박했다.","At 2 PM, three magpies occupy the warmest spot on Jahayeon's wall right before your nap hour."),
    [
      [L("느긋하게 기지개 켜고 꼬리 살랑이며 평화 협상","Stretch leisurely and swish your tail in peace"),35,L("까치들이 살짝 옆으로 비켜 주며 햇살 절반을 나눠 썼다!","The magpies hopped aside to share half the sunny stone!")],
      [L("지나가던 학생 발치에 발라당 누워 집사 지원군 소환","Flop belly-up by a student to summon backup"),31,L("학생이 감탄하며 앉아 햇빛 바람막이까지 돼 주었다.","A charmed student sat beside you as a personal windbreak.")],
      [L("더 높은 따뜻한 보일러 환풍구 비밀 명당으로 점프","Leap to the secret warm vent perch above"),28,L("캠퍼스 전경을 내려다보는 나만의 VIP 침대를 차지했다.","Claimed a private VIP bed overlooking the pond.")]
    ],
    {
      q:L("잠에서 깨니 학생 둘이 휴대폰 카메라를 들고 조심스레 다가온다!","You wake up to two students slowly approaching with phones!"),
      safe:[L("느린 눈 깜빡임 한 번으로 '멀리서만 찍어' 신호","Give one slow blink meaning 'shoot from afar'"),22,L("매너 좋은 학생들이 줌만 당겨 예쁜 사진을 남겼다.","Polite students zoomed in and snapped a lovely shot.")],
      bold:[L("완벽한 식빵 자세 + 하품 콤보로 오늘의 관악 스타 등극","Drop a flawless loaf-pose + yawn combo"),35,L("캠퍼스 게시판 인기글 1위 확정! 간식 행운이 쏟아진다!","Instant campus board #1 star! Treat luck overflows!")]
    },
    [
      P("ct_sun","☀️",L("햇살 식빵 장인","Sunbeam Loaf Master"),L("행운 +5% 및 아이템 운 +20%, 타이밍 구역 확대","Luck +5% & item luck +20%, wider timing zone"),{luck:0.05,i_luck:0.2},"zone"),
      P("ct_pur","🐾",L("골골송 간택사","Purr-Selection Sovereign"),L("말솜씨 +25% 및 사교 +20%, 피날레 보정","Talk +25% & social +20%, finale clutch"),{k_talk:0.25,k_social:0.2},"clutch")
    ]
  ),
  cook:D(
    L("학생회관과 캠퍼스 식당","Student Center & Cafeterias"),
    L("점심 12시 1,000인분 배식 대작전","Noon 1,000-Tray Serving Blitz"),
    L("대형 솥 국물 간 맞추기","Giant-Pot Broth Seasoning"),
    L("점심 피크 정오 12시 5분, 돈까스 코너 줄이 계단까지 찼고 국 솥의 마지막 200인분을 새로 끓여야 한다.","12:05 PM peak: the cutlet line hits the stairs, and a fresh 200-serving cauldron of soup must be finished."),
    [
      [L("육수 온도를 정확히 맞춰 3분 만에 진한 국물 완성","Dial the broth temp to finish rich soup in 3 min"),35,L("한 숟갈 맛본 학생들이 '오늘 국물 미쳤다!'며 웃었다!","Students tasted a spoonful: 'Today's broth is legendary!'")],
      [L("배식 라인 2열로 재정비해 회전 속도 2배 가속","Open a dual serving lane to double throughput"),31,L("계단까지 섰던 줄이 10분 만에 술술 빠졌다.","The staircase line cleared smoothly in 10 minutes.")],
      [L("밥 더 필요한 학생들에게 '든든히 먹어요!' 한 스쿱 추가","Add a hearty extra scoop with a warm smile"),28,L("배식대가 따뜻한 웃음소리로 가득 찼다.","Warm smiles echoed down the entire tray line.")]
    ],
    {
      q:L("마감 10분 전, 뒤늦게 뛰어온 학생이 헐떡이며 식권을 내민다.","10 minutes before close, a breathless student rushes up with a meal ticket."),
      safe:[L("남은 반찬을 정갈하게 담아 따뜻하게 내어 주기","Plate the remaining sides neatly and warmly"),22,L("'늦었는데 챙겨 주셔서 감사해요!' 마음이 훈훈해졌다.","'Thanks for still feeding me!' Warmth all around.")],
      bold:[L("방금 부친 계란말이 한 줄까지 갓 올려 특식 완성","Top it with a fresh-off-the-pan rolled omelet"),35,L("오늘 최고의 학식 명장면! 관악의 엄마 손맛이 빛났다!","Best cafeteria moment of the day! Legendary touch!")]
    },
    [
      P("ck_pot","🍲",L("천 인분 국자 장인","1,000-Serving Ladle Pro"),L("식사 효과 +25% 및 체력 절약 +15%, 타이밍 구역 확대","Food +25% & stamina save +15%, wider timing zone"),{food:0.25,sta:0.15},"zone"),
      P("ck_warm","🍚",L("푸짐한 한 스쿱","Generous Extra Scoop"),L("알바 수입 +15% 및 사교 +20%, 시프트 보상 증가","Gig pay +15% & social +20%, higher shift payout"),{gig:0.15,k_social:0.2},"pay")
    ]
  ),
  exchange:D(
    L("국제협력본부와 캠퍼스 전역","OIA & Whole Campus"),
    L("관악 캠퍼스 문화 교류 미션","Gwanak Cultural Bridge Shift"),
    L("한국어 학식 주문 한 번에 성공","One-Shot Korean Cafeteria Order"),
    L("점심 식권 키오스크 앞에서 방금 도착한 신입 교환학생 친구가 메뉴 이름 때문에 난처해하고 있다.","At the cafeteria kiosk, a newly arrived exchange buddy is puzzled by the Korean menu names."),
    [
      [L("내 추천 메뉴 3가지를 영어로 맛과 맵기까지 브리핑","Brief top 3 dishes with spice and flavor notes"),35,L("친구가 돈까스와 김치찌개에 반해 엄지를 치켜세웠다!","Your buddy fell in love with cutlet and kimchi stew!")],
      [L("식권 구매부터 퇴식구 반납까지 실전 1분 투어","Run a quick 1-minute kiosk-to-tray-return walkthrough"),31,L("다음 날부터 혼자서도 당당히 학식을 즐기게 됐다.","By tomorrow they're ordering solo like a local.")],
      [L("한국인 친구 테이블에 합석시켜 즉석 언어 교환","Invite them to join local friends for language chat"),28,L("웃음꽃이 피며 주말 관악산 등산 약속까지 잡혔다!","Laughter bloomed and a weekend hike was planned!")]
    ],
    {
      q:L("오후 문화 교류회에서 관악 생활 꿀팁 발표 차례가 왔다!","At the cultural meetup, it's your turn to share Gwanak survival tips!"),
      safe:[L("셔틀 노선과 1,000원 아침밥 꿀팁을 알차게 공유","Share shuttle routes and 1,000-won breakfast tips"),22,L("신입생들이 메모장을 빼곡히 채우며 박수쳤다.","Newcomers filled notebooks and clapped warmly.")],
      bold:[L("한국어 관용어와 '을마나 좋게요' 캠퍼스 밈까지 유쾌하게 소개","Delight the crowd with campus idioms and warm memes"),35,L("회장이 웃음바다가 되며 최고의 글로벌 앰배서더가 됐다!","The room burst into laughter; top global ambassador!")]
    },
    [
      P("ex_ling","🌍",L("글로벌 소통의 다리","Global Bridge Builder"),L("말솜씨 +25% 및 사교 +22%, 시프트 보상 증가","Talk +25% & social +22%, higher shift payout"),{k_talk:0.25,k_social:0.22},"pay"),
      P("ex_exp","🧭",L("호기심 관악 탐험가","Curious Gwanak Explorer"),L("탐험 경험치 +25% 및 행운 +3%, 피날레 보정","Explore XP +25% & luck +3%, finale clutch"),{k_explore:0.25,luck:0.03},"clutch")
    ]
  ),
  gosi:D(
    L("중앙도서관과 녹두거리","Central Library & Nokdu Street"),
    L("모의고사 100분 집중력 돌파","100-Min Mock Exam Focus Run"),
    L("OMR 마킹 오차 0% 리듬","Zero-Slip OMR Marking Rhythm"),
    L("실전 모의고사 종료 15분 전, 마지막 서술형 쟁점 하나가 헷갈린다. 옆자리 시계 초침 소리가 유난히 크게 들린다.","15 minutes left in a mock exam: one final essay issue feels hazy while the clock ticks loudly."),
    [
      [L("깊게 숨을 고르고 목차 3단 구조부터 침착하게 잡기","Take one deep breath and outline 3 crisp headings"),35,L("뼈대가 잡히자 판례와 근거가 물 흐듯 써 내려갔다!","Once structured, precedents and arguments flowed cleanly!")],
      [L("아는 쟁점부터 완벽하게 배점 확보 후 보강","Lock in sure points first, then refine the rest"),31,L("시간 안배가 완벽해 마지막 문장까지 안정적으로 마쳤다.","Flawless pacing carried you smoothly to the final line.")],
      [L("핵심 키워드 5개를 여백에 적어 논리 고리 연결","Jot 5 keywords in the margin to connect logic"),28,L("논리 비약 없이 탄탄한 답안지가 완성됐다.","Produced a tight, gap-free answer sheet.")]
    ],
    {
      q:L("시험이 끝나고 녹두거리로 내려오니 따뜻한 국밥 향기가 코끝을 스친다.","Leaving the exam hall, warm gukbap aroma drifts across Nokdu Street."),
      safe:[L("따끈한 국밥 한 그릇으로 체력과 멘탈 완충","Recharge with a hearty bowl of hot gukbap"),22,L("내일 공부할 든든한 연료가 채워졌다.","Refueled cleanly for tomorrow's study.")],
      bold:[L("오답 노트 3줄만 딱 정리하고 기분 좋게 산책하며 복기","Log 3 concise takeaways and walk it off with a smile"),35,L("지치지 않는 장거리 페이스 완성! 합격 기운이 감돈다!","Mastered the sustainable marathon pace! Victory aura glows!")]
    },
    [
      P("gs_iron","🎧",L("부동의 집중력","Unshakable Focus"),L("공부 효율 +24% 및 경험치 +3%, 타이밍 구역 확대","Study +24% & XP +3%, wider timing zone"),{study:0.24,xp:0.03},"zone"),
      P("gs_pace","🍲",L("장거리 페이스 메이커","Marathon Pace Maker"),L("체력 절약 +15% 및 식사 효율 +20%, 피날레 보정","Stamina save +15% & food +20%, finale clutch"),{sta:0.15,food:0.2},"clutch")
    ]
  ),
  alum:D(
    L("정문 샤와 학생회관 카페","Main Gate & Student Center Cafe"),
    L("모교 방문 후배 멘토링 데이","Alma Mater Mentoring Day"),
    L("라떼 발언 꾹 참기 타이밍","Holding Back 'Back in My Day'"),
    L("오랜만에 찾은 학생회관 카페, 취업과 진로로 고민하는 후배 셋이 눈을 반짝이며 조언을 기다리고 있다.","Back at the Student Center cafe, three juniors with bright eyes ask for career and life advice."),
    [
      [L("'우리 때는'을 삼키고 먼저 후배들 고민부터 끝까지 듣기","Swallow 'in my day' and listen to them first"),35,L("후배들이 마음을 활짝 열고 진짜 고민을 꺼내 놓았다!","Juniors opened up and shared their real questions!")],
      [L("실패했던 경험담을 솔직히 풀어 부담을 덜어 주기","Share honest past stumbles to ease their pressure"),31,L("'선배님도 그러셨어요?' 긴장했던 표정이 환하게 풀렸다.","'You stumbled too?' Tense faces broke into warm smiles.")],
      [L("시원한 음료와 케이크부터 쿨하게 결제하고 시작","Treat everyone to drinks and cake right away"),28,L("달콤한 간식과 함께 유쾌한 멘토링이 시작됐다.","Sweet treats kicked off an upbeat mentoring session.")]
    ],
    {
      q:L("멘토링 후 후배들이 정문 '샤' 앞에서 기념 사진을 부탁했다.","Afterwards, the juniors ask for a group photo at the Main Gate."),
      safe:[L("따뜻한 응원 한마디와 함께 정석 브이 포즈","Warm words of encouragement and a classic V pose"),22,L("앨범에 오래 남을 따뜻한 모교 추억이 생겼다.","A warm alma mater snapshot to treasure.")],
      bold:[L("10년 전 졸업 사진과 똑같은 포즈 재현 + 다음 밥약 약속","Recreate your 10-year-old grad pose + next meal promise"),35,L("후배들 단톡방에 '전설의 선배님'으로 박제됐다!","Immortalized as 'Legendary Senior' in the juniors' chat!")]
    },
    [
      P("al_card","💳",L("쿨한 선배의 법카","Cool Senior's Treat"),L("사교 경험치 +25% 및 파티 +6%, 시프트 보상 증가","Social XP +25% & party +6%, higher shift payout"),{k_social:0.25,party:0.06},"pay"),
      P("al_wis","☕",L("라떼 없는 지혜","Latte-Free Wisdom"),L("말솜씨 +22% 및 행운 +3%, 피날레 보정","Talk +22% & luck +3%, finale clutch"),{k_talk:0.22,luck:0.03},"clutch")
    ]
  ),
  visitor:D(
    L("정문, 자하연, 규장각","Main Gate, Jahayeon & Kyujanggak"),
    L("관악 명소 원데이 스탬프 투어","One-Day Gwanak Highlights Tour"),
    L("정문 샤 완벽 수평 인증샷","Main Gate Horizon-Level Shot"),
    L("관악 캠퍼스 첫 방문! 정문 앞에서 지도를 펼쳤는데 건물 번호가 1동에서 갑자기 301동으로 뛰어 어리둥절하다.","First visit to Gwanak! On the map, building numbers jump straight from 1 to 301."),
    [
      [L("지나가던 친절한 학생에게 셔틀 타는 법을 물어보기","Ask a friendly student how the campus shuttle works"),35,L("자하연과 규장각 코스까지 친절한 꿀팁을 덤으로 얻었다!","Picked up bonus local tips for Jahayeon and Kyujanggak!")],
      [L("천천히 자하연 돌길을 따라 걸으며 풍경부터 만끽","Stroll the Jahayeon path first and soak in the view"),31,L("오리 가족과 고양이까지 만나 최고의 첫인상을 남겼다.","Spotted ducks and cats for an unforgettable first impression.")],
      [L("기념품 샵에서 캠퍼스 엽서와 지도를 먼저 챙기기","Pick up a campus map and postcard at the gift shop"),28,L("알차게 동선을 짜서 헤매지 않고 명소를 정복했다.","Planned a crisp route and hit every landmark effortlessly.")]
    ],
    {
      q:L("투어 마지막, 학생회관 식당 앞에서 천원의 학식 메뉴판을 발견했다!","At the tour's end, you spot the famous campus cafeteria menu!"),
      safe:[L("기념품 샵 마그넷을 챙기며 여유롭게 정문으로 하산","Grab a souvenir magnet and head down comfortably"),22,L("기분 좋은 관악 나들이를 알차게 마쳤다.","Wrapped up a joyful Gwanak outing.")],
      bold:[L("캠퍼스 학식 한 끼까지 체험하고 정문 석양 인생샷 촬영","Try a campus meal and capture Main Gate sunset"),35,L("SNS에 올리자마자 좋아요 폭발! 관악 홍보대사급 후기!","Likes poured in! Ambassador-grade campus review!")]
    },
    [
      P("vs_cam","📸",L("인생샷 황금 구도","Golden-Ratio Sightseer"),L("탐험 경험치 +25% 및 행운 +4%, 타이밍 구역 확대","Explore XP +25% & luck +4%, wider timing zone"),{k_explore:0.25,luck:0.04},"zone"),
      P("vs_walk","👟",L("지치지 않는 발걸음","Tireless Stroller"),L("이동속도 +20% 및 체력 절약 +14%, 시프트 보상 증가","Speed +20% & stamina save +14%, higher shift payout"),{spd:0.2,sta:0.14},"pay")
    ]
  ),
  resident:D(
    L("버들골과 관악산 산책로","Budeulgol & Campus Trails"),
    L("관악 이웃들의 사계절 산책 모임","Neighborhood Four-Seasons Walk"),
    L("강아지와 보폭 맞추기 리듬","Dog-Walk Stride Sync"),
    L("아침 산책길, 버들골 갈림길에서 처음 온 방문객 가족이 유모차를 밀며 계단 없는 길을 찾고 있다.","On your morning walk, a visiting family with a stroller searches for a step-free route near Budeulgol."),
    [
      [L("30년 단골만 아는 완만한 경사로 지름길을 안내","Show the gentle step-free shortcut only locals know"),35,L("'와, 이런 편한 길이 있었네요!' 가족 모두가 환하게 웃었다.","'Wow, such a smooth path!' The whole family beamed.")],
      [L("자하연 벤치 그늘과 화장실 위치까지 꼼꼼히 알려 주기","Point out shady benches and nearby restrooms too"),31,L("세심한 배려에 관악 동네 인심이 빛났다.","Warm neighborhood kindness made their day.")],
      [L("같이 걸으며 계절 꽃 이름과 오리 포인트 소개","Walk along sharing flower names and duck spots"),28,L("아이들이 오리를 보며 신나서 손뼉을 쳤다.","The kids clapped with delight upon spotting the ducks.")]
    ],
    {
      q:L("산책 끝자락, 정문 앞 단골 붕어빵 트럭이 막 문을 열었다!","Finishing your walk, the favorite snack truck by the gate just opened!"),
      safe:[L("따끈한 간식 한 봉지 사 들고 느긋하게 귀가","Pick up a warm snack and stroll home gently"),22,L("소소하고 확실한 동네 산책의 행복을 누렸다.","Savored the simple joy of a neighborhood stroll.")],
      bold:[L("산책 친구들과 나눠 먹으며 버들골 단풍 스팟 지도 공유","Share snacks with walking pals and swap autumn-leaf spots"),35,L("관악산 최고의 동네 반장님으로 등극했다!","Crowned the beloved neighborhood captain of Gwanak!")]
    },
    [
      P("rs_path","🌳",L("관악산 지름길 박사","Local Shortcut Sage"),L("이동속도 +18% 및 오르막 +22%, 타이밍 구역 확대","Speed +18% & uphill +22%, wider timing zone"),{spd:0.18,slope:0.22},"zone"),
      P("rs_kind","🐕",L("따뜻한 동네 이웃","Warm Neighborly Heart"),L("사교 +22% 및 식사 효과 +20%, 시프트 보상 증가","Social +22% & food +20%, higher shift payout"),{k_social:0.22,food:0.2},"pay")
    ]
  ),
  pungsu:D(
    L("관악산 지맥과 캠퍼스 전역","Gwanaksan Veins & Campus"),
    L("관악산 화기 진압과 명당 감정","Gwanak Fire-Qi Balance & Survey"),
    L("패철 나침반 정남향 영점","Geomancer Compass True-South Lock"),
    L("301동 뒤편 능선에서 패철 바늘이 미세하게 떨리고 있다. 지나가던 학생이 '여기가 진짜 명당 맞아요?'라고 묻는다.","On the ridge behind Bldg 301, your geomancer compass trembles. A student asks: 'Is this really an auspicious spot?'"),
    [
      [L("등 뒤의 산(배산)과 앞의 물(임수) 지형을 알기 쉽게 풀이","Explain the mountain-behind, water-ahead terrain clearly"),35,L("학생이 '지리학이랑 풍수가 통하네요!'라며 감탄했다.","'Geography and geomancy connect!' the student marveled.")],
      [L("자하연 물기운으로 관악산 화기를 식히는 옛 이야기를 들려주기","Share the lore of Jahayeon balancing Gwanak's fire energy"),31,L("관악 캠퍼스의 숨은 이야기에 주변 사람들까지 귀를 기울였다.","Passersby stopped to hear Gwanak's hidden lore.")],
      [L("바람 방향과 햇빛 각도를 재어 오늘의 공부 명당 자리 추천","Measure wind and sunlight to point out today's best study spot"),28,L("'이 자리 집중 진짜 잘 돼요!' 후기가 바로 돌아왔다.","'Focus here is unreal!' raved the student right after.")]
    ],
    {
      q:L("패철 바늘이 멈춘 자리 아래로 은은한 산바람이 회오리친다!","Where the compass settles, a gentle mountain breeze swirls!"),
      safe:[L("지맥의 흐름을 수첩에 정갈히 기록하고 합장 인사","Record the vein reading neatly and bow to the hill"),22,L("오늘도 관악산의 기운이 고요하게 균형을 이뤘다.","Gwanaksan's energy settled into serene balance.")],
      bold:[L("팔괘 보법으로 지맥을 공명시켜 캠퍼스 행운 기운 증폭","Resonate the terrain veins to amplify campus fortune"),35,L("황금빛 팔각 문양이 땅에 피어나며 대길의 기운이 감돈다!","A golden octagon glows underfoot with auspicious energy!")]
    },
    [
      P("pg_qi","🧭",L("명당 혈자리 간파","Auspicious Vein Sight"),L("행운 +6% 및 아이템 운 +25%, 타이밍 구역 확대","Luck +6% & item luck +25%, wider timing zone"),{luck:0.06,i_luck:0.25},"zone"),
      P("pg_wind","🌀",L("배산임수 기운 조율","Mountain-Water Harmony"),L("탐험 +25% 및 오르막 +25%, 피날레 보정","Explore +25% & uphill +25%, finale clutch"),{k_explore:0.25,slope:0.25},"clutch")
    ]
  ),
  monk:D(
    L("자운암 산길과 약수정 쉼터","Jaunam Trail & Yaksujeong Shelter"),
    L("산사 찻물 공양과 마음 고르기","Mountain Tea Offering & Stillness"),
    L("목탁 고요한 세 박자 울림","Three-Beat Serene Moktak"),
    L("이른 아침 약수정 쉼터, 시험과 진로 걱정에 표정이 굳은 학생이 숨을 몰아쉬며 돌벤치에 앉아 있다.","Early morning at Yaksujeong Shelter, a student sits stiff with exam worries, catching their breath."),
    [
      [L("말없이 따뜻한 차 한 잔을 건네고 나란히 산바람 듣기","Silently offer warm tea and listen to the pine wind"),35,L("한참 뒤 학생이 '마음이 한결 가벼워졌어요'라며 미소 지었다.","After a quiet moment, the student smiled: 'My chest feels lighter.'")],
      [L("호흡을 천천히 세 번 맞추는 간단한 마음 다스림 안내","Guide three slow, steady breaths together"),31,L("가쁘던 숨이 고르게 가라앉으며 어깨의 힘이 풀렸다.","Hurried breaths calmed and tense shoulders dropped.")],
      [L("낙엽 쌓인 쉼터 앞을 함께 쓸며 잡념을 잠시 비우기","Sweep fallen leaves together to clear racing thoughts"),28,L("빗자루 소리에 맞춰 복잡한 걱정이 자연스레 흩어졌다.","Worries scattered gently with the rhythm of the broom.")]
    ],
    {
      q:L("산을 내려가는 길, 다람쥐 한 마리가 길 한가운데서 도토리를 굴리고 있다.","Walking down, a squirrel rolls an acorn across the middle of the path."),
      safe:[L("잠시 걸음을 멈추고 다람쥐가 지나갈 때까지 합장 대기","Pause gently until the squirrel crosses"),22,L("산의 모든 존재와 발맞추는 평온한 하루가 이어졌다.","Peaceful harmony with every creature on the mountain.")],
      bold:[L("솔바람 소리에 맞춰 산길 쉼터 세 곳의 물그릇까지 정갈히 정돈","Refresh the water bowls at all three shelters along the way"),35,L("산중의 고요한 온기가 능선 전체에 은은히 퍼졌다!","Quiet warmth radiated across the entire mountain ridge!")]
    },
    [
      P("mk_tea","🍵",L("자운암 찻물 공양","Jaunam Tea Offering"),L("체력 절약 +18% 및 식사 +20%, 타이밍 구역 확대","Stamina save +18% & food +20%, wider timing zone"),{sta:0.18,food:0.2},"zone"),
      P("mk_zen","📿",L("흔들림 없는 좌선","Unshaken Stillness"),L("오르막 +28% 및 경험치 +4%, 피날레 보정","Uphill +28% & XP +4%, finale clutch"),{slope:0.28,xp:0.04},"clutch")
    ]
  ),
  pastor:D(
    L("학생회관과 버들골 산책로","Student Center & Budeulgol Walk"),
    L("열린 마음 경청 창구 운영","Open-Heart Listening Desk"),
    L("끊지 않고 끝까지 경청 호흡","Uninterrupted Listening Breath"),
    L("저녁 무렵 학생회관 열린 상담 자리, 말문을 쉽게 열지 못하는 학생이 종이컵만 만지작거리고 있다.","At the evening listening desk, a student fiddles with a paper cup, struggling to begin."),
    [
      [L("재촉하지 않고 따뜻한 차를 따라 주며 조용히 기다리기","Pour warm tea and wait patiently without rushing"),35,L("잠시 뒤 학생이 천천히 속마음을 털어놓기 시작했다.","Moments later, the student began sharing from the heart.")],
      [L("자하연 쪽으로 잠깐 걸으며 나란히 이야기 나누기","Suggest a gentle side-by-side walk toward Jahayeon"),31,L("눈을 마주치지 않고 나란히 걸으니 훨씬 편하게 말이 나왔다.","Walking side by side made hard words come out gently.")],
      [L("'무슨 이야기든 여기만 남아요' 한마디로 안심시켜 주기","Reassure softly: 'Whatever you share stays safe here'"),28,L("굳었던 손끝이 풀리며 진솔한 대화가 이어졌다.","Tense fingers relaxed into an honest conversation.")]
    ],
    {
      q:L("상담이 끝날 무렵, 동아리방 앞에서 간식 나눔 바구니가 도착했다.","As the talk concludes, a snack-sharing basket arrives outside."),
      safe:[L("학생에게 따뜻한 유자차 한 팩을 건네며 배웅","Hand them a warm citron tea pack and see them off"),22,L("'다음 주에도 들를게요!' 가벼운 발걸음이 멀어졌다.","'I'll drop by next week!' Lighter footsteps walked away.")],
      bold:[L("모두가 한 줄씩 응원 쪽지를 남기는 '마음 우체통'을 함께 열기","Open a shared 'Kindness Postbox' of encouraging notes"),35,L("학생회관 복도가 따뜻한 응원의 등불로 환하게 밝혀졌다!","Warm lantern-like notes brightened the entire hallway!")]
    },
    [
      P("ps_ear","🕊️",L("등불의 경청자","Lantern Listener"),L("사교 경험치 +25% 및 말솜씨 +22%, 피날레 보정","Social XP +25% & talk +22%, finale clutch"),{k_social:0.25,k_talk:0.22},"clutch"),
      P("ps_shr","🍞",L("나눔의 손길","Hands of Sharing"),L("체력 절약 +14% 및 파티 +6%, 시프트 보상 증가","Stamina save +14% & party +6%, higher shift payout"),{sta:0.14,party:0.06},"pay")
    ]
  ),
  rotc:D(
    L("66동 학군단과 버들골","ROTC Bldg 66 & Budeulgol"),
    L("동기 전우 독도법과 체력 합동 훈련","Squad Navigation & PT Drill"),
    L("동기 발맞춤 구령 박자","Synchronized Cadence Beat"),
    L("아침 단체 구보 800m 지점, 전날 전공 과제로 피곤한 동기 한 명의 보폭이 눈에 띄게 처지기 시작했다.","800m into morning squad PT, a tired classmate's stride starts slipping noticeably."),
    [
      [L("옆으로 나란히 붙어 일정한 호흡 박자를 맞춰 주기","Fall in beside them and pace steady breathing"),35,L("동기 전원이 낙오 없이 결승선을 동시에 통과했다!","The entire squad crossed the finish line together!")],
      [L("구령 톤을 밝고 경쾌하게 올려 팀 사기를 끌어올리기","Lift the cadence tone to energize the whole squad"),31,L("버들골 잔디에 힘찬 함성이 울리며 발걸음이 가벼워졌다.","Spirited chants echoed over Budeulgol and lifted every step.")],
      [L("반환점에서 짧게 물 한 모금과 스트레칭 타이밍 조율","Call a smart hydration and stretch rhythm at the turn"),28,L("부상자 한 명 없이 깔끔하게 아침 훈련을 완주했다.","Completed morning PT cleanly with zero strain.")]
    ],
    {
      q:L("훈련 직후 66동 앞에서 독도법 지도 방위각 실전 테스트가 시작됐다!","Right after PT, a live map-and-compass bearing test begins at Bldg 66!"),
      safe:[L("나침반 눈금을 두 번 검산해 오차 없이 정석 보고","Double-check the compass bearing for a textbook report"),22,L("정확한 독도법으로 교관의 칭찬을 받았다.","Earned praise for pinpoint map reading.")],
      bold:[L("지형 등고선까지 즉석 브리핑해 후배 기수 모범 시범 완수","Give a crisp contour briefing as a model demo for juniors"),35,L("학군단 선봉의 리더십! 동기들의 신뢰가 하늘을 찔렀다!","Vanguard leadership! Your squad's trust soared!")]
    },
    [
      P("rt_cad","🎖️",L("완벽 구령 지휘관","Cadence Commander"),L("이동속도 +20% 및 체력 절약 +15%, 타이밍 구역 확대","Speed +20% & stamina save +15%, wider timing zone"),{spd:0.2,sta:0.15},"zone"),
      P("rt_van","🧭",L("관악의 선봉 리더","Vanguard Squad Leader"),L("전투 효율 +22% 및 파티 +6%, 피날레 보정","Battle +22% & party +6%, finale clutch"),{k_battle:0.22,party:0.06},"clutch")
    ]
  ),
  butler:D(
    L("자하연과 캠퍼스 고양이 급식소","Jahayeon & Cat Feeding Stations"),
    L("장마 대비 고양이 급식소 긴급 순회","Monsoon Cat-Station Care Rounds"),
    L("사료 봉지 안 놀라게 열기","Gentle Quiet Food-Bag Pour"),
    L("자하연 급식소에 도착하니 갓 내린 소나기로 물그릇에 빗물이 튀었고, 치즈가 처마 밑에서 눈치를 보고 있다.","At the Jahayeon station, raindrops splashed the water bowl while Cheese watches shyly from the eaves."),
    [
      [L("천천히 쪼그려 앉아 느린 눈 깜빡임 후 깨끗한 물 교체","Crouch low, slow-blink, and swap in fresh water"),35,L("치즈가 안심하고 다가와 맑은 물을 핥아 마셨다!","Cheese walked right over and lapped the clean water!")],
      [L("방수 지붕 각도를 손봐 사료 그릇이 안 젖게 고정","Adjust the shelter eaves so kibble stays bone-dry"),31,L("비가 더 와도 끄떡없는 완벽한 급식소가 완성됐다.","Built a rainproof feeding nook ready for any storm.")],
      [L("멀리서 눈빛과 걸음걸이를 살펴 건강 체크 기록","Observe eyes and gait from afar to log health notes"),28,L("털 윤기도 발걸음도 건강! 집사 노트에 별표를 쳤다.","Glossy coat, nimble step! Marked healthy in the care log.")]
    ],
    {
      q:L("마침 지나가던 학생이 소시지를 꺼내 주려 한다!","A passing student reaches out with a salty sausage!"),
      safe:[L("정중하게 '고양이에겐 짜서 아파요'라고 안내","Politely explain that salty human food hurts cats"),22,L("학생이 고개를 끄덕이며 '알려 주셔서 감사해요'라고 말했다.","The student nodded: 'Thanks for telling me!'")],
      bold:[L("고양이 전용 간식 한 스틱을 건네며 올바른 인사법 전수","Hand them a safe cat treat and teach the slow blink"),35,L("새로운 캠퍼스 고양이 수호자가 한 명 더 탄생했다!","A brand-new campus cat guardian was born today!")]
    },
    [
      P("bt_care","🥫",L("아홉 꼬리의 수호자","Nine-Tails Guardian"),L("행운 +4% 및 사교 +22%, 타이밍 구역 확대","Luck +4% & social +22%, wider timing zone"),{luck:0.04,k_social:0.22},"zone"),
      P("bt_blnk","😌",L("느린 눈 깜빡 장인","Slow-Blink Whisperer"),L("말솜씨 +22% 및 체력 절약 +12%, 시프트 보상 증가","Talk +22% & stamina save +12%, higher shift payout"),{k_talk:0.22,sta:0.12},"pay")
    ]
  ),
  librarian:D(
    L("중앙도서관과 규장각","Central Library & Kyujanggak"),
    L("시험 기간 중앙도서관 서가 사수전","Finals-Week Stack Rescue Shift"),
    L("청구기호 소수점 0.1초 분류","Call-Number Precision Sort"),
    L("중간고사 직전 중앙도서관 반납함이 산처럼 쌓였고, 한 학생이 졸업논문 참고서 한 권을 못 찾아 발을 동동 구른다.","Before midterms, the return cart towers high while a student desperately hunts one thesis reference book."),
    [
      [L("반납 카트 맨 아래에서 청구기호를 한눈에 찾아 즉시 전달","Spot the call number in the return cart in seconds"),35,L("'세상에 사서님 천사세요!' 학생이 책을 안고 환호했다.","'You're an angel!' The student hugged the book in joy.")],
      [L("인기 전공서부터 분류해 열람 서가 회전율 극대화","Prioritize high-demand textbooks onto open shelves"),31,L("대기 예약 열 건이 단숨에 해소됐다.","Ten waiting holds cleared in one smooth sweep.")],
      [L("전자저널 원문 링크와 대체 판본까지 함께 안내","Pair the book search with digital journal access"),28,L("학생이 필요한 참고문헌 세 편을 한 번에 해결했다.","The student solved three citations in one stop.")]
    ],
    {
      q:L("폐관 전, 서가 구석에서 30년 전 학생이 남긴 빛바랜 책갈피를 발견했다.","Before closing, you find a 30-year-old faded bookmark tucked in the stacks."),
      safe:[L("훼손되지 않게 중성지 봉투에 담아 보존함에 기록","Archive it safely in an acid-free sleeve"),22,L("도서관의 소중한 시간이 또 한 페이지 보존됐다.","Preserved another quiet chapter of library history.")],
      bold:[L("도서관 로비 '옛 책 속의 쪽지들' 미니 전시에 소개","Feature it in the lobby 'Notes Found in Old Books' showcase"),35,L("수많은 학생들이 발걸음을 멈추고 따뜻한 미소를 지었다!","Scores of students paused and smiled warmly!")]
    },
    [
      P("lb_idx","🔖",L("살아있는 색인표","Living Catalog Index"),L("공부 효율 +25% 및 지능 시너지, 타이밍 구역 확대","Study +25% & research boost, wider timing zone"),{study:0.25,k_study:0.2},"zone"),
      P("lb_arc","📜",L("규장각 보존 장인","Kyujanggak Conservator"),L("경험치 +4% 및 아이템 운 +20%, 시프트 보상 증가","XP +4% & item luck +20%, higher shift payout"),{xp:0.04,i_luck:0.2},"pay")
    ]
  ),
  squirrel:D(
    L("관악산 참나무 숲과 버들골","Gwanaksan Oak Woods & Budeulgol"),
    L("가을 황금 도토리 비축 대작전","Autumn Golden Acorn Stash"),
    L("양 볼 20알 균형 패킹","20-Acorn Cheek Balance"),
    L("찬 바람이 불기 전 참나무 아래에 튼실한 도토리가 가득 떨어졌다. 그런데 저쪽 바위에서 까치가 눈독을 들이고 있다!","Before winter winds blow, plump acorns carpet the oak floor, and a magpie is eyeing the best ones!"),
    [
      [L("재빠르게 양 볼에 8알씩 채워 비밀 바위 굴로 대시","Stuff 8 acorns per cheek and dash to the secret cache"),35,L("까치가 내려오기도 전에 특급 도토리 수확 완료!","Cleared the prime harvest before the magpie even landed!")],
      [L("낙엽 아래 3군데에 분산 매장해 안전하게 리스크 분산","Diversify into 3 leaf-covered secret caches"),31,L("한 곳을 잊어버려도 두 곳은 확실한 똑똑한 다람쥐!","Even if you forget one stash, two stay rock-solid!")],
      [L("큰 도토리 두 알은 봄에 자랄 참나무 씨앗으로 남겨 두기","Leave two big acorns to sprout as spring oaks"),28,L("숲이 고맙다는 듯 솔바람으로 꼬리를 간질였다.","The pine breeze ruffled your tail in woodland thanks.")]
    ],
    {
      q:L("능선 길목에서 등산객이 짭짤한 과자를 톡 내민다!","On the ridge, a hiker holds out a salty cracker!"),
      safe:[L("고개를 도리도리 젓고 나무 위로 휙 올라가기","Shake your head and zip straight up an oak"),22,L("건강한 야생 다람쥐의 철칙을 멋지게 지켰다.","Upheld healthy wild-squirrel discipline cleanly.")],
      bold:[L("솔방울을 톡 굴려 자연 도토리 먹방을 귀엽게 시연","Roll a pinecone and crunch a natural acorn proudly"),35,L("등산객이 '아, 자연 먹이가 제일이지!' 하며 웃으며 박수쳤다!","The hiker chuckled: 'Of course, wild acorns are best!'")]
    },
    [
      P("sq_hop","🐿️",L("능선 곡예 점퍼","Ridge Acrobat"),L("오르막 +35% 및 이동속도 +22%, 타이밍 구역 확대","Uphill +35% & speed +22%, wider timing zone"),{slope:0.35,spd:0.22},"zone"),
      P("sq_gold","🌰",L("황금 도토리 감별사","Golden Acorn Scout"),L("행운 +6% 및 아이템 운 +25%, 시프트 보상 증가","Luck +6% & item luck +25%, higher shift payout"),{luck:0.06,i_luck:0.25},"pay")
    ]
  ),
  creator:D(
    L("정문, 자하연, 학생회관","Main Gate, Jahayeon & Student Center"),
    L("관악 브이로그 당일 촬영과 편집","Same-Day Gwanak Vlog Production"),
    L("편집점 0.1초 컷 맞추기","0.1s Beat-Sync Edit Cut"),
    L("자하연 노을을 담던 중, 지나가던 학생들의 유쾌한 버스킹 장면이 카메라 프레임 끝에 자연스럽게 걸렸다.","Filming Jahayeon sunset, a joyful student busking scene drifts into the edge of your frame."),
    [
      [L("촬영을 잠시 멈추고 다가가 정중히 출연 동의 구하기","Pause filming and politely ask for consent first"),35,L("'우와 저희 노래도 넣어 주세요!' 환상적인 콜라보가 성사됐다!","'Include our song too!' A dream collab was born!")],
      [L("물결에 비친 노을과 실루엣 구도로 바꿔 초상권 완벽 보호","Reframe to pond ripples and silhouettes for privacy"),31,L("영화 같은 감성 컷이 나오며 매너 칭찬 댓글이 달렸다.","Shot a cinematic frame and earned praise for great etiquette.")],
      [L("현장 소리만 담아 감각적인 ASMR 캠퍼스 영상으로 구성","Capture ambient sunset sound for a soothing campus reel"),28,L("'공부할 때 틀어 두기 최고예요!' 조회수가 쑥쑥 올랐다.","'Best study ambience!' Views climbed steadily.")]
    ],
    {
      q:L("업로드 직전, 자극적인 낚시 제목과 담백한 진심 제목 중 고민된다.","Before upload, you weigh a clickbait title vs a genuine warm title."),
      safe:[L("담백하고 진심 어린 제목으로 채널 신뢰 지키기","Pick the honest, warm title to build channel trust"),22,L("오래도록 찾아오는 찐 구독자들이 든든히 늘었다.","Loyal subscribers grew steadily.")],
      bold:[L("관악의 사계절 타임랩스 쿠키 영상까지 15초 추가 렌더링","Render a 15s four-seasons timelapse bonus outro"),35,L("알고리즘 추천 폭발! '힐링 캠퍼스 영상' 1위를 찍었다!","Algorithm magic! Hit #1 in cozy campus vlogs!")]
    },
    [
      P("cr_cut","🎬",L("편집점 리듬 장인","Beat-Cut Virtuoso"),L("사교 +22% 및 말솜씨 +22%, 타이밍 구역 확대","Social +22% & talk +22%, wider timing zone"),{k_social:0.22,k_talk:0.22},"zone"),
      P("cr_alg","📈",L("알고리즘의 선택","Algorithm Darling"),L("행운 +5% 및 알바 수입 +15%, 시프트 보상 증가","Luck +5% & gig pay +15%, higher shift payout"),{luck:0.05,gig:0.15},"pay")
    ]
  ),
  clicker:D(
    L("중앙도서관 정보검색실","Central Library PC Room"),
    L("아침 9시 정각 수강신청 실전 시뮬레이션","9:00 AM Fair Registration Drill"),
    L("서버 시계 00.0초 정각 클릭","Server-Clock 00.0s Precision Click"),
    L("수강신청 정정 기간 아침 8시 59분 50초. 필수 교양 잔여석 1자리! 손가락 끝이 긴장으로 미세하게 떨린다.","8:59:50 AM during add/drop: 1 seat left in a required course! Your fingertips tingle."),
    [
      [L("새로고침 유혹을 참고 서버 시계 59.8초 박자만 응시","Resist F5 spam and track the 59.8s server beat"),35,L("0.12초 오차로 정정 당당 올클! 손가락의 승리다!","Fair 0.12s hit—ALL CLEAR! Victory for honest fingers!")],
      [L("관심 강좌 1순위와 2순위 백업 동선을 미리 배열","Pre-stack 1st and 2nd backup picks cleanly"),31,L("플랜 B까지 완벽하게 들어맞아 황금 시간표가 완성됐다.","Backup plan clicked cleanly into a golden timetable.")],
      [L("손목 스트레칭 후 심호흡 한 번으로 핑 리듬 체크","Stretch wrists, exhale once, and sync with server ping"),28,L("침착한 클릭 한 방에 '수강신청 완료' 창이 떴다!","One calm click brought up 'Registration Complete!'")]
    ],
    {
      q:L("성공 직후, 옆자리 새내기가 연강 5개 시간표를 들고 울상이다!","Right after, a freshman beside you cries over 5 back-to-back classes!"),
      safe:[L("공강 만들기 핵심 요령 3가지를 메모해 전수","Write down 3 core free-day planning tips"),22,L("새내기가 눈을 반짝이며 정정 기간 전략을 세웠다.","The freshman's eyes lit up with a clear strategy.")],
      bold:[L("도보 동선까지 계산해 금공강 황금 시간표를 5분 만에 재설계","Redesign a Friday-free, short-walk schedule in 5 min"),35,L("'선배님 시간표의 신이세요!' 중앙도서관 전설이 됐다!","'You're a timetable deity!' Instant library legend!")]
    },
    [
      P("cl_clk","⌨️",L("0.1초 서버 시계","0.1s Server Clock"),L("공부 +20% 및 행운 +5%, 타이밍 구역 확대","Study +20% & luck +5%, wider timing zone"),{study:0.2,luck:0.05},"zone"),
      P("cl_pln","🗓️",L("금공강 설계사","Friday-Free Architect"),L("이동속도 +20% 및 경험치 +4%, 피날레 보정","Speed +20% & XP +4%, finale clutch"),{spd:0.2,xp:0.04},"clutch")
    ]
  ),
  clubpres:D(
    L("학생회관과 버들골 광장","Student Center & Budeulgol"),
    L("동아리 박람회 40개 부스 지휘","40-Booth Club Fair Command"),
    L("연합 회의 안건 의사봉 타격","Union Meeting Gavel Timing"),
    L("동아리 박람회 개막 30분 전, 밴드 동아리와 조용한 독서 동아리의 천막이 나란히 배정된 실수가 발견됐다!","30 minutes before the club fair opens, a rock band booth and a quiet book club booth were placed side by side!"),
    [
      [L("즉석에서 양쪽 회장과 웃으며 구역 맞교환 합의","Cheerfully broker a quick booth swap with both presidents"),35,L("공연은 광장 끝, 독서는 나무 그늘! 모두가 엄지를 들었다!","Band on the plaza edge, books in the shade—double thumbs-up!")],
      [L("공연 시간표를 30분 교대제로 조율해 소음 간섭 해소","Coordinate 30-min alternating sound slots cleanly"),31,L("서로 공연을 구경하고 책도 추천하는 훈훈한 이웃이 됐다.","Both booths ended up visiting and cheering each other.")],
      [L("연합회 예비 천막과 안내판을 직접 들고 5분 만에 이동 지원","Carry spare canopy and signs over in 5 minutes flat"),28,L("발로 뛰는 연합회장 모습에 부원들이 박수를 보냈다.","Members applauded the hands-on union president.")]
    ],
    {
      q:L("박람회가 절정에 달하자 새내기들이 '어떤 동아리가 좋을까요?' 몰려온다!","At peak rush, freshmen crowd around asking which club fits them!"),
      safe:[L("관심사별 동아리 안내 지도를 한 장씩 나눠 주기","Hand out interest-sorted club fair maps"),22,L("새내기들이 즐겁게 부스 투어를 시작했다.","Freshmen launched happily into their booth tour.")],
      bold:[L("30초 즉석 성향 인터뷰로 딱 맞는 동아리 부스까지 직접 안내","Run 30-second personality matches and escort them"),35,L("마흔 개 동아리 모두 신입 모집 목표 돌파! 관악 연합의 기적!","All forty clubs smashed recruitment goals! Union miracle!")]
    },
    [
      P("cp_gav","📣",L("만장일치 조율가","Unanimous Facilitator"),L("사교 +25% 및 파티 +8%, 시프트 보상 증가","Social +25% & party +8%, higher shift payout"),{k_social:0.25,party:0.08},"pay"),
      P("cp_fay","🎪",L("박람회 총괄 지휘","Fair Command Maestro"),L("말솜씨 +22% 및 행운 +4%, 피날레 보정","Talk +22% & luck +4%, finale clutch"),{k_talk:0.22,luck:0.04},"clutch")
    ]
  ),
  gardener:D(
    L("자하연 화단과 농생대 온실","Jahayeon Beds & CALS Greenhouse"),
    L("사계절 캠퍼스 화단 가꾸기","Four-Seasons Campus Flowerbed Care"),
    L("야생화 모종 물주기 수압 조절","Seedling Watering-Can Flow"),
    L("밤사이 강한 비바람에 자하연 돌담 화단의 새 모종 열 그루가 기울어 버렸다. 햇살이 강해지기 전에 세워야 한다.","Overnight gusts tilted ten fresh seedlings by Jahayeon. You need to brace them before midday sun hits."),
    [
      [L("부엽토를 부드럽게 북돋우고 작은 대나무 지지대 세우기","Mound leaf mold gently and stake bamboo supports"),35,L("모종 열 그루가 다시 꼿꼿이 서며 새잎이 반짝였다!","All ten seedlings stood tall with gleaming new leaves!")],
      [L("물뿌리개 약한 샤워 모드로 흙 숨구멍부터 적셔 주기","Mist soil pores softly with the fine watering rose"),31,L("뿌리가 촉촉이 자리를 잡아 싱그러운 흙냄새가 퍼졌다.","Roots settled cleanly as fresh soil scent filled the air.")],
      [L("옆에 작은 '새싹 자라는 중' 손글씨 나무 팻말 꽂기","Place a hand-lettered 'Sprouts Growing' wood sign"),28,L("지나가던 학생들이 발걸음을 조심하며 흐뭇하게 웃었다.","Passersby stepped gently and smiled warmly.")]
    ],
    {
      q:L("온실 구석에서 희귀한 토종 들꽃 씨앗 한 봉지를 발견했다!","In the greenhouse corner, you discover rare native wildflower seeds!"),
      safe:[L("계절에 맞춰 모종판에 차분히 파종하고 라벨 기록","Sow carefully in a labeled seedling tray"),22,L("다음 계절 관악을 물들일 작은 약속이 심어졌다.","Planted a quiet promise for next season's bloom.")],
      bold:[L("정문과 버들골 화단에 사계절 릴레이 개화 설계로 식재","Design a four-season relay bloom across Main Gate & Budeulgol"),35,L("사진 찍으러 몰린 캠퍼스 사람들의 탄성이 끊이지 않는다!","Campus visitors couldn't stop admiring the blooming beds!")]
    },
    [
      P("gn_grn","🌷",L("관악의 초록 손","Gwanak Green Thumb"),L("체력 절약 +16% 및 아이템 운 +22%, 타이밍 구역 확대","Stamina save +16% & item luck +22%, wider timing zone"),{sta:0.16,i_luck:0.22},"zone"),
      P("gn_sea","🌳",L("사계절 화단 설계사","Four-Seasons Designer"),L("탐험 +24% 및 식사 효과 +18%, 시프트 보상 증가","Explore +24% & food +18%, higher shift payout"),{k_explore:0.24,food:0.18},"pay")
    ]
  ),
  catphoto:D(
    L("자하연 돌담과 캠퍼스 산책로","Jahayeon Wall & Campus Paths"),
    L("무음 셔터 캠퍼스 고양이 화보 촬영","Silent-Shutter Cat Portrait Session"),
    L("하품 0.2초 무음 셔터 포착","0.2s Mid-Yawn Silent Shutter"),
    L("자하연 햇살 아래 삼색이가 나른하게 기지개를 켜려 한다! 그런데 역광이 살짝 강하고 지나가는 발소리가 들린다.","Under Jahayeon's sunlight, Samsaek prepares to stretch, but backlight glares and footsteps approach."),
    [
      [L("플래시 끄고 무음 셔터로 고양이 눈높이까지 바짝 낮추기","Keep flash off, crouch to cat eye-level in silent mode"),35,L("황금빛 역광 테두리가 털 끝에 맺힌 전설의 인생샷!","Golden rim-light kissed every whisker—legendary portrait!")],
      [L("망원 렌즈로 거리를 유지해 고양이가 전혀 안 놀라게 촬영","Hold respectful distance with the telephoto lens"),31,L("편안히 눈을 감은 평화로운 표정이 고스란히 담겼다.","Captured a serene, trusting expression effortlessly.")],
      [L("한 걸음 물러나 자연스러운 배경과 계절 꽃을 함께 담기","Step back to frame seasonal blossoms alongside"),28,L("관악의 계절과 고양이가 한 폭의 엽서처럼 어우러졌다.","Gwanak's season and cat merged like a painted postcard.")]
    ],
    {
      q:L("사진을 고르다 보니 베스트 컷 세 장이 나와 엽서 제작 제안이 왔다!","Sorting shots, three masterpieces inspire a postcard print run!"),
      safe:[L("뒷면에 '사람 음식 금지' 캠페인 문구를 넣어 깔끔히 제작","Add a gentle 'No human food' reminder on the back"),22,L("예쁘고 유익한 엽서가 캠퍼스 곳곳으로 퍼졌다.","Lovely and helpful postcards spread across campus.")],
      bold:[L("학생회관 로비에 무료 미니 고양이 사진전까지 깜짝 개최","Host a surprise mini cat-photo exhibition in Student Center"),35,L("관람객 줄이 이어지며 급식소 후원까지 풍성해졌다!","Lines formed and cat-station care support bloomed!")]
    },
    [
      P("cf_len","📷",L("무음 망원 장인","Silent Telephoto Pro"),L("행운 +5% 및 아이템 운 +22%, 타이밍 구역 확대","Luck +5% & item luck +22%, wider timing zone"),{luck:0.05,i_luck:0.22},"zone"),
      P("cf_pst","📮",L("관악 엽서 작가","Gwanak Postcard Artist"),L("사교 +22% 및 탐험 +22%, 시프트 보상 증가","Social +22% & explore +22%, higher shift payout"),{k_social:0.22,k_explore:0.22},"pay")
    ]
  ),
  stargazer:D(
    L("46동 천문대와 버들골 잔디","Bldg 46 Observatory & Budeulgol"),
    L("관악 밤하늘 공개 관측회 지휘","Public Night-Sky Viewing Session"),
    L("망원경 목성 초점 미세 노브","Telescope Jupiter Focus Knob"),
    L("버들골 잔디 공개 관측회, 망원경 앞에 줄이 길게 섰는데 얇은 구름 띠가 목성 쪽으로 천천히 다가오고 있다.","At the Budeulgol viewing, a long line forms while a thin cloud band drifts slowly toward Jupiter."),
    [
      [L("구름이 오기 전 빠른 초점 맞춤으로 목성 줄무늬부터 안내","Snap focus early so everyone sees Jupiter's bands first"),35,L("'우와 진짜 줄무늬랑 위성이 보여요!' 탄성이 터졌다!","'Whoa, I see the bands and moons!' Gasps rang out!")],
      [L("구름 낀 쪽 대신 반대편 맑은 하늘의 별자리 성도 해설","Pivot to clear-sky constellation myths on the open side"),31,L("구름이 걷힐 때까지 별자리 이야기에 모두가 푹 빠졌다.","Everyone stayed enthralled with star lore until skies cleared.")],
      [L("따뜻한 보온병 차를 나누며 밤눈 적응 팁부터 알려 주기","Share warm thermos tea and night-vision adaptation tips"),28,L("눈이 어둠에 익자 평소보다 두 배 많은 별이 보이기 시작했다.","Once eyes adapted, twice as many stars sparkled overhead.")]
    ],
    {
      q:L("관측회 끝무렵, 구름 사이로 밝은 유성 하나가 길게 꼬리를 그렸다!","Near the end, a bright meteor streaks across the clearing!"),
      safe:[L("모두 함께 조용히 속으로 소원을 빌며 밤하늘 감사","Share a quiet collective wish beneath the night sky"),22,L("오래도록 기억에 남을 따뜻한 별밤이 마무리됐다.","A starry night to remember closed softly.")],
      bold:[L("천문대 관측 일지에 유성 궤적을 정확히 기록하고 공유","Log the exact meteor trajectory in the observatory ledger"),35,L("46동 천문대 명예 관측 기록에 이름이 올랐다!","Your observation was logged in Bldg 46's honor roll!")]
    },
    [
      P("sg_eye","🔭",L("밤눈 초점 장인","Night-Eye Focus Master"),L("공부 +20% 및 행운 +5%, 타이밍 구역 확대","Study +20% & luck +5%, wider timing zone"),{study:0.2,luck:0.05},"zone"),
      P("sg_sky","🌌",L("관악 별밤 해설가","Gwanak Starlight Guide"),L("탐험 +24% 및 경험치 +4%, 피날레 보정","Explore +24% & XP +4%, finale clutch"),{k_explore:0.24,xp:0.04},"clutch")
    ]
  ),
  menuchef:D(
    L("학생회관 조리실과 시식 코너","Student Center Test Kitchen"),
    L("천 원의 미식 신메뉴 개발 시식회","1,000-Won Gourmet R&D Tasting"),
    L("특제 소스 황금 비율 배합","Signature Sauce Golden Ratio"),
    L("다음 주 신메뉴 최종 시식회! 예산은 1인당 1,000원대지만 맛과 영양은 호텔급을 노린다. 시식단 표정이 진지하다.","Final R&D tasting for next week's menu! Tight budget, top flavor goal. The tasting panel looks serious."),
    [
      [L("제철 채소 육수로 감칠맛을 극대화해 단가와 맛 동시 잡기","Boost umami with seasonal veg broth to beat budget"),35,L("'이게 진짜 학식 가격 맞아요?!' 시식 노트 별 5개 만장일치!","'Is this really cafeteria price?!' Unanimous 5 stars!")],
      [L("매운맛과 순한맛 소스를 분리해 모두의 입맛 존중","Serve spicy and mild sauces separately for every palate"),31,L("외국인 교환학생부터 매운맛 마니아까지 전원 만족!","Delighted spice lovers and gentle palates alike!")],
      [L("현장 설문 의견을 즉시 반영해 고명과 간을 현장에서 수정","Tweak seasoning and garnish live from taster notes"),28,L("'피드백 반영 속도 미쳤다!' 학생들 신뢰가 급상승했다.","'Instant feedback upgrades!' Student trust skyrocketed.")]
    ],
    {
      q:L("시식회 대성공! 신메뉴 이름을 지어 식단표에 올릴 차례다.","Tasting triumph! Time to name the new menu item on the board."),
      safe:[L("재료가 한눈에 보이는 정직하고 담백한 이름 선택","Pick an honest, appetizing name highlighting ingredients"),22,L("다음 주 식단표 최다 기대 메뉴로 선정됐다.","Voted most-anticipated dish on next week's menu.")],
      bold:[L("관악 캠퍼스 명소를 담은 재치 있는 시그니처 메뉴명 작명","Coin a witty Gwanak-landmark signature menu name"),35,L("품절 대란 예고! 캠퍼스 전설의 신메뉴가 탄생했다!","Sell-out alert! A new campus legend dish was born!")]
    },
    [
      P("mc_um","👨‍🍳",L("천 원의 감칠맛 연금술","1,000-Won Umami Alchemist"),L("식사 효과 +28% 및 알바 수입 +15%, 시프트 보상 증가","Food +28% & gig pay +15%, higher shift payout"),{food:0.28,gig:0.15},"pay"),
      P("mc_bal","🧂",L("황금 비율 미각","Golden-Ratio Palate"),L("일 경험치 +22% 및 행운 +4%, 타이밍 구역 확대","Work XP +22% & luck +4%, wider timing zone"),{k_work:0.22,luck:0.04},"zone")
    ]
  ),
  tourguide:D(
    L("정문, 자하연, 규장각","Main Gate, Jahayeon & Kyujanggak"),
    L("방문객 30명 캠퍼스 명소 투어","30-Visitor Campus Landmark Tour"),
    L("가이드 깃발 일행 집결 리듬","Tour Flag Group-Gather Beat"),
    L("견학 온 고등학생 30명을 이끄는 투어 중, 공대 방향 오르막길 앞에서 학생들의 체력과 집중력이 슬슬 떨어지기 시작했다.","Leading 30 visiting high schoolers, energy dips right before the uphill stretch."),
    [
      [L("자하연 그늘에서 숨을 고르며 흥미진진한 캠퍼스 전설 토크","Pause in Jahayeon shade with lively campus lore"),35,L("학생들 눈이 다시 반짝이며 질문 세례가 쏟아졌다!","Eyes sparkled again and lively questions poured in!")],
      [L("건물 번호의 숨은 비밀 퀴즈를 내며 걷는 재미 더하기","Turn the walk into a building-number secret quiz"),31,L("오르막길인 줄도 모르고 웃으며 금세 도착했다.","Everyone laughed right up the hill without noticing.")],
      [L("대열 뒤처진 학생들과 나란히 걸으며 진로 고민 응원","Walk beside the back row and cheer on their dreams"),28,L("'저도 꼭 관악에서 공부하고 싶어요!' 힘찬 다짐이 들렸다.","'I want to study here too!' rang out with bright resolve.")]
    ],
    {
      q:L("투어 마지막 규장각 앞에서 인솔 선생님이 단체 포토 타임과 마무리 인사를 청했다.","At Kyujanggak, the visiting teacher asks for a closing photo and farewell."),
      safe:[L("정중한 인사와 함께 정문 셔틀 탑승장까지 정확히 안내","Give a warm farewell and clear shuttle directions"),22,L("완벽한 동선과 친절함으로 만점 후기를 받았다.","Earned top marks for smooth pacing and kindness.")],
      bold:[L("고문헌 이야기 한 토막 + 캠퍼스 응원 구호로 감동 피날레","Close with a rare-book tale and a spirited cheer"),35,L("박수갈채가 터졌다! 걸어 다니는 관악 백과사전의 위엄!","Thunderous applause! True walking Gwanak encyclopedia!")]
    },
    [
      P("tg_enc","🚩",L("걸어 다니는 관악 백과","Walking Gwanak Encyclopedia"),L("탐험 +25% 및 말솜씨 +25%, 시프트 보상 증가","Explore +25% & talk +25%, higher shift payout"),{k_explore:0.25,k_talk:0.25},"pay"),
      P("tg_flw","🗺️",L("완벽 투어 동선가","Flawless Route Maestro"),L("이동속도 +22% 및 사교 +20%, 타이밍 구역 확대","Speed +22% & social +20%, wider timing zone"),{spd:0.22,k_social:0.2},"zone")
    ]
  ),
  tutor:D(
    L("중앙도서관과 정문 앞 스터디카페","Central Library & Study Cafe"),
    L("시험 직전 맞춤형 과외 특강","Pre-Exam Custom Tutoring Clinic"),
    L("핵심 개념 빨간 펜 원포인트","Red-Pen Core-Concept Pinpoint"),
    L("기말고사 일주일 전, 담당 학생이 함수 단원에서 완전히 자신감을 잃고 '저 이거 원래 못 해요'라며 펜을 놓았다.","One week before finals, your student loses confidence in functions and sets down their pen."),
    [
      [L("어려운 공식 대신 그림 한 장과 일상 비유로 눈높이 설명","Drop jargon and sketch one vivid everyday diagram"),35,L("'헐, 이렇게 쉬운 거였어요?!' 학생 얼굴에 불이 켜졌다!","'Wait, it was that simple?!' Their whole face lit up!")],
      [L("가장 쉬운 1번 문제부터 스스로 풀게 해 작은 성공 경험","Start with a gentle warm-up win to rebuild confidence"),31,L("세 문제를 연달아 스스로 풀어내며 미소가 돌아왔다.","Solved three in a row solo and smiled brightly.")],
      [L("실수 패턴 3가지만 모은 맞춤형 한 장 치트시트 제작","Craft a custom 1-page mistake-buster cheat sheet"),28,L("'이것만 보면 안 틀리겠어요!' 학생이 소중히 파일에 넣었다.","'With this I won't slip!' tucked carefully into their folder.")]
    ],
    {
      q:L("수업 종료 10분 전, 학생이 응용 심화 문제 하나에 도전해 보고 싶다고 한다!","With 10 minutes left, the student wants to try a tough bonus problem!"),
      safe:[L("핵심 힌트 두 개만 적어 주고 집에서 천천히 풀도록 격려","Leave two clear hints for confident solo practice"),22,L("스스로 해낼 힘을 길러 준 훌륭한 스승의 한 수였다.","Nurtured true independent thinking.")],
      bold:[L("함께 단계별 사고 과정을 그려 현장에서 완주 성공","Map out the reasoning steps together to crack it live"),35,L("학생이 환호하며 하이파이브! 학부모님 칭찬 문자가 날아왔다!","High-five celebration! A glowing thank-you text arrived!")]
    },
    [
      P("tt_red","✏️",L("A4 한 장 요약 장인","One-Page Summary Master"),L("공부 +24% 및 알바 수입 +15%, 시프트 보상 증가","Study +24% & gig pay +15%, higher shift payout"),{study:0.24,gig:0.15},"pay"),
      P("tt_aha","💡",L("아하! 설명의 마법","Aha!-Moment Explainer"),L("경험치 +4% 및 말솜씨 +22%, 타이밍 구역 확대","XP +4% & talk +22%, wider timing zone"),{xp:0.04,k_talk:0.22},"zone")
    ]
  ),
  reporter:D(
    L("학생회관 편집국과 취재 현장","Student Center Newsroom & Field"),
    L("관악당 특집 기사 마감 데스크","Gwanak Board Feature Deadline"),
    L("팩트 체크 3중 교차 검증","Triple Fact-Check Verification"),
    L("기사 마감 40분 전, 익명 제보로 솔깃한 캠퍼스 소문이 들어왔다. 클릭 수는 확실하지만 아직 사실 확인이 안 됐다.","40 minutes to deadline, an exciting anonymous campus rumor arrives—clickable, but unverified."),
    [
      [L("발로 뛰어 현장 관계자 두 곳을 직접 교차 확인","Run out and cross-verify with two on-site sources"),35,L("소문의 진실을 정확히 밝혀내 품격 있는 단독 기사를 썼다!","Uncovered the real story and nailed a principled scoop!")],
      [L("확인되지 않은 소문은 과감히 빼고 팩트 기반 해설 기사로 전환","Drop the rumor and pivot to a solid fact-checked explainer"),31,L("'역시 관악당 기사는 믿고 읽어요!' 신뢰 댓글이 이어졌다.","'Always trustworthy reporting!' Readers praised the integrity.")],
      [L("제보자 동의를 받아 추가 자료를 요청하고 정정 원칙 고수","Request corroboration with consent and uphold ethics"),28,L("탄탄한 취재 윤리로 편집국 동료들의 존경을 얻었다.","Earned the newsroom's deep respect for solid ethics.")]
    ],
    {
      q:L("마감 5분 전, 기사를 빛낼 헤드라인을 최종 선택해야 한다!","5 minutes to press: pick the final headline!"),
      safe:[L("핵심 사실을 담백하고 또렷하게 담은 정석 제목","Choose a crisp, clear, fact-first headline"),22,L("깔끔한 편집으로 관악당 메인에 당당히 실렸다.","Published cleanly on the Gwanak Board front page.")],
      bold:[L("현장 인터뷰의 가장 따뜻한 한 문장을 뽑아 공감 제목 완성","Pull the warmest quote from the interview as the lead"),35,L("공감과 스크랩이 쏟아졌다! 올해의 캠퍼스 기자상 후보!","Saves and cheers poured in! Campus Journalist of the Year!")]
    },
    [
      P("rp_fct","🔍",L("철벽 팩트 체커","Ironclad Fact-Checker"),L("공부 +20% 및 행운 +5%, 타이밍 구역 확대","Study +20% & luck +5%, wider timing zone"),{study:0.2,luck:0.05},"zone"),
      P("rp_scp","📰",L("관악 단독 특종가","Gwanak Exclusive Scribe"),L("이동속도 +20% 및 탐험 +24%, 피날레 보정","Speed +20% & explore +24%, finale clutch"),{spd:0.2,k_explore:0.24},"clutch")
    ]
  ),
  cheer:D(
    L("버들골 무대와 정문 광장","Budeulgol Stage & Main Gate"),
    L("시험 주간 정문 응원 대작전","Exam-Week Main Gate Cheer Rally"),
    L("북소리 응원 동작 칼군무","Drum-Beat Synced Cheer Move"),
    L("기말고사 아침 정문 앞, 잔뜩 긴장한 학생들의 발걸음이 무겁다. 게다가 가랑비까지 내려 분위기가 가라앉아 있다.","Finals morning at the Main Gate: students walk heavy-footed beneath a cool drizzle."),
    [
      [L("우비를 입고 더 활기찬 북소리와 밝은 응원 구호 선창","Don ponchos and lead vibrant drums and cheers"),35,L("긴장했던 학생들이 웃으며 손을 흔들고 힘차게 올라갔다!","Tense students smiled, waved back, and strode up energized!")],
      [L("지나가는 학생 한 명 한 명 눈 맞추며 하이파이브 응원","Make eye contact and share high-fives down the walkway"),31,L("'와 기운 얻고 가요!' 정문이 웃음꽃으로 환해졌다.","'Instant energy boost!' Laughter lit up the Main Gate.")],
      [L("응원가 후렴을 쉬운 박수 리듬으로 바꿔 모두가 참여","Turn the chorus into an easy clap-along rhythm"),28,L("등교하던 교수님과 기사님까지 박자에 맞춰 미소 지었다.","Even professors and shuttle drivers tapped along smiling.")]
    ],
    {
      q:L("응원 열기가 절정에 올라 버들골에서 깜짝 앙코르 요청이 들어왔다!","Energy peaks and a surprise encore is called for at Budeulgol!"),
      safe:[L("목소리를 아끼며 따뜻한 물 한 모금과 함께 깔끔 마무리","Protect your voice with warm water and bow cleanly"),22,L("지치지 않는 에너지로 내일 응원도 거뜬하다.","Saved energy cleanly for tomorrow's rally.")],
      bold:[L("관중과 하나 되는 대형 파도타기 + 관악 함성 피날레","Launch a giant crowd wave and Gwanak Roar finale"),35,L("캠퍼스 전체에 승리의 전율이 울려 퍼졌다! 관악의 심장!","A thrill of unity echoed campus-wide! Heart of Gwanak!")]
    },
    [
      P("ch_wav","📯",L("관악 함성의 지휘자","Conductor of the Roar"),L("파티 +8% 및 사교 +25%, 피날레 보정","Party +8% & social +25%, finale clutch"),{party:0.08,k_social:0.25},"clutch"),
      P("ch_vit","🔥",L("지치지 않는 응원 체력","Tireless Rally Stamina"),L("체력 절약 +16% 및 전투 +22%, 타이밍 구역 확대","Stamina save +16% & battle +22%, wider timing zone"),{sta:0.16,k_battle:0.22},"zone")
    ]
  ),
  lostfound:D(
    L("학생회관 분실물 센터와 중앙도서관","Student Center Lost & Found"),
    L("검은 우산 30개 주인 찾기 추리전","Mystery of the 30 Black Umbrellas"),
    L("장부 고유 특징 매칭 체크","Ledger Clue-Match Verification"),
    L("비 온 다음 날 분실물 선반에 똑같이 생긴 검은 우산 30개와 이름 없는 무선 이어폰 케이스가 한꺼번에 들어왔다.","After a rainy day, 30 identical black umbrellas and an unlabeled earbud case flood the counter."),
    [
      [L("손잡이 스티커와 습득 장소/시간별로 정밀 태그 분류","Tag every handle sticker, spot, and timestamp precisely"),35,L("세 시간 만에 우산 12개가 진짜 주인 품으로 돌아갔다!","Twelve umbrellas reunited with owners in three hours!")],
      [L("이어폰 케이스 특징을 공지해 소유자만 아는 퀴즈로 검증","Verify the earbud owner with a subtle detail check"),31,L("사흘째 찾던 주인이 감격하며 고개를 깊이 숙였다.","The relieved owner bowed deeply after a 3-day search.")],
      [L("중앙도서관과 학관 습득물 통합 목차를 실시간 공유","Sync a live unified index with the Central Library"),28,L("학생들이 두 번 발걸음하지 않고 단번에 물건을 찾았다.","Students found items on the very first visit.")]
    ],
    {
      q:L("선반 구석에서 졸업생이 두고 간 듯한 낡은 만년필 케이스가 나왔다!","In a shelf corner sits an old fountain-pen case likely left by an alum!"),
      safe:[L("전용 보관함에 안전 등록하고 장기 보관 공지 게시","Log carefully in the archive locker and post notice"),22,L("언제든 주인이 돌아오면 꺼내 줄 수 있게 지켜냈다.","Kept safe until the day its owner returns.")],
      bold:[L("케이스 안쪽 작은 이니셜과 동문회 안내를 연결해 주인 추적","Trace the tiny engraved initials via the alumni desk"),35,L("10년 전 선물 받은 추억의 만년필이 주인을 찾았다! 기적의 눈썰미!","A treasured 10-year keepsake found its owner! Miraculous eye!")]
    },
    [
      P("lf_eye","🔎",L("관악 명탐정 눈썰미","Gwanak Detective Eye"),L("아이템 운 +28% 및 행운 +5%, 타이밍 구역 확대","Item luck +28% & luck +5%, wider timing zone"),{i_luck:0.28,luck:0.05},"zone"),
      P("lf_led","🧳",L("완벽 보관 장부","Flawless Custody Ledger"),L("일 경험치 +22% 및 탐험 +20%, 시프트 보상 증가","Work XP +22% & explore +20%, higher shift payout"),{k_work:0.22,k_explore:0.2},"pay")
    ]
  ),
  busker:D(
    L("자하연 앞과 버들골 노을 무대","Jahayeon & Budeulgol Sunset"),
    L("버들골 노을 라이브 어쿠스틱 공연","Budeulgol Sunset Acoustic Set"),
    L("마지막 코드 여운 스트럼","Final-Chord Resonance Strum"),
    L("버들골 노을 라이브 도중, 기타 1번 줄이 살짝 풀렸고 앞줄 관객들이 신청곡을 조심스레 외치고 있다.","Mid-set at Budeulgol sunset, your high E string slips slightly flat while the front row calls a request."),
    [
      [L("재치 있는 토크로 분위기를 잇고 5초 만에 귀로 정밀 튜닝","Keep banter warm while tuning by ear in 5 seconds"),35,L("맑게 울린 첫 코드에 관객들 박수가 쏟아졌다!","Applause erupted on the crystal-clear first chord!")],
      [L("신청곡 후렴을 어쿠스틱 즉흥 편곡으로 깜짝 선물","Gift an acoustic unplugged twist of their request"),31,L("돗자리에 앉은 모두가 휴대폰 불빛을 흔들며 떼창했다!","Phone lights swayed across the lawn in a warm sing-along!")],
      [L("바람 소리를 리듬 삼아 잔잔한 자작곡 연주곡으로 전환","Blend the evening breeze into a gentle instrumental"),28,L("노을빛과 어우러진 선율에 모두가 숨을 죽여 들었다.","The sunset melody held the entire lawn spellbound.")]
    ],
    {
      q:L("마지막 곡이 끝나자 관객석에서 '앙코르!' 외침이 울려 퍼진다!","As the final chord fades, 'Encore!' echoes across the grass!"),
      safe:[L("소음 배려 시간을 지켜 따뜻한 어쿠스틱 짧은 곡으로 마무리","Respect quiet hours with a short, warm acoustic bow"),22,L("매너까지 빛난 관악 최고의 버스커로 박수받았다.","Applauded for both music and campus courtesy.")],
      bold:[L("지나가던 연주 친구와 즉석 듀엣 앙코르 합주 성사","Invite a passing musician for an impromptu duet encore"),35,L("버들골 전설의 노을 라이브! 기타 케이스에 응원 쪽지가 가득!","Legendary sunset live! Encouragement notes filled the case!")]
    },
    [
      P("bk_str","🎸",L("노을의 어쿠스틱 장인","Sunset Acoustic Artisan"),L("사교 +24% 및 말솜씨 +22%, 타이밍 구역 확대","Social +24% & talk +22%, wider timing zone"),{k_social:0.24,k_talk:0.22},"zone"),
      P("bk_enc","🎶",L("떼창 앙코르 메이커","Encore Sing-Along Star"),L("알바 수입 +18% 및 파티 +6%, 시프트 보상 증가","Gig pay +18% & party +6%, higher shift payout"),{gig:0.18,party:0.06},"pay")
    ]
  ),
  yaksuman:D(
    L("약수정 쉼터와 관악산 약수터","Yaksujeong Spring & Shelter"),
    L("새벽 약수정 물길과 쉼터 정돈","Dawn Spring-Water & Shelter Care"),
    L("물바가지 한 방울도 안 흘리기","Zero-Spill Spring Dipper Pour"),
    L("새벽 6시 약수정 쉼터, 맑은 약수가 시원하게 흐르지만 줄이 길고 어르신 한 분이 무거운 물통을 들고 서 계신다.","6 AM at Yaksujeong: sweet spring water flows, the line is long, and an elder carries a heavy jug."),
    [
      [L("내 차례를 먼저 양보하고 물통을 쉼터 입구까지 들어 드리기","Yield your turn and carry the jug to the shelter path"),35,L("'아이고 고마워라, 산에서 제일 귀한 인심이네!' 웃음이 퍼졌다.","'How kind, finest heart on the mountain!' Smiles spread.")],
      [L("약수 수로에 낀 낙엽을 깔끔히 치워 물줄기를 시원하게 정리","Clear leaves from the spout so spring water flows briskly"),31,L("물줄기가 굵어지자 대기 줄이 금세 줄어들었다!","A stronger stream cleared the waiting line in no time!")],
      [L("줄 선 등산객들과 허리 돌리기 아침 체조를 함께 시작","Lead gentle morning waist-twists with everyone in line"),28,L("기다리는 시간마저 신나는 건강 모임이 됐다.","Even waiting in line became a lively wellness club.")]
    ],
    {
      q:L("숨 고르는 대학생 등산객이 '할아버지, 정상까지 얼마나 남았어요?' 묻는다.","A breathless student hiker asks: 'Grandpa, how far to the summit?'"),
      safe:[L("'천천히 가, 산은 안 도망가' 따뜻한 덕담과 시원한 약수 한 모금","Offer cool spring water and 'Go slow, the hill won't run'"),22,L("학생이 힘을 얻어 환하게 웃으며 다시 올랐다.","The student beamed with fresh strength and climbed on.")],
      bold:[L("40년 산행 노하우인 무릎 안 아픈 지그재그 보법 전수","Teach your 40-year knee-saving zigzag ridge stride"),35,L("'와 다리가 진짜 안 아파요!' 관악산 산신령급 제자가 늘었다!","'My legs don't ache at all!' Another mountain pupil gained!")]
    },
    [
      P("ys_dip","🫖",L("달콤한 약수 한 바가지","Sweet Spring-Water Dipper"),L("체력 절약 +18% 및 식사 +24%, 타이밍 구역 확대","Stamina save +18% & food +24%, wider timing zone"),{sta:0.18,food:0.24},"zone"),
      P("ys_eld","🏔️",L("관악산 40년 터줏대감","40-Year Mountain Elder"),L("오르막 +35% 및 행운 +4%, 피날레 보정","Uphill +35% & luck +4%, finale clutch"),{slope:0.35,luck:0.04},"clutch")
    ]
  ),
  president:D(
    L("행정관과 관악 캠퍼스 전역","Admin Bldg & Whole Campus"),
    L("관악 캠퍼스 열린 타운홀과 현장 순방","Open Campus Town Hall & Tour"),
    L("학생 대표 의견 경청과 결단","Town Hall Consensus Balance"),
    L("개강 첫 주, 학생식당 아침밥 개선과 셔틀 증차, 동아리방 보수 세 가지 현안이 한꺼번에 책상 위에 올라왔다.","Opening week: 1,000-won breakfast, extra shuttles, and club-room repairs all land on your desk together."),
    [
      [L("직접 학생회관과 정문 현장을 돌며 학생 목소리부터 청취","Walk Student Center and Main Gate to hear students live"),35,L("현장 체감도가 가장 높은 순으로 명쾌한 해결책이 나왔다!","Firsthand listening revealed the sharpest action plan!")],
      [L("교직원, 학생대표, 교수진이 함께 앉는 30분 신속 협의체 소집","Convene a 30-min roundtable of students, staff, and faculty"),31,L("부서 벽이 허물어지며 세 안건 모두 착수 일정이 확정됐다.","Silos melted and all three projects locked in start dates.")],
      [L("학생식당에서 천 원 아침밥을 같이 먹으며 즉석 간담회 개최","Share a 1,000-won breakfast with students as an open chat"),28,L("소탈한 소통에 캠퍼스 게시판이 훈훈한 응원으로 채워졌다.","Down-to-earth warmth filled campus boards with cheers.")]
    ],
    {
      q:L("타운홀이 끝나고 정문 '샤' 앞에서 새내기들이 기념 셀카를 요청한다!","After the town hall, freshmen ask for a selfie by the Main Gate!"),
      safe:[L("환한 미소로 덕담을 건네며 정중하게 함께 촬영","Share warm wishes and pose with a bright smile"),22,L("관악의 새 학기가 희망차게 열렸다.","Gwanak's new semester opened on a bright note.")],
      bold:[L("새내기들과 함께 '천 원 아침밥 파이팅!' 외치며 캠퍼스 대통합 선언","Lead a joyful campus unity cheer with the freshmen"),35,L("관악 캠퍼스 전체가 한마음으로 박수쳤다! 진정한 리더십!","The entire campus applauded in unity! True leadership!")]
    },
    [
      P("pr_uni","🏛️",L("관악 대통합 리더십","Gwanak Unity Leadership"),L("모든 경험치 +5% 및 파티 +8%, 시프트 보상 증가","All XP +5% & party +8%, higher shift payout"),{xp:0.05,party:0.08},"pay"),
      P("pr_vis","✨",L("현장 소통의 통찰","Firsthand Campus Insight"),L("사교 +25% 및 공부 +20%, 피날레 보정","Social +25% & study +20%, finale clutch"),{k_social:0.25,k_study:0.2},"clutch")
    ]
  )
};
API.DEPTH=DEPTH;

/* ───────── 10대 교차 커리어 시너지 (2/3 기본 공명, 3/3 완전 공명 + 칭호) ───────── */
const SYNERGIES=[
  {id:"syn_acad",i:"🎓",n:L("학문의 삼각편대","Academic Triangle"),
   roles:["student","grad","prof"],col:"#6cc8ff",
   title:L("관악 학문의 대통합","Grand Scholar of Gwanak"),
   d:L("공부 +22%, 논문 +20%, 경험치 +4%","Study +22%, Paper +20%, XP +4%"),
   b:{study:0.22,paper:0.2,xp:0.04}},
  {id:"syn_cat",i:"🐱",n:L("관악 냥이 수호단","Gwanak Cat Guardians"),
   roles:["cat","butler","catphoto"],col:"#ffb74d",
   title:L("관악 냥이 왕국 수호자","Guardian of the Cat Kingdom"),
   d:L("행운 +5%, 아이템 운 +25%, 사교 +20%","Luck +5%, Item Luck +25%, Social +20%"),
   b:{luck:0.05,i_luck:0.25,k_social:0.2}},
  {id:"syn_mtn",i:"⛰️",n:L("관악산 산신령회","Gwanaksan Ridge Circle"),
   roles:["hiker","monk","yaksuman"],col:"#8ce99a",
   title:L("관악산 능선의 수호자","Keeper of Gwanaksan Ridge"),
   d:L("오르막 +40%, 체력 절약 +18%, 탐험 +20%","Uphill +40%, Stamina Save +18%, Explore +20%"),
   b:{slope:0.4,sta:0.18,k_explore:0.2}},
  {id:"syn_mob",i:"🚀",n:L("관악 스피드 기동대","Gwanak Mobility Squad"),
   roles:["driver","rider","guard"],col:"#ffd166",
   title:L("관악 기동대의 에이스","Ace of Gwanak Mobility"),
   d:L("이동속도 +28%, 오르막 +22%, 알바 수입 +15%","Speed +28%, Uphill +22%, Gig Pay +15%"),
   b:{spd:0.28,slope:0.22,gig:0.15}},
  {id:"syn_food",i:"🍱",n:L("학관 미식 드림팀","Student Center Gourmet Team"),
   roles:["cook","menuchef","clubpres"],col:"#ff8a65",
   title:L("천 원의 미식 총사령관","Commander of 1,000-Won Gourmet"),
   d:L("식사 효과 +30%, 체력 절약 +15%, 사교 +22%","Food +30%, Stamina Save +15%, Social +22%"),
   b:{food:0.3,sta:0.15,k_social:0.22}},
  {id:"syn_med",i:"🎬",n:L("캠퍼스 미디어국","Campus Media Bureau"),
   roles:["reporter","creator","tourguide"],col:"#f06595",
   title:L("관악 스토리텔러","Master Storyteller of Gwanak"),
   d:L("말솜씨 +28%, 탐험 +25%, 행운 +4%","Talk +28%, Explore +25%, Luck +4%"),
   b:{k_talk:0.28,k_explore:0.25,luck:0.04}},
  {id:"syn_art",i:"🎶",n:L("버들골 예술단","Budeulgol Arts Troupe"),
   roles:["busker","cheer","stargazer"],col:"#b197fc",
   title:L("버들골 밤하늘의 예술가","Artist of Budeulgol Night"),
   d:L("파티 +8%, 사교 +25%, 전투 +20%","Party +8%, Social +25%, Battle +20%"),
   b:{party:0.08,k_social:0.25,k_battle:0.2}},
  {id:"syn_lib",i:"📚",n:L("중앙도서관 지식회","Central Library Scholars"),
   roles:["librarian","gosi","tutor"],col:"#74c0fc",
   title:L("지혜의 서가 마스터","Master of the Wisdom Stacks"),
   d:L("공부 +28%, 경험치 +5%, 말솜씨 +18%","Study +28%, XP +5%, Talk +18%"),
   b:{study:0.28,xp:0.05,k_talk:0.18}},
  {id:"syn_adm",i:"🏛️",n:L("캠퍼스 수호 행정단","Campus Operations Corps"),
   roles:["staff","lostfound","rotc"],col:"#63e6be",
   title:L("관악 운영의 기둥","Pillar of Campus Operations"),
   d:L("일 경험치 +28%, 아이템 운 +22%, 전투 +18%","Work XP +28%, Item Luck +22%, Battle +18%"),
   b:{k_work:0.28,i_luck:0.22,k_battle:0.18}},
  {id:"syn_nat",i:"🦆",n:L("관악 자연 동화단","Gwanak Nature Fellowship"),
   roles:["duck","squirrel","gardener"],col:"#a9e34b",
   title:L("자하연과 숲의 친구","Friend of Pond and Forest"),
   d:L("행운 +6%, 탐험 +25%, 이동속도 +18%","Luck +6%, Explore +25%, Speed +18%"),
   b:{luck:0.06,k_explore:0.25,spd:0.18}}
];
API.SYNERGIES=SYNERGIES;

/* ───────── 도우미 ───────── */
function curRole(){return T(()=>K.R().started?K.R().role:null,null);}
function roleMeta(r){
  const a=T(()=>window.RPG&&RPG.ROLES&&RPG.ROLES[r],null)||T(()=>window.JobsExt&&JobsExt.ROLES&&JobsExt.ROLES[r],null);
  return {name:a?tr(a.name):r,icon:a?a.icon:"🪪",color:a?a.color:"#ffd166"};
}
function getRoleState(r){
  r=r||curRole();if(!r)return {mxp:0,shifts:0,sRanks:0,perk:null,plv:{}};
  const st=S();
  if(!st.roles[r])st.roles[r]={mxp:0,shifts:0,sRanks:0,perk:null,plv:{}};
  const rs=st.roles[r];
  if(!rs.plv)rs.plv={};
  return rs;
}
API.getRoleState=getRoleState;

function hasRoleInWallet(r){
  if(curRole()===r)return true;
  if(T(()=>!!window.RPGX._ids.J.wallet[r],false))return true;
  const rs=S().roles[r];
  return !!(rs&&rs.shifts>0);
}

function synergyStatus(syn){
  let n=0;
  for(const r of syn.roles)if(hasRoleInWallet(r))n++;
  return {have:n,total:syn.roles.length,tier:n>=3?2:n>=2?1:0};
}

function activePerkOf(r){
  const d=DEPTH[r];if(!d)return null;
  const rs=getRoleState(r);
  if(!rs.perk)return null;
  const p=d.perks.find(x=>x.id===rs.perk);
  const lv=(rs.plv&&rs.plv[rs.perk])||0;
  return p&&lv>0?{perk:p,lv}:null;
}
API.activePerkOf=activePerkOf;

function getMasteryStats(){
  const st=S();
  const keys=Object.keys(DEPTH);
  let played=0,artisans=0,masters=0,perks=0,syns=0;
  for(const k of keys){
    const rs=st.roles[k];
    if(rs&&rs.shifts>0)played++;
    if(rs&&rs.mxp>=120)artisans++;
    if(rs&&rs.mxp>=250)masters++;
    if(rs&&rs.plv)for(const v of Object.values(rs.plv))if(v>0)perks++;
  }
  for(const syn of SYNERGIES)if(synergyStatus(syn).tier>=1)syns++;
  return {
    played,total:keys.length,artisans,masters,perks,totalPerks:keys.length*2,
    syns,totalSyns:SYNERGIES.length,shifts:st.shifts||0,sRanks:st.sRanks||0,
    pts:st.pts||0,bestStreak:st.bestStreak||0
  };
}
API.getMasteryStats=getMasteryStats;

/* ───────── 3D 파동 링 연출 (메시 1개 재사용) ───────── */
let ring=null,ringRaf=0,ringT0=0;
function pulseRing(hex){
  const G=K.G();if(!G||!G.scene||!window.THREE||!G.P||document.hidden)return;
  try{
    if(!ring){
      ring=new THREE.Mesh(
        new THREE.RingGeometry(0.65,1.15,36),
        new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.85,depthWrite:false,side:THREE.DoubleSide})
      );
      ring.rotation.x=-Math.PI/2;ring.renderOrder=7;G.scene.add(ring);
    }
    ring.material.color.set(hex||"#ffd166");ring.visible=true;ringT0=performance.now();
    const step=t=>{
      ringRaf=0;
      if(!ring||!ring.visible||!G||!G.P||document.hidden){if(ring)ring.visible=false;return;}
      const dt=(t-ringT0)/1000;if(dt>1.15){ring.visible=false;return;}
      const sc=0.9+dt*4.1;
      ring.position.set(G.P.x,T(()=>G.hAt(G.P.x,G.P.z),0)+0.1,G.P.z);
      ring.scale.set(sc,sc,sc);ring.material.opacity=0.85*(1-dt/1.15);
      ringRaf=requestAnimationFrame(step);
    };
    if(!ringRaf)ringRaf=requestAnimationFrame(step);
  }catch(_){}
}

/* ───────── CSS ───────── */
function css(){
  if($("jd-css"))return;
  const s=document.createElement("style");s.id="jd-css";
  s.textContent=`
.jd-box{padding:10px 12px;border-radius:11px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);margin:7px 0}
.jd-hd{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.jd-badge{display:inline-block;padding:2px 8px;border-radius:10px;font-size:11.5px;font-weight:700;background:rgba(255,209,102,.18);color:#ffd166;border:1px solid rgba(255,209,102,.38)}
.jd-bar{height:8px;border-radius:4px;background:rgba(255,255,255,.14);overflow:hidden;margin:6px 0 3px}
.jd-bar i{display:block;height:100%;background:linear-gradient(90deg,#52b788,#ffd166);transition:width .25s}
.jd-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:8px 0}
@media (max-width:540px){.jd-grid{grid-template-columns:1fr}}
.jd-perk{padding:9px 10px;border-radius:10px;border:1.5px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04)}
.jd-perk.on{border-color:#ffd166;background:rgba(255,209,102,.1)}
.jd-opt{display:block;width:100%;text-align:left;padding:9px 11px;margin:6px 0;border-radius:10px;border:1.5px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:inherit;font:inherit;cursor:pointer}
.jd-opt:hover{border-color:#ffd166;background:rgba(255,209,102,.14)}
.jd-cvw{text-align:center;margin:10px 0}
#jdTimCv{max-width:100%;border-radius:10px;border:1.5px solid rgba(255,255,255,.24);background:#121926;cursor:pointer;display:block;margin:0 auto}
.jd-syn{padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);margin:6px 0}
.jd-syn.t1{border-color:#52b788}.jd-syn.t2{border-color:#ffd166;background:rgba(255,209,102,.08)}
.jd-dos{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:6px;margin:8px 0;max-height:330px;overflow-y:auto}
.jd-dc{padding:7px 8px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.03);font-size:12px}
.jd-dc.cur{border-color:#ffd166;background:rgba(255,209,102,.1)}`;
  document.head.appendChild(s);
}

/* ───────── 특성 선택 / 강화 / 집중 오라 발동 ───────── */
function pickPerk(r,perkId){
  r=r||curRole();if(!r||!DEPTH[r])return false;
  const p=DEPTH[r].perks.find(x=>x.id===perkId);if(!p)return false;
  const rs=getRoleState(r),st=S();
  const lv=rs.plv[perkId]||0;
  if(lv===0){
    if((st.pts||0)<1){K.toast(L("숙련 포인트가 1점 필요해요 (현장 시프트로 획득)","Need 1 Mastery Point (earn from Field Shifts)"));return false;}
    st.pts--;rs.plv[perkId]=1;
  }
  rs.perk=perkId;ST.save();
  K.snd("badge");
  K.toast(`${p.i} ${L("{s} 특성 활성화! (Lv.{#})","{s} perk activated! (Lv.{#})",tr(p.n),rs.plv[perkId])}`);
  return true;
}
API.pickPerk=pickPerk;

function upgradePerk(r,perkId){
  r=r||curRole();if(!r||!DEPTH[r])return false;
  const p=DEPTH[r].perks.find(x=>x.id===perkId);if(!p)return false;
  const rs=getRoleState(r),st=S();
  const lv=rs.plv[perkId]||0;
  if(lv>=3){K.toast(L("이미 최고 레벨(Lv.3)이에요","Already at max level (Lv.3)"));return false;}
  if((st.pts||0)<1){K.toast(L("숙련 포인트가 모자라요 (현장 시프트로 획득)","Not enough Mastery Points (earn from Field Shifts)"));return false;}
  st.pts--;rs.plv[perkId]=lv+1;rs.perk=perkId;ST.save();
  K.snd("levelup");
  K.toast(`✨ ${p.i} ${tr(p.n)} Lv.${rs.plv[perkId]}!`);
  return true;
}
API.upgradePerk=upgradePerk;

function activateFocus(r){
  r=r||curRole();if(!r||!DEPTH[r])return false;
  const ap=activePerkOf(r);
  if(!ap){K.toast(L("먼저 직업 전문화 특성을 선택해 주세요","Select a specialization perk first"));return false;}
  const {perk,lv}=ap;
  const dur=300+lv*120;
  if(window.Skills&&Skills.addBuff)T(()=>Skills.addBuff("jobdepth:"+r,perk.b,dur,lv,perk.i,tr(perk.n)));
  pulseRing(roleMeta(r).color);
  K.snd("badge");
  K.toast(`${perk.i} ${L("{s} Lv.{#} 집중 오라 발동! ({#}분 지속)","{s} Lv.{#} Focus Aura active! ({#} min)",tr(perk.n),lv,Math.round(dur/60))}`);
  return true;
}
API.activateFocus=activateFocus;

function activateSynergy(synId){
  const syn=SYNERGIES.find(x=>x.id===synId);if(!syn)return false;
  const st=synergyStatus(syn);
  if(st.tier<1){K.toast(L("구성 신분 중 최소 2종을 지갑에 모아야 발동할 수 있어요","Unlock at least 2 of the 3 roles in your wallet first"));return false;}
  const lv=st.tier>=2?3:1;
  const dur=600;
  if(window.Skills&&Skills.addBuff)T(()=>Skills.addBuff("jobsyn:"+syn.id,syn.b,dur,lv,syn.i,tr(syn.n)));
  pulseRing(syn.col);
  K.snd("levelup");
  if(st.tier>=2&&!S().synTitles[syn.id]){
    S().synTitles[syn.id]=1;ST.save();
    T(()=>window.RPGX&&RPGX._story&&RPGX._story.giveTitle(tr(syn.title)));
  }
  K.toast(`${syn.i} ${L("{s} 시너지 오라 발동! (10분 지속, {#}단계 공명)","{s} Synergy Aura active! (10 min, Tier {#})",tr(syn.n),st.tier)}`);
  return true;
}
API.activateSynergy=activateSynergy;

/* ───────── 38개 신분 본업 현장 좌표 (현장 출근 보너스 +10점, +15% 보상) ───────── */
const HOME_SPOT={
  student:"62",grad:"301",prof:"301",staff:"60",hiker:"yaksu",rider:"gate",guard:"gate",
  duck:"jaha",driver:"gate",cat:"jaha",cook:"63",exchange:"63",gosi:"62",alum:"gate",
  visitor:"gate",resident:"budle",pungsu:"301",monk:"jaun",pastor:"63",rotc:"66",
  butler:"jaha",librarian:"62",squirrel:"yaksu",creator:"jaha",clicker:"62",clubpres:"63",
  gardener:"jaha",catphoto:"jaha",stargazer:"46",menuchef:"63",tourguide:"gate",tutor:"62",
  reporter:"63",cheer:"budle",lostfound:"63",busker:"jaha",yaksuman:"yaksu",president:"60"
};
API.HOME_SPOT=HOME_SPOT;

function workCoord(r){
  const G=K.G();if(!G)return null;
  const k=HOME_SPOT[r];if(!k)return null;
  if(k==="gate")return G.GATE?[G.GATE[0],G.GATE[1]]:null;
  if(k==="jaha"){const p=T(()=>G.JAHA&&G.JAHA.p,null);return p&&p.length?[p.reduce((a,q)=>a+q[0],0)/p.length,p.reduce((a,q)=>a+q[1],0)/p.length]:[76,144];}
  if(k==="budle"){const p=T(()=>G.BUDLE&&G.BUDLE.p,null);return p&&p.length?[p.reduce((a,q)=>a+q[0],0)/p.length,p.reduce((a,q)=>a+q[1],0)/p.length]:[-210,120];}
  if(k==="yaksu")return T(()=>{const p=G.poiBy&&G.poiBy(/^약수정$/);return p?[p.c[0],p.c[1]]:[-342,1446];},[-342,1446]);
  if(k==="jaun")return T(()=>{const p=G.poiBy&&G.poiBy(/^자운암$/);return p?[p.c[0],p.c[1]]:[278,1452];},[278,1452]);
  const b=T(()=>G.BYDONG&&(G.BYDONG.get(k)||G.BYDONG.get(+k)),null);
  if(b){const d=b.door!=null&&G.NODES&&G.NODES[b.door];return d?[d[0],d[1]]:(b.c?[b.c[0],b.c[1]]:null);}
  return null;
}

function atWork(r){
  const G=K.G();if(!G||!G.P)return false;
  const k=HOME_SPOT[r];if(!k)return false;
  if(G.P.inside&&String(G.P.inside.dong||"")===k)return true;
  const pt=workCoord(r);
  return !!(pt&&Math.hypot(G.P.x-pt[0],G.P.z-pt[1])<42);
}
API.atWork=atWork;

/* ───────── 5단계 커리어 마스터리 마일스톤 트로피 ───────── */
const MILESTONES=[
  {id:"m_shift3",xp:60,pay:5000,pts:1,title:null,
   n:L("첫 현장 베테랑 (시프트 3회)","First Field Veteran (3 Shifts)"),
   ok:ms=>ms.shifts>=3},
  {id:"m_srank3",xp:90,pay:8000,pts:1,title:L("관악 프로페셔널","Gwanak Professional"),
   n:L("S등급의 품격 (S등급 3회)","S-Rank Excellence (3 S-Ranks)"),
   ok:ms=>ms.sRanks>=3},
  {id:"m_roles3",xp:120,pay:12000,pts:2,title:L("관악 멀티 커리어","Gwanak Multi-Career"),
   n:L("다재다능 멀티 커리어 (3개 신분 시프트)","Multi-Career (Shifts in 3 Roles)"),
   ok:ms=>ms.played>=3},
  {id:"m_artisan1",xp:150,pay:15000,pts:2,title:L("관악 본업 장인","Gwanak Trade Artisan"),
   n:L("첫 장인 등극 (아무 신분 장인 달성)","First Artisan (Reach Artisan in 1 Role)"),
   ok:ms=>ms.artisans>=1},
  {id:"m_roles10",xp:250,pay:30000,pts:3,title:L("관악의 백만 직업인","Master of Ten Trades"),
   n:L("열 가지 인생 (10개 신분 시프트)","Ten Walks of Life (Shifts in 10 Roles)"),
   ok:ms=>ms.played>=10}
];
API.MILESTONES=MILESTONES;

function claimMilestone(id){
  const m=MILESTONES.find(x=>x.id===id);if(!m)return false;
  const st=S();if(!st.claimed)st.claimed={};
  const ms=getMasteryStats();
  if(st.claimed[id]||!m.ok(ms))return false;
  st.claimed[id]=1;
  st.pts=(st.pts||0)+m.pts;
  ST.save();
  const got=K.grant("jobdepth","mile_"+id,{xp:m.xp,money:m.pay,rep:2,why:m.n});
  if(m.title)T(()=>window.RPGX&&RPGX._story&&RPGX._story.giveTitle(tr(m.title)));
  pulseRing("#ffd166");
  K.snd("levelup");
  K.toast(`🏆 ${tr(m.n)} (+${m.pts}pt, ${K.gotTxt(got)})`);
  return true;
}
API.claimMilestone=claimMilestone;

/* ───────── 6대 관악 커리어 연쇄 캠페인 (3직업 시프트 완수 + 기숙사 기념품) ───────── */
const CAMPAIGNS=[
  {id:"camp_academic",i:"🎓",col:"#60a5fa",roles:["student","grad","prof"],
   n:L("관악 학문의 사다리","Ladder of Gwanak Scholarship"),
   d:L("학부생, 대학원생, 교수 세 신분으로 각각 현장 시프트 1회 이상 완수","Complete 1+ Field Shift each as Student, Grad Student & Professor"),
   xp:140,pay:16000,pts:2,title:L("관악 학문 삼대장","Gwanak Scholarly Trio"),dorm:"study_board"},
  {id:"camp_mountain",i:"⛰️",col:"#34d399",roles:["hiker","monk","yaksuman"],
   n:L("관악산 능선 수호대","Gwanaksan Ridge Guardians"),
   d:L("등산객, 스님, 약수터 어르신 세 신분으로 각각 현장 시프트 1회 이상 완수","Complete 1+ Field Shift each as Hiker, Monk & Spring Elder"),
   xp:130,pay:14000,pts:2,title:L("관악산 산바람 지기","Gwanaksan Ridge Keeper"),dorm:"k_leaf"},
  {id:"camp_media",i:"🎥",col:"#f472b6",roles:["reporter","creator","tourguide"],
   n:L("관악 캠퍼스 방송국","Gwanak Campus Broadcast Crew"),
   d:L("기자, 크리에이터, 투어 가이드 세 신분으로 각각 현장 시프트 1회 이상 완수","Complete 1+ Field Shift each as Reporter, Creator & Tour Guide"),
   xp:130,pay:15000,pts:2,title:L("관악 온에어 프로듀서","Gwanak On-Air Producer"),dorm:"retro_radio"},
  {id:"camp_jaha",i:"🦆",col:"#fbbf24",roles:["duck","cat","butler"],
   n:L("자하연 동물 교감단","Jahayeon Animal Harmony"),
   d:L("오리, 고양이, 고양이 집사 세 신분으로 각각 현장 시프트 1회 이상 완수","Complete 1+ Field Shift each as Duck, Cat & Cat Butler"),
   xp:125,pay:13000,pts:2,title:L("자하연 동물 교감왕","Jahayeon Friend of All"),dorm:"k_petal"},
  {id:"camp_dining",i:"🍱",col:"#fb923c",roles:["cook","menuchef","rider"],
   n:L("학생회관 따뜻한 한 끼","Warm Meals of Gwanak"),
   d:L("조리원, 메뉴 셰프, 배달 라이더 세 신분으로 각각 현장 시프트 1회 이상 완수","Complete 1+ Field Shift each as Cook, Menu Chef & Rider"),
   xp:130,pay:15000,pts:2,title:L("관악 미식 원정대장","Gwanak Culinary Captain"),dorm:"k_snack"},
  {id:"camp_culture",i:"🎼",col:"#a78bfa",roles:["busker","stargazer","librarian"],
   n:L("관악 낭만 문화단","Gwanak Romance & Culture Guild"),
   d:L("버스커, 별지기, 사서 세 신분으로 각각 현장 시프트 1회 이상 완수","Complete 1+ Field Shift each as Busker, Stargazer & Librarian"),
   xp:135,pay:15000,pts:2,title:L("관악 낭만 큐레이터","Gwanak Culture Curator"),dorm:"retro_poster"}
];
API.CAMPAIGNS=CAMPAIGNS;

function campaignStatus(c){
  const st=S();
  let done=0;
  for(const rk of c.roles){
    const rs=st.roles&&st.roles[rk];
    if(rs&&rs.shifts>=1)done++;
  }
  const claimed=!!(st.campDone&&st.campDone[c.id]);
  return {done,total:c.roles.length,ready:done>=c.roles.length&&!claimed,claimed};
}

function claimCampaign(id){
  const c=CAMPAIGNS.find(x=>x.id===id);if(!c)return false;
  const st=S();if(!st.campDone)st.campDone={};
  const cs=campaignStatus(c);
  if(!cs.ready)return false;
  st.campDone[id]=1;
  st.pts=(st.pts||0)+c.pts;
  ST.save();
  const got=K.grant("jobdepth","camp_"+id,{xp:c.xp,money:c.pay,rep:3,why:c.n});
  if(c.title)T(()=>window.RPGX&&RPGX._story&&RPGX._story.giveTitle(tr(c.title)));
  if(c.dorm&&window.DormRoom&&DormRoom.give&&!DormRoom.has(c.dorm)){
    T(()=>DormRoom.give(c.dorm,tr(c.n)));
  }
  pulseRing(c.col);
  K.snd("levelup");
  K.toast(`🗺️ ${tr(c.n)} ${L("완수! (+{#}pt, {s})","Cleared! (+{#}pt, {s})",c.pts,K.gotTxt(got))}`);
  return true;
}
API.claimCampaign=claimCampaign;

/* ───────── 1일 1회 선배 노하우 원포인트 특강 (멘토 부스트) ───────── */
function mentorBoost(r){
  r=r||curRole();if(!r||!DEPTH[r])return false;
  const st=S(),d=K.day();
  if((st.shifts||0)<1){
    K.toast(L("먼저 현장 시프트를 1회 완수하면 선배 특강이 열립니다!","Complete 1 Field Shift first to unlock Senior Mentor Boost!"));
    return false;
  }
  if(st.mentorDay===d){
    K.toast(L("오늘의 선배 노하우 특강은 이미 수강했어요","Already took today's Senior Mentor Boost"));
    return false;
  }
  const rs=getRoleState(r),ms=getMasteryStats();
  st.mentorDay=d;
  rs.mxp=(rs.mxp||0)+25;
  ST.save();
  T(()=>{const P=K.G().P;const mx=T(()=>window.Vitals.stMax,100)||100;P.st=Math.min(mx,(P.st||0)+20);});
  const bonus=Math.min(0.35,0.14+ms.played*0.02);
  if(window.Skills&&Skills.addBuff){
    T(()=>Skills.addBuff("jobdepth:mentor",{k_work:bonus,k_study:bonus,xp:0.04,spd:0.12},900,1,"🎓",L("선배 노하우 특강 오라","Senior Mentor Aura")));
  }
  pulseRing("#60a5fa");
  K.snd("levelup");
  K.toast(`🎓 ${L("선배 노하우 특강 수강! 직업 숙련 +25, 체력 +20, 15분 성장 오라!","Senior Mentor Boost! Mastery +25, ST +20, 15m Growth Aura!")}`);
  return true;
}
API.mentorBoost=mentorBoost;

/* ───────── Peak/JobSpecs 1~3차 전직 연동 ───────── */
function peakInfo(r){
  const PK=window.Peak;
  if(!PK||!PK.Z)return {stage:0,name:"",tracks:[]};
  const sid=PK.Z.spec&&PK.Z.spec[r];
  const spList=(PK.SPECS&&PK.SPECS[r])||[];
  const jx=PK.JOBX||{};
  const tracks=spList.map(s=>{
    const x=jx[s.id]||{};
    return [s.n,x.n2,x.n3].filter(Boolean).map(tr).join(" -> ");
  });
  if(!sid)return {stage:0,name:"",tracks};
  const sp=spList.find(s=>s.id===sid);
  const x=jx[sid]||{};
  const s3=!!(PK.Z.adv3&&PK.Z.adv3[r]);
  const s2=!!(PK.Z.adv&&PK.Z.adv[r]);
  const stage=s3?3:s2?2:1;
  const name=tr((s3&&x.n3)||(s2&&x.n2)||(sp&&sp.n)||sid);
  return {stage,name,tracks};
}
API.peakInfo=peakInfo;

/* ───────── 3라운드 본업 현장 시프트 (인터랙티브 미니게임) ───────── */
let timRaf=0,timUnkey=null;
function stopTiming(){
  if(timRaf){cancelAnimationFrame(timRaf);timRaf=0;}
  if(timUnkey){try{timUnkey();}catch(_){}timUnkey=null;}
}

function startShift(roleId,backFn){
  const r=roleId||curRole();if(!r||!DEPTH[r]){K.toast(L("먼저 신분을 시작해 주세요","Start an identity first"));return false;}
  stopTiming();css();
  const d=DEPTH[r],rm=roleMeta(r),ap=activePerkOf(r),onsite=atWork(r),pk=peakInfo(r);
  const advPts=pk.stage*5;
  const run={role:r,score:(onsite?10:0)+advPts,onsite,advStage:pk.stage,advName:pk.name,r1Note:"",hits:[],r2Score:0,r3Note:"",bold:false};
  renderR1();
  return true;

  function renderR1(){
    const optsHtml=d.opts.map((o,i)=>
      `<button type="button" class="jd-opt" data-o="${i}"><b>${i+1}. ${E(tr(o[0]))}</b></button>`
    ).join("");
    K.card(
      `${rm.icon} ${L("현장 시프트 1/3: {s}","Field Shift 1/3: {s}",tr(d.shift))}`,
      `${rm.name} | ${tr(d.place)}${onsite?" | 📍 "+tr(L("현장 출근 +10점","On-site +10")):""}${pk.stage?" | 🏔️ "+tr(L("{#}차 전직 +{#}점","Tier {#} +{#}",pk.stage,advPts)):""}${ap?" | "+ap.perk.i+" "+tr(ap.perk.n)+" Lv."+ap.lv:""}`,
      `<div class="jd-box">
        <div class="jd-hd"><span class="jd-badge">${E(L("Round 1: 현장 돌발 상황","Round 1: Field Dilemma"))}</span><small class="note">${E(onsite?L("📍 본업 현장 출근 보너스 적용 중 (+10점, +15% 보상)!","📍 On-site bonus active (+10 pts, +15% payout)!"):L("선택에 따라 현장 점수와 전개가 달라집니다","Your choice shapes score and outcome"))}</small></div>
        <p style="margin:8px 0 4px;line-height:1.55">${E(tr(d.dilemma))}</p>
      </div>
      <div>${optsHtml}</div>`
    );
    document.querySelectorAll("#cbody [data-o]").forEach(b=>b.onclick=()=>{
      const o=d.opts[+b.dataset.o];if(!o)return;
      run.score+=o[1];run.r1Note=tr(o[2]);
      K.snd("click");
      renderR2();
    });
    K.act(L("돌아가기","Back"),()=>{stopTiming();if(backFn)backFn();else openHub();});
  }

  function renderR2(){
    stopTiming();
    const zoneBonus=ap&&ap.perk.shiftFx==="zone"?ap.lv*0.032:0;
    const goodW=0.22+zoneBonus; // half-width of good zone (total 0.44+)
    const perfW=0.075+zoneBonus*0.55; // half-width of golden bullseye
    let pos=0.1,dir=1,speed=1.18,attempt=0,lastT=performance.now(),flash="",flashT=0,done=false;

    K.card(
      `${rm.icon} ${L("현장 시프트 2/3: {s}","Field Shift 2/3: {s}",tr(d.craft))}`,
      `${L("현재 점수 {#}점","Current score {#} pts",run.score)} | ${L("타이밍 3회 판정","3 Timing Strikes")}`,
      `<div class="jd-box">
        <p style="margin:0 0 6px;font-size:13px">${E(run.r1Note)}</p>
        <div class="jd-hd"><span class="jd-badge">${E(L("Round 2: 본업 숙련 타이밍","Round 2: Craft Timing"))}</span><small class="note">${E(L("황금 중앙 구간에서 클릭 또는 Space!","Click or press Space in the gold center!"))}</small></div>
      </div>
      <div class="jd-cvw">
        <canvas id="jdTimCv" width="360" height="86"></canvas>
        <div id="jdTimSt" class="note" style="margin-top:6px;font-weight:700">${E(L("시도 1 / 3 준비!","Attempt 1 / 3 Ready!"))}</div>
      </div>`
    );

    const cv=$("jdTimCv"),ctx=cv&&cv.getContext("2d");
    const stEl=$("jdTimSt");

    function strike(){
      if(done)return;
      const dist=Math.abs(pos-0.5);
      let pts=6,lbl=L("무난 (+6)","OK (+6)"),col="#8ecae6";
      if(dist<=perfW){pts=15;lbl=L("완벽! (+15)","PERFECT! (+15)");col="#ffd166";K.snd("badge");}
      else if(dist<=goodW){pts=10;lbl=L("숙련 (+10)","GOOD (+10)");col="#52b788";K.snd("click");}
      else K.snd("click");
      run.hits.push({pts,lbl});run.r2Score+=pts;run.score+=pts;
      flash=lbl;flashT=performance.now();
      attempt++;
      speed=1.18+attempt*0.24;
      if(stEl)stEl.textContent=attempt<3
        ?`${tr(lbl)} | ${tr(L("다음 시도 {#} / 3","Next attempt {#} / 3",attempt+1))}`
        :`${tr(lbl)} | ${tr(L("2라운드 합계 {#}점!","Round 2 total {#} pts!",run.r2Score))}`;
      if(attempt>=3){
        done=true;
        setTimeout(()=>{stopTiming();renderR3();},480);
      }
    }

    function draw(now){
      timRaf=0;
      if(!$("jdTimCv")){stopTiming();return;}
      const dt=document.hidden?0:Math.min(0.05,(now-lastT)/1000);
      lastT=now;
      if(!done){
        pos+=dir*speed*dt;
        if(pos>=0.97){pos=0.97;dir=-1;}
        else if(pos<=0.03){pos=0.03;dir=1;}
      }
      if(ctx){
        const W=cv.width,H=cv.height;
        ctx.clearRect(0,0,W,H);
        // Track bar
        const tx=18,ty=30,tw=W-36,th=26;
        ctx.fillStyle="#223044";ctx.fillRect(tx,ty,tw,th);
        // Good zone
        const gx=tx+(0.5-goodW)*tw,gw=goodW*2*tw;
        ctx.fillStyle="rgba(82,183,136,.42)";ctx.fillRect(gx,ty,gw,th);
        // Perfect zone
        const px=tx+(0.5-perfW)*tw,pw=perfW*2*tw;
        ctx.fillStyle="rgba(255,209,102,.78)";ctx.fillRect(px,ty,pw,th);
        // Border
        ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=1.5;ctx.strokeRect(tx,ty,tw,th);
        // Needle
        const nx=tx+pos*tw;
        ctx.fillStyle="#ffffff";ctx.fillRect(nx-3,ty-7,6,th+14);
        ctx.fillStyle="#ffd166";ctx.fillRect(nx-1.5,ty-4,3,th+8);
        // Attempt dots
        for(let i=0;i<3;i++){
          ctx.beginPath();ctx.arc(W/2+(i-1)*24,14,5,0,Math.PI*2);
          ctx.fillStyle=i<run.hits.length?(run.hits[i].pts>=15?"#ffd166":run.hits[i].pts>=10?"#52b788":"#8ecae6"):"rgba(255,255,255,.22)";
          ctx.fill();
        }
        // Flash label
        if(flash&&now-flashT<650){
          ctx.fillStyle="#fff";ctx.font="bold 13px sans-serif";ctx.textAlign="center";
          ctx.fillText(tr(flash),W/2,76);
        }
      }
      timRaf=requestAnimationFrame(draw);
    }
    if(cv)cv.onclick=strike;
    timUnkey=K.keys(e=>{if(e.code==="Space"||e.key===" "||e.key==="Enter"){strike();return true;}});
    timRaf=requestAnimationFrame(draw);

    K.act("🎯 "+L("지금 맞추기! (Space)","Lock Timing! (Space)"),strike,true);
    K.act(L("중단","Cancel"),()=>{stopTiming();if(backFn)backFn();else openHub();});
  }

  function renderR3(){
    const tw=d.twist;
    K.card(
      `${rm.icon} ${L("현장 시프트 3/3: 피날레","Field Shift 3/3: Finale")}`,
      `${L("누적 점수 {#}점","Current score {#} pts",run.score)} | ${L("2라운드 {#}/45점","Round 2 {#}/45 pts",run.r2Score)}`,
      `<div class="jd-box">
        <div class="jd-hd"><span class="jd-badge">${E(L("Round 3: 피날레 승부수","Round 3: Finale Choice"))}</span></div>
        <p style="margin:8px 0 4px;line-height:1.55">${E(tr(tw.q))}</p>
      </div>
      <button type="button" class="jd-opt" id="jdSafe">🛡️ <b>${E(tr(tw.safe[0]))}</b><br><small class="note">${E(L("안정적인 마무리 + 체력 회복 보너스","Steady finish + stamina recovery bonus"))}</small></button>
      <button type="button" class="jd-opt" id="jdBold">🔥 <b>${E(tr(tw.bold[0]))}</b><br><small class="note">${E(L("2라운드 숙련도와 특성을 살린 S등급 도전!","High-reward S-rank push powered by your craft!"))}</small></button>`
    );
    const sB=$("jdSafe"),bB=$("jdBold");
    if(sB)sB.onclick=()=>{run.bold=false;run.score+=tw.safe[1];run.r3Note=tr(tw.safe[2]);finishShift();};
    if(bB)bB.onclick=()=>{
      run.bold=true;
      const clutchBonus=ap&&ap.perk.shiftFx==="clutch"?ap.lv*5:0;
      const craftBonus=run.r2Score>=30?6:run.r2Score>=20?3:0;
      run.score+=tw.bold[1]+clutchBonus+craftBonus;
      run.r3Note=tr(tw.bold[2]);
      finishShift();
    };
    K.act(L("돌아가기","Back"),()=>{if(backFn)backFn();else openHub();});
  }

  function finishShift(){
    const st=S(),rs=getRoleState(r);
    const today=K.day();
    if(st.day!==today){st.day=today;st.dayShifts=0;}
    st.dayShifts++;st.shifts++;rs.shifts++;

    const grade=run.score>=100?"S":run.score>=80?"A":"B";
    if(grade==="S"){st.sRanks++;rs.sRanks++;st.streak++;if(st.streak>st.bestStreak)st.bestStreak=st.streak;}
    else if(grade==="A"){st.streak++;if(st.streak>st.bestStreak)st.bestStreak=st.streak;}
    else st.streak=0;

    const prevRank=rankOf(rs.mxp);
    const advMul=run.advStage>=3?1.25:run.advStage===2?1.16:run.advStage===1?1.08:1;
    const payMul=(ap&&ap.perk.shiftFx==="pay"?1+ap.lv*0.2:1)*(run.onsite?1.15:1)*advMul;
    const mxpGain=Math.round((grade==="S"?36:grade==="A"?26:18)*(1+Math.min(0.3,st.streak*0.05)));
    rs.mxp+=mxpGain;
    const newRank=rankOf(rs.mxp);

    let ptsGain=0,dormGift="";
    if(newRank.lv>prevRank.lv){
      ptsGain+=(newRank.lv-prevRank.lv);
      const giftMap={1:"k_knot",2:"poemframe",3:"k_light"};
      const gid=giftMap[newRank.lv];
      if(gid&&window.DormRoom&&DormRoom.give&&!DormRoom.has(gid)){
        T(()=>DormRoom.give(gid,tr(L("{s} 승급 기념","{s} Rank-Up Keepsake",tr(newRank.n)))));
        dormGift=tr(L("기숙사 승급 기념품 증정!","Dorm Rank-Up Keepsake gifted!"));
      }
    }
    if(st.shifts%2===0)ptsGain+=1;
    st.pts=(st.pts||0)+ptsGain;
    ST.save();

    // 게임 시간 25분 경과 + 보상 지급
    T(()=>K.G().skipMinutes(25));
    const baseXp=grade==="S"?52:grade==="A"?38:26;
    const baseMoney=grade==="S"?9500:grade==="A"?6500:4000;
    const baseRep=grade==="S"?2:1;
    const got=K.grant("jobdepth","shift:"+r+":"+st.shifts,{
      xp:Math.round(baseXp*payMul),
      money:Math.round(baseMoney*payMul),
      rep:baseRep,
      why:L("직업 현장 시프트","Job Field Shift")
    });
    if(!run.bold||(ap&&ap.perk.shiftFx==="clutch")){
      T(()=>{const P=K.G().P;const mx=T(()=>window.Vitals.stMax,100)||100;P.st=Math.min(mx,(P.st||0)+(run.bold?10:16));});
    }
    if(window.JobQuests&&JobQuests.jxAdd)T(()=>JobQuests.jxAdd(r,mxpGain));

    pulseRing(grade==="S"?"#ffd166":grade==="A"?"#52b788":"#6cc8ff");
    K.snd(grade==="S"||newRank.lv>prevRank.lv?"levelup":"badge");

    const nextR=RANKS[Math.min(RANKS.length-1,newRank.lv+1)];
    const pct=newRank.lv>=RANKS.length-1?100:Math.min(100,Math.round((rs.mxp-newRank.xp)/(nextR.xp-newRank.xp)*100));

    K.card(
      `${rm.icon} ${L("현장 시프트 완료 — 등급 {s}!","Field Shift Complete — Rank {s}!",grade)}`,
      `${rm.name} | ${L("총점 {#}점","Total {#} pts",run.score)} | ${L("연속 호조 {#}회","Streak {#}",st.streak)}`,
      `<div class="jd-box">
        <p style="margin:0 0 8px;line-height:1.55">${E(run.r3Note)}</p>
        <div class="jd-hd">
          <b>${E(tr(newRank.n))} ${newRank.star}</b>
          <span class="jd-badge">${E(L("직업 숙련 +{#} (총 {#})","Mastery +{#} (Total {#})",mxpGain,rs.mxp))}</span>
        </div>
        <div class="jd-bar"><i style="width:${pct}%"></i></div>
        ${newRank.lv>prevRank.lv?`<p style="margin:4px 0;color:#ffd166;font-weight:700">🎉 ${E(L("숙련 등급 승급! {s} 달성!","Mastery Rank Up! Reached {s}!",tr(newRank.n)))}${dormGift?" | 📦 "+E(dormGift):""}</p>`:""}
        <p class="note" style="margin:6px 0 0">🎁 ${E(K.gotTxt(got))}${run.onsite?` | 📍 ${E(L("현장 보너스 +15%","On-site +15%"))}`:""}${run.advStage?` | 🏔️ ${E(L("{#}차 전직 +{s}%","Tier {#} +{s}%",run.advStage,Math.round((advMul-1)*100)))}`:""}${ptsGain?` | 🌟 ${E(L("특성 포인트 +{#} (보유 {#})","Perk Pts +{#} (Owned {#})",ptsGain,st.pts))}`:""}</p>
      </div>`
    );
    K.act("🔄 "+L("한 번 더 시프트","Run Another Shift"),()=>startShift(r,backFn),true);
    K.act("💼 "+L("직업 심화 허브","Job Depth Hub"),()=>openHub(r));
    K.act(L("닫기","Close"),()=>K.G().closeCard());
  }
}
API.startShift=startShift;

/* ───────── 직업 심화 메인 허브 ───────── */
let dosFilter="all";
function openHub(roleId,tab){
  const r=roleId||curRole();if(!r||!DEPTH[r]){K.toast(L("먼저 신분을 시작해 주세요","Start an identity first"));return;}
  stopTiming();css();
  tab=tab||"overview";
  const d=DEPTH[r],rm=roleMeta(r),rs=getRoleState(r),st=S();
  if(!st.claimed)st.claimed={};
  if(!st.campDone)st.campDone={};
  const rk=rankOf(rs.mxp);
  const nextR=RANKS[Math.min(RANKS.length-1,rk.lv+1)];
  const pct=rk.lv>=RANKS.length-1?100:Math.min(100,Math.round((rs.mxp-rk.xp)/(nextR.xp-rk.xp)*100));
  const ap=activePerkOf(r);
  const ms=getMasteryStats();
  const onsite=atWork(r);
  const claimableM=MILESTONES.filter(m=>m.ok(ms)&&!st.claimed[m.id]);
  const campDoneN=CAMPAIGNS.filter(c=>st.campDone[c.id]).length;
  const campReadyN=CAMPAIGNS.filter(c=>campaignStatus(c).ready).length;
  const mentorReady=(st.shifts||0)>=1&&st.mentorDay!==K.day();

  let body=`<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px">
    <button type="button" class="${tab==="overview"?"pri":""}" data-tab="overview">${E(L("💼 내 직업 & 특성","💼 My Job & Perks"))}</button>
    <button type="button" class="${tab==="campaigns"?"pri":""}" data-tab="campaigns">${E(L("🗺️ 커리어 캠페인 ({#}/6)","🗺️ Campaigns ({#}/6)",campDoneN))}${campReadyN?` 🎁${campReadyN}`:""}</button>
    <button type="button" class="${tab==="synergy"?"pri":""}" data-tab="synergy">${E(L("🔗 교차 시너지 ({#}/{#})","🔗 Synergies ({#}/{#})",ms.syns,ms.totalSyns))}</button>
    <button type="button" class="${tab==="dossier"?"pri":""}" data-tab="dossier">${E(L("🪪 38직업 도감 ({#}/38)","🪪 38-Job Codex ({#}/38)",ms.played))}</button>
  </div>`;

  if(tab==="overview"){
    const perksHtml=d.perks.map(p=>{
      const lv=rs.plv[p.id]||0,isOn=rs.perk===p.id&&lv>0;
      const fxTag=p.shiftFx==="zone"?L("시프트 타이밍 확대","Wider Shift Timing"):p.shiftFx==="pay"?L("시프트 보상 증가","Higher Shift Payout"):L("피날레 승부수 강화","Stronger Finale Clutch");
      return `<div class="jd-perk ${isOn?"on":""}">
        <div class="jd-hd"><b>${p.i} ${E(tr(p.n))}</b><span class="jd-badge">${lv>0?"Lv."+lv+"/3":L("미해금","Locked")}</span></div>
        <p class="note" style="margin:5px 0">${E(tr(p.d))}</p>
        <small style="color:#ffd166">✨ ${E(fxTag)}</small>
        <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap">
          ${lv===0?`<button type="button" class="pri" data-pk="${p.id}">${E(L("해금 & 장착 (1 pt)","Unlock & Equip (1 pt)"))}</button>`
            :`${!isOn?`<button type="button" class="pri" data-pk="${p.id}">${E(L("장착","Equip"))}</button>`:`<span class="note">✅ ${E(L("장착 중","Equipped"))}</span>`}
              ${lv<3?`<button type="button" data-up="${p.id}">${E(L("강화 Lv.{#} (1 pt)","Upgrade Lv.{#} (1 pt)",lv+1))}</button>`:`<span class="note">👑 MAX</span>`}`}
        </div>
      </div>`;
    }).join("");

    const mySyn=SYNERGIES.find(sy=>sy.roles.includes(r));
    const synTip=mySyn?(()=>{
      const ss=synergyStatus(mySyn);
      const partners=mySyn.roles.filter(x=>x!==r).map(x=>`${hasRoleInWallet(x)?"✅":"⬜"} ${roleMeta(x).icon} ${E(roleMeta(x).name)}`).join("  ");
      return `<div class="jd-box" style="border-color:${ss.tier>=1?"#52b788":"rgba(255,255,255,.15)"}">
        <div class="jd-hd"><b>🔗 ${E(L("이 신분의 연계 시너지: {s}","Linked Synergy: {s}",tr(mySyn.n)))}</b><span class="jd-badge">${ss.have}/3</span></div>
        <small class="note">${E(L("짝꿍 신분","Partner roles"))}: ${partners}</small>
      </div>`;
    })():"";

    const mileHtml=claimableM.length?`<div class="jd-box" style="border-color:#ffd166;background:rgba(255,209,102,.1)">
      <b>🏆 ${E(L("달성한 커리어 마일스톤 ({#}건)!", "Career Milestones Ready ({#})!",claimableM.length))}</b>
      <div style="margin-top:5px;display:flex;gap:6px;flex-wrap:wrap">
        ${claimableM.map(m=>`<button type="button" class="pri" data-jm="${m.id}">🎁 ${E(tr(m.n))} (+${m.pts}pt)</button>`).join("")}
      </div>
    </div>`:"";

    const pk=peakInfo(r);
    const peakTip=pk.tracks.length?`<div class="jd-box" style="border-color:${pk.stage?"#ffd166":"rgba(255,255,255,.15)"}">
      <div class="jd-hd">
        <b>🏔️ ${pk.stage?E(L("현재 전직 ({#}차): {s}","Active Advancement (Tier {#}): {s}",pk.stage,pk.name)):E(L("이 신분의 1~3차 전직 트랙 (Lv.10/25/40)","1st-3rd Advancement Tracks (Lv.10/25/40)"))}</b>
        ${pk.stage?`<span class="jd-badge">+${pk.stage*5}pt / +${pk.stage>=3?25:pk.stage*8}%</span>`:""}
      </div>
      <small class="note">${pk.tracks.map(t=>"• "+E(t)).join("<br>")}</small>
    </div>`:"";

    body+=`${mileHtml}<div class="jd-box">
      <div class="jd-hd">
        <b>${rm.icon} ${E(rm.name)} — <span style="color:${rk.col}">${E(tr(rk.n))}</span> ${rk.star}</b>
        <span class="jd-badge">🌟 ${E(L("특성 포인트 {#}","Perk Pts {#}",st.pts||0))}</span>
      </div>
      <div class="jd-bar"><i style="width:${pct}%"></i></div>
      <small class="note">${E(L("숙련도 {#} EXP | 시프트 {#}회 (S등급 {#}회) | 현장: {s}","Mastery {#} EXP | Shifts {#} (S-Rank {#}) | Site: {s}",rs.mxp,rs.shifts,rs.sRanks,tr(d.place)))} ${onsite?` | <b style="color:#7ef29d">📍 ${E(L("현장 보너스 +15%","On-site +15%"))}</b>`:""}</small>
      <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="pri" id="jdGoShift">🎭 ${E(L("본업 현장 시프트 시작 ({s})","Start Field Shift ({s})",tr(d.shift)))}</button>
        ${ap?`<button type="button" id="jdFocus">✨ ${E(L("{s} 집중 오라 발동","Activate {s} Focus Aura",tr(ap.perk.n)))}</button>`:""}
        ${mentorReady?`<button type="button" id="jdMentor">🎓 ${E(L("오늘의 선배 특강 (+25 숙련, 15분 오라)","Daily Mentor Boost (+25 Mastery, 15m Aura)"))}</button>`:""}
        ${!onsite?`<button type="button" id="jdWalk">🧭 ${E(L("본업 현장으로 이동 (+15%)","Walk to Workplace (+15%)"))}</button>`:""}
      </div>
    </div>
    <h4 style="margin:10px 0 4px">${E(L("🌟 직업 전문화 특성 (2갈래)","🌟 Job Specializations (2 Branches)"))}</h4>
    <div class="jd-grid">${perksHtml}</div>${peakTip}${synTip}`;
  }else if(tab==="campaigns"){
    body+=`<p class="note">${E(L("테마별 3개 직업에서 각각 현장 시프트를 1회 이상 완수하면 대량 경험치, 특성 +2pt, 영구 칭호와 기숙사 기념품 가구를 받아요!","Complete 1+ Field Shift in each of a campaign's 3 roles to claim big XP, +2 Perk Pts, a permanent title, and a Dorm Room keepsake!"))}</p>`;
    body+=CAMPAIGNS.map(c=>{
      const cs=campaignStatus(c);
      const tags=c.roles.map(rk2=>{
        const m=roleMeta(rk2),done=!!(st.roles[rk2]&&st.roles[rk2].shifts>=1);
        return `<span style="opacity:${done?1:0.55};margin-right:7px">${done?"✅":"⬜"} ${m.icon} ${E(m.name)}</span>`;
      }).join("");
      const canRunCur=c.roles.includes(r)&&!(st.roles[r]&&st.roles[r].shifts>=1);
      return `<div class="jd-syn ${cs.claimed?"t1":cs.ready?"t2":""}">
        <div class="jd-hd">
          <b>${c.i} ${E(tr(c.n))}</b>
          <span class="jd-badge">${cs.claimed?"✅ "+L("완수","Done"):`${cs.done}/${cs.total}`}</span>
        </div>
        <div style="font-size:12px;margin:4px 0">${tags}</div>
        <small class="note">${E(tr(c.d))}<br>🎁 +${c.xp} XP, +${c.pay.toLocaleString()}${E(L("원","w"))}, +${c.pts}pt | 🏆 ${E(tr(c.title))}</small>
        <div style="margin-top:5px;display:flex;gap:6px;flex-wrap:wrap">
          ${cs.ready?`<button type="button" class="pri" data-camp="${c.id}">🎁 ${E(L("캠페인 보상 수령!","Claim Campaign Reward!"))}</button>`:""}
          ${canRunCur?`<button type="button" data-cshift="${r}">🎭 ${E(L("현재 신분으로 시프트 시작","Run Shift with Current Role"))}</button>`:""}
        </div>
      </div>`;
    }).join("");
  }else if(tab==="synergy"){
    body+=`<p class="note">${E(L("지갑에 짝이 맞는 신분증을 2종 이상 모으면 교차 시너지 오라(10분)를 발동할 수 있고, 3종을 모두 모으면 강화 공명과 영구 칭호가 열립니다!","Collect 2+ matching roles in your ID Wallet to trigger a 10-min Synergy Aura; all 3 unlock enhanced resonance and a permanent title!"))}</p>`;
    body+=SYNERGIES.map(syn=>{
      const ss=synergyStatus(syn);
      const tags=syn.roles.map(rk2=>{
        const m=roleMeta(rk2),has=hasRoleInWallet(rk2);
        return `<span style="opacity:${has?1:0.45};margin-right:6px">${has?"✅":"⬜"} ${m.icon} ${E(m.name)}</span>`;
      }).join("");
      return `<div class="jd-syn ${ss.tier===2?"t2":ss.tier===1?"t1":""}">
        <div class="jd-hd">
          <b>${syn.i} ${E(tr(syn.n))}</b>
          <span class="jd-badge">${ss.have}/${ss.total} ${ss.tier===2?L("완전 공명","Full Resonance"):ss.tier===1?L("기본 공명","Basic Resonance"):L("미개방","Locked")}</span>
        </div>
        <div style="font-size:12px;margin:4px 0">${tags}</div>
        <small class="note">✨ ${E(tr(syn.d))} | 🏆 ${E(tr(syn.title))}</small>
        ${ss.tier>=1?`<div style="margin-top:5px"><button type="button" class="pri" data-syn="${syn.id}">⚡ ${E(L("시너지 오라 발동 (10분)","Activate Synergy Aura (10 min)"))}</button></div>`:""}
      </div>`;
    }).join("");
  }else{
    const mRows=MILESTONES.map(m=>{
      const done=!!st.claimed[m.id],can=m.ok(ms)&&!done;
      return `<div class="jd-syn ${done?"t1":can?"t2":""}">
        <div class="jd-hd"><b>${done?"✅ ":can?"🎁 ":"🔒 "}${E(tr(m.n))}</b><span class="jd-badge">+${m.pts}pt / ${m.pay.toLocaleString()}${E(L("원","w"))}</span></div>
        ${can?`<div style="margin-top:4px"><button type="button" class="pri" data-jm="${m.id}">${E(L("트로피 보상 받기","Claim Trophy"))}</button></div>`:""}
      </div>`;
    }).join("");
    const fBtns=[
      ["all",L("전체 (38)","All (38)")],
      ["done",L("수행 완료","Played")],
      ["todo",L("미도전","Unplayed")],
      ["artisan",L("장인 이상","Artisan+")]
    ].map(([k,l])=>`<button type="button" class="${dosFilter===k?"pri":""}" data-df="${k}" style="font-size:11.5px;padding:3px 8px">${E(l)}</button>`).join("");
    const dosKeys=Object.keys(DEPTH).filter(rk2=>{
      const s2=st.roles[rk2]||{mxp:0,shifts:0};
      if(dosFilter==="done")return s2.shifts>0;
      if(dosFilter==="todo")return !s2.shifts;
      if(dosFilter==="artisan")return s2.mxp>=120;
      return true;
    });
    body+=`<p class="note">${E(L("38개 전 신분의 현장 시프트 숙련 기록과 직업 명함입니다. 총 시프트 {#}회, S등급 {#}회, 최고 연승 {#}회.","Mastery dossier across all 38 identities. Total shifts: {#}, S-Ranks: {#}, Best streak: {#}.",ms.shifts,ms.sRanks,ms.bestStreak))}</p>
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin:4px 0 6px">${fBtns}</div>
    <div class="jd-dos">${dosKeys.map(rk2=>{
      const m=roleMeta(rk2),s2=st.roles[rk2]||{mxp:0,shifts:0,sRanks:0},r2=rankOf(s2.mxp),d2=DEPTH[rk2],pk2=peakInfo(rk2);
      const isCur=rk2===curRole();
      return `<div class="jd-dc ${isCur?"cur":""}" data-peek="${rk2}" style="cursor:pointer">
        <div><b>${m.icon} ${E(m.name)}</b>${pk2.stage?` <span class="jd-badge" style="padding:1px 5px;font-size:10px">🏔️${pk2.stage}</span>`:""}</div>
        <div style="color:${r2.col};font-weight:700">${E(tr(r2.n))} ${r2.star}</div>
        <small class="note">${E(L("시프트 {#}회 | S {#}회","Shifts {#} | S {#}",s2.shifts||0,s2.sRanks||0))}</small><br>
        <small class="note">📍 ${E(tr(d2.place))}</small>
      </div>`;
    }).join("")}</div>
    <h4 style="margin:8px 0 4px">${E(L("🏆 커리어 마일스톤 트로피 (5단계)","🏆 Career Mastery Trophies (5)"))}</h4>${mRows}`;
  }

  K.card(
    L("💼 관악 직업 심화 & 현장 시프트","💼 Gwanak Job Depth & Field Shifts"),
    `${rm.icon} ${rm.name} | ${L("숙련 직업 {#}/38","Mastered {#}/38",ms.played)} | ${L("특성 포인트 {#}","Perk Pts {#}",st.pts||0)}`,
    body
  );

  document.querySelectorAll("#cbody [data-tab]").forEach(b=>b.onclick=()=>openHub(r,b.dataset.tab));
  const gs=$("jdGoShift");if(gs)gs.onclick=()=>startShift(r,()=>openHub(r,"overview"));
  const fo=$("jdFocus");if(fo)fo.onclick=()=>activateFocus(r);
  const mt=$("jdMentor");if(mt)mt.onclick=()=>{if(mentorBoost(r))openHub(r,"overview");};
  const wk=$("jdWalk");if(wk)wk.onclick=()=>{
    const pt=workCoord(r);const G=K.G();
    if(pt&&G&&G.walkTo){G.closeCard();try{G.walkTo(pt[0],pt[1],null);}catch(_){}K.toast(L("🧭 {s} 현장으로 출근합니다! (+15% 현장 보너스)","🧭 Heading to {s} workplace! (+15% on-site bonus)",tr(d.place)));}
  };
  document.querySelectorAll("#cbody [data-pk]").forEach(b=>b.onclick=()=>{if(pickPerk(r,b.dataset.pk))openHub(r,"overview");});
  document.querySelectorAll("#cbody [data-up]").forEach(b=>b.onclick=()=>{if(upgradePerk(r,b.dataset.up))openHub(r,"overview");});
  document.querySelectorAll("#cbody [data-syn]").forEach(b=>b.onclick=()=>{activateSynergy(b.dataset.syn);openHub(r,"synergy");});
  document.querySelectorAll("#cbody [data-jm]").forEach(b=>b.onclick=()=>{if(claimMilestone(b.dataset.jm))openHub(r,tab);});
  document.querySelectorAll("#cbody [data-camp]").forEach(b=>b.onclick=()=>{if(claimCampaign(b.dataset.camp))openHub(r,"campaigns");});
  document.querySelectorAll("#cbody [data-cshift]").forEach(b=>b.onclick=()=>startShift(b.dataset.cshift,()=>openHub(r,"campaigns")));
  document.querySelectorAll("#cbody [data-df]").forEach(b=>b.onclick=()=>{dosFilter=b.dataset.df;openHub(r,"dossier");});
  document.querySelectorAll("#cbody [data-peek]").forEach(el=>el.onclick=()=>{
    const rk2=el.dataset.peek,d2=DEPTH[rk2],m2=roleMeta(rk2);
    if(!d2)return;
    K.toast(`${m2.icon} ${m2.name}: ${tr(d2.shift)} (${tr(d2.place)})`);
  });

  K.act("🎭 "+L("현장 시프트 바로 시작","Start Field Shift Now"),()=>startShift(r,()=>openHub(r,"overview")),true);
  if(window.Peak&&Peak.card)K.act("🏔️ "+L("1~3차 전직 수첩","1st-3rd Job Tracks"),()=>Peak.card());
  if(window.JobCoop&&JobCoop.openBoard)K.act("🤝 "+L("상생 의뢰판","Co-op Board"),()=>JobCoop.openBoard());
  if(window.JobsExt&&JobsExt.card)K.act("🪜 "+L("직업 단계","Job Stage"),()=>JobsExt.card());
  K.act(L("닫기","Close"),()=>K.G().closeCard());
}
API.openHub=openHub;

function openDossier(roleId){openHub(roleId||curRole(),"dossier");}
API.openDossier=openDossier;

/* ───────── 기존 직업 UI 고리 연결 (JobsExt.card, JobCoop, 현장 건물 카드) ───────── */
function hookJobUI(){
  if(window.JobsExt&&JobsExt.card&&!JobsExt.card._jd){
    const orig=JobsExt.card;
    JobsExt.card=function(){
      const res=orig.apply(this,arguments);
      try{
        const ca=$("cacts");
        if(ca&&!ca.querySelector("[data-jd-btn]")){
          const b=document.createElement("button");
          b.type="button";b.dataset.jdBtn="1";
          b.textContent="💼 "+tr(L("현장 시프트 & 특성","Field Shift & Perks"));
          b.onclick=()=>openHub();
          ca.prepend(b);
        }
      }catch(_){}
      return res;
    };
    JobsExt.card._jd=1;
  }
  if(window.JobCoop&&JobCoop.compass&&!JobCoop.compass._jd){
    const orig=JobCoop.compass;
    JobCoop.compass=function(){
      const res=orig.apply(this,arguments);
      try{
        const ca=$("cacts");
        if(ca&&!ca.querySelector("[data-jd-btn]")){
          const b=document.createElement("button");
          b.type="button";b.dataset.jdBtn="1";
          b.textContent="💼 "+tr(L("본업 현장 시프트","Field Shift"));
          b.onclick=()=>openHub();
          ca.insertBefore(b,ca.lastChild||null);
        }
      }catch(_){}
      return res;
    };
    JobCoop.compass._jd=1;
  }
  const X=K.X();
  if(X&&!X._jobdepth){
    X._jobdepth=1;
    const bb=X.bcard;
    X.bcard=(b,...a)=>{
      const res=bb?bb(b,...a):undefined;
      try{
        const r=curRole();
        if(r&&b&&String(b.dong||"")===HOME_SPOT[r]){
          K.act("💼 "+L("현장 시프트 출근 (+15% 보너스)","Start On-site Shift (+15%)"),()=>startShift(r,()=>K.G().renderBuildingCard(b)));
        }
      }catch(_){}
      return res;
    };
  }
}

/* ───────── 초기화 ───────── */
K.ready(()=>{
  K.entry("jobdepth",{
    icon:"💼",
    label:L("직업 심화 & 현장 시프트","Job Depth & Field Shifts"),
    sub:L("38직업 현장 챌린지, 전문 특성, 커리어 캠페인, 교차 시너지","38-role shifts, specializations, campaigns & synergies"),
    fn:()=>openHub(),
    badge:()=>{
      const st=S(),ms=getMasteryStats();
      const mc=MILESTONES.filter(m=>m.ok(ms)&&!(st.claimed&&st.claimed[m.id])).length+CAMPAIGNS.filter(c=>campaignStatus(c).ready).length;
      if(mc>0)return `🏆${mc}`;
      return (st.pts||0)>0?L("특성 {#}pt","{#}pt",st.pts):"";
    }
  });
  hookJobUI();
  setTimeout(hookJobUI,2500);
  API.ready=true;
});
})();
