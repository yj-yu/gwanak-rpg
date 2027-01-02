/* 관악캠퍼스 남부, 동부 건물 외관. SPEC과 NAMED가 전담할 동을 지정한다.
   건물마다 기존 b.mesh에 외벽, 마감 지오메트리를 연결해 클릭, 건물 카드, 부수기 동작을 유지한다.
   지붕, 기둥, 창, 표지는 동별 사진을 따르고, 표제부가 있는 건물은 등록 층수와 높이를 쓴다.
   기본 충돌 외곽은 b.p다. 개방된 현관, 주차장과 계단은 보행 높이와 충돌을 별도로 연결한다.
   외벽 아틀라스의 uv1은 야간 창 불빛에 쓰인다. 건물별 명패는 작은 화면에서도 읽히도록 별도 처리한다.
   ?zs=0은 기본 건물, ?zs=80,85는 해당 번호만 표시한다. 상태와 모델은 window.ZoneSouth에서 확인한다. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const ZS=QS.get("zs");
const API=window.ZoneSouth={ready:false,off:ZS==="0",stats:{},built:[],owns:()=>false};
if(API.off)return;
const ONLY=ZS&&ZS!=="1"?new Set(ZS.split(",")):null;
const windows=window.FacadeInstances.create(tileUV,true);
let windowBuilding=null;
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hashS=s=>{let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};

/* ───────── 외벽 칸 ───────── */
const TL={BEI:0,BEIb:1,RED:2,REDb:3,DRK:4,DRKb:5,BRN:6,BRNb:7,STN:8,STNb:9,MTL:10,MTLb:11,BGP:12,BGPb:13,GBL:14,GTE:15,
  GCL:16,DGR:17,DGRb:18,WTE:19,BTL_DARK:20,APS:21,APW:22,STO:23,YEL:24,SOL:25,PYR:26,TAN:27,STL:28,CRM:29,BTL_PAIR:30,GIW:31, FAMILY:32,OCULUS:33,FAMILY_END:34,GLOBAL:35,GLOBAL_BLANK:36,BTL:37,BTL_BLANK:38,WHITE_END:39,ASIA:40,ASIA_SIGN:41,CJ_STONE:42,CJ_SIGN:43,LOTTE_SIGN:44,WELFARE:45,LG_GLASS:46,SK_GLASS:47,DORM_TILE:72,DORM_WHITE:73,DORM_STAIR:74,BK_LEFT:75,BK_RIGHT:76,FAMILY_AC:77,DAELIM:78,SAMSUNG_GLASS:79};
// 마감 칸: 0 흰 1 밝은 회색 2 짙은 회색 3 옥상 회색 4 옥상 초록 5 잔디 6 베이지 7 붉은 벽돌 8 노랑 9 데크 10 흙 11 분홍 12 짙은 갈색 13 청록 14 크림 15 검정
const TR={W:0,LG:1,DG:2,RF:3,RG:4,GR:5,BE:6,RB:7,YE:8,DK:9,SO:10,PK:11,BR:12,TE:13,CR:14,BK:15};

/* ───────── 건물 명세(사진 번호는 /tmp/namu, 나무위키 목록 순서) ─────────
   fl 층수, fh 층고, wall/blank 창 칸과 막힌 칸, alt 다른 면(odd 홀수 변, short 짧은 변), base 1층 칸('pil' 필로티), strip 세로 유리 띠,
   stair 유리 계단실 칸, cyl 원통, bands 층 띠 마감 칸, cap 파라펫 마감, roof 'flat' | 'hip', roofT 옥상 칸, tiers 층별 외곽 줄이기,
   canopy 출입 캐노피, ends 변 양 끝 칸 막힘, dorm 기숙사 불빛 */
const S_=(o)=>Object.assign({fh:3.8,cap:TR.W,roofT:TR.RF,roof:"flat",kit:true},o);
const annex80=window.BuildingGeometry.veterinaryAnnex;
const SPEC={
  "85-1":S_({fl:1,fh:3.10,wall:TL.STNb,blank:TL.STNb,kit:false}),
  "98-2":S_({fl:1,fh:3.20,wall:TL.STNb,blank:TL.STNb,kit:false}),
  "201":S_({fl:4,registeredHeight:22,floorSource:"서울시 건축물대장 표제부",fh:4.70,wall:TL.WHITE_END,blank:TL.WHITE_END,roofT:TR.LG,kit:false}),
  // 수의대(사진 079~083)
  "80":S_({fl:3,fh:5.23,floorSource:"서울시 건축물대장 표제부",wall:TL.RED,blank:TL.REDb,base:TL.STO,stair:TL.GCL,canopy:1,ends:1,src:"079"}),
  "vet-center":S_({fl:3,fh:4.2,floorSource:"80동 병원 마당의 2026년 7월 거리뷰에서 3개 창 층을 확인, 높이는 사진 비례 추정",wall:TL.RED,blank:TL.REDb,kit:false}),
  "80-1":S_({fl:annex80.floors,registeredHeight:annex80.height,floorSource:annex80.floorSource+" (2017 신관)",fh:(annex80.height-1.55)/annex80.floors,wall:TL.RED,blank:TL.REDb,cap:TR.LG,kit:false}),
  "81":S_({fl:6,fh:4.75,floorSource:"서울시 건축물대장 표제부",exterior:biotechHall,src:"081"}),
  "85":S_({fl:10,registeredHeight:46.85,fh:(46.85-.47)/10,floorSource:"서울시 건축물대장 표제부",wall:TL.STN,blank:TL.STNb,strip:{tile:TL.GTE,at:[0.72]},base:TL.STO,stair:TL.GTE,ends:1,src:"082"}),
  // 행정대학원, 환경대학원(092~095)
  "57":S_({exterior:publicPolicyHall,fl:4,fh:4.18,registeredHeight:26.7,floorSource:"서울시 건축물대장 표제부, 행정대학원 57동 층별 안내",kit:false}),
  "57-1":S_({fl:5,fh:3.65,floorSource:"행정대학원 57-1동 층별 안내, 지하 2층, 지상 5층",kit:false,wall:TL.STN,blank:TL.STNb}),
  "82":S_({fl:5,fh:4.78,floorSource:"서울시 건축물대장 표제부",wall:TL.MTL,blank:TL.MTLb,alt:{when:"short",tile:TL.GTE,blank:TL.GTE},base:TL.STO,garden:1,kit:false,src:"094, 095"}),
  // 환경안전원, 정보화본부, 입학본부, 우정원(110~114)
  "97":S_({fl:3,fh:5.5,floorSource:"서울시 건축물대장 표제부",wall:TL.BEI,blank:TL.BEIb,strip:{tile:TL.GBL,at:[0.22]},ends:1,src:"110"}),
  "98":S_({registeredHeight:11.66,fl:2,fh:5.38,floorSource:"서울시 건축물대장 표제부",wall:TL.BEI,blank:TL.DGRb,alt:{when:"short",tile:TL.BEIb,blank:TL.BEIb},src:"111"}),
  "102":S_({fl:4,fh:3.64,floorSource:"서울시 건축물대장 표제부",wall:TL.STN,blank:TL.STNb,canopy:1,ends:1,src:"112"}),
  "150":S_({fl:5,fh:3.81,floorSource:"서울시 건축물대장 표제부",wall:TL.RED,blank:TL.REDb,kit:false,src:"113"}),
  "153":S_({fl:5,fh:4.54,registeredHeight:window.CampusRegister?.["153"]?.height??23.58,floorSource:"서울시 건축물대장 표제부",exterior:woojungHall,kit:false,src:"114"}),
  // 기초교육원, 학군단, 멀티미디어강의동, 언어교육원 단지, CJ 국제센터(116~123)
  "61":S_({fl:4,wall:TL.GTE,blank:TL.MTLb,alt:{when:"odd",tile:TL.MTL,blank:TL.MTLb},base:TL.STO,eave:{d:2.6,h:0.5,r:TR.LG},canopy:1,src:"116"}),
  "66b":S_({fl:2,wall:TL.RED,blank:TL.REDb,ends:1,src:"117"}),
  "83":S_({fl:6,registeredHeight:26.4,fh:(26.4-.42)/6,floorSource:"서울시 건축물대장 표제부",wall:TL.MTLb,blank:TL.MTLb,alt:{when:"odd",tile:TL.GCL,blank:TL.GCL},base:"pil",cap:TR.LG,src:"118"}),
  "137":S_({fl:4,fh:3.99,floorSource:"서울시 건축물대장 표제부",wall:TL.BRN,blank:TL.BRNb,ends:1,src:"119"}),
  "137-1":S_({fl:5,fh:3.88,floorSource:"서울시 건축물대장 표제부",wall:TL.GTE,blank:TL.GTE,alt:{when:"short",tile:TL.DGRb,blank:TL.DGRb},base:TL.STO,src:"120"}),
  "137-2":S_({fl:5,fh:(20.1-.85)/5,registeredHeight:20.1,floorSource:"서울시 건축물대장 표제부",wall:TL.STN,blank:TL.STNb}),
  "152":S_({fl:2,registeredHeight:12,fh:(12-.35)/2,floorSource:"국제협력본부 152동 방문 안내",wall:TL.GCL,blank:TL.STNb}),
  "152-1":S_({fl:6,registeredHeight:31.3,fh:(31.3-.99)/6,floorSource:"건축공간연구원 준공 자료, 지하 1층",wall:TL.GCL,blank:TL.STNb}),
  // 어린이집(124, 125)
  "941":S_({fl:3,fh:3.73,floorSource:"서울시 건축물대장 표제부",wall:TL.TAN,blank:TL.TAN,cyl:{center:[641.6,-481.0],corner:11,r:4.2,tile:TL.TAN,up:0.45},kit:false,tiers:[[0,2,0],[2,3,3.3]],cap:TR.BE,src:"124"}),
  "941-1":S_({fl:4,floorSource:"서울시 건축물대장 표제부",fh:3.4,wall:TL.MTL,blank:TL.MTLb,base:TL.STO,alt:{when:"short",tile:TL.WHITE_END,blank:TL.WHITE_END},kit:false,src:"125"}),
  // 69, 101, 104, 105(136~141)
  "101":S_({fl:6,registeredHeight:29.9,fh:(29.9-.42)/6,floorSource:"아시아연구소 개관 자료, 지하 2층",wall:TL.GCL,blank:TL.STNb}),
  "104":S_({fl:2,fh:5.05,registeredHeight:11,kit:false,floorSource:"서울시 건축물대장 표제부",wall:TL.RED,blank:TL.REDb,canopy:1,ends:1,src:"138"}),
  "104-1":S_({fl:5,fh:4.86,floorSource:"서울시 건축물대장 표제부",wall:TL.CRM,blank:TL.CRM,alt:{when:"short",tile:TL.GCL,blank:TL.GCL},base:TL.STO,src:"139"}),
  // 층 높이는 2026년 8월 로드뷰의 벽면을 재어 정했다(105 본관 5.2m, 132 4m)
  "105":S_({fl:3,fh:5.2,floorSource:"서울시 건축물대장 표제부",wall:TL.STN,blank:TL.MTLb,cap:TR.LG,cyl:{center:[246.3,835.6],corner:2,r:2.65,tile:TL.MTLb,up:.10},src:"140, 141"}),
  "107-1":S_({fl:1,sunroom:true,kit:false,floorSource:"서울대 학교 사진과 항공 지붕",wall:TL.STN,blank:TL.STNb}),
  "107-3":S_({fl:1,kit:false,floorSource:"서울대 학교 사진과 항공 지붕",wall:TL.STN,blank:TL.STNb}),
  // 130~139(142~149)
  "130":S_({fl:3,wall:TL.BGP,blank:TL.BGPb,src:"142"}),
  "131":S_({fl:5,wall:TL.MTL,blank:TL.MTLb,base:TL.STO,src:"143"}),
  "132":S_({fl:4,fh:4,floorSource:"서울시 건축물대장 표제부",wall:TL.BGP,blank:TL.BGPb,src:"144"}),
  "133":S_({fl:5,wall:TL.MTL,blank:TL.MTLb,bands:TR.W,tiers:[[0,2,0],[2,4,1.6],[4,5,3.2]],src:"145"}),
  "135":S_({fl:5,wall:TL.RED,blank:TL.REDb,canopy:1,ends:1,src:"146"}),
  // 연구공원(156~161, 197)
  "940":S_({fl:5,fh:4.84,floorSource:"서울시 건축물대장 표제부",wall:TL.SK_GLASS,blank:TL.SK_GLASS,tiers:[[0,1,0,TL.STO],[1,2,3.4],[2,3,6.8],[3,5,11.0]],podRoof:"glass",cap:TR.DG,src:"156"}),
  "942":S_({fl:5,fh:4.46,floorSource:"서울시 건축물대장 표제부",wall:TL.LG_GLASS,blank:TL.LG_GLASS,base:"pil",cap:TR.DG,kit:false,src:"157"}),
  "943":S_({fl:6,fh:4.52,floorSource:"서울시 건축물대장 표제부",wall:TL.SK_GLASS,blank:TL.SK_GLASS,base:TL.STO,cap:TR.LG,kit:false,src:"158"}),
  "944":S_({fl:10,fh:4.89,floorSource:"서울시 건축물대장 표제부",src:"159",wall:TL.GCL,blank:TL.STNb}),
  "945":S_({fl:6,fh:5.45,floorSource:"서울시 건축물대장 표제부",wall:TL.DRKb,blank:TL.DRKb,stripe:{tile:TL.GBL,every:3},base:TL.STO,cap:TR.BR,src:"160"}),
  "946":S_({fl:12,fh:2.73,floorSource:"서울시 건축물대장 표제부",wall:TL.APS,blank:TL.WHITE_END,dorm:1,kit:false,src:"197"}),
  "950":S_({fl:5,fh:5.06,floorSource:"서울시 건축물대장 표제부",wall:TL.STN,blank:TL.STNb,alt:{when:"odd",tile:TL.GTE,blank:TL.GTE},base:TL.STO,src:"161"}),
  "950b":S_({fl:4,wall:TL.STN,blank:TL.STNb,alt:{when:"odd",tile:TL.GTE,blank:TL.GTE},src:"161"}),
  // 호암교수회관(164~168)
  "127-1":S_({fl:1,registeredHeight:3.6,fh:3.6,floorSource:"서울시 건축물대장 표제부",kit:false,wall:TL.REDb,blank:TL.STNb}),
  "128":S_({wall:TL.RED,blank:TL.REDb,fl:1,fh:3.25,floorSource:"서울대 캠퍼스맵 128동 외관 사진",kit:false}),
  "125":S_({wall:TL.RED,blank:TL.REDb,fl:5,fh:3.38,floorSource:"서울시 건축물대장 표제부, 지상 5층 지하 1층",kit:false,src:"164"}),
  "125-1":S_({fl:2,registeredHeight:14.75,floorSource:"서울시 건축물대장 표제부",fh:5.05,wall:TL.RED,blank:TL.REDb,strip:{at:[0.5],tile:TL.GCL},roofT:TR.DG,kit:false,src:"165"}),
  "125-2":S_({registeredHeight:9.65,fl:2,fh:4.38,floorSource:"서울시 건축물대장 표제부",wall:TL.RED,blank:TL.REDb,cap:TR.BR,src:"166"}),
  "126":S_({fl:5,fh:3.3,floorSource:"삼우건축 호암생활관 설계기록",wall:TL.MTL,blank:TL.MTLb,alt:{when:"short",tile:TL.REDb,blank:TL.REDb},kit:false,src:"167"}),
  "127":S_({fl:6,floorSource:"서울시 건축물대장 표제부",fh:3.3,wall:TL.RED,blank:TL.REDb,alt:{when:"odd",tile:TL.MTL,blank:TL.MTLb},stair:TL.GTE,canopy:1,kit:false,src:"168"}),
  // 관악사(172, 173, 182~190)
  "918":S_({fl:8,fh:2.75,registeredHeight:24.1,kit:false,floorSource:"서울시 건축물대장 표제부",wall:TL.TAN,blank:TL.TAN,bands:TR.CR,dorm:1,src:"182"}),
  "919":S_({fl:9,fh:3.16,floorSource:"서울시 건축물대장 표제부",wall:TL.DORM_WHITE,blank:TL.WHITE_END,alt:{when:"short",tile:TL.WHITE_END,blank:TL.WHITE_END},strip:{at:[0.21,0.55,0.84],tile:TL.DORM_STAIR},dorm:1,bands:TR.W,kit:false,stairHeads:true,src:"919 생활관 시설사진, 표 3-8"}),
  "920":S_({fl:4,fh:3.35,exterior:welfareHall,floorSource:"서울시 건축물대장 표제부, 지상4층 지하1층"}),
  "921":S_({floorSource:"주거환경 조사 거주층 기준",fl:4,fh:3.1,wall:TL.DRK,blank:TL.DRKb,roof:"hip",roofT:TR.DG,cap:TR.DG,dorm:1,canopy:1,alt:{when:"short",tile:TL.DRKb,blank:TL.DRKb},src:"185"})
};
// 남쪽 나머지(110~129번대): 동원생활관, 총장 공관, 교수아파트(사진 032, 170, 171)
// 국제대학원, 치의학대학원 첨단복합단지, 제1파워플랜트, 신림변전소(사진 096, 099, 198, 199)
SPEC["140"]=S_({fl:4,wall:TL.STN,blank:TL.STNb,base:TL.STO,canopy:1,eave:{d:0.8,h:0.7,r:TR.W},src:"096"});
SPEC["86"]=S_({fl:6,fh:4.37,floorSource:"서울시 건축물대장 표제부",wall:TL.CRM,blank:TL.CRM,base:"pil",floorTile:{1:TL.GCL},eave:{d:1.4,h:0.8,r:TR.BR},src:"099"});
SPEC["68"]=S_({fl:2,fh:5.5,exterior:powerPlant68,src:"198"});
SPEC["68-1"]=S_({fl:4,fh:4.99,floorSource:"서울시 건축물대장 표제부",wall:TL.CRM,blank:TL.CRM,strip:{tile:TL.GTE,at:[0.3,0.7]},src:"199"});
SPEC["121"]=S_({registeredHeight:11,fl:3,fh:3.37,floorSource:"서울시 건축물대장 표제부",wall:TL.BEI,blank:TL.BEIb,alt:{when:"odd",tile:TL.APW,blank:TL.APW},cap:TR.W,kit:false,src:"170"});
const facultyHousing=window.BuildingGeometry.facultyHousing;
SPEC["122"]=S_({fl:facultyHousing.floors,fh:2.75,registeredHeight:facultyHousing.height,floorSource:"서울시 건축물대장 표제부",wall:TL.APS,blank:TL.BEIb,
  roof:"flat",roofT:TR.DG,dorm:1,kit:false,src:"SNU Campus Map 122-1…122-7"});
SPEC["936"]=S_({fl:10,fh:(30.5-.88)/10,registeredHeight:30.5,floorSource:"서울시 건축물대장 표제부",dorm:1,wall:TL.STN,blank:TL.STNb});
for(const d of ["922","923","924","925","926"])SPEC[d]=Object.assign({},SPEC["921"],{src:String(186+(+d-922))});
for(const d of ["919A","919C","919D"])SPEC[d]=SPEC["919"];
// 동별 외곽선은 campus.json, 사진·층수 대조 근거는 project/docs/residence-exteriors.md.
for(const key of ["900","901","902","903","904","905","906"]){
  const tower=Number(key)<=903;
  SPEC[key]=S_({fl:8,floorSource:"2010년 준공 자료 및 서울시 건축물대장(900·905, 901·906은 합산 표제)",fh:3.15,dorm:1,wall:TL.BTL,blank:TL.BTL_BLANK,
    strip:{at:tower?[0.5]:[0.25,0.75],tile:TL.GCL},ends:1,base:key==="901"?TL.STO:undefined,cap:TR.CR});
}
for(const key of ["915","916","917"]){
  SPEC[key]=S_({fl:9,floorSource:"서울대학교 개관 자료",fh:3.15,dorm:1,wall:TL.GLOBAL,blank:TL.GLOBAL_BLANK,
    globalRoof:true,kit:false,cap:TR.LG,strip:{at:[0.5],tile:TL.GCL}});
}
for(const key of ["931","932","933","934","935"]){
  SPEC[key]=S_({fl:5,floorSource:"가족생활관 공식 안내",fh:3.0,dorm:1,wall:TL.FAMILY,blank:TL.FAMILY_END,
    family:true,kit:false,roof:"gable",roofT:TR.BR,cap:TR.CR});
}
// 동 번호 없는 외곽선(이름, 중심)
const NAMED=[["수의대부속동물병원 중앙 건물",[187.2,-672.7],"vet-center"],["수의대부속 동물병원",[154.1,-679.4],"80-1"],["대림국제관",[252.5,-494.5],"137-2"],["학생군사교육단",[312.5,596.4],"66b"],
  ["국제백신연구소",[781.0,-301.2],"950"],["국제백신연구소",[768.4,-226.7],"950b"],["코웨이 R&D 센터",[835.5,-360.0],"945"],
  ["삼성전자서울대연구소",[833.2,-549.4],"944"],["게스트하우스",[810.2,-626.5],"125-2"],["919D",[691.1,-64.2],"919D"],["919A",[654.9,-159.6],"919A"],["919C",[694.5,-85.1],"919C"],["총장 공관",[561.7,-531.0],"121"],["파워플랜트",[349.1,-466.1],"68"],["신림변전소",[337.4,-518.3],"68-1"],["직원아파트",[774.7,-556.2],"936"]];
function keyOf(b){if(!b)return null;
  if(b.dong){if(b.dong==="950"||b.dong==="945"||b.dong==="944")return null;return SPEC[b.dong]?b.dong:null;}
  if(facultyHousing.matches(b.name,b.c))return "122";
  for(const [n,c,k] of NAMED)if(b.name===n&&Math.hypot(b.c[0]-c[0],b.c[1]-c[1])<3)return k;return null;}
API.keyOf=keyOf;
const OTHER=b=>{try{const d=b.dong;return !!((window.ZoneNatsci&&ZoneNatsci.owns&&ZoneNatsci.owns(d))||(window.ZoneHumSoc&&!ZoneHumSoc.off&&ZoneHumSoc.owns(b))||(window.ZoneArts&&ZoneArts.owns&&ZoneArts.owns(b))||(window.ZoneEng&&!ZoneEng.off&&ZoneEng.owns&&ZoneEng.owns(b))||(d==="138"&&QS.get("b138")!=="0"));}catch(e){return false;}};
API.owns=b=>{const k=keyOf(b);return !!k&&(!ONLY||ONLY.has(k))&&!OTHER(b);};
API.spec=SPEC;

/* ───────── 기하 도우미 ───────── */
const {tri,quad}=window.BuildingGeometry;
function Acc(){const walls=BuildingGeometry.acc();walls.u1=[];return walls;}
function toGeo(groups){return FacadeOpening.geometry(groups,true);}
const {pip,ringArea:area,segDist,edgeDist,offsetRaw}=window.BuildingGeometry.footprint;
function clean(p){const o=[];for(const q of p){const l=o[o.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.3)o.push([q[0],q[1]]);}
  if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.3)o.pop();
  // 거의 일직선인 점 제거
  for(let it=0;it<3;it++)for(let i=0;i<o.length&&o.length>3;i++){const a=o[(i-1+o.length)%o.length],b=o[i],c=o[(i+1)%o.length];
    const cr=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;if(cr/L<0.25){o.splice(i,1);i--;}}
  return o;}
// 바깥 법선(외곽선 안팎 검사로 확정)
function outN(a,c,P){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;const n=[(c[1]-a[1])/L,-(c[0]-a[0])/L];const m=[(a[0]+c[0])/2+n[0]*0.15,(a[1]+c[1])/2+n[1]*0.15];return pip(m[0],m[1],P)?[-n[0],-n[1]]:n;}
function inset(p,d){const o=offsetRaw(p,d);for(const q of o)if(!pip(q[0],q[1],p)||edgeDist(q[0],q[1],p)<d*0.5)return null;
  if(Math.sign(area(o))!==Math.sign(area(p))||Math.abs(area(o))<Math.abs(area(p))*0.18)return null;
  // 변이 뒤집히지 않았는지
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],c=o[i],e=o[(i+1)%o.length];if((b[0]-a[0])*(e[0]-c[0])+(b[1]-a[1])*(e[1]-c[1])<=0)return null;}return o;}
function triangulate(P,holes){try{return T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),(holes||[]).map(h=>h.map(v=>new T.Vector2(v[0],v[1]))));}catch(e){return [];}}

/* ───────── 텍스처(모두 캔버스 절차 생성) ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb){const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
// The eight glass tiles end at 55. CampusFacades60 owns tiles 56–71.
const FACADE_ROWS=10,GLASS_START=48;
// 실제 건물에서 판독된 고정 글씨와 바탕색.
const LETTERING={
  "57":["행정대학원","#46515a"],
  "guard144":["안내","#f2ecca",null],
  "57-1-low":["57-1","#203b62",null],
  "57-1":["57-1","#28456c","#e2e1dc","GSPA 행정대학원"],
  "917-OUT":["OUT","#f4f4e9",null],"917-P":["P","#ffffff",null],"917-IN":["IN","#f4f4e9",null],
  "vet-sign":["서울대학교 동물병원","#e9e5d9",null,"서울시 야생동물센터"],"vet-number":["80","#e9e5d9",null],
  "80":["동물병원","#243b87","#bc8661"],
  "97-N":["97","#354654",null],
  "98":["98","#303b39",null],
  "102":["102","#294368","#e3e2db"],
  "104-1":["104-1","#485967","#ccc1bd"],
  "105":["105","#8b949a",null],"919A":["919","#565f5d",null],"132":["132","#f3f1ec",null],
  "125":["호암교수회관","#e4e2da",null],
  "125-1":["삼성컨벤션센터","#fff3d8",null,"SAMSUNG CONVENTION CENTER"],
  "137-2":["137-2","#f3eee1",null],
  "137":["137","#f8f2e9","#837263"],
  "137-1":["137-1","#e9ebe7","#555958"],
  "150-N":["150","#e9e7d9","#ab795e"],
  "LG":["LG","#494b4c",null],
  "931-N":["931","#35526a","#dad4c0"],
  "934-door":["934","#3e4650",null],
  "150":["입학본부","#394352","#c89978","Office of Admissions"],
  "201":["201","#29406c","#e1ded4"],
  "900":["900","#41434b","#e2d8ca"],"900-N":["900","#6f7c80",null],"903-N":["903","#6f7c80",null],
  "906-N":["906","#e4e3dc",null],
  "904":["904","#6f7c80",null],
  "920":["관악사 방범센터","#ffffff","#245387"],
  "921":["921","#f1f2e7","#284e43"],
  "922":["922","#41494a","#e5e7dd"],
  "925":["925","#f1f2e7","#3f7a68"],
  "946":["946","#484d51","#ddded9"],
  "vet-emergency":["응급의료센터","#ad302c",null]
};
const WALL_MARKS={
    "57-1":[-.84,.54,.23,2.25,4.4,.85],"80":[.69,.72,.66,2.2,5.0,.92],
    "98":[-.98,.18,.22,2.2,1.55,.97],"102":[.76,-.65,.22,2.05,1.75,.90],
    "104-1":[-.86,-.50,.23,2.42,2.10,.64],"105":[.94,.33,.13,1.98,1.75,.88],
    "125":[.99,0,.47,1.55,5.1,.67],"137":[.99,0,.84,1.4,1.9,.75],
    "137-1":[-.93,.36,.82,1.30,2.10,.70],"946":[-.98,-.18,.88,4.10,1.55,.75],
    "904":[.18,-.98,.13,2.05,1.9,.91],"919A":[-1,0,.55,6.3,2.2,1.05]
  };
const CUSTOM_LABEL_SIZES={
  "vet-sign":[5.4,1.42],"vet-number":[1.2,.75],
  "125-1":[5.85,1.02],"150":[3.3,.75],"201":[2.05,.94],"900":[1.28,.34],"920":[3.65,.78],"925":[1.1,.42],"132":[1.7,.78]
};
function labelSize(id){return CUSTOM_LABEL_SIZES[id] || WALL_MARKS[id].slice(-2);}
const LABEL_IDS=[...Object.keys(LETTERING),"CJ","LOTTE"];
let labels;
function labelAtlas(){
  // Leave a gutter around each inscription so mipmaps do not mix adjacent names.
  // Slots are painted as each exterior is built. Keep the writable atlas within
  // the mobile texture cap so its still-empty canvas is never downsampled.
  const rows=Math.ceil(LABEL_IDS.length/2),cellH=MOBILE?Math.floor(512/rows):100;
  const cellW=MOBILE?Math.min(256,5*cellH):512,[canvas,ctx]=cv(cellW*2,rows*cellH);
  canvas.__keep2d=true;
  const texture=tx(canvas,true),slots=new Map();
  texture.anisotropy=8;
  const material=new T.MeshLambertMaterial({map:texture,transparent:true,alphaTest:.03,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  function slot(id,aspect){
    if(slots.has(id))return slots.get(id);
    const i=LABEL_IDS.indexOf(id),[w,h]=SignLettering.contain(cellW-12,cellH-8,aspect);
    const x=(i%2)*cellW+(cellW-w)/2,y=Math.floor(i/2)*cellH+(cellH-h)/2;
    ctx.save();ctx.translate(x,y);ctx.textAlign="center";ctx.textBaseline="middle";
    const line=(text,ink,weight,size,u,v,max)=>{
      ctx.fillStyle=ink;ctx.font=weight+" "+(size*h)+'px "Apple SD Gothic Neo","Malgun Gothic",Arial,sans-serif';
      SignLettering.line(ctx,text,u*w,v*h,max*w);
    };
    if(id==="vet-emergency"){
      const [word,ink]=LETTERING[id];
      line("80","#2b4676",800,.81,.10,.52,.16);
      line(word,ink,750,.74,.51,.52,.58);
      ctx.fillStyle=ink;ctx.beginPath();ctx.arc(w*.923,h*.5,h*.45,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="white";ctx.lineWidth=.095*h;ctx.beginPath();
      const x=w*.923;
      ctx.moveTo(x+.27*h,.5*h);ctx.lineTo(x-.24*h,.5*h);
      ctx.moveTo(x,.27*h);ctx.lineTo(x-.24*h,.5*h);ctx.lineTo(x,.73*h);ctx.stroke();
    }else if(id==="57"){
      const [word,ink]=LETTERING[id],cell=w/word.length;
      ctx.fillStyle=ink;ctx.font='650 '+Math.min(cell*.92,h*.91)+'px "Apple SD Gothic Neo","Malgun Gothic",sans-serif';
      for(let j=0;j<word.length;j++){
        ctx.save();ctx.translate((j+.5)*cell,h/2);ctx.rotate(-Math.PI/2);ctx.fillText(word[j],0,0);ctx.restore();
      }
    }else if(id==="CJ"){
      line("CJ","#943e31",700,.49,.14,.54,.25);
      line("International Center","#423e39",700,.23,.62,.54,.72);
    }else if(id==="125-1"){
      const [title,ink,,english]=LETTERING[id];
      // Raised metal casts a narrow shadow directly onto the brick. The small
      // round mark at the left is visible in both facility photographs.
      ctx.shadowColor="rgba(46,36,30,.7)";ctx.shadowBlur=h*.014;ctx.shadowOffsetX=h*.019;ctx.shadowOffsetY=h*.036;
      ctx.save();ctx.translate(.105*w,.52*h);ctx.strokeStyle="#decca2";ctx.lineWidth=.046*h;
      ctx.beginPath();ctx.arc(0,0,.26*h,-.76,Math.PI+.76);ctx.stroke();
      ctx.beginPath();ctx.arc(0,-.02*h,.17*h,0,Math.PI*2);ctx.stroke();
      ctx.restore();
      line(english,"#fff0d4",600,.23,.56,.23,.81);
      line(title,ink,700,.62,.56,.66,.81);
    }else if(id==="LOTTE"){
      line("롯데국제교육관","#f1e7d8",700,.60,.5,.34,.92);
      line("LOTTE INTERNATIONAL EDUCATION CENTER","#f1e7d8",500,.21,.5,.79,.96);
    }else{
      const [text,ink,back,subtitle]=LETTERING[id];
      if(id==="906-N"){
        ctx.shadowColor="rgba(43,39,35,.90)";ctx.shadowBlur=h*.01;
        ctx.shadowOffsetX=h*.028;ctx.shadowOffsetY=h*.04;
      }
      if(back){ctx.fillStyle=back;ctx.fillRect(-2,-2,w+4,h+4);}
      line(text,ink,700,.70,.5,subtitle?.36:.52,.93);
      if(subtitle)line(subtitle,ink,600,.30,.5,.80,.93);
    }
    ctx.restore();
    const uv=[x/canvas.width,1-(y+h)/canvas.height,(x+w)/canvas.width,1-y/canvas.height];
    slots.set(id,uv);texture.needsUpdate=true;return uv;
  }
  return {material,slot};
}
const BAYM=3.6,FLM=3.8;// 칸 한 장의 실제 크기(m)
function tileUV(t,fu,fv){const col=t&7,row=t>>3;return [(col+0.008+fu*0.984)/8,1-(row+1)/FACADE_ROWS+(0.008+fv*0.984)/FACADE_ROWS];}
function trimUV(r,fu,fv){const col=r&3,row=r>>2;return [(col+0.03+fu*0.94)/4,1-(row+1)/4+(0.03+fv*0.94)/4];}
function* facadeAtlas(S){
  const W8=S/8,H4=S/4;const height=H4*FACADE_ROWS;
  // 세로는 이미 1m 에 67px 이므로 가로만 두 배로 촘촘하게 그린다
  const dense=window.WallWear?.sharp()||1;
  const [c,g]=cv(S*dense,height),[ce,ge]=cv(S/2,height/2),[cr,gr]=cv(S/4,height/4);g.scale(dense,1);
  ge.fillStyle="#000";ge.fillRect(0,0,ce.width,ce.height);gr.fillStyle="rgb(0,235,0)";gr.fillRect(0,0,cr.width,cr.height);
  const mx=W8/BAYM,my=H4/FLM;let X0=0,Y0=0;
  let activeTile;
  const at=t=>{activeTile=t;X0=(t&7)*W8;Y0=(t>>3)*H4;sd=1000+t*37;};
  // 미터 좌표(왼쪽 아래 0,0) → 픽셀 사각형
  const R=(x0,y0,x1,y1)=>[X0+x0*mx,Y0+H4-y1*my,(x1-x0)*mx,(y1-y0)*my];
  const fill=(col,x0,y0,x1,y1)=>{g.fillStyle=col;const r=R(x0,y0,x1,y1);g.fillRect(r[0],r[1],r[2],r[3]);};
  const emi=(col,x0,y0,x1,y1)=>{ge.fillStyle=col;const r=R(x0,y0,x1,y1);ge.fillRect(r[0]/2,r[1]/2,r[2]/2,r[3]/2);};
  const rm=(rough,metal,x0,y0,x1,y1)=>{gr.fillStyle=`rgb(0,${rough},${metal})`;const r=R(x0,y0,x1,y1);gr.fillRect(r[0]/4,r[1]/4,r[2]/4,r[3]/4);};
  const noise=(n,a)=>{
    g.save();
    for(let i=0;i<n;i++){
      g.fillStyle=rnd()<.5?"#282828":"#f5f5f5";g.globalAlpha=a*(.4+rnd());
      g.fillRect(X0+rnd()*W8,Y0+rnd()*H4,1+rnd()*2,1+rnd()*2);
    }
    g.restore();
  };
  const streaks=()=>{for(let i=0;i<5;i++){const x=X0+rnd()*W8,y=Y0+rnd()*H4*0.6,l=H4*(0.15+rnd()*0.4);const gd=g.createLinearGradient(0,y,0,y+l);gd.addColorStop(0,"rgba(50,45,40,0.10)");gd.addColorStop(1,"rgba(50,45,40,0)");g.fillStyle=gd;g.fillRect(x,y,1.5,l);}};
  const brick=(rgb,joint,vr)=>{fill(joint,0,0,BAYM,FLM);const ch=0.075,cw=0.24;
    for(let r=0,y=0;y<FLM;r++,y+=ch)for(let x=-(r%2)*cw/2;x<BAYM;x+=cw){const k=1-vr/2+rnd()*vr,q=rnd();const m=q<0.1?0.8:q<0.2?1.12:1;
      g.fillStyle=`rgb(${clamp(rgb[0]*k*m,0,255)|0},${clamp(rgb[1]*k*m,0,255)|0},${clamp(rgb[2]*k*m,0,255)|0})`;const r0=R(Math.max(0,x),y,Math.min(BAYM,x+cw),y+ch);g.fillRect(r0[0]+0.5,r0[1]+0.5,Math.max(0.5,r0[2]-1),Math.max(0.5,r0[3]-1));}
    noise(W8*H4/50,0.05);streaks();rm(235,0,0,0,BAYM,FLM);};
  const panel=(col,joint,pw,ph)=>{fill(col,0,0,BAYM,FLM);for(let i=0;i<14;i++){
      // 판의 옅은 얼룩은 무채색. 채널마다 따로 뽑아 흰 벽에 분홍, 하늘색 네모가 비쳤다
      const v=rnd()<0.5?0:255;rnd();rnd();g.fillStyle=`rgba(${v},${v},${v},0.02)`;const r=R(rnd()*BAYM,rnd()*FLM,BAYM,FLM);g.fillRect(r[0],r[1],r[2]*0.4,r[3]*0.3);}
    g.fillStyle=joint;for(let x=0;x<=BAYM+0.01;x+=pw){const r=R(x-0.012,0,x+0.012,FLM);g.fillRect(r[0],r[1],Math.max(1,r[2]),r[3]);}
    for(let y=0;y<=FLM+0.01;y+=ph){const r=R(0,y-0.012,BAYM,y+0.012);g.fillRect(r[0],r[1],r[2],Math.max(1,r[3]));}
    noise(W8*H4/70,0.04);streaks();rm(200,0,0,0,BAYM,FLM);};
  // 창: 깊이 그늘, 유리 그라데이션, 창틀, 창살, 블라인드. 발광 맵에 같은 자리
  const win=(x0,y0,x1,y1,o)=>{o=o||{};const fr=o.frame||"#e9e7e2",gl=o.glass||["#8ea3ad","#3f525c","#26343c"];
    const brick=[TL.RED,TL.BRN,TL.DRK,TL.TAN,TL.BEI,TL.FAMILY,TL.ASIA].includes(activeTile);
    const depth=[TL.BTL,TL.BTL_DARK,TL.BTL_PAIR].includes(activeTile)?.32:activeTile===TL.ASIA?.40:activeTile===TL.FAMILY?.39:activeTile===TL.GLOBAL?.32:brick?.28:.21;
    const bars=o.mull==null?1:o.mull;
    const tone=[TL.WTE,TL.FAMILY,TL.BTL].includes(activeTile)?1:[TL.BRN,TL.DGR,TL.GLOBAL].includes(activeTile)?2:0;
    windows.define(activeTile,{glassTile:GLASS_START+(o.glassTone??tone),left:x0,right:x1,bottom:y0,top:y1,depth:o.depth??depth,frame:o.fw||.065,frameDepth:.077,
      verticals:[TL.BTL,TL.BTL_DARK,TL.BTL_PAIR].includes(activeTile)?[[.5,0,.39]]:Array.from({length:bars},(_,i)=>(i+1)/(bars+1)),horizontals:o.tr?[o.tr]:[],
      guard:o.guard??([TL.FAMILY,TL.APS].includes(activeTile)?.91:0),guardColor:"#666b65",
      revealColor:brick?"#a08a72":"#aba99f",frameColor:fr,sillColor:o.sill||fr,sillProjection:o.sill?.13:0,sillThickness:.07});
    if(o.sill)fill(o.sill,x0-0.06,y0-0.07,x1+0.06,y0);
    fill(fr,x0,y0,x1,y1);const f=o.fw||0.06;const gx0=x0+f,gx1=x1-f,gy0=y0+f,gy1=y1-f;
    const r=R(gx0,gy0,gx1,gy1);const gd=g.createLinearGradient(0,r[1],0,r[1]+r[3]);gd.addColorStop(0,gl[0]);gd.addColorStop(0.5,gl[1]);gd.addColorStop(1,gl[2]);g.fillStyle=gd;g.fillRect(r[0],r[1],r[2],r[3]);
    if(o.blind!==false&&rnd()<0.6){g.fillStyle=`rgba(${228+rnd()*20|0},${222+rnd()*20|0},${205+rnd()*20|0},0.75)`;g.fillRect(r[0],r[1],r[2],r[3]*(0.12+rnd()*0.4));}
    g.fillStyle="rgba(255,255,255,0.14)";g.fillRect(r[0]+r[2]*0.1,r[1]+2,r[2]*0.16,r[3]*0.55);
    const nm=o.mull==null?1:o.mull;g.fillStyle=fr;for(let k=1;k<=nm;k++){const xx=gx0+(gx1-gx0)*k/(nm+1);fill(fr,xx-0.025,gy0,xx+0.025,gy1);}
    if(o.tr)fill(fr,gx0,gy0+(gy1-gy0)*o.tr-0.025,gx1,gy0+(gy1-gy0)*o.tr+0.025);
    if(o.deep!==false){g.fillStyle="rgba(0,0,0,0.32)";const q=R(x0,y1-0.12,x1,y1);g.fillRect(q[0],q[1],q[2],q[3]);const q2=R(x0,y0,x0+0.08,y1);g.fillRect(q2[0],q2[1],q2[2],q2[3]);}
    rm(40,105,gx0,gy0,gx1,gy1);emi(o.lit||"#fff1d8",gx0,gy0+(gy1-gy0)*0.08,gx1,gy1);};
  function glazing(y0,y1,mw,trs,frame){
    const verticals=[];for(let x=mw;x<BAYM-.02;x+=mw)verticals.push(x/BAYM);
    const tone=activeTile===TL.LG_GLASS||activeTile===TL.SK_GLASS?2:activeTile===TL.GTE||activeTile===TL.BGP?1:activeTile===TL.GCL?3:activeTile===TL.STO?2:0;
    windows.define(activeTile,{glassTile:GLASS_START+tone,left:0,right:BAYM,bottom:y0,top:y1,depth:.145,frame:.062,frameDepth:.085,
      verticals,horizontals:trs.filter(v=>v>y0&&v<y1).map(v=>(v-y0)/(y1-y0)),revealColor:frame,frameColor:frame});
  }
  const curtain=(cols,mw,trs,frame,o)=>{o=o||{};glazing(o.spandrel?(o.sh||.8):0,FLM,mw,trs,frame);const r=R(0,0,BAYM,FLM);const gd=g.createLinearGradient(r[0],r[1],r[0]+r[2]*0.7,r[1]+r[3]);gd.addColorStop(0,cols[0]);gd.addColorStop(0.55,cols[1]);gd.addColorStop(1,cols[2]);g.fillStyle=gd;g.fillRect(r[0],r[1],r[2],r[3]);
    if(o.interior){for(let i=0;i<6;i++){g.fillStyle=`rgba(${200+rnd()*50|0},${200+rnd()*45|0},${190+rnd()*40|0},${0.12+rnd()*0.18})`;const q=R(rnd()*BAYM,0.2+rnd()*1.6,BAYM,FLM);g.fillRect(q[0],q[1],q[2]*0.25,q[3]*0.35);}
      fill("rgba(250,248,240,0.35)",0,FLM-0.45,BAYM,FLM-0.38);}
    for(let k=0;k<3;k++){g.fillStyle="rgba(230,240,250,0.12)";const x=rnd()*BAYM;const q=R(x,0,x+0.3+rnd()*0.5,FLM);g.fillRect(q[0],q[1],q[2],q[3]);}
    rm(o.rough||28,o.metal||110,0,0,BAYM,FLM);
    if(o.spandrel){fill(o.spandrel,0,0,BAYM,o.sh||0.8);rm(150,60,0,0,BAYM,o.sh||0.8);}
    for(let x=0;x<=BAYM+0.01;x+=mw)fill(frame,x-0.03,0,x+0.03,FLM);for(const y of trs)fill(frame,0,y-0.03,BAYM,y+0.03);
    const e0=o.spandrel?(o.sh||0.8)+0.05:0.1;for(let x=0;x<BAYM-0.05;x+=mw)emi(o.lit||"#f3f0e4",x+0.05,e0,Math.min(BAYM,x+mw)-0.05,FLM-0.08);};
  // 0~7 벽돌
  // Return to the shared frame deadline between masonry tiles. Publish the maps only when complete.
  yield;
  at(TL.BEI);brick([214,186,148],"#cfc3ae",0.16);win(1.05,1.0,2.55,2.7,{sill:"#ece8df"});
  yield;
  at(TL.BEIb);brick([214,186,148],"#cfc3ae",0.16);
  yield;
  at(TL.RED);brick([178,92,62],"#c9bba6",0.22);win(1.0,1.0,2.6,2.65,{sill:"#e4ded2"});
  yield;
  at(TL.REDb);brick([178,92,62],"#c9bba6",0.22);
  yield;
  at(TL.DRK);brick([109,72,62],"#928176",.17);fill("#d9d6ce",1.12,.28,2.48,.92);win(1.12,.92,2.48,2.99,{frame:"#665e52",fw:.055,mull:0,tr:.68});
  yield;
  at(TL.DRKb);brick([97,65,58],"#83766e",0.2);
  yield;
  at(TL.BRN);brick([150,98,72],"#b9aa98",0.2);win(0.55,0.95,3.05,2.6,{frame:"#4b4644",mull:2,sill:"#cfc8bc"});
  yield;
  at(TL.BRNb);brick([150,98,72],"#b9aa98",0.2);
  yield;
  at(TL.WELFARE);brick([128,83,67],"#a49785",.2);
  win(1.22,.18,2.34,3.05,{frame:"#524b42",mull:1,deep:true});
  // 8~13 석재, 금속, 베이지 패널
  yield;
  at(TL.STN);panel("#dedcd6","#bdbab3",1.2,0.95);win(1.0,1.0,2.6,2.55,{frame:"#8d9296",deep:true});
  at(TL.STNb);panel("#dedcd6","#bdbab3",1.2,0.95);
  yield;
  at(TL.MTL);panel("#e3e5e6","#c3c6c8",3.6,0.95);curtainBand(1.0,2.55,["#9bb2c4","#4c6478","#2c3e4e"],"#d6d9dc",1.2);
  at(TL.MTLb);panel("#e3e5e6","#c3c6c8",1.8,0.95);rm(120,90,0,0,BAYM,FLM);
  yield;
  at(TL.BGP);panel("#d8c9a8","#bcae90",1.8,1.27);curtainBand(1.1,2.5,["#9cc4b2","#4f8a78","#2f5c50"],"#e8e3d6",0.9);
  at(TL.BGPb);panel("#d9cec7","#b4a8a0",1.2,.475);
  // 14~16 커튼월
  yield;
  at(TL.GBL);curtain(["#a9c6e6","#4f7fb2","#264a7c"],1.2,[0.9],"#8aa0b6",{spandrel:"#2e4566",sh:0.85,metal:140});
  at(TL.GTE);curtain(["#a7d0cc","#4f9590","#2b5e5c"],1.2,[0.85,2.7],"#c8d4d2",{spandrel:"#36605d",sh:0.75});
  yield;
  at(TL.LG_GLASS);curtain(["#789da8","#276578","#19475c"],1.23,[.29,.54,3.46],"#3c5155",{rough:30});
  at(TL.SK_GLASS);curtain(["#82a1ad","#39718a","#20445e"],1.78,[.31,3.46],"#465861",{rough:28});
  // 944: 파란 유리와 가는 은색 세로대, 주황 세로판(1212805556)
  at(TL.SAMSUNG_GLASS);curtain(["#9cc3df","#4683ad","#2a5a86"],BAYM/4,[.38,3.12],"#8fa9b6",{rough:31});
  for(const [x,tint] of [[.03,"#cdd3d2"],[.50,"#d08a52"],[.77,"#7fa3b8"]]){
    fill(tint,BAYM*x,0,BAYM*(x+.048),FLM);emi("#000",BAYM*x,0,BAYM*(x+.048),FLM);
  }
  at(TL.GCL);curtain(["#c9d8de","#7d969f","#4b5e66"],1.5,[3.3],"#e9ecee",{interior:true,rough:24,metal:90,lit:"#fff4e0"});
  // 17~20
  yield;
  at(TL.DGR);panel("#55585d","#45484c",1.2,1.9);win(0.45,0.5,1.05,3.3,{frame:"#3a3c3f",mull:0,blind:false});win(2.55,0.5,3.15,3.3,{frame:"#3a3c3f",mull:0,blind:false});
  at(TL.DGRb);panel("#55585d","#45484c",1.2,1.9);rm(160,60,0,0,BAYM,FLM);
  yield;
  at(TL.WTE);panel("#ecebe7","#cfcfcb",1.8,1.9);win(0.9,1.0,2.7,2.6,{frame:"#f2f2f0",glass:["#9fd2cc","#4d9d96","#2c6b66"],mull:1});
  // 21 아파트(연어색 + 흰 기둥, 발코니 유리 난간) 22 흰 벽 + 연녹 띠
  yield;
  // 교수아파트 발코니: 흰 창틀 미닫이와 짙은 세로살 난간(1212804956)
  at(TL.APS);panel("#e4e2db","#cdcac2",BAYM,FLM);
    win(.05,.10,3.55,3.34,{frame:"#e6e9e6",mull:2,tr:.78,glass:["#b9d3cf","#7fa3a1","#4f6f70"]});
    for(let x=0.10;x<BAYM-.06;x+=0.145)fill("#5f6765",x,0.12,x+0.028,1.16);
    fill("#59615f",.05,1.14,3.55,1.21);
  yield;
  // 호암동관의 분홍 도는 베이지 타일(1212805709)
  at(TL.APW);panel("#d9c2b2","#b8a192",1.2,1.62);
  // 23 1층 상가 유리 24 노란 패널 + 둥근 창
  at(TL.STO);fill("#3b3f43",0,0,BAYM,FLM);curtainSub(0.1,3.25,["#b9ccd4","#6b848e","#3f5058"],"#2f3336",1.2,[2.4]);fill("#d9d6cf",0,3.25,BAYM,FLM);rm(200,0,0,3.25,BAYM,FLM);
  yield;
  at(TL.YEL);fill("#edc778",0,0,BAYM,FLM);
  for(let i=1;i<11;i++){
    const x=i*BAYM/11;
    fill("rgba(120,87,38,.19)",x-.010,0,x+.006,FLM);
    fill("rgba(255,237,178,.26)",x+.006,0,x+.019,FLM);
  }
  noise(500,.04);rm(140,30,0,0,BAYM,FLM);
  // 25 태양광 26 유리 지붕 격자
  yield;
  at(TL.SOL);fill("#c7ccd2",0,0,BAYM,FLM);for(let x=0.05;x<BAYM;x+=1.0)for(let y=0.05;y<FLM;y+=1.65){fill("#23324a",x,y,x+0.95,y+1.6);for(let k=1;k<6;k++)fill("rgba(120,150,190,0.35)",x,y+k*0.27,x+0.95,y+k*0.27+0.01);}rm(60,160,0,0,BAYM,FLM);
  at(TL.PYR);curtain(["#d8e8f0","#9ebfd0","#6f93a6"],1.2,[1.2,2.4,3.6],"#f1f3f4",{rough:22,metal:120});
  // 27 황갈색 벽돌(관악사) 28 스테인리스 29 크림 석재 30 수위실 벽 31 청기와
  yield;
  // 941동의 주황 도는 밝은 갈색 벽돌(1212805575)
  at(TL.TAN);brick([187,128,96],"#c3a68f",0.13);
  yield;
  at(TL.STL);fill("#c3c9ce",0,0,BAYM,FLM);for(let x=0;x<BAYM;x+=0.6){const r=R(x,0,x+0.6,FLM);const gd=g.createLinearGradient(r[0],0,r[0]+r[2],0);gd.addColorStop(0,"#dfe4e8");gd.addColorStop(0.5,"#aab2b8");gd.addColorStop(1,"#d3d8dc");g.fillStyle=gd;g.fillRect(r[0],r[1],r[2],r[3]);}rm(70,220,0,0,BAYM,FLM);
  yield;
  at(TL.CRM);panel("#e1d3b6","#c9bb9e",1.2,0.95);win(1.0,1.0,2.6,2.6,{frame:"#6d6458"});
  yield;
  at(TL.GIW);fill("#3f7f78",0,0,BAYM,FLM);for(let y=0;y<FLM;y+=0.28){fill("rgba(20,55,52,0.55)",0,y,BAYM,y+0.06);for(let x=0;x<BAYM;x+=0.3)fill("rgba(150,210,200,0.22)",x,y+0.08,x+0.12,y+0.26);}rm(120,40,0,0,BAYM,FLM);
  // 가족생활관: 갈색 조적 사이 넓은 발코니 창과 둥근 계단참 창.
  for(const tile of [TL.FAMILY,TL.OCULUS,TL.FAMILY_END]){
    yield;
    at(tile);brick([137,94,78],"#8d7566",0.13);
    if(tile===TL.FAMILY){
      win(.10,.21,3.50,3.62,{frame:"#e9edeb",fw:.053,mull:1,depth:.21,glass:["#c4e2dc","#85b2b3","#507477"]});
      for(let x=0.2;x<3.4;x+=0.18)fill("#52554d",x,0.26,x+0.035,1.12);
      fill("#514e47",0.12,1.12,3.48,1.18);fill("#eaeceb",0,0,BAYM,.21);
    }
    if(tile===TL.OCULUS){
      const [x,y,w,h]=R(0.83,1.08,2.77,2.88);
      for(const [ctx,scale,color] of [[g,1,"#534f45"],[ge,0.5,"#ffe8bd"],[gr,0.25,"rgb(0,50,70)"]]){
        ctx.save();ctx.scale(scale,scale);ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,2*Math.PI);ctx.fill();ctx.restore();
      }
      fill("#b5b4a8",0.9,1.82,2.7,1.90);fill("#bbb9ad",1.76,1.14,1.84,2.8);
    }
  }
  yield;
  // Front of the small outdoor condensers on the family apartments' balcony rails.
  at(TL.FAMILY_AC);fill("#dbded8",0,0,BAYM,FLM);
  g.save();g.translate(X0+W8*.37,Y0+H4*.50);g.scale(W8*.28,H4*.39);
  g.fillStyle="#606967";g.beginPath();g.arc(0,0,1,0,Math.PI*2);g.fill();
  g.strokeStyle="#bfc6bf";g.lineWidth=.051;
  for(const r of [.22,.43,.64,.84]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
  g.restore();
  for(let j=0;j<5;j++)fill("#929b97",2.72,.89+j*.32,3.27,1.0+j*.32);
  at(TL.GLOBAL_BLANK);panel("#c4a28c","#a58974",1.2,0.65);
  at(TL.GLOBAL);panel("#c2a18d","#a58975",BAYM,.95);
  win(.82,.95,2.78,2.97,{frame:"#534c45",fw:.096,mull:1,tr:0.27,glass:["#81969c","#52656c","#344044"],sill:"#9f9182"});
  yield;
  // 2026년 7월 로드뷰의 대학원생활관: 밝은 황갈색 벽돌, 흰 창틀, 옥색 유리. 큰 홈 안쪽은 짙은 회갈색 벽돌이고
  // 904, 905동은 창과 창 사이를 적갈색 판으로 이은 층이 섞인다.
  at(TL.BTL_BLANK);brick([210,170,124],"#d4bd98",.055);
  const graduateWindow={mull:0,tr:.39,fw:.075,frame:"#f0f0eb",sill:"#e9e6dc",glassTone:5};
  for(const tile of [TL.BTL,TL.BTL_DARK,TL.BTL_PAIR]){
    yield;
    at(tile);
    if(tile===TL.BTL_DARK)brick([103,76,64],"#7b6555",.07);else brick([210,170,124],"#d4bd98",.055);
    if(tile===TL.BTL_PAIR)fill("#5f3c30",0,1.02,BAYM,2.88);
    win(.96,1.02,2.64,2.88,graduateWindow);
  }
  yield;
  at(TL.DORM_TILE);panel("#976b5e","#b39785",.29,.29);
  win(.76,1.0,2.91,2.87,{frame:"#67605a",fw:.065,mull:1,sill:"#baa896"});
  at(TL.DORM_WHITE);panel("#e7e6e2","#d7d7d0",.45,FLM);
  fill("#b4cfdc",0,0,BAYM,.30);
  win(.37,.59,1.40,3.05,{frame:"#dfe3e1",mull:1,tr:.35});
  win(2.32,1.91,2.81,2.76,{frame:"#a1a29e",mull:0});
  // 946's metal infill occupies one lower light, changing sides and floor.
  // The adjacent lower light and the full-height upper row are glazed.
  for(const tile of [TL.BK_LEFT,TL.BK_RIGHT]){
    yield;
    at(tile);panel("#bd907f","#ac8273",1.2,FLM);
    fill("#e29c87",0,.05,BAYM,1.30);
    const frame={frame:"#e3e6e3",fw:.05,mull:1,depth:.20,glassTone:0};
    win(.045,1.27,3.555,3.64,{...frame,mull:2,glassTone:2});
    if(tile===TL.BK_LEFT)win(1.27,.17,3.555,1.28,{...frame,guard:.84});
    else win(.045,.17,2.33,1.28,{...frame,guard:.84});
    fill("#e8a793",0,0,BAYM,.15);
  }
  at(TL.DORM_STAIR);panel("#e8e7e3","#d8d8d3",.45,FLM);
  win(.98,.025,2.60,FLM-.035,{frame:"#a9b0ad",fw:.055,mull:1,tr:.54,depth:.20,glassTone:3});
  yield;
  at(TL.WHITE_END);panel("#e1e0db","#cbc9c4",BAYM,FLM);
  function curtainBand(y0,y1,cols,frame,mw){glazing(y0,y1,mw,[],frame);const r=R(0,y0,BAYM,y1);const gd=g.createLinearGradient(0,r[1],0,r[1]+r[3]);gd.addColorStop(0,cols[0]);gd.addColorStop(0.5,cols[1]);gd.addColorStop(1,cols[2]);g.fillStyle=gd;g.fillRect(r[0],r[1],r[2],r[3]);
    g.fillStyle="rgba(255,255,255,0.12)";g.fillRect(r[0]+r[2]*0.2,r[1],r[2]*0.15,r[3]);for(let x=0;x<=BAYM+0.01;x+=mw)fill(frame,x-0.03,y0,x+0.03,y1);fill(frame,0,y0-0.04,BAYM,y0+0.02);fill(frame,0,y1-0.02,BAYM,y1+0.04);
    fill("rgba(0,0,0,0.25)",0,y1-0.1,BAYM,y1-0.02);rm(30,110,0,y0,BAYM,y1);for(let x=0;x<BAYM-0.05;x+=mw)emi("#fff0d6",x+0.05,y0+0.08,Math.min(BAYM,x+mw)-0.05,y1-0.06);}
  function curtainSub(y0,y1,cols,frame,mw,trs){glazing(y0,y1,mw,trs,frame);const r=R(0,y0,BAYM,y1);const gd=g.createLinearGradient(0,r[1],0,r[1]+r[3]);gd.addColorStop(0,cols[0]);gd.addColorStop(0.5,cols[1]);gd.addColorStop(1,cols[2]);g.fillStyle=gd;g.fillRect(r[0],r[1],r[2],r[3]);
    for(let i=0;i<5;i++){g.fillStyle=`rgba(${220+rnd()*30|0},${210+rnd()*30|0},${190+rnd()*30|0},${0.12+rnd()*0.2})`;const q=R(rnd()*BAYM,y0+0.2,BAYM,y0+1.8);g.fillRect(q[0],q[1],q[2]*0.2,q[3]*0.6);}
    for(let x=0;x<=BAYM+0.01;x+=mw)fill(frame,x-0.04,y0,x+0.04,y1);for(const y of trs)fill(frame,0,y-0.03,BAYM,y+0.03);rm(28,100,0,y0,BAYM,y1);
    for(let x=0;x<BAYM-0.05;x+=mw)emi("#fff3dc",x+0.06,y0+0.05,Math.min(BAYM,x+mw)-0.06,y1-0.05);}
  yield;
  at(TL.ASIA);brick([156,120,92],"#ab917c",.13);
  win(1.16,.20,2.21,3.27,{glass:["#d8e0d5","#88a19e","#577776"],frame:"#777872",mull:0,tr:.70});
  yield;
  at(TL.ASIA_SIGN);brick([156,120,92],"#ab917c",.13);
  g.fillStyle="#eeeee8";g.font="bold "+Math.round(H4*.69)+"px Arial";g.textAlign="center";
  g.fillText("101",X0+W8/2,Y0+H4*.78,W8*.96);
  for(const t of [TL.CJ_STONE,TL.CJ_SIGN]){
    yield;
    at(t);fill("#a69986",0,0,BAYM,FLM);
    const rows=7,cols=11,pt=(i,j)=>[X0+(i+.31*Math.sin(i*19+j*27))*W8/cols,Y0+(j+.32*Math.cos(i*16+j*23))*H4/rows];
    g.save();g.beginPath();g.rect(X0,Y0,W8,H4);g.clip();
    for(let j=-1;j<=rows;j++)for(let i=-1;i<=cols;i++){
      const q=[pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)];
      g.beginPath();q.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
      g.fillStyle=["#cfc2ad","#c4b5a0","#d4bc99","#a8a99e","#b8aa97"][Math.floor(rnd()*5)];g.fill();
      g.strokeStyle="#928875";g.lineWidth=.6;g.stroke();
    }
    g.restore();
  }
  yield;
  at(TL.DAELIM);brick([108,83,75],"#8b7970",.12);
  for(let x=.08;x<BAYM;x+=.17)fill("rgba(50,37,30,.29)",x,0,x+.026,FLM);
  yield;
  at(TL.LOTTE_SIGN);panel("#4d5053","#494b4e",1.8,.16);
  if(window.CampusFacades60)yield* CampusFacades60.paint({at,panel,brick,win});
  for(let i=0;i<8;i++){at(GLASS_START+i);window.FacadeInstances.paintGlass(g,X0,Y0,W8,H4,i);
    if(i===5)fill("#58988f",0,0,BAYM,FLM); // 대학원생활관의 옥색 유리
    rm(35,103,0,0,BAYM,FLM);emi("#ffebc3",0,0,BAYM,FLM);}
  const map=tx(c,true),em=tx(ce,true),rmt=tx(cr,false);
  em.wrapS=em.wrapT=T.RepeatWrapping;em.channel=1;return {map,em,rmt};}
function* trimAtlas(S){const [c,g]=cv(S,S);const C=S/4;sd=77;
  const cols=["#eceae4","#c3c5c4","#55585c","#8e8f8b","#6f8068","#6c8a46","#d8c7a6","#a55a40","#e9a93a","#9a7350","#5d4836","#d9a3a0","#5a3e32","#4f8f8c","#e8dcc4","#2c2e30"];
  for(let i=0;i<16;i++){
    yield;
    const x=(i&3)*C,y=(i>>2)*C;g.fillStyle=cols[i];g.fillRect(x,y,C,C);
    for(let k=0;k<C*C/12;k++){const v=rnd()<0.5?30:240;g.fillStyle=`rgba(${v},${v},${v},${0.03+rnd()*0.07})`;g.fillRect(x+rnd()*C,y+rnd()*C,1+rnd()*2,1+rnd()*2);}}
  // 잔디, 흙, 데크, 벽돌 결
  for(let k=0;k<500;k++){g.fillStyle=`rgba(${60+rnd()*60|0},${110+rnd()*60|0},${40+rnd()*30|0},0.5)`;g.beginPath();g.arc(C+rnd()*C,C+rnd()*C,0.5+rnd()*2,0,7);g.fill();}
  for(let k=0;k<C;k+=C/8){g.fillStyle="rgba(40,25,15,0.35)";g.fillRect(C,2*C+k,C,1.5);}
  for(let k=0;k<C;k+=C/10){g.fillStyle="rgba(60,40,30,0.45)";g.fillRect(2*C+k,2*C,1,C);g.fillStyle="rgba(120,160,70,0.5)";g.fillRect(2*C+k+3,2*C,2,C);}
  for(let r=0;r<C/4;r++){g.fillStyle="rgba(200,190,175,0.6)";g.fillRect(3*C,C+r*4,C,1);}
  return tx(c,true);}

function daycareWindowFront(F,Tm,at,w,h,y,n,pattern=[[.29,.64,.18,.56,1],[.50,.43,.10,.37,1],[.68,.40,.18,.60,-1]]){
  const normal=[n[0],0,n[1]],outline=[[0,0],[1,0],[1,1],[0,1]],holes=[];
  for(const [cx,cy,rw,rh,flip] of pattern){
    const path=new T.Shape();
    path.moveTo(-.45,.15);path.quadraticCurveTo(-.20,-.40,.15,-.47);
    path.quadraticCurveTo(.33,-.54,.48,.22);path.quadraticCurveTo(.56,.62,-.22,.48);
    path.quadraticCurveTo(-.61,.43,-.45,.15);
    holes.push(path.getPoints(4).slice(0,-1).map(p=>[cx+rw*p.x,1-cy-rh*flip*p.y]));
  }
  const world=(p,z)=>{const q=at(p[0]*w-w/2,z);return [q[0],y+p[1]*h,q[1]];};
  const wallV=p=>[...world(p,0),...normal,...tileUV(TL.YEL,...p),1,0,0];
  const all=outline.concat(...holes);
  for(const ids of triangulate(outline,holes))tri(F,...ids.map(i=>wallV(all[i])));
  const trim=trimUV(TR.DG,.5,.5);
  for(const points of holes){
    const center=points.reduce((p,v)=>[p[0]+v[0]/points.length,p[1]+v[1]/points.length],[0,0]);
    const inset=points.map(v=>[center[0]+(v[0]-center[0])*.93,center[1]+(v[1]-center[1])*.93]);
    const minY=Math.min(...inset.map(v=>v[1])),maxY=Math.max(...inset.map(v=>v[1]));
    const bar=(axis,value)=>{
      const hits=[];
      for(let i=0;i<inset.length;i++){
        const p=inset[i],q=inset[(i+1)%inset.length];
        if((p[axis]>value)===(q[axis]>value))continue;
        const t=(value-p[axis])/(q[axis]-p[axis]);hits.push(p[1-axis]+(q[1-axis]-p[1-axis])*t);
      }
      if(hits.length!==2)return;
      hits.sort((a,b)=>a-b);
      const half=axis===0?.032/w:.032/h,z=axis===0?-.155:-.17;
      const uv=(along,side)=>axis===0?[value+side*half,along]:[along,value+side*half];
      const v=(along,side)=>[...world(uv(along,side),z),...normal,...trim,1];
      quad(Tm,v(hits[0],-1),v(hits[1],-1),v(hits[1],1),v(hits[0],1));
    };
    bar(0,center[0]);bar(1,minY+.53*(maxY-minY));
    if(maxY-minY>.48)bar(1,minY+.27*(maxY-minY));
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length,p=points[i],q=points[j],a=inset[i],b=inset[j];
      const P=world(p,0),Q=world(q,0),dx=Q[0]-P[0],dy=Q[1]-P[1],dz=Q[2]-P[2];
      const inward=new T.Vector3(-dy*n[1],dx*n[1]-dz*n[0],dy*n[0]).normalize();
      const c=world(center,0);if(inward.x*(c[0]-P[0])+inward.y*(c[1]-P[1])+inward.z*(c[2]-P[2])<0)inward.negate();
      const trimV=(uv,z,norm)=>[...world(uv,z),...norm,...trim,.94];
      const rv=(uv,z)=>trimV(uv,z,inward.toArray());
      quad(Tm,rv(p,0),rv(q,0),rv(q,-.21),rv(p,-.21));
      quad(Tm,trimV(p,-.21,normal),trimV(q,-.21,normal),trimV(b,-.21,normal),trimV(a,-.21,normal));
      const glassV=uv=>[...world(uv,-.215),...normal,...tileUV(GLASS_START+1,...uv),1,0,0];
      tri(F,glassV(center),glassV(a),glassV(b));
    }
  }
}

// The mapped north arm includes the canopy. Extend the courtyard wall to its street edge.
function daycareCourtyard(P){
  const a=P[0],b=P[1],court=P[5],inner=P[6];
  const dx=inner[0]-court[0],dz=inner[1]-court[1];
  const fx=b[0]-a[0],fz=b[1]-a[1];
  const t=((a[0]-inner[0])*fz-(a[1]-inner[1])*fx)/(dx*fz-dz*fx);
  const joint=[inner[0]+t*dx,inner[1]+t*dz];
  return [joint,...P.slice(1,6)];
}

function* daycareStreetWall(F,Tm,core,base,fh){
  const a=core[1],b=core[2],len=Math.hypot(b[0]-a[0],b[1]-a[1]),bay=len/5;
  const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len,n=outN(a,b,core),angle=Math.atan2(uz,ux);
  const at=(u,v)=>[a[0]+ux*u+n[0]*v,a[1]+uz*u+n[1]*v];
  for(let f=0;f<4;f++)for(let j=0;j<5;j++){
    if(j===0)yield;
    const upper=f===3,out=upper?.33:0,left=upper?bay*.25:bay*.10;
    const opening={left,right:bay-left,bottom:upper?.14:f===0?.45:.90,top:upper?fh*.58:fh*.79,
      depth:upper?.52:.23,frame:.055,verticals:upper?[.52]:[.36,.70],horizontals:upper?[]:[.70]};
    const emit=(kind,vs,normal)=>{
      const norm=[ux*normal[0]+n[0]*normal[2],normal[1],uz*normal[0]+n[1]*normal[2]];
      const glass=kind==="glass",color=kind==="wall"?(upper?TR.LG:TR.W):kind==="reveal"?TR.LG:TR.DG;
      quad(glass?F:Tm,...vs.map(([u,y,v],i)=>{
        const q=at(j*bay+u,out+v),s=i===1||i===2?1:0,t=i>1?1:0;
        return [q[0],base+f*fh+y,q[1],...norm,...(glass?tileUV(GLASS_START+2,s,t):trimUV(color,s,t)),1,0,0];
      }));
    };
    window.FacadeOpening.surround(emit,bay,fh,opening);window.FacadeOpening.write(emit,opening);
    if(upper){
      for(let k=0;k<8;k++){
        const u=(k+.5)*bay/8,v=u>left&&u<bay-left?opening.top:0;
        boxT(Tm,at(j*bay+u,out+.024),base+3*fh+v,.038,fh-v,.072,angle,TR.LG,.83);
      }
      boxT(Tm,at(j*bay+.05,out*.5),base+3*fh,.09,fh,out+.04,angle,TR.W);
    }
  }
}

function* daycareCourtGlazing(F,Tm,core,base,fh){
  for(const side of [4,5]){
    yield;
    const a=core[side],b=core[(side+1)%core.length],n=outN(a,b,core);
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    const at=(u,v)=>[a[0]+dx*u+n[0]*v,a[1]+dz*u+n[1]*v];
    const bays=Math.round(length/2.6),angle=Math.atan2(dz,dx);
    for(let f=0;f<4;f++){
      const floor=base+fh*f;
      boxT(Tm,at(.5,-.22),floor,length,.26,.76,angle,TR.LG);
      for(let j=0;j<bays;j++){
        const lo=j/bays,hi=(j+1)/bays;
        facilityFace(F,at(lo,-.53),at(hi,-.53),n,floor+.25,floor+fh,GLASS_START+2);
        boxT(Tm,at(lo,-.47),floor+.25,.069,fh-.25,.13,angle,TR.DG);
        boxT(Tm,at((lo+hi)/2,-.47),floor+fh*.79,length/bays,.056,.13,angle,TR.DG);
        if(j%3===0)boxT(Tm,at(lo,-.11),floor+.25,.23,fh-.25,.35,angle,TR.LG);
      }
    }
  }
}

function daycarePlayroom(F,Tm,core,top){
  const corner=core[0],south=core[core.length-1];
  const length=Math.hypot(south[0]-corner[0],south[1]-corner[1]);
  const north=[(corner[0]-south[0])/length,(corner[1]-south[1])/length];
  const west=[north[1],-north[0]],w=15.8,d=9.9,h=6.15,r=.48;
  const bottom=top-1.95-h;
  // Seat the room 1.3 m into the classroom wing.
  const pos=(u,v)=>[corner[0]+west[0]*(u-1.3)+north[0]*(v+4.15),corner[1]+west[1]*(u-1.3)+north[1]*(v+4.15)];
  const point=(u,v,dir,y,n)=>{const p=pos(u,v);return [p[0],y,p[1],west[0]*dir[0]+north[0]*dir[1],n,west[1]*dir[0]+north[1]*dir[1],...tileUV(TL.YEL,.5,.5),1,0,0];};
  daycareWindowFront(F,Tm,(u,v)=>pos(w/2+u,v),w-2*r,h-r,bottom+r,north);
  const sideWindows=[[.26,.35,.22,.34,1],[.53,.52,.15,.31,1],[.77,.65,.12,.26,-1]];
  daycareWindowFront(F,Tm,(u,v)=>pos(w+v,-d/2-u),d-2*r,h-r,bottom+r,west,sideWindows);
  daycareWindowFront(F,Tm,(u,v)=>pos(w/2-u,-d-v),w-2*r,h-r,bottom+r,north.map(x=>-x),[[.40,.52,.14,.37,1]]);
  const east=west.map(x=>-x);
  facilityFace(F,pos(0,-d+r),pos(0,-r),east,bottom+r,bottom+h,TL.YEL);
  const outline=[];
  for(const [u,v,start] of [[w-r,-r,0],[r,-r,Math.PI/2],[r,-d+r,Math.PI],[w-r,-d+r,3*Math.PI/2]]){
    for(let j=0;j<=5;j++){
      const angle=start+j*Math.PI/10,du=Math.cos(angle),dv=Math.sin(angle);
      outline.push({u,v,du,dv});
      if(j===0)continue;
      const prev=outline[outline.length-2],vert=(q,y)=>point(q.u+r*q.du,q.v+r*q.dv,[q.du,q.dv],y,0);
      const q=outline[outline.length-1];
      quad(F,vert(prev,bottom+r),vert(q,bottom+r),vert(q,bottom+h),vert(prev,bottom+h));
    }
  }
  // Roll both lower edges into the soffit.
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length];
    const rounded=(q,angle)=>{
      const k=Math.cos(angle);
      return point(q.u+r*k*q.du,q.v+r*k*q.dv,[k*q.du,k*q.dv],bottom+r-r*Math.sin(angle),-Math.sin(angle));
    };
    for(let j=0;j<4;j++)quad(F,rounded(a,j*Math.PI/8),rounded(b,j*Math.PI/8),rounded(b,(j+1)*Math.PI/8),rounded(a,(j+1)*Math.PI/8));
  }
  flat(Tm,outline.map(q=>pos(q.u+r*q.du,q.v+r*q.dv)),bottom+h,TR.YE);
  flat(Tm,[pos(r,-r),pos(w-r,-r),pos(w-r,-d+r),pos(r,-d+r)],bottom,TR.YE,1,[],true);
  const yardDepth=length,backWidth=Math.hypot(core[4][0]-south[0],core[4][1]-south[1]);
  const paving=(i,j,shade)=>{
    const q=pos(i*backWidth/10+1.3,4-j*(yardDepth+7)/16);
    return [q[0],gh(...q)+.115,q[1],0,1,0,...trimUV(TR.LG,.5,.5),shade];
  };
  for(let i=0;i<10;i++)for(let j=0;j<16;j++){
    const shade=.96+.035*Math.sin(i*13+j*17);
    quad(Tm,paving(i,j,shade),paving(i+1,j,shade),paving(i+1,j+1,shade),paving(i,j+1,shade));
  }
  const foot=pos(w*.80,-d*.46),grade=gh(...foot)-.12;
  for(const k of [-1,1]){
    const head=pos(w*.80+k*.96,-d*.46+k*1.26);
    const post=(p,y,a)=>[p[0]+.30*Math.cos(a),y,p[1]+.30*Math.sin(a),Math.cos(a),0,Math.sin(a),...trimUV(TR.YE,.5,.5),1];
    for(let j=0;j<12;j++)quad(Tm,post(foot,grade,j*Math.PI/6),post(foot,grade,(j+1)*Math.PI/6),post(head,bottom,(j+1)*Math.PI/6),post(head,bottom,j*Math.PI/6));
  }
  return foot;
}

/* ───────── 밤 불빛 세기 ───────── */
function nightK(G){return G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;}

/* ───────── 짓기 ───────── */
let G=null,gh=null,CELL=0;
// 마감 상자(바닥 중심 c, 바닥 y0)
function boxT(A,c,y0,w,h,d,ry,r,k,openEnds=false){
  BuildingGeometry.boxPanels(A,c,y0,w,h,d,ry,openEnds?4:6,quad,n=>{
    return (x,y,z,u,v)=>{
      const t=trimUV(r,u,v);
      return [x,y,z,n[0],n[1],n[2],t[0],t[1],(k||1)*(n[1]>0?1:n[1]<0?0.62:0.92)];
    };
  });
}
// 외벽 칸 한 장(pa→pc 아래 ya, yc 위 y1), 칸 번호 cx, cy
function cellQuad(A,pa,pc,yb,yt,n,tile,cx,cy,ga,gc,fv0,fv1){
  const V=(p,y,fu,fv,g0,face=tile)=>{const uv=tileUV(face,fu,fv);const sh=clamp(0.8+0.2*(y-g0)/3,0.8,1);return [p[0],y,p[1],n[0],0,n[1],uv[0],uv[1],sh,cx+uv[0],cy+uv[1]];};
  if(tile===TL.OCULUS&&fv1===1&&Math.max(...fv0)<.015){familyOculus(A,pa,pc,n,(yb[0]+yb[1])*.5,yt,cx,cy);return;}
  if(fv1===1&&Math.max(...fv0)<.015)
    windows.record(windowBuilding,A,tile,pa,pc,n,(yb[0]+yb[1])*.5,yt,1,ga,gc,cx,cy);
  quad(A,V(pa,yb[0],0,fv0[0],ga),V(pc,yb[1],1,fv0[1],gc),V(pc,yt,1,fv1,gc),V(pa,yt,0,fv1,ga));}
// In the five family halls, the central stair openings are circular, including on
// short end bays. Build each radius in metres, preserving it when the bay width changes.
function familyOculus(A,a,c,n,lo,hi,cx,cy){
  const w=Math.hypot(c[0]-a[0],c[1]-a[1]),h=hi-lo,rad=Math.min(.79,w*.34,h*.36);
  const ux=(c[0]-a[0])/w,uz=(c[1]-a[1])/w;
  const vertex=(x,y,d,t,shade,normal=[n[0],0,n[1]])=>{
    const uv=tileUV(t,.5+x/w,.5+y/h);
    return [(a[0]+c[0])/2+ux*x+n[0]*d,(hi+lo)/2+y,(a[1]+c[1])/2+uz*x+n[1]*d,...normal,...uv,shade,cx+uv[0],cy+uv[1]];
  };
  const wallTile=windowBuilding?.dong==="57"?TL.WHITE_END:TL.FAMILY_END;
  const angles=Array.from({length:20},(_,i)=>i*Math.PI/10);
  for(const x of [-w/2,w/2])for(const y of [-h/2,h/2])angles.push((Math.atan2(y,x)+2*Math.PI)%(2*Math.PI));
  angles.sort((a,b)=>a-b);
  function ring(angle,r,d,t,shade,normal){return vertex(r*Math.cos(angle),r*Math.sin(angle),d,t,shade,normal);}
  function outer(angle){return Math.min(w/(2*Math.abs(Math.cos(angle))),h/(2*Math.abs(Math.sin(angle))));}
  for(let i=0;i<angles.length;i++){
    const t=angles[i],q=angles[(i+1)%angles.length],mid=t+(q<t?q+2*Math.PI-t:q-t)/2;
    const shell=(v,r)=>ring(v,r,0,wallTile,1);
    quad(A,shell(t,outer(t)),shell(q,outer(q)),shell(q,rad),shell(t,rad));
    const inward=[-Math.cos(mid)*ux,-Math.sin(mid),-Math.cos(mid)*uz];
    const reveal=(v,d)=>ring(v,rad,d,TL.WHITE_END,.74,inward);
    quad(A,reveal(t,0),reveal(q,0),reveal(q,-.20),reveal(t,-.20));
    const lip=(v,r)=>ring(v,r,-.20,TL.WHITE_END,.84),glass=v=>ring(v,rad-.055,-.23,GLASS_START+2,.93);
    quad(A,lip(t,rad),lip(q,rad),lip(q,rad-.055),lip(t,rad-.055));
    tri(A,vertex(0,0,-.23,GLASS_START+2,.93),glass(t),glass(q));
  }
  const sash=(x,y)=>vertex(x,y,-.15,TL.WHITE_END,.97);
  if(wallTile===TL.FAMILY_END){
    // The 934 lane view shows a rectangular sliding sash set into the round
    // stair opening, with a pale solid panel filling the arc below it.
    const r=rad-.055,low=-.45*r,high=.16*r,half=.82*r,stile=.045;
    const start=Math.PI+Math.asin(-low/r),end=3*Math.PI-start;
    const panel=(x,y)=>vertex(x,y,-.18,TL.WHITE_END,.72);
    for(let j=0;j<8;j++){
      const a=start+(end-start)*j/8,b=start+(end-start)*(j+1)/8;
      tri(A,panel(0,low),panel(r*Math.cos(a),r*Math.sin(a)),panel(r*Math.cos(b),r*Math.sin(b)));
    }
    for(const y of [low,high]){
      const w=Math.sqrt(r*r-y*y);
      quad(A,sash(-w,y-.026),sash(w,y-.026),sash(w,y+.026),sash(-w,y+.026));
    }
    for(const x of [-half,0,half]){
      quad(A,sash(x-stile/2,low),sash(x+stile/2,low),sash(x+stile/2,high),sash(x-stile/2,high));
    }
    return;
  }

}
// 다각형 P 의 벽: 층 f0..f1-1, 층고 fh, 1층 바닥 Y0. tile(e,k,nb,f) → 칸 번호 또는 -1
function* wallBays(A,P,Y0,f0,f1,fh,tile,opt){opt=opt||{};let n=0;
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.4)continue;const nn=outN(a,c,P);
    const nb=Math.max(1,Math.round(L/(opt.bay||BAYM)));const e={a,c,L,n:nn,i};
    let pa=a,ga=gh(pa[0]+nn[0]*.8,pa[1]+nn[1]*.8);
    for(let k=0;k<nb;k++){
      if(k%4===0)yield;
      const t1=(k+1)/nb,pc=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
      const gc=gh(pc[0]+nn[0]*0.8,pc[1]+nn[1]*0.8);const cx=(CELL++)%4000;
      for(let f=f0;f<f1;f++){const y0=Y0+f*fh,y1=y0+fh;const ba=Math.max(y0,ga-0.6),bc=Math.max(y0,gc-0.6);if(ba>=y1-0.02&&bc>=y1-0.02)continue;
        const tl=tile(e,k,nb,f);if(tl<0)continue;
        cellQuad(A,pa,pc,[Math.min(ba,y1),Math.min(bc,y1)],y1,nn,tl,cx,f+64,ga,gc,[clamp((ba-y0)/fh,0,1),clamp((bc-y0)/fh,0,1)],1);n++;}
      pa=pc;ga=gc;
    }
  }
  return n;}
// Small annexes also use this wall builder synchronously.
function walls(...args){
  const bays=wallBays(...args);
  let part;
  do{part=bays.next();}while(!part.done);
  return part.value;
}
// 둘레 띠(바깥으로 d, y0~y1). inner: 안쪽 파라펫 면까지(yr)
function ring(A,P,d,y0,y1,r,inner){const Q=offsetRaw(P,-d);const I=inner?offsetRaw(P,0.3):null;
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const a=P[i],c=P[j],qa=Q[i],qc=Q[j];const no=outN(a,c,P);
    const V=(p,y,nx,ny,nz,fu,fv,k)=>{const t=trimUV(r,fu,fv);return [p[0],y,p[1],nx,ny,nz,t[0],t[1],k];};
    quad(A,V(qa,y0,no[0],0,no[1],0,0,0.92),V(qc,y0,no[0],0,no[1],1,0,0.92),V(qc,y1,no[0],0,no[1],1,1,0.92),V(qa,y1,no[0],0,no[1],0,1,0.92));
    const ia=I?I[i]:a,ic=I?I[j]:c;quad(A,V(ia,y1,0,1,0,0,0,1),V(ic,y1,0,1,0,1,0,1),V(qc,y1,0,1,0,1,1,1),V(qa,y1,0,1,0,0,1,1));
    if(d>0.02)quad(A,V(a,y0,0,-1,0,0,0,0.6),V(qa,y0,0,-1,0,0,1,0.6),V(qc,y0,0,-1,0,1,1,0.6),V(c,y0,0,-1,0,1,0,0.6));
    if(I&&inner<y1-0.05)quad(A,V(I[i],inner,-no[0],0,-no[1],0,0,0.78),V(I[j],inner,-no[0],0,-no[1],1,0,0.78),V(I[j],y1,-no[0],0,-no[1],1,1,0.78),V(I[i],y1,-no[0],0,-no[1],0,1,0.78));}}
function flat(A,P,y,r,k,holes,down){const ix=triangulate(P,holes);const all=P.concat(...(holes||[]));
  for(const [i,j,l] of ix){const V=v=>{const t=trimUV(r,((v[0]%6)+6)%6/6,((v[1]%6)+6)%6/6);return [v[0],y,v[1],0,down?-1:1,0,t[0],t[1],k||0.92];};tri(A,V(all[i]),V(all[j]),V(all[l]));}
  return ix.length;}
// 낮은 모임지붕: 바깥 처마(d)에서 안쪽(w)으로 rise 만큼 오르고 위는 평평
function hipRoof(A,P,y,d,w,rise,r){const Q=offsetRaw(P,-d),I=inset(P,w)||inset(P,w*0.5);if(!I){flat(A,P,y,r);return;}
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const no=outN(P[i],P[j],P);const L=Math.hypot(rise,w+d)||1;const nx=no[0]*rise/L,ny=(w+d)/L,nz=no[1]*rise/L;
    const V=(p,yy,fu,fv)=>{const t=trimUV(r,fu,fv);return [p[0],yy,p[1],nx,ny,nz,t[0],t[1],0.95];};
    quad(A,V(Q[i],y,0,0),V(Q[j],y,1,0),V(I[j],y+rise,1,1),V(I[i],y+rise,0,1));
    const t=trimUV(TR.DG,0.5,0.5);quad(A,[Q[i][0],y,Q[i][1],no[0],0,no[1],t[0],t[1],0.8],[Q[j][0],y,Q[j][1],no[0],0,no[1],t[0],t[1],0.8],[Q[j][0],y-0.35,Q[j][1],no[0],0,no[1],t[0],t[1],0.8],[Q[i][0],y-0.35,Q[i][1],no[0],0,no[1],t[0],t[1],0.8]);
    quad(A,[P[i][0],y-0.35,P[i][1],0,-1,0,t[0],t[1],0.6],[Q[i][0],y-0.35,Q[i][1],0,-1,0,t[0],t[1],0.6],[Q[j][0],y-0.35,Q[j][1],0,-1,0,t[0],t[1],0.6],[P[j][0],y-0.35,P[j][1],0,-1,0,t[0],t[1],0.6]);}
  flat(A,I,y+rise,r,0.95);}
// 교수아파트 지붕: 긴 변 방향으로 누운 둥근 금속 지붕(완만한 원호), 앞뒤 1m 내밈
// 외벽 칸 상자(옆 네 면만, 뚜껑은 마감)
function boxF(A,Tm,c,y0,w,h,d,ry,tile,capR,fh){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,lz)=>[c[0]+lx*cs-lz*sn,c[1]+lx*sn+lz*cs];
  const pts=[P(-w/2,-d/2),P(w/2,-d/2),P(w/2,d/2),P(-w/2,d/2)];walls(A,pts,y0,0,Math.max(1,Math.round(h/(fh||FLM))),h/Math.max(1,Math.round(h/(fh||FLM))),()=>tile,{bay:Math.min(BAYM,Math.max(w,d))});
  if(capR!=null)boxT(Tm,c,y0+h,w+0.2,0.35,d+0.2,ry,capR,1);}
function cylinder(A,Tm,c,r,yb,yt,tile,capR){const N=16,pts=[];for(let i=0;i<N;i++){const a=i/N*Math.PI*2;pts.push([c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r]);}
  const nf=Math.max(1,Math.round((yt-yb)/FLM));walls(A,pts,yb,0,nf,(yt-yb)/nf,()=>tile,{bay:2*Math.PI*r/N});flat(Tm,offsetRaw(pts,-0.25),yt,capR==null?TR.W:capR,1);
  ring(Tm,pts,0.25,yt-0.25,yt+0.35,capR==null?TR.W:capR);}
function longestEdge(P){let bi=0,bl=0;for(let i=0;i<P.length;i++){const q=P[(i+1)%P.length];const L=Math.hypot(q[0]-P[i][0],q[1]-P[i][1]);if(L>bl){bl=L;bi=i;}}return {i:bi,a:P[bi],c:P[(bi+1)%P.length],L:bl,n:outN(P[bi],P[(bi+1)%P.length],P)};}
function edgeFacing(P,dir){// dir 쪽을 가장 많이 향한 긴 변
  let best=null;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<5)continue;const n=outN(a,c,P);const s=(n[0]*dir[0]+n[1]*dir[1])*Math.sqrt(L);if(!best||s>best.s)best={s,i,a,c,L,n};}return best||longestEdge(P);}

// 농생대 환경관. 농생명과학공동기기원 안내 사진의 흰 상층부와 낮은 띠창동.
function nicemWings(P){
  const x=P.map(v=>v[0]),cut=Math.min(...x)+(Math.max(...x)-Math.min(...x))*0.42;
  function half(west){
    const side=[];
    for(let i=0;i<P.length;i++){
      const a=P[i],b=P[(i+1)%P.length],inA=(a[0]<cut)===west,inB=(b[0]<cut)===west;
      if(inA)side.push(a);
      if(inA!==inB)side.push([cut,a[1]+(b[1]-a[1])*(cut-a[0])/(b[0]-a[0])]);
    }
    return side;
  }
  return {upper:half(true),low:half(false),cut};
}
function* nicemWindows(F,Tm,P,base,fh,f0,f1,cut){
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
    const n=outN(a,b,P),street=f0===0&&n[1]>.85&&L>16,nb=Math.max(1,Math.round(L/(street?6.1:3.65))),w=L/nb;
    for(let f=f0;f<f1;f++)for(let k=0;k<nb;k++){
      if(k===0)yield;
      const low=a[0]+dx*(k+.5)/nb>cut,bottom=base+f*fh;
      const emit=(kind,vertices,normal)=>{
        const axis=[dx/L,dz/L],nn=[axis[0]*normal[0]+n[0]*normal[2],normal[1],axis[1]*normal[0]+n[1]*normal[2]];
        const facade=kind==="wall"||kind==="glass",tile=kind==="wall"?TL.WHITE_END:GLASS_START+1;
        const points=vertices.map(([x,y,z])=>{
          const uv=facade?tileUV(tile,x/w,y/fh):trimUV(kind==="reveal"?TR.BE:TR.DG,.5,.5);
          return [a[0]+axis[0]*(w*k+x)+n[0]*z,bottom+y,a[1]+axis[1]*(w*k+x)+n[1]*z,...nn,...uv,kind==="reveal"?.82:1,64+uv[0],f+64+uv[1]];
        });
        quad(facade?F:Tm,...points);
      };
      if(L<7||f===3&&k%2===0||street&&f===2&&k!==Math.floor(nb/2)){
        emit("wall",[[0,0,0],[w,0,0],[w,fh,0],[0,fh,0]],[0,0,1]);continue;
      }
      const entrance=street&&f===0&&k===Math.floor(nb*.72),ribbon=!street&&(f===2&&low||f===0);
      const width=w*(street?.66:ribbon?.98:f===3?.33:.49),h=entrance?2.85:street?2.05:ribbon?1.03:f===3?1.15:1.65;
      const sill=entrance?.05:fh*.55-h/2;
      const opening={left:(w-width)/2,right:(w+width)/2,bottom:sill,top:sill+h,depth:entrance?.37:.23,frame:.058,verticals:street?[.33,.67]:[.5],horizontals:entrance?[.77]:[.32],sillProjection:entrance?0:.07};
      window.FacadeOpening.surround(emit,w,fh,opening);window.FacadeOpening.write(emit,opening);
    }
  }
}

// 가족생활관 짧은 벽에는 지붕 용마루까지 벽돌 박공이 이어진다.
function familyRoof(F,Tm,P,y,{tile=TL.FAMILY_END,roof=TR.BR,rise=1.55,eave=0}={}){
  const edge=longestEdge(P),n=edge.n;
  const project=p=>(p[0]-edge.a[0])*n[0]+(p[1]-edge.a[1])*n[1];
  const offsets=P.map(project),lo=Math.min(...offsets),hi=Math.max(...offsets);
  const mid=(hi+lo)/2,half=(hi-lo)/2||1;
  const roofY=v=>y+rise*(1-Math.abs(project(v)-mid)/half);
  const side=(P,s)=>{
    const slope=[];
    for(let i=0;i<P.length;i++){
      const a=P[i],c=P[(i+1)%P.length],da=(project(a)-mid)*s,dc=(project(c)-mid)*s;
      if(da>=0)slope.push(a);
      if((da>0&&dc<0)||(da<0&&dc>0)){
        const t=da/(da-dc);slope.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);
      }
    }
    return slope;
  };
  for(const s of [-1,1]){
    const slope=side(P,s);
    if(slope.length<3)continue;
    const k=rise/half,hyp=Math.hypot(1,k);
    const roofVertex=v=>[v[0],roofY(v),v[1],s*n[0]*k/hyp,1/hyp,s*n[1]*k/hyp,...trimUV(roof,0.5,0.5),0.97];
    if(eave){// 벽 밖으로 내민 처마: 윗면, 밑면, 앞 띠
      const Q=side(offsetRaw(P,-eave),s),uv=trimUV(roof,.5,.5),edge=(v,h,o,c)=>[v[0],roofY(v)+h,v[1],...o,...uv,c];
      for(const [i,j,l] of triangulate(Q)){
        tri(Tm,...[i,j,l].map(q=>edge(Q[q],.14,[s*n[0]*k/hyp,1/hyp,s*n[1]*k/hyp],.97)));
        tri(Tm,...[l,j,i].map(q=>edge(Q[q],-.02,[0,-1,0],.5)));
      }
      for(let i=0;i<Q.length;i++){
        const a=Q[i],c=Q[(i+1)%Q.length];
        if(Math.abs(project(a)-mid)<.01&&Math.abs(project(c)-mid)<.01)continue;
        const no=outN(a,c,Q),o=[no[0],0,no[1]];
        quad(Tm,edge(a,-.02,o,.7),edge(c,-.02,o,.7),edge(c,.14,o,.8),edge(a,.14,o,.8));
      }
    }
    if(!eave)for(const [i,j,l] of triangulate(slope))tri(Tm,roofVertex(slope[i]),roofVertex(slope[j]),roofVertex(slope[l]));
    for(let i=0;i<slope.length;i++){
      const a=slope[i],c=slope[(i+1)%slope.length];
      if(Math.abs(project(a)-mid)<0.01&&Math.abs(project(c)-mid)<0.01)continue;
      const heightA=roofY(a),heightC=roofY(c);
      if(Math.max(heightA,heightC)<y+0.01)continue;
      const no=outN(a,c,P);
      const v=(p,h,u,vv)=>[p[0],h,p[1],no[0],0,no[1],...tileUV(tile,u,vv),0.95,0,0];
      quad(F,v(a,y,0,0),v(c,y,1,0),v(c,heightC,1,(heightC-y)/FLM),v(a,heightA,0,(heightA-y)/FLM));
    }
  }
}

// 921~926동의 낮은 박공지붕(1212805430). 어긋난 두 토막은 오목한 두 꼭짓점을 이어 나누고 토막마다 긴 쪽으로 용마루를 둔다
function dormGables(F,Tm,P,y){
  const sign=Math.sign(area(P)),dents=P.map((_,i)=>i).filter(i=>{
    const a=P[(i+P.length-1)%P.length],b=P[i],c=P[(i+1)%P.length];
    return ((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))*sign<-.5;
  });
  const [i,j]=dents,parts=dents.length===2?[P.slice(i,j+1),[...P.slice(j),...P.slice(0,i+1)]]:[P];
  for(const part of parts)familyRoof(F,Tm,part,y,{tile:TL.DRKb,roof:TR.DG,rise:1.9,eave:.45});
}

// OSM 외곽을 기준으로 사진 속 두 날개와 통로의 비율을 잡는다. 축은 실제 동의 장축에 맞춘다.
function facilityFrame(P,u,v){
  const dot=(p,d)=>p[0]*d[0]+p[1]*d[1];
  const U=P.map(p=>dot(p,u)),V=P.map(p=>dot(p,v)),lo=Math.min(...U),back=Math.min(...V);
  const w=Math.max(...U)-lo,d=Math.max(...V)-back;
  const at=(x,z)=>[(lo+x)*u[0]+(back+z)*v[0],(lo+x)*u[1]+(back+z)*v[1]];
  const rect=(x0,z0,x1,z1)=>[at(x0,z0),at(x1,z0),at(x1,z1),at(x0,z1)];
  return {at,rect,w,d,ry:Math.atan2(u[1],u[0]),u,v};
}
function letterFace(F,id,center,n,bottom,width,height){
  const upright=id==="57";
  const [u0,v0,u1,v1]=labels.slot(id,upright?height/width:width/height);
  const vertex=(t,y)=>{
    const dx=(t-.5)*width;
    return [center[0]+n[1]*dx+n[0]*.055,bottom+y*height,center[1]-n[0]*dx+n[1]*.055,
      n[0],0,n[1],u0+(upright?1-y:t)*(u1-u0),v0+(upright?t:y)*(v1-v0),1];
  };
  const batch=F.letters||(F.letters=Acc());
  quad(batch,vertex(0,0),vertex(1,0),vertex(1,1),vertex(0,1));
}
function facadeLettering(F,id,center,n,bottom){
  letterFace(F,id,center,n,bottom,...labelSize(id));
}
function facilityFace(F,a,c,n,lo,hi,tile,bays=1){
  if((c[0]-a[0])*n[1]-(c[1]-a[1])*n[0]<0)[a,c]=[c,a];
  if(tile===TL.CJ_SIGN||tile===TL.LOTTE_SIGN){
    const w=Math.hypot(c[0]-a[0],c[1]-a[1]),h=hi-lo,t=tile===TL.CJ_SIGN?.5:.59;
    const center=[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];
    if(tile===TL.CJ_SIGN)letterFace(F,"CJ",center,n,lo,w,h);
    else letterFace(F,"LOTTE",center,n,lo+h*.33,w*.48,h*.28);
  }
  const point=t=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];
  for(let k=0;k<bays;k++)cellQuad(F,point(k/bays),point((k+1)/bays),[lo,lo],hi,n,tile,CELL++%4000,32,lo,lo,[0,0],1);
}
// The residence's east frontage is a parking podium below a set-back dormitory.
// Keep the two vehicle lanes clear to the visible back wall under the tower.
function parkingPortal917(F,Tm,g){
  const {front,back,centre,north,south,road,floor}=g;
  const base=floor(front,centre),opening=base+4.45,roof=base+6.30;
  const block=(x,z,lo,w,h,d,r,k=1)=>boxT(Tm,[x,z],lo,w,h,d,0,r,k);
  const panel=(x,z1,z2,y0,y1,tile,bays=1)=>facilityFace(F,[x,z1],[x,z2],[1,0],y0,y1,tile,bays);
  const darkFace=(x,lo,hi,shade)=>{
    const v=(z,y)=>[x,y,z,1,0,0,...trimUV(TR.BK,.5,.5),shade];
    quad(Tm,v(south,lo),v(north,lo),v(north,hi),v(south,hi));
  };
  // A dark polished-stone lintel below the pale-brown brick fascia, followed
  // by a low terrace railing in front of the set-back residential floors.
  block((back+front)/2,(south+north)/2,opening,front-back,.22,south-north,TR.DG,.66);
  block(front-.24,(south+north)/2,opening,.55,.53,south-north,TR.BK,.83);
  darkFace(front+.037,opening,opening+.53,.18);
  panel(front,north,south,opening+.53,roof,TL.BTL_BLANK,12);
  for(const [z,normal] of [[north,-1],[south,1]]){
    facilityFace(F,[back,z],[front,z],[0,normal],base-.95,roof,TL.GLOBAL_BLANK,3);
  }
  block((front+back)/2,(south+north)/2,roof-.11,front-back,.15,south-north,TR.RF);
  block(front-.17,(north+south)/2,roof+.80,.046,.055,south-north,TR.DG);
  block(front-.17,(north+south)/2,roof+.34,.035,.037,south-north,TR.DG);
  for(let z=north+.12;z<south;z+=.62)block(front-.17,z,roof+.03,.035,.80,.035,TR.DG);
  // The parking lanes have a central ticket island. The adjoining shaded
  // parking bays have square white columns at both the fascia and rear row.
  for(const z of [north+.35,centre-9.35,centre-6.5,centre-4.02,centre+4.02,centre+7.14,centre+10.28,south-.36]){
    for(const x of [front-.23,back+2.05]){
      const y=floor(x,z)-.30;
      block(x,z,y,.59,opening-y,.69,TR.W,x>front-1?.99:.68);
    }
  }
  darkFace(back,base-1,opening,.18);
  for(const z of [centre-g.half,centre+g.half]){
    const y=floor(front,z)-.19;
    block((front+back)/2,z,y,front-back,1.28,.18,TR.W,.73);
  }
  for(const z of [north+.25,south-.25])block((back+front)/2,z,base-.82,front-back,opening-base+.82,.42,TR.DG,.68);
  for(const sign of [[centre+2.15,"917-OUT",1.40],[centre+.12,"917-P",.49],[centre-2.05,"917-IN",1.05]]){
    letterFace(F,sign[1],[front+.055,sign[0]],[1,0],opening+.055,sign[2],.42);
  }
  function pavement(x1,x2,za,zb,zc,zd,color,raise,shade=1){
    const vertex=(x,z)=>[x,floor(x,z)+raise,z,-.055,.997,-.02,...trimUV(color,(x*.17)%1,(Math.abs(z)*.17)%1),shade];
    quad(Tm,vertex(x1,za),vertex(x1,zb),vertex(x2,zd),vertex(x2,zc));
  }
  pavement(back,front,north,south,north,south,TR.DG,.002,.70);
  for(let x=front;x<road;x+=1){
    const x2=Math.min(road,x+1),a=g.halfWidth(x),c=g.halfWidth(x2);
    pavement(x,x2,centre-a,centre+a,centre-c,centre+c,TR.RF,.002,.87);
    for(const side of [-1,1]){
      const z=centre+side*a,zz=centre+side*c;
      pavement(x,x2,z-.075,z+.075,zz-.075,zz+.075,TR.YE,.014);
    }
  }
  // Narrow paved shoulders meet the curved mouth. Their outer edges follow
  // the same neighbouring footway surface the game uses for pedestrians.
  for(const side of [-1,1]){
    for(let x=front;x<road;x+=.75){
      const x2=Math.min(road,x+.75);
      const p=(a,offset,material)=>{
        const z=centre+side*(g.halfWidth(a)+offset);
        const y=g.shoulder(a,z);
        return [a,y,z,0,1,0,...trimUV(material,(a*.4)%1,(Math.abs(z)*.4)%1),.90];
      };
      for(const [a,b] of [[0,.17],[.17,1.4]]){
        const tile=a===0?TR.LG:TR.RB;
        quad(Tm,p(x,a,tile),p(x,b,tile),p(x2,b,tile),p(x2,a,tile));
      }
    }
    const kerb=centre+side*(g.half+.09);
    for(let i=0;i<8;i++){
      const x=front-4.0+i*.5;
      block(x,kerb,floor(x,kerb),.50,.20,.19,i%2?TR.BK:TR.YE);
    }
  }
  const islandX=front-2.1,islandY=floor(islandX,centre),bar=base+2.88;
  block(islandX,centre,islandY-.045,3.15,.23,.57,TR.LG);
  for(let i=0;i<6;i++)block(front-.66,centre-.22+i*.09,islandY+.03,.18,.16,.09,i%2?TR.BK:TR.YE);
  for(const x of [front-1.34,front-2.90]){
    block(x,centre,islandY+.17,.35,1.08,.36,TR.LG);
    block(x+.19,centre,islandY+.70,.036,.43,.29,TR.DG);
  }
  // The restriction bar hangs above both lanes. The lifting arms are raised
  // so an arriving player can pass without walking through a closed gate.
  block(front-.78,centre,bar,.09,.12,6.55,TR.CR);
  for(let i=-3;i<=3;i++)block(front-.72,centre+i*.91,bar,.045,.12,.37,TR.YE);
  for(const side of [-1,1]){
    block(front-.78,centre+side*2.88,bar+.12,.025,opening-bar-.12,.025,TR.DG);
    const x=side<0?front-1.34:front-2.90,z=centre+side*.22;
    block(x,z,islandY+1.11,.08,1.65,.07,TR.W);
    for(let j=0;j<3;j++)block(x+.046,z,islandY+1.19+j*.53,.014,.22,.07,TR.RB);
  }
}

// Square recessed bays with individual rails above the parking terrace.
function parkingBalcony917(F,Tm,e,k,count,base,fh){
  const width=e.L/count,n=e.n,ry=Math.atan2(e.c[1]-e.a[1],e.c[0]-e.a[0]);
  const at=(u,d)=>[e.a[0]+(e.c[0]-e.a[0])*(u+k)/count+n[0]*d,e.a[1]+(e.c[1]-e.a[1])*(u+k)/count+n[1]*d];
  const lo=base+.66,hi=base+fh-.27,blank=TL.GLOBAL_BLANK;
  facilityFace(F,at(0,0),at(1,0),n,base,lo,blank);
  facilityFace(F,at(0,0),at(1,0),n,hi,base+fh,blank);
  for(const [a,b] of [[0,.11],[.89,1]])facilityFace(F,at(a,0),at(b,0),n,lo,hi,blank);
  facilityFace(F,at(.11,-.69),at(.89,-.69),n,lo,hi,GLASS_START+2);
  for(const u of [.11,.89])boxT(Tm,at(u,-.34),lo,.07,hi-lo,.70,ry,TR.BE,.82);
  for(const h of [lo,hi-.06])boxT(Tm,at(.5,-.34),h,.78*width,.07,.70,ry,TR.BE,.82);
  boxT(Tm,at(.5,-.055),lo+.68,.78*width,.046,.04,ry,TR.DG);
  for(let i=0;i<=8;i++)boxT(Tm,at(.12+i*.095,-.055),lo,.029,.70,.034,ry,TR.DG);
}

// 906 graduate residence: north balcony stack, west number, and recessed courtyard.


// 150동 운동장 쪽 좁은 단부. 서울대 지도 정면과 입학본부 문패 근접 사진.

// 중정이 아닌 두 부분의 결합: 동쪽 부채꼴 강의실과 서쪽의 길고 투명한 강의동.
// 설계자 설명과 준공 사진 https://m.ancbook.com/contents/anc/2003/06/2003060301137.htm
function powerPlant68(F,Tm,P,y,S){
  const fh=S.fh,top=y+fh*S.fl;
  const count=walls(F,P,y,0,S.fl,fh,()=>TL.REDb,{bay:4.1});
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
    if(len<3)continue;
    const n=outN(a,c,P),ry=Math.atan2(dz,dx);
    const at=(u,offset)=>[a[0]+dx*u+n[0]*offset,a[1]+dz*u+n[1]*offset];
    const bays=Math.max(1,Math.round(len/8.4)),wide=len/bays;
    for(const level of [y+.05,y+fh-.25,top-.85])boxT(Tm,at(.5,.18),level,len,.83,.45,ry,TR.LG);
    for(let k=0;k<=bays;k++)boxT(Tm,at(k/bays,.20),y,.43,top-y,.48,ry,TR.LG);
    // The south grass bank looks onto two bands of closely spaced ventilation grilles.
    if(n[0]<-.25&&n[1]>.62){
      for(let k=0;k<bays;k++)for(let f=0;f<2;f++){
        const base=y+f*fh+.86,center=(k+.5)/bays;
        boxT(Tm,at(center,.055),base,wide-.48,2.05,.12,ry,TR.BK,.55);
        for(let j=1;j<35;j++){
          const u=(k+j/35)/bays;
          const vertex=(side,y)=>{const q=at(u+side*.029/len,.17);return [q[0],y,q[1],n[0],0,n[1],...trimUV(TR.LG,.5,.5),.68];};
          quad(Tm,vertex(-1,base),vertex(1,base),vertex(1,base+2.05),vertex(-1,base+2.05));
        }
        boxT(Tm,at(center,.18),base+.91,wide-.5,.075,.09,ry,TR.LG);
      }
    }
  }
  flat(Tm,P,top,TR.RF);ring(Tm,P,.12,top-.18,top+.28,TR.LG,top+.03);
  const chimney=edgeFacing(P,[-.80,-.60]),q=[(chimney.a[0]+chimney.c[0])/2-chimney.n[0]*1.85,(chimney.a[1]+chimney.c[1])/2-chimney.n[1]*1.85];
  cylinder(F,Tm,q,1.45,top,top+6,TL.MTLb,TR.LG);
  return {top:top+.28,count};
}

// 85동. H자 외곽 안의 두 날개와 중앙 연결부를 분리한다. 공식 지도 중정사진과
// 2026년 남쪽 계단 촬영에서 보이는 높이 차. 개별 날개 층수는 외관 비례 추정.

// 920 후생관. 남서 보행로 사진의 꺾인 벽돌 현관 두 면과 사이에 물러난 통유리.
function welfareHall(F,Tm,P,base,S){
  const a=[695.4,-204.2],c=[708.5,-195],l=Math.hypot(c[0]-a[0],c[1]-a[1]);
  const u=[(c[0]-a[0])/l,(c[1]-a[1])/l],n=[-u[1],u[0]];
  const at=(t,v)=>[a[0]+u[0]*l*t+n[0]*v,a[1]+u[1]*l*t+n[1]*v];
  const y=Math.max(base,gh(...at(.50,1.35))+.14),top=y+2*S.fh+.70;
  if(window.EastRoadDetails)EastRoadDetails.welfare={a,u,n,l,y};
  const polygon=[at(1,.05),at(.94,.36),at(.72,.56),at(.68,-1.85),at(.34,-1.85),
    at(.30,.56),at(.06,.36),at(0,.05), ...P.filter(p=>Math.hypot(p[0]-a[0],p[1]-a[1])>.3&&Math.hypot(p[0]-c[0],p[1]-c[1])>.3)];
  let count=walls(F,polygon,y,-2,2,S.fh,(e,k,nb,f)=>{
    if(e.i===3)return TL.GTE;
    if(e.i<7)return (e.i===1||e.i===5)?TL.WELFARE:TL.BRNb;
    return e.L>4&&k%3!==2?TL.BRN:TL.BRNb;
  },{bay:3.8});
  const plaqueWall=[polygon[5],polygon[6]],plaqueNormal=outN(...plaqueWall,polygon);
  facadeLettering(F,"920",[(plaqueWall[0][0]+plaqueWall[1][0])/2,(plaqueWall[0][1]+plaqueWall[1][1])/2],plaqueNormal,y+2.55);
  // 등 뒤 네 층 전체가 보이며, 고지대 출입로 쪽에는 두 층과 높은 파라펫이 드러난다.
  walls(F,polygon,y+2*S.fh,0,1,top-y-2*S.fh,()=>TL.BRNb);
  ring(Tm,polygon,.04,top-.09,top,TR.BR,top-.16);
  flat(Tm,polygon,top-.13,TR.LG);
  const ry=Math.atan2(u[1],u[0]),width=l*.34;
  boxT(Tm,at(.51,-1.05),y+S.fh-.23,width+.24,.12,1.8,ry,TR.RB);
  for(const t of [.37,.65])boxT(Tm,at(t,-.18),y+S.fh-.27,.07,.14,1.7,ry,TR.RB);
  for(let step=0;step<3;step++)boxT(Tm,at(.51,-.16+.36*step),y-.20*(step+1),width+1.6,.20,.48,ry,TR.LG);
  // 2026년 남쪽 보행로에서 본 다각형 홀, 얕은 모임지붕과 검은 외부계단.
  const south=[[708.5,-195],[711,-193.3],[721.7,-192.9],[725.1,-197.5],[725.9,-205.7],[722,-212],[713,-212],[708,-206]];
  const west=[[690.8,-220.2],[693.4,-223.8],[704.2,-224.6],[708.1,-221.9],[710.8,-214],[707.8,-207.8],[700,-206.4],[693.1,-211.1]];
  for(const roof of [south,west])hipRoof(Tm,roof,top,.03,5.5,1.7,TR.BR);
  const yDeck=y+S.fh;
  boxT(Tm,[717.5,-192.5],yDeck-.25,3,.22,1.36,.038,TR.DG);
  for(let step=0;step<16;step++){
    const x=718.9+.33*step,h=yDeck-S.fh*step/15;
    boxT(Tm,[x,-191.83],h-.15,.39,.15,1.1,0,TR.DG);
    boxT(Tm,[x,-191.30],h+.86,.37,.06,.07,0,TR.DG);
    if(step%3===0)boxT(Tm,[x,-191.30],h,.055,.88,.055,0,TR.DG);
  }
  return {top:top+1.7,count};
}
// Face coordinates run towards the viewer's right. The lip, sidewalls and back
// of a loggia are part of the same mesh, so they remain visible at every LOD.
function streetFacade(F,Tm,a,c,n){
  if((c[0]-a[0])*n[1]-(c[1]-a[1])*n[0]<0)[a,c]=[c,a];
  const w=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/w,uz=(c[1]-a[1])/w;
  const yaw=Math.atan2(uz,ux),at=(u,d=0)=>[a[0]+ux*u+n[0]*d,a[1]+uz*u+n[1]*d];
  const panel=(l,r,y,h,d,tile,bays=1)=>facilityFace(F,at(l,d),at(r,d),n,y,y+h,tile,bays);
  const slab=(l,r,d0,d1,y,h,trim)=>boxT(Tm,at((l+r)/2,(d0+d1)/2),y,r-l,h,d1-d0,yaw,trim);
  function rail(l,r,y,d){
    for(const h of [.42,.90])slab(l,r,d-.023,d+.023,y+h,.045,TR.DG);
    const posts=Math.ceil((r-l)/1.2);
    for(let i=0;i<=posts;i++){
      const x=l+(r-l)*i/posts;
      slab(x-.025,x+.025,d-.023,d+.023,y,.92,TR.DG);
    }
  }
  return {w,at,panel,slab,rail};
}

function roundPost(Tm,p,r,bottom,top,trim){
  const segments=12;
  const vertex=(i,y)=>{const a=i*2*Math.PI/segments,nx=Math.cos(a),nz=Math.sin(a);
    return [p[0]+r*nx,y,p[1]+r*nz,nx,0,nz,...trimUV(trim,i/segments,y===top?1:0),1];};
  for(let i=0;i<segments;i++)quad(Tm,vertex(i,bottom),vertex(i+1,bottom),vertex(i+1,top),vertex(i,top));
}
function* vetParkingWing(F,Tm,P,base,top,fh){
  const portals=[],posts=[];
  let floorAt;
  for(const i of [1,2,3]){
    yield;
    const {a,c,n}=surveyEdge(P,i),face=streetFacade(F,Tm,a,c,n),{w,at,panel,slab}=face;
    const grade=(u,d)=>gh(...at(u,d)),wide=i===1,front=i===2;
    const soffit=base+fh-.25,bottom=Math.min(grade(.05*w,.3),grade(.5*w,1),grade(.95*w,.3),gh(149,-652))-1;
    if(i===3){
      // The solid charcoal stair end flanks the rising drive on its right.
      panel(0,w,bottom,soffit-bottom,0,TL.DGRb,Math.ceil(w/3.3));
    }else{
      const depth=4.8,door=at(w*.38,0),toe=[door[0]+1.25,door[1]+17.6];
      const curb=gh(...toe)+.11,garageFloor=wide?base-2.62:curb+2.45;
      const floor=(u,d)=>garageFloor+(curb-garageFloor)*clamp(d/12,0,1);
      panel(0,w,garageFloor-.20,soffit-garageFloor+.22,-depth,TL.DGRb,Math.ceil(w/3.6));
      slab(0,w,-depth,0,soffit-.19,.2,TR.LG);
      if(wide){
        // The solid lower retaining wall and parking stripes are below the open deck.
        panel(0,w,bottom,garageFloor-bottom,.02,TL.BEIb,Math.ceil(w/4));
        slab(0,w,-depth,.1,garageFloor-.20,.20,TR.CR);
        surveyPaving(Tm,(u,t)=>at(u,t*(1+.38*Math.abs(u/w-.48)*2)),.1,w-.1,.08,14.6,TR.RF);
        for(let u=2;u+1<w;u+=2.65)surveyPaving(Tm,at,u,u+.085,1.35,6.65,TR.W,.068);
      }else{
        const l=.19*w,r=.57*w,far=12;
        // The ramp runs diagonally down to the south service lane.
        const ramp=(u,d)=>{
          if(d<=0)return at(u,d);
          const p=at(u,0),s=(u-l)/(r-l)-.5,t=d/far;
          return [p[0]*(1-t)+(toe[0]+8.2*s)*t,p[1]*(1-t)+(toe[1]-.68*s)*t];
        };
        surveyPaving(Tm,(u,d)=>at(u+.79*d,d),0,w,0,15.3,TR.RF);
        // 오름길 어귀만 넓다. 남쪽은 찻길(survey-data 의 748번) 바로 옆이 자연석과 단풍 비탈이다(로드뷰 1212902623)
        surveyPaving(Tm,(u,d)=>[152.6+.371*u+.928*d,-651.8+.928*u-.371*d],0,9,1,7.35,TR.RF,.095);
        for(const [u0,u1] of [[0,l],[r,w]])panel(u0,u1,bottom,soffit-bottom,0,TL.DGRb,2);
        const v=(u,d)=>{const p=ramp(u,d);return [p[0],floor(u,d),p[1],0,1,0,...trimUV(TR.LG,.5,.5),.94];};
        quad(Tm,v(l,-depth),v(r,-depth),v(r,0),v(l,0));
        const rampFaces=[[v(l,0),v(r,0),v(l,far)],[v(l,far),v(r,0),v(r,far)]];
        for(const points of rampFaces)tri(Tm,...points);
        for(const u of [l,r]){
          const wall=(d,h)=>{const p=ramp(u,d);return [p[0],h,p[1],n[0],0,n[1],...trimUV(TR.DG,.5,.5),.87];};
          quad(Tm,wall(0,bottom),wall(far,bottom),wall(far,floor(u,far)+.42),wall(0,garageFloor+.42));
          surveyRail(Tm,ramp(u,0),ramp(u,far),garageFloor+.42,floor(u,far)+.42,.085,TR.LG);
        }
        floorAt=(x,z)=>{const [u,d]=facadeCoordinates(at,x,z);
          if(d>=-depth&&d<=0&&u>=l&&u<=r)return garageFloor;
          for(const [a,b,c] of rampFaces){
            const bx=b[0]-a[0],bz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2],den=bx*cz-bz*cx;
            const dx=x-a[0],dz=z-a[2],j=(dx*cz-dz*cx)/den,k=(bx*dz-bz*dx)/den;
            if(j>=0&&k>=0&&j+k<=1)return a[1]+j*(b[1]-a[1])+k*(c[1]-a[1]);
          }
          return null;};
        portals.push((x,z,pad)=>{const [u,d]=facadeCoordinates(at,x,z);return u>l+pad&&u<r-pad&&d> -depth+.14+pad&&d<.55;});
      }
      const units=wide?6:3;
      for(let k=0;k<units;k++){
        const u=(k+.3)*w/units,p=at(u,-.21);
        if(front&&u>.20*w&&u<.64*w)continue;
        const foot=wide?grade(u,0)-.22:garageFloor-.15;
        roundPost(Tm,p,.37,foot,soffit,TR.LG);posts.push(p);
      }
    }
    // Two-storey dark red bays with glazing behind the brick piers and a white belt.
    const brickTop=top-fh+.14,bays=Math.max(2,Math.round(w/4.6));
    for(let f=0;f<2;f++){
      const y=soffit+f*(brickTop-soffit)/2;
      policyWindows(F,Tm,face,n,0,w,y,(brickTop-soffit)/2,bays,TL.REDb,
        {width:.55,sill:.21,head:(brickTop-soffit)/2-.38,depth:.31,verticals:[.5],horizontals:[]});
    }
    slab(0,w,-.08,.26,soffit-.08,.39,TR.CR);
    panel(0,w,brickTop,top-brickTop,0,TL.MTLb,bays);
  }
  return {floorAt,walkThrough:(x,z,pad=0)=>portals.some(test=>test(x,z,pad))&&posts.every(p=>Math.hypot(p[0]-x,p[1]-z)>.37+pad)};
}
function* biotechHall(F,Tm,P,min,S){
  const b=windowBuilding,front=surveyEdge(P,1),base=gh((front.a[0]+front.c[0])/2+front.n[0],(front.a[1]+front.c[1])/2+front.n[1])+.14;
  const h=S.fh,top=base+h*S.fl,projected=offsetRaw(P,-1.16),openings=[],posts=[];
  const light=TL.STNb;let windowCount=0;
  for(let i=0;i<P.length;i++){
    const {a,c,n}=surveyEdge(P,i),face=streetFacade(F,Tm,a,c,n),{w,at,panel,slab}=face;
    const street=i===1||i===2,end=i===0,court=i===5||i===6||i===7;
    const bays=Math.max(1,Math.round(w/4.25)),rear=street?3.45:end?2.65:1.95;
    const ground=(u,d)=>gh(...at(u,d));
    const l=end?w*.67:0,r=w,foot=Math.min(min,ground(w*.5,1))-.50;
    const first=court?2:1,entryHead=base+first*h;windowCount+=bays*(S.fl-first);
    if(end)panel(0,l,foot,entryHead-foot,.01,light,Math.max(1,Math.floor(l/3.3)));
    if(street||end||court){
      panel(l,r,foot,entryHead-foot,-rear,TL.STO,Math.max(1,Math.round((r-l)/3.1)));
      slab(l,r,-rear,.02,entryHead-.19,.19,TR.RF);
      openings.push((x,z,pad)=>{const [u,d]=facadeCoordinates(at,x,z);return u>l+.12+pad&&u<r-.12-pad&&d> -rear+.12+pad&&d<.55;});
      if(end)slab(l-.09,l+.07,-rear,.01,foot,entryHead-foot,TR.BE);
      const units=Math.max(1,Math.round((r-l)/7.4));
      for(let j=0;j<units;j++){
        const u=end?w*.92:l+(r-l)*(j+.35)/units,p=at(u,-.30),y=ground(u,-.30)-.25;
        roundPost(Tm,p,.34,y,entryHead,TR.CR);posts.push(p);
      }
      surveyPaving(Tm,at,l+.13,r-.13,-rear+.08,street?2.85:1.25,TR.LG);
    }else panel(0,w,foot,entryHead-foot,.01,light,bays);
    for(let f=first;f<S.fl;f++){
      yield;
      const y=base+f*h;
      if(street&&f===1){
        const j=(i+1)%P.length,face2=streetFacade(F,Tm,projected[i],projected[j],n);
        face2.panel(0,face2.w,y,h,0,GLASS_START+2);
        const units=Math.max(2,Math.round(face2.w/2.08));
        for(let k=0;k<=units;k++)face2.slab(face2.w*k/units-.044,face2.w*k/units+.044,0,.12,y,h,TR.DG);
        for(let k=0;k<units;k++){
          const l=face2.w*k/units,r=face2.w*(k+1)/units;
          face2.slab(l,r,-.08,.22,y+h*.62,.09,TR.LG);
          if(k%2===0)face2.slab(l,r,-.07,.16,y+h*.62+.10,.16,TR.DG);
        }
        for(const dy of [0,.42,h-.44,h-.13])face2.slab(0,face2.w,-.06,.18,y+dy,.13,TR.DG);
        const vertices=[P[i],P[j],projected[j],projected[i]];
        flat(Tm,vertices,y,TR.DG,.89,[],true);flat(Tm,vertices,y+h,TR.DG);
        // Close the ends of the projecting window band where it meets a stone elevation.
        if(i===1||i===2){
          const atEnd=i===1?0:1,pt=atEnd?j:i,retNormal=surveyEdge(P,atEnd?3:0).n;
          facilityFace(F,P[pt],projected[pt],retNormal,y,y+h,TL.GCL);
        }
      }else if(end&&f===1){
        const turn=.51*w;
        panel(0,turn,y,h,0,light,Math.max(1,Math.round(turn/4)));
        facadeGlass(F,Tm,face,turn,w,y+.12,y+h-.09,1.16,Math.ceil((w-turn)/2.1));
        slab(turn,w,-.06,1.18,y-.07,.22,TR.DG);
        slab(turn-.12,turn+.02,-.06,1.18,y,h,TR.DG);
      }else if(street&&f===2){
        panel(0,w,y,h,-3.25,TL.DGRb,bays);
        slab(0,w,-3.25,.10,y+h-.25,.25,TR.CR);
        slab(0,w,-3.25,.10,y,.17,TR.LG);
        const units=Math.max(1,Math.round(w/7.4));
        for(let j=0;j<units;j++)roundPost(Tm,at((j+.35)*w/units,-.44),.32,y,y+h,TR.CR);
        face.rail(.2,w-.2,y+.15,-.68);
      }else if(street&&i===1){
        facadeGlass(F,Tm,face,0,w,y+.15,y+h-.13,-.12,bays*2);
        slab(0,w,-.16,.36,y-.07,.29,TR.LG);
        for(let j=0;j<=bays;j++)slab(j*w/bays-.095,j*w/bays+.095,-.17,.27,y,h,TR.LG);
      }else if(court||i===2||end){
        // The northern court has opaque stone walls and separate apartment-width openings.
        const width=end?.28:i===2?.31:.62;
        policyWindows(F,Tm,face,n,0,w,y,h,bays,light,{width,sill:1.12,head:h-.72,depth:.25,verticals:[.5],horizontals:[]});
      }else panel(0,w,y,h,0,TL.MTL,bays);
    }
  }
  yield;
  // Paved northern passage descends from the wooded lane between two retaining walls.
  const approach=(u,d)=>[272.45+.434*u+.901*d,-596.07+.901*u-.434*d];
  surveyPaving(Tm,approach,0,19.8,-1.45,1.45,TR.BE);
  API.biotechWallAt=(x,z,pad=0)=>{
    const dx=x-272.45,dz=z+596.07,u=.434*dx+.901*dz,d=.901*dx-.434*dz;
    return u>=-pad&&u<=19.8+pad&&Math.abs(d-1.56)<=.10+pad?b:null;
  };
  for(let i=0;i<10;i++){
    const p=approach(1.98*i,1.56),q=approach(1.98*(i+1),1.56);
    const y=gh(...p),z=gh(...q),capA=y+1.07,capB=z+1.07;
    const v=(point,h)=>[point[0],h,point[1],-.901,0,.434,...tileUV(TL.STNb,i%2,h===capA||h===capB?1:0),.88,0,0];
    quad(F,v(p,y-.15),v(q,z-.15),v(q,capB),v(p,capA));
    surveyRail(Tm,p,q,capA,capB,.095,TR.LG);
  }
  flat(Tm,P,top,TR.RF);ring(Tm,P,.18,top-.12,top+.35,TR.CR,top+.09);
  b.walkThrough=(x,z,pad=0)=>openings.some(isOpen=>isOpen(x,z,pad))&&posts.every(p=>Math.hypot(p[0]-x,p[1]-z)>.34+pad);
  return {top:top+.35,count:windowCount};
}

function* companionHospital(F,Tm,P,base,top,fh){
  const head=edgeFacing(P,[-.77,-.64]),yard=edgeFacing(P,[.58,-.81]);
  const point=(e,u,d)=>[e.a[0]+(e.c[0]-e.a[0])*u+e.n[0]*d,e.a[1]+(e.c[1]-e.a[1])*u+e.n[1]*d];
  const angle=e=>Math.atan2(e.c[1]-e.a[1],e.c[0]-e.a[0]);
  const lengthBar=(e,l,r,d,y,h,depth,material)=>boxT(Tm,point(e,(l+r)/2,d),y,(r-l)*e.L,h,depth,angle(e),material,.98);
  for(const [face,l,r] of [[head,0,1],[yard,.57,1]]){
    const start=base+.45*fh,end=top-fh+.14,count=Math.round((r-l)*face.L/1.03);
    for(let i=0;i<=count;i++){
      const u=l+(r-l)*i/count;boxT(Tm,point(face,u,.22),start,.10,end-start,.52,angle(face),TR.W,1);
    }
    lengthBar(face,l,r,.14,end,.54,.37,TR.DG);
    lengthBar(face,l,r,.23,start-.26,.32,.62,TR.LG);
    for(const f of [1,2])lengthBar(face,l,r,.035,base+fh*f,.085,.15,TR.LG);
  }
  // The brick volume spans two floors but has a single row of tall, recessed
  // apertures. All glazed panels share the same masonry head and sill levels.
  const parking=yield* vetParkingWing(F,Tm,P,base,top,fh);
  yield;
  const bays=Math.max(1,Math.round(yard.L/BAYM)),brickEnd=Math.ceil(bays*.57-.5)/bays;
  const lo=base+fh,hi=top-fh,winLow=lo+.62,winHigh=hi-.72;
  const brick=(a,b,y,h)=>facilityFace(F,point(yard,a,.025),point(yard,b,.025),yard.n,y,h,TL.REDb,Math.max(1,Math.round((b-a)*yard.L/BAYM)));
  brick(0,brickEnd,lo,winLow);brick(0,brickEnd,winHigh,hi);
  const direction=[(yard.c[0]-yard.a[0])/yard.L,(yard.c[1]-yard.a[1])/yard.L];
  let left=0;
  for(let i=0;i<7;i++){
    const middle=brickEnd*(i+.5)/7,half=.52/yard.L;
    brick(left,middle-half,winLow,winHigh);left=middle+half;
    const emit=(kind,vs,n)=>{
      const normal=[n[0]*direction[0]+n[2]*yard.n[0],n[1],n[0]*direction[1]+n[2]*yard.n[1]];
      const corners=vs.map(([x,y,z],j)=>{
        const p=point(yard,middle+x/yard.L,.028+z),u=j===1||j===2?1:0,v=j>1?1:0;
        return kind==='glass'?[p[0],y,p[1],...normal,...tileUV(GLASS_START,u,v),.74,0,0]:[p[0],y,p[1],...normal,...trimUV(kind==='reveal'?TR.RB:TR.DG,u,v),.93];
      });quad(kind==='glass'?F:Tm,...corners);
    };
    window.FacadeOpening.write(emit,{left:-.52,right:.52,bottom:winLow,top:winHigh,depth:.36,frame:.055,horizontals:[.68]});
  }
  brick(left,brickEnd,winLow,winHigh);
  yield;
  // The parking court follows the slope toward the older hospital. Sample its
  // surface so the markings lie on the walkable grade at both ends.
  const surface=(p)=>window.Roads?.surfaceH?.(...p)??gh(...p);
  const paving=(a,b,d,e,material,lift)=>{
    const uv=trimUV(material,.5,.5),vertex=(t,off)=>{const p=point(yard,t,off);return [p[0],surface(p)+lift,p[1],0,1,0,...uv,.88];};
    quad(Tm,vertex(a,d),vertex(b,d),vertex(b,e),vertex(a,e));
  };
  for(let i=0;i<20;i++)for(let j=0;j<7;j++)paving(i/20,(i+1)/20,j*1.3,Math.min(9,(j+1)*1.3),TR.RF,.075);
  for(let i=0;i<=9;i++)for(let j=0;j<4;j++)paving(.58+i*.04,.58+i*.04+.085/yard.L,3.4+j*1.20,4.6+j*1.2,TR.W,.102);
  // The courtyard is a storey above the low side of the parking wing.
  // Set the entrance on this side of the slope without moving the roof.
  const door=point(yard,.47,.38),floor=surface(door)+.08;
  const ledge=Math.max(base+fh-.16,floor+3.10);
  const gate=streetFacade(F,Tm,yard.a,yard.c,yard.n),centre=yard.L*.47;
  const {slab}=gate;
  facadeGlass(F,Tm,gate,centre-3.78,centre+3.78,floor-.28,ledge,.14,6);
  // Two sliding leaves flank the centre line. The road comes up to the glass.
  for(const side of [-1,1]){
    const u=centre+side*1.26;
    slab(u-.05,u+.05,.22,.36,floor-.22,2.62,TR.DG);
    const grip=centre+side*.115;
    slab(grip-.022,grip+.022,.24,.31,floor+.79,.61,TR.LG);
  }
  slab(centre-1.35,centre+1.35,.22,.39,floor+2.34,.13,TR.DG);
  for(const u of [centre-3.78,centre+3.78]){
    slab(u-.10,u+.10,.02,.42,floor-.30,ledge-floor+.33,TR.LG);
  }
  lengthBar(yard,.355,.611,1.6,ledge,.28,3.5,TR.LG);
  lengthBar(yard,.353,.615,3.27,ledge-.04,.15,.17,TR.DG);
  slab(centre-1.31,centre+1.31,3.34,3.49,ledge-.12,.59,TR.LG);
  letterFace(F,"80",point(yard,.47,3.49),yard.n,ledge-.055,2.44,.48);
  lengthBar(yard,0,.57,.24,top-.10,.28,.66,TR.LG);
  yield;
  // The glass end's gridded canopy projects on all three exposed sides.
  const roof=top+1.38,depth=13,extension=2.15;
  for(const d of [extension,-depth])lengthBar(head,-.080,1.080,d,roof,.17,.16,TR.W);
  for(let j=0;j<=12;j++)lengthBar(head,-.080,1.080,extension-(depth+extension)*j/12,roof-.025,.095,.085,TR.W);
  for(let i=0;i<=28;i++){
    const t=-.08+1.16*i/28;
    boxT(Tm,point(head,t,(extension-depth)/2),roof-.07,.075,.105,depth+extension,angle(head),TR.W,1);
  }
  for(const t of [-.08,1.08])boxT(Tm,point(head,t,(extension-depth)/2),roof-.08,.15,.21,depth+extension,angle(head),TR.W,1);
  for(const t of [.06,.50,.94])for(const d of [-.58,-depth+.60]){
    boxT(Tm,point(head,t,d),top+.20,.16,roof-top-.15,.16,angle(head),TR.W,1);
  }
  // Activate the ramp height and the openings together, after the last yield.
  if(parking.floorAt)API.vetParkingFloor=parking.floorAt;
  windowBuilding.walkThrough=parking.walkThrough;
  return roof+.17;
}

// North court, campus-map elevation and the public graduate school's September 2025 street view.
// Recessed windows share the same masonry perimeter, glass plane and aluminium
// reveal at every viewing distance. Width, sill and glazing vary by elevation.
function policyWindows(F,Tm,side,n,l,r,y,h,bays,wall,opt={}){
  const w=(r-l)/bays,opening=w*(opt.width??.70),sill=opt.sill??.85,head=opt.head??h-.45;
  const o=side.at(0),p=side.at(1),ux=p[0]-o[0],uz=p[1]-o[1];
  for(let j=0;j<bays;j++){
    const x0=l+w*j,id=CELL++%4000;
    const emit=(kind,verts,normal)=>{
      const face=kind==="wall"||kind==="glass",texture=kind==="glass"?(opt.glass??GLASS_START+3):wall;
      const nn=[ux*normal[0]+n[0]*normal[2],normal[1],uz*normal[0]+n[1]*normal[2]];
      const points=verts.map(([x,dy,d])=>{
        const pt=side.at(x+x0,d),uv=face?tileUV(texture,x/w,dy/h):trimUV(kind==="reveal"?TR.LG:opt.trim??TR.DG,.5,.5);
        return [pt[0],y+dy,pt[1],...nn,...uv,kind==="reveal"?.77:1,id+uv[0],32+uv[1]];
      });
      const from=F.c.length;
      quad(face?F:Tm,...points);
      if(kind==="glass"&&opt.tint)for(let i=from;i<F.c.length;i++)F.c[i]*=opt.tint[(i-from)%3];
    };
    const cut={left:opt.left??(w-opening)/2,right:opt.right??(w+opening)/2,bottom:sill,top:head,depth:opt.depth??.24,frame:.055,
      verticals:opt.verticals??[.5],horizontals:opt.horizontals??[.30],sillProjection:.075};
    window.FacadeOpening.surround(emit,w,h,cut);window.FacadeOpening.write(emit,cut);
  }
}

// 153 우정원. 카카오 로드뷰 2026-08 을 153동 앞 큰길과 체육문화교육연구동 마당 어귀에서 본 것.
// 밝은 화강석에 넓은 창, 좁은 창, 넓은 창이 한 조인 청록 유리 네 층, 같은 줄을 따라 파라펫에 뚫린 어두운 칸,
// 1층은 굵은 돌기둥 사이로 물러난 짙은 유리. 북쪽 끝은 71동 마당에서 본 민벽과 꺾인 유리 방이다.
// 높이와 남쪽 세 면, 동쪽 면, 북쪽 면은 화면에서 재고 비스듬히만 보인 서쪽과 북동쪽은 같은 간격으로 이었다.
function woojungHall(F,Tm,P,ground,S){
  const level=gh(108,-457.9)+.05,top=level+21.5,wall=TL.STNb,head=3.4,teal=[.62,1.06,1.02];
  const rows=[[3.4,8,5,7.2],[8,11.85,8.85,11],[11.85,15.6,12.65,14.85],[15.6,19.15,16.4,18.85],[19.15,21.5,19.5,20.6]];
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w,front=n[1]>.5,east=n[0]>.9;
    const low=Math.min(...[0,.25,.5,.75,1].map(t=>gh(...s.at(w*t))))-.6;
    if(low<level)s.panel(0,w,low,level-low,0,wall,Math.max(1,Math.round(w/3.6)));
    if(n[1]<-.85){// 북쪽 끝: 민벽에 가는 세로 유리 띠 둘, 가운데는 세 면으로 꺾여 나온 유리 방
      const storeys=[[0,3.4,.9,3.2],...rows.slice(0,4),[19.15,21.5]],strips=[.12,.81],bay=[[.29,0],[.36,.9],[.61,.9],[.68,0]].map(([t,d])=>s.at(w*t,d));
      const sides=[0,1,2].map(k=>streetFacade(F,Tm,bay[k],bay[k+1],outN(bay[k],bay[k+1],[...bay].reverse())));
      for(const [y0,y1,lo,hi] of storeys){
        const y=level+y0,h=y1-y0,glazed=lo!=null;
        for(const [l,r] of [[0,.10],[.19,.29],[.68,.79],[.88,1]])s.panel(l*w,r*w,y,h,0,wall);
        for(const t of strips){
          if(glazed)policyWindows(F,Tm,s,n,(t-.02)*w,(t+.07)*w,y,h,1,wall,{left:.02*w,right:.07*w,sill:.03,head:h-.03,depth:.16,glass:GLASS_START+1,tint:teal,trim:TR.LG,verticals:[],horizontals:[.33,.67]});
          else s.panel((t-.02)*w,(t+.07)*w,y,h,0,wall);
        }
        if(!glazed){s.panel(.29*w,.68*w,y,h,0,wall);continue;}
        sides.forEach((side,k)=>{const L=side.w;
          policyWindows(F,Tm,side,outN(bay[k],bay[k+1],[...bay].reverse()),0,L,y,h,1,wall,{left:.05,right:L-.05,sill:lo-y0,head:hi-y0,depth:.14,glass:GLASS_START+1,tint:teal,trim:TR.LG,verticals:k===1?[.25,.5,.75]:[.5],horizontals:[.22]});});
        count+=5;
      }
      flat(Tm,bay,level+19.15,TR.LG);flat(Tm,bay,level,TR.LG,.8,null,true);
      continue;
    }
    const even=Math.max(1,Math.round(w/3.8));
    const cols=w<10?[[.10,.36],[.42,.58],[.64,.90]].map(q=>q.map(t=>t*w))
      :east?[[.35,2.6],[3,4.6],[5,7.2],[8.9,11],[12.7,14.8],[16.4,18.5],[20.2,22.3]]
      :Array.from({length:even},(_,k)=>[(k+.5)*w/even-1.05,(k+.5)*w/even+1.05]);
    const seam=[0,...cols.slice(1).map((q,k)=>(cols[k][1]+q[0])/2),w];
    rows.forEach(([y0,y1,lo,hi],f)=>cols.forEach(([l,r],k)=>{
      const slot=f===4,wide=r-l>1.7;count++;
      policyWindows(F,Tm,s,n,seam[k],seam[k+1],level+y0,y1-y0,1,wall,{left:l-seam[k],right:r-seam[k],sill:lo-y0,head:hi-y0,
        depth:slot?.45:.2,glass:slot?TL.DGRb:GLASS_START+1,tint:slot?null:teal,trim:TR.LG,verticals:!slot&&wide?[[.5,0,.27]]:[],horizontals:slot?[]:[.27]});
    }));
    // 1층: 돌기둥 사이의 물러난 유리. 길 쪽 세 면은 깊은 현관
    const deep=front?2.4:.9,n0=Math.max(1,Math.round(w/7.6));
    const open=w<10?[[1.25,w-1.25]]:east?[[.5,5.4],[6.9,14.2],[15.6,w-.7]]:Array.from({length:n0},(_,k)=>[k*w/n0+.6,(k+1)*w/n0-.6]);
    [...open,[w]].forEach(([l,r],k)=>{
      const from=k?open[k-1][1]:0;
      s.panel(from,l,level,head,0,wall);s.slab(from+.01,l-.01,-deep,-.02,level,head,TR.LG);
      if(r==null)return;
      facilityFace(F,s.at(l-.1,-deep),s.at(r+.1,-deep),n,level,level+head,TL.STO,Math.max(1,Math.round((r-l)/3.2)));
      s.slab(l-.1,r+.1,-deep,0,level-.15,.15,TR.LG);s.slab(l-.1,r+.1,-deep,-.02,level+head-.12,.12,TR.LG);
    });
    if(n[1]>.95)for(const k of [0,1])s.slab(1.25,w-1.25,.5*k,.5*k+.5,level-.45-.15*k,.30,TR.LG);
    if(w<10&&n[0]*n[0]>.2)s.slab(w*(n[0]>0?.69:.31)-.28,w*(n[0]>0?.69:.31)+.28,-.75,-.04,level,head,TR.LG);
  }
  flat(Tm,P,top-1.1,TR.RF);ring(Tm,P,.03,top-.16,top,TR.LG,top-1.1);
  boxT(Tm,[106,-490.5],top-1.1,4.2,4.9,4.2,1.18,TR.LG);
  return {top,count};
}

// Roof and single-storey plan are visible between the Hoam bus loop and the
// hotel on the orthophoto. The glazed frontage looks onto the stopping area.

// 105 and its later wings are mapped as one long polygon. The 2013 wing fills
// its southern end. The 1991 hall keeps its original entrance and game card.
function geneticsFrame(){
  const origin=[199.8,871.1],dx=22.5,dz=13.6,w=Math.hypot(dx,dz),ux=dx/w,uz=dz/w;
  const at=(u,v)=>[origin[0]+u*ux-v*uz,origin[1]+u*uz+v*ux];
  const coordinates=(p)=>[(p[0]-origin[0])*ux+(p[1]-origin[1])*uz,-(p[0]-origin[0])*uz+(p[1]-origin[1])*ux];
  const seam=-10.1;
  function original(P){
    const out=[];
    for(let i=0;i<P.length;i++){
      const a=P[i],b=P[(i+1)%P.length],va=coordinates(a)[1],vb=coordinates(b)[1];
      if(va<=seam)out.push(a);
      if((va<=seam)!==(vb<=seam)){const t=(seam-va)/(vb-va);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
    }
    return out;
  }
  return {at,coordinates,w,seam,original};
}

function* publicPolicyHall(F,Tm,P,ground,S){
  const base=gh(...P[9])+.10,fh=S.fh,wall=TL.STNb,blue=TL.GBL;
  const localZ=p=>(p[1]-P[0][1])/(P[1][1]-P[0][1]);
  const crown=t=>base+4*fh+.60+4*Math.sin(Math.PI*clamp(t,0,1)*.82);
  const top=base+S.registeredHeight;
  // Three tiers of classrooms step back from the circular stair lights, towards the roof.
  function outline(f){
    return P.map(([x,z],i)=>{
      const retreat=Math.max(0,f-1);
      if(i===5)return [x-retreat*.87,z+retreat*1.20];
      if(i===6)return [x-retreat*1.12,z+retreat*1.72];
      if(i===7)return [x-retreat*.50,z+retreat*1.90];
      return [x,z];
    });
  }
  for(let f=0;f<4;f++){
    if(f)yield;
    const shape=outline(f),y=base+fh*f;
    for(let i=1;i<shape.length;i++){
      const a=shape[i],c=shape[(i+1)%shape.length],n=outN(a,c,shape),s=streetFacade(F,Tm,a,c,n);
      const {w,panel,slab}=s;
      if(f===0&&i===9)continue;
      if(f===0)panel(0,w,ground-1,base-ground+1,0,wall);
      if(i===7){
        const neck=Math.min(2.8,w*.64),near=P[8],left=Math.hypot(s.at(0)[0]-near[0],s.at(0)[1]-near[1])<w*.5;
        const start=left?0:w-neck,end=start+neck;
        if(f)familyOculus(F,s.at(start),s.at(end),n,y,y+fh,CELL++%4000,32);
        else{
          panel(start,end,y,fh,0,wall);
          letterFace(F,"57",s.at((start+end)/2,.02),n,y+.37,.59,3.25);
        }
        const l=left?end:0,r=left?w:start;
        if(r-l>.5)policyWindows(F,Tm,s,n,l,r,y,fh,1,wall,{width:.83,sill:f?1.24:1.64,head:fh-.97,
          verticals:[.32,.65],horizontals:[],glass:GLASS_START+2});
      }else if(i===8){
        panel(0,w,y,fh,0,wall);
      }else{
        const classroom=i===5||i===6,entry=i===9;
        policyWindows(F,Tm,s,n,0,w,y,fh,entry?2:Math.max(1,Math.round(w/(classroom?6.8:4.95))),wall,
          {width:entry?.50:classroom?.88:.70,head:fh-(entry?.94:.83),sill:entry?1.45:1.29,glass:GLASS_START+1,
            verticals:classroom?[.24,.49,.74]:[.50],horizontals:entry?[]:[.29]});
        if(classroom&&f<3)slab(-.07,w+.07,-.11,f===0?.65:1.04,y+fh-.59,.23,TR.LG);
      }
      if(f)slab(0,w,-.03,.075,y-.075,.15,TR.DG);
    }
    if(f<3){
      // The two receding classroom storeys leave actual terrace slabs under the next tier.
      const upper=outline(f+1);
      if(f>0)flat(Tm,[shape[5],shape[6],shape[7],upper[7],upper[6],upper[5]],y+fh,TR.LG);
    }
  }
  const roof=outline(3),elev=p=>crown(localZ(p));
  // The crown rises along the hall; the entrance end stays below the lecture-hall crest.
  const roofV=(p,y,n)=>[p[0],y,p[1],...n,...trimUV(TR.LG,.5,.5),.98];
  for(let i=1;i<roof.length;i++){
    const a=roof[i],c=roof[(i+1)%roof.length],n=outN(a,c,roof),nn=[n[0],0,n[1]];
    quad(Tm,roofV(a,base+4*fh,nn),roofV(c,base+4*fh,nn),roofV(c,elev(c),nn),roofV(a,elev(a),nn));
  }
  const end=roof[0],start=roof[1],nn=outN(end,start,roof),at=(t,d)=>[end[0]+(start[0]-end[0])*t+nn[0]*d,end[1]+(start[1]-end[1])*t+nn[1]*d];
  const subdivisions=10,roofLoop=[];
  const v=(p,y,n,tile,u=.5,t=.5)=>[p[0],y,p[1],n[0],0,n[1],...tileUV(tile,u,t),.96,3.5,4.5];
  for(let j=0;j<subdivisions;j++){
    if(j%3===0)yield;
    const a=at(j/subdivisions,0),c=at((j+1)/subdivisions,0),n=nn,s=streetFacade(F,Tm,a,c,n),bay=s.w;
    roofLoop.push(a);
    const lo=base+11.35,hi=base+15.72,ya=elev(a),yc=elev(c);
    s.panel(0,bay,ground-1,base-ground+1,0,wall);
    for(let f=0;f<2;f++)policyWindows(F,Tm,s,n,0,bay,base+f*5.67,5.67,1,wall,{width:.96,head:4.70,sill:2.5});
    // The oblique blue clerestory and its silver diagonal span the upper west facade.
    const p0=s.at(.03),p1=s.at(bay-.03),p2=s.at(bay-.03,-.10),p3=s.at(.03,-.10);
    tri(F,v(p3,lo,n,blue,.06,.05),v(p2,lo,n,blue,.93,.05),v(p2,hi,n,blue,.93,.95));
    for(const t of [.34,.67])s.slab(t*bay-.027,t*bay+.027,-.11,-.045,lo,(hi-lo)*t-.03,TR.DG);
    s.slab(bay*.42,bay,-.11,-.045,lo+(hi-lo)*.42,.054,TR.DG);
    // The oculus sits in the opaque half of the same inclined window bay.
    const split=.47,m=s.at(.03+(bay-.06)*split),middle=lo+(hi-lo)*split;
    tri(F,v(p0,lo,n,wall),v(m,middle,n,wall),v(p0,middle,n,wall));
    familyOculus(F,p0,m,n,middle,hi,CELL++%4000,32);
    tri(F,v(m,middle,n,wall),v(p1,hi,n,wall),v(m,hi,n,wall));
    const frames=(p,y)=>roofV(p,y,[n[0],0,n[1]]);
    quad(Tm,frames(p0,lo),frames(p1,hi-.12),frames(p1,hi+.04),frames(p0,lo+.16));
    s.slab(0,bay,-.13,.10,lo-.15,.15,TR.LG);
    s.panel(0,bay,hi,2.34,0,wall);
    for(const y of [hi+.17,hi+1.16])s.slab(0,bay,.008,.03,y,.026,TR.DG);
    quad(Tm,frames(a,hi+2.34),frames(c,hi+2.34),frames(c,yc),frames(a,ya));
  }
  roofLoop.push(...roof.slice(1));
  const ix=triangulate(roofLoop);
  for(const face of ix)tri(Tm,...face.map(i=>roofV(roofLoop[i],elev(roofLoop[i]),[0,1,0])));
  // A bowed, two-storey lecture room stands on piers above the planted west bank.
  const arc=Array.from({length:13},(_,i)=>at(.16+.64*i/12,.40+3.95*Math.sin(i*Math.PI/12)));
  yield;
  const backing=[...arc,at(.8,-.08),at(.16,-.08)],soffit=base+2.65,cap=base+11.98;
  flat(Tm,backing,soffit,TR.LG,.81,null,true);flat(Tm,backing,cap,TR.LG);
  for(let j=0;j<backing.length;j++){
    const a=backing[j],c=backing[(j+1)%backing.length],n=outN(a,c,backing),s=streetFacade(F,Tm,a,c,n),h=(cap-soffit)/2;
    for(let f=0;f<2;f++){
      if(j===3||j===4||j===8||j>=arc.length-1)s.panel(0,s.w,soffit+h*f,h,0,TL.WHITE_END);
      else policyWindows(F,Tm,s,n,0,s.w,soffit+h*f,h,1,TL.WHITE_END,{width:.98,sill:1.52,head:2.91,horizontals:[],glass:GLASS_START+1});
    }
  }
  for(const t of [.23,.51,.74]){const p=at(t,1.6),b=gh(...p)-.22;boxT(Tm,p,b,.83,soffit-b,.85,0,TR.LG);}
  // The rounded mechanical headhouses are set back from the north face.
  for(const [cx,cz,rx,rz,lid] of [[193.1,-400.4,4.1,4.7,top],[189.8,-378.6,3.1,4.1,top-.92]]){
    const poly=Array.from({length:18},(_,i)=>[cx+rx*Math.cos(i*Math.PI/9),cz+rz*Math.sin(i*Math.PI/9)]);
    for(let i=0;i<poly.length;i++){
      const a=poly[i],c=poly[(i+1)%poly.length];
      facilityFace(F,a,c,outN(a,c,poly),Math.min(elev(a),elev(c))-.28,lid,i<7?TL.MTLb:wall);
    }
    flat(Tm,poly,lid,TR.LG);ring(Tm,poly,.08,lid-.17,lid,TR.LG);
  }
  yield;
  administrationEntrance(F,Tm,windowBuilding,base,fh);
  if(window.WoodlandTrees){
    const trees=[[179.4,-419.4,3.8,1.75],[177.7,-422.5,4.8,2.2],[176.2,-425.6,4.2,2.0],[174.2,-427.2,4.7,2.6]];
    for(const [j,t] of [.09,.20,.31,.43,.55,.67,.83,.95].entries()){
      const [x,z]=at(t,9.2+2.5*Math.sin(j*2));
      trees.push([x,z,j%3===0?5.8:3.2,j%3===0?4.5:2.8]);
    }
    const pine=WoodlandTrees.instances("pine",trees.map(([x,z,height,width])=>({x,z,y:gh(x,z)-.08,height,width,color:0xc3d4b7})));
    pine.name="gspa-garden";windowBuilding.mesh.add(pine);
    const crowns=[];
    for(const [t,d,h,w] of [[.12,7.8,7.1,5.8],[.25,12.4,4.4,4.5],[.40,8,3.5,4.9],[.54,9.7,3.3,4.2],[.70,11.3,5.7,5.2],[.85,8.8,5.4,4.6],[.95,10.2,6.8,5.9]]){
      const [x,z]=at(t,d);crowns.push({x,z,y:gh(x,z)-.12,height:h,width:w,color:0xb5c8a8});
    }
    for(const [x,z,h,w] of [[176,-424,5.8,4.8],[180,-421,3.2,3.3],[178,-429,4.6,3.5]]){
      crowns.push({x,z,y:gh(x,z)-.1,height:h,width:w,color:0xc2d3b0});
    }
    const hedge=WoodlandTrees.instances("broad",crowns,true);hedge.name="gspa-bank";windowBuilding.mesh.add(hedge);
  }
  return {top,count:114};
}

function administrationEntrance(F,Tm,b,level,fh){
  const a=b.p[0],c=b.p.at(-1),length=Math.hypot(c[0]-a[0],c[1]-a[1]);
  const ux=(c[0]-a[0])/length,uz=(c[1]-a[1])/length,normal=[uz,-ux],yaw=Math.atan2(uz,ux);
  const at=(u,d)=>[a[0]+ux*u+uz*d,a[1]+uz*u-ux*d];
  const local=(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,(x-a[0])*uz-(z-a[1])*ux];
  const run=.38,steps=10,landingDepth=1.26,foot=landingDepth+steps*run;
  const low=gh(...at(length/2,foot))+.05,rise=.15,landing=low+steps*rise;
  const rear=-1.3,lintel=landing+3.10;
  const shelf=(d,width,depth,bottom,height,finish)=>boxT(Tm,at(length/2,d),bottom,width,height,depth,yaw,finish);
  for(let i=0;i<steps;i++){
    const depth=foot-(i+.5)*run,top=low+(i+1)*rise;
    shelf(depth,length,run+.009,low-.60,top-low+.60,TR.LG);
  }
  shelf((landingDepth+rear)/2,length,landingDepth-rear,low-.61,landing-low+.61,TR.LG);
  for(const u of [.08,length-.08]){
    boxT(Tm,at(u,rear/2),landing-.08,.18,lintel-landing+.11,-rear,yaw,TR.LG);
  }
  facilityFace(F,at(.13,rear),at(length-.13,rear),normal,landing,lintel,TL.GCL,3);
  for(const u of [.18,length/3,2*length/3,length-.18])
    boxT(Tm,at(u,rear+.09),landing,.055,lintel-landing,.08,yaw,TR.LG);
  shelf((rear+.34)*.5,length,.34-rear,lintel,.25,TR.DG);
  facilityFace(F,at(0,-.12),at(length,-.12),normal,lintel+.22,level+fh,TL.STNb,2);
  for(let k=0;k<4;k++)shelf(.24,length,.74,lintel+.37+k*.34,.13,TR.LG);
  // Door pulls and a glazed transom are visible under the four entrance louvres.
  for(const u of [length*.46,length*.53])boxT(Tm,at(u,rear+.15),landing+.80,.048,.54,.08,yaw,TR.LG);
  shelf(rear+.08,length-.30,.08,landing+2.32,.065,TR.LG);
  // Paved parking forecourt widens beside the classrooms and meets the north approach.
  const apronPoint=(i,j)=>{
    const d=foot+j*.72,blend=Math.min(1,j/6),u=.78+(length-.68+blend*7.6)*i/14;
    const p=at(u,d),h=Math.max(gh(...p),G.hAt(...p),window.Roads?.surfaceH?.(...p)??0)+.045;
    const tone=.86+.04*Math.sin(i*1.1+j*.72);
    return [p[0],h,p[1],0,1,0,...trimUV(TR.RF,(i%4)/3,(j%4)/3),tone];
  };
  for(let i=0;i<14;i++)for(let j=0;j<31;j++)
    quad(Tm,apronPoint(i,j),apronPoint(i+1,j),apronPoint(i+1,j+1),apronPoint(i,j+1));
  // The tiled curved wall tapers into the planting bed on the right when approaching from the road.
  const count=16,depth=10.8,wallWidth=.63;
  const centerU=t=>.38-6.6*t**1.32;
  const wall=(t,side)=>at(centerU(t)+side*wallWidth/2,t*depth-.04);
  const crest=t=>low+1.5+12.2*(1-t)**1.38+3.8*Math.exp(-((t-.72)**2)/.04);
  const base=low-1;
  function point(p,y,n,t,v,finish){
    return [p[0],y,p[1],...n,...trimUV(finish,t,v),.96];
  }
  for(let i=0;i<count;i++){
    const s=i/count,t=(i+1)/count,ya=crest(s),yc=crest(t);
    for(const side of [-1,1]){
      const pa=wall(s,side),pc=wall(t,side),dx=pc[0]-pa[0],dz=pc[1]-pa[1],L=Math.hypot(dx,dz),n=[-dz/L*side,0,dx/L*side];
      const face=(loA,loC,hiA,hiC,finish)=>quad(Tm,point(pa,loA,n,0,0,finish),point(pc,loC,n,1,0,finish),
        point(pc,hiC,n,1,1,finish),point(pa,hiA,n,0,1,finish));
      face(base,base,ya,yc,TR.LG);
      // The metal panels follow horizontal courses; the pitched top cuts through the last course.
      const qa=wall(s,side*1.022),qc=wall(t,side*1.022);
      for(let h=low+.64;h<Math.min(ya,yc);h+=.94){
        quad(Tm,point(qa,h,n,0,0,TR.DG),point(qc,h,n,1,0,TR.DG),point(qc,h+.024,n,1,1,TR.DG),point(qa,h+.024,n,0,1,TR.DG));
      }

    }
    const up=[0,1,0];quad(Tm,point(wall(s,-1),ya,up,0,0,TR.LG),point(wall(t,-1),yc,up,1,0,TR.LG),
      point(wall(t,1),yc,up,1,1,TR.LG),point(wall(s,1),ya,up,0,1,TR.LG));
  }
  boxT(Tm,wall(1,0),base,wallWidth,crest(1)-base,.035,yaw,TR.LG);
  API.administrationWall=(x,z,pad=0)=>{
    const [u,d]=local(x,z);if(d<-.04-pad||d>depth+pad)return null;
    return Math.abs(u-centerU(clamp((d+.04)/depth,0,1)))<=wallWidth/2+pad?b:null;
  };
  b.walkThrough=(x,z,pad=0)=>{
    const [u,d]=local(x,z);return u>.19+pad&&u<length-.19-pad&&d>rear+.08+pad&&d<.25;
  };
  API.administrationSteps=(x,z)=>{
    const [u,d]=local(x,z);
    if(u<0||u>length||d<rear||d>foot)return null;
    return d<=landingDepth?landing:low+Math.min(steps,1+Math.floor((foot-d)/run))*rise;
  };
}

// Street-side portals verified against the courtyard and research park panoramas.
function surveyEdge(P,i){
  const a=P[i],c=P[(i+1)%P.length];
  return {a,c,i,L:Math.hypot(c[0]-a[0],c[1]-a[1]),n:outN(a,c,P)};
}
function facadeCoordinates(at,x,z){
  const origin=at(0,0),axis=at(1,0),out=at(0,1),dx=x-origin[0],dz=z-origin[1];
  return [dx*(axis[0]-origin[0])+dz*(axis[1]-origin[1]),dx*(out[0]-origin[0])+dz*(out[1]-origin[1])];
}
function surveyPaving(Tm,at,l,r,d0,d1,tile=TR.LG,offset=.043){
  const nx=Math.ceil((r-l)/1.3),nz=Math.ceil((d1-d0)/1.3);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const v=(col,row)=>{
      const p=at(l+(r-l)*col/nx,d0+(d1-d0)*row/nz);
      const h=window.Roads?.surfaceH?.(...p)??gh(...p);
      return [p[0],h+offset,p[1],0,1,0,...trimUV(tile,col%2,row%2),.94];
    };
    quad(Tm,v(i,j),v(i+1,j),v(i+1,j+1),v(i,j+1));
  }
}
// Rectangular steel rails following the rake of a stair or the nose of a canopy.
function surveyRail(Tm,a,b,y0,y1,r,trim){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
  const vert=(p,y,side,up,n)=>[p[0]+nx*side*r,y+up*r,p[1]+nz*side*r,...n,...trimUV(trim,.5,.5),.97];
  for(const side of [-1,1]){
    const n=[side*nx,0,side*nz];
    quad(Tm,vert(a,y0,side,-1,n),vert(b,y1,side,-1,n),vert(b,y1,side,1,n),vert(a,y0,side,1,n));
  }
  const n=[0,1,0];
  quad(Tm,vert(a,y0,-1,1,n),vert(b,y1,-1,1,n),vert(b,y1,1,1,n),vert(a,y0,1,1,n));
}
function facadeGlass(F,Tm,face,l,r,y,head,d,bays){
  const {panel,slab}=face;
  panel(l,r,y,head-y,d,GLASS_START+2);
  for(let j=0;j<=bays;j++){
    const u=l+(r-l)*j/bays;
    slab(u-.035,u+.035,d,d+.085,y,head-y,TR.LG);
  }
  slab(l,r,d,d+.075,head-(head-y)*.32,.058,TR.LG);
}
// 900~903동은 네 날개가 바람개비처럼 물린다. 날개 끝의 좁은 면은 창 없는 벽돌 벽에 폭 1m 남짓한 세로 창줄 하나만 있다
// (카카오 로드뷰 2026년 7월, 900, 901, 902, 903동). 값은 외곽선 변 번호와, 창줄이 가까운 쪽 끝(0 시작, 1 끝).
const GRADUATE_TOWERS={"900":[[2,0],[5,0],[9,0]],"901":[[0,1],[3,1],[9,1]],"902":[[2,0],[5,0],[8,0],[11,0]],"903":[[2,0],[5,0],[8,0],[11,0]]};
function graduateTower(F,Tm,a,c,n,nearEnd,base,fh,nf,portico){
  const s=streetFacade(F,Tm,a,c,n),{w,panel,slab}=s;
  const end=nearEnd?c:a,first=s.at(0),flip=Math.hypot(end[0]-first[0],end[1]-first[1])>.1;
  const mid=flip?w*.74:w*.26,l=mid-.52,r=mid+.52,start=portico?1:0;
  for(let f=start;f<nf;f++){
    const y=base+f*fh;
    panel(0,l,y,fh,0,TL.BTL_BLANK,l>4.4?2:1);panel(r,w,y,fh,0,TL.BTL_BLANK,w-r>4.4?2:1);
    panel(l,r,y,fh*.36,-.10,TL.STNb);
    panel(l,r,y+fh*.36,fh*.64,-.16,GLASS_START+5);
    slab(l,r,-.17,-.05,y+fh*.34,.08,TR.W);slab(l,r,-.17,-.07,y+fh*.66,.05,TR.W);
  }
  const foot=base+start*fh,top=base+nf*fh;
  if(!portico)panel(0,w,foot-1.2,1.2,0,TL.BTL_BLANK,3);
  for(const u of [l,r])slab(u-.05,u+.05,-.18,.03,foot,top-foot-.35,TR.W);
  panel(l-.06,r+.06,top-.36,.36,.01,TL.BTL_BLANK);
  return s;
}
function graduateNorthCourt(F,Tm,edge,base,h,nf){
  const face=streetFacade(F,Tm,edge.a,edge.c,edge.n),{w,at,panel,slab}=face;
  // 홈은 계단탑에 바로 붙어 시작해 네 창 폭을 차지하고, 서쪽 끝 한 줄만 앞면에 남는다.
  const r=w*.79,depth=1.75;
  facadeGlass(F,Tm,face,0,w,base-.55,base+h-.13,-.48,7);
  for(let j=0;j<=5;j++)slab(j*w/5-.17,j*w/5+.17,-.51,.08,base-.55,h+.42,TR.W);
  slab(0,w,-.51,.11,base+h-.30,.34,TR.W);
  for(let f=1;f<nf;f++){
    const y=base+h*f,inset=f>=2&&f<=4;
    panel(0,r,y,h,inset?-depth:0,inset?TL.BTL_DARK:TL.BTL,4);
    panel(r,w,y,h,0,TL.BTL,1);
    if(inset){
      facilityFace(F,at(r,-depth),at(r,0),[at(0)[0]-at(1)[0],at(0)[1]-at(1)[1]],y,y+h,TL.BTL_BLANK,1);
      if(f===2)slab(0,r,-depth,.02,y-.10,.12,TR.LG);
      if(f===4)slab(0,r,-depth,.0,y+h-.10,.10,TR.BR);
    }
  }
  for(const u of [.10,r+.12])slab(u-.05,u+.05,.0,.11,base+h,(nf-1)*h,TR.BR);
  // 길 바로 옆이 콘크리트 턱 위의 가는 금속 난간이고 그 뒤에 낮은 활엽수가 줄지어 선다(residence-courtyard.js).
  // 난간은 로드뷰 카메라에서 4.7m, 건물 면에서는 21m 떨어져 있다.
  const edgeDepth=20.9;
  for(let j=0;j<10;j++){
    const u=-.6+(w+2.4)*(j+.5)/10,g=[0,1].map(t=>gh(...at(-.6+(w+2.4)*(j+t)/10,edgeDepth)));
    slab(u-(w+2.4)/20-.01,u+(w+2.4)/20+.01,edgeDepth-.13,edgeDepth+.17,Math.min(...g)-.2,Math.max(...g)-Math.min(...g)+.58,TR.LG);
  }
  const rise=.38;
  const post=(u,d)=>{
    const floor=gh(...at(u,d))+rise-.05;
    slab(u-.03,u+.03,d-.03,d+.03,floor,1.14,TR.LG);
  };
  for(let j=0;j<10;j++){
    const u=-.6+(w+2.4)*j/10,v=-.6+(w+2.4)*(j+1)/10;
    const p=at(u,edgeDepth),q=at(v,edgeDepth);post(u,edgeDepth);
    for(const z of [.16,.62,1.06])surveyRail(Tm,p,q,gh(...p)+rise+z,gh(...q)+rise+z,.021,TR.LG);
  }
  post(w+1.8,edgeDepth);
}

function graduateLink(F,Tm,b){
  // The October 2013 panorama shows the low glazed podium against 905 and the 900 tower.
  // Its west end stops beside the mapped stair between the road and the higher courtyard.
  const a=[670.8,25.4],c=[639.2,40.8],w=Math.hypot(c[0]-a[0],c[1]-a[1]),n=[-(c[1]-a[1])/w,(c[0]-a[0])/w];
  const face=streetFacade(F,Tm,a,c,n),{at,slab,panel}=face,depth=24.4;
  const y=gh(...at(w*.5,1))+.06,head=y+3.17;
  panel(0,w*.23,y-.90,head-y+.9,0,TL.WHITE_END,3);
  facadeGlass(F,Tm,face,w*.23,w,y-.7,head,0,15);
  for(const u of [w*.26,w*.30])slab(u-.035,u+.035,0,.16,y,2.35,TR.DG);
  slab(w*.23,w*.32,0,.15,y+2.35,.09,TR.DG);
  slab(0,w,-depth,.39,head,.56,TR.CR);
  slab(0,w,-depth,.08,head+.56,.12,TR.RF);
  for(const u of [0,w]){
    const p=at(u,0),q=at(u,-depth),dir=[(u===0?-1:1)*(c[0]-a[0])/w,(u===0?-1:1)*(c[1]-a[1])/w];
    facilityFace(F,p,q,dir,y-.75,head,TL.WHITE_END,6);
  }
  const rear=[at(w,-depth),at(0,-depth)];
  facilityFace(F,...rear,[-n[0],-n[1]],y-.75,head,TL.STNb,7);
  slab(w*.23,w,-.04,.095,y+.11,.32,TR.LG);
  slab(w*.23,w,0,.17,y+1.21,.057,TR.LG);
  slab(0,w,-.11,.48,head+.23,.22,TR.W);
  surveyPaving(Tm,at,0,w,1.65,8.3,TR.GR,.025);
  surveyPaving(Tm,at,0,w,0,1.85);
  for(const u of [w*.28,w*.89])surveyPaving(Tm,at,u-1.05,u+1.05,1.85,8.9);
  API.graduateLinkAt=(x,z,pad=0)=>{
    const [u,d]=facadeCoordinates(at,x,z);
    return u>0-pad&&u<w+pad&&d<=pad&&d>-depth-pad?b:null;
  };
}
function graduateEntrance(F,Tm,b,key,e,nf,fh,Y0){
  const face=streetFacade(F,Tm,e.a,e.c,e.n),{at,panel,slab,w,rail}=face;
  const center=w*({901:.46,902:.66,903:.57}[key]),left=center-1.32,right=center+1.32;
  panel(0,left,Y0-.45,fh+.45,.005,TL.BTL,Math.max(1,Math.round(left/3.6)));
  panel(right,w,Y0-.45,fh+.45,.005,TL.BTL,Math.max(1,Math.round((w-right)/3.6)));
  facadeGlass(F,Tm,face,left,right,Y0-.18,Y0+2.47,-.42,2);
  for(const u of [left,right])slab(u-.06,u+.06,-.45,.03,Y0-.15,2.75,TR.BE);
  panel(left,right,Y0+2.47,fh-2.47,.012,TL.BTL_BLANK);
  slab(left-.35,right+.35,-.43,.64,Y0+2.51,.37,TR.W);
  for(let f=1;f<nf;f++){
    const y=Y0+f*fh;
    const loggia=key==="902",recess=key==="903"&&f>=2&&f<=4;
    const lo=loggia?w*.66:recess?w*.21:w,hi=w;
    if(lo>0)panel(0,lo,y,fh,0,TL.BTL,Math.max(1,Math.round(lo/3.45)));
    if(lo<hi){
      const depth=loggia?1.58:1.95;
      panel(lo,hi,y,fh,-depth,loggia?TL.STO:TL.BTL_DARK,Math.max(1,Math.round((hi-lo)/3.15)));
      if(loggia){slab(lo,lo+.14,-depth,.05,y,fh,TR.BE);slab(hi-.14,hi,-depth,.05,y,fh,TR.BE);}
      else facilityFace(F,at(lo,-depth),at(lo,0),[at(1)[0]-at(0)[0],at(1)[1]-at(0)[1]],y,y+fh,TL.BTL_BLANK,1);
      if(loggia||f===2)slab(lo,hi,-depth,loggia?.10:.02,y-.12,.23,loggia?TR.W:TR.LG);
      if(loggia)rail(lo+.12,hi-.11,y+.10,-.06);
      if(f===nf-1||recess&&f===4)slab(lo,hi,-depth,.02,y+fh-.12,.12,loggia?TR.W:TR.BR);
    }
    if(hi<w)panel(hi,w,y,fh,0,TL.BTL,Math.max(1,Math.round((w-hi)/3.45)));
  }
  const pipe=w*(key==="901"?.86:key==="903"?.20:.985);
  slab(pipe-.05,pipe+.05,.02,.14,Y0-.2,nf*fh+.2,TR.BR);
  if(key==="903")letterFace(F,"903-N",at(w*.13,.03),e.n,Y0+nf*fh-1.0,1.7,.72);
  surveyPaving(Tm,at,left-.55,right+.55,0,3.4);
  if(key==="902"){
    bikeShelter(F,Tm,face,-1.25,4.1,4.0);
    bikeShelter(F,Tm,face,w*.82,w+2.4,4.3);
  }else if(key==="901")bikeShelter(F,Tm,face,-3.7,.3,2.7);
  else bikeShelter(F,Tm,face,w-.4,w+4.75,1.2);
}
function researchLobby(F,Tm,b,key,e,fh,nf,Y0){
  const vaccine=key==="950";
  // IVI's doors and column sit inside the mapped stone perimeter, behind an open forecourt.
  const setback=vaccine?3.7:0,shift=p=>[p[0]-e.n[0]*setback,p[1]-e.n[1]*setback];
  const face=streetFacade(F,Tm,shift(e.a),shift(e.c),e.n),{w,at,panel,slab}=face;
  const center=w*(vaccine?.47:.35),width=vaccine?13.8:5.55;
  const l=center-width/2,r=center+width/2,base=gh(...at(center,.6))+.08;
  if(vaccine){
    const landing=2.05,depth=5.85,steps=9,tread=(depth-landing)/steps;
    const foot=gh(...at(center,depth))+.065;
    const level=Math.max(base+.72,foot+1.55),rise=(level-foot)/steps,head=level+3.35;
    const floor=d=>d<=landing?level:foot+rise*(steps-Math.min(steps-1,Math.floor((d-landing)/tread)));
    const lo=l-.56,hi=r+.56;
    // Left-hand glazing continues across the office wing, with narrow stone horizontal fins.
    for(let f=0;f<nf;f++){
      const y=f?Y0+f*fh:level-1.9,top=Y0+(f+1)*fh;
      const frontLo=f===0?lo:w*.32;
      panel(0,frontLo,y,top-y,0,TL.GTE,Math.max(1,Math.round(frontLo/3.65)));
      for(let h=y+.72;h<top;h+=1.22)slab(0,frontLo,-.01,.15,h,.10,TR.LG);
      if(f>0)panel(frontLo,w,y,top-y,0,TL.STN,Math.round((w-frontLo)/3.9));
      else panel(hi,w,y,top-y,0,TL.STNb,5);
    }
    facadeGlass(F,Tm,face,l,r,level-.08,head,-2.32,8);
    for(const u of [l,r])slab(u-.18,u+.18,-2.48,.06,level-.18,head-level+.20,TR.LG);
    slab(l,r,-2.5,2.1,head,.38,TR.LG);
    panel(lo,hi,head+.36,Math.max(.22,Y0+fh-head-.36),0,TL.STNb,3);
    slab(lo,hi,-2.35,landing,level-.28,.28,TR.LG);
    for(let j=0;j<steps;j++){
      const d0=landing+j*tread,h=level-j*rise;
      slab(lo,hi,d0,d0+tread+.001,h-rise-.12,rise+.12,TR.LG);
    }
    for(const u of [center-2.65,center+2.65]){
      const far=at(u,depth),near=at(u,landing);
      for(const h of [.53,.90])surveyRail(Tm,near,far,level+h,foot+rise+h,.036,TR.LG);
      for(const d of [landing,landing+3*tread,landing+6*tread,depth-.04])slab(u-.032,u+.032,d-.04,d+.04,floor(d),.94,TR.LG);
    }
    const post=at(center+1.12,.62),radius=.45;
    roundPost(Tm,post,radius,level,head,TR.LG);
    // The curved glass of the central double door catches the light independently of the sidelights.
    facadeGlass(F,Tm,face,center-1.3,center+1.3,level,level+2.5,-1.89,2);
    slab(center-1.36,center+1.36,-2.32,-1.85,level+2.5,.15,TR.LG);
    b.walkThrough=(x,z,pad=0)=>{
      const [u,d]=facadeCoordinates(at,x,z);
      return u>l+.2+pad&&u<r-.2-pad&&d> -1.8+pad&&d<=setback+.1&&Math.hypot(x-post[0],z-post[1])>radius+pad;
    };
    API.vaccineFloor=(x,z)=>{
      const [u,d]=facadeCoordinates(at,x,z);
      return u>=lo&&u<=hi&&d>=-2.35&&d<=depth?floor(d):null;
    };
    return;
  }
  // Coway. Continuous dark brick piers frame the clear office strip and blue narrow slots.
  const cuts=[0,.055,.095,.15,.285,.42,.455,.55,.595,.69,.737,1];
  for(let f=0;f<nf;f++){
    const y=f?Y0+f*fh:base-.78,head=Y0+(f+1)*fh;
    for(let i=0;i<cuts.length-1;i++){
      const x=w*cuts[i],v=w*cuts[i+1],glazed=[1,3,5,7,9].includes(i);
      panel(x,v,y,head-y,glazed?-.085:0,glazed?(i===3?TL.GCL:TL.GBL):TL.DRKb,Math.max(1,Math.round((v-x)/3.5)));
    }
  }
  facadeGlass(F,Tm,face,l,r,base-.25,base+3.04,.16,4);
  for(const u of [l,r])slab(u-.12,u+.12,.07,.41,base-.25,3.42,TR.CR);
  slab(l-.12,r+.12,.07,.41,base+3.04,.25,TR.CR);
  const start=.19*w,end=.92*w,reach=3.55;
  const wave=(t)=>base+3.25+.73*Math.sin(2*Math.PI*t+.17)+.70*t;
  for(let i=0;i<22;i++){
    const a=i/22,b=(i+1)/22,u=start+a*(end-start),v=start+b*(end-start);
    const vert=(s,d,h,norm,k)=>{const p=at(s,d);return[p[0],h,p[1],...norm,...trimUV(TR.W,k,1),.96];};
    const n=[e.n[0],0,e.n[1]],up=[0,1,0],down=[0,-1,0];
    quad(Tm,vert(u,reach,wave(a),n,0),vert(v,reach,wave(b),n,1),vert(v,reach,wave(b)+.54,n,1),vert(u,reach,wave(a)+.54,n,0));
    quad(Tm,vert(u,-.04,wave(a)+.54,up,0),vert(v,-.04,wave(b)+.54,up,1),vert(v,reach,wave(b)+.54,up,1),vert(u,reach,wave(a)+.54,up,0));
    quad(Tm,vert(u,-.04,wave(a),down,0),vert(u,reach,wave(a),down,0),vert(v,reach,wave(b),down,1),vert(v,-.04,wave(b),down,1));
  }
  const fore=12,near=base+.05;
  const edgeHeight=u=>gh(...at(u,fore))+.07;
  const vb=(u,d)=>{
    const p=at(u,d),t=Math.max(0,(d-1)/(fore-1));
    return [p[0],near+(edgeHeight(u)-near)*t,p[1],0,1,0,...trimUV(TR.LG,u%1,d%1),.94];
  };
  const startU=.22*w,endU=.9*w,columns=12;
  for(let i=0;i<columns;i++){
    const u=startU+(endU-startU)*i/columns,v=startU+(endU-startU)*(i+1)/columns;
    for(const [d,h] of [[0,1],[1,fore]])quad(Tm,vb(u,d),vb(v,d),vb(v,h),vb(u,h));
  }
  // Low concrete cheek and barrier housing beside the basement ramp to the left of the doors.
  for(let j=0;j<12;j++){
    const d0=j,d1=j+1,u=startU-.07;
    const cap=d=>vb(startU,d)[1]+.10,road=d=>gh(...at(u-.36,d))-.05;
    const vertex=(d,h,s,norm)=>{const q=at(u+s*.13,d);return[q[0],h,q[1],...norm,...trimUV(TR.CR,.5,.5),1];};
    const side=[(e.c[0]-e.a[0])/e.L,0,(e.c[1]-e.a[1])/e.L];
    quad(Tm,vertex(d0,road(d0),-1,side),vertex(d1,road(d1),-1,side),vertex(d1,cap(d1),-1,side),vertex(d0,cap(d0),-1,side));
    quad(Tm,vertex(d0,cap(d0),-1,[0,1,0]),vertex(d1,cap(d1),-1,[0,1,0]),vertex(d1,cap(d1),1,[0,1,0]),vertex(d0,cap(d0),1,[0,1,0]));
  }
  surveyPaving(Tm,at,2.4,startU-.32,0,fore,TR.DG);
  const bollard=gh(...at(3.05,10.8))+.035;
  slab(2.84,3.26,10.56,11.02,bollard,.89,TR.W);
  slab(3.05,startU-.52,10.68,10.83,bollard+.73,.11,TR.CR);
  for(const d of [1.1,4,7,10,fore]){
    const y=vb(startU,d)[1];
    slab(startU-.075,startU+.075,d-.065,d+.065,y,.85,TR.LG);
  }
  surveyRail(Tm,at(startU,1),at(startU,fore),near+.84,edgeHeight(startU)+.84,.05,TR.LG);
  API.cowayFloor=(x,z)=>{
    const [u,d]=facadeCoordinates(at,x,z);if(u<startU||u>endU||d<0||d>fore)return null;
    const i=Math.min(columns-1,Math.floor((u-startU)*columns/(endU-startU))),u0=startU+(endU-startU)*i/columns,u1=startU+(endU-startU)*(i+1)/columns;
    const along=(u-u0)/(u1-u0),t=clamp((d-1)/(fore-1),0,1);
    // The triangles of the apron share the diagonal (u0,1) to (u1,fore).
    return near+(edgeHeight(u1)-near)*Math.min(along,t)+(edgeHeight(u0)-near)*Math.max(0,t-along);
  };
}
function bikeShelter(F,Tm,face,l,r,d){
  const {at,slab}=face,span=2.40,h=gh(...at((l+r)*.5,d))+2.05;
  const bays=Math.max(2,Math.ceil((r-l)/2.55));
  for(let i=0;i<7;i++){
    const bend=(k,u)=>{const p=at(u,d+span*k/7);return[p[0],h+.48*Math.sin(k*Math.PI/7),p[1],0,1,0,...tileUV(TL.GTE,(u-l)/(r-l),k/7),.53,0,0];};
    quad(F,bend(i,l),bend(i,r),bend(i+1,r),bend(i+1,l));
    for(let j=0;j<=bays;j++){
      const u=l+(r-l)*j/bays,A=bend(i,u),B=bend(i+1,u);
      surveyRail(Tm,[A[0],A[2]],[B[0],B[2]],A[1]+.029,B[1]+.029,.04,TR.TE);
    }
  }
  for(const v of [d,d+span])for(let j=0;j<=bays;j++){
    const u=l+(r-l)*j/bays,foot=gh(...at(u,v));
    slab(u-.045,u+.045,v-.045,v+.045,foot-.17,h-foot+.19,TR.TE);
  }
  for(let u=l+.42;u<r-.2;u+=.74){
    const p=at(u,d+.53),q=at(u,d+1.34),y=gh(...p)+.65;
    surveyRail(Tm,p,q,y,y+.07,.027,TR.LG);
    for(const v of [d+.53,d+1.34])slab(u-.025,u+.025,v-.03,v+.03,y-.67,.69,TR.LG);
  }
}
function familyShelter(F,Tm,e,key){
  const face=streetFacade(F,Tm,e.a,e.c,e.n),{w,at,slab}=face;
  // Covered parking-side footpath at the short end, then along the east side of 933.
  const short=w<24,l=short?-.75:1.2,r=short?w*.89:key==="933"?w*.89:w*.30;
  const outer=short?6.0:key==="933"?3.4:2.55,inside=outer-(short?3.3:key==="933"?2.6:1.8);
  const y=gh(...at((l+r)/2,outer))+2.78;
  surveyPaving(Tm,at,l,r,inside,outer);
  const count=Math.max(3,Math.ceil((r-l)/3.0));
  const crown=d=>y+.38*Math.sin((d-inside)/(outer-inside)*Math.PI);
  for(let row=0;row<6;row++){
    const d0=inside+(outer-inside)*row/6,d1=inside+(outer-inside)*(row+1)/6;
    const v=(u,d,t)=>{const p=at(u,d);return[p[0],crown(d),p[1],0,1,0,...tileUV(TL.GTE,t,row/6),.78,0,0];};
    quad(F,v(l,d0,0),v(r,d0,1),v(r,d1,1),v(l,d1,0));
    for(let j=0;j<=count;j++){
      const u=l+(r-l)*j/count;
      surveyRail(Tm,at(u,d0),at(u,d1),crown(d0)+.012,crown(d1)+.012,.033,TR.LG);
    }
  }
  for(const d of [inside,outer]){
    slab(l,r,d-.055,d+.055,y-.13,.17,TR.LG);
    for(let j=0;j<=count;j++){
      const u=l+(r-l)*j/count,foot=gh(...at(u,d));
      slab(u-.048,u+.048,d-.06,d+.06,foot-.12,y-foot+.14,TR.LG);
    }
  }
}
// 933동 동쪽(로드뷰 1212805648, 2026-07): 풀밭 위로 1m 들린 콘크리트 덱 복도. 흰 가로판 난간, 청록 기둥, 벽에서 내려오는 골판 지붕, 남쪽 끝은 둥근 지붕 계단
function familyDeck(F,Tm,e){
  const s=streetFacade(F,Tm,e.a,e.c,e.n),{w,at,slab}=s,l=4.4,r=w-.05,d=2.75;
  const floor=Math.max(gh(...at(l+1,d)),gh(...at((l+r)/2,d)),gh(...at(r-1,d)))+.55,n=Math.round((r-l)/3.2);
  slab(l,r,-.05,d,floor-.24,.24,TR.LG);
  const roof=(u,v)=>{const p=at(u,.04+(d+.30)*v);return [p[0],floor+3.05-.62*v,p[1],0,1,0,...tileUV(TL.GTE,(u-l)/(r-l)*4%1,v),.86,0,0];};
  for(let j=0;j<n;j++){
    const a=l+(r-l)*j/n,c=l+(r-l)*(j+1)/n;
    quad(F,roof(a,0),roof(c-.001,0),roof(c-.001,1),roof(a,1));
    for(const h of [.20,.50,.80])slab(a,c,d-.10,d-.06,floor+h,.17,TR.W);
  }
  slab(l,r,d-.13,d-.03,floor+1.08,.06,TR.TE);slab(l,r,d-.13,d+.02,floor+2.38,.13,TR.TE);
  for(let j=0;j<=n;j++){
    const u=l+(r-l)*j/n,foot=gh(...at(u,d-.4));
    slab(u-.055,u+.055,d-.14,d-.03,floor,2.44,TR.TE);
    if(j%2===0)slab(u-.18,u+.18,d-.75,d-.40,foot-.2,Math.max(.1,floor-.24-foot+.2),TR.LG);
  }
  // 남쪽 끝 계단과 그 위 둥근 지붕
  const low=gh(...at(l-3.4,1.6)),steps=Math.max(3,Math.round((floor-low)/.16));
  for(let j=0;j<steps;j++)slab(l-3.0*(j+1)/steps,l-3.0*j/steps+.02,.55,d-.1,low-.2,(floor-low)*(1-(j+1)/(steps+1))+.2,TR.LG);
  for(let j=0;j<6;j++){
    const V=(u,k)=>{const t=k/6*Math.PI,p=at(u,1.62-1.32*Math.cos(t));return [p[0],floor+1.75+.62*Math.sin(t),p[1],0,1,0,...tileUV(TL.GTE,.5,k/6),.86,0,0];};
    quad(F,V(l-3.3,j),V(l+.3,j),V(l+.3,j+1),V(l-3.3,j+1));
  }
  for(const u of [l-3.2,l+.2])for(const q of [.32,d+.17]){const foot=gh(...at(u,q));slab(u-.05,u+.05,q-.05,q+.05,foot-.1,floor+1.78-foot+.1,TR.TE);}
}
// In the six brick undergraduate halls, each strip of room windows is behind
// a wall-width masonry pier. The white spandrels stop at the window reveals.
function undergraduateWindows(F,Tm,e,k,count,f,base,fh){
  const a=e.a,c=e.c,u=k/count,v=(k+1)/count;
  const point=t=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];
  const s=streetFacade(F,Tm,point(u),point(v),e.n),w=s.w,y=base+f*fh;
  const l=w*.26,r=w*.74,back=-.20;
  s.panel(0,l,y,fh,0,TL.DRKb);
  s.panel(r,w,y,fh,0,TL.DRKb);
  const reveal=(x,n)=>{
    const p=s.at(x,back),q=s.at(x);
    facilityFace(F,p,q,n,y,y+fh,TL.DRKb);
  };
  const axis=s.at(1),start=s.at(0),normal=[axis[0]-start[0],axis[1]-start[1]];
  reveal(l,normal);reveal(r,normal.map(x=>-x));
  // 창은 층의 절반이 안 되고 위아래에 흰 띠가 붙는다. 띠 사이는 벽돌(2026년 7월 로드뷰 922, 925동).
  s.panel(l,r,y-.02,fh+.04,-.20,TL.DRKb);
  s.panel(l,r,y+1.02,1.34,-.15,GLASS_START+2);
  s.panel(l,r,y+.54,.48,-.10,TL.WHITE_END);
  s.panel(l,r,y+2.36,.24,-.10,TL.WHITE_END);
  s.panel(l,r,y+1.02,.065,-.13,TL.DGRb);
  s.panel(l,r,y+1.52,.05,-.13,TL.DGRb);
  const middle=(l+r)/2;s.panel(middle-.03,middle+.03,y+1.02,1.34,-.13,TL.DGRb);
}
function courtyardRoom(F,Tm,e,k,count,f,base,fh,tile,opening){
  const point=t=>[e.a[0]+(e.c[0]-e.a[0])*t,e.a[1]+(e.c[1]-e.a[1])*t];
  const s=streetFacade(F,Tm,point(k/count),point((k+1)/count),e.n);
  policyWindows(F,Tm,s,e.n,0,s.w,base+f*fh,fh,1,tile,opening);
}

// 연구공원 섬 남동쪽 지하 주차장 환기구: 흰 벽에 검은 비늘창, 유리 네모뿔 지붕(1212805524 에서 앞면 두 모서리를 잼)
function ventHouse(F,Tm){
  const u=[-.475,.88],v=[.88,.475],W=8.6,D=8,ry=Math.atan2(u[1],u[0]),at=(a,b)=>[819.65+u[0]*a+v[0]*(b+D/2),-391.4+u[1]*a+v[1]*(b+D/2)];
  const grade=[[-W/2,-D/2],[W/2,-D/2],[W/2,D/2],[-W/2,D/2]].map(([a,b])=>gh(...at(a,b))),y=gh(...at(0,-D/2-.6))+.05,low=Math.min(...grade)-.3,top=y+2.72;
  boxF(F,Tm,at(0,0),low,W,top-low,D,ry,TL.WHITE_END,null,top-low);
  boxT(Tm,at(0,0),top,W+.36,.30,D+.36,ry,TR.DG);
  for(const [n,span,half] of [[[0,-1],W,D/2],[[0,1],W,D/2],[[-1,0],D,W/2],[[1,0],D,W/2]])for(const t of [-.31,0,.31]){
    const a=n[0]?n[0]*(half+.02):t*span,b=n[0]?t*span:n[1]*(half+.02),r=ry+(n[0]?Math.PI/2:0);
    boxT(Tm,at(a,b),y+.72,1.32,1.38,.09,r,TR.BK,.7);for(let k=0;k<5;k++)boxT(Tm,at(a+n[0]*.05,b+n[1]*.05),y+.86+k*.26,1.24,.05,.07,r,TR.DG);
  }
  const eave=top+.30,rise=2.45,c=[[-W/2-.1,-D/2-.1],[W/2+.1,-D/2-.1],[W/2+.1,D/2+.1],[-W/2-.1,D/2+.1]],apex=at(0,0);
  for(let i=0;i<4;i++){
    const p=at(...c[i]),q=at(...c[(i+1)%4]),m=[(p[0]+q[0])/2-apex[0],(p[1]+q[1])/2-apex[1]],l=Math.hypot(...m),L=Math.hypot(rise,l),n=[m[0]/l*rise/L,l/L,m[1]/l*rise/L];
    const V=(P,h,a,b)=>[P[0],h,P[1],...n,...tileUV(TL.PYR,a,b),1,0,0];
    const ccw=(q[0]-p[0])*(apex[1]-p[1])-(q[1]-p[1])*(apex[0]-p[0])>0;
    if(ccw)tri(F,V(q,eave,1,0),V(p,eave,0,0),V(apex,eave+rise,.5,1));else tri(F,V(p,eave,0,0),V(q,eave,1,0),V(apex,eave+rise,.5,1));
  }
}
function dormUtilityCage(F,Tm,e,key,share=key==="921"?.75:.26){
  const face=streetFacade(F,Tm,e.a,e.c,e.n),{w,at,slab}=face;
  const center=w*share,left=center-1.6,right=center+1.6;
  const level=gh(...at(center,2.08));
  slab(left+.30,right-.36,.45,1.54,level,1.61,TR.LG);
  for(const d of [.24,2.03]){
    for(const u of [left,center,right])slab(u-.045,u+.045,d-.035,d+.035,level-.06,2.01,TR.GR);
    for(const h of [.15,.72,1.28,1.88])slab(left,right,d-.025,d+.025,level+h,.038,TR.GR);
    for(let j=1;j<17;j++){const u=left+(right-left)*j/17;slab(u-.012,u+.012,d-.016,d+.016,level+.12,1.77,TR.GR);}
  }
  for(const u of [left,right])for(const h of [.15,.72,1.28,1.88])
    slab(u-.027,u+.027,.24,2.03,level+h,.038,TR.GR);
}

function* buildOne(b,key,MF,MFd,MT,batch){
  const S=SPEC[key];let P0=clean(b.p);if(P0.length<3)return null;
  if(key==="922"&&P0.length===8){
    // Two July 2026 street cameras stand on the walk west of the north wing.
    // The mapped wall covered this walk at (722.53,-128.94).
    P0=P0.map(([x,z],i)=>[x+(i===0||i===7?3.1:0),z]);
    b.walkThrough=(x,z,pad=0)=>!pip(x,z,P0)&&edgeDist(x,z,P0)>pad;
  }
  const genetics=streetDetails&&key==="105"?geneticsFrame():null;
  if(genetics)P0=genetics.original(P0);
  const garage=key==="917"?window.Parking917:null;
  if(garage){
    const east=edgeFacing(P0,[1,0]);
    P0=P0.map((v,i)=>i===east.i||i===(east.i+1)%P0.length?[v[0]-3.05,v[1]]:v);
    b.walkThrough=garage.walkThrough;
  }
  const daycareOutline=key==="941-1"&&P0.length===8?P0:null;
  if(daycareOutline)P0=daycareCourtyard(daycareOutline);
  // 가족생활관 네 직사각형 OSM 외곽 안에서 실제로는 중간에 주동과 박공지붕이 어긋난다.
  // 935동은 지도에 이미 두 주동의 단차가 있다.
  let familyHalves=null;
  if(S.family&&P0.length===4){
    const edge=longestEdge(P0),u=[(edge.c[0]-edge.a[0])/edge.L,(edge.c[1]-edge.a[1])/edge.L];
    const v=[-u[1],u[0]],{rect,w,d}=facilityFrame(P0,u,v);
    // 항공사진(2026-01-01)의 기와지붕: 931, 932는 서쪽 토막이 북쪽으로, 933, 934는 북쪽 토막이 동쪽으로 4~5m 어긋난다
    const step=Math.min(d*.26,5),mid=w*.5;
    const first=rect(0,0,mid,d-step),second=rect(mid,step,w,d);
    P0=[first[0],first[1],second[0],second[1],second[2],second[3],first[2],first[3]];
    familyHalves=[first,second];
  }
  // A custom exterior may adjust individual colour channels after drawing a bar.
  const F=batch(),Tm=batch(!!S.exterior);windowBuilding=b;windows.begin(b,F);sd=Math.floor(hashS(key)*1e6)+3;CELL=Math.floor(hashS(key+"c")*3000);
  let gmax=-1e9,gmin=1e9;for(const v of P0){const h=gh(v[0],v[1]);gmax=Math.max(gmax,h);gmin=Math.min(gmin,h);}
  // 외곽선 안쪽 몇 점도
  const cc=b.c;{const h=gh(cc[0],cc[1]);if(pip(cc[0],cc[1],P0))gmax=Math.max(gmax,h);}
  const photoSide={"900":3,"901":6,"902":6,"903":9,"945":3,"950":16}[key];
  const photoEdge=photoSide==null?null:surveyEdge(b.p,photoSide);
  const shops=key==="901"?edgeFacing(P0,[-1,.1]):null;
  let level=gmax+.15;
  if(photoEdge){
    const {a,c,n}=photoEdge;
    level=gh((a[0]+c[0])*.5+n[0],(a[1]+c[1])*.5+n[1])+.10;
  }
  // 921's long north wing climbs the hill. The east porch enters at the lower
  // forecourt, from which the photographed four storeys are visible.
  const dormPorch=key==="921"?edgeFacing(P0,[1,0]):key==="922"?surveyEdge(P0,7):null;
  if(key==="915")level=gh(591.7,-316.2)+.18;
  if(key==="942")level=gh(850.3,-423)+.18;
  if(key==="919"){
    // The east entrance and the photographed ground-floor window band share this level.
    level=gh(680,-128)+.12;
  }
  if(garage){
    level=garage.floor(garage.front,garage.centre)+6.30;
    parkingPortal917(F,Tm,garage);
  }
  if(dormPorch){
    const {a,c,n}=dormPorch;
    level=gh((a[0]+c[0])/2+n[0],(a[1]+c[1])/2+n[1])+.12;
  }
  if(S.registeredHeight&&!S.exterior){
    // 측량 원점이 없으므로 산쪽 꼭짓점 대신 외벽 주변 지반의 길이 가중 평균에서 대장 높이를 잰다.
    level=window.BuildingGeometry.perimeterGrade(P0,gh);
  }
  const fh=S.fh,nf=S.fl,Y0=level;const FMIN=-Math.max(0,Math.ceil((Y0-(gmin-0.6))/fh-0.02));
  if(S.exterior){
    // CJ의 동쪽 현관은 서쪽 조경 기단보다 약 한 층 높다.
    const y=key==="152"?gh(55,-471)+.10:key==="152-1"?Math.min(gmax+.08,gmin+fh):gmin+.08;
    const outline=key==="57"||key==="57-1"?b.p:P0; // collinear survey corners mark the doors and change of wing
    const walls=S.exterior(F,Tm,outline,y,S,true);
    const {top,count}=walls.next?yield* walls:walls;
    streetDetails?.details(F,Tm,b,key,outline,y,top);
    return yield* installSouth(b,key,S,F,Tm,MF,MFd,MT,gmin,top,key==="152-1"?-1:0,count);
  }
  const lens=[];for(let i=0;i<P0.length;i++){const c=P0[(i+1)%P0.length];lens.push(Math.hypot(c[0]-P0[i][0],c[1]-P0[i][1]));}
  const med=lens.slice().sort((x,y)=>x-y)[Math.floor(lens.length/2)];
  const altOn=e=>{const a=S.alt;if(!a)return false;if(a.when==="odd")return e.i%2===1;if(a.when==="even")return e.i%2===0;if(a.when==="short")return e.L<med*0.999&&e.L<Math.max(...lens)*0.75;if(a.when==="long")return e.L>=med;return false;};
  const mark=WALL_MARKS[key];
  const markingFace=mark?edgeFacing(P0,[mark[0],mark[1]]):null;
  // 97동 동측의 열린 두 층은 2025년 9월 정면 거리뷰에서 양끝의 유리 계단실 사이에 보인다.
  const openGallery=key==="97"?edgeFacing(P0,[1,0]):null;
  const towers=GRADUATE_TOWERS[key];
  const substationBay=e=>e.n[0]<-.48;
  const tileFn=(tierBase)=>(e,k,nb,f)=>{
    if(key==="68-1"&&f>=0&&substationBay(e))return -1;
    if(genetics&&f>=0&&e.n[0]>.20&&e.n[1]<-.80)return -1;
    if(photoEdge&&segDist((e.a[0]+e.c[0])/2,(e.a[1]+e.c[1])/2,photoEdge.a,photoEdge.c)<.12)return -1;
    if(shops&&e.i===shops.i&&f===0)return -1;
    if(towers&&f>=0){
      // 901동은 가운데 네 층의 외곽선에 꼭짓점이 더 있어 변 번호 대신 자리로 견준다
      const middle=[(e.a[0]+e.c[0])/2,(e.a[1]+e.c[1])/2];
      if(towers.some(([i])=>segDist(...middle,P0[i],P0[(i+1)%P0.length])<.12))return -1;
      if(key==="901"&&f>=2&&f<6&&edgeDist(...middle,P0)>.5)return e.L>5?TL.BTL_DARK:TL.BTL_BLANK;
    }
    if(key==="900"&&e.i===4&&f>=0)return TL.BTL_BLANK;
    if(key==="900"&&e.i===7&&f>=0)return -1;
    if(key==="945")return k%5===1?TL.GBL:TL.DRKb;
    if(key==="901"&&f===0&&(e.i===5||e.i===7||e.i===8))return TL.BTL;
    if(key==="915"&&f<=0&&e.n[0]>.9)return TL.GLOBAL_BLANK;
    if(garage&&e.n[0]>.99){
      if(f<0)return -1;
      const z=e.a[1]+(e.c[1]-e.a[1])*(k+.5)/nb;
      if(f>=1&&f<=3&&Math.abs(z-garage.centre)<6){
        parkingBalcony917(F,Tm,e,k,nb,Y0+f*fh,fh);return -1;
      }
      return TL.GLOBAL;
    }
    if(dormPorch&&e.i===dormPorch.i&&f===0){
      const first=Math.floor((nb-2)/2);
      if(k===first||k===first+1)return -1;
    }
    if(openGallery&&e.i===openGallery.i&&f>=0)return -1;
    if(key==="919"&&e.n[0]>.95&&e.L>34&&Math.abs((k+.5)/nb-.5)<.084&&f<2){
      // Two bays under the east wing form a deep entrance with glazing at the back.
      if(f===1&&k===Math.floor(nb/2)-1){
        const at=(u,d)=>[e.a[0]+(e.c[0]-e.a[0])*u+e.n[0]*d,e.a[1]+(e.c[1]-e.a[1])*u+e.n[1]*d];
        const lo=(Math.floor(nb/2)-1)/nb,hi=lo+2/nb,head=Y0+1.55*fh;
        const rotation=Math.atan2(e.c[1]-e.a[1],e.c[0]-e.a[0]);
        const foot=Math.min(Y0,gh(...at(.5,-3)))-.26;
        facilityFace(F,at(lo,0),at(hi,0),e.n,head,Y0+2*fh,TL.WHITE_END,2);
        facilityFace(F,at(lo,-3.3),at(hi,-3.3),e.n,foot,head,TL.STO,2);
        for(const u of [lo,hi])boxT(Tm,at(u,-1.62),foot,.20,head-foot,3.38,rotation,TR.W);
        boxT(Tm,at((lo+hi)/2,-1.65),head-.12,e.L*(hi-lo),.13,3.37,rotation,TR.W);
      }
      return -1;
    }
    if(key==="104"&&(e.n[1]>.84||e.n[0]<-.80&&(e.a[1]+(e.c[1]-e.a[1])*(k+.5)/nb)>820)){
      if(f<0)return -1; // the daylight parking floor follows the street grade
      const a=[e.a[0]+(e.c[0]-e.a[0])*k/nb,e.a[1]+(e.c[1]-e.a[1])*k/nb];
      const c=[e.a[0]+(e.c[0]-e.a[0])*(k+1)/nb,e.a[1]+(e.c[1]-e.a[1])*(k+1)/nb];
      const s=streetFacade(F,Tm,a,c,e.n),w=s.w,local=gh(...s.at(w*.5,.07)),head=Y0+fh;
      if(f===0){
        s.panel(0,w,local-.25,Math.max(.30,head-local+.25),-4.15,TL.STNb);
        s.slab(0,w,-4.2,.07,head-.27,.27,TR.W);
        if(k%2===0)s.slab(0,.43,-.50,.02,local-.13,Math.max(.18,head-local+.13),TR.W);
      }else{
        s.panel(0,w*.30,head,fh,0,TL.BTL_BLANK);
        s.panel(w*.30,w,head,fh,0,TL.WHITE_END);
      }
      return -1;
    }
    if(key==="201"&&f>=0)return -1;
    if(/^92[1-6]$/.test(key)&&f>=0&&(e.L>=14||key==="923"&&e.i===0||key==="922"&&e.i===0)){
      undergraduateWindows(F,Tm,e,k,nb,f,Y0,fh);return -1;
    }
    if(key==="80"&&(e.n[0]<-.7||e.n[1]>.90)&&e.L>=15&&f>=0){
      courtyardRoom(F,Tm,e,k,nb,f,Y0,fh,TL.REDb,{width:.69,sill:1.04,head:fh-1.0,depth:.20,horizontals:[.68],verticals:[.48]});
      return -1;
    }
    if(daycareOutline&&e.i===1&&f>=0)return -1;
    if(daycareOutline&&(e.i===4||e.i===5))return f<0?TL.STO:-1;
    if(key==="941-1"&&((daycareOutline?e.i===0:e.n[1]<-.76)||e.n[0]>.88)){
      if(f<0)return e.n[1]<-.76?TL.WHITE_END:TL.MTLb;
      const front=e.n[1]<-.76,left=(k+.5)/nb;
      const slit=front&&left>.68&&f>0, square=!front&&k%3===1&&f>0;
      if(!square&&!slit)return front?TL.WHITE_END:TL.MTLb;
      // High slits in the concrete return and square punched openings in the metal street wall.
      const y=Y0+f*fh,w=e.L/nb;
      const at=(u,d=0)=>[e.a[0]+(e.c[0]-e.a[0])*(k+u)/nb+e.n[0]*d,e.a[1]+(e.c[1]-e.a[1])*(k+u)/nb+e.n[1]*d];
      const wall=front?TL.WHITE_END:TL.MTLb,leftEdge=front?.02:.18,rightEdge=front?.93:.82;
      const sill=y+(front?2.08:.96),head=sill+(front?.27:1.66);
      facilityFace(F,at(0),at(1),e.n,y,sill,wall);facilityFace(F,at(0),at(1),e.n,head,y+fh,wall);
      facilityFace(F,at(0),at(leftEdge),e.n,sill,head,wall);facilityFace(F,at(rightEdge),at(1),e.n,sill,head,wall);
      facilityFace(F,at(leftEdge,-.22),at(rightEdge,-.22),e.n,sill,head,GLASS_START+2);
      const ry=Math.atan2(e.c[1]-e.a[1],e.c[0]-e.a[0]),width=w*(rightEdge-leftEdge);
      for(const u of [leftEdge,rightEdge])boxT(Tm,at(u,-.11),sill,.06,head-sill,.23,ry,TR.DG);
      for(const h of [sill,head-.05])boxT(Tm,at((leftEdge+rightEdge)/2,-.11),h,width,.05,.23,ry,TR.DG);
      return -1;
    }
    if(key==="941"&&e.L>=8&&f>=1){
      if(k%3!==1)return TL.TAN;
      const side=streetFacade(F,Tm,e.a,e.c,e.n);policyWindows(F,Tm,side,e.n,e.L*k/nb,e.L*(k+1)/nb,Y0+f*fh,fh,1,TL.TAN,{width:.66,sill:1.0,head:2.6,glass:GLASS_START+2,verticals:[.33,.67],horizontals:[]});
      return -1;
    }
    if(key==="941"&&e.n[0]>.65&&e.L>6&&f===0){
      const y=Y0+fh*.61,side=streetFacade(F,Tm,e.a,e.c,e.n),l=e.L*k/nb,r=e.L*(k+1)/nb;
      side.panel(l,r,Y0,fh*.61,0,TL.TAN);side.panel(l,r,y,fh*.24,-.085,GLASS_START+2);
      side.panel(l,r,y+fh*.24,fh*.15,0,TL.TAN);side.slab(l,l+.065,-.09,.02,y,fh*.24,TR.BR);
      return -1;
    }
    if((key==="904"||key==="905")&&f===0&&e.L>=9)return TL.WTE;
    if(/^90[0-6]$/.test(key)&&e.L>=9&&f>0){
      // 904, 905동은 한 층 걸러 두세 칸의 창을 적갈색 판이 잇는다. 어느 칸인지는 로드뷰에서 보인 면만 맞고 나머지는 추정.
      if(key==="904"||key==="905"){
        if(markingFace&&e.i===markingFace.i&&f===nf-1&&k===1)return TL.BTL_BLANK;
        return f%2===1&&(k+f*2+e.i)%5<2?TL.BTL_PAIR:TL.BTL;
      }
      return (S.ends&&nb>=5&&(k===0||k===nb-1))?TL.BTL_BLANK:TL.BTL;
    }
    if(key==="916"&&e.n[0]>.90&&f>0&&Math.abs((k+.5)/nb-.5)<.18){
      const first=e.L*k/nb,last=e.L*(k+1)/nb,side=streetFacade(F,Tm,e.a,e.c,e.n),y=Y0+f*fh;
      side.panel(first,last,y,fh,-1.9,TL.STO);
      side.slab(first,last,-1.94,.10,y-.13,.25,TR.W);
      side.rail(first,last,y+.10,-.03);
      // 양 끝에서 하늘이 비치지 않게 옆벽과 맨 위 천장을 막는다
      for(const [edge,out] of [[first,k-1],[last,k+1]])if(Math.abs((out+.5)/nb-.5)>=.18){
        const p0=side.at(edge),p1=side.at(edge+(edge===first?1:-1));
        facilityFace(F,side.at(edge,-1.9),p0,[p1[0]-p0[0],p1[1]-p0[1]],y,y+fh,TL.GLOBAL_BLANK);
      }
      if(f===nf-1||f===nf-3)side.slab(first,last,-1.94,.02,y+fh-.10,.10,TR.W);
      if(k===Math.round(nb/2)-1)side.slab(first-.09,first+.09,-1.94,.09,y,fh,TR.BE);
      return -1;
    }
    if(key==="915"&&f>=1&&e.n[1]>.85){
      courtyardRoom(F,Tm,e,k,nb,f,Y0,fh,TL.GLOBAL_BLANK,{width:.54,sill:.78,head:fh-.60,depth:.29,horizontals:[.67],verticals:[.51]});return -1;
    }
    if(S.globalRoof&&f>=0&&e.L>=8){
      const yard=[565-b.c[0],-376-b.c[1]],facing=(yard[0]*e.n[0]+yard[1]*e.n[1])/Math.hypot(...yard);
      const first=Math.floor((nb-2)/2);
      if(f>=1&&facing>.78&&nb>=5&&(k===first||k===first+1)){
        if(k===first){
          const left=e.L*first/nb,width=e.L*2/nb,ux=(e.c[0]-e.a[0])/e.L,uz=(e.c[1]-e.a[1])/e.L;
          const at=(u,d)=>[e.a[0]+ux*(left+u)+e.n[0]*d,e.a[1]+uz*(left+u)+e.n[1]*d];
          const y=Y0+f*fh,ry=Math.atan2(uz,ux);
          facilityFace(F,at(0,-1.18),at(width,-1.18),e.n,y,y+fh,TL.STO,2);
          for(const u of [.10,width-.10])boxT(Tm,at(u,-.49),y,.19,fh,1.39,ry,TR.W);
          boxT(Tm,at(width*.5,-.42),y-.10,width,.30,1.58,ry,TR.W);
          boxT(Tm,at(width*.5,.32),y+.91,width-.22,.078,.076,ry,TR.DG);
          for(let pin=0;pin<=12;pin++)boxT(Tm,at(.13+(width-.26)*pin/12,.315),y+.13,.031,.80,.032,ry,TR.DG);
        }
        return -1;
      }
      return TL.GLOBAL;
    }
    if(key==="80-1"){
      if((e.i===4||e.i===5)&&f>=0){
        const s=streetFacade(F,Tm,e.a,e.c,e.n),l=e.L*k/nb,r=e.L*(k+1)/nb,y=Y0+f*fh;
        if(f===nf-1){
          facadeGlass(F,Tm,s,l,r,y,y+fh-.18,-.1,2);s.slab(l,r,-.13,.15,y+fh-.18,.18,TR.LG);
        }else if(f>=1){
          const sill=f===1?.58:0,head=f===1?fh:fh-.65;
          policyWindows(F,Tm,s,e.n,l,r,y,fh,1,TL.REDb,{width:.45,sill,head,depth:.29,horizontals:[.70],verticals:[]});
        }else s.panel(l,r,y,fh,0,TL.STNb);
        return -1;
      }
      if(e.i>=1&&e.i<=3)return -1;
      const u=(k+.5)/nb,head=e.n[0]<-.65&&e.n[1]<-.45;
      const yard=e.n[0]>.45&&e.n[1]<-.70,service=e.n[0]<-.4&&e.n[1]>.72;
      const glazed=head||yard&&u>.57||service&&u<.35;
      if(f<0)return TL.STNb;
      if(glazed)return f===0?TL.STO:TL.GCL;
      if(f===nf-1)return yard?TL.GCL:service?TL.MTLb:TL.WHITE_END;
      if(yard&&u<=.57&&f>0)return -1;
      if(yard&&u>.355&&u<.61&&f===0)return TL.STO;
      if(f===0)return TL.STNb;
      return k%3===1?TL.RED:TL.REDb;
    }
    if(markingFace&&key!=="105"&&e.i===markingFace.i&&f===nf-1&&Math.abs((k+.5)/nb-mark[2])*e.L<(mark[4]+e.L/nb)*.5){
      if(key==="104-1")return TL.STNb;
      if(key==="137-1")return TL.DGRb;
      return key==="946"?TL.WHITE_END:S.blank;
    }
    if(f===0&&tierBase!=null)return tierBase;
    if(f===0&&S.base!=null&&S.base!=="pil")return S.base;
    if(S.floorTile&&S.floorTile[f]!=null&&!altOn(e))return S.floorTile[f];
    let W=S.wall,Bk=S.blank;if(altOn(e)){W=S.alt.tile;Bk=S.alt.blank;}

    if(key==="918"&&f>=0&&e.L>21&&e.n[0]<-.43){
      courtyardRoom(F,Tm,e,k,nb,f,Y0,fh,TL.DRKb,{width:.70,sill:.53,head:fh-.30,depth:.23,horizontals:[.31],verticals:[.50]});
      return -1;
    }
    if(key==="918"){
      // 남북 두 복도 날개의 끝벽과 굽은 연결점은 밝은 석재로 마감된다.
      if(e.L<12)return k===Math.floor(nb/2)&&f>0?TL.STN:TL.STNb;
      return k===0||k===nb-1?TL.STNb:TL.DORM_TILE;
    }
    if(e.L<6)return Bk;
    if(key==="946"){
      if(e.n[0]<-.70&&e.L>17&&f>=0){
        const side=streetFacade(F,Tm,e.a,e.c,e.n),l=e.L*k/nb,r=e.L*(k+1)/nb,y=Y0+f*fh;
        if(f===nf-1){
          side.panel(l,r,y,fh,-.30,GLASS_START+2);side.slab(l,r,-.32,.19,y+fh-.28,.29,TR.W);
          side.slab(l,l+.14,-.32,.19,y,fh,TR.W);return -1;
        }
        if(f%3===0||f===nf-2)side.slab(l,r,.01,.27,y+fh-.15,.23,TR.W);
      }
      if(e.n[0]<-.92&&e.L<22&&k>=nb-2)return TL.WHITE_END;
      if(e.n[1]>.96&&e.L<11&&e.a[0]>648)return TL.WHITE_END;
      if(f<0)return f===-1?TL.STO:TL.STNb;
      if(k>0&&k%4===0&&f===0){
        const u=k/nb,x=e.a[0]+(e.c[0]-e.a[0])*u,z=e.a[1]+(e.c[1]-e.a[1])*u;
        const ry=Math.atan2(e.c[1]-e.a[1],e.c[0]-e.a[0]);
        boxT(Tm,[x+e.n[0]*.08,z+e.n[1]*.08],Y0,.38,nf*fh+.21,.23,ry,TR.W);
      }
      return (k+Math.floor(f/2))%3===1?TL.BK_LEFT:TL.BK_RIGHT;
    }
    if(S.family){
      if(e.L<19)return TL.FAMILY_END;
      // The campus-map view of 932 shows a brick pier between the pairs of
      // room windows, and a circular stair window between the other pairs.
      if(k%4===3)return TL.FAMILY_END;
      return k%4===1?TL.OCULUS:TL.FAMILY;
    }
    if(S.stairHeads&&e.L>6){
      // 919동: 끝 벽은 아래 세 층이 분홍 도는 베이지, 북쪽 긴 면은 흰 벽 사이에 발코니 창 띠와 연어색 난간벽(1198672590, 1212805054)
      if(altOn(e))return f<3?TL.APW:Bk;
      if(e.n[1]<-.7&&e.L>18&&f>=0)return k%4===0?TL.DORM_WHITE:k%4===2?((k>>2)+f&1?TL.BK_LEFT:TL.BK_RIGHT):TL.APS;
    }
    if(S.stripe&&k%S.stripe.every===1)return S.stripe.tile;
    if(S.strip&&e.L>=med&&nb>=4&&S.strip.at.some(t=>k===Math.floor(nb*t)))return S.strip.tile;
    if(S.ends&&nb>=5&&(k===0||k===nb-1))return Bk;
    if(S.sparse&&(k%S.sparse)!==1)return Bk;
    if(S.low&&f<S.low.n)return S.low.tile;
    if(f<0)return W;
    return window.CampusFacades60?.wallTile(key,W,TL)??W;};
  // 글로벌생활관 상단은 마당 쪽 모서리가 물러나 테라스가 드러난다.
  // 사진의 비례로 깎되 각 동의 실제 외곽에서 짧은 변과 오목한 꼭짓점은 제외한다.
  let terrace=null;
  if(S.globalRoof){
    let nearest=Infinity;
    for(let i=0;i<P0.length;i++){
      const prev=P0[(i+P0.length-1)%P0.length],v=P0[i],next=P0[(i+1)%P0.length];
      const inDist=Math.hypot(prev[0]-v[0],prev[1]-v[1]),outDist=lens[i];
      if(Math.min(inDist,outDist)<12)continue;
      const score=Math.hypot(v[0]-565,v[1]+376);
      if(score>=nearest)continue;
      const depth=key==="917"?.92:key==="915"?.61:.50;
      const a=[v[0]+(prev[0]-v[0])*depth,v[1]+(prev[1]-v[1])*depth];
      const span=key==="917"?.34:.29;
      const c=[v[0]+(next[0]-v[0])*span,v[1]+(next[1]-v[1])*span];
      const q=[a[0]+c[0]-v[0],a[1]+c[1]-v[1]];
      if(!pip(q[0],q[1],P0))continue;
      nearest=score;
      terrace={upper:[...P0.slice(0,i),a,q,c,...P0.slice(i+1)],deck:[a,v,c,q]};
    }
  }
  const tiers=(S.tiers||[[0,nf,0]]).map(t=>({f0:t[0],f1:t[1],d:t[2],base:t[3]}));
  if(key==="68-1"){
    for(const e of P0.map((a,i)=>surveyEdge(P0,i)).filter(substationBay)){
      const {w,panel,slab}=streetFacade(F,Tm,e.a,e.c,e.n),bay=w>28?Math.min(13,w*.32):w*.76;
      const from=w>28?(e.a[0]<e.c[0]?1.1:w-bay-1.1):(w-bay)*.5,to=from+bay;
      panel(0,w,Y0,fh*nf,0,TL.STNb,Math.max(1,Math.round(w/2.1)));
      panel(from,to,Y0+2*fh+.12,2*fh-.98,.10,GLASS_START+2,4);
      for(const t of [from,to])slab(t-.15,t+.15,.09,.45,Y0+2*fh,.16+2*fh-.95,TR.CR);
      for(let j=1;j<4;j++)slab(from+j*bay/4-.046,from+j*bay/4+.046,.10,.20,Y0+2*fh+.12,2*fh-.98,TR.DG);
      for(const h of [.25,.52,.78])slab(from,to,.11,.21,Y0+2*fh+.12+(2*fh-.98)*h,.074,TR.DG);
      for(let j=0;j<3;j++){
        const center=from+(j+.5)*bay/3;
        panel(center-bay*.105,center+bay*.105,Y0+fh+.72,fh-1.54,.095,GLASS_START+2,1);
      }
      const slot=from>.8?from-.48:to+.41;
      panel(Math.max(0,slot-.16),Math.min(w,slot+.16),Y0+.15,nf*fh-.40,.12,GLASS_START+2,1);
    }
  }
  if(key==="901"){
    // 서쪽 상가 위 높이 네 층에 걸친 큰 패인 중간 입면. 꼭대기 두 층은 다시 앞으로 나온다.
    const face=edgeFacing(P0,[-1,.1]),at=(t,depth)=>[face.a[0]+(face.c[0]-face.a[0])*t-face.n[0]*depth,face.a[1]+(face.c[1]-face.a[1])*t-face.n[1]*depth];
    const a=at(.13,0),c=at(.87,0),backC=at(.87,3),backA=at(.13,3),shelf=[a,c,backC,backA];
    const recessed=[...P0.slice(0,face.i+1),a,backA,backC,c,...P0.slice(face.i+1)];
    tiers[0].f1=2;tiers.push({f0:2,f1:6,d:0,polygon:recessed},{f0:6,f1:8,d:0});
    flat(Tm,shelf,Y0+2*fh+.05,TR.LG);flat(Tm,shelf,Y0+6*fh-.03,TR.LG,.67,[],true);
  }
  if(terrace){tiers[0].f1=nf-2;tiers.push({f0:nf-2,f1:nf,d:0,polygon:terrace.upper});}
  if(key==="201"){
    const wings=nicemWings(P0),y=Y0+3*fh;
    tiers[0].f1=3;
    tiers.push({f0:3,f1:4,d:0,polygon:wings.upper});
    flat(Tm,wings.low,y+0.12,TR.LG,0.94);
    ring(Tm,wings.low,0.16,y-0.12,y+0.48,TR.W,y+0.14);
    yield* nicemWindows(F,Tm,P0,Y0,fh,0,3,wings.cut);
    yield;
    streetDetails?.environmentDeck(F,Tm,b.p);
    yield* nicemWindows(F,Tm,wings.upper,Y0,fh,3,4,wings.cut);
  }
  let polys=[],nW=0,yTop=Y0+nf*fh;
  for(let ti=0;ti<tiers.length;ti++){const t=tiers[ti];let P=t.polygon||P0;if(t.d>0){P=inset(P0,t.d)||inset(P0,t.d*0.5)||P0;}t.P=P;polys.push(P);
    const f0=ti===0?FMIN:t.f0;
    if(ti===0&&S.base==="pil"){// 필로티: 1층은 2.2m 들인 유리벽, 기둥, 천장
      const I=inset(P,2.2)||inset(P,1.2);
      if(I){nW+=yield* wallBays(F,I,Y0,0,1,fh,()=>TL.STO);nW+=yield* wallBays(F,P,Y0,f0,0,fh,tileFn(t.base));
        flat(Tm,P,Y0+fh-0.02,TR.W,0.75,[I],true);
        const pc=S.pilT!=null?S.pilT:TR.W;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const nb=Math.max(1,Math.round(L/7));const nn=outN(a,c,P);
          for(let k=0;k<nb;k++){const tt=k/nb;const q=[a[0]+(c[0]-a[0])*tt-nn[0]*0.45,a[1]+(c[1]-a[1])*tt-nn[1]*0.45];const g0=gh(q[0],q[1]);boxT(Tm,q,Math.min(g0,Y0)-0.4,0.7,Y0+fh-Math.min(g0,Y0)+0.4,0.7,Math.atan2(c[1]-a[1],c[0]-a[0]),pc,0.95);}}
        nW+=yield* wallBays(F,P,Y0,1,t.f1,fh,tileFn(t.base));}
      else nW+=yield* wallBays(F,P,Y0,f0,t.f1,fh,tileFn(t.base));}
    else nW+=yield* wallBays(F,P,Y0,f0,t.f1,fh,tileFn(t.base));
    // 다음 층 묶음과의 사이: 평평한 지붕 띠
    if(ti<tiers.length-1&&key!=="901"){const nx=tiers[ti+1];let Pn=P0;if(nx.d>0)Pn=inset(P0,nx.d)||inset(P0,nx.d*0.5)||P0;const yy=Y0+t.f1*fh;
      if(Pn!==P){if(S.podRoof==="glass"&&ti===0){// 940: 포디움 위 유리 경사 지붕(바깥에서 안으로 3m 오름)
          const Mid=offsetRaw(P,(nx.d)*0.55);const rise=3.2;
          for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const no=outN(P[i],P[j],P);const L=Math.hypot(rise,nx.d*0.55)||1;const nn=[no[0]*rise/L,(nx.d*0.55)/L,no[1]*rise/L];
            const a=P[i],c=P[j],ma=Mid[i],mc=Mid[j];const Ld=Math.hypot(c[0]-a[0],c[1]-a[1]);const nb=Math.max(1,Math.round(Ld/BAYM));
            for(let k=0;k<nb;k++){const t0=k/nb,t1=(k+1)/nb;const L1=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];const A0=L1(a,c,t0),A1=L1(a,c,t1),B0=L1(ma,mc,t0),B1=L1(ma,mc,t1);
              const V=(p,y,fu,fv)=>{const uv=tileUV(TL.PYR,fu,fv);return [p[0],y,p[1],nn[0],nn[1],nn[2],uv[0],uv[1],1,0,0];};quad(F,V(A0,yy,0,0),V(A1,yy,1,0),V(B1,yy+rise,1,1),V(B0,yy+rise,0,1));}}
          flat(Tm,Mid.map(v=>v),yy+rise,TR.RF,0.9,[Pn]);ring(Tm,P,0.4,yy-0.5,yy+0.05,TR.LG);}
        else{ring(Tm,P,0.25,yy-0.4,yy+0.6,S.cap,yy+0.1);flat(Tm,P,yy+0.1,S.roofT,0.88,[Pn]);}}
      else if(S.bands!=null)ring(Tm,P,0.18,yy-0.15,yy+0.15,S.bands);}}
  if(terrace){
    const y=Y0+(nf-2)*fh;
    flat(Tm,terrace.deck,y+0.04,TR.LG,1);
    // 앞쪽 두 변만 외기에 접한다.
    for(let i=0;i<2;i++){
      const a=terrace.deck[i],c=terrace.deck[i+1];
      boxT(Tm,[(a[0]+c[0])/2,(a[1]+c[1])/2],y,Math.hypot(c[0]-a[0],c[1]-a[1]),0.85,0.13,Math.atan2(c[1]-a[1],c[0]-a[0]),TR.LG,1);
    }
  }
  const PT=polys[polys.length-1];
  // 층 띠
  if(S.bands!=null){for(const t of tiers)for(let f=Math.max(key==="919"?2:1,t.f0);f<t.f1;f++){const y=Y0+f*fh;if(S.stairHeads)ring(Tm,t.P,.034,y-.085,y+.065,S.bands);
    else ring(Tm,t.P,.18,y-.16,y+.12,S.bands);}}
  // 붉은 기둥 띠(132): 모서리와 7m 마다
  if(S.pilaster!=null){for(let i=0;i<P0.length;i++){const a=P0[i],c=P0[(i+1)%P0.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const nn=outN(a,c,P0);const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);const nb=Math.max(1,Math.round(L/10.8));
    for(let k=0;k<nb;k++){const tt=k/nb;const q=[a[0]+(c[0]-a[0])*tt+nn[0]*0.2,a[1]+(c[1]-a[1])*tt+nn[1]*0.2];const g0=gh(q[0],q[1]);boxT(Tm,q,g0-0.3,0.55,yTop-g0+0.6,0.4,ry,S.pilaster,0.95);}}}
  // 꼭대기
  if(S.family){for(const half of familyHalves||[PT])familyRoof(F,Tm,half,yTop);}
  else if(/^92[1-6]$/.test(key))dormGables(F,Tm,PT,yTop);
  else if(S.roof==="hip"){hipRoof(Tm,PT,yTop,0.7,Math.min(5,Math.sqrt(Math.abs(area(PT)))*0.25),1.6,S.roofT);}
  else{const cap=S.eave?S.eave.h:0.9;
    if(S.eave){ring(Tm,PT,S.eave.d,yTop,yTop+S.eave.h,S.eave.r,yTop+0.2);}else ring(Tm,PT,0.12,yTop,yTop+cap,S.cap,yTop+0.25);
    flat(Tm,PT,yTop+0.25,S.garden?TR.LG:S.roofT,0.86);}
  let top=yTop+(S.family?1.55:S.roof==="hip"?1.6:(S.eave?S.eave.h:0.9));
  if(shops){
    const s=streetFacade(F,Tm,shops.a,shops.c,shops.n),w=s.w;
    const foot=Math.min(Y0,gh(...s.at(w*.5,1)))-.37,head=Y0+fh;
    facadeGlass(F,Tm,s,0,w,foot,head-.22,-.64,Math.max(3,Math.round(w/1.4)));
    s.slab(0,w,-.68,1.95,head-.24,.33,TR.CR);
    s.slab(0,w,1.72,1.97,head-.37,.16,TR.W);
    s.slab(0,w,-.68,-.53,foot+.94,.10,TR.LG);
    for(const u of [.34,w-.34])s.slab(u-.11,u+.11,-.65,.10,foot,head-foot,TR.CR);
    surveyPaving(Tm,s.at,0,w,.02,2.25);
    // 길 쪽 1층 위는 계단탑 앞까지 길게 나온 테라스다. 흰 처마가 한 줄로 이어지고 그 위에 관목 화단과 난간, 현관 흰 덮개가 있다
    // (카카오 로드뷰 2026년 7월). 실제는 처마 바로 밑이 유리벽이지만, 충돌판이 건물 외곽선까지라 여기서는 기둥만 세워 걸어 들어갈 수 있게 한다.
    const l=-9.2,r=w+3.6,out=8.6,deck=head+.02;
    for(const [a,b,near] of [[l,-6.9,-1],[-6.9,.15,5.8],[.15,r,1.9]]){
      s.slab(a,b,near,out-.2,deck-.30,.30,TR.CR);s.slab(a+(a===l?.35:0),b-(b===r?.35:0),Math.max(near,.6),out-.65,deck,.34,TR.GR);
    }
    s.slab(l-.1,r+.1,out-.22,out+.12,deck-.42,1.02,TR.W);s.slab(l-.1,l+.2,-1,out,deck-.42,1.02,TR.W);s.slab(r-.2,r+.1,1.9,out,deck-.42,1.02,TR.W);
    for(let j=0;j<=7;j++){const u=l+.3+(r-l-.6)*j/7,g=gh(...s.at(u,out-.5))-.3;s.slab(u-.13,u+.13,out-.63,out-.37,g,deck-.3-g,TR.W);}
    for(const h of [.95,1.28])s.slab(l,r,out-.08,out-.03,deck+h-.30,.045,TR.LG);
    for(let j=0;j<=12;j++){const u=l+(r-l)*j/12;s.slab(u-.02,u+.02,out-.08,out-.03,deck+.6,.42,TR.LG);}
    s.slab(-1.6,3.4,3.1,6.9,deck+2.75,.24,TR.W);for(const u of [-1.4,3.2])for(const d of [3.4,6.6])s.slab(u-.12,u+.12,d-.12,d+.12,deck,2.8,TR.W);
    const tower=streetFacade(F,Tm,P0[0],P0[1],outN(P0[0],P0[1],P0));
    facadeGlass(F,Tm,tower,.2,tower.w-.2,foot,head-.35,.05,5);
  }
  if(key==="915"){
    // 915동 북동쪽 모서리에 붙은 한 층짜리 주차 현관(카카오 로드뷰 2026년 7월): 짙은 기둥 위에 석재 처마가 길에서 5m 남짓 높이로 놓이고
    // 길 쪽 두 면이 열려 있다. 안쪽 끝은 비탈에 묻히고 지붕은 화단이다. 깊이와 뒷벽 자리는 추정.
    const s=streetFacade(F,Tm,[577.2,-359.6],[592.6,-359.6],[0,-1]),{w,at,slab,panel}=s,depth=10.6; // u=0 이 길 쪽(동쪽) 끝
    const foot=gh(...at(.6,-.5)),low=Math.min(foot,gh(...at(0,-depth)),gh(...at(w,-depth)))-.5,head=foot+4.1;
    slab(-.40,w,-depth,.45,head,.95,TR.CR);slab(-.25,w,-depth,.30,head+.95,.16,TR.LG);
    slab(.1,w-.1,-depth+.2,-.1,head+1.0,.35,TR.GR);
    panel(0,w,low,head-low,-depth+.5,TL.DGRb,4);
    slab(w-.35,w,-depth,.1,low,head-low,TR.DG);
    for(const [u,d] of [[.35,-.35],[.35,-depth*.5],[.35,-depth+.75],[w*.36,-.35],[w*.70,-.35],[w*.36,-depth*.55]]){
      const g=Math.min(low,gh(...at(u,d))-.3);slab(u-.24,u+.24,d-.24,d+.24,g,head-g,TR.DG);
    }
  }
  if(towers)for(const [i,near] of towers){
    const a=P0[i],c=P0[(i+1)%P0.length],portico=key==="900"&&i===5;
    const s=graduateTower(F,Tm,a,c,outN(a,c,P0),near,Y0,fh,nf,portico);
    if(!portico)continue;
    // 길에서 본 900동 계단탑은 흰 기둥 위에 떠 있고 유리 현관이 그 안쪽에 있다.
    const {w,panel,slab,at}=s,foot=Math.min(Y0,gh(...at(w*.5,1)))-.4,head=Y0+fh;
    facadeGlass(F,Tm,s,0,w,foot,head-.42,-2.1,4);
    slab(-.05,w+.05,-2.15,.12,head-.46,.48,TR.W);
    slab(-1.0,w+.4,.10,1.75,head-.62,.40,TR.W);
    for(const u of [.24,w*.5,w-.24])slab(u-.21,u+.21,-.45,-.03,foot,head-foot-.4,TR.W);
    for(const u of [-.7,w+.1])slab(u-.14,u+.14,1.30,1.58,Math.min(foot,gh(...at(u,1.44))-.2),head-.62-Math.min(foot,gh(...at(u,1.44))-.2),TR.W);
    letterFace(F,"900-N",at(w*.70,.03),outN(a,c,P0),Y0+nf*fh-1.25,1.9,.82);
  }
  if(key==="900"){
    // 903동 마당에서 보이는 남쪽 면도 가운데 세 층이 짙게 들어간다.
    const e=surveyEdge(P0,7),s=streetFacade(F,Tm,e.a,e.c,e.n),{w,panel,slab}=s,l=w*.22;
    for(let f=0;f<nf;f++){
      const y=Y0+f*fh,inset=f>=2&&f<=4,low=f?y:y-1.0,h=fh+(f?0:1);
      panel(0,l,low,h,0,TL.BTL_BLANK,1);
      panel(l,w,low,h,inset?-1.6:0,inset?TL.BTL_DARK:f?TL.BTL:TL.WTE,3);
      if(inset){
        facilityFace(F,s.at(l,-1.6),s.at(l,0),[s.at(1)[0]-s.at(0)[0],s.at(1)[1]-s.at(0)[1]],y,y+fh,TL.BTL_BLANK,1);
        facilityFace(F,s.at(w,-1.6),s.at(w,0),[s.at(0)[0]-s.at(1)[0],s.at(0)[1]-s.at(1)[1]],y,y+fh,TL.BTL_BLANK,1);
      }
    }
    slab(l,w,-1.62,.02,Y0+2*fh-.10,.12,TR.LG);slab(l,w,-1.62,0,Y0+5*fh-.10,.10,TR.BR);
  }
  if(key==="904"||key==="905"){
    // 1층은 흰 벽과 흰 기둥, 그 위로 흰 띠가 둘러 벽돌 층과 나뉜다. 모서리마다 갈색 홈통.
    ring(Tm,P0,.09,Y0+fh-.34,Y0+fh+.03,TR.W);
    for(let i=0;i<P0.length;i++){
      if(lens[i]<14)continue;
      const e=surveyEdge(P0,i),s=streetFacade(F,Tm,e.a,e.c,e.n),count=Math.round(lens[i]/3.6);
      for(let k=0;k<=count;k++){
        const u=clamp(lens[i]*k/count,.16,lens[i]-.16),low=gh(...s.at(u,.5))-.3;
        if(low<Y0+fh-.6)s.slab(u-.15,u+.15,-.02,.24,low,Y0+fh-.3-low,TR.W);
      }
      s.slab(.10,.20,0,.10,Y0+fh,(nf-1)*fh,TR.BR);
    }
  }
  if(key==="905")graduateLink(F,Tm,b);
  if(photoEdge){
    if(key==="945"||key==="950")researchLobby(F,Tm,b,key,photoEdge,fh,nf,Y0);
    if(key==="945")ventHouse(F,Tm);
    else if(key==="900")graduateNorthCourt(F,Tm,photoEdge,Y0,fh,nf);
    else if(key!=="950")graduateEntrance(F,Tm,b,key,photoEdge,nf,fh,Y0);
  }
  if(key==="933"||key==="934"){
    if(key==="933"){
      familyShelter(F,Tm,surveyEdge(b.p,1),key);
      const [,,a,c]=P0;familyDeck(F,Tm,{a,c,n:outN(a,c,P0)});// 물러난 남쪽 토막의 동쪽 면
    }
  }
  if(key==="942"){
    const e=surveyEdge(b.p,6),face=streetFacade(F,Tm,e.a,e.c,e.n);
    b.walkThrough=(x,z,pad=0)=>{
      const [u,d]=facadeCoordinates(face.at,x,z);
      return u>e.L*.4+.55+pad&&u<e.L*.6-.55-pad&&d>-2.0+pad;
    };
  }
  if(key==="921"||key==="924")dormUtilityCage(F,Tm,surveyEdge(b.p,0),key);
  if(key==="921")dormUtilityCage(F,Tm,surveyEdge(b.p,4),key,.60);// 남쪽 끝에도 계단과 우리(1212805466)
  if(key==="201"||key==="125-1"){
    const convention=key==="125-1";
    const e=convention?edgeFacing(P0,[-.92,.39]):longestEdge(PT),ry=Math.atan2(e.c[1]-e.a[1],e.c[0]-e.a[0]);
    const at=(t,v)=>[e.a[0]+(e.c[0]-e.a[0])*t+e.n[0]*v,e.a[1]+(e.c[1]-e.a[1])*t+e.n[1]*v];
    const shaft=convention?at(.64,-8):[PT.reduce((v,p)=>v+p[0],0)/PT.length,PT.reduce((v,p)=>v+p[1],0)/PT.length];
    const hi=Y0+S.registeredHeight;
    boxF(F,Tm,shaft,yTop,convention?8.8:8.1,hi-yTop-.35,convention?7.5:6.1,ry,convention?TL.REDb:TL.WHITE_END,convention?TR.BR:TR.W,hi-yTop);
    if(convention){
      facadeLettering(F,key,[shaft[0]+e.n[0]*3.75,shaft[1]+e.n[1]*3.75],e.n,hi-1.85);
    }else{
      const front=edgeFacing(P0,[.35,.94]);
      const pt=[front.a[0]+(front.c[0]-front.a[0])*.18,front.a[1]+(front.c[1]-front.a[1])*.18];
      facadeLettering(F,key,pt,front.n,Y0+3*fh-.98);
    }
    if(convention){
      // 서울대 캠퍼스맵의 삼성컨벤션센터 정면. 현관에서 차도로 나오는 깊은 회색 캐노피와 외곽 기둥.
      const half=Math.min(6.1,e.L*.31),t=.51,depth=6.7,foot=gh(...at(t,.55))+.05,canopyY=foot+5.05;
      boxT(Tm,at(t,depth*.5),canopyY,half*2+.44,.77,depth+.35,ry,TR.DG,1);
      boxT(Tm,at(t,depth*.5),canopyY-.08,half*2,.09,depth-.12,ry,TR.LG,.86);
      for(const sign of [-1,1]){
        const point=at(t+sign*(half-.27)/e.L,depth-.34),g=gh(...point);
        boxT(Tm,point,g-.1,.34,canopyY-g+.14,.37,ry,TR.DG,1);
      }
      facilityFace(F,at(t-half/e.L,.095),at(t+half/e.L,.095),e.n,foot,canopyY,TL.STO,3);
    }
    top=hi;
  }
  // 전면을 따라 거리 u, 전면에서 바깥으로 v. 사진 속 돌출부의 폭은 해당 동 외곽에 맞춘다.
  if(["126","904","905","906","921","922","924","941-1"].includes(key)){
    const mean=(a,c)=>[(a[0]+c[0])/2,(a[1]+c[1])/2];
    let edge=longestEdge(P0);
    if(dormPorch)edge=dormPorch;
    if(["904","905","906"].includes(key)){
      const le=edge;
      edge=edgeFacing(P0,[(le.c[0]-le.a[0])/le.L,(le.c[1]-le.a[1])/le.L]);
    }
    const ux=(edge.c[0]-edge.a[0])/edge.L,uz=(edge.c[1]-edge.a[1])/edge.L,ry=Math.atan2(uz,ux);
    const origin=mean(edge.a,edge.c),at=(u,v)=>[origin[0]+ux*u+edge.n[0]*v,origin[1]+uz*u+edge.n[1]*v];
    if(key==="126"){
      for(const f of [-0.38,0.38]){
        const u=edge.L*f,center=at(u,0.80),ground=gh(...center)-0.18;
        const h=yTop-ground+1.55,w=4.4;
        boxT(Tm,center,ground,w,h,2.6,ry,TR.W,1);
        for(let floor=0;floor<nf;floor++){
          const wy=Y0+floor*fh+0.82;
          cellQuad(F,at(u-w*0.45,2.14),at(u-w*0.12,2.14),[wy,wy],wy+1.55,edge.n,TL.GBL,CELL++%4000,floor+64,ground,ground,[0,0],1);
        }
        top=Math.max(top,ground+h);
      }
    }else if(key==="941-1"){
      yield;
      let support;
      if(daycareOutline){
        support=daycarePlayroom(F,Tm,P0,yTop);
        yield* daycareStreetWall(F,Tm,P0,Y0,fh);
        yield* daycareCourtGlazing(F,Tm,P0,Y0,fh);
      }
      // The entrance court in the July 2026 road views is paved. A low masonry curb
      // and light steel fence follow the road, with a pedestrian gate between posts.
      const street=edgeFacing(daycareOutline||P0,[0,-1]),ax=(street.c[0]-street.a[0])/street.L,az=(street.c[1]-street.a[1])/street.L;
      const pt=(length,out)=>[street.a[0]+ax*length+street.n[0]*out,street.a[1]+az*length+street.n[1]*out];
      const cols=Math.ceil(street.L/1.3),ryStreet=Math.atan2(az,ax),panel=street.L/cols;
      const pavement=(length,out)=>{const q=pt(length,out),uv=trimUV(TR.LG,(length%1.25)/1.25,(out%1.25)/1.25);return [q[0],gh(...q)+.16,q[1],0,1,0,...uv,.86];};
      for(let i=0;i<cols;i++){
        if(i%6===0)yield;
        const start=i*panel,end=start+panel;
        for(let row=0;row<6;row++)quad(Tm,pavement(start,row*1.25),pavement(end,row*1.25),pavement(end,(row+1)*1.25),pavement(start,(row+1)*1.25));
        const center=pt((start+end)/2,7),floor=gh(...center),f=(i+.5)/cols,gate=f>.31&&f<.44;
        if(!gate)boxT(Tm,center,floor-.14,panel+.01,.69,.23,ryStreet,TR.LG,.9);
        const low=floor+(gate?.18:.55),height=gate?1.12:.72;
        for(const h of [low,low+height-.04])boxT(Tm,center,h,panel,.043,.044,ryStreet,TR.DG);
        for(let j=0;j<6;j++)boxT(Tm,pt(start+panel*j/6,7),low,j?.018:.045,height,j?.018:.045,ryStreet,TR.DG);
      }
      if(daycareOutline){
        // The courtyard is open below the mapped roof.
        b.walkThrough=(x,z,pad=0)=>!pip(x,z,P0)&&Math.hypot(x-support[0],z-support[1])>.30+pad;
      }
    }else if(dormPorch){
      // The Naver entrance view has a curved green fascia over glass doors,
      // with the number on the straight dark panel to the left of the arch.
      const clear=4.65,depth=3.15,y=Y0+2.76,half=clear*.5;
      const bays=Math.max(1,Math.round(edge.L/BAYM)),first=Math.floor((bays-2)/2);
      const span=edge.L/bays,left=(first/bays-.5)*edge.L,right=left+2*span,mid=(left+right)*.5;
      const pt=(u,v)=>at(mid+u,v);
      const normal=edge.n;
      for(const [l,r] of [[-span,-1.48],[1.48,span]])if(r>l){
        facilityFace(F,pt(l,0),pt(r,0),normal,Y0,Y0+fh,TL.DRKb);
      }
      const glass=(u,h)=>{
        const p=pt(u,-.18);
        return [p[0],Y0+h,p[1],normal[0],0,normal[1],...tileUV(GLASS_START+2,(u+1.48)/2.96,h/2.61),.83,0,0];
      };
      quad(F,glass(-1.48,0),glass(1.48,0),glass(1.48,2.61),glass(-1.48,2.61));
      facilityFace(F,pt(-1.48,0),pt(1.48,0),normal,Y0+2.61,Y0+fh,TL.DRKb);
      for(const u of [-1.48,-.84,0,.84,1.48])boxT(Tm,pt(u,-.16),Y0,.056,2.64,.26,ry,TR.DG);
      boxT(Tm,pt(0,-.10),Y0+2.13,2.96,.065,.11,ry,TR.DG);
      for(const u of [-.10,.10])boxT(Tm,pt(u,-.015),Y0+.84,.025,.43,.05,ry,TR.LG);
      const slabHalf=half+.375,slabEnd=depth+.225;
      const foot=Math.min(Y0-.20,...[-slabHalf,slabHalf].flatMap(u=>[-.225,slabEnd].map(v=>gh(...pt(u,v))-.12)));
      boxT(Tm,pt(0,depth/2),foot,2*slabHalf,Y0+.01-foot,depth+.45,ry,TR.LG);
      if(window.Roads?.surfaceH&&Roads.lift){
        const lift=Roads.lift,surface=Roads.surfaceH,base=pt(0,0);
        const onApron=(x,z)=>{const a=x-base[0],b=z-base[1],v=a*normal[0]+b*normal[1];
          return v>=-.225&&v<=slabEnd&&Math.abs(a*ux+b*uz)<=slabHalf;};
        Roads.lift=(x,z)=>onApron(x,z)?Y0+.01-G.hAt(x,z):lift(x,z);
        Roads.surfaceH=(x,z)=>onApron(x,z)?Y0+.01:surface(x,z);
      }
      for(const u of [-half,half])boxT(Tm,pt(u,depth-.16),Y0,.088,y-Y0,.10,ry,TR.DG);
      const rib=(t,v,h,shade,side=1)=>{
        const q=pt(half*Math.cos(t),v);
        const radial=new T.Vector3(ux*.6*Math.cos(t),half*Math.sin(t),uz*.6*Math.cos(t)).normalize().multiplyScalar(side);
        const n=side===0?[normal[0],0,normal[1]]:radial.toArray();
        return [q[0],y+.6*Math.sin(t)+h,q[1],...n,...trimUV(TR.TE,.46,.55),shade];
      };
      for(let k=0;k<14;k++){
        const a=k*Math.PI/14,b=(k+1)*Math.PI/14;
        quad(Tm,rib(a,.02,0,.86),rib(a,depth,0,.86),rib(b,depth,0,.86),rib(b,.02,0,.86));
        quad(Tm,rib(a,.02,-.12,.55,-1),rib(a,depth,-.12,.55,-1),rib(b,depth,-.12,.55,-1),rib(b,.02,-.12,.55,-1));
        for(const v of [.05,depth*.49,depth-.07]){
          quad(Tm,rib(a,v,.027,.55),rib(a,v+.07,.027,.55),rib(b,v+.07,.027,.55),rib(b,v,.027,.55));
        }
        quad(Tm,rib(a,depth+.015,-.14,.65,0),rib(a,depth+.015,0,.82,0),rib(b,depth+.015,0,.82,0),rib(b,depth+.015,-.14,.65,0));
      }
      // Positive u points south on this face, which is left when looking west.
      boxT(Tm,pt(half+1.22,depth-.11),y-.25,2.5,.52,.26,ry,TR.TE,.55);
      letterFace(F,key,pt(half+.42,depth+.04),normal,y-.20,.67,.37);
    }else if(key==="924"){
      const canopyY=Y0+3.3,w=3.4,d=2.8;
      for(let i=0;i<8;i++){
        const a=Math.PI*i/8,beta=Math.PI*(i+1)/8;
        const verts=[[a,0],[a,d],[beta,d],[beta,0]].map(([angle,v],j)=>{
          const q=at(w*0.5*Math.cos(angle),v+0.15),n=Math.cos(angle)*0.65;
          return [q[0],canopyY+Math.sin(angle)*0.8,q[1],ux*n,0.76,uz*n,...tileUV(TL.GTE,j===1||j===2?1:0,j>=2?1:0),1,0,0];
        });
        quad(F,...verts);
      }
    }else{
      // 계단실의 외부 참(926동)과 생활관 끝 발코니. 902동은 장변에 넓은 발코니가 난다.
      const stair=key==="926",w=key==="904"?2.7:key==="902"?Math.min(8,edge.L*0.5):Math.min(5.5,edge.L*0.58);
      for(let f=1;f<nf;f++){
        const u=stair&&f%2===1?0.5:key==="904"?edge.L*.5-1.6:0,y=Y0+fh*f;
        boxT(Tm,at(u,0.69),y-0.2,w,0.22,1.48,ry,TR.W,1);
        boxT(Tm,at(u,1.42),y,w,stair?0.88:0.09,0.14,ry,TR.W,1);
        if(!stair){
          boxT(Tm,at(u,1.42),y+0.98,w,0.07,0.07,ry,TR.LG,1);
          for(let pin=0;pin<=10;pin++)boxT(Tm,at(u+w*(pin/10-0.5),1.42),y,0.05,0.98,0.05,ry,TR.LG,0.9);
        }
      }
    }
  }
  if(key==="942"||key==="943"){
    // The long eastern rear is a continuous glazed wall. The white cores and open
    // stair landings belong on the two staggered western fronts facing the road.
    const fronts=P0.map((a,i)=>({a,c:P0[(i+1)%P0.length],n:outN(a,P0[(i+1)%P0.length],P0),L:lens[i]}))
      .filter(e=>e.n[0]<-.55&&e.n[1]<-.55&&e.L>20).sort((a,b)=>a.a[0]-b.a[0]);
    for(const [j,e] of fronts.entries()){
      const u=[(e.c[0]-e.a[0])/e.L,(e.c[1]-e.a[1])/e.L],ry=Math.atan2(u[1],u[0]);
      const pos=(t,v)=>[e.a[0]+u[0]*t+e.n[0]*v,e.a[1]+u[1]*t+e.n[1]*v];
      const end=key==="942"?e.L*.23:e.L*.10,w=key==="942"?4.9:4.2;
      if(key==="943"){
        // The street entrance is framed by two pale towers. They rise above
        // the broad blue front; the service side has solid horizontal panels.
        const face=streetFacade(F,Tm,e.a,e.c,e.n);
        if(j===0){
          const width=Math.min(4.6,e.L*.16),y=gh(...face.at(e.L-width*.5,.7))-.12;
          face.slab(e.L-width,e.L+.17,-1.05,1.48,y,yTop+1.74-y,TR.W);
          face.slab(-.12,e.L+.12,-.21,.44,yTop-.62,.75,TR.LG);
          for(let f=1;f<nf;f++)face.slab(width,e.L-width,-.08,.12,Y0+f*fh-.14,.19,TR.LG);
        }else continue;
      }
      const bottom=gh(...pos(end,1.1))-.20,height=yTop+2.10-bottom;
      boxF(F,Tm,pos(end,.74),bottom,w,height,2.70,ry,TL.WHITE_END,TR.LG,fh);
      if(key==="942"){
        const along=pos(end-w*.5-2.55,1.2);
        for(let f=1;f<nf;f++){
          const y=Y0+f*fh;
          // The white landing edge wraps the outside of the open gallery.
          boxT(Tm,pos(end-w*.5-2.55,2.42),y-.27,5.35,.40,.28,ry,TR.CR);
          boxT(Tm,pos(end-w*.5-5.08,1.25),y+.42,.16,1.15,2.36,ry,TR.CR);
          boxT(Tm,along,y-.29,5.2,.34,2.25,ry,TR.LG);
          boxT(Tm,pos(end-w*.5-2.55,2.29),y+.90,5.1,.05,.05,ry,TR.DG);
          for(let k=0;k<=7;k++)boxT(Tm,pos(end-w*.5-k*.71,2.28),y,.035,.90,.035,ry,TR.LG);
        }
        if(j===1)letterFace(F,"LG",pos(end,2.11),e.n,yTop-1.72,1.32,.78);
      }
      top=Math.max(top,yTop+2.45);
    }
  }
  if(key==="918"){
    // Recessed brick-red grid between the cream shafts on the long wings.
    for(let i=0;i<P0.length;i++){
      const e={a:P0[i],c:P0[(i+1)%P0.length],L:lens[i],n:outN(P0[i],P0[(i+1)%P0.length],P0)};
      if(e.L<19)continue;
      const bays=Math.round(e.L/BAYM),ry=Math.atan2(e.c[1]-e.a[1],e.c[0]-e.a[0]);
      for(let j=1;j<bays;j+=2){
        const t=j/bays,q=[e.a[0]+(e.c[0]-e.a[0])*t+e.n[0]*.13,e.a[1]+(e.c[1]-e.a[1])*t+e.n[1]*.13];
        boxT(Tm,q,Y0+.10,.135,nf*fh-.10,.25,ry,TR.BE);
      }
    }
    // 생활관 외부 전경의 밝은 계단탑이 두 주거동 사이에서 지붕 위로 솟는다.
    for(const q of [[667.7,171.8],[680.4,140.9]]){
      if(!pip(...q,P0))continue;
      boxF(F,Tm,q,Y0,4.45,nf*fh+1.75,5.2,-1.19,TL.STNb,TR.LG,fh);
      top=Math.max(top,yTop+2.10);
    }
  }
  if(key==="900"){
    const node=G.NODES?.[b.door];
    if(node){
      let ei=0,best=Infinity;
      for(let i=0;i<P0.length;i++){
        const a=P0[i],c=P0[(i+1)%P0.length],distance=segDist(...node,a,c);
        if(lens[i]>5&&distance<best){best=distance;ei=i;}
      }
      const a=P0[ei],c=P0[(ei+1)%P0.length],n=outN(a,c,P0),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
      const use=clamp(((node[0]-a[0])*(c[0]-a[0])+(node[1]-a[1])*(c[1]-a[1]))/(lens[ei]**2),.22,.78);
      const at=(u,v)=>[a[0]+(c[0]-a[0])*use+u*Math.cos(ry)+v*n[0],a[1]+(c[1]-a[1])*use+u*Math.sin(ry)+v*n[1]];
      const y=gh(...at(0,1.1))+.07;
      facilityFace(F,at(-1.7,.10),at(1.7,.10),n,y,y+2.72,TL.STO);
      boxT(Tm,at(0,.93),y+2.73,4.20,.31,2.08,ry,TR.W);
      facadeLettering(F,"900",at(0,1.98),n,y+2.72);
    }
  }
  if(["921","923","924","926"].includes(key)){
    // The July 2026 photographs show two returning white flights and open landings,
    // with a deep plastered balustrade outside each flight. 921, 923 and 924 face
    // the surveyed wings; the blind end used for 923 and 926 is inferred from the campus photographs.
    const end=i=>{const j=(i+1)%P0.length;return {a:P0[i],c:P0[j],n:outN(P0[i],P0[j],P0),L:lens[i]};};
    // 921동은 남북 양 끝(1212805430, 1212805466), 926동은 서쪽 끝(1212805446)
    for(const side of key==="921"?[end(0),end(4)]:[end(key==="923"?2:0)]){
      const ux=(side.c[0]-side.a[0])/side.L,uz=(side.c[1]-side.a[1])/side.L,angle=Math.atan2(uz,ux);
      const at=(u,d)=>[(side.a[0]+side.c[0])/2+ux*u+side.n[0]*d,(side.a[1]+side.c[1])/2+uz*u+side.n[1]*d];
      const half=Math.min(2.5,side.L*.29),w=1.20;
      // Roadside images show the stair tight to one corner, beside the utility enclosure.
      const offset=key==="921"?-side.L*(side.n[1]<0?.11:.23):key==="924"?side.L*.21:0;
      boxT(Tm,at(offset,.05),Y0,2*half+.5,(nf-1)*fh+2.3,.08,angle,TR.W,.97);
      for(let f=0;f<nf-1;f++)for(let flight=0;flight<2;flight++){
        const left=offset+(flight===0?-half:half),right=2*offset-left,d=flight===0?.76:2.04,base=Y0+f*fh+flight*fh/2;
        for(let step=0;step<10;step++){
          const t=(step+.5)/10,y=base+(step+1)*fh/20;
          boxT(Tm,at(left+(right-left)*t,d),y-.15,2*half/10+.025,.15,w,angle,TR.LG);
        }
        const front=d+w/2,baseY=u=>base+(u-left)/(right-left)*fh/2;
        for(const offset of [front-.13,front]){
          const vertex=(u,v)=>{const q=at(u,offset);return[q[0],baseY(u)+v,q[1],side.n[0],0,side.n[1],...trimUV(TR.W,.5,.5),offset===front?1:.83];};
          quad(Tm,vertex(left,-.17),vertex(right,-.17),vertex(right,.91),vertex(left,.91));
        }
        boxT(Tm,at(right+Math.sign(right-offset)*.42,1.42),base+fh/2-.18,.85,.20,2.66,angle,TR.W);
        boxT(Tm,at(right+Math.sign(right-offset)*.78,1.42),base+fh/2,.15,.9,2.66,angle,TR.W);
      }
    }
  }
  if(key==="940"){
    // Three adjoining sawtooth glass bays rise above the broad, low glazed entrance roof.
    const face=edgeFacing(PT,[0,1]),ux=(face.c[0]-face.a[0])/face.L,uz=(face.c[1]-face.a[1])/face.L;
    const at=(u,d)=>[(face.a[0]+face.c[0])/2+ux*u+face.n[0]*d,(face.a[1]+face.c[1])/2+uz*u+face.n[1]*d];
    const w=Math.min(2.25,face.L/8),bottom=Y0+fh+2.85;
    for(let bay=-1;bay<=1;bay++){
      const u=bay*w;
      for(const s of [-1,1]){
        const a=at(u+s*w*.5,.06),c=at(u,1.09),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
        const normal=[dz/len,-dx/len];if(normal[0]*face.n[0]+normal[1]*face.n[1]<0){normal[0]*=-1;normal[1]*=-1;}
        for(let f=0;f<4;f++){
          const h=(yTop+.84-bottom)/4;
          facilityFace(F,a,c,normal,bottom+f*h,bottom+(f+1)*h,TL.SK_GLASS);
        }
      }
    }
  }
  if(key==="934"){
    const west=P0.map((_,i)=>surveyEdge(P0,i)).filter(e=>e.n[0]<-.7&&e.L>19)
      .sort((a,b)=>(b.a[1]+b.c[1])-(a.a[1]+a.c[1]))[0];
    if(west){
      const s=streetFacade(F,Tm,west.a,west.c,west.n),nb=Math.round(s.w/BAYM);
      const near=s.at(0);const reverse=Math.hypot(near[0]-west.a[0],near[1]-west.a[1])>.1;
      const end=1.5*s.w/nb,u=reverse?s.w-end:end,level=gh(...s.at(u,.56))+.04;
      const top=level+2.48;
      s.panel(u-1.51,u+1.51,level,top-level,.045,TL.STO,1);
      for(const v of [u-1.57,u+1.57])s.slab(v-.08,v+.08,-.04,.44,level,top-level,TR.BR);
      s.slab(u-1.80,u+1.80,-.12,1.74,top,.49,TR.CR);
      letterFace(F,"934-door",s.at(u,1.76),west.n,top+.09,.83,.29);
      surveyPaving(Tm,s.at,u-1.66,u+1.66,.01,2.15);
    }
  }
  if(S.family||S.stairHeads){
    const longest=longestEdge(P0).i;
    const shaftEdge=S.stairHeads?edgeFacing(P0,key==="919"?[1,0]:[0,-1]).i:-1;
    for(let i=0;i<P0.length;i++){
      const a=P0[i],c=P0[(i+1)%P0.length],L=lens[i];
      if(L<(S.family?19:24))continue;
      const n=outN(a,c,P0),nb=Math.max(1,Math.round(L/BAYM)),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
      for(let k=0;k<nb;k++){
        const t=(k+0.5)/nb,x=a[0]+(c[0]-a[0])*t,z=a[1]+(c[1]-a[1])*t;
        if(S.family&&k%4!==1){
          const at=(u,d)=>[x+Math.cos(ry)*u+n[0]*d,z+Math.sin(ry)*u+n[1]*d];
          // Sliding balcony glass has an opaque lower panel, a white meeting
          // rail and a darker track. The 932/934/935 street photos show these
          // on both sides of each brick stair shaft.
          if(["931","932","934","935"].includes(key)&&k%4!==3){
            const bay=L/nb;
            for(let f=0;f<nf;f++){
              const y=Y0+f*fh;
              boxT(Tm,at(0,.05),y+.78,bay-.14,.075,.075,ry,TR.W);
              boxT(Tm,at(0,.047),y+.09,.054,.72,.066,ry,TR.LG);
            }
          }
          // The white floor fascia sits close to the glazing. It continues over
          // the brick pier and stops at the stair shaft (SNU map photos 208–211).
          for(let f=1;f<=nf;f++)boxT(Tm,at(0,.02),Y0+f*fh-.12,L/nb,.21,.18,ry,TR.W);
          // Equipment is visible on the sunny frontage of 932 and in the lane
          // west of 934. Individual floor and bay positions are approximate.
          const hasUnits=((key==="931"||key==="932")&&n[1]>.7)||(key==="934"&&n[0]<-.7);
          if(hasUnits&&k%4===2){
            const end=(i%2===0?1:-1)*(L/nb*.5-.55);
            for(let f=1;f<nf;f++){
              if((i+k+f)%3===0)continue;
              const y=Y0+f*fh+.16;
              boxT(Tm,at(end,.25),y,.86,.57,.37,ry,TR.W);
              facilityFace(F,at(end-.43,.44),at(end+.43,.44),n,y,y+.57,TL.FAMILY_AC);
            }
          }
        }else if(S.family){
          if(key==="931"&&i===longest&&k===1){
            letterFace(F,"931-N",[x+n[0]*.04,z+n[1]*.04],n,Y0+2.46,.94,.45);
          }
          const width=L/nb;
          const v=(u,h,fu,fv)=>[x+Math.cos(ry)*u+n[0]*0.13,yTop+h,z+Math.sin(ry)*u+n[1]*0.13,n[0],0,n[1],...tileUV(TL.FAMILY_END,fu,fv),1,0,0];
          tri(F,v(-width/2,-0.02,0,0),v(width/2,-0.02,1,0),v(0,0.62,0.5,0.2));
        }else if(S.stairHeads&&i===shaftEdge&&S.strip.at.some(t=>k===Math.floor(nb*t))){
          const q=[x-n[0]*1.84,z-n[1]*1.84];
          boxT(Tm,q,yTop+.17,2.84,2.96,3.61,ry,TR.PK,1.5);boxT(Tm,q,yTop+3.13,3.0,.16,3.77,ry,TR.W,.99);top=Math.max(top,yTop+3.29);
        }
      }
    }
  }
  if(S.globalRoof){
    // 큰 지붕의 일부만 덮는 독립 태양광 차양. 패널 가장자리에 하늘이 비친다.
    const e=longestEdge(PT),ux=(e.c[0]-e.a[0])/e.L,uz=(e.c[1]-e.a[1])/e.L;
    const projections=PT.map(q=>(q[0]-e.a[0])*(-e.n[0])+(q[1]-e.a[1])*(-e.n[1]));
    const width=e.L*0.68,depth=Math.max(...projections)*0.62,ry=Math.atan2(uz,ux);
    const center=terrace?[b.c[0]+(b.c[0]-terrace.deck[1][0])*0.17,b.c[1]+(b.c[1]-terrace.deck[1][1])*0.17]:b.c;
    const at=(u,v)=>[center[0]+ux*u-e.n[0]*v,center[1]+uz*u-e.n[1]*v];
    for(const u of [-0.45,0,0.45])for(const v of [-0.43,0.43])
      boxT(Tm,at(u*width,v*depth),yTop+0.24,0.23,1.45,0.23,ry,TR.DG,0.9);
    boxT(Tm,center,yTop+1.63,width,0.17,depth,ry,TR.LG,1);
    const cols=Math.max(1,Math.floor(width/2)),rows=Math.max(1,Math.floor(depth/2));
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([u,v])=>at((u/cols-0.5)*width,(v/rows-0.5)*depth));
      const verts=q.map((v,k)=>{const uv=tileUV(TL.SOL,k===1||k===2?1:0,k>1?1:0);return [v[0],yTop+1.82,v[1],0,1,0,...uv,1,0,0];});
      if(area(q)>0)verts.reverse();
      quad(F,...verts);
    }
    top=yTop+1.82;
  }
  // 상단 코너의 동 번호, 벽돌 박공 또는 캐노피에서 판독한 실제 글씨.
  // 관찰한 입면 쪽 바깥 법선, 면 너비에 대한 좌우 비율, 지붕에서 내린 높이, 글자판 크기.
  if(mark){
    const [nx,nz,t,drop]=mark,e=edgeFacing(PT,[nx,nz]);
    const pt=[e.a[0]+(e.c[0]-e.a[0])*t,e.a[1]+(e.c[1]-e.a[1])*t];
    const outset=key==="137-1"?.16:.08;
    facadeLettering(F,key,[pt[0]+e.n[0]*outset,pt[1]+e.n[1]*outset],e.n,yTop-drop);
  }
  // 옥탑, 실외기
  const area0=Math.abs(area(PT));
  let surveyRoofTop;
  if(S.kit&&S.roof!=="hip"&&area0>150){
    let cx=0,cz=0;for(const v of PT){cx+=v[0];cz+=v[1];}cx/=PT.length;cz/=PT.length;
    if(pip(cx,cz,PT)&&edgeDist(cx,cz,PT)>4){
      // The facade layout was measured with this penthouse. Keep the same
      // wall reference if the separate roof model replaces the boxes.
      const houseTop=yTop+3.7;
      if(window.RoofKit?.own(key)||window.RoofKit?.own(b))surveyRoofTop=houseTop;
      else{
        const le=longestEdge(PT);const ry=Math.atan2(le.c[1]-le.a[1],le.c[0]-le.a[0]);
        const w=clamp(Math.sqrt(area0)*0.22,4,9);boxT(Tm,[cx,cz],yTop+0.25,w,3.2,w*0.7,ry,TR.W,0.97);boxT(Tm,[cx,cz],yTop+3.45,w+0.3,0.25,w*0.7+0.3,ry,TR.LG,1);top=Math.max(top,houseTop);
        for(let k=0;k<4;k++){const t=0.2+k*0.18;const q=[le.a[0]+(le.c[0]-le.a[0])*t-le.n[0]*2.4,le.a[1]+(le.c[1]-le.a[1])*t-le.n[1]*2.4];if(pip(q[0],q[1],PT)&&edgeDist(q[0],q[1],PT)>1.2)boxT(Tm,q,yTop+0.25,1.3,1.1,0.9,ry,TR.LG,0.85);}
      }
    }
  }
  // 유리 계단실: 가장 긴 변 가운데에서 0.8m 내밀고 지붕 위 한 층
  if(S.stair!=null){const le=longestEdge(P0);const t=S.stairAt||0.5;const m=[le.a[0]+(le.c[0]-le.a[0])*t+le.n[0]*0.4,le.a[1]+(le.c[1]-le.a[1])*t+le.n[1]*0.4];const ry=Math.atan2(le.c[1]-le.a[1],le.c[0]-le.a[0]);
    const g0=Math.min(gh(m[0]+le.n[0],m[1]+le.n[1]),Y0)-0.5;const h=yTop+3.4-g0;boxF(F,Tm,m,g0,4.4,h,1.6,ry,S.stair,TR.W,fh);top=Math.max(top,yTop+3.75);}
  // 원통
  if(S.cyl){const k=S.cyl.corner%P0.length;const v=P0[k];let cx=0,cz=0;for(const q of P0){cx+=q[0];cz+=q[1];}cx/=P0.length;cz/=P0.length;const dx=v[0]-cx,dz=v[1]-cz,dl=Math.hypot(dx,dz)||1;
    const c=S.cyl.center||[v[0]-dx/dl*S.cyl.r*0.35,v[1]-dz/dl*S.cyl.r*0.35];const g0=Math.min(gh(c[0],c[1]),Y0)-0.5;cylinder(F,Tm,c,S.cyl.r,g0,yTop+(S.cyl.up||0)*fh,S.cyl.tile,TR.W);if(key==="105"){
      const circ=Array.from({length:24},(_,i)=>[c[0]+S.cyl.r*Math.cos(i*Math.PI/12),c[1]+S.cyl.r*Math.sin(i*Math.PI/12)]);
      for(let floor=1;floor<nf+S.cyl.up;floor++)ring(Tm,circ,.16,Y0+floor*fh-.17,Y0+floor*fh+.14,TR.LG);
    }
    top=Math.max(top,yTop+(S.cyl.up||0)*fh+0.35);}
  if(genetics){
    yield;
    const annex=streetDetails.geneticsAnnex(F,Tm,b,genetics,true);
    top=Math.max(top,annex.next?yield* annex:annex);
  }
  // 출입 캐노피
  if(S.canopy&&!dormPorch){const e=edgeFacing(P0,[Math.cos(hashS(key)*6.28),Math.sin(hashS(key)*6.28)]);const le=key==="102"?edgeFacing(P0,[.52,-.85]):S.canopy===1?longestEdge(P0):e;const m=[(le.a[0]+le.c[0])/2,(le.a[1]+le.c[1])/2];const ry=Math.atan2(le.c[1]-le.a[1],le.c[0]-le.a[0]);
    const d=key==="102"?3.55:2.8,w=Math.min(key==="102"?14:8,le.L*(key==="102"?.60:.4));
    const q=[m[0]+le.n[0]*d/2,m[1]+le.n[1]*d/2];boxT(Tm,q,Y0+3.2,w,key==="102"?.73:.35,d,ry,key==="102"?TR.DG:TR.W,1);
    if(key==="104"){
      // 캠퍼스맵 정면 사진의 투명 차양 위에 줄지어 박힌 밝은 금속 브래킷.
      for(let i=0;i<13;i++){
        const u=(i/12-.5)*(w-.12),at=(v)=>[m[0]+Math.cos(ry)*u+le.n[0]*v,m[1]+Math.sin(ry)*u+le.n[1]*v];
        boxT(Tm,at(.16),Y0+3.52,.09,.96,.19,ry,TR.W,1);
        boxT(Tm,at(d*.49),Y0+3.50,.10,.13,d,ry,TR.LG,1);
      }
    }
    for(const s of [-1,1]){const p=[m[0]+le.n[0]*(d-0.3)+Math.cos(ry)*s*(w/2-0.3),m[1]+le.n[1]*(d-0.3)+Math.sin(ry)*s*(w/2-0.3)];const g0=gh(p[0],p[1]);boxT(Tm,p,g0-0.2,0.25,Y0+3.2-g0+0.2,0.25,ry,TR.LG,0.95);}}
  if(key==="925"){
    const e=surveyEdge(P0,3),s=streetFacade(F,Tm,e.a,e.c,e.n),{w,slab,panel,at}=s;
    const north=Math.hypot(s.at(0)[0]-e.a[0],s.at(0)[1]-e.a[1])<.1,u=x=>north?x:w-x;
    const bar=(a,b,d0,d1,y,h,t)=>slab(Math.min(u(a),u(b)),Math.max(u(a),u(b)),d0,d1,y,h,t);
    const ground=gh(...at(u(5.0),6.9)),floor=Math.max(Y0,ground+.55),roof=floor+2.75,foot=ground-.5;
    // x 는 북쪽 날개에 붙은 오목한 모서리에서 남쪽으로 잰다. 길에서 보면 왼쪽(남)이 계단으로 트인 칸, 오른쪽(북)이 유리 칸이다.
    const out=5.6;
    bar(.05,7.4,.02,out,foot,floor-foot,TR.LG);
    for(let k=0;k<4;k++)bar(2.95,7.0,out+.32*k,out+.32*(k+1),foot,floor-foot-(floor-ground)*(k+1)/5,TR.LG);
    for(const x of [.25,2.7,7.2])bar(x-.17,x+.17,out-.5,out-.16,floor,roof-floor,TR.W);
    bar(-.05,7.6,.02,out+.3,roof,.16,TR.W);bar(-.05,7.6,out+.05,out+.35,roof-.10,.52,TR.TE);bar(7.4,7.65,.02,out+.3,roof-.10,.52,TR.TE);bar(-.05,7.6,.02,out+.3,roof+.38,.05,TR.TE);
    panel(Math.min(u(3.0),u(6.8)),Math.max(u(3.0),u(6.8)),floor,2.5,.05,GLASS_START+2,3);
    panel(Math.min(u(.45),u(2.5)),Math.max(u(.45),u(2.5)),floor+.75,1.75,out-.28,GLASS_START+2,2);bar(.42,2.53,out-.36,out-.26,floor,.75,TR.W);
    facadeLettering(F,"925",at(u(6.2),out+.37),e.n,roof-.05);
  }
  if(openGallery){
    // Coordinates across the entrance go left to right as seen from the east road.
    const e=openGallery,right=[e.n[1],-e.n[0]],angle=Math.atan2(right[1],right[0]),w=e.L;
    const mid=[(e.a[0]+e.c[0])/2,(e.a[1]+e.c[1])/2];
    const point=(u,d)=>[mid[0]+right[0]*w*(u-.5)+e.n[0]*d,mid[1]+right[1]*w*(u-.5)+e.n[1]*d];
    const band=(a,b,d,y,h,depth,mat,k=1)=>boxT(Tm,point((a+b)/2,d),y,(b-a)*w,h,depth,angle,mat,k);
    const plane=(a,b,d,y,top,tile)=>facilityFace(F,point(a,d),point(b,d),e.n,y,top,tile);
    const depth=3.35,groundAt=(u,d)=>gh(...point(u,d)),grade=window.Roads?.surfaceH||gh;
    // A level forecourt joins the first tread and the lower ramp entrance.
    // Blend this fill back into the surveyed grade before the road camera.
    const court=Math.max(...[.045,.15,.40,.65,.85].flatMap(u=>[1,2.7,4.5].map(d=>grade(...point(u,d)))))+.08;
    const courtFill=(u,d)=>{
      const edge=clamp((u+.08)/.11,0,1)*clamp((1.10-u)/.15,0,1)*clamp((17.5-d)/8,0,1);
      const original=grade(...point(u,d));
      return original+Math.max(0,court-original)*edge+.045*edge;
    };
    const landing=Math.max(Y0+.10,court+1.47);
    for(let f=0;f<nf;f++){
      const y=Y0+f*fh;
      // The stair towers have three tall lights, a short row of opening lights
      // and an opaque aquamarine band at the landing (SNU map and east roadview).
      for(const [l,r] of [[0,.14],[.85,1]]){
        const a=l+.013,b=r-.013,paneWidth=(b-a)/3;
        plane(l,a,0,y,y+fh,TL.BEIb);
        plane(b,r,0,y,y+fh,TL.BEIb);
        for(let j=0;j<3;j++){
          const x=a+paneWidth*j,z=x+paneWidth;
          plane(x,z,-.09,y,y+fh*.20,GLASS_START+1);
          plane(x,z,-.09,y+fh*.20,y+fh*.79,GLASS_START+1);
          plane(x,z,-.09,y+fh*.79,y+fh,GLASS_START+(j===1?2:1));
        }
        for(let j=0;j<=3;j++)boxT(Tm,point(a+paneWidth*j,-.025),y,.073,fh,.11,angle,TR.LG);
        for(const h of [y+.02,y+fh*.20,y+fh*.79])band(a,b,-.016,h,.068,.12,TR.LG);
        boxT(Tm,point(a+paneWidth*.5,-.025),y+fh*.79,.062,fh*.21,.11,angle,TR.LG);
        boxT(Tm,point(b-paneWidth*.5,-.025),y+fh*.79,.062,fh*.21,.11,angle,TR.LG);
      }
      if(f){
        plane(.14,.85,-depth,y,y+fh,TL.BRNb);
        for(const [a,b] of [[.20,.41],[.56,.76]]){
          band(a,b,-depth+.065,y+.09,fh*.71-.09,.095,TR.BK,.78);
          for(const u of [a,(a+b)/2,b])boxT(Tm,point(u,-depth+.09),y+.09,.065,fh*.71-.09,.10,angle,TR.DG);
        }
        band(.14,.85,.055,y-.05,1.33,.32,TR.W,1.17);
        band(.14,.85,.06,y+1.28,.06,.36,TR.LG);
        band(.14,.85,.035,y+1.56,.055,.061,TR.DG);
        for(const u of [.15,.32,.50,.68,.84])boxT(Tm,point(u,.035),y+1.32,.045,.24,.047,angle,TR.DG);
        boxT(Tm,point(.51,-.90),y,.46,fh,.52,angle,TR.W);
      }
      for(const u of [.14,.85]){
        const facing=u===.14?right:right.map(t=>-t);
        facilityFace(F,point(u,-depth),point(u,0),facing,y,y+fh,f?TL.BRNb:TL.BEIb);
      }
      band(.14,.85,-depth/2,y-.14,.22,depth+.12,TR.LG);
    }
    band(.14,.85,-depth/2,yTop-.98,1.03,depth+.12,TR.W,1.17);

    // Tan brick upstands sit above both flights of stair glazing. Only the
    // nearer, northern tower carries the dark 97 in the official and road photos.
    for(const [a,b,h] of [[0,.14,1.53],[.85,1,1.99]]){
      const outer=[point(a,.17),point(b,.17),point(b,-1.9),point(a,-1.9)];
      walls(F,outer,yTop-.06,0,1,h+.06,()=>TL.BEIb,{bay:3.0});flat(Tm,outer,yTop+h,TR.LG);
    }
    letterFace(F,"97-N",point(.916,.18),e.n,yTop+.99,1.36,.82);

    // Four dark leaves and silver transoms occupy the right bay. The left bay
    // is a fixed, shaded window above the ramp, separated by a brick pier.
    const windowDepth=-.46,doorHead=landing+2.36,transomHead=Math.min(landing+3.56,Y0+fh-.23);
    for(const [a,b] of [[.14,.19],[.466,.530],[.835,.85]])plane(a,b,windowDepth,Y0,Y0+fh,TL.BEIb);
    plane(.19,.466,windowDepth,Y0,landing+.46,TL.BEIb);
    plane(.19,.466,windowDepth,landing+.46,transomHead,GLASS_START+2);
    plane(.19,.835,windowDepth,transomHead,Y0+fh,TL.BEIb);
    plane(.53,.835,windowDepth,landing,transomHead,GLASS_START+2);
    for(const [a,b,bot] of [[.19,.466,landing+.46],[.53,.835,landing]]){
      for(let j=0;j<=4;j++)boxT(Tm,point(a+(b-a)*j/4,windowDepth+.035),bot,.069,transomHead-bot,.101,angle,TR.DG);
      for(const h of [bot+.02,doorHead,doorHead+.48,transomHead-.055])band(a,b,windowDepth+.055,h,.055,.092,TR.LG);
    }
    for(const u of [.566,.644,.723,.799])band(u-.012,u+.012,windowDepth+.105,landing+1.05,.045,.10,TR.LG);
    boxT(Tm,point(.501,windowDepth+.035),landing+1.43,.31,1.10,.07,angle,TR.DK);

    // The first tread starts at the grade of the forecourt. Both switchback
    // runs share a level turning platform and meet the same door threshold.
    const front=4.50,head=1.04,steps=10,foot=court+.045,rise=landing-foot,run=(front-head)/steps;
    const from=.115,to=.475,turn=foot+rise*.5,outer=4.02,divider=2.55,inner=1.04;
    const slab=(a,b,d0,d1,h0,h1,thick,mat)=>{
      const pts=[point(a,d0),point(b,d0),point(b,d1),point(a,d1)],ys=[h0,h1,h1,h0];
      const n=new T.Vector3(-right[0]*(h1-h0),w*(b-a),-right[1]*(h1-h0)).normalize();
      const vert=(i,h,norm,col)=>[pts[i][0],h,pts[i][1],...norm,...trimUV(mat,i===1||i===2?1:0,i>=2?1:0),col];
      quad(Tm,...pts.map((q,i)=>vert(i,ys[i],n.toArray(),.96)));
      for(let i=0;i<4;i++){
        const j=(i+1)%4,normal=i===0?e.n.map(t=>-t):i===1?right:i===2?e.n:right.map(t=>-t),nn=[normal[0],0,normal[1]];
        quad(Tm,vert(i,ys[i]-thick,nn,.82),vert(j,ys[j]-thick,nn,.82),vert(j,ys[j],nn,.91),vert(i,ys[i],nn,.91));
      }
    };
    // The survey camera stands on paving in the court between 97 and 152.
    // The coarse campus ground texture classifies part of this forecourt as lawn.
    for(let row=0;row<14;row++)for(let col=0;col<16;col++){
      const v=(i,j)=>{const d=j*1.46,u=-.14+i/16*1.32,q=point(u,d),uv=trimUV(TR.RF,i%2,j%2);
        return [q[0],courtFill(u,d)+.02,q[1],0,1,0,...uv,.87];};
      quad(Tm,v(col,row),v(col+1,row),v(col+1,row+1),v(col,row+1));
    }
    slab(.048,.854,windowDepth,head+.035,landing,landing,.26,TR.LG);
    for(let i=1;i<=steps;i++){
      const d=front-run*i,y=foot+rise*i/steps;
      slab(.54,.854,d,d+run+.006,y,y,rise/steps+.075,TR.LG);
      band(.544,.850,d+run-.018,y+.002,.009,.042,TR.W,.83);
    }
    slab(from,to,divider,outer,foot,turn,.20,TR.LG);
    slab(from,to,inner,divider,landing,turn,.20,TR.LG);
    slab(to,.54,inner,outer,turn,turn,.21,TR.LG);
    slab(.048,from,divider,outer,foot,foot,.18,TR.LG);
    slab(.048,from,inner,divider,landing,landing,.21,TR.LG);
    // Granite parapets and panel joints follow the slopes on both runs.
    function parapet(a,b,d,h0,h1,height){
      const count=Math.max(1,Math.round((b-a)*w/.94));
      for(let i=0;i<count;i++){
        const u=a+(b-a)*i/count,v=a+(b-a)*(i+1)/count;
        const lo=h0+(h1-h0)*i/count+height,hi=h0+(h1-h0)*(i+1)/count+height;
        const thickness=Math.max(lo,hi)-Math.min(groundAt(u,d),groundAt(v,d))+.05;
        slab(u+.00035,v-.00035,d-.064,d+.064,lo,hi,Math.max(.17,thickness),TR.LG);
        slab(u,v,d-.08,d+.08,lo+.023,hi+.023,.043,TR.W);
      }
    }
    parapet(from,to,outer,foot,turn,.32);parapet(from,to,divider,landing,turn,.40);
    parapet(.048,from,divider,landing,landing,.40);parapet(to,.54,outer,turn,turn,.32);
    for(let i=0;i<steps;i++){
      const d=front-run*(i+.5),lo=groundAt(.854,d)-.09,cap=foot+rise*(i+1)/steps+.19;
      boxT(Tm,point(.854,d),lo,.14,cap-lo,run+.012,angle,TR.LG,.91);
    }
    {const x=.048,lo=Math.min(groundAt(x,inner),groundAt(x,divider))-.09;
      boxT(Tm,point(x,(inner+divider)/2),lo,.14,landing+.36-lo,divider-inner,angle,TR.LG,.91);}
    {const x=.54,lo=court-.13;
      boxT(Tm,point(x,(inner+outer)/2),lo,.12,turn+.32-lo,outer-inner,angle,TR.LG,.91);}

    const walkY=(x,z)=>{
      const rx=x-mid[0],rz=z-mid[1],u=.5+(rx*right[0]+rz*right[1])/w,d=rx*e.n[0]+rz*e.n[1];
      if(d<windowDepth||d>17.5||u<-.08||u>1.10)return null;
      if(d>front||u<.048||u>.854)return courtFill(u,d);
      if(d<=head)return landing;
      if(u>=.54)return foot+rise*Math.min(steps,Math.ceil((front-d)/run))/steps;
      if(d<inner||d>outer)return courtFill(u,d);
      if(u>=to)return turn;
      const f=clamp((u-from)/(to-from),0,1);
      return d>=divider?foot+(turn-foot)*f:landing+(turn-landing)*f;
    };
    if(window.Roads?.lift){
      const lift=Roads.lift,surface=Roads.surfaceH;
      Roads.lift=(x,z)=>{const y=walkY(x,z);return y==null?lift(x,z):y-G.hAt(x,z);};
      Roads.surfaceH=(x,z)=>walkY(x,z)??surface(x,z);
    }
  }
  // 새 거리뷰에서 135동 남쪽 박공 앞의 유리 승강탑을 확인했다.
  if(key==="135"){
    const e=edgeFacing(P0,[0,1]);
    const angle=Math.atan2(e.c[1]-e.a[1],e.c[0]-e.a[0]);
    const point=(t,d)=>[e.a[0]+(e.c[0]-e.a[0])*t+d*e.n[0],e.a[1]+(e.c[1]-e.a[1])*t+d*e.n[1]];
    const c=point(.48,1.0),lo=gh(...point(.48,2.8))-.12,hi=yTop+1.62;
    const shaftW=Math.min(3.45,e.L*.24),depth=3.30;
    boxF(F,Tm,c,lo,shaftW,hi-lo,depth,angle,TL.GCL,TR.LG,fh);
    for(const t of [-1,1])for(const d of [1-depth/2,1+depth/2])boxT(Tm,point(.48+t*shaftW*.5/e.L,d),lo,.16,hi-lo,.16,angle,TR.LG,1);
    top=Math.max(top,hi+.35);
  }
  if(key==="137-1"){
    for(let i=0;i<P0.length;i++){
      const a=P0[i],b=P0[(i+1)%P0.length],n=outN(a,b,P0),dx=b[0]-a[0],dz=b[1]-a[1],width=Math.hypot(dx,dz);
      if(altOn({i,L:width})||width<9)continue;
      const center=[(a[0]+b[0])/2+n[0]*.16,(a[1]+b[1])/2+n[1]*.16],angle=Math.atan2(dz,dx);
      for(let f=1;f<nf;f++){
        boxT(Tm,center,Y0+fh*f-.17,width,.26,.46,angle,TR.LG,1);
      }
    }
  }
  streetDetails?.details(F,Tm,b,key,P0,Y0,yTop);
  if(key==="80-1"){
    yield;
    top=yield* companionHospital(F,Tm,P0,Y0,yTop,fh);
  }
  // 82 하늘마당: 옥상 정원(잔디, 텃밭 틀, 데크 길, 퍼걸러, 분홍 창고, 흰 물탱크)
  if(S.garden){const le=longestEdge(PT);const ry=Math.atan2(le.c[1]-le.a[1],le.c[0]-le.a[0]);const ux=[Math.cos(ry),Math.sin(ry)],nx=[-le.n[0],-le.n[1]];
    const I=inset(PT,1.2);if(I)flat(Tm,I,yTop+0.33,TR.GR,0.95);const o=[(le.a[0]+le.c[0])/2+nx[0]*4,(le.a[1]+le.c[1])/2+nx[1]*4];const at=(u,v)=>[o[0]+ux[0]*u+nx[0]*v,o[1]+ux[1]*u+nx[1]*v];
    let nG=0;for(let u=-le.L*0.35;u<le.L*0.25;u+=3.2)for(let v=0;v<12;v+=3.4){const q=at(u,v);if(!pip(q[0],q[1],PT)||edgeDist(q[0],q[1],PT)<2)continue;boxT(Tm,q,yTop+0.3,2.6,0.4,1.4,ry,TR.DK,0.95);boxT(Tm,q,yTop+0.7,2.4,0.04,1.2,ry,TR.SO,1);nG++;}
    for(let u=-le.L*0.35;u<le.L*0.3;u+=2){const q=at(u,-1.6);if(pip(q[0],q[1],PT))boxT(Tm,q,yTop+0.3,2,0.08,1.4,ry,TR.DK,1);}
    const pg=at(le.L*0.32,4);if(pip(pg[0],pg[1],PT)){for(const [du,dv] of [[-2,-1.8],[2,-1.8],[-2,1.8],[2,1.8]]){const q=at(le.L*0.32+du,4+dv);boxT(Tm,q,yTop+0.3,0.18,2.6,0.18,ry,TR.W,1);}
      for(let k=-2;k<=2;k++){const q=at(le.L*0.32+k,4);boxT(Tm,q,yTop+2.9,0.12,0.12,4,ry,TR.W,1);}boxT(Tm,at(le.L*0.32,2.2),yTop+2.8,4.4,0.12,0.12,ry,TR.W,1);boxT(Tm,at(le.L*0.32,5.8),yTop+2.8,4.4,0.12,0.12,ry,TR.W,1);}
    const sh=at(-le.L*0.42,8);if(pip(sh[0],sh[1],PT)){boxT(Tm,sh,yTop+0.3,4,2.8,3,ry,TR.PK,0.95);boxT(Tm,sh,yTop+3.1,4.3,0.15,3.3,ry,TR.W,1);}
    const tk=at(-le.L*0.3,10);if(pip(tk[0],tk[1],PT))boxT(Tm,tk,yTop+0.3,3.6,1.8,2.2,ry,TR.W,1);
    API.stats.garden={beds:nG};top=Math.max(top,yTop+3.1);}
  yield;
  return yield* installSouth(b,key,S,F,Tm,MF,MFd,MT,gmin,top,FMIN,nW,surveyRoofTop,familyHalves&&P0);
}
function* installSouth(b,key,S,F,Tm,MF,MFd,MT,gmin,top,FMIN,nW,surveyRoofTop,facadeOutline){
  const nf=S.fl,fh=S.fh;
  const groups=[[F,0],[Tm,1]],materials=[S.dorm?MFd:MF,MT];
  if(F.letters){groups.push([F.letters,2]);materials.push(labels.material);}
  const geo=yield* FacadeOpening.geometrySteps(groups,true);
  yield* FacadeInstances.prepareSurface(geo,materials[0]);
  const m=b.mesh;if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near!==m.geometry&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far!==m.geometry&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=materials;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.zoneSouth=key;m.updateMatrixWorld(true);
  m.userData.zoneSouthCustom=!!S.exterior;
  if(facadeOutline)m.userData.facadeOutline=facadeOutline;
  else delete m.userData.facadeOutline;
  if(surveyRoofTop>top)m.userData.facadeSurveyTop=surveyRoofTop;
  else delete m.userData.facadeSurveyTop;
  if(S.floorSource)b.floorSource=S.floorSource;
  b.fl=nf;b.h=S.registeredHeight??nf*fh;b.ground=gmin;b.top=top;b.H=top-gmin;if(b.labelS)b.labelS.position.y=b.top+5;
  windows.bind(m,[b],G.scene,m);windowBuilding=null;
  return {key,dong:b.dong||"",fl:nf,low:-FMIN,walls:nW,tris:geo.index.count/3};}

/* ───────── 후문 수위실(144): 청기와 팔작지붕, 흰 기둥 넷, 아래 붉은 벽돌 + 창, '안내' 띠 ───────── */
function guardHouse(MF,MT){const LM=window.Landmarks2,s=LM&&LM.guardSpot;if(!s)return null;
  const F=Acc(),Tm=Acc();const c=[s.x,s.z],ry=s.ry,y=gh(s.x+Math.sin(ry)*2.9,s.z-Math.cos(ry)*2.9);// 바닥은 앞 보도 높이(뒤는 비탈을 파고든다)
  const cs=Math.cos(ry),sn=Math.sin(ry);const L=(u,v)=>[c[0]+u*cs-v*sn,c[1]+u*sn+v*cs];
  const w=6.4,d=4.45,h=2.7;boxT(Tm,c,y-0.3,w+1.2,0.45,d+1.2,ry,TR.LG,0.95);
  const pts=[L(-w/2,-d/2),L(w/2,-d/2),L(w/2,d/2),L(-w/2,d/2)];
  for(let i=0;i<4;i++){
    const a=pts[i],b=pts[(i+1)%4],n=outN(a,b,pts),side=streetFacade(F,Tm,a,b,n);
    if(i===0){
      side.panel(0,side.w,y+.16,h-.04,-.62,TL.STO,3);
      side.slab(0,side.w,-.65,.24,y+h-.11,.24,TR.CR);
      side.slab(0,side.w,-.65,.72,y+.095,.09,TR.LG);
      letterFace(F,"guard144",side.at(side.w*.5,.83),n,y+h+.28,1.26,.37);
    }else policyWindows(F,Tm,side,n,0,side.w,y+.15,h,2,TL.WHITE_END,{width:.77,head:2.25,sill:.72,glass:GLASS_START+2,horizontals:[]});
  }
  for(const [u,v] of [[-w/2-0.3,-d/2-0.3],[w/2+0.3,-d/2-0.3],[w/2+0.3,d/2+0.3],[-w/2-0.3,d/2+0.3]])boxT(Tm,L(u,v),y+0.15,0.42,h+0.25,0.42,ry,TR.CR,1);
  boxT(Tm,c,y+h+.11,w+1.35,.73,d+1.35,ry,TR.CR);
  boxT(Tm,c,y+h+.80,w+2.25,.14,d+2.25,ry,TR.TE);
  boxT(Tm,L(0,-d/2-.72),y+h+.20,w+.50,.50,.10,ry,TR.TE);
  // 팔작지붕: 처마선 → 용마루, 네 귀 살짝 들림
  const yE=y+h+0.75,yR=y+h+2.3,ew=w/2+1.3,ed=d/2+1.3,rw=w/2-0.2;const lift=0.35;
  const Pt=(u,v,yy)=>{const p=L(u,v);return [p[0],yy,p[1]];};
  const face=(a,b2,c2,d2,nrm)=>{const V=(p,fu,fv)=>{const uv=tileUV(TL.GIW,fu,fv);return [p[0],p[1],p[2],nrm[0],nrm[1],nrm[2],uv[0],uv[1],1,0,0];};quad(F,V(a,0,0),V(b2,1,0),V(c2,1,1),V(d2,0,1));};
  const nv=(u,v)=>{const l=Math.hypot(u,v,1)||1;return [(u*cs-v*sn)/l,1/l,(u*sn+v*cs)/l];};
  face(Pt(-ew,-ed,yE+lift),Pt(ew,-ed,yE+lift),Pt(rw,0,yR),Pt(-rw,0,yR),nv(0,-0.8));
  face(Pt(ew,ed,yE+lift),Pt(-ew,ed,yE+lift),Pt(-rw,0,yR),Pt(rw,0,yR),nv(0,0.8));
  {const V=(p,fu,fv,n)=>{const uv=tileUV(TL.GIW,fu,fv);return [p[0],p[1],p[2],n[0],n[1],n[2],uv[0],uv[1],1,0,0];};const n1=nv(-0.8,0),n2=nv(0.8,0);
    tri(F,V(Pt(-ew,ed,yE+lift),0,0,n1),V(Pt(-ew,-ed,yE+lift),1,0,n1),V(Pt(-rw,0,yR),0.5,1,n1));tri(F,V(Pt(ew,-ed,yE+lift),0,0,n2),V(Pt(ew,ed,yE+lift),1,0,n2),V(Pt(rw,0,yR),0.5,1,n2));}
  // 처마 밑면, 용마루, 절병통
  {const t=trimUV(TR.CR,0.5,0.5);const V=p=>[p[0],p[1],p[2],0,-1,0,t[0],t[1],0.65];quad(Tm,V(Pt(-ew,-ed,yE+lift-0.02)),V(Pt(ew,-ed,yE+lift-0.02)),V(Pt(ew,ed,yE+lift-0.02)),V(Pt(-ew,ed,yE+lift-0.02)));}
  boxT(Tm,c,yR-0.1,rw*2+0.3,0.3,0.4,ry,TR.TE,0.9);boxT(Tm,c,yR+0.2,0.35,0.5,0.35,ry,TR.TE,1);boxT(Tm,c,yR+0.7,0.18,0.35,0.18,ry,TR.TE,1);
  const mesh=new T.Mesh(toGeo([[F,0],[Tm,1],[F.letters,2]]),[MF,MT,labels.material]);mesh.name="zs-guard144";mesh.castShadow=true;mesh.receiveShadow=true;G.scene.add(mesh);return mesh;}

let streetDetails;
// Sort when a player reaches a different part of campus. An unranked
// district otherwise waits behind every earlier district, even across the road.
function southQueue(G,pending){
  let x,z,active;
  const gap=b=>Math.hypot(b.c[0]-G.P.x,b.c[1]-G.P.z);
  function nearest(){
    if(x===undefined||Math.abs(x-G.P.x)+Math.abs(z-G.P.z)>60){
      x=G.P.x;z=G.P.z;
      pending.sort((a,b)=>gap(b)-gap(a));
    }
    return pending.at(-1);
  }
  return {
    priority(){
      // Do not make the title screen wait for optional models.
      if(!window.__rpg?.started)return Number.MAX_VALUE;
      const next=nearest();
      const d=Math.min(active?gap(active):Infinity,next?gap(next):Infinity);
      return d<120?d:Number.MAX_VALUE;
    },
    *[Symbol.iterator](){
      while(pending.length){
        nearest();active=pending.pop();
        yield active;active=null;
      }
    }
  };
}
function* build(targets){
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  streetDetails=window.SouthStreetExteriors?.({SPEC,TL,TR,GLASS_START,gh,boxT,quad,tri,trimUV,offsetRaw,longestEdge,edgeFacing,outN,streetFacade,policyWindows,inset,flat,ring,walls,cylinder,facadeLettering,surveyPaving,facilityFrame,facilityFace,boxF,API,letterFace,hipRoof,surveyEdge,tileUV,BAYM,FLM,G,T,clamp,activeBuilding:()=>windowBuilding});
  const SZ=MOBILE?512:1024;const fa=yield* facadeAtlas(SZ);yield;labels=labelAtlas();
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const mk=()=>{const m=new T.MeshStandardMaterial({color:"#ffffff",map:fa.map,roughness:1,metalness:1,roughnessMap:fa.rmt,metalnessMap:fa.rmt,vertexColors:true,emissive:0xffffff,emissiveMap:fa.em,emissiveIntensity:0,envMapIntensity:0.85});if(env())m.envMap=env();return m;};
  const MF=mk(),MFd=mk();
  const MT=new T.MeshLambertMaterial({color:"#ffffff",map:yield* trimAtlas(MOBILE?128:256),vertexColors:true});
  if(window.NightLights&&NightLights.patch){try{NightLights.patch(MF,{kind:"lab",cells:[1,1],base:1,seed:31});NightLights.patch(MFd,{kind:"dorm",cells:[1,1],base:1,seed:57});}catch(e){}}
  if(window.WallWear){
    const K=WallWear.K,cls=[],finish=[];
    const put=(list,kind,ids)=>{for(const id of ids)list[id]=kind;};
    put(cls,[K.BRICK,.24,.075],[TL.BEI,TL.BEIb,TL.RED,TL.REDb,TL.DRK,TL.DRKb,TL.BRN,TL.BRNb,TL.WELFARE,TL.TAN,TL.FAMILY,TL.OCULUS,TL.FAMILY_END,TL.BTL,TL.BTL_BLANK,TL.BTL_DARK,TL.BTL_PAIR,TL.ASIA,TL.ASIA_SIGN,TL.DAELIM]);
    put(cls,K.STONE,[TL.STN,TL.STNb,TL.BGP,TL.BGPb,TL.CRM,TL.GLOBAL,TL.GLOBAL_BLANK,TL.CJ_STONE,TL.CJ_SIGN,TL.DORM_TILE,TL.APW]);
    put(cls,K.METAL,[TL.MTL,TL.MTLb,TL.DGR,TL.DGRb,TL.YEL,TL.STL,TL.LOTTE_SIGN]);
    put(cls,K.PAINT,[TL.WTE,TL.APS,TL.WHITE_END,TL.DORM_WHITE,TL.DORM_STAIR,TL.BK_LEFT,TL.BK_RIGHT,TL.FAMILY_AC]);
    for(const [tile,brick,metal] of window.CampusFacades60?.tiles||[])cls[tile]=brick?[K.BRICK,.24,.075]:metal?K.METAL:K.STONE;
    for(const m of [MF,MFd])WallWear.patch(m,{name:"south",cells:[8,FACADE_ROWS],size:[BAYM,FLM],inset:[.008,.008],cls});
    put(finish,WallWear.part(K.PAINT),[TR.W,TR.LG,TR.DG,TR.BE,TR.YE,TR.PK,TR.BR,TR.TE,TR.CR]);put(finish,K.BRICKTONE,[TR.RB]);put(finish,K.METAL,[TR.BK]);
    WallWear.patch(MT,{name:"south-trim",cells:[4,4],size:[1,1],inset:[.03,.03],cls:finish});
  }
  window.Render?.prepareProbeGlazing?.(MF);
  window.Render?.prepareProbeGlazing?.(MFd);
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){for(const m of [MF,MFd]){m.envMap=em;m.needsUpdate=true;}}});
  const done=[];const miss=[];
  const tick=()=>{try{windows.update(G,MOBILE);const e=nightK(G)*1.15;MF.emissiveIntensity=e;MFd.emissiveIntensity=e;}catch(err){console.warn("[ZoneSouth]",err);}};
  setInterval(tick,300);API.windows=windows.stats;
  const batch=FacadeOpening.atlasBuilder?.()||Acc;
  for(const b of targets){
    const key=keyOf(b);
    try{const r=yield* buildOne(b,key,MF,MFd,MT,batch);if(r)done.push(r);else miss.push(key);}
    catch(e){console.warn("[ZoneSouth]",key,e);miss.push(key+":"+e.message);}
    yield;
  }
  let guard=null;const tryGuard=(n)=>{if(guard||ONLY&&!ONLY.has("144"))return;const LM=window.Landmarks2;if(LM&&LM.guardSpot){try{guard=guardHouse(MF,MT);API.guard=guard;API.stats.guard=!!guard;}catch(e){console.warn("[ZoneSouth] 수위실",e);}}
    else if(n<120&&!(LM&&(LM.off||LM.ready&&!LM.guardSpot)))setTimeout(()=>tryGuard(n+1),500);};tryGuard(0);
  API.built=done;API.stats.n=done.length;API.stats.miss=miss;API.stats.tris=done.reduce((s,r)=>s+r.tris,0);API.stats.tex=SZ;
  tick();
  API.mats=[MF,MFd,MT];API.ready=true;console.log("[ZoneSouth]",JSON.stringify({n:done.length,miss,tris:API.stats.tris,ms:API.stats.ms}));
  try{dispatchEvent(new CustomEvent("zonesouth:ready"));}catch(e){}}

(function wait(n){const g=window.__g;const BL=window.BUILDINGS;
  if(g&&g.B&&g.scene&&g.hAt&&g.camera&&(!BL||BL.off||BL.ready||n>300)){G=g;
    let started=false;
    const go=()=>{
      if(started)return;
      started=true;
      const targets=southQueue(G,G.B.filter(b=>API.owns(b)));
      window.FacadeInstances.buildZone("ZoneSouth",build(targets),API,false,targets.priority);
    };
    if(window.Roads&&!Roads.ready&&n<400)return setTimeout(()=>wait(n+1),100);
    if(window.SouthStreetExteriors||!window.IdleMods)go();
    else{addEventListener("gwanak:south-street",go,{once:true});IdleMods.ready(go);}}
  else if(n<1500)setTimeout(()=>wait(n+1),100);})(0);
})();
