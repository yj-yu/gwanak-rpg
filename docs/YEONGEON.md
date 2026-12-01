# 연건캠퍼스 파일럿 / Yeongeon pilot

2026-12-01. 독립 페이지 `regions/yeongeon/index.html`에서 WASD/방향키 또는 터치로 산책하고 E로 가까운 시설의 가상 방문 도장을 받는다. 관악 저장 및 네트워크에는 접근하지 않는다. 도장은 현재 탭의 독립 sessionStorage 키에만 보관되어 재방문 시 유지된다. 관악 저장에는 합치지 않는다. 정상 복귀는 가상 정류장에서 E를 누르며, 로딩/렌더링 오류 시 복구 링크가 열린다. 복귀는 일반 페이지 전환이다. 실제 관악 출발 위치 복귀는 아직 없다.

## 자료 구분
- 기관 이름/건물 번호: [의과대학 캠퍼스맵](https://medicine.snu.ac.kr/fnt/contactMap.do), [서울대 연건캠퍼스](https://snu.ac.kr/about/multicampus/yongon), [치의학대학원 찾아오시는 길](https://dentemp.snu.ac.kr/intro/map/).
- **현재 시제품 배치와 높이, 도로, 외벽, 조경은 합성 예시**. 실제 좌표나 사진 관찰이 아니다. 실제 OSM 데이터와 연결하기 전까지 현실화 완료로 표시하지 않는다.
- 개발 전용 OSM/Mapillary 수집 도구 `tools/yeongeon_evidence.py`. 실제 자료는 아직 수집하지 못했다. OSM way 외곽선과 도로 위주이며 relation/multipolygon, 높이, 건물 번호 매핑은 미구현. OSM 저작자 표시와 ODbL은 실데이터가 게임에 들어올 때 유지한다.
- Mapillary [공식 API 문서](https://www.mapillary.com/developer/api-documentation/)는 현재 로그인 요구 화면만 접근됐다. [공식 문서를 정리한 계약 요약](https://github.com/survos/mapillary/blob/main/docs/api-contract.md) 및 [Mapillary 팀의 bbox/필드 설명](https://forum.mapillary.com/t/feedback-wanted-new-quality-score-field-on-mapillary-images-and-sequences/10397) 참고. bbox와 OAuth 헤더로 요청. 실제 토큰 테스트는 미실행. 기존 관악 수집기는 건드리지 않았다.
- 후보 선별은 기존 거리/방향 평가를 사용하며 날짜는 점수 동률에서 최신 우선, 시퀀스당 3개, 건물당 12개 제한. bbox limit 도달 건수를 남긴다. 사진 가시성, 품질, 외관은 확인하지 않는다. 원본 사진은 저장하거나 게임에 포함하지 않는다.

## 재현
```sh
node --check regions/yeongeon/preview.mjs
node tests/yeongeon-layouttest.mjs
python tools/test_yeongeon_evidence.py
# 개발 환경에서만, MAPILLARY_TOKEN은 환경/Actions Secret에서 주입
mkdir -p /tmp/yeongeon
python tools/yeongeon_evidence.py --fetch-osm --osm /tmp/yeongeon/osm.json --geometry /tmp/yeongeon/geometry.json --dry-run
python tools/yeongeon_evidence.py --osm /tmp/yeongeon/osm.json --geometry /tmp/yeongeon/geometry.json --evidence /tmp/yeongeon/candidates.json
```
메타데이터는 사진 증거가 아니다. 실제 이미지 확인 후에만 ID/촬영 날짜/관찰 항목/위치/불확실성을 별도 기록한다. [Mapillary 이미지 라이선스](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data)를 확인하며 얼굴/번호판을 저장하지 않는다.

## 통합 순서
1. 관악의 `window.__g.nearStop()` 및 `STOPS`를 이용해 탑승 가능한 도보 상태에서만 출발 UI. 기존 E 승차/대기와 충돌하지 않는 작은 별도 버튼. 선택하기 전에는 전용 파일 요청 없음.
2. 선택 시 AbortController로 데이터 preflight, 취소/실패 시 현재 관악 유지. 온라인 캐릭터는 서버 저장 ACK와 이동 트랜잭션이 준비되기 전에는 전환을 막는다. 현 시제품은 직접 페이지로 접근하는 독립 테스트용이며 통합되지 않았다.
3. 저장 형식 v2의 `character.pos`는 관악 좌표로 보존. 영역별 좌표를 별도 버전 필드로 도입하고 서버 채널과 AOI를 영역 단위로 분리한 뒤 복귀 검증. 서버 `net.js`, `server/world.js`와 차량 PR #15는 지금 변경하지 않음.
4. 검증: 첫 부팅 및 정류장 접근 요청 0, 클릭 후에만 fetch, 취소/실패/재방문, 모바일 FPS, 저장/서버 ACK, 두 플레이어 간 지역 격리. 지금은 정적 부팅 참조 검사와 기하/후보 단위 테스트만 추가. 브라우저와 서버 실측 미실행.

## 2차: 로딩·복귀 안전장치
- `regions/yeongeon/preflight.mjs`: 출발 확인 뒤에만 동적 import하는 읽기 전용 함수. 호출자는 AbortController와 진행 콜백(완료 파일 수/전체 4)을 전달한다. HTML과 스크립트 응답을 확인해 서비스 워커의 잘못된 HTML fallback, HTTP 오류, 취소를 구분한다. 이 함수 자체는 저장, 페이지 이동, 타이머 또는 월드를 변경하지 않는다. 다운로드 확인은 실제 WebGL 초기화 성공과 다르다.
- 통합 담당 PR #22에 전달할 계약: `const {preflight}=await import("./regions/yeongeon/preflight.mjs"); const href=await preflight({base:new URL("./regions/yeongeon/",location.href),signal,onProgress});` 성공 후에도 서버 캐릭터 저장 ACK/출발 위치 복원 설계 전에는 온라인 전환 금지. 취소 시 호출자가 페이지 이동을 하지 않는다. PR #18에는 관악 호출부를 추가하지 않는다.
- 연건 페이지 import 실패 시 복구 링크, 정상 진입 후에는 정류장 E로 복귀. BFCache에서 프레임 중지/재개, 일반 종료 시 이벤트 해제 및 소유 geometry/material/texture 중복 없는 dispose와 WebGL context 종료. 별도 세션 도장 기록은 관악 저장/서버와 공유되지 않는다.
- `node tests/yeongeon-preflighttest.mjs`: 정상 요청, 파일별 진행, 시작/중간/마지막 취소, HTTP 오류, 잘못된 HTML fallback, 네트워크 실패, 재시도. 실제 관악 셔틀 호출/정확한 복귀 좌표/브라우저 성능/서버 채널은 검증 대상이며 아직 완료되지 않았다.

## 3차: OSM 실데이터 확보 경로 분리 (2026-12-02)
- `--geometry-only`는 이름이 없는 건물도 포함한 공개 OSM way 데이터를 내보낸다. 지도 제작과 사진 후보 수집을 분리해 Mapillary 토큰이 없거나 이름 매칭이 실패해도 지도 작업이 가능하다. `python tools/yeongeon_evidence.py --fetch-osm --osm evidence/yeongeon-osm.json --geometry evidence/yeongeon-geometry.json --geometry-only`.
- PR 검증의 별도 `public-osm` 작업은 동일 저장소 PR에서만 공개 OSM을 조회하고 결과를 `yeongeon-public-osm` artifact(14일)에 보관한다. 저장소 쓰기 권한, Mapillary 토큰, 게임 런타임 요청 없음. 네트워크 실패 시 결과를 꾸며 내지 않는다.
- geometry-only 회귀 테스트는 이름 없는 도형을 입력하고 토큰 조회 및 네트워크 접근을 실패하도록 모킹한다. 생성한 JSON의 지역, 라이선스, 건물 및 도로 수를 검증한다.
- 실제 artifact 검토 후 건물 번호 매핑, relation/multipolygon 및 안전한 도로·보행 경계, 화면 표시, ODbL attribution을 구현해야 한다. 현재 시제품은 여전히 합성 배치이며 게임이 artifact를 직접 읽지 않는다. Mapillary 이미지 분석 및 온라인 저장/채널 통합 미완료.
