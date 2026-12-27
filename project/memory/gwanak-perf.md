# 끊김 없애기(2026-12-26~)

사용자 지시(2026-12-26): "작업들 끝난 후에 모든 폰 컴퓨터에 끊김이 전혀 없도록 아주 최적화를 끝내주게 해라."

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
- `mem-diet.js`(첫 화면에서 three 바로 뒤)와 `tex-pack.js`(나중에 받음)가 한다. 파일 머리 설명 참고
- 빌더가 정점을 모으던 일반 배열이 힙의 2/3였다. 새 빌더는 `Float32BufferAttribute`, `FacadeOpening.geometry`, `BuildingGeometry.flatParts` 를 거치면 저절로 비워진다. 직접 옮겨 담으면 `window.MemDiet?.scrap(A)` 를 부른다. 다 지은 뒤에도 읽을 배열은 `MemDiet.keep(배열)`
- 압축하면 안 되는 그림(자료로 읽는 것)은 `texture.userData.pack=false`. 압축 오차는 `node tests/texpacktest.js` (PSNR 40~54dB)
- `geometry.attributes.x.array` 를 읽으면 그림칩에서 되살리느라 잠깐 기다린다. 종류와 길이만 볼 때는 `MemDiet.peek(attr)`

## 튕김과 되살리기 (2026-12-27)
- black-box.js 가 3초마다 상태를 기기에 적고, 다음에 열릴 때 까닭(mem, gpu, load, freeze, bg, code, user)을 가린다. 창은 설정 > 화면 > 「튕김 기록, 디버그 창」, `?debug=1`. 30분 안에 거듭 튕기면 가볍게 연다. 점검 tests/blackboxtest.cjs.
- mem-diet.js 는 IndexedDB(gwanak-geo)에 다 적힌 원본만 놓는다. 기본은 geo, scrap. 가벼운 캠퍼스(window.__lean)는 canvas 도. 그래픽이 끊기면 webglcontextrestored 를 붙잡아 백업을 모두 채운 뒤 다시 알리므로 새로 읽지 않는다. 저장소를 못 쓰는 가벼운 기기만 perf.js 가 다시 연다(MemDiet.restores). 점검 `GEO=25 node tests/ctxlosstest.cjs "dietlog=1&lean=1"`(합까지 견줌).
- 그림칩 압축(tex-pack.js, ?diet=tex)은 실제 휴대폰에서 확인하기 전이라 꺼 두었다. 3차(tex-stream)는 로컬 가지 diet3 에만 있고 main 에 없다.
- 잰 값(소프트웨어 그림칩, 데스크톱 높음): 정점 약 145~157MB, 임시 배열 약 177MB 를 놓는다. 실제 기기에서는 재지 못했다.

### 2026-12-27 아침: 모든 기기에서 줄이기 (사용자: "담장 등 두면서", "아이폰 뿐 아니라 모든데서", "실내도 별도 로딩", "koreaworld 보고 배워")
- koreaworld-rpg 에서 가져온 생각: 휴대폰용 판을 따로 깎지 않는다, 정점은 압축해 그림칩에만 두고 원본 배열은 쥐지 않는다, 휴대폰은 그래픽 400MB 와 힙 220MB 가 꺼지는 선이다. 구역별 내려놓기(evict)는 아직 못 했다. 다음 할 일.
- `window.__lean`: 휴대폰과 태블릿 모두, 메모리 4GB 이하, 거듭 튕긴 기기. 그림 긴 변 512, 품질 low, 뒤늦은 모듈을 1.6초에 하나씩. 담장, 난간, 길가 부품은 켠다. `window.__bare`(두 번 넘게 튕긴 기기, `?lean=2`)에서만 부품을 뺀다.
- mem-diet: tex, canvas, geo, scrap 네 가지가 모든 기기 기본. 뒤늦은 모듈을 기다리지 않고 들어가자마자 시작한다. iOS 와 4GB 이하(TIGHT)는 저장소 백업을 하지 않는다(적는 동안 한 벌이 더 생긴다).
- static-batch: 자리 16비트(물체 상자 기준, 오차 약 1mm), 색 10비트, 물체 번호를 자리의 네 번째 칸에. 6만 5천 점 아래로 가까운 것끼리 나눠 인덱스 16비트.
- three r160 은 `capabilities.maxTextureSize` 를 만들 때 한 번만 읽는다. 나중에 고치면 듣지 않아 `getParameter` 에서 막는다.
- rooms.js: 나온 지 6초 뒤 실내 WebGL 문맥을 돌려준다(`retire`). 다시 들어가면 새로 만든다.
- 휴대폰 크기 흉내(크롬, 소프트웨어 그리기)에서 다 놓은 뒤: 텍스처 89, 버퍼 110~165, 캔버스 34. 실제 아이폰 확인은 아직.
- 접기(fold, mem-diet.js): 아직 그린 적 없는 배열은 바이트를 자리별로 모아 deflate 로 접어 두고(약 1/3), three 나 묶기가 읽는 순간 pako 로 푼다. 휴대폰에서는 불러오는 동안에도 돈다(rough). 이때는 그림칩에 올라간 배열은 건드리지 않는다(묶기가 곧 다시 읽어 GPU 를 기다리게 됨).
- 재 보니 다 놓은 뒤 450m 밖 묶음이 그림칩에서 쥔 것은 약 40MB 다. 먼 구역 통째로 내려놓기는 간단한 모양을 대신 세워야 해서 남는 것이 20MB 안팎이라 뒤로 미뤘다. 더 큰 몫은 스크립트 힙(약 135MB), 텍스처(약 90MB), 구역 건물을 한꺼번에 짓는 불러오기 끝의 고비다.
- 다음에 볼 것: 먼 동을 가까워질 때 짓기(zone-south, zone-natsci, zone-humsoc 는 동마다 b.mesh 를 바꾸므로 가능. 단 kit-roof, plinth-fix 가 b.top 을 먼저 읽는 순서를 고쳐야 함).

## 달릴 때 멈칫하던 것 (2026-12-27, 사용자: "bikenyc 처럼 끊김없이")
- `draw-gate.js`: 처음 보이는 물체의 그림, 정점, 셰이더를 프레임마다 나눠 올리고 준비되면 보인다. 카메라 25m 안과 주인공은 바로, 기다림은 0.7초까지. render.js 의 `gated()` 가 주 화면에서만 켠다. `DrawGate.still()` 은 멈춰 섰을 때만 참이라 급하지 않은 무거운 일(메모리 정리, 땅 그림 다시 올리기)이 이것을 보고 미룬다. `?gate=0`, 점검 tests/drawgatetest.cjs
- 셰이더가 그리는 순간 새로 만들어지면 멈춘다. 문지기가 재질 판, 환경맵, 물체 종류까지 맞춰 미리 만들고(`known`), 이미 보이는 재질에 `needsUpdate` 가 오면 새 셰이더가 다 될 때까지 옛 것으로 그린다(`swap`). 사람(Toon) 셰이더는 사람이 사라져도 남긴다. 그림자 셰이더를 미리 만들 때는 `scene.fog=null` 이어야 실제 그림자와 같은 것이 된다
- 이미 올라간 그림의 `anisotropy` 같은 값만 바꿀 때 `needsUpdate` 를 쓰지 말 것. 그림 전체를 다시 올린다(gfx-modern.js 가 4초마다 수십 MB 를 올렸다). `gl.texParameterf` 로 바꾼다
- 프레임마다 바뀌는 작은 표(kit.js, trees.js)는 three 를 거치지 않고 `putTable` 로 쓰는 줄만 올린다. 가벼운 기기는 그림 크기를 512로 묶어 두어 three 를 거치면 올릴 때마다 경고문을 찍는다
- `geometry.dispose()` 는 속성을 나눠 쓰는 다른 모양의 버퍼도 지운다. 산 지면이 5.7MB 를 되풀이해 올렸다(static-batch.js 의 owners)
- `node tests/stutter.cjs` 가 이제 올린 것의 출처, 물체, 긴 일 속 함수를 적는다. 줄이지 않은 three 로 이름을 보려면 `THREE=/경로/three.js`, 주소 옵션은 `Q=gate=0`

## 로딩 화면 안에서 정리 끝내기 (2026-12-27 낮)
- index.html `settle()`: 둘레를 다 지은 뒤 `__settling` 을 켜고 `StaticBatch.finish()`(세 번 살펴 모두 묶음)와 `MemDiet.left()`(남은 일)가 끝나길 기다렸다가 들여보낸다. 휴대폰 최대 15초, 컴퓨터 7초, '바로 들어가기'로 건너뜀. 로딩 중에는 멈칫해도 안 보이므로 정리 예산을 크게 쓴다(mem-diet.js `fast`).
- 접기(fold)는 Worker 둘이 한다. 주 스레드는 베껴 넘기기만 한다.
- tex-pack.js: 울타리를 기다리는 동안 다음 그림을 진행한다(전에는 한 장에 두 프레임씩 줄을 섰다). 압축 시험이 끝나기 전에 본 그림을 '끝남'으로 치던 버그로 35장이 압축되지 않았다.
- 휴대폰 흉내로 쓰레기 수집 뒤 잰 값(힙, 배열, 그림, 정점, 캔버스 합): 들어간 직후 약 600 → 약 490MB. 실제 아이폰 값은 아직 없다.
- `pend` 에는 백업 대기({how})와 접는 중(1) 두 가지가 들어간다.
