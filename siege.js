/* 캠퍼스 거점 쟁탈전 (siege.js) — window.Siege
   "과별로 공성전 같은 거, 주요 매점이나 공공 기관 소유권, 참여율이 적으니 거기에 맞는 시스템, 아주 어려운 퍼즐로 최고 점수를 낸 학과가 차지" (2026-11-29).
   - 거점 16곳(정문, 학생회관, 중앙도서관 열람실, 행정관 민원실, 자하연, 버들골, 대운동장, 셔틀 정류장, 관악사 후생관, 자하연식당,
     302동 식당, 규장각, 미술관, 두레문예관, 체육관, 제3학생식당). 거점마다 테마 퍼즐(siege-puzzles.js, 시드 고정이라 모두 같은 문제).
   - 비동기: 3일 라운드(한국 시간) 동안 최고 점수(같으면 짧은 시간)를 낸 사람의 단과대가 라운드 끝에 거점을 차지.
     공략은 거점마다 하루 3번(기록 반영), 연습은 무제한(다른 문제, 기록 없음). 아무도 없으면 기준선(가상 라이벌)을 넘어야 차지,
     지키는 단과대가 있으면 기준선이 조금 높다(방어). 오래 지킬수록 거점 보급이 커진다(연속 보유 1라운드마다 +20%, 최대 2배).
   - 함께하기면 server/siege.js(서버가 시드로 다시 채점, 시작 시각도 서버), 혼자 하기면 이 기기의 연습 리그(가상 라이벌 단과대).
   - 소유 단과대원 혜택 '거점 보급': 거점 20m 안에서 E, 게임 하루 한 번(매점 돈, 학식 경험치, 열람실 공부 경험치, 쉼터 체력, 정류장 체력).
     Balance "siege". 소유 단과대는 라운드마다 거점당 120점을 단과대 대항전에(서버가 더함, 혼자면 Cup.add).
   - 월드: 거점마다 깃발(기둥 하나, 천 하나를 InstancedMesh 두 개로, 그리기 호출 2), 색은 소유 단과대.
   - 지도: 캠퍼스 색칠 지도(SVG)와 이번 주 점령 현황, 라운드 결과 카드(공유 그림).
   - 전 채널 신기록 공지(서버 sgnews) → 알림. 랭킹 window.Scores.report("siege.<거점>", 점수).
   저장: localStorage gwanak-siege-v1 + RPGSave.register("siege"). 테스트: node tests/siegenode.js, 서버 node tests/siegetest.mjs */
(function(){
"use strict";
if(window.Siege)return;
const SP=window.SiegePuzzles;if(!SP){console.warn("[Siege] siege-puzzles.js 없음");return;}
const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const KEY="gwanak-siege-v1";
const NAMES={gate:["정문","Main Gate"],su:["학생회관 식당","Student Center Cafeteria"],lib:["중앙도서관 열람실","Central Library Reading Room"],admin:["행정관 민원실","Administration Help Desk"],/*i18n-skip*/
 jaha:["자하연","Jahayeon Pond"],budle:["버들골 풍산마당","Pungsan Madang, Beodeulgol"],field:["대운동장","Main Field"],stop:["셔틀 정류장 (자연대, 행정관 입구)","Shuttle Stop (Natural Sci., Admin)"],/*i18n-skip*/
 dorm:["관악사 후생관","Gwanaksa Welfare Hall"],jahasik:["자하연식당","Jahayeon Cafeteria"],eng:["302동 식당","Bldg 302 Cafeteria"],kyu:["규장각","Kyujanggak"],/*i18n-skip*/
 moa:["미술관","Museum of Art"],dure:["두레문예관","Dure Hall"],gym:["체육관","Gymnasium"],third:["제3학생식당","Cafeteria No. 3"]};
for(const k in NAMES)L(NAMES[k][0],NAMES[k][1]);
const TNAME={seat:["열람실 자리 배치","Reading Room Seating"],route:["셔틀 순회 최단 경로","Shortest Shuttle Loop"],stock:["매점 진열대 채우기","Stock the Shop Shelf"],sudoku:["6x6 스도쿠","6x6 Sudoku"],lock:["자물쇠 숫자 추리","Padlock Code Logic"],quiz:["관악 상식 연쇄 퀴즈","Gwanak Trivia Chain"]};/*i18n-skip*/
for(const k in TNAME)L(TNAME[k][0],TNAME[k][1]);
const THELP={seat:["자리를 눌러 학생을 앉혀요. 앉은 자리끼리 가로, 세로, 대각선으로 붙으면 안 돼요. 창가 2점, 콘센트 3점, 기둥은 못 앉아요. 가치 합이 클수록.","Tap seats to place students. No two may touch, even diagonally. Window 2, outlet 3, pillars blocked. Maximize the total."],/*i18n-skip*/
 route:["0번 정류장에서 출발해 나머지 8곳을 한 번씩 들르고 돌아와요. 들를 순서대로 누르세요. 짧을수록.","Start at stop 0, visit the other 8 once each and return. Tap them in order. Shorter is better."],/*i18n-skip*/
 stock:["진열대 용량 안에서 인기 합이 가장 크게 물건을 골라요.","Pick items within shelf capacity to maximize total popularity."],/*i18n-skip*/
 sudoku:["칸을 눌러 숫자를 바꿔요. 줄, 칸, 굵은 상자(2x3)마다 1~6이 한 번씩. 다 맞으면 1000점, 같으면 빠른 사람이 이겨요.","Tap cells to change numbers. Each row, column and 2x3 box has 1 to 6 once. Full marks are 1000; ties go to the faster solver."],/*i18n-skip*/
 lock:["서로 다른 숫자 네 개. 단서마다 [자리까지 맞음, 숫자만 맞음]. 모든 단서에 맞는 번호를 찾아요.","Four different digits. Each clue shows [right place, right digit wrong place]. Find the code that fits every clue."],/*i18n-skip*/
 quiz:["8문제를 연달아 풀어요. 연속으로 맞히면 문제당 점수가 커져요.","Answer 8 questions in a row. Streaks are worth more."]};/*i18n-skip*/
for(const k in THELP)L(THELP[k][0],THELP[k][1]);
const PERK={money:["매점 할인 쿠폰 (돈)","Shop coupon (money)"],meal:["학식 든든 (경험치)","Hearty meal (XP)"],study:["열람실 집중 (경험치)","Focused study (XP)"],stamina:["쉼터 (체력)","Rest spot (stamina)"],shuttle:["셔틀 우선 (체력, 경험치)","Shuttle priority (stamina, XP)"]};/*i18n-skip*/
for(const k in PERK)L(PERK[k][0],PERK[k][1]);
L("거점 쟁탈전","Campus Siege");L("공략","Attack");L("연습","Practice");L("거점 보급","Outpost supply");L("소유","Held by");L("비어 있음","Unclaimed");L("최고 기록","Best");
L("기준선","Baseline");L("남은 도전 {s}/3","Tries left {s}/3");L("라운드 끝까지 {s}","Round ends in {s}");L("{s}시간","{s} h");L("{s}일","{s} d");L("{s}라운드 연속","Held {s} rounds");
L("이번 주 점령 현황","Territory this week");L("캠퍼스 지도","Campus map");L("제출","Submit");L("처음부터","Reset");L("되돌리기","Undo");L("닫기","Close");L("포기","Give up");
L("{s}점","{s} pts");L("{s}초","{s} s");L("새 최고 기록!","New best!");L("최고 기록에 못 미쳤어요","Short of the best");L("기준선을 넘었어요","Beat the baseline");
L("오늘 공략은 다 했어요 (3/3). 연습은 계속할 수 있어요.","No attacks left today (3/3). Practice is unlimited.");L("연습은 기록에 남지 않아요 (다른 문제)","Practice isn't recorded (different puzzle)");
L("너무 빨라요. 다시 확인해 주세요","Too fast. Please check again");L("시간이 지나 무효가 됐어요","Timed out");L("서버 응답을 기다려요","Waiting for the server");
L("단과대를 먼저 정해요 (🏆 단과대 대항전)","Pick your college first (🏆 College Cup)");L("함께하기 서버","Live server");L("연습 리그 (혼자 하기)","Practice league (solo)");
L("라운드 결과","Round results");L("새 주인","New owner");L("지켜 냄","Defended");L("우리 단과대 거점 {s}곳","Our college holds {s}");L("그림으로 저장","Save as image");
L("{s}님({s})이 {s} 공략 최고 기록 {s}점!","{s} ({s}) set the best at {s}: {s} pts!");L("보급을 받았어요","Supply received");L("오늘 보급은 받았어요","Already supplied today");
L("우리 단과대 거점이 아니에요","Not held by your college");L("거점","Outpost");L("용량","Capacity");L("인기","Popularity");L("길이","Length");L("가치","Value");L("단서","Clues");L("연속","Streak");
L("가상 라이벌","Virtual rival");L("관악 거점 쟁탈전","Gwanak Campus Siege");L("길 안내","Directions");L("가까이 가면 보급을 받을 수 있어요","Get closer to receive supplies");

let S={v:1,col:null,rd:-1,sites:{},best:{},hist:[],tries:{d:-1,n:{}},mine:{},sup:{},seenRd:-1,news:[],srv:null,srvAt:0,tot:0};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
let G=null,R=null;
const now=()=>T(()=>window.__net&&__net.now?__net.now():Date.now(),Date.now());
const online=()=>T(()=>__net.status()==="online",false);
const live=()=>!!(S.srv&&online()&&Date.now()-S.srvAt<10*60e3);
const COLS=()=>T(()=>Cup.COLS,["공과대학","인문대학","자연과학대학","사회과학대학","경영대학"]);
const color=c=>T(()=>Cup.COLOR[c],"#888")||"#888";
const short=c=>c?T(()=>Cup.shortName(c),c):L("비어 있음","Unclaimed");
const college=()=>T(()=>Cup.college(),null);
const clean=()=>T(()=>Cup.clean(),true);
const siteBy=id=>SP.SITES.find(s=>s.id===id);
const nm=id=>L(NAMES[id][0],NAMES[id][1]);
function toast(t){try{G.toast(t);}catch(_){}}
function notify(t){if(navigator.webdriver)return;try{if(window.Notify&&Notify.push){Notify.push({title:t,type:"event"});return;}}catch(_){}toast(t);}

/* ── 위치 ── */
const door=b=>{if(!b)return null;const n=b.door!=null&&G.NODES&&G.NODES[b.door];return n?[n[0],n[1]]:b.c?[b.c[0],b.c[1]]:null;};
const cen=p=>p&&p.length?[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]:null;
const named=re=>door((G.NAMED||[]).find(b=>re.test(b.name)));
const poi=re=>{const p=T(()=>G.poiBy(re),null);return p&&p.c?[p.c[0],p.c[1]]:null;};
const LOC={gate:()=>G.GATE?[G.GATE[0],G.GATE[1]]:null,su:()=>door(G.SU),lib:()=>door(G.LIB),admin:()=>door(G.ADMIN),jaha:()=>G.JAHA?[109,168]:null,
 budle:()=>named(/버들골 풍산마당/)||cen(G.BUDLE&&G.BUDLE.p),field:()=>named(/종합운동장본부석/)||poi(/대운동장/),stop:()=>poi(/자연대.행정관입구/)||door(G.ADMIN),
 dorm:()=>named(/관악사후생관/)||door((G.DORMS||[])[0]),jahasik:()=>named(/^자하연식당/),eng:()=>poi(/^302동 식당/)||named(/^제2공학관/),kyu:()=>named(/^규장각/),
 moa:()=>named(/^미술관$/),dure:()=>named(/두레문예관/),gym:()=>named(/^체육관$/),third:()=>named(/제3학생식당/)};
const POS={};function pos(id){if(POS[id])return POS[id];const p=T(()=>LOC[id](),null);if(p&&isFinite(p[0]))POS[id]=p;return POS[id]||null;}

/* ── 혼자 하기: 연습 리그 ── */
function h(s){return SP.hash(s)/4294967296;}
function rival(rd,id){const s=siteBy(id);const cs=COLS();const c=cs[Math.floor(h("rv:"+rd+":"+id)*cs.length)];const b=SP.baseline(s.type,false);
  const sc=b.s>=1000?1000:Math.max(400,Math.round(b.s-20-h("rs:"+rd+":"+id)*90));const ms=Math.round((b.ms||300e3)*(0.7+h("rm:"+rd+":"+id)*0.5));return {s:sc,ms,n:L("가상 라이벌","Virtual rival"),c,v:1};}
function localState(){const rd=SP.roundNo(now());
  if(S.rd<0){S.rd=rd;for(const s of SP.SITES){const own=h("own0:"+s.id)<0.55?COLS()[Math.floor(h("oc:"+s.id)*COLS().length)]:null;S.sites[s.id]={own,held:own?1:0,by:""};}S.best={};save();}
  if(S.rd!==rd)localSettle(rd);
  return S;}
function localBest(id){const r=rival(S.rd,id),m=S.best[id];return SP.beats(m,r)?m:r;}
function localSettle(rd){const ch=[];let mine=0;
  while(S.rd<rd){for(const s of SP.SITES){const cur=S.sites[s.id]||{own:null,held:0};const b=localBest(s.id);const need=SP.baseline(s.type,!!cur.own);let own=cur.own;
      if(b&&SP.beats(b,need)&&b.c!==cur.own)own=b.c;else if(b&&b.v&&b.c!==cur.own&&h("rv2:"+S.rd+":"+s.id)<0.25)own=b.c;   // 가상 라이벌도 가끔 빼앗는다
      const held=own?(own===cur.own?cur.held+1:1):0;if(own!==cur.own)ch.push([s.id,cur.own,own,b?b.n:""]);S.sites[s.id]={own,held,by:own!==cur.own&&b?b.n:(cur.by||"")};}
    S.hist.unshift({rd:S.rd,ch:ch.splice(0)});S.hist=S.hist.slice(0,8);S.best={};S.rd++;}
  const c=college();if(c){mine=SP.SITES.filter(s=>S.sites[s.id].own===c).length;if(mine)try{Cup.add(Math.min(400,mine*120),"siege");}catch(_){}}
  save();}
/* 지금 보이는 현황 (서버 또는 로컬) */
function view(){if(live()){const v=S.srv;return {live:true,rd:v.rd,ends:v.ends,sites:v.sites||{},best:v.best||{},hist:v.hist||[],tries:(v.mine&&v.mine.n)||{}};}
  localState();const d=SP.dayNo(now());if(S.tries.d!==d){S.tries={d,n:{}};save();}const best={};for(const s of SP.SITES)best[s.id]=localBest(s.id);
  return {live:false,rd:S.rd,ends:SP.roundEnd(S.rd),sites:S.sites,best,hist:S.hist,tries:S.tries.n};}

/* ── 서버 ── */
let lastQ=0;function query(force){if(!online())return;const t=Date.now();if(!force&&t-lastQ<180e3)return;if(t-lastQ<3000)return;lastQ=t;T(()=>__net._send({t:"sgq"}));}
let wait=null;
function onMsg(m){if(!m)return;
  if(m.t==="sg"){S.srv=m;S.srvAt=Date.now();save();colorFlags();checkRound();try{CompHub.refresh();}catch(_){}}
  else if(m.t==="sgs"&&wait&&wait.k==="s"){const w=wait;wait=null;if(!m.ok){toast(m.err==="tries"?L("오늘 공략은 다 했어요 (3/3). 연습은 계속할 수 있어요.","No attacks left today (3/3). Practice is unlimited."):m.err==="col"?L("단과대를 먼저 정해요 (🏆 단과대 대항전)","Pick your college first (🏆 College Cup)"):String(m.err||""));return;}
    if(S.srv&&S.srv.mine){S.srv.mine.n=S.srv.mine.n||{};S.srv.mine.n[w.id]=3-m.left;}play(w.id,m.seed,{ranked:true,live:true});}
  else if(m.t==="sgr"&&wait&&wait.k==="r"){const w=wait;wait=null;if(!m.ok){toast(m.err==="fast"?L("너무 빨라요. 다시 확인해 주세요","Too fast. Please check again"):m.err==="nostart"?L("시간이 지나 무효가 됐어요","Timed out"):String(m.err||""));return;}
    if(S.srv&&m.best){S.srv.best=S.srv.best||{};S.srv.best[w.id]=m.best;}afterScore(w.id,m.s,m.ms,true,m.top);}
  else if(m.t==="sgnews"){const t=`📢 ${L("{s}님({s})이 {s} 공략 최고 기록 {s}점!","{s} ({s}) set the best at {s}: {s} pts!").replace("{s}",m.n).replace("{s}",short(m.c)).replace("{s}",siteBy(m.id)?nm(m.id):m.id).replace("{s}",m.s)}`;
    S.news.unshift({at:Date.now(),t:"sg",id:m.id,n:m.n,c:m.c,s:m.s});S.news=S.news.slice(0,30);save();if(S.srv&&S.srv.best)S.srv.best[m.id]={s:m.s,ms:m.ms,n:m.n,c:m.c};notify(t);}}

/* ── 공략 시작 ── */
function attack(id){G=window.__g||G;const v=view();const c=college();if(!c){toast(L("단과대를 먼저 정해요 (🏆 단과대 대항전)","Pick your college first (🏆 College Cup)"));try{Cup.open();}catch(_){}return;}
  if((v.tries[id]||0)>=3){toast(L("오늘 공략은 다 했어요 (3/3). 연습은 계속할 수 있어요.","No attacks left today (3/3). Practice is unlimited."));return;}
  if(v.live){wait={k:"s",id};T(()=>__net._send({t:"sgs",id,c}));toast(L("서버 응답을 기다려요","Waiting for the server"));return;}
  S.tries.n[id]=(S.tries.n[id]||0)+1;save();play(id,SP.seedOf(S.rd,id),{ranked:true,live:false});}
function practice(id){play(id,(Math.random()*4294967295)>>>0,{ranked:false});}
let cur=null;
function play(id,seed,opt){G=window.__g||G;const s=siteBy(id);const p=SP.make(s.type,seed);cur={id,seed,type:s.type,p,t0:performance.now(),opt};
  G.cardOpen(`🏰 ${nm(id)}`,`${L(TNAME[s.type][0],TNAME[s.type][1])}${opt.ranked?"":" ("+L("연습","Practice")+")"}`,`<p class="note">${E(L(THELP[s.type][0],THELP[s.type][1]))}</p>${opt.ranked?"":`<p class="note">${L("연습은 기록에 남지 않아요 (다른 문제)","Practice isn't recorded (different puzzle)")}</p>`}<div id="sgP"></div><p class="note" id="sgT"></p>`);
  UI[s.type]($("sgP"),p);G.act("✅ "+L("제출","Submit"),submit,true);G.act(L("포기","Give up"),()=>{cur=null;G.closeCard();});tickTimer();}
function tickTimer(){if(!cur)return;const el=$("sgT");if(!el){cur=null;return;}el.textContent="⏱ "+((performance.now()-cur.t0)/1000).toFixed(0)+"s";setTimeout(tickTimer,500);}
function submit(){if(!cur)return;const c=cur;const ans=c.get?c.get():[];const ms=Math.round(performance.now()-c.t0);cur=null;
  if(!c.opt.ranked){const sc=SP.score(c.type,c.seed,ans);resultCard(c.id,sc,ms,false,false,true);return;}
  if(c.opt.live){wait={k:"r",id:c.id};T(()=>__net._send({t:"sgsub",id:c.id,ans}));toast(L("서버 응답을 기다려요","Waiting for the server"));return;}
  if(ms<SP.TYPES[c.type].min){toast(L("너무 빨라요. 다시 확인해 주세요","Too fast. Please check again"));return;}
  const sc=SP.score(c.type,c.seed,ans);const rec={s:sc,ms,n:T(()=>(__net.me()&&__net.me().name)||G.P.name,"me")||"me",c:college()};const top=sc>0&&SP.beats(rec,S.best[c.id]);if(top){S.best[c.id]=rec;save();}afterScore(c.id,sc,ms,false,top);}
function afterScore(id,sc,ms,isLive,top){S.mine[id]=Math.max(S.mine[id]||0,sc);S.tot++;save();
  if(sc>0&&clean())try{Cup.report("siege."+id,sc,{unit:"점"});}catch(_){}
  try{if(sc>0&&window.Cup)Cup.add(Math.round(sc/50),"siege",{quiet:true});}catch(_){}
  resultCard(id,sc,ms,top,isLive,false);colorFlags();try{CompHub.refresh();}catch(_){}}
function resultCard(id,sc,ms,top,isLive,prac){const v=view();const b=v.best[id];const s=siteBy(id);const need=SP.baseline(s.type,!!(v.sites[id]&&v.sites[id].own));snd(top?"levelup":sc>=900?"good":"click");
  G.cardOpen(`🏰 ${nm(id)}`,prac?L("연습","Practice"):(top?L("새 최고 기록!","New best!"):L("최고 기록에 못 미쳤어요","Short of the best")),
   `<p style="text-align:center;font-size:22px"><b>${L("{s}점","{s} pts").replace("{s}",sc)}</b> <small>${L("{s}초","{s} s").replace("{s}",(ms/1000).toFixed(1))}</small></p>
    ${b?`<p>${L("최고 기록","Best")}: ${b.s} (${(b.ms/1000).toFixed(1)}s), ${E(b.n)} <b style="color:${color(b.c)}">${E(short(b.c))}</b></p>`:""}
    <p class="note">${L("기준선","Baseline")}: ${need.s}${need.s>=1000?` / ${Math.round(need.ms/1000)}s`:""}${SP.beats({s:sc,ms},need)?" , "+L("기준선을 넘었어요","Beat the baseline"):""}</p>`);
  G.act(L("거점 쟁탈전","Campus Siege"),open,true);G.act(L("닫기","Close"),()=>G.closeCard());}

/* ── 퍼즐 화면 ── */
const UI={
 seat(el,p){const sel=new Set();const ic=["⬛","💺","🪟","🔌"];
  const draw=()=>{const bad=new Set();for(const i of sel){const x=i%7,y=(i/7)|0;for(const j of sel){if(j===i)continue;const X=j%7,Y=(j/7)|0;if(Math.abs(X-x)<=1&&Math.abs(Y-y)<=1)bad.add(i);}}
    let val=0;for(const i of sel)val+=p.cells[i];
    el.innerHTML=`<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px;max-width:300px;margin:auto">${p.cells.map((c,i)=>`<button type="button" data-i="${i}" ${c?"":"disabled"} style="height:36px;padding:0;font-size:16px;${sel.has(i)?`background:${bad.has(i)?"#8a2f2f":"#2e7d4f"}`:c===3?"background:#4a3f20":c===2?"background:#203a4a":""}">${sel.has(i)?"🧑‍🎓":ic[c]}</button>`).join("")}</div><p class="note">${L("가치","Value")} ${val}${bad.size?" ⚠️":""}</p>`;
    el.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;sel.has(i)?sel.delete(i):sel.add(i);snd("click");draw();});};
  draw();cur.get=()=>[...sel];},
 route(el,p){const ord=[];const len=()=>{let L0=0,c=0;for(const i of ord){L0+=Math.hypot(p.pts[c][0]-p.pts[i][0],p.pts[c][1]-p.pts[i][1]);c=i;}if(ord.length===8)L0+=Math.hypot(p.pts[c][0]-p.pts[0][0],p.pts[c][1]-p.pts[0][1]);return L0;};
  const draw=()=>{const path=[0,...ord,...(ord.length===8?[0]:[])].map(i=>p.pts[i].join(",")).join(" ");
    el.innerHTML=`<svg viewBox="0 0 100 100" style="width:100%;max-width:300px;display:block;margin:auto;background:#1d2a22;border-radius:8px"><polyline points="${path}" fill="none" stroke="#f0b33a" stroke-width="1.2"/>${p.pts.map((q,i)=>`<g data-i="${i}" style="cursor:pointer"><circle cx="${q[0]}" cy="${q[1]}" r="4.5" fill="${i===0?"#e46c0a":ord.includes(i)?"#2e7d4f":"#4f81bd"}"/><text x="${q[0]}" y="${q[1]+1.8}" font-size="5" text-anchor="middle" fill="#fff">${i}</text></g>`).join("")}</svg>
     <p class="note">${L("길이","Length")} ${len().toFixed(1)}, ${ord.length}/8 <button type="button" class="sgU">${L("되돌리기","Undo")}</button> <button type="button" class="sgR">${L("처음부터","Reset")}</button></p>`;
    el.querySelectorAll("[data-i]").forEach(g=>g.addEventListener("click",()=>{const i=+g.dataset.i;if(i===0||ord.includes(i))return;ord.push(i);snd("click");draw();}));
    el.querySelector(".sgU").onclick=()=>{ord.pop();draw();};el.querySelector(".sgR").onclick=()=>{ord.length=0;draw();};};
  draw();cur.get=()=>ord.slice();},
 stock(el,p){const sel=new Set();const ic=["🍙","🥤","🍫","🍜","🧃","🥐","🍪","☕","🧻","🖊️","🔋","🍬"];
  const draw=()=>{let w=0,v=0;for(const i of sel){w+=p.items[i][0];v+=p.items[i][1];}
    el.innerHTML=`<div style="height:10px;background:#333;border-radius:5px;overflow:hidden"><i style="display:block;height:100%;width:${Math.min(100,w/p.cap*100)}%;background:${w>p.cap?"#c0504d":"#77933c"}"></i></div><p class="note">${L("용량","Capacity")} ${w}/${p.cap}, ${L("인기","Popularity")} ${v}</p>
     <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">${p.items.map((it,i)=>`<button type="button" data-i="${i}" style="padding:4px;${sel.has(i)?"background:#2e7d4f":""}">${ic[i]}<br><small>📦${it[0]} ⭐${it[1]}</small></button>`).join("")}</div>`;
    el.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;sel.has(i)?sel.delete(i):sel.add(i);snd("click");draw();});};
  draw();cur.get=()=>[...sel];},
 sudoku(el,p){const g=p.giv.slice();
  const draw=()=>{el.innerHTML=`<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:0;max-width:264px;margin:auto;border:2px solid #ccc">${g.map((v,i)=>{const x=i%6,y=(i/6)|0;return `<button type="button" data-i="${i}" ${p.giv[i]?"disabled":""} style="height:42px;padding:0;font-size:18px;border-radius:0;border:1px solid #555;${x===2?"border-right:2px solid #ccc;":""}${y%2===1&&y<5?"border-bottom:2px solid #ccc;":""}${p.giv[i]?"background:#3a3f48;color:#ffd36b;font-weight:700":""}">${v||""}</button>`;}).join("")}</div>`;
    el.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;g[i]=(g[i]%6)+1;snd("click");draw();});};
  draw();cur.get=()=>g.map(v=>v||1);},
 lock(el,p){const d=[0,1,2,3];
  const draw=()=>{el.innerHTML=`<p class="note">${L("단서","Clues")}</p>${p.clues.map(([g,f])=>`<div style="font-family:monospace;font-size:16px">${g.join(" ")} → <span style="color:#7ed957">●${f[0]}</span> <span style="color:#f0b33a">○${f[1]}</span></div>`).join("")}
     <div style="display:flex;gap:6px;justify-content:center;margin-top:8px">${d.map((v,i)=>`<div style="text-align:center"><button type="button" data-u="${i}">▲</button><div style="font-size:26px;font-family:monospace">${v}</div><button type="button" data-d="${i}">▼</button></div>`).join("")}</div>`;
    el.querySelectorAll("[data-u]").forEach(b=>b.onclick=()=>{const i=+b.dataset.u;d[i]=(d[i]+1)%10;draw();});el.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{const i=+b.dataset.d;d[i]=(d[i]+9)%10;draw();});};
  draw();cur.get=()=>d.slice();},
 quiz(el,p){const ans=[];let streak=0;const en=T(()=>I18N.lang==="en",false);
  const draw=()=>{const k=ans.length;if(k>=8){el.innerHTML=`<p style="text-align:center">✅ ${L("제출","Submit")}</p>`;return;}const q=p.qs[k],Q=SP.QB[q.i];
    el.innerHTML=`<p class="note">${k+1}/8, ${L("연속","Streak")} ${streak}</p><p><b>${E(en?Q[2]:Q[0])}</b></p><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${q.ord.map((o,j)=>`<button type="button" data-j="${j}" style="padding:8px">${E(en?Q[3][o]:Q[1][o])}</button>`).join("")}</div>`;
    el.querySelectorAll("[data-j]").forEach(b=>b.onclick=()=>{const j=+b.dataset.j;ans.push(j);const right=j===q.a;streak=right?streak+1:0;snd(right?"click":"error");draw();if(ans.length===8)setTimeout(()=>{if(cur)submit();},300);});};
  draw();cur.get=()=>{const a=ans.slice();while(a.length<8)a.push(0);return a;};}};

/* ── 보급 ── */
function nearSite(){if(!G||!G.P)return null;let best=null,bd=20;for(const s of SP.SITES){const p=pos(s.id);if(!p)continue;const d=Math.hypot(G.P.x-p[0],G.P.z-p[1]);if(d<bd){bd=d;best=s.id;}}return best;}
function supply(id){G=window.__g||G;const v=view();const st=v.sites[id];const c=college();if(!st||!c||st.own!==c){toast(L("우리 단과대 거점이 아니에요","Not held by your college"));return null;}
  const d=T(()=>G.dayIdx(),0);if(S.sup[id]===d){toast(L("오늘 보급은 받았어요","Already supplied today"));return null;}
  S.sup[id]=d;save();const mult=Math.min(2,1+0.2*Math.max(0,(st.held||1)-1));const perk=siteBy(id).perk;let o={};
  if(perk==="money")o={money:Math.round(3000*mult/100)*100};else if(perk==="meal"||perk==="study")o={xp:Math.round(40*mult)};else if(perk==="shuttle")o={xp:Math.round(20*mult)};
  if(perk==="stamina"||perk==="shuttle")try{RPG._.st(Math.round((perk==="stamina"?15:8)*mult));}catch(_){}
  let got=o;try{if(window.Balance&&Balance.grant){if(!Balance.caps.siege)Balance.caps.siege={label:"거점 쟁탈전",xp:300,money:30000,rep:5,free:6};if(o.xp||o.money)got=Balance.grant("siege","siege:sup:"+id,Object.assign({why:"거점 보급"},o))||o;}}catch(_){}
  snd("good");toast(`🏰 ${L("보급을 받았어요","Supply received")}: ${nm(id)} ${got.xp?"+"+got.xp+" XP ":""}${got.money?"+"+got.money.toLocaleString()+"원 ":""}(x${mult.toFixed(1)})`);return got;}

/* ── 월드 깃발: InstancedMesh 둘 ── */
let poles=null,cloths=null,flagIds=[];
function buildFlags(){const TH=window.THREE;if(!TH||!G||!G.scene||poles)return;flagIds=SP.SITES.map(s=>s.id).filter(id=>pos(id));if(flagIds.length<SP.SITES.length/2)return;
  poles=new TH.InstancedMesh(new TH.CylinderGeometry(0.06,0.08,5,5),new TH.MeshLambertMaterial({color:0xd8d2c0}),flagIds.length);
  cloths=new TH.InstancedMesh(new TH.BoxGeometry(1.8,1.1,0.04),new TH.MeshLambertMaterial({color:0xffffff}),flagIds.length);
  const m=new TH.Matrix4(),q=new TH.Quaternion(),sc=new TH.Vector3(1,1,1);
  flagIds.forEach((id,i)=>{const [x,z]=pos(id);const y=T(()=>G.hAt(x,z),0);const ox=x+2.5,oz=z+2.5;m.compose(new TH.Vector3(ox,y+2.5,oz),q,sc);poles.setMatrixAt(i,m);m.compose(new TH.Vector3(ox+0.95,y+4.4,oz),q,sc);cloths.setMatrixAt(i,m);});
  poles.name="siegePoles";cloths.name="siegeFlags";poles.frustumCulled=cloths.frustumCulled=false;G.scene.add(poles,cloths);colorFlags();}
function colorFlags(){if(!cloths||!window.THREE)return;const v=view();const col=new THREE.Color();flagIds.forEach((id,i)=>{const o=v.sites[id]&&v.sites[id].own;col.set(o?color(o):"#eeeeee");cloths.setColorAt(i,col);});if(cloths.instanceColor)cloths.instanceColor.needsUpdate=true;}

/* ── 지도, 현황, 결과 ── */
function counts(v){const m={};for(const s of SP.SITES){const o=v.sites[s.id]&&v.sites[s.id].own;if(o)m[o]=(m[o]||0)+1;}return Object.entries(m).sort((a,b)=>b[1]-a[1]);}
function mapSVG(v){const ps=SP.SITES.map(s=>[s.id,pos(s.id)]).filter(x=>x[1]);if(!ps.length)return "";const xs=ps.map(x=>x[1][0]),zs=ps.map(x=>x[1][1]);const x0=Math.min(...xs)-60,x1=Math.max(...xs)+60,z0=Math.min(...zs)-60,z1=Math.max(...zs)+60;
  const W=300,H=Math.round(300*(z1-z0)/(x1-x0));const X=x=>((x-x0)/(x1-x0)*W).toFixed(1),Z=z=>((z-z0)/(z1-z0)*H).toFixed(1);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-height:300px;background:#1e2a24;border-radius:10px">${ps.map(([id,p])=>{const o=v.sites[id]&&v.sites[id].own;return `<g data-s="${id}" style="cursor:pointer"><circle cx="${X(p[0])}" cy="${Z(p[1])}" r="9" fill="${o?color(o):"#666"}" stroke="#fff" stroke-width="1"/><text x="${X(p[0])}" y="${+Z(p[1])+20}" font-size="8" text-anchor="middle" fill="#eee">${E(nm(id).split(" ")[0])}</text></g>`;}).join("")}</svg>`;}
function fmtLeft(ms){const hh=Math.max(0,Math.floor(ms/3600e3));return hh>=24?L("{s}일","{s} d").replace("{s}",Math.floor(hh/24))+" "+L("{s}시간","{s} h").replace("{s}",hh%24):L("{s}시간","{s} h").replace("{s}",hh);}
function open(){G=window.__g||G;if(!G)return;query(true);const v=view();const c=college();const cn=counts(v);
  G.cardOpen("🏰 "+L("거점 쟁탈전","Campus Siege"),`${v.live?L("함께하기 서버","Live server"):L("연습 리그 (혼자 하기)","Practice league (solo)")}, ${L("라운드 끝까지 {s}","Round ends in {s}").replace("{s}",fmtLeft(v.ends-now()))}`,
   `${mapSVG(v)}<p><b>${L("이번 주 점령 현황","Territory this week")}</b>: ${cn.map(([k,n])=>`<span style="color:${color(k)}">${E(short(k))} ${n}</span>`).join(", ")||"-"}${c?`<br>${L("우리 단과대 거점 {s}곳","Our college holds {s}").replace("{s}",SP.SITES.filter(s=>v.sites[s.id]&&v.sites[s.id].own===c).length)}`:""}</p>
    <div id="sgList">${SP.SITES.map(s=>{const st=v.sites[s.id]||{};const b=v.best[s.id];const left=3-(v.tries[s.id]||0);
      return `<div style="border-left:5px solid ${st.own?color(st.own):"#666"};padding:4px 8px;margin:4px 0;background:#ffffff08;border-radius:6px"><b>${E(nm(s.id))}</b> <small class="note">${E(L(TNAME[s.type][0],TNAME[s.type][1]))}</small><br>
       <small>${L("소유","Held by")}: <b style="color:${st.own?color(st.own):"#aaa"}">${E(short(st.own))}</b>${st.held>1?" ("+L("{s}라운드 연속","Held {s} rounds").replace("{s}",st.held)+")":""}, ${L("최고 기록","Best")}: ${b?`${b.s} ${E(b.n)} (${E(short(b.c))})`:"-"}, ${E(L(PERK[s.perk][0],PERK[s.perk][1]))}</small><br>
       <button type="button" data-a="${s.id}" ${left<=0?"disabled":""}>⚔️ ${L("공략","Attack")} ${left}/3</button> <button type="button" data-p="${s.id}">${L("연습","Practice")}</button> <button type="button" data-n="${s.id}">${L("길 안내","Directions")}</button></div>`;}).join("")}</div>`);
  const cb=$("cbody");cb.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>attack(b.dataset.a));cb.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>practice(b.dataset.p));
  cb.querySelectorAll("[data-n]").forEach(b=>b.onclick=()=>{S.nav=b.dataset.n;save();try{QuestNav.refresh();QuestNav.track("sg:nav");}catch(_){}G.closeCard();});
  cb.querySelectorAll("[data-s]").forEach(g=>g.addEventListener("click",()=>{const el=cb.querySelector(`[data-a="${g.dataset.s}"]`);if(el)el.scrollIntoView({block:"center"});}));
  const last=v.hist[0];if(last)G.act(L("라운드 결과","Round results"),()=>roundCard(last,v));G.act(L("닫기","Close"),()=>G.closeCard(),true);}
function roundCard(hst,v){v=v||view();const c=college();
  G.cardOpen("🏰 "+L("라운드 결과","Round results"),"",`${mapSVG(v)}${(hst.ch||[]).length?hst.ch.map(([id,from,to,by])=>`<div>${E(siteBy(id)?nm(id):id)}: <span style="color:${color(from)}">${E(short(from))}</span> → <b style="color:${color(to)}">${E(short(to))}</b>${by?" ("+E(by)+")":""}</div>`).join(""):`<p>${L("지켜 냄","Defended")}</p>`}
    ${c?`<p>${L("우리 단과대 거점 {s}곳","Our college holds {s}").replace("{s}",SP.SITES.filter(s=>v.sites[s.id]&&v.sites[s.id].own===c).length)}</p>`:""}`);
  G.act("🖼 "+L("그림으로 저장","Save as image"),()=>shareImg(v));G.act(L("닫기","Close"),()=>G.closeCard(),true);}
function shareImg(v){try{const cv=document.createElement("canvas");cv.width=600;cv.height=360;const x=cv.getContext("2d");x.fillStyle="#18221d";x.fillRect(0,0,600,360);
  x.fillStyle="#ffd36b";x.font="bold 22px sans-serif";x.fillText("🏰 "+L("관악 거점 쟁탈전","Gwanak Campus Siege"),20,36);
  const ps=SP.SITES.map(s=>[s.id,pos(s.id)]).filter(q=>q[1]);if(ps.length){const xs=ps.map(q=>q[1][0]),zs=ps.map(q=>q[1][1]);const x0=Math.min(...xs)-50,x1=Math.max(...xs)+50,z0=Math.min(...zs)-50,z1=Math.max(...zs)+50;
    for(const [id,p] of ps){const o=v.sites[id]&&v.sites[id].own;const px=20+(p[0]-x0)/(x1-x0)*340,pz=56+(p[1]-z0)/(z1-z0)*290;x.fillStyle=o?color(o):"#666";x.beginPath();x.arc(px,pz,9,0,7);x.fill();}}
  counts(v).slice(0,8).forEach(([k,n],i)=>{x.fillStyle=color(k);x.fillRect(390,64+i*32,16,16);x.fillStyle="#fff";x.font="16px sans-serif";x.fillText(`${short(k)} ${n}`,414,78+i*32);});
  cv.toBlob(b=>{if(!b)return;const f=new File([b],"gwanak-siege.png",{type:"image/png"});if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(()=>{});return;}
    const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="gwanak-siege.png";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);},"image/png");}catch(e){console.warn("siege share",e);}}
function checkRound(){const v=view();const last=v.hist[0];if(!last||S.seenRd===last.rd)return;const first=S.seenRd<0;S.seenRd=last.rd;save();if(first||navigator.webdriver)return;
  S.news.unshift({at:Date.now(),t:"round",rd:last.rd,ch:last.ch});S.news=S.news.slice(0,30);save();setTimeout(()=>{if($("card")&&$("card").hidden)roundCard(last);},5000);}
function navItems(){if(!S.nav)return [];const p=pos(S.nav);if(!p)return [];return [{id:"sg:nav",title:"🏰 "+nm(S.nav),sub:L("거점 쟁탈전","Campus Siege"),kind:"side",x:p[0],z:p[1],priority:60,r:15,reward:20}];}
function boot(){G=window.__g;R=window.__rpg;if(!G||!G.P||!G.scene||!R||!G.NAMED){setTimeout(boot,800);return;}
  try{window.__net&&__net.on&&__net.on("msg",onMsg);}catch(_){}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("siege",{collect:()=>{const o=JSON.parse(JSON.stringify(S));delete o.srv;return o;},apply:o=>{if(o&&o.v===1){S=Object.assign({},S,o,{srv:S.srv,srvAt:S.srvAt});save();}}});}catch(_){}
  try{QuestNav&&QuestNav.register&&QuestNav.register(navItems,"거점 쟁탈전");}catch(_){}
  const X=window.RPGX;if(X){const bi=X.interact,bh=X.hint;
    X.interact=(...a)=>{const c=$("card");const id=nearSite();if((!c||c.hidden)&&id&&R.started){const v=view();if(v.sites[id]&&v.sites[id].own===college()&&S.sup[id]!==T(()=>G.dayIdx(),0)){supply(id);return true;}}return bi?bi(...a):undefined;};
    X.hint=(hh,...a)=>{const id=nearSite();if(id&&R.started){const v=view();const st=v.sites[id]||{};if(st.own&&st.own===college()&&S.sup[id]!==T(()=>G.dayIdx(),0))return `<kbd>E</kbd> 🏰 ${E(L("거점 보급","Outpost supply"))}: ${E(nm(id))}`;}return bh?bh(hh,...a):undefined;};}
  const reg=()=>{if(!window.CompHub){setTimeout(reg,800);return;}CompHub.add("siege",{icon:"🏰",name:L("거점 쟁탈전","Campus Siege"),open,sub:()=>{const v=view();const c=college();const n=c?SP.SITES.filter(s=>v.sites[s.id]&&v.sites[s.id].own===c).length:0;return `${L("우리 단과대 거점 {s}곳","Our college holds {s}").replace("{s}",n)}, ${L("라운드 끝까지 {s}","Round ends in {s}").replace("{s}",fmtLeft(v.ends-now()))}`;}});};reg();
  setInterval(()=>{if(!T(()=>R.started,false))return;query(false);if(!poles)buildFlags();if(!live()){const r0=S.rd;localState();if(S.rd!==r0)colorFlags();}checkRound();},3000);}
boot();
window.Siege={SITES:SP.SITES,open,buildFlags:()=>{try{buildFlags();}catch(e){console.warn("siege flags",e);return String(e);}return !!poles;},attack,practice,view,supply,pos,onMsg,localState,rival,get S(){return S;},_play:play,_submit:submit,_cur:()=>cur,nm};
})();
