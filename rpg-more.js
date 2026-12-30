/* 관악 RPG 3차: 새 역할(셔틀 기사, 캠퍼스 고양이), 레벨에 따른 신분 칭호, 업적 칭호 수십 개와 고르기,
   서울대 깨알 디테일(천원의 아침, 생협 조합원, 동 번호 퀴즈, 관악 역사 퀴즈, 자하연 오작교 실뭉치, 잔디광장 축제), 저장, 이어하기.
   사실 출처: 머니투데이 2024-09-14 '1000원 학식' 기사, 서울대 역사 사진관(snu.ac.kr/about/history/history_photo),
   서울대 국제협력본부 식당 안내(oga.snu.ac.kr), 서울대 스토리(자하연 오작교 프로젝트), 2026 연합축제 공지(cse.snu.ac.kr). 문장은 직접 썼다. */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const QUIET=!!navigator.webdriver&&!/[?&]rpg=1/.test(location.search);
const SAVE="gwanak.rpg.v1";
let G=null,A=null,R=null,W=null,S=null,X=null;
const M={coop:false,brk:0,quizOk:0,histOk:0,ojak:0,titles:new Set(),pax:0,stopsServed:0,missed:0,laps:0,snack:0,nap:0,turf:new Set(),photo:0,lastTitleChk:0,lastSave:0,lastBusWait:{},nightOwl:false,festival:-1};
window.__rpgm=M;

/* ───────── 새 역할 ───────── */
const NEWROLES={
 driver:{name:"셔틀 기사",icon:"🚌",color:"#2e8b57",tag:"셔틀 기사",
   pitch:"교내 셔틀 운전대를 잡았어요. 정문부터 신소재까지 실제 정류장 순서대로 달리고, 정류장에 서면 E로 문을 열어 승객을 태우세요. 문을 안 열고 지나치면 민원이 들어와요.",
   ability:"셔틀 운전, 정류장 승객 태우기, 기다려 주기(인기 +)",goals:[["pax","승객 수송",150],["served","정류장 정차 처리",30],["missedLow","놓친 정류장 3곳 이하",1],["laps","왕복 완주",3]]},
 cat:{name:"캠퍼스 고양이",icon:"🐈",color:"#f3a64a",tag:"고양이",start:faceDeck,
   pitch:"자하연 출신 노란 고양이로 하루를 살아요. 사람에게 애교를 부려 간식을 얻고, 볕 좋은 곳에서 낮잠을 자고, 고양이 명당을 내 영역으로 만드세요. 건물 안에는 못 들어가요.",
   ability:"애교(간식 획득), 낮잠(체력 회복), 영역 표시",goals:[["snack","간식 얻기",10],["nap","낮잠(분)",240],["turf","영역 표시",5],["photo","사진 찍히기",3]]},
 // 5차: 식당 조리사. 일과, 배식 러시, 신메뉴, 단골은 rpg-life.js
 cook:{name:"식당 조리사",icon:"🍳",color:"#f4f4f4",tag:"조리사",
   pitch:"학생회관 식당 주방을 맡았어요. 새벽엔 재료를 손질하고, 아침, 점심, 저녁 배식 러시에서 줄 선 학생, 교수, 대학원생의 주문(메뉴, 밥 양, 추가)을 빠르게 맞추세요. 신메뉴를 개발해 특식으로 내고, 단골을 만드세요.",
   ability:"배식 러시(주문 맞추기, 팁, 콤보), 재료 손질, 신메뉴 개발, 단골 수첩, 남은 반찬 나누기",goals:[["cServe","배식 인원",200],["cRush","배식 러시 완료",6],["cMenu","신메뉴 개발",2],["cAcc","배식 정확도 85% 이상",1],["cReg","단골 만들기",5]]}
};
const RANKS={
 student:["새내기","헌내기","고학번","화석","전설의 학번"],grad:["석사 신입생","석사 n학기","박사 과정","박사 수료","포닥"],
 prof:["신임 조교수","조교수","부교수","정교수","석좌교수"],staff:["신규 직원","주무관","팀장","과장","행정의 달인"],
 hiker:["산린이","동네 산꾼","관악 산꾼","산악회장","관악산 산신령"],driver:["수습 기사","정기사","베테랑 기사","노선의 달인","셔틀의 전설"],
 cat:["아기 고양이","동네 고양이","자하연 터줏대감","캠퍼스 대장 고양이","관악 고양이 신"],
 cook:["주방 보조","조리원","조리사","주방장","관악 학식의 전설"]};
const rankOf=()=>{const l=(RANKS[R.role]||(X&&X._jobRanks&&X._jobRanks[R.role])||(A&&A.ROLES[R.role]||{}).ranks||RANKS.student);const i=Math.min(l.length-1,Math.floor((R.lv-1)/3));return l[i];};

/* ───────── 업적 칭호 ───────── */
const has=k=>R.perks&&R.perks.has(k);
const tourSt=id=>!!(window.Tour&&Tour.S&&Tour.S.stamps&&Tour.S.stamps[id]);
const TITLES=[
 ["gate","정문 인증샷러",()=>tourSt("gate")||(W.dex&&W.dex.has("gate"))],
 ["brk","천원의 행복",()=>M.brk>=3,"천원의 아침 3번"],
 ["meal10","학식 미식가",()=>R.cnt.meals>=10,"학식 10번"],
 ["lib","중도 지박령",()=>R.cnt.study>=300,"도서관 300분"],
 ["hill","공대 언덕 정복자",()=>G.P.badges.has("hill"),"공대 언덕을 걸어서"],
 ["bus","셔틀 VIP",()=>G.P.badges.has("bus"),"셔틀 첫 탑승"],
 ["cats","고양이 집사",()=>G.P.dexC.size>=3,"고양이 3마리"],
 ["insa","관악 인싸",()=>G.npcs.filter(n=>n.met).length>=20,"아는 사람 20명"],
 ["owl","새벽 4시의 관악인",()=>M.nightOwl,"새벽 3~5시에 깨어 있기"],
 ["boss3","보스 슬레이어",()=>W.boss&&W.boss.size>=3,"보스 3마리"],
 ["smash","관악 파괴신",()=>G.SM.collapsed.size>=5,"부수기로 건물 5동"],
 ["gpa4","학점 요정",()=>G.P.gpa>=4.0,"학점 4.0"],
 ["rich","관악 알부자",()=>G.P.pay>=100000,"관악페이 10만 원"],
 ["broke","텅장 관악인",()=>G.P.pay<0,"관악페이 마이너스"],
 ["summit","능선 정복자",()=>R.cnt.summit>=1,"능선 최고점"],
 ["lv10","만렙을 향해",()=>R.lv>=10,"레벨 10"],
 ["desk30","민원 해결사",()=>R.cnt.desk>=30,"민원 30건"],
 ["eval45","명강의 교수",()=>R.s.evalN>=2&&R.s.eval>=4.5,"강의평가 4.5"],
 ["paper","마감 생존자",()=>R.s.paper>=100,"논문 100%"],
 ["kal","깔끔한 마무리의 달인",()=>R.cnt.offwork>=4,"깔끔한 마무리 4번"],
 ["shiny","보물 사냥꾼",()=>S.found>=3,"반짝이 보물 3개"],
 ["story","이야기꾼",()=>S.done.size>=1,"역할 이야기 완료"],
 ["daegil","운수 대통",()=>S.fortune&&S.fortune.g==="대길","운세 대길"],
 ["quiz","동 번호 박사",()=>M.quizOk>=5,"동 번호 퀴즈 5번"],
 ["hist","관악 사학자",()=>M.histOk>=3,"역사 퀴즈 3번"],
 ["ojak","오작교 건축가",()=>M.ojak>=1,"자하연에 실뭉치 다리"],
 ["coop","생협 조합원",()=>M.coop,"생협 가입"],
 ["club","동아리 회원",()=>!!R.club,"동아리 가입"],
 ["pax","만원 셔틀",()=>M.pax>=100,"승객 100명"],
 ["napking","낮잠 장인",()=>M.nap>=180,"낮잠 180분"],
 ["fest","축제의 주인공",()=>M.festival>=0,"잔디광장 축제 참여"],
 ["equip","풀장비",()=>W.eq&&Object.keys(W.eq).length>=4,"장비 4칸 모두"]];
function checkTitles(){for(const [id,n,c] of TITLES){if(M.titles.has(id))continue;let ok=false;try{ok=c();}catch(_){}if(ok){M.titles.add(id);S.titles.includes(n)||S.titles.push(n);if(!S.title)setTitle(n);G.toast("칭호 획득: "+n);try{window.__audio&&__audio.play("badge");}catch(_){}A.xp(20,"칭호");}}}
function setTitle(n){S.title=n;try{X._story.setTag();}catch(_){}}
function titleCard(){const back=G.closeCard;G.cardOpen("🏷️ 칭호",`${M.titles.size}/${TITLES.length} 획득, 머리 위 이름표에 붙일 칭호를 고르세요`,`<div class="roles" id="titleGrid"></div>`);
  const all=[...S.titles.filter(t=>!TITLES.some(x=>x[1]===t)).map(t=>[null,t,null,"특별 칭호"]),...TITLES];
  for(const [id,n,,how] of all){const got=id?M.titles.has(id):true;const b=document.createElement("button");b.type="button";b.disabled=!got;
    b.innerHTML=got?`<b>${S.title===n?"✅ ":""}${E(n)}</b><br><small>${E(how||"")}</small>`:`<b>🔒 ???</b><br><small>${E(how||"")}</small>`;if(got)b.onclick=()=>{setTitle(n);titleCard();};$("titleGrid").appendChild(b);}
  G.act("칭호 떼기",()=>{setTitle(null);titleCard();});G.act("닫기",back,true);}

/* ───────── 서울대 깨알 디테일 ───────── */
function quizEvent(){const P=G.P;const near=G.NAMED.filter(b=>b.dong&&Math.hypot(b.c[0]-P.x,b.c[1]-P.z)<220);if(near.length<1)return null;const b=pk(near);
  const wrong=[...new Set(G.NAMED.filter(x=>x.dong&&x.dong!==b.dong).map(x=>x.dong))];const opts=[b.dong,pk(wrong),pk(wrong)];opts.sort(()=>rr()-.5);
  const nm=(b.label||"").replace(/^\S+동\s*/,"");
  return {id:"quiz"+Date.now(),t:"동 번호 퀴즈",b:`관악캠퍼스 건물엔 모두 번호가 있다. 근처의 '${nm}'은(는) 몇 동일까?`,
   ch:opts.map(o=>[o+"동",()=>{if(o===b.dong){M.quizOk++;A.xp(15,"정답");return "정답! 관악인은 건물을 이름보다 번호로 부른다.";}return `땡. 정답은 ${b.dong}동. 지도에서 한번 찾아가 보자.`;}])};}
const HIST=[
 {q:"관악캠퍼스 첫 해 사진 기록에 '완공'으로 남은 해는?",a:"1975년",w:["1946년","1988년"],x:"1975년. 동숭동, 연건 등으로 흩어져 있던 캠퍼스가 관악으로 모였다."},
 {q:"대운동장에 합격자 방을 붙이던 방식이 전화 통지로 바뀐 해는?",a:"1993년",w:["1975년","2005년"],x:"1993년. 그전엔 대운동장 게시판 앞이 울고 웃는 자리였다."},
 {q:"서울대 '천원의 식사'는 처음 어떤 끼니로 시작했을까?",a:"아침",w:["점심","저녁"],x:"아침. 2015년 아침으로 시작해 저녁(2016), 점심(2018)으로 넓어졌다."},
 {q:"개교 60주년(2006년)에 정문에 생긴 변화는?",a:"채색과 점등",w:["철거 후 재건","높이 두 배"],x:"채색과 점등. 밤에도 정문이 빛나게 됐다."},
 {q:"자하연 연못에 2000년대 초반까지 있던 것은?",a:"오작교",w:["분수대","나룻배"],x:"오작교. 지금은 사라졌지만 학생들이 실뭉치로 다리를 다시 잇는 예술 프로젝트를 했다."}];
function histEvent(){const h=pk(HIST);const opts=[h.a,...h.w].sort(()=>rr()-.5);
  return {id:"hist"+Date.now(),t:"관악 역사 퀴즈",b:h.q,ch:opts.map(o=>[o,()=>{if(o===h.a){M.histOk++;A.xp(20,"역사");if(window.RPGLife)window.RPGLife.learn(h.id||("h"+HIST.indexOf(h)));return "정답! "+h.x;}return "아쉽! "+h.x;}])};}
function festivalCard(){M.festival=G.dayIdx();A.st(20);A.xp(40,"축제");G.post("관악당봇","잔디광장 축제 시작! 푸드트럭과 부스가 열렸습니다");
  G.cardOpen("🎪 잔디광장 축제","토요일 저녁",`<p>잔디광장에 부스와 푸드트럭이 들어섰다. 무대에선 재즈 동아리 공연, 버들골 풍산마당에선 폐막 공연 준비가 한창이다.</p><p class="note">체력 +20, 경험치 +40</p>`);
  G.act("푸드트럭 (−6,000원, 체력 +30)",()=>{G.P.pay-=6000;A.st(30);G.toast("닭꼬치 냠");},true);G.act("미니게임 부스 (운 시험)",()=>{const ok=rr()<0.4+(X.luck?X.luck():0);if(ok){X._.give(pk(["cap","postcard","choco"]));}else G.toast("꽝! 그래도 재밌다");});G.act("닫기",G.closeCard);}
const BRK_LINES=["오늘 아침은 육개장. 밥은 원하는 만큼.","줄이 8시 30분부터 섰다. 그래도 천 원이다.","'김밥 한 줄보다 싸다'는 말이 실감난다.","콩나물무침이 떨어져 어묵볶음으로 바뀌었다."];

/* ───────── 셔틀 기사 ───────── */
function myBus(){return G.buses[0];}
function busPax(stop){const n=G.npcs.filter(n=>n.vis&&Math.hypot(n.x-stop.c[0],n.z-stop.c[1])<45).length;const h=G.hourOf();const rush=(h>=8&&h<10.5)||(h>=17&&h<19)?2:1;return Math.round((n+2+rr()*6)*rush);}
function driverFrame(){const b=myBus();if(!b)return;const P=G.P;P.x=b.x;P.z=b.z;P.mt=null;
  const k=0;const prev=M.lastBusWait[k]||0;if(prev>0&&b.wait<=0){if(!M.served){M.missed++;G.toast("정류장을 그냥 지나쳤다. 민원 접수…");G.P.rep=Math.max(0,G.P.rep-1);}}
  if(b.wait>0&&prev<=0){M.served=false;if(b.stop&&(b.stop===G.STOPS[0]||b.stop===G.STOPS[G.STOPS.length-1])){M.endHits=(M.endHits||0)+1;if(M.endHits%2===0){M.laps++;A.xp(40,"왕복");}}}
  M.lastBusWait[k]=b.wait;}
function driverServe(){const b=myBus();if(!(b&&b.wait>0&&b.stop))return false;if(M.served){G.toast("이미 문을 열었어요. 출발을 기다리는 중");return true;}
  M.served=true;const n=busPax(b.stop);M.pax+=n;M.stopsServed++;A.xp(Math.min(30,5+n),"승객");G.toast(`${b.stop.name}: ${n}명 탑승, 누적 ${M.pax}명`);
  if(rr()<0.35&&!QUIET)A.R.queue.push(()=>A.runEvent({id:"run"+Date.now(),t:"뛰어오는 학생",b:"문을 닫으려는데 저 멀리서 학생 하나가 손을 흔들며 뛰어온다.",
    ch:[["기다려 준다 (1분)",()=>{b.wait+=1;M.pax++;M.waited=(M.waited||0)+1;M.waitDay=G.dayIdx();G.P.rep+=2;A.xp(10);return "'감사합니다 기사님!' 관악당에 미담이 올라갔다.";}],["시간표대로 출발",()=>"다음 셔틀이 곧 온다. 정시 운행도 중요하다."]]}));
  return true;}

/* ───────── 캠퍼스 고양이 ───────── */
// 정문을 향하던 기본 시점은 자하연 버드나무 안에 걸린다. 출발할 때만 수변 데크를 향한다.
function faceDeck(opt,g){
  const {x,z}=g.P,at=opt?.resumeAt;
  if(g.fpv||(at&&Math.hypot(at.x-x,at.z-z)>1))return;
  const shore=g.JAHA?.p,end=shore?.[shore.length-1];
  if(end){g.camYaw=Math.atan2(x-end[0],z-end[1]);g.camPitch=.31;}
}
const TURF=[["jaha","자하연 벤치",()=>{const a=G.D.a.find(a=>a.n==="자하연");return a?[a.p.reduce((s,p)=>s+p[0],0)/a.p.length,a.p.reduce((s,p)=>s+p[1],0)/a.p.length]:null;}],
 ["budle","버들골 잔디",()=>{const a=G.D.a.find(a=>a.n==="버들골");return a?[a.p.reduce((s,p)=>s+p[0],0)/a.p.length,a.p.reduce((s,p)=>s+p[1],0)/a.p.length]:null;}],
 ["lib","중앙도서관 앞 계단",()=>G.LIB?G.NODES[G.LIB.door].slice(0,2):null],["su","학생회관 뒤 그늘",()=>G.SU?G.NODES[G.SU.door].slice(0,2):null],
 ["dorm","관악사 언덕",()=>{const b=G.DORMS[0];return b?G.NODES[b.door].slice(0,2):null;}],["gate","정문 화단",()=>G.GATE],["food","식당 뒷문",()=>{const f=G.FOODS[0];return f?G.NODES[f.door].slice(0,2):null;}]];
function catTalk(t){const tour=t.arch==="tour";$("cbody").innerHTML=`<p>${E(t.name)}: "${E(pk(["어머 고양이다! 이리 와~","얘 자하연 걔 아니야?","츄르 있었는데... 아 가방에 있다!","사진 한 장만 찍자"]))}"</p>`;$("cacts").innerHTML="";
  G.act("애교 부리기 (발라당)",()=>{const dd=G.dayIdx(),again=t._aegyo===dd;t._aegyo=dd;const ok=!again&&rr()<0.55+Math.min(8,t.rel||0)*0.05;if(!again)t.rel=(t.rel||0)+1;if(ok){M.snack++;A.st(15);A.xp(12,"간식");$("cbody").innerHTML="<p>간식을 얻었다! 냠냠. 체력 +15</p>";}else $("cbody").innerHTML="<p>쓰다듬기만 받았다. 그래도 기분 좋다.</p>";if(tour||rr()<0.3){M.photo++;G.toast("사진 찍혔다! 관악당에 올라갈 듯");G.post("익명","오늘 캠퍼스 고양이 미모 미쳤다 (사진)");}$("cacts").innerHTML="";G.act("닫기",G.closeCard,true);},true);
  G.act("하악질 (도망)",()=>{G.closeCard();G.toast("슝-");});G.act("닫기",G.closeCard);}
function catNap(){G.cardOpen("😴 낮잠","볕 좋은 곳",`<p>꾹꾹이를 하고 동그랗게 몸을 말았다.</p>`);
  G.act("30분 낮잠",()=>{G.skipMinutes(30);M.nap+=30;A.st(25);A.xp(6);G.closeCard();G.toast("개운하다. 체력 +25");},true);G.act("2시간 낮잠",()=>{G.skipMinutes(120);M.nap+=120;A.st(70);A.xp(20);G.closeCard();G.toast("푹 잤다. 체력 +70");});G.act("일어나기",G.closeCard);}

/* ───────── 저장, 이어하기 ───────── */
function snapshot(){const P=G.P;try{localStorage.setItem(SAVE,JSON.stringify({v:1,at:Date.now(),t:G.t,role:R.role,dept:R.dept,lv:R.lv,xp:R.xp,perks:[...R.perks],s:R.s,cnt:R.cnt,stamps:[...R.stamps],climb:R.climb,club:R.club,evDone:[...R.evDone],
  lab:R.lab&&R.lab.i,office:R.office&&R.office.i,P:{x:P.x,z:P.z,st:P.st,gpa:P.gpa,rep:P.rep,pay:P.pay,major:P.major,tt:(P.tt||[]).map(c=>c.code)},
  W:{stats:W.stats,bag:W.bag,eq:W.eq,boss:[...W.boss]},S:{done:[...S.done],titles:S.titles,title:S.title,found:S.found,story:S.story,step:S.step},
  M:{coop:M.coop,brk:M.brk,quizOk:M.quizOk,histOk:M.histOk,ojak:M.ojak,titles:[...M.titles],pax:M.pax,stopsServed:M.stopsServed,missed:M.missed,laps:M.laps,snack:M.snack,nap:M.nap,turf:[...M.turf],photo:M.photo}}));M.lastSave=Date.now();}catch(_){}}
function loadSave(){try{const j=JSON.parse(localStorage.getItem(SAVE)||"null");return j&&j.v===1?j:null;}catch(_){return null;}}
function restore(j,silent=false){if(!G)G=window.__g;const P=G.P;const opt={dept:j.dept};
  if(j.role==="cat")opt.resumeAt=j.P;
  A.startRole(j.role,opt);G.closeCard();
  Object.assign(R,{lv:j.lv,xp:j.xp,club:j.club,climb:j.climb||0});R.perks=new Set(j.perks);R.s=j.s||{};Object.assign(R.cnt,j.cnt||{});R.stamps=new Set(j.stamps||[]);R.evDone=new Set(j.evDone||[]);
  if(j.lab!=null)R.lab=G.B[j.lab];if(j.office!=null)R.office=G.B[j.office];
  Object.assign(P,{x:j.P.x,z:j.P.z,st:j.P.st,gpa:j.P.gpa,rep:j.P.rep,pay:j.P.pay,major:j.P.major});
  if(j.P.tt&&j.P.tt.length){const by=new Map(G.COURSES.map(c=>[c.code,c]));P.tt=j.P.tt.map(k=>by.get(k)).filter(Boolean);}
  W.stats=j.W.stats;W.bag=j.W.bag;W.eq=j.W.eq;W.boss=new Set(j.W.boss);
  S.done=new Set(j.S.done);S.titles=j.S.titles||[];S.found=j.S.found||0;if(j.S.story&&!S.done.has((X._story.STORIES[j.S.story.role]||{}).id)){S.story=j.S.story;S.step=j.S.step;}else S.story=null;
  const m=j.M||{};Object.assign(M,m);M.titles=new Set(m.titles||[]);M.turf=new Set(m.turf||[]);
  // 시간: 저장한 날 아침으로 (밤사이 일은 건너뛴다)
  const d=Math.floor(j.t/1440);G.t=Math.max(G.t,d*1440+Math.max(8*60,Math.floor(j.t%1440)));G.simStep(0.01,true);R.day=G.dayIdx();
  G.newDayClasses();setTitle(j.S.title);G.markSide();A.renderUI();if(!silent)G.toast(`이어하기: ${A.ROLES[j.role].name} Lv ${j.lv}`);}

/* ───────── RPGX에 덧붙이기 ───────── */
function boot(){X=window.RPGX;if(!X||!X._story||!window.RPG||!window.RPG._){setTimeout(boot,50);return;}
  A=window.RPG._;R=window.__rpg;W=window.__rpgw;S=window.__rpgs;
  Object.assign(A.ROLES,NEWROLES);
  const base={...X};const chain=(k,fn,first)=>{X[k]=(...a)=>{if(first){const r0=fn(...a);if(r0!==undefined)return r0;return base[k]?base[k](...a):undefined;}let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  chain("start",role=>{G=window.__g;if(role==="driver"||role==="cat"||role==="cook"){G.P.tt=[];G.P.profOf=new Map();G.P.major=null;}
    if(role==="cook"){try{window.ASSETS&&window.ASSETS.setPlayerLook&&window.ASSETS.setPlayerLook("staff");}catch(_){}const k=G.FOODS.find(b=>/학생회관/.test(b.name))||G.SU||G.FOODS[0];if(k){const d=G.NODES[k.door]||[k.c[0],k.c[1]];const f=G.freeSpot(d[0],d[1],k.c[0],k.c[1]);G.P.x=f[0];G.P.z=f[1];}}
    if(role==="cat"){const a=G.D.a.find(a=>a.n==="자하연");if(a){G.P.x=a.p[0][0];G.P.z=a.p[0][1];}} // 몸 크기는 assets.js setPlayerLook이 정한다
    if(role==="driver"){const b=myBus();if(b){G.P.x=b.x;G.P.z=b.z;}}});
  chain("rankName",()=>{const ro=A.roleOf();const rk=rankOf();return rk===ro.name||rk.endsWith(ro.name)?rk:`${ro.name}, ${rk}`;},true);
  chain("goalVal",k=>{switch(k){case "pax":return M.pax;case "served":return M.stopsServed;case "missedLow":return M.stopsServed>=10&&M.missed<=3?1:0;case "laps":return M.laps;
    case "snack":return M.snack;case "nap":return M.nap;case "turf":return M.turf.size;case "photo":return M.photo;}},true);
  chain("tip",()=>{{const ro=A.ROLES[R.role];if(ro&&ro.tip){try{const t=ro.tip();if(t)return t;}catch(_){}}}if(R.role==="driver"){const b=myBus();return b&&b.wait>0?"정류장에 섰어요! E로 문을 열고 승객을 태우세요.":"셔틀이 다음 정류장으로 달리는 중. 정류장에 서면 E.";}
    if(R.role==="cat"){const nx=TURF.find(t=>!M.turf.has(t[0]));return nx?`다음 영역 후보: ${nx[1]}. 사람에게 다가가 E로 애교, 빈 곳에서 E로 낮잠.`:"모든 명당이 내 영역! 낮잠이나 자자.";}},true);
  chain("intro",()=>{{const ro=A.ROLES[R.role];if(ro&&ro.intro){try{return ro.intro();}catch(_){}}}if(R.role==="driver")return `<p>배차: 교내 셔틀 1호차. 실제 정류장 ${G.STOPS.map(s=>E(s.name)).join(" → ")}.</p>`;if(R.role==="cat")return `<p>영역 후보 ${TURF.length}곳: ${TURF.map(t=>t[1]).join(", ")}.</p>`;});
  chain("interact",()=>{if(R.role==="driver"){if(driverServe())return true;G.cardOpen("🚌 운전석","교내 셔틀 1호차",`<p>승객 ${M.pax}명, 정차 ${M.stopsServed}곳, 놓친 곳 ${M.missed}곳, 왕복 ${M.laps}번</p>`);G.act("계속 운행",G.closeCard,true);if(G.hourOf()>=18)G.act("운행 종료하고 퇴근 (다음 날 08:00)",()=>{A.xp(15);G.sleep();});return true;}
    if(R.role==="cat"){const P=G.P;const t=G.npcs.find(n=>n.vis&&Math.hypot(n.x-P.x,n.z-P.z)<6);if(t){G.cardOpen(t.name,"사람",`<p></p>`);catTalk(t);return true;}
      for(const [id,n,f] of TURF){const c=f();if(c&&!M.turf.has(id)&&Math.hypot(P.x-c[0],P.z-c[1])<18){M.turf.add(id);A.xp(25,"영역");G.toast(`영역 표시: ${n} (${M.turf.size}/${TURF.length})`);return true;}}
      catNap();return true;}},true);
  chain("hint",hint=>{if(R.role==="driver"){const b=myBus();return b&&b.wait>0&&b.stop?(M.served?`${E(b.stop.name)}, 승객 탑승 중`:`<kbd>E</kbd> ${E(b.stop.name)} 문 열기`):"셔틀 운행 중, E 운전석 메뉴";}
    if(R.role==="cat"&&!G.P.inside){const P=G.P;for(const [id,n,f] of TURF){const c=f();if(c&&!M.turf.has(id)&&Math.hypot(P.x-c[0],P.z-c[1])<18)return `<kbd>E</kbd> ${E(n)}에 영역 표시`;}if(!hint||/정류장/.test(hint))return "<kbd>E</kbd> 낮잠 자기";}},true);
  chain("bcard",b=>{const P=G.P,H=G.hourOf();
    if(R.role==="cat"){G.closeCard();G.exitBuilding&&P.inside&&G.exitBuilding();G.toast("고양이는 들어갈 수 없다. 문 앞에서 야옹.");return;}
    if(b===G.SU){if(R.role==="student"&&H>=7.5&&H<9.5&&!P.ateMeal["아침"])G.act("🍚 천원의 아침 (1,000원)",()=>{P.ateMeal["아침"]=true;P.pay-=1000;A.st(45);M.brk++;A.xp(10,"천원의 아침");G.toast(pk(BRK_LINES));G.renderBuildingCard(b);},true);
      if(!M.coop)G.act("생협 조합원 가입 (출자금 10,000원)",()=>{if(P.pay<Cheat.need(10000))return G.toast("관악페이가 모자라요");P.pay-=10000;M.coop=true;X._.give("choco",true);G.toast("조합원 가입! 생협 물건 10% 할인, 학생 수첩 증정");G.renderBuildingCard(b);});}});
  chain("frame",()=>{if(!G||!A)return;const H=G.hourOf();if(R.role==="driver")driverFrame();
    if((H>=3&&H<5)&&!G.P.inside)M.nightOwl=true;
    const now=performance.now();if(now-M.lastTitleChk>1500){M.lastTitleChk=now;if(R.started)checkTitles();}
    if(R.started&&Date.now()-M.lastSave>20000){if(window.RPGSave){M.lastSave=Date.now();window.RPGSave.save("auto",true);}else snapshot();}
    // 토요일 18~21시 잔디광장 축제, 하루 한 번
    if(!QUIET&&R.started&&G.wday()===5&&H>=18&&H<21&&M.festival!==G.dayIdx()&&!G.P.inside){M.festival=G.dayIdx();A.R.queue.push(festivalCard);}});
  chain("newDay",()=>{if(QUIET||!R.started)return;A.R.queue.push(()=>A.runEvent(rr()<0.5?histEvent():(quizEvent()||histEvent())));});
  chain("levelUp",lv=>{if((lv-1)%3===0&&lv>1){G.toast("신분 상승: "+rankOf());G.post("관악당봇","누군가 '"+rankOf()+"'(으)로 올라섰습니다");}});
  const bs=base.statusHTML;X.statusHTML=()=>(bs?bs():"")+`<h4 style="margin:6px 0 2px">신분, 칭호</h4><p>${E(rankOf())}, 업적 칭호 ${M.titles.size}/${TITLES.length}</p>`;
  chain("picker",()=>{if(window.RPGSave)return;const j=loadSave();if(!j||!A.ROLES[j.role])return;const ro=A.ROLES[j.role];
    const btn=document.createElement("button");btn.type="button";btn.className="pri";btn.textContent=`▶ 이어하기: ${ro.icon} ${ro.name} Lv ${j.lv}`;btn.onclick=()=>restore(j);$("cacts").appendChild(btn);});
  // 무작위 사건에 퀴즈 섞기
  // 사건 주기마다 25% 확률로 퀴즈
  setInterval(()=>{if(QUIET||!R.started||!G)return;if(rr()<0.04&&$("card").hidden&&!G.P.inside&&G.speed>0)A.R.queue.push(()=>A.runEvent(rr()<0.6?(quizEvent()||histEvent()):histEvent()));},15000);
  // 칭호 버튼
  const add=()=>{const btns=document.querySelector("#hud .btns");if(!btns){setTimeout(add,300);return;}if($("titleBtn"))return;const b=document.createElement("button");b.type="button";b.id="titleBtn";b.textContent="칭호";b.onclick=titleCard;btns.appendChild(b);};add();
  // 아이폰 Safari는 beforeunload를 거의 부르지 않는다. 앱 전환이나 탭 닫기 때 오는 pagehide, 화면 가림에도 이 기기에 저장해 둔다.
  const flush=()=>{if(R.started){if(window.RPGSave)window.RPGSave.save("auto",true);else snapshot();M.lastSave=Date.now();}};
  addEventListener("beforeunload",flush);addEventListener("pagehide",flush);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flush();});
  X._more={M,TITLES,HIST,checkTitles,titleCard,snapshot,loadSave,restore,quizEvent,histEvent,festivalCard,driverServe,catNap,rankOf,TURF};}
boot();
})();
