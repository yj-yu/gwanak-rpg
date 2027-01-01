/* 관악 오픈월드 UI 보강 (ui.js)
   index.html 본체가 만든 window.__g를 기다렸다가 화면 요소를 덧붙인다. 본체 함수는 바꾸지 않는다.
   - 큰 지도(M): 캠퍼스 안내판처럼 동 번호 배지, 검색, 누르면 그 건물까지 걷기
   - 설정(⚙): 음악, 효과음, 환경음 볼륨, 음소거, 조작법, 출처
   - 상태판: 다음 수업 안내 줄, 학점, 인맥, 페이 칩, 지도, 설정 버튼
   - 시간표 색 블록, 알림 종류별 색, 미니맵 눌러 큰 지도
   외부 API: window.__ui = {openMap, closeMap, openSettings, closeSettings} */
(()=>{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0")};
const ICON={map:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M1.5 3.5l4-1.5 5 2 4-1.5v10l-4 1.5-5-2-4 1.5z"/><path d="M5.5 2v10M10.5 4v10"/></svg>',
  gear:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="8" cy="8" r="2.3"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/></svg>',
  snd:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 6h3l4-3v10l-4-3H2z"/><path d="M11.5 5.5a3.5 3.5 0 010 5"/></svg>',
  mute:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 6h3l4-3v10l-4-3H2z"/><path d="M11 6l4 4M15 6l-4 4"/></svg>'};
// 화면 크기 메타 (휴대폰에서 데스크톱 폭으로 그려지는 문제 방지)
if(!document.querySelector('meta[name=viewport]')){const m=document.createElement("meta");m.name="viewport";m.content="width=device-width,initial-scale=1,viewport-fit=cover";document.head.appendChild(m);}

/* 지도 자료는 본체가 이미 읽은 것(__g.D)을 같이 쓴다. 따로 받으면 campus.json(600KB)을 한 번 더 내려받고 파싱한다 */
let D=null;
const wait=setInterval(()=>{if(window.__g&&window.__g.P&&$("hud")){clearInterval(wait);D=window.__g.D||null;if(!D)fetch("campus.json").then(r=>r.json()).then(j=>{D=j;}).catch(()=>{});setup(window.__g);}},200);

const KCOL={lecture:"#d7c39b",lab:"#c3b19b",food:"#e7ae73",library:"#aeb8cc",admin:"#cdc6b4",dorm:"#a9c7b0",art:"#deadbf",club:"#bdd197",other:"#cdc8bd"};
/* 큰 지도 필터(셔틀, 학식, 퀘스트, 친구, 명소, 자전거): 범례 칩을 눌러 켜고 끈다. 저장 gwanak.mapf.v1 */
const MF=(()=>{try{return JSON.parse(localStorage.getItem("gwanak.mapf.v1"))||{};}catch(_){return {};}})();const mf=k=>MF[k]!==false;
const MFL=[["bus","🚌","셔틀","#f0b33a"],["food","🍱","학식","#e7ae73"],["quest","📜","퀘스트","#f0b33a"],["friend","🧑‍🤝‍🧑","친구","#6fd69a"],["tour","★","명소","#e9776b"],["bike","🚲","자전거","#3d7bd6"]];
/* 자전거 거치대 회색, 킥보드 주차구역 파랑, 따릉이 대여소 초록 */
const BKCOL={rack:"#6f7f8a",pm:"#3d7bd6",rental:"#2e9e6b"},BKICO={rack:"🚲",pm:"🛴",rental:"🚲"};
const KNAME={lecture:"강의동",lab:"연구동",food:"식당",library:"도서관",admin:"행정",dorm:"기숙사",art:"예술",club:"학생 공간",other:"기타"};

function setup(g){
  /* ── 상태판 ── */
  const btns=document.querySelector("#hud .btns");
  const mk=(id,html,title,fn)=>{const b=document.createElement("button");b.type="button";b.id=id;b.className="ui-ico";b.innerHTML=html;b.title=title;b.setAttribute("aria-label",title);b.onclick=fn;btns&&btns.appendChild(b);return b;};
  mk("ui-mapBtn",ICON.map+"지도","캠퍼스 지도 (M)",()=>openMap());
  mk("ui-setBtn",ICON.gear+"설정","설정 (소리, 조작법)",()=>openSettings());
  const muteB=mk("ui-muteBtn","","소리 켜기/끄기",()=>{const A=window.__audio;if(!A)return;A.unlock();A.set("mute",!A.S.mute);syncMute();});
  function syncMute(){const A=window.__audio;const m=!A||A.S.mute;muteB.innerHTML=m?ICON.mute:ICON.snd;muteB.classList.toggle("on",false);muteB.title=m?"소리 켜기":"소리 끄기";if(typeof qMute!=="undefined"&&qMute)qMute.innerHTML=m?ICON.mute:ICON.snd;const sm=$("smSound");if(sm&&window.__audio)sm.textContent=m?"소리 끔":"소리 켬";}
  const keys=document.querySelector("#hud .keys");if(keys)keys.hidden=true;
  // 다음 수업 줄: 위치 줄 바로 아래
  const nx=document.createElement("button");nx.type="button";nx.id="ui-next";nx.hidden=true;nx.onclick=()=>{const c=nextClass();if(c&&c.b){openMap();selectB(c.b,true);}else g.showTT&&g.showTT();};
  const whereRow=$("where")&&$("where").parentElement;if(whereRow)whereRow.after(nx);
  // 휴대폰: 상태판을 접어 시계, 체력, 칩, 다음 수업과 빠른 버튼만 보인다. ☰로 펼침
  const hud=$("hud");const quick=document.createElement("div");quick.className="ui-quick ui-keep";
  const qb=(html,label,fn)=>{const b=document.createElement("button");b.type="button";b.className="ui-ico";b.innerHTML=html;b.setAttribute("aria-label",label);b.onclick=fn;quick.appendChild(b);return b;};
  const menuB=qb("☰ 메뉴","메뉴 펼치기",()=>{const o=document.body.classList.toggle("ui-menu");menuB.innerHTML=o?"✕ 접기":"☰ 메뉴";menuB.classList.toggle("on",o);});
  qb(ICON.map+"지도","캠퍼스 지도",()=>openMap()).id="ui-qMap";qb("수첩","학기 수첩",()=>{const t=$("sideToggle");t&&t.click();});
  const qMute=qb("","소리",()=>muteB.click());
  // 휴대폰에서는 ＋/－ 확대 버튼을 빠른 줄로 옮긴다(상태판을 접어도 보이게)
  const zin=$("zin"),zout=$("zout"),zHome=zin&&zin.parentElement,zNext=zout&&zout.nextSibling;const mq=matchMedia("(max-width:760px)");
  const smB=$("smBtn"),smHome=smB&&smB.parentElement,smNext=smB&&smB.nextSibling;
  const placeZoom=()=>{if(!zin||!zout||!zHome)return;if(mq.matches){quick.insertBefore(zout,qMute);quick.insertBefore(zin,zout);if(smB)quick.appendChild(smB);}else{zHome.insertBefore(zin,zNext);zHome.insertBefore(zout,zNext);if(smB&&smHome)smHome.insertBefore(smB,smNext&&smNext.parentElement===smHome?smNext:null);}};
  // 휴대폰: 게임 속도(정지, ◀, ×1, ▶)를 접힌 상태판에서도 보이는 둘째 줄로
  const spIds=["sp0","spDn","spv","spUp"].map(id=>$(id)).filter(Boolean);const spRow=document.createElement("div");spRow.className="ui-keep ui-speed";spRow.setAttribute("aria-label","게임 속도");
  const spHome=spIds[0]&&spIds[0].parentElement,spNext=spIds.length&&spIds[spIds.length-1].nextSibling;
  const placeSpeed=()=>{if(!spIds.length||!spHome)return;if(mq.matches){for(const b of spIds)spRow.appendChild(b);}else{for(const b of spIds)spHome.insertBefore(b,spNext&&spNext.parentElement===spHome?spNext:null);}};
  syncMute();
  if(hud){hud.appendChild(spRow);placeSpeed();mq.addEventListener?mq.addEventListener("change",placeSpeed):mq.addListener(placeSpeed);hud.appendChild(quick);placeZoom();mq.addEventListener?mq.addEventListener("change",placeZoom):mq.addListener(placeZoom);const keep=[$("clock")&&$("clock").parentElement,$("stb")&&$("stb").closest("#hud>div"),document.querySelector("#hud .stats"),nx];keep.forEach(e=>e&&e.classList.add("ui-keep"));}
  // 미니맵 → 큰 지도
  const mini=$("mini");if(mini){mini.removeAttribute("aria-hidden");mini.setAttribute("role","button");mini.setAttribute("aria-label","큰 지도 열기");mini.addEventListener("click",()=>openMap());
    const cap=document.createElement("div");cap.id="ui-minicap";cap.textContent="지도 M";document.body.appendChild(cap);}
  // 소리 끄기 버튼(부수기 모드)이 설정과 같은 값을 쓰도록
  const sm=$("smSound");if(sm)sm.addEventListener("click",()=>{const A=window.__audio;if(A){A.set("mute",sm.textContent==="소리 끔");syncMute();}});

  /* ── 알림 색 ── */
  const T=$("toasts");if(T)new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(!n.classList)continue;const s=n.textContent||"";
    n.classList.add(/업적 배지/.test(s)?"t-badge":/결석|막혀|붕괴/.test(s)?"t-bad":/완료|출석|도감|특식/.test(s)?"t-good":/^퀘스트:|정류장|내려요/.test(s)?"t-info":"t-x");}}).observe(T,{childList:true});

  /* ── 시간표 색 ── */
  const CB=$("cbody");if(CB)new MutationObserver(()=>colorTT()).observe(CB,{childList:true});
  function colorTT(){const t=CB.querySelector("table.tt");if(!t||t.dataset.ui)return;t.dataset.ui=1;const names=[];
    t.querySelectorAll("td").forEach(td=>{const b=td.querySelector("b");if(!b)return;const n=b.textContent.trim();let i=names.indexOf(n);if(i<0){names.push(n);i=names.length-1;}td.classList.add("ui-c");td.style.setProperty("--h",(i*67+25)%360);});
    const w=g.wday?g.wday():-1;const ths=[...t.querySelectorAll("thead th, tr:first-child th")];const DN=["월","화","수","목","금","토","일"];ths.forEach(th=>{if(th.textContent.trim()===DN[w])th.classList.add("ui-today");});}

  /* ── 키 ── */
  addEventListener("keydown",e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();
    if(k==="m"&&!(g.SM&&g.SM.on)){mapOpen?closeMap():openMap();}
    else if(e.key==="Escape"){if(mapOpen)closeMap();if(setOpen)closeSettings();}
    else if(k==="t"&&!mapOpen&&!setOpen&&g.showTT){if($("card").hidden)g.showTT();}});

  /* ── 다음 수업 ── */
  function nextClass(){const P=g.P;if(!P.classes)return null;let best=null;for(const c of P.classes){if(c.st!=="todo")continue;if(!best||c.h<best.h)best=c;}return best;}
  let lastNotice="";
  setInterval(()=>{
    const c=nextClass(),P=g.P;
    if(!c){if(!nx.hidden)nx.hidden=true;return;}
    const start=c.h*60,mins=Math.round(start-g.t%1440);
    let dist="";
    if(c.b?.c){
      const d=Math.hypot(c.b.c[0]-P.x,c.b.c[1]-P.z);
      dist=`, ${d<1000?Math.round(d/10)*10+"m":(d/1000).toFixed(1)+"km"}`;
    }
    if(nx.hidden)nx.hidden=false;
    const html=`<span><b>다음 수업 ${fmt(start)}</b> ${esc(c.name)}<br><span style="color:var(--muted)">${esc(c.room||c.b?.label||"")}${dist}</span></span><span class="eta">${mins>0?mins+"분 후":"지금"}</span>`;
    if(html===lastNotice)return;
    lastNotice=html;nx.classList.toggle("late",mins<10);nx.innerHTML=html;
  },700);

  /* ── 큰 지도 ── */
  let mapOpen=false,view=null,sel=null,previewLine=null,mapEl=null,mc=null,redraw=0,resetMapTouch;
  function buildMap(){mapEl=document.createElement("div");mapEl.id="ui-map";mapEl.className="ui-ov";mapEl.hidden=true;mapEl.setAttribute("role","dialog");mapEl.setAttribute("aria-label","캠퍼스 지도");
    mapEl.innerHTML=`<div class="ui-sheet"><div class="ui-head"><h2>캠퍼스 안내도</h2><input id="ui-search" type="search" placeholder="동 번호나 이름 (예: 301, 중앙도서관, 학생회관)" autocomplete="off" aria-label="건물 찾기"><span class="sp"></span><button type="button" class="ui-x" id="ui-mapX" aria-label="지도 닫기">✕</button></div>
    <div class="ui-mapwrap"><canvas id="ui-mapc"></canvas><div id="ui-mapev" aria-label="지금 열린 공동 이벤트"></div><div id="ui-results" hidden></div>
    <div class="ui-zoom"><button type="button" id="ui-zi" aria-label="확대">＋</button><button type="button" id="ui-zo" aria-label="축소">－</button><button type="button" id="ui-me" aria-label="내 위치" style="font-size:13px">나</button></div>
    <div class="ui-legend"><span class="ui-mf" role="group" aria-label="지도 필터">${MFL.map(f=>`<button type="button" data-mf="${f[0]}" class="${mf(f[0])?"on":""}" aria-pressed="${mf(f[0])}" style="--mc:${f[3]}">${f[1]} ${f[0]==="bike"?I18N.L("자전거","Bikes"):f[2]}</button>`).join("")}</span><span class="ui-lg2">${["lecture","lab","library","food","dorm"].map(k=>`<span><i style="background:${KCOL[k]}"></i>${KNAME[k]}</span>`).join("")}<span><i style="background:#e9776b;border-radius:50%"></i>나</span><span>📍 웨이포인트, ⚔️ 보스, ⚡ 번개</span><span>${I18N.L("🚲 자전거 거치대, 🛴 킥보드 주차구역","🚲 Bike rack, 🛴 Scooter parking")}</span></span></div>
    <div id="ui-pick" hidden></div></div></div>`;
    document.body.appendChild(mapEl);mc=$("ui-mapc");
    mapEl.addEventListener("click",e=>{if(e.target===mapEl)closeMap();});
    mapEl.querySelectorAll("[data-mf]").forEach(b=>b.onclick=e=>{e.stopPropagation();const k=b.dataset.mf;MF[k]=!mf(k);try{localStorage.setItem("gwanak.mapf.v1",JSON.stringify(MF));}catch(_){}b.classList.toggle("on",mf(k));b.setAttribute("aria-pressed",String(mf(k)));draw();});
    $("ui-mapX").onclick=closeMap;$("ui-zi").onclick=()=>zoomAt(1.4);$("ui-zo").onclick=()=>zoomAt(1/1.4);$("ui-me").onclick=()=>{view.cx=g.P.x;view.cz=g.P.z;draw();};
    const S=$("ui-search");S.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape"){if(S.value){S.value="";search("");}else closeMap();}if(e.key==="Enter"){const f=$("ui-results").querySelector("button");f&&f.click();}});S.addEventListener("keyup",e=>e.stopPropagation());S.addEventListener("input",()=>search(S.value));
    // 끌어서 이동, 휠, 두 손가락 확대, 눌러서 선택
    const pts=new Map();let pan=null,pin=null;
    resetMapTouch=()=>{pts.clear();pan=pin=null;};
    mc.addEventListener("pointerdown",e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);try{mc.setPointerCapture(e.pointerId);}catch(_){}if(pts.size===1)pan={x:e.clientX,y:e.clientY,m:0};else if(pts.size===2){const [a,b]=[...pts.values()];pin={d:Math.hypot(a[0]-b[0],a[1]-b[1]),s:view.s};pan&&(pan.m=99);}});
    mc.addEventListener("pointermove",e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
      if(pin&&pts.size>=2){const [a,b]=[...pts.values()];view.s=clamp(pin.s*Math.hypot(a[0]-b[0],a[1]-b[1])/pin.d,0.12,6);draw();return;}
      if(pan){const dx=e.clientX-pan.x,dy=e.clientY-pan.y;pan.m+=Math.abs(dx)+Math.abs(dy);pan.x=e.clientX;pan.y=e.clientY;view.cx-=dx/view.s;view.cz-=dy/view.s;draw();}});
    const up=e=>{if(!pts.has(e.pointerId))return;if(pan&&pan.m<8&&pts.size===1){const r=mc.getBoundingClientRect();const x=(e.clientX-r.left-r.width/2)/view.s+view.cx,z=(e.clientY-r.top-r.height/2)/view.s+view.cz;const ev=evHit(e.clientX-r.left,e.clientY-r.top);if(ev){selectEv(ev,false);}else{
        const b=g.buildingAt?g.buildingAt(x,z,2):null;
        if(b)selectB(b,false);else{sel=null;selEv=null;$("ui-pick").hidden=true;draw();}
        window.Move?.mapPick?.(x,z);
      }}
      pts.delete(e.pointerId);if(pts.size<2)pin=null;if(!pts.size)pan=null;};
    const cancel=e=>{if(pts.delete(e.pointerId))pan=pin=null;};
    mc.addEventListener("pointerup",up);mc.addEventListener("pointercancel",cancel);mc.addEventListener("lostpointercapture",cancel);
    mc.addEventListener("wheel",e=>{e.preventDefault();const r=mc.getBoundingClientRect();zoomAt(e.deltaY<0?1.2:1/1.2,e.clientX-r.left,e.clientY-r.top);},{passive:false});
    new ResizeObserver(()=>{if(mapOpen)draw();}).observe(mc);
  }
  function zoomAt(f,px,py){const r=mc.getBoundingClientRect();if(px===undefined){px=r.width/2;py=r.height/2;}const wx=(px-r.width/2)/view.s+view.cx,wz=(py-r.height/2)/view.s+view.cz;view.s=clamp(view.s*f,0.12,6);view.cx=wx-(px-r.width/2)/view.s;view.cz=wz-(py-r.height/2)/view.s;draw();}
  function search(q){const R=$("ui-results");q=q.trim();if(!q){R.hidden=true;R.replaceChildren();return;}const ql=q.toLowerCase();
    const hits=g.B.filter(b=>b.label&&(b.dong===q||(b.al||[]).includes(q)||b.label.toLowerCase().includes(ql)||(b.en||"").toLowerCase().includes(ql))).sort((a,b)=>(a.dong===q?-1:0)-(b.dong===q?-1:0)||a.label.length-b.label.length).slice(0,12);
    R.hidden=false;R.innerHTML=hits.length?hits.map((b,i)=>`<button type="button" data-i="${g.B.indexOf(b)}">${b.dong?`<span class="ui-no">${esc(b.dong)}</span>`:""}<span>${esc(b.label.replace(/^\S+동 /,""))}<br><span class="note">${esc(g.buildingUse(b))}</span></span></button>`).join(""):`<div class="note" style="padding:8px">‘${esc(q)}’에 맞는 건물이 없어요. 동 번호(예: 83)나 이름 일부로 찾아 보세요.</div>`;
    R.querySelectorAll("button").forEach(bt=>bt.onclick=()=>{R.hidden=true;selectB(g.B[+bt.dataset.i],true);});}
  const routeButtonLabel=()=>window.Vehicles?.riding()?I18N.L("차량 길안내","Driving directions"):"여기로 걷기";
  function mapWalkInfo(b){
    const P=g.P;
    const riding=P.riding||P.inside||window.Vehicles?.riding()||window.Taxi?.riding()||window.AirRides?.riding();
    // A large building may have a nearby door well before its centre.
    // Use one preview for both distances. Never plan during map redraws.
    const plan=riding?null:g.mapWalkPlan(b);
    const [x,z]=plan?.point||b.c,direct=Math.hypot(x-P.x,z-P.z);
    if(!plan)return {direct,label:""};
    const d=plan.length,minutes=Math.round(d/80*g.clockRate);
    const label=minutes>0?`<small>${Math.round(d)}m, 약 ${minutes}분</small>`:`<small>${Math.round(d)}m</small>`;
    return {direct,label,line:[[P.x,P.z],...plan.path]};
  }
  function selectB(b,center){sel=b;selEv=null;if(center){view.cx=b.c[0];view.cz=b.c[1];view.s=Math.max(view.s,1.1);}
    const P=g.P,walk=mapWalkInfo(b);
    previewLine=walk.line;
    const lect=(g.LECT_AT&&g.LECT_AT.get&&g.LECT_AT.get(b))||null;const cls=(P.classes||[]).filter(c=>c.b===b&&c.st==="todo");
    const pk=$("ui-pick");pk.hidden=false;
    pk.innerHTML=`<h3>${b.dong?`<span class="ui-no">${esc(b.dong)}</span>`:""}${esc((b.label||"이름 없는 건물").replace(/^\S+동 /,""))}</h3><div class="note"><span>${esc(g.buildingUse(b))}</span>${b.fl?`, <span>지상 ${b.fl}층</span>`:""}, <span>직선 ${Math.round(walk.direct)}m</span></div>${cls.length?`<div style="margin-top:4px;color:var(--amber)">오늘 여기서 수업: ${cls.map(c=>fmt(c.h*60)+" "+esc(c.name)).join(", ")}</div>`:""}
    <div class="acts"><button type="button" class="pri" id="ui-go"><span>${routeButtonLabel()}</span>${walk.label}</button><button type="button" id="ui-close2">지도 닫기</button></div>`;
    $("ui-go").onclick=()=>{goTo(b);};$("ui-close2").onclick=closeMap;draw();}
  function goTo(b){const P=g.P;if(P.riding||P.inside){window.toastUI&&toastUI("셔틀이나 건물 안에서는 바로 걸을 수 없어요");}
    if(P.inside&&g.exitBuilding)g.exitBuilding();
    // Taxi and driving directions intercept the original road point.
    const target=g.NODES[b.door]||b.c;
    if(g.walkTo)g.walkTo(target[0],target[1],b,"map");
    closeMap();}
  function openMap(){if(!mapEl)buildMap();if(setOpen)closeSettings();mapOpen=true;mapEl.hidden=false;const P=g.P;view=view||{s:innerWidth<760?0.55:0.8};view.cx=P.x;view.cz=P.z;
    const sq=$("ui-search");sq.value="";$("ui-results").hidden=true;if(selEv&&evList().some(e=>e.k===selEv))selectEv(selEv,false);else if(sel)selectB(sel,false);evStrip();draw();clearInterval(redraw);redraw=setInterval(()=>{evStrip();draw();},400);if(innerWidth>760)setTimeout(()=>$("ui-search").focus(),30);window.__audio&&__audio.play("open");}
  function closeMap(){if(!mapOpen)return;mapOpen=false;previewLine=null;mapEl.hidden=true;clearInterval(redraw);
    resetMapTouch();search("");
    // draw() restores the pixels from CSS size, keeping the navigation hooks.
    if(window.__lean)mc.width=mc.height=0;
    window.__audio&&__audio.play("close");}
  // Geometry in the same CSS pixels as the map canvas, including user zoom.
  function mapScaleBar(r,s,pick,zoom){
    let right=r.right-16,y=r.bottom-14;
    if(pick&&pick.right>r.left+r.width*.55)y=Math.min(y,pick.top-10);
    if(zoom.bottom>y-24)right=Math.min(right,zoom.left-8);
    const free=right-(pick&&pick.top<y?pick.right:r.left);
    const room=Math.min(160,r.width*.38,free-10);
    const metres=[1000,500,200,100,50,20,10,5,2,1].find(m=>m*s<=room);
    if(!metres||free<50||y<r.top+24)return null;
    return {metres,width:metres*s,x:right-r.left-metres*s,y:y-r.top};
  }
  function draw(){if(!mapOpen||!mc)return;const r=mc.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);const W=Math.round(r.width*dpr),H=Math.round(r.height*dpr);if(!W||!H)return;if(mc.width!==W||mc.height!==H){mc.width=W;mc.height=H;}
    const c=mc.getContext("2d");c.setTransform(dpr,0,0,dpr,0,0);const w=r.width,h=r.height,s=view.s;const X=x=>(x-view.cx)*s+w/2,Z=z=>(z-view.cz)*s+h/2;
    c.fillStyle="#e3e7da";c.fillRect(0,0,w,h);
    const path=pts=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(X(p[0]),Z(p[1])):c.moveTo(X(p[0]),Z(p[1])));};
    const vis=pts=>{let a=1e9,b=-1e9,cc=1e9,d=-1e9;for(const p of pts){const x=X(p[0]),z=Z(p[1]);if(x<a)a=x;if(x>b)b=x;if(z<cc)cc=z;if(z>d)d=z;}return b>-20&&a<w+20&&d>-20&&cc<h+20;};
    if(D){// 녹지, 물
      const AC={wood:"#bccca6",forest:"#bccca6",scrub:"#c6d3ad",park:"#c9dbb0",grass:"#cfe0b6",garden:"#cfe0b6",pitch:"#b6d29f",water:"#a9cde0",parking:"#d6d3cc",stadium:"#d8ccb0"};
      for(const a of D.a){const col=AC[a.t];if(!col||!vis(a.p))continue;c.fillStyle=col;path(a.p);c.closePath();c.fill();}
      if(D.campus&&D.campus[0]){c.strokeStyle="#8aa07a";c.setLineDash([6,4]);c.lineWidth=1.5;path(D.campus[0]);c.closePath();c.stroke();c.setLineDash([]);}
      // 길: 바깥선 → 안쪽
      const RW={trunk:12,primary:11,secondary:10,tertiary:9,residential:7,service:5,pedestrian:5,footway:2.6,path:2.2,steps:3,unclassified:6,living_street:6,track:3};
      for(const pass of [0,1])for(const rd of D.r){if(rd.tu)continue;const wd=(RW[rd.t]||3)*s;if(wd<0.6&&pass===0)continue;if(!vis(rd.p))continue;
        c.strokeStyle=pass?(/foot|path|steps|track/.test(rd.t)?"#f6f3ea":"#ffffff"):"#c9c3b5";c.lineWidth=Math.max(pass?0.8:1.6,wd+(pass?0:2));c.lineCap="round";c.lineJoin="round";path(rd.p);c.stroke();}}
    // 건물
    for(const b of g.B){if(!vis(b.p))continue;c.fillStyle=b.collapsed?"#b9a89a":(KCOL[b.k]||KCOL.other);path(b.p);c.closePath();c.fill();c.strokeStyle=b===sel?"#f0b33a":"#8f8676";c.lineWidth=b===sel?3:0.8;c.stroke();}
    // Trace the walk measured when opening the card.
    // Draw beneath labels. The red active walk keeps its own line.
    if(sel&&previewLine?.length>1&&!g.P.mt){
      const start=previewLine[0],end=previewLine[previewLine.length-1];
      if(Math.hypot(start[0]-g.P.x,start[1]-g.P.z)<1){
        c.save();c.lineJoin=c.lineCap="round";path(previewLine);
        c.strokeStyle="#fff";c.lineWidth=5.2;c.stroke();
        c.strokeStyle="#087776";c.lineWidth=2.7;c.stroke();
        c.fillStyle="#087776";c.strokeStyle="#fff";c.lineWidth=2;
        c.beginPath();c.arc(X(end[0]),Z(end[1]),4.6,0,7);c.fill();c.stroke();c.restore();
      }
    }
    // 수업 건물 강조
    const nc=nextClass();if(nc&&nc.b){const t=(performance.now()/600)%1;c.strokeStyle=`rgba(240,179,58,${1-t})`;c.lineWidth=3;c.beginPath();c.arc(X(nc.b.c[0]),Z(nc.b.c[1]),14+t*18,0,7);c.stroke();}
    // 동 번호 배지 (확대에 따라 이름도)
    c.textAlign="center";c.textBaseline="middle";const used=[];
    const free=(x,y,rw,rh)=>{for(const u of used)if(Math.abs(u[0]-x)<(u[2]+rw)/2&&Math.abs(u[1]-y)<(u[3]+rh)/2)return false;used.push([x,y,rw,rh]);return true;};
    const order=[...g.B].filter(b=>b.dong||b.label).sort((a,b)=>(b===sel)-(a===sel)||((b.k!=="other")-(a.k!=="other"))||(b.H||0)-(a.H||0));
    for(const b of order){const x=X(b.c[0]),y=Z(b.c[1]);if(x<-30||x>w+30||y<-20||y>h+20)continue;
      const name=(b.label||"").replace(/^\S+동 /,"").replace(/\s*\(.*\)$/,"");const showName=s>1.1&&name&&name!==b.dong;
      c.font="600 12px 'Do Hyeon','IBM Plex Sans KR',sans-serif";const nw=b.dong?Math.max(22,c.measureText(b.dong).width+10):0;c.font="500 11px 'IBM Plex Sans KR',sans-serif";const tw=showName?c.measureText(name).width:0;
      const totalW=nw+(showName?tw+6:0),hh=20;if(!b.dong&&!showName)continue;if(!free(x,y,totalW,hh)&&b!==sel)continue;
      let x0=x-totalW/2;if(b.dong){c.fillStyle=b===sel?"#f0b33a":"#1b2733";c.strokeStyle="#fff";c.lineWidth=1.5;const rr=9;c.beginPath();c.roundRect?c.roundRect(x0,y-rr,nw,rr*2,rr):c.rect(x0,y-rr,nw,rr*2);c.fill();c.stroke();
        c.fillStyle=b===sel?"#1b2733":"#fff";c.font="600 12px 'Do Hyeon','IBM Plex Sans KR',sans-serif";c.fillText(b.dong,x0+nw/2,y+0.5);x0+=nw+6;}
      if(showName){c.font="500 11px 'IBM Plex Sans KR',sans-serif";c.textAlign="left";c.lineWidth=3;c.strokeStyle="#ffffffd8";c.strokeText(name,x0,y);c.fillStyle="#1b2733";c.fillText(name,x0,y);c.textAlign="center";}}
    // 여행 명소: 도장 받은 곳은 채운 원, 아직이면 빈 원
    const T=window.Tour;if(mf("tour")&&T&&T.LM&&T.POS){for(const L of T.LM){const q=T.POS[L.id];if(!q||!q.c)continue;const got=T.S&&T.S.stamps&&T.S.stamps[L.id];const x=X(q.c[0]),y=Z(q.c[1]);if(x<-20||x>w+20||y<-20||y>h+20)continue;
      c.beginPath();c.arc(x,y,7,0,7);c.fillStyle=got?"#e9776b":"#ffffffcc";c.fill();c.lineWidth=2;c.strokeStyle="#e9776b";c.stroke();c.fillStyle=got?"#fff":"#e9776b";c.font="700 9px 'IBM Plex Sans KR',sans-serif";c.fillText(got?"✓":"★",x,y+0.5);
      if(s>0.9&&L.name){c.font="600 11px 'IBM Plex Sans KR',sans-serif";c.textAlign="left";c.lineWidth=3;c.strokeStyle="#fff";c.strokeText(L.name,x+10,y-8);c.fillStyle="#a8473d";c.fillText(L.name,x+10,y-8);c.textAlign="center";}}}
    // 함께하기: 다른 플레이어
    if(mf("friend")&&window.__net&&__net.players){let L=[];try{L=__net.players()||[];}catch(_){}for(const o of L){if(o.online===false||o.sameCh===false||o.x==null)continue;const x=X(o.x),y=Z(o.z);if(x<-20||x>w+20||y<-20||y>h+20)continue;
      c.fillStyle="#6fd69a";c.strokeStyle="#1b2733";c.lineWidth=2;c.beginPath();c.arc(x,y,5.5,0,7);c.fill();c.stroke();if(s>0.6&&o.name){c.font="600 11px 'IBM Plex Sans KR',sans-serif";c.textAlign="left";c.lineWidth=3;c.strokeStyle="#fff";c.strokeText(o.name,x+8,y);c.fillStyle="#1d6b44";c.fillText(o.name,x+8,y);c.textAlign="center";}}}
    // 공동 이벤트: 공동 보스(⚔️)와 번개 모임(⚡). 화면 밖이면 가장자리에 방향 표시
    const calm=document.body.classList.contains("ui-calm");evPix=[];
    for(const ev of evList()){let x=X(ev.x),y=Z(ev.z);const off=x<14||x>w-14||y<14||y>h-14;
      if(off){const ang=Math.atan2(y-h/2,x-w/2);const k=Math.min((w/2-22)/Math.abs(Math.cos(ang)||1e-6),(h/2-22)/Math.abs(Math.sin(ang)||1e-6));x=w/2+Math.cos(ang)*k;y=h/2+Math.sin(ang)*k;
        c.save();c.translate(x,y);c.rotate(ang);c.fillStyle=ev.col;c.beginPath();c.moveTo(20,0);c.lineTo(10,-7);c.lineTo(10,7);c.closePath();c.fill();c.restore();}
      else{const t=calm?0.35:(performance.now()/900+(ev.k==="boss"?0:0.5))%1;c.strokeStyle=ev.col;c.globalAlpha=1-t;c.lineWidth=3;c.beginPath();c.arc(x,y,16+t*26,0,7);c.stroke();c.globalAlpha=1;c.fillStyle=ev.col+"33";c.beginPath();c.arc(x,y,40*Math.min(1.6,Math.max(0.5,s)),0,7);c.fill();}
      c.fillStyle="#1b2733";c.strokeStyle=ev.col;c.lineWidth=3;c.beginPath();c.arc(x,y,13,0,7);c.fill();c.stroke();
      c.font="15px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(ev.icon,x,y+1);
      const lab=(ev.k==="boss"?ev.name:"번개 모임")+", "+leftTxt(ev.until);c.font="600 12px 'IBM Plex Sans KR',sans-serif";c.textAlign=off&&x>w/2?"right":"left";const lx=off&&x>w/2?x-18:x+18;
      c.lineWidth=3.5;c.strokeStyle="#fff";c.strokeText(lab,lx,y-1);c.fillStyle=ev.k==="boss"?"#9e2a24":"#7a5400";c.fillText(lab,lx,y-1);c.textAlign="center";evPix.push([x,y,ev.k]);
      if(ev.k===selEv){c.strokeStyle="#f0b33a";c.lineWidth=2.5;c.setLineDash([3,3]);c.beginPath();c.arc(x,y,19,0,7);c.stroke();c.setLineDash([]);}}
    // 셔틀 정류장과 버스
    if(mf("bus"))for(const st of g.STOPS||[]){const x=X(st.c[0]),y=Z(st.c[1]);c.fillStyle="#f0b33a";c.strokeStyle="#1b2733";c.lineWidth=2;c.beginPath();c.arc(x,y,6,0,7);c.fill();c.stroke();if(s>0.4){c.font="600 11px 'IBM Plex Sans KR',sans-serif";c.textAlign="left";c.lineWidth=3;c.strokeStyle="#fff";c.strokeText(st.name,x+9,y);c.fillStyle="#7a5400";c.fillText(st.name,x+9,y);c.textAlign="center";}}
    if(mf("bus"))for(const bu of g.buses||[]){const x=X(bu.x),y=Z(bu.z);c.fillStyle="#2e8b57";c.strokeStyle="#fff";c.lineWidth=1.5;c.beginPath();c.roundRect?c.roundRect(x-6,y-6,12,12,3):c.rect(x-6,y-6,12,12);c.fill();c.stroke();}
    // 고양이와 퀘스트
    if(mf("food"))for(const b of g.B){if(b.k!=="food"||!b.c)continue;const x=X(b.c[0]),y=Z(b.c[1]);if(x<-20||x>w+20||y<-20||y>h+20)continue;c.fillStyle="#fff7ea";c.strokeStyle="#c97a2b";c.lineWidth=2;c.beginPath();c.arc(x,y,9,0,7);c.fill();c.stroke();c.font="11px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText("🍱",x,y+0.5);}
    if(mf("quest"))for(const q of g.P.quests||[])if(!q.done){let x,z;if(q.type==="cat"){const ct=(g.CATS||[]).find(k=>k.name===q.target);if(!ct)continue;x=ct.x;z=ct.z;}else if(q.target&&q.target.c){x=q.target.c[0];z=q.target.c[1];}else continue;
      c.fillStyle="#f0b33a";c.strokeStyle="#1b2733";c.lineWidth=1.5;c.beginPath();const px=X(x),py=Z(z);c.moveTo(px,py-12);c.lineTo(px+6,py);c.lineTo(px-6,py);c.closePath();c.fill();c.stroke();}
    // 자전거 거치대와 공유 탈것 주차구역 (bike-rack.js 가 읽은 shared-parking.json)
    if(mf("bike")&&window.BikeRack&&BikeRack.ready){const big=s>0.8,en=!!(window.I18N&&I18N.lang==="en");
      // Mark the visible bay. The original coordinates still define returns.
      for(const sp of BikeRack.spots()){const x=X(sp._c?.[0]??sp.x),y=Z(sp._c?.[1]??sp.z);if(x<-20||x>w+20||y<-20||y>h+20)continue;
        const col=BKCOL[sp.k]||BKCOL.rack;
        c.fillStyle="#fff";c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.arc(x,y,big?8:4.5,0,7);c.fill();c.stroke();
        if(big){c.font="10px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillStyle="#1b2733";c.fillText(BKICO[sp.k]||"🚲",x,y+0.5);}
        // 이름이 길고 서로 겹치므로 아주 가까이 보았을 때만, 뻔한 꼬리말은 떼고
        if(s<=2.2)continue;
        const nm=((en&&sp.en)||sp.n||"").replace(/\s*(자전거 거치대|주차구역|거치대)$/,"").replace(/\s*(Bicycle Rack|Bike Rack)$/i,"").trim();
        if(nm){c.font="500 10px 'IBM Plex Sans KR',sans-serif";c.textAlign="left";c.lineWidth=3;c.strokeStyle="#fff";c.strokeText(nm,x+10,y+10);c.fillStyle=col;c.fillText(nm,x+10,y+10);c.textAlign="center";}}}
    // 걷는 길
    const P=g.P;if(P.mt){c.strokeStyle="#e9776b";c.setLineDash([4,4]);c.lineWidth=2.5;c.beginPath();c.moveTo(X(P.x),Z(P.z));c.lineTo(X(P.mt[0]),Z(P.mt[1]));for(const q of P.route||[])c.lineTo(X(q[0]),Z(q[1]));c.stroke();c.setLineDash([]);}
    // 나
    const mx=X(P.x),my=Z(P.z);c.fillStyle="#e9776b33";c.beginPath();c.arc(mx,my,16,0,7);c.fill();c.save();c.translate(mx,my);c.rotate(-(P.yaw||0)+Math.PI);c.fillStyle="#e9776b";c.strokeStyle="#fff";c.lineWidth=2;c.beginPath();c.moveTo(0,-10);c.lineTo(7,7);c.lineTo(0,3);c.lineTo(-7,7);c.closePath();c.fill();c.stroke();c.restore();
    // 축척 막대
    const panel=$("ui-pick"),bar=mapScaleBar(r,s,panel.hidden?null:panel.getBoundingClientRect(),$("ui-me").getBoundingClientRect());
    if(bar){
      const {x,y,width,metres}=bar;
      c.save();c.font="600 11px 'IBM Plex Sans KR',sans-serif";c.textAlign="right";c.textBaseline="bottom";
      c.strokeStyle="#fff";c.lineWidth=3;c.lineJoin="round";c.strokeText(metres+"m",x+width,y-4);
      c.fillStyle="#fff";c.fillRect(x-1,y-1,width+2,5);
      c.fillStyle="#1b2733";c.fillRect(x,y,width,3);c.fillText(metres+"m",x+width,y-4);c.restore();
    }
  }

  /* ── 공동 이벤트(__net.boss / __net.meetup) ── */
  let selEv=null,evPix=[],evKey="";
  const leftTxt=u=>{if(!u)return "";const s2=Math.max(0,Math.round((u-Date.now())/1000));return s2>=60?Math.floor(s2/60)+"분 "+String(s2%60).padStart(2,"0")+"초":s2+"초";};
  function evList(){const N=window.__net,out=[];if(!N||!N.place)return out;let B=null,M=null;try{B=N.boss;M=N.meetup;}catch(_){}
    try{if(B&&B.hp>0&&B.spot){const p=N.place(B.spot);if(p)out.push({k:"boss",icon:"⚔️",col:"#e5534b",name:B.name||"공동 보스",spot:B.spot,x:p[0],z:p[1],until:B.until,hp:B.hp,max:B.max||B.hp});}}catch(_){}
    try{if(M&&!M.done&&M.spot){const p=N.place(M.spot);if(p)out.push({k:"meet",icon:"⚡",col:"#f0b33a",name:"번개 모임",spot:M.spot,x:p[0],z:p[1],until:M.until});}}catch(_){}
    return out;}
  function evHit(px,py){let best=null,bd=22;for(const q of evPix){const d=Math.hypot(q[0]-px,q[1]-py);if(d<bd){bd=d;best=q[2];}}return best;}
  const distTxt=d=>d<1000?Math.round(d/10)*10+"m":(d/1000).toFixed(1)+"km";
  function evStrip(){const el=$("ui-mapev");if(!el)return;const L=evList();const key=L.map(e=>e.k+e.spot+e.name).join("|");
    if(key!==evKey){evKey=key;el.innerHTML=L.map(e=>`<button type="button" class="${e.k}" data-k="${e.k}"><span class="ic">${e.icon}</span><span><b>${esc(e.k==="boss"?e.name:"번개 모임")}</b><br><span class="note">${esc(e.spot)}, <span class="d"></span></span></span><span class="left"></span></button>`).join("");
      el.querySelectorAll("button").forEach(b=>b.onclick=()=>selectEv(b.dataset.k,true));
      if(selEv&&!L.some(e=>e.k===selEv)){selEv=null;$("ui-pick").hidden=true;}}
    const P=g.P;for(const e of L){const b=el.querySelector(`[data-k="${e.k}"]`);if(!b)continue;b.querySelector(".left").textContent=leftTxt(e.until);b.querySelector(".d").textContent=distTxt(Math.hypot(e.x-P.x,e.z-P.z));}
    if(selEv){const e=L.find(q=>q.k===selEv);const pk=$("ui-pick");const lt=pk&&pk.querySelector(".ui-left");if(e&&lt){lt.textContent=leftTxt(e.until);const hp=pk.querySelector(".hp i");if(hp&&e.max)hp.style.width=Math.round(100*e.hp/e.max)+"%";const hv=pk.querySelector(".ui-hpv");if(hv)hv.textContent=`${e.hp}/${e.max}`;}}}
  function selectEv(k,center){const e=evList().find(q=>q.k===k);if(!e)return;selEv=k;sel=null;if(center){view.cx=e.x;view.cz=e.z;view.s=Math.max(view.s,0.9);}
    const P=g.P,d=Math.hypot(e.x-P.x,e.z-P.z),near=d<(k==="boss"?45:40);
    const pk=$("ui-pick");pk.hidden=false;
    pk.innerHTML=`<h3><span style="font-size:20px">${e.icon}</span>${esc(e.k==="boss"?e.name:"번개 모임")}</h3>
      <div class="note">${esc(e.spot)}, 여기서 ${distTxt(d)}${near?", <b style=\"color:var(--teal)\">도착!</b>":`, 걸어서 약 ${Math.max(1,Math.round(d/80))}분`}, 남은 시간 <b class="ui-left" style="color:var(--amber)">${leftTxt(e.until)}</b></div>
      ${e.k==="boss"?`<div class="hp"><i style="width:${Math.round(100*e.hp/(e.max||1))}%"></i></div><div class="note">체력 <span class="ui-hpv">${e.hp}/${e.max}</span>, 가까이(45m) 가서 <kbd>F</kbd> 또는 공격 버튼으로 다 같이 때려요</div>`:`<div class="note" style="margin-top:3px">끝날 때 40m 안에 있으면 모인 인원만큼 경험치를 받아요</div>`}
      <div class="acts">${near?"":`<button type="button" class="pri" id="ui-go">${routeButtonLabel()}</button>`}<button type="button" id="ui-close2">지도 닫기</button></div>`;
    const go=$("ui-go");if(go)go.onclick=()=>goToPt(e);$("ui-close2").onclick=closeMap;evStrip();draw();}
  function goToPt(e){const P=g.P;if(P.riding){window.toastUI&&toastUI("셔틀에서 내린 뒤에 걸어요");}if(P.inside&&g.exitBuilding)g.exitBuilding();
    if(window.Vehicles?.riding()){window.QuestNav?.trackPoint(e.x,e.z,e.spot);closeMap();return;}
    const b=g.buildingAt?g.buildingAt(e.x,e.z,6):null;if(g.walkTo)g.walkTo(e.x,e.z,b||undefined);try{g.toast&&g.toast(`${e.icon} ${e.spot}(으)로 걸어가요`);}catch(_){}closeMap();}
  function focusAt(x,z,s2){openMap();view.cx=x;view.cz=z;if(s2)view.s=s2;draw();}
  function showEvent(k){openMap();const L=evList();const e=L.find(q=>q.k===k)||L[0];if(e)selectEv(e.k,true);}
  // 화면 위 공동 이벤트 줄(#net-event)을 누르면 지도에서 그 장소를 보여 준다(공격 버튼은 그대로)
  document.addEventListener("click",e=>{const ev=e.target.closest&&e.target.closest("#net-event");if(!ev||e.target.closest("button"))return;
    const txt=ev.textContent||"";let k=/⚔️/.test(txt)?"boss":"meet";// 둘 다 있으면 누른 자리가 구분선(|) 뒤인지 본다
    try{if(k==="boss"&&/⚡/.test(txt)&&document.caretRangeFromPoint){const r=document.caretRangeFromPoint(e.clientX,e.clientY);if(r&&ev.contains(r.startContainer)){const pre=document.createRange();pre.setStart(ev,0);pre.setEnd(r.startContainer,r.startOffset);if(pre.toString().includes("|"))k="meet";}}}catch(_){}
    showEvent(k);});

  // 녹음 환경음 출처(audio/amb/SOURCES.md 와 같이 고친다)
  const AMB_CRED=[["Crow caw","zeroisnotnull","https://opengameart.org/content/crow-caw"],["Crows singing","IgnasD","https://opengameart.org/content/crows-singing"],["AMB Morning Sounds","Kresiek The Furry","https://opengameart.org/content/amb-morning-sounds-perfect-loop"],["AMB Rain Loop 1","Kresiek The Furry","https://opengameart.org/content/amb-rain-loop-1"],
    ["Crickets Ambient Noise","Wolfgang_","https://opengameart.org/content/crickets-ambient-noise-loopable"],["cicada sounds","syncopika","https://opengameart.org/content/cicada-sounds"],["Park ambiences (river)","Thimras","https://opengameart.org/content/park-ambiences"],["Park ambiences (wind)","Thimras","https://opengameart.org/content/park-ambiences"],["100 CC0 metal and wood SFX (woodpecker)","rubberduck","https://opengameart.org/content/100-cc0-metal-and-wood-sfx"],["magpie.WAV (magpie)","inchadney","https://freesound.org/people/inchadney/sounds/130151/"],["A screeching Magpie in the top of a birch (magpie)","straget","https://freesound.org/people/straget/sounds/402971/"],["College_Cafeteria (cafeteria)","maatre","https://freesound.org/people/maatre/sounds/735432/"]];
  /* ── 설정 ── */
  let setOpen=false,setEl=null,returnTo=null,creditsHTML="";
  function buildSettings(){setEl=document.createElement("div");setEl.id="ui-set";setEl.className="ui-ov";setEl.hidden=true;setEl.setAttribute("role","dialog");setEl.setAttribute("aria-label","설정");
    const A=window.__audio;const sl=(k,l)=>`<label class="ui-sl"><span>${l}</span><input type="range" min="0" max="100" step="1" data-k="${k}" value="${Math.round((A?A.S[k]:0.5)*100)}"><output>${Math.round((A?A.S[k]:0.5)*100)}</output></label>`;
    setEl.innerHTML=`<div class="ui-sheet"><div class="ui-head"><h2>설정</h2><span class="sp"></span><button type="button" class="ui-x" id="ui-setX" aria-label="설정 닫기">✕</button></div><div class="ui-body">
      <section data-pref="sound"><h3>소리</h3>${sl("master","전체")}${sl("music","음악")}${sl("sfx","효과음")}${sl("amb","환경음")}
        <div class="ui-row"><span>지금 음악</span><b id="ui-musNow">-</b><span style="flex:1"></span><button type="button" id="ui-musNext">다음 곡</button></div>
        <div class="ui-row"><span>음악 종류</span><span class="ui-seg" id="ui-eng-seg" role="group" aria-label="음악 종류"><button type="button" data-v="rec">녹음 음악</button><button type="button" data-v="gen">즉석 음악</button></span></div>
        <label class="ui-chk"><input type="checkbox" id="ui-college"> 단과대학마다 다른 음악 (건물 안과 그 근처)</label>
        <label class="ui-chk"><input type="checkbox" id="ui-ambRec"> 녹음 환경음 (새, 매미, 풀벌레, 비, 물소리)</label>
        <label class="ui-chk"><input type="checkbox" id="ui-chatSnd"> 채팅, 함께하기 알림음 (공동 보스 음악 포함)</label>
        <div class="btns" style="margin-top:6px"><button type="button" id="ui-muteAll"></button><button type="button" id="ui-test">소리 들어 보기</button></div>
        <details class="note"><summary>${I18N.L("음악과 환경음 안내","Music and ambience")}</summary><p class="note">녹음 음악은 무료로 공개된(CC0) 곡을 틀고, 즉석 음악은 브라우저에서 바로 작곡하고 합성합니다. 시간대와 장소(도서관, 버들골, 자하연, 단과대학), 비, 축제, 레이싱, 부수기에 따라 곡이 천천히 바뀌고, 공동 보스 근처에서는 전투 음악으로 넘어갑니다. 건물에 들어가면 바깥 소리가 먹먹해집니다.</p></details>
        <details class="note" id="ui-bgmCredBox"><summary>음악 출처</summary><ul id="ui-bgmCred" style="margin:4px 0;padding-left:18px"></ul></details></section>
      <section data-pref="screen"><h3>접근성</h3><div class="ui-row"><span>글자 크기</span><span class="ui-seg" id="ui-fs-seg" role="group" aria-label="글자 크기"><button type="button" data-v="0">기본</button><button type="button" data-v="1">크게</button><button type="button" data-v="2">아주 크게</button></span></div>
        <label class="ui-chk"><input type="checkbox" id="ui-calm"> 흔들림, 움직임 줄이기 (화면 흔들림, 깜빡이는 효과, 창 애니메이션)</label>
        <p class="note">상태판, 수첩, 채팅, 알림, 창의 글자와 버튼이 함께 커집니다. <kbd>H</kbd>로 화면 UI를 한 번에 숨길 수 있어요.</p></section>
      <section data-pref="keys"><h3>조작</h3><dl class="ui-keys"><dt><kbd>WASD</kbd> <kbd>←↑↓→</kbd></dt><dd>걷기 (<kbd>Shift</kbd> 달리기)</dd><dt><kbd>E</kbd> <kbd>Space</kbd></dt><dd>말 걸기, 들어가기, 셔틀 타고 내리기</dd><dt><kbd>E</kbd></dt><dd>${I18N.L("교내 차량 타기, 내리기","Enter or exit a campus car")}</dd><dt><kbd>W/S</kbd> <kbd>A/D</kbd> <kbd>Space</kbd></dt><dd>${I18N.L("가속과 후진, 조향, 제동","Accelerate and reverse, steer, brake")}</dd><dt><kbd>[</kbd> <kbd>]</kbd></dt><dd>${I18N.L("게임 속도 조절 (휴대폰은 더보기 → 설정)","Game speed (on mobile, More → Settings)")}</dd><dt><kbd>0</kbd></dt><dd>${I18N.L("일시정지와 재생","Pause and resume")}</dd><dt><kbd>P</kbd></dt><dd>사진 모드 (Enter, C로 찍기)</dd><dt><kbd>J</kbd></dt><dd>여행 수첩</dd><dt><kbd>H</kbd></dt><dd>화면 UI 전부 숨기기, 다시 보이기 (상태판 오른쪽 위 눈 버튼)</dd><dt><kbd>Tab</kbd> <kbd>I</kbd> <kbd>K</kbd> <kbd>Q</kbd></dt><dd>게임 메뉴, 가방, 스킬, 퀘스트</dd><dt><kbd>Esc</kbd></dt><dd>열린 창 닫기, 일시정지</dd><dt><kbd>M</kbd></dt><dd>캠퍼스 지도, 건물 찾아 걷기, 공동 보스와 번개 모임 장소</dd><dt><kbd>Enter</kbd></dt><dd>함께하기 채팅 (💬 버튼으로 채팅창 접기)</dd><dt><kbd>F</kbd></dt><dd>공동 보스 가까이에서 공격</dd><dt><kbd>T</kbd></dt><dd>내 시간표</dd><dt><kbd>Z</kbd></dt><dd>몸짓 휠 (손 흔들기, 앉기, 춤. 1~8로 고르기)</dd><dt><kbd>U</kbd></dt><dd>내 기숙사 방 꾸미기</dd><dt>드래그, 휠</dt><dd>시점 돌리기, 확대</dd><dt>휴대폰</dt><dd>왼쪽 아래 조이스틱으로 걷고, 건물이나 사람을 눌러 이동, 대화. 두 손가락으로 확대</dd></dl></section>
      <section data-pref="screen"><h3>화면</h3><div class="ui-row" id="ui-gfx-row"><span>그래픽 품질</span><span class="ui-seg" id="ui-gfx-seg" role="group" aria-label="그래픽 품질"><button type="button" data-v="auto">자동</button><button type="button" data-v="ultralow">초저사양</button><button type="button" data-v="low">낮음</button><button type="button" data-v="mid">보통</button><button type="button" data-v="high">높음</button></span></div>
        <p class="note" id="ui-gfx-note"></p><div class="btns"><button type="button" id="ui-fs">전체 화면</button><button type="button" id="ui-box">${I18N.L("튕김 기록, 디버그 창","Crash log and debug")}</button></div></section>
      <section data-pref="sound"><h3>출처</h3><div id="ui-cred" class="note"></div></section></div></div>`;
    document.body.appendChild(setEl);setEl.addEventListener("click",e=>{if(e.target===setEl)closeSettings();});$("ui-setX").onclick=closeSettings;
    setEl.addEventListener("keydown",e=>{
      if(e.key==="Escape"){e.preventDefault();closeSettings();}
      if(e.key==="Tab"){
        const a=[...setEl.querySelectorAll("button:enabled,input:enabled,summary,a[href]")].filter(b=>b.getClientRects().length);
        if(e.target===a[e.shiftKey?0:a.length-1]){e.preventDefault();a[e.shiftKey?a.length-1:0].focus();}
      }
      e.stopPropagation();
    });
    setEl.querySelectorAll("input[type=range]").forEach(inp=>{inp.addEventListener("input",()=>{const A=window.__audio;inp.nextElementSibling.textContent=inp.value;if(A){A.unlock();A.set(inp.dataset.k,inp.value/100);}});});
    const mb=$("ui-muteAll");const sync=()=>{const A=window.__audio;mb.textContent=A&&A.S.mute?"소리 켜기":"모두 끄기";mb.classList.toggle("on",!!(A&&A.S.mute));syncMute();};sync();
    mb.onclick=()=>{const A=window.__audio;if(!A)return;A.unlock();A.set("mute",!A.S.mute);sync();};
    $("ui-test").onclick=()=>{const A=window.__audio;if(!A)return;A.unlock();setTimeout(()=>A.play("badge"),60);};
    // 음악 종류: 녹음 음악(기본, audio/bgm CC0 곡) / 즉석 음악(합성). 출처 목록은 audio.js의 곡 목록에서
    const eseg=$("ui-eng-seg"),syncE=()=>{const A=window.__audio,v=A&&A.S.engine==="gen"?"gen":"rec";eseg.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.v===v));};syncE();
    eseg.querySelectorAll("button").forEach(b=>b.onclick=()=>{const A=window.__audio;if(!A)return;A.unlock();A.set("engine",b.dataset.v);syncE();});
    {const A=window.__audio,ul=$("ui-bgmCred"),esc=x=>String(x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
      if(A&&A.tracks)ul.innerHTML=A.tracks.map(t=>`<li><a href="${esc(t.u)}" target="_blank" rel="noopener">${esc(t.t)}</a>, ${esc(t.a)} (CC0)</li>`).join("");if(A&&A.tracks)ul.insertAdjacentHTML("beforeend",AMB_CRED.map(t=>`<li>${esc(window.I18N?I18N.L("환경음","Ambience"):"환경음")}: <a href="${esc(t[2])}" target="_blank" rel="noopener">${esc(t[0])}</a>, ${esc(t[1])} (CC0)</li>`).join(""));else $("ui-bgmCredBox").hidden=true;}
    {const ar=$("ui-ambRec");if(ar){ar.checked=!(window.__audio&&__audio.S.ambRec===false);ar.onchange=()=>{const A=window.__audio;if(A){A.unlock();A.set("ambRec",ar.checked);}};}}
    const cg=$("ui-college");cg.checked=!(window.__audio&&__audio.S.college===false);cg.onchange=()=>{const A=window.__audio;if(A){A.unlock();A.set("college",cg.checked);}};
    const cs=$("ui-chatSnd");cs.checked=!(window.__audio&&__audio.S.chatSnd===false);cs.onchange=()=>{const A=window.__audio;if(A){A.unlock();A.set("chatSnd",cs.checked);if(cs.checked)A.play("chat");}};
    const LY=window.__uiLayout,seg=$("ui-fs-seg"),syncA=()=>{const st=(LY&&LY.state)||{};seg.querySelectorAll("button").forEach(b=>b.classList.toggle("on",+b.dataset.v===(st.fs||0)));$("ui-calm").checked=!!st.calm;};syncA();
    seg.querySelectorAll("button").forEach(b=>b.onclick=()=>{LY&&LY.setA11y({fs:+b.dataset.v});syncA();});$("ui-calm").onchange=e=>{LY&&LY.setA11y({calm:e.target.checked});syncA();};
    // 그래픽 품질 (render.js 의 window.GFX). 자동은 처음 몇 초 FPS를 재서 단계를 고른다
    const gseg=$("ui-gfx-seg"),gnote=$("ui-gfx-note"),TN={ultralow:"초저사양",low:"낮음",mid:"보통",high:"높음"},syncG=()=>{const X=window.GFX;if(!X||X.off||!X.set){$("ui-gfx-row").hidden=true;gnote.textContent=X&&X.off?"그래픽 개선이 꺼져 있습니다 (?gfx=0).":"";return;}
      gseg.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.v===X.mode));const s=X.stats();
      gnote.textContent=`지금 ${TN[X.tier]||"-"}${X.mode==="auto"?" (자동)":""}${s.fps?`, ${s.fps} FPS`:""}. 초저사양: 메모리와 GPU 부담 최소화(구형 기기 안정). 낮음: 빠른 프레임. 보통: 부드러운 그림자. 높음: 빛 번짐, 색보정, 풀.`;};syncG();
    gseg.querySelectorAll("button").forEach(b=>b.onclick=()=>{const X=window.GFX;if(X&&X.set){X.set(b.dataset.v);syncG();}});addEventListener("gwanak:gfx",()=>{if(setOpen)syncG();});setEl.__syncG=syncG;
    $("ui-box").onclick=()=>{closeSettings();window.BlackBox?.open("show");};
    $("ui-fs").onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();}catch(e){}};
  }
  function openSettings(){
    if(!setEl)buildSettings();
    if(setEl.__syncG)setEl.__syncG();
    if(mapOpen)closeMap();
    const html=$("credits")?.innerHTML||"";
    if(html!==creditsHTML){$("ui-cred").innerHTML=html;creditsHTML=html;}
    if(!setOpen)returnTo=document.activeElement;
    setOpen=true;setEl.hidden=false;
    // 원래 버튼과 외부 API가 모두 이 경로를 쓴다. 설정을 열 때만 추가 항목을 붙이고 맞춘다.
    dispatchEvent(new Event("gwanak:settings"));
    (setEl.querySelector(".uo-nav [aria-pressed=true]")||$("ui-setX")).focus({preventScroll:true});
    window.__audio&&__audio.play("open");}
  function closeSettings(){if(!setEl)return;setOpen=false;setEl.hidden=true;window.PhoneUI?.syncSheet?.();returnTo?.focus?.({preventScroll:true});returnTo=null;window.__audio&&__audio.play("close");}
  // 수첩 맨 아래의 긴 출처는 설정으로 옮기고 링크만 남긴다
  const cr=$("credits");if(cr){const mv=()=>{if(!cr.dataset.ui&&cr.innerHTML){cr.dataset.ui=1;cr.hidden=true;const a=document.createElement("button");a.type="button";a.textContent="지도, 사진, 강좌 자료 출처";a.style.cssText="align-self:flex-start;font-size:11px;color:var(--muted)";a.onclick=()=>{openSettings();setEl.querySelector('[data-tab="sound"]')?.click();$("ui-cred").scrollIntoView({block:"start"});};cr.after(a);}};mv();setTimeout(mv,500);}

  window.__ui={openMap,closeMap,openSettings,closeSettings,selectB,showEvent,focusAt,events:evList,get mapOpen(){return mapOpen}};
}
})();

/* 화면 정리: 창이 화면을 너무 가리지 않게. H로 전체 숨김, 상태판 접기, 수첩 칸 접기, Esc로 알림 닫기.
   상태는 gwanak.uilayout.v1 에 저장. 다른 스레드가 #hud, #side에 넣는 요소도 그대로 따른다. */
(()=>{const $=id=>document.getElementById(id);const KEY="gwanak.uilayout.v1";
let st={};try{st=JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st));}catch(_){}};
const SFOLD_DEFAULT=["캠퍼스 상황","소문 레이더","관악당 피드","도감"];
if(!st.sf)st.sf={};
const EYE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYEOFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
let eyeFloat,foldBtn,eyeBtn;
function setClean(on){document.body.classList.toggle("ui-clean",!!on);st.clean=!!on;save();
  if(eyeFloat)eyeFloat.hidden=!on;const A=window.__audio;A&&A.play&&A.play(on?"close":"open");}
function setFold(on){const h=$("hud");if(!h)return;h.classList.toggle("ui-folded",!!on);st.fold=!!on;save();
  if(foldBtn){foldBtn.innerHTML=on?"▾":"▴";foldBtn.title=foldBtn.ariaLabel=on?"상태판 펼치기":"상태판 접기";foldBtn.setAttribute("aria-expanded",String(!on));}}
function secKey(sec){const h=sec.querySelector(":scope>h2");if(!h)return null;let t="";for(const n of h.childNodes)if(n.nodeType===3)t+=n.textContent;return t.trim()||null;}
function tagSections(){const side=$("side");if(!side)return;
  for(const sec of side.querySelectorAll(":scope>section")){const k=secKey(sec);if(!k)continue;
    if(!sec.dataset.uik){sec.dataset.uik=k;const h=sec.querySelector(":scope>h2");h.tabIndex=0;h.setAttribute("role","button");}
    const f=k in st.sf?st.sf[k]:SFOLD_DEFAULT.includes(k);sec.classList.toggle("ui-sfold",f);
    const h=sec.querySelector(":scope>h2");h.setAttribute("aria-expanded",String(!f));}}
function init(){const h=$("hud"),side=$("side");if(!h)return setTimeout(init,300);
  const box=document.createElement("div");box.className="ui-fold ui-keep";
  foldBtn=document.createElement("button");foldBtn.type="button";foldBtn.onclick=()=>setFold(!h.classList.contains("ui-folded"));
  eyeBtn=document.createElement("button");eyeBtn.type="button";eyeBtn.innerHTML=EYEOFF;eyeBtn.title=eyeBtn.ariaLabel="화면 UI 숨기기 (H)";eyeBtn.onclick=()=>setClean(true);
  box.append(foldBtn,eyeBtn);h.prepend(box);
  eyeFloat=document.createElement("button");eyeFloat.type="button";eyeFloat.id="ui-eye";eyeFloat.innerHTML=EYE+"<span>UI 보이기 <kbd>H</kbd></span>";eyeFloat.title="화면 UI 다시 보이기 (H)";eyeFloat.hidden=true;eyeFloat.onclick=()=>setClean(false);document.body.appendChild(eyeFloat);
  setFold(st.fold===undefined?true:st.fold);if(st.clean&&!window.__isMobile)setClean(true);else st.clean=false;/* 휴대폰은 숨긴 채로 다시 시작하지 않는다 */
  if(side){/* 칸 제목을 누르면 접고 편다 */
    if(st.side===false&&innerWidth>=760)side.hidden=true;
    const tog=e=>{const h2=e.target.closest("#side>section>h2");if(!h2||e.target.closest("button,a,input,select"))return;const sec=h2.parentNode;const k=sec.dataset.uik||secKey(sec);if(!k)return;
      st.sf[k]=!sec.classList.contains("ui-sfold");save();tagSections();e.preventDefault();};
    side.addEventListener("click",tog);side.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")tog(e);});
    tagSections();new MutationObserver(tagSections).observe(side,{childList:true});
    new MutationObserver(()=>{if(innerWidth>=760){st.side=!side.hidden;save();}}).observe(side,{attributes:true,attributeFilter:["hidden"]});}
  addEventListener("keydown",e=>{const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;
    if((e.key==="h"||e.key==="H")&&!e.ctrlKey&&!e.metaKey&&!e.altKey){setClean(!document.body.classList.contains("ui-clean"));}
    else if(e.key==="Escape"){const s=$("tour-stamp");if(s&&!s.hidden)s.hidden=true;}});}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",init);else init();
/* 접근성: 글자 크기(st.fs 0~2), 흔들림, 움직임 줄이기(st.calm). 다른 모듈은 window.__uiPrefs.calm 을 읽어 연출을 줄일 수 있다 */
function setA11y(o){if(o&&"fs" in o)st.fs=Math.max(0,Math.min(2,o.fs|0));if(o&&"calm" in o)st.calm=!!o.calm;save();
  const B=document.body;if(!B)return;B.classList.toggle("ui-fs1",st.fs===1);B.classList.toggle("ui-fs2",st.fs===2);B.classList.toggle("ui-calm",!!st.calm);calmCam();}
// 흔들림 줄이기: 부수기 모드의 화면 흔들림을 렌더 직전에 부드럽게 걸러 낸다(본체 코드는 그대로)
function calmCam(){const g=window.__g;if(!g||!g.renderer||!g.camera){if(st.calm)setTimeout(calmCam,1000);return;}if(g.renderer.__uiCalm)return;g.renderer.__uiCalm=1;
  const r=g.renderer,orig=r.render.bind(r);let prev=null;
  r.render=(sc,cam)=>{try{if(st.calm&&cam===g.camera&&g.SM&&g.SM.on){const p=cam.position;if(prev&&Math.abs(p.x-prev.x)+Math.abs(p.y-prev.y)+Math.abs(p.z-prev.z)<12){p.x=prev.x+(p.x-prev.x)*0.2;p.y=prev.y+(p.y-prev.y)*0.2;p.z=prev.z+(p.z-prev.z)*0.2;}prev={x:p.x,y:p.y,z:p.z};}else prev=null;}catch(_){}return orig(sc,cam);};}
if(document.body)setA11y({});else addEventListener("DOMContentLoaded",()=>setA11y({}));
window.__uiPrefs={get calm(){return !!st.calm},get fs(){return st.fs||0}};
window.__uiLayout={setClean,setFold,setA11y,save,get state(){return st}};
})();

/* 함께하기 채팅창 배치 (net.js가 만든 #net-box, #net-event를 고치지 않고 감싼다)
   - 💬 머리줄 버튼으로 채팅 접기/펼치기(body.ui-chat-min). 휴대폰은 기본 접힘, 컴퓨터는 기본 펼침. 상태는 gwanak.uilayout.v1 의 chat
   - 접혀 있을 때 새 말은 읽지 않은 수 배지 + 한 줄 미리보기(5초)
   - 휴대폰 키보드: visualViewport로 가려지는 높이를 --ui-kb 로, 입력 중엔 body.ui-typing
   - 상태판 아래 끝을 --ui-hud-b 로(휴대폰 공동 이벤트 줄 위치)
   - 미니맵 위에 공동 보스, 번개 모임, 접속자 표시(#ui-miniov) */
(()=>{const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const mq=matchMedia("(max-width:760px)");const B=()=>document.body;
const L=()=>window.__uiLayout;const stc=()=>{const l=L();if(!l)return {};const s=l.state;s.chat=s.chat||{};return s.chat;};
let tog,peek,unread=0,peekT=0,tempOpen=false;
const isMin=()=>B().classList.contains("ui-chat-min");
function label(){if(!tog)return;const m=isMin();tog.innerHTML=m?`💬 채팅 <span class="n">${unread||""}</span>`:"💬 접기 ▾";tog.setAttribute("aria-expanded",String(!m));tog.title=m?"채팅 펼치기":"채팅 접기";}
function setMin(on,keep){B().classList.toggle("ui-chat-min",!!on);if(!on){unread=0;if(peek)peek.hidden=true;const c=$("net-chat");if(c)c.scrollTop=c.scrollHeight;}
  if(!keep){const c=stc();c[mq.matches?"m":"d"]=!!on;L()&&L().save&&L().save();}label();}
function applyStored(){const c=stc(),k=mq.matches?"m":"d";setMin(k in c?c[k]:mq.matches,true);}
function showPeek(m){if(!peek)return;peek.className=m.sys?"sys":"";peek.innerHTML=m.sys?esc(m.m):`<b>${esc(m.name)}</b> ${esc(m.m)}`;peek.hidden=false;clearTimeout(peekT);peekT=setTimeout(()=>{peek.hidden=true;},3200);}
function init(){const box=$("net-box");if(!box||!window.__net)return setTimeout(init,500);if($("ui-chatTog"))return;
  const head=document.createElement("div");head.className="ui-chathead";
  tog=document.createElement("button");tog.type="button";tog.id="ui-chatTog";tog.onclick=()=>{tempOpen=false;setMin(!isMin());};head.appendChild(tog);
  peek=document.createElement("div");peek.id="ui-chatPeek";peek.hidden=true;peek.setAttribute("role","button");peek.title="채팅 펼치기";peek.onclick=()=>setMin(false);
  box.prepend(head);box.prepend(peek);applyStored();
  mq.addEventListener?mq.addEventListener("change",applyStored):mq.addListener(applyStored);
  try{__net.on("chat",m=>{if(!m||m.quiet||(m.at&&Date.now()-m.at>20000))return;if(isMin()||B().classList.contains("ui-clean")){unread=Math.min(99,unread+1);label();if(isMin()&&m.preview!==false)showPeek(m);}});}catch(_){}
  // 접속했을 때만 머리줄을 보인다(혼자 하기에는 채팅이 없다)
  const onl=()=>{const i=$("net-input");box.classList.toggle("ui-net-on",!!i&&!i.hidden);};onl();setInterval(onl,1000);try{__net.on("status",()=>setTimeout(onl,0));}catch(_){}
  // 입력: 접혀 있으면 잠깐 펼치고, 다 쓰면 다시 접는다. 휴대폰 키보드 위로 입력줄을 올린다
  const msg=$("net-msg");if(msg){msg.addEventListener("focus",()=>{if(isMin()){tempOpen=true;setMin(false,true);}B().classList.add("ui-typing");kb();});
    msg.addEventListener("blur",()=>{setTimeout(()=>{if(document.activeElement===msg)return;B().classList.remove("ui-typing");if(tempOpen){tempOpen=false;setMin(true,true);}},250);});}
  const send=$("net-send");if(send)send.addEventListener("pointerdown",e=>e.preventDefault());// 보내기를 눌러도 키보드가 내려가지 않게
}
function kb(){const v=window.visualViewport;let h=0;if(v)h=Math.max(0,Math.round(innerHeight-v.height-v.offsetTop));document.documentElement.style.setProperty("--ui-kb",h+"px");}
if(window.visualViewport){visualViewport.addEventListener("resize",kb);visualViewport.addEventListener("scroll",kb);}
// 상태판 아래 끝
let _hb=-1,_eb=-1,_nb=-1;
function hudB(){const h=$("hud");if(!h)return;const r=h.getBoundingClientRect();let hb=Math.round(r.height?r.bottom:0);
  // 시험관 체력 표시(#ob-panel, orbs.js)는 상태판 바로 아래에 붙으므로 그 아래 끝까지(추적기, 알림이 겹치지 않게)
  const ob=$("ob-panel");const qOb=ob&&ob.isConnected&&document.body.classList.contains("vt-orbs")?ob.getBoundingClientRect():null;
  const ev=$("net-event");const qEv=ev&&!ev.hidden?ev.getBoundingClientRect():null;
  const nt=$("net-notice");const qNt=nt&&!nt.hidden&&getComputedStyle(nt).display!=="none"?nt.getBoundingClientRect():null;
  if(qOb&&qOb.height&&qOb.top<hb+40)hb=Math.max(hb,Math.round(qOb.bottom));
  let eb=hb;if(qEv&&qEv.height)eb=Math.max(eb,Math.round(qEv.bottom));
  let nb=eb;if(qNt&&qNt.height)nb=Math.max(nb,Math.round(qNt.bottom));
  const R=document.documentElement.style;
  if(hb!==_hb){_hb=hb;R.setProperty("--ui-hud-b",hb+"px");}
  if(eb!==_eb){_eb=eb;R.setProperty("--ui-top-b",eb+"px");}
  if(nb!==_nb){_nb=nb;R.setProperty("--ui-top-c",nb+"px");}}
// 공동 이벤트 줄: net.js가 넣는 구분선 텍스트(|)를 요소로 바꿔 휴대폰에서 줄을 나눈다(버튼 등 다른 노드는 건드리지 않음)
function evSep(){const ev=$("net-event");if(!ev)return setTimeout(evSep,500);const fix=()=>{for(const n of [...ev.childNodes])if(n.nodeType===3&&n.nodeValue.includes("|")){const i=n.nodeValue.indexOf("|");const sp=document.createElement("span");sp.className="ui-evsep";sp.textContent="|";
    const pre=n.nodeValue.slice(0,i).replace(/[\s\u00a0]+$/,""),post=n.nodeValue.slice(i+1).replace(/^[\s\u00a0]+/,"");const parts=[];if(pre)parts.push(document.createTextNode(pre));parts.push(sp);if(post)parts.push(document.createTextNode(post));n.replaceWith(...parts);}hudB();};
  fix();new MutationObserver(fix).observe(ev,{childList:true,attributes:true,attributeFilter:["hidden"]});}
function watchHud(){const h=$("hud");if(!h)return setTimeout(watchHud,400);hudB();if(window.ResizeObserver){const ro=new ResizeObserver(hudB);ro.observe(h);const nt=$("net-notice");if(nt)ro.observe(nt);}addEventListener("resize",hudB);new MutationObserver(hudB).observe(document.body,{attributes:true,attributeFilter:["class"]});if(window.Panels)Panels.on("change",()=>setTimeout(hudB,0));}
/* 미니맵 위 표시: 미니맵은 북쪽이 위, 캔버스 1px ≈ 2.2m (index.html drawMini) */
let ov=null,ovRect="",ovEmpty=true,ovVis=false;
function miniOv(){const mini=$("mini"),g=window.__g,N=window.__net;if(!mini||!g||!g.P||document.hidden)return;
  let L=[];if(N){try{L=N.players()||[];}catch(_){}}
  const evs=(window.__ui&&__ui.events)?__ui.events():[];
  const hasAny=L.some(o=>o.online&&o.x!=null)||evs.length>0;
  if(!hasAny&&ovEmpty&&!ovVis)return;
  const hide=B().classList.contains("ui-clean")||getComputedStyle(mini).display==="none";
  if(hide){if(ov&&ovVis){ov.style.display="none";ovVis=false;}return;}
  if(!hasAny){if(ov&&!ovEmpty){ov.getContext("2d").clearRect(0,0,ov.width,ov.height);ovEmpty=true;}if(ov&&ovVis){ov.style.display="none";ovVis=false;}return;}
  if(!ov){ov=document.createElement("canvas");ov.id="ui-miniov";ov.setAttribute("aria-hidden","true");document.body.appendChild(ov);}
  const r=mini.getBoundingClientRect();const dpr=Math.min(2,devicePixelRatio||1);
  if(!ovVis){ov.style.display="block";ovVis=true;}
  const rk=r.left+","+r.top+","+r.width+","+r.height;
  if(rk!==ovRect){ovRect=rk;Object.assign(ov.style,{left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px"});}
  const W=Math.round(r.width*dpr),H=Math.round(r.height*dpr);if(ov.width!==W||ov.height!==H){ov.width=W;ov.height=H;}
  const c=ov.getContext("2d");c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,r.width,r.height);ovEmpty=false;
  const k=r.width/(mini.width*2.2),P=g.P,w=r.width,h=r.height;const to=(x,z)=>[(x-P.x)*k+w/2,(z-P.z)*k+h/2];
  for(const o of L){if(!o.online||o.x==null)continue;const [x,y]=to(o.x,o.z);if(x<0||x>w||y<0||y>h)continue;c.fillStyle="#6fd69a";c.strokeStyle="#1b2733";c.lineWidth=1.2;c.beginPath();c.arc(x,y,3.2,0,7);c.fill();c.stroke();}
  for(const e of evs){let [x,y]=to(e.x,e.z);const off=x<10||x>w-10||y<10||y>h-10;if(off){x=Math.max(10,Math.min(w-10,x));y=Math.max(10,Math.min(h-10,y));}
    c.fillStyle="#1b2733";c.strokeStyle=e.col;c.lineWidth=2;c.beginPath();c.arc(x,y,8,0,7);c.fill();c.stroke();c.font="10px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(e.icon,x,y+0.5);
    if(off){const d=Math.hypot(e.x-P.x,e.z-P.z);c.font="600 9px 'IBM Plex Sans KR',sans-serif";const t=d<1000?Math.round(d/10)*10+"m":(d/1000).toFixed(1)+"km";const tx=Math.max(14,Math.min(w-14,x)),ty=y>h/2?y-14:y+14;c.lineWidth=3;c.strokeStyle="#1b2733";c.strokeText(t,tx,ty);c.fillStyle="#fff";c.fillText(t,tx,ty);}}}
function start(){init();watchHud();evSep();setInterval(miniOv,500);}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",start);else start();
})();
