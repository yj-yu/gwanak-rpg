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
