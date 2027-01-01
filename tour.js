/* 관악 여행 (tour.js): 실제 관악캠퍼스를 '여행'하는 재미 요소 모음.
   index.html의 HK 고리(window.RPG 공유 프록시)와 window.__g만 쓴다. 본체 코드는 바꾸지 않는다.
   참고한 인기 게임 요소(장르, 방식만): 위치 기반 수집(포켓스톱처럼 다가가면 찍히는 명소 스탬프), 일본식 스탬프 랠리 코스,
   도감 수집과 희귀도, 지오게서식 위치 맞히기, 워들식 하루 한 판과 이모지 결과 공유, 듀오링고식 연속 기록,
   사진 찍기 게임의 촬영 미션, 스트라바식 구간 기록과 레이싱 게임의 고스트, 계절 이벤트.
   새로 만든 것: 스탬프 카드 그림을 '내가 도착한 순간의 화면'으로 남기기, 캠퍼스 OX 퀴즈, 학식 순례 코스, 엽서 만들기.
   진행은 브라우저(localStorage)에 남아 다음 판에도 이어진다.
   외부 API: window.Tour = {open, close, photo, geo, S, LM, ROUTES, SEGS, stampNow, setSeason, renderView, LTD, ltdNow, on, note}
   3차(2026-11-29): 명소 42곳, 코스 10개, 구간 6개, 사진 미션 23개, 쪽지 잡학 61장(하루 30장씩), 계절/시간 한정 명소 이벤트 16종, 업적 25개. */
(function(){
"use strict";
/* ── 렌더러 붙잡기: 본체가 renderer를 내보내지 않아 생성자를 감싼다 ── */
try{const R0=THREE.WebGLRenderer;THREE.WebGLRenderer=class extends R0{constructor(o){super(o);if(!window.__renderer)window.__renderer=this;}};}catch(e){}

let G=null;
const $=id=>document.getElementById(id);
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const F=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0")};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(e){}};
const xp=(n,why)=>{try{const r=window.RPG&&window.RPG._;r&&r.xp&&r.xp(n,why);}catch(e){}};
const pipT=(x,z,pts)=>{let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;};
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
const yday=()=>{const d=new Date(Date.now()-864e5);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
const hashS=s=>{let h=2166136261;for(const ch of s){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const rng=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};};

/* ── 저장 ── */
const KEY="gwanak-tour-v1";
const S0=()=>({v:1,stamps:{},quiz:{},routes:{},album:[],geo:{best:{},plays:0},seg:{},daily:{},streak:{n:0,last:null},snap:{},season:"auto",labels:true,first:true});
let S=S0();
function load(){try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(e){}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){// 용량이 넘치면 앨범부터 줄인다
  try{S.album=S.album.slice(0,4);localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}}}

/* ───────── 명소 (실제 OSM, 캠퍼스맵 위치) ─────────
   cat: 역사, 문화 / 공부 / 자연 / 학식 / 생활 / 숨은 명소. rare 1~3.
   설명과 퀴즈는 널리 알려진 사실만 쓴다. */
const LM=[
 {id:"gate",name:"정문",cat:"역사, 문화",rare:2,at:{gate:1},photo:"__GATE__",
  d:"관악캠퍼스의 얼굴. 조형물이 '샤'처럼 보여 학생들은 '샤 정문'이라 부른다. 국립서울대학교의 초성 ㄱ, ㅅ, ㄷ을 겹친 모양으로 알려져 있다.",
  q:["정문 조형물은 ㄱ, ㅅ, ㄷ 세 초성을 겹친 모양으로 알려져 있다.",true,"그래서 위에서 보면 열쇠, 앞에서 보면 '샤'처럼 보인다."]},
 {id:"station",name:"신림선 관악산역",cat:"생활",rare:1,at:{poi:/^관악산$/},r:22,
  d:"2022년에 개통한 경전철 신림선의 종점. 내리면 정문이 바로 앞이다.",
  q:["2호선 서울대입구역에서 내리면 바로 정문이다.",false,"서울대입구역은 캠퍼스에서 2km 넘게 떨어져 있어 버스를 갈아타야 한다. 정문 바로 앞은 신림선 관악산역."]},
 {id:"admin",name:"행정관",cat:"생활",rare:1,at:{dong:"60"},
  d:"대학 본부가 있는 60동. 학생들은 건물을 이름보다 동 번호로 부른다.",
  q:["관악캠퍼스에서는 '301동', '63동'처럼 건물을 동 번호로 부르는 일이 많다.",true,"캠퍼스 지도와 안내판도 모두 동 번호 기준이다."]},
 {id:"acro",name:"아크로폴리스 광장",cat:"역사, 문화",rare:2,at:{c:[57,262]},r:28,
  d:"행정관, 중앙도서관, 학생회관 사이의 계단 광장. 학생들이 '아크로폴리스'라 부르며 오래도록 모임과 집회, 공연의 무대였다.",
  q:["중앙도서관 앞 계단 광장의 별명은 '아크로폴리스'다.",true,"고대 그리스 도시의 언덕 광장에서 따온 별명이다."]},
 {id:"lib",name:"중앙도서관",cat:"공부",rare:2,at:{dong:"62"},photo:"^중앙도서관",
  d:"62동 본관과 2015년 문을 연 관정관(62-1동)이 이어져 있다. 시험 기간엔 아침 자리 전쟁이 벌어진다.",
  q:["관정관은 중앙도서관 본관과 이어진 새 도서관 건물이다.",true,"본관은 62동, 관정관은 62-1동."]},
 {id:"su",name:"학생회관",cat:"학식",rare:1,at:{dong:"63"},
  d:"63동. 학생식당과 동아리방, 서점이 모여 있는 캠퍼스 생활의 중심.",
  q:["학생회관의 동 번호는 63동이다.",true,"행정관 60동, 중앙도서관 62동과 가까이 붙어 있다."]},
 {id:"jaha",name:"자하연",cat:"자연",rare:2,at:{area:"자하연"},
  d:"인문대 앞 연못. 봄엔 꽃, 겨울엔 얼음. 연못가 자하연식당 창가는 오래된 명당.",
  q:["자하연은 버들골 옆에 있는 넓은 잔디 언덕이다.",false,"자하연은 인문대 앞 연못이고, 잔디 언덕은 버들골이다."]},
 {id:"jahaf",name:"자하연식당",cat:"학식",rare:1,at:{name:/^자하연식당$/},
  d:"자하연 연못 바로 옆 식당. 1층 매점은 이름 없이 지내다 '느티나무 카페' 간판을 달았고, 벨기에식 와플과 커피에 아이스크림을 떨어뜨린 여름 메뉴가 이름났다.",
  q:["자하연식당 매점의 와플은 학생들 사이에서 이름난 간식이었다.",true,"초코 와플 먹을 땐 이를 드러내고 웃지 말라는 농담까지 있었다."]},
 {id:"kyu",name:"규장각",cat:"역사, 문화",rare:3,at:{dong:"103"},photo:"규장각",
  d:"정조가 세운 왕실 도서관 규장각의 책과 기록을 이어받아 지키는 곳. 조선의 국가 기록이 잠들어 있다.",
  q:["규장각에는 승정원일기, 일성록 같은 유네스코 세계기록유산이 보관되어 있다.",true,"조선왕조실록 정족산사고본도 이곳에 있다."]},
 {id:"lawlib",name:"법학도서관",cat:"공부",rare:2,at:{dong:"72"},photo:"법학도서관",
  d:"법대 쪽 도서관. 옛 건물의 정면이 그대로 남아 있어 사진이 잘 나온다."},
 {id:"museum",name:"박물관",cat:"역사, 문화",rare:2,at:{dong:"70"},photo:"박물관",
  d:"70동. 고고, 역사, 민속 유물을 전시하는 대학 박물관. 정문에서 걸어서 금방이다."},
 {id:"moa",name:"미술관 MoA",cat:"역사, 문화",rare:3,at:{dong:"151"},
  d:"151동. 건물 한쪽이 공중에 떠 있는 듯한 미술관. 정문 옆이라 지나가다 들르기 좋다.",
  q:["미술관(MoA)은 건축가 렘 콜하스의 설계사무소 OMA가 설계했다.",true,"2006년에 문을 열었다."]},
 {id:"dure",name:"두레문예관",cat:"생활",rare:1,at:{dong:"67"},
  d:"공연과 동아리 발표회가 열리는 67동.",
  q:["관악캠퍼스의 도로명 주소는 '관악로 1'이다.",true,"서울시 관악구 관악로 1, 우편번호 08826."]},
 {id:"budle",name:"버들골",cat:"자연",rare:2,at:{area:"버들골"},
  d:"캠퍼스 동쪽의 넓은 잔디 언덕. 날 좋으면 돗자리, 축제 때는 무대가 선다. 여기서 쉬면 체력이 찬다.",
  q:["버들골은 캠퍼스 안의 넓은 잔디 언덕이다.",true,"게임에서도 버들골에 가만히 있으면 체력이 회복된다."]},
 {id:"nocheon",name:"풍산마당 객석",cat:"생활",rare:2,at:{seats:[416,396],poi:/^노천강당$/},r:30,
  d:"옛 노천강당 자리에 들어선 야외 공연장. 무대 앞 붉은 벽돌 띠를 따라가면 객석 사이로 낮은 계단이 보인다."},
 {id:"stadium",name:"대운동장",cat:"생활",rare:1,at:{area:"대운동장"},
  d:"트랙이 있는 큰 운동장. 저녁이면 달리는 사람들로 붐빈다.",
  q:["관악캠퍼스 넓이는 약 463만㎡(140만 평)이다.",true,"정문에서 단과대 건물까지 20분을 더 걸어야 한다는 말이 괜히 나온 게 아니다."]},
 {id:"obs",name:"천문대",cat:"숨은 명소",rare:3,at:{dong:"46"},
  d:"46동. 산자락 위 작은 천문대. 별 보기 좋은 밤에 와 보자."},
 {id:"enghill",name:"공대 언덕",cat:"생활",rare:1,at:{poi:/^공대입구$/},r:26,
  d:"공대로 올라가는 오르막의 시작점. 걸어 오르면 다리가 먼저 공부한다. 대부분 버스나 셔틀을 탄다.",
  q:["공대(301동) 쪽은 정문보다 해발이 높다.",true,"정문은 해발 약 70m, 301동 일대는 그보다 훨씬 높은 산자락이다. 오른쪽 위 상태판에서 해발을 확인해 보자."]},
 {id:"b301",name:"301동 제1공학관",cat:"공부",rare:2,at:{dong:"301"},
  d:"캠퍼스 가장 높은 쪽의 큰 공학관. 식당, 카페, 은행이 모여 있어 작은 마을 같다."},
 {id:"f301",name:"301동 식당",cat:"학식",rare:1,at:{poi:/^301동 식당$/},r:18,
  d:"공대 사람들의 든든한 한 끼.",
  q:["교내 순환 버스 5511과 5513은 같은 방향으로 캠퍼스를 돈다.",false,"5511은 시계 방향, 5513은 반시계 방향. 잘못 타면 꼭대기 신공학관까지 끌려간다는 전설이 있다."]},
 {id:"f302",name:"302동 식당",cat:"학식",rare:2,at:{poi:/^302동 식당$/},r:18,
  d:"산자락 끝 302동의 식당. 올라오느라 고생한 만큼 맛있다.",
  q:["서울대입구역과 행정관, 제2공학관 사이에는 셔틀이 다닌다.",true,"행정관 앞 잔디밭과 제2공학관으로 가는 셔틀이 있다. 역 이름만 믿고 걸어가면 안 된다."]},
 {id:"fall",name:"공대폭포",cat:"자연",rare:3,at:{area:"공대폭포"},r:30,
  d:"물가에 서면 석축 위로 관악산 계곡물이 떨어지는 게 보인다. 맑은 날 가늘게 흐르던 물줄기도 비가 오면 제법 굵어진다."},
 {id:"dorm",name:"관악사",cat:"생활",rare:1,at:{dong:"901"},
  d:"캠퍼스 동쪽 산자락의 기숙사 마을. 관악사삼거리에서 셔틀이 선다."},
 {id:"dormf",name:"기숙사식당",cat:"학식",rare:2,at:{poi:/^기숙사식당$/},r:18,
  d:"관악사 사람들의 아침, 저녁을 책임지는 식당."},
 {id:"duref",name:"두레미담",cat:"학식",rare:2,at:{poi:/^두레미담$/},r:18,
  d:"농생대 쪽 75-1동 식당. 메뉴가 조금 특별하다는 소문."},
 {id:"garden",name:"관악산 야외식물원",cat:"자연",rare:2,at:{area:"관악산야외식물원"},
  d:"정문 옆 관악산 입구의 식물원. 계절마다 다른 꽃이 핀다."},
 {id:"jaun",name:"자운암",cat:"숨은 명소",rare:3,at:{poi:/^자운암$/},r:25,
  d:"공대 뒤 관악산 자락의 작은 암자. 오르면 캠퍼스가 한눈에 내려다보인다."},
 {id:"nakseong",name:"낙성대",cat:"숨은 명소",rare:3,at:{poi:/강감찬 기마상/},r:30,
  d:"캠퍼스 동쪽 아래, 강감찬 장군 기마상이 서 있는 공원.",
  q:["낙성대(落星垈)는 '별이 떨어진 터'라는 뜻이다.",true,"강감찬 장군이 태어날 때 큰 별이 떨어졌다는 이야기에서 나온 이름."]},
 {id:"ojak",name:"자하연 오작교 터",cat:"숨은 명소",rare:3,at:{area:"자하연"},r:12,noPoly:true,
  d:"2000년대 초까지 자하연에는 작은 다리 '오작교'가 놓여 있었다. 지금은 사진으로만 남아 중앙도서관이 옛 사진을 보관하고 있다. 2026년 예술주간에는 털실로 오작교를 다시 이어 보는 작품도 열렸다.",
  q:["자하연에는 2000년대 초까지 '오작교'라는 작은 다리가 있었다.",true,"중앙도서관에 1998년에 찍은 오작교 사진이 남아 있다."]},
 {id:"move",name:"인문관 1동",cat:"역사, 문화",rare:2,at:{dong:"1"},
  d:"인문대 1동. 관악캠퍼스가 문을 열 때 함께 들어선 오래된 강의동들이 자하연 둘레에 모여 있다.",
  q:["대학 본부와 여러 단과대가 관악캠퍼스로 옮겨 온 것은 1975년이다.",true,"그전에는 동숭동 등 서울 여러 곳에 흩어져 있었다."]},
 /* ── 3차 추가 (2026-11-29): 출처는 각 설명 끝 또는 메모(project/memory/gwanak-tour-module.md) ── */
 {id:"chongjang",name:"총장잔디",cat:"역사, 문화",rare:2,at:{c:[-45,160]},r:24,
  d:"행정관 앞 가로 89m, 세로 61m 잔디밭. 1975년 캠퍼스와 함께 만들어졌고 학생들은 '총장잔디'라 부른다. 이름의 기원은 아무도 모르지만 잔디를 가로지르는 학생에게 총장이 호루라기를 불었다는 설이 가장 유명하다(대학신문 2012).",
  q:["총장잔디 한가운데 납작한 맨홀은 원래 분수대가 들어설 자리였던 것으로 추정된다.",true,"배관 굵기가 분수에 맞아 그렇게 본다고 2012년 대학신문이 전했다."]},
 {id:"kjgarden",name:"관정관 옥상정원",cat:"공부",rare:2,at:{dong:"62-1"},r:18,
  d:"관정관(62-1동) 5층 9번 문을 나서면 중앙도서관 본관 옥상정원이다. 실제 정원은 평일 8시에 열고 5~9월에는 21시, 10~4월에는 19시에 닫는다.",
  q:["관정관 옥상정원은 주말에도 연다.",false,"평일에만 연다. 주말엔 하늘도 쉰다."]},
 {id:"walkroad",name:"걷고 싶은 길",cat:"생활",rare:1,at:{near:[80,-100]},r:22,
  d:"학생회관에서 경영대로 가는 길 가운데 84동, 83동, 113동을 지나는 큰길의 별명. 은행, 편의점, 카페가 있고 밤에도 밝다. 빠른 샛길은 사회대(16동) 뒤 등나무 벤치를 지나 박물관으로 내려간다(대학신문 2011).",
  q:["'걷고 싶은 길'은 84동, 83동, 113동을 지나는 큰길의 별명이다.",true,"밤에도 밝고 가게가 많아 붙은 이름이다."]},
 {id:"cals",name:"농생대 200동",cat:"역사, 문화",rare:2,at:{dong:"200"},
  d:"1904년 농상공학교에서 뿌리를 찾는 농생대. 1907년부터 수원에 있다가 2003년 9월 23일 관악으로 왔다. 2026년엔 농학 120년 정원 음악회가 열렸다.",
  q:["농생대는 1975년 관악 이전 때 함께 옮겨 왔다.",false,"농생대는 수원캠퍼스에 있다가 2003년 9월에 관악으로 왔다."]},
 {id:"shortcut",name:"43-1동 뒤 지름길",cat:"숨은 명소",rare:1,at:{dong:"43-1"},
  d:"윗공대(301, 302동)로 걸어 오르는 15분짜리 '알짜 운동 코스'의 입구. 셔틀이면 농생대 앞에서 5분(대학신문 2011).",
  q:["공대는 관악캠퍼스로 가장 먼저 옮겨 온 단과대다.",false,"공대는 1980년 1월에야 이사를 마쳐 관악 종합화의 마지막을 장식했다."]},
 {id:"music",name:"음대 감상실",cat:"역사, 문화",rare:2,at:{dong:"55"},
  d:"음대(55동) 도서관 음악 감상실. 2010년 대학신문은 음반 약 1만 5천 장을 단과대 상관없이 빌려 들을 수 있다고 소개했다. 저녁이면 연습실 창마다 다른 악기 소리."},
 {id:"hoam",name:"호암교수회관",cat:"숨은 명소",rare:3,at:{dong:"125"},
  d:"캠퍼스 동남쪽 끝 숲속의 교수회관. 302동에서 출발해 캠퍼스를 거꾸로 도는 '호암경유' 셔틀이 이곳을 지난다(학내교통 안내)."},
 {id:"pungsan",name:"버들골 풍산마당",cat:"생활",rare:2,at:{name:/^버들골 풍산마당$/},r:16,
  d:"버들골의 야외 무대. 2026년 9월 10일 공대, 자연대, 농생대 연합축제 BLUEPRINT 폐막 공연이 밤 10시 반까지 이어졌다."},
 {id:"space599",name:"스페이스599",cat:"숨은 명소",rare:2,at:{dong:"900"},
  d:"대학원생활관(900동) 지하의 관악사 전시관. 2010년 개관전 「ART IN DIALOGUE」로 문을 열었고 같은 건물엔 273석 공연장도 있다(대학신문 2010)."},
 {id:"valley",name:"관악산 계곡 입구",cat:"자연",rare:2,at:{poi:/^관악산입구 \/ 관악산역$/},r:22,
  d:"관악산공원 입구. 여름이면 신림계곡 물놀이장 옆에 어린이 물놀이장이 열린다(2024년엔 7월 20일~8월 25일, 무료). 어른은 계곡물에 발 담그기.",
  q:["관악산공원 어린이 물놀이장은 유료다.",false,"2024년엔 무료로 운영됐다."]},
 {id:"dulle",name:"둘레길 호암산 스탬프함",cat:"숨은 명소",rare:2,at:{poi:/둘레길 호암산 코스1 스탬프/},r:16,
  d:"서울둘레길 호암산 코스의 진짜 스탬프함. 게임 스탬프와 둘레길 스탬프를 한 번에 찍는 곳."}
];
const CATC={"역사, 문화":"#e9776b","공부":"#7f9cff","자연":"#5ec2b0","학식":"#f0b33a","생활":"#c9b6a0","숨은 명소":"#b48cff"};
const RARE=["","★","★★","★★★"];

const ROUTES=[
 {id:"first",name:"처음 온 관악",sub:"정문에서 캠퍼스 한가운데까지",stops:["station","gate","admin","acro","lib","su","jaha"],badge:"첫 관악 산책"},
 {id:"history",name:"역사, 문화 코스",sub:"규장각, 박물관, 미술관",stops:["kyu","lawlib","museum","moa","dure","move"],badge:"관악 문화 해설사"},
 {id:"hill",name:"공대 언덕 정복",sub:"오르막 끝에 기다리는 것",stops:["enghill","b301","f301","f302","fall"],badge:"공대 언덕 정복자"},
 {id:"food",name:"학식 순례",sub:"캠퍼스의 식당을 한 바퀴",stops:["su","jahaf","duref","f301","f302","dormf"],badge:"학식 순례자"},
 {id:"green",name:"산책과 쉼",sub:"연못, 잔디, 산자락",stops:["jaha","budle","nocheon","garden","stadium"],badge:"관악 산책가"},
 {id:"secret",name:"숨은 명소",sub:"아는 사람만 아는 곳",stops:["obs","jaun","fall","nakseong","ojak"],badge:"관악 탐험가"},
 {id:"eighty",name:"개교 80주년 산책",sub:"1946년부터 2026년까지, 관악의 이정표",stops:["gate","chongjang","admin","lib","kjgarden","kyu","moa","cals"],badge:"80주년 관악 산책가"},
 {id:"colleges",name:"단과대 한 바퀴",sub:"인문대에서 윗공대 지름길까지",stops:["move","walkroad","music","museum","cals","shortcut","b301"],badge:"단과대 순례자"},
 {id:"mountain",name:"관악산 자락 산책",sub:"역에서 계곡, 둘레길, 식물원, 암자까지",stops:["station","valley","dulle","garden","jaun"],badge:"관악산 산책가"},
 {id:"dormlife",name:"기숙사 마을과 숨은 무대",sub:"관악사, 지하 전시관, 버들골 무대, 숲속 회관",stops:["dorm","dormf","space599","pungsan","budle","hoam"],badge:"관악사 주민"}
];

/* 구간 기록 (스트라바 구간처럼): 출발 원에서 나가면 시작, 도착 원에 들어오면 끝 */
const SEGS=[
 {id:"gate2lib",name:"정문 → 중앙도서관",from:"gate",to:"lib"},
 {id:"hillclimb",name:"공대 언덕 힐클라임",from:"enghill",to:"b301"},
 {id:"dorm2su",name:"관악사 → 학생회관 등교길",from:"dorm",to:"su"},
 {id:"jaha2budle",name:"자하연 → 버들골 산책",from:"jaha",to:"budle"},
 {id:"cals2shortcut",name:"농생대 → 윗공대 지름길",from:"cals",to:"shortcut"},
 {id:"gate2chong",name:"정문 → 총장잔디 등굣길",from:"gate",to:"chongjang"}
];

/* 사진 미션 (사진 찍기 게임처럼): 셔터를 누를 때 조건을 본다 */
const L=(ko,en)=>window.I18N?.L?.(ko,en)??ko;
const SNAPS=[
 {id:"gate",name:"정문을 화면에 담기",hint:L("120m 안에서 정문을 화면 중앙에","Center the Main Gate within 120 m"),lm:"gate",dist:120},
 {id:"libnight",name:"중앙도서관 야경",hint:L("19~05시, 200m 안에서 도서관을 화면 중앙에","7 pm to 5 am, center the library within 200 m"),lm:"lib",dist:200,when:h=>h>=19||h<5},
 {id:"jaha",name:"자하연 물가",hint:L("80m 안에서 연못을 화면 중앙에","Center the pond within 80 m"),lm:"jaha",dist:80},
 {id:"budlesun",name:"버들골 노을",hint:"17~19시 30분, 버들골에서",inArea:"버들골",when:h=>h>=17&&h<19.5},
 {id:"moa",name:"떠 있는 미술관",hint:L("150m 안에서 미술관을 화면 중앙에","Center the museum within 150 m"),lm:"moa",dist:150},
 {id:"kyu",name:"규장각 앞에서",hint:L("80m 안에서 규장각을 화면 중앙에","Center Kyujanggak within 80 m"),lm:"kyu",dist:80},
 {id:"view",name:"산자락에서 내려다본 캠퍼스",hint:"해발 200m 넘는 곳에서",alt:200},
 {id:"cat",name:"캠퍼스 고양이",hint:"고양이를 25m 안에서 화면에",cat:true},
 {id:"bus",name:"셔틀과 한 컷",hint:"셔틀 버스를 60m 안에서 화면에",bus:true},
 {id:"crowd",name:"붐비는 캠퍼스",hint:"사람 4명 이상을 40m 안에서 한 화면에",crowd:4},
 {id:"dawn",name:"아무도 없는 새벽",hint:"5~7시 아무 곳에서나",when:h=>h>=5&&h<7},
 {id:"snow",name:"눈 내린 관악",hint:"설정에서 계절을 겨울로",season:"winter"},
 {id:"sakura",name:"중간고사 벚꽃",hint:"봄에 자하연, 버들골, 중앙도서관 근처에서 (벚꽃은 늘 중간고사 때 핀다)",season:"spring",nearAny:["jaha","budle","lib","nocheon","dorm"]},
 {id:"chongjang",name:"총장잔디 한가운데",hint:L("60m 안에서 잔디를 화면 중앙에","Center the lawn within 60 m"),lm:"chongjang",dist:60},
 {id:"kjgarden",name:"옥상정원 열린 시간",hint:L("평일 8~19시, 120m 안에서 관정관을 화면 중앙에","Weekdays 8 am to 7 pm, center Kwanjeong within 120 m"),lm:"kjgarden",dist:120,when:h=>h>=8&&h<19,weekday:true},
 {id:"rain",name:"비 오는 관악",hint:"비 오는 날 아무 곳에서나",rain:true},
 {id:"gatenight",name:"정문 야경",hint:L("21~05시, 150m 안에서 정문을 화면 중앙에","9 pm to 5 am, center the Main Gate within 150 m"),lm:"gate",dist:150,when:h=>h>=21||h<5},
 {id:"hillnight",name:"윗공대에서 본 밤",hint:"밤(20~4시) 해발 180m 넘는 곳에서",alt:180,when:h=>h>=20||h<4},
 {id:"foliage",name:"단풍 든 관악",hint:"가을, 버들골, 식물원, 풍산마당, 자하연 근처에서",realSeason:"autumn",nearAny:["budle","garden","nocheon","jaha"]},
 {id:"valley",name:"여름 계곡",hint:L("여름, 80m 안에서 계곡 입구를 화면 중앙에","In summer, center the valley entrance within 80 m"),lm:"valley",dist:80,realSeason:"summer"},
 {id:"lastbus",name:"막차 셔틀",hint:"21~23시 20분, 셔틀을 60m 안에서",bus:true,when:h=>h>=21&&h<23.34},
 {id:"walkroad",name:"가로등 켜진 걷고 싶은 길",hint:L("18~21시, 60m 안에서 길을 화면 중앙에","6 to 9 pm, center the walkway within 60 m"),lm:"walkroad",dist:60,when:h=>h>=18&&h<21},
 {id:"nightcat",name:"밤 산책 나온 고양이",hint:"밤(20~5시) 고양이를 25m 안에서",cat:true,when:h=>h>=20||h<5}
];

/* ───────── 기본 헬퍼 ───────── */
const P=()=>G.P;
const hour=()=>G.hourOf();
let POS={};// id → {c,r,poly,b,top}
function resolve(L){const a=L.at;let b=null,c=null,r=L.r||0,poly=null;
  if(a.gate){c=G.GATE.slice();r=r||26;}
  else if(a.dong){b=G.BYDONG.get(a.dong);}
  else if(a.name){b=G.NAMED.find(x=>a.name.test(x.name||""));}
  else if(a.seats&&window.Pungsan?.seats){c=window.Pungsan.seats.slice();r=5.5;}
  else if(a.poi){const p=G.poiBy(a.poi);if(p)c=p.c.slice();}
  else if(a.area){const A=G.D.a.find(x=>x.n===a.area);if(A){poly=A.p;let sx=0,sz=0;for(const p of A.p){sx+=p[0];sz+=p[1];}c=[sx/A.p.length,sz/A.p.length];let m=0;for(const p of A.p)m=Math.max(m,Math.hypot(p[0]-c[0],p[1]-c[1]));r=r||Math.min(70,Math.max(22,m*0.6));}}
  else if(a.c)c=a.c.slice();
  else if(a.near){let bd=1e9;for(const n of G.NODES){const d=Math.hypot(n[0]-a.near[0],n[1]-a.near[1]);if(d<bd&&!G.buildingAt(n[0],n[1],1)){bd=d;c=[n[0],n[1]];}}}
  if(b){c=b.c.slice();r=r||Math.min(60,Math.max(22,Math.hypot(b.bb[2]-b.bb[0],b.bb[3]-b.bb[1])/2+10));}
  if(!c)return null;r=r||22;if(L.noPoly)poly=null;
  return {c,r,poly,b,top:b?b.top:G.hAt(c[0],c[1])+2};}
const lmById=id=>LM.find(l=>l.id===id);
const near=(id,pad=0)=>{const q=POS[id];if(!q)return false;const p=P();if(q.b&&p.inside===q.b)return true;if(q.poly&&pipT(p.x,p.z,q.poly))return true;return Math.hypot(p.x-q.c[0],p.z-q.c[1])<q.r+pad;};
const distTo=id=>{const q=POS[id];if(!q)return 1e9;const p=P();return Math.hypot(p.x-q.c[0],p.z-q.c[1]);};
// Keep beacons, photo missions and discovery radii centred on the landmark.
// Open-air venues have a courtyard stamp separate from the indoor door.
function walkingPoint(q){
  const b=q.b?.wingOf?(G.BYDONG.get(q.b.wingOf)||q.b):q.b;
  if(b?.plazaEntry)return b.plazaEntry;
  return G.walkEntry?.(b,q.c,q.r)||G.NODES[b?.door]||q.c;
}
function walkingText(id,short=false){
  const q=POS[id];if(!q)return "";
  const [x,z]=walkingPoint(q);
  const p=P();let px=p.x,pz=p.z,metres=0;
  for(const [u,v] of G.walkPath(x,z)){
    metres+=Math.hypot(px-u,pz-v);px=u;pz=v;
  }
  const suffix=Math.round(metres)+"m";
  if(short)return suffix;
  if(q.b?.plazaEntry)return L("광장까지 걷기","Walk to plaza")+", "+suffix;
  return (q.b?L("입구까지 걷기","Walk to entrance"):L("여기로 걷기","Walk here"))+", "+suffix;
}
function straightText(id){
  return L("직선","Direct")+" "+Math.round(distTo(id))+"m";
}
function walkHere(q){
  const [x,z]=walkingPoint(q);G.walkTo(x,z,q.b||null,true);
}
let PHOTOS=[];fetch("photos/photos.json").then(r=>r.json()).then(j=>{PHOTOS=j||[];}).catch(()=>{});
const photoFor=L=>L.photo?PHOTOS.find(p=>p.match===L.photo):null;

/* ───────── 화면 찍기 ───────── */
const hidden=[];
function hideForShot(all){if(!all&&S.labels)return;G.scene.traverse(o=>{if(!o.visible)return;
  if(o.isSprite&&(all||!S.labels)){hidden.push(o);o.visible=false;}
  else if(all&&o.userData&&o.userData.tourHide){hidden.push(o);o.visible=false;}
  else if(all&&o.isMesh&&o.geometry&&o.geometry.type==="ConeGeometry"&&o.material&&o.material.isMeshBasicMaterial){hidden.push(o);o.visible=false;}});
  if(all&&G.P.obj.visible){hidden.push(G.P.obj);G.P.obj.visible=false;}}
function unhide(){while(hidden.length)hidden.pop().visible=true;}
// 밤이면 위치 맞히기 화면은 낮 조명으로 잠깐 바꾼다
function withDay(fn){const sc=G.scene,saved=[];const day=hour()>=7&&hour()<17.5;if(day)return fn();
  sc.traverse(o=>{if(o.isHemisphereLight){saved.push([o,"intensity",o.intensity]);o.intensity=0.95;}else if(o.isDirectionalLight){saved.push([o,"intensity",o.intensity]);o.intensity=1.2;}else if(o.isAmbientLight){saved.push([o,"intensity",o.intensity]);o.intensity=Math.max(o.intensity,0.4);}
    else if(o.isMesh&&o.material&&o.material.isShaderMaterial&&o.material.uniforms&&o.material.uniforms.top&&o.material.uniforms.hor){const u=o.material.uniforms;saved.push([u.top,"value",u.top.value.clone()]);saved.push([u.hor,"value",u.hor.value.clone()]);u.top.value.set("#4f86c2");u.hor.value.set("#cfe0ea");}});
  const bg=sc.background&&sc.background.clone?sc.background.clone():null,fc=sc.fog?sc.fog.color.clone():null;if(sc.background&&sc.background.set)sc.background.set("#a9cbe0");if(sc.fog)sc.fog.color.set("#a9cbe0");
  const R=RND(),ex=R?R.toneMappingExposure:1;if(R)R.toneMappingExposure=Math.max(ex,1);
  try{return fn();}finally{for(const [o,k,v] of saved)o[k]=v;if(bg)sc.background.copy(bg);if(fc)sc.fog.color.copy(fc);if(R)R.toneMappingExposure=ex;}}
/* 지정한 시점에서 렌더해 캔버스로 돌려준다. cam 없으면 지금 게임 카메라 */
const RND=()=>(G&&G.renderer)||window.__renderer;
function blitCanvas(src,W,H,filter){const out=document.createElement("canvas");out.width=W;out.height=H;const g=out.getContext("2d");
  const sa=src.width/src.height,ta=W/H;let sw=src.width,sh=src.height,sx=0,sy=0;if(sa>ta){sw=sh*ta;sx=(src.width-sw)/2;}else{sh=sw/ta;sy=(src.height-sh)/2;}
  if(filter)g.filter=filter;g.drawImage(src,sx,sy,sw,sh,0,0,W,H);g.filter="none";return out;}
function renderView(opt){const R=RND();if(!R)return null;opt=opt||{};const W=opt.w||480,H=opt.h||300;
  const src=R.domElement;let cam=G.camera;
  if(opt.pos){cam=new THREE.PerspectiveCamera(opt.fov||68,src.width/src.height,0.5,4000);cam.position.set(opt.pos[0],opt.pos[1],opt.pos[2]);cam.rotation.order="YXZ";cam.rotation.set(opt.pitch||0,opt.yaw||0,0);cam.updateMatrixWorld();}
  const sky=G.skyDome,skyP=sky?sky.position.clone():null;if(sky&&opt.pos)sky.position.copy(cam.position);
  hideForShot(!!opt.clean);const dirty=hidden.length>0||!!opt.pos||!!opt.day;let out=null;
  const go=()=>{R.render(G.scene,cam);out=blitCanvas(src,W,H,opt.filter);};
  try{opt.day?withDay(go):go();}catch(e){console.warn("tour render",e);}finally{unhide();if(sky&&skyP)sky.position.copy(skyP);if(dirty)try{R.render(G.scene,G.camera);}catch(_){}}
  return out;}
const pendingStamps=new WeakMap();
// Even toBlob can wait for the WebGL frame to finish on the player thread.
// Transfer only a stamp-sized copy. Retain the thumbnail until the worker
// replies so unsupported browsers can still use the original encoder.
function stampEncoder(){
  self.onmessage=async({data:image})=>{
    try{
      const c=new OffscreenCanvas(image.width,image.height);
      c.getContext("bitmaprenderer").transferFromImageBitmap(image);
      const b=await c.convertToBlob({type:"image/jpeg",quality:.7});
      self.postMessage(b.size?new FileReaderSync().readAsDataURL(b):null);
    }catch(_){self.postMessage(null);}
  };
}
let encoding=false,localOnly=false;
function encodeAway(cv,receive,local){
  if(encoding||localOnly||!window.Worker||!window.OffscreenCanvas?.prototype.convertToBlob||
      !window.OffscreenCanvas.prototype.transferToImageBitmap)return local();
  let worker,url,timer,finished=false;
  function finish(image){
    if(finished)return;
    finished=true;encoding=false;
    if(timer)window.clearTimeout(timer);
    worker?.terminate();
    if(url)window.URL.revokeObjectURL(url);
    if(image)receive(image);
    else{localOnly=true;local();}
  }
  try{
    encoding=true;
    url=window.URL.createObjectURL(new Blob(["("+stampEncoder+")()"],{type:"text/javascript"}));
    worker=new window.Worker(url);
    worker.onmessage=e=>finish(e.data);
    worker.onerror=worker.onmessageerror=e=>{e.preventDefault?.();finish(null);};
    timer=setTimeout(()=>finish(null),6000);
    const copy=new window.OffscreenCanvas(cv.width,cv.height);
    copy.getContext("2d").drawImage(cv,0,0);
    const bitmap=copy.transferToImageBitmap();
    try{worker.postMessage(bitmap,[bitmap]);}catch(e){bitmap.close();throw e;}
  }catch(_){finish(null);}
}
// Encode the small arrival image once for everyone who stamped this frame.
// toDataURL can block input waiting for WebGL to finish the previous draw.
function saveArrival(cv,recipients){
  if(!cv)return;
  function deliver(image){
    if(image)for(const receive of recipients)receive(image);
  }
  function encode(){
    if(!cv.toBlob||!window.FileReader){deliver(jpg(cv,.7));return;}
    try{
      cv.toBlob(blob=>{
        if(!blob)return;
        const reader=new window.FileReader();
        reader.onload=()=>deliver(reader.result);
        reader.readAsDataURL(blob);
      },"image/jpeg",.7);
    }catch(_){/* An unavailable image must not invalidate the visit. */}
  }
  const send=()=>encodeAway(cv,deliver,encode);
  if(window.requestIdleCallback)window.requestIdleCallback(send,{timeout:2000});
  else setTimeout(send,60);
}
function captureNext(cb){const W=240,H=150,R=RND();if(!R)return cb(null);if(!S.labels){saveArrival(renderView({w:W,h:H}),[cb]);return;}
  // 한 프레임 전에 여러 도장이 찍혀도 촬영과 렌더 함수 복원은 한 번만 한다.
  const next=pendingStamps.get(R);
  if(next){next.push(cb);return;}
  const recipients=[cb];
  pendingStamps.set(R,recipients);
  const orig=R.render;let done=false;
  const release=()=>{
    if(done)return;
    done=true;
    pendingStamps.delete(R);
    if(R.render===wrap)R.render=orig;
    document.removeEventListener("visibilitychange",release);
  };
  const wrap=function(sc,cam){const res=orig.apply(this,arguments);
    if(!done&&sc===G.scene&&cam===G.camera&&!R.getRenderTarget()){
      release();
      let image=null;
      try{image=blitCanvas(R.domElement,W,H);}catch(_){}
      saveArrival(image,recipients);
    }
    return res;};
  R.render=wrap;
  document.addEventListener("visibilitychange",release);
  // 큰 구역을 불러오면 첫 화면을 그리기 전에 1.5초가 지날 수 있다.
  // 그때도 게임의 다음 그리기 기회를 한 번 주고, 장면이 바뀌었으면 정리한다.
  setTimeout(()=>{if(!done)requestAnimationFrame(()=>{if(!done)requestAnimationFrame(release);});},1500);}
const jpg=(cv,q)=>{try{return cv.toDataURL("image/jpeg",q||0.72);}catch(e){return null;}};

// Only use for a private snapshot whose last reader is the JPEG encoder.
function finishShot(cv,q){try{return jpg(cv,q);}finally{cv.width=cv.height=0;}}

/* ───────── 스탬프 ───────── */
function stampNow(id,silent){const L=lmById(id);if(!L||S.stamps[id])return false;const p=P();
  const stamp=S.stamps[id]={day:G.dayIdx(),t:Math.floor(G.t%1440),date:today(),img:null,season:seasonNow()};save();
  if(!p.inside&&!p.riding)setTimeout(()=>{
    if(S.stamps[id]!==stamp||P().inside||P().riding||window.__indoor||document.hidden)return;
    captureNext(image=>{
      if(!image||S.stamps[id]!==stamp)return;
      stamp.img=image;save();if(ppOpen)render();
    });
  },900);
  dprog("stamp",1);if(isTodayLM(id))dprog("todaylm",1);
  tp(10*L.rare,"명소");snd("stamp");
  const n=Object.keys(S.stamps).length;
  if(!silent)showStamp(L,n);
  if(n===1)G.badge("tour1","첫 스탬프");if(n===10)G.badge("tour10","명소 10곳");if(n===LM.length)G.badge("tourall","관악 명소 완전 정복");
  if(L.rare===3)G.post("관악당봇",`누군가 숨은 명소 '${L.name}'을 찾아냈다`);
  checkRoutes();updateQuest();emit("stamp",{id,L,n});return true;}
/* 다른 모듈용 이벤트: Tour.on("stamp", fn), Tour.note(html)로 방금 뜬 스탬프 알림에 한 줄 덧붙이기 */
const LIS={};function on(ev,fn){(LIS[ev]=LIS[ev]||[]).push(fn);}function emit(ev,x){for(const f of LIS[ev]||[]){try{f(x);}catch(e){console.warn("Tour listener",e);}}}
function note(html){const el=$("tour-stamp");if(!el||el.hidden)return false;const t=el.querySelector(".ts-txt");if(!t)return false;const s=document.createElement("small");s.className="ts-note";s.innerHTML=html;t.appendChild(s);clearTimeout(stampT);stampT=setTimeout(()=>{el.hidden=true;},8500);return true;}
let stampT=null;
function showStamp(L,n){if(!$("card").hidden||GEO.on||ppOpen){setTimeout(()=>showStamp(L,n),700);return;}let el=$("tour-stamp");if(!el){el=document.createElement("button");el.type="button";el.id="tour-stamp";document.body.appendChild(el);}
  const col=CATC[L.cat]||"#e9776b";const st=S.stamps[L.id];
  el.style.setProperty("--ink",col);
  el.innerHTML=`<span class="ts-seal"><b>${E(L.name)}</b><i>${E(G.dateOf(G.dayIdx()).replace(/ \(.\)/,""))}</i><em>관악 여행</em></span><span class="ts-txt"><small>${E(L.cat)}, ${RARE[L.rare]}, 도감 ${n}/${LM.length}</small><b>스탬프 획득! ${E(L.name)}</b><span>${E(L.d)}</span><u>${L.q?"OX 퀴즈 풀고 보너스 받기 ›":"여행 수첩에서 보기 ›"}</u></span>`;
  el.onclick=()=>{el.hidden=true;open("stamps",L.id);};
  el.hidden=false;el.classList.remove("in");void el.offsetWidth;el.classList.add("in");
  clearTimeout(stampT);stampT=setTimeout(()=>{el.hidden=true;},7500);}

/* ───────── 코스 ───────── */
function routeProg(R){return R.stops.filter(s=>S.stamps[s]).length;}
function checkRoutes(){for(const R of ROUTES){if(S.routes[R.id]&&S.routes[R.id].done)continue;if(routeProg(R)===R.stops.length){S.routes[R.id]=Object.assign(S.routes[R.id]||{},{done:today()});save();
  G.badge("route_"+R.id,R.badge);tp(60,"코스 완주");confetti();dprog("route",1);G.post("관악당봇",`'${R.name}' 코스를 완주한 사람이 나타났다`);
  setTimeout(()=>postcard(R),600);}}}
let activeRoute=null;
function startRoute(id){activeRoute=ROUTES.find(r=>r.id===id)||null;S.active=activeRoute?activeRoute.id:null;save();updateQuest();if(activeRoute){const nx=nextStop();G.toast(nx?`코스 시작: 다음은 ${nx.name}`:"이미 다 돈 코스예요");}}
function nextStop(){if(!activeRoute)return null;const id=activeRoute.stops.find(s=>!S.stamps[s]&&POS[s]);return id?lmById(id):null;}
let tq=null;
function updateQuest(){const p=P();if(!p||!p.quests)return;const nx=nextStop();
  if(tq&&(!nx||tq.lm!==nx.id)){
    // An old waypoint is not a completed NPC request. Other modules can still
    // hold its reference, so retire it before removing just that entry.
    tq.done=true;
    const i=p.quests.indexOf(tq);
    if(i!==-1)p.quests.splice(i,1);
    tq=null;
  }
  if(nx&&!tq){const q=POS[nx.id];tq={rpg:true,kind:"tour",type:"tour",lm:nx.id,target:{c:q.c,top:q.top,label:nx.name},title:`여행: ${nx.name}`,from:{name:activeRoute.name},done:false};p.quests.unshift(tq);}
  G.markSide&&G.markSide();}
function postcard(R){const cv=renderView({w:720,h:450});if(!cv){G.toast(`코스 완주: ${R.name}`);return;}
  const g=cv.getContext("2d");frameCard(g,720,450,`${R.name} 완주`,R.stops.map(s=>lmById(s).name).join(", "));
  const url=finishShot(cv,0.82);addAlbum(url,`${R.name} 완주 엽서`);
  G.cardOpen("코스 완주 엽서",R.name,`<figure><img src="${url}" alt="${E(R.name)} 완주 엽서"><figcaption>${E(R.stops.map(s=>lmById(s).name).join(" → "))}</figcaption></figure><p>배지 <b>${E(R.badge)}</b>을 받았어요. 엽서는 여행 수첩 사진첩에 담겼어요.</p>`);
  G.act("사진첩 보기",()=>{G.closeCard();open("photo");},true);G.act("닫기",G.closeCard);}
function frameCard(g,W,H,title,sub){g.save();g.strokeStyle="#fffaf0";g.lineWidth=14;g.strokeRect(7,7,W-14,H-14);
  const grd=g.createLinearGradient(0,H-90,0,H);grd.addColorStop(0,"rgba(20,28,36,0)");grd.addColorStop(1,"rgba(20,28,36,.75)");g.fillStyle=grd;g.fillRect(14,H-100,W-28,86);
  g.fillStyle="#fffaf0";g.font="600 "+Math.round(W/22)+"px 'Do Hyeon','IBM Plex Sans KR',sans-serif";g.fillText(title,30,H-48);
  g.font=Math.round(W/48)+"px 'IBM Plex Sans KR',sans-serif";g.fillStyle="#f3ecd9cc";g.fillText(sub.slice(0,60),30,H-24);
  // 우표 모양 도장
  const cx=W-70,cy=62;g.translate(cx,cy);g.rotate(-0.18);g.strokeStyle="#e9776bdd";g.lineWidth=3;g.beginPath();g.arc(0,0,40,0,Math.PI*2);g.stroke();g.beginPath();g.arc(0,0,33,0,Math.PI*2);g.stroke();
  g.fillStyle="#e9776bdd";g.font="600 15px 'Do Hyeon',sans-serif";g.textAlign="center";g.fillText("관악 여행",0,-4);g.font="11px 'IBM Plex Sans KR',sans-serif";g.fillText(G.dateOf(G.dayIdx()).replace(/ \(.\)/,""),0,13);g.restore();}

/* ───────── 오늘의 관악 (하루 미션 + 연속 기록) ───────── */
const DPOOL=[
 {k:"stamp",n:2,t:"새 명소 스탬프 2곳 찍기"},
 {k:"todaylm",n:1,t:"오늘의 명소 찾아가기"},
 {k:"geo",n:1,t:"관악 게서 한 판"},
 {k:"geo15",n:1,t:"관악 게서 15,000점 넘기"},
 {k:"snap",n:1,t:"사진 미션 하나 깨기"},
 {k:"quiz",n:2,t:"OX 퀴즈 2개 맞히기"},
 {k:"seg",n:1,t:"구간 기록 하나 완주"},
 {k:"photo",n:2,t:"사진 2장 찍기"},
 {k:"treasure",n:1,t:"오늘의 보물 찾기"},
 {k:"note",n:5,t:"길에 떨어진 쪽지 5장 줍기"},
 {k:"ltd",n:1,t:"지금만 열리는 한정 명소 하나 만나기"}
];
function dailyDef(){const d=today(),r=rng(hashS("daily"+d));const pool=DPOOL.slice();const out=[];
  out.push(pool.splice(pool.findIndex(x=>x.k==="todaylm"),1)[0]);
  while(out.length<3){const i=Math.floor(r()*pool.length);out.push(pool.splice(i,1)[0]);}
  const lmPool=LM.filter(l=>POS[l.id]);const lm=lmPool[Math.floor(r()*lmPool.length)];return {date:d,list:out,lm:lm?lm.id:"gate"};}
let DAILY=null;
const isTodayLM=id=>DAILY&&DAILY.lm===id;
function dstate(){const d=today();if(!S.daily[d])S.daily[d]={p:{},done:false};// 오래된 날짜 정리
  const ks=Object.keys(S.daily).sort();while(ks.length>10)delete S.daily[ks.shift()];return S.daily[d];}
function dprog(k,n){if(!DAILY)return;const st=dstate();st.p[k]=(st.p[k]||0)+n;
  if(!st.done&&DAILY.list.every(m=>(st.p[m.k]||0)>=m.n)){st.done=true;const s=S.streak;s.n=s.last===yday()?s.n+1:s.last===today()?s.n:1;s.last=today();
    G.toast(`오늘의 관악 완료! 연속 ${s.n}일`);snd("badge");tp(50,"오늘의 관악");confetti();if(s.n>=3)G.badge("streak3","3일 연속 여행");if(s.n>=7)G.badge("streak7","7일 연속 여행");}
  save();if(ppOpen)render();}
function streakNow(){const s=S.streak;return s.last===today()||s.last===yday()?s.n:0;}

/* ───────── 비컨 (다가가면 찍히는 명소 표시) ───────── */
const BEAC=[];let beamG=null,ringG=null;const RING_MATS={};
function buildBeacons(){
  // Fade to zero before the top edge so a beacon never draws a hard cap across the skyline.
  beamG=new THREE.CylinderGeometry(.25,.78,24,10,3,true);
  const pos=beamG.attributes.position,rgba=new THREE.BufferAttribute(new Float32Array(pos.count*4),4);
  for(let i=0;i<pos.count;i++)rgba.setXYZW(i,1,1,1,Math.pow(Math.max(0,.5-pos.getY(i)/24),1.6));
  beamG.setAttribute("color",rgba);
  ringG=new THREE.TorusGeometry(3.2,.12,5,28);
  for(const L of LM){const q=POS[L.id];if(!q)continue;const cHex=CATC[L.cat]||"#f0b33a",col=new THREE.Color(cHex);
    const grp=new THREE.Group();grp.userData.tourHide=true;
    const beam=new THREE.Mesh(beamG,new THREE.MeshBasicMaterial({color:col,vertexColors:true,forceSinglePass:true,transparent:true,opacity:0.28,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}));beam.position.y=12;grp.add(beam);// 빛기둥은 낮고 흐리게, 가까울 때만(QA: 한 화면에 4~6개라 산만)
    const rMat=RING_MATS[cHex]||(RING_MATS[cHex]=new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.68,depthWrite:false}));
    const ring=new THREE.Mesh(ringG,rMat);ring.rotation.x=Math.PI/2;ring.position.y=0.6;grp.add(ring);
    const gy=G.hAt(q.c[0],q.c[1]);
    grp.position.set(q.c[0],gy,q.c[1]);
    grp.visible=false;G.scene.add(grp);
    const beacon={L,q,gy,grp,beam,ring,lab:null};
    BEAC.push(beacon);
    if(L.at.seats||L.id==="pungsan")window.Pungsan?.onPaving?.(q.c,y=>{
      grp.position.y=beacon.gy=y;
      if(L.at.seats){q.top=y+2;ring.position.y=1.8;}
    });
    if(window.Labels){Labels.register("marker",beam);Labels.register("marker",ring);}}}
function ensureBeacLab(b){if(b.lab)return b.lab;const {L,q,gy,grp}=b;
  const lab=G.makeLabel(RARE[L.rare]+" "+L.name);lab.scale.multiplyScalar(0.55);if(q.b&&lab.material)lab.material.depthTest=true;/* 건물 위 명소 글씨판도 건물 이름표처럼 앞 건물 벽에 가려지게 */
  lab.position.y=(q.b?Math.max(8,q.b.top-gy):6)+(q.b?1.4:4);/* 건물 위 명소 글씨판은 건물 이름표(지붕+5m) 아래로, 겹치지 않게 */
  grp.add(lab);b.lab=lab;if(window.Labels)Labels.register("tour",lab);return lab;}
let beacCullT=0;
function beaconStep(now){const nx=nextStop(),photo=!!window.FieldLink?.view||document.body.classList.contains("tour-photo");
  const doCull=now-beacCullT>120;if(doCull)beacCullT=now;
  for(const b of BEAC){const isNx=nx&&nx.id===b.L.id;
    if(doCull||b.grp.visible||isNx){
      const got=!!S.stamps[b.L.id],d=distTo(b.L.id);
      const show=!photo&&!G.SM.on&&(isNx||(!got&&d<520)||isTodayLM(b.L.id)&&d<900);b.grp.visible=show;if(!show)continue;
      const pulse=0.5+0.5*Math.sin(now/400+b.L.id.length);const fade=Math.min(1,Math.max(0,(d-4)/24));
      b.beam.visible=fade>0&&(isNx||d<60);b.beam.material.opacity=((isNx ? .23 : .13)+pulse*.05)*fade;
      const width=isNx?1.4:1;b.beam.scale.set(width,1,width);
      b.ring.rotation.z=now/900;b.ring.scale.setScalar(1+pulse*0.15);
      const wantLab=d<(isNx?400:180)&&!(window.Landmarks&&Landmarks.labelNear&&Landmarks.labelNear(b.grp.position.x,b.grp.position.z,20));
      if(wantLab)ensureBeacLab(b).visible=true;else if(b.lab)b.lab.visible=false;
    }}}// 20m 안에 랜드마크 글씨판이 떠 있으면 그쪽 하나만

/* ───────── 구간 기록 + 고스트 ───────── */
const SEG={arm:null,run:null,ghost:null,gm:null};
function segPos(s,end){return POS[s[end]];}
function segStep(rdt){const p=P();if(SEG.gm&&!SEG.run&&SEG.gm.visible)SEG.gm.visible=false;// 도전 중이 아닐 때 고스트가 남지 않게(사진 찍기 뒤 되살아나는 것 포함, BUG-021)
  if(!G.speed&&!SEG.run)return;
  const jump=SEG.px!==undefined&&Math.hypot(p.x-SEG.px,p.z-SEG.pz)>40;SEG.px=p.x;SEG.pz=p.z;if(jump&&!SEG.run){SEG.arm=null;}
  if(SEG.run){const r=SEG.run;if(G.speed>0)r.t+=rdt;
    if(p.riding||G.SM.on||Math.hypot(p.x-r.lx,p.z-r.lz)>40){segFail(p.riding?"셔틀을 타면 기록이 무효예요":"순간 이동은 기록 무효예요");return;}
    r.lx=p.x;r.lz=p.z;r.acc+=rdt;if(r.acc>=0.25){r.acc=0;r.path.push([+(p.x.toFixed(1)),+(p.z.toFixed(1)),+(r.t.toFixed(2))]);}
    if(r.t>900){segFail("15분이 넘어 기록을 멈췄어요");return;}
    ghostStep(r);segHud();
    if(near(r.s.to)){segFinish();}return;}
  // 출발선 감지: 출발 원 안에 있다가 나가면 시작
  for(const s of SEGS){const a=POS[s.from];if(!a)continue;const inA=Math.hypot(p.x-a.c[0],p.z-a.c[1])<Math.min(a.r,26);
    if(inA){if(SEG.arm!==s){SEG.arm=s;}}
    else if(SEG.arm===s&&!p.inside&&!p.riding&&!jump){SEG.arm=null;segStart(s);break;}}}
function segStart(s){const p=P();SEG.run={s,t:0,acc:0,path:[[+(p.x.toFixed(1)),+(p.z.toFixed(1)),0]],lx:p.x,lz:p.z};
  const best=S.seg[s.id];if(best&&best.path){if(!SEG.gm){SEG.gm=G.person("#9fd3ff");SEG.gm.userData.tourHide=true;SEG.gm.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=0.38;o.material.depthWrite=false;o.castShadow=false;}});G.scene.add(SEG.gm);}
    // 이름표에 뜻과 기록을 같이(예: 👻 내 기록 고스트 0:42). 구간마다 기록이 달라 시작할 때 새로 단다
    if(SEG.tag){SEG.gm.remove(SEG.tag);SEG.tag=null;}const tag=G.makeLabel("👻 내 기록 고스트 "+mmss(best.t));tag.scale.multiplyScalar(0.35);tag.position.y=2.8;if(tag.material){tag.material.transparent=true;tag.material.opacity=0.8;}SEG.gm.add(tag);SEG.tag=tag;
    SEG.gm.visible=true;ghostStep(SEG.run);}
  G.toast(`구간 시작: ${s.name}${best?` · 최고 ${best.t.toFixed(1)}초 · 👻 파란 고스트가 내 최고 기록대로 달려요`:" · 도착 명소까지 달리면 기록이 남아요"}`);snd("bell");}
const mmss=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
function ghostStep(r){const best=S.seg[r.s.id];if(!best||!best.path||!SEG.gm)return;const pth=best.path;let i=0;while(i<pth.length-1&&pth[i+1][2]<r.t)i++;
  const a=pth[i],b=pth[Math.min(pth.length-1,i+1)];const f=b[2]>a[2]?Math.min(1,(r.t-a[2])/(b[2]-a[2])):0;const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;
  SEG.gm.position.set(x,G.hAt(x,z),z);SEG.gm.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);
  // 고스트가 도착하고 1.5초 지나면, 또는 내가 고스트에서 150m 넘게 떨어지면 숨긴다(멈춰 선 정체 모를 사람으로 남지 않게)
  const p=P();SEG.gm.visible=r.t<=pth[pth.length-1][2]+1.5&&Math.hypot(p.x-x,p.z-z)<150;}
function medal(s,t){const a=POS[s.from],b=POS[s.to];if(!a||!b)return null;const d=Math.hypot(a.c[0]-b.c[0],a.c[1]-b.c[1])*1.25;
  return t<=d/9?["금","🥇"]:t<=d/7?["은","🥈"]:t<=d/5.2?["동","🥉"]:null;}
function segFinish(){const r=SEG.run;SEG.run=null;if(SEG.gm)SEG.gm.visible=false;segHud();const s=r.s,prev=S.seg[s.id];const t=r.t;
  const pb=!prev||t<prev.t;const md=medal(s,t);
  if(pb){S.seg[s.id]={t,path:r.path.filter((_,i)=>i%2===0||i===r.path.length-1).slice(0,500),date:today(),n:(prev&&prev.n||0)+1};}else prev.n=(prev.n||0)+1;
  save();dprog("seg",1);tp(pb?30:10,"구간");snd(pb?"badge":"good");
  G.toast(`${s.name} ${t.toFixed(1)}초${pb?(prev?`, 신기록! (${(prev.t-t).toFixed(1)}초 단축)`:", 첫 기록"):`, 최고 ${prev.t.toFixed(1)}초`}${md?" "+md[1]:""}`);
  if(md&&md[0]==="금")G.badge("seg_gold_"+s.id,s.name+" 금메달");
  G.post("관악당봇",`${s.name} 구간을 ${t.toFixed(1)}초에 달린 사람이 있다`);}
function segFail(msg){SEG.run=null;if(SEG.gm)SEG.gm.visible=false;segHud();G.toast(msg);}
function segHud(){const el=$("tour-seg");if(el)el.remove();}

/* ───────── 계절 ───────── */
const SEASONS={auto:"게임 날짜대로",spring:"봄, 벚꽃",summer:"여름, 반딧불",autumn:"가을, 단풍",winter:"겨울, 눈"};
const seasonNow=()=>S.season==="auto"?(()=>{const m=new Date(2026,2,2+G.dayIdx()).getMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";})():S.season;
/* 계절 한정 이벤트, 사진 미션용 '실제 계절': 수첩에서 계절을 골랐으면 그 계절, 아니면 실제 날짜(legends.js와 같은 기준) */
const realSeason=()=>{if(S.season&&S.season!=="auto")return S.season;const m=new Date().getMonth()+1;return m>=3&&m<=5?"spring":m>=6&&m<=8?"summer":m>=9&&m<=11?"autumn":"winter";};
const rainNow=()=>{try{return !!(window.Mind&&Mind.W&&Mind.W.rain);}catch(e){return false;}};
let PTS=null,ptsKind=null,groundM=null,roofMs=null;const saveCol=new Map();
function findMats(){if(groundM)return;let best=null,ba=0;G.scene.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.type==="PlaneGeometry"&&o.material&&o.material.map){const pa=o.geometry.parameters;const a=(pa.width||0)*(pa.height||0);if(a>ba){ba=a;best=o;}}});groundM=best?best.material:null;
  roofMs=new Set();for(const b of G.B){const m=b.mesh&&b.mesh.material;if(Array.isArray(m)&&m[0])roofMs.add(m[0]);}}
function applySeason(){findMats();const s=seasonNow();
  const tint={spring:["#eaf0e6",null],summer:["#e2f7d6",null],autumn:["#fbe9d2","#1c1000"],winter:["#ffffff","#a3adb6"]}[s]||["#ffffff",null];
  /* 잔디 마름 정도(textures.js 땅 셰이더 dDry): 땅 전체를 주황으로 물들이던 것 대신 잔디만 짚빛으로 */
  {const dry={autumn:0.55,winter:0.7}[s]||0;const TX=window.TEXTURES;if(TX){TX.dry=dry;const U=TX.groundUniforms;if(U&&U.dDry)U.dDry.value=dry;}}
  const set=(m,col,em)=>{if(!m)return;if(!saveCol.has(m))saveCol.set(m,[m.color.clone(),m.emissive?m.emissive.clone():null]);const o=saveCol.get(m);m.color.copy(o[0]).multiply(new THREE.Color(col));if(m.emissive&&o[1]){m.emissive.copy(o[1]);if(em)m.emissive.add(new THREE.Color(em));}};
  set(groundM,tint[0],tint[1]);
  if(roofMs)for(const m of roofMs){if(s==="winter")set(m,"#ffffff","#7d858c");else if(saveCol.has(m)){const o=saveCol.get(m);m.color.copy(o[0]);if(o[1])m.emissive.copy(o[1]);}}
  makeParticles(s);document.body.dataset.season=s;}
function makeParticles(s){if(ptsKind===s)return;ptsKind=s;if(PTS){G.scene.remove(PTS);PTS.geometry.dispose();PTS.material.dispose();PTS=null;}
  const cfg={spring:{n:220,col:"#ffd3e0",size:0.4,fall:0.9,sway:1.4,top:13},autumn:{n:200,col:"#d9873e",size:0.45,fall:1.3,sway:1.8,top:14},winter:{n:900,col:"#ffffff",size:0.42,fall:2.2,sway:0.6,top:55},summer:{n:120,col:"#e8ff8a",size:0.35,fall:0,sway:0.8,night:true}}[s];
  if(!cfg)return;const g=new THREE.BufferGeometry(),pos=new Float32Array(cfg.n*3),ph=new Float32Array(cfg.n);for(let i=0;i<cfg.n;i++){pos[i*3]=(Math.random()-.5)*160;pos[i*3+1]=Math.random()*(cfg.top||40);pos[i*3+2]=(Math.random()-.5)*160;ph[i]=Math.random()*6.28;}
  g.setAttribute("position",new THREE.BufferAttribute(pos,3));const m=new THREE.PointsMaterial({color:cfg.col,size:cfg.size,transparent:true,opacity:0.9,depthWrite:false,map:dotTex(),alphaTest:0.05});
  PTS=new THREE.Points(g,m);PTS.frustumCulled=false;PTS.userData={cfg,ph};G.scene.add(PTS);}
function particleStep(rdt,now){if(!PTS)return;const {cfg,ph}=PTS.userData;const p=P();const cx=p.x,cz=p.z,cy=G.hAt(cx,cz);
  if(cfg.night){const h=hour();PTS.visible=h>=19.5||h<4.5;PTS.material.opacity=0.6+0.4*Math.sin(now/300);}else PTS.visible=true;
  if(!PTS.visible)return;const a=PTS.geometry.attributes.position,arr=a.array;PTS.position.set(cx,cy,cz);
  for(let i=0;i<arr.length;i+=3){const k=i/3;arr[i+1]-=cfg.fall*rdt*(0.6+0.4*Math.sin(ph[k]));arr[i]+=Math.sin(now/900+ph[k])*cfg.sway*rdt;arr[i+2]+=Math.cos(now/1100+ph[k])*cfg.sway*rdt*0.6;
    if(cfg.fall===0){arr[i+1]=2+Math.abs(Math.sin(now/2000+ph[k]))*6;}
    if(arr[i+1]<0){arr[i+1]=(cfg.top||40)*(0.85+Math.random()*0.15);arr[i]=(Math.random()-.5)*160;arr[i+2]=(Math.random()-.5)*160;}}
  a.needsUpdate=true;}
let DOT=null;function dotTex(){if(DOT)return DOT;const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");const r=g.createRadialGradient(16,16,1,16,16,15);r.addColorStop(0,"#fff");r.addColorStop(0.55,"#ffffffdd");r.addColorStop(1,"#ffffff00");g.fillStyle=r;g.beginPath();g.arc(16,16,15,0,Math.PI*2);g.fill();DOT=new THREE.CanvasTexture(c);return DOT;}
function setSeason(s){S.season=s;save();applySeason();}

/* ───────── 사진 모드 ───────── */
const FILTERS=[["기본",""],["필름","sepia(.25) contrast(1.08) saturate(1.15)"],["흑백","grayscale(1) contrast(1.15)"],["따뜻하게","sepia(.18) saturate(1.3) brightness(1.04)"],["새벽빛","hue-rotate(-12deg) saturate(.85) brightness(1.08)"]];
let PH={on:false,f:0,frame:1};
const labHid=[];function labelsLive(hide){while(labHid.length)labHid.pop().visible=true;if(!hide)return;G.scene.traverse(o=>{if(o.isSprite&&o.material&&o.material.visible){o.material.visible=false;labHid.push(o.material);}});}
function dismissShot(){const el=$("tp-res");if(el){el.hidden=true;el.replaceChildren();}}
function photo(on){if(on===undefined)on=!PH.on;PH.on=on;document.body.classList.toggle("tour-photo",on);if(on){close();}labelsLive(on&&!S.labels);if(!on)$("c").style.filter="";
  let el=$("tour-photo");if(!on){dismissShot();if(el)el.hidden=true;return;}
  if(!el){el=document.createElement("div");el.id="tour-photo";document.body.appendChild(el);
    el.innerHTML=`<div class="tp-vf"><i></i><i></i><i></i><i></i><b class="tp-grid"></b></div><div class="tp-top panel" id="tp-where"></div>
    <div class="tp-bar panel"><button type="button" id="tp-f">필터: 기본</button><button type="button" id="tp-fr">엽서 틀: 켬</button><button type="button" id="tp-lab">이름표: 숨김</button><button type="button" id="tp-shot" class="pri" aria-label="찍기">📷 찍기</button><button type="button" id="tp-x">닫기</button></div><div class="tp-flash" id="tp-flash"></div>`;
    $("tp-f").onclick=()=>{PH.f=(PH.f+1)%FILTERS.length;$("tp-f").textContent="필터: "+FILTERS[PH.f][0];$("c").style.filter=FILTERS[PH.f][1];};
    $("tp-fr").onclick=()=>{PH.frame=1-PH.frame;$("tp-fr").textContent="엽서 틀: "+(PH.frame?"켬":"끔");};
    $("tp-lab").onclick=()=>{S.labels=!S.labels;save();$("tp-lab").textContent="이름표: "+(S.labels?"보임":"숨김");labelsLive(!S.labels);};
    $("tp-shot").onclick=shoot;$("tp-x").onclick=()=>photo(false);}
  S.labels=false;$("tp-lab").textContent="이름표: 숨김";labelsLive(true);$("c").style.filter=FILTERS[PH.f][1];el.hidden=false;tpWhere();}
addEventListener("keydown",e=>{if(!G)return;
  // A hidden result can keep keyboard focus until the next layout.
  const result=$("tp-res");
  if(result&&!result.hidden){
    if(e.key==="Escape"){dismissShot();e.preventDefault();}
    return;
  }
  if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  const k=e.key.toLowerCase();
  if((k==="p"||k==="o")&&!G.SM.on){photo();e.preventDefault();}
  else if(k==="j"&&!G.SM.on&&!PH.on){ppOpen?close():open();}
  else if(PH.on&&(e.key==="Enter"||k==="c")){shoot();e.preventDefault();}
  else if(e.key==="Escape"){if(PH.on)photo(false);else if(ppOpen)close();if(GEO.on)geoClose();}});
function placeName(){const p=P();let best=null,bd=1e9;for(const L of LM){const d=distTo(L.id);if(d<bd){bd=d;best=L;}}
  if(best&&bd<160)return best.name+(bd>40?" 근처":"");let nb=null,nd=120;for(const b of G.NAMED){const d=Math.hypot(b.c[0]-p.x,b.c[1]-p.z);if(d<nd){nd=d;nb=b;}}return nb?nb.label+" 근처":"관악캠퍼스";}
function tpWhere(){const el=$("tp-where");if(!el)return;const p=P();el.textContent=`${placeName()}, ${G.dateOf(G.dayIdx())} ${F(G.t)}, 해발 ${Math.round(G.hAt(p.x,p.z)+G.BASE)}m, ${SEASONS[seasonNow()].split(", ")[0]}`;}
function inFrame(x,y,z,maxD){const cam=G.camera;const v=new THREE.Vector3(x,y,z);const d=v.distanceTo(cam.position);if(maxD&&d>maxD)return false;v.project(cam);return v.z<1&&Math.abs(v.x)<0.7&&Math.abs(v.y)<0.8;}
function snapCheck(){const h=hour(),p=P(),got=[];const alt=G.hAt(p.x,p.z)+G.BASE;
  for(const m of SNAPS){if(S.snap[m.id])continue;let ok=true;
    if(m.when&&!m.when(h))ok=false;
    if(ok&&m.lm){const q=POS[m.lm];if(!q)ok=false;else{const y=q.b?(q.b.ground+Math.min(q.b.H*0.5,12)):G.hAt(q.c[0],q.c[1])+2;ok=inFrame(q.c[0],y,q.c[1],m.dist+60)&&Math.hypot(p.x-q.c[0],p.z-q.c[1])<m.dist;}}
    if(ok&&m.inArea){const A=G.D.a.find(a=>a.n===m.inArea);ok=!!A&&pipT(p.x,p.z,A.p);}
    if(ok&&m.alt)ok=alt>=m.alt;
    if(ok&&m.cat)ok=G.CATS.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<25&&inFrame(c.x,G.hAt(c.x,c.z)+0.4,c.z));
    if(ok&&m.bus)ok=G.buses.some(b=>Math.hypot(b.x-p.x,b.z-p.z)<60&&inFrame(b.x,G.hAt(b.x,b.z)+1.5,b.z));
    if(ok&&m.crowd)ok=G.npcs.filter(n=>n.vis&&Math.hypot(n.x-p.x,n.z-p.z)<40&&inFrame(n.x,G.hAt(n.x,n.z)+1,n.z)).length>=m.crowd;
    if(ok&&m.season)ok=seasonNow()===m.season;
    if(ok&&m.realSeason)ok=realSeason()===m.realSeason;
    if(ok&&m.weekday)ok=G.wday()<5;
    if(ok&&m.rain)ok=rainNow();
    if(ok&&m.nearAny)ok=m.nearAny.some(id=>distTo(id)<120);
    if(ok){S.snap[m.id]=today();got.push(m);}}
  return got;}
function shoot(){if(!PH.on)return;const W=960,H=600;const cv=renderView({w:W,h:H,filter:FILTERS[PH.f][1]||undefined});if(!cv){G.toast("이 화면은 찍을 수 없어요");return;}
  try{showShot(cv,W,H);}finally{cv.width=cv.height=0;}}
function showShot(cv,W,H){
  const fl=$("tp-flash");if(fl){fl.classList.remove("go");void fl.offsetWidth;fl.classList.add("go");}snd("shutter");
  const place=placeName();if(PH.frame)frameCard(cv.getContext("2d"),W,H,place,`${G.dateOf(G.dayIdx())} ${F(G.t)}, ${SEASONS[seasonNow()].split(", ")[0]}, 관악캠퍼스`);
  const url=jpg(cv,0.85);if(!url){G.toast("사진 파일을 만들지 못했어요");return;}const got=snapCheck();dprog("photo",1);if(got.length){dprog("snap",got.length);tp(25*got.length,"사진 미션");snd("badge");}
  addAlbum(url,place);save();
  let el=$("tp-res");if(!el){el=document.createElement("div");el.id="tp-res";el.className="panel";document.body.appendChild(el);}
  el.innerHTML=`<img src="${url}" alt="찍은 사진: ${E(place)}"><div class="tp-rmsg">${got.length?got.map(m=>`<b>📸 사진 미션 성공: ${E(m.name)}</b>`).join("<br>"):`<span class="note">사진첩에 담았어요. 사진 미션 ${Object.keys(S.snap).length}/${SNAPS.length}</span>`}</div>
   <div class="acts"><a class="btn" id="tp-dl" download="gwanak-${Date.now()}.jpg" href="${url}">내려받기</a>${navigator.share?`<button type="button" id="tp-sh">공유</button>`:""}<button type="button" id="tp-ok" class="pri">계속 찍기</button></div>`;
  el.hidden=false;$("tp-ok").onclick=dismissShot;
  window.EtaversePhoto?.mount(el,cv,"snu",place);
  const sh=$("tp-sh");if(sh)sh.onclick=async()=>{try{const blob=await (await fetch(url)).blob();const file=new File([blob],"gwanak.jpg",{type:"image/jpeg"});if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:"관악 여행",text:place});else await navigator.share({title:"관악 여행",text:place});}catch(e){}};}
function addAlbum(url,cap){if(!url)return;// 저장 공간을 아끼려고 사진첩에는 작게 줄여 담는다
  const img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=360;c.height=Math.round(360*img.height/img.width);c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    S.album.unshift({url:finishShot(c,0.7),cap,date:today(),gt:G.dateOf(G.dayIdx())+" "+F(G.t)});S.album=S.album.slice(0,12);save();if(ppOpen)render();};img.src=url;}

/* ───────── 관악 게서 (위치 맞히기) ───────── */
const GEO={on:false,rounds:[],i:0,score:0,daily:false,guess:null,view:{cx:300,cz:420,s:0.42},yawOff:0,turns:0};
let geoRay=null,bMeshes=null;
function losOK(from,to,target){if(!geoRay){geoRay=new THREE.Raycaster();bMeshes=G.B.map(b=>b.mesh);}const dir=new THREE.Vector3().subVectors(to,from);const d=dir.length();dir.normalize();geoRay.set(from,dir);geoRay.far=d;
  const hit=geoRay.intersectObjects(bMeshes,false)[0];if(!hit)return !target;return target?hit.object===target.mesh:hit.distance>d-6;}
function findViewpoint(c,b,r){const cands=[];for(let i=0;i<G.NODES.length;i++){const n=G.NODES[i];const d=Math.hypot(n[0]-c[0],n[1]-c[1]);if(d>18&&d<85)cands.push(n);}
  for(let k=0;k<40&&cands.length;k++){const n=cands.splice(Math.floor(r()*cands.length),1)[0];if(G.buildingAt(n[0],n[1],1.5))continue;
    const from=new THREE.Vector3(n[0],G.hAt(n[0],n[1])+1.7,n[1]);const ty=b?b.ground+Math.min(b.H*0.4,8):G.hAt(c[0],c[1])+1;const to=new THREE.Vector3(c[0],ty,c[1]);
    if(!losOK(from,to,b))continue;return {x:n[0],z:n[1],y:from.y,yaw:Math.atan2(-(c[0]-n[0]),-(c[1]-n[1])),pitch:Math.atan2(ty+4-from.y,Math.hypot(c[0]-n[0],c[1]-n[1]))*0.6};}
  return null;}
function geoPlan(daily){const r=daily?rng(hashS("geo"+today())):Math.random;const out=[];const used=new Set();
  const lmP=LM.filter(l=>POS[l.id]&&Math.hypot(POS[l.id].c[0]-0,POS[l.id].c[1]-300)<1500&&!/nakseong|station/.test(l.id));
  const bP=G.NAMED.filter(b=>b.dong&&b.H>8);
  let guard=0;while(out.length<5&&guard++<80){const useLM=out.length<2||r()<0.35;let item;
    if(useLM){const L=lmP[Math.floor(r()*lmP.length)];if(used.has("L"+L.id))continue;const q=POS[L.id];item={name:L.name,sub:L.cat,c:q.c,b:q.b,d:L.d,key:"L"+L.id,lm:L};}
    else{const b=bP[Math.floor(r()*bP.length)];if(used.has("B"+b.dong))continue;item={name:b.label,sub:b.dong+"동",c:b.c,b,key:"B"+b.dong};}
    const vp=findViewpoint(item.c,item.b,r);if(!vp)continue;used.add(item.key);item.vp=vp;out.push(item);}
  return out;}
function geo(daily){if(GEO.on)return;close();if(PH.on)photo(false);const plan=geoPlan(!!daily);if(plan.length<3){G.toast("시점을 찾지 못했어요. 다시 해 볼까요?");return;}
  Object.assign(GEO,{on:true,rounds:plan,i:0,score:0,daily:!!daily,res:[]});let el=$("tour-geo");
  if(!el){el=document.createElement("div");el.id="tour-geo";document.body.appendChild(el);}
  el.hidden=false;document.body.classList.add("tour-geo-on");geoRound();}
function dropGeoMap(){
  GEO.draw=GEO.pick=null;
  const cv=$("tg-map");if(!cv)return;
  cv.onpointerdown=cv.onpointermove=cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=cv.onwheel=null;
  cv.width=cv.height=0;
}
function geoClose(){GEO.on=false;dropGeoMap();const el=$("tour-geo");if(el){el.hidden=true;el.replaceChildren();}document.body.classList.remove("tour-geo-on");}
function geoShot(){const R=GEO.rounds[GEO.i],v=R.vp;const cv=renderView({pos:[v.x,v.y,v.z],yaw:v.yaw+GEO.yawOff,pitch:v.pitch,fov:72,w:880,h:520,clean:true,day:true});return cv?finishShot(cv,0.8):"";}
function geoRound(){dropGeoMap();const el=$("tour-geo"),R=GEO.rounds[GEO.i];GEO.guess=null;GEO.yawOff=0;GEO.turns=0;
  el.innerHTML=`<div class="tg-box panel"><div class="tg-head"><b>🧭 관악 게서${GEO.daily?", 오늘의 문제":""}</b><span>${GEO.i+1} / ${GEO.rounds.length}, ${GEO.score.toLocaleString()}점</span><button type="button" id="tg-x" aria-label="그만하기">✕</button></div>
   <div class="tg-main"><div class="tg-shot"><img id="tg-img" alt="어딘가에서 본 캠퍼스 풍경"><div class="tg-turn"><button type="button" id="tg-l" aria-label="왼쪽으로 둘러보기">◀</button><span id="tg-tn">둘러보기 3번</span><button type="button" id="tg-r" aria-label="오른쪽으로 둘러보기">▶</button></div></div>
   <div class="tg-mapw"><canvas id="tg-map" width="440" height="520" aria-label="관악캠퍼스 지도. 눌러서 위치를 고르세요"></canvas><div class="tg-mz"><button type="button" id="tg-zi" aria-label="지도 확대">＋</button><button type="button" id="tg-zo" aria-label="지도 축소">－</button></div></div></div>
   <div class="tg-foot"><span class="note" id="tg-msg">이 풍경은 캠퍼스 어디일까요? 지도를 눌러 고르세요. 드래그로 지도 이동.</span><button type="button" id="tg-go" class="pri" disabled>여기다!</button></div></div>`;
  $("tg-img").src=geoShot();$("tg-x").onclick=geoClose;
  const turn=dir=>{if(GEO.turns>=3)return;GEO.turns++;GEO.yawOff+=dir*Math.PI/2;$("tg-img").src=geoShot();$("tg-tn").textContent=GEO.turns>=3?"둘러보기 끝":`둘러보기 ${3-GEO.turns}번`;};
  $("tg-l").onclick=()=>turn(1);$("tg-r").onclick=()=>turn(-1);
  GEO.view={cx:150,cz:420,s:Math.min(440/1300,520/1900)*1.15};mapSetup(R);$("tg-go").onclick=()=>geoReveal();}
function mapSetup(R){const cv=$("tg-map"),g=cv.getContext("2d");const fit=()=>{const r=cv.getBoundingClientRect();const dpr=Math.min(2,devicePixelRatio||1);const w=Math.max(200,Math.round(r.width*dpr)),h=Math.max(200,Math.round(r.height*dpr));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}};
  fit();GEO.view.s=Math.min(cv.width/1300,cv.height/1900)*1.15;
  const toS=(x,z)=>[(x-GEO.view.cx)*GEO.view.s+cv.width/2,(z-GEO.view.cz)*GEO.view.s+cv.height/2];const toW=(px,py)=>[(px-cv.width/2)/GEO.view.s+GEO.view.cx,(py-cv.height/2)/GEO.view.s+GEO.view.cz];
  GEO.draw=(reveal)=>{fit();const W=cv.width,H=cv.height;g.fillStyle="#24352b";g.fillRect(0,0,W,H);
    const D=G.D;if(D.campus){g.fillStyle="#3c5440";for(const ring of D.campus){g.beginPath();ring.forEach((p,i)=>{const s=toS(p[0],p[1]);i?g.lineTo(s[0],s[1]):g.moveTo(s[0],s[1]);});g.closePath();g.fill();}}
    for(const a of D.a){if(!/park|garden|pitch|stadium|water/.test(a.t))continue;g.fillStyle=a.t==="water"?"#4f86c2":"#4d6b48";g.beginPath();a.p.forEach((p,i)=>{const s=toS(p[0],p[1]);i?g.lineTo(s[0],s[1]):g.moveTo(s[0],s[1]);});g.closePath();g.fill();}
    g.lineCap="round";for(const r of D.r){if(r.tu)continue;const car=/trunk|primary|secondary|tertiary|residential|service|unclassified/.test(r.t);g.strokeStyle=car?"#d9cfb8":"#a8a08c88";g.lineWidth=Math.max(0.6,(car?7:2.5)*GEO.view.s);g.beginPath();r.p.forEach((p,i)=>{const s=toS(p[0],p[1]);i?g.lineTo(s[0],s[1]):g.moveTo(s[0],s[1]);});g.stroke();}
    for(const b of G.B){const s0=toS(b.c[0],b.c[1]);if(s0[0]<-80||s0[1]<-80||s0[0]>W+80||s0[1]>H+80)continue;g.fillStyle=reveal&&b===R.b?"#f0b33a":"#c9c0ae";g.beginPath();b.p.forEach((p,i)=>{const s=toS(p[0],p[1]);i?g.lineTo(s[0],s[1]):g.moveTo(s[0],s[1]);});g.closePath();g.fill();}
    // 길잡이 이름 몇 개 (정답이면 숨김)
    g.font=`600 ${Math.round(12*Math.min(2,devicePixelRatio||1))}px 'IBM Plex Sans KR',sans-serif`;g.textAlign="center";
    for(const [id,nm] of [["gate","정문"],["lib","중앙도서관"],["b301","301동"],["dorm","관악사"],["budle","버들골"]]){if(!reveal&&R.lm&&R.lm.id===id)continue;if(!reveal&&R.b&&POS[id]&&POS[id].b===R.b)continue;const q=POS[id];if(!q)continue;const s=toS(q.c[0],q.c[1]);g.fillStyle="#1b2733cc";const w=g.measureText(nm).width+10;g.fillRect(s[0]-w/2,s[1]-11*(devicePixelRatio>1?2:1),w,15*(devicePixelRatio>1?2:1));g.fillStyle="#f3ecd9";g.fillText(nm,s[0],s[1]);}
    const pin=(x,z,col)=>{const s=toS(x,z);g.fillStyle=col;g.strokeStyle="#1b2733";g.lineWidth=2;g.beginPath();g.arc(s[0],s[1],7*(devicePixelRatio>1?2:1)/1.4,0,Math.PI*2);g.fill();g.stroke();return s;};
    if(GEO.guess){const a=pin(GEO.guess[0],GEO.guess[1],"#e9776b");if(reveal){const b=toS(R.c[0],R.c[1]);g.setLineDash([6,5]);g.strokeStyle="#fffaf0";g.lineWidth=2;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.setLineDash([]);}}
    if(reveal)pin(R.c[0],R.c[1],"#f0b33a");};
  GEO.draw(false);
  let drag=null,moved=0,pts=new Map(),pinch=null;
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const a=[...pts.values()];pinch={d:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),s:GEO.view.s};}drag={x:e.clientX,y:e.clientY,cx:GEO.view.cx,cz:GEO.view.cz};moved=0;};
  cv.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);const k=cv.width/cv.getBoundingClientRect().width;
    if(pinch&&pts.size===2){const a=[...pts.values()];GEO.view.s=Math.max(0.15,Math.min(4,pinch.s*Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])/pinch.d));moved=99;GEO.draw(GEO.revealed);return;}
    if(!drag)return;const dx=(e.clientX-drag.x)*k,dy=(e.clientY-drag.y)*k;moved=Math.max(moved,Math.hypot(dx,dy));if(moved>6){GEO.view.cx=drag.cx-dx/GEO.view.s;GEO.view.cz=drag.cz-dy/GEO.view.s;GEO.draw(GEO.revealed);}};
  cv.onpointercancel=cv.onlostpointercapture=e=>{if(pts.delete(e.pointerId))drag=pinch=null;};
  cv.onpointerup=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(drag&&moved<=6&&!GEO.revealed){const r=cv.getBoundingClientRect(),k=cv.width/r.width;GEO.guess=toW((e.clientX-r.left)*k,(e.clientY-r.top)*k);$("tg-go").disabled=false;GEO.draw(false);snd("click");}drag=null;};
  cv.onwheel=e=>{e.preventDefault();GEO.view.s=Math.max(0.15,Math.min(4,GEO.view.s*(e.deltaY<0?1.2:1/1.2)));GEO.draw(GEO.revealed);};
  $("tg-zi").onclick=()=>{GEO.view.s=Math.min(4,GEO.view.s*1.3);GEO.draw(GEO.revealed);};$("tg-zo").onclick=()=>{GEO.view.s=Math.max(0.15,GEO.view.s/1.3);GEO.draw(GEO.revealed);};
  GEO.revealed=false;GEO.pick=(x,z)=>{GEO.guess=[x,z];$("tg-go").disabled=false;GEO.draw(false);};}
const geoPts=d=>d<15?5000:Math.round(5000*Math.exp(-(d-15)/140));
const geoEmo=s=>s>=4500?"🎯":s>=3000?"🟩":s>=1500?"🟨":s>=500?"🟧":"🟥";
function geoReveal(){if(!GEO.guess)return;const R=GEO.rounds[GEO.i];const d=Math.hypot(GEO.guess[0]-R.c[0],GEO.guess[1]-R.c[1]);const pts=geoPts(d);GEO.score+=pts;GEO.res.push(pts);GEO.revealed=true;
  GEO.view.cx=(GEO.guess[0]+R.c[0])/2;GEO.view.cz=(GEO.guess[1]+R.c[1])/2;GEO.draw(true);snd(pts>=3000?"good":pts>=1000?"coin":"bad");
  const ph=R.lm?photoFor(R.lm):null;
  $("tg-msg").innerHTML=`${geoEmo(pts)} <b>${E(R.name)}</b> <small>${E(R.sub)}</small>, ${d<1000?Math.round(d)+"m":(d/1000).toFixed(1)+"km"} 차이, <b>+${pts.toLocaleString()}점</b>${R.d?`<br><span class="note">${E(R.d)}</span>`:""}`;
  const go=$("tg-go");go.disabled=false;go.textContent=GEO.i<GEO.rounds.length-1?"다음 문제":"결과 보기";go.onclick=()=>{GEO.i++;if(GEO.i<GEO.rounds.length)geoRound();else geoEnd();};
  // 실제 그곳으로 걸어 갈 수 있게
  if(!$("tg-walk")){const w=document.createElement("button");w.type="button";w.id="tg-walk";w.textContent="그곳으로 걸어가기";w.onclick=()=>{geoClose();walkHere(R);G.toast(`${R.name}(으)로 걸어가요`);};go.before(w);}}
function geoEnd(){dropGeoMap();const el=$("tour-geo");const tot=GEO.score,max=GEO.rounds.length*5000;const d=today();
  S.geo.plays=(S.geo.plays||0)+1;dprog("geo",1);if(tot>=15000)dprog("geo15",1);tp(Math.round(tot/500),"게서");
  let first=false;if(GEO.daily){if(!S.geo.best[d]||tot>S.geo.best[d].s){first=!S.geo.best[d];S.geo.best[d]={s:tot,e:GEO.res.map(geoEmo).join("")};}}
  S.geo.top=Math.max(S.geo.top||0,tot);save();if(tot>=20000)G.badge("geo20k","관악 게서 고수");
  const share=`관악 게서 ${GEO.daily?d:"연습"}\n${GEO.res.map(geoEmo).join("")} ${tot.toLocaleString()}/${max.toLocaleString()}\n#관악오픈월드`;
  const tier=tot>=22000?"관악 내비게이션":tot>=16000?"고학번":tot>=9000?"헌내기":tot>=4000?"새내기":"길 잃은 신입생";
  el.innerHTML=`<div class="tg-box panel tg-end"><div class="tg-head"><b>🧭 관악 게서 결과</b><button type="button" id="tg-x" aria-label="닫기">✕</button></div>
   <div class="tg-score"><b>${tot.toLocaleString()}</b><span>/ ${max.toLocaleString()}점</span></div><div class="tg-emo">${GEO.res.map(geoEmo).join(" ")}</div><p>칭호: <b>${tier}</b>${GEO.daily?`, 오늘의 문제는 하루 한 번 바뀌어요.`:""}</p>
   <ol class="tg-list">${GEO.rounds.map((R,i)=>`<li>${geoEmo(GEO.res[i])} ${E(R.name)} <small>${E(R.sub)}</small>, ${GEO.res[i].toLocaleString()}점</li>`).join("")}</ol>
   <pre class="tg-share">${E(share)}</pre><div class="acts"><button type="button" id="tg-cp" class="pri">결과 복사</button><button type="button" id="tg-again">연습 한 판 더</button><button type="button" id="tg-x2">닫기</button></div></div>`;
  $("tg-x").onclick=geoClose;$("tg-x2").onclick=geoClose;$("tg-again").onclick=()=>{geoClose();geo(false);};
  $("tg-cp").onclick=()=>{try{navigator.clipboard.writeText(share).then(()=>G.toast("복사했어요"),()=>G.toast("복사가 막혀 있어요. 글자를 길게 눌러 복사하세요"));}catch(e){G.toast("복사가 막혀 있어요");}};
  G.post("관악당봇",`관악 게서 ${tot.toLocaleString()}점 ${GEO.res.map(geoEmo).join("")}`);}

/* ───────── 길에 떨어진 쪽지 (줍는 재미 + 관악 잡학) ───────── */
const TRIVIA=[
 "5511은 시계 방향, 5513은 반시계 방향으로 캠퍼스를 돈다. 반대로 타면 꼭대기 신공학관 구경을 하게 된다.",
 "2호선 서울대입구역에서 정문까지 약 2km. 역 이름에 속지 말자.",
 "정문에서 단과대 건물까지 걸어서 20분은 더 가야 한다. 관악의 첫 수업은 등산.",
 "관악캠퍼스 넓이는 약 463만㎡, 140만 평이다.",
 "주소는 관악로 1. 우편번호 08826.",
 "벚꽃은 늘 중간고사 한창일 때 핀다. 꽃구경은 시험 끝나고... 하면 다 진다.",
 "벚꽃 명당: 중앙도서관 뒷길, 자하연 둘레, 기숙사삼거리 가는 길, 노천강당 쪽.",
 "자하연엔 2000년대 초까지 '오작교'라는 작은 다리가 있었다.",
 "자하연식당 매점의 벨기에식 와플은 오래된 명물. 초코 와플 먹고 활짝 웃으면 위험.",
 "여름엔 커피에 바닐라 아이스크림을 '퐁당'. 관악식 아포가토.",
 "인문대, 사범대 수업이면 낙성대역에서 마을버스 관악02를 타는 게 빠르다는 꿀팁.",
 "신림선 관악산(서울대)역 1번 출구로 나오면 정문이 코앞이다.",
 "교내 순환 정류장에는 번호가 있다. 1번이 정문, 9번 제2공학관, 10번 제1공학관.",
 "행정관 앞 잔디밭(4-1번)에서 서울대입구역 셔틀이 선다.",
 "2026년 예술주간 주제는 '삶은 예술?!'. 53팀이 캠퍼스 곳곳을 전시장으로 바꿨다.",
 "잔디광장에는 무대가 있다. 재즈 동아리 공연이 열리기도 한다.",
 "정문 조형물은 위에서 보면 열쇠, 앞에서 보면 '샤'.",
 "관악캠퍼스 건물은 이름보다 동 번호로 불린다. '몇 동이야?'가 인사.",
 "중앙도서관 시험 기간 자리 싸움은 개관 전부터 시작된다.",
 "버들골 잔디밭에 앉아 쉬면 체력이 찬다. 게임에서도, 현실에서도.",
 "규장각에는 조선왕조실록 정족산사고본이 있다.",
 "미술관 MoA는 한쪽이 공중에 떠 있는 듯한 모습이다. 설계는 OMA.",
 "낙성대는 '별이 떨어진 터'. 강감찬 장군 이야기에서 나온 이름이다.",
 "공대 언덕을 걸어서 오르면 다리가 먼저 공학을 배운다.",
 "관악산 자락이라 캠퍼스 안 고도차가 100m를 훌쩍 넘는다. 상태판의 해발을 보자.",
 /* 3차 추가 (2026-11-29) — 대학신문, 서울대 연혁, 도서관 안내, 서울시 미디어허브 등 공개 자료 */
 "행정관 앞 '총장잔디'는 가로 89m, 세로 61m. 1975년 캠퍼스와 함께 만들어졌다.",
 "'총장잔디'라는 이름의 기원은 아무도 모른다. 호루라기 부는 총장 설이 가장 유명하다.",
 "1994년 봄엔 학생들이 총장잔디에서 밤을 새우는 '총야영'을 했다.",
 "정문은 1977년 12월 공사를 시작해 석 달 만에 섰다. 원래 색은 황토색이었다.",
 "1977년 학생 투표에 오른 정문 디자인 세 안은 모두 탈락하고, 교표를 본뜬 지금 모양이 뽑혔다.",
 "정문은 2006년 개교 60주년에 은회색으로 다시 칠했다.",
 "관악캠퍼스 첫 입학식은 1975년 3월 5일에 열렸다.",
 "공대는 1980년 1월에야 관악으로 이사를 마쳤다. 관악 종합화의 마지막 조각.",
 "농생대는 1907년부터 수원에 있다가 2003년 9월 23일 관악으로 왔다.",
 "2015년 2월에 문을 연 관정관. 5층 9번 문에서 본관 옥상정원으로 이어진다.",
 "중앙도서관 장서는 약 530만 권. 본관 3A열람실은 24시간 연다.",
 "옛 고시생들의 조언: '서울대 중도 3열로 가라.' (대학신문 2006)",
 "2018년 자하연에 처음 온 오리 두 마리의 별명은 '자연이'와 '하연이'.",
 "자하연 오리 '쀽이'와 '뺙이'의 이름은 울음소리에서 따왔다.",
 "자하연 오리는 원래 잉어 수를 줄이려고 데려왔다. 농장 오리라 잉어는 못 잡았다.",
 "물까치 산란기는 5~7월. 인문대 뒤 오솔길에선 모자와 우산이 필수.",
 "2006년 무렵 관악 까치 약 180마리 중 30마리가 이름표를 달고 있었다. 연구는 1998년 시작.",
 "까치 연구팀은 까치를 '새의 영장류'라고 불렀다.",
 "'킥라니': 고라니처럼 튀어나오는 전동킥보드. 관악 내리막에선 천천히.",
 "학내 셔틀은 하루 평균 1만 5천 명 넘게 탄다. 두고 내린 물건은 행정관 정류장에 진열된다.",
 "학생회관 지하 '출출박스'는 2022년 9월 문을 연 대학 최초의 무인 밀키트 식당.",
 "관악산 정상석은 629m. 진짜 꼭대기 횃불바위는 632m지만 레이더 시설 때문에 못 간다.",
 "연주대 옆 하얀 축구공은 기상 레이더 돔. 전파가 통과하는 재질로 만들었다.",
 "관악수목원은 1967년 문을 연 한국 최초의 수목원. 2025년 11월 5일, 58년 만에 시민에게 열렸다.",
 "낙성대지구 철쭉동산엔 2025~2026년 철쭉 6만9700주가 심겼다. 원래 폐기물이 쌓이던 땅.",
 "2010년 대학신문 기준, 음대 감상실 음반은 약 1만 5천 장.",
 "84동, 83동, 113동을 잇는 큰길의 별명은 '걷고 싶은 길'.",
 "윗공대(301, 302동) 자리는 한때 과천에 속했을 만큼 멀었다는 이야기가 있다. (대학신문 2011)",
 "버들골은 캠퍼스에서 가장 넓은 잔디밭이다.",
 "관악사 명랑운동회 종목: 신발 양궁, 사방피구, 에어봉 릴레이. (2018)",
 "밴드 릴레이 공연 '따이빙 굴비'는 1999년에 시작됐다.",
 "2003년부터 축제 때 외국인 학생들의 세계음식축제가 열렸다.",
 "2013년 봄 축제엔 '만보기 흔들기 대회'가 있었다. 주제는 '지겹지 아니한가, 청춘노릇'.",
 "2026년은 개교 80주년. 가을축제 이름은 'LUMINES: Prologue'(9월 15~17일).",
 "관악산공원 어린이 물놀이장은 관악산역 1번 출구에서 걸어서 10분쯤. 2024년엔 무료.",
 "연주대 응진전에는 시험철이면 기도하러 오는 사람이 많다."
];
const NOTE_MAX=30;// 하루에 길에 떨어지는 쪽지 수(아직 못 읽은 쪽지가 먼저 떨어진다)
const NOTES=[];let noteG=null;
function buildNotes(){const r=rng(hashS("notes"+today()));noteG=new THREE.PlaneGeometry(0.9,0.65);
  const mat=new THREE.MeshBasicMaterial({color:"#fffaf0",side:THREE.DoubleSide});const ids=LM.filter(l=>POS[l.id]).map(l=>l.id);
  const nodes=G.NODES;const know=new Set(S.lore||[]);const order=TRIVIA.map((_,i)=>i).sort((a,b)=>(know.has(a)-know.has(b))||(r()-0.5));
  const todayGot=(S.notes&&S.notes[today()])||[];const pickIdx=new Set(order.slice(0,NOTE_MAX).concat(todayGot));
  for(let i=0;i<TRIVIA.length;i++){if(!pickIdx.has(i))continue;let n=null;for(let k=0;k<20&&!n;k++){const q=POS[ids[Math.floor(r()*ids.length)]];const c=nodes[Math.floor(r()*nodes.length)];
      const cand=nodes.filter((x,j)=>j%7===k%7&&Math.abs(x[0]-q.c[0])<120&&Math.abs(x[1]-q.c[1])<120);const pick=cand[Math.floor(r()*cand.length)]||c;if(pick&&!G.buildingAt(pick[0],pick[1],1))n=pick;}
    if(!n)continue;const gy=G.hAt(n[0],n[1]);const m=new THREE.Mesh(noteG,mat);m.userData.tourHide=true;m.position.set(n[0],gy+1.1,n[1]);G.scene.add(m);NOTES.push({i,m,x:n[0],z:n[1],gy});}
  const got=(S.notes&&S.notes[today()])||[];for(const nt of NOTES){nt.m.visible=false;if(got.includes(nt.i))nt.got=true;}}// 쪽지는 가까이(120m) 있을 때만 보이고 움직인다(멀리 30장을 매 프레임 그리지 않게)
let noteCullT=0;
function noteStep(now){const p=P();if(p.inside||p.riding)return;const photo=PH.on;
  const doCull=now-noteCullT>120;if(doCull)noteCullT=now;
  for(const nt of NOTES){if(nt.got||(!doCull&&!nt.m.visible))continue;const d=Math.hypot(p.x-nt.x,p.z-nt.z);if(photo){continue;}
    const near=d<120;if(nt.m.visible!==near)nt.m.visible=near;if(!near)continue;
    nt.m.rotation.y=now/500+nt.i;nt.m.position.y=(nt.gy??G.hAt(nt.x,nt.z))+1.1+Math.sin(now/350+nt.i)*0.2;
    if(d<2.6){nt.m.visible=false;nt.got=true;S.notes=S.notes||{};const k=today();(S.notes[k]=S.notes[k]||[]).push(nt.i);const ks=Object.keys(S.notes).sort();while(ks.length>3)delete S.notes[ks.shift()];
      S.lore=S.lore||[];if(!S.lore.includes(nt.i))S.lore.push(nt.i);save();tp(3,"쪽지");snd("coin");
      showNote(nt.i,S.notes[k].length);if(S.lore.length===TRIVIA.length)G.badge("loreall","관악 잡학 박사");dprog("note",1);}}}
let noteT=null;function showNote(i,n){let el=$("tour-note");if(!el){el=document.createElement("div");el.id="tour-note";el.className="panel";el.setAttribute("aria-live","polite");document.body.appendChild(el);}
  el.innerHTML=`<small>📜 주운 쪽지, 오늘 ${n}/${NOTES.length}, 잡학 사전 ${S.lore.length}/${TRIVIA.length}</small><span>${E(TRIVIA[i])}</span>`;el.hidden=false;clearTimeout(noteT);noteT=setTimeout(()=>{el.hidden=true;},6500);}

/* ───────── 여행자 레벨 (모든 여행 활동이 포인트로 쌓인다) ───────── */
const TITLES=[[0,"신입 여행자"],[60,"캠퍼스 산책가"],[180,"관악 탐험가"],[360,"캠퍼스 가이드"],[650,"관악 해설사"],[1000,"관악 박사"],[1500,"걸어 다니는 캠퍼스맵"]];
const lvOf=t=>{let i=0;for(let k=0;k<TITLES.length;k++)if(t>=TITLES[k][0])i=k;return i;};
function tp(n,why){if(!n)return;const b=lvOf(S.tp||0);S.tp=(S.tp||0)+n;save();xp(n,why);const a=lvOf(S.tp);
  if(a>b){snd("badge");confetti();G.toast(`여행자 등급 업! ${TITLES[a][1]}`);G.badge("tlv"+a,TITLES[a][1]);G.post("관악당봇",`누군가 '${TITLES[a][1]}'이(가) 되었다`);}}
function lvBar(){const t=S.tp||0,i=lvOf(t),cur=TITLES[i][0],nx=TITLES[i+1];return {name:TITLES[i][1],lv:i+1,pct:nx?Math.round(100*(t-cur)/(nx[0]-cur)):100,next:nx?nx[0]-t:0};}
function confetti(){const box=document.createElement("div");box.className="tour-conf";box.setAttribute("aria-hidden","true");const cols=["#f0b33a","#e9776b","#5ec2b0","#7f9cff","#ffc6d9"];
  for(let i=0;i<36;i++){const s=document.createElement("i");s.style.left=(Math.random()*100)+"%";s.style.background=cols[i%cols.length];s.style.animationDelay=(Math.random()*0.4)+"s";s.style.setProperty("--dx",((Math.random()-.5)*160)+"px");box.appendChild(s);}
  document.body.appendChild(box);setTimeout(()=>box.remove(),2200);}

/* ───────── 깜짝 미션 (몇 분마다 시간 제한 도전) ───────── */
const FORT=["오늘 학식 줄이 짧을 운세","셔틀이 정류장에서 기다려 줄 운세","중도 창가 자리가 빌 운세","고양이가 먼저 다가올 운세","교수님이 휴강 공지를 올릴 것 같은 운세","과제 마감이 하루 미뤄질 것 같은 운세","버들골 돗자리 명당을 차지할 운세","오르막이 조금 덜 힘든 운세"];
const FL={next:0,cur:null};
function flashNote(title,win=false){
  if(window.Notify?.push)Notify.push({type:win?"reward":"quest",title,read:!win,logOnly:!win});
  else G.toast(title);}
function flashBusy(){const p=P();return !(window.__rpg&&__rpg.started)||p.inside||p.riding||!!window.Vehicles?.riding?.()||G.SM.on||PH.on||GEO.on||ppOpen||SEG.run||!G.speed||!$("card").hidden||!!$("gm-title")||!!$("gw-mode")||!!$("core-ov");}
function flashStep(){const now=performance.now(),p=P();
  if(!FL.next){if(!(window.__rpg&&__rpg.started))return;FL.next=now+(S.first?120000:180000);}
  if(FL.cur){const c=FL.cur,left=(c.end-now)/1000;
    if(near(c.id)){FL.cur=null;const bonus=Math.max(10,Math.round(15+left/2));tp(bonus,"깜짝 미션");if(!window.Notify?.rewardQuiet)confetti();
      const f=FORT[Math.floor(Math.random()*FORT.length)];flashNote(`⚡ 성공! +${bonus}P, 행운 쪽지: ${f}`,true);S.flash=(S.flash||0)+1;save();if(S.flash>=5)G.badge("flash5","번개 여행자");FL.next=now+180000+Math.random()*120000;flashHud();return;}
    if(left<=0||p.riding){FL.cur=null;flashNote(p.riding?"⚡ 깜짝 미션은 걸어서만! 다음 기회에":"⚡ 시간 초과! 다음 기회에");FL.next=now+150000;flashHud();return;}
    flashHud(left);return;}
  if(now<FL.next||flashBusy())return;
  const cands=LM.filter(l=>POS[l.id]&&!near(l.id)).map(l=>({l,d:distTo(l.id)})).filter(x=>x.d>90&&x.d<380);
  if(!cands.length){FL.next=now+60000;return;}
  cands.sort((a,b)=>(S.stamps[a.l.id]?1:0)-(S.stamps[b.l.id]?1:0)||Math.random()-.5);const c=cands[0];
  const secs=Math.round(c.d/5.5+25);FL.cur={id:c.l.id,name:c.l.name,end:now+secs*1000,secs};flashNote(`⚡ 깜짝 미션! ${secs}초 안에 ${c.l.name}까지`);flashHud(secs);}
function flashHud(left){let el=$("tour-flash");
  const c=FL.cur,sec=Math.max(0,Math.ceil(left)),tick=c&&c.sec!==sec;
  if(tick){c.sec=sec;c.muted=window.Notify?.questQuiet;}
  if(!c||c.muted||flashBusy()){
    if(el&&!el.hidden){el.hidden=true;window.HudGuard?.tick?.();}
    return;
  }
  const show=!el||el.hidden;
  if(!el){el=document.createElement("div");el.id="tour-flash";el.className="panel";document.body.appendChild(el);}
  if(show||tick)el.textContent=`⚡ ${c.name}, ${sec}초`;
  if(show){el.hidden=false;window.HudGuard?.tick?.();}}

/* ───────── 계절, 시간 한정 명소 이벤트 (2026-11-29) ─────────
   명소에 조건(계절, 시간, 요일, 실제 날짜)이 맞을 때 가면 작은 알림이 뜨고 여행 포인트를 준다. per: "season"(계절마다 한 번) | "day"(하루 한 번) | "year".
   카드(#card)는 쓰지 않고 쪽지 알림 상자만 써서, rpg-world 명물 도감, 스탬프 알림과 겹치지 않게 한다(스탬프 알림이 떠 있으면 기다린다). */
const LTD=[
 {id:"sakura",lm:"jaha",season:"spring",per:"season",ico:"🌸",t:"봄 한정, 자하연 꽃비",d:"자하연 둘레 벚꽃이 바람에 흩날린다. 벚꽃은 늘 중간고사 한가운데 핀다는 게 관악의 법칙.",tp:20},
 {id:"azalea",lm:"nakseong",season:"spring",per:"season",ico:"🌺",t:"봄 한정, 낙성대 철쭉동산",d:"낙성대지구 산자락에 2025~2026년 심은 철쭉 6만9700주가 핀다. 쓰레기 더미였던 땅이 꽃동산이 됐다.",tp:20},
 {id:"valley",lm:"valley",season:"summer",h:[10,17],per:"season",ico:"💦",t:"여름 한정, 계곡 물놀이장",d:"관악산공원 계곡 옆에 어린이 물놀이장이 열리는 계절(2024년엔 7/20~8/25 무료). 어른은 계곡물에 발을 담근다.",tp:20},
 {id:"falls",lm:"fall",season:"summer",per:"season",ico:"🌊",t:"여름 한정, 장마 뒤 공대폭포",d:"비가 많이 온 뒤면 공대 근처 물줄기 소리가 커진다. 아는 사람만 아는 피서지.",tp:15},
 {id:"foliage",lm:"garden",season:"autumn",per:"season",ico:"🍁",t:"가을 한정, 단풍 든 식물원",d:"관악산 야외식물원이 붉고 노랗게 물든다. 관악산 남쪽 관악수목원도 2025년 가을, 58년 만에 시민에게 열렸다.",tp:20},
 {id:"lumines",lm:"pungsan",season:"autumn",h:[18,23],per:"season",ico:"✨",t:"가을밤 한정, 버들골 무대",d:"2026년 가을, 개교 80주년 축제 'LUMINES: Prologue'와 연합축제 BLUEPRINT 폐막 공연이 이 잔디를 밝혔다.",tp:20},
 {id:"snowgate",lm:"gate",season:"winter",per:"season",ico:"❄️",t:"겨울 한정, 눈 덮인 정문",d:"은회색 정문 위에 눈이 쌓인다. 1978년 처음 섰을 땐 황토색이었다.",tp:20},
 {id:"snowhill",lm:"enghill",season:"winter",per:"season",ico:"⛄",t:"겨울 한정, 공대 언덕 눈길",d:"눈 오는 날의 공대 언덕은 걸어서 오르는 것만으로 모험이다. 셔틀이 멈추면 다들 펭귄 걸음.",tp:15},
 {id:"kjopen",lm:"kjgarden",h:[8,19],weekday:true,per:"day",ico:"🌿",t:"지금만, 옥상정원 문 열림",d:"평일 낮, 옥상정원이 열렸다. 관정관 5층 9번 문을 지나 잔디 길 걷기.",tp:8},
 {id:"lib3a",lm:"lib",h:[0,5],per:"day",ico:"📚",t:"새벽 한정, 3A열람실의 불빛",d:"새벽에도 꺼지지 않는 본관 3A열람실. 옛 고시생들은 '중도 3열로 가라'고 했다.",tp:10},
 {id:"stars",lm:"obs",h:[21,4],per:"day",ico:"🔭",t:"밤 한정, 천문대의 별",d:"산자락 천문대 위로 별이 뜬다. 캠퍼스 불빛이 적은 쪽이라 별이 잘 보인다.",tp:10},
 {id:"sunrise",lm:"jaun",h:[5,7.5],per:"day",ico:"🌅",t:"새벽 한정, 자운암 해돋이",d:"자운암에서 내려다보는 캠퍼스 위로 해가 뜬다. 부지런한 여행자에게만.",tp:12},
 {id:"lastbus",lm:"admin",h:[22.8,23.3],per:"day",ico:"🚌",t:"밤 한정, 23시 10분 막차",d:"행정관 앞, 학기 중 야간 도서관 셔틀 막차가 떠나는 시각. 다들 뛰어온다.",tp:10},
 {id:"nocheon",lm:"nocheon",h:[18,21],weekend:true,per:"day",ico:"🎭",t:"주말 저녁, 풍산마당 객석",d:"산자락을 깎은 계단식 야외 강당에 노을이 내려앉는다. 주말 저녁엔 누군가 꼭 노래를 부른다.",tp:10},
 {id:"anniv",lm:"gate",real:{m:10,d:15},per:"year",ico:"🎂",t:"10월 15일 한정, 개교기념일",d:"1946년 10월 15일 서울대가 문을 열었다. 2026년은 80번째 생일.",tp:30},
 {id:"chongnight",lm:"chongjang",h:[0,4],per:"day",ico:"🌙",t:"새벽 한정, 총장잔디의 맨홀",d:"새벽 총장잔디 한가운데 납작한 맨홀. 분수대가 될 뻔했던 자리에 이슬이 맺힌다.",tp:10}
];
const inHr=(h,[a,b])=>a<=b?(h>=a&&h<b):(h>=a||h<b);
function ltdOK(e){const h=hour();if(e.season&&realSeason()!==e.season)return false;if(e.h&&!inHr(h,e.h))return false;
  if(e.weekday&&G.wday()>=5)return false;if(e.weekend&&G.wday()<5)return false;
  if(e.real){const d=new Date();if(e.real.m&&d.getMonth()+1!==e.real.m)return false;if(e.real.d&&d.getDate()!==e.real.d)return false;}return true;}
function ltdKey(e){const d=new Date();return e.per==="day"?today()+"@"+G.dayIdx():e.per==="year"?String(d.getFullYear()):d.getFullYear()+"-"+realSeason();}
const ltdGot=e=>!!(S.ltd&&S.ltd[e.id]&&S.ltd[e.id].includes(ltdKey(e)));
let ltdWait=null,ltdT=0;
function ltdStep(now){if(now-ltdT<700)return;ltdT=now;const p=P();if(p.riding||G.SM.on)return;
  if(ltdWait){const st=$("tour-stamp");if((st&&!st.hidden)||!$("card").hidden||PH.on||GEO.on)return;showLtd(ltdWait);ltdWait=null;return;}
  for(const e of LTD){if(!POS[e.lm]||ltdGot(e)||!near(e.lm,6)||!ltdOK(e))continue;
    S.ltd=S.ltd||{};const k=ltdKey(e);(S.ltd[e.id]=S.ltd[e.id]||[]).push(k);S.ltd[e.id]=S.ltd[e.id].slice(-8);
    S.ltdLog=S.ltdLog||{};S.ltdLog[e.id]=(S.ltdLog[e.id]||0)+1;if(e.season){S.ltdSea=S.ltdSea||{};S.ltdSea[e.season]=1;}save();
    tp(e.tp,"한정 명소");snd("bell");dprog("ltd",1);
    const n=Object.keys(S.ltdLog).length;if(n===5)G.badge("tour_ltd5","계절 여행자");if(n===LTD.length)G.badge("tour_ltdall","관악 한정판 수집가");
    if(Object.keys(S.ltdSea||{}).length===4)G.badge("tour_4season","사계절 관악");
    ltdWait=e;break;}}
let ltdHideT=null;
function showLtd(e){let el=$("tour-note");if(!el){el=document.createElement("div");el.id="tour-note";el.className="panel";el.setAttribute("aria-live","polite");document.body.appendChild(el);}
  el.innerHTML=`<small>⏳ 한정 명소, ${E(lmById(e.lm).name)}, +${e.tp}P, 모은 한정 ${Object.keys(S.ltdLog||{}).length}/${LTD.length}</small><span><b>${e.ico} ${E(e.t)}</b><br>${E(e.d)}</span>`;
  el.hidden=false;clearTimeout(noteT);clearTimeout(ltdHideT);ltdHideT=setTimeout(()=>{el.hidden=true;},8000);if(ppOpen)render();}
function ltdNow(){return LTD.filter(e=>POS[e.lm]&&ltdOK(e)&&!ltdGot(e));}

/* ───────── 오늘의 보물 (뜨거워요, 차가워요 탐지기) ───────── */
const LOOT=["잃어버린 학생증","'샤' 열쇠고리","누군가의 USB (기말 과제)","고양이 간식 한 봉지","옛날 축제 팔찌","학식 식권 한 장","손때 묻은 전공 책","관악산 도토리"];
let TR=null;// {x,z,loot,near:[건물 이름],found}
function treasurePlan(){const r=rng(hashS("treasure"+today()));const pool=G.NAMED.filter(b=>b.inCampus&&b.dong&&Math.hypot(b.c[0]-0,b.c[1]-300)<900);
  for(let k=0;k<30;k++){const b=pool[Math.floor(r()*pool.length)];if(!b)break;const ns=[];for(const n of G.NODES){const d=Math.hypot(n[0]-b.c[0],n[1]-b.c[1]);if(d>15&&d<60&&!G.buildingAt(n[0],n[1],1.5))ns.push(n);}
    if(!ns.length)continue;const n=ns[Math.floor(r()*ns.length)];return {x:n[0],z:n[1],loot:LOOT[Math.floor(r()*LOOT.length)],b,found:!!(S.tr&&S.tr[today()])};}
  return null;}
const TRD={on:false,last:null,msg:"",t:0};
function trStep(rdt){if(!TR||TR.found||!TRD.on)return trHud();const p=P();const d=Math.hypot(p.x-TR.x,p.z-TR.z);
  const nowT=performance.now();if(nowT-TRD.t>=1000){TRD.t=nowT;if(TRD.last!==null){const dd=TRD.last-d;TRD.msg=Math.abs(dd)<1.5?(TRD.msg||"…"):dd>0?"🔥 뜨거워요":"❄️ 차가워요";}TRD.last=d;}
  if(d<7&&!P().riding){TR.found=true;S.tr=S.tr||{};S.tr[today()]=TR.loot;const ks=Object.keys(S.tr).sort();while(ks.length>30)delete S.tr[ks.shift()];save();TRD.on=false;
    dprog("treasure",1);tp(40,"보물");confetti();snd("badge");G.toast(`보물 발견! ${TR.loot}`);G.post("관악당봇",`${TR.b.label} 근처에서 '${TR.loot}'을(를) 찾은 사람이 있다`);if(Object.keys(S.tr).length>=3)G.badge("treasure3","보물 사냥꾼");}
  trHud(d);}
function trHud(d){let el=$("tour-tr");if(!TRD.on||!TR||TR.found){if(el)el.hidden=true;return;}if(!el){el=document.createElement("button");el.type="button";el.id="tour-tr";el.className="panel";el.onclick=()=>{TRD.on=false;trHud();};document.body.appendChild(el);}
  const band=d===undefined?"":d<20?"바로 근처!":d<60?"아주 가까움":d<150?"가까움":d<350?"조금 멂":"멂";
  el.hidden=false;el.innerHTML=`<small>🧭 보물 탐지기, ${E(TR.loot)}</small><b>${E(TRD.msg||"걸어 보세요")}</b><small>${band}, 눌러서 끄기</small>`;}
function treasureOn(){if(!TR){G.toast("오늘은 보물이 없어요");return;}if(TR.found){G.toast("오늘 보물은 이미 찾았어요");return;}TRD.on=true;TRD.last=null;TRD.msg="";close();G.toast(`탐지기 켬: ${TR.b.label.replace(/^\d+(-\d+)?동 /,"")}에서 멀지 않은 길가`);}

/* ───────── 여행 수첩 (패널) ───────── */
let ppOpen=false,tab="today",detail=null;
function open(t,id){if(PH.on)photo(false);ppOpen=true;if(t)tab=t;detail=id||null;let el=$("tour-pp");if(!el){el=document.createElement("div");el.id="tour-pp";el.setAttribute("role","dialog");el.setAttribute("aria-label","관악 여행 수첩");document.body.appendChild(el);
  el.addEventListener("click",e=>{if(e.target===el)close();});}
  el.hidden=false;render();snd("open");}
function close(){ppOpen=false;const el=$("tour-pp");if(el){el.hidden=true;el.replaceChildren();}}
const TABS=[["today","오늘"],["stamps","도감"],["routes","코스"],["geo","게서"],["photo","사진"],["seg","기록"],["ach","업적"],["set","계절"]];
function render(){const el=$("tour-pp");if(!ppOpen||!el)return;const n=Object.keys(S.stamps).length,sk=streakNow();
  let body="";
  if(tab==="today")body=tabToday();else if(tab==="stamps")body=detail?tabDetail(detail):tabStamps();else if(tab==="routes")body=tabRoutes();else if(tab==="geo")body=tabGeo();else if(tab==="photo")body=tabPhoto();else if(tab==="seg")body=tabSeg();else if(tab==="ach")body=tabAch();else body=tabSet();
  el.innerHTML=`<div class="pp-box panel"><div class="pp-head"><b>🧭 관악 여행 수첩</b><span class="pp-lv" title="여행자 등급">${(()=>{const v=lvBar();return `Lv${v.lv} ${E(v.name)}<i style="--w:${v.pct}%"></i>`;})()}</span><span class="pp-chips"><span title="모은 명소">📮 ${n}/${LM.length}</span><span title="연속 여행일">🔥 ${sk}일</span></span><button type="button" class="pp-x" aria-label="닫기">✕</button></div>
   <div class="pp-tabs" role="tablist">${TABS.map(([k,l])=>`<button type="button" role="tab" data-tab="${k}" class="${tab===k?"on":""}" aria-selected="${tab===k}">${l}</button>`).join("")}</div><div class="pp-body">${body}</div></div>`;
  el.querySelector(".pp-x").onclick=close;el.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;detail=null;render();});
  el.querySelectorAll("[data-lm]").forEach(b=>b.onclick=()=>{tab="stamps";detail=b.dataset.lm;render();});
  el.querySelectorAll("[data-walk]").forEach(b=>b.onclick=()=>{const q=POS[b.dataset.walk];if(!q)return;close();walkHere(q);G.toast(`${lmById(b.dataset.walk).name}(으)로 걸어가요. 방향키를 누르면 멈춰요`);});
  el.querySelectorAll("[data-route]").forEach(b=>b.onclick=()=>{startRoute(b.dataset.route);render();});
  el.querySelectorAll("[data-quiz]").forEach(b=>b.onclick=()=>answer(b.dataset.quiz,b.dataset.v==="1"));
  el.querySelectorAll("[data-season]").forEach(b=>b.onclick=()=>{setSeason(b.dataset.season);render();});
  el.querySelectorAll("[data-segwalk]").forEach(b=>b.onclick=()=>{const s=SEGS.find(x=>x.id===b.dataset.segwalk);const q=POS[s.from];close();walkHere(q);G.toast(`출발선(${lmById(s.from).name})으로 가요. 원 밖으로 나가는 순간 시작!`);});
  const on=(id,fn)=>{const b=$(id);if(b)b.onclick=fn;};
  on("pp-geo-d",()=>geo(true));on("pp-geo-p",()=>geo(false));on("pp-photo",()=>photo(true));on("pp-back",()=>{detail=null;render();});
  on("pp-tr",treasureOn);on("pp-stoproute",()=>{startRoute(null);render();});
  el.querySelectorAll("[data-alb]").forEach(b=>b.onclick=()=>{const a=S.album[+b.dataset.alb];if(!a)return;G.cardOpen("사진첩",a.gt||a.date,`<figure><img src="${a.url}" alt="${E(a.cap)}"><figcaption>${E(a.cap)}</figcaption></figure>`);G.act("내려받기",()=>{const l=document.createElement("a");l.href=a.url;l.download="gwanak.jpg";document.body.appendChild(l);l.click();l.remove();},true);G.act("닫기",G.closeCard);close();});}
function tabToday(){const st=dstate();const L=lmById(DAILY.lm);const q=POS[DAILY.lm];const gb=S.geo.best[today()];
  const ms=DAILY.list.map(m=>{const v=Math.min(st.p[m.k]||0,m.n);return `<li class="${v>=m.n?"ok":""}"><span>${v>=m.n?"✅":"⬜"} ${E(m.t)}</span><small>${v}/${m.n}</small></li>`;}).join("");
  const nx=nextStop();
  return `<section><h3>오늘의 관악 <small>${E(today())}, 매일 바뀜</small></h3><ul class="pp-ms">${ms}</ul><p class="note">${st.done?`오늘 완료! 연속 ${streakNow()}일째 여행 중이에요.`:"셋 다 하면 연속 기록이 하루 늘어요. 하루 건너뛰면 다시 1일부터."}</p></section>
  ${L?`<section class="pp-today"><h3>오늘의 명소</h3><button type="button" class="pp-card big" data-lm="${L.id}" style="--c:${CATC[L.cat]}">${thumb(L)}<span><small>${E(L.cat)}, ${RARE[L.rare]}</small><b>${E(L.name)}</b><span>${E(L.d)}</span></span></button><div class="acts"><button type="button" data-walk="${L.id}" class="pri">${E(walkingText(L.id))}</button></div></section>`:""}
  ${TR?`<section><h3>오늘의 보물</h3><p>${TR.found?`찾았어요! <b>${E(TR.loot)}</b>`:`캠퍼스 길가 어딘가에 <b>${E(TR.loot)}</b>이(가) 떨어져 있어요. 힌트: ${E(TR.b.dong.split("-")[0].length>=3?TR.b.dong[0]+"00번대":"두 자리 번호")} 동 근처. 탐지기를 켜고 걸으면 뜨거워요, 차가워요로 알려 줘요.`}</p>${TR.found?"":`<div class="acts"><button type="button" id="pp-tr" class="pri">${TRD.on?"탐지 중":"탐지기 켜기"}</button></div>`}</section>`:""}
  <section><h3>오늘의 게서</h3><p>${gb?`오늘 기록 ${gb.s.toLocaleString()}점 ${gb.e}`:"매일 같은 다섯 문제. 캠퍼스 풍경을 보고 지도에서 위치를 맞혀요."}</p><div class="acts"><button type="button" id="pp-geo-d" class="pri">${gb?"다시 도전":"오늘의 문제 풀기"}</button><button type="button" id="pp-photo">📷 사진 모드 (P)</button></div></section>
  ${(()=>{const L2=ltdNow().map(e=>({e,d:distTo(e.lm)})).sort((a,b)=>a.d-b.d).slice(0,4);return L2.length?`<section><h3>지금만 열린 한정 명소 <small>계절, 시간 한정, ${Object.keys(S.ltdLog||{}).length}/${LTD.length}</small></h3><ul class="pp-ms">${L2.map(x=>`<li><span>${x.e.ico} ${E(x.e.t)}</span><small><button type="button" data-walk="${x.e.lm}">${E(lmById(x.e.lm).name)}, ${walkingText(x.e.lm,true)}</button></small></li>`).join("")}</ul></section>`:"";})()}
  ${nx?`<section><h3>진행 중인 코스</h3><p>${E(activeRoute.name)}, 다음 <b>${E(nx.name)}</b> (${Math.round(distTo(nx.id))}m). 노란 화살표와 빛기둥을 따라가세요.</p></section>`:""}
  ${S.first?`<p class="note">명소 근처에 가면 빛기둥이 보이고, 가까이 가면 스탬프가 자동으로 찍혀요. 진행은 이 브라우저에 저장돼 다음 판에도 이어집니다. 단축키: J 수첩, P 사진.</p>`:""}`;}
function thumb(L){const st=S.stamps[L.id],ph=photoFor(L);if(st&&st.img)return `<img src="${st.img}" alt="">`;if(st&&ph)return `<img src="${E(ph.file)}" alt="">`;return `<i class="pp-q">${st?"📮":"?"}</i>`;}
function tabStamps(){const cats=[...new Set(LM.map(l=>l.cat))];const n=Object.keys(S.stamps).length;
  return `<p class="note">모은 명소 ${n}/${LM.length}. 카드 그림은 내가 도착한 순간의 화면이에요. 아직 못 간 곳은 물음표.</p>`+cats.map(c=>`<h3 style="color:${CATC[c]}">${E(c)}</h3><div class="pp-grid">${LM.filter(l=>l.cat===c).map(L=>{const st=S.stamps[L.id];return `<button type="button" class="pp-card ${st?"got":""}" data-lm="${L.id}" style="--c:${CATC[L.cat]}">${thumb(L)}<span><b>${st?E(L.name):"???"}</b><small>${RARE[L.rare]}${st?"":", "+straightText(L.id)}${L.q&&st&&S.quiz[L.id]===undefined?", 퀴즈":""}</small></span></button>`;}).join("")}</div>`).join("");}
function tabDetail(id){const L=lmById(id),st=S.stamps[id],ph=photoFor(L);const qa=S.quiz[id];
  const quiz=L.q?(st?(qa===undefined?`<div class="pp-quiz"><b>OX 퀴즈</b><p>${E(L.q[0])}</p><div class="acts"><button type="button" data-quiz="${id}" data-v="1">⭕ 맞다</button><button type="button" data-quiz="${id}" data-v="0">❌ 아니다</button></div></div>`:`<div class="pp-quiz ${qa?"ok":"no"}"><b>${qa?"정답!":"아쉬워요"}</b> ${E(L.q[0])} → ${L.q[1]?"⭕":"❌"}<p class="note">${E(L.q[2])}</p></div>`):`<p class="note">스탬프를 찍으면 OX 퀴즈가 열려요.</p>`):"";
  return `<button type="button" id="pp-back" class="pp-back">‹ 도감</button><div class="pp-det" style="--c:${CATC[L.cat]}">
   ${st&&st.img?`<figure><img src="${st.img}" alt="${E(L.name)}에 도착한 순간"><figcaption>내가 도착한 순간, ${E(st.date)}${st.season?", "+E(SEASONS[st.season].split(", ")[0]):""}</figcaption></figure>`:""}
   ${ph&&st?`<figure><img src="${E(ph.file)}" alt="${E(ph.alt)}"><figcaption>${E(ph.title)}, ${E(ph.artist)}, ${E(ph.lic)}, 위키미디어 공용</figcaption></figure>`:""}
   <small>${E(L.cat)}, ${RARE[L.rare]}</small><h3>${st?E(L.name):"??? (아직 못 가 본 곳)"}</h3><p>${st?E(L.d):"가까이 가면 정체가 드러나요. 빛기둥을 찾아보세요."}</p>${quiz}
   <div class="acts"><button type="button" data-walk="${id}" class="pri">${E(walkingText(id))}</button></div>
   <p class="note">${ROUTES.filter(r=>r.stops.includes(id)).map(r=>"코스: "+E(r.name)).join(", ")}</p></div>`;}
function answer(id,v){const L=lmById(id);if(!L||!L.q||S.quiz[id]!==undefined)return;const ok=v===L.q[1];S.quiz[id]=ok;save();
  if(ok){dprog("quiz",1);tp(15,"퀴즈");snd("good");const p=P();p.rep=(p.rep||0)+1;G.toast("정답! 인맥 +1");if(Object.values(S.quiz).filter(Boolean).length>=8)G.badge("quiz8","관악 상식왕");}else{snd("bad");G.toast("아쉬워요. 해설을 읽어 보세요");}
  render();}
function tabRoutes(){return `<p class="note">스탬프 랠리 코스. 코스를 고르면 다음 명소로 노란 화살표가 안내해요. 순서는 자유.</p>`+ROUTES.map(R=>{const k=routeProg(R),done=S.routes[R.id]&&S.routes[R.id].done,act=activeRoute&&activeRoute.id===R.id;
  return `<div class="pp-route ${done?"done":""}"><div class="row"><b>${done?"🏅 ":""}${E(R.name)}</b><small>${k}/${R.stops.length}</small></div><div class="note">${E(R.sub)}, 완주 배지 '${E(R.badge)}'</div><div class="bar"><i style="width:${100*k/R.stops.length}%"></i></div>
   <div class="pp-stops">${R.stops.map(s=>{const L=lmById(s);return `<button type="button" data-lm="${s}" class="${S.stamps[s]?"got":""}">${S.stamps[s]?"📮":"○"} ${S.stamps[s]?E(L.name):"???"}</button>`;}).join("")}</div>
   <div class="acts">${act?`<button type="button" id="pp-stoproute">안내 멈추기</button>`:`<button type="button" data-route="${R.id}" ${k===R.stops.length?"disabled":""} class="${k<R.stops.length?"pri":""}">${k===R.stops.length?"완주함":"이 코스로 안내"}</button>`}</div></div>`;}).join("");}
function tabGeo(){const b=Object.entries(S.geo.best).sort().reverse().slice(0,7);
  return `<section><h3>관악 게서</h3><p>캠퍼스 어딘가에서 본 풍경을 보고 지도에서 위치를 찍어요. 가까울수록 높은 점수(문제당 5,000점). 둘러보기 3번까지.</p><div class="acts"><button type="button" id="pp-geo-d" class="pri">오늘의 문제</button><button type="button" id="pp-geo-p">연습 (무작위)</button></div></section>
  <section><h3>지난 기록</h3>${b.length?`<ul class="pp-ms">${b.map(([d,v])=>`<li><span>${E(d)} ${v.e}</span><small>${v.s.toLocaleString()}점</small></li>`).join("")}</ul>`:`<p class="note">아직 기록이 없어요.</p>`}<p class="note">최고 ${(S.geo.top||0).toLocaleString()}점, ${S.geo.plays||0}판</p></section>`;}
function tabPhoto(){const n=Object.keys(S.snap).length;return `<section><h3>사진 모드 <small>P</small></h3><p>화면의 정보창을 숨기고 엽서처럼 찍어요. 드래그로 각도, 휠, 핀치로 거리.</p><div class="acts"><button type="button" id="pp-photo" class="pri">📷 사진 모드 켜기</button></div></section>
  <section><h3>사진 미션 ${n}/${SNAPS.length}</h3><ul class="pp-ms">${SNAPS.map(m=>`<li class="${S.snap[m.id]?"ok":""}"><span>${S.snap[m.id]?"📸":"⬜"} ${E(m.name)}</span><small>${E(m.hint)}</small></li>`).join("")}</ul></section>
  <section><h3>사진첩 <small>최근 12장</small></h3>${S.album.length?`<div class="pp-alb">${S.album.map((a,i)=>`<button type="button" data-alb="${i}"><img src="${a.url}" alt="${E(a.cap)}"><small>${E(a.cap)}</small></button>`).join("")}</div>`:`<p class="note">아직 사진이 없어요.</p>`}</section>`;}
function tabSeg(){return `<p class="note">출발 명소의 원 밖으로 나가면 기록이 시작되고, 도착 명소에 닿으면 끝나요. 최고 기록은 반투명 고스트로 같이 달려요. 셔틀을 타면 무효.</p>`+SEGS.map(s=>{const b=S.seg[s.id],md=b?medal(s,b.t):null;
  return `<div class="pp-route"><div class="row"><b>${E(s.name)}</b><small>${b?`${md?md[1]+" ":""}${b.t.toFixed(1)}초`:"기록 없음"}</small></div><div class="note">${b?`${E(b.date)}, ${b.n||1}번 완주`:"첫 기록에 도전!"}</div><div class="acts"><button type="button" data-segwalk="${s.id}">출발선으로 걷기, ${Math.round(distTo(s.from))}m</button></div></div>`;}).join("");}
function achList(){const st=Object.keys(S.stamps).length,q=Object.values(S.quiz).filter(Boolean).length,sn=Object.keys(S.snap).length,lo=(S.lore||[]).length,rt=Object.values(S.routes).filter(r=>r.done).length;
  const gold=SEGS.filter(s=>S.seg[s.id]&&medal(s,S.seg[s.id].t)&&medal(s,S.seg[s.id].t)[0]==="금").length;
  return [
   ["첫 스탬프","명소 1곳",st,1],["명소 10곳","명소 10곳 스탬프",st,10],["관악 명소 완전 정복","명소 전부",st,LM.length],
   ["숨은 명소 사냥꾼","★★★ 명소 전부",LM.filter(l=>l.rare===3&&S.stamps[l.id]).length,LM.filter(l=>l.rare===3).length],
   ["관악 상식왕","OX 퀴즈 8개 정답",q,8],["코스 완주","코스 하나 완주",rt,1],["스탬프 랠리 마스터","코스 전부 완주",rt,ROUTES.length],
   ["관악 게서 고수","게서 20,000점",S.geo.top||0,20000],["찍사","사진 미션 6개",sn,6],["관악 사진작가","사진 미션 전부",sn,SNAPS.length],
   ["관악 잡학 박사","쪽지 잡학 전부",lo,TRIVIA.length],["번개 여행자","깜짝 미션 5번",S.flash||0,5],["보물 사냥꾼","보물 3번",Object.keys(S.tr||{}).length,3],
   ["금메달리스트","구간 금메달 2개",gold,2],["7일 연속 여행","연속 기록 7일",S.streak.n||0,7],
   ["계절 여행자","한정 명소 이벤트 5종",Object.keys(S.ltdLog||{}).length,5],["사계절 관악","봄, 여름, 가을, 겨울 한정 이벤트",Object.keys(S.ltdSea||{}).length,4],
   ["관악 한정판 수집가","한정 명소 이벤트 전부",Object.keys(S.ltdLog||{}).length,LTD.length],
   ["올빼미 여행자","밤(21~5시)에 스탬프 5개",Object.values(S.stamps).filter(x=>x.t!=null&&(x.t>=1260||x.t<300)).length,5],
   ["새벽 산책가","새벽(5~7시)에 스탬프 3개",Object.values(S.stamps).filter(x=>x.t!=null&&x.t>=300&&x.t<420).length,3],
   ["사계절 스탬프","네 계절에 각각 스탬프 찍기",new Set(Object.values(S.stamps).map(x=>x.season).filter(Boolean)).size,4],
   ["관악 잡학 사전","쪽지 잡학 40장",lo,40],["필름 열 통","사진 미션 15개",sn,15],
   ["구간 기록 그랜드슬램","구간 전부 완주",SEGS.filter(s=>S.seg[s.id]).length,SEGS.length],["관악산 사람","관악산 자락 명소 5곳(역, 계곡, 둘레길, 식물원, 자운암)",["station","valley","dulle","garden","jaun"].filter(i=>S.stamps[i]).length,5]];}
function tabAch(){const v=lvBar();const L=achList();const done=L.filter(a=>a[2]>=a[3]).length;
  return `<section><h3>여행자 등급 <small>Lv ${v.lv}</small></h3><p><b>${E(v.name)}</b>, 여행 포인트 ${(S.tp||0).toLocaleString()}P${v.next?`, 다음 등급까지 ${v.next}P`:", 최고 등급!"}</p><div class="bar"><i style="width:${v.pct}%"></i></div>
   <p class="note">${TITLES.map((t,i)=>`${i<v.lv?"✅":"⬜"} ${E(t[1])} (${t[0]}P)`).join(", ")}</p></section>
   <section><h3>업적 ${done}/${L.length}</h3><ul class="pp-ms">${L.map(a=>`<li class="${a[2]>=a[3]?"ok":""}"><span>${a[2]>=a[3]?"🏆":"🔒"} ${E(a[0])}</span><small>${E(a[1])}, ${Math.min(a[2],a[3]).toLocaleString()}/${a[3].toLocaleString()}</small></li>`).join("")}</ul></section>
   <section><h3>관악 잡학 사전 ${(S.lore||[]).length}/${TRIVIA.length}</h3><p class="note">길에 떨어진 하얀 쪽지를 주우면 채워져요. 쪽지는 매일 새로 떨어져요.</p><ul class="pp-ms">${TRIVIA.map((t,i)=>`<li>${(S.lore||[]).includes(i)?E(t):"📜 ???"}</li>`).join("")}</ul></section>`;}
function tabSet(){const s=S.season;return `<section><h3>계절</h3><p>같은 캠퍼스를 다른 계절로 여행해요. 땅 색, 지붕, 날리는 꽃잎, 낙엽, 눈이 바뀝니다.</p><div class="pp-seasons">${Object.entries(SEASONS).map(([k,l])=>`<button type="button" data-season="${k}" class="${s===k?"on":""}">${E(l)}</button>`).join("")}</div><p class="note">지금: ${E(SEASONS[seasonNow()])}</p></section>
  <section><h3>저장</h3><p class="note">여행 기록은 이 브라우저에만 저장돼요. 스탬프 ${Object.keys(S.stamps).length}개, 사진 ${S.album.length}장.</p></section>`;}

/* ───────── 화면 버튼과 스타일 ───────── */
function injectUI(){if(!$("tour-style")){const st=document.createElement("style");st.id="tour-style";st.textContent=CSS;document.head.appendChild(st);}
  const tryAdd=()=>{const btns=document.querySelector("#hud .btns");if(btns&&!$("tour-btn")){const b=document.createElement("button");b.type="button";b.id="tour-btn";b.innerHTML="🧭 여행";b.title="관악 여행 수첩 (J)";b.onclick=()=>open();btns.appendChild(b);
      const c=document.createElement("button");c.type="button";c.id="tour-cam";c.innerHTML="📷";c.title="사진 모드 (P)";c.setAttribute("aria-label","사진 모드");c.onclick=()=>photo(true);btns.appendChild(c);}
    const q=document.querySelector("#hud .ui-quick");if(q&&!$("tour-qbtn")){const b=document.createElement("button");b.type="button";b.id="tour-qbtn";b.className="ui-ico";b.innerHTML="🧭 여행";b.setAttribute("aria-label","여행 수첩");b.onclick=()=>open();q.appendChild(b);
      const c=document.createElement("button");c.type="button";c.id="tour-qcam";c.className="ui-ico";c.innerHTML="📷";c.setAttribute("aria-label","사진 모드");c.onclick=()=>photo(true);q.appendChild(c);}
    return $("tour-btn")&&$("tour-qbtn");};
  // ui.js가 휴대폰용 빠른 버튼 줄을 나중에 만들 수 있어 잠시 계속 살핀다
  if(!tryAdd()){const iv=setInterval(()=>{if(tryAdd())clearInterval(iv);},300);setTimeout(()=>clearInterval(iv),30000);}}
const CSS=`
#tour-btn,#tour-qbtn{border-color:#5ec2b0aa}
#tour-stamp{position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top,0px));z-index:6;display:flex;gap:12px;align-items:center;max-width:min(460px,calc(100% - 24px));padding:10px 14px 10px 10px;text-align:left;background:#1b2733f2;border:1px solid var(--ink,#f0b33a);border-radius:14px;color:#f3ecd9;cursor:pointer;font:inherit}
#tour-stamp.in .ts-seal{animation:tsin .55s cubic-bezier(.2,1.6,.4,1)}
@keyframes tsin{0%{transform:scale(2.4) rotate(-30deg);opacity:0}60%{opacity:1}100%{transform:scale(1) rotate(-12deg)}}
.ts-seal{flex:none;width:78px;height:78px;border-radius:50%;border:3px double var(--ink);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;transform:rotate(-12deg);text-align:center;line-height:1.1;padding:4px}
.ts-seal b{font-family:var(--display);font-weight:400;font-size:14px;word-break:keep-all}.ts-seal i{font-style:normal;font-size:10px}.ts-seal em{font-style:normal;font-size:9px;opacity:.8}
.ts-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;font-size:12.5px;line-height:1.45}.ts-txt b{font-family:var(--display);font-weight:400;font-size:18px;color:var(--ink)}.ts-txt small{color:var(--muted)}.ts-note{color:var(--amber)!important}.ts-txt u{text-decoration:none;color:var(--teal);font-size:12px}
@media (prefers-reduced-motion:reduce){#tour-stamp.in .ts-seal{animation:none}}
#tour-pp{position:fixed;inset:0;z-index:8;background:#0b131bb0;display:grid;place-items:center;padding:max(12px,env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) max(12px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px))}
.pp-box{width:min(720px,100%);max-height:min(88vh,900px);display:flex;flex-direction:column;overflow:hidden;background:#1b2733f7}
.pp-head,.pp-tabs{flex:none}.pp-head{display:flex;align-items:center;gap:10px;padding:10px 12px 6px}.pp-head>b{font-family:var(--display);font-weight:400;font-size:21px;color:var(--amber);flex:1}
.pp-chips{display:flex;gap:6px;font-size:12.5px}.pp-chips span{background:#ffffff14;border-radius:999px;padding:2px 9px}
.pp-x{font-size:15px;min-width:36px}
.pp-tabs{display:flex;gap:4px;padding:0 12px 8px;overflow-x:auto;scrollbar-width:none}.pp-tabs button{flex:none;font-size:13px;padding:5px 11px;border-radius:999px}
.pp-body{overflow:auto;padding:0 14px 14px;font-size:13.5px;line-height:1.55}
.pp-body h3{font-family:var(--display);font-weight:400;font-size:17px;margin:12px 0 6px;color:var(--amber)}.pp-body h3 small{font-family:var(--body);font-size:11px;color:var(--muted);margin-left:6px}
.pp-body section{border-top:1px dashed var(--line);padding-top:2px}.pp-body section:first-child{border-top:0}
.pp-body .acts{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.pp-body .acts button,.pp-body .acts .btn{font-size:13px;padding:6px 11px}
.pp-ms{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}.pp-ms li{display:flex;justify-content:space-between;gap:10px;background:#ffffff0b;border-radius:8px;padding:6px 9px}.pp-ms li small{color:var(--muted);text-align:right}.pp-ms li.ok{background:#5ec2b022}
.pp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
.pp-card{display:flex;flex-direction:column;align-items:stretch;gap:0;padding:0;overflow:hidden;border-radius:10px;border:1px solid #ffffff22;background:#ffffff08;text-align:left;font:inherit;color:inherit;cursor:pointer}
.pp-card img,.pp-card .pp-q{width:100%;aspect-ratio:16/10;object-fit:cover;display:block;background:#0f1820}
.pp-card .pp-q{display:grid;place-items:center;font-style:normal;font-family:var(--display);font-size:30px;color:#ffffff40}
.pp-card>span{display:flex;flex-direction:column;padding:5px 8px 7px;border-top:3px solid var(--c)}.pp-card b{font-weight:600;font-size:13px}.pp-card small{color:var(--muted);font-size:11px}
.pp-card.got{border-color:var(--c)}
.pp-card.big{flex-direction:row;width:100%}.pp-card.big img,.pp-card.big .pp-q{width:40%;aspect-ratio:auto;min-height:110px}.pp-card.big>span{border-top:0;border-left:3px solid var(--c);flex:1;gap:2px}.pp-card.big b{font-family:var(--display);font-weight:400;font-size:19px}
.pp-back{margin-top:4px}
.pp-det figure{margin:8px 0}.pp-det img{width:100%;max-height:280px;object-fit:cover;border-radius:10px;display:block}.pp-det figcaption{font-size:10.5px;color:var(--muted);margin-top:3px}.pp-det h3{font-size:22px;color:var(--c);margin:2px 0 4px}.pp-det>small{color:var(--muted)}
.pp-quiz{background:#ffffff0d;border-radius:10px;padding:8px 10px;margin:8px 0}.pp-quiz.ok{background:#5ec2b022}.pp-quiz.no{background:#e9776b22}.pp-quiz p{margin:4px 0}
.pp-route{background:#ffffff08;border-radius:10px;padding:8px 10px;margin:8px 0}.pp-route.done{background:#f0b33a18}.pp-route .bar{margin:6px 0}.pp-route .bar>i{background:var(--amber)}
.pp-stops{display:flex;flex-wrap:wrap;gap:4px}.pp-stops button{font-size:12px;padding:3px 8px}.pp-stops button.got{color:var(--amber);border-color:#f0b33a66}
.pp-alb{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.pp-alb button{padding:0;overflow:hidden;border-radius:8px;display:flex;flex-direction:column;text-align:left}.pp-alb img{width:100%;display:block}.pp-alb small{padding:3px 6px;font-size:11px;color:var(--muted)}
.pp-seasons{display:flex;flex-wrap:wrap;gap:6px}.pp-seasons button{font-size:13px;padding:7px 12px}
.btn{display:inline-block;font-size:12px;color:var(--ink);background:#ffffff12;border:1px solid var(--line);border-radius:6px;padding:4px 8px;text-decoration:none}
#tour-seg{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(66px + env(safe-area-inset-bottom,0px));z-index:4;padding:8px 14px;display:flex;flex-direction:column;align-items:center;min-width:130px;font-variant-numeric:tabular-nums}
#tour-tr{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(66px + env(safe-area-inset-bottom,0px));z-index:4;padding:6px 14px;display:flex;flex-direction:column;align-items:center;font:inherit;color:var(--ink)}#tour-tr b{font-family:var(--display);font-weight:400;font-size:22px}#tour-tr small{color:var(--muted);font-size:11px}
body:has(#tour-seg:not([hidden])) #tour-tr{bottom:calc(150px + env(safe-area-inset-bottom,0px))}
html body #tour-seg.seg-dodge-l{left:var(--seg-x)!important;transform:translateX(-100%)!important}html body #tour-seg.seg-dodge-u{bottom:var(--seg-b)!important}
.pp-lv{display:flex;flex-direction:column;font-size:12px;color:var(--teal);min-width:110px}.pp-lv i{display:block;height:4px;border-radius:2px;margin-top:2px;background:linear-gradient(90deg,var(--teal) var(--w),#ffffff22 var(--w))}
#tour-flash{position:fixed;left:50%;transform:translateX(-50%);top:calc(62px + env(safe-area-inset-top,0px));z-index:5;padding:3px 9px;border-radius:999px;max-width:calc(100vw - 32px);font-size:11px;line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--muted);pointer-events:none;font-variant-numeric:tabular-nums}
#tour-flash[hidden],body.ui-clean #tour-flash{display:none!important}
.tour-conf{position:fixed;inset:0;pointer-events:none;z-index:9;overflow:hidden}.tour-conf i{position:absolute;top:-12px;width:8px;height:12px;border-radius:2px;animation:tconf 1.8s ease-in forwards}
@keyframes tconf{to{transform:translate(var(--dx),105vh) rotate(540deg);opacity:.7}}
@media (prefers-reduced-motion:reduce){.tour-conf{display:none}}
#tour-note{position:fixed;left:max(10px,env(safe-area-inset-left,0px));bottom:calc(210px + env(safe-area-inset-bottom,0px));z-index:5;max-width:min(340px,calc(100% - 20px));padding:8px 12px;display:flex;flex-direction:column;gap:2px;font-size:13px;line-height:1.5;border-color:#fffaf088}#tour-note small{color:var(--muted);font-size:11px}
@media (max-width:760px){#tour-note{bottom:auto;top:calc(150px + env(safe-area-inset-top,0px))}}
#tour-seg b{font-family:var(--display);font-weight:400;font-size:30px;line-height:1.05}#tour-seg small{color:var(--muted);font-size:11px}#tour-seg .ahead{color:var(--teal);font-weight:600}#tour-seg .behind{color:var(--rose);font-weight:600}
body.tour-photo>*:not(#c):not(#tour-photo):not(#toasts):not(#tp-res):not(script):not(style){visibility:hidden!important}
#tour-photo{position:fixed;inset:0;z-index:7;pointer-events:none}
.tp-vf{position:absolute;inset:max(18px,env(safe-area-inset-top,0px)) max(18px,env(safe-area-inset-right,0px)) calc(76px + env(safe-area-inset-bottom,0px)) max(18px,env(safe-area-inset-left,0px))}
.tp-vf i{position:absolute;width:34px;height:34px;border:3px solid #fffaf0d0}.tp-vf i:nth-child(1){left:0;top:0;border-right:0;border-bottom:0}.tp-vf i:nth-child(2){right:0;top:0;border-left:0;border-bottom:0}.tp-vf i:nth-child(3){left:0;bottom:0;border-right:0;border-top:0}.tp-vf i:nth-child(4){right:0;bottom:0;border-left:0;border-top:0}
.tp-grid{position:absolute;inset:0;background:linear-gradient(90deg,transparent calc(33.3% - .5px),#ffffff38 calc(33.3% - .5px),#ffffff38 calc(33.3% + .5px),transparent calc(33.3% + .5px),transparent calc(66.6% - .5px),#ffffff38 calc(66.6% - .5px),#ffffff38 calc(66.6% + .5px),transparent calc(66.6% + .5px)),linear-gradient(180deg,transparent calc(33.3% - .5px),#ffffff38 calc(33.3% - .5px),#ffffff38 calc(33.3% + .5px),transparent calc(33.3% + .5px),transparent calc(66.6% - .5px),#ffffff38 calc(66.6% - .5px),#ffffff38 calc(66.6% + .5px),transparent calc(66.6% + .5px))}
.tp-top{position:absolute;top:calc(26px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);padding:5px 12px;font-size:12.5px;white-space:nowrap;max-width:calc(100% - 80px);overflow:hidden;text-overflow:ellipsis}
.tp-bar{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom,0px));display:flex;gap:6px;padding:8px;pointer-events:auto;flex-wrap:wrap;justify-content:center;width:max-content;max-width:calc(100% - 24px)}
.tp-bar button{font-size:13px;padding:7px 11px}#tp-shot{font-size:15px;padding:7px 18px}
.tp-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}.tp-flash.go{animation:tpf .35s ease-out}@keyframes tpf{0%{opacity:.85}100%{opacity:0}}
#tp-res{position:fixed;z-index:9;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100% - 24px));padding:10px;display:flex;flex-direction:column;gap:8px}
#tp-res img{width:100%;border-radius:8px;display:block}#tp-res .acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}#tp-res .acts>*{font-size:13px;padding:6px 12px}.tp-rmsg b{color:var(--amber);font-weight:600}
#tour-geo{position:fixed;inset:0;z-index:8;background:#0b131bd0;display:grid;place-items:center;padding:max(10px,env(safe-area-inset-top,0px)) max(10px,env(safe-area-inset-right,0px)) max(10px,env(safe-area-inset-bottom,0px)) max(10px,env(safe-area-inset-left,0px))}
.tg-box{width:min(1100px,100%);max-height:100%;display:flex;flex-direction:column;gap:8px;padding:10px;overflow:auto;background:#1b2733f7}
.tg-head{display:flex;gap:10px;align-items:center}.tg-head b{font-family:var(--display);font-weight:400;font-size:20px;color:var(--amber);flex:1}.tg-head span{font-variant-numeric:tabular-nums;font-size:13px}
.tg-main{display:grid;grid-template-columns:1.6fr 1fr;gap:8px;min-height:0}
.tg-shot{position:relative}.tg-shot img{width:100%;aspect-ratio:88/52;object-fit:cover;border-radius:8px;display:block;background:#0f1820}
.tg-turn{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);display:flex;gap:6px;align-items:center;background:#1b2733cc;border-radius:999px;padding:3px 6px;font-size:12px}
.tg-mapw{position:relative}#tg-map{width:100%;height:100%;min-height:300px;aspect-ratio:44/52;border-radius:8px;display:block;touch-action:none;cursor:crosshair;background:#24352b}
.tg-mz{position:absolute;right:6px;top:6px;display:flex;flex-direction:column;gap:4px}
.tg-foot{display:flex;gap:8px;align-items:center;justify-content:flex-end}.tg-foot #tg-msg{flex:1;font-size:13.5px;color:var(--ink)}.tg-foot #tg-msg .note{font-size:12px}.tg-foot button{font-size:14px;padding:8px 16px}
.tg-end{max-width:520px}.tg-score{text-align:center}.tg-score b{font-family:var(--display);font-weight:400;font-size:52px;color:var(--amber)}.tg-score span{color:var(--muted)}.tg-emo{text-align:center;font-size:30px;letter-spacing:4px}
.tg-list{margin:0;padding-left:20px;font-size:13px}.tg-share{background:#0f1820;border-radius:8px;padding:8px 10px;font-size:13px;white-space:pre-wrap;user-select:all}.tg-end .acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
@media (max-width:760px){.pp-head>b{font-size:18px}.tg-main{grid-template-columns:1fr}#tg-map{aspect-ratio:auto;height:42vh;min-height:220px}.tg-shot img{aspect-ratio:16/10}#tour-seg{bottom:calc(150px + env(safe-area-inset-bottom,0px))}
 .pp-card.big{flex-direction:column}.pp-card.big img,.pp-card.big .pp-q{width:100%;min-height:0;aspect-ratio:16/9}.pp-card.big>span{border-left:0;border-top:3px solid var(--c)}.tp-bar button{padding:7px 9px}#tour-stamp{width:calc(100% - 24px);top:auto;bottom:calc(150px + env(safe-area-inset-bottom,0px))}}
`;

/* ───────── 훅 연결 (npc-mind.js와 같은 방식으로 window.RPG를 감싼다) ───────── */
let lastPhotoTxt=0,lastStampChk=0;
const MINE={
  init(g){G=g;try{load();for(const L of LM){const q=resolve(L);if(q)POS[L.id]=q;}
      DAILY=dailyDef();dstate();TR=treasurePlan();buildBeacons();buildNotes();injectUI();applySeason();
      if(S.active)startRoute(S.active);
      else if(S.first&&!Object.keys(S.routes).length)setTimeout(()=>{if(!activeRoute){startRoute("first");}},2500);
      setTimeout(()=>{if(S.first){G.toast("🧭 관악 여행 수첩이 생겼어요 (J)");}},4000);
      window.addEventListener("beforeunload",save);
    }catch(e){console.warn("tour init",e);}},
  frame(rdt,dt){if(!G||document.hidden)return;const now=performance.now(),p=P();
    // 스탬프: 걸어서 다가가면 찍힌다 (셔틀 안에서는 안 됨)
    if(now-lastStampChk>140){lastStampChk=now;
      if(!p.riding&&!G.SM.on)for(const L of LM){if(S.stamps[L.id]||!POS[L.id])continue;if(near(L.id)){stampNow(L.id);if(S.first){S.first=false;save();}break;}}
      if(DAILY&&isTodayLM(DAILY.lm)&&S.stamps[DAILY.lm]){const st=dstate();if(!(st.p.todaylm>0)&&near(DAILY.lm))dprog("todaylm",1);}
      if(DAILY&&DAILY.date!==today()){DAILY=dailyDef();}
    }
    segStep(rdt);trStep(rdt);flashStep();noteStep(now);ltdStep(now);beaconStep(now);particleStep(rdt,now);
    if(PH.on&&now-lastPhotoTxt>500){lastPhotoTxt=now;tpWhere();}},
  hint(h){if(!G||h)return undefined;const p=P();if(p.inside||p.riding)return undefined;
    if(SEG.run)return undefined;
    for(const s of SEGS){if(SEG.arm===s)return `⏱ 구간 출발선: ${E(s.name)}, 원 밖으로 나가면 기록 시작${S.seg[s.id]?` (최고 ${S.seg[s.id].t.toFixed(1)}초)`:""}`;}
    const nx=nextStop();if(nx){const d=distTo(nx.id);if(d<150)return `🧭 다음 명소: ${E(nx.name)}`;}
    return undefined;}
};
const prev=Object.getOwnPropertyDescriptor(window,"RPG");let baseVal=window.RPG||{};
const getBase=()=>prev&&prev.get?prev.get():baseVal;
function compose(k){const b=getBase()[k];const mine=MINE[k];if(!mine)return b;
  return function(...a){let r;if(b){try{r=b(...a);}catch(e){console.warn("RPG "+k,e);}}
    if(k==="hint"){const h=r!==undefined?r:a[0];let r2;try{r2=mine(h);}catch(e){console.warn("Tour "+k,e);}return r2!==undefined?r2:r;}
    let r2;try{r2=mine(...a);}catch(e){console.warn("Tour "+k,e);}return r!==undefined?r:r2;};}
const px=new Proxy({},{get(t,k){return k in MINE?compose(k):getBase()[k];},set(t,k,v){getBase()[k]=v;return true;},has(t,k){return k in MINE||k in getBase();}});
try{Object.defineProperty(window,"RPG",{configurable:true,get(){return px;},set(v){if(prev&&prev.set)prev.set(v);else baseVal=v||{};}});}catch(e){window.RPG=px;}

window.Tour={addAlbum,NOTES,TRIVIA,achList,LTD,ltdNow,ltdOK,realSeason,get TR(){return TR;},get FL(){return FL;},tp,lvBar,treasureOn,on,note,open,close,photo,geo,get S(){return S;},LM,ROUTES,SEGS,SNAPS,POS,stampNow,setSeason,renderView,startRoute,snapCheck,shoot,get GEO(){return GEO;},get SEG(){return SEG;},reset(){S=S0();save();}};
})();
