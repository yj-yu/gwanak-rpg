# tex/ 와 models/hf/ 출처 (2026-11-29)
아래 초기 에셋은 Higgsfield로 생성 (유료 플랜, 사용자 계정). 참조 사진은 위키미디어 공용 CC0 / CC BY-SA (photos/photos.json).
- tex/facades/ (동별 실제 외벽, 2026-11-29 외벽 텍스처 스레드): Higgsfield 안 씀. tools/facades/gen.py 절차 생성 + CC0 사진 결(70, 84). 동별 출처, 라이선스는 tex/facades/facades.json 의 src, license, 표는 project/memory/gwanak-facades.md
- facade-brick: GPT Image 2.6, 참조 = 법학도서관 사진(CC0)
- facade-concrete: GPT Image 2.6, 참조 = 박물관 사진(CC0)
- facade-glass: GPT Image 2.6, 참조 = 국제백신연구소 사진(CC BY-SA 4.0, Mccannc)
- facade-stone: GPT Image 2.6, 참조 = 규장각 사진(CC BY-SA 4.0, Ismoon)
- facade-dorm, facade-dark, roof-green, roof-grey, grass, forest: GPT Image 2.6 (텍스트만)
- models/hf/campus-gate.json: 정문 사진(CC0, H. Y. Shin 000) → GPT Image 2.6 정리 렌더 → Meshy 7 image-to-3D. 광장 모듈이 꺼져 있거나 실패했을 때 쓰는 2,849삼각형 모델. 원래 강판 모서리의 법선과 1024 × 1024 표면 무늬를 보존했다.
- models/hf/campus-cat.json: GPT Image 2.6 → Meshy 7 image-to-3D. 원본 표면을 다시 구성하고 털 무늬를 256 × 256 텍스처에 투영한 560삼각형 모델.
변환: gltf-transform (텍스처 1024/512 JPEG, quantize) → glTF JSON(base64 내장).

## 교내 셔틀버스

- `models/shuttle.json`의 차체와 바퀴, 외장 도색과 표기는 게임용으로 직접 제작했다. 전면 유리와 등화 배치는 2025년 2월 운행 영상에서, 측면 창문과 승차문 배치는 서울대 셔틀 이용 안내 사진에서 확인했다. [셔틀 전면 영상](https://www.youtube.com/watch?v=eJzyrnCxeTg) · [셔틀 측면 사진](https://snumall.tistory.com/entry/이용-정보-서울대-무료-셔틀-이용-방법)

# buildings.js 랜드마크 외벽 (2026-11-29, 건물 그래픽 스레드)
파일 없이 코드(캔버스)로 그리는 절차 텍스처. 색, 창 배치, 재질은 아래 위키미디어 공용 사진을 보고 맞췄다(사진 자체는 잘라 쓰지 않음).
- 행정관(60): "The 61st Seoul National University student council "Neil" ... (1).jpg" — 고려, CC BY 4.0
- 관정관(62-1): "SNU library with Snow.jpg", "가을의 관정도서관.jpeg", "관정도서관 후문.jpeg" — Tchaikovsky3719, CC BY-SA 4.0
- 중앙도서관 본관(62) 1층 회랑: "SNU library night.jpg" — JeongAhn, Public domain
- 음악대학(54): "College of Music, Seoul National University.jpeg" — Maru4u, CC BY-SA 4.0
- 박물관(70): "Seoul National University Museum. Main entrance.jpg" — Ismoon, CC BY-SA 4.0
- 관악사(901): "관악사 전경.jpg" — Snudormcomp, CC BY-SA 3.0

# 관악산 숲 지붕, 화강암 실사 타일 (2026-11-29, 산 실사 텍스처 스레드, forest.js 가 지연 로드)
Higgsfield 안 씀. 원본 사진을 잘라 색을 고르고(노을빛 금색 걷기, 큰 조명 기울기 평탄화, 대비 낮춤) 반 칸 밀어 섞어 이음새 없는 타일로 만들었다.
- tex/canopy.jpg (512), tex/canopy-256.jpg (낮음 품질): 위키미디어 공용 "Sunlit treetops from above (Unsplash).jpg", Ozark Drones(ozarkdrones), CC0. 미주리 오자크 참나무 활엽수림 드론 수직 사진(가운데 정사각 잘라냄)
- tex/granite.jpg (512): Poly Haven "aerial_rocks_02"(Rob Tuytel), CC0. 50m 항공 스캔 판상 바위. 바위는 탈색해 회백, 베이지(관악산 화강암 색), 틈의 이끼, 풀은 짙은 녹색으로
- 색 참고만(잘라 쓰지 않음): 위키미디어 공용 "관악산너럭바위 - panoramio.jpg", "관악산 바위 - panoramio.jpg"(CC BY 3.0), "Gwanaksan Mountain 01 (16741408044).jpg"(CC BY-SA 2.0)
# 300동 유회진 학술정보관 (b300.js, 2026-11-29)
- b300-tile.jpg: Higgsfield GPT Image 2.6(low, 1k, 텍스트만, 0.75 크레딧) "짙은 회색 대형 포세린 타일 외벽, 세로 엇갈림 줄눈" → 512² JPEG 80
- b300-wood.jpg: Higgsfield GPT Image 2.6(low, 1k, 텍스트만, 약 0.75 크레딧) "IPE 나무 세로 루버" → 512² JPEG 80
- 재료 선택 근거: 한국건축가협회 월간지 소개 kiramonthly.tistory.com/668(외부 마감 저반사 로이복층유리, 포세린 타일, IPE 나무). 사용자 사진은 텍스처로 쓰지 않음.

# 자연대, 약대 구역 건물 (zone-natsci.js, 2026-11-29)
파일 없음. 외벽 아틀라스와 밤 창 마스크 모두 캔버스 절차 생성. 나무위키 시설 목록 사진은 색, 층수, 창 배치 참고만 하고 잘라 쓰지 않음.
# 정문 광장 교표 (gate-plaza.js, 2026-11-29)
- snu-emblem.png: 사용자 제공, 학교 교표(서울대학교 공식 교표 원본), 사용 허락(저장소 주인, 교수, 2026-11-29). 원본 색은 버리고 알파만 남긴 흰색 마스크(2048², 회색 인레이 색은 재질에서 칠함).
- `snu-emblem-alpha.bin.gz`는 같은 원본의 2048×2048 알파 값을 한 픽셀당 1바이트로 저장한다. 첫 줄은 WebGL 텍스처의 아래쪽이다. `snu-emblem-96.png`는 200동의 96×96 도장과 인문사회동 출입구의 최대 31×38픽셀 표식이 공유한다.
- 광장 바닥 월계수 잎 인레이: 캔버스로 직접 그림(Higgsfield 생성은 이번 세션 권한 거부로 쓰지 않음).

저장소 루트에서 Pillow로 두 파생 파일을 다시 만들 수 있다.

```sh
python3 - <<'PY'
import gzip
from pathlib import Path
from PIL import Image

tex = Path("tex")
src = Image.open(tex / "snu-emblem.png").convert("RGBA")
assert src.size == (2048, 2048) and src.getextrema()[:3] == ((255, 255),) * 3
alpha = src.getchannel("A")
packed = alpha.transpose(Image.Transpose.FLIP_TOP_BOTTOM).tobytes()
(tex / "snu-emblem-alpha.bin.gz").write_bytes(gzip.compress(packed, compresslevel=9, mtime=0))
small = alpha.resize((96, 96), Image.Resampling.LANCZOS)
Image.merge("LA", (Image.new("L", small.size, 255), small)).save(tex / "snu-emblem-96.png", optimize=True)
PY
```

## zone-humsoc.js (2026-11-29)
- 외벽, 마감, 포장 텍스처는 모두 코드 캔버스 생성(내려받는 파일 없음). 나무위키 시설 목록 사진은 색과 창 배치 참고만 했다.
- gate-leaf.png: 정문 광장 바닥 월계수 잎 인레이 모양. Higgsfield gpt_image_2_6 생성(사용자 계정, 사용자 허락), 흰색+알파 마스크 256px로 바꿈(위쪽이 잎끝, 가운데 잎맥 틈). 원래 쓰던 캔버스 잎은 불러오기 전 임시로만 씀.

# 자운암(jaunam.js, 2026-11-30)
파일 없이 캔버스로 그리는 절차 텍스처(단청 띠, 격자 문살, 다듬은 화강암 돌, 기와, 막새, 서까래, 풍판, 박석, 마애불 돋을새김, 현판, 표지석). 사용자가 준 사진 두 장(마애불 절벽, 작은 법당)은 모양과 색을 보는 참고로만 썼고 잘라 쓰지 않았다.

## 정문 광장 강판과 판석

- `gate-granite.jpg`, `gate-granite-normal.jpg`는 Amal Kumar의 [Granite Tile 04](https://polyhaven.com/a/granite_tile_04) 스캔(CC0)에서 만들었다. 색상 맵은 광장의 밝은 회백색에 맞추고, OpenGL 노멀 맵은 512px로 축소했다.
- `gate-steel.jpg`, `gate-steel-normal.jpg`는 이 정문을 위해 절차적으로 만든 512px 타일이다. 판금 이음매, 접시머리 체결부와 압연 결의 위치를 두 맵에서 맞췄다. 기둥과 가로대의 비례는 기존 `photos/main-gate.jpg`를 참고했다.
- `gate-zelkova.webp`는 OpenAI ImageGen으로 만든 느티나무 전신 컷아웃을 투명 WebP로 축소한 것이다. 정문 난간 밖 나무 세 줄의 인스턴스가 공유한다.

## 캠퍼스 차도와 보도

- `asphalt.jpg`, `asphalt-1k.webp`, `asphalt-normal.jpg` — Amal Kumar의 2 m 아스팔트 스캔. 관악캠퍼스 공대 도로 사진에 맞춰 갈색 바인더를 회색으로 조정하고 골재 명암을 유지했다. [Poly Haven · Asphalt 05](https://polyhaven.com/a/asphalt_05)
- `paver.jpg`, `paver-1k.webp`, `paver-normal.jpg` — Charlotte Baglioni의 2 m 헤링본 포장 스캔. 벽돌별로 회갈색·적갈색을 입히고 줄눈과 마모 형상은 원본을 사용했다. [Poly Haven · Herringbone Pavement](https://polyhaven.com/a/herringbone_pavement)
- 두 스캔의 라이선스는 [CC0](https://polyhaven.com/license)다.

## 지면 디테일 (2026-12-24, ground-detail.js)

- `ground-grass.webp`, `ground-worn.webp`, `ground-soil.webp`, `ground-litter.webp`, `ground-stone.webp`, `ground-needle.webp`: ambientCG 스캔 [Grass004](https://ambientcg.com/a/Grass004), [Ground037](https://ambientcg.com/a/Ground037), [Ground103](https://ambientcg.com/a/Ground103), [Ground023](https://ambientcg.com/a/Ground023), [Ground109](https://ambientcg.com/a/Ground109), [Ground076](https://ambientcg.com/a/Ground076). 라이선스 [CC0](https://docs.ambientcg.com/license/).
- 512 × 1024 한 장에 위 절반은 색, 아래 절반은 높이. 큰 명암 기울기를 75% 걷어 반복이 덜 보이게 했다. 합계 약 660KB. 휴대폰(낮음)은 grass, soil, litter 세 장(약 365KB)만 받는다. 화면의 평균색은 이 사진이 아니라 ground-detail.js 의 계절별 색표가 정한다.
# 나무와 관목 (nature-kit.js, 2026-12-24)
원본은 저장소에 넣지 않았다. `python3 tools/bake_woodland_atlases.py <내려받은 폴더>` 로 다시 굽는다(폴더 구조는 스크립트 머리말).
- woodland-broad-atlas(.webp, -small), woodland-pine-atlas(.webp, -small): 잔가지 묶음 카드와 수피. 가지, 바늘잎, 은행잎, 꽃, 메타세쿼이아 잔잎은 코드로 그렸고, 나머지 잎은 ambientCG 사진을 한 장씩 떼어 붙였다. 모두 CC0
  - LeafSet010(단풍잎), LeafSet014, LeafSet024(느티, 벚 잎), LeafSet019(침엽 잔가지), LeafSet022(두꺼운 타원 잎): https://ambientcg.com/view?id=LeafSet024 처럼 id 로 찾는다
  - 수피: Poly Haven japanese_zelkova_bark, sakura_bark, pine_bark, metasequoia_bark (https://polyhaven.com/a/japanese_zelkova_bark), CC0
- woodland-bark-n.webp: 같은 수피 네 가지의 노멀
- 색: 잎 평균색을 한국 여름 수목의 어두운 올리브 초록(sRGB 80, 99, 50 안팎)으로 맞췄다(추정값, 사진 측색 아님)

## 캠퍼스 단장 (campus-dressing.js, 2026-12-24)

- `dress-ground.webp`(1024x1024, 256px 타일 16칸)와 `dress-leaf.webp`(1024x768 알파)는 [ambientCG](https://ambientcg.com) 재질(모두 [CC0](https://docs.ambientcg.com/license/))을 줄이고 채도와 밝기를 맞춰 `tools/dressing_tex.py`로 합쳤다.
  흙 [Ground106](https://ambientcg.com/a/Ground106), 낙엽 [Ground023](https://ambientcg.com/a/Ground023)에 [LeafSet030](https://ambientcg.com/a/LeafSet030), 담쟁이 [Ground048](https://ambientcg.com/a/Ground048)에 [LeafSet017](https://ambientcg.com/a/LeafSet017), 우드칩 Ground048, 자갈 [Gravel023](https://ambientcg.com/a/Gravel023), 보도블록 [PavingStones099](https://ambientcg.com/a/PavingStones099), 콘크리트 [Concrete034](https://ambientcg.com/a/Concrete034), 데크 [Planks012](https://ambientcg.com/a/Planks012), 닳은 잔디 [Ground013](https://ambientcg.com/a/Ground013), 석축 [Bricks089](https://ambientcg.com/a/Bricks089), 블록 옹벽 [Bricks066](https://ambientcg.com/a/Bricks066), 콘크리트 옹벽과 옥상 도막 [Concrete036](https://ambientcg.com/a/Concrete036). 아스팔트 칸은 위의 `asphalt.jpg`. 실외기 살과 태양광 판은 코드로 그렸다.
- 생울타리, 관목 잎은 [LeafSet009](https://ambientcg.com/a/LeafSet009) 잎을 종별 색으로 바꿔 뭉치로 붙였고, 주목 바늘잎, 철쭉 꽃, 겨울 가지는 코드로 그렸다.
- 구역 자료(`dressing/src/*.json`)의 배치는 항공사진과 거리뷰 기록을 눈으로 보고 적은 좌표다. 사진 자체는 저장소에 없다.

# 나무 (trees.js, 2026-12-26)
잔가지, 껍질, 뼈대의 출처는 `trees/SOURCES.md`. 옛 `woodland-*` 그림은 관목과 ?trees=0 때의 나무가 계속 쓴다.
