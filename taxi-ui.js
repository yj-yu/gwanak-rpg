// Taxi destination selection, ride HUD and driver dialogue. Loaded on the first taxi interaction.
"use strict";
window.createTaxiView=function({G,T,SV,$,E,L,won,isPres,night,fareOf,plan,go,cancel,fastForward,exitHere,board,toast,plen,V}){
const style=document.createElement("style");style.textContent=`#tx-hud{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(70px + env(safe-area-inset-bottom,0px));z-index:5;display:flex;gap:8px;align-items:center;padding:6px 10px;font-size:13px;box-shadow:0 6px 20px #0007;border:1px solid #f2c23080;max-width:94vw;flex-wrap:wrap;justify-content:center}
#tx-hud b{color:#f2c230}#tx-hud button{font-size:12.5px;padding:4px 9px}
body.smash #tx-hud{display:none!important}body.ui-clean #tx-hud{opacity:.8}`;document.head.appendChild(style);
/* ───────── 기사 한마디 (지어낸 대사) ───────── */
const LINES={hello:["어서 오세요, 관악 택시입니다. 어디로 모실까요?","공대 언덕이요? 걸어가면 땀 좀 나죠. 타세요!","안전벨트 매 주세요. 이 동네 오르막은 제가 잘 압니다.","오늘 셔틀 줄 길던데, 잘 부르셨어요."],
  ride:["이 길로 가면 신호가 없어서 빨라요.","옛날엔 여기가 골프장이었대요. 손님들이 그러더라고요.","중도 앞은 늘 막혀요. 시험 기간엔 더하죠.","고양이 지나가면 잠깐 서요. 여기 고양이들이 터줏대감이라.","비 오는 날엔 다들 택시 찾아요. 오늘은 운이 좋으시네.","라디오 좀 틀까요? 아, 지금 교내 방송 시간이네."],
  night:["이 시간까지 공부하셨어요? 고생 많으셨네요. 심야 할증은 이해해 주세요.","밤엔 관악산 바람이 차요. 창문 닫을게요."],
  pres:["총장님, 의전 차량 대기했습니다. 편히 모시겠습니다.","총장님, 오늘 순시 일정이 많으시네요."],
  bye:["다 왔습니다. 좋은 하루 되세요!","내리실 때 뒤에 자전거 조심하세요.","여기서 몇 걸음만 가시면 돼요.","다음에 또 불러 주세요. 관악 택시!"]};
function say(kind){
  if(T.model==="cybercab"){
    const msg={hello:L("목적지를 확인했습니다. 안전벨트를 매 주세요.","Destination set. Please fasten your seat belt."),ride:L("자율주행 중입니다.","Autonomous driving is active."),bye:L("운행을 마쳤습니다.","The ride has ended.")}[kind];
    toast("🚕 "+msg);return msg;
  }
  const lines=isPres()&&kind==="hello"?LINES.pres:kind==="hello"&&night()?LINES.night:LINES[kind];const t=lines[Math.floor(Math.random()*lines.length)];toast("🚕 기사님: "+t);return t;}

function search(q){q=String(q||"").trim();if(!q)return [];if(window.President&&President.search){try{return President.search(q);}catch(_){}}
  const out=[];for(const b of G.B){if(!b.label)continue;if(b.dong===q||b.label.includes(q)){const n=G.NODES[b.door]||b.c;out.push({label:b.label,x:n[0],z:n[1],b});}if(out.length>10)break;}
  if(!out.length&&window.__net&&__net.place){const r=__net.place(q);if(r)out.push({label:q,x:r[0],z:r[1]});}return out;}
function questDest(){try{const it=window.QuestNav&&QuestNav.current&&QuestNav.current();if(!it)return null;let x=it.x,z=it.z;if((x==null||z==null)&&it.b){const n=G.NODES[it.b.door]||it.b.c;x=n[0];z=n[1];}if(x==null)return null;return {x,z,label:it.title||"퀘스트 목표"};}catch(_){return null;}}
function favs(){const out=[];try{const f=JSON.parse(localStorage.getItem("gwanak.president.v1")||"{}").fav||[];for(const v of f)if(v)out.push(v);}catch(_){}return out;}
function keyPlaces(){const out=[];const door=b=>{const n=G.NODES[b.door];return n?[n[0],n[1]]:b.c;};const add=(l,c)=>{if(c)out.push({label:l,x:c[0],z:c[1]});};
  add("정문",G.GATE);if(G.LIB)add("중앙도서관",door(G.LIB));if(G.SU)add("학생회관",door(G.SU));if(G.ADMIN)add("행정관",door(G.ADMIN));
  for(const re of [/^301/,/^302/,/관악사|기숙사/,/예술|미술관/,/경영/]){const b=G.NAMED.find(b=>re.test(b.label||b.name||""));if(b)add(b.label,door(b));}return out;}
function pickDest(){if(!G)return;const q=questDest(),F=favs(),R=SV.recent||[],K=keyPlaces();const P=G.P;
  const row=(d,i,tag)=>{const pl=plan(T.pickup?T.pickup[0]:P.x,T.pickup?T.pickup[1]:P.z,d.x,d.z);return `<button type="button" data-d="${tag}:${i}" style="display:block;width:100%;text-align:left;margin:2px 0">${E(d.label)} <small class="note">${pl.ok?`${(pl.dist/1000).toFixed(1)}km, ${pl.fare?won(pl.fare):"무료"}, ${Math.ceil(pl.min)}분`:"차도 없음"}</small></button>`;};
  G.cardOpen(isPres()?"👑 의전 차량":"🚕 관악 택시","어디로 모실까요?",`${night()?'<p class="note">🌙 심야 할증 시간(22~04시), 요금 20% 추가</p>':""}${isPres()?'<p class="note">👑 총장님은 무료로 모십니다.</p>':`<p class="note">관악페이 ${won(P.pay)}, 기본 4,800원(1.6km) + 131m마다 100원</p>`}
    <input type="search" id="tx-q" placeholder="건물, 동 번호, 장소 검색" autocomplete="off" style="width:100%;box-sizing:border-box;padding:7px 9px;border-radius:9px;border:1px solid #ffffff40;background:#101921;color:#f3ecd9;font:inherit"><div id="tx-res"></div>
    ${q?`<h4 style="margin:8px 0 2px">🧭 퀘스트 목표</h4>${row(q,0,"q")}`:""}${F.length?`<h4 style="margin:8px 0 2px">⭐ 즐겨찾기</h4>${F.map((d,i)=>row(d,i,"f")).join("")}`:""}${R.length?`<h4 style="margin:8px 0 2px">🕘 최근</h4>${R.map((d,i)=>row(d,i,"r")).join("")}`:""}
    <h4 style="margin:8px 0 2px">📍 주요 장소</h4>${K.map((d,i)=>row(d,i,"k")).join("")}`);
  const pool={q:q?[q]:[],f:F,r:R,k:K};const cb=$("cbody");
  const bind=()=>cb.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{const [t,i]=b.dataset.d.split(":");const d=pool[t][+i];if(d)go(d.x,d.z,d.label);});bind();
  const inp=$("tx-q");["keydown","keyup","keypress"].forEach(t=>inp.addEventListener(t,e=>{e.stopPropagation();if(t==="keydown"&&e.key==="Escape")G.closeCard();if(t==="keydown"&&e.key==="Enter"){const f=$("tx-res").querySelector("button");f&&f.click();}}));
  inp.oninput=()=>{pool.s=search(inp.value);$("tx-res").innerHTML=pool.s.map((d,i)=>row(d,i,"s")).join("")||(inp.value.trim()?'<span class="note">못 찾았어요</span>':"");bind();};
  G.act("🗺️ 지도에서 고르기",()=>{G.closeCard();try{__ui.openMap();toast("지도에서 건물이나 빈 곳을 누르고 '🚕 택시로'");}catch(_){}},true);
  if(T.st==="coming"||T.st==="waiting")G.act("택시 취소",()=>{cancel();G.closeCard();});G.act("닫기",G.closeCard);}
let hudKey="";
function hud(){let el=$("tx-hud");const P=G&&G.P;if(T.st==="idle"||T.st==="leaving"){if(el)el.hidden=true;$("tx-btn")&&$("tx-btn").classList.remove("on");return;}
  if(!el){el=document.createElement("div");el.id="tx-hud";el.className="panel";el.setAttribute("aria-live","polite");document.body.appendChild(el);el.addEventListener("click",e=>{const a=e.target.closest("[data-t]");if(!a)return;const k=a.dataset.t;if(k==="ff")fastForward();else if(k==="exit")exitHere();else if(k==="dest")pickDest();else if(k==="cancel")cancel();else if(k==="board"){if(Math.hypot(T.x-P.x,T.z-P.z)<45){G.P.x=T.x;G.P.z=T.z;board();}else toast("택시가 너무 멀어요. 가까이 가 주세요");}});}
  $("tx-btn")&&$("tx-btn").classList.toggle("on",T.st!=="leaving");
  let h="";const d=T.dest;
  if(T.st==="coming"){const rem=T.path?plen(T.path.slice(T.seg))-T.u:0;h=`<span>🚕 택시 오는 중, ${Math.max(1,Math.round(rem/V))}초</span><span>${d?"→ <b>"+E(d.label)+"</b>":"목적지 미정"}</span><button type="button" data-t="dest">목적지</button><button type="button" data-t="cancel">취소</button>`;}
  else if(T.st==="waiting"){const dd=Math.round(Math.hypot(T.x-P.x,T.z-P.z));h=`<span>🚕 택시가 ${dd}m 앞에서 기다려요</span><span>${d?"→ <b>"+E(d.label)+"</b>":"목적지 미정"}</span><button type="button" data-t="board" class="pri">바로 타기</button><button type="button" data-t="dest">목적지</button><button type="button" data-t="cancel">취소</button>`;}
  else if(T.st==="riding"){let rem=0;if(T.path){for(let i=T.seg;i<T.path.length-1;i++)rem+=Math.hypot(T.path[i+1][0]-T.path[i][0],T.path[i+1][1]-T.path[i][1]);rem-=T.u;}
    h=`<span>${isPres()?"👑 의전 차량":"🚕"} → <b>${E(d?d.label:"")}</b></span><span>남은 ${rem<1000?Math.round(rem)+"m":(rem/1000).toFixed(1)+"km"}</span><span>${isPres()?"무료":won(fareOf(T.rideDist))}${night()?" 🌙":""}</span><button type="button" data-t="ff">⏩ 빨리 감기</button><button type="button" data-t="exit">여기서 내리기</button>`;}
  if(h!==hudKey){hudKey=h;el.innerHTML=h;}el.hidden=false;}
return {pickDest,hud,say};
};
