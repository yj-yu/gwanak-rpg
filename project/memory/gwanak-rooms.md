---
name: gwanak-rooms
description: 작은 실내 공간 엔진 rooms.js(window.Rooms)와 36동 단풍 동방, 합주실 room-danfung.js. 작은 방은 캠퍼스 지도와 따로 떨어진 공간으로 만든다는 결정
metadata:
  type: project
  modified: 2026-12-11
---
사용자 결정(2026-12-11): 동방, 연구실 같은 작은 공간은 캠퍼스 지도 안에 넣지 않고 방마다 별개의 공간으로 만든다.

- 엔진 `rooms.js`: 방 하나는 `Rooms.register(id,{n,sub,icon,dong,bounds,h,spawn,cams,build(c),onClose})`. 엔진이 화면(자체 캔버스와 렌더러 하나), 걷기, 충돌, 카메라, E 살펴보기, 입구(건물 카드 단추, 문 앞 표지판, 🚪 실내 공간 목록)를 맡는다. `hidden:true`인 방은 다른 방의 문으로만 들어간다.
- 들어갈 때 만들고 나오면 지오메트리, 재질, 텍스처를 모두 dispose한다. 열려 있는 동안 `window.__indoor=true`이고 index.html 본 장면은 그리기를 쉰다(snupi-lab.js도 같은 깃발을 켠다).
- 휴대폰과 품질 낮음: 그림자, 안티에일리어싱 끔, 픽셀 비율 1.25. 부품은 빼지 않는다.
- 138동 SNUPI 연구실은 그전부터 snupi-lab.js가 같은 방식으로 따로 만든 실내다. 고쳐 옮기지 않고 `Rooms.link`로 목록에만 올렸다. 연구실 분위기 규칙은 [[gwanak-snupi]].
- `room-danfung.js`: 36동 B102 동방과 B101 합주실. 호수는 실제, 가구와 배치는 사진 없이 지어낸 것. 악기 소리는 Web Audio 합성(음원 파일 없음), 곡 이름은 지어낸 것. 네 악기를 잡고 믹서에서 합주하면 나갈 때 부원은 `Clubs.activity("danfung")`로 기록(하루 한 번은 Clubs가 지킴).
- 새 방 넣기: `room-<이름>.js`를 만들어 index.html `data-idle`의 rooms.js 뒤에 적고, tests/roomsnode.js처럼 `Rooms.check()`로 시작 자리와 닿지 않는 곳을 본다.
- 테스트: `node tests/roomsnode.js`(브라우저 없음), `tests/roomstest.js`(스크린샷 4장). 2026-12-11 브라우저 테스트 5개 통과, 스크린샷으로 조명과 문 색, 시작 카메라를 손봤다. 두 모듈은 data-idle 맨 앞(게임이 뜨자마자 입구가 생기게).
- 다음 후보: 다른 동아리 동방(동아리 자료에 방 자료만 얹기), 기숙사 방 3D, 멀티에서 같은 방 사람 보이기.
Related: [[gwanak-clubs]] [[gwanak-snupi]]
## 실내를 실물대로(2026-12-26, 사용자 "내부도 똑같도록 자료를 찾고, 잘 수정해줘")
- `rooms-look.js`(window.RoomLook, 방에 처음 들어갈 때 indoor-access.js 가 읽음)가 build(c) 에 도구를 더한다: `def.kits`(블렌더 부품 묶음), `c.part`, `c.partMesh`, `c.surf`(CC0 결 29종, 세계 좌표 상자 매핑, `tools/indoor_tex.py`), `c.window`, `c.lamp`, `def.sun`. 부품 목록은 `docs/kit-indoor.md`.
- 빛은 굽는다: `python3 tools/room-bake/bake.py 62-1@2` → `room-light/<방 id>.bin.gz`. C 광선 추적(bake.c)이 방 전체의 간접광 격자(평균 색과 치우친 쪽, 3D 텍스처 둘)와 바닥, 천장, 네 벽의 빛 지도 한 장, 반사용 둘레 그림을 만든다. 배치, 색, 창, 등을 고치면 다시 굽는다. 구운 방은 실시간 등과 그림자를 계산하지 않는다(def.live=true 면 더한다). 아바타는 격자에서 선 자리의 빛을 읽는다.
  - 등 기구 부품만 놓고 c.lamp 를 빠뜨리면 빛이 나지 않는다. 밝기는 방마다 평균을 맞추고 `def.bright` 로 낮추거나 높인다. 천장 판 높이와 def.h 가 다르면 천장이 성긴 격자로 그려져 얼룩진다.
  - 여러 동이 같은 모양을 쓰면 `def.light` 로 구운 파일을 나눠 쓴다. `?roombake=0` 이면 굽지 않은 모습.
- `Rooms.prepare(def)`: 부품과 빛을 받고, 방을 8ms 씩 끊어 짓고(build 가 function* 이면 yield 마다), 셰이더를 미리 컴파일한 뒤 연다. 그동안 캠퍼스 화면은 계속 움직인다.
- 부품 무대: 방은 렌더러가 따로라 `Kit.stage(renderer,scene,...)` 로 묶음을 새로 올린다. 실내에서는 KIT_IN 으로 빗물 자국과 흙때를 끈다.
- 사진 자료는 눈으로만 보고 사실(크기, 재료, 색, 배치)만 옮겼다. 작품, 유물, 책 표지, 상호는 지어낸 것이다.
### 식당과 학생 공간 (2026-12-26)
- 방과 근거: 학생회관 식당(room-cafeteria.js), 자하연 2층과 3층(room-jahayeon.js), 전망대 3~5층(room-lookout.js), 행정관 1층과 커먼즈(room-admin.js), 생활관 라운지(room-commons.js), 64동 스튜디오(room-broadcast.js)는 사진을 보고 맞췄다. 링크는 각 파일 머리글과 `kit/SOURCES.md`. 36동 동방과 합주실(room-danfung.js)은 사진을 찾지 못해 흔한 밴드방 모습으로 추정했다.
- 부품은 `tools/blender/kit/in_food.py`(in-food 여덟 묶음). 한 벌만 만들 때는 묶음 이름이나 부품 id 를 준다. 부품 id 만 주면 저장소가 아니라 /tmp 에 쓴다.
- 생활관 라운지는 좌우가 다른 두 모양뿐이다. 구운 빛도 둘(commons-a, commons-b)이고 가구 자리는 모양마다 같아야 한다(room-commons.js 의 `place()`). 동마다 다른 것은 의자 색, 그림, 책, 창밖이다.
- 36동은 `interior.html?interior=` 로 열리지 않는다. 캠퍼스에서 곧장 열면 `rooms-look.js` 가 아직 없을 수 있어, 간단한 방을 먼저 보였다가 다 받으면 같은 방을 다시 연다(room-danfung.js 의 `fetchLook`).
- 창밖 풍경은 빛을 받지 않는 상자 한 덩어리로 이어 한 번에 그린다(행정관 `scenery`, 식당 `outside`). 되풀이하는 작은 상자도 `pile()` 로 이어 붙인다.
### 강의실과 연구 묶음(room-lecture, atrium, slab, haedong, physics, pharmacy, tank, observatory, bloom)
- `room-lecture.js`: 동 번호로 네 종류를 고른다. 평면(302동 사진의 연두 비닐 바닥, 흰 접이 책상, 검은 그물 의자), 옛 강의실(1970~80년대 동, 수강 의자와 녹칠판), 세미나실(작은 연구동), 계단식(HALLS 표, 수강편람에서 그 동의 가장 큰 방에 가까운 좌석 수). 재료는 2023~2026년 서울대 강의실 시공 사진에서 읽었고, 어느 동이 어느 재료인지는 8동(두산인문관 101호)과 140동 말고는 어림이다.
- `room-atrium.js`: 바깥 재료와 지은 때로 세 종류(old, brick, glass). 실내 사진은 구하지 못해 크기와 배치는 어림.
- 두 파일은 구운 빛을 모양마다 하나씩 나눠 쓴다(`def.light`). 자리 난수(`place`)는 모양 이름에서, 색 난수(`random`)는 동 번호에서 나온다. 책상이나 물건 자리에 `random` 을 쓰면 다른 동에서 그림자가 어긋난다. 배치를 고치면 그 모양의 대표 동으로 다시 굽는다.
  - 강의실: flat 302, old 3, seminar 141, perf-104 8, maple-104 101, maple-135 201, maple-171 26, walnut-117 14, walnut-153 43, green-135 16, green-171 28, felt-78 140, felt-171 942 (예: `bake.py 302:lecture`)
  - 로비: atrium-old `50:general`, atrium-brick `138:general`, atrium-glass `4:general`
- 등 세기 어림: 판등 1, 폭 5cm 줄등 2.6 안팎, 지름 13cm 매입등 6~9. 줄등은 `c.lamp` 의 `ry` 를 기구의 yaw 와 같게 준다(빠뜨리면 90도 돌아가 벽을 뚫는다).
- 사진으로 맞춘 방: 303동 메인홀(canadawood.org 2024-06, daum 뉴스 20240425), 301동 S-Lab(cse.snu.ac.kr 시설 안내), 42동 예인수조(naoe.snu.ac.kr 시설 안내), 21동 1층 약학박물관(medipana 2023, 상설전시 안내). 사진이 없어 어림한 방: 303동 304호(크기와 좌석 수만 확인), 301동 417호(20석만 확인), 21동 3층과 4층, 46동 돔 안, 13동 실험실, 200동 로비.
- 13동 진자는 실제 시연 기구 크기(폭 1.6m)이고 60초에 36~47번 흔들리는 길이다. 시험(indoor-routing)이 이 식을 그대로 잰다.
