# 끊김 없애기(2026-12-26~)

사용자 지시(2026-12-26): "작업들 끝난 후에 모든 폰 컴퓨터에 끊김이 전혀 없도록 아주 최적화를 끝내주게 해라."

## 2026-12-27 로딩이 늦을 때의 도로

- `node tests/road-start.cjs`는 게임 준비가 81초 늦은 경우를 포함한다. `node tests/road-furniture-ready.cjs`는 도로가 늦어도 정문과 소품을 한 번만 만들고 도로 생략과 실패 때에는 대체 경로를 쓰는지 본다.
- 낮음에서 실제 도로와 RealDetails를 별도 조립해 준비 신호만 64초 늦췄다. 주변 소품을 비운 조건에서 차도 위 가구 26개, 포장과 10cm 넘게 어긋난 가구 61개가 모두 사라졌다. 정상 조건과 마찬가지로 87개가 동일한 좌표와 방향으로 남았다. 게임 전체에서 발생한 횟수와 구별한다.
- `node --expose-gc tests/placement-lifetime.cjs`와 `node tests/placement-pair-conflict.cjs`에서 사용 중인 항목, 예비 칸과 교체된 묶음을 확인한다. 각 16,384칸 중 6칸을 쓰는 묶음 20개로 검사한 임시 행렬 복제량은 20MiB에서 7.5KiB로 줄었다.

## 2026-12-27 정문과 자운암

- `node tests/roadside-clearance.cjs`로 차도와 보도 경계의 소품을 확인한다. 낮음의 포장 삼각형과 11개 구역 받침 983개를 대조해 높이 오차가 8cm를 넘던 76개를 고쳤다. 과속방지턱과 배수구의 높이를 일괄 변경하지 않는다.
- `node tests/gate-court.cjs`로 정문 도로 글자와 벽면이 서로 덮이지 않는지 확인한다. 휴대폰 보호 설정에서 정문 캔버스 한 장의 RGBA 크기는 16MiB에서 1MiB로 줄었다. PC에서는 2048을 유지한다.
- `node tests/jaunam-rocks.cjs`로 바위의 위치, 도형 재사용과 나무를 옮긴 뒤 다시 정리하는 과정을 확인한다. 합성 수목 65,536개 중 변경 없는 정적 수목 60,416개는 두 번째 검사부터 다시 읽지 않았다. 잎과 바위의 위치, 법선, 색, UV도 별도 대조했다.

## 2026-12-27 길가 배치와 산책로

- `node tests/landmark-ground.cjs`로 도로 준비가 늦을 때도 받침을 최종 표면에 맞추는지 확인한다. 주변의 다른 시설로 일부 정류장을 생략하기 전의 25곳을 지형과 대조했다. 낮음에서 높이 차이가 10cm를 넘는 곳은 위쪽 8곳과 아래쪽 14곳에서 모두 0곳이 됐다. 낮음과 높음 모두 차이가 1.5cm 이내였다.
- `node tests/roadside-clearance.cjs`는 여덟 구역 46개 부품의 바닥 폭을 따라 12.5cm 이하 간격으로 차도와 겹치는지 확인한다. 횡단보도 입구, 도로 표시, 건물과 현수막 간격도 본다. 차도 삼각형에는 보도 아래로 가려진 부분도 포함된다.
- `node tests/gardensim.js`로 인덱스와 식물 속성을 확인한다. 낮음 설정의 산책로와 정자 등 정적 도형은 인덱스를 포함해 10,379,232바이트에서 6,463,672바이트로 줄었다. 삼각형 순서대로 펼친 위치, 법선, 색, UV는 같았다. 브라우저 전체 메모리와 구별한다.
- `node tests/summit-parts.cjs`, `node tests/shore-distance.cjs`, `node tests/pad-distance.cjs`, `node tests/terrain-grid.cjs`로 정상 건물 조립과 연못, 운동장 경계와 격자를 확인한다. 낮음과 높음에서 각각 15개 수변과 운동장 지면의 최종 배열을 변경 전과 비교했다.

## 2026-12-27 도로 경사와 정류장

- `node tests/road-buffer-budget.cjs`는 긴 도로와 보도 경사 계산의 작업 단위와 경계를 검사한다. 같은 지도에서 변경 전후 낮음 151개 메시의 속성 755개, 높음 152개 메시의 속성 852개가 바이트 단위로 일치했다. 낮음 설정에서 단면을 연속으로 만드는 최대 구간은 403에서 24로, 도로 가장자리 연속 보정은 27,069에서 512로 줄었다. 시간이나 초당 화면 수를 뜻하지 않는다.
- `node tests/road-recovery.cjs`는 복구 중 임시 높이 0이 차도에 들어가지 않는지 검사한다. `node tests/mobile-memory-tier.cjs`와 `node tests/geometry-unavailable.cjs`는 쓸 수 있는 백업이나 압축기가 없을 때도 로딩을 마칠 수 있는지 검사한다.
- 정류장과 둘레길 표지, 동 번호석은 `flock /tmp/pw.lock node tests/run.js tests/mobile-signs.cjs`로 확인한다. 캠퍼스 데이터에서 정류장 25개를 모두 놓을 수 있게 빈 주변을 만든 조건이다. 두 방향의 노선은 지도에 들어 있는 값을 비교한다. 실시간 운행 정보가 아니다. 캔버스 원본의 RGBA 합계는 기본 휴대폰에서 10MiB에서 2MiB로 줄었다. 그래픽 장치나 브라우저 전체 사용량과 구별한다.

## 2026-12-27 휴대폰 지도와 건물

- 미니맵은 원본 지면과 같은 해상도일 때만 직접 읽는다. 모바일 기준 741 × 1024 사본 3,035,136바이트가 사라진다. `tests/mobile-minimap.cjs`는 지도 표식과 이동, 숨김, 지면 갱신을 검사한다. 이때 계속 읽는 타일과 원본은 백업 도중에도 비우면 안 된다.
- `node tests/facade-pages.cjs`는 두 가지 인덱스 폭과 개별 색 보정, 재사용한 배열의 독립성을 검사한다. 917동 주차장 지형을 초기화한 비교에서 남부 건물 94곳의 배열 564개, 25,426,128바이트가 전과 일치했다. 재사용 목록은 구역을 조립하는 동안만 보관하고 외벽이 완성되면 원본 페이지를 다시 읽지 않는다.
- `node tests/batch-upload.cjs`는 버퍼를 보내기 전 범위 확인도 중간에 멈출 수 있는지 검사한다. 같은 캔버스를 다른 방식으로 쓰는 재질의 압축 갱신은 `tests/texture-variant.js`에서 양쪽의 실제 픽셀을 대조한다.

## 2026-12-27 도로와 겨루기

- `node tests/road-buffer-budget.cjs`는 실제 캠퍼스의 포장과 길 표본을 만든다. 차도와 보도를 구역별 정점으로 옮기는 동안 원본을 순서대로 비우고 통계는 먼저 보관한다. 진입로의 회전과 3m 전환 폭을 모두 포함해야 한다. 저사양용 입력에서 진입로 거리 비교 7,418,400회가 22,600회로 줄었고 전수 계산과 높이가 같았다. 지형과 도로의 정점, 색, UV, 인덱스 등 21,600,242바이트를 변경 전과 대조했다. 기기에서의 속도와 메모리는 별도로 측정해야 한다.
- `node tests/geometry-codec.cjs`는 큰 모양을 다시 펼칠 때 출력 64KiB와 이전 기록 32KiB를 별개로 재사용하는지 검사한다. 지원되지 않는 환경의 대기열은 `tests/geometry-unavailable.cjs`에서 확인한다.
- `tests/boss-label-lifetime.cjs`와 `tests/wild-fx-lifetime.cjs`는 보스가 사라져도 남는 숫자판, 다른 글씨판도 함께 쓰는 도형을 검사한다. 그룹만 떼면 자식의 부모가 그대로라 이름표 등록을 직접 해제한다.

## 2026-12-27 건물과 거리

- 메모리를 공개하지 않는 휴대폰도 경량 모드에서는 512KiB씩 복사한다. `tests/mobile-memory-tier.cjs`에서 일반 기기와 경량 모드 해제를 함께 확인한다.
- `tests/scene-budget.cjs`는 장면을 훑는 시간까지 작업량에 포함하는지 검사한다. 여러 건물이 정점을 공유하는 경우 `node --expose-gc tests/geometry-retirement.cjs`로 먼저 사라진 물체가 회수되는지 본다. 저장 공간을 못 쓸 때 그림 관리 목록은 `tests/canvas-storage.cjs`로 검사한다.
- 바닥 색과 높이는 같은 그림의 위아래에 있다. 낮은 설정은 위쪽만 읽는다. `tests/ground-strips.cjs`는 색과 법선, 경계, 입력 누락을 확인한다. 광장은 첫 계절 그림만 만든다. `tests/landmark-paving.cjs`에서 네 계절을 확인한다.

- 모바일 이름표는 보이는 거리에서 만들고 240m 밖에서 그림만 놓는다. 표지판과 다른 모듈이 갈아 끼운 재질은 그대로 둔다. `tests/building-labels.cjs`는 건물 210곳에서 거리, 크기, 사진 모드와 복귀를 확인한다.
- 묶음은 전송 도중 바뀐 물체만 뺀다. 변환 그림을 쓴 뒤에는 남은 물체의 행 번호를 바꾸면 안 된다. `tests/batch-replacement.js`와 `tests/batch-material.cjs`로 확인한다.
- `node --expose-gc tests/retired-memory.cjs`에서 압축된 정점과 그림의 수거를 확인한다. 정점 복구는 저장소에서 읽는 항목만 센다. `tests/geometry-codec.cjs`는 저장소 없이 압축된 정점의 원본 바이트와 64KiB 임시 공간 재사용을 검사한다.
- `tests/run.js`로 실제 기기의 그림 압축 경로를 재려면 앞에 `DIET=1`을 붙인다. 조작 중에는 큰 그림 읽기를 미룬다. `tests/picture-pressure.cjs`는 짧은 정지 중에도 백업을 한 번에 한 장만 시작하는지 검사한다.

- 외벽을 붙이거나 뗄 때는 장면 소속, 평면 창 범위, 변환 행렬을 함께 본다. `tests/batch-facade.js`, `tests/batch-motion.js`, `tests/batch-replacement.js`는 `node tests/run.js`로 각각 실행한다. 공유 정점은 모든 사용처가 묶인 뒤에만 놓는다. `node tests/batch-shared.cjs`로 다시 확인한다.
- 건물 밑 그늘은 도로 높이 확정 후 짧게 나눠 계산한다. 같은 인덱스 버퍼에서 가까운 범위만 바꾼다. 폐쇄한 건물 수가 같아도 어느 동이 바뀌었는지 비교한다. 관악산 원경은 512개씩 정렬해 원래 순서대로 합친다. `node tests/horizon-slices.cjs`는 실제 좌표를 바꾸지 않고 작업을 나누는지 검사한다.
- 버퍼와 간판 그림은 현재 장치와 현재 자료가 맞아야 되살린다. `node --expose-gc tests/geometry-scan.cjs`, `node --expose-gc tests/texture-recovery.cjs`, `node tests/run.js tests/texture-context.js` 순으로 확인한다. 장치 복구 검사는 별도로 `tests/ctxlosstest.cjs`를 쓴다.
- 명소 도착 사진은 240×150 사본 하나를 별도 작업자로 보낸다. 브라우저가 지원하지 않거나 응답이 끊기면 같은 장면을 기존 방식으로 저장한다. `node tests/tour-photograph.cjs`에서 다른 방문을 덮지 않는지도 확인한다.

## 재는 도구
- `node tests/stutter.cjs out.json phone|phonelow|laptop|desktop walk|drive|warp 40`: 정해진 길을 달리며 프레임마다 자바스크립트 시간, 콜백별 시간, 새로 컴파일한 셰이더, 올린 텍스처와 버퍼 바이트를 적는다. CPU 를 네 배(phone) 느리게 해서 흉내 낸다. 소프트웨어 그림칩이라 실제 FPS 는 아니다
- `Kit.stats()`, `StaticBatch.stats()`, `Render.stats()`

## 엔진
- `scene-rest.js`: 자리가 그대로인 물체의 행렬을 다시 만들지 않는다. 숨은 가지는 16프레임에 한 번. 결과는 원래와 같다(시험 있음). `?rest=0`
- `static-batch.js`: 재질이 같은 고정 메시를 재질마다 호출 하나로. 원래 메시는 씬에 남아 광선 검사와 켜고 끄기를 맡고, 주 카메라에서만 숨는다(layers.test 를 바꿈). 움직이거나 바뀌면 그 물체만 풀린다. `?batch=0`, 다중 그리기 없이 `?batchmd=0`
  - 묶이지 않는 것: 인스턴스, 뼈대, 반투명(바닥 그림은 예외), 그리기 직전 고리가 서로 다른 것, 전용 그림자 재질. 새 모듈은 재질 하나를 나눠 쓰고 반투명과 고리를 피하면 저절로 묶인다
  - 정점 속성 구성이 다르면 다른 묶음이 된다. 쓰지 않는 uv, color 는 붙이지 않는다
- `kit.js`: 되풀이하는 부품(gwanak-kit.md)

## 메모리(2026-12-26, 사용자: "메모리를 1/10이 되도록, 퀄리티는 유지", "100메가 이하로도 줄일 수 있어")
- 재기: `node tests/memory.cjs out.json phone|desktop 8` (다 불러온 뒤와 여덟 곳을 돈 뒤. 그림칩, 힙, 배열, 캔버스를 만든 곳별로). `V=1` 진행, `SHOT=폴더` 찍기, `SNAP=파일` 힙 스냅숏, `VP=960x540` 창 크기. 주소에 `dietlog=1` 이면 비운 배열을 다시 읽는 곳을 적는다
- `mem-diet.js`는 Three 다음에 시작한다. `?diet=0`으로 끄고 `?diet=tex,canvas,geo,scrap`에서 항목을 골라 켠다. 기본은 넷 모두이며, `tex-pack.js`는 압축 시험을 통과한 기기에서만 적용한다. `MemDiet.stats()`와 `tests/memdiettest.js`로 확인한다.
- `static-batch.js`는 재질별로 정점을 모으고 변환 행렬을 그림에 담는다. 일부가 바뀌면 원본으로 돌아간다. 원본의 배열을 맡은 묶음은 `unadopt`로 인계를 취소하거나 자료를 되살린 뒤 지운다. `?batch=0`과 비교한다. `StaticBatch.stats()`는 진단 전용이고, 작업이 남았는지 확인할 때는 `pending`을 쓴다.
- 빌더가 정점을 모으던 일반 배열이 힙의 2/3였다. 새 빌더는 `Float32BufferAttribute`, `FacadeOpening.geometry`, `BuildingGeometry.flatParts` 를 거치면 저절로 비워진다. 직접 옮겨 담으면 `window.MemDiet?.scrap(A)` 를 부른다. 다 지은 뒤에도 읽을 배열은 `MemDiet.keep(배열)`
- 압축하면 안 되는 그림(자료로 읽는 것)은 `texture.userData.pack=false`. 압축 오차는 `node tests/texpacktest.js` (PSNR 40~54dB)
- `geometry.attributes.x.array` 를 읽으면 그림칩에서 되살리느라 잠깐 기다린다. 종류와 길이만 볼 때는 `MemDiet.peek(attr)`

## 튕김과 되살리기 (2026-12-27)
- black-box.js 가 3초마다 상태를 기기에 적고, 다음에 열릴 때 까닭(mem, gpu, load, freeze, bg, code, user)을 가린다. 창은 설정 > 화면 > 「튕김 기록, 디버그 창」, `?debug=1`. 30분 안에 거듭 튕기면 가볍게 연다. 점검 tests/blackboxtest.cjs.
- 원본은 IndexedDB(`gwanak-geo`)에 쓰기가 끝난 뒤에만 놓는다. 저장소를 못 쓰면 그림은 유지하고 저사양 기기의 정점은 무손실로 압축한다. 그래픽 문맥이 돌아오면 백업을 채운 다음 Three에 알린다. 실제 자료가 없으면 재시도나 다시 열기를 직접 선택한다. 자동으로 페이지를 열지 않는다. `GEO=25 node tests/ctxlosstest.cjs "dietlog=1&lean=1"`로 합도 비교한다.
- 기기 저장소를 다시 열 때 기존의 자료를 지우지 않는다. 닫힌 문서가 `pagehide`에 남긴 키와 하루 넘은 임시 그래픽만 새 접속 때 범위로 지운다. 저장 슬롯과 주소가 다르다.
- 잰 값(소프트웨어 그림칩, 데스크톱 높음): 정점 약 145~157MB, 임시 배열 약 177MB 를 놓는다. 실제 기기에서는 재지 못했다.

### 2026-12-27 아침: 모든 기기에서 줄이기 (사용자: "담장 등 두면서", "아이폰 뿐 아니라 모든데서", "실내도 별도 로딩", "koreaworld 보고 배워")
- koreaworld-rpg 에서 가져온 생각: 휴대폰용 판을 따로 깎지 않는다, 정점은 압축해 그림칩에만 두고 원본 배열은 쥐지 않는다, 휴대폰은 그래픽 400MB 와 힙 220MB 가 꺼지는 선이다. 구역별 내려놓기(evict)는 아직 못 했다. 다음 할 일.
- `window.__lean`: 휴대폰과 태블릿 모두, 메모리 4GB 이하, 거듭 튕긴 기기. 그림 긴 변 512, 품질 low, 뒤늦은 모듈을 1.6초에 하나씩. 담장, 난간, 길가 부품은 켠다. `window.__bare`(두 번 넘게 튕긴 기기, `?lean=2`)에서만 부품을 뺀다.
- iOS나 메모리가 4GB 이하인 가벼운 기기(TIGHT)는 한 번에 최대 512KiB씩 백업한다. 분할 복사, 쓰기 중단, 새 탭과 복구를 `node --expose-gc tests/mobile-backup.cjs`, `node tests/backup-tabs.cjs`, `node tests/run.js tests/mobile-context.js`로 검사한다.
- static-batch: 자리 16비트(물체 상자 기준, 오차 약 1mm), 색 10비트, 물체 번호를 자리의 네 번째 칸에. 6만 5천 점 아래로 가까운 것끼리 나눠 인덱스 16비트.
- three r160 은 `capabilities.maxTextureSize` 를 만들 때 한 번만 읽는다. 나중에 고치면 듣지 않아 `getParameter` 에서 막는다.
- rooms.js: 나온 지 6초 뒤 실내 WebGL 문맥을 돌려준다(`retire`). 다시 들어가면 새로 만든다.
- 휴대폰 크기 흉내(크롬, 소프트웨어 그리기)에서 다 놓은 뒤: 텍스처 89, 버퍼 110~165, 캔버스 34. 실제 아이폰 확인은 아직.
- 접기(fold, mem-diet.js): 아직 그린 적 없는 배열은 바이트를 자리별로 모아 deflate 로 접어 두고(약 1/3), three 나 묶기가 읽는 순간 pako 로 푼다. 휴대폰에서는 불러오는 동안에도 돈다(rough). 이때는 그림칩에 올라간 배열은 건드리지 않는다(묶기가 곧 다시 읽어 GPU 를 기다리게 됨).
- 재 보니 다 놓은 뒤 450m 밖 묶음이 그림칩에서 쥔 것은 약 40MB 다. 먼 구역 통째로 내려놓기는 간단한 모양을 대신 세워야 해서 남는 것이 20MB 안팎이라 뒤로 미뤘다. 더 큰 몫은 스크립트 힙(약 135MB), 텍스처(약 90MB), 구역 건물을 한꺼번에 짓는 불러오기 끝의 고비다.
- 다음에 볼 것: 먼 동을 가까워질 때 짓기(zone-south, zone-natsci, zone-humsoc 는 동마다 b.mesh 를 바꾸므로 가능. 단 kit-roof, plinth-fix 가 b.top 을 먼저 읽는 순서를 고쳐야 함).

### 2026-12-27 낮: 아이폰(크롬 앱) 기록 "메모리 부족으로 보임", 들어간 지 80초, 센 양 318MB
- 기록기가 세는 것은 그래픽과 캔버스뿐이다. 아이폰은 자바스크립트 양을 알려 주지 않아 실제는 훨씬 크다. `node tests/memtime.cjs <출력> 60` 이 아이폰 조건으로 열어 프로세스 전체를 3초마다 적는다(`SNAP=` 힙 떠 두기, `OWN=1` 배열 임자, `PROG=1` 셰이더, `CHURN=1` 만들고 버린 배열, `SHOT=` 화면). 수거 뒤 값을 견줄 것. 최고값은 수거 시점에 따라 100MB 넘게 흔들린다
- 접기(fold)는 작업자(Worker)가 한다. 풀기 함수는 `opener` 로 따로 만든다. 같은 함수 안에서 만들면 원본 배열을 물고 있어 하나도 안 놓인다. 기다리는 줄에는 WeakRef 만
- 들어가기 직전 `renderer.compile(장면 전체)` 가 셰이더 130개를 한꺼번에 만들었다. 가벼운 기기는 보이는 것만 만들고 나머지는 draw-gate.js 가 보일 때 만든다
- 수거 뒤: 페이지 약 700 → 596MB, 그래픽 프로세스 약 718 → 527MB, 살아 있는 배열 248 → 117MB. 실제 아이폰 확인은 아직

### 돌아다니면 쌓이던 것 (2026-12-27 오후)
- 캠퍼스를 옮겨 다니면 그림칩 모양이 101 → 200MB 로 쌓였다. 까닭 셋: 지나온 곳을 안 내림, 여럿이 나눠 쓰는 모양은 모두 묶여도 안 지움, 놓아 준 배열이 되읽으려고 버퍼를 붙잡음
- mem-diet.js `unload`(20초 안 보였고 200m 밖이면 내림, 가벼운 기기만), `ease`(붙잡힌 버퍼를 접은 것으로 바꾸고 지움), static-batch.js `sweepShared`. 지금은 약 175MB 에서 평평해진다. `?dietlog=1` 이면 접은 것을 펴 원본과 견준다(stats().proof 의 둘째가 0 이어야 함)
- 튕김 기록기에 모양 배열(arr)과 셰이더 수(np)도 적는다
- 소프트웨어 그림칩은 압축 그림(BC7) 읽기가 6배 느리다. 화면을 다 그리는 시험은 `diet=geo,scrap,canvas` 로 돌린다. 실제 기기에는 없는 비용이다

### 누수 찾기 (2026-12-27 저녁)
- `node tests/leaktest.cjs tour|rooms|menu|ride|stay [바퀴]`: 같은 일을 되풀이하고 바퀴마다 수거한 뒤 무엇이 늘어나는지 적는다. `SNAP=폴더` 힙 두 장, `GLERR=1` WebGL 오류를 낸 호출, `IDLE=ms` 뒤늦은 모듈을 기다리는 시간. 모듈이 다 읽히기 전에는 늘어나는 것이 정상이다
- 렌더러를 버릴 때는 `dispose()` 만으로 모자란다. three 는 그린 모양, 재질, 그림마다 'dispose' 를 듣고 있어 오래 사는 자료가 버린 렌더러를 붙든다(rooms.js `overhear`)
- 묶음(static-batch.js)은 `clean()` 이 4초마다 멈춰 섰을 때 치운다. `StaticBatch.left()` 의 sbOut 이 0, sbLive 가 100 에 가까워야 정상

## 달릴 때 멈칫하던 것 (2026-12-27, 사용자: "bikenyc 처럼 끊김없이")
- `draw-gate.js`: 처음 보이는 물체의 그림, 정점, 셰이더를 프레임마다 나눠 올리고 준비되면 보인다. 카메라 25m 안과 주인공은 바로, 기다림은 0.7초까지. render.js 의 `gated()` 가 주 화면에서만 켠다. `DrawGate.still()` 은 멈춰 섰을 때만 참이라 급하지 않은 무거운 일(메모리 정리, 땅 그림 다시 올리기)이 이것을 보고 미룬다. `?gate=0`, 점검 tests/drawgatetest.cjs
- 셰이더가 그리는 순간 새로 만들어지면 멈춘다. 문지기가 재질 판, 환경맵, 물체 종류까지 맞춰 미리 만들고(`known`), 이미 보이는 재질에 `needsUpdate` 가 오면 새 셰이더가 다 될 때까지 옛 것으로 그린다(`swap`). 사람(Toon) 셰이더는 사람이 사라져도 남긴다. 그림자 셰이더를 미리 만들 때는 `scene.fog=null` 이어야 실제 그림자와 같은 것이 된다
- 이미 올라간 그림의 `anisotropy` 같은 값만 바꿀 때 `needsUpdate` 를 쓰지 말 것. 그림 전체를 다시 올린다(gfx-modern.js 가 4초마다 수십 MB 를 올렸다). `gl.texParameterf` 로 바꾼다
- 프레임마다 바뀌는 작은 표(kit.js, trees.js)는 three 를 거치지 않고 `putTable` 로 쓰는 줄만 올린다. 가벼운 기기는 그림 크기를 512로 묶어 두어 three 를 거치면 올릴 때마다 경고문을 찍는다
- `geometry.dispose()` 는 속성을 나눠 쓰는 다른 모양의 버퍼도 지운다. 산 지면이 5.7MB 를 되풀이해 올렸다(static-batch.js 의 owners)
- `node tests/stutter.cjs` 가 이제 올린 것의 출처, 물체, 긴 일 속 함수를 적는다. 줄이지 않은 three 로 이름을 보려면 `THREE=/경로/three.js`, 주소 옵션은 `Q=gate=0`

## 로딩 화면 안에서 정리 끝내기 (2026-12-27 낮)
- index.html `settle()`: 둘레를 다 지은 뒤 `__settling` 을 켜고 `StaticBatch.finish()`(세 번 살펴 모두 묶음)와 `MemDiet.left()`(남은 일)가 끝나길 기다렸다가 들여보낸다. 휴대폰 최대 15초, 컴퓨터 7초, '바로 들어가기'로 건너뜀. 로딩 중에는 멈칫해도 안 보이므로 정리 예산을 크게 쓴다(mem-diet.js `fast`).
- 접기(fold)는 Worker 하나가 하고, 일이 끝날 때마다 끈다(작업자 쪽 쓰레기가 남지 않게). 주 스레드는 베껴 넘기기만 한다.
- tex-pack.js: 울타리를 기다리는 동안 다음 그림을 진행한다(전에는 한 장에 두 프레임씩 줄을 섰다). 압축 시험이 끝나기 전에 본 그림을 '끝남'으로 치던 버그로 35장이 압축되지 않았다.
- 휴대폰 흉내로 쓰레기 수집 뒤 잰 값(힙, 배열, 그림, 정점, 캔버스 합): 들어간 직후 약 600 → 약 490MB. 실제 아이폰 값은 아직 없다.
- `pend` 에는 백업 대기({how})와 접는 중(1) 두 가지가 들어간다.
