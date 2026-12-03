/* 관악 통합 도감 & 몬스터 레이더 (codex-plus.js) — window.CodexPlus
   관악 몬스터 도감(#wl-dex)과 캠퍼스 전체 수집 도감(전설, 별자리, 미식 도장, 동아리 스킬, 명장면 화첩)을 한층 편리하고 재미있게 업그레이드하는 쉬는 틈 모듈.
   - 몬스터 도감(#wl-dex) 강화:
     1) '🐾 지금 이 자리 몬스터 수색!' 버튼 (Wild.searchHere 연동, 15초 쿨타임, 미등록/유인 몬스터 우선 즉시 소환)
     2) 실시간 검색창 + 상태 필터 칩(전체 / 지금 출현 / 등록 / 미등록 만남 / 미발견 / 반짝이)
     3) 몬스터별 '🎯 유인 (5분)' 버튼 + 만난 몬스터의 '🧭 서식지 가기'(자동 길 안내) + '📍 지금 출현 가능' 배지
     4) 도감 등록 마일스톤 보상 상자 6단계(5/15/30/50/70/87종 달성 시 관악페이와 경험치 수령)
     5) 상단 통합 도감 전환 바로 전설, 별자리, 미식 도장, 동아리 스킬, 화첩까지 원클릭 이동
   - 통합 관악 백과사전 허브(CodexPlus.openHub): 6대 수집 콘텐츠 전체 진행률(%) 한눈에 보기 + 바로 수색.
   저장: localStorage gwanak-codexplus-v1 + RPGSave.register("codexplus"). ?codexplus=0 끄기.
   API: window.CodexPlus = { ready, off, MILESTONES, LANDMARK_OF, openHub, enhanceDex, claimMilestone, getStats, S } */
(function(){
"use strict";
if(window.CodexPlus)return;
const API=window.CodexPlus={ready:false};
if(typeof document==="undefined"||/[?&]codexplus=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("codex-plus.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("codexplus",()=>({v:1,claimed:{},searches:0,lures:0}));
const S=()=>ST.S;API.S=S;
K.cap("codexplus",{label:L("관악 도감 보상","Gwanak Codex Rewards"),xp:250,money:30000,rep:8,free:6});

const MILESTONES=[
 {id:"m5",n:5,xp:45,pay:3000,rep:1,t:L("입문 수집가 상자 (5종)","Starter Collector Chest (5)")},
 {id:"m15",n:15,xp:80,pay:5000,rep:2,t:L("캠퍼스 탐험가 상자 (15종)","Campus Explorer Chest (15)")},
 {id:"m30",n:30,xp:120,pay:8000,rep:2,t:L("관악 박물학자 상자 (30종)","Gwanak Naturalist Chest (30)")},
 {id:"m50",n:50,xp:160,pay:12000,rep:3,t:L("전설의 추적자 상자 (50종)","Legendary Tracker Chest (50)")},
 {id:"m70",n:70,xp:200,pay:18000,rep:4,t:L("관악 백과 마스터 상자 (70종)","Encyclopedia Master Chest (70)")},
 {id:"m87",n:87,xp:300,pay:30000,rep:6,t:L("완전 도감 정복 상자 (87종)","Complete Codex Crown Chest (87)")}
];
API.MILESTONES=MILESTONES;

// 만난 몬스터의 대표 서식지 랜드마크 매핑 (Wild.ptOf 키)
const LANDMARK_OF={
 hill:"301",jumper:"중도",squirrel:"버들골",mosq:"버들골",duck:"자하연",vend:"301",xbox:"302",
 aplus:"중도",blossom:"자하연",printer:"중도",cutlet:"학관",bus:"정문",pigeon:"학관",
 balloon:"버들골",f_sha:"정문",f_brush:"자하연",f_haetae:"버들골",f_lux:"중도",
 f_grass:"행정관",f_worm:"규장각",f_drop:"301",f_carp:"자하연",f_plaster:"51",
 f_rice:"학관",f_cloud:"자운암",f_chime:"자운암",f_cairn:"자운암",f_lantern:"자운암",
 jstairs:"자운암",jsun:"자운암",eggrun:"301",f_zelkova:"정문",m_bat:"중도",
 m_octo:"중도",m_bug:"301",m_golem:"자운암",m_return:"중도",m_metro:"53",
 tomato:"200",wetpaint:"50",m_gains:"71",due:"중도",idcard:"중도"
};
API.LANDMARK_OF=LANDMARK_OF;

let searchQ="",statusFilter="all",showMiles=false,enhancing=false,obs=null;

function css(){
  if($("cp-css"))return;
  const s=document.createElement("style");s.id="cp-css";
  s.textContent=`
.cp-nav{display:flex;gap:5px;flex-wrap:wrap;margin:0 0 10px;padding-bottom:8px;border-bottom:1px solid #d9dccf}
.cp-nav button{font:inherit;font-size:12px;font-weight:600;padding:4px 9px;border-radius:12px;border:1px solid #b5c0c9;background:#fff;color:#1d2730;cursor:pointer}
.cp-nav button.on{background:#2c3b46;color:#fff;border-color:#2c3b46}
.cp-nav button:hover{background:#eef3f7}.cp-nav button.on:hover{background:#2c3b46}
.cp-radar{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin:8px 0 10px;padding:9px 11px;border-radius:10px;background:linear-gradient(135deg,#e8f7ee,#edf6ff);border:1.5px solid #5bb07a}
.cp-radar .cp-go{font:inherit;font-size:13px;font-weight:700;padding:6px 13px;border-radius:10px;border:0;background:#2f8f53;color:#fff;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.15)}
.cp-radar .cp-go:hover{background:#267844}
.cp-radar .cp-mb{font:inherit;font-size:12.5px;font-weight:700;padding:6px 11px;border-radius:10px;border:1.5px solid #c99a2e;background:#fff6d6;color:#5c4209;cursor:pointer}
.cp-radar .cp-lure{font-size:12px;color:#2c3b46;font-weight:600}
.cp-miles{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;margin:0 0 10px;padding:8px;border-radius:10px;background:#fff9e6;border:1px solid #e6cf8b}
.cp-mc{padding:7px 9px;border-radius:8px;background:#fff;border:1px solid #dfd3aa;font-size:12px}
.cp-mc.done{background:#eef9f0;border-color:#88c999}
.cp-mc button{margin-top:4px;font:inherit;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:8px;border:0;background:#d98b1a;color:#fff;cursor:pointer}
.cp-tools{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0 8px}
.cp-tools input{flex:1;min-width:150px;font:inherit;font-size:12.5px;padding:5px 9px;border-radius:10px;border:1.5px solid #9eb0bd;background:#fff;color:#1d2730}
.cp-chips{display:flex;gap:4px;flex-wrap:wrap}
.cp-chips button{font:inherit;font-size:11.5px;padding:3px 8px;border-radius:12px;border:1px solid #b5c0c9;background:#fff;color:#1d2730;cursor:pointer}
.cp-chips button.on{background:#3d5a80;color:#fff;border-color:#3d5a80}
.cp-ent-act{display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-top:6px;padding-top:5px;border-top:1px dashed #d8ddd0}
.cp-ent-act button{font:inherit;font-size:11px;font-weight:600;padding:3px 8px;border-radius:8px;border:1px solid #8fa3b0;background:#f5f8fa;color:#1d2730;cursor:pointer}
.cp-ent-act button:hover{background:#ffe9a8;border-color:#c99a2e}
.cp-ent-act button.lured{background:#ffe599;border-color:#b8860b}
.cp-now{display:inline-block;font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:8px;background:#dff5e6;color:#1f6e3c}
.cp-tags{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}
.cp-wk{display:inline-block;font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:7px;background:#fff0d6;color:#8a4f00;border:1px solid #e2bc78}
.cp-rs{display:inline-block;font-size:10.5px;font-weight:600;padding:1px 6px;border-radius:7px;background:#edf2f7;color:#4a5568;border:1px solid #cbd5e0}
.cp-hub{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:8px 0}
@media (max-width:520px){.cp-hub{grid-template-columns:1fr}}
.cp-hcard{padding:9px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);text-align:left;color:inherit;cursor:pointer}
.cp-hcard:hover{border-color:#ffd166}
.cp-hbar{height:6px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden;margin:5px 0 2px}
.cp-hbar i{display:block;height:100%;background:linear-gradient(90deg,#52c788,#ffd166)}`;
  document.head.appendChild(s);
}

const STAT_LBL={
  STA:L("근성(STA)","Grit (STA)"),
  INT:L("논리(INT)","Logic (INT)"),
  CHA:L("친화(CHA)","Charm (CHA)"),
  LUK:L("재치(LUK)","Wit (LUK)")
};

/* ───────── 마일스톤 보상 수령 ───────── */
function claimMilestone(id){
  const W=window.Wild;if(!W)return false;
  const m=MILESTONES.find(x=>x.id===id);if(!m)return false;
  const regN=Object.keys(W.S.reg||{}).length;
  const st=S();
  if(st.claimed[id]||regN<m.n)return false;
  st.claimed[id]=1;ST.save();
  const got=K.grant("codexplus","mile_"+id,{xp:m.xp,money:m.pay,rep:m.rep,why:m.t});
  K.snd("levelup");
  K.toast(`🎁 ${tr(m.t)} (${K.gotTxt(got)})`);
  enhanceDex();
  return true;
}
API.claimMilestone=claimMilestone;

/* ───────── 전체 7대 수집 도감 통계 ───────── */
function getStats(){
  const W=window.Wild;
  const wildReg=W?Object.keys(W.S.reg||{}).length:0;
  const wildTot=W?W.WILD.length:87;
  const lgDone=T(()=>Object.keys(window.Legends.S.done||{}).length,0);
  const lgTot=T(()=>window.Legends.L.legends.length,0);
  const eggDone=T(()=>Object.keys(window.Legends.S.eggs||{}).length,0);
  const eggTot=T(()=>window.Legends.L.eggs.length,0);
  const starDone=T(()=>Object.keys(window.Stargaze.S().found||{}).length,0);
  const starTot=T(()=>window.Stargaze.CONSTS.length,8);
  const stampDone=T(()=>Object.keys(window.CafeBarista.S().stamps||{}).length,0);
  const stampTot=T(()=>window.CafeBarista.SPOTS.length,6);
  const csDone=T(()=>Object.keys(window.ClubSkills.S().byClub||{}).length,0);
  const csTot=T(()=>Object.keys(window.ClubSkills.CLUB_SK||{}).length,35);
  const jdSt=T(()=>window.JobDepth&&JobDepth.getMasteryStats(),null);
  const jobDone=jdSt?jdSt.played:0;
  const jobTot=jdSt?jdSt.total:38;
  const maSt=T(()=>window.MonsterArena&&MonsterArena.getStats(),null);
  const arenaDone=maSt?maSt.cleared:0;
  const arenaTot=maSt?maSt.total:6;
  const gbSt=T(()=>window.GwanakBrew&&GwanakBrew.getStats(),null);
  const brewDone=gbSt?gbSt.unique:0;
  const brewTot=gbSt?gbSt.maxUnique:8;
  const artTot=T(()=>window.Chuno.ART.length,13);
  const got=wildReg+lgDone+eggDone+starDone+stampDone+csDone+jobDone+arenaDone+brewDone;
  const tot=Math.max(1,wildTot+lgTot+eggTot+starTot+stampTot+csTot+jobTot+arenaTot+brewTot);
  return {
    pct:Math.round(got/tot*100),
    wild:[wildReg,wildTot],
    legends:[lgDone+eggDone,lgTot+eggTot],
    stars:[starDone,starTot],
    stamps:[stampDone,stampTot],
    clubs:[csDone,csTot],
    jobs:[jobDone,jobTot],
    arena:[arenaDone,arenaTot],
    brew:[brewDone,brewTot],
    art:[artTot,artTot]
  };
}
API.getStats=getStats;

/* ───────── 필터링 적용 ───────── */
function applyFilter(book,hereSet){
  const W=window.Wild;if(!W||!book)return;
  const q=searchQ.trim().toLowerCase();
  const ents=book.querySelectorAll(".wl-ent[data-wid]");
  ents.forEach(el=>{
    const id=el.dataset.wid,w=W.BY[id];if(!w)return;
    const seen=!!W.S.seen[id],reg=!!W.S.reg[id],shiny=!!W.S.shiny[id],isHere=hereSet.has(id);
    let ok=true;
    if(statusFilter==="here")ok=isHere;
    else if(statusFilter==="reg")ok=reg;
    else if(statusFilter==="seen")ok=seen&&!reg;
    else if(statusFilter==="unseen")ok=!seen;
    else if(statusFilter==="shiny")ok=shiny;
    if(ok&&q){
      const hay=(seen?w.n+" "+w.hint+" "+(w.d||"")+" "+(w.weak||"")+" "+(STAT_LBL[w.weak]||""):"")+" "+(W.CLUE[id]||"")+" "+(el.textContent||"");
      ok=hay.toLowerCase().includes(q);
    }
    el.style.display=ok?"":"none";
  });
}

/* ───────── #wl-dex 강화 ───────── */
function enhanceDex(){
  const W=window.Wild,G=K.G(),d=$("wl-dex");
  if(!W||!d||d.hidden||enhancing)return;
  const book=d.querySelector(".wl-book");if(!book)return;
  enhancing=true;
  try{
    css();
    // 기존 주입 노드 정리
    book.querySelectorAll(".cp-nav,.cp-radar,.cp-miles,.cp-tools,.cp-ent-act,.cp-now,.cp-tags").forEach(x=>x.remove());

    const regN=Object.keys(W.S.reg||{}).length;
    const st=S();
    const claimable=MILESTONES.filter(m=>regN>=m.n&&!st.claimed[m.id]).length;
    const hereList=T(()=>W.here(),[]);
    const hereSet=new Set(hereList.map(w=>w.id));
    const lu=T(()=>W.getLure(),null);

    // 1) 상단 통합 도감 전환 바
    const nav=document.createElement("div");nav.className="cp-nav";
    const mkNav=(lbl,fn,on)=>{const b=document.createElement("button");b.type="button";if(on)b.className="on";b.textContent=tr(lbl);b.onclick=fn;nav.appendChild(b);};
    mkNav(L("🌿 몬스터 ({#}/{#})","🌿 Monsters ({#}/{#})",regN,W.WILD.length),()=>{},true);
    if(window.JobDepth&&JobDepth.openDossier)mkNav(L("💼 38직업","💼 38 Jobs"),()=>{W.closeDex();JobDepth.openDossier();});
    if(window.Legends&&Legends.open)mkNav(L("🌙 전설 도감","🌙 Legends"),()=>{W.closeDex();Legends.open();});
    if(window.Stargaze&&Stargaze.openCodex)mkNav(L("🔭 별자리","🔭 Stars"),()=>{W.closeDex();Stargaze.openCodex(null);});
    if(window.CafeBarista&&CafeBarista.openStampBook)mkNav(L("🗺️ 미식 도장","🗺️ Gourmet"),()=>{W.closeDex();CafeBarista.openStampBook(null);});
    if(window.ClubSkills&&ClubSkills.openGuide)mkNav(L("⚡ 동아리 스킬","⚡ Club Skills"),()=>{W.closeDex();ClubSkills.openGuide("mine",null);});
    if(window.Chuno&&Chuno.openGallery)mkNav(L("🖼️ 명장면 화첩","🖼️ Gallery"),()=>{W.closeDex();Chuno.openGallery(null,null);});
    if(window.MonsterArena&&MonsterArena.openHub)mkNav(L("🏟️ 보스 아레나","🏟️ Boss Arena"),()=>{W.closeDex();MonsterArena.openHub(null);});
    if(window.GwanakBrew&&GwanakBrew.openHub)mkNav(L("🫖 약수 다실","🫖 Tea House"),()=>{W.closeDex();GwanakBrew.openHub(null);});
    mkNav(L("📊 통합 현황","📊 Overview"),()=>{W.closeDex();openHub();});
    const h3=book.querySelector("h3");
    if(h3)book.insertBefore(nav,h3);else book.prepend(nav);

    // 2) 실시간 몬스터 수색 & 마일스톤 보상 바
    const radar=document.createElement("div");radar.className="cp-radar";
    const lureTxt=lu&&W.BY[lu.id]
      ?L("🎯 유인 중: {s} ({#}초)","🎯 Luring: {s} ({#}s)",W.BY[lu.id].n,Math.max(1,Math.ceil((lu.until-performance.now())/1000)))
      :L("지금 이 자리에서 바로 만날 수 있는 몬스터 {#}종","{#} local species active right here",hereList.length);
    radar.innerHTML=`<button type="button" class="cp-go" id="cpSearch">${E(L("🐾 지금 이 자리 몬스터 수색!","🐾 Search Here Now!"))}</button>
      <button type="button" class="cp-mb" id="cpMileBtn">${claimable?E(L("🎁 도감 보상 받기 ({#})!","🎁 Claim Codex Rewards ({#})!",claimable)):E(L("🏆 도감 보상 ({#}/6)","🏆 Codex Rewards ({#}/6)",Object.keys(st.claimed).length))}</button>
      <span class="cp-lure">${E(lureTxt)}</span>`;
    const freqEl=book.querySelector(".wl-freq");
    if(freqEl)freqEl.after(radar);else book.appendChild(radar);

    const sBtn=radar.querySelector("#cpSearch");
    if(sBtn)sBtn.onclick=()=>{
      W.closeDex();
      const m=W.searchHere();
      if(m){st.searches++;ST.save();}
    };
    const mBtn=radar.querySelector("#cpMileBtn");
    if(mBtn)mBtn.onclick=()=>{showMiles=!showMiles;enhanceDex();};

    // 3) 도감 달성 마일스톤 보상 상자 (펼쳤거나 수령 가능할 때 표시)
    if(showMiles||claimable>0){
      const mb=document.createElement("div");mb.className="cp-miles";
      mb.innerHTML=MILESTONES.map(m=>{
        const got=!!st.claimed[m.id],can=regN>=m.n&&!got;
        return `<div class="cp-mc ${got?"done":""}"><b>${got?"✅ ":can?"🎁 ":"🔒 "}${E(m.t)}</b><br><small>${E(L("보상: {s}원, +{s} XP","Reward: {s} won, +{s} XP",m.pay.toLocaleString(),m.xp))}</small>${can?`<br><button type="button" data-cm="${m.id}">${E(L("보상 받기","Claim"))}</button>`:""}</div>`;
      }).join("");
      radar.after(mb);
      mb.querySelectorAll("[data-cm]").forEach(b=>b.onclick=()=>claimMilestone(b.dataset.cm));
    }

    // 4) 검색창 + 상태 필터 칩 (.wl-tabs 바로 위, .wl-tabs 개수는 건드리지 않음)
    const tools=document.createElement("div");tools.className="cp-tools";
    const filters=[
      ["all",L("전체","All")],
      ["here",L("📍 지금 출현","📍 Here Now")],
      ["reg",L("✅ 등록","✅ Registered")],
      ["seen",L("👀 미등록 만남","👀 Seen Only")],
      ["unseen",L("❓ 미발견","❓ Undiscovered")],
      ["shiny",L("✨ 반짝이","✨ Shiny")]
    ];
    tools.innerHTML=`<input type="search" id="cpQ" placeholder="${E(L("이름, 소문, 약점 검색... (F 또는 /)","Search name, clue, weakness... (F or /)"))} " value="${E(searchQ)}">
      <div class="cp-chips">${filters.map(([k,l])=>`<button type="button" data-sf="${k}" class="${statusFilter===k?"on":""}">${E(l)}</button>`).join("")}</div>`;
    const tabsEl=book.querySelector(".wl-tabs");
    if(tabsEl)tabsEl.before(tools);else radar.after(tools);
    const qIn=tools.querySelector("#cpQ");
    if(qIn)qIn.oninput=()=>{searchQ=qIn.value;applyFilter(book,hereSet);};
    tools.querySelectorAll("[data-sf]").forEach(b=>b.onclick=()=>{
      statusFilter=b.dataset.sf;
      tools.querySelectorAll("[data-sf]").forEach(x=>x.classList.toggle("on",x.dataset.sf===statusFilter));
      applyFilter(book,hereSet);
    });

    // 5) 몬스터 카드별 지금 출현 배지 + 약점/저항 전투 뱃지 + 유인 + 길 안내 버튼
    book.querySelectorAll(".wl-ent[data-wid]").forEach(el=>{
      const id=el.dataset.wid,w=W.BY[id];if(!w)return;
      const seen=!!W.S.seen[id],reg=!!W.S.reg[id],isHere=hereSet.has(id),isLured=!!(lu&&lu.id===id);
      if(isHere){
        const hd=el.querySelector(".hd");
        if(hd){const sp=document.createElement("span");sp.className="cp-now";sp.textContent=tr(L("📍 지금 출현","📍 Active"));hd.appendChild(sp);}
      }
      if((seen||reg)&&(w.weak||w.res)){
        const tg=document.createElement("div");tg.className="cp-tags";
        if(w.weak&&STAT_LBL[w.weak]){
          const s1=document.createElement("span");s1.className="cp-wk";
          s1.textContent="⚡ "+tr(L("약점: {s}","Weak: {s}",tr(STAT_LBL[w.weak])));
          tg.appendChild(s1);
        }
        if(w.res&&STAT_LBL[w.res]){
          const s2=document.createElement("span");s2.className="cp-rs";
          s2.textContent="🛡️ "+tr(L("저항: {s}","Resist: {s}",tr(STAT_LBL[w.res])));
          tg.appendChild(s2);
        }
        el.appendChild(tg);
      }
      if(seen||isHere){
        const act=document.createElement("div");act.className="cp-ent-act";
        const lb=document.createElement("button");lb.type="button";if(isLured)lb.className="lured";
        lb.textContent=tr(isLured?L("🎯 유인 중","🎯 Luring"):L("🎯 유인 (5분)","🎯 Lure (5m)"));
        lb.onclick=()=>{
          W.setLure(id,300);st.lures++;ST.save();K.snd("good");
          K.toast(L("🎯 {s} 유인 시작! 5분 동안 훨씬 잘 나타납니다.","🎯 Luring {s}! Much higher encounter rate for 5 min.",seen?w.n:L("이 자리의 낯선 몬스터","this local mystery monster")));
          enhanceDex();
        };
        act.appendChild(lb);

        const lmKey=seen&&LANDMARK_OF[id];
        if(lmKey&&G&&G.walkTo){
          const pt=T(()=>W.ptOf(lmKey),null);
          if(pt){
            const wb=document.createElement("button");wb.type="button";
            wb.textContent=tr(L("🧭 출현 장소로 이동","🧭 Walk to Spot"));
            wb.onclick=()=>{
              W.closeDex();W.setLure(id,300);
              try{G.walkTo(pt[0],pt[1],null);}catch(_){}
              K.toast(L("🧭 {s} 출현 장소({s})로 향합니다!","🧭 Heading to {s}'s spot ({s})!",w.n,lmKey));
            };
            act.appendChild(wb);
          }
        }
        if(reg&&window.MonsterArena&&MonsterArena.setPartner){
          const isP=T(()=>MonsterArena.S().partner===id,false);
          const pb=document.createElement("button");pb.type="button";if(isP)pb.className="lured";
          pb.textContent=tr(isP?L("⭐ 현재 파트너","⭐ Active Partner"):L("⭐ 파트너 지정","⭐ Set Partner"));
          pb.onclick=()=>{if(MonsterArena.setPartner(id))enhanceDex();};
          act.appendChild(pb);
        }
        el.appendChild(act);
      }
    });

    applyFilter(book,hereSet);
  }finally{enhancing=false;}
}
API.enhanceDex=enhanceDex;

/* ───────── 도감 검색 단축키 (F 또는 /) ───────── */
if(typeof addEventListener==="function"){
  addEventListener("keydown",e=>{
    const d=$("wl-dex");if(!d||d.hidden)return;
    const tg=e.target&&e.target.tagName;if(/INPUT|TEXTAREA|SELECT/.test(tg||""))return;
    if(e.key==="/"||e.key==="f"||e.key==="F"){
      const q=$("cpQ");if(q){e.preventDefault();q.focus();q.select&&q.select();}
    }
  });
}

/* ───────── 관악 통합 도감 허브 카드 (9대 도감) ───────── */
function openHub(){
  const G=K.G(),W=window.Wild;if(!G)return;css();
  const s=getStats();
  const card=(ic,t,a,b,k)=>{
    const pct=Math.min(100,Math.round(a/Math.max(1,b)*100));
    return `<button type="button" class="cp-hcard" data-open="${k}"><b>${ic} ${E(t)}</b> <small>(${a}/${b})</small><div class="cp-hbar"><i style="width:${pct}%"></i></div><small>${pct}%</small></button>`;
  };
  const html=`<p class="note">${E(L("캠퍼스의 9대 수집 도감을 한곳에서 확인하고, 지금 서 있는 자리에서 바로 몬스터를 수색해 보세요!","Track all 9 collections across Gwanak Campus in one place, and scan your current spot for wild monsters!"))}</p>
    <div class="cp-hub">
      ${card("🌿",L("관악 몬스터 도감","Gwanak Monster Codex"),s.wild[0],s.wild[1],"wild")}
      ${card("💼",L("38직업 마스터리 도감","38-Job Mastery Codex"),s.jobs[0],s.jobs[1],"jobs")}
      ${card("🏟️",L("몬스터 아레나 시련","Monster Arena Trials"),s.arena[0],s.arena[1],"arena")}
      ${card("🫖",L("관악 약수 다실 레시피","Gwanak Tea Recipes"),s.brew[0],s.brew[1],"brew")}
      ${card("🌙",L("전설 & 이스터에그","Legends & Easter Eggs"),s.legends[0],s.legends[1],"legends")}
      ${card("🔭",L("별자리 관측 도감","Star Atlas"),s.stars[0],s.stars[1],"stars")}
      ${card("🗺️",L("관악 미식 도장판","Gourmet Stamp Book"),s.stamps[0],s.stamps[1],"stamps")}
      ${card("⚡",L("동아리 특수 스킬","Club Special Skills"),s.clubs[0],s.clubs[1],"clubs")}
      ${card("🖼️",L("관악 명장면 화첩","Story Art Gallery"),s.art[0],s.art[1],"art")}
    </div>`;
  G.cardOpen("📚 "+L("관악 통합 도감","Gwanak Master Encyclopedia"),L("전체 수집 완성도 {#}%","Overall Completion {#}%",s.pct),html);
  const cb=$("cbody");
  if(cb)cb.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{
    const k=b.dataset.open;G.closeCard();
    if(k==="wild"&&W)W.openDex();
    else if(k==="jobs"&&window.JobDepth&&JobDepth.openDossier)JobDepth.openDossier();
    else if(k==="arena"&&window.MonsterArena&&MonsterArena.openHub)MonsterArena.openHub(null);
    else if(k==="brew"&&window.GwanakBrew&&GwanakBrew.openHub)GwanakBrew.openHub(null);
    else if(k==="legends"&&window.Legends&&Legends.open)Legends.open();
    else if(k==="stars"&&window.Stargaze&&Stargaze.openCodex)Stargaze.openCodex(null);
    else if(k==="stamps"&&window.CafeBarista&&CafeBarista.openStampBook)CafeBarista.openStampBook(null);
    else if(k==="clubs"&&window.ClubSkills&&ClubSkills.openGuide)ClubSkills.openGuide("mine",null);
    else if(k==="art"&&window.Chuno&&Chuno.openGallery)Chuno.openGallery(null,null);
  });
  if(W)G.act(L("🐾 지금 이 자리 몬스터 수색!","🐾 Search Here for Monsters!"),()=>{G.closeCard();const m=W.searchHere();if(m){S().searches++;ST.save();}},true);
  if(window.MonsterArena&&MonsterArena.openHub)G.act(L("🏟️ 몬스터 아레나 & 파트너","🏟️ Monster Arena & Partner"),()=>{G.closeCard();MonsterArena.openHub(null);});
  if(W)G.act(L("🌿 몬스터 도감 바로 열기 (Y)","🌿 Open Monster Codex (Y)"),()=>{G.closeCard();W.openDex();});
  G.act(L("닫기","Close"),G.closeCard);
}
API.openHub=openHub;

/* ───────── 부팅 & #wl-dex 자동 감지 연결 ───────── */
function hookWild(){
  const W=window.Wild;if(!W||W._cpHooked)return false;
  W._cpHooked=1;
  const origOpen=W.openDex;
  W.openDex=function(){
    const r=origOpen.apply(this,arguments);
    try{
      enhanceDex();
      const d=$("wl-dex");
      if(d&&!obs&&typeof MutationObserver==="function"){
        obs=new MutationObserver(()=>{if(!enhancing&&!d.hidden)enhanceDex();});
        obs.observe(d,{childList:true});
      }
    }catch(e){console.warn("[codexplus] dex",e);}
    return r;
  };
  return true;
}

K.ready(()=>{
  let n=0;
  (function waitW(){if(hookWild()||n++>60)return;setTimeout(waitW,250);})();

  K.entry("codexplus",{
    icon:"📚",
    label:L("통합 도감 & 몬스터 수색","Master Codex & Radar"),
    sub:L("전체 9대 도감 현황, 지금 자리 몬스터 수색, 도감 보상 상자","All 9 codexes, instant monster search & codex rewards"),
    fn:()=>openHub(),
    badge:()=>`${getStats().pct}%`
  });

  API.ready=true;
  console.log("[CODEXPLUS] ready");
});
})();
