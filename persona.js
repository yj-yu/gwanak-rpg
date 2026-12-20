/* 관악 RPG 페르소나 (persona.js)
   1) 학과 무작위 배정: 학부생(새내기)이 학과를 직접 고르지 않으면(또는 '🎲 아무거나') 실제 서울대 학부 재학생 비율로 단과대, 학과를 뽑는다.
      자료: 「서울대학교 통계연보 2025년판」 Ⅲ.학생 1.2 대학 현황, 재학생(A), 자료기준일 2025-04-01
            (snu.ac.kr 대학소개 > 자료실, https://www.snu.ac.kr/about/downloads?md=v&bbsidx=165605). 합계 17,279명.
      - 연건캠퍼스 학과(간호학과 294, 의학과 501)는 관악캠퍼스 게임이라 뺐다 → 관악 16,484명 기준.
      - 폐과, 세부 전공은 지금 학과에 합쳤다(표의 "M"): 예) 국사, 동양사, 서양사학과 → 역사학부, 기계항공공학부 → 기계공학부/항공우주공학과.
      - 학과별 강좌가 courses.json에 따로 없는 곳(광역, 계열, 수의대, 약대)은 "L": 단과대 강좌로 시간표를 짠다.
      - 실제 게임에서는 G.COURSES에 그 단과대 1, 2학년 강좌가 있는 항목만 뽑는다(시간표가 생겨야 하므로). 빠진 항목은 비율을 다시 나눈다.
   2) 페르소나: 성격 특성 2~3개(CK3의 성격 특성에서 아이디어만 빌려 대학 생활용으로 새로 만듦) + 배경(출신, 동기, 꿈, 버릇, 자칭 MBTI).
      상반 특성은 같이 못 가짐, 특성마다 능력치 소폭 보정, 공부 효율, 지출, 대화, 스트레스 경향, NPC와 궁합(같은 특성 +, 상반 −).
      스트레스: 특성에 어긋나는 행동은 쌓이고 맞는 행동은 풀린다. 100이 되면 '멘탈 붕괴' → 대처 특성(🎮🍰🛌🗣️)을 얻는다.
      사건으로 특성 획득, 변화: 밤샘 5번 → 🦉 올빼미, 출석 15번 → 🦥가 🐝로, 서로 다른 사람 20명과 대화 → 🙈가 🤝로 등.
   3) NPC에게도 같은 특성 체계(npc-mind.js의 말투 style에 맞춰 고름) → 대화 카드 이모지 줄, 첫마디, 말풍선, 호감, 기억에 반영.
   연결: 기존 파일은 고치지 않는다. window.__g / RPG._ / RPGX / RPGSave / Mind 공개 API와 window.RPG Proxy 고리(talkOpen, chatter) 합성만 쓴다.
   저장: RPGSave.register('persona',{collect,apply}) → 저장 파일 ext.persona. 그리고 localStorage 'gwanak.persona.v1'에 늘 거울 저장.
   API: window.Persona = {me(), of(npc), traits, roll(), set(ids), pub(), stress(), assignMajor(), card(), compat(), fromPub(), stressEvent(), ...}
   자동 테스트(웹드라이버)에서는 숫자 효과(능력치, 경험치, 운, 공부 보너스, 환급, 충동구매)와 큰 카드는 끈다. ?persona=1 이면 켠다. */
(function(){
"use strict";
const W0=typeof window!=="undefined"?window:globalThis;
const HAS_DOM=typeof document!=="undefined";
const QUIET=HAS_DOM&&typeof navigator!=="undefined"&&!!navigator.webdriver&&!/[?&]persona=1/.test(location.search);
const LS_KEY="gwanak.persona.v1";
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const hashId=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h;};// npc-mind.js와 같은 해시
const josa=(w,a,b)=>{const c=String(w).charCodeAt(String(w).length-1);if(c<0xAC00||c>0xD7A3)return w+a;return w+(((c-0xAC00)%28)?a:b);};

/* ═════════ 1. 학과 비율 표 ═════════
   [단과대(courses.json의 college), 학과(courses.json의 dept 또는 표시 이름), 재학생 수, 표시]
   표시: M = 폐과, 세부 전공 합산, L = 학과별 강좌가 없어 단과대 강좌로 시간표, Y = 연건캠퍼스(관악 게임에서 제외) */
const MAJOR_SRC={title:"서울대학교 통계연보 2025년판, Ⅲ.학생 1.2 대학 현황, 재학생(A)",date:"2025-04-01",url:"https://www.snu.ac.kr/about/downloads?md=v&bbsidx=165605",total:17279,gwanak:16484};
const MAJOR_TABLE=[
 ["간호대학","간호학과",294,"Y"],
 ["경영대학","경영학과",790,""],
 ["공과대학","공과대학 광역",32,"L"],["공과대학","건설환경공학부",266,""],["공과대학","건축학과",258,"M"],["공과대학","기계공학부",525,"M"],["공과대학","항공우주공학과",210,"M"],
 ["공과대학","산업공학과",161,""],["공과대학","에너지자원공학과",117,""],["공과대학","원자핵공학과",151,""],["공과대학","재료공학부",403,""],["공과대학","전기, 정보공학부",797,""],
 ["공과대학","조선해양공학과",189,""],["공과대학","컴퓨터공학부",488,""],["공과대학","화학생물공학부",407,""],
 ["농업생명과학대학","농경제사회학부",241,""],["농업생명과학대학","바이오시스템, 소재학부",175,""],["농업생명과학대학","산림과학부",205,""],["농업생명과학대학","스마트시스템과학과",25,""],
 ["농업생명과학대학","식물생산과학부",264,""],["농업생명과학대학","식품, 동물생명공학부",203,""],["농업생명과학대학","응용생물화학부",180,""],["농업생명과학대학","조경, 지역시스템공학부",182,""],
 ["미술대학","공예과",86,""],["미술대학","동양화과",81,""],["미술대학","디자인과",190,""],["미술대학","서양화과",112,""],["미술대학","조소과",104,""],
 ["사범대학","교육학과",66,""],["사범대학","국어교육과",120,""],["사범대학","독어교육과",84,""],["사범대학","물리교육과",116,""],["사범대학","불어교육과",83,""],["사범대학","사회교육과",89,""],
 ["사범대학","생물교육과",82,""],["사범대학","수학교육과",115,""],["사범대학","역사교육과",90,""],["사범대학","영어교육과",127,""],["사범대학","윤리교육과",92,""],["사범대학","지구과학교육과",92,""],
 ["사범대학","지리교육과",91,""],["사범대학","체육교육과",186,""],["사범대학","화학교육과",98,""],
 ["사회과학대학","경제학부",770,""],["사회과학대학","사회복지학과",96,""],["사회과학대학","사회학과",151,""],["사회과학대학","심리학과",127,""],["사회과학대학","언론정보학과",127,""],
 ["사회과학대학","인류학과",102,""],["사회과학대학","정치외교학부",380,"M"],["사회과학대학","지리학과",117,""],
 ["생활과학대학","소비자아동학부",241,"M"],["생활과학대학","식품영양학과",137,""],["생활과학대학","의류학과",151,""],
 ["수의과대학","수의예과",97,"L"],["수의과대학","수의학과",199,"L"],
 ["약학대학","약학계열",208,"L"],["약학대학","약학과",90,"LM"],["약학대학","제약학과",86,"LM"],
 ["음악대학","관현악과",199,"M"],["음악대학","피아노과",112,"M"],["음악대학","국악과",148,""],["음악대학","성악과",116,""],["음악대학","음악학과",27,""],["음악대학","작곡과",80,"M"],
 ["의과대학","의예과",403,""],["의과대학","의학과",501,"Y"],
 ["인문대학","고고미술사학과",63,""],["인문대학","국어국문학과",133,""],["인문대학","노어노문학과",61,""],["인문대학","독어독문학과",60,""],["인문대학","미학과",95,""],
 ["인문대학","불어불문학과",51,""],["인문대학","서어서문학과",67,""],["인문대학","아시아언어문명학부",63,""],["인문대학","언어학과",167,""],["인문대학","역사학부",207,"M"],
 ["인문대학","영어영문학과",103,""],["인문대학","인문계열",204,"L"],["인문대학","종교학과",56,""],["인문대학","중어중문학과",82,""],["인문대학","철학과",122,""],
 ["자연과학대학","물리, 천문학부",282,"M"],["자연과학대학","생명과학부",284,""],["자연과학대학","수리과학부",198,""],["자연과학대학","지구환경과학부",173,""],["자연과학대학","통계학과",136,""],["자연과학대학","화학부",210,""],
 ["학부대학","자유전공학부",701,"M"],["학부대학","학부대학 광역",36,"L"],
 ["첨단융합학부","첨단융합학부",393,""]
].map(([c,d,n,f])=>({c,d,n,f}));
const normD=s=>String(s||"").replace(/[･・]/g,", ").replace(/\s+/g," ").trim();
const COLLEGES=[...new Set(MAJOR_TABLE.map(x=>x.c))];
/* 순수 함수: rng()∈[0,1), ok(entry)→뽑을 수 있는지. 연건(Y)은 늘 뺀다 */
function pickMajor(rng,ok){const pool=MAJOR_TABLE.filter(x=>!/Y/.test(x.f)&&(!ok||ok(x)));const tot=pool.reduce((a,x)=>a+x.n,0);if(!tot)return null;
  let r=rng()*tot;for(const x of pool){r-=x.n;if(r<0)return x;}return pool[pool.length-1];}
function collegeShares(ok){const pool=MAJOR_TABLE.filter(x=>!/Y/.test(x.f)&&(!ok||ok(x)));const tot=pool.reduce((a,x)=>a+x.n,0);const m={};for(const x of pool)m[x.c]=(m[x.c]||0)+x.n/tot;return m;}

/* ═════════ 2. 특성 ═════════
   k: p 성격(상반 짝), t 취향, a 획득(사건), c 대처(멘탈 붕괴 때)
   fx: 능력치 보정, study: 공부 효율 배수, xp: 경험치 배수, luck: 사건 카드 운, sg: 스트레스 증가 배수, talk: 대화 호감 보너스, first: 첫 만남 호감, cash: 지출 환급률
   up/down: 행동(아래 EV) → 스트레스 증가/해소 */
const EV={study:"공부 30분",attend:"수업 출석",skip:"결석",talk:"대화",club:"동아리",meal:"학식",spend:"지출 5,000원",broke:"잔고 바닥",noSpend:"무지출 데이",explore:"새 건물",stale:"새 곳 없는 하루",
  cafe:"카페 들르기",noCafe:"카페 없는 하루",lonely:"아무와도 말 안 한 하루",rest:"기숙사에서 쉬기",sleep:"푹 자기",night:"새벽까지 깨어 있기",early:"이른 아침 활동",walk:"500m 걷기",
  smash:"부수기",cat:"고양이 쓰다듬기",quest:"부탁 들어주기",level:"레벨 업"};
const TRAITS={
 ambitious:{e:"😤",n:"야심찬",k:"p",opp:"content",fx:{INT:1},xp:1.08,up:{skip:6,stale:2},down:{attend:2,level:15,study:1},d:"올 A+와 장학금, 둘 다 가진다. 경험치 +8%, 결석하면 스트레스."},
 content:{e:"🌿",n:"느긋한",k:"p",opp:"ambitious",fx:{LUK:1},sg:0.85,up:{},down:{rest:3,meal:2,walk:1},d:"오늘 할 일은 내일의 나에게. 스트레스가 15% 덜 쌓인다."},
 lazy:{e:"🦥",n:"게으른",k:"p",opp:"diligent",fx:{STA:-1,LUK:1},study:0.85,up:{study:2,attend:2},down:{skip:4,rest:4,sleep:3},d:"침대가 나를 놓아주지 않는다. 공부 효율 −15%, 쉬면 크게 풀린다."},
 diligent:{e:"🐝",n:"부지런한",k:"p",opp:"lazy",fx:{STA:1},study:1.15,up:{skip:6},down:{attend:3,study:1},d:"알람 하나에 벌떡. 공부 효율 +15%, 결석은 못 참는다."},
 social:{e:"🤝",n:"사교적",k:"p",opp:"shy",fx:{CHA:1},talk:1,up:{lonely:8},down:{talk:3,club:6},d:"처음 본 사람과도 10분이면 친구. 대화 호감 +, 혼자인 날은 스트레스."},
 shy:{e:"🙈",n:"수줍은",k:"p",opp:"social",fx:{CHA:-1,INT:1},up:{talk:3,club:3},down:{study:2,rest:3},d:"말 걸기 전에 속으로 세 번 연습한다. 대화는 스트레스, 혼자 공부하면 해소."},
 studious:{e:"📚",n:"학구적",k:"p",opp:"partier",fx:{INT:1},study:1.1,up:{skip:5},down:{study:2,attend:2},d:"강의계획서를 끝까지 읽는 사람. 공부 효율 +10%."},
 partier:{e:"🎉",n:"파티광",k:"p",opp:"studious",fx:{CHA:1},study:0.92,up:{study:1},down:{club:8,talk:2,meal:1},d:"개강 파티부터 종강 파티까지 개근. 공부 효율 −8%, 동아리와 수다로 해소."},
 impulsive:{e:"🎲",n:"충동적",k:"p",opp:"planner",fx:{LUK:1},luck:0.03,impulse:true,up:{},down:{spend:2,explore:3},d:"생각보다 몸이 먼저. 사건 카드 운 +, 가끔 충동구매."},
 planner:{e:"📋",n:"계획형",k:"p",opp:"impulsive",fx:{INT:1},up:{skip:7},down:{attend:3,noSpend:2},d:"시간표는 엑셀로, 학식은 일주일 치 미리. 결석하면 큰 스트레스."},
 calm:{e:"🧘",n:"차분한",k:"p",opp:"temper",fx:{INT:1},sg:0.8,up:{smash:6},down:{rest:2},d:"셔틀을 놓쳐도 미소. 스트레스가 20% 덜 쌓인다. 부수기는 질색."},
 temper:{e:"😠",n:"다혈질",k:"p",opp:"calm",fx:{STA:1,CHA:-1},sg:1.1,up:{skip:2,study:1},down:{smash:5,walk:2},d:"화가 나면 언덕도 뛰어 올라간다. 부수기와 걷기로 해소."},
 mischief:{e:"😈",n:"짓궂은",k:"p",opp:"kind",fx:{LUK:1},luck:0.02,up:{},down:{smash:3,talk:1},d:"친구 필통에 몰래 젤리 넣기 장인. 운 +."},
 kind:{e:"😇",n:"다정한",k:"p",opp:"mischief",fx:{CHA:1},talk:1,up:{smash:8},down:{quest:6,cat:3},d:"길 잃은 새내기를 강의실까지 데려다준다. 대화 호감 +, 부탁 들어주면 해소."},
 spender:{e:"💸",n:"낭비벽",k:"p",opp:"frugal",fx:{CHA:1},up:{broke:6},down:{spend:3},d:"'이건 나를 위한 투자야.' 돈을 쓰면 해소, 잔고가 바닥나면 스트레스."},
 frugal:{e:"🪙",n:"절약가",k:"p",opp:"spender",fx:{LUK:1},cash:0.05,up:{spend:3},down:{noSpend:6},d:"천원의 아침밥 단골. 쓴 돈의 5%를 아껴 돌려받지만, 쓸 때마다 스트레스."},
 adventurer:{e:"🧭",n:"모험가",k:"p",opp:"homebody",fx:{STA:1},up:{stale:5},down:{explore:4},d:"지도에 없는 샛길부터 가 본다. 새 건물에 가면 해소, 똑같은 하루는 스트레스."},
 homebody:{e:"🏠",n:"방콕러",k:"p",opp:"adventurer",fx:{INT:1},up:{explore:2},down:{rest:5,sleep:2},d:"관악사 침대가 세상에서 제일 좋다. 기숙사에서 쉬면 해소, 돌아다니면 스트레스."},
 earlybird:{e:"🌅",n:"아침형",k:"p",opp:"nightowl",fx:{STA:1},up:{night:4},down:{early:4},d:"7시 학식 오픈런. 아침에 움직이면 해소, 밤샘은 스트레스."},
 nightowl:{e:"🦉",n:"올빼미",k:"p",opp:"earlybird",fx:{INT:1},up:{early:3},down:{night:4},d:"밤 산책과 심야 라면의 주인공. 밤에 해소, 아침 수업은 스트레스. (밤샘 5번이면 생김)"},
 worrier:{e:"😰",n:"걱정 많은",k:"p",opp:"carefree",fx:{INT:1},sg:1.2,up:{skip:6},down:{study:1,attend:2},d:"과제 마감 2주 전부터 불안하다. 꼼꼼하지만 스트레스 +20%."},
 carefree:{e:"😎",n:"태평한",k:"p",opp:"worrier",fx:{LUK:1},sg:0.8,study:0.95,up:{},down:{rest:2,explore:2},d:"'어떻게든 되겠지.' 스트레스 −20%, 공부 효율 −5%."},
 polite:{e:"🎩",n:"예의 바른",k:"p",opp:"blunt",fx:{CHA:1},first:1,up:{},down:{talk:1},d:"교수님께 메일 쓸 때 인사말만 세 줄. 처음 만나는 사람 호감 +1."},
 blunt:{e:"🗯️",n:"직설적",k:"p",opp:"polite",fx:{INT:1},up:{},down:{talk:2},d:"돌려 말하기는 시간 낭비. 친해지면 금방 단짝, 낯설면 서먹하다(궁합 효과 2배)."},
 caffeine:{e:"☕",n:"카페인 중독",k:"t",fx:{INT:1,STA:-1},up:{noCafe:7},down:{cafe:6},d:"아아 없이는 1교시도 없다. 카페에 들르면 해소, 하루 안 가면 스트레스."},
 foodie:{e:"🍜",n:"먹보",k:"t",fx:{STA:1},up:{},down:{meal:5},d:"학식 메뉴를 일주일 치 외운다. 밥 먹으면 크게 해소."},
 catlover:{e:"🐱",n:"고양이 집사",k:"t",fx:{LUK:1},up:{},down:{cat:6},d:"가방에 늘 고양이 간식. 고양이를 쓰다듬으면 해소."},
 artsy:{e:"🎨",n:"감성파",k:"t",fx:{CHA:1},up:{},down:{explore:3,night:1},d:"자하연 노을 사진이 갤러리의 절반. 새로운 곳에서 해소."},
 athlete:{e:"🏃",n:"운동광",k:"t",fx:{STA:2,INT:-1},up:{study:1},down:{walk:3},d:"301동 계단은 하체 운동. 많이 걸으면 해소, 오래 앉아 있으면 스트레스."},
 // 획득 특성(사건)
 squirrel:{e:"🐿️",n:"관악산 다람쥐",k:"a",fx:{STA:1},how:"오르막 누적 500m",d:"언덕을 오르내리다 보니 다리가 튼튼해졌다. 체력 +1."},
 gourmet:{e:"🍚",n:"학식 감별사",k:"a",fx:{CHA:1},down:{meal:2},how:"학식 15번",d:"메뉴판만 보고 줄 길이를 맞힌다. 매력 +1, 밥 먹으면 조금 더 해소."},
 insider:{e:"🌟",n:"관악 인싸",k:"a",fx:{CHA:1},talk:1,how:"아는 사람 25명",d:"캠퍼스 어딜 가도 아는 얼굴. 대화 호감 +."},
 veteran:{e:"🎓",n:"헌내기",k:"a",fx:{INT:1},how:"Lv 5",d:"이제 지도 없이도 강의실을 찾는다. 지능 +1."},
 // 대처 특성(멘탈 붕괴 때 하나 고름, 스트레스가 7일 동안 낮게 유지되면 사라짐)
 gamer:{e:"🎮",n:"게임 마니아",k:"c",fx:{INT:-1},down:{rest:6},d:"기숙사에서 '한 판만'. 쉬면 크게 해소, 지능 −1."},
 stressEat:{e:"🍰",n:"스트레스 폭식",k:"c",fx:{STA:-1},down:{meal:7},d:"디저트 배는 따로 있다. 밥 먹으면 크게 해소, 체력 −1."},
 sleeper:{e:"🛌",n:"잠꾸러기",k:"c",fx:{},up:{early:3},down:{sleep:10},d:"12시간 수면도 가능. 자고 나면 크게 해소, 아침은 괴롭다."},
 venter:{e:"🗣️",n:"하소연 장인",k:"c",fx:{CHA:-1},down:{talk:4},d:"누구든 붙잡고 털어놓는다. 대화하면 해소, 매력 −1."}
};
const ORDER=Object.keys(TRAITS);
const OPP=id=>TRAITS[id]&&TRAITS[id].opp;
const ROLLABLE=ORDER.filter(id=>TRAITS[id].k==="p"||TRAITS[id].k==="t");
const isP=id=>TRAITS[id]&&TRAITS[id].k==="p",isPT=id=>TRAITS[id]&&(TRAITS[id].k==="p"||TRAITS[id].k==="t");
const CAP_PT=4;// 성격+취향 최대(처음 2~3개, 레벨, 사건으로 4개까지)
function conflicts(ids){for(const a of ids){const o=OPP(a);if(o&&ids.includes(o))return [a,o];}return null;}
function valid(ids){if(!Array.isArray(ids))return false;const u=new Set(ids);if(u.size!==ids.length)return false;for(const id of ids)if(!TRAITS[id])return false;if(conflicts(ids))return false;
  if(ids.filter(isPT).length>CAP_PT+1)return false;if(ids.filter(id=>TRAITS[id].k==="c").length>2)return false;return true;}
/* 순수 함수: 무작위 특성 2~3개(성격 1~2 + 취향 0~1, 상반 없이) */
function rollTraits(rng,n){rng=rng||Math.random;n=n||(rng()<0.55?3:2);const out=[];let guard=0;
  const pP=ROLLABLE.filter(isP),pT=ROLLABLE.filter(id=>TRAITS[id].k==="t");
  while(out.length<n&&guard++<200){const fromT=out.length===n-1&&n===3&&rng()<0.6;const pool=fromT?pT:pP;const id=pool[Math.floor(rng()*pool.length)];
    if(out.includes(id)||out.includes(OPP(id)))continue;if(TRAITS[id].k==="t"&&out.some(x=>TRAITS[x].k==="t"))continue;out.push(id);}
  return out;}

/* 배경 */
const BG={
 from:["서울 관악구 토박이","서울 강북","서울 강남","경기 수원","경기 고양","인천","강원 춘천","충북 청주","대전","전북 전주","광주","대구","부산","경남 창원","울산","제주","경북 안동","충남 천안","해외에서 살다 온 귀국생","전남 순천"],
 why:["관악산 풍경에 반해서","천원의 아침밥이 있다는 소문을 듣고","하고 싶은 전공이 여기 있어서","실험실에서 흰 가운을 입어 보고 싶어서","고등학교 때 들은 교양 강연이 좋아서","집에서 한 번에 오는 버스가 있어서","좋아하는 선배가 여기 있어서","중앙도서관 사진을 보고 한눈에","캠퍼스 고양이들이 귀여워서","버들골 잔디에 누워 보고 싶어서"],
 dream:["스타트업 창업","교수","세계 여행 유튜버","작가","게임 개발자","외교관","연구소 연구원","선생님","셰프","공무원","웹툰 작가","우주 탐사","환경 운동가","프로 바둑 기사","동네 서점 주인","뮤지컬 배우"],
 habit:["긴장하면 볼펜을 딸깍인다","혼잣말로 일정을 정리한다","셔틀이 보이면 일단 뛴다","노트 귀퉁이에 고양이를 그린다","학식 사진을 꼭 찍는다","계단 수를 센다","이어폰 한쪽만 낀다","강의실 맨 앞 왼쪽 자리만 고집한다","모르는 길도 아는 척한다","과제 파일 이름에 '진짜최종'을 붙인다","비 오는 날엔 우산을 두 개 챙긴다","커피를 세 모금 남긴다"],
 spot:["자하연 벤치","버들골 잔디","중앙도서관 관정관 6층","학생회관 2층 창가","301동 옥상 정원","느티나무 카페","관악산 입구 벤치","미술관 앞 계단","샤 정문 앞","규장각 앞 은행나무"]};
function rollBg(rng,traits){rng=rng||Math.random;const p=a=>a[Math.floor(rng()*a.length)];const t=new Set(traits||[]);
  const mb=(t.has("social")||t.has("partier")?"E":t.has("shy")||t.has("homebody")?"I":rng()<0.5?"E":"I")+(t.has("artsy")||t.has("adventurer")||t.has("impulsive")?"N":t.has("planner")||t.has("frugal")?"S":rng()<0.5?"N":"S")+
    (t.has("blunt")?"T":t.has("kind")?"F":rng()<0.5?"T":"F")+(t.has("planner")?"J":t.has("impulsive")||t.has("carefree")?"P":rng()<0.5?"J":"P");
  return {from:p(BG.from),why:p(BG.why),dream:p(BG.dream),habit:p(BG.habit),spot:p(BG.spot),mbti:mb};}

/* 궁합(CK3의 같은 특성 호감 / 상반 특성 반감을 단순화): 같은 성격, 취향 +10, 상반 −10 */
function compat(a,b){let s=0;const A=(a||[]).filter(isPT),B=(b||[]).filter(isPT);const same=[],opp=[];
  for(const x of A){if(B.includes(x)){s+=10;same.push(x);}else if(OPP(x)&&B.includes(OPP(x))){s-=10;opp.push(x);}}
  if(A.includes("blunt")||B.includes("blunt"))s*=2;s=cl(s,-40,40);
  const label=s>=20?"💞 찰떡":s>=10?"🙂 잘 맞음":s<=-20?"⚡ 상극":s<=-10?"😬 안 맞음":"😐 무난";return {score:s,label,same,opp};}

/* ═════════ 3. 상태 ═════════ */
const S={v:1,traits:[],bg:null,stress:15,cnt:{allnight:0,early:0,talkIds:[],bigSpend:0,smashHits:0},coping:{},calmDays:0,major:null,chosen:false,lvOffer:{},born:0};
let G=null,A=null,R=null,Wd=null,ready=false;
const tr=id=>TRAITS[id];
const emo=ids=>(ids||[]).map(id=>tr(id).e).join("");
const nameList=ids=>(ids||[]).map(id=>tr(id).e+" "+tr(id).n).join(", ");
function sumFx(ids){const o={STA:0,INT:0,CHA:0,LUK:0};for(const id of ids){const f=tr(id).fx||{};for(const k in f)o[k]+=f[k];}for(const k in o)o[k]=cl(o[k],-2,3);return o;}
const prod=(ids,k)=>ids.reduce((a,id)=>a*(tr(id)[k]||1),1);
const sumK=(ids,k)=>ids.reduce((a,id)=>a+(tr(id)[k]||0),0);
function stressLv(v){v=v==null?S.stress:v;return v>=100?3:v>=70?2:v>=40?1:0;}
const SLAB=[["😌","괜찮음"],["😓","지침"],["😫","번아웃 직전"],["🤯","멘탈 붕괴"]];
function studyMul(){const lv=stressLv();return prod(S.traits,"study")*(lv>=2?0.85:lv===1?0.95:1);}
function xpMul(){const lv=stressLv();return prod(S.traits,"xp")*(lv>=2?0.9:1);}
function luckAdd(){const lv=stressLv();return sumK(S.traits,"luck")-(lv>=2?0.05:0);}

function persistLocal(){if(!HAS_DOM)return;try{localStorage.setItem(LS_KEY,JSON.stringify(collect()));}catch(e){}}
function collect(){return {v:1,traits:S.traits.slice(),bg:S.bg?{...S.bg}:null,stress:Math.round(S.stress*10)/10,cnt:JSON.parse(JSON.stringify(S.cnt)),coping:{...S.coping},calmDays:S.calmDays,
  major:S.major?{...S.major}:null,chosen:!!S.chosen,lvOffer:{...S.lvOffer},born:S.born};}
// 이어하기 직후 다시 저장해도 시작 화면의 임시 학과가 남지 않게 한다.
function syncStudentDept(){
  if(R&&R.role==="student"&&S.major?.dept&&G.P.major===S.major.dept&&R.dept!==S.major.dept)R.dept=S.major.dept;}
function applyState(o,fromSave){if(!o||o.v!==1||!valid(o.traits||[]))return false;
  S.traits=o.traits.slice();S.bg=o.bg||rollBg(Math.random,S.traits);S.stress=cl(+o.stress||0,0,100);S.cnt=Object.assign({allnight:0,early:0,talkIds:[],bigSpend:0,smashHits:0},o.cnt||{});
  S.coping=o.coping||{};S.calmDays=o.calmDays|0;S.lvOffer=o.lvOffer||{};S.born=Number.isSafeInteger(o.born)?o.born:0;
  if(fromSave){S.major=o.major||null;S.chosen=!!(o.major);syncStudentDept();}
  refresh();return true;}

/* ═════════ 4. 게임 연결 도우미 ═════════ */
const $=id=>HAS_DOM?document.getElementById(id):null;
const toast=t=>{try{G&&G.toast(t);}catch(e){}};
const queueCard=fn=>{try{if(R&&R.queue)R.queue.push(fn);else fn();}catch(e){}};
const role=()=>R&&R.role;
function eqSync(){// 능력치 보정: W.eq의 프로토타입에 숨은 칸을 둔다. rpg-world의 stat()은 for…in이라 읽고, 저장({...W.eq}, JSON)과 Object.keys(업적 '풀장비')에는 안 잡힌다
  try{const X=W0.RPGX&&W0.RPGX._;if(!X||!X.ITEMS||!Wd||!Wd.eq)return;
    X.ITEMS.__persona={n:"성격 특성",slot:"__persona",fx:QUIET?{}:sumFx(S.traits),d:"페르소나 특성에서 오는 능력치 보정"};
    if(Object.getPrototypeOf(Wd.eq)!==EQP){Object.setPrototypeOf(Wd.eq,EQP);}}catch(e){}}
const EQP={__persona:"__persona"};

/* 학과 배정 */
function collegeOK(c){if(!G||!G.COURSES||!G.COURSES.length)return true;return G.COURSES.some(x=>x.college===c&&G.isUG(x)&&x.year<=2&&(x.cat==="전선"||x.cat==="전필"||x.cat==="교양"));}
function deptCourses(e){if(!G||!G.COURSES)return [];if(/L/.test(e.f))return [];const d=normD(e.d);return G.COURSES.filter(x=>normD(x.dept)===d&&G.isUG(x)&&x.year<=2&&(x.cat==="전선"||x.cat==="전필"||x.cat==="교양"));}
function entryOK(e){if(!collegeOK(e.c))return false;if(/L/.test(e.f))return true;if(!G||!G.COURSES||!G.COURSES.length)return true;const d=normD(e.d);return G.COURSES.some(x=>normD(x.dept)===d&&G.isUG(x));}
const clash=(tt,c)=>c.slots.some(a=>tt.some(o=>o.slots.some(b=>a.d===b.d&&a.s<b.e+10&&b.s<a.e+10)));
function deptTT(e){const own=deptCourses(e);if(!own.length)return null;const codes=new Set(own.map(c=>c.code));
  const tt=G.buildTT(c=>codes.has(c.code)&&!c.slots.some(s=>s.d>4),6,3);if(!tt.length)return null;
  const add=(f,cr,n)=>{const more=G.buildTT(c=>f(c)&&!clash(tt,c)&&!tt.some(o=>o.name===c.name),cr,n);for(const c of more)if(!clash(tt,c)&&!tt.some(o=>o.name===c.name))tt.push(c);};
  const crd=()=>tt.reduce((a,c)=>a+(c.credit||2),0);
  if(crd()<9)add(c=>c.college===e.c&&G.isUG(c)&&c.year<=2&&(c.cat==="전선"||c.cat==="전필"),9-crd(),4-tt.length);
  add(c=>c.college==="학부대학"||(c.cat==="교양"&&G.isUG(c)),Math.max(2,18-crd()),Math.max(1,7-tt.length));return tt;}
function bindProfs(){const P=G.P;P.profOf=new Map();const profs=G.npcs.filter(n=>n.arch==="prof"&&!n.fixed);if(!profs.length)return;
  P.tt.forEach((c,i)=>{const pr=profs[i%profs.length];P.profOf.set(c,pr);if(!pr.tt.includes(c))pr.tt.push(c);try{pr.sched=G.mkSched(pr.arch,pr);}catch(e){}});}
function setDept(e){const P=G.P;P.major=e.d;if(R)R.dept=e.d;try{A&&A.renderUI&&A.renderUI();}catch(_){}try{G.markSide();}catch(_){}}
/* opt: {college: 이 단과대 안에서만, quiet, rng} */
function assignMajor(opt){opt=opt||{};if(!G)return null;const rng=opt.rng||Math.random;
  const e=pickMajor(rng,x=>entryOK(x)&&(!opt.college||x.c===opt.college));if(!e)return null;
  if(!opt.keepTT){try{G.setMajor(e.c);}catch(err){console.warn("persona setMajor",err);}
    try{const tt=deptTT(e);if(tt&&tt.length){G.P.tt=tt;bindProfs();G.newDayClasses();}}catch(err){console.warn("persona deptTT",err);}}
  setDept(e);S.major={college:e.c,dept:e.d,how:opt.how||"무작위(재학생 비율)",n:e.n,f:e.f};persistLocal();
  if(!opt.quiet)toast(`🎲 학과 배정: ${e.c} ${e.d===e.c?"":e.d}, 실제 재학생 비율로 뽑았어요`);
  return {college:e.c,dept:e.d,n:e.n};}

/* ═════════ 5. 스트레스 ═════════ */
let breakQueued=false;
function stressEvent(ev,times,quiet){times=times||1;if(!S.traits)return 0;let up=0,down=0;
  for(const id of S.traits){const t=tr(id);if(t.up&&t.up[ev])up+=t.up[ev];if(t.down&&t.down[ev])down+=t.down[ev];}
  const base={study:0.5,sleep:-10,meal:-2,cat:-2,level:-5,rest:-0.5}[ev]||0;
  let d=(up*prod(S.traits,"sg")-down+base)*times;if(!d)return 0;const before=S.stress;S.stress=cl(S.stress+d,0,100);
  const lb=stressLv(before),la=stressLv();
  if(!quiet&&ready&&Math.abs(d)>=4){const t=S.traits.find(id=>(tr(id).up||{})[ev]||(tr(id).down||{})[ev]);if(t)toast(`${tr(t).e} ${EV[ev]||ev}: 스트레스 ${d>0?"+":""}${Math.round(d)}`);}
  if(la>lb&&la<3&&ready)toast(`${SLAB[la][0]} 스트레스 ${SLAB[la][1]} (${Math.round(S.stress)})`);
  if(S.stress>=100&&!breakQueued){breakQueued=true;queueCard(mentalBreak);}
  hudChip();return d;}
function mentalBreak(){breakQueued=false;if(S.stress<100)return;const own=S.traits.filter(id=>tr(id).k==="c");
  const opts=ORDER.filter(id=>tr(id).k==="c"&&!S.traits.includes(id)).slice().sort(()=>Math.random()-0.5).slice(0,3);
  const done=(id)=>{if(id&&own.length<2){addTrait(id,"멘탈 붕괴를 버티며");S.coping[id]=G?G.dayIdx():0;S.stress=40;}else{S.stress=id?50:60;if(!id&&G)G.P.st=Math.max(0,G.P.st-20);}S.calmDays=0;refresh();try{G.closeCard();}catch(_){}};
  if(QUIET||!G){done(opts[0]&&own.length<2?opts[0]:null);return;}
  G.cardOpen("🤯 멘탈 붕괴","스트레스가 한계에 닿았어요",`<p>머릿속이 하얘졌다. 오늘은 더 못 하겠다. 어떻게 버틸까?</p><div class="perks" id="psBreak"></div><p class="note">고른 대처 특성은 나중에 스트레스가 7일 동안 낮게 유지되면 사라져요.${own.length>=2?" (대처 특성이 이미 2개라 새로 생기지 않아요)":""}</p>`);
  const box=$("psBreak");for(const id of opts){const b=document.createElement("button");b.type="button";b.innerHTML=`<b>${tr(id).e} ${E(tr(id).n)}</b><br><small>${E(tr(id).d)}</small>`;b.onclick=()=>done(id);box.appendChild(b);}
  G.act("그냥 펑펑 운다 (체력 −20)",()=>done(null));}

/* ═════════ 6. 특성 바꾸기, 얻기 ═════════ */
function addTrait(id,why,replace){if(!tr(id)||S.traits.includes(id))return false;const o=OPP(id);let swapped=null;
  if(o&&S.traits.includes(o)){if(!replace&&replace!==undefined)return false;S.traits=S.traits.filter(x=>x!==o);swapped=o;}
  if(isPT(id)&&S.traits.filter(isPT).length>=CAP_PT+1&&!swapped)return false;
  S.traits.push(id);refresh();persistLocal();
  if(ready)toast(swapped?`${tr(swapped).e}→${tr(id).e} 성격이 바뀌었다: ${tr(id).n}${why?" ("+why+")":""}`:`${tr(id).e} 새 특성: ${tr(id).n}${why?" ("+why+")":""}`);
  try{G&&G.post&&G.post("관악당봇",`누군가 '${tr(id).n}' 특성을 얻었대요 ${tr(id).e}`);}catch(_){}return true;}
function removeTrait(id,why){if(!S.traits.includes(id))return;S.traits=S.traits.filter(x=>x!==id);delete S.coping[id];refresh();persistLocal();if(ready)toast(`${tr(id).e} ${tr(id).n} 특성이 사라졌다${why?" ("+why+")":""}`);}
function roll(){S.traits=rollTraits(Math.random).concat(S.traits.filter(id=>tr(id).k==="a"||tr(id).k==="c"));S.bg=rollBg(Math.random,S.traits);S.born=Date.now();refresh();persistLocal();return me();}
function set(ids){if(!Array.isArray(ids))return false;const keep=S.traits.filter(id=>tr(id).k==="a"||tr(id).k==="c");const pt=ids.filter(isPT);
  if(pt.length<1||pt.length>3)return false;const next=[...new Set(pt.concat(keep))];if(!valid(next))return false;S.traits=next;refresh();persistLocal();return true;}
function levelOffer(lv){if(S.lvOffer[lv])return;S.lvOffer[lv]=1;if(S.traits.filter(isPT).length>=CAP_PT)return;
  const pool=ROLLABLE.filter(id=>!S.traits.includes(id)&&!S.traits.includes(OPP(id))).sort(()=>Math.random()-0.5).slice(0,3);if(!pool.length)return;
  if(QUIET||!G){return;}
  queueCard(()=>{G.cardOpen(`🌱 성격이 무르익었다, Lv ${lv}`,"특성 하나를 더할 수 있어요",`<p>캠퍼스에서 보낸 시간이 당신을 조금 바꿨어요.</p><div class="perks" id="psLv"></div>`);
    for(const id of pool){const b=document.createElement("button");b.type="button";b.innerHTML=`<b>${tr(id).e} ${E(tr(id).n)}</b><br><small>${E(tr(id).d)}</small>`;b.onclick=()=>{addTrait(id,"Lv "+lv);G.closeCard();};$("psLv").appendChild(b);}
    G.act("지금 그대로가 좋다",G.closeCard);});}

/* ═════════ 7. NPC 특성 ═════════ */
const STYLE_TR={polite:["polite","kind","planner","calm"],casual:["social","carefree","partier","impulsive"],joker:["mischief","partier","impulsive","social"],dry:["shy","calm","blunt","studious"],worrier:["worrier","shy","planner","diligent"]};
const ARCH_TR={fresh:["partier","social","shy","impulsive","adventurer","worrier","earlybird"],senior:["lazy","carefree","nightowl","spender","blunt","content"],grad:["nightowl","studious","worrier","diligent","homebody","frugal"],
  prof:["studious","ambitious","planner","blunt","polite","calm","earlybird"],club:["partier","social","mischief","adventurer"],staff:["diligent","polite","earlybird","calm","kind"],tour:["adventurer","impulsive","social","content"],
  hiker:["adventurer","earlybird","calm","content"],admin:["planner","diligent","blunt","polite"],cook:["diligent","earlybird","kind","temper"]};
const ARCH_TASTE={fresh:["foodie","catlover","artsy","caffeine"],senior:["caffeine","foodie","athlete"],grad:["caffeine","caffeine","catlover"],prof:["caffeine","artsy","athlete"],club:["artsy","foodie","athlete"],staff:["foodie","catlover"],tour:["artsy","foodie"],hiker:["athlete","athlete","artsy"],admin:["caffeine","catlover"],cook:["foodie","catlover"]};
const npcCache=new Map();
function mindOf(n){try{return W0.Mind&&W0.Mind.mindOf?W0.Mind.mindOf(n):null;}catch(e){return null;}}
function of(n){if(n==null)return null;if(typeof n==="number"&&G)n=G.npcs[n];if(!n||n.isCat)return null;const key=n.id+"|"+n.name;let c=npcCache.get(key);
  if(!c){const h=hashId(n.name+"|"+n.arch+"|"+n.id);const m=mindOf(n);const style=m&&m.style;const out=[];
    const pickFrom=(arr,k)=>{if(!arr||!arr.length)return;for(let i=0;i<arr.length;i++){const id=arr[((h>>>k)+i)%arr.length];if(!out.includes(id)&&!out.includes(OPP(id))){out.push(id);return;}}};
    if(style&&STYLE_TR[style])pickFrom(STYLE_TR[style],2);
    pickFrom(ARCH_TR[n.arch]||ARCH_TR.fresh,6);
    if(out.length<2)pickFrom(ROLLABLE.filter(isP),10);
    if(((h>>>14)%10)<4)pickFrom(ARCH_TASTE[n.arch]||ARCH_TASTE.fresh,17);
    c={traits:out,style:style||null};npcCache.set(key,c);}
  const cp=compat(S.traits,c.traits);return {traits:c.traits.slice(),emojis:emo(c.traits),names:nameList(c.traits),compat:cp,style:c.style};}
const NPC_LINE={
 caffeine:["방금 아아 세 번째 잔이에요.","아아 세 번째 잔이야."],nightowl:["어제 새벽 네 시에 잤어요.","어제 새벽 네 시에 잤어."],earlybird:["아침 7시 학식 줄 서고 왔어요.","아침 7시 학식 찍고 왔지."],
 studious:["오늘 강의 예습은 다 했어요.","오늘 예습 끝냈다."],partier:["오늘 저녁 모임 있는데 올래요?","오늘 저녁 모임 있는데 올래?"],shy:["아, 저, 그... 네.","어... 응."],social:["오늘 만난 사람 중에 제일 반갑네요!","오늘 본 사람 중에 제일 반갑다!"],
 mischief:["어깨에 뭐 묻었어요. ...농담이에요.","너 등에 뭐 묻었어. 뻥이야ㅋㅋ"],kind:["길 헤매면 언제든 물어봐요.","길 헤매면 언제든 물어봐."],foodie:["오늘 학식 메뉴 봤어요? 기대돼요.","오늘 학식 메뉴 봤어? 기대된다."],
 catlover:["아까 자하연에 치즈 있던데 봤어요?","아까 자하연에 치즈 있더라. 봤어?"],adventurer:["캠퍼스 뒤쪽에서 지름길 찾았어요.","뒷길에 지름길 찾았어."],homebody:["얼른 들어가서 눕고 싶어요.","얼른 기숙사 가서 눕고 싶다."],
 worrier:["혹시 과제 마감 오늘 아니죠...?","과제 마감 오늘 아니지...?"],carefree:["뭐, 어떻게든 되겠죠.","뭐 어떻게든 되겠지."],lazy:["오늘은 아무것도 안 하고 싶어요.","오늘은 아무것도 하기 싫다."],diligent:["벌써 할 일 세 개 끝냈어요.","벌써 할 일 세 개 끝냈어."],
 ambitious:["이번 학기 목표는 올 A+예요.","이번 학기 올 A+ 간다."],content:["날씨 좋네요. 서두를 거 없어요.","날씨 좋다. 서두를 거 없어."],impulsive:["갑자기 관악산 가고 싶네요.","갑자기 관악산 가고 싶다."],planner:["다음 일정까지 23분 남았어요.","다음 일정까지 23분 남았어."],
 calm:["오늘도 평온하네요.","오늘도 평온하다."],temper:["셔틀 또 놓쳤어요. 진짜!","셔틀 또 놓쳤어. 진짜!"],spender:["생협에서 후드티 또 샀어요.","생협에서 후드티 또 샀다."],frugal:["천원의 아침밥 먹고 왔어요. 최고예요.","천원 아침밥 먹고 왔지. 최고."],
 polite:["만나서 반가워요. 좋은 하루 보내세요.","반가워. 좋은 하루 보내."],blunt:["솔직히 말하면 오늘 좀 피곤해 보여요.","솔직히 너 오늘 좀 피곤해 보여."],artsy:["아까 자하연 노을 진짜 예뻤어요.","아까 자하연 노을 미쳤어."],athlete:["301동 계단 뛰어서 올라왔어요.","301동 계단 뛰어 올라왔다."]};
const BUBBLE={caffeine:"아아 수혈 필요",nightowl:"밤은 이제부터지",earlybird:"아침 공기 최고",studious:"도서관 자리 있으려나",partier:"오늘 뒤풀이 어디?",shy:"(조용히 지나간다)",foodie:"오늘 학식 뭐야?",catlover:"고양이 어디 갔지",
 worrier:"과제 망했다...",carefree:"뭐 괜찮겠지",lazy:"눕고 싶다",diligent:"다음 할 일!",ambitious:"올 A+ 가자",athlete:"계단 한 번 더?",spender:"택배 또 왔다",frugal:"오늘 지출 0원",adventurer:"저 길은 어디로 가지?",
 artsy:"하늘 색 예쁘다",mischief:"ㅋㅋ 몰래 해야지",kind:"도와드릴까요?",temper:"아 진짜!",calm:"후— 평온",impulsive:"갑자기 떡볶이",planner:"일정 확인",homebody:"집 가고 싶다",blunt:"솔직히 별로",polite:"안녕하세요~",content:"천천히 가자",social:"어 안녕!"};
function npcPolite(n,m){if(["prof","staff","tour","admin"].includes(n.arch))return true;const st=m&&m.style;if(st==="polite"||st==="worrier")return true;
  let stage=0;try{stage=m&&W0.Mind.stage?W0.Mind.stage(m):0;}catch(e){}return stage===0&&st!=="joker"&&st!=="casual";}
function greetExtra(n){const o=of(n);if(!o)return "";const m=mindOf(n);const pol=npcPolite(n,m);
  if(o.compat.same.length&&Math.random()<0.6){const t=tr(o.compat.same[0]);return pol?`어, 우리 둘 다 ${t.e} ${t.n} 타입이네요!`:`어, 우리 둘 다 ${t.e} ${t.n}이네!`;}
  if(o.compat.opp.length&&Math.random()<0.4)return pol?"음, 우리 성격이 좀 다른 것 같네요.":"우리 좀 안 맞는 듯?";
  const id=o.traits[Math.floor(Math.random()*o.traits.length)];const L=NPC_LINE[id];return L?(pol?L[0]:L[1]):"";}
function npcRemember(n,o){const m=mindOf(n);if(!m||!m.mem||!o.compat.same.length)return;const t=tr(o.compat.same[0]);const text=`플레이어도 ${t.e} ${t.n} 성격이라는 걸 알게 된 것`;
  if(m.mem.some(x=>x.text===text))return;m.mem.push({d:G.dayIdx(),t:Math.floor(G.t%1440),kind:"persona",text,imp:2});if(m.tags&&!m.tags.includes("ps:"+o.compat.same[0]))m.tags.push("ps:"+o.compat.same[0]);
  try{W0.Mind.save&&W0.Mind.save();}catch(e){}}
function talkEffect(n){const o=of(n);if(!o||!G)return;const d=G.dayIdx();n.__psDay=n.__psDay||{};if(n.__psDay.d===d)return;const first=!n.met;n.__psDay.d=d;
  let delta=o.compat.score>=20?2:o.compat.score>=10?1:o.compat.score<=-10?-1:0;if(sumK(S.traits,"talk")>0)delta+=1;if(first&&sumK(S.traits,"first")>0)delta+=1;
  if(QUIET)delta=0;
  const m=mindOf(n);if(delta){if(m)m.aff=(m.aff|0)+delta;else n.rel=(n.rel|0)+delta;}
  npcRemember(n,o);
  if(!S.cnt.talkIds.includes(n.id)){S.cnt.talkIds.push(n.id);if(S.cnt.talkIds.length>200)S.cnt.talkIds.shift();}
  S.talkedToday=true;stressEvent("talk",1,true);}

/* ═════════ 8. 화면 ═════════ */
function injectCSS(){if(!HAS_DOM||$("psStyle"))return;const st=document.createElement("style");st.id="psStyle";st.textContent=`
#psChip{cursor:pointer;font-size:12px;white-space:nowrap;padding:0 2px;border-radius:6px;min-width:0;max-width:100%;overflow:hidden;display:inline-flex;align-items:center;gap:6px;color:#c9d2d9}#psChip .t{overflow:hidden;text-overflow:ellipsis}#psChip .t .n{margin-left:3px;color:#8b98a3;font-size:11px}#psChip .s{flex:none;width:34px;height:4px;border-radius:2px;background:#ffffff1f;overflow:hidden}#psChip .s i{display:block;height:100%;background:#5ec2b0}#psChip .s[data-lv="1"] i{background:#f0b33a}#psChip .s[data-lv="2"] i,#psChip .s[data-lv="3"] i{background:#e5675a}
#psChip:hover{background:#ffffff14}#psChip .s{font-size:11px;color:var(--muted,#9aa);letter-spacing:0;margin-left:3px}
.ps-npc{font-size:12.5px;line-height:1.3;margin:0 0 6px;padding:3px 8px;border-radius:8px;background:#ffffff0d;display:flex;gap:8px;align-items:center;flex-wrap:wrap;cursor:pointer;user-select:none}
.ps-npc .em{font-size:15px;letter-spacing:2px}.ps-npc .cp{color:var(--muted,#9aa)}.ps-npc .nm{display:none;width:100%;color:var(--muted,#9aa);font-size:12px}.ps-npc.open .nm{display:block}
.ps-sec .ps-tr{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.ps-tr span{background:#ffffff12;border:1px solid #ffffff1f;border-radius:999px;padding:3px 10px;font-size:13px}
.ps-tr span.a{border-color:#f0b33a66}.ps-tr span.c{border-color:#ff8f6b66}
.ps-bar{height:7px;border-radius:4px;background:#ffffff18;overflow:hidden;margin:3px 0}.ps-bar>i{display:block;height:100%;background:linear-gradient(90deg,#5ec2b0,#f0b33a,#ff6b6b)}
.ps-kv{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;font-size:13px;margin:4px 0}.ps-kv dt{color:var(--muted,#9aa)}.ps-kv dd{margin:0}
.ps-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:6px 0}.ps-pick button{text-align:left;padding:6px 8px;line-height:1.3}
.ps-pick button.on{outline:2px solid var(--amber,#f0b33a)}.ps-pick button:disabled{opacity:.35}
.ps-any{border-style:dashed!important}
@media (max-width:760px){#psChip{font-size:11px;letter-spacing:0;flex-shrink:1;max-width:96px}#psChip .s{display:none}.ps-npc{font-size:11.5px;padding:2px 6px;margin-bottom:4px}.ps-npc .em{font-size:13px}.ps-kv{font-size:12px}.ps-pick{grid-template-columns:1fr 1fr}}`;document.head.appendChild(st);}
function hudChip(){if(!HAS_DOM||!ready)return;const rl=document.querySelector("#rpgHud .rl");if(!rl)return;let c=$("psChip");
  if(!c){c=document.createElement("span");c.id="psChip";c.setAttribute("role","button");c.tabIndex=0;c.title="페르소나 (성격 특성, 스트레스)";c.onclick=e=>{e.stopPropagation();card();};c.onkeydown=e=>{if(e.key==="Enter")card();};
    const lv=$("rpgLv");rl.insertBefore(c,lv||null);}
  // 2026-12-07 이모지 줄 대신 글로: 대표 특성 이름 + 나머지 개수, 스트레스는 가는 막대(사용자 "UI를 현대적으로")
  const lv=Math.min(3,stressLv()),L=SLAB[lv],ts=S.traits.filter(id=>tr(id)),first=ts[0]?tr(ts[0]):null,v=Math.max(0,Math.min(100,Math.round(S.stress)));
  const T=x=>{try{return window.I18N&&I18N.t?I18N.t(x):x;}catch(_){return x;}};
  c.title=ts.map(id=>tr(id).e+" "+T(tr(id).n)).join(", ")+(ts.length?"\n":"")+T("스트레스")+" "+v+" ("+T(L[1])+")";
  const html=`${first?`<span class="t"><span>${E(first.n)}</span>${ts.length>1?`<span class="n">+${ts.length-1}</span>`:""}</span>`:""}<span class="s" data-lv="${lv}"><i style="width:${v}%"></i></span>`;
  if(c._h!==html){c._h=html;c.innerHTML=html;}}
function chips(ids){return `<div class="ps-tr">${ids.map(id=>`<span class="${tr(id).k}" title="${E(tr(id).d)}">${tr(id).e} ${E(tr(id).n)}</span>`).join("")}</div>`;}
function fxText(ids){const f=sumFx(ids);const SN={STA:"체력",INT:"지능",CHA:"매력",LUK:"운"};const a=Object.keys(f).filter(k=>f[k]).map(k=>`${SN[k]} ${f[k]>0?"+":""}${f[k]}`);
  const sm=prod(ids,"study"),xm=prod(ids,"xp");if(sm!==1)a.push(`공부 효율 ${sm>1?"+":""}${Math.round((sm-1)*100)}%`);if(xm!==1)a.push(`경험치 +${Math.round((xm-1)*100)}%`);
  const sg=prod(ids,"sg");if(sg!==1)a.push(`스트레스 ${sg>1?"+":""}${Math.round((sg-1)*100)}%`);if(sumK(ids,"cash"))a.push("지출 5% 환급");if(sumK(ids,"talk"))a.push("대화 호감 +1");return a.join(", ")||"보정 없음";}
function progressHTML(){if(!G)return "";const P=G.P;const rows=[];const has=id=>S.traits.includes(id);
  if(!has("nightowl"))rows.push(`🦉 올빼미: 밤샘 ${Math.min(5,S.cnt.allnight)}/5`);
  if(!has("earlybird"))rows.push(`🌅 아침형: 이른 아침 활동 ${Math.min(7,S.cnt.early)}/7`);
  if(has("lazy")&&R)rows.push(`🦥→🐝 출석 ${Math.min(15,R.cnt.attend|0)}/15`);
  if(has("shy"))rows.push(`🙈→🤝 서로 다른 사람과 대화 ${Math.min(20,S.cnt.talkIds.length)}/20`);
  if(!has("squirrel")&&R)rows.push(`🐿️ 오르막 ${Math.min(500,Math.floor(R.climb||0))}/500m`);
  if(!has("gourmet")&&R)rows.push(`🍚 학식 ${Math.min(15,R.cnt.meals|0)}/15`);
  if(!has("insider"))rows.push(`🌟 아는 사람 ${Math.min(25,G.npcs.filter(n=>n.met).length)}/25`);
  if(!has("veteran")&&R)rows.push(`🎓 Lv ${R.lv}/5`);
  return rows.slice(0,6).map(x=>`<li>${E(x)}</li>`).join("");}
function majorLine(){if(!S.major)return "";const m=S.major;return `${E(m.college)}${m.dept&&m.dept!==m.college?" "+E(m.dept):""} <span class="note">(${E(m.how||"")})</span>`;}
function sectionHTML(full){const L=SLAB[Math.min(3,stressLv())];const b=S.bg||{};
  return `${chips(S.traits)}<div class="note">${E(fxText(S.traits))}</div>
   <div style="margin-top:6px">스트레스 ${L[0]} <b>${Math.round(S.stress)}</b>/100, ${L[1]}</div><div class="ps-bar"><i style="width:${S.stress}%"></i></div>
   <dl class="ps-kv">${S.major?`<dt>학과</dt><dd>${majorLine()}</dd>`:""}<dt>출신</dt><dd>${E(b.from)}</dd><dt>관악에 온 이유</dt><dd>${E(b.why)}</dd><dt>꿈</dt><dd>${E(b.dream)}</dd><dt>버릇</dt><dd>${E(b.habit)}</dd><dt>최애 장소</dt><dd>${E(b.spot)}</dd><dt>자칭 MBTI</dt><dd>${E(b.mbti)}</dd></dl>
   ${full?`<details><summary class="note">특성 얻는 법</summary><ul class="note" style="margin:4px 0;padding-left:18px">${progressHTML()}</ul><p class="note">특성에 맞는 행동은 스트레스를 풀고, 어긋나는 행동은 쌓아요. 같은 특성을 가진 사람과는 금방 친해지고(같은 특성 +10), 상반된 특성이면 서먹해요(−10).</p></details>`:""}`;}
function card(){if(!G)return;G.cardOpen("🪪 페르소나",`${(A&&A.ROLES&&R&&A.ROLES[R.role])?A.ROLES[R.role].name:"나"}, 스트레스 ${Math.round(S.stress)}`,sectionHTML(true));
  G.act("🎲 다시 굴리기",()=>{roll();toast("새 페르소나: "+emo(S.traits));card();});
  G.act("✍️ 직접 고르기",pickCard);
  if(role()==="student")G.act("🏫 학과 다시 뽑기",()=>{const r=assignMajor({how:"무작위(재학생 비율)"});S.chosen=false;card();if(r)toast(`학과: ${r.college} ${r.dept}`);});
  G.act("닫기",G.closeCard,true);}
function pickCard(){let sel=S.traits.filter(isPT);
  const draw=()=>{G.cardOpen("✍️ 성격 고르기",`${sel.length}/3, 서로 반대인 특성은 함께 못 가져요`,`<div class="ps-pick" id="psPick"></div><p class="note">얻은 특성(🐿️🍚🌟🎓)과 대처 특성은 그대로 남아요.</p>`);
    const box=$("psPick");for(const id of ROLLABLE){const t=tr(id);const on=sel.includes(id);const block=!on&&(sel.includes(t.opp)||sel.length>=3||(t.k==="t"&&sel.some(x=>tr(x).k==="t")));
      const b=document.createElement("button");b.type="button";b.className=on?"on":"";b.disabled=block;b.title=t.d;b.innerHTML=`<b>${t.e} ${E(t.n)}</b><br><small>${t.opp?"↔ "+tr(t.opp).e+" "+E(tr(t.opp).n):"취향"}</small>`;
      b.onclick=()=>{sel=on?sel.filter(x=>x!==id):sel.concat(id);draw();};box.appendChild(b);}
    G.act("확정",()=>{if(set(sel)){toast("페르소나: "+emo(S.traits));card();}else toast("1~3개를 골라 주세요");},sel.length>=1);G.act("뒤로",card);};
  draw();}
/* 캐릭터 메뉴(menus.js)의 'char' 탭에 끼우기: #gm-menu가 생기면 #gm-body를 지켜본다 */
let gmObs=null;
function watchMenu(){if(!HAS_DOM)return;const fill=()=>{const menu=$("gm-menu"),body=$("gm-body"),tab=$("gmt-char");if(!menu||!body||!tab||tab.getAttribute("aria-selected")!=="true")return;if(body.querySelector(".ps-sec"))return;
    const sec=document.createElement("div");sec.className="gm-sec ps-sec";sec.innerHTML=`<h3>🪪 페르소나</h3>${sectionHTML(false)}`;const bt=document.createElement("button");bt.type="button";bt.textContent="페르소나 카드, 바꾸기";
    bt.onclick=e=>{e.stopPropagation();try{W0.GameMenu.close();}catch(_){}card();};sec.appendChild(bt);const first=body.querySelector(".gm-grid2");if(first&&first.nextSibling)body.insertBefore(sec,first.nextSibling);else body.appendChild(sec);};
  new MutationObserver(()=>{const body=$("gm-body");if(body&&body!==(gmObs&&gmObs.el)){if(gmObs)gmObs.disconnect();gmObs=new MutationObserver(fill);gmObs.observe(body,{childList:true});gmObs.el=body;fill();}}).observe(document.body,{childList:true});}
/* NPC 대화 카드: talkOpen으로 상대를 기억해 두고 #cbody가 다시 그려질 때마다 이모지 줄을 넣는다 */
let talkT=null,talkExtra=null;
function watchCard(){if(!HAS_DOM)return;const body=$("cbody");if(!body)return;
  const fill=()=>{if(!talkT||$("card").hidden)return;const who=$("cwho");if(!who||who.textContent.indexOf(talkT.name)!==0){talkT=null;return;}
    if(!body.querySelector(".ps-npc")){const o=of(talkT);if(!o)return;const d=document.createElement("div");d.className="ps-npc";d.title="눌러서 성격 보기";
      d.innerHTML=`<span class="em">${o.emojis}</span><span class="cp">${E(o.compat.label)}</span><span class="nm">${E(o.names)}${o.compat.same.length?", 같은 특성 "+emo(o.compat.same):""}${o.compat.opp.length?", 상반 "+emo(o.compat.opp):""}</span>`;
      d.onclick=e=>{e.stopPropagation();d.classList.toggle("open");};body.insertBefore(d,body.firstChild);}
    if(talkExtra){const p=body.querySelector(".mind-line")||body.querySelector("p");if(p&&!p.querySelector(".ps-x")){const s=document.createElement("span");s.className="ps-x";s.textContent=" "+talkExtra;p.appendChild(s);}talkExtra=null;}};
  new MutationObserver(fill).observe(body,{childList:true});new MutationObserver(fill).observe($("cwho"),{childList:true,characterData:true,subtree:true});}

/* '수강신청' 카드: '🎲 아무거나' 버튼과 직접 고르기 감지 */
function watchMajors(){if(!HAS_DOM)return;
  document.addEventListener("click",e=>{const b=e.target&&e.target.closest&&e.target.closest("#majors button");if(!b||b.classList.contains("ps-any"))return;
    S.chosen=true;
    setTimeout(()=>{const col=G&&G.P.major;if(!col||!COLLEGES.includes(col))return;// 단과대만 골랐다 → 학과는 그 단과대 재학생 비율로(영어판 버튼 글자와 무관하게 P.major로 판단)
      const e2=pickMajor(Math.random,x=>x.c===col&&entryOK(x));if(e2){setDept(e2);S.major={college:col,dept:e2.d,how:"단과대 선택, 학과는 재학생 비율",n:e2.n,f:e2.f};persistLocal();}},0);},true);
  // '시간표 다시 짜기'가 P.major를 단과대 이름으로 되돌리면 학과 이름으로 다시 맞춘다
  document.addEventListener("click",e=>{if(!e.target||!e.target.closest||!e.target.closest("#card"))return;setTimeout(()=>{if(G&&S.major&&G.P.major===S.major.college&&S.major.dept&&role()==="student")setDept({c:S.major.college,d:S.major.dept});},0);});
  const add=()=>{const grid=$("majors");if(!grid||grid.querySelector(".ps-any"))return;const b=document.createElement("button");b.type="button";b.className="ps-any";
    b.innerHTML=`<b>🎲 아무거나</b><br><small>실제 학부 재학생 비율로 뽑기 (2025 통계연보)</small>`;
    b.onclick=()=>{const first=/수강신청|Course Registration|Registration/i.test(($("cwho")||{}).textContent||"")||!(R&&R.started&&G.P.tt&&G.P.tt.length&&S.major);const go=()=>{assignMajor({how:"🎲 아무거나(재학생 비율)"});S.chosen=true;G.showTT();
      if(first){$("cacts").innerHTML="";G.act("출발하기",G.closeCard,true);G.act("🎲 다시 뽑기",go);}};go();};grid.insertBefore(b,grid.firstChild);};
  new MutationObserver(add).observe($("cbody"),{childList:true});}

/* ═════════ 9. 매초 살피기: 행동 → 스트레스, 사건 → 특성 ═════════ */
const K={};let lastTick=0;
const CAFE=/카페|커피|라운지|느티나무|투썸|스타벅스|cafe|coffee/i;
function snapshot(){const P=G.P;let cats=0;for(const c of (G.CATS||[]))cats+=c.aff|0;
  return {t:G.t,day:G.dayIdx(),h:G.hourOf(),x:P.x,z:P.z,pay:P.pay,study:R?R.cnt.study:0,attend:R?R.cnt.attend|0:0,meals:R?R.cnt.meals|0:0,club:R?R.cnt.club|0:0,lv:R?R.lv:1,
    dexB:P.dexB?P.dexB.size:0,cats,miss:(P.classes||[]).filter(c=>c.st==="miss").length,qdone:(P.quests||[]).filter(q=>q.done).length,hits:G.SM?G.SM.hits|0:0,inside:P.inside,riding:!!P.riding,met:G.npcs.filter(n=>n.met).length};}
function tick(){if(!ready||!G||!G.P)return;eqSync();const s=snapshot();const p=K.last;K.last=s;if(!p){K.dayStart=s;return;}
  const dt=s.t-p.t;if(dt<0||dt>2000){K.dayStart=s;return;}// 불러오기, 날짜 되돌림
  if(s.day!==p.day)newDay(p,s);
  if(dt>=240){stressEvent("sleep",1);K.sleptAt=s.t;}// 잠, 시간 건너뛰기
  // 공부: 30분마다, 특성에 따라 공부 시간 보정
  const ds=s.study-p.study;if(ds>0&&ds<400){if(!QUIET){const mul=studyMul();if(mul!==1&&R){R.cnt.study+=ds*(mul-1);s.study=R.cnt.study;}}K.studyAcc=(K.studyAcc||0)+ds;while(K.studyAcc>=30){K.studyAcc-=30;stressEvent("study");}}
  if(s.attend>p.attend)stressEvent("attend",s.attend-p.attend);
  if(s.miss>p.miss)stressEvent("skip",s.miss-p.miss);
  if(s.meals>p.meals)stressEvent("meal",s.meals-p.meals);
  if(s.club>p.club)stressEvent("club",s.club-p.club);
  if(s.qdone>p.qdone)stressEvent("quest",s.qdone-p.qdone);
  if(s.cats>p.cats)stressEvent("cat",1);
  if(s.dexB>p.dexB&&s.dexB-p.dexB<5){stressEvent("explore",s.dexB-p.dexB);K.exploredToday=true;}
  if(s.lv>p.lv&&s.lv-p.lv<5){stressEvent("level",s.lv-p.lv);for(let l=p.lv+1;l<=s.lv;l++)if(l%3===0)levelOffer(l);}
  if(s.hits>p.hits){const now=performance.now();if(!K.smT||now-K.smT>8000){K.smT=now;stressEvent("smash");}S.cnt.smashHits+=s.hits-p.hits;}
  // 지출
  const dp=p.pay-s.pay;if(dp>0&&dp<300000){K.spentToday=(K.spentToday||0)+dp;
    if(!QUIET){const cash=sumK(S.traits,"cash");if(cash>0){const back=Math.round(dp*cash/10)*10;if(back>0){G.P.pay+=back;s.pay=G.P.pay;if(back>=100)toast(`🪙 아껴 쓴 덕에 ${back.toLocaleString()}원 돌아왔다`);}}}
    K.spendAcc=(K.spendAcc||0)+dp;while(K.spendAcc>=5000){K.spendAcc-=5000;stressEvent("spend");}}
  // 카페
  if(s.inside&&s.inside!==p.inside){const lb=(s.inside.label||"")+" "+(s.inside.name||"");if(CAFE.test(lb)){K.cafeToday=true;stressEvent("cafe");}}
  // 기숙사에서 쉬기(30분마다)
  if(s.inside&&G.DORMS&&G.DORMS.includes(s.inside)&&dt<60){K.restAcc=(K.restAcc||0)+dt;while(K.restAcc>=30){K.restAcc-=30;stressEvent("rest",1,true);}}
  // 걷기(500m마다), 순간이동, 탈것은 빼고
  const mv=Math.hypot(s.x-p.x,s.z-p.z);if(!s.riding&&mv<40){K.walkAcc=(K.walkAcc||0)+mv;while(K.walkAcc>=500){K.walkAcc-=500;stressEvent("walk",1,true);}}
  // 새벽, 아침(게임 1시간마다)
  if(dt<120){const H=s.h;if(H>=1&&H<5&&!s.inside||H>=1&&H<5&&s.inside&&!(G.DORMS||[]).includes(s.inside)){K.nightAcc=(K.nightAcc||0)+dt;while(K.nightAcc>=60){K.nightAcc-=60;stressEvent("night");}
      if(H>=3&&K.allD!==s.day){K.allD=s.day;S.cnt.allnight++;if(S.cnt.allnight>=5&&!S.traits.includes("nightowl"))addTrait("nightowl","밤샘 5번",true);}}
    if(H>=6&&H<8.5&&mv>0.5){K.earlyAcc=(K.earlyAcc||0)+dt;while(K.earlyAcc>=60){K.earlyAcc-=60;stressEvent("early");}
      if(K.earlyD!==s.day&&K.sleptAt!=null&&s.t-K.sleptAt<300){K.earlyD=s.day;S.cnt.early++;if(S.cnt.early>=7&&!S.traits.includes("earlybird")&&!S.traits.includes("nightowl"))addTrait("earlybird","이른 아침 7번",true);}}}
  // 사건으로 특성 바뀜, 얻음
  if(R){if(S.traits.includes("lazy")&&(R.cnt.attend|0)>=15)addTrait("diligent","출석 15번, 게으름 극복",true);
    if(S.traits.includes("shy")&&S.cnt.talkIds.length>=20)addTrait("social","20명과 대화, 수줍음 극복",true);
    if(!S.traits.includes("squirrel")&&(R.climb||0)>=500)addTrait("squirrel","오르막 500m");
    if(!S.traits.includes("gourmet")&&(R.cnt.meals|0)>=15)addTrait("gourmet","학식 15번");
    if(!S.traits.includes("veteran")&&R.lv>=5)addTrait("veteran","Lv 5");}
  syncStudentDept();// 지갑 복원 뒤 학과 이름 맞추기
  if(!S.traits.includes("insider")&&s.met>=25)addTrait("insider","아는 사람 25명");
  if(S.traits.includes("calm")&&S.cnt.smashHits>=40)addTrait("temper","부수기 40번",true);
  hudChip();}
function newDay(p,s){// 하루 정산: 하루 단위 행동
  const ev=[];if(!S.talkedToday)ev.push("lonely");if(!(K.spentToday>0))ev.push("noSpend");if(!K.exploredToday)ev.push("stale");if(!K.cafeToday)ev.push("noCafe");if(s.pay<3000)ev.push("broke");
  for(const e of ev)stressEvent(e,1,true);
  if((K.spentToday||0)>=50000){S.cnt.bigSpend++;if(S.cnt.bigSpend>=3&&S.traits.includes("frugal"))addTrait("spender","하루 5만 원 넘게 3번",true);}
  // 대처 특성: 스트레스가 30 아래로 7일 → 사라짐
  if(S.stress<30){S.calmDays++;const c=S.traits.find(id=>tr(id).k==="c");if(c&&S.calmDays>=7){removeTrait(c,"마음이 단단해졌다");S.calmDays=0;}}else S.calmDays=0;
  // 충동구매
  if(!QUIET&&S.traits.includes("impulsive")&&Math.random()<0.3&&G.P.pay>=5000){G.P.pay-=3000;s.pay=G.P.pay;stressEvent("spend",1,true);toast("🎲 충동구매: 생협 굿즈 −3,000원 (기분은 좋다)");}
  S.talkedToday=false;K.spentToday=0;K.exploredToday=false;K.cafeToday=false;persistLocal();}

/* ═════════ 10. 고리 붙이기 ═════════ */
function chainRPGX(){const X=W0.RPGX;if(!X||X.__ps)return;X.__ps=true;
  const wrap=(k,fn)=>{const prev=X[k];X[k]=(...a)=>fn(prev?(()=>{try{return prev(...a);}catch(e){console.warn("RPGX "+k,e);}})():undefined,...a);};
  wrap("xpMul",r=>(r==null?1:r)*(QUIET?1:xpMul()));
  wrap("luck",r=>(r||0)+(QUIET?0:luckAdd()));
  wrap("statRows",r=>{const L=SLAB[Math.min(3,stressLv())];return (Array.isArray(r)?r:[]).concat([["성격",emo(S.traits)],["스트레스",L[0]+" "+Math.round(S.stress)]]);});
  wrap("statusHTML",r=>(r||"")+`<h4 style="margin:6px 0 2px">🪪 페르소나</h4>${chips(S.traits)}<p class="note">${E(fxText(S.traits))}, 스트레스 ${Math.round(S.stress)}</p>`);
  wrap("intro",r=>(r||"")+(S.traits.length?`<p class="note">🪪 내 성격: ${E(nameList(S.traits))}, 바꾸려면 HUD의 ${emo(S.traits)} 또는 캐릭터 메뉴(Tab)</p>`:""));
  // 새내기 시작: 학과를 고른 적이 없고 시간표가 없거나 다른 신분(교수 등)에서 넘어왔으면 재학생 비율로 배정.
  // rpg-ids.js 신분증 지갑이 예전 새내기 시간표를 되돌리면(그 뒤에 덮어씀) 그쪽이 이긴다. 불러오기도 마찬가지.
  wrap("start",(r,roleId)=>{const prevRole=lastStart;lastStart=roleId;K.last=null;try{if(roleId==="student"&&!S.chosen&&(!G.P.tt||!G.P.tt.length||!G.P.major||(prevRole&&prevRole!=="student")))assignMajor({quiet:true});else if(roleId==="student"&&S.major&&G.P.major===S.major.college)setDept({c:S.major.college,d:S.major.dept});}catch(e){console.warn("persona start",e);}
    setTimeout(()=>{K.last=null;eqSync();hudChip();},0);return r;});}
let lastStart=null;
function chainRPG(){const MINE={
    talkOpen(t){if(!t||t.isCat)return;talkT=t;try{talkEffect(t);}catch(e){console.warn("persona talk",e);}
      const m=mindOf(t);const known=m?((m.talks|0)>0||m.lastTalk>=0):t.met;talkExtra=(known&&Math.random()<0.35)?greetExtra(t):null;},
    chatter(near){if(!near||!near.length||Math.random()>0.1)return;const n=near[Math.floor(Math.random()*near.length)];const o=of(n);if(!o)return;const id=o.traits[Math.floor(Math.random()*o.traits.length)];
      if(BUBBLE[id]&&G&&G.say){G.say(n,BUBBLE[id]);return true;}}};
  const prev=Object.getOwnPropertyDescriptor(W0,"RPG");let baseVal=W0.RPG||{};
  const getBase=()=>prev&&prev.get?prev.get():baseVal;
  function compose(k){const b=getBase()[k];const mine=MINE[k];
    if(k==="talkOpen")return function(...a){try{mine(...a);}catch(e){console.warn("Persona "+k,e);}return b?b(...a):undefined;};// 먼저 상대를 기억하고 원래(Mind) 카드를 그린다
    if(k==="chatter")return function(...a){let r;try{r=mine(...a);}catch(e){}if(r===true)return true;return b?b(...a):undefined;};
    return b;}
  const px=new Proxy({},{get(t,k){return k in MINE?compose(k):getBase()[k];},set(t,k,v){getBase()[k]=v;return true;},has(t,k){return k in MINE||k in getBase();}});
  try{Object.defineProperty(W0,"RPG",{configurable:true,get(){return px;},set(v){if(prev&&prev.set)prev.set(v);else baseVal=v||{};}});}catch(e){W0.RPG=px;}}
function registerSave(){const RS=W0.RPGSave;if(RS&&RS.register&&!registerSave.done){registerSave.done=true;RS.register("persona",{collect,apply(o){K.last=null;if(o)applyState(o,true);persistLocal();}});/* 불러오기: 카운터, 돈 기준점을 다시 잡는다(환급, 사건 오작동 방지) */}}
function refresh(){if(!ready)return;eqSync();hudChip();}

function boot(){G=W0.__g;const RA=W0.RPG&&W0.RPG._;if(!G||!G.P||!G.npcs||!RA||!W0.__rpg||!W0.RPGX||!W0.__rpgw){setTimeout(boot,150);return;}
  A=RA;R=W0.__rpg;Wd=W0.__rpgw;lastStart=R.started?R.role:null;
  let had=false;try{const o=JSON.parse(localStorage.getItem(LS_KEY)||"null");if(o&&applyState(o,false))had=true;}catch(e){}
  if(!had){S.traits=rollTraits(Math.random);S.bg=rollBg(Math.random,S.traits);S.born=Date.now();}
  chainRPGX();registerSave();injectCSS();watchMenu();watchCard();watchMajors();
  ready=true;eqSync();
  // 학부생인데 학과를 고른 적이 없으면(첫 화면의 균등 무작위 단과대 대신) 재학생 비율로 다시 뽑는다
  try{if((!R.started||R.role==="student")&&!S.chosen&&G.COURSES&&G.COURSES.length)assignMajor({quiet:true});}catch(e){console.warn("persona major",e);}
  persistLocal();hudChip();
  if(!had)setTimeout(()=>toast(`🪪 페르소나: ${nameList(S.traits)}, HUD의 ${emo(S.traits)}를 누르면 바꿀 수 있어요`),1800);
  setInterval(()=>{try{tick();}catch(e){console.warn("persona tick",e);}},1000);
  try{addEventListener("beforeunload",persistLocal);}catch(e){}}

/* ═════════ 11. 공개 API ═════════ */
function me(){return {traits:S.traits.map(id=>({id,e:tr(id).e,n:tr(id).n,k:tr(id).k})),ids:S.traits.slice(),emojis:emo(S.traits),bg:S.bg?{...S.bg}:null,stress:stress(),major:S.major?{...S.major}:null,fx:sumFx(S.traits)};}
function stress(){const lv=stressLv();return {v:Math.round(S.stress*10)/10,level:lv,emoji:SLAB[lv][0],label:SLAB[lv][1]};}
const pub=()=>emo(S.traits.filter(isPT).concat(S.traits.filter(id=>!isPT(id))));// 멀티플레이 공개용: 이모지만
const EMO_SORTED=ORDER.map(id=>[tr(id).e,id]).sort((a,b)=>b[0].length-a[0].length);
function fromPub(str){const out=[];let s=String(str||"").slice(0,64);let guard=0;while(s.length&&guard++<20){const m=EMO_SORTED.find(([e])=>s.startsWith(e));if(!m){s=s.slice(1);continue;}out.push({id:m[1],e:m[0],n:tr(m[1]).n});s=s.slice(m[0].length);}return out;}
W0.Persona={me,of,traits:TRAITS,roll,set,pub,stress,assignMajor,card,compat,fromPub,stressEvent,addTrait,removeTrait,collect,apply:o=>applyState(o,true),
  MAJOR_TABLE,MAJOR_SRC,EV,get ready(){return ready;},S,_:{pickMajor,collegeShares,rollTraits,rollBg,valid,conflicts,sumFx,QUIET}};
if(HAS_DOM){chainRPG();boot();}
})();
