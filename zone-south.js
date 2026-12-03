/* 관악캠퍼스 남부·동부 건물 외관. SPEC과 NAMED가 전담할 동을 지정한다.
   건물마다 기존 b.mesh에 외벽·마감 지오메트리를 연결해 클릭, 건물 카드, 부수기 동작을 유지한다.
   지붕·기둥·창·표지는 동별 사진을 따르고, 표제부가 있는 건물은 등록 층수와 높이를 쓴다.
   기본 충돌 외곽은 b.p다. 개방된 현관·주차장과 계단은 보행 높이와 충돌을 별도로 연결한다.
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
const MOBILE=Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hashS=s=>{let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};

/* ───────── 외벽 칸 ───────── */
const TL={BEI:0,BEIb:1,RED:2,REDb:3,DRK:4,DRKb:5,BRN:6,BRNb:7,STN:8,STNb:9,MTL:10,MTLb:11,BGP:12,BGPb:13,GBL:14,GTE:15,
  GCL:16,DGR:17,DGRb:18,WTE:19,ORG:20,APS:21,APW:22,STO:23,YEL:24,SOL:25,PYR:26,TAN:27,STL:28,CRM:29,HNK:30,GIW:31, FAMILY:32,OCULUS:33,FAMILY_END:34,GLOBAL:35,GLOBAL_BLANK:36,BTL:37,BTL_BLANK:38,WHITE_END:39,ASIA:40,ASIA_SIGN:41,CJ_STONE:42,CJ_SIGN:43,LOTTE_SIGN:44,WELFARE:45,LG_GLASS:46,SK_GLASS:47,DORM_TILE:72,DORM_WHITE:73,DORM_STAIR:74,BK_LEFT:75,BK_RIGHT:76,FAMILY_AC:77,DAELIM:78,SAMSUNG_GLASS:79};
// 마감 칸: 0 흰 1 밝은 회색 2 짙은 회색 3 옥상 회색 4 옥상 초록 5 잔디 6 베이지 7 붉은 벽돌 8 노랑 9 데크 10 흙 11 분홍 12 짙은 갈색 13 청록 14 크림 15 검정
const TR={W:0,LG:1,DG:2,RF:3,RG:4,GR:5,BE:6,RB:7,YE:8,DK:9,SO:10,PK:11,BR:12,TE:13,CR:14,BK:15};

/* ───────── 건물 명세(사진 번호는 /tmp/namu, 나무위키 목록 순서) ─────────
   fl 층수, fh 층고, wall/blank 창 칸과 막힌 칸, alt 다른 면(odd 홀수 변, short 짧은 변), base 1층 칸('pil' 필로티), strip 세로 유리 띠,
   stair 유리 계단실 칸, cyl 원통, bands 층 띠 마감 칸, cap 파라펫 마감, roof 'flat' | 'hip', roofT 옥상 칸, tiers 층별 외곽 줄이기,
   canopy 출입 캐노피, ends 변 양 끝 칸 막힘, dorm 기숙사 불빛 */
const S_=(o)=>Object.assign({fh:3.8,cap:TR.W,roofT:TR.RF,roof:"flat",kit:true},o);
const SPEC={
  "201":S_({fl:4,registeredHeight:22,floorSource:"서울시 건축물대장 표제부",fh:4.70,wall:TL.WHITE_END,blank:TL.WHITE_END,roofT:TR.LG,kit:false}),
  // 수의대(사진 079~083)
  "80":S_({fl:3,fh:5.23,floorSource:"서울시 건축물대장 표제부",wall:TL.RED,blank:TL.REDb,base:TL.STO,stair:TL.GCL,canopy:1,ends:1,src:"079"}),
  "vet-center":S_({exterior:centralVetHospital,fl:3,fh:4.2,floorSource:"80동 병원 마당의 2026년 7월 거리뷰에서 3개 창 층을 확인, 높이는 사진 비례 추정",wall:TL.RED,blank:TL.REDb,kit:false}),
  "80-1":S_({fl:4,registeredHeight:14.6,floorSource:"서울시 건축물대장 표제부 · 2017 신관",fh:(14.6-1.55)/4,wall:TL.RED,blank:TL.REDb,cap:TR.LG,kit:false}),
  "81":S_({fl:6,fh:4.75,floorSource:"서울시 건축물대장 표제부",exterior:biotechHall,src:"081"}),
  "85":S_({exterior:vetHall,fl:10,registeredHeight:46.85,fh:(46.85-.47)/10,floorSource:"서울시 건축물대장 표제부",wall:TL.STN,blank:TL.STNb,strip:{tile:TL.GTE,at:[0.72]},base:TL.STO,stair:TL.GTE,ends:1,src:"082"}),
  // 행정대학원, 환경대학원(092~095)
  "57":S_({exterior:publicPolicyHall,fl:4,fh:4.18,registeredHeight:26.7,floorSource:"서울시 건축물대장 표제부 · 행정대학원 57동 층별 안내",kit:false}),
  "57-1":S_({exterior:publicPolicyAnnex,fl:5,fh:3.65,floorSource:"행정대학원 57-1동 층별 안내 · 지하 2층, 지상 5층",kit:false}),
  "82":S_({fl:5,fh:4.78,floorSource:"서울시 건축물대장 표제부",wall:TL.MTL,blank:TL.MTLb,alt:{when:"short",tile:TL.GTE,blank:TL.GTE},base:TL.STO,garden:1,kit:false,src:"094, 095"}),
  // 환경안전원, 정보화본부, 입학본부, 우정원(110~114)
  "97":S_({fl:3,fh:5.5,floorSource:"서울시 건축물대장 표제부",wall:TL.BEI,blank:TL.BEIb,strip:{tile:TL.GBL,at:[0.22]},ends:1,src:"110"}),
  "98":S_({exterior:environmentalSafetyHall,registeredHeight:11.66,fl:2,fh:5.38,floorSource:"서울시 건축물대장 표제부",wall:TL.BEI,blank:TL.DGRb,alt:{when:"short",tile:TL.BEIb,blank:TL.BEIb},src:"111"}),
  "102":S_({fl:4,fh:3.64,floorSource:"서울시 건축물대장 표제부",wall:TL.STN,blank:TL.STNb,canopy:1,ends:1,src:"112"}),
  "150":S_({fl:5,fh:3.81,floorSource:"서울시 건축물대장 표제부",wall:TL.RED,blank:TL.REDb,exterior:admissionsHall,kit:false,src:"113"}),
  "153":S_({fl:5,fh:4.54,floorSource:"서울시 건축물대장 표제부",wall:TL.WTE,blank:TL.STNb,base:"pil",pilT:TR.BE,kit:false,src:"114"}),
  // 기초교육원, 학군단, 멀티미디어강의동, 언어교육원 단지, CJ 국제센터(116~123)
  "61":S_({fl:4,wall:TL.GTE,blank:TL.MTLb,alt:{when:"odd",tile:TL.MTL,blank:TL.MTLb},base:TL.STO,eave:{d:2.6,h:0.5,r:TR.LG},canopy:1,src:"116"}),
  "66b":S_({fl:2,wall:TL.RED,blank:TL.REDb,ends:1,src:"117"}),
  "83":S_({exterior:mediaLectureHall,fl:6,registeredHeight:26.4,fh:(26.4-.42)/6,floorSource:"서울시 건축물대장 표제부",wall:TL.MTLb,blank:TL.MTLb,alt:{when:"odd",tile:TL.GCL,blank:TL.GCL},base:"pil",cap:TR.LG,src:"118"}),
  "137":S_({fl:4,fh:3.99,floorSource:"서울시 건축물대장 표제부",wall:TL.BRN,blank:TL.BRNb,ends:1,src:"119"}),
  "137-1":S_({fl:5,fh:3.88,floorSource:"서울시 건축물대장 표제부",wall:TL.GTE,blank:TL.GTE,alt:{when:"short",tile:TL.DGRb,blank:TL.DGRb},base:TL.STO,src:"120"}),
  "137-2":S_({fl:5,fh:(20.1-.85)/5,registeredHeight:20.1,floorSource:"서울시 건축물대장 표제부",exterior:daelimHall}),
  "152":S_({fl:2,registeredHeight:12,fh:(12-.35)/2,exterior:cjCenter,floorSource:"국제협력본부 152동 방문 안내"}),
  "152-1":S_({fl:6,registeredHeight:31.3,fh:(31.3-.99)/6,exterior:lotteCenter,floorSource:"건축공간연구원 준공 자료, 지하 1층"}),
  // 어린이집(124, 125)
  "941":S_({fl:3,fh:3.73,floorSource:"서울시 건축물대장 표제부",wall:TL.BRN,blank:TL.BRNb,cyl:{corner:1,r:4.2,tile:TL.BRNb,up:0.45},kit:false,tiers:[[0,2,0],[2,3,3.3]],cap:TR.BE,src:"124"}),
  "941-1":S_({fl:4,floorSource:"서울시 건축물대장 표제부",fh:3.4,wall:TL.MTL,blank:TL.MTLb,base:TL.STO,alt:{when:"short",tile:TL.WHITE_END,blank:TL.WHITE_END},kit:false,src:"125"}),
  // 69, 101, 104, 105(136~141)
  "101":S_({fl:6,registeredHeight:29.9,fh:(29.9-.42)/6,exterior:scienceCenter,floorSource:"아시아연구소 개관 자료, 지하 2층"}),
  "104":S_({fl:2,fh:5.05,registeredHeight:11,kit:false,floorSource:"서울시 건축물대장 표제부",wall:TL.RED,blank:TL.REDb,canopy:1,ends:1,src:"138"}),
  "104-1":S_({fl:5,fh:4.86,floorSource:"서울시 건축물대장 표제부",wall:TL.CRM,blank:TL.CRM,alt:{when:"short",tile:TL.GCL,blank:TL.GCL},base:TL.STO,src:"139"}),
  "105":S_({fl:3,floorSource:"서울시 건축물대장 표제부",wall:TL.STN,blank:TL.STNb,cyl:{corner:2,r:3.2,tile:TL.STL,up:2},src:"140, 141"}),
  "107-1":S_({exterior:forestBungalow,fl:1,sunroom:true,kit:false,floorSource:"서울대 학교 사진과 항공 지붕"}),
  "107-3":S_({exterior:forestBungalow,fl:1,kit:false,floorSource:"서울대 학교 사진과 항공 지붕"}),
  // 130~139(142~149)
  "130":S_({fl:3,wall:TL.BGP,blank:TL.BGPb,src:"142"}),
  "131":S_({fl:5,wall:TL.MTL,blank:TL.MTLb,base:TL.STO,src:"143"}),
  "132":S_({fl:4,fh:5.18,floorSource:"서울시 건축물대장 표제부",wall:TL.BGP,blank:TL.BGPb,pilaster:TR.RB,src:"144"}),
  "133":S_({fl:5,wall:TL.MTL,blank:TL.MTLb,bands:TR.W,tiers:[[0,2,0],[2,4,1.6],[4,5,3.2]],src:"145"}),
  "135":S_({fl:5,wall:TL.RED,blank:TL.REDb,canopy:1,ends:1,src:"146"}),
  // 연구공원(156~161, 197)
  "940":S_({fl:5,fh:4.84,floorSource:"서울시 건축물대장 표제부",wall:TL.GBL,blank:TL.GBL,tiers:[[0,1,0,TL.STO],[1,5,13]],podRoof:"glass",src:"156"}),
  "942":S_({fl:5,fh:4.46,floorSource:"서울시 건축물대장 표제부",wall:TL.LG_GLASS,blank:TL.LG_GLASS,base:"pil",cap:TR.DG,kit:false,src:"157"}),
  "943":S_({fl:6,fh:4.52,floorSource:"서울시 건축물대장 표제부",wall:TL.SK_GLASS,blank:TL.SK_GLASS,base:TL.STO,cap:TR.LG,kit:false,src:"158"}),
  "944":S_({fl:10,fh:4.89,floorSource:"서울시 건축물대장 표제부",exterior:samsungLab,src:"159"}),
  "945":S_({fl:6,fh:5.45,floorSource:"서울시 건축물대장 표제부",wall:TL.DRKb,blank:TL.DRKb,stripe:{tile:TL.GBL,every:3},base:TL.STO,cap:TR.BR,src:"160"}),
  "946":S_({fl:12,fh:2.73,floorSource:"서울시 건축물대장 표제부",wall:TL.APS,blank:TL.WHITE_END,dorm:1,kit:false,src:"197"}),
  "950":S_({fl:5,fh:5.06,floorSource:"서울시 건축물대장 표제부",wall:TL.STN,blank:TL.STNb,alt:{when:"odd",tile:TL.GTE,blank:TL.GTE},base:TL.STO,src:"161"}),
  "950b":S_({fl:4,wall:TL.STN,blank:TL.STNb,alt:{when:"odd",tile:TL.GTE,blank:TL.GTE},src:"161"}),
  // 호암교수회관(164~168)
  "127-1":S_({exterior:hoamOffice,fl:1,registeredHeight:3.6,fh:3.6,floorSource:"서울시 건축물대장 표제부",kit:false}),
  "128":S_({exterior:hoamStore,fl:1,fh:3.25,floorSource:"서울대 캠퍼스맵 128동 외관 사진",kit:false}),
  "125":S_({exterior:facultyHouse,fl:5,fh:3.38,floorSource:"서울시 건축물대장 표제부 · 지상 5층 지하 1층",kit:false,src:"164"}),
  "125-1":S_({fl:2,registeredHeight:14.75,floorSource:"서울시 건축물대장 표제부",fh:5.05,wall:TL.RED,blank:TL.REDb,strip:{at:[0.5],tile:TL.GCL},roofT:TR.DG,kit:false,src:"165"}),
  "125-2":S_({exterior:guestHouse,registeredHeight:9.65,fl:2,fh:4.38,floorSource:"서울시 건축물대장 표제부",wall:TL.RED,blank:TL.REDb,cap:TR.BR,src:"166"}),
  "126":S_({fl:5,fh:3.3,floorSource:"삼우건축 호암생활관 설계기록",wall:TL.MTL,blank:TL.MTLb,alt:{when:"short",tile:TL.REDb,blank:TL.REDb},kit:false,src:"167"}),
  "127":S_({fl:6,floorSource:"서울시 건축물대장 표제부",fh:3.3,wall:TL.RED,blank:TL.REDb,alt:{when:"odd",tile:TL.MTL,blank:TL.MTLb},stair:TL.GTE,canopy:1,kit:false,src:"168"}),
  // 관악사(172, 173, 182~190)
  "918":S_({fl:8,fh:2.75,registeredHeight:24.1,kit:false,floorSource:"서울시 건축물대장 표제부",wall:TL.TAN,blank:TL.TAN,bands:TR.CR,dorm:1,src:"182"}),
  "919":S_({fl:9,fh:3.16,floorSource:"서울시 건축물대장 표제부",wall:TL.DORM_WHITE,blank:TL.WHITE_END,alt:{when:"short",tile:TL.WHITE_END,blank:TL.WHITE_END},strip:{at:[0.21,0.55,0.84],tile:TL.DORM_STAIR},dorm:1,bands:TR.CR,kit:false,stairHeads:true,src:"919 생활관 시설사진, 표 3-8"}),
  "920":S_({fl:4,fh:3.35,exterior:welfareHall,floorSource:"서울시 건축물대장 표제부, 지상4층 지하1층"}),
  "921":S_({floorSource:"주거환경 조사 거주층 기준",fl:4,fh:3.1,wall:TL.DRK,blank:TL.DRKb,roof:"hip",roofT:TR.DG,cap:TR.DG,dorm:1,canopy:1,alt:{when:"short",tile:TL.DRKb,blank:TL.DRKb},src:"185"})
};
// 남쪽 나머지(110~129번대): 동원생활관, 총장 공관, 교수아파트(사진 032, 170, 171)
// 국제대학원, 치의학대학원 첨단복합단지, 제1파워플랜트, 신림변전소(사진 096, 099, 198, 199)
SPEC["140"]=S_({fl:4,wall:TL.STN,blank:TL.STNb,base:TL.STO,canopy:1,eave:{d:0.8,h:0.7,r:TR.W},src:"096"});
SPEC["86"]=S_({fl:6,fh:4.37,floorSource:"서울시 건축물대장 표제부",wall:TL.CRM,blank:TL.CRM,base:"pil",floorTile:{1:TL.GCL},eave:{d:1.4,h:0.8,r:TR.BR},src:"099"});
SPEC["68"]=S_({fl:2,fh:5.5,exterior:powerPlant68,src:"198"});
SPEC["68-1"]=S_({fl:4,fh:4.99,floorSource:"서울시 건축물대장 표제부",wall:TL.CRM,blank:TL.CRM,strip:{tile:TL.GTE,at:[0.3,0.7]},src:"199"});
SPEC["121"]=S_({exterior:officialResidence,registeredHeight:11,fl:3,fh:3.37,floorSource:"서울시 건축물대장 표제부",wall:TL.BEI,blank:TL.BEIb,alt:{when:"odd",tile:TL.APW,blank:TL.APW},cap:TR.W,kit:false,src:"170"});
// The seven faculty apartment register entries share a 14.95 m height and five storeys.
SPEC["122"]=S_({fl:5,fh:2.75,registeredHeight:14.95,floorSource:"서울시 건축물대장 표제부",wall:TL.APS,blank:TL.BEIb,
  roof:"barrel",roofRise:.70,roofT:TR.DG,dorm:1,kit:false,src:"SNU Campus Map 122-1…122-7"});
SPEC["936"]=S_({fl:10,fh:(30.5-.88)/10,registeredHeight:30.5,floorSource:"서울시 건축물대장 표제부",dorm:1,exterior:staffApartments});
for(const d of ["922","923","924","925","926"])SPEC[d]=Object.assign({},SPEC["921"],{src:String(186+(+d-922))});
for(const d of ["919A","919C","919D"])SPEC[d]=SPEC["919"];
// 동별 외곽선은 campus.json, 사진·층수 대조 근거는 project/docs/residence-exteriors.md.
for(const key of ["900","901","902","903","904","905","906"]){
  const tower=Number(key)<=903;
  SPEC[key]=S_({fl:8,floorSource:"2010년 준공 자료 및 서울시 건축물대장(900·905, 901·906은 합산 표제)",fh:3.15,dorm:1,wall:TL.BTL,blank:TL.BTL_BLANK,
    strip:{at:tower?[0.5]:[0.25,0.75],tile:TL.GCL},ends:1,base:key==="901"?TL.STO:undefined,cap:TR.CR});
}
SPEC["906"].exterior=graduateHall906;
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
  ["삼성전자서울대연구소",[833.2,-549.4],"944"],["게스트하우스",[807.5,-623.4],"125-2"],["919D",[691.1,-64.2],"919D"],["919A",[654.9,-159.6],"919A"],["919C",[694.5,-85.1],"919C"],["총장 공관",[561.7,-531.0],"121"],["파워플랜트",[349.1,-466.1],"68"],["신림변전소",[337.4,-518.3],"68-1"],["직원아파트",[774.7,-556.2],"936"],
  ...[["A",[543.7,-556.6]],["B",[578.6,-583.1]],["C",[522.7,-579.5]],["D",[570.3,-613.9]],["E",[527.0,-638.7]],["F",[566.5,-665.2]],["G",[523.1,-665.2]],["H",[560.7,-688.3]],["I",[532.1,-707.0]]].map(([n,c])=>[n,c,"122"])];
function keyOf(b){if(!b)return null;
  if(b.dong){if(b.dong==="950"||b.dong==="945"||b.dong==="944")return null;return SPEC[b.dong]?b.dong:null;}
  for(const [n,c,k] of NAMED)if(b.name===n&&Math.hypot(b.c[0]-c[0],b.c[1]-c[1])<3)return k;return null;}
API.keyOf=keyOf;
const OTHER=b=>{try{const d=b.dong;return !!((window.ZoneNatsci&&ZoneNatsci.owns&&ZoneNatsci.owns(d))||(window.ZoneHumSoc&&!ZoneHumSoc.off&&ZoneHumSoc.owns(b))||(window.ZoneArts&&ZoneArts.owns&&ZoneArts.owns(b))||(window.ZoneEng&&!ZoneEng.off&&ZoneEng.owns&&ZoneEng.owns(b))||(d==="138"&&QS.get("b138")!=="0"));}catch(e){return false;}};
API.owns=b=>{const k=keyOf(b);return !!k&&(!ONLY||ONLY.has(k))&&!OTHER(b);};
API.spec=SPEC;

/* ───────── 기하 도우미 ───────── */
const {tri,quad}=window.BuildingGeometry;
function Acc(){const walls=BuildingGeometry.acc();walls.u1=[];return walls;}
function toGeo(groups){return FacadeOpening.geometry(groups,true);}
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2;};
function segDist(px,pz,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
function edgeDist(x,z,p){let m=1e9;for(let i=0;i<p.length;i++)m=Math.min(m,segDist(x,z,p[i],p[(i+1)%p.length]));return m;}
function clean(p){const o=[];for(const q of p){const l=o[o.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.3)o.push([q[0],q[1]]);}
  if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.3)o.pop();
  // 거의 일직선인 점 제거
  for(let it=0;it<3;it++)for(let i=0;i<o.length&&o.length>3;i++){const a=o[(i-1+o.length)%o.length],b=o[i],c=o[(i+1)%o.length];
    const cr=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;if(cr/L<0.25){o.splice(i,1);i--;}}
  return o;}
// 바깥 법선(외곽선 안팎 검사로 확정)
function outN(a,c,P){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;const n=[(c[1]-a[1])/L,-(c[0]-a[0])/L];const m=[(a[0]+c[0])/2+n[0]*0.15,(a[1]+c[1])/2+n[1]*0.15];return pip(m[0],m[1],P)?[-n[0],-n[1]]:n;}
// d>0 안쪽, d<0 바깥(마이터)
function offsetRaw(p,d){const s=Math.sign(area(p))||1,n=p.length,o=[];
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];const e1=[b[0]-a[0],b[1]-a[1]],e2=[c[0]-b[0],c[1]-b[1]];const l1=Math.hypot(...e1)||1,l2=Math.hypot(...e2)||1;
    const n1=[-e1[1]/l1*s,e1[0]/l1*s],n2=[-e2[1]/l2*s,e2[0]/l2*s];let m=[n1[0]+n2[0],n1[1]+n2[1]];const ml=Math.hypot(...m);if(ml<1e-3)m=n1;else m=[m[0]/ml,m[1]/ml];
    const k=Math.sign(d)*Math.min(Math.abs(d)/Math.max(0.3,m[0]*n1[0]+m[1]*n1[1]),Math.abs(d)*2.5);o.push([b[0]+m[0]*k,b[1]+m[1]*k]);}return o;}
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
  "105":["105","#334e72","#ededeb"],
  "125":["호암교수회관","#f0e8d6","#8b604e"],
  "125-1":["삼성컨벤션센터","#fff3d8",null,"SAMSUNG CONVENTION CENTER"],
  "137-2":["137-2","#f3eee1",null],
  "137":["137","#f8f2e9","#837263"],
  "137-1":["137-1","#e9ebe7","#555958"],
  "150-N":["150","#e9e7d9","#ab795e"],
  "LG":["LG","#494b4c",null],
  "931-N":["931","#35526a","#dad4c0"],
  "150":["입학본부","#394352","#c89978","Office of Admissions"],
  "201":["201","#29406c","#e1ded4"],
  "900":["900","#41434b","#e2d8ca"],
  "906-N":["906","#e4e3dc",null],
  "904":["904","#584535","#ccab86"],
  "920":["관악사 방범센터","#ffffff","#245387"],
  "921":["921","#f1f2e7","#284e43"],
  "922":["922","#41494a","#e5e7dd"],
  "925":["925","#3e6651","#c4d7ca"],
  "946":["946","#484d51","#ddded9"]
};
const WALL_MARKS={
    "57-1":[-.84,.54,.23,2.25,4.4,.85],"80":[.69,.72,.66,2.2,5.0,.92],
    "98":[-.98,.18,.22,2.2,1.55,.97],"102":[.76,-.65,.22,2.05,1.75,.90],
    "104-1":[-.86,-.50,.23,2.42,2.10,.64],"105":[.94,.33,.13,1.98,1.75,.88],
    "125":[.99,0,.47,1.55,5.1,.67],"137":[.99,0,.84,1.4,1.9,.75],
    "137-1":[-.93,.36,.82,1.30,2.10,.70],"946":[-.98,-.18,.88,4.10,1.55,.75],
    "904":[.18,-.98,.13,2.05,1.9,.91]
  };
const CUSTOM_LABEL_SIZES={
  "vet-sign":[5.4,1.42],"vet-number":[1.2,.75],
  "125-1":[5.85,1.02],"150":[3.3,.75],"201":[2.05,.94],"900":[1.28,.34],"920":[3.65,.78],"925":[1.1,.42]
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
    if(id==="57"){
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
  const [c,g]=cv(S,height),[ce,ge]=cv(S/2,height/2),[cr,gr]=cv(S/4,height/4);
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
  const panel=(col,joint,pw,ph)=>{fill(col,0,0,BAYM,FLM);for(let i=0;i<14;i++){g.fillStyle=`rgba(${rnd()<0.5?0:255},${rnd()<0.5?0:255},${rnd()<0.5?0:255},0.025)`;const r=R(rnd()*BAYM,rnd()*FLM,BAYM,FLM);g.fillRect(r[0],r[1],r[2]*0.4,r[3]*0.3);}
    g.fillStyle=joint;for(let x=0;x<=BAYM+0.01;x+=pw){const r=R(x-0.012,0,x+0.012,FLM);g.fillRect(r[0],r[1],Math.max(1,r[2]),r[3]);}
    for(let y=0;y<=FLM+0.01;y+=ph){const r=R(0,y-0.012,BAYM,y+0.012);g.fillRect(r[0],r[1],r[2],Math.max(1,r[3]));}
    noise(W8*H4/70,0.04);streaks();rm(200,0,0,0,BAYM,FLM);};
  // 창: 깊이 그늘, 유리 그라데이션, 창틀, 창살, 블라인드. 발광 맵에 같은 자리
  const win=(x0,y0,x1,y1,o)=>{o=o||{};const fr=o.frame||"#e9e7e2",gl=o.glass||["#8ea3ad","#3f525c","#26343c"];
    const brick=[TL.RED,TL.BRN,TL.DRK,TL.TAN,TL.BEI,TL.FAMILY,TL.ASIA].includes(activeTile);
    const depth=activeTile===TL.BTL?.32:activeTile===TL.ASIA?.40:activeTile===TL.FAMILY?.39:activeTile===TL.GLOBAL?.32:brick?.28:.21;
    const bars=o.mull==null?1:o.mull;
    const tone=[TL.WTE,TL.FAMILY,TL.BTL].includes(activeTile)?1:[TL.BRN,TL.DGR,TL.GLOBAL].includes(activeTile)?2:0;
    windows.define(activeTile,{glassTile:GLASS_START+(o.glassTone??tone),left:x0,right:x1,bottom:y0,top:y1,depth:o.depth??depth,frame:o.fw||.065,frameDepth:.077,
      verticals:activeTile===TL.BTL?[[.5,0,.39]]:Array.from({length:bars},(_,i)=>(i+1)/(bars+1)),horizontals:o.tr?[o.tr]:[],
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
  at(TL.DRKb);brick([112,64,54],"#9a8a80",0.24);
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
  at(TL.BGPb);panel("#d8c9a8","#bcae90",1.8,1.27);
  // 14~16 커튼월
  yield;
  at(TL.GBL);curtain(["#a9c6e6","#4f7fb2","#264a7c"],1.2,[0.9],"#8aa0b6",{spandrel:"#2e4566",sh:0.85,metal:140});
  at(TL.GTE);curtain(["#a7d0cc","#4f9590","#2b5e5c"],1.2,[0.85,2.7],"#c8d4d2",{spandrel:"#36605d",sh:0.75});
  yield;
  at(TL.LG_GLASS);curtain(["#789da8","#276578","#19475c"],1.23,[.29,.54,3.46],"#3c5155",{rough:30});
  at(TL.SK_GLASS);curtain(["#82a1ad","#39718a","#20445e"],1.78,[.31,3.46],"#465861",{rough:28});
  // 944: blue glass, narrow silver uprights and bronze-coloured opaque fins.
  at(TL.SAMSUNG_GLASS);curtain(["#a9ced3","#598f9f","#3d6575"],BAYM/4,[.38,3.12],"#a9b9b7",{rough:31});
  for(const [x,tint] of [[.03,"#aabbb9"],[.50,"#b6a17a"],[.77,"#6b8d91"]]){
    fill(tint,BAYM*x,0,BAYM*(x+.048),FLM);emi("#000",BAYM*x,0,BAYM*(x+.048),FLM);
  }
  at(TL.GCL);curtain(["#c9d8de","#7d969f","#4b5e66"],1.5,[3.3],"#e9ecee",{interior:true,rough:24,metal:90,lit:"#fff4e0"});
  // 17~20
  yield;
  at(TL.DGR);panel("#55585d","#45484c",1.2,1.9);win(0.45,0.5,1.05,3.3,{frame:"#3a3c3f",mull:0,blind:false});win(2.55,0.5,3.15,3.3,{frame:"#3a3c3f",mull:0,blind:false});rmOver(160,60);
  at(TL.DGRb);panel("#55585d","#45484c",1.2,1.9);rm(160,60,0,0,BAYM,FLM);
  yield;
  at(TL.WTE);panel("#ecebe7","#cfcfcb",1.8,1.9);win(0.9,1.0,2.7,2.6,{frame:"#f2f2f0",glass:["#9fd2cc","#4d9d96","#2c6b66"],mull:1});
  at(TL.ORG);panel("#d68f55","#bd7a46",1.2,0.95);win(1.0,1.0,2.6,2.6,{frame:"#efe9df"});
  // 21 아파트(연어색 + 흰 기둥, 발코니 유리 난간) 22 흰 벽 + 연녹 띠
  yield;
  at(TL.APS);panel("#dfad95","#c99682",BAYM,1);
    win(0.03,0.93,3.57,3.56,{frame:"#d4d8d5",mull:2,glass:["#9aafb2","#60747b","#47545a"]});
    for(let x=0.04;x<BAYM;x+=0.16)fill("#6e7474",x,0.35,x+0.026,1.07);
    fill("#dcded8",0,1.06,BAYM,1.13);
  yield;
  at(TL.APW);fill("#f1f1ee",0,0,BAYM,FLM);noise(400,0.03);fill("#b8c7b2",0,0,BAYM,0.32);win(0.45,1.0,1.65,2.5,{frame:"#e6e6e2",mull:1});win(2.0,1.0,3.2,2.5,{frame:"#e6e6e2",mull:1});rmOver(220,0,true);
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
  at(TL.TAN);brick([196,160,122],"#cdbfa8",0.14);win(1.15,1.05,2.45,2.35,{frame:"#f2f0ea",mull:1,tr:0.72,sill:"#eeeae2"});
  yield;
  at(TL.STL);fill("#c3c9ce",0,0,BAYM,FLM);for(let x=0;x<BAYM;x+=0.6){const r=R(x,0,x+0.6,FLM);const gd=g.createLinearGradient(r[0],0,r[0]+r[2],0);gd.addColorStop(0,"#dfe4e8");gd.addColorStop(0.5,"#aab2b8");gd.addColorStop(1,"#d3d8dc");g.fillStyle=gd;g.fillRect(r[0],r[1],r[2],r[3]);}rm(70,220,0,0,BAYM,FLM);
  yield;
  at(TL.CRM);panel("#e1d3b6","#c9bb9e",1.2,0.95);win(1.0,1.0,2.6,2.6,{frame:"#6d6458"});
  at(TL.HNK);fill("#efe9dc",0,0,BAYM,FLM);noise(300,0.03);brick0(0,0,BAYM,0.95);fill("#d8cfbf",0,0.95,BAYM,1.05);win(0.6,1.1,3.0,2.65,{frame:"#6b5240",mull:2,blind:false});rmOver(220,0,true);
  yield;
  at(TL.GIW);fill("#3f7f78",0,0,BAYM,FLM);for(let y=0;y<FLM;y+=0.28){fill("rgba(20,55,52,0.55)",0,y,BAYM,y+0.06);for(let x=0;x<BAYM;x+=0.3)fill("rgba(150,210,200,0.22)",x,y+0.08,x+0.12,y+0.26);}rm(120,40,0,0,BAYM,FLM);
  // 가족생활관: 갈색 조적 사이 넓은 발코니 창과 둥근 계단참 창.
  for(const tile of [TL.FAMILY,TL.OCULUS,TL.FAMILY_END]){
    yield;
    at(tile);brick([158,115,88],"#97795f",0.12);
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
  at(TL.GLOBAL_BLANK);panel("#af947e","#8d7967",1.2,0.65);
  at(TL.GLOBAL);panel("#aa9487","#8e7d71",BAYM,.95);
  win(.82,.95,2.78,2.97,{frame:"#534c45",fw:.096,mull:1,tr:0.27,glass:["#81969c","#52656c","#344044"],sill:"#9f9182"});
  yield;
  at(TL.BTL_BLANK);brick([195,149,111],"#c7ad8b",.055);
  yield;
  at(TL.BTL);brick([197,151,112],"#c9af8b",.055);
  win(.96,1.02,2.64,2.88,{mull:0,tr:.39,fw:.055,frame:"#c1bdaa",sill:"#d6caae"});
  yield;
  at(TL.DORM_TILE);panel("#976b5e","#b39785",.29,.29);
  win(.76,1.0,2.91,2.87,{frame:"#67605a",fw:.065,mull:1,sill:"#baa896"});
  at(TL.DORM_WHITE);panel("#e7e6e2","#d7d7d0",.45,FLM);
  fill("#bdab9c",0,0,BAYM,.205);
  win(.37,.59,1.40,3.05,{frame:"#8f9390",mull:1,tr:.35});
  win(2.32,1.91,2.81,2.76,{frame:"#a1a29e",mull:0});
  // 946's metal infill occupies one lower light, changing sides and floor.
  // The adjacent lower light and the full-height upper row are glazed.
  for(const tile of [TL.BK_LEFT,TL.BK_RIGHT]){
    yield;
    at(tile);panel("#bd907f","#ac8273",1.2,FLM);
    fill("#e1ad93",.07,.12,BAYM-.07,1.28);
    const frame={frame:"#6d7570",fw:.043,mull:1,depth:.20,glassTone:1};
    win(.045,1.27,3.555,3.64,{...frame,mull:2,glassTone:2});
    if(tile===TL.BK_LEFT)win(1.27,.17,3.555,1.28,{...frame,guard:.84});
    else win(.045,.17,2.33,1.28,{...frame,guard:.84});
    fill("#a29c91",0,0,BAYM,.13);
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
  function rmOver(r0,m0,keepWin){if(!keepWin)return;}
  function brick0(x0,y0,x1,y1){const ch=0.075,cw=0.24;fill("#a99a88",x0,y0,x1,y1);for(let r=0,y=y0;y<y1;r++,y+=ch)for(let x=x0-(r%2)*cw/2;x<x1;x+=cw){const k=0.85+rnd()*0.3;g.fillStyle=`rgb(${120*k|0},${58*k|0},${44*k|0})`;const q=R(Math.max(x0,x),y,Math.min(x1,x+cw),Math.min(y1,y+ch));g.fillRect(q[0]+0.5,q[1]+0.5,Math.max(0.5,q[2]-1),Math.max(0.5,q[3]-1));}}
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

function daycareStreetWall(F,Tm,core,base,fh){
  const a=core[1],b=core[2],len=Math.hypot(b[0]-a[0],b[1]-a[1]),bay=len/5;
  const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len,n=outN(a,b,core),angle=Math.atan2(uz,ux);
  const at=(u,v)=>[a[0]+ux*u+n[0]*v,a[1]+uz*u+n[1]*v];
  for(let f=0;f<4;f++)for(let j=0;j<5;j++){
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

function daycareCourtGlazing(F,Tm,core,base,fh){
  for(const side of [4,5]){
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
function boxT(A,c,y0,w,h,d,ry,r,k,openEnds=false){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[c[0]+lx*cs-lz*sn,y0+ly,c[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]],[[0,-1,0],[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]]]];
  const UVQ=[[0,0],[1,0],[1,1],[0,1]];
  for(const [n,vs] of F){if(openEnds&&n[1])continue;const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];
    const L=vs.map((v,i)=>{const p=P(v[0],v[1],v[2]);const t=trimUV(r,UVQ[i][0],UVQ[i][1]);return [p[0],p[1],p[2],nw[0],nw[1],nw[2],t[0],t[1],(k||1)*(n[1]>0?1:n[1]<0?0.62:0.92)];});quad(A,L[0],L[1],L[2],L[3]);}}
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
function barrel(A,P,y,r,rise){const le=longestEdge(P);const ux=[(le.c[0]-le.a[0])/le.L,(le.c[1]-le.a[1])/le.L],vx=[-ux[1],ux[0]];
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of P){const u=(q[0]-le.a[0])*ux[0]+(q[1]-le.a[1])*ux[1],v=(q[0]-le.a[0])*vx[0]+(q[1]-le.a[1])*vx[1];u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  u0-=0.8;u1+=0.8;v0-=1;v1+=1;const W=(u,v)=>[le.a[0]+ux[0]*u+vx[0]*v,le.a[1]+ux[1]*u+vx[1]*v];const half=(v1-v0)/2,vm=(v0+v1)/2,N=10;
  const sec=[];for(let i=0;i<=N;i++){const t=-1+2*i/N;sec.push([vm+t*half,rise*(1-t*t)]);}
  for(let i=0;i<N;i++){const a=sec[i],b=sec[i+1];const dv=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dv,dy)||1;const nv=-dy/l,ny=dv/l;const nx=vx[0]*nv,nz=vx[1]*nv;
    const V=(u,s2,fu)=>{const p=W(u,s2[0]);const t=trimUV(r,fu,i/N);return [p[0],y+s2[1],p[1],nx,ny,nz,t[0],t[1],0.95];};quad(A,V(u0,a,0),V(u1,a,1),V(u1,b,1),V(u0,b,0));
    const Vd=(u,s2)=>{const p=W(u,s2[0]);const t=trimUV(r,0.5,0.5);return [p[0],y+s2[1]-0.2,p[1],-nx,-ny,-nz,t[0],t[1],0.55];};quad(A,Vd(u0,a),Vd(u0,b),Vd(u1,b),Vd(u1,a));}
  for(const [u,s3] of [[u0,-1],[u1,1]]){const n=[ux[0]*s3,ux[1]*s3];for(let i=0;i<N;i++){const a=sec[i],b=sec[i+1];const t=trimUV(TR.W,0.5,0.5);const V=(s2,dy)=>{const p=W(u,s2[0]);return [p[0],y+s2[1]+dy,p[1],n[0],0,n[1],t[0],t[1],0.9];};
    quad(A,V(a,-0.2),V(b,-0.2),V(b,0),V(a,0));}}}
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
function nicemWindows(F,Tm,P,base,fh,f0,f1,cut){
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
    const n=outN(a,b,P),street=f0===0&&n[1]>.85&&L>16,nb=Math.max(1,Math.round(L/(street?6.1:3.65))),w=L/nb;
    for(let f=f0;f<f1;f++)for(let k=0;k<nb;k++){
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
function familyRoof(F,Tm,P,y){
  const edge=longestEdge(P),n=edge.n;
  const project=p=>(p[0]-edge.a[0])*n[0]+(p[1]-edge.a[1])*n[1];
  const offsets=P.map(project),lo=Math.min(...offsets),hi=Math.max(...offsets);
  const mid=(hi+lo)/2,half=(hi-lo)/2||1,rise=1.55;
  const roofY=v=>y+rise*(1-Math.abs(project(v)-mid)/half);
  for(const s of [-1,1]){
    const slope=[];
    for(let i=0;i<P.length;i++){
      const a=P[i],c=P[(i+1)%P.length],da=(project(a)-mid)*s,dc=(project(c)-mid)*s;
      if(da>=0)slope.push(a);
      if((da>0&&dc<0)||(da<0&&dc>0)){
        const t=da/(da-dc);slope.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);
      }
    }
    if(slope.length<3)continue;
    const k=rise/half,hyp=Math.hypot(1,k);
    const roofVertex=v=>[v[0],roofY(v),v[1],s*n[0]*k/hyp,1/hyp,s*n[1]*k/hyp,...trimUV(TR.BR,0.5,0.5),0.97];
    for(const [i,j,l] of triangulate(slope))tri(Tm,roofVertex(slope[i]),roofVertex(slope[j]),roofVertex(slope[l]));
    for(let i=0;i<slope.length;i++){
      const a=slope[i],c=slope[(i+1)%slope.length];
      if(Math.abs(project(a)-mid)<0.01&&Math.abs(project(c)-mid)<0.01)continue;
      const heightA=roofY(a),heightC=roofY(c);
      if(Math.max(heightA,heightC)<y+0.01)continue;
      const no=outN(a,c,P);
      const v=(p,h,u,vv)=>[p[0],h,p[1],no[0],0,no[1],...tileUV(TL.FAMILY_END,u,vv),0.95,0,0];
      quad(F,v(a,y,0,0),v(c,y,1,0),v(c,heightC,1,(heightC-y)/FLM),v(a,heightA,0,(heightA-y)/FLM));
    }
  }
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
function graduateHall906(F,Tm,P,unused,S){
  const north=edgeFacing(P,[0,-1]),courtWing=edgeFacing(P,[-1,0]);
  const westIndex=(north.i+P.length-1)%P.length,wa=P[westIndex],wc=north.a;
  const west={a:wa,c:wc,i:westIndex,L:Math.hypot(wc[0]-wa[0],wc[1]-wa[1]),n:outN(wa,wc,P)};
  const fh=S.fh,nf=S.fl,base=gh(...north.a)+.15,roof=base+nf*fh;
  const frame=e=>{
    const ux=(e.c[0]-e.a[0])/e.L,uz=(e.c[1]-e.a[1])/e.L,ry=Math.atan2(uz,ux);
    return {ry,at:(u,d=0)=>[e.a[0]+ux*u+e.n[0]*d,e.a[1]+uz*u+e.n[1]*d]};
  };
  const nfacing=frame(north),width=north.L,at=nfacing.at;
  // North terraces and inset loggia follow the surveyed footprint.
  const terraceEnd=width*.34,stackStart=width*.76,stackEnd=width*.945;
  const split=(range,y,d,tile,n)=>facilityFace(F,at(range[0],d),at(range[1],d),north.n,y,y+fh,tile,n);
  const northSlab=(u0,u1,d0,d1,y,h,material)=>boxT(Tm,at((u0+u1)/2,(d0+d1)/2),y,u1-u0,h,d1-d0,nfacing.ry,material);
  const railing=(edge,start,end,depth,y)=>{
    const {at,ry}=frame(edge),length=end-start;
    boxT(Tm,at((start+end)/2,depth),y+.89,length,.055,.058,ry,TR.DG);
    const posts=Math.max(2,Math.round(length/.40));
    // The slab and top rail enclose both ends of every interior post.
    for(let j=0;j<=posts;j++)boxT(Tm,at(start+length*j/posts,depth),y+.015,.032,.88,.035,ry,TR.LG,1,j>0&&j<posts);
  };
  const flankBalcony=(e,f,u)=>{
    const {at,ry}=frame(e),span=Math.min(3.25,e.L*.27),y=base+f*fh;
    boxT(Tm,at(u,.44),y-.19,span,.21,1.05,ry,TR.W);
    railing(e,u-span*.49,u+span*.49,.95,y);
    for(const side of [-1,1])boxT(Tm,at(u+side*(span/2-.07),.44),y,.13,.94,1.04,ry,TR.W);
  };
  // Each courtyard elevation starts at the shared inside corner.
  const elbow=courtWing.c,leftIndex=(courtWing.i+1)%P.length,leftEnd=P[(leftIndex+1)%P.length];
  const left={a:elbow,c:leftEnd,n:outN(elbow,leftEnd,P),L:Math.hypot(leftEnd[0]-elbow[0],leftEnd[1]-elbow[1])};
  const right={a:elbow,c:courtWing.a,n:courtWing.n,L:courtWing.L};
  const minH=Math.min(...P.map(q=>gh(...q))),lowest=base+(Math.floor((minH-base)/fh)-1)*fh;
  const count=walls(F,P,base,Math.floor((minH-base)/fh)-1,nf,fh,(e,k,nb,f)=>{
    if(e.i===north.i||e.i===leftIndex||e.i===courtWing.i)return -1;
    if(f<0)return TL.STNb;
    if(e.i===west.i){
      const balconyBay=Math.floor(nb*.68);
      if(f>=1&&k===balconyBay)flankBalcony(e,f,e.L*(k+.5)/nb);
      return k===balconyBay?TL.STO:TL.BTL_BLANK;
    }
    return TL.BTL;
  });

  const yardFrame=frame(right);
  const yardBase=gh(...yardFrame.at(3,1.6))+.06,storey=(roof-yardBase)/nf;
  const galleryWidth=right.L/Math.round(right.L/BAYM)*2,galleryDepth=1.85;
  const leftPanelByFloor=[0,2,-1,0,1,-1,2];
  const roomRows=(e,start,number)=>{
    const {at,ry}=frame(e),bay=(e.L-start)/number;
    // Ground-floor rooms and the courtyard entry recede behind a pale beam and piers.
    const back=1.15;
    facilityFace(F,at(start,-back),at(e.L,-back),e.n,lowest,yardBase,TL.STNb,number);
    for(let k=0;k<number;k++){
      const a=start+k*bay,c=a+bay;
      facilityFace(F,at(a,-back),at(c,-back),e.n,yardBase,yardBase+storey,
        e===left&&k===0?TL.STO:TL.WTE);
      if(k%2===0)boxT(Tm,at(a+.13,.01),lowest,.30,yardBase+storey-lowest,.39,ry,TR.W);
    }
    const span=e.L-start;
    boxT(Tm,at((start+e.L)/2,-back/2),yardBase+storey-.21,span,.25,back+.13,ry,TR.W);
    for(const u of [start,e.L])boxT(Tm,at(u,-back/2),lowest,.15,yardBase+storey-lowest,back+.03,ry,TR.BE);
    for(let f=1;f<nf;f++){
      const y=yardBase+f*storey;
      for(let k=0;k<number;k++){
        const u=start+k*bay;
        const stairGlass=e===right&&k===2&&f>=nf-3;
        if(stairGlass){
          facilityFace(F,at(u,-.12),at(u+bay,-.12),e.n,y,y+storey,GLASS_START);
          for(let j=0;j<=3;j++)boxT(Tm,at(u+bay*j/3,-.018),y,.057,storey,.11,ry,TR.LG);
          for(const h of [0,.52])boxT(Tm,at(u+bay/2,-.027),y+h*storey,bay,.058,.12,ry,TR.LG);
        }else{
          facilityFace(F,at(u),at(u+bay),e.n,y,y+storey,TL.BTL);
        }
        // Selected pairs of room lights share a timber infill at sill height.
        if(k+1<number&&((e===left&&k===leftPanelByFloor[f-1])||
           (e===right&&k%5===0&&(f%3===1||f===nf-1)))){
          boxT(Tm,at(u+bay,.022),y+storey*1.02/FLM,bay*1.92/BAYM,storey*1.86/FLM,.045,ry,TR.DK);
        }
      }
    }
    // The five courtyard downspouts land on piers or turn under the entrance beam.
    const beam=yardBase+storey,stand=.29,radius=.085;
    const outward=new T.Vector3(e.n[0],0,e.n[1]);
    function tube(path,r,material){
      const points=path.map(([u,y,d])=>{const q=at(u,d);return new T.Vector3(q[0],y,q[1]);});
      const uv=trimUV(material,.5,.5);
      let previous;
      points.forEach((p,i)=>{
        const tangent=new T.Vector3();
        if(i)tangent.add(p.clone().sub(points[i-1]).normalize());
        if(i+1<points.length)tangent.add(points[i+1].clone().sub(p).normalize());
        tangent.normalize();
        const across=new T.Vector3().crossVectors(outward,tangent).normalize();
        const face=new T.Vector3().crossVectors(tangent,across);
        const ring=Array.from({length:8},(_,j)=>{
          const angle=j*Math.PI/4;
          const n=across.clone().multiplyScalar(Math.cos(angle)).addScaledVector(face,Math.sin(angle));
          return [p.x+n.x*r,p.y+n.y*r,p.z+n.z*r,n.x,n.y,n.z,...uv,1];
        });
        if(previous)for(let j=0;j<8;j++){
          const next=(j+1)%8;
          quad(Tm,previous[j],previous[next],ring[next],ring[j]);
        }
        previous=ring;
      });
    }
    function stack(u,footU,footD,hopper=false){
      const ground=Math.min(yardBase,gh(...at(footU,footD)))-.10;
      const pipe=[[u,roof+.10,0],[u,roof-.18,stand],[u,beam+.53,stand]];
      if(footU!==u)pipe.push([footU,beam-.04,stand]);
      if(footD!==stand)pipe.push([footU,beam-.25,stand],[footU,beam-.60,footD]);
      pipe.push([footU,ground,footD]);
      tube(pipe,radius,TR.BK);
      if(hopper)boxT(Tm,at(u,.16),roof-.25,.30,.31,.35,ry,TR.BK);
      for(let f=1;f<nf;f+=2){
        const y=yardBase+(f+.48)*storey;
        tube([[u,y+.04,stand],[u,y-.04,stand]],radius+.017,TR.DG);
        boxT(Tm,at(u,stand/2),y-.035,.064,.07,stand,ry,TR.DG);
      }
    }
    if(e===left){
      stack(4*bay,4*bay,stand);
      stack(2*bay-.78,2*bay+.10,stand);
      stack(.36,.13,stand,true);
    }else{
      stack(start+.18,start+.18,stand,true);
      const stairEdge=start+2*bay,trunk=stairEdge-.10*bay,sill=yardBase+(nf-3)*storey;
      stack(trunk,trunk,-back+.12);
      boxT(Tm,at(stairEdge+bay/2,.035),sill-.09,bay+.19,.12,.49,ry,TR.LG);
      tube([[stairEdge+.16*bay,sill-.07,.23],[stairEdge+.16*bay,sill-.22,.23],[trunk,sill-.59,stand]],.074,TR.BK);
    }
  };
  roomRows(left,0,5);
  roomRows(right,galleryWidth,Math.round((right.L-galleryWidth)/BAYM));

  // Open galleries belong to the first two bays of the long wing, around the
  // corner from the five columns of room windows on the short wing.
  const galleryPoint=yardFrame.at,galleryYaw=yardFrame.ry;
  facilityFace(F,galleryPoint(0,-galleryDepth),galleryPoint(galleryWidth,-galleryDepth),right.n,lowest,yardBase,TL.STNb,2);
  for(let f=0;f<nf;f++){
    const y=yardBase+f*storey;
    facilityFace(F,galleryPoint(0,-galleryDepth),galleryPoint(galleryWidth,-galleryDepth),right.n,y,y+storey,f?TL.GTE:TL.STO,2);
    boxT(Tm,galleryPoint(galleryWidth/2,-galleryDepth/2+.04),y-.30,galleryWidth,.37,galleryDepth+.20,galleryYaw,TR.W,1.45);
    if(f===0)continue;
    for(const h of [.49,.96])boxT(Tm,galleryPoint(galleryWidth/2,-.05),y+h,galleryWidth,.049,.048,galleryYaw,TR.DG);
    const posts=Math.ceil(galleryWidth/.86);
    for(let j=0;j<=posts;j++)boxT(Tm,galleryPoint(galleryWidth*j/posts,-.05),y+.06,.033,.90,.04,galleryYaw,TR.DG,1,j>0&&j<posts);
  }
  // The side reveals and the roof soffit enclose the recess right down to grade.
  for(const u of [0,galleryWidth])
    boxT(Tm,galleryPoint(u,-galleryDepth/2),lowest,.15,roof-lowest,galleryDepth+.04,galleryYaw,TR.BE);
  boxT(Tm,galleryPoint(galleryWidth/2,-galleryDepth/2),roof-.35,galleryWidth,.38,galleryDepth+.12,galleryYaw,TR.BE);

  facilityFace(F,at(0),at(width),north.n,lowest,base,TL.STNb,9);
  for(let f=0;f<nf;f++){
    const y=base+f*fh,inset=f>=nf-2;
    split([0,terraceEnd],y,inset?-2.40:0,inset?TL.GCL:TL.BTL,3);
    split([terraceEnd,stackStart],y,0,TL.BTL,4);
    split([stackStart,stackEnd],y,-1.55,TL.STO,2);
    split([stackEnd,width],y,0,TL.BTL_BLANK,1);
    northSlab(stackStart,stackEnd,-1.65,.15,y-.15,.19,TR.W);
    if(f)railing(north,stackStart,stackEnd,.12,y);
    for(const u of [stackStart,stackEnd])northSlab(u-.09,u+.09,-1.6,.03,y,.99*fh,TR.BE);
    if(inset)for(const u of [0,terraceEnd])northSlab(Math.max(0,u-.09),u+.09,-2.45,.08,y,fh,TR.BE);
  }
  northSlab(0,terraceEnd,-2.50,.16,roof-2*fh-.13,.24,TR.W);
  railing(north,.2,terraceEnd-.2,.12,roof-2*fh+.08);
  flat(Tm,P,roof+.10,TR.RF);
  ring(Tm,P,.08,roof,roof+.34,TR.CR,roof+.11);
  // Capped stair head above the open stack, and the screen above the two-storey loggia.
  const stackCap=roof+1.75,westCap=roof+1.28;
  for(const [u0,u1] of [[stackStart-.36,stackStart+.18],[stackEnd-.12,width]]){
    const boxWidth=u1-u0;
    boxF(F,Tm,at((u0+u1)/2,-1.76),roof,boxWidth,stackCap-roof,3.65,nfacing.ry,TL.BTL_BLANK,TR.CR,fh);
  }
  northSlab(stackStart-.35,width,-3.65,.11,stackCap-.26,.28,TR.BE);
  northSlab(0,.36,-3.18,.14,roof,.97,TR.BE);
  northSlab(terraceEnd-.32,terraceEnd,-3.18,.14,roof,.97,TR.BE);
  northSlab(.0,terraceEnd,-3.21,.14,westCap-.37,.38,TR.BE);
  northSlab(.15,terraceEnd-.10,-2.75,.16,roof-.35,.45,TR.BE);
  for(const u of [.35,terraceEnd/2,terraceEnd-.35])northSlab(u-.065,u+.065,-1.25,-1.11,westCap+.05,.94,TR.DG);
  northSlab(.2,terraceEnd-.2,-1.28,-1.09,westCap+.48,.47,TR.DG);
  const endFrame=frame(west);
  letterFace(F,"906-N",endFrame.at(west.L*.26,.05),west.n,roof-2.0,1.95,.85);

  // The communal stair climbs from the footway onto the forecourt beside the
  // parking portal. Heights follow the rendered terrain at both landings.
  const foot=[608.0,-94.5],head=[616.8,-72.8],dx=head[0]-foot[0],dz=head[1]-foot[1],length=Math.hypot(dx,dz);
  const ux=dx/length,uz=dz/length,rotation=Math.atan2(uz,ux);
  const stair=(s,w)=>[foot[0]+ux*s-uz*w,foot[1]+uz*s+ux*w];
  const steps=Math.ceil(length/.68),run=length/steps,treads=[];
  for(let i=0;i<steps;i++){
    const s=(i+.5)*run;
    const grade=[-2,0,2].map(w=>gh(...stair(s,w)));
    const y=Math.max(...grade)+.12,low=Math.min(...grade)-.16;
    treads.push(y);
    boxT(Tm,stair(s,0),low,run+.014,y-low,4.16,rotation,TR.BE);
    if(i%4===0||i===steps-1)for(const w of [-2.04,2.04])boxT(Tm,stair(s,w),y,.047,.94,.047,rotation,TR.LG);
  }
  for(const w of [-2.04,2.04])for(const h of [.47,.92]){
    const vertex=(s,side,y)=>{const q=stair(s,w+side);return [q[0],y,q[1],0,1,0,...trimUV(TR.LG,.5,.5),1];};
    for(let i=1;i<steps;i++){
      const a=(i-.5)*run,c=a+run,ya=treads[i-1]+h,yc=treads[i]+h;
      quad(Tm,vertex(a,-.045,ya),vertex(a,.045,ya),vertex(c,.045,yc),vertex(c,-.045,yc));
    }
  }
  API.stair906=(x,z)=>{
    const rx=x-foot[0],rz=z-foot[1],s=rx*ux+rz*uz;
    if(s<0||s>=length||Math.abs(rz*ux-rx*uz)>2.08)return null;
    return treads[Math.floor(s/run)];
  };
  const center=[608.3,-66.6],inX=.83,inZ=.558,angle=Math.atan2(inZ,inX),size=7.4,depth=6.8;
  const portal=(s,w)=>[center[0]+inX*s-inZ*w,center[1]+inZ*s+inX*w],mouth=gh(...center),ceiling=mouth+3.43;
  for(const w of [-size/2,size/2]){
    const q=portal(depth*.5,w),low=Math.min(mouth,gh(...q))-.30;
    boxT(Tm,q,low,depth,.02+ceiling-low,.42,angle,TR.LG);
  }
  boxT(Tm,portal(depth*.5,0),ceiling,depth+.20,.54,size+.49,angle,TR.LG);
  boxT(Tm,portal(.02,0),ceiling-.21,.18,.25,size-.26,angle,TR.DG);
  boxT(Tm,portal(depth-.12,0),mouth-.20,.25,ceiling-mouth+.22,size,angle,TR.BK,.56);
  const groundVertex=(s,w,y,material,shade)=>{
    const q=portal(s,w);
    return [q[0],y??(gh(...q)+.10),q[1],0,1,0,...trimUV(material,.5,.5),shade];
  };
  // A retaining bank covers the sidewalls and meets the grass beyond them.
  for(const side of [-1,1]){
    const outer=size/2+3.6,inner=size/2+.21;
    quad(Tm,groundVertex(-.06,side*inner,ceiling+.55,TR.GR,.89),groundVertex(depth,side*inner,ceiling+.55,TR.GR,.9),
      groundVertex(depth+1.1,side*outer,null,TR.GR,.93),groundVertex(.6,side*outer,null,TR.GR,.92));
  }
  // The roof belongs to the planted forecourt above the mouth.
  flat(Tm,[portal(.24,-size/2),portal(depth,-size/2),portal(depth,size/2),portal(.24,size/2)],ceiling+.56,TR.GR);
  for(let i=0;i<8;i++){
    const a=-15+15*i/8,c=a+15/8,w0=size/2+.085*(-a),w1=size/2+.085*(-c);
    quad(Tm,groundVertex(a,-w0,null,TR.DG,.86),groundVertex(c,-w1,null,TR.DG,.86),
      groundVertex(c,w1,null,TR.DG,.86),groundVertex(a,w0,null,TR.DG,.86));
  }
  return {top:westCap+.98,count};
}

// 150동 운동장 쪽 좁은 단부. 서울대 지도 정면과 입학본부 문패 근접 사진.
function admissionsHall(F,Tm,P,unused,S){
  const edge=edgeFacing(P,[0,1]),u=[(edge.c[0]-edge.a[0])/edge.L,(edge.c[1]-edge.a[1])/edge.L];
  const at=(t,d)=>[edge.a[0]+u[0]*t*edge.L+edge.n[0]*d,edge.a[1]+u[1]*t*edge.L+edge.n[1]*d];
  const base=gh(...at(.5,.2))+.05,fh=S.fh,roof=base+fh*S.fl,ry=Math.atan2(u[1],u[0]);
  const bay=(l,r,back,lo,hi,tile,count=1)=>{
    const rows=Math.max(1,Math.round((hi-lo)/fh));
    const columns=Math.max(count,Math.round(edge.L*(r-l)/BAYM));
    for(let f=0;f<rows;f++)facilityFace(F,at(l,back),at(r,back),edge.n,lo+(hi-lo)*f/rows,lo+(hi-lo)*(f+1)/rows,tile,columns);
  };
  let count=walls(F,P,base,-2,5,fh,(e,k,nb,f)=>e.i===edge.i?-1:f<0?TL.REDb:TL.RED);
  // Two brick blocks surround the glass stair. Each contains a stack of deep open loggias.
  for(const [l,r] of [[0,.275],[.725,1]])bay(l,r,0,base,roof,TL.REDb,2);
  for(const [l,r] of [[.275,.365],[.635,.725]]){
    bay(l,r,0,base,roof,TL.REDb);
    for(const t of [l,r])boxT(Tm,at(t,-.91),base,.12,roof-base,1.85,ry,TR.RB,.78);
  }
  for(let floor=0;floor<S.fl;floor++){
    const bottom=base+floor*fh,hi=bottom+fh;
    bay(.43,.57,-.80,bottom,hi,floor===0?TL.STO:TL.GTE);
    if(floor>0){
      for(const t of [.465,.50,.535])boxT(Tm,at(t,-.67),bottom,.045,fh,.073,ry,TR.DG);
      for(const t of [.32,.67])boxT(Tm,at(.5,-.67),bottom+fh*t,edge.L*.14,.05,.07,ry,TR.DG);
    }
    for(const [l,r] of [[.365,.43],[.57,.635]]){
      bay(l,r,-1.80,bottom,hi,TL.STO);
      boxT(Tm,at((l+r)/2,-.86),bottom-.06,(r-l)*edge.L,.15,1.84,ry,TR.BE);
      if(floor>0){
        boxT(Tm,at((l+r)/2,-.18),bottom+.94,(r-l)*edge.L,.055,.06,ry,TR.LG);
        for(const t of [.12,.5,.88])boxT(Tm,at(l+(r-l)*t,-.18),bottom,.035,.96,.035,ry,TR.LG);
      }
    }
  }
  bay(.313,.687,0,base+2.85,base+3.72,TL.REDb,2);
  facadeLettering(F,"150",at(.5,.05),edge.n,base+2.90);
  letterFace(F,"150-N",at(.835,.012),edge.n,roof-.98,1.35,.66);
  // Perforated brick vents form square fields on the two solid front wings.
  for(const t of [.165,.835])for(let f=1;f<5;f++){
    const y=base+f*fh+1.21,side=1.32;
    boxT(Tm,at(t,.011),y,side,side,.029,ry,TR.BR,.59);
    for(let row=0;row<8;row++)for(let col=0;col<6;col++){
      const x=(col-2.5+(row%2-.5)*.32)*.197;
      boxT(Tm,at(t+x/edge.L,.046),y+.051+row*.155,.131,.080,.071,ry,TR.RB,.95);
    }
  }
  for(const t of [.405,.595]){
    boxT(Tm,at(t,-.97),base,.08,2.81,.08,ry,TR.LG);
    boxT(Tm,at(t,-.91),base+1.05,.05,.39,.04,ry,TR.LG);
  }
  flat(Tm,P,roof,TR.RF);ring(Tm,P,.10,roof-.1,roof+.18,TR.BE);
  for(const t of [.205,.795]){
    const width=edge.L*.27,center=at(t,-3.65);
    boxF(F,Tm,center,roof,width,2.35,5.0,ry,TL.GCL,TR.LG,2.35);
    // Shallow pitched steel caps project over both glazed stair heads.
    const top=[[t-width/edge.L*.56,roof+2.55],[t,roof+3.12],[t+width/edge.L*.56,roof+2.55]];
    for(let i=0;i<2;i++){
      const v=(j,d)=>{const [x,z]=at(top[j][0],d);return[x,top[j][1],z,0,1,0,...trimUV(TR.DG,j-i,d===-.78?0:1),1];};
      quad(Tm,v(i,-.78),v(i+1,-.78),v(i+1,-6.46),v(i,-6.46));
    }
  }
  return {top:roof+3.12,count:count+32};
}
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
function mediaLectureHall(F,Tm,P,base,S){
  const main=[[28.1,-136.3],[43.3,-132.4],[61.7,-199.5],[45.6,-203.6]];
  const fan=[[48,-150.3],[57.5,-135.1],[65.8,-140.2],[73.3,-149.4],[76.9,-160.4],[76.4,-172],[75.1,-176.2],[53.9,-169.6]];
  const fh=S.fh,hi=base+S.fl*fh;
  let count=0;
  for(let i=0;i<main.length;i++){
    const a=main[i],c=main[(i+1)%main.length],n=outN(a,c,main),side=streetFacade(F,Tm,a,c,n);
    const w=side.w,long=w>25,bays=long?Math.round(w/5.4):3;
    for(let f=0;f<S.fl;f++){
      const y=base+f*fh,depth=f?.72:.38;
      side.panel(0,w,y,fh,-depth,TL.GCL,bays*2);
      side.slab(0,w,-depth,.08,y-.12,.20,TR.W);
      for(let j=0;j<=bays;j++){
        const u=w*j/bays,half=f?.15:.23;
        side.slab(Math.max(0,u-half),Math.min(w,u+half),-depth,.09,y,fh,TR.W);
      }
      if(!long)side.slab(0,w,-depth,.18,y+fh-.31,.31,TR.LG);
      count+=bays;
    }
  }
  flat(Tm,main,hi,TR.RG);ring(Tm,main,.10,hi-.12,hi+.42,TR.LG,hi+.12);
  const lower=inset(fan,1.58)||fan,under=base+1.75*fh,fanTop=base+4.38*fh;
  count+=walls(F,lower,base,0,1,under-base,()=>TL.GTE);
  count+=walls(F,fan,under,0,1,fanTop-under,()=>TL.MTLb);
  flat(Tm,fan,under-.04,TR.LG,.77,[],true);flat(Tm,fan,fanTop,TR.RF);
  ring(Tm,fan,.10,fanTop-.18,fanTop+.19,TR.LG,fanTop+.04);
  for(const i of [1,3,5]){
    const a=fan[i],c=fan[i+1],n=outN(a,c,fan),q=[(a[0]+c[0])*.5-n[0]*.43,(a[1]+c[1])*.5-n[1]*.43];
    const ground=gh(...q)-.13;if(under>ground)cylinder(F,Tm,q,.42,ground,under,TL.STNb,TR.LG);
  }
  return {top:hi+.42,count};
}
// 85동. H자 외곽 안의 두 날개와 중앙 연결부를 분리한다. 공식 지도 중정사진과
// 2026년 남쪽 계단 촬영에서 보이는 높이 차. 개별 날개 층수는 외관 비례 추정.
function vetHall(F,Tm,P,base,S){
  const west=[[175.7,-621],[191.1,-581.3],[200,-584.7],[209.2,-560.9],[229.6,-568.8],[223,-585.9],[221,-601.4],[208.5,-633.6]];
  const east=[[245.6,-594.6],[252.3,-577.2],[255.7,-580],[259.1,-572.9],[265.8,-576.1],[263.8,-580.3],[271.2,-583.8],[246.3,-635.7],[238.8,-632.2],[231.2,-634],[227.7,-628],[241.4,-609.2]];
  const bridge=[west[5],east[0],east[east.length-1],west[6]];
  let count=0,top=base;
  for(const [wing,floors] of [[west,7],[east,S.fl]]){
    const hi=base+floors*S.fh;
    count+=walls(F,wing,base,0,floors,S.fh,(e,k,nb,f)=>{
      if(e.L<8)return TL.STNb;
      if(e.L<18&&k===Math.floor(nb/2))return TL.GTE;
      return f===0?TL.STO:TL.STN;
    });
    flat(Tm,wing,hi+.10,TR.LG);ring(Tm,wing,.12,hi,hi+.47,TR.W,hi+.18);
    top=Math.max(top,hi+.47);
  }
  const deck=base+4*S.fh,roof=base+6*S.fh;
  count+=walls(F,bridge,base,4,6,S.fh,()=>TL.GTE,{bay:2.9});
  flat(Tm,bridge,deck-.06,TR.LG,.8,[],true);flat(Tm,bridge,roof+.08,TR.RF);
  ring(Tm,bridge,.09,deck-.25,deck+.03,TR.LG);ring(Tm,bridge,.08,roof-.07,roof+.21,TR.LG);
  return {top,count};
}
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

function daelimHall(F,Tm,P,base,S){
  const front=edgeFacing(P,[0,1]),north=edgeFacing(P,[0,-1]),fh=S.fh;
  const top=base+S.fl*fh,brick=TL.DAELIM,glass=GLASS_START+2;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P);
    const {w,at,panel,slab,rail}=streetFacade(F,Tm,a,c,n);
    const cells=i===front.i?9:i===north.i?8:1,bay=w/cells;
    count+=cells*S.fl;
    if(cells===1){
      // Both end walls carry the high number. The east one has a narrow vertical stair slot.
      for(let f=0;f<S.fl;f++){
        const y=base+f*fh,slot=i===((front.i+1)%P.length);
        if(slot){
          panel(0,.49*w,y,fh,0,brick,3);panel(.59*w,w,y,fh,0,brick,2);
          panel(.49*w,.59*w,y,fh,-.13,TL.STO);
        }else panel(0,w,y,fh,0,brick,Math.round(w/3.6));
        slab(0,w,-.025,.035,y, .13,TR.LG);
      }
      letterFace(F,"137-2",at(w*(i===((front.i+1)%P.length)?.16:.84),.02),n,top-2.15,4.18,1.24);
      continue;
    }
    for(let f=0;f<S.fl;f++)for(let j=0;j<cells;j++){
      const l=j*bay,r=l+bay,y=base+f*fh,south=i===front.i;
      // The main opening is three storeys high with a continuous glass wall at the back.
      if(south&&j>=6&&j<=7&&f>=1&&f<=3){
        const lo=base+fh,depth=3.9;
        panel(l,r,y,fh-.59,-depth,TL.GCL,2);
        panel(l,r,y+fh-.59,.59,-depth,TL.STNb,2);
        if(j===6&&f===1){
          slab(l,l+.10,-depth,0,lo,3*fh,TR.BR);
          slab(l+2*bay-.10,l+2*bay,-depth,0,lo,3*fh,TR.BR);
          slab(l,l+2*bay,-depth,.025,lo-.15,.17,TR.LG);
          slab(l,l+2*bay,-depth,.025,lo+3*fh-.22,.22,TR.LG);
          rail(l+.14,l+2*bay-.14,lo,.015);
          // Low eastward flight is visible inside the two-bay opening.
          for(let step=0;step<9;step++){
            const u=l+bay+step*.32;
            slab(u,u+.32,-depth,-1.0,lo, .16*(step+1),TR.LG);
          }
        }
        continue;
      }
      const terrace=south&&((f>=3&&j===1)||(f===1&&j===2)||(f===2&&j===3)||(f===4&&j===4))||
        !south&&f>=1&&((j===2&&f>1)||(j===5&&f<4));
      if(terrace){
        const d=1.75;
        panel(l,r,y,fh,-d,TL.STO);
        slab(l,l+.10,-d,0,y,fh,TR.BE);slab(r-.10,r,-d,0,y,fh,TR.BE);
        const notch=south&&j===1&&f>=3;
        if(!notch||f===3){
          slab(l,r,-d,.02,y-.12,.14,TR.LG);
          rail(l+.09,r-.09,y,0);
        }
        if(!notch)slab(l,r,-d,.02,y+fh-.20,.20,TR.LG);
        continue;
      }
      if(f===0){
        panel(l,r,y,fh,-.78,TL.STO,2);
        slab(l,l+.27,-.8,0,y,fh,TR.LG);
        slab(l,r,-.8,.05,y+fh-.39,.39,TR.LG);
      }else if(south&&f===4&&j>=6&&j<=7){
        panel(l,r,y,fh,0,brick,2);
      }else{
        const left=l+bay*.095,right=r-bay*.095,sill=.62,head=fh-.34;
        panel(l,left,y,fh,0,brick);panel(right,r,y,fh,0,brick);
        panel(left,right,y,sill,0,brick,2);
        panel(left,right,y+head,fh-head,0,brick,2);
        panel(left,right,y+sill,head-sill,-.18,glass);
        for(const u of [left,(left+right)*.5,right])slab(u-.045,u+.045,-.20,.01,y+sill,head-sill,TR.DG);
        for(const h of [sill,head-.51,head])slab(left,right,-.20,.015,y+h-.03,.06,TR.LG);
      }
      if(f>0)slab(l,r,-.05,.05,y-.08,.16,TR.LG);
    }
  }
  const roof=P.slice(),cut=streetFacade(F,Tm,front.a,front.c,front.n),bay=front.L/9;
  roof.splice(front.i+1,0,cut.at(bay),cut.at(bay,-1.75),cut.at(2*bay,-1.75),cut.at(2*bay));
  flat(Tm,roof,top,TR.LG);
  ring(Tm,roof,.07,top-.16,top+.19,TR.LG);
  for(let i=0;i<roof.length;i++){
    const a=roof[i],c=roof[(i+1)%roof.length],side=streetFacade(F,Tm,a,c,outN(a,c,roof));
    side.rail(0,side.w,top-.05,-.12);
  }
  const {rect,w,d}=facilityFrame(P,[.99792,-.06443],[.06443,.99792]);
  const head=rect(w*.25,d*.20,w*.65,d*.41);
  walls(F,head,top,0,1,.65,()=>TL.STNb);flat(Tm,head,top+.65,TR.RF);
  return {top:top+.85,count};
}

function staffApartments(F,Tm,P,minGround,S){
  const {at,w,d}=facilityFrame(P,[.93525,-.35399],[.35399,.93525]);
  // Three joined blocks follow the parking court. Their ends and roofs step down
  // from the ten-storey middle block; the parked-car elevation faces northwest.
  const cuts=[0,.27*w,.72*w,w],fronts=[.9,3.15,.45],floors=[8,S.fl,9],fh=S.fh;
  // Rooms open onto the north parking court. Uphill soil at the rear should
  // never determine the level of these doors.
  const columns=Math.ceil(w),columnsWidth=w/columns;
  let threshold=minGround;
  for(let i=0;i<=columns;i++)for(const v of [-1,0,1,2,3.15])
    threshold=Math.max(threshold,gh(...at(i*columnsWidth,v)));
  const base=threshold+.08;
  // The paired white sashes in 127 share the same brick surround.
  const roomTile=window.CampusFacades60?.wallTile("127",TL.RED,TL)??TL.RED;
  const highest=base+S.fl*fh;
  let count=0;
  for(let k=0;k<3;k++){
    const l=cuts[k],r=cuts[k+1],front=fronts[k],nf=floors[k],top=base+nf*fh;
    const pts=[at(l,front),at(r,front),at(r,d),at(l,d)];
    for(let i=0;i<4;i++){
      const a=pts[i],c=pts[(i+1)%4],n=outN(a,c,pts);
      const {w:span,at:point,panel,slab,rail}=streetFacade(F,Tm,a,c,n);
      const frontFace=i===0,rear=i===2,neighbor=i===1?k+1:i===3?k-1:-1;
      if(i===0||i===2||neighbor<0||neighbor>=3)
        panel(0,span,minGround-.4,base-minGround+.4,0,TL.STNb,Math.max(1,Math.round(span/3.6)));
      for(let f=0;f<nf;f++){
        const y=base+f*fh;
        if(!frontFace&&!rear){
          // At a joint, only the exposed return is visible at this floor.
          if(neighbor>=0&&neighbor<3&&f<floors[neighbor]){
            if(fronts[neighbor]>front)
              facilityFace(F,at(i===1?r:l,front),at(i===1?r:l,fronts[neighbor]),n,y,y+fh,TL.DRKb);
            continue;
          }
          const bays=Math.max(1,Math.round(span/3.5));
          panel(0,span,y,fh,0,TL.DRKb,bays);count+=bays;
        }else if(rear){
          const bays=Math.max(2,Math.round(span/3.45));
          panel(0,span,y,fh,0,roomTile,bays);count+=bays;
        }else{
          const bays=k===1?6:4,bay=span/bays;count+=bays;
          for(let j=0;j<bays;j++){
            const a=j*bay,b=a+bay,balcony=(j===1||k===1&&j===4)&&f>=nf-5;
            if(!balcony){
              const stair=k===1&&j===2;
              if(stair){
                const left=a+bay*.25,right=b-bay*.25;
                panel(a,left,y,fh,0,TL.DRKb);panel(right,b,y,fh,0,TL.DRKb);
                panel(left,right,y,fh,0,TL.BEIb);
                panel(left+bay*.095,right-bay*.095,y+fh*.37,fh*.25,.018,GLASS_START+2);
              }else if(f===0&&(j===1||k===1&&j===4)){
                panel(a,b,y,fh,-.95,TL.STO);
                slab(a,a+.16,-1,.03,y,fh,TR.BE);slab(b-.16,b,-1,.03,y,fh,TR.BE);
                slab(a,b,-1,.12,y+fh-.28,.28,TR.BE);
              }else panel(a,b,y,fh,0,roomTile);
              continue;
            }
            const depth=1.08;
            panel(a,b,y,fh,depth-.15,TL.FAMILY);
            for(const u of [a,b]){
              const sideN=u===a?[ -n[1],n[0] ]:[ n[1],-n[0] ];
              facilityFace(F,point(u,0),point(u,depth),sideN,y,y+fh,GLASS_START+1);
              slab(u-.055,u+.055,0,depth,y,fh,TR.W);
            }
            slab(a-.09,b+.09,-.03,depth+.11,y-.09,.16,TR.W);
            rail(a+.07,b-.07,y,depth+.08);
            if(f===nf-1)slab(a-.15,b+.15,-.04,depth+.21,top-.12,.20,TR.BE);
          }
        }
        slab(0,span,-.045,.055,y-.025,.095,TR.LG);
      }
    }
    hipRoof(Tm,pts,top,.28,Math.min(4.1,(r-l)*.30),.88,TR.BR);
  }
  // A raised threshold meets a short paved approach to the parking lane. Sample
  // the lane end first, then use the very same triangles for drawing and walking.
  const road=window.Roads,oldSurface=road?.surfaceH,oldLift=road?.lift;
  if(!oldSurface||!oldLift)return {top:highest+.88,count};
  const origin=at(0,0),north=-12,rows=Array.from({length:12},(_,i)=>north+i).concat(3.15);
  const heights=[];
  for(let i=0;i<=columns;i++){
    const u=i*columnsWidth,lane=at(u,north),edge=Math.max(gh(...lane),oldSurface(...lane))+.035;
    heights.push(rows.map(v=>{
      if(v>=-1)return base+.015;
      const q=at(u,v),t=(v-north)/(-1-north);
      return Math.max(edge*(1-t)+(base+.015)*t,gh(...q)+.035);
    }));
  }
  for(let i=0;i<columns;i++)for(let j=0;j<rows.length-1;j++){
    const vertex=(col,row)=>{
      const q=at(col*columnsWidth,rows[row]);
      return [q[0],heights[col][row],q[1],0,1,0,...trimUV(j===rows.length-2?TR.LG:TR.DG,.5,.5),.94];
    };
    // Split explicitly at the same diagonal as the interpolation below.
    tri(Tm,vertex(i,j),vertex(i+1,j),vertex(i,j+1));
    tri(Tm,vertex(i+1,j),vertex(i+1,j+1),vertex(i,j+1));
  }
  function approach(x,z){
    const dx=x-origin[0],dz=z-origin[1],u=dx*.93525-dz*.35399,v=dx*.35399+dz*.93525;
    if(u<0||u>w||v<north||v>rows[rows.length-1])return null;
    const i=Math.min(columns-1,Math.floor(u/columnsWidth)),a=u/columnsWidth-i;
    const j=Math.min(rows.length-2,Math.floor(v-north)),b=(v-rows[j])/(rows[j+1]-rows[j]);
    const h=heights[i],k=heights[i+1];
    return a+b<=1?h[j]+a*(k[j]-h[j])+b*(h[j+1]-h[j]):
      k[j+1]+(1-a)*(h[j+1]-k[j+1])+(1-b)*(k[j]-k[j+1]);
  }
  // Parked cars in the northern court face the apartments. Keep the entrances
  // and central access lane clear; paint sits on the ramp, not at a single Y.
  const paint=(u,v)=>{
    const q=at(u,v);
    return [q[0],approach(...q)+.006,q[1],0,1,0,...trimUV(TR.W,.5,.5),1];
  };
  for(const group of [[.03,3],[.66,5]])for(let j=0;j<group[1];j++){
    const u=w*group[0]+j*2.47;
    for(let v=-7;v< -2;v++)
      quad(Tm,paint(u,v),paint(u+.078,v),paint(u+.078,v+1),paint(u,v+1));
  }
  // Finish the ends of the embankment all the way down to the existing ground.
  for(const i of [0,columns])for(let j=0;j<rows.length-1;j++){
    const normal=i===0?[-.93525,0,.35399]:[.93525,0,-.35399];
    const v=(row,top)=>{
      const q=at(i*columnsWidth,rows[row]);
      return [q[0],top?heights[i][row]:gh(...q)-.05,q[1],...normal,...trimUV(TR.LG,.5,.5),.86];
    };
    quad(Tm,v(j,false),v(j+1,false),v(j+1,true),v(j,true));
  }
  road.surfaceH=(x,z)=>approach(x,z)??oldSurface(x,z);
  road.lift=(x,z)=>{const h=approach(x,z);return h==null?oldLift(x,z):h-G.hAt(x,z);};
  return {top:highest+.88,count};
}

// 944. The campus aerial separates a long southwest solar roof from the
// northeast plant roof. SNU's completion photo shows glazing above a shared deck.
function samsungLab(F,Tm,P,base,S){
  const {at,rect,w,d,ry}=facilityFrame(P,[.736474,-.676465],[.676465,.736474]);
  const fh=S.fh,deck=base+4*fh,top=base+S.fl*fh;
  let count=walls(F,P,base,0,4,fh,()=>TL.SAMSUNG_GLASS,{bay:5.5});
  flat(Tm,P,deck+.04,TR.RF);
  ring(Tm,P,.12,deck-.12,deck+.30,TR.LG);
  const southwest=rect(.012*w,.374*d,.427*w,.971*d);
  const northeast=rect(.750*w,.030*d,.987*w,.802*d);
  for(const wing of [southwest,northeast]){
    count+=walls(F,wing,base,4,S.fl,fh,()=>TL.SAMSUNG_GLASS,{bay:5.5});
    flat(Tm,wing,top+.05,TR.RF);
    ring(Tm,wing,.13,top-.10,top+.42,TR.LG);
    for(let i=0;i<wing.length;i++){
      const a=wing[i],b=wing[(i+1)%wing.length],n=outN(a,b,wing);
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]),bays=Math.round(length/2.8);
      for(let k=1;k<bays;k++){
        const t=k/bays,c=[a[0]+(b[0]-a[0])*t+n[0]*.10,a[1]+(b[1]-a[1])*t+n[1]*.10];
        boxT(Tm,c,deck,.15,top-deck,.32,Math.atan2(b[1]-a[1],b[0]-a[0]),k%3===0?TR.BE:TR.LG,.93,true);
      }
    }
  }
  // The orange surrounds turn the corner at upper window level. They frame
  // the glass with four narrow profiles rather than covering it with a panel.
  function frame(a,b,y,h,n){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),angle=Math.atan2(dz,dx);
    const pt=t=>[a[0]+dx*t+n[0]*.28,a[1]+dz*t+n[1]*.28];
    function bar(t,lo,width,height){
      const start=Tm.c.length;
      boxT(Tm,pt(t),lo,width,height,.54,angle,TR.W,1);
      for(let j=start;j<Tm.c.length;j+=3){Tm.c[j+1]*=.34;Tm.c[j+2]*=.095;}
    }
    bar(.5,y,len,.42);bar(.5,y+h-.42,len,.42);
    for(const t of [0,1])bar(t,y,.44,h);
  }
  const v=[.676465,.736474],u=[.736474,-.676465];
  frame(at(.012*w,.374*d),at(.24*w,.374*d),top-2.1*fh,fh,[-v[0],-v[1]]);
  frame(at(.012*w,.374*d),at(.012*w,.67*d),top-2.1*fh,fh,[-u[0],-u[1]]);
  frame(at(.750*w,.47*d),at(.750*w,.79*d),top-2.65*fh,.85*fh,[-u[0],-u[1]]);
  frame(at(.482*w,.365*d),at(.724*w,.368*d),deck-1.38*fh,1.36*fh,[-v[0],-v[1]]);
  // On the roof plan, two solar canopies share the southwest roof. Mechanical
  // equipment is grouped on the other roof, leaving the middle garden open.
  for(const x of [.096*w,.260*w]){
    const width=.147*w,depth=.49*d,z=.67*d,y=top+1.75;
    for(const a of [-.42,.42])for(const b of [-.42,.42])
      boxT(Tm,at(x+a*width,z+b*depth),top+.06,.16,1.69,.16,ry,TR.DG,.84);
    boxT(Tm,at(x,z),y,width,.14,depth,ry,TR.DG,.82);
    for(let i=0;i<4;i++)for(let j=0;j<5;j++){
      const panel=rect(x+width*(i/4-.5)+.06,z+depth*(j/5-.5)+.06,
        x+width*((i+1)/4-.5)-.06,z+depth*((j+1)/5-.5)-.06);
      quad(F,...panel.map(([px,pz],k)=>[px,y+.16,pz,0,1,0,...tileUV(TL.SOL,k===1||k===2?1:0,k>1?1:0),1,0,0]));
    }
  }
  for(const z of [.19,.35,.51,.67])boxT(Tm,at(.912*w,z*d),top+.06,.067*w,1.55,.115*d,ry,TR.LG,.90);
  const garden=rect(.49*w,.52*d,.63*w,.77*d);
  flat(Tm,garden,deck+.13,TR.RG);
  cylinder(F,Tm,at(.720*w,.682*d),5.1,deck+.05,deck+.64*fh,TL.GTE,TR.RG);
  return {top:top+1.92,count};
}
function scienceCenter(F,Tm,P,y,S){
  // 101동. 지상 6층, 저층 공용부 위 두 벽돌 동과 상층 보행교.
  const {at,rect,w,d,ry,v}=facilityFrame(P,[.68394,.72954],[.72954,-.68394]);
  const fh=S.fh,deck=y+2*fh,top=y+6*fh;
  const lobby=P.map(p=>{
    const isInnerCorner=p[1]>-129&&p[0]>-74;
    return isInnerCorner?[p[0]+v[0]*2.25,p[1]+v[1]*2.25]:p;
  });
  let count=walls(F,lobby,y,0,2,fh,(e,k,nb,f)=>f===0?TL.STO:TL.GCL);
  ring(Tm,P,.34,deck-.6,deck+.14,TR.RB,deck-.2);flat(Tm,P,deck+.04,TR.LG);
  const main=rect(.8,1.2,.584*w,d-1.15),end=rect(.791*w,.307*d,w-.35,d-.5);
  for(const wing of [main,end]){
    count+=walls(F,wing,y,2,6,fh,()=>TL.ASIA,{bay:2.85});
    for(let f=3;f<=6;f++)ring(Tm,wing,.10,y+f*fh-.08,y+f*fh+.06,TR.LG);
    flat(Tm,wing,top+.04,TR.RF);ring(Tm,wing,.10,top,top+.42,TR.RB,top+.1);
  }
  const link=rect(.582*w,d*.74,.793*w,d-.80);
  count+=walls(F,link,y,2,5,fh,()=>TL.GCL);
  flat(Tm,link,y+5*fh+.04,TR.LG);
  const len=(.791-.584)*w, cx=(.791+.584)*w/2, bridgeZ=d*.42, walk=y+5.25*fh;
  boxT(Tm,at(cx,bridgeZ),walk,len+.3,.29,2.15,ry,TR.DG);
  for(const dz of [-1,1]){
    for(const height of [.36,.98])boxT(Tm,at(cx,bridgeZ+dz),walk+height,len,.055,.055,ry,TR.DG);
    for(let i=0;i<=6;i++)boxT(Tm,at(cx+len*(i/6-.5),bridgeZ+dz),walk+.28,.045,.72,.045,ry,TR.LG);
  }
  // 옥상에서 내려다본 큰 동의 도로 쪽 상부 발코니, 작은 동 모서리의 동 번호판.
  const fa=at(2.1,1.12),fb=at(.57*w,1.12);
  facilityFace(F,fa,fb,[-v[0],-v[1]],top-1.64,top-.22,TL.GCL,7);
  boxT(Tm,at(.292*w,1.08),top-.24,.55*w,.22,1.0,ry,TR.DG);
  const ea=at(w-2.65,.307*d-.05),eb=at(w-.42,.307*d-.05);
  facilityFace(F,ea,eb,[-v[0],-v[1]],top-.58,top+.18,TL.ASIA_SIGN);
  cylinder(F,Tm,at(w-1.2,.307*d+.35),.42,y,deck-.37,TL.STL,TR.LG);
  return {top:top+.42,count};
}
function cjCenter(F,Tm,P,y,S){
  // 152동은 서울대 국제협력본부의 안내에 나온 2층 유리 건물. 동쪽 끝은 열린 차양 아래의 진입 공간이다.
  const {at,rect,w,d,ry,u}=facilityFrame(P,[.99986,-.0168],[.0168,.99986]);
  const fh=S.fh,top=y+2*fh, end=w-1.1,lobby=w-7.2;
  const ground=rect(.80,1.05,lobby,d-1.05),upper=rect(.15,.35,w-5.0,d-.35);
  let count=walls(F,ground,y,-1,1,fh,(e,k,nb,f)=>{
    if(f<0)return TL.CJ_STONE;
    return e.n[0]>.85&&k<nb/2?TL.BRNb:TL.GCL;
  });
  count+=walls(F,upper,y,1,2,fh,()=>TL.GCL,{bay:2.85});
  ring(Tm,upper,.16,y+fh-.42,y+fh+.16,TR.DG);
  flat(Tm,upper,top+.1,TR.DG);ring(Tm,upper,.42,top-.12,top+.31,TR.DG);
  for(const z of [.10,d-.10])boxT(Tm,at((lobby+end)/2,z),top-.14,end-lobby+.7,.49,.53,ry,TR.DG);
  boxT(Tm,at(end,d/2),top-.14,.54,.49,d+.35,ry,TR.DG);
  for(let i=1;i<=6;i++)boxT(Tm,at(lobby+(end-lobby)*i/7,d/2),top,.18,.24,d,ry,TR.DG);
  for(const z of [1.0,d-1.0])boxT(Tm,at(end-.16,z),y-.2,.43,top-y+.12,.43,ry,TR.DG);
  // 자연석 문주와 낮은 명패 벽은 한쪽을 비워 로비로 들어가는 통로를 둔다.
  const stone=rect(end-.62,d*.54,end,d-.5);
  count+=walls(F,stone,y,0,1,fh*1.3,()=>TL.CJ_STONE,{bay:2.9});
  flat(Tm,stone,y+fh*1.30,TR.BE);
  const low=rect(end+.1,d*.57,end+.76,d-.55);
  count+=walls(F,low,y,0,1,1.48,()=>TL.CJ_STONE,{bay:2.7});
  flat(Tm,low,y+1.48,TR.BE);
  facilityFace(F,at(end+.78,d*.58),at(end+.78,d-.66),u,y+.19,y+1.34,TL.CJ_SIGN);
  boxF(F,Tm,at(lobby+.45,d*.34),y,1.05,fh-.2,d*.35,ry,TL.STO,TR.DG,fh);
  // In the north service lane, the glass sits above a planted retaining wall.
  // Its stepping stonework follows the lane while the shrubs share one draw.
  const planted=[],normal=[-u[1],u[0]].map(q=>-q);
  for(let j=0;j<15;j++){
    const l=.62+j*(w-5.2)/15,r=.62+(j+1)*(w-5.2)/15,p=at((l+r)/2,-.81);
    const toe=gh(...at((l+r)/2,-1.60))-.25,lid=Math.max(toe+1.55,y+.82);
    facilityFace(F,at(l,-1.57),at(r,-1.57),normal,toe,lid,TL.STNb,2);
    boxT(Tm,p,lid-.10,r-l+.012,.14,1.55,ry,TR.LG);
    planted.push({x:p[0],z:p[1],y:lid+.68,width:2.77,height:1.59+(j%3)*.20,yaw:j*2.3});
  }
  if(window.WoodlandTrees){const hedge=WoodlandTrees.instances("broad",planted,true);hedge.name="cj-lane-planting";windowBuilding.mesh.add(hedge);}
  surveyPaving(Tm,at,1.2,w-4,-6.8,-1.61,TR.RF);
  return {top:top+.35,count};
}
function lotteCenter(F,Tm,P,y,S){
  // 온고당 준공 자료. 남북 연구동 사이의 채광 아트리움은 동서로 열리고 동측이 주출입구다.
  const {at,rect,w,d,ry,u}=facilityFrame(P,[1,0],[0,1]),fh=S.fh,top=y+S.fl*fh;
  const end=w-4.6,north=d*.292,south=d*.727;
  const wings=[rect(.3,.1,end,north),rect(.3,south,end,d-.3)];
  let count=0;
  for(const wing of wings){
    count+=walls(F,wing,y,-1,S.fl,fh,(e,k,nb,f)=>{
      if(Math.abs(e.n[0])>.7)return e.n[0]>.7&&f===0?TL.GCL:TL.REDb;
      if(f===0)return TL.STO;
      return f<=2?(k%4===0?TL.REDb:TL.GCL):(k%4===0?TL.REDb:TL.GBL);
    });
    for(let f=1;f<=S.fl;f++)ring(Tm,wing,.085,y+f*fh-.09,y+f*fh+.05,TR.LG);
    flat(Tm,wing,top+.12,TR.RF);ring(Tm,wing,.09,top,top+.34,TR.RB,top+.1);
  }
  // 남·북면은 교수실이 층별로 다른 깊이로 돌출하고, 사이에는 열린 라운지가 보인다.
  for(const [z,sign] of [[.10,-1],[d-.30,1]]){
    for(let level=3;level<6;level++){
      const runs=level===4?[.27,.61]:[.17,.45,.76];
      for(const t of runs){
        const width=5.6,depth=level===5?1.08:1.62, cy=y+level*fh;
        boxF(F,Tm,at(end*t,z+sign*(depth*.5-.10)),cy,width,fh-.16,depth,ry,TL.GBL,null,fh);
        for(const dx of [-width/2,width/2])boxT(Tm,at(end*t+dx,z+sign*.6),cy,.22,fh,depth+.4,ry,TR.LG);
        boxT(Tm,at(end*t,z+sign*.52),cy-.08,width+.33,.24,depth+.55,ry,TR.LG);
      }
    }
  }
  const core=rect(3.5,north-.03,end-3.9,south+.03);
  count+=walls(F,core,y,-1,6,fh,()=>TL.GCL);
  flat(Tm,core,top-.03,TR.LG);
  boxF(F,Tm,at(end*.51,(north+south)/2),top-.01,end*.74,.82,(south-north)*.66,ry,TL.GTE,null,.82);
  boxT(Tm,at(end*.51,(north+south)/2),top+.82,end*.76,.17,(south-north)*.69,ry,TR.LG);
  const lobby=rect(end-4.1,north+.35,w-.12,south-.35);
  count+=walls(F,lobby,y,0,1,fh,()=>TL.GTE);
  count+=walls(F,lobby,y,1,3,fh,()=>TL.DGRb);
  facilityFace(F,at(w-.08,north+.35),at(w-.08,south-.35),u,y+fh*1.15,y+fh*2.68,TL.LOTTE_SIGN);
  for(const extension of [[end-3.7,w-.05,3],[end-3.7,end+.77,5],[.1,3.7,3],[.1,3.7,5]]){
    const [x0,x1,f]=extension,deep=x1-x0,cy=y+f*fh;
    boxT(Tm,at((x0+x1)/2,(north+south)/2),cy,deep+.30,.28,south-north+.25,ry,TR.LG);
    const face=x1>end/2?x1:x0;
    boxT(Tm,at(face,(north+south)/2),cy+1.1,.07,.07,south-north,ry,TR.DG);
    for(let k=0;k<=8;k++)boxT(Tm,at(face,north+(south-north)*k/8),cy+.26,.045,.88,.045,ry,TR.LG);
  }
  for(const z of [north*.58,south+(d-south)*.46]){
    // 막힌 박공의 좁고 연속된 청록 세로창
    for(let f=0;f<6;f++)facilityFace(F,at(end+.04,z-.57),at(end+.04,z+.57),u,y+f*fh+.05,y+(f+1)*fh-.10,TL.GTE);
  }
  for(const z of [1.0,north-.75,south+.75,d-1.0])boxT(Tm,at(end+.13,z),y,.49,fh,.49,ry,TR.LG);
  return {top:top+.99,count};
}

// DMP's 2017 completion photos show a glazed head with a white open roof
// screen, attached to the narrower red wing at the old hospital forecourt.
// Central outer ring of OSM relation 9741477. The 80 sign is on the old brick
// end, overlooking the driveway to the two-storey glass lobby joining the new wing.
function centralVetHospital(F,Tm,cleaned,unused,S){
  const P=windowBuilding.p,brick=P.slice(0,8).concat(P.slice(12)),lobby=P.slice(7,13);
  const fh=S.fh,base=gh(182.7,-689.5)+.08,roof=base+fh*3;
  const point=(i,t,depth=0)=>{
    const a=P[i],b=P[(i+1)%P.length],n=outN(a,b,P);
    return [a[0]+(b[0]-a[0])*t+n[0]*depth,a[1]+(b[1]-a[1])*t+n[1]*depth];
  };
  const ang=i=>Math.atan2(P[(i+1)%P.length][1]-P[i][1],P[(i+1)%P.length][0]-P[i][0]);
  let count=walls(F,brick,base,-2,3,fh,(e,k,nb,f)=>{
    if(e.i===brick.length-1)return -1;
    if(f<0||e.L<6||e.i===0)return TL.REDb;
    return e.i===brick.length-2?TL.GCL:TL.RED;
  });
  flat(Tm,brick,roof,TR.W);ring(Tm,brick,.19,roof-.12,roof+.32,TR.LG);
  // Three rows of silver-framed paired horizontal windows, alternating with narrow lights.
  const yard=13,n=outN(P[yard],P[0],P),L=Math.hypot(P[yard][0]-P[0][0],P[yard][1]-P[0][1]),a=ang(yard),cs=Math.cos(a),sn=Math.sin(a);
  function panel(start,end,lo,hi){if(end<=start)return;facilityFace(F,point(yard,start),point(yard,end),n,lo,hi,TL.REDb,Math.max(1,Math.round((end-start)*L/3.6)));}
  const baseWall=Math.min(gh(...P[yard]),gh(...P[0]),base)-.6;
  if(baseWall<base)panel(0,1,baseWall,base);
  for(let floor=0;floor<3;floor++){
    const lo=base+floor*fh,low=lo+.89,high=lo+fh-.67;
    panel(0,1,lo,low);panel(0,1,high,lo+fh);
    let end=0;
    for(let bay=0;bay<4;bay++)for(const [offset,w] of [[.23,2.45],[.73,.85]]){
      const center=(bay+offset)/4,half=w/(L*2),left=center-half,right=center+half;
      panel(end,left,low,high);end=right;
      const emit=(kind,vertices,normal)=>{
        const world=[cs*normal[0]+n[0]*normal[2],normal[1],sn*normal[0]+n[1]*normal[2]];
        const corners=vertices.map(([du,y,v],j)=>{const p=point(yard,center+du/L,v),u=j===1||j===2?1:0,h=j>1?1:0;
          return [p[0],y,p[1],...world,...(kind==="glass"?tileUV(GLASS_START,u,h):trimUV(kind==="reveal"?TR.RB:TR.LG,u,h)),.93,0,0];});
        quad(kind==="glass"?F:Tm,...corners);
      };
      window.FacadeOpening.write(emit,{left:-w/2,right:w/2,bottom:low,top:high,depth:.19,frame:.065,horizontals:[.62],verticals:w>1?[.5]:[]});
    }
    panel(end,1,low,high);
  }
  for(const t of [.26,.56,.86])boxT(Tm,point(yard,t,.08),base,.18,roof-base,.21,a,TR.LG,.84);
  const northNormal=outN(P[0],P[1],P),northWidth=Math.hypot(P[0][0]-P[1][0],P[0][1]-P[1][1]);
  letterFace(F,"vet-sign",point(0,.38,.11),northNormal,roof-2.21,5.4,1.42);
  letterFace(F,"vet-number",point(0,.069,.11),northNormal,roof-.92,1.2,.75);
  // Exposed return stair with alternating flights on the northwest brick end.
  const stairRise=fh/2,steps=13,stairBase=gh(...point(0,.71,1.6))+.03;
  for(let flight=0;flight<4;flight++){
    const dir=flight%2?1:-1,near=flight%2?.85:1.88,y=stairBase+flight*stairRise;
    for(let k=0;k<steps;k++){
      const t=.71+dir*((k+.5)/steps-.5)*.31;
      boxT(Tm,point(0,t,near),y+stairRise*(k+1)/steps-.14,northWidth*.31/steps+.025,.17,.94,ang(0),TR.LG);
      if(k%3===0)boxT(Tm,point(0,t,near+.46),y+stairRise*k/steps,.04,.82,.04,ang(0),TR.LG);
    }
    // A continuous white cheek and dark metal handrail follow each flight.
    const start=.71-dir*.155,end=.71+dir*.155;
    for(const [offset,low,high,material] of [[near+.51,-.26,.45,TR.W],[near+.51,.82,.89,TR.LG],[near-.49,-.25,.04,TR.LG]]){
      const corners=[[start,y+low],[end,y+stairRise+low],[end,y+stairRise+high],[start,y+high]].map(([t,h],k)=>{
        const p=point(0,t,offset);
        return [p[0],h,p[1],northNormal[0],0,northNormal[1],...trimUV(material,k===1||k===2?1:0,k>1?1:0),.98];
      });
      quad(Tm,...corners);
    }
    const landing=.71+dir*.187;
    boxT(Tm,point(0,landing,1.39),y+stairRise-.15,.89,.16,2.12,ang(0),TR.W);
    boxT(Tm,point(0,landing,2.43),y+stairRise,.89,.68,.095,ang(0),TR.W);
  }
  // Photographed entrance roof sits below the classroom parapet. Its glazed
  // wall spans both floors, with a revolving door underneath the white fascia.
  const floor=gh(...point(10,.5,.6))+.08,lobbyH=2*fh+.16,ceiling=floor+lobbyH,front=10;
  count+=walls(F,lobby,floor,-2,2,lobbyH/2,(e,k,nb,row)=>row<0?TL.STNb:TL.GCL);
  flat(Tm,lobby,ceiling,TR.W);ring(Tm,lobby,.21,ceiling-.11,ceiling+.19,TR.LG);
  const wide=Math.hypot(P[10][0]-P[11][0],P[10][1]-P[11][1]),rot=ang(front);
  boxT(Tm,point(front,.5,.49),ceiling-.11,wide+.56,.46,1.36,rot,TR.W);
  for(let i=0;i<=6;i++)boxT(Tm,point(front,i/6,.07),floor,.061,lobbyH,.10,rot,TR.DG);
  for(let j=1;j<4;j++)boxT(Tm,point(front,.5,.077),floor+j*lobbyH/4,wide,.065,.11,rot,TR.DG);
  const door=point(front,.5,.52);
  for(let k=0;k<9;k++){const ar=Math.PI*(k/8-.5),u=Math.sin(ar)*1.35,v=Math.cos(ar)*.77;
    boxT(Tm,point(front,.5+u/wide,.42+v),floor,.054,2.32,.054,rot,TR.LG);}
  boxT(Tm,door,floor+2.30,2.80,.19,1.71,rot,TR.LG);
  // Long, stepped roof plants identifiable in the overhead imagery. Span, height and clearances are approximate.
  for(const [x,z,w,h,d] of [[191.0,-688.4,4.55,1.25,8.7],[192.5,-681.0,4.55,.86,5.9],[195.1,-666.7,5.2,1.14,7.6]]){
    const ry=-.19;boxT(Tm,[x,z],roof+.02,w,h,d,ry,TR.LG);boxT(Tm,[x,z],roof+h,w+.17,.13,d+.17,ry,TR.W);
  }
  // The public approach is visible all the way from the street panorama to
  // the lobby. Follow the walkable surface, including the rounded apron edge.
  const destination=point(front,.5,.14),drive=[[169,-714,4.4],[171.7,-707.3,4.35],[172.1,-697.7,4.0],
    [175.3,-688.2,3.9],[178.2,-681.0,3.6],[...destination,wide*.51]];
  const ground=(x,z)=>window.Roads?.surfaceH?.(x,z)??gh(x,z);
  const line=drive.map(([x,z,half],i)=>{
    const a=drive[Math.max(0,i-1)],b=drive[Math.min(drive.length-1,i+1)],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    return [x,z,-(b[1]-a[1])/length*half,(b[0]-a[0])/length*half];
  });
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.42);
    const earth=(t,u,k,tile)=>{
      const x=a[0]+(b[0]-a[0])*t+(a[2]+(b[2]-a[2])*t)*u,z=a[1]+(b[1]-a[1])*t+(a[3]+(b[3]-a[3])*t)*u;
      return [x,ground(x,z)+.065,z,0,1,0,...trimUV(tile,k===1||k===2?1:0,k>1?1:0),1];
    };
    for(let j=0;j<n;j++)for(let k=0;k<24;k++){
      const left=k/12-1,right=(k+1)/12-1,tile=k===0||k===23||i===line.length-1?TR.LG:TR.RF;
      quad(Tm,earth(j/n,left,0,tile),earth(j/n,right,1,tile),earth((j+1)/n,right,2,tile),earth((j+1)/n,left,3,tile));
    }
  }
  return {top:Math.max(roof+1.42,ceiling+.23),count};
}

function roundPost(Tm,p,r,bottom,top,trim){
  const segments=12;
  const vertex=(i,y)=>{const a=i*2*Math.PI/segments,nx=Math.cos(a),nz=Math.sin(a);
    return [p[0]+r*nx,y,p[1]+r*nz,nx,0,nz,...trimUV(trim,i/segments,y===top?1:0),1];};
  for(let i=0;i<segments;i++)quad(Tm,vertex(i,bottom),vertex(i+1,bottom),vertex(i+1,top),vertex(i,top));
}
function vetParkingWing(F,Tm,P,base,top,fh){
  const portals=[],posts=[],b=windowBuilding;
  for(const i of [1,2,3]){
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
        surveyPaving(Tm,(u,d)=>[152.6+.371*u+.928*d,-651.8+.928*u-.371*d],0,22.8,-.6,7.35,TR.RF,.095);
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
        API.vetParkingFloor=(x,z)=>{const [u,d]=facadeCoordinates(at,x,z);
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
  b.walkThrough=(x,z,pad=0)=>portals.some(test=>test(x,z,pad))&&posts.every(p=>Math.hypot(p[0]-x,p[1]-z)>.37+pad);
}
function biotechHall(F,Tm,P,min,S){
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
      const y=base+f*h;
      if(street&&f===1){
        const j=(i+1)%P.length,face2=streetFacade(F,Tm,projected[i],projected[j],n);
        face2.panel(0,face2.w,y,h,0,GLASS_START+2);
        const units=Math.max(2,Math.round(face2.w/2.08));
        for(let k=0;k<=units;k++)face2.slab(face2.w*k/units-.044,face2.w*k/units+.044,0,.12,y,h,TR.DG);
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

function companionHospital(F,Tm,P,base,top,fh){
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
  vetParkingWing(F,Tm,P,base,top,fh);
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
  // The parking court follows the slope toward the older hospital. Sample its
  // surface so the markings lie on the walkable grade at both ends.
  const surface=(p)=>window.Roads?.surfaceH?.(...p)??gh(...p);
  const paving=(a,b,d,e,material,lift)=>{
    const uv=trimUV(material,.5,.5),vertex=(t,off)=>{const p=point(yard,t,off);return [p[0],surface(p)+lift,p[1],0,1,0,...uv,.88];};
    quad(Tm,vertex(a,d),vertex(b,d),vertex(b,e),vertex(a,e));
  };
  for(let i=0;i<20;i++)for(let j=0;j<7;j++)paving(i/20,(i+1)/20,j*1.3,Math.min(9,(j+1)*1.3),TR.RF,.075);
  for(let i=0;i<=9;i++)for(let j=0;j<4;j++)paving(.58+i*.04,.58+i*.04+.085/yard.L,3.4+j*1.20,4.6+j*1.2,TR.W,.102);
  const ledge=base+fh-.16;
  lengthBar(yard,.355,.611,1.6,ledge,.28,3.5,TR.LG);
  const door=point(yard,.47,.38),floor=gh(...door)+.04;
  for(const t of [.386,.43,.475,.52,.575]){
    const q=point(yard,t,.07);boxT(Tm,q,floor-.07,.075,Math.max(.9,ledge-floor),.13,angle(yard),TR.DG,.98);
  }
  lengthBar(yard,.353,.615,3.27,ledge-.04,.15,.17,TR.DG);
  lengthBar(yard,0,.57,.24,top-.10,.28,.66,TR.LG);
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
        const pt=side.at(x+x0,d),uv=face?tileUV(texture,x/w,dy/h):trimUV(kind==="reveal"?TR.LG:TR.DG,.5,.5);
        return [pt[0],y+dy,pt[1],...nn,...uv,kind==="reveal"?.77:1,id+uv[0],32+uv[1]];
      });
      quad(face?F:Tm,...points);
    };
    const cut={left:(w-opening)/2,right:(w+opening)/2,bottom:sill,top:head,depth:opt.depth??.24,frame:.055,
      verticals:opt.verticals??[.5],horizontals:opt.horizontals??[.30],sillProjection:.075};
    window.FacadeOpening.surround(emit,w,h,cut);window.FacadeOpening.write(emit,cut);
  }
}
// Hoam's hotel, guest house and official residence have different elevations at
// their two ends. Use the street grade at each entry, with a continuous roof.
// Small, flat-roofed concrete bungalows on the observatory hillside. The west
// side of 107-1 projects over the slope. 107-3 has a long wall of barred windows.
function forestBungalow(F,Tm,P,ground,S){
  const front=edgeFacing(P,[-1,-.2]),porch=S.sunroom;
  const entry=edgeFacing(P,[0,-1]),side=streetFacade(F,Tm,entry.a,entry.c,entry.n);
  const floor=porch?Math.max(...P.map(p=>gh(...p)))+.12:gh(...side.at(.81,.5))+.14,roof=floor+3.05;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length],n=outN(a,b,P),face=streetFacade(F,Tm,a,b,n),w=face.w;
    const foot=Math.min(ground,gh(...a),gh(...b))-.18,project=porch&&i===front.i;
    face.panel(0,w,foot,floor-foot,project?-1.12:0,TL.STNb,2);
    if(project){
      face.slab(0,w,-1.16,.15,floor-.22,.22,TR.LG);
      for(const u of [.68,w-.68])face.slab(u-.13,u+.13,-.12,.13,foot,floor-foot,TR.LG);
    }
    const glazed=porch&&(i===front.i||n[1]<-.35),bays=porch?2:Math.max(1,Math.round(w/4.4));
    const sill=glazed?.43:porch?.77:.58,head=glazed?2.85:2.52;
    policyWindows(F,Tm,face,n,0,w,floor,3.05,bays,TL.WHITE_END,{width:glazed?.94:.48,sill,head,
      depth:.14,glass:GLASS_START+(porch?1:2),verticals:[.5],horizontals:glazed?[.27]:[]});
    if(!porch){
      // The bars stand in front of the glass and continue past both ends of
      // each sash. Flat strips retain the narrow spacing at overview distance.
      const bay=w/bays;
      for(let j=0;j<bays;j++){
        const left=(j+.26)*bay,right=(j+.74)*bay,gaps=Math.ceil((right-left)/.15);
        for(let k=0;k<=gaps;k++){
          const u=left+(right-left)*k/gaps;
          face.panel(u-.017,u+.017,floor+sill-.08,head-sill+.16,.065,TL.MTLb);
        }
        face.slab(left-.04,right+.04,.035,.095,floor+sill-.06,.053,TR.LG);
        face.slab(left-.04,right+.04,.035,.095,floor+head+.03,.05,TR.LG);
      }
    }
    if(!porch&&i===entry.i){
      face.slab(.15,Math.min(2.0,w-.15),-.06,1.0,floor+2.28,.12,TR.BE);
      face.slab(.31,1.28,-.04,.055,floor+.015,2.18,TR.CR);
      face.slab(.42,.77,.052,.077,floor+1.37,.52,TR.DG);
      face.slab(1.12,1.18,.06,.12,floor+.85,.17,TR.DG);
      const foot=Math.min(gh(...face.at(.23,.55)),gh(...face.at(1.46,.55)),floor)-.09;
      face.slab(.19,1.51,-.04,.55,foot,floor-foot,TR.LG);
      const a=face.at(0),e=face.at(1),ux=e[0]-a[0],uz=e[1]-a[1];
      API.bungalowStep=(x,z)=>{
        const dx=x-a[0],dz=z-a[1],u=ux*dx+uz*dz,d=n[0]*dx+n[1]*dz;
        if(u>=.19&&u<=1.51&&d>=-.04&&d<=.55)return floor;
      };
    }
    count+=bays;
  }
  if(window.WoodlandTrees){
    const b=G.BYDONG.get(porch?"107-1":"107-3"),[cx,cz]=b.c;
    const trees=porch?[[-8,-6,7.7],[-6,6.7,9.1],[5,-7,8.3],[8,5,9.4],[-1,8.8,6.6],[-10,2,5.5]]:
      [[-6,-9,9.0],[-7,4,7.4],[5,-12,8.4],[7,-1,7.6],[8,9,8.1],[1,13,7.5],[-9,-3,5.0]];
    const grove=WoodlandTrees.instances("pine",trees.map(([dx,dz,h])=>{
      const x=cx+dx,z=cz+dz;
      return {x,z,y:gh(x,z)-.09,height:h,width:h*.53,color:0xb8c6a3};
    }));
    grove.name="bungalow-pines";b.mesh.add(grove);
  }
  flat(Tm,P,roof,TR.RF);ring(Tm,P,porch?.13:.21,roof-.19,roof+.10,porch?TR.LG:TR.CR,roof+.015);
  return {top:roof+.10,count};
}

// The 128 warehouse roof is separate from the open parking shelter on the south drive.
function hoamStore(F,Tm,P,ground,S){
  const roof=ground+S.fh,front=edgeFacing(P,[.30,1]);
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w;
    s.panel(0,w,ground-.8,.8,0,TL.REDb,3);
    if(i===front.i)policyWindows(F,Tm,s,n,0,w,ground,S.fh,1,TL.REDb,{width:.30,sill:.92,head:2.19,glass:GLASS_START+2,horizontals:[]});
    else if(Math.abs(n[0])>.8)policyWindows(F,Tm,s,n,0,w,ground,S.fh,2,TL.REDb,{width:.27,sill:1.13,head:2.27,glass:GLASS_START+2,horizontals:[]});
    else s.panel(0,w,ground,S.fh,0,TL.REDb,3);
  }
  flat(Tm,P,roof,TR.RG);ring(Tm,P,.06,roof-.15,roof+.21,TR.BR,roof+.01);
  const n=front.n,s=streetFacade(F,Tm,front.a,front.c,n),w=s.w;
  s.slab(.16,w-.16,-.09,1.17,roof+.26,.12,TR.TE);
  for(const x of [.3,w-.30])s.slab(x-.043,x+.043,.93,1.02,roof-.43,.74,TR.DG);
  const length=16.6,depth=5.9,angle=-.39,cs=Math.cos(angle),sn=Math.sin(angle);
  const pad=(u,v)=>[738.1+cs*u-sn*v,-658.9+sn*u+cs*v],base=gh(...pad(0,0));
  for(const v of [-depth/2,depth/2])for(const u of [-length/2,0,length/2]){
    const p=pad(u,v),foot=gh(...p)-.09;
    const seat=base+2.95+.07*v;
    boxT(Tm,p,foot,.14,Math.max(.22,seat-foot),.14,angle,TR.DG);
  }
  const roofY=v=>base+3.03+.07*v;
  const corner=(u,v,offset)=>{const p=pad(u,v);return [p[0],roofY(v)+offset,p[1],0,1,0,...trimUV(TR.DG,.5,.5),.83];};
  quad(Tm,corner(-length/2,-depth/2,0),corner(-length/2,depth/2,0),corner(length/2,depth/2,0),corner(length/2,-depth/2,0));
  for(const v of [-depth/2,depth/2])boxT(Tm,pad(0,v),roofY(v)-.23,length+.16,.25,.12,angle,TR.DG);
  return {top:roof+.38,count:5};
}

function environmentalSafetyHall(F,Tm,P,ground,S){
  const front=edgeFacing(P,[.22,.98]),base=gh(...front.a)*.5+gh(...front.c)*.5,top=base+S.registeredHeight,fh=S.fh;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w;
    const frame=n[1]>.75||n[0]<-.90,bays=Math.max(1,Math.round(w/2.55));
    const masonry=frame?TL.DGRb:TL.BTL_BLANK;
    s.panel(0,w,ground-.60,Math.max(.6,base-ground+.60),0,masonry,bays);
    for(let f=0;f<2;f++){
      const y=base+fh*f;
      if(frame){
        const port=i===front.i&&f===0,l=port?w*.35:w,r=port?w*.58:w;
        if(l>.1)policyWindows(F,Tm,s,n,0,l,y,fh,Math.max(1,Math.round(l/2.55)),masonry,{width:.54,sill:f?.65:1.42,head:fh-.45,depth:.42,glass:GLASS_START+2,verticals:[],horizontals:[.29]});
        if(port){
          s.panel(l,r,y,fh,-1.54,TL.STO,2);s.slab(l,l+.19,-1.56,.02,y,fh,TR.DG);s.slab(r-.19,r,-1.56,.02,y,fh,TR.DG);
          s.slab(l,r,-1.55,.05,y+fh-.42,.42,TR.DG);
          policyWindows(F,Tm,s,n,r,w,y,fh,Math.max(1,Math.round((w-r)/2.55)),masonry,{width:.53,sill:1.42,head:fh-.45,glass:GLASS_START+2,verticals:[]});
        }
      }else if(w<10)s.panel(0,w,y,fh,0,masonry,bays);
      else policyWindows(F,Tm,s,n,0,w,y,fh,Math.max(2,Math.floor(w/6.2)),masonry,{width:.45,sill:1.19,head:fh-.83});
      count+=bays;
    }
    s.panel(0,w,base+2*fh,top-base-2*fh,0,masonry,bays);
    if(i===front.i)facadeLettering(F,"98",s.at(.81*w,.03),n,top-1.45);
  }
  flat(Tm,P,top,TR.RF);ring(Tm,P,.07,top-.17,top,TR.DG);
  return {top,count};
}
// Roof and single-storey plan are visible between the Hoam bus loop and the
// hotel on the orthophoto. The glazed frontage looks onto the stopping area.
function hoamOffice(F,Tm,P,ground,S){
  const street=edgeFacing(P,[-1,-.12]),top=ground+S.registeredHeight;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w;
    s.panel(0,w,ground-.55,.59,0,TL.STNb);
    if(i===street.i){
      const door=w*.47,end=w*.70;
      policyWindows(F,Tm,s,n,0,door,ground,2.91,2,TL.WHITE_END,{width:.87,sill:.32,head:2.53,glass:GLASS_START+1});
      s.panel(door,end,ground,2.91,-.40,TL.STO,2);
      policyWindows(F,Tm,s,n,end,w,ground,2.91,1,TL.WHITE_END,{width:.71,sill:.78,head:2.44});
      s.slab(0,w,-.03,1.13,top-.47,.47,TR.LG);
    }else if(w<8)s.panel(0,w,ground,2.95,0,TL.WHITE_END,3);
    else policyWindows(F,Tm,s,n,0,w,ground,2.95,3,TL.WHITE_END,{width:.57,sill:1.08,head:2.46});
    s.panel(0,w,ground+2.91,top-ground-2.91,0,TL.MTLb,Math.ceil(w/1.4));count+=3;
  }
  flat(Tm,P,top,TR.RF);ring(Tm,P,.14,top-.16,top,TR.LG);
  return {top,count};
}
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
function geneticsAnnex(F,Tm,b,frame){
  const {at,coordinates,w,seam}=frame,depth=13.55;
  const P=[at(0,seam),at(w,seam),at(w,depth),at(0,depth)],groundP=[P[0],P[1],at(w,1.2),at(0,1.2)];
  const low=gh(...at(w+4,-4)),base=low+1.34,height=22.5,fh=(height-.44)/5,top=base+height;
  for(let i=0;i<P.length;i++){
    const upperA=P[i],upperC=P[(i+1)%4],normal=outN(upperA,upperC,P),upper=streetFacade(F,Tm,upperA,upperC,normal);
    for(let f=0;f<5;f++){
      const poly=f?P:groundP,a=poly[i],c=poly[(i+1)%4],n=outN(a,c,poly),s=streetFacade(F,Tm,a,c,n),span=s.w;
      const y=base+f*fh;
      if(f===0)s.panel(0,span,Math.min(low,gh(...a),gh(...c))-.45,base-Math.min(low,gh(...a),gh(...c))+.45,0,TL.STNb);
      if(i===1){
        const lobby=span*.55;
        // Relative to the older white hall, the glass entrance is on the
        // right and the narrow ochre wall and vertical metal blades are left.
        const near=c=>coordinates(c)[1]<seam+.2,rightAtStart=near(s.at(0));
        const l=rightAtStart?0:span-lobby,r=l+lobby,other=rightAtStart?lobby:0;
        s.panel(l,r,y,fh,f===0?-1.08:-.20,TL.GCL,4);
        for(let k=0;k<=4;k++){
          const u=l+(r-l)*k/4;s.slab(u-.047,u+.047,-1.1,.02,y,fh,TR.LG);
        }
        s.slab(l,r,-.22,.025,y+fh-.38,.13,TR.LG);
        const end=other+span-lobby;
        for(let k=0;k<5;k++){
          const x=other+(end-other)*k/5,x1=other+(end-other)*(k+1)/5;
          s.panel(x,x1,y,fh,-.26,k===0?TL.BTL_BLANK:GLASS_START+1);
          s.slab(x,x+.54,-.28,.60,y,fh,TR.DG);
        }
        if(f===0){
          s.slab(l-.18,r+.25,-1.1,3.26,y+fh-.46,.36,TR.DG);
          for(const u of [l+.23,r-.23])s.slab(u-.15,u+.15,2.82,3.15,y,fh-.42,TR.LG);
        }
      }else if(f===0&&(i===2||i===3)){
        s.panel(0,span,y-.60,fh+.60,-3.35,TL.STO,4);
        s.slab(0,span,-3.38,.08,y+fh-.28,.28,TR.LG);
        for(const t of [.09,.51,.91]){const p=s.at(t*span,-.46);cylinder(F,Tm,p,.34,gh(...p)-.2,y+fh,TL.WHITE_END,TR.W);}
      }else if(i===0){
        s.panel(0,span,y,fh,0,TL.STNb,5);
      }else{
        policyWindows(F,Tm,s,n,0,span,y,fh,4,TL.WHITE_END,{width:.87,sill:1.17,head:fh-.79,verticals:[.30,.67],horizontals:[],glass:GLASS_START+1});
      }
    }
    upper.panel(0,upper.w,top-.44,.44,0,TL.WHITE_END,5);
  }
  flat(Tm,[at(0,1.17),at(w,1.17),at(w,depth),at(0,depth)],base+fh-.13,TR.LG,.78,null,true);
  for(const u of [1.12,w*.43,w-1.25]){
    const p=at(u,depth-.62),floor=gh(...p);
    cylinder(F,Tm,p,.24,floor-.15,base+fh-.13,TL.WHITE_END,TR.W);
  }
  // The broad approach flight connects the high lobby to the east forecourt.
  // The service lane passes farther south underneath the overhanging floors.
  const doorV=seam+3.12,halfWidth=3.68,steps=8,run=.49,landing=1.05,toeU=w+landing+steps*run;
  const angle=Math.atan2(13.6,22.5);
  // The road-facing corner carries the brick end of the auditorium over the
  // raised garden terrace. The lane behind it stays open along the west side.
  const bayEnd=depth-2.85;
  const wing=[at(w-5.1,1.19),at(w,1.19),at(w,bayEnd),at(w-5.1,bayEnd)];
  for(let i=0;i<wing.length;i++){
    const a=wing[i],b=wing[(i+1)%wing.length],bottom=Math.min(gh(...a),gh(...b),base)-.30;
    const s=streetFacade(F,Tm,a,b,outN(a,b,wing));
    s.panel(0,s.w,bottom,base-bottom,-.04,TL.STNb);
    if(i===1)policyWindows(F,Tm,s,outN(a,b,wing),0,s.w,base,fh,2,TL.BTL_BLANK,{width:.66,sill:.74,head:fh-.46,depth:.30,glass:GLASS_START+1});
    else s.panel(0,s.w,base,fh,-.04,TL.BTL_BLANK);
  }
  const terraceStart=doorV+halfWidth,terraceEnd=depth-.28,terraceWidth=3.9;
  const terrace=[at(w,terraceStart),at(w+terraceWidth,terraceStart),at(w+terraceWidth,terraceEnd),at(w,terraceEnd)];
  flat(Tm,terrace,base,TR.BR);
  for(let i=0;i<3;i++){
    const a=terrace[i],b=terrace[i+1],bottom=Math.min(low,gh(...a),gh(...b))-.45;
    const s=streetFacade(F,Tm,a,b,outN(a,b,terrace));
    s.panel(0,s.w,bottom,base-bottom,0,TL.STNb,Math.max(1,Math.round(s.w/2.1)));
    if(i>0)s.rail(0,s.w,base,0);
  }
  if(window.WoodlandTrees){
    const planting=[[w+1.5,5.5,6.4,3.6,base],[w+4.9,terraceStart+1.3,2.5,1.6,null],[w+5.1,6.9,1.4,1.3,null]];
    const garden=WoodlandTrees.instances("pine",planting.map(([u,v,height,width,level])=>{
      const [x,z]=at(u,v);return {x,z,y:(level??gh(x,z))-.05,height,width,color:0xc0cfb1};
    }));
    garden.name="genetics-entrance-garden";b.mesh.add(garden);
  }
  for(let j=0;j<steps;j++){
    const u=toeU-(j+.5)*run,p=at(u,doorV),toe=Math.min(low,gh(...p))-.22,lid=low+(base-low)*(j+1)/steps;
    boxT(Tm,p,toe,run+.008,lid-toe,2*halfWidth,angle,TR.LG);
  }
  boxT(Tm,at(w+landing/2,doorV),low-.21,landing+.02,base-low+.21,2*halfWidth,angle,TR.LG);
  API.geneticsSteps=(x,z)=>{
    const [u,v]=coordinates([x,z]);
    if(v>=terraceStart&&v<=terraceEnd&&u>=w&&u<=w+terraceWidth)return base;
    if(Math.abs(v-doorV)>halfWidth||u<w-.09||u>toeU)return null;
    return u<w+landing?base:low+(base-low)*Math.min(steps,1+Math.floor((toeU-u)/run))/steps;
  };
  flat(Tm,P,top,TR.RF);ring(Tm,P,.07,top-.16,top,TR.LG);
  b.walkThrough=(x,z,pad=0)=>{
    const [u,v]=coordinates([x,z]);return (u>=-.1&&u<2.85-pad&&v>seam+1&&v<depth)||(v>depth-2.82+pad&&v<depth+.12&&u>1&&u<w-1);
  };
  return top;
}

function environmentDeck(F,Tm,P){
  const a=P[9],c=P[8],n=outN(c,a,P),s=streetFacade(F,Tm,a,c,n),w=s.w;
  const foot=gh(...s.at(w*.7,4.12)),deck=foot+2.35,cover=deck+2.85;
  s.slab(0,w,-.03,4.35,deck-.24,.24,TR.LG);
  s.panel(0,w,foot-.2,deck-foot,3.92,TL.BRNb,5);
  // Keep an open utility bay in the return and a separate flight beside it.
  for(let j=0;j<=5;j++){
    const u=j*w/5;
    s.slab(u-.07,u+.07,4.09,4.24,deck,cover-deck,TR.BR);
    s.slab(u-.075,u+.075,-.03,4.30,cover-.12,.12,TR.BR);
  }
  for(let i=0;i<=8;i++)s.slab(0,w,.48*i-.03,.48*i+.03,cover-.07,.08,TR.BR);
  for(const y of [.22,.53,.85])s.slab(0,w,4.08,4.13,deck+y,.041,TR.LG);
  const steps=14;
  for(let i=0;i<steps;i++){
    const u=w+3.70*(1-(i+.5)/steps),y=foot+(deck-foot)*(i+1)/steps;
    s.slab(u-.14,u+.14,2.99,4.35,foot-.09,y-foot+.09,TR.LG);
    if(i%3===0)s.slab(u-.035,u+.035,4.28,4.34,y,.90,TR.BR);
    s.slab(u-.14,u+.14,4.26,4.35,y+.88,.07,TR.BR);
  }
}

function facultyHouse(F,Tm,P,ground,S){
  const hi=ground+S.fl*S.fh,fh=S.fh,brick=TL.REDb;
  const front=edgeFacing(P,[1,0]),s=streetFacade(F,Tm,front.a,front.c,front.n);
  let count=0;
  for(let f=0;f<S.fl;f++){
    // The high stair and lift core remains inside the middle portion of the stepped hotel.
    const outline=f<3?P:inset(P,f===3?1.35:3.25)||P;
    const y=ground+fh*f;
    for(let i=0;i<outline.length;i++){
      const a=outline[i],c=outline[(i+1)%outline.length],n=outN(a,c,outline),side=streetFacade(F,Tm,a,c,n);
      const w=side.w,bays=Math.max(1,Math.round(w/5.9)),atStreet=n[0]>.85;
      if(f===0)side.panel(0,w,ground-1,1.04,0,brick);
      if(w<3.7||f===4&&w<10)side.panel(0,w,y,fh,0,brick,Math.max(1,Math.round(w/3.8)));
      else{
        const entrance=atStreet&&f===1;
        policyWindows(F,Tm,side,n,0,w,y,fh,bays,brick,{width:entrance?.92:.77,head:fh-.49,sill:entrance?.11:.90,depth:entrance?.52:.24,glass:GLASS_START+2,verticals:[.33,.67],horizontals:[]});
        count+=bays;
      }
      if(f>=2)side.slab(0,w,-.035,.15,y-.06,.09,TR.LG);
    }
    if(f>=2){
      flat(Tm,outline,y+fh,TR.RF);
      ring(Tm,outline,.12,y+fh-.15,y+fh+.22,TR.BR);
    }
  }
  const u=s.w*.52,width=8.85,entry=ground+2*fh+.12;
  s.slab(u-width,u+width,-.25,4.55,entry,.33,TR.DG);
  for(const x of [u-width+.72,u+width-.72]){
    const p=s.at(x,4.05),lo=gh(...p)-.13;
    boxT(Tm,p,lo,.41,Math.max(.2,entry-lo),.43,0,TR.BE);
  }
  facadeLettering(F,"125",s.at(u,4.52),front.n,entry-.17);
  return {top:hi+.22,count};
}
function guestHouse(F,Tm,P,ground,S){
  const entry=edgeFacing(P,[-.93,.35]),fh=S.fh,base=gh(...entry.a)*.42+gh(...entry.c)*.58,hi=base+S.registeredHeight;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w;
    const front=i===entry.i,bays=Math.max(1,Math.round(w/5.45));
    const left=w*.41,right=w*.63;
    s.panel(0,w,Math.min(ground,base)-.8,base-Math.min(ground,base)+.8,0,TL.REDb,bays);
    for(let f=0;f<2;f++){
      const y=base+f*fh;
      const runs=front?[[0,left],[right,w]]:[[0,w]];
      for(const [l,r] of runs){
        const qty=Math.max(1,Math.round((r-l)/5.45));
        policyWindows(F,Tm,s,n,l,r,y,fh,qty,TL.REDb,{width:.63,sill:.83,head:fh-.76,glass:GLASS_START+1});
        if(f)for(let j=0;j<qty;j++){
          const m=l+(r-l)*(j+.5)/qty,d=(r-l)/qty*.35;
          s.slab(m-d,m+d,-.1,.47,y+fh-.65,.17,TR.W);s.slab(m-d,m+d,-.1,.27,y+.70,.16,TR.W);
        }
        count+=qty;
      }
      if(front){
        if(f===0)s.panel(left,right,y,fh,-.62,TL.STO,3);
        else{s.panel(left,right,y,fh,.32,TL.STNb,3);s.panel(right-.68,right,y,fh,.34,TL.GTE);}
      }
    }
    s.panel(0,w,base+2*fh,hi-base-2*fh,0,TL.REDb,bays);
    if(front){
      s.slab(left-.50,right+1.6,-.65,3.32,base+fh-.72,.64,TR.BK);
      s.slab(left-.50,right+1.6,-.65,3.32,base+fh-.72,.085,TR.LG);
      s.slab(left,right,-.77,.39,hi,.61,TR.LG);
    }
  }
  flat(Tm,P,hi,TR.RF);ring(Tm,P,.13,hi-.16,hi+.05,TR.BR);
  return {top:hi+.61,count};
}
function officialResidence(F,Tm,P,ground,S){
  const street=edgeFacing(P,[.90,-.12]),base=gh(...street.a)*.4+gh(...street.c)*.6,fh=S.fh,top=base+S.registeredHeight;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w;
    const front=i===street.i,bays=Math.max(1,Math.round(w/(front?8.5:7.8)));
    s.panel(0,w,Math.min(ground,base)-.6,base-Math.min(ground,base)+.6,0,TL.STNb,bays);
    for(let f=0;f<S.fl;f++){
      const y=base+f*fh;
      const projection=front&&f===1,wall=front&&f<2?TL.WHITE_END:TL.BTL_BLANK;
      if(f===0&&!front||f===2&&front){
        const cut=w*(f===0?.32:.57),width=Math.min(w*.17,2.75);
        s.panel(0,cut,y,fh,0,wall);s.panel(cut+width,w,y,fh,0,wall,Math.ceil((w-cut-width)/4));
        policyWindows(F,Tm,s,n,cut,cut+width,y,fh,1,wall,{width:.98,sill:1.05,head:2.52,glass:GLASS_START+2,verticals:[],horizontals:[]});
      }else{
        const face=projection?streetFacade(F,Tm,s.at(0,1.32),s.at(w,1.32),n):s;
        policyWindows(F,Tm,face,n,0,w,y,fh,bays,wall,{width:front?.82:.64,sill:1.05,head:fh-.59,verticals:[.28,.61],horizontals:[]});
        if(projection){
          for(const x of [0,w])s.slab(x-.08,x+.08,-.02,1.34,y,fh,TR.W);
          s.slab(0,w,-.03,1.43,y-.13,.14,TR.W);s.slab(0,w,-.03,1.43,y+fh-.14,.15,TR.W);
        }
      }
      count+=bays;
    }
    s.panel(0,w,base+3*fh,top-base-3*fh,0,TL.BTL_BLANK,bays);
  }
  flat(Tm,P,top,TR.RF);ring(Tm,P,.09,top-.15,top,TR.LG);
  return {top,count};
}

function publicPolicyHall(F,Tm,P,ground,S){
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
function publicPolicyAnnex(F,Tm,P,ground,S){
  // Surveyed footprint has a high L-shaped block and a low pavilion across the courtyard.
  const o=P[10],v0=P[9],length=Math.hypot(v0[0]-o[0],v0[1]-o[1]),ux=(v0[0]-o[0])/length,uz=(v0[1]-o[1])/length;
  const at=(u,v)=>[o[0]+ux*u-uz*v,o[1]+uz*u+ux*v];
  const bridge=gh(...P[1])+1.52,fh=S.fh,mainTop=bridge+S.fl*fh,brick=TL.BTL_BLANK;
  const high=[[0,0],[length,0],[length,45.4],[37.4,45.4],[37.4,32.7],[37.4,20],[0,20]].map(([u,v])=>at(u,v));
  const pavilion=[[18.95,32.7],[37.4,32.7],[37.4,45.4],[18.95,45.4]].map(([u,v])=>at(u,v));
  // The street-side brick wing continues at full width up to the pavilion junction.
  let count=0;
  for(let i=0;i<high.length;i++){
    const a=high[i],c=high[(i+1)%high.length],n=outN(a,c,high),s=streetFacade(F,Tm,a,c,n),w=s.w;
    const north=i===0,east=i===1,hinge=i===4||i===5,inner=hinge||i===3,end=i===6;
    const join=i===3;
    const bays=Math.max(1,Math.round(w/(inner?5.1:5.85))),sash=inner?[.35,.67]:[.5];
    for(let f=-2;f<S.fl;f++){
      const y=bridge+f*fh;
      if(y+fh<Math.min(gh(...a),gh(...c))-.28)continue;
      if(join&&y+fh<=bridge+fh*1.31)continue; // shared wall with the planted-court pavilion
      if(east){
        // The east road sees tan brick, a projecting brick stair blade and a
        // small pale return wing. Their rooflines and window rhythms differ.
        const nearNorth=Math.hypot(s.at(0)[0]-high[1][0],s.at(0)[1]-high[1][1])<1;
        const l=nearNorth?0:w*.74,r=nearNorth?w*.26:w,edge=nearNorth?r:l;
        const face=streetFacade(F,Tm,s.at(l,.68),s.at(r,.68),n);
        policyWindows(F,Tm,face,n,0,r-l,y,fh,2,TL.WHITE_END,{width:.52,sill:.98,head:fh-.68,glass:GLASS_START+2,verticals:[],horizontals:[]});
        policyWindows(F,Tm,s,n,nearNorth?r:0,nearNorth?w:l,y,fh,6,brick,{width:.72,sill:1.0,head:fh-.66,verticals:[.45],horizontals:[]});
        const thickness=.52;
        for(const u of [edge-.26,edge+.26]){
          const v=s.at(u,1.65),p=s.at(u,-.02),normal=[(v[1]-p[1])/1.67,(p[0]-v[0])/1.67].map(a=>a*(u<edge?-1:1));
          facilityFace(F,p,v,normal,y,y+fh+(f===4?2.2:0),brick);
        }
        s.panel(edge-thickness/2,edge+thickness/2,y,fh+(f===4?2.2:0),1.65,brick);
        if(f===4)s.slab(l,r,-.06,.86,y+fh-.12,.25,TR.W);
      }else if(i===2||end){
        // Cream/white end wall with narrow stacked stair lights and a blue high number.
        if(w>5)policyWindows(F,Tm,s,n,0,w,y,fh,Math.max(1,Math.floor(w/6.5)),TL.WHITE_END,{width:.39,sill:.95,head:2.55,verticals:[],horizontals:[.28]});
        else s.panel(0,w,y,fh,0,brick);
        if(end&&f===4)letterFace(F,"57-1",s.at(.59*w,.02),n,y+2.58,4.8,1.03);
      }else{
        let l=0,r=w;
        if(hinge){
          // Recessed glass return at the inside corner of the two wings.
          const corner=at(37.4,20),first=Math.hypot(...s.at(0).map((q,k)=>q-corner[k]))<1;
          l=first?0:w-Math.min(w*.29,4.4);r=first?Math.min(w*.29,4.4):w;
          s.panel(l,r,y,fh,-.32,TL.GCL,2);
          s.slab(l,l+.09,-.34,.03,y,fh,TR.LG);s.slab(r-.09,r,-.34,.03,y,fh,TR.LG);
          s.slab(l,r,-.34,.02,y-.025,.075,TR.LG);
          [l,r]=first?[r,w]:[0,l];
        }
        // The upper four storeys are brick. The entrance floor and the visible
        // basement use pale panels in the school's courtyard photograph.
        if(join){
          const strip=.76*w;
          policyWindows(F,Tm,s,n,l,strip,y,fh,1,f<=0?TL.WHITE_END:brick,{width:.78,sill:1.25,head:2.69,verticals:[.34,.67],horizontals:[]});
          s.panel(strip,w,y,fh,0,f<=0?TL.WHITE_END:brick,2);
          s.panel(strip,strip+.57,y,fh,-.11,TL.GCL);
        }else{
          policyWindows(F,Tm,s,n,l,r,y,fh,bays,f<=0?TL.WHITE_END:brick,{
            width:inner?.85:.68,sill:inner?1.29:.96,head:inner?2.72:fh-.58,verticals:sash,horizontals:[],glass:GLASS_START+2});
        }
      }
      s.slab(0,w,-.055,.12,y-.03,.13,TR.W);
      count+=bays;
    }
    s.slab(0,w,-.08,.32,mainTop-.22,.24,TR.W);
    if(inner||north){
      for(let j=0;j<=bays;j++){const t=w*j/bays;s.slab(t-.047,t+.047,-.32,-.21,mainTop,.68,TR.LG);}
      s.slab(0,w,-.50,.57,mainTop+.68,.16,TR.W);
    }
  }
  flat(Tm,high,mainTop,TR.RF);ring(Tm,high,.08,mainTop-.12,mainTop+.29,TR.W);
  const lowTop=bridge+fh*1.31;
  for(let i=0;i<pavilion.length;i++){
    if(i===1)continue;
    const a=pavilion[i],c=pavilion[(i+1)%4],n=outN(a,c,pavilion),s=streetFacade(F,Tm,a,c,n);
    const floor=ground-1;
    s.panel(0,s.w,floor,bridge-floor,0,brick,Math.ceil(s.w/3.8));
    if(i===2){
      s.panel(0,s.w,bridge,lowTop-bridge-.50,0,brick,Math.ceil(s.w/3.3));
      letterFace(F,"57-1-low",s.at(s.w*.46,.025),n,lowTop-2.1,4.0,1.25);
    }else s.panel(0,s.w,bridge,lowTop-bridge-.50,-.25,TL.GCL,Math.ceil(s.w/2.65));
    s.slab(0,s.w,-.27,.13,lowTop-.50,.50,TR.W);
    if(i!==2)for(let j=0;j<=Math.ceil(s.w/3);j++){const x=s.w*j/Math.ceil(s.w/3);s.slab(x-.065,x+.065,-.29,.025,bridge,lowTop-bridge-.50,TR.LG);}
  }
  flat(Tm,pavilion,lowTop,TR.LG);ring(Tm,pavilion,.24,lowTop-.14,lowTop+.14,TR.W);
  const rotation=Math.atan2(uz,ux);
  for(let k=0;k<16;k++)boxT(Tm,at(19.4+k*1.16,39.1),lowTop+.014,.045,.035,12.25,rotation,TR.W);
  for(let j=0;j<11;j++)boxT(Tm,at(28.16,33.2+j*1.16),lowTop+.015,18.12,.034,.047,rotation,TR.W);
  surveyPaving(Tm,at,1.1,36.8,20.15,32.5,TR.BR);
  return {top:mainTop+2.2,count};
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
function graduateNorthCourt(F,Tm,edge,base,h,nf){
  const face=streetFacade(F,Tm,edge.a,edge.c,edge.n),{w,at,panel,slab}=face;
  const l=.10*w,r=.84*w,depth=1.64;
  facadeGlass(F,Tm,face,0,w,base-.55,base+h-.13,-.48,7);
  for(let j=0;j<=5;j++)slab(j*w/5-.15,j*w/5+.15,-.51,.08,base-.55,h+.42,TR.CR);
  slab(0,w,-.51,.11,base+h-.22,.22,TR.CR);
  for(let f=1;f<nf;f++){
    const y=base+h*f,inset=f>=2&&f<=4;
    const room=(a,b,d,c)=>panel(a,b,y,h,d,TL.BTL,c);
    if(inset){
      room(0,l,0,1);room(l,r,-depth,4);room(r,w,0,1);
      slab(l-.085,l+.045,-depth,.02,y,h,TR.BE);slab(r-.045,r+.085,-depth,.02,y,h,TR.BE);
      if(f===2)slab(l,r,-depth,.045,y-.14,.16,TR.BE);
      if(f===4)slab(l,r,-depth,.045,y+h-.15,.16,TR.BE);
    }else room(0,w,0,6);
  }
  // The October 2013 views look across an oblong planted strip with a wire fence.
  const edgeDepth=12.6;
  surveyPaving(Tm,at,-.6,w+1.8,4.8,edgeDepth,TR.GR);
  const post=(u,d)=>{
    const floor=gh(...at(u,d))+.045;
    slab(u-.035,u+.035,d-.035,d+.035,floor,.98,TR.LG);
  };
  for(let j=0;j<10;j++){
    const u=-.6+(w+2.4)*j/10,v=-.6+(w+2.4)*(j+1)/10;
    const p=at(u,edgeDepth),q=at(v,edgeDepth);post(u,edgeDepth);
    for(const z of [.22,.51,.80])surveyRail(Tm,p,q,gh(...p)+z,gh(...q)+z,.018,TR.LG);
  }
  post(w+1.8,edgeDepth);
  // Small irregular leaf crowns with exposed stems leave the ground-floor glazing visible.
  for(let j=0;j<24;j++){
    const u=.16+(w+1.0)*j/24,d=7.6+2.18*Math.sin(2.39*j),p=at(u,d),floor=gh(...p);
    const r=.76+.32*(.5+.5*Math.cos(j*2.8)),top=floor+.63+r,trim=j%6===2?TR.BR:TR.GR;
    slab(u-.035,u+.035,d-.035,d+.035,floor-.04,.72,TR.BR);
    const vertex=(k,layer)=>{
      const a=2*Math.PI*k/8+.32*j,shape=[.46,.92,1,.67,.16],heights=[0,.15,.49,.82,.96];
      const rad=r*shape[layer]*(.88+.12*Math.sin(j+k*1.7));
      return [p[0]+Math.cos(a)*rad,floor+.37+heights[layer]*(top-floor-.37),p[1]+Math.sin(a)*rad,Math.cos(a),.21+layer*.18,Math.sin(a),...trimUV(trim,.5,.5),.66+.16*Math.cos(a+j)];
    };
    for(let k=0;k<8;k++)for(let row=0;row<4;row++)
      quad(Tm,vertex(k,row),vertex(k+1,row),vertex(k+1,row+1),vertex(k,row+1));
  }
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
  slab(left-.35,right+.35,-.43,.64,Y0+2.51,.37,TR.CR);
  for(let f=1;f<nf;f++){
    const y=Y0+f*fh;
    const loggia=key==="902",recess=key==="903"&&f>=4&&f<=6;
    const lo=loggia?w*.73:recess?w*.22:w,hi=loggia?w:recess?w*.82:w;
    if(lo>0)panel(0,lo,y,fh,0,TL.BTL,Math.max(1,Math.round(lo/3.45)));
    if(lo<hi){
      const depth=loggia?1.58:1.26;
      panel(lo,hi,y,fh,-depth,loggia?TL.STO:TL.BTL,Math.max(1,Math.round((hi-lo)/3.15)));
      slab(lo,lo+.14,-depth,.05,y,fh,TR.BE);slab(hi-.14,hi,-depth,.05,y,fh,TR.BE);
      slab(lo,hi,-depth,.10,y-.12,.23,loggia?TR.CR:TR.BE);
      if(loggia)rail(lo+.12,hi-.11,y+.10,-.06);
      if(f===nf-1||recess&&f===6)slab(lo,hi,-depth,.08,y+fh-.12,.12,TR.CR);
    }
    if(hi<w)panel(hi,w,y,fh,0,TL.BTL,Math.max(1,Math.round((w-hi)/3.45)));
  }
  const pipe=w*(key==="901"?.86:.09);
  slab(pipe-.055,pipe+.055,.02,.19,Y0-.2,nf*fh+.2,TR.BR);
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
function dormUtilityCage(F,Tm,e,key){
  const face=streetFacade(F,Tm,e.a,e.c,e.n),{w,at,slab}=face;
  const center=key==="921"?w*.75:w*.26,left=center-1.6,right=center+1.6;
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

function* buildOne(b,key,MF,MFd,MT){
  const S=SPEC[key];let P0=clean(b.p);if(P0.length<3)return null;
  const genetics=key==="105"?geneticsFrame():null;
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
    const step=Math.min(d*.14,2.2),mid=w*.5;
    const first=rect(0,step,mid,d),second=rect(mid,0,w,d-step);
    P0=[first[0],first[1],second[0],second[1],second[2],second[3],first[2],first[3]];
    familyHalves=[first,second];
  }
  const F=Acc(),Tm=Acc();windowBuilding=b;windows.begin(b,F);sd=Math.floor(hashS(key)*1e6)+3;CELL=Math.floor(hashS(key+"c")*3000);
  let gmax=-1e9,gmin=1e9;for(const v of P0){const h=gh(v[0],v[1]);gmax=Math.max(gmax,h);gmin=Math.min(gmin,h);}
  // 외곽선 안쪽 몇 점도
  const cc=b.c;{const h=gh(cc[0],cc[1]);if(pip(cc[0],cc[1],P0))gmax=Math.max(gmax,h);}
  const photoSide={"900":3,"901":6,"902":6,"903":9,"945":3,"950":16}[key];
  const photoEdge=photoSide==null?null:surveyEdge(b.p,photoSide);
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
    let total=0,perimeter=0;
    for(let i=0;i<P0.length;i++){
      const a=P0[i],c=P0[(i+1)%P0.length],edge=Math.hypot(c[0]-a[0],c[1]-a[1]);
      total+=edge*(gh(...a)+4*gh((a[0]+c[0])/2,(a[1]+c[1])/2)+gh(...c))/6;perimeter+=edge;
    }
    level=total/perimeter;
  }
  const fh=S.fh,nf=S.fl,Y0=level;const FMIN=-Math.max(0,Math.ceil((Y0-(gmin-0.6))/fh-0.02));
  if(S.exterior){
    // CJ의 동쪽 현관은 서쪽 조경 기단보다 약 한 층 높다.
    const y=key==="152"?gh(55,-471)+.10:key==="152-1"?Math.min(gmax+.08,gmin+fh):gmin+.08;
    const outline=key==="57"||key==="57-1"?b.p:P0; // collinear survey corners mark the doors and change of wing
    const {top,count}=S.exterior(F,Tm,outline,y,S);
    return yield* installSouth(b,key,S,F,Tm,MF,MFd,MT,gmin,top,key==="152-1"?-1:0,count);
  }
  const lens=[];for(let i=0;i<P0.length;i++){const c=P0[(i+1)%P0.length];lens.push(Math.hypot(c[0]-P0[i][0],c[1]-P0[i][1]));}
  const med=lens.slice().sort((x,y)=>x-y)[Math.floor(lens.length/2)];
  const altOn=e=>{const a=S.alt;if(!a)return false;if(a.when==="odd")return e.i%2===1;if(a.when==="even")return e.i%2===0;if(a.when==="short")return e.L<med*0.999&&e.L<Math.max(...lens)*0.75;if(a.when==="long")return e.L>=med;return false;};
  const apartmentAxis=key==="122"?longestEdge(P0).n:null;
  const mark=WALL_MARKS[key];
  const markingFace=mark?edgeFacing(P0,[mark[0],mark[1]]):null;
  // 97동 동측의 열린 두 층은 2025년 9월 정면 거리뷰에서 양끝의 유리 계단실 사이에 보인다.
  const openGallery=key==="97"?edgeFacing(P0,[1,0]):null;
  const tileFn=(tierBase)=>(e,k,nb,f)=>{
    if(photoEdge&&segDist((e.a[0]+e.c[0])/2,(e.a[1]+e.c[1])/2,photoEdge.a,photoEdge.c)<.12)return -1;
    if(key==="900"&&(e.i===4||e.i===5)&&f>=0)return TL.BTL;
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
    if(key==="923"&&e.i===0&&f>=0)return k===0||k===nb-1?TL.DRKb:TL.DRK;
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
    if(key==="941"&&e.L>=8&&f===1)return k%3===1?TL.BRN:TL.BRNb;
    if(/^90[0-6]$/.test(key)&&e.L>=9&&f>0){
      // The public square/south elevations have punched windows, including the centre of
      // the 904 courtyard. The narrow stair strip is on a return, not every long face.
      if(e.L<20&&k===Math.floor(nb*.24)&&["900","903","905"].includes(key))return TL.GCL;
      return (S.ends&&nb>=5&&(k===0||k===nb-1))?TL.BTL_BLANK:TL.BTL;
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
          for(const u of [.10,width-.10])boxT(Tm,at(u,-.49),y,.19,fh,1.39,ry,TR.BE);
          boxT(Tm,at(width*.5,-.42),y-.07,width,.21,1.58,ry,TR.LG);
          boxT(Tm,at(width*.5,.32),y+.91,width-.22,.078,.076,ry,TR.DG);
          for(let pin=0;pin<=12;pin++)boxT(Tm,at(.13+(width-.26)*pin/12,.315),y+.13,.031,.80,.032,ry,TR.DG);
        }
        return -1;
      }
      return TL.GLOBAL;
    }
    if(key==="80-1"){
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
    if(markingFace&&e.i===markingFace.i&&f===nf-1&&Math.abs((k+.5)/nb-mark[2])*e.L<(mark[4]+e.L/nb)*.5){
      if(key==="104-1")return TL.STNb;
      if(key==="137-1")return TL.DGRb;
      return key==="946"?TL.WHITE_END:S.blank;
    }
    if(f===0&&tierBase!=null)return tierBase;
    if(f===0&&S.base!=null&&S.base!=="pil")return S.base;
    if(S.floorTile&&S.floorTile[f]!=null&&!altOn(e))return S.floorTile[f];
    let W=S.wall,Bk=S.blank;if(altOn(e)){W=S.alt.tile;Bk=S.alt.blank;}
    if(apartmentAxis){
      // Long balcony faces and pale end walls read differently in the university's photos.
      if(f<0)return TL.BEIb;
      const longFace=Math.abs(e.n[0]*apartmentAxis[0]+e.n[1]*apartmentAxis[1])>.8;
      if(longFace)return k%5===3 ? TL.BEI : TL.APS;
      return k===Math.floor(nb/2)&&f>0 ? TL.APW : TL.BEIb;
    }
    if(key==="918"){
      // 남북 두 복도 날개의 끝벽과 굽은 연결점은 밝은 석재로 마감된다.
      if(e.L<12)return k===Math.floor(nb/2)&&f>0?TL.STN:TL.STNb;
      return k===0||k===nb-1?TL.STNb:TL.DORM_TILE;
    }
    if(e.L<6)return Bk;
    if(key==="946"){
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
    nicemWindows(F,Tm,P0,Y0,fh,0,3,wings.cut);
    environmentDeck(F,Tm,b.p);
    nicemWindows(F,Tm,wings.upper,Y0,fh,3,4,wings.cut);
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
      if(Pn!==P){if(S.podRoof==="glass"){// 940: 포디움 위 유리 경사 지붕(바깥에서 안으로 3m 오름)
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
  else if(S.roof==="barrel"){flat(Tm,PT,yTop+0.25,TR.RF,0.86);ring(Tm,PT,0.1,yTop,yTop+0.6,TR.W,yTop+0.25);barrel(Tm,PT,yTop+0.5,S.roofT,S.roofRise);}
  else if(S.roof==="hip"){hipRoof(Tm,PT,yTop,0.7,Math.min(5,Math.sqrt(Math.abs(area(PT)))*0.25),1.6,S.roofT);}
  else{const cap=S.eave?S.eave.h:0.9;
    if(S.eave){ring(Tm,PT,S.eave.d,yTop,yTop+S.eave.h,S.eave.r,yTop+0.2);}else ring(Tm,PT,0.12,yTop,yTop+cap,S.cap,yTop+0.25);
    flat(Tm,PT,yTop+0.25,S.garden?TR.LG:S.roofT,0.86);}
  let top=yTop+(S.family?1.55:S.roof==="hip"?1.6:S.roof==="barrel"?.5+S.roofRise:(S.eave?S.eave.h:0.9));
  if(key==="905")graduateLink(F,Tm,b);
  if(photoEdge){
    if(key==="945"||key==="950")researchLobby(F,Tm,b,key,photoEdge,fh,nf,Y0);
    else if(key==="900")graduateNorthCourt(F,Tm,photoEdge,Y0,fh,nf);
    else graduateEntrance(F,Tm,b,key,photoEdge,nf,fh,Y0);
  }
  if(key==="933"||key==="934"){
    const end=surveyEdge(b.p,key==="933"?1:0);
    familyShelter(F,Tm,end,key);
    if(key==="933")familyShelter(F,Tm,surveyEdge(b.p,2),key);
  }
  if(key==="942"){
    const e=surveyEdge(b.p,6),face=streetFacade(F,Tm,e.a,e.c,e.n);
    b.walkThrough=(x,z,pad=0)=>{
      const [u,d]=facadeCoordinates(face.at,x,z);
      return u>e.L*.4+.55+pad&&u<e.L*.6-.55-pad&&d>-2.0+pad;
    };
  }
  if(key==="921"||key==="924")dormUtilityCage(F,Tm,surveyEdge(b.p,0),key);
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
  if(["126","905","906","921","922","924","941-1"].includes(key)){
    const mean=(a,c)=>[(a[0]+c[0])/2,(a[1]+c[1])/2];
    let edge=longestEdge(P0);
    if(dormPorch)edge=dormPorch;
    if(key==="905"||key==="906"){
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
      if(daycareOutline){
        const support=daycarePlayroom(F,Tm,P0,yTop);
        // The courtyard is open below the mapped roof.
        b.walkThrough=(x,z,pad=0)=>!pip(x,z,P0)&&Math.hypot(x-support[0],z-support[1])>.30+pad;
        daycareStreetWall(F,Tm,P0,Y0,fh);
        daycareCourtGlazing(F,Tm,P0,Y0,fh);
      }
      // The entrance court in the July 2026 road views is paved. A low masonry curb
      // and light steel fence follow the road, with a pedestrian gate between posts.
      const street=edgeFacing(daycareOutline||P0,[0,-1]),ax=(street.c[0]-street.a[0])/street.L,az=(street.c[1]-street.a[1])/street.L;
      const pt=(length,out)=>[street.a[0]+ax*length+street.n[0]*out,street.a[1]+az*length+street.n[1]*out];
      const cols=Math.ceil(street.L/1.3),ryStreet=Math.atan2(az,ax),panel=street.L/cols;
      const pavement=(length,out)=>{const q=pt(length,out),uv=trimUV(TR.LG,(length%1.25)/1.25,(out%1.25)/1.25);return [q[0],gh(...q)+.16,q[1],0,1,0,...uv,.86];};
      for(let i=0;i<cols;i++){
        const start=i*panel,end=start+panel;
        for(let row=0;row<6;row++)quad(Tm,pavement(start,row*1.25),pavement(end,row*1.25),pavement(end,(row+1)*1.25),pavement(start,(row+1)*1.25));
        const center=pt((start+end)/2,7),floor=gh(...center),f=(i+.5)/cols,gate=f>.31&&f<.44;
        if(!gate)boxT(Tm,center,floor-.14,panel+.01,.69,.23,ryStreet,TR.LG,.9);
        const low=floor+(gate?.18:.55),height=gate?1.12:.72;
        for(const h of [low,low+height-.04])boxT(Tm,center,h,panel,.043,.044,ryStreet,TR.DG);
        for(let j=0;j<6;j++)boxT(Tm,pt(start+panel*j/6,7),low,j?.018:.045,height,j?.018:.045,ryStreet,TR.DG);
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
      const stair=key==="926",w=key==="902"?Math.min(8,edge.L*0.5):Math.min(5.5,edge.L*0.58);
      for(let f=1;f<nf;f++){
        const u=stair&&f%2===1?0.5:0,y=Y0+fh*f;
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
      if(key==="943"&&j===1)continue;
      const bottom=gh(...pos(end,1.1))-.20,height=yTop+2.10-bottom;
      boxF(F,Tm,pos(end,.74),bottom,w,height,2.70,ry,TL.WHITE_END,TR.LG,fh);
      if(key==="942"){
        const along=pos(end-w*.5-2.55,1.2);
        for(let f=1;f<nf;f++){
          const y=Y0+f*fh;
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
    const le=longestEdge(P0),side=key==="926"?edgeFacing(P0,[(le.c[0]-le.a[0])/le.L,(le.c[1]-le.a[1])/le.L]):
      (()=>{const i=key==="923"?2:0,j=(i+1)%P0.length;return {a:P0[i],c:P0[j],n:outN(P0[i],P0[j],P0),L:lens[i]};})();
    const ux=(side.c[0]-side.a[0])/side.L,uz=(side.c[1]-side.a[1])/side.L,angle=Math.atan2(uz,ux);
    const at=(u,d)=>[(side.a[0]+side.c[0])/2+ux*u+side.n[0]*d,(side.a[1]+side.c[1])/2+uz*u+side.n[1]*d];
    const half=Math.min(2.5,side.L*.29),w=1.20;
    // Roadside images show the stair tight to one corner, beside the utility enclosure.
    const offset=key==="921"?-side.L*.25:key==="924"?side.L*.21:0;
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
  if(/^92[1-6]$/.test(key)){
    // 긴 생활동의 밝은 합성 패널 창대가 벽돌 벽기둥 뒤로 물려 있다.
    for(let i=0;i<P0.length;i++){
      const a=P0[i],c=P0[(i+1)%P0.length],length=lens[i];
      if(length<20)continue;
      const n=outN(a,c,P0),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
      const bays=Math.max(3,Math.round(length/BAYM));
      for(let j=1;j<bays;j++){
        const t=j/bays,q=[a[0]+(c[0]-a[0])*t+n[0]*.18,a[1]+(c[1]-a[1])*t+n[1]*.18];
        const overDoor=dormPorch&&i===dormPorch.i&&j===Math.floor((bays-2)/2)+1;
        const bottom=overDoor?Y0+fh:gh(...q)-.12;
        boxF(F,Tm,q,bottom,.64,yTop-bottom,.55,ry,TL.DRKb,TR.BR,fh);
      }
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
          // The white floor fascia sits close to the glazing. It continues over
          // the brick pier and stops at the stair shaft (SNU map photos 208–211).
          const at=(u,d)=>[x+Math.cos(ry)*u+n[0]*d,z+Math.sin(ry)*u+n[1]*d];
          for(let f=1;f<=nf;f++)boxT(Tm,at(0,.02),Y0+f*fh-.12,L/nb,.21,.18,ry,TR.W);
          // Equipment is visible on the sunny frontage of 932 and in the lane
          // west of 934. Individual floor and bay positions are approximate.
          const hasUnits=(key==="932"&&n[1]>.7)||(key==="934"&&n[0]<-.7);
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
          boxT(Tm,q,yTop+.17,2.84,2.96,3.61,ry,TR.W,.99);top=Math.max(top,yTop+3.13);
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
  if(S.kit&&S.roof!=="hip"&&area0>150){const le=longestEdge(PT);const ry=Math.atan2(le.c[1]-le.a[1],le.c[0]-le.a[0]);let cx=0,cz=0;for(const v of PT){cx+=v[0];cz+=v[1];}cx/=PT.length;cz/=PT.length;
    if(pip(cx,cz,PT)&&edgeDist(cx,cz,PT)>4){const w=clamp(Math.sqrt(area0)*0.22,4,9);boxT(Tm,[cx,cz],yTop+0.25,w,3.2,w*0.7,ry,TR.W,0.97);boxT(Tm,[cx,cz],yTop+3.45,w+0.3,0.25,w*0.7+0.3,ry,TR.LG,1);top=Math.max(top,yTop+3.7);
      for(let k=0;k<4;k++){const t=0.2+k*0.18;const q=[le.a[0]+(le.c[0]-le.a[0])*t-le.n[0]*2.4,le.a[1]+(le.c[1]-le.a[1])*t-le.n[1]*2.4];if(pip(q[0],q[1],PT)&&edgeDist(q[0],q[1],PT)>1.2)boxT(Tm,q,yTop+0.25,1.3,1.1,0.9,ry,TR.LG,0.85);}}}
  // 유리 계단실: 가장 긴 변 가운데에서 0.8m 내밀고 지붕 위 한 층
  if(S.stair!=null){const le=longestEdge(P0);const t=S.stairAt||0.5;const m=[le.a[0]+(le.c[0]-le.a[0])*t+le.n[0]*0.4,le.a[1]+(le.c[1]-le.a[1])*t+le.n[1]*0.4];const ry=Math.atan2(le.c[1]-le.a[1],le.c[0]-le.a[0]);
    const g0=Math.min(gh(m[0]+le.n[0],m[1]+le.n[1]),Y0)-0.5;const h=yTop+3.4-g0;boxF(F,Tm,m,g0,4.4,h,1.6,ry,S.stair,TR.W,fh);top=Math.max(top,yTop+3.75);}
  // 원통
  if(S.cyl){const k=S.cyl.corner%P0.length;const v=P0[k];let cx=0,cz=0;for(const q of P0){cx+=q[0];cz+=q[1];}cx/=P0.length;cz/=P0.length;const dx=v[0]-cx,dz=v[1]-cz,dl=Math.hypot(dx,dz)||1;
    const c=[v[0]-dx/dl*S.cyl.r*0.35,v[1]-dz/dl*S.cyl.r*0.35];const g0=Math.min(gh(c[0],c[1]),Y0)-0.5;cylinder(F,Tm,c,S.cyl.r,g0,yTop+(S.cyl.up||0)*fh,S.cyl.tile,TR.W);if(key==="105"){
      const circ=Array.from({length:24},(_,i)=>[c[0]+S.cyl.r*Math.cos(i*Math.PI/12),c[1]+S.cyl.r*Math.sin(i*Math.PI/12)]);
      for(let floor=1;floor<nf+S.cyl.up;floor++)ring(Tm,circ,.16,Y0+floor*fh-.17,Y0+floor*fh+.14,TR.LG);
    }
    top=Math.max(top,yTop+(S.cyl.up||0)*fh+0.35);}
  if(genetics)top=Math.max(top,geneticsAnnex(F,Tm,b,genetics));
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
    if(key==="925"){
      const point=[m[0]+le.n[0]*d,m[1]+le.n[1]*d];
      facadeLettering(F,key,point,le.n,Y0+3.17);
    }
    for(const s of [-1,1]){const p=[m[0]+le.n[0]*(d-0.3)+Math.cos(ry)*s*(w/2-0.3),m[1]+le.n[1]*(d-0.3)+Math.sin(ry)*s*(w/2-0.3)];const g0=gh(p[0],p[1]);boxT(Tm,p,g0-0.2,0.25,Y0+3.2-g0+0.2,0.25,ry,TR.LG,0.95);}}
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
  // 새 거리뷰에서 132동 진입 차양과 135동 남쪽 박공 앞의 유리 승강탑을 확인했다.
  if(key==="132"||key==="135"){
    const e=edgeFacing(P0,key==="132"?[.66,.75]:[0,1]);
    const angle=Math.atan2(e.c[1]-e.a[1],e.c[0]-e.a[0]);
    const point=(t,d)=>[e.a[0]+(e.c[0]-e.a[0])*t+d*e.n[0],e.a[1]+(e.c[1]-e.a[1])*t+d*e.n[1]];
    if(key==="132"){
      const w=Math.min(10.4,e.L*.58),depth=3.75,ground=gh(...point(.53,depth-.4)),lip=Y0+3.48;
      boxT(Tm,point(.53,depth/2),lip,w,.32,depth,angle,TR.BE,1);
      boxT(Tm,point(.53,depth/2),lip+.34,w+.12,.42,depth+.16,angle,TR.RB,1);
      for(const t of [.53-w*.39/e.L,.53+w*.39/e.L])boxT(Tm,point(t,depth-.40),ground-.16,.37,Math.max(.12,lip-ground+.16),.42,angle,TR.RB,1);
    }else{
      const c=point(.48,1.0),lo=gh(...point(.48,2.8))-.12,hi=yTop+1.62;
      const shaftW=Math.min(3.45,e.L*.24),depth=3.30;
      boxF(F,Tm,c,lo,shaftW,hi-lo,depth,angle,TL.GCL,TR.LG,fh);
      for(const t of [-1,1])for(const d of [1-depth/2,1+depth/2])boxT(Tm,point(.48+t*shaftW*.5/e.L,d),lo,.16,hi-lo,.16,angle,TR.LG,1);
      top=Math.max(top,hi+.35);
    }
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
  if(key==="80-1")top=companionHospital(F,Tm,P0,Y0,yTop,fh);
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
  return yield* installSouth(b,key,S,F,Tm,MF,MFd,MT,gmin,top,FMIN,nW);
}
function* installSouth(b,key,S,F,Tm,MF,MFd,MT,gmin,top,FMIN,nW){
  const nf=S.fl,fh=S.fh;
  const groups=[[F,0],[Tm,1]],materials=[S.dorm?MFd:MF,MT];
  if(F.letters){groups.push([F.letters,2]);materials.push(labels.material);}
  const geo=toGeo(groups);
  yield* FacadeInstances.prepareSurface(geo,materials[0]);
  const m=b.mesh;if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near!==m.geometry&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far!==m.geometry&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=materials;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.zoneSouth=key;m.updateMatrixWorld(true);
  if(S.floorSource)b.floorSource=S.floorSource;
  b.fl=nf;b.h=S.registeredHeight??nf*fh;b.ground=gmin;b.top=top;b.H=top-gmin;if(b.labelS)b.labelS.position.y=b.top+5;
  windows.bind(m,[b],G.scene,m);windowBuilding=null;
  return {key,dong:b.dong||"",fl:nf,low:-FMIN,walls:nW,tris:geo.index.count/3};}

/* ───────── 후문 수위실(144): 청기와 팔작지붕, 흰 기둥 넷, 아래 붉은 벽돌 + 창, '안내' 띠 ───────── */
function guardHouse(MF,MT){const LM=window.Landmarks2,s=LM&&LM.guardSpot;if(!s)return null;
  const F=Acc(),Tm=Acc();const c=[s.x,s.z],ry=s.ry,y=gh(s.x,s.z);const cs=Math.cos(ry),sn=Math.sin(ry);const L=(u,v)=>[c[0]+u*cs-v*sn,c[1]+u*sn+v*cs];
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

function* build(){
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const SZ=MOBILE?512:1024;const fa=yield* facadeAtlas(SZ);yield;labels=labelAtlas();
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const mk=()=>{const m=new T.MeshStandardMaterial({color:"#ffffff",map:fa.map,roughness:1,metalness:1,roughnessMap:fa.rmt,metalnessMap:fa.rmt,vertexColors:true,emissive:0xffffff,emissiveMap:fa.em,emissiveIntensity:0,envMapIntensity:0.85});if(env())m.envMap=env();return m;};
  const MF=mk(),MFd=mk();
  const MT=new T.MeshLambertMaterial({color:"#ffffff",map:yield* trimAtlas(MOBILE?128:256),vertexColors:true});
  if(window.NightLights&&NightLights.patch){try{NightLights.patch(MF,{kind:"lab",cells:[1,1],base:1,seed:31});NightLights.patch(MFd,{kind:"dorm",cells:[1,1],base:1,seed:57});}catch(e){}}
  window.Render?.prepareProbeGlazing?.(MF);
  window.Render?.prepareProbeGlazing?.(MFd);
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){for(const m of [MF,MFd]){m.envMap=em;m.needsUpdate=true;}}});
  const done=[];const miss=[];
  const tick=()=>{try{windows.update(G,MOBILE);const e=nightK(G)*1.15;MF.emissiveIntensity=e;MFd.emissiveIntensity=e;}catch(err){console.warn("[ZoneSouth]",err);}};
  setInterval(tick,300);API.windows=windows.stats;
  const targets=G.B.filter(b=>API.owns(b)).sort((a,b)=>
    Math.hypot(a.c[0]-G.P.x,a.c[1]-G.P.z)-Math.hypot(b.c[0]-G.P.x,b.c[1]-G.P.z));
  for(const b of targets){
    const key=keyOf(b);
    try{const r=yield* buildOne(b,key,MF,MFd,MT);if(r)done.push(r);else miss.push(key);}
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
    const go=()=>window.FacadeInstances.buildZone("ZoneSouth",build(),API);
    if(window.Roads&&!Roads.ready&&n<400)return setTimeout(()=>wait(n+1),100);go();}
  else if(n<1500)setTimeout(()=>wait(n+1),100);})(0);
})();
