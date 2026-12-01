/* NPC 개성 아트웍 & 스타일링 스튜디오 (npc-art.js) - window.NpcArt
   1) 24종 신규 개성 3D 캐릭터 아트 파츠 (ASSETS.hooks 확장, 초기 부팅 용량 영향 0B):
      - 헤어 7종: 양갈래 트윈테일, 울프컷, 쉼표 가르마, 뽀글이 펌, 히메컷, 땋은 옆머리, 투톤 브릿지 염색
      - 표정 6종: 윙크, 반짝 눈빛, 시크 도도, 나른 반눈, 고양이 입(:3), 열정 눈썹
      - 개성 소품 11종: 여우 귀, 별빛 궤도 오라, 별 배지 베레모, 별 초커, 폭신한 꼬리, 스케이트보드, 미니 이젤 캔버스, 고양이 케이프, 화가 팔레트, 펜 태블릿, 타피오카 버블티
      - 교내 고양이(치즈/까망/삼색이) 전용 털색 및 3D 소품(리본/왕관/베레모/선글라스/방울 목걸이/목도리/날개/망토/천사 고리) 지원
   2) 실시간 2D 캐릭터 일러스트 초상화 생성기 (256x256 캔버스):
      - 6종 아트 카드 프레임(관악 봄빛, 버들골 노을, 샤로수 네온, 미대 아틀리에, 천문대 별밤, 전설의 골드)
      - NPC의 실제 헤어, 피부, 표정, 안경, 모자, 과잠/의상, 어깨 친구, 오라를 실시간 반영한 일러스트를 대화 카드, 빙의 HUD, 레이더, 스튜디오에 표시
   3) 캠퍼스 전체 NPC 개성 자동 스타일링 + 인터랙티브 3D/2D NPC 아트웍 스튜디오:
      - 모든 로밍 NPC의 신분과 Mind 취미/성격에 어울리는 조화로운 개성 스타일을 자동 적용(계절/비 공존)
      - 대화 카드, 빙의 상단 바, 레이더, FunHub, Shift+C 단축키로 언제든 스튜디오를 열어 3D 턴테이블 + 2D 초상화를 보며 자유롭게 커스터마이징
      - 커스텀 별명/한마디, 12종 원클릭 개성 프리셋, 내 캐릭터(Custom)와 스타일 복사/가져오기, PNG 초상화 카드 저장, 꾸민 NPC 갤러리
   저장: localStorage gwanak-npcart-v1 + RPGSave.register("npcart"). ?npcart=0 끄기.
   API: window.NpcArt = { ready, off, openStudio, closeStudio, isOpen, artOf, lookOf, portraitURL, renderPortrait, applyNPC, applyAll, applyCatArtTo, setArt, resetNPC, applyPreset, PRESETS, FRAMES, S } */
(function(){
"use strict";
if(window.NpcArt)return;
const API=window.NpcArt={ready:false};
if(typeof document==="undefined"||/[?&]npcart=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("npc-art.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("npcart",()=>({
  v:1,
  autoStyle:true,
  customs:{},
  styledKeys:[],
  doneTitle:false
}));
const S=()=>ST.S;API.S=S;
K.cap("npcart",{max:5,xp:160,money:12000});

/* ───────── 팔레트 & 선택 항목 데이터 ───────── */
const SKIN=["#f5dcc4","#f1d2b3","#e8c09c","#d9a982","#c68e63","#a0704a","#7a5236"];
const HAIRC=[
  "#1d1a18","#2c211b","#4a3426","#6b4a2e","#a8763e","#d8b56a",
  "#b9b9b9","#f2f2f2","#8b1e2d","#e9776b","#ff8fc4","#c084fc",
  "#6c5ce7","#4a6fd6","#38bdf8","#2ec4b6","#5a8f4e","#f59e0b"
];
const CLOTH=[
  "#ffffff","#e8ecf2","#1c2230","#3d3d46","#24324a","#3b5b8a",
  "#9ad1ff","#2ec4b6","#5a8f4e","#b5e48c","#f2c94c","#ff9f1c",
  "#ff6b6b","#e71d36","#6d1f2a","#ff8fc4","#cdb4db","#6c5ce7",
  "#c9b79c","#5c4a3a"
];
const BOTC=["#2c2c33","#2f3e55","#3b5b8a","#4d6a9a","#5c5246","#c8b6a6","#3d3a33","#6d1f2a","#e8ecf2","#4a4e3c"];
const SHOEC=["#f5f5f5","#222222","#5b4636","#e71d36","#3b5b8a","#f2c94c","#ff8fc4","#2ec4b6"];
const ACCC=[
  "#e9776b","#38bdf8","#f0b33a","#a78bfa","#34d399","#ff6b9d",
  "#7a1f2a","#1f2a44","#222222","#f2f2f2","#2e5e4e","#d9c7a0",
  "#ff9f1c","#6c5ce7","#5ec2b0","#d4af37"
];

const DEPTC=[
  [L("인문대","Humanities"),"#6d1f2a","#f2f2f2"],
  [L("사회대","Social Sci"),"#1f2a44","#f2c94c"],
  [L("자연대","Natural Sci"),"#2e5e4e","#f2f2f2"],
  [L("공대","Engineering"),"#24324a","#e9776b"],
  [L("경영대","Business"),"#3b4a6b","#d9c7a0"],
  [L("농생대","Agriculture"),"#4a6b2e","#f2f2f2"],
  [L("미대","Fine Arts"),"#222222","#ff8fc4"],
  [L("음대","Music"),"#5a2e6b","#f0b33a"],
  [L("사범대","Education"),"#1e5a8b","#f2f2f2"],
  [L("생활대","Human Eco"),"#8b4a1e","#f6f0dc"],
  [L("수의대","Veterinary"),"#2e6b6b","#f2f2f2"],
  [L("약대","Pharmacy"),"#6b2e2e","#9cf0d0"],
  [L("의대","Medicine"),"#16161c","#c0c7cf"],
  [L("간호대","Nursing"),"#e8ecf2","#3b5b8a"],
  [L("자유전공","Liberal"),"#7b2cbf","#f2f2f2"],
  [L("대학원","Grad School"),"#3d3d46","#d4af37"]
];

const HAIR_OPTS=[
  ["short",L("짧은 머리","Short Hair"),"✂️"],
  ["h_parted",L("쉼표 가르마","Parted Bangs"),"💫"],
  ["h_wolfcut",L("울프컷","Wolf Cut"),"🐺"],
  ["bob",L("단발머리","Bob Cut"),"🎀"],
  ["long",L("긴 생머리","Long Straight"),"🌊"],
  ["h_hime",L("히메컷","Hime Cut"),"🌸"],
  ["h_twintail",L("양갈래 트윈테일","Twin-Tails"),"🎀"],
  ["pony",L("포니테일","Ponytail"),"✨"],
  ["bun",L("똥머리 번","Hair Bun"),"🍡"],
  ["h_braid",L("땋은 옆머리","Side Braid"),"🌿"],
  ["h_curly",L("뽀글이 펌","Fluffy Curly"),"☁️"],
  ["messy",L("부스스 연구실펌","Messy Hair"),"⚡"],
  ["bald",L("민머리","Bald"),"🥚"]
];

const EXPR_OPTS=[
  ["none",L("기본 눈빛","Classic"),"🙂"],
  ["f_sparkle",L("반짝 눈빛","Sparkly Eyes"),"✨"],
  ["f_wink",L("윙크 미소","Wink Smile"),"😉"],
  ["f_cool",L("시크 도도","Cool Smirk"),"😎"],
  ["f_sleepy",L("나른 반눈","Sleepy Chill"),"😪"],
  ["f_catmouth",L("고양이 입 :3","Cat Mouth :3"),"😺"],
  ["f_brows",L("열정 눈썹","Passionate"),"🔥"]
];

const FACE_OPTS=[
  ["none",L("없음","None"),"⬜"],
  ["glasses",L("뿔테 안경","Glasses"),"👓"],
  ["roundglass",L("동그란 안경","Round Glasses"),"🤓"],
  ["topglass",L("과탑 안경","Honor Glasses"),"📘"],
  ["sunglass",L("선글라스","Sunglasses"),"🕶️"],
  ["starglass",L("별 선글라스","Star Shades"),"🤩"],
  ["heartglass",L("하트 안경","Heart Glasses"),"😍"],
  ["goggles",L("실험 고글","Lab Goggles"),"🥽"],
  ["monocle",L("외알 안경","Monocle"),"🧐"],
  ["blush",L("발그레 볼터치","Rosy Blush"),"🌸"],
  ["freckles",L("주근깨","Freckles"),"✨"],
  ["bandaid",L("볼 반창고","Cheek Bandage"),"🩹"],
  ["darkcircle",L("다크서클","Dark Circles"),"☕"],
  ["mask",L("마스크","Mask"),"😷"],
  ["beard",L("멋진 수염","Beard"),"🧔"],
  ["eyepatch",L("안대","Eyepatch"),"🏴‍☠️"]
];

const FIT_OPTS=[
  ["tee",L("티셔츠","T-Shirt"),"👕"],
  ["hood",L("후드티","Hoodie"),"🧥"],
  ["deptjk",L("학과 과잠","Dept Jacket"),"🎓"],
  ["varsity",L("클래식 과잠","Varsity"),"🏫"],
  ["cardigan",L("가디건","Cardigan"),"🧶"],
  ["knitvest",L("니트 조끼","Knit Vest"),"🧣"],
  ["check",L("체크 셔츠","Plaid Shirt"),"👔"],
  ["windbrk",L("바람막이","Windbreaker"),"🌬️"],
  ["art_hoodie_cat",L("코지 케이프","Cozy Capelet"),"🧸"],
  ["blazer",L("블레이저 정장","Blazer & Tie"),"🤵"],
  ["trench",L("트렌치 코트","Trench Coat"),"🧥"],
  ["labcoat",L("실험실 가운","Lab Coat"),"🥼"],
  ["padding",L("롱패딩","Long Puffer"),"❄️"],
  ["track",L("트레이닝복","Tracksuit"),"🏃"],
  ["jersey",L("야구 유니폼","Baseball Jersey"),"⚾"],
  ["hanbok",L("개량 한복","Modern Hanbok"),"🎎"],
  ["apron",L("아틀리에 앞치마","Atelier Apron"),"🎨"],
  ["snutee",L("캠퍼스 굿즈 티","Campus Tee"),"🏛️"],
  ["gradgown",L("학위복","Grad Gown"),"🎓"],
  ["raincoat",L("컬러 우비","Raincoat"),"☔"]
];

const BT_OPTS=[
  ["pants",L("긴 바지","Long Pants"),"👖"],
  ["shorts",L("반바지","Shorts"),"🩳"],
  ["jogger",L("조거 팬츠","Jogger Pants"),"🏃"],
  ["skirt",L("미니 치마","Skirt"),"👗"],
  ["plaidskirt",L("체크 치마","Plaid Skirt"),"🎀"],
  ["longskirt",L("롱 스커트","Long Skirt"),"🌿"],
  ["cargo",L("카고 바지","Cargo Pants"),"🎒"],
  ["overall",L("멜빵바지","Overalls"),"🧑‍🎨"],
  ["hikepants",L("등산 바지","Hiking Pants"),"🥾"]
];

const FOOT_OPTS=[
  ["shoes",L("운동화","Sneakers"),"👟"],
  ["ledshoe",L("불빛 운동화","LED Sneakers"),"💡"],
  ["loafer",L("로퍼","Loafers"),"👞"],
  ["boots",L("부츠","Boots"),"👢"],
  ["hikeboot",L("등산화","Hiking Boots"),"🥾"],
  ["slipper",L("삼선 슬리퍼","Lab Slides"),"🩴"],
  ["clog",L("구멍 샌들","Clogs"),"🩴"],
  ["rainboot",L("컬러 장화","Rain Boots"),"☔"]
];

const HAT_OPTS=[
  ["none",L("없음","None"),"⬜"],
  ["art_beret_star",L("별빛 화가 베레모","Star Artist Beret"),"🎨"],
  ["beret",L("클래식 베레모","Beret"),"🖌️"],
  ["cap",L("야구 모자","Baseball Cap"),"🧢"],
  ["beanie",L("니트 비니","Beanie"),"🧶"],
  ["bucket",L("버킷햇","Bucket Hat"),"👒"],
  ["headphone",L("헤드폰","Headphones"),"🎧"],
  ["art_fox",L("여우 귀 머리띠","Fox Ears"),"🦊"],
  ["catears",L("고양이 귀","Cat Ears"),"🐱"],
  ["bunny",L("토끼 귀","Bunny Ears"),"🐰"],
  ["roeband",L("노루 귀 머리띠","Roe Deer Ears"),"🦌"],
  ["cherryband",L("벚꽃 화관","Sakura Crown"),"🌸"],
  ["ginkgoband",L("은행잎 화관","Ginkgo Crown"),"🍂"],
  ["ribbon",L("리본 머리띠","Ribbon"),"🎀"],
  ["flower",L("꽃 한 송이","Flower Pin"),"🌼"],
  ["sprout",L("새싹 머리핀","Sprout Pin"),"🌱"],
  ["ducktop",L("머리 위 오리","Duck Plush"),"🐥"],
  ["frogcap",L("개구리 모자","Frog Hat"),"🐸"],
  ["sunhat",L("챙 모자","Sun Hat"),"☀️"],
  ["straw",L("밀짚모자","Straw Hat"),"🌾"],
  ["hikerhat",L("등산 모자","Hiker Hat"),"⛰️"],
  ["gradcap",L("학사모","Grad Cap"),"🎓"],
  ["crown",L("황금 왕관","Gold Crown"),"👑"],
  ["gat",L("전통 갓","Traditional Gat"),"🎩"],
  ["santa",L("산타 모자","Santa Hat"),"🎅"],
  ["propeller",L("프로펠러 모자","Propeller Cap"),"🚁"]
];

const NECK_OPTS=[
  ["none",L("없음","None"),"⬜"],
  ["art_choker",L("별 펜던트 초커","Star Choker"),"⭐"],
  ["scarf",L("포근한 목도리","Cozy Scarf"),"🧣"],
  ["bowtie",L("나비넥타이","Bow Tie"),"🎀"],
  ["necktie",L("넥타이","Necktie"),"👔"],
  ["camera",L("필름 카메라","Film Camera"),"📷"],
  ["lanyard",L("캠퍼스 출입증","Campus ID"),"🪪"],
  ["medal",L("금메달","Gold Medal"),"🏅"],
  ["whistle",L("호루라기","Whistle"),"📣"]
];

const BACK_OPTS=[
  ["none",L("없음","None"),"⬜"],
  ["art_skate",L("스케이트보드","Skateboard"),"🛹"],
  ["art_canvas",L("미니 이젤 캔버스","Mini Easel"),"🖼️"],
  ["guitar",L("어쿠스틱 기타","Acoustic Guitar"),"🎸"],
  ["violin",L("바이올린 케이스","Violin Case"),"🎻"],
  ["cello",L("첼로 케이스","Cello Case"),"🎼"],
  ["backpack",L("책가방","Backpack"),"🎒"],
  ["ecobag",L("에코백","Tote Bag"),"🛍️"],
  ["bag",L("크로스백","Crossbody Bag"),"👜"],
  ["duckpack",L("오리 인형 배낭","Duck Backpack"),"🦆"],
  ["tube",L("미대 화구통","Art Tube"),"🖌️"],
  ["bookpile",L("전공책 더미","Book Stack"),"📚"],
  ["janggu",L("풍물패 장구","Janggu Drum"),"🥁"],
  ["cape",L("히어로 망토","Hero Cape"),"🦸"],
  ["wings",L("천사 날개","Angel Wings"),"🪽"],
  ["butterfly",L("나비 날개","Butterfly Wings"),"🦋"],
  ["mechwing",L("기계 날개","Mech Wings"),"🤖"],
  ["dronepack",L("드론 배낭","Drone Pack"),"🛸"]
];

const HAND_OPTS=[
  ["none",L("빈손","Empty"),"⬜"],
  ["art_palette",L("화가 팔레트 & 붓","Artist Palette"),"🎨"],
  ["art_tablet",L("펜 태블릿","Drawing Tablet"),"📱"],
  ["art_bubbletea",L("타피오카 버블티","Bubble Tea"),"🧋"],
  ["coffee",L("따뜻한 커피","Hot Coffee"),"☕"],
  ["iced",L("아이스 아메리카노","Iced Americano"),"🧊"],
  ["tumbler",L("텀블러","Tumbler"),"🥤"],
  ["dejawa",L("데자와 캔","Dejawa Can"),"🥫"],
  ["book",L("전공책","Textbook"),"📖"],
  ["laptop",L("노트북","Laptop"),"💻"],
  ["phone",L("스마트폰","Phone"),"📱"],
  ["handcam",L("레트로 캠코더","Camcorder"),"📹"],
  ["mic",L("버스킹 마이크","Busking Mic"),"🎤"],
  ["lightstick",L("축제 응원봉","Lightstick"),"✨"],
  ["bouquet",L("꽃다발","Flower Bouquet"),"💐"],
  ["duckdoll",L("오리 인형","Duck Plush"),"🐤"],
  ["fishbread",L("붕어빵","Bungeoppang"),"🐟"],
  ["icecream",L("아이스크림","Ice Cream"),"🍦"],
  ["umbrella",L("우산","Umbrella"),"☂️"],
  ["balloon",L("풍선","Balloon"),"🎈"],
  ["pinwheel",L("바람개비","Pinwheel"),"🎐"],
  ["flowerpot",L("연구실 화분","Lab Plant"),"🪴"]
];

const PET_OPTS=[
  ["none",L("없음","None"),"⬜"],
  ["petcat",L("어깨 고양이","Shoulder Cat"),"🐱"],
  ["petduck",L("자하연 오리","Jahayeon Duck"),"🦆"],
  ["petsquirrel",L("청설모","Squirrel"),"🐿️"],
  ["petchip",L("다람쥐","Chipmunk"),"🌰"],
  ["petmagpie",L("캠퍼스 까치","Magpie"),"🐦"],
  ["petfrog",L("자하연 개구리","Frog"),"🐸"],
  ["petowl",L("부엉이","Owl"),"🦉"],
  ["petrobot",L("배달 로봇","Delivery Bot"),"🤖"],
  ["petcarp",L("잉어 Mk.II","Carp Mk.II"),"🐟"],
  ["pethaetae",L("꼬마 해태","Mini Haetae"),"🦁"],
  ["petfairy",L("관악 요정","Gwanak Fairy"),"🧚"],
  ["petboar",L("아기 멧돼지","Baby Boar"),"🐗"],
  ["petsnail",L("달팽이","Snail"),"🐌"]
];

const FX_OPTS=[
  ["none",L("없음","None"),"⬜"],
  ["art_halo_star",L("별빛 궤도 오라","Star Orbit Aura"),"🪐"],
  ["halo",L("천사 고리","Angel Halo"),"😇"],
  ["fxnote",L("둥실 음표","Music Notes"),"🎵"],
  ["fxheart",L("두근 하트","Floating Heart"),"💖"],
  ["fxstar",L("반짝 별","Twinkle Star"),"⭐"],
  ["fxbulb",L("번뜩 전구","Eureka Bulb"),"💡"],
  ["fxcoffee",L("향긋 커피 김","Coffee Steam"),"☕"],
  ["fxsakura",L("흩날리는 벚꽃","Sakura Petals"),"🌸"],
  ["fxleaf",L("가을 낙엽","Autumn Leaves"),"🍁"],
  ["fxsnow",L("겨울 눈송이","Snowflakes"),"❄️"],
  ["fxbook",L("머리 위 책탑","Book Tower"),"📚"],
  ["fxfire",L("열정 불꽃","Passion Flame"),"🔥"],
  ["fxzzz",L("나른 쿨쿨","Sleepy Zzz"),"💤"]
];

const FRAMES=[
  {id:"spring",n:L("관악 봄빛","Gwanak Spring"),i:"🌸",c1:"#fce7f3",c2:"#bae6fd",bd:"#f472b6",ink:"#831843"},
  {id:"sunset",n:L("버들골 노을","Beodeul Sunset"),i:"🌅",c1:"#fde68a",c2:"#fb7185",bd:"#f59e0b",ink:"#7c2d12"},
  {id:"neon",n:L("샤로수 네온","Neon City"),i:"🌃",c1:"#0f172a",c2:"#312e81",bd:"#38bdf8",ink:"#e0f2fe"},
  {id:"atelier",n:L("미대 아틀리에","Art Atelier"),i:"🎨",c1:"#fef3c7",c2:"#e7e5e4",bd:"#d97706",ink:"#44403c"},
  {id:"starlight",n:L("천문대 별밤","Starlight Night"),i:"🌌",c1:"#1e1b4b",c2:"#4c1d95",bd:"#c084fc",ink:"#ede9fe"},
  {id:"gold",n:L("전설의 골드","Legend Gold"),i:"👑",c1:"#172554",c2:"#1e3a5f",bd:"#facc15",ink:"#fef08a"}
];
API.FRAMES=FRAMES;

/* 교내 고양이 전용 옵션 */
const CAT_FURS=[
  ["#f3a64a",L("치즈 태비","Cheese Tabby"),false],
  ["#2c2d34",L("까망 턱시도","Midnight Black"),false],
  ["#f5efe6",L("삼색 고양이","Calico Tri-color"),true],
  ["#f7e4c6",L("크림 라떼","Cream Latte"),false],
  ["#9ca3af",L("러시안 실버","Silver Gray"),false],
  ["#fbcfe8",L("벚꽃 솜사탕","Sakura Pink"),false],
  ["#c4b5fd",L("별밤 라벤더","Starlight Lavender"),false],
  ["#7dd3fc",L("자하연 소다","Jahayeon Sky"),false]
];
const CAT_HATS=[
  ["none",L("없음","None"),"⬜"],
  ["ribbon",L("리본","Ribbon"),"🎀"],
  ["crown",L("미니 왕관","Mini Crown"),"👑"],
  ["beret",L("화가 베레모","Mini Beret"),"🎨"],
  ["flower",L("벚꽃 핀","Blossom Pin"),"🌸"],
  ["sprout",L("새싹","Sprout"),"🌱"]
];
const CAT_FACES=[
  ["none",L("없음","None"),"⬜"],
  ["sunglass",L("힙스터 선글라스","Cool Shades"),"🕶️"],
  ["roundglass",L("똑똑이 안경","Round Glasses"),"🤓"],
  ["blush",L("발그레 볼터치","Cute Blush"),"🌸"]
];
const CAT_NECKS=[
  ["none",L("없음","None"),"⬜"],
  ["bell",L("황금 방울 목걸이","Gold Bell Collar"),"🔔"],
  ["scarf",L("포근 목도리","Cozy Scarf"),"🧣"],
  ["bowtie",L("나비넥타이","Bow Tie"),"🎀"]
];
const CAT_BACKS=[
  ["none",L("없음","None"),"⬜"],
  ["cape",L("히어로 망토","Hero Cape"),"🦸"],
  ["wings",L("천사 날개","Angel Wings"),"🪽"],
  ["backpack",L("탐험 배낭","Mini Pack"),"🎒"]
];
const CAT_FXS=[
  ["none",L("없음","None"),"⬜"],
  ["halo",L("천사 고리","Angel Halo"),"😇"],
  ["fxstar",L("반짝 별","Star Aura"),"⭐"],
  ["fxheart",L("하트","Heart Aura"),"💖"]
];

/* ───────── 12종 원클릭 개성 아트 프리셋 ───────── */
const PRESETS=[
  {id:"indie",i:"🎸",n:L("버들골 인디밴드","Beodeul Indie Band"),d:L("울프컷, 기타, 음표 오라","Wolf cut, guitar, music notes"),
    v:{hs:"h_wolfcut",hair:"#2c211b",streak:true,expr:"f_cool",face:"none",fit:"hood",top:"#1c2230",bt:"cargo",bot:"#2c2c33",foot:"boots",shoe:"#222222",hat:"beanie",hatc:"#7a1f2a",neck:"art_choker",back:"guitar",hand:"mic",pet:"none",fx:"fxnote",accc:"#e9776b",frame:"neon",nick:L("버들골 기타리스트","Beodeul Guitarist")}},
  {id:"painter",i:"🎨",n:L("미대 베레모 작가","Fine Arts Painter"),d:L("별빛 베레모, 팔레트, 이젤","Star beret, palette, easel"),
    v:{hs:"h_braid",hair:"#6b4a2e",streak:false,expr:"f_sparkle",face:"roundglass",fit:"apron",top:"#ffffff",bt:"longskirt",bot:"#5c5246",foot:"loafer",shoe:"#5b4636",hat:"art_beret_star",hatc:"#7a1f2a",neck:"scarf",back:"art_canvas",hand:"art_palette",pet:"none",fx:"none",accc:"#f0b33a",frame:"atelier",nick:L("관악 수채화 작가","Gwanak Painter")}},
  {id:"labgenius",i:"💻",n:L("138동 랩실 천재","Bldg 138 Lab Genius"),d:L("쉼표머리, 과탑안경, 전구 오라","Parted hair, honor glasses, bulb"),
    v:{hs:"h_parted",hair:"#1d1a18",streak:true,expr:"f_sparkle",face:"topglass",fit:"labcoat",top:"#24324a",bt:"pants",bot:"#2f3e55",foot:"ledshoe",shoe:"#f5f5f5",hat:"headphone",hatc:"#1f2a44",neck:"lanyard",back:"dronepack",hand:"laptop",pet:"petrobot",fx:"fxbulb",accc:"#38bdf8",frame:"neon",nick:L("알고리즘 장인","Algorithm Ace")}},
  {id:"idol",i:"🌸",n:L("봄날 캠퍼스 아이돌","Spring Campus Idol"),d:L("양갈래, 벚꽃 화관, 별빛 오라","Twin-tails, sakura crown, orbit"),
    v:{hs:"h_twintail",hair:"#ff8fc4",streak:false,expr:"f_wink",face:"blush",fit:"cardigan",top:"#ffffff",bt:"plaidskirt",bot:"#2f3e55",foot:"loafer",shoe:"#5b4636",hat:"cherryband",hatc:"#ff8fc4",neck:"bowtie",back:"wings",hand:"art_bubbletea",pet:"petfairy",fx:"fxsakura",accc:"#ff6b9d",frame:"spring",nick:L("관악 봄의 요정","Spring Fairy")}},
  {id:"catbutler",i:"🐱",n:L("자하연 고양이 집사","Jahayeon Cat Butler"),d:L("여우/고양이 귀, 꼬리, 어깨냥","Cat ears, fluffy tail, shoulder cat"),
    v:{hs:"bob",hair:"#a8763e",streak:false,expr:"f_catmouth",face:"blush",fit:"art_hoodie_cat",top:"#f2c94c",bt:"skirt",bot:"#5c5246",foot:"shoes",shoe:"#f5f5f5",hat:"catears",hatc:"#222222",neck:"art_choker",back:"ecobag",hand:"fishbread",pet:"petcat",fx:"fxheart",tail:true,accc:"#ff9f1c",frame:"sunset",nick:L("자하연 냥집사","Cat Whisperer")}},
  {id:"skater",i:"🛹",n:L("캠퍼스 스트릿 스케이터","Campus Street Skater"),d:L("스케이트보드, 비니, 버블티","Skateboard, cap, bubble tea"),
    v:{hs:"h_curly",hair:"#1d1a18",streak:true,expr:"f_brows",face:"bandaid",fit:"deptjk",top:"#24324a",bt:"jogger",bot:"#2c2c33",foot:"ledshoe",shoe:"#f5f5f5",hat:"cap",hatc:"#e9776b",neck:"none",back:"art_skate",packc:"#38bdf8",hand:"art_bubbletea",pet:"none",fx:"fxstar",accc:"#38bdf8",frame:"neon",nick:L("순환도로 보더","Campus Skater")}},
  {id:"foxspirit",i:"🦊",n:L("관악산 여우 수호령","Gwanaksan Fox Spirit"),d:L("여우 귀 & 꼬리, 개량한복, 별궤도","Fox ears & tail, hanbok, star orbit"),
    v:{hs:"h_hime",hair:"#f2f2f2",streak:true,expr:"f_wink",face:"blush",fit:"hanbok",top:"#ffffff",bt:"longskirt",bot:"#6d1f2a",foot:"loafer",shoe:"#222222",hat:"art_fox",hatc:"#e9776b",neck:"none",back:"none",hand:"pinwheel",pet:"none",fx:"art_halo_star",tail:true,accc:"#e9776b",fxc:"#facc15",frame:"starlight",nick:L("관악 여우령","Fox Guardian")}},
  {id:"barista",i:"☕",n:L("감성 카페 바리스타","Cozy Cafe Barista"),d:L("니트조끼, 커피 김, 따뜻한 미소","Knit vest, coffee steam, warm smile"),
    v:{hs:"h_parted",hair:"#4a3426",streak:false,expr:"f_sleepy",face:"roundglass",fit:"knitvest",top:"#ffffff",bt:"pants",bot:"#5c5246",foot:"loafer",shoe:"#5b4636",hat:"beret",hatc:"#5c4a3a",neck:"bowtie",back:"bag",hand:"coffee",pet:"none",fx:"fxcoffee",accc:"#a8763e",frame:"atelier",nick:L("라떼아트 장인","Latte Artist")}},
  {id:"honor",i:"👑",n:L("전설의 4.3 과탑","Legendary 4.3 Ace"),d:L("황금 왕관, 블레이저, 책탑 오라","Gold crown, blazer, book tower"),
    v:{hs:"long",hair:"#1d1a18",streak:false,expr:"f_cool",face:"monocle",fit:"blazer",top:"#1f2a44",bt:"pants",bot:"#1c2230",foot:"loafer",shoe:"#222222",hat:"crown",hatc:"#d4af37",neck:"medal",back:"bookpile",hand:"book",pet:"petowl",fx:"art_halo_star",accc:"#d4af37",fxc:"#facc15",frame:"gold",nick:L("전설의 수석","Dean's List Ace")}},
  {id:"feststar",i:"✨",n:L("축제 응원단장","Festival Cheer Leader"),d:L("별 선글라스, 응원봉, 나비날개","Star shades, lightstick, butterfly wings"),
    v:{hs:"pony",hair:"#c084fc",streak:true,expr:"f_sparkle",face:"starglass",fit:"jersey",top:"#6c5ce7",bt:"shorts",bot:"#2c2c33",foot:"ledshoe",shoe:"#f5f5f5",hat:"ducktop",hatc:"#f2c94c",neck:"whistle",back:"butterfly",packc:"#ff8fc4",hand:"lightstick",pet:"petduck",fx:"fxstar",accc:"#f0b33a",frame:"sunset",nick:L("축제의 심장","Festival Star")}},
  {id:"photog",i:"📷",n:L("관악 노을 사진가","Sunset Photographer"),d:L("트렌치코트, 필름카메라, 캠코더","Trench coat, film camera, camcorder"),
    v:{hs:"short",hair:"#3a2a1e",streak:false,expr:"f_cool",face:"sunglass",fit:"trench",top:"#e8ecf2",bt:"pants",bot:"#2c2c33",foot:"boots",shoe:"#5b4636",hat:"bucket",hatc:"#222222",neck:"camera",back:"bag",hand:"handcam",pet:"petmagpie",fx:"fxleaf",accc:"#f0b33a",frame:"sunset",nick:L("필름 감성러","Film Shooter")}},
  {id:"illustrator",i:"🖌️",n:L("디지털 웹툰 작가","Webtoon Illustrator"),d:L("펜 태블릿, 고양이 후드, 반짝 눈","Drawing tablet, cozy cape, sparkle"),
    v:{hs:"h_hime",hair:"#4a6fd6",streak:true,expr:"f_sparkle",face:"freckles",fit:"hood",top:"#cdb4db",bt:"overall",bot:"#3b5b8a",foot:"shoes",shoe:"#ffffff",hat:"sprout",hatc:"#5a8f4e",neck:"art_choker",back:"tube",hand:"art_tablet",pet:"petsquirrel",fx:"fxbulb",accc:"#38bdf8",frame:"starlight",nick:L("관악 일러스트레이터","Campus Illustrator")}}
];
API.PRESETS=PRESETS;

/* ───────── 유틸 & 키/해시 ───────── */
function hashStr(v){
  let h=2166136261;const s=String(v);
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
  return h;
}
function rng(seed){
  let a=seed>>>0;
  return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
function targetKey(t){return t&&t.isCat?"cat:"+t.name:"npc:"+(t?t.id:0);}
function dkHex(hex,k){
  const m=/^#?([0-9a-f]{6})$/i.exec(hex||"");
  if(!m)return hex||"#444444";
  const n=parseInt(m[1],16);
  const r=Math.max(0,Math.min(255,Math.round(((n>>16)&255)*k)));
  const g=Math.max(0,Math.min(255,Math.round(((n>>8)&255)*k)));
  const b=Math.max(0,Math.min(255,Math.round((n&255)*k)));
  return "#"+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
}
function mixHex(a,b,t){
  const pa=/^#?([0-9a-f]{6})$/i.exec(a||""),pb=/^#?([0-9a-f]{6})$/i.exec(b||"");
  if(!pa||!pb)return a||"#888888";
  const na=parseInt(pa[1],16),nb=parseInt(pb[1],16);
  const r=Math.round(((na>>16)&255)*(1-t)+((nb>>16)&255)*t);
  const g=Math.round(((na>>8)&255)*(1-t)+((nb>>8)&255)*t);
  const bl=Math.round((na&255)*(1-t)+(nb&255)*t);
  return "#"+((1<<24)+(r<<16)+(g<<8)+bl).toString(16).slice(1);
}

/* ───────── 24종 신규 3D 캐릭터 아트 파츠 (ASSETS.hooks) ───────── */
const ART_BODY={
  // 헤어 7종
  h_twintail:(P,H)=>{
    for(const s of [-1,1]){
      P.push(H.part(H.ICO,H.ac,s*0.16,1.69,-0.06,0,0,0,0.065,0.065,0.065));
      P.push(H.box(H.hair,s*0.21,1.53,-0.09,0.085,0.34,0.085,0.08,0,-s*0.18));
      P.push(H.part(H.CONE,H.hair,s*0.24,1.34,-0.1,Math.PI,0,-s*0.18,0.09,0.12,0.09));
    }
    P.push(H.box(H.hair,0,1.72,0.11,0.23,0.075,0.05));
  },
  h_wolfcut:(P,H)=>{
    P.push(H.box(H.hair,0,1.51,-0.135,0.3,0.24,0.085));
    P.push(H.box(H.hair,-0.145,1.58,-0.02,0.05,0.24,0.18,0,0,0.12));
    P.push(H.box(H.hair,0.145,1.58,-0.02,0.05,0.24,0.18,0,0,-0.12));
    P.push(H.box(H.hair,-0.06,1.72,0.11,0.1,0.07,0.06,0,0,-0.25));
    P.push(H.box(H.hair,0.06,1.72,0.11,0.1,0.07,0.06,0,0,0.25));
    if(!H.lite){
      P.push(H.part(H.CONE,H.hair,-0.12,1.43,-0.13,Math.PI,0,0.3,0.07,0.11,0.07));
      P.push(H.part(H.CONE,H.hair,0.12,1.43,-0.13,Math.PI,0,-0.3,0.07,0.11,0.07));
    }
  },
  h_parted:(P,H)=>{
    P.push(H.part(H.ICO,H.hair,-0.05,1.74,0.04,0,0,0.22,0.17,0.11,0.19));
    P.push(H.part(H.ICO,H.hair,0.065,1.74,0.04,0,0,-0.22,0.15,0.11,0.19));
    P.push(H.box(H.hair,-0.085,1.69,0.12,0.095,0.075,0.045,0,0,-0.35));
    P.push(H.box(H.hair,0.085,1.695,0.12,0.08,0.065,0.045,0,0,0.3));
  },
  h_curly:(P,H)=>{
    const pts=[[-0.12,1.74,0.04],[0.12,1.74,0.04],[0,1.79,-0.01],[-0.14,1.67,-0.06],[0.14,1.67,-0.06],[0,1.72,-0.13],[-0.07,1.77,0.08],[0.07,1.77,0.08]];
    for(const [x,y,z] of (H.lite?pts.slice(0,5):pts))P.push(H.part(H.ICO,H.hair,x,y,z,0,0,0,0.15,0.14,0.15));
  },
  h_hime:(P,H)=>{
    P.push(H.box(H.hair,0,1.44,-0.13,0.28,0.36,0.075));
    P.push(H.box(H.hair,0,1.71,0.115,0.24,0.07,0.045));
    P.push(H.box(H.hair,-0.132,1.59,0.055,0.045,0.18,0.1));
    P.push(H.box(H.hair,0.132,1.59,0.055,0.045,0.18,0.1));
  },
  h_braid:(P,H)=>{
    P.push(H.box(H.hair,0,1.61,-0.12,0.25,0.2,0.07));
    for(let i=0;i<5;i++){
      P.push(H.part(H.ICO,H.hair,-0.145+(i%2?0.012:-0.012),1.55-i*0.075,0.04+i*0.015,0,0,0,0.075,0.075,0.075));
    }
    P.push(H.box(H.ac,-0.145,1.21,0.105,0.07,0.03,0.07));
  },
  h_streak:(P,H)=>{
    P.push(H.box(H.ac,0.075,1.70,0.125,0.05,0.095,0.04,0,0,0.22));
    P.push(H.box(H.ac,-0.138,1.59,0.03,0.032,0.19,0.08));
  },
  // 표정 6종
  f_wink:(P,H)=>{
    P.push(H.box(H.skin,0.055,1.63,0.134,0.046,0.044,0.018));
    P.push(H.box("#222",0.055,1.632,0.144,0.044,0.011,0.008,0,0,0.2));
    P.push(H.box("#ffffff",-0.048,1.638,0.142,0.013,0.013,0.005));
    P.push(H.box("#ff9aa8",-0.088,1.592,0.129,0.042,0.025,0.008));
    P.push(H.box("#ff9aa8",0.088,1.592,0.129,0.042,0.025,0.008));
    P.push(H.box("#8a3b3b",0,1.568,0.135,0.068,0.014,0.008));
  },
  f_sparkle:(P,H)=>{
    for(const sx of [-1,1]){
      P.push(H.box("#ffffff",sx*0.048,1.639,0.143,0.015,0.015,0.006));
      P.push(H.box(H.ac,sx*0.058,1.622,0.143,0.018,0.012,0.005));
      P.push(H.box("#ff9eb5",sx*0.09,1.592,0.129,0.04,0.022,0.008));
    }
    P.push(H.box("#a83c54",0,1.566,0.135,0.065,0.018,0.008));
  },
  f_cool:(P,H)=>{
    P.push(H.box(H.hair,-0.058,1.665,0.139,0.055,0.013,0.01,0,0,-0.18));
    P.push(H.box(H.hair,0.058,1.665,0.139,0.055,0.013,0.01,0,0,0.18));
    P.push(H.box("#6e3535",0.014,1.568,0.135,0.06,0.012,0.008,0,0,0.16));
  },
  f_sleepy:(P,H)=>{
    P.push(H.box(H.skin,-0.055,1.644,0.135,0.048,0.024,0.018));
    P.push(H.box(H.skin,0.055,1.644,0.135,0.048,0.024,0.018));
    P.push(H.box("#222",-0.055,1.633,0.144,0.044,0.009,0.006));
    P.push(H.box("#222",0.055,1.633,0.144,0.044,0.009,0.006));
    P.push(H.box("#8a4b4b",0,1.568,0.135,0.026,0.022,0.008));
  },
  f_catmouth:(P,H)=>{
    P.push(H.box("#ff9aa8",-0.088,1.592,0.129,0.046,0.026,0.008));
    P.push(H.box("#ff9aa8",0.088,1.592,0.129,0.046,0.026,0.008));
    P.push(H.box("#8a3b3b",-0.02,1.568,0.136,0.032,0.012,0.008,0,0,0.35));
    P.push(H.box("#8a3b3b",0.02,1.568,0.136,0.032,0.012,0.008,0,0,-0.35));
  },
  f_brows:(P,H)=>{
    P.push(H.box(H.hair,-0.058,1.668,0.139,0.06,0.02,0.012,0,0,-0.1));
    P.push(H.box(H.hair,0.058,1.668,0.139,0.06,0.02,0.012,0,0,0.1));
    P.push(H.box("#ffffff",0,1.566,0.135,0.072,0.022,0.008));
  },
  // 신규 개성 소품 (몸/머리/목/등)
  art_fox:(P,H)=>{
    P.push(H.box("#222",0,1.775,0,0.26,0.022,0.035));
    for(const s of [-1,1]){
      P.push(H.part(H.CONE,H.hc,s*0.105,1.875,0,0,0,-s*0.2,0.11,0.18,0.065));
      P.push(H.part(H.CONE,"#fff5e6",s*0.102,1.865,0.022,0,0,-s*0.2,0.06,0.12,0.028));
    }
  },
  art_halo_star:(P,H)=>{
    P.push(H.part(new THREE.TorusGeometry(0.18,0.014,6,18),H.fxc,0,2.01,0,Math.PI/2+0.28,0,0.2,1,1,1));
    const O=new THREE.OctahedronGeometry(0.5,0);
    P.push(H.part(O,"#fff7c2",0.19,2.04,0.04,0,0.4,0,0.075,0.1,0.075));
    if(!H.lite)P.push(H.part(O,H.ac,-0.18,1.98,-0.05,0,0.2,0,0.06,0.08,0.06));
  },
  art_beret_star:(P,H)=>{
    P.push(H.part(H.ICO,H.hc,0.035,1.765,-0.01,0,0,0.18,0.36,0.11,0.35));
    P.push(H.cyl(H.hc,0.01,1.83,0,0.012,0.045));
    P.push(H.part(new THREE.OctahedronGeometry(0.5,0),"#ffd54a",-0.09,1.76,0.145,0,0,0.4,0.065,0.065,0.02));
  },
  art_choker:(P,H)=>{
    P.push(H.cyl("#1e1b2e",0,1.458,0,0.065,0.026));
    P.push(H.part(new THREE.OctahedronGeometry(0.5,0),H.ac,0,1.438,0.075,0,0,0,0.042,0.042,0.02));
  },
  art_tail:(P,H)=>{
    const tc=H.hc||H.hair;
    P.push(H.part(H.ICO,tc,0,0.92,-0.19,0.35,0,0,0.14,0.14,0.22));
    P.push(H.part(H.ICO,tc,0,0.99,-0.32,0.6,0,0,0.15,0.16,0.24));
    P.push(H.part(H.ICO,"#fff5e6",0,1.08,-0.41,0.7,0,0,0.12,0.12,0.14));
  },
  art_skate:(P,H)=>{
    P.push(H.box(H.pc,0.02,1.18,-0.2,0.22,0.72,0.03,0,0,0.42));
    P.push(H.box("#1c2230",0.02,1.18,-0.182,0.19,0.66,0.01,0,0,0.42));
    if(!H.lite){
      for(const [dx,dy] of [[-0.08,0.18],[0.08,-0.18]]){
        P.push(H.box("#9aa3ad",0.02+dx,1.18+dy,-0.225,0.14,0.03,0.03,0,0,0.42));
        P.push(H.cyl(H.ac,0.02+dx-0.06,1.18+dy-0.02,-0.24,0.032,0.03,0,0,Math.PI/2));
        P.push(H.cyl(H.ac,0.02+dx+0.06,1.18+dy+0.02,-0.24,0.032,0.03,0,0,Math.PI/2));
      }
    }
  },
  art_canvas:(P,H)=>{
    const W="#a47148";
    P.push(H.box(W,-0.12,1.15,-0.2,0.025,0.58,0.025,0,0,-0.14));
    P.push(H.box(W,0.12,1.15,-0.2,0.025,0.58,0.025,0,0,0.14));
    P.push(H.box("#f8f5ec",0,1.22,-0.225,0.34,0.26,0.02));
    if(!H.lite){
      P.push(H.box("#7dd3fc",0,1.26,-0.238,0.3,0.12,0.006));
      P.push(H.part(H.CONE,"#3a6b48",-0.05,1.21,-0.238,0,0,0,0.14,0.1,0.01));
      P.push(H.part(H.CONE,"#2e543a",0.06,1.2,-0.238,0,0,0,0.12,0.08,0.01));
      P.push(H.box(H.ac,0.08,1.29,-0.238,0.04,0.04,0.008));
    }
  },
  art_hoodie_cat:(P,H)=>{
    P.push(H.box(H.ac,0,1.34,0,0.52,0.22,0.3));
    P.push(H.box(H.ac,0,1.2,-0.12,0.48,0.24,0.1,0.15,0,0));
    P.push(H.box("#fff7d6",0,1.33,0.155,0.08,0.04,0.02));
  }
};

const ART_ARM={
  art_palette:(P,H)=>{
    P.push(H.part(H.CYL,"#d4a373",0.02,-0.57,0.13,Math.PI/2,0,0.2,0.22,0.018,0.17));
    if(!H.lite){
      P.push(H.box("#ef4444",-0.03,-0.52,0.145,0.03,0.03,0.01));
      P.push(H.box("#facc15",0.03,-0.51,0.145,0.03,0.03,0.01));
      P.push(H.box("#38bdf8",0.07,-0.56,0.145,0.03,0.03,0.01));
      P.push(H.box("#22c55e",0.04,-0.62,0.145,0.03,0.03,0.01));
    }
    P.push(H.cyl("#5c4a3a",-0.04,-0.56,0.15,0.007,0.22,0.3,0,0.4));
  },
  art_tablet:(P,H)=>{
    P.push(H.box("#1e293b",0.01,-0.56,0.13,0.2,0.15,0.016,0.35,0,0));
    P.push(H.box("#e0f2fe",0.01,-0.56,0.14,0.17,0.12,0.006,0.35,0,0));
    P.push(H.box(H.ac,-0.02,-0.55,0.146,0.07,0.05,0.004,0.35,0,0));
    P.push(H.cyl("#f8fafc",0.08,-0.56,0.155,0.006,0.14,0.2,0,-0.4));
  },
  art_bubbletea:(P,H)=>{
    P.push(H.cyl("#e8c59e",0,-0.6,0.09,0.044,0.14));
    P.push(H.cyl("#2c1e16",0,-0.65,0.09,0.041,0.035));
    P.push(H.cyl("#f8fafc",0,-0.525,0.09,0.046,0.016));
    P.push(H.cyl(H.ac,0.01,-0.48,0.09,0.009,0.11,0,0,-0.1));
  }
};

function hookAssets(){
  const A=window.ASSETS;
  if(!A||!A.hooks||A.hooks.__npcart)return !!(A&&A.hooks&&A.hooks.__npcart);
  A.hooks.__npcart=1;
  A.hooks.body.push((ex,P,H)=>{
    for(const id of ex){const f=ART_BODY[id];if(f)f(P,H);}
  });
  A.hooks.arm.push((ex,P,right,H)=>{
    if(!right)return;
    for(const id of ex){const f=ART_ARM[id];if(f)f(P,H);}
  });
  return true;
}

/* ───────── 고양이 3D 소품 생성 & 부착 ───────── */
function buildCatArtMesh(art){
  const A=window.ASSETS;
  if(!A||!A._lib||!window.THREE||!art)return null;
  const {box,cyl,part,merge,ICO,CONE,CYL,MAT}=A._lib;
  const ac=art.accc||"#ff6b9d";
  const ps=[];
  // 고양이 앞은 +x, 머리 중심 (0.36, 0.50, 0), 귀 (0.36, 0.66, ±0.08), 목 (0.22, 0.40, 0)
  if(art.catHat==="ribbon"){
    ps.push(box(ac,0.37,0.65,-0.045,0.03,0.05,0.075,0.25,0,0),box(ac,0.37,0.65,0.045,0.03,0.05,0.075,-0.25,0,0),part(ICO,"#fff3a0",0.38,0.65,0,0,0,0,0.04,0.04,0.04));
  }else if(art.catHat==="crown"){
    ps.push(cyl("#facc15",0.36,0.66,0,0.065,0.045));
    for(let i=0;i<4;i++){const a=i/4*Math.PI*2;ps.push(part(CONE,"#facc15",0.36+Math.cos(a)*0.055,0.70,Math.sin(a)*0.055,0,0,0,0.03,0.05,0.03));}
  }else if(art.catHat==="beret"){
    ps.push(part(ICO,ac,0.35,0.65,0.02,0.18,0,0,0.2,0.075,0.2),cyl(ac,0.35,0.695,0.02,0.01,0.03));
  }else if(art.catHat==="flower"){
    ps.push(part(ICO,"#facc15",0.39,0.64,0.095,0,0,0,0.035,0.035,0.035));
    for(let i=0;i<5;i++){const a=i/5*6.283;ps.push(part(ICO,ac,0.39,0.64+Math.sin(a)*0.03,0.095+Math.cos(a)*0.03,0,0,0,0.035,0.035,0.025));}
  }else if(art.catHat==="sprout"){
    ps.push(cyl("#3a7d2c",0.36,0.66,0,0.008,0.07),box("#7bd35a",0.36,0.70,0.03,0.03,0.014,0.055,0.4,0,0),box("#7bd35a",0.36,0.70,-0.03,0.03,0.014,0.055,-0.4,0,0));
  }
  if(art.catFace==="sunglass"){
    ps.push(box("#111",0.495,0.535,0,0.02,0.04,0.16),box(ac,0.506,0.545,0,0.006,0.01,0.16));
  }else if(art.catFace==="roundglass"){
    ps.push(part(CYL,"#222",0.495,0.535,0.055,0,0,Math.PI/2,0.055,0.012,0.055),part(CYL,"#222",0.495,0.535,-0.055,0,0,Math.PI/2,0.055,0.012,0.055),box("#222",0.495,0.535,0,0.012,0.01,0.04));
  }else if(art.catFace==="blush"){
    ps.push(box("#ff9aa8",0.468,0.495,0.066,0.012,0.02,0.032),box("#ff9aa8",0.468,0.495,-0.066,0.012,0.02,0.032));
  }
  if(art.catNeck==="bell"){
    ps.push(cyl(ac,0.25,0.415,0,0.112,0.035,0,0,-0.38),part(ICO,"#facc15",0.355,0.365,0,0,0,0,0.056,0.056,0.056));
  }else if(art.catNeck==="scarf"){
    ps.push(cyl(ac,0.23,0.41,0,0.135,0.065,0,0,-0.45),box(ac,0.30,0.34,0.07,0.05,0.14,0.05,0.2,0,0.25));
  }else if(art.catNeck==="bowtie"){
    ps.push(box(ac,0.35,0.39,0.035,0.025,0.045,0.06,0.2,0,0),box(ac,0.35,0.39,-0.035,0.025,0.045,0.06,-0.2,0,0));
  }
  if(art.catBack==="cape"){
    ps.push(box(ac,-0.04,0.47,0,0.44,0.025,0.26,0,0,0.12));
  }else if(art.catBack==="wings"){
    ps.push(box("#ffffff",0.02,0.46,0.17,0.2,0.18,0.02,0.45,0.2,0),box("#ffffff",0.02,0.46,-0.17,0.2,0.18,0.02,-0.45,-0.2,0));
  }else if(art.catBack==="backpack"){
    ps.push(box(ac,0.0,0.47,0,0.18,0.12,0.22),box("#facc15",0.0,0.48,0,0.06,0.13,0.23));
  }
  if(art.catFx==="halo"){
    ps.push(part(new THREE.TorusGeometry(0.1,0.015,6,16),"#ffe27a",0.36,0.80,0,Math.PI/2,0,0,1,1,1));
  }else if(art.catFx==="fxstar"){
    const O=new THREE.OctahedronGeometry(0.5,0);
    ps.push(part(O,"#facc15",0.36,0.82,0,0,0.4,0,0.09,0.14,0.05),part(O,"#facc15",0.36,0.82,0,0,0.4,Math.PI/2,0.09,0.14,0.05));
  }else if(art.catFx==="fxheart"){
    ps.push(part(ICO,"#ff6b8b",0.36,0.82,-0.025,0,0,0,0.06,0.06,0.04),part(ICO,"#ff6b8b",0.36,0.82,0.025,0,0,0,0.06,0.06,0.04),part(CONE,"#ff6b8b",0.36,0.77,0,Math.PI,0,0,0.09,0.07,0.04));
  }
  if(!ps.length)return null;
  const m=new THREE.Mesh(merge(ps),MAT);
  m.userData.isCatArt=true;
  return m;
}

function applyCatArtTo(catModel,art){
  if(!catModel||!catModel.userData||!catModel.userData.awake)return;
  const aw=catModel.userData.awake;
  if(aw.userData.catArt){
    aw.remove(aw.userData.catArt);
    try{aw.userData.catArt.geometry&&aw.userData.catArt.geometry.dispose();}catch(_){}
    aw.userData.catArt=null;
  }
  const mesh=buildCatArtMesh(art);
  if(mesh){aw.add(mesh);aw.userData.catArt=mesh;}
}
API.applyCatArtTo=applyCatArtTo;

/* ───────── NPC 개성 자동 아트 프로필 생성 (Mind & 신분 연동) ───────── */
function defaultCatArt(cat){
  const tri=/삼색/.test(cat.name||"");/*i18n-skip*/
  const h=hashStr(cat.name||"cat");
  return {
    isCat:true,
    fur:cat.color||"#f3a64a",
    calico:tri,
    catHat:tri?"flower":(h%3===0?"ribbon":"none"),
    catFace:"none",
    catNeck:"bell",
    catBack:"none",
    catFx:"none",
    accc:tri?"#ff6b9d":(h%2?"#e9776b":"#38bdf8"),
    frame:tri?"spring":"sunset",
    nick:"",quote:"",custom:false
  };
}

function autoHumanArt(n){
  const arch=n.arch||"fresh";
  const r=rng(hashStr("npcart:"+n.id));
  const pk=a=>a[Math.floor(r()*a.length)];
  const p=x=>r()<x;
  let hobby="",style="";
  try{
    if(window.Mind&&Mind.mindOf){const m=Mind.mindOf(n);if(m){hobby=m.hobby||"";style=m.style||"";}}
  }catch(_){}

  const art={
    skin:pk(SKIN.slice(0,5)),
    hair:arch==="prof"&&p(0.45)?pk(["#b9b9b9","#8f8f8f","#4a3426"]):pk(HAIRC.slice(0,10)),
    hs:pk(["short","h_parted","bob","long","pony","h_wolfcut","h_hime","bun","h_braid","h_twintail","h_curly"]),
    streak:p(0.14),
    expr:style==="joker"?"f_wink":style==="dry"?"f_cool":style==="worrier"?"f_sleepy":pk(["none","f_sparkle","f_wink","f_cool","f_catmouth","f_brows"]),
    face:"none",facec:"#222222",
    fit:"tee",top:pk(CLOTH),bt:"pants",bot:pk(BOTC),foot:"shoes",shoe:pk(SHOEC),
    hat:"none",hatc:pk(ACCC),neck:"none",back:"none",packc:pk(ACCC),hand:"none",handc:pk(ACCC),
    pet:"none",petc:pk(ACCC),fx:"none",fxc:"#facc15",accc:pk(ACCC),tail:false,
    h:Math.round((0.94+r()*0.12)*100)/100,w:Math.round((0.95+r()*0.1)*100)/100,
    frame:pk(["spring","sunset","neon","atelier","starlight"]),
    nick:"",quote:"",custom:false
  };

  // 신분별 기본 스타일링
  if(arch==="fresh"){
    const dp=pk(DEPTC);
    if(p(0.45)){art.fit="deptjk";art.top=dp[1];art.accc=dp[2];}
    else if(p(0.4)){art.fit="cardigan";art.top="#ffffff";art.accc=pk(ACCC);}
    else art.fit=pk(["hood","tee","knitvest","snutee"]);
    art.back=pk(["backpack","ecobag","bag","duckpack"]);
    art.hand=pk(["iced","art_bubbletea","book","phone","tumbler","none"]);
    if(p(0.25))art.hat=pk(["cap","sprout","ribbon","flower","bucket","headphone"]);
    if(p(0.28))art.face=pk(["glasses","roundglass","blush","freckles"]);
    if(p(0.22)&&(art.hs==="long"||art.hs==="bob"||art.hs==="h_twintail"||art.hs==="h_hime"))art.bt=pk(["skirt","plaidskirt"]);
    if(p(0.12))art.pet=pk(["petcat","petduck","petsquirrel"]);
  }else if(arch==="senior"){
    art.fit=pk(["hood","cardigan","windbrk","check","trench","deptjk"]);
    art.back=pk(["backpack","bag","ecobag","art_skate"]);
    art.hand=pk(["coffee","iced","laptop","tumbler","dejawa"]);
    if(p(0.32))art.hat=pk(["beanie","cap","bucket","headphone"]);
    if(p(0.32))art.face=pk(["glasses","roundglass","sunglass"]);
    if(p(0.18))art.neck=pk(["scarf","art_choker","lanyard"]);
  }else if(arch==="grad"){
    art.hs=pk(["messy","h_parted","h_wolfcut","bob","bun"]);
    art.fit=pk(["labcoat","hood","check","knitvest","cardigan"]);
    art.face=pk(["glasses","roundglass","topglass","darkcircle","goggles"]);
    art.back=pk(["backpack","bag","bookpile","dronepack"]);
    art.hand=pk(["coffee","iced","laptop","tumbler","flowerpot"]);
    if(p(0.24))art.foot="slipper";
    if(p(0.2))art.fx=pk(["fxcoffee","fxbulb","fxzzz"]);
    if(p(0.15))art.pet=pk(["petrobot","petowl"]);
  }else if(arch==="prof"){
    art.hs=pk(["short","h_parted","bob","bun"]);
    art.fit=pk(["blazer","trench","knitvest"]);
    art.top=pk(["#232c3d","#3a3630","#4a4f5a","#5c4a3a","#24324a"]);
    art.bot=pk(["#2c2c33","#3d3a33","#2f3e55"]);
    art.foot="loafer";art.shoe="#222222";
    art.face=pk(["glasses","roundglass","monocle","beard"]);
    art.neck=pk(["necktie","scarf","bowtie"]);
    art.hand=pk(["book","coffee","folder","tumbler"]);
    art.frame=pk(["atelier","gold"]);
  }else if(arch==="club"){
    const dp=pk(DEPTC);
    art.fit=pk(["deptjk","jersey","hood","windbrk","art_hoodie_cat"]);
    if(art.fit==="deptjk"){art.top=dp[1];art.accc=dp[2];}
    art.hat=pk(["art_beret_star","beanie","headphone","cap","ducktop","art_fox"]);
    art.back=pk(["guitar","violin","art_skate","janggu","art_canvas","butterfly"]);
    art.hand=pk(["mic","lightstick","art_palette","art_bubbletea","pinwheel"]);
    if(p(0.45))art.fx=pk(["fxnote","fxstar","fxfire","art_halo_star"]);
    art.hair=pk(HAIRC);
    art.streak=p(0.35);
    art.frame=pk(["neon","sunset","starlight"]);
  }else if(arch==="staff"){
    art.fit="apron";art.top="#f7f7f2";art.bot="#2c2c33";
    art.hat=pk(["chefcap","ribbon","none"]);
    art.expr=pk(["f_sparkle","f_brows","none"]);
    art.hand=pk(["coffee","tray","none"]);
    art.frame="atelier";
  }else if(arch==="tour"){
    art.fit=pk(["cardigan","trench","tee","hanbok","hood"]);
    art.hat=pk(["sunhat","beret","bucket","cherryband","straw"]);
    art.neck="camera";
    art.back=pk(["ecobag","bag","backpack"]);
    art.hand=pk(["handcam","icecream","art_bubbletea","bouquet"]);
    art.frame=pk(["spring","sunset"]);
  }

  // Mind 취미에 따른 개성 포인트 강화!
  if(/고양이/.test(hobby)){art.hat="catears";art.pet="petcat";art.expr="f_catmouth";art.tail=p(0.45);}/*i18n-skip*/
  else if(/밴드|공연/.test(hobby)){art.back="guitar";art.hat=pk(["beanie","headphone"]);art.fx="fxnote";}/*i18n-skip*/
  else if(/포스터|박물관/.test(hobby)){art.hat="art_beret_star";art.back=pk(["art_canvas","tube"]);art.hand="art_palette";art.frame="atelier";}/*i18n-skip*/
  else if(/코딩|실험/.test(hobby)){art.face=pk(["topglass","goggles","glasses"]);art.hand=pk(["laptop","art_tablet"]);art.fx="fxbulb";}/*i18n-skip*/
  else if(/사진|인증샷/.test(hobby)){art.neck="camera";art.hand="handcam";art.hat=pk(["beret","bucket"]);}/*i18n-skip*/
  else if(/버들골|산책|야경/.test(hobby)){art.hat=pk(["cherryband","flower","sprout","beret"]);art.fx=p(0.45)?"fxsakura":"none";}/*i18n-skip*/
  else if(/등산/.test(hobby)){art.fit="windbrk";art.hat="hikerhat";art.bt="hikepants";art.foot="hikeboot";}/*i18n-skip*/
  else if(/에스프레소|커피/.test(hobby)){art.hand="coffee";art.fx="fxcoffee";art.face="roundglass";}/*i18n-skip*/

  return art;
}

function artOf(target){
  if(!target)return null;
  const k=targetKey(target);
  const saved=S().customs[k];
  if(saved){
    return Object.assign(target.isCat?defaultCatArt(target):autoHumanArt(target),saved,{custom:true});
  }
  return target.isCat?defaultCatArt(target):autoHumanArt(target);
}
API.artOf=artOf;

/* ArtConfig -> ASSETS.makePerson opt 변환 */
function artToOpt(art,opts){
  opts=opts||{};
  if(!art||art.isCat)return null;
  const ex=new Set();
  const add=v=>{if(v&&v!=="none"&&v!=="short"&&v!=="tee"&&v!=="pants"&&v!=="shoes")ex.add(v);};
  add(art.hs);
  if(art.streak&&art.hs!=="bald")ex.add("h_streak");
  add(art.expr);
  add(art.face);
  if(art.fit==="blazer"){ex.add("blazer");ex.add("tie");}else add(art.fit);
  if(art.bt==="plaidskirt"){ex.add("skirt");ex.add("plaidskirt");}else add(art.bt);
  add(art.foot);
  add(art.hat);
  add(art.neck);
  add(art.back);
  add(art.hand);
  add(art.pet);
  add(art.fx);
  if(art.tail)ex.add("art_tail");
  // 야외 비 오는데 빈손이면 우산 살짝 지원(커스텀 파괴 없이)
  if(opts.rain&&!art.hand||opts.rain&&art.hand==="none"){
    if(!ex.has("bike")&&!ex.has("umbrella")&&!ex.has("rainumb"))ex.add("rainumb");
  }
  const o={
    extra:[...ex],
    skin:art.skin,hair:art.hair,top:art.top,bot:art.bot,shoe:art.shoe,
    hatc:art.hatc||art.accc,packc:art.packc||art.accc,accc:art.accc||"#e9776b",
    handc:art.handc||art.accc,petc:art.petc||art.accc,fxc:art.fxc||"#facc15",facec:art.facec||"#222222",
    h:art.h||1,w:art.w||1
  };
  return o;
}

function lookOf(target){
  if(!target||target.isCat)return null;
  const k=targetKey(target);
  const hasCustom=!!S().customs[k];
  if(!hasCustom&&!S().autoStyle){
    return origNpcLookOf?origNpcLookOf(target):null;
  }
  const rain=!!(window.NPCLooks&&NPCLooks.rain);
  return artToOpt(artOf(target),{rain});
}
API.lookOf=lookOf;

/* ───────── 2D 캐릭터 일러스트 초상화 생성기 (256x256) ───────── */
const portraitCache=new Map();
function cacheKeyFor(target,art){
  return targetKey(target)+"|"+JSON.stringify(art||{});
}

function drawStar(g,cx,cy,r,pts,rot){
  g.beginPath();
  for(let i=0;i<pts*2;i++){
    const rr=i%2?r*0.44:r;
    const a=(rot||0)+i*Math.PI/pts-Math.PI/2;
    const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;
    if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
  }
  g.closePath();g.fill();
}

function drawFrameBg(g,W,H,frameId,seed){
  const F=FRAMES.find(f=>f.id===frameId)||FRAMES[0];
  const gr=g.createLinearGradient(0,0,W*0.35,H);
  gr.addColorStop(0,F.c1);gr.addColorStop(1,F.c2);
  g.fillStyle=gr;g.fillRect(0,0,W,H);
  const r=rng(seed||77);

  // 배경 무드 디테일
  if(frameId==="spring"){
    g.fillStyle="rgba(255,255,255,0.45)";
    for(let i=0;i<7;i++){g.beginPath();g.arc(r()*W,r()*H*0.75,10+r()*18,0,6.283);g.fill();}
    g.fillStyle="rgba(244,114,182,0.5)";
    for(let i=0;i<11;i++){
      g.save();g.translate(r()*W,r()*H);g.rotate(r()*6);
      g.beginPath();g.ellipse(0,0,8,4.2,0,0,6.283);g.fill();g.restore();
    }
  }else if(frameId==="sunset"){
    // 관악산 능선 실루엣 + 노을 해
    g.fillStyle="rgba(255,250,210,0.65)";
    g.beginPath();g.arc(W*0.76,H*0.26,34,0,6.283);g.fill();
    g.fillStyle="rgba(154,52,18,0.22)";
    g.beginPath();g.moveTo(0,H*0.74);g.lineTo(W*0.28,H*0.52);g.lineTo(W*0.56,H*0.66);g.lineTo(W*0.82,H*0.48);g.lineTo(W,H*0.65);g.lineTo(W,H);g.lineTo(0,H);g.closePath();g.fill();
  }else if(frameId==="neon"){
    g.strokeStyle="rgba(56,189,248,0.16)";g.lineWidth=1.5;
    for(let x=24;x<W;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();}
    for(let y=24;y<H;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
    for(let i=0;i<8;i++){
      g.fillStyle=i%2?"rgba(56,189,248,0.22)":"rgba(192,132,252,0.22)";
      g.beginPath();g.arc(r()*W,r()*H,12+r()*24,0,6.283);g.fill();
    }
  }else if(frameId==="atelier"){
    g.fillStyle="rgba(217,119,6,0.1)";
    for(let i=0;i<6;i++){
      g.save();g.translate(r()*W,r()*H);g.rotate(-0.3+r()*0.6);
      g.fillRect(-45,-12,90,22);g.restore();
    }
    g.strokeStyle="rgba(120,113,108,0.22)";g.lineWidth=2;
    g.strokeRect(12,12,W-24,H-24);
  }else if(frameId==="starlight"){
    g.fillStyle="#fde68a";
    g.beginPath();g.arc(W*0.8,H*0.2,18,0,6.283);g.fill();
    g.fillStyle=F.c1;g.beginPath();g.arc(W*0.84,H*0.18,16,0,6.283);g.fill();
    g.fillStyle="rgba(255,255,255,0.8)";
    for(let i=0;i<16;i++)drawStar(g,r()*W,r()*H*0.7,2.5+r()*3.5,4,0);
  }else if(frameId==="gold"){
    g.strokeStyle="rgba(250,204,21,0.45)";g.lineWidth=3;
    g.strokeRect(10,10,W-20,H-20);
    g.fillStyle="rgba(250,204,21,0.55)";
    for(let i=0;i<10;i++)drawStar(g,16+r()*(W-32),16+r()*(H*0.65),3+r()*4.5,4,0);
  }
  return F;
}

function renderCatPortrait(g,W,H,art){
  const fur=art.fur||"#f3a64a";
  const dark=dkHex(fur,0.72);
  const ac=art.accc||"#ff6b9d";
  const cx=W*0.5,cy=H*0.54;
  g.lineJoin="round";g.lineCap="round";

  // 등 장식 (날개/망토)
  if(art.catBack==="wings"){
    g.fillStyle="#ffffff";g.strokeStyle="#cbd5e1";g.lineWidth=3;
    for(const s of [-1,1]){
      g.beginPath();g.ellipse(cx+s*72,cy+22,36,20,s*0.35,0,6.283);g.fill();g.stroke();
      g.beginPath();g.ellipse(cx+s*64,cy+40,26,15,s*0.2,0,6.283);g.fill();g.stroke();
    }
  }else if(art.catBack==="cape"){
    g.fillStyle=ac;g.strokeStyle="#1e293b";g.lineWidth=3;
    g.beginPath();g.moveTo(cx-46,cy+44);g.lineTo(cx-84,H+8);g.lineTo(cx+84,H+8);g.lineTo(cx+46,cy+44);g.closePath();g.fill();g.stroke();
  }

  // 몸통
  g.fillStyle=fur;g.strokeStyle="#231f2e";g.lineWidth=3.5;
  g.beginPath();g.ellipse(cx,cy+78,60,52,0,0,6.283);g.fill();g.stroke();
  // 가슴 흰 털
  g.fillStyle="#fffaf0";
  g.beginPath();g.ellipse(cx,cy+78,30,34,0,0,6.283);g.fill();

  // 귀
  for(const s of [-1,1]){
    g.fillStyle=art.calico&&s<0?"#2b2b2b":fur;
    g.beginPath();g.moveTo(cx+s*18,cy-42);g.lineTo(cx+s*56,cy-82);g.lineTo(cx+s*58,cy-18);g.closePath();g.fill();g.stroke();
    g.fillStyle="#fda4af";
    g.beginPath();g.moveTo(cx+s*26,cy-40);g.lineTo(cx+s*50,cy-68);g.lineTo(cx+s*50,cy-26);g.closePath();g.fill();
  }

  // 얼굴
  g.fillStyle=fur;
  g.beginPath();g.ellipse(cx,cy-4,66,56,0,0,6.283);g.fill();g.stroke();
  if(art.calico){
    g.save();g.beginPath();g.ellipse(cx,cy-4,64,54,0,0,6.283);g.clip();
    g.fillStyle="#e08a3c";g.beginPath();g.arc(cx-46,cy-28,36,0,6.283);g.fill();
    g.fillStyle="#2b2b2b";g.beginPath();g.arc(cx+48,cy-32,34,0,6.283);g.fill();
    g.restore();
    g.strokeStyle="#231f2e";g.lineWidth=3.5;g.beginPath();g.ellipse(cx,cy-4,66,56,0,0,6.283);g.stroke();
  }else{
    // 이마 줄무늬
    g.strokeStyle=dark;g.lineWidth=4;
    for(const dx of [-12,0,12]){g.beginPath();g.moveTo(cx+dx,cy-52);g.lineTo(cx+dx*0.7,cy-34);g.stroke();}
  }

  // 눈
  for(const s of [-1,1]){
    const ex=cx+s*25,ey=cy-6;
    g.fillStyle="#18181b";g.beginPath();g.ellipse(ex,ey,11,13,0,0,6.283);g.fill();
    g.fillStyle="#f59e0b";g.beginPath();g.ellipse(ex,ey+2,7,8,0,0,6.283);g.fill();
    g.fillStyle="#18181b";g.beginPath();g.ellipse(ex,ey+1,4,7,0,0,6.283);g.fill();
    g.fillStyle="#ffffff";g.beginPath();g.arc(ex-3.5,ey-4,3.8,0,6.283);g.fill();
    g.beginPath();g.arc(ex+3,ey+4,1.8,0,6.283);g.fill();
  }
  // 코 & :3 입 & 수염
  g.fillStyle="#fb7185";g.beginPath();g.moveTo(cx-6,cy+10);g.lineTo(cx+6,cy+10);g.lineTo(cx,cy+17);g.closePath();g.fill();
  g.strokeStyle="#231f2e";g.lineWidth=2.6;
  g.beginPath();g.arc(cx-7,cy+20,7,0,Math.PI);g.stroke();
  g.beginPath();g.arc(cx+7,cy+20,7,0,Math.PI);g.stroke();
  g.strokeStyle="rgba(35,31,46,0.55)";g.lineWidth=2;
  for(const s of [-1,1])for(const dy of [-2,6,14]){
    g.beginPath();g.moveTo(cx+s*36,cy+10+dy*0.4);g.lineTo(cx+s*68,cy+6+dy);g.stroke();
  }

  // 고양이 얼굴 소품
  if(art.catFace==="blush"){
    g.fillStyle="rgba(251,113,133,0.45)";
    g.beginPath();g.ellipse(cx-38,cy+12,12,7,0,0,6.283);g.fill();
    g.beginPath();g.ellipse(cx+38,cy+12,12,7,0,0,6.283);g.fill();
  }else if(art.catFace==="sunglass"){
    g.fillStyle="#111827";g.strokeStyle=ac;g.lineWidth=2.5;
    g.fillRect(cx-44,cy-18,36,22);g.strokeRect(cx-44,cy-18,36,22);
    g.fillRect(cx+8,cy-18,36,22);g.strokeRect(cx+8,cy-18,36,22);
    g.fillRect(cx-8,cy-12,16,5);
  }else if(art.catFace==="roundglass"){
    g.strokeStyle="#1e293b";g.lineWidth=3;
    g.beginPath();g.arc(cx-25,cy-6,16,0,6.283);g.stroke();
    g.beginPath();g.arc(cx+25,cy-6,16,0,6.283);g.stroke();
    g.beginPath();g.moveTo(cx-9,cy-6);g.lineTo(cx+9,cy-6);g.stroke();
  }

  // 목 소품
  if(art.catNeck==="bell"){
    g.strokeStyle=ac;g.lineWidth=9;g.beginPath();g.arc(cx,cy+22,42,0.45,Math.PI-0.45);g.stroke();
    g.fillStyle="#facc15";g.strokeStyle="#231f2e";g.lineWidth=2.5;
    g.beginPath();g.arc(cx,cy+64,11,0,6.283);g.fill();g.stroke();
  }else if(art.catNeck==="scarf"){
    g.fillStyle=ac;g.strokeStyle="#231f2e";g.lineWidth=2.5;
    g.beginPath();g.roundRect?g.roundRect(cx-48,cy+44,96,22,10):g.rect(cx-48,cy+44,96,22);g.fill();g.stroke();
    g.fillRect(cx+16,cy+60,18,38);g.strokeRect(cx+16,cy+60,18,38);
  }else if(art.catNeck==="bowtie"){
    g.fillStyle=ac;g.strokeStyle="#231f2e";g.lineWidth=2.5;
    g.beginPath();g.moveTo(cx,cy+58);g.lineTo(cx-24,cy+46);g.lineTo(cx-24,cy+70);g.closePath();g.fill();g.stroke();
    g.beginPath();g.moveTo(cx,cy+58);g.lineTo(cx+24,cy+46);g.lineTo(cx+24,cy+70);g.closePath();g.fill();g.stroke();
  }

  // 머리 소품
  if(art.catHat==="crown"){
    g.fillStyle="#facc15";g.strokeStyle="#231f2e";g.lineWidth=2.5;
    g.beginPath();g.moveTo(cx-22,cy-54);g.lineTo(cx-26,cy-82);g.lineTo(cx-10,cy-68);g.lineTo(cx,cy-88);g.lineTo(cx+10,cy-68);g.lineTo(cx+26,cy-82);g.lineTo(cx+22,cy-54);g.closePath();g.fill();g.stroke();
  }else if(art.catHat==="ribbon"){
    g.fillStyle=ac;g.strokeStyle="#231f2e";g.lineWidth=2.5;
    g.beginPath();g.ellipse(cx-16,cy-58,15,9,-0.25,0,6.283);g.fill();g.stroke();
    g.beginPath();g.ellipse(cx+16,cy-58,15,9,0.25,0,6.283);g.fill();g.stroke();
    g.fillStyle="#fff3a0";g.beginPath();g.arc(cx,cy-58,6,0,6.283);g.fill();g.stroke();
  }else if(art.catHat==="beret"){
    g.fillStyle=ac;g.strokeStyle="#231f2e";g.lineWidth=2.5;
    g.beginPath();g.ellipse(cx+4,cy-64,34,16,0.18,0,6.283);g.fill();g.stroke();
  }else if(art.catHat==="flower"){
    g.fillStyle=ac;
    for(let i=0;i<5;i++){const a=i/5*6.283;g.beginPath();g.arc(cx+36+Math.cos(a)*10,cy-48+Math.sin(a)*10,8,0,6.283);g.fill();}
    g.fillStyle="#fde047";g.beginPath();g.arc(cx+36,cy-48,6,0,6.283);g.fill();
  }else if(art.catHat==="sprout"){
    g.strokeStyle="#15803d";g.lineWidth=4;g.beginPath();g.moveTo(cx,cy-56);g.lineTo(cx,cy-80);g.stroke();
    g.fillStyle="#4ade80";g.beginPath();g.ellipse(cx-10,cy-82,11,6,-0.4,0,6.283);g.fill();
    g.beginPath();g.ellipse(cx+10,cy-82,11,6,0.4,0,6.283);g.fill();
  }
  if(art.catFx==="halo"){
    g.strokeStyle="#fde047";g.lineWidth=5;g.beginPath();g.ellipse(cx,cy-92,34,9,0,0,6.283);g.stroke();
  }else if(art.catFx==="fxstar"){
    g.fillStyle="#fde047";drawStar(g,cx,cy-96,15,5,0);
  }else if(art.catFx==="fxheart"){
    g.fillStyle="#fb7185";g.beginPath();g.arc(cx-7,cy-92,8,0,6.283);g.arc(cx+7,cy-92,8,0,6.283);g.moveTo(cx-14,cy-89);g.lineTo(cx,cy-74);g.lineTo(cx+14,cy-89);g.fill();
  }
}

function renderHumanPortrait(g,W,H,art){
  const cx=W*0.5,cy=H*0.50;
  const skin=art.skin||"#e8c09c";
  const skinSh=dkHex(skin,0.88);
  const hair=art.hair||"#2c211b";
  const hairHi=mixHex(hair,"#ffffff",0.35);
  const top=art.top||"#3b5b8a";
  const ac=art.accc||"#e9776b";
  const hc=art.hatc||ac;
  const pc=art.packc||ac;
  const ink="#231f2e";
  g.lineJoin="round";g.lineCap="round";

  // 1) 등 소품 실루엣 (날개 / 망토 / 기타 / 스케이트보드 / 캔버스)
  if(art.back==="wings"||art.back==="butterfly"||art.back==="mechwing"){
    const wc=art.back==="wings"?"#ffffff":art.back==="butterfly"?pc:"#94a3b8";
    g.fillStyle=wc;g.strokeStyle=ink;g.lineWidth=2.6;
    for(const s of [-1,1]){
      g.beginPath();g.ellipse(cx+s*76,cy+44,44,24,s*0.35,0,6.283);g.fill();g.stroke();
      g.beginPath();g.ellipse(cx+s*64,cy+70,32,18,s*0.18,0,6.283);g.fill();g.stroke();
    }
  }else if(art.back==="guitar"||art.back==="violin"||art.back==="cello"){
    g.save();g.translate(cx+58,cy+30);g.rotate(0.45);
    g.fillStyle="#9a5b2c";g.strokeStyle=ink;g.lineWidth=2.5;
    g.fillRect(-7,-74,14,96);g.strokeRect(-7,-74,14,96);
    g.fillStyle="#3a2a1e";g.fillRect(-10,-86,20,16);g.strokeRect(-10,-86,20,16);
    g.restore();
  }else if(art.back==="art_skate"){
    g.save();g.translate(cx-58,cy+34);g.rotate(-0.42);
    g.fillStyle=pc;g.strokeStyle=ink;g.lineWidth=2.5;
    g.beginPath();g.roundRect?g.roundRect(-18,-62,36,120,16):g.rect(-18,-62,36,120);g.fill();g.stroke();
    g.fillStyle=ac;g.beginPath();g.arc(0,-28,9,0,6.283);g.fill();
    g.restore();
  }else if(art.back==="art_canvas"){
    g.save();g.translate(cx+54,cy+34);g.rotate(0.14);
    g.fillStyle="#f8f5ec";g.strokeStyle="#a47148";g.lineWidth=4;
    g.fillRect(-26,-44,52,42);g.strokeRect(-26,-44,52,42);
    g.fillStyle="#7dd3fc";g.fillRect(-22,-40,44,18);
    g.fillStyle="#3a6b48";g.beginPath();g.moveTo(-22,-6);g.lineTo(-4,-26);g.lineTo(14,-6);g.fill();
    g.restore();
  }else if(art.back==="cape"){
    g.fillStyle=ac;g.strokeStyle=ink;g.lineWidth=2.8;
    g.beginPath();g.moveTo(cx-52,cy+52);g.lineTo(cx-92,H+8);g.lineTo(cx+92,H+8);g.lineTo(cx+52,cy+52);g.closePath();g.fill();g.stroke();
  }

  // 2) 뒷머리 실루엣
  g.fillStyle=hair;g.strokeStyle=ink;g.lineWidth=3;
  if(art.hs==="long"||art.hs==="h_hime"){
    g.beginPath();g.roundRect?g.roundRect(cx-64,cy-38,128,162,48):g.rect(cx-64,cy-38,128,162);g.fill();g.stroke();
  }else if(art.hs==="h_twintail"){
    for(const s of [-1,1]){
      g.beginPath();g.ellipse(cx+s*64,cy+22,22,58,s*-0.16,0,6.283);g.fill();g.stroke();
      g.fillStyle=ac;g.beginPath();g.arc(cx+s*52,cy-18,9,0,6.283);g.fill();g.stroke();
      g.fillStyle=hair;
    }
  }else if(art.hs==="bob"){
    g.beginPath();g.ellipse(cx,cy+8,64,58,0,0,6.283);g.fill();g.stroke();
  }else if(art.hs==="h_wolfcut"){
    g.beginPath();g.moveTo(cx-60,cy-10);g.lineTo(cx-72,cy+58);g.lineTo(cx-44,cy+44);g.lineTo(cx-50,cy+72);g.lineTo(cx+50,cy+72);g.lineTo(cx+44,cy+44);g.lineTo(cx+72,cy+58);g.lineTo(cx+60,cy-10);g.closePath();g.fill();g.stroke();
  }else if(art.hs==="pony"){
    g.beginPath();g.ellipse(cx+46,cy+18,22,52,-0.3,0,6.283);g.fill();g.stroke();
  }else if(art.hs==="bun"){
    g.beginPath();g.arc(cx,cy-68,26,0,6.283);g.fill();g.stroke();
  }else if(art.hs==="h_curly"){
    for(let i=0;i<9;i++){
      const a=-Math.PI*0.95+i*(Math.PI*0.95/8);
      g.beginPath();g.arc(cx+Math.cos(a)*56,cy-8+Math.sin(a)*54,24,0,6.283);g.fill();g.stroke();
    }
  }

  // 3) 목 & 의상 & 어깨
  g.fillStyle=skin;g.strokeStyle=ink;g.lineWidth=2.8;
  g.fillRect(cx-15,cy+34,30,30);g.strokeRect(cx-15,cy+34,30,30);
  g.fillStyle=skinSh;g.beginPath();g.ellipse(cx,cy+42,15,9,0,0,6.283);g.fill();

  // 어깨 & 상의
  const sleeveCol=(art.fit==="deptjk")?ac:(art.fit==="varsity"||art.fit==="labcoat")?"#f4f4f0":(art.fit==="cardigan"||art.fit==="art_hoodie_cat")?ac:(art.fit==="trench")?"#c8ad7f":top;
  const bodyCol=(art.fit==="labcoat")?"#f6f6f2":(art.fit==="trench")?"#c8ad7f":(art.fit==="gradgown")?"#16161c":top;
  g.fillStyle=sleeveCol;g.strokeStyle=ink;g.lineWidth=3;
  g.beginPath();g.moveTo(cx-80,H+10);g.quadraticCurveTo(cx-78,cy+56,cx-34,cy+52);g.lineTo(cx+34,cy+52);g.quadraticCurveTo(cx+78,cy+56,cx+80,H+10);g.closePath();g.fill();g.stroke();

  g.fillStyle=bodyCol;
  g.beginPath();g.moveTo(cx-48,H+10);g.lineTo(cx-44,cy+54);g.lineTo(cx+44,cy+54);g.lineTo(cx+48,H+10);g.closePath();g.fill();

  // 의상별 디테일
  if(art.fit==="deptjk"||art.fit==="varsity"){
    g.strokeStyle="#f2f2f2";g.lineWidth=5;
    g.beginPath();g.arc(cx,cy+54,20,0.1,Math.PI-0.1);g.stroke();
    g.fillStyle="#f2f2f2";g.fillRect(cx-34,cy+72,14,16);
    g.fillStyle=ac;g.fillRect(cx-31,cy+75,8,10);
  }else if(art.fit==="blazer"||art.fit==="labcoat"){
    g.fillStyle="#ffffff";g.beginPath();g.moveTo(cx-18,cy+54);g.lineTo(cx,cy+96);g.lineTo(cx+18,cy+54);g.closePath();g.fill();
    if(art.fit==="blazer"){g.fillStyle=ac;g.beginPath();g.moveTo(cx-5,cy+62);g.lineTo(cx+5,cy+62);g.lineTo(cx+7,cy+98);g.lineTo(cx,cy+108);g.lineTo(cx-7,cy+98);g.closePath();g.fill();}
  }else if(art.fit==="hood"){
    g.fillStyle=dkHex(top,0.82);g.beginPath();g.ellipse(cx,cy+58,36,14,0,0,6.283);g.fill();g.stroke();
    g.strokeStyle="#f8fafc";g.lineWidth=2.5;
    g.beginPath();g.moveTo(cx-10,cy+64);g.lineTo(cx-12,cy+92);g.moveTo(cx+10,cy+64);g.lineTo(cx+12,cy+92);g.stroke();
  }else if(art.fit==="hanbok"){
    g.strokeStyle=ink;g.lineWidth=9.5;
    g.beginPath();g.moveTo(cx-21,cy+52);g.lineTo(cx+7,cy+87);g.moveTo(cx+21,cy+52);g.lineTo(cx-4,cy+78);g.stroke();
    g.strokeStyle="#ffffff";g.lineWidth=5.5;
    g.beginPath();g.moveTo(cx-21,cy+52);g.lineTo(cx+7,cy+87);g.moveTo(cx+21,cy+52);g.lineTo(cx-4,cy+78);g.stroke();
    g.strokeStyle=ac;g.lineWidth=5.5;g.beginPath();g.moveTo(cx+6,cy+82);g.lineTo(cx+24,cy+112);g.stroke();
  }else if(art.fit==="apron"){
    g.fillStyle="#ffffff";g.strokeStyle=ink;g.lineWidth=2.2;
    g.fillRect(cx-34,cy+68,68,66);g.strokeRect(cx-34,cy+68,68,66);
    g.fillStyle=ac;g.fillRect(cx-16,cy+84,32,16);
  }else if(art.fit==="knitvest"){
    g.fillStyle=ac;g.beginPath();g.moveTo(cx-44,H+8);g.lineTo(cx-40,cy+56);g.lineTo(cx-18,cy+56);g.lineTo(cx,cy+84);g.lineTo(cx+18,cy+56);g.lineTo(cx+40,cy+56);g.lineTo(cx+44,H+8);g.closePath();g.fill();
  }

  // 목 소품
  if(art.neck==="scarf"){
    g.fillStyle=ac;g.strokeStyle=ink;g.lineWidth=2.6;
    g.beginPath();g.roundRect?g.roundRect(cx-36,cy+44,72,22,10):g.rect(cx-36,cy+44,72,22);g.fill();g.stroke();
    g.fillRect(cx+12,cy+62,18,44);g.strokeRect(cx+12,cy+62,18,44);
  }else if(art.neck==="art_choker"){
    g.fillStyle="#1e1b2e";g.fillRect(cx-17,cy+46,34,7);
    g.fillStyle=ac;drawStar(g,cx,cy+54,7,4,0);
  }else if(art.neck==="bowtie"){
    g.fillStyle=ac;g.strokeStyle=ink;g.lineWidth=2;
    g.beginPath();g.moveTo(cx,cy+58);g.lineTo(cx-18,cy+49);g.lineTo(cx-18,cy+67);g.closePath();g.fill();g.stroke();
    g.beginPath();g.moveTo(cx,cy+58);g.lineTo(cx+18,cy+49);g.lineTo(cx+18,cy+67);g.closePath();g.fill();g.stroke();
  }else if(art.neck==="lanyard"){
    g.strokeStyle="#2a6fdb";g.lineWidth=3;g.beginPath();g.moveTo(cx-16,cy+52);g.lineTo(cx,cy+86);g.lineTo(cx+16,cy+52);g.stroke();
    g.fillStyle="#ffffff";g.strokeStyle=ink;g.lineWidth=2;g.fillRect(cx-10,cy+84,20,24);g.strokeRect(cx-10,cy+84,20,24);
  }else if(art.neck==="camera"){
    g.strokeStyle="#1e293b";g.lineWidth=3;g.beginPath();g.moveTo(cx-18,cy+54);g.lineTo(cx-14,cy+86);g.moveTo(cx+18,cy+54);g.lineTo(cx+14,cy+86);g.stroke();
    g.fillStyle="#1e293b";g.fillRect(cx-18,cy+84,36,24);
    g.fillStyle="#94a3b8";g.beginPath();g.arc(cx,cy+96,8,0,6.283);g.fill();
  }else if(art.neck==="medal"){
    g.strokeStyle="#2563eb";g.lineWidth=4;g.beginPath();g.moveTo(cx-15,cy+52);g.lineTo(cx,cy+88);g.lineTo(cx+15,cy+52);g.stroke();
    g.fillStyle="#facc15";g.strokeStyle=ink;g.lineWidth=2;g.beginPath();g.arc(cx,cy+94,11,0,6.283);g.fill();g.stroke();
  }

  // 4) 얼굴 & 귀
  g.fillStyle=skin;g.strokeStyle=ink;g.lineWidth=3;
  g.beginPath();g.arc(cx-49,cy-2,10,0,6.283);g.fill();g.stroke();
  g.beginPath();g.arc(cx+49,cy-2,10,0,6.283);g.fill();g.stroke();
  g.beginPath();
  g.moveTo(cx-48,cy-12);
  g.quadraticCurveTo(cx-48,cy-62,cx,cy-62);
  g.quadraticCurveTo(cx+48,cy-62,cx+48,cy-12);
  g.quadraticCurveTo(cx+47,cy+34,cx,cy+42);
  g.quadraticCurveTo(cx-47,cy+34,cx-48,cy-12);
  g.closePath();g.fill();g.stroke();

  // 볼 디테일 (블러시 / 주근깨 / 다크서클 / 반창고)
  if(art.face==="blush"||art.expr==="f_wink"||art.expr==="f_sparkle"||art.expr==="f_catmouth"){
    g.fillStyle="rgba(251,113,133,0.36)";
    g.beginPath();g.ellipse(cx-28,cy+11,11,6,0,0,6.283);g.fill();
    g.beginPath();g.ellipse(cx+28,cy+11,11,6,0,0,6.283);g.fill();
  }
  if(art.face==="freckles"){
    g.fillStyle="#9a643d";
    for(const [dx,dy] of [[-26,8],[-21,12],[-31,13],[26,8],[21,12],[31,13]]){g.beginPath();g.arc(cx+dx,cy+dy,1.6,0,6.283);g.fill();}
  }
  if(art.face==="darkcircle"){
    g.strokeStyle="rgba(100,82,126,0.5)";g.lineWidth=2.6;
    g.beginPath();g.arc(cx-19,cy+2,9,0.2,Math.PI-0.2);g.stroke();
    g.beginPath();g.arc(cx+19,cy+2,9,0.2,Math.PI-0.2);g.stroke();
  }
  if(art.face==="bandaid"){
    g.save();g.translate(cx+26,cy+12);g.rotate(-0.3);
    g.fillStyle="#f6d1a8";g.strokeStyle="#b47d4e";g.lineWidth=1.5;
    g.fillRect(-10,-4,20,8);g.strokeRect(-10,-4,20,8);g.restore();
  }

  // 5) 표정 (눈, 눈썹, 입)
  const eyeY=cy-4;
  const drawOpenEye=(ex,spark)=>{
    g.fillStyle="#ffffff";g.beginPath();g.ellipse(ex,eyeY,9.5,10.5,0,0,6.283);g.fill();
    g.fillStyle="#1e1b2e";g.beginPath();g.ellipse(ex,eyeY+0.5,7.2,8.5,0,0,6.283);g.fill();
    if(spark){
      g.fillStyle=ac;g.beginPath();g.arc(ex,eyeY+4,3.4,0,6.283);g.fill();
      g.fillStyle="#ffffff";drawStar(g,ex-2.5,eyeY-3,3.8,4,0);
    }else{
      g.fillStyle="#ffffff";g.beginPath();g.arc(ex-2.6,eyeY-3,2.8,0,6.283);g.fill();
    }
    g.strokeStyle=ink;g.lineWidth=2.6;
    g.beginPath();g.arc(ex,eyeY-1,10,Math.PI*1.12,Math.PI*1.88);g.stroke();
  };

  if(art.expr==="f_wink"){
    drawOpenEye(cx-19,true);
    g.strokeStyle=ink;g.lineWidth=3.2;
    g.beginPath();g.arc(cx+19,eyeY+2,9,Math.PI*1.15,Math.PI*1.85);g.stroke();
  }else if(art.expr==="f_sleepy"){
    for(const s of [-1,1]){
      const ex=cx+s*19;
      g.fillStyle="#1e1b2e";g.beginPath();g.ellipse(ex,eyeY+2,7,5.5,0,0,6.283);g.fill();
      g.fillStyle="#ffffff";g.beginPath();g.arc(ex-2,eyeY+1,2,0,6.283);g.fill();
      g.strokeStyle=ink;g.lineWidth=3;g.beginPath();g.moveTo(ex-10,eyeY-2);g.lineTo(ex+10,eyeY-2);g.stroke();
    }
  }else{
    drawOpenEye(cx-19,art.expr==="f_sparkle");
    drawOpenEye(cx+19,art.expr==="f_sparkle");
  }

  // 눈썹
  g.strokeStyle=dkHex(hair,0.75);g.lineWidth=art.expr==="f_brows"?4.4:2.5;
  if(art.expr==="f_cool"){
    g.beginPath();g.moveTo(cx-28,eyeY-18);g.lineTo(cx-10,eyeY-14);g.moveTo(cx+28,eyeY-18);g.lineTo(cx+10,eyeY-14);g.stroke();
  }else{
    g.beginPath();g.moveTo(cx-27,eyeY-17);g.quadraticCurveTo(cx-19,eyeY-21,cx-11,eyeY-17);
    g.moveTo(cx+11,eyeY-17);g.quadraticCurveTo(cx+19,eyeY-21,cx+27,eyeY-17);g.stroke();
  }

  // 입 / 수염 / 마스크
  if(art.face==="mask"){
    g.fillStyle="#f8fafc";g.strokeStyle="#94a3b8";g.lineWidth=2;
    g.beginPath();g.moveTo(cx-32,cy+8);g.lineTo(cx+32,cy+8);g.lineTo(cx+26,cy+34);g.quadraticCurveTo(cx,cy+41,cx-26,cy+34);g.closePath();g.fill();g.stroke();
  }else{
    if(art.face==="beard"){
      g.fillStyle=hair;
      g.beginPath();g.arc(cx,cy+22,28,0.15,Math.PI-0.15);g.fill();
    }
    g.strokeStyle="#7c2d3a";g.lineWidth=2.6;
    if(art.expr==="f_catmouth"){
      g.beginPath();g.arc(cx-6,cy+21,6,0,Math.PI);g.stroke();
      g.beginPath();g.arc(cx+6,cy+21,6,0,Math.PI);g.stroke();
    }else if(art.expr==="f_cool"){
      g.beginPath();g.moveTo(cx-8,cy+23);g.quadraticCurveTo(cx+2,cy+24,cx+12,cy+18);g.stroke();
    }else if(art.expr==="f_sleepy"){
      g.fillStyle="#9f3a4b";g.beginPath();g.ellipse(cx,cy+23,4.5,5.5,0,0,6.283);g.fill();
    }else if(art.expr==="f_brows"||art.expr==="f_sparkle"){
      g.fillStyle="#e11d48";g.beginPath();g.arc(cx,cy+19,9,0,Math.PI);g.closePath();g.fill();g.stroke();
    }else{
      g.beginPath();g.arc(cx,cy+16,10,0.22,Math.PI-0.22);g.stroke();
    }
  }

  // 6) 앞머리 & 하이라이트 & 투톤 브릿지
  if(art.hs!=="bald"){
    g.fillStyle=hair;g.strokeStyle=ink;g.lineWidth=2.8;
    g.beginPath();
    g.arc(cx,cy-18,53,Math.PI*0.95,Math.PI*2.05);
    if(art.hs==="h_parted"){
      g.quadraticCurveTo(cx+28,cy-16,cx+6,cy-36);
      g.quadraticCurveTo(cx-12,cy-14,cx-52,cy-12);
    }else if(art.hs==="h_hime"){
      g.lineTo(cx+52,cy+26);g.lineTo(cx+38,cy+26);g.lineTo(cx+36,cy-24);
      g.lineTo(cx-36,cy-24);g.lineTo(cx-38,cy+26);g.lineTo(cx-52,cy+26);
    }else if(art.hs==="messy"||art.hs==="h_wolfcut"){
      g.lineTo(cx+44,cy-14);g.lineTo(cx+24,cy-30);g.lineTo(cx+10,cy-12);g.lineTo(cx-4,cy-32);g.lineTo(cx-22,cy-12);g.lineTo(cx-44,cy-22);
    }else{
      g.quadraticCurveTo(cx+24,cy-20,cx,cy-28);
      g.quadraticCurveTo(cx-24,cy-20,cx-52,cy-14);
    }
    g.closePath();g.fill();g.stroke();
    // 땋은 옆머리
    if(art.hs==="h_braid"){
      for(let i=0;i<4;i++){g.beginPath();g.arc(cx-44,cy+26+i*18,11,0,6.283);g.fill();g.stroke();}
      g.fillStyle=ac;g.fillRect(cx-52,cy+92,16,7);
    }
    // 광택 하이라이트 아치
    g.strokeStyle=hairHi;g.lineWidth=4;
    g.beginPath();g.arc(cx,cy-20,38,Math.PI*1.2,Math.PI*1.55);g.stroke();
    // 투톤 브릿지
    if(art.streak){
      g.fillStyle=ac;
      g.beginPath();g.moveTo(cx+10,cy-52);g.quadraticCurveTo(cx+26,cy-32,cx+18,cy-14);g.quadraticCurveTo(cx+8,cy-30,cx+10,cy-52);g.fill();
    }
  }

  // 7) 안경 / 선글라스 / 안대
  const fc=art.facec||"#1e293b";
  if(art.face==="glasses"||art.face==="topglass"){
    g.strokeStyle=art.face==="topglass"?"#111827":fc;g.lineWidth=3.2;
    g.fillStyle="rgba(224,242,254,0.28)";
    g.fillRect(cx-34,eyeY-10,27,19);g.strokeRect(cx-34,eyeY-10,27,19);
    g.fillRect(cx+7,eyeY-10,27,19);g.strokeRect(cx+7,eyeY-10,27,19);
    g.beginPath();g.moveTo(cx-7,eyeY-2);g.lineTo(cx+7,eyeY-2);g.stroke();
  }else if(art.face==="roundglass"){
    g.strokeStyle=fc;g.lineWidth=3;g.fillStyle="rgba(224,242,254,0.22)";
    g.beginPath();g.arc(cx-19,eyeY,13,0,6.283);g.fill();g.stroke();
    g.beginPath();g.arc(cx+19,eyeY,13,0,6.283);g.fill();g.stroke();
    g.beginPath();g.moveTo(cx-6,eyeY);g.lineTo(cx+6,eyeY);g.stroke();
  }else if(art.face==="sunglass"){
    g.fillStyle="#111827";g.strokeStyle="#475569";g.lineWidth=2.5;
    g.fillRect(cx-36,eyeY-11,30,20);g.strokeRect(cx-36,eyeY-11,30,20);
    g.fillRect(cx+6,eyeY-11,30,20);g.strokeRect(cx+6,eyeY-11,30,20);
    g.fillRect(cx-6,eyeY-6,12,5);
  }else if(art.face==="starglass"){
    g.fillStyle="#facc15";g.strokeStyle=ink;g.lineWidth=2;
    drawStar(g,cx-19,eyeY,15,5,0);drawStar(g,cx+19,eyeY,15,5,0);
  }else if(art.face==="heartglass"){
    g.fillStyle="#fb7185";
    for(const sx of [-19,19]){
      g.beginPath();g.arc(cx+sx-5,eyeY-3,7,0,6.283);g.arc(cx+sx+5,eyeY-3,7,0,6.283);
      g.moveTo(cx+sx-12,eyeY);g.lineTo(cx+sx,eyeY+12);g.lineTo(cx+sx+12,eyeY);g.fill();
    }
  }else if(art.face==="goggles"){
    g.fillStyle="rgba(186,230,253,0.68)";g.strokeStyle="#334155";g.lineWidth=4;
    g.beginPath();g.roundRect?g.roundRect(cx-38,eyeY-13,76,26,9):g.rect(cx-38,eyeY-13,76,26);g.fill();g.stroke();
  }else if(art.face==="monocle"){
    g.strokeStyle="#d4af37";g.lineWidth=3;g.beginPath();g.arc(cx+19,eyeY,13,0,6.283);g.stroke();
    g.beginPath();g.moveTo(cx+31,eyeY+6);g.lineTo(cx+38,cy+34);g.stroke();
  }else if(art.face==="eyepatch"){
    g.strokeStyle="#111";g.lineWidth=3;g.beginPath();g.moveTo(cx-44,eyeY-16);g.lineTo(cx+44,eyeY+6);g.stroke();
    g.fillStyle="#111";g.beginPath();g.ellipse(cx+19,eyeY,13,12,0,0,6.283);g.fill();
  }

  // 8) 모자 & 머리 장식
  const ht=art.hat||"none";
  if(ht==="beret"||ht==="art_beret_star"){
    g.fillStyle=hc;g.strokeStyle=ink;g.lineWidth=2.8;
    g.beginPath();g.ellipse(cx+6,cy-62,56,22,0.14,0,6.283);g.fill();g.stroke();
    if(ht==="art_beret_star"){g.fillStyle="#facc15";drawStar(g,cx-22,cy-58,10,5,0);}
  }else if(ht==="cap"){
    g.fillStyle=hc;g.strokeStyle=ink;g.lineWidth=2.8;
    g.beginPath();g.arc(cx,cy-42,50,Math.PI,0);g.closePath();g.fill();g.stroke();
    g.beginPath();g.ellipse(cx+14,cy-42,46,10,0.06,0,6.283);g.fill();g.stroke();
  }else if(ht==="beanie"){
    g.fillStyle=hc;g.strokeStyle=ink;g.lineWidth=2.8;
    g.beginPath();g.arc(cx,cy-44,50,Math.PI,0);g.closePath();g.fill();g.stroke();
    g.fillRect(cx-52,cy-50,104,14);g.strokeRect(cx-52,cy-50,104,14);
    g.fillStyle="#f8fafc";g.beginPath();g.arc(cx,cy-96,12,0,6.283);g.fill();g.stroke();
  }else if(ht==="bucket"||ht==="sunhat"||ht==="straw"||ht==="hikerhat"){
    const bc=ht==="straw"?"#e6c98a":hc;
    g.fillStyle=bc;g.strokeStyle=ink;g.lineWidth=2.8;
    g.beginPath();g.ellipse(cx,cy-44,68,14,0,0,6.283);g.fill();g.stroke();
    g.beginPath();g.roundRect?g.roundRect(cx-42,cy-82,84,40,14):g.rect(cx-42,cy-82,84,40);g.fill();g.stroke();
  }else if(ht==="headphone"){
    g.strokeStyle="#1e293b";g.lineWidth=7;g.beginPath();g.arc(cx,cy-18,58,Math.PI*1.05,Math.PI*1.95);g.stroke();
    g.fillStyle=ac;g.strokeStyle=ink;g.lineWidth=2.5;
    g.beginPath();g.ellipse(cx-55,cy-4,11,19,0,0,6.283);g.fill();g.stroke();
    g.beginPath();g.ellipse(cx+55,cy-4,11,19,0,0,6.283);g.fill();g.stroke();
  }else if(ht==="catears"||ht==="art_fox"){
    for(const s of [-1,1]){
      g.fillStyle=hc;g.strokeStyle=ink;g.lineWidth=2.8;
      const hEar=ht==="art_fox"?46:34;
      g.beginPath();g.moveTo(cx+s*14,cy-58);g.lineTo(cx+s*40,cy-58-hEar);g.lineTo(cx+s*48,cy-44);g.closePath();g.fill();g.stroke();
      g.fillStyle=ht==="art_fox"?"#fff5e6":"#fda4af";
      g.beginPath();g.moveTo(cx+s*20,cy-56);g.lineTo(cx+s*38,cy-54-hEar*0.65);g.lineTo(cx+s*42,cy-48);g.closePath();g.fill();
    }
  }else if(ht==="bunny"){
    for(const s of [-1,1]){
      g.fillStyle="#f8fafc";g.strokeStyle=ink;g.lineWidth=2.6;
      g.beginPath();g.ellipse(cx+s*24,cy-88,12,30,s*0.14,0,6.283);g.fill();g.stroke();
      g.fillStyle="#fda4af";g.beginPath();g.ellipse(cx+s*24,cy-88,6,20,s*0.14,0,6.283);g.fill();
    }
  }else if(ht==="cherryband"||ht==="ginkgoband"){
    const cols=ht==="cherryband"?["#fbcfe8","#f472b6"]:["#fde047","#f59e0b"];
    for(let i=0;i<6;i++){
      const x=cx-44+i*17.6,y=cy-58+Math.abs(i-2.5)*3.5;
      g.fillStyle=cols[i%2];g.strokeStyle=ink;g.lineWidth=1.8;
      g.beginPath();g.arc(x,y,9,0,6.283);g.fill();g.stroke();
    }
  }else if(ht==="crown"){
    g.fillStyle="#facc15";g.strokeStyle=ink;g.lineWidth=2.6;
    g.beginPath();g.moveTo(cx-28,cy-62);g.lineTo(cx-34,cy-94);g.lineTo(cx-12,cy-76);g.lineTo(cx,cy-100);g.lineTo(cx+12,cy-76);g.lineTo(cx+34,cy-94);g.lineTo(cx+28,cy-62);g.closePath();g.fill();g.stroke();
  }else if(ht==="gradcap"){
    g.fillStyle="#18181b";g.strokeStyle=ink;g.lineWidth=2.5;
    g.beginPath();g.moveTo(cx,cy-96);g.lineTo(cx+58,cy-76);g.lineTo(cx,cy-58);g.lineTo(cx-58,cy-76);g.closePath();g.fill();g.stroke();
    g.strokeStyle="#facc15";g.lineWidth=3.5;g.beginPath();g.moveTo(cx+46,cy-74);g.lineTo(cx+50,cy-46);g.stroke();
  }else if(ht==="ribbon"){
    g.fillStyle=ac;g.strokeStyle=ink;g.lineWidth=2.4;
    g.beginPath();g.ellipse(cx-18,cy-68,18,10,-0.25,0,6.283);g.fill();g.stroke();
    g.beginPath();g.ellipse(cx+18,cy-68,18,10,0.25,0,6.283);g.fill();g.stroke();
  }else if(ht==="sprout"){
    g.strokeStyle="#15803d";g.lineWidth=4;g.beginPath();g.moveTo(cx,cy-66);g.lineTo(cx,cy-92);g.stroke();
    g.fillStyle="#4ade80";g.beginPath();g.ellipse(cx-12,cy-94,13,7,-0.4,0,6.283);g.fill();
    g.beginPath();g.ellipse(cx+12,cy-94,13,7,0.4,0,6.283);g.fill();
  }else if(ht==="flower"){
    g.fillStyle=ac;for(let i=0;i<5;i++){const a=i/5*6.283;g.beginPath();g.arc(cx+36+Math.cos(a)*10,cy-54+Math.sin(a)*10,8,0,6.283);g.fill();}
    g.fillStyle="#fde047";g.beginPath();g.arc(cx+36,cy-54,6,0,6.283);g.fill();
  }else if(ht==="ducktop"){
    g.fillStyle="#fde047";g.strokeStyle=ink;g.lineWidth=2.4;
    g.beginPath();g.ellipse(cx,cy-78,24,16,0,0,6.283);g.fill();g.stroke();
    g.fillStyle="#f97316";g.fillRect(cx-6,cy-80,12,6);
  }else if(ht==="frogcap"){
    g.fillStyle="#4ade80";g.strokeStyle=ink;g.lineWidth=2.6;
    g.beginPath();g.arc(cx,cy-46,52,Math.PI,0);g.closePath();g.fill();g.stroke();
    for(const s of [-1,1]){g.fillStyle="#fff";g.beginPath();g.arc(cx+s*22,cy-84,12,0,6.283);g.fill();g.stroke();g.fillStyle="#111";g.beginPath();g.arc(cx+s*22,cy-84,5,0,6.283);g.fill();}
  }else if(ht==="gat"){
    g.fillStyle="#18181b";g.strokeStyle="#52525b";g.lineWidth=2.4;
    g.beginPath();g.ellipse(cx,cy-58,74,12,0,0,6.283);g.fill();g.stroke();
    g.fillRect(cx-24,cy-98,48,40);g.strokeRect(cx-24,cy-98,48,40);
  }else if(ht==="santa"){
    g.fillStyle="#dc2626";g.strokeStyle=ink;g.lineWidth=2.5;
    g.beginPath();g.moveTo(cx-44,cy-52);g.lineTo(cx+12,cy-106);g.lineTo(cx+44,cy-52);g.closePath();g.fill();g.stroke();
    g.fillStyle="#ffffff";g.fillRect(cx-48,cy-58,96,14);g.beginPath();g.arc(cx+16,cy-104,11,0,6.283);g.fill();
  }

  // 9) 어깨 위 친구 카메오
  if(art.pet&&art.pet!=="none"){
    const petCol={petcat:"#f3a64a",petduck:"#fde047",petsquirrel:"#a8763e",petchip:"#c8894a",petmagpie:"#1e293b",petfrog:"#4ade80",petowl:"#8b6a4a",petrobot:"#e2e8f0",petcarp:"#fb923c",pethaetae:"#7dd3fc",petfairy:"#bff3ff",petboar:"#6b4a2e",petsnail:"#d9c7a0"}[art.pet]||"#f3a64a";
    const px=cx+66,py=cy+64;
    if(art.pet==="petfairy"){
      g.fillStyle="rgba(255,255,255,0.85)";g.strokeStyle="#7dd3fc";g.lineWidth=1.8;
      g.beginPath();g.ellipse(px-19,py-2,12,7,-0.4,0,6.283);g.fill();g.stroke();
      g.beginPath();g.ellipse(px+19,py-2,12,7,0.4,0,6.283);g.fill();g.stroke();
    }else if(art.pet==="petrobot"){
      g.strokeStyle="#475569";g.lineWidth=2.4;g.beginPath();g.moveTo(px,py-18);g.lineTo(px,py-30);g.stroke();
      g.fillStyle="#ef4444";g.beginPath();g.arc(px,py-31,4,0,6.283);g.fill();
    }
    g.fillStyle=petCol;g.strokeStyle=ink;g.lineWidth=2.4;
    if(art.pet==="petrobot"){
      g.beginPath();g.roundRect?g.roundRect(px-19,py-17,38,34,7):g.rect(px-19,py-17,38,34);g.fill();g.stroke();
      g.fillStyle="#0f172a";g.fillRect(px-13,py-8,26,13);
      g.fillStyle="#38bdf8";g.beginPath();g.arc(px-6,py-2,3,0,6.283);g.arc(px+6,py-2,3,0,6.283);g.fill();
    }else{
      g.beginPath();g.arc(px,py,19,0,6.283);g.fill();g.stroke();
      if(art.pet==="petcat"||art.pet==="petowl"){
        g.fillStyle=petCol;
        g.beginPath();g.moveTo(px-14,py-11);g.lineTo(px-11,py-25);g.lineTo(px-2,py-16);g.closePath();g.fill();g.stroke();
        g.beginPath();g.moveTo(px+14,py-11);g.lineTo(px+11,py-25);g.lineTo(px+2,py-16);g.closePath();g.fill();g.stroke();
      }else if(art.pet==="petsquirrel"||art.pet==="petchip"||art.pet==="petboar"){
        g.fillStyle=petCol;g.beginPath();g.arc(px-12,py-15,6,0,6.283);g.arc(px+12,py-15,6,0,6.283);g.fill();g.stroke();
      }else if(art.pet==="petfrog"){
        g.fillStyle="#fff";g.beginPath();g.arc(px-9,py-14,7,0,6.283);g.arc(px+9,py-14,7,0,6.283);g.fill();g.stroke();
      }else if(art.pet==="petfairy"){
        g.strokeStyle="#fde047";g.lineWidth=2.6;g.beginPath();g.ellipse(px,py-24,11,3.5,0,0,6.283);g.stroke();
      }
      g.fillStyle="#111";
      const ey=art.pet==="petfrog"?py-14:py-2;
      g.beginPath();g.arc(px-6,ey,2.6,0,6.283);g.arc(px+6,ey,2.6,0,6.283);g.fill();
      if(art.pet==="petduck"||art.pet==="petowl"||art.pet==="petmagpie"){g.fillStyle="#f97316";g.fillRect(px-5,py+2,10,5);}
      else if(art.pet==="petfairy"){g.fillStyle="rgba(251,113,133,0.5)";g.beginPath();g.arc(px-9,py+4,3,0,6.283);g.arc(px+9,py+4,3,0,6.283);g.fill();}
    }
  }

  // 10) 머리 위 오라 효과
  const fx=art.fx||"none";
  if(fx==="halo"){
    g.strokeStyle="#fde047";g.lineWidth=5;g.beginPath();g.ellipse(cx,cy-102,38,9,0,0,6.283);g.stroke();
  }else if(fx==="art_halo_star"){
    g.strokeStyle=art.fxc||"#facc15";g.lineWidth=3.5;g.beginPath();g.ellipse(cx,cy-96,48,12,-0.16,0,6.283);g.stroke();
    g.fillStyle="#fff7c2";drawStar(g,cx+46,cy-102,11,4,0);drawStar(g,cx-44,cy-90,8,4,0);
  }else if(fx==="fxstar"){
    g.fillStyle="#fde047";drawStar(g,cx+52,cy-82,13,5,0);drawStar(g,cx-56,cy-68,9,5,0.4);
  }else if(fx==="fxheart"){
    g.fillStyle="#fb7185";
    for(const [hx,hy,sc] of [[cx+54,cy-76,1],[cx-52,cy-66,0.75]]){
      g.beginPath();g.arc(hx-5*sc,hy,6*sc,0,6.283);g.arc(hx+5*sc,hy,6*sc,0,6.283);
      g.moveTo(hx-10.5*sc,hy+2*sc);g.lineTo(hx,hy+14*sc);g.lineTo(hx+10.5*sc,hy+2*sc);g.fill();
    }
  }else if(fx==="fxnote"){
    g.fillStyle="#38bdf8";g.font="700 28px sans-serif";g.fillText("♪",cx+44,cy-74);g.fillText("♫",cx-64,cy-58);
  }else if(fx==="fxbulb"){
    g.fillStyle="#fef08a";g.strokeStyle="#eab308";g.lineWidth=2.5;
    g.beginPath();g.arc(cx+52,cy-84,13,0,6.283);g.fill();g.stroke();
  }else if(fx==="fxcoffee"){
    g.strokeStyle="rgba(255,255,255,0.78)";g.lineWidth=3;
    for(const dx of [-14,0,14]){g.beginPath();g.moveTo(cx+dx,cy-84);g.quadraticCurveTo(cx+dx+6,cy-96,cx+dx,cy-108);g.stroke();}
  }else if(fx==="fxsakura"){
    g.fillStyle="#f9a8d4";
    for(const [px,py,rot] of [[cx-58,cy-70,0.4],[cx+58,cy-76,-0.5],[cx+42,cy-40,0.8],[cx-48,cy-30,-0.4]]){
      g.save();g.translate(px,py);g.rotate(rot);g.beginPath();g.ellipse(0,0,9,5,0,0,6.283);g.fill();g.restore();
    }
  }else if(fx==="fxleaf"){
    g.fillStyle="#f97316";
    for(const [px,py] of [[cx-56,cy-72],[cx+56,cy-70]]){g.beginPath();g.ellipse(px,py,10,5,0.4,0,6.283);g.fill();}
  }else if(fx==="fxsnow"){
    g.fillStyle="#e0f2fe";
    for(const [px,py] of [[cx-56,cy-74],[cx+54,cy-76],[cx,cy-104]])drawStar(g,px,py,8,6,0);
  }else if(fx==="fxfire"){
    g.fillStyle="#fb923c";g.beginPath();g.moveTo(cx-18,cy-82);g.quadraticCurveTo(cx,cy-116,cx+18,cy-82);g.closePath();g.fill();
  }
}

function renderPortrait(canvas,target,artOverride){
  if(!canvas||!target)return canvas;
  const art=artOverride||artOf(target);
  const W=canvas.width||256,H=canvas.height||256;
  const g=canvas.getContext("2d");
  if(!g)return canvas;
  g.clearRect(0,0,W,H);
  const F=drawFrameBg(g,W,H,art.frame||"spring",hashStr(targetKey(target)));
  if(target.isCat||art.isCat)renderCatPortrait(g,W,H,art);
  else renderHumanPortrait(g,W,H,art);

  // 하단 닉네임 리본 배지 (설정한 경우)
  if(art.nick){
    const txt=tr(art.nick).slice(0,18);
    g.fillStyle="rgba(15,23,42,0.78)";
    g.beginPath();
    if(g.roundRect)g.roundRect(14,H-36,W-28,24,10);else g.rect(14,H-36,W-28,24);
    g.fill();
    g.strokeStyle=F.bd;g.lineWidth=1.5;g.stroke();
    g.fillStyle="#f8fafc";g.font="700 13px 'IBM Plex Sans KR',sans-serif";
    g.textAlign="center";g.textBaseline="middle";
    g.fillText(txt,W/2,H-24);
  }
  // 외곽 테두리
  g.strokeStyle=F.bd;g.lineWidth=6;
  g.strokeRect(3,3,W-6,H-6);
  return canvas;
}
API.renderPortrait=renderPortrait;

function portraitURL(target,artOverride){
  if(!target)return "";
  const art=artOverride||artOf(target);
  const ck=cacheKeyFor(target,art);
  if(portraitCache.has(ck))return portraitCache.get(ck);
  const c=document.createElement("canvas");c.width=256;c.height=256;
  renderPortrait(c,target,art);
  let url="";
  try{url=c.toDataURL("image/png");}catch(_){}
  if(portraitCache.size>48){
    const first=portraitCache.keys().next().value;
    portraitCache.delete(first);
  }
  portraitCache.set(ck,url);
  return url;
}
API.portraitURL=portraitURL;

/* ───────── 3D 월드 NPC & 고양이 실제 외형 적용 ───────── */
let G=null,origNpcLookOf=null,origNpcApply=null,origOpenTalk=null;

function applyNPC(target,quiet){
  const A=window.ASSETS;
  if(!target||!A)return false;
  const art=artOf(target);
  if(target.isCat){
    if(target.obj&&A.buildCat){
      const old=target.model;
      if(old){
        target.obj.remove(old);
        try{A.disposeCharacter&&A.disposeCharacter(old);}catch(_){}
      }
      try{A._lib&&A._lib.setSeed(31+(target.name||"cat").length*97);}catch(_){}
      const m=A.buildCat(art.fur||target.color||"#f3a64a",art.calico?"삼색":(target.name||"치즈"));/*i18n-skip*/
      applyCatArtTo(m,art);
      target.obj.add(m);target.model=m;
      target._art=art;
    }
  }else if(target.obj&&A.makePerson){
    const obj=target.obj;
    const old=obj.userData.model;
    const kind=obj.userData.kind||target.arch||"fresh";
    const rain=!!(window.NPCLooks&&NPCLooks.rain);
    const opt=artToOpt(art,{rain});
    if(old){
      obj.remove(old);
      try{A.forget&&A.forget(old);}catch(_){}
      try{old.traverse(c=>{if(c.isMesh&&c.geometry)c.geometry.dispose();});}catch(_){}
    }
    try{A._lib&&A._lib.setSeed(1000+(target.id||0)*7919);}catch(_){}
    const m=A.makePerson(kind,opt||{});
    m.scale.multiplyScalar(1/(obj.scale.x||1));
    obj.add(m);obj.userData.model=m;obj.userData.kind=kind;
    target._look=opt;
    target._art=art;
  }
  // 빙의 중인 대상이면 플레이어 3D 바디도 즉시 실시간 동기화!
  try{
    if(window.NpcPossess&&NpcPossess.refreshBody)NpcPossess.refreshBody(target);
  }catch(_){}
  if(!quiet&&G&&G.say&&!target.isCat&&target.vis){
    const lines=[
      tr(L("우와! 이 스타일 완전 내 취향이야! 고마워!","Whoa! This look is totally my vibe! Thanks!")),
      tr(L("거울 보고 싶네! 오늘 캠퍼스 패셔니스타 각이다!","Need a mirror! Feeling like a campus fashion icon!")),
      tr(L("오~ 완전 개성 넘치게 변신했잖아?! 최고야!","Ooh~ What a stylish makeover! Love it!"))
    ];
    try{G.say(target,lines[Math.floor(Math.random()*lines.length)]);}catch(_){}
  }
  return true;
}
API.applyNPC=applyNPC;

function applyAll(){
  if(!G)return 0;
  let cnt=0;
  for(const n of (G.npcs||[])){
    if(!n.obj||n.fixed)continue;
    const k=targetKey(n);
    if(S().autoStyle||S().customs[k]){
      if(applyNPC(n,true))cnt++;
    }
  }
  for(const c of (G.CATS||[])){
    const k=targetKey(c);
    if(S().customs[k]||S().autoStyle){
      if(applyNPC(c,true))cnt++;
    }
  }
  return cnt;
}
API.applyAll=applyAll;

function recordStyleMilestone(target){
  const data=S(),k=targetKey(target);
  const first=!data.styledKeys.includes(k);
  if(first){
    data.styledKeys.push(k);
    const r=K.grant("npcart","style_"+k,{xp:30,money:1500,rep:1,why:L("NPC 개성 스타일링","NPC Artwork Styling")});
    K.toast(L("🎨 {s} 개성 스타일링 완료! ({s})","🎨 Styled {s}! ({s})",target.name,K.gotTxt(r)||L("호감도 +1","Affinity +1")));
    if(!target.isCat){
      target.rel=(target.rel||0)+1;
      try{if(window.Mind&&Mind.mindOf){const m=Mind.mindOf(target);if(m)m.aff=(m.aff||0)+1;}}catch(_){}
    }else{
      target.aff=(target.aff||0)+1;
    }
    if(data.styledKeys.length>=5&&!data.doneTitle){
      data.doneTitle=true;
      try{window.Titles&&Titles.grant&&Titles.grant("style_director",L("관악 스타일 디렉터","Gwanak Style Director"));}catch(_){}
      K.toast(L("🌟 5명 개성 아트 달성! 칭호 「관악 스타일 디렉터」 획득!","🌟 Styled 5 NPCs! Earned title 'Gwanak Style Director'!"));
    }
  }
  ST.save();
}

function setArt(target,patch,opts){
  if(!target)return null;
  opts=opts||{};
  const k=targetKey(target);
  const cur=artOf(target);
  const next=Object.assign({},cur,patch,{custom:true});
  S().customs[k]=next;
  ST.save();
  applyNPC(target,opts.quiet!==false);
  if(opts.reward)recordStyleMilestone(target);
  return next;
}
API.setArt=setArt;

function resetNPC(target){
  if(!target)return false;
  const k=targetKey(target);
  delete S().customs[k];
  ST.save();
  if(!S().autoStyle&&origNpcLookOf&&!target.isCat){
    const A=window.ASSETS,obj=target.obj;
    if(A&&obj&&A.makePerson){
      const o=origNpcLookOf(target)||{};
      const old=obj.userData.model,kind=obj.userData.kind||target.arch||"fresh";
      if(old){obj.remove(old);try{A.forget(old);}catch(_){}}
      try{A._lib&&A._lib.setSeed(1000+(target.id||0)*7919);}catch(_){}
      const m=A.makePerson(kind,o);m.scale.multiplyScalar(1/(obj.scale.x||1));
      obj.add(m);obj.userData.model=m;target._look=o;
    }
  }else{
    applyNPC(target,true);
  }
  return true;
}
API.resetNPC=resetNPC;

function applyPreset(target,presetId){
  if(!target||target.isCat)return false;
  const pr=PRESETS.find(p=>p.id===presetId);
  if(!pr)return false;
  const base={
    skin:artOf(target).skin,hair:HAIRC[0],hs:"short",streak:false,expr:"none",face:"none",facec:"#222222",
    fit:"tee",top:"#9ad1ff",bt:"pants",bot:"#3b5b8a",foot:"shoes",shoe:"#f5f5f5",
    hat:"none",hatc:"#7a1f2a",neck:"none",back:"none",packc:"#3b4a6b",hand:"none",handc:"#e9776b",
    pet:"none",petc:"#f0b33a",fx:"none",fxc:"#facc15",accc:"#e9776b",tail:false,
    h:artOf(target).h||1,w:artOf(target).w||1,frame:"spring",nick:"",quote:""
  };
  const next=Object.assign(base,pr.v);
  setArt(target,next,{quiet:true});
  return true;
}
API.applyPreset=applyPreset;

function randomizeTarget(target){
  if(!target)return null;
  const pk=a=>a[Math.floor(Math.random()*a.length)];
  if(target.isCat){
    const f=pk(CAT_FURS);
    return setArt(target,{
      fur:f[0],calico:f[2],
      catHat:pk(CAT_HATS)[0],catFace:pk(CAT_FACES)[0],catNeck:pk(CAT_NECKS)[0],
      catBack:pk(CAT_BACKS)[0],catFx:pk(CAT_FXS)[0],
      accc:pk(ACCC),frame:pk(FRAMES).id
    },{quiet:true});
  }
  const dp=pk(DEPTC);
  const fit=pk(FIT_OPTS)[0];
  return setArt(target,{
    skin:pk(SKIN),hair:pk(HAIRC),hs:pk(HAIR_OPTS)[0],streak:Math.random()<0.35,
    expr:pk(EXPR_OPTS)[0],face:Math.random()<0.65?pk(FACE_OPTS)[0]:"none",
    fit,top:fit==="deptjk"?dp[1]:pk(CLOTH),bt:pk(BT_OPTS)[0],bot:pk(BOTC),
    foot:pk(FOOT_OPTS)[0],shoe:pk(SHOEC),
    hat:Math.random()<0.75?pk(HAT_OPTS)[0]:"none",hatc:pk(ACCC),
    neck:Math.random()<0.55?pk(NECK_OPTS)[0]:"none",
    back:Math.random()<0.75?pk(BACK_OPTS)[0]:"none",packc:pk(ACCC),
    hand:Math.random()<0.75?pk(HAND_OPTS)[0]:"none",handc:pk(ACCC),
    pet:Math.random()<0.4?pk(PET_OPTS)[0]:"none",
    fx:Math.random()<0.45?pk(FX_OPTS)[0]:"none",fxc:pk(ACCC),
    tail:Math.random()<0.25,
    accc:fit==="deptjk"?dp[2]:pk(ACCC),
    h:Math.round((0.92+Math.random()*0.18)*100)/100,
    w:Math.round((0.92+Math.random()*0.18)*100)/100,
    frame:pk(FRAMES).id
  },{quiet:true});
}

/* 내 캐릭터(Custom) <-> NPC 스타일 복사 */
function copyFromPlayer(target){
  if(!target||target.isCat||!window.Custom||!Custom.S)return false;
  const cs=Custom.S;
  setArt(target,{
    skin:cs.skin||SKIN[1],hair:cs.hair||HAIRC[0],hs:cs.hs||"short",
    fit:cs.fit||"tee",top:cs.top||"#9ad1ff",bt:cs.bt||"pants",bot:cs.bot||"#3b5b8a",
    foot:cs.foot||"shoes",shoe:cs.shoe||"#f5f5f5",
    hat:cs.hat||"none",hatc:cs.hatc||"#7a1f2a",face:cs.face||"none",facec:cs.facec||"#222222",
    neck:cs.neck||"none",back:cs.back||"none",packc:cs.packc||"#3b4a6b",
    hand:cs.hand||"none",handc:cs.handc||"#e9776b",pet:cs.pet||"none",petc:cs.petc||"#f0b33a",
    fx:cs.fx||"none",fxc:cs.fxc||"#facc15",accc:cs.accc||"#e9776b",
    h:cs.h||1,w:cs.w||1
  },{quiet:true});
  K.toast(L("👕 내 캐릭터 스타일을 {s}에게 입혔어요!","👕 Copied your outfit onto {s}!",target.name));
  return true;
}

function copyToPlayer(target){
  if(!target||target.isCat||!window.Custom||!Custom.set)return false;
  const art=artOf(target);
  const keys=["skin","hair","hs","fit","top","bt","bot","foot","shoe","hat","hatc","face","facec","neck","back","packc","hand","handc","pet","petc","fx","fxc","accc","h","w"];
  let applied=0;
  for(const k of keys){
    const v=art[k];if(v==null)continue;
    try{
      if(Custom.OPTS&&Custom.OPTS[k]&&!Custom.OPTS[k].some(x=>x[0]===v))continue;
      if(Custom.unlocked&&Custom.OPTS&&Custom.OPTS[k]&&!Custom.unlocked(v))continue;
      Custom.set(k,v);applied++;
    }catch(_){}
  }
  K.toast(L("✨ {s}의 개성 스타일 {n}개 항목을 내 캐릭터에 적용했어요!","✨ Applied {n} style items from {s} to your character!").replace("{s}",target.name).replace("{n}",applied));
  return true;
}

/* ───────── NPC 아트웍 스튜디오 UI (3D 턴테이블 + 2D 초상화) ───────── */
const STUDIO_CSS=`
#na-st{position:fixed;right:12px;top:12px;bottom:12px;width:min(490px,calc(100vw - 24px));z-index:62;display:flex;flex-direction:column;background:rgba(16,24,38,.96);backdrop-filter:blur(10px);border:1.5px solid rgba(125,211,252,.42);border-radius:14px;color:#f1f5f9;box-shadow:0 14px 48px rgba(0,0,0,.62);overflow:hidden;font-family:'IBM Plex Sans KR',sans-serif}
#na-st[hidden]{display:none}
#na-st header{display:flex;align-items:center;gap:6px;padding:9px 12px;border-bottom:1px solid rgba(255,255,255,.12);background:rgba(30,41,59,.75)}
#na-st header b{font-size:15px;color:#7dd3fc;white-space:nowrap}
#na-st .na-pick{display:flex;align-items:center;gap:4px;flex:1;min-width:0}
#na-st .na-pick select{flex:1;min-width:0;background:#0f172a;color:#f8fafc;border:1px solid rgba(125,211,252,.35);border-radius:8px;padding:4px 7px;font:inherit;font-size:12.5px}
#na-st button{font:inherit;font-size:12px;padding:5px 9px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#f1f5f9;cursor:pointer}
#na-st button:hover{background:rgba(125,211,252,.2)}
#na-st button.pri{background:linear-gradient(135deg,#0284c7,#7c3aed);border-color:#7dd3fc;color:#fff;font-weight:700}
#na-stage{display:grid;grid-template-columns:1.35fr 1fr;gap:8px;padding:8px 10px;background:radial-gradient(ellipse at 35% 65%,#2a3c54,#0f172a 78%);border-bottom:1px solid rgba(255,255,255,.1);flex:none}
#na-prev3d{height:212px;position:relative;border-radius:10px;overflow:hidden;background:radial-gradient(circle at 50% 62%,rgba(56,189,248,.16),rgba(15,23,42,.55));border:1px solid rgba(255,255,255,.12);cursor:grab;touch-action:none}
#na-prev3d canvas{width:100%;height:100%;display:block}
#na-prev3d small{position:absolute;left:7px;bottom:5px;font-size:10.5px;color:#cbd5e1;opacity:.8;pointer-events:none}
#na-zoom{position:absolute;right:6px;top:6px;display:flex;flex-direction:column;gap:3px}
#na-zoom button{padding:2px 6px;font-size:10.5px;background:rgba(15,23,42,.78)}
#na-card2d{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}
#na-pcan{width:166px;height:166px;border-radius:12px;box-shadow:0 8px 22px rgba(0,0,0,.45);display:block}
#na-pacts{display:flex;gap:5px;width:100%;justify-content:center}
#na-pacts button{font-size:11px;padding:4px 8px}
#na-tabs{display:flex;gap:4px;padding:7px 10px 5px;overflow-x:auto;flex:none;border-bottom:1px solid rgba(255,255,255,.08)}
#na-tabs button{flex:none;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:52px;padding:4px 6px;font-size:10.5px}
#na-tabs button i{font-style:normal;font-size:16px}
#na-tabs button.on{border-color:#38bdf8;background:rgba(56,189,248,.22);color:#e0f2fe}
#na-body{flex:1;overflow:auto;padding:10px 12px}
#na-body h4{margin:10px 0 6px;font-size:12px;color:#93c5fd;font-weight:600;display:flex;align-items:center;justify-content:space-between}
#na-body h4:first-child{margin-top:0}
.na-sw{display:flex;flex-wrap:wrap;gap:6px}
.na-sw button{width:25px;height:25px;padding:0;border-radius:50%;border:2px solid rgba(0,0,0,.45)}
.na-sw button.on{border-color:#facc15;box-shadow:0 0 0 2px #facc15}
.na-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:6px}
.na-grid button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:7px 4px;font-size:11px;text-align:center;min-height:56px;word-break:keep-all}
.na-grid button i{font-style:normal;font-size:19px}
.na-grid button.on{border-color:#38bdf8;background:rgba(56,189,248,.22);box-shadow:0 0 0 1px #38bdf8 inset}
.na-pre{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.na-pre button{text-align:left;padding:8px 9px;display:flex;flex-direction:column;gap:2px;word-break:keep-all}
.na-pre small{font-size:10.5px;color:#94a3b8}
.na-dept{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.na-dept button{font-size:10.5px;padding:4px 3px;display:flex;align-items:center;justify-content:center;gap:3px}
.na-dept b{width:8px;height:13px;border-radius:2px;display:inline-block;border:1px solid rgba(0,0,0,.4)}
.na-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.na-inp{width:100%;box-sizing:border-box;background:#0f172a;color:#f8fafc;border:1px solid rgba(148,163,184,.35);border-radius:8px;padding:7px 9px;font:inherit;font-size:13px}
.na-gal{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.na-gcard{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}
.na-gcard img{width:84px;height:84px;border-radius:10px;display:block}
#na-st footer{display:flex;gap:6px;padding:9px 12px;border-top:1px solid rgba(255,255,255,.1);background:rgba(15,23,42,.8)}
#na-st footer button{flex:1;padding:7px 8px}
.na-talk-card{display:flex;gap:10px;align-items:center;margin:0 0 9px;padding:8px 10px;border-radius:12px;background:linear-gradient(135deg,rgba(15,23,42,.86),rgba(30,41,59,.78));border:1px solid rgba(125,211,252,.35)}
.na-talk-card img{width:76px;height:76px;border-radius:10px;flex:none;box-shadow:0 4px 12px rgba(0,0,0,.4)}
.na-talk-info{min-width:0;flex:1}
.na-talk-nick{display:inline-block;font-size:11px;padding:1px 7px;border-radius:99px;background:rgba(167,139,250,.22);border:1px solid rgba(167,139,250,.48);color:#ede9fe;margin-bottom:3px}
@media (max-width:640px){#na-st{left:8px;right:8px;top:auto;bottom:8px;width:auto;height:84vh}#na-prev3d{height:154px}#na-pcan{width:136px;height:136px}}
`;

let stEl=null,curTarget=null,curTab="pre",studioDirty=false;
let PV=null,zoom=null;
const FOCUS={face:[1.65,2.05,0],hair:[1.7,2.45,null],hat:[1.74,2.45,null],back:[1.18,3.7,Math.PI],all:[1.0,5.2,null]};

function allEditableTargets(){
  if(!G)return [];
  const P=G.P||{x:0,z:0};
  const customSet=S().customs;
  const list=[...(G.npcs||[]).filter(n=>n&&!n.fixed),...(G.CATS||[])];
  list.sort((a,b)=>{
    const ca=customSet[targetKey(a)]?0:1,cb=customSet[targetKey(b)]?0:1;
    const va=(a.isCat||a.vis)?0:1,vb=(b.isCat||b.vis)?0:1;
    if(va!==vb)return va-vb;
    const da=Math.hypot((a.x||0)-P.x,(a.z||0)-P.z),db=Math.hypot((b.x||0)-P.x,(b.z||0)-P.z);
    if(ca!==cb&&da>45&&db>45)return ca-cb;
    return da-db;
  });
  return list;
}

function initPreview3D(){
  if(PV||!window.THREE)return;
  const box=$("na-prev3d");if(!box)return;
  try{
    const r=new THREE.WebGLRenderer({antialias:true,alpha:true});
    r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
    const sc=new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xffffff,0x4c5a70,1.55));
    const dl=new THREE.DirectionalLight(0xffffff,1.55);dl.position.set(2.4,4.2,3.4);sc.add(dl);
    const rim=new THREE.DirectionalLight(0x7dd3fc,0.6);rim.position.set(-2.5,2.2,-2.5);sc.add(rim);
    const cam=new THREE.PerspectiveCamera(28,1,0.1,50);cam.position.set(0,1.25,5.2);cam.lookAt(0,1.0,0);
    const pivot=new THREE.Group();sc.add(pivot);
    const floor=new THREE.Mesh(new THREE.CircleGeometry(0.95,28),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.25}));
    floor.rotation.x=-Math.PI/2;floor.position.y=0.01;sc.add(floor);
    box.insertBefore(r.domElement,box.firstChild);
    PV={r,sc,cam,pivot,model:null,yaw:0.42,yawT:null,drag:false,lx:0,raf:0,cy:1.0,cd:5.2};
    box.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;PV.drag=true;PV.yawT=null;PV.lx=e.clientX;try{box.setPointerCapture(e.pointerId);}catch(_){}});
    box.addEventListener("pointermove",e=>{if(!PV.drag)return;PV.yaw+=(e.clientX-PV.lx)*0.013;PV.lx=e.clientX;});
    for(const ev of ["pointerup","pointercancel"])box.addEventListener(ev,()=>{PV.drag=false;});
  }catch(e){PV=null;}
}

function redrawStudioPreviews(){
  if(!curTarget)return;
  const art=artOf(curTarget);
  const pc=$("na-pcan");
  if(pc)renderPortrait(pc,curTarget,art);
  if(!PV||!stEl||stEl.hidden)return;
  const A=window.ASSETS;if(!A)return;
  if(PV.model){
    PV.pivot.remove(PV.model);
    try{A.forget&&A.forget(PV.model);}catch(_){}
    try{PV.model.traverse(o=>{if(o.isMesh&&o.geometry)o.geometry.dispose();});}catch(_){}
    PV.model=null;
  }
  let m=null;
  if(curTarget.isCat&&A.buildCat){
    try{A._lib&&A._lib.setSeed(31+(curTarget.name||"cat").length*97);}catch(_){}
    m=A.buildCat(art.fur||curTarget.color||"#f3a64a",art.calico?"삼색":(curTarget.name||"치즈"));/*i18n-skip*/
    applyCatArtTo(m,art);
    m.rotation.y=-Math.PI/2;
    m.scale.setScalar(1.9);
  }else if(A.makePerson){
    const kind=(curTarget.obj&&curTarget.obj.userData&&curTarget.obj.userData.kind)||curTarget.arch||"fresh";
    try{A._lib&&A._lib.setSeed(1000+(curTarget.id||0)*7919);}catch(_){}
    m=A.makePerson(kind,artToOpt(art,{rain:false})||{});
    try{A.forget&&A.forget(m);}catch(_){}
    const rg=m.userData&&m.userData.rig;
    if(rg)for(const l of [rg.lL,rg.lR,rg.aL,rg.aR])if(l)l.visible=true;
  }
  if(m){PV.pivot.add(m);PV.model=m;}
}

function previewLoop(){
  if(!PV||!stEl||stEl.hidden){if(PV)PV.raf=0;return;}
  const box=$("na-prev3d"),w=box?box.clientWidth:0,h=box?box.clientHeight:0;
  if(w&&h){
    const c=PV.r.domElement,dpr=PV.r.getPixelRatio();
    if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){
      PV.r.setSize(w,h,false);PV.cam.aspect=w/h;PV.cam.updateProjectionMatrix();
    }
    if(PV.yawT!=null&&!PV.drag){
      const dy=((PV.yawT-PV.yaw)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;
      PV.yaw+=dy*0.14;if(Math.abs(dy)<0.01)PV.yawT=null;
    }else if(!PV.drag&&!zoom){PV.yaw+=0.007;}
    PV.pivot.rotation.y=PV.yaw;
    const f=curTarget&&curTarget.isCat?[0.75,3.2]:(zoom||[1.0,5.2]);
    PV.cy+=(f[0]-PV.cy)*0.12;PV.cd+=(f[1]-PV.cd)*0.12;
    PV.cam.position.set(0,PV.cy+0.26*(PV.cd/5.2),PV.cd);
    PV.cam.lookAt(0,PV.cy,0);
    if(PV.model&&PV.model.userData&&PV.model.userData.rig){
      const r=PV.model.userData.rig,s=Math.sin(performance.now()/270)*0.32;
      r.lL.rotation.x=s;r.lR.rotation.x=-s;r.aL.rotation.x=-s*0.75;r.aR.rotation.x=s*0.75;
    }
    PV.r.render(PV.sc,PV.cam);
  }
  PV.raf=requestAnimationFrame(previewLoop);
}

function buildStudio(){
  if(stEl)return;
  if(!$("na-css")){
    const st=document.createElement("style");st.id="na-css";st.textContent=STUDIO_CSS;document.head.appendChild(st);
  }
  stEl=document.createElement("div");stEl.id="na-st";stEl.hidden=true;
  stEl.setAttribute("role","dialog");stEl.setAttribute("aria-label",tr(L("NPC 아트웍 스튜디오","NPC Artwork Studio")));
  stEl.innerHTML=`
    <header>
      <b>🎨 ${E(tr(L("NPC 아트웍","NPC Artwork")))}</b>
      <div class="na-pick">
        <button type="button" data-a="prev" title="${E(tr(L("이전 NPC","Previous NPC")))}">◀</button>
        <select id="na-sel" aria-label="${E(tr(L("꾸밀 대상 고르기","Select target NPC")))}"></select>
        <button type="button" data-a="next" title="${E(tr(L("다음 NPC","Next NPC")))}">▶</button>
      </div>
      <button type="button" data-a="close">✕</button>
    </header>
    <div id="na-stage">
      <div id="na-prev3d">
        <small>${E(tr(L("드래그해 3D 돌려 보기","Drag to spin 3D")))}</small>
        <div id="na-zoom">
          <button type="button" data-z="all">${E(tr(L("전신","Full")))}</button>
          <button type="button" data-z="face">${E(tr(L("얼굴","Face")))}</button>
          <button type="button" data-z="back">${E(tr(L("뒷모습","Back")))}</button>
        </div>
      </div>
      <div id="na-card2d">
        <canvas id="na-pcan" width="256" height="256"></canvas>
        <div id="na-pacts">
          <button type="button" data-a="savepng">📸 ${E(tr(L("초상화 저장","Save PNG")))}</button>
          <button type="button" data-a="possess">👻 ${E(tr(L("빙의","Possess")))}</button>
        </div>
      </div>
    </div>
    <div id="na-tabs" role="tablist"></div>
    <div id="na-body"></div>
    <footer>
      <button type="button" data-a="rand">🎲 ${E(tr(L("개성 랜덤","Randomize")))}</button>
      <button type="button" data-a="reset">↩️ ${E(tr(L("기본 복구","Reset")))}</button>
      <button type="button" class="pri" data-a="done">✅ ${E(tr(L("캠퍼스에 적용","Apply & Close")))}</button>
    </footer>`;
  document.body.appendChild(stEl);

  stEl.addEventListener("click",ev=>{
    const b=ev.target.closest("button");if(!b)return;
    const d=b.dataset;
    if(d.a==="close"||d.a==="done"){closeStudio(d.a==="done");return;}
    if(d.a==="prev"||d.a==="next"){
      const list=allEditableTargets().slice(0,36);
      if(!list.length)return;
      const idx=list.indexOf(curTarget);
      const next=list[(idx+(d.a==="next"?1:-1)+list.length)%list.length];
      selectStudioTarget(next);return;
    }
    if(d.a==="rand"){if(curTarget){studioDirty=true;randomizeTarget(curTarget);renderStudio();redrawStudioPreviews();K.snd("click");}return;}
    if(d.a==="reset"){if(curTarget){resetNPC(curTarget);renderStudio();redrawStudioPreviews();K.toast(L("기본 스타일로 되돌렸어요","Restored default look"));}return;}
    if(d.a==="savepng"){
      const pc=$("na-pcan");
      if(pc&&curTarget){
        try{
          const a=document.createElement("a");
          a.href=pc.toDataURL("image/png");
          a.download=`gwanak-${curTarget.name||"npc"}-portrait.png`;
          a.click();
          K.toast(L("📸 {s} 초상화 카드를 저장했어요!","📸 Saved {s}'s portrait card!",curTarget.name));
        }catch(_){}
      }return;
    }
    if(d.a==="possess"){
      if(curTarget&&window.NpcPossess&&NpcPossess.possess){
        const t=curTarget;closeStudio(studioDirty);
        if(!t.isCat&&!t.vis&&G&&G.P){t.x=G.P.x+2.2;t.z=G.P.z+2.2;t.vis=true;if(t.obj)t.obj.visible=true;}
        NpcPossess.possess(t);
      }return;
    }
    if(d.z){
      zoom=d.z==="all"?null:(FOCUS[d.z]||null);
      if(PV&&zoom&&zoom[2]!=null)PV.yawT=zoom[2];
      return;
    }
    if(d.tab){
      curTab=d.tab;
      zoom=d.tab==="face"?FOCUS.face:d.tab==="hat"?FOCUS.hat:d.tab==="back"?FOCUS.back:null;
      if(PV&&zoom&&zoom[2]!=null)PV.yawT=zoom[2];
      renderStudio();return;
    }
    if(d.pre&&curTarget){
      studioDirty=true;applyPreset(curTarget,d.pre);renderStudio();redrawStudioPreviews();K.snd("click");return;
    }
    if(d.dept!=null&&curTarget){
      const dp=DEPTC[+d.dept];if(!dp)return;
      studioDirty=true;
      setArt(curTarget,{fit:"deptjk",top:dp[1],accc:dp[2]},{quiet:true});
      renderStudio();redrawStudioPreviews();K.snd("click");return;
    }
    if(d.a==="fromme"){if(curTarget){studioDirty=true;copyFromPlayer(curTarget);renderStudio();redrawStudioPreviews();}return;}
    if(d.a==="tome"){if(curTarget){copyToPlayer(curTarget);}return;}
    if(d.a==="restyleall"){const n=applyAll();K.toast(L("✨ 캠퍼스 NPC {#}명에게 개성 아트를 적용했어요!","✨ Stylized {#} campus NPCs!",n));renderStudio();return;}
    if(d.gk){
      const target=allEditableTargets().find(x=>targetKey(x)===d.gk);
      if(!target)return;
      if(d.ga==="edit"){selectStudioTarget(target);curTab=target.isCat?"catfur":"pre";renderStudio();return;}
      if(d.ga==="go"){closeStudio(false);if(G&&G.walkTo)G.walkTo(target.x,target.z);K.toast(L("🧭 {s}에게 이동합니다","🧭 Walking to {s}",target.name));return;}
      if(d.ga==="pos"){closeStudio(false);if(window.NpcPossess)NpcPossess.possess(target);return;}
    }
    if(d.k&&curTarget){
      studioDirty=true;
      let val=d.v;
      if(val==="true")val=true;else if(val==="false")val=false;
      const patch={[d.k]:val};
      if(d.calico!=null)patch.calico=d.calico==="1";
      setArt(curTarget,patch,{quiet:true});
      renderStudio();redrawStudioPreviews();
    }
  });

  stEl.addEventListener("change",ev=>{
    const el=ev.target;
    if(el.id==="na-sel"){
      const list=allEditableTargets();
      const t=list.find(x=>targetKey(x)===el.value);
      if(t)selectStudioTarget(t);
    }else if(el.id==="na-auto"){
      S().autoStyle=el.checked;ST.save();applyAll();
      K.toast(S().autoStyle?L("✨ 캠퍼스 자동 개성 스타일링 ON","✨ Campus Auto-Styling ON"):L("기본 캠퍼스 스타일로 전환했어요","Switched to default campus looks"));
    }else if(el.id==="na-streak"&&curTarget){
      studioDirty=true;setArt(curTarget,{streak:el.checked},{quiet:true});redrawStudioPreviews();
    }else if(el.id==="na-tail"&&curTarget){
      studioDirty=true;setArt(curTarget,{tail:el.checked},{quiet:true});redrawStudioPreviews();
    }else if(el.id==="na-calico"&&curTarget){
      studioDirty=true;setArt(curTarget,{calico:el.checked},{quiet:true});redrawStudioPreviews();
    }
  });

  stEl.addEventListener("input",ev=>{
    const el=ev.target;if(!curTarget)return;
    if(el.id==="na-h"||el.id==="na-w"){
      const k=el.id==="na-h"?"h":"w";
      studioDirty=true;
      setArt(curTarget,{[k]:+el.value/100},{quiet:true});
      const sp=$(k==="h"?"na-hv":"na-wv");if(sp)sp.textContent=el.value+"%";
      redrawStudioPreviews();
    }else if(el.id==="na-nick"||el.id==="na-quote"){
      const k=el.id==="na-nick"?"nick":"quote";
      studioDirty=true;
      setArt(curTarget,{[k]:el.value.slice(0,k==="nick"?18:60)},{quiet:true});
      const pc=$("na-pcan");if(pc)renderPortrait(pc,curTarget,artOf(curTarget));
    }
  });

  for(const ev of ["keydown","keyup"])stEl.addEventListener(ev,e=>{if(e.key!=="Escape")e.stopPropagation();});
  initPreview3D();
}

function selectStudioTarget(t){
  curTarget=t;
  studioDirty=false;
  zoom=null;
  if(t.isCat&&!["catfur","catacc","card","gal"].includes(curTab))curTab="catfur";
  if(!t.isCat&&["catfur","catacc"].includes(curTab))curTab="pre";
  renderStudio();
  redrawStudioPreviews();
}

function renderStudio(){
  if(!stEl||stEl.hidden||!curTarget)return;
  const art=artOf(curTarget);
  const P=(G&&G.P)||{x:0,z:0};

  // 대상 드롭다운 갱신
  const sel=$("na-sel");
  if(sel){
    const list=allEditableTargets().slice(0,36);
    if(!list.includes(curTarget))list.unshift(curTarget);
    const curK=targetKey(curTarget);
    sel.innerHTML=list.map(t=>{
      const k=targetKey(t),d=Math.round(Math.hypot((t.x||0)-P.x,(t.z||0)-P.z));
      const mark=S().customs[k]?"★ ":"";
      const tag=t.isCat?"🐱":(t.vis?"●":"○");
      return `<option value="${E(k)}"${k===curK?" selected":""}>${mark}${tag} ${E(t.name)} (${d}m)</option>`;
    }).join("");
  }

  // 탭 버튼
  const tabs=curTarget.isCat?[
    ["catfur","🐱",tr(L("털/무늬","Coat"))],
    ["catacc","🎀",tr(L("소품","Props"))],
    ["card","🖼️",tr(L("초상화","Card"))],
    ["gal","🌟",tr(L("갤러리","Gallery"))]
  ]:[
    ["pre","✨",tr(L("프리셋","Presets"))],
    ["face","😊",tr(L("인상","Face"))],
    ["hair","💇",tr(L("헤어","Hair"))],
    ["fit","👕",tr(L("의상","Outfit"))],
    ["hat","🧢",tr(L("모자","Hat"))],
    ["back","🎒",tr(L("소품","Props"))],
    ["pal","🐤",tr(L("친구/오라","Pal/FX"))],
    ["card","🖼️",tr(L("초상화","Card"))],
    ["gal","🌟",tr(L("갤러리","Gallery"))]
  ];
  $("na-tabs").innerHTML=tabs.map(([id,ic,lb])=>`<button type="button" data-tab="${id}" class="${curTab===id?"on":""}"><i>${ic}</i>${E(lb)}</button>`).join("");

  const sw=(k,list)=>`<div class="na-sw">${list.map(c=>`<button type="button" data-k="${k}" data-v="${c}" style="background:${c}" class="${String(art[k]||"").toLowerCase()===c.toLowerCase()?"on":""}" title="${c}"></button>`).join("")}</div>`;
  const grid=(k,opts)=>`<div class="na-grid">${opts.map(([v,n,ic])=>`<button type="button" data-k="${k}" data-v="${v}" class="${art[k]===v?"on":""}"><i>${ic||"•"}</i>${E(tr(n))}</button>`).join("")}</div>`;

  let h="";
  if(curTab==="pre"){
    h=`<h4>${E(tr(L("원클릭 개성 아트 프리셋","One-Click Personality Presets")))}</h4>
      <div class="na-pre">${PRESETS.map(p=>`<button type="button" data-pre="${p.id}"><b>${p.i} ${E(tr(p.n))}</b><small>${E(tr(p.d))}</small></button>`).join("")}</div>
      <h4>${E(tr(L("내 캐릭터(V 옷장)와 스타일 연동","Sync With Your Character Wardrobe")))}</h4>
      <div class="na-row">
        <button type="button" data-a="fromme">👕 ${E(tr(L("내 캐릭터에서 가져오기","Copy From Me")))}</button>
        <button type="button" data-a="tome">✨ ${E(tr(L("이 스타일 내 캐릭터에 입기","Wear On My Character")))}</button>
      </div>`;
  }else if(curTab==="face"){
    h=`<h4>${E(tr(L("표정 스타일 (3D + 2D 연동)","Expression Style (3D + 2D)")))}</h4>${grid("expr",EXPR_OPTS)}
      <h4>${E(tr(L("안경 / 얼굴 포인트","Eyewear & Face Details")))}</h4>${grid("face",FACE_OPTS)}
      <h4>${E(tr(L("피부톤","Skin Tone")))}</h4>${sw("skin",SKIN)}
      <h4>${E(tr(L("키","Height")))} <span id="na-hv">${Math.round((art.h||1)*100)}%</span></h4>
      <input id="na-h" type="range" min="86" max="115" value="${Math.round((art.h||1)*100)}" style="width:100%">
      <h4>${E(tr(L("체형","Build")))} <span id="na-wv">${Math.round((art.w||1)*100)}%</span></h4>
      <input id="na-w" type="range" min="86" max="118" value="${Math.round((art.w||1)*100)}" style="width:100%">`;
  }else if(curTab==="hair"){
    h=`<h4>${E(tr(L("헤어스타일 (신규 6종 포함)","Hairstyles (Incl. 6 New Cuts)")))}
        <label style="font-size:11.5px;color:#e2e8f0;font-weight:400;cursor:pointer"><input type="checkbox" id="na-streak" ${art.streak?"checked":""}> ${E(tr(L("투톤 브릿지","Two-Tone Streak")))}</label>
      </h4>${grid("hs",HAIR_OPTS)}
      <h4>${E(tr(L("헤어 컬러","Hair Color")))}</h4>${sw("hair",HAIRC)}
      <h4>${E(tr(L("브릿지 / 포인트 컬러","Streak & Accent Color")))}</h4>${sw("accc",ACCC)}`;
  }else if(curTab==="fit"){
    h=`<h4>${E(tr(L("상의 스타일","Top Outfit")))}</h4>${grid("fit",FIT_OPTS)}
      <h4>${E(tr(L("상의 컬러","Top Color")))}</h4>${sw("top",CLOTH)}
      <h4>${E(tr(L("단과대 과잠 원클릭 배색","College Dept Jacket Colors")))}</h4>
      <div class="na-dept">${DEPTC.map((d,i)=>`<button type="button" data-dept="${i}"><b style="background:${d[1]}"></b><b style="background:${d[2]}"></b>${E(tr(d[0]))}</button>`).join("")}</div>
      <h4>${E(tr(L("하의 스타일","Bottoms")))}</h4>${grid("bt",BT_OPTS)}
      <h4>${E(tr(L("하의 컬러","Bottom Color")))}</h4>${sw("bot",BOTC)}
      <h4>${E(tr(L("신발","Footwear")))}</h4>${grid("foot",FOOT_OPTS)}
      <h4>${E(tr(L("신발 컬러","Shoe Color")))}</h4>${sw("shoe",SHOEC)}`;
  }else if(curTab==="hat"){
    h=`<h4>${E(tr(L("모자 & 머리 장식","Hats & Headwear")))}</h4>${grid("hat",HAT_OPTS)}
      <h4>${E(tr(L("모자 / 귀 컬러","Hat & Ear Color")))}</h4>${sw("hatc",ACCC)}
      <h4>${E(tr(L("포인트 장식 컬러","Accent Color")))}</h4>${sw("accc",ACCC)}`;
  }else if(curTab==="back"){
    h=`<h4>${E(tr(L("등 장식 (가방 / 악기 / 스케이트보드 / 날개)","Back Props (Bags, Gear, Wings)")))}</h4>${grid("back",BACK_OPTS)}
      <h4>${E(tr(L("가방 / 등 컬러","Back Prop Color")))}</h4>${sw("packc",ACCC)}
      <h4>${E(tr(L("손 소품 (팔레트 / 태블릿 / 버블티 / 커피)","Hand Props")))}</h4>${grid("hand",HAND_OPTS)}
      <h4>${E(tr(L("목 장식 (초커 / 목도리 / 카메라)","Neck Accessories")))}</h4>${grid("neck",NECK_OPTS)}
      <h4>${E(tr(L("포인트 컬러","Accent Color")))}</h4>${sw("accc",ACCC)}`;
  }else if(curTab==="pal"){
    h=`<h4>${E(tr(L("어깨 위 친구","Shoulder Companion")))}</h4>${grid("pet",PET_OPTS)}
      <h4>${E(tr(L("머리 위 오라 이펙트","Head Aura Effect")))}
        <label style="font-size:11.5px;color:#e2e8f0;font-weight:400;cursor:pointer"><input type="checkbox" id="na-tail" ${art.tail?"checked":""}> ${E(tr(L("폭신한 꼬리","Fluffy Tail")))}</label>
      </h4>${grid("fx",FX_OPTS)}
      <h4>${E(tr(L("오라 컬러","Aura Color")))}</h4>${sw("fxc",ACCC)}`;
  }else if(curTab==="catfur"){
    h=`<h4>${E(tr(L("고양이 털색 & 무늬","Cat Fur & Pattern")))}
        <label style="font-size:11.5px;color:#e2e8f0;font-weight:400;cursor:pointer"><input type="checkbox" id="na-calico" ${art.calico?"checked":""}> ${E(tr(L("삼색 무늬","Calico Patches")))}</label>
      </h4>
      <div class="na-grid">${CAT_FURS.map(([c,n,tri])=>`<button type="button" data-k="fur" data-v="${c}" data-calico="${tri?1:0}" class="${art.fur===c&&(!!art.calico===!!tri)?"on":""}"><i style="display:inline-block;width:24px;height:24px;border-radius:50%;background:${c};border:2px solid #fff6"></i>${E(tr(n))}</button>`).join("")}</div>`;
  }else if(curTab==="catacc"){
    h=`<h4>${E(tr(L("머리 장식","Headwear")))}</h4>${grid("catHat",CAT_HATS)}
      <h4>${E(tr(L("얼굴 포인트","Face")))}</h4>${grid("catFace",CAT_FACES)}
      <h4>${E(tr(L("목 장식","Neck")))}</h4>${grid("catNeck",CAT_NECKS)}
      <h4>${E(tr(L("등 장식","Back")))}</h4>${grid("catBack",CAT_BACKS)}
      <h4>${E(tr(L("오라 효과","Aura FX")))}</h4>${grid("catFx",CAT_FXS)}
      <h4>${E(tr(L("소품 포인트 색","Accessory Color")))}</h4>${sw("accc",ACCC)}`;
  }else if(curTab==="card"){
    h=`<h4>${E(tr(L("2D 일러스트 초상화 프레임","2D Illustrated Portrait Frame")))}</h4>
      <div class="na-grid">${FRAMES.map(f=>`<button type="button" data-k="frame" data-v="${f.id}" class="${(art.frame||"spring")===f.id?"on":""}" style="border-left:4px solid ${f.bd}"><i>${f.i}</i>${E(tr(f.n))}</button>`).join("")}</div>
      <h4>${E(tr(L("개성 별명 (이름표와 초상화 카드에 표시)","Custom Nickname (Shown on Nametag & Card)")))}</h4>
      <input id="na-nick" class="na-inp" type="text" maxlength="18" value="${E(art.nick||"")}" placeholder="${E(tr(L("예: 버들골 기타리스트, 138동 천재","e.g. Campus Guitarist, Lab Ace")))}">
      <h4>${E(tr(L("개성 한마디 (대화 카드에 표시)","Signature Catchphrase (Shown on Talk Card)")))}</h4>
      <input id="na-quote" class="na-inp" type="text" maxlength="60" value="${E(art.quote||"")}" placeholder="${E(tr(L("예: 오늘도 관악산 바람이 참 좋네!","e.g. Loving the Gwanaksan breeze today!")))}">`;
  }else if(curTab==="gal"){
    const keys=Object.keys(S().customs);
    const list=allEditableTargets().filter(t=>keys.includes(targetKey(t)));
    h=`<h4>${E(tr(L("캠퍼스 NPC 아트 설정","Campus NPC Art Settings")))}</h4>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.04)">
        <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer"><input type="checkbox" id="na-auto" ${S().autoStyle?"checked":""}> ${E(tr(L("모든 로밍 NPC에 개성 스타일 자동 적용","Auto-stylize all roaming campus NPCs")))}</label>
        <div class="na-row"><button type="button" data-a="restyleall">✨ ${E(tr(L("캠퍼스 전체 스타일 새로고침","Refresh All Campus NPCs")))}</button></div>
      </div>
      <h4>${E(tr(L("내가 꾸민 NPC 갤러리 ({#}명)","My Styled NPC Gallery ({#})",list.length)))}</h4>`;
    if(!list.length){
      h+=`<p style="font-size:12.5px;color:#94a3b8">${E(tr(L("아직 직접 꾸민 NPC가 없어요. 위 탭에서 프리셋이나 소품을 눌러 첫 스타일링을 시작해 보세요!","No custom-styled NPCs yet. Pick a preset or accessory above to style your first NPC!")))}</p>`;
    }else{
      h+=`<div class="na-gal">`+list.map(t=>{
        const k=targetKey(t),a=artOf(t),url=portraitURL(t,a),d=Math.round(Math.hypot((t.x||0)-P.x,(t.z||0)-P.z));
        return `<div class="na-gcard">
          <img src="${url}" alt="${E(t.name)}">
          <div style="font-weight:700;font-size:12.5px">${E(t.name)} <small style="color:#94a3b8">(${d}m)</small></div>
          ${a.nick?`<div class="na-talk-nick">${E(tr(a.nick))}</div>`:""}
          <div class="na-row" style="justify-content:center">
            <button type="button" data-gk="${E(k)}" data-ga="edit">🎨</button>
            <button type="button" data-gk="${E(k)}" data-ga="go">🧭</button>
            <button type="button" data-gk="${E(k)}" data-ga="pos">👻</button>
          </div>
        </div>`;
      }).join("")+`</div>`;
    }
  }
  const bd=$("na-body");
  if(bd){const topSc=bd.scrollTop;bd.innerHTML=h;bd.scrollTop=topSc;}
}

function openStudio(target,tab){
  buildStudio();
  if(!target){
    // 현재 빙의 중인 NPC가 있으면 우선, 아니면 가장 가까운 NPC
    const st=T(()=>window.NpcPossess&&NpcPossess.state(),null);
    const list=allEditableTargets();
    if(st&&st.possessing&&st.host){
      target=list.find(x=>targetKey(x)===st.host.key)||list[0];
    }else{
      target=list[0];
    }
  }
  if(!target){K.toast(L("꾸밀 NPC가 아직 준비 중이에요","NPCs are still loading"));return false;}
  try{const c=$("card");if(c&&!c.hidden&&G&&G.closeCard)G.closeCard();}catch(_){}
  curTarget=target;
  curTab=tab||(target.isCat?"catfur":"pre");
  studioDirty=false;
  stEl.hidden=false;
  renderStudio();
  redrawStudioPreviews();
  if(PV&&!PV.raf)previewLoop();
  return true;
}
API.openStudio=openStudio;

function closeStudio(applied){
  if(!stEl||stEl.hidden)return;
  stEl.hidden=true;
  if(applied&&studioDirty&&curTarget){
    applyNPC(curTarget,false);
    recordStyleMilestone(curTarget);
    K.snd("good");
  }
  studioDirty=false;
}
API.closeStudio=closeStudio;
API.isOpen=()=>!!stEl&&!stEl.hidden;

/* ───────── 대화 카드 초상화 삽입 & NPCLooks 공존 훅 ───────── */
function injectTalkPortrait(t){
  const cb=$("cbody");if(!cb||!t)return;
  if(cb.querySelector(".na-talk-card"))return;
  const oldTag=cb.querySelector(".np-tagline");
  if(oldTag&&oldTag.parentNode)oldTag.parentNode.removeChild(oldTag);
  const art=artOf(t);
  const url=portraitURL(t,art);
  let metaLine="",subLine="";
  if(t.isCat){
    metaLine=`🐱 ${tr(L("교내 고양이","Campus Cat"))} | ${tr(L("호감도 {#}","Affinity {#}",t.aff||0))}`;
  }else{
    const prof=T(()=>window.NpcPossess&&NpcPossess.profileOf(t),null);
    metaLine=prof?`${prof.meta.i} ${tr(prof.yrTxt)}Lv.${prof.lv} ${prof.roleLabel}`:`${t.arch||"student"}`;
    if(prof)subLine=`@${prof.handle} | ${prof.status}`;
  }
  const nickHtml=art.nick?`<div class="na-talk-nick">✨ ${E(tr(art.nick))}</div>`:"";
  const subHtml=subLine?`<div style="font-size:11px;color:#94a3b8;margin-top:2px">${E(subLine)}</div>`:"";
  const quoteHtml=art.quote?`<div style="font-size:12px;color:#fde68a;margin-top:3px">“${E(tr(art.quote))}”</div>`:"";
  const cardHtml=`<div class="na-talk-card">
    <img src="${url}" alt="${E(t.name)}">
    <div class="na-talk-info">
      ${nickHtml}
      <div style="font-weight:700;font-size:14px;color:#f8fafc">${E(t.name)}</div>
      <div style="font-size:12px;color:#bae6fd;margin-top:1px">${E(metaLine)}</div>
      ${subHtml}
      ${quoteHtml}
    </div>
  </div>`;
  cb.insertAdjacentHTML("afterbegin",cardHtml);
}

function hookNPCLooks(){
  const NL=window.NPCLooks;
  if(!NL||NL._npcartHooked)return !!(NL&&NL._npcartHooked);
  NL._npcartHooked=1;
  origNpcLookOf=NL.lookOf;
  origNpcApply=NL.apply;
  NL.lookOf=function(n){
    if(n&&!n.fixed&&(S().autoStyle||S().customs[targetKey(n)])){
      const o=lookOf(n);if(o)return o;
    }
    return origNpcLookOf?origNpcLookOf.call(this,n):null;
  };
  NL.apply=function(){
    const r=origNpcApply?origNpcApply.call(this):0;
    if(S().autoStyle||Object.keys(S().customs).length){
      applyAll();
    }
    return r;
  };
  return true;
}

K.ready(g=>{
  G=g;
  // 1) ASSETS.hooks 등록 + 준비 시 전 캠퍼스 NPC 개성 스타일링 적용
  (function waitA(n){
    const ok=hookAssets();
    hookNPCLooks();
    if(ok&&window.ASSETS&&ASSETS.ready){
      setTimeout(()=>{try{applyAll();}catch(e){console.warn("NpcArt applyAll",e);}},450);
      return;
    }
    if(n<240)setTimeout(()=>waitA(n+1),250);
  })(0);

  // 2) 사람 NPC 대화 카드에 2D 일러스트 초상화 & 🎨 스타일 꾸미기 버튼 추가
  const X=K.X();
  if(X&&!X._npcart){
    X._npcart=1;
    const bs=X.storyTalk;
    X.storyTalk=t=>{
      const r=bs?bs(t):undefined;
      try{
        if(!t||t.fixed)return r;
        injectTalkPortrait(t);
        K.act(`🎨 ${L("{s} 아트 꾸미기","Style {s}'s Artwork",t.name)}`,()=>{G.closeCard();openStudio(t);});
      }catch(_){}
      return r;
    };
  }

  // 3) 교내 고양이 대화 카드에도 2D 고양이 초상화 & 꾸미기/빙의 버튼 추가
  if(typeof G.openTalk==="function"&&!G._npcartTalk){
    G._npcartTalk=1;
    origOpenTalk=G.openTalk;
    G.openTalk=function(t){
      const r=origOpenTalk.apply(this,arguments);
      try{
        if(t&&t.isCat){
          injectTalkPortrait(t);
          K.act(`🎨 ${L("{s} 꾸미기","Style {s}",t.name)}`,()=>{G.closeCard();openStudio(t);});
          if(window.NpcPossess&&NpcPossess.possess){
            K.act(`👻 ${L("{s} 몸에 빙의하기","Possess {s}",t.name)}`,()=>{G.closeCard();NpcPossess.possess(t);},true);
          }
        }
      }catch(_){}
      return r;
    };
  }

  // 4) 키보드 단축키: Escape 닫기, Shift+C 스튜디오 열기
  addEventListener("keydown",e=>{
    if(e.key==="Escape"&&stEl&&!stEl.hidden){e.stopImmediatePropagation();e.preventDefault();closeStudio(false);return;}
    const tag=(e.target&&e.target.tagName)||"";
    if(/INPUT|TEXTAREA|SELECT/.test(tag))return;
    if(e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==="c"){
      if(window.SnupiLab&&SnupiLab.isOpen&&SnupiLab.isOpen())return;
      e.preventDefault();
      if(stEl&&!stEl.hidden)closeStudio(false);else openStudio();
    }
  },true);

  // 5) FunHub & HUD 진입점
  K.entry("npcart",{
    icon:"🎨",
    label:L("NPC 아트웍 스튜디오","NPC Artwork Studio"),
    sub:L("캠퍼스 NPC와 고양이의 3D 외형, 표정, 2D 일러스트 초상화를 개성 있게 꾸미기 (Shift+C)","Customize 3D looks, expressions & 2D portraits of campus NPCs & cats (Shift+C)"),
    fn:()=>openStudio(),
    badge:()=>`${Object.keys(S().customs).length}`
  });

  API.ready=true;
  console.log("[NPCART] ready");
});
})();
