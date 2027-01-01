/* 재미있는 칭호 (titles.js) — window.Titles
   사용자 "그리고 재미있는 칭호도 만들고".
   - 서울대, 캠퍼스 밈과 실제 행동으로 얻는 칭호 95개(숨은 칭호 18개 포함). 등급 5단계(흔함, 보통, 드묾, 희귀, 전설) + 숨은 칭호, 등급마다 색.
   - 행동 세기(카운터): 다른 모듈을 고치지 않고 지켜본다.
       ① 이미 있는 값 읽기: 학식 끼니(R.cnt.meals), 공부 분, 고양이 도감, 들른 건물, 만난 사람, 레벨, 돈, 학점, 전설, 배지, 제작, 드랍, 채집, 몬스터 승, 쓰러짐 등
       ② 1초마다 살피기: 걸은 거리, 걸어서 오른 높이, 버들골에서 가만히, 자하연 곁, 도서관 안, 정문 앞, 빗속 걷기, 새벽 3시, 아침 6시, 멍 때리기,
          셔틀 타기, 셔틀 놓치기(정류장 30m 안에서 서 있는데 셔틀이 떠남), 탈것, 밤 산책, 접속한 날
       ③ 카드 선택과 알림 글: G.cardOpen/G.act/G.toast를 감싸 카드 제목과 고른 버튼에서 낱말(조별과제, 지각, 돕기, 고양이, 오리, 청설모, 커피, 데자와, 시험, 축제, 사진, 수강신청)을 센다.
   - 칭호는 기존 칭호 목록(RPGX._story.S.titles, 이름 문자열)에 넣는다. 그래서 머리 위 칭호, 함께하기 프로필(서버 title 필드 20자), 자랑 카드에 그대로 실린다.
   - 머리 위 표시: 이름표 위나 아래(칭호 고르기의 칭호 자리, 다른 사람에게는 look.acc 압축값으로 전달)에 등급 색 테두리 칭호 패를 따로 단다.
     칭호 패는 이름표 스프라이트의 자식이라 이름표와 함께 보이고 숨는다. 글자 텍스처는 칭호마다 하나를 함께 쓴다.
   - 칭호 고르기 화면: 등급 필터, 얻은 것/못 얻은 것/숨은 칭호/특별 칭호, 찾기, 진행 막대, 보상 꾸미기. 기존 '칭호' 버튼과 RPGX._more.titleCard를 이 화면으로 바꾼다.
   - 획득 연출: 등급 색 배너(빛 줄기), 희귀 이상은 반짝이 조각, 발밑에 퍼지는 빛 고리, 소리, 경험치(등급별). 한꺼번에 여러 개면 한 번에 모아 보여 준다.
   저장: localStorage "gwanak-titles-v1" {c:카운터, got:{id:시각}, ...} (gwanak* 이므로 함께하기 서버 저장에 실린다, 2KB 안쪽).
   API: window.Titles = {LIST, open(), close(), has(id), name(id), gradeOf(name), color(name), attach(sprite,title,pos,two), posOf(look), bump(key,n), value(key), retag(), S} */
(function(){
"use strict";
if(window.Titles)return;
const L=(k,e)=>{try{return window.I18N&&I18N.L?I18N.L(k,e):k;}catch(_){return k;}};
const tr=s=>{try{return window.I18N&&I18N.lang==="en"&&I18N.t?I18N.t(s):s;}catch(_){return s;}};
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const KEY="gwanak-titles-v1";
const AUTO=!!navigator.webdriver;
const isRecord=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
function titleState(o){
  const state={v:1,c:{},got:{},init:false,d3:{},d6:{},lastDate:"",tsw:0,...o};
  for(const key of ["c","got","d3","d6"])if(!isRecord(state[key]))state[key]={};
  return state;
}
let S=titleState();
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o?.v===1)S=titleState(o);}catch(_){}
let saveT=0;const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}},400);};

/* ───────── 등급 ───────── */
const GR={c:{n:L("흔함","Common"),col:"#c9d1d9",xp:10},u:{n:L("보통","Uncommon"),col:"#6fd36f",xp:20},r:{n:L("드묾","Rare"),col:"#4aa8ff",xp:40},
  e:{n:L("희귀","Epic"),col:"#c27bff",xp:80},l:{n:L("전설","Legendary"),col:"#ffb340",xp:150},s:{n:L("특별","Special"),col:"#f0b33a",xp:0}};
const HIDC="#ff7eb6";

/* ───────── 칭호 목록 ─────────
   [id, 이름, 등급, 카운터, 목표, 조건 설명, 숨김] */
const LIST=[
 // 학식
 ["meal5",L("천원의 단골","Thousand-Won Regular"),"c","meal",5,L("학식 5끼","Eat 5 cafeteria meals")],
 ["meal30",L("학식 감별사","Cafeteria Connoisseur"),"u","meal",30,L("학식 30끼","Eat 30 cafeteria meals")],
 ["meal100",L("학식 명예 영양사","Honorary Cafeteria Dietitian"),"e","meal",100,L("학식 100끼","Eat 100 cafeteria meals")],
 ["food10",L("메뉴판 정복자","Menu Conqueror"),"r","food",10,L("학식 메뉴 10가지","Try 10 different dishes")],
 // 셔틀
 ["busride20",L("셔틀 단골손님","Shuttle Regular"),"c","busride",20,L("셔틀 20번 타기","Ride the shuttle 20 times")],
 ["busride100",L("기사님과 눈인사하는 사이","On Nodding Terms with the Driver"),"r","busride",100,L("셔틀 100번 타기","Ride the shuttle 100 times")],
 ["busmiss",L("셔틀 놓친 자","The One Who Missed the Shuttle"),"u","busmiss",10,L("정류장 앞에서 셔틀 10번 놓치기","Miss the shuttle 10 times at the stop")],
 ["busmiss30",L("셔틀 뒤꽁무니 전문가","Shuttle Tail-Chaser"),"r","busmiss",30,L("셔틀 30번 놓치기","Miss the shuttle 30 times")],
 // 장소
 ["budlenap",L("버들골 낮잠왕","Napping King of Beodeulgol"),"u","budle",300,L("버들골에서 5분 가만히 쉬기","Rest still at Beodeulgol for 5 minutes")],
 ["budle30",L("버들골 잔디 지킴이","Keeper of the Beodeulgol Lawn"),"e","budle",1800,L("버들골에서 30분 쉬기","Rest at Beodeulgol for 30 minutes")],
 ["jahaduck",L("자하연 오리 친구","Friend of the Jahayeon Ducks"),"u","jaha",600,L("자하연 곁에서 10분","Spend 10 minutes by Jahayeon")],
 ["lib",L("도서관 붙박이","Library Fixture"),"u","lib",1800,L("도서관 안에서 30분","Spend 30 minutes inside the library")],
 ["lib2",L("중도 열람실 터줏대감","Reading Room Old-Timer"),"e","lib",7200,L("도서관 안에서 2시간","Spend 2 hours inside the library")],
 ["gate300",L("샤 앞 약속 장소","Meet-Me-at-the-Gate"),"u","gate",300,L("정문 앞에서 5분","Spend 5 minutes at the main gate")],
 ["lost",L("길치 탈출","No Longer Lost"),"u","bld",20,L("건물 20곳 들르기","Visit 20 buildings")],
 ["bld60",L("걸어다니는 캠퍼스 지도","Walking Campus Map"),"e","bld",60,L("건물 60곳 들르기","Visit 60 buildings")],
 // 산
 ["climb1",L("깔딱고개 정복자","Conqueror of the Gasping Hill"),"u","climb",300,L("걸어서 300m 오르기","Climb 300 m on foot")],
 ["climb2",L("관악산 등반가","Gwanaksan Climber"),"r","climb",1500,L("걸어서 1,500m 오르기","Climb 1,500 m on foot")],
 ["climb3",L("연주대 단골","Yeonjudae Regular"),"e","climb",5000,L("걸어서 5,000m 오르기","Climb 5,000 m on foot")],
 ["summit5",L("능선 위의 사람","Person on the Ridge"),"r","summit",5,L("능선 꼭대기 5번","Reach the ridge top 5 times")],
 ["alt250",L("구름 위 산책","Walk Above the Clouds"),"r","alt",250,L("해발 250m까지 오르기","Reach 250 m above sea level")],
 // 걷기, 움직임
 ["walk10",L("만보기","Pedometer"),"c","walk",10000,L("10km 걷기","Walk 10 km")],
 ["walk50",L("관악 순례자","Gwanak Pilgrim"),"r","walk",50000,L("50km 걷기","Walk 50 km")],
 ["walk200",L("두 발의 전설","Legend on Two Feet"),"l","walk",200000,L("200km 걷기","Walk 200 km")],
 ["vehicle",L("캠퍼스 라이더","Campus Rider"),"u","ride",600,L("탈것 10분 타기","Ride a vehicle for 10 minutes")],
 ["night",L("밤의 산책자","Night Walker"),"u","night",600,L("밤 0시부터 4시 사이 바깥에서 10분","Spend 10 minutes outside between midnight and 4 AM")],
 ["afk",L("멍 때리기 장인","Master of Spacing Out"),"u","idlemax",300,L("5분 동안 가만히 있기","Stay still for 5 minutes")],
 // 생활 리듬
 ["night3",L("새벽 3시의 공대생","3 AM Engineering Student"),"r","night3",3,L("새벽 3시에 깨어 있던 날 3번","Be awake at 3 AM on 3 days")],
 ["dawn",L("아침형 관악인","Early Bird of Gwanak"),"u","dawn",5,L("아침 6시에 깨어 있던 날 5번","Be awake at 6 AM on 5 days")],
 ["days7",L("개근상","Perfect Attendance"),"u","rdays",7,L("서로 다른 날 7일 접속","Play on 7 different days")],
 ["days30",L("관악 상주인구","Gwanak Resident"),"e","rdays",30,L("서로 다른 날 30일 접속","Play on 30 different days")],
 ["late",L("지각 마스터(?)","Master of Lateness(?)"),"u","late",5,L("지각 5번","Be late 5 times")],
 ["enroll",L("수강신청 광클러","Registration Click Maniac"),"u","enroll",3,L("수강신청 성공 3번","Win course registration 3 times")],
 ["exam",L("시험기간 생존자","Exam Week Survivor"),"u","exam",5,L("시험 관련 사건 5번 겪기","Get through 5 exam events")],
 ["study600",L("공부 기계","Study Machine"),"r","study",600,L("공부 600분","Study for 600 minutes")],
 ["attend30",L("출석 도장 장인","Attendance Stamp Pro"),"u","attend",30,L("수업 출석 30번","Attend class 30 times")],
 ["gpa42",L("과탑의 품격","Top of the Class"),"e","gpa",4.2,L("학점 4.2","Reach a 4.2 GPA")],
 // 음료, 음식
 ["dejawa",L("데자와 중독(?)","Dejawa Addict(?)"),"u","dejawa",10,L("데자와 10번","Dejawa 10 times")],
 ["coffee",L("카페인 수혈자","Caffeine Transfusee"),"u","coffee",15,L("커피 15번","Coffee 15 times")],
 // 사람
 ["kind",L("미담 제조기","Good Deed Factory"),"r","kind",20,L("남을 돕는 선택 20번","Choose to help others 20 times")],
 ["kind60",L("관악의 천사","Angel of Gwanak"),"e","kind",60,L("남을 돕는 선택 60번","Choose to help others 60 times")],
 ["team",L("조별과제 구원자","Group Project Savior"),"r","team",5,L("조별과제 사건 5번 해결","Resolve 5 group project events")],
 ["met50",L("관악 마당발","Gwanak Socialite"),"r","met",50,L("아는 사람 50명","Know 50 people")],
 ["guide20",L("길 안내 요정","Wayfinding Fairy"),"u","guide",20,L("길 안내 20번","Give directions 20 times")],
 ["rep100",L("인싸 중의 인싸","Social Butterfly Supreme"),"e","rep",100,L("인맥 100","Reach 100 reputation")],
 ["photo",L("인생샷 사냥꾼","Hunter of Perfect Shots"),"u","photo",10,L("사진 고르기 10번","Take photos 10 times")],
 ["fest",L("축제 죽돌이","Festival Regular"),"u","fest",3,L("축제 사건 3번","Join 3 festival events")],
 // 동물
 ["cat8",L("고양이 집사 1급","First-Class Cat Butler"),"r","cats",8,L("고양이 도감 8마리","Log 8 cats")],
 ["catplay",L("츄르 협상가","Treat Negotiator"),"u","catact",10,L("고양이와 10번 어울리기","Play with cats 10 times")],
 ["squirrel",L("관악산 다람쥐 친구","Gwanaksan Squirrel Pal"),"u","squirrel",3,L("청설모나 다람쥐와 3번 어울리기","Spend time with squirrels 3 times")],
 ["duck10",L("오리와 대화하는 자","One Who Talks to Ducks"),"r","duck",10,L("오리와 10번 어울리기","Spend time with ducks 10 times")],
 // 날씨
 ["rain",L("비 맞은 우산 수집가","Rain-Soaked Umbrella Collector"),"u","rainw",300,L("빗속을 5분 걷기","Walk in the rain for 5 minutes")],
 ["rain2",L("장마 전문가","Monsoon Expert"),"r","rainw",1800,L("빗속을 30분 걷기","Walk in the rain for 30 minutes")],
 // 성장
 ["lv30",L("고학번","Senior Year"),"u","lv",30,L("레벨 30","Reach level 30")],
 ["lv60",L("화석 학번","Fossil Class"),"e","lv",60,L("레벨 60","Reach level 60")],
 ["lv100",L("관악의 살아있는 역사","Living History of Gwanak"),"l","lv",100,L("레벨 100","Reach level 100")],
 ["rich",L("관악 재벌","Gwanak Tycoon"),"e","pay",1000000,L("관악페이 100만 원","Hold 1,000,000 won in Gwanak Pay")],
 ["legend10",L("전설 수집가","Legend Collector"),"r","legend",10,L("전설 10개 풀기","Solve 10 legends")],
 ["legend30",L("도시전설 박사","Doctor of Urban Legends"),"l","legend",30,L("전설 30개 풀기","Solve 30 legends")],
 ["badge30",L("배지 부자","Badge Hoarder"),"u","badge",30,L("배지 30개","Collect 30 badges")],
 ["badge100",L("배지의 왕","King of Badges"),"e","badge",100,L("배지 100개","Collect 100 badges")],
 ["quiz10",L("동 번호 척척박사","Building Number Whiz"),"r","quiz",10,L("동 번호 퀴즈 10번 맞히기","Ace the building number quiz 10 times")],
 ["desk50",L("민원 처리 기계","Complaint Processing Machine"),"r","desk",50,L("민원 50건","Handle 50 requests")],
 ["club20",L("동아리방 지박령","Club Room Regular"),"u","club",20,L("동아리 활동 20번","Do 20 club activities")],
 // 수집, 제작
 ["shop20",L("생협 VIP","Co-op VIP"),"u","shop",20,L("상점에서 20번 사기","Buy 20 times at shops")],
 ["craft10",L("공방 장인","Workshop Artisan"),"r","craft",10,L("제작 10번","Craft 10 times")],
 ["craft50",L("관악 명장","Gwanak Master Craftsman"),"e","craft",50,L("제작 50번","Craft 50 times")],
 ["gather50",L("채집 요정","Foraging Sprite"),"u","gather",50,L("채집 50번","Forage 50 times")],
 ["drop100",L("줍줍 대마왕","Grand Pick-Up Overlord"),"r","drop",100,L("떨어진 아이템 100개 줍기","Pick up 100 dropped items")],
 ["wild30",L("몬스터 조련사","Monster Tamer"),"r","wildw",30,L("관악 몬스터 30번 이기기","Beat campus monsters 30 times")],
 ["faint5",L("다시 일어나는 자","One Who Gets Back Up"),"c","faint",5,L("5번 쓰러지기","Faint 5 times")],
 ["faint30",L("불사조 학번","Phoenix Class"),"r","faint",30,L("30번 쓰러지기","Faint 30 times")],
 // 꾸미기, 칭호
 ["cos20",L("패셔니스타","Fashionista"),"r","cos",15,L("옷과 머리 모양 15종을 골라 저장하기","Wear and save 15 different clothing items or hairstyles")],
 ["cos60",L("걸어다니는 옷장","Walking Wardrobe"),"e","cos",50,L("옷과 머리 모양 50종을 골라 저장하기","Wear and save 50 different clothing items or hairstyles")],
 ["outfit20",L("옷장 마술사","Wardrobe Magician"),"u","outfit",20,L("차림 20번 바꾸기","Change outfits 20 times")],
 ["tswitch10",L("오늘의 칭호는","Today's Title Is..."),"c","tswitch",10,L("칭호 10번 바꿔 달기","Switch titles 10 times")],
 ["titles20",L("이름표 부자","Many-Titled One"),"r","titles",20,L("칭호 20개","Collect 20 titles")],
 ["titles50",L("칭호 컬렉터","Title Collector"),"l","titles",50,L("칭호 50개","Collect 50 titles")],
 // 숨은 칭호
 ["owl",L("부엉이 학번","Owl Class"),"r","night3",10,L("새벽 3시에 깨어 있던 날 10번","Be awake at 3 AM on 10 days"),1],
 ["afk30",L("관악 지박령","Gwanak Earthbound Spirit"),"e","idlemax",1800,L("30분 동안 가만히 있기","Stay still for 30 minutes"),1],
 ["rainmax",L("비의 아이","Child of the Rain"),"e","rainw",3600,L("빗속을 1시간 걷기","Walk in the rain for an hour"),1],
 ["busmiss50",L("셔틀이 나를 피한다","The Shuttle Avoids Me"),"e","busmiss",50,L("셔틀 50번 놓치기","Miss the shuttle 50 times"),1],
 ["zero",L("0원의 행복","Happiness at Zero Won"),"r","fn:zero",1,L("관악페이 딱 0원","Have exactly 0 won"),1],
 ["jahaswim",L("자하연 입수(?)","Jahayeon Plunge(?)"),"u","fn:swim",1,L("자하연 한가운데 서 보기","Stand in the middle of Jahayeon"),1],
 ["gatesit",L("샤 아래서 1분","One Minute Under the Gate"),"u","gatestay",60,L("정문 바로 아래 1분","Stand right under the main gate for a minute"),1],
 ["aprilfool",L("만우절의 관악","Gwanak on April Fools'"),"r","fn:apr1",1,L("4월 1일에 접속","Play on April 1"),1],
 ["pepero",L("빼빼로 장인","Stick Snack Day Pro"),"u","fn:nov11",1,L("11월 11일에 접속","Play on November 11"),1],
 ["xmas",L("크리스마스에도 관악","On Campus for Christmas"),"r","fn:xmas",1,L("12월 24일이나 25일에 접속","Play on December 24 or 25"),1],
 ["newyear",L("새해 첫 관악","First Gwanak of the Year"),"r","fn:jan1",1,L("1월 1일에 접속","Play on January 1"),1],
 ["faint100",L("다시 일어나는 전설","Legend of Getting Back Up"),"e","faint",100,L("100번 쓰러지기","Faint 100 times"),1],
 ["random5",L("아무거나 입은 날","Wore Whatever Today"),"c","rnd",5,L("옷장 무작위 5번","Hit random outfit 5 times"),1],
 ["notitle",L("칭호 없는 자","The Untitled"),"c","untitle",3,L("칭호를 3번 떼기","Remove your title 3 times"),1],
 ["close01",L("0.1초 차","By 0.1 Seconds"),"u","enrollfail",3,L("수강신청 아깝게 놓치기 3번","Narrowly miss course registration 3 times"),1],
 ["bigalt",L("속세를 떠난 자","One Who Left the World Behind"),"e","alt",450,L("해발 450m까지 오르기","Reach 450 m above sea level"),1],
 ["walk500",L("관악을 한 바퀴 더","One More Lap Around Gwanak"),"l","walk",500000,L("500km 걷기","Walk 500 km"),1],
 ["hunter",L("숨은 칭호 사냥꾼","Hidden Title Hunter"),"l","hidden",8,L("숨은 칭호 8개","Find 8 hidden titles"),1]
].map(r=>({id:r[0],n:r[1],g:r[2],k:r[3],need:r[4],how:r[5],hid:!!r[6]}));
const BYID={},BYNAME={};for(const t of LIST){BYID[t.id]=t;BYNAME[t.n]=t;}
/* 다른 모듈의 칭호(이름) 등급: 기존 업적 칭호는 보통, 이야기와 전직은 드묾, 그 밖은 특별 */
const OTHER={"학식 미식가":"u","고양이 집사":"u","중도 지박령":"r","보스 슬레이어":"r","관악 파괴신":"e","학점 요정":"r","관악 알부자":"r","보스 MVP":"e","하이파이브 장인":"u","부재중 일기":"c","관악의 백":"l"};

/* ───────── 카운터 ───────── */
const G_=()=>window.__g;
const R=()=>window.__rpg||{};
const DER={
 meal:()=>R().cnt.meals,study:()=>R().cnt.study,attend:()=>R().cnt.attend,guide:()=>R().cnt.guide,desk:()=>R().cnt.desk,club:()=>R().cnt.club,summit:()=>R().cnt.summit,
 food:()=>G_().P.dexF.size,cats:()=>G_().P.dexC.size,bld:()=>G_().P.dexB.size,badge:()=>G_().P.badges.size,met:()=>G_().npcs.filter(n=>n.met).length,
 lv:()=>R().lv,pay:()=>G_().P.pay,gpa:()=>G_().P.gpa,rep:()=>G_().P.rep,
 legend:()=>Object.keys(Legends.S.done).length,craft:()=>Items.S.tot.craft,drop:()=>Items.S.tot.drop,gather:()=>Items.S.tot.gather,
 wildw:()=>Wild.S.win,faint:()=>Vitals.Z.faints,quiz:()=>RPGX._more.M.quizOk,catact:()=>RPGX._more.M.snack,
 titles:()=>window.__rpgs.titles.length,cos:()=>window.Cosmetics?.ownedCount?.()||0,hidden:()=>LIST.filter(t=>t.hid&&S.got[t.id]).length
};
const FN={zero:()=>G_().P.pay===0&&R().started,swim:()=>swimNow,apr1:()=>dm(4,1),nov11:()=>dm(11,11),xmas:()=>dm(12,24)||dm(12,25),jan1:()=>dm(1,1)};
const dm=(m,d)=>{const t=new Date();return t.getMonth()+1===m&&t.getDate()===d;};
function value(k){if(k.startsWith("fn:"))return T_(FN[k.slice(3)],false)?1:0;const a=+S.c[k]||0,b=DER[k]?+T_(DER[k],0)||0:0;return Math.max(a,b);}
function bump(k,n){S.c[k]=(+S.c[k]||0)+(n==null?1:n);save();}

/* ② 1초마다 살피기 */
let lastP=null,lastH=null,idleRun=0,gateRun=0,swimNow=false,RAIN=false,wasRiding=false,busWait=new Map(),lastOutfit=0,lastRnd=0;
addEventListener("gwanak:weather",e=>{RAIN=!!(e.detail&&e.detail.rain);});
const center=a=>a&&a.p?[a.p.reduce((s,p)=>s+p[0],0)/a.p.length,a.p.reduce((s,p)=>s+p[1],0)/a.p.length]:null;
let CEN=null;
function sample(){const G=G_();if(!G||!G.P||!R().started)return;const P=G.P;
  if(!CEN)CEN={budle:center(G.BUDLE),jaha:center(G.JAHA),gate:G.GATE};
  const d=lastP?Math.hypot(P.x-lastP[0],P.z-lastP[1]):0;lastP=[P.x,P.z];
  const moving=d>0.3,driving=T_(()=>Vehicles.riding(),false),foot=!P.riding&&!P.inside&&!driving;
  if(foot&&d<15)bump("walk",d);
  const h=T_(()=>G.hAt(P.x,P.z),null);if(h!=null){if(foot&&lastH!=null&&h>lastH&&h-lastH<6)bump("climb",h-lastH);lastH=h;if(!P.inside&&h>(+S.c.alt||0)){S.c.alt=Math.round(h);}}
  const near=(c,r)=>c&&Math.hypot(P.x-c[0],P.z-c[1])<r;
  if(!P.inside&&!moving&&near(CEN.budle,70))bump("budle");
  if(!P.inside&&near(CEN.jaha,45))bump("jaha");
  swimNow=!P.inside&&near(CEN.jaha,7);
  if(P.inside&&(P.inside===G.LIB||/도서관/.test(P.inside.label||"")))bump("lib");
  if(!P.inside&&near(CEN.gate,30))bump("gate");
  gateRun=!P.inside&&near(CEN.gate,9)?gateRun+1:0;if(gateRun>(+S.c.gatestay||0))S.c.gatestay=gateRun;
  if(RAIN&&!P.inside&&moving)bump("rainw");
  const hr=T_(()=>G.hourOf(),12),day=T_(()=>G.dayIdx(),0);
  if(hr<4&&!P.inside)bump("night");
  if(Math.floor(hr)===3&&!S.d3[day]){S.d3[day]=1;bump("night3");trimDays(S.d3);}
  if(Math.floor(hr)===6&&!S.d6[day]){S.d6[day]=1;bump("dawn");trimDays(S.d6);}
  idleRun=moving?0:idleRun+1;if(idleRun>(+S.c.idlemax||0))S.c.idlemax=idleRun;
  if(P.riding&&!wasRiding)bump("busride");wasRiding=!!P.riding;
  if(driving)bump("ride");
  // 셔틀 놓치기: 정류장 근처에서 서 있는데(타지 않고) 30m 안의 셔틀이 떠나면
  for(const b of (G.buses||[])){const pw=busWait.get(b)||0;if(pw>0&&b.wait<=0&&!P.riding&&!P.inside&&R().role!=="driver"&&Math.hypot(b.x-P.x,b.z-P.z)<30&&T_(()=>G.nearStop(),null))bump("busmiss");busWait.set(b,b.wait||0);}
  const today=new Date().toISOString().slice(0,10);if(S.lastDate!==today){S.lastDate=today;bump("rdays");}
  const C=window.Custom;if(C){const o=C.outfits||0,r=C.randoms||0;if(o>lastOutfit){bump("outfit",o-lastOutfit);}lastOutfit=o;if(r>lastRnd)bump("rnd",r-lastRnd);lastRnd=r;}
  save();}
function trimDays(o){const k=Object.keys(o);if(k.length>40)for(const x of k.sort((a,b)=>a-b).slice(0,k.length-40))delete o[x];}

/* ③ 카드 선택, 알림 글 */
const SKIP=/닫기|취소|그냥|지나|무시|관심 없|나중에|돌아|계속|확인|떠난다|close|cancel/i;
const KW=[["team",/조별|팀플|조모임|팀 과제/],["late",/지각/],["exam",/시험|기말|중간고사|벼락치기/],["fest",/축제|부스|대동제/],["photo",/사진|셀카|인증샷/],
  ["squirrel",/청설모|다람쥐/],["duck",/오리/],["catact",/고양이|냥이|츄르/],["coffee",/커피|아메리카노|라떼/],["dejawa",/데자와/],["shop",/원\)$|사기|구매/]];
const KIND=/돕|도와|도움|양보|기다려 준다|알려 준다|들어 준다|챙겨|나눠|빌려|구해|함께 찾|찾아 준다|주워/;
let card={t:"",b:""};
function wrapG(){const G=G_();if(!G||G.__tt)return !!(G&&G.__tt);G.__tt=1;
  const co=G.cardOpen;G.cardOpen=function(t,s,b){card={t:String(t||""),b:String(b||"").replace(/<[^>]+>/g," ").slice(0,400)};return co.apply(this,arguments);};
  const ac=G.act;G.act=function(label,fn){const lab=String(label||"");if(typeof fn==="function"&&!SKIP.test(lab)){const ctx=card.t+" "+card.b,f0=fn;
      fn=function(){try{onPick(ctx,lab);}catch(_){}return f0.apply(this,arguments);};}
    return ac.call(this,label,fn,...[].slice.call(arguments,2));};
  const to=G.toast;G.toast=function(m){try{onToast(String(m||""));}catch(_){}return to.apply(this,arguments);};
  return true;}
let lastPick=0;
function onPick(ctx,lab){const now=Date.now();if(now-lastPick<400)return;lastPick=now;const all=ctx+" "+lab;
  for(const [k,re] of KW)if(k==="shop"?re.test(lab):re.test(all))bump(k);
  if(KIND.test(lab))bump("kind");if(/수강/.test(ctx)&&/새로고침|광클|연타/.test(lab))bump("regtry");}
function onToast(m){if(/칭호 획득|옷장에 새/.test(m))return;
  if(/데자와/.test(m))bump("dejawa");if(/수강 성공|원하던 교양/.test(m))bump("enroll");if(/초 차로 놓쳤|0\.1초/.test(m))bump("enrollfail");
  if(/지각/.test(m))bump("late");if(/미담|감사합니다/.test(m))bump("kind");if(/아이템 획득: .*(커피|아메리카노)/.test(m))bump("coffee");}

/* ───────── 주기 ───────── */
const story=()=>T_(()=>window.RPGX._story.S,null);
const has=id=>!!S.got[id];
function check(){const st=story();if(!st||!R().started)return;const fresh=[];
  for(const t of LIST){if(S.got[t.id])continue;if(value(t.k)>=t.need){S.got[t.id]=Date.now();if(!st.titles.includes(t.n))st.titles.push(t.n);fresh.push(t);}}
  if(!fresh.length)return;save();
  S.init=true;
  let xp=0;for(const t of fresh)xp+=Math.round(GR[t.g].xp*(t.hid?1.5:1));T_(()=>window.RPG._.xp(Math.min(400,xp),L("칭호","Title")));
  if(!st.title){st.title=fresh[fresh.length-1].n;retag(true);}
  pop(fresh);
  T_(()=>__net.saveNow());T_(()=>window.Cosmetics?.count?.());}

/* ───────── 획득 연출 ───────── */
const CSS=`#tt-pop{position:fixed;left:50%;top:13%;transform:translateX(-50%);z-index:75;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:8px}
.tt-card{position:relative;min-width:270px;max-width:86vw;padding:12px 26px 14px;border-radius:14px;text-align:center;color:#fff;background:radial-gradient(ellipse at 50% 0%,color-mix(in srgb,var(--gc) 35%,#1b2733),#121a22 75%);border:2px solid var(--gc);box-shadow:0 0 0 1px #0008,0 0 28px color-mix(in srgb,var(--gc) 60%,transparent);overflow:hidden;animation:ttIn .55s cubic-bezier(.2,1.5,.4,1) both,ttOut .5s ease var(--life,3.4s) forwards}
.tt-card .gr{font-size:11px;letter-spacing:.14em;color:var(--gc);font-weight:700}
.tt-card b{display:block;font-size:22px;margin:3px 0 2px;background:linear-gradient(100deg,#fff 20%,var(--gc) 45%,#fff 60%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:ttShine 1.6s linear infinite}
.tt-card small{font-size:12px;color:#c9d1d9}
.tt-card::before{content:"";position:absolute;inset:-40%;background:conic-gradient(from 0deg,transparent 0 20%,color-mix(in srgb,var(--gc) 40%,transparent) 25%,transparent 30% 70%,color-mix(in srgb,var(--gc) 40%,transparent) 75%,transparent 80%);animation:ttSpin 3s linear infinite;opacity:.55;z-index:-1}
.tt-card i{position:absolute;width:6px;height:6px;border-radius:50%;background:var(--gc);box-shadow:0 0 8px var(--gc);animation:ttSpark 1.4s ease-out both}
@keyframes ttIn{from{transform:translateY(-18px) scale(.7);opacity:0}to{transform:none;opacity:1}}
@keyframes ttOut{to{transform:translateY(-10px) scale(.96);opacity:0}}
@keyframes ttShine{from{background-position:120% 0}to{background-position:-120% 0}}
@keyframes ttSpin{to{transform:rotate(360deg)}}
@keyframes ttSpark{from{transform:translate(0,0) scale(1);opacity:1}to{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}
@media (prefers-reduced-motion:reduce){.tt-card,.tt-card b,.tt-card::before,.tt-card i{animation-duration:.01s!important;animation-iteration-count:1!important}}`;
let cssOn=false;const injectCSS=()=>{if(cssOn)return;cssOn=true;const s=document.createElement("style");s.textContent=CSS+PANEL_CSS;document.head.appendChild(s);};
function pop(fresh){
  const N=window.Notify,many=fresh.length>1;
  const t=fresh.reduce((a,b)=>"cureal".indexOf(b.g)>"cureal".indexOf(a.g)?b:a);
  const name=tr(t.n)+(many?" "+L("외 {#}개","and {#} more").replace("{#}",fresh.length-1):"");
  const label=many?L("칭호를 한꺼번에 받았어요","Several titles earned at once"):
    t.hid?L("숨은 칭호 발견!","Hidden title found!"):L("칭호 획득","Title earned");
  if(N?.push)N.push({type:"reward",icon:"🏷️",title:label+" "+name,
    text:many&&fresh.length<=4?fresh.map(x=>tr(x.n)).join(", "):"",action:"ach",logOnly:true});
  let host=$("tt-pop");
  if(N?.rewardQuiet||host?.firstElementChild)return;
  injectCSS();
  if(!host){host=document.createElement("div");host.id="tt-pop";host.setAttribute("aria-live","polite");document.body.appendChild(host);}
  const life=AUTO?0.8:3.4,col=t.hid?HIDC:GR[t.g].col,big=many||t.hid||"el".includes(t.g);
  const grade=many?label:"🏷️ "+label+", "+GR[t.g].n;
  const reward=many?"":rewardOf(t.id);
  const hint=many?L("칭호 고르기에서 바꿔 달 수 있어요","Swap it in the title picker"):tr(t.how)+(reward?" 🎁 "+reward:"");
  const html=`<div class="gr">${E(grade)}</div><b>${E(name)}</b><small>${E(hint)}</small>`;
  const c=document.createElement("div");c.className="tt-card";c.style.setProperty("--gc",col);c.style.setProperty("--life",life+"s");c.innerHTML=html;
  if(big)for(let i=0;i<14;i++){const s=document.createElement("i");const a=i/14*6.283;s.style.left="50%";s.style.top="50%";s.style.setProperty("--dx",Math.cos(a)*(90+Math.random()*80)+"px");s.style.setProperty("--dy",Math.sin(a)*(40+Math.random()*40)+"px");s.style.animationDelay=(Math.random()*0.3)+"s";c.appendChild(s);}
  host.appendChild(c);if(!N?.rewardSilent)T_(()=>window.__audio.play(big?"levelup":"badge"));ring(col);
  setTimeout(()=>c.remove(),(life+0.6)*1000);
}
/* 발밑에 퍼지는 빛 고리(1.2초) */
function ring(col){const G=G_();if(!G||!G.P||!G.P.obj||!window.THREE)return;const T=THREE;
  const m=new T.Mesh(new T.RingGeometry(0.4,0.55,32),new T.MeshBasicMaterial({color:col,transparent:true,opacity:0.9,side:T.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=0.08;G.P.obj.add(m);
  const t0=performance.now();(function f(){const k=(performance.now()-t0)/1200;if(k>=1){G.P.obj.remove(m);m.geometry.dispose();m.material.dispose();return;}m.scale.setScalar(1+k*4);m.material.opacity=0.9*(1-k);requestAnimationFrame(f);})();}
const rewardOf=id=>{const C=window.Cosmetics;if(!C)return "";const it=Object.values(C.ITEMS).find(x=>x.get.title===id);return it?it.icon+" "+tr(it.n):"";};

/* ───────── 머리 위 칭호 패 ───────── */
function gradeOf(name){const t=BYNAME[name];if(t)return t.hid?"h":t.g;return OTHER[name]||"s";}
const colorOf=g=>g==="h"?HIDC:(GR[g]||GR.s).col;
const color=name=>colorOf(gradeOf(name));
const TEX=new Map();
function titleMat(name){const g=gradeOf(name),key=name+"|"+g+"|"+(window.I18N&&I18N.lang);let m=TEX.get(key);if(m)return m;
  const T=THREE,c=document.createElement("canvas"),x=c.getContext("2d"),col=colorOf(g),txt=(g==="l"||g==="h"?"✦ ":"")+tr(name)+(g==="l"||g==="h"?" ✦":"");
  x.font="700 28px 'IBM Plex Sans KR',sans-serif";const w=Math.ceil(x.measureText(txt).width)+36;c.width=w;c.height=46;
  x.fillStyle="rgba(18,26,34,.88)";x.beginPath();x.roundRect?x.roundRect(2,2,w-4,42,21):x.rect(2,2,w-4,42);x.fill();x.lineWidth=3;x.strokeStyle=col;x.stroke();
  x.font="700 28px 'IBM Plex Sans KR',sans-serif";x.textBaseline="middle";x.textAlign="center";
  if(g==="l"){const gr=x.createLinearGradient(0,0,w,0);gr.addColorStop(0,"#fff1b8");gr.addColorStop(0.5,"#ffb340");gr.addColorStop(1,"#fff1b8");x.fillStyle=gr;}else x.fillStyle=col;
  x.shadowColor=col;x.shadowBlur=g==="c"||g==="s"?0:8;x.fillText(txt,w/2,24);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;m=new T.SpriteMaterial({map:t,depthTest:true,depthWrite:false,transparent:true});m.userData.aspect=w/46;
  if(TEX.size>80){const k0=TEX.keys().next().value;const o=TEX.get(k0);TEX.delete(k0);try{o.map.dispose();o.dispose();}catch(_){}}
  TEX.set(key,m);return m;}
/* 이름표 스프라이트(parent)에 칭호 패를 자식으로 붙인다. pos "d"면 칭호를 이름 아래(머리 쪽)에 두고 이름표를 그만큼 올린다 */
function attach(parent,name,pos,two){if(!parent||!name)return null;const m=titleMat(name),s=new THREE.Sprite(m);s.renderOrder=11;s.userData.tt=1;
  const hk=two?0.42:0.55,H=parent.scale.y*hk,W=H*m.userData.aspect;s.scale.set(W/parent.scale.x,hk,1);
  const off=0.5+hk/2+0.04;if(pos==="d"){s.position.y=-off;parent.position.y+=parent.scale.y*(hk+0.04);}else s.position.y=off;parent.add(s);return s;}
// Only successful edits in a running game count. Keep achievement progress
// across wardrobe upgrades without storing a wearable profile here.
function recordOutfit(parts){
  if(!R().started||!Array.isArray(parts))return;
  const seen=new Set(Array.isArray(S.worn)?S.worn:[]);
  const size=seen.size;
  for(const id of parts)if(typeof id==="string"&&id&&seen.size<50)seen.add(id);
  if(seen.size>size){
    S.worn=[...seen];
    S.c.cos=(+S.c.cos||0)+seen.size-size;
  }
  bump("outfit");
}
// applyBlob can switch characters without reloading this script. Use the
// received ledger directly so a pending local write cannot replace it first.
function restoreLedger(ls,full){
  const present=Object.prototype.hasOwnProperty.call(ls||{},KEY);
  if(!present&&!full)return;
  let next;
  if(present){
    try{next=JSON.parse(ls[KEY]);}catch(_){return;}
    if(next?.v!==1||!isRecord(next.c)||!isRecord(next.got))return;
  }
  clearTimeout(saveT);
  S=titleState(next);
  // Older bundles may contain only the earned names. Never grant their XP twice.
  const earned=new Set(story()?.titles||[]);
  for(const t of LIST)if(!S.got[t.id]&&earned.has(t.n))S.got[t.id]=true;
  lastP=lastH=null;idleRun=gateRun=0;swimNow=wasRiding=false;busWait.clear();
  save();retag(true);render();
}
const position=()=>S.tagPosition==="d"?"d":"u";
function setPosition(pos){
  if((pos!=="u"&&pos!=="d")||position()===pos)return;
  S.tagPosition=pos;save();retag(true);
}
// Reuse the existing look.acc layout. Empty accessory slots, position at 6.
const positionToken=()=>position()==="d"?"k00000d":null;
const posOf=look=>{const a=look&&look.acc;return typeof a==="string"&&a[0]==="k"&&a[6]==="d"?"d":"u";};
/* 내 이름표: rpg-story의 setTag가 만든 이름표(높이 3.0 스프라이트)를 칭호 패가 붙은 것으로 바꾼다 */
let tagKey="";
function retag(force){const G=G_(),st=story();if(!G||!G.P||!G.P.obj||!st)return;const P=G.P;
  const ro=T_(()=>window.RPG._.roleOf(),null);if(!ro)return;const pos=position();
  const show=!(window.UIOpt&&!UIOpt.titleOn()),cr=T_(()=>window.Scores&&Scores.crown&&Scores.crown()?"👑 ":"","");
  const key=(show?st.title||"":"")+"|"+cr+ro.tag+"|"+pos+"|"+(window.I18N&&I18N.lang);
  const tags=P.obj.children.filter(ch=>ch.isSprite&&(ch.userData.ttTag||Math.abs(ch.position.y-3.0)<0.01));
  const mine=tags.find(ch=>ch.userData.ttTag);
  if(!force&&key===tagKey&&mine&&tags.length===1)return;
  for(const ch of tags){P.obj.remove(ch);if(!window.Labels?.releaseMe?.(ch)&&ch.userData.ttTag){try{ch.material.map.dispose();ch.material.dispose();}catch(_){}}}
  tagKey=key;const tag=G.makeLabel(cr+"나, "+ro.tag);tag.scale.multiplyScalar(0.4);tag.position.y=3.0;tag.userData.ttTag=1;P.obj.add(tag);
  if(st.title&&show)attach(tag,st.title,pos,false);T_(()=>window.Labels&&Labels.register("me",tag));}
function setTitle(n){const st=story();if(!st)return;const prev=st.title;st.title=n||null;if(n&&n!==prev)bump("tswitch");if(!n&&prev)bump("untitle");retag(true);T_(()=>__net.saveNow());render();}

/* ───────── 칭호 고르기 화면 ───────── */
const PANEL_CSS=`#ttp{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(620px,calc(100vw - 20px));max-height:min(86vh,760px);z-index:66;display:flex;flex-direction:column;background:#1b2733f8;border:1px solid var(--line,#3a4b5c);border-radius:14px;color:var(--ink,#f3ecd9);box-shadow:0 12px 50px #000a}
#ttp[hidden]{display:none}
#ttp header,#ttp .tcur,#ttp .tbar,#ttp footer{flex:none}
#ttp header{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid var(--line,#3a4b5c)}#ttp header b{flex:1;font-size:16px}
#ttp .tcur{display:flex;align-items:center;gap:6px;padding:8px 14px;flex-wrap:wrap}
#ttp .tname{min-width:0;overflow-wrap:anywhere}
#ttp .tpos{margin-left:auto;display:flex;align-items:center;gap:5px;white-space:nowrap;font-size:12px}
#ttp .tpos button{font-size:12px;min-width:44px}
#ttp .chip{display:inline-block;padding:3px 12px;border-radius:999px;border:2px solid var(--gc);color:var(--gc);font-weight:700;background:#0005}
#ttp .tbar{display:flex;gap:4px;padding:0 14px 8px;flex-wrap:wrap;align-items:center}
#ttp .tbar button{font-size:11.5px;padding:3px 9px}#ttp .tbar button.on{border-color:var(--amber,#f0b33a);background:#f0b33a22;color:#ffd37c}
#ttp .tbar input{flex:1;min-width:120px;font-size:12px;padding:4px 8px}
#ttp .tlist{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;align-content:start;grid-auto-rows:max-content;padding:4px 14px 12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px}
#ttp .it{display:flex;flex-direction:column;min-width:0;gap:3px;line-height:1.35;white-space:normal;overflow-wrap:anywhere;text-align:left;padding:8px 10px;border-left:4px solid var(--gc);position:relative}
#ttp .it b{color:var(--gc);font-size:13.5px;padding-right:58px}#ttp .it small{color:#c0cdda;font-size:12px}
#ttp .it.off{background:#ffffff07}#ttp .it.off b{color:#d1dfeb}
#ttp .it.on{background:#f0b33a1f;border-color:var(--amber,#f0b33a)}
#ttp .it .gr{position:absolute;right:8px;top:6px;font-size:10px;color:var(--gc)}
#ttp .pg{flex:none;height:4px;background:#0006;border-radius:3px;overflow:hidden;margin-top:3px}#ttp .pg i{display:block;height:100%;background:var(--gc)}
#ttp footer{display:flex;gap:6px;padding:10px 14px;border-top:1px solid var(--line,#3a4b5c)}#ttp footer button{flex:1}
@media (max-width:640px){#ttp{top:auto;bottom:6px;transform:translateX(-50%);max-height:84vh}#ttp .tlist{grid-template-columns:minmax(0,1fr)}}
@media (max-height:540px){#ttp{max-height:calc(100vh - 12px);max-height:calc(100dvh - 12px)}
#ttp header,#ttp .tcur,#ttp footer{padding:3px 10px}#ttp .tbar{padding:0 10px 5px;flex-wrap:nowrap;overflow-x:auto}
#ttp .tbar button{flex:none}#ttp .tlist{padding:3px 10px 6px}}`;
let el=null,flt="all",q="";
const FLT=[["all",L("전체","All")],["got",L("얻은 것","Earned")],["todo",L("못 얻은 것","Not yet")],["hid",L("숨은 칭호","Hidden")],["sp",L("특별","Special")],["c",GR.c.n],["u",GR.u.n],["r",GR.r.n],["e",GR.e.n],["l",GR.l.n]];
function build(){if(el)return;injectCSS();el=document.createElement("div");el.id="ttp";el.hidden=true;el.setAttribute("role","dialog");el.setAttribute("aria-label",L("칭호 고르기","Choose a title"));
  el.innerHTML=`<header><b>🏷️ ${E(L("칭호","Titles"))} <small id="ttp-n" style="font-weight:400;color:#a7b3bd"></small></b><button type="button" data-a="close">${E(L("닫기","Close"))} ✕</button></header>
<div class="tcur" id="ttp-cur"></div><div class="tbar" id="ttp-bar"></div><div class="tlist" id="ttp-list"></div>
<footer><button type="button" data-a="off">${E(L("칭호 떼기","Remove title"))}</button><button type="button" data-a="wardrobe">👕 ${E(L("옷장","Wardrobe"))}</button><button type="button" class="pri" data-a="close">${E(L("완료","Done"))}</button></footer>`;
  document.body.appendChild(el);
  el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
    if(d.a==="close")close();else if(d.a==="off")setTitle(null);else if(d.a==="wardrobe"){close();T_(()=>(window.CampusAvatar?CampusAvatar.open():Custom.open()));}
    else if(d.f){flt=d.f;render();}else if(d.pos){setPosition(d.pos);render();}
    else if(d.pick!=null){setTitle(d.pick);}});
  el.addEventListener("input",e=>{if(e.target.id==="ttp-q"){q=e.target.value.trim();renderList();}});
  for(const t of ["keydown","keyup"])el.addEventListener(t,ev=>{if(ev.key==="Escape"){close();ev.stopPropagation();return;}ev.stopPropagation();});}
function rows(){const st=story()||{titles:[]};const other=(st.titles||[]).filter(n=>!BYNAME[n]).map(n=>({n,g:gradeOf(n),how:L("다른 활동으로 얻은 칭호","Earned through other activities"),sp:true,got:true}));
  return LIST.map(t=>({...t,got:has(t.id)||(st.titles||[]).includes(t.n)})).concat(other);}
function render(){if(!el||el.hidden)return;const st=story()||{};const all=rows(),got=all.filter(r=>r.got).length;
  $("ttp-n").textContent=`${got} / ${all.length}`;
  const cur=st.title,pos=position();
  $("ttp-cur").innerHTML=`<span class="tname">${E(L("지금 칭호","Current title"))}: ${cur?`<span class="chip" style="--gc:${color(cur)}">${E(tr(cur))}</span>`:`<span style="color:#9aa6b2">${E(L("없음","None"))}</span>`}</span>
   <span class="tpos"><span>${E(L("칭호 자리","Position"))}</span><button type="button" data-pos="u" class="${pos!=="d"?"on":""}" aria-pressed="${pos!=="d"}">${E(L("이름 위","Above name"))}</button><button type="button" data-pos="d" class="${pos==="d"?"on":""}" aria-pressed="${pos==="d"}">${E(L("이름 아래","Below name"))}</button></span>`;
  $("ttp-bar").innerHTML=FLT.map(([k,n])=>`<button type="button" data-f="${k}" class="${flt===k?"on":""}">${E(n)}</button>`).join("")+`<input id="ttp-q" type="search" placeholder="${E(L("찾기","Search"))}" value="${E(q)}" aria-label="${E(L("칭호 찾기","Search titles"))}">`;
  renderList();}
function renderList(){const st=story()||{};const cur=st.title;let list=rows();
  list=list.filter(r=>flt==="all"||(flt==="got"&&r.got)||(flt==="todo"&&!r.got)||(flt==="hid"&&r.hid)||(flt==="sp"&&r.sp)||(r.g===flt&&!r.sp));
  if(q){const qq=q.toLowerCase();list=list.filter(r=>(r.got||!r.hid)&&(r.n.toLowerCase().includes(qq)||tr(r.n).toLowerCase().includes(qq)));}
  list.sort((a,b)=>(b.got-a.got)||("csureal".indexOf(b.g)-"csureal".indexOf(a.g)));
  $("ttp-list").innerHTML=list.map(r=>{const g=r.hid?"h":r.g,col=colorOf(g),secret=r.hid&&!r.got;
    const v=r.k?value(r.k):0,need=r.need||1,pct=Math.min(100,Math.round(v/need*100));
    const prog=r.k&&!r.got&&!secret&&!String(r.k).startsWith("fn:")?`<div class="pg"><i style="width:${pct}%"></i></div><small>${E(fmt(v,r.k))} / ${E(fmt(need,r.k))}</small>`:"";
    const rw=r.id?rewardOf(r.id):"";
    return `<button type="button" class="it${r.got?"":" off"}${cur===r.n?" on":""}" style="--gc:${col}" ${r.got?`data-pick="${E(r.n)}"`:""} aria-pressed="${cur===r.n}">
     <span class="gr">${E(r.hid?L("숨은","Hidden")+" ":"")}${E((GR[r.g]||GR.s).n)}</span><b>${cur===r.n?"✅ ":r.got?"":"🔒 "}${secret?"???":E(tr(r.n))}</b>
     <small>${secret?E(L("숨은 칭호예요. 조건은 직접 찾아보세요","A hidden title. Find the condition yourself")):E(tr(r.how))}</small>${prog}${rw&&!secret?`<small>🎁 ${E(L("보상","Reward"))}: ${E(rw)}</small>`:""}</button>`;}).join("")||`<p style="color:#9aa6b2">${E(L("해당하는 칭호가 없어요","No matching titles"))}</p>`;}
const fmt=(v,k)=>{v=+v||0;if(k==="walk"||k==="climb")return v>=1000?(v/1000).toFixed(1)+"km":Math.round(v)+"m";if(["budle","jaha","lib","gate","rainw","night","ride","idlemax"].includes(k))return v>=60?Math.floor(v/60)+L("분","min"):Math.round(v)+L("초","s");if(k==="gpa")return v.toFixed(2);if(k==="pay")return Math.round(v).toLocaleString();return String(Math.floor(v));};
function open(){build();el.hidden=false;render();}
function close(){if(el)el.hidden=true;}

/* ───────── 붙이기 ───────── */
function hookUI(){const X=window.RPGX;if(X&&X._more&&X._more.titleCard!==open)X._more.titleCard=open;const b=$("titleBtn");if(b&&b.onclick!==open)b.onclick=open;
  if(window.HUD&&HUD.register&&!hookUI.hud){hookUI.hud=1;try{HUD.register("titles",{icon:"🏷️",name:L("칭호","Titles"),fn:open,title:L("칭호 고르기, 숨은 칭호","Pick titles, hidden titles")});}catch(_){}}}
let tick=0;
setInterval(()=>{if(!G_())return;try{wrapG();hookUI();sample();if(++tick%2===0)check();retag(false);}catch(e){console.warn("Titles",e);}},1000);

window.Titles={LIST,BYID,GR,open,close,has,name:id=>BYID[id]?BYID[id].n:id,gradeOf,color,colorOf,attach,posOf,positionToken,recordOutfit,restoreLedger,bump,value,retag,setTitle,check,
  count:()=>LIST.length,hiddenCount:()=>LIST.filter(t=>t.hid).length,
  sheetHTML(){const st=story()||{},cur=st.title;const got=rows().filter(r=>r.got).length;
    return `<h4>${E(L("칭호와 꾸미기","Titles and outfit"))}</h4><p class="note" style="margin:0">${E(L("지금 칭호","Current title"))}: ${cur?`<b style="color:${color(cur)}">${E(tr(cur))}</b>`:E(L("없음","None"))}, ${E(L("칭호 {#}개","{#} titles").replace("{#}",got))}${window.Cosmetics?", "+E(L("얻은 꾸미기 {#}가지","{#} outfit items obtained").replace("{#}",Cosmetics.ownedCount())):""}</p>`;},
  get S(){return S;},collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=titleState({init:true,...o});save();}}};
})();
