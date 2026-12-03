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
"ㄱㅅㄷ 새 해석 공모 중... 금상: '교수님 살려 주세요' (ㄷ은 손이 떨려서 난 오타)",
"302동 직통 셔틀 중간 정차 요청 정중히 거절 중...",
"공대 오르막 경사도 다시 재는 중... 측량 기사님이 중턱에서 하산하심",
"셔틀을 눈앞에서 놓친 사람과 눈 안 마주치는 중...",
"중도 자리 맡아 둔 가방 출석 부르는 중... 가방이 주인보다 오래 공부함",
"학관 천원 아침 줄 서는 중... 앞에 {n}명",
"관악산 화기 봉인 상태 점검 중... 시험기간 아님, 이상 없음",
"지하 시설이 태권V 격납고가 아님을 재확인 중...",
"\"여기엔 아무것도 없습니다\" 대사 녹음 중... (10번째 테이크)",
"포획틀 속 간식 실종 사건 수사 중... 용의자: 포획틀 위의 왕",
"고양이에게 떡볶이 주려는 학생 말리는 중...",
"르네상스 타워 3층 월세 협상 중... 냥냥펀치로 거절당함",
"수강신청 서버 접속 대기 중... 대기번호 {n}번 (정원 40명)",
"수강신청 장바구니 담는 중... 그리고 전부 놓치는 중",
"학점이 4.3 만점이라고 설명하는 중... 엄마: \"그럼 4.5는 왜 못 받았니\"",
"VERITAS LUX MEA 번역 중... 진리는 나의 빛, 학자금은 나의 빚",
"강의실 찾다가 관악산 중턱에서 GPS 재연결 중...",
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
"대학원 vs 취업 고민 중... 무한 루프 감지",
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
"302동 외벽 이미지 불러오는 중... 엑박",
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
  if(x&&!(window.I18N&&I18N.lang==="en")){const g=new Set(GAGS),t=new Set(TIPS);GAGS.push(...ok(x.g).slice(0,600).filter(v=>!g.has(v)));TIPS.push(...ok(x.t).slice(0,120).filter(v=>!t.has(v)));}}catch(e){}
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

/* ───── 모양 ───── */
const css=document.createElement("style");css.textContent=`
#loading.ll{background:radial-gradient(120% 80% at 50% 115%,#2b4752 0%,#1f3340 38%,#1b2733 72%);overflow:hidden}
#loading.ll>div:not(.ll-bg){position:relative;z-index:1;display:grid;justify-items:center;gap:0;width:min(560px,100%)}
.ll-bg{position:absolute;inset:0;pointer-events:none}
.ll-stars{position:absolute;inset:0 0 42% 0}
.ll-stars i{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;animation:llTw 3s infinite ease-in-out}
@keyframes llTw{50%{opacity:.15}}
.ll-mtn{position:absolute;left:0;right:0;bottom:0;width:100%;height:34%}
.ll-key{width:120px;height:120px;perspective:500px;margin-bottom:6px}
.ll-key b{display:grid;place-items:center;width:100%;height:100%;font:400 104px/1 var(--display);color:var(--amber);text-shadow:0 0 22px #f0b33a88,0 6px 0 #8f6414;animation:llSpin 3.2s infinite linear}
@keyframes llSpin{to{transform:rotateY(360deg)}}
#loading.ll h1{font-size:30px;color:var(--ink)}
#loading.ll .ll-mission{margin:10px 0 2px;max-width:36em;padding:0 14px;color:#d9e5e8;font:400 clamp(12px,2.5vw,15px)/1.55 system-ui,sans-serif;text-align:center;word-break:keep-all}
#loading.ll .ll-mission strong{display:block;color:var(--ink);font-weight:650;margin-bottom:4px}
@media(max-height:520px){#loading.ll .ll-mission{margin:4px 0;font-size:12px}#loading #loadgag{margin-top:8px;font-size:18px;min-height:2em}.ll-bar{margin-top:8px}}
#loading.ll #loadmsg{display:none}
#loading.ll-err #loadmsg{display:block;color:var(--rose)}
#loading #loadgag{font:400 clamp(20px,3.4vw,27px)/1.3 var(--display);color:var(--ink);margin:18px 0 0;min-height:2.6em;max-width:24em;text-wrap:balance;word-break:keep-all;transition:opacity .25s,transform .25s}
#loading #loadgag.out{opacity:0;transform:translateY(6px)}
.ll-bar{width:min(480px,86vw);margin-top:16px}
.ll-track{height:12px;border-radius:99px;background:#ffffff1f;overflow:hidden;box-shadow:inset 0 2px 4px #0006}
#loadfill{height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,var(--rose),var(--amber));transition:width .3s ease-out}
.ll-err #loadfill{background:var(--rose)}
.ll-row{display:flex;justify-content:space-between;gap:12px;margin-top:6px;font-size:13px;color:var(--muted)}
#loadpct{font-variant-numeric:tabular-nums;color:var(--ink);font-weight:700}
#loading #loadtip{position:absolute;z-index:1;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(620px,92vw);margin:0;padding:12px 16px;border-radius:12px;background:#0d161eb8;color:#c9d3da;font-size:14px;line-height:1.5;text-align:left;word-break:keep-all;transition:opacity .25s}
#loading #loadtip b{color:var(--amber);font:400 16px var(--display);margin-right:8px}
#loading.ll-out{opacity:0;transition:opacity .45s}
@media (max-width:600px){.ll-key{width:90px;height:90px}.ll-key b{font-size:78px}#loading.ll h1{font-size:24px}}
@media (max-height:520px){.ll-key{display:none}#loadtip{display:none}}
@media (prefers-reduced-motion:reduce){.ll-key b,.ll-stars i{animation:none}#loadgag,#loadfill{transition:none}}`;
document.head.appendChild(css);
box.classList.add("ll");

const bg=document.createElement("div");bg.className="ll-bg";bg.setAttribute("aria-hidden","true");
bg.innerHTML=`<div class="ll-stars">${Array.from({length:60},()=>`<i style="left:${(Math.random()*100).toFixed(1)}%;top:${(Math.random()*100).toFixed(1)}%;animation-delay:${(Math.random()*3).toFixed(2)}s;opacity:${(.35+Math.random()*.65).toFixed(2)}"></i>`).join("")}</div>
<svg class="ll-mtn" viewBox="0 0 1200 400" preserveAspectRatio="none"><path d="M0 260L120 210 230 240 360 150 470 200 560 120 640 175 760 90 800 70 840 95 960 170 1060 140 1200 210V400H0Z" fill="#20444b"/><path d="M0 300L150 255 300 290 430 230 600 280 720 220 880 275 1010 235 1200 280V400H0Z" fill="#183640"/><path d="M0 345L200 315 380 340 560 305 760 345 940 318 1200 340V400H0Z" fill="#122a33"/><circle cx="800" cy="62" r="7" fill="#e9eef0"/></svg>`;
box.insertBefore(bg,box.firstChild);

const key=document.createElement("div");key.className="ll-key";key.setAttribute("aria-hidden","true");key.innerHTML="<b>샤</b>";
inner.insertBefore(key,inner.firstChild);
const mission=document.createElement("p");mission.className="ll-mission";
const missionTitle=document.createElement("strong");missionTitle.textContent="모두가 만드는 SNU Online";
mission.append(missionTitle,document.createTextNode("누구나 참여할 수 있는 오픈소스 온라인 게임입니다. AI가 운영을 돕고, 여러분의 아이디어와 추억으로 관악을 만들어 갑니다. 건의함에 하고 싶은 이야기를 남겨 주세요."));
const heading=inner.querySelector("h1");if(heading)heading.after(mission);else inner.appendChild(mission);
const g=document.createElement("p");g.id="loadgag";g.setAttribute("aria-live","polite");
const bar=document.createElement("div");bar.className="ll-bar";
bar.innerHTML=`<div class="ll-track" role="progressbar" aria-label="불러오는 중" aria-valuemin="0" aria-valuemax="100"><div id="loadfill"></div></div><div class="ll-row"><span id="loadstage">캠퍼스 지도 받는 중</span><span id="loadpct">0%</span></div>`;
inner.appendChild(g);inner.appendChild(bar);
const t=document.createElement("p");t.id="loadtip";box.appendChild(t);
const fillEl=bar.querySelector("#loadfill"),pctEl=bar.querySelector("#loadpct"),stageEl=bar.querySelector("#loadstage"),track=bar.querySelector(".ll-track");

/* ───── 움직임 ───── */
let shown=0,real=0,cur="",ending=false,over=false;
const render=()=>{const v=Math.floor(shown);fillEl.style.width=v+"%";pctEl.textContent=v+"%";track.setAttribute("aria-valuenow",v);};
const swapGag=s=>{if(reduce){g.textContent=s;return;}g.classList.add("out");setTimeout(()=>{g.textContent=s;g.classList.remove("out");},250);};
const nextGag=()=>{if(ending)return;cur=gag();swapGag(cur);};
const setTip=()=>{t.innerHTML="<b>꿀팁</b>";t.appendChild(document.createTextNode(tip()));};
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
const A=setInterval(nextGag,2600),B=setInterval(()=>{if(!ending){t.style.opacity="0";setTimeout(()=>{setTip();t.style.opacity="1";},250);}},7000),C=setInterval(tick,220);
const stop=()=>{over=true;clearInterval(A);clearInterval(B);clearInterval(C);clearInterval(W);};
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
    shown=100;render();g.classList.remove("out");g.textContent=DONE_LINE;stageEl.textContent="입장!";
    setTimeout(()=>{box.classList.add("ll-out");setTimeout(()=>{stop();cb&&cb();box.classList.remove("ll-out");},reduce?0:240);},reduce?80:160);};
  const skip=()=>close();
  addEventListener("keydown",skip,true);box.addEventListener("pointerdown",skip);
  /* 99%까지 빠르게 채우고 잠깐 멈춘 뒤 바로 입장 */
  const run=()=>{if(closed)return;if(shown<99){shown=Math.min(99,shown+14);render();setTimeout(run,25);return;}
    swapGag(NINETY_NINE);setTimeout(close,320);};
  run();
};
})();
