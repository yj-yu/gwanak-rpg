/* 개성 꾸미기 아이템 (cosmetics.js) — window.Cosmetics
   사용자 "캐릭터도 개성있는 아이템을 걸쳐서 개성을 표현할 수 있게 합시다".
   - 새 꾸미기 80가지를 옷장(custom.js) 슬롯에 더한다: 모자 15, 얼굴 8, 상의 7, 하의 4, 신발 5, 등 9, 손 13, 친구 7, 머리 위 효과 5, 발자국 7.
     캠퍼스 톤: 학과 점퍼(단과대 색), 이름만 쓴 학교 굿즈 티(로고 없음), 과탑 안경, 연구실 가운, 학위복(졸업 시즌), 축제 머리띠, 라이더 헬멧,
     데자와 캔, 학식 식판, 졸업 앨범, 등에 업은 오리 인형, 음대 악기 케이스, 장구, 관악산 다람쥐, 아기 멧돼지, 관악 요정 등.
   - 메시: assets.js makePerson의 고리(ASSETS.hooks)로 몸 뼈대에 맞춰 붙인다. 몸에 붙는 것(모자, 얼굴, 상의, 등, 친구, 효과)은 캐릭터마다
     한 메시로 합쳐(재질 하나 공유) 70m(품질 '낮음'은 35m) 밖에서는 숨기고, 손과 발 소품은 팔다리 메시에 합친다(그리기 호출이 늘지 않음).
     다른 사람 몸을 품질 '낮음'으로 만들 때(opt.lite)는 작은 장식을 빼고 실루엣만 남긴다.
   - 색: 모자는 모자 색, 등은 가방 색, 손, 친구, 효과, 얼굴 소품은 각자 염색 칸(custom.js CHAN). 염료 아이템 12가지(dye_*)는 한 번 쓰면 그 색이 영구로 열린다.
   - 얻는 길(항목마다 하나 이상): 처음부터, 상점(꾸미기 상자 cos_* 를 사면 가방에서 옷장으로 옮겨진다), 제작(items.js 레시피, 결과물 cr_cos_*),
     칭호(titles.js), 레벨, 전설(퀘스트) 수, 특정 전설, 랭킹(scores.js 'gwanak:rank' 순위), 희귀 드랍(아이템 드랍 때 낮은 확률), 계절(그 달에 접속하면 영구 획득), 역할.
   - 발자국: 걸으면 발밑에 모양이 남는다. 모양마다 InstancedMesh 하나(최대 48개), 내 것과 가까운 다른 사람 8명까지만.
     다른 사람 발자국은 look.acc 압축값(custom.js)에서 읽는다. 서버 프로토콜은 바꾸지 않았다.
   저장: localStorage "gwanak-cos-v1" {own:{id:1}, dye:{id:1}, rank} (gwanak* 이므로 함께하기 서버 저장에 실린다, 수백 바이트).
   API: window.Cosmetics = {ITEMS, info(id), owned(id), grant(id,why), dyeOk(id), giveDye(id), count(), preview(PV,trail), previewTick(PV), S} */
(function(){
"use strict";
if(window.Cosmetics)return;
const L=(k,e)=>{try{return window.I18N&&I18N.L?I18N.L(k,e):k;}catch(_){return k;}};
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const KEY="gwanak-cos-v1";
const ALL=/[?&]custom=all/.test(location.search);
let S={v:1,own:{},dye:{},rank:0,seen:{}};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
let saveT=0;const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}},300);};

/* ───────── 항목 ─────────
   [id, 슬롯, 아이콘, 이름, 등급(0~4), 얻는 길]
   얻는 길: free, shop:[상점 id, 값], craft:[제작대, 재료], title:칭호 id, lv, legend:전설 수, quest:전설 id, rank:순위 이내, drop:1, season:[달...], role:[역할...] */
const IT=[
 // 모자
 ["fband","hat","🎀",L("축제 머리띠","Festival headband"),2,{season:[5,9],shop:["souvenir",9000]}],
 ["riderhelm","hat","⛑️",L("라이더 헬멧","Rider helmet"),2,{role:["rider"],lv:8}],
 ["ducktop","hat","🐥",L("머리 위 오리 인형","Duck plush on head"),2,{craft:["club",{duck_down:2,fabric:2,yarn:1}]}],
 ["snowcap","hat","🧤",L("귀달이 털모자","Trapper hat"),1,{shop:["dorm_store",15000]}],
 ["visor","hat","🧢",L("선캡","Sun visor"),0,{shop:["coop",8000]}],
 ["frogcap","hat","🐸",L("개구리 모자","Frog hat"),3,{drop:1}],
 ["antenna","hat","📡",L("더듬이 머리띠","Antenna headband"),1,{craft:["eng",{wire:2,cell:1,bolt:1}]}],
 ["sprout","hat","🌱",L("새싹 머리핀","Sprout hairpin"),0,{free:1}],
 ["gat","hat","🎩",L("갓","Gat (traditional hat)"),3,{legend:10}],
 ["headlamp","hat","🔦",L("헤드랜턴","Headlamp"),2,{title:"night3"}],
 ["cherryband","hat","🌸",L("벚꽃 화관","Cherry blossom crown"),2,{season:[3,4],craft:["art",{petal:3,yarn:1}]}],
 ["ginkgoband","hat","🍂",L("은행잎 화관","Ginkgo leaf crown"),2,{season:[10,11],craft:["art",{ginkgo:4,yarn:1}]}],
 ["earmuff","hat","🎧",L("털 귀마개","Fluffy earmuffs"),1,{shop:["dorm_store",12000]}],
 ["sheephead","hat","🐑",L("양머리 수건","Sheep-head towel"),2,{title:"budlenap"}],
 ["propeller","hat","🚁",L("프로펠러 모자","Propeller cap"),3,{rank:20}],
 ["pdheadset","hat","🎧",L("속보 리포터 헤드셋","Breaking-news reporter headset"),2,{quest:"pd_news"}],
 ["roeband","hat","🦌",L("노루 귀 머리띠","Roe deer ear headband"),3,{quest:"roe_jump"}],
 // 얼굴
 ["topglass","face","🤓",L("과탑 안경","Top-of-class glasses"),3,{title:"gpa42"}],
 ["goggles","face","🥽",L("실험 고글","Lab goggles"),1,{craft:["eng",{reagent:1,wire:1,tape:1}]}],
 ["monocle","face","🧐",L("외알 안경","Monocle"),3,{lv:30}],
 ["starglass","face","🤩",L("별 모양 선글라스","Star sunglasses"),2,{shop:["souvenir",11000]}],
 ["bandaid","face","🩹",L("볼 반창고","Cheek bandage"),0,{free:1}],
 ["darkcircle","face","🥱",L("다크서클","Dark circles"),1,{title:"study600"}],
 ["freckles","face","🙂",L("주근깨","Freckles"),0,{free:1}],
 ["heartglass","face","😍",L("하트 안경","Heart glasses"),2,{shop:["souvenir",9000]}],
 // 상의
 ["deptjk","fit","🧥",L("학과 점퍼","Department jacket"),0,{free:1}],
 ["labgown","fit","🥼",L("연구실 가운","Lab gown"),2,{lv:12,role:["grad","prof"]}],
 ["gradgown","fit","🎓",L("학위복","Graduation gown"),3,{season:[2,8],lv:40}],
 ["windbrk","fit","🌬️",L("바람막이","Windbreaker"),1,{shop:["coop",39000]}],
 ["snutee","fit","👕",L("이름만 쓴 학교 굿즈 티","Name-only campus tee"),1,{shop:["souvenir",25000]}],
 ["knitvest","fit","🧶",L("니트 조끼","Knit vest"),2,{craft:["club",{yarn:4,fabric:1}]}],
 ["xmasknit","fit","🎄",L("크리스마스 스웨터","Holiday sweater"),2,{season:[12]}],
 // 직업 복장(custom.js 직업 복장 고정): 스님, 목사일 때 저절로 입고 잠긴다. 2단계부터 가사, 영대
 ["monkrobe","fit","🧘",L("회색 승복","Gray monk's robe"),2,{role:["monk"]}],
 ["monkrobe2","fit","📿",L("승복과 가사","Monk's robe and kasaya"),3,{role:["monk"]}],
 ["clerical","fit","👔",L("검은 셔츠와 흰 칼라","Black clerical shirt"),2,{role:["pastor"]}],
 ["clerical2","fit","🧣",L("칼라 셔츠와 영대","Clerical shirt and stole"),3,{role:["pastor"]}],
 // 하의
 ["cargo","bt","👖",L("카고 바지","Cargo pants"),1,{shop:["coop",29000]}],
 ["hikepants","bt","🥾",L("등산 바지","Hiking pants"),2,{title:"climb1",role:["hiker"]}],
 ["overall","bt","🧑‍🌾",L("멜빵바지","Overalls"),2,{craft:["club",{fabric:3,yarn:1,bolt:1}]}],
 ["plaidskirt","bt","👗",L("체크 치마","Plaid skirt"),1,{shop:["coop",29000]}],
 ["monkpants","bt","👖",L("승복 바지와 행전","Monk's trousers and leg wraps"),2,{role:["monk"]}],
 // 신발
 ["hikeboot","foot","🥾",L("등산화","Hiking boots"),2,{title:"climb2",role:["hiker"]}],
 ["clog","foot","🩴",L("구멍 샌들","Holey clogs"),0,{shop:["dorm_store",15000]}],
 ["rainboot","foot","☔",L("장화","Rain boots"),2,{title:"rain"}],
 ["loafer","foot","👞",L("로퍼","Loafers"),1,{lv:15}],
 ["ledshoe","foot","💡",L("불빛 운동화","Light-up sneakers"),3,{title:"busmiss"}],
 ["gomusin","foot","🥿",L("흰 고무신","White rubber shoes"),1,{role:["monk"]}],
 // 등
 ["duckpack","back","🦆",L("등에 업은 오리 인형","Duck plush piggyback"),3,{title:"jahaduck"}],
 ["violin","back","🎻",L("음대 악기 케이스","Music school instrument case"),2,{quest:"sandpebble",shop:["music_repair",45000]}],
 ["butterfly","back","🦋",L("나비 날개","Butterfly wings"),3,{drop:1}],
 ["mechwing","back","🤖",L("기계 날개","Mech wings"),4,{rank:3}],
 ["traypack","back","🍱",L("식판 배낭","Cafeteria tray backpack"),2,{title:"meal30"}],
 ["janggu","back","🥁",L("풍물패 장구","Janggu drum"),3,{legend:15}],
 ["turtle","back","🐢",L("거북 등껍질 배낭","Turtle shell backpack"),2,{title:"afk"}],
 ["bookpile","back","📚",L("등에 책 더미","Book stack on back"),2,{title:"lib"}],
 ["dronepack","back","🛸",L("드론 배낭","Drone backpack"),3,{craft:["eng",{circuit:2,cell:2,bolt:2}]}],
 // 손
 ["dejawa","hand","🥫",L("데자와 캔","Can of Dejawa"),1,{title:"dejawa",shop:["eng_store",2500]}],
 ["album","hand","📔",L("졸업 앨범","Graduation album"),2,{season:[2,8],lv:25}],
 ["fan","hand","🪭",L("풍물 부채","Folk dance fan"),1,{craft:["art",{paper:3,paint:1}]}],
 ["tray","hand","🍽️",L("학식 식판","Cafeteria tray"),1,{shop:["dorm_store",5000]}],
 ["pointer","hand","🔴",L("레이저 포인터","Laser pointer"),2,{lv:20,role:["prof"]}],
 ["sparkler","hand","🎇",L("축제 손불꽃","Festival sparkler"),2,{season:[5,9],title:"fest"}],
 ["magnifier","hand","🔍",L("돋보기","Magnifying glass"),1,{title:"lost"}],
 ["duckdoll","hand","🐤",L("오리 인형","Duck plush"),1,{craft:["club",{duck_down:1,fabric:2}]}],
 ["skewer","hand","🍢",L("닭꼬치","Chicken skewer"),0,{shop:["gate_stall",4000],season:[5,9]}],
 ["mic","hand","🎤",L("버스킹 마이크","Busking mic"),1,{legend:5}],
 ["pinwheel","hand","🎐",L("바람개비","Pinwheel"),0,{free:1}],
 ["clipboard","hand","📋",L("설문지 클립보드","Survey clipboard"),0,{shop:["stationery",6000]}],
 ["beadhand","hand","📿",L("손에 든 단주","Short prayer beads in hand"),1,{role:["monk"]}],
 ["flashlight","hand","🔦",L("탐사대 손전등","Expedition flashlight"),2,{quest:"bunker_deep"}],
 ["pdumbrella","hand","☂️",L("분실물 아님 우산","Not-lost-property umbrella"),2,{quest:"pd_umbrella"}],
 ["pdcoupon","hand","🎟️",L("전설 등급 학식 쿠폰","Legendary-tier cafeteria coupon"),1,{quest:"pd_lootbox"}],
 // 친구
 ["petmagpie","pet","🐦",L("까치","Magpie"),2,{title:"dawn"}],
 ["petchip","pet","🐿️",L("다람쥐","Chipmunk"),2,{title:"squirrel"}],
 ["petsnail","pet","🐌",L("달팽이","Snail"),1,{title:"rain"}],
 ["petfrog","pet","🐸",L("자하연 개구리","Jahayeon frog"),2,{drop:1}],
 ["petowl","pet","🦉",L("부엉이","Owl"),3,{title:"owl"}],
 ["petfairy","pet","🧚",L("관악 요정","Gwanak fairy"),4,{drop:1,legend:25}],
 ["petboar","pet","🐗",L("아기 멧돼지","Baby boar"),3,{title:"climb3"}],
 // 머리 위 효과
 ["fxleaf","fx","🍁",L("낙엽 회오리","Falling leaves"),2,{season:[10,11]}],
 ["fxsnow","fx","❄️",L("눈송이","Snowflakes"),2,{season:[12,1,2]}],
 ["fxbulb","fx","💡",L("번뜩이는 전구","Bright idea bulb"),2,{title:"quiz10"}],
 ["fxsakura","fx","🌸",L("벚꽃잎","Cherry petals"),2,{season:[3,4]}],
 ["fxcoffee","fx","☕",L("커피 김","Coffee steam"),1,{title:"coffee"}],
 ["fxquest","fx","❗",L("머리 위 느낌표","Quest exclamation mark"),2,{quest:"pd_fetch"}],
 // 발자국
 ["trduck","trail","🦆",L("오리 발자국","Duck prints"),2,{title:"jahaduck"}],
 ["trcat","trail","🐾",L("고양이 발자국","Cat paw prints"),2,{title:"cat8"}],
 ["trflower","trail","🌼",L("꽃 발자국","Flower prints"),3,{title:"kind"}],
 ["trstar","trail","⭐",L("별 발자국","Star prints"),4,{rank:10}],
 ["trleaf","trail","🍂",L("은행잎 발자국","Ginkgo prints"),2,{title:"walk50"}],
 ["trsnow","trail","❄️",L("눈 발자국","Snow prints"),2,{season:[12,1,2]}],
 ["trrain","trail","💧",L("물방울 발자국","Raindrop prints"),2,{title:"rain2"}],
 ["trhoof","trail","🦌",L("노루 발자국","Roe deer hoofprints"),3,{quest:"roe_jump"}]
];
const BY={};for(const r of IT)BY[r[0]]={id:r[0],slot:r[1],icon:r[2],n:r[3],rar:r[4],get:r[5]};
const SEAS_N=m=>[0,L("1월","Jan"),L("2월","Feb"),L("3월","Mar"),L("4월","Apr"),L("5월","May"),L("6월","Jun"),L("7월","Jul"),L("8월","Aug"),L("9월","Sep"),L("10월","Oct"),L("11월","Nov"),L("12월","Dec")][m];
const SHOPN={souvenir:L("기념품 샵","souvenir shop"),coop:L("생협 매점","co-op store"),dorm_store:L("관악사 매점","dorm store"),eng_store:L("공대 매점","engineering store"),music_repair:L("음대 악기 수리점","music repair shop"),stationery:L("학관 문구점","stationery shop"),gate_stall:L("정문 밖 노점","gate stall"),art_supply:L("미대 화방","art supply shop"),home_store:L("생활대 원단 가게","fabric shop")};
const STN={eng:L("공대 공방","engineering workshop"),art:L("미대 작업실","art studio"),club:L("동아리방","club room"),dorm:L("기숙사 부엌","dorm kitchen"),coop:L("생협 공방","co-op workshop")};
const ROLEN={monk:L("스님","monk"),pastor:L("목사","pastor"),rider:L("배달 라이더","delivery rider"),grad:L("대학원생","grad student"),prof:L("교수","professor"),hiker:L("등산객","hiker")};
const tname=id=>T_(()=>window.Titles.name(id),id);
/* 얻는 길 → 짧은 안내 [카드 한 줄, 잠김 설명] */
function howOf(it){const g=it.get,p=[];
  if(g.shop)p.push(L("{s}에서 팔아요","Sold at the {s}").replace("{s}",SHOPN[g.shop[0]]||g.shop[0]));
  if(g.craft)p.push(L("{s}에서 만들어요","Craft at the {s}").replace("{s}",STN[g.craft[0]]||g.craft[0]));
  if(g.title)p.push(L("칭호 '{s}' 보상","Reward for the title '{s}'").replace("{s}",tname(g.title)));
  if(g.lv)p.push(L("레벨 {#}","Level {#}").replace("{#}",g.lv));
  if(g.legend)p.push(L("전설 {#}개 풀기","Solve {#} legends").replace("{#}",g.legend));
  if(g.quest)p.push(L("특별 전설 퀘스트 보상","Special legend quest reward"));
  if(g.rank)p.push(L("랭킹 {#}위 안","Top {#} in a ranking").replace("{#}",g.rank));
  if(g.drop)p.push(L("희귀 드랍","Rare drop"));
  if(g.season)p.push(L("{s}에 접속하면","Log in during {s}").replace("{s}",g.season.map(SEAS_N).join(", ")));
  if(g.role)p.push(g.role.map(r=>ROLEN[r]||r).join(", "));
  return p;}

/* ───────── 소유, 조건 ───────── */
const R=()=>window.__rpg||{};
const lv=()=>T_(()=>R().lv,1)||1;
const legends=()=>T_(()=>Object.keys(Legends.S.done).length,0);
const legendDone=id=>T_(()=>!!Legends.S.done[id],false);
const hasTitle=id=>T_(()=>window.Titles.has(id),false);
const month=()=>new Date().getMonth()+1;
const owned=id=>ALL||!!S.own[id];
/* 조건만으로 열리는 것(소유 기록 없이도 늘 열림): 처음부터, 레벨, 전설 수, 특정 전설, 역할 */
function condOk(it){const g=it.get;if(g.free)return true;
  if(g.lv&&lv()>=g.lv)return true;if(g.legend&&legends()>=g.legend)return true;if(g.quest&&legendDone(g.quest))return true;
  if(g.role&&g.role.includes(R().role))return true;if(g.title&&hasTitle(g.title))return true;if(g.rank&&S.rank&&S.rank<=g.rank)return true;
  if(g.season&&g.season.includes(month()))return true;return false;}
const isOpen=id=>{const it=BY[id];if(!it)return true;return owned(id)||condOk(it);};
function grant(id,why,quiet){const it=BY[id];if(!it||S.own[id])return false;S.own[id]=Date.now();save();
  if(!quiet){const G=window.__g;T_(()=>G.toast(L("옷장에 새 꾸미기: {s}","New outfit item in your wardrobe: {s}").replace("{s}",it.icon+" "+it.n)+(why?` (${why})`:"")));T_(()=>window.__audio.play("good"));}
  T_(()=>Custom.refresh());return true;}

/* ───────── 염료 ───────── */
const dyeOk=id=>ALL||!!S.dye[id];
function giveDye(id,quiet){const d=T_(()=>Custom.DYES.find(x=>x[0]===id),null);if(!d||S.dye[id])return false;S.dye[id]=Date.now();save();
  if(!quiet)T_(()=>__g.toast(L("새 염료 색이 열렸어요: {s}","New dye color unlocked: {s}").replace("{s}",d[2])));T_(()=>Custom.refresh());return true;}
const DYE_SHOP={gold:["home_store",15000],silver:["home_store",12000],neon:["art_supply",8000],hotpink:["art_supply",8000],sky:["art_supply",6000],lilac:["art_supply",6000],
  mint:["home_store",6000],coral:["home_store",6000],ivory:["home_store",6000],char:["art_supply",6000],maple:["art_supply",9000],jaha:["home_store",9000]};

/* ───────── 옷장에 넣기 ───────── */
function addToCustom(){const C=window.Custom;if(!C||!C.OPTS||C.OPTS.__cos)return !!(C&&C.OPTS&&C.OPTS.__cos);
  Object.defineProperty(C.OPTS,"__cos",{value:1,enumerable:false});
  for(const it of Object.values(BY)){const list=C.OPTS[it.slot];if(!list)continue;if(!list.some(o=>o[0]===it.id))list.push([it.id,it.n]);
    const how=howOf(it);if(!it.get.free)C.UNLOCK[it.id]=[how.join(", ")+L(" (얻으면 열려요)"," (unlocks when obtained)"),()=>isOpen(it.id)];}
  C.EXTRA.plaidskirt=["skirt","plaidskirt"];C.EXTRA.gradgown=["gradgown"];
  return true;}
function info(id){const it=BY[id];if(!it)return null;return {icon:it.icon,rar:it.rar,short:howOf(it)[0]||"",how:howOf(it),slot:it.slot,n:it.n};}

/* ───────── 메시 (assets.js 고리) ─────────
   좌표는 makePerson 몸 기준(키 약 1.8, 얼굴 앞 z 0.13, 몸통 앞 z 0.12, 뒤 z -0.12, 어깨 위 y 1.43, 머리 꼭대기 y 1.8).
   팔 소품은 어깨 기준(손 y -0.55, 앞 z 0.08), 다리 소품은 엉덩이 기준(발 y -0.82). */
const LO=new THREE.IcosahedronGeometry(0.5,0);  // 작은 장식용 20삼각형 구
const dk=(c,k)=>{const C=new THREE.Color(c);C.multiplyScalar(k);return "#"+C.getHexString();};
const BODY={
 fband:(P,H)=>{P.push(H.box(H.hc,0,1.775,0,0.29,0.025,0.07));for(const x of [-0.08,0.08]){P.push(H.cyl("#dddddd",x,1.86,0,0.006,0.13),H.part(LO,H.ac,x,1.94,0,0,0,0,0.11,0.11,0.11));if(!H.lite)P.push(H.part(new THREE.OctahedronGeometry(0.5,0),"#fff3a0",x,1.94,0.03,0,0,0,0.05,0.05,0.05));}},
 riderhelm:(P,H)=>{P.push(H.part(H.ICO,H.hc,0,1.645,0,0,0,0,0.36,0.37,0.38),H.box("#1c2630",0,1.625,0.16,0.26,0.11,0.04));if(!H.lite)P.push(H.box(H.ac,0,1.79,0,0.05,0.04,0.3),H.box("#9aa3ad",0,1.52,0.13,0.18,0.04,0.06));},
 ducktop:(P,H)=>{P.push(H.part(H.ICO,"#ffe066",0,1.86,-0.01,0,0,0,0.22,0.15,0.24),H.part(LO,"#ffe066",0,1.97,0.06,0,0,0,0.13,0.13,0.13),H.box("#ff9f1c",0,1.955,0.135,0.06,0.025,0.05));if(!H.lite)P.push(H.box("#222",-0.035,1.985,0.118,0.015,0.015,0.01),H.box("#222",0.035,1.985,0.118,0.015,0.015,0.01),H.box("#ffd54a",-0.1,1.86,-0.02,0.03,0.06,0.12,0,0,0.3),H.box("#ffd54a",0.1,1.86,-0.02,0.03,0.06,0.12,0,0,-0.3));},
 snowcap:(P,H)=>{P.push(H.part(H.ICO,H.hc,0,1.74,-0.01,0,0,0,0.31,0.2,0.32),H.box("#f2efe6",-0.145,1.6,0,0.04,0.17,0.13),H.box("#f2efe6",0.145,1.6,0,0.04,0.17,0.13),H.box("#f2efe6",0,1.71,0.135,0.27,0.05,0.03));},
 visor:(P,H)=>{P.push(H.cyl(H.hc,0,1.72,0,0.15,0.04),H.box(H.hc,0,1.705,0.18,0.24,0.015,0.15));},
 frogcap:(P,H)=>{P.push(H.part(H.ICO,"#6cc24a",0,1.73,-0.01,0,0,0,0.31,0.22,0.32));for(const x of [-0.07,0.07]){P.push(H.part(LO,"#f6f6f2",x,1.85,0.06,0,0,0,0.09,0.09,0.09),H.box("#111",x,1.86,0.1,0.03,0.035,0.01));}if(!H.lite)P.push(H.box("#e85a7a",0,1.67,0.15,0.12,0.012,0.01));},
 antenna:(P,H)=>{P.push(H.box("#222",0,1.78,0,0.27,0.02,0.035));for(const s of [-1,1])P.push(H.cyl("#222",s*0.06,1.87,0,0.006,0.17,0,0,-s*0.3),H.part(H.ICO,H.ac,s*0.088,1.955,0,0,0,0,0.055,0.055,0.055));},
 sprout:(P,H)=>{P.push(H.cyl("#3a7d2c",0,1.83,0,0.008,0.08),H.box("#7bd35a",-0.03,1.88,0,0.06,0.015,0.035,0,0,0.5),H.box("#7bd35a",0.03,1.885,0,0.06,0.015,0.035,0,0,-0.5));},
 gat:(P,H)=>{P.push(H.cyl("#15151a",0,1.85,0,0.095,0.15),H.cyl("#15151a",0,1.775,0,0.3,0.012));if(!H.lite)P.push(H.box("#15151a",-0.12,1.6,0.06,0.008,0.22,0.008),H.box("#15151a",0.12,1.6,0.06,0.008,0.22,0.008));},
 headlamp:(P,H)=>{P.push(H.cyl("#2b2b33",0,1.7,0,0.148,0.035),H.box("#e8ecf2",0,1.7,0.155,0.065,0.05,0.035),H.part(H.ICO,"#fff7c2",0,1.7,0.175,0,0,0,0.04,0.04,0.015));},
 cherryband:(P,H)=>{for(let i=0;i<7;i++){const a=i/7*6.283;P.push(H.part(LO,i%2?"#ffd1e0":"#ffb3cc",Math.sin(a)*0.145,1.76,Math.cos(a)*0.145,0,0,0,0.065,0.05,0.065));}if(!H.lite)P.push(H.part(LO,"#ffe27a",0,1.765,0.15,0,0,0,0.03,0.03,0.03));},
 ginkgoband:(P,H)=>{for(let i=0;i<7;i++){const a=i/7*6.283;P.push(H.box(i%2?"#f2c94c":"#e0a920",Math.sin(a)*0.145,1.765,Math.cos(a)*0.145,0.07,0.015,0.06,0,a,0.3));}},
 earmuff:(P,H)=>{P.push(H.box(H.ac,0,1.8,0,0.3,0.025,0.04),H.part(H.ICO,H.hc,-0.15,1.62,0,0,0,0,0.09,0.11,0.11),H.part(H.ICO,H.hc,0.15,1.62,0,0,0,0,0.09,0.11,0.11));},
 sheephead:(P,H)=>{P.push(H.cyl("#f6f0e2",0,1.73,0,0.155,0.07),H.cyl("#f6f0e2",-0.1,1.78,0,0.06,0.13,Math.PI/2),H.cyl("#f6f0e2",0.1,1.78,0,0.06,0.13,Math.PI/2));if(!H.lite)P.push(H.cyl("#e5dcc6",-0.1,1.78,0,0.03,0.135,Math.PI/2),H.cyl("#e5dcc6",0.1,1.78,0,0.03,0.135,Math.PI/2));},
 propeller:(P,H)=>{P.push(H.part(H.ICO,H.hc,0,1.72,0,0,0,0,0.29,0.16,0.3),H.box(H.hc,0,1.705,0.16,0.2,0.015,0.1),H.cyl("#dddddd",0,1.82,0,0.008,0.07),H.box(H.ac,0,1.858,0,0.32,0.012,0.045),H.box("#f2c94c",0,1.859,0,0.045,0.012,0.32));},
 topglass:(P,H)=>{for(const x of [-0.058,0.058])P.push(H.box("#111",x,1.635,0.142,0.088,0.068,0.02),H.box("#d8ecf7",x,1.635,0.153,0.062,0.044,0.005));P.push(H.box("#111",0,1.645,0.145,0.04,0.016,0.016));if(!H.lite)P.push(H.box("#ffffff",-0.07,1.648,0.157,0.015,0.012,0.003),H.box("#ffffff",0.046,1.648,0.157,0.015,0.012,0.003));},
 goggles:(P,H)=>{P.push(H.box("#222",0,1.645,-0.125,0.24,0.035,0.02),H.box("#222",-0.137,1.645,0,0.02,0.035,0.25),H.box("#222",0.137,1.645,0,0.02,0.035,0.25),H.box(H.fc,0,1.64,0.14,0.25,0.09,0.03),H.box("#bfe7f2",0,1.64,0.158,0.22,0.068,0.01));},
 monocle:(P,H)=>{P.push(H.part(new THREE.TorusGeometry(0.04,0.008,6,14),"#d4af37",0.058,1.635,0.148,0,0,0,1,1,1),H.box("#d4af37",0.09,1.56,0.13,0.005,0.15,0.005,0,0,0.25));},
 starglass:(P,H)=>{const O=new THREE.OctahedronGeometry(0.5,0);for(const x of [-0.06,0.06])P.push(H.part(O,H.fc==="#222222"?"#ffd54a":H.fc,x,1.635,0.15,0,0,0,0.1,0.1,0.02),H.part(O,H.fc==="#222222"?"#ffd54a":H.fc,x,1.635,0.15,0,0,Math.PI/4,0.08,0.08,0.02));P.push(H.box("#111",0,1.64,0.148,0.04,0.012,0.012));},
 bandaid:(P,H)=>{P.push(H.box("#f2c9a0",0.08,1.59,0.128,0.065,0.022,0.01,0,0,0.4),H.box("#f2c9a0",0.08,1.59,0.129,0.065,0.022,0.01,0,0,-0.4));},
 darkcircle:(P,H)=>{P.push(H.box("#7a6a8a",-0.055,1.607,0.131,0.048,0.013,0.005),H.box("#7a6a8a",0.055,1.607,0.131,0.048,0.013,0.005));},
 freckles:(P,H)=>{for(const [x,y] of [[-0.09,1.6],[-0.075,1.59],[-0.1,1.585],[0.09,1.6],[0.075,1.59],[0.1,1.585]])P.push(H.box("#a0704a",x,y,0.13,0.01,0.01,0.004));},
 heartglass:(P,H)=>{const c=H.fc==="#222222"?"#ff6b8b":H.fc;for(const x of [-0.06,0.06])P.push(H.box(c,x-0.015,1.64,0.15,0.045,0.06,0.015,0,0,0.6),H.box(c,x+0.015,1.64,0.15,0.045,0.06,0.015,0,0,-0.6));P.push(H.box("#111",0,1.645,0.148,0.03,0.01,0.01));},
 // 상의
 deptjk:(P,H)=>{P.push(H.box(H.top,0,1.16,0,0.435,0.49,0.252),H.box("#f2f2f2",0,0.94,0,0.44,0.05,0.256),H.box("#f2f2f2",0,1.43,0,0.3,0.035,0.262),H.box("#f2f2f2",-0.1,1.29,0.128,0.075,0.085,0.008),H.box(H.ac,0,1.24,-0.128,0.26,0.07,0.008));if(!H.lite)P.push(H.box(H.ac,-0.1,1.29,0.133,0.045,0.05,0.004),H.box("#f2f2f2",0,1.13,-0.128,0.18,0.04,0.008),H.box(H.ac,0,0.94,0,0.442,0.012,0.258));},
 labgown:(P,H)=>{const W="#f6f6f2";P.push(H.box(W,-0.12,0.97,0.012,0.2,0.92,0.265),H.box(W,0.12,0.97,0.012,0.2,0.92,0.265),H.box(W,0,0.97,-0.02,0.45,0.92,0.225),H.box(W,0,1.4,0,0.48,0.1,0.27));if(!H.lite)P.push(H.box("#2a6fdb",0.13,1.3,0.147,0.012,0.08,0.012),H.box("#e71d36",0.15,1.3,0.147,0.012,0.08,0.012),H.box("#ffffff",-0.12,1.29,0.147,0.08,0.03,0.005),H.box("#2a6fdb",-0.12,1.29,0.15,0.06,0.008,0.002));},
 gradgown:(P,H)=>{const K="#16161c";P.push(H.box(K,0,0.82,0,0.5,1.16,0.3),H.box(K,0,1.4,0,0.5,0.1,0.28),H.box(H.ac,0,1.41,-0.06,0.42,0.09,0.25));if(!H.lite)P.push(H.box(H.ac,-0.06,1.0,0.152,0.03,0.8,0.005),H.box(H.ac,0.06,1.0,0.152,0.03,0.8,0.005),H.box(H.ac,0,1.15,-0.155,0.2,0.3,0.01,0.1,0,0));},
 windbrk:(P,H)=>{P.push(H.box(H.top,0,1.17,0,0.44,0.5,0.26),H.box(H.ac,0,1.3,0,0.445,0.08,0.265),H.box(H.top,0,1.45,-0.12,0.3,0.08,0.08));if(!H.lite)P.push(H.box("#222",0,1.16,0.132,0.012,0.48,0.005),H.box(H.ac,0,0.94,0,0.445,0.03,0.265));},
 snutee:(P,H)=>{if(H.lite){P.push(H.box(H.ac,0,1.22,0.124,0.18,0.06,0.006));return;}
   // 이름 글자(로고 아님): 픽셀 글꼴 S N U
   const F={S:["111","100","111","001","111"],N:["1001","1101","1011","1001","1001"],U:["101","101","101","101","111"]},px=0.018;let x0=-0.085;
   for(const ch of "SNU"){const g=F[ch];g.forEach((row,r)=>{for(const m of row.matchAll(/1+/g)){const n=m[0].length;P.push(H.box(H.ac,x0+(m.index+(n-1)/2)*px,1.27-r*px,0.123,px*(n-0.08),px*0.92,0.006));}});x0+=(g[0].length+1)*px;}
   P.push(H.box(H.ac,0,1.155,0.123,0.17,0.008,0.006));},
 knitvest:(P,H)=>{P.push(H.box(H.ac,0,1.14,0,0.44,0.42,0.262),H.box(H.top,0,1.31,0.133,0.075,0.1,0.004,0,0,0.785));if(!H.lite)for(const y of [0.95,1.02])P.push(H.box(dk(H.ac,0.75),0,y,0,0.442,0.015,0.264));},
 xmasknit:(P,H)=>{const R="#b3202a";P.push(H.box(R,0,1.16,0,0.44,0.5,0.262),H.box("#f6f6f2",0,1.22,0,0.445,0.06,0.266));if(!H.lite){P.push(H.part(H.CONE,"#2e7d32",0,1.07,0.134,0,0,0,0.1,0.12,0.02));for(const [x,y] of [[-0.14,1.36],[0.14,1.34],[-0.12,1.02],[0.13,1.05]])P.push(H.box("#f6f6f2",x,y,0.133,0.02,0.02,0.004));}},
 overall:(P,H)=>{const c=H.bot;P.push(H.box(c,0,1.1,0.126,0.24,0.26,0.012),H.box(c,-0.09,1.3,0.127,0.04,0.18,0.01),H.box(c,0.09,1.3,0.127,0.04,0.18,0.01),H.box(c,-0.09,1.25,-0.127,0.04,0.3,0.01),H.box(c,0.09,1.25,-0.127,0.04,0.3,0.01));if(!H.lite)P.push(H.box("#d4af37",-0.09,1.22,0.134,0.02,0.02,0.005),H.box("#d4af37",0.09,1.22,0.134,0.02,0.02,0.005),H.box(dk(c,0.8),0,1.08,0.133,0.1,0.07,0.004));},
 plaidskirt:(P,H)=>{for(const y of [0.68,0.8])P.push(H.part(H.CYL,H.ac,0,y,0,0,0,0,0.505,0.02,0.365));if(!H.lite)for(let i=0;i<6;i++){const a=i/6*6.283;P.push(H.box(H.ac,Math.sin(a)*0.25,0.76,Math.cos(a)*0.18,0.015,0.33,0.01,0,a,0));}},
 // 직업 복장: 승복(넉넉한 저고리, 흰 동정, 고름, 목에 염주), 가사(왼 어깨에서 오른 옆구리로 두른 갈색 천), 검은 셔츠와 흰 칼라, 영대(목에 건 긴 띠)
 monkrobe:(P,H)=>monkRobe(P,H,false),
 monkrobe2:(P,H)=>monkRobe(P,H,true),
 clerical:(P,H)=>clerical(P,H,false),
 clerical2:(P,H)=>clerical(P,H,true),
 // 등
 duckpack:(P,H)=>{P.push(H.part(H.ICO,"#ffe066",0,1.12,-0.25,0,0,0,0.3,0.32,0.24),H.part(H.ICO,"#ffe066",0.09,1.5,-0.2,0,0,0,0.17,0.17,0.17),H.box("#ff9f1c",0.09,1.49,-0.105,0.07,0.03,0.06),H.box("#d9a520",-0.12,1.22,0.124,0.04,0.36,0.01,0,0,0.15),H.box("#d9a520",0.12,1.22,0.124,0.04,0.36,0.01,0,0,-0.15));if(!H.lite)P.push(H.box("#222",0.055,1.52,-0.12,0.015,0.015,0.01),H.box("#222",0.125,1.52,-0.12,0.015,0.015,0.01),H.box("#ffd54a",-0.16,1.12,-0.24,0.04,0.12,0.16,0,0,0.4),H.box("#ffd54a",0.16,1.12,-0.24,0.04,0.12,0.16,0,0,-0.4));},
 violin:(P,H)=>{P.push(H.part(H.ICO,H.pc,0,1.0,-0.2,0,0,0,0.22,0.3,0.1),H.part(H.ICO,H.pc,0,1.27,-0.2,0,0,0,0.17,0.2,0.09),H.box(H.pc,0,1.5,-0.2,0.06,0.2,0.07),H.box("#222",0,1.2,0.125,0.04,0.56,0.01,0,0,0.7));if(!H.lite)P.push(H.box("#d4af37",0,1.1,-0.252,0.04,0.02,0.01));},
 butterfly:(P,H)=>{for(const s of [-1,1]){P.push(H.part(LO,H.pc,s*0.19,1.34,-0.17,0,s*0.4,0,0.28,0.26,0.02),H.part(LO,dk(H.pc,0.8),s*0.14,1.08,-0.17,0,s*0.4,0,0.19,0.19,0.02));if(!H.lite)P.push(H.part(LO,"#ffffff",s*0.22,1.37,-0.18,0,s*0.4,0,0.07,0.07,0.01),H.part(LO,H.ac,s*0.15,1.08,-0.18,0,s*0.4,0,0.06,0.06,0.01));}},
 mechwing:(P,H)=>{P.push(H.box("#3b4a6b",0,1.25,-0.16,0.12,0.2,0.07));for(const s of [-1,1]){P.push(H.box("#9aa3ad",s*0.24,1.32,-0.18,0.36,0.05,0.03,0,s*0.3,-s*0.4),H.box("#b8bcc4",s*0.26,1.19,-0.18,0.32,0.04,0.03,0,s*0.3,-s*0.2),H.box("#9aa3ad",s*0.23,1.07,-0.18,0.26,0.04,0.03,0,s*0.3,s*0.05));if(!H.lite)P.push(H.box(H.ac,s*0.36,1.4,-0.2,0.04,0.02,0.035,0,s*0.3,-s*0.4));}},
 traypack:(P,H)=>{P.push(H.box("#c0c4ca",0,1.15,-0.18,0.36,0.46,0.03),H.box("#d4af37",-0.12,1.22,0.124,0.035,0.36,0.01),H.box("#d4af37",0.12,1.22,0.124,0.035,0.36,0.01));if(!H.lite)P.push(H.part(H.ICO,"#f6f6f2",-0.08,1.25,-0.2,0,0,0,0.12,0.09,0.04),H.cyl("#d35400",0.08,1.25,-0.2,0.05,0.025,Math.PI/2),H.box("#e74c3c",-0.09,1.04,-0.2,0.1,0.07,0.02),H.box("#5a8f4e",0.08,1.04,-0.2,0.1,0.07,0.02));},
 janggu:(P,H)=>{P.push(H.part(H.CONE,"#b5651d",-0.11,1.15,-0.25,0,0,-Math.PI/2,0.26,0.2,0.26),H.part(H.CONE,"#b5651d",0.11,1.15,-0.25,0,0,Math.PI/2,0.26,0.2,0.26),H.cyl("#f2e6c9",-0.21,1.15,-0.25,0.135,0.02,0,0,Math.PI/2),H.cyl("#f2e6c9",0.21,1.15,-0.25,0.135,0.02,0,0,Math.PI/2),H.box("#222",0,1.2,0.125,0.04,0.56,0.01,0,0,-0.7));if(!H.lite)for(const z of [-0.12,0])P.push(H.box(H.pc,0,1.15+(z?0.1:-0.1),-0.25,0.4,0.012,0.012));},
 turtle:(P,H)=>{P.push(H.part(H.ICO,"#3e7d3a",0,1.15,-0.21,0,0,0,0.4,0.46,0.2),H.box("#c9b37a",-0.12,1.22,0.124,0.035,0.36,0.01),H.box("#c9b37a",0.12,1.22,0.124,0.035,0.36,0.01));if(!H.lite)for(const [x,y] of [[0,1.28],[-0.1,1.14],[0.1,1.14],[0,1.02]])P.push(H.cyl("#2c5e2a",x,y,-0.3,0.05,0.02,Math.PI/2,0,0,H.CYL6));},
 bookpile:(P,H)=>{const C=["#8b1e2d","#1e3a8b","#3a5a2d","#d9c7a0",H.pc];C.forEach((c,i)=>P.push(H.box(c,(i%2?0.02:-0.02),0.98+i*0.08,-0.23,0.32-i*0.02,0.07,0.22,0,(i%3-1)*0.15,0)));P.push(H.box("#5c4a3a",0,1.2,0.125,0.035,0.5,0.01,0,0,0.6));},
 dronepack:(P,H)=>{P.push(H.box("#2b2b33",0,1.2,-0.19,0.24,0.3,0.12),H.box("#e8ecf2",0,1.98,-0.25,0.12,0.04,0.12),H.box("#222",0,1.99,-0.25,0.32,0.015,0.015,0,0.785,0),H.box("#222",0,1.99,-0.25,0.32,0.015,0.015,0,-0.785,0));if(!H.lite){for(const [x,z] of [[0.11,0.11],[-0.11,0.11],[0.11,-0.11],[-0.11,-0.11]])P.push(H.cyl("#9aa3ad",x,2.005,-0.25+z,0.05,0.006));P.push(H.part(H.ICO,H.ac,0,1.96,-0.19,0,0,0,0.025,0.025,0.025));}},
 // 친구
 petmagpie:(P,H)=>{P.push(H.part(H.ICO,"#1a1a1a",-0.25,1.51,0,0,0,0,0.1,0.1,0.18),H.part(LO,"#f2f2f2",-0.25,1.49,0.02,0,0,0,0.085,0.07,0.1),H.part(LO,"#1a1a1a",-0.25,1.59,0.07,0,0,0,0.075,0.075,0.075),H.box("#222",-0.25,1.585,0.12,0.02,0.015,0.035),H.box("#1f3a5a",-0.25,1.52,-0.15,0.04,0.02,0.15,-0.3,0,0));},
 petchip:(P,H)=>{P.push(H.part(H.ICO,"#c8894a",0.25,1.5,0,0,0,0,0.09,0.1,0.12),H.part(LO,"#c8894a",0.25,1.58,0.05,0,0,0,0.075,0.075,0.075),H.part(LO,"#b07a40",0.25,1.57,-0.09,0,0,0,0.05,0.15,0.05));if(!H.lite)P.push(H.box("#4a3020",0.25,1.52,0,0.015,0.06,0.125),H.part(LO,"#8a5a2e",0.25,1.5,0.08,0,0,0,0.04,0.045,0.04),H.box("#222",0.23,1.59,0.087,0.012,0.012,0.005),H.box("#222",0.27,1.59,0.087,0.012,0.012,0.005));},
 petsnail:(P,H)=>{P.push(H.part(H.ICO,H.pt,0.25,1.5,-0.01,0,0,0,0.1,0.1,0.08),H.box("#d9c7a0",0.25,1.45,0.03,0.05,0.03,0.17));if(!H.lite)P.push(H.cyl("#d9c7a0",0.235,1.49,0.11,0.005,0.06),H.cyl("#d9c7a0",0.265,1.49,0.11,0.005,0.06),H.part(new THREE.TorusGeometry(0.025,0.006,5,10),dk(H.pt,0.7),0.299,1.5,-0.01,0,Math.PI/2,0,1,1,1));},
 petfrog:(P,H)=>{P.push(H.part(H.ICO,"#6cc24a",0.25,1.49,0.01,0,0,0,0.14,0.08,0.14));for(const s of [-1,1])P.push(H.part(LO,"#f6f6f2",0.25+s*0.04,1.54,0.05,0,0,0,0.045,0.045,0.045),H.box("#111",0.25+s*0.04,1.545,0.07,0.015,0.02,0.005));if(!H.lite)P.push(H.box("#3e7d3a",0.25,1.48,0.08,0.07,0.008,0.005));},
 petowl:(P,H)=>{P.push(H.part(H.ICO,"#8b6a4a",-0.25,1.53,0,0,0,0,0.12,0.16,0.12),H.part(LO,"#e8d9c0",-0.25,1.56,0.045,0,0,0,0.1,0.075,0.03));for(const s of [-1,1])P.push(H.part(LO,"#ffd54a",-0.25+s*0.025,1.565,0.06,0,0,0,0.03,0.03,0.01),H.part(H.CONE,"#8b6a4a",-0.25+s*0.04,1.63,0,0,0,0,0.03,0.05,0.03));if(!H.lite)P.push(H.box("#d9a520",-0.25,1.545,0.065,0.015,0.02,0.015));},
 petfairy:(P,H)=>{P.push(H.part(LO,"#bff3ff",0.33,1.83,0,0,0,0,0.06,0.08,0.06),H.part(LO,"#ffe8cc",0.33,1.89,0,0,0,0,0.05,0.05,0.05),H.box("#e8f8ff",0.3,1.84,-0.03,0.07,0.06,0.005,0,0.5,0.3),H.box("#e8f8ff",0.36,1.84,-0.03,0.07,0.06,0.005,0,-0.5,-0.3));if(!H.lite)P.push(H.part(LO,H.pt,0.33,1.76,0,0,0,0,0.03,0.03,0.03),H.part(new THREE.TorusGeometry(0.03,0.005,5,12),"#ffe27a",0.33,1.93,0,Math.PI/2,0,0,1,1,1));},
 petboar:(P,H)=>{P.push(H.part(H.ICO,"#6b4a2e",0.25,1.5,-0.01,0,0,0,0.13,0.11,0.19),H.cyl("#d9a0a0",0.25,1.5,0.1,0.03,0.03,Math.PI/2),H.part(H.CONE,"#6b4a2e",0.21,1.57,0.04,0,0,0,0.035,0.05,0.035),H.part(H.CONE,"#6b4a2e",0.29,1.57,0.04,0,0,0,0.035,0.05,0.035));if(!H.lite){for(const x of [-0.03,0,0.03])P.push(H.box("#d9b98a",0.25+x,1.545,-0.01,0.012,0.012,0.15));P.push(H.box("#222",0.22,1.53,0.08,0.012,0.012,0.005),H.box("#222",0.28,1.53,0.08,0.012,0.012,0.005));}},
 // 머리 위 효과
 fxleaf:(P,H)=>{const C=["#e8641c","#f2c94c","#b3202a","#e0a920","#d35400"];for(let i=0;i<(H.lite?3:5);i++){const a=i/5*6.283;P.push(H.box(C[i],Math.sin(a)*0.22,1.95+(i%3)*0.06,Math.cos(a)*0.22,0.07,0.012,0.05,a,i,0.4));}},
 fxsnow:(P,H)=>{for(const [x,y] of (H.lite?[[0,2.06]]:[[-0.14,2.0],[0.12,2.08],[0.0,2.15]]))for(let k=0;k<3;k++)P.push(H.box("#eef6ff",x,y,0,0.1,0.012,0.012,0,0,k*1.047));},
 fxbulb:(P,H)=>{P.push(H.part(H.ICO,"#fff3a0",0,2.09,0,0,0,0,0.14,0.16,0.14),H.cyl("#9aa3ad",0,1.99,0,0.035,0.05));if(!H.lite)for(let i=0;i<5;i++){const a=-1.1+i*0.55;P.push(H.box("#ffe27a",Math.sin(a)*0.16,2.09+Math.cos(a)*0.16,0,0.012,0.06,0.012,0,0,-a));}},
 fxsakura:(P,H)=>{for(let i=0;i<(H.lite?3:6);i++){const a=i/6*6.283;P.push(H.part(LO,i%2?"#ffd1e0":"#ffb3cc",Math.sin(a)*(0.15+i%2*0.06),1.95+(i%3)*0.07,Math.cos(a)*(0.15+i%2*0.06),a,0,i,0.05,0.012,0.04));}},
 fxcoffee:(P,H)=>{for(let i=0;i<(H.lite?2:3);i++){const x=(i-1)*0.07;for(let k=0;k<3;k++)P.push(H.box("#e8ecf2",x+(k%2?0.02:-0.02),1.95+k*0.06,0,0.015,0.06,0.015,0,0,k%2?0.5:-0.5));}},
 fxquest:(P,H)=>{P.push(H.box("#ffd23f",0,2.16,0,0.07,0.2,0.05),H.box("#ffd23f",0,1.99,0,0.07,0.06,0.05));if(!H.lite)P.push(H.box("#b8860b",0,2.16,-0.03,0.075,0.205,0.01));},
 roeband:(P,H)=>{const C="#a8582c";P.push(H.box("#3a2a20",0,1.79,0,0.29,0.022,0.05));for(const s of [-1,1]){P.push(H.part(H.CONE,C,s*0.12,1.9,0,0,0,s*0.55,0.09,0.2,0.05),H.part(H.ICO,"#f4dccf",s*0.118,1.895,0.018,0,0,s*0.55,0.05,0.13,0.02));
   if(!H.lite)P.push(H.box("#6e5a42",s*0.04,1.88,0,0.022,0.12,0.022,0,0,-s*0.15),H.box("#6e5a42",s*0.06,1.93,0.015,0.018,0.05,0.018,0,0,-s*0.8),H.box("#eee4cf",s*0.035,1.945,0,0.016,0.03,0.016));}},
 pdheadset:(P,H)=>{P.push(H.box("#222",0,1.8,0,0.3,0.025,0.04),H.part(H.ICO,"#333",-0.15,1.64,0,0,0,0,0.08,0.11,0.11),H.part(H.ICO,"#333",0.15,1.64,0,0,0,0,0.08,0.11,0.11));if(!H.lite)P.push(H.box("#222",0.13,1.57,0.08,0.015,0.015,0.13,0,-0.5,0),H.part(H.ICO,"#e33b3b",0.1,1.56,0.15,0,0,0,0.035,0.035,0.035));},
};
function monkRobe(P,H,kasa){const c=H.top,d=dk(H.top,0.82);
  P.push(H.box(c,0,1.1,0,0.5,0.62,0.3),H.box(c,0,0.8,0.01,0.46,0.12,0.28),H.box(c,0,1.4,0,0.5,0.08,0.29));// 넉넉한 저고리, 아랫단, 어깨
  P.push(H.box("#f2f0e8",-0.045,1.36,0.15,0.05,0.2,0.012,0,0,-0.55),H.box("#f2f0e8",0.045,1.36,0.151,0.05,0.2,0.012,0,0,0.55));// 흰 동정(엇갈린 깃)
  P.push(H.box(d,0.07,1.2,0.152,0.03,0.16,0.01,0,0,0.25),H.box(d,0.1,1.2,0.152,0.03,0.14,0.01,0,0,-0.2));// 고름
  if(!kasa)P.push(H.box(d,0,0.88,0.152,0.42,0.025,0.01));
  const n=H.lite?6:14;for(let i=0;i<n;i++){const a=-1.2+i/(n-1)*2.4,x=Math.sin(a)*0.13,y=1.37-Math.cos(a)*0.17+0.02;P.push(H.box("#4a2e1e",x,y,0.158,0.026,0.026,0.026,0,0,a));}// 목에 건 염주
  P.push(H.box("#6b3b22",0,1.17,0.16,0.04,0.04,0.03));
  if(kasa){const K="#8c3b2a",K2=dk(K,0.78);P.push(H.box(K,0.0,1.13,0.156,0.62,0.18,0.012,0,0,-0.78),H.box(K,0.0,1.13,-0.156,0.62,0.18,0.012,0,0,0.78),H.box(K,-0.17,1.41,0,0.17,0.04,0.31));// 앞, 뒤, 왼 어깨
    if(!H.lite)P.push(H.box(K2,-0.06,1.22,0.164,0.012,0.17,0.006,0,0,-0.78),H.box(K2,0.08,1.06,0.164,0.012,0.17,0.006,0,0,-0.78),H.box("#c9a24a",-0.16,1.35,0.163,0.04,0.04,0.008));}}
function clerical(P,H,stole){const K=H.top;P.push(H.box(K,0,1.16,0,0.44,0.5,0.252),H.box(K,0,1.42,0,0.18,0.06,0.2));// 검은 셔츠, 깃
  P.push(H.box("#f6f6f2",0,1.43,0.128,0.06,0.04,0.012));// 흰 칼라 조각
  if(!H.lite)for(const y of [1.32,1.2,1.08])P.push(H.box("#2a2c33",0,y,0.128,0.012,0.012,0.006));
  if(stole){const S_="#5b2a86";P.push(H.box(S_,-0.08,1.12,0.132,0.07,0.56,0.012,0,0,0.04),H.box(S_,0.08,1.12,0.132,0.07,0.56,0.012,0,0,-0.04),H.box(S_,0,1.43,-0.05,0.24,0.04,0.2));
    if(!H.lite)P.push(H.box("#d4af37",-0.08,0.85,0.14,0.07,0.015,0.006),H.box("#d4af37",0.08,0.85,0.14,0.07,0.015,0.006));}}
/* 손 소품(오른손, 어깨 기준). 손 위치 y -0.55~-0.6, 앞 z 0.08~0.1 */
const ARM={
 dejawa:(P,H)=>{P.push(H.cyl("#c79a5b",0,-0.62,0.08,0.036,0.11),H.cyl("#cfd3d6",0,-0.56,0.08,0.034,0.012),H.cyl("#f3efe6",0,-0.635,0.08,0.037,0.03));},
 album:(P,H)=>{const c=H.opt.handc||"#1f2a44";P.push(H.box(c,0.02,-0.58,0.1,0.05,0.28,0.22),H.box("#f6f0dc",0.02,-0.58,0.1,0.045,0.27,0.205));P.push(H.box(c,0.045,-0.58,0.1,0.006,0.28,0.22),H.box("#d4af37",0.05,-0.53,0.1,0.004,0.04,0.12));},
 fan:(P,H)=>{P.push(H.cyl("#8a5a2e",0,-0.6,0.1,0.01,0.12),H.part(H.CYL,H.hd,0,-0.44,0.1,Math.PI/2,0,0,0.3,0.01,0.3));if(!H.lite)P.push(H.part(H.CYL,"#2a6fdb",0.04,-0.44,0.106,Math.PI/2,0,0,0.13,0.005,0.13),H.part(H.CYL,"#e71d36",-0.04,-0.44,0.106,Math.PI/2,0,0,0.13,0.005,0.13));},
 tray:(P,H)=>{P.push(H.box("#c0c4ca",0,-0.6,0.2,0.3,0.015,0.24));if(!H.lite)P.push(H.part(H.ICO,"#f6f6f2",-0.07,-0.58,0.16,0,0,0,0.08,0.04,0.08),H.cyl("#d35400",0.07,-0.585,0.16,0.04,0.02),H.box("#e74c3c",-0.06,-0.588,0.26,0.07,0.02,0.05),H.box("#5a8f4e",0.06,-0.588,0.26,0.07,0.02,0.05));},
 pointer:(P,H)=>{P.push(H.cyl("#222",0,-0.6,0.12,0.012,0.13,0.6,0,0),H.part(H.ICO,"#ff3b3b",0,-0.56,0.18,0,0,0,0.02,0.02,0.02));},
 sparkler:(P,H)=>{P.push(H.cyl("#777777",0,-0.46,0.13,0.005,0.4,0.3,0,0));const O=new THREE.OctahedronGeometry(0.5,0);P.push(H.part(O,"#ffe27a",0,-0.27,0.19,0,0,0,0.13,0.13,0.13));if(!H.lite)P.push(H.part(O,"#ff9f1c",0,-0.27,0.19,0.6,0.6,0,0.09,0.09,0.09));},
 magnifier:(P,H)=>{P.push(H.cyl("#5c4a3a",0,-0.62,0.1,0.015,0.12),H.part(new THREE.TorusGeometry(0.05,0.01,6,14),"#c9a36a",0,-0.5,0.1,0,0,0,1,1,1),H.cyl("#cfe8f5",0,-0.5,0.1,0.045,0.006,Math.PI/2));},
 duckdoll:(P,H)=>{P.push(H.part(H.ICO,"#ffe066",0,-0.58,0.15,0,0,0,0.16,0.15,0.18),H.part(LO,"#ffe066",0,-0.47,0.19,0,0,0,0.11,0.11,0.11),H.box("#ff9f1c",0,-0.48,0.25,0.05,0.02,0.04));},
 skewer:(P,H)=>{P.push(H.cyl("#d9c7a0",0,-0.48,0.1,0.006,0.32));for(const y of [-0.42,-0.36,-0.3])P.push(H.part(LO,"#a0522d",0,y,0.1,0,0,0,0.065,0.05,0.065));if(!H.lite)P.push(H.part(LO,"#c0392b",0,-0.33,0.1,0,0,0,0.07,0.1,0.07));},
 mic:(P,H)=>{P.push(H.cyl("#222",0,-0.6,0.1,0.018,0.13),H.part(H.ICO,"#9aa3ad",0,-0.52,0.1,0,0,0,0.065,0.065,0.065));},
 pinwheel:(P,H)=>{P.push(H.cyl("#d9c7a0",0,-0.38,0.1,0.006,0.46));const C=[H.hd,"#f2c94c","#2a6fdb","#5a8f4e"];for(let i=0;i<4;i++){const a=i*Math.PI/2;P.push(H.box(C[i],Math.cos(a)*0.05,-0.16+Math.sin(a)*0.05,0.11,0.1,0.035,0.005,0,0,a+0.4));}},
 flashlight:(P,H)=>{P.push(H.cyl("#f2c230",0,-0.6,0.12,0.025,0.16,0.6,0,0),H.cyl("#2b2b33",0,-0.526,0.171,0.036,0.05,0.6,0,0),H.cyl("#fff7c2",0,-0.504,0.186,0.031,0.008,0.6,0,0));},
 pdumbrella:(P,H)=>{P.push(H.cyl("#444",0,-0.28,0.1,0.01,0.66),H.part(new THREE.ConeGeometry(0.42,0.2,8),"#2a6fdb",0,0.12,0.1,0,0,0,1,1,1),H.box("#5c4a3a",0,-0.62,0.13,0.018,0.05,0.07));},
 pdcoupon:(P,H)=>{P.push(H.box("#fff3a0",0.02,-0.56,0.12,0.006,0.09,0.15),H.box("#f2a93b",0.024,-0.56,0.12,0.004,0.07,0.13));},
 beadhand:(P,H)=>{for(let i=0;i<(H.lite?5:9);i++){const a=i/9*6.283;P.push(H.box("#4a2e1e",Math.sin(a)*0.05,-0.66+Math.cos(a)*0.05,0.1,0.024,0.024,0.024));}P.push(H.box("#c9a24a",0,-0.72,0.1,0.02,0.05,0.02));},
 clipboard:(P,H)=>{P.push(H.box("#a0703a",0.02,-0.58,0.1,0.03,0.26,0.2),H.box("#ffffff",0.037,-0.58,0.1,0.003,0.22,0.17),H.box("#9aa3ad",0.04,-0.46,0.1,0.012,0.03,0.06));}
};
/* 다리(엉덩이 기준, sx는 왼쪽 -1 오른쪽 1). 신발은 참을 돌려 기본 신발을 대신한다 */
const LEG={
 monkpants:(P,sx,H)=>{P.push(H.box(H.bot,0,-0.3,0,0.21,0.5,0.23),H.box("#ecebe4",0,-0.64,0.0,0.18,0.24,0.2));return false;},// 통 넓은 바지, 흰 행전
 gomusin:(P,sx,H)=>{const W="#f4f2ea";P.push(H.box(W,0,-0.83,0.05,0.16,0.07,0.27),H.box(W,0,-0.8,0.19,0.1,0.04,0.06,0.5,0,0));if(!H.lite)P.push(H.box("#d9d6cc",0,-0.795,0.03,0.12,0.012,0.16));return true;},
 cargo:(P,sx,H)=>{P.push(H.box(dk(H.bot,0.8),sx*0.09,-0.42,0,0.025,0.14,0.12));return false;},
 hikepants:(P,sx,H)=>{P.push(H.box(dk(H.bot,0.75),0,-0.45,0.098,0.17,0.12,0.008),H.box("#222",0,-0.3,0,0.176,0.012,0.196));return false;},
 gradgown:(P,sx,H)=>{P.push(H.box("#16161c",sx*-0.02,-0.36,0,0.2,0.5,0.24));return false;},
 hikeboot:(P,sx,H)=>{P.push(H.box(H.shoe,0,-0.72,0.015,0.19,0.22,0.22),H.box(H.shoe,0,-0.8,0.06,0.19,0.08,0.3),H.box("#222",0,-0.855,0.055,0.2,0.04,0.31));if(!H.lite)P.push(H.box("#d9c7a0",0,-0.72,0.127,0.06,0.15,0.008));return true;},
 clog:(P,sx,H)=>{P.push(H.box(H.shoe,0,-0.82,0.05,0.19,0.09,0.29),H.box(H.shoe,0,-0.78,-0.07,0.2,0.03,0.06));if(!H.lite)for(const z of [0.12,0.06])for(const x of [-0.04,0.04])P.push(H.box(dk(H.shoe,0.6),x,-0.775,z,0.025,0.006,0.025));return true;},
 rainboot:(P,sx,H)=>{P.push(H.box(H.shoe,0,-0.64,0.01,0.2,0.38,0.23),H.box(H.shoe,0,-0.81,0.07,0.2,0.08,0.25),H.box("#222",0,-0.85,0.045,0.21,0.03,0.3));return true;},
 loafer:(P,sx,H)=>{P.push(H.box(H.shoe==="#f5f5f5"?"#5b4636":H.shoe,0,-0.825,0.05,0.17,0.07,0.28),H.box("#222",0,-0.795,0.1,0.175,0.015,0.05));return true;},
 ledshoe:(P,sx,H)=>{P.push(H.box(H.shoe,0,-0.81,0.04,0.18,0.08,0.28),H.box(H.ac,0,-0.855,0.04,0.186,0.022,0.286));if(!H.lite)P.push(H.box(H.ac,sx*0.091,-0.8,0.04,0.004,0.02,0.2));return true;}
};
const SLEEVE={monkrobe:H=>H.top,monkrobe2:H=>H.top,clerical:H=>H.top,clerical2:H=>H.top,deptjk:H=>H.ac,labgown:()=>"#f6f6f2",gradgown:()=>"#16161c",xmasknit:()=>"#b3202a",windbrk:H=>H.top};
function hookAssets(){const A=window.ASSETS;if(!A||!A.hooks||A.hooks.__cos)return !!(A&&A.hooks&&A.hooks.__cos);A.hooks.__cos=1;
  A.hooks.body.push((ex,P,H)=>{for(const id of ex){const f=BODY[id];if(f)f(P,H);}});
  A.hooks.arm.push((ex,P,right,H)=>{if(!right)return;for(const id of ex){const f=ARM[id];if(f)f(P,H);}});
  A.hooks.leg.push((ex,P,sx,H)=>{let own=false;for(const id of ex){const f=LEG[id];if(f)own=f(P,sx,H)||own;}return own;});
  A.hooks.sleeve.push((ex,H)=>{for(const id of ex){const f=SLEEVE[id];if(f)return f(H);}return null;});
  return true;}

/* ───────── 상점, 제작, 가방 → 옷장 ───────── */
function defItems(){const I=T_(()=>window.RPGX._.ITEMS,null);if(!I)return false;
  for(const it of Object.values(BY)){const g=it.get;if(!g.shop)continue;const k="cos_"+it.id;
    if(!I[k])I[k]={n:L("꾸미기 상자: {s}","Outfit box: {s}").replace("{s}",it.n),slot:"deco",cos:it.id,rar:it.rar,v:g.shop[1],d:L("열면 옷장(V)에 들어가는 꾸미기 아이템","An outfit item that goes into your wardrobe (V) when opened")};}
  for(const [id,[,v]] of Object.entries(DYE_SHOP)){const d=T_(()=>Custom.DYES.find(x=>x[0]===id),null);if(!d)continue;const k="dye_"+id;
    if(!I[k])I[k]={n:L("염료: {s}","Dye: {s}").replace("{s}",d[2]),slot:"deco",dye:id,rar:v>=12000?3:v>=8000?2:1,v,d:L("옷장에서 모자, 가방, 손, 친구, 효과, 얼굴 소품을 이 색으로 물들일 수 있게 된다","Lets you dye hats, bags, hand items, pals, effects and face items this color in the wardrobe")};}
  return true;}
function addShops(){const SH=window.Shops;if(!SH||!SH.list)return false;const list=SH.list();if(!list||!list.length)return false;
  for(const it of Object.values(BY)){const g=it.get;if(!g.shop)continue;const sh=list.find(s=>s.id===g.shop[0]);if(sh&&!sh.sell.includes("cos_"+it.id))sh.sell.push("cos_"+it.id);}
  for(const [id,[shop]] of Object.entries(DYE_SHOP)){const sh=list.find(s=>s.id===shop);if(sh&&!sh.sell.includes("dye_"+id))sh.sell.push("dye_"+id);}
  return true;}
/* 제작 레시피: items-data.js를 읽은 뒤, items.js가 아이템을 만들기 전에 넣는다(이 파일은 그 사이에 실린다) */
(function addRecipes(){const D=window.ItemsData;if(!D||!D.RECIPES)return;
  for(const it of Object.values(BY)){const c=it.get.craft;if(!c)continue;const rid="cos_"+it.id;if(D.RECIPES.some(r=>r.id===rid))continue;
    D.RECIPES.push({id:rid,n:it.n,st:c[0],cat:"deco",need:c[1],out:{slot:"deco",cos:it.id,d:L("꾸미기 소품. 만들면 옷장(V)에 들어간다","Outfit item. Goes into your wardrobe (V) once crafted")},un:"auto",tier:it.rar>=3?2:1});}})();
/* 가방에 들어온 꾸미기 상자, 제작품, 염료는 옷장으로 옮긴다 */
function bagSweep(){const W=T_(()=>window.RPGX._.W,null),I=T_(()=>window.RPGX._.ITEMS,{});if(!W||!W.bag)return;
  for(let i=W.bag.length-1;i>=0;i--){const id=W.bag[i],d=I[id];if(!d)continue;
    if(d.cos&&BY[d.cos]){W.bag.splice(i,1);if(!grant(d.cos,null))T_(()=>__g.toast(L("이미 옷장에 있는 꾸미기예요: {s}","Already in your wardrobe: {s}").replace("{s}",BY[d.cos].n)));}
    else if(d.dye){W.bag.splice(i,1);giveDye(d.dye);}}}

/* ───────── 조건 획득 (칭호, 계절, 랭킹, 드랍) ───────── */
let lastDrop=-1;
function sweep(){
  const preStart=!R().started||!!document.getElementById("gm-title")||!!document.getElementById("gw-mode");
  for(const it of Object.values(BY)){if(S.own[it.id])continue;const g=it.get;
    if(g.season&&g.season.includes(month())){grant(it.id,L("계절 한정","Seasonal"),preStart);continue;}
    if(g.title&&hasTitle(g.title)){grant(it.id,L("칭호 보상","Title reward"),preStart);continue;}
    if(g.rank&&S.rank&&S.rank<=g.rank){grant(it.id,L("랭킹 보상","Ranking reward"),preStart);continue;}
    if((g.legend&&legends()>=g.legend)||(g.quest&&legendDone(g.quest))){grant(it.id,L("퀘스트 보상","Quest reward"),preStart);continue;}
    if(g.lv&&lv()>=g.lv){grant(it.id,null,true);continue;}}
  // 희귀 드랍: 아이템이 떨어질 때마다 1.2% 확률로 아직 없는 드랍 꾸미기 하나, 0.8%로 염료 하나
  const dn=T_(()=>Items.S.tot.drop,null);if(dn!=null){if(lastDrop<0)lastDrop=dn;
    while(lastDrop<dn){lastDrop++;if(Math.random()<0.012){const pool=Object.values(BY).filter(it=>it.get.drop&&!S.own[it.id]);if(pool.length){const it=pool[Math.floor(Math.random()*pool.length)];grant(it.id,L("희귀 드랍!","Rare drop!"));}}
      else if(Math.random()<0.008){const ds=Object.keys(DYE_SHOP).filter(k=>!S.dye[k]);if(ds.length)giveDye(ds[Math.floor(Math.random()*ds.length)]);}}}}
addEventListener("gwanak:rank",e=>{const d=e.detail||{},r=d.me&&+d.me.r;if(r>0&&(!S.rank||r<S.rank)){S.rank=r;save();sweep();}});

/* ───────── 발자국 ───────── */
const TRAIL={trduck:["duck","#ffb347"],trcat:["paw","#f3a64a"],trflower:["flower","#ffd1e0"],trstar:["star","#ffe27a"],trleaf:["leaf","#f2c94c"],trsnow:["snow","#f2f8ff"],trrain:["drop","#7cc8ff"],trhoof:["hoof","#f2c46b"]};
const TGEO={};
function trailGeo(kind){if(TGEO[kind])return TGEO[kind];const T=THREE;let g;
  const shape=pts=>{const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));return new T.ShapeGeometry(s);};
  const mergeG=gs=>{let n=0;for(const x of gs)n+=x.attributes.position.count;const pos=new Float32Array(n*3);let o=0;for(const x of gs){const a=x.index?x.toNonIndexed():x;pos.set(a.attributes.position.array,o*3);o+=a.attributes.position.count;}const r=new T.BufferGeometry();r.setAttribute("position",new T.BufferAttribute(pos,3));r.computeVertexNormals();return r;};
  const circ=(x,y,r,n=8)=>{const g=new T.CircleGeometry(r,n);g.translate(x,y,0);return g;};
  if(kind==="duck")g=shape([[0,-0.12],[0.1,0.08],[0.03,0.04],[0,0.12],[-0.03,0.04],[-0.1,0.08]]);
  else if(kind==="paw")g=mergeG([circ(0,-0.03,0.06),circ(-0.06,0.05,0.025,6),circ(-0.02,0.08,0.025,6),circ(0.02,0.08,0.025,6),circ(0.06,0.05,0.025,6)]);
  else if(kind==="flower")g=mergeG([0,1,2,3,4].map(i=>circ(Math.cos(i*1.2566)*0.05,Math.sin(i*1.2566)*0.05,0.04,6)).concat([circ(0,0,0.03,6)]));
  else if(kind==="star"){const p=[];for(let i=0;i<10;i++){const r=i%2?0.045:0.11,a=i/10*6.283+Math.PI/2;p.push([Math.cos(a)*r,Math.sin(a)*r]);}g=shape(p);}
  else if(kind==="leaf")g=shape([[0,-0.1],[0.11,0.04],[0.06,0.1],[0.0,0.05],[-0.06,0.1],[-0.11,0.04]]);
  else if(kind==="snow")g=mergeG([0,1,2].map(i=>{const b=new T.PlaneGeometry(0.2,0.025);b.rotateZ(i*1.047);return b;}));
  else if(kind==="hoof")g=mergeG([shape([[-0.012,-0.08],[-0.06,-0.06],[-0.07,0.02],[-0.045,0.09],[-0.012,0.07]]),shape([[0.012,-0.08],[0.012,0.07],[0.045,0.09],[0.07,0.02],[0.06,-0.06]])]);
  else g=mergeG([circ(0,-0.02,0.06,10),shape([[-0.045,0.02],[0,0.12],[0.045,0.02]])]);
  g.rotateX(-Math.PI/2);TGEO[kind]=g;return g;}
const TR={pools:{},next:{},born:{},walkers:new Map(),t:0};
const TN=48;
function pool(kind,color){const k=kind;if(TR.pools[k])return TR.pools[k];const T=THREE,G=window.__g;if(!G||!G.scene)return null;
  const m=new T.InstancedMesh(trailGeo(kind),new T.MeshBasicMaterial({color,transparent:true,opacity:0.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),TN);
  m.frustumCulled=false;m.renderOrder=2;const z=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<TN;i++)m.setMatrixAt(i,z);m.instanceMatrix.needsUpdate=true;G.scene.add(m);
  TR.pools[k]=m;TR.next[k]=0;TR.born[k]=new Float32Array(TN).fill(-99);return m;}
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V3=new THREE.Vector3(),SC=new THREE.Vector3(),YA=new THREE.Vector3(0,1,0);
function stamp(id,x,z,yaw,side){const tr=TRAIL[id];if(!tr)return;const m=pool(tr[0],tr[1]);if(!m)return;const G=window.__g;const k=tr[0];const i=TR.next[k];TR.next[k]=(i+1)%TN;
  const ox=Math.cos(yaw)*0.12*side,oz=-Math.sin(yaw)*0.12*side;const y=T_(()=>G.hAt(x,z),0)+0.04;
  Q.setFromAxisAngle(YA,yaw);V3.set(x+ox,y,z+oz);SC.set(1,1,1);M4.compose(V3,Q,SC);m.setMatrixAt(i,M4);m.instanceMatrix.needsUpdate=true;TR.born[k][i]=TR.t;}
/* 걷는 사람 하나: 1.1m마다 발자국 하나(좌우 번갈아). 내 것 + 가까운 8명 */
function walk(key,id,x,z,yaw){let w=TR.walkers.get(key);if(!w){w={x,z,acc:0,side:1};TR.walkers.set(key,w);}
  const d=Math.hypot(x-w.x,z-w.z);w.x=x;w.z=z;if(d>6)return;w.acc+=d;if(w.acc>=1.1){w.acc=0;w.side=-w.side;stamp(id,x,z,yaw,w.side);}w.t=TR.t;}
function trailTick(dt){const G=window.__g;if(!G||!G.P)return;
  const C=window.Custom;const mine=C&&C.S&&C.S.on&&C.S.trail!=="none"&&C.unlocked(C.S.trail)?C.S.trail:null;
  const N=window.__net,onl=N&&N.status&&N.status()==="online";
  let hasPool=false;for(const _ in TR.pools){hasPool=true;break;}
  if(!mine&&!onl&&!hasPool)return;
  TR.t+=dt;
  if(mine&&!G.P.inside&&!G.P.riding)walk("me",mine,G.P.x,G.P.z,G.P.yaw||0);
  if(onl&&N.players){let n=0;const ps=T_(()=>N.players(),[]);const near=[];
    for(const p of ps){if(!p.online||!p.sameCh||!p.look)continue;const u=T_(()=>C.unpack(p.look.acc),{});if(!u.trail)continue;const d=Math.hypot(p.x-G.P.x,p.z-G.P.z);if(d<60)near.push([d,p,u.trail]);}
    near.sort((a,b)=>a[0]-b[0]);for(const [,p,t] of near){if(n++>=8)break;const w=TR.walkers.get(p.id);const yaw=w?Math.atan2(p.x-w.x,p.z-w.z):0;walk(p.id,t,p.x,p.z,yaw);}}
  // 사라지기: 6초 동안 줄어든다(행렬만 바꿈)
  for(const k in TR.pools){const m=TR.pools[k],b=TR.born[k];let dirty=false;for(let i=0;i<TN;i++){const age=TR.t-b[i];if(age<0||age>7)continue;dirty=true;const s=age<5?1:Math.max(0,1-(age-5)/2);
      m.getMatrixAt(i,M4);M4.decompose(V3,Q,SC);SC.set(s,s,s);M4.compose(V3,Q,SC);m.setMatrixAt(i,M4);if(s===0)b[i]=-99;}if(dirty)m.instanceMatrix.needsUpdate=true;}
  if(TR.walkers.size>40)for(const [k,w] of TR.walkers)if(TR.t-(w.t||0)>30)TR.walkers.delete(k);}
/* 옷장 미리 보기: 발밑에 발자국 몇 개를 늘어놓는다 */
function preview(PV,id){if(PV.trailG){PV.pivot.remove(PV.trailG);PV.trailG=null;}const tr=TRAIL[id];if(!tr)return;const T=THREE;
  const g=new T.Group();const mat=new T.MeshBasicMaterial({color:tr[1],transparent:true,opacity:0.9,depthWrite:false});
  for(let i=0;i<5;i++){const m=new T.Mesh(trailGeo(tr[0]),mat);m.position.set((i%2?0.12:-0.12),0.02,-0.4-i*0.45);m.scale.setScalar(1.3);g.add(m);}PV.pivot.add(g);PV.trailG=g;}
function previewTick(){}

/* ───────── 붙이기 ───────── */
let last=performance.now();
function frame(){const now=performance.now(),dt=Math.min(0.1,(now-last)/1000);last=now;if(!document.hidden){try{trailTick(dt);}catch(e){}}requestAnimationFrame(frame);}
(function wait(n){const a=addToCustom(),b=hookAssets();if(!(a&&b)&&n<300){setTimeout(()=>wait(n+1),100);return;}
  if(a&&b&&window.Custom&&Custom.S.on)T_(()=>Custom.apply());})(0);
(function wait2(n){const a=defItems(),b=addShops();if((!a||!b)&&n<240){setTimeout(()=>wait2(n+1),500);return;}})(0);
setInterval(()=>{if(!window.__g)return;try{bagSweep();sweep();}catch(e){console.warn("Cosmetics",e);}},2500);
requestAnimationFrame(frame);
/* 처음 들어오면 공짜 항목은 바로 가진 것으로 친다(도감 수 세기용) */
for(const it of Object.values(BY))if(it.get.free&&!S.own[it.id])S.own[it.id]=1;save();

window.Cosmetics={ITEMS:BY,info,owned,isOpen,grant,dyeOk,giveDye,DYE_SHOP,TRAIL,preview,previewTick,howOf,
  count:()=>Object.values(BY).filter(it=>isOpen(it.id)).length,total:()=>IT.length,
  /* 얻어서 연 꾸미기 수(처음부터 열린 기본 항목은 세지 않는다): 새 항목은 공짜가 아닌 것, 기존 항목은 잠금 조건이 있는 것 */
  ownedCount:()=>{let n=Object.values(BY).filter(it=>!it.get.free&&isOpen(it.id)).length;try{const C=window.Custom;for(const k of Object.keys(C.OPTS))for(const [v] of C.OPTS[k])if(!BY[v]&&C.UNLOCK[v]&&C.unlocked(v))n++;}catch(_){}return n;},
  get S(){return S;},collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign({v:1,own:{},dye:{},rank:0,seen:{}},o);save();}}};
})();
