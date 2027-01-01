/* 관악 RPG 4차: 새 직업 3종 — 배달 라이더, 캠퍼스 지킴이(야간 경비), 자하연 오리.
   기획 근거: claude.ai 프로젝트 문서 「직업-시스템-설계.md」(라이더, 지킴이), 「서울대-도시전설-퀘스트-소스북.md」(Q2 "여기엔 아무것도 없습니다", Q11 들개 대처 요령).
   원칙: 비전투, 실존 인물 이름 금지, 웃음의 대상은 제도와 상황(동 번호, 엘리베이터, 벙커 소문). 지킴이는 해 보면 존경심이 생기는 직업으로.
   오리는 고양이와 같은 규칙: 사람 음식(빵)을 받지 않는 것이 게임 규칙이다.
   붙이는 방식은 rpg-more.js와 같다: RPGX 훅을 체인으로 감싸고, 자기 역할이 아니면 아무것도 하지 않는다. */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const won=n=>Math.round(n).toLocaleString()+"원";
const KEY="gwanak.jobs.v1";
let G=null,A=null,R=null,X=null,T=null;

/* ───────── 저장 (gwanak* 키라 서버 세이브에도 같이 실린다) ───────── */
const J=Object.assign({deliv:0,tips:0,dongs:[],ontime:0,late:0,patrol:0,guide:0,nothing:0,calm:0,rounds:0,ducklings:0,refuse:0,cross:0,swim:0,photo:0},
  (()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(J));}catch(_){}};
window.__rpgj=J;

/* ───────── 직업 정의 ───────── */
const JOBS={
 rider:{name:"배달 라이더",icon:"🛵",color:"#e4572e",tag:"라이더",
   pitch:"샤로수길 음식을 정문에서 받아 캠퍼스 곳곳으로 나릅니다. 주소는 늘 'OOO동'뿐. 오토바이라 제일 빠르지만 건물은 로비까지만, 높은 동은 엘리베이터 지옥이에요.",
   ability:"오토바이(이동 2.2배), E로 배달 앱 열기, 동 번호 암기",goals:[["deliv","배달 완료",12],["tips","받은 팁(원)",20000],["dongs","외운 동 번호",8],["ontime","제시간 배달",10]]},
 guard:{name:"캠퍼스 지킴이",icon:"🔦",color:"#3d5a80",tag:"지킴이",
   pitch:"밤 9시, 모두가 떠난 캠퍼스를 지킵니다. 손전등을 들고 순찰 지점을 돌고, 늦게까지 남은 학생을 집에 보내고, 벙커 소문을 묻는 학생에게는 언제나 같은 대답을 하세요.",
   ability:"야간 순찰(손전등), 귀가 안내, 「아무것도 없습니다」",goals:[["patrol","순찰 지점 확인",14],["guide","늦은 학생 귀가 안내",6],["nothing","\"아무것도 없습니다\"",10],["calm","들개 무사히 지나치기",3]]},
 duck:{name:"자하연 오리",icon:"🦆",color:"#3f8f5a",tag:"오리",
   pitch:"자하연의 청둥오리가 됩니다. 캠퍼스 곳곳에 흩어진 아기 오리 다섯 마리를 찾아 줄줄이 데리고 연못으로 돌아오세요. 사람들이 빵을 주려 하면 정중히 거절. 빵은 오리 배를 아프게 해요.",
   ability:"수영(자하연에서 체력 회복), 아기 오리 줄 세우기, 꽥",goals:[["ducklings","아기 오리 집에 데려오기",5],["refuse","빵 정중히 거절",5],["cross","오리 가족 길 건너기",3],["swim","자하연 수영(분)",60]]}};
const RANKS={rider:["배달 초보","동네 라이더","관악 라이더","301동 마스터","배달의 신"],
 guard:["수습 지킴이","야간 순찰조","캠퍼스 지킴이","관악의 눈","잠들지 않는 수호자"],
 duck:["알","아기 오리","자하연 오리","연못의 주인","관악 오리 대장"]};
const mine=()=>R&&JOBS[R.role];

/* ───────── 공통 도우미 ───────── */
const near=(c,r)=>c&&Math.hypot(G.P.x-c[0],G.P.z-c[1])<r;
const cen=a=>a&&[a.p.reduce((s,p)=>s+p[0],0)/a.p.length,a.p.reduce((s,p)=>s+p[1],0)/a.p.length];
const door=b=>b&&(G.NODES[b.door]?G.NODES[b.door].slice(0,2):[b.c[0],b.c[1]]);
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function spot(c){const f=G.freeSpot?G.freeSpot(c[0],c[1],c[0]+1,c[1]):c;return [f[0],f[1]];}
function setQuest(title,c,label){const P=G.P;P.quests=P.quests.filter(q=>!(q.rpg&&q.kind==="job"));
  if(c)P.quests.unshift({rpg:true,kind:"job",type:"rpg",target:{c,top:G.hAt(c[0],c[1])+2,label},title,from:{name:JOBS[R.role].name,rel:0},done:false});G.markSide();}
const nearNpc=r=>G.npcs.find(n=>n.vis&&Math.hypot(n.x-G.P.x,n.z-G.P.z)<r);
function bounce(msg){G.closeCard();if(G.P.inside&&G.exitBuilding)G.exitBuilding();G.toast(msg);}

/* ═════════ 🛵 배달 라이더 ═════════ */
const SHOPS=["샤로수길 마라탕집","샤로수길 수제버거","녹두거리 떡볶이","낙성대 족발","서울대입구역 치킨","샤로수길 쌀국수","봉천동 피자"];
const MENUS=[["떡볶이+튀김","문 앞에 두고 벨 누르지 마세요"],["치킨 한 마리","콜라 꼭 챙겨 주세요"],["마라탕","3단계로 했는데 4단계로 주세요"],["족발 소(小)","조교실이라 조용히 부탁드려요"],
 ["피자 라지 두 판","조별과제 중입니다. 살려 주세요"],["쌀국수","젓가락 2개요 (혼자 먹음)"],["수제버거 세트","감자튀김 눅눅해지기 전에…"],["김밥 열 줄","동아리 회의용이에요"]];
const NIGHT_LAB=["붕어빵 열두 마리","귤 한 상자"];
const REVIEW_OK=["★★★★★ 301동인데 이 속도 실화?","★★★★★ 따뜻하게 왔어요. 동 번호 정확히 찾으심","★★★★☆ 엘리베이터 때문에 늦은 건 이해합니다","★★★★★ 조별과제 살렸습니다"];
const REVIEW_LATE=["★★☆☆☆ 식었어요… 그래도 기사님 고생하셨어요","★☆☆☆☆ 마라탕이 아니라 마라 국물 냉채","★★★☆☆ 동 번호가 어렵긴 하죠"];
const RD={order:null,offers:null};
function mkOffer(){const P=G.P;const pool=G.NAMED.filter(b=>b.dong&&b.door!=null&&Math.hypot(b.c[0]-G.GATE[0],b.c[1]-G.GATE[1])>150);if(!pool.length)return null;
  const b=pk(pool);const H=G.hourOf();const lab=(H>=22||H<4)&&G.LABS.includes(b);const [menu,req]=lab?[pk(NIGHT_LAB),"경비실에 맡겨 주세요. 내일 아침 간식이에요"]:pk(MENUS);
  const dist=Math.hypot(b.c[0]-G.GATE[0],b.c[1]-G.GATE[1])+Math.hypot(P.x-G.GATE[0],P.z-G.GATE[1]);
  return {b,shop:pk(SHOPS),menu,req,limit:Math.round(8+dist/120),fee:Math.round((3000+dist*2)/100)*100,picked:false,due:0};}
function riderApp(){const P=G.P;
  if(RD.order){const o=RD.order;const left=Math.round(o.due-G.t);
    G.cardOpen("🛵 배달 앱","진행 중인 배달",`<p><b>${E(o.shop)}</b>, ${E(o.menu)}</p><p>배달지: <b>${E(o.b.dong)}동</b> ${o.picked?"":"(먼저 정문에서 음식 받기)"}</p><p class="note">요청사항: ${E(o.req)}<br>${o.picked?(left>=0?`남은 시간 ${left}분`:`${-left}분 지각 중…`):"정문 라이더 대기소에서 E"}</p>`);
    G.act("계속 달리기",G.closeCard,true);G.act("배달 취소 (평점 하락)",()=>{RD.order=null;setQuest(null);P.rep=Math.max(0,P.rep-1);G.closeCard();G.toast("배달을 취소했다. 사장님 한숨 소리가 들린다");});return;}
  RD.offers=[mkOffer(),mkOffer(),mkOffer()].filter(Boolean);
  G.cardOpen("🛵 배달 앱","새 주문, 주소는 동 번호뿐",`<p>정문 라이더 대기소에서 음식을 받아 배달지까지. 건물 문 앞에서 E로 전달해요.</p><p class="note">외운 동 번호 ${J.dongs.length}개, 오늘 날씨 ${G.RAIN&&G.RAIN.on?"비 (배달비 +50%)":"맑음"}</p>`);
  for(const o of RD.offers){const rain=G.RAIN&&G.RAIN.on;if(rain)o.fee=Math.round(o.fee*1.5/100)*100;const known=J.dongs.includes(o.b.dong);
    G.act(`${o.b.dong}동${known?" ✓":""}, ${o.menu}, ${won(o.fee)}, ${o.limit}분`,()=>{RD.order=o;G.closeCard();
      if(near(G.GATE,25)){pickUp();}else{setQuest("음식 받기: 정문 라이더 대기소",G.GATE,"라이더 대기소");G.toast("수락! 정문에서 음식부터 받자");}},o===RD.offers[0]);}
  G.act("나중에",G.closeCard);}
function pickUp(){const o=RD.order;o.picked=true;o.due=G.t+o.limit;setQuest(`배달: ${o.b.dong}동 (${o.menu})`,door(o.b),o.b.dong+"동");
  G.toast(`${o.shop}에서 ${o.menu} 픽업! ${o.limit}분 안에 ${o.b.dong}동으로`);}
function deliver(b){const o=RD.order,P=G.P;
  if(b.fl>=6){G.skipMinutes(2+Math.floor(rr()*3));G.toast("엘리베이터 기다리는 중… 계단이 더 빨랐을지도");}
  const late=G.t>o.due;const tip=late?0:Math.round((500+rr()*2500)/100)*100;P.pay+=o.fee+tip;J.deliv++;J.tips+=tip;if(late)J.late++;else J.ontime++;
  const first=!J.dongs.includes(b.dong);if(first)J.dongs.push(b.dong);save();
  A.xp(late?10:20+(first?10:0),"배달");RD.order=null;setQuest(null);
  const rv=late?pk(REVIEW_LATE):pk(REVIEW_OK);G.post("배달 리뷰",rv);
  G.cardOpen("✅ 배달 완료",`${b.dong}동, ${E(b.label||"")}`,`<p>${E(o.menu)} 전달 완료. 배달비 ${won(o.fee)}${tip?` + 팁 ${won(tip)}`:""}</p>${first?`<p>새 동 번호를 외웠다: <b>${E(b.dong)}동</b> = ${E((b.label||"").replace(/^\S+동\s*/,""))}</p>`:""}<p class="note">리뷰: ${E(rv)}</p>`);
  G.act("다음 주문 받기",riderApp,true);G.act("닫기",G.closeCard);}

/* ═════════ 🔦 캠퍼스 지킴이 ═════════ */
const GD={seen:new Set(),light:null,lastDog:-1};
const CHECK=[["lib","중앙도서관",()=>door(G.LIB)],["su","학생회관",()=>door(G.SU)],["admin","행정관",()=>door(G.ADMIN)],["jaha","자하연",()=>cen(G.JAHA)],
 ["budle","버들골",()=>cen(G.BUDLE)],["gate","정문",()=>G.GATE],["dorm","관악사",()=>door(G.DORMS&&G.DORMS[0])]];
const onDuty=()=>{const H=G.hourOf();return H>=21||H<6;};
const PATROL=[
 ["연구실 불이 아직 켜져 있다. 창 너머로 대학원생이 손을 흔든다.",[["손 흔들어 주기",()=>{G.P.rep++;return "서로 고개를 끄덕였다. 오늘 밤도 둘 다 고생이다.";}],["\"너무 늦지 마세요\" 메모 붙이기",()=>{A.xp(5);return "다음 날 메모 옆에 '감사합니다 :)'가 붙어 있었다.";}]]],
 ["열람실 구석에서 학생 하나가 책에 얼굴을 묻고 잠들어 있다.",[["조용히 깨워서 막차 시간 알려 주기",()=>{J.guide++;save();A.xp(10);return "\"헉, 심야셔틀!\" 학생이 고맙다며 뛰어갔다.";}],["난방만 확인하고 그대로 두기",()=>"코 고는 소리가 일정하다. 이상 없음."]]],
 ["학생이 다가와 따뜻한 캔커피를 내민다. \"늘 감사합니다.\"",[["고맙게 받기",()=>{A.st(20);return "손이 따뜻해졌다. 체력 +20";}],["\"학생이 마셔요\"",()=>{G.P.rep++;return "학생이 웃으며 두 캔을 꺼냈다. 하나는 원래 자기 거였다.";}]]],
 ["까망이가 어디선가 나타나 순찰을 따라온다.",[["같이 걷기",()=>{A.xp(5);return "까망이는 정확히 세 지점을 따라오다 버들골에서 사라졌다. 고양이에게도 근무 구역이 있다.";}]]],
 ["아무 이상 없음. 오늘따라 별이 잘 보인다.",[["잠깐 올려다보기",()=>{A.st(5);return "관악산 능선 위로 별 하나. 이상 없음.";}]]],
 ["문이 살짝 열린 강의실. 칠판에 '이번 시험 범위: 전부'라고 적혀 있다.",[["문 잠그기",()=>{A.xp(5);return "철컥. 범위는 잠글 수 없었다.";}]]]];
function bunkerEvent(){const n=J.nothing+1;const line=n>=10&&n%10===0?"…없다니까요.":"여기엔 아무것도 없습니다.";
  A.runEvent({id:"nothing"+Date.now(),t:"질문하는 학생",b:pk(["\"저 공대 뒤쪽에 지하 벙커 있죠? 태권V 나오는 거.\"","\"강당 천장 열리는 거 보셨어요?\"","\"본부 지하에서 터널 이어진다던데, 맞죠?\"","\"수영장 바닥 갈라지면 미사일 나온다는 거 진짜예요?\""]),
    ch:[[`「${line}」`,()=>{J.nothing++;save();A.xp(8,"직업 정신");return n>=10?"학생이 \"역시…\" 하며 더 확신에 찬 얼굴로 돌아갔다.":"학생은 수상하다는 표정으로 돌아갔다. 정말로 아무것도 없는데.";}],
      ["(속마음을 말해 보려 한다)",()=>"입이 떨어지지 않는다. 직업 정신은 생각보다 튼튼하다."]]});}
function dogEvent(){GD.lastDog=G.dayIdx();
  A.runEvent({id:"gdog"+Date.now(),t:"들개 두 마리",b:"버들골 쪽 길목에 들개 두 마리가 서 있다. 귀가 쫑긋하다.",
    ch:[["눈 마주치지 않고 천천히 옆길로",()=>{J.calm++;save();A.xp(15,"침착");return "들개들은 관심 없다는 듯 하품을 했다. 무사 통과.";}],
      ["손전등을 비추며 뒤돌아 뛰기",()=>{A.st(-25);return "뛰기 시작하자 따라온다! 한참 돌아서야 따돌렸다. 체력 −25. 뒤돌아 뛰면 안 된다.";}]]});}
function guardCheck(id,name){const P=G.P;GD.seen.add(id);J.patrol++;save();A.xp(12,"순찰");
  if(GD.seen.size>=CHECK.length){GD.seen.clear();J.rounds++;save();A.xp(40,"순찰 한 바퀴");G.toast("순찰 한 바퀴 완료! 이상 없음");}
  nextCheck();
  if(id==="budle"&&GD.lastDog!==G.dayIdx()&&rr()<0.7)return dogEvent();
  if(rr()<0.3)return bunkerEvent();
  const [b,ch]=pk(PATROL);A.runEvent({id:"pat"+Date.now(),t:`순찰: ${name}`,b,ch});}
function nextCheck(){const nx=CHECK.find(([id,,f])=>!GD.seen.has(id)&&f());if(nx)setQuest(`순찰: ${nx[1]}`,nx[2](),nx[1]);else setQuest(null);}
function guardTalk(n){const H=G.hourOf();
  if(H>=23||H<5){G.cardOpen(n.name,"늦은 밤",`<p>"${E(pk(["과제가 안 끝나서요…","심야셔틀 몇 시까지예요?","잠깐 바람 쐬러 나왔어요","실험이 아직…"]))}"</p>`);
    G.act("\"늦었어요, 조심히 들어가요\"",()=>{J.guide++;save();A.xp(10,"안내");G.closeCard();G.toast(n.name+": \"네, 감사합니다!\"");},true);
    G.act("심야셔틀 시간 알려 주기 (02:00 막차)",()=>{J.guide++;save();A.xp(10,"안내");G.closeCard();G.toast("막차는 302동에서 02:00");});G.act("닫기",G.closeCard);return true;}
  return false;}
function lightOn(on){const P=G.P;if(on&&!GD.light){const s=new T.SpotLight(0xfff2c4,3.2,32,0.42,0.6,1.2);s.position.set(0,1.6,0.3);const t=new T.Object3D();t.position.set(0,0,8);P.obj.add(s);P.obj.add(t);s.target=t;GD.light=[s,t];}
  if(GD.light){GD.light[0].visible=on;}}
function lightOff(){if(GD.light){G.P.obj.remove(GD.light[0]);G.P.obj.remove(GD.light[1]);GD.light=null;}}

/* ═════════ 🦆 자하연 오리 ═════════ */
function buildDuck(baby){const g=new T.Group();const L=c=>new T.MeshLambertMaterial({color:c});
  const S=(r,c,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(new T.SphereGeometry(r,10,8),L(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m);return m;};
  if(baby){S(0.14,"#f2d16b",0,0.13,0,1,0.85,1.25);S(0.09,"#e8c25a",0,0.27,0.11,1,1,1);const b=S(0.035,"#f08a24",0,0.26,0.2,1,0.6,1.4);
    for(const x of [-0.04,0.04]){S(0.015,"#1a1a1a",x,0.29,0.18,1,1,1);}return g;}
  S(0.3,"#8a7a63",0,0.32,0,0.95,0.7,1.35);S(0.22,"#6d6052",0,0.38,-0.32,0.8,0.6,0.7);           // 몸통, 꼬리 쪽
  S(0.18,"#cfc6b8",0,0.25,0.12,0.85,0.55,1.1);                                                  // 가슴
  S(0.07,"#f5f5f5",0,0.5,0.3,1.25,0.4,1.25);                                                    // 흰 목테
  S(0.17,"#1f6b3a",0,0.66,0.34,0.95,1,1);                                                       // 초록 머리
  S(0.06,"#f2c230",0,0.62,0.52,0.9,0.45,1.6);                                                   // 노란 부리
  for(const x of [-0.09,0.09]){S(0.022,"#111",x,0.7,0.46,1,1,1);}
  for(const x of [-0.08,0.08]){S(0.06,"#f08a24",x,0.03,0.05,1,0.25,1.4);}                       // 주황 발
  S(0.12,"#3b5f9a",-0.24,0.4,-0.05,0.3,0.45,1.1);S(0.12,"#3b5f9a",0.24,0.4,-0.05,0.3,0.45,1.1); // 날개 청색 띠
  return g;}
const DK={babies:[],trail:[],lastXZ:null,onRoad:false,chk:0,home:null};
const BABY_SPOTS=[["버들골 풀숲",()=>cen(G.BUDLE)],["중앙도서관 계단 아래",()=>door(G.LIB)],["학생회관 뒤 그늘",()=>door(G.SU)],["정문 화단",()=>G.GATE],["관악사 언덕 배수로",()=>door(G.DORMS&&G.DORMS[0])]];
function duckSetup(){duckClear();DK.home=cen(G.JAHA)||[76,144];
  BABY_SPOTS.forEach(([name,f],i)=>{const c=f();if(!c)return;const p=spot([c[0]+6,c[1]+4]);
    // Independent poses, one set of geometry and materials for the flock.
    const m=DK.babies.length?DK.babies[0].m.clone():buildDuck(true);m.scale.setScalar(1.6);G.scene.add(m);
    DK.babies.push({i,name,x:p[0],z:p[1],m,state:"lost",ph:rr()*6});}); // 새로 시작할 때마다 새 아기 오리들
  nextBaby();}
function duckClear(){
  for(const b of DK.babies)b.m.removeFromParent();
  DK.babies[0]?.m.traverse(c=>{if(c.isMesh){c.geometry.dispose();c.material.dispose();}});
  DK.babies=[];DK.trail=[];DK.lastXZ=null;
}
function toPond(b){b.state="home";b.r=4+rr()*6;b.ph=rr()*6;}
function nextBaby(){const lost=DK.babies.filter(b=>b.state==="lost");const fol=DK.babies.filter(b=>b.state==="follow");
  if(fol.length&&!lost.length)return setQuest(`아기 오리 ${fol.length}마리 데리고 자하연으로`,DK.home,"자하연");
  const b=lost[0];if(b)setQuest(`아기 오리 찾기: ${b.name}${fol.length?` (따라오는 중 ${fol.length})`:""}`,[b.x,b.z],"아기 오리");
  else if(fol.length)setQuest(`자하연으로 (${fol.length}마리)`,DK.home,"자하연");else setQuest(null);}
function duckFrame(rdt,dt){const P=G.P;const now=performance.now()/1000;
  // 발자국 기록 (0.35m마다)
  if(!DK.lastXZ||Math.hypot(P.x-DK.lastXZ[0],P.z-DK.lastXZ[1])>0.35){DK.trail.push([P.x,P.z]);DK.lastXZ=[P.x,P.z];if(DK.trail.length>200)DK.trail.shift();}
  let k=0;for(const b of DK.babies){
    if(b.state==="follow"){k++;const t=DK.trail[Math.max(0,DK.trail.length-1-k*3)]||[P.x,P.z];b.x+=(t[0]-b.x)*Math.min(1,rdt*8);b.z+=(t[1]-b.z)*Math.min(1,rdt*8);
      const t2=DK.trail[Math.max(0,DK.trail.length-k*3)]||[P.x,P.z];b.m.rotation.y=Math.atan2(t2[0]-b.x,t2[1]-b.z);}
    else if(b.state==="home"){b.ph+=rdt*0.4;b.x=DK.home[0]+Math.cos(b.ph)*b.r;b.z=DK.home[1]+Math.sin(b.ph)*b.r;b.m.rotation.y=-b.ph;}
    else{b.m.rotation.y=Math.sin(now+b.ph)*0.8;}
    b.m.position.set(b.x,G.hAt(b.x,b.z)+(b.state==="lost"?Math.abs(Math.sin(now*3+b.ph))*0.08:0),b.z);}
  // 연못: 수영
  if(G.JAHA&&pip(P.x,P.z,G.JAHA.p)&&!P.inside){J.swim+=dt;if(Math.floor(J.swim*10)%50===0)save();A.st(rdt*1.5);}
  // 집에 도착
  const fol=DK.babies.filter(b=>b.state==="follow");
  if(fol.length&&near(DK.home,28)){for(const b of fol)toPond(b);J.ducklings+=fol.length;save();A.xp(30*fol.length,"아기 오리");
    G.toast(`아기 오리 ${fol.length}마리 무사 귀가! 🐣`);G.post("관악당",pk(["자하연에 아기 오리 줄지어 들어가는 거 봄 ㅠㅠ","오늘 자하연 오리 가족 완전체 된 듯","청둥오리 아빠가 애들 데리고 연못 들어감 (영상 있음)"]));nextBaby();}
  // 셔틀 도로 건너기 (0.3초마다)
  DK.chk-=rdt;if(DK.chk<=0&&G.busPts){DK.chk=0.3;let d=1e9;for(const p of G.busPts){const q=Math.hypot(p[0]-P.x,p[1]-P.z);if(q<d)d=q;}const on=d<3.5;
    if(on&&!DK.onRoad&&fol.length){const bus=G.buses.find(b=>Math.hypot(b.x-P.x,b.z-P.z)<70);J.cross++;save();A.xp(15,"길 건너기");
      G.toast(bus?"셔틀이 멈춰 섰다. 오리 가족이 지나갑니다 🦆🐥🐥":"좌우를 살피고… 오리 가족 무사히 횡단!");if(bus&&rr()<0.5){J.photo++;G.post("관악당","셔틀 기사님이 오리 가족 건널 때까지 기다려 주심");}}
    DK.onRoad=on;}}
function duckTalk(n){G.cardOpen(n.name,"사람",`<p>${E(n.name)}: "${E(pk(["어머 오리다! 빵 줄까?","얘 자하연 오리 아니야? 과자 먹을래?","잠깐만, 가방에 빵 있었는데…"]))}"</p>`);
  G.act("고개를 돌려 빵 사양하기",()=>{J.refuse++;save();A.xp(12,"건강 지킴");G.closeCard();G.toast(pk(["사람이 \"아 빵 주면 안 된다던데\" 하며 빵을 넣었다","빵 대신 사진 한 장. 그게 더 좋다"]));},true);
  G.act("꽥꽥 (인사)",()=>{G.closeCard();if(rr()<0.5){J.photo++;save();G.toast("사진 찍혔다! 관악당 인기글 예약");G.post("익명","자하연 오리가 나한테 인사함 (진짜임)");}else G.toast("꽥!");A.st(3);});
  G.act("닫기",G.closeCard);}

/* ───────── 몸 등록 (assets.js의 NONHUMAN / ROLE_LOOK) ───────── */
function registerLooks(){const AS=window.ASSETS;if(!AS||!AS.NONHUMAN){setTimeout(registerLooks,200);return;}
  AS.NONHUMAN.duck={dispose:AS.disposeCharacter,size:1.6,objScale:0.5,rotY:0,build:()=>buildDuck(false)};
  if(AS.looks){AS.looks.rider={label:"배달 라이더",top:["#2c3e50","#1f2a36"],bot:["#2b2b2b"],shoe:["#1a1a1a"],extra:["cap","vest2","bigpack"]};
    AS.looks.guard={label:"캠퍼스 지킴이",top:["#33415c","#2c3a52"],bot:["#2a2d36"],shoe:["#151515"],extra:["cap","vest","lanyard"]};}
  if(AS.ROLE_LOOK){AS.ROLE_LOOK.rider="rider";AS.ROLE_LOOK.guard="guard";}
  if(R&&JOBS[R.role]&&R.started&&AS.setPlayerLook)AS.setPlayerLook(R.role);}

/* ───────── RPGX에 덧붙이기 ───────── */
function boot(){X=window.RPGX;if(!X||!X._more||!window.RPG||!window.RPG._||!window.__g||!window.THREE){setTimeout(boot,60);return;}
  A=window.RPG._;R=window.__rpg;G=window.__g;T=window.THREE;
  Object.assign(A.ROLES,JOBS);X._jobRanks=RANKS;registerLooks();
  // 첫 역할 고르기 화면이 이 파일보다 먼저 떴으면 버튼을 덧붙인다
  {const grid=$("roleGrid");if(grid&&!grid.classList.contains("jgate"))for(const k in JOBS){if(grid.querySelector(`[data-role=${k}]`))continue;const ro=JOBS[k];const b=document.createElement("button");b.type="button";b.dataset.role=k;
    b.innerHTML=`<b>${ro.icon} ${E(ro.name)}</b><br><small>${E(ro.pitch)}</small>`;b.onclick=()=>{A.startRole(k);A.intro();};grid.appendChild(b);}}
  const base={...X};const chain=(k,fn,first)=>{X[k]=(...a)=>{if(first){const r0=fn(...a);if(r0!==undefined)return r0;return base[k]?base[k](...a):undefined;}let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  chain("start",role=>{G=window.__g;const P=G.P;P.spdMul=role==="rider"?2.2:1;if(role!=="guard")lightOff();if(role!=="duck")duckClear();
    RD.order=null;if(!JOBS[role])return;P.tt=[];P.profOf=new Map();P.major=null;
    if(role==="rider"){const p=spot(G.GATE);P.x=p[0];P.z=p[1];setQuest("배달 앱을 열어 첫 주문 받기 (E)",null);}
    if(role==="guard"){const p=spot(G.GATE);P.x=p[0];P.z=p[1];const d=G.dayIdx();if(G.hourOf()<21&&G.hourOf()>=6){G.t=d*1440+21*60;G.simStep(0.01,true);}GD.seen.clear();nextCheck();}
    if(role==="duck"){const c=cen(G.JAHA)||[76,144];P.x=c[0];P.z=c[1];duckSetup();}});
  chain("rankName",()=>{if(!mine())return;const l=RANKS[R.role];const rk=l[Math.min(l.length-1,Math.floor((R.lv-1)/3))];return `${JOBS[R.role].name}, ${rk}`;},true);
  chain("goalVal",k=>{if(!mine())return;const v={deliv:J.deliv,tips:J.tips,dongs:J.dongs.length,ontime:J.ontime,patrol:J.patrol,guide:J.guide,nothing:J.nothing,calm:J.calm,ducklings:J.ducklings,refuse:J.refuse,cross:J.cross,swim:Math.floor(J.swim)}[k];return v;},true);
  chain("tip",()=>{if(R.role==="rider")return RD.order?(RD.order.picked?`${RD.order.b.dong}동으로! 건물 문 앞에서 E. 남은 시간 ${Math.round(RD.order.due-G.t)}분`:"정문 라이더 대기소에서 E로 음식 받기"):"E로 배달 앱을 열어 주문을 받으세요. Shift로 더 빠르게.";
    if(R.role==="guard")return onDuty()?"순찰 지점에서 E. 밤 11시가 넘으면 남은 학생에게 E로 귀가 안내.":"근무 시간이 아니에요 (21:00~06:00). E로 퇴근하고 쉬기.";
    if(R.role==="duck"){const n=DK.babies.filter(b=>b.state==="lost").length;return n?`아기 오리 ${n}마리가 캠퍼스에서 길을 잃었어요. 다가가 E로 데려오기.`:"다 모였어요! 자하연에서 헤엄치며 쉬세요.";}},true);
  chain("intro",()=>{if(R.role==="rider")return `<p>정문 라이더 대기소에서 시작해요. 주문엔 동 번호만 나옵니다. 처음 가는 동을 배달하면 그 번호를 외워요.</p>`;
    if(R.role==="guard")return `<p>근무: 21:00~06:00. 순찰 지점 ${CHECK.length}곳: ${CHECK.map(c=>c[1]).join(" → ")}.</p><p class="note">버들골에서는 들개를 조심하세요. 뒤돌아 뛰지 말고 천천히 옆길로.</p>`;
    if(R.role==="duck")return `<p>아기 오리가 있는 곳: ${BABY_SPOTS.map(s=>s[0]).join(", ")}. 데리고 다니다 셔틀 길을 건너면 셔틀이 기다려 줘요.</p>`;});
  chain("interact",()=>{if(!mine())return;const P=G.P;
    if(R.role==="rider"){if(G.facing&&!P.inside)return;if(RD.order&&!RD.order.picked&&near(G.GATE,25)){pickUp();return true;}riderApp();return true;}
    if(R.role==="guard"){if(!onDuty()){G.cardOpen("🔦 근무 끝","교대 시간",`<p>해가 떴다. 오늘 밤 순찰 ${GD.seen.size}/${CHECK.length}곳, 지금까지 ${J.rounds}바퀴.</p>`);
        G.act("퇴근하고 자기 (21:00 출근)",()=>{const H=G.hourOf();const m=Math.round(((21-H+24)%24)*60);G.skipMinutes(m);P.st=(window.Vitals?Vitals.stMax:100);GD.seen.clear();nextCheck();G.closeCard();G.toast("출근! 손전등 배터리 확인");},true);G.act("닫기",G.closeCard);return true;}
      for(const [id,name,f] of CHECK){const c=f();if(c&&!GD.seen.has(id)&&near(c,16)){guardCheck(id,name);return true;}}
      const n=nearNpc(6);if(n&&guardTalk(n))return true;return;}
    if(R.role==="duck"){const b=DK.babies.find(b=>b.state==="lost"&&Math.hypot(b.x-P.x,b.z-P.z)<7);
      if(b){b.state="follow";A.xp(10);G.toast(`${b.name}에서 아기 오리 발견! 삐약 (${DK.babies.filter(x=>x.state==="follow").length}마리 따라오는 중)`);nextBaby();return true;}
      const n=nearNpc(6);if(n){duckTalk(n);return true;}
      G.cardOpen("🦆 오리","잠깐 쉬기",`<p>깃털을 고르고 한숨 돌린다.</p>`);G.act("깃털 고르기 (15분)",()=>{G.skipMinutes(15);A.st(15);G.closeCard();G.toast("반짝반짝. 체력 +15");},true);G.act("닫기",G.closeCard);return true;}},true);
  chain("hint",hint=>{if(!mine()||G.P.inside)return;const P=G.P;
    if(R.role==="rider"){if(RD.order&&!RD.order.picked&&near(G.GATE,25))return "<kbd>E</kbd> 음식 받기";if(RD.order&&RD.order.picked&&G.facing===RD.order.b)return `<kbd>E</kbd> ${E(RD.order.b.dong)}동 배달하기`;if(!G.facing)return RD.order?"<kbd>E</kbd> 배달 앱":"<kbd>E</kbd> 배달 앱 열기";return;}
    if(R.role==="guard"){if(onDuty()){for(const [id,name,f] of CHECK){const c=f();if(c&&!GD.seen.has(id)&&near(c,16))return `<kbd>E</kbd> ${E(name)} 순찰 확인`;}const H=G.hourOf();if((H>=23||H<5)&&nearNpc(6))return "<kbd>E</kbd> 귀가 안내";}else return "<kbd>E</kbd> 퇴근하기";return;}
    if(R.role==="duck"){if(DK.babies.some(b=>b.state==="lost"&&Math.hypot(b.x-P.x,b.z-P.z)<7))return "<kbd>E</kbd> 아기 오리 데려가기";if(nearNpc(6))return "<kbd>E</kbd> 꽥";if(G.JAHA&&pip(P.x,P.z,G.JAHA.p))return "둥실둥실, 체력 회복 중";return;}},true);
  chain("bcard",b=>{if(!mine())return;
    if(R.role==="rider"){if(RD.order&&RD.order.picked&&b===RD.order.b){G.closeCard();G.P.inside&&G.exitBuilding&&G.exitBuilding();deliver(b);return;}bounce("라이더는 로비까지만. 배달지가 아니에요");return;}
    if(R.role==="duck"){bounce("오리는 건물에 못 들어가요. 문 앞에서 꽥.");return;}
    if(R.role==="guard"&&!onDuty()){G.toast("지금은 근무 시간이 아니에요");}});
  chain("frame",(rdt,dt)=>{if(!G||!R||!R.started)return;
    if(R.role==="guard"){const H=G.hourOf();lightOn(H>=18.5||H<6.5);}
    if(R.role==="duck"&&DK.babies.length)duckFrame(rdt||0,dt||0);
    if(R.role==="rider"&&RD.order&&RD.order.picked&&G.t>RD.order.due&&!RD.order.warned){RD.order.warned=true;G.toast("배달 시간 초과! 그래도 끝까지 가자");}});
  X._jobs={J,JOBS,RANKS,RD,GD,DK,CHECK,riderApp,pickUp,deliver,guardCheck,bunkerEvent,duckSetup,buildDuck};
}
boot();
})();
