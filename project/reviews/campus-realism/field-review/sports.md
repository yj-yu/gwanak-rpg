# 야외 체육시설 현장 대조

2026년 12월 3일, PR #118의 직전 커밋 `b3d5d06`과 수정본에서 같은 평면 좌표·방향·화각에서 Chrome 게임 화면을 촬영했다. 카메라 높이는 각 버전의 지면을 기준으로 잡았다. 게임에 등록된 교내 운동장 도형 16개와 138동 뒤 사이운동장, 71동 앞 야외 운동기구를 전부 방문했다. 별도의 인공암벽과 원본 지도에 수영장으로 남은 두 위치도 확인했다. [수정 후 사선 21곳](sports-overview.webp) · [수정 후 낮은 측면 21곳](sports-ground-level.webp)

![본부 테니스장, 기숙사삼거리, 관악학생생활관 운동장의 수정 전·후와 실제 사진](sports-comparison.webp)

비교 사진은 위에서부터 서울대학교 스포츠진흥원 본부 잔디코트, 기숙사삼거리 풋살장, 관악학생생활관 운동장 안내에 실린 사진이다. 게임 두 칸은 같은 위치에서 재촬영했다. 실제 사진은 안내 페이지의 촬영 구도다. [본부 코트](https://athletics.snu.ac.kr/facility/list?sc=y&facility_category_idx=5&court_type=grass) · [풋살장](https://athletics.snu.ac.kr/facility/list?mode=view&facility_idx=30) · [생활관 운동장](https://snudorm.snu.ac.kr/생활안내/시설물-예약/운동장/)

## 구역별 결과

아래의 미터 값은 수정 전 경기면과 화면에 그려진 지형 사이의 가장 큰 수직 차이다. 각 도형 안에서 최대 25점에 수직 광선을 쏘았고, 오목한 경계 밖의 점은 제외했다. 수정 후 별도 회귀 검사에서는 일반 경기면과 캐릭터가 서는 높이도 함께 확인했다. 페인트, 베이스, 투수판처럼 의도적으로 올린 설비는 경기면과 구분했다.

| 시설 | 수정 전 | 사진·지도와 게임 대조 |
|---|---:|---|
| 대운동장 트랙 | 0.02m | 곡선 트랙과 직선 주로, 접근 계단과 평탄한 단을 확인했다. [공식 사진](https://athletics.snu.ac.kr/facility/list?mode=view&facility_idx=1) |
| 대운동장 축구장 | 0.02m | 트랙 안 경기면과 골대가 지면에 닿는다. [축구장 윤곽](https://www.openstreetmap.org/way/383385116) |
| 정문 농구장 남측 | 0.02m | 이동식 골대, 지지대, 둘레 철망을 확인했다. [남측 윤곽](https://www.openstreetmap.org/way/396371522) |
| 정문 농구장 북측 | 0.02m | 남측 코트와 이어지는 경계, 골대 위치와 진입구를 확인했다. [북측 윤곽](https://www.openstreetmap.org/way/396371523) |
| 보조운동장·야구장 | 10.63m 떠 있음 | 부지의 여덟 꼭짓점에 외야·펜스를 맞추고 파울선과 더그아웃을 경계 안으로 옮겼다. 예전 학교·항공 사진에는 흙바닥이지만 2026년 공사설계에는 인조잔디 5,811.70㎡가 명시돼 있다. 잔디를 유지했으며 준공 후 내야 도색과 방구망 높이는 현장 대조가 더 필요하다. [설계서 4쪽](https://www.g2b.go.kr/pn/pnpe/UntyAtchFile/downloadFile.do?bidPbancNo=R26BK01502292&bidPbancOrd=001&fileSeq=2&fileType=&prcmBsneSeCd=07#page=4) · [운동장 윤곽](https://www.openstreetmap.org/way/386891065) |
| 본부 테니스 1–3 | 3.80m 떠 있음 | 세 면의 장축을 같은 남북 방향으로 놓고 녹색 경기면과 적갈색 바깥 부분을 구분했다. [1–3면](https://www.openstreetmap.org/way/320671088) |
| 본부 테니스 4–6 | 6.50m 떠 있음 | 세 면의 네트와 서비스 라인, 남쪽 코트와의 경계를 확인했다. [4–6면](https://www.openstreetmap.org/way/320671915) |
| 본부 테니스 7–8 | 7.63m 떠 있음 | 두 면의 경기 방향과 보행 높이를 맞췄다. [7–8면](https://www.openstreetmap.org/way/320671917) |
| 본부 테니스 9–11 | 9.73m 떠 있음 | 세 면의 바닥과 적갈색 여유 공간, 입구의 기둥 간격을 확인했다. [9–11면](https://www.openstreetmap.org/way/320671919) |
| 본부 테니스 12–14 | 13.68m 떠 있음 | 기존 낮은 시점에서는 코트 아랫면이 하늘을 가렸다. 같은 시점에서 경기면과 네트가 보인다. [12–14면](https://www.openstreetmap.org/way/320671921) |
| 공대 테니스 A | 6.56m 떠 있음 | 도로 서측 한 면. 운동장 재질을 학교 사진에 보이는 모래색으로 바꿨다. [공대 코트 사진](https://athletics.snu.ac.kr/facility/list?sc=y&facility_category_idx=9&court_type=engineering) |
| 공대 테니스 B·C | 12.50m 떠 있음 | 도로 동측 두 면. 기존에는 울타리 아래로 언덕이 지나갔다. 같은 카메라에서 바닥과 출입구를 확인했다. [B·C 윤곽](https://www.openstreetmap.org/way/347802748) |
| 기숙사삼거리·76-1 | 5.42m 떠 있음 | 실제 서쪽 농구장과 동쪽 풋살장을 구분했다. 농구 골대 두 개와 3×2m 풋살 골대, 센터 서클과 페널티 구역을 배치했다. 임의의 빈 땅에 놓이던 주차동이 경기면을 9m 관통하던 문제를 수정했다. 도로 쪽 보행면에 옥상 코트를 연결하고 주차층을 그 아래에 뒀다. [농구장 사진](https://athletics.snu.ac.kr/facility/list?mode=view&facility_idx=31) · [아래쪽 주차층과 난간](https://map.naver.com/p?isMini=false&p=-ef6g-CtSXPKIZgmBOnErg,169.34,-0.67,72,Float) · [2026년 8월 도로 쪽 펜스](https://map.kakao.com/?panoid=1213023728&pan=209.7&tilt=5.61&zoom=0&map_type=TYPE_MAP&map_attribute=ROADVIEW&urlX=490298.0&urlY=1100534.0) |
| 관악사 운동장 | 9.34m 떠 있음 | 906동 옆 직사각형 인조잔디, 양측 골대와 주변 펜스가 같은 높이에서 보인다. [공식 사진](https://snudorm.snu.ac.kr/생활안내/시설물-예약/운동장/) |
| 301동 옆 농구장 | 4.49m 묻힘 | 지형을 통과하던 두 코트와 골대를 지면에 맞췄다. 대학의 스포츠진흥원 인터뷰에서 301동 주차장 쪽 농구장을 확인할 수 있다. 현재 포장색과 골대 형식은 확인되지 않았다. [대학 인터뷰](https://diversity.snu.ac.kr/bbs/board.php?bo_table=news&wr_id=191) |
| 301동 옆 테니스장 | 2.49m 묻힘 | 지도에 있는 한 면의 바닥이 보이도록 수정했다. 최신 현장 사진으로 코트의 존치와 재질을 확인하기 어렵다. [지도 윤곽](https://www.openstreetmap.org/way/778423212) |
| 138동 뒤 사이운동장 | 평탄 | 직각 네 모서리와 골대 2개의 발을 측정했다. 진입구 가운데에서는 광선이 통과하고 양옆에서만 펜스에 닿았다. [전용 검사](../../../../tests/138-practice-field.js) |
| 71동 야외 운동기구·인공암벽 | 개별 설비 | 운동기구 받침대가 실제 표시 지형을 따르게 했다. 기구와 별도 암벽 모델을 낮은 시점에서 확인했다. 학교의 암벽 사진은 과거 농생대 환경관 너머 시설을 설명하므로 71동의 현 위치·기구 종류를 확정할 수 없다. [대학 암벽 취재](https://www.snu.ac.kr/snunow/snu_story?bbsidx=109801&md=v) |

본부 1–14면은 학교 예약 목록과 항공영상에서 3·3·2·3·3면으로 대조했다. 예약 페이지는 본부 코트를 ‘잔디’로 부르고, 2026년 신규교원 안내서는 총괄 현황에 하드 14면·클레이 3면·인공암벽 1개소를 적었다. 게임의 색은 각 시설 사진을 따랐다. [2026년 신규교원 안내서 82쪽](https://www.snu.ac.kr/webdata/uploads/kor/file/2026/03/2026_new_faculty_guidebook.pdf#page=86) 공대 코트, 기숙사삼거리, 관악사, 야구장, 사이운동장, 301동 부근도 각각 항공영상을 열었다. 항공영상의 촬영 시점은 구역마다 다르다. [서울대 스포츠진흥원](https://athletics.snu.ac.kr/facility/list) · [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9)

## 수영장 도형 두 곳

남쪽 도형은 옛 수영장 위치다. 대학 자연대의 2024년 취재와 총동창회의 2025년 회고 모두 폐장 사실을 전한다. 총동창회는 벽면 일부와 벤치를 둔 쉼터로 정비했다고 설명한다. 검수 전 청록색 물이 보이던 남쪽 위치를 수정 후 다시 방문해 쉼터 바닥과 벤치·낮은 벽을 확인했다. 북동쪽 약 1.7km 떨어진 다른 도형은 게임에 별도 수면으로 표시되며 현재 운영 여부는 확인되지 않았다. [자연과학대학](https://science.snu.ac.kr/newsroom/view/2/11/1103) · [총동창회](https://www.snua.or.kr/magazine?md=v&seqidx=11958) · [남쪽 도형](https://www.openstreetmap.org/way/481940214) · [북동쪽 도형](https://www.openstreetmap.org/way/251117764)

## 재검사

모바일 저사양과 데스크톱 고사양 설정에서 대운동장 외 12개 도형의 경기면, 지형 광선 충돌, 보행 높이를 검사했다. 설정당 299점에서 경기면과 지면 또는 발높이 차이는 최대 3cm였고, 76-1 코트 내부 검사점에서 주차동 벽·지붕과의 충돌은 0건이었다. 대운동장 전용 검사도 양 설정에서 통과했다. [교내 코트 검사](../../../../tests/campus-courts.js) · [대운동장 검사](../../../../tests/stadium-ground.js)
