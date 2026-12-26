# 전시와 공연 실내 (미술관, 규장각, 박물관, 문화관, 두레문예관, 아고리움, 풍산마당)

담당 I2, 2026-12-26. 사진은 눈으로 보고 사실만 읽었다. 저장소와 텍스처에 넣지 않았다. 유물, 작품, 게시판, 배너는 종류와 크기만 맞춘 지어낸 것이다.

## 부품 묶음
- `in-show`(전시 기본, 43종), `in-show-old`(옛 책, 그릇, 살림, 30종), `in-show-stage`(공연과 연습, 31종). 방은 쓰는 묶음만 `kits` 에 적는다
- 만들기: `/opt/blender/venv/bin/python tools/blender/kit/in_show.py [묶음] [부품id]`. 공연 부품은 `in_stage.py`, 그림판은 `in_show_atlas.py`
- 늘어나는 것: plinth(좌대와 가벽, xyz), case-free(xyz), case-in, glass-wall, lamp-post, drape, mirror, reflector(xy), track, slot, case-wall, case-desk, rail-glass, counter-show, bench-ply(x)

## 방별 근거와 맞춘 것
| 방 | 근거 | 확인한 것 | 추정 |
|---|---|---|---|
| 미술관 151동 | [삼우](https://www.samoo.com/en/project/11301), [건축가협회](https://www.kia.or.kr/data/works.php?ptype=view&idx=15779), [2026 전시 전경](https://k-artnow.com/ko/posts.php?co_id=1778251850), [단면](https://archsynopsis.com/seoul-national-university-museum-oma/) | 코어 하나로 선 상자, 네모 나선 콘크리트 계단, 빛나는 세로 골 폴리카보네이트 벽, 둥근 고정쇠 유리 난간, 2층 비스듬한 계단식 강의실과 3층을 잇는 나무 경사로, 합판과 흰 철골 벽, 3층 짙은 갈색 마루와 흰 벽 | 단 수, 천창 크기, 1층 강당 안쪽 |
| 규장각 103동 | [2026-03 사진](https://mediahub.seoul.go.kr/archives/2017573), [2021-12](https://www.snu.ac.kr/snunow/snu_story?md=v&bbsidx=134519), [2025-04](https://www.snu.ac.kr/snunow/snu_story?md=v&bbsidx=153636) | 회녹색 철판 벽 진열장(폭 4.85m, 나무 턱), 책상형 진열장, 꿀색 대리석, 검은 홈 레일, 가운데 막힌 영상실을 도는 길 | 2026-12-22 재개관 뒤 배치 |
| 박물관 70동 | [2025-10 기획전](https://www.snu.ac.kr/snunow/snu_story?md=v&bbsidx=159705), [2023-07](https://www.snu.ac.kr/snunow/snu_story?md=v&bbsidx=142766) | 로비 돌 바닥과 돌 무늬 벽, 인류민속실의 구역별 짙은 벽, 벽 속 큰 유리장, 광나는 바닥, 둥근 우물천장 | 전통미술실과 고고역사실 마감 |
| 문화관 73동 | [공간 안내](https://culture.snu.ac.kr/spaces/), [기공식 2025-07](https://www.snu.ac.kr/snunow/snu_story?md=v&bbsidx=156282) | 빈야드형 900~1,000석, 각진 다각형 홀 | 안쪽 마감 전부(공사 중) |
| 두레문예관 67동 | [공간 안내](https://culture.snu.ac.kr/spaces/) | 검은 상자, 합판 긴 의자 단 9줄 세 덩어리, 검은 세로살 난간, 조정실 창 셋 | 방 크기, 연습실 안 |
| 아고리움 920동 | [시설예약](https://snudorm.snu.ac.kr) | 다인홀: 평평한 강연장, 두 층 천장, 주황 갈색 나무 걸레받이와 루버, 연수 책상 | 사랑채 안 |
| 풍산마당 100동 | [VOID](https://www.voidarch.com/amphi) | 휜 흰 껍데기, 둥근 천창, 회색 물결 에폭시 바닥, 검은 기둥등, 벽 상향등 | 상향등 간격 |

## 미술관 세 층(room-moa.js)
- 건물 좌표 하나로 세 층을 같이 짓는다(`hall(c,f,art)`): 중정, 톱니 계단, 바닥판 끝, 앞쪽 강의실(`prow`)은 어느 층에서나 보이므로 같은 함수가 그린다. 2층과 3층 방은 x 에 20.6, y 에 -층 높이를 더한 자리
- 붙박이 면은 `studio(c,f)` 의 quad, wall, at 으로 재료마다 한 덩어리로 모은다(그리기 호출 26~45, 삼각형 1만 6천~5만 6천). 색만 다른 것은 정점 색 재질 하나(P 무광, K 금속, G 빛나는 것)를 나눠 쓰고, 안내판 글자는 캔버스 한 장에 모은다
- 유리 난간: 평평한 곳 rail-glass, 계단은 오르는 쪽에 따라 rail-glass-slope(오른쪽으로 오름)와 rail-glass-fall(내림), 나무 계단은 rail-ramp 와 rail-ramp-fall. 부품의 +z 가 빈 곳 쪽
- 2층과 3층은 중정 계단, 승강기, 강의실을 가르는 나무 계단(둘러볼 곳 `ramp`)으로 오간다. 나무 계단은 `Rooms.prepare({...def,spawn})` 로 계단 끝에 바로 선다

## 빛 굽기에서 배운 것
- 등의 세기는 넓이로 맞춘다. 빛나는 벽이나 천창처럼 넓은 면을 세게 두면 평균이 그쪽에 끌려 다른 방이 어둡고 얼룩진다. 바닥 1m2 에 (넓이 x 1.7 x i)의 합이 0.05~0.2 가 되게: 스포트 0.08m 각은 i 70, 매입등 0.14m 는 i 20~30, 빛나는 벽 sky .07, 천창 i .10
- 벽 뒤나 방 상자 안의 빈 자리가 캄캄하면 벽 앞까지 그늘이 배어 나온다(풍산마당 굽은 벽). 안 보이는 뒤쪽에도 c.lamp 를 둔다
- `def.h` 위쪽 면은 천장 지도 한 줄이 늘어나 줄무늬가 된다. 위가 트인 방은 h 를 가장 높은 천장까지 올리고(미술관 2층 9.83), 그러지 못하면 위쪽 면을 빛을 받지 않는 재질로 둔다(미술관 1층에서 올려다본 위층)
- 따뜻한 바닥(꿀색 대리석, 단풍나무)은 흰 천장까지 노랗게 물들인다. 등 색을 0xf0f4ff 쯤으로 조금 차게 두면 사진처럼 하얗게 읽힌다
