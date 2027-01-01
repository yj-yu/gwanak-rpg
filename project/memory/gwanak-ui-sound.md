---
name: gwanak-ui-sound
description: 관악 오픈월드 3D의 UI·사운드 모듈(audio.js, ui.js, ui.css), Figma UI 키트, 테스트 실행 방법과 공개 규칙
metadata:
  type: project
  modified: 2026-11-29T00:36:15.377Z
---

2026-11-29 UI·사운드 스레드가 prototype3d에 추가 (원칙은 [[gwanak-prototype-loop]]):
- audio.js: Web Audio 즉석 합성만 사용(음원 파일 없음, 저작권 문제 없음). window.__audio {S, set, play(name), smash(w), cnt, mood}. 시간대별 음악(morning/day/dusk/night/smash), 바람·새·풀벌레·웅성거림, 발소리, 셔틀 엔진·문, 알림 문구별 효과음. 볼륨은 localStorage gwanak.audio.v1.
- ui.js / ui.css: 큰 지도(M, 캠퍼스 안내도 + 동 번호 배지, 검색, "여기로 걷기"), 설정(볼륨·조작법·출처), 다음 수업 줄, 시간표 과목 색, 알림 색, 휴대폰 접이식 상태판(.ui-keep만 보이고 ☰로 펼침; #zin #zout #smBtn은 휴대폰에서 .ui-quick로 이동). window.__ui.
- index.html에는 링크 몇 줄과 sound(w)의 __audio.smash 위임 한 줄만 넣음.
- Figma UI 키트: https://www.figma.com/design/ieIAyBW23BVqieGVe8LgpR (색 변수, 컴포넌트, 상태판·지도 카드 시안)
- 공개 규칙(코디네이터, 2026-11-29): 공유 아티팩트 공개와 테스트 소유는 게임플레이 스레드만. 다른 스레드는 그쪽에 알림.
- 클라우드에서 python http.server 백그라운드 실행이 자동 모드에 막힘. 대신 Playwright context.route로 로컬 폴더를 http://game.local/ 로 제공(스크래치 serve.js/run.js 방식), Google Fonts 요청은 abort.
- menus.js와 menus.css가 시작 화면, 일시정지(Esc), 게임 메뉴(Tab, I 가방, K 스킬, Q 퀘스트)를 그린다. `GameMenu.open(tab)`의 탭은 성장(char, bag, skills, party, craft), 모험 기록(quests, journey, ach), 게임(save, lobby) 순서다. 좁은 화면에서 5열이면 위아래 화살표로 같은 열을 이동한다. 게임 규칙과 진행은 RPG 모듈과 RPGSave에서 다룬다. 검사는 tests/menutest.js와 tests/menu-tabs.cjs로 한다.
- 화면 정리(사용자 피드백 2026-11-29 "UI창들 쉽게 끄고 켤수 있어야해 너무 가려"): H 또는 상태판 눈 버튼으로 전체 숨김(body.ui-clean), 상태판 기본 접힘(#hud.ui-folded), 수첩 칸 제목 눌러 접기. 상태 gwanak.uilayout.v1, API window.__uiLayout. 새 HUD 요소는 화면을 덜 가리게, ui-clean 규칙에 추가할 것.

2026-11-29 (오후) UI·사운드 스레드 — 함께하기 화면 정리·공동 이벤트 지도·보스 음악:
- 채팅창(#net-box, net.js 소유)은 ui.css에서 `html body #net-…` 선택자로 덮어씀(z 30→9: 지도·메뉴 창이 위). ui.js가 머리줄 💬 버튼(#ui-chatTog)을 넣어 접기/펼치기(body.ui-chat-min, gwanak.uilayout.v1의 chat.m/chat.d). 휴대폰 기본 접힘, 접힌 동안 새 말은 배지 수+5초 한 줄 미리보기(#ui-chatPeek). 입력창에 포커스하면 잠깐 펼치고 끝나면 다시 접음.
- 휴대폰(≤760px): 채팅은 오른쪽 아래 bottom 150px(조이스틱·달리기·행동 버튼 위), 이모트 한 줄 가로 스크롤. 키보드: visualViewport로 --ui-kb 계산, 입력 중 body.ui-typing이면 입력줄이 키보드 바로 위로. 수첩(#side) 펼치면 채팅은 머리줄만.
- CSS 변수: --ui-hud-b(상태판 아래 끝), --ui-top-b(+공동 이벤트 줄), --ui-top-c(+운영 공지 #net-notice). 휴대폰에서 #net-event → 공지 → #toasts 순으로 상태판 아래에 쌓임. #net-event의 "|" 구분선은 span.ui-evsep로 바꿔 휴대폰에서 두 줄.
- body.ui-clean(H)에 #net-box, #net-event, #net-notice, #ui-miniov 추가.
- 큰 지도(M): ⚔️ 공동 보스(__net.boss.spot→__net.place), ⚡ 번개 모임(__net.meetup.spot) 맥동 원+남은 시간, 화면 밖이면 가장자리 화살표. 왼쪽 위 이벤트 카드(#ui-mapev) 누르면 선택 → "여기로 걷기"(walkTo). 다른 접속자 점 유지. #net-event를 누르면 지도에서 해당 장소. __ui에 showEvent(k), focusAt(x,z,s), events() 추가.
- 미니맵 위 겹침 캔버스(#ui-miniov): 접속자 점, 보스·모임 아이콘(밖이면 가장자리+거리). 미니맵은 북쪽 위, 캔버스 1px≈2.2m.
- menus.js 함께하기 탭(__net 있을 때 lobbyNet): 운영 공지, 접속 상태, 공동 이벤트(지도에서 보기), 채널(channels()→{ch,n,cap}, channel(), switchChannel), 사람들(sameCh 다른 채널 표시, 지도/차단 block·blocked(id)/신고 report(id,why,m) why=abuse|spam|name|cheat|privacy|etc), 안전 안내. 각 API는 함수가 있을 때만 버튼을 보임. net.js 로비 .chans·근처 패널 ⋯ 차단/신고와 같은 API를 씀(중복 동작 없음).
- audio.js: 음악을 분위기별 재생기(player)로 바꿔 진짜 크로스페이드(보스 2.2초, 부수기 0.7초, 시간대 4초). 새 분위기 boss(D 프리지안, 8분음 베이스 오스티나토, 3-3-2 북, 금관 찌르기·징; 체력 35% 아래면 8% 빠르고 선율 한 옥타브 위). 0.5초마다 __net.boss를 보고 140m 안(나갈 땐 170m, 건물 안 제외)이면 boss. 효과음 chat(600ms 간격 제한), hit, bossAppear(뿔나팔+징), fanfare(격파), bossGone(시간 끝), meetup, meetupWin, highfive. 설정 S.chatSnd(false면 함께하기 소리·보스 음악 끔). __audio.net으로 상태 확인.
- 설정: 소리에 '채팅·함께하기 알림음', 새 '접근성' 칸(글자 크기 기본/크게/아주 크게 = body.ui-fs1/ui-fs2 zoom 1.12/1.25, 흔들림·움직임 줄이기 = body.ui-calm: 애니메이션 끔+부수기 화면 흔들림을 renderer.render 감싸 걸러 냄). window.__uiPrefs.calm/fs를 다른 모듈이 읽어 연출을 줄일 수 있음. __uiLayout에 setA11y, save 추가.
- 테스트 주의: config.js에 실서버 주소가 있어 테스트 중 실서버 로비(#net-lobby)가 뜨면 클릭을 막는다 → ?server=off로 돌릴 것(tests/run.js 복사본에서 URL만 바꿔 씀). CPU 2개라 브라우저 테스트는 `flock /tmp/pw.lock`으로 한 번에 하나씩.

2026-11-29 (저녁) UI 정리, 튜토리얼 스레드 — 새 파일 4개(core-loop.js 뒤): ui-panels.js, ui-notify.js, ui-polish.js, tutorial.js. ui.js는 지도 필터만 고침.
- **배치 규칙**: 왼쪽 위 상태판(#hud: 체력, 학점, 인맥, 페이, 레벨, 게임 속도), 오른쪽 위 미니맵, 시계, 🔔(#pn-mini, #mini 캔버스를 이 안으로 옮김) → 그 아래 추적기(#qn-tracker, top=--hud-right-b), 위 가운데(데스크톱은 상태판 오른쪽) '지금 할 만한 것' 줄(#hx-now: 다음 수업 n분, 셔틀 n분, 오늘 목표, 체력), 아래 가운데 행동 줄(#hx-bar), 오른쪽 아래 이동 수단(#hx-move: 🛴 B, 🚕 X, ▶ G, 🎡 휠). 휴대폰은 아래 줄 전체 폭 + 오른쪽 아래 큰 행동 버튼(#hx-main: #hint 글을 읽어 'E 말 걸기/타기/들어가기', 없으면 달리기) 둘레 부채꼴. 원래 #runBtn, #mv-btns, #tx-btn, #hint는 휴대폰에서 숨기고 대리 버튼이 누른다.
- **원래 버튼은 그대로 두고 숨긴다**(#hud .btns, .ui-quick). 더보기(#hx-more)는 열 때마다 등록된 기능과 원래 버튼을 ID로 모아 탐험, 놀이, 학교생활, 내 정보, 설정으로 나눈다. ui-polish.js의 KNOWN에 이름, 아이콘, 단축키를 넣고 GROUPS에 ID를 넣는다. 미분류 항목도 '다른 활동'과 검색에서 열 수 있다. 버튼의 기능은 원본에 위임한다.
- HUD 검사에는 tests/mobile-hud-idle.cjs와 tests/ride-icons.cjs, tests/more-navigation.cjs를 쓴다. 버튼의 상태에 맞춰 UIRefine.rail로 아이콘을 바꾸며, 바뀌지 않은 문구와 숨겨진 터치 조작은 갱신 비용을 줄인다.
- 설정을 열 때 `gwanak:settings`가 발생한다. 새 항목은 `#ui-set .ui-body` 아래의 section에 `data-pref`로 소리(sound), 화면(screen), 표시(display), 편의(play), 조작(keys) 중 하나를 지정한다. 열 때 값을 다시 읽고 설정 열기 함수를 반복해서 덮지 않는다. tests/settings-idle.cjs와 tests/settings-navigation.cjs로 점검한다.
- 건물 이름표는 tests/label-work.cjs로 거리 경계와 이동, 교체, 레이어 복원을 확인한다. 수업 안내는 tests/class-notice.cjs로 시간이 멈춘 동안 같은 내용을 계속 쓰는지, 이동과 수업 완료 시 갱신하는지 확인한다.
- CSS 변수: --hud-bar-h, --hud-right-w, --hud-right-b(미니맵 아래 끝), --hud-toast-right, --hud-move-h, **--hud-suggest-right/--hud-suggest-bottom**(건의함 💡 #hx-sug 자리, 이동 묶음 바로 위), --hud-wild-right/bottom(예비).
- 건의함: suggest.js의 #sugBtn은 숨기고 떠 있는 💡(#hx-sug)이 Suggest.open()을 부른다. 첫 1회 말풍선 "웃긴 거 생각나면 여기!"(gwanak.hud.sugtip).
- 키: ? / F1 도움말 한 장(#hx-help), F2 UI 배치 편집, Tab 짧게 = 게임 메뉴(그대로), Tab 0.32초 이상 = 빠른 선택 휠(#hx-wheel, 캡처 단계에서 가로챔; 메뉴, 창이 열려 있으면 안 가로챔). 휴대폰은 🎡.
- 모든 창: 휴대폰 ≤760px에서 .ui-ov/.gm-ov/.cl-ov는 아래에서 올라오는 시트(손잡이 막대). #card에 ✕(#hx-cardx). 언어 버튼(#langToggle)은 게임 중 숨기고 더보기에.
- **window.Panels** (ui-panels.js): `Panels.make(el,{id,title,icon,handle,min,close,onClose,keepOnClose,ctlInto,important,dragButtons})` → {minimize(on),close(),open(),reset()}. 데스크톱은 손잡이 끌기(5px), 휴대폰은 0.42초 길게 눌러 이동. 끄는 동안 transform만, 놓을 때 left/top(!important) 확정, 가장자리, 다른 패널에 스냅, 비율(fx,fy)로 저장해 창 크기 바뀌면 다시 맞춤. 사용자가 옮기기 전엔 위치를 안 건드림(모듈 CSS 기본). 저장 gwanak.panels.v1 {lock,desk:{},phone:{}} + RPGSave "uipanels". 편집 모드 body.pn-edit(F2, 설정, 더보기), 잠금 body.pn-lock, Panels.resetAll(). 등록된 것: hud, mini, tracker, side, chat(net-box, 💬 머리 잡기), now, bar, suggest, tutorial.
- **window.Notify** (ui-notify.js): `Notify.push({type:"quest|reward|social|event|system",title,text,icon,priority:1|2|3,action:fn 또는 "quests"/"map"/"chat"/"event"/"today"/게임 메뉴 탭 id,key,silent,logOnly})`. 토스트는 오른쪽 위(미니맵 왼쪽, 휴대폰은 미니맵 아래) 최대 3개, 같은 key(없으면 종류+숫자 뺀 제목)는 ×n. 3=화면 위 배너(#nt-banner). 🔔 센터(#nt-center): 종류별 탭, 모두 읽음, 종류별 토스트, 소리 끄기, 🌙 방해 금지, 기록 120개(gwanak.notify.v1). 자동 방해 금지: body.smash/.tut-on/.racing 또는 Notify.busy(reason,true). 옛 알림: #toasts.appendChild를 감싸 넣은 뒤 setTimeout 0에 Notify로 옮김(audio.js 효과음, balance.js XP 표시 고침이 먼저 돈다). 꺼 둔 종류는 아예 넣지 않아 소리도 안 남. #toasts는 opacity 0. core-loop 배너는 기록만. __net 이벤트(bossUp=긴급 배너, meetup, join), 남의 채팅은 기록.
- **튜토리얼**(tutorial.js, window.Tutorial): 첫걸음(core-loop) 뒤에 이어서. 조건: CoreLoop.S.intro.asked(새로 온 사람)이고 intro.done. 단계 10개 move→run→talk→map(웨이포인트)→auto(G)→ride(셔틀/택시)→scoot(B)→life(수업/학식)→quest(Q)→today(📅). 첫걸음에서 한 것(talk, explore의 셔틀, achieve의 학식, 오늘 카드)은 pre()로 자동 통과. 신분별: hiker life→관악산 입구 안내판(연주대 방향), driver ride→셔틀 운행 시작(P.riding), prof life→강의, cat, duck은 ride, scoot 뺌. 보상 Balance.grant("quest","tut:id",{xp:8}), 끝 {xp:40,money:3000} + 칭호 「관악 적응 완료」. 하이라이트 #tut-ring, 패널 #tut-panel(Panels id tutorial), 장소 단계는 QuestNav 목표 tut:step. 다시 보기는 게임 메뉴 › 여정 탭 아래 버튼만. webdriver면 꺼짐, ?tut=1로 켬. 저장 gwanak-tut-v1 + RPGSave "tutorial". 테스트 tests/tuttest.js(전후 스크린샷 tests/uishots.js).
- 큰 지도 필터(ui.js MFL): 🚌 셔틀, 🍱 학식, 📜 퀘스트, 🧑‍🤝‍🧑 친구, ★ 명소 칩, gwanak.mapf.v1. 휴대폰에서도 위쪽 가로 스크롤 칩.
- 단축키 충돌(보고): V = custom.js 옷장 ↔ vehicles.js 예약(충돌), F = net.js 보스 공격, president.js F(총장) 겹침, F6~F10 총장, P/O 사진(tour), C = 메뉴 표기만(실제 바인딩 없음, tour C는 사진 찍기), R = 자동 달리기 ↔ 부수기 모드 전부 복구, Y = wild.js 도감. 새로 쓴 키: ?, F1, F2, Tab 길게.
- **휴대폰 편의(같은 날 추가 요청 "폰에서 많이 가린다")**: 휴대폰 판정은 `(max-width:760px),(max-height:500px) and (pointer:coarse)`(가로 화면 포함, ui-polish, ui-panels, ui-notify, tutorial 공통). UI 크기 --ui-scale, 글자 크기 --font-scale(70~130%, 설정과 더보기의 '화면 크기', 기기별 gwanak.uiscale.v1, 첫 실행은 화면 짧은 변 ≤360 82%, ≤400 88%, 그 외 95%)를 CSS zoom으로: 조작 요소는 ui, 글 패널은 ui×font(--zt). zoom 걸린 fixed 요소의 위치값은 같이 커지므로 화면에서 잰 변수(--hud-right-b, --ui-hud-b)는 /var(--zt)로 나눔, Panels도 zoom으로 나눠 놓음. 상태판은 한 줄 #hx-line(❤️, 💰, 🎓 Lv, 누르면 .hx-open), 추적기 접힘은 한 줄, 미니맵 100px, 수첩은 더보기 › 📒. 몰입 모드 body.hx-imm(⛶ #hx-immx 또는 화면 두 손가락 톡: 조이스틱, 큰 행동 버튼만). 토스트는 위 한 줄 최대 2개, 탭하면 닫힘. 시트(.ui-sheet, 메뉴 book, 일시정지, cl-box, #card) 위쪽 56px를 아래로 90px 쓸면 닫힘. 가로 화면은 행동 줄 가운데.
- quest-nav.js는 layout()에서 0.18초마다 #qn-tracker 인라인 top/right를 넣는다 → ui-polish는 !important로 덮고, quest-nav layout()은 .pn-moved(사용자가 옮김)면 건너뛰게 한 줄 고침.
- 테스트: tests/tuttest.js(?tut=1, 첫 2단계, 알림 묶기, 센터, F1, 더보기, 휴대폰 배치), tests/uishots.js(ONLY=desk,phone,land, PREFIX). swiftshader에서는 걷기 15m에 10초쯤 눌러야 한다.
- Panels 추가(같은 날 마무리): 끄는 동안 body.pn-drag-any, 배치 편집 중 body.pn-edit이면 키 입력을 게임에 안 넘김(F2, Esc 빼고, keyup은 통과), 끌기 시작할 때 __g.keys를 풀고 pointermove는 stopPropagation. `defMin:true` 또는 `{desk,phone}`으로 기본 접힘(사용자가 접거나 편 적이 없을 때만). 휴대폰 기본 접힘: 지금 줄(now), 추적기(tracker), 수첩(side). 수첩은 기기와 상관없이 처음엔 닫혀 있음.

## 배경 음악 v2 (2026-11-29)
- 외부 음원 없이 audio.js가 곡을 즉석으로 짓는다(라이선스 문제 원천 차단). 유명 곡, 교가 선율은 넣지 않는다. 음원 파일을 넣게 되면 CC0만, 파일당 1MB 이하, audio/SOURCES.md에 출처 기록.
- 악기: 피아노(배음 합성), 일렉피아노(FM), 기타(Karplus-Strong), 종, 드럼을 처음 쓸 때 버퍼로 만들어 재생. 패드, 베이스, 신스는 오실레이터.
- 분위기 MOODS2 11개 + 예전 생성기(smash, boss). 판정 pickMood(우선순위는 코드 주석), 전환은 decide(같은 답 4초, 최소 유지 25초, 부수기, 보스, 레이싱은 바로).
- 동시 보이스 상한 MAXV(휴대폰 22), 예약 LA 0.2~0.3초, 탭 숨기면 ctx.suspend.
- 크기 맞추기: 분위기별 gain으로 RMS 약 -19dB(tests/bgmtest.js가 OfflineAudioContext로 확인, WAV=1이면 wav 저장). 악기 세기를 바꾸면 gain을 다시 맞춘다.
- 음악 버스는 muffle(건물 안 먹먹함)을 거치지 않는다. 환경음만 먹먹해진다.

## 휴대폰 작게(2026-11-30 사용자: "모바일에서 너무 작다는거 같아서, 모바일은 UI 작게, 글씨 작게, 그리고 최적화 해줄래?")
- ui-polish.js 크기: 휴대폰은 '화면 글자와 버튼 크기' 작게/보통/크게(설정과 더보기의 화면 크기 칸, 기기별 gwanak.uiscale.v1 {size}). 기본 작게 = UI 배율 세로 0.82, 가로 0.75(짧은 변 350 이하 세로 -0.03), 보통 0.92/0.85, 크게 1.04/0.96. 글 패널 배율(UI x 글자)은 0.8 밑으로 안 내려가게 글자 배율을 올림(본문 11px 이상). --ui-scale과 같은 값을 --ui-s로도 둠. 회전하면 다시 계산. 예전 슬라이더 값(size 없음)은 '직접'으로 그대로, 슬라이더는 '세부 조절' 안. 데스크톱 기본 보통(1, 1) 그대로.
- 화면 크기를 정확히 맞출 곳은 `calc(Npx / var(--ui-scale))`(zoom 상쇄): 행동 줄 단추 40px, 글자 10.5px, 상태 줄 12px, 토스트 12px, 카드 단추 42px, 보조 단추(벨, 👥, ⛶, 말풍선 ✕) 32~36px.
- ui-phone.js: 탈것 셋(🛴 🚕 🚗)은 🚘(#ph-ride) 하나로 접고 누르면 왼쪽 한 줄로 펼침(6초 뒤, 바깥 누르면 접힘, 타는 중이면 그 아이콘과 점). 부채꼴은 🚘, ▶, 🎡 셋. 접힌 패널(목표, 지금 등)은 이름 칩만(□ ✕는 배치 편집 때만). 토스트는 두 개까지 한 줄. 카드 시트는 세로 45vh(입력칸, 캔버스 있으면 예외), 본문만 스크롤, 가로는 오른쪽 옆 시트(48vw). 가로 행동 줄은 단추 폭만큼 가운데. tick 450ms, 탭 숨김이면 쉼.
- quest-nav mobile()에 가로 휴대폰 포함(추적기 접힌 채 시작). ui.js hudB는 #ob-panel(시험관) 아래 끝까지 --ui-hud-b에 넣음(추적기와 겹침). net-who 👥 버튼이 미니맵 머리가 늦게 생기면 오른쪽 210px에 떠 있던 문제 고침.
- 측정: tests/mobcover.js(PREFIX=이름, 세로, 카드, 가로 스크린샷 + 가림 비율 + 32px 미만 단추 + 조절기 시험). 2026-11-30 가림 비율 세로 35.9%(토스트 빼면 34.7) → 27.7%, 가로 42.3% → 28.0%.

## 녹음 배경 음악 (2026-11-30, 사용자: "음악 별로라는데, 라이센스 없는 좋은걸로", "무료 음원 사이트에서 받아", "첫 음악 볼륨은 조금 작게")
- 기본 음악은 audio/bgm 의 OpenGameArt CC0 곡 10곡(처음 14곡에서 거슬릴 수 있는 4곡 뺌)(출처 audio/bgm/SOURCES.md). 받아 쓸 때 규칙: 곡 페이지 License 칸이 CC0인 것만, 보컬 없고 리믹스나 커버 아님.
- audio.js `BGM`(곡), `RLIST`(분위기별 목록), `RMAP`(단과대 분위기 → 목록). 같은 목록이면 분위기가 바뀌어도 곡을 이어 튼다. 덱 두 개(HTMLAudioElement + MediaElementSource)로 2~3초 크로스페이드, 첫 곡은 5초 페이드 인.
- .ogg(Opus 48k)를 canPlayType으로 고르고 못 틀면 .mp3(64k). 곡을 못 받으면 그 곡을 빼고, 목록이 막히면 즉석 음악으로.
- 설정 '음악 종류' S.engine: rec(기본) / gen(즉석 음악). 음악 기본 볼륨 0.27(저장값 있으면 그대로).
- sw.js는 audio/bgm/ 을 pass(미리 받기, 워커 캐시 없음. 오디오 Range 요청 때문). 점검 tests/bgmrectest.js.
- 겹침 방지: 녹음 모드에선 즉석 음악 재생기와 레코드 잡음을 끈다. 덱은 둘뿐이라 크로스페이드 중에도 최대 2개, 끝나면 1개. 자기 음악을 트는 모듈은 __audio.duck(id,on,{level,ms})로 배경 음악을 줄인다(busker.js 연주, 다른 사람 연주 듣기, ensemble.js 합주). 저장 볼륨은 안 바꾼다. tests/bgmrectest.js가 재생 요소 수와 덕킹을 본다.

## 녹음 환경음 (2026-12-01, 정기 개선 2회차)
- `ambience.js`(?amb=0): OpenGameArt CC0 녹음 5겹(새, 매미, 풀벌레, 비, 물소리)을 audio.js 환경음 버스(`__audio.bus.amb`, 이번에 노출)에 붙인다. 볼륨 '환경음'과 건물 안 먹먹함을 그대로 따른다.
- 조건: 새는 낮(5.5~19시, 산비탈과 자하연, 버들골 근처 더 크게, 겨울엔 작게), 매미는 여름 9~18.5시, 풀벌레는 19.5~4.8시(가을 크게, 겨울 없음, 폭우 없음), 비는 gwanak:weather rain 이고 겨울이 아닐 때(겨울은 render.js 가 눈으로 그림), 물소리는 자하연, 버들골 가장자리와 캠퍼스 밖 산 계곡(OSM D.hiking.streams) 70m 안.
- 처음 필요해질 때 겹마다 fetch+decodeAudioData, 받은 뒤엔 0 크기로 계속 돈다. 설정 체크 `S.ambRec`. 출처 표는 `audio/amb/SOURCES.md`, 설정 창 출처 목록은 ui.js `AMB_CRED`.
- 2026-12-02 3회차: 여섯째 겹 바람(Thimras park_ambience_wind, CC0). 해발 120m 위부터 커져 420m 위에서 가장 셈, 겨울과 폭우엔 조금 더. `__amb.level(id)`(0~1, 실제 깔린 겹만)를 audio.js 가 읽어 합성 바람(최대 60% 줄임), 합성 새 지저귐(최대 70% 건너뜀), 합성 귀뚜라미(최대 85% 건너뜀)를 줄인다. ambience.js 는 defer 라 첫 날씨 알림을 놓칠 수 있어 알림을 받기 전엔 body.mind-rain 을 본다.
- 2026-12-06 5회차: 한 번씩 나는 딱따구리 드러밍(`CALL.woodpecker`, 6.4초 ogg 27KB). 딱따구리 녹음 CC0를 못 찾아서, rubberduck '100 CC0 metal and wood sfx'의 나무 타격에서 '톡'을 잘라 초당 14~20번 연타 1.6초 드러밍 4개로 엮었다. 산 숲(해발 50m 위, 220m에서 최대) 낮 7~17시, 비와 건물 안 제외, 봄 1, 겨울 0.55, 가을 0.4, 여름 0.35. 한 번에 같은 자리에서 1~3번. 처음 들으면 한 번만 알림(`gwanak-amb-hint-v1`, 자동 테스트에선 안 띄움). 디버그 `__amb.peck()`. 까치는 쓸 만한 녹음이 xeno-canto(CC BY-NC-SA 등)뿐이라 보류.
- 2026-12-07 6회차: 한 번씩 나는 까치(`CALL.magpie`, 16.2초 ogg 45KB, 1.8초 칸 9개: 0~5 수다, 6~8 경계음). Freesound CC0 두 곡(inchadney 130151, straget 402971)의 공개 미리듣기에서 자름(Freesound는 웹 페이지와 cdn 미리듣기가 클라우드 셸에서 열림, 원본 내려받기는 로그인 필요). 캠퍼스 평지(해발 110m 아래, 50m부터 줄어듦) 낮 6:30~18시 바깥, 큰비와 밤엔 없음, 겨울 둥지 철 1, 봄 0.85, 가을 0.7, 여름 0.5, 가랑비 0.4배. 처음 들으면 한 번 알림(`gwanak-amb-hint-v1`의 mp). 디버그 `__amb.kkak()`, `__amb.kkak("alarm")`.
- 테스트 `tests/ambiencetest.js`(7단계, 약 2분). 디버그 `__amb.state()`.
