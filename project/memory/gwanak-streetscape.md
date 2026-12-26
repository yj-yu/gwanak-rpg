---
name: gwanak-streetscape
description: 길거리 풍경 streetscape.js — 규칙 배치(가로등, 횡단보도 볼라드와 표지, 과속방지턱, 가드레일, 정류장, 출입구 소품, 주차장 차), Roads 새 API, 다른 모듈 높이 고침, 성능
metadata:
  type: project
---
2026-11-30 사용자 "길거리랑 asset 배치도 실제처럼 잘 해야돼" → 길거리 소품 스레드. [[gwanak-roads]] [[gwanak-placement]]

- roads.js 읽기 전용 API 추가: Roads.chains()(사슬 CH, 표본 S{x,z,s,tx,tz,nx,nz,a}), runs()(인도 줄 RUNS, pts{x,z,s,ux,uz,mit,h,ws,major}), junctions(), bumps()(과속방지턱 {x,z,tx,tz,h}).
- 규칙: 가로등은 인도 줄 연석 쪽 0.5m(h+0.5)*mit, 주요 30m/그 밖 26m, 반대쪽 반 간격 엇갈림, 막히면 ±3, ±6m. 인도 없는 학교 안 길은 34m 한쪽 6m 등. 횡단보도 2.5m+반폭 안, 가로수 자리, 출입구 앞, 건물은 비킴.
  횡단보도 양끝 볼라드 2개(인도 위일 때), 차가 다가오는 쪽에 파란 횡단보도 표지. 과속방지턱 25m 앞 양방향 노란 세모, 학교 안 주요 도로 350m마다 30 표지. 가드레일: 인도 없는 길가 3m 밖 땅이 1.1m 넘게 낮은 곳 4m 마디.
  출입구 = 출입 노드에서 가장 가까운 외벽 변(바깥 법선). 앞 2.6m 비움. 쓰레기통+분리수거함, 금연 표지(절반), 붐비는 건물(학생회관, 도서관, 기숙사, 큰 강의동 18) 벽에 자판기 둘, 강의, 도서관, 기숙사, 연구동 옆 자전거 거치대, 학생회관과 큰 강의동 게시판, 기숙사 배달 오토바이, OSM 카페 입간판.
  주차장 차: roads.js 주차 칸 규칙과 같은 칸, 점유 65%(낮음 40%), b303 서쪽 주차장과 fill.js 주차장 상자는 건너뜀. 차는 AssetLib car_sedan/hatchback/wagon.
- 겹침: 1m 해시(1 내 것, 2 출입구 앞, 4 씬에 이미 있는 소품 = 시작 때 InstancedMesh 인스턴스와 작은 메시, 그룹을 훑음, 풀과 납작한 것 제외, 8 보행로 가운데).
- 성능: 종류마다 InstancedMesh(그리기 약 19+차 3). 0.5초마다 카메라 15m 넘게 움직이면 거리 안 인스턴스만 앞으로 모아 count 줄임(가로등 600/420m, 차 420/280m, 소품 260/150m). 불빛(glow)은 전체 유지(render.js 빛 웅덩이가 ASSETS.lampGlowMesh 를 읽음). 만드는 데 약 0.1초. 헤드리스 측정 그리기 호출 +3~+14, 삼각형 +2~6%.
- 다른 모듈 고침: assets.js 셔틀 노선 가로등(노선에서 6.5m 고정, 4차로면 차도 위)은 ?street=0 일 때만. render.js 빛 웅덩이는 lampGlowMesh 를 먼저 보고 높이는 Roads.surfaceH. 높이를 보이는 면(Roads.surfaceH)으로: asset-lib.js 기본 y, details.js inst, zone-assets.js groundY, landmarks2.js 동 번호 표지석. real-details.js, landmarks2.js 는 Roads 준비를 25초까지 기다림(전에는 Roads 가 늦으면 차도 위, 연석 속에 놓임).
- 감사(tests/streetshots.js, overlapaudit 바탕): 가로등은 팔이 차도 위로 나와 상자 가운데가 차도라 'road', 'floating' 으로 잡히지만 기둥 자리(ssRoad)는 0. 주차장 차는 주차장도 차도 래스터라 'road' 로 잡힘(정상).
- 다음 후보: 광장 화분(landmarks.js 가 벤치, 가로등은 이미 둠), 경사 주차장 차 기울이기, 볼라드 모양 구역별(화강석 공), 가로등 밤 불빛 셰이더 정리.
- 소품 모양과 재질은 street-props.js(window.StreetProps, 2026-12-24). 정점 속성 aSurf(거칠기, 금속, 나뭇결, 칠)로 재질 하나에 담고 바닥 때, 빗물 자국은 셰이더. 새 소품은 kit() 로 만들고 이 재질로 그린다(정점에 aSurf 가 없으면 Lambert 를 쓸 것). 치수는 국내 일반 규격 추정. 낮음은 Lambert. ?props=0 은 예전 상자 모양.
- 자전거, 거치대, 배달 스쿠터는 42m 밖에서 옛 모양(street-far-*). assets.js 벤치, 자판기, 거치대, 쓰레기통도 45m 안만 새 모양(nearFar). 정류장 쉼터는 ASSETS.shelters 가 이제 자리만 표시하는 Group 이고 그림은 stop-shelters, stop-glass 두 인스턴스 메시다(real-details.js 의 쉼터 교체는 Mesh 만 보므로 건너뛴다).
