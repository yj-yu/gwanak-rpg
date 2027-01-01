/* 관악 RPG: 역할 고르기, 역할별 목표, 능력, 일정, 레벨과 특성, 무작위 사건 카드, 하루, 한 주 정산.
   index.html의 HK(...) 고리로만 연결한다. 핵심 게임 코드는 건드리지 않고 window.__g로 상태를 읽고 쓴다.
   참고한 게임 시스템(장르 이름만): 생활 시뮬레이션의 하루 정산, 로그라이트의 한 주 단위 도전과 특성 고르기,
   양자택일 사건 카드, 서류 심사 게임의 민원 창구, 소셜 시뮬레이션의 관계 단계. */
(function(){
"use strict";
let G=null;const R={role:"student",lv:1,xp:0,xpDay:0,perks:new Set(),s:{},cnt:{attend:0,meals:0,study:0,club:0,guide:0,meet:0,lect:0,desk:0,deskOk:0,fix:0,offwork:0,exp:0,summit:0},
  day:0,queue:[],nextEvt:0,seen:{},lastSt:100,met:0,dexB:0,qdone:0,stamps:new Set(),climb:0,lastH:null,hudT:0,started:false,evDone:new Set(),log:[]};
window.__rpg=R;
// 자동 테스트(웹드라이버)에서는 무작위 카드가 기존 테스트를 방해하지 않게 끈다. ?rpg=1 이면 켠다
const QUIET=!!navigator.webdriver&&!/[?&]rpg=1/.test(location.search);
const rr=()=>Math.random();const pk=a=>a[Math.floor(rr()*a.length)];const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const F=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0")};
const won=n=>n.toLocaleString()+"원";
const $=id=>document.getElementById(id);
const h=()=>G.hourOf(),day=()=>G.dayIdx(),wd=()=>G.wday(),mins=()=>Math.floor(G.t%1440);
const cardHidden=()=>$("card").hidden;
const has=p=>R.perks.has(p);
const X=(k,...a)=>{const f=window.RPGX&&window.RPGX[k];if(!f)return;try{return f(...a);}catch(e){console.warn("RPGX "+k,e);}};

/* ───────── 역할 ───────── */
const ROLES={
 student:{name:"새내기",icon:"🎒",color:"#e9776b",tag:"학생",
   pitch:"실제 2026-1 수강편람으로 짠 시간표대로 강의실을 오가고, 학식과 동아리, 중도 자리 싸움까지. 학점과 인맥을 키우세요.",
   ability:"학생증: 학식 5,000원, 중앙도서관 열람실 이용, 동아리 가입",
   goals:[["attend","수업 출석",8],["meals","학식 먹기",6],["study","도서관 공부(분)",180],["club","동아리 가입",1],["friends","아는 사람",10]]},
 grad:{name:"대학원생",icon:"🧪",color:"#b48cff",tag:"대학원생",
   pitch:"연구실에서 실험을 돌리고 일요일 자정 학회 마감 전에 논문을 끝내세요. 수요일 16시에는 지도교수 미팅이 있습니다. 멘탈 관리가 핵심.",
   ability:"연구실 출입: 실험 돌리기, 논문 쓰기, 연구실 소파에서 쪽잠",
   goals:[["paper","논문 진척(%)",100],["exp","실험 돌리기",5],["meet","지도교수 미팅",1],["attend","대학원 수업 출석",2],["mentalEnd","멘탈 30 이상 유지",1]]},
 prof:{name:"교수",icon:"📚",color:"#3d5a80",tag:"교수",
   pitch:"고른 학과의 실제 강좌를 맡아 강의실에서 강의하고, 금요일 18시 마감 연구비 제안서를 쓰고, 대학원생을 면담하세요.",
   ability:"강의 진행 방식 고르기, 연구실(교수 연구동) 이용, 휴강 공지 1회",
   goals:[["lect","강의 진행",5],["evalG","강의평가 4.0 이상",1],["prop","연구비 제안서(%)",100],["meet","대학원생 면담",3],["paper","논문 진척(%)",40]]},
 staff:{name:"교직원",icon:"🗂️",color:"#2a9d8f",tag:"교직원",
   pitch:"행정관(60동) 민원 창구에서 서류를 심사하고, 캠퍼스 곳곳의 시설 고장 신고를 처리하세요. 학기 초에는 민원이 몰리지만, 학교가 굴러가는 건 이 창구 덕분입니다. 목표는 하루 일을 깔끔히 마무리하기.",
   ability:"민원 창구 운영, 시설 점검 출입, 업무 차량(셔틀) 무료",
   goals:[["desk","민원 처리",15],["acc","심사 정확도 80% 이상",1],["fix","시설 고장 처리",4],["offwork","하루 업무 깔끔히 마무리",3]]},
 hiker:{name:"등산객",icon:"⛰️",color:"#e76f51",tag:"등산객",
   pitch:"관악산역에서 출발해 실제 OpenStreetMap에 있는 쉼터, 암자, 야영장을 돌며 스탬프를 모으세요. 해 지기 전에 내려와야 합니다.",
   ability:"등산 체질(오르막 체력 소모 35% 감소), CU 관악산점에서 물, 김밥 사기",
   goals:[["stamps","스탬프",7],["climb","누적 오르막(m)",800],["guide","길 안내",3],["summit","최고 지점 도달",1]]}
};
const roleOf=()=>ROLES[R.role];

/* ───────── 특성 (레벨업 때 셋 중 하나) ───────── */
const PERKS={
 legs:{n:"튼튼한 다리",d:"걷고 뛸 때 체력 소모 25% 감소",tier:1,req:[]},
 foodie:{n:"학식 미식가",d:"밥을 먹을 때마다 체력 +20 추가",tier:1,req:[]},
 social:{n:"관악 인싸",d:"새로운 사람을 만날 때마다 인맥 +1 추가",tier:1,req:[]},
 early:{n:"얼리버드",d:"오전 9시 전에 얻는 경험치 1.5배",tier:1,req:[]},
 thrift:{n:"알뜰 관악인",d:"매일 아침 관악페이 3,000원 충전",tier:1,req:[]},
 lucky:{n:"관운",d:"사건 카드에서 좋은 결과가 나올 확률 증가",tier:1,req:[]},
 cat:{n:"고양이 집사",d:"고양이를 쓰다듬으면 체력 +15, 멘탈 +10",tier:1,req:[]},
 front:{n:"앞자리 단골",d:"(학생) 출석할 때 학점 +0.02 추가",tier:1,req:[],role:"student"},
 cram:{n:"벼락치기",d:"(학생) 도서관 공부 시간 1.5배로 인정",tier:1,req:[],role:"student"},
 steel:{n:"강철 멘탈",d:"(대학원생) 멘탈 손실 40% 감소",tier:1,req:[],role:"grad"},
 labgod:{n:"실험의 신",d:"(대학원생) 실험 실패 확률 절반",tier:1,req:[],role:"grad"},
 lecturer:{n:"명강의",d:"(교수) 강의평가 상승 폭 +50%",tier:1,req:[],role:"prof"},
 grant:{n:"연구비 사냥꾼",d:"(교수) 제안서 진척 1.5배",tier:1,req:[],role:"prof"},
 eye:{n:"베테랑 눈썰미",d:"(교직원) 서류의 이상한 칸이 노랗게 보임",tier:1,req:[],role:"staff"},
 fixer:{n:"만능 공구함",d:"(교직원) 시설 처리 시간 절반, 경험치 2배",tier:1,req:[],role:"staff"},
 pole:{n:"등산 스틱",d:"(등산객) 체력 소모 추가 20% 감소",tier:1,req:[],role:"hiker"},
 spirit:{n:"산신령의 가호",d:"(등산객) 스탬프 경험치 2배",tier:1,req:[],role:"hiker"}
};

/* ───────── 공용 효과 ───────── */
/* 경험치 배율 묶음(2026-11-30 밸런스 점검): 동아리, 반지(신분 39개면 ×2.17), 겸직, 명성, 운세, 컨디션이 곱으로 쌓여 고레벨에서 ×5를 넘었다.
   ×1.6까지는 그대로, 그 위는 30%만 인정하고 최대 ×2.2(최소 ×0.5). 고레벨일수록 레벨이 빨라지던 역전을 막는다 */
const mulEff=()=>{const m=+X("xpMul")||1;return Math.max(0.5,Math.min(2.2,m<=1.6?m:1.6+(m-1.6)*0.3));};
function xp(n,why){if(h()<9&&has("early"))n=Math.round(n*1.5);n=Math.round(n*mulEff());R.xp+=n;R.xpDay+=n;
  if(why&&n>=10)floatXP("+"+n+" XP "+why);
  while(R.lv<LVCAP&&R.xp>=need()){R.xp-=need();R.lv++;const lv=R.lv;R.queue.push(()=>levelUp(lv));}}
/* 레벨 곡선(2026-11-29 rpg-peak.js와 함께, 2026-11-30 고침): Lv 10까지 60+40×Lv, Lv 40까지 460+20×(Lv−10), 그 뒤 1060+12×(Lv−40). 상한 없음(명성은 Lv 20부터 병행) */
const LVCAP=Infinity;
/* 2026-11-30: Lv 40 뒤 +6이면 배율이 쌓이며 Lv 40보다 Lv 100이 더 빨리 올랐다(tools/balsim.js). +12로 완만하게 계속 오르게 */
const needAt=lv=>lv<=10?60+40*lv:lv<=40?460+20*(lv-10):1060+12*(lv-40);
const need=()=>needAt(R.lv);
function floatXP(t){const el=document.createElement("div");el.className="toast t-xp";el.style.background="#3a2f12";el.textContent=t;$("toasts").appendChild(el);setTimeout(()=>el.remove(),2200);}
function st(n){const P=G.P;P.st=cl(P.st+n,0,(window.Vitals?Vitals.stMax:100));R.lastSt=P.st;}
function pay(n){G.P.pay+=n;}
function stat(k,n,lo,hi){R.s[k]=cl((R.s[k]||0)+n,lo??-1e9,hi??1e9);}
function mental(n){if(R.role!=="grad")return;if(n<0&&has("steel"))n*=0.6;stat("mental",n,0,100);}
const MSG=t=>`<p>${t}</p>`;

/* ───────── 화면: HUD 줄, 수첩 섹션 ───────── */
function injectUI(){
  const css=document.createElement("style");css.textContent=`
#card{box-sizing:border-box}
#rpgHud{display:flex;flex-direction:column;gap:4px;border-top:1px solid var(--line);padding-top:6px}
#rpgHud .rl{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 6px;min-width:0}
#rpgHud .rn{font-family:var(--display);font-size:15px;color:var(--amber);flex:1 1 100%;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#rpgHud .lv{font-variant-numeric:tabular-nums;font-size:12px;color:var(--muted);white-space:nowrap;margin-left:auto}
#rpgHud .bar>i{background:var(--amber)}
#rpgHud .rs{display:grid;grid-template-columns:1fr 1fr;gap:1px 8px;font-size:11.5px;font-variant-numeric:tabular-nums}
#rpgHud .rs span:nth-child(even){text-align:right}
#rpgGoals li.done{color:var(--teal);text-decoration:line-through}
.roles{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px;margin-top:8px}
.roles button{text-align:left;padding:8px 10px;line-height:1.35}
.roles button b{font-size:14px}
.evc{border-left:3px solid var(--amber);padding-left:10px}
.docs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0}
.doc{background:#f3ecd914;border:1px solid var(--line);border-radius:8px;padding:6px 8px;font-size:12.5px}
.doc h4{margin:0 0 4px;font-size:12.5px;color:var(--amber)}
.doc div{display:flex;justify-content:space-between;gap:6px}
.doc .sus{background:#f0b33a40;border-radius:3px}
.rules{font-size:12px;margin:4px 0;padding-left:18px}
.perks{display:grid;gap:6px;margin-top:6px}
.perks button{text-align:left;padding:8px 10px}
.sum dt{color:var(--muted);float:left;clear:left;width:7.5em}.sum dd{margin:0 0 2px 7.5em}
@media (max-width:760px){#rpgHud{flex-direction:row;align-items:center;gap:8px;padding-top:3px;position:relative}#rpgHud .rl{flex:1;min-width:0;flex-wrap:nowrap}#rpgHud .bar{position:absolute;left:0;right:0;bottom:-3px;height:2px}#rpgHud .rs{display:none}#rpgHud .rn{flex:1 1 auto;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#rpgHud .lv{font-size:11px;white-space:nowrap}.docs{grid-template-columns:1fr}}`;
  document.head.appendChild(css);
  const hud=$("hud");const d=document.createElement("div");d.id="rpgHud";d.className="ui-keep";
  d.innerHTML=`<div class="rl"><span class="rn" id="rpgRole"></span><span class="lv" id="rpgLv"></span></div><div class="bar"><i id="rpgXp" style="width:0%"></i></div><div class="rs" id="rpgStats"></div>`;
  const btns=hud.querySelector(".btns");hud.insertBefore(d,btns);
  const rb=document.createElement("button");rb.type="button";rb.id="rpgBtn";rb.textContent="역할";rb.onclick=showStatus;btns.appendChild(rb);X("ui",btns);
  const t=hud.querySelector("h1");if(t)t.textContent="SNU Online";const sub=hud.querySelector(".sub");if(sub)sub.textContent="실제 지도, 고도, 시간표 위에서 여러 사람으로 살아 보기";
  document.title="SNU Online";
  const side=$("side");const sec=document.createElement("section");sec.id="rpgSec";
  sec.innerHTML=`<h2>이번 주 목표 <span class="note" id="rpgWeek" style="float:right"></span></h2><ul id="rpgGoals"></ul><div class="note" id="rpgTip"></div><div id="rpgExtra" style="display:flex;flex-direction:column;gap:2px;margin-top:4px"></div>`;
  side.insertBefore(sec,side.firstChild);}
function goalVal(k){const c=R.cnt,s=R.s,P=G.P;{const gv=roleOf()&&roleOf().goalVal;if(gv){try{const v=gv(k);if(v!=null)return v;}catch(_){}}}switch(k){
  case "attend":return c.attend;case "meals":return c.meals;case "study":return Math.floor(c.study);case "club":return c.club;
  case "friends":return G.npcs.filter(n=>n.met).length;case "paper":return Math.floor(s.paper||0);case "exp":return c.exp;case "meet":return c.meet;
  case "mentalEnd":return (s.mental||0)>=30?1:0;case "lect":return c.lect;case "evalG":return (s.evalN&&s.eval>=4)?1:0;case "prop":return Math.floor(s.prop||0);
  case "desk":return c.desk;case "acc":return c.desk>=5&&c.deskOk/c.desk>=0.8?1:0;case "fix":return c.fix;case "offwork":return c.offwork;
  case "stamps":return R.stamps.size;case "climb":return Math.floor(R.climb);case "guide":return c.guide;case "summit":return c.summit;}return X("goalVal",k)||0;}
function goalsDone(){const g=roleOf().goals;return g.filter(([k,,n])=>goalVal(k)>=n).length/g.length;}
// Compare the source string. Translation may have changed the visible text.
function hudText(id,v){
  const el=$(id);if(el._h===v)return;
  el.textContent=v;if(id==="rpgRole")el.title=v;el._h=v;
}
function hudList(el,v){if(el._h!==v){el.innerHTML=v;el._h=v;}}
function renderUI(){const ro=roleOf(),P=G.P,s=R.s;
  const rtxt=ro.icon+" "+(X("rankName")||ro.name)+(R.role==="prof"&&R.dept?", "+R.dept:R.role==="student"&&P.major?", "+P.major:"");
  hudText("rpgRole",rtxt);
  hudText("rpgLv",R.lv>=LVCAP?`Lv ${R.lv} 최고`:`Lv ${R.lv}, ${R.xp}/${need()} XP`);
  const xp=$("rpgXp"),width=(R.lv>=LVCAP?100:Math.min(100,100*R.xp/need()))+"%";
  if(xp._w!==width)xp.style.width=xp._w=width;
  const rows=[];
  if(R.role==="grad")rows.push(["멘탈",Math.round(s.mental)],["논문",Math.floor(s.paper)+"%"],["학회 마감","일 23:59"],["실험",R.cnt.exp+"회"]);
  if(R.role==="prof")rows.push(["강의평가",s.evalN?s.eval.toFixed(2):"-"],["제안서",Math.floor(s.prop)+"%"],["연구비",(s.fund||0).toLocaleString()+"만"],["논문",Math.floor(s.paper)+"%"]);
  if(R.role==="staff")rows.push(["민원",R.cnt.desk+"건"],["정확도",R.cnt.desk?Math.round(100*R.cnt.deskOk/R.cnt.desk)+"%":"-"],["시설",R.cnt.fix+"건"],["마무리",R.cnt.offwork+"회"]);
  if(R.role==="hiker")rows.push(["스탬프",R.stamps.size+"/"+HIKE.length],["오르막",Math.floor(R.climb)+"m"],["해발",Math.round(G.hAt(P.x,P.z)+G.BASE)+"m"],["안내",R.cnt.guide+"회"]);
  if(R.role==="student")rows.push(["출석",R.cnt.attend+"회"],["공부",Math.floor(R.cnt.study)+"분"],["학식",R.cnt.meals+"번"],["동아리",R.club||"없음"]);
  if(ro.statRows){try{rows.push(...(ro.statRows()||[]));}catch(_){}}
  {const xr=X("statRows");if(xr)rows.push(...xr);}
  hudList($("rpgStats"),rows.map(([a,b])=>`<span>${E(a)}</span><span>${E(b)}</span>`).join(""));
  hudText("rpgWeek",`${day()<7?day()+1:7}일째 / 7일`);
  hudList($("rpgGoals"),ro.goals.map(([k,l,n])=>{const v=goalVal(k);const bin=n===1;return `<li class="${v>=n?"done":""}">${E(l)}${bin?"":` <span class="note">${Math.min(v,n).toLocaleString()}/${n.toLocaleString()}</span>`}</li>`;}).join(""));
  hudText("rpgTip",tip());const ex=$("rpgExtra");if(ex)hudList(ex,X("sideHTML")||"");
}
/* 역할에 맞지 않는 기본 할 일 문구 고치기 (index.html flushSide → HK("todo")) — BUG-003 */
const TODO_TXT={lunch:{cat:"점심: 식당 뒷문에서 밥 기다리기 (사람에게 E로 애교)",duck:"점심: 자하연에서 물풀 뜯기 (빵은 사양)",rider:"점심 피크 11:30~13:30, 주문이 몰려요",guard:"출근 전 든든히 먹고 자 두기"},
 night:{hiker:"해 지기 전에 관악산 입구로 내려와 귀가하기",cat:"볕 남은 곳 찾아 동그랗게 자기 (빈 곳에서 E)",duck:"자하연 갈대숲으로 돌아가 자기",guard:"야간 순찰 근무 중 (06:00 교대)",rider:"야식 배달 피크, 지치면 정문에서 마감"}};
function tip(){const H=h();{const xt=X("tip");if(xt)return xt;}
  if(R.role==="staff")return H<9?"9시에 행정관(60동) 민원 창구가 열립니다.":H<18?"행정관에 들어가 '민원 창구 열기'. 노란 화살표는 시설 고장 신고 위치예요.":"18시에 창구를 닫고 30분 안에 하루를 정리하면 '깔끔한 마무리'로 기록돼요.";
  if(R.role==="hiker"){const nx=HIKE.find(c=>!R.stamps.has(c.id));return nx?`다음 스탬프: ${nx.name} (해발 약 ${nx.alt}m). 노란 화살표를 따라가세요.`:"스탬프를 다 모았어요! 관악산 입구로 내려가 귀가하세요.";}
  if(R.role==="grad")return wd()===2&&H<16.5?"오늘 16:00 연구실에서 지도교수 미팅이 있어요.":`연구실(${R.lab?R.lab.label:"?"})에서 실험과 논문 쓰기. 학식과 고양이로 멘탈 회복.`;
  if(R.role==="prof")return `연구실은 ${R.office?R.office.label:"?"}. 강의실에 들어가 '강의하기' → '강의 진행'. 대학원생에게 말을 걸어 면담하세요.`;
  return "강의실 건물에 들어가면 출석. 저녁엔 학생회관이나 동아리 건물에서 동아리 가입.";}

/* ───────── 등산 체크포인트 (OpenStreetMap 실제 지점) ───────── */
let HIKE=[];
function buildHike(){const P=(re,fb)=>{const p=G.poiBy(re);return p?p.c:fb;};
  const list=[["entry","관악산 입구 안내판",P(/^관악산입구 \/ 관악산역$/,[-328,-561])],["dulle","서울둘레길 호암산 코스 스탬프함",P(/둘레길 호암산 코스1 스탬프/,[-362,-614])],
    ["yaksu","약수정 쉼터",P(/^약수정$/,[-342,1446])],["jaun","자운암",P(/^자운암$/,[278,1452])],["pagoda","파고다쉼터",P(/^파고다쉼터$/,[-338,1617])],["camp","관악산 제4야영장",P(/제4야영장/,[-267,1723])]];
  // 지도 범위 안에서 가장 높은 곳(연주대 629m는 범위 밖이라 그 방향 능선)
  const height=window.MountainTerrain?.checkpointHeight||G.hAt;
  const [X0,Z0,X1,Z1]=G.D.bounds;let best=null;for(let x=X0+40;x<X1-40;x+=15)for(let z=Z0+40;z<Z1-40;z+=15){const e=height(x,z);if(!best||e>best[2])best=[x,z,e];}
  list.push(["top","연주대 방향 능선 최고 지점",[best[0],best[1]]]);
  HIKE=list.map(([id,name,c])=>({id,name,c,alt:Math.round(G.hAt(c[0],c[1])+G.BASE),top:G.hAt(c[0],c[1])-6,label:name}));}
const CU=()=>{const p=G.poiBy(/^CU 관악산점$/);return p?p.c:[-573,-743];};

/* ───────── 역할 시작 ───────── */
function startRole(role,opt){R.role=role;R.started=true;const P=G.P,ro=ROLES[role];
  P.role=role;RPG.role=role;
  if(window.ASSETS&&window.ASSETS.setPlayerLook){try{window.ASSETS.setPlayerLook(ro.look||(role==="staff"?"admin":role==="student"?"fresh":role));}catch(_){}}
  else if(P.obj.children[0]&&P.obj.children[0].material)P.obj.children[0].material.color.set(ro.color);
  for(const ch of [...P.obj.children])if(ch.isSprite){P.obj.remove(ch);window.Labels?.releaseMe?.(ch);}
  const tag=G.makeLabel("나, "+ro.tag);tag.scale.multiplyScalar(0.4);tag.position.y=3.0;P.obj.add(tag);window.Labels&&Labels.register("me",tag);
  // 여행 수첩은 신분을 고르기 전에도 길 안내를 시작할 수 있다. 진행 중인 코스는 신분에 속하지 않는다.
  R.s={};P.quests=P.quests.filter(q=>!q.rpg||(q.kind==="tour"&&!q.done));
  const at=b=>{const d=G.NODES[b.door]||[b.c[0],b.c[1]];const f=G.freeSpot(d[0],d[1],b.c[0],b.c[1]);P.x=f[0];P.z=f[1];};
  if(role==="student"){/* 기본 흐름 그대로 */}
  if(role==="grad"){R.s.mental=70;R.s.paper=20;
    const labs=G.LABS.filter(b=>b.c[1]>400);R.lab=pk(labs.length?labs:G.LABS);
    P.tt=G.buildTT(c=>G.isGrad(c)&&c.cat!=="논문"&&c.slots.some(s=>s.b===R.lab||Math.hypot(s.b.c[0]-R.lab.c[0],s.b.c[1]-R.lab.c[1])<500),6,2);
    if(!P.tt.length)P.tt=G.buildTT(c=>G.isGrad(c)&&c.cat!=="논문",6,2);P.profOf=new Map();P.major="대학원";
    const home=G.DORMS.find(b=>/대학원/.test(b.name))||G.DORMS[0];if(home)at(home);
    R.advisor=G.npcs.find(n=>n.arch==="prof");}
  if(role==="prof"){R.s.eval=0;R.s.evalN=0;R.s.prop=0;R.s.paper=10;R.s.fund=0;
    const dep=opt&&opt.dept;R.dept=dep;
    P.tt=G.buildTT(c=>c.dept===dep&&G.isUG(c)&&c.cap>=10,9,3);if(!P.tt.length)P.tt=G.buildTT(c=>G.isUG(c)&&c.cap>=20,9,3);
    P.profOf=new Map();P.major=dep;R.office=(P.tt[0]&&P.tt[0].slots[0].b)||pk(G.LECTS);
    // 학생 NPC 몇 명이 실제로 내 강의를 수강한다
    const studs=G.npcs.filter(n=>n.arch==="fresh"||n.arch==="senior");
    for(const c of P.tt){for(let i=0;i<5;i++){const n=pk(studs);if(!n.tt.includes(c)&&!n.tt.some(o=>o.slots.some(a=>c.slots.some(b=>a.d===b.d&&a.s<b.e&&b.s<a.e)))){n.tt.push(c);n.sched=G.mkSched(n.arch,n);}}}
    at(R.office);}
  if(role==="staff"){P.tt=[];P.profOf=new Map();P.major=null;if(G.ADMIN)at(G.ADMIN);}
  if(role==="hiker"){P.tt=[];P.profOf=new Map();P.major=null;const s=G.poiBy(/^관악산$/);const c=s?s.c:[-501,-745];P.x=c[0]+6;P.z=c[1]+6;buildHike();
    addHikeQuest();}
  X("start",role);if(ro.stats&&window.__rpgw)window.__rpgw.stats={...ro.stats};if(ro.start){try{ro.start(opt,G);}catch(e){console.warn("role start "+role,e);}}G.newDayClasses();G.markSide();R.lastSt=P.st;R.nextEvt=G.t+60+rr()*60;R.met=G.npcs.filter(n=>n.met).length;R.dexB=P.dexB.size;
  G.post("관악당봇",`${ro.name} 한 명이 캠퍼스에 나타났습니다. ${ro.icon}`);
  renderUI();}
function addHikeQuest(){const P=G.P;P.quests=P.quests.filter(q=>!(q.rpg&&q.kind==="hike"));const nx=HIKE.find(c=>!R.stamps.has(c.id));
  if(nx)P.quests.unshift({rpg:true,kind:"hike",type:"rpg",target:nx,title:`스탬프: ${nx.name}`,from:{name:"등산 수첩",rel:0},done:false});G.markSide();}

/* ───────── 첫 화면: 역할 고르기 ───────── */
function rolePicker(){G.cardOpen("SNU Online","누구로 살아볼까요?, 2026년 3월 2일 개강",
  `<p>실제 관악캠퍼스 지도와 고도, 2026학년도 1학기 실제 강좌 위에서 한 주(7일)를 살아 봅니다. 역할마다 목표, 일정, 능력이 다르고, 레벨이 오르면 특성을 하나씩 고릅니다. 한 주가 끝나면 결산을 받고 다른 역할로 다시 도전할 수 있어요.</p><div class="roles" id="roleGrid"></div><p class="note">닫거나 E를 누르면 새내기로 시작합니다.</p>`);
  const grid=$("roleGrid");for(const k in ROLES){const ro=ROLES[k];if(!roleVisible(k))continue;const b=document.createElement("button");b.type="button";b.dataset.role=k;
    b.innerHTML=`<b>${ro.icon} ${E(ro.name)}</b><br><small>${E(ro.pitch)}</small>`;b.onclick=()=>chooseRole(k);grid.appendChild(b);}
  // 첫 버튼은 바로 시작(자동 테스트와 빠른 플레이용)
  G.act("새내기로 바로 시작",()=>{G.closeCard();startRole("student");},true);
  G.act("게임 소개",()=>{G.welcome();G.act("역할 다시 고르기",rolePicker);});X("picker");}
function chooseRole(k){if(k==="student"){startRole("student");G.pickMajor(true);return;}
  if(k==="prof"){const cols=[...new Set(G.COURSES.filter(c=>G.isUG(c)&&c.cap>=10).map(c=>c.college))];
    const cnt=new Map();for(const c of G.COURSES)if(G.isUG(c)&&c.cap>=10)cnt.set(c.dept,(cnt.get(c.dept)||0)+1);
    G.cardOpen("교수로 시작","어느 학과 교수인가요?",`<p>고른 단과대에서 이번 학기 강좌가 많은 학과 하나를 맡아요. 강의 과목, 요일, 시간, 강의실은 실제 수강편람 그대로예요.</p><div class="majors" id="colGrid"></div>`);
    for(const col of cols){const deps=[...cnt.keys()].filter(d=>G.COURSES.some(c=>c.dept===d&&c.college===col)&&cnt.get(d)>=4);if(!deps.length)continue;
      const b=document.createElement("button");b.type="button";b.innerHTML=`<b>${E(col)}</b><br><small>${deps.length}개 학과</small>`;
      b.onclick=()=>{const dep=pk(deps);startRole("prof",{dept:dep});intro();};$("colGrid").appendChild(b);}
    G.act("뒤로",rolePicker);return;}
  startRole(k);intro();}
function intro(){const ro=roleOf(),P=G.P;let extra="";
  if(R.role==="prof")extra=`<p><b>${E(R.dept)}</b> 교수. 맡은 강의: ${P.tt.map(c=>`${E(c.name)}(${c.slots.map(s=>"월화수목금"[s.d]+" "+F(s.s)+" "+s.bd+"동 "+E(s.room)+"호").join(", ")}, 수강 ${c.en}명)`).join(", ")}</p>`;
  if(R.role==="grad")extra=`<p>연구실: <b>${E(R.lab.label)}</b>. ${P.tt.length?"듣는 수업: "+P.tt.map(c=>E(c.name)).join(", ")+". ":""}논문 진척 20%에서 시작해요.</p>`;
  if(R.role==="staff")extra=`<p>근무지: <b>행정관(60동)</b>. 오늘 적용 규정 ${rulesToday().length}개. 날마다 규정이 하나씩 늘어나요.</p>`;
  if(R.role==="hiker")extra=`<p>신림선 관악산역 앞에서 출발해요. 스탬프 ${HIKE.length}곳: ${HIKE.map(c=>E(c.name)+" "+c.alt+"m").join(" → ")}.</p><p class="note">연주대(629m)는 지도 범위 밖이라 그 방향 능선의 가장 높은 곳까지 갑니다.</p>`;
  extra+=X("intro")||"";
  G.cardOpen(ro.icon+" "+ro.name,"이번 주 목표",`<p>${E(ro.pitch)}</p>${extra}<p class="note">능력: ${E(ro.ability)}</p><ul>${ro.goals.map(g=>`<li>${E(g[1])}${g[2]>1?" "+g[2].toLocaleString():""}</li>`).join("")}</ul>`);
  G.act("시작하기",()=>G.closeCard(),true);if(R.role==="prof"||R.role==="grad")G.act("시간표 보기",G.showTT);}

/* ───────── 상태 카드 ───────── */
function showStatus(){const ro=roleOf();
  G.cardOpen(ro.icon+" "+ro.name+", Lv "+R.lv,`${R.xp}/${need()} XP`,`<p>${E(ro.ability)}</p><h4 style="margin:6px 0 2px">특성</h4>${R.perks.size?`<ul>${[...R.perks].map(p=>`<li><b>${E(PERKS[p].n)}</b>, ${E(PERKS[p].d)}</li>`).join("")}</ul>`:`<p class="note">레벨이 오르면 특성을 고를 수 있어요.</p>`}
  <h4 style="margin:6px 0 2px">이번 주 목표 (${Math.round(goalsDone()*100)}%)</h4><ul>${ro.goals.map(([k,l,n])=>`<li>${E(l)}, ${Math.min(goalVal(k),n).toLocaleString()}/${n.toLocaleString()}</li>`).join("")}</ul>
  ${X("statusHTML")||""}${R.log.length?`<h4 style="margin:6px 0 2px">최근 사건</h4><ul class="note">${R.log.slice(-5).reverse().map(x=>`<li>${E(x)}</li>`).join("")}</ul>`:""}`);
  G.act("닫기",G.closeCard,true);G.act("역할 바꿔 새로 시작",()=>{if(confirmSafe())location.reload();});}
const confirmSafe=()=>true;

/* ───────── 레벨업 ───────── */
function levelUp(lv){/* 겨루기 중에는 특성 카드가 메뉴를 가리므로 끝난 뒤에 띄운다 */if(document.body&&document.body.classList.contains("wl-fight")){setTimeout(()=>levelUp(lv),1200);return;}const pool=Object.keys(PERKS).filter(k=>!R.perks.has(k)&&(!PERKS[k].role||PERKS[k].role===R.role));
  const opts=[];while(opts.length<3&&pool.length){const i=Math.floor(rr()*pool.length);opts.push(pool.splice(i,1)[0]);}
  if(!opts.length){/* 특성을 다 모았을 때 빈 카드가 뜨던 문제: 안내와 닫기 버튼 */
    G.cardOpen("레벨 업! Lv "+lv,"특성을 모두 모았어요",`<p>고를 특성이 더 없어요. Lv 10부터는 역할 카드의 🏔️ 고학년 수첩에서 전직을, Lv 20부터는 명성과 고레벨 도전을 이어 가세요.</p>`);
    G.act("계속",G.closeCard,true);st(20);X("levelUp",lv);G.badge("lv"+lv,"레벨 "+lv);return;}
  G.cardOpen("레벨 업! Lv "+lv,"특성 하나를 고르세요",`<div class="perks" id="perkGrid"></div>`);
  for(const k of opts){const b=document.createElement("button");b.type="button";b.innerHTML=`<b>${E(PERKS[k].n)}</b><br><small>${E(PERKS[k].d)}</small>`;
    b.onclick=()=>{R.perks.add(k);G.toast("특성: "+PERKS[k].n);G.closeCard();renderUI();};$("perkGrid").appendChild(b);}
  st(20);X("levelUp",lv);G.badge("lv"+lv,"레벨 "+lv);}

/* ───────── 사건 카드 (양자택일) ─────────
   when: 조건, ch: [버튼 이름, 결과 함수(문구를 돌려준다)] */
const good=p=>rr()<p+(has("lucky")?0.2:0)+(X("luck")||0);
const EVENTS=[
 {id:"shower",t:"갑자기 소나기",b:"3월 관악산 쪽 하늘이 어두워지더니 비가 쏟아진다.",when:()=>!G.P.inside,
  ch:[["편의점 우산 사기 (−7,000원)",()=>{pay(-7000);return "투명 우산 하나 추가. 집에 우산이 일곱 개째다.";}],["그냥 뛴다",()=>{st(-12);xp(5);return good(0.5)?"생각보다 금방 그쳤다. 상쾌하다.":"쫄딱 젖었다. 체력 −12.";}]]},
 {id:"shuttle_full",t:"셔틀 만차",b:"정문 셔틀 줄이 정류장 밖까지 늘어섰다.",when:()=>h()>=8&&h()<10.5&&wd()<5,
  ch:[["다음 셔틀 기다리기 (10분)",()=>{G.skipMinutes(10);return "10분 뒤 셔틀은 여유로웠다.";}],["걸어서 올라간다",()=>{st(-10);xp(12,"오르막");return "관악의 오르막이 허벅지를 단련한다.";}]]},
 {id:"idcard",t:"길에서 학생증을 주웠다",b:"사진 속 얼굴이 낯익다. 같은 과일지도?",when:()=>true,
  ch:[["학생회관 분실물 센터에 맡긴다",()=>{G.P.rep+=2;xp(15,"선행");return "관악당에 '학생증 찾아주신 분 감사합니다' 글이 올라왔다.";}],["관악당에 사진 올리기",()=>{G.P.rep+=1;xp(8);G.post("익명","학생증 주웠어요. 자하연 앞 벤치");return "주인이 금방 연락해 왔다.";}]]},
 {id:"cheese",t:"치즈가 따라온다",b:"자하연의 노란 고양이가 당신 발목에 몸을 비빈다.",when:()=>true,
  ch:[["잠깐 쪼그려 앉아 쓰다듬기 (10분)",()=>{G.skipMinutes(10);st(10);mental(12);xp(6);return "골골송. 체력 +10"+(R.role==="grad"?", 멘탈 +12":"");}],["갈 길이 바쁘다",()=>"고양이는 서운한 눈빛으로 자리를 떴다."]]},
 {id:"senior_meal",t:"선배가 밥 사준대",b:"동아리 선배가 '밥 먹었어? 녹두 가자'라고 한다.",roles:["student"],when:()=>h()>=11&&h()<19,
  ch:[["따라간다 (50분)",()=>{G.skipMinutes(50);st(35);G.P.rep+=2;xp(15,"인맥");return "녹두거리 순댓국. 선배의 졸업요건 고민을 들었다.";}],["과제 때문에 사양",()=>{G.P.gpa=Math.min(4.3,G.P.gpa+0.01);return "과제를 조금 더 했다. 학점 +0.01";}]]},
 {id:"group_proj",t:"조별과제 단톡방",b:"'저 이번 주 바빠서...'라는 메시지가 세 개 연속 올라온다.",roles:["student"],when:()=>true,
  ch:[["내가 조장을 맡는다",()=>{st(-15);G.P.gpa=Math.min(4.3,G.P.gpa+0.05);xp(20,"리더십");return "자료조사와 PPT를 혼자 했다. 학점 +0.05, 체력 −15";}],["조용히 기다린다",()=>good(0.4)?"누군가 갑자기 각성해 다 해왔다.":(G.P.gpa=Math.max(0,G.P.gpa-0.03),"아무도 안 했다. 학점 −0.03")]]},
 {id:"sugang",t:"수강 정정 기간",b:"듣고 싶던 교양에 빈자리가 하나 났다는 소문.",roles:["student"],when:()=>day()<=4,
  ch:[["새로고침 연타",()=>good(0.45)?(xp(25,"수강 성공"),"성공! 원하던 교양을 잡았다."):(st(-5),"0.1초 차로 놓쳤다.")],["관심 없음",()=>"현재 시간표에 만족한다."]]},
 {id:"prof_hall",t:"복도에서 교수님과 마주침",b:"지난 시간 질문하려던 교수님이 엘리베이터 앞에 서 계신다.",roles:["student"],when:()=>h()>=9&&h()<18&&wd()<5,
  ch:[["질문한다",()=>{G.P.gpa=Math.min(4.3,G.P.gpa+0.02);xp(12);return "교수님이 반가워하셨다. 학점 +0.02";}],["계단으로 돌아간다",()=>{st(-4);return "계단 6층. 체력 −4";}]]},
 {id:"lab_conflict",t:"장비 예약이 겹쳤다",b:"공동기기 예약표에 옆 연구실 이름이 겹쳐 적혀 있다.",roles:["grad"],when:()=>h()>=9&&h()<20,
  ch:[["양보하고 내일 아침 시간 잡기",()=>{mental(-8);stat("paper",3,0,100);return "내일 아침 8시 실험 확정. 멘탈 −8, 대신 논문 +3%";}],["정중히 협상한다",()=>good(0.5)?(stat("paper",6,0,100),xp(15),"반반 나누기로 했다. 논문 +6%"):(mental(-12),"분위기만 험악해졌다. 멘탈 −12")]]},
 {id:"simple_fix",t:"\"간단한 수정\"",b:"지도교수님 메일: '그림 3 색만 조금 바꿔 볼까요? 급하지 않아요.' 급하지 않다는 말이 제일 어렵다.",roles:["grad"],when:()=>true,
  ch:[["내일 오전에 한다",()=>{st(-5);stat("paper",10,0,100);xp(20);return "오전 한 시간이면 됐다. 진짜로 간단했다. 논문 +10%";}],["대안을 제안하는 답장",()=>good(0.55)?(stat("paper",4,0,100),"교수님이 대안을 받아들였다. 논문 +4%"):(mental(-6),"'그것도 좋네요. 천천히 해요.' 그런데 뭘 천천히 하라는 건지 모르겠다. 멘탈 −6")]]},
 {id:"lab_dinner",t:"연구실 회식",b:"오늘 저녁 낙성대 고깃집에서 연구실 회식이 있대.",roles:["grad"],when:()=>h()>=16&&h()<19,
  ch:[["간다 (2시간)",()=>{G.skipMinutes(120);mental(20);st(10);pay(0);xp(10);return "선배가 졸업 노하우를 알려줬다. 멘탈 +20";}],["실험 핑계로 빠진다",()=>{stat("paper",3,0,100);mental(-5);return "조용한 연구실. 논문 +3%";}]]},
 {id:"grade_mail",t:"학생 메일: 성적 문의",b:"'교수님, 퀴즈 3번 채점 기준이 궁금합니다.' 정중하지만 길다.",roles:["prof"],when:()=>true,
  ch:[["꼼꼼히 답장 (30분)",()=>{G.skipMinutes(30);evalBump(0.15);xp(10);return "학생이 고맙다고 답장했다. 강의평가에 좋은 영향.";}],["다음 수업 때 공지",()=>"수업 시간에 기준을 설명하기로 했다."]]},
 {id:"committee",t:"학과장님의 부탁",b:"'교수님, 입시 위원회 한 자리만 더 맡아 주실 수 있을까요?'",roles:["prof"],when:()=>h()>=9&&h()<18,
  ch:[["수락",()=>{G.P.rep+=3;stat("prop",-5,0,100);xp(15);return "학과 인맥 +3, 대신 제안서 쓸 시간이 줄었다(−5%).";}],["연구년 핑계로 고사",()=>good(0.5)?"무사히 넘어갔다.":(G.P.rep-=1,"분위기가 조금 싸해졌다. 인맥 −1")]]},
 {id:"reviewer2",t:"리뷰어 2의 코멘트",b:"'저자는 이 분야의 기본 문헌을 모르는 것 같다.' 인용하라는 논문 다섯 편이 전부 같은 저자다.",roles:["prof","grad"],when:()=>true,
  ch:[["정중하게 반박",()=>good(0.5)?(stat("paper",8,0,100),xp(20,"반박 성공"),"에디터가 우리 편을 들었다. 논문 +8%"):(stat("paper",-3,0,100),mental(-8),"리뷰어 2가 더 화났다. 논문 −3%")],["다섯 편 다 인용",()=>{stat("paper",4,0,100);return "참고문헌이 다섯 줄 늘었다. 논문 +4%";}]]},
 {id:"president",t:"총장님 순시 예정",b:"오후에 본부 순시가 있다는 공문이 내려왔다.",roles:["staff"],when:()=>h()>=9&&h()<14&&wd()<5,
  ch:[["창구 정리와 게시판 교체",()=>{st(-10);xp(15);G.P.rep+=2;return "순시가 무사히 끝났다. 과장님이 칭찬했다.";}],["평소대로 일한다",()=>good(0.6)?"순시는 다른 건물로 갔다.":(G.P.rep-=1,"게시판의 지난 학기 포스터를 지적받았다.")]]},
 {id:"festival_booth",t:"축제 부스 신청 마감 연장 요청",b:"동아리 회장이 '딱 하루만 연장해 주세요'라며 서류를 내민다.",roles:["staff"],when:()=>h()>=9&&h()<18,
  ch:[["규정대로 반려",()=>{R.cnt.desk++;R.cnt.deskOk++;xp(8);return "회장은 아쉬워했지만 규정을 이해했다.";}],["과장님께 보고하고 예외 처리",()=>good(0.5)?(G.P.rep+=2,xp(10),"예외 승인. 동아리에서 고맙다고 음료를 보냈다."):(G.P.rep-=1,"'선례 남기면 안 돼요.' 꾸중을 들었다.")]]},
 {id:"squirrel",t:"다람쥐가 김밥을 노린다",b:"바위 위의 다람쥐가 당신 배낭을 뚫어져라 본다.",roles:["hiker"],when:()=>G.hAt(G.P.x,G.P.z)+G.BASE>150,
  ch:[["모른 척 지나간다",()=>{xp(5);return "야생동물에게 먹이를 주지 않는 것이 국립공원, 도립공원 규칙이다. 잘했다.";}],["잠깐 사진만 찍는다",()=>{G.skipMinutes(5);G.P.rep+=1;G.post("익명","관악산 다람쥐 사진 올림. 볼살 실화냐");return "관악당에 다람쥐 사진이 올라갔다.";}]]},
 {id:"lost_fresh",t:"길 잃은 새내기",b:"슬리퍼를 신은 학생이 '여기가 공대 가는 지름길 맞나요?'라고 묻는다.",roles:["hiker"],when:()=>G.hAt(G.P.x,G.P.z)+G.BASE>120,
  ch:[["공대 쪽 길로 데려다준다 (15분)",()=>{G.skipMinutes(15);R.cnt.guide++;G.P.rep+=2;xp(20,"길 안내");return "학생이 '등산객 선생님 감사합니다!'라며 꾸벅 인사했다.";}],["방향만 알려준다",()=>{R.cnt.guide++;xp(8);return "손가락으로 능선을 가리켰다.";}]]},
 {id:"fork",t:"갈림길",b:"능선 길과 계곡 길이 갈린다. 능선은 전망이, 계곡은 그늘이 좋다.",roles:["hiker"],when:()=>G.hAt(G.P.x,G.P.z)+G.BASE>180,
  ch:[["능선 길",()=>{st(-12);R.climb+=60;xp(15,"능선");return "서울 시내가 한눈에. 오르막 +60m";}],["계곡 길",()=>{st(5);return "졸졸 물소리. 체력 +5";}]]},
 {id:"club_flyer",t:"동아리 홍보 전단",b:"학생회관 앞에서 밴드 동아리가 버스킹 중이다.",roles:["student"],when:()=>h()>=11&&h()<19,
  ch:[["구경하고 가입 신청서 받기",()=>{G.skipMinutes(15);joinClub("밴드 동아리");return "다음 주 신입 환영회에 초대받았다.";}],["지나간다",()=>"이어폰을 다시 꼈다."]]},
 {id:"wifi",t:"와이파이 끊김",b:"과제 제출 10분 전, snu 와이파이가 끊겼다.",roles:["student","grad"],when:()=>G.P.inside,
  ch:[["핫스팟 켠다 (데이터 폭탄)",()=>{pay(-3000);xp(5);return "제출 성공. 통신비 −3,000원 체감.";}],["도서관으로 뛰어간다",()=>{st(-10);return good(0.6)?"1분 전 제출 성공!":(G.P.gpa=Math.max(0,G.P.gpa-0.02),"늦었다. 학점 −0.02");}]]},
 {id:"coffee",t:"커피 한 잔?",b:"건물 1층 카페 향이 발목을 잡는다.",when:()=>h()>=9&&h()<17,
  ch:[["아이스 아메리카노 (−2,500원)",()=>{pay(-2500);st(15);mental(5);return "카페인 충전. 체력 +15";}],["물 마신다",()=>{st(3);return "건강해지는 기분.";}]]}
];
function evalBump(v){if(R.role!=="prof")return;R.s.evalBonus=(R.s.evalBonus||0)+v;}
function eventEligible(e){if(R.evDone.has(e.id))return false;if(e.roles&&!e.roles.includes(R.role))return false;try{return e.when();}catch(_){return false;}}
function runEvent(e){R.evDone.add(e.id);
  G.cardOpen(e.t,"사건, "+F(G.t),`<div class="evc">${MSG(E(e.b))}</div>`);
  for(const [lbl,fn] of e.ch)G.act(lbl,()=>{const out=fn();R.log.push(e.t+": "+out);$("cbody").innerHTML=`<div class="evc">${MSG(E(e.b))}</div><p><b>${E(lbl)}</b> → ${E(out)}</p>`;$("cacts").innerHTML="";G.act("계속",G.closeCard,true);renderUI();},lbl===e.ch[0][0]);}
function maybeEvent(){if(G.t<R.nextEvt)return;const H=h();R.nextEvt=G.t+110+rr()*120;if(H<7||H>=22)return;
  const pool=EVENTS.filter(eventEligible);if(!pool.length)return;R.queue.push(()=>runEvent(pk(pool)));}

/* ───────── 학생: 동아리 ───────── */
const CLUBS=["밴드 동아리","산악부","코딩 동아리","연극 동아리","천체관측 동아리","봉사 동아리"];
function joinClub(name){if(R.club)return;R.club=name;R.cnt.club=1;G.P.rep+=3;xp(30,"동아리");G.badge("club","동아리 가입");G.post("관악당봇",`${name}에 새 부원이 들어왔습니다`);}

/* ───────── 교직원: 민원 창구 ───────── */
const RULES=[
 {id:"idmatch",t:"모든 신청: 학생증 학번과 신청서 학번이 같아야 한다"},
 {id:"expiry",t:"모든 신청: 학생증 유효기간이 오늘 이후여야 한다"},
 {id:"leave",t:"휴학 신청: 지도교수 확인 서명이 있어야 한다"},
 {id:"schol",t:"장학금 신청: 직전 학기 평점 3.00 이상, 이수 12학점 이상"},
 {id:"rent",t:"강의실 대관: 사용일이 오늘부터 3일 이후여야 한다"},
 {id:"eng",t:"영문 증명서: 신청서 영문 이름이 여권 영문 이름과 같아야 한다"}];
const rulesToday=()=>RULES.slice(0,Math.min(RULES.length,2+day()));
const TYPES=[{k:"cert",n:"재학증명서 발급"},{k:"leave",n:"일반휴학 신청",rule:"leave"},{k:"schol",n:"교내 장학금 신청",rule:"schol"},{k:"rent",n:"강의실 대관 신청",rule:"rent"},{k:"eng",n:"영문 재학증명서",rule:"eng"}];
const ROMAN={"김":"KIM","이":"LEE","박":"PARK","최":"CHOI","정":"JUNG","강":"KANG","조":"CHO","윤":"YOON","장":"JANG","임":"LIM","한":"HAN","오":"OH","서":"SEO","신":"SHIN","권":"KWON","황":"HWANG","안":"AHN","송":"SONG","류":"RYU","홍":"HONG"};
function mkApplicant(){const rules=rulesToday(),ids=new Set(rules.map(r=>r.id));const types=TYPES.filter(t=>!t.rule||ids.has(t.rule));const ty=pk(types);
  const n=pk(G.npcs.filter(n=>n.arch==="fresh"||n.arch==="senior"||n.arch==="grad"));const yr=2019+Math.floor(rr()*8);const sid=`${yr}-${String(10000+Math.floor(rr()*89999))}`;
  const today=new Date(2026,2,2+day());const exp=new Date(2027+Math.floor(rr()*3),1,28);
  const a={name:n.name,npc:n,type:ty,id:{sid,exp},form:{sid},flaw:null};
  if(ty.k==="leave")a.form.sign=true;if(ty.k==="schol"){a.form.gpa=(3+rr()*1.3).toFixed(2);a.form.cred=12+Math.floor(rr()*7);}
  if(ty.k==="rent"){const d=new Date(today);d.setDate(d.getDate()+3+Math.floor(rr()*10));a.form.use=d;}
  if(ty.k==="eng"){const fam=n.name[0];const given=n.name.slice(1);a.pass=(ROMAN[fam]||"KIM")+" "+romanGiven(given);a.form.en=a.pass;}
  if(rr()<0.42){const cand=rules.filter(r=>r.id==="idmatch"||r.id==="expiry"||r.id===ty.rule);const r=pk(cand);a.flaw=r.id;
    if(r.id==="idmatch")a.form.sid=sid.slice(0,-1)+((+sid.slice(-1)+3)%10);
    if(r.id==="expiry")a.id.exp=new Date(2025+Math.floor(rr()*2),7,31);
    if(r.id==="leave")a.form.sign=false;
    if(r.id==="schol"){if(rr()<0.5)a.form.gpa=(2.3+rr()*0.65).toFixed(2);else a.form.cred=6+Math.floor(rr()*5);}
    if(r.id==="rent"){const d=new Date(today);d.setDate(d.getDate()+Math.floor(rr()*3));a.form.use=d;}
    if(r.id==="eng")a.form.en=a.pass.replace(/[AEIOU](?!.*[AEIOU])/,m=>m==="O"?"U":"O");}
  a.ok=!a.flaw;return a;}
function romanGiven(s){const M={"하":"HA","늘":"NEUL","도":"DO","윤":"YUN","서":"SEO","연":"YEON","지":"JI","호":"HO","민":"MIN","준":"JUN","예":"YE","린":"RIN","유":"YU","나":"NA","시":"SI","우":"WOO","다":"DA","은":"EUN","현":"HYUN","소":"SO","율":"YUL","태":"TAE","오":"O","가":"GA","온":"ON","래":"RAE","라":"RA","보":"BO","미":"MI","건":"GUN","채":"CHAE","아":"A","안":"AN","로":"RO","운":"UN","세":"SE","빈":"BIN"};return [...s].map(c=>M[c]||"I").join("").replace(/^(.)(.*)$/,(m,a,b)=>a+b.toLowerCase());}
const D8=d=>`${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,"0")}.${String(d.getDate()).padStart(2,"0")}`;
function deskSession(b){let k=0,ok=0;const N=5;const next=()=>{if(k>=N){R.cnt.desk;G.toast(`민원 ${N}건 처리, 정답 ${ok}건`);xp(ok*4,"민원");G.renderBuildingCard(b);return;}
    const a=mkApplicant();const sus=f=>has("eye")&&a.flaw===f?' class="sus"':"";
    const rules=rulesToday();
    let form=`<div><span>신청</span><b>${E(a.type.n)}</b></div><div${sus("idmatch")}><span>학번</span><span>${E(a.form.sid)}</span></div>`;
    if(a.form.sign!==undefined)form+=`<div${sus("leave")}><span>지도교수 확인</span><span>${a.form.sign?"✍ 서명 있음":"(빈칸)"}</span></div>`;
    if(a.form.gpa)form+=`<div${sus("schol")}><span>직전 학기 평점</span><span>${a.form.gpa}</span></div><div${sus("schol")}><span>이수 학점</span><span>${a.form.cred}</span></div>`;
    if(a.form.use)form+=`<div${sus("rent")}><span>사용일</span><span>${D8(a.form.use)}</span></div>`;
    if(a.form.en)form+=`<div${sus("eng")}><span>영문 이름</span><span>${E(a.form.en)}</span></div>`;
    const idc=`<div><span>이름</span><span>${E(a.name)}</span></div><div${sus("idmatch")}><span>학번</span><span>${E(a.id.sid)}</span></div><div${sus("expiry")}><span>유효기간</span><span>${D8(a.id.exp)}</span></div>${a.pass?`<div${sus("eng")}><span>여권 영문</span><span>${E(a.pass)}</span></div>`:""}`;
    G.cardOpen(`민원 창구 ${k+1}/${N}`,`오늘 ${D8(new Date(2026,2,2+day()))}, ${F(G.t)}`,
      `<p>${E(a.name)}: "${E(pk(["안녕하세요, 이거 처리해 주세요.","급해서요, 빨리 부탁드려요!","저번에 왔다가 서류가 모자라서 다시 왔어요.","이거 오늘 꼭 돼야 해요..."]))}"</p>
       <div class="docs"><div class="doc"><h4>학생증${a.pass?", 여권":""}</h4>${idc}</div><div class="doc"><h4>신청서</h4>${form}</div></div>
       <details${day()===0&&k===0?" open":""}><summary class="note">오늘 적용 규정 ${rules.length}개</summary><ol class="rules">${rules.map(r=>`<li>${E(r.t)}</li>`).join("")}</ol></details>`);
    const decide=appr=>{const right=appr===a.ok;k++;R.cnt.desk++;if(right){ok++;R.cnt.deskOk++;}G.skipMinutes(6);
      const why=a.flaw?RULES.find(r=>r.id===a.flaw).t:"서류에 문제가 없었다";
      $("cbody").innerHTML=`<p>${right?"✅ 올바른 처리":"❌ 잘못된 처리"}, ${E(why)}</p>`+(right?"":`<p class="note">감사팀 메모가 남았습니다.</p>`);
      if(!right&&a.ok)a.npc.rel=Math.max(0,a.npc.rel-1);if(right&&a.ok){a.npc.rel++;a.npc.met=true;}
      $("cacts").innerHTML="";G.act(k<N?"다음 민원인":"창구 닫기",next,true);};
    G.act("승인",()=>decide(true),true);G.act("반려",()=>decide(false));};
  next();}
const ISSUES=["엘리베이터가 멈췄어요","강의실 빔프로젝터가 안 켜져요","화장실 천장에서 물이 새요","열람실 콘센트가 안 돼요","난방이 안 들어와요","출입문 카드 리더기가 고장났어요","복도 형광등이 깜빡여요"];
function addTicket(){const pool=G.NAMED.filter(b=>b.inCampus!==false&&b.k!=="other"&&b!==G.ADMIN);const b=pk(pool);const is=pk(ISSUES);
  G.P.quests.push({rpg:true,kind:"fix",type:"rpg",target:b,issue:is,title:`시설: ${b.label}, ${is}`,from:{name:"시설 신고",rel:0},done:false});G.toast("시설 고장 신고: "+b.label);G.markSide();}

/* ───────── 교수: 강의 진행 ───────── */
const STYLES=[{n:"판서 강의",d:"차분하고 확실하다",ev:[0.15,0.35],st:-8},{n:"토론 수업",d:"잘 되면 대박, 아니면 정적",ev:[-0.2,0.6],st:-10},{n:"깜짝 퀴즈",d:"출석은 오르지만 원성",ev:[-0.3,0.3],st:-6},{n:"실습, 데모",d:"준비가 많이 들지만 반응이 좋다",ev:[0.1,0.5],st:-15}];
function lecture(b,cls){const here=G.npcs.filter(n=>n.loc===b).length;
  G.cardOpen(cls.name+" 강의",`${cls.room||""}, 수강 ${cls.c?cls.c.en:"?"}명, 지금 건물 안 ${here}명`,`<p>오늘은 어떻게 가르칠까요?</p><div class="perks" id="styleGrid"></div>`);
  for(const s of STYLES){const bt=document.createElement("button");bt.type="button";bt.innerHTML=`<b>${E(s.n)}</b><br><small>${E(s.d)}</small>`;
    bt.onclick=()=>{cls.taught=true;let v=s.ev[0]+rr()*(s.ev[1]-s.ev[0])+(R.s.evalBonus||0);R.s.evalBonus=0;if(has("lecturer")&&v>0)v*=1.5;
      const score=cl(3.6+v*2,1,5);R.s.eval=R.s.evalN?(R.s.eval*R.s.evalN+score)/(R.s.evalN+1):score;R.s.evalN++;R.cnt.lect++;st(s.st);xp(30,"강의");
      const end=Math.round((cls.end||cls.h+1.25)*60);const left=end-mins();if(left>0)G.skipMinutes(left);
      const react=score>=4.3?pk(["학생들이 박수를 쳤다.","질문이 쏟아졌다.","강의 끝나고 학생 셋이 연구실 위치를 물어봤다."]):score>=3.5?pk(["무난했다. 몇 명은 고개를 끄덕였다.","필기 소리가 꾸준했다."]):pk(["뒷줄에서 조는 학생이 보였다.","'이거 시험에 나와요?' 질문만 세 번.","정적이 길었다."]);
      $("cbody").innerHTML=`<p><b>${E(s.n)}</b>, 이번 강의 반응 ${score.toFixed(1)}/5. ${E(react)}</p><p class="note">누적 강의평가 ${R.s.eval.toFixed(2)} (${R.s.evalN}회)</p>`;
      $("cacts").innerHTML="";G.act("강의실 둘러보기",()=>G.renderBuildingCard(b),true);renderUI();};
    $("styleGrid").appendChild(bt);}}

/* ───────── 핵심 게임에서 부르는 고리 ───────── */
const RPG={};
RPG.role="student";
// ?role=student|grad|prof|staff|hiker 이면 고르기 없이 그 역할로 바로 시작, ?role=skip 이면 역할 카드 없이 원래 환영 카드
RPG.init=g=>{G=g;G.P.role="student";R.bootT=G.t;injectUI();buildHike();R.day=day();R.lastSt=G.P.st;R.dexB=G.P.dexB.size;
  const q=(location.search.match(/[?&]role=([a-z]+)/)||[])[1];
  if(q==="skip"){startRole("student");renderUI();return false;}
  if(q&&ROLES[q]){let opt;if(q==="prof"){const cnt=new Map();for(const c of G.COURSES)if(G.isUG(c)&&c.cap>=10)cnt.set(c.dept,(cnt.get(c.dept)||0)+1);const deps=[...cnt.keys()].filter(d=>cnt.get(d)>=4);opt={dept:pk(deps)};}startRole(q,opt);renderUI();return true;}
  if(q&&q!=="skip")R.pendingRole=q;// 아직 등록 안 된 역할(나중에 붙는 파일): RPGRoles.register 때 시작
  const ld=$("loading");
  if(!ld||ld.hidden){if(!$("gm-title"))rolePicker();}
  else{(function waitLoad(){if($("loading")&&!$("loading").hidden){setTimeout(waitLoad,200);return;}setTimeout(()=>{if(!R.started&&!$("gm-title")&&cardHidden())(RPG._.rolePicker||rolePicker)();},450);})();}
  renderUI();return true;};
RPG.classVerb=()=>R.role==="prof"?"강의하기":undefined;
RPG.bcard=b=>{if(!G)return;const H=h(),P=G.P;
  // 내 시설 신고 처리
  for(const q of P.quests)if(q.rpg&&q.kind==="fix"&&!q.done&&q.target===b)G.act(`🔧 ${q.issue} 처리`,()=>{const m=has("fixer")?10:25;G.skipMinutes(m);q.done=true;R.cnt.fix++;xp(has("fixer")?50:25,"시설");G.toast("처리 완료: "+b.label);G.post("익명",`${b.label} ${q.issue.replace(/요$/,"")}던 거 고쳐졌네요. 빠르다`);G.markSide();G.renderBuildingCard(b);},true);
  if(R.role==="student"){if(!R.club&&(b===G.SU||G.CLUBS.includes(b))&&H>=12&&H<22)G.act("동아리 둘러보기",()=>{G.cardOpen("동아리 박람회",b.label,`<p>어느 동아리에 들어갈까요?</p><div class="majors" id="clubGrid"></div>`);for(const c of CLUBS){const bt=document.createElement("button");bt.type="button";bt.textContent=c;bt.onclick=()=>{joinClub(c);G.renderBuildingCard(b);};$("clubGrid").appendChild(bt);}G.act("돌아가기",()=>G.renderBuildingCard(b));});
    if(R.club&&(b===G.SU||G.CLUBS.includes(b))&&H>=18&&H<22)G.act(`${R.club} 활동 (1시간)`,()=>{G.skipMinutes(60);G.P.rep++;st(-5);xp(15,"동아리");G.renderBuildingCard(b);});}
  if(R.role==="grad"&&b===R.lab){
    G.act("실험 돌리기 (2시간)",()=>{G.skipMinutes(120);R.cnt.exp++;const fail=has("labgod")?0.15:0.3;const r=rr();let msg;
      if(r<fail){mental(-12);msg="실험 실패. 원인은... 내일 생각하자. 멘탈 −12";}else if(r>0.9){stat("paper",22,0,100);xp(40,"대박");msg="대박! 기대 이상의 결과. 논문 +22%";}else if(r>0.55){stat("paper",12,0,100);xp(20);msg="깔끔한 결과. 논문 +12%";}else{stat("paper",5,0,100);xp(10);msg="애매한 결과. 논문 +5%";}
      st(-12);G.toast(msg);R.log.push("실험: "+msg);G.renderBuildingCard(b);},true);
    G.act("논문 쓰기 (1시간)",()=>{G.skipMinutes(60);stat("paper",5,0,100);mental(-3);st(-6);xp(10);G.renderBuildingCard(b);});
    if(wd()===2&&H>=15.8&&H<16.7&&!R.meetDone){G.act("지도교수 미팅",()=>{R.meetDone=true;R.cnt.meet++;const p=R.s.paper||0;let msg;
      if(p>=60){msg="'좋네요. 이대로 마감까지 갑시다.'";mental(10);xp(40,"미팅");}else if(p>=35){msg="'그림 하나만 더 있으면 좋겠어요.'";xp(25);}else{msg="'...이번 마감 가능하겠어요?'";mental(-15);xp(15);}
      G.cardOpen("지도교수 미팅",b.label,`<p>${E(msg)}</p><p class="note">논문 진척 ${Math.floor(p)}%</p>`);G.act("연구실로",()=>G.renderBuildingCard(b),true);},true);}
    if(H>=22||H<6)G.act("연구실 소파에서 쪽잠",()=>{mental(-5);G.sleep();});}
  if(R.role==="prof"){
    const cls=P.classes.find(c=>c.b===b&&(c.st==="done"||c.st==="late")&&!c.taught);if(cls)G.act(`📣 ${cls.name} 강의 진행`,()=>lecture(b,cls),true);
    if(b===R.office){G.act("연구비 제안서 쓰기 (1시간)",()=>{G.skipMinutes(60);if(day()>4||(day()===4&&H>=18)){G.toast("이번 공모는 마감됐어요");return;}stat("prop",(has("grant")?18:12)+rr()*6,0,100);st(-6);xp(12);G.renderBuildingCard(b);},true);
      G.act("논문 쓰기 (1시간)",()=>{G.skipMinutes(60);stat("paper",6,0,100);st(-5);xp(10);G.renderBuildingCard(b);});
      if(H>=17)G.act("퇴근 (다음 날 08:00)",()=>{xp(5);G.sleep();});}}
  X("bcard",b);
  if(R.role==="staff"&&b===G.ADMIN){if(H>=9&&H<18&&wd()<5)G.act("🗂️ 민원 창구 열기 (5명)",()=>deskSession(b),true);
    else if(H<9)G.act("9시까지 기다리기",()=>{G.skipMinutes(Math.max(1,Math.round((9-H)*60)));G.renderBuildingCard(b);},true);
    if(H>=18)G.act(H<18.5?"✅ 오늘 업무 마무리":"퇴근",()=>{if(H<18.5){R.cnt.offwork++;xp(25,"깔끔한 마무리");}G.sleep();},true);}
};
RPG.talk=t=>{const P=G.P,dd=day();const once=k=>{t._r=t._r||{};if(t._r[k]===dd)return false;return true;};const mark=k=>{t._r=t._r||{};t._r[k]=dd;};
  const stu=t.arch==="fresh"||t.arch==="senior";
  // 대화 모듈(npc-mind.js)이 있으면 그쪽이 역할에 맞춰 말한다. 없을 때만 첫 줄을 역할에 맞게 바꾼다
  const say=s=>{if(window.Mind)return;const p=$("cbody").querySelector("p");if(p)p.textContent=s;};
  if(R.role==="prof"){if(stu)say(pk(["교수님, 안녕하세요! 지난 시간 내용 질문 있는데요.","교수님 수업 재밌어요. 과제는 조금만...","교수님, 대학원 진학 상담 가능할까요?"]));
    if(t.arch==="grad"&&once("meet"))G.act("연구 면담 (30분)",()=>{mark("meet");G.skipMinutes(30);R.cnt.meet++;stat("paper",5,0,100);t.rel+=2;xp(20,"면담");$("cbody").innerHTML=`<p>${E(t.name)}: "${E(pk(["교수님, 실험 결과가 드디어 나왔습니다!","이 부분이 막혀서요...","학회 발표 연습 봐 주실 수 있나요?"]))}"</p><p class="note">논문 진척 +5%</p>`;$("cacts").innerHTML="";G.act("닫기",G.closeCard,true);},true);
    if(stu&&once("qa"))G.act("질문 받아주기 (15분)",()=>{mark("qa");G.skipMinutes(15);evalBump(0.1);t.rel++;xp(10);$("cbody").innerHTML=`<p>학생이 고개를 끄덕이며 메모했다. 다음 강의평가에 반영될 것 같다.</p>`;$("cacts").innerHTML="";G.act("닫기",G.closeCard,true);});}
  if(R.role==="staff"&&stu)say(pk(["선생님, 재학증명서 어디서 떼요?","혹시 휴학 신청 마감이 언제예요?","행정관 몇 층에 가야 해요?"]));
  if(R.role==="hiker"){if(stu)say(pk(["등산 오셨어요? 정상은 저쪽 능선이에요.","와, 학교까지 걸어오셨어요?","관악산 쪽 길이 공대랑 이어져 있대요."]));
    if(t.arch==="tour"&&once("guide"))G.act("등산로 안내해 주기",()=>{mark("guide");R.cnt.guide++;P.rep++;xp(15,"안내");$("cbody").innerHTML=`<p>관광객이 고맙다며 귤 하나를 건넸다. 체력 +8</p>`;st(8);$("cacts").innerHTML="";G.act("닫기",G.closeCard,true);});}
  if(R.role==="student"&&t.arch==="prof"&&once("ask"))G.act("교수님께 질문하기",()=>{mark("ask");P.gpa=Math.min(4.3,P.gpa+0.02);t.rel++;xp(10);$("cbody").innerHTML=`<p>"좋은 질문이에요. 다음 시간에 같이 다뤄 봅시다."</p><p class="note">학점 +0.02</p>`;$("cacts").innerHTML="";G.act("닫기",G.closeCard,true);});
  X("storyTalk",t);
  if(R.role==="grad"&&t.arch==="grad"&&once("vent"))G.act("같이 하소연하기 (20분)",()=>{mark("vent");G.skipMinutes(20);mental(10);t.rel++;xp(6);$("cbody").innerHTML=`<p>"너네 교수님도 '간단한 수정'이라고 하셔?" 동지애로 멘탈 +10</p>`;$("cacts").innerHTML="";G.act("닫기",G.closeCard,true);});
};
RPG.interact=()=>{const P=G.P;if(X("interact")===true)return true;if(R.role!=="hiker")return false;
  const cu=CU();if(Math.hypot(P.x-cu[0],P.z-cu[1])<14){G.cardOpen("CU 관악산점","등산 전 보급",`<p>관악산역 앞 편의점. 관악페이 ${won(P.pay)}</p>`);
    G.act("생수 (1,200원, 체력 +20)",()=>{if(P.pay<Cheat.need(1200))return G.toast("돈이 모자라요");pay(-1200);st(20);G.toast("꿀꺽. 체력 +20");},true);
    G.act("참치김밥 (3,800원, 체력 +45)",()=>{if(P.pay<Cheat.need(3800))return G.toast("돈이 모자라요");pay(-3800);st(45);G.toast("든든하다. 체력 +45");});G.act("닫기",G.closeCard);return true;}
  const en=HIKE[0];if(en&&Math.hypot(P.x-en.c[0],P.z-en.c[1])<20&&h()>=14){G.cardOpen("하산 완료","관악산 입구",`<p>오늘 스탬프 ${R.stamps.size}/${HIKE.length}, 누적 오르막 ${Math.floor(R.climb)}m. 집에 가서 쉴까요?</p>`);
    G.act("귀가 (다음 날 08:00)",()=>{G.closeCard();xp(10);G.sleep();const s=G.poiBy(/^관악산$/);const c=s?s.c:[-501,-745];G.P.x=c[0]+6;G.P.z=c[1]+6;},true);G.act("조금 더 걷기",G.closeCard);return true;}
  return false;};
RPG.hint=hint=>{const P=G.P;{const xh=X("hint",hint);if(xh!==undefined)return xh;}if(R.role!=="hiker"||P.inside||P.riding)return undefined;if(hint&&!/정류장/.test(hint))return undefined;
  const cu=CU();if(Math.hypot(P.x-cu[0],P.z-cu[1])<14)return "<kbd>E</kbd> CU 관악산점에서 물, 김밥 사기";
  const en=HIKE[0];if(en&&h()>=14&&Math.hypot(P.x-en.c[0],P.z-en.c[1])<20)return "<kbd>E</kbd> 하산하고 귀가하기";
  const nx=HIKE.find(c=>!R.stamps.has(c.id));if(nx){const d=Math.hypot(P.x-nx.c[0],P.z-nx.c[1]);if(d<120)return `${E(nx.name)}까지 ${Math.round(d)}m`;}
  return undefined;};
RPG.minute=m=>{if(!G)return;const md=m%1440,P=G.P,w=Math.floor(m/1440)%7;
  // 출석 집계
  for(const c of P.classes)if(!c._cnt&&(c.st==="done"||c.st==="late")){c._cnt=true;R.cnt.attend++;xp(R.role==="prof"?10:20,R.role==="prof"?"강의 시작":"출석");if(has("front")&&R.role==="student")P.gpa=Math.min(4.3,P.gpa+0.02);}
  if(P.inside&&P.inside.k==="library")R.cnt.study+=has("cram")?1.5:1;
  if(R.role==="staff"&&w<5&&(md===9*60||md===13*60+30))addTicket();
  if(R.role==="grad"){if(md===15*60&&w===2){R.meetDone=false;G.P.quests.push({rpg:true,kind:"meet",type:"rpg",target:R.lab,title:"16:00 지도교수 미팅",from:{name:"연구실",rel:0},done:false});G.toast("오늘 16시 지도교수 미팅");}
    if(md===17*60&&w===2)for(const q of P.quests)if(q.rpg&&q.kind==="meet")q.done=true;
    if(md>=0&&md<6*60&&!P.inside&&md%30===0)mental(-2);}
  if(R.role==="prof"&&w===4&&md===18*60&&!R.propDone){R.propDone=true;const p=R.s.prop||0;
    R.queue.push(()=>{const okk=p>=100||(p>=70&&rr()<p/140);if(okk){R.s.fund=(R.s.fund||0)+5000;xp(80,"연구비");G.badge("grant","연구비 선정");}
      G.cardOpen("연구비 공모 결과","금요일 18:00 마감",`<p>${okk?`선정! 연구비 5,000만 원. 대학원생 인건비 걱정을 한 학기 덜었다.`:`아쉽게 탈락. 제안서 완성도 ${Math.floor(p)}%. 다음 공모를 노리자.`}</p>`);G.act("확인",G.closeCard,true);});}
  if(R.role==="hiker"&&md===18*60+40&&G.hAt(P.x,P.z)+G.BASE>150)R.queue.push(()=>runEvent({id:"dusk"+day(),t:"해가 진다",b:"3월 관악산의 해는 18시 40분쯤 진다. 아직 능선 위다.",ch:[["휴대폰 손전등 켜고 천천히",()=>{st(-15);return "무사히 내려왔지만 다리가 후들거린다. 체력 −15";}],["119에 위치 문의",()=>{G.skipMinutes(40);return "관악산119구조대가 하산 길을 안내해 줬다. 다음엔 일찍 내려오자.";}]]}));
  X("minute",m);
};
RPG.frame=(rdt,dt)=>{if(!G)return;const P=G.P;
  // 체력 소모 감소 특성
  if(P.st<R.lastSt){const drop=R.lastSt-P.st;let f=0;if(has("legs"))f+=0.25;if(R.role==="hiker")f+=0.35;if(has("pole"))f+=0.2;f+=X("staRefund")||0;f=Math.min(0.8,f);P.st=Math.min((window.Vitals?Vitals.stMax:100),P.st+drop*f);}
  R.lastSt=P.st;
  // 등산: 오르막 누적과 스탬프
  const e=G.hAt(P.x,P.z);if(R.lastH!==null&&!P.inside&&!P.riding){const dh=e-R.lastH;if(dh>0&&dh<5)R.climb+=dh;}R.lastH=e;
  if(R.role==="hiker"&&!P.inside)for(const c of HIKE)if(!R.stamps.has(c.id)&&Math.hypot(P.x-c.c[0],P.z-c.c[1])<16){R.stamps.add(c.id);xp(has("spirit")?60:30,"스탬프");G.toast(`스탬프 ${R.stamps.size}/${HIKE.length}: ${c.name} (해발 ${c.alt}m)`);
    if(c.id==="top"){R.cnt.summit=1;G.badge("summit","관악 능선 최고점");G.post("익명","관악산 능선에서 본 캠퍼스, 레고 같다");}
    for(const q of P.quests)if(q.rpg&&q.kind==="hike"&&q.target===c)q.done=true;addHikeQuest();renderUI();}
  // 식사, 도감, 만남, 부탁에서 경험치
  for(const k of Object.keys(P.ateMeal)){const key=day()+":"+k;if(!R.seen[key]){R.seen[key]=1;R.cnt.meals++;xp(8);if(has("foodie"))st(20);mental(10);}}
  if(P.dexB.size>R.dexB){xp(3*(P.dexB.size-R.dexB));R.dexB=P.dexB.size;}
  const met=G.npcs.reduce((a,n)=>a+(n.met?1:0),0);if(met>R.met){xp(4*(met-R.met));if(has("social"))P.rep+=met-R.met;R.met=met;}
  const qd=P.quests.filter(q=>q.done&&!q.rpg).length;if(qd>R.qdone){xp(20*(qd-R.qdone),"부탁");R.qdone=qd;}
  const aff=G.CATS.reduce((a,c)=>a+c.aff,0);if(R.aff!==undefined&&aff>R.aff&&has("cat")){st(15);mental(10);}R.aff=aff;
  // 하루가 바뀜
  if(day()!==R.day){const prev=R.day;R.day=day();newDay(prev);}
  // 사건과 대기열
  if(!QUIET&&R.started&&G.speed>0&&!P.riding&&!G.SM.on)maybeEvent();
  // 함께하기는 시계가 멈추지 않아, 로딩이 닫히고 시작 화면이 뜨기 전 틈에 새내기로 시작되어 버렸다(그 판이 이어하기 칸을 덮음). 시작 화면 결정을 기다린다.
  if($("loading")&&!$("loading").hidden)R.bootT=G.t;// 로딩이 길면 그사이 시계가 흘러 신분을 고르기 전에 시작돼 버린다. 걷힌 때부터 센다
  if(!R.started&&cardHidden()&&!P.inside&&(!$("loading")||$("loading").hidden)&&!$("gm-title")&&G.t>R.bootT+1&&!(window.GameMenu&&GameMenu.settled===false)){
    // 저장된 진행이 있으면 새내기로 저절로 시작하지 않고 시작 화면을 다시 띄운다(자동 저장이 이어하기 칸을 덮지 않게)
    const GM=window.GameMenu;let has=false;try{has=!!(GM&&GM.hasSave&&GM.hasSave());}catch(_){}
    if(!has)startRole("student");else if(!GM.isOpen&&!GM.titleOn&&!document.getElementById("gw-mode"))GM.title();}
  if(!QUIET&&R.started&&R.queue.length&&cardHidden()&&!P.inside&&!G.SM.on)R.queue.shift()();
  X("frame",rdt,dt);
  R.hudT-=rdt;if(R.hudT<=0){R.hudT=0.3;renderUI();}
};
function newDay(prev){const P=G.P;X("newDay",prev);
  if(has("thrift"))pay(3000);if(R.role==="grad"){mental(8);}R.meetDone=false;
  const ro=roleOf();const g=Math.round(goalsDone()*100);
  const heads={student:["새내기, 공대 언덕 도보 정복 소문","중도 열람실 8시 오픈런 성공담 화제"],grad:["연구실 화분에 새잎 났다는 속보","'간단한 수정'이 진짜 간단했다는 미담 화제"],prof:["어느 교수님 강의 박수 소문","교수 연구동 화분 자랑 대회 소문"],staff:["행정관 민원 창구 대기 0명 신화","시설 고장 신고 처리 속도 화제"],hiker:["관악산 다람쥐 볼살 사진 화제","캠퍼스 뒷산 등산객 증가"],driver:["셔틀 기사님 정시 운행 칭찬 글","뛰어오는 학생 기다려 준 셔틀 미담"],cat:["자하연 고양이 낮잠 사진 화제","고양이 급식소 새 겨울집 설치"],cook:["학생회관 식당 신메뉴에 줄이 두 바퀴","배식 속도 '광속' 조리사 화제"],rider:["점심 피크 배달 오토바이 행렬 화제","배달 기사님 안전 운행 칭찬 글"],guard:["밤사이 캠퍼스 순찰 무사고 소식","지킴이 선생님 길 안내 미담"],duck:["자하연 오리 산책 영상 화제","오리 가족 연못 순찰 목격담"]};
  const xpd=R.xpDay;R.xpDay=0;
  if(day()>=7&&!R.weekDone){R.weekDone=true;R.queue.push(weekEnd);return;}
  R.queue.push(()=>{G.cardOpen("하루 정산",G.dateOf(prev),`<dl class="sum"><dt>역할</dt><dd>${ro.icon} ${E(ro.name)}, Lv ${R.lv}</dd><dt>오늘 경험치</dt><dd>+${xpd} XP</dd><dt>주간 목표</dt><dd>${g}% 달성</dd>${R.role==="grad"?`<dt>논문, 멘탈</dt><dd>${Math.floor(R.s.paper)}%, ${Math.round(R.s.mental)}</dd>`:""}${R.role==="prof"?`<dt>강의평가</dt><dd>${R.s.evalN?R.s.eval.toFixed(2):"-"}, 제안서 ${Math.floor(R.s.prop)}%</dd>`:""}${R.role==="staff"?`<dt>민원, 정확도</dt><dd>${R.cnt.desk}건, ${R.cnt.desk?Math.round(100*R.cnt.deskOk/R.cnt.desk):0}%</dd>`:""}${R.role==="hiker"?`<dt>스탬프</dt><dd>${R.stamps.size}/${HIKE.length}, 오르막 ${Math.floor(R.climb)}m</dd>`:""}<dt>관악당 1면</dt><dd>${E(pk(heads[R.role]||X("heads")||["관악의 하루가 또 지나갔다"]))}</dd></dl><p class="note">한 주(7일)가 끝나면 결산과 등급을 받아요. ${7-day()}일 남았어요.</p>`);G.act("새 하루 시작",G.closeCard,true);});}
function weekEnd(){const ro=roleOf();const g=goalsDone();const grade=g>=1?"A+":g>=0.8?"A":g>=0.6?"B":g>=0.4?"C":"D";
  let story="";if(R.role==="grad")story=(R.s.paper||0)>=100?"일요일 23시 58분, 논문 제출 버튼을 눌렀다. 학회 마감 성공!":"마감을 놓쳤다. 다음 학회 마감은 석 달 뒤다.";
  if(R.role==="prof")story=`강의평가 ${R.s.evalN?R.s.eval.toFixed(2):"없음"}, 연구비 ${(R.s.fund||0).toLocaleString()}만 원.`;
  if(R.role==="staff")story=`민원 ${R.cnt.desk}건, 정확도 ${R.cnt.desk?Math.round(100*R.cnt.deskOk/R.cnt.desk):0}%, 깔끔한 마무리 ${R.cnt.offwork}회.`;
  if(R.role==="hiker")story=`스탬프 ${R.stamps.size}/${HIKE.length}, 누적 오르막 ${Math.floor(R.climb)}m.`;
  if(R.role==="student")story=`학점 ${G.P.gpa.toFixed(2)}, 출석 ${R.cnt.attend}회, ${R.club||"동아리 없음"}.`;
  if(!story&&ro.weekStory){try{story=ro.weekStory()||"";}catch(_){}}
  if(!story)story=X("weekStory")||"";
  const text=`SNU Online 1주차 결산\n${ro.name}, Lv ${R.lv}, 등급 ${grade}\n${story}`;
  G.cardOpen("1주차 결산, 등급 "+grade,ro.icon+" "+ro.name,`<p>${E(story)}</p><ul>${ro.goals.map(([k,l,n])=>`<li>${goalVal(k)>=n?"✅":"⬜"} ${E(l)} ${Math.min(goalVal(k),n).toLocaleString()}/${n.toLocaleString()}</li>`).join("")}</ul><p class="note">다른 역할로 다시 살아 보면 같은 캠퍼스가 전혀 다르게 보여요.</p>`);
  G.act("다른 신분으로 살아 보기",()=>{G.closeCard();(RPG._.rolePicker||rolePicker)();},true);G.act("결과 복사",()=>{try{navigator.clipboard.writeText(text).then(()=>G.toast("복사했어요"),()=>G.toast("복사가 막혀 있어요"));}catch(_){G.toast("복사가 막혀 있어요");}});G.act("계속 둘러보기",G.closeCard);}

/* ───────── 바깥에서 역할 등록 (예: president.js의 디버그 역할) ─────────
   window.RPGRoles.register(id, def) / RPG._.addRole(id, def)
   def: {name, icon, color, tag, pitch, ability, goals:[[key,라벨,목표]], hidden?, look?, stats?{STA,INT,CHA,LUK}, main?, ranks?[5], sig?[스킬], sigName?,
         sched?[{h,m,b,what}]|()=>[...], start?(opt,G), goalVal?(key), tip?(), statRows?()=>[[이름,값]], intro?()=>HTML, weekStory?()=>문자열} */
const DEBUG=/[?&]debug=1/.test(location.search);
function roleVisible(k){const ro=ROLES[k];if(!ro||!ro.hidden)return true;const q=(location.search.match(/[?&]role=([a-z]+)/)||[])[1];return DEBUG||q===k;}
function addRole(id,def){if(!/^[a-z]+$/.test(id)||!def||!def.name)throw new Error("addRole: id는 영문 소문자, def.name 필수");
  ROLES[id]={icon:"⭐",color:"#f0b33a",tag:def.name,pitch:"",ability:"",goals:[],...def};
  if(G&&roleVisible(id)){const grid=$("roleGrid");if(grid&&!grid.classList.contains("jgate")&&!grid.querySelector(`[data-role="${id}"]`)){const ro=ROLES[id];const b=document.createElement("button");b.type="button";b.dataset.role=id;b.innerHTML=`<b>${ro.icon} ${E(ro.name)}</b><br><small>${E(ro.pitch)}</small>`;b.onclick=()=>chooseRole(id);grid.appendChild(b);}}
  if(G&&R.pendingRole===id){R.pendingRole=null;G.closeCard();startRole(id);renderUI();}
  return ROLES[id];}
window.RPGRoles={register:addRole,get:id=>ROLES[id]||null,list:()=>Object.keys(ROLES),visible:roleVisible};
// 테스트, 디버그용
RPG._={LVCAP,addRole,roleVisible,R,intro,rolePicker,goalsDone,goalVal,need,needAt,mulEff,st,pay,stat,mental,has,renderUI,roleOf,ROLES,PERKS,EVENTS,good,startRole,runEvent,EVENTS,deskSession,mkApplicant,rulesToday,addTicket,lecture,levelUp,get HIKE(){return HIKE},weekEnd,xp};
RPG.todo=(todo,h)=>{if(!R.started)return;{const xt=X("todo",todo,h);if(Array.isArray(xt))return xt;}if(R.role==="student"||R.role==="grad")return;
  return todo.map(li=>{if(li.includes("점심 먹기 (11:30")&&TODO_TXT.lunch[R.role]){const done=/class="done"/.test(li);return `<li class="${done?"done":""}">${E(TODO_TXT.lunch[R.role])}</li>`;}
    if(li.includes("관악사(9xx동)"))return `<li>${E(TODO_TXT.night[R.role]||"근무지에서 퇴근하기")}</li>`;return li;});};
// 프록시 겹(legends, tour, npc-mind 등)을 거치지 않은 날 객체. 고리를 직접 감쌀 때는 이걸 감싸야 위 겹의 고리가 두 번 돌지 않는다
Object.defineProperty(RPG,"__raw",{value:RPG,enumerable:false});
window.RPG=RPG;
})();
