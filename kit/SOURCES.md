# kit 자료 출처

## detail.webp (공용 표면 결)
`tools/blender/kit/detail.py` 가 만든다. 칠, 아연 도금, 결가공 금속, 고운 면, 주물, 뿜칠, 닳음 지도는 코드로 만들었다.
나머지는 ambientCG 재질(모두 [CC0 1.0](https://docs.ambientcg.com/license/))을 줄인 것이다.
[Concrete048](https://ambientcg.com/a/Concrete048), [Granite002A](https://ambientcg.com/a/Granite002A), [Bricks092](https://ambientcg.com/a/Bricks092), [Wood066](https://ambientcg.com/a/Wood066), [Asphalt010](https://ambientcg.com/a/Asphalt010), [Rock030](https://ambientcg.com/a/Rock030), [Ground048](https://ambientcg.com/a/Ground048), [Bark012](https://ambientcg.com/a/Bark012), [Rust004](https://ambientcg.com/a/Rust004), [Moss002](https://ambientcg.com/a/Moss002)

## 부품 모델
`tools/blender/kit/*.py` 로 만든 자체 제작이다. 스캔이나 다른 저장소에서 온 것은 묶음 이름과 함께 아래에 적는다.

### roof, roof-more (옥상 설비 45종, `tools/blender/kit/roof.py`)
모두 자체 제작. 치수는 국내에서 흔히 쓰는 제품 크기를 어림했다. 자리표 `roof-layout.json` 은 위성사진(Esri World Imagery)을 눈으로 보고 손으로 적은 것이고, 사진은 저장소나 텍스처에 넣지 않았다.

### rail (난간, 울타리, 옹벽, 계단, 경계석, 측구)
`tools/blender/kit/rail.py` 로 만들었다. 자연석 쌓기 부품 셋만 Poly Haven 스캔([CC0](https://polyhaven.com/license))을 줄여 쓴다:
[boulder_01](https://polyhaven.com/a/boulder_01)(boulder-a), [namaqualand_boulder_05](https://polyhaven.com/a/namaqualand_boulder_05)(boulder-b), [namaqualand_boulder_04](https://polyhaven.com/a/namaqualand_boulder_04)(boulder-c)
2026-12-26 에 더한 `skin-diamond`, `panel-slat`, `panel-ring`, `panel-hoop`, `panel-balr`, `panel-ped`, `post-twobar` 는 순환도로, 12동, 220동, 18동, 낙성대로, 200동 뒤의 실물을 로드뷰에서 눈으로 보고 만들었다(사진은 저장하지 않았다). 칸 크기와 키는 화면에서 잰 어림이다
네모 화강석 켜쌓기 겉판 `ashlar-a`, `ashlar-b` 와 담 끝돌 `end-ashlar`, `end-rubble`, `end-block`, `end-brick` 도 같은 파일에서 만든 자체 제작이다. 켜 높이(28~30cm)와 돌 너비(35~70cm)는 국내 화강석 담의 흔한 크기를 따른 어림이다

### yard, yard-green, yard-ride, yard-moto, yard-booth (건물 앞과 마당 물건)
모델은 `tools/blender/kit/yard.py`, 그림판(`yard-atlas.webp`, `yard-green-atlas.webp`, `yard-booth-atlas.webp`)은 `tools/blender/kit/yard_atlas.py` 로 만든 자체 제작이다. 치수는 국내에서 흔한 규격을 따른 추정이다.
- 게시판 종이와 안내문은 지어낸 문구다. 실제 단체, 상호, 사람 이름은 없다. 글꼴은 Noto Sans CJK KR(SIL OFL 1.1)을 그림으로 구웠다.
- 종합 안내도의 지도 그림은 `campus.json`(© OpenStreetMap contributors, ODbL)에서 그렸다.
- 화분 잎은 `tex/dress-leaf.webp`(ambientCG [LeafSet009](https://ambientcg.com/a/LeafSet009), CC0)에서 잘랐다.
- `yard-spots.json` 은 놓을 자리 목록이다. `tools/blender/kit/yard_plan.js` 가 게임 안에서 땅 높이를 재며 고른다. 자전거 거치대 자리는 `shared-parking.json` 을 따른다.
- `cars.kit.gz`, `cars-lo.kit.gz`, `cars-big.kit.gz`, `cars-big-lo.kit.gz`(자동차): 모두 자체 제작(`tools/blender/kit/cars.py`). 차급의 평균 치수로 새로 그렸고 상표, 엠블럼, 번호판 글자가 없다. 밖에서 가져온 모델이나 사진은 없다.
### nature.kit.gz (바위, 나무토막)
`tools/blender/kit/nature.py` 가 만든다. 모양과 색은 Poly Haven 스캔(모두 [CC0](https://polyhaven.com/license))을 세 단계로 줄이고 색을 관악산 화강암 쪽으로 맞춘 것이다. 원본은 저장소에 없다.
[namaqualand_boulder_02](https://polyhaven.com/a/namaqualand_boulder_02), [namaqualand_boulder_03](https://polyhaven.com/a/namaqualand_boulder_03), [namaqualand_boulder_04](https://polyhaven.com/a/namaqualand_boulder_04), [namaqualand_boulder_05](https://polyhaven.com/a/namaqualand_boulder_05), [namaqualand_boulder_06](https://polyhaven.com/a/namaqualand_boulder_06), [namaqualand_boulders_01](https://polyhaven.com/a/namaqualand_boulders_01), [namaqualand_rocks_01](https://polyhaven.com/a/namaqualand_rocks_01), [namaqualand_stones_01](https://polyhaven.com/a/namaqualand_stones_01), [boulder_01](https://polyhaven.com/a/boulder_01), [rock_moss_set_01](https://polyhaven.com/a/rock_moss_set_01), [rock_moss_set_02](https://polyhaven.com/a/rock_moss_set_02), [stone_01](https://polyhaven.com/a/stone_01), [dead_tree_trunk](https://polyhaven.com/a/dead_tree_trunk), [dead_tree_trunk_02](https://polyhaven.com/a/dead_tree_trunk_02), [tree_stump_01](https://polyhaven.com/a/tree_stump_01), [tree_stump_02](https://polyhaven.com/a/tree_stump_02), [dry_branches_medium_01](https://polyhaven.com/a/dry_branches_medium_01)

### green.kit.gz, green-atlas.webp (관목, 생울타리, 풀, 꽃, 낙엽)
모양은 `tools/blender/kit/green.py` 로 만든 자체 제작이다. 잎 그림판은 아래 사진에서 잎만 오려 회색조로 고르게 맞춘 뒤 잔가지로 다시 엮은 것이고, 나머지 칸(철쭉과 국화 꽃잎, 억새 이삭, 잔가지, 솔잎꼴 잎 등)은 코드로 그렸다.
Poly Haven(CC0): [periwinkle_plant](https://polyhaven.com/a/periwinkle_plant), [searsia_lucida](https://polyhaven.com/a/searsia_lucida), [shrub_01](https://polyhaven.com/a/shrub_01), [shrub_03](https://polyhaven.com/a/shrub_03), [shrub_04](https://polyhaven.com/a/shrub_04), [shrub_sorrel_01](https://polyhaven.com/a/shrub_sorrel_01), [fern_02](https://polyhaven.com/a/fern_02), [grass_bermuda_01](https://polyhaven.com/a/grass_bermuda_01), [dandelion_01](https://polyhaven.com/a/dandelion_01)
ambientCG(CC0): [LeafSet011](https://ambientcg.com/a/LeafSet011), [LeafSet022](https://ambientcg.com/a/LeafSet022), [LeafSet025](https://ambientcg.com/a/LeafSet025), [LeafSet029](https://ambientcg.com/a/LeafSet029), [LeafSet030](https://ambientcg.com/a/LeafSet030), [Foliage002](https://ambientcg.com/a/Foliage002), [Foliage006](https://ambientcg.com/a/Foliage006)
### street, street-util (거리 설비)
`tools/blender/kit/street.py` 와 `street_atlas.py` 로 모두 직접 만들었다. 스캔이나 남의 모델, 사진은 쓰지 않았다. 표지 그림은 도로교통법 시행규칙 별표 6 의 종류와 색, 꼴을 따라 새로 그렸고(공식 도안 파일과 하나씩 대 보지는 못했다. 횡단보도 322 의 오각형은 기억에 따른 것), 글자는 Noto Sans CJK KR(OFL 1.1)로 그림에 새겼다.
치수 근거: 시선유도봉, 갈매기표지(450 x 600, 아래끝 1.2m, 지주 50mm), 시선유도표지(반사체 지름 100, 높이 0.9m), 표지병(밑면 100~150, 높이 20 이하)은 국토교통부 [도로안전시설 설치 및 관리 지침 일부 개정](https://files-scs.pstatic.net/2023/07/16/I0GdceiJjZ/도로안전시설+설치+및+관리+지침+일부+개정.PDF). 점자블록(점 36개, 아래 지름 35, 간격 50, 선 폭 35, 간격 75)은 KS F 4561 수치를 인용한 [논문](https://koreascience.kr/article/JAKO201610254116808.pdf). A형 바리케이드 꼴은 저장소의 `photos/main-gate.jpg`(CC0).
나머지(가로등 기둥 굵기, 함체와 변압기, 소화전, 비상벨, 충전기, 제설함, 게시대, 맨홀 무늬)는 국내에서 흔한 크기로 추정했다. 학교의 특정 제품을 잰 값이 아니다.

### street-more, street-stop (거리 보충: 로드뷰 답사에서 나온 길가 시설 29종)
`tools/blender/kit/street_more.py` 와 `street_more_atlas.py` 로 모두 직접 만들었다. 스캔이나 남의 모델, 사진은 쓰지 않았고 로드뷰 화면은 눈으로만 보았다. 안내 기둥에는 정문과 동 번호, 화살표만 있고, 현수막과 게시물은 지어낸 도형과 읽히지 않는 줄이다. 학교 휘장, 상호, 실제 문구는 없다. 글자는 Noto Sans CJK KR(OFL 1.1).
치수는 카카오 로드뷰(2026-07, 08 촬영분) 여러 장에서 눈으로 잰 것이라 5~10% 어긋날 수 있다: 안전 조형물 높이 0.98(1212902651, 1213023753), 남색 안내 기둥 0.92 x 3.28(1213023035), 두 팔 가로등 5.85 와 횡단보도 조명 5.35(1213022943, 1213022980), 문꼴 현수막 게시대 폭 6.7 높이 3.56, 파란 학교 기둥 4.7(1213023435, 1213023113), 갈색 정류장 3.5 x 2.35(1213023113), 긴 게시판 4.9 x 2.05(1213022587), 원반 갓 등 3.45, 옛 가로등 2.9, 4.2, 4.25, 4.5(1212805254, 1213022756), 가스함(1213022756), 자전거 보관소와 스탠드(1213022838).
추정: 스탠드 안쪽 관중석 세 단과 의자, 보관소 안쪽 뼈대, 정류장 안 게시물과 천장 등, 충전기 화면과 선, 가스함 옆면과 뒷면, 두 팔 옛 가로등(lamp-y)의 등갓, 돌기둥의 줄눈 수, 모든 부품의 땅속 부분.

### facade (외벽 부품, `tools/blender/kit/facade.py`)
모두 코드로 만든 자체 제작이다. 상호와 로고는 없다. 표지 글(`facade-atlas.webp`)은 규정 문구만 Noto Sans CJK(SIL OFL 1.1)로, 번호 숫자는 DejaVu Sans Bold 로 그렸다.
치수 근거: 1팬 실외기 870 x 650 x 330mm([제조사 제원](https://www.lge.co.kr/product/air-conditioners/sw07ek1wes)), 연결송수구 쌍구형 65mm, 지면에서 0.5~1m([연결송수관설비](https://itwiki.kr/w/%EC%97%B0%EA%B2%B0%EC%86%A1%EC%88%98%EA%B4%80%EC%84%A4%EB%B9%84)), 가스계량기 바닥에서 1.6~2m, 지상 가스배관 황색, 고정 간격 2~3m(도시가스사업법 시행규칙 별표 7). 나머지 치수는 흔한 제품 크기로 추정했다.
자리(`facade-place.gz`)는 게임이 지은 벽 메시를 훑어 규칙으로 정했다. 동별 개수와 위치는 추정이다. 실외기, 홈통, 방범창, 노출 배관이 있다고 거리뷰 기록에 적힌 동(9, 18, 29, 52, 52-1, 75-1, 221, 906, 921, 924, 931~935)은 그 항목을 늘렸고, 2026년 로드뷰와 맞춘 동에는 기록에 없는 비상계단, 차양, 셔터를 더하지 않았다.

### in-show, in-show-old, in-show-stage (전시와 공연 실내)
`tools/blender/kit/in_show.py`, `in_stage.py`, `in_show_atlas.py` 로 모두 직접 만들었다. 남의 모델, 스캔, 사진은 쓰지 않았다.
옛 책장, 두루마리, 지도, 게시판, 액자 그림, 배너는 코드로 지어낸 것이고 읽히는 글이 없다. 그릇, 석기, 청동기, 옷, 돌사람은 종류와 크기만 흔한 유물에 맞춘 지어낸 모양이다. 치수와 근거는 `project/memory/gwanak-indoor-show.md`.

### in-lib, in-lib-lounge (도서관 실내, `tools/blender/kit/in_lib.py`)
### in-lib, in-lib-lounge, in-lib-roof (도서관 실내와 옥상정원, `tools/blender/kit/in_lib.py`)
모두 코드로 만든 자체 제작이다. 스캔이나 남의 모델, 사진은 쓰지 않았다. 나무결과 책 그림판(`in-lib-lounge-atlas.webp`)은 `in_lib_atlas.py` 가 그린 것이고 책등에 읽을 수 있는 글이 없다. 상표, 책 제목, 미술 작품은 옮기지 않았다.
- 지식문화의 전당의 의자, 화면대, 원통 등(mh-*)과 게이트, 옥상정원의 긴 의자, 난간, 나무(rf-*): 잰 치수가 아니라 흔한 규격과 앞서 본 사진 기록으로 정한 추정. 잎가지 그림판(`in-lib-roof-atlas.webp`)도 `in_lib_atlas.py` 가 셈으로 그렸다
치수와 모양의 근거(사진은 눈으로만 보고 저장하지 않았다): 관정관 8A 와 헤리티지 라운지는 설계사와 대학 누리집의 준공 사진, 책상 자리는 [좌석 배치도](http://libseat.snu.ac.kr/roomview5.asp?room_no=9), 옛 중앙도서관 책상 900 x 600 은 [구보건축 설명](https://gubo.kr/project/대신파이낸셜그룹-서울대학교-헤리티지-라운지/), 본관 창과 4층은 [서울대 소식](https://www.snu.ac.kr/snunow/snu_story?md=v&bbsidx=167156).
잰 값이 아니다. 사진의 원근과 좌석 간격으로 셈한 어림이고, 게이트 기둥(`gate-lane`), 세로 블라인드, 소지품(`it-*`)은 흔한 크기로 추정했다.
### indoor, indoor-desk, indoor-store, indoor-fix, indoor-door, indoor-small, indoor-floor (실내 공용 부품 145종)
모델은 `tools/blender/kit/indoor.py` 와 `indoor_*.py`, 그림판(`indoor*-atlas.webp`)은 `indoor_atlas.py` 로 만든 자체 제작이다. 목록과 놓는 법은 `docs/kit-indoor.md`(만들 때 새로 써진다), 점검은 `node tests/kit-indoortest.js`. 스캔이나 남의 모델, 사진은 쓰지 않았다.
- 책등은 표지 색과 읽히지 않게 뒤집은 획, 청구기호 라벨 모양만 있는 지어낸 것이다. 잡지 표지는 색면, 화면은 글자 없는 줄, 음식은 도형이다. 상호와 로고, 실제 책과 포스터는 없다. 글자는 규정 표지(소화전, 소화기, 자동심장충격기, 분리수거)와 시계 숫자뿐이고 Noto Sans CJK KR(SIL OFL 1.1)로 구웠다.
- 비상구 유도등은 달려 나가는 사람 표준 도안의 꼴을 기억에 따라 도형으로 다시 그린 것이다(공식 도안 파일과 대 보지는 못했다).
- 근거가 있는 치수: 천장 카세트 본체 840 x 288 x 840, 앞판 950 x 35 x 950([제조사 제원](https://www.lge.co.kr/system-air-conditioners/tw1000a2hl)), 옥내소화전함 1200 x 650 x 180([판매처 규격](http://www.nofire.co.kr/m/product.html?branduid=127)), LED 판등 595 x 595 와 1195 x 295([제품 규격](https://luminlighting.en.made-in-china.com/product/hOjEVPzrZRWX/China-295X295-595X595-1195X295-1195X595-40W-48W-LED-Panel-Lights-for-Office-Lighting.html)), 중앙 실험대 깊이 1500, 높이 800([가천대 구매 규격서](https://www.gachon.ac.kr/bbs/buying/357/106526/download.do)), 사무 책상 깊이 700~800, 높이 720 과 캐비닛 깊이 395~425([가구 카탈로그](https://www.fursys.com/download/catalog/office-202103/publication.pdf)), 도서관 의자 앉음 높이와 책상 높이, 1인 자리([대학도서관 가구 연구, 1984](https://koreascience.or.kr/article/JAKO198425720299138.page?lang=ko)).
- 서울대 방의 모습에서 맞춘 것(담당들이 사진으로 본 기록): 평면 강의실의 흰 상판 접이 책상과 상아색 앞가림판, 검은 메시 의자, 관정관의 흰 틀 메시 의자, 계단식 강의실의 합판 접이 의자, 긴 녹칠판, 매입 LED 막대등.
- 나머지(의자, 소파, 서가 단 간격, 게이트, 단말기, 문, 창, 작은 물건)는 국내에서 흔한 제품 크기로 추정했다. 학교의 특정 제품을 잰 값이 아니다.
### in-food, in-food-serve, in-food-dure, in-food-lounge, in-food-hall, in-food-dorm, in-food-band, in-food-stage (식당과 학생 공간, `tools/blender/kit/in_food.py`)
모두 코드로 만든 자체 제작이다. 본체는 `in_food.py`, `in_food_lounge.py`, `in_food_stage.py`, 그림판 둘(`in-food-atlas.webp` 화단 잎, `in-food-lounge-atlas.webp` 잔가지와 잎, 하운드투스와 격자 천)은 `in_food_atlas.py` 가 셈으로만 그린다. 스캔, 남의 모델, 사진, 상호와 로고는 쓰지 않았다.
- 모양과 색은 사진을 눈으로만 보고 잡았다(저장하지 않았다): [학생회관 식당](https://place.map.kakao.com/973563067), [자하연식당](https://place.map.kakao.com/16045596), [전망대 식당](https://place.map.kakao.com/27494749), 행정관 커먼즈 [라운지](https://en.snu.ac.kr/snunow/snu_media/news?md=v&bbsidx=177740)와 [렉처홀](https://www.snunews.com/news/articleView.html?idxno=35688), 생활관 라운지는 서울대뉴스 "제4회 On the Lounge" 사진, [방송 스튜디오 개관식](https://www.snu.ac.kr/about/president/news?md=v&bbsidx=121499).
- 치수는 잰 값이 아니다. 문, 기둥, 앉은 사람과 견준 어림이고, 배식대와 퇴식구, 앰프와 드럼, 스튜디오 카메라와 조명은 흔한 제품 크기로 추정했다. 36동 동아리방은 사진을 찾지 못해 다른 대학 밴드방의 모습으로 추정했다.

### in-art, in-art-upright, in-art-craft, in-art-show, in-art-gym, in-art-pool (예술과 체육 실내, `tools/blender/kit/in_art.py`, `in_craft.py`, `in_gym.py`, `in_pool.py`)
모두 코드로 만든 자체 제작이다. 스캔, 남의 모델, 사진은 쓰지 않았고 상표와 실제 작품도 없다. 그림판도 없다(색과 재질만).
사진은 눈으로만 보고 저장하지 않았다. 근거:
- in-art-pool: 볼트의 두 가지 아치와 당김대, 큰 덕트, 레인 줄과 깃발의 색, 유리 난간은 [포스코스포츠센터 시설 안내](https://spolex.snu.ac.kr/intro/intro01.php), [대학신문 2024.7](https://www.snunews.com/news/articleView.html?idxno=33285), 2024 개수 공사 준공 사진. 볼트 단면(반폭 14.6m, 높이 10.2m 타원)과 아치 사이 2.7m 는 사진 비례로 셈한 추정이다
- in-art-gym: 이동식 농구대, 탁구대, 핸드볼 골대, 트러스, 관람석 의자의 모양과 색은 [스포츠진흥원 71동 시설 예약](https://athletics.snu.ac.kr/facility/list?sc=y&facility_category_idx=7)과 [서울대뉴스 2023 학위수여식](https://www.snu.ac.kr/snunow/snu_story?md=v&bbsidx=140388). 치수는 경기 규격(백보드 1.80 x 1.05m, 링 3.05m, 탁구대 2.74 x 1.525 x 0.76m, 네트 15.25cm, 핸드볼 골문 3 x 2m)이고 받침과 트러스 두께는 추정이다
- in-art-craft: 전동 물레, 합판 선반, 이동 선반은 [서울대뉴스 도예실 기사](https://www.snu.ac.kr/snunow/snu_story?md=v&bbsidx=117965). 전기가마는 흔한 앞열기 가마의 크기로 추정했다
- in-art-show: 49동 계단참과 다섯 줄 난간은 [소와요의 49동 리모델링 안내](https://www.sowayo.kr/snu-building49-remodeling)의 중정 사진. 촬영과 인쇄 장비는 흔한 규격(추정)
- in-art, in-art-upright: 그랜드 피아노(길이 2.0m), 업라이트 피아노, 보면대, 방음문은 흔한 규격(추정). 방음문의 모양은 음악대학 누리집의 새 연습실 사진
