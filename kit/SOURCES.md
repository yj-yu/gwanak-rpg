# kit 자료 출처

## detail.webp (공용 표면 결)
`tools/blender/kit/detail.py` 가 만든다. 칠, 아연 도금, 결가공 금속, 고운 면, 주물, 뿜칠, 닳음 지도는 코드로 만들었다.
나머지는 ambientCG 재질(모두 [CC0 1.0](https://docs.ambientcg.com/license/))을 줄인 것이다.
[Concrete048](https://ambientcg.com/a/Concrete048), [Granite002A](https://ambientcg.com/a/Granite002A), [Bricks092](https://ambientcg.com/a/Bricks092), [Wood066](https://ambientcg.com/a/Wood066), [Asphalt010](https://ambientcg.com/a/Asphalt010), [Rock030](https://ambientcg.com/a/Rock030), [Ground048](https://ambientcg.com/a/Ground048), [Bark012](https://ambientcg.com/a/Bark012), [Rust004](https://ambientcg.com/a/Rust004), [Moss002](https://ambientcg.com/a/Moss002)

## 부품 모델
`tools/blender/kit/*.py` 로 만든 자체 제작이다. 스캔이나 다른 저장소에서 온 것은 묶음 이름과 함께 아래에 적는다.

### rail (난간, 울타리, 옹벽, 계단, 경계석, 측구)
`tools/blender/kit/rail.py` 로 만들었다. 자연석 쌓기 부품 셋만 Poly Haven 스캔([CC0](https://polyhaven.com/license))을 줄여 쓴다:
[boulder_01](https://polyhaven.com/a/boulder_01)(boulder-a), [namaqualand_boulder_05](https://polyhaven.com/a/namaqualand_boulder_05)(boulder-b), [namaqualand_boulder_04](https://polyhaven.com/a/namaqualand_boulder_04)(boulder-c)

### yard, yard-green, yard-ride, yard-moto, yard-booth (건물 앞과 마당 물건)
모델은 `tools/blender/kit/yard.py`, 그림판(`yard-atlas.webp`, `yard-green-atlas.webp`, `yard-booth-atlas.webp`)은 `tools/blender/kit/yard_atlas.py` 로 만든 자체 제작이다. 치수는 국내에서 흔한 규격을 따른 추정이다.
- 게시판 종이와 안내문은 지어낸 문구다. 실제 단체, 상호, 사람 이름은 없다. 글꼴은 Noto Sans CJK KR(SIL OFL 1.1)을 그림으로 구웠다.
- 종합 안내도의 지도 그림은 `campus.json`(© OpenStreetMap contributors, ODbL)에서 그렸다.
- 화분 잎은 `tex/dress-leaf.webp`(ambientCG [LeafSet009](https://ambientcg.com/a/LeafSet009), CC0)에서 잘랐다.
- `yard-spots.json` 은 놓을 자리 목록이다. `tools/blender/kit/yard_plan.js` 가 게임 안에서 땅 높이를 재며 고른다. 자전거 거치대 자리는 `shared-parking.json` 을 따른다.
- `cars.kit.gz`, `cars-lo.kit.gz`, `cars-big.kit.gz`, `cars-big-lo.kit.gz`(자동차): 모두 자체 제작(`tools/blender/kit/cars.py`). 차급의 평균 치수로 새로 그렸고 상표, 엠블럼, 번호판 글자가 없다. 밖에서 가져온 모델이나 사진은 없다.
