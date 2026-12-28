/* 전공 산책 (deptshow.js) — 관악에 건물이 있는 학과와 대학을 한 장씩 멋지게 소개하고, 연구 이스터에그를 숨긴다.
   2026-11-29 사용자: "연구 관련 재미있는 이스터 에그도 넣어. 각 학과를 멋지게 알리는 내용도 넣으면 좋겠다."
   - 건물 카드에 "✨ 여기선 뭘 연구해요?" 단추. 누르면 그 건물 학과의 한 줄 소개, 무엇을 공부하는지, '연구 한 스푼'이 나온다.
     처음 본 학과는 전공 산책 수첩에 적히고 Balance.grant("explore","dept:<id>",{xp:12}). 수첩은 재미 모음(FunHub)에 있다.
   - 연구 이스터에그 22개는 Legends.add(팩 "research")로 넣는다. 암호는 건물 앞에서 타자로 친다(l, m 없는 낱말만).
   - 글 규칙: 순위, 입시, 다른 학교와 비교, 자랑은 쓰지 않는다. 그 분야가 무엇을 묻는지와 왜 멋진지만 쓴다. 농담은 풀이하지 않는다.
     연구실 사람들은 밤새우지 않는다(밤샘, 재촉하는 교수 얘기 금지). 실제 인물, 실적, 수치 자랑 금지. 가운뎃점 금지.
   - 동 번호는 campus.json의 건물 이름과 기존 학과 놀이(deptgames.js), 이스터에그 7집의 배치를 따랐다.
   - 매 프레임 하는 일 없음. 저장: localStorage "gwanak-deptshow-v1" + RPGSave.register("deptshow")
   공개: window.DeptShow = { LIST, open, view, at, seen, count, EGGS, S } */
(function(){
"use strict";
const KEY="gwanak-deptshow-v1";
const EN=!!(window.I18N&&I18N.lang==="en");
const L=a=>Array.isArray(a)?a[EN?1:0]:a;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let G=null;
let S={v:1,seen:{}};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};

// English blurbs are already in the optional dictionary. Preserve the pair layout.
const blurb=ko=>[ko,EN?I18N.t(ko):ko];
/* id, 그림, 이름, 동 번호, 한 줄, 무엇을 공부하나, 연구 한 스푼 — [한국어, 영어] */
const LIST=[
["hum","📜",["인문대학","College of Humanities"],["1","2","3","5","6","7","8","14"],
 blurb("사람이 남긴 문장을 끝까지 읽는 곳"),
 blurb("말과 글, 역사와 철학을 공부한다. 천 년 전 사람의 농담에 오늘 웃을 수 있게 되는 전공이다."),
 blurb("'안녕'이라는 인사 한마디에도 논문이 여러 편 있다. 그래서 인문대 사람은 인사를 조금 천천히 한다.")],
["soc","🗳️",["사회과학대학","College of Social Sciences"],["16"],
 blurb("사람이 모이면 생기는 일을 과학으로 묻는 곳"),
 blurb("정치, 사회, 심리, 인류, 지리, 언론, 복지를 다룬다. '원래 다 그래'라는 말을 들으면 '언제부터, 누구에게?'라고 되묻는다."),
 blurb("설문지 문항 순서만 바꿔도 답이 달라진다. 그래서 여기서는 질문 하나를 한 학기 동안 고친다.")],
["econ","📈",["경제학부","Department of Economics"],["223"],
 blurb("한정된 것을 어떻게 나눌지 묻는 곳"),
 blurb("가격과 선택, 성장과 불평등을 숫자와 이야기로 풀어 본다. 점심 메뉴 고르기도 엄연한 연구 대상이다."),
 blurb("공짜 점심은 없다고 배운 날, 학과 행사에서 공짜 점심이 나왔다. 교수님은 그 비용을 한 시간 동안 설명하셨다.")],
["math","∞",["수리과학부","Department of Mathematical Sciences"],["27","129"],
 blurb("한 번 증명하면 영원히 참인 것을 만드는 곳"),
 blurb("수와 모양, 변화와 우연의 구조를 연구한다. 필요한 장비는 칠판과 분필, 그리고 틀려도 다시 쓰는 끈기다."),
 blurb("도넛과 머그잔을 같은 것으로 보는 사람들이 있다. 그들도 커피는 머그잔에 따른다.")],
["stat","🎲",["통계학과","Department of Statistics"],["25"],
 blurb("불확실한 세상에서 가장 덜 틀리는 법을 찾는 곳"),
 blurb("데이터에서 우연과 진짜 신호를 가려낸다. '아마도'라는 말에 숫자를 붙여 주는 전공이다."),
 blurb("스물세 명만 모여도 생일이 같은 사람이 있을 확률이 절반을 넘는다. 과방에서 확인해 봤더니 정말 있었다.")],
["phys","⚛️",["물리천문학부","Department of Physics and Astronomy"],["56","19","46","48-1"],
 blurb("사과가 떨어지는 까닭과 별이 빛나는 까닭을 한 줄로 쓰려는 곳"),
 blurb("가장 작은 입자부터 가장 큰 우주까지, 자연이 따르는 규칙을 찾는다."),
 blurb("지금 얼굴에 닿는 햇빛은 8분쯤 전에 태양을 떠났다. 그러니 지각 8분은 우주 기준으로 방금이다.")],
["chem","🧪",["화학부","Department of Chemistry"],["22","23"],
 blurb("세상을 원자 단위로 다시 조립해 보는 곳"),
 blurb("물질이 왜 그런 성질을 갖는지 밝히고, 세상에 없던 분자를 새로 만든다."),
 blurb("연필심과 다이아몬드는 같은 탄소다. 배열만 다르다. 조별과제 자리 배치가 중요한 이유다.")],
["bio","🧬",["생명과학부","School of Biological Sciences"],["500","105"],
 blurb("살아 있다는 게 무엇인지 세포에게 직접 묻는 곳"),
 blurb("유전자와 세포, 뇌와 생태계까지 생명의 모든 층위를 들여다본다."),
 blurb("사람 몸의 세포는 수십조 개다. 그중 누구도 월요일을 좋아한다는 보고는 아직 없다.")],
["earth","🌏",["지구환경과학부","School of Earth and Environmental Sciences"],["24","25-1","47","48"],
 blurb("46억 살 지구의 일기를 읽는 곳"),
 blurb("암석과 바다, 대기와 기후를 연구한다. 내일 날씨부터 대륙이 움직인 역사까지가 수업 범위다."),
 blurb("관악산 화강암은 공룡이 살던 때 땅속에서 굳었다. 등산로 계단 한 칸이 1억 년을 넘는다.")],
["cse","💻",["컴퓨터공학부","Department of Computer Science and Engineering"],["301","302","138"],
 blurb("생각을 기계가 알아듣는 말로 옮기는 곳"),
 blurb("알고리즘과 시스템, 인공지능과 보안을 연구한다. 한 사람이 쓴 코드가 지구 반대편에서 돌아가는 전공이다."),
 blurb("컴퓨터에서 처음 잡힌 '버그'는 진짜 나방이었다. 요즘 버그는 대부분 사람이 넣는다.")],
["ee","⚡",["전기정보공학부","Department of Electrical and Computer Engineering"],["301","104","104-1","130","132","133"],
 blurb("전자 한 알의 움직임으로 세상을 켜는 곳"),
 blurb("반도체, 통신, 전력, 신호를 다룬다. 손안의 전화기 한 대에 이 학부의 과목이 거의 다 들어 있다."),
 blurb("손톱은 1초에 1나노미터쯤 자란다. 반도체 연구소에서는 그 길이를 자로 쓴다.")],
["me","⚙️",["기계공학부","Department of Mechanical Engineering"],["301","312","313","314"],
 blurb("움직이는 것은 무엇이든 설계하는 곳"),
 blurb("힘과 열, 흐름과 제어를 배워 자동차와 로봇, 인공 심장까지 만든다."),
 blurb("자전거가 왜 안 넘어지는지는 지금도 논문이 나온다. 타는 법은 다섯 살에 끝났는데.")],
["aero","🚀",["항공우주공학과","Department of Aerospace Engineering"],["301","40","44"],
 blurb("하늘과 그 너머로 가는 길을 계산하는 곳"),
 blurb("비행기, 드론, 로켓, 인공위성이 어떻게 뜨고 버티고 돌아오는지 연구한다. 풍동에서는 바람을 만들어 날개를 시험한다."),
 blurb("종이비행기도 여기 오면 양력과 항력으로 나뉜다. 그래도 제일 멀리 가는 건 대충 접은 것이다.")],
["naoe","🚢",["조선해양공학과","Department of Naval Architecture and Ocean Engineering"],["34","41","42","42-1"],
 blurb("수만 톤의 쇳덩이를 물 위에 띄우는 곳"),
 blurb("배와 해양 구조물, 수중 로봇을 설계한다. 캠퍼스 안의 긴 수조에서 모형 배를 끌며 파도와 저항을 잰다."),
 blurb("쇠는 가라앉는데 쇠로 만든 배는 뜬다. 이 건물 사람들은 그 얘기를 처음 듣는 척 잘해 준다.")],
["civil","🌉",["건설환경공학부","Department of Civil and Environmental Engineering"],["35","316"],
 blurb("백 년 뒤에도 서 있을 것을 짓는 곳"),
 blurb("다리와 터널, 도시의 물길과 교통을 설계한다. 아무 일도 일어나지 않는 하루가 이 전공의 성과다."),
 blurb("튼튼한 다리는 조금씩 흔들리게 짓는다. 안 흔들리려고 버티는 쪽이 먼저 부러진다.")],
["mse","🔩",["재료공학부","Department of Materials Science and Engineering"],["33","131"],
 blurb("새 물질 하나로 시대의 이름을 바꾸는 곳"),
 blurb("금속, 세라믹, 고분자, 반도체 소재를 원자 배열부터 설계한다. 석기, 청동기, 철기 다음 시대의 이름이 여기서 나올지 모른다."),
 blurb("유리는 고체인데 원자 배열은 액체를 닮았다. 그래서 재료공학부 사람은 창문을 오래 본다.")],
["chbe","🧫",["화학생물공학부","School of Chemical and Biological Engineering"],["302","311"],
 blurb("플라스크 속 한 방울을 공장 한 채로 키우는 곳"),
 blurb("화학 반응과 생물 공정을 설계해 배터리, 신약, 친환경 소재를 만든다."),
 blurb("실험실에서 1그램 만드는 법과 공장에서 1톤 만드는 법은 완전히 다르다. 라면 한 개와 백 개의 차이와 같다.")],
["arch","🏛️",["건축학과","Department of Architecture"],["39"],
 blurb("사람이 머물 자리를 그리는 곳"),
 blurb("건물과 도시를 설계하고 그 역사와 구조를 배운다. 선 하나를 그을 때마다 거기 살 사람을 떠올린다."),
 blurb("모형 재료를 자르다 보면 칼질이 는다. 그래서 건축학과 엠티의 수박은 늘 정확히 등분된다.")],
["ie","📦",["산업공학과","Department of Industrial Engineering"],["39"],
 blurb("복잡한 것을 가장 덜 헤매게 만드는 곳"),
 blurb("공장과 물류, 서비스와 데이터가 굴러가는 방식을 수학으로 다듬는다."),
 blurb("택배 기사님이 들를 집 순서를 정하는 문제는 유명한 난제다. 학식 줄을 가장 빨리 서는 법도 누군가 풀고 있다.")],
["nuc","☢️",["원자핵공학과","Department of Nuclear Engineering"],["32","31"],
 blurb("가장 작은 핵에서 가장 큰 에너지를 꺼내는 곳"),
 blurb("원자력과 핵융합, 방사선과 플라즈마를 연구한다. 태양이 빛나는 원리를 지상에서 재현하려는 사람들이 있다."),
 blurb("바나나에도 방사선이 아주 조금 있다. 이 건물에서 바나나를 먹으면 꼭 누가 그 얘기를 한다.")],
["energy","⛏️",["에너지자원공학과","Department of Energy Resources Engineering"],["38","135"],
 blurb("땅속과 바닷속에서 다음 세대의 에너지를 찾는 곳"),
 blurb("지하자원과 지열, 탄소를 땅속에 되돌려 넣는 기술을 연구한다."),
 blurb("지구 중심까지는 6,400km쯤이다. 사람이 판 가장 깊은 구멍은 12km쯤이다. 아직 껍질도 못 벗겼다.")],
["ds","📊",["데이터사이언스대학원","Graduate School of Data Science"],["43","43-2"],
 blurb("쌓인 데이터에서 다음 질문을 캐내는 곳"),
 blurb("통계와 컴퓨터, 인공지능을 묶어 의료와 금융, 과학의 문제를 푼다."),
 blurb("데이터 분석의 8할은 데이터 청소다. 그래서 이 건물 사람들은 방 정리도 잘할 것 같지만 그렇지는 않다.")],
["biz","💼",["경영대학","College of Business Administration"],["58","59"],
 blurb("좋은 생각을 굴러가는 조직으로 만드는 곳"),
 blurb("회계, 재무, 마케팅, 전략, 조직을 배운다. 아이디어가 세상에 닿으려면 필요한 나머지 전부다."),
 blurb("회의는 길수록 결론이 짧아진다. 경영대 조모임은 이걸 매 학기 재현한다.")],
["agri","🌾",["농업생명과학대학","College of Agriculture and Life Sciences"],["200","201","203"],
 blurb("80억 명의 밥상을 책임지는 곳"),
 blurb("작물과 숲, 식품과 미생물, 농업 경제와 조경까지 다룬다. 씨앗 한 알에서 식탁까지의 모든 길이 연구 대상이다."),
 blurb("오늘 먹은 쌀 한 톨에도 품종 이름이 있다. 농생대 사람은 밥을 먹다가 가끔 이름을 맞힌다.")],
["art","🎨",["미술대학","College of Fine Arts"],["49","50","51","52","52-1","74"],
 blurb("아직 없는 것을 눈앞에 꺼내 놓는 곳"),
 blurb("동양화, 서양화, 조소, 공예, 디자인을 한다. 손으로 생각하는 법을 배우는 대학이다."),
 blurb("흰색 물감에도 종류가 여럿이다. 미대생은 그중 어느 흰색이 떨어졌는지로 서로의 형편을 안다.")],
["music","🎻",["음악대학","College of Music"],["53","54","55","102"],
 blurb("공기의 떨림으로 사람을 움직이는 곳"),
 blurb("성악, 작곡, 기악, 국악을 한다. 연습실에서는 네 마디를 하루 종일 고친다."),
 blurb("오케스트라가 시작 전에 맞추는 한 음은 1초에 440번쯤 떨린다. 그 음만 맞으면 나머지는 각자 알아서 한다.")],
["law","⚖️",["법학전문대학원","School of Law"],["15","17","84","72"],
 blurb("다툼을 말로 끝내는 법을 익히는 곳"),
 blurb("헌법부터 계약, 형사, 국제법까지 사회의 규칙을 읽고 해석하고 고친다."),
 blurb("'및'과 '또는' 한 글자로 결론이 바뀐다. 그래서 법대 사람은 단체 채팅 공지를 세 번 읽는다.")],
["edu","🍎",["사범대학","College of Education"],["9","10","11","12","13","10-1"],
 blurb("가르치는 법을 배우는 곳"),
 blurb("교육학과 각 교과의 교육, 체육까지 아우른다. 한 사람이 이해하는 순간이 어떻게 오는지를 연구한다."),
 blurb("설명을 잘하는 첫걸음은 내가 몰랐던 때를 기억하는 것이다. 사범대 사람은 그 기억력이 좋다.")],
["he","🧵",["생활과학대학","College of Human Ecology"],["222"],
 blurb("먹고 입고 자라는 일상을 과학으로 보는 곳"),
 blurb("소비자, 아동가족, 식품영양, 의류를 연구한다. 매일 하는 일일수록 연구할 것이 많다."),
 blurb("티셔츠 한 장에 든 실을 한 줄로 이으면 몇 킬로미터가 된다. 보풀은 그 실의 작은 반항이다.")],
["vet","🐾",["수의과대학","College of Veterinary Medicine"],["85","80"],
 blurb("말 못 하는 환자의 말을 듣는 곳"),
 blurb("개와 고양이부터 소, 말, 야생동물까지 진료하고 사람과 동물이 함께 걸리는 병을 연구한다."),
 blurb("환자가 증상을 설명해 주지 않는다. 대신 보호자가 아주 길게 설명해 준다.")],
["pharm","💊",["약학대학","College of Pharmacy"],["20","21","29","141","142","143"],
 blurb("한 알의 약이 몸속에서 가는 길을 설계하는 곳"),
 blurb("약이 될 물질을 찾고, 만들고, 안전하게 쓰는 법을 연구한다. 신약 하나가 나오기까지 보통 십 년이 넘게 걸린다."),
 blurb("약은 대부분 쓰다. 약대에서는 그 쓴맛을 가리는 기술만으로도 한 과목이 된다.")],
["gspa","🏢",["행정대학원","Graduate School of Public Administration"],["57","57-1"],
 blurb("좋은 뜻을 굴러가는 제도로 만드는 곳"),
 blurb("정책을 설계하고 평가하는 법, 정부와 공공기관이 일하는 방식을 연구한다."),
 blurb("횡단보도 신호를 3초 늘리는 데도 보고서가 필요하다. 그 3초를 위해 석 달을 쓰는 사람들이 있다.")],
["gses","🌳",["환경대학원","Graduate School of Environmental Studies"],["82"],
 blurb("도시와 자연이 같이 사는 법을 그리는 곳"),
 blurb("도시 계획, 조경, 교통, 환경 관리를 연구한다. 지도 위에 선을 긋기 전에 그 동네를 먼저 걸어 본다."),
 blurb("가로수 그늘 밑은 여름 한낮에 몇 도 더 시원하다. 버들골이 시원한 건 기분 탓이 아니다.")],
["gsis","🌐",["국제대학원","Graduate School of International Studies"],["140"],
 blurb("국경 너머의 사정을 그 나라 말로 듣는 곳"),
 blurb("국제 통상, 협력, 지역학, 한국학을 연구한다. 복도에서 서너 개 언어가 동시에 들린다."),
 blurb("시차가 다른 여섯 나라 사람이 조모임 시간을 잡았다. 그게 이번 학기 첫 번째 국제 협상이었다.")],
["ph","🩺",["보건대학원","Graduate School of Public Health"],["221"],
 blurb("한 사람이 아니라 한 도시를 진찰하는 곳"),
 blurb("감염병, 환경, 보건 정책, 통계를 다뤄 병이 생기기 전에 막는 법을 찾는다."),
 blurb("손을 30초 씻으라는 한 줄 뒤에는 논문이 수백 편 있다. 이 건물 화장실 비누는 유난히 빨리 닳는다.")],
["dent","🦷",["치의학대학원","School of Dentistry"],["86"],
 blurb("웃는 얼굴의 기초 공사를 맡은 곳"),
 blurb("치아와 턱, 입속 건강을 연구한다. 밀리미터보다 작은 차이를 손끝으로 구별하는 훈련을 한다."),
 blurb("치아의 겉은 몸에서 가장 단단하다. 그런데도 탕후루 앞에서는 진다.")],
["lib","🧭",["자유전공학부","College of Liberal Studies"],["220"],
 blurb("전공을 정하기 전에 질문부터 정하는 곳"),
 blurb("여러 학문을 넘나들며 자기 전공을 직접 고르거나 설계한다."),
 blurb("'전공이 뭐예요?'라는 질문에 답이 가장 긴 학부다. 다 듣고 나면 듣는 사람도 전과를 고민한다.")],
];
const BY={};for(const r of LIST)BY[r[0]]=r;
const count=()=>LIST.filter(r=>S.seen[r[0]]).length;
const seen=id=>!!S.seen[id];
const dongsOf=b=>b?[b.dong,...(b.al||[])].filter(Boolean).map(String):[];
const at=b=>{const ds=dongsOf(b);return LIST.filter(r=>r[3].some(d=>ds.includes(d)));};
const where=r=>(EN?"Bldg ":"")+r[3].slice(0,4).join(", ")+(r[3].length>4?"…":"")+(EN?"":"동");

function css(){if($("ds-css"))return;const s=document.createElement("style");s.id="ds-css";
  s.textContent=".ds-tag{font-size:17px;font-weight:700;line-height:1.45;margin:2px 0 10px}.ds-sp{margin-top:10px;padding:9px 11px;border-radius:10px;background:rgba(120,160,255,.13)}.ds-sp b{display:block;font-size:12px;opacity:.75;margin-bottom:3px}"+
  ".ds-list{display:grid;gap:6px}.ds-it{display:flex;gap:9px;align-items:center;text-align:left;width:100%;padding:8px 10px;border-radius:10px;border:1px solid rgba(128,128,128,.25);background:transparent;color:inherit;font:inherit;cursor:pointer}.ds-it.no{opacity:.6}.ds-it .ic{font-size:20px;width:26px;text-align:center}.ds-it small{display:block;opacity:.75}.ds-today{padding:9px 11px;border-radius:10px;background:rgba(255,200,80,.15);margin-bottom:10px}";
  document.head.appendChild(s);}

/* 학과 한 장 보기 */
function view(id){G=window.__g||G;const r=BY[id];if(!r||!G||!G.cardOpen)return false;css();
  const first=!S.seen[id];if(first){S.seen[id]=Date.now();save();
    try{window.Balance&&Balance.grant("explore","dept:"+id,{xp:12,why:EN?"Major Stroll":"전공 산책"});}catch(_){}
    try{const X=window.RPGX;X&&X._more&&X._more.checkTitles&&X._more.checkTitles();}catch(_){}}
  G.cardOpen(r[1]+" "+L(r[2]),where(r),
    `<p class="ds-tag">${E(L(r[4]))}</p><p>${E(L(r[5]))}</p><div class="ds-sp"><b>${EN?"🔬 A spoonful of research":"🔬 연구 한 스푼"}</b>${E(L(r[6]))}</div>`+
    (first?`<p class="note">${EN?`Added to your Major Stroll notebook (${count()}/${LIST.length})`:`전공 산책 수첩에 적었다 (${count()}/${LIST.length})`}</p>`:""));
  try{G.act(EN?"📒 Notebook":"📒 전공 산책 수첩",open);G.act(EN?"Close":"닫기",G.closeCard);}catch(_){}
  return true;}

/* 건물에 학과가 여럿이면 고르기 */
function pick(rows){G=window.__g||G;if(!rows.length)return;if(rows.length===1){view(rows[0][0]);return;}css();
  G.cardOpen(EN?"✨ Who works here?":"✨ 여기선 뭘 연구해요?",EN?"Several departments share this building":"이 건물에는 여러 전공이 같이 산다",
    `<div class="ds-list">${rows.map(r=>`<button type="button" class="ds-it" data-ds="${r[0]}"><span class="ic">${r[1]}</span><span><b>${E(L(r[2]))}</b><small>${E(L(r[4]))}</small></span></button>`).join("")}</div>`);
  bind();try{G.act(EN?"Close":"닫기",G.closeCard);}catch(_){}}
function bind(){const b=$("cbody");if(!b)return;b.querySelectorAll("[data-ds]").forEach(el=>{el.onclick=()=>view(el.getAttribute("data-ds"));});}

/* 수첩 */
function today(){const d=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);let h=0;for(const c of d)h=(h*31+c.charCodeAt(0))>>>0;return LIST[h%LIST.length];}
function open(){G=window.__g||G;if(!G||!G.cardOpen)return;css();const t=today(),n=count();
  const rows=LIST.map(r=>S.seen[r[0]]?`<button type="button" class="ds-it" data-ds="${r[0]}"><span class="ic">${r[1]}</span><span><b>${E(L(r[2]))}</b><small>${E(L(r[4]))}</small></span></button>`
    :`<div class="ds-it no"><span class="ic">${r[1]}</span><span><b>${E(L(r[2]))}</b><small>${E(EN?"Step inside "+where(r)+" and ask":where(r)+" 건물에 들어가 물어보기")}</small></span></div>`).join("");
  G.cardOpen(EN?"📒 Major Stroll":"📒 전공 산책 수첩",EN?`${n}/${LIST.length} visited`:`${n}/${LIST.length}곳 들름`,
    `<div class="ds-today"><b>${EN?"Today's major":"오늘의 전공"}: ${t[1]} ${E(L(t[2]))}</b><br>${E(L(t[4]))}</div>`+
    `<p class="note">${E(EN?"Step into a department's building and ask what they study. Every field here is someone's favorite question.":"학과 건물에 들어가 무엇을 연구하는지 물어보자. 여기 있는 전공은 모두 누군가가 제일 좋아하는 질문이다.")}</p><div class="ds-list">${rows}</div>`);
  bind();try{G.act(EN?"Close":"닫기",G.closeCard);}catch(_){}}

/* ───────── 연구 이스터에그 (Legends 팩) ───────── */
const eg=(id,name,dong,code,hint,txt,more)=>Object.assign({id:"rs_"+id,name,at:{dong,r:55},code,hint,txt,fx:{xp:18}},more||{});
const EGGS=[
 eg("qed","증명 끝","129","qed","수리과학연구동 앞에서, 증명을 끝낼 때 쓰는 세 글자를.","칠판 앞에서 누군가 분필을 내려놓는다. 박수는 없고 분필 가루만 날린다. 옆 사람이 묻는다. \"그래서 어디에 써요?\" \"글쎄요. 200년쯤 뒤에 알게 되겠죠.\""),
 eg("bayes","믿음 고쳐 쓰기","25","bayes","25동 앞에서, 믿음을 고쳐 쓰는 법에 이름을 남긴 사람을.","비 올 확률 30%. 우산을 두고 나왔다가 젖었다. 통계학과 사람이 지나가며 말한다. \"그럼 내일은 믿음을 조금 고치세요. 그게 다예요.\""),
 eg("cat","상자 속 고양이","56","cat","물리학 건물 앞에서, 상자에 들어 있다는 그 동물을 영어로.","상자를 열어 봤다. 고양이는 없고 쪽지만 있다. '관측당하기 싫어서 자하연 갑니다.'"),
 eg("h2o","일산화이수소","22","h2o","화학 건물 앞에서, 가장 유명한 분자식을.","정수기 앞에서 화학부 사람이 컵을 내밀며 말한다. \"이거 일산화이수소예요. 많이 마시면 화장실 가요.\""),
 eg("crispr","오타 하나","105","crispr","유전공학연구소 앞에서, 유전자 가위의 이름을.","가위 그림이 붙은 문 앞. 연구원이 말한다. \"30억 글자 중에 오타 하나만 고치면 돼요. 제 보고서 오타는 아직 못 찾았지만요.\""),
 eg("granite","1억 년짜리 계단","24","granite","지구환경과학 건물 앞에서, 관악산을 이루는 돌을 영어로.","발밑의 돌은 공룡이 살던 때 굳었다. 그 앞에서 오늘 5분 늦은 일은 없던 일이 된다. 교수님 생각은 다를 수 있다."),
 eg("pnp","풀면 종강","302","pnp","제2공학관 앞에서, P와 NP가 같은지 묻는 문제를 세 글자로.","조교가 칠판에 문제 하나를 적는다. \"이거 풀면 기말 안 봐도 돼요.\" 50년 넘게 다들 기말을 본다."),
 eg("nano","세는 기계","104","nano","반도체공동연구소 앞에서, 10억 분의 1을 뜻하는 말을.","방진복을 입은 사람이 손톱만 한 칩을 들어 보인다. \"여기 선이 수십억 개 있어요.\" \"세어 봤어요?\" \"세는 기계부터 만들었어요.\""),
 eg("wind","바람은 안에서만","40","wind","풍동실험동 앞에서, 여기서 만드는 것을 영어로.","문 안쪽에서는 태풍 같은 바람이 분다고 한다. 문 밖의 앞머리는 무사하다. 오늘 캠퍼스에서 바람이 말을 듣는 곳은 여기뿐이다."),
 eg("ship","파도 주문","42","ship","선형수조실험동 앞에서, 여기서 끄는 것을 영어로.","긴 수조 위로 모형 배가 지나간다. 배를 띄우기 전에 파도부터 주문한다. \"오늘은 잔잔한 걸로 세 개요.\""),
 eg("wug","이건 wug입니다","3","wug","인문관 앞에서, 언어학 시험에 나오는 가짜 새 이름 세 글자를.","칠판에 새 한 마리. '이건 wug입니다. 두 마리면?' 지나가던 다섯 살이 바로 답하고 간다. 조교가 그 뒷모습을 오래 본다."),
 eg("hand","보이지 않는 손","223","hand","우석경제관 앞에서, 시장을 움직인다는 보이지 않는 그것을 영어로.","자판기 커피 값이 100원 올랐다. 누가 올렸냐고 물으니 아무도 아니란다. 시험 기간이라 그렇다고 한다."),
 eg("bias","편향 없음","16","bias","사회과학관 앞에서, 누구에게나 있다는 치우침을 영어로.","설문지 1번. '나는 남들보다 편향이 적다.' 자신 있게 '그렇다'에 표시했다. 조교가 웃는다. \"그게 1번 편향이에요.\""),
 eg("440","라","54","440","음악대학 앞에서, 오케스트라가 처음에 맞추는 음의 숫자를.","오보에가 한 음을 길게 분다. 모두가 그 음에 맞춘다. 이 캠퍼스에서 여러 사람이 한 번에 합의하는 드문 순간이다."),
 eg("undo","되돌리기","50","undo","미대 앞에서, 그림판에는 있고 캔버스에는 없는 기능을 영어로.","유화에는 되돌리기가 없다. 대신 덧칠이 있다. 조교는 그걸 500년 된 Ctrl+Z라고 부른다."),
 eg("nan","평균 학점","43","nan","데이터사이언스대학원 앞에서, 숫자가 아닌 것을 뜻하는 세 글자를.","이번 학기 평균 학점을 계산했다. 결과는 NaN. 수강 과목이 0개였다. 휴학 중이었다."),
 eg("torque","뚜껑","313","torque","정밀기계공동연구소 앞에서, 돌리는 힘을 영어로.","안 열리는 잼 뚜껑을 기계공학부 사람에게 건넸다. 그는 토크를 계산하고, 렌치를 가져오고, 결국 뜨거운 물에 담갔다. 열렸다."),
 /* 138동 5층 연구실(snupi.js)의 공개된 연구 주제에서 가져온 것: 움직이면서 생각하기, 로봇의 비용 계산, 세계 모델, 게임 기록으로 배우기, 소리와 모양 */
 {id:"rs_think",name:"걸으면서 생각하기",at:{dong:"138",r:45},stay:25,hint:"컴퓨터연구소 앞에 한참 가만히 서서 생각에 잠겨 보세요.",txt:"한참 서서 생각하는 당신 옆을 로봇이 지나간다. \"저는 걸으면서 생각해요. 다 생각하고 출발하면 매점이 닫거든요.\"",fx:{xp:18}},
 eg("cost","로봇의 가계부","138","cost","컴퓨터연구소 앞에서, 배달에 드는 값을 영어로.","배달 로봇이 영수증을 내민다. '배달 수입 3,000원. 길 헤맨 전기료 120원. 화단 안 밟은 값, 계산 불가.' 로봇도 남는 장사인지 따진다."),
 eg("predict","다 알고 있었다","138","predict","컴퓨터연구소 앞에서, 예측하다를 영어로.","로봇이 말한다. \"이제 E를 누르실 거죠.\" 안 누르고 버텼다. \"버티실 것도 알았어요.\" 졌다."),
 eg("kiki","키키와 부바","138","kiki","컴퓨터연구소 앞에서, 뾰족한 쪽의 이름을.","뾰족한 그림과 둥근 그림. 어느 쪽이 키키냐고 타우에게 물었다. 타우는 둘 다 간식인 줄 알고 앉았다."),
 eg("wasd","걷는 것도 공부","138","wasd","컴퓨터연구소 앞에서, 걸을 때 쓰는 글자 넷을 차례로.","방금 걸은 길이 로봇의 교과서에 실렸다. 나무에 세 번 부딪힌 것까지. 로봇은 그 대목을 '고급 과정'이라고 부른다.")
];
const PACK={id:"research",name:"연구 이스터에그",about:"학과 건물 앞에서 그 분야의 낱말을 치면 열리는 작은 이야기 22개. 모두 지어낸 장면이다.",eggs:EGGS,
 chatter:[{when:{},lines:["수리과학연구동 앞에서 qed라고 쳐 봤어? 분필 가루가 날려.","물리 건물 앞 상자에 고양이가 있대. 열어 본 사람 말로는 없대.","건물에 들어가서 뭘 연구하냐고 물어보면 다들 신나서 알려 줘."]}]};
const eggN=()=>{try{const s=window.Legends&&Legends.S&&Legends.S.eggs||{};return EGGS.filter(e=>s[e.id]).length;}catch(_){return 0;}};

/* ───────── 연결 ───────── */
function hook(){const X=window.RPGX;if(!X)return false;if(X._ds)return true;X._ds=1;
  const bb=X.bcard;X.bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{const rows=at(b);if(rows.length&&G&&G.act)G.act(EN?"✨ What do they study here?":"✨ 여기선 뭘 연구해요?",()=>pick(rows));}catch(e){console.warn("[deptshow] bcard",e);}return r;};return true;}
function titles(){try{const X=window.RPGX;if(!X||!X._more||!X._more.TITLES)return false;if(X._dsT)return true;X._dsT=1;
  X._more.TITLES.push(["ds_5","전공 기웃러",()=>count()>=5,"전공 산책 5곳"],["ds_15","남의 과 단골",()=>count()>=15,"전공 산책 15곳"],["ds_all","걸어 다니는 학과 안내서",()=>count()>=LIST.length,"전공 산책 전부"],
    ["rs_8","연구실 문 두드리는 사람",()=>eggN()>=8,"연구 이스터에그 8개"],["rs_all","모든 연구실의 손님",()=>eggN()>=EGGS.length,"연구 이스터에그 전부"]);return true;}catch(_){return false;}}
function hub(){try{if(window.FunHub&&FunHub.add){FunHub.add("deptshow",{label:EN?"📒 Major Stroll":"📒 전공 산책 수첩",sub:EN?"What every department here is curious about":"관악의 전공들이 궁금해하는 것",fn:open,badge:()=>count()+"/"+LIST.length});return true;}}catch(_){}return false;}
function boot(){G=window.__g;if(!G||!G.P){setTimeout(boot,500);return;}
  for(const f of [hook,titles,hub]){let n=0;const t=()=>{if(!f()&&n++<30)setTimeout(t,1000);};t();}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("deptshow",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign(S,o);save();}}});}catch(_){}}
if(window.Legends&&Legends.add)Legends.add(PACK);else (window.LEGEND_PACKS=window.LEGEND_PACKS||[]).push(PACK);
if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();
window.DeptShow={LIST,EGGS,open,view,pick,at,seen,count,eggN,get S(){return S;},_reset(){S={v:1,seen:{}};save();}};
})();
