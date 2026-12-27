/* 휴대폰 화면 정리 (ui-phone.js): 터치 휴대폰에서만(body.phone) 화면 가장자리를 구역으로 나눠 HUD가 서로, 그리고 손가락과 겹치지 않게 한다.
   데스크톱은 건드리지 않는다. body.phone = 좁은 화면(ui-polish.js와 같은 조건) + 터치(body.touch 또는 pointer:coarse). 가로면 body.ph-land.

   구역 (세로 / 가로 공통 뜻)
     위       얇은 상태판(#hud), 오른쪽 위 작은 미니맵(#pn-mini). 알림 토스트는 맨 위 한 줄, 하나씩 짧게(ui-notify.js)
     왼쪽     퀘스트 추적기(#qn-tracker), 튜토리얼(#tut-panel)이 있으면 추적기는 잠깐 숨김
     왼쪽 아래 조이스틱(#joy, 손가락 닿는 범위를 둘레 22px 넓힘), 그 위 💬 채팅 버튼(#ph-chatbtn)과 새 말 미리보기(#ph-chatpv)
     오른쪽 아래 큰 행동 버튼(#hx-main)과 부채꼴 이동 수단, 💡 건의함, 🚗 내 탈것(#vh-btn)
     아래     행동 줄(#hx-bar). 세로는 화면 너비 전체, 가로는 조이스틱과 부채꼴 사이 가운데만
     가운데 기둥 상황 안내, 자동 이동, 택시, 탈것 계기판, 빛알, 탐험 신호, 지금 할 만한 것: 우선순위대로 아래부터 쌓고, 자리가 모자라면 낮은 것부터 숨김(.ph-over)
   - 몬스터 겨루기 줄(#wl-bar): 세로는 맨 아래(행동 줄 자리)에 깔고 조이스틱, 부채꼴을 그만큼 올린다(--hud-bar-h). 가로는 가운데 기둥 맨 아래
   - 창(#card 대화, 건의함, 수첩, 메뉴, 알림 센터, 로비, 도감, 채팅)이 열려 있으면 body.ph-sheet: 다른 HUD는 숨기고, 창은 아래에서 올라오는 시트,
     가상 키보드 위로(--ui-kb, ui.js가 visualViewport로 잰다). 글 쓰는 창(입력칸 있음)은 화면 위까지 펼친다
   - 채팅: 💬 버튼으로 여닫는 하단 시트(최근 말 40줄, 범위, 이모트, 입력). 닫혀 있을 땐 새 말 수 배지와 반투명 미리보기 3줄(6초)
   - 길게 누르기(0.45초): HUD 버튼 이름 말풍선, 그때는 눌림으로 치지 않는다
   외부 API: window.PhoneUI = {on(), land(), chat(open?), relayout()} */
(()=>{
if(window.PhoneUI)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const B=()=>document.body;
const mq=matchMedia("(max-width:768px),(max-height:500px) and (pointer:coarse)");
const coarse=matchMedia("(pointer:coarse)");
const isOn=()=>!!B()&&B().classList.contains("phone");
const isLand=()=>innerWidth>innerHeight;
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
// 새 문구는 영어를 같이(CLAUDE.md 「영어판」): 한국어를 돌려주고, 영어판이면 사전에 넣어 화면에서 바뀐다
const L=(ko,en)=>{try{return window.I18N&&I18N.L?I18N.L(ko,en):ko;}catch(_){return ko;}};

/* ───────── CSS ───────── */
const CSS=`
body.phone{--hud-suggest-bottom:calc(var(--ph-cb) + 196px + env(safe-area-inset-bottom,0px));--ph-sl:max(8px,env(safe-area-inset-left,0px));--ph-sr:max(8px,env(safe-area-inset-right,0px));--ph-st:env(safe-area-inset-top,0px);--ph-sb:env(safe-area-inset-bottom,0px);--ph-cb:calc(var(--hud-bar-h) + 18px);--ph-joyw:124px}
body.phone.ph-land{--ph-cb:12px}
body.phone.ph-land #ped-punch{right:calc((169px + env(safe-area-inset-right,0px)) * var(--ui-scale,1))!important;bottom:calc((var(--hud-bar-h) + 16px + var(--ph-sb)) * var(--ui-scale,1))!important}
body.phone button,body.phone .hx-r{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
body.touch #joy,body.touch #mob-brake{touch-action:none}
body.phone #hx-bar,body.phone #hx-move,body.phone #hx-main,body.phone #mob-brake,body.phone #ph-chatbtn,body.phone #joy{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
/* 조이스틱: 좌하단 전역 플로팅 + 엄지 따라오기(최신 모바일 게임 방식) */
html body.phone.touch #joy{left:calc(var(--ph-sl) + 12px);bottom:calc(var(--ph-cb) + var(--ph-sb));z-index:6;transition:transform .12s ease-out,opacity .15s;opacity:.78}
html body.phone.touch #joy.joy-active{transition:none!important;opacity:1}
html body.phone.touch #joy.joy-active::after{box-shadow:inset 0 0 0 2px #f0b33acc,0 0 16px #f0b33a44}
body.phone #joy::before{content:"";position:absolute;inset:-34px -38px -22px -22px;border-radius:50%}
body.phone #joy::after{content:"";position:absolute;inset:-1px;border-radius:50%;box-shadow:inset 0 0 0 2px #ffffff26;pointer-events:none}
html body.phone #hx-main{bottom:calc(var(--ph-cb) + var(--ph-sb))}
/* 손가락 크기: 44px */
/* 상태판, 미니맵 등은 ui-polish.js가 zoom(--ui-scale)을 걸므로 화면에서 44px이 되게 나눠 준다 */
/* 미니맵 머리의 게임 속도 단추는 휴대폰에선 빼고(더보기의 게임 속도로), 시계와 🔔만: 미니맵이 낮아져 부채꼴과 안 겹친다 */
html body.phone #pn-mini .msp{display:none!important}
html body.phone #pn-mini .nt-bell,html body.phone #hx-immx{min-width:calc(36px / var(--ui-scale,1));min-height:calc(36px / var(--ui-scale,1))}
html body.phone #hx-now .seg{min-height:calc(34px / var(--zt,1))}
html body.phone #hx-sug .hx-bub button{min-width:calc(32px / var(--ui-scale,1));min-height:calc(32px / var(--ui-scale,1))}
html body.phone #hx-cardx{min-width:calc(38px / var(--zt,1));min-height:calc(38px / var(--zt,1));font-size:16px;top:4px;right:4px}
html body.phone .pn-ctl button{min-width:calc(36px / var(--zt,1));min-height:calc(36px / var(--zt,1))}
/* ── 작게(2026-11-30 사용자: "모바일은 UI 작게, 글씨 작게"): 화면에서 잰 크기로 맞추는 값은 Npx / 배율(zoom이 걸려 있어서) ── */
html body.phone #hx-bar{padding:2px 2px calc(2px + env(safe-area-inset-bottom,0px))}
html body.phone #hx-bar>button{min-height:calc(40px / var(--ui-scale,1))!important;font-size:calc(10.5px / var(--ui-scale,1));padding:1px 2px;gap:0}
html body.phone #hx-bar .i{font-size:calc(17px / var(--ui-scale,1))}
html body.phone #hx-line{font-size:calc(12px / var(--ui-scale,1));min-height:calc(32px / var(--ui-scale,1));gap:calc(7px / var(--ui-scale,1))}
html body.phone #hx-main{font-size:calc(11.5px / var(--ui-scale,1))}
html body.phone #hx-sug .hx-bub{font-size:calc(11.5px / var(--ui-scale,1));padding:3px 3px 3px 9px}
html body.phone #hx-ctx{font-size:calc(11.5px / var(--ui-scale,1));padding:4px 10px}
/* 접힌 패널(목표, 지금, 미니맵 등): 이름 칩 한 줄만. □ ✕ 단추는 배치 편집 때만 */
body.phone:not(.pn-edit) .pn.pn-min .pn-ctl button{display:none!important}
body.phone .pn.pn-min{padding:0 3px!important}
body.phone .pn.pn-min .pn-chipl{display:inline-flex;align-items:center;min-height:calc(32px / var(--zt,1));padding:0 9px;font-size:calc(12px / var(--zt,1));white-space:nowrap;cursor:pointer}
/* 탈것 묶음: 🛴 🚕 🚗 은 🚘 하나로 접고, 누르면 왼쪽으로 펼친다 */
body.phone:not(.ph-ride-open) #hx-move :is(#hx-scoot,#hx-taxi,#hx-vh){display:none!important}
/* 펼친 탈것과 같은 위치에 있는 자동 이동과 휠은 닫을 때 복원한다. */
body.phone.ph-ride-open #hx-move :is(#hx-auto,#hx-wheelb){display:none!important}
#ph-ride{display:none}
body.phone #hx-move #ph-ride{display:grid}
body.phone #ph-ride .rb{position:absolute;right:-3px;top:-3px;width:10px;height:10px;border-radius:50%;background:var(--amber,#f0b33a);display:none}
body.phone #ph-ride.on .rb{display:block}
body.phone.ph-ride-open #ph-ride{background:#2a2410ee;border-color:var(--amber,#f0b33a)}
/* 오른쪽: 탈것 버튼은 건의함 옆(부채꼴과 안 겹침) */
html body.phone.touch #vh-btn.has{right:calc(var(--hud-suggest-right) + 60px);bottom:var(--hud-suggest-bottom);width:52px;height:52px;z-index:7}
/* 퀘스트 추적기, 튜토리얼: 상태판(공동 이벤트, 공지 줄 포함) 바로 아래 */
html body.phone #qn-tracker{top:calc((var(--ui-top-c,var(--ui-hud-b,110px)) + 6px) / var(--zt,1))!important}
html body.phone #tut-panel{top:calc((var(--ui-top-c,var(--ui-hud-b,110px)) + 6px) / var(--zt,1));max-width:calc(100vw - var(--hud-right-w,122px) - 30px)}
body.phone:has(#tut-panel) #qn-tracker{display:none!important}
html body.phone #nt-banner{top:calc(var(--ui-top-c,var(--ui-hud-b,110px)) + 6px);bottom:auto;left:var(--ph-sl);right:var(--ph-sr);transform:none;min-width:0;padding:8px 10px}
html body.phone #nt-banner b{font-size:17px}
/* 알림 토스트: 맨 위 한 줄(상태판 위에 잠깐 덮임), 가장 새 것 하나만 */
html body.phone #nt-stack{top:calc(6px + var(--ph-st));left:var(--ph-sl);right:calc((var(--hud-right-w,104px) + 62px + env(safe-area-inset-right,0px)) * var(--ui-scale,1) / var(--zt,1));width:auto;z-index:70;gap:0}
body.phone #nt-stack{gap:3px!important}
body.phone #nt-stack .nt-t:not(:nth-last-child(-n+2)){display:none}
body.phone #nt-stack .nt-t{min-height:calc(30px / var(--zt,1));padding:3px 8px;font-size:calc(12px / var(--zt,1));box-shadow:0 3px 10px #0009}
body.phone #nt-stack .nt-t .ic{font-size:calc(14px / var(--zt,1))}
body.phone.ph-sheet-full #nt-stack .nt-t:not(.p2){display:none}
/* 세로: 상태판을 미니맵 왼쪽 한 줄로 */
html body.phone:not(.ph-land) #hud{padding:6px 8px}
/* ── 가로 ── */
html body.phone.ph-land #hud{right:auto!important;width:min(300px,38vw)!important;padding:5px 8px}
html body.phone.ph-land #pn-mini #mini{width:96px!important;height:107px!important}
html body.phone.ph-land #pn-mini{width:102px}
body.phone.ph-land{--hud-right-w:108px}
html body.phone.ph-land #nt-stack{left:50%;right:auto;transform:translateX(-50%);width:min(440px,calc(100vw - 2 * var(--hud-right-w) - 40px))}
html body.phone.ph-land #qn-tracker{left:var(--ph-sl)!important;right:auto!important;width:min(280px,36vw)!important;max-height:calc((100vh - var(--ui-top-c,80px) - 12px - var(--ph-leftb,210px)) / var(--zt,1))!important}
html body.phone.ph-land #tut-panel{max-width:min(300px,38vw);max-height:calc((100vh - var(--ui-top-c,80px) - 12px - var(--ph-leftb,210px)) / var(--zt,1));overflow:auto}
html body.phone.ph-land #hx-bar{transform:none!important;width:auto!important;bottom:calc(6px + var(--ph-sb));border-radius:16px;padding:3px}
html body.phone.ph-land #hx-bar>button{flex:0 0 auto;min-width:calc(54px / var(--ui-scale,1))}
/* 접힌 추적기는 칩 폭만(가로 화면의 고정 폭 규칙보다 앞서게) */
html body.phone #qn-tracker.pn-min{width:auto!important;max-width:calc(60vw / var(--zt,1))!important}
html body.phone.ph-land #hx-bar>button{min-height:calc(40px / var(--ui-scale,1))}
html body.phone.ph-land #hx-sug{top:calc(var(--ph-st) + 8px);bottom:auto;right:calc(var(--hud-right-w) + 64px + env(safe-area-inset-right,0px))}
html body.phone.ph-land #hx-sug .hx-r{width:46px;height:46px;font-size:21px}
html body.phone.ph-land #hx-sug .hx-bub{top:auto;bottom:-46px;right:0;transform:none;animation:none}
html body.phone.ph-land #hx-sug .hx-bub::after{display:none}
html body.phone.ph-land.touch #vh-btn.has{right:calc(var(--ph-sr) + 136px);bottom:calc(var(--ph-cb) + var(--ph-sb) + 160px)}
/* ── 몬스터 겨루기 줄 ── */
html body.phone #wl-bar{z-index:9}
html body.phone:not(.ph-land) #wl-bar{left:0;right:0;bottom:0;transform:none;width:auto;border-radius:16px 16px 0 0;padding:6px 8px calc(8px + var(--ph-sb))}
html body.phone.ph-land #wl-bar{bottom:calc(6px + var(--ph-sb));transform:none;width:auto;padding:5px 8px 6px}
body.phone #wl-bar .wr-btns button{min-height:48px}
body.phone.ph-battle #hx-bar{display:none!important}
/* ── 가운데 기둥에서 자리 모자라 숨긴 것 ── */
body.phone .ph-over{visibility:hidden!important;pointer-events:none!important}
/* ── 창: 아래에서 올라오는 시트, 키보드 위 ── */
html body.phone #card{left:0!important;right:0!important;transform:none!important;width:auto!important;bottom:calc(var(--ui-kb,0px) / var(--zt,1))!important;top:auto;max-height:calc((100vh - var(--ui-kb,0px) - var(--ph-st) - 20px) / var(--zt,1))!important;border-radius:18px 18px 0 0;padding:10px 14px calc(12px + var(--ph-sb));z-index:60!important;box-shadow:0 -10px 40px #000a}
html body.phone #card::before{content:"";display:block;width:42px;height:5px;border-radius:3px;background:#ffffff40;margin:0 auto 6px}
html body.phone #card:has(textarea,input:not([type=checkbox]):not([type=radio]):not([type=range])){top:calc((var(--ph-st) + 10px) / var(--zt,1));overflow:auto}
html body.phone #card .acts button{min-height:calc(42px / var(--zt,1));padding:0 12px}
/* 시트는 화면 아래 45%까지만(입력칸, 미니게임 캔버스가 있으면 예외): 본문만 스크롤하고 단추 줄은 늘 보이게 */
html body.phone #card:not([hidden]){display:flex;flex-direction:column}
html body.phone #card>#cbody{flex:1 1 auto;min-height:2.6em;overflow:auto;overscroll-behavior:contain}
html body.phone #card>#cacts{flex:0 1 auto;min-height:0;overflow:auto;max-height:46%}
html body.phone:not(.ph-land) #card:not(:has(textarea,input,select,canvas,iframe,.mg-wide)){max-height:calc(45vh / var(--zt,1))!important}
html body.phone.ph-land #card{left:auto!important;right:0!important;width:min(400px,48vw)!important;border-radius:18px 0 0 0;max-height:calc((100vh - var(--ui-kb,0px) - var(--ph-st) - 8px) / var(--zt,1))!important}
html body.phone.ph-land #card:not(:has(textarea,input,select,canvas,iframe,.mg-wide)){max-height:calc(78vh / var(--zt,1))!important}
html body.phone #card textarea,html body.phone #card input{font-size:16px}
body.phone #net-lobby{place-items:end center}
body.phone #net-lobby .pane{width:100vw;max-width:100vw;border-radius:18px 18px 0 0;margin-bottom:var(--ui-kb,0px);max-height:calc(100% - var(--ui-kb,0px) - var(--ph-st) - 16px);padding-bottom:calc(18px + var(--ph-sb));box-sizing:border-box}
body.phone #net-lobby input,body.phone #net-lobby select{font-size:16px}
body.phone .ui-ov>.ui-sheet{margin-bottom:var(--ui-kb,0px)}
html body.phone .ui-x,html body.phone .gm-x,html body.phone .cl-x{min-width:48px!important;min-height:48px!important;font-size:18px}
body.phone.ph-sheet #joy,body.phone.ph-sheet #hx-move,body.phone.ph-sheet #hx-move .hx-r,body.phone.ph-sheet #hx-main,body.phone.ph-sheet #hx-ctx,body.phone.ph-sheet #hx-sug,body.phone.ph-sheet #vh-btn,body.phone.ph-sheet #bk-btn,body.phone.ph-sheet #sk-bar,
body.phone.ph-sheet #ph-chatbtn,body.phone.ph-sheet #ph-chatpv,body.phone.ph-sheet #net-box,body.phone.ph-sheet #qn-tracker,body.phone.ph-sheet #hx-now,body.phone.ph-sheet #exDet,body.phone.ph-sheet #coChip,
body.phone.ph-sheet #qn-auto,body.phone.ph-sheet #tx-hud,body.phone.ph-sheet #bal-chip,body.phone.ph-sheet #tut-panel,body.phone.ph-sheet #mv-chip{visibility:hidden!important;pointer-events:none!important}
body.phone.ph-sheet.ph-sheet-full #hx-bar,body.phone.ph-sheet.ph-sheet-full #wl-bar,body.phone.ph-sheet.ph-sheet-full #pn-mini,body.phone.ph-sheet.ph-sheet-full #hud{visibility:hidden!important}
/* ── 채팅: 💬 버튼, 미리보기, 하단 시트 ── */
#ph-chatbtn,#ph-chatpv,#ph-chat{display:none}
body.phone #ph-chatbtn{display:grid;position:fixed;z-index:8;left:calc(var(--ph-sl) + 10px);bottom:calc(var(--ph-cb) + var(--ph-sb) + 136px);width:40px;height:40px;border-radius:50%;padding:0;place-items:center;font-size:18px;background:#17222ce0;border:1px solid #ffffff38;color:var(--ink,#f3ecd9);box-shadow:0 4px 14px #0006}
body.phone #ph-chatbtn .nb{position:absolute;top:-4px;right:-4px;min-width:19px;height:19px;padding:0 5px;border-radius:999px;background:#e5534b;color:#fff;font:700 11px/19px var(--body,system-ui);text-align:center}
body.phone #ph-chatbtn .nb:empty{display:none}
body.phone #ph-chatbtn.off{opacity:.7}
body.phone #ph-chatpv{display:flex;flex-direction:column;gap:2px;position:fixed;z-index:8;left:var(--ph-sl);max-width:min(300px,calc(100vw - 150px));font:12.5px/1.4 var(--body,system-ui);color:#f3ecd9;background:rgba(17,26,35,.55);border-radius:10px;padding:5px 9px;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);transition:opacity .3s}
body.phone #ph-chatpv[hidden]{display:none}
body.phone #ph-chatpv div{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
body.phone #ph-chatpv b,#ph-chat .lg b{color:#9fd3ff;font-weight:600}
body.phone #ph-chatpv .sys,#ph-chat .lg .sys{color:#f0b33a}
#ph-chat .lg .near b{color:#a7e8b4}
body.phone.ph-chat-open #ph-chat{display:flex;flex-direction:column;position:fixed;z-index:62;left:0;right:0;bottom:var(--ui-kb,0px);max-height:calc(100% - var(--ui-kb,0px) - var(--ph-st) - 24px);background:#17222cf5;border:1px solid var(--line,#3a4b5c);border-bottom:0;border-radius:18px 18px 0 0;padding:6px 10px calc(8px + var(--ph-sb));box-shadow:0 -10px 40px #000a;color:var(--ink,#f3ecd9);font:14px/1.45 var(--body,system-ui)}
body.phone.ph-land.ph-chat-open #ph-chat{left:auto;right:var(--ph-sr);width:min(460px,60vw);border-radius:18px 18px 0 0}
#ph-chat::before{content:"";display:block;width:42px;height:5px;border-radius:3px;background:#ffffff40;margin:0 auto 4px;flex:none}
#ph-chat .hd{display:flex;align-items:center;gap:8px;flex:none}
#ph-chat .hd b{font-family:var(--display,system-ui);font-weight:400;font-size:18px;color:var(--amber,#f0b33a);margin-right:auto}
#ph-chat .hd select{font:inherit;font-size:15px;min-height:40px;border-radius:10px;background:#0f1820;color:var(--ink,#f3ecd9);border:1px solid #ffffff2a;padding:0 6px}
#ph-chat .hd .x{min-width:48px;min-height:44px;font-size:18px;padding:0}
#ph-chat .lg{flex:1 1 auto;min-height:72px;max-height:42vh;overflow:auto;display:flex;flex-direction:column;gap:2px;padding:6px 2px;margin:4px 0;border-top:1px solid #ffffff14;border-bottom:1px solid #ffffff14;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
body.ph-land #ph-chat .lg{max-height:none}
#ph-chat .lg .empty{color:var(--muted,#a7b3bd);text-align:center;padding:14px 0}
#ph-chat .em{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;flex:none;padding-bottom:4px}
#ph-chat .em::-webkit-scrollbar{display:none}
#ph-chat .em button{flex:none;min-width:44px;min-height:44px;font-size:19px;padding:0;border-radius:12px}
#ph-chat .in{display:flex;gap:6px;flex:none}
#ph-chat .in input{flex:1;min-width:0;font:inherit;font-size:16px;min-height:44px;border-radius:12px;border:1px solid #ffffff33;background:#0f1820;color:var(--ink,#f3ecd9);padding:0 12px}
#ph-chat .in button{min-width:72px;min-height:44px;font-weight:600;background:var(--amber,#f0b33a);color:#1b2733;border-color:var(--amber,#f0b33a)}
#ph-chat .off{flex:none;display:flex;flex-direction:column;gap:8px;align-items:stretch;padding:8px 2px;color:#d8d2c2;font-size:13.5px}
#ph-chat .off button{min-height:46px;font-weight:600}
/* 휴대폰에선 원래 채팅 상자(#net-box)는 '근처 학생' 칸만 남기고, 💬 시트가 대신한다 */
html body.phone #net-chat,html body.phone #net-input,html body.phone #net-box .net-emote,html body.phone #net-box .ui-chathead,html body.phone #ui-chatPeek{display:none!important}
html body.phone #net-box{left:var(--ph-sl);right:auto;width:min(280px,calc(100vw - 150px))}
/* 길게 누르기 말풍선 */
#ph-tip{position:fixed;z-index:80;pointer-events:none;background:#17222cf5;color:var(--ink,#f3ecd9);border:1px solid var(--amber,#f0b33a);border-radius:10px;padding:6px 10px;font:600 13px/1.3 var(--body,system-ui);box-shadow:0 6px 18px #000a;max-width:min(260px,80vw);white-space:normal}
body.ui-clean #ph-chatbtn,body.ui-clean #ph-chatpv,body.smash #ph-chatbtn,body.smash #ph-chatpv,body.tour-photo #ph-chatbtn{display:none!important}
/* ───── 모바일 중앙 시야(~70%) & 조종 영역 절대 비침범 + 상단 슬림 1줄 + 주행/이동 중 HUD 자동 축소 ───── */
html body.phone #vh-hud{position:fixed!important;top:calc(52px + var(--ph-st))!important;bottom:auto!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;max-width:calc(100vw - 16px)!important;padding:3px 10px!important;font-size:12px!important;line-height:1.3!important;gap:6px!important;flex-wrap:nowrap!important;white-space:nowrap!important;border-radius:999px!important;pointer-events:none!important;z-index:9!important;box-shadow:0 3px 12px #0006!important}
html body.phone #vh-hud .spd{font-size:13.5px!important;min-width:0!important}
html body.phone #vh-hud [data-h="off"],html body.phone #vh-hud [data-h="race"]{display:none!important}
html body.phone #vh-hud [data-h="stop"]{pointer-events:auto!important;padding:2px 8px!important;font-size:11px!important}
html body.phone #toasts,html body.phone #nt-stack,html body.phone #nt-banner{pointer-events:none!important}
html body.phone #toasts{top:calc(8px + var(--ph-st))!important;max-width:calc(100vw - 140px)!important}
html body.phone #toasts .toast{font-size:12px!important;padding:4px 10px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;max-width:calc(100vw - 140px)!important}
/* 치트 ON 배지: 좌하단 메뉴 탭(#hx-bar)을 가리지 않도록 상단 좌측 상태판 바로 아래로 이동 */
html body.phone #cheat-badge{top:calc(52px + var(--ph-st))!important;left:calc(var(--ph-sl) + 2px)!important;bottom:auto!important;right:auto!important;font-size:10px!important;padding:1px 6px!important;z-index:9!important;pointer-events:none!important}
/* 모바일 세로: 중앙/우하단을 어지럽히는 떠다니는 -/× 미니 패널·중복 일정 바·건의함 겹침 제거 */
html body.phone:not(.ph-land) #hx-now,html body.phone:not(.ph-land) #coChip,html body.phone:not(.ph-land) #exDet,html body.phone:not(.ph-land) .pn.pn-min:not(#qn-tracker):not(#pn-mini){display:none!important}
html body.phone #hx-sug{top:calc(198px + var(--ph-st))!important;right:calc(var(--ph-sr) + 2px)!important;bottom:auto!important;left:auto!important;z-index:7!important}
html body.phone #hx-ctx{top:calc(84px + var(--ph-st))!important;bottom:auto!important;left:50%!important;transform:translateX(-50%)!important;max-width:calc(100vw - 32px)!important;font-size:11.5px!important;padding:4px 10px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;pointer-events:none!important}
/* Keep the player and the quest line clear in the close follow view. */
html body.phone:not(.ph-land) .cl-banner{top:calc(max(20%,164px) + var(--ph-st));bottom:auto;width:max-content;max-width:min(340px,88vw);gap:7px;padding:6px 10px;box-sizing:border-box;overflow-wrap:anywhere;word-break:keep-all}
body.phone:not(.ph-land) .cl-banner b{font-size:13px}
body.phone:not(.ph-land) .cl-banner .ic{font-size:19px}
html body.phone:not(.ph-land) #hx-ctx{top:auto!important;bottom:30.9%!important;min-height:0!important;font-size:calc(11.5px / var(--zt,1))!important;max-width:calc((100vw - 32px) / var(--zt,1))!important;box-sizing:border-box}
/* 주행 중 HUD 자동 축소: 상단 슬림 계기판 + 좌하단 조이스틱 + 우하단 내리기/브레이크만 유지 */
html body.phone.mob-driving #hx-ctx,html body.phone.mob-driving #hx-now,html body.phone.mob-driving #hx-sug,html body.phone.mob-driving #vh-btn,html body.phone.mob-driving #bk-btn,html body.phone.mob-driving #sk-bar,html body.phone.mob-driving #hx-move,html body.phone.mob-driving #coChip,html body.phone.mob-driving #exDet,html body.phone.mob-driving #qn-tracker,html body.phone.mob-driving #ph-chatpv,html body.phone.mob-driving #net-box,html body.phone.mob-driving #hint,html body.phone.mob-driving .pn.pn-min{display:none!important}
/* 이동 중(조이스틱 조작 중) 불필요한 플로팅 패널 자동 축소 */
html body.phone.mob-moving #hx-ctx,html body.phone.mob-moving #hx-now,html body.phone.mob-moving #hx-sug,html body.phone.mob-moving #coChip,html body.phone.mob-moving #exDet,html body.phone.mob-moving #hint,html body.phone.mob-moving .pn.pn-min:not(#pn-mini){opacity:0!important;pointer-events:none!important}
/* 우하단 엄지 브레이크/핸드브레이크 버튼 (운전 중만 표시) */
#mob-brake{display:none}
html body.touch.mob-driving #mob-brake{display:grid;position:fixed;z-index:8;right:calc(var(--ph-sr,8px) + 104px);bottom:calc(var(--ph-cb,var(--hud-bar-h,62px)) + var(--ph-sb,0px) + 4px);width:66px;height:66px;border-radius:50%;place-items:center;padding:4px;background:#2a181ae8;border:2px solid #e06c65;color:#ffdcd9;font:700 12px/1.15 var(--body,system-ui);text-align:center;box-shadow:0 6px 18px #0008;cursor:pointer}
html body.touch.mob-driving #mob-brake.on{background:#e06c65;color:#1b2733;transform:scale(.94)}
body.phone.ph-sheet #mob-brake,body.smash #mob-brake,body.ui-clean #mob-brake{display:none!important}
`;
function css(){if($("ph-css"))return;const s=document.createElement("style");s.id="ph-css";s.textContent=CSS;document.head.appendChild(s);}

/* ───────── 켜기/끄기 ───────── */
function touchish(){const b=B();return !!b&&(b.classList.contains("touch")||coarse.matches);}
let wasOn=null,wasLand=null;
function mode(){const b=B();if(!b)return;const on=mq.matches&&touchish();const land=on&&isLand();
  if(on!==wasOn||land!==wasLand){b.classList.toggle("phone",on);b.classList.toggle("ph-land",land);wasOn=on;wasLand=land;
    if(!on){clearStack();b.classList.remove("ph-sheet","ph-sheet-full","ph-battle","ph-chat-open");b.style.removeProperty("--hud-bar-h");}
    setTimeout(fan,60);setTimeout(tick,80);}}

/* ───────── 부채꼴(ui-polish.js layoutFan과 같은 모양, 바닥을 --ph-cb로: 가로에선 행동 줄 위가 아니라 화면 아래) ───────── */
const FAN=["ph-ride","hx-auto","hx-wheelb"];// 탈것 셋(RIDES)은 🚘 하나로 접었다(2026-11-30, 오른쪽 아래가 너무 붐빈다)
const RIDES=["hx-scoot","hx-taxi","hx-vh"];
// 반지름 116, 84도부터 26도 간격: 버튼(50px)끼리 겹치지 않게(예전 96, 24도는 이웃 버튼과 10~40px 겹쳐 잘못 눌림)
function fan(){if(!isOn())return;rideBtn();const R=116,cx=56,size=50;let r0=0,b0=0;
  FAN.forEach((id,i)=>{const b=$(id);if(!b)return;const a=(84+i*26)*Math.PI/180;const right=cx-R*Math.cos(a)-size/2,bottom=40+R*Math.sin(a)-size/2;if(i===0){r0=right;b0=bottom;}
    b.style.right=`calc(${Math.round(right)}px + env(safe-area-inset-right,0px))`;b.style.bottom=`calc(var(--ph-cb) + ${Math.round(bottom)}px + env(safe-area-inset-bottom,0px))`;});
  // 펼친 탈것: 🚘 왼쪽으로 한 줄
  RIDES.forEach((id,k)=>{const b=$(id);if(!b)return;b.style.right=`calc(${Math.round(r0+58*(k+1))}px + env(safe-area-inset-right,0px))`;b.style.bottom=`calc(var(--ph-cb) + ${Math.round(b0)}px + env(safe-area-inset-bottom,0px))`;});}
let rideT=0;
function rideOpen(v){const b=B();if(!b)return;const on=v===undefined?!b.classList.contains("ph-ride-open"):!!v;b.classList.toggle("ph-ride-open",on);const r=$("ph-ride");if(r)r.setAttribute("aria-expanded",String(on));
  clearTimeout(rideT);if(on)rideT=setTimeout(()=>rideOpen(false),6000);}
function rideBtn(){const mv=$("hx-move");if(!mv||!$("hx-scoot"))return;let r=$("ph-ride");
  if(!r){r=document.createElement("button");r.type="button";r.id="ph-ride";r.className="hx-r";r.setAttribute("aria-label",L("탈것: 킥보드, 택시, 탈것 상회","Rides: scooter, taxi, vehicle shop"));r.setAttribute("aria-expanded","false");
    r.innerHTML=`<span class="ri">🚘</span><span class="rb"></span>`;r.onclick=()=>{snd("click");rideOpen();};mv.appendChild(r);
    // 하나 고르면 접는다
    for(const id of RIDES){const b=$(id);if(b)b.addEventListener("click",()=>setTimeout(()=>rideOpen(false),0));}
    document.addEventListener("pointerdown",e=>{if(!B().classList.contains("ph-ride-open"))return;const t=e.target;if(t&&t.closest&&t.closest("#ph-ride,#hx-scoot,#hx-taxi,#hx-vh"))return;rideOpen(false);},true);}
  // 타는 중이면 그 아이콘과 표시
  const act=RIDES.map($).find(b=>b&&b.classList.contains("on"));const ic=act?(act.firstChild&&act.firstChild.textContent||"🚘"):"🚘";const ri=r.querySelector(".ri");if(ri&&ri.textContent!==ic)ri.textContent=ic;r.classList.toggle("on",!!act);}

/* ───────── 창이 열려 있나(시트) ───────── */
const SHEETS=["#card",".ui-ov","#gm-menu",".gm-ov",".cl-ov","#net-lobby","#wl-dex","#em-wheel","#hx-wheel","#side","#who"];
function shown(el){if(!el||el.hidden)return false;if(!el.getClientRects().length)return false;const s=getComputedStyle(el);return s.visibility!=="hidden"&&s.display!=="none"&&+s.opacity>0.02;}
function sheetState(){let open=false,full=false;
  for(const sel of SHEETS){for(const el of document.querySelectorAll(sel)){if(!shown(el))continue;open=true;
    if(sel!=="#card"&&sel!=="#side")full=true;
    else if(el.querySelector("textarea,input:not([type=checkbox]):not([type=radio]):not([type=range])"))full=true;}}
  if(B().classList.contains("ph-chat-open"))open=true;
  return {open,full};}

/* ───────── 가운데 기둥: 중앙 시야 비침범 (필수 상황 바만 최소 배치) ───────── */
const STACK=["sk-bar","core-pill","qn-auto","tx-hud","tour-seg","tour-tr"];
const PROPS=["left","right","top","bottom","transform","max-width","width"];
const stackCache=new Map();
let brakeBtn=null;
function ensureBrake(){if(brakeBtn)return;brakeBtn=document.createElement("button");brakeBtn.type="button";brakeBtn.id="mob-brake";brakeBtn.innerHTML=`<span>🛑<br>${L("브레이크","Brake")}</span>`;brakeBtn.setAttribute("aria-label",L("브레이크 및 핸드브레이크","Brake and handbrake"));
  let pointer=null;
  const on=e=>{if(e.button!==0||pointer!==null)return;pointer=e.pointerId;window.__mobBrake=true;brakeBtn.classList.add("on");brakeBtn.setPointerCapture(pointer);e.preventDefault();};
  const off=e=>{if(e&&e.pointerId!==pointer)return;pointer=null;window.__mobBrake=false;brakeBtn.classList.remove("on");};
  addEventListener("blur",()=>off());
  brakeBtn.addEventListener("pointerdown",on);brakeBtn.addEventListener("pointerup",off);brakeBtn.addEventListener("pointercancel",off);brakeBtn.addEventListener("lostpointercapture",off);
  document.body.appendChild(brakeBtn);}
function clearStack(){for(const id of STACK){const el=$(id);if(!el)continue;for(const p of PROPS)el.style.removeProperty(p);el.classList.remove("ph-over");}stackCache.clear();
  for(const id of ["wl-bar","ph-chatpv","net-box","hx-bar"]){const el=$(id);if(el)for(const p of PROPS)el.style.removeProperty(p);}}
// 숫자는 화면에서 잰 px: zoom이 걸린 요소(ui-polish.js 크기 조절)는 그만큼 나눠서 넣는다
const zoomOf=el=>parseFloat(getComputedStyle(el).zoom)||1;
function setS(el,o){const key=JSON.stringify(o);if(stackCache.get(el)===key)return;stackCache.set(el,key);const z=zoomOf(el);
  for(const p of PROPS){if(p in o){const v=o[p];el.style.setProperty(p,typeof v==="number"?(v/z).toFixed(1)+"px":v,"important");}else el.style.removeProperty(p);}}
function rectOf(id){const el=typeof id==="string"?$(id):id;return shown(el)?el.getBoundingClientRect():null;}
function tick(){mode();if(document.hidden)return;const b=B(),driving=touchish()&&!!window.Vehicles?.driving();
  b.classList.toggle("mob-driving",driving);
  if(driving)ensureBrake();
  if(!driving&&window.__mobBrake){window.__mobBrake=false;brakeBtn?.classList.remove("on");}
  if(!isOn())return;
  const W=innerWidth,H=innerHeight,land=b.classList.contains("ph-land");rideBtn();
  const hm=$("hx-main");if(hm){if(driving){if(!hm.__mobDrv){hm.__mobDrv=true;hm.addEventListener("click",e=>{if(b.classList.contains("mob-driving")&&window.Vehicles&&Vehicles.dismount){e.stopImmediatePropagation();e.preventDefault();Vehicles.dismount();}},true);}}}
  const sh=sheetState();b.classList.toggle("ph-sheet",sh.open);b.classList.toggle("ph-sheet-full",sh.full);
  const joy=rectOf("joy");if(joy)b.style.setProperty("--ph-joyw",Math.round(joy.width)+"px");
  // 몬스터 겨루기 줄
  const wl=$("wl-bar");const battle=shown(wl);b.classList.toggle("ph-battle",battle);
  // 왼쪽 묶음: 💬 버튼은 조이스틱 바로 위(조이스틱 크기 설정을 따른다)
  const cb=$("ph-chatbtn");if(cb&&joy){const bt=Math.round(H-joy.top+12);cb.style.bottom=bt+"px";}
  const cbr=rectOf("ph-chatbtn")||joy;
  // 근처 학생 칸(#net-box)과 미리보기는 💬 위로 쌓는다
  let lb=cbr?Math.round(H-cbr.top+8):200;
  const nb=$("net-box");if(nb){const near=$("net-near");if(near&&!near.hidden){setS(nb,{bottom:lb,top:"auto"});const r=nb.getBoundingClientRect();if(r.height)lb=Math.round(H-r.top+6);}else setS(nb,{bottom:lb,top:"auto"});}
  const pv=$("ph-chatpv");if(pv)setS(pv,{bottom:lb});
  b.style.setProperty("--ph-leftb",(cbr?Math.round(H-cbr.top+10):210)+"px");
  // 기둥의 가로 범위와 바닥
  let Lx=8,Rx=W-8,base;
  const rightEls=["hx-main","vh-btn","bk-btn",...FAN,...(b.classList.contains("ph-ride-open")?RIDES:[])].map(rectOf).filter(Boolean);
  if(land){const leftEls=[joy,rectOf("ph-chatbtn")].filter(Boolean);Lx=Math.max(8,...leftEls.map(r=>r.right+10));Rx=Math.min(W-8,...rightEls.map(r=>r.left-10));
    if(battle){setS(wl,{left:Lx,right:W-Rx});}
    // 행동 줄은 단추 폭만큼만, 조이스틱과 부채꼴 사이 가운데(예전엔 그 사이를 꽉 채워 화면 아래를 넓게 가렸다)
    const hb=$("hx-bar");if(hb)setS(hb,{left:Math.round((Lx+Rx)/2),right:"auto",transform:"translateX(-50%)","max-width":Math.round(Rx-Lx)});
    const bar=rectOf(battle?"wl-bar":"hx-bar");base=bar?H-bar.top+6:16;}
  else{if(wl)setS(wl,{});const hb=$("hx-bar");if(hb)setS(hb,{});if(battle){const h=Math.round(wl.getBoundingClientRect().height)||120;const want=Math.max(62,h);if(b.style.getPropertyValue("--hud-bar-h")!==want+"px")b.style.setProperty("--hud-bar-h",want+"px");}
    else b.style.removeProperty("--hud-bar-h");
    const all=[...rightEls,rectOf("hx-sug"),rectOf("ph-chatbtn"),joy,rectOf(battle?"wl-bar":"hx-bar")].filter(Boolean);base=all.length?Math.max(...all.map(r=>H-r.top))+6:H*0.4;
    if(pv&&shown(pv)){const r=pv.getBoundingClientRect();base=Math.max(base,H-r.top+6);}}
  if(land&&!battle)b.style.removeProperty("--hud-bar-h");
  // 위 한계: 상태판(이벤트, 공지 포함) 아래, 세로에선 퀘스트 추적기 아래
  let topLim=0;const tc=parseFloat(document.documentElement.style.getPropertyValue("--ui-top-c"))||0;topLim=tc+6;
  if(!land){const tr=rectOf("qn-tracker");if(tr)topLim=Math.max(topLim,tr.bottom+6);const tp=rectOf("tut-panel");if(tp)topLim=Math.max(topLim,tp.bottom+6);}
  const maxY=H-topLim;let y=base;const cx=Math.round((Lx+Rx)/2),mw=Math.max(120,Math.round(Rx-Lx));
  for(const id of STACK){const el=$(id);if(!el||el.classList.contains("pn-moved"))continue;
    const vis=!el.hidden&&el.getClientRects().length&&getComputedStyle(el).display!=="none";if(!vis){el.classList.remove("ph-over");continue;}
    setS(el,{left:cx,right:"auto",top:"auto",bottom:Math.round(y),transform:"translateX(-50%)","max-width":mw});
    const h=Math.round(el.getBoundingClientRect().height)||0;if(!h)continue;
    if(y+h>maxY){el.classList.add("ph-over");}else{el.classList.remove("ph-over");y+=h+6;}}}

/* ───────── 채팅 시트 ───────── */
const EMO=["👋","🙇","🎉","😂","❤️","🔥","🙌","📚"];
let unread=0,pvT=0,chatEl=null,btn=null,pv=null;
const N=()=>window.__net;
const online=()=>{try{return N()&&N().status()==="online";}catch(_){return false;}};
function line(m){return m.sys?`<div class="sys">${E(m.m)}</div>`:`<div class="${m.scope==="near"?"near":""}"><b>${E(m.name||"?")}</b> ${E(m.m)}</div>`;}
function buildChat(){if(btn)return;
  btn=document.createElement("button");btn.type="button";btn.id="ph-chatbtn";btn.setAttribute("aria-label",L("채팅 열기","Open chat"));btn.title=L("채팅","Chat");btn.innerHTML=`<span aria-hidden="true">💬</span><span class="nb"></span>`;
  btn.onclick=()=>{snd("click");chat(!B().classList.contains("ph-chat-open"));};document.body.appendChild(btn);
  pv=document.createElement("div");pv.id="ph-chatpv";pv.hidden=true;pv.setAttribute("role","button");pv.setAttribute("aria-label",L("채팅 열기","Open chat"));pv.onclick=()=>chat(true);document.body.appendChild(pv);
  chatEl=document.createElement("section");chatEl.id="ph-chat";chatEl.setAttribute("role","dialog");chatEl.setAttribute("aria-label",L("채팅","Chat"));
  chatEl.innerHTML=`<div class="hd"><b>💬 ${E(L("채팅","Chat"))}</b><select aria-label="${E(L("채팅 범위","Chat range"))}"><option value="all">${E(L("전체","All"))}</option><option value="near">${E(L("근처","Nearby"))}</option></select><button type="button" class="x" aria-label="${E(L("채팅 닫기","Close chat"))}">✕</button></div>
   <div class="lg" aria-live="polite"></div>
   <div class="off" hidden><span>${E(L("함께하기에 들어가면 같은 채널 학생들과 채팅할 수 있어요.","Join Play Together to chat with students on your channel."))}</span><button type="button" class="go">🌐 ${E(L("함께하기 들어가기","Join Play Together"))}</button></div>
   <div class="em">${EMO.map(e=>`<button type="button" data-e="${e}" aria-label="${E(L("이모트","Emote"))} ${e}">${e}</button>`).join("")}</div>
   <div class="in"><input maxlength="90" autocomplete="off" enterkeyhint="send" placeholder="${E(L("말하기","Say something"))}" aria-label="${E(L("말하기","Say something"))}"><button type="button" class="send">${E(L("보내기","Send"))}</button></div>`;
  document.body.appendChild(chatEl);
  const inp=chatEl.querySelector(".in input"),sel=chatEl.querySelector("select");
  const say=()=>{const t=inp.value.trim();if(!t)return;try{N().say(t,sel.value);}catch(_){}inp.value="";};
  for(const t of ["keydown","keyup","keypress"])chatEl.addEventListener(t,e=>{if(e.target===inp){e.stopPropagation();if(t==="keydown"){if(e.key==="Enter"){e.preventDefault();say();}else if(e.key==="Escape"){inp.blur();chat(false);}}}});
  const send=chatEl.querySelector(".send");send.addEventListener("pointerdown",e=>e.preventDefault());send.onclick=say;// 보내기를 눌러도 키보드가 내려가지 않게
  chatEl.querySelector(".x").onclick=()=>chat(false);
  chatEl.querySelector(".go").onclick=()=>{chat(false);try{N().openLobby();}catch(_){const c=$("net-chip");c&&c.click();}};
  chatEl.querySelector(".em").onclick=e=>{const b=e.target.closest("button[data-e]");if(b)try{N().emote(b.dataset.e);}catch(_){}};
  inp.addEventListener("focus",()=>{B().classList.add("ui-typing");kb();});
  inp.addEventListener("blur",()=>setTimeout(()=>{if(document.activeElement!==inp)B().classList.remove("ui-typing");},200));
  hookNet();}
let hooked=false;
function hookNet(){if(hooked)return;if(!N()||!N().on){setTimeout(hookNet,700);return;}hooked=true;
  try{N().on("chat",m=>{if(!m||m.quiet)return;render();if(B().classList.contains("ph-chat-open"))return;let me=null;try{me=N().me();}catch(_){}if(me&&m.id===me.id)return;if(m.at&&Date.now()-m.at>20000)return;
    if(!m.sys){unread=Math.min(99,unread+1);badge();}preview();});}catch(_){}
  try{N().on("status",()=>setTimeout(render,0));}catch(_){}}
function badge(){if(!btn)return;btn.querySelector(".nb").textContent=unread?String(unread):"";btn.classList.toggle("off",!online());btn.setAttribute("aria-label",L("채팅 열기","Open chat")+(unread?` (${unread})`:""));}
function preview(){if(!pv||!isOn())return;let log=[];try{log=N().chat()||[];}catch(_){}const last=log.slice(-3);if(!last.length)return;
  pv.innerHTML=last.map(line).join("");pv.hidden=false;clearTimeout(pvT);pvT=setTimeout(()=>{pv.hidden=true;},6000);tick();}
function render(){if(!chatEl)return;const lg=chatEl.querySelector(".lg");let log=[];try{log=N().chat()||[];}catch(_){}
  const on=online();chatEl.querySelector(".off").hidden=on;chatEl.querySelector(".in").hidden=!on;chatEl.querySelector(".em").hidden=!on;chatEl.querySelector("select").hidden=!on;
  lg.innerHTML=log.length?log.slice(-40).map(line).join(""):`<div class="empty">${E((on?L("아직 대화가 없어요. 먼저 인사해 볼까요?","No messages yet. Why not say hi first?"):L("아직 대화가 없어요.","No messages yet.")))}</div>`;lg.scrollTop=lg.scrollHeight;badge();}
function chat(open){if(open===undefined)return B().classList.contains("ph-chat-open");buildChat();B().classList.toggle("ph-chat-open",!!open);
  if(open){unread=0;badge();if(pv)pv.hidden=true;render();if(online())setTimeout(()=>{try{chatEl.querySelector(".in input").focus({preventScroll:true});}catch(_){}},120);}
  else{const i=chatEl&&chatEl.querySelector(".in input");if(i)i.blur();B().classList.remove("ui-typing");}
  btn.setAttribute("aria-expanded",String(!!open));tick();}
// 알림 센터의 '친구, 채팅' 알림을 누르면(Notify 기본 동작이 #ui-chatTog를 누른다) 휴대폰에선 💬 시트를 연다
document.addEventListener("click",e=>{if(!isOn())return;const t=e.target&&e.target.closest&&e.target.closest("#ui-chatTog");if(t){e.stopImmediatePropagation();e.preventDefault();chat(true);}},true);

/* 키보드 높이(ui.js와 같은 값, --ui-kb). 입력칸에 들어가면 보이게 */
function kb(){const v=window.visualViewport;let h=0;if(v)h=Math.max(0,Math.round(innerHeight-v.height-v.offsetTop));document.documentElement.style.setProperty("--ui-kb",h+"px");}
if(window.visualViewport){visualViewport.addEventListener("resize",kb);visualViewport.addEventListener("scroll",kb);}
document.addEventListener("focusin",e=>{if(!isOn())return;const t=e.target;if(!t||!/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;kb();setTimeout(()=>{kb();try{t.scrollIntoView({block:"nearest"});}catch(_){}},350);});

/* ───────── 길게 누르기: 버튼 이름 말풍선 ───────── */
const LP_SEL="#hx-move .hx-r,#ph-ride,#hx-main,#hx-sug .hx-r,#vh-btn,#bk-btn,#sk-bar button,#hx-bar>button,#ph-chatbtn,#pn-mini button,#wl-bar .wr-btns button,#hx-now .seg";
let lp=null,tipEl=null,eatClick=false;
function tipOf(b){let t=b.getAttribute("aria-label")||b.title||"";const s=b.querySelector(".tip");if(s&&s.textContent.trim())t=s.textContent.trim();return t||(b.textContent||"").trim();}
function showTip(b){const t=tipOf(b);if(!t)return;if(!tipEl){tipEl=document.createElement("div");tipEl.id="ph-tip";tipEl.setAttribute("role","tooltip");document.body.appendChild(tipEl);}
  tipEl.textContent=t;tipEl.hidden=false;const r=b.getBoundingClientRect(),w=tipEl.offsetWidth,h=tipEl.offsetHeight;
  let x=r.left+r.width/2-w/2,y=r.top-h-10;if(y<8)y=r.bottom+10;x=Math.max(8,Math.min(innerWidth-w-8,x));tipEl.style.left=x+"px";tipEl.style.top=y+"px";
  try{navigator.vibrate&&navigator.vibrate(12);}catch(_){}}
function hideTip(){if(tipEl)tipEl.hidden=true;}
document.addEventListener("pointerdown",e=>{if(!isOn()||e.pointerType==="mouse")return;const b=e.target.closest&&e.target.closest(LP_SEL);if(!b)return;
  lp={b,x:e.clientX,y:e.clientY,id:e.pointerId,shown:false,t:setTimeout(()=>{if(lp){lp.shown=true;showTip(lp.b);}},450)};},true);
document.addEventListener("pointermove",e=>{if(lp&&e.pointerId===lp.id&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>12){clearTimeout(lp.t);if(!lp.shown)lp=null;}},true);
const lpEnd=e=>{if(!lp||e.pointerId!==lp.id)return;clearTimeout(lp.t);if(lp.shown){eatClick=true;setTimeout(()=>{eatClick=false;},400);setTimeout(hideTip,900);}lp=null;};
document.addEventListener("pointerup",lpEnd,true);document.addEventListener("pointercancel",e=>{lpEnd(e);hideTip();},true);
document.addEventListener("click",e=>{if(eatClick){eatClick=false;e.stopImmediatePropagation();e.preventDefault();}},true);
document.addEventListener("contextmenu",e=>{if(isOn()&&e.target.closest&&e.target.closest(LP_SEL+",#joy"))e.preventDefault();},true);

/* ───────── 시작 ───────── */
function start(){css();buildChat();mode();
  mq.addEventListener?mq.addEventListener("change",mode):mq.addListener(mode);
  addEventListener("resize",()=>{mode();setTimeout(fan,60);setTimeout(tick,120);});
  addEventListener("orientationchange",()=>setTimeout(()=>{mode();fan();tick();},250));
  addEventListener("touchstart",()=>setTimeout(mode,0),{passive:true,once:true});
  // ui-polish.js가 부채꼴을 만든 뒤 한 번 더
  let n=0;const w=setInterval(()=>{if($("hx-scoot")||++n>40){clearInterval(w);fan();}},500);
  setInterval(tick,450);setInterval(()=>{if(isOn()&&!document.hidden)badge();},3000);}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",start);else start();
window.PhoneUI={on:isOn,land:()=>isOn()&&isLand(),chat,rides:rideOpen,relayout:()=>{stackCache.clear();fan();tick();}};
})();
