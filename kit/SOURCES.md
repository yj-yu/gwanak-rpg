# kit 자료 출처

## detail.webp (공용 표면 결)
`tools/blender/kit/detail.py` 가 만든다. 칠, 아연 도금, 결가공 금속, 고운 면, 주물, 뿜칠, 닳음 지도는 코드로 만들었다.
나머지는 ambientCG 재질(모두 [CC0 1.0](https://docs.ambientcg.com/license/))을 줄인 것이다.
[Concrete048](https://ambientcg.com/a/Concrete048), [Granite002A](https://ambientcg.com/a/Granite002A), [Bricks092](https://ambientcg.com/a/Bricks092), [Wood066](https://ambientcg.com/a/Wood066), [Asphalt010](https://ambientcg.com/a/Asphalt010), [Rock030](https://ambientcg.com/a/Rock030), [Ground048](https://ambientcg.com/a/Ground048), [Bark012](https://ambientcg.com/a/Bark012), [Rust004](https://ambientcg.com/a/Rust004), [Moss002](https://ambientcg.com/a/Moss002)

## 부품 모델
`tools/blender/kit/*.py` 로 만든 자체 제작이다. 스캔이나 다른 저장소에서 온 것은 묶음 이름과 함께 아래에 적는다.

### facade (외벽 부품, `tools/blender/kit/facade.py`)
모두 코드로 만든 자체 제작이다. 상호와 로고는 없다. 표지 글(`facade-atlas.webp`)은 규정 문구만 Noto Sans CJK(SIL OFL 1.1)로, 번호 숫자는 DejaVu Sans Bold 로 그렸다.
치수 근거: 1팬 실외기 870 x 650 x 330mm([제조사 제원](https://www.lge.co.kr/product/air-conditioners/sw07ek1wes)), 연결송수구 쌍구형 65mm, 지면에서 0.5~1m([연결송수관설비](https://itwiki.kr/w/%EC%97%B0%EA%B2%B0%EC%86%A1%EC%88%98%EA%B4%80%EC%84%A4%EB%B9%84)), 가스계량기 바닥에서 1.6~2m, 지상 가스배관 황색, 고정 간격 2~3m(도시가스사업법 시행규칙 별표 7). 나머지 치수는 흔한 제품 크기로 추정했다.
자리(`facade-place.gz`)는 게임이 지은 벽 메시를 훑어 규칙으로 정했다. 동별 개수와 위치는 추정이다. 실외기, 홈통, 방범창, 노출 배관이 있다고 거리뷰 기록에 적힌 동(9, 18, 29, 52, 52-1, 75-1, 221, 906, 921, 924, 931~935)은 그 항목을 늘렸고, 2026년 로드뷰와 맞춘 동에는 기록에 없는 비상계단, 차양, 셔터를 더하지 않았다.
