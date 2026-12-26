# 나무 자료 출처 (trees/, trees.js, tree-grow.js)

만드는 도구는 `tools/trees/` 에 있다. 원본 사진과 스캔은 저장소에 넣지 않았다.

## trees.bin.gz (뼈대 32그루)
- `zelk-a`, `ginkgo-a`, `ginkgo-b`(변형), `plane-a`, `plane-b`(변형): [KO-OP](https://github.com/yj-yu/koreaworld-rpg) `public/models/street-trees.bin`, CC-BY-SA-4.0. 원본은 [bikenyc](https://bikenyc.netlify.app)이 재사용을 허락하고 공개한 나무 파일이다. 느티나무 뼈대는 같은 과의 느릅나무로 대신한 것이다
- `pine-*`: KO-OP `scripts/pack-street-trees.mjs` 의 적송 짓는 법(AGPL-3.0-or-later)을 고쳐 다섯 그루를 새로 키웠다
- 나머지(느티 둘, 벚 셋, 단풍, 참나무, 목련, 버들, 전나무, 메타세쿼이아, 칠엽수, 배롱나무, 다듬은 향나무): `tools/trees/skeletons.mjs` 로 직접 키웠다. 키, 폭, 가지 꼴은 눈대중이다
- 이 파일 전체는 CC-BY-SA-4.0, 표기는 "KO-OP (yj-yu/koreaworld-rpg), bikenyc, gwanak-rpg"

## tree-grow.js (키우는 코드)
KO-OP `public/props-ext/tree-grow.js`(AGPL-3.0-or-later, 원본 bikenyc)를 고쳐 썼다. `koop/NOTICE.txt`, `koop/LICENSE.txt` 를 같이 둔다.

## sprays.webp, sprays-s.webp (잔가지 30칸)
`tools/trees/sprays.py` 가 낱잎을 잔가지에 붙여 찍은 회색조 그림이다. 색은 게임이 입힌다.
- 낱잎 사진: ambientCG, Lennart Demes, [CC0 1.0](https://docs.ambientcg.com/license/). [LeafSet001](https://ambientcg.com/a/LeafSet001)(느티), [LeafSet003](https://ambientcg.com/a/LeafSet003)과 [LeafSet014](https://ambientcg.com/a/LeafSet014)(벚), [LeafSet010](https://ambientcg.com/a/LeafSet010)(양버즘 두 칸), [LeafSet013](https://ambientcg.com/a/LeafSet013)(버들), [LeafSet016](https://ambientcg.com/a/LeafSet016)(참나무), [LeafSet022](https://ambientcg.com/a/LeafSet022)(목련), [LeafSet005](https://ambientcg.com/a/LeafSet005)(칠엽수. 작은 잎 하나를 거꿀달걀꼴로 늘여 일곱 장씩 모았다), [LeafSet002](https://ambientcg.com/a/LeafSet002)(배롱나무)
- 은행잎, 단풍잎, 벚꽃, 목련꽃, 칠엽수 꽃대, 배롱나무 꽃, 솔잎, 향나무 비늘잎, 전나무와 메타세쿼이아 바늘잎, 겨울 가지는 같은 도구가 그렸다

## barks.webp, barks-s.webp (껍질 8겹)
`tools/trees/barks.py` 가 밝기, 색 섞임, 기울기로 나눠 담은 회색조 그림이다.
- Poly Haven, [CC0](https://polyhaven.com/license): [japanese_zelkova_bark](https://polyhaven.com/a/japanese_zelkova_bark), [sakura_bark](https://polyhaven.com/a/sakura_bark), [bark_willow_02](https://polyhaven.com/a/bark_willow_02), [metasequoia_bark](https://polyhaven.com/a/metasequoia_bark), [trident_maple_bark](https://polyhaven.com/a/trident_maple_bark)(Charlotte Baglioni), [pine_bark](https://polyhaven.com/a/pine_bark)(Dimitrios Savva)
- 은행과 버즘 껍질: KO-OP `public/textures/bark_gink.webp`, `bark_plan.webp`(원본 ambientCG CC0, bikenyc)
