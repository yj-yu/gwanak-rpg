# kit 자료 출처

## detail.webp (공용 표면 결)
`tools/blender/kit/detail.py` 가 만든다. 칠, 아연 도금, 결가공 금속, 고운 면, 주물, 뿜칠, 닳음 지도는 코드로 만들었다.
나머지는 ambientCG 재질(모두 [CC0 1.0](https://docs.ambientcg.com/license/))을 줄인 것이다.
[Concrete048](https://ambientcg.com/a/Concrete048), [Granite002A](https://ambientcg.com/a/Granite002A), [Bricks092](https://ambientcg.com/a/Bricks092), [Wood066](https://ambientcg.com/a/Wood066), [Asphalt010](https://ambientcg.com/a/Asphalt010), [Rock030](https://ambientcg.com/a/Rock030), [Ground048](https://ambientcg.com/a/Ground048), [Bark012](https://ambientcg.com/a/Bark012), [Rust004](https://ambientcg.com/a/Rust004), [Moss002](https://ambientcg.com/a/Moss002)

## 부품 모델
`tools/blender/kit/*.py` 로 만든 자체 제작이다. 스캔이나 다른 저장소에서 온 것은 묶음 이름과 함께 아래에 적는다.

### street, street-util (거리 설비)
`tools/blender/kit/street.py` 와 `street_atlas.py` 로 모두 직접 만들었다. 스캔이나 남의 모델, 사진은 쓰지 않았다. 표지 그림은 도로교통법 시행규칙 별표 6 의 종류와 색, 꼴을 따라 새로 그렸고(공식 도안 파일과 하나씩 대 보지는 못했다. 횡단보도 322 의 오각형은 기억에 따른 것), 글자는 Noto Sans CJK KR(OFL 1.1)로 그림에 새겼다.
치수 근거: 시선유도봉, 갈매기표지(450 x 600, 아래끝 1.2m, 지주 50mm), 시선유도표지(반사체 지름 100, 높이 0.9m), 표지병(밑면 100~150, 높이 20 이하)은 국토교통부 [도로안전시설 설치 및 관리 지침 일부 개정](https://files-scs.pstatic.net/2023/07/16/I0GdceiJjZ/도로안전시설+설치+및+관리+지침+일부+개정.PDF). 점자블록(점 36개, 아래 지름 35, 간격 50, 선 폭 35, 간격 75)은 KS F 4561 수치를 인용한 [논문](https://koreascience.kr/article/JAKO201610254116808.pdf). A형 바리케이드 꼴은 저장소의 `photos/main-gate.jpg`(CC0).
나머지(가로등 기둥 굵기, 함체와 변압기, 소화전, 비상벨, 충전기, 제설함, 게시대, 맨홀 무늬)는 국내에서 흔한 크기로 추정했다. 학교의 특정 제품을 잰 값이 아니다.
