# 첫 화면 내려받기 크기 (부하 줄이기, 2026-11-30)
사용자: "부하를 줄일 수 있게 최적화하자. 영어는 고른 사람만 하게 하고, 너무 비효율적으로 늘어나지 않게 관리해"

## 재기와 예산
- `node tools/loadsize.js`: index.html의 script, link, 안쪽 fetch와 BOOT_DATA로 한국어, 영어 첫 화면 목록(원본, gzip), 종류별 합, 큰 파일 20개, IDLE/LAZY 합을 보여 주고 예산을 검사한다(넘으면 exit 1). 몇 초, 브라우저 없음.
- 예산 `tools/loadbudget.json`: 한국어 첫 화면 JS+JSON gzip(측정값 +10%), 영어 사전 gzip(+25%). 한국어 목록에 i18n-en*.js가 끼어도 실패. 줄였을 때만 `--update-budget`으로 낮춘다. 기능을 넣다가 넘으면 예산을 올리지 말고 미룰 것을 찾는다.
- 실제 요청으로 재기: `NODE_PATH=/opt/node22/lib/node_modules flock -w 900 /tmp/pw.lock node tests/run.js tests/loadprobe.js /tmp/loadout` 뒤 `node tools/loadsize.js --probe /tmp/loadout/loadprobe.json [--at ready|boot]`. loadprobe는 한국어 부팅(영어 사전 요청 없음 확인) → 언어 버튼으로 English 전환(화면 한글 0자 확인) → ?lang=en 부팅.
- 2026-11-30 측정(실제 요청, 게임이 뜰 때까지): 한국어 229개 9.74MB/gzip 3.53MB → 191개 8.55MB/gzip 3.12MB. English 12.28MB/4.50MB → 11.08MB/4.09MB. 영어 사전 2.53MB/gzip 0.97MB는 English를 고른 사람만.

## 규칙
- 영어 사전(i18n-en.js 생성물, i18n-en-2.js 손 번역)은 i18n.js가 lang=en일 때만 document.write로 읽는다. index.html에 script 태그로 넣지 않는다. sw.js shellList도 i18n-en*을 뺀다. 사전 주소에는 i18n.js 자신의 ?v=를 붙인다(cache 경로).
- 한국어→English 전환: I18N.set("en")이 사전 두 개를 먼저 fetch(버튼에 "Loading English…")한 뒤 새로고침. 언어는 사용자가 고른 것만(브라우저 언어로 자동 전환 안 함).
- 부팅 때 안 쓰는 데이터는 requestIdleCallback이나 쓸 때 fetch: legends 팩(init 1.2초 뒤 쉬는 틈, 도감 열면 바로, Legends.load()), brag-read.json, academia.json(열 때 없으면 받기), jobquests.json, special-npcs.json, campus-life.json(Legends.loaded를 기다림). lectures.json, field-*.json, models/hf는 쓸 때만.
- 첫 화면에 필요 없는 놀이 모듈은 `idle-mods.js`의 data-idle 목록(지금 ensemble, busker, roe-jump, sitcom)으로 게임이 뜬 뒤 읽는다. 넣는 조건: PlayKit.ready나 boot() 되풀이로 __g를 기다림, 다른 모듈이 T(()=>X.f())처럼 없을 때를 견딤, RPG.init 고리에 안 기댐, 저장은 RPGSave.register나 자기 localStorage. sw.js가 data-idle 목록도 ?v= 붙여 미리 받는다(오프라인).
- 새 큰 데이터 파일을 부팅 때 fetch하면 loadsize.js의 BOOT_DATA에 적고, 미룬 것은 IDLE/LAZY에 적는다(없는 파일이면 loadsize가 404로 실패).
- GitHub Pages는 js, json, css를 gzip으로 보낸다. 큰 base64를 JS에 넣지 않는다(gzip이 잘 안 줄어듦). 테스트 스크린샷, 개발 문서는 pages.yml에서 지운다(tests, tools, docs, project, BUGS.md, CLAUDE.md, SAVE_FORMAT.md 등).
- 남은 큰 것: three.min.js 654K, campus.json 581K, courses-v2.json 369K(부팅 때 씀), 차 모델 kenney/cars/*.json 7개 약 0.9MB(텍스처 포함 glTF), 텍스처 jpg 약 0.7MB.
- 강좌 목록은 열별로 눌러 담은 `courses-v2.json`(gzip 84KB, 옛 모양은 125KB)을 읽는다. 만들기 `tools/pack_courses.py`, 푸는 쪽 index.html `courseRows`, 시험 `tests/courses-pack.cjs`. 옛 `courses.json` 은 저장된 옛 index.html 이 찾을 수 있어 남겨 두었다(2027-01 이후 지워도 된다).
