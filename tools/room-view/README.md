# 창밖 그림 만들기
방 안에서 캠퍼스를 띄우지 않고도 창밖이 실제 게임 캠퍼스로 보이게, 창 바로 밖 자리에서 미리 찍어 둔다.

1. `node tools/room-view/server.cjs <저장소> <포트> gfx=high` 로 캠퍼스를 띄운다(6~10분). `/status` 의 ready 가 true 가 될 때까지 기다린다.
2. `python3 tools/room-view/shoot.py <포트> <조각 폴더>` 가 shots.json 의 자리마다 낮(13:10)과 밤(22:10)을 두 장씩 찍는다. 두 장은 하늘 색만 다르고(검정, 회색) 그 차이로 하늘을 비운다. 여름 나무로 찍는다. 이미 있는 조각은 건너뛴다.
3. `python3 tools/room-view/stitch.py <조각 폴더>` 가 이어 붙여 `tex/view/3a, 8a, roof-(day|night).webp` 를, `gate.py` 가 1번과 5번 출입구 밖 그림을 만든다.

자리와 각도를 바꾸면 `kwanjeong-vista.js` 의 VIEWS(찍은 자리, 땅까지 높이, 방위와 고도 범위)와 `stitch.py` 의 VIEWS 도 같이 고친다.
