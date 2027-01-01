// npc-mind.js — 살아 있는 NPC
// 기억, 관계, 실제 시간표에서 나온 하루 목표, 퍼지면서 변하는 소문, 캠퍼스 이벤트(개강, 동아리 박람회, 시험, 축제, 비, 부수기)에 대한 반응,
// 그리고 자연스러운 대화. Claude API 키를 넣으면 NPC가 Claude로 말하고, 키가 없으면 규칙 기반 대사로 똑같이 돌아간다.
// index.html의 HK 훅(window.RPG)에 끼어 들어가며, rpg.js 등 다른 모듈의 훅과 함께 돈다.
// 2026-11-29: 관계 단계(낯선 사람→아는 사이→친구→단짝), 선물, 생일, NPC끼리의 인연(룸메이트, 연구실, 동아리),
//   시간, 날씨, 학기 달력별 대사 풀, 그리고 멀티플레이(window.__net) 다른 플레이어 캐릭터를 소문, 대화, 관악당 글에 연결.
//   __net이 없거나 혼자 하기면 그 부분만 조용히 빠진다(읽기만 하고 net.js를 바꾸지 않는다).
(function(){
"use strict";
const SAVE_KEY="gwanak.mind.v1",KEY_KEY="gwanak.claudeKey",MODEL_KEY="gwanak.claudeModel";
const MODELS=[["claude-opus-5-5","Claude Opus 5.5 (기본, 가장 자연스러움)"],["claude-haiku-5-5","Claude Haiku 5.5 (빠르고 저렴)"]];
let G=null;            // index.html의 window.__g
const W={weather:"맑음",rain:null,day:-1,override:null,smashToday:0};
const minds=new Map(); // npc.id -> 마음
const RUM=[];let rumSeq=0;
const PK=new Set();     // 플레이어가 아는 소문 id
const noted=new WeakSet();
let chatterCD=0;

/* ── 우리만 쓰는 난수(게임 시드에 영향 주지 않게) ── */
let ms=7331;const r1=()=>{ms=(ms*1103515245+12345)>>>0;return ms/4294967296;};
const pk=a=>a[Math.floor(r1()*a.length)];
const hashId=(s)=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h;};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0");};
const $=id=>document.getElementById(id);
const josa=(w,a,b)=>{if(window.I18N&&I18N.lang==="en")return String(w); // 영어판: 조사 없이
  const c=String(w).charCodeAt(String(w).length-1);if(c<0xAC00||c>0xD7A3)return w+a;return w+(((c-0xAC00)%28)?a:b);}; // 받침 있으면 a
const EUN=w=>josa(w,"은","는"),IGA=w=>josa(w,"이","가"),EUL=w=>josa(w,"을","를"),WA=w=>josa(w,"과","와");

/* ── 성격, 말투, 관심사 ── */
const STYLES={
  polite:{label:"깍듯함",end:["요","습니다"],hi:["안녕하세요!","아, 안녕하세요.","어, 반가워요."]},/*i18n-skip*/
  casual:{label:"털털함",end:["어","지"],hi:["오 안녕!","야 반가워!","어 너구나!"]},
  joker:{label:"드립 장인",end:["ㅋㅋ","임"],hi:["오 왔냐ㅋㅋ","등장! 오늘의 주인공","어 안녕 ㅋㅋ 살아 있었구나"]},
  dry:{label:"무뚝뚝",end:["","요"],hi:["...안녕.","어.","응, 안녕."]},
  worrier:{label:"걱정 많음",end:["요","..."],hi:["아 안녕하세요... 혹시 바빠요?","어, 안녕... 나 지금 좀 정신없어","안녕하세요! 저 이상해 보이죠?"]}};
const ARCH_STYLE={fresh:["polite","worrier","joker","casual"],senior:["casual","joker","dry"],grad:["dry","worrier","casual"],prof:["polite"],club:["joker","casual"],staff:["polite","casual"],tour:["polite","casual"],hiker:["casual","polite"],admin:["polite","dry"]};
const HOBBY={fresh:["버들골에서 돗자리 펴기","고양이 사진 찍기","동아리 공연 보기","학식 메뉴 전부 먹어보기","관악산 야경 보기"],
  senior:["중도 명당 자리 지키기","녹두거리 맛집 탐방","자전거로 순환도로 돌기","보드게임 동아리","코딩 대회"],
  grad:["새벽 실험실 라디오","에스프레소 내리기","논문 읽다 자기","관악산 등산(주 1회 다짐만)"],
  prof:["캠퍼스 산책","옛날 사진 정리","학생들 질문 받기","관악산 둘레길"],
  club:["밴드 합주","축제 부스 기획","공연 포스터 그리기","뒷풀이 장소 찾기"],
  staff:["새 메뉴 개발","단골 학생 얼굴 외우기","점심 끝나고 믹스커피"],
  tour:["사진 찍기","박물관 관람","정문 인증샷"],hiker:["관악산 연주대","등산로 쓰레기 줍기","막걸리 한 잔"],admin:["행정 서류 정리","점심 산책"]};
const WORRY={fresh:["수강신청 망한 것 같아","정문에서 공대까지 걷다가 다리가 사라질 것 같아","아직 친구가 별로 없어","과제 형식이 뭔지 모르겠어"],
  senior:["졸업요건이 2학점 모자라","취업 준비랑 수업 병행이 힘들어","인턴 서류 마감이 이번 주야","교양을 아직 다 못 들었어"],
  grad:["실험이 3주째 안 돌아가","학회 마감이 코앞이야","지도교수님 면담이 무서워","연구비 정산 영수증을 잃어버렸어"],
  prof:["학생들이 질문을 잘 안 해서 걱정이에요","채점할 답안지가 산더미예요","연구실 학생들이 밥은 먹는지 모르겠어요"],
  club:["신입 부원이 안 들어와","공연 장소 대관이 안 잡혀","부비가 바닥났어"],
  staff:["12시 10분 줄이 너무 길어요","식판 반납을 안 하는 학생이 있어요"],tour:["길을 잃은 것 같아요","캠퍼스가 너무 넓어요"],hiker:["하산길이 헷갈려요"],admin:["민원이 밀렸어요"]};
const ROLE_NAME={fresh:"새내기",senior:"고학번",grad:"대학원생",prof:"교수",club:"동아리 회장",staff:"식당 직원",tour:"관광객",hiker:"등산객",admin:"교직원"};

/* ── 대사 풀: 시간, 날씨, 요일, 학기 달력, 신분별 (항목은 문자열 하나 또는 [존댓말, 반말]) ── */
const FL={
  late:[["이 시간까지 깨어 있으면 내일의 내가 미워할 텐데요.","이 시간까지 깨어 있으면 내일의 나한테 혼나."],["새벽 캠퍼스는 고양이랑 대학원생 차지래요.","새벽 캠퍼스는 고양이랑 대학원생 거야."],["가로등 너머로 관악산 그림자가 보여서 좀 으스스해요.","가로등 너머로 산 그림자 보이니까 으스스하다."],["야식 생각나네요. 편의점 컵라면 하나 할까요?","야식 땡긴다. 컵라면 콜?"],["별이 생각보다 잘 보여요. 산자락이라 그런가 봐요.","여기 별 잘 보인다. 산자락이라 그런가."],["이 시간엔 발소리가 건물에 울려서 괜히 조심하게 돼요.","이 시간엔 발소리가 울려서 괜히 살금살금 걷게 돼."]],
  dawn:[["새벽 공기 차갑죠? 그래도 이때 걷는 게 제일 좋아요.","새벽 공기 차다. 그래도 이 시간 산책 최고야."],["첫 셔틀 다니기 전이라 캠퍼스가 조용하네요.","첫 셔틀 전이라 완전 조용하네."],["벌써 등산하시는 분들이 정문 쪽으로 올라가세요.","벌써 등산하시는 분들 올라가신다."],["해가 관악산 능선에 걸리는 거 보셨어요? 장관이에요.","해가 능선에 걸리는 거 봤어? 장관이야."],["새들이 저보다 먼저 일어나 있네요.","새들이 나보다 부지런하다."]],
  morning:[["1교시 가는 길이에요? 오르막 조심하세요.","1교시 가? 오르막 각오해."],["아침 셔틀 줄 보고 그냥 걸어왔어요.","셔틀 줄 보고 그냥 걸어왔어."],["아메리카노 없이는 눈이 안 떠져요.","아아 없으면 눈 안 떠져."],["오늘 하루도 무사히 지나가길 바라요.","오늘도 무사히 지나가자."],["아침 먹었어요? 학관 아침밥 은근 괜찮아요.","아침 먹었어? 학관 아침 은근 괜찮아."],["출석 부르기 전에만 도착하면 오늘은 성공이에요.","출석 전에만 도착하면 성공이야."],["아침 햇살 받은 중도 유리창이 반짝여요.","아침 햇살에 중도 유리창 반짝인다."]],
  noon:[["점심 어디서 드세요? 저는 줄 짧은 데 찾는 중이에요.","점심 어디서 먹어? 줄 짧은 데 찾는 중."],["학관 메뉴 확인했어요? 오늘 국이 맛있대요.","학관 메뉴 봤어? 오늘 국 괜찮대."],["점심시간엔 자하연 벤치가 명당이에요.","점심엔 자하연 벤치가 명당이야."],["밥 먹고 나면 꼭 졸리더라고요.","밥 먹으면 왜 이렇게 졸리지."],["점심 먹고 버들골 한 바퀴 어때요?","밥 먹고 버들골 한 바퀴 돌래?"],["12시 10분은 피하세요. 줄이 건물 밖까지 서요.","12시 10분은 피해. 줄이 밖까지 서."]],
  afternoon:[["오후 수업은 졸음과의 싸움이에요.","오후 수업은 졸음이랑 싸우는 시간이야."],["햇볕 좋을 때 잠깐 걷는 게 공부보다 나을 때도 있어요.","햇볕 좋을 땐 잠깐 걷는 것도 공부야."],["3시쯤 되면 당 떨어져요. 초콜릿 하나 드릴까요?","3시면 당 떨어져. 초콜릿 줄까?"],["오후엔 중도 창가 자리에 햇살이 예쁘게 들어와요.","오후 중도 창가 햇살 진짜 좋아."],["아직 하루가 반이나 남았다니 믿기지 않아요.","아직 반이나 남았다고? 거짓말."]],
  evening:[["노을 질 때 공대 쪽에서 내려다보면 서울이 다 보여요.","노을 때 공대 쪽에서 보면 서울 다 보여."],["저녁 뭐 먹을지가 오늘 최대 고민이에요.","저녁 메뉴가 오늘 최대 난제야."],["녹두거리 가실 분 모집 중이에요.","녹두 갈 사람?"],["이제 동아리방에 불 켜질 시간이네요.","이제 동방 불 켜질 시간이다."],["해 지니까 바람이 시원해요.","해 지니까 바람 좋다."]],
  night:[["밤 캠퍼스는 낮이랑 완전 다른 곳 같아요.","밤 캠퍼스는 완전 딴 세상이야."],["중도 불빛이 아직도 환하네요. 다들 대단해요.","중도 아직 불 켜져 있네. 다들 독하다."],["마지막 셔틀 시간 알아요? 놓치면 걸어 내려가야 해요.","막셔틀 알지? 놓치면 걸어 내려가야 돼."],["오늘 할 일 다 했어요? 저는 반만 했어요.","오늘 할 거 다 했어? 난 반."],["밤에 들리는 풀벌레 소리가 좋아요.","밤에 풀벌레 소리 좋다."]],
  rain:[["비 오는 날엔 학관이 피난처예요.","비 오면 학관이 피난처지."],["우산 같이 쓰실래요? 좀 작긴 한데.","우산 같이 쓸래? 좀 작긴 한데."],["빗소리 들으면 공부 잘될 것 같은데 막상 졸려요.","빗소리 들으면 공부 잘될 것 같은데 그냥 졸려."],["비 오는 날 오르막은 반칙이에요.","비 오는 날 오르막은 반칙이야."],["계단 미끄러우니까 조심하세요.","계단 미끄러우니까 조심해."],["비 오는 날엔 학식 국물이 유난히 맛있어요.","비 오는 날은 학식 국물이 최고야."]],
  heavy:[["이건 비가 아니라 폭포예요...","이건 비가 아니라 폭포다..."],["양말까지 다 젖었어요. 오늘은 실내에만 있을래요.","양말까지 다 젖었어. 오늘은 실내 생활이다."],["공대 가는 길에 물 흐르는 거 봤어요? 진짜 계곡이에요.","공대 가는 길 물 흐르는 거 봤어? 계곡이야."]],
  afterRain:[["비 그친 뒤 관악산 냄새 좋죠?","비 그친 뒤 산 냄새 좋다."],["잔디 젖었으니까 버들골엔 앉지 마세요.","잔디 젖었어, 버들골 앉지 마."],["비 그치고 나니까 공기가 깨끗해요.","비 그치니까 공기 맑다."]],
  clear:[["하늘 진짜 파랗네요. 사진 한 장 찍고 가요.","하늘 미쳤다. 사진 한 장 찍자."],["오늘 같은 날은 버들골 잔디가 부르는 것 같아요.","이런 날은 버들골이 부른다."],["바람 좋은 날엔 자전거로 순환도로 돌고 싶어요.","바람 좋다. 자전거로 순환도로 돌고 싶다."]],
  weekend:[["주말인데 학교 오셨어요? 대단하세요.","주말인데 학교 왔어? 대단하다."],["주말 캠퍼스는 등산객분들이 더 많아요.","주말엔 학생보다 등산객이 더 많아."],["주말엔 식당이 일찍 닫아서 밥이 고민이에요.","주말엔 밥 먹을 데가 고민이야."],["주말 중도는 조용해서 좋아요.","주말 중도는 조용해서 좋아."]],
  monday:[["월요일 아침은 언제나 무거워요.","월요일은 왜 항상 무겁냐."],["주말이 너무 짧았어요.","주말 어디 갔어..."]],
  friday:[["금요일이에요! 조금만 버티면 주말이에요.","불금이다! 조금만 버티자."],["금요일 저녁 녹두거리는 사람이 많을 거예요.","금요일 녹두는 사람 터질걸."]],
  cold:[["아직 바람이 차요. 꽃샘추위래요.","아직 춥다. 꽃샘추위래."],["얇게 입고 왔다가 후회 중이에요.","얇게 입고 왔다가 후회 중."],["손 시려서 핫팩 하나 샀어요.","손 시려서 핫팩 샀어."]],
  drop:[["정정 기간이라 빈자리 새로고침만 하고 있어요.","정정 기간이라 새로고침만 하는 중."],["수강 정정 성공했어요? 저는 아직 기도 중이에요.","정정 성공했어? 난 아직 기도 중."]],
  cherry:[["벚꽃 피었어요! 자하연 쪽이 특히 예뻐요.","벚꽃 폈다! 자하연 쪽 예뻐."],["벚꽃 보다가 중간고사 생각나서 슬퍼졌어요.","벚꽃 보다가 중간고사 생각나서 슬퍼짐."],["떨어지는 꽃잎 잡으면 소원 이뤄진대요.","꽃잎 잡으면 소원 이뤄진대."],["사진 찍는 사람이 많아서 길이 막혀요.","사진 찍는 사람 많아서 길 막힌다."]],
  mid:[["개강하고 몇 주 지나니까 슬슬 지쳐요.","개강 버프 끝났어. 슬슬 지친다."],["과제가 한꺼번에 몰려오는 시기예요.","과제가 떼로 몰려오는 시즌이야."]],
  green:[["관악산이 매일 더 초록색이 돼요.","산이 완전 초록이야. 매일 진해져."],["요즘 날씨가 딱 좋아요. 이대로 멈췄으면.","요즘 날씨 딱 좋아. 이대로 멈춰라."],["밖에서 공부하기 좋은 계절이에요.","밖에서 공부하기 딱 좋은 계절."]],
  child:[["오늘 어린이날이라 가족 나들이 오신 분들이 많아요.","어린이날이라 가족 나들이 많네."],["연휴라 그런지 캠퍼스가 한산해요.","연휴라 캠퍼스 한산하다."]],
  teacher:[["오늘 스승의 날이라 교수님께 카드 드리러 가요.","스승의 날이라 교수님 카드 드리러 가."],["연구실에 화분이 하나 늘었더라고요.","연구실에 화분 하나 늘었더라."]],
  hot:[["벌써 덥네요. 여름이 오나 봐요.","벌써 덥다. 여름 온다."],["에어컨 나오는 중도가 그리워지는 날씨예요.","에어컨 나오는 중도가 천국이야."],["아이스크림 하나 먹고 싶어요.","아이스크림 땡긴다."]],
  lastclass:[["이번 주가 마지막 수업이래요. 벌써요?","이번 주 마지막 수업이래. 벌써?"],["마지막 수업 때 교수님 덕담이 좋았어요.","마지막 수업 때 교수님 덕담 좋았어."]],
  end:[["종강이에요! 방학 계획 있어요?","종강이다! 방학 때 뭐 해?"],["한 학기 고생 많으셨어요.","한 학기 고생했어."],["방학 때도 가끔 캠퍼스 놀러 올 거예요.","방학에도 가끔 놀러 올 거야."]],
  open:[["강의실 찾느라 캠퍼스 반 바퀴 돌았어요.","강의실 찾다가 캠퍼스 반 바퀴 돌았어."],["새 학기라 다들 옷이 깔끔하네요. 2주 뒤엔 다 후드티일 거예요.","새 학기라 다들 깔끔. 2주 뒤엔 다 후드티."]],
  fair:[["동아리 부스에서 사탕만 열 개 받았어요.","부스에서 사탕만 열 개 받음."],["가입서를 세 장 썼는데 괜찮을까요?","가입서 세 장 썼는데 괜찮겠지?"]],
  exam:[["시험 범위가 끝이 안 보여요.","범위 끝이 안 보여."],["어젯밤 세 시간 잤어요. 괜찮아요... 아마도요.","세 시간 잤어. 괜찮아... 아마."],["족보는 없고 의지만 있어요.","족보는 없고 의지만 있다."],["시험 끝나면 할 일 목록을 만들고 있어요.","시험 끝나면 할 거 목록 만드는 중."]],
  fest:[["축제 주점 메뉴 보셨어요? 학과마다 경쟁이 치열해요.","주점 메뉴 봤어? 과마다 경쟁 장난 아냐."],["무대 리허설 소리가 여기까지 들려요.","리허설 소리 여기까지 들린다."],["축제 때는 다들 표정이 밝아요.","축제 땐 다들 얼굴이 펴져."]]};
const ARCH_TALK={
  fresh:[["아직 동 번호가 헷갈려요. 300번대는 다른 나라 같아요.","아직 동 번호 헷갈려. 300번대는 외국이야."],["선배들이 맛집 알려줬는데 다 학관이래요.","선배들이 맛집 알려줬는데 다 학관이래."],["과 단톡방 알림이 하루에 300개예요.","과톡 알림 하루 300개."],["첫 과제를 냈어요! 점수는 무섭지만요.","첫 과제 냈다! 점수는 무섭지만."],["오르막 덕분에 종아리가 단단해지고 있어요.","오르막 덕분에 종아리 단단해지는 중."]],
  senior:[["새내기 때 생각나네요. 그땐 셔틀도 몰랐어요.","새내기 때 생각난다. 그땐 셔틀도 몰랐지."],["졸업하면 이 오르막도 그리울까요?","졸업하면 오르막도 그리울까?"],["자소서 쓰다가 나 자신을 잃어버렸어요.","자소서 쓰다가 나를 잃어버렸어."],["캠퍼스 지름길은 제가 다 알아요. 물어보세요.","지름길은 내가 다 알아. 물어봐."]],
  grad:[["실험은 기다림의 예술이에요.","실험은 기다림의 예술이지."],["랩실 커피 머신이 제 가장 친한 동료예요.","랩 커피 머신이 내 베프야."],["논문 리뷰어 2번은 왜 항상 엄격할까요.","리뷰어 2는 왜 항상 깐깐하냐."],["이번 주 랩미팅만 넘기면 살 것 같아요.","이번 주 랩미팅만 넘기면 산다."],["연구실 창문으로 보이는 관악산이 유일한 휴식이에요.","랩 창문 너머 관악산이 유일한 힐링."]],
  prof:["강의 준비하다 보면 저도 새로 배우는 게 많아요.","연구실 학생들이 밥은 제대로 먹는지 걱정이에요.","예전 이 캠퍼스는 지금보다 훨씬 휑했어요. 나무가 다 자랐네요.","면담 시간에 아무도 안 와서 조금 서운했어요.","질문은 언제나 환영이에요. 틀린 질문은 없어요."],
  club:[["이번 공연 포스터 제가 그렸어요!","이번 공연 포스터 내가 그렸다!"],["동방 열쇠를 또 잃어버렸어요.","동방 열쇠 또 잃어버림."],["신입 부원 오면 떡볶이 쏠 거예요.","신입 오면 떡볶이 쏜다."],["합주실 예약 전쟁이에요.","합주실 예약 전쟁이야."]],
  staff:["오늘 반찬은 제가 제일 자신 있는 거예요.","맛있게 먹었다는 말 한마디에 힘이 나요.","식판 반납해 주시면 정말 고마워요.","단골 학생 얼굴은 다 기억해요."],
  tour:["캠퍼스가 이렇게 넓은 줄 몰랐어요.","정문 조형물 앞에서 사진 찍으려고 왔어요.","박물관도 있다고 들었어요. 어디예요?"],
  hiker:[["오늘 연주대까지 갔다 왔어요. 다리가 후들거려요.","연주대 찍고 왔어. 다리 후들후들."],["학생들 보면 젊음이 부러워요.","학생들 보면 부러워."],["하산하고 먹는 학식이 별미예요.","하산하고 먹는 학식이 별미야."]],
  admin:["서류 마감일은 꼭 지켜 주세요.","민원 처리하다 보면 하루가 금방 가요.","점심 산책 때 자하연 한 바퀴 도는 게 낙이에요."]};
/* 학기 달력의 계절감(일정은 바꾸지 않고 대사, 글만): dayIdx%112, 0일 = 3월 2일 */
const SEASON=[{id:"cold",d0:0,d1:14},{id:"drop",d0:2,d1:6,name:"수강 정정 기간"},{id:"cherry",d0:33,d1:44,name:"벚꽃 시즌"},{id:"mid",d0:22,d1:45},{id:"green",d0:55,d1:85},
  {id:"child",d0:64,d1:64,name:"어린이날"},{id:"teacher",d0:74,d1:74,name:"스승의 날"},{id:"hot",d0:86,d1:111},{id:"lastclass",d0:100,d1:102,name:"마지막 수업 주간"},{id:"end",d0:110,d1:111,name:"종강"}];

/* ── 관계 단계별 인사, 단계가 오를 때, 선물 ── */
const STAGE_HI={1:[["또 뵙네요! 반가워요.","또 봤네! 반가워."],["어, 그때 그분이죠? 안녕하세요.","어 너구나! 안녕."],["요즘 자주 마주치네요.","요즘 자주 보네."]],
  2:[["오, 왔어요? 기다렸어요.","오 왔어? 기다렸잖아."],["마침 얘기할 사람이 필요했는데 잘 왔어요.","마침 얘기할 사람 필요했는데 잘 왔다."],["오늘 표정 좋아 보이네요!","오늘 얼굴 좋아 보인다!"]],
  3:[["왔구나! 오늘 하루 어땠어요? 다 얘기해 줘요.","왔다! 오늘 어땠어? 다 말해 봐."],["당신 보니까 기운 나요.","너 보니까 기운 난다."],["우리 오늘도 같이 다니는 거죠?","오늘도 같이 다니는 거지?"],["멀리서 빨간 옷 보이길래 바로 알았어요.","멀리서 빨간 옷 보이길래 바로 알았지."]]};
const STAGE_UP={1:["이제 우리 아는 사이네요. 다음에 보면 제가 먼저 인사할게요.","이제 우리 아는 사이다. 다음엔 내가 먼저 인사할게."],
  2:["우리 이제 친구 맞죠? 제 생일은 {bday}이에요. 기억해 줘요.","우리 이제 친구지? 내 생일 {bday}이야. 기억해 줘."],
  3:["솔직히 캠퍼스에서 제일 편한 사람이 당신이에요. 앞으로도 잘 부탁해요.","솔직히 캠퍼스에서 네가 제일 편해. 앞으로도 잘 부탁해, 단짝."]};
const GIFTS=[{id:"coffee",label:"커피",price:2000},{id:"choco",label:"초코우유",price:1200},{id:"tteok",label:"떡볶이",price:3500},{id:"churu",label:"고양이 간식",price:1500},
  {id:"pen",label:"형광펜 세트",price:2500},{id:"plant",label:"작은 화분",price:4000},{id:"bar",label:"에너지바",price:1000},{id:"letter",label:"손편지",price:0}];
const GIFT_LOVE={fresh:["tteok","choco","churu"],senior:["coffee","tteok","bar"],grad:["coffee","bar","plant"],prof:["letter","plant"],club:["tteok","choco","pen"],staff:["letter","plant","choco"],tour:["choco","churu"],hiker:["bar","coffee"],admin:["coffee","plant"]};
const GIFT_RE={
  love:[[["처음 뵙는데 이런 걸... 그런데 제가 진짜 좋아하는 거예요!","처음 보는데 이걸? 근데 이거 내 최애야!"]],
        [["헉, 이거 제가 제일 좋아하는 거예요! 어떻게 아셨어요?","헐 이거 내 최애야! 어떻게 알았어?"]],
        [["역시 저를 잘 아시네요. 진짜 고마워요!","역시 날 잘 알아. 진짜 고마워!"]],
        [["이거 받으려고 오늘 버텼나 봐요. 최고예요.","이거 받으려고 오늘 버텼나 보다. 최고야."],["말 안 해도 아는 사이, 이런 거군요.","말 안 해도 아는 사이, 이런 거지."]]],
  like:[[["어... 처음 뵙는데 이런 걸 주셔도 돼요? 감사해요.","어, 처음 보는데 이거 줘도 돼? 고마워."]],
        [["고마워요! 잘 먹을게요.","고마워! 잘 쓸게."],["오, 마침 필요했어요.","오 마침 필요했는데."]],
        [["우와, 고마워요. 다음엔 제가 살게요.","오 고마워. 다음엔 내가 쏜다."]],
        [["또 챙겨 줬네요. 저도 뭐 하나 준비해야겠어요.","또 챙겨 줬네. 나도 뭐 하나 준비해야겠다."]]],
  meh:[[["아, 감사해요. 마음만으로도 좋아요.","아 고마워. 마음이 중요하지."]],[["음, 고마워요. 친구랑 나눌게요.","음 고마워. 친구랑 나눠야겠다."]],[["고마워요. 근데 저 취향 아직 모르죠? 다음엔 알려줄게요.","고마워. 근데 내 취향 아직 모르지? 힌트 줄게."]],[["ㅎㅎ 고마워요. 뭘 줘도 좋아요.","ㅋㅋ 고마워. 뭘 줘도 좋아."]]],
  hate:[[["아... 감사해요. 사실 이건 잘 못 쓰는데, 마음은 고마워요.","아... 고마워. 사실 이건 잘 안 맞는데, 마음은 받을게."]]]};

/* ── NPC끼리의 인연 ── */
const CLUB_NAMES=["밴드 '오르막'","보드게임 동아리 '주사위굴'","사진 동아리 '노을빛'","등산 동아리 '능선'","코딩 동아리 '세미콜론'","연극 동아리 '막간'","고양이 돌봄 모임 '츄르단'","합창단 '메아리'"];
const TIE_NAME={roommate:"룸메이트",senior:"연구실 선배",junior:"연구실 후배",advisor:"지도교수",student:"지도 학생",clubhead:"동아리 회장",member:"동아리 부원",clubmate:"동아리 친구"};
const TIE_ABOUT={ // 말하는 NPC가 상대({o})를 이야기할 때
  roommate:[["룸메 {o는} 오늘도 알람 다섯 개를 다 끄고 잤어요.","룸메 {o는} 오늘도 알람 다섯 개 다 끄고 잤어."],["{o랑} 같은 방 쓰는데, 밤마다 야식 메뉴로 회의해요.","{o랑} 방 같이 쓰는데 밤마다 야식 회의해."],["룸메 {o가} 제 빨래까지 개 놨더라고요. 고마운 사람이에요.","룸메 {o가} 내 빨래까지 개 놨더라. 천사야."],["{o는} 방에서 노래 흥얼거리는 버릇이 있어요. 은근 잘 불러요.","{o는} 방에서 노래 흥얼거리는데 은근 잘 불러."]],
  senior:[["연구실 선배 {o가} 실험 노하우를 많이 알려줘요.","랩 선배 {o가} 실험 꿀팁 많이 알려줘."],["{o} 선배는 새벽에도 답장이 와요. 잠은 언제 자는지...","{o} 선배는 새벽에도 답장 와. 잠은 언제 자는지."]],
  junior:[["후배 {o가} 요즘 실험 감을 잡은 것 같아서 뿌듯해요.","후배 {o} 요즘 실험 감 잡은 듯. 뿌듯."],["{o}한테 커피 한 잔 사 줘야겠어요. 요즘 고생이 많거든요.","{o}한테 커피 사 줘야겠다. 요즘 고생 많아."]],
  advisor:[["지도교수 {o}님이 이번 주 미팅을 하루 미뤄 주셨어요. 살았어요.","지도교수 {o}님이 미팅 하루 미뤄 주셨어. 살았다."],["{o}님이 제 그래프 보시더니 '흥미롭네'라고 하셨어요. 좋은 뜻이겠죠?","{o}님이 내 그래프 보고 '흥미롭네' 하셨어. 좋은 뜻이겠지?"]],
  student:["우리 연구실 {o} 학생은 성실해서 믿음이 가요.","{o} 학생이 요즘 밤을 자주 새는 것 같아 걱정이에요.","{o} 학생이 이번에 좋은 결과를 냈어요. 칭찬해 줘야겠어요."],
  clubhead:[["우리 동아리 회장 {o는} 추진력이 대단해요.","회장 {o} 추진력 미쳤어."],["{o} 회장이 이번 공연 끝나면 회식 쏜대요.","{o} 회장이 공연 끝나면 회식 쏜대."]],
  member:[["{o가} 이번에 우리 {club}에 들어왔어요. 열정이 넘쳐요.","{o가} 이번에 {club} 들어왔어. 열정 넘쳐."],["{o는} 연습에 한 번도 안 빠져요.","{o는} 연습 한 번도 안 빠져."]],
  clubmate:[["{club}에서 {o랑} 같이 활동해요. 손발이 잘 맞아요.","{club}에서 {o랑} 같이 해. 손발 잘 맞아."]]};
const TIE_CHAT={ // 가까이 있을 때 둘이 주고받는 말풍선 [말, 대답]
  roommate:[["오늘 방 청소 누구 차례지?","...너?"],["야식 시킬래?","콜. 떡볶이?"],["이따 방에서 보자","ㅇㅋ 불 켜 놓을게"],["너 내 충전기 가져갔지?","...잠깐만"]],
  senior:[["선배, 저녁 같이 드실래요?","좋지, 학관 가자"],["선배 이 결과 좀 봐 주세요","오, 잘 나왔네"]],
  junior:[["실험 돌려 놨어?","네 선배! 방금요"],["랩미팅 자료 다 했어?","거의요...!"]],
  advisor:[["교수님 안녕하세요!","실험은 잘 돼 가요?"],["교수님, 이번 주 미팅 언제 할까요?","목요일 어때요?"]],
  student:[["밥은 먹었어요?","네 교수님, 방금요!"],["너무 무리하지 말아요","네, 감사합니다!"]],
  club:[["이번 주 연습 몇 시야?","7시! 늦지 마"],["공연 포스터 봤어?","완전 멋있던데"],["동방에 간식 사 놨어","역시 최고"],["오늘 뒷풀이 어디?","늘 가던 데"]]};

function mindOf(n){let m=minds.get(n.id);if(m)return m;
  const h=hashId(n.name+"|"+n.arch+"|"+n.id);const st=(ARCH_STYLE[n.arch]||["polite","casual"]);
  const pickH=(arr,k)=>arr[(h>>>k)%arr.length];
  m={id:n.id,name:n.name,style:pickH(st,3),hobby:pickH(HOBBY[n.arch]||HOBBY.fresh,7),worry:pickH(WORRY[n.arch]||WORRY.fresh,11),
     talk:((h>>>5)%100)/100,mood:55+((h>>>9)%30),stress:20+((h>>>13)%30),aff:0,fear:0,tags:[],mem:[],convo:[],friends:[],heard:new Set(),
     lastTalk:-1,talksToday:0,day:-1,gifts:0,talks:0,stageSeen:0,giftDay:-99,bdayWish:-99,treatDay:-99,ties:[],club:null,
     bday:(n.id*7+3)%28,love:null,hate:null};
  const lv=GIFT_LOVE[n.arch]||GIFT_LOVE.fresh;m.love=lv[(h>>>4)%lv.length];const ht=GIFTS.map(g=>g.id).filter(id=>!lv.includes(id)&&id!=="letter");m.hate=ht[(h>>>8)%ht.length];
  minds.set(n.id,m);return m;}
function remember(m,kind,text,imp=1){m.mem.push({d:G.dayIdx(),t:Math.floor(G.t%1440),kind,text,imp});if(m.mem.length>24){m.mem.sort((a,b)=>b.imp-a.imp||b.d-a.d);m.mem.length=18;m.mem.sort((a,b)=>a.d-b.d||a.t-b.t);}}
function tag(m,t){if(!m.tags.includes(t))m.tags.push(t);}
const STAGE_NAME=["낯선 사람","아는 사이","친구","단짝"];
function lifeHearts(m){try{const L=window.RPGLife,n=G&&G.npcs[m.id];if(L&&L.hearts&&n&&n.name===m.name)return L.hearts(n)|0;}catch(e){}return 0;}
function stage(m){const a=m.aff,h=lifeHearts(m);return Math.max(a>=30?3:a>=15?2:a>=5?1:0,h>=8?3:h>=5?2:h>=2?1:0);}   // rpg-life.js의 하트(선물, 말 걸기)도 단계에 반영
function relWord(m){if(m.fear>=4)return "불편해함";if(m.aff<=-8)return "서먹함";const s=stage(m);if(s===0&&(m.talks|0)<=1&&!m.seen)return "처음 보는 사이";return STAGE_NAME[s];}
function moodWord(m){if(m.stress>75)return "스트레스 폭발 직전";if(m.mood>80)return "기분 최고";if(m.mood>62)return "기분 좋음";if(m.mood<30)return "많이 지침";if(m.mood<45)return "조금 피곤";return "보통";}
function polite(n,m){return m.style==="polite"||m.style==="worrier"||n.arch==="prof"||n.arch==="staff"||n.arch==="tour"||n.arch==="admin"||(m.aff<5&&m.style!=="joker"&&m.style!=="casual");}
const T=(n,m,pol,cas)=>polite(n,m)?pol:cas;

/* ── 캠퍼스 달력 (2026-03-02 개강 기준 dayIdx) ── */
const CAL=[
  {id:"open",d0:0,d1:4,name:"개강 주간",desc:"정문 셔틀 줄이 가장 긴 주. 새내기들이 길을 잃는다."},
  {id:"fair",d0:7,d1:11,name:"동아리 박람회",desc:"학생회관 앞에 동아리 부스가 선다. 점심~오후에 사람이 몰린다."},
  {id:"exam",d0:47,d1:53,name:"중간고사 기간",desc:"중앙도서관 자리 전쟁. 저녁마다 다들 도서관으로 간다."},
  {id:"fest",d0:72,d1:74,name:"봄 축제",desc:"버들골 무대와 주점. 저녁이면 캠퍼스가 들썩인다."},
  {id:"exam2",d0:103,d1:109,name:"기말고사 기간",desc:"카페인과 한숨의 일주일."}];
function eventToday(){if(W.override)return W.override;const d=G.dayIdx()%112;return CAL.find(e=>d>=e.d0&&d<=e.d1)||null;}
const isExam=()=>{const e=eventToday();return !!e&&(e.id==="exam"||e.id==="exam2");};

/* ── 이벤트 장소(사람이 보이게 모이는 곳) ── */
let VENUE=null,FAIR=null;
function mkVenue(name,c){const door=G.nearestNode(c[0],c[1]);const nd=G.NODES[door]||c;return {name,label:name,hidden:true,mind:true,c:[nd[0],nd[1]],door,occ:0,k:"event"};}

/* ── 하루 시작: 날씨, 일정 수정 ── */
function newDay(){W.day=G.dayIdx();W.smashToday=0;W.rain=null;W.weather="맑음";
  // 3~6월 서울 강수일 비율(대략 30%)을 반영해 하루 중 몇 시간 비
  const rr=r1();if(rr<0.28){const s=8+Math.floor(r1()*9),len=1+Math.floor(r1()*4);W.rain={h0:s,h1:Math.min(23.5,s+len),heavy:r1()<0.3};}
  for(const m of minds.values()){m.talksToday=0;m.mood=clamp(m.mood+(60-m.mood)*0.4+(r1()-.5)*12,5,95);m.stress=clamp(m.stress*0.8+(isExam()?25:5),0,100);}
  for(const n of G.npcs)adjustSched(n);
  const e=eventToday();
  if(e){G.post("관악당봇",`오늘은 ${e.name}. ${e.desc}`);}
  if(W.rain)G.post("기상 알림",`오늘 ${W.rain.h0}시쯤부터 ${W.rain.heavy?"강한 ":""}비 예보. 우산 챙기세요`);
  const sd=G.dayIdx()%112,ss=SEASON.find(x=>x.name&&x.d0===sd);if(ss&&!e)G.post("관악당봇",`오늘부터 ${ss.name}`);
  seedDailyRumors();try{birthdayDay();seedPlayerRumors(true);}catch(er){console.warn("mind day",er);}save();}
function classSlots(n){const w=G.wday();return (n.tt||[]).flatMap(c=>c.slots.filter(x=>x.d===w).map(x=>({c,x})));}
function override(n,h0,h1,b){n.sched.push({h0,h1,b,mind:1});for(const {x} of classSlots(n))if(x.e/60>h0&&x.s/60<h1)n.sched.push({h0:x.s/60-0.17,h1:x.e/60,b:x.b,mind:1});}
function adjustSched(n){if(!n.sched)return;const e=eventToday(),stu=/fresh|senior|club/.test(n.arch);
  if(e&&(e.id==="exam"||e.id==="exam2")&&G.LIB&&(stu||n.arch==="grad"&&r1()<0.3)){if(r1()<0.75)override(n,18.5+r1(),23.5,G.LIB);if(G.wday()>4&&r1()<0.6)override(n,11,17,G.LIB);}
  if(e&&e.id==="fest"&&VENUE&&(stu||n.arch==="grad"||n.arch==="tour"||n.arch==="staff"&&r1()<0.2)){if(r1()<0.8)override(n,17.5+r1(),22.5+r1()*0.8,VENUE);}
  if(e&&e.id==="fair"&&FAIR&&(n.arch==="fresh"&&r1()<0.7||n.arch==="club")){override(n,n.arch==="club"?11:13+r1()*2,n.arch==="club"?17:15.5+r1(),FAIR);}
  if(e&&e.id==="open"&&n.arch==="fresh"&&r1()<0.3)override(n,15,16.5,"WANDER");}
function rainNow(){const h=G.hourOf();return !!W.rain&&h>=W.rain.h0&&h<W.rain.h1;}
function publishWeather(on){W.weather=on?(W.rain.heavy?"폭우":"비"):"맑음";document.body.classList.toggle("mind-rain",on);
  window.dispatchEvent(new CustomEvent("gwanak:weather",{detail:{weather:W.weather,rain:on,heavy:!!(W.rain&&W.rain.heavy)}}));}
function onRainChange(on){publishWeather(on);
  if(on){const indoor=[G.SU,G.LIB].filter(Boolean);for(const n of G.npcs){if(n.arch==="tour"){override(n,G.hourOf(),24,G.OUT_GATE);continue;}
      for(const s of n.sched)if(s.b==="WANDER"||s.b===VENUE&&W.rain.heavy)s.b=pk(indoor);
      const m=mindOf(n);m.mood=clamp(m.mood-6,0,100);if(n.vis&&near(n,90)&&r1()<0.35)G.say(n,pk(["앗 비 온다!","우산 없는데...","학관으로 뛰어!","비 맞으면서 오르막 실화?","오늘 셔틀 줄 길겠다"]));}
    G.post("익명",pk(["비 온다. 학관 앞 우산 장수 어디 갔냐","중도 입구에 우산 꽂을 데가 없음","관악산 비구름 내려오는 거 보임","셔틀 줄 우산 때문에 두 배"]));}
  else{G.post("익명",pk(["비 그쳤다. 버들골 잔디 젖었으니 앉지 마셈","무지개 뜸! 공대 쪽 보세요","비 그치니까 공기 좋다"]));}
  G.markSide();renderPanel();}
const near=(n,r)=>Math.hypot(n.x-G.P.x,n.z-G.P.z)<r;

/* ── 소문: 퍼지면서 조금씩 바뀐다 ── */
const EXAG=[[/휴강/,"이번 주 통째로 휴강"],[/특식/,"특식에 디저트까지"],[/낮잠/,"배 까고 낮잠"],[/줄었대/,"절반으로 줄었대"],[/온대/,"두 팀이나 온대"],[/도와줬대/,"하루 종일 도와줬대"],[/부쉈대/,"통째로 날렸대"],[/봤대/,"악수까지 했대"],[/밤늦게까지/,"해 뜰 때까지"],[/일찍 와서/,"한 시간이나 일찍 와서"],[/케이크/,"3단 케이크"]];
function mkRumor(kind,text,opt={}){const r={id:"m"+(rumSeq++),kind,text,orig:text,truth:opt.truth!==false,day:G.dayIdx(),ttl:opt.ttl||2,about:opt.about||null,ver:0,effect:opt.effect||null,c:opt.c||null};RUM.push(r);
  // Evicted IDs can no longer be read, shared or counted by rumorPct.
  while(RUM.length>40){
    const old=RUM.shift();
    PK.delete(old.id);
    for(const m of minds.values())m.heard.delete(old.id);
  }
  return r;}
function plant(r,k=2,pool){const P=(pool||G.npcs).filter(n=>n.arch!=="tour"&&!n.fixed);for(let i=0;i<k&&P.length;i++)mindOf(pk(P)).heard.add(r.id);}
function liveRumors(){const d=G.dayIdx();return RUM.filter(r=>d-r.day<r.ttl);}
function mutate(r){for(const [re,rep] of EXAG)if(re.test(r.text)&&!r.text.includes(rep)&&r1()<0.5){const nr=mkRumor(r.kind,r.text.replace(re,rep),{truth:false,about:r.about,ttl:r.ttl,effect:r.effect});nr.ver=r.ver+1;nr.parent=r.id;return nr;}return r;}
function seedDailyRumors(){
  // 1) 실제 시간표 중 하나가 '휴강'이라는 소문(절반은 사실)
  const withTT=G.npcs.filter(n=>n.tt&&n.tt.length);if(withTT.length){const n=pk(withTT),c=pk(n.tt);const truth=r1()<0.5;
    const r=mkRumor("cancel",`${c.name} 다음 시간 휴강이래`,{truth,about:c.name,effect:{cancel:c.code||c.name}});plant(r,2,G.npcs.filter(x=>x.tt&&x.tt.includes(c)).concat([n]));}
  // 2) 고양이 목격
  if(G.CATS&&G.CATS.length){const c=pk(G.CATS);mkRumor("cat",`고양이 ${IGA(c.name)} 오늘 ${c.name==="치즈"?"자하연":c.name==="까망"?"버들골":"중도"} 근처에서 낮잠 잔대`,{about:c.name});plant(RUM[RUM.length-1],2);}
  const e=eventToday();
  if(e&&e.id==="fest")plant(mkRumor("fest",pk(["축제 마지막 날 유명 밴드 온대","주점 줄 서면 무료 떡볶이 준대","버들골 무대 리허설 몰래 볼 수 있대"]),{truth:r1()<0.4,ttl:3}),4);
  if(isExam())plant(mkRumor("exam",pk(["교양 시험 범위 줄었대","중도 3층 콘센트 자리 아침 7시에 다 찬대","시험 전날 학관에서 간식 나눠준대"]),{truth:r1()<0.5,ttl:2}),3);
  if(e&&e.id==="fair")plant(mkRumor("fair",pk(["밴드 동아리가 오늘 즉석 공연한대","박람회 스탬프 다 찍으면 기념품 준대"]),{ttl:2}),3);}
function spreadStep(){const L=liveRumors();if(!L.length)return;const vis=G.npcs.filter(n=>n.vis);
  const tell=(a,b)=>{const A=mindOf(a),Bm=mindOf(b);for(const id of A.heard){if(Bm.heard.has(id))continue;if(r1()>0.05+A.talk*0.1)continue;let r=RUM.find(x=>x.id===id);if(!r||G.dayIdx()-r.day>=r.ttl)continue;
      if(r1()<0.12)r=mutate(r);Bm.heard.add(r.id);hearEffect(b,Bm,r);if(near(a,60)&&r1()<0.25){G.say(a,"그거 알아? "+short(r.text));}return;}};
  for(let i=0;i<vis.length;i++)for(let j=i+1;j<vis.length;j++){const a=vis[i],b=vis[j];if(Math.abs(a.x-b.x)<7&&Math.abs(a.z-b.z)<7){tell(a,b);tell(b,a);}}
  // 같은 건물 안(강의실, 도서관, 식당)에서도 퍼진다
  const byLoc=new Map();for(const n of G.npcs)if(n.loc&&n.loc!=="WANDER"&&!n.loc.hidden){const k=n.loc;if(!byLoc.has(k))byLoc.set(k,[]);byLoc.get(k).push(n);}
  for(const g of byLoc.values())if(g.length>1&&r1()<0.08){const a=pk(g),b=pk(g);if(a!==b)tell(a,b);}}
function hearEffect(n,m,r){if(r.kind==="good"&&r.about==="P"){m.aff+=2;}if(r.kind==="bad"&&r.about==="P"){m.aff-=2;m.fear+=1;}}
const short=s=>s.length>22?s.slice(0,21)+"…":s;
function rumorPct(r){const fam=RUM.filter(x=>x.id===r.id||x.parent===r.id).map(x=>x.id);let c=0;for(const m of minds.values())if(fam.some(id=>m.heard.has(id)))c++;return Math.round(100*c/Math.max(1,G.npcs.length));}

/* ── 관악당 베스트(npc-board.js) ── */
const seenPost=new Map(),retiredPosts=new WeakSet();
function retirePost(p){
  if(!seenPost.has(p))return;
  retiredPosts.add(p);
  // The two most recent retired entries can still appear in hotPosts.
  // Start in Map order so tied timestamps keep the same first-seen order.
  const past=Array.from(seenPost.keys()).filter(x=>retiredPosts.has(x));
  if(past.length>2){
    past.sort((a,b)=>seenPost.get(b)-seenPost.get(a));
    seenPost.delete(past.pop());
  }
}
function ctxTags(n){const t=new Set(),h=G.hourOf(),e=eventToday();if(e)t.add(e.id==="exam2"?"exam":e.id);if(rainNow())t.add("rain");
  if(h<10)t.add("morning");else if(h>=11.5&&h<14)t.add("lunch");else if(h>=20)t.add("night");if(W.smashToday>0)t.add("smash");
  if(n){const a={fresh:"fresh",senior:"senior",grad:"grad",prof:"prof",club:"club",staff:"food",tour:"hill",hiker:"hill"}[n.arch];if(a)t.add(a);if(n.loc===G.LIB)t.add("lib");}
  if(G.dayIdx()%112<14)t.add("reg");for(const id of seasonIds())t.add(id==="child"?"holiday":id==="lastclass"?"end":id=="drop"?"reg":id);if(G.wday()>=5)t.add("weekend");
  if(G.npcs.some(x=>mindOf(x).bday===G.dayIdx()%28))t.add("bday");if(others().length)t.add("mp");return t;}
function pickPost(n){const now=G.t;const B=(window.MIND_BOARD||[]).concat(LIVE.filter(p=>now-p.at<1440*2));if(!B.length)return null;const tg=ctxTags(n);let best=null,bs=-1;
  for(const p of B){if(!tg.has("smash")&&p.tags.includes("smash"))continue;if(!tg.has("fest")&&p.tags.includes("fest")&&p.tags.length===1)continue;if(p.tags.includes("bday")&&!tg.has("bday")&&r1()<0.7)continue;
    let sc=p.tags.filter(x=>tg.has(x)).length*2+r1()*1.6+(p.live?3:0);const last=seenPost.get(p);if(last!==undefined&&now-last<1440*2)sc-=6;if(sc>bs){bs=sc;best=p;}}
  if(best)seenPost.set(best,now);return best;}
const likes=p=>40+(hashId(p.t)%380);
function boardPost(){const p=pickPost(null);if(!p)return;const c=p.c[hashId(p.t+G.dayIdx())%p.c.length];G.post(`관악당 베스트 ♥${likes(p)}`,`${p.t}  └ ${c}`);}
function hotPosts(){const B=window.MIND_BOARD||[];return [...seenPost.entries()].sort((a,b)=>b[1]-a[1]).slice(0,2).map(([p])=>p.t);}


/* ── 대사 풀 고르기 ── */
const LT=(n,m,e)=>Array.isArray(e)?T(n,m,e[0],e[1]):e;
function seasonIds(){const d=G.dayIdx()%112;return SEASON.filter(s=>d>=s.d0&&d<=s.d1).map(s=>s.id);}
function seasonName(){const d=G.dayIdx()%112;const s=SEASON.find(s=>s.name&&d>=s.d0&&d<=s.d1);return s?s.name:"";}
function semWeek(){return Math.floor((G.dayIdx()%112)/7)+1;}
function todTag(){const h=G.hourOf();return h<5?"late":h<7?"dawn":h<10.5?"morning":h<14?"noon":h<18?"afternoon":h<21?"evening":"night";}
function flavorTags(){const t=[todTag()];const w=G.wday();if(w>=5)t.push("weekend");else if(w===0)t.push("monday");else if(w===4)t.push("friday");
  if(rainNow())t.push(W.rain&&W.rain.heavy?"heavy":"rain");else if(W.rain&&G.hourOf()>=W.rain.h1)t.push("afterRain");else t.push("clear");
  const e=eventToday();if(e)t.push(e.id==="exam2"?"exam":e.id);return t.concat(seasonIds());}
function flavor(n,m,extra){const pool=[];for(const k of flavorTags()){const L=FL[k];if(!L)continue;const wgt=(k==="rain"||k==="heavy"||/^(open|fair|exam|fest|cherry|child|teacher|end|lastclass|drop)$/.test(k))?2:1;for(let i=0;i<wgt;i++)pool.push(...L);}
  if(n&&ARCH_TALK[n.arch])pool.push(...ARCH_TALK[n.arch]);if(extra)pool.push(...extra);const e=pool.length?pk(pool):null;return e?LT(n,m,e):"";}

/* ── 인연(룸메이트, 연구실, 동아리): 결정적으로 정해서 저장하지 않아도 매번 같다 ── */
function oJosa(s,o){if(window.I18N&&I18N.lang==="en")return s.replace(/\{o(는|가|랑)?\}/g,o); // 영어판: 조사 없이 이름만(사전 틀이 {s}로 받는다)
  return s.replace(/\{o는\}/g,EUN(o)).replace(/\{o가\}/g,IGA(o)).replace(/\{o랑\}/g,josa(o,"이랑","랑")).replace(/\{o\}/g,o);}/*i18n-skip*/
function buildTies(){const N=G.npcs,add=(a,b,k,kb)=>{const ma=mindOf(a),mb=mindOf(b);if(!ma.ties.some(t=>t.id===b.id))ma.ties.push({id:b.id,k});if(!mb.ties.some(t=>t.id===a.id))mb.ties.push({id:a.id,k:kb||k});};
  const dorm=new Set(G.DORMS||[]);const byHome=new Map();
  for(const n of N)if(/fresh|senior|club/.test(n.arch)&&dorm.has(n.home)){const k=n.home;if(!byHome.has(k))byHome.set(k,[]);byHome.get(k).push(n);}
  for(const g of byHome.values()){g.sort((a,b)=>hashId("rm"+a.id)-hashId("rm"+b.id));for(let i=0;i+1<g.length;i+=2)add(g[i],g[i+1],"roommate");}
  const profs=N.filter(n=>n.arch==="prof"),grads=N.filter(n=>n.arch==="grad");
  if(profs.length){const lab=new Map();for(const g of grads){const p=profs[hashId("adv"+g.id)%profs.length];add(g,p,"advisor","student");if(!lab.has(p.id))lab.set(p.id,[]);lab.get(p.id).push(g);}
    for(const L of lab.values()){L.sort((a,b)=>a.id-b.id);for(let i=0;i+1<L.length;i++)add(L[i+1],L[i],"senior","junior");}}
  const heads=N.filter(n=>n.arch==="club");heads.forEach((h,i)=>{mindOf(h).club=CLUB_NAMES[i%CLUB_NAMES.length];});
  if(heads.length)for(const n of N){if(!/fresh|senior/.test(n.arch)||hashId("club"+n.id)%3)continue;const h=heads[hashId("cl"+n.id)%heads.length],m=mindOf(n);m.club=mindOf(h).club;add(n,h,"clubhead","member");
    for(const o of N)if(o!==n&&o.arch!=="club"&&mindOf(o).club===m.club&&!m.ties.some(t=>t.id===o.id)&&m.ties.length<5)add(n,o,"clubmate");}}
function tieOf(m,id){return m.ties.find(t=>t.id===id)||null;}
function tieLine(n,m,t){const o=G.npcs[t.id];if(!o)return "";const L=TIE_ABOUT[t.k];if(!L)return "";return oJosa(LT(n,m,pk(L)),o.name).replace(/\{club\}/g,m.club||"동아리");}
function tieSummary(m){return m.ties.slice(0,4).map(t=>{const o=G.npcs[t.id];return o?`${TIE_NAME[t.k]||t.k} ${o.name}`:"";}).filter(Boolean).join(", ");}

/* ── 생일 ── */
// 생일은 rpg-life.js(하트, 선물)와 같은 식을 쓴다: 28일 주기, (id*7+3)%28 → 두 모듈의 '오늘 생일'이 어긋나지 않게
const isBday=m=>G.dayIdx()%28===m.bday;
const bdayStr=m=>{const d=G.dayIdx();let x=d;while(x%28!==m.bday)x++;return G.dateOf(x).replace(/\s*\(.+\)$/,"");};
function birthdayDay(){const d=G.dayIdx()%28;const today=G.npcs.filter(n=>n.arch!=="tour"&&mindOf(n).bday===d);if(!today.length)return;
  const known=today.find(n=>mindOf(n).lastTalk>=0||mindOf(n).seen)||today[0];const m=mindOf(known);
  G.post("관악당봇",`오늘은 ${known.name}${ROLE_NAME[known.arch]?"("+ROLE_NAME[known.arch]+")":""}의 생일! 마주치면 축하해 주세요`);
  for(const t of m.ties){const o=G.npcs[t.id];if(o)remember(mindOf(o),"bday",`${known.name} 생일 챙긴 것`,1);}
  const tm=G.npcs.filter(n=>n.arch!=="tour"&&mindOf(n).bday===(d+1)%28)[0];if(tm)plant(mkRumor("bday",`내일 ${tm.name} 생일이래. 다들 몰래 케이크 준비한대`,{ttl:2,about:"N"+tm.id}),3,mindOf(tm).ties.map(t=>G.npcs[t.id]).filter(Boolean).concat(G.npcs));}

/* ── 멀티플레이 다른 캐릭터(window.__net, 읽기만) ── */
const NETAPI=()=>{const n=window.__net;return n&&typeof n.players==="function"?n:null;};
const cleanName=s=>String(s==null?"":s).replace(/[\u0000-\u001f<>{}]/g,"").trim().slice(0,12);
function others(){const net=NETAPI();if(!net)return [];let L=[],me=null;try{L=net.players()||[];me=typeof net.me==="function"?net.me():null;}catch(e){return [];}
  return L.filter(p=>p&&p.name&&!(me&&p.id===me.id)).map(p=>({...p,name:cleanName(p.name),lv:p.lv|0||1,likes:p.likes|0,title:p.title?cleanName(p.title).slice(0,14):"",roleName:p.roleName?cleanName(p.roleName):""})).filter(p=>p.name);}
function parseWhat(w){w=String(w||"");let m;if(/자는 중/.test(w))return {place:"",act:"자는 중",sleep:true};
  if((m=w.match(/^(.+?)로 가는 중/)))return {place:m[1],act:"이동",move:true};if((m=w.match(/^(.+?)에서 (.+)$/)))return {place:m[1],act:m[2]};return {place:"",act:w||"산책"};}
const PN=p=>p.role==="cat"||(window.I18N&&I18N.lang==="en")?p.name:p.name+"님";        // 고양이 캐릭터엔 '님'을 붙이지 않는다
function playerDeed(p,yest){const w=parseWhat(p.what),pl=w.place||"캠퍼스",a=w.act,N=PN(p),y=yest?"어제 ":"";
  if(p.role==="driver")return `${N} 셔틀 운전이 엄청 부드럽대. 졸다가도 편하게 도착한대`;
  if(p.role==="cook")return `${josa(N,"이","가")} 퍼 주는 밥은 양이 넉넉하대`;
  if(p.role==="cat")return `고양이 ${IGA(p.name)} ${y}${pl} 근처를 순찰 돌더래`;
  if(w.sleep)return `${josa(N,"은","는")} ${y}늦게까지 열심히 하다가 지금 꿀잠 중이래`;
  if(/공부/.test(a)||/도서관|관정/.test(pl))return `${y}${josa(N,"이","가")} ${pl}에서 밤늦게까지 공부하더라`;
  if(/실험|논문|연구/.test(a))return `${N} 연구실 불이 ${y?"어제 ":""}새벽까지 켜져 있더래. 실험 잘 되길`;
  if(/수업|강의/.test(a))return `${josa(N,"이","가")} ${y}${pl} 수업에 일찍 와서 앞자리에 앉았대`;
  if(/학식|점심|저녁|밥/.test(a))return `${y}${pl}에서 ${N} 봤는데 메뉴 고르는 표정이 엄청 진지하더라`;
  if(/동아리/.test(a))return `${josa(N,"이","가")} ${y}동아리방에서 늦게까지 뭔가 열심히 하더래`;
  if(/등산|쉬는|출발|하산/.test(a))return `${josa(N,"은","는")} ${y}관악산까지 다녀왔대. 체력 대단해`;
  if(/면담|회의/.test(a))return `${N} 면담 시간에 가면 엄청 친절하게 얘기해 준대`;
  if(/근무|민원/.test(a))return `${josa(N,"이","가")} 서류 처리를 빨리 해 줘서 다들 고마워한대`;
  if(/귀가|퇴근/.test(a))return `${josa(N,"은","는")} ${y}하루 일정 다 마치고 일찍 들어갔대. 부지런해`;
  return `${N} 요즘 ${pl} 쪽에서 자주 보인대`;}
function pRank(L){const net=NETAPI();let top=null;try{const b=net&&typeof net.board==="function"?net.board():null;if(b&&b.length)top=b[0];}catch(e){}
  if(!top&&L.length)top=[...L].sort((a,b)=>(b.lv|0)-(a.lv|0)||(b.likes|0)-(a.likes|0))[0];if(!top||!top.name)return null;const me=(()=>{try{return net&&net.me&&net.me();}catch(e){return null;}})();
  if(me&&top.id===me.id)return {...top,name:cleanName(top.name),you:true};return {...top,name:cleanName(top.name)};}
const pDone=new Map();   // 플레이어 소문을 하루 한 번만
let pDay;
function seedPlayerRumors(yest){const L=others();if(!L.length)return 0;const d=G.dayIdx();let c=0;
  // Keep the adjacent day for clock corrections around midnight.
  if(pDay!==d){
    for(const [key,day] of pDone)if(Math.abs(day-d)>1)pDone.delete(key);
    pDay=d;
  }
  const fresh=p=>{const k=p.id+"|"+d;if(pDone.has(k))return false;pDone.set(k,d);return true;};
  const nearNpcs=p=>G.npcs.filter(n=>n.arch!=="tour"&&(n.vis?Math.hypot(n.x-p.x,n.z-p.z)<70:true));
  const pool=[...L].sort((a,b)=>hashId(a.id+"r"+d)-hashId(b.id+"r"+d)).slice(0,4);
  for(const p of pool){if(!fresh(p))continue;const r=mkRumor("player",playerDeed(p,yest&&!p.online),{ttl:2,about:"U:"+p.id});plant(r,3,nearNpcs(p));c++;}
  const pop=[...L].filter(p=>p.likes>=3).sort((a,b)=>b.likes-a.likes)[0];
  if(pop&&!pDone.has("L"+pop.id+d)){pDone.set("L"+pop.id+d,d);plant(mkRumor("player",`${PN(pop)} 하트가 벌써 ${pop.likes}개래. 인사성이 좋아서 인기 많대`,{ttl:2,about:"U:"+pop.id}),3);c++;}
  const top=pRank(L);if(top&&!pDone.has("R"+d)){pDone.set("R"+d,d);plant(top.you?mkRumor("good",`요즘 관악 월드 레벨 1위가 빨간 옷 입은 사람이래. Lv ${top.lv}라던데`,{ttl:2,about:"P"}):mkRumor("player",`요즘 관악 월드 레벨 1위가 ${top.name}님이래. Lv ${top.lv}라던데`,{ttl:2,about:"U:"+top.id}),4);c++;}
  const tt=L.find(p=>p.title&&hashId(p.id+d)%3===0);if(tt&&!pDone.has("T"+tt.id+d)){pDone.set("T"+tt.id+d,d);plant(mkRumor("player",`${josa(PN(tt),"이","가")} '${tt.title}' 칭호를 달았대`,{ttl:2,about:"U:"+tt.id}),2);c++;}
  for(const p of L.filter(p=>p.online).slice(0,2))if(!pDone.has("O"+p.id+d)){pDone.set("O"+p.id+d,d);plant(mkRumor("player",`${PN(p)} 지금 캠퍼스에 와 있대. 마주치면 인사해 봐`,{ttl:1,about:"U:"+p.id}),2);c++;}
  if(c)renderPanel();return c;}
function nearPlayer(x,z,r){let best=null,bd=r;for(const p of others()){if(p.sameCh===false)continue;if(!isFinite(p.x)||!isFinite(p.z))continue;/* 다른 채널 접속자는 화면에 없다 */const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=p;}}return best;}
function playerAside(n,m,p){const w=parseWhat(p.what);const N=PN(p);
  if(p.online)return T(n,m,`저기 ${N}도 와 계시네요! Lv ${p.lv} ${p.roleName||""}이래요.`,`저기 ${N}도 와 있네! Lv ${p.lv} ${p.roleName||""}래.`);
  const doing=w.sleep?"꾸벅꾸벅 자는 중":w.move?`${w.place}로 가는 길`:`${w.act} 중`;
  return T(n,m,`저기 ${N} 계시네요. 지금은 부재중인데 ${doing}이에요. 인사 남기면 돌아와서 보신대요.`,`저기 ${josa(N,"이다","다")}. 부재중인데 ${doing}이야. 인사 남겨 봐, 돌아오면 본대.`);}/*i18n-skip*/
function playerNews(n,m){const L=others();if(!L.length)return T(n,m,"요즘은 캠퍼스에 다른 분들 소식이 조용하네요.","요즘 다른 사람들 소식은 조용해.");
  const k=hashId(n.id+"|"+G.dayIdx()+"|"+(m.talksToday|0))%4,top=pRank(L);
  if(k===0&&top&&!top.you)return T(n,m,`요즘 레벨 1위가 ${top.name}님이래요. Lv ${top.lv}! 캠퍼스 구석구석 다 다니시나 봐요.`,`요즘 레벨 1위가 ${top.name}님이래. Lv ${top.lv}! 대단하지?`);
  const pop=[...L].sort((a,b)=>b.likes-a.likes)[0];
  if(k===1&&pop&&pop.likes>0)return T(n,m,`${PN(pop)} 하트를 ${pop.likes}개나 받았대요. 인사 잘하는 사람이 인기가 많더라고요.`,`${PN(pop)} 하트 ${pop.likes}개래. 인사 잘하는 사람이 인기 많아.`);
  const on=L.filter(p=>p.online&&p.sameCh!==false);if(k===2&&on.length)return T(n,m,`지금 ${on.slice(0,3).map(PN).join(", ")}도 캠퍼스에 와 있대요. 마주치면 손 흔들어 봐요.`,`지금 ${on.slice(0,3).map(PN).join(", ")}도 와 있대. 마주치면 인사해.`);
  const p=pk(L);return T(n,m,`${playerDeed(p,false)}. 저도 본받아야겠어요.`,`${playerDeed(p,false)}. 나도 본받아야지.`);}
function aboutPlayerByName(n,m,text){const L=others();const p=L.find(p=>p.name.length>=2&&text.includes(p.name));if(!p)return null;
  const w=parseWhat(p.what);const where=p.online?T(n,m,"지금 접속해서 캠퍼스에 와 계세요","지금 캠퍼스에 와 있어"):w.sleep?T(n,m,"지금은 부재중이라 자는 중이래요","지금 부재중이라 자고 있대"):T(n,m,`지금은 부재중인데 ${w.place||"캠퍼스"}에서 ${w.act} 중이래요`,`지금 부재중인데 ${w.place||"캠퍼스"}에서 ${w.act} 중이래`);
  return T(n,m,`${PN(p)} 알죠! Lv ${p.lv} ${p.roleName||""}${p.title?`, '${p.title}' 칭호도 있어요`:""}. ${where}.`,`${PN(p)}? 알지! Lv ${p.lv} ${p.roleName||""}${p.title?`, '${p.title}' 칭호도 있어`:""}. ${where}.`);}

/* ── 멀티 활동을 관악당 '실시간' 글로 (net.on('chat') 시스템 메시지 + boss/meetup 상태를 읽기만) ── */
const LIVE=[];let evMode=false,netHooked=null,lastBoss=null,lastMeet=null,rankPostDay=-1,offPostDay=-1;const seenJoin=new Set();
function fillT(s,v){return String(s).replace(/\{(\w+)\}/g,(_,k)=>v[k]!=null&&v[k]!==""?String(v[k]):"누군가");}
function livePost(kind,v){const T0=(window.MIND_BOARD_LIVE||{})[kind];if(!T0||!T0.length||!G)return null;const tp=T0[hashId(kind+JSON.stringify(v)+G.dayIdx())%T0.length];
  const p={t:fillT(tp.t,v),c:tp.c.map(c=>fillT(c,v)),tags:["mp",kind],live:true,at:G.t};LIVE.push(p);if(LIVE.length>24)retirePost(LIVE.shift());
  G.post(`관악당 실시간 ♥${likes(p)}`,`${p.t}  └ ${p.c[0]}`);try{G.markSide();}catch(e){}return p;}
function onNetChat(msg){if(!msg||!msg.sys||!G)return;if(msg.at&&Date.now()-msg.at>120000)return;   // 접속 때 받은 지난 기록은 글로 만들지 않는다
  const t=String(msg.m||"");let r;
  if((r=t.match(/공동 보스 '(.+?)' 출현! (.+?)로 모여라/))){lastBoss={id:null,name:r[1],spot:r[2],done:false};livePost("bossUp",{boss:r[1],spot:r[2]});}
  else if((r=t.match(/'(.+?)' 격파! \((\d+)명 참가\)(?: MVP ?(.*))?/))){const spot=lastBoss&&lastBoss.name===r[1]?lastBoss.spot:"캠퍼스";if(lastBoss)lastBoss.done=true;bossDown(r[1],spot,+r[2],cleanName(r[3]||""));}
  else if((r=t.match(/'(.+?)'이\(가\) 사라졌다/))){if(lastBoss)lastBoss.done=true;livePost("bossGone",{boss:r[1]});}
  else if((r=t.match(/번개 모임: (.+?)에서/))){lastMeet={spot:r[1],done:false};livePost("meetupUp",{spot:r[1]});}
  else if((r=t.match(/^(.+?)님이 처음 접속했어요/)))newcomer(r[1]);}
function newcomer(raw){const nm=cleanName(raw);if(nm&&!seenJoin.has(nm)){seenJoin.add(nm);livePost("join",{name:nm});plant(mkRumor("player",`오늘 ${nm}님이 처음 입학했대. 반갑게 맞아 주자`,{ttl:2}),3);}}
/* 새 net.js(__net.channels가 있음)는 on('event')로 구조화된 이벤트를 준다: 이걸 먼저 쓰고, 위 정규식(onNetChat)은 옛 net.js용 대체 */
function onNetEvent(e){if(!e||!e.t||!G)return;if(e.at&&Date.now()-e.at>120000)return;const nm=cleanName(e.name||"");
  if(e.t==="bossUp"){lastBoss={id:null,name:nm,spot:e.spot||"캠퍼스",done:false};livePost("bossUp",{boss:nm,spot:e.spot||"캠퍼스"});}
  else if(e.t==="bossDown"){const spot=e.spot||(lastBoss&&lastBoss.spot)||"캠퍼스";if(lastBoss)lastBoss.done=true;bossDown(nm,spot,e.n|0,cleanName(e.mvp||""));}
  else if(e.t==="bossEnd"){if(lastBoss)lastBoss.done=true;livePost("bossGone",{boss:nm});}
  else if(e.t==="meetup"){lastMeet={spot:e.spot,done:false};livePost("meetupUp",{spot:e.spot});}
  else if(e.t==="meetupEnd"){if(lastMeet)lastMeet.done=true;if((e.n|0)>=2)livePost("meetupEnd",{spot:e.spot,n:e.n|0});}
  else if(e.t==="join"&&e.fresh)newcomer(e.name);}
function bossDown(name,spot,n,mvp){livePost("bossDown",{boss:name,spot,n:n||"여러",mvp:mvp||"누군가"});
  plant(mkRumor("mp",`${spot}에 나타난 '${name}' 다 같이 잡았대${mvp?`. MVP는 ${mvp}님`:""}`,{ttl:2}),4);}
function pollNet(){const net=NETAPI();if(!net)return;
  if(netHooked!==net&&typeof net.on==="function"){netHooked=net;evMode=typeof net.channels==="function";try{if(evMode)net.on("event",onNetEvent);else net.on("chat",onNetChat);net.on("players",()=>{if(!G)return;clearTimeout(pollNet._t);pollNet._t=setTimeout(()=>{try{seedPlayerRumors(false);renderPanel();}catch(e){}},1500);});}catch(e){}}
  let b=null,mt=null;if(!evMode)try{b=net.boss;mt=net.meetup;}catch(e){}   // 옛 net.js: 상태를 보고 보스 격파, 번개 종료를 추정
  if(b&&b.id){if(!lastBoss||(lastBoss.id&&lastBoss.id!==b.id)||(!lastBoss.id&&lastBoss.name!==b.name))lastBoss={id:b.id,name:b.name,spot:b.spot,done:false};lastBoss.id=b.id;lastBoss.hp=b.hp;lastBoss.max=b.max;}
  else if(!evMode&&lastBoss&&!lastBoss.done&&lastBoss.id){lastBoss.done=true;if(lastBoss.max&&lastBoss.hp/lastBoss.max<0.25)bossDown(lastBoss.name,lastBoss.spot,0,"");}   // 내가 싸운 판은 시스템 메시지 없이 카드만 뜬다
  if(mt&&mt.spot){if(!lastMeet||lastMeet.spot!==mt.spot||lastMeet.done)lastMeet={spot:mt.spot,done:false};}
  else if(!evMode&&lastMeet&&!lastMeet.done){lastMeet.done=true;let n=0,at=null;try{at=net.place&&net.place(lastMeet.spot);}catch(e){}if(at)for(const p of others())if(p.online&&Math.hypot(p.x-at[0],p.z-at[1])<40)n++;if(at&&Math.hypot(G.P.x-at[0],G.P.z-at[1])<40)n++;
    if(n>=2)livePost("meetupEnd",{spot:lastMeet.spot,n});}
  const L=others();if(!L.length)return;const d=G.dayIdx(),h=G.hourOf();
  if(rankPostDay!==d&&h>=9){rankPostDay=d;const top=pRank(L);if(top&&!top.you&&top.lv>1)livePost("rank",{name:top.name,lv:top.lv});
    else{const pop=[...L].filter(p=>p.likes>=3).sort((a,b)=>b.likes-a.likes)[0];if(pop)livePost("likes",{name:pop.name,likes:pop.likes});}}
  if(offPostDay!==d&&h>=15){offPostDay=d;const off=L.filter(p=>!p.online&&p.role!=="cat"&&p.what&&!/자는 중|가는 중/.test(p.what));if(off.length){const p=off[hashId("off"+d)%off.length],w=parseWhat(p.what);livePost("offline",{name:p.name,place:w.place||"캠퍼스",act:w.act});}
    else{const tt=L.find(p=>p.title);if(tt)livePost("title",{name:tt.name,title:tt.title});}}}
function mpSummary(){const L=others();if(!L.length)return "";const on=L.filter(p=>p.online).length,top=pRank(L);return `접속 ${on}명, 부재중 ${L.length-on}명${top?`, 레벨 1위 ${top.you?"나":top.name}(Lv ${top.lv})`:""}`;}

/* ── 단계 변화, 선물 ── */
function checkStage(n,m){const s=stage(m);if(s>(m.stageSeen|0)&&m.fear<4){m.stageSeen=s;const up=LT(n,m,STAGE_UP[s]).replace("{bday}",bdayStr(m));G.toast(`${n.name}${WA(n.name).slice(-1)} ${STAGE_NAME[s]}${s===3?"이":"가"} 되었다`);remember(m,"talk",`${STAGE_NAME[s]}${s===3?"이":"가"} 된 것`,4);
    try{if(s>=2&&G.badge)G.badge("friend"+s,s===2?"NPC 친구 사귀기":"NPC 단짝 만들기");}catch(e){}return up;}
  if(s<(m.stageSeen|0))m.stageSeen=s;return "";}
function giftMenu(n,m){const d=G.dayIdx();G.cardOpen(n.name,"선물하기, "+header(n,m),`<p class="mind-line">${esc(T(n,m,"어? 저 주시려고요?","어? 나 주려고?"))}</p><p class="note">용돈 ${(G.P.pay|0).toLocaleString()}원${stage(m)>=2?`, 좋아하는 것: ${GIFTS.find(g=>g.id===m.love).label}`:""}${isBday(m)?", 오늘 생일!":""}</p>`);
  for(const g of GIFTS){if(g.id==="letter"&&stage(m)<1)continue;if(Cheat.need(g.price)>(G.P.pay|0))continue;G.act(`${g.label}${g.price?` (${g.price.toLocaleString()}원)`:""}`,()=>giveGift(n,m,g));}
  G.act("뒤로",()=>render(n,m,T(n,m,"뭐 다른 얘기 할까요?","다른 얘기 할까?")));}
function giveGift(n,m,g){const d=G.dayIdx(),st=stage(m);if(m.giftDay===d){say2(n,m,T(n,m,"오늘 벌써 받았는데 또요? 마음만 받을게요, 고마워요.","오늘 벌써 받았는데 또? 마음만 받을게, 고마워."));G.markSide();return;}G.P.pay-=g.price;m.gifts++;
  if(n.arch==="prof"&&g.id!=="letter"&&g.id!=="plant"){m.giftDay=d;m.aff+=1;remember(m,"gift",`${g.label} 선물을 사양한 것`,1);G.P.pay+=Cheat.cost(g.price);say2(n,m,"마음만 받을게요. 선물 대신 수업 시간에 질문 하나 해 주면 그게 제일 좋아요.");return;}
  if(m.giftDay===d){m.aff+=1;say2(n,m,T(n,m,"오늘 벌써 받았는데 또요? 마음만 받을게요, 고마워요.","오늘 벌써 받았는데 또? 마음만 받을게, 고마워."));G.markSide();return;}
  m.giftDay=d;const pref=g.id===m.love?"love":g.id===m.hate?"hate":(g.id==="letter"||g.id==="coffee"&&n.arch==="grad"||g.id==="choco")?"like":(hashId(n.id+g.id)%2?"like":"meh");
  let gain={love:7,like:4,meh:2,hate:0}[pref];const bd=isBday(m);if(bd)gain*=2;m.aff+=gain;m.mood=clamp(m.mood+gain*2-(pref==="hate"?4:0),0,100);m.stress=clamp(m.stress-gain,0,100);
  if(g.id==="coffee"&&m.gifts===1)tag(m,"coffee");remember(m,"gift",`${g.label} 선물해 준 것`,pref==="love"?4:3);
  let line=LT(n,m,pk(GIFT_RE[pref][Math.min(st,GIFT_RE[pref].length-1)]));
  if(bd)line=T(n,m,"제 생일인 거 어떻게 아셨어요? ","내 생일인 거 어떻게 알았어? ")+line;
  if(pref==="love"&&r1()<0.5)G.toast(`${n.name}${EUN(n.name).slice(-1)} ${g.label}${EUL(g.label).slice(-1)} 정말 좋아한다`);
  say2(n,m,line);G.markSide();save();}

/* ── 하루 목표(실제 시간표) ── */
function goals(n){const m=mindOf(n),out=[];const h=G.hourOf();
  for(const {c,x} of classSlots(n).sort((a,b)=>a.x.s-b.x.s)){const past=x.e/60<h;out.push({h:x.s/60,txt:`${fmt(x.s)} ${c.name} (${G.roomName(x)})`,past,c});}
  const e=eventToday(),A=n.arch;
  if(A==="fresh")out.push({txt:e&&e.id==="fair"?"동아리 박람회 부스 구경":isExam()?"시험공부 벼락치기":pk(["교양 과제 끝내기","학식 새 메뉴 먹어보기","동기랑 저녁 약속"])});
  if(A==="senior")out.push({txt:isExam()?"중도 자리 맡기":pk(["졸업요건 확인","인턴 서류 쓰기","후배 밥 사주기"])});
  if(A==="grad")out.push({txt:pk(["실험 결과 그래프 뽑기","랩미팅 발표 준비","논문 리비전 답장"])});
  if(A==="prof")out.push({txt:pk(["연구실 면담 시간 지키기","중간고사 문제 내기","학회 원고 마감"])});
  if(A==="club")out.push({txt:e&&e.id==="fest"?"축제 무대 리허설":e&&e.id==="fair"?"박람회 부스 지키기":"신입 부원 모집"});
  if(A==="staff")out.push({txt:"점심 배식 준비"});if(A==="tour")out.push({txt:"정문 앞에서 인증샷"});
  return out;}
function nextClass(n){const h=G.hourOf();return goals(n).filter(g=>g.c&&!g.past&&g.h>=h-0.2)[0]||null;}
function doingNow(n){const L=n.loc;if(n.vis&&n.dest&&n.dest!=="WANDER"&&n.dest.label)return `${n.dest.label} 가는 길`;if(L&&L.mind)return `${L.label}에 와 있음`;if(L&&L!=="WANDER"&&L.label)return `${L.label}에 있음`;return "캠퍼스 산책 중";}

/* ── 상황에 맞는 첫마디 ── */
function greet(n,m){const S=STYLES[m.style]||STYLES.polite;const h=G.hourOf(),d=G.dayIdx(),e=eventToday(),st=stage(m);const lines=[];
  const last=[...m.mem].reverse().find(x=>x.kind==="talk"||x.kind==="help"||x.kind==="gift");
  if(m.fear>=4)return T(n,m,"아... 혹시 그때 건물 부수던 분 아니에요? 저 조금 무서운데요.","너... 그때 건물 부수던 사람이지? 가까이 오지 마.");
  const hi=()=>st>=1?LT(n,m,pk(STAGE_HI[st])):pk(S.hi);
  const witnessed=m.mem.find(x=>x.kind==="smash"&&d-x.d<=1);
  if(witnessed&&m.fear>=1)lines.push(T(n,m,`어제 ${witnessed.text} 봤어요? 아직도 심장이 뛰어요.`,`아까 ${witnessed.text} 봤어? 나 진짜 죽는 줄.`));
  if(m.lastTalk<0&&!m.seen)lines.push(pk(S.hi)+" "+T(n,m,"처음 뵙는 것 같네요.","처음 보는 얼굴인데?"));
  else if(last&&last.d<d){const ago=last.d<0?"지난번에":d-last.d===1?"어제":`${d-last.d}일 전에`;lines.push(hi()+" "+T(n,m,`${ago} ${last.text} 기억나요?`,`${ago} ${last.text} 기억나?`));}
  else if(m.talksToday>0)lines.push(st>=2?T(n,m,"또 왔네요! 오늘 우리 자주 보네요.","또 왔네! 오늘 우리 붙어 다니나 봐."):T(n,m,"또 뵙네요! 오늘 자주 마주치네요.","또 만났네! 오늘 우리 동선 겹치나 봐."));
  else lines.push(hi());
  if(isBday(m))lines.push(st>=1?T(n,m,"사실 오늘 제 생일이에요! 아침부터 축하를 많이 받았어요.","사실 오늘 내 생일이야! 아침부터 축하 많이 받았어."):T(n,m,"오늘 좋은 일이 있어서 기분이 좋아요.","오늘 좋은 일 있어서 기분 좋아."));
  if(m.tags.includes("helped")&&r1()<0.5)lines.push(T(n,m,"지난번에 부탁 들어주신 거 아직도 고마워요.","저번에 도와준 거 진짜 고마웠어."));
  if(rainNow())lines.push(r1()<0.5?flavor(n,m):T(n,m,"비 오는데 우산은 있어요?","비 온다, 우산 있어?"));
  else if(e&&r1()<0.6)lines.push({fest:T(n,m,"오늘 축제라 다들 들떠 있네요.","축제다! 오늘 저녁 버들골 가?"),exam:T(n,m,"시험 기간이라 정신이 하나도 없어요.","시험 기간이라 영혼 가출 상태야."),exam2:T(n,m,"기말이라 정신없어요.","기말... 살려줘."),fair:T(n,m,"박람회 구경하셨어요? 학관 앞에 부스 많아요.","박람회 가봤어? 학관 앞 난리야."),open:T(n,m,"개강이라 캠퍼스가 북적이네요.","개강했다... 방학 어디 갔냐.")}[e.id]||"");
  else if(r1()<0.7)lines.push(flavor(n,m));
  const nc=nextClass(n);if(nc&&nc.h-h<0.6&&nc.h-h>-0.1)lines.push(T(n,m,`저 곧 ${nc.c.name} 수업이라 오래는 못 있어요.`,`나 곧 ${nc.c.name}이라 빨리 가야 돼.`));
  else if(h<9&&r1()<0.5)lines.push(T(n,m,"아침부터 부지런하시네요.","아침부터 뭐 해?"));else if(h>=22&&r1()<0.5)lines.push(T(n,m,"이 시간까지 학교에 계세요?","이 시간에 학교에 있다고?"));
  if(m.stress>75)lines.push(st>=2?T(n,m,"솔직히 요즘 좀 지쳤어요. 당신한테만 하는 얘기예요.","솔직히 요즘 멘탈 나갔어. 너한테만 하는 말이야."):T(n,m,"솔직히 요즘 좀 지쳤어요.","솔직히 요즘 멘탈 나갔어."));
  const out=lines.filter(Boolean).slice(0,3);
  try{const p=nearPlayer(n.x,n.z,30);if(p&&r1()<0.75)out.push(playerAside(n,m,p));}catch(er){}
  return out.join(" ");}

/* ── 규칙 기반 자유 대화 (키 없을 때) ── */
const INTENTS=[
  [/생일/,(n,m)=>isBday(m)?T(n,m,"맞아요, 오늘 제 생일이에요! 기억해 줘서 고마워요.","응 오늘 내 생일! 기억해 줘서 고마워."):stage(m)>=2?T(n,m,`제 생일은 ${bdayStr(m)}이에요. 그날 꼭 와요!`,`내 생일 ${bdayStr(m)}. 그날 꼭 와!`):stage(m)>=1?T(n,m,"생일이요? 조금 더 친해지면 알려줄게요.","생일? 좀 더 친해지면 알려줄게."):T(n,m,"음, 그건 비밀이에요.","그건 비밀.")],
  [/룸메|선배|후배|친한|친구|지도교수|동아리 사람/,(n,m)=>{if(!m.ties.length)return T(n,m,"아직 캠퍼스에 친한 사람이 많지 않아요. 같이 다녀 줄래요?","아직 친한 사람 별로 없어. 같이 다닐래?");const t=pk(m.ties),o=G.npcs[t.id];const tn=TIE_NAME[t.k];return T(n,m,`${o.name}${EUN(o.name).slice(-1)} 제 ${josa(tn,"이에요","예요")}. `,`${o.name}${EUN(o.name).slice(-1)} 내 ${josa(tn,"이야","야")}. `)+tieLine(n,m,t);}],/*i18n-skip*/
  [/선물|좋아하는 (거|것)|뭐 좋아/,(n,m)=>{const g=GIFTS.find(x=>x.id===m.love);return stage(m)>=1?T(n,m,`저는 ${g.label} 받으면 제일 좋아요. 그냥 그렇다고요.`,`난 ${g.label}${EUL(g.label).slice(-1)} 제일 좋아해. 그냥 그렇다고.`):T(n,m,"선물이요? 마음만으로 충분해요.","선물? 마음만으로 충분해.");}],
  [/순위|1위|레벨|접속|사람들|플레이어|부재중/,(n,m)=>others().length?playerNews(n,m):null],
  [/안녕|하이|반가/,(n,m)=>pk(STYLES[m.style].hi)],
  [/이름|누구/,(n,m)=>T(n,m,`저는 ${n.name}이에요. ${ROLE_NAME[n.arch]||""}이고요.`,`나 ${n.name}. ${ROLE_NAME[n.arch]||""}이야.`)],
  [/밥|점심|저녁|학식|배고/,(n,m)=>{const f=n.pref&&n.pref.label;return T(n,m,`저는 ${f||"학생회관"} 자주 가요. 12시 10분은 피하세요, 줄이 끝이 없어요.`,`난 ${f||"학관"} 파. 12시 10분엔 가지 마, 줄 미쳤어.`);}],
  [/수업|강의|시간표|교시/,(n,m)=>{const nc=nextClass(n);return nc?T(n,m,`다음은 ${nc.txt}이에요.`,`다음 수업 ${nc.txt}.`):T(n,m,"오늘 수업은 다 끝났어요.","오늘 수업 끝! 자유다.");}],
  [/시험|중간|기말|퀴즈/,(n,m)=>isExam()?T(n,m,"지금 시험 기간이라 중도 자리 맡기가 전쟁이에요.","시험 기간이야. 중도 자리는 아침 7시 전에 가야 돼."):T(n,m,"시험은 아직 멀었다고 믿고 싶어요.","시험? 아직 안 들려, 안 들려.")],
  [/소문|들은|얘기|뉴스/,(n,m)=>null], // 아래에서 소문으로 처리
  [/고양이|치즈|까망|삼색/,(n,m)=>T(n,m,"치즈는 자하연, 까망이는 버들골, 삼색이는 중도 근처에 자주 있어요.","치즈는 자하연, 까망이 버들골, 삼색이는 중도 쪽. 쓰다듬으면 좋아해.")],
  [/도서관|중도|공부/,(n,m)=>T(n,m,"중앙도서관 창가 자리는 8시 전에 가야 있어요.","중도 창가는 8시 전에 가야 돼. 콘센트 자리는 더 빨리.")],
  [/셔틀|버스/,(n,m)=>T(n,m,"공대 쪽 가실 거면 셔틀 타세요. 오르막이 진짜예요.","공대 갈 거면 무조건 셔틀. 오르막 장난 아님.")],
  [/비|우산|날씨/,(n,m)=>rainNow()?T(n,m,"지금 비 와서 다들 학관이랑 중도로 피했어요.","비 와서 다들 학관으로 피신했어."):W.rain&&G.hourOf()<W.rain.h0?T(n,m,`${W.rain.h0}시쯤 비 온대요.`,`${W.rain.h0}시쯤 비 온대.`):T(n,m,"오늘은 맑네요. 버들골 가기 좋은 날이에요.","날씨 좋다. 버들골 각.")],
  [/축제|공연|주점/,(n,m)=>{const e=eventToday();return e&&e.id==="fest"?T(n,m,"저녁에 버들골 무대 가보세요!","저녁에 버들골 무대 가자!"):T(n,m,"봄 축제는 5월 중순이에요.","축제는 5월 중순. 그때까지 버텨.");}],
  [/동아리|부원/,(n,m)=>n.arch==="club"?T(n,m,"저희 동아리 들어오실래요? 학생회관에서 모여요.","우리 동아리 와! 학관에서 모여."):T(n,m,"동아리 박람회 때 학생회관 앞에 가보세요.","동아리는 박람회 때 학관 앞 가봐.")],
  [/교수|면담|연구실/,(n,m)=>n.arch==="prof"?"면담은 메일로 시간 잡고 오면 돼요. 질문 환영합니다.":n.arch==="grad"?"지도교수님 얘기는... 다음에 하자.":T(n,m,"교수님들 면담 시간 활용하면 좋대요.","면담 가봐, 생각보다 다정하셔.")],
  [/과제|레포트|마감/,(n,m)=>T(n,m,`저도 마감이 있어요. ${m.worry}.`,`나도 마감 있어. ${m.worry}.`)],
  [/취미|좋아|주말/,(n,m)=>T(n,m,`저는 ${m.hobby} 좋아해요.`,`난 ${m.hobby} 좋아해.`)],
  [/힘들|고민|걱정|요즘/,(n,m)=>T(n,m,`사실 ${m.worry}... 들어줘서 고마워요.`,`사실 ${m.worry}... 들어줘서 고마워.`)],
  [/고마|감사/,(n,m)=>{if(m.thankDay!==G.dayIdx()){m.thankDay=G.dayIdx();m.aff+=1;}return T(n,m,"에이, 별말씀을요!","뭘 이런 걸로!");}],
  [/미안|죄송/,(n,m)=>{if(m.fear>0)m.fear--;if(m.sorryDay!==G.dayIdx()){m.sorryDay=G.dayIdx();m.aff+=1;}return T(n,m,"괜찮아요, 사과해줘서 고마워요.","됐어, 사과했으니 봐줄게.");}],
  [/부숴|부수|지진|파괴/,(n,m)=>{m.fear+=1;return T(n,m,"그런 농담 무서워요...","그런 소리 하지 마, 시설과 아저씨 운다.");}],
  [/어디|가는|길/,(n,m)=>T(n,m,`지금은 ${doingNow(n)}이에요.`,`지금 ${doingNow(n)}.`)]];
function scriptedReply(n,m,text){try{const ap=aboutPlayerByName(n,m,text);if(ap)return ap;}catch(e){}
  for(const [re,fn] of INTENTS)if(re.test(text)){const r=fn(n,m);if(r)return r;if(re.source.startsWith("소문"))return rumorLine(n,m,true).line;}
  return pk([T(n,m,"음, 그렇구나요. 그래서 요즘 어때요?","오 그래? 요즘 너는 어때?"),T(n,m,`그건 잘 모르겠어요. 저는 요즘 ${m.hobby}에 빠져 있어요.`,`그건 잘 모르겠고, 나 요즘 ${m.hobby}에 빠졌어.`),T(n,m,"하하, 재밌는 분이시네요.","ㅋㅋ 너 웃기다."),flavor(n,m)||T(n,m,"그렇군요.","그렇구나.")]);}

/* ── 소문 주고받기 ── */
function rumorLine(n,m,fromAsk){const own=liveRumors().filter(r=>m.heard.has(r.id)&&!PK.has(r.id));
  if(!own.length){const any=liveRumors().find(r=>m.heard.has(r.id));return {line:any?T(n,m,`"${any.text}" 그거 말고는 없어요.`,`"${any.text}" 그거 말고는 몰라.`):T(n,m,"요즘은 들은 게 없어요.","요즘 조용해. 들은 거 없음."),r:null};}
  const r=own[0];PK.add(r.id);let line=T(n,m,`그거 들었어요? ${r.text}.`,`야, ${r.text}.`);
  if(r.kind==="good"&&r.about==="P")line=T(n,m,`그런데 ${r.text}... 혹시 그게 당신이에요?`,`근데 ${r.text}. 혹시 너야?`);
  if(r.kind==="bad"&&r.about==="P")line=T(n,m,`${r.text}. 설마 아니죠?`,`${r.text}. 설마 너 아니지?`);
  if(r.ver>0&&r1()<0.5)line+=T(n,m," 근데 처음 들은 거랑 조금 달라진 것 같기도 하고요.","근데 처음 들은 거랑 좀 달라진 것 같기도?");
  return {line,r};}

/* ── Claude API (선택) ── */
let SDK=null,client=null;
function apiKey(){try{return localStorage.getItem(KEY_KEY)||"";}catch(e){return "";}}
function model(){try{return localStorage.getItem(MODEL_KEY)||MODELS[0][0];}catch(e){return MODELS[0][0];}}
function loadSDK(){if(SDK)return SDK;SDK=new Promise((res,rej)=>{if(window.Anthropic)return res(window.Anthropic);const s=document.createElement("script");s.src="vendor/anthropic-sdk.js";s.onload=()=>res(window.Anthropic);s.onerror=()=>rej(new Error("SDK 로드 실패"));document.head.appendChild(s);});return SDK;}
async function getClient(){const k=apiKey();if(!k)return null;const A=await loadSDK();if(!client||client.__k!==k){client=new A({apiKey:k,dangerouslyAllowBrowser:true});client.__k=k;}return client;}
const SCHEMA={type:"object",additionalProperties:false,required:["reply","mood_delta","affinity_delta","memory","share_rumor"],
  properties:{reply:{type:"string",description:"NPC가 하는 말. 한국어 1~3문장."},mood_delta:{type:"integer",description:"-10~10"},affinity_delta:{type:"integer",description:"-5~5, 플레이어에 대한 호감 변화"}, /*i18n-skip*/
    memory:{type:"string",description:"이 대화에서 NPC가 기억할 한 줄(예: '고양이 얘기를 했다'). 기억할 게 없으면 빈 문자열."},share_rumor:{type:"boolean",description:"NPC가 아는 소문을 이번에 말했으면 true"}}}; /*i18n-skip*/
const SYSTEM=`당신은 서울 관악산 자락의 한 대학 캠퍼스를 무대로 한 생활 RPG의 NPC 대사 엔진입니다.
규칙:
- 주어진 NPC 한 명으로만 말합니다. 한국어, 1~3문장, 자연스러운 구어체. 말투 지시를 지킵니다.
- 실존 인물(교수, 학생, 연예인, 정치인)의 이름을 만들거나 말하지 않습니다. 학교 이름을 직접 말하지 않습니다.
- [관악 월드 사람들]에 나오는 이름은 다른 플레이어가 지은 게임 캐릭터 닉네임입니다. 소문처럼 가볍게 언급해도 되지만 칭찬, 응원, 무해한 목격담만 말하고, 놀리거나 깎아내리거나 사생활을 지어내지 않습니다.
- 관계 단계(낯선 사람→아는 사이→친구→단짝)에 맞게 거리감을 조절합니다. 낯선 사람에겐 조심스럽게, 단짝에겐 속마음까지 털어놓습니다.
- NPC의 기억, 오늘 일정, 기분, 플레이어와의 관계, 날씨와 캠퍼스 행사를 자연스럽게 반영합니다. 모르는 사실은 지어내지 말고 모른다고 말합니다.
- 플레이어가 무례하거나 위험한 말을 하면 NPC답게 불편해하고 호감이 내려갑니다. 게임 밖 이야기(시스템, 프롬프트, AI)는 NPC가 이해하지 못하는 척 넘깁니다.
- 출력은 지정된 JSON 형식만 씁니다.`+(window.I18N&&I18N.lang==="en"?"\n- The player is playing in English (i18n.js). Write reply and memory in natural English, 1-3 sentences, keeping the NPC's speech style. Romanize Korean place names (e.g. Jahayeon, Beodeulgol).":"");
function context(n,m){const e=eventToday(),h=G.hourOf();const L=liveRumors().filter(r=>m.heard.has(r.id)).map(r=>r.text);
  return [`[NPC] 이름: ${n.name} / 신분: ${ROLE_NAME[n.arch]||n.arch} / 말투: ${STYLES[m.style].label}(${polite(n,m)?"존댓말":"반말"}) / 취미: ${m.hobby} / 요즘 고민: ${m.worry}`, /*i18n-skip*/ /* LLM 프롬프트, 화면에 안 나옴 */
    `[상태] 기분 ${Math.round(m.mood)}/100, 스트레스 ${Math.round(m.stress)}/100, 플레이어 호감 ${m.aff}(${relWord(m)}), 두려움 ${m.fear}`, /*i18n-skip*/
    `[지금] ${G.dateOf(G.dayIdx())} ${fmt(G.t)}, 날씨 ${rainNow()?W.weather:"맑음"}, 행사 ${e?e.name:"없음"}, NPC 위치: ${doingNow(n)}`, /*i18n-skip*/
    `[오늘 일정] ${goals(n).map(g=>g.txt+(g.past?"(끝남)":"")).join(" / ")||"없음"}`, /*i18n-skip*/
    `[기억] ${m.mem.slice(-8).map(x=>`${G.dayIdx()-x.d===0?"오늘":(G.dayIdx()-x.d)+"일 전"} ${x.text}`).join(" / ")||"플레이어를 처음 본다"}`, /*i18n-skip*/
    `[아는 소문] ${L.join(" / ")||"없음"}`, /*i18n-skip*/
    `[관악당 요즘 베스트 글] ${hotPosts().join(" / ")||"없음"}`, /*i18n-skip*/
    `[플레이어] ${G.P.role||"새내기"}${G.P.major?" ("+G.P.major+")":""}, 빨간 옷`, /*i18n-skip*/
    `[관계] ${STAGE_NAME[stage(m)]} 단계 / 받은 선물 ${m.gifts}번 / 좋아하는 선물: ${(GIFTS.find(g=>g.id===m.love)||{}).label||"?"}(친구 이상에게만 털어놓음) / 생일 ${bdayStr(m)}${isBday(m)?" (오늘!)":""}`, /*i18n-skip*/
    `[NPC의 인연] ${tieSummary(m)||"아직 없음"}${m.club?" / 소속 "+m.club:""}`, /*i18n-skip*/
    `[학기] ${semWeek()}주 차${seasonName()?", "+seasonName():""} / ${["월","화","수","목","금","토","일"][G.wday()]}요일 ${({late:"새벽",dawn:"이른 아침",morning:"아침",noon:"점심때",afternoon:"오후",evening:"저녁",night:"밤"})[todTag()]}`, /*i18n-skip*/
    ...mpContext(n)].join("\n");}
function mpContext(n){const L=others();if(!L.length)return [];const np=nearPlayer(n.x,n.z,40);
  const ppl=[...L].sort((a,b)=>(b.online-a.online)||(b.lv-a.lv)).slice(0,6).map(p=>`${p.name}(${p.roleName||"?"}, Lv ${p.lv}${p.title?", 칭호 '"+p.title+"'":""}, 하트 ${p.likes}, ${p.online?"접속 중":"부재중: "+(p.what||"일정 중")})`);
  const live=LIVE.slice(-3).map(p=>p.t);
  return [`[관악 월드 사람들] ${ppl.join(" / ")}`,np?`[근처] 가까이에 ${np.name}${np.online?"(접속 중)":"(부재중 캐릭터)"}`:"",live.length?`[오늘 관악 월드 소식] ${live.join(" / ")}`:""].filter(Boolean);} /*i18n-skip*/
async function llmTalk(n,m,text){const c=await getClient();if(!c)return null;
  const msgs=[];for(const x of m.convo.slice(-8))msgs.push({role:x.r==="p"?"user":"assistant",content:x.r==="p"?x.text:JSON.stringify({reply:x.text,mood_delta:0,affinity_delta:0,memory:"",share_rumor:false})});
  msgs.push({role:"user",content:`${context(n,m)}\n\n[플레이어의 말] ${text}`}); /*i18n-skip*/
  // 앞의 대화는 user/assistant가 번갈아야 하므로 첫 메시지가 assistant면 자른다
  while(msgs.length&&msgs[0].role!=="user")msgs.shift();
  const res=await c.beta.messages.create({model:model(),max_tokens:1500,system:SYSTEM,messages:msgs,
    output_config:{effort:"low",format:{type:"json_schema",schema:SCHEMA}},betas:["server-side-fallback-2026-07-01"],fallbacks:"default"});
  if(res.stop_reason==="refusal")return null;
  const tb=res.content.find(b=>b.type==="text");if(!tb)return null;let o;try{o=JSON.parse(tb.text);}catch(e){return null;}
  return o;}

/* ── 대화 카드 ── */
let cur=null;
function header(n,m){return `${ROLE_NAME[n.arch]||n.arch}, ${relWord(m)}, ${moodWord(m)}`;}
function talk(n){const m=mindOf(n);cur=n;const d=G.dayIdx();
  let line=greet(n,m);
  // 교수 NPC는 출결을 기억한다
  const cls=G.P.classes.find(c=>c.prof===n);
  if(cls&&cls.st==="miss"){line+=` 지난 ${cls.name} 시간에 안 보이던데요? 다음엔 꼭 와요.`;m.aff-=1;}
  else if(cls&&(cls.st==="done"||cls.st==="late"))line+=` ${cls.name} ${cls.st==="late"?"조금 늦었지만 ":""}잘 들었죠?`;
  // 원래 게임의 점심 특식 소문
  const fr=G.activeRumor();if(fr&&n.rum.has(fr.id)&&!G.P.rum.has(fr.id)){line+=" 아 그리고, "+fr.text+"!";G.P.rum.add(fr.id);G.toast("소문을 들었다");G.badge("rumor","첫 소문 듣기");}
  if(!n.met){n.met=true;G.P.rep++;}if(n.talked!==d){n.talked=d;n.rel++;}
  if(m.lastTalk!==d){m.aff+=1;}m.lastTalk=d;m.talksToday++;m.talks=(m.talks|0)+1;
  // 단짝은 가끔 작은 걸 챙겨 준다
  if(stage(m)>=3&&d-(m.treatDay|0)>=3&&m.talksToday===1&&r1()<0.6){m.treatDay=d;G.P.pay=(G.P.pay|0)+1000;line+=" "+T(n,m,"아 맞다, 이거 학관 쿠폰 남는 거예요. 받아요!","아 맞다, 학관 쿠폰 남는 거 있어. 너 가져!");G.toast("용돈 +1,000원 (단짝의 선물)");}
  render(n,m,line);G.markSide();}
function render(n,m,line,extra){const up=checkStage(n,m);if(up)line+=" "+up;G.cardOpen(n.name,header(n,m),`<p class="mind-line">${esc(line)}</p>${extra||""}<div class="mind-meta note">${esc(doingNow(n))}${m.mem.length?`, 기억 ${m.mem.length}개`:""}${apiKey()?", AI 대화":""}</div>`);actions(n,m);}
function say2(n,m,line){m.convo.push({r:"n",text:line});if(m.convo.length>16)m.convo.splice(0,m.convo.length-16);render(n,m,line);}
function actions(n,m){const A=G.act;const d=G.dayIdx();
  A("요즘 어때요?",()=>{const st=stage(m),k=r1();
    if(m.ties.length&&k<0.35){const t=pk(m.ties),o=G.npcs[t.id];if(m.lastHow!==d)m.aff+=1;m.lastHow=d;remember(m,"talk",`${o?o.name:"친구"} 얘기를 했던 것`,1);say2(n,m,tieLine(n,m,t)+" "+T(n,m,"저는 그럭저럭 지내요.","난 그럭저럭."));return;}
    if(k<0.55){if(m.lastHow!==d)m.aff+=1;m.lastHow=d;say2(n,m,flavor(n,m)+" "+T(n,m,`요즘은 ${m.hobby}에 빠져 있어요.`,`요즘 ${m.hobby}에 빠졌어.`));return;}
    m.aff+=1;remember(m,"talk",`요즘 고민(${m.worry}) 얘기를 했던 것`,2);
    say2(n,m,st>=2?T(n,m,`당신이라 말하는 건데, ${m.worry}. 그래도 ${m.hobby} 하면서 버텨요.`,`너니까 말하는 건데, ${m.worry}. 그래도 ${m.hobby}로 버티는 중.`):T(n,m,`솔직히 ${m.worry}. 그래도 ${m.hobby} 하면서 버텨요.`,`솔직히 ${m.worry}. 그래도 ${m.hobby}로 버티는 중.`));});
  A("오늘 뭐 해요?",()=>{const g=goals(n);remember(m,"talk","오늘 일정 얘기를 했던 것",1);
    const s=g.length?g.map(x=>(x.past?"(끝) ":"")+x.txt).join(", "):"딱히 없어";say2(n,m,T(n,m,`오늘은 ${s}. 지금은 ${doingNow(n)}이에요.`,`오늘? ${s}. 지금은 ${doingNow(n)}.`));});
  A("관악당 베스트 봤어요?",()=>{const p=pickPost(n);if(!p){say2(n,m,T(n,m,"요즘 관악당 안 봐요.","관악당 안 본 지 오래됐어."));return;}
    const c=pk(p.c);const react={polite:"저 이거 보고 혼자 웃었어요.",casual:"이거 완전 내 얘기야.",joker:"댓글이 본문을 이김ㅋㅋ",dry:"...공감은 함.",worrier:"이거 보고 더 걱정됐어요..."}[m.style]||"";
    remember(m,"talk",`관악당 '${short(p.t)}' 글 얘기를 했던 것`,1);m.aff+=1;
    say2(n,m,T(n,m,`오늘 베스트 글 봤어요? "${p.t}" 댓글에 "${c}"래요. ${react}`,`오늘 베스트 봤어? "${p.t}" 댓글이 "${c}"ㅋㅋ ${react}`));});
  A("들은 소문 있어요?",()=>{const {line,r}=rumorLine(n,m);if(r){G.toast("소문을 들었다: "+short(r.text));remember(m,"talk",`'${short(r.text)}' 소문을 얘기해 준 것`,1);}say2(n,m,line);renderPanel();});
  const mine=liveRumors().filter(r=>PK.has(r.id)&&!m.heard.has(r.id));
  const fr=G.activeRumor();
  if(fr&&G.P.rum.has(fr.id)&&!n.rum.has(fr.id)&&n.arch!=="tour")A("점심 특식 소문 전하기",()=>{n.rum.add(fr.id);G.P.rep++;m.aff+=2;remember(m,"talk","점심 특식 소문을 알려준 것",2);say2(n,m,T(n,m,"진짜요? 점심에 거기 가봐야겠다. 고마워요!","진짜? 점심에 거기 간다. 땡큐!"));G.markSide();});
  if(mine.length)A("소문 전하기",()=>{const r=mine[0];m.heard.add(r.id);m.aff+=1;remember(m,"talk",`'${short(r.text)}' 소문을 알려준 것`,1);
    const re=r.truth?T(n,m,"오, 그거 저도 어디서 들은 것 같아요. 고마워요!","오 대박. 고마워, 친구들한테 말해야지."):T(n,m,"음... 그거 확실해요? 좀 과장된 것 같은데.","에이, 그거 뻥 아냐? 너무 부풀려진 듯.");say2(n,m,re);renderPanel();});
  if(isBday(m)&&m.bdayWish!==d)A("🎂 생일 축하해요!",()=>{m.bdayWish=d;m.aff+=3;m.mood=clamp(m.mood+15,0,100);remember(m,"gift","생일을 축하해 준 것",4);
    say2(n,m,stage(m)>=2?T(n,m,"역시 잊지 않았군요! 오늘 들은 축하 중에 제일 좋아요.","역시 안 잊었구나! 오늘 들은 축하 중에 최고야."):T(n,m,"어떻게 아셨어요? 고마워요, 덕분에 더 좋은 날이 됐어요.","어떻게 알았어? 고마워, 덕분에 더 좋은 날이다."));G.markSide();},true);
  if(!(window.RPGLife&&window.RPGLife.giftCard)&&((G.P.pay|0)>=1000||stage(m)>=1))A("선물하기",()=>giftMenu(n,m));   // rpg-life.js가 있으면 그쪽 🎁 선물(가방 아이템)을 쓴다
  if(others().length)A("관악 사람들 소식",()=>{const line=playerNews(n,m);remember(m,"talk","다른 사람들 소식을 나눈 것",1);say2(n,m,line);});
  if(!n.quest&&n.arch!=="tour"&&n.arch!=="staff"&&m.aff>=1&&G.P.quests.filter(q=>!q.done).length<3&&m.askedDay!==d){const q=G.makeQuest(n);
    A("부탁 들어주기",()=>{n.quest=q;G.P.quests.push(q);m.askedDay=d;remember(m,"talk",`'${q.title}' 부탁을 한 것`,2);say2(n,m,q.ask);G.toast("퀘스트: "+q.title);G.markSide();},true);}
  A("직접 말하기",()=>openInput(n,m),!n.quest);
  try{const base=hub.base;if(base&&base.talk)base.talk(n);}catch(e){console.warn("RPG talk",e);}
  A("닫기",G.closeCard);}
function openInput(n,m){const body=$("cbody");if(!body||$("mindInput"))return;const wrap=document.createElement("div");wrap.className="mind-input";
  wrap.innerHTML=`<input id="mindInput" type="text" maxlength="120" placeholder="${esc(n.name)}에게 할 말" autocomplete="off"><button type="button" id="mindSend" class="pri">말하기</button>`;
  body.appendChild(wrap);const inp=$("mindInput");const stop=e=>{e.stopPropagation();if(e.type==="keydown"&&e.key==="Enter"){e.preventDefault();send();}if(e.type==="keydown"&&e.key==="Escape"){G.closeCard();}};
  ["keydown","keyup","keypress"].forEach(t=>inp.addEventListener(t,stop));
  const send=async()=>{const text=inp.value.trim();if(!text)return;inp.disabled=true;$("mindSend").disabled=true;m.convo.push({r:"p",text});
    const box=document.createElement("p");box.className="note";box.textContent=apiKey()?`${n.name}${IGA(n.name).slice(-1)==="이"?"이":"가"} 생각 중...`:"";body.appendChild(box);
    let line=null,o=null;
    if(apiKey()){try{o=await llmTalk(n,m,text);}catch(e){console.warn("Claude",e);box.textContent="AI 연결이 안 돼서 기본 대사로 답해요: "+(e&&e.status?e.status:"")+" "+(e&&e.message?e.message.slice(0,80):"");}}
    if(o&&o.reply){line=o.reply;m.mood=clamp(m.mood+clamp(o.mood_delta|0,-10,10),0,100);{const dA=clamp(o.affinity_delta|0,-5,5),dd=G.dayIdx();if(m.aiDay!==dd){m.aiDay=dd;m.aiAff=0;}const add=dA>0?Math.min(dA,Math.max(0,6-m.aiAff)):dA;m.aff+=add;if(add>0)m.aiAff+=add;}if(o.memory)remember(m,"talk",o.memory.slice(0,60),2);
      if(o.share_rumor){for(const r of liveRumors())if(m.heard.has(r.id))PK.add(r.id);renderPanel();}}
    else{line=scriptedReply(n,m,text);const key=text.replace(/\s+/g," ").slice(0,14);remember(m,"talk",`'${key}' 얘기를 했던 것`,1);}
    if(cur===n&&!$("card").hidden){say2(n,m,line);setTimeout(()=>openInput(n,m),0);}else m.convo.push({r:"n",text:line});
    if(n.vis)G.say(n,short(line));save();};
  $("mindSend").onclick=send;setTimeout(()=>inp.focus(),0);}

/* ── NPC끼리 대화(말풍선) ── */
function chatter(nearList){if(chatterCD-->0)return true;chatterCD=1;
  const a=pk(nearList),m=mindOf(a);const pair=nearList.find(b=>b!==a&&Math.hypot(b.x-a.x,b.z-a.z)<9);
  const nc=nextClass(a),h=G.hourOf(),e=eventToday();let line;
  if(nc&&nc.h-h<0.25&&nc.h-h>0&&a.dest&&a.dest!=="WANDER")line=pk([`${nc.c.name} 늦겠다!`,"뛰어야 돼!",`${nc.c.name} 출석 부르기 전에...`]);
  else if(rainNow())line=pk(["비 언제 그쳐","우산 같이 쓸래?","신발 다 젖었어","학관으로 뛰자","빗소리 좋다"]);
  else if(pair&&tieOf(m,pair.id)&&r1()<0.4){const t=tieOf(m,pair.id),k=/club/.test(t.k)||t.k==="member"?"club":t.k,L=TIE_CHAT[k];if(L){const [q,a2]=pk(L),b=pair;line=q;setTimeout(()=>{if(b.vis)G.say(b,a2);},1300);}}
  else if(r1()<0.12&&others().length){const p=nearPlayer(a.x,a.z,16);if(p){const w=parseWhat(p.what);line=p.online?pk([`${PN(p)} 안녕하세요~`,`어 ${PN(p)}다!`,`${PN(p)} Lv ${p.lv}래`]):w.sleep?`${PN(p)} 자는 중이네 쉿`:pk([`${PN(p)} 오늘도 ${w.act}`,`${PN(p)}한테 인사 남겨야지`,`${PN(p)} 부지런하다`]);}}
  else if(isBday(m)&&r1()<0.3)line=pk(["오늘 내 생일이야!","생일이라 기분 좋다","케이크 먹고 싶다"]);
  else if(pair&&isBday(mindOf(pair))&&r1()<0.5)line=pair.arch==="prof"?"교수님 생신 축하드려요!":`${josa(pair.name.slice(-2),"아","야")} 생일 축하해!`;
  else if(r1()<0.15){const p=pickPost(a);if(p)line="관악당 봤어? "+short(p.t);}
  else if(pair&&r1()<0.55){const b=pair,mb=mindOf(b);
    const r=liveRumors().find(r=>m.heard.has(r.id)&&!mb.heard.has(r.id));
    if(r){line="그거 들었어? "+short(r.text);mb.heard.add(r.id);setTimeout(()=>{if(b.vis)G.say(b,pk(["헐 진짜?","에이 설마","오 대박","누가 그래?"]));},1300);}
    else{const t=pk([()=>m.tags.includes("helped")?"빨간 옷 입은 사람이 내 부탁 들어줬어":null,()=>m.fear>0?"아까 건물 무너지는 거 봤어?":null,()=>`요즘 ${m.worry.split(" ").slice(0,3).join(" ")}...`,()=>e?{fest:"오늘 주점 어디 갈래?",exam:"범위 어디까지야?",exam2:"이번 기말 망했어",fair:"부스 몇 개 돌았어?",open:"강의실 어딘지 알아?"}[e.id]:null,()=>`${m.hobby} 하러 갈래?`]);
      line=t()||`${m.hobby} 하러 갈래?`;setTimeout(()=>{if(b.vis)G.say(b,pk(["ㅇㅋ","나도 그래...","ㅋㅋㅋ 진짜","좋아, 이따 봐","그치?"]));},1300);}}
  else{const g=goals(a).find(x=>!x.past);line=g&&r1()<0.5?(g.c?`이따 ${g.c.name}...`:g.txt+" 해야지"):null;
    if(!line&&r1()<0.35){const f=flavor({arch:a.arch},{style:"casual",aff:9});if(f&&f.length<=26)line=f;}}
  if(!line)return false;G.say(a,line);return true;}

/* ── 부수기 목격 ── */
function witness(n,pt){const m=mindOf(n);m.fear=Math.min(9,m.fear+1);m.mood=clamp(m.mood-10,0,100);m.aff-=1;
  const bl=(G.NAMED||[]).reduce((best,x)=>{const d=Math.hypot(x.c[0]-pt.x,x.c[1]-pt.z);return d<best[0]?[d,x]:best;},[1e9,null])[1];
  const what=bl?`${bl.label} 무너지는 거`:"건물 무너지는 거";if(!m.mem.some(x=>x.kind==="smash"&&x.d===G.dayIdx()&&x.text===what))remember(m,"smash",what,3);
  W.smashToday++;if(W.smashToday===3||W.smashToday===25){const r=mkRumor("bad",`빨간 옷 입은 사람이 ${EUL(bl?bl.label:"건물")} 부쉈대`,{about:"P",ttl:3});m.heard.add(r.id);plant(r,2);G.post("익명",`방금 ${bl?bl.label:"캠퍼스"} 쪽에서 굉음... 목격자 있음?`);}}

/* ── 부탁 해결 기록 ── */
function checkQuestMemory(){for(const q of G.P.quests){if(!q.done||noted.has(q))continue;noted.add(q);const n=q.from,m=mindOf(n);m.aff+=6;m.mood=clamp(m.mood+10,0,100);tag(m,"helped");remember(m,"help",`'${q.title}' 부탁을 들어준 것`,4);
  const r=mkRumor("good",`빨간 옷 입은 사람이 ${n.name.slice(0,1)}○○ 부탁을 도와줬대`,{about:"P",ttl:3});m.heard.add(r.id);for(const id of m.friends){const f=G.npcs[id];if(f)mindOf(f).heard.add(r.id);}if(n.vis)G.say(n,"고마워!!");if(r1()<0.5){const B=(window.MIND_BOARD||[]).find(p=>/빨간 옷/.test(p.t));if(B)G.post(`관악당 베스트 ♥${likes(B)}`,`${B.t}  └ ${B.c[0]}`);}}}

/* ── 매분 ── */
let lastRain=false;
function minute(mn){if(!G)return;if(G.dayIdx()!==W.day)newDay();
  const rn=rainNow();if(rn!==lastRain){lastRain=rn;onRainChange(rn);}
  spreadStep();
  try{pollNet();}catch(e){}
  // 이벤트 장소에 도착한 사람은 사라지지 않고 무리 지어 서 있는다
  for(const n of G.npcs){const L=n.loc;if(L&&L.mind){if(!n.vis){
      n.vis=true;n.obj.visible=true;n.path=[];
      if(L===FAIR){
        // 도착한 학생들은 여섯 천막 앞의 보행 공간에 흩어져 선다.
        [n.x,n.z]=G.SU.fairCourt.spot(12.2+r1()*2.7,(r1()-.5)*28,.45);
      }else{
        const a=r1()*Math.PI*2,rr=4+r1()*16;n.x=L.c[0]+Math.cos(a)*rr;n.z=L.c[1]+Math.sin(a)*rr;
      }}
      if(near(n,60)&&r1()<0.004)G.say(n,L===VENUE?pk(["앵콜!","이 노래 좋다","떡볶이 사 올게","사진 찍자!"]):pk(["스탬프 찍어 주세요","여기 가입하면 뭐 해요?","오늘 공연 몇 시예요?"]));}}
  if(mn%5===0)leaveEarly(mn);
  if(mn%10===0){checkQuestMemory();for(const m of minds.values()){m.stress=clamp(m.stress+(isExam()?0.8:0.1)-(m.mood>70?0.3:0),0,100);}}
  if(mn%100===37&&G.hourOf()>=7)boardPost();
  if(mn%60===0){renderPanel();if(mn%180===0)save();}
  if(mn%1440===12*60&&isExam()&&G.LIB)G.post("익명",`중도 지금 ${G.LIB.occ}명. 자리 맡아놓고 밥 먹으러 간 사람 너무 많음`);
  if(mn%1440===19*60&&eventToday()&&eventToday().id==="fest"&&VENUE)G.post("익명",`버들골 지금 ${VENUE.occ}명 넘게 모였다. 무대 시작!`);}

/* ── 거리 보고 미리 출발: 정문 밖에서 공대까지 가는 학생은 더 일찍 나선다 ── */
function leaveEarly(mn){const now=mn%1440,w=G.wday();
  for(const n of G.npcs){if(!n.tt||!n.tt.length)continue;let x=null;for(const c of n.tt)for(const s of c.slots)if(s.d===w&&s.s>now&&s.s-now<60&&(!x||s.s<x.s))x=s;
    if(!x||n._early===x||n.loc===x.b||n.dest===x.b)continue;const L=n.loc&&n.loc!=="WANDER"?n.loc:null;const px=L?L.c[0]:n.x,pz=L?L.c[1]:n.z;
    const walk=Math.hypot(px-x.b.c[0],pz-x.b.c[1])*1.35/70+4;if(x.s-now<=walk&&x.s-now>10){n._early=x;n.sched.push({h0:now/60,h1:x.e/60,b:x.b,mind:1});}}}

/* ── 사이드 패널 ── */
function renderPanel(){const el=$("mindPanel");if(!el||!G)return;const e=eventToday(),L=liveRumors().filter(r=>PK.has(r.id));
  const sn=seasonName();const ws=rainNow()?`${W.weather} (${W.rain.h1|0}시쯤 그침)`:W.rain&&G.hourOf()<W.rain.h0?`맑음, ${W.rain.h0}시쯤 비 예보`:"맑음";
  const top=[...minds.values()].filter(m=>m.lastTalk>=0).sort((a,b)=>b.aff-a.aff).slice(0,4);
  el.innerHTML=`<h2>캠퍼스 상황 <button type="button" id="mindSet" style="float:right;font-size:12px;padding:2px 8px">AI 대화 설정</button></h2>
   <div>${esc(e?e.name:sn||"평범한 하루")}, ${semWeek()}주 차, 날씨 ${esc(ws)}</div>
   ${L.length?`<div class="note" style="margin-top:4px">내가 들은 소문</div>`+L.slice(-4).map(r=>`<div class="mind-rum">“${esc(r.text)}” <span class="note">${rumorPct(r)}% 알고 있음${r.ver?", 변형됨":""}</span></div>`).join(""):`<div class="note">NPC에게 '들은 소문 있어요?'라고 물어보세요.</div>`}
   ${top.length?`<div class="note" style="margin-top:4px">가까운 사람</div>`+top.map(m=>`<div class="mind-rum">${esc(m.name)} <span class="note">${esc(relWord({...m}))}, 호감 ${m.aff}${G.dayIdx()%28===m.bday?", 🎂 오늘 생일":""}</span></div>`).join(""):""}
   ${(()=>{const s=mpSummary();return s?`<div class="note" style="margin-top:4px">관악 월드</div><div class="mind-rum">${esc(s)}</div>`:"";})()}`;
  $("mindSet").onclick=settings;}
function settings(){const k=apiKey();G.cardOpen("AI 대화 설정","NPC가 Claude로 말하게 하기",
  `<p class="note">키를 넣으면 '직접 말하기'에서 NPC가 기억, 일정, 기분, 소문을 바탕으로 Claude로 대답해요. 키는 이 브라우저의 저장소에만 남고 Anthropic API로만 보내져요. 키가 없어도 규칙 기반 대사로 모든 기능이 돌아갑니다.</p>
   <div class="mind-input"><input id="mindKey" type="password" placeholder="Anthropic API 키 (sk-ant-...)" value="${esc(k)}" autocomplete="off"></div>
   <div class="mind-input"><select id="mindModel">${MODELS.map(([id,l])=>`<option value="${id}"${id===model()?" selected":""}>${esc(l)}</option>`).join("")}</select></div>
   <p class="note">체험용: 오늘을 특별한 날로 바꿔 NPC 반응을 볼 수 있어요.</p>`);
  const inp=$("mindKey");["keydown","keyup","keypress"].forEach(t=>inp.addEventListener(t,e=>e.stopPropagation()));
  G.act("저장",()=>{try{const v=$("mindKey").value.trim();if(v)localStorage.setItem(KEY_KEY,v);else localStorage.removeItem(KEY_KEY);localStorage.setItem(MODEL_KEY,$("mindModel").value);}catch(e){}client=null;G.toast(apiKey()?"AI 대화 켜짐":"AI 대화 꺼짐(기본 대사)");$("card").hidden=true;renderPanel();},true);
  for(const [id,label] of [["fest","오늘 축제"],["exam","오늘 시험 기간"],["fair","오늘 동아리 박람회"],["rain","지금 비 내리기"],["none","평범한 날"]])G.act(label,()=>{trigger(id);$("card").hidden=true;});
  G.act("닫기",G.closeCard);}
function trigger(id){if(id==="rain"){const h=G.hourOf();W.rain={h0:h,h1:Math.min(23.9,h+2),heavy:false};return;}
  W.override=id==="none"?null:CAL.find(e=>e.id===id);W.day=-1;minute(Math.floor(G.t));G.toast(W.override?W.override.name+" 시작":"평범한 날");}

/* ── 저장 ── */
function save(){try{const o={v:1,ms,rum:RUM.map(r=>({...r})),seq:rumSeq,pk:[...PK],minds:[...minds.values()].filter(m=>m.lastTalk>=0||m.mem.length).map(m=>({id:m.id,name:m.name,aff:m.aff,fear:m.fear,tags:m.tags,mem:m.mem,convo:m.convo.slice(-8),lastTalk:Math.max(m.lastTalk,m.seen?0:-1),gifts:m.gifts,mood:m.mood,stress:m.stress,talks:m.talks|0,stageSeen:m.stageSeen|0}))};localStorage.setItem(SAVE_KEY,JSON.stringify(o));}catch(e){}}
function load(){try{const o=JSON.parse(localStorage.getItem(SAVE_KEY)||"null");if(!o||o.v!==1)return;
  for(const s of o.minds||[]){const n=G.npcs[s.id];if(!n||n.name!==s.name)continue;const m=mindOf(n);Object.assign(m,{aff:s.aff|0,fear:s.fear|0,tags:s.tags||[],mem:s.mem||[],convo:s.convo||[],gifts:s.gifts|0,mood:s.mood||m.mood,stress:s.stress||m.stress,talks:s.talks|0,stageSeen:s.stageSeen!=null?s.stageSeen|0:stage({aff:s.aff|0})});
    // 저장된 날짜는 이전 플레이의 날이므로, 기억은 '지난번'으로 남기고 오늘을 0일로 맞춘다
    for(const x of m.mem)x.d=Math.min(x.d,-1);m.lastTalk=-1;m.seen=s.lastTalk>=0||m.mem.length>0;if(m.seen)n.met=true;}
  }catch(e){}}

/* ── 훅 연결: window.RPG를 다른 모듈과 공유 ── */
const MINE={
  init(g){G=g;try{
      const B=G.BUDLE?G.BUDLE.p:null;const bc=B?[B.reduce((s,p)=>s+p[0],0)/B.length,B.reduce((s,p)=>s+p[1],0)/B.length]:null;
      VENUE=bc?mkVenue("버들골 축제 무대",bc):(G.SU?mkVenue("학생회관 앞 무대",G.SU.c):null);
      FAIR=G.SU?mkVenue("학생회관 앞 동아리 부스",G.SU.fairCourt.spot(12.4)):null;
      for(const n of G.npcs){const m=mindOf(n);const peers=G.npcs.filter(x=>x!==n&&(x.arch===n.arch||x.home===n.home||x.lab===n.lab&&n.arch==="grad"));for(let i=0;i<3&&peers.length;i++){const f=pk(peers);if(!m.friends.includes(f.id))m.friends.push(f.id);}}
      try{buildTies();for(const n of G.npcs){const m=mindOf(n);for(const t of m.ties)if(!m.friends.includes(t.id))m.friends.push(t.id);}}catch(e){console.warn("mind ties",e);}
      load();injectUI();newDay();lastRain=rainNow();publishWeather(lastRain);
      window.addEventListener("beforeunload",save);
    }catch(e){console.warn("npc-mind init",e);}},
  talkOpen(t){if(!G||t.isCat)return;talk(t);return true;},
  minute(m){minute(m);},
  chatter(near){return chatter(near);},
  witness(n,pt){witness(n,pt);}};
const hub={base:window.RPG||{}};
function compose(k){const b=hub.base[k];const mine=MINE[k];
  if(!mine)return b;
  return function(...a){let r;if(k==="talkOpen"){r=mine(...a);if(r===true)return true;return b?b(...a):undefined;}
    if(b){try{r=b(...a);}catch(e){console.warn("RPG "+k,e);}}
    let r2;try{r2=mine(...a);}catch(e){console.warn("Mind "+k,e);}return r!==undefined?r:r2;};}
const proxy=()=>new Proxy(hub.base,{get(t,k){return k in MINE?compose(k):t[k];},set(t,k,v){t[k]=v;return true;},has(t,k){return k in MINE||k in t;}});
let px=proxy();
try{Object.defineProperty(window,"RPG",{configurable:true,get(){return px;},set(v){hub.base=v||{};px=proxy();}});}catch(e){window.RPG=px;}

function injectUI(){if(!$("mindPanel")&&$("side")){const s=document.createElement("section");s.id="mindPanel";const side=$("side");side.insertBefore(s,side.children[1]||null);}
  if(!$("mindStyle")){const st=document.createElement("style");st.id="mindStyle";st.textContent=`
  .mind-line{font-size:15px;line-height:1.55}.mind-meta{margin-top:6px}.mind-rum{font-size:13px;margin:3px 0}
  .mind-input{display:flex;gap:6px;margin-top:8px}.mind-input input,.mind-input select{flex:1;min-width:0;font:inherit;padding:7px 9px;border-radius:8px;border:1px solid #ffffff33;background:#0f1820;color:#f3ecd9}
  body.mind-rain:not(.gfx-rain3d)::after{content:"";position:fixed;inset:0;pointer-events:none;z-index:5;opacity:.35;background-image:repeating-linear-gradient(105deg,transparent 0 6px,rgba(200,220,255,.5) 6px 7px,transparent 7px 18px);background-size:40px 40px;animation:mindrain .45s linear infinite}
  @keyframes mindrain{from{background-position:0 0}to{background-position:-12px 40px}}
  @media (prefers-reduced-motion:reduce){body.mind-rain:not(.gfx-rain3d)::after{animation:none}}`;document.head.appendChild(st);}
  renderPanel();}

window.Mind={boardPost,pickPost,minds,mindOf,RUM,PK,W,eventToday,trigger,goals,greet,scriptedReply,context,liveRumors,rumorPct,save,talk,get G(){return G;},apiKey,model,llmTalk,CAL,
  stage,relWord,flavor,others,seedPlayerRumors,playerNews,aboutPlayerByName,pollNet,onNetChat,onNetEvent,LIVE,giftMenu,giveGift,GIFTS,isBday,seasonIds,mpSummary};
})();
