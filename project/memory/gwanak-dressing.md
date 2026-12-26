---
name: gwanak-dressing
description: 구역 단장(campus-dressing.js): 숲, 생울타리, 바닥 조각, 주차 차, 옹벽, 옥상 설비 자료 형식, 엔진 구조, 주의점, 점검
metadata:
  type: project
---
2026-12-24 사용자 "거리뷰와 위성사진, 가능한 모든걸 활용해서 디테일들을 실사 수준으로". 구역 19곳의 배치를 사람이(에이전트가) 항공사진을 눈으로 보고 좌표로 적고, 엔진 하나가 모두 그린다. [[gwanak-render]] [[gwanak-streetscape]] [[gwanak-placement]]

- 자료: `dressing/src/zNN.json`(사람이 고치는 원본, m) → `python3 tools/dressing_build.py` → `dressing/zNN.json`(0.1m 정수 차이값), `dressing/index.json`(경계 상자). 검사도 이 도구가 한다(`--check`). 형식 오류는 실패, 건물 안이나 차도 위 항목은 알리고 뺀다. 같은 동의 옥상은 먼저 나온 구역 것 하나만.
- yaw: 차는 앞이 향하는 방위(북 0, 동 90). 옥상 설비는 0에서 폭=동서, 깊이=남북, 위에서 볼 때 시계 방향.
- 엔진: 쉬는 틈 모듈, `?dress=0` 끔. 가까운 구역부터 읽어 BuildQueue.slices 로 짓는다. API `CampusDressing {ready, stats, zones, rebuild(), clear(x,z), roofAt(동)}`.
- 그리기: 나무는 WoodlandTrees 도형, 재질을 그대로 쓰는 인스턴스 넷(활엽, 침엽 × 가까이, 멀리 십자판), 생울타리와 관목은 속 부피 + 잎 카드 넷, 바닥 데칼은 120m 칸, 옹벽, 울타리, 소품, 옥상은 240m 칸 병합 메시. 텍스처는 `tex/dress-ground.webp`(텍스처 배열 16칸), `tex/dress-leaf.webp`. 다시 만들 때 `tools/dressing_tex.py`.
- 자리 규칙(clear): 건물 2m, 차도와 보도 1.5m, 보행로 가장자리 1m, 출입구 3m, 물, 운동장, 주차장 면, 원래 나무. 한 그루 나무와 소품은 2.5m 안에서 비켜 놓고, 자리가 없으면 놓지 않는다.
- `__g.buildingAt(x,z,pad)` 의 pad 는 경계 상자에만 쓰이고 실제 외벽 거리가 아니다. 외벽 거리는 엔진의 bldDist 를 쓴다.
- 옥상 높이: 0.5m 칸에 장면 메시 삼각형을 위에서 찍어 구한다. 넓이 4% 이상인 평평한 면만 옥상으로 보고, 설비 밑 칸이 모두 같은 면일 때만 놓는다. 전용 건물 모듈이 다 읽힌 뒤(IdleMods.ready) 285m 안에서 한 번. 네 번 못 재면 stats.roofMissed 에 남긴다.
- 우리 메시는 userData.__pfDone, bedsDone, gwImp, gwTree 표시로 placement-fix, flowerbeds, gfx-plus 가 옮기거나 재질을 덮지 않게 했다.
- 차 모델은 자리 해시(FleetSpawn.parkedModel)로 정해져 모든 접속자에게 같다. 원하는 차급은 자리를 40cm 안에서 옮겨 맞춘다. 버스와 트럭은 주차 모델에 없어 SUV로 대신한다.
- 점검: `node tests/dressing-unit.cjs`(브라우저 없이 약 30초), `node tests/run.js tests/dressingtest.js 출력폴더`(GFX=low).
- 낙엽, 바크, 흙 조각의 계절 색(2026-12-26): `ground-detail.js` 의 dressHook 이 재질 `dress-ground` 에 이어 붙어 봄, 여름에는 군데군데 걷어 밑의 풀이 보이게 하고 가을, 겨울에는 거의 그대로 둔다. 계절별 양은 같은 파일 UNDER. 단장 셰이더의 `vG` 이름을 바꾸면 같이 고친다(`node tests/veg-shader.cjs` 가 본다).
- 먼 나무 십자판(farTree)은 옛 잎 아틀라스 자리를 읽어 흰 꽃 칸까지 그리므로(흰 막대사탕) `nature-kit.js` farCross 가 싼 나무 꼴로 바꾼다.
