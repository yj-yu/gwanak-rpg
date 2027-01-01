/* 살아있는 유저형 NPC & 영혼 빙의 시스템 (npc-possess.js) — window.NpcPossess
   1) 유저처럼 보이는 로밍 NPC 강화:
      - 모든 로밍 NPC와 교내 고양이(치즈/까망/삼색이)에게 실제 접속 유저(net.js)와 같은 2줄 이름표(● 이름 / 학번, Lv, 신분, 현재 활동), 발밑 링, 접지 그림자 부여 (가까운 16명 LOD 풀링으로 고성능 유지)
      - 주변 NPC들이 서로 마주치거나 플레이어 곁을 지날 때 자연스럽게 고개를 돌리고 이모트(👋 ☕ 📚 🎵 🏃 ✨)와 인사를 주고받음
      - 수업 시간 등 야외 행인이 적을 때도 주변 캠퍼스 보행로에 자연스럽게 산책 NPC를 연결해 캠퍼스가 늘 활기참
   2) 영혼 빙의(Soul Shift) 시스템:
      - 대화 카드(👻 이 몸에 빙의하기), 근접 단축키(G) / 플로팅 버튼, 영혼 레이더 허브에서 어떤 로밍 NPC나 교내 고양이 몸으로도 영혼 이동 가능
      - 3D 영혼 구체 + 빛 궤적 도약 연출, 원래 내 몸은 그 자리에 자율 대기 껍질(💤 원래 내 몸)로 남아 다시 돌아오거나 다른 NPC로 연쇄 빙의 가능
      - 빙의 중에는 대상의 실제 3D 외형(npc-looks 차림/소품 또는 고양이 모델), 이름표(👻 [빙의] 이름), 신분별 패시브 버프(Skills.addBuff), 고유 행동(✨), 속마음 일기장(Mind 연동), 주변 NPC들의 정체 착각 리액션을 체험
      - 8대 신분 빙의 도감(새내기/고학번/대학원생/교수/동아리 회장/식당 직원/관광객/교내 고양이)과 영혼 동기화 마일스톤 보상 지원
   저장: localStorage gwanak-npcpossess-v1 + RPGSave.register("npcpossess"). ?possess=0 끄기.
   API: window.NpcPossess = { ready, off, ARCH_META, profileOf, possess, release, doSpecial, openHub, openInner, state, isPossessing, S } */
(function(){
"use strict";
if(window.NpcPossess)return;
const API=window.NpcPossess={ready:false};
if(typeof document==="undefined"||/[?&]possess=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("npc-possess.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("npcpossess",()=>({
  v:1,showTags:true,lively:true,
  totalPossess:0,maxChain:0,
  archs:[],      // 빙의해 본 신분 id 목록 (최대 8종)
  seenIds:[],    // 빙의해 본 고유 NPC 키 목록
  log:[],        // 최근 빙의 기록 [{key,name,arch,thought,day}]
  doneTitle:false
}));
const S=()=>ST.S;API.S=S;

K.cap("possess",{max:6,xp:180,money:12000});

/* ───────── 8대 빙의 가능 신분 메타데이터 & 고유 능력 ───────── */
const ARCH_META={
  fresh:{
    id:"fresh",i:"🌱",ring:0x5ed37a,lv:[2,9],yr:[25,26],
    label:L("새내기","Freshman"),
    perk:L("신입생 활력 (이속 +12%)","Freshman Pep (+12% Speed)"),
    buff:{spd:0.12},
    actN:L("캠퍼스 인증샷 포즈","Campus Selfie Pose"),
    actMsg:L("✨ 찰칵! 새내기 특유의 반짝이는 에너지가 주변에 퍼집니다!","✨ Snap! Fresh campus energy brightens everyone nearby!"),
    reacts:[L("오 {s}! 1교시 잘 들었어?","Hey {s}! How was your morning lecture?"),L("{s}, 오늘 학식 같이 갈래?","{s}, grabbing cafeteria lunch later?"),L("어 {s}! 오늘따라 발걸음이 엄청 가볍네?","Whoa {s}! You look extra energized today!")]
  },
  senior:{
    id:"senior",i:"📘",ring:0x60a5fa,lv:[11,22],yr:[21,23],
    label:L("고학번","Senior"),
    perk:L("관악 지름길 감각 (이속 +15%)","Shortcut Sense (+15% Speed)"),
    buff:{spd:0.15},
    actN:L("관악 지름길 꿀팁 전파","Share Campus Shortcut Tip"),
    actMsg:L("📘 고학번의 노련한 지름길 안내에 주변 후배들이 감탄합니다!","📘 Underclassmen applaud your legendary shortcut wisdom!"),
    reacts:[L("{s} 선배! 수강신청 꿀팁 좀요!","{s}! Got any course registration tips?"),L("오 {s}, 졸업 논문은 잘 돼가?","Hey {s}, how is the senior project going?"),L("{s} 오늘 표정 왜 이렇게 여유로워 보여?","{s}, you look remarkably chill today!")]
  },
  grad:{
    id:"grad",i:"🔬",ring:0xa78bfa,lv:[16,29],yr:[20,24],
    label:L("대학원생","Grad Researcher"),
    perk:L("연구 몰입 오라 (경험치 +15%)","Research Focus (+15% XP)"),
    buff:{xp:0.15},
    actN:L("에스프레소 영감 스케치","Espresso Idea Sketch"),
    actMsg:L("🔬 커피 한 모금과 함께 새로운 논문 아이디어가 번뜩였습니다!","🔬 A sip of espresso sparks a crisp research breakthrough!"),
    reacts:[L("{s}님, 오늘 랩미팅 화이팅이에요!","Good luck at lab meeting today, {s}!"),L("어 {s}, 커피 한 잔 더 하러 가요?","Hey {s}, heading for another coffee?"),L("{s}님 오늘따라 눈빛이 완전 초롱초롱하시네요!","{s}, your eyes look unusually bright today!")]
  },
  prof:{
    id:"prof",i:"🎓",ring:0xf4b860,lv:[27,38],yr:null,
    label:L("교수","Professor"),
    perk:L("교수님의 품격 (평판 보너스)","Professor Poise (Rep Bonus)"),
    buff:{xp:0.12,rep:1},
    actN:L("즉석 야외 미니 특강","Impromptu Outdoor Mini-Lecture"),
    actMsg:L("🎓 명쾌한 한마디 강의에 지나가던 학생들이 고개를 끄덕입니다!","🎓 Passing students nod in admiration at your spontaneous lecture!"),
    reacts:[L("교수님, 안녕하세요! 🙇","Good day, Professor! 🙇"),L("{s}님, 지난 수업 정말 유익했어요!","{s}, last lecture was inspiring!"),L("교수님 오늘 산책 나오셨나 봐요!","Lovely day for a campus walk, Professor!")]
  },
  club:{
    id:"club",i:"🎸",ring:0x34d399,lv:[12,23],yr:[22,24],
    label:L("동아리 회장","Club President"),
    perk:L("축제의 심장 (이속 +10%, 활기)","Festival Heart (+10% Speed)"),
    buff:{spd:0.10,xp:0.08},
    actN:L("즉석 동아리 응원 콜","Impromptu Club Cheer"),
    actMsg:L("🎸 힘찬 리듬에 주변 캠퍼스 사람들이 박수로 화답합니다!","🎸 Campus passersby clap along to your upbeat club cheer!"),
    reacts:[L("오 {s} 회장님! 이번 공연 기대할게요!","Hey President {s}! Can't wait for the show!"),L("{s}! 동방에 신입 들어왔대요?","{s}! Any new club recruits today?"),L("회장님 오늘 텐션 최고인데요?!","Your energy is off the charts today!")]
  },
  staff:{
    id:"staff",i:"🍳",ring:0xfbbf24,lv:[14,25],yr:null,
    label:L("식당 직원","Cafeteria Staff"),
    perk:L("학관의 큰손 (기력 회복 +12)","Generous Ladle (+12 Stamina)"),
    buff:{st:0.15},
    actN:L("따뜻한 특식 응원 나누기","Share Warm Meal Cheer"),
    actMsg:L("🍳 넉넉한 인심과 따뜻한 응원에 기운이 불끈 솟아납니다!","🍳 Hearty cafeteria warmth restores everyone's spirit!"),
    reacts:[L("오늘 학식 진짜 맛있었어요!","Today's lunch was delicious, thank you!"),L("{s}님, 오늘 저녁 메뉴 기대돼요!","{s}, excited for tonight's special!"),L("항상 챙겨 주셔서 감사해요!","Thank you for always looking out for us!")]
  },
  tour:{
    id:"tour",i:"📷",ring:0xf472b6,lv:[3,12],yr:null,
    label:L("방문객","Campus Visitor"),
    perk:L("여행자의 시선 (발견 보너스)","Traveler Eye (Discovery Bonus)"),
    buff:{spd:0.08},
    actN:L("관악 파노라마 인생샷","Gwanak Panorama Snapshot"),
    actMsg:L("📷 찰칵! 관악산과 캠퍼스의 멋진 순간을 프레임에 담았습니다!","📷 Click! Captured a postcard-perfect Gwanak campus view!"),
    reacts:[L("캠퍼스 구경 잘하고 계세요?","Enjoying your campus tour?"),L("정문 쪽이랑 자하연 꼭 가 보세요!","Don't miss the Main Gate and Jahayeon Pond!"),L("사진 찍어 드릴까요?","Would you like me to take a photo for you?")]
  },
  cat:{
    id:"cat",i:"🐱",ring:0xfb923c,lv:[15,24],yr:null,
    label:L("교내 고양이","Campus Cat"),
    perk:L("고양이의 민첩함 (이속 +22%, 작은 시선)","Feline Agility (+22% Speed)"),
    buff:{spd:0.22},
    actN:L("야옹 & 그루밍 애교","Meow & Purr Charm"),
    actMsg:L("🐱 야옹~ 발라당 애교에 지나가던 캠퍼스 사람들이 전부 녹아내립니다!","🐱 Meow~ Everyone nearby melts at your adorable purr!"),
    reacts:[L("으아 {s} 너무 귀여워!! 😻","OMG {s} is so adorable!! 😻"),L("{s}야 이리 와~ 간식 줄까?","Here kitty {s}~ want a treat?"),L("오늘 {s} 컨디션 엄청 좋아 보이네!","{s} looks super lively today!")]
  }
};
API.ARCH_META=ARCH_META;

const ARCH_KEYS=Object.keys(ARCH_META);
const EMOTES=["👋","☕","📚","🎵","✨","😊","🔥","🌿","📷","🐱"];
const HANDLES=[
  L("자하연산책러","JahayeonWalker"),L("관악러너","GwanakRunner"),L("샤정문지기","ShaGateKeeper"),
  L("버들골피크닉","BeodeulPicnic"),L("301동탐험가","Bldg301Explorer"),L("학관미식가","UnionFoodie"),
  L("중도창가석","LibWindowSeat"),L("관악산바람","GwanakBreeze"),L("셔틀타이밍","ShuttleTimer"),
  L("치즈냥팬클럽","CheeseCatFan"),L("녹두국밥러","NokduGukbap"),L("캠퍼스스케처","CampusSketcher"),
  L("청춘스냅","YouthSnap"),L("도서관수호자","LibraryGuardian"),L("공학언덕정복","EngHillClimber"),
  L("봄바람워커","SpringWalker"),L("노을사진가","SunsetShooter"),L("커피수혈단","EspressoCrew")
];
const THOUGHTS={
  fresh:[L("캠퍼스가 넓어서 걸을 때마다 새로운 길을 발견한다.","The campus is so huge I discover a new path every day."),L("점심엔 학생회관 갈까, 자하연 근처에서 쉴까?","Should I eat at the Student Union or relax by Jahayeon?")],
  senior:[L("지름길만 알면 공대 언덕도 생각보다 금방이지.","Once you know the shortcuts, even Engineering Hill is a breeze."),L("졸업 전에 캠퍼스 구석구석 다 걸어 봐야지.","I want to walk every corner of campus before graduation.")],
  grad:[L("잠깐 바람 쐬고 들어가면 코드가 더 잘 풀릴 거야.","A short walk in the mountain breeze always clears a bug."),L("138동 6층에서 관악산 보면 마음이 확 트이던데.","Looking out at Gwanaksan from Bldg 138 6F is pure peace.")],
  prof:[L("오늘 수업에서 학생들이 좋은 질문을 해 줘서 흐뭇하군.","The students asked wonderful questions in class today."),L("캠퍼스 나무들이 올해도 참 푸르게 자랐어.","The campus trees grew so lush again this year.")],
  club:[L("이번 주말 공연 포스터 색감이 진짜 잘 뽑혔어!","The poster colors for this weekend's show turned out awesome!"),L("버들골 잔디에서 다 같이 합주하면 얼마나 신날까.","Jamming together on the Beodeulgol lawn is the best.")],
  staff:[L("오늘 국물이 유난히 진하게 우러나서 학생들 좋아하겠다.","Today's broth turned out extra rich, students will love it."),L("다들 밥 든든하게 먹고 힘냈으면 좋겠어.","Hope everyone eats well and stays energized.")],
  tour:[L("관악산 바로 아래 캠퍼스가 펼쳐져 있어서 풍경이 장관이네!","The campus right beneath Gwanaksan is breathtaking!"),L("여기가 소문으로만 듣던 자하연 연못이구나!","So this is the famous Jahayeon Pond!")],
  cat:[L("햇볕 가장 따뜻한 벤치 자리를 선점했다냥.","Claimed the sunniest warm bench spot, meow."),L("가방에서 맛있는 간식 냄새가 나는 인간을 포착했다냥.","Detected a human carrying tasty treats, meow.")]
};

function hashNum(v){
  let h=2166136261;
  const s=String(v);
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
  return h;
}

function targetKey(t){
  return t.isCat?"cat:"+t.name:"npc:"+t.id;
}

function statusLineOf(t){
  if(t.isCat)return t.nap>0?tr(L("햇볕 낮잠 중","Sunbathing")):tr(L("캠퍼스 순찰 중","Campus Patrol"));
  if(t.dest&&t.dest!=="WANDER"&&t.dest.label){
    return tr(L("{s} 이동 중","Heading to {s}",t.dest.label));
  }
  if(t.path&&t.path.length)return tr(L("캠퍼스 산책 중","Strolling Campus"));
  const h=K.hour();
  if(h>=11.5&&h<13.5)return tr(L("점심 메뉴 고민 중","Picking Lunch"));
  if(h>=14&&h<17)return tr(L("커피 타임 산책","Coffee Break Walk"));
  if(h>=17.5&&h<20)return tr(L("저녁 산책 중","Evening Walk"));
  return tr(L("여유롭게 산책 중","Relaxed Stroll"));
}

function profileOf(t){
  const arch=t.isCat?"cat":(ARCH_META[t.arch]?t.arch:"fresh");
  const M=ARCH_META[arch];
  const h=hashNum(targetKey(t));
  const lv=M.lv[0]+(h%(M.lv[1]-M.lv[0]+1));
  const yr=M.yr?(M.yr[0]+((h>>>4)%(M.yr[1]-M.yr[0]+1))):null;
  const handle=HANDLES[(h>>>8)%HANDLES.length];
  let thought=THOUGHTS[arch][(h>>>12)%THOUGHTS[arch].length];
  try{
    if(!t.isCat&&window.Mind&&Mind.mindOf){
      const m=Mind.mindOf(t);
      if(m&&m.hobby)thought=L("요즘 '{s}'에 푹 빠져 있다. {s}","Lately into '{s}'. {s}",m.hobby,m.worry||"");
    }
  }catch(_){}
  const yrTxt=yr?L("{#}학번 ","'{#} ",yr):"";
  const artNick=T(()=>window.NpcArt&&NpcArt.artOf?NpcArt.artOf(t).nick:"","");
  return {
    key:targetKey(t),arch,meta:M,name:t.name,lv,yr,yrTxt,handle,nick:artNick||"",
    roleLabel:artNick?tr(artNick):tr(M.label),thought,status:statusLineOf(t)
  };
}
API.profileOf=profileOf;

/* ───────── 런타임 상태 ───────── */
let G=null,active=null; // active = { target, prof, origKind, origScale, origPos, origYaw, origRole, origOpt, origMeTag, origHaloCol, shell, chainCount, specialCd, reactCd, startedAt }
let soulFx=null;        // { grp, p0, p1, t, dur, ring }
let nearTarget=null;
let sharedRingGeo=null,ringMats={},shadowMat=null,shadowGeo=null;
let tagPool=new Map();  // target -> { sprite, key, ring, shadow, emote, emoteT }
let possessTag=null;
let hudWrap=null,barEl=null,nearEl=null,flashEl=null,nearPrompt=null;
let nearLabel,nearAction,nearName;
let lodT=0,lifeT=0,emoteT=0,rafId=0,lastNow=0;
let origSetPlayerLook=null,origPlayerOpt=null,origSleep=null;

function isPossessing(){return !!active;}
API.isPossessing=isPossessing;
API.state=()=>({
  possessing:!!active,
  host:active?{key:active.prof.key,name:active.prof.name,arch:active.prof.arch,lv:active.prof.lv}:null,
  chain:active?active.chainCount:0,
  near:nearTarget?{key:targetKey(nearTarget),name:nearTarget.name}:null,
  showTags:!!S().showTags,
  collectedArchs:S().archs.length,
  totalPossess:S().totalPossess
});

/* ───────── 3D 공용 리소스 (링, 그림자, 유저형 이름표, 이모트) ───────── */
function ensureShared3D(){
  if(sharedRingGeo||!window.THREE)return;
  sharedRingGeo=new THREE.RingGeometry(0.5,0.68,24);
  sharedRingGeo.rotateX(-Math.PI/2);
  for(const k of ARCH_KEYS){
    ringMats[k]=new THREE.MeshBasicMaterial({color:ARCH_META[k].ring,transparent:true,opacity:0.55,side:THREE.DoubleSide,depthWrite:false});
  }
  ringMats.lock=new THREE.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:0.92,side:THREE.DoubleSide,depthWrite:false});
  ringMats.shell=new THREE.MeshBasicMaterial({color:0xa78bfa,transparent:true,opacity:0.85,side:THREE.DoubleSide,depthWrite:false});
  const c=document.createElement("canvas");c.width=c.height=64;
  const g=c.getContext("2d");
  if(g){
    const gr=g.createRadialGradient(32,32,2,32,32,30);
    gr.addColorStop(0,"rgba(10,16,24,0.38)");gr.addColorStop(0.6,"rgba(10,16,24,0.14)");gr.addColorStop(1,"rgba(10,16,24,0)");
    g.fillStyle=gr;g.fillRect(0,0,64,64);
  }
  shadowMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false});
  shadowGeo=new THREE.PlaneGeometry(1.25,1.25);
  shadowGeo.rotateX(-Math.PI/2);
}

function mkPlayerSprite(line1,line2,opts){
  opts=opts||{};
  const c=document.createElement("canvas");
  const g=c.getContext("2d");
  const f1=opts.center?"700 32px 'IBM Plex Sans KR',sans-serif":"700 26px 'IBM Plex Sans KR',sans-serif";
  const f2="500 18px 'IBM Plex Sans KR',sans-serif";
  let w=opts.center?64:180;
  if(g){
    g.font=f1;const w1=g.measureText(line1).width;
    g.font=f2;const w2=line2?g.measureText(line2).width:0;
    w=Math.max(opts.center?54:120,Math.ceil(Math.max(w1,w2))+(opts.center?24:30));
  }
  const h=line2?68:46;
  c.width=w;c.height=h;
  if(g){
    g.fillStyle=opts.bg||"rgba(18,26,38,0.84)";
    g.beginPath();
    if(g.roundRect)g.roundRect(1,1,w-2,h-2,12);else g.rect(1,1,w-2,h-2);
    g.fill();
    g.strokeStyle=opts.border||"rgba(255,255,255,0.22)";g.lineWidth=2;g.stroke();
    g.font=f1;g.fillStyle=opts.c1||"#f8fafc";g.textBaseline="middle";
    if(opts.center){
      g.textAlign="center";
      g.fillText(line1,w/2,line2?22:h/2+1);
      if(line2){g.font=f2;g.fillStyle=opts.c2||"#fcd34d";g.fillText(line2,w/2,50);}
    }else{
      g.textAlign="left";
      g.fillText(line1,14,line2?22:h/2);
      if(line2){g.font=f2;g.fillStyle=opts.c2||"#fcd34d";g.fillText(line2,14,50);}
    }
  }
  const tex=new THREE.CanvasTexture(c);
  if(THREE.SRGBColorSpace)tex.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:true,depthWrite:false,transparent:true}));
  const sc=opts.scale||0.82;
  sp.scale.set((w/h)*sc,sc,1);
  sp.renderOrder=11;
  sp.userData.informationLabel=true;
  return sp;
}

function disposeSprite(sp){
  if(!sp)return;
  try{if(sp.parent)sp.parent.remove(sp);}catch(_){}
  try{sp.material&&sp.material.map&&sp.material.map.dispose();}catch(_){}
  try{sp.material&&sp.material.dispose();}catch(_){}
}

function popEmote(target,emoji,sec){
  if(!target||!target.obj||!window.THREE)return;
  const rec=tagPool.get(target);if(!rec)return;
  if(rec.emote)disposeSprite(rec.emote);
  const inv=1/(target.obj.scale.x||1);
  const sp=mkPlayerSprite(emoji,"",{bg:"rgba(15,23,42,0.85)",border:"rgba(125,211,252,0.6)",scale:0.62,center:true});
  sp.scale.multiplyScalar(inv);
  sp.position.y=(target.isCat?2.15:3.55)*inv;
  target.obj.add(sp);
  rec.emote=sp;rec.emoteT=sec||2.4;
}

/* ───────── 3D 영혼 도약 이펙트 ───────── */
function makeSoulFx(){
  const grp=new THREE.Group();
  const orb=new THREE.Mesh(new THREE.SphereGeometry(0.42,14,12),new THREE.MeshBasicMaterial({transparent:true,opacity:0.95}));
  grp.add(orb);
  const trail=[];
  for(let i=0;i<7;i++){
    const m=new THREE.Mesh(new THREE.SphereGeometry(0.22-i*0.022,8,8),new THREE.MeshBasicMaterial({color:i%2?0x7dd3fc:0xc084fc,transparent:true,opacity:0.75-i*0.09}));
    grp.add(m);trail.push(m);
  }
  const ring=new THREE.Mesh(new THREE.RingGeometry(0.4,0.85,24),new THREE.MeshBasicMaterial({transparent:true,opacity:0.85,side:THREE.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;
  G.scene.add(ring,grp);
  return {grp,orb,trail,ring,t:0,dur:0.46};
}
function spawnSoulLeap(x0,y0,z0,x1,y1,z1,colHex){
  if(!G||!G.scene||!window.THREE)return;
  // 효과 도중 연쇄 빙의나 복귀가 들어오면 같은 한 벌을 새 출발점에서 다시 쓴다.
  if(!soulFx)soulFx=makeSoulFx();
  const {orb,trail,ring}=soulFx;
  soulFx.t=0;soulFx.p0=[x0,y0+1.4,z0];soulFx.p1=[x1,y1+1.4,z1];
  orb.position.set(...soulFx.p0);orb.scale.setScalar(1.2);
  for(const m of trail)m.position.copy(orb.position);
  orb.material.color.setHex(colHex||0x38bdf8);
  ring.material.color.copy(orb.material.color);ring.material.opacity=0.85;
  ring.position.set(x1,y1+0.12,z1);ring.scale.setScalar(1);
  if(flashEl){flashEl.classList.add("on");setTimeout(()=>flashEl&&flashEl.classList.remove("on"),380);}
}

/* ───────── 원래 내 몸 자율 대기 껍질(Vessel) ───────── */
function createOriginalShell(x,z,yaw,kind,opt){
  if(!G||!G.scene||!window.THREE)return null;
  ensureShared3D();
  const root=new THREE.Group();
  let body=null,dispose=null;
  const A=window.ASSETS;
  try{
    if(A&&A.NONHUMAN&&A.NONHUMAN[kind]){
      const nh=A.NONHUMAN[kind];
      body=nh.build();dispose=nh.dispose;
      body.rotation.y=nh.rotY||0;body.scale.setScalar(nh.size*(nh.objScale||0.5));
    }else if(A&&A.makePerson){
      body=A.makePerson(kind||"fresh",opt||{},777);dispose=A.disposeCharacter;
    }
  }catch(_){}
  if(!body&&G.person){body=G.person("#e9776b");dispose=null;}
  if(body)root.add(body);
  const ring=new THREE.Mesh(sharedRingGeo,ringMats.shell);ring.position.y=0.07;root.add(ring);
  const tag=mkPlayerSprite("💤 "+tr(L("원래 내 몸","My Body")),tr(L("E / G 복귀","Press E or G")),{bg:"rgba(30,20,56,0.88)",border:"rgba(167,139,250,0.75)",c1:"#ede9fe",c2:"#c4b5fd",scale:0.78,center:true});
  tag.position.y=2.65;root.add(tag);
  const y=T(()=>G.standingHeight(x,z),T(()=>G.hAt(x,z),0));
  root.position.set(x,y,z);root.rotation.y=yaw||0;
  G.scene.add(root);
  return {root,body,dispose,ring,tag,x,z,yaw:yaw||0,t:0};
}

// 완전히 쓰임이 끝난 임시 몸만 대상이다. 공유 링과 대체 인형의 공용 도형은 건드리지 않는다.
function retireBody(body,dispose){
  if(!dispose){window.ASSETS?.forget?.(body);return;}
  dispose(body);
  // 다음 아바타 후보 갱신에서 재사용 대기 없이 빼도록 한다.
  if(body.userData?.rig)body.userData.rig=null;
}

function removeShell(sh){
  if(!sh)return;
  try{if(sh.tag)disposeSprite(sh.tag);}catch(_){}
  sh.root.removeFromParent();
  if(sh.body&&sh.body.parent===sh.root){
    sh.root.remove(sh.body);
    retireBody(sh.body,sh.dispose);
  }
}

/* ───────── 플레이어 외형 빙의/복구 ───────── */
function findOrigMeTag(){
  if(!G||!G.P||!G.P.obj)return null;
  return G.P.obj.children.find(c=>c&&c.isSprite&&c!==possessTag&&c.userData&&c.userData.informationLabel)||null;
}

function setPossessPlayerTag(prof){
  if(possessTag){disposeSprite(possessTag);possessTag=null;}
  if(!G||!G.P||!G.P.obj)return;
  const mt=findOrigMeTag();
  if(prof){
    if(mt)mt.visible=false;
    const inv=1/(G.P.obj.scale.x||1);
    const sub=`${tr(prof.yrTxt)}Lv.${prof.lv} ${prof.roleLabel}`;
    possessTag=mkPlayerSprite(`👻 [${tr(L("빙의","Possessed"))}] ${prof.name}`,sub,{bg:"rgba(12,32,54,0.92)",border:"rgba(56,189,248,0.88)",c1:"#e0f2fe",c2:"#7dd3fc",scale:0.86});
    possessTag.scale.multiplyScalar(inv);
    possessTag.position.y=(prof.arch==="cat"?1.65:2.72)*inv;
    G.P.obj.add(possessTag);
  }else if(mt){
    mt.visible=true;
  }
}

function applyPossessedBody(target){
  const A=window.ASSETS;
  if(!G||!G.P||!G.P.obj)return;
  const P=G.P;
  function install(model,kind){
    const obj=P.obj,previous=obj.userData.model;
    obj.add(model);obj.userData.model=model;obj.userData.kind=kind;A.stats.player=kind;
    if(previous){
      obj.remove(previous);
      if(previous===active.body)retireBody(previous,A.disposeCharacter);
      else if(!A.releasePlayerLook?.(previous))A.forget?.(previous);
    }
    active.body=model;
  }
  if(target.isCat){
    if(A&&A.NONHUMAN&&A.NONHUMAN.cat){
      const catArt=T(()=>window.NpcArt&&NpcArt.artOf?NpcArt.artOf(target):null,null);
      P.obj.scale.setScalar(A.NONHUMAN.cat.objScale||0.5);
      const fur=(catArt&&catArt.fur)||target.color||"#f3a64a";
      const cname=(catArt&&catArt.calico)?"삼색":(target.name||"치즈");/*i18n-skip*/
      const m=A.buildCat?A.buildCat(fur,cname):A.NONHUMAN.cat.build();
      if(catArt&&window.NpcArt&&NpcArt.applyCatArtTo)NpcArt.applyCatArtTo(m,catArt);
      m.rotation.y=-Math.PI/2;
      m.scale.setScalar((A.NONHUMAN.cat.size||1.5)/(P.obj.scale.x||0.5));
      install(m,"cat");
    }
  }else{
    const kind=(target.obj&&target.obj.userData&&target.obj.userData.kind)||target.arch||"fresh";
    const look=(window.NpcArt&&NpcArt.lookOf?NpcArt.lookOf(target):null)||target._look||(window.NPCLooks&&NPCLooks.lookOf?NPCLooks.lookOf(target):null)||{};
    if(A&&A.makePerson){
      P.obj.scale.setScalar(1);
      const m=A.makePerson(kind,look,1000+(target.id||0)*7919);
      install(m,kind);
    }
  }
  if(P.obj.userData.halo&&P.obj.userData.halo.material&&P.obj.userData.halo.material.color){
    P.obj.userData.halo.material.color.setHex(0x38bdf8);
  }
}

function refreshBody(target){
  if(!active)return false;
  if(target&&active.target!==target)return false;
  active.prof=profileOf(active.target);
  applyPossessedBody(active.target);
  setPossessPlayerTag(active.prof);
  syncBar();
  return true;
}
API.refreshBody=refreshBody;

function restoreOriginalBody(st){
  const A=window.ASSETS;
  if(!G||!G.P||!G.P.obj)return;
  const P=G.P;
  setPossessPlayerTag(null);
  if(P.obj.userData.halo&&P.obj.userData.halo.material&&P.obj.userData.halo.material.color){
    P.obj.userData.halo.material.color.setHex(st.origHaloCol||0xe9776b);
  }
  if(A&&origSetPlayerLook){
    try{origSetPlayerLook.call(A,st.origKind||"fresh");}catch(_){}
    if(st.body&&P.obj.userData.model!==st.body)retireBody(st.body,A.disposeCharacter);
  }else{
    P.obj.scale.setScalar(st.origScale||1);
  }
}

function wakeHostAt(target,x,z,yaw){
  if(!target)return;
  target._possessed=false;
  const y=T(()=>G.standingHeight(x,z),T(()=>G.hAt(x,z),0));
  target.x=x;target.z=z;
  if(target.obj){
    target.obj.position.set(x,y,z);
    if(yaw!=null)target.obj.rotation.y=target.isCat?(yaw-Math.PI/2):yaw;
    target.obj.visible=true;
  }
  if(!target.isCat){
    target.vis=true;target.loc=null;target.dest="WANDER";target.path=[];
    const wakeLines=[
      tr(L("어...? 내가 여기까지 걸어왔었나? 기분 상쾌하네!","Huh...? Did I walk all the way here? Feeling weirdly refreshed!")),
      tr(L("방금 엄청 생생한 꿈 꾼 것 같은데... 기분 좋다!","Felt like a super vivid daydream... nice!")),
      tr(L("어라, 방금 뭔가 반짝 스쳐 지나간 느낌인데?","Whoa, did something sparkly just whoosh past me?"))
    ];
    try{G.say&&G.say(target,wakeLines[Math.floor(Math.random()*wakeLines.length)]);}catch(_){}
  }else{
    target.tx=x+(Math.random()-0.5)*14;target.tz=z+(Math.random()-0.5)*14;target.nap=0;
  }
}

/* ───────── 핵심 액션: 빙의하기 / 연쇄 빙의 / 원래 몸 복귀 ───────── */
function possess(target){
  if(!G||!target)return false;
  if(G.P.inside||G.P.riding){K.toast(L("야외에서 걸어 다닐 때 빙의할 수 있어요","Possess works while walking outdoors"));return false;}
  if(window.SnupiLab&&SnupiLab.isOpen&&SnupiLab.isOpen())return false;
  if(active&&active.target===target)return false;

  const P=G.P;
  const prof=profileOf(target);
  const fromX=P.x,fromZ=P.z,fromY=T(()=>G.standingHeight(fromX,fromZ),0);
  const toX=target.x,toZ=target.z,toY=T(()=>G.standingHeight(toX,toZ),0);

  let st;
  if(!active){
    const A=window.ASSETS;
    const origKind=(A&&A.stats&&A.stats.player)||"fresh";
    const origOpt=origPlayerOpt?T(()=>origPlayerOpt(),null):null;
    const origHaloCol=(P.obj&&P.obj.userData&&P.obj.userData.halo&&P.obj.userData.halo.material&&P.obj.userData.halo.material.color)?P.obj.userData.halo.material.color.getHex():0xe9776b;
    const shell=createOriginalShell(fromX,fromZ,P.yaw,origKind,origOpt);
    st={
      target,prof,
      origKind,origScale:P.obj?P.obj.scale.x:1,origOpt,origHaloCol,
      origPos:[fromX,fromZ],origYaw:P.yaw,
      origRole:T(()=>window.__rpg&&__rpg.role,"student"),
      shell,chainCount:1,specialCd:0,reactCd:0,startedAt:Date.now()
    };
  }else{
    // 연쇄 빙의! 이전 숙주는 현재 위치에서 상쾌하게 깨어남
    const prev=active.target;
    wakeHostAt(prev,fromX,fromZ,P.yaw);
    st=active;
    st.target=target;st.prof=prof;
    st.chainCount=(st.chainCount||1)+1;
    st.specialCd=0;st.reactCd=0;
  }

  active=st;
  // 대상 NPC 원본 숨김 (클론 방지)
  target._possessed=true;
  if(!target.isCat){target.vis=false;target.path=[];target.dest=null;}
  if(target.obj)target.obj.visible=false;
  // 플레이어 위치/외형/이름표 전환
  P.x=toX;P.z=toZ;P.mt=null;P.route=[];
  if(target.obj)P.yaw=target.isCat?(target.obj.rotation.y+Math.PI/2):target.obj.rotation.y;
  applyPossessedBody(target);
  setPossessPlayerTag(prof);
  spawnSoulLeap(fromX,fromY,fromZ,toX,toY,toZ,prof.meta.ring);

  // 신분별 실전 버프 부여
  if(window.Skills&&Skills.addBuff){
    T(()=>Skills.addBuff("npcpossess:body",prof.meta.buff,300,1,"👻",tr(prof.meta.perk)));
  }

  // 도감 & 보상 기록
  const data=S();
  data.totalPossess=(data.totalPossess||0)+1;
  if(st.chainCount>(data.maxChain||0))data.maxChain=st.chainCount;
  const firstArch=!data.archs.includes(prof.arch);
  const firstNpc=!data.seenIds.includes(prof.key);
  if(firstArch)data.archs.push(prof.arch);
  if(firstNpc)data.seenIds.push(prof.key);
  data.log.unshift({key:prof.key,name:prof.name,arch:prof.arch,thought:tr(prof.thought),day:K.day()});
  if(data.log.length>24)data.log.pop();

  if(firstArch){
    const r=K.grant("possess","arch_"+prof.arch,{xp:35,money:1500,rep:1,why:L("새 신분 빙의","New Archetype Possession")});
    K.toast(L("👻 새 신분 빙의 달성! {s} ({#}/8) {s}","👻 New Archetype Possessed! {s} ({#}/8) {s}",prof.roleLabel,data.archs.length,K.gotTxt(r)));
  }else if(firstNpc){
    const r=K.grant("possess","npc_"+prof.key,{xp:15,rep:1,why:L("첫 빙의 인연","First Soul Link")});
    K.toast(L("👻 {s}의 몸에 빙의했습니다! ({s})","👻 Possessed {s}! ({s})",prof.name,K.gotTxt(r)||tr(prof.meta.perk)));
  }else{
    K.toast(st.chainCount>=2
      ?L("⚡ {s}에게 연쇄 빙의! ({#}연쇄)","⚡ Chain-Possessed {s}! ({#}x chain)",prof.name,st.chainCount)
      :L("👻 {s}({s})의 몸에 빙의했습니다!","👻 Possessed {s} ({s})!",prof.name,prof.roleLabel));
  }

  // 8대 신분 완주 마일스톤
  if(data.archs.length>=ARCH_KEYS.length&&!data.doneTitle){
    data.doneTitle=true;
    try{window.Titles&&Titles.grant&&Titles.grant("soul_walker",L("관악의 영혼 산책자","Gwanak Soul Walker"));}catch(_){}
    try{window.DormRoom&&DormRoom.give&&DormRoom.give("mirror",true);}catch(_){}
    K.toast(L("🌟 8대 신분 빙의 완주! 칭호 「관악의 영혼 산책자」 획득!","🌟 All 8 Archetypes Possessed! Earned title 'Gwanak Soul Walker'!"));
  }
  ST.save();
  K.snd("good");
  try{const c=$("card");if(c&&!c.hidden)G.closeCard();}catch(_){}
  syncBar();
  return true;
}
API.possess=possess;

function release(opts){
  if(!active)return false;
  opts=opts||{};
  const st=active;
  active=null;
  const P=G.P;
  const curX=P.x,curZ=P.z,curY=T(()=>G.standingHeight(curX,curZ),0);

  // 숙주 NPC 깨우기
  const offA=P.yaw+Math.PI*0.65;
  const hx=curX+(opts.stayHere?Math.sin(offA)*1.3:0);
  const hz=curZ+(opts.stayHere?Math.cos(offA)*1.3:0);
  wakeHostAt(st.target,hx,hz,P.yaw);

  // 원래 몸 껍질 제거 & 위치 복귀
  const destX=opts.stayHere?curX:(st.shell?st.shell.x:st.origPos[0]);
  const destZ=opts.stayHere?curZ:(st.shell?st.shell.z:st.origPos[1]);
  const destY=T(()=>G.standingHeight(destX,destZ),0);
  removeShell(st.shell);
  if(!opts.skipRestore)restoreOriginalBody(st);

  if(!opts.stayHere&&!opts.skipMove){
    P.x=destX;P.z=destZ;P.yaw=st.origYaw||0;P.mt=null;P.route=[];
  }
  spawnSoulLeap(curX,curY,curZ,P.x,destY,P.z,0xa78bfa);
  K.snd("click");
  if(!opts.silent)K.toast(L("✨ 원래 내 몸으로 돌아왔어요!","✨ Returned to your original body!"));
  syncBar();
  return true;
}
API.release=release;

function doSpecial(){
  if(!active||!G)return false;
  if(active.specialCd>0){
    K.toast(L("잠시 뒤 다시 쓸 수 있어요 ({#}초)","Ready again in {#}s",Math.ceil(active.specialCd)));
    return false;
  }
  active.specialCd=10;
  const {prof,target}=active;
  const P=G.P;
  // 플레이어 위에 말풍선 + 3D 오라 파동
  spawnSoulLeap(P.x,T(()=>G.standingHeight(P.x,P.z),0),P.z,P.x,T(()=>G.standingHeight(P.x,P.z),0)+1.6,P.z,prof.meta.ring);
  K.toast(tr(prof.meta.actMsg));
  K.snd("good");
  // 체력 소폭 회복 + 근처 NPC들이 박수/하트 반응!
  P.st=Math.min(100,(P.st||0)+(prof.arch==="staff"?12:6));
  const nearN=(G.npcs||[]).filter(n=>n.vis&&!n._possessed&&Math.hypot(n.x-P.x,n.z-P.z)<16);
  nearN.slice(0,3).forEach((n,i)=>{
    setTimeout(()=>{
      if(!n.vis)return;
      popEmote(n,prof.arch==="cat"?"😻":prof.arch==="prof"?"🙇":"👏",2.8);
      if(i===0&&G.say){
        const r=prof.meta.reacts[Math.floor(Math.random()*prof.meta.reacts.length)];
        G.say(n,tr(r).replace("{s}",prof.name));
      }
    },180+i*240);
  });
  syncBar();
  return true;
}
API.doSpecial=doSpecial;

/* ───────── 속마음 카드 & 영혼 레이더 / 빙의 도감 허브 ───────── */
function openInner(){
  if(!active||!G)return;
  const {prof,target}=active;
  let schedHtml="";
  if(!target.isCat&&target.sched&&target.sched.length){
    const items=target.sched.slice(0,5).map(s=>{
      const lb=s.b==="WANDER"?tr(L("캠퍼스 산책","Campus Stroll")):s.b==="LUNCH"?tr(L("점심 식사","Lunch")):(s.b&&s.b.label?s.b.label:tr(L("이동","Travel")));
      return `<li>${String(Math.floor(s.h0)).padStart(2,"0")}:00 ~ ${String(Math.floor(s.h1)).padStart(2,"0")}:00  <b>${E(lb)}</b></li>`;
    }).join("");
    schedHtml=`<h4 style="margin:10px 0 4px">${E(L("📅 오늘의 일정","📅 Today's Schedule"))}</h4><ul style="margin:0;padding-left:18px;font-size:13px">${items}</ul>`;
  }
  const pUrl=T(()=>window.NpcArt&&NpcArt.portraitURL?NpcArt.portraitURL(target):"","");
  const html=`
    <div style="display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:10px;background:rgba(56,189,248,.12);border:1px solid rgba(56,189,248,.35)">
      ${pUrl?`<img src="${pUrl}" alt="${E(prof.name)}" style="width:62px;height:62px;border-radius:10px;flex:none">`:""}
      <div style="min-width:0">
        <div style="font-weight:700;color:#7dd3fc">${prof.meta.i} ${E(prof.name)} <span style="font-weight:400;opacity:.85">(${E(tr(prof.yrTxt))}Lv.${prof.lv} ${E(prof.roleLabel)})</span></div>
        <div style="font-size:12.5px;opacity:.85;margin-top:3px">${E(L("캠퍼스 별명","Campus Handle"))}: @${E(prof.handle)} | ${E(tr(prof.meta.perk))}</div>
      </div>
    </div>
    <p style="margin:10px 0;font-size:14px;line-height:1.6">💭 <i>“${E(tr(prof.thought))}”</i></p>
    ${schedHtml}`;
  K.card(`👻 ${prof.name}`,L("빙의 중인 영혼의 속마음","Inner Thoughts of Possessed Host"),html);
  K.act(`✨ ${tr(prof.meta.actN)}`,()=>{G.closeCard();doSpecial();},true);
  if(window.NpcArt&&NpcArt.openStudio){
    K.act(L("🎨 이 몸 외형 꾸미기","🎨 Style This Body"),()=>{G.closeCard();NpcArt.openStudio(target);});
  }
  K.act(L("↩️ 원래 몸으로 복귀","↩️ Return to Original Body"),()=>{G.closeCard();release();});
  K.act(L("📍 이 자리에서 복귀","📍 Release Right Here"),()=>{G.closeCard();release({stayHere:true});});
  K.act(L("닫기","Close"),G.closeCard);
}
API.openInner=openInner;

function openHub(tab){
  if(!G)return;
  const curTab=tab||"radar";
  const data=S();
  const P=G.P;
  const nav=`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
    <button type="button" data-npt="radar" class="${curTab==="radar"?"pri":""}">📡 ${E(L("주변 유저형 NPC 레이더","Nearby NPC Radar"))}</button>
    <button type="button" data-npt="dex" class="${curTab==="dex"?"pri":""}">📖 ${E(L("빙의 도감 ({#}/8)","Possession Codex ({#}/8)",data.archs.length))}</button>
    <button type="button" data-npt="opt" class="${curTab==="opt"?"pri":""}">⚙️ ${E(L("표시 설정","Display Options"))}</button>
  </div>`;

  let body="";
  if(curTab==="radar"){
    const list=[...(G.npcs||[]).filter(n=>n.vis&&!n._possessed),...(G.CATS||[]).filter(c=>!c._possessed)]
      .map(t=>({t,prof:profileOf(t),d:Math.hypot(t.x-P.x,t.z-P.z)}))
      .sort((a,b)=>a.d-b.d).slice(0,8);
    if(!list.length){
      body=`<p class="note">${E(L("지금 주변 야외에 돌아다니는 NPC가 잠시 보이지 않아요. 조금 걷거나 잠시 기다려 보세요!","No roaming NPCs visible outdoors nearby right now. Walk a little or wait a moment!"))}</p>`;
    }else{
      const hasArt=!!(window.NpcArt&&NpcArt.openStudio);
      body=`<div style="display:flex;flex-direction:column;gap:7px">`+list.map(({t,prof,d},idx)=>{
        const canNow=d<=22;
        const thumb=hasArt&&NpcArt.portraitURL?NpcArt.portraitURL(t):"";
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 9px;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)">
          <div style="display:flex;align-items:center;gap:8px;min-width:0">
            ${thumb?`<img src="${thumb}" alt="${E(prof.name)}" style="width:42px;height:42px;border-radius:8px;flex:none">`:""}
            <div style="min-width:0">
              <div style="font-weight:700">${prof.meta.i} ${E(prof.name)} <span style="font-size:12px;color:#fcd34d">${E(tr(prof.yrTxt))}Lv.${prof.lv} ${E(prof.roleLabel)}</span></div>
              <div style="font-size:12px;opacity:.8">${E(prof.status)} (${Math.round(d)}m)</div>
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-shrink:0">
            ${hasArt?`<button type="button" data-npart="${idx}" title="${E(tr(L("아트웍 꾸미기","Style Artwork")))}">🎨</button>`:""}
            <button type="button" data-npgo="${idx}">${E(L("🧭 이동","🧭 Walk"))}</button>
            <button type="button" data-nppos="${idx}" class="${canNow?"pri":""}">👻 ${E(canNow?L("빙의","Possess"):L("가서 빙의","Go & Possess"))}</button>
          </div>
        </div>`;
      }).join("")+`</div>`;
    }
    K.card(L("👻 영혼 빙의 & 유저형 NPC","👻 Soul Possession & Living NPCs"),
      active?L("현재 빙의 중: {s}","Currently Possessing: {s}",active.prof.name):L("단축키 G로 가까운 NPC에 즉시 빙의할 수 있어요","Press G near any NPC to possess instantly"),nav+body);
    const cb=$("cbody");
    if(cb){
      cb.querySelectorAll("[data-npt]").forEach(b=>b.onclick=()=>openHub(b.dataset.npt));
      cb.querySelectorAll("[data-npart]").forEach(b=>b.onclick=()=>{
        const row=list[+b.dataset.npart];if(!row)return;
        G.closeCard();
        if(window.NpcArt&&NpcArt.openStudio)NpcArt.openStudio(row.t);
      });
      cb.querySelectorAll("[data-npgo]").forEach(b=>b.onclick=()=>{
        const row=list[+b.dataset.npgo];if(!row)return;
        G.closeCard();G.walkTo(row.t.x,row.t.z);
        K.toast(L("🧭 {s} 쪽으로 이동합니다","🧭 Walking toward {s}",row.prof.name));
      });
      cb.querySelectorAll("[data-nppos]").forEach(b=>b.onclick=()=>{
        const row=list[+b.dataset.nppos];if(!row)return;
        G.closeCard();
        if(row.d<=22){possess(row.t);}
        else{
          G.walkTo(row.t.x,row.t.z);
          K.toast(L("🧭 {s}에게 다가갑니다. 가까워지면 G 키로 빙의하세요!","🧭 Heading to {s}. Press G once nearby!",row.prof.name));
        }
      });
    }
  }else if(curTab==="dex"){
    const cards=ARCH_KEYS.map(k=>{
      const M=ARCH_META[k],got=data.archs.includes(k);
      return `<div style="padding:8px 10px;border-radius:10px;background:${got?"rgba(56,189,248,.14)":"rgba(255,255,255,.04)"};border:1px solid ${got?"rgba(56,189,248,.45)":"rgba(255,255,255,.1)"};opacity:${got?1:0.55}">
        <div style="font-weight:700">${M.i} ${E(tr(M.label))} ${got?"✅":"🔒"}</div>
        <div style="font-size:11.5px;opacity:.85;margin-top:2px">${E(tr(M.perk))}</div>
        <div style="font-size:11.5px;color:#7dd3fc;margin-top:2px">✨ ${E(tr(M.actN))}</div>
      </div>`;
    }).join("");
    const logs=data.log.slice(0,5).map(x=>`<div style="font-size:12px;opacity:.85;margin-top:4px">👻 <b>${E(x.name)}</b> — “${E(x.thought)}”</div>`).join("");
    body=`<div style="font-size:12.5px;margin-bottom:8px;opacity:.9">${E(L("누적 빙의 {#}회 | 만난 고유 영혼 {#}명 | 최대 연쇄 {#}회","Total Possessions: {#} | Unique Souls: {#} | Max Chain: {#}",data.totalPossess,data.seenIds.length,data.maxChain))}</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:7px">${cards}</div>
      ${logs?`<h4 style="margin:12px 0 4px">${E(L("최근 빙의 기억","Recent Soul Memories"))}</h4>${logs}`:""}`;
    K.card(L("📖 관악 영혼 빙의 도감","📖 Gwanak Soul-Link Codex"),L("8대 신분 모두 빙의하면 특별 칭호를 얻어요","Possess all 8 archetypes for a special title"),nav+body);
    const cb=$("cbody");if(cb)cb.querySelectorAll("[data-npt]").forEach(b=>b.onclick=()=>openHub(b.dataset.npt));
  }else{
    body=`<div style="display:flex;flex-direction:column;gap:10px;padding:6px 2px">
      <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="npOptTags" ${data.showTags?"checked":""}> <span>${E(L("돌아다니는 NPC 위에 유저형 이름표 & 발밑 링 표시","Show player-style nametags & ground rings on roaming NPCs"))}</span></label>
      <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="npOptLive" ${data.lively?"checked":""}> <span>${E(L("캠퍼스 주변 활기찬 산책 NPC 자동 유지 & 이모트 반응","Keep campus streets lively with expressive roaming NPCs"))}</span></label>
      <p class="note">${E(L("단축키 안내: NPC 근처에서 G 키 = 즉시 빙의 / 연쇄 빙의, Shift+G = 원래 몸 복귀 또는 빙의 레이더 열기","Shortcuts: Press G near any NPC to Possess / Chain-Possess, Shift+G to Return or open Radar"))}</p>
    </div>`;
    K.card(L("⚙️ 유저형 NPC 표시 설정","⚙️ Living NPC Display Settings"),"",nav+body);
    const cb=$("cbody");
    if(cb){
      cb.querySelectorAll("[data-npt]").forEach(b=>b.onclick=()=>openHub(b.dataset.npt));
      const tChk=$("npOptTags"),lChk=$("npOptLive");
      if(tChk)tChk.onchange=()=>{data.showTags=tChk.checked;ST.save();if(!data.showTags)clearAllTags();};
      if(lChk)lChk.onchange=()=>{data.lively=lChk.checked;ST.save();};
    }
  }
  if(active){
    K.act(L("💭 현재 빙의 속마음","💭 Current Host Thoughts"),()=>openInner(),true);
    K.act(L("↩️ 원래 몸 복귀","↩️ Return to Body"),()=>{G.closeCard();release();});
  }
  K.act(L("닫기","Close"),G.closeCard);
}
API.openHub=openHub;

/* ───────── HUD & CSS ───────── */
function ensureHUD(){
  if(hudWrap)return;
  if(!$("np-css")){
    const st=document.createElement("style");st.id="np-css";
    st.textContent=`
#np-bar{position:fixed;top:56px;left:50%;transform:translateX(-50%);z-index:48;display:none;align-items:center;gap:7px;flex-wrap:wrap;max-width:94vw;padding:6px 12px;border-radius:14px;background:rgba(12,26,46,.88);backdrop-filter:blur(8px);border:1.5px solid rgba(56,189,248,.65);box-shadow:0 8px 26px rgba(0,0,0,.38);color:#e0f2fe;font-size:12.5px}
#np-bar.on{display:flex}
#np-bar b{color:#7dd3fc}
#np-bar img.np-ava{width:28px;height:28px;border-radius:7px;object-fit:cover;border:1px solid rgba(125,211,252,.6);vertical-align:middle}
#np-bar button{font:inherit;font-size:12px;font-weight:600;padding:4px 9px;border-radius:9px;border:1px solid rgba(125,211,252,.35);background:rgba(56,189,248,.16);color:#f0f9ff;cursor:pointer}
#np-bar button:hover{background:rgba(56,189,248,.32)}
#np-bar button.ret{background:#7c3aed;border-color:#a78bfa;color:#fff}
#np-near{position:fixed;bottom:78px;right:14px;z-index:47;display:none;align-items:center;gap:6px;padding:7px 12px;border-radius:12px;background:rgba(14,24,40,.86);backdrop-filter:blur(8px);border:1px solid rgba(56,189,248,.55);color:#e0f2fe;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.35)}
#np-near.on{display:flex}
#np-near .np-tap,#np-near .np-who{display:none}
body.phone #np-near{
  --z:var(--ui-scale,1);
  bottom:calc(var(--ph-leftb,230px) - 54px);left:calc(var(--ph-sl) + 58px);right:auto;
  width:clamp(64px,calc(100vw - var(--ph-sl) - 62px - (162px + env(safe-area-inset-right,0px)) * var(--z)),130px);
  min-height:44px;box-sizing:border-box;flex-direction:column;justify-content:center;
  padding:4px 2px;gap:2px;font-size:12px;line-height:1.15
}
body.phone #np-near .np-wide{display:none}
body.phone #np-near .np-tap,body.phone #np-near .np-who{display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.phone #np-near .np-who{color:#bae6fd;font-size:11px;font-weight:500}
body.phone #np-near .np-who:empty{display:none}
body.phone.ph-land #np-near{left:46%;transform:translateX(-50%);bottom:calc((var(--hud-bar-h) + 16px + var(--ph-sb)) * var(--z));width:min(148px,20vw)}
html body.phone:not(.ph-land):has(#np-near.on) #hx-ctx{bottom:max(30.9%,calc(var(--ph-leftb,230px) / var(--ui-scale,1)))!important}
body.phone.ph-sheet #np-near,body.phone.ph-ride-open #np-near,body.phone.ph-battle #np-near{display:none}
#np-near:hover{background:rgba(30,58,95,.92)}
#np-flash{position:fixed;inset:0;z-index:115;pointer-events:none;opacity:0;transition:opacity .32s;background:radial-gradient(circle at center,rgba(56,189,248,0) 45%,rgba(56,189,248,.34) 82%,rgba(167,139,250,.45) 100%)}
#np-flash.on{opacity:1}`;
    document.head.appendChild(st);
  }
  hudWrap=document.createElement("div");
  barEl=document.createElement("div");barEl.id="np-bar";
  barEl.innerHTML=`<span id="npBarTxt" style="display:flex;align-items:center;gap:6px"></span>
    <button type="button" id="npActBtn"></button>
    <button type="button" id="npArtBtn">🎨 ${E(L("꾸미기","Style"))}</button>
    <button type="button" id="npMindBtn">💭 ${E(L("속마음","Thoughts"))}</button>
    <button type="button" id="npRetBtn" class="ret">↩️ ${E(L("원래 몸 복귀","Return"))}</button>`;
  nearEl=document.createElement("button");nearEl.type="button";nearEl.id="np-near";
  nearLabel=document.createElement("span");nearLabel.className="np-wide";
  nearAction=document.createElement("span");nearAction.className="np-tap";
  nearName=document.createElement("span");nearName.className="np-who";
  nearEl.append(nearLabel,nearAction,nearName);
  flashEl=document.createElement("div");flashEl.id="np-flash";
  document.body.append(barEl,nearEl,flashEl);

  $("npActBtn").onclick=()=>doSpecial();
  $("npArtBtn").onclick=()=>{if(active&&window.NpcArt&&NpcArt.openStudio)NpcArt.openStudio(active.target);};
  $("npMindBtn").onclick=()=>openInner();
  $("npRetBtn").onclick=()=>release();
  nearEl.onclick=()=>{
    if(active&&active.shell&&Math.hypot(G.P.x-active.shell.x,G.P.z-active.shell.z)<5.5){release();return;}
    if(nearTarget)possess(nearTarget);
  };
}

function syncBar(){
  if(!barEl)return;
  if(!active){barEl.classList.remove("on");return;}
  barEl.classList.add("on");
  const {prof,chainCount,target}=active;
  const tEl=$("npBarTxt"),aEl=$("npActBtn"),artBtn=$("npArtBtn");
  const thumb=T(()=>window.NpcArt&&NpcArt.portraitURL?NpcArt.portraitURL(target):"","");
  if(tEl)tEl.innerHTML=`${thumb?`<img class="np-ava" src="${thumb}" alt="${E(prof.name)}">`:""}👻 <b>${E(prof.name)}</b> <span style="opacity:.85">(${E(tr(prof.yrTxt))}Lv.${prof.lv} ${E(prof.roleLabel)}${chainCount>=2?` | ${chainCount}x`:""})</span>`;
  if(aEl)aEl.textContent=`✨ ${tr(prof.meta.actN)}`;
  if(artBtn)artBtn.style.display=(window.NpcArt&&NpcArt.openStudio)?"":"none";
}

function clearAllTags(){
  for(const [t,rec] of tagPool.entries()){
    if(rec.sprite)disposeSprite(rec.sprite);
    if(rec.emote)disposeSprite(rec.emote);
    if(rec.ring&&rec.ring.parent)rec.ring.parent.remove(rec.ring);
    if(rec.shadow&&rec.shadow.parent)rec.shadow.parent.remove(rec.shadow);
  }
  tagPool.clear();
}

/* ───────── 매 프레임 업데이트: 유저형 NPC LOD, 활기찬 행동, 영혼 FX ───────── */
// 모든 호출부가 d<limit를 사용한다. 경계와 동점은 기존 거리와 순서를 유지한다.
function rangeBelow(dx,dz,limit){
  if(dx>=limit||dx<=-limit||dz>=limit||dz<=-limit)return limit;
  return Math.hypot(dx,dz);
}
function updateNPCVisuals(rdt){
  if(!G||!G.P||!window.THREE)return;
  const P=G.P;
  const photo=!!(window.FieldLink&&FieldLink.view);
  const snupiOpen=!!(window.SnupiLab&&SnupiLab.isOpen&&SnupiLab.isOpen());
  const artOpen=!!(window.NpcArt&&NpcArt.isOpen&&NpcArt.isOpen());
  const hideLabels=photo||snupiOpen||!S().showTags;

  // 1) 가장 가까운 빙의 대상 탐색 (사람 NPC + 교내 고양이 3마리)
  let best=null,bd=9.5;
  if(!P.inside&&!P.riding&&!snupiOpen){
    for(const n of (G.npcs||[])){
      if(!n.vis||n._possessed)continue;
      const d=rangeBelow(n.x-P.x,n.z-P.z,bd);
      if(d<bd){bd=d;best=n;}
    }
    for(const c of (G.CATS||[])){
      if(c._possessed)continue;
      const d=rangeBelow(c.x-P.x,c.z-P.z,bd);
      if(d<bd){bd=d;best=c;}
    }
  }
  nearTarget=best;

  // 근접 빙의 / 복귀 플로팅 버튼 업데이트
  if(nearEl){
    const cardOpenNow=$("card")&&!$("card").hidden;
    const nearShell=active&&active.shell&&Math.hypot(P.x-active.shell.x,P.z-active.shell.z)<5.5;
    if(!cardOpenNow&&!artOpen&&!P.inside&&!P.riding&&!photo&&!snupiOpen&&(nearShell||nearTarget)){
      const t=nearShell?null:nearTarget,mode=nearShell?"return":active?"chain":"enter";
      const lang=window.I18N?.lang,nick=t&&window.NpcArt?.artOf?T(()=>NpcArt.artOf(t).nick,""):"";
      const last=nearPrompt;
      if(!last||last.t!==t||last.mode!==mode||last.lang!==lang||last.nick!==nick||
         last.name!==t?.name||last.arch!==t?.arch||last.id!==t?.id||last.cat!==t?.isCat){
        if(!last)nearEl.classList.add("on");
        if(nearShell){
          nearLabel.textContent=`↩️ [G] ${tr(L("원래 내 몸으로 복귀","Return to Original Body"))}`;
        }else{
          const p=profileOf(t);
          nearLabel.textContent=active
            ?`⚡ [G] ${p.name} (${p.roleLabel}) ${tr(L("연쇄 빙의","Chain Possess"))}`
            :`👻 [G] ${p.name} (Lv.${p.lv} ${p.roleLabel}) ${tr(L("빙의하기","Possess"))}`;
        }
        nearEl.ariaLabel=nearLabel.textContent;
        nearAction.textContent=nearShell?tr(L("복귀","Return")):active?tr(L("연쇄","Chain")):tr(L("빙의","Possess"));
        nearName.textContent=t?.name||"";
        nearPrompt={t,mode,lang,nick,name:t?.name,arch:t?.arch,id:t?.id,cat:t?.isCat};
      }
    }else if(nearPrompt){
      nearPrompt=null;
      nearEl.classList.remove("on");
    }
  }

  // 2) 유저형 NPC 이름표 & 발밑 링 LOD 갱신 (0.28초 간격)
  lodT-=rdt;
  if(lodT<=0){
    lodT=0.28;
    ensureShared3D();
    const cands=[];
    if(!hideLabels){
      for(const n of (G.npcs||[])){
        if(!n.vis||n._possessed||!n.obj)continue;
        const d=rangeBelow(n.x-P.x,n.z-P.z,62);
        if(d<62)cands.push({t:n,d});
      }
      for(const c of (G.CATS||[])){
        if(c._possessed||!c.obj)continue;
        const d=rangeBelow(c.x-P.x,c.z-P.z,48);
        if(d<48)cands.push({t:c,d});
      }
      cands.sort((a,b)=>a.d-b.d);
    }
    const keep=new Set(cands.slice(0,16).map(x=>x.t));
    // 범위 밖 정리
    for(const [t,rec] of tagPool.entries()){
      if(!keep.has(t)){
        if(rec.sprite)disposeSprite(rec.sprite);
        if(rec.emote)disposeSprite(rec.emote);
        if(rec.ring&&rec.ring.parent)rec.ring.parent.remove(rec.ring);
        if(rec.shadow&&rec.shadow.parent)rec.shadow.parent.remove(rec.shadow);
        tagPool.delete(t);
      }
    }
    // 가까운 16명 부착/갱신
    for(const {t} of cands.slice(0,16)){
      const prof=profileOf(t);
      const inv=1/(t.obj.scale.x||1);
      let rec=tagPool.get(t);
      if(!rec){
        const ring=new THREE.Mesh(sharedRingGeo,ringMats[prof.arch]||ringMats.fresh);
        ring.scale.setScalar(inv);ring.position.y=0.06*inv;
        const shadow=new THREE.Mesh(shadowGeo,shadowMat);
        shadow.scale.setScalar(inv);shadow.position.y=0.04*inv;
        t.obj.add(ring,shadow);
        rec={sprite:null,key:"",ring,shadow,emote:null,emoteT:0};
        tagPool.set(t,rec);
      }
      const isLock=t===nearTarget;
      rec.ring.material=isLock?ringMats.lock:(ringMats[prof.arch]||ringMats.fresh);
      const sub=isLock
        ?`${tr(prof.yrTxt)}Lv.${prof.lv} ${prof.roleLabel} | ${prof.status}`
        :`${tr(prof.yrTxt)}Lv.${prof.lv} ${prof.roleLabel}`;
      const key=`${prof.name}|${sub}|${isLock?1:0}`;
      if(rec.key!==key){
        if(rec.sprite)disposeSprite(rec.sprite);
        rec.sprite=mkPlayerSprite(`● ${prof.name}`,sub,{
          bg:isLock?"rgba(12,35,58,0.92)":"rgba(18,26,38,0.8)",
          border:isLock?"rgba(56,189,248,0.88)":"rgba(255,255,255,0.22)",
          c1:isLock?"#7dd3fc":"#f8fafc",
          c2:isLock?"#bae6fd":"#fcd34d",
          scale:isLock?0.84:0.72
        });
        rec.sprite.scale.multiplyScalar(inv);
        rec.sprite.position.y=(t.isCat?1.38:2.68)*inv;
        t.obj.add(rec.sprite);
        rec.key=key;
      }
      // 말풍선이 이름표와 겹치지 않도록 살짝 올림
      const minBub=3.85*inv;
      if(t.bubble&&t.bubble.position.y<minBub)t.bubble.position.y=minBub;
    }
  }

  // 이모트 수명 & 근접 인사 고개 돌리기
  for(const [t,rec] of tagPool.entries()){
    if(rec.emoteT>0){
      rec.emoteT-=rdt;
      if(rec.emote)rec.emote.position.y+=rdt*0.25;
      if(rec.emoteT<=0&&rec.emote){disposeSprite(rec.emote);rec.emote=null;}
    }
    // 플레이어 바로 옆에서 멈춰 있는 NPC는 플레이어 쪽을 자연스럽게 바라봄
    if(!t.isCat&&t.vis&&(!t.path||!t.path.length)&&t.obj){
      const dx=P.x-t.x,dz=P.z-t.z,d=rangeBelow(dx,dz,7.5);
      if(d<7.5&&d>0.6){
        const ty=Math.atan2(dx,dz);
        let diff=ty-t.obj.rotation.y;
        while(diff>Math.PI)diff-=Math.PI*2;
        while(diff<-Math.PI)diff+=Math.PI*2;
        t.obj.rotation.y+=diff*Math.min(1,rdt*4);
      }
    }
  }

  // 3) 활기찬 캠퍼스 NPC 행동 (자연스러운 이모트 + 주변 산책자 유지 + 빙의 정체 리액션)
  emoteT-=rdt;
  if(emoteT<=0){
    emoteT=2.8+Math.random()*2.4;
    if(S().lively&&!P.inside&&!snupiOpen){
      const nearVis=[...tagPool.keys()].filter(t=>!t.isCat&&t.vis&&Math.hypot(t.x-P.x,t.z-P.z)<24);
      if(nearVis.length){
        const pickN=nearVis[Math.floor(Math.random()*nearVis.length)];
        const d=Math.hypot(pickN.x-P.x,pickN.z-P.z);
        if(active&&d<11&&active.reactCd<=0){
          active.reactCd=7;
          const {prof}=active;
          const line=tr(prof.meta.reacts[Math.floor(Math.random()*prof.meta.reacts.length)]).replace("{s}",prof.name);
          popEmote(pickN,prof.arch==="cat"?"😻":prof.arch==="prof"?"🙇":"👋",2.5);
          try{G.say&&G.say(pickN,line);}catch(_){}
        }else if(d<9){
          popEmote(pickN,"👋",2.1);
        }else{
          const em=pickN.dest&&pickN.dest!=="WANDER"?"🏃":EMOTES[Math.floor(Math.random()*EMOTES.length)];
          popEmote(pickN,em,2.2);
        }
      }
    }
  }

  lifeT-=rdt;
  if(lifeT<=0){
    lifeT=4.5;
    if(S().lively&&!P.inside&&G.NODES&&G.NODES.length){
      let count=0;
      for(const n of (G.npcs||[])){
        if(n.vis&&!n._possessed&&rangeBelow(n.x-P.x,n.z-P.z,95)<95)count++;
        if(count===4)break;
      }
      if(count<4){
        // 주변에 보이는 행인이 너무 적으면 실내에 있던 여분 NPC 1~2명을 근처 보행로 산책으로 유도
        const idlePool=(G.npcs||[]).filter(n=>!n.vis&&!n._possessed&&!n.fixed&&n.arch!=="staff");
        const nearNodes=[];
        if(idlePool.length)for(let i=0;i<G.NODES.length;i+=3){
          const nd=G.NODES[i];const d=rangeBelow(nd[0]-P.x,nd[1]-P.z,72);
          if(d>24&&d<72)nearNodes.push(nd);
        }
        if(nearNodes.length>=2){
          const n=idlePool[Math.floor(Math.random()*idlePool.length)];
          const s0=nearNodes[Math.floor(Math.random()*nearNodes.length)];
          const s1=nearNodes[Math.floor(Math.random()*nearNodes.length)];
          if(n.loc&&n.loc.occ)n.loc.occ=Math.max(0,n.loc.occ-1);
          n.loc=null;n.vis=true;n.dest="WANDER";
          n.x=s0[0];n.z=s0[1];n.path=[[s1[0],s1[1]]];
          if(n.obj){n.obj.position.set(s0[0],T(()=>G.standingHeight(s0[0],s0[1]),0),s0[1]);n.obj.visible=true;}
        }
      }
    }
  }

  // 4) 원래 내 몸 자율 대기 호흡 & 영혼 도약 3D FX
  if(active){
    if(active.specialCd>0)active.specialCd=Math.max(0,active.specialCd-rdt);
    if(active.reactCd>0)active.reactCd=Math.max(0,active.reactCd-rdt);
    if(active.shell){
      active.shell.t+=rdt;
      active.shell.root.rotation.y=active.shell.yaw+Math.sin(active.shell.t*0.7)*0.22;
      if(active.shell.ring)active.shell.ring.scale.setScalar(1+Math.sin(active.shell.t*3)*0.08);
    }
    // RPG 신분이 명시적으로 바뀌면(예: 고양이/학생 전환) 충돌 방지를 위해 자동 복귀
    const curRole=T(()=>window.__rpg&&__rpg.role,active.origRole);
    if(curRole&&curRole!==active.origRole){
      release({stayHere:true,skipRestore:true,silent:true});
    }
  }

  if(soulFx){
    soulFx.t+=rdt;
    const p=Math.min(1,soulFx.t/soulFx.dur);
    const e=1-Math.pow(1-p,3);
    const arc=Math.sin(p*Math.PI)*3.2;
    const cx=soulFx.p0[0]+(soulFx.p1[0]-soulFx.p0[0])*e;
    const cy=soulFx.p0[1]+(soulFx.p1[1]-soulFx.p0[1])*e+arc;
    const cz=soulFx.p0[2]+(soulFx.p1[2]-soulFx.p0[2])*e;
    soulFx.orb.position.set(cx,cy,cz);
    soulFx.orb.scale.setScalar(1.2-p*0.7);
    soulFx.trail.forEach((m,i)=>{
      const tp=Math.max(0,p-(i+1)*0.055);
      const te=1-Math.pow(1-tp,3);
      m.position.set(
        soulFx.p0[0]+(soulFx.p1[0]-soulFx.p0[0])*te,
        soulFx.p0[1]+(soulFx.p1[1]-soulFx.p0[1])*te+Math.sin(tp*Math.PI)*3.2,
        soulFx.p0[2]+(soulFx.p1[2]-soulFx.p0[2])*te
      );
    });
    if(soulFx.ring){
      soulFx.ring.scale.setScalar(1+p*2.6);
      soulFx.ring.material.opacity=Math.max(0,0.85*(1-p));
    }
    if(p>=1){
      const {grp,orb,trail,ring}=soulFx;
      soulFx=null;
      grp.removeFromParent();ring.removeFromParent();
      for(const m of [orb,...trail,ring]){m.geometry.dispose();m.material.dispose();}
    }
  }
}

function loop(now){
  rafId=requestAnimationFrame(loop);
  if(document.hidden){lastNow=now;return;}
  const rdt=Math.min(0.1,(now-lastNow)/1000);
  lastNow=now;
  try{updateNPCVisuals(rdt);}catch(e){console.warn("NpcPossess",e);}
}

/* ───────── 자산 훅 & 키보드 & 대화 카드 연동 ───────── */
function hookAssets(){
  const A=window.ASSETS;
  if(!A||A._possessHooked)return;
  A._possessHooked=1;
  origSetPlayerLook=A.setPlayerLook;
  origPlayerOpt=A.playerOpt;
  if(typeof origSetPlayerLook==="function"){
    A.setPlayerLook=function(kind){
      if(active){
        // 빙의 중에는 assets.js 1초 감시 루프가 외형을 되돌리지 못하게 보호
        return G&&G.P&&G.P.obj&&G.P.obj.userData.model;
      }
      return origSetPlayerLook.call(this,kind);
    };
  }
}

function bindKeys(){
  addEventListener("keydown",e=>{
    if(!G||!G.P)return;
    const tag=(e.target&&e.target.tagName)||"";
    if(/INPUT|TEXTAREA|SELECT/.test(tag))return;
    if(window.SnupiLab&&SnupiLab.isOpen&&SnupiLab.isOpen())return;
    const k=e.key.toLowerCase();
    if(k==="g"){
      if(e.shiftKey){
        e.preventDefault();
        if(active)release();else openHub("radar");
        return;
      }
      const cardOpenNow=$("card")&&!$("card").hidden;
      if(cardOpenNow)return;
      if(active&&active.shell&&Math.hypot(G.P.x-active.shell.x,G.P.z-active.shell.z)<5.5){
        e.preventDefault();release();return;
      }
      if(nearTarget){
        e.preventDefault();possess(nearTarget);
      }
    }
  });
}

K.ready(g=>{
  G=g;
  ensureHUD();
  hookAssets();
  setTimeout(hookAssets,1200);

  // sleep() 시 빙의 중이면 깔끔하게 복귀해 다음 날 일정과 충돌 방지
  if(typeof G.sleep==="function"&&!G._possessSleep){
    G._possessSleep=1;
    origSleep=G.sleep;
    G.sleep=function(...a){
      if(active)release({stayHere:true,silent:true});
      return origSleep.apply(this,a);
    };
  }

  // 대화 카드(storyTalk)에 빙의 버튼 & 정체 인식 리액션 배너 추가!
  const X=K.X();
  if(X&&!X._npcpossess){
    X._npcpossess=1;
    const bs=X.storyTalk;
    X.storyTalk=t=>{
      const r=bs?bs(t):undefined;
      try{
        if(!t||t.fixed)return r;
        const prof=profileOf(t);
        const cb=$("cbody");
        if(cb){
          if(!(cb.querySelector&&cb.querySelector(".na-talk-card"))){
            const tagLine=`<div class="np-tagline" style="margin:6px 0 8px;padding:6px 9px;border-radius:9px;background:rgba(56,189,248,.1);border:1px solid rgba(56,189,248,.28);font-size:12px;color:#bae6fd">${prof.meta.i} <b>${E(tr(prof.yrTxt))}Lv.${prof.lv} ${E(prof.roleLabel)}</b> | @${E(prof.handle)} | ${E(prof.status)}</div>`;
            cb.insertAdjacentHTML("afterbegin",tagLine);
          }
          if(active){
            const hp=active.prof;
            const react=tr(hp.meta.reacts[Math.floor(Math.random()*hp.meta.reacts.length)]).replace("{s}",hp.name);
            cb.insertAdjacentHTML("afterbegin",`<div style="margin-bottom:6px;padding:6px 9px;border-radius:9px;background:rgba(167,139,250,.15);border:1px solid rgba(167,139,250,.45);font-size:12.5px;color:#ede9fe">👻 ${E(L("{s}은(는) 당신을 '{s}'(으)로 알아봅니다: \"{s}\"","{s} recognizes you as '{s}': \"{s}\"",t.name,hp.name,react))}</div>`);
          }
        }
        K.act(active
          ?`⚡ ${L("{s}에게 연쇄 빙의하기","Chain-Possess {s}",t.name)}`
          :`👻 ${L("{s} 몸에 빙의하기","Possess {s}'s Body",t.name)}`,
          ()=>{G.closeCard();possess(t);},true);
      }catch(_){}
      return r;
    };
  }

  // 원래 내 몸 근처에서 E 키로 복귀 지원
  K.spot(()=>{
    return !!(active&&active.shell&&!G.P.inside&&Math.hypot(G.P.x-active.shell.x,G.P.z-active.shell.z)<5.5);
  },()=>release(),()=>L("↩️ 원래 내 몸으로 돌아가기","↩️ Return to My Original Body"));

  K.entry("npcpossess",{
    icon:"👻",
    label:L("유저형 NPC & 영혼 빙의","Living NPCs & Possession"),
    sub:L("유저처럼 돌아다니는 캠퍼스 NPC와 고양이 몸에 빙의해 살아 보기 (단축키 G)","Possess any roaming player-like campus NPC or cat (Hotkey G)"),
    fn:()=>openHub("radar"),
    badge:()=>`${S().archs.length}/${ARCH_KEYS.length}`
  });

  bindKeys();
  lastNow=performance.now();
  rafId=requestAnimationFrame(loop);
  API.ready=true;
  console.log("[NPCPOSSESS] ready");
});
})();
