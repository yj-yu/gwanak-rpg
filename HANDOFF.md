# HANDOFF · 관악 RPG (서울대 관악캠퍼스 3D 오픈월드)

다른 계정, 새 프로젝트에서 이어 하기 위한 인수인계 문서. 2026-11-30 갱신. 병렬 작업 방법은 `project/memory/coordination.md`. 이 저장소 하나에 게임, 서버, 데이터, 기획 자료, 작업 노트가 모두 들어 있다.

## 1. 지금 상태 한눈에

- **공개 게임**: https://yj-yu.github.io/gwanak-rpg/ (GitHub Pages, `main`에 push하면 `.github/workflows/pages.yml`이 배포)
- **멀티플레이 서버**: `wss://gwanak-world.youngjae4yu.workers.dev/ws` (Cloudflare Worker + Durable Object, 저장소 `server/`를 Cloudflare가 자동 배포). 상태: `/health`
- **옛 Claude 아티팩트**(원래 계정, 비공개): 3D https://claude.ai/artifact/8cZktL13WtqLtb2FZ1bzns , 2D https://claude.ai/artifact/XCQPysNrZACj9AuyBTKkc6 , 기획서 https://claude.ai/artifact/91jA1m2Q1tADRaDCjNfyrb (내용은 `project/docs/plan.md`로 옮김)
- 기술: three.js r160 UMD(`three.min.js`), 빌드 도구 없음. 모든 모듈은 `<script>`로 붙는 순수 JS.
- 운영 페이지: `https://gwanak-world.youngjae4yu.workers.dev/admin` (Cloudflare 시크릿 `ADMIN_KEY` 필요). 서버 버전 확인: `/health`에 `channels` 필드가 있고 `/admin`이 HTML을 주면 v2.
- **여러 세션이 같은 저장소에 동시에 push한다.** push 전에 항상 `git fetch` 후 최신 main 위로 올리고, 전설 팩 번호·역할 id처럼 겹치기 쉬운 것은 push 직전에 다시 확인.

## 2. 폴더 구조

| 경로 | 내용 |
| --- | --- |
| `index.html` | 본체: 지형·건물·NPC·셔틀·부수기·카메라. `window.__g`로 내부를 노출, `HK(name,...)` 훅으로 `window.RPG` 호출 |
| `minigames2.js` | 미니게임 2집 `window.MiniGames2`: 학식 식판 받기(식당), 조별과제 단톡방(강의동), 로봇 몰래 퇴근(연구동, 옛 이름 대학원생 칼퇴 작전), 상스 지키기(74동 앞 고양이 돌봄이). 저장 `gwanak-minigames2-v1` |
| `eggdrop.js` | 에그 드랍 `window.EggDrop`: 공대 38동, 301동, 302동 건물 카드의 🥚 버튼. 달걀을 재료(빨대, 뽁뽁이, 신문지, 낙하산, 풍선, 테이프, 과잠)로 감싸 무게 60g 안에서 설계하고 3층, 옥상, 꼭대기에서 떨어뜨린다. 공기 저항과 바람, 부품 이탈, 비둘기, 닿는 속도로 생존 판정, 조교 심사평 | `MiniGames.open` 틀과 좋아요 줄 사용, `RPGX.bcard` 합성, `gwanak-eggdrop-v1`, `tests/eggdroptest.js`. 야생의 관악에 '탈출한 달걀' 추가 |
| `parking.js` | 차 빼기 퍼즐 `window.ParkingPuzzle`: 지도 자료의 주차장 구역(parking) 가운데 넓은 곳에 팻말을 세우고, 가까이에서 E로 연다. 6x6 격자에서 이중주차된 차를 밀어 빨간 내 차를 출구로 빼는 밀기 퍼즐 24문제(쉬움, 보통, 어려움 8개씩), 최소 이동 수 기준 별, 되돌리기, 실시간 풀이 힌트 | `MiniGames.open` 틀, `RPGX.frame/interact/hint` 합성, `gwanak-parking-v1`, `tests/parkingtest.js`, 문제 생성 `tools/gen_parking.js` |
| `minigames3.js` | 미니게임 3집 `window.MiniGames3`: 체육시설(`Sports.list`) 가까이에서 E로 여는 운동장 게시판의 버저비터(농구), 승부차기(축구), 400m 달리기, 그리고 도서관 건물 카드의 청구기호 책 정리 | `MiniGames.open` 틀, `RPGX.interact/hint/bcard` 합성(골대 앞 E는 sports.js 슛 연습이 먼저), `gwanak-minigames3-v1`, `tests/minigames3test.js` |
| `deptgames.js` | 학과 미니게임 `window.DeptGames`: 학과 건물 카드의 놀이 묶음(MiniGames.spot). 맞춤법(인문대), 칠판 암산(수리), 포물선(물리), 적정과 현미경(자연과학관), 버그 잡기(301, 302, 138), 모의 투자 대회(경영, 지어낸 회사), 메트로놈(음대), 한 획 원(미대), 온실 모종 심기(농생대), 청진기(수의대), 알약 분류(약대). 저장 `gwanak-deptgames-v1` |
| `researchgames.js` | 연구실 놀이 `window.ResearchGames`: 연구동(b.k lab)과 500동 카드의 🧑‍🔬 버튼, 500동 앞 박사과정 선배 NPC(10~24시). 정직한 연구자, 8쪽 맞추기, GPU 줄서기, 추세선 긋기, 간식 당번, 리뷰어 2의 답장. 놀이별 기준을 넘으면 연구 성과 도장, 3개 석사 6개 박사 칭호. 저장 `gwanak-research-v1` |
| `campushappen.js` | 캠퍼스에서 생길 법한 일 `window.CampusHappen`: 강의동 카드 "🎒 강의실에서 생긴 일"(OMR 밀려쓰기, 출석 대답), 도서관 카드와 비 오는 날 모든 건물 카드(내 우산 찾기, gwanak:weather 이벤트로 비 감지), 기숙사 카드(택배 찾기), 63동 카드와 앞 홍보 부원 NPC 11~18시(동아리 리크루팅, 수상한 권유는 거절), 정문 앞 사진관 기사님 9~17시(졸업 단체 사진). 저장 `gwanak-happen-v1` |
| `minigames.js` 놀이 묶음 | 건물 카드 놀이 단추는 `MiniGames.spot({id,label,test(b),make()|run(b),note()})`로 붙인다. 한 건물에 놀이가 둘 이상이면 "🎮 여기서 하는 놀이 (n)" 단추 하나로 묶인다(spotCard). G.act로 직접 놀이 단추를 달지 않는다. 테스트는 `__acts()`로 묶음 안 단추까지 찾는다. NPC는 `when()`으로 철(달)을 정할 수 있다 |
| `air-rides.js` | 하늘 놀이 `window.AirRides`(쉬는 틈 모듈): 버들골 열기구(버너/밸브로 고도만 조종, 고도 40m, 120m 경계로 바람 방향이 다른 세 층, 과녁에 마커 3개), 캠퍼스 둘레 가장 높은 곳의 가상 능선 활공장 패러글라이딩(상승기류 6곳, 새가 맴돎). 혼자 타는 탈것(멀티 동기화 없음), 저장 `gwanak-air-v1`, `tests/airridestest.js`. 드론 D-03은 `drone-flight.js`가 지형을 따라 고도를 유지하고 지붕은 W를 누르면 넘는다(서버 acceptsPose 범위 안) |
| `minigames.js` | 미니게임 모음 `window.MiniGames`: 중도 자리 사수(도서관 건물 카드), 공대 언덕 등교(언덕 아래 공대 등산부원), ㄱㅅㄷ 삼행시(정문 옆 풍수 할아버지). 작은 화면 공통 틀 `MiniGames.open(game)`. 저장 `gwanak-minigames-v1` |
| `pack.js` | 팩차기 `window.PackGame`: 학생회관 앞 05학번 선배 NPC(10~19시)가 "팩차기 하지 않을래?" 하고 부른다. E로 말을 걸면 작은 화면에서 혼자 차기·주고받기. 저장 `gwanak-pack-v1` |
| `lexicon.js` | 관악어 사전 `window.Lexicon`: 서울대를 모르는 사람을 위한 낱말 풀이 42개(그 자리에 가면 실림), 정장(교표) 조각 4개, 교목 느티나무, 교조 백학, 광클의 9시. 정장 그림은 그리지 않는다(상표). 저장 `gwanak-lexicon-v1` |
| `core-loop.js` | 핵심 재미 고리 `window.CoreLoop`: 첫걸음(관악에 온 이유 → 첫 목표 4개), 실제 날짜 출석·휴강 쿠폰, 📅 오늘의 관악 카드, 오늘의 목표 3개, 럭키 장소·숨은 물건, 학기 여정 30단계(칭호·꾸미기·킥보드 색), 이야기 「해태의 부탁」 10장, 졸업 앨범, 손맛. 게임 메뉴 '여정' 탭. 설계 `project/docs/core-loop.md`, 저장 `gwanak-core-v1`·`ext.core` |
| `collect.js` | 빛알 수집 `window.Collect`: 숨은 빛알 250개(낮·밤·잠든 세 종류, 구역별 집계)와 녹슨 골프공 18개, 정문에서 받는 단계 보상 8개, 빛알 나침반. InstancedMesh 3개. 저장 `gwanak-collect-v1` |
| `wild.js` | 관악 몬스터 `window.Wild`: 명단 약 90종(일상, 동물, 괴물, 요정 21, 전설, 퀘스트 전용 m_fan). 걷다 보면 가끔 근처에 3D 몬스터가 나타나 돌아다니고, 다가가거나 누르면 포켓몬식 턴제 겨루기(3D 장면, 카메라 컷, 기술 4개, 가방, 도감 등록, 수수께끼, 도망). 겨루는 동안 body.wl-fight로 다른 패널을 숨김. 상성과 연승은 fun-together.js의 FunCombo. 저장 `gwanak-wild-v1`, `tests/wildtest.js` |
| `explore.js` | 관악 탐험 `window.Explore`: 안개 지도(60m 칸, 구역 9곳 탐험률), 전망 포인트 6, 시간의 조각 14(탐지기), 해태 물길 6(빠른 이동), 하루 한 장 보물 쪽지(동 번호 셈 문제), 돌탑 쌓기·네잎클로버, 탐험 등급 7단계. 저장 `gwanak-explore-v1` |
| `rpg-goals.js` | 목표 수첩 `window.RPGGoals`: 신분 17종 × 도전 과제 8개 × ★3(동·은·금), 숙련도(견습→숙련→달인→명인)와 특전, 오늘의 의뢰 3개와 연속 개근, 겸직 콤보 12개, 주간 목표 다음 단계. 과제 추가는 이 파일의 `GOALS`(신분별 배열)에 한 줄 |
| `rpg-ids.js` | 신분 시스템 `window.RPGJobs`: 첫 화면 정문 검문("뭐 하러 관악에 왔나?"), 신분증 지갑(갈아 끼우기), 신분 17종(열린 6 + 해금 8 + 히든 3), 해금 조건, 소속, 봉인의 고리, 같은 사건 다른 풀이, 새 신분 7종(조리원·교환학생·고시생·동문·견학생·동네 주민·풍수사). 라이더·지킴이·오리의 놀이는 `rpg-jobs.js` 그대로. 새 신분 추가는 이 파일의 `NEWROLES`·`CAT`·`JOB` 세 곳 |
| `rpg.js`, `rpg-world.js`, `rpg-story.js`, `rpg-more.js`, `rpg-deep.js` | RPG: 역할 8종, 레벨·칭호·능력치·장비·보스·스킬 트리·동료·제작·던전. 저장은 `window.RPGSave` (형식 `SAVE_FORMAT.md`) |
| `npc-mind.js`, `npc-board.js` | 살아 있는 NPC(기억·소문·일정·날씨), 선택적 Claude 대화(사용자가 자기 API 키 입력, `vendor/anthropic-sdk.js`), 커뮤니티 베스트 글 |
| `tour.js` | 여행: 스탬프·코스·관악 게서·사진 모드·구간 기록·계절 |
| `legends.js`, `legends/*.json` | 도시전설·밤 목격담·계절/랜덤 사건·이스터에그 (JSON 팩 p01~p06을 fetch, 6집은 동아리·캠퍼스 밈) |
| `snupi.js` | 숨은 이스터에그와 유영재 교수 NPC(arch prof, `fixed`라 강의 담당 무작위 배정에서 제외): 138동 '없는 5층'(509·512호·게시판), 301동 로봇 실험실, 배달 로봇 '파이', 밤의 꼭대기 창문, 전설 팩 `p05-5f`(JS로 Legends.add). 스포일러는 파일 맨 위 주석, 테스트 `tests/snupitest.js` 로봇 NPC 셋(배달 로봇 파이, 301동 앞 네 발 로봇 타우, 오후에 산책하는 휴머노이드), 512호 탁구. 분위기 규칙: 밤샘과 교수 재촉 농담 금지, 저녁이면 퇴근하고 밤에는 로봇만 남는다(`project/memory/gwanak-snupi.md`) |
| `quirks.js` | 딴짓 도감 `window.Quirks`: 플레이어의 엉뚱한 행동(가만히 서 있기, 셔틀 탔다 바로 내리기 등)을 1초마다 판정해 적는 숨은 기록 17칸, 놀거리(🎐)에서 연다. 아재 교수 유행어 과외는 `memes.js`의 `TUTOR` |
| `brag.js`, `brag-show.js`, `brag-rare.js`, `brag-read.js`, `brag-read.json` | 자랑거리 `window.Brag`: 업적 126개(5등급 점수, 숨은 13개 힌트 단계), 🎐 놀거리와 게임 메뉴 업적 탭 버튼으로 여는 창. `BragShow` 프로필 카드 PNG(공유 시트, 학번 없음), 진열장(DormRoom.CAT에 br_* 가구, BRAG1: 코드), 희귀 칭호 10(RPGX._more.TITLES), 오라 6종(Custom.OPTS.fx, look.fx로 서버 그대로 통과, 발자국 InstancedMesh 1). `BragRare` 0.1% 이하 변종 6(Wild.mons를 보기만), 때와 곳 조합 12, 옥상 문(동 번호 해시 한 시간), 24절기, 열두 달 자하연. `BragRead` 명예의 전당 76글(창작, 단서 12), 관악당 주간호(가판대: 학생회관, 도서관, 기숙사 카드), 안내문 17(사실, src), 책 4권 | 저장 `gwanak-brag-v1`, `RPGSave "brag"`, 테스트 `node tests/bragtest.js` |
| `deptshow.js` | 전공 산책 `window.DeptShow`: 건물 카드의 "✨ 여기선 뭘 연구해요?" 단추로 여는 학과 소개 37장(한 줄 소개, 공부하는 것, 연구 한 스푼, 한국어와 영어), 놀거리의 전공 산책 수첩(오늘의 전공), 연구 이스터에그 22개(전설 팩 `research`, 건물 앞 타자 암호). 매 프레임 하는 일 없음. 저장 `gwanak-deptshow-v1`. 테스트 `tests/deptshowtest.js` |
| `loading.js` | 로딩 화면 개그 문구·꿀팁 (`window.LoadingLines`) |
| `suggest.js`, `suggest-hall.json`, `suggestions/` | 건의함 `window.Suggest`: 💡건의 버튼·게임 메뉴·아재 교수 카드에서 개그·밈·제보를 서버 `POST /suggest`로 보낸다. `.github/workflows/suggestions.yml`이 하루 한 번 `tools/pull_suggestions.mjs`로 `suggestions/inbox/`에 옮기고, 주 1회 읽어 게임에 반영한다(절차·금지 사항은 `suggestions/README.md`). 채택된 건의는 `suggest-hall.json`에 실려 건의 창에 보인다 |
| `custom.js` | 캐릭터 꾸미기 옷장(V 키, 메뉴 캐릭터 탭 버튼): 피부·머리·옷·신발·모자·얼굴·목·가방·손·어깨 위 친구·머리 위 효과·키·체형, 추천 차림 14벌, 옷장 칸 3개, 해금 조건. `window.Custom`, 저장 `gwanak-custom-v1`. 모델은 `assets.js`의 `makePerson(kind,opt)`가 만들고, 멀티는 `Custom.pub()`→서버 `sanitizeLook`→`Custom.avatar(look)`. 테스트 `tests/customtest.js` |
| `campus-avatar.js`, `avatar-assets/` | KAIST·공용 대학 RPG(`yj-yu/kaist-rpg@7c7c3060`)와 동일한 62관절 모듈형 스켈레탈 캐릭터(Quaternius CC0 + Three r160 GLTFLoader MIT). 모든 인간 캐릭터(플레이어·NPC·등산객·멀티 상대)를 통합 3D 아바타로 단일화하고 옛 사각 인형 노출을 제거(변신 현상 방지, 원거리는 깔끔하게 컬링). 통합 저장 키 `etaverse.avatar.v1`, 서울대 과잠(`SNU`), `V` 키·메뉴·첫 방문 옷장을 `window.CampusAvatar`로 통합. `index.html` 메인 프레임 루프(`CampusAvatar.step(rdt)`) 동기화 및 걷기(8m/s)/달리기(14m/s) 히스테리시스로 달리기 떨림 제거. 최적화: PC(멀티 16·NPC 28)/모바일(멀티 6·NPC 12) 예산, 250ms 스캔당 4명 분산 로딩, 4단계 거리별 애니메이션 틱(1x/2x/4x/6x), NPC 그림자 비활성화, 유휴 풀 상한 36개 및 자원 해제, 10초 실패 재시도 제한. 비인간 역할(고양이·오리·다람쥐) 및 `?avatar=classic` 폴백 보존. 검증: `tests/avatar-unit.cjs`, `tests/avatar-browser.js` |
| `i18n.js` `i18n-en.js` | 한국어/English 전환. 오른쪽 아래 버튼 또는 `?lang=en`. 코드는 그대로 두고 화면 글자를 사전으로 바꿔 끼운다(DOM·캔버스·alert). 사전은 `tools/i18n/`에서 생성(`node tools/i18n/build.js i18n-en.js`), 못 바꾼 글자는 `?lang=en&i18ndebug=1` 뒤 `I18N.misses` |
| `ui.js`, `ui.css`, `menus.js`, `menus.css`, `audio.js` | 큰 지도(M), 설정, 게임 메뉴(Tab), 휴대폰 접이식 상태판, Web Audio 합성 음악·효과음 |
| `assets.js`, `gltf-loader.js`, `models/`, `textures.js`, `tex/`, `details.js`, `fun.js` | 3D 모델(Kenney CC0, Higgsfield/Meshy 생성 `models/hf`), 외벽·바닥 텍스처, 소품 디테일 |
| `net.js`, `config.js` | 멀티플레이 클라이언트(`window.__net`)와 서버 주소, 총장 비밀번호 해시(`GWANAK_PRESIDENT`, 혼자 하기용) |
| `boss-fx.js` | 공동 보스 연출 `window.GwanakBoss`(make/update/hit/down/dispose/meetMarker). 코드 모델 6종 + `models/hf/boss-*.glb`(Higgsfield) 지연 교체, `models/hf/bosses.json`. assets.js가 자동으로 붙임 |
| `rpg-life.js` | 생활 콘텐츠 `window.RPGLife`: 식당 조리사 일과(배식 러시·신메뉴·단골), 역할 간 사건, 학기 이벤트 주간 체인, 의뢰 게시판, 선물·우정, 도감. 역할 등록 API `window.RPGRoles.register(id, def)`(rpg.js), 저장 확장 `RPGSave.register(key,{collect,apply})` |
| `rpg-grow.js` | 성장 심화 `window.Grow`: 행동으로 오르는 솜씨 5가지(공부, 몸, 손재주, 말솜씨, 길눈, Lv 3/6/9 능력치는 `RPGX._.stat` 감싸기), 사건 카드 솜씨 선택지(`EVENTS[].ch` getter), 잠든 시각 컨디션(xpMul), 낮잠, 버들골 쉬기, 인연 약속(♥2, QuestNav), ♥5 혜택, 새내기와 교환학생 금요일 시험(학점), 7일 회고와 다짐. 저장 `ext.grow`, 보상 Balance(social, study, daily, gig), 테스트 `tests/growtest.js` |
| `campus.json`, `courses.json`, `photos/` | 캠퍼스 지도 데이터(OSM→미터 좌표, 고도), 실제 강의 시간표, 위키미디어 사진 |
| `server/` | 월드 서버: `world.js`(핵심), `worker.js`(Cloudflare DO), `node.js`(로컬/VPS), `admin.js`(운영 페이지), `wrangler.toml`. `sync_repo.py`는 옛 계정용(안 씀) |
| `tests/` | Playwright 테스트 (`node tests/run.js tests/<name>.js <outdir>`가 폴더를 직접 서빙). 서버 로직 `node tests/servertest.mjs`, 멀티 화면 `tests/nettest.js`(페이지 안 가짜 WebSocket이 진짜 world.js를 돌림). 자동화 브라우저는 `?server=`를 직접 주지 않으면 실서버에 붙지 않는다. CPU 2개 환경에선 `flock /tmp/pw.lock node tests/run.js ...`로 하나씩 |
| `tools/` | 데이터 빌드 스크립트(build_campus.py, build_courses.py, fetch_osm.py) |
| `docs/` | 스크린샷 |
| `wiki/` | 위키(플레이 매뉴얼·기획 요약·운영자 매뉴얼·개발자 가이드·변경 기록). `index.html`은 의존성 없는 마크다운 뷰어, 페이지는 `pages/*.md`, 목차는 `pages/index.json`. 공개 주소 https://yj-yu.github.io/gwanak-rpg/wiki/ (Pages 배포에서 빼지 않음). 기능을 바꾸면 해당 페이지와 `changelog.md`도 갱신 |
| `project/data/` | OSM GeoJSON·고도·건물 번호 매칭 원본과 파이프라인(`project/data/pipeline/`) |
| `project/prototype/` | 옛 2D 프로토타입과 회차별 구현 프롬프트 기록 `prompts.md` |
| `project/docs/plan.md` | 게임 기획서 전문 |
| `project/memory/` | 원래 프로젝트 메모리 원본(MEMORY.md 색인 + 주제별 파일: 모듈 구조, 결정, 출처, 주의점). 새 세션은 여기부터 읽으면 빠르다 |

Pages 배포 때는 `server project tests tools docs suggestions HANDOFF.md`를 빼고 올린다.

## 3. 멀티플레이 (관악 상주 월드)

- 이름+비밀번호(숫자 4~6)로 **입학**하면 서버가 겹치지 않는 **학번**을 준다: `입학연도-5자리`, 첫 자리로 신분 구분(1 학부, 2 대학원, 3 교환학생, 4 동문, 5 교수, 6 교직원·지킴이, 7 기사·조리원, 8 등산객·라이더·고시생·견학생·주민, 9 고양이·풍수사). 입학 화면에서 신분을 직접 고른다(예전엔 역할 카드를 못 고른 채 입학하면 무조건 새내기가 됐다). 학번은 처음 입학한 신분 기준이고, 지갑으로 신분을 바꿔도 번호는 그대로다. 라벨은 학번/교번/사번/방문증/명찰.
- **학번+비밀번호로 어느 기기에서든 불러오기**. 5번 틀리면 10분 잠금(되풀이되면 두 배씩, 최대 하루. 잠금은 저장소에 남는다). 예비로 복구 코드(토큰)도 있음. 토큰은 해시만 저장, 기기별 최대 6개.
- **한 캐릭터는 한 곳에서만 접속**(v3): 같은 캐릭터로 또 접속하면 앞의 탭·기기는 "쉬는 중"이 되고 다시 붙지 않는다(🌐를 누르면 그쪽에서 다시 접속). 두 곳이 번갈아 세이브를 덮어쓰지 않게 하려는 것.
- 진행 저장: `RPGSave.collect()` + 다른 모듈의 `gwanak*` localStorage 묶음을 서버에 저장. 자동 저장은 90초마다이되 **진행이 바뀌었고, 탭이 보이고, 최근 3분 안에 조작이 있었을 때만** 보낸다. 탭을 떠날 때도 저장.
- 세이브 고르기(`net.js afterLogin`): 이 기기가 올린 세이브면 묻지 않고 이어 간다. 다른 기기에서 더 새로 저장했으면 불러올지 묻고, 고르기 전에는 자동 저장을 멈춘다(`holdSave`). 이 기기에 그 캐릭터의 진행이 없으면(새 기기, 다른 캐릭터를 하던 기기) 묻지 않고 서버 것을 불러온다. 서버도 옛 기준(`base`)으로 온 저장은 `conflict`로 거절한다. 기기 표시는 `ST.dev`, 이 기기에 든 진행의 주인은 `ST.cur`.
- **부재중 캐릭터**: 나간 캐릭터도 자기 일정(`sched`, 없으면 역할별 기본 일정)대로 캠퍼스를 오간다. 위치는 일정+**실제 한국 시각**(서버 시계에 맞춤, `net.js worldMin`)만으로 정해지는 결정적 계산이라 모든 화면에서 같다(게임 속 시각은 배속·잠자기로 사람마다 달라서 쓰지 않는다). 다른 사람이 인사·쪽지·하트를 남기면 돌아왔을 때 **부재중 일기**와 보상(`RPGSave.grant`). 일기는 클라이언트가 받았다고 알릴 때(`diaryAck`)까지 서버에 남는다. 하트는 한 사람에게 하루 한 번.
- 채팅(전체/근처, 욕설 가림), 이모트, 하이파이브(서로 5초 안 🙌), 접속자 목록·순위, 학생증 화면.
- 공동 이벤트(한국 시간): 매시 :20/:50 **공동 보스**(F로 공격, 체력은 접속자 수 비례), :00/:30 **번개 모임**(10분 안에 장소에 모이면 인원수만큼 보상).
- 서버 주소가 없거나 끊기면 혼자 하기로 그대로 진행. `?server=ws://localhost:8787` 로 바꿀 수 있고 `?server=off`로 끔.
- (v2, 2026-11-29) **채널**: 캐릭터 저장소는 하나, 위치·채팅·이모트·공동 보스는 채널별(한 채널 40명, 자동 배정은 자리 남은 가장 붐비는 채널, 로비에서 선택). 번개 모임은 모든 채널 공통.
- **운영**: 차단(서버 저장, 기기 무관), 신고(24시간 안 3명 → 1시간 채팅 금지), 도배 막기, 공지(상단 띠), 본인 이름 바꾸기(7일)·학번 바꾸기(30일)·캐릭터 삭제(비밀번호). 관리자 `/admin`: 공지·신고 목록·찾기·채팅 금지·정지·내보내기·이름 바꾸기·직접 넣은 학번 풀기·삭제.
- **학번 직접 입력**: 입학 때 '내 학번 직접 입력'(형식·중복 확인). 다른 사람에게는 `2023-1****`로 가려 보이고 본인만 전체를 본다.
- **같은 이름 허용**: 이름이 겹치면 `이름#꼬리표`로 구분(게임 학번이면 뒤 4자리, 직접 넣은 학번이면 id에서 만든 4글자).
- **부재중 캐릭터 배치**: 날마다 바뀌는 고정 난수로 일정 시각을 ±20분 흔들고 일부를 캠퍼스 아무 건물로 바꿔 흩어 놓는다(모든 화면에서 같음).
- **총장(president)**: 권능이 많은 디버그 역할. 서버가 비밀번호를 확인한 연결·캐릭터만 총장으로 만들거나 바꿀 수 있고, 순위에서 빠진다. 비밀번호 원문은 저장소에 없다(PBKDF2 해시만, Cloudflare 시크릿 `PRESIDENT_KEY`가 있으면 우선). 클라이언트 `__net.presidentAuth(key)`.
- 이벤트 신호 `__net.on('event', fn)`: bossUp·bossDown·bossEnd·meetup·meetupEnd·join (npc-mind가 관악당 글·소문에 씀).

로컬 실행: `cd server && npm i && STATIC=.. node node.js` → `http://localhost:8787/index.html?server=ws://localhost:8787`

### 3-0. 혼자 하기 / 함께하기 (mode.js, 2026-11-29 사용자 요청)

- 시작할 때 고른다(`mode.js`, `window.GwanakMode`). 같은 탭에서 새로 고칠 때는 다시 묻지 않는다. 주소로 정하기: `?mode=single|multi`. 자동화 테스트(webdriver)는 묻지 않고 혼자 하기, `?server=…`를 주면 함께하기.
- **혼자 하기**: 서버에 붙지 않는다. 배속·일시정지·잠자기 그대로.
- **함께하기**: 서버에 붙고 **공동 시계**로 흐른다. 게임 1분 = 실제 2.5초(×4 고정, 서버 `CLOCK_MS`가 `welcome.clock`으로 알려 줌) → 게임 하루 = 실제 1시간. 하루 중 시각은 모두 같고, 며칠째인지는 각자 진행대로. 배속·일시정지·시간 건너뛰기(`skipMinutes`, `sleep`)는 꺼진다(`window.__mclock`이 있으면 index.html이 막는다). 부재중 캐릭터도 이 시계로 움직인다(`net.js worldMin`, `clockSync`).
- **진행은 모드별로 따로**: 모드를 바꾸면 `gwanak*` 저장을 `gwmode.v1`의 칸에 넣어 두고 다른 모드 것을 꺼낸 뒤 새로 고친다(접속 정보·설정·언어는 같이 쓴다). 로비의 「혼자 하기로」/「함께하기로 바꾸기」.
- 함께하기에서 시간이 드는 행동(`skipMinutes`를 부르던 것)은 시간을 건너뛰지 않고, 걸린 시간만큼 체력이 조금 든다(1시간에 3, 한 번에 최대 8). 잠자기는 시간을 건너뛰지 않고 체력만 채운다(하룻밤에 한 번). 메뉴·미니게임이 부르는 일시정지(`setSpeed(0)`)는 조용히 무시된다.
- **모드 전환은 페이지가 막 열렸을 때만 실제로 일어난다**(`M.want`에 적고 새로 고침 → 다음 로드의 첫 스크립트가 진행 칸을 바꿈). 돌아가는 중에 바꾸면 다른 모듈들의 `beforeunload` 저장이 옛 모드 진행을 새 모드 칸에 써 버리기 때문. 테스트 `tests/modetest.js`.
- **현장(GPS) 기록 `gwanak-field-v1`은 서버 세이브에 넣지 않고(실제로 걸은 좌표가 들어 있다, `net.js LS_SKIP`) 모드와 상관없이 하나로 둔다(`mode.js SHARED`).** 새 저장 키를 만들 때: 실제 위치·개인 정보가 들어가면 두 곳에 추가할 것. 칭호 반영 기록(`gwanak-field-link-v1`)은 모드별이라 두 모드 캐릭터가 각각 칭호를 받는다.
- **실제 위치 연동(`field-link.js`의 GPS로 3D 아바타 움직이기)과 함께하기**: 연동 중에는 게임 속 위치가 곧 진짜 위치라서 `net.js`가 위치를 서버로 보내지 않는다(다른 사람에게는 연동 전 자리에 서 있는 것으로 보임). 세이브 안의 위치도 연동 전 자리로 바꿔 넣는다. 연동이 꺼지면(직접 끔, 권한 오류, 새로 고침) 아바타를 연동 전 자리로 돌려놓고 나서 전송을 다시 시작한다(`ST.gpsBack`). 본인이 로비의 「실제 위치 보이기」를 켰을 때만 보낸다(`ST.shareGps`). 테스트 `tests/gpsnettest.js`.
- 같은 브라우저의 다른 탭에서 모드를 바꾸면, 이 탭은 안내를 띄우고 진행 저장을 막는다(`mode.js`의 `stale`: `localStorage.setItem`을 감싸 모드별 키 쓰기를 버림).
- 알려진 한계: `index.html` 안에서 `simStep`을 직접 불러 시간을 당기는 곳(셔틀 기다리기)은 함께하기에서 잠깐 앞서갔다가 2초 안에 공동 시각으로 돌아온다.

- **오늘의 공동 목표**(`net-fun.js`, 서버 `GOALS`): 날마다 하나(걷기 30km / 인사·하트·쪽지 25번 / 보스 3마리). 서버가 이미 받는 위치·인사·보스 메시지로 합쳐 세고, 진행은 접속 답과 저장 답에 실어 보낸다(추가 메시지 없음). 채우면 기여한 사람 모두 보상(기기에서 하루 한 번).
- **캠퍼스 포스트잇**(`net-fun.js`, 서버 `mark*`): 서 있는 자리에 50자 글(📝 버튼). 5분에 한 장, 한 사람 3장, 전체 150장, 7일 뒤 사라짐, 링크·연락처는 가림. 지나가는 사람이 ♥(한 번). 본인이 떼거나 `/admin`의 `marks`·`delMark`로 지운다. 가까운 12장만 그린다.
- net.js는 받은 서버 메시지를 `__net.on("msg", fn)`으로도 흘려 준다: 새 멀티 기능은 net.js를 고치지 말고 별도 파일로 붙일 것.
- 아바타는 접속자 가까운 60명, 부재중 가까운 40명만 그리고 이름표도 보이는 사람 것만 만든다.

### 3-1. 서버 구조와 요금 (v3, 2026-11-29)

Cloudflare 요금은 **들어오는 메시지 수**(20개 = 요청 1건), **객체가 깨어 있는 시간**, **저장소 쓰기 줄 수**로 정해진다. 나가는 메시지는 무료다. 무료 요금제 한도는 하루 요청 10만 건, 깨어 있는 시간 13,000 GB·초, 쓰기 10만 줄.

- **휴면(WebSocket Hibernation)**: `worker.js`는 `ctx.acceptWebSocket()`으로 연결을 받는다. 아무도 말하지 않으면 객체가 메모리에서 내려가고 그동안은 시간 요금이 없다. 그래서 **서버에 `setInterval`/`setTimeout`을 넣으면 안 된다**(휴면을 막는다). 공동 이벤트 시계는 10분 경계마다 도는 알람(`alarm()`).
- 깨어나면 메모리가 비어 있다. 연결마다 필요한 것(누구인지, 채널, 어디 서 있는지)은 `World.keep()` → `serializeAttachment`로, 보스 체력·번개 모임·최근 채팅은 저장소(`ev:bosses`, `ev:meetup`, `ev:chat`)에 둔다. **새 서버 상태를 메모리에만 두면 잠들 때 사라진다**(지금 메모리에만 있는 것: 도배·속도 제한 시각, 하루 한 번 하트 기록, 총장 비밀번호 실패 횟수 — 사라져도 되는 것들).
- **위치는 움직일 때만** 초당 3번 보낸다(`net.js SEND_MS`). 멈추면 "멈췄다"를 두 번 보내고 조용하다. 가만히 있는 사람의 위치는 서버가 기억했다가 지나가는 사람에게 5초에 한 번 알려 준다(`World.move`).
- 살아 있는지 확인은 클라이언트가 30초마다 보내는 글자 `ping`. Cloudflare가 객체를 깨우지 않고 `pong`으로 답한다(`setWebSocketAutoResponse`). 4분 넘게 소식 없는 연결은 알람 때 정리한다.
- **저장소**: `c:<id>` 캐릭터 기록(작다, 깨어날 때 전부 읽는다), `s:<id>` 세이브 묶음(접속할 때만 읽는다). 캐릭터 기록은 공개 정보가 바뀌었을 때나 5분에 한 번만 쓴다. 채널 인원은 접속·퇴장 알림에 실어 보낸다(클라이언트가 묻지 않게).
- 방어: 연결당 10초 300개 넘으면 끊음, 동시 연결 400, 1분에 입학 40명, 다른 사이트에서의 접속 차단(`wrangler.toml`의 `ALLOWED_ORIGINS` — **게임 주소를 바꾸면 여기에 꼭 추가**).
- 대략의 수용량(무료 요금제): 한 사람이 한 시간 내내 걸으면 요청 약 600건. 하루 "계속 움직이는 접속 시간" 약 160시간까지(보통은 절반쯤만 움직이니 그 두 배). 켜 두고 가만히 있는 탭은 거의 0이다. 넘으면 그날은 서버가 거절하고 게임은 혼자 하기로 돌아간다. 유료(월 5달러)는 월 100만 건 포함 + 100만 건당 0.15달러.
- **요청 수 보기**: 서버가 들어온 메시지·연결을 세어 `/health`의 `usage`(오늘·어제 요청 어림, 무료 한도 대비 %)와 `/admin` 상태에 보여 준다. 하루는 UTC 기준(한국 시간 09:00에 바뀜). 날마다 확인해 70%를 넘으면 알리는 정기 작업이 GitHub Actions `ops.yml`(`tools/ops_check.mjs usage`, 하루 4번, 이슈로 알림)에 있다. 아침 브리핑도 같은 워크플로(`project/memory/scheduled-tasks.md`).
- **오래 안 온 캐릭터 정리**: 캐릭터가 5,000명(`MAX_CHARS`)을 넘으면 하루 한 번, 60일 넘게 안 온 캐릭터를 (세이브 없는 Lv 1 먼저) 오래된 순으로 4,500명이 될 때까지 지운다(한 번에 300명, 정지된 캐릭터는 남김). `World.maintain()`.
- **랭킹**(`server/rank.js`, 2026-11-29): `score`(클라이언트가 바뀐 기록만 묶어서, 캐릭터마다 25초 넘게 간격) → 캐릭터마다 종류별 최고값만 `r:<id>`에 저장(작다). `rank`(1.2초 간격) → 상위 50, 내 순위, 지난주 상위 3(`lb:prev`). 탭: all, week(한국 시간 월요일 0시, 늘어난 양 또는 이번 주 최고), ch(지금 같은 채널 접속자), dept, dweek(같은 학과의 전체, 이번 주). 답의 me.up은 바로 위 사람 값, end는 이번 주 끝 시각. 부정 방지: `KINDS`/`FAMS`/`MG` 표의 범위, 누적 종류는 하루 증가 한도(은행, 처음 보고는 캐릭터 나이 × 하루치), 시간 기록은 최소 시간, 레벨은 서버의 `c.lv`. 표에 없는 종류는 받지 않는다(클라이언트의 이 기기 랭킹에만). 새 미니게임을 서버 랭킹에 올리려면 `MG`에 한 줄. `r:`는 순위, 점수 메시지가 처음 올 때 한 번만 훑는다(접속, 휴면 깨기에는 읽지 않음). 캐릭터 삭제 때 같이 지운다. `welcome.lb=1`로 새 서버임을 알린다.
- 프로토콜 버전 3(`welcome.v`). 옛 클라이언트(v1·v2)와 새 서버, 새 클라이언트와 옛 서버가 섞여도 돌아가게 했다(배포가 Pages와 Cloudflare로 따로 나가므로).

테스트:
- `node tests/servertest.mjs`(기능 51개), `node tests/sleeptest.mjs`(잠들었다 깨기·경합·비용) — 네트워크 없이 1초
- `node tests/loadsim.mjs /tmp/world_old.mjs` — 가짜 클라이언트 10, 40명이 1분 걷는 위치 메시지 부하(받은/보낸 메시지, 처리 시간, 화면 오차). 옛 world.js는 `git show <커밋>:server/world.js > /tmp/world_old.mjs`
- `cd server && npx wrangler dev --port 8788` 뒤 `node wstest.mjs ws://127.0.0.1:8788/ws` — 진짜 Cloudflare 실행기에서 휴면까지 (캐릭터 둘을 만든다. 실서버에 쓰면 시험 캐릭터가 남으니 `/admin`에서 지울 것)
- `node tests/run.js tests/nettest.js /tmp/net` — 페이지 안 가짜 소켓으로 화면 기능
- `STATIC=.. node node.js` 뒤 `NODE_PATH=$(npm root -g) node tests/multitest.js` — 브라우저 세 개와 진짜 서버로 입학·위치·채팅·다른 기기에서 불러오기·부재중 일기 (15분쯤 걸린다)

## 4. 배포·동기화 절차

1. 새 계정에서 이어 갈 때: 이 저장소를 fork하거나 새 저장소로 옮긴 뒤 Settings → Pages → Source를 **GitHub Actions**로.
2. Cloudflare: Workers & Pages → Create → Import a repository → 이 저장소, Path(Root directory) `server`, 프로젝트 이름 `gwanak-world`, Build command 비움, Deploy command 기본(`npx wrangler deploy`). Durable Object 바인딩은 `wrangler.toml`에 있음. 새 주소를 `config.js`의 `GWANAK_SERVER`에 넣고 push.
2-1. Cloudflare 시크릿(Worker → Settings → Variables and Secrets): `ADMIN_KEY`(운영 페이지), `PRESIDENT_KEY`(총장 비밀번호, 선택). push 뒤 `/health`·`/admin`으로 새 버전이 올라갔는지 확인한다(2026-11-29 push 뒤 자동 배포가 안 되는 것처럼 보여 사용자에게 대시보드 확인을 요청함).
3. 원래 프로젝트에서는 게임 원본이 `/mnt/project-files/prototype3d`(프로젝트 공유 폴더)에 있었고 `server/sync_repo.py`로 이 저장소에 복사했다. 새 프로젝트에서는 **이 저장소 자체를 원본으로** 쓰면 된다.
4. (새 계정에서는) 클라우드 세션에서 github.io·workers.dev·Higgsfield 다운로드 호스트에 접속된다(사용자가 허용 도메인 추가). 테스트는 `tests/run.js`로.

## 6. 콘텐츠·데이터 규칙 (꼭 지킬 것)

- 공개 자료만. 로그인해야 보이는 게시판(에브리타임, SNULife 로그인 영역)은 긁지 않는다. 커뮤니티 글은 주제만 참고하고 문장은 새로 쓴다(나무위키도 주제만, CC BY-NC-SA).
- 실존 인물 이름·개인정보 금지. NPC에 교수 실명 금지. 예외: 유영재 교수(SNUPI 연구실, 저장소 주인 본인 허락 2026-11-29)는 `snupi.js`에서 실명 NPC로 등장한다. 게임 학번은 가짜이며 진짜 학번을 넣지 말라고 안내한다.
- 학번은 게임이 발급하거나, 학생이 자기 학번을 직접 넣을 수 있다(2026-11-29 사용자 결정) — 직접 넣은 학번은 다른 사람에게 가려서만 보여 준다.
- 구글·네이버·카카오 거리뷰/3D 화면은 텍스처로 쓰거나 본떠 모델링하지 않는다(약관). 공식 API로 화면에 띄우는 것(구글 3D 타일, 네이버 파노라마)은 키가 있으면 가능. 텍스처 원본은 재사용 허가된 사진(위키미디어 등)만, 출처 기록.
- 비밀번호·키 원문은 저장소(코드·테스트·메모)에 쓰지 않는다.
- 지도: © OpenStreetMap contributors(ODbL) 표기. 사진은 `photos/photos.json`의 라이선스 표기 유지. 네이버·카카오·구글 거리뷰/3D를 본떠 모델링하지 않는다.
- 학교 이름은 실제 이름 사용(2026-11-29 사용자 결정), README에 "비공식 팬 프로젝트" 표기.

## 7. 사용자 선호 (Youngjae)

- 승인 묻지 말고 진행. 아이디어를 먼저 내고 인기 웹·스팀 게임 메커니즘을 적극 가져오기. 계속 개선, 끝없는 콘텐츠, 레벨업·칭호, 서울대 재미있는 사실.
- 테스트는 지금은 최소(스모크), 마지막에 꼼꼼히.
- 셔틀은 아주 빠르게, 속도 조절은 잘게.
- Meshy 무료 플랜은 생성 불가, 대신 CC0(Kenney) 또는 Higgsfield.
- 한국어로 소통.
- (2026-12-03 사용자 지시, 이전 생성 이미지 관련 허용보다 우선) 실제 캠퍼스 건축·지형·정문·랜드마크의 근거로 AI 생성 이미지를 사용하지 않는다. 실제 사진/공식 자료/OSM과 사용 허가 및 출처를 확인하고, 모르는 형태는 추정으로 구분한다. 실재하지 않는 둥근 아치형 대문을 관악 정문에 추가하지 않는다. 삭제된 `art/chuno-sunset-gate.jpg`, `art/gwanak-winter-snow-gate.jpg`는 복원하거나 다시 참조하지 않는다. 창작 일러스트는 실제 사진과 혼동되지 않게 구분하며, 실제 장소를 왜곡한 이미지는 노출하지 않는다.
- (2026-11-29) 여러 스레드(서브에이전트)로 나눠 진행, 업데이트하면 바로 push. Higgsfield는 **아끼는 방향**(코드·CC0·웹 자료가 기본, 꼭 필요한 것만, 저퀄리티 OK, 생성 전 get_cost). 건물 사실화에는 사용 허용.
- 셔틀은 실제 시간표대로 정시 도착, 302동까지 순환, 자주, 정차는 짧게. 길찾기는 셔틀 포함 가장 빠른 방법으로 자동 이동.

- (2026-12-07 사용자: "UI랑 메뉴가 난잡해, AI slop 소리 듣기 싫다") 화면 다듬기 규칙은 `ui-refine.js` 머리 주석. 패널은 한 가지 모양, 창 단추(⠿ — ✕ ▾)는 마우스를 올렸을 때만, 행동 줄과 이동 단추는 선 아이콘(새 단추도 `UIRefine.icons`에 그려 넣기), 단축키 글자는 올렸을 때만, 같은 기능 단추는 한 곳에. 새 HUD 요소를 붙일 때 이모지 타일을 늘리지 말고 더보기 갈래(나, 놀거리, 이동, 함께와 설정)에 들어가게 한다. 비교는 `?refine=0`.

- (2026-12-07 사용자: "무리수나 웃기지 않은 퀘스트, 밈은 과감하게 삭제, 퀘스트는 깊이와 감동", 이어서 "너무 없애진 말고 웃긴 건 남겨") 기준은 '웃기냐'다. 유행어 이름만 대는 밈, 광고 같은 팩, 억지 패러디는 넣지 않지만, 상황이 웃긴 밈과 게임 클리셰 패러디는 둔다(한 번 지웠다가 48개, 패러디 7개를 되살렸다). 추노 콘텐츠(대길 선배, 화첩 그림)는 그림이 어색하다는 지적으로 뺐다. 지운 팩의 물건은 `legends/zz-retired-items.json`(itemsOnly)에 남겨 저장된 가방이 깨지지 않게 한다. 깊이는 후일담(`legends/p39-afterwords.json`): 앞 이야기 선택지의 `flag`와 `{"since":["전설id",일수]}` 조건으로 며칠 뒤 다르게 이어진다. 성격 선택지: 선택지에 `"need":{"trait":["kind"]}`를 달면 페르소나 성격이 있을 때만 열리고 `[😇 다정한]`이 붙는다. `fx:{"trait":"kind"}`는 그 성격을 준다(legends.js).
- (2026-12-19 사용자: "처음에 메시지가 너무 많이 뜬다, UI 창 고쳐") 첫 입장은 조용히: `ui-notify.js` intro()가 역할 고르기 전과 고른 뒤 25초 동안 긴급(3) 말고는 기록만 하고(일반은 읽음 처리), 핵심 고리 배너(.cl-banner)도 감춘다. 휴대폰 토스트는 2초 간격, 밀린 것은 2개만. 휴대폰 세로 겹침은 `hud-guard.js`가 실제 상자를 재서 비켜 놓는다(HP 판 아래로 이벤트 줄, 긴급 배너, 홈 화면 추가, 알림 줄 차례, 지금 줄은 미니맵 앞에서 자름, 안내 줄은 💬 오른쪽, 대화 창 단추 줄 찌그러짐 고침). 새 위쪽 HUD 요소는 이 목록에 넣을 것. 시험 `tests/hudguardtest.js`, 끄기 `?guard=0`.

## 8. 남은 일 (TODO)

- **미니게임 좋아요·싫어요 읽기**: 판이 끝나면 👍/👎를 받는다. 합계는 `GET {서버}/rates`(예: `https://gwanak-world.youngjae4yu.workers.dev/rates`)에 놀이별 `{up, down}`으로 모인다(같은 곳에서 놀이마다 하루 한 표). 💬 한마디는 건의함으로 간다. 싫어요가 많은 놀이부터 난이도·설명을 손본다.

- Cloudflare 대시보드 → Workers → gwanak-world → Metrics에서 하루 요청 수를 가끔 본다. 무료 한도(하루 10만)에 가까워지면 유료 전환이나 `net.js`의 `SEND_MS`(위치 전송 간격) 늘리기.
- 오래 안 온 캐릭터 정리(지금은 영원히 남는다. 깨어날 때 캐릭터 수만큼 읽는다 — 2만 명쯤부터 무료 읽기 한도가 빠듯해진다).
- 직업 시스템 후속: 신분끼리 실제 플레이어 상호작용(교수가 낸 과제가 학생 플레이어 퀘스트로, 라이더가 다른 플레이어에게 배달), 전설 팩에 새 신분 전용 전설, 견학생 인솔 교사·라이더 스쿠터 3D 모델, 풍수사 메인 퀘스트 연결. 설계는 프로젝트 문서 「직업-시스템-설계」.
- 서버 `ROLES`에 새 신분 6종을 넣었다. Cloudflare가 `main`을 자동 배포하기 전까지는 새 신분으로 입학해도 서버가 새내기로 기록한다(게임 안 역할은 정상).
- 영어판: 2026-11-29 기준 모든 화면 문구·전설 팩 11개·강좌명 4,700여 개가 사전에 있다. 새 문구를 넣었으면 `node tools/i18n/extract.js . tools/i18n/strings3.json` → `node tools/i18n/mk2.js <다음번호> 330 <파일들>`로 미번역 목록(tierN.txt)을 만들고 같은 줄 번호로 `en-tierN.tsv`를 써서 `node tools/i18n/build.js i18n-en.js`. 템플릿 문자열은 `${}` 자리가 `{s}`인 틀 하나로 잡힌다. `{s}`·`{#}` 개수는 `validate.js`로 확인.
- 공개 사이트에서 실서버 멀티플레이 확인(두 기기 접속, 학번 로그인, 부재중 일기, 채널 이동).
- Cloudflare 자동 배포 확인(서버 v2가 실제로 올라갔는지 `/health`의 channels 필드로).
- 접속자가 아주 많아지면 채널을 Durable Object 여러 개로(캐릭터 저장소는 별도 DO로 분리 필요). 지금은 한 DO 안의 논리 채널.
- 2026-11-29 진행 중이던 스레드(결과가 아직 main에 없을 수 있음): 건물 그래픽(buildings.js, 실제 사진 기반 외벽·형태, 네이버 파노라마 임베드 조사), 퀘스트 길찾기·자동 이동(quest-nav.js), 랜드마크·조형물·총장잔디(landmarks.js), 이동 편의·총장(movement.js, president.js), 셔틀 시간표·순환(index.html 셔틀 부분, shuttle.js).
- tests/rpgtest.js 기대값(역할 버튼 수 등) 갱신, 휴대폰에서 tour 패널이 역할 카드를 덮는 문제.
- 마지막 단계 전체 테스트(사용자 요청: 최종에 꼼꼼히).
- 기획 문서 가운데 아직 코드에 없는 것: 오프닝 "뭐 하러 왔나" 선택과 신분증 지갑(직업 설계 1장), 해금 직업 8종·히든 2종, 같은 퀘스트의 직업별 풀이, 낭만 게이지와 동아리 가입·동방 꾸미기, 미니게임(광클의 9시, 쉬는 시간, 동아리 주점 타이쿤 등).

## Pages 안정성 점검 — 2026-12-05
Run 47456790786 uploaded a 43,139,203-byte artifact successfully and created the Pages deployment, but the GitHub Pages service then returned "Deployment failed, try again later." The underlying provider-side cause is not established. Separate build/upload and deploy jobs following the existing university workflow; serialize releases instead of cancelling an in-flight deployment. Keep the exact artifact name emitted by the successful build for deploy-only reruns. Preserve the existing cache stamp, exclusions and game runtime. One new deployment check is required; do not blindly loop failed runs. Last confirmed prior Pages success: 47395788420. No game assets or runtime changes in this repair.

## 보관한 절
`docs/archive/HANDOFF-2026-12.md`에 옮긴 절(필요할 때만 그 절을 찾아 읽는다): 1-1. 2026-11-30에 바뀐 큰 것, 5. 다른 스레드(작업 분담)였던 것, 7-1. 새 프로젝트(claude.ai 'gwanak-rpg')의 문서.

## KoreaWorld citizen runtime (2026-12-13)

Source: `yj-yu/koreaworld-rpg@d109a138857b56616c6df5f07da2e8466640f5a7`. The `koop/` modules carry the upstream MIT notice. All 84 Quaternius body-part blobs and both motion GLBs matched Gwanak; the original local assets are reused. The donor avatar renderer, look generation, citizen motion, nearby-model selection, gait, pace, daily needs, greeting and pedestrian avoidance are connected to campus NPC objects. Campus A* routes, building arrivals, quests, roles, time skips and special NPCs remain authoritative. The player wardrobe and remote-player protocol remain the Gwanak versions. Citywide streaming, KoreaWorld population/traffic, remote AI conversations and its citizen UI are not ported by this adapter. The render budget is the donor's six close avatars on desktop, one on low tier; existing campus rendering remains the fallback. `tests/koop-npc.mjs` checks real GLB assembly and the handoff; Pages runs it with the existing checks. Full WebGL visual and device performance checks still required.
