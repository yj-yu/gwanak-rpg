/* 시작, 일시정지, 학생 수첩, 로비. 규칙과 데이터는 RPG 모듈에 둔다. */
(()=>{
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0")};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const TEST=!!navigator.webdriver&&!/[?&]title=1/.test(location.search);// 자동 테스트에서는 시작 화면을 건너뛴다
let G=null;
const A=()=>(window.RPG&&RPG._)||null, X=()=>(window.RPGX&&RPGX._)||null, XM=()=>(window.RPGX&&RPGX._more)||null, XD=()=>(window.RPGX&&RPGX._deep)||null;
const SAVE=()=>window.RPGSave||null;
const toast=t=>{try{G.toast(t);}catch(_){}};

const TABS=[
 {id:"char",n:"캐릭터",icon:"profile",en:"Profile",c:"#f0b33a"},
 {id:"bag",n:"가방, 장비",icon:"bag",compact:"가방",en:"Bag",k:"I",c:"#e7ae73"},
 {id:"skills",n:"스킬",icon:"bolt",en:"Skills",k:"K",c:"#5ec2b0"},
 {id:"party",n:"동료",icon:"party",en:"Team",c:"#ff8fc4"},
 {id:"craft",n:"제작",icon:"craft",en:"Craft",c:"#c9a06b"},
 {id:"quests",n:"퀘스트",icon:"quest",en:"Quests",k:"Q",c:"#95b6ff"},
 {id:"journey",n:"여정",icon:"compass",en:"Journey",c:"#ff9881"},
 {id:"ach",n:"업적, 칭호",icon:"rank",compact:"업적",en:"Awards",c:"#ffd36b"},
 {id:"save",n:"저장, 불러오기",icon:"save",compact:"저장",en:"Save",c:"#c5d2dd"},
 {id:"lobby",n:"함께하기",icon:"world",en:"Online",c:"#6fd69a"}
];
function tabButton(t){
  const head=t.id==="char"?L("성장","Growth"):t.id==="quests"?L("모험 기록","Adventure"):t.id==="save"?L("게임","Game"):"";
  const small=window.I18N?.lang==="en"?t.en:t.compact||t.n;
  return (head?`<span class="gm-group" aria-hidden="true">${head}</span>`:"")+
    `<button type="button" role="tab" tabindex="-1" aria-selected="false" aria-controls="gm-page" aria-label="${t.n}" title="${t.n}" id="gmt-${t.id}" data-t="${t.id}" style="--tc:${t.c}">
      ${window.UIRefine?.svg?.(t.icon)||""}<span class="gm-wide">${t.n}</span><span class="gm-short">${small}</span>${t.k?`<kbd>${t.k}</kbd>`:""}</button>`;
}

/* ───── 열린 창 판별: Esc가 이미 다른 창을 닫는 중이면 일시정지를 열지 않는다 ───── */
function anyOpen(){
  if($("card")&&!$("card").hidden)return true;
  if(document.querySelector(".ui-ov:not([hidden]),.gm-ov:not([hidden])"))return true;
  // 다른 모듈의 큰 고정 패널(여행 수첩, 전설 도감 등)
  const W=innerWidth,H=innerHeight;
  for(const el of document.body.children){if(el.id==="c"||el.id==="loading"||el.hidden||el.tagName==="SCRIPT"||el.tagName==="CANVAS")continue;
    const cs=getComputedStyle(el);if(cs.position!=="fixed"||cs.display==="none"||cs.visibility==="hidden"||+cs.opacity===0)continue;
    if(["hud","side","mini","joy","toasts","hint","smhud","weapons","runBtn","ui-minicap","gm-title"].includes(el.id))continue;
    const r=el.getBoundingClientRect();if(r.width*r.height>W*H*0.3)return true;}
  return false;}

/* ───── 시작 화면 ───── */
let titleEl=null,speedBefore=1,settled=TEST;// settled: 로딩이 끝난 뒤 시작 화면을 띄울지 정했는지(그 전에는 rpg.js가 새내기로 저절로 시작하지 않는다)
// 혼자 하기, 함께하기는 진행을 따로 저장한다(mode.js). 지금 고른 모드가 아닌 칸에 넣어 둔 진행 중 가장 최근 것
const L=(ko,en)=>{try{return window.I18N&&I18N.L?I18N.L(ko,en):ko;}catch(_){return ko;}};
const OTHER_BTN=m=>m==="multi"?L("함께하기 진행 이어하기","Continue online progress"):L("혼자 하기 진행 이어하기","Continue solo progress");
const OTHER_GO=m=>m==="multi"?L("함께하기 진행으로 바꾸는 중…","Switching to online progress…"):L("혼자 하기 진행으로 바꾸는 중…","Switching to solo progress…");
const AUTO_CONT="gwanak.title.cont";
function otherSave(){try{const GM=window.GwanakMode,cur=GM&&GM.mode;if(cur!=="single"&&cur!=="multi")return null;const other=cur==="multi"?"single":"multi";
  const M=JSON.parse(localStorage.getItem("gwmode.v1")||"{}")||{},box=(M.stash||{})[other]||{};let best=null;
  for(const k of ["auto","1","2","3"]){const raw=box["gwanak.rpg.v2."+k];if(!raw)continue;try{const j=JSON.parse(raw),c=j&&j.character;if(!c||!c.role)continue;const t=savedTime(j);if(!best||t>best.t)best={t,lv:c.level,name:c.roleName||c.role,mode:other};}catch(_){}}
  return best;}catch(_){return null;}}
function lastSave(){const S=SAVE();if(!S||!S.list)return null;try{return S.list().filter(s=>s&&s.role).sort((a,b)=>savedTime(b)-savedTime(a))[0]||null;}catch(_){return null;}}
function hasContinue(){const S=SAVE();if(S&&S.list){try{return S.list().some(s=>s&&s.role);}catch(_){}}try{return !!localStorage.getItem("gwanak.rpg.v1");}catch(_){return false;}}
function showTitle(){if(titleEl)return;speedBefore=(G.speed!=null?G.speed:1)||1;try{G.setSpeed(0);}catch(_){}
  if($("card")&&!$("card").hidden&&$("roleGrid")){try{G.closeCard?G.closeCard():($("card").hidden=true);}catch(_){$("card").hidden=true;}}
  titleEl=document.createElement("div");titleEl.id="gm-title";titleEl.setAttribute("role","dialog");titleEl.setAttribute("aria-label","시작 화면");
  const cont=hasContinue(),last=cont&&lastSave(),oth=otherSave();
  titleEl.innerHTML=`<h1 class="brand">SNU <span class="sub">Online</span></h1>
    <nav aria-label="시작 메뉴">
      ${cont?`<button type="button" class="gm-big" data-a="continue">${L("이어하기","Continue")}${last?` <small>${E(last.roleName||last.role)} Lv ${E(last.level)}</small>`:""}</button>`:""}
      ${oth?`<button type="button" class="gm-big" data-a="other">${E(OTHER_BTN(oth.mode))} <small>${E(oth.name)} Lv ${E(oth.lv)}</small></button>`:""}
      <button type="button" class="gm-big" data-a="new">새로 시작</button>
      <button type="button" class="gm-big" data-a="load">불러오기</button>
      <button type="button" class="gm-big" data-a="lobby">함께하기</button>
      <button type="button" class="gm-big" data-a="settings">설정</button>
    </nav>
    <p class="foot">지도 © OpenStreetMap 기여자. 등장인물은 가상 인물입니다</p>`;
  document.body.appendChild(titleEl);document.body.classList.add("gm-title-on");
  titleEl.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{try{window.__audio&&__audio.unlock();}catch(_){}snd("click");titleAct(b.dataset.a);});
  setTimeout(()=>{const f=titleEl&&titleEl.querySelector(".gm-big");f&&f.focus();},50);}
function hideTitle(){if(!titleEl)return;titleEl.remove();titleEl=null;document.body.classList.remove("gm-title-on");try{G.setSpeed(speedBefore||1);}catch(_){}}
function titleAct(a){
  if(a==="new"){hideTitle();keepOldAuto();
    if($("card").hidden||!$("roleGrid")){const a2=A();if(window.RPGJobs&&RPGJobs.gate)try{RPGJobs.gate();}catch(_){}else if(a2&&a2.rolePicker)try{a2.rolePicker();}catch(_){}}}
  else if(a==="continue"){hideTitle();continueLast();}
  else if(a==="other"){const o=otherSave();if(!o||!window.GwanakMode)return;try{sessionStorage.setItem(AUTO_CONT,"1");}catch(_){}toast(OTHER_GO(o.mode));GwanakMode.switchTo(o.mode);}
  else if(a==="load"){hideTitle();open("save");}
  else if(a==="lobby"){hideTitle();open("lobby");}
  else if(a==="settings"){window.__ui&&__ui.openSettings();}}
// v2 stores ISO strings, legacy slots can have numeric timestamps.
function savedTime(slot){
  const t=slot.savedAt;
  return (typeof t==="number"?t:Date.parse(t))||0;
}
function continueLast(){const S=SAVE(),l=lastSave();
  if(l){let ok=false;try{ok=S.load(l.slot)===true;}catch(e){console.warn(e);}
    // 불러오지 못하면 시작 화면으로 돌아간다. 그냥 두면 잠시 뒤 새내기로 저절로 시작되고 자동 저장이 옛 진행을 덮는다.
    if(!ok){showTitle();toast(L("저장을 불러오지 못했어요. 불러오기에서 다른 칸을 골라 보세요","Couldn't load the save. Try another slot from Load"));}
    return;}
  // 옛 방식: 역할 카드의 '이어하기' 버튼
  const b=[...document.querySelectorAll("#cacts button")].find(x=>/이어하기/.test(x.textContent));if(b)b.click();else{showTitle();toast("이어할 저장이 없어요. 새로 시작해 주세요");}}
// 새로 시작하면 20초 뒤 자동 저장이 지난 진행을 덮는다. 빈 슬롯이 있으면 지난 자동 저장을 거기로 옮겨 둔다.
function keepOldAuto(){const S=SAVE();if(!S||!S.read||!S.list)return;try{const j=S.read("auto");if(!j)return;const free=S.list().find(s=>s.slot!=="auto"&&s.empty);if(!free)return;
  localStorage.setItem("gwanak.rpg.v2."+free.slot,JSON.stringify(j));setTimeout(()=>toast(L("지난 진행은 슬롯 {s}에 옮겨 두었어요","Your previous progress was moved to slot {s}").replace("{s}",free.slot)),1500);}catch(_){}}

/* ───── 일시정지 ───── */
let pauseEl=null,pauseSpeed=1;
function pause(){if(pauseEl||titleEl)return;pauseSpeed=G.speed||1;try{G.setSpeed(0);}catch(_){}
  pauseEl=document.createElement("div");pauseEl.id="gm-pause";pauseEl.className="gm-ov";pauseEl.setAttribute("role","dialog");pauseEl.setAttribute("aria-label","일시정지");
  pauseEl.innerHTML=`<div class="box"><h2>일시정지</h2><div class="when">${E(G.dateOf?G.dateOf(G.dayIdx()):"")} ${fmt(G.t)}</div><nav>
    <button type="button" class="gm-big" data-a="resume">계속하기</button>
    <button type="button" class="gm-big" data-a="char">게임 메뉴 <small>Tab</small></button>
    <button type="button" class="gm-big" data-a="save">저장, 불러오기</button>
    <button type="button" class="gm-big" data-a="map">캠퍼스 지도 <small>M</small></button>
    <button type="button" class="gm-big" data-a="settings">설정</button>
    <button type="button" class="gm-big" data-a="title">시작 화면으로</button></nav></div>`;
  document.body.appendChild(pauseEl);snd("open");
  pauseEl.addEventListener("click",e=>{if(e.target===pauseEl)resume();});
  pauseEl.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{const a=b.dataset.a;
    if(a==="resume")resume();else if(a==="map"){resume();__ui&&__ui.openMap();}else if(a==="settings"){resume();__ui&&__ui.openSettings();}
    else if(a==="title"){quickAutosave();resume();showTitle();}else{resume(true);open(a);}});
  setTimeout(()=>pauseEl&&pauseEl.querySelector(".gm-big").focus(),30);}
function resume(keepPaused){if(!pauseEl)return;pauseEl.remove();pauseEl=null;snd("close");if(!keepPaused)try{G.setSpeed(pauseSpeed||1);}catch(_){}else menuSpeed=pauseSpeed;}
function quickAutosave(){const S=SAVE();try{if(S&&S.save)S.save("auto");else{const m=XM();m&&m.snapshot&&m.snapshot();}}catch(_){}}

/* ───── 게임 메뉴 ───── */
let menuEl=null,cur="char",menuSpeed=null;
function open(tab){if(titleEl)hideTitle();if(pauseEl)resume(true);tab=TABS.some(t=>t.id===tab)?tab:"char";
  if(!menuEl){menuEl=document.createElement("div");menuEl.id="gm-menu";menuEl.className="gm-ov";menuEl.setAttribute("role","dialog");menuEl.setAttribute("aria-label","게임 메뉴");
    menuEl.innerHTML=`<div class="book"><div class="gm-tabs" role="tablist" aria-label="메뉴">${TABS.map(tabButton).join("")}</div>
      <section class="gm-page" id="gm-page" role="tabpanel"><div class="gm-head"><div><h2 id="gm-h"></h2><span class="sub" id="gm-sub"></span></div><button type="button" class="gm-x" id="gm-x" aria-label="메뉴 닫기">✕</button></div><div class="gm-body" id="gm-body"></div></section></div>`;
    document.body.appendChild(menuEl);
    menuEl.addEventListener("click",e=>{if(e.target===menuEl)close();});$("gm-x").onclick=close;
    const tabs=menuEl.querySelector(".gm-tabs");
    tabs.onclick=e=>{
      const b=e.target.closest("button");
      if(b&&cur!==b.dataset.t){snd("click");show(b.dataset.t);}
    };
    tabs.onkeydown=e=>{
      if(!["ArrowLeft","ArrowRight","ArrowDown","ArrowUp","Home","End"].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      const i=TABS.findIndex(t=>t.id===cur),n=TABS.length;
      const step=(e.key==="ArrowDown"||e.key==="ArrowUp")&&getComputedStyle(tabs).getPropertyValue("--cols").trim()==="5"?5:1;
      const j=e.key==="Home"?0:e.key==="End"?n-1:(i+n+(e.key==="ArrowLeft"||e.key==="ArrowUp"?-step:step))%n;
      const next=TABS[j].id;
      if(next!==cur)show(next);
      $("gmt-"+next).focus();
    };
    if(menuSpeed==null){menuSpeed=G.speed||1;}try{G.setSpeed(0);}catch(_){}snd("open");}
  else menuEl.hidden=false;
  show(tab);$("gmt-"+tab)?.focus();}
function close(){if(!menuEl)return;menuEl.remove();menuEl=null;snd("close");try{G.setSpeed(menuSpeed||1);}catch(_){}menuSpeed=null;}
function show(tab){
  const prev=$("gmt-"+cur),btn=$("gmt-"+tab);
  if(prev&&prev!==btn){prev.tabIndex=-1;prev.setAttribute("aria-selected","false");$("gm-body").scrollTop=0;}
  if(btn.tabIndex!==0){btn.tabIndex=0;btn.setAttribute("aria-selected","true");$("gm-page").setAttribute("aria-labelledby",btn.id);}
  cur=tab;const T=TABS.find(t=>t.id===tab);
  menuEl.querySelector(".gm-page").style.setProperty("--tc",T.c);$("gm-h").textContent=T.n;$("gm-sub").textContent="";
  const body=$("gm-body");try{body.innerHTML="";R[tab](body);}catch(e){console.warn("menu",tab,e);body.innerHTML=`<p class="gm-empty">이 화면을 그리지 못했어요. 게임을 계속하면서 다시 열어 보세요.</p>`;}}
const rerender=()=>{if(menuEl)show(cur);};
const sub=t=>{const s=$("gm-sub");if(s)s.textContent=t;};
const btn=(label,fn,pri)=>{const b=document.createElement("button");b.type="button";b.textContent=label;if(pri)b.className="pri";b.onclick=e=>{e.stopPropagation();fn();};return b;};

/* ───── 각 탭 ───── */
const SN={STA:"체력",INT:"지능",CHA:"매력",LUK:"운"};
const SLOTN={head:"머리",body:"몸",feet:"발",acc:"장신구"};
const R={
 journey(body){const C=window.CoreLoop;if(C&&C.render)C.render(body,"pass");else body.innerHTML=`<p class="gm-empty">여정을 불러오는 중이에요.</p>`;},
 char(body){const a=A(),x=X(),P=G.P;const r=a&&a.R;const ro=a&&r?a.ROLES[r.role]:null;
   const need=a&&a.need?a.need():100;const pct=r?Math.min(100,Math.round(100*r.xp/need)):0;
   const title=window.__rpgs&&__rpgs.title;
   let stats="";if(x&&x.W){for(const k of ["STA","INT","CHA","LUK"]){const base=x.W.stats[k]||0,tot=x.stat?x.stat(k):base,eq=Math.max(0,tot-base);const mx=Math.max(12,tot);
     stats+=`<div class="gm-stat"><span class="lab">${SN[k]}</span><span class="track" title="기본 ${base}, 장비 +${eq}"><i style="width:${100*base/mx}%"></i><i class="eq" style="width:${100*eq/mx}%"></i></span><span class="v">${tot}</span></div>`;}}
   const perks=a&&r?[...r.perks].map(id=>a.PERKS[id]).filter(Boolean):[];
   body.innerHTML=`<div class="gm-id" style="--rc:${ro?ro.color:"#e9776b"}"><div class="gm-avatar" aria-hidden="true">${ro?ro.icon:"🙂"}</div><div><div class="nm">${E(ro?ro.name:"아직 역할 없음")}${title?` <span style="font-size:14px;color:var(--amber)">「${E(title)}」</span>`:""}</div>
       <div class="meta">${r?`Lv ${r.lv}, 다음 레벨까지 ${Math.max(0,need-r.xp)} XP`:"새로 시작에서 역할을 고르세요"}${P.major?`, ${E(P.major)}`:""}</div>${r?`<div class="gm-xp" role="progressbar" aria-label="XP" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>`:""}</div></div>
     <div class="gm-grid2"><div class="gm-sec"><h3>능력치</h3>${stats||`<p class="gm-empty">능력치는 역할을 고르면 생겨요.</p>`}<p class="note">초록은 기본, 노랑은 장비로 오른 값입니다.</p></div>
       <div class="gm-sec"><h3>생활</h3><dl class="gm-kv"><dt>체력</dt><dd>${Math.round(P.st)}/${(window.Vitals?Vitals.stMax:100)}</dd><dt>학점</dt><dd>${P.gpa.toFixed(2)}</dd><dt>인맥</dt><dd>${P.rep}</dd><dt>관악페이</dt><dd>${P.pay.toLocaleString()}원</dd>
         <dt>도감</dt><dd>건물 ${P.dexB.size}, 고양이 ${P.dexC.size}, 학식 ${P.dexF.size}</dd><dt>배지</dt><dd>${P.badges.size}개</dd><dt>날짜</dt><dd>${E(G.dateOf?G.dateOf(G.dayIdx()):"")} ${fmt(G.t)}</dd></dl></div></div>
     <div class="gm-sec"><h3>특성</h3>${perks.length?`<div class="gm-tree">${perks.map(p=>`<div class="gm-perk own"><div class="n">${E(p.n)}</div><div class="d">${E(p.d)}</div></div>`).join("")}</div>`:`<p class="gm-empty">레벨이 오르면 특성을 고를 수 있어요.</p>`}</div>`;
   const id=body.querySelector(".gm-id");
   if(id&&(window.CampusAvatar||window.Custom)){const b=document.createElement("button");b.type="button";b.className="cz-open";b.append("👕 ",L("꾸미기","Customize")," ");const key=document.createElement("kbd");key.textContent="V";b.appendChild(key);b.onclick=()=>{try{window.GameMenu.close();}catch(e){}if(window.CampusAvatar&&CampusAvatar.status!=="classic")CampusAvatar.open();else window.Custom?.open();};id.appendChild(b);}},
 bag(body){const x=X();if(!x||!x.W){body.innerHTML=`<p class="gm-empty">가방은 역할을 고른 뒤에 생겨요.</p>`;return;}
   const W=x.W,I=x.ITEMS;sub(`가방 ${W.bag.length}칸`);
   const doll=document.createElement("div");doll.className="gm-doll";
   for(const s of ["head","body","feet","acc"]){const id=W.eq[s],it=id&&I[id];const b=document.createElement("button");b.type="button";b.className="gm-slot"+(it?" full":"");
     b.innerHTML=`<span class="k">${SLOTN[s]}</span><span class="n">${it?E(it.n):"비어 있음"}</span>${it?`<span class="d">${E(it.d||"")}, 눌러서 빼기</span>`:""}`;
     b.onclick=()=>{if(!it)return;delete W.eq[s];W.bag.push(id);snd("click");toast(it.n+" 뺌");rerender();};doll.appendChild(b);}
   const sec1=document.createElement("div");sec1.className="gm-sec";sec1.innerHTML="<h3>장비</h3>";sec1.appendChild(doll);
   const sec2=document.createElement("div");sec2.className="gm-sec";sec2.innerHTML="<h3>가방</h3>";
   const grid=document.createElement("div");grid.className="gm-bag";
   const counts={};for(const id of W.bag)counts[id]=(counts[id]||0)+1;
   for(const id of Object.keys(counts)){const it=I[id];if(!it)continue;const use=it.slot==="use";const b=document.createElement("button");b.type="button";b.className="gm-item"+(use?" use":"");
     b.innerHTML=`<span class="n">${E(it.n)}${counts[id]>1?` ×${counts[id]}`:""}</span><span class="d">${E(it.d||"")}</span><span class="a">${use?"눌러서 쓰기":"눌러서 장착 ("+(SLOTN[it.slot]||it.slot)+")"}</span>`;
     b.onclick=()=>{try{if(use){x.useItem(id);snd("eat");}else{x.equip(id);snd("coin");toast(it.n+" 장착");}}catch(e){console.warn(e);}rerender();};grid.appendChild(b);}
   if(!grid.children.length)grid.innerHTML=`<p class="gm-empty">가방이 비어 있어요. 명물을 찾거나 상점에서 사 보세요.</p>`;
   sec2.appendChild(grid);
   const mats=XD()&&XD().D&&XD().D.mat;if(mats&&Object.keys(mats).length){const sec3=document.createElement("div");sec3.className="gm-sec";const MN=XD().MATS||{};sec3.innerHTML=`<h3>재료</h3><div class="gm-bag">${Object.entries(mats).filter(([,n])=>n>0).map(([k,n])=>`<div class="gm-item" style="cursor:default"><span class="n">${E((MN[k]&&MN[k].n)||k)} ×${n}</span></div>`).join("")}</div>`;body.append(sec1,sec2,sec3);return;}
   body.append(sec1,sec2);},
 skills(body){const d=XD(),a=A();
   const SK=d?(typeof d.skillsFor==="function"?(()=>{try{return d.skillsFor()||d.SKILLS;}catch(_){return d.SKILLS;}})():d.SKILLS):null;
   if(SK&&SK.length){const D=d.D||{};sub(`남은 스킬 포인트 ${D.sp||0}`);const own=D.skills||{};
     const branches=[...new Set(SK.map(s=>s.branch||"공통"))];
     for(const br of branches){const sec=document.createElement("div");sec.className="gm-sec";sec.innerHTML=`<h3>${E(br)}</h3>`;const tree=document.createElement("div");tree.className="gm-tree";
       const list=SK.filter(s=>(s.branch||"공통")===br).sort((p,q)=>(p.tier||1)-(q.tier||1));let lastTier=null;
       for(const s of list){if(s.tier!==lastTier){lastTier=s.tier;const t=document.createElement("div");t.className="gm-tier";t.textContent=`${s.tier||1}단계`;tree.appendChild(t);}
         const rank=own[s.id]||0,max=s.max||1,can=d.canLearn?d.canLearn(s.id):false;const el=document.createElement("div");el.className="gm-perk"+(rank?" own":"")+(!rank&&!can?" lock":"");
         const reqs=(s.req||[]).filter(r=>!own[r]).map(r=>((d.SKILLS||SK).find(z=>z.id===r)||{}).n||r);
         el.innerHTML=`<div class="n">${E(s.n)} <span class="note">${rank}/${max}${s.kind==="active"?", 사용 기술":""}</span></div><div class="d">${E(s.d||"")}</div>${reqs.length?`<div class="req">먼저: ${E(reqs.join(", "))}</div>`:""}`;
         if(can&&rank<max){const b=btn(`배우기 (${s.cost||1}P)`,()=>{try{d.learn(s.id);snd("good");toast(s.n+" 배움");}catch(e){console.warn(e);}rerender();},true);b.style.marginTop="6px";el.appendChild(b);}
         tree.appendChild(el);}
       sec.appendChild(tree);body.appendChild(sec);}return;}
   // 대신: 지금의 특성 목록
   if(!a||!a.PERKS){body.innerHTML=`<p class="gm-empty">스킬은 역할을 고른 뒤에 열려요.</p>`;return;}
   const own=a.R.perks;sub(`특성 ${own.size}개, 레벨이 오를 때마다 하나씩 고릅니다`);
   const tree=document.createElement("div");tree.className="gm-tree";
   const ids=Object.keys(a.PERKS).sort((p,q)=>((a.PERKS[p].tier||1)-(a.PERKS[q].tier||1)));let lastT=null;
   for(const id of ids){const p=a.PERKS[id],t=p.tier||1;if(t!==lastT){lastT=t;const h=document.createElement("div");h.className="gm-tier";h.textContent=`${t}단계`;tree.appendChild(h);}
     const reqs=(p.req||[]).filter(r=>!own.has(r)).map(r=>(a.PERKS[r]||{}).n||r);
     const el=document.createElement("div");el.className="gm-perk"+(own.has(id)?" own":reqs.length?" lock":"");el.innerHTML=`<div class="n">${E(p.n)}</div><div class="d">${E(p.d)}</div>${reqs.length?`<div class="req">먼저: ${E(reqs.join(", "))}</div>`:""}`;tree.appendChild(el);}
   body.appendChild(tree);},
 quests(body){const P=G.P,a=A();const rows=[];
   const q=(done,t,src,pg,go)=>rows.push({done,t,src,pg,go});
   for(const c of P.classes||[])q(c.st==="done"||c.st==="late",`${fmt(c.h*60)} ${c.name}`,`오늘 수업, ${c.room||(c.b&&c.b.label)||""}${c.st==="miss"?", 결석":c.st==="late"?", 지각":""}`,null,c.b);
   for(const x of P.quests||[]){const tg=x.target&&x.target.c?x.target:null;q(!!x.done,x.title,x.from&&x.from.name?`부탁, ${x.from.name}`:"퀘스트",null,tg);}
   if(a&&a.R&&a.ROLES[a.R.role]){const r=a.R;for(const [k,l,n] of a.ROLES[r.role].goals){const v=a.goalVal?a.goalVal(k):(r.cnt&&r.cnt[k])!=null?r.cnt[k]:k==="friends"?G.npcs.filter(m=>m.met).length:0;q(v>=n,l,"이번 주 목표",[Math.min(v,n),n]);}}
   const st=window.__rpgs;if(st&&st.story)q(false,`이야기 ${st.step+1}단계`,"역할 이야기");
   sub(`${rows.filter(r=>!r.done).length}개 진행 중`);
   if(!rows.length){body.innerHTML=`<p class="gm-empty">아직 퀘스트가 없어요. 사람들에게 말을 걸어 보세요.</p>`;return;}
   rows.sort((p,q)=>p.done-q.done);
   for(const r of rows){const el=document.createElement("div");el.className="gm-q"+(r.done?" done":"");
     el.innerHTML=`<span class="ck" aria-hidden="true">${r.done?"✓":""}</span><div><div class="t">${E(r.t)}</div><div class="src">${E(r.src)}</div>${r.pg?`<div class="pg"><i style="width:${100*r.pg[0]/r.pg[1]}%"></i></div><div class="src">${r.pg[0].toLocaleString()}/${r.pg[1].toLocaleString()}</div>`:""}</div>`;
     if(r.go&&!r.done&&r.go.c&&window.__ui){const b=btn("지도",()=>{close();__ui.openMap();if(r.go.p&&__ui.selectB)__ui.selectB(r.go,true);});b.className="go";el.appendChild(b);}
     body.appendChild(el);}},
 ach(body){const m=XM(),st=window.__rpgs,P=G.P;const out=[];
   if(m&&m.TITLES){const have=m.M&&m.M.titles;for(const t of m.TITLES)out.push({got:!!(have&&have.has(t[0])),n:t[1],d:t[3]||""});}
   if(st&&st.titles)for(const t of st.titles)if(!out.some(o=>o.n===t))out.push({got:true,n:t,d:"특별 칭호"});
   for(const b of P.badges||[])out.push({got:true,n:b,d:"업적 배지"});
   const T=window.Tour;if(T&&T.achList){try{for(const a of T.achList())out.push({got:a[2]>=a[3],n:a[0],d:`${a[1]}, ${Math.min(a[2],a[3]).toLocaleString()}/${a[3].toLocaleString()}`});}catch(_){}}
   const got=out.filter(o=>o.got).length;sub(`${got}/${out.length} 달성`);
   if(!out.length){body.innerHTML=`<p class="gm-empty">아직 업적이 없어요.</p>`;return;}
   out.sort((p,q)=>q.got-p.got);
   const g=document.createElement("div");g.className="gm-ach";g.innerHTML=out.map(o=>`<div class="${o.got?"got":""}"><b>${o.got?"🏅 ":""}${E(o.n)}</b><span>${E(o.d)}</span></div>`).join("");body.appendChild(g);
   if(m&&m.titleCard){const b=btn("머리 위 칭호 고르기",()=>{close();m.titleCard();});b.style.marginTop="12px";body.appendChild(b);}},
 party(body){const d=XD();if(!d||!d.D||!d.D.party){body.innerHTML=`<p class="gm-empty">동료 시스템을 준비하고 있어요. 곧 캠퍼스에서 만난 사람과 함께 다닐 수 있습니다.</p>`;return;}
   const L=d.D.party;sub(`${L.length}명`);if(!L.length){body.innerHTML=`<p class="gm-empty">아직 동료가 없어요. 친해진 사람에게 말을 걸면 함께 다니자고 할 수 있어요.</p>`;return;}
   for(const p of L){const el=document.createElement("div");el.className="gm-q";const bond=Math.max(0,Math.min(100,p.bond||0));
     el.innerHTML=`<span class="ck" aria-hidden="true">${E((p.name||"?")[0])}</span><div><div class="t">${E(p.name)}</div><div class="src">${E(p.arch||"")}</div><div class="pg"><i style="width:${bond}%"></i></div><div class="src">친밀도 ${bond}</div></div>`;
     if(d.dismiss){const b=btn("헤어지기",()=>{d.dismiss(p.id);rerender();});b.className="go";el.appendChild(b);}body.appendChild(el);}},
 craft(body){const d=XD();if(!d||!d.RECIPES){body.innerHTML=`<p class="gm-empty">제작은 준비 중이에요. 캠퍼스 곳곳에서 재료를 모아 기념품과 간식을 만들 수 있게 됩니다.</p>`;return;}
   const mats=(d.D&&d.D.mat)||{},MN=d.MATS||{},I=(X()&&X().ITEMS)||{};
   const list=Array.isArray(d.RECIPES)?d.RECIPES:Object.entries(d.RECIPES).map(([id,r])=>({id,...r}));sub(`조합법 ${list.length}개`);
   const g=document.createElement("div");g.className="gm-bag";
   for(const r of list){const needs=Object.entries(r.need||r.in||{});const ok=needs.every(([k,n])=>(mats[k]||0)>=n);const out=r.out||r.id;const nm=r.n||(I[out]&&I[out].n)||out;
     const el=document.createElement("div");el.className="gm-item";el.style.cursor="default";
     el.innerHTML=`<span class="n">${E(nm)}</span><span class="d">${needs.map(([k,n])=>`${E((MN[k]&&MN[k].n)||k)} ${mats[k]||0}/${n}`).join(", ")}</span>`;
     const b=btn(ok?"만들기":"재료 부족",()=>{try{d.craft(r.id);snd("good");toast(nm+" 만듦");}catch(e){console.warn(e);}rerender();},ok);b.disabled=!ok;b.style.marginTop="6px";el.appendChild(b);g.appendChild(el);}
   body.appendChild(g);},
 save(body){const S=SAVE();const list=document.createElement("div");list.className="gm-slots";
   const slots=S&&S.list?S.list():legacyList();
   sub(S?"저장은 이 브라우저에 남습니다":"이 브라우저에 저장됩니다 (임시 방식)");
   const names={auto:"자동"};
   let armed;
   function cancel(){
     if(!armed)return;
     const {b,label,timer}=armed;clearTimeout(timer);
     b.textContent=label;delete b.dataset.confirm;armed=null;
   }
   for(const sl of (S&&(S.SLOTS||S.slots))||["auto","1","2","3"]){const info=slots.find(x=>x&&String(x.slot)===String(sl))||null;
     const el=document.createElement("div");el.className="gm-save"+(sl==="auto"?" auto":"");
     el.innerHTML=`<div class="no">${names[sl]||sl}</div><div><div class="t">${info&&info.role?E(roleName(info.role))+", Lv "+E(info.level||info.lv||1)+(info.title?" 「"+E(info.title)+"」":""):"비어 있음"}</div><div class="m">${info&&info.savedAt?E(new Date(info.savedAt).toLocaleString("ko-KR",{month:"long",day:"numeric",hour:"2-digit",minute:"2-digit"}))+(Number.isFinite(info.day)?`, 게임 ${E(info.day)}일째`:""):sl==="auto"?"20초마다, 그리고 창을 닫을 때 저장돼요":"여기에 저장할 수 있어요"}</div></div><div class="acts"></div>`;
     const acts=el.querySelector(".acts");
     if(sl!=="auto")acts.appendChild(btn(info&&info.role?"덮어쓰기":"저장",()=>{doSave(sl);rerender();},!info||!info.role));
     if(info&&info.role)acts.appendChild(btn("불러오기",()=>{doLoad(sl);},sl==="auto"));
     if(info&&info.role&&S&&S.exportFile)acts.appendChild(btn("파일로",()=>S.exportFile(sl)));
     if(info&&info.role&&sl!=="auto"){
       const b=btn("지우기",()=>{
         const ok=armed?.b===b&&Date.now()<armed.until;
         cancel();
         if(ok){doDel(sl);rerender();return;}
         armed={b,label:b.textContent,until:Date.now()+5000,timer:setTimeout(cancel,5000)};
         b.dataset.confirm=1;
         b.textContent=L("{#}번 삭제 확인","Delete slot {#}?").replace("{#}",sl);
       });
       b.setAttribute("aria-live","polite");
       b.onblur=()=>{if(armed?.b===b)cancel();};
       b.onkeydown=e=>{if(e.repeat&&e.key==="Enter")e.preventDefault();};
       acts.appendChild(b);
     }
     list.appendChild(el);}
   body.appendChild(list);
   if(S&&S.importFile){const lab=document.createElement("label");lab.className="note";lab.style.cssText="display:block;margin-top:14px";lab.innerHTML=`저장 파일 가져오기 <input type="file" accept=".json,application/json">`;
     lab.querySelector("input").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(await S.importFile(f)){toast("가져왔어요");rerender();}else e.target.value="";}catch(err){toast("이 파일은 읽을 수 없어요");}};body.appendChild(lab);}},
 lobby(body){const N=window.__net;
   if(N){lobbyNet(body,N);return;}
   const M=window.Multi;
   sub(M&&M.available?"같은 방 사람들이 같은 캠퍼스에 보입니다":"준비 중");
   const nm=(()=>{try{return localStorage.getItem("gwanak.nick")||"";}catch(_){return "";}})();
   body.innerHTML=`<div class="gm-lobby"><div class="gm-sec"><h3>내 이름표</h3>
       <div class="gm-field"><label for="gm-nick">다른 사람에게 보일 이름 (실명 대신 별명)</label><input id="gm-nick" maxlength="12" value="${E(nm)}" placeholder="예: 301동 지박령"></div>
       <h3>방 만들기, 들어가기</h3><div class="gm-field"><label for="gm-code">방 코드</label><input id="gm-code" maxlength="8" placeholder="친구에게 받은 코드" autocomplete="off"></div>
       <div class="btns" id="gm-lb"></div><p class="note" id="gm-lnote"></p></div>
     <div class="gm-sec"><h3>열린 방</h3><div id="gm-rooms"></div></div></div>`;
   body.querySelectorAll("input").forEach(i=>{i.addEventListener("keydown",e=>e.stopPropagation());i.addEventListener("keyup",e=>e.stopPropagation());});
   $("gm-nick").onchange=e=>{try{localStorage.setItem("gwanak.nick",e.target.value.trim());}catch(_){}if(M&&M.setName)M.setName(e.target.value.trim());};
   const lb=$("gm-lb"),note=$("gm-lnote"),rooms=$("gm-rooms");
   if(!M||!M.available){note.textContent="함께하기는 서버 연결을 준비하고 있어요. 열리면 같은 방 친구들의 캐릭터와 이름표가 캠퍼스에 보이고, 소문과 관악당 피드를 같이 씁니다.";
     lb.append(btn("방 만들기",()=>toast("함께하기는 준비 중이에요"),true),btn("들어가기",()=>toast("함께하기는 준비 중이에요")));rooms.innerHTML=`<p class="gm-empty">아직 열린 방이 없어요.</p>`;return;}
   lb.append(btn("방 만들기",async()=>{try{const c=await M.create($("gm-nick").value.trim());toast("방 코드 "+c);rerender();}catch(e){toast("방을 만들지 못했어요");}},true),
     btn("들어가기",async()=>{const c=$("gm-code").value.trim();if(!c){toast("방 코드를 넣어 주세요");return;}try{await M.join(c,$("gm-nick").value.trim());toast("들어갔어요");rerender();}catch(e){toast("그 방을 찾지 못했어요");}}));
   if(M.room)lb.append(btn("나가기",()=>{M.leave();rerender();}));
   note.textContent=M.room?`지금 방: ${M.room}, ${(M.players?M.players():[]).length}명`:"";
   Promise.resolve(M.rooms?M.rooms():[]).then(L=>{rooms.innerHTML=L&&L.length?"":`<p class="gm-empty">열린 방이 없어요. 방을 만들어 친구에게 코드를 보내 보세요.</p>`;
     for(const r of L||[]){const el=document.createElement("div");el.className="gm-room";el.innerHTML=`<div><div class="n">${E(r.name||r.code)}</div><div class="m">${r.n||0}명, 코드 ${E(r.code)}</div></div>`;el.appendChild(btn("들어가기",async()=>{try{await M.join(r.code,$("gm-nick").value.trim());rerender();}catch(_){toast("들어가지 못했어요");}}));rooms.appendChild(el);}}).catch(()=>{});},
};
/* 함께하기(관악 월드 __net): 공지, 접속 상태, 공동 이벤트, 채널, 사람들(차단, 신고). API는 있을 때만 쓴다:
   __net.channels()→[{ch,n,cap}], channel()→번호, switchChannel(n), block(id,on), blocked(id)→bool, report(id,why,m) why=abuse|spam|name|cheat|privacy|etc, notice()→{m,until,at}|null
   players() 항목의 ch, sameCh. (net.js 로비, 근처 패널에도 같은 기능이 있고, 여기서는 한눈에 보여 주는 역할) */
const RN={student:"학부생",grad:"대학원생",prof:"교수",staff:"교직원",hiker:"등산객",driver:"셔틀 기사",cat:"고양이",cook:"식당 조리사"};
const blockedLocal=new Set();
const fn=(N,k)=>N&&typeof N[k]==="function";
function isBlocked(N,id){try{if(fn(N,"blocked")){const b=N.blocked(id);if(typeof b==="boolean")return b;if(b&&b.includes)return b.includes(id);}}catch(_){}return blockedLocal.has(id);}
const leftMin=u=>u?Math.max(0,Math.ceil((u-Date.now())/60000)):0;
function lobbyNet(body,N){let L=[];try{L=N.players()||[];}catch(_){}const st=(()=>{try{return N.status();}catch(_){return "off";}})();let me=null;try{me=N.me&&N.me();}catch(_){}
  const on=L.filter(p=>p.online),off=L.filter(p=>!p.online);sub(st==="online"?`지금 ${on.length+(me?1:0)}명 접속`:st==="off"?"혼자 하기 중":"연결 중");
  const SN={online:"접속 중",guest:"둘러보는 중(입학 전)",connecting:"연결 중…",retry:"다시 연결하는 중…",off:"서버 없음, 혼자 하기"};
  let nt=null;try{nt=fn(N,"notice")?N.notice():null;}catch(_){}if(nt&&nt.m&&(!nt.until||nt.until>Date.now()))body.insertAdjacentHTML("beforeend",`<div class="gm-notice" role="status"><b>📢 운영 공지</b> ${E(nt.m)}</div>`);
  const wrap=document.createElement("div");wrap.className="gm-lobby";body.appendChild(wrap);
  const colA=document.createElement("div"),colB=document.createElement("div");wrap.append(colA,colB);
  /* 내 상태 */
  const s1=document.createElement("div");s1.className="gm-sec";s1.innerHTML=`<h3>관악 월드</h3><p class="gm-net-st"><span class="dot ${st==="online"?"on":""}"></span>${E(SN[st]||st)}${me?`, <b>${E(me.name)}</b> ${E(me.sid||"")}`:""}</p>
    <p class="note">같은 캠퍼스에 들어온 학생들이 실시간으로 보이고, 나가 있는 캐릭터도 자기 일정대로 캠퍼스를 오갑니다. 이름표는 실명 대신 별명으로 정해 주세요.</p><div class="btns" id="gm-lb"></div>`;colA.appendChild(s1);
  s1.querySelector("#gm-lb").append(btn(me?"학생증, 저장, 비밀번호":"입학하기, 학번으로 불러오기",()=>{close();try{N.openLobby();}catch(_){}},true));
  /* 공동 이벤트 */
  let B=null,M=null;try{B=N.boss;M=N.meetup;}catch(_){}
  const s2=document.createElement("div");s2.className="gm-sec";s2.innerHTML=`<h3>공동 이벤트</h3>`;colA.appendChild(s2);
  const evs=[];if(B&&B.hp>0)evs.push({k:"boss",t:`⚔️ ${B.name||"공동 보스"}`,m:`${B.spot}, 체력 ${B.hp}/${B.max}${B.until?`, ${leftMin(B.until)}분 남음`:""}`,pct:B.max?100*B.hp/B.max:0});
  if(M&&!M.done)evs.push({k:"meet",t:"⚡ 번개 모임",m:`${M.spot}${M.until?`, ${leftMin(M.until)}분 남음`:""}, 모인 인원만큼 보상`});
  if(evs.length)for(const e of evs){const el=document.createElement("div");el.className="gm-room gm-ev "+e.k;el.innerHTML=`<div><div class="n">${E(e.t)}</div><div class="m">${E(e.m)}</div>${e.pct!=null?`<div class="gm-evbar"><i style="width:${e.pct}%"></i></div>`:""}</div>`;
    if(window.__ui&&__ui.showEvent)el.appendChild(btn("지도에서 보기",()=>{close();__ui.showEvent(e.k);}));s2.appendChild(el);}
  else s2.insertAdjacentHTML("beforeend",`<p class="note">한국 시간 매시 <b>:20, :50</b>에 공동 보스가 나타나고(다 같이 <kbd>F</kbd>로 공격), <b>:00, :30</b>에는 번개 모임이 열려요(10분 안에 장소에 모이면 인원수만큼 보상). 열리면 큰 지도(<kbd>M</kbd>)에 ⚔️, ⚡로 표시됩니다.</p>`);
  /* 채널: 새 API가 있을 때만 */
  if(fn(N,"channels")){const s3=document.createElement("div");s3.className="gm-sec";s3.innerHTML=`<h3>채널</h3><p class="note">사람이 많으면 캠퍼스를 여러 채널로 나눠요. 같은 채널 사람끼리 보이고 채팅합니다.</p><div class="gm-chans"></div>`;colA.appendChild(s3);
    const box=s3.querySelector(".gm-chans");let cur=null;try{cur=fn(N,"channel")?N.channel():null;}catch(_){}
    Promise.resolve((()=>{try{return N.channels();}catch(_){return [];}})()).then(CH=>{CH=Array.isArray(CH)?CH:[];if(!CH.length){box.innerHTML=`<p class="gm-empty" style="padding:6px 0">채널 정보를 받는 중이에요.</p>`;return;}
      for(const c of [...CH].sort((a,b)=>a.ch-b.ch)){const mine=String(c.ch)===String(cur);const b=document.createElement("button");b.type="button";b.className="gm-chan"+(mine?" on":"");const cap=c.cap||c.max||40,full=(c.n||0)>=cap;
        b.innerHTML=`<b>${E(c.ch)}</b><span>${E(c.n||0)}/${E(cap)}명${full&&!mine?", 가득":""}</span><i style="width:${Math.min(100,(c.n||0)/cap*100)}%"></i>`;b.disabled=mine||(full&&!mine)||!fn(N,"switchChannel");b.title=mine?"지금 채널":`${c.ch}번 채널로 옮기기`;
        b.onclick=()=>{try{N.switchChannel(c.ch);snd("click");toast(`${c.ch}번 채널로 옮겨요`);setTimeout(rerender,1200);}catch(e){toast("채널을 옮기지 못했어요");}};box.appendChild(b);}}).catch(()=>{});}
  /* 사람들 */
  const s4=document.createElement("div");s4.className="gm-sec";colB.appendChild(s4);
  const canB=fn(N,"block"),canR=fn(N,"report");
  s4.innerHTML=`<h3>사람들 <span class="note">접속 ${on.length}, 부재중 ${off.length}</span></h3><div id="gm-rooms"></div>`;
  const rooms=s4.querySelector("#gm-rooms");
  const list=[...on.filter(p=>p.sameCh!==false),...on.filter(p=>p.sameCh===false),...off.slice(0,30)];
  if(!list.length)rooms.innerHTML=`<p class="gm-empty">아직 아무도 없어요. 친구에게 링크를 보내 보세요.</p>`;
  for(const p of list){const el=document.createElement("div");el.className="gm-room gm-person"+(p.online?"":" off");const bl=isBlocked(N,p.id);
    el.innerHTML=`<span class="dot ${p.online?"on":""}" aria-hidden="true"></span><div style="min-width:0"><div class="n">${E(p.name||"이름 없음")}${bl?` <span class="note">, 차단함</span>`:""}${p.online&&p.sameCh===false&&p.ch!=null?` <span class="gm-chtag">${E(p.ch)}채널</span>`:""}</div><div class="m">${E([p.roleName||RN[p.role]||"",p.lv?"Lv "+p.lv:"",p.title||""].filter(Boolean).join(", "))}${p.online?"":`, ${E(p.what||"부재중")}`}</div></div>`;
    const acts=document.createElement("div");acts.className="acts";
    if(p.x!=null&&window.__ui)acts.appendChild(btn("지도",()=>{close();if(__ui.focusAt)__ui.focusAt(p.x,p.z,1.2);else __ui.openMap();}));
    if(canB)acts.appendChild(btn(bl?"차단 풀기":"차단",()=>{try{N.block(p.id,!bl);bl?blockedLocal.delete(p.id):blockedLocal.add(p.id);toast(bl?`${p.name}님 차단을 풀었어요`:`${p.name}님을 차단했어요. 채팅, 이모트, 쪽지가 보이지 않아요`);}catch(_){toast("차단하지 못했어요");}rerender();}));
    if(canR)acts.appendChild(btn("신고",()=>reportForm(el,N,p)));
    el.appendChild(acts);rooms.appendChild(el);}
  if(off.length>30)rooms.insertAdjacentHTML("beforeend",`<p class="note">부재중 ${off.length-30}명 더 있어요.</p>`);
  /* 안전: 차단, 신고 안내(새 API가 있을 때만) */
  if(canB||canR){const s5=document.createElement("div");s5.className="gm-sec gm-safe";s5.innerHTML=`<h3>안전하게 함께하기</h3><ul>
    ${canB?"<li><b>차단</b>하면 그 사람의 채팅, 이모트, 쪽지가 나에게 보이지 않아요. 언제든 풀 수 있어요.</li>":""}
    ${canR?"<li><b>신고</b>는 운영자에게 전달돼요. 욕설, 도배, 실명, 개인정보 노출, 괴롭힘을 알려 주세요.</li>":""}
    <li>진짜 학번, 전화번호, 비밀번호는 채팅에 쓰지 마세요. 게임 학번은 가짜예요.</li></ul>`;colB.appendChild(s5);}}
function reportForm(el,N,p){if(el.querySelector(".gm-report"))return;const f=document.createElement("div");f.className="gm-report";
  const WHY=[["abuse","욕설, 괴롭힘"],["spam","도배, 광고"],["name","부적절한 이름"],["privacy","실명, 개인정보"],["cheat","부정 행위"],["etc","기타"]];
  f.innerHTML=`<div class="note">${E(p.name)}님을 신고하는 이유</div><div class="gm-whys">${WHY.map(([k,w])=>`<button type="button" data-w="${k}">${E(w)}</button>`).join("")}</div><input class="gm-rpm" maxlength="80" placeholder="덧붙일 말 (선택, 80자)">`;
  const rpm=f.querySelector(".gm-rpm");rpm.addEventListener("keydown",e=>e.stopPropagation());rpm.addEventListener("keyup",e=>e.stopPropagation());
  f.querySelectorAll("[data-w]").forEach(b=>b.onclick=e=>{e.stopPropagation();try{N.report(p.id,b.dataset.w,rpm.value.trim());toast("신고했어요. 운영자가 확인할게요");}catch(_){toast("신고하지 못했어요");}f.remove();});
  f.appendChild(btn("취소",()=>f.remove()));el.after(f);}
function roleName(id){const a=A();return a&&a.ROLES&&a.ROLES[id]?a.ROLES[id].icon+" "+a.ROLES[id].name:id;}

/* 저장: RPGSave가 있으면 그것, 없으면 rpg-more의 단일 저장을 슬롯으로 복사 */
const LEG="gwanak.rpg.v1",LSL=s=>"gwanak.slot."+s;
function legacyList(){const out=[];for(const s of ["auto","1","2","3"]){try{const j=JSON.parse(localStorage.getItem(s==="auto"?LEG:LSL(s))||"null");if(j)out.push({slot:s,role:j.role,lv:j.lv,savedAt:j.at,day:Math.floor((j.t||0)/1440)+1});}catch(_){}}return out;}
function doSave(sl){
  const S=SAVE();
  try{
    if(S&&S.save){
      if(S.save(sl))snd("coin");
      else if(!window.__rpg?.started)toast("아직 저장할 수 없어요. 역할을 먼저 고르세요");
      return;
    }
    const m=XM();
    if(!m||!m.snapshot){toast("아직 저장할 수 없어요. 역할을 먼저 고르세요");return;}
    m.snapshot();localStorage.setItem(LSL(sl),localStorage.getItem(LEG));
    snd("coin");toast(`${sl==="auto"?"자동":sl+"번"} 슬롯에 저장했어요`);
  }catch(e){toast("저장 공간이 모자라요");}
}
function doLoad(sl){const S=SAVE();try{if(S&&S.load){if(S.load(sl)){close();snd("good");}return;}
  const raw=localStorage.getItem(sl==="auto"?LEG:LSL(sl));const j=raw&&JSON.parse(raw);const m=XM();if(!j||!m||!m.restore){toast("불러올 수 없어요");return;}close();m.restore(j);snd("good");}catch(e){console.warn(e);toast("이 저장은 읽을 수 없어요");}}
function doDel(sl){
  const S=SAVE();let ok=false;
  try{if(S&&S.del)ok=S.del(sl)!==false;else{localStorage.removeItem(LSL(sl));ok=true;}}catch(_){}
  toast(ok?"지웠어요":L("이 슬롯을 지우지 못했어요","Couldn't delete this slot"));
}

/* ───── 키와 버튼 ───── */
let escWasOpen=false;
addEventListener("keydown",e=>{if(e.key==="Escape")escWasOpen=anyOpen()||!!menuEl||!!pauseEl||!!titleEl;},true);
addEventListener("keydown",e=>{if(!G)return;const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;const k=e.key.toLowerCase();
  if(e.key==="Escape"){if(menuEl){close();return;}if(pauseEl){resume();return;}if(titleEl)return;if(!escWasOpen&&!(G.SM&&G.SM.on))pause();return;}
  if(titleEl)return;
  if(e.key==="Tab"&&!e.altKey&&!e.ctrlKey&&!e.metaKey){if(menuEl&&menuEl.contains(t))return;e.preventDefault();menuEl?close():open(cur);return;}
  if(G.SM&&G.SM.on)return;
  const map={i:"bag",k:"skills",q:"quests"};if(map[k]&&!e.repeat){if(menuEl&&cur===map[k])close();else if(!anyOpen()||menuEl||pauseEl)open(map[k]);}});

const wait=setInterval(()=>{if(!(window.__g&&__g.P&&$("hud")))return;clearInterval(wait);G=__g;
  // 상태판 버튼: 메뉴
  const bt=document.querySelector("#hud .btns");if(bt&&!$("gm-btn")){const b=document.createElement("button");b.type="button";b.id="gm-btn";b.textContent="☰ 게임 메뉴";b.title="게임 메뉴 (Tab)";b.onclick=()=>open(cur);bt.prepend(b);}
  // 휴대폰 빠른 줄에도
  const addQ=()=>{const q=document.querySelector("#hud .ui-quick");if(q&&!$("gm-qbtn")){const b=document.createElement("button");b.type="button";b.id="gm-qbtn";b.className="ui-ico";b.textContent="🎒 가방";b.setAttribute("aria-label","게임 메뉴");b.onclick=()=>open("bag");q.insertBefore(b,q.children[1]||null);}};addQ();setTimeout(addQ,1500);
  if(!TEST){const go=()=>{if($("loading")&&!$("loading").hidden){setTimeout(go,300);return;}
    // 다른 모드 진행 이어하기로 새로 고친 뒤에는 시작 화면 없이 바로 이어 간다
    settled=true;let ac=null;try{ac=sessionStorage.getItem(AUTO_CONT);sessionStorage.removeItem(AUTO_CONT);}catch(_){}
    if(ac&&hasContinue()){hideTitle();continueLast();return;}
    if(!hasContinue()&&window.GwanakMode?._picked&&!/[?&]title=1/.test(location.search))titleAct("new");else showTitle();};go();}
},200);

window.GameMenu={open,close,pause,resume,title:showTitle,hideTitle,hasSave:()=>!TEST&&hasContinue(),get titleOn(){return !!titleEl},get settled(){return settled},get tab(){return cur},get isOpen(){return !!menuEl},tabs:TABS.map(t=>t.id),render:R};
})();
