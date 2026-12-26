---
name: gwanak-vehicles
description: 내 탈것, 레이싱 vehicles.js(window.Vehicles) — 가격 근거, 사딸라 흥정, 운전 물리, 유지비, 단속, 레이싱 코스, 고스트, 멀티 r 필드, 저장
metadata:
  type: project
  modified: 2026-11-29T18:00:00.000Z
---
사용자 2026-11-29: "돈이 많으면 오토바이나 차를 살 수 있게 해. 아주 비싸야 돼. 그러면 레이싱 모드로 차도를 달릴 수 있게 해" + "오토바이는 중고로 4달러 이벤트로 쉽게 살 수 있는 기믹"(사딸라 밈 오마주, 실존 인물, 드라마 제목, 긴 대사 금지).

- 파일: vehicles.js(index.html 맨 끝 critters.js 다음). 다른 파일은 한두 줄: net.js(r에 Vehicles.netCode(), 받은 r 저장, 루프에서 Vehicles.avatar), server/world.js(r 1~9 정수), movement.js(운전 중 blocked, 킥보드 금지), custom.js(V를 Vehicles.wantsV가 먼저 가져감, Shift+V는 옷장).
- 가격: balance.js 돈 상한 합계 233,000원/일, 정상 플레이 순저축 45,000원/일 가정 → 스쿠터 320,000(7일), 클래식 850,000(19일), 경차 2,000,000(44일), 세단 6,500,000(144일). 유지비 하루 1,200/2,000/4,000/9,000(사딸라 300), 주유 1km당 30~180원, 주차 단속 2,000/4,000원(주차장 D.a parking*이면 없음), 판매 값×max(0.3,0.7−1%/일−0.4%/km), 사딸라는 1,000원.
- 사딸라: 원작 대사("오케이, 땡큐" 류)와 드라마, 배우 이름은 쓰지 않음. 아저씨는 "에잇, 내가 졌다!"로 판다. 상점 이름도 실제 중고 거래 플랫폼과 겹치지 않게 '관악 중고 탈것 상회'. day%4===1 && 10~19시 정문 옆 아저씨. "사딸라!"만 6번 → 5,400원. 다른 값 → 값 상승, 연속 초기화. S.sadalla 한 번 사면 영구(ext.vehicles).
- 운전: 실시간 rdt(일반 주행과 레이스 모두 시계 배속과 독립, 일시정지하면 정지), 평소 vFree 25m/s(화면 30km/h, ×1.2), 레이스 vRace. 자세와 높이는 vehicle-pose.js(VehPose.pose, 노면 Roads.vehH, 인도는 VehPose.hs)에 맡기고 오토바이는 조향 기울기만 rotation.z에 더함(VehPose 없으면 4점 샘플 대체). 물리 경사는 Roads.groundHeight. 차도 밖 8m/s, 인도 5m/s, 건물 충돌 정지, 셔틀, 교통, 택시, 다른 플레이어 탈것 원 3개 겹침 막기, 사람(NPC, 고양이, 등산객, 걷는 플레이어) 앞 자동 정지. 카메라는 renderer.render 감싸 속도 따라 멀어지는 추적 카메라.
- 레이싱: busPts(순환로) 위 hill(0→302동), loop(전체), down(기숙사삼거리→끝). 6m 표본, 체크포인트 ~120m+, 링 메시 2개 재사용, 이탈 4초면 마지막 체크포인트(+3초), 고스트 0.5초 샘플 localStorage gwanak.vehghost.v1, 기록 ext.vehicles.rec, 최소 시간보다 빠르면 무효. 보상 Balance.grant('event','race:id') 코스마다 하루 한 번+실제 3분 간격. 레이스 중 코스 13m 안 NPC, 고양이, 셔틀, 교통, 등산객은 그리기 동안만 숨기고 충돌에서도 뺌.
- 테스트 tests/vehicletest.js(구매, 소환, 운전, 보행자 정지, 저장, 사딸라, 레이싱, 스크린샷 veh_drive/veh_race_start/veh_race_run). 첫 화면이 일시정지라 GameMenu.hideTitle + setSpeed(1) 필요.
- 남은 일: 멀티 레이싱 순위판(서버), 실제 차량 GLB(Kenney sedan 등) 교체, 코스 추가.
- 주차 차 교체(2026-12-24): 세워 둔 차는 fleet-generic.js 의 이름 없는 일곱 가지(g_sedan, g_large, g_suv, g_hatch, g_kei, g_van, g_truck). 특정 차종이 아니라 국내 차급 치수만 따르고 상표와 번호 글자가 없다. 비율은 fleet-specs.js lotShare(천분율), 색은 FleetGeneric.colour(유채색 약 10%), 둘 다 자리 좌표 해시로 정해져 모든 접속자가 같다. 서버도 FleetSpawn.parkedModel 로 검증하므로 fleet-specs.js 를 바꾸면 서버도 같이 배포해야 한다.
- 표면 함수로 만든 차체라 램프, 번호판, 이음선은 faceZ, pt 로 투영한다. aCoat 재질 번호: 0 플라스틱 1 도장 2 유리 3 앞 램프 4 뒤 램프 5 금속 6 고무 7 유광 검정 8 렌즈 9 번호판. 인스턴스 색은 1번에만 칠한다. 투명막 반사와 먼지는 fleet-models.js 셰이더(FLEET_DUST 는 주차용 재질만).
- LOD: campus-cars.js 는 160m 묶음을 parkedFar(약 700삼각형)로만 그리고, 카메라 58m(휴대폰 34m) 안의 차만 차종별 공용 묶음 parked-near-*(약 5천삼각형)로 옮긴다. 접지 그림자는 parked-contact. models/fleet-distance.json 과 만드는 도구는 없앴다. 시험 tests/fleet-parkingtest.js.
- 도로를 달리는 차와 살 수 있는 차는 예전 차종 모델 그대로다.
- 로봇과 드론 새 모양(2026-12-27): ride-models.js(window.RideModels)가 R-01, Q-02, D-03 의 몸, 탄 사람, 움직임을 만든다. idle-mods 첫 번째로 받고, 그 전에는 vehicles.js 와 drone-model.js 의 옛 모양이 나온다(Vehicles.restyle 이 세워 둔 것을 바꿔 끼움). 재질은 하나이고 점마다 aFin(거칠기, 금속, 빛)을 둔다. pcx, sl63, roadster 바퀴는 fleet-models.js fineWheel. 보기 `node tools/rideview.cjs out.png rover,drone '{"rider":1}'`, 점검 tests/ridemodelstest.cjs, tests/ridegametest.cjs.
- 드론 내리기(2026-12-27): 공중에서 내리기를 누르면 DroneFlight.landingSpot 이 12m 안 빈자리를 찾아 stepLanding 으로 내려앉고 내린다. 착륙은 걸을 수 있고 평평한 곳이면 된다(전에는 차도만 되어 잔디 위 2.4m 에 떠 있었다).
