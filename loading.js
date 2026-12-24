/* 관악 로딩 화면 (loading.js): 지도를 불러오는 동안 심즈 로딩창처럼 개그 문구, 꿀팁, 진행바를 보여 준다.
   본체 #loading 상자 안에 관악산 밤하늘, 도는 정문 '샤', 진행바, 꿀팁 띠를 덧붙인다. 원래 h1과 #loadmsg는 그대로 둔다(#loadmsg는 오류가 날 때만 보인다).
   문구 원본은 프로젝트 문서 '로딩-화면-문구.md'. {n} {d} {k}는 그때그때 무작위 숫자로 채운다.
   규칙: 실제 사망, 희생 사건, 실존 인물 이름은 넣지 않는다.
   연출: 수강신청 문구가 떠 있는 동안 진행바가 가끔 뒤로 간다. 끝날 때 99%에서 잠깐 멈춘다("관악의 전통"). 아무 키나 누르면 바로 넘어간다.
   외부 API: window.LoadingLines = {GAGS, TIPS, gag(), tip(), progress(값0~100, 단계이름), finish(끝나면부를함수)}
     본체 boot가 단계마다 progress()를 부르고, 마지막에 finish(()=>$("loading").hidden=true)로 화면을 닫는다.
     loading.js가 없거나 실패해도 본체는 hidden=true로 바로 닫는다. */
(function(){
"use strict";
const GAGS=[
"정문 'ㄱㅅㄷ' 판독 중... 공식: 국립, 서울, 대학교 / 재학생: 걸어서, 산을, 등반",
"302동 직통 셔틀 중간 정차 요청 정중히 거절 중...",
"공대 오르막 경사도 다시 재는 중... 측량 기사님이 중턱에서 하산하심",
"셔틀을 눈앞에서 놓친 사람과 눈 안 마주치는 중...",
"중도 자리 맡아 둔 가방 출석 부르는 중... 가방이 주인보다 오래 공부함",
"학관 천원 아침 줄 서는 중... 앞에 {n}명",
"관악산 화기 봉인 상태 점검 중... 시험기간 아님, 이상 없음",
"\"여기엔 아무것도 없습니다\" 대사 녹음 중... (10번째 테이크)",
"포획틀 속 간식 실종 사건 수사 중... 용의자: 포획틀 위의 왕",
"고양이에게 떡볶이 주려는 학생 말리는 중...",
"수강신청 서버 접속 대기 중... 대기번호 {n}번 (정원 40명)",
"수강신청 장바구니 담는 중... 그리고 전부 놓치는 중",
"학점이 4.3 만점이라고 설명하는 중... 엄마: \"그럼 4.5는 왜 못 받았니\"",
"VERITAS LUX MEA 번역 중... 진리는 나의 빛, 학자금은 나의 빚",
"\"43-1동 앞에서 봐\" 해독 중... 약속 장소가 아니라 암호문이었음",
"동 번호에 규칙이 있다고 믿어 보는 중...",
"301동 엘리베이터 기다리는 중... 계단이 더 빠릅니다",
"기숙사 언덕 오르는 중... 헬스장 등록은 조용히 취소함",
"5511번 버스 탑승 중... 이라기보다 압축 중 (학생.zip)",
"심야셔틀 막차 02:00 알람 맞추는 중... 놓치면 그게 바로 야간 산행",
"레포트_최종_진짜최종_수정3.hwp 저장 중...",
"조별과제 단톡방에 '넵!' 한 줄 남기고 사라진 조원 수색 중...",
"교수님 메일 회신 기다리는 중... D+{d}",
"\"오늘 휴강하실까\" 기도문 렌더링 중...",
"선배 밥약 일곱 번째 잡는 중... 3월 식비 0원 달성 임박",
"샤로수길 웨이팅 명단에 이름 적는 중... 앞에 {n}팀, 예상 입장: 졸업 후",
"연주대 표지석 앞 인증샷 줄 서는 중... 진짜 정상은 3m 위",
"버들골에 돗자리 펴는 중... 잔디는 축제 후유증 회복 중",
"총장잔디 '밟지 마시오' 표지판 은퇴식 준비 중...",
"자하연 벚꽃 개화와 중간고사 일정 동기화 중... (매년 오차 0일)",
"등산객 어르신께 오르막에서 추월당하는 중... 저분은 숨도 안 차심",
"관악산 불기운을 공부 에너지로 상쇄 중... 현재 공부 중인 학생 {n}명",
"시험 당일 학식에서 미역국 빼는 중...",
"전공책 1장만 형광펜으로 도배하는 중... 2장부터는 새 책",
"'이번 학기는 진짜 열심히' 다짐 리셋 중... ({k}번째)",
"개강 주 출석률 98%에서 종강 주 41%로 보간 중...",
"졸업 학점 계산기 두드리다 조용히 닫는 중...",
"축제 라인업 루머 생성 중... 출처: 아는 형의 동아리 선배의 룸메",
"낙성대에 별 떨어뜨리는 중... 내 학점도 같은 궤도로 낙하 중",
"녹슨 골프공 숲속에 숨기는 중... (여기 원래 골프장이었음)",
/* 6집(동아리, 캠퍼스 밈)과 함께 더한 줄 */
"야구부 승률 다시 계산 중... 이번엔 진짜",
"19동 중력가속도 부호 확인 중... 또 음수",
"36동 2층에서 3층 가는 길 탐색 중... 밖으로 나가세요",
"자하연 잉어 펌웨어 올리는 중... 못 본 걸로 해 주세요",
"자하연 오리에게 학번 밝히는 중... 오리가 선배였음",
"로켓 동아리 택배를 연극 동아리에서 찾아오는 중...",
"오케스트라 동아리 방학 일정 불러오는 중... 방학이 개강임",
"정문엔 비, 301동엔 눈 내리게 하는 중...",
"주말 버스 좌석을 등산객에게 배정하는 중...",
"오늘의 공사 펜스 위치 무작위로 정하는 중... 1975년부터 조성 중",
/* 건의함과 함께 더한 줄 (2026-11-29 유머 손질) */
"서울대입구역에서 서울대 입구 찾는 중... 없음 (2km 남음)",
"새내기에게 \"여기가 정문이야\" 알려 주는 중... 강의실까지는 이제 30분",
"길 묻는 중... \"저기 산 보이죠? 그 위예요\"",
"시간표 짜는 중... 쉬는 시간 15분, 이동 거리 1.8km, 고도차 80m",
"1교시를 신청한 과거의 나에게 내용증명 보내는 중...",
"\"질문 있나요?\" 이후의 정적 렌더링 중... 3초, 4초, 5초",
"교수님: \"이건 고등학교 때 다 배웠죠?\" ... 고등학교 다시 다녀오는 중",
"중간고사 평균 31점 확인 중... 내 점수 29점, 이게 선방인지 계산 중",
"과방 소파에서 화석 선배 발굴 중... 학번 연대 측정 불가",
"눈 온 날 공대 내리막을 엉덩이로 하산 중...",
"등교를 체육 학점으로 인정해 달라는 건의서 쓰는 중...",
"\"이번 시험 쉽게 냈어요\" 번역 중... (교수님 기준)",
"오픈북 시험 준비 중... 책을 열어도 답은 안 열림",
/* 건의함 2026-11-30 건의에서 (차가 비싸요, 동아리 두 개 이상 되나요) */
"중고 세단 가격표 보는 중... 걷기 좋은 캠퍼스였네",
"동아리 세 번째 가입서 쓰는 중... 몸은 하나, 금요일도 하나",
"자하연 마을 전입 신고하는 중... 이장님(오리)이 서류를 물고 가심",
"AI에게 '안녕, 나 방금 입학했어' 보내는 중... 첫 조언: 편한 신발",
"기숙사 샤워기에서 셋째 온도 찾는 중... 온수와 냉수 사이 2mm",
"자하연 옆 동상과 물멍 대결 중... 상대는 한 번도 진 적 없음",
"이 문구가 썰렁했다면 건의함에 더 웃긴 걸 넣어 주세요... 진심입니다 (Tab 메뉴 → 💡 건의함)"
];
const TIPS=[
"들개를 만나면 뒤돌아 뛰지 마세요. 들고 있던 음식을 내려놓고 천천히 옆길로 가면 됩니다.",
"고양이에게 사람 음식을 주면 안 돼요. 짠 음식은 고양이에게 위험합니다.",
"'직통 302동' 셔틀 줄이 유난히 짧은 데는 이유가 있습니다.",
"아침 8~9시에 학관에 가면 천 원으로 하루치 체력을 살 수 있어요.",
"밤 22시가 넘으면 버들골 분위기가 달라집니다.",
"연주대 표지석이 진짜 정상은 아닙니다.",
"노을 질 무렵 자하연 근처에서 누군가 시를 읊는다는 소문이 있어요.",
"정문 앞에서 gsd를 쳐 보세요.",
"셔틀 기사님에게 계속 말을 걸어 보세요. 대답은… 같습니다.",
"시험기간엔 학생이 줄고, 관악산이 뜨거워집니다.",
"경비가 \"아무것도 없다\"고 하면 정말 아무것도 없는 겁니다. 아마도.",
"숲에서 녹슨 골프공을 주웠다면, 그건 이 캠퍼스가 한때 골프장이었다는 증거예요.",
"L 키를 누르면 지금까지 모은 전설 도감이 열립니다.",
"H 키로 화면의 창을 한 번에 숨길 수 있어요.",
"한밤 자하연 물속을 잘 보세요. 뭔가 깜박입니다.",
"해 질 녘 대운동장에는 아주 오래된 선배가 나옵니다.",
"야구부, 농대 밴드, 로켓 오배송을 다 풀면 학생회관에서 새 이야기가 열립니다.",
"더 웃긴 개그가 떠올랐나요? Tab 메뉴의 💡 건의함에 넣어 주세요. 채택되면 닉네임과 함께 게임에 실립니다."
];
/* 쉬는 틈에 읽는 모듈(memes.js)은 로딩이 끝난 뒤에 오므로, 지난번에 남겨 둔 문구를 여기서 섞는다(처음 온 사람은 기본 문구만).
   키가 gwanak로 시작하지 않아 멀티플레이 서버 저장에는 실리지 않는다. */
try{const x=JSON.parse(localStorage.getItem("snurpg-loading-extra")||"null"),ok=a=>Array.isArray(a)?a.filter(v=>typeof v==="string"&&v&&v.length<300):[];
  if(x?.v===2&&!(window.I18N&&I18N.lang==="en")){
    const add=(list,extra,limit)=>{
      const seen=new Set(list);
      for(const v of ok(extra).slice(0,limit))if(!seen.has(v)){list.push(v);seen.add(v);}
    };
    add(GAGS,x.g,4);add(TIPS,x.t,3);
  }
}catch(e){}
const NINETY_NINE="99%에서 멈추는 건 관악의 전통입니다...";
const DONE_LINE="로딩 완료! 오늘도 등산 화이팅";
const ri=n=>Math.floor(Math.random()*n);
const fill=s=>s.replace("{n}",String(40+ri(2960))).replace("{d}",String(3+ri(60))).replace("{k}",String(4+ri(20)));
let gi=ri(GAGS.length),ti=ri(TIPS.length);
const gag=()=>fill(GAGS[gi=(gi+1+ri(GAGS.length-1))%GAGS.length]);
const tip=()=>TIPS[ti=(ti+1+ri(TIPS.length-1))%TIPS.length];
const API={GAGS,TIPS,gag,tip,progress:()=>{},finish:cb=>{cb&&cb();}};
window.LoadingLines=API;

const box=document.getElementById("loading");if(!box)return;
const inner=box.firstElementChild||box;
const reduce=matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;

/* ───── 모양 (2026-12-20 새 단장) ─────
   밤의 관악산 능선 뒤로 진행만큼 동이 트고, 진행바는 등산로를 따라 연주대까지 오르는 사람 점으로 보인다.
   움직이는 것은 모두 transform, opacity만 써서 본체가 건물을 짓느라 바쁠 때도 합성기에서 부드럽게 돈다.
   아래 띠(.ll-dock)에 꿀팁과, 다른 파일이 붙이는 '바로 들어가기'(#loadSkip, index.html), 'GPS 모드로 이동'(#field-jump, field-link.js)을 모아 겹치지 않게 한다. */
const css=document.createElement("style");css.textContent=`
#loading.ll{background:linear-gradient(180deg,#070d18 0%,#0d1a2b 42%,#1a2c42 78%,#243a52 100%);overflow:hidden;padding-bottom:calc(132px + env(safe-area-inset-bottom,0px));box-sizing:border-box;perspective:900px}
#loading.ll>div:not(.ll-bg):not(.ll-dock){position:relative;z-index:2;display:grid;justify-items:center;width:min(620px,100%)}
.ll-bg{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.ll-bg>*{position:absolute}
.ll-dawn{inset:0;opacity:0;background:linear-gradient(180deg,#1b2f52 0%,#3d4f7c 38%,#9a7088 64%,#e6946e 84%,#f7c070 100%);will-change:opacity}
.ll-sun{left:50%;bottom:16%;width:min(90vw,900px);aspect-ratio:2/1;margin-left:min(-45vw,-450px);border-radius:50% 50% 0 0;background:radial-gradient(50% 100% at 50% 100%,#ffd58acc 0%,#f6a96155 38%,#f6a96100 72%);opacity:0;transform:translateY(30%);will-change:transform,opacity}
.ll-stars{inset:0 0 30% 0;will-change:opacity}
.ll-stars i{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;animation:llTw 3.4s infinite ease-in-out}
.ll-stars i.b{width:3px;height:3px;box-shadow:0 0 6px #fff}
@keyframes llTw{50%{opacity:.12}}
.ll-shoot{top:12%;left:62%;width:140px;height:2px;border-radius:2px;background:linear-gradient(90deg,#fff0,#fffd);transform:rotate(-24deg) translateX(0);opacity:0;animation:llShoot 9s 2.5s infinite ease-out}
@keyframes llShoot{0%{opacity:0;transform:rotate(-24deg) translateX(0)}2%{opacity:1}9%{opacity:0;transform:rotate(-24deg) translateX(-360px)}100%{opacity:0;transform:rotate(-24deg) translateX(-360px)}}
.ll-moon{top:9%;right:12%;width:46px;height:46px;border-radius:50%;background:radial-gradient(circle at 36% 34%,#fffbe8 0%,#f1e8c8 55%,#d8cba3 100%);box-shadow:0 0 30px 6px #f6eccb40,0 0 90px 30px #f6eccb14;will-change:opacity}
.ll-far,.ll-mid,.ll-near{left:calc(50% - max(56%,520px));width:max(112%,1040px);bottom:0;will-change:transform}
.ll-far{height:37%;animation:llDrift 38s infinite alternate ease-in-out}
.ll-mid{height:27%;animation:llDrift 26s infinite alternate-reverse ease-in-out}
.ll-near{height:17%;left:-2%;width:104%;min-width:0}
.ll-far svg,.ll-mid svg,.ll-near svg{position:absolute;inset:0;width:100%;height:100%}
@keyframes llDrift{to{transform:translateX(-2.5%)}}
.ll-beacon{position:absolute;width:5px;height:5px;margin:-2px 0 0 -2px;border-radius:50%;background:#ff5a4a;box-shadow:0 0 8px 2px #ff5a4a99;animation:llBlink 1.6s infinite steps(1,end)}
@keyframes llBlink{50%{opacity:.15}}
.ll-glow{left:50%;top:44%;width:min(110vw,820px);aspect-ratio:1.6/1;transform:translate(-50%,-50%);background:radial-gradient(closest-side,#0a1322b0,#0a132200);z-index:1}
.ll-kicker{margin:0 0 10px;font:600 11px/1 system-ui,sans-serif;letter-spacing:.42em;padding-left:.42em;color:#9fc6c9;text-transform:uppercase;opacity:.85}
.ll-key{position:relative;width:118px;height:118px;margin-bottom:10px;display:grid;place-items:center}
.ll-key::before{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle,#f0b33a33 0%,#f0b33a10 45%,#f0b33a00 70%);animation:llPulse 3.6s infinite ease-in-out}
.ll-key svg{position:absolute;inset:-8px;width:calc(100% + 16px);height:calc(100% + 16px);animation:llOrbit 14s infinite linear}
.ll-key b{position:relative;font:400 86px/1 var(--display);color:var(--amber);background:linear-gradient(180deg,#ffe29a 0%,#f0b33a 55%,#c9821b 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 14px #f0b33a66) drop-shadow(0 4px 0 #6d4a0f);animation:llFloat 4.2s infinite ease-in-out}
@keyframes llPulse{50%{transform:scale(1.12);opacity:.6}}
@keyframes llOrbit{to{transform:rotate(360deg)}}
@keyframes llFloat{50%{transform:translateY(-5px)}}
#loading.ll h1{font:400 clamp(34px,6vw,52px)/1 var(--display);letter-spacing:.02em;color:var(--ink);text-shadow:0 2px 18px #000a,0 0 2px #0008}
#loading.ll h1 em{font-style:normal;color:var(--amber)}
#loading.ll .ll-mission{margin:12px 0 0;max-width:33em;padding:0 14px;color:#b9c8cf;font:400 clamp(12px,2.4vw,13.5px)/1.6 system-ui,sans-serif;text-align:center;word-break:keep-all;text-shadow:0 1px 8px #000c}
#loading.ll .ll-mission strong{display:inline-block;margin-bottom:3px;padding:2px 10px;border-radius:99px;background:#5ec2b026;border:1px solid #5ec2b055;color:#d9f2ec;font-weight:600;font-size:12px;letter-spacing:.02em}
#loading.ll #loadmsg{display:none}
#loading.ll-err #loadmsg{display:block;color:var(--rose)}
#loading #loadgag{font:400 clamp(19px,3.3vw,26px)/1.35 var(--display);color:#fff6e2;margin:22px 0 0;min-height:2.7em;max-width:22em;text-wrap:balance;word-break:keep-all;text-shadow:0 2px 14px #000c;transition:opacity .28s,transform .28s}
#loading #loadgag.out{opacity:0;transform:translateY(8px)}
.ll-bar{width:min(500px,88vw);margin-top:14px}
.ll-trail{display:block;width:100%;height:auto;overflow:visible}
.ll-trail .tr-bg{fill:none;stroke:#ffffff2e;stroke-width:3;stroke-linecap:round;stroke-dasharray:1 7}
.ll-trail #loadfill{fill:none;stroke:url(#llGrad);stroke-width:4;stroke-linecap:round;filter:drop-shadow(0 0 4px #f0b33a88)}
.ll-trail .tr-hk circle.c{fill:#fff6e2;stroke:#f0b33a;stroke-width:2}
.ll-trail .tr-hk circle.r{fill:none;stroke:#f0b33a;stroke-width:1.5;transform-box:fill-box;transform-origin:center;animation:llRing 1.8s infinite ease-out}
@keyframes llRing{from{transform:scale(.6);opacity:.9}to{transform:scale(2.4);opacity:0}}
.ll-trail .tr-flag path{fill:var(--rose);transform-box:fill-box;transform-origin:left center;animation:llWave 1.4s infinite ease-in-out}
.ll-trail .tr-flag line{stroke:#d9e5e8;stroke-width:1.5}
.ll-trail .tr-peak{font:600 10px system-ui,sans-serif;fill:#c9d6db;letter-spacing:.04em}
@keyframes llWave{50%{transform:scaleX(.75)}}
.ll-row{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-top:4px;font-size:13px;color:#a9b9c1;text-shadow:0 1px 6px #000c}
#loadstage{text-align:left}
#loadpct{font:400 20px/1 var(--display);font-variant-numeric:tabular-nums;color:var(--amber)}
.ll-err #loadfill{stroke:var(--rose)}
.ll-dock{position:absolute;z-index:3;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(640px,calc(100% - 24px));display:flex;flex-direction:column;align-items:center;gap:10px}
#loading #loadtip{box-sizing:border-box;width:100%;margin:0;padding:12px 16px 12px 14px;border-radius:14px;background:#0a121ccc;border:1px solid #ffffff1c;box-shadow:0 10px 30px #0006;color:#cfd9df;font-size:14px;line-height:1.5;text-align:left;word-break:keep-all;transition:opacity .25s;display:flex;gap:10px;align-items:flex-start}
#loading #loadtip b{flex:none;padding:3px 9px 2px;border-radius:99px;background:var(--amber);color:#1b2733;font:400 13px/1.2 var(--display);margin-top:1px}
.ll-acts{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.ll-acts:empty{display:none}
.ll-acts>*{position:static!important;transform:none!important;left:auto!important;right:auto!important;bottom:auto!important;margin:0!important;min-height:42px;box-sizing:border-box;display:inline-flex!important;align-items:center;padding:10px 20px!important;border-radius:999px!important;font:600 14px/1 system-ui,sans-serif!important;text-decoration:none;backdrop-filter:none}
.ll-acts #loadSkip{background:var(--amber)!important;color:#1b2733!important;border:0!important;box-shadow:0 6px 20px #f0b33a40;cursor:pointer;animation:llIn .4s ease-out}
.ll-acts #field-jump{background:#0a121ccc!important;border:1px solid #ffffff33!important;color:#eef1f4!important}
@keyframes llIn{from{opacity:0;transform:translateY(6px)}}
#loading.ll-done .ll-dawn{opacity:1!important;transition:opacity .3s}
#loading.ll-out{opacity:0;transform:scale(1.035);transition:opacity .24s ease-in,transform .24s ease-in}
@media (max-width:900px){.ll-dock{bottom:calc(54px + env(safe-area-inset-bottom,0px))}#loading.ll{padding-bottom:calc(176px + env(safe-area-inset-bottom,0px))}}
@media (max-width:600px){.ll-key{width:88px;height:88px;margin-bottom:6px}.ll-key b{font-size:64px}.ll-moon{width:34px;height:34px;right:9%;top:7%}#loading #loadtip{font-size:13px;padding:10px 12px}.ll-kicker{font-size:10px}}
@media (max-height:560px){#loading.ll{padding-bottom:calc(70px + env(safe-area-inset-bottom,0px))}.ll-key,.ll-kicker,#loading.ll .ll-mission{display:none}#loading #loadtip{display:none}#loading #loadgag{margin-top:10px;font-size:18px;min-height:2.7em}.ll-bar{margin-top:6px;width:min(440px,70vw)}.ll-dock{bottom:calc(10px + env(safe-area-inset-bottom,0px))}}
@media (max-height:700px) and (min-height:561px){.ll-key{width:76px;height:76px}.ll-key b{font-size:56px}#loading.ll .ll-mission br,#loading.ll .ll-mtext{display:none}}
@media (prefers-reduced-motion:reduce){.ll-bg *,.ll-key *,.ll-key::before,.ll-trail *{animation:none!important}#loadgag,#loadtip{transition:none}}`;
document.head.appendChild(css);
box.classList.add("ll");

/* 하늘, 산, 캠퍼스 실루엣 */
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
let top=[0,1e9];const ridge=(w,h,base,amp,steps,peakAt,peakH,jag)=>{let d=`M0 ${h}`;top=[0,1e9];for(let i=0;i<=steps;i++){const x=w*i/steps,u=i/steps;
  const hill=Math.exp(-Math.pow((u-peakAt)/.16,2))*peakH+Math.sin(u*9.3+base)*amp*.35+Math.sin(u*23.1)*amp*.18;
  const y=h-(base+hill+(rnd()-.5)*jag);if(y/h<top[1])top=[x/w,y/h];d+=` L${x.toFixed(1)} ${Math.max(4,y).toFixed(1)}`;}return d+` L${w} ${h}Z`;};
let campus="";{let x=0;while(x<1600){const w=40+rnd()*90,hh=28+rnd()*70,g=6+rnd()*26;campus+=`<rect x="${x.toFixed(0)}" y="${(200-hh).toFixed(0)}" width="${w.toFixed(0)}" height="${hh.toFixed(0)}"/>`;
  for(let wy=200-hh+8;wy<192;wy+=11)for(let wx=x+6;wx<x+w-6;wx+=10)if(rnd()<.22)campus+=`<rect class="w" x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="4" height="5" opacity="${(.45+rnd()*.55).toFixed(2)}"/>`;x+=w+g;}}
const bg=document.createElement("div");bg.className="ll-bg";bg.setAttribute("aria-hidden","true");
const stars=Array.from({length:70},(_,i)=>`<i${i%9===0?' class="b"':""} style="left:${(rnd()*100).toFixed(1)}%;top:${(rnd()*100).toFixed(1)}%;animation-delay:${(rnd()*3.4).toFixed(2)}s;opacity:${(.3+rnd()*.7).toFixed(2)}"></i>`).join("");
bg.innerHTML=`<div class="ll-dawn"></div><div class="ll-stars">${stars}</div><div class="ll-shoot"></div><div class="ll-moon"></div><div class="ll-sun"></div>
<div class="ll-far"><svg viewBox="0 0 1600 400" preserveAspectRatio="none"><path d="${ridge(1600,400,150,60,90,.58,175,14)}" fill="#22364d"/></svg><i class="ll-beacon" style="left:${(top[0]*100).toFixed(2)}%;top:${(top[1]*100-1.2).toFixed(2)}%"></i></div>
<div class="ll-mid"><svg viewBox="0 0 1600 400" preserveAspectRatio="none"><path d="${ridge(1600,400,120,70,70,.3,120,10)}" fill="#172840"/></svg></div>
<div class="ll-near"><svg viewBox="0 0 1600 200" preserveAspectRatio="none"><g fill="#0c1624">${campus.replace(/<rect class="w"[^>]*>/g,"")}</g><g fill="#ffc96b">${(campus.match(/<rect class="w"[^>]*>/g)||[]).join("")}</g><rect x="0" y="190" width="1600" height="10" fill="#0c1624"/></svg></div>
<div class="ll-glow"></div>`;
box.insertBefore(bg,box.firstChild);
const dawn=bg.querySelector(".ll-dawn"),sun=bg.querySelector(".ll-sun"),starsEl=bg.querySelector(".ll-stars"),moon=bg.querySelector(".ll-moon");

const kicker=document.createElement("p");kicker.className="ll-kicker";kicker.textContent="Gwanak Campus";
const key=document.createElement("div");key.className="ll-key";key.setAttribute("aria-hidden","true");
key.innerHTML=`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="#f0b33a" stroke-opacity=".28" stroke-width=".8" stroke-dasharray="2 5"/><circle cx="50" cy="4" r="2.2" fill="#ffe29a"/></svg><b>샤</b>`;
inner.insertBefore(key,inner.firstChild);inner.insertBefore(kicker,key);
const mission=document.createElement("p");mission.className="ll-mission";
const missionTitle=document.createElement("strong");missionTitle.textContent="모두가 만드는 SNU Online";
const missionText=document.createElement("span");missionText.className="ll-mtext";
mission.append(missionTitle,document.createElement("br"),missionText);missionText.append(document.createTextNode("누구나 참여할 수 있는 오픈소스 온라인 게임입니다. AI가 운영을 돕고, 여러분의 아이디어와 추억으로 관악을 만들어 갑니다. 건의함에 하고 싶은 이야기를 남겨 주세요."));
const heading=inner.querySelector("h1");if(heading){if(heading.textContent.trim()==="SNU Online")heading.innerHTML="SNU <em>Online</em>";heading.after(mission);}else inner.appendChild(mission);
const g=document.createElement("p");g.id="loadgag";g.setAttribute("aria-live","polite");
const bar=document.createElement("div");bar.className="ll-bar";
const TRAIL="M10 50 C40 49 58 44 84 43 S128 38 150 40 S196 31 222 33 S268 24 292 26 S338 17 362 19 S412 9 436 12";
bar.innerHTML=`<svg class="ll-trail" viewBox="0 0 470 62" role="progressbar" aria-label="불러오는 중" aria-valuemin="0" aria-valuemax="100"><defs><linearGradient id="llGrad" x1="0" x2="1"><stop offset="0" stop-color="#e9776b"/><stop offset="1" stop-color="#f0b33a"/></linearGradient></defs>
<path class="tr-bg" d="${TRAIL}"/><path id="loadfill" d="${TRAIL}"/>
<g class="tr-flag"><line x1="436" y1="12" x2="436" y2="-6"/><path d="M436 -6 L452 -1.5 L436 3Z"/><text class="tr-peak" x="436" y="30" text-anchor="middle"></text></g>
<g class="tr-hk"><circle class="r" r="5"/><circle class="c" r="4.5"/></g></svg>
<div class="ll-row"><span id="loadstage">캠퍼스 지도 받는 중</span><span id="loadpct">0%</span></div>`;
inner.appendChild(g);inner.appendChild(bar);
bar.querySelector(".tr-peak").textContent=L("연주대","Yeonjudae");
const dock=document.createElement("div");dock.className="ll-dock";
const t=document.createElement("p");t.id="loadtip";const acts=document.createElement("div");acts.className="ll-acts";
dock.append(t,acts);box.appendChild(dock);
const fillEl=bar.querySelector("#loadfill"),pctEl=bar.querySelector("#loadpct"),stageEl=bar.querySelector("#loadstage"),track=bar.querySelector(".ll-trail"),hiker=bar.querySelector(".tr-hk");
let TL=420;try{TL=fillEl.getTotalLength()||TL;}catch(e){}
fillEl.style.strokeDasharray=TL+" "+(TL+20);

/* 다른 파일이 body에 붙이는 단추를 아래 띠로 모은다(겹침 방지). 그 파일들은 id로 찾고 remove()만 하므로 옮겨도 된다 */
const adopt=()=>{for(const id of ["loadSkip","field-jump"]){const el=document.getElementById(id);if(el&&el.parentNode!==acts)acts.appendChild(el);}};
let MO=null;try{MO=new MutationObserver(adopt);MO.observe(document.body||document.documentElement,{childList:true});}catch(e){}
if(!document.body)document.addEventListener("DOMContentLoaded",()=>{adopt();try{MO&&MO.disconnect();MO=new MutationObserver(adopt);MO.observe(document.body,{childList:true});}catch(e){}},{once:true});

/* ───── 움직임 ───── */
let shown=0,real=0,cur="",ending=false,over=false,lastV=-1;
const render=()=>{const v=Math.floor(shown);if(v===lastV)return;lastV=v;const p=v/100;
  fillEl.style.strokeDashoffset=String(TL*(1-p));pctEl.textContent=v+"%";track.setAttribute("aria-valuenow",v);
  try{const pt=fillEl.getPointAtLength(TL*p);hiker.setAttribute("transform",`translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);}catch(e){}
  /* 진행만큼 동이 튼다 */
  dawn.style.opacity=(p*p*.85).toFixed(3);starsEl.style.opacity=(1-p*.75).toFixed(3);moon.style.opacity=(1-p*.95).toFixed(3);
  sun.style.opacity=(Math.max(0,p-.35)/.65).toFixed(3);sun.style.transform=`translateY(${((1-p)*30).toFixed(1)}%)`;};
const swapGag=s=>{if(reduce){g.textContent=s;return;}g.classList.add("out");setTimeout(()=>{g.textContent=s;g.classList.remove("out");},280);};
const nextGag=()=>{if(ending)return;cur=gag();swapGag(cur);};
const setTip=()=>{t.innerHTML="<b>꿀팁</b>";const s=document.createElement("span");s.textContent=tip();t.appendChild(s);};
cur=gag();g.textContent=cur;setTip();render();

const tick=()=>{
  if(ending||over)return;
  /* 수강신청은 원래 뒤로 갑니다 */
  if(cur.startsWith("수강신청")&&shown>12&&Math.random()<.3){shown=Math.max(0,shown-(3+ri(6)));render();return;}
  if(Math.random()<.2)return; /* 가끔 멈칫 */
  const ceil=Math.min(96,real+16);
  if(shown<real)shown=Math.min(real,shown+3);
  else if(shown<ceil)shown+=Math.max(.15,(ceil-shown)*.04);
  render();
};
const A=setInterval(nextGag,2800),B=setInterval(()=>{if(!ending){t.style.opacity="0";setTimeout(()=>{setTip();t.style.opacity="1";},250);}},7000),C=setInterval(tick,220);
const stop=()=>{over=true;clearInterval(A);clearInterval(B);clearInterval(C);clearInterval(W);try{MO&&MO.disconnect();}catch(e){}};
/* 본체가 직접 hidden을 켜거나 상자를 없애면 스스로 멈춘다 */
const W=setInterval(()=>{if(box.hidden||!document.body.contains(box))stop();},500);
/* 지도 읽기에 실패하면(#loadmsg에 오류) 문구를 멈추고 오류를 보인다 */
const msg=document.getElementById("loadmsg");
if(msg&&window.MutationObserver)new MutationObserver(()=>{if(/못했|오류|실패/.test(msg.textContent)){box.classList.add("ll-err");stop();g.textContent="관악산이 길을 막았어요.";stageEl.textContent="불러오기 실패";}}).observe(msg,{childList:true,characterData:true,subtree:true});

API.progress=(v,label)=>{if(over||ending)return;real=Math.max(real,Math.min(99,+v||0));if(label)stageEl.textContent=label;
  /* 본체가 무거운 작업(건물 짓기)에 들어가면 화면이 잠깐 멈추므로, 보고받은 값 근처까지 바로 당겨 둔다 */
  shown=Math.max(shown,real-6);render();};
API.finish=cb=>{
  if(over||ending){cb&&cb();return;}
  ending=true;real=99;stageEl.textContent="거의 다 됐어요";
  let closed=false;
  const close=()=>{if(closed)return;closed=true;removeEventListener("keydown",skip,true);box.removeEventListener("pointerdown",skip);
    shown=100;render();box.classList.add("ll-done");g.classList.remove("out");g.textContent=DONE_LINE;stageEl.textContent="입장!";
    setTimeout(()=>{box.classList.add("ll-out");setTimeout(()=>{stop();cb&&cb();box.classList.remove("ll-out","ll-done");},reduce?0:240);},reduce?80:160);};
  const skip=()=>close();
  addEventListener("keydown",skip,true);box.addEventListener("pointerdown",skip);
  /* 99%까지 빠르게 채우고 잠깐 멈춘 뒤 바로 입장 */
  const run=()=>{if(closed)return;if(shown<99){shown=Math.min(99,shown+14);render();setTimeout(run,25);return;}
    g.classList.remove("out");g.textContent=NINETY_NINE;setTimeout(close,320);};
  run();
};
})();
