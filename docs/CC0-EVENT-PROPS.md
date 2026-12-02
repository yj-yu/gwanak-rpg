# 캠퍼스 행사 공용 GLB 팩 경량화

기준 fe7dc005e2d48407ac1bcba3c3a8664b20ce478d. 이전 PR #50의 normal 양자화를 기존 행사 소품 5종에 적용한다. 새 배치/거리 외형/충돌/길찾기를 변경하지 않는다. Blender 제작이 아니라 기존 유효 GLB의 바이너리 최적화다.

- 현재 구현: assets.js의 vendGeo/rackGeo/binGeo/benchGeo/lampGeo 및 buildShelter; streetscape의 볼라드/표지판/정류장; models/manifest.json의 Kenney 및 기존 모델; AssetLib의 벤치/거치대/쓰레기통/행사 소품. 중복 제작하지 않는다.
- 기존 공용 라이브러리 아래 5종: 단위 m, 바닥 y=0, 중심 x=z=0, +Y 위, +Z 앞. 기존 원점/정점 위치/정점색/인덱스/재질/노드 동일. 정점색 재질 1개, 텍스처 없음(해상도 해당 없음). 라이선스 CC0-1.0, 출처/저자/크기는 library.json 및 CREDITS.txt 유지.
- 기존 AssetLib 공유 Lambert 재질, 지연 로딩, 인스턴싱, far/near 거리 숨김을 유지. 새 LOD 메시나 실측 FPS 향상을 주장하지 않는다. 지도 배치, 길찾기, 로봇은 변경하지 않는다.

|ID|출처|삼각형|bytes 전→후|
|---|---|---:|---:|
|stall|Kenney Fantasy Town Kit 2.0|540|32240 → 28376|
|canopy|관악 RPG 직접 제작(코드 도형)|168|11748 → 10492|
|parasol|관악 RPG 직접 제작(코드 도형)|148|10676 → 9548|
|banner_frame|관악 RPG 직접 제작(코드 도형)|84|6324 → 5772|
|tent|Low Poly Camping Assets (Saraskau)|1544|71332 → 62744|

합계 132320 → 116932 bytes (15388 절약), 2484 triangles 유지. NORMAL만 KHR_mesh_quantization normalized SHORT, 8-byte stride. 기존 검증 함수로 실제 바이너리 5종 구조/바이트/오차 검증 통과(최대 성분 오차 0.0000152593).

재현: `node tools/compact-event-props.cjs --check fe7dc005e2d48407ac1bcba3c3a8664b20ce478d`. 원본 라이브러리 빌더 재실행 후에는 `node tools/compact-event-props.cjs` 재적용. CI에서 실제 Chromium desktop 및 touch/mobile 에뮬레이션 WebGL A/B 픽셀 비교, 전후 PNG, 기존 월드 AssetLib 로딩 검증. CI 및 PNG 확인 전 main 병합 금지. 실기기 FPS는 별도.
