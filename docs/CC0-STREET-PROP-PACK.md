# 공용 거리 소품 재사용·경량화 (검증 후보)
기준 main 3be1248e. Blender 실행 파일과 로컬 GitHub 네트워크가 없어 Blender에서 만들었다고 주장하지 않는다.
- assets.js: vendGeo/rackGeo/binGeo/benchGeo/lampGeo, 쉼터 buildShelter, manifest의 nature sign/traffic-light 등. 시작 시 GLTFLoader로 로드하며 절차 기하 및 인스턴스 사용.
- streetscape.js: tall/short 등, 볼라드, 안내 표지 아틀라스, 거치대, 쓰레기통, 정류장, 가드레일, 출입구 소품. 거리 기반 인스턴스 수 조절 및 모바일 저품질 경로가 이미 있음.
- models/cc0/library.json 및 asset-lib.js: 벤치 2종/거치대/쓰레기통/책/커피/천막/파라솔, 지연 로드·공유 Lambert 재질·InstancedMesh·거리 숨김. roads.js에 배수구와 연석, npc-art.js에 카메라·우산 구현 존재. 실제 신규 거리 소품은 Mapillary 사진 검토 전 확정하지 않음. 로봇 및 탈것 담당 제외.
- 이번 팩은 기존 GLB 4개만 같은 경로에서 갱신. 원래 위치, 인덱스, 정점색, 재질, 노드, 크기 및 삼각형 수를 유지. 정규화된 signed SHORT NORMAL(8-byte stride) 및 KHR_mesh_quantization 사용. 각 성분 오차 1/32767 이하. 1개 정점색 재질, 텍스처 0장, 단위 m, y=0 바닥, +Y 위, +Z 앞, x=z=0 중심. 원본 출처/CC0 표기는 library.json/CREDITS.txt 그대로. 새 모델·배치·충돌·길찾기 변경 없음. LOD는 기존 AssetLib far/near와 인스턴싱을 그대로 사용(새 LOD 메시 없음).
- 실제 바이너리 검사: bench_wood: 12404→11048 bytes, 160 tris, 최대 normal error 1.523e-5; bench_park: 4512→4184 bytes, 44 tris, 최대 normal error 7.155e-6; bike_rack: 31620→27804 bytes, 492 tris, 최대 normal error 1.526e-5; trash_bin: 5048→4668 bytes, 68 tris, 최대 normal error 1.526e-5.
- 재현: node tools/compact-street-props.cjs --check 3be1248ea16f114e1e624a94ac855c4a93725294. 실제 게임 브라우저에서 기존 tests/assetlibtest.js의 동일 카메라 스크린샷을 base와 후보 브랜치 각각 실행하여 비교, 4개 GLB 로더 및 모바일/배치 확인 후 병합. 아직 미실행. 원본 모델 빌더 재실행 후 경량화 스크립트 재적용.

## 2026-12-02 재검증
- 이전 PR #37은 Ubuntu 26.04에서 Playwright 1.51.1 의존성 설치에 실패하여 종료. 최신 main의 4개 원본 GLB와 library.json blob SHA가 당시 기준과 동일함을 확인하고 후보 바이너리를 재사용했다.
- Ubuntu 24.04 고정, desktop 및 touch/mobile 에뮬레이션 각각 동일 모델 WebGL A/B 픽셀 비교 및 스크린샷, 기존 월드 AssetLib 테스트를 실행한다. 실제 브라우저 확인 전 병합하지 않는다. 모바일 실기기 검증은 별도.

## 2026-12-02 검증 완료
- Actions 46707435797의 Node 구조 검사, Chromium desktop 및 touch/mobile 에뮬레이션 A/B, 기존 AssetLib 월드 검사가 성공했다.
- 아티팩트 15520442811의 16개 PNG(4개 모델 × 전후 × desktop/mobile)를 직접 확인하고 Pillow RGB 픽셀 비교를 실행했다. 각 480×360 이미지에서 벤치 목재 모델만 1픽셀 1단계 차이, 나머지 3개 모델 완전 일치. 월드 스크린샷은 후보의 실제 게임 렌더링을 확인한 것으로 전체 월드의 base 대비 픽셀 비교는 아니다.
- main에 병합 직전 원본 4개 GLB와 library.json, assets.js, gltf-loader.js, asset-lib.js가 검증 기준과 같음을 확인. PR #50 squash 5a7ae32로 반영. 실기기/실측 FPS 및 전체 월드 전후 비교는 미완료.
