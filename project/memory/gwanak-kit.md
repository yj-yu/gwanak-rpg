# 관악 부품 상자(kit): 블렌더 부품과 대량 되풀이

사용자 지시(2026-12-26): "최고 디테일로 블렌더 작업을 하자", "거리의 모든 디테일을 살려보도록 하자", "object들 재활용 수준도 높이고", "모든 폰 컴퓨터에 끊김이 전혀 없도록".

적은 원본 부품을 블렌더로 정밀하게 만들고, 색과 크기만 바꿔 캠퍼스 전체에 수만 번 되풀이한다. 묶음(family) 하나는 재질 하나, 그리기 호출 하나(그림자 하나, 비치는 유리 하나)로 그려진다.

## 파일
- `tools/blender/kit/kitlib.py`: 부품 정의 도구(bpy). 모서리 닳음과 AO 를 정점에 굽고 세 단계 모양을 묶는다
- `tools/blender/kit/<묶음>.py`: 부품 만들기. 실행 `/opt/blender/venv/bin/python tools/blender/kit/<묶음>.py [부품id ...] [--nopreview]` (블렌더가 없으면 `pip install bpy==5.3.1`, 파이썬 3.13)
- `kit/<묶음>.kit.gz`: 결과. `kit/<묶음>-atlas.webp`: 그림이 필요한 묶음만. `kit/detail.webp`: 공용 표면 결(`detail.py`)
- `kit.js`: 게임 쪽 엔진(window.Kit). 사용법은 파일 머리글
- `kit-<묶음>.js`: 놓는 규칙(필요할 때), `tests/kit-<묶음>test.js`
- 놓는 규칙 없이 답사 자료(`dressing/src`)로만 놓는 묶음: `street-more`, `street-stop`(`street_more.py` 하나가 둘을 만든다). 점검 `node tests/run.js tests/street-moretest.js 출력폴더`(로드뷰와 같은 자리, 같은 방위로 찍어 준다)
- 보기: `KIT_OUT=<폴더> node tools/kitview.cjs out.jpg '{"family":"street","parts":["bollard"],"lod":0}'` (5초). 게임 없이 실제 셰이더로 찍는다. `night`, `wet`, `snow`, `wall`, `zoom`, `dir`, `eye`+`look`, `rows` 가능, 저품질은 `LOW=1`

## 부품 규칙
- 실제 치수(m). 부품 원점은 바닥 가운데(벽에 붙는 것은 벽 면 위 아래 가운데), 앞은 블렌더 -Y(게임 +Z), 위는 +Z
- 단계 셋: 0 가까이, 1 보통, 2 멀리. 윤곽, 크기, 색이 같아야 한다. 멀리 단계도 부품을 빼지 말고 단순하게
- 크기 등급별 삼각형(가까이/보통/멀리): XS 600/250/60, S 1200/500/150, M 2500/1000/300, L 7000/3000/900, XL 16000/6000/1800, HERO 90000/26000/5000. 두 배를 넘으면 빌드가 실패한다. 적을수록 좋다. 등급은 실제 크기가 아니라 필요한 만큼
- 바뀌는 거리: 지름 1m 물건은 약 12m 까지 가까이, 30m 까지 보통, 그 뒤 멀리(제곱근으로 커짐). 약 두 화소보다 작아지면 그리지 않는다
- 보이는 모서리는 2~10mm 모따기(`bevel`)를 준다. 빛이 걸리고, 닳음도 모따기 띠에 생긴다. 넓은 면에 직접 닳음을 칠하지 않는다
- 볼트, 용접 자국, 이음새, 경첩, 배수 구멍 같은 작은 것까지 넣되 0 단계에만
- 색은 실제 물건 색(sRGB). 때와 빛바램은 셰이더가 얹으므로 새것 색으로 준다
- `color="@#rrggbb"` 면은 놓을 때 준 색 `c` 를 곱한다
- 늘어나는 부품: `@part(id, stretch="x"|"xy"|"xyz")` + `b.anchor(x,z,y)`. 두께는 그대로이고 길이만 늘어난다. 난간, 창틀, 홈통, 벽판은 이걸로 만들어 종류를 줄인다
- 글자와 그림은 `mat="sign"` 이나 `"photo"` + `uv`, 묶음 아틀라스. 상호, 로고, 실제 포스터, 얼굴, 번호판은 쓰지 않는다. 문구는 지어내거나 규정 표지 문구만
- 재질 이름은 kitlib.py 의 MATS. 새 재질이 필요하면 kit.js TABLE 과 함께 맨 뒤에 덧붙인다

## 놓기 규칙
- `const b=Kit.batch("street"); b.put("bollard",x,y,z,{yaw,s,size,c,age,tilt}); b.done()`. y 는 `Roads.surfaceH(x,z)`(길) 또는 `Roads.groundHeight(x,z)`(땅)
- 난수는 자리에서 뽑은 해시로(새로고침해도 같게). 나란한 물건도 방향 1~2도, 기울기 0.5도 안쪽, age 를 조금씩 다르게
- 차도, 횡단보도, 건물, 출입구 앞, 보행로 가운데, 물 위에 놓지 않는다(`Streetscape.ok`, `Roads.isRoad`, `__g.buildingAt`)
- 한 번에 많이 놓을 때는 `BuildQueue` 나 몇 밀리초씩 나눠서. 한 프레임에 8ms 를 넘기지 않는다
- 옛 모양을 바꿔 끼울 때는 자리 규칙과 충돌은 그대로 두고 그리는 것만 kit 로 돌린다. `Kit.load()` 가 null 이면(옛 기기, ?kit=0) 옛 모양을 그린다

## 근거와 라이선스
- 거리뷰와 위성사진은 눈으로 대조만 한다. 텍스처로 쓰거나 저장소에 넣지 않는다
- 스캔 모델과 텍스처는 CC0 만(Poly Haven, ambientCG). `kit/SOURCES.md` 에 적는다. 원본 파일은 저장소에 넣지 않는다
- koreaworld-rpg(KO-OP) 에서 가져온 모델은 CC-BY-SA-4.0, 코드는 AGPL-3.0-or-later. 가져오면 `kit/SOURCES.md` 에 "KO-OP (yj-yu/koreaworld-rpg)" 를 적는다

## 단단한 것들 (solids.js, 2027-01-01)
- 사용자: "자동차나 가로수 고체 처리", "울타리나 철창 등 이런건 통과를 못해야지". 걷기, 킥보드, 운전이 세워 둔 차, 나무, 담, 울타리, 철망, 난간, 기둥, 벤치에 막힌다.
- 부품 상자에 놓은 것은 저절로 막힌다(rail, street, yard, 생울타리, 바위). 바닥에서 0.35~1.55m 사이에 면이 있는 칸만 막으므로 정류장이나 게이트 밑은 지나간다. 지나가게 둘 부품은 solids.js 의 SKIP 에 적는다.
- 부품 상자 밖에서 울타리를 그리면 `(window.SolidLines||=[]).push([x0,z0,x1,z1,높이])` 한 줄을 같이 적는다.
- 길 찾아 걷다 0.7초 못 나아가면 1.3초 통과시킨다. 점검 `tests/solidstest.js`(난간이 다 설 때까지 기다려 15분쯤 걸림).
