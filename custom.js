/* 캐릭터 꾸미기 (custom.js) — 옷장을 열어 내 캐릭터의 피부, 머리, 옷, 신발, 모자, 얼굴, 목, 가방, 손에 든 것, 어깨 위 친구, 머리 위 효과, 발자국, 키, 체형을 고른다. 옷장 칸 세 개에 차림을 넣어 둘 수 있다.
, 여는 법: V 키, 또는 게임 메뉴(Tab) 캐릭터 탭의 "👕 꾸미기" 버튼, 또는 Custom.open()
, 처음에: 역할 고르기 카드의 "먼저 캐릭터 꾸미기" 버튼, 그리고 새로 시작해 역할을 고른 직후 옷장이 한 번 저절로 열린다
, 본체는 건드리지 않는다. assets.js의 makePerson(kind,opt)에 값을 넘겨 플레이어 몸만 바꾼다(ASSETS.playerOpt 고리).
, 저장: localStorage "gwanak-custom-v1" (gwanak* 이므로 멀티플레이 서버 저장에 함께 실린다)
, 멀티: Custom.pub()이 짧은 look 객체를 돌려주고 net.js가 서버에 올린다. 다른 사람은 Custom.avatar(look)으로 같은 모습을 본다.
     서버(server/world.js sanitizeLook)는 #rrggbb 색과 짧은 영문 id만 받는다. 항목을 늘릴 때 id는 영문 소문자, 숫자 12자 이내로.
     서버가 받는 칸에 없는 값(손, 친구, 효과, 얼굴 소품 색, 발자국, 칭호 자리)은 서버가 그대로 통과시키는 look.acc(12자) 한 칸에 압축한다:
     "k" + 손색 + 친구색 + 효과색 + 얼굴색 + 발자국 + 칭호 자리(u 위, d 아래). 색은 PAL(기본 12색 + 염료 12색) 번호 한 글자(36진수), 모르면 "_".
, 해금: 일부 항목은 레벨, 도감, 전설 진행으로 열린다(UNLOCK). cosmetics.js가 새 항목 70여 개와 얻는 길(상점, 제작, 칭호, 랭킹, 퀘스트, 희귀 드랍, 계절)을 더한다.
     잠긴 항목을 누르면 미리 보기에서만 입어 볼 수 있다(입어 보기). 시험할 때는 주소에 ?custom=all
, 옷장 화면: 슬롯 칩(몸, 상의, 하의, 신발, 모자, 얼굴, 목, 등, 손, 친구, 효과, 발자국, 세트)을 누르면 그 슬롯의 항목 카드와 염색 색이 나오고,
     미리 보기 카메라가 그 부위로 다가간다(모자, 얼굴은 머리, 신발은 발, 등은 뒤로 돈다).
   외부 API: window.Custom = {S, open, close, toggle, apply, set(k,v), setMeta(k,v), preset(id), random(), reset(), pub(), avatar(look), unlocked(id), OPTS, PRESETS, UNLOCK, EXTRA, PAL, DYES, CHAN, unpack(acc)} */
(function(){
"use strict";
const KEY="gwanak-custom-v1";
const ALL=/[?&]custom=all/.test(location.search);
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const L=(k,e)=>{try{return window.I18N&&I18N.L?I18N.L(k,e):k;}catch(_){return k;}};
const CO=()=>window.Cosmetics||null;

/* ── 고를 수 있는 것들 ── */
const SKIN=["#f5dcc4","#f1d2b3","#e8c09c","#d9a982","#c68e63","#a0704a","#7a5236"];
const HAIRC=["#1d1a18","#3a2a1e","#6b4a2e","#a8763e","#d8b56a","#b9b9b9","#f2f2f2","#8b1e2d","#e9776b","#4a6fd6","#5ec2b0","#7b2cbf"];
const CLOTH=["#ffffff","#e8ecf2","#1c2230","#3d3d46","#24324a","#3b5b8a","#9ad1ff","#2ec4b6","#5a8f4e","#b5e48c","#f2c94c","#ff9f1c","#ff6b6b","#e71d36","#6d1f2a","#ff8fc4","#cdb4db","#6c5ce7","#8c8170","#5c4a3a"];
const BOTC=["#2c2c33","#2f3e55","#3b5b8a","#4d6a9a","#5c5246","#c8b6a6","#3d3a33","#6d1f2a","#e8ecf2","#4a4e3c"];
const SHOEC=["#f5f5f5","#222222","#5b4636","#e71d36","#3b5b8a","#f2c94c"];
const ACCC=["#7a1f2a","#1f2a44","#222222","#f2f2f2","#2e5e4e","#3b4a6b","#e9776b","#f0b33a","#5ec2b0","#7b2cbf","#d9c7a0","#ff8fc4"];
/* 염료(cosmetics.js 상점, 희귀 드랍): 한 번 쓰면 그 색이 모든 염색 칸에 영구로 열린다 */
const DYES=[["gold","#d4af37",L("금빛","Gold")],["silver","#c0c7cf",L("은빛","Silver")],["neon","#39ff88",L("형광 연두","Neon green")],["hotpink","#ff3d9a",L("진분홍","Hot pink")],
  ["sky","#7cc8ff",L("하늘","Sky blue")],["lilac","#b9a3ff",L("연보라","Lilac")],["mint","#9cf0d0",L("민트","Mint")],["coral","#ff7f6b",L("산호","Coral")],
  ["ivory","#f6f0dc",L("상아","Ivory")],["char","#3a3d42",L("숯","Charcoal")],["maple","#e8641c",L("단풍","Maple")],["jaha","#178f8a",L("자하연 청록","Jahayeon teal")]];
const PAL=ACCC.concat(DYES.map(d=>d[1]));
/* 단과대별 학과 점퍼 색(몸판, 소매) */
const DEPTC=[[L("인문대","Humanities"),"#6d1f2a","#f2f2f2"],[L("사회대","Social Sciences"),"#1f2a44","#f2c94c"],[L("자연대","Natural Sciences"),"#2e5e4e","#f2f2f2"],[L("공대","Engineering"),"#24324a","#e9776b"],
  [L("경영대","Business"),"#3b4a6b","#d9c7a0"],[L("농생대","Agriculture"),"#4a6b2e","#f2f2f2"],[L("미대","Fine Arts"),"#222222","#ff8fc4"],[L("음대","Music"),"#5a2e6b","#f0b33a"],
  [L("사범대","Education"),"#1e5a8b","#f2f2f2"],[L("생활대","Human Ecology"),"#8b4a1e","#f6f0dc"],[L("수의대","Veterinary"),"#2e6b6b","#f2f2f2"],[L("약대","Pharmacy"),"#6b2e2e","#9cf0d0"],
  [L("의대","Medicine"),"#16161c","#c0c7cf"],[L("간호대","Nursing"),"#e8ecf2","#3b5b8a"],[L("자유전공","Liberal Studies"),"#7b2cbf","#f2f2f2"],[L("대학원","Graduate School"),"#3d3d46","#d4af37"]];
const OPTS={
  hs:[["short","짧은 머리"],["messy","부스스"],["bob","단발"],["long","긴 머리"],["pony","묶은 머리"],["bun","똥머리"],["bald","민머리"]],
  fit:[["tee","티셔츠"],["hood","후드티"],["varsity","과잠"],["check","체크 셔츠"],["padding","롱패딩"],["track","트레이닝복"],["blazer","재킷과 넥타이"],["labcoat","실험복"],["vest","조끼"],["apron","앞치마"],["hikervest","등산 조끼"],["raincoat","우비"],["jersey","야구 유니폼"],["hanbok","개량 한복"]],
  bt:[["pants","긴 바지"],["shorts","반바지"],["jogger","줄무늬 바지"],["skirt","치마"],["longskirt","긴 치마"]],
  foot:[["shoes","운동화"],["boots","부츠"],["slipper","삼선 슬리퍼"]],
  hat:[["none","없음"],["cap","야구 모자"],["beanie","비니"],["bucket","벙거지"],["beret","베레모"],["sunhat","챙 모자"],["straw","밀짚모자"],["hikerhat","등산 모자"],["headphone","헤드폰"],["ribbon","리본"],["flower","꽃 한 송이"],["leaf","머리 위 나뭇잎"],["helmet","헬멧"],["hardhat","안전모"],["chefcap","조리모"],["bunny","토끼 귀"],["catears","고양이 귀"],["santa","산타 모자"],["gradcap","학사모"],["crown","왕관"]],
  face:[["none","없음"],["glasses","안경"],["roundglass","동그란 안경"],["sunglass","선글라스"],["mask","마스크"],["blush","볼 터치"],["smile","웃는 입"],["beard","수염"],["eyepatch","안대"]],
  neck:[["none","없음"],["scarf","목도리"],["necktie","넥타이"],["bowtie","나비넥타이"],["lanyard","출입증"],["camera","카메라"],["whistle","호루라기"],["medal","메달"]],
  back:[["none","없음"],["backpack","책가방"],["bag","크로스백"],["ecobag","에코백"],["bigpack","등산 배낭"],["tube","화구통"],["basket","대파 장바구니"],["guitar","기타"],["cello","첼로 가방"],["cape","망토"],["rocketpack","모형 로켓"],["wings","날개"]],
  hand:[["none","빈손"],["coffee","커피"],["tumbler","텀블러"],["book","전공책"],["folder","서류철"],["laptop","노트북"],["shopbag","쇼핑백"],["umbrella","우산"],["balloon","풍선"],["icecream","아이스크림"],["fishbread","붕어빵"],["ramen","컵라면"],["flowerpot","연구실 화분"],["handcam","캠코더"],["lightstick","응원봉"],["flag","깃발"],["poles","등산 스틱"],["bat","야구 방망이"],["megaphone","확성기"],["bouquet","꽃다발"]],
  pet:[["none","없음"],["petpigeon","비둘기"],["petsquirrel","청설모"],["petduck","자하연 오리"],["petcat","고양이"],["petrobot","배달 로봇"],["petcarp","잉어 Mk.II"],["pethaetae","꼬마 해태"]],
  fx:[["none","없음"],["fxnote","음표"],["fxheart","하트"],["fxstar","별"],["fxzzz","쿨쿨"],["fxq","물음표"],["fxbook","책 탑"],["fxfire","불기운"],["halo","천사 고리"]],
  trail:[["none","없음"]]
};
const CATS=Object.keys(OPTS);
/* 값 → makePerson의 extra 이름 (다른 것만 적는다). cosmetics.js가 더한다(예: 체크 치마 → 치마 + 체크 무늬) */
const EXTRA={short:[],tee:[],none:[],pants:[],shoes:[],blazer:["blazer","tie"],hikervest:["vest2"]};
const exOf=v=>v in EXTRA?EXTRA[v]:[v];
/* 슬롯 → 염색 칸 */
const CHAN={hat:"hatc",face:"facec",neck:"accc",back:"packc",hand:"handc",pet:"petc",fx:"fxc",fit:"top",bt:"bot",foot:"shoe"};

/* ── 해금 조건 ── */
const lv=()=>{try{return (window.__rpg&&__rpg.lv)||1;}catch(e){return 1;}};
const roleNow=()=>{try{return window.__rpg&&__rpg.role;}catch(e){return null;}};
const legend=id=>{try{return !!(window.Legends&&Legends.S.done[id]);}catch(e){return false;}};
const cats=()=>{try{return window.__g.P.dexC.size;}catch(e){return 0;}};
const done=()=>{try{return Object.keys(Legends.S.done).length;}catch(e){return 0;}};
const stamps=()=>{try{const t=window.Tour.S;return (t.stamps&&(t.stamps.size||Object.keys(t.stamps).length))||0;}catch(e){return 0;}};
const dexF=()=>{try{return window.__g.P.dexF.size;}catch(e){return 0;}};
const snupi=()=>{try{return Object.keys(JSON.parse(localStorage.getItem("gwanak-snupi-v1")||"{}").found||{}).length;}catch(e){return 0;}};
const month=()=>new Date().getMonth()+1;
const UNLOCK={
  gradcap:["레벨 10이 되면 열려요",()=>lv()>=10],
  bouquet:["레벨 15가 되면 열려요",()=>lv()>=15],
  wings:["레벨 20이 되면 열려요",()=>lv()>=20],
  halo:["레벨 20이 되면 열려요",()=>lv()>=20],
  crown:["전설을 10개 풀면 열려요",()=>done()>=10],
  cape:["전설을 5개 풀면 열려요",()=>done()>=5],
  fxfire:["전설 '불의 산, 관악'을 풀면 열려요",()=>legend("fire")],
  pethaetae:["전설 '불의 산, 관악'을 풀면 열려요",()=>legend("fire")],
  petcarp:["전설 '자하연 잉어 Mk.II'를 풀면 열려요",()=>legend("carp")],
  petduck:["자하연에서 선배 오리를 만나거나 레벨 3이 되면 열려요",()=>lv()>=3||(()=>{try{return Object.keys(Legends.S.seen).some(k=>k.indexOf("ap_duck")===0);}catch(e){return false;}})()],
  petcat:["고양이 도감을 3마리 채우면 열려요",()=>cats()>=3||roleNow()==="cat"],
  catears:["고양이 도감을 1마리 채우면 열려요",()=>cats()>=1||roleNow()==="cat"],
  petrobot:["138동에서 숨은 것을 하나 찾으면 열려요",()=>snupi()>=1],
  guitar:["전설 '물려받은 악기'를 풀면 열려요",()=>legend("sandpebble")],
  bat:["전설 '두 번째 승리'를 풀면 열려요",()=>legend("baseball2")],
  jersey:["전설 '두 번째 승리'를 풀면 열려요",()=>legend("baseball2")],
  rocketpack:["전설 '로켓 오배송 사건'을 풀면 열려요",()=>legend("rocketmix")],
  megaphone:["전설 '잃어버린 동아리 연감'을 풀면 열려요",()=>legend("clubyearbook")],
  medal:["여행 스탬프를 10개 모으면 열려요",()=>stamps()>=10],
  labcoat:["대학원생, 교수이거나 레벨 5가 되면 열려요",()=>lv()>=5||/grad|prof/.test(roleNow()||"")],
  flowerpot:["대학원생이거나 전설 '7대째 내려오는 연구실 화분'을 풀면 열려요",()=>roleNow()==="grad"||legend("labplant")],
  poles:["등산객이거나 레벨 3이 되면 열려요",()=>lv()>=3||roleNow()==="hiker"],
  hardhat:["교직원이거나 레벨 6이 되면 열려요",()=>lv()>=6||roleNow()==="staff"],
  helmet:["셔틀 기사이거나 레벨 4가 되면 열려요",()=>lv()>=4||roleNow()==="driver"],
  whistle:["교직원, 셔틀 기사이거나 레벨 5가 되면 열려요",()=>lv()>=5||/staff|driver/.test(roleNow()||"")],
  chefcap:["학식을 한 번 먹거나 레벨 4가 되면 열려요",()=>lv()>=4||dexF()>=1],
  ramen:["학식을 3가지 먹어 보면 열려요",()=>dexF()>=3],
  santa:["12월에만 열려요",()=>month()===12],
  fishbread:["11월부터 2월까지만 열려요",()=>month()>=11||month()<=2],
  icecream:["6월부터 8월까지만 열려요",()=>month()>=6&&month()<=8]
};
const unlocked=id=>ALL||Custom.unlockAll||!UNLOCK[id]||!!UNLOCK[id][1]();
const dyeOk=c=>{if(ALL||Custom.unlockAll)return true;const d=DYES.find(x=>x[1]===String(c||"").toLowerCase());if(!d)return true;try{return !!(CO()&&CO().dyeOk(d[0]));}catch(e){return false;}};

/* ── 프리셋 ── */
const PRESETS=[
  {id:"fresh",n:"과잠 새내기",d:"입학 첫 주",v:{hs:"short",fit:"varsity",top:"#24324a",bot:"#3b5b8a",shoe:"#f5f5f5",hat:"none",face:"none",back:"backpack",hand:"none",packc:"#222222"}},
  {id:"exam",n:"시험기간",d:"후드, 마스크, 텀블러",v:{hs:"messy",fit:"hood",top:"#3d3d46",bot:"#2c2c33",shoe:"#222222",hat:"headphone",face:"mask",back:"backpack",hand:"tumbler",accc:"#5ec2b0",packc:"#3b4a6b"}},
  {id:"lab",n:"실험복 차림",d:"실험복과 커피",v:{hs:"messy",fit:"labcoat",top:"#6c5ce7",bot:"#2c2c33",shoe:"#5b4636",hat:"none",face:"glasses",back:"none",hand:"coffee"}},
  {id:"prof",n:"정년 보장",d:"재킷, 넥타이, 전공책",v:{hs:"short",hair:"#b9b9b9",fit:"blazer",top:"#1c2230",bot:"#2c2c33",shoe:"#222222",hat:"none",face:"glasses",back:"none",hand:"book"}},
  {id:"hiker",n:"주말 등산객",d:"원색일수록 고수",v:{hs:"short",fit:"hikervest",top:"#e71d36",bot:"#3d3a33",shoe:"#5b4636",hat:"hikerhat",hatc:"#d9c7a0",face:"sunglass",back:"bigpack",packc:"#2e5e4e",hand:"poles"}},
  {id:"busk",n:"버들골 버스킹",d:"비니와 기타",v:{hs:"long",fit:"tee",top:"#f2c94c",bot:"#2f3e55",shoe:"#f5f5f5",hat:"beanie",hatc:"#7a1f2a",face:"none",back:"guitar",hand:"none"}},
  {id:"grad",n:"학위수여식",d:"학사모와 꽃다발",v:{hs:"bob",fit:"blazer",top:"#1c2230",bot:"#2c2c33",shoe:"#222222",hat:"gradcap",face:"none",back:"none",hand:"bouquet"}},
  {id:"eng",n:"공대 오르막",d:"체크 셔츠와 슬리퍼",v:{hs:"messy",fit:"check",top:"#e71d36",bt:"shorts",bot:"#2c2c33",foot:"slipper",shoe:"#222222",face:"glasses",neck:"lanyard",back:"backpack",packc:"#222222",hand:"laptop"}},
  {id:"winter",n:"관악의 겨울",d:"롱패딩, 목도리, 붕어빵",v:{hs:"bob",fit:"padding",top:"#1c2230",bot:"#2c2c33",foot:"boots",shoe:"#222222",hat:"beanie",hatc:"#f2f2f2",neck:"scarf",accc:"#e9776b",hand:"fishbread"}},
  {id:"art",n:"미대 야작",d:"베레모와 화구통",v:{hs:"long",fit:"apron",top:"#ffffff",bt:"longskirt",bot:"#5c5246",hat:"beret",hatc:"#7a1f2a",face:"roundglass",back:"tube",hand:"coffee"}},
  {id:"fest",n:"축제 응원단",d:"응원봉과 음표",v:{hs:"pony",fit:"tee",top:"#f2c94c",bt:"skirt",bot:"#2f3e55",hat:"ribbon",accc:"#5ec2b0",face:"blush",hand:"lightstick",fx:"fxnote"}},
  {id:"rain",n:"장마철",d:"우비, 부츠, 우산",v:{hs:"short",fit:"raincoat",top:"#f2c94c",accc:"#f0b33a",bot:"#2f3e55",foot:"boots",shoe:"#e71d36",hand:"umbrella"}},
  {id:"ball",n:"두 번째 승리",d:"유니폼과 방망이",v:{hs:"short",fit:"jersey",top:"#24324a",bt:"jogger",bot:"#e8ecf2",hat:"cap",hatc:"#1f2a44",hand:"bat"}},
  {id:"cat",n:"자하연 집사",d:"고양이 귀와 에코백",v:{hs:"pony",fit:"hood",top:"#ff8fc4",bot:"#c8b6a6",shoe:"#f5f5f5",hat:"catears",hatc:"#222222",face:"none",back:"ecobag",hand:"none",pet:"petcat"}}
];

/* ── 상태 ── */
const S0=()=>({v:1,on:false,skin:SKIN[1],hair:HAIRC[0],hs:"short",fit:"tee",top:"#9ad1ff",bot:"#3b5b8a",shoe:"#f5f5f5",bt:"pants",foot:"shoes",hat:"none",hatc:"#7a1f2a",face:"none",neck:"none",back:"none",packc:"#3b4a6b",hand:"none",pet:"none",fx:"none",trail:"none",accc:"#e9776b",
  handc:"#e9776b",petc:"#f0b33a",fxc:"#f0b33a",facec:"#222222",h:1,w:1,slots:[null,null,null],first:true,asked:false,tpos:"u",umb:true,jbald:true});
let S=S0();
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
const valid=(k,v)=>OPTS[k]?OPTS[k].some(o=>o[0]===v):true;
const COLS=["skin","hair","top","bot","shoe","hatc","packc","accc","handc","petc","fxc","facec"];
const DYEABLE=["hatc","packc","accc","handc","petc","fxc","facec"];
const hex=v=>typeof v==="string"&&/^#[0-9a-fA-F]{6}$/.test(v);

/* ── 비 오면 우산 (손이 비어 있을 때, 내 몸만) ── */
let RAIN=false;
addEventListener("gwanak:weather",e=>{const r=!!(e.detail&&e.detail.rain);if(r!==RAIN){RAIN=r;if(S.on&&S.umb!==false&&S.hand==="none")apply();}});
const lowGfx=()=>{try{return !!(window.GFX&&GFX.tier==="low");}catch(e){return false;}};

/* ── 직업 복장 (사용자 "스님이나 목사 복장 에셋을 만들어줘. 직업이면 고정하게 해줘야지") ──
   신분이 스님, 목사면 상의, 하의, 신발(과 그 색)을 직업 복장으로 고정한다(스님은 삭발 머리도, 옷장의 '삭발' 끄면 머리는 풀림).
   모자, 얼굴, 목, 등, 손, 친구, 효과, 발자국 같은 작은 꾸미기는 그대로 고를 수 있다. 손이 비면 직업 소품(스님 단주, 목사 작은 책)을 든다.
   직업 단계 2부터는 가사(스님), 영대(목사)를 더한다. 직업을 바꾸면 내가 골라 둔 원래 차림으로 돌아간다(S 값은 건드리지 않는다).
   남에게는 pub()이 복장 id를 그대로 보내 같은 모습으로 보인다(서버가 받는 fit, bt, foot, hs, hand 칸). 메시는 cosmetics.js(monkrobe 등). */
const UNI={monk:{fit:["monkrobe","monkrobe2"],bt:"monkpants",foot:"gomusin",top:"#8c877a",bot:"#8c877a",shoe:"#f4f2ea",bald:true,hand:"beadhand"},
  pastor:{fit:["clerical","clerical2"],bt:"pants",foot:"loafer",top:"#1c1d22",bot:"#23252c",shoe:"#222222",hand:"book"}};
const UNI_TIP=L("직업 복장 (직업을 바꾸면 풀려요)","Job uniform (unlocks when you change jobs)");
function uniform(){let r=null,st=0;try{if(!(window.__rpg&&__rpg.started))return null;r=__rpg.role;}catch(e){return null;}const u=UNI[r];if(!u)return null;
  try{st=+(window.JobsExt&&JobsExt.stageOf(r))||0;}catch(e){}
  const o={role:r,fit:u.fit[st>=2?1:0],bt:u.bt,foot:u.foot,top:u.top,bot:u.bot,shoe:u.shoe,hand:u.hand};if(u.bald&&S.jbald!==false)o.hs="bald";
  o.keys=["fit","bt","foot","top","bot","shoe"].concat(o.hs?["hs","hair"]:[]);return o;}
const uniLocked=k=>{const u=uniform();return !!u&&u.keys.includes(k);};
const withUni=(s,u)=>{if(!u)return s;const o=Object.assign({},s);for(const k of ["fit","bt","foot","top","bot","shoe"])o[k]=u[k];if(u.hs)o.hs=u.hs;return o;};
/* 상태 → makePerson 옵션. 잠긴 항목은 입지 않은 것으로 친다(남의 look에는 적용하지 않음). tryOn={k,v}은 미리 보기에서만 입어 보기 */
function toOpt(s,mine,tryOn){
  const u=mine?uniform():null;if(u){s=withUni(s,u);if(tryOn&&u.keys.includes(tryOn.k))tryOn=null;}
  const g=k=>{if(tryOn&&tryOn.k===k)return tryOn.v;const v=valid(k,s[k])?s[k]:OPTS[k][0][0];return mine&&!(u&&u.keys.includes(k))&&!unlocked(v)?OPTS[k][0][0]:v;};
  const extra=[].concat(...CATS.filter(k=>k!=="trail").map(k=>exOf(g(k))));
  if(u&&u.hand&&g("hand")==="none")extra.push(u.hand);
  if(mine&&!tryOn&&RAIN&&s.umb!==false&&g("hand")==="none")extra.push("umbrella");
  const o={extra};for(const k of COLS)if(hex(s[k]))o[k]=s[k];
  if(mine)for(const k of DYEABLE)if(o[k]&&!dyeOk(o[k]))delete o[k];
  if(!mine&&lowGfx())o.lite=true;
  o.h=Math.max(0.85,Math.min(1.15,+s.h||1));o.w=Math.max(0.85,Math.min(1.2,+s.w||1));return o;}

/* ── look.acc 압축 ── */
const B36="0123456789abcdefghijklmnopqrstuvwxyz";
const ci=c=>{const i=PAL.indexOf(String(c||"").toLowerCase());return i>=0&&i<36&&dyeOk(PAL[i])?B36[i]:"_";};
const cu=ch=>{const i=B36.indexOf(ch);return i>=0&&PAL[i]?PAL[i]:null;};
function pack(){const ti=OPTS.trail.findIndex(o=>o[0]===S.trail);
  return "k"+ci(S.handc)+ci(S.petc)+ci(S.fxc)+ci(S.facec)+(S.on&&ti>0&&ti<36&&unlocked(S.trail)?B36[ti]:"0")+(S.tpos==="d"?"d":"u");}
function unpack(acc){const o={};if(typeof acc!=="string"||acc[0]!=="k")return o;
  ["handc","petc","fxc","facec"].forEach((k,i)=>{const c=cu(acc[1+i]);if(c)o[k]=c;});
  const t=B36.indexOf(acc[5]);if(t>0&&OPTS.trail[t])o.trail=OPTS.trail[t][0];o.tpos=acc[6]==="d"?"d":"u";return o;}

/* ── 게임에 입히기 ── */
const A=()=>window.ASSETS;
function apply(){const a=A();if(!a||!a.setPlayerLook||!window.__g)return false;try{a.setPlayerLook(a.stats.player||"fresh");return true;}catch(e){return false;}}
function hook(){const a=A();if(!a)return false;a.playerOpt=()=>S.on||uniform()?toOpt(S,true):null;return true;}
function pub(){const u=uniform();if(!S.on&&!u)return S.tpos==="d"?{acc:pack()}:null;const o={kind:"c"};const s=withUni(S,u);for(const k of COLS.concat(CATS))o[k]=s[k];
  for(const k of CATS)if(!(u&&u.keys.includes(k))&&!unlocked(o[k]))o[k]=OPTS[k][0][0];if(u&&u.hand&&o.hand==="none")o.hand=u.hand;
  for(const k of ["hatc","packc","accc"])if(!dyeOk(o[k]))o[k]="#7a1f2a";
  delete o.trail;for(const k of ["handc","petc","fxc","facec"])delete o[k];o.acc=pack();
  o.h=Math.round(S.h*100)/100;o.w=Math.round(S.w*100)/100;o.body=o.top;return o;}
function avatar(look){const a=A();if(!a||!a.makePerson||!look||look.kind!=="c")return null;
  const s=Object.assign(S0(),look,unpack(look.acc));s.hat=typeof look.hat==="string"&&valid("hat",look.hat)?look.hat:"none";
  const m=a.makePerson("fresh",toOpt(s,false));if(m&&s.trail&&s.trail!=="none")m.userData.trail=s.trail;return m;}

/* ── 바꾸기 ── */
let dirty=false,tryOn=null,changes=0;
function changed(){S.on=true;dirty=true;tryOn=null;save();apply();drawPreview();render();}
const META=new Set(["tpos","umb","jbald"]);
function setMeta(k,v){if(!META.has(k))return;if(k==="tpos")v=v==="d"?"d":"u";if(k==="umb"||k==="jbald")v=!!v;S[k]=v;save();if(k==="umb"||k==="jbald"){apply();drawPreview();}try{window.__net&&__net.saveNow&&__net.saveNow();}catch(e){}try{window.Titles&&Titles.retag&&Titles.retag();}catch(e){}render();}
function set(k,v){if(!(k in S0()))return;if(META.has(k))return setMeta(k,v);if(uniLocked(k)){note="🔒 "+UNI_TIP;render();return;}if(OPTS[k]&&(!valid(k,v)||!unlocked(v)))return;if(COLS.includes(k)&&(!hex(v)||!dyeOk(v)))return;
  if(k==="h")v=Math.max(0.85,Math.min(1.15,+v||1));if(k==="w")v=Math.max(0.85,Math.min(1.2,+v||1));if(k==="slots"||k==="v"||k==="on"||k==="first"||k==="asked")return;S[k]=v;changes++;changed();}
function preset(id){const p=PRESETS.find(x=>x.id===id);if(!p)return;for(const k of CATS)S[k]=OPTS[k][0][0];S.shoe="#f5f5f5";Object.assign(S,p.v);changes++;changed();}
function dept(i){const d=DEPTC[i];if(!d)return;S.top=d[1];S.accc=d[2];const dj=OPTS.fit.some(o=>o[0]==="deptjk")&&unlocked("deptjk");if(S.fit!=="varsity"&&S.fit!=="deptjk")S.fit=dj?"deptjk":"varsity";
  note=L("{s} 학과 점퍼 색을 입었어요.","Wearing the {s} department jacket colors.").replace("{s}",d[0]);changes++;changed();}
/* 옷장 칸: 지금 차림을 세 벌까지 넣어 두고 꺼내 입는다 */
const snap=()=>{const o={};for(const k of COLS.concat(CATS,["h","w"]))o[k]=S[k];return o;};
function keep(i){if(i<0||i>2)return;S.slots[i]=snap();save();note=`옷장 ${i+1}번 칸에 넣었어요.`;render();}
function wear(i){const o=S.slots[i];if(!o){note=`옷장 ${i+1}번 칸은 비어 있어요.`;render();return;}for(const k of Object.keys(o))if(k in S0()&&k!=="slots")S[k]=o[k];note=`옷장 ${i+1}번 칸의 옷을 입었어요.`;changes++;changed();}
const count=open=>CATS.reduce((n,k)=>n+OPTS[k].filter(o=>o[0]!=="none"&&(!open||unlocked(o[0]))).length,0);
const pk=a=>a[Math.floor(Math.random()*a.length)];
function random(){S.skin=pk(SKIN);S.hair=pk(HAIRC);S.top=pk(CLOTH);S.bot=pk(BOTC);S.shoe=pk(SHOEC);S.hatc=pk(ACCC);S.packc=pk(ACCC);S.accc=pk(ACCC);S.handc=pk(ACCC);S.petc=pk(ACCC);S.fxc=pk(ACCC);
  for(const k of Object.keys(OPTS))S[k]=pk(OPTS[k].filter(o=>unlocked(o[0])))[0];S.h=Math.round((0.9+Math.random()*0.2)*100)/100;S.w=Math.round((0.92+Math.random()*0.2)*100)/100;Custom.randoms++;changes++;changed();}
function reset(){const f=S.first,sl=S.slots,ak=S.asked,tp=S.tpos,um=S.umb,jb=S.jbald;S=S0();S.first=f;S.slots=sl;S.asked=ak;S.tpos=tp;S.umb=um;S.jbald=jb;S.on=false;dirty=true;tryOn=null;save();apply();drawPreview();render();}

/* ── 화면 ── */
const css=`#cz{position:fixed;right:12px;top:12px;bottom:12px;width:min(430px,calc(100vw - 24px));z-index:60;display:flex;flex-direction:column;background:#1b2733f7;border:1px solid var(--line,#3a4b5c);border-radius:12px;color:var(--ink,#f3ecd9);box-shadow:0 10px 40px #0008;overflow:hidden}
#cz[hidden]{display:none}
#cz header{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line,#3a4b5c)}
#cz header b{font-size:16px;flex:1}
#cz-prev{height:230px;flex:none;background:radial-gradient(ellipse at 50% 70%,#34495c,#1b2733 70%);position:relative;cursor:grab;touch-action:none}
#cz-prev canvas{width:100%;height:100%;display:block}
#cz-prev small{position:absolute;left:10px;bottom:6px;color:var(--muted,#a7b3bd);font-size:11px;pointer-events:none}
#cz-zoom{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:4px}
#cz-zoom button{padding:3px 7px;font-size:11px}
#cz-try{position:absolute;left:8px;top:8px;right:70px;display:none;align-items:center;gap:6px;font-size:11.5px;background:#0009;border:1px solid #f0b33a88;border-radius:8px;padding:4px 8px}
#cz-try.on{display:flex}#cz-try span{flex:1}
#cz-slots{display:flex;gap:4px;padding:8px 10px 6px;overflow-x:auto;flex:none;scrollbar-width:thin}
#cz-slots button{flex:none;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:54px;padding:4px 6px;font-size:11px;line-height:1.2}
#cz-slots button i{font-style:normal;font-size:17px}
#cz-slots button small{color:var(--muted,#a7b3bd);font-size:9.5px;max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cz-slots button.on{border-color:var(--amber,#f0b33a);background:#f0b33a22}
#cz-body{flex:1;overflow:auto;padding:8px 12px}
#cz-body h4{margin:10px 0 6px;font-size:12px;color:var(--muted,#a7b3bd);font-weight:500;display:flex;align-items:center;gap:6px}
#cz-body h4:first-child{margin-top:0}
#cz-body h4 label{margin-left:auto;font-size:11px;display:flex;gap:4px;align-items:center}
.cz-sw{display:flex;flex-wrap:wrap;gap:6px}
.cz-sw button{width:26px;height:26px;padding:0;border-radius:50%;border:2px solid #0005;position:relative}
.cz-sw button.on{border-color:var(--amber,#f0b33a);box-shadow:0 0 0 2px var(--amber,#f0b33a)}
.cz-sw button.lock{opacity:.45}.cz-sw button.lock::after{content:"🔒";position:absolute;font-size:10px;right:-4px;bottom:-4px}
.cz-sw button.dye{border-color:#fff8;border-style:dashed}
.cz-ch{display:flex;flex-wrap:wrap;gap:6px}
.cz-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px}
.cz-grid button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:7px 4px 6px;text-align:center;font-size:11.5px;line-height:1.25;border-left:3px solid var(--rc,#5a6a7a);position:relative;min-height:62px}
.cz-grid button i{font-style:normal;font-size:20px}
.cz-grid button.on{border-color:var(--amber,#f0b33a);border-left-color:var(--amber,#f0b33a);background:#f0b33a22}
.cz-grid button.lock{opacity:.6}.cz-grid button.lock i{filter:grayscale(1)}
.cz-grid button.lock::after{content:"🔒";position:absolute;right:4px;top:3px;font-size:10px}
.cz-grid button.try{outline:2px dashed #f0b33a;opacity:1}
.cz-grid button em{font-style:normal;font-size:9.5px;color:var(--muted,#a7b3bd)}
.cz-ch button.lock{opacity:.55}
#cz-slots .cz-ulock{position:absolute;margin-left:30px;margin-top:-4px;font-size:10px;font-style:normal}#cz-slots button{position:relative}
.cz-uni{background:#f0b33a1a;border:1px solid #f0b33a55;border-radius:8px;padding:6px 8px}
.cz-pre{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.cz-pre button{text-align:left;padding:8px}.cz-pre small{display:block;color:var(--muted,#a7b3bd);font-size:11px}
.cz-set{display:grid;grid-template-columns:1fr auto auto;gap:6px;align-items:center;margin-bottom:6px;background:#0002;border-radius:8px;padding:6px 8px}
.cz-set span{font-size:12px}.cz-set small{display:block;color:var(--muted,#a7b3bd);font-size:10.5px}
.cz-dept{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.cz-dept button{font-size:10.5px;padding:4px 2px;display:flex;align-items:center;gap:3px;justify-content:center}
.cz-dept button b{width:9px;height:14px;border-radius:2px;display:inline-block;border:1px solid #0006}
#cz footer{display:flex;gap:6px;padding:10px 12px;border-top:1px solid var(--line,#3a4b5c)}
#cz footer button{flex:1}
#cz-note{min-height:1.3em;font-size:11.5px;color:var(--amber,#f0b33a);padding:0 12px 6px}
.cz-open{margin-left:auto}
@media (max-width:640px){#cz{left:8px;right:8px;top:auto;bottom:8px;width:auto;height:80vh}#cz-prev{height:160px}.cz-grid{grid-template-columns:repeat(3,1fr)}}`;
let el=null,tab="look",note="",onlyOpen=false;
/* 슬롯 칩: [탭 id, 아이콘, 이름, OPTS 칸(없으면 null)] */
const SLOTS=[["look","🧑",L("몸, 머리","Body, hair"),null],["fit","👕",L("상의","Top"),"fit"],["bt","👖",L("하의","Bottom"),"bt"],["foot","👟",L("신발","Shoes"),"foot"],["hat","🧢",L("모자","Hat"),"hat"],["face","👓",L("얼굴","Face"),"face"],
  ["neck","🧣",L("목","Neck"),"neck"],["back","🎒",L("등","Back"),"back"],["hand","✋",L("손","Hand"),"hand"],["pet","🐤",L("친구","Pal"),"pet"],["fx","✨",L("효과","Effect"),"fx"],["trail","👣",L("발자국","Footprints"),"trail"],["pre","🗂️",L("세트","Sets"),null]];
const OLDTAB={wear:"fit",acc:"hat",item:"hand",pal:"pet"};
/* 카메라: 슬롯마다 다가가는 자리 [보는 높이, 거리, 돌릴 방향(null이면 그대로)] */
const FOCUS={hat:[1.72,2.5,null],face:[1.66,2.0,0],neck:[1.45,2.6,0],foot:[0.35,2.8,null],bt:[0.6,3.4,null],back:[1.2,3.8,Math.PI],trail:[0.3,4.4,null],pet:[1.55,2.8,null],fx:[1.85,3.6,null],hand:[0.95,3.4,null]};
let zoom=null;
const nameOf=(k,v)=>{const o=(OPTS[k]||[]).find(x=>x[0]===v);return o?o[1]:v;};
const info=v=>{try{return (CO()&&CO().info(v))||null;}catch(e){return null;}};
const RARC=["#8a96a3","#6fd36f","#4aa8ff","#c27bff","#ffb340"];
function build(){if(el)return;const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
  el=document.createElement("div");el.id="cz";el.hidden=true;el.setAttribute("role","dialog");el.setAttribute("aria-label","캐릭터 꾸미기");
  el.innerHTML=`<header><b>👕 캐릭터 꾸미기</b><button type="button" data-a="avatar3d" aria-label="${L("3D 아바타 꾸미기","3D Avatar Wardrobe")}">🧑 ${L("3D 아바타","3D Avatar")}</button><button type="button" data-a="titles" aria-label="${L("칭호 고르기","Choose a title")}">🏷️ ${L("칭호","Title")}</button><button type="button" data-a="close" aria-label="닫기">닫기 ✕</button></header>
<div id="cz-prev"><small>끌어서 돌려 보기</small><div id="cz-zoom"><button type="button" data-zoom="all">${L("전신","Full")}</button><button type="button" data-zoom="head">${L("얼굴","Face")}</button><button type="button" data-zoom="back">${L("뒤","Back")}</button></div><div id="cz-try" aria-live="polite"><span></span><button type="button" data-a="untry">${L("되돌리기","Undo")}</button></div></div>
<div id="cz-slots" role="tablist"></div><div id="cz-body"></div><div id="cz-note" aria-live="polite"></div>
<footer><button type="button" data-a="random">🎲 무작위</button><button type="button" data-a="reset">역할 기본 차림</button><button type="button" class="pri" data-a="close">완료</button></footer>`;
  document.body.appendChild(el);
  el.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;const d=b.dataset;
    if(d.a==="close")close();else if(d.a==="random")random();else if(d.a==="reset")reset();
    else if(d.a==="avatar3d"){try{if(window.CampusAvatar){close();CampusAvatar.open();}}catch(e){}}
    else if(d.a==="titles"){try{window.Titles&&Titles.open();}catch(e){}}
    else if(d.a==="untry"){tryOn=null;note="";drawPreview();render();}
    else if(d.zoom){zoom=d.zoom==="all"?null:d.zoom==="head"?FOCUS.face:FOCUS.back;if(PV&&zoom&&zoom[2]!=null)PV.yawT=zoom[2];}
    else if(d.tab){tab=OLDTAB[d.tab]||d.tab;note="";zoom=FOCUS[tab]||null;if(PV&&zoom&&zoom[2]!=null)PV.yawT=zoom[2];render();}
    else if(d.pre)preset(d.pre);else if(d.keep)keep(+d.keep);else if(d.wear)wear(+d.wear);else if(d.dept)dept(+d.dept);
    else if(d.tpos)setMeta("tpos",d.tpos);
    else if(d.k){if(uniLocked(d.k)){note="🔒 "+UNI_TIP;render();return;}if(d.lock){if(OPTS[d.k]){tryOn={k:d.k,v:d.v};note="🔒 "+d.lock+" "+L("(미리 보기에서만 입어 봐요)","(trying it on in the preview only)");drawPreview();render();return;}note="🔒 "+d.lock;render();return;}note="";set(d.k,d.v);}});
  el.addEventListener("change",ev=>{const t=ev.target;if(t.id==="cz-only"){onlyOpen=t.checked;render();}else if(t.id==="cz-umb")setMeta("umb",t.checked);else if(t.id==="cz-jbald")setMeta("jbald",t.checked);});
  el.addEventListener("input",ev=>{if(ev.target.id==="cz-h"||ev.target.id==="cz-w"){const k=ev.target.id==="cz-h"?"h":"w";S[k]=+ev.target.value/100;S.on=true;dirty=true;save();apply();drawPreview();const v=$(k==="h"?"cz-hv":"cz-wv");if(v)v.textContent=ev.target.value+"%";}});
  for(const t of ["keydown","keyup"])el.addEventListener(t,ev=>{if(ev.key!=="Escape")ev.stopPropagation();});
  initPreview();}
/* 색 고르기: 염료 색은 점선 테두리, 아직 없는 염료는 🔒(누르면 얻는 곳 안내) */
const sw=(k,list,dyes)=>{const all=dyes?list.concat(DYES.map(d=>d[1])):list;return `<div class="cz-sw">${all.map(c=>{const d=DYES.find(x=>x[1]===c),ok=!d||dyeOk(c);
  return `<button type="button" data-k="${k}" data-v="${c}" style="background:${c}" class="${String(S[k]).toLowerCase()===c?"on":""}${d?" dye":""}${ok?"":" lock"}"${ok?"":` data-lock="${E(L("염료 '{s}'가 있으면 열려요. 미대 화방, 생활대 원단 가게에서 팔아요","Needs the '{s}' dye, sold at the Fine Arts supply shop and the Human Ecology fabric shop").replace("{s}",d[2]))}"`} title="${E(d?d[2]:c)}" aria-label="${k} ${E(d?d[2]:c)}" aria-pressed="${S[k]===c}"></button>`;}).join("")}</div>`;};
const ch=k=>`<div class="cz-ch">${OPTS[k].map(([v,n])=>{const ok=unlocked(v);return `<button type="button" data-k="${k}" data-v="${v}" class="${S[k]===v?"on":""}${ok?"":" lock"}"${ok?"":` data-lock="${E(UNLOCK[v][0])}"`} aria-pressed="${S[k]===v}">${ok?"":"🔒 "}${E(n)}</button>`;}).join("")}</div>`;
/* 항목 카드: 아이콘, 이름, 등급 색 줄, 잠김이면 얻는 곳 한 줄 */
const grid=k=>{const ic=(SLOTS.find(s=>s[3]===k)||[])[1]||"•";
  return `<div class="cz-grid">${OPTS[k].filter(([v])=>!onlyOpen||unlocked(v)).map(([v,n])=>{const ok=unlocked(v),inf=info(v),r=inf?inf.rar:(UNLOCK[v]?2:0);
    const how=!ok?(inf&&inf.short)||"":"";
    return `<button type="button" data-k="${k}" data-v="${v}" style="--rc:${RARC[r]||RARC[0]}" class="${S[k]===v?"on":""}${ok?"":" lock"}${tryOn&&tryOn.k===k&&tryOn.v===v?" try":""}"${ok?"":` data-lock="${E(UNLOCK[v]?UNLOCK[v][0]:"")}"`} aria-pressed="${S[k]===v}" title="${E(n)}"><i>${v==="none"?"⬜":(inf&&inf.icon)||ic}</i>${E(n)}${how?`<em>${E(how)}</em>`:""}</button>`;}).join("")}</div>`;};
const onlyBox=()=>`<label><input type="checkbox" id="cz-only" ${onlyOpen?"checked":""}> ${L("열린 것만","Unlocked only")}</label>`;
const short=k=>{const v=S[k];if(!v||v==="none")return "";return nameOf(k,v);};
function render(){if(!el||el.hidden)return;
  const U_=uniform(),lk=k=>!!U_&&U_.keys.includes(k),lockTag=`<span class="cz-ulock" title="${E(UNI_TIP)}" aria-label="${E(UNI_TIP)}">🔒</span>`;
  $("cz-slots").innerHTML=SLOTS.map(([id,ic,n,k])=>{const lo=lk(k)||(id==="look"&&lk("hs"));return `<button type="button" role="tab" data-tab="${id}" class="${tab===id?"on":""}" aria-selected="${tab===id}"${lo?` title="${E(UNI_TIP)}"`:""}><i>${ic}</i>${n}${lo?lockTag:""}${k?`<small>${E(short(k))}</small>`:""}</button>`;}).join("");
  const slot=SLOTS.find(s=>s[0]===tab)||SLOTS[0],k=slot[3];let h="";
  const uniBox=k2=>lk(k2)?`<p class="note cz-uni" title="${E(UNI_TIP)}">🔒 ${E(UNI_TIP)}: <b>${E(nameOf(k2,U_[k2]))}</b></p>`:"";
  if(tab==="look")h=`<h4>피부</h4>${sw("skin",SKIN)}${U_&&U_.role==="monk"?`<h4><label style="margin-left:0"><input type="checkbox" id="cz-jbald" ${S.jbald!==false?"checked":""}> ${L("삭발한 스님 머리 (끄면 머리 모양을 고를 수 있어요)","Shaved monk's head (turn off to pick a hairstyle)")}</label></h4>`:""}${lk("hs")?`<p class="note cz-uni" title="${E(UNI_TIP)}">🔒 ${E(UNI_TIP)}</p>`:`<h4>머리 모양</h4>${ch("hs")}<h4>머리 색</h4>${sw("hair",HAIRC)}`}<h4>키 <span id="cz-hv">${Math.round(S.h*100)}%</span></h4><input id="cz-h" type="range" min="85" max="115" value="${Math.round(S.h*100)}" style="width:100%" aria-label="키"><h4>체형 <span id="cz-wv">${Math.round(S.w*100)}%</span></h4><input id="cz-w" type="range" min="85" max="120" value="${Math.round(S.w*100)}" style="width:100%" aria-label="체형">`;
  else if(tab==="pre"){const sum=o=>o?["hat","fit","back","hand","pet"].map(k=>o[k]&&o[k]!=="none"?nameOf(k,o[k]):"").filter(Boolean).slice(0,3).join(", ")||L("기본 차림","Basic outfit"):"비어 있음";
    h=`<h4>${L("내 세트 (세 벌까지)","My sets (up to three)")}</h4>${[0,1,2].map(i=>`<div class="cz-set"><span><b>${i+1}번 칸</b><small>${E(sum(S.slots[i]))}</small></span><button type="button" data-wear="${i}">${L("입기","Wear")}</button><button type="button" data-keep="${i}">${L("지금 차림 저장","Save current")}</button></div>`).join("")}
<h4>추천 차림</h4><div class="cz-pre">${PRESETS.map(p=>{const lock=Object.values(p.v).find(v=>UNLOCK[v]&&!unlocked(v));return `<button type="button" data-pre="${p.id}"><b>${E(p.n)}</b><small>${E(p.d)}${lock?", 일부 🔒":""}</small></button>`;}).join("")}</div>
<h4>${L("칭호 자리","Title position")}</h4><div class="cz-ch"><button type="button" data-tpos="u" class="${S.tpos!=="d"?"on":""}">${L("이름표 위","Above name")}</button><button type="button" data-tpos="d" class="${S.tpos==="d"?"on":""}">${L("이름표 아래","Below name")}</button></div>
<h4>항목 ${count()}가지 가운데 ${count(true)}가지가 열려 있어요.</h4>`;}
  else if(lk(k)){h=`<h4>${E(slot[2])} ${lockTag}</h4>${uniBox(k)}<p class="note">${E(L("모자, 얼굴, 목, 등, 손, 친구, 효과 같은 작은 꾸미기는 그대로 고를 수 있어요.","Small items like hats, face, neck, back, hand, pals and effects are still yours to choose."))}</p>`;}
  else{h=`<h4>${E(slot[2])} ${onlyBox()}</h4>${grid(k)}`;
    const c=CHAN[k];
    if(k==="fit")h+=`<h4>윗옷 색</h4>${sw("top",CLOTH)}<h4>${L("학과 점퍼 (단과대 색)","Department jacket (college colors)")}</h4><div class="cz-dept">${DEPTC.map((d,i)=>`<button type="button" data-dept="${i}"><b style="background:${d[1]}"></b><b style="background:${d[2]}"></b>${E(d[0])}</button>`).join("")}</div><h4>${L("소매, 포인트 색","Sleeve and accent color")}</h4>${sw("accc",ACCC,true)}`;
    else if(k==="bt")h+=`<h4>아래옷 색</h4>${sw("bot",BOTC)}`;
    else if(k==="foot")h+=`<h4>신발 색</h4>${sw("shoe",SHOEC)}<h4>${L("포인트 색 (불빛 운동화 밑창)","Accent color (light-up soles)")}</h4>${sw("accc",ACCC,true)}`;
    else if(k==="hat")h+=`<h4>모자 색</h4>${sw("hatc",ACCC,true)}<h4>${L("포인트 색 (리본, 헤드폰, 머리띠 장식)","Accent color (ribbon, headphones, headband)")}</h4>${sw("accc",ACCC,true)}`;
    else if(k==="neck")h+=`<h4>포인트 색 (목도리, 리본, 헤드폰, 우비)</h4>${sw("accc",ACCC,true)}`;
    else if(k==="trail")h+=`<h4>${L("걸을 때 발밑에 남는 자국이에요. 함께하기에서 가까운 사람에게도 보여요.","Marks left as you walk. Nearby players see them too.")}</h4>`;
    else if(k==="back")h+=`<h4>가방 색</h4>${sw("packc",ACCC,true)}<h4>${L("포인트 색 (망토, 날개 무늬)","Accent color (cape, wing pattern)")}</h4>${sw("accc",ACCC,true)}`;
    else if(c)h+=`<h4>${L("염색","Dye")}</h4>${sw(c,ACCC,true)}`;
    if(k==="hand")h+=`<h4>포인트 색 (우산, 풍선, 깃발, 텀블러, 망토)</h4>${sw("accc",ACCC,true)}<h4><label style="margin-left:0"><input type="checkbox" id="cz-umb" ${S.umb!==false?"checked":""}> ${L("빈손일 때 비가 오면 우산을 저절로 펴기","Open an umbrella automatically in the rain when your hands are empty")}</label></h4>`;
    if(k==="pet"||k==="fx")h+=`<h4>친구와 효과는 레벨, 도감, 전설을 진행하면 더 열려요. 🔒를 눌러 보면 조건이 보입니다.</h4>`;}
  const sc=$("cz-body").scrollTop;$("cz-body").innerHTML=h;$("cz-body").scrollTop=sc;$("cz-note").textContent=note;
  const tr=$("cz-try");if(tr){tr.classList.toggle("on",!!tryOn);if(tryOn)tr.querySelector("span").textContent=L("입어 보는 중: ","Trying on: ")+nameOf(tryOn.k,tryOn.v);}}

/* ── 미리 보기 (작은 별도 렌더러) ── */
let PV=null;
function initPreview(){try{const T=window.THREE,box=$("cz-prev");const r=new T.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
    const sc=new T.Scene();sc.add(new T.HemisphereLight(0xffffff,0x556070,1.5));const d=new T.DirectionalLight(0xffffff,1.6);d.position.set(2,4,3);sc.add(d);
    const cam=new T.PerspectiveCamera(28,1,0.1,50);cam.position.set(0,1.3,5.6);cam.lookAt(0,1.0,0);
    const pivot=new T.Group();sc.add(pivot);const floor=new T.Mesh(new T.CircleGeometry(0.9,32),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.22}));floor.rotation.x=-Math.PI/2;floor.position.y=0.01;sc.add(floor);
    box.insertBefore(r.domElement,box.firstChild);PV={r,sc,cam,pivot,model:null,yaw:0.5,yawT:null,drag:false,lx:0,raf:0,cy:1.0,cd:5.6};
    box.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;PV.drag=true;PV.yawT=null;PV.lx=e.clientX;try{box.setPointerCapture(e.pointerId);}catch(_){}});
    box.addEventListener("pointermove",e=>{if(!PV.drag)return;PV.yaw+=(e.clientX-PV.lx)*0.012;PV.lx=e.clientX;});
    for(const t of ["pointerup","pointercancel"])box.addEventListener(t,()=>{PV.drag=false;});
  }catch(e){PV=null;}}
function drawPreview(){if(!PV||!el||el.hidden)return;const a=A();if(!a||!a.makePerson)return;
  if(PV.model){PV.pivot.remove(PV.model);try{a.forget&&a.forget(PV.model);}catch(e){}PV.model.traverse(o=>{if(o.isMesh)o.geometry.dispose();});}
  const kind=(a.stats&&a.stats.player)||"fresh";const m=a.makePerson(kind,S.on||tryOn||uniform()?toOpt(S,true,tryOn):{});try{a.forget&&a.forget(m);}catch(e){}const r=m.userData.rig;if(r)for(const l of [r.lL,r.lR,r.aL,r.aR])l.visible=true;PV.pivot.add(m);PV.model=m;
  try{CO()&&CO().preview&&CO().preview(PV,tryOn&&tryOn.k==="trail"?tryOn.v:(S.on?S.trail:"none"));}catch(e){}}
function loop(){if(!PV||!el||el.hidden){if(PV)PV.raf=0;return;}const box=$("cz-prev"),w=box.clientWidth,h=box.clientHeight;
  if(w&&h){const c=PV.r.domElement;if(c.width!==Math.round(w*PV.r.getPixelRatio())||c.height!==Math.round(h*PV.r.getPixelRatio())){PV.r.setSize(w,h,false);PV.cam.aspect=w/h;PV.cam.updateProjectionMatrix();}
    if(PV.yawT!=null&&!PV.drag){const dy=((PV.yawT-PV.yaw)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;PV.yaw+=dy*0.12;if(Math.abs(dy)<0.01)PV.yawT=null;}
    else if(!PV.drag&&!zoom)PV.yaw+=0.006;PV.pivot.rotation.y=PV.yaw;
    const f=zoom||[1.0,5.6];PV.cy+=(f[0]-PV.cy)*0.12;PV.cd+=(f[1]-PV.cd)*0.12;PV.cam.position.set(0,PV.cy+0.3*(PV.cd/5.6),PV.cd);PV.cam.lookAt(0,PV.cy,0);
    if(PV.model&&PV.model.userData.rig){const r=PV.model.userData.rig,s=Math.sin(performance.now()/260)*0.35;r.lL.rotation.x=s;r.lR.rotation.x=-s;r.aL.rotation.x=-s*0.8;r.aR.rotation.x=s*0.8;}
    try{CO()&&CO().previewTick&&CO().previewTick(PV);}catch(e){}
    PV.r.render(PV.sc,PV.cam);}
  PV.raf=requestAnimationFrame(loop);}

/* ── 열고 닫기 (옛 큐빅/2D 옷장 제거 → 3D 캐릭터 스튜디오로 완전 통일) ── */
function openUnified(){
  const CA=window.CampusAvatar;
  if(!CA)return;
  if(CA.parts?.length){CA.open();return;}
  CA.pending?.then(()=>{if(CA.parts?.length)CA.open();});
}
function open(){openUnified();}
function close(){if(window.CampusAvatar?.isOpen)CampusAvatar.close();if(el&&!el.hidden)el.hidden=true;}
const toggle=()=>{const CA=window.CampusAvatar;if(!CA)return;if(CA.isOpen)CA.close();else openUnified();};
addEventListener("keydown",e=>{const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName)&&t.id!=="cz-h")return;
  if(e.key==="Escape"&&el&&!el.hidden){e.stopImmediatePropagation();e.preventDefault();close();return;}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key.toLowerCase()==="v"&&!(window.Vehicles&&Vehicles.wantsV&&Vehicles.wantsV(e))&&window.__g&&$("loading")&&$("loading").hidden){const typing=document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName);if(!typing)toggle();}},true);

const Custom=window.Custom={get S(){return S;},open,close,toggle,apply,set,setMeta,preset,random,reset,keep,wear,count,pub,avatar,unlocked,dyeOk,unpack,pack,OPTS,PRESETS,UNLOCK,EXTRA,PAL,DYES,DEPTC,CHAN,UNI,uniform,uniLocked,toOpt:(mine,tryOn)=>toOpt(S,mine,tryOn),unlockAll:false,outfits:0,randoms:0,
  get isOpen(){return !!(window.CampusAvatar&&CampusAvatar.isOpen);},get rain(){return RAIN;},refresh(){}};

/* ── 처음에 꾸미기 ── */
const AUTO=!navigator.webdriver||/[?&]custom=first/.test(location.search);
const human=()=>{try{const r=window.__rpg&&__rpg.role,a=A();return !!r&&!(a&&a.NONHUMAN&&a.NONHUMAN[r]);}catch(e){return false;}};
const busy=()=>{const c=$("card");return !!window.FieldLink?.view||(c&&!c.hidden)||!!document.getElementById("gm-title")||!!document.getElementById("gm-menu")||!!document.getElementById("gm-pause")||(window.GameMenu&&GameMenu.isOpen)||(window.CampusAvatar&&CampusAvatar.isOpen);};
let uniSig="";
setInterval(()=>{const G=window.__g;
  {const u=uniform(),k=u?u.role+":"+u.fit+":"+(u.hs||""):"";if(k!==uniSig){const first=uniSig===""&&!k;uniSig=k;if(!first&&G){apply();try{window.__net&&__net.saveNow&&__net.saveNow();}catch(e){}}}}
  if(!G||!$("loading")||!$("loading").hidden)return;
  // ① 역할 고르기 카드
  const grid=$("roleGrid"),acts=$("cacts");
  if(grid&&acts&&!$("card").hidden&&!$("cz-first")){const b=G.act("👕 먼저 캐릭터 꾸미기",()=>{S.asked=true;save();openUnified();});b.id="cz-first";}
  // ② 시작 직후 한 번
  if(AUTO&&!S.asked){let st=false;try{st=!!(window.__rpg&&__rpg.started);}catch(e){}
    if(st&&!busy()){if(S.on||!human()){if(human()){S.asked=true;save();}return;}S.asked=true;save();openUnified();}}
},600);

/* ASSETS가 준비되면 고리를 걸고, 저장된 차림이 있으면 바로 입힌다 */
(function wait(n){if(hook()&&window.__g&&A().ready){if(S.on)apply();return;}if(n<600)setTimeout(()=>wait(n+1),200);})(0);
hook();
})();
