# 캠퍼스 가운데 땅과 소품 (center-grounds.js, 2026-12-26)
카카오 로드뷰(2026-07, 2026-08)를 눈으로 보고 맞춘 부분. 화면과 타일은 쓰지 않았다. `?center=0` 으로 끈다.
- 60동 진입로: `ROW.at(s,w)` 좌표(s 어귀에서 60동 쪽, w 오른쪽 +). 회색 블록 포장은 도로 면 위 3.5cm 에 덮은 `roads-center-paving` 이다. 어린 나무 자리는 dressing/src/z07.json, 지지대는 `YOUNG` 이라 둘을 같이 고친다(`CenterGrounds.young()` 이 좌표를 돌려준다).
- 잔디광장 아래 회랑: 자리와 지붕 높이는 landmarks.js 앞머리의 `CommonsPad`(도로 고르기 전에 있어야 하므로 거기 있다), 그림은 center-grounds.js `arcade`. 회랑 자리의 나무는 roads.js `blocked` 와 가로수 목록에서 뺀다. OSM 계단 둘 자리는 원래 비탈을 남긴다.
- 관정관 보행로와 화단: central-library.js `TERRACE` 가 땅을 차로 높이로 고른다. 주차는 화단 쪽 한 줄(roads.js `libraryParking`). 유리 난간 바닥 높이는 `CentralLib.deck`.
- 관정관 하부 벽과 끝 코어를 같은 면에 겹치지 않는다. 겹치면 청록 세로 줄이 깜박인다.
- 점검: `node tests/centergrounds-unit.cjs`(몇 초, 브라우저 없음).
