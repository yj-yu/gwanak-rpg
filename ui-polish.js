/* 행동 줄과 조작, 도움말, 휴대전화 배율. 배치는 project/memory/gwanak-ui-sound.md 참고.
   더보기는 원래 HUD 버튼과 data-hud-more, HUD.register(id,{icon,name,key,fn,title,top})를 연동한다. */
(()=>{
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const mq=matchMedia("(max-width:760px),(max-height:500px) and (pointer:coarse)");const phone=()=>mq.matches;
const click=id=>{const b=$(id);if(b){b.click();return true;}return false;};
const key=(k)=>{try{dispatchEvent(new KeyboardEvent("keydown",{key:k,bubbles:true}));dispatchEvent(new KeyboardEvent("keyup",{key:k,bubbles:true}));}catch(_){}};
let G=null;
const L=(ko,en)=>{try{window.I18N&&I18N.L&&I18N.L(ko,en);}catch(_){}return ko;};

/* ───────── CSS ───────── */
const CSS=`
:root{--hud-bar-h:64px;--hud-right-w:196px;--hud-right-b:250px;--hud-toast-right:calc(max(10px,env(safe-area-inset-right,0px)) + 204px);
  --hud-move-h:284px;--hud-suggest-right:max(14px,env(safe-area-inset-right,0px));--hud-suggest-bottom:calc(var(--hud-move-h) + 26px + env(safe-area-inset-bottom,0px));
  --hud-wild-right:calc(var(--hud-suggest-right) + 58px);--hud-wild-bottom:var(--hud-suggest-bottom)}
/* 원래 버튼 줄은 숨긴다(대리 버튼이 대신). 원래 버튼은 DOM에 그대로 있어 단축키, 다른 모듈이 쓴다 */
#hud .btns,#hud .ui-quick,#hud .ui-speed,#hud .keys,#hud .sub,#ui-next,#ui-minicap{display:none!important}
#hud>.row:has(#clock){display:none!important}
#hud{width:236px;padding:8px 10px}
#hud h1{font-size:15px!important;color:var(--muted)}
#hud>div:has(>h1){padding-right:66px;min-height:24px}
#hud#hud#hud#hud>#hx-hudhead#hx-hudhead#hx-hudhead{display:flex!important;align-items:center;gap:6px;min-height:26px}
#hx-hudhead::before{content:"⠿";opacity:.45;font-size:12px}
#hx-speed{display:flex;gap:4px;align-items:center}
#hx-speed button{min-width:34px;min-height:30px;padding:0 6px}
#hx-speed .lab{font-size:11px;color:var(--muted);margin-right:auto}
#hx-lv{display:none}
/* 미니맵, 시계(오른쪽 위) */
#pn-mini{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));right:max(10px,env(safe-area-inset-right,0px));width:184px;z-index:4;padding:4px 4px 4px;display:flex;flex-direction:column;gap:4px;border-radius:12px}
#pn-mini .mh{display:flex;align-items:center;gap:6px;padding:0 2px 0 4px;min-height:30px}
#pn-mini .msp{display:inline-flex;gap:2px;margin-left:auto}#pn-mini .msp button{min-width:26px;min-height:26px;padding:0 4px;font-size:12px;border-radius:7px;background:#17222cd9}#pn-mini .msp [data-s="spv"]{min-width:34px;font-variant-numeric:tabular-nums}
#pn-mini .clk{font-family:var(--display);font-size:22px;line-height:1;font-variant-numeric:tabular-nums}
#pn-mini .dy{display:none!important;font-size:11px;color:var(--muted);line-height:1.1;flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#pn-mini .nt-bell{min-width:32px;min-height:30px;padding:0 6px;font-size:15px}
#pn-mini .mb{position:relative}
#pn-mini #mini{position:static!important;display:block!important;width:176px!important;height:196px!important;border-radius:9px;box-shadow:none}
#pn-mini .mz{position:absolute;right:4px;bottom:4px;display:flex;flex-direction:column;gap:3px}
#pn-mini .mz button{width:30px;height:30px;padding:0;font-size:16px;background:#17222cd9;border-radius:8px}
#pn-mini .mtag{position:absolute;left:5px;bottom:5px;font-size:10.5px;background:#17222cd9;border-radius:999px;padding:1px 7px;pointer-events:none;color:var(--ink)}
#pn-mini.pn-min .clk,#pn-mini.pn-min .nt-bell{display:inline-block!important}#pn-mini.pn-min .msp{display:inline-flex!important}#pn-mini .mh{flex-wrap:wrap}
/* 퀘스트 추적기: 미니맵 아래 (데스크톱에서는 오른쪽 이동/건의/버스킹 단추 기둥 왼쪽으로 비켜서 겹치지 않게) */
/* 미니맵 아래 배치가 초기 인라인 위치보다 우선한다. Panels로 직접 옮기면 인라인 !important가 이긴다. */
html body #qn-tracker{top:calc(var(--hud-right-b) + 8px)!important;right:max(74px,calc(env(safe-area-inset-right,0px) + 74px))!important;max-height:calc(100% - var(--hud-right-b) - var(--hud-bar-h) - 30px)!important}
html body #side{top:calc(10px + env(safe-area-inset-top,0px));right:calc(var(--hud-right-w) + 10px + env(safe-area-inset-right,0px));max-height:calc(100% - var(--hud-bar-h) - 30px);z-index:5}
body:has(#side:not([hidden])) #nt-stack{top:auto;bottom:calc(var(--hud-bar-h) + 70px)}
/* 아래 행동 줄 */
#hx-bar{position:fixed;z-index:8;left:50%;transform:translateX(-50%);bottom:calc(8px + env(safe-area-inset-bottom,0px));display:flex;gap:4px;padding:4px;border-radius:16px;background:#17222ce6;border:1px solid var(--line);box-shadow:0 8px 26px #0007}
#hx-bar>button,.hx-b{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:62px;min-height:48px;padding:3px 7px;border-radius:12px;background:none;border:1px solid transparent;color:var(--ink);font-size:12px;line-height:1.1;position:relative}
#hx-bar>button:hover,#hx-bar>button:focus-visible{background:#ffffff14;border-color:#ffffff24}
#hx-bar .i{font-size:19px;line-height:1.1}
#hx-bar kbd{position:absolute;top:2px;right:3px;font-size:9.5px;padding:0 3px;opacity:.75}
#hx-bar .dot::after,#hx-bar button.dot::after{content:"";position:absolute;top:5px;left:12px;width:8px;height:8px;border-radius:50%;background:#e9776b}
#hx-bar .pn-grip{align-self:center;padding:0 2px}
#hx-bar .hx-bdg{position:absolute;top:1px;left:calc(50% + 5px);min-width:16px;height:16px;line-height:16px;border-radius:999px;padding:0 4px;font-size:10px;font-weight:700;background:#e9776b;color:#1b2733;pointer-events:none}
#hx-bar .hx-bdg.up{background:#6fd69a}body.uo-cb #hx-bar .hx-bdg{background:#e69f00}body.uo-cb #hx-bar .hx-bdg.up{background:#56b4e9}
/* 오른쪽 아래 이동 수단 */
#hx-move{position:fixed;z-index:7;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:8px;align-items:center}
.hx-r{width:50px;height:50px;border-radius:50%;padding:0;font-size:21px;display:grid;place-items:center;background:#17222ce0;border:1px solid #ffffff38;color:var(--ink);box-shadow:0 4px 14px #0006;position:relative}
.hx-r:hover{border-color:var(--amber)}
.hx-r.on{background:var(--amber);color:#1b2733;border-color:var(--amber)}
.hx-r kbd{position:absolute;right:-4px;bottom:-4px;font-size:10px;background:#1b2733;border:1px solid #ffffff38;border-radius:5px;padding:0 4px;color:var(--ink)}
.hx-r .tip{position:absolute;right:58px;top:50%;transform:translateY(-50%);white-space:nowrap;background:#17222cf0;border:1px solid var(--line);border-radius:8px;padding:3px 8px;font-size:12px;opacity:0;pointer-events:none;transition:opacity .12s}
.hx-r:hover .tip,.hx-r:focus-visible .tip{opacity:1}
#hx-main{display:none}
#hx-sug{position:fixed;z-index:7;right:var(--hud-suggest-right);bottom:var(--hud-suggest-bottom)}
#hx-sug .hx-r{width:52px;height:52px;font-size:24px;background:#2a2410ee;border-color:#f0b33a;box-shadow:0 0 0 3px #f0b33a33,0 6px 16px #0007}
#hx-sug .hx-bub{position:absolute;right:62px;top:50%;transform:translateY(-50%);white-space:nowrap;background:#f0b33a;color:#1b2733;font:600 13px var(--body);border-radius:12px;padding:7px 8px 7px 12px;box-shadow:0 6px 16px #0007;display:flex;gap:6px;align-items:center}
#hx-sug .hx-bub::after{content:"";position:absolute;right:-7px;top:50%;margin-top:-7px;border:7px solid transparent;border-left-color:#f0b33a;border-right:0}
#hx-sug .hx-bub button{min-width:26px;min-height:26px;padding:0;background:#1b273322;border:0;color:#1b2733}
@media (prefers-reduced-motion:no-preference){#hx-sug .hx-bub{animation:hxBob 1.6s ease-in-out infinite}}
@keyframes hxBob{50%{transform:translateY(-50%) translateX(-4px)}}
body.ui-calm #hx-sug .hx-bub{animation:none}
body.ui-clean #hx-sug,body.smash #hx-sug{display:none!important}
html body #bal-chip{right:calc(max(14px,env(safe-area-inset-right,0px)) + 62px)}
/* 화면 아래 가운데 알림 줄들은 행동 줄 위로 */
body #hint{bottom:calc(var(--hud-bar-h) + 10px + env(safe-area-inset-bottom,0px))}
html body #qn-auto,html body #tx-hud,html body #tour-seg,html body #tour-tr{bottom:calc(var(--hud-bar-h) + 58px + env(safe-area-inset-bottom,0px))}
html body #coChip{bottom:calc(var(--hud-bar-h) + 100px)}html body #exDet{bottom:calc(var(--hud-bar-h) + 128px)}
html body #card{bottom:calc(var(--hud-bar-h) + 6px + env(safe-area-inset-bottom,0px));max-height:calc(100% - var(--hud-bar-h) - 40px)}
html body #weapons{bottom:calc(var(--hud-bar-h) + 6px)}
html body #net-box{left:max(10px,env(safe-area-inset-left,0px));bottom:calc(var(--hud-bar-h) + 12px + env(safe-area-inset-bottom,0px))}
@media (min-width:761px) and (max-width:1220px){html body:has(#sk-bar:not(.pn-moved):not(.pn-closed):not([style*="display: none"])) #net-box:not(.pn-moved){bottom:calc(var(--hud-bar-h) + 68px + env(safe-area-inset-bottom,0px))}}
#hint kbd,.hx-k{display:inline-grid;place-items:center;min-width:22px;height:22px;border-radius:6px;background:var(--amber);color:#1b2733;font-weight:700;font-size:12px;padding:0 5px;margin-right:4px}
#card{position:fixed}
#hx-cardx{position:absolute;top:6px;right:6px;min-width:36px;min-height:36px;padding:0;font-size:15px;z-index:1;background:#ffffff10}
#card>.who{padding-right:40px}
/* 지금 할 만한 것(위 가운데) */
#hx-now{position:fixed;z-index:6;left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px));display:flex;align-items:center;gap:2px;max-width:min(560px,calc(100vw - 560px));padding:3px 4px 3px 6px;border-radius:999px;font-size:12.5px}
#hx-now .nw{display:flex;gap:4px;align-items:center;overflow:hidden;white-space:nowrap}
#hx-now .seg{background:none;border:0;border-radius:999px;padding:3px 8px;min-height:30px;white-space:nowrap;font-size:12.5px;color:var(--ink)}
#hx-now .seg:hover{background:#ffffff14}#hx-now .seg b{color:var(--amber);font-weight:600}#hx-now .seg.warn b{color:var(--rose)}
#hx-now .pn-head{min-height:0;padding:0 2px}
#hx-now:empty,#hx-now.none{display:none}
#hx-now .pn-t{display:none}
@media (min-width:761px){#hx-now{left:calc(max(10px,env(safe-area-inset-left,0px)) + 252px);transform:none;max-width:calc(100vw - 262px - var(--hud-toast-right) - 316px)}}
body.touch #hint{bottom:calc(var(--hud-bar-h) + 10px + env(safe-area-inset-bottom,0px))}
body.pn-edit .pn{pointer-events:auto!important}
body:has(#hx-bar):not(:has(#gm-title)) #langToggle{display:none!important}
body:has(#net-event:not([hidden])) #hx-now{top:calc(54px + env(safe-area-inset-top,0px))}
body:has(#core-pill:not([hidden])) #hx-now{display:none}
/* 휴대폰 */
@media (max-width:760px),(max-height:500px) and (pointer:coarse){
 :root{--hud-bar-h:62px;--hud-right-w:122px;--hud-toast-right:max(8px,env(safe-area-inset-right,0px));--hud-move-h:236px;--hud-suggest-right:max(20px,env(safe-area-inset-right,0px));--hud-suggest-bottom:calc(var(--hud-bar-h) + 196px + env(safe-area-inset-bottom,0px))}
 #hud{right:calc(var(--hud-right-w) + 14px + env(safe-area-inset-right,0px))!important;width:auto}
 #hud #rpgHud{display:flex!important;border:0;padding-top:0}#hud #rpgHud>:nth-child(n+2){display:none!important}
 #hx-speed{display:none}
 #pn-mini{width:116px;padding:3px}
 #pn-mini .clk{font-size:17px}#pn-mini .dy{display:none}
 #pn-mini #mini{width:110px!important;height:122px!important}
 #pn-mini .mz{display:none}
 #pn-mini .pn-ctl{display:none}
 body.pn-edit #pn-mini .pn-ctl{display:inline-flex}
 html body #nt-stack{top:calc(8px + env(safe-area-inset-top,0px));left:max(8px,env(safe-area-inset-left,0px));right:max(8px,env(safe-area-inset-right,0px));width:auto;z-index:46}
 html body #qn-tracker{left:max(8px,env(safe-area-inset-left,0px));right:auto!important;top:calc(var(--ui-hud-b,110px) + 6px)!important;width:calc(100vw - var(--hud-right-w) - 30px);max-height:30vh!important}
 html body #side{left:max(8px,env(safe-area-inset-left,0px));right:max(8px,env(safe-area-inset-right,0px));top:auto;bottom:calc(var(--hud-bar-h) + 8px + env(safe-area-inset-bottom,0px));max-height:55vh;width:auto;z-index:15}
 #hx-bar{left:0;right:0;transform:none;bottom:0;border-radius:16px 16px 0 0;justify-content:space-around;padding:4px 4px calc(4px + env(safe-area-inset-bottom,0px));gap:0}
 #hx-bar>button{min-width:0;flex:1 1 0;padding:3px 2px;font-size:11px}
 #hx-bar kbd,#hx-bar .pn-grip,#hx-bar .hx-desk{display:none}
 body.touch #joy{bottom:calc(var(--hud-bar-h) + 18px + env(safe-area-inset-bottom,0px))}
 /* 원래의 휴대폰 버튼(달리기, 탈것, 택시, 행동 안내)은 숨기고 아래 묶음이 대신 누른다 */
 body.touch #runBtn,body.touch #mv-btns,body.touch #tx-btn,body.touch #hint{display:none!important}
 #hx-move{right:0;bottom:0;width:0;height:0;display:block;z-index:7}
 #hx-move .hx-r{position:fixed;width:50px;height:50px}
 #hx-move .hx-r kbd,#hx-move .hx-r .tip{display:none}
 #hx-main{display:grid;position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(var(--hud-bar-h) + 18px + env(safe-area-inset-bottom,0px));width:80px;height:80px;border-radius:50%;background:#17222ce8;border:2px solid var(--amber);color:var(--ink);font:600 13px/1.15 var(--body);text-align:center;place-items:center;box-shadow:0 6px 18px #0008;z-index:7;padding:4px}
 #hx-main .k{display:block;font-size:22px;font-family:var(--display);color:var(--amber)}
 #hx-main.on{background:var(--amber);color:#1b2733}#hx-main.on .k{color:#1b2733}
 #hx-main.act{background:var(--amber);color:#1b2733;border-color:#fff}#hx-main.act .k{color:#1b2733}
 #hx-ctx{position:fixed;z-index:7;left:50%;transform:translateX(-50%);bottom:calc(var(--hud-bar-h) + 190px + env(safe-area-inset-bottom,0px));max-width:calc(100vw - 24px);background:#17222ce8;border:1px solid var(--amber);border-radius:999px;padding:6px 12px;font-size:12.5px;line-height:1.35;color:var(--ink);text-align:center}
 #hx-ctx kbd{display:none}
 html body #net-box{left:max(8px,env(safe-area-inset-left,0px));right:auto;bottom:calc(var(--hud-bar-h) + 158px + env(safe-area-inset-bottom,0px));width:min(270px,calc(100vw - 120px))}
 html body #qn-auto,html body #tx-hud,html body #tour-seg,html body #tour-tr{bottom:calc(var(--hud-bar-h) + 196px + env(safe-area-inset-bottom,0px))}
 html body #coChip{bottom:calc(var(--hud-bar-h) + 232px)}html body #exDet{bottom:calc(var(--hud-bar-h) + 262px)}
 html body #bal-chip{display:none}
 #hx-now{top:calc(var(--ui-hud-b,110px) + 6px);left:max(8px,env(safe-area-inset-left,0px));transform:none;max-width:calc(100vw - var(--hud-right-w) - 30px);font-size:12px}
 body:has(#qn-tracker:not([hidden]):not(.pn-closed)) #hx-now{top:auto;bottom:calc(var(--hud-bar-h) + 222px + env(safe-area-inset-bottom,0px))}
 html body #tour-stamp{top:calc(var(--hud-right-b,180px) + 8px);bottom:auto;max-width:calc(100vw - 16px)}
 html body #core-pill{bottom:calc(var(--hud-bar-h) + 250px + env(safe-area-inset-bottom,0px))}
 /* 창은 아래에서 올라오는 시트 */
 .ui-ov,.gm-ov,.cl-ov{align-items:end!important;place-items:end center!important;padding:0!important;padding-top:max(30px,env(safe-area-inset-top,0px))!important}
 .ui-ov>.ui-sheet,#gm-menu .book,#gm-pause .box,.cl-ov .cl-box{width:100vw!important;max-width:100vw!important;max-height:88vh!important;border-radius:18px 18px 0 0!important;padding-bottom:env(safe-area-inset-bottom,0px)}
 .ui-ov>.ui-sheet::before,#gm-menu .book::before,#gm-pause .box::before,.cl-ov .cl-box::before{content:"";display:block;width:42px;height:5px;border-radius:3px;background:#ffffff40;margin:6px auto 0;flex:none}
 /* 손잡이가 메뉴 그리드의 첫 칸을 차지하면 탭이 제목 아래로 밀린다. 글자를 키워도 닫기 버튼은 화면 안에 둔다. */
 #gm-menu{grid-template:minmax(0,1fr)/minmax(0,1fr)}
 #gm-menu.gm-ov>.book{height:88vh!important;max-width:100%!important;max-height:100%!important;box-sizing:border-box;position:relative;padding-top:12px}
 #gm-menu .book::before{position:absolute;top:0;left:0;right:0}
 #gm-menu .gm-head{overflow-wrap:anywhere}
 @media (max-width:440px){
  #gm-menu .gm-head{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px}
  #gm-menu .gm-head .sp{display:none}
  #gm-menu .gm-x{grid-column:2;grid-row:1/3}
 }
 /* The sheet is zoomed for text legibility. Size it in its grid cell. */
 #ui-map{grid-template:minmax(0,1fr)/minmax(0,1fr)}
 #ui-map.ui-ov>.ui-sheet{box-sizing:border-box;width:100%!important;max-height:min(100%,88vh)!important;height:92vh!important}
 #ui-map .ui-legend{right:64px}
 #ui-map #ui-pick{box-sizing:border-box;overflow:auto;overflow-wrap:anywhere;z-index:1;max-height:calc(50% - 30px);padding:6px}
 #ui-map #ui-pick h3{font-size:16px;line-height:1.2}
 #ui-map #ui-pick .acts{gap:4px;margin-top:4px}
 #ui-map #ui-pick .acts button{padding:3px 5px}
 #ui-map #ui-pick :is(#ui-go,#tx-go,#ui-close2){flex:1 1 0;min-width:0;padding-inline:3px;line-height:1.2;word-break:keep-all;overflow-wrap:anywhere}
 #ui-map #ui-pick #ui-go{flex-grow:1.73}
 #ui-map #ui-pick #tx-go{min-width:49px}
 #ui-map #ui-go small{white-space:normal;word-break:keep-all;text-wrap:balance}
 @media (orientation:landscape) and (max-height:500px){
  #ui-map .ui-head{display:grid;grid-template-columns:auto minmax(0,1fr) auto;padding-block:4px}
  #ui-map .ui-head .sp{display:none}
  #ui-map #ui-search{order:0;width:100%;box-sizing:border-box}
  #ui-map #ui-pick{left:5px;bottom:5px;right:auto;width:min(305px,calc(50% - 24px));max-height:calc(100% - 10px);padding:5px}
  #ui-map .ui-mapwrap:has(#ui-pick:not([hidden])) .ui-legend{left:min(300px,calc(50% - 12px))}
  #ui-map .ui-legend{top:8px;bottom:auto;max-width:none;overflow-x:auto;flex-wrap:nowrap}
  #ui-map .ui-mf{flex-wrap:nowrap}
  #ui-map .ui-mf button{flex:none}
  #ui-map .ui-lg2{display:none}
 }
}
@media (max-width:760px) and (prefers-reduced-motion:no-preference),(max-height:500px) and (pointer:coarse) and (prefers-reduced-motion:no-preference){.ui-ov>.ui-sheet,#gm-menu .book,.cl-ov .cl-box{animation:hxUp .22s ease-out}}
@keyframes hxUp{from{transform:translateY(40px);opacity:.5}}
body.ui-calm .ui-ov>.ui-sheet,body.ui-calm #gm-menu .book{animation:none!important}
/* 손가락 영역, 대비 */
body.touch button{min-height:44px}
body.touch #hud .ui-fold button{min-width:40px;min-height:36px}
body.touch .pn-ctl button{min-width:36px;min-height:36px}
.ui-x,.gm-x,.cl-x{min-width:44px!important;min-height:40px!important}
/* 더보기, 도움말, 휠 */
.hx-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.hx-row button{min-height:40px}
#hx-help .ui-sheet{width:min(860px,100%);max-height:min(720px,100%)}
.hx-keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px 18px}
.hx-keys section h3{margin:0 0 4px;font-family:var(--display);font-weight:400;font-size:16px;color:var(--amber)}
.hx-keys dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:0;font-size:13px}
.hx-keys dt{white-space:nowrap}.hx-keys dd{margin:0;color:#d8d2c2}
.hx-keys kbd{font-size:12px;padding:1px 6px;border:1px solid #ffffff2a;border-bottom-width:2px;background:#ffffff14;border-radius:5px;color:var(--ink)}
#hx-wheel{position:fixed;inset:0;z-index:45;background:#0d151d88;display:grid;place-items:center}
#hx-wheel .wh{position:relative;width:min(340px,86vw);height:min(340px,86vw);border-radius:50%;background:radial-gradient(circle,#17222cf2 0 30%,#17222ce0 31% 100%);border:1px solid var(--line);box-shadow:0 20px 60px #000a}
#hx-wheel .it{position:absolute;width:76px;height:64px;margin:-32px 0 0 -38px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-radius:14px;background:#ffffff0c;border:1px solid transparent;font-size:12px;color:var(--ink);padding:2px}
#hx-wheel .it .i{font-size:24px}#hx-wheel .it.hot{background:var(--amber);color:#1b2733;border-color:#fff}
#hx-wheel .ctr{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:30%;text-align:center;font-size:12px;color:var(--muted);line-height:1.3}
#hx-wheel .ctr b{display:block;color:var(--ink);font-size:14px}
/* H: 화면 정리 */
body.ui-clean #hx-bar,body.ui-clean #hx-move,body.ui-clean #pn-mini,body.ui-clean #hx-now,body.ui-clean #hx-main,body.ui-clean #hx-ctx{display:none!important}
body.smash #hx-move,body.smash #hx-main,body.smash #hx-ctx,body.smash #hx-now{display:none!important}
body.tour-photo #hx-bar,body.tour-photo #hx-move,body.tour-photo #pn-mini{visibility:hidden}
`;

/* ───────── 버튼 목록: 원래 버튼 id → 이름, 아이콘, 단축키 ───────── */
const KNOWN={
 "tour-btn":["🧭","여행","J"],
 "ui-setBtn":["⚙️",L("게임 설정","Game settings"),""],"ui-muteBtn":["🔊","소리",""],"smBtn":["💥","부수기 모드",""],"exBtn":["🗺️","탐험 수첩",""],"coBtn":["✨","빛알",""],"lg-btn":["🌙","전설","L"],
 "lifeBtn":["📋","생활, 의뢰",""],"jobBtn":["🪪","신분증",""],"clubBtn":["🎸","동아리",""],"lxBtn":["📖","관악어 사전",""],"mvSetBtn":["🛴","이동 설정",""],"goalBtn":["🎯","목표 수첩",""],
 "titleBtn":["🏷️","칭호",""],"charBtn":["🧑","캐릭터",""],"net-chip":["🌐","함께하기",""],"prHudBtn":["👑","총장","F10"],
 "wildBtn":["🌿","야생 도감","Y"],"ttBtn":["🗓️","시간표","T"],"rpgBtn":["🎭","역할",""],"tour-cam":["📷","사진 모드","P"],
 "vhHudBtn":["🚗","탈것 상회, 레이싱",""],"em-qbtn":["😀","몸짓 휠","Z"],"fh-btn":["🎐","놀거리",""],"fieldBtn":["📍","GPS 모드",""],"sv-btn":["🛣","실제 거리뷰",""],"pr-crown":["👑","총장","F10"]};
const REG=new Map();
const BAR_SKIP=new Set(["gm-btn","ui-mapBtn","cl-btn","sideToggle","sp0","spDn","spv","spUp","zin","zout","txHudBtn","gm-qbtn","cl-qbtn","tour-qbtn","ui-qMap","sugBtn","bagBtn","tour-qcam"]);
function labelOf(b){const k=KNOWN[b.id];const txt=(b.textContent||"").trim();
  if(k){let name=k[1];if(b.id==="net-chip")name=txt.replace(/^🌐\s*/,"")?("함께하기 "+txt.replace(/^🌐\s*/,"")):"함께하기";if(b.id==="smBtn")name=txt||k[1];if(b.id==="ui-muteBtn")name=T(()=>__audio.S.mute,false)?"소리 켜기":"소리 끄기";return {i:k[0],n:name,k:k[2]};}
  const m=txt.match(/^(\p{Extended_Pictographic}️?)\s*(.*)$/u);return m?{i:m[1],n:m[2]||b.title||"",k:""}:{i:"•",n:txt||b.title||b.getAttribute("aria-label")||"",k:""};}

/* ───────── 행동 줄 ───────── */
function openQuests(){const GM=window.GameMenu;if(!GM)return;if(GM.isOpen&&GM.tab==="quests")GM.close();else GM.open("quests");}
function openBag(){const GM=window.GameMenu;if(!GM)return;if(GM.isOpen&&GM.tab==="bag")GM.close();else GM.open("bag");}
function buildBar(){if($("hx-bar"))return;const bar=document.createElement("nav");bar.id="hx-bar";bar.setAttribute("aria-label","행동 버튼");
  const items=[["hx-menu","☰","메뉴","Tab",()=>{const GM=window.GameMenu;if(GM)GM.isOpen?GM.close():GM.open(GM.tab||"char");},"게임 메뉴: 캐릭터, 가방, 스킬, 여정, 저장"],
    ["hx-map","🗺️","지도","M",()=>{const U=window.__ui;if(U)U.mapOpen?U.closeMap():U.openMap();},"캠퍼스 지도: 건물 찾기, 웨이포인트 찍기"],
    ["hx-quest","📜","퀘스트","Q",openQuests,"퀘스트 수첩"],["hx-bag","🎒","가방","I",openBag,"가방, 장비"],
    ["hx-rank","🏆",L("랭킹","Rankings"),"",()=>{if(window.Scores&&Scores.open)Scores.open();},L("랭킹: 레벨, 도감, 레이싱, 미니게임 순위와 주간 시즌","Rankings: level, dex, racing and minigame boards with weekly seasons")],
    ["hx-today","📅","오늘","",()=>{if(window.CoreLoop)CoreLoop.today();else click("cl-btn");},"오늘의 관악: 출석, 오늘의 목표, 럭키 장소"],
    ["hx-side","📒","수첩","",()=>click("sideToggle"),"학기 수첩: 오늘 할 일, 소문, 관악당, 도감"],
    ["hx-more-btn","⋯","더보기","",()=>more(),"모든 기능, 게임 속도, 패널, UI 배치, 도움말"],
    ["hx-help-btn","？","도움말","F1",()=>help(),"단축키 도움말"]];
  for(const [id,i,n,k,fn,tip] of items){const b=document.createElement("button");b.type="button";b.id=id;b.title=tip+(k?` (${k})`:"");b.setAttribute("aria-label",n+(k?`, 단축키 ${k}`:""));
    b.innerHTML=`<span class="i" aria-hidden="true">${i}</span><span>${n}</span>${k?`<kbd>${k}</kbd>`:""}`;b.onclick=()=>{snd("click");fn();};if(id==="hx-side"||id==="hx-help-btn"||id==="hx-bag")b.classList.add("hx-desk");/* 휴대폰은 자리가 좁아 🎒 가방(☰ 메뉴, 더보기에도 있음), 수첩, 도움말을 더보기로 */bar.appendChild(b);}
  document.body.appendChild(bar);
  if(window.Panels)Panels.make(bar,{id:"bar",title:"행동 버튼",icon:"⌨️",handle:(()=>{const g=document.createElement("span");g.className="pn-grip";g.textContent="⠿";g.title="끌어서 옮기기";bar.prepend(g);return g;})(),min:false,close:false});}

/* ───────── 이동 수단 묶음(오른쪽 아래) + 휴대폰 큰 행동 버튼 ───────── */
const MOVE=[["hx-scoot","🛴","킥보드","B",()=>{if(window.Move&&Move.ride)Move.ride();else key("b");}],
  ["hx-taxi","🚕","택시","X",()=>{if(window.Taxi&&Taxi.call)Taxi.call();else key("x");}],
  ["hx-vh","🚗","탈것 상회","V",()=>{if(window.Vehicles&&Vehicles.open)Vehicles.open();else click("vhHudBtn");}],
  ["hx-auto","▶","자동 이동","G",()=>{const Q=window.QuestNav;if(!Q)return;const on=T(()=>!!Q.path().auto,false);if(on||$("qn-auto")&&!$("qn-auto").hidden)Q.stop();else Q.autoTo();}],
  ["hx-wheelb","🎡","빠른 선택","Tab 길게",()=>wheel()]];
function buildMove(){if($("hx-move"))return;const w=document.createElement("div");w.id="hx-move";w.setAttribute("aria-label","이동 수단");
  for(const [id,i,n,k,fn] of MOVE){const b=document.createElement("button");b.type="button";b.className="hx-r";b.id=id;b.setAttribute("aria-label",n+(k?`, 단축키 ${k}`:""));b.innerHTML=`${i}<kbd>${k.split(" ")[0]}</kbd><span class="tip">${n}${k?`, ${k}`:""}</span>`;b.onclick=()=>{snd("click");fn();};w.appendChild(b);}
  document.body.appendChild(w);
  const m=document.createElement("button");m.type="button";m.id="hx-main";m.innerHTML=`<span><span class="k">🏃</span><span class="l">달리기</span></span>`;m.setAttribute("aria-label","행동");
  m.onclick=()=>{const h=$("hint");if(h&&h.dataset.hxOn==="1"&&/<kbd>\s*E\s*<\/kbd>|kbd/.test(h.innerHTML)){h.click();}else click("runBtn");};document.body.appendChild(m);
  const c=document.createElement("button");c.type="button";c.id="hx-ctx";c.hidden=true;c.onclick=()=>{const h=$("hint");h&&h.click();};document.body.appendChild(c);
  layoutFan();mq.addEventListener?mq.addEventListener("change",layoutFan):mq.addListener(layoutFan);}
// 휴대폰: 큰 버튼 둘레에 부채꼴(위 → 왼쪽)
function layoutFan(){const ids=MOVE.map(x=>x[0]);const R=96,cx=16+40,size=50;
  ids.forEach((id,i)=>{const b=$(id);if(!b)return;if(!phone()){b.style.right=b.style.bottom="";return;}
    const a=(90+i*24)*Math.PI/180;const right=cx-R*Math.cos(a)-size/2,bottom=40+R*Math.sin(a)-size/2;
    b.style.right=`calc(${Math.round(right)}px + env(safe-area-inset-right,0px))`;b.style.bottom=`calc(var(--hud-bar-h) + ${Math.round(18+bottom)}px + env(safe-area-inset-bottom,0px))`;});}
// 상황 버튼: #hint 글(E 말 걸기/타기/들어가기…)을 읽어 큰 버튼 글자를 바꾼다
const VERB=/(말 걸기|셔틀 타기|타기|들어가기|나가기|내리기|기다리기|줍기|열기|보기|먹기|사기|앉기)/g;
let lastHint="",lastRun=null,lastDriving=null;
function ctxTick(){if(document.hidden)return;const h=$("hint"),m=$("hx-main"),c=$("hx-ctx");if(!h||!m)return;const on=!h.hidden,flag=on?"1":"0";if(h.dataset.hxOn!==flag)h.dataset.hxOn=flag;const html=on?h.innerHTML:"";
  const run=$("runBtn")&&$("runBtn").classList.contains("on");
  const driving=document.body.classList.contains("mob-driving");
  if(html===lastHint&&run===lastRun&&driving===lastDriving)return;lastHint=html;lastRun=run;lastDriving=driving;
  const txt=html.replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();const hasE=/kbd/.test(html);let verb=null;if(hasE){const all=txt.match(VERB);verb=h.dataset.vehicleAction||(all?all[0]:"행동");}
  m.classList.toggle("act",!!verb);m.classList.toggle("on",!verb&&run);
  m.querySelector(".k").textContent=driving?"🚗":verb?"E":"🏃";m.querySelector(".l").textContent=driving?L("내리기","Exit"):verb||(run?"달리는 중":"달리기");
  if(c){c.hidden=!on||!phone()||!!h.dataset.vehicleAction;if(!c.hidden)c.innerHTML=html;}}
/* 🛴 버튼이 지금 B를 누르면 무슨 일이 생기는지 보여 준다.
   거치대 앞인데 버튼은 늘 '킥보드'라 자전거를 못 타는 줄 알았다는 이야기가 있었다. */
function scootBtn(sc,st){
  const V=T(()=>Move.VEH[Move.S.vehicle],null);if(!V)return;
  const o=(st.ride||!V.share)?null:T(()=>BikeRack.front(),null);
  let ico,lab;
  if(st.ride){ico=V.icon;lab=V.share?L("반납","Return"):L("내리기","Get off");}
  else if(o){const W=T(()=>Move.VEH[o.kind],V)||V;ico=W.icon;
    lab=L("{s} 빌리기","Rent the {s}").replace("{s}",W.name);}
  else if(!V.share){ico=V.icon;lab=V.name;}                 // 내 자전거는 어디서나 탄다
  else{ico="🅿️";lab=L("빌릴 곳 찾기","Find a rental spot");}  // 옆에 아무것도 없을 때
  if(sc.dataset.lab===lab&&sc.dataset.ico===ico)return;
  sc.dataset.lab=lab;sc.dataset.ico=ico;
  if(window.UIRefine?.rail)UIRefine.rail(sc);else sc.firstChild.textContent=ico;
  const tip=sc.querySelector(".tip");if(tip)tip.textContent=lab+", B";
  sc.setAttribute("aria-label",lab+", 단축키 B");
}
function moveTick(){const st=T(()=>Move.state(),null);const sc=$("hx-scoot");if(sc&&st){sc.classList.toggle("on",!!st.ride);T(()=>scootBtn(sc,st));}
  const tx=$("hx-taxi");if(tx)tx.classList.toggle("on",T(()=>Taxi.state().st!=="idle",false));
  const vh=$("hx-vh");if(vh)vh.classList.toggle("on",T(()=>Vehicles.driving(),false));
  const au=$("hx-auto");if(au){const on=!!($("qn-auto")&&!$("qn-auto").hidden);if(au.classList.contains("on")!==on){au.classList.toggle("on",on);if(window.UIRefine?.rail)UIRefine.rail(au);else au.firstChild.textContent=on?"■":"▶";}}}

/* ───────── 건의함 💡: 늘 보이는 떠 있는 버튼(suggest.js의 #sugBtn, Suggest.open을 누른다). 자리는 --hud-suggest-right/bottom ───────── */
function buildSug(){if($("hx-sug"))return true;if(!window.Suggest&&!$("sugBtn"))return false;
  const w=document.createElement("div");w.id="hx-sug";w.innerHTML=`<button type="button" class="hx-r" aria-label="건의함: 개그, 밈, 제보, 불편한 점 보내기" title="건의함: 더 웃긴 개그, 요즘 밈, 캠퍼스 제보, 불편한 점">💡<span class="tip">건의함</span></button>`;
  document.body.appendChild(w);const b=w.querySelector("button");b.onclick=()=>{snd("click");tipOff();if(window.Suggest&&Suggest.open)Suggest.open();else click("sugBtn");};
  let seen=false;try{seen=!!localStorage.getItem("gwanak.hud.sugtip");}catch(_){}
  const tipOff=()=>{const t=w.querySelector(".hx-bub");if(t)t.remove();try{localStorage.setItem("gwanak.hud.sugtip","1");}catch(_){}};
  if(!seen){const t=document.createElement("div");t.className="hx-bub";t.setAttribute("role","note");t.innerHTML=`웃긴 거 생각나면 여기! <button type="button" aria-label="말풍선 닫기">✕</button>`;t.querySelector("button").onclick=e=>{e.stopPropagation();tipOff();};w.appendChild(t);setTimeout(()=>{if(w.querySelector(".hx-bub"))tipOff();},20000);}
  if(window.Panels)Panels.make(w,{id:"suggest",title:"건의함",icon:"💡",handle:b,min:false,close:false,dragButtons:true});return true;}

/* ───────── 미니맵, 시계 패널 ───────── */
function buildMini(){const mini=$("mini");if(!mini||$("pn-mini"))return;const box=document.createElement("div");box.id="pn-mini";box.className="panel";box.setAttribute("aria-label","미니맵과 시계");
  box.innerHTML=`<div class="mh"><span class="clk" id="hx-clk">--:--</span><span class="dy" id="hx-day"></span><span class="msp" id="hx-msp" aria-label="게임 속도"><button type="button" data-s="spDn" title="느리게 ([)">◀</button><button type="button" data-s="spv" class="on" title="게임 속도, 누르면 ×1">×1</button><button type="button" data-s="spUp" title="빠르게 (])">▶</button></span></div><div class="mb"><span class="mtag">지도 M</span><div class="mz"><button type="button" data-z="in" aria-label="가까이" title="카메라 가까이">＋</button><button type="button" data-z="out" aria-label="멀리" title="카메라 멀리">－</button></div></div>`;
  document.body.appendChild(box);box.querySelector(".mb").prepend(mini);
  box.querySelector('[data-z="in"]').onclick=e=>{e.stopPropagation();click("zin");};box.querySelector('[data-z="out"]').onclick=e=>{e.stopPropagation();click("zout");};
  if(window.Notify){const b=Notify.bellBtn();box.querySelector(".mh").appendChild(b);}
  // 시계는 본체가 #clock/#day 글자를 바꿀 때만 따라 바꾼다
  const tag=box.querySelector(".mtag");const sync=()=>{const c=$("clock"),d=$("day");if(c&&$("hx-clk").textContent!==c.textContent)$("hx-clk").textContent=c.textContent;if(d){const t=d.textContent+", 지도 M";if(tag.textContent!==t)tag.textContent=t;if($("hx-clk").title!==d.textContent)$("hx-clk").title=d.textContent;}};sync();
  const mo=new MutationObserver(sync);for(const id of ["clock","day"]){const el=$(id);if(el)mo.observe(el,{childList:true,characterData:true,subtree:true});}
  if(window.Panels)Panels.make(box,{id:"mini",title:"미니맵",icon:"🗺️",handle:box.querySelector(".mh"),min:true,close:true});
  let lastRb=-1;const rb=()=>{const r=box.getBoundingClientRect();if(!box.classList.contains("pn-closed")&&r.height<80&&!box.classList.contains("pn-min"))return;const v=box.classList.contains("pn-closed")||!r.height?10:Math.round(r.bottom);if(v!==lastRb){lastRb=v;document.documentElement.style.setProperty("--hud-right-b",v+"px");}};
  if(window.ResizeObserver)new ResizeObserver(rb).observe(box);rb();if(window.Panels)Panels.on("change",()=>setTimeout(rb,0));addEventListener("resize",rb);}

/* ───────── 상태판 보강: 게임 속도(대리), 휴대폰 레벨 ───────── */
function buildHudBits(){const hud=$("hud");if(!hud||$("hx-speed"))return;
  const sp=document.createElement("div");sp.id="hx-speed";sp.innerHTML=`<span class="lab">게임 속도</span><button type="button" data-s="sp0" title="정지, 재생 (0)" aria-label="정지, 재생">⏯</button><button type="button" data-s="spDn" title="느리게 ([)" aria-label="느리게">◀</button><button type="button" data-s="spv" class="on" title="×1로 (누르기)" aria-label="게임 속도">×1</button><button type="button" data-s="spUp" title="빠르게 (])" aria-label="빠르게">▶</button>`;
  sp.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{click(b.dataset.s);setTimeout(spSync,30);});hud.appendChild(sp);
  const h1=hud.querySelector("h1");if(h1&&h1.parentElement!==hud){h1.parentElement.id="hx-hudhead";h1.parentElement.classList.add("ui-keep");}
  const rh=$("rpgHud");if(rh)rh.classList.add("ui-keep");
  if(window.Panels){const h1=hud.querySelector("h1");const hd=h1&&h1.parentElement;if(hd)Panels.make(hud,{id:"hud",title:"상태판",icon:"📊",handle:hd,min:true,close:false});}}
function mspBind(){const w=$("hx-msp");if(!w||w.dataset.b)return;w.dataset.b=1;w.querySelectorAll("[data-s]").forEach(b=>b.onclick=e=>{e.stopPropagation();click(b.dataset.s);setTimeout(spSync,30);});}
function spSync(){mspBind();{const v=$("spv"),m=document.querySelector('#hx-msp [data-s="spv"]');if(v&&m&&m.textContent!==v.textContent)m.textContent=v.textContent;}const v=$("spv"),m=document.querySelector('#hx-speed [data-s="spv"]');if(v&&m&&m.textContent!==v.textContent){m.textContent=v.textContent;}const p=$("sp0"),mp=document.querySelector('#hx-speed [data-s="sp0"]');if(p&&mp){const paused=/재생|▶/.test(p.textContent)||p.classList.contains("on");mp.classList.toggle("on",paused);}}

/* ───────── 지금 할 만한 것 한 줄 ───────── */
function buildNow(){if($("hx-now"))return;const el=document.createElement("div");el.id="hx-now";el.className="panel none";el.setAttribute("aria-label","지금 할 만한 것");el.innerHTML=`<div class="nw" aria-live="polite"></div>`;document.body.appendChild(el);
  el.querySelector(".nw").addEventListener("click",e=>{const s=e.target.closest(".seg");if(!s)return;const a=s.dataset.a;
    if(a==="class"){const c=nextClass();if(c&&c.b&&window.__ui){__ui.openMap();__ui.selectB(c.b,true);}else G.showTT&&G.showTT();}
    else if(a==="bus"){const s2=nearStopInfo();if(s2&&window.__ui)__ui.focusAt(s2.x,s2.z,1.4);}
    else if(a==="today"){window.CoreLoop&&CoreLoop.today();}else if(a==="rest"){const U=window.__ui;if(U&&G.BUDLE)U.focusAt(G.BUDLE.p[0][0],G.BUDLE.p[0][1],1);}
    else if(a==="track"){const Q=window.QuestNav;Q&&Q.autoTo();}});
  if(window.Panels)Panels.make(el,{id:"now",title:"지금",icon:"💡",defMin:{desk:false,phone:true},min:true,close:true});}
function nextClass(){const P=G&&G.P;if(!P||!P.classes)return null;let best=null;for(const c of P.classes){if(c.st!=="todo")continue;if(!best||c.h<best.h)best=c;}return best;}
function nearStopInfo(){const S=window.Shuttle,P=G&&G.P;if(!S||!P||P.riding)return null;let best=null,bd=1e9;for(const s of T(()=>S.stops(),[])){const d=Math.hypot(s.x-P.x,s.z-P.z);if(d<bd){bd=d;best=s;}}
  if(!best||bd>320)return null;const nb=T(()=>S.nextBus(best.id),null);if(!nb)return null;return {name:best.name,min:nb.min,line:nb.lineName,x:best.x,z:best.z,d:bd};}
let nowKey="";
function nowTick(){if(document.hidden)return;const el=$("hx-now");if(!el||!G||!G.P)return;const segs=[];const P=G.P;
  const c=nextClass();if(c){const m=Math.round(c.h*60-(G.t%1440));if(m>-5&&m<180){segs.push(["class",m>0?`📚 다음 수업 <b>${m}분 후</b>, ${E((c.b&&c.b.dong?c.b.dong+"동":c.room||"").toString())}`:`📚 수업 <b>지금</b>, ${E(c.room||"")}`,m<10]);}}
  const s=nearStopInfo();if(s)segs.push(["bus",`🚌 셔틀 <b>${s.min<0.6?"곧 도착":Math.round(s.min)+"분 후"}</b>, ${E(s.name)}`]);
  const C=window.CoreLoop;const gs=T(()=>C.S.day.goals,null);if(gs&&gs.length){const d=gs.filter(g=>g.done).length;if(d<gs.length)segs.push(["today",`📅 오늘 목표 <b>${d}/${gs.length}</b>`]);}
  if(P.st<25)segs.push(["rest",`😮‍💨 체력 <b>${Math.round(P.st)}</b>, 버들골, 학식에서 쉬기`,true]);
  if(!segs.length){const cur=T(()=>QuestNav.current(),null);if(cur)segs.push(["track",`🧭 ${E(String(cur.title).slice(0,26))}, <b>G 자동 이동</b>`]);}
  const k=segs.map(x=>x[0]+x[1]).join("|");if(k===nowKey)return;nowKey=k;el.classList.toggle("none",!segs.length);
  el.querySelector(".nw").innerHTML=segs.slice(0,3).map(x=>`<button type="button" class="seg${x[2]?" warn":""}" data-a="${x[0]}">${x[1]}</button>`).join("");}

/* ───────── 더보기 ───────── */
let moreEl=null;
const CATS=[
  ["explore","compass",L("탐험","Explore")],
  ["play","spark",L("놀이","Play")],
  ["campus","cap",L("학교생활","Campus")],
  ["me","profile",L("내 정보","Profile")],
  ["settings","sliders",L("설정","Settings")]
];
// Match actions by ID, including those registered after boot. Visible labels change by role and language.
const GROUPS=[
  ["explore",L("이동과 여행","Travel"),"vhHudBtn tour-btn tour-cam fpv fpvBtn mvSetBtn fieldBtn sv-btn"],
  ["explore",L("가볼 곳","Places"),"compass exBtn dining pk-rooms pk-snupilab"],
  ["play",L("도전과 수집","Challenges"),"fh-btn wl-btn wildBtn coBtn lg-btn endgame smBtn"],
  ["play",L("함께 놀기","Play together"),"who net-chip pk-npcpossess"],
  ["campus",L("학기 일정","Semester"),"ttBtn goalBtn clubBtn lifeBtn lxBtn"],
  ["campus",L("직업과 의뢰","Jobs and requests"),"jobact jobquests jobcoop moneyBtn prHudBtn pr-crown"],
  ["me",L("캐릭터와 장비","Character and gear"),"charBtn bagBtn wardrobe titles titleBtn em-qbtn"],
  ["me",L("성장과 역할","Progress"),"vitals tree rpgBtn jobBtn"],
  ["settings",L("환경 설정","Preferences"),"ui-setBtn ui-muteBtn notify langToggle keys"]
];
function more(){
  if(moreEl&&!moreEl.hidden){closeMore();return;}
  if(!moreEl){
    const m=moreEl=document.createElement("div");
    m.id="hx-more";m.className="ui-ov";m.setAttribute("role","dialog");m.setAttribute("aria-label","더보기");
    const find=L("기능 찾기","Find a feature");
    m.innerHTML=`<div class="ui-sheet">
      <div class="ui-head"><h2>더보기</h2><input type="search" id="hx-find" autocomplete="off" placeholder="${find}" aria-label="${find}"><button type="button" class="ui-x" aria-label="닫기">✕</button></div>
      <div class="hx-cats" role="group" aria-label="${L("기능 분류","Categories")}">${CATS.map(([id,icon,name])=>`<button type="button" data-cat="${id}">${window.UIRefine?.svg?.(icon)||""}${name}</button>`).join("")}</div>
      <div class="ui-body"></div><div role="status" hidden>${L("일치하는 기능이 없어요.","No matches found.")}</div></div>`;
    document.body.appendChild(m);
    m.onclick=e=>{if(e.target===m)closeMore();};
    m.querySelector(".ui-x").onclick=closeMore;
    for(const b of m.querySelectorAll("[data-cat]"))b.onclick=()=>filterMore(b.dataset.cat);
    $("hx-find").oninput=()=>filterMore();
    m.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==="Escape"){
        e.preventDefault();e.stopPropagation();
        if($("hx-find").value)filterMore(m.dataset.page);else closeMore();
      }else if(e.key==="Tab"){
        e.stopPropagation();
        const tabs=[...m.querySelectorAll("button:enabled,input,summary")].filter(b=>b.getClientRects().length);
        if(e.target===tabs[e.shiftKey?0:tabs.length-1]){e.preventDefault();tabs[e.shiftKey?tabs.length-1:0].focus();}
      }else if(e.target.dataset.cat&&["ArrowLeft","ArrowRight"].includes(e.key)){
        e.preventDefault();e.stopPropagation();
        const tabs=[...m.querySelectorAll("[data-cat]")],b=tabs[(tabs.indexOf(e.target)+(e.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length];
        b.click();b.focus();
      }else if(e.target===$("hx-find")||e.key===" "||e.key==="Enter")e.stopPropagation();
    };
  }
  renderMore();filterMore("explore");moreEl.hidden=false;$("hx-more-btn")?.setAttribute("aria-expanded","true");
  moreEl.querySelector("[data-cat]").focus({preventScroll:true});snd("open");
}
function closeMore(){
  if(!moreEl||moreEl.hidden)return;
  moreEl.hidden=true;$("hx-more-btn")?.setAttribute("aria-expanded","false");$("hx-more-btn")?.focus({preventScroll:true});snd("close");
}
function filterMore(page){
  const m=moreEl,body=m.querySelector(".ui-body"),input=$("hx-find");
  if(page){m.dataset.page=page;input.value="";}
  const norm=s=>s.toLowerCase().replace(/\s+/g,""),q=norm(input.value);
  const filtering=q||m.classList.contains("searching");m.classList.toggle("searching",!!q);
  if((q||page==="settings")&&!body.querySelector(".hx-scale"))moreSettings(body);
  for(const b of m.querySelectorAll("[data-cat]"))b.setAttribute("aria-pressed",String(!q&&m.dataset.page===b.dataset.cat));
  let found=false;
  for(const s of body.children){
    const list=s.querySelector(".hx-grid");
    let show=q?!list&&norm(s.textContent).includes(q):m.dataset.page===s.dataset.group;
    if(list&&filtering){
      for(const b of list.children){
        const hide=!!q&&!norm(b.textContent+" "+b.title).includes(q);
        if(b.hidden!==hide)b.hidden=hide;
        if(q&&!hide)show=true;
      }
    }
    if(s.hidden===show)s.hidden=!show;
    if(show)found=true;
  }
  body.hidden=!found;m.querySelector("[role=status]").hidden=found;
  body.scrollTop=0;
}
function renderMore(){
  const items=new Map(REG);
  for(const b of document.querySelectorAll("#hud .btns button,#hud .ui-quick button,[data-hud-more],#sv-btn")){
    const id=b.id;if(!id||BAR_SKIP.has(id)||REG.get(id)?.top)continue;
    if(!b.closest(".btns")&&getComputedStyle(b).display==="none")continue;
    const a=labelOf(b);
    items.set(id,{name:a.n,icon:a.i,key:a.k,title:b.title,on:b.classList.contains("on"),fn:()=>b.click()});
  }
  if(items.has("fpv")){items.delete("fpvBtn");items.set("fpv",{...items.get("fpv"),key:"C",on:$("fpvBtn")?.classList.contains("on")});}
  if(items.has("titles"))items.delete("titleBtn");
  const extra=(id,icon,name,key,fn)=>{if(!items.has(id))items.set(id,{icon,name,key,fn});};
  if(phone())extra("bagBtn","🎒","가방","I",openBag);
  extra("wardrobe","👕","옷장",T(()=>Vehicles.wantsV(),false)?"":"V",()=>window.CampusAvatar?CampusAvatar.open():window.Custom?.open());
  extra("ttBtn","🗓️","주간 시간표","T",()=>G.showTT?.());
  extra("notify","🔔","알림 센터","",()=>window.Notify?.open());
  extra("keys","⌨️",L("단축키","Shortcuts"),"F1",help);
  extra("ui-setBtn","⚙️","설정","",()=>window.__ui?.openSettings());
  if($("langToggle"))extra("langToggle","🔤",document.documentElement.lang==="en"?"한국어":"English","",()=>click("langToggle"));

  const frag=document.createDocumentFragment();
  function group(cat,title,ids){
    const actions=ids.filter(id=>items.has(id));if(!actions.length)return;
    const s=document.createElement("section");s.dataset.group=cat;
    s.innerHTML=`<h3>${E(title)}</h3><div class="hx-grid rf-list"></div>`;
    for(const id of actions){
      const a=items.get(id);items.delete(id);
      const b=document.createElement("button");b.type="button";b.dataset.id=id;
      const name=id==="vitals"?L("상세 능력치","Detailed stats"):String(a.name||id).replace(/\s*\([A-Z0-9]\)\s*$/,"");
      b.innerHTML=`<span class="i" aria-hidden="true">${E(a.icon||"•")}</span><span>${E(name)}</span>${a.key?`<kbd>${E(a.key)}</kbd>`:""}`;
      if(id==="langToggle")b.dataset.i18nSkip=1;
      b.title=a.title||name;if(a.on)b.className="on";
      b.onclick=()=>{closeMore();setTimeout(()=>{try{a.fn();}catch(e){console.warn("HUD.more",id,e);}},0);};
      s.lastChild.append(b);
    }
    frag.append(s);
  }
  for(const [cat,title,ids] of GROUPS)group(cat,title,ids.split(" "));
  group("explore",L("바로 가기","Quick access"),[...items.keys()].filter(id=>items.get(id).top));
  group("play",L("다른 활동","More activities"),[...items.keys()]);
  moreEl.querySelector(".ui-body").replaceChildren(frag);
}
function moreSettings(body){
  const frag=document.createDocumentFragment();
  function row(node){const r=document.createElement("div");r.className="hx-row";node.append(r);return r;}
  function section(name){
    const s=document.createElement("section");s.innerHTML=`<h3>${name}</h3>`;frag.append(s);return s;
  }
  function button(r,text,fn){
    const b=document.createElement("button");b.type="button";b.textContent=text;b.onclick=fn;r.append(b);return b;
  }
  const speed=row(section("게임 속도")),note=document.createElement("span");note.className="note";
  for(const [id,name] of [["sp0","⏯ 정지, 재생"],["spDn","◀ 느리게"],["spv","×1"],["spUp",L("빠르게 ▶","Faster ▶")]]){
    const b=button(speed,name,()=>{click(id);spSync();sync();});b.dataset.s=id;b.disabled=!!$(id)?.disabled;
  }
  function sync(){
    const v=speed.querySelector('[data-s="spv"]'),value=$("spv")?.textContent||"×1",n=$("spNote")?.textContent||"";
    if(v.textContent!==value)v.textContent=value;
    if(note.textContent!==n)note.textContent=n;
  }
  speed.append(note);sync();
  window.HUD.appendMoreScale(moreEl,frag);
  if(window.Panels){
    const s=section("화면 패널"),panels=row(s),tools=row(s);
    button(tools,"✥ UI 배치 편집 (F2)",()=>{closeMore();Panels.edit(true);}).className="pri";
    const lock=button(tools,"",()=>{Panels.lock();syncLock();});
    const syncLock=()=>{lock.textContent=Panels.locked?"🔒 배치 잠금 풀기":"🔓 배치 잠그기";};
    function redraw(){
      panels.replaceChildren();
      for(const p of Panels.list()){
        if(!p.canClose&&!p.min)continue;
        const b=button(panels,`${p.icon||""} ${p.title}, ${p.closed?"닫힘 → 열기":p.min?"접힘 → 펼치기":"보임"}`,()=>{Panels.get(p.id)?.open();redraw();});
        b.disabled=!p.closed&&!p.min;
      }
      syncLock();
    }
    button(tools,"↺ 배치 초기화",()=>{Panels.resetAll();redraw();});
    button(tools,"🙈 UI 숨기기 (H)",()=>{closeMore();window.__uiLayout?.setClean(true);});
    redraw();
    const n=document.createElement("p");n.className="note";n.textContent=phone()?"패널 머리 부분을 길게 누르면 옮길 수 있어요. 두 번 누르면 접혀요.":"패널 머리 부분을 끌어서 옮기고, 더블클릭하면 접혀요. — 최소화, ✕ 닫기.";s.append(n);
  }
  for(const s of frag.children)s.dataset.group="settings";
  body.append(frag);
}

/* ───────── 단축키 도움말 (한 장) ───────── */
let helpEl=null;
const K=(...k)=>k.map(x=>`<kbd>${x}</kbd>`).join(" ");
function help(){if(!helpEl){helpEl=document.createElement("div");helpEl.id="hx-help";helpEl.className="ui-ov";helpEl.setAttribute("role","dialog");helpEl.setAttribute("aria-label","단축키 도움말");
    const g=[["🚶 움직이기",[[K("W","A","S","D"),"걷기 (방향키도 됨)"],[K("Shift"),"달리기 (누르고 있기)"],[K("CapsLock"),"달리기 고정"],[K("R"),"자동 달리기"],["드래그, 휠","시점 돌리기, 거리"]]],
      ["🖐 행동",[[K("E")+" / "+K("Space"),"말 걸기, 타기, 들어가기, 줍기"],[K("F"),"공동 보스 공격"],[K("P")+" "+K("O"),"사진 모드"],[K("V"),"옷장(꾸미기), 내 탈것이 있으면 타기, 내리기"],[K("Z"),"몸짓 휠"],[K("U"),"내 방(기숙사)"]]],
      ["🛴 이동 수단",[[K("G"),"추적 목표로 자동 이동 / 멈춤"],[K("N"),"다음 목표로 추적 바꾸기"],[K("B"),"공유 킥보드 타기, 내리기"],[K("E"),L("차 옆에서 탑승, 운전 중 하차","Enter a nearby car or get out while driving")],[K("W/S","A/D","Space"),L("가속과 후진, 조향, 제동","Accelerate and reverse, steer, brake")],[K("X"),"택시 부르기"],["🚗","탈것 상회: 차, 오토바이 사기, 흥정, 레이싱 (오른쪽 아래)"],[K("Tab")+" 길게","빠른 선택 휠"]]],
      ["📒 창",[[K("Tab"),"게임 메뉴"],[K("I")+" "+K("K")+" "+K("Q"),"가방, 스킬, 퀘스트"],[K("M"),"캠퍼스 지도"],[K("T"),"주간 시간표"],[K("J"),"여행 수첩"],[K("L"),"전설 도감"],[K("Y"),"야생의 관악 도감"],[K("Esc"),"창 닫기, 일시정지"]]],
      ["⏱ 시간",[[K("[")+" "+K("]"),L("게임 시계 느리게, 빠르게 (이동 속도는 일정)","Slow down or speed up the clock (travel speed stays the same)")],[K("0"),"정지, 재생"]]],
      ["🖥 화면",[[K("H"),"UI 전부 숨기기, 다시 보이기"],[K("F2"),"UI 배치 편집(패널 옮기기)"],[K("?")+" "+K("F1"),"이 도움말"],["🔔","알림 센터 (미니맵 위)"]]]];
    helpEl.innerHTML=`<div class="ui-sheet"><div class="ui-head"><h2>⌨️ 조작 한눈에</h2><span class="sp"></span><button type="button" class="ui-x" aria-label="닫기">✕</button></div><div class="ui-body">
      <div class="hx-keys">${g.map(([h,rows])=>`<section><h3>${h}</h3><dl>${rows.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join("")}</dl></section>`).join("")}</div>
      <section><h3>📱 휴대폰</h3><p class="note" style="font-size:12.5px">왼쪽 아래 조이스틱으로 걷기, 오른쪽 아래 큰 버튼은 근처 대상에 맞춰 <b>E 말 걸기/타기/들어가기</b>, 대상이 없으면 달리기, 둘레의 🛴 킥보드 🚕 택시 🚗 탈것 상회 ▶ 자동 이동 🎡 빠른 선택, 아래 줄 ⋯ 더보기에 나머지 기능, 패널 머리를 길게 누르면 옮기기, 두 손가락으로 확대</p></section></div></div>`;
    document.body.appendChild(helpEl);helpEl.addEventListener("click",e=>{if(e.target===helpEl)closeHelp();});helpEl.querySelector(".ui-x").onclick=closeHelp;}
  else if(!helpEl.hidden){closeHelp();return;}helpEl.hidden=false;snd("open");}
function closeHelp(){if(helpEl&&!helpEl.hidden){helpEl.hidden=true;snd("close");}}

/* ───────── 빠른 선택 휠 ───────── */
let wheelEl=null,hot=-1;
function wheelItems(){const on=T(()=>__net.status()==="online",false);const it=[
  ["🛴","킥보드","B",()=>Move.ride()],["🚕","택시","X",()=>Taxi.call()],["▶","자동 이동","G",()=>QuestNav.autoTo()],["🏃","자동 달리기","R",()=>Move.autorun()],
  ["🗺️","지도","M",()=>__ui.openMap()],["📷","사진","P",()=>Tour.photo?Tour.photo():key("p")],["👕","옷장","V",()=>window.CampusAvatar?CampusAvatar.open():window.Custom?.open()],
  on?["👋","인사 이모트","",()=>__net.emote("👋")]:["🔔","알림","",()=>Notify.open()]];return it;}
function wheel(holdMode){if(wheelEl){closeWheel(false);return;}const items=wheelItems();hot=-1;
  wheelEl=document.createElement("div");wheelEl.id="hx-wheel";wheelEl.setAttribute("role","dialog");wheelEl.setAttribute("aria-label","빠른 선택");
  const n=items.length;wheelEl.innerHTML=`<div class="wh">${items.map((x,i)=>{const a=(-90+i*360/n)*Math.PI/180;return `<button type="button" class="it" data-i="${i}" style="left:${50+38*Math.cos(a)}%;top:${50+38*Math.sin(a)}%"><span class="i">${x[0]}</span><span>${x[1]}${x[2]?` <kbd>${x[2]}</kbd>`:""}</span></button>`;}).join("")}<div class="ctr"><b>빠른 선택</b>${holdMode?"방향을 가리키고 Tab을 떼세요":"골라 누르세요"}</div></div>`;
  document.body.appendChild(wheelEl);snd("open");wheelEl.__items=items;
  wheelEl.addEventListener("click",e=>{const b=e.target.closest(".it");if(b){hot=+b.dataset.i;closeWheel(true);}else if(e.target===wheelEl)closeWheel(false);});
  wheelEl.addEventListener("pointermove",e=>{const r=wheelEl.querySelector(".wh").getBoundingClientRect();const dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);if(Math.hypot(dx,dy)<r.width*0.16){setHot(-1);return;}
    let a=Math.atan2(dy,dx)*180/Math.PI+90;a=(a+360+180/n)%360;setHot(Math.floor(a/(360/n)));});}
function setHot(i){if(i===hot||!wheelEl)return;hot=i;wheelEl.querySelectorAll(".it").forEach((b,j)=>b.classList.toggle("hot",j===i));}
function closeWheel(run){if(!wheelEl)return;const it=wheelEl.__items;const i=hot;wheelEl.remove();wheelEl=null;snd("close");if(run&&i>=0&&it[i])try{it[i][3]();}catch(e){console.warn("wheel",e);}}

/* ───────── 키: ?, F1 도움말, Tab 길게 휠(짧게는 원래 게임 메뉴) ───────── */
let tabT=0,tabHeld=false,tabDown=false;
const typing=t=>t&&(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||t.isContentEditable);
addEventListener("keydown",e=>{if(typing(e.target))return;
  if((e.key==="?"||e.key==="F1")&&!e.ctrlKey&&!e.metaKey){e.preventDefault();help();return;}
  if(e.key==="Escape"){if(wheelEl){closeWheel(false);e.stopImmediatePropagation();return;}if(helpEl&&!helpEl.hidden){closeHelp();e.stopImmediatePropagation();return;}if(moreEl&&!moreEl.hidden){closeMore();e.stopImmediatePropagation();return;}}
  if(e.key==="Tab"&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
    if(document.querySelector("#gm-menu")||$("gm-title")||document.querySelector(".ui-ov:not([hidden])")||$("core-ov"))return;// 메뉴가 열려 있으면 원래대로
    e.preventDefault();e.stopImmediatePropagation();if(e.repeat||tabDown)return;tabDown=true;tabHeld=false;
    tabT=setTimeout(()=>{tabHeld=true;wheel(true);},320);}},true);
addEventListener("keyup",e=>{if(e.key!=="Tab"||!tabDown)return;tabDown=false;clearTimeout(tabT);e.preventDefault();
  if(tabHeld){closeWheel(true);}else{const GM=window.GameMenu;if(GM)GM.isOpen?GM.close():GM.open(GM.tab||"char");}},true);

/* ───────── 창 공통: #card에 ✕, 설정에 'UI 배치' ───────── */
function cardX(){const c=$("card");if(!c||$("hx-cardx"))return;const b=document.createElement("button");b.type="button";b.id="hx-cardx";b.textContent="✕";b.title="닫기 (Esc)";b.setAttribute("aria-label","카드 닫기");
  b.onclick=()=>{try{G.closeCard();}catch(_){c.hidden=true;}};c.prepend(b);}
function settingsHook(){new MutationObserver(()=>{const s=$("ui-set");if(!s||s.__hx)return;s.__hx=1;const body=s.querySelector(".ui-body");if(!body)return;
  const sec=document.createElement("section");sec.innerHTML=`<h3>UI 배치</h3><div class="hx-row"><button type="button" data-a="edit" class="pri">✥ UI 배치 편집 (F2)</button><label class="ui-chk"><input type="checkbox" data-a="lock"> 배치 잠금</label><button type="button" data-a="reset">↺ 배치 초기화</button><button type="button" data-a="help">⌨️ 단축키 (F1)</button></div><p class="note">패널(상태판, 미니맵, 추적기, 채팅, 수첩, 지금 줄)을 끌어서 옮기고 — 로 접을 수 있어요. 배치는 컴퓨터와 휴대폰에 따로 저장돼요.</p>`;
  body.insertBefore(sec,body.children[2]||null);const lk=sec.querySelector('[data-a="lock"]');const syncL=()=>{lk.checked=!!(window.Panels&&Panels.locked);};syncL();
  sec.querySelector('[data-a="edit"]').onclick=()=>{__ui.closeSettings();Panels.edit(true);};lk.onchange=()=>{Panels.lock(lk.checked);};
  sec.querySelector('[data-a="reset"]').onclick=()=>{Panels.resetAll();};sec.querySelector('[data-a="help"]').onclick=()=>{__ui.closeSettings();help();};}).observe(document.body,{childList:true});}

/* ───────── 패널 등록(다른 모듈 요소) ───────── */
function panelize(){const Pn=window.Panels;if(!Pn)return true;let done=true;
  const tr=$("qn-tracker");if(tr&&!tr.dataset.pn){const h=tr.querySelector(".qh b");if(h)Pn.make(tr,{id:"tracker",title:"목표",icon:"🧭",defMin:{desk:false,phone:true},handle:h,ctlInto:tr.querySelector(".qh"),min:true,close:true});}else if(!tr)done=false;
  const side=$("side");if(side&&!side.dataset.pn){Pn.make(side,{id:"side",title:"학기 수첩",icon:"📒",defMin:{desk:false,phone:true},min:true,close:true,onClose:()=>{side.hidden=true;},keepOnClose:true});}
  const ch=document.querySelector("#net-box .ui-chathead");if(ch&&!$("net-box").dataset.pn){Pn.make($("net-box"),{id:"chat",title:"채팅",icon:"💬",handle:ch,min:false,close:false,important:false,dragButtons:true});ch.style.pointerEvents="auto";}else if(!ch&&window.__net)done=false;
  const vb=$("vh-btn");if(vb&&!vb.dataset.pn){Pn.make(vb,{id:"vehbtn",title:L("내 탈것","My Vehicle"),icon:"🚗",handle:vb,min:false,close:false,dragButtons:true});}
  const pc=$("pr-crown");if(pc&&!pc.dataset.pn){Pn.make(pc,{id:"prcrown",title:L("총장","President"),icon:"👑",handle:pc,min:false,close:false,dragButtons:true});}
  const prp=$("pr-panel");if(prp&&!prp.dataset.pn){const ph=prp.querySelector(".hd");if(ph)Pn.make(prp,{id:"prpanel",title:L("총장 패널","President Panel"),icon:"👑",handle:ph,min:false,close:false});}
  return done;}

/* ───────── 시작 ───────── */
function boot(){G=window.__g;const st=document.createElement("style");st.id="hx-css";st.textContent=CSS;document.head.appendChild(st);
  buildMini();buildHudBits();buildBar();buildMove();buildNow();cardX();settingsHook();
  // 수첩은 처음에는 닫아 둔다(행동 줄 📒로 연다). 사용자가 연 적이 있으면 그대로
  const side=$("side");const L=window.__uiLayout;if(side&&!(L&&L.state&&L.state.side===true))side.hidden=true;
  let n=0;const pz=setInterval(()=>{if(panelize()||++n>60)clearInterval(pz);},1000);
  let m=0;const sg=setInterval(()=>{if(buildSug()||++m>40)clearInterval(sg);},1000);
  setInterval(ctxTick,300);setInterval(()=>{if(!document.hidden){moveTick();spSync();}},700);setInterval(nowTick,2000);nowTick();
  // 📅 오늘 안 본 날이면 점
  setInterval(()=>{const d=$("cl-btn"),t=$("hx-today");if(d&&t)t.classList.toggle("dot",d.classList.contains("dot"));},2000);
  // 🏆 랭킹 배지: 순위가 바뀌었으면 ▲n/▼n, 지난번에 연 뒤 새 개인 기록이면 N (scores.js Scores.badge)
  let bdgK="";setInterval(()=>{const b=$("hx-rank");if(!b)return;const r=T(()=>Scores.badge(),null);const k=r?(r.d?(r.d>0?"▲"+r.d:"▼"+(-r.d)):"N"):"";if(k===bdgK)return;bdgK=k;
    let s=b.querySelector(".hx-bdg");if(!k){if(s)s.remove();return;}if(!s){s=document.createElement("span");s.className="hx-bdg";s.setAttribute("aria-hidden","true");b.appendChild(s);}
    s.textContent=k;s.classList.toggle("up",!!(r.d&&r.d>0));},3000);}
const w=setInterval(()=>{if(window.__g&&__g.P&&$("hud")&&document.querySelector("#hud .btns")){clearInterval(w);setTimeout(boot,300);}},300);

function register(id,o){if(!id||!o||typeof o.fn!=="function")return false;REG.set(String(id),Object.assign({},o));return true;}
function unregister(id){return REG.delete(String(id));}
window.HUD={more,help,wheel,register,unregister,registered:()=>[...REG.keys()],refresh:()=>{nowKey="";nowTick();},slots:{suggest:"--hud-suggest-right/--hud-suggest-bottom",wild:"--hud-wild-right/--hud-wild-bottom"}};
})();

/* ───────── 휴대폰 편의(2026-11-29 사용자: "폰에서 UI가 많이 가린다") ─────────
   - UI 크기(--ui-scale 70~130%), 글자 크기(--font-scale) 따로, 기기 종류별 저장 gwanak.uiscale.v1. 첫 실행은 화면 크기로 기본값(작은 폰 85%)
   - 휴대폰 기본: 상태판은 한 줄(#hx-line, 누르면 펼침), 추적기는 한 줄, 수첩은 숨김(⋯ 더보기 › 📒), 미니맵 작게(누르면 큰 지도)
   - 몰입 모드(body.hx-imm): 두 손가락 톡 또는 ⛶ 버튼 → 조이스틱, 큰 행동 버튼만 남김
   - 가로 화면(높이 500px 이하 터치)도 휴대폰 배치. safe-area 지킴
   - 시트, 카드는 위쪽 손잡이를 아래로 쓸어내리면 닫힘 */
(()=>{
const $=id=>document.getElementById(id);
const mq=matchMedia("(max-width:760px),(max-height:500px) and (pointer:coarse)");const dev=()=>mq.matches?"phone":"desk";
const SK="gwanak.uiscale.v1";let SC={};try{SC=JSON.parse(localStorage.getItem(SK)||"{}")||{};}catch(_){}
// 휴대폰은 '화면 글자와 버튼 크기' 세 단계(작게, 보통, 크게). 기본 작게(2026-11-30 사용자: "모바일에서 너무 작다는거 같아서, 모바일은 UI 작게, 글씨 작게").
// 값은 세로, 가로가 따로(가로는 화면 높이가 낮아 더 작게). 예전 슬라이더로 직접 맞춘 값(size 없음)은 '직접'으로 그대로 둔다
const L=(ko,en)=>{try{return window.I18N&&I18N.L?I18N.L(ko,en):ko;}catch(_){return ko;}};
const PRESET_PH={s:{p:0.82,l:0.75,font:0.96},m:{p:0.92,l:0.85,font:1},l:{p:1.04,l:0.96,font:1.06}};
const PRESET_DK={s:{p:0.9,l:0.9,font:0.95},m:{p:1,l:1,font:1},l:{p:1.12,l:1.12,font:1.08}};
const presets=()=>dev()==="desk"?PRESET_DK:PRESET_PH;
const land=()=>innerWidth>innerHeight;
function defScale(){return {size:dev()==="desk"?"m":"s"};}
const cur=()=>SC[dev()]||(SC[dev()]=defScale());
// 실제로 쓸 값: 단계를 골랐으면 단계 표에서(세로, 가로), 아니면 저장된 숫자
function eff(){const c=cur();const pr=presets()[c.size];if(pr){let ui=land()?pr.l:pr.p;const m=Math.min(innerWidth,innerHeight);if(dev()==="phone"&&m<=350&&!land())ui-=0.03;
    // 글 패널(카드, 추적기, 알림)은 UI x 글자 배율이 0.8 밑으로 안 내려가게(본문 14px → 11px 이상)
    const font=dev()==="phone"?Math.max(pr.font,0.8/ui):pr.font;return {ui:+ui.toFixed(2),font:+font.toFixed(3),size:c.size};}
  return {ui:+c.ui||1,font:+c.font||1,size:"c"};}
function applyScale(){const c=eff();const R=document.documentElement.style;R.setProperty("--ui-scale",String(c.ui));R.setProperty("--font-scale",String(c.font));R.setProperty("--ui-s",String(c.ui));
  try{document.body&&(document.body.dataset.uisize=c.size);}catch(_){}}
function saveSC(){try{localStorage.setItem(SK,JSON.stringify(SC));}catch(_){}}
function setScale(k,v){const e=eff();const c=SC[dev()]={ui:e.ui,font:e.font};c[k]=Math.max(0.7,Math.min(1.3,+v||1));saveSC();applyScale();}
function setSize(sz){if(!presets()[sz])return;SC[dev()]={size:sz};saveSC();applyScale();try{window.PhoneUI&&PhoneUI.relayout();}catch(_){}}
function scaleControls(){const d=document.createElement("div");const c=eff();
  const seg=`<div class="ui-sl hx-size"><span>${L("화면 글자와 버튼 크기","Text and button size")}</span><span class="hx-seg" role="group">${[["s",L("작게","Small")],["m",L("보통","Medium")],["l",L("크게","Large")]].map(([k,t])=>`<button type="button" data-sz="${k}" class="${c.size===k?"on":""}" aria-pressed="${c.size===k}">${t}</button>`).join("")}</span></div>`;
  d.innerHTML=`${seg}<details class="hx-fine"${c.size==="c"?" open":""}><summary>${L("세부 조절","Fine tune")}</summary>
  <div class="ui-sl"><span>UI 크기</span><input type="range" min="70" max="130" step="5" data-k="ui" value="${Math.round(c.ui*100)}" aria-label="UI 크기"><output>${Math.round(c.ui*100)}%</output></div>
  <div class="ui-sl"><span>글자 크기</span><input type="range" min="70" max="130" step="5" data-k="font" value="${Math.round(c.font*100)}" aria-label="글자 크기"><output>${Math.round(c.font*100)}%</output></div></details>
  <p class="note">${dev()==="phone"?"휴대폰":"컴퓨터"}에 따로 저장돼요. <button type="button" data-a="def">기본값</button></p>`;
  d.querySelectorAll("input").forEach(i=>{i.addEventListener("input",()=>{i.nextElementSibling.textContent=i.value+"%";setScale(i.dataset.k,i.value/100);d.querySelectorAll("[data-sz]").forEach(b=>{b.classList.remove("on");b.setAttribute("aria-pressed","false");});});i.addEventListener("keydown",e=>e.stopPropagation());});
  d.querySelectorAll("[data-sz]").forEach(b=>b.onclick=()=>{setSize(b.dataset.sz);const n=scaleControls();d.replaceWith(n);});
  d.querySelector('[data-a="def"]').onclick=()=>{SC[dev()]=defScale();saveSC();applyScale();const n=scaleControls();d.replaceWith(n);};return d;}
const CSS2=`
html body:not(.hx-noscale) :is(#hud,#pn-mini,#hx-bar,#hx-move,#hx-main,#hx-sug,#bk-btn,#sk-bar,#vh-btn,#pr-crown,#joy,#hx-ctx,#hx-immx){zoom:var(--ui-scale,1)}
html body:not(.hx-noscale) :is(#qn-tracker,#hx-now,#tut-panel,#nt-stack,#side,#net-box,#card,#tour-stamp,#core-pill){zoom:calc(var(--ui-scale,1) * var(--font-scale,1))}
html body:not(.hx-noscale) :is(.ui-ov>.ui-sheet,#gm-menu .book,#gm-pause .box,.cl-ov .cl-box){zoom:var(--font-scale,1)}
#hx-line{display:none}
#hx-immx{display:none}
:root{--zt:calc(var(--ui-scale,1) * var(--font-scale,1))}
/* 크기(zoom)가 걸린 요소의 위치 값은 zoom만큼 커지므로, 화면에서 잰 값(--hud-right-b 등)은 나눠 준다 */
html body:not(.hx-noscale) #qn-tracker{top:calc((var(--hud-right-b) + 8px) / var(--zt))!important}
html body:not(.hx-noscale) #tut-panel{top:calc((var(--ui-hud-b,200px) + 8px) / var(--zt))}
@media (max-width:760px),(max-height:500px) and (pointer:coarse){
 html body:not(.hx-noscale) #qn-tracker{top:calc((var(--ui-hud-b,110px) + 6px) / var(--zt))!important}
 html body:not(.hx-noscale) #hx-now{top:calc((var(--ui-hud-b,110px) + 6px) / var(--zt))}
 html body:not(.hx-noscale) #tour-stamp{top:calc((var(--hud-right-b,180px) + 8px) / var(--zt))}
 html body:not(.hx-noscale) #tut-panel{top:calc((var(--ui-hud-b,110px) + 6px) / var(--zt))}
 html body #hud.hx-open #hx-line{padding-right:84px}
}
@media (max-width:760px),(max-height:500px) and (pointer:coarse){
 #hx-line{display:flex;align-items:center;gap:8px;width:100%;min-height:36px;padding:2px 4px;background:none;border:0;color:var(--ink);font:600 13px var(--body);text-align:left;white-space:nowrap;overflow:hidden}
 #hx-line .v{font-variant-numeric:tabular-nums}#hx-line .lo{color:var(--rose)}#hx-line .ar{margin-left:auto;color:var(--muted)}
 html body #hud#hud#hud#hud#hud#hud#hud:not(.hx-open)>:not(#hx-line){display:none!important}
 html body #hud:not(.hx-open){padding:2px 8px!important;border-radius:999px}
 html body #hud.hx-open #hx-line .ar{transform:rotate(180deg)}
 /* 추적기: 접힌 상태에서는 지금 목표 한 줄 */
 html body #qn-tracker.fold{padding:3px 6px;gap:2px}
 html body #qn-tracker.fold .qr.on .s,html body #qn-tracker.fold .qr.on .m,html body #qn-tracker.fold .qx,html body #qn-tracker.fold .qh .qs,html body #qn-tracker.fold .qh .qk{display:none!important}
 html body #qn-tracker.fold .qr .t{-webkit-line-clamp:1;white-space:nowrap;text-overflow:ellipsis;display:block}
 html body #qn-tracker.fold .qr{padding:3px 5px}
 html body #qn-tracker.fold .qh b{font-size:12px}
 /* 미니맵 작게 */
 :root{--hud-right-w:104px}
 #pn-mini{width:100px}#pn-mini #mini{width:94px!important;height:105px!important}#pn-mini .mtag{display:none}#pn-mini .clk{font-size:15px}
 #pn-mini .nt-bell{min-width:30px;min-height:28px;padding:0 4px;font-size:13px}
 /* 카드도 아래 시트 */
 html body #card{left:0;right:0;transform:none;width:auto;bottom:0;max-height:72vh;border-radius:18px 18px 0 0;z-index:9;padding-bottom:calc(12px + env(safe-area-inset-bottom,0px))}
 html body #card::before{content:"";display:block;width:42px;height:5px;border-radius:3px;background:#ffffff40;margin:-4px auto 6px}
 #hx-immx{position:fixed;z-index:9;top:calc(8px + env(safe-area-inset-top,0px));right:calc(var(--hud-right-w) + 14px + env(safe-area-inset-right,0px));display:grid;place-items:center;width:40px;height:36px;padding:0;border-radius:10px;background:#17222cd0;border:1px solid var(--line);color:var(--ink);font-size:16px}
 html body #hud{right:calc(var(--hud-right-w) + 62px + env(safe-area-inset-right,0px))!important}
}
/* 가로 휴대폰: 행동 줄은 가운데(조이스틱, 큰 버튼 사이), 추적기 폭 제한 */
@media (max-height:500px) and (pointer:coarse){
 #hx-bar{left:50%!important;right:auto!important;transform:translateX(-50%)!important;width:auto;border-radius:16px 16px 0 0}
 #hx-bar>button{min-width:56px;flex:0 0 auto}
 html body #qn-tracker{width:min(330px,40vw)!important;max-height:42vh}
 html body #hud{max-width:340px}
 #hx-ctx{bottom:calc(var(--hud-bar-h) + 8px)!important;max-width:44vw}
 :root{--hud-suggest-bottom:calc(var(--hud-bar-h) + 196px)}
 .ui-ov>.ui-sheet,#gm-menu .book,.cl-ov .cl-box{width:min(720px,100vw)!important;max-height:92vh!important}
 html body #card{left:50%;right:auto;transform:translateX(-50%);width:min(640px,100vw)}
}
/* 몰입 모드: 조이스틱, 큰 행동 버튼만 */
body.hx-imm>:not(#c):not(#joy):not(#hx-main):not(#mob-brake):not(#vh-passenger):not(#hx-immx):not(script):not(style):not(link):not(.ui-ov):not(.gm-ov):not(.cl-ov):not(#card):not(#loading):not(#gm-title):not(#core-ov):not(#nt-banner):not(#hx-wheel){visibility:hidden!important}
body.hx-imm #hx-immx{display:grid;visibility:visible!important;right:calc(14px + env(safe-area-inset-right,0px));background:#17222c99}
body.hx-imm #hx-main{bottom:calc(18px + env(safe-area-inset-bottom,0px))}body.hx-imm #joy{bottom:calc(18px + env(safe-area-inset-bottom,0px))}
body:not(.touch).hx-imm #hx-immx{display:grid}
.hx-swiping{transition:none!important}
.hx-size{flex-wrap:wrap}.hx-seg{display:inline-flex;gap:4px;flex-wrap:wrap}.hx-seg button{min-height:36px;min-width:58px;padding:0 10px;border-radius:10px}
.hx-seg button.on{background:var(--amber,#f0b33a);color:#1b2733;border-color:var(--amber,#f0b33a);font-weight:700}
.hx-fine summary{cursor:pointer;color:var(--muted,#a7b3bd);font-size:12.5px;padding:4px 0}
`;
function line(){const hud=$("hud");if(!hud||$("hx-line"))return;const b=document.createElement("button");b.type="button";b.id="hx-line";b.className="ui-keep";b.setAttribute("aria-label","상태판 펼치기, 접기");b.setAttribute("aria-expanded","false");
  b.onclick=()=>{const o=hud.classList.toggle("hx-open");b.setAttribute("aria-expanded",String(o));};hud.prepend(b);
  let key="";setInterval(()=>{const g=window.__g;if(!g||!g.P||document.hidden)return;const P=g.P;const lv=(()=>{try{return __rpg.lv;}catch(_){return null;}})();
    const VT=window.Vitals&&Vitals.lineHTML;const k=Math.round(P.st)+"|"+P.pay+"|"+lv+"|"+(VT?Vitals.lineKey():"");if(k===key)return;key=k;
    b.innerHTML=`${VT?Vitals.lineHTML():`<span class="v${P.st<25?" lo":""}">❤️ ${Math.round(P.st)}</span>`}<span class="v">💰 ${Number(P.pay||0).toLocaleString()}원</span>${lv?`<span class="v">🎓 Lv ${lv}</span>`:""}<span class="ar">▾</span>`;try{window.Orbs&&Orbs.reattach&&Orbs.reattach();}catch(_){}},1000);}
function imm(on){if(on===undefined)on=!document.body.classList.contains("hx-imm");document.body.classList.toggle("hx-imm",on);try{__audio.play(on?"close":"open");}catch(_){}}
function immBtn(){if($("hx-immx"))return;const b=document.createElement("button");b.type="button";b.id="hx-immx";b.textContent="⛶";b.title="몰입 모드: 조이스틱, 행동 버튼만 (두 손가락 톡으로도)";b.setAttribute("aria-label","몰입 모드 켜기, 끄기");b.onclick=()=>imm();document.body.appendChild(b);}
// 두 손가락 톡(0.3초 안, 거의 안 움직임) → 몰입 모드. 두 손가락 확대와 구분
function twoTap(){const c=$("c");if(!c)return;let t0=0,pts=null,moved=false;
  c.addEventListener("touchstart",e=>{if(e.touches.length===2){t0=performance.now();moved=false;pts=[...e.touches].map(t=>[t.clientX,t.clientY]);}else if(e.touches.length>2)t0=0;},{passive:true});
  c.addEventListener("touchmove",e=>{if(!t0||!pts)return;for(const t of e.touches){const i=[...e.touches].indexOf(t);const p=pts[i];if(p&&Math.hypot(t.clientX-p[0],t.clientY-p[1])>14)moved=true;}},{passive:true});
  c.addEventListener("touchend",e=>{if(t0&&e.touches.length===0&&!moved&&performance.now()-t0<320)imm();if(e.touches.length===0)t0=0;},{passive:true});}
// 시트 아래로 쓸어 닫기: 시트 위쪽 56px(손잡이, 머리)에서 시작
const SHEETS=".ui-ov>.ui-sheet,#gm-menu .book,#gm-pause .box,.cl-ov .cl-box,#card";
function swipe(){document.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"||!mq.matches)return;const sh=e.target.closest&&e.target.closest(SHEETS);if(!sh)return;
  const r=sh.getBoundingClientRect();if(e.clientY-r.top>56||e.target.closest("input,textarea,select,.ui-mf"))return;const y0=e.clientY;let dy=0,on=false;
  const mv=ev=>{if(ev.pointerId!==e.pointerId)return;dy=Math.max(0,ev.clientY-y0);if(dy>8&&!on){on=true;sh.classList.add("hx-swiping");}if(on){sh.style.setProperty("translate",`0 ${dy}px`);}};
  const up=ev=>{if(ev.pointerId!==e.pointerId)return;removeEventListener("pointermove",mv,true);removeEventListener("pointerup",up,true);removeEventListener("pointercancel",up,true);
    sh.classList.remove("hx-swiping");sh.style.removeProperty("translate");if(on&&dy>90&&ev.type==="pointerup")closeSheet(sh);};
  addEventListener("pointermove",mv,true);addEventListener("pointerup",up,true);addEventListener("pointercancel",up,true);},true);}
function closeSheet(sh){if(sh.id==="card"){try{__g.closeCard();}catch(_){sh.hidden=true;}return;}
  const ov=sh.parentElement;const x=ov&&ov.querySelector(".ui-x,.gm-x,.cl-x,#hx-cardx");if(x){x.click();return;}
  if(ov&&ov.id==="gm-pause"){try{GameMenu.resume();}catch(_){}}}
// Build controls in the menu itself, without watching unrelated changes to the HUD.
function appendMoreScale(m,body){
  const s=document.createElement("section");s.className="hx-scale";s.innerHTML=`<h3>화면 크기</h3>`;s.appendChild(scaleControls());
  const r=document.createElement("div");r.className="hx-row";const b1=document.createElement("button");b1.type="button";b1.textContent="⛶ 몰입 모드 (두 손가락 톡)";b1.onclick=()=>{m.querySelector(".ui-x").click();imm(true);};
  const b2=document.createElement("button");b2.type="button";b2.textContent="📒 학기 수첩";b2.onclick=()=>{m.querySelector(".ui-x").click();$("sideToggle")?.click();};r.append(b1,b2);s.appendChild(r);
  body.append(s);
}
function watchSettings(){
  new MutationObserver(()=>{const s=$("ui-set");if(!s||s.__hxs)return;const body=s.querySelector(".ui-body");if(!body)return;s.__hxs=1;const sec=document.createElement("section");sec.innerHTML="<h3>UI 크기, 글자 크기</h3>";sec.appendChild(scaleControls());body.insertBefore(sec,body.children[1]||null);}).observe(document.body,{childList:true});}
let rzT=0;
function boot(){const st=document.createElement("style");st.id="hx-css2";st.textContent=CSS2;document.head.appendChild(st);applyScale();
  addEventListener("resize",()=>{clearTimeout(rzT);rzT=setTimeout(applyScale,120);});
  mq.addEventListener?mq.addEventListener("change",applyScale):mq.addListener(applyScale);
  const w=setInterval(()=>{if(!(window.__g&&__g.P&&$("hud")))return;clearInterval(w);line();immBtn();twoTap();swipe();watchSettings();},400);}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();
window.HUD&&Object.assign(window.HUD,{appendMoreScale,immersive:imm,scale:setScale,size:setSize,get sizeState(){return eff();},get scaleState(){return Object.assign({},cur());}});
})();
