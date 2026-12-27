/* buildings.js — 건물 그래픽 개선 (건물 그래픽 스레드, 2026-11-29)
   index.html 이 만든 건물(window.__g.B)의 모양만 다시 짓는다. 게임 데이터(B의 위치, 이름, 문)는 그대로 쓰고
   b.mesh 객체도 그대로 둔다(부수기, 클릭, 여행 계절이 b.mesh 를 쓴다). 바뀌는 것은 b.mesh.geometry 와 b.mesh.material 배열.
   - 높이: FLOORS 표(출처 기록)로 층수 보정 → b.fl, b.h, b.H, b.top, 이름표 높이도 함께 고친다.
   - 외벽 UV: 벽마다 둘레 거리 기준(대각선 벽도 창 폭 일정), 창 칸 수를 정수로 맞추고(모서리에서 창이 잘리지 않게),
     세로는 '실제 층 높이'에 맞춰 늘려 텍스처의 층 수 = 건물 층수. 층은 높은 쪽 지면부터 센다(경사지 낮은 쪽은 지하층이 드러남).
   - 형태: 파라펫(옥상 난간, 안쪽 면 포함), 옥상 바닥, 1층 화강석 띠, 출입구(캐노피, 유리문, 기둥), 옥상 설비(계단실, 실외기, 물탱크, 안테나),
     랜드마크: 중앙도서관 본관 1층 열주 회랑, 관정관 크림색 상자+세로 창+아래 유리층, 행정관 두꺼운 처마, 공대 301, 302 안테나.
   - 재질: 벽 아래쪽 얼룩, 빗물 자국(셰이더, 텍스처 1장 공유), 정점색 AO(지면 근처 어둡게), 벽면마다 미세한 밝기 차,
     창 유리에 하늘 반사(저비용 envMap, 창 위치만 specularMap 으로), 밤 창문은 건물 용도별 밝기(도서관, 기숙사, 연구동은 늦게까지 켜짐).
   - LOD: 건물마다 가까이용(파라펫, 화강석 띠, 회랑, 그룹 4~6)과 멀리용(벽+지붕, 그룹 2 = 예전과 같은 그리기 호출) 지오메트리를
     두고 카메라 거리 300m(휴대폰 170m)로 바꾼다. 출입구, 옥상 설비, 기둥, 루버는 종류마다 InstancedMesh 하나(호출 약 10)이고
     가까운 건물 것만 행렬을 채운다. 그림자는 큰 소품만. 휴대폰은 실외기 수도 줄임.
   - 2차(2026-11-29): 옥상 마감을 동마다 다르게(채도 낮춘 초록 우레탄 일부, 회색 시트, 자갈, 콘크리트 타일, 어두운 시트, 관정관 옥상 정원, 겨울 눈),
     유리 커튼월은 MeshStandard(창만 매끈, 금속, window.Render.envMap 반사), 창 안쪽 방 흉내(가까운 건물만, 셰이더),
     facades.json 의 windows 목록, normal(노멀 맵), roof:"hip"(규장각 기와 모임지붕), floors(status 확인) 지원, 관정관 상자 폭 30m 보정.
   - ?bld=0 이면 아무것도 바꾸지 않는다(전후 비교용). window.BUILDINGS.stats 로 확인.
   실사 외벽 텍스처(건물 외벽 텍스처 스레드와의 약속): tex/facades/facades.json 이 있으면 읽는다(없으면 조용히 건너뜀).
     { "<동번호>": { "file":"60.jpg",          // tex/facades/ 기준 경로. 정면으로 펴서(원근 보정) 좌우, 상하 이음매 없이 반복되게
                    "floorsPerTile":2,        // 이미지 세로가 몇 층인지(정수). 게임은 한 층 = 실제 층고로 늘려 붙인다
                    "tileWidthM":12,          // 이미지 가로가 실제 몇 m인지
                    "baysPerTile":4,          // (선택) 가로 창 칸 수. 벽마다 칸 수를 정수로 맞추는 데 씀. 없으면 tileWidthM/3
                    "win":[0.1,0.2,0.9,0.8],  // (선택) 한 칸(창 1개, 한 층) 안 창 위치 비율 [x0,y0,x1,y1], 위→아래. 밤 불빛, 유리 반사용.
                                              //   없으면 이미지에서 어둡고 푸른 부분을 창으로 추정
                    "wallColor":"#d8d2c4",    // (선택) 이미지 못 읽을 때 벽 색
                    "roof":"#6f7a5a",         // (선택) 옥상 색
                    "glass":0.3,              // (선택) 창 유리 반사 세기 0~0.6 (true = 0.35)
                    "floors":5,               // (선택) 지상 층수. status 가 "확인됨"일 때만 높이에 반영(FLOORS 표가 우선)
                    "status":"확인됨", "src":["..."], "license":"CC BY-SA 4.0" } }
     이미지 권장: 가로 512~1024px JPEG(품질 80), 맨 위, 맨 아래가 층 경계(슬래브 줄)에서 잘리게. 1층 출입구, 간판은 빼고 기준층만.
   자료 규칙: 네이버, 카카오, 구글 거리뷰/항공/3D 화면을 보고 본뜨지 않는다. 모양 근거는 OSM 외곽선, 태그, 서울대 캠퍼스맵 층수,
   위키미디어 공용 사진(photos/photos.json 의 라이선스)뿐. 자세한 조사 결과: project/memory/gwanak-buildings.md */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
/* 옥상 설비 넘기기: 블렌더 옥상 부품(kit-roof.js)이 맡은 동이면 건물 모듈은 자기 옥상 상자(실외기, 물탱크, 옥탑, 덕트, 태양광)를 그리지 않는다.
   모듈에서 if(!window.RoofKit?.own("63")){옛 상자}. 동 번호 없는 건물은 "@campus.json 의 b 순서"로 적고 own(b) 로 묻는다. 동 목록은 kit/roof-layout.json 의 동과 같다(tests/kit-rooftest.js 가 확인). ?kit=0, ?kitroof=0 이면 모두 옛 모양 */
window.RoofKit={on:!!(window.Kit&&!Kit.off&&window.WebGL2RenderingContext&&QS.get("kitroof")!=="0"),dongs:new Set("1 2 3 4 5 6 7 8 9 10 10-1 11 12 13 14 15 16 16-1 17 18 19 20 21 22 23 24 25 25-1 27 28 29 30 31 32-1 33 34 35 36 37 38 39 40 41 42 42-1 43 43-1 43-2 44 44-1 45 47 48-1 49 50 51 52 52-1 53 54 55 56 56-1 57 57-1 58 59 60 61 62 62-1 63 64 65 66 67 69 70 71 72 74 75 75-1 76 80 80-1 81 82 83 84 85 86 97 98 101 102 103 104 104-1 105 109 113 125 125-1 126 127 129 130 131 132 133 135 137 137-1 138 139 139-1 140 141 142 143 150 151 152 152-1 153 200 201 203 @203 @208 220 221 222 223 @259 @279 @289 300 301 @301 302 303 310 311 312 313 314 316 @316 @318 @327 @339 @348 @349 @364 @379 @380 @400 @405 500 900 901 902 903 904 905 906 915 916 917 918 919 920 921 922 925 940 941 941-1 942 943 946".split(" ")),own(d){if(d&&typeof d==="object")d=d.dong||"@"+d.i;return this.on&&this.dongs.has(String(d));}};
const API=window.BUILDINGS={ready:false,off:QS.get("bld")==="0",stats:{},fillK:QS.has("fill")?+QS.get("fill"):1.4};
if(API.off)return;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const ENG_OWN=new Set(QS.get("eng")==="0"?[]:["301","302"]);// eng-towers.js 담당(?eng=0 이면 여기서 평소대로)
if(QS.get("b300")!=="0")ENG_OWN.add("300");// b300.js 가 유회진 학술정보관을 따로 짓는다(?b300=0 이면 평소대로)

/* ───────── 층수 보정표 ─────────
   campus.json 의 층수 출처(hs): levels/height = OSM 태그, snumap = 서울대 캠퍼스맵(map.snu.ac.kr) 지상층,
   snumap+default = 캠퍼스맵 값이 기본값(4층)보다 작아 기본값을 쓴 것, default = 용도별 기본값.
   여기 값은 [지상층수, 출처]. 건축물대장(건축HUB) 키가 생기면 tools/fetch_bldreg.py 결과로 이 표를 채운다. */
const FLOORS={
 "101":[6,"아시아연구소 개관 자료, 지하 2층"],
 "113":[3,"서울대 식당 층별 안내 및 동원생활관 건립계획"],
 "152":[2,"국제협력본부 152동 방문 안내"],
 "152-1":[6,"건축공간연구원 준공 자료, 지하 1층"],
 "20":[6,"층수는 서울시보 제3398호 재건축 계획 기준"],
 "26":[5,"층수는 자연과학대학 개관 자료 기준"],
 "28":[5,"층수는 서울대학교 개관 자료 기준"],
 "32-1":[4,"층수는 서울대학교 건립 자료와 해동홀 안내 기준"],
 "38":[5,"층수는 글로벌공학교육센터 운영 도면 기준"],
 "43":[5,"층수는 서울시보와 데이터사이언스대학원 안내 기준"],
 "43-1":[4,"층수는 건축공간연구원 준공 자료 기준"],
 "43-2":[1,"층수는 서울시보와 대학원 안내 기준, 언덕 아래 지하 1층 노출"],
 "39":[6,"층수는 본동 설계자료 및 부분 증축 시공기록 기준"],
 "12":[5,"건축도시정책정보센터 건축상 자료"],
 "221":[6,"건축사 2026년 5월호 준공 자료"],
 // 위키미디어 공용 사진으로 확인: 관정관은 아래 유리층 위에 큰 상자가 얹힌 8층 규모(사진 'SNU library with Snow.jpg', CC BY-SA 4.0)
 "62-1":[8,"사진(위키미디어 공용) 판독"],/*i18n-skip*/
};
const PARA=1.1;          // 옥상 난간 높이(m): campus.json 높이 = 층수×층고 + 약 1.2m
const BAY=6,FLOOR=3.8;   // 외벽 텍스처 한 칸(창 1개, 한 층) 크기(m). index.html facade(), textures.js 와 같다
// 창 위치(한 칸 안 비율, 위→아래): textures.js 의 사진 외벽과 같은 값. 창 유리에만 하늘 반사를 넣는 데 쓴다
const WIN={brick:[0.25,0.18,0.76,0.78],concrete:[0.04,0.39,0.96,0.73],glass:[0.03,0.15,0.97,0.97],dorm:[0.17,0.18,0.83,0.78],stone:[0.16,0.16,0.85,0.93],dark:[0.02,0.35,0.98,0.75]};
// 밤 창문 밝기(용도별): 도서관, 기숙사, 연구동은 늦게까지 켜지고 행정동은 일찍 꺼진다
const LITK={library:1.45,dorm:1.35,lab:1.15,lecture:0.7,admin:0.45,food:0.6,art:0.85,club:0.9,other:0.6};
// 벽 얼룩 정도(재질별)
// NightLights 용도: 연구동(301, 302, 303, 138, 공대)은 새벽에도 더, 도서관은 23시 뒤 대부분 끔
const LAB_DONG=new Set(["301","302","303","138","311","312","314"]);
const nlKind=b=>LAB_DONG.has(String(b.dong))||b.k==="lab"||/공학|공대|연구/.test(b.name||"")?"lab":b.k==="library"?"library":b.k==="dorm"?"dorm":"general";
const GRIME={brick:0.45,concrete:0.75,stone:0.55,glass:0.22,dorm:0.65,dark:0.35,admin:0.35,gwj:0.3,music:0.35,museum:0.4,tan:0.35};
/* 랜드마크 건물 외관(건물 밖 조경, 조형물은 landmarks.js 담당). 사진으로 '확인된' 것만 넣는다(추측 금지).
   wall: 사진 기반 절차 외벽(아래 FACADE), recess: 아래층을 안으로 들이고 기둥(필로티, 열주), cornice: 두꺼운 처마,
   louver: 맨 위층 세로 루버(가장 긴 벽 한 면), noCanopy: 출입구 캐노피 없음, trim: 난간 재질(light/dark/warm/brown).
   사진 출처는 photos/photos.json, tex/SOURCES.md 와 project/memory/gwanak-buildings.md 표 참고. */
const LANDMARK={
 // 행정관: 흰 콘크리트 격자 차양(세로 핀 + 층 슬래브), 1층은 들여 놓은 유리벽과 검은 화강석 사각 기둥, 앞 계단.
 //  근거: 공용 'The 61st Seoul National University student council ... (1).jpg' (고려, CC BY 4.0)
 "60":{wall:"admin",recess:{fl:1,d:3.2,col:7.5,mat:"glass",colMat:"granite",colW:1.0},trim:"light",canopyNo:true,ok:"확인"},
 // 중앙도서관 본관: 1층 깊은 열주 회랑(밝은 사각 기둥, 밝은 천장). 근거: 공용 'SNU library night.jpg' (JeongAhn, PD)
 "62":{recess:{fl:1,d:3.6,col:6.5,mat:"stone",colMat:"light",colW:0.9},canopyNo:true,ok:"확인(1층 회랑)"},/*i18n-skip*/
 // 관정관: 샴페인색 패널 + 엇갈린 세로 창의 큰 상자가 아래 유리층, 회색 석재 위에 떠 있음, 8층(내부 사진 '관정도서관 8층 내부.JPG')
 //  근거: 공용 'SNU library with Snow.jpg', '가을의 관정도서관.jpeg', '관정도서관 후문.jpeg' (Tchaikovsky3719, CC BY-SA 4.0)
 //  외곽선: OSM 은 약 127×13m 띠뿐. 포스코 뉴스룸 '스틸로 만들어낸 반짝이는 도서관'(길이 165m, 폭 30m, 기존 도서관 우측면과 상부를 ㄱ자로 덮음)에 따라
 //  위층 상자만 폭 30m 로(기존 중앙도서관 쪽으로) 넓힌다. 충돌, 길찾기용 외곽선(b.p)은 그대로. 아래 2층은 OSM 띠를 1m 들인 유리층.
 "62-1":{wall:"gwj",recess:{fl:2,d:1,col:12,mat:"glass",colMat:"stoneDark",colW:1.4,fromOrig:true},outline:{width:30,toward:"62"},garden:true,trim:"warm",noRoofKit:true,canopyNo:true,ok:"확인"},
 // 음악대학(54동): 진갈색 벽돌, 작은 세로 창, 맨 위층 적갈색 세로 루버. 근거: 공용 'College of Music, Seoul National University.jpeg' (Maru4u, CC BY-SA 4.0)
 "54":{wall:"music",louver:"#a4513a",trim:"brown",ok:"확인(한 면), 루버 위치 추정"},/*i18n-skip*/
 // 박물관(70동): 베이지 석재 패널, 창 거의 없음, 어두운 갈색 두겁. 근거: 공용 'Seoul National University Museum. Main entrance.jpg' (Ismoon, CC BY-SA 4.0)
 "70":{wall:"museum",trim:"brown",canopyNo:true,ok:"확인"},
 // 관악사 901동: 황갈색 벽돌, 흰 창틀 작은 창. 근거: 공용 '관악사 전경.jpg' (Snudormcomp, CC BY-SA 3.0)
 "901":{wall:"tan",trim:"warm",ok:"확인(외벽), 층수 미확인"},/*i18n-skip*/
 "301":{mast:2,ok:"추정(안테나)"},"302":{mast:3,ok:"추정(안테나)"},/*i18n-skip*/
 // 해동첨단공학관(303, 2024 신축, 신축, 누락 건물 스레드): 1층 필로티(캠퍼스맵 '303동 주차장 지상1층') + 들인 유리 로비, 외벽은 tex/facades 303(추정)
 "303":{recess:{fl:1,d:3.5,col:7.5,mat:"glass",colMat:"light",colW:0.8},trim:"light",canopyNo:true,ok:"추정(1층 필로티=캠퍼스맵 주차장 층)"},/*i18n-skip*/
};

let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hashS=s=>{let h=7;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2;};
function segDist(px,pz,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return [Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz),t];}
function edgeDist(x,z,p){let m=1e9;for(let i=0;i<p.length;i++){const d=segDist(x,z,p[i],p[(i+1)%p.length])[0];if(d<m)m=d;}return m;}
// 연속 중복점, 일직선 점 제거
function clean(p){const o=[];for(const q of p){const l=o[o.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.05)o.push(q);}
  if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.05)o.pop();return o;}
// d 만큼 안(+)/밖(-)으로 옮긴 외곽선(마이터, 검사 없음)
function offsetRaw(p,d){const s=Math.sign(area(p))||1,n=p.length,o=[];
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];const e1=[b[0]-a[0],b[1]-a[1]],e2=[c[0]-b[0],c[1]-b[1]];const l1=Math.hypot(...e1)||1,l2=Math.hypot(...e2)||1;
    const n1=[-e1[1]/l1*s,e1[0]/l1*s],n2=[-e2[1]/l2*s,e2[0]/l2*s];let m=[n1[0]+n2[0],n1[1]+n2[1]];const ml=Math.hypot(...m);if(ml<1e-3)m=n1;else m=[m[0]/ml,m[1]/ml];
    const k=Math.sign(d)*Math.min(Math.abs(d)/Math.max(0.3,m[0]*n1[0]+m[1]*n1[1]),Math.abs(d)*2.5);o.push([b[0]+m[0]*k,b[1]+m[1]*k]);}return o;}
// 띠 모양 외곽선을 주축 방향 직사각형으로 바꾸고 폭을 width 로(toward 점 쪽으로) 넓힌다
function widenStrip(p,width,toward){let bi=0,bl=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];const L=Math.hypot(q[0]-p[i][0],q[1]-p[i][1]);if(L>bl){bl=L;bi=i;}}
  const a=p[bi],q=p[(bi+1)%p.length];const ax=[(q[0]-a[0])/bl,(q[1]-a[1])/bl],nn=[-ax[1],ax[0]];
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const r of p){const u=(r[0]-a[0])*ax[0]+(r[1]-a[1])*ax[1],v=(r[0]-a[0])*nn[0]+(r[1]-a[1])*nn[1];u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  const tv=(toward[0]-a[0])*nn[0]+(toward[1]-a[1])*nn[1];const extra=Math.max(0,width-(v1-v0));if(tv>v1)v1+=extra;else v0-=extra;
  const P=(u,v)=>[a[0]+ax[0]*u+nn[0]*v,a[1]+ax[1]*u+nn[1]*v];let r=[P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1)];if(Math.sign(area(r))!==Math.sign(area(p)))r.reverse();return r;}
// 안쪽으로 d 만큼 줄인 외곽선(마이터). 실패하면 null
function inset(p,d){const s=Math.sign(area(p))||1,n=p.length,o=[];
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];
    const e1=[b[0]-a[0],b[1]-a[1]],e2=[c[0]-b[0],c[1]-b[1]];const l1=Math.hypot(...e1)||1,l2=Math.hypot(...e2)||1;
    // 왼쪽 법선(-ez,ex)은 면적 부호가 +일 때 안쪽
    const n1=[-e1[1]/l1*s,e1[0]/l1*s],n2=[-e2[1]/l2*s,e2[0]/l2*s];let m=[n1[0]+n2[0],n1[1]+n2[1]];const ml=Math.hypot(...m);
    if(ml<1e-3)m=n1;else m=[m[0]/ml,m[1]/ml];const k=Math.min(d/Math.max(0.2,m[0]*n1[0]+m[1]*n1[1]),d*2.5);o.push([b[0]+m[0]*k,b[1]+m[1]*k]);}
  for(const q of o)if(!pip(q[0],q[1],p)||edgeDist(q[0],q[1],p)<d*0.5)return null;
  if(Math.sign(area(o))!==s||Math.abs(area(o))<Math.abs(area(p))*0.3)return null;return o;}

/* ───────── 절차 텍스처 (캔버스) ───────── */
function cv(N,M,rw){const c=document.createElement("canvas");c.width=N;c.height=M||N;return [c,c.getContext("2d",rw?{willReadFrequently:true}:undefined)];}
function tex(c,rx,ry,srgb){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);if(srgb!==false)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
// 얼룩: 창 아래로 흐른 빗물 자국 + 큰 얼룩 + 미세 노이즈 (회색조, 셰이더에서 곱함)
function grimeTex(){const N=256,[c,g]=cv(N);g.fillStyle="#fff";g.fillRect(0,0,N,N);sd=777;
  for(let i=0;i<60;i++){const x=rnd()*N,w=1+rnd()*3,y=rnd()*N,l=20+rnd()*90;const gr=g.createLinearGradient(0,y,0,y+l);gr.addColorStop(0,`rgba(40,36,30,${0.16+rnd()*0.2})`);gr.addColorStop(1,"rgba(40,36,30,0)");g.fillStyle=gr;
    g.fillRect(x,y,w,l);if(y+l>N){g.fillRect(x,y-N,w,l);}}
  for(let i=0;i<26;i++){const x=rnd()*N,y=rnd()*N,r=10+rnd()*36;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(60,55,45,${0.06+rnd()*0.08})`);gr.addColorStop(1,"rgba(60,55,45,0)");g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}
  for(let i=0;i<2500;i++){g.fillStyle=`rgba(0,0,0,${rnd()*0.06})`;g.fillRect(rnd()*N,rnd()*N,1+rnd()*2,1+rnd()*2);}
  return tex(c,1,1,false);}
// 콘크리트 마감(난간 두겁, 캐노피, 기둥): 거푸집 이음줄과 얼룩
function concreteTex(base,joint){const N=128,[c,g]=cv(N);g.fillStyle=base;g.fillRect(0,0,N,N);sd=hashS(base);
  for(let i=0;i<1600;i++){const v=rnd()<0.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${rnd()*0.07})`;g.fillRect(rnd()*N,rnd()*N,2,2);}
  g.fillStyle=joint;for(let x=0;x<N;x+=64)g.fillRect(x,0,1,N);g.fillRect(0,0,N,2);
  const gr=g.createLinearGradient(0,0,0,N);gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(1,"rgba(30,25,20,.18)");g.fillStyle=gr;g.fillRect(0,0,N,N);
  return tex(c,1/4,1/1.2);}
/* 옥상 마감(동마다 다르게): 채도 낮춘 초록 우레탄은 일부만, 회색 방수 시트, 자갈, 콘크리트 타일, 어두운 시트, 관정관은 옥상 정원.
   한 장 = 8m × 8m(옥상 UV 는 m 단위). 정점색 AO 는 쓰지 않는다. */
function roofTexOf(kind){const N=256,[c,g]=cv(N);sd=hashS(kind)+11;const F=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  if(kind==="green"){F("#71826b",0,0,N,N);for(let i=0;i<40;i++){g.fillStyle=`rgba(${rnd()<0.5?40:200},${rnd()<0.5?60:210},${rnd()<0.5?40:190},${0.03+rnd()*0.05})`;g.fillRect(0,rnd()*N,N,4+rnd()*12);}
    for(let i=0;i<30;i++){const x=rnd()*N,y=rnd()*N,r=6+rnd()*26;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,"rgba(60,55,45,.18)");gr.addColorStop(1,"rgba(60,55,45,0)");g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}
    F("rgba(30,35,30,.25)",0,0,N,2);F("rgba(30,35,30,.25)",0,0,2,N);}
  else if(kind==="grey"){F("#8f918d",0,0,N,N);for(let y=0;y<N;y+=32){F("rgba(0,0,0,.14)",0,y,N,2);F("rgba(255,255,255,.08)",0,y+2,N,2);}
    for(let i=0;i<14;i++)F(`rgba(${rnd()<0.5?60:150},${rnd()<0.5?60:150},${rnd()<0.5?60:150},.12)`,rnd()*N,rnd()*N,10+rnd()*40,8+rnd()*20);}
  else if(kind==="gravel"){F("#a49f94",0,0,N,N);for(let i=0;i<9000;i++){const v=110+rnd()*110|0;g.fillStyle=`rgb(${v},${v-4},${v-12})`;g.fillRect(rnd()*N,rnd()*N,1+rnd()*2,1+rnd()*2);}}
  else if(kind==="tile"){F("#b4aea2",0,0,N,N);for(let y=0;y<N;y+=19)for(let x=0;x<N;x+=19){const v=rnd()*20-10;g.fillStyle=`rgb(${180+v},${174+v},${162+v})`;g.fillRect(x+1,y+1,17,17);}}
  else if(kind==="dark"){F("#5e6163",0,0,N,N);for(let y=0;y<N;y+=40)F("rgba(0,0,0,.25)",0,y,N,2);for(let i=0;i<1500;i++){g.fillStyle=`rgba(255,255,255,${rnd()*0.05})`;g.fillRect(rnd()*N,rnd()*N,2,2);}}
  else if(kind==="garden"){F("#5d7a45",0,0,N,N);for(let i=0;i<5000;i++){g.fillStyle=`hsl(${85+rnd()*30},${30+rnd()*20}%,${25+rnd()*20}%)`;g.fillRect(rnd()*N,rnd()*N,2,2+rnd()*3);}
    F("#9a7b58",0,110,N,34);for(let x=0;x<N;x+=8)F("rgba(0,0,0,.25)",x,110,1,34);F("#c9c2b2",120,0,22,N);for(let i=0;i<10;i++){const x=rnd()*N,y=rnd()*N;g.fillStyle="#3f5a32";g.beginPath();g.arc(x,y,6+rnd()*8,0,7);g.fill();}}
  else if(kind==="giwa"){F("#4b5056",0,0,N,N);for(let y=0;y<N;y+=8){F("rgba(0,0,0,.35)",0,y,N,2);F("rgba(255,255,255,.07)",0,y+3,N,2);}for(let x=0;x<N;x+=10)F("rgba(0,0,0,.18)",x,0,2,N);}
  for(let i=0;i<1200;i++){g.fillStyle=`rgba(0,0,0,${rnd()*0.05})`;g.fillRect(rnd()*N,rnd()*N,2,2);}
  const r=kind==="garden"?1/22:1/8;const t=tex(c,r,r);t.anisotropy=8;return t;}
// 화강석 띠
function graniteTex(){const N=128,[c,g]=cv(N);g.fillStyle="#6f6a64";g.fillRect(0,0,N,N);sd=4321;
  for(let i=0;i<3000;i++){const v=rnd();g.fillStyle=v<0.4?"rgba(30,28,26,.5)":v<0.75?"rgba(160,152,142,.45)":"rgba(220,214,204,.35)";g.fillRect(rnd()*N,rnd()*N,1+rnd()*1.5,1+rnd()*1.5);}
  g.fillStyle="rgba(20,18,16,.55)";for(let x=0;x<N;x+=48)g.fillRect(x,0,1,N);g.fillRect(0,N-1,N,1);
  return tex(c,1/2.4,1/0.8);}
// 실외기: 옆면 통풍 살 + 윗면 팬
function acTex(){const N=64,[c,g]=cv(N);g.fillStyle="#c9ccc9";g.fillRect(0,0,N,N);g.fillStyle="#9aa09d";for(let y=8;y<N-6;y+=4)g.fillRect(6,y,N-12,2);
  g.strokeStyle="#5d625f";g.lineWidth=3;g.beginPath();g.arc(N/2,N/2,18,0,7);g.stroke();g.fillStyle="#3c403e";g.beginPath();g.arc(N/2,N/2,15,0,7);g.fill();g.fillStyle="#7d827f";g.fillRect(N/2-1,N/2-15,2,30);g.fillRect(N/2-15,N/2-1,30,2);
  g.fillStyle="rgba(0,0,0,.25)";g.fillRect(0,N-3,N,3);return tex(c,1,1);}
// 물탱크(FRP 패널): 1m 격자
function tankTex(){const N=64,[c,g]=cv(N);g.fillStyle="#cfd8dc";g.fillRect(0,0,N,N);g.fillStyle="#9fb0b8";for(let i=0;i<=N;i+=16){g.fillRect(i,0,2,N);g.fillRect(0,i,N,2);}
  for(let i=0;i<300;i++){g.fillStyle=`rgba(80,70,50,${Math.random()*0.08})`;g.fillRect(Math.random()*N,Math.random()*N,2,2);}return tex(c,1,1);}
// 옥상 계단실: 콘크리트 + 철문 (모든 면에 문이 있어도 옥상 거리에서는 자연스럽다)
function stairTex(){const N=64,[c,g]=cv(N);g.fillStyle="#d3cdc1";g.fillRect(0,0,N,N);for(let i=0;i<400;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*0.06})`;g.fillRect(Math.random()*N,Math.random()*N,2,2);}
  g.fillStyle="#6b7378";g.fillRect(24,26,16,38);g.fillStyle="#4b5256";g.fillRect(36,44,2,4);g.fillStyle="#b9b2a5";g.fillRect(0,0,N,5);
  const gr=g.createLinearGradient(0,40,0,N);gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(1,"rgba(40,30,20,.25)");g.fillStyle=gr;g.fillRect(0,40,N,24);return tex(c,1,1);}
// 출입구 유리문(낮) / 불빛(밤)
function doorTex(lit){const W=128,H=96,[c,g]=cv(W,H);
  if(lit){g.fillStyle="#000";g.fillRect(0,0,W,H);g.fillStyle="#ffdca0";g.fillRect(6,8,W-12,H-8);g.fillStyle="#000";for(let x=6;x<W;x+=29)g.fillRect(x,8,3,H);g.fillRect(0,30,W,3);return tex(c,1,1);}
  g.fillStyle="#2b3238";g.fillRect(0,0,W,H);const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,"#7f98aa");gr.addColorStop(0.5,"#35485a");gr.addColorStop(1,"#5c7385");g.fillStyle=gr;g.fillRect(6,8,W-12,H-8);
  g.fillStyle="#2b3238";for(let x=6;x<W;x+=29)g.fillRect(x,8,3,H);g.fillRect(0,30,W,3);g.fillStyle="rgba(255,255,255,.18)";g.fillRect(10,34,10,H);g.fillRect(68,34,6,H);
  g.fillStyle="#c9c2b4";g.fillRect(56,58,2,14);g.fillRect(70,58,2,14);return tex(c,1,1);}
/* 사진 기반 랜드마크 외벽 (12m × 2층 = 7.6 텍스처미터 반복). 색은 위키미디어 공용 사진에서 잰 값(조명 보정해 조금 밝게).
   mode 0 = 낮 색, 1 = 밤 불빛(emissive), 2 = 창 마스크(반사). 같은 시드로 그려 세 장의 창 위치가 같다.
   위에서 아래로 그린다(flipY=false 로 위가 위). 한 층 = 120px, 1m = 32px. */
const PX=32,FH=120,TW=384,TH=240;
function noiseFill(g,W,H,a,n){for(let i=0;i<(n||2500);i++){const v=rnd()<0.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${rnd()*a})`;g.fillRect(rnd()*W,rnd()*H,1+rnd()*2,1+rnd()*2);}}
function brickFill(g,W,H,base,hue,sat,lum,var_){g.fillStyle=base;g.fillRect(0,0,W,H);const bh=3,bw=8;
  for(let y=0;y<H;y+=bh)for(let x=-(y/bh%2)*bw/2;x<W;x+=bw){g.fillStyle=`hsl(${hue+rnd()*6-3},${sat+rnd()*8-4}%,${lum+(rnd()-0.5)*var_}%)`;g.fillRect(x,y,bw-1,bh-1);}}
const litCol=()=>`rgba(255,${rnd()<0.35?236:212},${rnd()<0.35?188:128},${0.6+rnd()*0.4})`;
// 밤 창: NightLights(night-lights.js)가 있으면 모든 창을 그려 두고 켜고 끄기, 색, 밝기는 셰이더가 정한다(난수 소비는 그대로)
const NL=window.NightLights&&!NightLights.off?NightLights:null;const onP=p=>NL?1.01:p;
// 랜드마크 외벽 텍스처 한 장(12m, 2층) 안의 창 칸 수(NightLights)
const NL_CELLS={admin:[8,2],gwj:[8,2],music:[4,2],tan:[4,2]};
const FACADE={
 // 행정관: 층마다 두꺼운 흰 슬래브 띠 + 1.5m 간격 세로 핀, 칸 안쪽은 그늘진 벽과 짙은 유리
 admin(g,mode){const W=TW,H=TH;if(mode===0){g.fillStyle="#dfe2e2";g.fillRect(0,0,W,H);noiseFill(g,W,H,0.05);}else{g.fillStyle="#000";g.fillRect(0,0,W,H);}
  for(let f=0;f<2;f++){const y0=f*FH;const slab=18;
    for(let x=0;x<W;x+=48){const cx=x+10,cw=38,cy=y0+slab,ch=FH-slab;
      if(mode===0){const gr=g.createLinearGradient(cx,cy,cx+cw,cy);gr.addColorStop(0,"#8e9396");gr.addColorStop(0.3,"#b2b6b8");gr.addColorStop(1,"#c3c6c7");g.fillStyle=gr;g.fillRect(cx,cy,cw,ch);
        const wy=cy+14,wh=ch-30;const g2=g.createLinearGradient(cx,wy,cx+cw,wy+wh);g2.addColorStop(0,"#3c4a57");g2.addColorStop(0.6,"#283541");g2.addColorStop(1,"#4a5a68");g.fillStyle=g2;g.fillRect(cx+5,wy,cw-10,wh);
        g.fillStyle="rgba(255,255,255,.12)";g.fillRect(cx+cw-12,wy,5,wh);g.fillStyle="#6e7478";g.fillRect(cx+cw/2,wy,1,wh);
        const sh=g.createLinearGradient(0,cy,0,cy+16);sh.addColorStop(0,"rgba(20,25,30,.45)");sh.addColorStop(1,"rgba(20,25,30,0)");g.fillStyle=sh;g.fillRect(cx,cy,cw,16);
        g.fillStyle="#eef0f0";g.fillRect(x,y0+slab,10,FH-slab);g.fillStyle="rgba(0,0,0,.08)";g.fillRect(x+8,y0+slab,2,FH-slab);}
      else if(mode===1){if(rnd()<onP(0.4)){g.fillStyle=litCol();g.fillRect(cx+5,cy+14,cw-10,ch-30);}}
      else{g.fillStyle="#fff";g.fillRect(cx+5,cy+14,cw-10,ch-30);}}
    if(mode===0){g.fillStyle="#e9ebeb";g.fillRect(0,y0,W,slab);g.fillStyle="rgba(0,0,0,.12)";g.fillRect(0,y0+slab-2,W,2);}}},
 // 관정관: 샴페인색 세로 패널(1.5m), 좁고 긴 창이 칸마다 반 층씩 엇갈림, 창 한쪽에 깊이 그림자
 gwj(g,mode){const W=TW,H=TH;if(mode===0){g.fillStyle="#c3b08a";g.fillRect(0,0,W,H);for(let x=0;x<W;x+=48){const v=rnd()<0.5?255:40;g.fillStyle=`rgba(${v},${v},${v},${rnd()*0.05})`;g.fillRect(x,0,48,H);g.fillStyle="rgba(60,50,30,.25)";g.fillRect(x,0,1,H);}noiseFill(g,W,H,0.04);}
  else{g.fillStyle="#000";g.fillRect(0,0,W,H);}
  for(let col=0;col<8;col++){const x=col*48+10+(col%3)*3,w=22;const off=(col%2)*FH/2;
    for(let k=-1;k<2;k++){const y=off+k*FH+18,h=FH*0.68;if(y+h<0||y>H)continue;
      if(mode===0){const gr=g.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,"#a9bccb");gr.addColorStop(0.5,"#6f8597");gr.addColorStop(1,"#8ea3b3");g.fillStyle=gr;g.fillRect(x,y,w,h);
        g.fillStyle="rgba(40,30,15,.35)";g.fillRect(x+w,y,6,h);g.fillStyle="rgba(255,250,235,.35)";g.fillRect(x-3,y,3,h);g.fillStyle="rgba(255,255,255,.18)";g.fillRect(x+3,y,4,h);}
      else if(mode===1){if(rnd()<onP(0.45)){g.fillStyle=litCol();g.fillRect(x,y,w,h);}}
      else{g.fillStyle="#fff";g.fillRect(x,y,w,h);}}}},
 // 음대: 진갈색 벽돌, 3m 간격의 작은 세로 창(0.9×1.6m), 회색 창틀
 music(g,mode){const W=TW,H=TH;if(mode===0){brickFill(g,W,H,"#5e5044",26,18,38,9);noiseFill(g,W,H,0.05);}else{g.fillStyle="#000";g.fillRect(0,0,W,H);}
  for(let f=0;f<2;f++)for(let i=0;i<4;i++){const x=i*96+34,y=f*FH+34,w=29,h=52;
    if(mode===0){g.fillStyle="#9aa3a6";g.fillRect(x-3,y-3,w+6,h+6);const gr=g.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,"#6f8a90");gr.addColorStop(1,"#33454c");g.fillStyle=gr;g.fillRect(x,y,w,h);g.fillStyle="#9aa3a6";g.fillRect(x,y+h*0.38,w,2);g.fillStyle="#b7b0a2";g.fillRect(x-4,y+h+3,w+8,3);}
    else if(mode===1){if(rnd()<onP(0.4)){g.fillStyle=litCol();g.fillRect(x,y,w,h);}}else{g.fillStyle="#fff";g.fillRect(x,y,w,h);}}},
 // 박물관: 베이지 석재 패널(1.2×0.6m), 창 없음
 museum(g,mode){const W=TW,H=TH;if(mode!==0){g.fillStyle="#000";g.fillRect(0,0,W,H);return;}
  g.fillStyle="#cbbfb6";g.fillRect(0,0,W,H);for(let y=0,r=0;y<H;y+=19.2,r++)for(let x=(r%2)*19;x<W+38;x+=38.4){g.fillStyle=`rgba(${rnd()<0.5?255:90},${rnd()<0.5?245:80},${rnd()<0.5?235:70},${rnd()*0.09})`;g.fillRect(x,y,38.4,19.2);g.fillStyle="rgba(70,60,55,.35)";g.fillRect(x,y,38.4,1);g.fillRect(x,y,1,19.2);}
  noiseFill(g,W,H,0.04);},
 // 관악사 901: 황갈색 벽돌, 흰 창틀 작은 창(1.2×1.3m), 3m 간격
 tan(g,mode){const W=TW,H=TH;if(mode===0){brickFill(g,W,H,"#c9ab8c",29,32,70,6);noiseFill(g,W,H,0.04);}else{g.fillStyle="#000";g.fillRect(0,0,W,H);}
  for(let f=0;f<2;f++)for(let i=0;i<4;i++){const x=i*96+28,y=f*FH+40,w=38,h=42;
    if(mode===0){g.fillStyle="#f2f2ee";g.fillRect(x-3,y-3,w+6,h+6);const gr=g.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,"#9fb8b8");gr.addColorStop(1,"#4b6466");g.fillStyle=gr;g.fillRect(x,y,w,h);g.fillStyle="#f2f2ee";g.fillRect(x+w/2-1,y,2,h);g.fillRect(x,y+h*0.3,w,2);}
    else if(mode===1){if(rnd()<onP(0.55)){g.fillStyle=litCol();g.fillRect(x,y,w,h);}}else{g.fillStyle="#fff";g.fillRect(x,y,w,h);}}},
};
function facadeMat(key){const mk=mode=>{const [c,g]=cv(TW,TH);sd=hashS(key)+1;FACADE[key](g,mode);const t=tex(c,1/12,1/7.6,mode!==2);t.flipY=false;return t;};
  const m=new T.MeshLambertMaterial({color:"#ffffff",map:mk(0),emissive:0xffcf73,emissiveMap:mk(1),emissiveIntensity:0});m.userData.spec=mk(2);m.userData.key=key;return m;}
// 하늘 반사용 환경 맵(등장방형): 하늘 그라디언트 + 지평선의 나무, 건물 실루엣 + 땅
function envTex(){const W=256,H=128,[c,g]=cv(W,H);const gr=g.createLinearGradient(0,0,0,H/2);gr.addColorStop(0,"#5f8fc4");gr.addColorStop(0.75,"#a9c6dc");gr.addColorStop(1,"#dbe6ea");g.fillStyle=gr;g.fillRect(0,0,W,H/2);
  g.fillStyle="#f4f6f4";for(let i=0;i<9;i++){const x=Math.random()*W,y=18+Math.random()*30;g.globalAlpha=0.35;g.beginPath();g.ellipse(x,y,14+Math.random()*20,4+Math.random()*4,0,0,7);g.fill();}g.globalAlpha=1;
  g.fillStyle="#56634f";for(let x=0;x<W;x+=3){const h=4+Math.random()*7+(Math.sin(x/17)+1)*3;g.fillRect(x,H/2-h,3,h);}
  g.fillStyle="#8d8b84";for(let x=0;x<W;x+=11+Math.random()*14){const h=6+Math.random()*12;g.fillRect(x,H/2-h,7+Math.random()*8,h);}
  const g2=g.createLinearGradient(0,H/2,0,H);g2.addColorStop(0,"#8a877c");g2.addColorStop(1,"#6b6960");g.fillStyle=g2;g.fillRect(0,H/2,W,H/2);
  const t=new T.CanvasTexture(c);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace;return t;}
// 창 위치 마스크(specularMap): 한 칸 = 창 하나, 한 층, flipY=false (textures.js 의 사진, 밤 창문과 같은 방향)
function specTex(st){const N=64,[c,g]=cv(N);const w=WIN[st]||WIN.brick;g.fillStyle="#101010";g.fillRect(0,0,N,N);g.fillStyle="#ffffff";g.fillRect(w[0]*N,w[1]*N,(w[2]-w[0])*N,(w[3]-w[1])*N);
  const t=tex(c,1/BAY,1/FLOOR,false);t.flipY=false;return t;}

/* ───────── 벽 셰이더 보강 ─────────
   - 얼룩 텍스처(1장 공유), 용도별 밤 창문 밝기(blit 속성 = 밝기, 부호 = 가까이(+)/멀리(-) 지오메트리)
   - 창 안쪽 방 흉내(interior mapping): 가까운 건물에서만, 창 사각형(bWin, 한 칸 안 비율, 위→아래) 안의 픽셀에
     시선 방향으로 상자 방(뒷벽, 옆벽, 바닥, 천장)을 그려 깊이감을 준다. 텍스처 없이 계산만, 방마다 색, 블라인드가 다르다. */
let GRIME_T=null;const U_DAY={value:1};
// 하늘, 땅 채움빛(매시간 3회차): 그늘진 외벽이 거의 검게 뜨던 것. 반구광 색×세기에 비례(밤, 비엔 자동으로 약해짐), 해를 등진 면에 더 많이.
const U_FILL={value:new T.Color(0,0,0)};
function patchWall(m,amt){if(m.userData.bldPatched)return;m.userData.bldPatched=true;m.vertexColors=true;
  const U={bGrime:{value:GRIME_T},bGrimeAmt:{value:amt},bWin:{value:new T.Vector4(0,0,0,0)},bCell:{value:new T.Vector2(BAY,FLOOR)},bInt:{value:0},bDay:U_DAY,bFill:U_FILL};m.userData.bldU=U;
  const prev=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{if(prev&&prev!==T.Material.prototype.onBeforeCompile)prev(sh,r);Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute float blit;varying float vBLit;varying float vNear;varying vec2 vBUv;varying vec3 vBWp;varying vec3 vBWn;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvBLit=abs(blit);vNear=step(0.0,blit);vBUv=uv;vBWp=(modelMatrix*vec4(transformed,1.0)).xyz;vBWn=normalize(mat3(modelMatrix)*objectNormal);");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform sampler2D bGrime;uniform float bGrimeAmt;uniform vec4 bWin;uniform vec2 bCell;uniform float bInt;uniform float bDay;uniform vec3 bFill;varying float vBLit;varying float vNear;varying vec2 vBUv;varying vec3 vBWp;varying vec3 vBWn;")
      .replace("#include <map_fragment>",`#include <map_fragment>
{float gr=texture2D(bGrime,vec2(vBUv.x/23.0,vBUv.y/11.4)).r;diffuseColor.rgb*=mix(1.0,gr,bGrimeAmt);}
#ifdef USE_MAP
if(vNear>0.5){float bLum=dot(sampledDiffuseColor.rgb,vec3(0.299,0.587,0.114));diffuseColor.rgb*=1.0+clamp((dFdx(bLum)+dFdy(bLum))*1.6,-0.13,0.13);}
#endif
if(bInt>0.0&&vNear>0.5){vec2 cc=vec2(vBUv.x/bCell.x,vBUv.y/bCell.y);vec2 id=floor(cc);vec2 f=fract(cc);
  if(f.x>bWin.x&&f.x<bWin.z&&f.y>bWin.y&&f.y<bWin.w){
    vec3 q=vec3((f.x-bWin.x)/(bWin.z-bWin.x),1.0-(f.y-bWin.y)/(bWin.w-bWin.y),0.0);
    vec3 N=normalize(vBWn);vec3 Tg=normalize(vec3(-N.z,0.0,N.x)+1e-5);vec3 V=normalize(vBWp-cameraPosition);
    vec3 d=vec3(dot(V,Tg),V.y,-dot(V,N));d.x=abs(d.x)<1e-4?1e-4:d.x;d.y=abs(d.y)<1e-4?1e-4:d.y;
    float DP=1.4;vec3 tt=vec3(((d.x>0.0?1.0:0.0)-q.x)/d.x,((d.y>0.0?1.0:0.0)-q.y)/d.y,DP/max(d.z,0.05));
    float t=min(min(tt.x,tt.y),tt.z);vec3 h=q+d*t;
    float rn=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453),rn2=fract(rn*17.31);
    vec3 wallc=mix(vec3(0.80,0.77,0.70),vec3(0.70,0.75,0.78),rn);vec3 c;
    if(t==tt.z){c=wallc*(0.78+0.12*step(0.55,fract(h.x*2.0+rn)));}
    else if(t==tt.x){c=wallc*0.66;}
    else if(d.y<0.0){c=mix(vec3(0.33,0.28,0.24),vec3(0.42,0.40,0.38),rn2);}
    else{c=vec3(0.86,0.86,0.82);}
    c*=mix(1.0,0.5,clamp(h.z/DP,0.0,1.0));
    if(rn2>0.68&&q.y>1.0-0.55*rn)c=vec3(0.82,0.79,0.70);
    float k=bInt*mix(0.25,1.0,bDay);diffuseColor.rgb=mix(diffuseColor.rgb,c*mix(0.35,1.0,bDay),k);}}`)
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n"+(NL?"":"totalEmissiveRadiance*=vBLit;"))// NightLights 가 있으면 vBLit = 용도(정수부)+건물 시드(소수부)
      .replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n{float bSk=1.0;\n#if NUM_DIR_LIGHTS > 0\nbSk=1.0-0.75*max(dot(normal,directionalLights[0].direction),0.0);\n#endif\nreflectedLight.indirectDiffuse+=bFill*bSk*BRDF_Lambert(material.diffuseColor);}");};
  const key=(m.customProgramCacheKey&&m.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey)?m.customProgramCacheKey.bind(m):null;
  m.customProgramCacheKey=()=>"bld-wall3|"+(key?key():"");m.needsUpdate=true;}
// 창 안쪽 방 흉내 켜기: rect = 한 칸 안 창 비율 [x0,y0,x1,y1](위→아래), bayU = 한 칸 가로(텍스처 m), strength 0~1
function setInterior(m,rect,bayU,strength){const U=m.userData.bldU;if(!U||!rect)return;U.bWin.value.set(rect[0],rect[1],rect[2],rect[3]);U.bCell.value.set(bayU,FLOOR);U.bInt.value=strength;}

/* ───────── 지오메트리 빌더 ───────── */
function Acc(){return {pos:[],nor:[],uv:[],col:[],lit:[]};}
function tri(A,a,b,c,n,ua,ub,uc,ca,cb,cc,lit){for(const [p,u,k] of [[a,ua,ca],[b,ub,cb],[c,uc,cc]]){A.pos.push(p[0],p[1],p[2]);A.nor.push(n[0],n[1],n[2]);A.uv.push(u[0],u[1]);A.col.push(k,k,k);A.lit.push(lit);}}
// 벽 사각형: a,b 는 [x,z], 아래/위 높이는 꼭짓점별. n 바깥 법선. 감김은 법선에 맞춰 자동
function quad(A,a,b,ya0,yb0,ya1,yb1,n,ua,ub,va0,vb0,va1,vb1,ca0,cb0,ca1,cb1,lit){if(ya1-ya0<0.01&&yb1-yb0<0.01)return;
  const P0=[a[0],ya0,a[1]],P1=[b[0],yb0,b[1]],P2=[b[0],yb1,b[1]],P3=[a[0],ya1,a[1]];const N=[n[0],0,n[1]];
  // (P1-P0)×(P2-P0) 의 수평 성분이 n 과 같은 방향이면 그대로
  const ex=P1[0]-P0[0],ez=P1[2]-P0[2];const cx=-ez,cz=ex;// 위쪽(+y)과의 외적 방향 근사
  const flip=(cx*n[0]+cz*n[1])<0;
  if(!flip){tri(A,P0,P1,P2,N,[ua,va0],[ub,vb0],[ub,vb1],ca0,cb0,cb1,lit);tri(A,P0,P2,P3,N,[ua,va0],[ub,vb1],[ua,va1],ca0,cb1,ca1,lit);}
  else{tri(A,P0,P2,P1,N,[ua,va0],[ub,vb1],[ub,vb0],ca0,cb1,cb0,lit);tri(A,P0,P3,P2,N,[ua,va0],[ua,va1],[ub,vb1],ca0,ca1,cb1,lit);}}
// 수평 면(옥상, 처마 밑): contour [x,z][], holes, 높이 y, up=true 면 위를 봄
function cap(A,contour,holes,y0,up,lit,k){const yF=typeof y0==="function"?y0:()=>y0;const toV=p=>new T.Vector2(p[0],p[1]);let C=contour.map(toV);if(T.ShapeUtils.isClockWise(C))C.reverse();
  const Hs=(holes||[]).map(h=>{let v=h.map(toV);if(!T.ShapeUtils.isClockWise(v))v.reverse();return v;});
  const faces=T.ShapeUtils.triangulateShape(C,Hs);const all=C.concat(...Hs);const N=[0,up?1:-1,0];
  for(const f of faces){const a=all[f[0]],b=all[f[1]],c=all[f[2]];
    // 위에서 볼 때(+y) 반시계여야 위를 봄: x-z 평면에서 (b-a)×(c-a) 의 y = (bz-az)(cx-ax)-(bx-ax)(cz-az)
    const cr=(b.y-a.y)*(c.x-a.x)-(b.x-a.x)*(c.y-a.y);const P=v=>[v.x,yF(v.x,v.y),v.y],U=v=>[v.x,-v.y];
    if((cr>0)===up)tri(A,P(a),P(b),P(c),N,U(a),U(b),U(c),k,k,k,lit);else tri(A,P(a),P(c),P(b),N,U(a),U(c),U(b),k,k,k,lit);}}
function toGeo(list,far){// list: [Acc, materialIndex][] → BufferGeometry with groups. far 면 blit 부호를 -(셰이더가 멀리로 앎)
  let n=0;for(const [A] of list)n+=A.pos.length/3;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),col=new Float32Array(n*3),lit=new Float32Array(n);
  const g=new T.BufferGeometry();let o=0;
  for(const [A,mi] of list){const k=A.pos.length/3;if(!k)continue;pos.set(A.pos,o*3);nor.set(A.nor,o*3);uv.set(A.uv,o*2);col.set(A.col,o*3);lit.set(A.lit,o);g.addGroup(o,k,mi);o+=k;}
  g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));g.setAttribute("uv",new T.BufferAttribute(uv,2));
  g.setAttribute("color",new T.BufferAttribute(col,3));if(far)for(let i=0;i<lit.length;i++)lit[i]=-Math.abs(lit[i]);g.setAttribute("blit",new T.BufferAttribute(lit,1));g.computeBoundingBox();g.computeBoundingSphere();window.MemDiet?.scrap(...list.map(e=>e[0]));return g;}

/* ───────── 인스턴스 소품 ─────────
   종류마다 InstancedMesh 하나(그리기 호출 = 종류 수, 약 10). 가까운 건물의 소품만 행렬을 채우고 먼 건물은 0 크기로 둔다. */
const ITEMS={};// type → [{m,b}]
const o3=new T.Object3D();
function addItem(type,x,y,z,sx,sy,sz,ry,b){o3.position.set(x,y,z);o3.rotation.set(0,ry||0,0);o3.scale.set(sx,sy,sz);o3.updateMatrix();(ITEMS[type]=ITEMS[type]||[]).push({m:o3.matrix.clone(),b});}

// 실사 외벽 목록(tex/facades/facades.json). 없거나 실패하면 {}
const FAC_DIR="tex/facades/";
function loadFacList(){return new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;res(v||{});}};setTimeout(()=>fin({}),4000);
  try{fetch(FAC_DIR+"facades.json",{cache:"no-cache"}).then(r=>r.ok?r.json():{}).then(j=>fin(j&&typeof j==="object"?j:{})).catch(()=>fin({}));}catch(e){fin({});}});}
// facades.json 한 항목 정리: 경로(tex/… 그대로 또는 tex/facades/ 기준), windows 목록 → 한 칸 창 비율 win, 칸 수 baysPerTile
const facPath=f=>/^(tex\/|\/|https?:)/.test(f)?f:FAC_DIR+f;
function facNorm(fe){if(!fe||!fe.file)return null;const o=Object.assign({},fe);const fpt=Math.max(1,Math.round(o.floorsPerTile||1));
  if(!o.win&&Array.isArray(o.windows)&&o.windows.length){const w0=o.windows.reduce((a,w)=>w[1]<a[1]-1e-3||(Math.abs(w[1]-a[1])<1e-3&&w[0]<a[0])?w:a,o.windows[0]);
    const row=o.windows.filter(w=>Math.abs(w[1]-w0[1])<0.02);const bays=o.baysPerTile||row.length||1;o.baysPerTile=bays;
    const cx=Math.floor(w0[0]*bays),cy=Math.floor(w0[1]*fpt);o.win=[w0[0]*bays-cx,w0[1]*fpt-cy,w0[2]*bays-cx,w0[3]*fpt-cy];}
  o.glassK=o.glass===true?0.35:+o.glass||0;o.ok=o.status==="확인"||o.status==="확인됨";return o;}/*i18n-skip*/
// 한 동의 실사 외벽 재질: 이미지가 오면 map 을 채우고, 창 마스크로 밤 불빛, 반사 맵을 만든다
function facMat(dong,fe){const m=new T.MeshLambertMaterial({color:"#ffffff",map:null,emissive:0xffcf73,emissiveIntensity:0});
  if(fe.wallColor)m.color.set(fe.wallColor);m.userData.fac=dong;
  const im=new Image();im.onload=()=>{try{
      const fpt=Math.max(1,Math.round(fe.floorsPerTile||1)),tw=+fe.tileWidthM||BAY*2,bays=Math.max(1,Math.round(fe.baysPerTile||tw/3));
      const t=new T.Texture(im);t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.repeat.set(1/tw,1/(fpt*FLOOR));t.needsUpdate=true;
      // 창 마스크(칸 × 층): win 비율이 있으면 그 사각형, 없으면 어둡고 푸른 픽셀
      const W=256,H=Math.max(32,Math.round(256*im.height/im.width)),[c,g]=cv(W,H,true);g.drawImage(im,0,0,W,H);const px=g.getImageData(0,0,W,H).data;c.width=c.height=0;
      const [lc,lg]=cv(W,H,!fe.win),[sc,sg]=cv(W,H,!fe.win);lg.fillStyle="#000";lg.fillRect(0,0,W,H);sg.fillStyle="#101010";sg.fillRect(0,0,W,H);sd=hashS(dong)+3;
      const cw=W/bays,ch=H/fpt;
      for(let j=0;j<fpt;j++)for(let i=0;i<bays;i++){const on=rnd()<onP(0.4),col=litCol();
        if(fe.win){const w=fe.win;const x=i*cw+w[0]*cw,y=j*ch+w[1]*ch,ww=(w[2]-w[0])*cw,hh=(w[3]-w[1])*ch;if(on){lg.fillStyle=col;lg.fillRect(x,y,ww,hh);}sg.fillStyle="#fff";sg.fillRect(x,y,ww,hh);}
        else{const ld=lg.getImageData(i*cw|0,j*ch|0,Math.ceil(cw),Math.ceil(ch)),sdd=sg.getImageData(i*cw|0,j*ch|0,Math.ceil(cw),Math.ceil(ch));
          const rgb=col.match(/\d+/g).map(Number);
          for(let y=0;y<ld.height;y++)for(let x=0;x<ld.width;x++){const X=(i*cw|0)+x,Y=(j*ch|0)+y;if(X>=W||Y>=H)continue;const k=(Y*W+X)*4,r=px[k],gg=px[k+1],b=px[k+2];const lum=0.3*r+0.59*gg+0.11*b;
            if(lum<95&&b>=r-6){const o=(y*ld.width+x)*4;if(on){ld.data[o]=rgb[0];ld.data[o+1]=rgb[1];ld.data[o+2]=rgb[2];ld.data[o+3]=255;}sdd.data[o]=sdd.data[o+1]=sdd.data[o+2]=255;sdd.data[o+3]=255;}}
          lg.putImageData(ld,i*cw|0,j*ch|0);sg.putImageData(sdd,i*cw|0,j*ch|0);}}
      const e=new T.CanvasTexture(lc);e.wrapS=e.wrapT=T.RepeatWrapping;e.flipY=false;e.colorSpace=T.SRGBColorSpace;e.repeat.copy(t.repeat);
      const sp=new T.CanvasTexture(sc);sp.wrapS=sp.wrapT=T.RepeatWrapping;sp.flipY=false;sp.repeat.copy(t.repeat);
      m.map=t;m.emissiveMap=e;m.color.set("#ffffff");const gl=fe.glassK||0;
      if(fe.win)setInterior(m,fe.win,tw/bays,0.55);
      if(gl>0&&API._env){m.envMap=API._env;m.combine=T.MixOperation;m.specularMap=sp;m.userData.refl=Math.min(0.6,gl);m.reflectivity=m.userData.refl;}
      m.needsUpdate=true;API.stats.facLoaded=(API.stats.facLoaded||0)+1;}catch(err){console.warn("[buildings] facade",dong,err);}};
  im.onerror=()=>{API.stats.facFail=(API.stats.facFail||0)+1;};im.src=facPath(fe.file);
  // 노멀 맵(OpenGL +Y): 알베도와 같은 반복
  if(fe.normal){const nm=new Image();nm.onload=()=>{const fpt=Math.max(1,Math.round(fe.floorsPerTile||1)),tw=+fe.tileWidthM||BAY*2;const t=new T.Texture(nm);t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;
      t.repeat.set(1/tw,1/(fpt*FLOOR));t.needsUpdate=true;m.normalMap=t;m.normalScale.set(0.8,-0.8);m.needsUpdate=true;};nm.src=facPath(fe.normal);}
  return m;}

async function run(G){
  let t0=performance.now();const B=G.B,MATS=G.MATS,scene=G.scene,hAt=window.Roads?.groundHeight||G.hAt;
  const fallbackBuildings=[];
  for(const b of B){
    if(G.D.b[b.i].osmWay===1138174384&&window.GatePlaza&&!GatePlaza.off){b.custom=true;continue;}
    if(b.layer>0||b.shelterType){b.custom=true;continue;}// Keep elevated spans clear in both detail levels.
    // 전용 모듈이 따로 짓는 건물: 아래 건너뛰기 줄마다 b.custom=true 로 표시한다(real-details.js 벽 동 번호 등 일반 상자 기준 장식이 이 표시를 보고 건너뜀)
    if(b.name==="버들골 풍산마당"&&!(window.Pungsan&&Pungsan.off)){b.custom=true;continue;}// pungsan.js 가 원형극장·금속 셸로 따로 짓는다
    if(window.Pavilion&&!Pavilion.off&&Pavilion.owns&&Pavilion.owns(b)){b.custom=true;continue;}// pavilion.js 가 관악산 숲속 이름 없는 작은 건물을 정자로 따로 짓는다(b.p 는 기둥만 막게 바꿈)
    if(b.dong==="129"&&window.Sangsan&&!Sangsan.off){b.custom=true;continue;}// sangsan.js 가 상산수리과학관(원통 타워+곡면 저층부)으로 따로 짓는다. 충돌, 길찾기 외곽(b.p)은 그대로
    if((b.dong==="62"||b.dong==="62-1")&&QS.get("clib")!=="0"){b.custom=true;continue;}// central-library.js 가 중앙도서관 본관, 관정관을 따로 짓는다
    if(b.dong==="64"&&QS.get("ibk")!=="0"){b.custom=true;continue;}// ibk-center.js 가 루버, 계단, 기운 측벽으로 따로 짓는다(충돌, 길찾기 외곽 b.p 는 그대로)
    if(b.dong==="58"&&QS.get("skh")!=="0"){b.custom=true;continue;}// sk-hall.js 가 SK경영관(벽돌 두 동, 삼각 돌출창, 반원 매스와 둥근 천창)을 따로 짓는다(b.p 그대로)
    if(b.dong==="223"&&window.Woosuk&&!Woosuk.off){b.custom=true;continue;}// woosuk.js 가 우석경제관(밝은 회색 석재 패널 네모 창, 짙은 유리 상자 동, 석재 캐노피)을 따로 짓는다(b.p 그대로)
    if(b.dong==="63"&&window.StudentHall&&!StudentHall.off){b.custom=true;continue;}// student-hall.js 가 학생회관(필로티, 벽돌 띠창, 현수막)으로 따로 짓는다(b.p 그대로)
    if(b.dong==="303"&&QS.get("b303")!=="0"){b.custom=true;continue;}// b303.js 가 두 날개동, 유리 아트리움, 광장으로 따로 짓는다
    if(b.dong==="67"&&QS.get("dure")!=="0"){b.custom=true;continue;}// dure.js 가 곡면 유리 커튼월, 계단식 석재 매스, 계단 광장으로 따로 짓는다(b.p, b.door 그대로)
    if((b.dong==="75"||b.dong==="75-1")&&window.B75&&!B75.off){b.custom=true;continue;}// b75.js 가 75동 융합관(벽돌 기단, 핀 격자 상자, 유리 박스)과 75-1동 제3식당(석재 패널, 녹색 커튼월, 데크)을 따로 짓는다(b.p 그대로)
    if(window.Sports?.owns?.(b)){b.custom=true;continue;}// 149동 본부석은 sports.js가 운동장 쪽으로 배치한다.
    if(window.B500&&!B500.off&&B500.owns(b)){b.custom=true;continue;}// b500.js 가 자연대 500동 단지(벽돌 띠창 날개, 유리 계단실, 회랑, 광장, 풋살장)를 따로 짓는다(b.p 그대로)
    if(b.dong==="73"&&QS.get("munhwa")!=="0"){b.custom=true;continue;}// munhwa.js 가 새 문화관(공연장 두 동, 테라스동, 광장, 잔디)을 따로 짓는다
    if(window.ZoneNatsci&&ZoneNatsci.owns(b.dong)){b.custom=true;continue;}// zone-natsci.js 가 자연대, 약대 동(18, 19, 22~28, 25-1, 56, 20, 21, 29, 141~143)을 따로 짓는다(b.p 그대로)
    if((b.dong==="200"||b.dong==="203")&&QS.get("b200")!=="0"){b.custom=true;continue;}// b200.js 가 농생대 200동(ㄱ자 판상 동 두 개, 저층 유리 매스), 203동을 따로 짓는다(충돌, 길찾기 외곽 b.p 그대로)// b303.js 가 두 날개동, 유리 아트리움, 광장으로 따로 짓는다
    if(ENG_OWN.has(b.dong)){b.custom=true;const g=b.mesh.geometry;if(g&&!g.attributes.color){const n=g.attributes.position.count;g.setAttribute("color",new T.BufferAttribute(new Float32Array(n*3).fill(1),3));g.setAttribute("blit",new T.BufferAttribute(new Float32Array(n).fill(1),1));}continue;}// eng-towers.js 가 301, 302동을 따로 짓는다(충돌, 길찾기 외곽선 b.p 는 그대로)
    if(b.dong==="129"&&window.Sangsan&&!Sangsan.off){b.custom=true;continue;}
    if(window.ZoneHumSoc&&!ZoneHumSoc.off&&ZoneHumSoc.owns(b)){b.custom=true;continue;}// zone-humsoc.js 가 인문대 1~8, 14동, 사회대 16, 16-1, 경영대 59(59-1), 113, 법대 15, 17, 84동을 따로 짓는다(b.p 그대로)
    if(b.dong==="72"&&window.LawLib&&!LawLib.off){b.custom=true;continue;}// law-library.js 가 법학도서관(청록 커튼월, 유리 아트리움 안 옛 도서관 정면과 기둥, 박공)을 따로 짓는다(b.p, b.door 그대로)
    if(b.dong==="70"&&window.Museum70&&!Museum70.off){b.custom=true;continue;}// museum.js 가 박물관(석재 원통, 낮은 유리 입구동, 짙은 두겁, 지붕 유리 고창)을 따로 짓는다(b.p, b.door 그대로)
    if(window.ZoneArts&&ZoneArts.owns&&ZoneArts.owns(b)){b.custom=true;continue;}// zone-arts.js 가 미대, 음대, 사범대, 생활과학대, 박물관, 체육관, 학생회관, 교수회관 동을 구역 묶음 메시로 따로 짓는다(b.p, b.door 그대로)
    if(window.ZoneEng&&!ZoneEng.off&&ZoneEng.owns(b)){b.custom=true;continue;}// zone-eng.js 가 공대 구역(30~44동, 실험동 40~48, 310~316동)을 따로 짓는다(b.p 그대로)// b500.js 가 자연대 500동 단지(벽돌 띠창 날개, 유리 계단실, 회랑, 광장, 풋살장)를 따로 짓는다(b.p 그대로)
    if(window.ZoneSouth&&!ZoneSouth.off&&ZoneSouth.owns(b)){b.custom=true;continue;}// zone-south.js 가 남쪽, 동쪽 구역 건물(수의대, 호암, 관악사, 연구공원, 130번대 등)을 따로 짓는다(b.p 그대로)
    if(b.dong==="138"&&QS.get("b138")!=="0"){b.custom=true;continue;}// b138.js 가 컴퓨터연구소(석재 패널 띠창, 둥근 파란 유리 계단탑, 캐노피, 옥상 퍼골라)로 따로 짓는다(b.p, b.door 그대로)
    if(b.dong==="151"&&window.MoA&&!MoA.off){b.custom=true;continue;}// moa.js 가 미술관 MoA(경사에 뜬 U글라스 상자, 코어, 유리 로비)로 따로 짓는다. 충돌, 길찾기 외곽(b.p)은 그대로
    if(b.dong==="60"&&window.AdminHall&&!AdminHall.off){b.custom=true;continue;}// admin-hall.js 가 행정관(루버 격자, 두꺼운 처마, 화강석 열주, 국기 게양대)으로 따로 짓는다// sangsan.js 가 상산수리과학관(원통 타워+곡면 저층부)으로 따로 짓는다. 충돌, 길찾기 외곽(b.p)은 그대로
    if(window.BldPlus&&!BldPlus.off&&BldPlus.owns(b)){b.custom=true;continue;}// bld-plus.js 가 남은 일반 상자(관악사 902~906, 915~917, 931~935, 201, 149, 한국경제혁신센터, 캠퍼스 밖 신림동 건물)를 따로 짓는다(b.p 그대로). 다른 전용 모듈 줄보다 뒤에 둘 것
    if(b.dong==="103"&&QS.get("kyu")!=="0"){b.custom=true;continue;}// 규장각은 kyujanggak.js 가 따로 짓는다(충돌, 길찾기, 클릭은 b.p, b.mesh 그대로)
    fallbackBuildings.push(b);
  }
  // 먼저 완성된 전용 건물에 색을 추가하면 근경 창과 속성이 달라진다. 초기 껍질만 칠한다.
  // 전용 모듈이 짓기 전까지 보이는 돌출 상자에는 정점색이 없어, 정점색을 켠 공용 외벽 재질에서 새까맣게 나왔다
  for(const b of B){const g=b.custom&&b.mesh&&b.mesh.geometry;if(!g?.userData?.campusShell||!g.attributes.position||g.attributes.color)continue;
    const n=g.attributes.position.count;g.setAttribute("color",new T.BufferAttribute(new Float32Array(n*3).fill(1),3));
    if(!g.attributes.blit)g.setAttribute("blit",new T.BufferAttribute(new Float32Array(n).fill(1),1));}
  GRIME_T=grimeTex();API._env=envTex();
  const hasGeneric=fallbackBuildings.length>0;
  const TRIM=hasGeneric?{light:new T.MeshLambertMaterial({color:"#ffffff",map:concreteTex("#d6d0c4","rgba(0,0,0,.12)"),vertexColors:true}),
    dark:new T.MeshLambertMaterial({color:"#ffffff",map:concreteTex("#5d6266","rgba(0,0,0,.25)"),vertexColors:true}),
    warm:new T.MeshLambertMaterial({color:"#ffffff",map:concreteTex("#cbbfa9","rgba(0,0,0,.14)"),vertexColors:true}),
    brown:new T.MeshLambertMaterial({color:"#ffffff",map:concreteTex("#5e4b40","rgba(0,0,0,.2)"),vertexColors:true})}:{};
  const PLINTH=hasGeneric&&new T.MeshLambertMaterial({color:"#ffffff",map:graniteTex(),vertexColors:true});
  const SOFFIT=hasGeneric&&new T.MeshLambertMaterial({color:"#e9e4da",vertexColors:true});
  const trimOf=st=>st==="glass"||st==="dark"?TRIM.dark:st==="brick"?TRIM.warm:TRIM.light;
  // 랜드마크 외벽 재질(사진 기반 절차 텍스처)
  const LMATS={};
  for(const st in MATS){patchWall(MATS[st][1],GRIME[st]||0.5);if(NL)NL.patch(MATS[st][1],{cells:"auto",seed:0});}
  const doorM=hasGeneric&&new T.MeshLambertMaterial({color:"#ffffff",map:doorTex(false),emissive:0xffd9a0,emissiveMap:doorTex(true),emissiveIntensity:0});
  const ITEM_MATS=hasGeneric?{canopy:TRIM.light,door:doorM,col:TRIM.light,ac:new T.MeshLambertMaterial({map:acTex()}),tank:new T.MeshLambertMaterial({map:tankTex()}),
    stair:new T.MeshLambertMaterial({map:stairTex()}),mast:new T.MeshLambertMaterial({color:"#9ea4a8"}),step:PLINTH}:{};
  let ITEM_GEO;
  if(hasGeneric){
    const cube=new T.BoxGeometry(1,1,1).translate(0,.5,0);
    ITEM_GEO={canopy:cube,door:cube,col:cube,ac:cube,tank:cube,stair:cube,
      mast:new T.CylinderGeometry(.5,.5,1,6).translate(0,.5,0),step:cube};// 바닥 기준
    // 박스 소품(정점색 없는 재질)에 정점색이 필요한 TRIM 을 쓰므로, 소품용 TRIM 은 정점색 끈 복제본
    ITEM_MATS.canopy=ITEM_MATS.col=TRIM.light.clone();ITEM_MATS.canopy.vertexColors=false;ITEM_MATS.step=PLINTH.clone();ITEM_MATS.step.vertexColors=false;
    // 기둥 재질: 검은 화강석(행정관), 어두운 회색 석재(관정관), 밝은 콘크리트(중앙도서관)
    {const gt=PLINTH.map.clone();gt.repeat.set(1,1);ITEM_MATS.colgranite=new T.MeshLambertMaterial({color:"#4a505a",map:gt});
     ITEM_MATS.colstoneDark=new T.MeshLambertMaterial({color:"#ffffff",map:concreteTex("#858389","rgba(0,0,0,.3)")});ITEM_MATS.collight=ITEM_MATS.col;
     ITEM_MATS.louver=new T.MeshLambertMaterial({color:"#a4513a"});
     for(const k of ["colgranite","colstoneDark","collight","louver"])ITEM_GEO[k]=ITEM_GEO.col;}
  }

  // 옥상 마감 재질(공유): 동 번호 해시로 고른다
  const ROOFM={};
  const roofKind=(b,st,lm)=>{if(lm&&lm.garden)return "garden";const h=hashS("roof"+(b.dong||b.name||b.i))%100;
    if(st==="glass"||st==="dark")return h<45?"dark":h<80?"grey":"gravel";if(b.k==="dorm")return h<45?"tile":h<75?"grey":"green";
    return h<26?"green":h<54?"grey":h<70?"gravel":h<88?"tile":"dark";};
  const roofUse={};
  // 유리 커튼월: PBR(MeshStandard) — 창은 매끈한 반사, 틀은 거칠게. 환경맵은 렌더 스레드의 window.Render.envMap(없으면 하늘 그림)
  const GL0=MATS.glass&&MATS.glass[1];let GLASS_STD=null;
  if(hasGeneric&&GL0){const [c,g]=cv(64);const w=WIN.glass;g.fillStyle="rgb(0,150,50)";g.fillRect(0,0,64,64);g.fillStyle="rgb(0,40,105)";g.fillRect(w[0]*64,w[1]*64,(w[2]-w[0])*64,(w[3]-w[1])*64);
    const rm=tex(c,1/BAY,1/FLOOR,false);rm.flipY=false;
    GLASS_STD=new T.MeshStandardMaterial({color:"#ffffff",map:GL0.map,emissive:0xffcf73,emissiveMap:GL0.emissiveMap,emissiveIntensity:0,roughness:1,metalness:1,roughnessMap:rm,metalnessMap:rm,envMap:(window.Render&&Render.envMap)||API._env,envMapIntensity:1});
    patchWall(GLASS_STD,GRIME.glass);setInterior(GLASS_STD,WIN.glass,BAY,0.35);if(NL)NL.patch(GLASS_STD,{cells:"auto",seed:0});}
  // 사진 외벽(textures.js)에도 창 안쪽 방 흉내(가까운 건물만)
  for(const st in MATS)if(WIN[st])setInterior(MATS[st][1],WIN[st],BAY,st==="glass"?0.35:0.5);
  const FMATS={};let nFac=0;
  const NODES=G.NODES||[];let nEnt=0,nRoof=0,nFix=0,nLow=0,nLm=0,nFail=0;const fixed=[];
  // 번호가 있는 일반 건물이 사진 외벽을 쓸 때만 목록을 받는다.
  const hasDong=b=>b.dong&&!/^_/.test(b.dong);
  let FAC={};
  if(fallbackBuildings.some(hasDong)){
    const start=performance.now();
    FAC=await loadFacList();
    t0+=performance.now()-start;// stats.ms는 동기 모델 생성 시간
  }
  for(const b of fallbackBuildings){
    try{
      const pO=clean(b.p);if(pO.length<3)continue;let p=pO;
      const lm=b.dong&&LANDMARK[b.dong];
      // 그리기용 외곽선 보정(충돌, 길찾기는 b.p 그대로)
      if(lm&&lm.outline){const tb=G.BYDONG&&G.BYDONG.get(lm.outline.toward);p=widenStrip(pO,lm.outline.width,tb?tb.c:b.c);}
      // 높이 보정
      const slope=b.H-b.h;
      const fe=hasDong(b)?facNorm(FAC[b.dong]):null;
      const hip=!!(fe&&fe.roof==="hip");
      // Dedicated models have already returned above. Keep their choice of floor
      // datum, especially on slopes. This also corrects the plain fallback mesh.
      const entry=window.CampusRegister?.[b.dong];
      const fFl=FLOORS[b.dong]?.[0] || entry?.floors || (fe&&fe.ok&&fe.floors>0?Math.round(fe.floors):0);
      if(fFl){
        const nh=(entry?.floors===fFl && entry.height) || (fFl===b.fl?b.h:fFl*FLOOR+1.2);
        if(fFl!==b.fl || nh!==b.h){
          fixed.push(b.dong+":"+b.fl+"→"+fFl);nFix++;
          b.fl=fFl;b.h=nh;b.H=nh+slope;b.top=b.ground+b.H;if(b.labelS)b.labelS.position.y=b.top+5;
        }
      }
      // 외곽선 둘레 땅(Roads.groundHeight: 땅 메시 삼각형 + 도로 고르기)이 바닥보다 낮으면 기단을 그만큼 땅까지 내린다(꼭대기, 층 높이는 그대로)
      let floorRise=0;
      const ground=window.Roads?.ready&&window.Roads.groundHeight;
      if(ground){
        let lowest=Infinity,highest=-Infinity;
        for(let i=0;i<p.length;i++){
          const a=p[i],c=p[(i+1)%p.length],dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz);
          if(length<.05)continue;
          const samples=Math.ceil(length/2),nx=dz/length*.4,nz=-dx/length*.4;
          for(let j=0;j<=samples;j++){
            const x=a[0]+dx*j/samples,z=a[1]+dz*j/samples;
            const left=ground(x+nx,z+nz),right=ground(x-nx,z-nz);
            lowest=Math.min(lowest,left,right);
            highest=Math.max(highest,left,right);
          }
        }
        const bottom=lowest-.3;
        if(bottom<b.mesh.position.y-.05){
          const drop=b.mesh.position.y-bottom;
          b.mesh.position.y=bottom;b.H+=drop;b.lowered=+drop.toFixed(2);nLow++;
        }
        // On unnumbered neighbourhood buildings the survey supplies the storey height.
        // Place that storey above the graded lane and expose a plinth on its downhill side.
        if(!b.inCampus&&!b.dong&&highest>b.ground+slope+.4){
          floorRise=highest-(b.ground+slope);
          b.H+=floorRise;b.top+=floorRise;
          if(b.labelS)b.labelS.position.y=b.top+5;
        }
      }
      const H=b.H,base=b.mesh.position.y;const fl=b.fl>0?b.fl:Math.max(1,Math.round((b.h-1)/3.7));
      const floorH=clamp((b.h-PARA)/fl,2.8,6.5);const vs=FLOOR/floorH;
      const anchor=(b.ground+slope+floorRise)-base;// 높은 쪽 지면(로컬 y): 여기서부터 층을 센다
      const wallTop=H-PARA,roofY=wallTop+0.15;
      const st=b.style;const lit=NL?NL.blit(nlKind(b),b.dong||b.name||b.i):(LITK[b.k]||0.8)*(0.75+((hashS(b.name||b.i)%100)/100)*0.5);
      // 재질 생성도 난수기를 쓰므로 창, 옥상 배치용 시드를 넣기 전에 굽는다.
      const rk=hip?"giwa":roofKind(b,st,lm), wall=lm&&lm.wall;
      if(!ROOFM[rk])ROOFM[rk]=new T.MeshLambertMaterial({color:"#ffffff",map:roofTexOf(rk)});
      if(!fe&&FACADE[wall]&&!LMATS[wall]){
        const mat=LMATS[wall]=facadeMat(wall);
        patchWall(mat,GRIME[wall]||.4);
        if(NL)NL.patch(mat,{cells:NL_CELLS[wall]||[8,2],base:1});
      }
      sd=1+(b.i*7919)%2147483646;
      const s=Math.sign(area(p))||1;
      const TR=Acc(),RF=Acc();
      const gl=q=>floorRise?Math.max(anchor,ground(q[0],q[1])-base):hAt(q[0],q[1])-base;// 꼭짓점 지면(로컬)
      const vOff=Math.floor(rnd()*8)*FLOOR;// 밤 창문, 사진 반복이 건물마다 다르게(층 단위 이동)
      const bayW=fe?(+fe.tileWidthM||12)/Math.max(1,Math.round(fe.baysPerTile||(+fe.tileWidthM||12)/3)):BAY;
      const rec=lm&&lm.recess?lm.recess:null;let inner=null,recTop=0;
      const recH=rec?rec.fl*floorH:0;const recAt=g=>Math.min(Math.max(g,0.3)+recH,wallTop-2);
      if(rec){inner=inset(rec.fromOrig?pO:p,rec.d);recTop=anchor+recH;if(!inner||anchor+recH>wallTop-2)inner=null;}
      if(inner){ // 열주
        const cs=rec.col;for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<cs*0.8)continue;
          const nx=dz/L*s,nz=-dx/L*s;const n=Math.max(1,Math.round(L/cs));for(let j=0;j<=n;j++){const t=j/n;const x=a[0]+dx*t-nx*((rec.colW||0.75)*0.5+0.15),z=a[1]+dz*t-nz*((rec.colW||0.75)*0.5+0.15);const g=hAt(x,z);
            const cw=rec.colW||0.75;addItem("col"+(rec.colMat||"light"),x,g-0.3,z,cw,recAt(g-base)+base-g+0.3,cw,Math.atan2(-dz,dx),b);}}
        nLm++;
      }
      if(hip){// 전통 기와 모임지붕(우진각): 처마 1m 내밀고, 2.2m 들일 때마다 1.2m 오르는 고리를 쌓고 위는 평평한 용마루 면
        const rings=[offsetRaw(p,-1.0)],ys=[wallTop-0.25];
        for(let k=1;k<=6;k++){const q=inset(p,k*2.2);if(!q)break;rings.push(q);ys.push(wallTop+k*1.2);}
        if(rings.length<2){rings.push(p);ys.push(wallTop+0.6);}
        for(let k=0;k+1<rings.length;k++){const r0=rings[k],r1=rings[k+1],y0=ys[k],y1=ys[k+1];let u=0;
          for(let i=0;i<r0.length;i++){const j=(i+1)%r0.length;const A3=[r0[i][0],y0,r0[i][1]],B3=[r0[j][0],y0,r0[j][1]],C3=[r1[j][0],y1,r1[j][1]],D3=[r1[i][0],y1,r1[i][1]];
            const L=Math.hypot(B3[0]-A3[0],B3[2]-A3[2]);const sl=Math.hypot(D3[0]-A3[0],y1-y0,D3[2]-A3[2]);const e1=[B3[0]-A3[0],B3[1]-A3[1],B3[2]-A3[2]],e2=[D3[0]-A3[0],D3[1]-A3[1],D3[2]-A3[2]];
            let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const nl=Math.hypot(...n)||1;n=n.map(v=>v/nl);const up=n[1]>0;if(!up)n=n.map(v=>-v);
            const v0=k*sl,v1=(k+1)*sl;
            if(up){tri(RF,A3,B3,C3,n,[u,v0],[u+L,v0],[u+L,v1],1,1,1,1);tri(RF,A3,C3,D3,n,[u,v0],[u+L,v1],[u,v1],1,1,1,1);}
            else{tri(RF,A3,C3,B3,n,[u,v0],[u+L,v1],[u+L,v0],1,1,1,1);tri(RF,A3,D3,C3,n,[u,v0],[u,v1],[u+L,v1],1,1,1,1);}u+=L;}}
        cap(RF,rings[rings.length-1],null,ys[ys.length-1],true,1,1);
        cap(TR,rings[0],[p],wallTop-0.25,false,1,0.7);// 처마 밑
      }
      function makeNear(){
        const W=Acc(),PL=Acc(),RC=Acc(),SO=Acc();
        const walls=(poly,y0f,y1f,acc,isRec)=>{const n=poly.length;const top=typeof y1f==="function"?y1f:()=>y1f;
          for(let i=0;i<n;i++){const a=poly[i],c=poly[(i+1)%n];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.05)continue;
            // 바깥 법선: 면적 부호 +이면 오른쪽(dz,-dx)
            const nx=dz/L*s,nz=-dx/L*s;
            const nb=Math.max(1,Math.round(L/bayW));const us=L<2.5?1:nb*bayW/L;const u0=((b.i*31+i*7)%4)*bayW;
            const ua=u0,ub=u0+L*us;const f=0.94+((b.i*13+i*29)%10)/110;// 벽면별 밝기 차(가까이, 멀리 지오메트리가 같게 결정적)
            const ga=gl(a),gc=gl(c);
            const yA0=y0f(ga),yC0=y0f(gc),yA1=top(ga),yC1=top(gc);
            // AO 가 들어갈 중간 줄: 지면+3.2m
            const mA=Math.min(yA1,Math.max(yA0,ga+3.2)),mC=Math.min(yC1,Math.max(yC0,gc+3.2));
            const V=y=>-(y-anchor)*vs+vOff;
            const kb=0.8*f,km=0.97*f,kt=1.0*f;
            quad(acc,a,c,yA0,yC0,mA,mC,[nx,nz],ua,ub,V(yA0),V(yC0),V(mA),V(mC),kb,kb,km,km,lit);
            quad(acc,a,c,mA,mC,yA1,yC1,[nx,nz],ua,ub,V(mA),V(mC),V(yA1),V(yC1),km,km,kt,kt,lit);
            if(!isRec){// 1층 화강석 띠
              quad(PL,a,c,0,0,Math.max(0.1,ga+0.55),Math.max(0.1,gc+0.55),[nx,nz],0,L,0,0,-Math.max(0.1,ga+0.55),-Math.max(0.1,gc+0.55),0.8*f,0.8*f,0.95*f,0.95*f,1);}
          }};
        if(inner){
          walls(inner,()=>0,recAt,RC,true);
          // 안쪽 벽 아래 화강석 띠
          for(let i=0;i<inner.length;i++){const a=inner[i],c=inner[(i+1)%inner.length];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.05)continue;const ga=gl(a),gc=gl(c);
            quad(PL,a,c,0,0,Math.max(0.1,ga+0.4),Math.max(0.1,gc+0.4),[dz/L*s,-dx/L*s],0,L,0,0,-ga-0.4,-gc-0.4,0.75,0.75,0.9,0.9,1);}
          walls(p,recAt,wallTop,W,true);
          cap(SO,p,[inner],(x,z)=>recAt(hAt(x,z)-base),false,1,0.78);
        }else walls(p,g=>Math.max(0.1,g+0.55),wallTop,W,false);
        // 파라펫(바깥, 안쪽) + 옥상
        const corn=lm&&lm.cornice?lm.cornice:0;
        if(!hip){
        for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.05)continue;const nx=dz/L*s,nz=-dx/L*s;
          quad(TR,a,c,wallTop-corn,wallTop-corn,H,H,[nx,nz],0,L,0,0,-(PARA+corn),-(PARA+corn),0.92,0.92,1,1,1);
          const ia=[a[0]-nx*0.02,a[1]-nz*0.02],ic=[c[0]-nx*0.02,c[1]-nz*0.02];// 안쪽 면(살짝 안으로)
          quad(TR,ia,ic,roofY,roofY,H,H,[-nx,-nz],0,L,0,0,-(H-roofY),-(H-roofY),0.7,0.7,0.9,0.9,1);}
        cap(RF,p,null,roofY,true,1,1);}
        const groups=[[RF,0],[W,1],[TR,2],[PL,3]];
        if(inner)groups.push([RC,4],[SO,5]);
        return toGeo(groups);
      }
      // 실사 외벽(facades.json)이 있으면 우선, 다음 랜드마크 절차 외벽, 없으면 기존 재질
      let wallM=LMATS[wall]||(st==="glass"&&GLASS_STD)||MATS[st][1];
      if(fe){if(!FMATS[b.dong]){FMATS[b.dong]=facMat(b.dong,fe);patchWall(FMATS[b.dong],GRIME[st]||0.4);if(NL){const fpt=Math.max(1,Math.round(fe.floorsPerTile||1)),tw=+fe.tileWidthM||BAY*2;NL.patch(FMATS[b.dong],{cells:[Math.max(1,Math.round(fe.baysPerTile||tw/3)),fpt],base:1});}}wallM=FMATS[b.dong];nFac++;}
      const recM=rec?(rec.mat==="glass"&&GLASS_STD?GLASS_STD:MATS[rec.mat]?MATS[rec.mat][1]:MATS.glass[1]):null;
      roofUse[rk]=(roofUse[rk]||0)+1;let roofM=ROOFM[rk];if(fe&&/^#/.test(fe.roof||"")){roofM=roofM.clone();roofM.color.set(fe.roof);}const mats=[roofM,wallM,lm&&lm.trim?TRIM[lm.trim]:trimOf(st),PLINTH];
      if(inner)mats.push(recM,SOFFIT);
      // 먼 거리용: 벽 한 덩어리(0~H) + 지붕, 그룹 2개(그리기 호출 2) — 같은 재질, 같은 UV
      const FW=Acc(),FR=Acc();
      for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.05)continue;const nx=dz/L*s,nz=-dx/L*s;
        const nb=Math.max(1,Math.round(L/bayW)),us=L<2.5?1:nb*bayW/L,u0=((b.i*31+i*7)%4)*bayW,f=0.94+((b.i*13+i*29)%10)/110;const V=y=>-(y-anchor)*vs+vOff;
        const top=hip?wallTop:H;quad(FW,a,c,0,0,top,top,[nx,nz],u0,u0+L*us,V(0),V(0),V(top),V(top),0.85*f,0.85*f,f,f,lit);}
      if(!hip)cap(FR,p,null,H,true,1,1);
      const old=b.mesh.geometry;const gFar=toGeo([[hip?RF:FR,0],[FW,1]],true);b.mesh.geometry=gFar;b.mesh.material=mats;old.dispose();
      b.bldGeo={near:null,makeNear,far:gFar,cur:"far",r:Math.hypot(b.bb[2]-b.bb[0],b.bb[3]-b.bb[1])/2};
      b.bld={roofY:base+roofY,wallTop:base+wallTop,floorH,anchor:base+anchor};

      // 출입구: 이름 있는 캠퍼스 건물, 문(길 노드)에서 가장 가까운 6m 이상 벽
      const A=Math.abs(area(p));
      if(b.inCampus&&b.name&&b.door!=null&&NODES[b.door]&&H>4){const dn=NODES[b.door];let best=null;const dp=inner||p;
        for(let i=0;i<dp.length;i++){const a=dp[i],c=dp[(i+1)%dp.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<6)continue;const [d,t]=segDist(dn[0],dn[1],a,c);if(!best||d<best.d)best={d,t,a,c,L};}
        if(best&&best.d<45){const {a,c,L}=best;const dx=c[0]-a[0],dz=c[1]-a[1];const nx=dz/L*s,nz=-dx/L*s;const t=clamp(best.t,3.2/L,1-3.2/L);
          const off=0;const ex=a[0]+dx*t-nx*off,ez=a[1]+dz*t-nz*off;const g=hAt(ex+nx*1.5,ez+nz*1.5);const ry=Math.atan2(-dz,dx);
          const cw=lm&&lm.canopyW?lm.canopyW:clamp(L*0.25,4.5,7);
          addItem("door",ex+nx*0.06,g-0.1,ez+nz*0.06,3.6,2.85,0.16,ry,b);
          if(!inner&&!(lm&&lm.canopyNo)){addItem("canopy",ex+nx*1.35,g+3.05,ez+nz*1.35,cw,0.32,2.7,ry,b);
            for(const sgn of [-1,1]){
              const x=ex+nx*2.45+dx/L*sgn*(cw/2-0.35),z=ez+nz*2.45+dz/L*sgn*(cw/2-0.35);
              const foot=Math.min(g-.1,hAt(x,z)-.1);
              addItem("col",x,foot,z,.22,g+3.1-foot,.22,ry,b);
            }}
          addItem("step",ex+nx*1.4,g-0.3,ez+nz*1.4,cw+1,0.42,2.9,ry,b);nEnt++;}}
      // 옥상 설비(평지붕, 캠퍼스 안, 면적 120㎡ 이상)
      // 맨 위층 세로 루버(가장 긴 벽 한 면)
      if(lm&&lm.louver){let bi=0,bl=0;for(let i=0;i<p.length;i++){const L=Math.hypot(p[(i+1)%p.length][0]-p[i][0],p[(i+1)%p.length][1]-p[i][1]);if(L>bl){bl=L;bi=i;}}
        const a=p[bi],c=p[(bi+1)%p.length];const dx=c[0]-a[0],dz=c[1]-a[1];const nx=dz/bl*s,nz=-dx/bl*s;const ry=Math.atan2(-dz,dx);
        for(let x=2;x<bl-2;x+=1.5){const t=x/bl;addItem("louver",a[0]+dx*t+nx*0.3,base+wallTop-floorH*0.95,a[1]+dz*t+nz*0.3,0.32,floorH*0.9,0.5,ry,b);}}
      if(b.inCampus&&A>120&&H>5&&!hip&&!(lm&&lm.noRoofKit)&&!RoofKit.own(b)){const ry0=Math.atan2(p[0][1]-p[1][1],p[1][0]-p[0][0]);const placed=[];
        const [x0,z0,x1,z1]=b.bb;const RY=base+roofY;
        const tryPut=(r,margin)=>{for(let k=0;k<30;k++){const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0);if(!pip(x,z,p)||edgeDist(x,z,p)<margin+r)continue;if(placed.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+r+0.6))continue;placed.push([x,z,r]);return [x,z];}return null;};
        if(fl>=3){const q=tryPut(3,1.2);if(q)addItem("stair",q[0],RY-0.1,q[1],4.4,3.1,3.6,ry0,b);}
        if(hashS(b.dong||b.name||b.i)%3===0||b.k==="dorm"){const q=tryPut(2.2,1.5);if(q)addItem("tank",q[0],RY+0.4,q[1],3.2,2.1,2.4,ry0,b);// 받침대 위
          if(q)addItem("step",q[0],RY-0.1,q[1],3.6,0.5,2.8,ry0,b);}
        const nac=Math.round(clamp(A/260,2,MOBILE?5:11));let left=nac;
        while(left>0){const q=tryPut(2.2,1.2);if(!q)break;const run=Math.min(left,2+Math.floor(rnd()*3));for(let j=0;j<run;j++){const ox=Math.cos(ry0)*(j-(run-1)/2)*1.25,oz=-Math.sin(ry0)*(j-(run-1)/2)*1.25;
            addItem("ac",q[0]+ox,RY-0.05,q[1]+oz,1.05,0.95,0.8,ry0,b);}left-=run;}
        if(lm&&lm.mast){for(let j=0;j<lm.mast;j++){const q=tryPut(0.8,2);if(q)addItem("mast",q[0],RY,q[1],0.18,6+rnd()*5,0.18,0,b);}}
        nRoof++;}
    }catch(e){nFail++;if(nFail<4)console.warn("[buildings]",b.name||b.i,e);
      // 실패한 건물: 원래 돌출 지오메트리에 정점색, 밝기 속성만 채워 검게 나오지 않게
      const g=b.mesh.geometry;if(g&&!g.attributes.color){const n=g.attributes.position.count;g.setAttribute("color",new T.BufferAttribute(new Float32Array(n*3).fill(1),3));g.setAttribute("blit",new T.BufferAttribute(new Float32Array(n).fill(1),1));}}
  }
  // Pack only nearby props at the front of each instance buffer. Mesh.count
  // prevents far or destroyed buildings' props from being submitted to WebGL.
  let nInst=0;
  const IMS={},byB=new Map(),shownB=new Set();
  const SHADOW=new Set(["stair","tank","canopy","colgranite","colstoneDark","collight","mast"]);
  for(const [type,items] of Object.entries(ITEMS)){
    const im=new T.InstancedMesh(ITEM_GEO[type],ITEM_MATS[type],items.length);
    im.count=0;im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.castShadow=SHADOW.has(type);
    im.receiveShadow=true;im.frustumCulled=false;im.userData.bld=type;im.userData.__pfDone=1;
    scene.add(im);IMS[type]=im;nInst+=items.length;
    for(const {b} of items){
      if(!byB.has(b))byB.set(b,new Set());
      byB.get(b).add(type);
    }
  }

  // 창 하늘 반사: 사진 외벽(textures.js)이 붙은 뒤 창 위치 마스크로
  const ENV=API._env;const REFL={glass:0.5,brick:0.32,concrete:0.32,dorm:0.28,stone:0.3,dark:0.35};
  const envOn=()=>{const tx=window.TEXTURES;const photo=new Set((tx&&tx.stats&&tx.stats.facade)||[]);
    for(const st in MATS){const m=MATS[st][1];if(!photo.has(st)&&st!=="glass")continue;m.envMap=ENV;m.combine=T.MixOperation;m.userData.refl=photo.has(st)?REFL[st]:0.25;
      if(photo.has(st)){m.specularMap=specTex(st);}m.reflectivity=m.userData.refl;m.needsUpdate=true;}
    for(const k in LMATS){const m=LMATS[k];if(k==="museum")continue;m.envMap=ENV;m.combine=T.MixOperation;m.specularMap=m.userData.spec;m.userData.refl=0.32;m.reflectivity=0.32;m.needsUpdate=true;}API.stats.env=[...Object.keys(MATS).filter(st=>MATS[st][1].envMap)];};
  (function waitTex(n){const tx=window.TEXTURES;if(QS.get("tex")==="0"||!tx||tx.ready||n>150)envOn();else setTimeout(()=>waitTex(n+1),100);})(0);

  // LOD, 밤 불빛 갱신 (0.3초마다)
  // 가까운 건물만 자세히: 파라펫, 화강석 띠, 회랑 지오메트리 + 소품. 먼 건물은 벽+지붕 2그룹
  const NEAR=MOBILE?170:300;const cam=G.camera;
  function tick(){try{
    const cp=cam.position;const dirty=new Set();let nNear=0;
    for(const b of fallbackBuildings){const bg=b.bldGeo;if(!bg)continue;
      // 전용 모듈이 나중에 b.mesh 지오메트리를 바꿨으면(b.custom 또는 지오메트리가 우리 것이 아님) 다시 덮어쓰지 않고 손을 뗀다. 우리 소품도 치운다
      if(b.custom||(b.mesh.geometry!==bg.near&&b.mesh.geometry!==bg.far)){b.bldGeo=null;const l=byB.get(b);if(l){for(const type of l)dirty.add(type);byB.delete(b);}shownB.delete(b);continue;}
      const d=Math.hypot(b.c[0]-cp.x,b.c[1]-cp.z)-bg.r;const near=d<NEAR&&b.mesh.visible&&!b.collapsed;
      const want=near?"near":"far";if(near)nNear++;
      if(near&&!bg.near&&!bg.queued){
        bg.queued=true;
        BuildQueue.slices("building-"+b.i,()=>{
          bg.queued=false;
          if(b.bldGeo!==bg||b.custom||b.collapsed||!b.mesh.visible||b.mesh.geometry!==bg.far)return true;
          if(Math.hypot(b.c[0]-cam.position.x,b.c[1]-cam.position.z)-bg.r>=NEAR)return true;
          bg.near=bg.makeNear();bg.makeNear=null;bg.cur="near";b.mesh.geometry=bg.near;
          return true;
        });
      }
      if(bg.cur!==want&&(!near||bg.near)){bg.cur=want;b.mesh.geometry=near?bg.near:bg.far;}
      const list=byB.get(b);if(!list)continue;if(near===shownB.has(b))continue;if(near)shownB.add(b);else shownB.delete(b);
      for(const type of list)dirty.add(type);}
    for(const type of dirty){
      const im=IMS[type];let count=0;
      for(const item of ITEMS[type])if(shownB.has(item.b))im.setMatrixAt(count++,item.m);
      im.count=count;im.instanceMatrix.needsUpdate=true;
    }API.stats.near=nNear;
    const e=MATS.brick?MATS.brick[1].emissiveIntensity:0;for(const k in LMATS)LMATS[k].emissiveIntensity=e;for(const k in FMATS){const m=FMATS[k];m.emissiveIntensity=e;if(m.envMap&&m.userData.refl!=null)m.reflectivity=m.userData.refl*(0.15+0.85*clamp(1-e/0.8,0,1));}if(doorM)doorM.emissiveIntensity=e*1.4*(NL?Math.min(1,NL.bright*1.4):1);const dayK=clamp(1-e/0.8,0,1);
    for(const st in MATS){const m=MATS[st][1];if(m.envMap&&m.userData.refl!=null)m.reflectivity=m.userData.refl*(0.15+0.85*dayK);}
    for(const k in LMATS){const m=LMATS[k];if(m.envMap)m.reflectivity=m.userData.refl*(0.15+0.85*dayK);}
    U_DAY.value=dayK;
    if(!API._hemi)G.scene.traverse(o=>{if(o.isHemisphereLight&&!API._hemi)API._hemi=o;});
    if(API._hemi){const h=API._hemi,fk=API.fillK;U_FILL.value.copy(h.color).lerp(h.groundColor,0.35).multiplyScalar(h.intensity*fk);}
    if(GLASS_STD){GLASS_STD.emissiveIntensity=e;GLASS_STD.envMapIntensity=0.25+0.85*dayK;const re=window.Render&&Render.envMap;if(re&&GLASS_STD.envMap!==re){GLASS_STD.envMap=re;GLASS_STD.needsUpdate=true;}}
    // 겨울(여행 수첩 계절)엔 옥상에 눈
    const winter=document.body&&document.body.dataset.season==="winter";if(winter!==API._winter){API._winter=winter;for(const k in ROOFM){ROOFM[k].emissive.set(winter?"#7d858c":"#000000");}}
  }catch(err){console.warn("[buildings] tick",err);}}
  setInterval(tick,300);tick();
  API.stats={ms:Math.round(performance.now()-t0),buildings:B.length,entrances:nEnt,roofs:nRoof,landmarks:nLm,fixed,lowered:nLow,instances:nInst,itemTypes:Object.keys(IMS).length,fail:nFail,mobile:MOBILE,facades:nFac,roofKinds:roofUse,glassPBR:!!GLASS_STD};
  API.ready=true;API.FLOORS=FLOORS;API.LANDMARK=LANDMARK;
}
// 모든 <script>(전용 건물 모듈 window.IBKCenter, Dure, ZoneNatsci, B75 ...)가 실행된 뒤에 짓는다(document.readyState). 그 전에 지으면 아직 없는 모듈의 건물을
// 일반 상자로 짓고 기단을 내려, 뒤에 전용 모듈이 b.mesh 를 바꿔도 위치가 내려가 있거나 tick 이 지오메트리를 일반 상자로 되돌려 건물이 사라졌다
(function wait(n){const G=window.__g;const parsed=document.readyState!=="loading";if(parsed&&G&&G.B&&G.MATS&&G.scene&&G.camera&&G.hAt&&(!window.Roads||Roads.ready||Roads.off||n>150)){run(G).catch(e=>{console.warn("[buildings]",e);API.ready=true;API.error=String(e);});}else if(n<400||!parsed)setTimeout(()=>wait(n+1),100);})(0);
})();
