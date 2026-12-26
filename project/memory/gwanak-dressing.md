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
## 로드뷰 답사(2026-12-26, 사용자 "구석구석이 다 똑같도록, 담장도 똑같고, 모든게 같도록 개선해")
모든 찻길과 주요 보행로를 카카오 로드뷰로 보고 담장, 울타리, 난간, 옹벽, 보도 포장, 가로수, 길가 물건을 실제 자리에 적는다. 규칙으로 세운 것 가운데 실물에 없는 것은 뺀다.
- `dressing/src/zNN.json` 에 더해진 항목(검사는 `tools/dressing_build.py --check`)
  - `walls` {t,h,p,c?,top?,fence?}: stone rubble concrete form liner block brick gabion boulder render, 그리고 로드뷰로 새로 만든 diamond(마름모 블록 축대, z03, z05, z19), gyeonchi(견치돌 골쌓기), 두겁 granite conc tile none, 담 위 울타리
    - `stone` 은 네모 화강석 켜쌓기(kit-rail.js 의 ashlar, 색은 c)로, `gyeonchi` 는 견치돌을 모로 세운 골쌓기(stone-a~c)로 그린다. 답사 전에 항공사진으로 읽은 옛 stone 여섯 줄(z02, z04, z07, z16 둘, z17)은 gyeonchi 로 바꿔 적었다. 돌 무늬를 찍은 콘크리트 옹벽은 liner
    - 담 끝에는 겉판과 같은 돌(end-*)이 선다. 단장이 그리는 몸체는 겉판의 평균 색(campus-dressing.js 의 BODY)이라 새 담 종류를 넣으면 FACE, ENDS, BODY 세 곳에 같이 적는다
  - `fences` {t,h,p,c?,base?}: greenmesh link iron bal flat ssbar ssbal glass timber rope cable open design guardrail panel, 그리고 로드뷰로 새로 만든 slat(순환도로 390 개울 난간) ring(12동 고리) hoop(220동 말굽 살) twobar(200동 뒤 관 두 줄) balr(18동, 35동 뒤 붉은 갈색 손잡이) loop(낙성대로 파란 울타리). base 는 밑 콘크리트 턱
  - `cut` {k:[fence rail wall hedge shrub tree stone prop],p,w}: 줄 둘레 띠에서 규칙과 옛 모듈이 세운 것을 뺀다
  - `walks` {t,p,w}: 보도와 보행로 포장(mix redbrick grey light granite asphalt concrete deck soil gravel block band sett dot. band 는 38동 앞처럼 1m 간격 검은 띠, sett 는 잔돌, dot 은 밝은 회색 0.2m 네모 사이에 짙은 네모가 흩어진 보도(137-1동 앞, 버들골 옆길))
  - `roads` {r,half,left,right,lanes?,parking?,p?}: 잰 차도 반폭과 보도 폭(0 이면 없음), p 는 잰 중심선(갈림길 점은 원래 좌표 그대로)
  - `kit` [id,x,z,yaw,{s,c}?]: 길가 부품 하나씩. 관목은 종 이름, 바위는 rock-*, land-*
    - 길가 시설(kit/street-more, street-stop, 만드는 곳 `tools/blender/kit/street_more.py`): 안전 조형물 `guard-bear`(색 c 를 꼭 준다: 초록 #16755c, 파랑 #1b86b4), 안내 `guide-big` `guide-blue` `sign-slab`, 가로등 `lamp-twin`(팔이 좌우라 yaw 는 길 방향) + 같은 자리에 `flag-twin`(천 색 c), `light-cross`(앞이 차도), `lamp-y` `lamp-disc` `lamp-globe1` `lamp-globe2` `lamp-globe4` `lamp-bell`, 현수막 `banner-post`(6.8m 간격) 사이에 `banner-span`, `banner-gate` `banner-gate2`, 정류장 `stop-brown` `stop-timber` `stop-pole`(판 색 c), `board-long`, `gas-box`, `ev-slim`, `stand-nopark`, `gate-pillar`
    - `shed-bay`(3.2m) `stand-bay`(3.02m)는 한 칸씩 이어 놓고 오른쪽 끝에 `shed-end` `stand-end` 하나. 칸이 늘어나는 쪽은 yaw-90 방향
    - 답사로 적은 등(lamp-garden, lamp-flood 빼고)은 `survey-data.js` 의 lamps 로도 구워져 streetscape.js 가 밤 불빛을 켜고, 그 둘레 16m 와 cut prop 자리에는 규칙 가로등을 세우지 않는다
  - `stairs` {t,a,b,w,n?,rail?,side?}: a 아래 가운데, b 위 가운데
  - `trees` 항목 끝의 1: 로드뷰로 본 가로수. 보도 안 구덩이와 턱 바로 뒤에도 선다(표시가 없으면 항공사진으로 읽은 나무라 길에서 비켜 세운다)
  - `roads` 의 `finish`: 찻길 바닥 red(붉은 미끄럼 방지) block(블록) band(검은 띠) sett(잔돌). `a`,`b` 가 있으면 그 사이만, `side` left/right 면 그쪽 차로만(red 만). 폭은 그대로 두고 바닥만 적으려면 `half` 를 뺀다. survey-data.js 의 roads 일곱째 값부터(바닥, 쪽, 토막 가운데 선)
  - 노면 선(2026-12-26 밤): `marks` {r, centre, left, right, lanes(그 구간 차로 수), a, b} 는 길 r 의 가운데 선(none yellow double ydash wdash white)과 가장자리 선(none yellow white yellow2)을 정한다. 적지 않은 것은 원래대로, `a`,`b` 가 있으면 그 사이만. `bays` {r, side, w 2.1, len 5.5, c, a, b} 는 턱에 붙은 평행 주차 칸(긴 선과 칸막이, len 0 이면 긴 선만). `lines` {p, c, w .15, dash, gap} 는 따로 긋는 줄(주차장 칸, 빗금 섬, 유도선). 색 이름 yellow white blue red pink green. left, right 는 길의 점 순서 기준. roads.js 의 surveyPaint 가 그린다
  - 같은 날 늘어난 것: `bare` {r, side, a, b} 그 쪽 보도가 그 구간만 없음, `skip` {r, seg:[토막 번호]} 지도에만 있는 보행로 토막을 그리지 않음, `gaps` {p, w} 답사한 한쪽길 사이 분리대가 끊긴 자리(아스팔트로 메움. 분리대는 맞은편 턱까지 폭을 재서 풀 덮인 흙으로 채운다), `cars` 의 차종 bus(7m, 서 있기만 함)와 bigbus(10m). 큰길이라도 턱에 붙은 자리나 `bays` 안이면 차를 세우고, 지나가는 차는 그만큼 안쪽으로 달린다(`Roads.bayAt`, `laneOffset`)
  - 부품 묶음(kit)은 다 받은 뒤에 놓는다. 예전에는 몇 ms 만 기다려 처음 다가간 구역의 길가 부품이 3분의 1 넘게 빠졌다. 세는 법: `CampusDressing.stats.survey` 가 그 구역들의 kit 개수와 같아야 한다
  - `tables` {p,w,red?,ramp?}: 고원식 횡단보도. 6m 안에 지도 횡단이 있으면 그것을 돋우고 없으면 새로 긋는다. w 는 흰 줄 폭, 오르막은 노란 흰 줄(red 면 붉은 바탕에 흰 세모), ramp 는 오르막 길이(없으면 0.85m)
  - `humps` {p,striped?,w?}: 과속방지턱(길이 3.6m). w 가 있으면 p 를 가운데로 그 폭만(주차 칸을 비운다), 없으면 찻길 가득
  - `drains` {r,side,w?,a?,b?}: 턱 앞 격자 덮개 측구를 길 번호와 쪽으로. roads.js 의 턱 메시에 같이 그려 호출이 늘지 않는다(결은 road-wear.js PAINT 의 v<-3.9). 그쪽 가장자리선은 노란 실선이 된다
  - `gone` {b,why}: 지도에는 있지만 실물에 없는 건물(campus.json 의 b 번호). 외곽선을 비워 세우지 않는다
  - `ways` {r,w?,p?}: 잰 보행로와 계단 폭, 가운데 선
- 굽는 쪽이 알아서 하는 것: 답사한 길의 보도와 나란히 겹치는 OSM 보행로는 통째로(`hide`) 또는 겹친 토막만(`skip`) 안 그린다. `ground` 의 asphalt 마당 앞에는 턱을 두지 않는다(`lots`). 답사한 두 차로 간선은 겹노란 중앙선.
- 흐름: cut, walks, roads 는 구역을 읽기 전에 알아야 해서 `survey-data.js` 하나로 굽고 `survey.js`(window.Survey.cut, pave, road, apply)가 읽는다. 읽는 쪽: kit.js 의 put(규칙으로 놓는 rail, street, yard 부품), kit-rail.js 의 guard 와 wbeam, trees.js, kit-nature.js, real-details.js(OSM 담), roads.js(폭, 보도, 포장, 중심선), road-wear.js(포장 무늬 셰이더).
- 답사로 적은 줄(walls, fences, hedges)은 끝점까지 이어 세운다(campus-dressing.js 의 trace). 끝점이 같은 이웃 줄은 한 사슬로 묶어 같이 자리를 고르고, 높이가 0.9m 안으로 다르면 윗선을 비탈로 잇는다(더 다르면 계단). 구역이 달라도 먼저 선 쪽의 끝 자리와 윗선(PIN)에 맞춘다
  - 차도, 보도 한가운데, 주차장, 보행로에 걸린 점은 옆으로 3m 안에서 민다. 1.4m 보다 낮은 울타리는 턱 뒤, 담과 키 큰 가림막은 보도 바깥쪽으로 간다
  - 비우는 곳은 건물 안, 차도를 가로지르는 토막, 보행로와 엇갈리는 틈, 생울타리의 문 앞(1.3m)뿐이다. 줄이 길을 가로지르면 자료에서 길 앞뒤로 나눠 적는다. 차도 위에 정말로 서 있는 것(목책, 계단 앞 벽)은 `"stay":1`, 줄의 6할이 차도 위면 중앙분리대로 보고 그대로 둔다
  - 적은 길이의 95% 를 못 세운 줄은 `CampusDressing.short` 에 남는다. `node tests/survey-lines-unit.cjs`(실제 땅과 길을 node 로 세움, 1분 안팎)가 이 목록과 담 이음매, 차도와 건물 위, 3.3m 넘게 밀린 점을 본다. 줄이나 길 폭을 고치면 돌린다
  - 지도 선과 실물이 어긋난 보행로는 `ways` 에 `p`(양 끝은 원래 점)를 적으면 그림과 걷는 길이 같이 옮겨진다
  - 운동장 둘레 철망은 sports.js 가 저절로 세운다. 답사한 철망이 있으면 `cut` fence 로 그쪽을 뺀다
- 낱개 부품(kit)은 자리를 옮기지 않는다. 부품에는 `keep:1` 을 준다. 안 주면 자기 둘레의 cut 에 지워진다.
- 거리뷰 화면은 눈으로만 보았고 저장소에 넣지 않았다. 본 자리와 촬영 연월 기록은 `docs/survey/zNN.md`.
