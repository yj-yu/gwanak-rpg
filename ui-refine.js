/* 화면 다듬기 (ui-refine.js) — 2026-12-07
   여러 모듈이 따로 붙인 HUD를 한 가지 모양으로 맞춘다. 다른 모듈 파일은 고치지 않고, 맨 마지막에 CSS를 덮고 아이콘만 바꾼다.

   원칙
   1. 패널 모양은 하나: 같은 바탕, 같은 테두리, 같은 둥글기(14px), 같은 그림자.
   2. 창 손잡이(⠿), 최소화(—), 닫기(✕), 접기(▾) 같은 창 관리 단추는 평소에 숨기고, 마우스를 올리거나 키보드로 들어가면 보인다.
      (휴대폰은 원래대로. 배치 편집 F2와 '더보기 › 화면 패널'은 그대로 쓴다)
   3. 아이콘은 한 벌: 아래 행동 줄과 오른쪽 이동 단추의 이모지를 같은 굵기의 선 아이콘으로 바꾼다.
   4. 단축키 글자는 평소에 숨기고, 행동 줄에 마우스를 올렸을 때만 보인다(툴팁과 F1 도움말에는 늘 있다).
   5. 같은 일을 하는 단추는 한 곳에만: 도움말은 F1과 더보기 안으로, 게임 속도는 더보기와 [ ] 0 키로.
   6. 화면 글에는 가운뎃점을 쓰지 않는다: 길안내 줄의 「845m · 뛰어서 7분」을 「845m, 뛰어서 7분」으로.
   ?refine=0 이면 끈다(비교용). */
(()=>{
if(/[?&]refine=0\b/.test(location.search))return;
const $=id=>document.getElementById(id);

/* 선 아이콘: 24×24, stroke 1.8, currentColor */
const P={
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  map:'<path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  quest:'<path d="M6 21V4"/><path d="M6 4h11l-2 4 2 4H6"/>',
  bag:'<path d="M5 9h14l-1 11H6z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
  rank:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8.5 20h7M10 17h4"/>',
  today:'<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/><path d="M8.5 14h3"/>',
  note:'<path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14.5a1 1 0 0 1-1 1H6z"/><path d="M6 3.5v17M9.5 8h6M9.5 11.5h6"/>',
  more:'<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
  help:'<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.4"/><circle cx="12" cy="16.8" r=".6"/>',
  bike:'<circle cx="5.5" cy="16" r="3.6"/><circle cx="18.5" cy="16" r="3.6"/><path d="M18.5 16 15 5h-3M16.5 9H9l-3.5 7H12l4.5-7M12 16 8 7H6"/>',
  park:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M10 17V7h3a3 3 0 0 1 0 6h-3"/>',
  scoot:'<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M8.2 18h7.6M15 5h2.5l1 1M16.5 5l1.5 13"/>',
  taxi:'<path d="M4.5 16.5v-3.5l1.8-4.5h11.4l1.8 4.5v3.5z"/><path d="M4.5 13h15"/><path d="M10 8.5l.6-2.5h2.8l.6 2.5"/><path d="M6.5 16.5v2M17.5 16.5v2"/>',
  car:'<path d="M3.5 15.5V13l2.2-5h12.6l2.2 5v2.5z"/><circle cx="7.5" cy="15.5" r="1.8"/><circle cx="16.5" cy="15.5" r="1.8"/><path d="M6 13h12"/>',
  play:'<path d="M8 5.5v13l10.5-6.5z"/>',
  stop:'<rect x="7" y="7" width="10" height="10" rx="1.5"/>',
  wheel:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3.5v6.3M12 14.2v6.3M3.5 12h6.3M14.2 12h6.3"/>',
  bulb:'<path d="M9 17.5h6M10 20.5h4"/><path d="M8.5 14.5A6 6 0 1 1 15.5 14.5c-.6.5-1 1.3-1 2.2v.8h-5v-.8c0-.9-.4-1.7-1-2.2z"/>',
  walk:'<circle cx="13" cy="4.5" r="1.6"/><path d="M10 21l2-6 2.5 2v4M12 15l-.5-5 3 2.5 3 .5M11.5 10l-3 1.5-1.5 3"/>',
  bus:'<rect x="5" y="3.5" width="14" height="14" rx="2.5"/><path d="M5 11h14M8 17.5v2.5M16 17.5v2.5"/><circle cx="8.5" cy="14.3" r=".6"/><circle cx="15.5" cy="14.3" r=".6"/>',
  spark:'<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8z"/>',
  book:'<path d="M4 5.5A2 2 0 0 1 6 4h5v15H6a2 2 0 0 0-2 1.5z"/><path d="M20 5.5A2 2 0 0 0 18 4h-5v15h5a2 2 0 0 1 2 1.5z"/>',
  compass:'<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  bolt:'<path d="M13 3.5 6 13h5l-1 7.5 7-9.5h-5z"/>',
  target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
  cap:'<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5V16c1.5 1.5 3.5 2 5.5 2s4-.5 5.5-2v-4.5M21.5 9.5v5"/>',
  bell:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5h4"/>'
};
const svg=k=>`<svg class="rf-i" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg>`;
const BAR={"hx-menu":"menu","hx-map":"map","hx-quest":"quest","hx-bag":"bag","hx-rank":"rank","hx-today":"today","hx-side":"note","hx-more-btn":"more","hx-help-btn":"help"};
const RAIL={"hx-auto":"play","hx-scoot":"scoot","hx-taxi":"taxi","hx-vh":"car","hx-wheelb":"wheel"};

const CSS=`
/* 4차: 알림은 가장 새 것 두 개만(휴대폰은 하나) */
html body #nt-stack>.nt-t:nth-last-child(n+3){display:none!important}

/* 3차: 이모지 머리표 자리 선 아이콘, 직업 몸짓 줄은 한 덩어리 도구줄로, 기술 줄은 내용만큼 */
.rf-ei{display:inline-flex;vertical-align:-3px;margin-right:4px;color:var(--rf-dim)}.rf-ei .rf-i{width:15px;height:15px}
#qn-tracker .rf-ei{color:#cfd8df}#hx-now .rf-ei,#tour-flash .rf-ei{color:#f0b33a}
.qmodes .qm .mi .rf-i,.qmodes .qm>.rf-i{width:18px;height:18px}
html body .ja-bar.nb{display:inline-flex!important;gap:2px!important;padding:3px!important;background:var(--rf-bg)!important;border:1px solid var(--rf-line)!important;border-radius:12px!important;box-shadow:var(--rf-sh)}
html body .ja-bar.nb button{background:transparent!important;border:0!important;border-radius:9px!important;filter:saturate(.8);opacity:.85}
html body .ja-bar.nb button:hover,html body .ja-bar.nb button.on{background:#ffffff14!important;opacity:1;filter:none}
html body .ja-bar.nb .sep{width:1px;align-self:stretch;margin:4px 2px;background:var(--rf-line)}
html body #sk-bar{width:auto!important;min-width:0!important}

:root{--rf-bg:#141d26e6;--rf-bg2:#1b2733;--rf-line:#ffffff1a;--rf-line2:#ffffff2e;--rf-r:14px;--rf-sh:0 8px 28px #0006;--rf-dim:#9aa7b2}
/* 1. 패널 모양 하나로 */
html body #hud,html body #pn-mini,html body #qn-tracker,html body #hx-now,html body #hx-bar,html body #hint,html body #side,html body #card{background:var(--rf-bg)!important;border:1px solid var(--rf-line)!important;box-shadow:var(--rf-sh)!important}
html body #hud,html body #pn-mini,html body #qn-tracker,html body #side,html body #card{border-radius:var(--rf-r)!important}
html body #hx-bar{border-radius:18px!important}
html body #hx-now,html body #hint{border-radius:999px!important}
@media (hover:hover) and (pointer:fine){
 html body #hud,html body #pn-mini,html body #qn-tracker,html body #hx-now,html body #hx-bar,html body #hint{-webkit-backdrop-filter:blur(10px) saturate(1.2);backdrop-filter:blur(10px) saturate(1.2);background:#141d26cc!important}
}

/* 2. 창 관리 단추는 올렸을 때만 (데스크톱) */
@media (hover:hover) and (pointer:fine){
 body:not(.pn-edit) .pn:not(.pn-min) .pn-ctl,
 body:not(.pn-edit) .pn .pn-grip,
 body:not(.pn-edit) #hud .ui-fold,
 body:not(.pn-edit) #qn-tracker .qh .qs,
 body:not(.pn-edit) #qn-tracker .qh .qf{opacity:0;transition:opacity .15s ease;pointer-events:none}
 body:not(.pn-edit) .pn:not(.pn-min):is(:hover,:focus-within) .pn-ctl,
 body:not(.pn-edit) .pn:is(:hover,:focus-within) .pn-grip,
 body:not(.pn-edit) #hud:is(:hover,:focus-within) .ui-fold,
 body:not(.pn-edit) #qn-tracker:is(:hover,:focus-within) .qh :is(.qs,.qf){opacity:1;pointer-events:auto}
 #hx-hudhead::before{content:none!important}
 body:not(.pn-edit) #hx-now:not(.pn-min) .pn-head{display:none!important}
 html body #hx-now{padding:3px 6px!important}
 /* 손잡이가 안 보일 때는 자리도 비우지 않게 행동 줄 손잡이는 겹쳐 놓는다 */
 html body #hx-bar>.pn-grip{position:absolute;left:4px;top:50%;transform:translateY(-50%);padding:0}
}
.pn-ctl button{background:transparent!important;border-color:transparent!important;color:var(--rf-dim)!important}
.pn-ctl button:hover{background:#ffffff14!important;color:var(--ink)!important}

/* 상태판 머리: 게임 이름은 작게, 회색으로 */
html body #hud h1{font:600 11px var(--body)!important;letter-spacing:.06em;text-transform:uppercase;color:var(--rf-dim)!important}

/* 3, 4. 아래 행동 줄 */
html body #hx-bar{padding:5px 8px!important;gap:2px!important}
html body #hx-bar>button{min-width:58px!important;min-height:50px!important;gap:3px!important;color:var(--rf-dim)!important;font-size:11.5px!important;letter-spacing:-.01em;border-radius:12px!important}
html body #hx-bar>button:hover,html body #hx-bar>button:focus-visible{color:var(--ink)!important;background:#ffffff10!important;border-color:transparent!important}
html body #hx-bar>button[aria-expanded=true],html body #hx-bar>button.on{color:var(--amber)!important}
html body #hx-bar .i{display:grid;place-items:center;height:22px;font-size:0!important}
html body #hx-bar .i .rf-i{width:22px;height:22px}
html body #hx-bar kbd{opacity:0!important;transition:opacity .15s;background:none!important;color:var(--rf-dim)!important;font-size:9px!important;top:3px!important;right:4px!important}
html body #hx-bar:hover kbd{opacity:.8!important}
html body #hx-bar .dot::after,html body #hx-bar button.dot::after{top:6px!important;left:calc(50% + 7px)!important;width:7px!important;height:7px!important;box-shadow:0 0 0 2px #141d26}
/* 도움말 단추는 F1, 더보기 안에 있다 */
html body #hx-bar>button#hx-help-btn{display:none!important}

/* 오른쪽 이동 단추 */
html body .hx-r{width:46px!important;height:46px!important;background:var(--rf-bg)!important;border:1px solid var(--rf-line2)!important;color:var(--ink)!important;box-shadow:0 4px 14px #0005!important}
html body .hx-r:hover{border-color:var(--amber)!important}
html body .hx-r.on{background:var(--amber)!important;color:#1b2733!important;border-color:var(--amber)!important}
html body .hx-r .rf-i{width:22px;height:22px}
html body .hx-r kbd{opacity:0;transition:opacity .15s}
html body #hx-move:hover .hx-r kbd{opacity:1}
/* 건의함: 다른 단추와 같은 크기, 말풍선은 띄우지 않는다(이름표는 올리면) */
html body #hx-sug .hx-r{width:46px!important;height:46px!important;background:var(--rf-bg)!important;border:1px solid #f0b33a99!important;color:var(--amber)!important;box-shadow:0 4px 14px #0005!important}
html body #hx-sug .hx-bub{display:none!important}

/* 미니맵 머리: 시계와 알림만. 게임 속도는 더보기, [ ] 0 키 */
html body #pn-mini #hx-msp{display:none!important}
html body #pn-mini .mh{gap:4px!important}
html body #pn-mini .clk{font:600 20px var(--body)!important;letter-spacing:-.02em}
html body #pn-mini .nt-bell{margin-left:auto;background:transparent!important;border-color:transparent!important}
html body #pn-mini .nt-bell .rf-i{width:19px;height:19px}
html body #pn-mini .nt-bell>span[aria-hidden]{display:none}
html body #pn-mini .mtag{background:#141d26cc!important;color:var(--rf-dim)!important}
html body #pn-mini .mz button{background:#141d26cc!important;border-color:var(--rf-line)!important}

/* 길안내(목표) 패널 */
html body #qn-tracker .qh b{font:600 13px var(--body)!important;color:var(--ink)!important;letter-spacing:.01em}
html body #qn-tracker .qh .qa{background:transparent!important;border:1px solid #f0b33a80!important;color:var(--amber)!important;border-radius:999px!important}
html body #qn-tracker .qr .ic{display:none!important}
html body #qn-tracker .qr{border-left:3px solid var(--qc,var(--amber))!important}
html body #qn-tracker .qr .go{background:transparent!important;border-color:transparent!important;color:var(--rf-dim)!important}
html body #qn-tracker .qr .go:hover{color:var(--amber)!important;background:#ffffff10!important}
html body #qn-tracker .qsec{color:var(--rf-dim)!important;font-size:10.5px!important;letter-spacing:.06em}

/* 지금 할 만한 것 줄 */
html body #hx-now .seg{color:var(--ink)!important}
html body #hx-now .seg b{font-weight:600}

/* 열린 창(더보기, 게임 메뉴, 설정)은 건물, 사람 카드보다 위. 휴대폰에서 카드(z 60)가 더보기 시트를 덮던 문제 */
html body .ui-ov:not([hidden]){z-index:65!important}


/* 더보기 목록 */
#hx-more .ui-body h3{font:600 11px var(--body)!important;letter-spacing:.08em;color:var(--rf-dim)!important;margin:14px 2px 6px!important;text-transform:uppercase}
#hx-more .ui-body section>h3:first-child{margin-top:4px!important}
#hx-more .hx-grid.rf-list{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(168px,1fr))!important;gap:4px!important}
#hx-more .hx-grid.rf-list>button{display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;gap:10px!important;min-height:40px!important;padding:6px 10px!important;text-align:left!important;background:#ffffff08!important;border:1px solid transparent!important;border-radius:10px!important;font-size:13px!important;color:var(--ink)!important;box-shadow:none!important}
#hx-more .hx-grid.rf-list>button:hover{background:#ffffff14!important}
#hx-more .hx-grid.rf-list>button.on,#hx-more .hx-grid.rf-list>button.hx-hot{border-color:transparent!important;background:#ffffff08!important}
#hx-more .hx-grid.rf-list>button.on{box-shadow:inset 3px 0 0 var(--amber)!important}
#hx-more .hx-grid.rf-list .i{font-size:16px!important;width:20px;text-align:center;flex:none;filter:saturate(.75)}
#hx-more .hx-grid.rf-list kbd{margin-left:auto!important;position:static!important;font-size:10px!important;background:#ffffff12!important;color:var(--rf-dim)!important}
#hx-more .hx-row>button{background:#ffffff08!important;border-color:transparent!important;border-radius:10px!important}
#hx-more .hx-row>button.pri{background:transparent!important;border:1px solid #f0b33a80!important;color:var(--amber)!important}
body.touch #hx-more .hx-grid.rf-list kbd{display:none!important}
@media (max-width:760px){#hx-more .hx-grid.rf-list{grid-template-columns:1fr 1fr!important}}


/* 게임이 다 뜬 뒤 붙는 것들(쉬는 틈 모듈)도 같은 모양으로 */
html body #ob-panel{background:var(--rf-bg)!important;border:1px solid var(--rf-line)!important;border-radius:12px!important;box-shadow:var(--rf-sh)!important}
html body #sk-bar{background:var(--rf-bg)!important;border:1px solid var(--rf-line)!important;border-radius:16px!important;box-shadow:var(--rf-sh)!important}
html body #sk-bar button{background:#ffffff0a!important;border:1px solid var(--rf-line)!important;border-radius:10px!important}
@media (hover:hover) and (pointer:fine){body:not(.pn-edit) #sk-bar:not(.pn-min) .pn-grip{position:absolute;left:8px;bottom:100%;display:flex;align-items:center;gap:4px;padding:3px 8px;background:var(--rf-bg);border:1px solid var(--rf-line);border-bottom:0;border-radius:9px 9px 0 0;opacity:0;pointer-events:none;transition:opacity .15s}body:not(.pn-edit) #sk-bar:not(.pn-min):hover .pn-grip{opacity:1;pointer-events:auto}}
html body .nt-t{background:var(--rf-bg)!important;border:1px solid var(--rf-line)!important;border-left:3px solid var(--nc,#f0b33a)!important;border-radius:12px!important;box-shadow:0 6px 18px #0005!important}
html body #net-box{background:transparent}
html body #net-box .ui-chathead button{background:var(--rf-bg)!important;border:1px solid var(--rf-line)!important;border-radius:999px!important;color:var(--rf-dim)!important}
html body .ja-bar button{background:var(--rf-bg)!important;border:1px solid var(--rf-line)!important;border-radius:10px!important;box-shadow:none!important}
html body #coChip,html body #tour-flash{background:var(--rf-bg)!important;border:1px solid var(--rf-line)!important;color:var(--ink)!important;box-shadow:0 4px 14px #0005!important}


/* 휴대폰: 알림은 한 장씩, 단축 칸의 창 단추는 숨김(더보기 > 화면 패널에서 다시 열기) */
@media (max-width:760px),(max-height:500px) and (pointer:coarse){
 html body #nt-stack>.nt-t:not(:last-child){display:none!important}
 body:not(.pn-edit) #sk-bar .pn-ctl,body:not(.pn-edit) #sk-bar .pn-grip{display:none!important}
}

/* 게임 메뉴 */
#gm-menu .gm-tabs button[aria-selected=true]:focus-visible{outline:none}
#gm-menu .gm-tabs button kbd{background:none;opacity:.45}
#gm-menu .gm-empty{grid-column:1/-1}
@media (min-width:761px){#gm-menu{--gm-tab-w:138px}#gm-menu .gm-tabs button{white-space:nowrap}}
`;

function style(){let s=$("rf-css");if(!s){s=document.createElement("style");s.id="rf-css";s.textContent=CSS;}
  // 다른 모듈이 나중에 붙인 <style>보다 뒤에 오도록 맨 끝으로 옮긴다
  if(document.head.lastElementChild!==s)document.head.appendChild(s);}

function rail(b){
  let k=RAIL[b.id];
  if(b.id==="hx-auto"&&b.classList.contains("on"))k="stop";
  if(b.id==="hx-scoot"&&b.dataset.ico)k=b.dataset.ico==="🅿️"?"park":b.dataset.ico==="🛴"?"scoot":"bike";
  if(b.dataset.rf===k)return;
  b.dataset.rf=k;b.firstChild?.remove();b.insertAdjacentHTML("afterbegin",svg(k));
}
function icons(){
  for(const id in BAR){const b=$(id),i=b&&b.querySelector(".i");if(i&&!i.querySelector(".rf-i"))i.innerHTML=svg(BAR[id]);}
  for(const id in RAIL){const b=$(id);if(b)rail(b);}
  const sg=document.querySelector("#hx-sug .hx-r");if(sg&&!sg.querySelector(".rf-i")){const t=sg.firstChild;if(t&&t.nodeType===3)t.remove();sg.insertAdjacentHTML("afterbegin",svg("bulb"));}
  const bell=document.querySelector("#pn-mini .nt-bell");if(bell&&!bell.querySelector(".rf-i"))bell.insertAdjacentHTML("afterbegin",svg("bell"));
}

/* 6. 가운뎃점 → 쉼표 (길안내 줄, 지금 줄). 바뀐 글 노드만 */
const DOT=/\s·\s/g;
const MODE={walk:"walk",bus:"bus",taxi:"taxi",tp:"spark",drive:"car"};
function modeIcons(root){if(!root||!root.querySelectorAll)return;for(const b of root.querySelectorAll(".qm[data-mode]")){const k=MODE[b.dataset.mode];if(!k||b.dataset.rf)continue;b.dataset.rf=1;
  const mi=b.querySelector(".mi");if(mi){mi.innerHTML=svg(k);continue;}
  const f=b.firstChild;if(f&&f.nodeType===3)f.nodeValue=f.nodeValue.replace(/^\s*\S+\s/,"");b.insertAdjacentHTML("afterbegin",svg(k));}}
/* 8. 화면 틀의 이모지 머리표를 선 아이콘으로(글 속 이모지는 그대로) */
const EMO={"📚":"book","🚌":"bus","📅":"today","🧭":"compass","🎓":"cap","⚡":"bolt","✨":"spark","🔔":"bell","🏆":"rank","🎯":"target","🚶":"walk","🚕":"taxi","🚗":"car"};
const EMO_RE=new RegExp("(^|\\s)("+Object.keys(EMO).join("|")+")\\uFE0F?(?=\\s|$)","u");
function deEmoji(root){if(!root||root.nodeType!==1||root.closest&&root.closest(".rf-keep"))return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const hits=[];let n;
  while((n=w.nextNode())){if(EMO_RE.test(n.nodeValue)&&!(n.parentNode&&n.parentNode.closest&&n.parentNode.closest("input,textarea,#net-chat,.nt-msg-body")))hits.push(n);}
  for(const t of hits){const m=EMO_RE.exec(t.nodeValue);if(!m)continue;const at=m.index+m[1].length,rest=t.splitText(at);rest.nodeValue=rest.nodeValue.slice(m[0].length-m[1].length);
    const sp=document.createElement("span");sp.className="rf-ei";sp.innerHTML=svg(EMO[m[2]]);t.parentNode.insertBefore(sp,rest);}
  return hits.length;}
function nodot(root){modeIcons(root&&root.nodeType===1?root:null);let changed=deEmoji(root&&root.nodeType===1?root:null);if(!root)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(n.nodeValue.indexOf("\u00b7")>=0&&DOT.test(n.nodeValue)){changed=true;DOT.lastIndex=0;n.nodeValue=n.nodeValue.replace(DOT,", ");}DOT.lastIndex=0;}
  return changed;}
let mo=null;
function watch(){const ids=["qn-tracker","hx-now","hint","pn-mini","tour-flash","coChip","nt-stack","card","qn-pin"];for(const id of ids){const el=$(id);if(!el||el.dataset.rfw)continue;el.dataset.rfw=1;nodot(el);
  // 아이콘 하나를 넣어도 같은 부모의 글 분리, 치환, 삽입이 한꺼번에 온다. 직전 검사에서 글이 그대로일 때만 연속된 부모를 건너뛴다.
  if(!mo)mo=new MutationObserver(ms=>{let last=null;for(const m of ms){const t=m.target,el=t.nodeType===3?t.parentNode:t;if(el!==last)last=nodot(el)?null:el;}});
  mo.observe(el,{childList:true,subtree:true,characterData:true});}}


/* 7. 더보기: 큰 이모지 타일 37개를 갈래별 짧은 목록으로. 같은 기능 두 번(1인칭, 칭호, 캐릭터) 빼기 */
const LL=(ko,en)=>{try{return window.I18N&&I18N.L?I18N.L(ko,en):ko;}catch(_){return ko;}};
const GROUPS=[
  ["me",LL("나","Me"),/캐릭터|신분증|칭호|역할|스킬|옷장|몸짓|직업|생활|시간표|Character|ID|Title|Role|Skill|Wardrobe|Emote|Job|Life|Timetable/i],
  ["play",LL("놀거리","Play"),/놀거리|여행|사진|탐험|빛알|도감|사전|동아리|돈 벌기|경쟁|전설|낚시|백과|부수기|목표|밥집|Fun|Tour|Photo|Explor|Orb|Dex|Dictionary|Club|Earn|Compet|Legend|Fish|Encyclop|Smash|Goal|Food/i],
  ["move",LL("이동, 시점","Getting around"),/탈것|이동|1인칭|Vehicle|Move|1st/i],
  ["sys",LL("함께, 설정","Together, settings"),/함께|설정|소리|알림|English|한국어|Together|Setting|Sound|Notif/i]];
const norm=t=>String(t||"").replace(/\(.*?\)/g,"").replace(/[^\p{L}\p{N}]/gu,"").toLowerCase();
function refineOne(m){if(m.hidden)return;const grid=m.querySelector(".hx-grid:not(.rf-list)");if(!grid||grid.dataset.rf)return;grid.dataset.rf=1;
  const items=[...grid.children].filter(b=>b.tagName==="BUTTON");const seen=[];const buckets=new Map(GROUPS.map(g=>[g[0],[]]));buckets.set("etc",[]);
  for(const b of items){const lab=b.querySelector("span:not(.i)");if(lab)lab.textContent=lab.textContent.replace(/\s*\([A-Z0-9]\)\s*$/,"");
    const n=norm(lab?lab.textContent:b.textContent);if(!n){b.remove();continue;}
    if(seen.some(x=>x===n||(x.length>=2&&n.length>=2&&(x.startsWith(n)||n.startsWith(x))))){b.remove();continue;}seen.push(n);
    const lt=lab?lab.textContent:"";const g=GROUPS.find(g=>g[2].test(lt))||GROUPS.find(g=>g[2].test(b.title||""));buckets.get(g?g[0]:"etc").push(b);}
  const host=grid.parentElement;grid.remove();host.querySelector("h3")&&host.querySelector("h3").remove();
  for(const [id,name] of [...GROUPS.map(g=>[g[0],g[1]]),["etc",LL("기타","Other")]]){const list=buckets.get(id);if(!list.length)continue;
    const h=document.createElement("h3");h.textContent=name;const g=document.createElement("div");g.className="hx-grid rf-list";g.dataset.rf=1;list.forEach(b=>g.appendChild(b));host.append(h,g);}}
function moreWatch(){const m=$("hx-more");if(!m||m.dataset.rfw)return;m.dataset.rfw=1;new MutationObserver(()=>refineOne(m)).observe(m,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});refineOne(m);}

function tick(){style();icons();watch();moreWatch();}
function boot(){tick();new MutationObserver(moreWatch).observe(document.body,{childList:true});let n=0;const iv=setInterval(()=>{tick();if(++n>40)clearInterval(iv);},500);setInterval(tick,4000);}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();
window.UIRefine={tick,icons:P,rail,svg};
})();
