/* 관악 RPG 스토리: 역할별 연속 퀘스트(이야기), 칭호, 아침 '관악 운세', 하루 한 번 나타나는 반짝이 보물.
   rpg-world.js가 만든 window.RPGX에 함수를 덧붙여(합성) 같이 돈다. 이야기와 인물은 모두 지어낸 것이고 장소는 실제 캠퍼스다. */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
let G=null,A=null,WX=null;
const S={story:null,step:0,done:new Set(),titles:[],title:null,fortune:null,fday:-1,shiny:null,shinyDay:-1,found:0};
window.__rpgs=S;
const QUIET=!!navigator.webdriver&&!/[?&]rpg=1/.test(location.search);

/* ───────── 장소 찾기 ───────── */
const bld=re=>()=>G.NAMED.find(b=>re.test(b.name))||null;
const area=n=>()=>{const a=G.D.a.find(a=>a.n===n);if(!a)return null;const c=[a.p.reduce((s,p)=>s+p[0],0)/a.p.length,a.p.reduce((s,p)=>s+p[1],0)/a.p.length];return {c,top:G.hAt(c[0],c[1])-6,label:n,point:true,r:40};};
const poi=(re,label,r)=>()=>{const p=G.poiBy(re);if(!p)return null;return {c:p.c,top:G.hAt(p.c[0],p.c[1])-6,label,point:true,r:r||20};};
const hike=id=>()=>{const c=(window.RPG._.HIKE||[]).find(c=>c.id===id);return c?{c:c.c,top:c.top,label:c.name,point:true,r:20}:null;};

const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
const gate=()=>(G&&G.GATE)?{c:[G.GATE[0],G.GATE[1]],top:G.hAt(G.GATE[0],G.GATE[1])-6,label:L("정문","Main Gate"),point:true,r:34}:null;
const dorm=()=>(G&&G.DORMS&&G.DORMS[0])||null;
const eng302=()=>bld(/^302동/)()||(G&&G.LABS&&G.LABS[0])||null;

/* ───────── 이야기 ─────────
   step: {at: 장소 함수 | talk: NPC 유형, title, txt: 도착했을 때 이야기, btn: 건물 안 버튼(없으면 들어가면 바로) } */
const STORIES={
 student:{id:"cheese",name:"사라진 치즈",title:"고양이 탐정",item:"cheesefur",xp:160,
  intro:"관악당에 글이 올라왔다. '자하연 치즈 이틀째 안 보임... 누구 본 사람?' 캠퍼스 고양이 지킴이로서 그냥 지나칠 수 없다.",
  steps:[
   {at:area("자하연"),title:"자하연에서 단서 찾기",txt:"벤치 밑에 작은 발자국이 학생회관 쪽으로 이어져 있다. 생선 냄새가 희미하다."},
   {at:()=>G.SU,title:"학생회관 식당 직원에게 묻기",btn:"식당 직원에게 묻기",txt:"\"노란 고양이? 아침에 생선 손질할 때 기웃거리더니 도서관 쪽으로 가던데요.\""},
   {at:()=>G.LIB,title:"중앙도서관 창가 살피기",btn:"열람실 창가 살피기",txt:"창틀에 노란 털 몇 가닥과 접힌 쪽지. '해 질 무렵 버들골에서. -C' 고양이가 쪽지를 썼을 리는 없는데..."},
   {talk:"senior",title:"고학번에게 쪽지 보여주기",txt:"\"아 이거? 고양이 급식 동아리 암호야. 'C'는 치즈 담당이라는 뜻. 버들골에 가 봐.\""},
   {at:area("버들골"),title:"버들골에서 기다리기",txt:"잔디 언덕 끝, 치즈와 까망, 삼색이가 동그랗게 모여 있다. 급식 동아리 학생이 새 겨울집을 놓고 있었다. 치즈는 이사 중이었을 뿐!"}]},
 grad:{id:"ghost",name:"새벽 4시의 유령 데이터",title:"버그 사냥꾼",item:"oscillo",xp:180,
  intro:"매일 새벽 4시마다 실험 데이터에 이상한 봉우리가 찍힌다. 선배들은 '공대 유령'이라고 부른다.",
  steps:[
   {at:()=>window.__rpg.lab||(G.LABS&&G.LABS[0])||G.LIB,title:"연구실에서 로그 확인",btn:"실험 로그 열어 보기",txt:"봉우리는 정확히 매일 03:58에 시작해 12분 동안 이어진다. 장비 문제일까?"},
   {at:bld(/^공동기기원/),title:"공동기기원 장비 점검",btn:"장비 담당자에게 묻기",txt:"\"우리 장비는 멀쩡해요. 근데 그 시간에 건물 전체 전압이 살짝 흔들린다는 얘기는 있던데.\""},
   {talk:"grad",title:"다른 연구실 대학원생에게 묻기",txt:"\"우리도 4시에 튀어! 난방이 그 시간에 켜지나? 기상관측소에 기온 기록 있을 거야.\""},
   {at:bld(/^기상관측소$/),title:"기상관측소 기온 기록 보기",btn:"관측 기록 대조",txt:"새벽 4시 무렵 바깥 기온이 가장 낮을 때 건물 난방 순환 펌프가 돈다. 봉우리 모양과 똑같다!"},
   {at:()=>window.__rpg.lab||(G.LABS&&G.LABS[0])||G.LIB,title:"연구실에서 보정 코드 넣기",btn:"보정 코드 커밋",txt:"온도 보정을 넣자 봉우리가 사라졌다. 이 발견만으로 논문의 '한계' 절 하나가 '기여'로 바뀌었다. 논문 +20%"}]},
 prof:{id:"talent",name:"숨은 인재",title:"참스승",item:"chalk",xp:170,
  intro:"과제 더미 속에 눈에 띄는 답안이 하나 있다. 이름 칸은 비어 있고, 규장각 자료를 인용한 각주가 달려 있다.",
  steps:[
   {talk:"fresh",title:"새내기에게 답안 주인 수소문",txt:"\"아, 그거 우리 과 조용한 친구일 거예요. 맨날 규장각 열람실에 있어요.\""},
   {at:bld(/^규장각/),title:"규장각 열람실 찾아가기",btn:"열람실 둘러보기",txt:"자리는 비어 있고 메모만 남아 있다. '박물관 전시 해설 봉사, 오후 2시.'"},
   {at:bld(/^박물관$/),title:"박물관에서 만나기",btn:"전시 해설 듣기",txt:"학생의 해설은 강의보다 나았다. 대학원 이야기를 꺼내자 학생은 '집안 사정 때문에...'라며 말끝을 흐린다."},
   {at:()=>window.__rpg.office||(G.LECTS&&G.LECTS[0])||G.LIB,title:"연구실에서 장학금 추천서 쓰기",btn:"추천서 쓰기 (1시간)",txt:"밤늦게까지 쓴 추천서. 다음 주, 학생에게서 '합격했습니다'라는 짧은 메일이 왔다."}]},
 staff:{id:"stamp",name:"사라진 개교 기념 직인",title:"전설의 주무관",item:"sealbox",xp:170,
  intro:"개교 기념식 공문에 찍을 기념 직인이 보관함에서 사라졌다. 기념식은 이번 주. 과장님 얼굴이 하얗다.",
  steps:[
   {at:()=>G.ADMIN,title:"행정관 보관함 조사",btn:"보관함 대장 확인",txt:"대장 마지막 줄: '학생회관 행사 지원, 반납 예정'. 반납 서명이 없다."},
   {at:()=>G.SU,title:"학생회관 행사 담당 찾기",btn:"행사 창고 열기",txt:"창고엔 현수막뿐. 벽의 메모: '기념품 상자 → 박물관 수장고로 이관'."},
   {at:bld(/^박물관$/),title:"박물관 수장고 확인",btn:"이관 목록 대조",txt:"이관 목록에 '기념 직인 1점'. 그런데 상자에 붙은 스티커는 '규장각 전시 대여'."},
   {at:bld(/^규장각/),title:"규장각 전시실 확인",btn:"전시 대여품 확인",txt:"찾았다! 학교 역사 전시에 '옛 행정 도장'으로 진열돼 있었다. 사정을 설명하고 기념식 하루만 빌리기로 했다."},
   {at:()=>G.ADMIN,title:"행정관에 직인 반납",btn:"과장님께 보고",txt:"과장님이 처음으로 웃었다. \"이번 기념식은 당신 덕분이에요.\""}]},
 hiker:{id:"map",name:"관악산 옛 지도",title:"관악산 보물꾼",item:"oldmap",xp:170,
  intro:"CU 관악산점 계산대 옆 게시판에 누렇게 바랜 손그림 지도가 꽂혀 있다. 'X 표시까지 가 본 사람, 연락 주세요.'",
  steps:[
   {at:poi(/^CU 관악산점$/,"CU 관악산점",16),title:"편의점 게시판의 지도 보기",txt:"지도 첫 표시는 '물 마시는 정자'. 약수정을 말하는 것 같다."},
   {at:hike("yaksu"),title:"약수정에서 다음 표시 찾기",txt:"정자 기둥에 작은 화살표가 새겨져 있다. 방향은 동쪽, 절이 있는 쪽."},
   {at:hike("jaun"),title:"자운암 근처 살피기",txt:"암자 아래 바위에 '하늘과 가장 가까운 곳'이라는 글씨. 능선 꼭대기다."},
   {at:hike("top"),title:"능선 최고 지점에서 X 찾기",txt:"바위 틈의 녹슨 깡통. 안에는 수십 년 전 산악부원들이 남긴 쪽지들. '다음 사람에게: 이 경치를 지켜 주세요.' 당신도 한 줄 적어 넣었다."}]},
 rider:{id:"warmbag",name:L("식지 않는 배달통","The Never-Cold Delivery Bag"),title:L("관악 야식 수호자","Guardian of Late-Night Snacks"),item:"thermobag",xp:175,
  intro:L("시험기간 밤, 배달 앱에 이상한 주문이 떴다. '수신인: 새벽 4시까지 불 켜진 연구실. 보내는 이: 졸업한 선배.'","On an exam-week night, a curious order pops up on the app: 'To: The lab still lit at 4 AM. From: An alum who graduated.'"),
  steps:[
   {at:gate,title:L("정문 라이더 대기소에서 꾸러미 받기","Pick up the parcel at the Main Gate rider stand"),txt:L("따뜻한 국밥 네 그릇과 쪽지 한 장. '302동 위쪽에서 새벽마다 전압 흔들리는 그 연구실입니다.'","Four hot soup bowls and a note: 'It's the lab up past Bldg 302 where the voltage flickers every dawn.'")},
   {at:eng302,title:L("302동 로비에서 연구실 위치 확인","Check the lab location in the Bldg 302 lobby"),btn:L("호수 안내판 살피기","Check room directory"),txt:L("로비에 내려온 대학원생이 눈을 비빈다. \"어? 선배가 진짜 보냈네! 한 그릇은 정문 초소 지킴이님께 전해 달래요.\"","A grad student rubs their eyes in the lobby. \"Whoa, our senior really sent it! They asked to pass one bowl to the guard at the Main Gate post.\"")},
   {at:area("자하연"),title:L("내려가는 길에 자하연 지름길 통과","Cut through the Jahayeon shortcut on the way down"),txt:L("보온 가방 온도는 아직 68도. 연못 옆 가로등 아래로 밤바람이 스친다.","The thermal bag still reads 68°C. Night breeze brushes past the pondside lamp.")},
   {at:gate,title:L("정문 초소에 마지막 국밥 전달","Deliver the last soup bowl to the Main Gate post"),txt:L("지킴이가 보온 가방에서 김이 나는 국밥을 받아 든다. \"오늘 밤 순찰은 든든하겠구먼. 고마워요, 라이더님.\"","The guard takes the steaming bowl from your thermal bag. \"Tonight's patrol will be warm indeed. Thank you, rider.\"" )}]},
 guard:{id:"nightlog",name:L("순찰 일지의 빈 페이지","Blank Page of the Patrol Log"),title:L("새벽의 등불","Lantern of Dawn"),item:"brasskey",xp:180,
  intro:L("정문 숙직실 서랍 깊숙한 곳에서 1995년 순찰 일지가 나왔다. 마지막 장에 '자하연, 중도, 버들골 세 곳의 밤을 확인한 이에게'라고 적혀 있다.","Deep in the Main Gate duty room drawer lies a 1995 patrol log. Its last page reads: 'To the one who checks the night at Jahayeon, the Library, and Budeulgol.'"),
  steps:[
   {at:area("자하연"),title:L("자하연 벤치 밑 점검","Inspect under the Jahayeon bench"),txt:L("벤치 아래 고양이 겨울집 지붕이 바람에 들려 있다. 단단히 여며 주고 일지에 첫 표시를 남겼다.","The roof of the cats' winter house under the bench is lifting in the wind. You secure it and mark the first check in the log.")},
   {at:()=>G.LIB,title:L("중앙도서관 야간 출입문 확인","Check the Central Library night entrance"),btn:L("야간 출입문 잠금 확인","Verify night door lock"),txt:L("문 옆 분실물 보관함에 누군가 놓고 간 우산과 '늘 지켜 주셔서 감사합니다' 쪽지가 놓여 있다.","Beside the door in the lost-and-found box sits an umbrella and a note: 'Thank you for always keeping watch.'")},
   {at:area("버들골"),title:L("버들골 외곽 가로등 순찰","Patrol the outer lamps of Budeulgol"),txt:L("깜빡이던 가로등 배전함 문을 닫자 잔디밭이 환해진다. 오래된 순찰 일지의 마지막 빈칸이 채워졌다!","Closing the flickering lamppost panel brightens the lawn. The final blank of the old patrol log is complete!")}]},
 driver:{id:"firstbus",name:L("첫차의 손님들","Passengers of the First Bus"),title:L("관악의 나침반","Compass of Gwanak"),item:"goldticket",xp:175,
  intro:L("새벽 첫 운행 전, 운전석 위에 낡은 회수권 한 장이 놓여 있다. 뒷면엔 '정문에서 학관, 도서관까지 첫 손님 셋의 하루를 태워 주세요'라고 적혀 있다.","Before the first dawn run, an old bus ticket sits on the driver's seat. On the back: 'Carry the day's first three passengers from the Main Gate to the Student Center and Library.'"),
  steps:[
   {at:gate,title:L("정문 정류장에서 첫 손님 맞이","Greet the first passenger at the Main Gate stop"),txt:L("새벽 출근하는 조리원이 버스에 오른다. \"기사님, 오늘도 첫차네요! 학관 아침 국이 맛있을 거예요.\"","A cafeteria cook boards for the dawn shift. \"Driver, first bus again today! Morning soup at the Student Center will be great.\"" )},
   {at:()=>G.SU,title:L("학생회관 앞에서 아침 배식 응원","Cheer on morning service at the Student Center"),btn:L("조리실 창문에 손 흔들기","Wave at the kitchen window"),txt:L("김이 모락모락 나는 식당에서 따뜻한 보리차 한 병을 건네받았다.","From the steaming kitchen window, they hand you a warm bottle of barley tea.")},
   {at:()=>G.LIB,title:L("중앙도서관 앞에 고시생 내려 주기","Drop off the exam student at the Central Library"),btn:L("도서관 로비 시계 맞추기","Sync watch with the library lobby clock"),txt:L("첫 열람실 불을 켜러 가는 학생이 꾸벅 인사한다. 셔틀이 달리는 한 관악의 아침은 늦지 않는다!","A student heading in to turn on the first reading-room light bows deeply. As long as the shuttle runs, Gwanak's morning is never late!")}]},
 cook:{id:"secretbroth",name:L("천 원의 비밀 육수","The Thousand-Won Secret Broth"),title:L("새벽 국자의 주인","Master of the Dawn Ladle"),item:"silverladle",xp:175,
  intro:L("학생회관 조리실 찬장 뒤에서 '천원의 아침 첫날 레시피' 노트가 나왔다. 마지막 재료 한 줄만 잉크가 번져 있다.","Behind the Student Center kitchen cupboard turns up the 'Day-One 1,000-Won Breakfast Recipe' notebook. Only the final ingredient line is smudged."),
  steps:[
   {at:()=>G.SU,title:L("학생회관 조리실에서 레시피 노트 살피기","Examine the recipe notebook in the Student Center kitchen"),btn:L("첫날 레시피 노트 읽기","Read day-one recipe note"),txt:L("'새벽 공기를 마시고 온 사람에게 물어볼 것. 정문 첫차 기사님이 기억함.'","'Ask someone who breathes the dawn air. The Main Gate first-bus driver remembers.'")},
   {at:gate,title:L("정문 정류장에서 첫차 기사님께 묻기","Ask the first-bus driver at the Main Gate stop"),txt:L("\"아, 그날? 약수정 위쪽 산바람 쐬고 말린 다시마랑 무를 넣었지. 속이 확 풀리는 맛이었어.\"","\"Ah, that morning? They used kelp and radish dried in the mountain breeze above Yaksujeong. Warmed you right up.\"" )},
   {at:()=>G.SU,title:L("학생회관 주방에서 첫날 국 끓여 내기","Simmer the day-one soup in the Student Center kitchen"),btn:L("비법 육수로 아침 국 끓이기","Simmer morning soup with the secret broth"),txt:L("배식 줄 끝에서 '오늘 국물 진짜 깊다!'는 소리가 들린다. 돌아온 빈 식판들이 반짝인다!","From the end of the line comes, 'Today's broth is incredible!' The returned empty trays shine!")}]},
 exchange:{id:"letterhome",name:L("두 언어로 쓴 엽서","Postcard in Two Languages"),title:L("국경 없는 관악인","Borderless Gwanakian"),item:"stamppass",xp:170,
  intro:L("관악사 우편함에 고향 친구의 엽서가 왔다. '네가 지내는 캠퍼스의 가장 좋은 순간 세 가지를 답장으로 보내 줘!'","A postcard from a friend back home arrives in your Gwanaksa mailbox: 'Send me back the three best moments of your campus!'"),
  steps:[
   {at:dorm,title:L("관악사에서 엽서와 펜 챙기기","Pack postcard and pen at Gwanaksa Dorm"),btn:L("우편함 엽서 읽기","Read mailbox postcard"),txt:L("첫 번째 순간은 사람들이 모이는 연못, 자하연에서 찾기로 했다.","You decide to find the first moment at Jahayeon Pond, where everyone gathers.")},
   {at:area("자하연"),title:L("자하연에서 첫 문장 적기","Write the first sentence at Jahayeon"),txt:L("벤치에 앉아 한국어와 모국어로 한 줄씩 적었다. 지나가던 학생이 맞춤법을 다정하게 봐 주었다.","Sitting on a bench, you write one line in Korean and one in your native tongue. A passing student kindly checks your spelling.")},
   {talk:"fresh",title:L("새내기에게 가장 좋아하는 한국어 단어 묻기","Ask a freshman their favorite Korean word"),txt:L("\"저는 '같이'요! '같이 밥 먹자' 할 때 제일 많이 쓰거든요.\" 엽서 마지막 줄이 완성됐다!","\"Mine is 'gachi'—together! We say it all the time for 'let's eat together.'\" The last line of your postcard is complete!")}]},
 gosi:{id:"redpen",name:L("3층 창가의 붉은 만년필","The Red Fountain Pen by the 3rd-Floor Window"),title:L("흔들리지 않는 합격생","Unwavering Examinee"),item:"luckywatch",xp:180,
  intro:L("중앙도서관 단골 자리에 누군가 낡은 만년필과 쪽지를 두고 갔다. '합격하고 떠납니다. 이 자리의 다음 주인에게 세 가지 휴식을 권합니다.'","At your regular Central Library seat, someone left an old fountain pen and a note: 'I passed and am moving on. To the next owner of this desk, I recommend three brief rests.'"),
  steps:[
   {at:()=>G.LIB,title:L("중앙도서관 열람실에서 쪽지 확인","Check the note in the Central Library reading room"),btn:L("선배의 쪽지 펼치기","Unfold the senior's note"),txt:L("'첫째, 막힐 때는 자하연 물소리를 3분만 들을 것. 둘째, 학생회관에서 따뜻한 밥을 챙겨 먹을 것.'","'First, when stuck, listen to Jahayeon's water for three minutes. Second, eat a warm meal at the Student Center.'")},
   {at:area("자하연"),title:L("자하연에서 머릿속 비우기","Clear your mind at Jahayeon"),txt:L("물결을 바라보자 안 외워지던 조문 세 줄이 저절로 정리된다.","Watching the ripples, three stubborn clauses organize themselves in your head.")},
   {at:()=>G.SU,title:L("학생회관에서 든든하게 챙겨 먹기","Have a hearty meal at the Student Center"),btn:L("따뜻한 국물과 밥 먹기","Eat warm soup and rice"),txt:L("다시 도서관 자리로 돌아갈 힘이 찼다. 만년필 끝에 당신의 다짐을 적었다!","Strength returns to head back to your library desk. You write your own vow with the fountain pen!")}]},
 alum:{id:"timecapsule",name:L("이십 년 만의 타임캡슐","Twenty-Year Time Capsule"),title:L("관악의 다리","Bridge of Gwanak"),item:"goldring",xp:175,
  intro:L("동기 단톡방에 옛 사진 한 장이 올라왔다. '졸업 날 버들골이랑 도서관 사이에 묻어 둔 필름통 기억나냐?'","An old photo pops up in the class group chat: 'Remember the film canister we buried between Budeulgol and the Library on graduation day?'"),
  steps:[
   {at:()=>G.LIB,title:L("중앙도서관 옛 계단 자리 살피기","Check the old steps by the Central Library"),btn:L("옛 사진 속 각도 맞추기","Match the angle from the old photo"),txt:L("관정관이 들어서며 풍경은 바뀌었지만, 계단 옆 은행나무 위치는 그대로다. '나무에서 버들골 쪽 스무 걸음.'","The Kwanjeong wing changed the view, but the ginkgo tree beside the steps is still there: 'Twenty paces toward Budeulgol from the tree.'")},
   {at:area("버들골"),title:L("버들골 나무 그늘에서 필름통 찾기","Find the film canister under the Budeulgol trees"),txt:L("작은 양철 상자 안에 스무 살 시절 우리가 적은 '서른 살의 나에게' 쪽지들이 고스란히 들어 있다.","Inside a small tin box lie the 'To Myself at Thirty' notes your group wrote at twenty.")},
   {at:()=>G.SU,title:L("학생회관에서 후배들을 위해 기부함 채우기","Fill the donation box for juniors at the Student Center"),btn:L("천원의 식사 응원 쪽지 넣기","Drop a cheering note in the meal box"),txt:L("그때 선배들에게 받았던 밥값을 오늘 후배들의 아침으로 돌려주었다. 마음이 꽉 찬다!","You pay forward the meals your seniors once bought you into breakfast for today's juniors. Your heart feels full!")}]},
 visitor:{id:"futureid",name:L("미리 적어 본 학번","A Student ID Written in Advance"),title:L("내일의 입학생","Tomorrow's Freshman"),item:"wishbadge",xp:165,
  intro:L("견학 안내 책자 사이에 빈 학생증 모양 책갈피가 끼어 있다. 캠퍼스 세 곳의 도장을 모으면 기념품으로 바꿀 수 있다고 한다.","Tucked inside the tour booklet is a blank student-ID bookmark. Collect stamps from three campus spots to trade it for a keepsake."),
  steps:[
   {at:gate,title:L("정문 '샤' 조형물 앞에서 첫 도장","First stamp in front of the Main Gate 'Sha'"),txt:L("'국립 서울 대학교'의 ㄱ, ㅅ, ㄷ을 본뜬 열쇠 모양 도장이 선명하게 찍혔다.","A key-shaped stamp modeled after the Korean initials ㄱ, ㅅ, ㄷ of the gate presses cleanly onto the card.")},
   {at:()=>G.LIB,title:L("중앙도서관 로비에서 두 번째 도장","Second stamp in the Central Library lobby"),btn:L("견학 기념 스탬프 찍기","Press tour commemorative stamp"),txt:L("열람실로 들어가는 대학생들의 뒷모습을 보니 가슴이 두근거린다.","Watching college students walk into the reading rooms makes your heart beat faster.")},
   {at:()=>G.SU,title:L("학생회관에서 예비 학번 적기","Write your future class year at the Student Center"),btn:L("책갈피에 목표 학번 적기","Write target class year on the bookmark"),txt:L("책갈피 이름 칸에 내 이름을 적었다. 언젠가 진짜 학생증으로 이 정문을 다시 지나리라!","You write your name on the bookmark's ID line. One day you'll walk through the Main Gate with the real thing!")}]},
 resident:{id:"lostball",name:L("보리가 물어 온 옛 공","The Old Ball Bori Brought Back"),title:L("관악의 좋은 이웃","Good Neighbor of Gwanak"),item:"dogbell",xp:170,
  intro:L("아침 산책길에 강아지가 수풀에서 이니셜이 적힌 낡은 야구공 하나를 물어 왔다. '1989 관악 야구부'라는 글씨가 희미하다.","On your morning walk, your dog trots out of the bushes with an old baseball marked '1989 Gwanak Baseball Club.'"),
  steps:[
   {at:area("버들골"),title:L("버들골 산책로에서 공에 적힌 단서 확인","Check the clue on the ball along the Budeulgol path"),txt:L("공 가죽에 '박물관 옆 느티나무'라는 글씨가 남아 있다. 강아지가 꼬리를 흔들며 앞장선다.","Faint ink on the leather reads 'Zelkova tree by the Museum.' Your dog wags its tail and leads the way.")},
   {at:bld(/^박물관$/),title:L("박물관 앞에서 산책 나온 노교수님 만나기","Meet the retired professor walking by the Museum"),btn:L("야구공 보여 드리기","Show the old baseball"),txt:L("\"허허, 삼십 년 전 홈런 공이 여기 있었구먼! 우리 강아지 덕에 청춘을 다시 만났네.\"","\"Aha, our home-run ball from thirty years ago was right here! Thanks to your pup, I've met my youth again.\"" )},
   {at:area("자하연"),title:L("자하연 그늘에서 강아지에게 간식 주기","Give your dog a treat in the shade of Jahayeon"),txt:L("담장 없는 캠퍼스는 학교이자 동네의 공원이다. 강아지가 기분 좋게 짖었다!","A wall-free campus is both a university and a neighborhood park. Your dog gives a happy bark!")}]},
 cat:{id:"sunspot",name:L("세 고양이의 햇살 회의","Three Cats' Sunshine Council"),title:L("자하연 대장냥","Boss Cat of Jahayeon"),item:"catbell",xp:170,
  intro:L("자하연 치즈, 버들골 까망, 중도 삼색이가 일 년에 한 번 가장 따뜻한 낮잠 자리를 정하는 날이다.","Today is the once-a-year council where Cheese of Jahayeon, Kkamang of Budeulgol, and Samsaek of the Library pick the warmest nap spot."),
  steps:[
   {at:area("자하연"),title:L("자하연 돌담에서 치즈와 코 인사","Nose-boop Cheese on the Jahayeon stone wall"),txt:L("치즈가 수염을 실룩이며 알려 준다. '오늘 해는 도서관 계단 쪽이 먼저 따뜻해진다옹.'","Cheese twitches its whiskers: 'Today the sun warms the Library steps first, meow.'")},
   {at:area("버들골"),title:L("버들골 잔디에서 까망이 부르기","Call Kkamang on the Budeulgol lawn"),txt:L("까망이가 기지개를 켜며 합류한다. 세 마리가 줄지어 걸으면 사람들도 길을 비켜 준다!","Kkamang stretches and joins in. When three cats march in a row, even humans yield the path!")},
   {at:area("자하연"),title:L("자하연 볕 좋은 자리에서 둥글게 낮잠","Curl up for a sunny nap at Jahayeon"),txt:L("학생들이 조용히 발소리를 죽이고 지나간다. 평화로운 관악의 오후다!","Students tiptoe past so as not to wake you. Another peaceful afternoon in Gwanak!")}]},
 duck:{id:"pondpeace",name:L("연못의 평화 조약","Peace Treaty of the Pond"),title:L("자하연 평화 대사","Ambassador of Jahayeon"),item:"duckfeather",xp:170,
  intro:L("자하연 물 밑 잉어들과 물 위 오리들 사이에 작은 오해가 생겼다. 공대 로봇 오리 친구들까지 함께 모여 연못 회의를 열기로 했다.","A small misunderstanding arose between the carp below and the ducks above. Together with the robot duck friends, it's time for a pond summit."),
  steps:[
   {at:area("자하연"),title:L("자하연 물가에서 잉어들 이야기 듣기","Listen to the carp by the Jahayeon water's edge"),txt:L("잉어들이 뻐끔거린다. '사람들이 던진 과자 부스러기 때문에 물이 흐려져서 그랬어.'","The carp bubble up: 'Crumbs people threw in made the water cloudy, that's why we were grumpy.'")},
   {at:eng302,title:L("302동 앞 연못 안내판 문구 살피기","Check the pond sign draft in front of Bldg 302"),btn:L("공대 동아리 안내판 확인","Check engineering club sign"),txt:L("꽥꽥공작소 학생들이 '오리와 잉어에게 사람 음식을 주지 마세요' 나무 팻말을 다듬고 있다.","Quack Quack Workshop students are sanding a wooden sign: 'Please do not feed human food to the ducks and carp.'")},
   {at:area("자하연"),title:L("자하연으로 돌아와 평화의 물결 그리기","Return to Jahayeon and draw a ripple of peace"),txt:L("오리와 로봇 오리, 잉어가 나란히 원을 그리며 헤엄친다. 자하연에 평화가 찾아왔다!","Ducks, robot ducks, and carp swim in a gentle circle side by side. Peace returns to Jahayeon!")}]},
 pungsu:{id:"fiveveins",name:L("관악 오행과 여섯 번째 기운","Five Elements and the Sixth Warmth"),title:L("관악 대지관","Grand Geomancer of Gwanak"),item:"jadecompass",xp:190,
  intro:L("정문 할아버지가 오래된 패철을 건네며 말한다. '금, 수, 목, 토, 화 다섯 지맥을 이으면 마지막 여섯 번째 기운이 무엇인지 알게 될 걸세.'","The old man at the Main Gate hands you an antique compass: 'Link the five veins of Metal, Water, Wood, Earth, and Fire, and you will see what the sixth energy truly is.'"),
  steps:[
   {at:gate,title:L("정문(金)과 자하연(水)의 물길 맞추기","Align the flow between Main Gate (Metal) and Jahayeon (Water)"),txt:L("정문 열쇠 조형물의 차가운 금기(金氣)가 자하연의 맑은 수기(水氣)로 이어진다.","The cool Metal energy of the key-shaped Main Gate flows into the clear Water energy of Jahayeon.")},
   {at:()=>G.LIB,title:L("중앙도서관(木)의 등불 기운 살피기","Read the lamp energy at the Central Library (Wood)"),btn:L("열람실 불빛과 패철 대조","Compare reading-room lights with compass"),txt:L("밤낮으로 책을 읽는 사람들의 숨결이 나무처럼 자라 산의 화기(火氣)를 다독이고 있다.","The breath of readers day and night grows like Wood, soothing the mountain's fiery spirit.")},
   {at:area("버들골"),title:L("버들골(土)에서 여섯 번째 기운 깨닫기","Realize the sixth energy at Budeulgol (Earth)"),txt:L("잔디 위에서 웃고 밥 먹고 이야기하는 사람들의 '온기'! 봉인은 돌이 아니라 사람이 채우는 것이었다.","The warmth of people laughing, eating, and talking on the grass! The seal is filled not by stone, but by people.")}]}
};
const ITEMS_ADD={cheesefur:{n:"치즈 털 뭉치",slot:"acc",fx:{LUK:3,CHA:1},d:"고양이 탐정의 증표. 운 +3, 매력 +1"},
 oscillo:{n:"휴대용 오실로스코프",slot:"acc",fx:{INT:4},d:"유령을 잡은 장비. 지능 +4"},
 chalk:{n:"황금 분필",slot:"acc",fx:{CHA:4},d:"참스승의 분필. 매력 +4"},
 sealbox:{n:"직인 보관함 열쇠",slot:"acc",fx:{CHA:2,LUK:2},d:"전설의 주무관. 매력, 운 +2"},
 oldmap:{n:"산악부 옛 지도",slot:"acc",fx:{STA:3,LUK:2},d:"관악산 보물꾼. 체력 +3, 운 +2"},
 thermobag:{n:L("보온 배달 파우치","Thermal Delivery Pouch"),slot:"acc",fx:{STA:2,LUK:2},d:L("식지 않는 배달통의 증표. 체력 +2, 운 +2","Keepsake of the Never-Cold Bag. STA +2, LUK +2")},
 brasskey:{n:L("1995년 순찰 황동열쇠","1995 Patrol Brass Key"),slot:"acc",fx:{STA:2,CHA:2},d:L("새벽의 등불 증표. 체력 +2, 매력 +2","Keepsake of the Dawn Lantern. STA +2, CHA +2")},
 goldticket:{n:L("첫차 황금 회수권","First-Bus Golden Ticket"),slot:"acc",fx:{STA:2,LUK:2},d:L("관악의 나침반 증표. 체력 +2, 운 +2","Keepsake of Gwanak's Compass. STA +2, LUK +2")},
 silverladle:{n:L("은빛 국자 브로치","Silver Ladle Brooch"),slot:"acc",fx:{STA:2,CHA:2},d:L("새벽 국자의 주인 증표. 체력 +2, 매력 +2","Keepsake of the Dawn Ladle. STA +2, CHA +2")},
 stamppass:{n:L("세계 우표 여권케이스","World Stamp Passport Case"),slot:"acc",fx:{CHA:3,LUK:1},d:L("국경 없는 관악인 증표. 매력 +3, 운 +1","Keepsake of the Borderless Gwanakian. CHA +3, LUK +1")},
 luckywatch:{n:L("3층 창가의 만년필","3rd-Floor Window Fountain Pen"),slot:"acc",fx:{INT:3,STA:1},d:L("흔들리지 않는 합격생 증표. 지능 +3, 체력 +1","Keepsake of the Unwavering Examinee. INT +3, STA +1")},
 goldring:{n:L("타임캡슐 필름 열쇠고리","Time-Capsule Film Keyring"),slot:"acc",fx:{CHA:2,LUK:2},d:L("관악의 다리 증표. 매력 +2, 운 +2","Keepsake of the Bridge of Gwanak. CHA +2, LUK +2")},
 wishbadge:{n:L("예비 새내기 명찰","Future Freshman Badge"),slot:"acc",fx:{LUK:3,INT:1},d:L("내일의 입학생 증표. 운 +3, 지능 +1","Keepsake of Tomorrow's Freshman. LUK +3, INT +1")},
 dogbell:{n:L("산책 강아지 방울","Walking Pup Bell"),slot:"acc",fx:{STA:2,CHA:2},d:L("관악의 좋은 이웃 증표. 체력 +2, 매력 +2","Keepsake of the Good Neighbor. STA +2, CHA +2")},
 catbell:{n:L("햇살 방울 목걸이","Sunshine Bell Collar"),slot:"acc",fx:{LUK:3,CHA:1},d:L("자하연 대장냥 증표. 운 +3, 매력 +1","Keepsake of the Boss Cat. LUK +3, CHA +1")},
 duckfeather:{n:L("자하연 평화의 깃털","Jahayeon Peace Feather"),slot:"acc",fx:{CHA:2,LUK:2},d:L("자하연 평화 대사 증표. 매력 +2, 운 +2","Keepsake of the Pond Ambassador. CHA +2, LUK +2")},
 jadecompass:{n:L("비취 패철","Jade Geomancy Compass"),slot:"acc",fx:{INT:2,LUK:3},d:L("관악 대지관의 증표. 지능 +2, 운 +3","Keepsake of the Grand Geomancer. INT +2, LUK +3")},
 goldtray:{n:"황금 식판",slot:"acc",fx:{STA:2,CHA:2,LUK:2},d:"반짝이 보물에서 나온 전설의 식판. 체력, 매력, 운 +2"},
 coupon:{n:"학식 무료 쿠폰",slot:"use",st:50,d:"체력 +50"}};

/* ───────── 이야기 연계(체인 공명 & 후속 전설 훅) ─────────
   앞선 역할 이야기를 끝낸 뒤 연결된 역할 이야기를 시작하거나 끝내면 공명 대사와 보너스를 주고,
   역할 이야기를 마칠 때 그 테마를 잇는 캠퍼스 전설(Legends)을 자동으로 안내한다. */
const STORY_CHAIN={
 student:{prev:"cat",next:"grad",leg:"catcare",echo:L("치즈를 찾으며 사귄 고양이들과의 인연이 캠퍼스 생활에 온기를 더한다.","Your bond with the campus cats adds warmth to your journey.")},
 grad:{prev:"student",next:"prof",leg:"labnote_c",echo:L("새내기 시절 캠퍼스를 누비던 발걸음이 연구실의 긴 밤을 버티게 해 준다.","The footsteps from your freshman days help you endure the long lab nights.")},
 prof:{prev:"grad",next:"alum",leg:"anon_scholarship",echo:L("새벽 4시 연구실에서 겪었던 막막함을 기억하기에, 학생의 빈 이름 칸을 그냥 지나치지 못했다.","Remembering your own 4 AM lab struggles, you couldn't overlook the student's blank name line.")},
 staff:{prev:"guard",next:"cook",leg:"rainbow",echo:L("밤을 지키는 지킴이의 일지를 본 적이 있어, 행정관의 오래된 대장 한 줄도 허투루 보이지 않는다.","Having seen the night guard's log, not a single line in the Admin ledger feels trivial.")},
 hiker:{prev:"resident",next:"pungsu",leg:"tiger",echo:L("동네 산책길에서 익힌 발걸음이 관악산 능선 옛 지도의 숨은 길로 이어진다.","Your neighborhood walk footsteps lead naturally onto the old ridge map's hidden trail.")},
 rider:{prev:"grad",next:"guard",leg:"sem_rider",echo:L("새벽 4시 유령 데이터를 잡던 그 연구실에 오늘은 라이더가 되어 따뜻한 국밥을 배달한다!","Tonight, as a rider, you deliver hot soup to the very lab where you once hunted the 4 AM ghost data!")},
 guard:{prev:"rider",next:"staff",leg:"labnote_a",echo:L("방금 라이더에게 받은 따뜻한 국밥 한 그릇이 새벽 순찰길을 든든하게 데워 준다.","The warm soup delivered by the rider keeps your dawn patrol route cozy.")},
 driver:{prev:"cook",next:"visitor",leg:"mitten_a",echo:L("새벽 조리실의 불빛을 알고 있기에 첫차의 핸들을 잡는 손에 힘이 들어간다.","Knowing the dawn kitchen lights gives strength to your hands on the first-bus wheel.")},
 cook:{prev:"driver",next:"student",leg:"cheonwon",echo:L("첫차 기사님이 전해 준 새벽 바람 이야기 덕분에 천 원의 아침 첫날 국물 맛을 되찾았다!","Thanks to the first-bus driver's dawn-breeze story, you restored the day-one broth flavor!")},
 exchange:{prev:"student",next:"visitor",leg:"mitten_b",echo:L("먼저 사귀어 둔 캠퍼스 친구들 덕분에 두 언어로 쓰는 엽서가 막힘없이 채워진다.","Thanks to the campus friends you've already made, your bilingual postcard flows effortlessly.")},
 gosi:{prev:"student",next:"alum",leg:"dorazi_love",echo:L("도서관 창가에서 치즈의 쪽지를 찾던 눈썰미로 선배가 남긴 만년필 쪽지를 단번에 발견했다.","With the sharp eyes that once found Cheese's note by the library window, you spot the senior's fountain-pen letter right away.")},
 alum:{prev:"prof",next:"visitor",leg:"couple_return",echo:L("참스승으로 추천서를 쓰던 마음 그대로, 이십 년 전 선배들에게 받은 사랑을 후배들에게 돌려준다.","With the same heart that wrote a scholarship letter as a professor, you pay forward the love you received twenty years ago.")},
 visitor:{prev:"alum",next:"student",leg:"sem_visitor",echo:L("동문 선배들이 남긴 타임캡슐 이야기를 들으니, 책갈피에 적는 예비 학번이 더욱 뜻깊다.","Hearing of the alumni time capsule makes writing your future class year on the bookmark feel even more meaningful.")},
 resident:{prev:"cat",next:"hiker",leg:"oldestball",echo:L("캠퍼스 동물들의 길목을 이미 알고 있어 강아지 보리가 물어 온 옛 야구공의 주인을 금방 찾았다.","Already knowing the animals' paths, you quickly trace the owner of the old baseball your pup found.")},
 cat:{prev:"student",next:"duck",leg:"catcare",echo:L("치즈를 찾아 버들골까지 왔던 그 다정한 발걸음을 이제는 고양이의 시선으로 직접 걷는다.","You now walk from a cat's own eyes along the gentle path that once searched for Cheese all the way to Budeulgol.")},
 duck:{prev:"cat",next:"pungsu",leg:"robo_duck",echo:L("자하연 돌담의 고양이들과 인사를 나눈 덕분에 오리와 잉어, 로봇 오리의 평화 회의가 순조롭다.","Having greeted the cats on the Jahayeon wall, the peace summit between ducks, carp, and robot ducks goes smoothly.")},
 pungsu:{prev:"hiker",next:"student",leg:"fire",echo:L("관악산 능선 꼭대기까지 올라 본 발걸음이 다섯 지맥과 사람들의 온기를 하나로 잇는다!","Footsteps that reached Gwanaksan's highest ridge now bind the five veins and people's warmth into one!")}
};

/* ───────── 이야기 진행 ───────── */
const story=()=>S.story&&STORIES[S.story.role];
function curStep(){const st=story();return st?st.steps[S.step]:null;}
function target(step){if(!step||step.talk)return null;try{return step.at();}catch(_){return null;}}
function syncQuest(){const P=G.P;P.quests=P.quests.filter(q=>!(q.rpg&&q.kind==="story"));const st=story(),sp=curStep();if(!st||!sp)return;
  const t=target(sp);const q={rpg:true,kind:"story",type:"rpg",target:t||{c:[P.x,P.z],top:-999,label:""},title:`📖 ${st.name} ${S.step+1}/${st.steps.length}: ${sp.title}`,from:{name:"이야기",rel:0},done:false};
  if(sp.talk)q.target={get c(){const n=G.npcs.find(n=>n.vis&&n.arch===sp.talk)||G.npcs.find(n=>n.arch===sp.talk&&n.loc&&n.loc.c);return n?(n.vis?[n.x,n.z]:[n.loc.c[0],n.loc.c[1]]):(G.SU?G.SU.c:[P.x,P.z]);},get top(){const n=G.npcs.find(n=>n.vis&&n.arch===sp.talk)||G.npcs.find(n=>n.arch===sp.talk&&n.loc&&n.loc.c);return n?(n.vis?G.hAt(n.x,n.z)-8:n.loc.top):-999;},label:sp.talk,point:true};
  P.quests.unshift(q);G.markSide();}
function startStory(role){const st=STORIES[role];if(!st||S.done.has(st.id))return;S.story={role};S.step=0;syncQuest();
  if(QUIET)return;try{G.toast(L("📖 이야기 시작: {s}","📖 Story started: {s}").replace("{s}",st.name));}catch(_){}}
function advance(){const role=S.story&&S.story.role,st=story(),sp=curStep();if(!st||!sp)return;S.step++;A.R.log.push(`이야기 ${st.name}: ${sp.title}`);
  window.RPG._.xp(25,"이야기");
  if(st.id==="ghost"&&S.step===st.steps.length)A.stat("paper",20,0,100);
  const last=S.step>=st.steps.length;
  const ch=role&&STORY_CHAIN[role],prevSt=ch&&ch.prev&&STORIES[ch.prev],nxSt=ch&&ch.next&&STORIES[ch.next];
  const linked=prevSt&&S.done.has(prevSt.id);
  let chainHTML="";
  if(last){
    if(linked){window.RPG._.xp(45,L("이야기 공명","Story resonance"));G.P.rep+=1;chainHTML+=`<p class="note">🔗 <b>${E(L("이야기 공명 보너스","Story Resonance Bonus"))}</b> (${E(prevSt.name)}) — ${E(L("앞선 이야기에서 이어진 인연! (+45 XP, 인맥 +1)","A bond carried over from an earlier story! (+45 XP, Connections +1)"))}</p>`;}
    if(nxSt&&!S.done.has(nxSt.id)){const nxRole=A.ROLES&&A.ROLES[ch.next];chainHTML+=`<p class="note">➡️ ${E(L("이어지는 이야기","Connected Story"))}: <b>${E(nxRole?nxRole.icon+" "+nxRole.name:ch.next)} — 「${E(nxSt.name)}」</b></p>`;}
    if(ch&&ch.leg&&window.Legends){try{const lg=(Legends.L&&Legends.L.legends||[]).find(x=>x.id===ch.leg);if(lg&&!Legends.S.done[lg.id]){Legends.start(lg.id);chainHTML+=`<p class="note">🌙 ${E(L("후속 전설이 열렸어요","A follow-up legend has opened"))}: <b>${E(lg.name)}</b></p>`;}}catch(_){}}
    try{if(window.CoreLoop&&CoreLoop.addPts)CoreLoop.addPts(1,L("역할 이야기","Role story"));}catch(_){}
    if(S.done.size+1>=3)giveTitle(L("관악 연대기 작가","Chronicler of Gwanak"));
    if(S.done.size+1>=8)giveTitle(L("열두 삶의 이야기꾼","Storyteller of Twelve Lives"));
  }
  const html=`<p>${E(sp.txt)}</p>`+(last?`<p><b>이야기 완료!</b> 칭호 「${E(st.title)}」, 장비 <b>${E(ITEMS_ADD[st.item].n)}</b></p>${chainHTML}`:`<p class="note">다음: ${E(st.steps[S.step].title)}</p>`);
  if(last){S.done.add(st.id);S.story=null;giveTitle(st.title);WX._.give(st.item,true);window.RPG._.xp(st.xp,"이야기 완료");G.badge("story_"+st.id,st.name+" 완료");G.post("관악당봇",`'${st.name}' 이야기를 끝낸 사람이 나왔습니다`);}
  syncQuest();return html;}
function showStep(html,back){G.cardOpen("📖 "+(story()?story().name:"이야기"),"",html);G.act("계속",back||G.closeCard,true);}
function giveTitle(t){if(!S.titles.includes(t))S.titles.push(t);S.title=t;setTag();G.toast("칭호 획득: "+t);}
function setTag(){const P=G.P;for(const ch of [...P.obj.children])if(ch.isSprite){P.obj.remove(ch);window.Labels?.releaseMe?.(ch);}const ro=A.roleOf();
  const cr=(()=>{try{return window.Scores&&Scores.crown&&Scores.crown()?"👑 ":"";}catch(_){return "";}})();const tag=G.makeLabel(cr+"나, "+ro.tag+(S.title&&!(window.UIOpt&&!UIOpt.titleOn())?", "+S.title:""));tag.scale.multiplyScalar(0.4);tag.position.y=3.0;P.obj.add(tag);window.Labels&&Labels.register("me",tag);}

/* ───────── 관악 운세 (하루 한 번, 오늘의 버프) ───────── */
const FORTUNES=[
 {g:"대길",t:"모든 일이 술술. 오늘 얻는 경험치 1.5배",xp:1.5},
 {g:"길",t:"관악의 기운이 함께한다. 경험치 1.2배",xp:1.2},
 {g:"학식운",t:"오늘 학식이 유난히 맛있다. 체력 +30",st:30},
 {g:"재물운",t:"코트 주머니에서 잊고 있던 돈을 찾았다. 관악페이 +5,000원",pay:5000},
 {g:"보물운",t:"오늘 반짝이 보물이 가까운 곳에 나타난다",near:true},
 {g:"인연운",t:"오늘 만나는 사람과 금방 친해진다. 인맥 +2",rep:2},
 {g:"평",t:"평범한 하루. 평범함이 최고다. 체력 +10",st:10},
 {g:"소길",t:"셔틀이 딱 맞춰 온다는 예감. 경험치 1.1배",xp:1.1},
 {g:"흉",t:"오르막에 주의. 대신 오늘 보스전에서 치명타가 잘 터진다",luck:0.1}];
function rollFortune(){const f=pk(FORTUNES);S.fortune=f;S.fday=G.dayIdx();const P=G.P;if(f.st)A.st(f.st);if(f.pay)P.pay+=f.pay;if(f.rep)P.rep+=f.rep;
  spawnShiny(f.near);
  if(QUIET)return;try{G.toast(L("🔮 오늘의 운세: {s}","🔮 Today's fortune: {s}").replace("{s}",f.g+", "+f.t));}catch(_){}}

/* ───────── 반짝이 보물 ───────── */
let shinyMesh=null;
function clearShiny(){
  if(!shinyMesh)return;
  shinyMesh.removeFromParent();
  for(const c of shinyMesh.children){c.geometry.dispose();c.material.dispose();}
  shinyMesh=null;
}
function spawnShiny(near){const P=G.P;clearShiny();
  let x,z;if(near){const a=rr()*6.28,r=60+rr()*90;x=P.x+Math.cos(a)*r;z=P.z+Math.sin(a)*r;}else{const b=pk(G.NAMED);const d=G.NODES[b.door]||[b.c[0],b.c[1]];x=d[0]+(rr()-.5)*30;z=d[1]+(rr()-.5)*30;}
  if(G.buildingAt(x,z,2)){const f=G.freeSpot(x,z,x+1,z);x=f[0];z=f[1];}
  const g=new THREE.Group();const m=new THREE.Mesh(new THREE.OctahedronGeometry(0.7,0),new THREE.MeshBasicMaterial({color:"#ffd34d"}));m.position.y=1.4;g.add(m);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.1,0.08,6,24),new THREE.MeshBasicMaterial({color:"#fff1a8"}));ring.rotation.x=Math.PI/2;ring.position.y=0.1;g.add(ring);
  g.position.set(x,G.hAt(x,z),z);G.scene.add(g);shinyMesh=g;S.shiny=[x,z];S.shinyDay=G.dayIdx();}
const LOOT=[["coupon",3],["goldtray",1],["americano",3],["kimbap",3],["energy",2],["cash",3],["xp",3]];
function openShiny(){S.shiny=null;clearShiny();S.found++;
  const tot=LOOT.reduce((a,l)=>a+l[1],0);let r=rr()*tot,pick=LOOT[0][0];for(const [k,w] of LOOT){if((r-=w)<0){pick=k;break;}}
  if(pick==="goldtray"&&(WX._.W.bag.includes("goldtray")||Object.values(WX._.W.eq).includes("goldtray")))pick="cash";
  let msg;if(pick==="cash"){const n=pk([3000,5000,10000]);G.P.pay+=n;msg=`관악페이 ${n.toLocaleString()}원`;}else if(pick==="xp"){window.RPG._.xp(60,"보물");msg="경험치 60";}else{WX._.give(pick,true);msg=(WX._.ITEMS[pick]||ITEMS_ADD[pick]).n+(pick==="goldtray"?" ✨전설✨":"");}
  window.RPG._.xp(15);G.toast("반짝이 보물: "+msg);if(S.found===3)G.badge("shiny3","보물 사냥꾼");if(pick==="goldtray")G.post("관악당봇","누군가 전설의 황금 식판을 찾았습니다");}

/* ───────── RPGX에 덧붙이기 ───────── */
function wait(){WX=window.RPGX;if(!WX){setTimeout(wait,50);return;}
  Object.assign(WX._.ITEMS,ITEMS_ADD);
  const base={...WX};const chain=(k,fn)=>{WX[k]=(...a)=>{let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  chain("start",role=>{G=window.__g;A=window.RPG._;setTag();startStory(role);if(S.fday!==G.dayIdx())rollFortune();});
  chain("newDay",()=>{if(!A)return;rollFortune();});
  /* 운세 배율. 앞서 붙은 배율(base.xpMul)이 있으면 곱한다(전에는 덮어써서 먼저 붙은 배율이 사라질 수 있었다) */WX.xpMul=(...a)=>((base.xpMul?base.xpMul(...a):1)||1)*((S.fortune&&S.fortune.xp&&S.fday===(G&&G.dayIdx()))?S.fortune.xp:1);
  const bl=base.luck;WX.luck=()=>(bl?bl():0)+(S.fortune&&S.fortune.luck?S.fortune.luck:0);
  chain("bcard",b=>{const sp=curStep();if(!sp)return;if(sp.talk){if(b===G.SU||b===G.LIB||(G.npcs||[]).some(n=>n.loc===b&&n.arch===sp.talk))G.act("📖 "+sp.title,()=>{const html=advance();showStep(html,()=>G.renderBuildingCard(b));},true);return;}if(!sp.btn||target(sp)!==b)return;G.act("📖 "+sp.btn,()=>{if(/1시간/.test(sp.btn))G.skipMinutes(60);const html=advance();showStep(html,()=>G.renderBuildingCard(b));},true);});
  chain("frame",()=>{if(!A||!G)return;const P=G.P;const sp=curStep();
    if(sp&&!sp.talk&&!sp.btn){const t=target(sp);if(t){const hit=t.point?Math.hypot(P.x-t.c[0],P.z-t.c[1])<(t.r||24)&&!P.inside:(P.inside===t||(!P.inside&&t.c&&Math.hypot(P.x-t.c[0],P.z-t.c[1])<28));if(hit){const html=advance();if(QUIET)G.toast("이야기 진행: "+sp.title);else A.R.queue.push(()=>showStep(html));}}}
    if(S.shiny&&!P.inside&&!P.riding&&Math.hypot(P.x-S.shiny[0],P.z-S.shiny[1])<4)openShiny();
    if(shinyMesh){shinyMesh.rotation.y+=0.03;shinyMesh.children[0].position.y=1.4+Math.sin(performance.now()/300)*0.2;}});
  chain("statusHTML",()=>`<h4 style="margin:6px 0 2px">이야기, 칭호</h4><p>${story()?`진행 중: ${E(story().name)} ${S.step}/${story().steps.length}`:"진행 중인 이야기 없음"}${S.titles.length?`, 칭호: ${S.titles.map(E).join(", ")}`:""}</p>${S.fortune?`<p class="note">오늘의 운세: ${E(S.fortune.g)}, ${E(S.fortune.t)}</p>`:""}`);
  const bs=base.statusHTML;WX.statusHTML=()=>(bs?bs():"")+`<h4 style="margin:6px 0 2px">이야기, 칭호</h4><p>${story()?`진행 중: ${E(story().name)} ${S.step}/${story().steps.length}`:"진행 중인 이야기 없음"} (${E(L("완료","Done"))} ${S.done.size}/${Object.keys(STORIES).length})${S.titles.length?`, 칭호: ${S.titles.map(E).join(", ")}`:""}</p>${S.fortune?`<p class="note">오늘의 운세: ${E(S.fortune.g)}, ${E(S.fortune.t)}, 찾은 보물 ${S.found}개</p>`:""}`;
  chain("storyTalk",t=>{const sp=curStep();if(!sp||!sp.talk||t.arch!==sp.talk)return;G.act("📖 "+sp.title,()=>{const html=advance();showStep(html);},true);});
  WX._story={S,STORIES,STORY_CHAIN,ITEMS_ADD,syncQuest,setTag,giveTitle,advance,startStory,spawnShiny,openShiny,rollFortune,curStep,target,FORTUNES};}
wait();
})();
