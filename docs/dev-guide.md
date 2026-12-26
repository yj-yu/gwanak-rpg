# 개발자 가이드

> 마지막 갱신: 2026-11-29, 관련 파일: `HANDOFF.md`, `CLAUDE.md`, `BUGS.md`, `SAVE_FORMAT.md`, `project/memory/MEMORY.md`, `.github/workflows/pages.yml`, `tests/run.js`, `server/`

새로 합류하면 `HANDOFF.md` → `CLAUDE.md` → `project/memory/MEMORY.md`(주제별 메모 색인) 순서로 읽으세요. 이 페이지는 그 요약입니다.

## 1. 기술과 구조

- **three.js r160 UMD**(`three.min.js`), **빌드 도구 없음**. 모든 모듈은 `<script>`로 붙는 순수 JS 파일입니다.
- 정적 사이트(저장소 루트)는 GitHub Pages, 멀티플레이 서버(`server/`)는 Cloudflare Worker + Durable Object.

### 폴더, 파일

| 경로 | 내용 |
| --- | --- |
| `index.html` | 본체: 지형, 건물, NPC, 셔틀, 부수기, 카메라, 조작. `window.__g`로 내부 노출, `HK(name,...)` 고리로 `window.RPG` 호출 |
| `rpg.js` `rpg-world.js` `rpg-story.js` `rpg-more.js` `rpg-deep.js` | RPG: 역할, 레벨, 특성, 사건 / 능력치, 장비, 상점, 보스 / 이야기, 칭호 / 새 역할, 칭호, 퀴즈 / 스킬, 전투, 동료, 제작, 던전, `RPGSave` |
| `rpg-life.js` | 생활: 조리사 일과, 인연, 학기 주간, 의뢰 게시판, 선물, 우정, 도감 (`window.RPGLife`) |
| `rpg-jobs.js` `rpg-ids.js` `rpg-goals.js` | 라이더, 지킴이, 오리 / 신분 시스템(`window.RPGJobs`) / 목표 수첩(`window.RPGGoals`) |
| `npc-mind.js` `npc-board.js` | 살아 있는 NPC(`window.Mind`), 관악당 글 |
| `tour.js` | 여행 수첩(`window.Tour`) |
| `explore.js` | 관악 탐험(`window.Explore`): 안개 지도, 전망, 시간의 조각, 해태 물길, 보물 쪽지 |
| `legends.js` `legends/*.json` | 전설 엔진(`window.Legends`)과 팩 |
| `snupi.js` | 138동 5층 이스터에그(스포일러는 파일 맨 위 주석) |
| `custom.js` | 캐릭터 꾸미기(`window.Custom`) |
| `assets.js` `gltf-loader.js` `models/` `textures.js` `tex/` `details.js` `fun.js` `boss-fx.js` `landmarks.js` `icons.js` `icons/` | 3D 모델, 텍스처, 소품, 상호작용, 공동 보스 연출(`window.GwanakBoss`), 랜드마크(`window.Landmarks`), SVG 아이콘(`window.Icons`) |
| `ui.js` `ui.css` `menus.js` `menus.css` `audio.js` `loading.js` | 지도, 설정(`window.__ui`), 게임 메뉴(`window.GameMenu`), 소리(`window.__audio`), 로딩 화면(`window.LoadingLines`) |
| `i18n.js` `i18n-en.js` | 언어 전환(`window.I18N`)과 생성된 영어 사전 |
| `net.js` `config.js` | 멀티플레이 클라이언트(`window.__net`), 서버 주소, 총장 해시 |
| `campus.json` `courses-v2.json` `photos/` | 캠퍼스 지도(OSM→미터 좌표, 고도), 실제 강의 시간표, 위키미디어 사진(라이선스 `photos/photos.json`) |
| `server/` | `world.js`(핵심, 환경 무관 순수 JS), `worker.js`(Cloudflare DO), `node.js`(로컬/VPS), `admin.js`(운영 페이지), `wrangler.toml` |
| `tests/` | Playwright 테스트와 서버 로직 테스트 |
| `tools/` | 데이터 빌드(build_campus.py, build_courses.py, fetch_osm.py, mapsearch.js), `tools/i18n/`, `tools/icons/` |
| `wiki/` | 이 위키(`index.html` 뷰어 + `pages/*.md` + `pages/index.json` 목차) |
| `docs/` | 스크린샷(사이트에는 안 올라감) |
| `project/` | 데이터 원본(`data/`), 옛 프로토타입(`prototype/`), 기획서(`docs/plan.md`), 작업 메모(`memory/`) |

### 스크립트 순서 (index.html)
`i18n.js` → `loading.js` → `three.min.js` → `audio.js` → `rpg.js` → `rpg-world.js` → `rpg-story.js` → `rpg-more.js` → `rpg-deep.js` → `rpg-life.js` → `rpg-jobs.js` → `rpg-ids.js` → `rpg-goals.js` → (`explore.js`) → `npc-board.js` → `npc-mind.js` → `tour.js` → `legends.js` → `snupi.js` → (본체) → `assets.js` → `custom.js` → `textures.js` → `ui.js` → `config.js` → `net.js` → `menus.js` → `landmarks.js` → `icons.js`. `details.js`, `fun.js`, `boss-fx.js`는 `assets.js`가 동적으로 붙입니다.

## 2. 모듈 연결 방식

| 고리 | 누가 만들고 누가 쓰나 | 규칙 |
| --- | --- | --- |
| `window.__g` | 본체가 `campus.json`을 받은 뒤 만듦. 플레이어 `P`, `npcs`, 건물 `B`/`NAMED`, `STOPS`, `buses`, `t`(게임 분), `cardOpen`, `act`, `toast`, `post`, `badge`, `walkTo`, `hAt`(지형 높이), `astar`, `setSpeed` 등 | 다른 모듈은 `__g`가 생길 때까지 기다렸다 붙습니다(폴링) |
| `HK(name,...)` → `window.RPG[name]` | 본체가 정해진 순간에 부름: `init`, `bcard`(건물 카드), `talk`, `talkOpen`, `interact`, `hint`, `minute`, `frame`, `classVerb`, `chatter`, `witness`, `todo` 등 | `window.RPG`는 `npc-mind.js`가 **Proxy로 합성**합니다. `tour.js`, `legends.js`는 같은 프록시를 한 겹 더 감쌉니다. `RPG.minute`를 직접 감싸면 무한 재귀가 나니 분 단위 일은 `frame` 체인에서 |
| `window.RPGX[k]` | `rpg.js`가 `X(k)`로 부르는 확장 고리. `rpg-world.js`가 만들고 `rpg-story` `rpg-more` `rpg-deep` `rpg-life` `rpg-jobs` `rpg-ids` `rpg-goals` `snupi` `fun`이 **체인으로 감싸** 덧붙임 | 자기 역할이 아니면 아무것도 하지 말 것. 내부 공유 객체는 `RPGX._`, `RPGX._deep`, `RPGX._story`, `RPGX._more` 등 |
| `window.RPG._` | `rpg.js` 내부: `R`(상태), `ROLES`, `PERKS`, `EVENTS`, `xp()`, `st()`, `pay()`, `startRole()`, `addRole()` 등 | 사건 카드는 `RPG._.EVENTS`에 push(전설은 `lg_` 접두어) |
| `window.RPGRoles.register(id,def)` | 바깥 파일에서 역할 등록(`def.hidden`이면 `?debug=1`, `?role=<id>`일 때만 보임) | 총장 같은 디버그 역할용 |
| `window.RPGSave.register(key,{collect,apply})` | 저장 파일 `ext[key]`에 모듈 상태를 붙임 | 형식을 바꾸면 `SAVE_FORMAT.md`와 `validate`를 함께 |
| `gwanak*` localStorage | 꾸미기, 여행, 전설, SNUPI, 직업 등 모듈별 저장 | 키가 `gwanak`으로 시작하면 멀티 서버 저장에 자동으로 실림 |
| `window.__net` | `net.js`. `on(ev,fn)`(players, chat, status, board, channels, notice, event), `players()`, `say()`, `emote()`, `channels()`, `block()`, `report()`, `presidentAuth()` | 없을 수도 있으니 항상 존재 확인. `event`: bossUp, bossDown, bossEnd, meetup, meetupEnd, join |
| DOM 이벤트 | `gwanak:weather`(비), `landmarks:ready`, `landmarks:focus` | 읽기만 |

**규칙**: `index.html`은 통째로 덮어쓰지 말고 고정된 문자열 기준으로 고칩니다. 새 기능은 **별도 파일 + 위 고리**로 붙입니다.

### 주소 옵션
`?role=<id>`(그 역할로 바로 시작, `skip`이면 카드 없이), `?jobs=all`, `?custom=all`, `?debug=1`, `?rpg=1`(자동화 브라우저에서도 무작위 카드), `?lang=en`, `&i18ndebug=1`, `?server=ws://…`, `?server=off`, `?tex=0`, `?lm=0`, `?bossglb=0`.

## 3. 테스트

```
# 브라우저 테스트(Playwright). 폴더를 http://game.local/ 로 직접 서빙
NODE_PATH=$(npm root -g) node tests/run.js tests/<이름>.js /tmp/out
# CPU 2개 환경에서는 한 번에 하나씩
flock /tmp/pw.lock node tests/run.js tests/<이름>.js /tmp/out
# 서버 로직(ws 없이)
node tests/servertest.mjs
```

- `NO_ASSETS=1`이면 `assets.js`를 빼고 돌립니다(빠름). `BOOT_TIMEOUT`(기본 240초), `TAP_TIMEOUT`(120초).
- 테스트는 기본으로 **운영 서버에 붙지 않습니다**(`tests/run.js`가 workers.dev 웹소켓을 막음, `NET=1`이면 허용). URL에 `&server=off`를 붙여도 됩니다.
- 소프트웨어 렌더링(swiftshader)에서는 첫 로딩에 1~2분 걸립니다. 브라우저 테스트 두 개를 동시에 돌리면 서로 느려져 타임아웃 납니다.
- 주요 테스트: `boot.js`(스모크), `playtest.js`, `mobiletest.js`, `rpgtest.js`, `deeptest.js`, `jobstest.js`, `goalstest.js`, `customtest.js`, `tourtest.js`, `legendtest.js`, `p05~p07test.js`, `mindtest.js`, `snupitest.js`, `nettest.js`(페이지 안 가짜 WebSocket이 진짜 `world.js`를 돌림), `enrolltest.js`, `landmarkshots.js`, `bossshots.js`(스크린샷).
- **정기 점검**: `node tests/sweep.js /tmp/sweep`이 정적 검사(문법, JSON, 연결 누락, 저장 키 중복, 충돌 표시)와 브라우저 테스트 전부를 하나씩 돌리고 `sweep-report.md`를 씁니다. `--quick`(핵심 6개), `--static`(정적만), `--only wild,explore`. 절차는 `BUGS.md` 「주기적 디버깅」.
- 사용자 방침: 지금은 **최소(스모크)**, 마지막 단계에 꼼꼼히. 문서 작업(이 위키 등)은 브라우저 테스트 없이 올려도 됩니다.
- 버그는 `BUGS.md`: 재현 테스트 먼저(원래 코드에서 FAIL, 고친 뒤 PASS), 한 버그 한 커밋, 커밋 제목에 `(BUG-번호)`.

## 4. 배포

- **게임**: `main`에 push하면 `.github/workflows/pages.yml`이 GitHub Pages로 배포합니다. 사이트에서 빠지는 것: `server .github project tests tools docs HANDOFF.md`. **`wiki/`는 빠지지 않으므로** https://yj-yu.github.io/gwanak-rpg/wiki/ 로 바로 읽힙니다.
- **서버**: Cloudflare가 `server/`를 `main` push 때 자동 배포합니다(대시보드 Import a repository, Root directory `server`, 프로젝트 `gwanak-world`, Durable Object 바인딩은 `wrangler.toml`). 시크릿 `ADMIN_KEY`, `PRESIDENT_KEY` → [운영자 매뉴얼](#/admin). push 뒤 `/health`, `/admin`으로 새 버전 확인.
- **로컬 실행**: `cd server && npm i && STATIC=.. node node.js` → `http://localhost:8787/index.html?server=ws://localhost:8787`
- 위키만 미리 보려면 저장소 루트에서 `python3 -m http.server` 뒤 `http://localhost:8000/wiki/` (파일을 직접 열면 fetch가 막힘).

## 5. 동시 push 규칙

여러 세션(스레드)이 같은 저장소 `main`에 동시에 push합니다.

1. 작업은 최신 main 위에서: 따로 작업 사본을 쓰면 `git worktree add <경로> origin/main`.
2. 커밋은 작게, 한국어 메시지로 무엇을 왜 바꿨는지.
3. push 전: `git fetch origin main && git rebase origin/main` → `git push origin HEAD:main`. 거절되면 다시 fetch, rebase. **force push, 히스토리 다시 쓰기, 브랜치 삭제 금지.**
4. 겹치기 쉬운 것(전설 팩 번호, 역할 id, 저장 키)은 **push 직전에 origin/main을 다시 확인**합니다. 실제로 전설 팩 번호가 두 번 겹쳐 p05→p07→p08로 바뀐 적이 있습니다.
5. 파일 소유를 나눕니다: 본체, 셔틀, 테스트, RPG(rpg*.js, SAVE_FORMAT.md), UI, 사운드, 3D 에셋, 여행, 전설, NPC, 멀티, 서버, 버그(BUGS.md), 위키(wiki/). 남의 파일은 고정 문자열 기준으로 최소한만 고칩니다.
6. push 뒤 배포 워크플로 결과를 확인합니다.

## 6. 콘텐츠, 데이터 규칙 (꼭 지킬 것)

- **공개 자료만.** 로그인해야 보이는 게시판(에브리타임, SNULife 로그인 영역)은 긁지 않습니다. 커뮤니티 글과 나무위키는 주제만 참고하고 문장은 새로 씁니다.
- **실존 인물 이름, 개인정보 금지**, NPC에 교수 실명 금지. 예외: 저장소 주인 본인이 허락한 SNUPI 연구실 교수 NPC(`snupi.js`). 실화 전설의 인물은 역사 인물만.
- 학번: 게임이 발급하거나 학생이 직접 넣을 수 있고, 직접 넣은 학번은 다른 사람에게 가려 보입니다.
- 구글, 네이버, 카카오 거리뷰/3D 화면은 텍스처로 쓰거나 본떠 모델링하지 않습니다(약관). 공식 API로 화면에 띄우는 것은 키가 있으면 가능.
- 텍스처, 사진은 재사용 허가된 것(위키미디어 등)만, 출처 기록(`photos/photos.json`, `tex/SOURCES.md`). 지도는 © OpenStreetMap contributors(ODbL) 표기.
- **비밀번호, 키 원문은 저장소에 쓰지 않습니다**(코드, 테스트, 메모, 위키). 해시만.
- 학교 이름은 실제 이름을 쓰고, "비공식 팬 프로젝트" 표기를 유지합니다.
- 실화는 출처를 한 줄로 남기고(`src`), 지어낸 것은 지어냈다고 표시합니다. 추모할 역사는 웃음 소재로 쓰지 않습니다. 실제 보안시설은 위치를 묘사하지 않습니다.
- Higgsfield(유료 생성)는 아끼는 방향: 코드, CC0, 웹 자료가 기본, 꼭 필요할 때만, 생성 전 비용 확인.
- **성능 예산**(CLAUDE.md): 휴대폰 30fps, 데스크톱 60fps 목표. 실사 품질을 지키며 구운 조명, PBR, 노멀맵, 임포스터 LOD 같은 트릭으로 가볍게. 텍스처 1024px 이하, 그리기 호출을 늘리지 않기, 멀티는 AOI 안으로만.

## 7. 콘텐츠 추가 요령

| 추가할 것 | 하는 곳 |
| --- | --- |
| 전설 팩 | `legends/pNN-이름.json`(형식은 `legends.js` 맨 위 주석) + `legends/index.json`의 `packs`에 파일 이름. 번호는 push 직전 확인(다음은 p12) |
| 새 신분 | `rpg-ids.js`의 `NEWROLES`, `CAT`, `JOB`(+RANKS/BASE/HEADS/SIG/LOOK/SCHED/GREET), 외형 `ASSETS.ROLE_LOOK`(사람 아님은 `ASSETS.NONHUMAN`), `net.js` ROLE_NAME, 기본 일정, `server/world.js`의 `ROLES`, `SID_HEAD` |
| 도전 과제 | `rpg-goals.js`의 `GOALS[role]`에 `C(id, 이름, 설명, 값 함수, [동,은,금], 단위, 하루치)` |
| 꾸미기 항목 | `assets.js` '꾸미기 전용 소품' 블록에 도형 → `custom.js` `OPTS`에 `[id, 이름]` → 필요하면 `UNLOCK`. id는 영문 소문자, 숫자 12자 이내 |
| 의뢰 템플릿 | `rpg-life.js`의 `TPL`에 `T(id, kind, 제목, 부탁, 보상)` |
| 여행 명소, 코스 | `tour.js`의 `LM`, `ROUTES`, `SEGS`, `SNAPS`(사실은 출처 확인) |
| 관악당 글 | `npc-board.js`의 `MIND_BOARD`(tags로 상황 지정) |
| 로딩 문구 | `loading.js` |
| 영어 번역 | `tools/i18n/en-tierN.tsv` → `node tools/i18n/build.js i18n-en.js` → [영어판](#/english) |
| 위키 페이지 | `wiki/pages/<id>.md` + `wiki/pages/index.json`에 한 줄. 페이지 맨 위에 마지막 갱신 날짜와 관련 파일, 본문은 '플레이 방법 / 시스템 규칙 / 기획 의도 / 남은 일' |

## 8. 위키 뷰어

`wiki/index.html`은 외부 라이브러리 없이 마크다운을 직접 그립니다: 제목, 목록(겹침), 표, 코드 블록, 인용, 링크, 이미지, `<details>` 접기, `<kbd>`. 해시 주소 `#/페이지` 또는 `#/페이지/제목id`. 검색은 모든 페이지를 한 번 불러와 본문에서 찾습니다. 테마는 시스템 설정을 따르고 🌓로 바꿉니다(localStorage `gwanak-wiki-theme`).

## 남은 일

- HANDOFF 8장 TODO 참고. 이 위키 시점에 진행 중이던 작업: 건물 그래픽(`buildings.js`), 퀘스트 길찾기(`quest-nav.js`), 이동 편의, 총장(`movement.js`, `president.js`), 셔틀 시간표(`shuttle.js`), 품질 단계(`render.js`, CLAUDE.md에 언급). 이 파일들이 main에 들어오면 이 페이지의 표에 추가하세요.
