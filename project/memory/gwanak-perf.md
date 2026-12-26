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
