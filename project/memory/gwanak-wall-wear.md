# 외벽 풍화와 재질 결 (wall-wear.js, 2026-12-24)

- 아틀라스 재질에 `WallWear.patch(재질,{cells,size,inset,cls})`를 건다. `cls`는 칸 번호별 재질 종류(`WallWear.K`)이고, 벽돌은 `[종류, 벽돌 길이, 단 높이]`로 그림의 단과 맞춘다. 새 칸을 만들면 그 파일의 표에도 넣는다. 표에 없는 칸(유리, 지붕, 표지)은 풍화하지 않는다.
- NightLights.patch 다음, prepareProbeGlazing 과 prepareDetail 앞에서 건다. 따로 지은 건물(b.mesh)은 WallWear 가 스스로 찾아 붙인다. 빼려면 `material.userData.wwNo=1`.
- 유리는 거칠기 맵(0.16 안팎)으로 가려낸다. 벽 칸의 거칠기를 0.5 아래로 칠하면 유리로 본다. 금속기 0.6 이상은 외장으로 본다.
- 유령 창: gfx-plus.js 건물 효과(kind 3)가 반사율 0.42 아래 면을 모두 유리로 넘겨짚어 3.2 x 3.6m 칸의 실내를 그린다. WallWear 가 발광 단계 동안 벽의 색을 흰색으로 바꿔 막는다. 그 식을 거칠기 기준으로 고치면 이 우회는 지워도 된다.
- 땅과 두겁 높이는 3m 격자 지도 한 장을 정점 셰이더에서만 읽는다. b.top 이 바뀌면 다시 만든다.
- 확인: `node tests/wall-wear.cjs`(브라우저 없음, glslangValidator 가 있으면 문법까지). 끄기 `?wear=0`.
