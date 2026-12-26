# 관악캠퍼스와 주변 산의 자료

| 게임 자료 | 원자료 | 게임에서 사용하는 범위 |
| --- | --- | --- |
| `gwanak-mountain-v3.bin.gz` | 서울특별시·국토지리정보원 1:5,000 등고선과 표고점. 서울 열린데이터광장 OA-22241의 2025-03-20·2023-12-26 배포 파일, Copernicus GLO-30 보간 | 캠퍼스 경계에서 사방 3 km까지 약 8.12 × 8.93 km의 산악 지형. 연주대·삼성산 능선과 계곡의 높이에 사용한다. [서울시 경사도 원자료, 이용허락범위 제한 없음](https://data.seoul.go.kr/dataList/OA-22241/F/1/datasetView.do) |
| `gwanak-landcover.png` | ESA WorldCover 2021 v200, N36E126 10 m 타일 | 산악 지형의 1,103 × 969셀 토지피복. 원본 분류값을 보존하고 화면에서는 종류별로 경계를 보간한다. [원자료](https://doi.org/10.5281/zenodo.7254221) |
| `gwanak-relief.bin` | Copernicus DEM GLO-30 Public, 2021 배포본, N37E126·N37E127 타일 | 캠퍼스 경계에서 바깥쪽 26.24 km까지 지표의 높이. 관악산·삼성산에서 서울 북쪽의 먼 산까지 이어진다. [제품 설명과 이용 조건](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) · [배포 타일](https://registry.opendata.aws/copernicus-dem/) |
| `gwanak-sentinel.jpg`, `gwanak-sentinel-small.jpg`, `campus-sentinel.jpg` | Sentinel-2B Level-2A 자연색 10 m 영상, 타일 52SCG, 2025년 4월 26일(구름 0.01%) | 게임 원점에 맞게 재투영한 약 18.76 × 19.57 km 영상. 교내와 외부의 바위·수목·도시가 같은 날짜, 같은 좌표의 색을 쓴다. 작은 외부 영상은 낮음 품질에서 사용한다. [관측 장면 및 원본 TCI/SCL](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_52SCG_20250426_0_L2A) · [Sentinel 데이터 이용 조건](https://ewds.climate.copernicus.eu/licences/ec-sentinel) |
| `gwanak-ecology.webp`, `gwanak-ecology-small.webp` | Sentinel-2 Level-2A 근적외, 적색 10 m 밴드(2025-03-14, 03-22, 06-22, 07-10)와 위의 산악 표고 | 산악 지형과 같은 범위의 1,024 × 1,126 자료. R 바위와 맨땅(잎이 무성한 여름의 낮은 NDVI), G 하늘 트임(16방향 지평각과 능선 곡률), B 늘푸른나무(잎이 나기 전 3월의 NDVI). 소나무와 참나무류의 분포, 암릉, 골짜기 그늘에 쓴다. 작은 파일은 낮음 품질에서 쓴다. [관측 장면 목록](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a) |
| `campus-landcover.png` | ESA WorldCover 2021 v200, N36E126 10 m 타일 | 캠퍼스 범위를 288 × 318픽셀로 잘라낸 토지피복 분류. 각 픽셀에 원래의 수목·초지·나지·시가지 등 분류 번호를 보존한다. [데이터 및 저자](https://doi.org/10.5281/zenodo.7254221) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

## 관악산의 높이

서울시가 공개한 2025년 파일의 `N3L_F001.CONT` 등고선과 `N3P_F002.NUME` 표고점에서 높이(m)를 읽는다. 두 레이어의 `HEIGHT`에 같은 값이 담겨 있다. 관악산의 주곡선은 5 m 간격이다. 서울시 경계에서 끝나는 선은 같은 데이터셋의 2023년 파일에 있는 인접 도엽으로 보완했다. 배포일과 실제 현장 관측일 사이에는 차이가 있다. 수평 좌표계는 Korean 1985 / Modified Central Belt(EPSG:5174)이며, 원자료에 별도의 수직 좌표계 코드는 기재되어 있지 않다. [서울 열린데이터광장](https://data.seoul.go.kr/dataList/OA-22241/F/1/datasetView.do)

등고선을 약 6 m마다 추출한 587,503개 지점과 공식 표고점 3,802개를 삼각분할했다. 관측점에서 28 m 이상 떨어진 빈 곳은 Copernicus의 약 30 m 격자 지표고를 주변 관측점의 높이 차이에 맞춰 보간했다. 이 DSM에는 나무와 구조물의 높이가 포함된다. 일반 사면은 게임 안에서 약 8 m 간격으로 표면을 샘플링했다. 정상 일대의 급한 능선에서는 인접 측량점 48개로 국소 박판 스플라인(thin-plate spline)을 적합하고 1.6 m 간격으로 굴곡을 확인했다. 등고선 사이의 보정 폭은 주곡선 간격의 절반인 2.5 m 이내로 제한했으며 정상부의 등고선 정점과 표고점은 원래 높이를 유지한다. 원거리 지형은 캠퍼스에서 3 km 떨어진 720개 연결점에서 기존 위성 표고와 맞물린다.

교내 건물·진입로는 서울시 2025년 배포본의 등고선과 표고점 사이를 삼각 보간했다. 기존 교내 격자는 동서 약 12 m, 남북 약 16 m 간격이다. 가장 가까운 측량점이 45~110 m 떨어진 곳에서는 기존 지표고와 점진적으로 섞고, 교내 지도 경계에서 60 m 안쪽까지는 바깥 지형과 맞물리게 했다. 교내와 산 사이의 연결부는 같은 경계 높이를 사용한다. 산악 지면은 355,866개 정밀 삼각형으로 구성한다. 렌더링할 때는 340개 구역의 거리와 시야에 따라 원거리용 68,464개 삼각형과 전환한다. 표고값은 해발 m, 엔진의 Y 원점은 해발 40 m다. [기존 교내 Mapzen 높이 자료](https://registry.opendata.aws/terrain-tiles/)

기상레이더 지점(동경 126.963898°, 북위 37.444470°) 원자료 표고는 632.23 m다. 북쪽의 공개 정상석 자리는 별개의 바위다. 두 곳 사이의 안부까지 등고선을 따라 복원했다. 경계에서 3 km 이후의 원경은 GLO-30 원본 격자를 4점 보간해 해발 0.1 m 단위로 저장했다. 가장 멀리 있는 고리 간격은 480 m다. 자연색 위성영상의 바깥에는 대기 원근에 맞춘 단색을 사용한다. [서울시 정상석·기상관측소 안내](https://mediahub.seoul.go.kr/archives/2007190)

## 숲과 먼 동네의 표현

4월 말 영상에서는 새잎이 난 참나무류(선형 반사율 중앙값 0.034, 0.084, 0.032)와 소나무(0.030, 0.055, 0.026), 화강암이 색으로 나뉜다. 게임은 이 비율을 봄 색의 기준으로 삼고, 여름, 가을, 겨울 색은 추정값을 쓴다. NDVI 문턱(소나무 0.30~0.54, 바위 0.38~0.80)도 눈으로 맞춘 값이며 현장 수종 조사가 아니다. 나무 한 그루의 자리와 수관 모양은 잡음으로 만든다.

`mountain-horizon.js`는 OSM 윤곽이 없는 시가지 화소(WorldCover 50)에 상자 건물을 놓는다. 위치, 높이, 방향, 색은 모두 추정이다. 실제 건물 자료로 쓰지 않는다.

## 재생성

저장소 루트에서 아래 명령을 실행한다. 서울시 원본 ZIP 두 개의 SHA-256을 확인하고, 해당 지역의 등고선과 세계 토지피복을 읽어 게임 자료를 생성한다. 배포용 산악 지형은 Zopfli로 gzip 압축한다. 게임은 저장소에 포함된 결과물을 읽는다. v3는 정점 좌표의 같은 위치 바이트를 모으고 삼각형의 공통 모서리를 참조해 좌표와 인덱스 순서를 그대로 복원한다. 기존 오프라인 설치와 열린 탭을 위해 이전 `gwanak-mountain.bin.gz`도 제공한다.

```sh
python -m pip install numpy scipy pyshp pyproj rasterio Pillow meshoptimizer zopfli==0.4.3
python tools/build_surrounding_terrain.py --cache /tmp/gwanak-relief
python tools/build_landcover.py
python tools/build_mountain_ecology.py
python tools/build_mountain_terrain.py --cache /tmp/gwanak-relief
```

## 출처 표기

Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

Contains modified Copernicus Sentinel data (2025).

© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021). [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

등산로의 위치와 폭은 게임의 OpenStreetMap 보행선에서 가져왔다. 근거리 흙과 자갈의 표면 무늬에는 Rob Tuytel과 Rico Cilliers의 촬영 기반 재질을 512px로 줄여 사용했다. 원본 한 타일이 지면 3.2m에 대응한다. [Forest Ground 04 · Poly Haven, CC0](https://polyhaven.com/a/forest_ground_04)

산길의 목재 데크에는 Rob Tuytel의 Wooden Rough Planks, 암반에는 Dimitrios Savva와 Rico Cilliers의 Rock Boulder Dry를 사용했다. 두 재질 모두 게임에서 쓸 수 있게 채도를 조절하고 512픽셀로 줄였다. [데크 원본](https://polyhaven.com/a/wooden_rough_planks) · [암반 원본](https://polyhaven.com/a/rock_boulder_dry) · [Poly Haven CC0](https://polyhaven.com/license)

연주대 정상석 앞면에는 김경나(金曔那)가 2007년 10월 12일에 촬영한 사진을 사용했다. 사진 속 바위와 글씨가 모델 앞면에 맞도록 윤곽을 따고 텍스처 좌표를 조정했다. 사진과 이를 사용한 정상석 앞면에는 CC BY-SA 3.0이 적용된다. [정상석 원본 사진](https://commons.wikimedia.org/wiki/File:Yeonjudae_top.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)

## 서울대 쪽 산책로

캠퍼스 경계 안의 관악산 계곡길, 서울대 공대 계곡길, 자운암 능선길은 기존 코스와 시설을 따른다. 경계 밖에 보이는 산책로와 하천은 OpenStreetMap 선형을 실측 지형에 맞춰 그린다. 연구소 들머리에서 연주샘을 지나는 계곡길과 자운암 국기봉으로 이어지는 능선길을 답사 GPX와 대조했다. [선형 자료, 답사 GPX와 재생성 방법](trail-sources/README.md)

도림천과 지류 다섯 구간의 개수로는 OpenStreetMap 중심선을 사용한다. 물에 젖은 폭, 노출된 자갈과 개별 돌의 위치는 시각적으로 재현한 값이다. [OpenStreetMap 기여자 및 ODbL](https://www.openstreetmap.org/copyright)
