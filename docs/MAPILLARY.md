# Mapillary 기반 캠퍼스 디테일 개선

목표: 관악 RPG의 실제 캠퍼스 건물, 도로, 조경과 거리 소품을 사진 근거로 개선한다. 기존 건물 위치, 지형, 충돌, 저장 데이터는 기본적으로 보존한다.

## 실행
저장소 루트에서 Python 3.9 이상 사용. 외부 패키지 불필요.

```sh
python tools/mapillary_evidence.py --dry-run
export MAPILLARY_TOKEN='YOUR_TOKEN'
python tools/mapillary_evidence.py --buildings 60 63 103 138 301 --output /tmp/mapillary-evidence.json
```

토큰은 환경변수 또는 GitHub Actions Secret으로 관리한다. 공개 PR, 로그, 건의함에 입력하지 않는다. API 문서: https://www.mapillary.com/developer/api-documentation/

## 검토 및 구현
1. 도로를 35m 간격으로 표본화하고 반경 50m 안의 이미지 메타데이터를 수집한다.
2. 기존 campus.json의 좌표계로 변환하여 건물 외곽 거리와 카메라 방향으로 후보를 선별한다. 건물당 최대 12개이며 동일 촬영 시퀀스는 최대 3개. 후보는 실제 가시성이나 사진 품질을 보증하지 않는다. API 페이지네이션을 하지 않으므로 전체 커버리지 조사로 해석하지 않는다.
3. 각 이미지 링크를 열어 촬영 날짜와 실제 외관을 사람이 또는 승인된 AI 이미지 분석 도구가 검토한다. 차폐, 오래된 사진, 불명확한 부분은 표시한다.
4. 관찰 항목(외벽 재료, 창문 배열, 계단, 캐노피, 가로등, 표지판, 벤치, 연석, 조경)을 위치와 출처 ID와 함께 기록한다. 위치를 확정할 수 없는 소품은 추가하지 않는다.
5. 기존 건물 전용 JS 모듈 또는 거리 소품 모듈에 작은 변경으로 구현한다. 텍스처를 복제하지 않고 관찰 기반 절차 모델을 우선한다. 사진이나 파생물을 사용하면 해당 라이선스 및 서비스 약관을 확인하고 필요한 저작자, 이미지 링크, 라이선스와 변경 표시를 유지한다. https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data
6. 기존 화면과 변경 후 화면, 출처 링크, 모바일 성능, 보행 충돌 및 도로 통행 시험을 PR에 기록한다. 얼굴, 번호판 등 개인 식별 정보는 복원하거나 저장하지 않는다.

## 커뮤니티 참여
게임 건의함에 장소와 개선 소망을 적거나 GitHub 이슈에 사용 권한이 있는 직접 촬영 사진을 첨부한다. Mapillary 기여자는 공개 이미지 링크와 촬영 위치를 이슈에 남길 수 있다.

## 현재 범위
이 도구는 메타데이터 수집과 후보 선별 단계다. 실제 이미지 다운로드, AI 외관 인식, 3D 변경은 자동 실행하지 않는다. 토큰과 실제 사진 확인이 필요하다. 다른 캠퍼스는 해당 데이터의 좌표 변환 방식과 스키마를 검증한 뒤 재사용한다.

## Independent campus collection / status

The **Mapillary campus evidence** workflow (.github/workflows/mapillary.yml)
runs two isolated jobs on main: Gwanak (existing building IDs 60,63,103,138,301)
and Yeongeon (all OSM building footprints). It first runs offline tests and
dry-run; PRs never run live collection. Yeongeon uses the existing
campus-yeongeon.json importer (same Gwanak origin) in runner temporary storage
when no published map exists. No synthetic geometry is used for live collection.
No game runtime fetches Mapillary data. Evidence artifacts are separate from
the published map and are not committed by the workflow.

For manual collection: Settings → Secrets and variables → Actions, confirm
repository secret MAPILLARY_TOKEN (do not paste it into logs or issues).
Actions → Mapillary campus evidence → Run workflow → main.
Download mapillary-evidence-gwanak / mapillary-evidence-yeongeon artifacts.
For Yeongeon, the command is:
```sh
python -m py_compile tools/mapillary_evidence.py tools/import_yeongeon.py
python tools/mapillary_evidence.py --campus campus-yeongeon.json --all-buildings --query-mode bbox --dry-run --max-queries 80
python tools/mapillary_evidence.py --campus campus-yeongeon.json --all-buildings --query-mode bbox --max-queries 80 --output /tmp/yeongeon-mapillary.json
```

The bbox is west,south,east,north with approximately 50 m offsets;
OAuth credentials are header-only. The original nearby mode is preserved for
Gwanak. Sources: official developer documentation (login required),
https://mapillary.github.io/mapillary-python-sdk/docs/mapillary/mapillary.interface/
and https://github.com/survos/mapillary/blob/main/docs/api-contract.md
(secondary contract summary; live API behavior must still be tested).

Status interpretation:
- candidates_collected: all planned queries succeeded and at least one valid
  image ID was returned. This is **not** photo inspection or a visibility claim.
- no_images: successful requests returned zero IDs; sampled coverage only.
- missing_token / invalid_token_format: no API calls, check secret configuration.
- auth_or_permission_error: HTTP 401/403; check token/access.
- api_http_error / rate_limited / network_error / invalid_response:
  request or response failure, not a coverage result. Partial counts are not success.
- no_samples: no road sample, not evidence of absent imagery.
- no artifact: map preparation, validation or collection did not finish.

query_count is completed valid API responses; planned_queries is the requested
sample count. unique_images counts deduplicated image IDs. Each building has
candidate counts and unreviewed status. Dates break ranking ties; image
retrieval and actual visual review are distinct later steps. No image bytes
are downloaded by this workflow. Check licenses and attribution before any
reuse.
