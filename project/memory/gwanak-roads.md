---
name: gwanak-roads
description: 도로·보도·횡단보도 roads.js — 자료(OSM 태그), 구조, window.Roads API, 보행 그래프 변경, 테스트, 다음 후보
metadata:
  type: project
---
2026-11-29 사용자 "차도랑 인도 구분이 이상, 실제 차도처럼(양옆 인도·횡단보도)" + "그래픽 개선" → 도로·보도 스레드가 roads.js 작성. [[gwanak-prototype-loop]] [[gwanak-higgsfield]]

- 자료: campus.json D.r(길 모양) + roads.js 안 TAGS 문자열(OSM lanes·oneway·footway=sidewalk/crossing·service=parking_aisle/driveway·bridge, D.r 순번 기준). 원본 project/data/osm/highways.geojson → `python3 tools/build_roads.py`가 roads.js 의 /*TAGS*/"…"/*END*/ 를 다시 씀(campus.json 을 새로 만들면 꼭 다시 돌릴 것). 횡단보도 위치는 D.poi t=crossing(OSM 노드). OSM에 width·sidewalk 태그는 없음. 캠퍼스 순환도로는 highway=service + lanes=4/2.
- 폭: 주요 도로(lanes≥2 태그, primary/secondary/tertiary/trunk) = 차로수×3.0m(학교 밖 3.2)+0.6, 태그 없으면 종류별 기본 차로수. 작은 service 5.4m, 주차통로 4.6m.
- 구조(start 안 순서): 땅 메시 삼각형 높이 gH → 1m 래스터(1 차도 2 주요 4 인도 8 횡단보도 16 OSM 보도선) → 교차로(갈래 합 ≥3)에서 끊고 2갈래 이음은 이어 붙인 사슬(4m 표본, 오른쪽 법선=(-dz,dx)) → 교차로 갈래 각도 정렬, 모서리 연석 곡선(주요-주요 r=5, 그 외 3.2)·인도/차선 자르기 → 횡단보도(OSM + 주요 도로 둘 이상 만나는 교차로 각 갈래, 15m 안 중복 제거) → 메시: 아스팔트(5열, world UV /9 tex/asphalt.jpg), 인도 윗면(tex/paver.jpg /2.6), 연석(앞면·윗면·바깥면, 높이 15cm, 횡단보도 자리는 3cm로 낮춘 경사로), 노면 표시(정점색 한 메시: 중앙선 노랑 겹실선(4차로↑)/실선, 흰 점선 3m/5m, 가장자리선, 정지선, 한국식 평행 막대 횡단보도), 글자 아틀라스 512×256(◇ 예고·천천히·30), 보행 신호등(학교 밖 간선, 학교 안 4차로·주요 셋 이상 교차로; 게임 시간 40초 주기), 가로수 자리(보도 틀)+간단 가로수(최대 900, 휴대폰 350, ?roadtrees=0). 차도·인도 위 숲 나무(큰 InstancedMesh) 크기 0으로 숨김.
- 성능: 아스팔트·인도·(연석+노면 표시) 세 재질을 320m 칸별로 병합(51칸, 칸마다 그리기 3개), 0.4초마다 카메라에서 800m(?gfx=low·휴대폰 520m) 밖 칸 숨김, 글자는 아틀라스 한 장, 신호등은 병합 메시 3개, 가로수 InstancedMesh 2개(low는 그림자 끔·최대 350). 만드는 데 약 0.6초.
- 보행 그래프: index.html astar 가 간선 4번째 값 pw(보행 비용)를 씀(carOnly 면 무시) + __g.ADJ 노출. roads.js가 주요 차도 간선 pw=4배, 인도 노드 사슬(7m 간격)·모서리·횡단보도·보행로 연결 간선을 NODES/ADJ에 추가, 차도 위에 놓인 OSM 보도 노드는 인도 가운데로 옮김. 그래서 NPC·부재중 캐릭터(net.js)·퀘스트 길 표시가 모두 인도/횡단보도로. 연석에서 차도 꼭짓점으로 내려가는 간선은 4배(무단횡단 억제). node 하네스 측정: 경로 중 주요 차도 위 6.0%→0.7%, 인도 19%→33%.
- index.html 수정(고정 문자열): astar pw, __g 에 ADJ, 플레이어·NPC 높이 + Roads.lift(x,z)(인도 15cm 위로), 끝 스크립트 목록에 roads.js. textures.js 바닥 셰이더: 도로색을 보도색으로 잘못 읽어 생기던 노란 얼룩 제거(walk×(1-road), 도로 테두리 회색도 아스팔트).
- API window.Roads: ready, stats, isRoad(x,z,majorOnly), isSidewalk, isCrosswalk, crossings() [{x,z,dir,width,length,src,signal}], roadAt(x,z) {half,lanes,oneway,major,type,side,nx,nz,tx,tz}, laneOffset([nodeA,nodeB]|{ax,az,bx,bz}, lane) 진행 방향 오른쪽 차로 가운데까지 m, offsetPath(pts,lane) 차선 위로 옮긴 경로(셔틀·차량용, assets.js/셔틀은 안 고침), lift(x,z), treeSpots(), groundHeight(x,z). ?roads=0 끔, ?roads=nograph 그림만.
- 테스트: `NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/roadshots.js OUT` (rd_*.png 켬 / off_*.png ?roads=0, NOOFF·NOON·ONLY, NPC 차도 비율 출력). pw.lock 대기가 길어 timeout 을 넉넉히.
- 2차(2026-11-29, 사용자 '메인 도로 폭이 좁고 중앙선이 두껍다'): 차로 폭 학교 안 3.3m·밖 3.4m(+0.4m씩) → 2차로 7.4m, 4차로 14m, 인도 2.8m(밖 간선 3.2m). 차선 태그 없는 학교 안 150m↑ service 길은 2차로 주요 도로로 승격(인도·중앙선). 중앙선은 모든 주요 양방향 도로에 노란 겹실선(각 0.15m, 사이 0.1m). index.html 바닥 캔버스는 roads.js 가 켜져 있으면 차도를 3.2m 이하로만 그려 3D 도로 옆으로 안 삐져나옴(?roads=0 이면 예전대로).
- 실사 디테일: 아스팔트 얼룩(사인 합 정점색)·보수 자국(ASP 1cm 위 띠), 맨홀·빗물받이·균열·직진 화살표·'버스' 데칼(아틀라스 1024×512 4×2 칸, DEC 한 메시), 학교 안 과속방지턱(160m 간격, 높이 8cm, 노랑/흰 빗금, 보기만 함), 버스 정류장(D.poi bus_stop) 앞 노란 지그재그 정차 구역, 주차장(D.a t=parking, ShapeUtils 삼각분할+4m 이하로 쪼개 땅 따라감, 10m↑ 변마다 2.5m 칸).
- 젖은 노면: Roads.setWet(k) / setWet(null)=자동(__g.RAIN 불투명도로 0.4초마다 젖음 +0.04, 마름 -0.004). PBR(품질 낮음 아님)은 아스팔트·인도가 MeshStandardMaterial(거칠기 0.93→0.33, Render.envMap 반사 0.15→1.25), 낮음은 Lambert 색만 어둡게.
- 로드뷰로 본 바닥과 턱(2026-12-26): `Survey.finish/ends/tables/humps`(자료는 dressing/src 의 roads.finish, tables, humps). 5절 `bed` 가 토막마다 바닥을 고른다. 블록, 검은 띠, 잔돌은 보도 메시(SWK)에 얹고 gwLane.y 에 64 x 번호(11 block 12 band 13 sett)를 실어 road-wear.js KINDS 가 무늬를 그린다(그리기 호출이 늘지 않음). 바닥이 바뀌는 점에서 사슬을 끊어 경계가 또렷하다. 붉은 포장 색은 RED 하나
- 자료의 턱과 고원식은 코드에 박힌 옛것(raisedZebras, centralHumps 등)보다 먼저 놓고, 같은 사슬 7m 안의 옛것은 건너뛴다. 새로 본 것은 코드가 아니라 자료에 적는다
- 길바닥만 보기: `node tools/roadview.cjs out.jpg '{"eye":[34,2.3,534],"look":[37,0,500]}'`(평평한 땅, 게임 없이 15초, 저품질은 LOW=1)
- 다음 후보: 과속방지턱·고원식 횡단보도, 버스 정류장 앞 노면 "버스" 글자·정차대, 셔틀/차량을 offsetPath 로 차선 위에, 인도 가로등·볼라드, 교차로 안 유도선, 가로수를 렌더 품질 스레드의 나무 모델로 교체(treeSpots), 계절(낙엽·눈) 노면.
