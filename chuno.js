/* 관악 추노와 명장면 화첩 (chuno.js) — window.Chuno
   대길이 감성('을마나 좋아~')과 교수님, 대학원생의 따뜻한 이야기를 3D NPC와 미니게임, 일러스트 화첩으로 펼치는 모듈.
   - 3D NPC '대길 선배': 남색 후드, 실험 노트, 관악산 바람에 펄럭이는 붉은 머플러.
     낮(8~19시)엔 301동 앞 광장에서 산 아래를 내려다보고, 저녁(19~23시)엔 자하연 벤치 쪽에서 쉰다. 가까이에서 E로 대화.
   - 미니게임 1: 관악 추노 런 (301동 → 자하연 → 정문 3레인 언덕 달리기, 보리차와 5년 전 노트 수집, 셔틀/바위 회피)
   - 미니게임 2: 녹두거리 눈물의 국밥 끓이기 (4단계 온도 타이밍 요리, 체력 +30 회복, 교수님과 대길 선배의 따뜻한 대화)
   - 관악 명장면 화첩: 전용 일러스트 6장(art/*.jpg) 감상 갤러리(지연 로드).
   저장: localStorage gwanak-chuno-v1 + RPGSave.register("chuno"). ?chuno=0 끄기.
   API: window.Chuno = { ready, off, S, npc, openHub, sayQuote, startRun, startGukbap, openGallery, ART } */
(function(){
"use strict";
if(window.Chuno)return;
const API=window.Chuno={ready:false,npc:null};
if(typeof document==="undefined"||/[?&]chuno=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("chuno.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("chuno",()=>({v:1,quoteDay:-1,quotes:0,runDay:-1,runBest:0,runPlays:0,soupDay:-1,soupBest:0,soupPlays:0,galViews:0}));
const S=()=>ST.S;API.S=S;
K.cap("chuno",{label:L("관악 추노와 국밥","Gwanak Chuno & Soup"),xp:90,money:10000,rep:4,free:3});

const ART=[
 {id:"hill",src:"art/chuno-hill.jpg",
  t:L("301동 언덕의 관악 추노","The Gwanak Chase on Bldg 301 Hill"),
  d:L("붉은 머플러를 휘날리며 계단을 뛰어 내려가는 대길 선배와, 가죽 서류철을 품에 안고 웃으며 뒤쫓는 지도교수님.","Senior Dae-gil dashing down the steps in his fluttering red scarf, with his advisor smiling warmly right behind holding a worn leather folder.")},
 {id:"gukbap",src:"art/gwanak-gukbap.jpg",
  t:L("녹두거리 눈물의 국밥 한 그릇","A Steaming Bowl of Soup in Nokdu"),
  d:L("김이 모락모락 오르는 뚝배기 두 그릇과 깍두기. '오늘은 논문 얘기 말고 국밥 얘기만 하세.'","Two bubbling earthenware bowls with radish kimchi. 'No talk of papers tonight, only soup.'")},
 {id:"poster",src:"art/deepest-poster-wall.jpg",
  t:L("301동 유리벽의 NeurIPS 스타일 공고","The NeurIPS-Style Poster on Bldg 301"),
  d:L("마스킹 테이프로 반듯하게 붙은 'Deepest Is All You Need' 공고와 노란 포스트잇 앞에서 웃는 컴퓨터공학부 학생들.","CSE students smiling in front of the 'Deepest Is All You Need' paper taped neatly to Bldg 301's glass wall.")},
 {id:"seminar",src:"art/deepest-seminar.jpg",
  t:L("황혼의 301동 Deepest 세미나실","Twilight at the Deepest Seminar Room"),
  d:L("창밖 관악산 너머로 해가 지는 저녁, 화이트보드 수식과 반짝이는 GPU 랙 곁에서 즐겁게 토론하는 학회원들.","Deepest members debating curves at the whiteboard beside glowing GPU racks as dusk settles over Gwanaksan.")},
 {id:"seasons",src:"art/gwanak-four-seasons.jpg",
  t:L("관악의 사계: 자하연과 버들골","Four Seasons of Gwanak: Jahayeon & Beodeulgol"),
  d:L("버드나무 아래 자하연 오리들과 햇살 가득한 버들골 잔디. 고민 절반이 바람에 날아가는 관악의 오후.","Ducks gliding on Jahayeon beneath willows and sunlit Beodeulgol grass where half your worries blow away.")},
 {id:"stargaze",src:"art/gwanak-stargaze.jpg",
  t:L("46동 천문대와 관악산 은하수","Bldg 46 Observatory & Gwanaksan Milky Way"),
  d:L("은하수와 황금 유성우가 쏟아지는 밤, 황동 망원경 곁에서 30년 전 혜성 약속을 올려다보는 두 학생.","Under a vivid Milky Way and golden meteors, two students gaze up beside a brass telescope at Bldg 46.")},
 {id:"cafe",src:"art/gwanak-cafe-latte.jpg",
  t:L("가을 은행나무와 자하연 라떼 한 잔","Autumn Ginkgo & a Warm Campus Latte"),
  d:L("창밖 황금빛 은행나무 길을 바라보며 즐기는 하트 라떼 아트와 갓 구운 바삭한 와플의 여유.","Heart latte art and a fresh crisp waffle beside a sunlit window overlooking golden autumn ginkgo trees.")},
 {id:"moa",src:"art/gwanak-moa-atelier.jpg",
  t:L("미술관(151동) 야외 이젤 스케치","Outdoor Easel Sketching at MoA (Bldg 151)"),
  d:L("현대적인 유리 건축과 초록 관악산 능선 사이에서 수채화 팔레트를 펼친 미대생들의 맑은 오후.","Fine arts students painting Gwanaksan's lush green ridges beside the cantilevered glass plaza of MoA.")},
 {id:"kyujanggak",src:"art/gwanak-kyujanggak.jpg",
  t:L("규장각(103동) 서고의 옛 관악 지도","Antique Gwanak Map inside Kyujanggak (Bldg 103)"),
  d:L("오후 햇살이 스미는 고서 서고 책상 위, 200년 전 산수화 한지 지도와 매화 놋쇠 책갈피.","Golden afternoon sunbeams over a quiet wooden archive desk with a 200-year-old ink-wash mountain scroll.")},
 {id:"cat",src:"art/gwanak-cat-campus.jpg",
  t:L("벚꽃 계단의 순찰대장 삼색 고양이","Calico Patrol Captain on Blossom Steps"),
  d:L("분홍 벚꽃잎이 흩날리는 화강암 계단 위에서 느긋하게 학생들을 반겨 주는 캠퍼스 명예 순찰대장 샤냥이.","Honorary patrol captain Sha-nyang greeting smiling students on sunlit granite steps beneath drifting cherry blossoms.")},
 {id:"career",src:"art/gwanak-career-harmony.jpg",
  t:L("관악의 38가지 하루, 광장의 하모니","Thirty-Eight Days of Gwanak Harmony"),
  d:L("벚꽃과 황금 은행나무가 어우러진 햇살 광장 위로 학부생, 대학원생, 사서, 등산객, 셔틀과 삼색 고양이가 함께 걸어가는 관악의 오후.","A golden campus plaza where students, researchers, librarians, hikers, shuttles, and a calico cat weave thirty-eight walks of life into one warm afternoon.")},
 {id:"festival",src:"art/gwanak-budeulgol-festival.jpg",
  t:L("버들골 가을 밤의 등불 앙코르","Autumn Lantern Encore at Budeulgol"),
  d:L("붉은 단풍과 초승달 아래 노란 등불이 켜진 버들골 노천극장, 어쿠스틱 기타 선율에 맞춰 수백 개의 응원봉이 흔들리는 가을 축제 밤.","Under red maples and a crescent moon, warm amber lanterns and swaying lightsticks fill Budeulgol amphitheater for an acoustic autumn encore.")},
 {id:"spring_lib",src:"art/gwanak-library-spring.jpg",
  t:L("벚꽃 피는 도서관 옥상 정원의 봄 오후","Spring Afternoon at the Blossom Library Rooftop"),
  d:L("연분홍 벚꽃잎이 흩날리는 사월의 햇살 아래, 도서관 유리 옥상 테라스 원목 벤치에 앉아 관악산 능선을 바라보며 책을 읽는 관악의 봄.","Beneath drifting cherry petals and golden April sunlight, students read and sketch on the wooden rooftop terrace overlooking Gwanaksan.")}
];
API.ART=ART;

const QUOTES=[
 L("\"허허… 코드가 한 번에 돌고, 셔틀도 딱 맞춰 오고, 저녁 국밥까지 따뜻하면… 을마나 좋아~\"","\"Heh... code running on the first try, the shuttle right on time, hot soup waiting at dinner... how sweet would that be~\""),
 L("\"교수님이 쫓아오신다고 무조건 도망치진 마. 가끔은 따뜻한 보리차랑 추천서를 들고 계실 때도 있거든.\"","\"Don't always bolt when your advisor calls out. Sometimes they're carrying warm barley tea and a recommendation letter.\""),
 L("\"301동 언덕을 경사하강법으로 내려갈 땐 무릎을 아끼게. 내일 또 올라와야 하니까!\"","\"Save your knees going downhill from Bldg 301. You have to climb back up tomorrow!\""),
 L("\"실패한 실험 노트 47장도 다 내 자산이더라. 포기하지 않고 하루만 더 걸어 보면 을마나 좋아~\"","\"Even 47 pages of failed experiments belong to you. Take just one more step tomorrow and see how sweet it feels~\""),
 L("\"발표 USB는 꼭 클라우드에도 올려 두게. 관악 추노단이 출동하지 않는 게 제일 좋은 날이지!\"","\"Always back up your presentation USB to the cloud. The best day is when the Gwanak Trackers don't have to sprint!\""),
 L("\"힘든 날엔 빈속으로 집에 가지 마. 뜨끈한 국밥 한 숟갈이면 다시 웃을 힘이 생기거든.\"","\"Never go home hungry on a rough day. One hot spoonful of soup brings your smile right back.\"")
];

function giveTitle(t){
  try{const St=window.RPGX&&RPGX._story;if(St&&St.S&&Array.isArray(St.S.titles)){if(!St.S.titles.includes(t)){St.S.titles.push(t);K.toast("🏅 "+L("칭호 획득: {s}","Title earned: {s}",t));K.snd("badge");}return;}}catch(_){}
  K.toast("🏅 "+t);
}
function addStamina(n){try{window.RPG&&RPG._&&RPG._.st(n);}catch(_){}}

function css(){
  if($("ch-css"))return;
  const s=document.createElement("style");s.id="ch-css";
  s.textContent=`
.ch-art{margin:0 0 8px}.ch-art img{width:100%;border-radius:8px;display:block;box-shadow:0 3px 12px rgba(0,0,0,.3)}
.ch-cv{display:block;margin:6px auto;border-radius:8px;border:1px solid #3a4a5e;background:#15202b;max-width:100%}
.ch-gal{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:6px 0}
@media (max-width:520px){.ch-gal{grid-template-columns:1fr}}
.ch-tile{padding:0;border:1px solid rgba(255,255,255,.16);border-radius:8px;overflow:hidden;background:rgba(255,255,255,.04);color:inherit;text-align:left;cursor:pointer}
.ch-tile img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}
.ch-tile b{display:block;padding:5px 7px;font-size:12px;line-height:1.3}
.ch-lanes{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0}
.ch-lanes button{padding:8px 4px;border-radius:7px;font-size:12.5px}
.ch-bar{position:relative;height:26px;background:#242c36;border-radius:13px;overflow:hidden;margin:10px 0;border:1px solid #495768}`;
  document.head.appendChild(s);
}

/* ───────── 3D NPC '대길 선배' (붉은 머플러 펄럭임) ───────── */
function buildNPC(G){
  const TH=window.THREE;if(!TH||!G||!G.scene)return null;
  const grp=new TH.Group();grp.name="chuno-daegil-npc";
  const skin=new TH.MeshLambertMaterial({color:0xf2c9a5});
  const hair=new TH.MeshLambertMaterial({color:0x221d1a});
  const hood=new TH.MeshLambertMaterial({color:0x243b5e});
  const jeans=new TH.MeshLambertMaterial({color:0x364f6b});
  const scarfMat=new TH.MeshLambertMaterial({color:0xd1342f});
  const noteMat=new TH.MeshLambertMaterial({color:0xf3ebd6});

  const legL=new TH.Mesh(new TH.BoxGeometry(0.14,0.72,0.14),jeans);legL.position.set(-0.11,0.36,0);
  const legR=new TH.Mesh(new TH.BoxGeometry(0.14,0.72,0.14),jeans);legR.position.set(0.11,0.36,0);
  const torso=new TH.Mesh(new TH.BoxGeometry(0.44,0.62,0.24),hood);torso.position.set(0,1.02,0);
  const armL=new TH.Mesh(new TH.BoxGeometry(0.12,0.52,0.12),hood);armL.position.set(-0.29,1.0,0);
  const armR=new TH.Mesh(new TH.BoxGeometry(0.12,0.52,0.12),hood);armR.position.set(0.29,1.0,0.08);armR.rotation.x=-0.35;
  const notebook=new TH.Mesh(new TH.BoxGeometry(0.06,0.26,0.2),noteMat);notebook.position.set(0.32,0.88,0.16);
  const head=new TH.Mesh(new TH.BoxGeometry(0.26,0.26,0.26),skin);head.position.set(0,1.49,0);
  const topHair=new TH.Mesh(new TH.BoxGeometry(0.29,0.12,0.29),hair);topHair.position.set(0,1.62,-0.01);
  // 목에 감은 붉은 머플러 + 바람에 날리는 꼬리 2단
  const collar=new TH.Mesh(new TH.BoxGeometry(0.32,0.12,0.30),scarfMat);collar.position.set(0,1.33,0.01);
  const tail1=new TH.Mesh(new TH.BoxGeometry(0.12,0.08,0.44),scarfMat);tail1.position.set(-0.14,1.32,-0.28);
  const tail2=new TH.Mesh(new TH.BoxGeometry(0.11,0.07,0.38),scarfMat);tail2.position.set(-0.18,1.34,-0.62);
  grp.add(legL,legR,torso,armL,armR,notebook,head,topHair,collar,tail1,tail2);

  // 위치 계산: 낮 301동 앞 광장(122.2, 1270.0), 저녁 자하연 연못가 바깥
  const jahaSpot=()=>{
    let cx=76,cz=150;
    try{const pts=G.JAHA&&G.JAHA.p;if(pts&&pts.length){cx=pts.reduce((a,p)=>a+p[0],0)/pts.length;cz=pts.reduce((a,p)=>a+p[1],0)/pts.length;}}catch(_){}
    const sp=T(()=>G.freeSpot(cx+11,cz+6,cx,cz),[cx+11,cz+6]);
    return {x:sp[0],z:sp[1],ry:-1.1};
  };
  const spot301=()=>{
    const x=122.2,z=1270.0;
    const sf=T(()=>window.EngTowers&&EngTowers.surf301&&EngTowers.surf301(x,z),null);
    return {x,z,y:sf!=null?sf:G.hAt(x,z),ry:Math.PI};
  };
  const s301=spot301(),sJaha=jahaSpot();
  grp.position.set(s301.x,s301.y,s301.z);grp.rotation.y=s301.ry;
  G.scene.add(grp);

  let lab=null;
  try{lab=G.makeLabel(tr(L("🧣 대길 선배","🧣 Senior Dae-gil")),tr(L("을마나 좋아~","How sweet~")));lab.scale.multiplyScalar(0.45);lab.position.set(s301.x,s301.y+2.15,s301.z);G.scene.add(lab);}catch(_){}
  const obj={grp,tail1,tail2,lab,x:s301.x,y:s301.y,z:s301.z,s301,sJaha,place:"301"};
  API.npc=obj;
  return obj;
}

/* ───────── 대길 선배 허브 카드 ───────── */
function openHub(backBld){
  const G=K.G();if(!G)return;css();
  const st=S();
  const html=`<figure class="ch-art"><img src="art/chuno-hill.jpg" alt="" loading="lazy"></figure>
    <p>${E(L("대길 선배가 붉은 머플러를 매만지며 씩 웃는다. \"허허, 관악산 바람이 참 좋구먼! 오늘도 같이 한 판 뛰고 뜨끈한 국밥 한 그릇 하면… 을마나 좋아~\"","Senior Dae-gil adjusts his red scarf with a grin. \"Heh, fine Gwanaksan breeze today! A run down the hill and a hot bowl of soup... how sweet would that be~\""))}</p>
    <p class="note">${E(L("관악 추노 런 최고 {#}점 / 국밥 요리 최고 {#}점 / 명장면 화첩 {#}장","Chuno Run Best: {#} pts / Soup Best: {#} pts / Gallery: {#} artworks",st.runBest,st.soupBest,ART.length))}</p>`;
  G.cardOpen("🧣 "+L("대길 선배와 관악 추노","Senior Dae-gil & Gwanak Chuno"),L("301동 앞 광장 / 자하연","Bldg 301 Plaza / Jahayeon"),html);
  G.act(L("💬 오늘의 '을마나 좋아~' 한마디","💬 Today's 'How Sweet~' Line"),()=>sayQuote(backBld),st.quoteDay!==K.day());
  G.act(L("🏃 관악 추노 런 (301동 → 정문)","🏃 Gwanak Chuno Run (301 -> Gate)"),()=>startRun(backBld),st.quoteDay===K.day());
  G.act(L("🍲 녹두거리 눈물의 국밥 끓이기","🍲 Cook Heartwarming Nokdu Soup"),()=>startGukbap(backBld));
  G.act(L("🖼️ 관악 명장면 화첩 (일러스트 {#}장)","🖼️ Gwanak Story Art Gallery ({#} Artworks)",ART.length),()=>openGallery(null,backBld));
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.openHub=openHub;

function sayQuote(backBld){
  const G=K.G();if(!G)return;css();
  const st=S();const q=QUOTES[(K.day()+st.quotes)%QUOTES.length];
  const first=st.quoteDay!==K.day();st.quoteDay=K.day();st.quotes++;ST.save();
  let bonus="";
  if(first){
    const r=K.grant("chuno","quote",{xp:15,rep:1,why:L("대길 선배의 한마디","Senior Dae-gil's pep talk")});
    bonus=K.gotTxt(r);addStamina(12);
  }
  K.snd("good");
  G.cardOpen("🧣 "+L("대길 선배의 한마디","Senior Dae-gil's Pep Talk"),L("을마나 좋아~","How sweet would that be~"),
    `<p>${E(q)}</p>`+
    `<p class="note">${bonus?E(L("체력 +12, {s}","Stamina +12, {s}",bonus)):E(L("들어도 들어도 기운이 나는 한마디다.","A line that always lifts your spirits."))}</p>`);
  G.act(L("🧣 돌아가기","🧣 Back"),()=>openHub(backBld),true);
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.sayQuote=sayQuote;

/* ───────── 미니게임 1: 관악 추노 런 (3레인 언덕 달리기) ───────── */
let runIv=null,runKeyOff=null;
function stopRun(){if(runIv){clearInterval(runIv);runIv=null;}if(runKeyOff){runKeyOff();runKeyOff=null;}}

function startRun(backBld){
  const G=K.G();if(!G)return;css();stopRun();
  const DUR=240; // ~24초 (100ms 틱 × 240 -> 80ms 틱 × 240 ≈ 19초)
  let lane=1,tick=0,score=0,hp=3,notes=0,tea=0,over=false,objs=[],pops=[],hitFlash=0,sayTxt=L("교수님: \"대길 군! 보리차 챙겨 가세!\"","Prof: \"Dae-gil! Take your barley tea!\"");
  const PROF_CALLS=[
    L("교수님: \"대길 군! 보리차 챙겨 가세!\"","Prof: \"Dae-gil! Take your barley tea!\""),
    L("교수님: \"잠깐! 5년 전 노트 두고 갔네!\"","Prof: \"Wait! You forgot your 5-year-old notebook!\""),
    L("교수님: \"정문 앞에서 국밥 사 주겠네!\"","Prof: \"Let me buy you hot soup at the Main Gate!\""),
    L("교수님: \"체력이 많이 늘었구먼! 허허!\"","Prof: \"Your stamina really improved! Heh!\"")
  ];
  const html=`<p class="note">${E(L("301동에서 정문까지 내리막 추노! 🥫 보리차(+15)와 📓 노트(+25)를 모으고 🚌 셔틀과 🪨 바위를 피하자. (화면 터치, W/S, ↑/↓)","Race down from Bldg 301 to the Main Gate! Grab 🥫 barley tea (+15) & 📓 lab notes (+25), dodge 🚌 shuttles & 🪨 rocks. (Tap lanes, W/S, Up/Down)"))}</p>
    <canvas id="chRunCv" class="ch-cv" width="340" height="176" style="cursor:pointer"></canvas>
    <p class="note" id="chRunMsg">${E(sayTxt)}</p>
    <div class="ch-lanes" id="chLanes">
      <button type="button" data-l="0">${E(L("⬆️ 위 길","⬆️ Top Lane"))}</button>
      <button type="button" data-l="1">${E(L("➡️ 가운데 길","➡️ Mid Lane"))}</button>
      <button type="button" data-l="2">${E(L("⬇️ 아래 길","⬇️ Low Lane"))}</button>
    </div>`;
  G.cardOpen("🏃 "+L("관악 추노 런","Gwanak Chuno Run"),L("301동 → 자하연 → 정문","Bldg 301 -> Jahayeon -> Main Gate"),html);
  G.act(L("🧣 돌아가기","🧣 Back"),()=>{stopRun();openHub(backBld);});
  G.act(L("닫기","Close"),()=>{stopRun();backBld?G.renderBuildingCard(backBld):G.closeCard();});

  const setLane=l=>{if(over)return;lane=Math.max(0,Math.min(2,l));K.snd("click");draw();};
  const lbox=$("chLanes");if(lbox)lbox.querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>setLane(+b.dataset.l));
  const cvClick=$("chRunCv");
  if(cvClick)cvClick.onclick=ev=>{
    if(over)return;
    const rc=cvClick.getBoundingClientRect();
    const ry=(ev.clientY-rc.top)/Math.max(1,rc.height);
    setLane(ry<0.39?0:ry<0.67?1:2);
  };
  runKeyOff=K.keys(e=>{
    if(e.key==="ArrowUp"||e.key==="w"||e.key==="W"){setLane(lane-1);return true;}
    if(e.key==="ArrowDown"||e.key==="s"||e.key==="S"){setLane(lane+1);return true;}
  });

  const laneY=l=>46+l*46;
  const draw=()=>{
    const cv=$("chRunCv");if(!cv)return;const c=cv.getContext("2d"),W=cv.width,H=cv.height;
    const pct=Math.min(100,Math.round(tick/DUR*100));
    const grad=c.createLinearGradient(0,0,W,0);grad.addColorStop(0,"#1c2735");grad.addColorStop(1,pct>65?"#4d3428":"#1d3544");
    c.fillStyle=grad;c.fillRect(0,0,W,H);
    // 레인 구분선
    c.strokeStyle="rgba(255,255,255,0.16)";c.setLineDash([8,8]);c.lineWidth=1.5;
    for(const yy of [69,115]){c.beginPath();c.moveTo(0,yy);c.lineTo(W,yy);c.stroke();}
    c.setLineDash([]);
    // 상단 진행 바
    c.fillStyle="rgba(0,0,0,0.45)";c.fillRect(0,0,W,24);
    c.fillStyle="#f2c14e";c.fillRect(0,22,W*(pct/100),2);
    c.fillStyle="#fff";c.font="bold 11.5px sans-serif";c.textAlign="left";
    c.fillText(`${"❤️".repeat(Math.max(0,hp))}  ${score}`,8,16);
    c.textAlign="right";
    const zone=pct<35?tr(L("301동","Bldg 301")):pct<70?tr(L("자하연","Jahayeon")):tr(L("정문","Main Gate"));
    c.fillText(`${zone} ${pct}%`,W-8,16);
    // 교수님 (왼쪽 뒤에서 가죽 서류철 들고 따라옴)
    c.font="22px sans-serif";c.textAlign="center";c.textBaseline="middle";
    const profY=laneY(lane)+Math.sin(tick*0.4)*3;
    c.fillText("👨‍🏫",24,profY);
    // 대길 선배 (붉은 머플러 궤적 + 달리기)
    const px=86,py=laneY(lane);
    c.strokeStyle="#e03a34";c.lineWidth=4;c.beginPath();c.moveTo(px-8,py-3);c.quadraticCurveTo(px-22,py-8+Math.sin(tick*0.7)*5,px-34,py-2);c.stroke();
    c.fillText("🏃",px,py);
    // 아이템과 장애물
    for(const o of objs){
      c.font="22px sans-serif";
      c.fillText(o.ic,o.x,laneY(o.l));
    }
    // 점수 팝업
    for(const p of pops){
      c.fillStyle=p.col;c.font="bold 13px sans-serif";
      c.fillText(p.t,p.x,p.y);
    }
    if(hitFlash>0){
      c.fillStyle=`rgba(235,64,52,${(hitFlash*0.09).toFixed(2)})`;
      c.fillRect(0,0,W,H);
    }
  };

  const finish=(won)=>{
    stopRun();over=true;
    const finalScore=score+(won?50+hp*15:0);
    const st=S();st.runPlays++;if(finalScore>st.runBest)st.runBest=finalScore;
    const first=st.runDay!==K.day();let bonus="";
    if(first){
      st.runDay=K.day();
      const r=K.grant("chuno","run",{xp:won?40:18,money:won?3000:1000,rep:won?2:1,why:L("관악 추노 런","Gwanak Chuno Run")});
      bonus=K.gotTxt(r);
    }
    ST.save();
    K.score("chuno_run",finalScore,{better:"high",unit:L("점","pts")});
    if(won&&finalScore>=180)giveTitle(L("전설의 관악 추노꾼","Legendary Gwanak Tracker"));
    K.snd(won?"levelup":"good");
    const body=`<figure class="ch-art"><img src="${won?"art/gwanak-gukbap.jpg":"art/chuno-hill.jpg"}" alt="" loading="lazy"></figure>
      <p>${E(won?L("정문 앞 노을 아래 도착! 뒤따라온 교수님이 웃으며 따뜻한 보리차를 건네신다. \"허허, 참 잘 뛰었네. 이제 국밥 먹으러 가세!\" 대길 선배: \"을마나 좋아~\"","Reached the sunset Main Gate! The professor catches up smiling with warm barley tea: \"Great run! Now let's get some hot soup!\" Dae-gil: \"How sweet is this~\""):L("중간에 숨이 차서 잠깐 멈췄다! 교수님이 금세 따라와 어깨를 두드려 주신다. \"괜찮네, 천천히 걸어 내려가세.\"","Paused to catch your breath! The professor catches up and pats your shoulder: \"No rush, let's walk down together.\""))}</p>
      <p class="note">${E(L("점수 {#}점 (보리차 {#}, 노트 {#})","Score {#} pts (Barley Tea {#}, Notes {#})",finalScore,tea,notes))}${bonus?" ("+E(bonus)+")":""}</p>`;
    G.cardOpen(won?"🏆 "+L("정문 도착! 눈물의 국밥 타임","Reached the Gate! Soup Time"):L("🏃 추노 중간 휴식","🏃 Breather on the Hill"),L("최고 기록 {#}점","Best {#} pts",st.runBest),body);
    G.act(L("🍲 국밥 끓이러 가기","🍲 Go Cook Soup"),()=>startGukbap(backBld),true);
    G.act(L("🔁 한 번 더 뛰기","🔁 Run Again"),()=>startRun(backBld));
    G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
  };

  draw();
  runIv=setInterval(()=>{
    if(document.hidden)return;
    if(!$("chRunCv")||over){stopRun();return;}
    tick++;
    if(hitFlash>0)hitFlash--;
    pops=pops.filter(p=>{p.y-=2.4;p.ttl--;return p.ttl>0;});
    if(tick%55===0){const m=$("chRunMsg");if(m)m.textContent=PROF_CALLS[(tick/55|0)%PROF_CALLS.length];}
    if(tick%11===0&&tick<DUR-14){
      const r=Math.random();const l=Math.floor(Math.random()*3);
      if(r<0.36)objs.push({x:352,l,k:"tea",ic:"🥫"});
      else if(r<0.55)objs.push({x:352,l,k:"note",ic:"📓"});
      else objs.push({x:352,l,k:"bad",ic:r<0.78?"🚌":"🪨"});
    }
    const spd=7.8+tick*0.015;
    for(const o of objs)o.x-=spd;
    const next=[];
    for(const o of objs){
      if(Math.abs(o.x-86)<20&&o.l===lane){
        if(o.k==="tea"){score+=15;tea++;pops.push({t:"+15",x:96,y:laneY(lane)-12,col:"#7ef29d",ttl:10});K.snd("coin");}
        else if(o.k==="note"){score+=25;notes++;pops.push({t:"+25",x:96,y:laneY(lane)-12,col:"#ffd86b",ttl:12});K.snd("good");}
        else{hp--;hitFlash=4;pops.push({t:"-1❤️",x:96,y:laneY(lane)-12,col:"#ff6b6b",ttl:10});K.snd("error");if(hp<=0){draw();finish(false);return;}}
        continue;
      }
      if(o.x>-24)next.push(o);
    }
    objs=next;
    draw();
    if(tick>=DUR)finish(true);
  },80);
}
API.startRun=startRun;

/* ───────── 미니게임 2: 녹두거리 눈물의 국밥 끓이기 ───────── */
let soupIv=null,soupKeyOff=null;
function stopSoup(){if(soupIv){clearInterval(soupIv);soupIv=null;}if(soupKeyOff){soupKeyOff();soupKeyOff=null;}}
const SOUP_STEPS=[
 L("1단계: 진한 사골 육수 팔팔 끓이기","Step 1: Simmer rich bone broth"),
 L("2단계: 깍두기 국물 한 국자 넣기","Step 2: Ladle in kkakdugi radish broth"),
 L("3단계: 송송 썬 대파와 들깨가루 듬뿍","Step 3: Add green onions and perilla powder"),
 L("4단계: 딱 알맞은 온도에 뚝배기 불 끄기","Step 4: Turn off heat at the golden moment")
];

function startGukbap(backBld){
  const G=K.G();if(!G)return;css();stopSoup();
  let step=0,pos=0,dir=1,score=0,lo=36,hi=64;
  const newZone=()=>{const w=Math.max(16,28-step*3);lo=15+Math.random()*(70-w);hi=lo+w;};newZone();
  const html=`<figure class="ch-art"><img src="art/gwanak-gukbap.jpg" alt="" loading="lazy"></figure>
    <p id="chSoupStep"><b>${E(SOUP_STEPS[0])}</b></p>
    <div class="ch-bar" id="chSoupBar" style="cursor:pointer"><div id="chSoupZ" style="position:absolute;top:0;bottom:0;background:#e6a23c88"></div><div id="chSoupN" style="position:absolute;top:0;bottom:0;width:6px;background:#fff;border-radius:3px"></div></div>
    <p class="note" id="chSoupMsg">${E(L("눈금이 황금 구간에 왔을 때 게이지를 누르거나 '🔥 지금!'(스페이스/E)을 누르자","Tap the gauge or hit '🔥 Now!' (Space/E) when the needle enters the golden zone"))}</p>`;
  G.cardOpen("🍲 "+L("녹두거리 눈물의 국밥 끓이기","Cook Heartwarming Nokdu Soup"),L("단계 {#}/4","Step {#}/4",1),html);
  const draw=()=>{
    const z=$("chSoupZ"),n=$("chSoupN");if(!z||!n){stopSoup();return;}
    z.style.left=lo+"%";z.style.width=(hi-lo)+"%";n.style.left=pos+"%";
  };
  const hit=()=>{
    const mid=(lo+hi)/2,hw=(hi-lo)/2,d=Math.abs(pos-mid);
    const pts=d<=hw*0.45?30:d<=hw?20:8;score+=pts;step++;
    K.snd(pts>=20?"good":"click");
    const m=$("chSoupMsg");
    if(m)m.textContent=pts===30?L("✨ 완벽한 간! 국물 향이 끝내준다! (+30)","✨ Perfect seasoning! Amazing aroma! (+30)"):pts===20?L("👍 딱 좋은 타이밍! (+20)","👍 Great timing! (+20)"):L("🙂 조금 아쉽지만 따뜻하면 됐지! (+8)","🙂 A bit off, still warm and tasty! (+8)");
    if(step>=SOUP_STEPS.length){
      stopSoup();
      const st=S();st.soupPlays++;if(score>st.soupBest)st.soupBest=score;
      const first=st.soupDay!==K.day();let bonus="";
      if(first){
        st.soupDay=K.day();
        const r=K.grant("chuno","soup",{xp:20+Math.round(score/3),rep:score>=90?2:1,why:L("눈물의 국밥 끓이기","Heartwarming Soup")});
        bonus=K.gotTxt(r);
      }
      addStamina(30);ST.save();K.snd(score>=100?"levelup":"good");
      if(score>=110)giveTitle(L("녹두거리 국밥 장인","Nokdu Soup Master"));
      G.cardOpen("🍲 "+L("김이 모락모락! 국밥 완성!","Steaming Hot Soup Ready!"),L("맛 점수 {#}/120","Flavor Score {#}/120",score),
        `<figure class="ch-art"><img src="art/gwanak-gukbap.jpg" alt="" loading="lazy"></figure>
        <p>${E(score>=100?L("대길 선배가 첫 숟갈을 뜨고 눈가가 촉촉해진다. \"교수님… 5년 치 피로가 다 녹아요. 진짜 을마나 좋아~\" 교수님도 깍두기를 얹어 주며 환하게 웃으신다.","Senior Dae-gil takes one spoonful with glistening eyes: \"Professor... five years of fatigue just melted away. How sweet is this~\" The professor smiles brightly and adds more kimchi."):L("따끈한 국물 한 그릇에 셋 다 말없이 숟가락을 들었다. 힘든 하루가 한결 가벼워졌다.","All three lift their spoons over the steaming broth. A tough day suddenly feels much lighter."))}</p>
        <p class="note">${E(L("체력 +30 회복","Stamina +30 restored"))}${bonus?" ("+E(bonus)+")":""}</p>`);
      G.act(L("🧣 대길 선배 허브","🧣 Senior Dae-gil Hub"),()=>openHub(backBld),true);
      G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
      return;
    }
    const sEl=$("chSoupStep");if(sEl)sEl.innerHTML=`<b>${E(SOUP_STEPS[step])}</b>`;
    newZone();draw();
  };
  const sb=$("chSoupBar");if(sb)sb.onclick=hit;
  G.act(L("🔥 지금!","🔥 Now!"),hit,true);
  G.act(L("닫기","Close"),()=>{stopSoup();backBld?G.renderBuildingCard(backBld):G.closeCard();});
  soupKeyOff=K.keys(e=>{if(e.key===" "||e.key==="e"||e.key==="E"){hit();return true;}});
  draw();
  soupIv=setInterval(()=>{if(document.hidden)return;if(!$("chSoupN")){stopSoup();return;}pos+=dir*(2.2+step*0.45);if(pos>=98){pos=98;dir=-1;}if(pos<=0){pos=0;dir=1;}draw();},20);
}
API.startGukbap=startGukbap;

/* ───────── 관악 명장면 화첩 (6장 일러스트 갤러리) ───────── */
function openGallery(selIdx,backBld){
  const G=K.G();if(!G)return;css();
  S().galViews++;ST.save();K.snd("open");
  if(typeof selIdx==="number"&&ART[selIdx]){
    const a=ART[selIdx];
    const html=`<figure class="ch-art"><img src="${E(a.src)}" alt="${E(a.t)}"></figure>
      <p><b>${E(a.t)}</b></p><p>${E(a.d)}</p>
      <p class="note">${E(L("관악 명장면 화첩 {#}/{#}","Gwanak Story Art Gallery {#}/{#}",selIdx+1,ART.length))}</p>`;
    G.cardOpen("🖼️ "+a.t,L("관악 명장면 화첩","Gwanak Story Art Gallery"),html);
    G.act(L("◀ 이전 그림","◀ Prev"),()=>openGallery((selIdx+ART.length-1)%ART.length,backBld));
    G.act(L("다음 그림 ▶","Next ▶"),()=>openGallery((selIdx+1)%ART.length,backBld),true);
    G.act(L("🖼️ 전체 목록","🖼️ All Artworks"),()=>openGallery(null,backBld));
    G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
    return;
  }
  const grid=ART.map((a,i)=>`<button type="button" class="ch-tile" data-ai="${i}"><img src="${E(a.src)}" alt="" loading="lazy"><b>${E(a.t)}</b></button>`).join("");
  G.cardOpen("🖼️ "+L("관악 명장면 화첩","Gwanak Story Art Gallery"),L("일러스트 {#}장","{#} Illustrated Scenes",ART.length),
    `<p class="note">${E(L("관악 추노, 301동 Deepest, 녹두거리 국밥, 자하연과 버들골의 순간들을 담은 전용 화첩입니다. 그림을 누르면 크게 볼 수 있어요.","Browse custom illustrated scenes of Gwanak Chuno, Bldg 301 Deepest, Nokdu soup, and Jahayeon. Tap any artwork to view it large."))}</p><div class="ch-gal">${grid}</div>`);
  const cb=$("cbody");if(cb)cb.querySelectorAll("[data-ai]").forEach(b=>b.onclick=()=>openGallery(+b.dataset.ai,backBld));
  G.act(L("🧣 대길 선배 허브","🧣 Senior Dae-gil Hub"),()=>openHub(backBld));
  if(window.Deepest&&Deepest.openHub)G.act(L("🧠 Deepest 허브","🧠 Deepest Hub"),()=>Deepest.openHub(backBld));
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard,true);
}
API.openGallery=openGallery;

/* ───────── 부팅 및 매 프레임(머플러 펄럭임) ───────── */
K.ready(G=>{
  let built=false;
  const tryBuild=()=>{if(built)return;built=true;try{buildNPC(G);}catch(e){console.warn("[chuno] npc",e);}};
  if(window.EngTowers&&!EngTowers.ready&&!EngTowers.off){
    let n=0;(function w(){if(EngTowers.ready||EngTowers.off||n++>80){tryBuild();return;}setTimeout(w,250);})();
  }else tryBuild();

  K.spot(()=>{
    const n=API.npc;if(!n||!n.grp.visible||G.P.inside||G.P.riding)return false;
    return Math.hypot(G.P.x-n.x,G.P.z-n.z)<4.8;
  },()=>openHub(null),()=>L("🧣 대길 선배와 이야기하기 (을마나 좋아~)","🧣 Talk to Senior Dae-gil (How sweet~)"));

  K.entry("chuno",{
    icon:"🧣",
    label:L("관악 추노 & 화첩","Gwanak Chuno & Gallery"),
    sub:L("대길 선배 추노 런, 국밥 끓이기, 명장면 일러스트 화첩","Chuno runner, soup cooking, and illustrated story gallery"),
    fn:()=>openHub(null),
    badge:()=>S().runBest?`${S().runBest}`:L("화첩","Art")
  });

  // 301동 건물 카드에 화첩/대길 선배 버튼도 연결
  const X=K.X();
  if(X&&!X._chuno){
    X._chuno=1;
    const bb=X.bcard;
    X.bcard=(b,...a)=>{
      const r=bb?bb(b,...a):undefined;
      try{if(b&&String(b.dong)==="301")G.act(L("🧣 대길 선배 & 관악 화첩","🧣 Senior Dae-gil & Art Gallery"),()=>openHub(b));}catch(_){}
      return r;
    };
  }

  // 가벼운 머플러 펄럭임 & 시간대별 자리 갱신 (가까울 때만)
  let slow=9;
  function frame(now){
    if(document.hidden){if(typeof requestAnimationFrame==="function")requestAnimationFrame(frame);return;}
    try{
      const n=API.npc;
      if(n&&G.P){
        if((slow+=0.016)>1.2){
          slow=0;
          const h=K.hour();
          const want=h>=19&&h<23?"jaha":h>=8&&h<19?"301":"off";
          if(want==="off"){n.grp.visible=false;if(n.lab)n.lab.visible=false;}
          else{
            if(n.place!==want){
              n.place=want;
              const p=want==="301"?n.s301:n.sJaha;
              const y=want==="301"?(T(()=>window.EngTowers&&EngTowers.surf301&&EngTowers.surf301(p.x,p.z),null)??G.hAt(p.x,p.z)):G.hAt(p.x,p.z);
              n.x=p.x;n.y=y;n.z=p.z;
              n.grp.position.set(n.x,n.y,n.z);n.grp.rotation.y=p.ry;
              if(n.lab)n.lab.position.set(n.x,n.y+2.15,n.z);
            }else if(want==="301"){
              const sf=T(()=>window.EngTowers&&EngTowers.surf301&&EngTowers.surf301(n.s301.x,n.s301.z),null);
              if(sf!=null&&Math.abs(sf-n.y)>0.05){n.y=sf;n.grp.position.y=sf;}
            }
            const d=Math.hypot(G.P.x-n.x,G.P.z-n.z);
            n.grp.visible=!G.P.inside&&d<160;
            if(n.lab){n.lab.visible=!G.P.inside&&d<26;n.lab.position.set(n.x,n.y+2.15,n.z);}
          }
        }
        if(n.grp.visible){
          const w=now*0.0045;
          n.tail1.rotation.y=Math.sin(w)*0.22;
          n.tail1.rotation.x=Math.cos(w*1.3)*0.12;
          n.tail2.rotation.y=Math.sin(w-0.8)*0.34;
          n.tail2.rotation.x=Math.cos(w*1.3-0.7)*0.18;
        }
      }
    }catch(_){}
    if(typeof requestAnimationFrame==="function")requestAnimationFrame(frame);
  }
  if(typeof requestAnimationFrame==="function")requestAnimationFrame(frame);

  API.ready=true;
  console.log("[CHUNO] ready");
});
})();
