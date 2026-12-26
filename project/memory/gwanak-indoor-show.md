# 전시와 공연 실내 (미술관, 규장각, 박물관, 문화관, 두레문예관, 아고리움, 풍산마당)

담당 I2, 2026-12-26. 사진은 눈으로 보고 사실만 읽었다. 저장소와 텍스처에 넣지 않았다. 유물, 작품, 게시판, 배너는 종류와 크기만 맞춘 지어낸 것이다.

## 부품 묶음
- `in-show`(전시 기본, 40종), `in-show-old`(옛 책, 그릇, 살림, 30종), `in-show-stage`(공연과 연습, 30종). 방은 쓰는 묶음만 `kits` 에 적는다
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
