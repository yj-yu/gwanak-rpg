/* 딴짓 도감 (quirks.js) — window.Quirks
   게임이 플레이어의 '공부 말고 한 일'을 눈치채고 한마디 한다. 가만히 서 있으면 NPC가 "저분 NPC인가 봐" 하고, 셔틀에 탔다 바로 내리면 "하지만 빨랐죠".
   목표로 주는 과제가 아니라 놀다 보면 걸리는 숨은 기록이다. 걸리면 알림 한 줄, 가까운 NPC의 한마디, 도감 한 칸.

- 판정은 1초에 한 번(step). 위치, 탑승, 건물 안, 시각, 속도만 읽는다. 새 메시, 새 그리기 호출 없음.
- 보상은 칸마다 한 번 Balance.grant("explore","quirk:<id>",{xp:15}). 칭호 3개(5칸, 10칸, 전부).
- 자동 테스트(navigator.webdriver)에서는 1초 타이머를 돌리지 않는다(?quirks=1이면 켬). 테스트는 Quirks.step(dt)를 직접 부른다.
- 여는 곳: 놀거리(🎐) 안 '🙃 딴짓 도감'. 못 찾은 칸은 이름 대신 귀띔만 보인다.
- 영어판(?lang=en)은 같은 칸을 영어 문구로 보여 준다.
   저장: localStorage "gwanak-quirks-v1" + RPGSave.register("quirks")
   외부 API: window.Quirks = {open(), step(dt), unlock(id), has(id), count(), LIST, S, _afk(초), _reset()} */
(function(){
"use strict";
if(window.Quirks)return;
const KEY="gwanak-quirks-v1";
const EN=!!(window.I18N&&I18N.lang==="en");
const L=a=>Array.isArray(a)?a[EN?1:0]:a;
const $=id=>document.getElementById(id);
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const dayKey=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);

/* id, 그림, 이름, 귀띔(못 찾았을 때), 걸렸을 때 글, 가까운 NPC의 한마디(없어도 됨) — [한국어, 영어] */
const LIST=[
 {id:"npc",ic:"🧍",n:["NPC 의심","Suspected NPC"],h:["가만히 서 있으면 누가 수군거린다","Stand perfectly still and someone starts whispering"],
  t:["45초 동안 꼼짝도 안 했더니 지나가던 사람이 당신을 NPC로 의심했다.","You stood still for 45 seconds. A passerby decided you were an NPC."],say:["저분 아까부터 안 움직여. NPC인가 봐","They haven't moved in ages. Must be an NPC."]},
 {id:"circle",ic:"🌀",n:["제자리 등교","Commute to Nowhere"],h:["열심히 걸었는데 어디에도 가지 않기","Walk a lot and arrive nowhere"],
  t:["한참 걸었는데 제자리다. 관악에서는 이것도 등교로 친다.","You walked for a while and ended up where you started. On this campus that still counts as going to class."],say:["길 잃으셨어요? 저도 3학년까진 그랬어요","Lost? I was too, until junior year."]},
 {id:"owl",ic:"🦉",n:["새벽에 와진 사람","Arrived at 3 a.m., Somehow"],h:["모두 자는 시간에 캠퍼스 걷기","Walk the campus when everyone is asleep"],
  t:["새벽의 캠퍼스에 와졌다. 불 켜진 창이 생각보다 많다.","You found yourself on campus before dawn. More windows are lit than you expected."],say:["이 시간에… 와지셨군요. 저도요","At this hour? Same. I didn't plan it either."]},
 {id:"hopoff",ic:"🚌",n:["하지만 빨랐죠","But It Was Fast"],h:["셔틀에 타자마자 마음 바꾸기","Board the shuttle and change your mind at once"],
  t:["셔틀에 탔다가 바로 내렸다. 아무 데도 안 갔지만 빨랐다.","You got on the shuttle and got right off. You went nowhere, quickly."],say:["방금 탔다 내린 거 맞죠…?","Did you just get on and off…?"]},
 {id:"loop",ic:"🔁",n:["순환선 관광객","Loop Line Tourist"],h:["셔틀을 타고 출발한 곳으로 돌아오기","Ride the shuttle back to where you boarded"],
  t:["셔틀로 한 바퀴 돌아 탄 곳에 내렸다. 기사님은 아무것도 묻지 않으셨다.","You rode a full loop and got off where you got on. The driver asked no questions."],say:["한 바퀴 도셨어요? 경치는 좋죠","A full loop? Nice view, at least."]},
 {id:"peek",ic:"📚",n:["뒷공부 12초 컷","12-Second Study Session"],h:["중앙도서관에 들어갔다가 금방 나오기","Enter the Central Library and leave almost immediately"],
  t:["중도에 들어갔다가 12초 만에 나왔다. 공부한 걸로 치자.","You entered the library and left within 12 seconds. Let's call it studying."],say:["벌써 나와요? 뒷공부가 빠르시네","Done already? Efficient."]},
 {id:"sprint",ic:"🏃",n:["1교시의 다리","First-Period Legs"],h:["쉬지 않고 멀리 달리기","Run a long way without stopping"],
  t:["쉬지 않고 300m를 달렸다. 출석은 이미 불렀을 것이다.","You ran 300 m without stopping. They have already taken attendance."],say:["저 속도면 1교시네","At that speed, it's a 9 a.m. class."]},
 {id:"duck",ic:"🦆",n:["오리 멍","Duck Gazing"],h:["자하연에서 아무것도 안 하기","Do nothing at all by Jahayeon pond"],
  t:["자하연에서 1분 동안 물만 봤다. 오늘의 오살힘이 채워졌다.","You watched the pond for a full minute. Today's will to live: recharged."],say:["오리 보는 중이죠? 저도 그러다 수업 놓쳤어요","Watching the ducks? I missed a class doing that."]},
 {id:"rain",ic:"☔",n:["우산은 장식","The Umbrella Is Decorative"],h:["비 오는 날 밖에서 오래 걷기","Walk outside for a while on a rainy day"],
  t:["빗속을 200m 걸었다. 우산은 가방 안에서 잘 쉬고 있다.","You walked 200 m in the rain. Your umbrella is resting comfortably in your bag."],say:["우산 없어요? 저도 없어요","No umbrella? Me neither."]},
 {id:"afk",ic:"💤",n:["화면 보호기","Screensaver"],h:["게임을 켜 둔 채 다른 일 하기","Leave the game open and do something else"],
  t:["3분 넘게 자리를 비웠다. 그동안 셔틀이 몇 대 지나갔다.","You were away for over 3 minutes. Several shuttles came and went."],say:["어디 다녀오셨어요?","Where did you go?"]},
 {id:"fast",ic:"⏩",n:["인생 배속","Life on Fast-Forward"],h:["시간을 아주 빨리 돌리기","Run time very, very fast"],
  t:["시간을 16배로 돌렸다. 강의도 이렇게 들을 수 있다면.","You ran time at 16x. If only lectures worked this way."],say:["오늘 하루가 왜 이렇게 짧지","Why is today so short?"]},
 {id:"meals3",ic:"🍚",n:["학관 세 끼","Three Cafeteria Meals"],h:["하루 종일 학식만 먹기","Eat nothing but cafeteria food all day"],
  t:["하루 세 끼를 전부 학식으로 먹었다. 식비는 지켰고 메뉴 선택권은 잃었다.","Three cafeteria meals in one day. Your budget survived. Your freedom of choice did not."],say:["아침에도 여기 계셨죠?","Weren't you here this morning too?"]},
 {id:"quizfail",ic:"🥶",n:["아재력 미달","Insufficient Dad-Joke Power"],h:["아재 교수님을 세 번 실망시키기","Disappoint the Dad-Joke Professor three times"],
  t:["아재 퀴즈를 세 번 내리 틀렸다. 아직 젊다는 뜻이다.","You missed the dad-joke quiz three times in a row. It means you are still young."]},
 {id:"solo",ic:"🕺",n:["관객 없는 무대","A Stage With No Audience"],h:["아무도 없는 곳에서 몸짓하기","Do an emote where nobody is around"],
  t:["아무도 없는 곳에서 몸짓을 했다. 본 사람은 없다. 아마도.","You did an emote with no one around. Nobody saw it. Probably."]},
 {id:"climb",ic:"🦵",n:["종아리맥싱","Calfmaxxing"],h:["탈것 없이 높이 오르기","Climb high on foot, no rides"],
  t:["걸어서 45m를 올라왔다. 셔틀은 장식이 아니다.","You climbed 45 m on foot. The shuttle is not a decoration."],say:["걸어서 왔어요? 셔틀 있는데…","You walked up? There's a shuttle…"]},
 {id:"gate",ic:"🚪",n:["등교할 결심","Decision to Attend"],h:["정문에서 망설이기","Hesitate at the main gate"],
  t:["정문을 여섯 번 들락날락했다. 등교할지는 아직 못 정했다.","You crossed the main gate six times. Whether to attend remains undecided."],say:["들어오실 거예요, 나가실 거예요?","Are you coming in or going out?"]},
 {id:"tree",ic:"🌳",n:["가로수 친구","Street-Tree Friend"],h:["길가 나무 바로 옆에 가만히 서 있기","Stand very still right next to a roadside tree"],
  t:["가로수 옆에 15초 서 있었다. 이 나무는 날마다 이 길에 나온다. 결석은 한 번도 없다.","You stood by a street tree for 15 seconds. It shows up on this road every single day. Perfect attendance."],say:["나무랑 무슨 얘기 하세요?","What are you two talking about?"]},
 {id:"snow",ic:"👣",n:["첫 발자국","First Footprints"],h:["겨울 아침 일찍 눈길 걷기","Walk the snowy paths early on a winter morning"],
  t:["겨울 아침 눈길을 100m 걸었다. 오늘 이 길의 첫 발자국은 당신 것이다. 아마도.","You walked 100 m of snowy path on a winter morning. Today's first footprints here are yours. Probably."],say:["미끄러워요, 조심히 가세요","It's slippery out. Careful."]},
 {id:"dusk",ic:"🌇",n:["노을 맛집","Sunset Spot"],h:["해 질 녘 높은 데서 가만히 있기","Stay still somewhere high around sunset"],
  t:["해 질 녘 높은 곳에서 30초 동안 노을만 봤다. 사진은 안 찍었다. 눈에 담았다.","You watched the sunset from up high for 30 seconds. No photo. You kept it in your eyes instead."],say:["여기가 노을 맛집이에요","Best sunset spot on campus, right here."]},
 {id:"meta",ic:"📖",n:["도감 보는 것도 딴짓","Checking This Counts Too"],h:["이 도감을 자꾸 열어 보기","Keep opening this very list"],
  t:["딴짓 도감을 다섯 번 열었다. 이것도 딴짓이다.","You opened this list five times. That is also slacking."]}
];
const BY=Object.fromEntries(LIST.map(q=>[q.id,q]));

let S={v:1,got:{},opens:0,wrong:0};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
let saveT=0;const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}},300);};
const has=id=>!!S.got[id];
const count=()=>LIST.filter(q=>S.got[q.id]).length;

let G=null;
const notify=(t,o)=>{try{if(window.FunHub&&FunHub.notify){FunHub.notify(t,Object.assign({src:"quirk"},o||{}));return;}}catch(_){}try{G.toast(t);}catch(_){}};
function nearNpc(r){let best=null,bd=r*r;for(const n of T(()=>G.npcs,[])||[]){if(!n||!n.vis||n.inside||!n.obj)continue;const d=(n.x-G.P.x)**2+(n.z-G.P.z)**2;if(d<bd){bd=d;best=n;}}return best;}
function unlock(id){const q=BY[id];if(!q||S.got[id])return false;G=window.__g||G;S.got[id]=dayKey();save();
  notify(`🙃 ${EN?"Slacking found":"딴짓 발견"} 「${L(q.n)}」 ${L(q.t)}`);
  try{window.__audio&&__audio.play("badge");}catch(_){}
  if(q.say){const n=nearNpc(30);if(n)try{G.say(n,L(q.say));}catch(_){}}
  try{window.Balance&&Balance.grant("explore","quirk:"+id,{xp:15,why:EN?"Slacking log":"딴짓 도감"});}catch(_){}
  const c=count();if(c===5||c===10||c===LIST.length)try{const X=window.RPGX;X&&X._more&&X._more.check&&X._more.check();}catch(_){}
  return true;}

/* ───────── 판정: 1초에 한 번 ───────── */
const W0=()=>({tree:0,snow:0,dusk:0,init:false,now:0,lx:0,lz:0,active:0,still:0,trail:[],owl:0,rideT:-1,rideX:0,rideZ:0,rideFar:0,riding:false,inT:-1,inB:null,run:0,rain:0,fast:0,mealDay:-1,mealBase:0,qn:null,qok:null,em:null,climbBase:null,gateIn:null,gateT:[]});
let W=W0();
const veh=P=>!!P.riding||T(()=>Taxi.riding(),false)||T(()=>Vehicles.riding(),false)||T(()=>!!Move.scooterState().riding,false);
const busy=()=>{const c=$("card");return !!(c&&!c.hidden)||document.hidden||T(()=>G.speed===0,false)||!!document.querySelector("#fh-ov,#em-wheel,#core-ov,.cl-ov,#sg-ov");};
const footReset=()=>{W.trail.length=0;W.run=0;W.climbBase=null;W.still=0;};
function step(dt){G=window.__g;if(!G||!G.P)return;if(!T(()=>window.__rpg.started,true))return;
  dt=Math.max(0.05,Math.min(3,dt||1));const P=G.P;W.now+=dt;const now=W.now;
  if(!W.init){W.init=true;W.lx=P.x;W.lz=P.z;W.riding=!!P.riding;W.inB=P.inside||null;}
  const d=Math.hypot(P.x-W.lx,P.z-W.lz);W.lx=P.x;W.lz=P.z;
  const onVeh=veh(P),inside=!!P.inside,jump=d>20*dt+2;
  const foot=!onVeh&&!inside&&!jump;

  /* 셔틀: 타자마자 내리기, 한 바퀴 돌아 제자리 */
  const ridingNow=!!P.riding;
  if(ridingNow&&!W.riding){W.rideT=now;W.rideX=P.x;W.rideZ=P.z;W.rideFar=0;}
  if(ridingNow){const b=P.riding;const bx=T(()=>+b.x,P.x),bz=T(()=>+b.z,P.z);W.rideFar=Math.max(W.rideFar,Math.hypot((isFinite(bx)?bx:P.x)-W.rideX,(isFinite(bz)?bz:P.z)-W.rideZ));}
  if(!ridingNow&&W.riding&&W.rideT>=0){const dur=now-W.rideT;if(dur<=10)unlock("hopoff");else if(W.rideFar>=350&&Math.hypot(P.x-W.rideX,P.z-W.rideZ)<=90)unlock("loop");}
  W.riding=ridingNow;

  /* 중도: 들어갔다가 금방 나오기 */
  const inB=P.inside||null;
  if(inB&&inB!==W.inB)W.inT=now;
  if(!inB&&W.inB&&W.inB===T(()=>G.LIB,null)&&now-W.inT<=12)unlock("peek");
  W.inB=inB;

  if(!foot){footReset();}
  else{
    W.active+=d;
    /* 가만히: NPC 의심, 자하연 오리 멍 */
    const calm=d<0.3&&!busy()&&!T(()=>Emote.sitting(),false);
    if(calm){W.still+=dt;if(W.still>=45&&W.active>=30)unlock("npc");if(W.still>=60&&at("jaha"))unlock("duck");}else W.still=0;
    /* 제자리 등교: 최근 60초에 160m 넘게 걸었는데 18m 안 */
    W.trail.push([now,P.x,P.z,d]);while(W.trail.length&&now-W.trail[0][0]>60)W.trail.shift();
    if(W.trail.length>10&&now-W.trail[0][0]>=45){let sum=0;for(const a of W.trail)sum+=a[3];if(sum>=160&&Math.hypot(P.x-W.trail[0][1],P.z-W.trail[0][2])<18)unlock("circle");}
    /* 달리기 */
    const v=d/dt;if(v>=11)W.run+=d;else if(v<6)W.run=0;if(W.run>=300)unlock("sprint");
    /* 새벽, 비 */
    const h=T(()=>G.hourOf(),12);if(h>=2&&h<5){W.owl+=d;if(W.owl>=60)unlock("owl");}
    if(T(()=>!!Mind.W.rain,false)){W.rain+=d;if(W.rain>=200)unlock("rain");}
    /* 가로수 옆에 가만히, 겨울 아침 눈길 */
    if(calm&&nearTree(P.x,P.z)){W.tree+=dt;if(W.tree>=15)unlock("tree");}else W.tree=0;
    if(h>=6&&h<9&&T(()=>document.body.dataset.season==="winter",false)){W.snow+=d;if(W.snow>=100)unlock("snow");}
    /* 해 질 녘 높은 데서 가만히(정문보다 50m 넘게 높은 곳) */
    if(calm&&h>=17.5&&h<19.3&&high(P)){W.dusk+=dt;if(W.dusk>=30)unlock("dusk");}else W.dusk=0;
    /* 오르막 */
    const alt=T(()=>G.hAt(P.x,P.z),null);if(alt!=null&&isFinite(alt)){if(W.climbBase==null||alt<W.climbBase)W.climbBase=alt;if(alt-W.climbBase>=45)unlock("climb");}
    /* 정문 들락날락 */
    const g=T(()=>G.GATE,null);if(g){const inG=Math.hypot(P.x-g[0],P.z-g[1])<35;if(W.gateIn!==null&&inG!==W.gateIn){W.gateT.push(now);while(W.gateT.length&&now-W.gateT[0]>120)W.gateT.shift();if(W.gateT.length>=6)unlock("gate");}W.gateIn=inG;}
  }
  /* 배속 */
  if(T(()=>G.speed>=16,false)){W.fast+=dt;if(W.fast>=20)unlock("fast");}else W.fast=0;
  /* 학식 세 끼 */
  const meals=T(()=>window.__rpg.cnt.meals,null);if(meals!=null){const day=T(()=>G.dayIdx(),0);if(day!==W.mealDay){W.mealDay=day;W.mealBase=meals;}if(meals-W.mealBase>=3)unlock("meals3");}
  /* 아재 퀴즈 연속 오답 */
  const ms=T(()=>Memes.S,null);if(ms){if(W.qn!=null&&ms.qn>W.qn){if(ms.qok>W.qok)S.wrong=0;else S.wrong=(S.wrong|0)+1;save();if(S.wrong>=3)unlock("quizfail");}W.qn=ms.qn;W.qok=ms.qok;}
  /* 아무도 없는 데서 몸짓 */
  const eu=T(()=>Emote.S.uses,null);if(eu!=null){if(W.em!=null&&eu>W.em&&!inside&&!nearNpc(25)&&!T(()=>(__net.players()||[]).some(q=>q.online&&q.x!=null&&Math.hypot(q.x-P.x,q.z-P.z)<25),false))unlock("solo");W.em=eu;}
}
let TREES=null;// 가로수 자리(roads.js), 처음 한 번만 받아 둔다
function nearTree(x,z){if(!TREES){const t=T(()=>Roads.treeSpots(),null);if(!t)return false;TREES=t;}for(const a of TREES){const dx=a[0]-x,dz=a[1]-z;if(dx*dx+dz*dz<4.8)return true;}return false;}
function high(P){const g=T(()=>G.GATE,null);if(!g)return false;const a=T(()=>G.hAt(P.x,P.z),null),b=T(()=>G.hAt(g[0],g[1]),null);return a!=null&&b!=null&&a-b>=50;}
function at(k){try{const Lg=window.Legends;const pl=Lg.place(k==="jaha"?{area:"자하연",r:42}:k);return !!pl&&Lg.atPlace(pl);}catch(_){return false;}}

/* 자리 비움: 탭을 3분 넘게 가렸다가 돌아오면 */
let hidAt=0;
function afk(sec){if(sec>=180)setTimeout(()=>unlock("afk"),1200);}
document.addEventListener("visibilitychange",()=>{if(document.hidden)hidAt=Date.now();else if(hidAt){const s=(Date.now()-hidAt)/1000;hidAt=0;afk(s);}});

/* ───────── 도감 카드 ───────── */
function css(){if($("qk-css"))return;const s=document.createElement("style");s.id="qk-css";s.textContent=`
.qk-list{display:grid;gap:6px;max-height:52vh;overflow:auto;padding-right:2px}
.qk-it{display:flex;gap:9px;align-items:flex-start;padding:7px 9px;border-radius:10px;background:#ffffff0d;border:1px solid #ffffff14}
.qk-it .ic{font-size:20px;line-height:1.2;width:26px;text-align:center}.qk-it b{display:block;font-size:14px}.qk-it small{display:block;opacity:.8;font-size:12px;line-height:1.45}
.qk-it.no{opacity:.62}.qk-it.no b{letter-spacing:2px}.qk-it em{font-style:normal;opacity:.55;font-size:11px}`;document.head.appendChild(s);}
function open(){G=window.__g||G;if(!G||!G.cardOpen)return;css();S.opens=(S.opens|0)+1;save();if(S.opens>=5)unlock("meta");
  const n=count();
  const rows=LIST.map(q=>S.got[q.id]?`<div class="qk-it"><span class="ic">${q.ic}</span><div><b>${E(L(q.n))}</b><small>${E(L(q.t))}</small><em>${E(S.got[q.id])}</em></div></div>`
    :`<div class="qk-it no"><span class="ic">❔</span><div><b>???</b><small>${E(EN?"Hint: ":"귀띔: ")}${E(L(q.h))}</small></div></div>`).join("");
  G.cardOpen(EN?"🙃 Slacking Log":"🙃 딴짓 도감",EN?`${n}/${LIST.length} found`:`${n}/${LIST.length} 발견`,
    `<p class="note">${E(EN?"A record of everything you did instead of studying. Nobody assigns these. You just get caught.":"공부 말고 한 일들의 기록. 누가 시키는 게 아니라, 놀다 보면 걸린다.")}</p><div class="qk-list">${rows}</div>`);
  try{G.act(EN?"Close":"닫기",G.closeCard);}catch(_){}}

/* ───────── 연결 ───────── */
function titles(){try{const X=window.RPGX;if(!X||!X._more||!X._more.TITLES)return false;if(X._qk)return true;X._qk=1;
  X._more.TITLES.push(["qk_5","딴짓 입문",()=>count()>=5,"딴짓 도감 5칸"],["qk_10","딴짓 장인",()=>count()>=10,"딴짓 도감 10칸"],["qk_all","프로 딴짓러",()=>count()>=LIST.length,"딴짓 도감 전부"]);return true;}catch(_){return false;}}
function hub(){try{if(window.FunHub&&FunHub.add){FunHub.add("quirks",{label:EN?"🙃 Slacking Log":"🙃 딴짓 도감",sub:EN?"Everything you did instead of studying":"공부 말고 한 일들의 기록",fn:open,badge:()=>count()+"/"+LIST.length});return true;}}catch(_){}return false;}
const AUTO=!navigator.webdriver||/[?&]quirks=1/.test(location.search);
function boot(){G=window.__g;if(!G||!G.P){setTimeout(boot,500);return;}
  let n=0;const h=()=>{if(!hub()&&n++<30)setTimeout(h,1000);};h();
  let m=0;const tt=()=>{if(!titles()&&m++<30)setTimeout(tt,1000);};tt();
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("quirks",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign(S,o);save();}}});}catch(_){}
  if(AUTO){let last=performance.now();setInterval(()=>{const t=performance.now();const dt=(t-last)/1000;last=t;try{step(dt);}catch(e){console.warn("[quirks]",e);}},1000);}}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();
window.Quirks={open,step,unlock,has,count,LIST,get S(){return S;},get W(){return W;},_afk:afk,_reset(){S={v:1,got:{},opens:0,wrong:0};W=W0();save();}};
})();
