/* 관악 랜드마크, 조형물, 조경 (landmarks.js) — 랜드마크, 조형물 스레드, 2026-11-29
   건물 '밖'만 맡는다: 총장잔디, 아크로폴리스, 중앙도서관 앞 계단, 원형 광장, 자하연(분수, 오작교 터), 정문 광장,
   정문 예술 공원 조형물, 4·19 기념탑, 버들골, 공대폭포, 6·15 기념공원, 박물관 표석, 관악산공원 입구 시계, 분수,
   그리고 캠퍼스 전체 OSM 계단(highway=steps)을 실제 계단 모양으로.
   - 위치, 모양: campus.json(OSM→미터 좌표, © OpenStreetMap contributors, ODbL). 지형 높이는 바닥 메시와 같은 삼각형 보간(gH).
   - 출처(한 줄씩, 각 정의의 src에도 있음):
, 행정관 앞 잔디광장: 서울대뉴스 2022-12-27 https://www.snu.ac.kr/snunow/snu_story?bbsidx=139295&md=v 및 서울대 사진갤러리 2025-06-13 https://photosnu.snu.ac.kr/photo/view/3881, 잔디 경계: OSM leisure=park
, 자하연 뜻 '자줏빛 노을이 비치는 연못', 정문 ㄱㅅㄷ, 2006 은회색, 밤새 조명, 민주화의 길 1.2km, 기념비 19기: 서울대 가이드북 2019(snu.ac.kr PDF)
, 4·19 기념탑이 규장각 인근, 민주화의 길 시작점: 주간경향 2009-11-04 / 약 900평 기념공원, 탑, 추모비 3기: 서울신문 1999-04-17
, 자하연 분수 2곳, 관악산공원 입구 4면 기둥 시계, 장식 분수, 정문 광장 보행 면, 원형 광장, 공대폭포, 6·15 기념공원, 정문 예술 공원: OSM 태그
, 박물관 표석(자연석 세로 글씨, 소나무, 검은 가로등): 위키미디어 공용 "Seoul National University Museum building and stele.jpg" (EllalineSeoul, CC0)
, 아크로폴리스 광장 이름: 서울신문 1997-04-26 기사 / 위치: 행정관, 중앙도서관, 학생회관 사이 OSM steps
   - 예술 작품, 기념탑은 정확히 복제하지 않는다. 크기, 재질, 대략적 형태만 암시. 정문 예술 공원 조형물 셋은 실제 작품과 무관한 추상 조형.
   - 거리뷰, 지도 3D를 본뜨지 않음. 모두 코드로 만든 도형(외부 모델, 힉스필드 사용 0).
   성능과 API 설명은 project/memory/gwanak-landmarks.md. ?lm=0으로 끈다.
   계절은 tour.js의 지정값과 게임 날짜 순으로 확인한다.
*/
(function(){
"use strict";
/* 잔디광장 서쪽 회랑(center-grounds.js 가 그림)의 자리와 높이. 카카오 로드뷰 2026-08(1213022621, 622, 624): 셔틀 도로보다
   약 4.1m 높은 다리 같은 지붕판이 광장 바닥과 이어지고 그 아래가 뚫린 보행 회랑이다. 가운데(s 31~68)는 지붕판이 좁고, 그 뒤가 트여
   넓은 돌계단 둘과 그 사이 비탈 화단이 광장으로 오른다. 양쪽은 안쪽 깊이(d 15)에 벽과 유리가 있다.
   s: 셔틀 도로를 따라 남서에서 북동(m), d: 도로 가운데에서 광장 쪽(m). 도로 고르기(RoadSmoothPads)로 뒤 땅을 지붕 높이에 맞춘다. */
if(!/[?&]center=0/.test(location.search)){
  const o=[-109.7,159.6],e=[.7043,-.7099],n=[.7099,.7043],at=(s,d)=>[o[0]+e[0]*s+n[0]*d,o[1]+e[1]*s+n[1]*d];
  const sd=(x,z)=>{const a=x-o[0],b=z-o[1];return [a*e[0]+b*e[1],a*n[0]+b*n[1]];};
  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  // 고르기를 마친 셔틀 도로의 높이(게임에서 잰 값). 땅을 고르기 전에 쓰여 높이 자료로는 구할 수 없다
  const ROAD=[[0,40.45],[28,40.41],[50,40.35],[60,40.26],[68,40.06],[75,39.73],[85,39.26],[95,38.73],[106,38.15]];
  const road=s=>{let k=1;while(k<ROAD.length-1&&ROAD[k][0]<s)k++;const [a,p]=ROAD[k-1],[b,q]=ROAD[k];return p+(q-p)*Math.max(0,Math.min(1,(s-a)/(b-a)));};
  const deck=s=>road(s)+4.1,FOOT=12.2,TOP=20.2,N=25,stairs=[[31.4,39.9],[62.8,68]],open=[30.6,69];
  const flight=(s,k)=>road(s)+.15+(deck(s)-.1-road(s)-.15)*k/N;// 계단 k 단의 윗면
  const inStair=(s,pad=0)=>stairs.find(([a,b])=>s>a-pad&&s<b+pad);
  // 계단 위에 선 사람의 발 높이
  const step=(x,z)=>{const [s,d]=sd(x,z);if(d<FOOT||d>TOP||!inStair(s))return;const [a,b]=inStair(s);return flight((a+b)/2,Math.min(N,Math.floor((d-FOOT)/(TOP-FOOT)*N)+1));};
  window.CommonsPad={at,sd,road,deck,flight,step,e,n,s0:9,s1:102,foot:FOOT,top:TOP,steps:N,stairs,open,covers:(x,z)=>{const [s,d]=sd(x,z);return s>5&&s<105&&d>3.9&&d<21;}};
  const add=(a,b,d0,levelFn)=>(window.RoadSmoothPads=window.RoadSmoothPads||[]).push({name:"commons-"+a,edge:.4,level:44,poly:[at(a,d0),at(b,d0),at(b,38),at(a,38)],levelFn});
  const lawn=(s,d,base,from)=>base+Math.max(0,deck(s)-.12-base)*(1-ease((d-from)/17));
  const ground=(x,z)=>window.__g?.hAt?.(x,z);
  // 벽 뒤 광장: 지붕판이 덮는 d 20 까지는 그대로 두고 그 뒤를 올린다(돋운 땅은 다각형 밖 2m 까지 번진다)
  for(const [a,b] of [[13,28],[71.5,99]])add(a,b,19.2,(x,z,level)=>{const g=ground(x,z);if(g==null)return level;const [s,d]=sd(x,z);return lawn(s,d,g,20.4);});
  // 트인 가운데: 계단 밑은 계단보다 조금 낮게, 그 사이는 화단 비탈로
  add(open[0]+.6,open[1]-.6,13.2,(x,z,level)=>{const g=ground(x,z);if(g==null)return level;const [s,d]=sd(x,z),low=road(s)+.12;
    if(d>TOP+.3)return lawn(s,d,g,TOP+.4);if(d<FOOT)return Math.min(g,low);
    return Math.min(deck(s)-.12,inStair(s,.8)?low+Math.max(0,d-FOOT-.55)*(deck(s)-.45-low)/(TOP-FOOT):low+Math.max(0,d-FOOT-.7)*.62);});
}
const QS=new URLSearchParams(location.search);const OFF=QS.get("lm")==="0";

/* ───────── 랜드마크 정의 (좌표는 campus.json 기준 미터: x 동쪽, z 남쪽) ───────── */
const DEFS=[
 {id:"chongjang",name:"잔디광장",x:-45,z:160,tour:"chongjang",vis:380,
  desc:"2022년에 다시 열린 행정관 앞 잔디광장. 행정관 쪽에 계단식 수경시설과 앉아서 쉴 수 있는 화단이 있다.",
  src:"서울대뉴스 2022-12-27, 서울대학교 사진갤러리 2025-06-13"},
 {id:"formerpool",name:"옛 관악풀장 쉼터",x:360,z:963,vis:180,
  desc:"유전공학연구소 인근의 옛 수영장. 벽 일부를 남기고 바닥에 포석을 깔아 쉬어 가는 공간이 되었다.",
  src:"서울대학교 자연과학대학 2024, 총동창신문 제562호 현장 사진"},
 {id:"acro",name:"아크로폴리스 광장",x:45,z:262,tour:"acro",vis:340,
  desc:"행정관, 중앙도서관, 학생회관 사이의 계단 광장. 오래도록 모임과 공연, 대자보의 무대였다.",
  src:"이름 서울신문 1997-04-26, 위치 OSM 건물 윤곽과 highway=steps"},
 {id:"libsteps",name:"중앙도서관 앞 계단",x:53,z:257,vis:340,
  desc:"행정관에서 중앙도서관으로 오르는 넓은 돌계단 두 줄. 시험 기간 아침이면 자리 잡으러 뛰는 발소리가 난다.",
  src:"OSM highway=steps 두 줄(각 약 40m)"},
 {id:"circle",name:"원형 광장",x:51,z:355,vis:300,
  desc:"중앙도서관 남쪽 계단길 위의 작은 원형 광장.",src:"OSM leisure=park name=원형 광장"},
 {id:"jaha",name:"자하연",x:95,z:150,tour:"jaha",vis:340,
  desc:"'자줏빛 노을이 비치는 연못'. 인문대 1동 바로 옆 연못으로 분수 두 개가 솟는다. 겨울엔 꽁꽁 언다.",
  src:"이름 뜻 서울대 가이드북 2019, 면 OSM natural=water, 분수 OSM amenity=fountain 2곳"},
 {id:"ojak",name:"자하연 오작교 터",x:79,z:142,tour:"ojak",vis:300,
  desc:"2000년대 초까지 자하연에 놓였던 작은 다리 '오작교'의 터. 정확한 자리는 알려져 있지 않아 표지는 대략의 위치다.",
  src:"tour.js 오작교 항목(SNU 뉴스 2026 예술주간), 표지 위치는 추정"},
 {id:"gateplaza",name:"정문 광장",x:-228,z:-468,tour:"gate",vis:380,
  desc:"'샤' 정문 아래 보행 광장. 정문은 ㄱ, ㅅ, ㄷ을 겹친 열쇠 모양이고, 2006년 개나리색에서 은회색으로 바뀌며 밤새 조명이 켜진다.",
  src:"보행 면 OSM highway=pedestrian, 정문 설명 서울대 가이드북 2019"},
 {id:"artpark",name:"정문 예술 공원",x:-165,z:-470,vis:360,
  desc:"정문 옆 잔디 공원. 게임 속 조형물 셋(스테인리스 고리, 쌓은 돌, 청동 물결)은 실제 작품을 본뜨지 않은 추상 조형이다.",
  src:"OSM leisure=park name=서울대 정문 예술 공원, 조형물은 게임용 창작"},
 {id:"m419",name:"4·19 학생혁명 기념탑",x:-123,z:-9,vis:360,
  desc:"4·19 혁명 때 희생된 학생들을 기리는 탑과 추모비가 있는 기념공원. 민주화 운동 희생자 기념비를 잇는 1.2km '민주화의 길'이 이곳에서 시작한다.",
  src:"규장각 인근, 민주화의 길 시작점 주간경향 2009-11-04, 약 900평 공원, 탑, 추모비 서울신문 1999-04-17, 1.2km 서울대 가이드북 2019, 탑 모양은 대략적 암시"},
 {id:"budle",name:"버들골",x:440,z:430,tour:"budle",vis:480,
  desc:"캠퍼스 동쪽의 넓은 잔디 언덕. 날 좋은 날엔 돗자리가 깔리고 축제 때는 풍산마당에 무대가 선다.",
  src:"OSM leisure=park name=버들골"},
 {id:"fall",name:"공대폭포",x:172,z:918,tour:"fall",vis:360,
  desc:"공대 뒤편에서 관악산 계곡물이 돌로 쌓은 벽을 타고 웅덩이로 떨어진다. 비가 오면 물줄기가 굵어진다.",
  src:"물가 윤곽은 OpenStreetMap, 석축과 낙수구는 서울대 총동창신문 2017년 7월 현장 사진 참고"},
 {id:"park615",name:"6·15 남북공동선언 기념공원",x:-141,z:713,vis:300,
  desc:"공대 입구 쪽의 작은 기념공원. 표지석은 게임용 안내 표지다.",
  src:"OSM leisure=park name=615 남북공동선언 기념공원"},
 {id:"museumstone",name:"박물관 표석",x:64.4,z:-292.1,vis:300,
  desc:"박물관(70동) 앞 자연석 표석. 세로로 '서울大學校博物館'이 새겨져 있고 소나무와 검은 가로등이 곁에 있다.",
  src:"위키미디어 공용 'Seoul National University Museum building and stele.jpg' (EllalineSeoul, CC0)"},
 {id:"mtgate",name:"관악산공원 입구 시계, 분수",x:-428,z:-702,tour:"valley",vis:340,
  desc:"관악산공원으로 들어가는 길목. 네 면 아날로그 기둥 시계와 장식 분수가 등산객을 맞는다.",
  src:"OSM amenity=clock(4면, 기둥형), amenity=fountain(decorative)"}
];
const byId=id=>DEFS.find(d=>d.id===id);
const API=window.Landmarks={
  list:()=>DEFS.map(d=>({id:d.id,name:d.name,x:d.x,z:d.z,desc:d.desc,src:d.src,tour:d.tour||null})),
  get:id=>{const d=byId(id);return d?{id:d.id,name:d.name,x:d.x,z:d.z,desc:d.desc,src:d.src,tour:d.tour||null}:null;},
  focus:id=>API.get(id),ready:false,off:OFF,stats:{},
  // 지금 보이는 랜드마크 글씨판이 (x,z) 에서 r m 안에 있나: tour.js 명소 글씨판이 같은 자리에 겹쳐 뜨지 않게(랜드마크 판 우선)
  labelNear:(x,z,r)=>{try{for(const st of (API._dbg&&API._dbg.LMS)||[])if(st.label&&st.label.visible&&Math.hypot(st.label.position.x-x,st.label.position.z-z)<r)return true;}catch(_){}return false;}};
if(OFF){console.log("[LANDMARKS] off (?lm=0)");return;}

// 개장 후 앞마당은 좁은 보행 계단과 캐스케이드로 나뉜다. 계단과 난간이 같은 기준을 쓴다.
API.lawnStairWidth=(a,b)=>{
  const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
  const dx=mx-21.1,dz=mz-144.4,u=(-70*dx+67.5*dz)/97.24,v=(67.5*dx+70*dz)/97.24;
  if(Math.abs(v-23)>2)return null;
  if(Math.abs(u-71.35)<1.2)return 0;
  return Math.abs(u-40.2)<1.2?(window.CommonsPad?0:2.8):null;
};

// At 220 the west end of the mapped stair coincides with the paved parking
// aisle. Use the same remaining flight and width for the treads and handrails.
API.lectureStair=(a,b)=>{
  if(Math.hypot(a[0]-225.4,a[1]+161.4)>.25||Math.hypot(b[0]-261.4,b[1]+157.4)>.25)return null;
  return {start:[250.7,-158.59],width:2.1};
};
// A mapped flight can continue through a building. At a façade retain the
// approach on each outdoor end instead of dropping the entire segment.
// 지도의 계단 선은 찻길 가운데 점까지 이어진다. 계단과 난간은 길 가장자리에서 끝낸다.
function offRoad(a,b){
  const R=window.Roads,L=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(!R?.isRoad||!R.ready||R.off||L<1.5||API.acroStair(a,b)||API.lectureStair(a,b)||API.lawnStairWidth(a,b)!=null||R.animalStairFor?.(a,b)||window.EngTowers?.ownsStair?.(a,b)||window.LibStair?.owns?.(a,b))return [a,b];
  const at=t=>[a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L],on=t=>R.isRoad(...at(t));
  let lo=0,hi=L;
  if(on(0)){while(lo<L&&on(lo))lo+=.25;lo=Math.min(L,lo+.15);}
  if(on(L)){while(hi>lo&&on(hi))hi-=.25;hi-=.15;}
  if(lo===0&&hi===L)return [a,b];
  return hi-lo<1.2?null:[at(lo),at(hi)];
}
API.exteriorStairRuns=(points,buildingAt)=>{
  const runs=[];
  for(let k=1;k<points.length;k++){
    const a=points[k-1],b=points[k],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(!buildingAt(...mid,0)){
      // The 11 m flight below 76 joins two road centrelines. End both
      // the stairs and their rails 3.93 m inside each junction.
      const lo=a[0]<b[0]?a:b,hi=lo===a?b:a;
      if(lo[0]===396&&lo[1]===168.7&&hi[0]===404&&hi[1]===154.4){
        const inset=(p,q)=>[p[0]+.24*(q[0]-p[0]),p[1]+.24*(q[1]-p[1])];
        runs.push([inset(a,b),inset(b,a)]);
      }else{const run=offRoad(a,b);if(run)runs.push(run);}
      continue;
    }
    if(window.EngTowers?.ownsStair?.(a,b)||window.LibStair?.owns?.(a,b))continue;
    for(const end of [a,b]){
      if(buildingAt(...end,0))continue;
      let open=end,inside=mid;
      for(let j=0;j<12;j++){
        const m=[(open[0]+inside[0])/2,(open[1]+inside[1])/2];
        if(buildingAt(...m,0))inside=m;else open=m;
      }
      runs.push(end===a?[end,open]:[open,end]);
    }
  }
  return runs;
};
// Ordinary mapped steps follow the local ground including intermediate ridges. Both the tread
// builder and its railings consume this profile. Do not extrapolate one end-to-end rise.
// Preserve the original segment identity before sorting its ends by height.
const stairCells=new Map(),profiledStarts=new WeakSet();
API.hasStairProfile=p=>profiledStarts.has(p);
API.stairFloor=(x,z)=>{
  const commons=window.CommonsPad?.step(x,z);if(commons!=null)return commons;
  const nearby=stairCells.get(Math.floor(x/16)+","+Math.floor(z/16));if(!nearby)return;
  let floor;
  for(const f of nearby){
    const dx=x-f.ax,dz=z-f.az,t=dx*f.ux+dz*f.uz,across=-dx*f.uz+dz*f.ux;
    // Converting the mapped endpoint to flight coordinates can round past
    // the last riser. Do not fall back to the old ramp at just that point.
    const eps=f.breaks?1e-5:0;
    if(t< -eps||t>f.length+eps||Math.abs(across)>f.half+eps)continue;
    const h=f.height(t,across);
    floor=floor==null?h:Math.max(floor,h);
  }
  return floor;
};
// Two centre lines from OSM. The SNU Commons brief shows five flights,
// four broad landings and a planted median. Width and runs are estimates.
const ACRO_WIDTH=18;
function acroRows(a,length,ux,uz,half,count,ground,paving){
  const level=(t,w)=>{
    const x=a[0]+t*ux-w*uz,z=a[1]+t*uz+w*ux;
    return Math.max(ground(x,z)+.035,paving?.(x,z)??-Infinity);
  };
  const start=[-half,-half/2,0,half/2,half].map(w=>level(0,w));
  const clearance=(t,row)=>{
    let y=-Infinity;
    for(let j=0;j<=24;j++){
      const i=Math.min(3,Math.floor(j/6)),f=j/6-i;
      const low=row?row[i]*(1-f)+row[i+1]*f:0;
      y=Math.max(y,level(t,(j/12-1)*half)-low);
    }
    return y;
  };
  // Keep a slight crossfall where the lower promenade meets the first
  // riser. Level the rest, including the approach to the colonnade.
  const top=clearance(length)+.066;
  const n=count||Math.max(32,Math.ceil((top-Math.min(...start))/.15));
  const breaks=[0];
  // The right approach reaches its upper landing before the left.
  // Distribute the climb over the five flights and keep each rest clear.
  const right=a[0]<40;
  const layout=right?[[0,.087,.207,.166],[.207,.287,.348,.32],[.348,.495,.567,.56],
    [.567,.72,.772,.87],[.772,1,1,1]]:[[0,.076,.207,.129],[.207,.288,.348,.25],
    [.348,.495,.567,.44],[.567,.704,.772,.61],[.772,1,1,1]];
  for(const [first,last,end,share] of layout){
    const need=Math.ceil((clearance(length*end,start)+.072)/.16);
    const target=count?Math.round(n*share):Math.min(n,Math.max(need,Math.round(n*share)));
    const steps=target-breaks.length+1;
    for(let j=1;j<steps;j++)breaks.push(length*(first+j*(last-first)/steps));
    if(steps>0)breaks.push(length*end);
  }
  const rows=[];
  for(let k=0;k<n;k++){
    const lo=breaks[k],hi=breaks[k+1];
    const row=start.map(y=>y+(top-y)*(k+1)/n);
    const lift=Math.max(0,Math.max(clearance(lo,row),clearance((lo+hi)/2,row),clearance(hi,row))+.054);
    rows.push(row.map(y=>y+lift));
  }
  // Do not bury treads when the DEM rises across a landing. Spread the
  // rise across adjoining steps and preserve the mapped span.
  for(let k=n-2;k>=0;k--)for(let j=0;j<5;j++)
    rows[k][j]=Math.max(rows[k][j],rows[k+1][j]-.166);
  for(let k=1;k<n;k++)for(let j=0;j<5;j++)
    rows[k][j]=Math.max(rows[k][j],rows[k-1][j]);
  return {rows,breaks};
}
const ACRO_FLIGHTS=[[[28.6,253.3],[58.2,281.9]],[[50.8,233.1],[77,261.5]]];
API.acroStair=(a,b)=>ACRO_FLIGHTS.some(([p,q])=>
  (Math.hypot(a[0]-p[0],a[1]-p[1])<.5&&Math.hypot(b[0]-q[0],b[1]-q[1])<.5)||
  (Math.hypot(a[0]-q[0],a[1]-q[1])<.5&&Math.hypot(b[0]-p[0],b[1]-p[1])<.5));
API.acroWidth=(a,b)=>API.acroStair(a,b)?ACRO_WIDTH:null;
// 땅을 덮는 가장 낮은 고른 비탈. 이미 완만한 계단이면 null(땅을 따라간다)
function evenFlight(a,length,ux,uz,half,ground){
  const m=Math.max(4,Math.ceil(length/.3)),st=length/m,h=new Float64Array(m+1);let steep=0;
  for(let i=0;i<=m;i++){const t=i*st;h[i]=Math.max(...[-half,0,half].map(w=>ground(a[0]+t*ux-w*uz,a[1]+t*uz+w*ux)));if(i>2)steep=Math.max(steep,Math.abs(h[i]-h[i-3])/(3*st));}
  const fine=Math.ceil(length/Math.max(.24,.17/Math.max(.01,steep)));// 가장 급한 곳에서도 한 단이 17cm 안팎
  if(steep<=.62)return steep>.2?{n:fine}:null;
  // 낮은 쪽 끝에서 땅에 닿으려면 필요한 기울기
  const low=h[0]<h[m]?0:m;let s=.62;
  for(let i=0;i<=m;i++){const far=Math.abs(i-low)*st;if(far>.5)s=Math.max(s,(h[i]-h[low])/far);}
  if(s>=steep*.97)return {n:fine};
  for(let i=1;i<=m;i++)h[i]=Math.max(h[i],h[i-1]-s*st);
  for(let i=m-1;i>=0;i--)h[i]=Math.max(h[i],h[i+1]-s*st);
  API.evenFlights=(API.evenFlights||0)+1;
  return {n:Math.ceil(length/Math.max(.24,Math.min(.3,.17/s))),at:t=>{const p=Math.max(0,Math.min(m,t/st)),i=Math.min(m-1,Math.floor(p));return h[i]+(h[i+1]-h[i])*(p-i);}};
}
API.profileForSteps=(a,b,width,count,ground,paving)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,half=width/2;
  // The DEM does not resolve each riser. Use the mapped count when present, otherwise
  // limit the typical run on steeper flights and let shallow paths have wider landings.
  let climb=0,last=ground(...a);
  for(let k=1,n=Math.ceil(length/1.5);k<=n;k++){
    const h=ground(a[0]+dx*k/n,a[1]+dz*k/n);climb+=Math.abs(h-last);last=h;
  }
  const plaza=API.acroStair(a,b)?acroRows(a,length,ux,uz,half,count,ground,paving):null;
  // 지도에 적힌 단 수가 너무 적으면(한 단이 20cm 를 넘으면) 실제 계단처럼 17cm 안팎이 되도록 나눈다. 디딤판은 24cm 아래로 줄이지 않는다.
  const rise=Math.abs(ground(...b)-ground(...a));if(count&&rise/count>.2)count=Math.max(count,Math.min(Math.floor(length/.24),Math.ceil(rise/.17)));
  // 비탈이 한곳에서 급히 꺼지면 단이 땅을 그대로 따라가지 않고, 윗마당 끝에서부터 고른 기울기(되도록 32도 안)로 내려간다.
  const even=plaza||length<2?null:evenFlight(a,length,ux,uz,half,ground);
  const n=even?.at?Math.max(count||0,even.n):plaza?.rows.length||count||Math.max(even?.n||0,2,Math.min(Math.ceil(length/.28),Math.max(Math.ceil(length/1.3),Math.round(climb/.15))));
  const d=length/n,rows=plaza?.rows||[],breaks=plaza?.breaks;
  const level=(t,w)=>ground(a[0]+t*ux-w*uz,a[1]+t*uz+w*ux);
  if(even?.at)for(let k=0;k<n;k++){const y=Math.max(even.at(k*d),even.at((k+1)*d))+.025;rows.push([y,y,y]);}
  else if(!plaza)for(let k=0;k<n;k++){
    const lo=k*d,hi=(k+1)*d;
    rows.push([-half,0,half].map(w=>Math.max(level(lo,w),level((lo+hi)/2,w),level(hi,w))+.025));
  }
  const height=(t,w=0)=>{
    const next=breaks?.findIndex(v=>v>t);
    const k=breaks?(next===-1?n-1:Math.max(0,next-1)):Math.max(0,Math.min(n-1,Math.floor(t/d)));
    const row=rows[k],cells=row.length-1;
    const pos=Math.max(0,Math.min(1,.5+w/(2*half)))*cells;
    const i=Math.min(cells-1,Math.floor(pos));
    return row[i]+(row[i+1]-row[i])*(pos-i);
  };
  return {n,d,half,rows,breaks,length,ux,uz,ax:a[0],az:a[1],height};
};
function registerStair(f,b){
  for(let x=Math.floor((Math.min(f.ax,b[0])-f.half)/16);x<=Math.floor((Math.max(f.ax,b[0])+f.half)/16);x++)
    for(let z=Math.floor((Math.min(f.az,b[1])-f.half)/16);z<=Math.floor((Math.max(f.az,b[1])+f.half)/16);z++){
      const key=x+","+z;if(!stairCells.has(key))stairCells.set(key,[]);stairCells.get(key).push(f);
    }
}
const t0=performance.now();
function boot(){const G=window.__g,A=window.ASSETS;
  if(!G||!G.scene||!G.D||!G.camera)return setTimeout(boot,300);
  if(!(A&&A.ready)&&performance.now()-t0<15000)return setTimeout(boot,300); // 에셋 스레드 소품이 먼저 자리 잡게 기다린다
  if(window.Roads&&!Roads.ready&&!Roads.off&&!Roads.error)return setTimeout(boot,300); // 차도 폭(roads.js)을 알아야 소품을 차도 밖에 둔다
  try{build(G,A);}catch(e){console.warn("LANDMARKS",e);}}
setTimeout(boot,200);

function build(G,A){
const T=THREE,scene=G.scene,D=G.D,tb=performance.now();
const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,BASE=G.BASE||40;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const STEP_LIFT=0.14;// 계단은 광장 깔개(0.05)보다 위
/* 바닥 메시(PlaneGeometry)와 똑같은 삼각형 보간 높이: 도로 고르기(Roads.groundHeight) 뒤에는 새 지형 높이를 써서 계단·벤치가 공중에 뜨지 않게 한다 */
const rGH=window.Roads&&Roads.ready&&!Roads.off&&!Roads.error&&Roads.groundHeight?Roads.groundHeight:null;
function gH(x,z){if(rGH)return rGH(x,z);const bed=window.Jahayeon?.heightAt?.(x,z);if(bed!=null)return bed;const u=clamp((x-X0)/(X1-X0),0,1)*(GN-1),v=clamp((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;
  const a=HV[r*GN+c],d=HV[r*GN+c+1],b=HV[(r+1)*GN+c],cc=HV[(r+1)*GN+c+1];return (fu+fv<=1?a+(d-a)*fu+(b-a)*fv:cc+(b-cc)*(1-fu)+(d-cc)*(1-fv))-BASE;}
const inB=p=>p[0]>X0+2&&p[0]<X1-2&&p[1]>Z0+2&&p[1]<Z1-2;
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
function edgeDist(x,z,P){let m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1;const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l,0,1);m=Math.min(m,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));}return m;}
const centroid=P=>{let x=0,z=0;for(const p of P){x+=p[0];z+=p[1];}return [x/P.length,z/P.length];};
const circlePoly=(cx,cz,r,n=20)=>Array.from({length:n},(_,i)=>[cx+Math.cos(i/n*6.2832)*r,cz+Math.sin(i/n*6.2832)*r]);
const bAt=(x,z,p=0.6)=>G.buildingAt?!!G.buildingAt(x,z,p):false;
let seed=4190;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};

/* ───────── 도형 도우미: 정점색 하나로 합친다 (assets.js와 같은 방식) ───────── */
const UP=new T.Vector3(0,1,0),M4=new T.Matrix4(),QQ=new T.Quaternion(),VV=new T.Vector3(),SV=new T.Vector3(),EU=new T.Euler(),CC=new T.Color();
// 상자와 기둥의 모서리는 면마다 한 번만 변환하고 원본 삼각형 순서를 유지한다.
function solidUnit(g){
  const a=g.attributes;
  return new T.BufferGeometry().setAttribute("position",a.position).setAttribute("normal",a.normal).setIndex(g.index);
}
const G_BOX=solidUnit(new T.BoxGeometry(1,1,1)),G_CYL=solidUnit(new T.CylinderGeometry(.5,.5,1,8)),G_CYL16=solidUnit(new T.CylinderGeometry(.5,.5,1,16)),G_CYL6=solidUnit(new T.CylinderGeometry(.5,.5,1,6)),
  G_ICO=solidUnit(new T.IcosahedronGeometry(.5,1)),G_ICO0=solidUnit(new T.IcosahedronGeometry(.5,0)),G_CONE=solidUnit(new T.ConeGeometry(.5,1,8));
// Store primitive placement and tint until merge. The unit's arrays and
// indices stay read-only even if many planters use the same shape.
function part(template,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,order="XYZ"){
  CC.set(color);
  return {template,x,y,z,rx,ry,rz,sx,sy,sz,order,r:CC.r,g:CC.g,b:CC.b};
}
const box=(c,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>part(G_BOX,c,x,y,z,rx,ry,rz,w,h,d);
const cyl=(c,x,y,z,r,h,geo=G_CYL,rx=0,rz=0)=>part(geo,c,x,y,z,rx,0,rz,r*2,h,r*2);
function fillTint(item,pos,col,start,end,half){
  let r=Math.fround(item.r),g=Math.fround(item.g),b=Math.fround(item.b),lo=item.shade;
  if(lo===undefined){
    if(half){r=half(r);g=half(g);b=half(b);}
    for(let i=start;i<end;i+=3){col[i]=r;col[i+1]=g;col[i+2]=b;}
    return;
  }
  // Use the final Float32 heights and the range of this plant alone.
  let min=Infinity,max=-Infinity;
  for(let i=start+1;i<end;i+=3){min=Math.min(min,pos[i]);max=Math.max(max,pos[i]);}
  for(let i=start;i<end;i+=3){
    const k=lo+(1-lo)*(pos[i+1]-min)/((max-min)||1);
    if(half){col[i]=half(r*k);col[i+1]=half(g*k);col[i+2]=half(b*k);}
    else{col[i]=r*k;col[i+1]=g*k;col[i+2]=b*k;}
  }
}
const xfNormal=new T.Matrix3();
// Only pack finished, solid batches. Parts reused as templates must still
// have full precision when they are rotated and scaled in a later merge.
const finalParts=list=>merge(list,false,window.MemDiet?.packGeometry);
const normalByte=v=>Math.round(Math.max(-1,Math.min(1,Math.fround(v)))*127);
function merge(list,uv=false,pack=false){
  let n=0,count=0,off=0,indexed=false;
  for(const item of list){
    const p=item.template||item;
    if(!item.template)pack=false;
    n+=p.attributes.position.count;
    count+=p.index?.count??p.attributes.position.count;
    if(p.index)indexed=true;
  }
  const index=indexed?new (n>65535?Uint32Array:Uint16Array)(count):null;
  const compact=pack&&!uv&&n>100,half=compact?T.DataUtils.toHalfFloat:null;
  const pos=new Float32Array(n*3),nor=compact?new Int8Array(n*3):new Float32Array(n*3);
  const tint=uv?null:compact?new T.Float16BufferAttribute(n*3,3):new T.BufferAttribute(new Float32Array(n*3),3);
  const col=tint?.array,uvs=uv?new Float32Array(n*2):null;let o=0;
  for(const item of list){
    const p=item.template||item;
    if(index){
      const a=p.index?.array,len=a?.length??p.attributes.position.count;
      for(let i=0;i<len;i++)index[off++]=o+(a?a[i]:i);
    }
    const {position,normal,color,uv:tex}=p.attributes;
    if(item.template){
      // Store each repeated prop directly in the final buffer. Preserve the
      // same inverse transpose and unit normals as BufferGeometry.applyMatrix4.
      const {x,y,z,ry,s,sy,order}=item;
      if(order)M4.compose(VV.set(x,y,z),QQ.setFromEuler(EU.set(item.rx,ry,item.rz,order)),SV.set(item.sx,sy,item.sz));
      else M4.compose(VV.set(x,y,z),QQ.setFromAxisAngle(UP,ry),SV.set(s,sy,s));
      xfNormal.getNormalMatrix(M4);
      for(let i=0;i<position.count;i++){
        VV.fromBufferAttribute(position,i).applyMatrix4(M4).toArray(pos,(o+i)*3);
        VV.fromBufferAttribute(normal,i).applyNormalMatrix(xfNormal);
        const j=(o+i)*3;
        if(compact){nor[j]=normalByte(VV.x);nor[j+1]=normalByte(VV.y);nor[j+2]=normalByte(VV.z);}
        else VV.toArray(nor,j);
      }
    }else{
      pos.set(position.array,o*3);nor.set(normal.array,o*3);
    }
    if(col){
      if(item.order)fillTint(item,pos,col,o*3,(o+position.count)*3,half);
      else if(half){for(let k=0;k<color.array.length;k++)col[o*3+k]=half(color.array[k]);}
      else col.set(color.array,o*3);
    }
    if(uvs)uvs.set(tex.array,o*2);
    o+=position.count;
    if(!item.template)p.dispose();
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3,compact));
  if(index)g.setIndex(new T.BufferAttribute(index,1));
  if(tint)g.setAttribute("color",tint);if(uvs)g.setAttribute("uv",new T.BufferAttribute(uvs,2));g.computeBoundingSphere();return g;}
const xf=(template,x,y,z,ry=0,s=1,sy=s)=>({template,x,y,z,ry,s,sy});
/* 자연석: 정이십면체를 위치 기반 난수로 찌그러뜨림 */
function rockGeo(color,sd,stretch=1){const g=G_ICO.clone();const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const h=Math.sin(x*12.9+y*78.2+z*37.7+sd*3.1)*43758.5;const k=0.78+0.4*(h-Math.floor(h));p.setXYZ(i,x*k,(y*k+0.12)*stretch,z*k);}
  g.computeVertexNormals();return merge([part(g,color)]);}
function shadeY(item,lo=.72){item.shade=lo;return item;}

/* ───────── 재질 (모두 공유) ───────── */
const MAT=(A&&A._lib&&A._lib.MAT)||new T.MeshLambertMaterial({vertexColors:true});
const FLOWER=new T.MeshLambertMaterial({vertexColors:true,color:0xffffff});
const GLOW=new T.MeshBasicMaterial({color:0xd9d6cb});
const srgb=t=>{t.colorSpace=T.SRGBColorSpace||t.colorSpace;t.anisotropy=4;return t;};
function canvas(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return [c,c.getContext("2d")];}

/* 글씨 판 아틀라스: 1024×1024에 512×128 칸 16개 → 재질 하나 */
const [AC,ag]=canvas(1024,1024);ag.clearRect(0,0,1024,1024);
const FONT="'IBM Plex Sans KR','Noto Sans KR','Noto Sans CJK KR','Malgun Gothic',sans-serif";
function slotRect(k){return [(k%2)*512,Math.floor(k/2)*128];}
function drawBoard(k,title,sub,o={}){const [x,y]=slotRect(k);ag.save();ag.translate(x,y);
  ag.fillStyle=o.bg||"#1d3557";ag.fillRect(0,0,512,128);if(!o.plain){ag.fillStyle=o.bar||"#e9b949";ag.fillRect(0,0,10,128);}
  ag.fillStyle=o.fg||"#f6f1e3";ag.textBaseline="middle";ag.textAlign=o.center?"center":"left";const tx=o.center?256:28;
  ag.font=`700 ${o.ts||46}px ${FONT}`;SignLettering.line(ag,title,tx,sub?44:64,480);
  if(sub){ag.font=`500 ${o.ss||25}px ${FONT}`;ag.fillStyle=o.sf||"#c9d6e3";SignLettering.line(ag,sub,tx,96,480);}ag.restore();}
function drawVertical(k,text,o={}){const [x,y]=slotRect(k);ag.save();ag.translate(x,y);if(o.bg){ag.fillStyle=o.bg;ag.fillRect(0,0,512,128);}else ag.clearRect(0,0,512,128);
  // 세로 글씨: 칸(가로 512)을 세로 판에 90° 돌려 붙인다 → 글자는 가로로 늘어놓고 각 글자를 -90° 돌려 그림
  const n=[...text].length,step=480/n;ag.fillStyle=o.fg||"#2a2622";ag.font=`700 ${o.size||64}px ${FONT}`;ag.textAlign="center";ag.textBaseline="middle";
  [...text].forEach((ch,i)=>{ag.save();ag.translate(16+step*(i+0.5),64);ag.rotate(-Math.PI/2);ag.fillText(ch,0,0);ag.restore();});ag.restore();}
drawBoard(0,"잔디광장","행정관 · 문화관 · 학생회관");
drawBoard(1,"아크로폴리스 광장","행정관, 중앙도서관, 학생회관 사이");
drawBoard(2,"자하연 紫霞淵","자줏빛 노을이 비치는 연못");
drawBoard(3,"오작교 터","2000년대 초까지 작은 다리가 있던 연못 (자리는 대략)",{bg:"#6b4f36",bar:"#f0d9a8",sf:"#f0e2c4"});
drawBoard(4,"4·19 학생혁명 기념탑","민주화의 길 1.2km가 여기서 시작합니다");
drawVertical(5,"서울大學校博物館",{size:66,fg:"#2b2724"});
drawBoard(6,"버들골","돗자리 펴기 좋은 언덕, 쉬면 체력이 찹니다",{bg:"#7a5a3a",bar:"#e8d3a2",fg:"#fff6df",sf:"#f1dfb8",ts:54});
drawBoard(7,"공대폭포","관악산 계곡물이 쉬어 가는 곳");
drawBoard(8,"6·15 남북공동선언 기념공원","",{bg:"#8e8a82",fg:"#2c2a27",plain:true,center:true,ts:40});
drawBoard(9,"조형물, 무제","스테인리스, 화강석, 청동",{bg:"#2b2b2b",bar:"#bbbbbb",ts:40});
drawBoard(10,"관악산공원 입구","서울둘레길, 관악산역, 계곡 물놀이장");
// 남쪽 보행로. 안내판 도화지의 빈 11번 칸에 30cm 선형과 점형 블록을 같이 담는다.
{
  const [sx,sy]=slotRect(11);
  ag.save();
  for(let i=0;i<2;i++){
    ag.save();ag.translate(sx+i*128,sy);
    ag.fillStyle="#b79344";ag.fillRect(0,0,128,128);
    ag.fillStyle="#8d7237";ag.fillRect(6,6,116,116);
    ag.fillStyle="#d8af4e";ag.fillRect(8,8,112,112);
    for(let y=0;y<(i?6:1);y++)for(let x=0;x<(i?6:4);x++){
      const a=i?19.5+x*17.8:23.5+x*27,b=i?19.5+y*17.8:64;
      for(const [d,c] of [[1.7,"#af843a"],[-1.1,"#f8dc86"],[0,"#ebc659"]]){
        ag.fillStyle=c;
        if(i){ag.beginPath();ag.arc(a+d,b+d,5,0,Math.PI*2);ag.fill();}
        else ag.fillRect(a-5+d,13+d,10,102);
      }
    }
    ag.restore();
  }
  ag.restore();
}
drawBoard(12,"민주화의 길 →","4·19 기념탑에서 1.2km",{bg:"#3a4652",bar:"#f2f2f2"});
drawBoard(13,"원형 광장","중앙도서관 남쪽 계단길");
drawBoard(14,"정문 광장","24시간 깨어 있는 학문의 전당");
drawBoard(15,"추모비","",{bg:"#2e2c2a",fg:"#d8d2c4",plain:true,center:true,ts:52});
const ATLAS=srgb(new T.CanvasTexture(AC));ATLAS.anisotropy=4;
if(ATLAS.image&&ATLAS.image!==AC)AC.width=AC.height=0;
const SIGNMAT=new T.MeshLambertMaterial({map:ATLAS,transparent:true,alphaTest:0.4});
function face(k,w,h,vertical=false){const size=SignLettering.contain(w,h,vertical?1/4:4);const g=new T.PlaneGeometry(...size);const [sx,sy]=slotRect(k);const u0=sx/1024,u1=(sx+512)/1024,v1=1-sy/1024,v0=1-(sy+128)/1024;const uv=g.attributes.uv;
  // PlaneGeometry uv 순서: (0,1),(1,1),(0,0),(1,0)
  if(!vertical){uv.setXY(0,u0,v1);uv.setXY(1,u1,v1);uv.setXY(2,u0,v0);uv.setXY(3,u1,v0);}
  else{uv.setXY(0,u0,v0);uv.setXY(1,u0,v1);uv.setXY(2,u1,v0);uv.setXY(3,u1,v1);} // 위→아래로 글자가 흐르게
  return g.toNonIndexed();}

/* 바닥 깔개 텍스처 (계절별로 필요할 때만 만든다) */
const TEXC={},grain={};
function tex(kind,season){
  const key=kind+"|"+season;if(TEXC[key])return TEXC[key];
  const [c,g]=canvas(512,512);
  // A seed per tile keeps the grain and leaves in place after eviction.
  let random=Math.random;
  if(window.__lean){
    let state=grain[key]??=1+Math.floor(Math.random()*2147483646);
    random=()=>((state=state*16807%2147483647)/2147483647);
  }
  function noiseDots(g,w,h,n,cols,r0,r1){for(let i=0;i<n;i++){g.fillStyle=cols[i%cols.length];const r=r0+random()*(r1-r0);g.fillRect(random()*w,random()*h,r,r);}}
  function leaves(g,w,h,n){const cs=["#d9772b","#c2471d","#e7b23a","#9a5a23","#b8862b"];for(let i=0;i<n;i++){g.save();g.translate(random()*w,random()*h);g.rotate(random()*6.3);g.fillStyle=cs[i%cs.length];g.beginPath();g.ellipse(0,0,4+random()*3,2+random()*1.5,0,0,6.3);g.fill();g.restore();}}
  function snowOver(g,w,h,a){g.fillStyle=`rgba(246,249,252,${a})`;g.fillRect(0,0,w,h);noiseDots(g,w,h,2200,["#ffffff","#e9eff5","#dfe7ee"],1,3);}
  if(kind==="lawn"){// 10m 타일, 5m 폭 깎은 줄무늬 두 줄
    const base={spring:["#99a766","#949f60"],summer:["#859656","#809253"],autumn:["#a49660","#9f915d"],winter:["#f3f6f8","#e3e9ee"]}[season]||["#5f9e3c","#4f8b31"];
    g.fillStyle=base[0];g.fillRect(0,0,512,256);g.fillStyle=base[1];g.fillRect(0,256,512,256);
    if(season!=="winter"){for(let i=0;i<9000;i++){const y=random()*512,dark=y>256;g.fillStyle=`rgba(${dark?20:200},${dark?60:230},${dark?10:120},${0.08+random()*0.1})`;g.fillRect(random()*512,y,1.5,3+random()*4);}

      if(season==="autumn")leaves(g,512,512,520);}
    else{noiseDots(g,512,512,900,["#cfd9e2","#bccad6"],1,3);noiseDots(g,512,512,160,["#7d8f62","#6e8256"],1,2);}}
  else if(kind==="granite"||kind==="brick"||kind==="formerpool"){const B=kind==="brick",aged=kind==="formerpool";const cw=B?26:51,ch=aged?27:B?13:51;
    g.fillStyle=B?"#857a70":"#8d877e";g.fillRect(0,0,512,512);
    const pal=B?["#a8705e","#9f7f6c","#b39a86","#9c9790","#aaa59d","#a86a58","#b0aba3"]:aged?["#a49e96","#9e9b95","#b4b1a9","#888b84","#a99989"]:["#c9c3b8","#beb8ac","#d3cdc2","#b8b2a7","#c5bfb3"];
    for(let y=0,row=0;y<512;y+=ch,row++)for(let x=-((row%2)*(B?13:25)),i=0;x<512;x+=cw,i++){g.fillStyle=pal[Math.floor(random()*pal.length)];g.fillRect(x+1,y+1,cw-2,ch-2);}
    if(!B){g.strokeStyle="#9f998e";g.lineWidth=6;g.strokeRect(0,0,512,512);} // 큰 띠
    noiseDots(g,512,512,3000,["rgba(0,0,0,.06)","rgba(255,255,255,.08)"],1,2);
    if(season==="autumn")leaves(g,512,512,140);if(season==="winter")snowOver(g,512,512,0.72);}
  else if(kind==="circle"){// 원형 광장: 동심원, 방사 줄눈 + 가운데 나침반 무늬 (uv 0..1이 지름)
    g.fillStyle="#bdb6aa";g.fillRect(0,0,512,512);const cx=256;for(let r=250;r>10;r-=22){g.fillStyle=(r/22|0)%2?"#cbc4b8":"#b3ac9f";g.beginPath();g.arc(cx,cx,r,0,6.3);g.fill();}
    g.strokeStyle="#8f887c";g.lineWidth=2;for(let r=250;r>10;r-=22){g.beginPath();g.arc(cx,cx,r,0,6.3);g.stroke();}for(let a=0;a<48;a++){g.beginPath();g.moveTo(cx+Math.cos(a/48*6.283)*40,cx+Math.sin(a/48*6.283)*40);g.lineTo(cx+Math.cos(a/48*6.283)*250,cx+Math.sin(a/48*6.283)*250);g.stroke();}
    g.fillStyle="#6f7a8a";for(let i=0;i<4;i++){g.save();g.translate(cx,cx);g.rotate(i*Math.PI/2);g.beginPath();g.moveTo(0,-92);g.lineTo(14,0);g.lineTo(-14,0);g.closePath();g.fill();g.restore();}
    g.fillStyle="#d8b45a";g.beginPath();g.arc(cx,cx,16,0,6.3);g.fill();
    if(season==="autumn")leaves(g,512,512,90);if(season==="winter")snowOver(g,512,512,0.7);}
  const t=srgb(new T.CanvasTexture(c));t.wrapS=t.wrapT=T.RepeatWrapping;TEXC[key]=t;return t;}
const OVL=[];// 계절마다 텍스처를 바꿀 깔개 재질들
const OVM={};function ovMat(kind){if(OVM[kind])return OVM[kind];const m=new T.MeshLambertMaterial({map:tex(kind,document.body.dataset.season||monthSeason()),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});m.userData.kind=kind;OVL.push(m);OVM[kind]=m;return m;}

/* 다각형을 지형에 덮는 깔개: 삼각분할 후 긴 변을 잘게 나눠 바닥 굴곡을 따라간다 */
const RDQ=(x,z)=>{const R=window.Roads;return !!(R&&R.ready&&R.isRoad&&(R.isRoad(x,z)||R.isCrosswalk(x,z)));};
function drape(P,o={}){const lift=o.lift==null?0.06:o.lift,maxE=o.maxE||3.2,flat=o.flatY;
  const ct=P.map(p=>new T.Vector2(p[0],p[1]));const tris=T.ShapeUtils.triangulateShape(ct,[]);const out=[],points=[];
  // Adjacent triangles can split the same edge in opposite directions.
  // Use a local lookup only. A key collision never merges distinct points.
  const cuts=new Map();
  function midpoint(a,b){
    const x=a.x+(b.x-a.x)*.5,z=a.y+(b.y-a.y)*.5,key=x*4096+z;
    const p=cuts.get(key);
    if(p&&x===p.x&&z===p.y)return p;
    const q=new T.Vector2(x,z);cuts.set(key,q);return q;
  }
  function slot(p){
    if(p.slot===undefined){p.slot=points.length;points.push(p);}
    return p.slot;
  }
  const sub=(a,b,c,d)=>{const ab=a.distanceTo(b),bc=b.distanceTo(c),ca=c.distanceTo(a),m=Math.max(ab,bc,ca);
    if(m<=maxE||d>9){
      const flip=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)>0;
      out.push(slot(a),slot(flip?c:b),slot(flip?b:c));return;
    }
    if(m===ab){const p=midpoint(a,b);sub(a,p,c,d+1);sub(p,b,c,d+1);}else if(m===bc){const p=midpoint(b,c);sub(a,b,p,d+1);sub(a,p,c,d+1);}else{const p=midpoint(c,a);sub(a,b,p,d+1);sub(p,b,c,d+1);}};
  for(const t of tris)sub(ct[t[0]],ct[t[1]],ct[t[2]],0);
  const n=points.length,pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2);
  // 분할할 때 만든 점은 이 깔개 안에서만 공유한다. 이웃 면은 같은 높이, 기울기와 무늬를 쓴다.
  for(let j=0;j<n;j++){
    const a=j*3,b=j*2,p=points[j];
    const x=p.x,z=p.y;
    pos[a]=x;pos[a+1]=flat!=null?flat:gH(x,z)+(RDQ(x,z)?0.005:lift);pos[a+2]=z; // 차도에서는 아스팔트 아래
    if(flat!=null)nor[a+1]=1;
    else{
      const hx=gH(x+1,z)-gH(x-1,z),hz=gH(x,z+1)-gH(x,z-1),l=Math.hypot(hx/2,1,hz/2);
      nor[a]=-hx/2/l;nor[a+1]=1/l;nor[a+2]=-hz/2/l;
    }
    if(o.uv){const q=o.uv(x,z);uv[b]=q[0];uv[b+1]=q[1];}
    else{uv[b]=x/6;uv[b+1]=z/6;}
  }
  const g=new T.BufferGeometry();g.setIndex(out);g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));g.setAttribute("uv",new T.BufferAttribute(uv,2));g.computeBoundingSphere();return g;}

/* ───────── 물: 공유 셰이더 (잔물결 + 하늘 반사 흉내 + 햇빛 반짝임 + 얼음 + 빗방울 고리) ───────── */
const WU={uT:{value:0},uReflection:{value:1},uSky:{value:new T.Color("#a9cbe0")},uDeep:{value:new T.Color("#1f4a52")},uSun:{value:new T.Vector3(0.4,0.8,0.3)},uSunI:{value:1},uFrozen:{value:0},uRain:{value:0}};
const WATER=new T.ShaderMaterial({uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{}]),fog:true,
  vertexShader:`varying vec3 vW;\n#ifdef FALL_POOL\nattribute float basinDepth;varying float depth;\n#endif\n#include <fog_pars_vertex>\nvoid main(){\n#ifdef FALL_POOL\ndepth=basinDepth;\n#endif\nvec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
  fragmentShader:`uniform float uT,uSunI,uFrozen,uRain,uReflection;uniform vec3 uSky,uDeep,uSun;varying vec3 vW;\n#ifdef FALL_POOL\nuniform vec3 uImpact;varying float depth;\n#endif\n#include <fog_pars_fragment>\n
  float h21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 p=vW.xz;float t=uT;vec2 g=vec2(cos(p.x*0.9+t*1.3)+0.6*cos(dot(p,vec2(0.7,-0.5))*1.9+t*1.9),sin(p.y*0.8+t*1.1)+0.6*sin(dot(p,vec2(-0.4,0.9))*2.3-t*1.6))*0.22;
    vec2 q=p*1.7;g+=vec2(sin(q.x*3.1+t*3.0)+0.5*cos(q.y*4.7-t*2.4),cos(q.y*2.7-t*2.6)+0.5*sin(q.x*4.3+t*2.8))*0.055;
    if(uRain>0.01){vec2 cp=p*0.9;vec2 c=floor(cp);vec2 f=fract(cp)-0.5;float h=h21(c);float ph=fract(t*0.9+h);float r=length(f);float ring=sin((r-ph*0.45)*42.)*smoothstep(0.45,0.0,r)*(1.-ph);g+=f/(r+0.001)*ring*uRain*0.9;}
    g*=1.-uFrozen;vec3 n=normalize(vec3(-g.x*0.17,1.,-g.y*0.17));vec3 v=normalize(cameraPosition-vW);
    float fr=uReflection*(0.12+0.78*pow(1.-max(dot(n,v),0.),3.));vec3 col=mix(uDeep*(0.35+0.65*uSunI),uSky,fr);
    float bank=smoothstep(0.18,0.68,fr)*(1.-smoothstep(0.68,0.96,fr))*(1.-uFrozen);
    col=mix(col,mix(vec3(0.08,0.16,0.12),vec3(0.20,0.31,0.21),uSunI),bank*0.26);
    float cs=pow(0.5+0.5*sin(p.x*2.4+t*1.2+sin(p.y*2.1-t*1.1))*sin(p.y*2.6-t*1.0+sin(p.x*1.9+t*0.9)),3.0);
    col+=vec3(0.09,0.17,0.16)*cs*(1.-fr)*(1.-uFrozen)*uSunI;
    vec3 hv=normalize(v+uSun);float ndh=max(dot(n,hv),0.);col+=vec3(1.0,0.96,0.86)*(pow(ndh,320.)*1.9+pow(ndh,46.)*0.26)*uSunI;
    float crack=smoothstep(0.992,1.,abs(sin(p.x*0.9+sin(p.y*0.7)*1.5)))*0.08+h21(floor(p*3.))*0.04;vec3 ice=mix(vec3(0.78,0.86,0.92),vec3(0.95,0.97,0.99),fr)*(0.45+0.55*uSunI)-crack;
    #ifdef FALL_POOL
    float deep=smoothstep(.06,1.04,depth),grain=h21(floor(p*13.))*.065;
    vec3 gravel=mix(vec3(.31,.24,.11),vec3(.41,.31,.15),.5+.5*sin(p.x*.47+p.y*.84))+grain;
    vec3 bed=mix(gravel,vec3(.025,.078,.057),deep);
    col=mix(bed,col,.13+.23*fr)+vec3(.06,.10,.085)*cs*(1.-uFrozen)*uSunI;
    vec2 d=(p-uImpact.xy)*vec2(1.,1.18);float dist=length(d);
    float eddy=.24*sin(p.y*4.+p.x*2.6-t*2.)+.09*sin(p.x*6.1+t);
    float foam=(1.-smoothstep(.13,.4+uImpact.z*1.4,dist+eddy))*(.56+.4*cs)
      +(1.-smoothstep(.65,4.7,dist))*(.5+.5*cos((dist+eddy)*12.-t*4.))*.14;
    col=mix(col,vec3(.72,.85,.78),foam*uImpact.z);
    #endif
    col=mix(col,ice,uFrozen);gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}`});
Object.assign(WATER.uniforms,WU);
/* 분수, 물보라 점: 위치는 GPU에서 포물선 계산 */
const PU={uT:{value:0},uOn:{value:1},uScale:{value:innerHeight/2}};
const SPRAY=new T.ShaderMaterial({uniforms:PU,transparent:true,depthWrite:false,
  vertexShader:`attribute vec3 aO;attribute vec4 aP;attribute float aS;uniform float uT,uOn,uScale;varying float vA;
  void main(){float ph=fract(uT/aP.z+aS);float tt=ph*aP.z;float an=aS*91.7;vec3 vel=vec3(cos(an)*aP.x*(0.4+fract(aS*13.)),aP.y*(0.85+0.3*fract(aS*7.)),sin(an)*aP.x*(0.4+fract(aS*13.)));
    vec3 pos=aO+vel*tt+vec3(0.,-4.9*tt*tt,0.);vA=(1.-ph)*step(aO.y-0.05,pos.y)*uOn;vec4 mv=modelViewMatrix*vec4(pos,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aP.w*uScale/max(1.,-mv.z)*uOn;}`,
  fragmentShader:`varying float vA;void main(){vec2 c=gl_PointCoord-0.5;float d=dot(c,c);if(d>0.25)discard;gl_FragColor=vec4(0.93,0.97,1.,vA*(0.8-d*2.6));}`});
function sprayPoints(list){// list: [{x,y,z,n,spread,up,period,size}]
  let N=0;for(const s of list)N+=s.n;const O=new Float32Array(N*3),Pp=new Float32Array(N*4),S=new Float32Array(N);let k=0;
  for(const s of list)for(let i=0;i<s.n;i++,k++){O[k*3]=s.x+(s.jx?(rnd()-.5)*s.jx:0);O[k*3+1]=s.y;O[k*3+2]=s.z+(s.jz?(rnd()-.5)*s.jz:0);Pp[k*4]=s.spread;Pp[k*4+1]=s.up;Pp[k*4+2]=s.period;Pp[k*4+3]=s.size;S[k]=rnd();}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(O.slice(),3));g.setAttribute("aO",new T.BufferAttribute(O,3));g.setAttribute("aP",new T.BufferAttribute(Pp,4));g.setAttribute("aS",new T.BufferAttribute(S,1));
  g.boundingSphere=new T.Sphere(new T.Vector3(list[0].x,list[0].y,list[0].z),40);const pts=new T.Points(g,SPRAY);pts.frustumCulled=true;return pts;}
/* 폭포 물줄기 막: 흐르는 줄무늬 */
const FU={uT:{value:0},uOn:{value:1}};
const FALLMAT=new T.ShaderMaterial({uniforms:FU,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uT,uOn;varying vec2 vU;
  float h(vec2 p){return fract(sin(dot(p,vec2(13.1,67.7)))*43141.3);}
  float noise(vec2 p){vec2 k=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(k),h(k+vec2(1.,0.)),f.x),mix(h(k+vec2(0.,1.)),h(k+1.),f.x),f.y);}
  void main(){float v=vU.y,t=uT*uOn;
    float u=vU.x+.043*sin(v*13.+t*1.2)+.023*sin(v*24.-t);
    float edge=min(u,1.-u);float turbulence=noise(vec2(u*10.+v*2.,v*16.+t*4.));
    float threads=noise(vec2(u*28.+turbulence*1.6,v*4.+t*2.5));
    float core=smoothstep(.025,.21,edge+.10*(turbulence-.6));
    float mist=smoothstep(.26,.65,threads+.16*turbulence);
    float opacity=core*(.16+.79*mist)*mix(.83,1.,v);
    vec3 c=mix(vec3(.39,.51,.51),vec3(.93,.97,.95),.34+.64*threads);
    gl_FragColor=vec4(mix(vec3(.68,.79,.81),c,uOn),mix(core*.8,opacity,uOn));}`});
function fallSheet(lip,toe){
  // Thin at the outlet, broken into a broader fan at the pool. The upper
  // ribbon peels out in front of the stone while its lower edge meets the pool.
  const pos=[],uv=[],index=[],rows=12,cols=8;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const t=j/rows,u=i/cols,half=.85+.92*Math.pow(t,1.7)+.08*Math.sin(t*14);
    pos.push((toe[0]-lip[0])*t-.40*Math.sin(Math.PI*t)-.10*Math.sin(u*19+t*6),
      (toe[1]-lip[1])*t,(toe[2]-lip[2])*t+(u*2-1)*half);
    uv.push(u,1-t);
    if(i&&j){const k=j*(cols+1)+i;index.push(k-cols-2,k-1,k-cols-1,k-1,k,k-cols-1);}
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const mesh=new T.Mesh(g,FALLMAT);mesh.position.set(lip[0]-.45,lip[1]+.025,lip[2]);mesh.renderOrder=2;
  mesh.scale.z=.31;return mesh;
}

const JETMAT=new T.MeshBasicMaterial({color:0xeef6ff,transparent:true,opacity:0.55,depthWrite:false});
function jet(st,x,y,z,h,r){const m=new T.Mesh(new T.CylinderGeometry(r*0.5,r,h,8,1,true),JETMAT);m.position.set(x,y+h/2,z);st.g.add(m);
  const c=new T.Mesh(new T.ConeGeometry(r*4,h*0.25,10,1,true),JETMAT);c.position.set(x,y+h*0.95,z);c.rotation.x=Math.PI;st.g.add(c);}
/* ───────── 소품 원형 (로컬 좌표, 앞은 +z) ───────── */
const C={granite:"#b9b2a6",graniteD:"#8f897f",curb:"#c9c4ba",iron:"#25282c",wood:"#9b6b43",woodD:"#6e4a2e",bark:"#5e4a3a",pineBark:"#8a5a3c",navy:"#1e3554",soil:"#4b3a2a",bronze:"#7d6236",steel:"#cfd5db",basalt:"#55585c"};
const PROTO={};
PROTO.bench=merge([box(C.wood,0,0.45,0.02,1.8,0.05,0.13),box(C.wood,0,0.45,0.17,1.8,0.05,0.13),box(C.wood,0,0.45,-0.13,1.8,0.05,0.13),
  box(C.wood,0,0.72,-0.24,1.8,0.12,0.04,0,-0.15),box(C.wood,0,0.9,-0.27,1.8,0.12,0.04,0,-0.15),
  ...[-0.75,0.75].flatMap(x=>[box(C.iron,x,0.22,0.12,0.06,0.44,0.06),box(C.iron,x,0.22,-0.16,0.06,0.44,0.06),box(C.iron,x,0.42,-0.02,0.06,0.05,0.42),box(C.iron,x,0.68,-0.25,0.05,0.5,0.05,0,-0.15)])]);
PROTO.lamp=merge([cyl(C.iron,0,0.25,0,0.17,0.5),cyl(C.iron,0,1.9,0,0.06,3.2),cyl(C.iron,0,3.55,0,0.12,0.12),cyl(C.iron,0,3.66,0,0.2,0.05)]);
PROTO.globe=merge([part(new T.SphereGeometry(0.27,10,8),"#ffffff",0,3.95,0)]);
PROTO.board=merge([box(C.navy,-0.85,0.6,0,0.08,1.2,0.08),box(C.navy,0.85,0.6,0,0.08,1.2,0.08),box(C.navy,0,1.42,-0.02,2.06,0.62,0.07),box("#b9c1c9",0,1.76,-0.02,2.1,0.05,0.12)]);
PROTO.bollard=merge([cyl(C.granite,0,0.4,0,0.11,0.8,G_CYL6),cyl(C.graniteD,0,0.82,0,0.12,0.05,G_CYL6)]);
PROTO.rocks=[0,1,2].map(i=>rockGeo(["#9c978e","#8a867f","#a8a399"][i],i*7+1));
PROTO.rockTall=rockGeo("#9a958b",5,2.6);
PROTO.mats=["#e85d5d","#4f8fe0","#f2c14e","#7cc576","#f29cc2"].map(c=>merge([box(c,0,0.015,0,1.8,0.03,1.4),box("#ffffff",0.55,0.035,0.4,0.5,0.02,0.04),box("#c58b4a",-0.5,0.12,-0.35,0.36,0.22,0.26),box("#3b78c9",0.3,0.06,-0.4,0.12,0.12,0.12)]));
/* 나무: 줄기까지 한 도형인 종류별 InstancedMesh(모양과 재질은 nature-kit.js 의 WoodlandTrees). 겨울에는 낙엽수가 맨가지로 남는다 */
const TREEDEF={
  zel:{kind:"zelkova",height:7.9,width:7.2,pal:{spring:"#9ccb64",summer:"#4f8a3a",autumn:["#c8742f","#b5562a","#d9a13a","#a8662e"],winter:"#8a8073"}},
  pine:{kind:"pine",height:5.9,width:4.4,pal:{spring:"#3f6e3c",summer:"#2f5e34",autumn:"#3a5f33",winter:"#9fb3a4"}},
  willow:{kind:"willow",height:6.4,width:5.6,pal:{spring:"#b8db6c",summer:"#7fae4a",autumn:"#c7b24a",winter:"#958a74"}},
  cherry:{kind:"cherry",height:6.1,width:6.6,pal:{spring:["#f7c6d9","#f4b6cc","#fbd8e5"],summer:"#5d9a45",autumn:["#c4492b","#d0662e","#b23a2a"],winter:"#7d7068"}}
};


/* ───────── 랜드마크 그릇 ───────── */
const root=new T.Group();root.name="landmarks";scene.add(root);
const LMS=[];
function L(id,ext=60){const d=byId(id);const g=new T.Group();g.name="lm-"+id;root.add(g);const det=new T.Group();g.add(det);
  const st={id,d,g,det,parts:[],detParts:[],glow:[],sign:[],flowers:[],trees:[],ext,vis:d.vis||320,c:[d.x,d.z],extra:[]};LMS.push(st);return st;}
const Y=(x,z)=>gH(x,z);
function put(st,geo,x,z,ry=0,s=1,dy=0,detail=false){(detail?st.detParts:st.parts).push(xf(geo,x,Y(x,z)+dy,z,ry,s));}
// 차도, 횡단보도 위(roads.js 래스터)에는 소품, 나무를 두지 않는다(placement-fix.js 와 같은 규칙, Roads 없으면 통과)
const onRd=(x,z,r=0.45)=>{const R=window.Roads;if(!R||!R.ready||!R.isRoad)return false;for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]])if(R.isRoad(x+dx,z+dz)||R.isCrosswalk(x+dx,z+dz))return true;return false;};
function lamp(st,x,z){if(onRd(x,z))return;put(st,PROTO.lamp,x,z);st.glow.push(xf(PROTO.globe,x,Y(x,z),z));}
function bench(st,x,z,ry){if(bAt(x,z,0.3)||onRd(x,z,0.9))return;put(st,PROTO.bench,x,z,ry,1,0,true);}
function board(st,k,x,z,ry){if(onRd(x,z,1))return;put(st,PROTO.board,x,z,ry,1,0,true);const f=face(k,1.96,0.49);M4.compose(VV.set(x,Y(x,z)+1.42,z),QQ.setFromAxisAngle(UP,ry),SV.set(1,1,1));
  const tr=new T.Matrix4().makeTranslation(0,0,0.02);f.applyMatrix4(tr.premultiply(M4));st.sign.push(f);}
function plate(st,k,x,y,z,ry,w,h,vertical=false,tilt=0){const f=face(k,w,h,vertical);M4.compose(VV.set(x,y,z),QQ.setFromEuler(EU.set(tilt,ry,0,"YXZ")),SV.set(1,1,1));f.applyMatrix4(M4);st.sign.push(f);}
function tree(st,sp,x,z,s=1,force=false){if(!force&&(bAt(x,z,1.2)||onRd(x,z,0.8)))return false;const R=window.Roads;if(R&&R.ready&&R.blocked&&R.blocked(x,z,1.2))return false; // 차도, 인도, 횡단보도, 주차장 위엔 나무 없음
st.trees.push({sp,x,z,s:s*(0.85+rnd()*0.3),ry:rnd()*6.28,j:rnd()});return true;}
function rock(st,x,z,s,dy=0,detail=false){const g=PROTO.rocks[Math.floor(rnd()*3)];(detail?st.detParts:st.parts).push(xf(g,x,Y(x,z)+dy-0.15*s,z,rnd()*6.28,s,s*(0.6+rnd()*0.5)));}
function curb(st,P,h=0.16,w=0.24,col=C.curb,closed=true){const n=P.length;for(let i=0;i<(closed?n:n-1);i++){const a=P[i],b=P[(i+1)%n];const L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.ceil(L/2.5)),ang=Math.atan2(b[0]-a[0],b[1]-a[1]);
  for(let j=0;j<k;j++){const x=a[0]+(b[0]-a[0])*(j+0.5)/k,z=a[1]+(b[1]-a[1])*(j+0.5)/k;st.parts.push(box(col,x,Y(x,z)+h/2-0.04,z,w,h,L/k-0.04,ang));}}}
function overlay(st,P,kind,o={}){const m=new T.Mesh(drape(P,o),o.mat||ovMat(kind));m.receiveShadow=true;m.renderOrder=-1;st.g.add(m);return m;}
/* 다각형 둘레를 따라 일정 간격 점 (안쪽으로 inset) */
function ring(P,step,inset){const out=[];const n=P.length;let sgn=null;
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.floor(L/step));const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
    for(let j=0;j<k;j++){const t=(j+0.5)/k;const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;let nx=-uz,nz=ux;if(sgn===null){sgn=pip(x+nx*0.5,z+nz*0.5,P)?1:-1;}nx*=sgn;nz*=sgn;
      out.push({x:x+nx*inset,z:z+nz*inset,nx,nz,ang:Math.atan2(ux,uz)});}}return out;}

/* ═════════ 1) 총장잔디 ═════════ */
// 보행 높이는 그림과 같은 면에서 찾는다. 잔디와 광장은 꼭짓점을 공유하고 경계석은 면마다 따로 둔다.
function plazaGrid(){
  const cells=new Map(),meshes=[];
  let packed,largest=0;
  function add(g){
    const p=g.attributes.position.array,ix=g.index?.array,n=ix?ix.length:p.length/3;
    const id=meshes.push({p,ix})-1;
    largest=Math.max(largest,n,id);
    for(let j=0;j<n;j+=3){
      const A=3*(ix?ix[j]:j),B=3*(ix?ix[j+1]:j+1),C=3*(ix?ix[j+2]:j+2);
      const x0=Math.floor(Math.min(p[A],p[B],p[C])/3),x1=Math.floor(Math.max(p[A],p[B],p[C])/3);
      const z0=Math.floor(Math.min(p[A+2],p[B+2],p[C+2])/3),z1=Math.floor(Math.max(p[A+2],p[B+2],p[C+2])/3);
      for(let i=x0;i<=x1;i++)for(let k=z0;k<=z1;k++){
        const key=i*256+k;
        let bucket=cells.get(key);if(!bucket)cells.set(key,bucket=[]);
        bucket.push(id,j);
      }
    }
  }
  // Steps, signs and plantings query the grid during construction. Once all
  // surfaces are in place, keep the pairs in a single fixed-width array.
  function compact(){
    let size=0;
    for(const v of cells.values()){
      size+=v.length+1;
      largest=Math.max(largest,v.length);
    }
    packed=largest>65535?new Uint32Array(size):new Uint16Array(size);
    let next=0;
    for(const [key,v] of cells){
      cells.set(key,next);packed[next++]=v.length;
      packed.set(v,next);next+=v.length;
    }
  }
  function at(x,z){
    if(x< -110||x>110||z<86||z>324)return;
    const cell=cells.get(Math.floor(x/3)*256+Math.floor(z/3));
    if(cell===undefined)return;
    const v=packed||cell,start=packed?cell+1:0,end=packed?start+v[cell]:v.length;
    let top;
    for(let i=start;i<end;i+=2){
      const {p,ix}=meshes[v[i]],j=v[i+1],A=3*(ix?ix[j]:j),B=3*(ix?ix[j+1]:j+1),C=3*(ix?ix[j+2]:j+2);
      const ax=p[A],az=p[A+2],dx=x-ax,dz=z-az;
      const a=p[B]-ax,b=p[B+2]-az,d=p[C]-ax,e=p[C+2]-az,det=a*e-b*d;
      if(Math.abs(det)<1e-8)continue;
      const u=(dx*e-dz*d)/det,w=(dz*a-dx*b)/det;
      if(u< -1e-5||w< -1e-5||u+w>1.00001)continue;
      const h=p[A+1],y=h+u*(p[B+1]-h)+w*(p[C+1]-h);
      if(top==null||y>top)top=y;
    }
    return top;
  }
  return {add,at,compact};
}
const plaza=plazaGrid();
// 정보화본부와 행정관 사이. 서울대 2026.8 보도 정비도에서 두 모서리를
// OSM 1544364826의 교차점에 맞췄다. 진행 방향은 짧게 꺾여 다시 광장으로 향한다.
function guideBlocks(owner){
  const ox=-78.3,oz=195.7,len=Math.hypot(49.5,49.8),c=49.5/len,s=49.8/len;
  const pos=[],uv=[],size=.3,[sx,sy]=slotRect(11);
  function tile(i,j,dots,across=false){
    const corners=[];
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      const side=size*(i+a-.5),along=size*(j+b-.5),x=ox+c*along-s*side,z=oz+s*along+c*side;
      const y=plaza.at(x,z);if(y==null||RDQ(x,z))return;
      corners.push([x,y+.009,z,(sx+(dots?128:0)+6+(across?b:a)*116)/1024,1-(sy+6+(across?a:b)*116)/1024]);
    }
    for(const k of [0,1,2,0,2,3]){
      const [x,y,z,u,v]=corners[k];pos.push(x,y,z);uv.push(u,v);
    }
  }
  for(let j=0;j<=234;j++)tile(0,j,j===0||j===234);
  for(let i=1;i<=6;i++)tile(i,234,i===6,true);
  for(let j=235;j<=378;j++)tile(6,j,j===378);
  if(!pos.length)return;
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  plaza.add(g);owner.sign.push(g);
  // Match the stone's slope bias. Otherwise the paving can occlude the
  // strip only a few metres from a pedestrian camera at grazing angles.
  const {polygonOffset,polygonOffsetFactor,polygonOffsetUnits}=ovMat("granite");
  owner.signMaterial=Object.assign(SIGNMAT.clone(),{polygonOffset,polygonOffsetFactor,polygonOffsetUnits});
}
let forecourt;
const CJ=[[-99.0,160.7],[-29.1,93.2],[21.1,144.4],[-48.9,211.9],[-68.4,192.0]];
{const st=L("chongjang",70);const ax=Math.atan2(93.2-160.7,-29.1+99.0),ca=Math.cos(ax),sa=Math.sin(ax);
  const PAD=window.CommonsPad,back=PAD&&PAD.top+.2,EDGE=PAD?[PAD.at(7,back),PAD.at(103.6,back),...CJ.slice(2)]:CJ;
  const grass=overlay(st,EDGE,"lawn",{lift:0.11,maxE:PAD?1.8:3.5,uv:(x,z)=>[(x*ca+z*sa)/10,(-x*sa+z*ca)/10]});
  // 회랑 뒤로 돋운 가장자리는 땅 칸이 볼록해 잔디 면을 뚫고 나온다. 그 구간만 조금 더 띄운다.
  if(window.CommonsPad){const p=grass.geometry.attributes.position;for(let i=0;i<p.count;i++){const [s,d]=CommonsPad.sd(p.getX(i),p.getZ(i));
    p.setY(i,p.getY(i)+.2*clamp(Math.min(d-14,46-d)/8,0,1)*clamp((108-s)/6,0,1));}}
  curb(st,EDGE,0.17,0.26);
  // 둘레 산책로 띠(화강석) — 잔디 바로 바깥 1.6m
  {const out=[];const cc=centroid(CJ);for(const p of EDGE){const dx=p[0]-cc[0],dz=p[1]-cc[1],l=Math.hypot(dx,dz);out.push([p[0]+dx/l*2.3,p[1]+dz/l*2.3]);}
    const band=[];for(let i=PAD?1:0;i<EDGE.length;i++){const a=EDGE[i],b=EDGE[(i+1)%EDGE.length],a2=out[i],b2=out[(i+1)%EDGE.length];band.push([a,b,b2,a2]);}// 회랑 쪽은 지붕판이 띠를 대신한다
    for(const q of band)overlay(st,q,"granite",{lift:0.08,maxE:2.5,uv:(x,z)=>[x/6,z/6]});if(PAD)curb(st,[...out.slice(1),out[0]],0.12,0.2,C.graniteD,false);else curb(st,out,0.12,0.2,C.graniteD);}
  // 2022 개장 전경과 2025.6.13 서울대 사진갤러리 3881. u=문화관에서 학생회관 쪽, v=잔디에서 행정관 쪽.
  const len=Math.hypot(70,67.5),right=[-70/len,67.5/len],front=[right[1],-right[0]];
  const angle=Math.atan2(front[0],front[1]);
  const at=(u,v)=>[CJ[2][0]+right[0]*u+front[0]*v,CJ[2][1]+right[1]*u+front[1]*v];
  const level=(u,v)=>gH(...at(u,v));
  const rect=(u0,u1,v0,v1)=>[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)];
  const slab=(u,v,width,depth,bottom,top,color)=>{
    const [x,z]=at(u,v);st.parts.push(box(color,x,(bottom+top)/2,z,width,top-bottom,depth,angle));};
  const paving=overlay(st,rect(-2,99,-0.8,39.5),"granite",{lift:0.095,maxE:2});
  paving.name="lawn-forecourt";
  // 도면의 북쪽 좁은 보도부터 60동 앞까지 이어 붙인다. 서쪽 536번
  // 진입로와 남쪽 아크로폴리스의 경계를 넘지 않게 끝점을 공유한다.
  const laneRing=[
    at(104,-35.5),at(101.6,-16.3),at(98.6,-15.6),at(98.6,-.8),at(99,-.8),at(99,39.5),
    at(95,39.5),at(95,46),at(97.2,46),at(97.2,56.6),at(95,56.6),at(95,69.3),
    [1,262],[-8.25,271.25],at(109.6,38.9),at(108.1,36.4),at(110.15,-34.2)
  ];
  const lane=drape(laneRing,{lift:.095,maxE:2});
  paving.geometry=merge([paving.geometry,lane],true);
  plaza.add(paving.geometry);forecourt=st;
  // 잔디 양옆의 포장 띠와 가느다란 포장선은 사진처럼 잔디 안쪽에서 끝난다.
  const pavingPolys=[];
  const path=(p)=>pavingPolys.push(drape(p,{lift:0.115,maxE:2}));
  for(const [edge,inward] of [[0,1],[97,-1]]){
    path(rect(edge-1.6,edge+1.6,PAD?-61.6:-70,0));
    for(const [v,length] of [...(PAD?[]:[[-66,10],[-62,6]]),[-58,13],[-53,9],[-48,7],[-14,7],[-9,10],[-5,6]]){
      const end=edge+inward*length;
      path([at(edge,v),at(end,v),at(end+inward*0.7,v+0.55),at(edge,v+0.8)]);
    }
  }
  const fingers=new T.Mesh(merge(pavingPolys,true),ovMat("granite"));
  plaza.add(grass.geometry);plaza.add(fingers.geometry);
  fingers.receiveShadow=true;st.g.add(fingers);

  // 낮은 화강석 앉음벽, 목재 좌판, 관목과 작은 교목. 섬 사이를 보행로로 열어 둔다.
  const beds=[[15,27,5,9],[30,37,5,9],[49,58,5,9],[7,31,15,21],[46,58,15,21],
    [9,30,27,31],[47,61,27,31],[83,95,27,31]];
  for(const [a,b,c,d] of beds){
    const u=(a+b)/2,v=(c+d)/2,top=level(u,v)+0.42,soil=top-0.07;
    slab(u,v,b-a,d-c,Math.min(level(a,c),level(b,c),soil)-0.3,soil,"#a2997e");
    const trim=0.32;
    for(const z of [c,d])slab(u,z,b-a+trim,trim,Math.min(level(a,z),level(b,z))-0.3,top,"#c8c5b8");
    for(const x of [a,b])slab(x,v,trim,d-c,Math.min(level(x,c),level(x,d))-0.3,top,"#c8c5b8");
    const count=Math.max(3,Math.ceil((b-a-1)/0.95));
    for(let j=0;j<count;j++){const [x,z]=at(a+1+(b-a-2)*j/(count-1),v);
      st.parts.push(part(G_ICO,j%3?"#70804e":"#899155",x,soil+0.25,z,0,j*0.6,0,1.72,0.63+(j%3)*0.06,1.3));}
    const seatLength=Math.min(7.5,b-a-2),seatTop=Math.max(level(u,c)+0.48,top-0.04);
    slab(u,c-0.45,seatLength,0.83,level(u,c)-0.35,seatTop-0.1,"#bbb7aa");
    for(const offset of [-0.26,0,0.26])slab(u,c-0.45+offset,seatLength,0.23,seatTop-0.1,seatTop,"#906e4d");
  }
  for(const [u,v] of [[17,17],[52,18],[12,29],[90,29]])tree(st,"zel",...at(u,v),0.81);
  // 하단 수반, 중간의 검은 돌 단, 상부 물받이. OSM 계단 중심선의 양옆에 보행 계단이 있다.
  const basinU=71.35,half=5.2,ponds=[];
  const tread=(v,depth,h)=>{
    slab(basinU,v,half*2,depth,h-1.5,h,"#666963");
    slab(basinU,v-depth/2,half*2-0.12,0.045,h-0.035,h+0.015,"#a6aba1");
    ponds.push(drape(rect(basinU-half+0.12,basinU+half-0.12,v-depth/2+0.04,v+depth/2-0.04),{flatY:h+0.015,maxE:6}));
    for(const side of [-1,1])slab(basinU+side*(half+0.16),v,0.34,depth,h-0.7,h+0.17,"#aaa99e");};
  const h0=level(basinU,3.3)+0.13;
  // 맞은편에서 식별되는 넓은 직사각형 하부 수반과 층 사이 평평한 물받이.
  tread(1.4,4.0,h0);
  for(const [lo,hi,count] of [[3.4,13.2,10],[13.2,17.1,1],[17.1,24.6,8],[24.6,28.5,1],[28.5,34.8,7]]){
    const depth=(hi-lo)/count;
    for(let i=0;i<count;i++){const v=lo+(i+0.5)*depth;tread(v,depth,Math.max(h0+0.12,level(basinU,v+depth/2)+0.19));}
  }
  slab(basinU,-0.72,half*2+0.65,0.3,h0-1.6,h0+0.11,"#c5c1b5");
  // 앞 보도에서 하부 수반 가장자리로 완만하게 올라간다. 물이 담긴 면은 수평이다.
  const apron=drape(rect(basinU-half-1.4,basinU+half+1.4,-4.8,-0.59),{lift:0.115,maxE:1.2}).toNonIndexed(); // 이 경사로만 면마다 법선을 다시 만든다
  const ap=apron.attributes.position;
  for(let i=0;i<ap.count;i++){
    const dx=ap.getX(i)-CJ[2][0],dz=ap.getZ(i)-CJ[2][1],v=dx*front[0]+dz*front[1];
    const t=clamp((v+4.8)/4.1,0,1);
    ap.setY(i,ap.getY(i)*(1-t)+(h0+0.04)*t);
  }
  apron.computeVertexNormals();const border=new T.Mesh(apron,ovMat("granite"));border.receiveShadow=true;st.g.add(border);
  const shallowWater=WATER.clone();
  shallowWater.uniforms={...WATER.uniforms,uDeep:{value:new T.Color("#51534a")},uReflection:{value:0.54}};
  const cascade=new T.Mesh(merge(ponds,true),shallowWater);cascade.name="lawn-cascade";st.g.add(cascade);
  for(const side of [-1,1]){
    const u=basinU+side*(half+1.8),walkBottom=level(u,2);
    for(let i=0;i<39;i++){const depth=0.85,v=2+(i+0.5)*depth,top=Math.max(walkBottom,level(u,v+depth/2))+0.15;
      slab(u,v,3.0,depth,top-0.7,top,i%3?"#d3cfc3":"#c9c6bb");}
  }
  // 광장의 두 지붕. 왼쪽은 유리 벽을 두른 낮은 직사각형, 오른쪽은 중앙이 열린 정사각 차양.
  const bronze="#566564",cap="#c5c7c0";
  const glazing=new T.MeshStandardMaterial({color:0x728b84,roughness:0.22,transparent:true,opacity:0.62,depthWrite:false});
  const shelter=(u,v,w,d,open)=>{
    const floor=level(u,v)+0.14,roof=floor+(open?3.55:2.8);
    slab(u,v,w,d,Math.min(level(u-w/2,v-d/2),level(u+w/2,v-d/2))-0.3,floor,"#b6b5aa");
    if(open){
      for(const z of [-1,1])slab(u,v+z*(d/2-0.69),w,1.38,roof-0.27,roof,cap);
      for(const x of [-1,1])slab(u+x*(w/2-0.69),v,1.38,d-2.76,roof-0.27,roof,cap);
    }else slab(u,v,w,d,roof-0.24,roof,cap);
    const panels=[];
    for(const s of [-1,1]){const z=v+s*(d/2-0.32),bot=open?floor+0.14:floor,top=open?floor+1.12:roof-0.26;
      for(const x of [u-w/2+0.35,u,u+w/2-0.35])slab(x,z,0.12,0.12,floor,roof-0.16,bronze);
      if(open||s===-1){const p=at(u,z);panels.push(box("#ffffff",p[0],(bot+top)/2,p[1],w-0.7,top-bot,0.055,angle));
        slab(u,z,w-0.7,0.085,top,top+0.07,bronze);}
    }
    for(const s of [-1,1]){const x=u+s*(w/2-0.35),p=at(x,v),top=open?floor+1.12:roof-0.26;
      panels.push(box("#ffffff",p[0],(floor+top)/2,p[1],0.055,top-floor,d-0.65,angle));
      slab(x,v,0.085,d-0.65,top,top+0.07,bronze);}
    const glass=new T.Mesh(merge(panels),glazing);st.g.add(glass);
  };
  shelter(8.25,7,9.8,3.8,false);shelter(89.6,12.1,10,9.5,true);
  // 순환도로와 학생회관 쪽 측면의 나무. 잔디 한가운데는 시야를 열어 둔다.
  for(const v of [-52,-37,-22])tree(st,"zel",...at(97.4,v),0.71);
  {const p=CJ[2],cc=centroid(CJ);const dx=p[0]-cc[0],dz=p[1]-cc[1],l=Math.hypot(dx,dz);const x=p[0]+dx/l*4.5,z=p[1]+dz/l*4.5;board(st,0,x,z,Math.atan2(-dx,-dz)+Math.PI);}
  // 소풍 돗자리 (봄, 여름, 가을 낮, 비 안 올 때)
  {const pm=[];for(let i=0;i<7;i++){for(let tries=0;tries<20;tries++){const x=-90+rnd()*110,z=95+rnd()*115;if(pip(x,z,CJ)&&edgeDist(x,z,CJ)>7){pm.push(xf(PROTO.mats[i%5],x,Y(x,z)+0.08,z,rnd()*6.28));break;}}}
    const m=new T.Mesh(merge(pm),MAT);m.receiveShadow=true;m.visible=false;st.det.add(m);st.picnic=m;}
  // 총장잔디 서남 모서리 목재 파고라 쉼터 (산책로 변, 잔디 바깥, 추가 그리기 호출 0)
  {const p=CJ[4],cc=centroid(CJ);const dx=p[0]-cc[0],dz=p[1]-cc[1],l=Math.hypot(dx,dz)||1;
    const px=p[0]+dx/l*3.6,pz=p[1]+dz/l*3.6;
    if(!bAt(px,pz,2.5)&&!onRd(px,pz,2.2)){const ang=Math.atan2(-dx,-dz),y=Y(px,pz);
      const pg=[box(C.granite,0,-0.1,0,4.6,0.45,3.2)];
      for(const x0 of [-2.05,2.05])for(const z0 of [-1.35,1.35])pg.push(box(C.iron,x0,1.4,z0,0.14,2.8,0.14));
      pg.push(box(C.woodD,0,2.78,-1.35,4.6,0.16,0.16),box(C.woodD,0,2.78,1.35,4.6,0.16,0.16));
      for(let i=-5;i<=5;i++)pg.push(box(C.wood,i*0.4,2.9,0,0.1,0.12,3.15));
      pg.push(box(C.wood,0,0.52,-0.85,3.4,0.08,0.52),box(C.wood,0,0.52,0.85,3.4,0.08,0.52));
      for(const z0 of [-0.85,0.85])for(const x0 of [-1.3,1.3])pg.push(box(C.iron,x0,0.3,z0,0.08,0.42,0.42));
      st.parts.push(xf(merge(pg),px,y,pz,ang));}}
  st.cull=[{P:CJ,inset:1},{P:rect(-2,99,0,39),inset:0.6},{P:laneRing,inset:.35}];}

/* ═════════ 2) 아크로폴리스 + 3) 중앙도서관 앞 계단 ═════════ */
const acroData={flights:[]};
const ACRO=[[1,262],[63,202],[104,247],[64,288],[39,311],[6,321],[-15,278]];
{const st=L("acro",60);const pavement=overlay(st,ACRO,"granite",{lift:0.11,maxE:2.5,uv:(x,z)=>[x/6,z/6]});
  plaza.add(pavement.geometry);
  acroData.paving=pavement;
  guideBlocks(forecourt);
  API.plazaFloor=plaza.at;
  // 대자보 벽: 학생회관 쪽 낮은 벽에 색색 종이
  {const ax=-6,az=283,ang=Math.atan2(21,45)+Math.PI/2;const ps=[box("#d9d2c4",0,0.9,0,7.5,1.8,0.25),box("#8c8578",0,1.84,0,7.7,0.1,0.35)];
    const cols=["#fff8dc","#ffffff","#ffe4b5","#f5f5f5","#fff0f5","#e0ffe0","#ffffe0"];for(let i=0;i<9;i++){const w=0.55+rnd()*0.35,h=0.7+rnd()*0.35;ps.push(box(cols[i%7],-3.3+i*0.8,0.95+(rnd()-.5)*0.3,0.14,w,h,0.01));ps.push(box(i%3?"#1a1a1a":"#c0392b",-3.3+i*0.8,1.18+(rnd()-.5)*0.2,0.15,w*0.7,0.06,0.005));}
    const g=merge(ps);if(!bAt(ax,az,0.2))st.detParts.push(xf(g,ax,Y(ax,az),az,ang));}
  // 아크로폴리스 화강석 2단 야외 단상 + 석조 플랜터 (계단 바깥 열린 광장 중앙, 추가 그리기 호출 0)
  {const sx=24,sz=296,ang=Math.atan2(1,-1);
    if(!bAt(sx,sz,3.5)&&!onRd(sx,sz,2.5)){const sg=merge([box(C.granite,0,-0.08,0,8.0,0.52,4.2),box("#cfc9be",0,0.28,0,7.0,0.24,3.4),box(C.graniteD,-3.2,0.55,1.15,1.2,0.38,0.52),box(C.graniteD,3.2,0.55,1.15,1.2,0.38,0.52)]);
      st.parts.push(xf(sg,sx,Y(sx,sz),sz,ang));}
    for(const [px,pz,pa] of [[15,288,ang],[33,304,ang]]){if(!bAt(px,pz,1.5)&&!onRd(px,pz,1.5)){
      const pl=merge([box(C.granite,0,0.08,0,2.8,0.85,1.3),box(C.graniteD,0,0.54,0,2.9,0.08,1.4),box("#4e7a3c",0,0.68,0,2.4,0.34,0.95),part(G_ICO,"#5d8e46",-0.6,0.92,0,0,0,0,0.75,0.45,0.65),part(G_ICO,"#4a7639",0.55,0.9,0,0,0,0,0.8,0.42,0.65)]);
      st.parts.push(xf(pl,px,Y(px,pz),pz,pa));}}}
  // 행정관 쪽 벤치 줄, 화분, 가로등
  for(let i=0;i<5;i++){const t=(i+0.5)/5,x=1+(63-1)*t+7*Math.cos(Math.PI/4),z=262+(202-262)*t+7*Math.sin(Math.PI/4);bench(st,x,z,Math.atan2(1,1));}
  for(const [x,z] of [[30,240],[60,226],[86,252],[45,292],[10,300],[20,270]])if(!bAt(x,z,0.5))lamp(st,x,z);
  for(const [x,z] of [[38,232],[70,236],[24,284]])tree(st,"zel",x,z,1.1);
  board(st,1,12,262,Math.atan2(45-12,262-262));
  st.cull=[{P:ACRO,inset:0}];}
const acroLawn=L("libsteps",38);
// Join both flights to the upper plaza and to one walkable planted slope.
// Build it once, using the same vertices for the visible skin and the floor.
function acroGarden(st,paving,flights){
  if(flights.length!==2)return;
  const [right,left]=flights.sort((a,b)=>a.ax-b.ax),rows=42;
  const at=(f,s,w,run=0)=>[f.ax+(s*f.length+run)*f.ux-w*f.uz,f.az+(s*f.length+run)*f.uz+w*f.ux];
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const stone=[],lawn=[],rim=[];
  function point(p,y){return [p[0],y,p[1]];}
  function face(out,a,b,c){
    if((b[0]-a[0])*(c[2]-a[2])>(c[0]-a[0])*(b[2]-a[2]))out.push(...a,...c,...b);
    else out.push(...a,...b,...c);
  }
  function strip(out,a,b){
    if(!a)return;
    for(let j=0;j+1<a.length;j++){
      face(out,a[j],b[j],a[j+1]);
      face(out,a[j+1],b[j],b[j+1]);
    }
  }
  const height=p=>Math.max(gH(...p)+.05,plaza.at(...p)??-Infinity);
  const previous=new Map();
  function band(out,key,row){strip(out,previous.get(key),row);previous.set(key,row);}
  for(let i=0;i<=rows+6;i++){
    const s=Math.min(i/rows,1),run=Math.max(0,i-rows)*.86;
    const tail=Math.max(0,run-3.42)*.32;
    const toe=(f,w)=>{
      const p=at(f,s,w,run),base=height(p);
      if(i===0)return point(p,base+.038);
      const t=s*f.length;
      const y=s===1?f.height(t,w):(f.height(t-.31,w)+f.height(t+.15,w))*.5;
      return point(p,run?Math.max(base+.036,y+(base-y+.026)*run/5.16)-tail:y-.014);
    };
    for(const f of [right,left]){
      const key=f===right?"r":"l";
      if(i>=rows){
        const apron=Array.from({length:13},(_,j)=>toe(f,f.half*(j/6-1)));
        band(stone,key,apron);
      }
      // Granite caps continue the rise along each low cheek wall.
      for(const sign of [-1,1]){
        const [,level]=toe(f,sign*f.half);
        const q=[0,.47].map(offset=>point(at(f,s,sign*(f.half+offset),run),level+.047));
        const last=previous.get(key+sign);
        if(last){
          for(const side of [0,1]){
            const [a,b]=side===(sign>0?1:0)?[last[side],q[side]]:[q[side],last[side]];
            const down=([x,y,z])=>[x,y-.42,z];
            rim.push(...a,...b,...down(b),...a,...down(b),...down(a));
          }
        }
        band(rim,key+sign,q);
      }
    }
    const verge=(a,sa,b,sb,key)=>{
      const start=toe(a,sa*a.half),end=b?toe(b,sb*b.half):null;
      const p=at(a,s,sa*(a.half+.47),run),q=b?at(b,s,sb*(b.half+.47),run):at(a,s,sa*(a.half+14.7),run);
      const row=[];
      for(let j=0;j<=10;j++){
        const w=j/10,loc=mix(p,q,w),y=height(loc);
        const fitted=start[1]+((end?end[1]:y+.034-tail)-start[1])*w;
        const edge=j===0||j===10&&end;
        row.push(point(loc,edge?fitted:Math.max(y+.058-tail,fitted+.085*Math.sin(w*Math.PI))));
      }
      band(lawn,key,row);
    };
    verge(right,1,null,0,"west");
    verge(right,-1,left,1,"central");
    verge(left,-1,null,0,"east");
  }
  function mesh(points){
    const geo=new T.BufferGeometry(),uv=[];
    for(let i=0;i<points.length;i+=3)uv.push(points[i]/6,points[i+2]/6);
    geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    plaza.add(geo);
    return geo;
  }
  const grass=new T.Mesh(mesh(lawn),ovMat("lawn"));
  grass.receiveShadow=true;grass.name="acro-garden";st.g.add(grass);
  paving.geometry=merge([paving.geometry,mesh(stone)],true);
  const edging=mesh(rim);
  st.parts.push(part(edging,"#e3e1dd"));
  // A line of shade trees, with clipped shrubs on either side of the steps.
  // Keep local variations independent from the rest of the campus.
  const host=LMS.find(o=>o.id==="acro");
  for(const [j,s] of [.16,.46,.76].entries()){
    const [x,z]=mix(at(right,s,-right.half),at(left,s,left.half),.5);
    host.trees.push({sp:"zel",x,z,y:plaza.at(x,z),s:.98+.08*j,ry:4*j,j:.32+.21*j});
  }
  // A few clipped azalea groups leave the middle open around the zelkovas.
  // Keep the sequence local so no other landmark changes between loads.
  let state=505;
  const random=()=>((state=state*16807%2147483647)/2147483647);
  function bush(p,scale,round){
    const y=plaza.at(...p);
    if(y==null||onRd(...p,.8)||bAt(...p,.7))return;
    const shade=["#43582e","#627a39","#4a6535","#708747","#7c8749","#546d32"][Math.floor(random()*6)];
    const h=(.84+random()*.39)*scale;
    const crown=part(round?G_ICO:G_ICO0,shade,p[0],y+.14*h,p[1],0,random()*6.28,0,1.78*scale,h,(1.16+random()*.55)*scale);
    st.detParts.push(shadeY(crown,.45));
  }
  for(const f of [right,left]){
    const sign=f===right?1:-1;
    for(const s of [.09,.31,.6,.88]){
      const t=s+random()*.03;
      const side=-sign*(f.half+1.48);
      bush(at(f,t,side),.77+random()*.24,true);
      if(random()>.45)bush(at(f,t+.03,side),.76,false);
    }
    for(const [u,v] of [[.16,4.5],[.36,8.9],[.44,2.5],[.56,6.1],[.69,3.2],[.76,10.7],[.86,6.7]]){
      const s=u+random()*.06-.03,w=v+random()-.5;
      const point=(ds,dw)=>at(f,s+ds,sign*(f.half+Math.max(1.48,w+dw)));
      bush(point(0,0),1.26+random()*.54,true);
      const count=3+Math.floor(random()*4);
      for(let j=0;j<count;j++){
        const angle=6.28*(j+random()*.4)/count,dist=1.5+random()*1.16;
        const size=.74+random()*.56;
        bush(point(Math.cos(angle)*dist/f.length,Math.sin(angle)*dist),size,size>1.09);
      }
    }
  }
}
function stairPlan(L2,dh){let n;if(L2<12)n=Math.max(2,Math.round(L2/0.42));else n=clamp(Math.round(dh/0.13),Math.ceil(L2/4.5),Math.floor(L2/0.4));n=Math.min(n,70);
  const rise=clamp(dh/n,L2>18?0.1:0.07,Math.max(dh+0.5,L2>18?n*0.1:0)/n);return {n,rise,d:L2/n};}

/* ═════════ 4) 원형 광장 ═════════ */
{const st=L("circle",20);const CP=[[50.7,341.1],[65.4,356.6],[52.1,368.7],[37.6,353.1],[43.9,347.6]];const [cx,cz]=centroid(CP);const R=13.5;
  overlay(st,circlePoly(cx,cz,R,40),"circle",{lift:0.08,maxE:2.5,uv:(x,z)=>[(x-cx)/(2*R)+0.5,0.5-(z-cz)/(2*R)]});curb(st,circlePoly(cx,cz,R,28),0.14,0.24);
  for(let i=0;i<6;i++){const a=i/6*6.283+0.3,x=cx+Math.cos(a)*(R-1.4),z=cz+Math.sin(a)*(R-1.4);if(!bAt(x,z,0.3))bench(st,x,z,Math.atan2(cx-x,cz-z));}
  for(let i=0;i<4;i++){const a=i/4*6.283+1.0;lamp(st,cx+Math.cos(a)*(R+1),cz+Math.sin(a)*(R+1));}
  for(let i=0;i<5;i++){const a=i/5*6.283+0.7;tree(st,i%2?"cherry":"zel",cx+Math.cos(a)*(R+4.5),cz+Math.sin(a)*(R+4.5),0.9);}
  board(st,13,cx+R+2.5,cz-3,-Math.PI/2);st.cull=[{P:circlePoly(cx,cz,R+1,16),inset:0}];}

// The pond uses the existing campus reflection probe. No mirrored scene render.
const JA_FOUNTAINS=[[103.8,154.5],[91.6,147.5]],JA_LAMPS=[[82,137],[113,166]];
// Pond uniforms are live as soon as the surface joins the scene, even
// while the remaining landmarks are being constructed.
let sunL=null;scene.traverse(o=>{if(o.isDirectionalLight&&!sunL)sunL=o;});
function pondSurface(P,level){
  // Sample the same refined bed used by the ground and fishing at build time.
  const surface=drape(P,{flatY:level,maxE:2.5,uv:(x,z)=>[level-gH(x,z),0]});
  // One filtered noise tile breaks up repeated waves. Mips average distant ripples.
  const texels=new Uint8Array(64*64*4);
  let state=47;
  for(let i=0;i<texels.length;i++){
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    texels[i]=state>>>24;
  }
  const wind=new T.DataTexture(texels,64,64);
  wind.wrapS=wind.wrapT=T.RepeatWrapping;wind.generateMipmaps=true;
  wind.magFilter=T.LinearFilter;wind.minFilter=T.LinearMipmapLinearFilter;wind.needsUpdate=true;
  const sky=G.skyDome?.material?.uniforms||{};
  const u={...T.UniformsLib.fog,uT:WU.uT,uRain:WU.uRain,uFrozen:WU.uFrozen,uSun:WU.uSun,uSunI:WU.uSunI,
    uTop:sky.top||WU.uSky,uHor:sky.hor||WU.uSky,uHaze:sky.uSunHaze||WU.uSky,uScat:sky.uScat||{value:0},
    uJets:{value:new T.Vector4(...JA_FOUNTAINS[0],...JA_FOUNTAINS[1])},
    uLamps:{value:JA_LAMPS.map(([x,z])=>new T.Vector4(x,gH(x,z)+3.95,z,onRd(x,z)?0:1))},
    uWind:{value:wind},uProbe:{value:null},uProbeMix:{value:0},uLight:{value:new T.Color()},uNight:{value:0}};
  const m=new T.ShaderMaterial({fog:true,uniforms:u,vertexShader:`
    varying vec3 vW;
    varying float vDepth;
    #include <fog_pars_vertex>
    void main(){
      vDepth=uv.x;
      vW=(modelMatrix*vec4(position,1.)).xyz;
      vec4 mvPosition=viewMatrix*vec4(vW,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,fragmentShader:`
    uniform vec3 uSun,uLight,uTop,uHor,uHaze;
    uniform float uT,uSunI,uFrozen,uRain,uProbeMix,uScat,uNight;
    uniform vec4 uJets,uLamps[2];
    uniform sampler2D uWind;
    uniform samplerCube uProbe;
    varying vec3 vW;
    varying float vDepth;
    #include <fog_pars_fragment>
    float hash(vec2 p){
      p=fract(p*vec2(123.34,456.21));
      p+=dot(p,p+45.32);
      return fract(p.x*p.y);
    }
    float glint(vec3 ray,vec4 lamp){
      vec3 toLight=lamp.xyz-vW;
      float k=clamp(dot(ray,normalize(toLight)),0.,1.);
      return lamp.w*(.72*pow(k,1500.)+.075*pow(k,170.))/(1.+.0015*dot(toLight,toLight));
    }
    void main(){
      vec2 p=vW.xz;
      vec3 eye=cameraPosition-vW;
      float distanceToEye=length(eye);
      vec3 v=eye/max(distanceToEye,.001);
      float deep=smoothstep(.24,1.8,vDepth);
      float light=.13+.87*uSunI;
      vec3 col;
      if(uFrozen>.5){
        float seam=smoothstep(.989,1.,abs(sin(p.x*.9+1.5*sin(p.y*.7))));
        float frost=.36+.58*uSunI-.08*seam-.04*hash(floor(p*3.));
        col=mix(vec3(.88,.92,.93),vec3(.65,.78,.87),deep)*frost;
      }else{
        // Light wind over long waves, smaller ripples fade before they alias.
        float nearWater=1.-smoothstep(16.,68.,distanceToEye);
        vec2 uvWind=mat2(.038,-.042,.016,.10)*p-vec2(.007,.023)*uT;
        vec4 wind=texture2D(uWind,uvWind)-.5;
        vec2 slope=vec2(sin(dot(p,vec2(1.6,1.1))-uT*1.3+wind.b),
                        cos(dot(p,vec2(-.8,2.1))+uT*1.7+wind.a))*.014;
        slope+=wind.rg*vec2(.065,.111)*nearWater;
        vec2 a=p-uJets.xy,b=p-uJets.zw;
        vec2 d=dot(a,a)<dot(b,b)?a:b;
        float r=length(d),wake=0.,foam=0.;
        if(nearWater>0.){
          wake=cos(r*10.-uT*5.+slope.x*18.)*nearWater;
          slope+=d/max(.6,r)*wake*.046*(1.-smoothstep(.8,5.5,r));
          foam=(1.-smoothstep(.62,1.52,r+wind.b*.55))*(.22+.06*wake+.31*wind.a)*nearWater;
          if(uRain>.01){
            vec2 cell=p*1.5;
            float h=hash(floor(cell)),phase=fract(uT*1.25+h);
            vec2 f=fract(cell)-.5+vec2(h-.5,fract(h*17.)-.5)*.22;
            float dist=length(f);
            float ring=sin((dist-phase*.38)*54.)*(1.-smoothstep(.23,.38,dist))*(1.-phase);
            slope+=f/max(.02,dist)*ring*uRain*nearWater*.13;
          }
        }
        vec3 n=normalize(vec3(slope.x,1.,slope.y));
        vec3 ray=reflect(-v,n);
        float fr=.095+.72*pow(1.-clamp(dot(v,n),0.,1.),3.);
        float sun=clamp(dot(ray,uSun),0.,1.);
        vec3 horizon=mix(uHor,uHaze,uScat*pow(sun,5.));
        vec3 reflected=mix(horizon,uTop,sqrt(max(0.,ray.y)));
        if(uProbeMix>0.)reflected=mix(reflected,min(textureCube(uProbe,ray).rgb,vec3(1.6)),uProbeMix);
        vec3 bed=mix(vec3(.145,.18,.10),vec3(.013,.079,.078),deep)*light;
        float edge=smoothstep(.19,.42,vDepth);
        col=mix(bed,reflected,fr)*(.58+.42*edge);
        col+=uLight*(pow(sun,980.)*1.8+pow(sun,62.)*.12)*uSunI*(1.-.8*uRain);
        if(uNight>.01)col+=vec3(1.,.61,.23)*uNight*(glint(ray,uLamps[0])+glint(ray,uLamps[1]));
        col+=vec3(.8,.94,1.)*light*foam;
      }
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`});
  const w=new T.Mesh(surface,m);
  m.addEventListener("dispose",()=>wind.dispose());
  w.name="lm-jaha-water";
  w.onBeforeRender=()=>{
    // The renderer can replace the cube on a tier change or context restore.
    const render=window.Render,tier=render?.tier;
    u.uProbe.value=(tier==="high"||tier==="mid")&&render.envMap?render.envCube:null;
    u.uProbeMix.value=u.uProbe.value?(tier==="high" ? .86 : .58):0;
    if(sunL)u.uLight.value.copy(sunL.color);
    u.uNight.value=sky.sunDir?clamp((.04-sky.sunDir.value.y)*7,0,1):0;
  };
  return w;
}

/* ── 연못: 수면 + 둑 깔개 + 낮은 쪽 돌 축대 ── */
const G_REED=solidUnit(new T.ConeGeometry(.5,1,5));const BERM1=[0.9,0.9,0.9],BERM2=[1,1,1];const BERMMAT=new T.MeshLambertMaterial({vertexColors:true,color:0x6f9446});
function pond(st,P,level,o={}){
  const w=pondSurface(P,level);st.g.add(w);
  const n=P.length,parts=[],starts=[],ends=[],berm={pos:[],nor:[],col:[]};
  const tri=(p1,p2,p3,c)=>{const ax=p2[0]-p1[0],ay=p2[1]-p1[1],az=p2[2]-p1[2],bx=p3[0]-p1[0],by=p3[1]-p1[1],bz=p3[2]-p1[2];let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;if(ny<0){[p2,p3]=[p3,p2];nx=-nx;ny=-ny;nz=-nz;}const l=Math.hypot(nx,ny,nz)||1;
    for(const q of [p1,p2,p3]){berm.pos.push(q[0],q[1],q[2]);berm.nor.push(nx/l,ny/l,nz/l);berm.col.push(c[0],c[1],c[2]);}};
  // Reuse the signed depth to merge exposed slivers into the seasonal berm.
  // The opaque water already covers every other triangle of the bank.
  if(!o.noBank){
    const {position,uv}=w.geometry.attributes;
    const lip=i=>{
      const x=position.getX(i),z=position.getZ(i);
      return [x,level-uv.getX(i)+(RDQ(x,z) ? .005 : .04),z];
    };
    const ix=w.geometry.index.array;
    for(let i=0;i<ix.length;i+=3){
      const a=ix[i],b=ix[i+1],c=ix[i+2];
      if(Math.min(uv.getX(a),uv.getX(b),uv.getX(c))>.04)continue;
      tri(lip(a),lip(b),lip(c),BERM1);
    }
  }
  const bankStart=berm.pos.length;
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];if(o.skip&&o.skip(a,b))continue;const L2=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L2<0.3)continue;const k=Math.max(1,Math.ceil(L2/1.4)),ang=Math.atan2(b[0]-a[0],b[1]-a[1]);
    let nx=(b[1]-a[1])/L2,nz=-(b[0]-a[0])/L2;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(pip(mx+nx*0.4,mz+nz*0.4,P)){nx=-nx;nz=-nz;}// 바깥쪽
    const S=[];for(let j=0;j<=k;j++){const x=a[0]+(b[0]-a[0])*j/k,z=a[1]+(b[1]-a[1])*j/k,g=gH(x,z);const low=g<level+0.22;const wd=low?clamp((level+0.2-g)*1.9,0.8,4.5):0;S.push({x,z,g,low,wd});}
    for(let j=0;j<k;j++){const s0=S[j],s1=S[j+1],x=(s0.x+s1.x)/2,z=(s0.z+s1.z)/2;
      if(s0.low||s1.low){parts.push(box(j%2?"#9d988f":"#aaa59b",x,level+0.04,z,0.5,0.42,L2/k+0.03,ang));// 낮은 돌 갓돌
        // 잔디 둑: 갓돌 바깥에서 땅까지 비탈
        const w0=Math.max(s0.wd,0.6),w1=Math.max(s1.wd,0.6);const i0=[s0.x+nx*0.25,level+0.2,s0.z+nz*0.25],i1=[s1.x+nx*0.25,level+0.2,s1.z+nz*0.25];
        const o0x=s0.x+nx*(0.25+w0),o0z=s0.z+nz*(0.25+w0),o1x=s1.x+nx*(0.25+w1),o1z=s1.z+nz*(0.25+w1);const o0=[o0x,Math.min(level+0.2,gH(o0x,o0z))-0.04,o0z],o1=[o1x,Math.min(level+0.2,gH(o1x,o1z))-0.04,o1z];
        if(j===0)starts[i]=[i0,o0];
        if(j===k-1)ends[(i+1)%n]=[i1,o1];
        const c=j%2?BERM1:BERM2;tri(i0,i1,o1,c);tri(i0,o1,o0,c);}
      else if(rnd()<0.35)rock(st,x,z,0.5+rnd()*0.5,0,true);}}
  // Each bank strip ends on its own outward normal. Fill the open wedge
  // between the two sides without moving the shoreline or the stone edging.
  for(let i=0;i<n;i++){
    if(!ends[i]||!starts[i])continue;
    const [x,z]=P[i],center=[x,level+.24,z];
    let [inner,outer]=ends[i];
    const [last,foot]=starts[i];
    const angle=p=>Math.atan2(p[2]-z,p[0]-x),a=angle(inner),diff=angle(last)-a;
    const turn=Math.atan2(Math.sin(diff),Math.cos(diff)),steps=Math.ceil(Math.abs(turn)/.55);
    const radius=Math.hypot(outer[0]-x,outer[2]-z);
    for(let k=1;k<=steps;k++){
      const t=a+turn*k/steps,dx=Math.cos(t),dz=Math.sin(t),u=x+radius*dx,v=z+radius*dz;
      const p=k===steps?last:[x+.25*dx,level+.2,z+.25*dz];
      const q=k===steps?foot:[u,Math.min(level+.2,gH(u,v))-.04,v];
      tri(center,inner,p,BERM1);tri(inner,p,q,BERM1);tri(inner,q,outer,BERM1);
      inner=p;outer=q;
    }
  }
  if(berm.pos.length){
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(berm.pos,3));
    g.setAttribute("normal",new T.Float32BufferAttribute(berm.nor,3));
    g.setAttribute("color",new T.Float32BufferAttribute(berm.col,3));
    const m=new T.Mesh(g,BERMMAT);m.name="lm-jaha-bank";m.receiveShadow=true;st.g.add(m);
    window.Jahayeon?.setBank?.(g.attributes.position.array.subarray(bankStart));
  }
  // 얕은 물가(땅이 수면보다 높은 곳): 갈대 덤불
  if(o.reeds){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}
    for(let x=x0;x<x1;x+=1.5)for(let z=z0;z<z1;z+=1.5){const xx=x+(rnd()-.5),zz=z+(rnd()-.5),g=gH(xx,zz);if(!pip(xx,zz,P)||g<level+0.03||rnd()<0.5)continue;
      for(let q=0;q<4;q++){const h=0.7+rnd()*0.8;st.detParts.push(part(G_REED,rnd()<0.7?"#7a9a46":"#a8a25a",xx+(rnd()-.5)*0.7,g+h/2,zz+(rnd()-.5)*0.7,(rnd()-.5)*0.25,0,(rnd()-.5)*0.25,0.07,h,0.07));}}}
  if(parts.length)st.parts.push(...parts);return w;}

// Former Gwanak Pool: dry paving, benches and the retained painted wall.
{
  const site=D.a.find(a=>a.t==="square"&&a.n==="옛 관악풀장 쉼터");
  if(site){
    const st=L("formerpool",32),P=site.p;
    const dx=P[1][0]-P[0][0],dz=P[1][1]-P[0][1],length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,ang=Math.atan2(ux,uz);
    const inner=P.map(([x,z])=>[360+(x-360)*.88,963+(z-963)*.85]);
    overlay(st,inner,"formerpool",{lift:.035,maxE:1.5,uv:(x,z)=>[(x*ux+z*uz)/4.8,(-x*uz+z*ux)/4.8]});
    const [canvasWall,paint]=canvas(512,96);paint.fillStyle="#999a90";paint.fillRect(0,0,512,96);
    // Recreate the faded paint colours in the historical wall without inventing lettering.
    for(let i=0;i<105;i++){
      const x=i*5,level=24+12*Math.sin(i*.85);
      paint.strokeStyle=["#657b87","#62635b","#9e8e54","#6d8e80","#977a70"][i%5];
      paint.lineWidth=1+(i%3);paint.beginPath();paint.moveTo(x,66);
      paint.quadraticCurveTo(x-7,level,x+2,level+8);paint.lineTo(x+8,65-(i%5)*4);paint.stroke();
    }
    const panelMat=new T.MeshLambertMaterial({map:srgb(new T.CanvasTexture(canvasWall)),side:T.DoubleSide});
    const panels=[];
    for(let i=0;i<8;i++){
      const f=.08+i*.11,x=P[3][0]+(P[2][0]-P[3][0])*f,z=P[3][1]+(P[2][1]-P[3][1])*f,y=gH(x,z),span=length*.11;
      st.parts.push(box("#97958c",x,y+.59,z,.32,1.2,span,ang));
      const face=new T.PlaneGeometry(span,1),uv=face.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))/8);
      face.rotateY(ang+Math.PI/2);face.translate(x+uz*.17,y+.6,z-ux*.17);panels.push(face.toNonIndexed());face.dispose();
    }
    st.g.add(new T.Mesh(merge(panels,true),panelMat));
    for(const f of [.24,.65]){
      const x=P[0][0]+dx*f-uz*1.75,z=P[0][1]+dz*f+ux*1.75;bench(st,x,z,ang+Math.PI/2);
    }
    st.cull=[{P:inner,inset:0}];
  }
}

/* ═════════ 5) 자하연 + 오작교 터 ═════════ */
const JA=[[76.3,144.6],[88.3,158.0],[109.2,165.5],[117.0,153.0],[86.4,131.4]];
{const st=L("jaha",40);const jc=centroid(JA);const level=window.Jahayeon?.waterY??((G.hAt?G.hAt(jc[0],jc[1]):gH(jc[0],jc[1]))-0.03);st.level=level;
  pond(st,JA,level,{reeds:true});
  // OSM 분수 두 곳: 분수 받침 + 물줄기 점
  const sp=[];for(const [x,z] of JA_FOUNTAINS){st.parts.push(cyl("#8d8a84",x,level+0.05,z,0.55,0.25,G_CYL16),cyl("#6f6c66",x,level+0.22,z,0.12,0.2));
    sp.push({x,y:level+0.3,z,n:160,spread:0.4,up:6.2,period:1.3,size:0.3},{x,y:level+0.25,z,n:80,spread:1.5,up:2.4,period:0.9,size:0.22});jet(st,x,level+0.3,z,1.9,0.09);}
  const pts=sprayPoints(sp);st.g.add(pts);st.spray=pts;
  // 연잎 (봄, 여름), 둘레 버드나무, 벚나무, 벤치, 안내판
  {const lp=[];for(let i=0;i<16;i++){const x=78+rnd()*12,z=139+rnd()*12;if(pip(x,z,JA)&&gH(x,z)<level-0.1)lp.push(cyl(i%4?"#4f8240":"#5f9a4a",x,level+0.02,z,0.28+rnd()*0.18,0.02,G_CYL),...(i%5===0?[part(G_ICO,"#f6a7c1",x,level+0.12,z,0,0,0,0.18,0.14,0.18)]:[]));}
    if(lp.length){const m=new T.Mesh(merge(lp),MAT);st.det.add(m);st.lily=m;}}
  ring(JA,10,-4).forEach((p,i)=>{tree(st,i%3===1?"cherry":"willow",p.x,p.z,0.95);});
  ring(JA,13,-2.2).forEach((p,i)=>{if(i%2===0)bench(st,p.x,p.z,Math.atan2(-p.nx,-p.nz)+Math.PI);});
  // 자하연 수변 목재 전망 데크 (서북쪽 둑 가장자리, 수면 위로 살짝 내민 목재 데크 + 지지 기둥)
  {const ax=86.4,az=131.4,bx=76.3,bz=144.6,dx=bx-ax,dz=bz-az,L2=Math.hypot(dx,dz)||1;
    const ux=dx/L2,uz=dz/L2,ang=Math.atan2(ux,uz);let nx=-uz,nz=ux;if(!pip((ax+bx)/2+nx,(az+bz)/2+nz,JA)){nx=-nx;nz=-nz;}
    const cx=(ax+bx)/2+nx*0.65,cz=(az+bz)/2+nz*0.65,dy=level+0.26;
    window.Jahayeon?.addDeck?.(cx,cz,ux,uz,6.2,2.7,dy+.045);
    const dp=[box(C.woodD,0,-0.08,0,2.7,0.12,6.2),box(C.graniteD,-1.28,0.03,0,0.22,0.16,6.4)];
    for(let i=-13;i<=13;i++)dp.push(box(i%2?C.wood:"#a8764c",0.06,0.02,i*0.22,2.45,0.05,0.18));
    for(const z0 of [-2.8,-0.95,0.95,2.8])for(const x0 of [-0.95,1.05])dp.push(cyl(C.woodD,x0,-0.55,z0,0.09,0.95,G_CYL6));
    for(const z0 of [-2.85,2.85])dp.push(cyl(C.iron,1.12,0.34,z0,0.055,0.68,G_CYL6));
    st.parts.push(xf(merge(dp),cx,dy,cz,ang));}
  {const x=121.5,z=154.5;board(st,2,x,z,Math.atan2(117-x,153-z)+Math.PI);}
  for(const [x,z] of JA_LAMPS)lamp(st,x,z);
  st.cull=[{P:JA,inset:0}];
  // 오작교 터: 연못 서쪽 좁은 끝에 나무 기둥 + 작은 판
  {const s2=L("ojak",8);const x=74.2,z=141.2,y=Y(x,z),ang=Math.atan2(x-jc[0],z-jc[1]);
    s2.parts.push(xf(merge([cyl(C.woodD,-0.45,0.5,0,0.07,1.0),cyl(C.woodD,0.45,0.5,0,0.07,1.0),part(G_BOX,C.woodD,0,0.95,-0.03,-0.3,0,0,1.06,0.3,0.04)]),x,y,z,ang));
    plate(s2,3,x+Math.sin(ang)*0.0,y+0.95,z+Math.cos(ang)*0.0,ang,1.0,0.25,false,-0.3);
    // 옛 다리 흔적처럼 물가에 놓인 돌 두 개
    rock(s2,76.5,143.6,0.6,0,false);rock(s2,77.6,145.0,0.5,0,false);}}

/* ═════════ 6) 정문 광장 + 7) 정문 예술 공원 ═════════ */
const GP=[[-247.5,-510.6],[-247.4,-506.7],[-245.5,-484.5],[-244.7,-476.7],[-223.6,-428.8],[-221.0,-424.5],[-218.2,-419.6],[-213.8,-415.4],[-205.2,-410.7],[-205.6,-414.7],[-206.1,-419.2],[-213.4,-494.3],[-213.2,-505.9],[-212.7,-509.9],[-212.2,-514.1],[-216.8,-514.6],[-218.3,-520.0],[-218.8,-526.8],[-237.9,-521.9],[-242.7,-520.1],[-245.3,-517.4],[-247.0,-514.3]];
const gatePos=(A&&A.gate)?[A.gate.position.x,A.gate.position.z]:[G.GATE[0],G.GATE[1]];const nearGate=(x,z,r=15)=>Math.hypot(x-gatePos[0],z-gatePos[1])<r;
{const st=L("gateplaza",70);overlay(st,GP,"brick",{lift:0.05,maxE:3.5,uv:(x,z)=>[x/4,z/4]});
  // 화단(계절 꽃) 줄: 광장 동쪽 가장자리
  for(let i=0;i<5;i++){const z=-500+i*16,x=-215.5+(z+500)*0.06;if(nearGate(x,z,18)||bAt(x,z,1))continue;const pl=merge([box(C.granite,0,0.3,0,2.4,0.6,7),box(C.soil,0,0.61,0,2.1,0.04,6.7)]);st.parts.push(xf(pl,x,gH(x,z),z,0.1));
    if(/[?&]beds=0/.test(location.search)){for(let k=0;k<22;k++)st.flowers.push(part(G_ICO0,"#ffffff",x+(rnd()-.5)*1.8,gH(x,z)+0.72,z+(rnd()-.5)*6.2,0,0,0,0.42,0.3,0.42));}
    else (window.__flowerBedQ=window.__flowerBedQ||[]).push({x,z,ry:0.1,w:2.0,d:6.5,y:gH(x,z)+0.63});}// 계절 꽃은 flowerbeds.js 가 여러 색으로
  for(let i=0;i<4;i++){const z=-505+i*20,x=-238+(z+505)*0.08;if(!nearGate(x,z))bench(st,x,z,Math.PI/2);if(!nearGate(x+1.5,z+9))lamp(st,x+1.5,z+9);}
  for(let i=-3;i<=3;i++){const x=-232+i*2.2,z=-523;if(!onRd(x,z,0.2))st.parts.push(xf(PROTO.bollard,x,gH(x,z),z));}
  for(const [x,z] of [[-242,-515],[-216,-512],[-240,-490],[-219,-470]])if(!nearGate(x,z,16))tree(st,"zel",x,z,1);
  board(st,14,-228,-508,Math.PI);st.cull=[{P:GP,inset:0}];}
const AP=[[-101.7,-430.1],[-148.6,-418.1],[-153.6,-418.5],[-190.4,-411.0],[-194.2,-412.1],[-198.4,-413.8],[-206.1,-419.2],[-213.4,-494.3],[-213.2,-505.9],[-212.7,-509.9],[-212.2,-514.1],[-206.1,-517.5],[-169.6,-537.5],[-143.8,-506.1],[-133.7,-490.9],[-129.6,-485.0]];
{const st=L("artpark",80);
  const plinth=(x,z,w=2.2,h=0.6)=>{const y=gH(x,z);st.parts.push(box(C.granite,x,y+h/2-0.1,z,w,h,w),box(C.graniteD,x,y+h-0.08,z,w+0.1,0.06,w+0.1));return y+h-0.05;};
  // ① 스테인리스 고리 (게임용 추상 조형)
  {const x=-176,z=-462,y=plinth(x,z,3.2);st.parts.push(part(new T.TorusGeometry(2.4,0.28,8,30),C.steel,x,y+2.45,z,0,0.6,0),part(new T.TorusGeometry(1.4,0.17,6,24),"#e6ebef",x,y+1.6,z,0.35,1.7,0));plate(st,9,x+1.65,y-0.32,z,Math.PI/2,0.9,0.22);}
  // ② 쌓은 돌
  {const x=-152,z=-445,y=plinth(x,z,2.8,0.4);const cs=["#7c7f84","#a29c92","#55585c","#b6afa3"];let yy=y;for(let i=0;i<4;i++){const h=0.8+rnd()*0.4,w=2.2-i*0.3;st.parts.push(box(cs[i],x+(rnd()-.5)*0.25,yy+h/2,z+(rnd()-.5)*0.25,w,h,w*0.8,rnd()*0.8));yy+=h;}plate(st,9,x,y-0.2,z+1.45,0,0.9,0.22);}
  // ③ 청동 물결: 돌아가며 올라가는 띠
  {const x=-190,z=-500,y=plinth(x,z,3.0,0.5);for(let i=0;i<26;i++){const t=i/25;st.parts.push(box(C.bronze,x+Math.sin(t*5)*0.5,y+0.25+t*4.6,z,2.1-t*0.8,0.2,0.36,t*2.8));}plate(st,9,x,y-0.25,z-1.55,Math.PI,0.9,0.22);}
  for(let i=0;i<10;i++){for(let k=0;k<20;k++){const x=-205+rnd()*100,z=-530+rnd()*115;if(pip(x,z,AP)&&edgeDist(x,z,AP)>4){tree(st,i%3===0?"pine":"zel",x,z,0.95);break;}}}
  for(const [x,z,a] of [[-170,-456,0.6],[-160,-452,-0.4],[-185,-492,2.6]])bench(st,x,z,a);}

/* ═════════ 8) 4·19 학생혁명 기념탑 (규장각 인근, 모양은 대략적 암시) ═════════ */
{const st=L("m419",40);const cx=-123,cz=-9,R=9.5;const y0=gH(cx,cz);
  overlay(st,circlePoly(cx,cz,R,36),"granite",{lift:0.08,maxE:2.5,uv:(x,z)=>[x/5,z/5]});curb(st,circlePoly(cx,cz,R,26),0.18,0.3,C.graniteD);
  // 3단 기단 + 서로 기대어 오르는 두 화강석 기둥(불꽃 암시) + 꼭대기 청동 갓
  const ps=[];for(let i=0;i<3;i++){const w=6-i*1.4;ps.push(box(i%2?"#c4bdb0":"#b5aea1",0,0.2+i*0.4,0,w,0.4,w));}
  for(const s of [-1,1]){ps.push(part(G_BOX,"#cfc8bb",s*0.55,6.6,0,0,0,-s*0.06,0.9,10.6,0.9));ps.push(part(G_BOX,"#bdb6a9",s*0.55,6.6,0.46,0,0,-s*0.06,0.6,10.4,0.04));}
  ps.push(part(G_CONE,C.bronze,0,12.4,0,0,0.785,0,1.3,1.2,1.3),box(C.bronze,0,1.6,0.52,1.1,0.5,0.06),box(C.bronze,0,1.6,-0.52,1.1,0.5,0.06));
  // 4·19 기념탑 앞 헌화대(화강석 제단) + 기념 석주 4기
  st.parts.push(xf(merge(ps),cx,y0-0.05,cz,0.4));
  // 원형 포장은 비탈을 따르므로 제단과 각 석주를 제자리의 포장 높이에 놓는다.
  const cs=Math.cos(0.4),sn=Math.sin(0.4);
  const paving=(u,v)=>gH(cx+u*cs+v*sn,cz-u*sn+v*cs)+0.08;
  const ax=cx+3.8*sn,az=cz+3.8*cs,ay=paving(0,3.8);
  const bottom=Math.min(...[-1.1,1.1].flatMap(u=>[-0.475,0.475].map(v=>paving(u,3.8+v))))-ay-0.08;
  st.parts.push(xf(merge([box("#c9c2b5",0,(bottom+0.84)/2,0,2.2,0.84-bottom,0.95),
    box("#dcd6ca",0,0.86,0,2.35,0.08,1.08),box(C.bronze,0,0.94,0,0.85,0.12,0.42)]),ax,ay,az,0.4));
  for(const sx of [-3.4,3.4])for(const sz of [-3.4,3.4]){
    const x=cx+sx*cs+sz*sn,z=cz-sx*sn+sz*cs,y=paving(sx,sz);
    st.parts.push(cyl(C.graniteD,x,y+0.38,z,0.16,0.92,G_CYL6),cyl("#dcd6ca",x,y+0.86,z,0.19,0.06,G_CYL6));
  }
  // 추모비 3기
  for(let i=0;i<3;i++){const a=0.4+Math.PI+(i-1)*0.45,x=cx+Math.sin(a)*6.4,z=cz+Math.cos(a)*6.4,ry=a+Math.PI;st.parts.push(xf(merge([box("#a59e92",0,0.25,0,1.6,0.5,0.7),box("#3b3936",0,0.95,0,1.2,0.9,0.22),box("#57534d",0,1.42,0,1.25,0.06,0.26)]),x,gH(x,z),z,ry));
    plate(st,15,x+Math.sin(ry)*0.12,gH(x,z)+0.98,z+Math.cos(ry)*0.12,ry,0.8,0.2);}
  for(let i=0;i<7;i++){const a=i/7*6.283+0.2;tree(st,i%2?"pine":"zel",cx+Math.cos(a)*(R+4),cz+Math.sin(a)*(R+4),0.95);}
  for(let i=0;i<3;i++){const a=0.4+(i-1)*0.9,x=cx+Math.sin(a)*(R-1.2),z=cz+Math.cos(a)*(R-1.2);bench(st,x,z,a+Math.PI);}
  board(st,4,cx+Math.sin(0.4)*(R+1.8),cz+Math.cos(0.4)*(R+1.8),0.4);
  {const x=cx+Math.sin(1.4)*(R+1.5),z=cz+Math.cos(1.4)*(R+1.5);st.parts.push(cyl("#3a4652",x,gH(x,z)+1.1,z,0.05,2.2));plate(st,12,x,gH(x,z)+2.0,z,1.4,1.1,0.28);plate(st,12,x,gH(x,z)+2.0,z,1.4+Math.PI,1.1,0.28);}
  lamp(st,cx+R+0.8,cz);lamp(st,cx-R-0.8,cz);st.cull=[{P:circlePoly(cx,cz,R+1.5,16),inset:0}];}

/* ═════════ 9) 버들골 ═════════ */
{const st=L("budle",160);const BP=D.a.find(a=>a.n==="버들골");const P=BP?BP.p:null;
  if(P){const okIn=(x,z,e=6)=>pip(x,z,P)&&edgeDist(x,z,P)>e&&!bAt(x,z,3);
    // 서쪽 길가를 따라 버드나무, 사이사이 벚나무
    ring(P,16,6).forEach((p,i)=>{if(okIn(p.x,p.z,4))tree(st,i%4===2?"cherry":"willow",p.x,p.z,1.1);});
    // 북쪽 끝 나무 간판
    {const x=366,z=376,y=gH(x,z),ang=Math.atan2(-1,-1);const sg=merge([box(C.woodD,-1.3,0.9,0,0.16,1.8,0.16),box(C.woodD,1.3,0.9,0,0.16,1.8,0.16),box(C.woodD,0,1.75,0,3.0,0.12,0.2),box("#6b4f36",0,1.3,0,2.4,0.66,0.08)]);
      st.parts.push(xf(sg,x,y,z,ang));plate(st,6,x+Math.sin(ang)*0.05,y+1.3,z+Math.cos(ang)*0.05,ang,2.3,0.58);}
    // 벤치, 들꽃 무더기, 돗자리
    for(let i=0,n=0;i<60&&n<6;i++){const x=355+rnd()*170,z=300+rnd()*330;if(okIn(x,z,5)){bench(st,x,z,rnd()*6.28);n++;}}
    for(let i=0,n=0;i<200&&n<24;i++){const x=355+rnd()*170,z=300+rnd()*330;if(okIn(x,z,4)){n++;for(let k=0;k<6;k++)st.flowers.push(part(G_ICO0,"#ffffff",x+(rnd()-.5)*2.4,gH(x,z)+0.12,z+(rnd()-.5)*2.4,0,0,0,0.35,0.22,0.35));}}
    {const pm=[];for(let i=0,n=0;i<200&&n<10;i++){const x=380+rnd()*120,z=330+rnd()*260;if(okIn(x,z,10)){pm.push(xf(PROTO.mats[n%5],x,gH(x,z)+0.04,z,rnd()*6.28));n++;}}
      const m=new T.Mesh(merge(pm),MAT);m.visible=false;st.det.add(m);st.picnic=m;}
    for(let i=0,n=0;i<80&&n<8;i++){const x=355+rnd()*170,z=300+rnd()*330;if(okIn(x,z,6)){rock(st,x,z,0.8+rnd()*0.6,0,true);n++;}}}}

/* 공대상상 2012년 가을호 p.20, 총동창신문 2017년 7월. 돌 사이 방류구 하나와 남쪽 관람 테라스. */
const FALL_ST=L("fall",40);
if(window.EngineeringFalls?.pool){
  const st=FALL_ST,site=window.EngineeringFalls;
  const {pool,waterY,lip,toe,bankHeight}=site;
  const wet=new T.Vector3(toe[0]-.45,toe[2],0);
  const water=WATER.clone();water.defines={FALL_POOL:1};
  Object.assign(water.uniforms,WU,{uImpact:{value:wet}});
  const surface=drape(pool,{flatY:waterY,maxE:1.6}),pos=surface.attributes.position;
  const depth=Float32Array.from({length:pos.count},(_,i)=>Math.max(0,waterY-bankHeight(pos.getX(i),pos.getZ(i))));
  surface.setAttribute("basinDepth",new T.BufferAttribute(depth,1));
  const pondMesh=new T.Mesh(surface,water);pondMesh.name="lm-fall-pool";st.g.add(pondMesh);
  st.level=waterY;

  // The dark inlet and low stone lintel sit behind the white lip in both SNU photographs.
  st.parts.push(box("#373a32",lip[0]-.16,lip[1]+.19,lip[2],.34,.40,1.68),
    box("#77766a",lip[0]-.13,lip[1]+.46,lip[2],.74,.17,2.05));
  for(const sign of [-1,1])st.parts.push(box("#777369",lip[0]-.17,lip[1]+.21,lip[2]+sign*.93,.72,.45,.21));
  // The stone-lined feeder can be seen from above, ending in a dark culvert.
  const feed=[];
  for(let i=0;i<4;i++){
    const x=lip[0]+i*.70,y=Math.max(lip[1],bankHeight(x,lip[2]))+.035;
    feed.push(box("#3e514c",x,y,lip[2],.73,.09,1.56));
    for(const sign of [-1,1])feed.push(box(i%2?"#8c897a":"#a09a89",x,y+.10,lip[2]+sign*.87,.74,.24,.20));
  }
  st.parts.push(...feed);
  st.stream=fallSheet(lip,toe);st.stream.name="lm-fall-stream";st.g.add(st.stream);
  const spray=sprayPoints([{x:toe[0]-.28,y:waterY+.03,z:toe[2],jz:2.8,n:82,spread:.92,up:1.03,period:.56,size:.21}]);
  spray.name="lm-fall-spray";spray.visible=false;st.g.add(spray);st.fallSpray=spray;st.impact=wet;

  // The planted north bank is denser at the inlet. Place rocks with their
  // lower section embedded in the actual bank, outside the open viewing side.
  const shore=[[146,911.7],[153.7,910.8],[161,909.9],[172,909.1],[181.2,907.8],[187.2,908.4],
    [192.2,906.1],[194.2,906.2],[194.8,923.4],[193.5,925.8],[187.4,929.1],[154,922.3]];
  shore.forEach(([x,z],i)=>{const s=.57+rnd()*1.05;st.parts.push(xf(PROTO.rocks[i%3],x,bankHeight(x,z)-s*.12,z,i*.91,s,s*.78));});
  // Longitudinal floor and level cross-sections reach the land on the south.
  // Each timber pier terminates below its individual ground contact.
  const a=[167.2,928.45],b=[186.1,931.0],dx=b[0]-a[0],dz=b[1]-a[1];
  const len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,angle=Math.atan2(ux,uz),half=1.44;
  const at=(s,w)=>[a[0]+ux*s+uz*w,a[1]+uz*s-ux*w];
  site.deckCenter=at(len/2,0);
  const sections=8,tops=[];
  for(let i=0;i<=sections;i++){const s=len*i/sections;
    tops.push(Math.max(waterY+.62,bankHeight(...at(s,-half))+.045,bankHeight(...at(s,half))+.045));}
  function floor(s){const u=clamp(s/len*sections,0,sections),i=Math.min(sections-1,Math.floor(u));return tops[i]+(tops[i+1]-tops[i])*(u-i);}
  site.deckHeight=(x,z)=>{const px=x-a[0],pz=z-a[1],s=px*ux+pz*uz,w=px*uz-pz*ux;
    return s>=0&&s<=len&&Math.abs(w)<=half?floor(s):undefined;};
  const timber=[],boards=Math.ceil(len/.205);
  const plank=(color,x,y,z,w,h,d,tilt)=>part(G_BOX,color,x,y,z,tilt,angle,0,w,h,d,"YXZ");
  for(let i=0;i<boards;i++){const s0=len*i/boards,s1=len*(i+1)/boards,p=at((s0+s1)/2,0);
    const rise=floor(s1)-floor(s0);timber.push(plank(i%4===0?"#92765b":"#a48968",p[0],(floor(s0)+floor(s1))/2-.058,p[1],
      half*2,.115,Math.hypot(s1-s0,rise)-.008,-Math.atan2(rise,s1-s0)));}
  const beam=(s0,s1,w,up,h,width)=>{const p=at((s0+s1)/2,w),dy=floor(s1)-floor(s0);
    timber.push(plank("#77634f",p[0],(floor(s1)+floor(s0))/2+up,p[1],width,h,Math.hypot(s1-s0,dy),-Math.atan2(dy,s1-s0)));};
  for(let i=0;i<=sections;i++){const s=len*i/sections,y=floor(s);
    for(const w of [-half+.17,half-.13]){const [x,z]=at(s,w),ground=bankHeight(x,z)-.14,top=w>0?y+1:y-.06;
      timber.push(box("#745b45",x,(top+ground)/2,z,.14,top-ground,.14,angle));}
    if(i){const prev=len*(i-1)/sections;for(const h of [.47,.98])beam(prev,s,half-.13,h,h>.6?.12:.075,.12);
      for(const w of [-half+.17,half-.13])beam(prev,s,w,-.17,.19,.12);}
  }
  const deck=new T.Mesh(merge(timber),MAT);deck.name="lm-fall-deck";deck.receiveShadow=true;st.g.add(deck);
  const benches=[];
  for(const s of [len*.29,len*.73]){const [x,z]=at(s,-.94);
    // These benches are reshaped to the slope before the final merge.
    const seat=merge([xf(PROTO.bench,x,floor(s),z,Math.atan2(uz,-ux))]),p=seat.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+floor(s+(p.getX(i)-x)*ux+(p.getZ(i)-z)*uz)-floor(s));
    benches.push(seat);}
  const seats=new T.Mesh(merge(benches),MAT);seats.name="lm-fall-benches";seats.castShadow=true;st.g.add(seats);
  board(st,7,160,932.5,Math.PI);st.cull=[{P:pool,inset:0}];
}

/* ═════════ 11) 6·15 기념공원 ═════════ */
{const st=L("park615",30);const P=[[-149.8,684.6],[-141.3,718.0],[-124.1,715.0],[-116.2,746.7],[-123.0,747.4],[-160.5,723.9],[-165.9,689.1]];const cx=-145,cz=712;
  overlay(st,circlePoly(cx,cz,5.5,24),"granite",{lift:0.08,maxE:2,uv:(x,z)=>[x/5,z/5]});curb(st,circlePoly(cx,cz,5.5,18),0.14,0.24);
  {const y=gH(cx,cz);st.parts.push(box("#a39d92",cx,y+0.25,cz,2.6,0.5,1.2,0.3),xf(rockGeo("#8e8a82",11,1.2),cx,y+0.45,cz,0.3,2.4,1.6));plate(st,8,cx+Math.sin(0.3)*1.05,y+1.55,cz+Math.cos(0.3)*1.05,0.3,1.9,0.48);}
  for(let i=0;i<3;i++){const a=0.3+(i-1)*1.1;bench(st,cx+Math.sin(a+Math.PI)*4.2,cz+Math.cos(a+Math.PI)*4.2,a);}
  for(let i=0;i<8;i++){for(let k=0;k<20;k++){const x=-166+rnd()*50,z=684+rnd()*63;if(pip(x,z,P)&&Math.hypot(x-cx,z-cz)>8){tree(st,"zel",x,z,0.9);break;}}}
  st.cull=[{P:circlePoly(cx,cz,6.5,12),inset:0}];}

/* ═════════ 12) 박물관 표석 (CC0 사진 기준: 자연석에 세로 글씨, 소나무 둘, 검은 가로등) ═════════ */
{const st=L("museumstone",14),[x,z]=st.c;
  // photos/museum.jpg: the stone stands left of the glazed west entrance, with the
  // round gallery behind it on the right. The courtyard placement is approximate.
  const ry=-94.5*Math.PI/180,nx=Math.sin(ry),nz=Math.cos(ry),y=gH(x,z);
  const bedPoint=(along,out)=>[x+nz*along+nx*out,z-nx*along+nz*out];
  const outline=new T.Shape();
  outline.moveTo(-.50,-.12);outline.lineTo(-.62,1.30);outline.lineTo(-.58,1.78);
  outline.quadraticCurveTo(-.48,2.17,-.19,2.28);outline.quadraticCurveTo(.10,2.37,.39,2.22);
  outline.quadraticCurveTo(.62,2.04,.61,1.72);outline.lineTo(.51,-.12);outline.closePath();
  const stone=new T.ExtrudeGeometry(outline,{depth:.61,bevelEnabled:true,bevelSegments:1,bevelSize:.085,bevelThickness:.085,curveSegments:4});
  stone.translate(0,0,-.32);st.parts.push(shadeY(part(stone,"#a09f90",x,y,z,0,ry),.79));
  const right=.18,front=.38;
  plate(st,5,x+nx*front+nz*right,y+1.40,z+nz*front-nx*right,ry,.38,1.55,true);
  const bed=[bedPoint(-4,-1.5),bedPoint(3.7,-1.5),bedPoint(3.7,1.65),bedPoint(-4,1.65)];
  curb(st,bed,.16,.18,"#b6b1a3");
  for(const out of [-.9,.93])for(let i=0;i<7;i++){
    const [sx,sz]=bedPoint(-3.45+i*1.13,out);
    st.parts.push(part(G_ICO,i%2?"#526a32":"#667c3b",sx,gH(sx,sz)+.37,sz,0,ry,0,1.65,.86,1.42));
  }
  tree(st,"pine",x+Math.cos(ry)*5.5-Math.sin(ry)*1.5,z-Math.sin(ry)*5.5-Math.cos(ry)*1.5,1.1,true);tree(st,"pine",x-Math.cos(ry)*5+Math.sin(ry)*1,z+Math.sin(ry)*5+Math.cos(ry)*1,0.9,true);
  lamp(st,x-Math.cos(ry)*2.2+Math.sin(ry)*1.2,z+Math.sin(ry)*2.2+Math.cos(ry)*1.2);
  st.ry=ry;}

/* ═════════ 13) 관악산공원 입구: 4면 기둥 시계 + 장식 분수 (OSM) ═════════ */
const CLOCKS=[],fountain=L("mtgate",60),pendingFountainSurfaces=[];
{const st=fountain;
  // 시계: 기둥 + 네 면 문자판 + 시, 분침(게임 시각)
  {const x=-470.8,z=-703.9,y=gH(x,z);st.parts.push(cyl("#2f3b33",x,y+0.3,z,0.35,0.6,G_CYL16),cyl("#2f3b33",x,y+2.4,z,0.12,4),box("#2f3b33",x,y+4.85,z,1.15,1.15,1.15),cyl("#2f3b33",x,y+5.55,z,0.25,0.3),part(G_CONE,"#2f3b33",x,y+5.85,z,0,0,0,0.5,0.4,0.5));
    const [fc,fg]=canvas(128,128);fg.fillStyle="#f7f4ea";fg.beginPath();fg.arc(64,64,62,0,6.3);fg.fill();fg.fillStyle="#2a2a2a";for(let i=0;i<12;i++){fg.save();fg.translate(64,64);fg.rotate(i/12*6.283);fg.fillRect(-2,-58,4,i%3?8:14);fg.restore();}
    const FMAT=new T.MeshLambertMaterial({map:srgb(new T.CanvasTexture(fc)),transparent:true,alphaTest:0.5});const hands=[];
    for(let k=0;k<4;k++){const grp=new T.Group();grp.position.set(x,y+4.85,z);grp.rotation.y=k*Math.PI/2;const f=new T.Mesh(new T.PlaneGeometry(1.0,1.0),FMAT);f.position.z=0.58;grp.add(f);
      const hp=new T.Group(),mp=new T.Group();hp.position.z=mp.position.z=0.6;const hm=new T.Mesh(new T.BoxGeometry(0.05,0.28,0.012),MAT_K()),mm=new T.Mesh(new T.BoxGeometry(0.035,0.42,0.012),MAT_K());hm.position.y=0.12;mm.position.y=0.18;mm.position.z=0.01;hp.add(hm);mp.add(mm);grp.add(hp,mp);hands.push([hp,mp]);st.det.add(grp);}
    CLOCKS.push(hands);}
  // 분수: 둥근 돌 수반 + 수면 + 가운데 받침 + 물줄기
  {const x=-383.9,z=-699.7,y=gH(x,z);const R=4.2,rim=solidUnit(new T.CylinderGeometry(.5,.5,1,28));st.parts.push(cyl("#b0aa9f",x,y+0.3,z,R+0.35,0.6,rim),cyl("#c8c2b6",x,y+0.62,z,R+0.4,0.06,rim),cyl("#9c968b",x,y+0.9,z,0.45,1.2,G_CYL16),cyl("#b0aa9f",x,y+1.5,z,1.1,0.2,G_CYL16));
    const w=new T.Mesh(drape(circlePoly(x,z,R,28),{flatY:y+0.55,maxE:5}),WATER);st.g.add(w);
    jet(st,x,y+1.6,z,2.3,0.1);const pts=sprayPoints([{x,y:y+1.65,z,n:180,spread:0.35,up:6.8,period:1.4,size:0.32},{x,y:y+1.6,z,n:110,spread:2.2,up:3.0,period:1.0,size:0.24},
      ...[0,1,2,3,4,5].map(i=>({x:x+Math.cos(i*1.047)*3,y:y+0.6,z:z+Math.sin(i*1.047)*3,n:30,spread:0.15,up:3.2,period:0.7,size:0.2}))]);st.g.add(pts);st.spray=pts;
    pendingFountainSurfaces.push(w,pts);
    overlay(st,circlePoly(x,z,9,32),"granite",{lift:0.06,maxE:2.5,uv:(x2,z2)=>[x2/5,z2/5]});
    for(let i=0;i<5;i++){const a=i/5*6.283+0.5;bench(st,x+Math.cos(a)*7.4,z+Math.sin(a)*7.4,Math.atan2(-Math.cos(a),-Math.sin(a)));}
    board(st,10,x+10.5,z-2,-Math.PI/2);st.cull=[{P:circlePoly(x,z,9.5,16),inset:0}];}
  for(const [x,z] of [[-460,-700],[-450,-706],[-400,-705],[-372,-694]])tree(st,"zel",x,z,1);}
function MAT_K(){return MAT_K.m||(MAT_K.m=new T.MeshLambertMaterial({color:0x1d1d1d}));}

/* ═════════ 14) 캠퍼스 전체 OSM 계단 → 실제 계단 (200m 덩어리별 LOD) ═════════ */
const STONE_SAMPLE=8.5/128;
// Four staggered granite blocks by eight courses. Keep one neutral
// texel for the ordinary stairs sharing this same mesh.
function acroGranite(){
  const n=128,data=new Uint8Array(n*n*4);
  let seed=62;
  const noise=()=>((seed=seed*16807%2147483647)/2147483647);
  const tone=Array.from({length:32},()=>199+noise()*46);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const row=y>>4,off=(x+16*(row%2))%n,edge=!(off%32)||!(y%16);
    const c=tone[4*row+(off>>5)]+(noise()-.5)*20;
    const neutral=x===8&&y===8;
    const i=4*(x+y*n);
    data[i]=data[i+1]=data[i+2]=neutral?255:Math.floor(edge?c*.68:c);
    data[i+3]=255;
  }
  const t=new T.DataTexture(data,n,n);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.needsUpdate=true;
  return new T.MeshLambertMaterial({map:t,vertexColors:true});
}
const STEP_CH=new Map();let stepCount=0;
{const col=(c,k)=>{CC.set(c);return [CC.r*k,CC.g*k,CC.b*k];};const cPlaza=col("#dadad9",1),cFace=col("#b3b1b0",1),cEdge=col("#938c81",1),cT=col("#d6cdbd",1),cT2=col("#cbc2b2",1),cR=col("#a39b8e",1),cS=col("#a8a195",1),cN=col("#8d867b",1);
  for(const [wi,r] of D.r.entries()){if(r.t!=="steps"||r.tu)continue;const pts=r.p;
    const count=Number(window.CampusRoadSurvey?.ways[wi]?.step_count)||0;
    const total=pts.reduce((m,p,j)=>m+(j?Math.hypot(p[0]-pts[j-1][0],p[1]-pts[j-1][1]):0),0);
    for(let [a,b] of API.exteriorStairRuns(pts,bAt)){
      if(!inB(a)||!inB(b)||window.EngTowers?.ownsStair?.(a,b))continue;
      const animal=window.Roads?.animalStairFor?.(a,b),lectureLot=API.lectureStair(a,b);
      if(animal){a=animal.start;b=animal.end;}else if(lectureLot)a=lectureLot.start;
      const start=a,stairGround=lectureLot&&window.Roads?.surfaceH?Roads.surfaceH:window.Roads?.groundHeight||gH;
      const L2=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L2<1.2)continue;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(bAt(mx,mz,0))continue;if(window.LibStair&&LibStair.owns&&LibStair.owns(a,b))continue;// 중도 대계단: lib-stairs.js
      let ya=animal?.low??stairGround(...a),yb=animal?.high??stairGround(...b);if(ya>yb){[a,b]=[b,a];[ya,yb]=[yb,ya];}const special=animal||lectureLot||API.lawnStairWidth(a,b)!=null||wi===521;
      const W=animal?.width??lectureLot?.width??API.lawnStairWidth(a,b)??(API.acroStair(a,b)?ACRO_WIDTH:wi===521?10:window.CampusWalkways.width(r,wi));if(!W)continue;
      const profile=special?null:API.profileForSteps(a,b,W,count?Math.max(1,Math.round(count*L2/total)):0,stairGround,plaza.at);
      if(profile?.breaks)acroData.flights.push(profile);
      const S=animal?.plan||profile||stairPlan(L2,yb-ya),lift=animal?0:STEP_LIFT;
      if(profile){registerStair(profile,b);profiledStarts.add(start);}
      const ux=(b[0]-a[0])/L2,uz=(b[1]-a[1])/L2,px=-uz*W/2,pz=ux*W/2;const wood=!!(profile&&window.Roads?.plankMaterial&&window.CampusRoadSurvey?.ways[wi]?.surface==="wood");
      const key=Math.floor(mx/200)+","+Math.floor(mz/200)+(wood?",wood":"");
      let ch=STEP_CH.get(key);if(!ch){ch={pos:[],nor:[],col:[],idx:[],uv:wood?[]:null,cx:(Math.floor(mx/200)+0.5)*200,cz:(Math.floor(mz/200)+0.5)*200};STEP_CH.set(key,ch);}
      const stone=!!profile?.breaks&&!wood;
      if(stone&&!ch.uv){
        ch.granite=true;
        ch.uv=new Array(ch.pos.length/3*2).fill(STONE_SAMPLE);
      }
      const quad=(v,n,c,course=0)=>{const o=ch.pos.length/3;for(const p of v){ch.pos.push(p[0],p[1],p[2]);ch.nor.push(n[0],n[1],n[2]);ch.col.push(c[0],c[1],c[2]);
        if(ch.granite){
          if(stone){
            const x=p[0]-a[0],z=p[2]-a[1];
            const row=n[1]===1?(ux*x+uz*z)/3.6:(course+.38)/8;
            ch.uv.push((-uz*x+ux*z)/3.6,row);
          }else ch.uv.push(STONE_SAMPLE,STONE_SAMPLE);
        }else if(ch.uv){const x=p[0]-a[0],z=p[2]-a[1];ch.uv.push((-uz*x+ux*z)/2,ux*x+uz*z+(n[1]===0?p[1]:0));}
      }ch.idx.push(o,o+1,o+2,o,o+2,o+3);};
      if(animal){
        // Short granite approaches follow the crowned road all the way to the flight.
        const point=(t,side)=>[a[0]+ux*t+px*side,Roads.vehH(...animal.point(t)),a[1]+uz*t+pz*side];
        for(const from of [-1,L2])for(let j=0;j<4;j++){
          const lo=from+j*.25,hi=lo+.25;
          quad([point(lo,-1),point(lo,1),point(hi,1),point(hi,-1)],[0,1,0],cT);
        }
      }
      if(profile){
        const rock=window.CampusRoadSurvey?.ways[wi]?.surface==="rock";
        const surface=stone?cPlaza:wood?[1,1,1]:rock?col("#b0a99f",1):cT,nose=stone?cEdge:wood?[.68,.66,.63]:cN;
        const point=(t,side,y)=>[a[0]+ux*t-uz*side,y,a[1]+uz*t+ux*side];
        for(let k=0;k<profile.n;k++){
          const lo=profile.breaks?.[k]??k*profile.d,hi=profile.breaks?.[k+1]??(k+1)*profile.d,lip=lo+Math.min(.045,(hi-lo)*.15);
          const h=profile.rows[k],div=h.length-1;
          for(let j=0;j<div;j++){
            const l=W*j/div-profile.half,r=W*(j+1)/div-profile.half;
            const prev=profile.rows[Math.max(0,k-1)];
            quad([point(lo,l,h[j]),point(lo,r,h[j+1]),point(lip,r,h[j+1]),point(lip,l,h[j])],[0,1,0],k&&Math.abs(h[j]-prev[j])<.03?surface:nose);
            quad([point(lip,l,h[j]),point(lip,r,h[j+1]),point(hi,r,h[j+1]),point(hi,l,h[j])],[0,1,0],surface);
            if(k){const face=[point(lo,l,prev[j]),point(lo,r,prev[j+1]),point(lo,r,h[j+1]),point(lo,l,h[j])];
              const up=h[j]+h[j+1]>=prev[j]+prev[j+1];quad(up?face:face.reverse(),up?[-ux,0,-uz]:[ux,0,uz],stone?cFace:cR,k);}
          }
          for(const sign of [-1,1]){
            const side=sign*profile.half,top=h[sign<0?0:div];
            const v0=point(lo,side,top),v1=point(hi,side,top);
            const face=[[v0[0],stairGround(v0[0],v0[2])-.06,v0[2]],[v1[0],stairGround(v1[0],v1[2])-.06,v1[2]],v1,v0];
            quad(sign>0?face:face.reverse(),[-uz*sign,0,ux*sign],cS);
          }
          stepCount++;
        }
        continue;
      }
      for(let k=0;k<S.n;k++){const t0=k*S.d,t1=(k+1)*S.d,top=ya+lift+(k+1)*S.rise,prev=k?ya+lift+k*S.rise:Math.min(ya,stairGround(a[0]+ux*t0,a[1]+uz*t0))-0.25;
        const x0=a[0]+ux*t0,z0=a[1]+uz*t0,x1=a[0]+ux*t1,z1=a[1]+uz*t1;const lo=Math.min(stairGround(x0,z0),stairGround(x1,z1))-0.3;
        const nb=Math.min(0.14,S.d*0.3),xn=x0+ux*nb,zn=z0+uz*nb;quad([[x0-px,top,z0-pz],[x0+px,top,z0+pz],[xn+px,top,zn+pz],[xn-px,top,zn-pz]],[0,1,0],cN);
        quad([[xn-px,top,zn-pz],[xn+px,top,zn+pz],[x1+px,top,z1+pz],[x1-px,top,z1-pz]],[0,1,0],k%2?cT:cT2);
        quad([[x0-px,prev,z0-pz],[x0+px,prev,z0+pz],[x0+px,top,z0+pz],[x0-px,top,z0-pz]],[-ux,0,-uz],cR);
        quad([[x0+px,lo,z0+pz],[x1+px,lo,z1+pz],[x1+px,top,z1+pz],[x0+px,top,z0+pz]],[-uz,0,ux],cS);
        quad([[x0-px,lo,z0-pz],[x1-px,lo,z1-pz],[x1-px,top,z1-pz],[x0-px,top,z0-pz]].reverse(),[uz,0,-ux],cS);stepCount++;}}}
  const sg=new T.Group();sg.name="lm-steps";root.add(sg);
  for(const ch of STEP_CH.values()){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(ch.pos,3));g.setAttribute("normal",new T.Float32BufferAttribute(ch.nor,3));g.setAttribute("color",new T.Float32BufferAttribute(ch.col,3));
    if(ch.uv)g.setAttribute("uv",new T.Float32BufferAttribute(ch.uv,2));
    g.setIndex(ch.pos.length/3>65535?new T.Uint32BufferAttribute(ch.idx,1):new T.Uint16BufferAttribute(ch.idx,1));g.computeBoundingSphere();const m=new T.Mesh(g,ch.granite?acroGranite():ch.uv?Roads.plankMaterial:MAT);m.receiveShadow=true;m.castShadow=false;sg.add(m);ch.mesh=m;ch.pos=ch.nor=ch.col=ch.idx=ch.uv=null;}}

/* ───────── 마무리: 랜드마크별 메시 합치기, 나무 인스턴스, 이름표 ───────── */
acroGarden(acroLawn,acroData.paving,acroData.flights);
plaza.compact();
const SEASON_IMS=[];
for(const st of LMS){
  const bySp={};for(const t of st.trees){(bySp[t.sp]=bySp[t.sp]||[]).push(t);}
  for(const sp in bySp){const list=bySp[sp];const d=TREEDEF[sp];
    const im=new T.InstancedMesh(WoodlandTrees.geometry(d.kind,d.height,d.width),WoodlandTrees.material(d.kind),list.length);im.castShadow=true;im.receiveShadow=false;
    list.forEach((t,i)=>{M4.compose(VV.set(t.x,(t.y??gH(t.x,t.z))-0.1,t.z),QQ.setFromAxisAngle(UP,t.ry),SV.set(t.s,t.s,t.s));im.setMatrixAt(i,M4);im.setColorAt(i,CC.set("#4f8a3a"));});
    im.userData={sp,list,lm:1,woodKind:d.kind};st.g.add(im);SEASON_IMS.push(im);}
  if(st.parts.length){const m=new T.Mesh(finalParts(st.parts),MAT);m.castShadow=true;m.receiveShadow=true;st.g.add(m);st.static=m;}
  if(st.detParts.length){const m=new T.Mesh(finalParts(st.detParts),MAT);m.castShadow=true;m.receiveShadow=true;st.det.add(m);}
  if(st.glow.length){st.det.add(new T.Mesh(finalParts(st.glow),GLOW));}
  if(st.sign.length){const g=merge(st.sign.map(f=>{if(!f.attributes.normal)f.computeVertexNormals();return f;}),true);st.det.add(new T.Mesh(g,st.signMaterial||SIGNMAT));}
  if(st.flowers.length){const m=new T.Mesh(finalParts(st.flowers.map(g=>shadeY(g))),FLOWER);st.det.add(m);}
  try{if(G.makeLabel&&st.id!=="libsteps"&&st.id!=="ojak"){const s=G.makeLabel(st.d.name,"랜드마크");s.scale.multiplyScalar(0.62);const [x,z]=st.c;s.position.set(x,gH(x,z)+(st.id==="m419"?15:st.id==="fall"?8:6.5),z);s.visible=false;root.add(s);st.label=s;window.Labels&&Labels.register("landmark",s);}}catch(e){}
  st.parts=st.detParts=st.glow=st.sign=st.flowers=null;}

/* ───────── 다른 스레드 나무가 잔디, 광장, 연못 한가운데 서 있으면 숨긴다(행렬 크기 0, 화면만) ───────── */
const CULL=[];for(const st of LMS)if(st.cull)for(const c of st.cull){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const p of c.P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}CULL.push({...c,bb:[x0,z0,x1,z1]});}
let culled=0;const ZERO=new T.Matrix4().makeScale(0,0,0),cullVer=new WeakMap();
function cullForeign(){let n=0;scene.traverse(o=>{if(!o.isInstancedMesh||o.userData.lm||o.count<200)return;if(cullVer.get(o)===o.instanceMatrix.version)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const bb=o.geometry.boundingBox;if(bb.max.y-bb.min.y<2){cullVer.set(o,o.instanceMatrix.version);return;}
  const arr=o.instanceMatrix.array;let ch=false;for(let i=0;i<o.count;i++){const j=i*16;if(arr[j]===0&&arr[j+5]===0)continue;const px=arr[j+12],pz=arr[j+14];
    for(const c of CULL){if(px<c.bb[0]||px>c.bb[2]||pz<c.bb[1]||pz>c.bb[3])continue;if(pip(px,pz,c.P)&&(!c.inset||edgeDist(px,pz,c.P)>c.inset)){o.setMatrixAt(i,ZERO);ch=true;n++;break;}}}
  if(ch)o.instanceMatrix.needsUpdate=true;cullVer.set(o,o.instanceMatrix.version);});culled+=n;return n;}
cullForeign();setTimeout(cullForeign,8000);setTimeout(cullForeign,30000);

/* ───────── 계절, 날씨, 밤 ───────── */
let SEA=null,WXk=0,WXrain=document.body.classList.contains("mind-rain");addEventListener("gwanak:weather",e=>{const d=e.detail||{};WXrain=!!d.rain;});
function monthSeason(){try{const m=new Date(2026,2,2+G.dayIdx()).getMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}catch(e){return "summer";}}
const pickC=(v,j)=>Array.isArray(v)?v[Math.floor(j*v.length)%v.length]:v;
const FLOWER_C={spring:"#ffd84d",summer:"#ff7a9c",autumn:"#f0a830",winter:"#f2f5f8"};
// Allow one quick reversal. The next normal season check drops the spare set.
let sparePaving=false;
function trimPaving(next){
  for(const key in TEXC){
    const t=TEXC[key];
    if(key.endsWith("|"+next)||OVL.some(m=>m.map===t))continue;
    delete TEXC[key];t.dispose();
  }
}
function applySeason(s){
  if(window.__lean&&s!==SEA){trimPaving(s);sparePaving=true;}
  SEA=s;for(const m of OVL)m.map=tex(m.userData.kind,s);
  for(const im of SEASON_IMS){const {sp,list}=im.userData;const pal=TREEDEF[sp].pal[s];list.forEach((t,i)=>{
      CC.set(pickC(pal,t.j));CC.offsetHSL(0,0,(t.j-0.5)*0.08);im.setColorAt(i,WoodlandTrees.tint(CC));});if(im.instanceColor)im.instanceColor.needsUpdate=true;}
  FLOWER.color.set(FLOWER_C[s]||"#ffffff");BERMMAT.color.set({spring:"#7cab4c",summer:"#6f9446",autumn:"#8e984a",winter:"#e9eef2"}[s]||"#6f9446");const frozen=s==="winter";WU.uFrozen.value=frozen?1:0;PU.uOn.value=frozen?0:1;FU.uOn.value=frozen?0:1;JETMAT.visible=SPRAY.visible=!frozen;
  for(const st of LMS)if(st.lily)st.lily.visible=s==="spring"||s==="summer";API.stats.season=s;}
function checkSeason(){
  const s=document.body.dataset.season||monthSeason();
  if(s!==SEA)applySeason(s);
  else if(sparePaving){trimPaving(s);sparePaving=false;}
}

/* ───────── 거리별 숨김 + 애니메이션 루프 ───────── */
let lodT=0,secT=0,seaT=0,last=performance.now(),tt=0;const camP=new T.Vector3();
function lod(){const c=G.camera.position,P=G.P||{x:c.x,z:c.z};const inside=!!(G.P&&G.P.inside);
  for(const st of LMS){const dc=Math.hypot(c.x-st.c[0],c.z-st.c[1]),dp=Math.hypot(P.x-st.c[0],P.z-st.c[1]);const d=Math.min(dc,dp)-st.ext;
    st.g.visible=d<st.vis;st.det.visible=d<110;if(st.label)st.label.visible=!inside&&dp<st.ext*0.6+40;}
  // Leave the stone basin in place while its two effects link. Frozen spray
  // is fully transparent; first prepare it when a flowing season needs it.
  if(fountain.g.visible&&pendingFountainSurfaces.length&&window.Render?.prepareDetail){
    for(let i=pendingFountainSurfaces.length-1;i>=0;i--){
      const mesh=pendingFountainSurfaces[i];
      if(!mesh.material.visible)continue;
      Render.prepareDetail(mesh);
      pendingFountainSurfaces.splice(i,1);
    }
  }
  if(FALL_ST.stream&&FALL_ST.g.visible&&!FALL_ST.wall&&window.EngineeringFalls.buildBackdrop){
    FALL_ST.wall=window.EngineeringFalls.buildBackdrop(onRd,bAt);
    FALL_ST.g.add(FALL_ST.wall);
  }
  for(const ch of STEP_CH.values()){const d=Math.min(Math.hypot(c.x-ch.cx,c.z-ch.cz),Math.hypot(P.x-ch.cx,P.z-ch.cz));ch.mesh.visible=d<330;}}
function tick(now){if(document.hidden){last=now;requestAnimationFrame(tick);return;}
  const dt=Math.min(0.1,(now-last)/1000);last=now;
  try{const sp=G.speed;tt+=dt*(sp>0?1:0.2);WU.uT.value=tt;PU.uT.value=tt;FU.uT.value=tt;PU.uScale.value=innerHeight/2;
    if(scene.background&&scene.background.isColor)WU.uSky.value.copy(scene.background);
    if(sunL){const day=clamp(sunL.intensity/2,0,1);WU.uSunI.value=day;camP.copy(sunL.position).sub(sunL.target.position).normalize();WU.uSun.value.copy(camP);}
    WXk+=((WXrain?1:0)-WXk)*Math.min(1,dt*0.6);WU.uRain.value=WXk;for(const m of OVL){const k=1-0.22*WXk;m.color.setRGB(k,k,k);}
    lodT-=dt;if(lodT<=0){lodT=0.25;lod();}
    secT-=dt;if(secT<=0){secT=1;const h=G.hourOf?G.hourOf():12;const night=h>=18.5||h<6;GLOW.color.set(night?"#fff1b8":"#d9d6cb");
      const ang=(h%12)/12*6.2832,mng=(h*60%60)/60*6.2832;for(const hands of CLOCKS)for(const [hp,mp] of hands){hp.rotation.z=-ang;mp.rotation.z=-mng;}
      const raining=WXrain||document.body.classList.contains("mind-rain");
      if(FALL_ST.stream){
        FALL_ST.stream.scale.z=SEA==="winter"?.21:raining?1:.31;FALL_ST.fallSpray.visible=raining&&SEA!=="winter";
        FALL_ST.impact.z=SEA==="winter"?0:raining?1:.25;
      }
      const ok=!raining&&h>=11&&h<17&&SEA!=="winter";for(const st of LMS)if(st.picnic)st.picnic.visible=ok;}
    seaT-=dt;if(seaT<=0){seaT=2;checkSeason();}
  }catch(e){if(!tick.warned){tick.warned=1;console.warn("LANDMARKS tick",e);}}
  requestAnimationFrame(tick);}
checkSeason();lod();requestAnimationFrame(tick);

/* ───────── focus: 랜드마크 위에 빛기둥(길찾기 표시) ───────── */
const beacon=new T.Group();{const m=new T.Mesh(new T.CylinderGeometry(0.9,0.9,60,12,1,true),new T.MeshBasicMaterial({color:0xf0b33a,transparent:true,opacity:0.28,depthWrite:false,side:T.DoubleSide}));m.position.y=30;
  const r=new T.Mesh(new T.RingGeometry(2.2,2.9,32),new T.MeshBasicMaterial({color:0xf0b33a,transparent:true,opacity:0.8,side:T.DoubleSide,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.y=0.25;beacon.add(m,r);beacon.visible=false;root.add(beacon);window.Labels&&Labels.register("marker",beacon);}
let beaconT=null;
API.focus=function(id,opt={}){const d=API.get(id);if(!d)return null;beacon.position.set(d.x,gH(d.x,d.z),d.z);beacon.visible=true;clearTimeout(beaconT);beaconT=setTimeout(()=>{beacon.visible=false;},(opt.ms||15000));
  if(opt.walk&&G.walkTo)try{G.walkTo(d.x,d.z);}catch(e){}try{dispatchEvent(new CustomEvent("landmarks:focus",{detail:d}));}catch(e){}return d;};
API.stats={landmarks:LMS.length,steps:stepCount,stepChunks:STEP_CH.size,trees:SEASON_IMS.reduce((a,m)=>a+m.count,0),culledForeignTrees:culled,ms:Math.round(performance.now()-tb),season:SEA};
// 광장과 연못의 원래 윤곽을 조경도 같이 쓴다. 총장잔디에는 꽃이 자랄 수 있다.
const noBeds=LMS.filter(st=>["gateplaza","acro","circle","jaha"].includes(st.id)).flatMap(st=>(st.cull||[]).map(c=>c.P));
API.blocksFlowerbed=(x,z,r)=>noBeds.some(P=>pip(x,z,P)||(r>0&&edgeDist(x,z,P)<r));
API._dbg={LMS,gH,applySeason,cullForeign,WU};API.ready=true;
try{dispatchEvent(new CustomEvent("landmarks:ready",{detail:API.list()}));}catch(e){}
console.log("[LANDMARKS] ready",JSON.stringify(API.stats));
}
})();
