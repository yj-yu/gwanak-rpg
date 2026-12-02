/* 관악 로딩 화면 (loading.js): 지도를 불러오는 동안 심즈 로딩창처럼 개그 문구, 꿀팁, 진행바를 보여 준다.
   본체 #loading에 실제 진행률과 간결한 상태만 표시한다. 문구 목록은 기존 API 호환용으로 유지한다.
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
const css=document.createElement("style");css.textContent=`
#loading.ll{background:#101923;color:#eef1f4;overflow:hidden}
#loading.ll>div{width:min(360px,100%);margin:auto}
#loading.ll h1{font:650 clamp(34px,7vw,58px)/1.1 system-ui,sans-serif;letter-spacing:-.045em;color:#eef1f4;margin:0 0 30px}
#loading.ll #loadmsg{display:none}
#loading.ll-err #loadmsg{display:block;color:#f3a49e;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
#loading[hidden]{display:none!important}
.ll-track{height:3px;border-radius:3px;background:#ffffff20;overflow:hidden}
#loadfill{height:100%;width:0;border-radius:3px;background:#d7e0e9}
.ll-err #loadfill{background:#e9776b}
.ll-row{display:flex;justify-content:space-between;gap:12px;margin-top:10px;font:400 12px/1.4 system-ui,sans-serif;color:#afbac7}
#loadpct{font-variant-numeric:tabular-nums}
`;
document.head.appendChild(css);
box.classList.add("ll");
const bar=document.createElement("div");bar.className="ll-bar";
bar.innerHTML='<div class="ll-track" role="progressbar" aria-label="불러오는 중" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="loadfill"></div></div><div class="ll-row"><span id="loadstage">캠퍼스 준비 중</span><span id="loadpct">0%</span></div>';
inner.appendChild(bar);
const fillEl=bar.querySelector("#loadfill"),pctEl=bar.querySelector("#loadpct"),stageEl=bar.querySelector("#loadstage"),track=bar.querySelector(".ll-track");
let shown=0,over=false;
const render=()=>{const v=Math.floor(shown);fillEl.style.width=v+"%";pctEl.textContent=v+"%";track.setAttribute("aria-valuenow",String(v));};
const msg=document.getElementById("loadmsg");
const observer=msg&&window.MutationObserver?new MutationObserver(()=>{if(/못했|오류|실패/.test(msg.textContent)){box.classList.add("ll-err");stageEl.textContent="불러오기 실패";observer.disconnect();}}):null;
if(observer)observer.observe(msg,{childList:true,characterData:true,subtree:true});
API.progress=(v,label)=>{if(over||box.hidden||box.classList.contains("ll-err"))return;const n=Number(v);if(Number.isFinite(n))shown=Math.max(shown,Math.min(99,n));if(label)stageEl.textContent=label;render();};
API.finish=cb=>{if(!over){over=true;observer?.disconnect();shown=100;render();}cb?.();};
render();
})();
