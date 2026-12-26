# 도서관 묶음 실내 (I1, 2026-12-26)
방: library(62동 3A열람실), mediahall(62동 1층), heritage(62동 4층), kwanjeong(62-1동 8A), maru와 studygarden(62-1동 1, 2층, 한 장면), roofwalk(62-1동 5층 옥상), law와 lawstacks(72동 2, 3층).

## 방마다 근거와 추정
| 방 | 근거 | 추정 |
|---|---|---|
| library | 도서관 좌석 배치도(225석, 좌석 간격 0.9m, 게이트, 계단실, 화장실): libseat.snu.ac.kr roomview5 room_no=9. 마감은 같은 건물 1, 2열람실 사진(snunews 33370) | 테라조 바닥, 텍스 천장과 등, 기둥 자리, 의자 세부. 안을 찍은 사진은 못 찾음 |
| kwanjeong | 개관 사진과 설명(friends.snu.ac.kr uid=786, 같은 가구의 8B uid=796), 외벽 모듈 1.25m | 줄 간격 2.5m 와 책장 꺾임은 사진 원근으로 셈한 어림 |
| studygarden, maru | 설계사무소 준공 사진과 글(gubo.kr 헤리티지 라운지): 천장 2.4m, 휴게 2.7m, 80석 테이블 | 가구 하나하나의 자리, 마루 계단 치수 |
| heritage | 설계사무소 준공 사진(morelessarchitects.com), 서울대뉴스 2026-03-31 | 천장 2.9m, 책장 칸 수. 전시 책과 글은 지어낸 것 |
| law, lawstacks | photos/law-library.jpg(CC0) | 3층 서고 전체, 2층 가구, 박공 돋을새김 그림 |
| mediahall | 앞 담당이 본 학교 안내 사진과 공모 도면(기둥 간격 7.5m) | 화면 가장자리, 의자, 게이트, 마감. 이번에 사진을 새로 열지 못함 |
| roofwalk | 저장소의 `BuildingGeometry.libraryGarden()`(캠퍼스 옥상과 같은 치수) | 나무와 풀 종류, 의자와 난간 치수 |

3A 위쪽(남동) 벽에는 창이 없다: 배치도는 왼쪽 벽만 "창가쪽(인문대)" 이라 적었고, 위쪽 벽 3.6m 앞은 관정관이다.

## 부품
`tools/blender/kit/in_lib.py` 가 묶음 셋을 만든다: in-lib(kj 8A, mb 본관 창, gate, law, mh 전시 공간, it 책상 위 물건), in-lib-lounge(gw 라운지, ht 헤리티지), in-lib-roof(rf 옥상정원, 잎가지 그림판은 in_lib_atlas.py).

## 창밖 풍경 (kwanjeong-vista.js)
- `window.RoomView(c,light,"3a"|"8a"|"roof")`. 캠퍼스에서 그 창 밖을 찍은 그림(tex/view)에 하늘, 해, 달, 구름을 셰이더로 보탠다. 호출 둘. `mirror(색,k)` 는 풍경이 비치는 바깥 유리 재질(옥상정원에서 관정관 유리).
- 캠퍼스 건물이나 나무를 크게 고치면 다시 찍는다: `tools/room-view/README.md`.
- 방 +X 가 방위 226.8도(남서), +Z 가 316.8도(북서). 해는 게임 시각의 실제 방위를 따른다.

## 지킬 고리
- 8A 좌석은 `scene.getObjectByName("kwanjeong-8a-seats").userData.points` 로 센다(시험).
- mediahall: 메시 "commons-media-wall" 과 "commons-media-reflection"(같은 geometry, scale.y=-1), `c.anim` 을 쓰지 않는다. 그림은 여러 프레임에 나눠 그리고 다 되면 한 번에 옮긴다.
- roofwalk: 메시 "kj-grass", "kw-roof-screen", 본관 지붕판이 y -0.04 에 있어야 한다. 하늘 아래라 `baked:false`, 그림자는 해가 움직일 때만 다시 그린다.
- 굽기: 긴 등이나 넓은 창은 실제 한 칸씩 적는다(한 덩어리면 얼룩). 라운지처럼 천장이 def.h 보다 높은 방은 `def.bake.h`, 방 한가운데가 벽 속이면 `def.bake.env`.
