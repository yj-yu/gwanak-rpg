/* 실제 디테일 (real-details.js) — 실제 디테일 스레드, 2026-11-29
   사용자: "에셋도 실제랑 같게 많이 추가하고, 디테일도 계속 넣자"
   실제 관악캠퍼스에 있는 것을 공개 자료로 확인해 그 자리에 놓는다. 전부 코드 도형(외부 모델 0, Higgsfield 0크레딧, 내려받는 텍스처 0).
   근거(자세한 표는 project/memory/gwanak-real-details.md):
   - OSM(© OpenStreetMap contributors, ODbL, api.openstreetmap.org /map 2026-11-29): amenity=bench/waste_basket/recycling/bicycle_parking/
     drinking_water/atm/post_box/grit_bin/telephone/shelter/smoking_area/library_dropoff/compressed_air/charging_station/picnic_table,
     advertising=board, barrier=bollard/lift_gate/toll_booth/gate/wall/fence, emergency=fire_hydrant/fire_extinguisher, man_made=street_cabinet/
     surveillance/flagpole/manhole/mast/watermill, natural=tree/rock/spring, leisure=fitness_station, tourism=information(이름 없는 캠퍼스 밖 이정표, 지도).
     이미 다른 모듈이 그린 것은 뺐다: 분수, 4면 시계(landmarks.js), 캠퍼스 안 안내도, 둘레길 이정표, 후문 초소(landmarks2.js),
     대운동장 조명탑(sports.js 조명), 지하 1층 자판기(실내), 건물 안 ATM(실내), 차도 위 맨홀(roads.js 데칼).
   - 사진(저장소 photos/, 위키미디어 공용): main-gate.jpg(CC0) 정문 앞 주황 차선규제봉, A형 바리케이드, 회색 사각 보도블록, 파란 안내판,
     museum.jpg(CC0) 건물 벽 위 모서리의 짙은 남색 동 번호(70), 검은 주물 가로등, 적송, 둥글게 다듬은 회양목, 화강석 경계석,
     gwanjeong-snow.jpg(CC BY-SA 4.0) 계단 옆 적송, 옹벽, 짙은 회색 손잡이, 파란 분리수거함, kyujanggak.jpg(CC BY-SA 4.0) 파란 바탕 흰 글씨 건물 안내판, 
     나무 사각 화분(가을 국화), 스테인리스 난간. 공용 사진 원본은 이 환경에서 내려받기가 막혀(로봇 정책 429) 파일 설명, 분류만 확인.
   - 거리뷰(네이버, 카카오, 구글)는 보지도 본뜨지도 않았다.
   대표 장소: 정문 광장, 자하연 데크, 난간, 중앙도서관 앞 계단(+캠퍼스 모든 OSM 계단 손잡이), 학생회관 앞, 버들골, 공대폭포,
   기숙사(관악사) 삼거리, 경영대, 사회대 사이 길, 행정관(총장잔디) 앞 안내판.
   공통 통일: 셔틀 노선 가로등을 짙은 회색 LED 등으로(assets.js InstancedMesh 의 지오메트리만 바꿈, 그리기 호출 그대로),
   정류장 쉼터를 짙은 회색 틀, 유리, 회색 지붕, 파란 노선판으로(지오메트리만 바꿈), 건물 벽 남색 동 번호(InstancedMesh 1개),
   주요 건물 앞 파란 안내판, 횡단보도 양끝 노란 점자블록.
   성능: 300m 덩어리마다 정적 병합 1 + 글씨 1 + 나무 수관 1 + 철망 1(있는 곳만), 거리로 숨김(낮음은 더 가까이), 그림자 드리우지 않음,
   저사양(?gfx=low, 휴대폰, 코어 4 이하)은 손잡이 기둥, 차선규제봉, 밧줄 울타리 간격을 넓힌다. 글씨는 1024² 캔버스 두 장(내려받기 0).
   배치: 건물(__g.buildingAt), 차도, 횡단보도(Roads.isRoad/isCrosswalk, PlacementFix.okAt), 체육시설 면, 다른 모듈 소품 자리(ASSETS.spots,
   ZoneAssets.spots)와 안 겹치게, OSM 자리에서 못 놓으면 4m 안에서 빈자리를 찾고 그래도 없으면 뺀다. 높이는 땅 삼각형 보간 + 인도 연석(Roads.lift).
   API: window.RealDetails = { ready, stats, list(), season(s) }, ?rd=0 끄기, 이벤트 "realdetails:ready" */
(function(){
"use strict";
const QS=new URLSearchParams(location.search);
if(QS.get("rd")==="0"){window.RealDetails={off:true,ready:true,list:()=>[],stats:{}};return;}
const API=window.RealDetails={ready:false,off:false,stats:{},list:()=>[]};
/* OSM 점, 선(campus.json 과 같은 좌표: lon/lat → 미터, 원점 126.951,37.462). [종류,x,z,id,태그요약] */
const OSM=[["statue",695.3,-1027.3,"n13049208953",""],["rock",-880.9,1712.3,"n10609324968",""],["bench",-751.4,1417.8,"n13130260560",""],["bench",-735.3,1512.0,"n13130260565",""],["spring",-1055.0,1202.2,"n13717470158",""],["rock",-670.0,415.1,"n13715151282",""],["guide",-661.4,885.7,"n13717470159",""],["bench",-759.7,642.0,"n13717470196",""],["guide",-814.8,743.1,"n13717470197",""],["bench",-835.3,777.4,"n13717470198",""],["flag",-774.4,63.3,"n7570474152",""],["charger",-990.8,-236.6,"n11549138031",""],["charger",-932.3,-250.2,"n11549138052",""],["gazebo",-788.9,191.8,"n13312348780",""],["tel",-790.0,-786.0,"n10792274286",""],["cctv",-592.0,-888.6,"n12324878098","ceiling"],["cctv",-756.1,-973.1,"n12324878099","ceiling"],["tel",-950.2,-930.8,"n12324892601",""],["bike",-1013.6,-933.0,"n12324892602","10"],["manhole",-453.1,-714.5,"n13657583280",""],["manhole",-510.2,-739.0,"n13657583281",""],["manhole",-510.8,-738.4,"n13657583282",""],["manhole",-550.7,-731.2,"n13657583283",""],["manhole",-565.3,-727.0,"n13657583284",""],["ext",-790.3,-797.2,"n13657583285",""],["recy",-1133.1,-987.6,"n13864223408","green"],["bin",-1131.9,-987.2,"n13864223409",""],["recy",-876.5,-950.1,"n13866687748","grey"],["bin",-875.3,-950.1,"n13866687749",""],["bin",-768.9,-961.8,"n13866689766",""],["recy",-771.1,-961.2,"n13866689767","grey"],["recy",-840.8,-943.3,"n13887394001","green"],["recy",-666.0,-972.0,"n13912284401","gray"],["hyd",-984.3,-793.1,"n13927952611","pillar"],["bench",-1022.1,-940.6,"n13930679152","n"],["bench",-1137.2,-956.0,"n13930679159","n"],["bench",-1133.0,-955.5,"n13930679160","n"],["bench",-1128.8,-954.9,"n13930679161","n"],["bench",-1124.1,-953.8,"n13930679162","n"],["bench",-1014.7,-940.5,"n13930679163","n"],["bench",-1017.0,-940.2,"n13930679164","n"],["bench",-1019.5,-940.5,"n13930679165","n"],["booth",-212.5,-346.5,"n4526181543",""],["liftgate",101.8,1521.1,"n4748062197",""],["atm",105.7,1380.4,"n4749980476",""],["atm",105.5,1395.7,"n4749980477",""],["atm",134.4,1496.9,"n4749980485",""],["atm",118.4,1460.3,"n4749980486",""],["gazebo",-337.8,1616.9,"n10216116829",""],["board",134.6,1270.2,"n13249384351","pole"],["gazebo",-341.8,1445.7,"n13312389791",""],["liftgate",-137.2,502.6,"n2548580421",""],["liftgate",-77.5,757.5,"n3540581369",""],["bollard",82.9,396.4,"n3993235262",""],["bollard",-59.3,510.6,"n3993235263",""],["gate",262.9,518.2,"n4344097182",""],["tree",188.9,951.0,"n4345405762",""],["tree",196.4,945.3,"n4345405763",""],["tree",201.6,937.5,"n4345405764",""],["tree",210.9,921.4,"n4345405765",""],["tree",216.5,911.9,"n4345405766",""],["tree",221.3,902.6,"n4345405767",""],["tree",217.1,898.6,"n4345405768",""],["tree",180.8,954.6,"n4345407224",""],["board",10.9,449.4,"n13249384341","pole"],["board",-52.6,516.8,"n13249384349","pole"],["board",12.9,637.3,"n13249384350","pole"],["board",34.3,764.5,"n13249384352","wallL"],["bike",-173.1,600.2,"n13249384353","c10"],["board",-153.1,579.6,"n13249384354","pole"],["board",-144.9,544.9,"n13249384355","pole"],["atm",-33.6,774.7,"n13617795542",""],["liftgate",-155.1,403.3,"n14050337786",""],["bike",28.6,-231.8,"n3362802475","c12"],["grit",121.1,68.8,"n12638031185",""],["board",-317.6,71.2,"n13188964843","pole"],["air",-259.9,-186.6,"n13188964844",""],["mill",-268.4,-190.0,"n13188964845",""],["water",-264.7,-193.5,"n13188964846",""],["board",86.4,326.5,"n13249384342","poleL"],["board",211.0,200.7,"n13249384343","poleL"],["board",213.7,178.6,"n13249384344","poleL"],["board",203.1,186.9,"n13249384345","wallL"],["board",121.0,299.0,"n13249384346","wallL"],["board",107.2,312.6,"n13249384347","wallL"],["board",94.4,320.9,"n13249384348","wallL"],["board",-81.9,216.4,"n13249384357","pole"],["board",-74.9,222.1,"n13249384358","pole"],["board",-58.6,302.6,"n13249384359","pole"],["board",-21.6,292.8,"n13249384360","pole"],["board",-4.9,293.9,"n13249384361","pole"],["board",-3.0,297.5,"n13249384362","pole"],["board",115.7,208.0,"n13249384363","pole"],["gate",-160.6,-272.7,"n13480993813",""],["atm",-71.4,132.9,"n13617795553",""],["smoke",-68.7,-171.1,"n14007509790",""],["elev",3.9,-174.2,"n14038439690",""],["elev",-28.3,-179.4,"n14038439691",""],["elev",14.9,-253.1,"n14038439692",""],["bookret",-17.4,-193.1,"n14038439693",""],["liftgate",-98.6,213.2,"n14050364120",""],["booth",-165.3,-402.6,"n1789842950",""],["charger",-375.4,-813.0,"n11549139073",""],["bin",-127.7,-630.5,"n12223558664",""],["recy",-129.0,-629.6,"n12223558665","grey"],["mapb",-314.3,-562.4,"n12324878096",""],["grit",-322.4,-560.0,"n12466851057",""],["post",-436.3,-687.3,"n13188964849",""],["hyd",204.0,-376.2,"n13249384370","underground"],["bin",116.5,-891.2,"n13333052167",""],["bench",169.6,-1045.2,"n13333052168","b"],["gate",-90.9,-388.6,"n13480993825",""],["booth",15.1,-656.8,"n13617897350",""],["bench",122.1,-1000.9,"n13657583258","b"],["grit",119.7,-999.9,"n13657583259",""],["cab",75.1,-831.5,"n13657583260","grey"],["cab",74.4,-829.7,"n13657583261","grey"],["manhole",13.7,-735.4,"n13657583262",""],["cab",-13.0,-706.7,"n13657583263","white"],["manhole",-12.8,-707.6,"n13657583264",""],["manhole",-41.1,-687.6,"n13657583265",""],["manhole",-88.5,-664.5,"n13657583266",""],["manhole",-111.5,-653.2,"n13657583267",""],["manhole",-138.2,-649.5,"n13657583268",""],["bin",-188.2,-530.1,"n13657583269",""],["recy",-189.8,-528.8,"n13657583270","grey"],["manhole",-285.9,-544.6,"n13657583272",""],["manhole",-286.3,-545.3,"n13657583273",""],["manhole",-288.3,-551.9,"n13657583274",""],["manhole",-288.8,-552.5,"n13657583275",""],["manhole",-349.7,-600.1,"n13657583276",""],["hyd",-348.2,-590.5,"n13657583277","underground"],["manhole",-357.8,-632.1,"n13657583278",""],["manhole",-386.9,-677.5,"n13657583279",""],["manhole",-141.1,-621.9,"n13934899468",""],["manhole",-117.1,-634.6,"n13934925862",""],["manhole",-115.2,-636.5,"n13934925863",""],["manhole",-108.4,-637.2,"n13934933182",""],["manhole",-107.4,-638.2,"n13934933183",""],["manhole",-112.8,-636.8,"n13934942901",""],["manhole",-99.3,-641.0,"n13934942902",""],["manhole",-96.8,-644.4,"n13934942903",""],["stamp",-361.8,-614.2,"n14426413021",""],["bench",225.8,-980.2,"n14426775530",""],["bench",226.1,-983.1,"n14426775531",""],["fit",231.9,-963.6,"n14426775532",""],["fit",231.2,-953.7,"n14426775533",""],["picnic",121.1,-878.3,"n14426775586",""],["bench",120.5,-876.3,"n14426775587",""],["bench",122.2,-876.0,"n14426775588",""],["air",124.4,-878.1,"n14426775589",""],["bench",110.3,-850.9,"n14426775592",""],["flag",826.4,1681.9,"n7570474158",""],["liftgate",318.8,290.2,"n1789861867",""],["liftgate",504.2,206.0,"n1789861885",""],["mast",530.8,-24.1,"n4296581051",""],["cctv",265.8,32.8,"n12625075952","pole"],["board",274.0,-290.4,"n13249384369","wall"],["liftgate",336.4,-395.7,"n14050337770",""],["gate",791.9,-1009.6,"n4243023999",""],["bench",854.7,-853.8,"n14426775413",""],["bench",836.3,-900.3,"n14426775419",""],["bench",839.3,-901.9,"n14426775420",""],["gazebo",21.2,-368.8,"w1469808354",""]];
const OSMW=[["fence","w1565090026",[[-989.6,-911.5],[-980.4,-857.0]]],["wall","w436516345",[[113.4,529.3],[112.6,531.6],[112.4,533.1],[111.9,535.7],[111.5,539.7],[111.6,542.7],[112.7,543.3],[115.1,544.9],[117.3,547.0],[119.8,550.5],[120.9,553.4],[121.3,556.6]]],["wall","w436516346",[[128.0,494.8],[124.5,503.8],[120.8,512.4],[115.1,525.7]]],["wall","w436516348",[[196.0,565.7],[199.6,575.3],[203.9,578.8],[207.3,580.7],[211.8,583.0]]],["wall","w455020725",[[245.0,-282.3],[216.9,-229.9]]],["wall","w456922961",[[223.8,-300.8],[229.7,-312.0]]],["fence","w1469808346",[[-141.6,-235.9],[-144.8,-238.9],[-148.4,-243.4],[-150.7,-246.6],[-152.8,-249.7],[-154.3,-252.1],[-155.8,-255.3],[-157.2,-258.1],[-158.5,-261.5],[-159.2,-264.4],[-159.6,-266.5]]],["gatew","w1469808347",[[-161.7,-278.7],[-160.6,-272.7],[-159.6,-266.5]]],["fence","w1469808349",[[-92.2,-386.6],[-99.4,-376.6],[-107.0,-366.3],[-126.5,-338.6],[-146.1,-310.9],[-147.7,-308.8],[-162.9,-287.4],[-163.0,-286.2],[-161.7,-278.7]]],["wall","w606880346",[[-355.7,-735.3],[-342.5,-749.5],[-336.0,-743.3],[-312.0,-720.3],[-304.8,-713.5],[-318.7,-698.8]]],["gatew","w1469808350",[[-92.2,-386.6],[-90.9,-388.6],[-89.4,-390.7]]],["fence","w1469808355",[[-89.4,-390.7],[-85.4,-396.1],[-67.4,-394.5],[-60.7,-393.9],[-55.4,-393.5],[-48.5,-392.4],[-41.6,-390.0],[-37.3,-388.1],[-35.0,-386.9]]],["fence","w1469808356",[[-60.7,-393.9],[-54.6,-417.6],[-54.3,-419.2],[-47.8,-420.1],[-45.3,-420.5]]],["wall","w456922933",[[328.5,-407.4],[280.6,-306.1],[270.1,-310.4]]]];
const t0=performance.now();
const waitOk=(o,ms)=>!o||o.ready||o.off||performance.now()-t0>ms;
function boot(){const G=window.__g,A=window.ASSETS;
  if(!G||!G.scene||!G.D||!G.camera||!G.B||!G.hAt||!G.NODES)return setTimeout(boot,400);
  if(!(A&&A.ready)&&performance.now()-t0<15000)return setTimeout(boot,400);
  if(window.Roads&&!Roads.ready&&!Roads.off&&!Roads.error)return setTimeout(boot,400);// 도로가 먼저 서야 차도 피하기, 인도 높이가 맞는다
  if(!waitOk(window.Landmarks,25000)||!waitOk(window.Landmarks2,28000)||!waitOk(window.BUILDINGS,28000))return setTimeout(boot,400);
  // zone-assets.js(구역 소품)가 먼저 자리를 잡게 기다린다: 그 모듈은 큰 병합 메시를 못 보므로 이 모듈이 그 자리(ZoneAssets.spots)를 피한다
  if(!window.ZoneAssets&&performance.now()-t0<6000)return setTimeout(boot,400);
  if(!waitOk(window.ZoneAssets,40000))return setTimeout(boot,400);
  schedule("REALDETAILS",build(G,A),e=>{API.error=String(e&&e.stack||e);API.ready=true;});
}
function schedule(name,work,onError){
  const advance=deadline=>{
    try{
      let result;
      do{result=work.next();}while(!result.done&&performance.now()<deadline);
      return result.done;
    }catch(e){console.warn(name,e);if(onError)onError(e);return true;}
  };
  if(window.BuildQueue?.slices)BuildQueue.slices(name,advance);
  else advance(Infinity);
}
setTimeout(boot,900);

function* build(G,A){
const T=THREE,scene=G.scene,D=G.D,tb=performance.now();
const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,BASE=G.BASE||40;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function gH(x,z){if(R?.groundHeight)return R.groundHeight(x,z);
  const stadiumY=window.SportsPads?.stadium?.heightAt?.(x,z);if(stadiumY!=null)return stadiumY;
  const u=clamp((x-X0)/(X1-X0),0,1)*(GN-1),v=clamp((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;
  const a=HV[r*GN+c],d=HV[r*GN+c+1],b=HV[(r+1)*GN+c],cc=HV[(r+1)*GN+c+1];return (fu+fv<=1?a+(d-a)*fu+(b-a)*fv:cc+(b-cc)*(1-fu)+(d-cc)*(1-fv))-BASE;}
const R=(window.Roads&&Roads.ready&&!Roads.off&&!Roads.error&&Roads.isRoad)?Roads:null;
const Y=(x,z)=>R?.lift?G.standingHeight(x,z):gH(x,z);
const RT=(window.Render&&Render.tier)||"";
const LOW=RT==="low"||/gfx=low/.test(location.search)||(navigator.hardwareConcurrency||8)<=4||!!(window.matchMedia&&matchMedia("(pointer:coarse)").matches);
let seed=20261129;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const onRoad=(x,z)=>!!(R&&(R.isRoad(x,z)||R.isCrosswalk(x,z)));
const bAt=(x,z,p=0)=>!!(G.buildingAt&&G.buildingAt(x,z,p));
const inB=(x,z)=>x>X0+5&&x<X1-5&&z>Z0+5&&z<Z1-5;
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
function edgeDist(x,z,P){let m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1;const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l,0,1);m=Math.min(m,Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z));}return m;}
const PADS=(window.SportsPads&&SportsPads.pads)||[];
const inPad=(x,z)=>PADS.some(p=>p.P&&pip(x,z,p.P));
const LMS=(window.Landmarks&&Landmarks.list)?Landmarks.list():[];
const PF=window.PlacementFix&&!PlacementFix.off&&PlacementFix.okAt?PlacementFix:null;
// 다른 모듈 소품 자리
// 반경이 다른 벤치와 긴 담장을 함께 찾는다. 같은 종류의 OSM 중복 판정은 고정 거리다.
function siteIndex(){
  const cells=new Map(),size=16;let widest=0;
  return {
    add(x,z,m,k){
      const key=Math.floor(x/size)*65536+Math.floor(z/size);
      cells.set(key,{x,z,m,k,next:cells.get(key)});
      if(m>widest)widest=m;
    },
    clear(){cells.clear();widest=0;},
    near(x,z,r,type){
      const d=type?r:r+widest;
      const i1=Math.floor((x+d)/size),j1=Math.floor((z+d)/size);
      for(let i=Math.floor((x-d)/size);i<=i1;i++)for(let j=Math.floor((z-d)/size);j<=j1;j++){
        for(let q=cells.get(i*65536+j);q;q=q.next){
          if(type&&!type.test(q.k))continue;
          if(Math.hypot(q.x-x,q.z-z)<(type?r:r+q.m))return true;
        }
      }
      return false;
    }
  };
}
const SPOTS=siteIndex();const addSpots=(S,src,m)=>{try{for(const k in S){const v=S[k];const l=Array.isArray(v)?v:(v&&v.list)||[];for(const q of l)if(Array.isArray(q)&&typeof q[0]==="number")SPOTS.add(q[0],q[1],m||0.5,src+":"+k);}}catch(e){}};
addSpots(A&&A.spots||{},"assets");if(window.ZoneAssets&&ZoneAssets.spots)addSpots(ZoneAssets.spots,"zone",1.8);// 구역 소품은 크기를 모르니 넉넉히
// 다른 스레드 몫 자리: 버들골 풍산마당(pungsan.js)
const KEEP=[[393.6,402.2,32]];
const USED=siteIndex();
function free(x,z,r=0.5,o={}){if(window.EngTowers?.inDoorWalk?.(x,z,r))return false;if(!inB(x,z))return false;if(bAt(x,z,o.pad==null?0.4:o.pad))return false;const k=Math.min(r,1.6)*0.75;
  for(const [dx,dz] of [[0,0],[k,0],[-k,0],[0,k],[0,-k]]){if(onRoad(x+dx,z+dz))return false;if((dx||dz)&&bAt(x+dx,z+dz,0))return false;}
  if(PF&&!PF.okAt(x,z,Math.min(r,1.2),o.pad==null?0.3:o.pad))return false;
  if(o.noWalk&&R&&R.blocked&&R.blocked(x,z,0))return false;
  if(!o.padOk&&inPad(x,z))return false;
  if(USED.near(x,z,r)||(!o.spotOk&&SPOTS.near(x,z,r)))return false;
  for(const k of KEEP)if(Math.hypot(k[0]-x,k[1]-z)<k[2]+r)return false;
  if(o.lm)for(const m of LMS)if(Math.hypot(m.x-x,m.z-z)<o.lm)return false;
  return true;}
function near(x,z,r,o={}){if(free(x,z,r,o))return [x,z];const mx=o.max==null?4:o.max;
  for(let d=0.7;d<=mx;d+=0.7){const n=Math.max(8,Math.round(d*6));for(let i=0;i<n;i++){const a=i/n*6.2832+d;const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;if(free(px,pz,r,o))return [px,pz];}}
  if(PF&&PF.spot&&mx>0){const s=PF.spot(x,z,r);if(s&&Math.hypot(s[0]-x,s[1]-z)<=mx+2&&free(s[0],s[1],r,o))return s;}
  return null;}
const use=(x,z,r)=>USED.add(x,z,r);const MYSPOTS={};const mySpot=(k,x,z)=>(MYSPOTS[k]=MYSPOTS[k]||[]).push([+x.toFixed(1),+z.toFixed(1)]);
// 길(보행로, 차도) 점 해시: 소품이 가장 가까운 길을 보게
const PH=new Map();
{
  const re=/footway|path|pedestrian|steps|service|residential|tertiary|secondary|primary|living|unclassified|track|cycleway/;
  for(const r of D.r){
    yield;
    if(r.tu||!re.test(r.t))continue;
    for(let i=1;i<r.p.length;i++){
      const a=r.p[i-1],b=r.p[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4));
      for(let j=0;j<=n;j++){
        const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;
        const k=Math.floor(x/20)*65536+Math.floor(z/20);
        let l=PH.get(k);
        // A shared endpoint was already sampled at the end of the previous segment.
        if(!l)PH.set(k,l=[]);
        else if(l[l.length-2]===x&&l[l.length-1]===z)continue;
        l.push(x,z);
      }
    }
  }
}
function nearestPath(x,z,maxD=30){
  const ci=Math.floor(x/20),cj=Math.floor(z/20),rr=Math.ceil(maxD/20);
  let bx,bz,bd=maxD;
  for(let i=ci-rr;i<=ci+rr;i++){
    if(i*20>x+bd||(i+1)*20<x-bd)continue;
    for(let j=cj-rr;j<=cj+rr;j++){
      if(j*20>z+bd||(j+1)*20<z-bd)continue;
      const l=PH.get(i*65536+j);if(!l)continue;
      for(let k=0;k<l.length;k+=2){
        const dx=l[k]-x,dz=l[k+1]-z;
        if(Math.abs(dx)>=bd||Math.abs(dz)>=bd)continue;
        const d=Math.hypot(dx,dz);
        if(d<bd&&d>0.6){bd=d;bx=l[k];bz=l[k+1];}
      }
    }
  }
  return bd<maxD?[bx,bz,bd]:null;
}
const facePath=(x,z,dflt)=>{const p=nearestPath(x,z);return p?Math.atan2(p[0]-x,p[1]-z):(dflt==null?rnd()*6.283:dflt);};

/* ───── 도형 도우미 ───── */
const M4=new T.Matrix4(),QQ=new T.Quaternion(),VV=new T.Vector3(),SV=new T.Vector3(),EU=new T.Euler(),CC=new T.Color(),UP=new T.Vector3(0,1,0);
const G_BOX=new T.BoxGeometry(1,1,1),G_CYL=new T.CylinderGeometry(.5,.5,1,8),G_CYL6=new T.CylinderGeometry(.5,.5,1,6),G_CYL12=new T.CylinderGeometry(.5,.5,1,12),G_ICO=new T.IcosahedronGeometry(.5,1),G_CONE4=new T.ConeGeometry(.5,1,4);
// 상자와 원기둥은 변환값만 남기고 마지막 묶음에서 한 번만 펼친다.
function part(geo,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,ord="XYZ"){
  return {geo,color,x,y,z,rx,ry,rz,sx,sy,sz,ord};
}
const box=(c,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>part(G_BOX,c,x,y,z,rx,ry,rz,w,h,d,"YXZ");
const cyl=(c,x,y,z,r,h,geo=G_CYL,rx=0,rz=0)=>part(geo,c,x,y,z,rx,0,rz,r*2,h,r*2);
const normalMatrix=new T.Matrix3();
function vertexCount(p){return p.geo?(p.geo.index||p.geo.attributes.position).count:p.attributes.position.count;}
function* mergeSlices(list,uv=false){
  let n=0;for(const p of list)n+=vertexCount(p);
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=uv?null:new Float32Array(n*3),uvs=uv?new Float32Array(n*2):null;
  let o=0,start=0;
  for(const p of list){
    const count=vertexCount(p);
    if(!p.geo){
      pos.set(p.attributes.position.array,o*3);nor.set(p.attributes.normal.array,o*3);
      if(col)col.set(p.attributes.color.array,o*3);if(uvs)uvs.set(p.attributes.uv.array,o*2);
      o+=count;p.dispose();continue;
    }
    // 긴 난간을 한꺼번에 변환하지 않는다. 부품 경계에서만 양보해야 임시 행렬을 안전하게 쓸 수 있다.
    if(o-start>=3072){start=o;yield;}
    const {position,normal,color}=p.geo.attributes,idx=p.geo.index;
    const painted=p.color===null; // 조립된 원형은 부품별 정점색을 이미 지닌다.
    if(painted)QQ.setFromAxisAngle(UP,p.ry);
    else{QQ.setFromEuler(EU.set(p.rx,p.ry,p.rz,p.ord));CC.set(p.color);}
    M4.compose(VV.set(p.x,p.y,p.z),QQ,SV.set(p.sx,p.sy,p.sz));
    normalMatrix.getNormalMatrix(M4);
    for(let i=0;i<count;i++,o++){
      const j=idx?idx.getX(i):i;
      VV.fromBufferAttribute(position,j).applyMatrix4(M4).toArray(pos,o*3);
      VV.fromBufferAttribute(normal,j).applyNormalMatrix(normalMatrix).toArray(nor,o*3);
      if(painted)VV.fromBufferAttribute(color,j).toArray(col,o*3);
      else CC.toArray(col,o*3);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));if(col)g.setAttribute("color",new T.BufferAttribute(col,3));if(uvs)g.setAttribute("uv",new T.BufferAttribute(uvs,2));g.computeBoundingSphere();return g;}
function merge(list,uv=false){
  const it=mergeSlices(list,uv);let step;
  do{step=it.next();}while(!step.done);
  return step.value;
}
const MAT=(A&&A._lib&&A._lib.MAT)||new T.MeshLambertMaterial({vertexColors:true});
const FONT="'IBM Plex Sans KR','Noto Sans KR','Noto Sans CJK KR','Malgun Gothic',sans-serif";
const srgb=t=>{t.colorSpace=T.SRGBColorSpace||t.colorSpace;t.anisotropy=4;return t;};
// 색: 서울대 거리 소품 통일(짙은 회색 금속, 나무, 화강석, 파란 안내판)
const C={dg:"#3d4348",dg2:"#2b3034",galv:"#a7afb4",steel:"#c9ced3",wood:"#a0703f",woodD:"#6e4a2e",gran:"#b9b2a6",granD:"#8f897f",conc:"#b8b4ac",red:"#c8262d",
  blue:"#1f4f9c",white:"#f2f2ee",glass:"#a9bcc6",yel:"#e8b81c",green:"#2f6e4a",orange:"#f06a1d",black:"#1d1f21",bark:"#5e4a3a",pineBark:"#8a5a3c",cherryBark:"#5a4038"};

/* ───── 300m 덩어리 ───── */
const CHS=300;const root=new T.Group();root.name="real-details";root.userData.__pfDone=1;const CH=new Map();
function chunk(x,z){const i=Math.floor(x/CHS),j=Math.floor(z/CHS),k=i+","+j;let c=CH.get(k);if(!c){c={parts:[],lines:[],rails:[],faces:[],fence:[],trees:[],cx:(i+.5)*CHS,cz:(j+.5)*CHS};CH.set(k,c);}return c;}
const PC={};const proto=(name,fn)=>PC[name]||(PC[name]=merge(fn()));
function put(name,fn,x,z,ry=0,o={}){
  const geo=proto(name,fn),y=o.y!=null?o.y:Y(x,z)+(o.dy||0),s=o.s||1;
  const g=part(geo,null,x,y,z,0,ry,0,s,s,s,null);
  if(YARD.names.test(name))yardPart(name,x,y,z,ry,g);else chunk(x,z).parts.push(g);
}
const raw=(x,z,list)=>{chunk(x,z).parts.push(...list);};
/* 건물 앞 물건(벤치, 통, 거치대, 게시판, 부스, 화분)은 kit-yard.js 가 블렌더 부품으로 바꿔 끼운다.
   자리는 at 에 적어 두고 옛 모양은 따로 묶었다가 그때 hide() 로 치운다. 부품을 못 받으면 옛 모양이 그대로 남는다 */
const YARD=API.yard={names:/^(bench[NB]|bin|recy(Grey|Green)|vendA|bike(C8|C12|10|O)|water|atm|post|flagpole|gazebo|hexa|pergolaM|smoke|bookret|board[01L]|liftgate|booth|picnic|planter|dirsign|mapb)$/,at:[],cells:new Map(),signs:[],hidden:false,hide(){}};
function yardCell(x,z){const i=Math.floor(x/CHS),j=Math.floor(z/CHS),k=i+","+j;let c=YARD.cells.get(k);if(!c)YARD.cells.set(k,c={parts:[],faces:[],cx:(i+.5)*CHS,cz:(j+.5)*CHS});return c;}
function yardPart(name,x,y,z,ry,g){YARD.at.push([name,x,y,z,ry]);yardCell(x,z).parts.push(g);}
const ITEMS=[];const CNT={};const SKIP={};const cnt=k=>CNT[k]=(CNT[k]||0)+1;const skip=(k,why)=>{SKIP[k+":"+why]=(SKIP[k+":"+why]||0)+1;};
const item=(id,name,x,z,src)=>ITEMS.push({id,name,x:Math.round(x*10)/10,z:Math.round(z*10)/10,src});

/* ───── 글씨 아틀라스 1024² (칸 256×128, 4열×8행) ───── */
// Keep the 1024-unit drawing coordinates and UVs. When the texture guard
// would copy each board to 512px, paint directly on that smaller canvas.
function detailAtlas(){
  const c=document.createElement("canvas");
  c.width=c.height=T.__mobGuarded?512:1024;
  const g=c.getContext("2d");
  if(c.width!==1024)g.scale(c.width/1024,c.height/1024);
  return [c,g];
}
const [SC,sg]=detailAtlas();let sK=0;const SLOT={};
function cell(key,draw){if(SLOT[key]!=null)return SLOT[key];if(sK>=32)return -1;const k=sK++;const x=(k%4)*256,y=Math.floor(k/4)*128;sg.save();sg.translate(x,y);sg.beginPath();sg.rect(0,0,256,128);sg.clip();draw(sg,256,128);sg.restore();SLOT[key]=k;return k;}
function textCell(key,title,o={}){return cell(key,(g,w,h)=>{const line=(text,x,y,max)=>SignLettering.line(g,text,x,y,max,(o.aspect||2)/2);g.fillStyle=o.bg||C.blue;g.fillRect(0,0,w,h);if(o.band){g.fillStyle=o.band;g.fillRect(0,0,w,o.bandH||34);}
  g.textAlign="center";g.textBaseline="middle";g.fillStyle=o.fg||"#ffffff";
  if(o.num){g.fillStyle=o.numFg||C.blue;g.font=`800 26px ${FONT}`;line(o.num,w/2,18,w-10);g.fillStyle=o.fg||"#fff";g.font=`700 ${title.length>7?24:30}px ${FONT}`;line(title,w/2,64,w-14);
    if(o.sub){g.font=`500 15px ${FONT}`;g.globalAlpha=0.85;line(o.sub,w/2,100,w-14);g.globalAlpha=1;}}
  else{g.font=`700 ${o.ts||34}px ${FONT}`;line(title,w/2,o.sub?50:h/2,w-12);if(o.sub){g.font=`500 18px ${FONT}`;line(o.sub,w/2,92,w-12);}}});}
function flagCell(){return cell("flag",(g,w,h)=>{// 태극기(국기, 로고 아님). 칸 2:1에 3:2 비율로
  g.fillStyle="#ffffff";g.fillRect(0,0,w,h);const fw=192,fh=128,ox=(w-fw)/2;g.translate(ox,0);const cx=fw/2,cy=fh/2,r=fh/4,ang=Math.atan2(2,3);
  g.save();g.translate(cx,cy);g.rotate(ang);g.fillStyle="#003478";g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();g.fillStyle="#c60c30";g.beginPath();g.arc(0,0,r,Math.PI,Math.PI*2);g.fill();
  g.beginPath();g.arc(-r/2,0,r/2,0,Math.PI*2);g.fill();g.fillStyle="#003478";g.beginPath();g.arc(r/2,0,r/2,0,Math.PI*2);g.fill();g.restore();
  const tri=(a,pat)=>{g.save();g.translate(cx+Math.cos(a)*r*1.75,cy+Math.sin(a)*r*1.75);g.rotate(a+Math.PI/2);g.fillStyle="#000";const bw=r*1.0,bh=r/6;
    for(let i=0;i<3;i++){const yy=(i-1)*bh*1.5;if(pat[i])g.fillRect(-bw/2,yy-bh/2,bw,bh);else{g.fillRect(-bw/2,yy-bh/2,bw*0.46,bh);g.fillRect(bw*0.04,yy-bh/2,bw*0.46,bh);}}g.restore();};
  tri(Math.PI+ang,[1,1,1]);tri(-ang,[0,1,0]);tri(ang,[0,0,0]);tri(Math.PI-ang,[1,0,1]);});}
function face(k,w,h){const g=new T.PlaneGeometry(w,h);const x=(k%4)*256,y=Math.floor(k/4)*128;const u0=x/1024,u1=(x+256)/1024,v1=1-y/1024,v0=1-(y+128)/1024;const uv=g.attributes.uv;uv.setXY(0,u0,v1);uv.setXY(1,u1,v1);uv.setXY(2,u0,v0);uv.setXY(3,u1,v0);const n=g.toNonIndexed();g.dispose();return n;}
function addFace(k,w,h,x,y,z,ry,off=0.02,both=false,yard=false){if(k<0)return;for(const r of both?[ry,ry+Math.PI]:[ry]){const f=face(k,w,h);M4.compose(VV.set(x+Math.sin(r)*off,y,z+Math.cos(r)*off),QQ.setFromAxisAngle(UP,r),SV.set(1,1,1));f.applyMatrix4(M4);(yard?yardCell(x,z):chunk(x,z)).faces.push(f);}}

/* ───── 나무(계절 색): 덩어리마다 종류별 InstancedMesh 하나. 줄기까지 한 도형(모양과 재질은 nature-kit.js 의 WoodlandTrees) ───── */
const TREE={// size: 폭, 높이
  zel:{kind:"zelkova",size:[7.0,7.5],pal:{spring:["#9ccb64"],summer:["#4f8a3a","#568f3f"],autumn:["#c8742f","#b5562a","#d9a13a"],winter:["#8a8073"]}},
  cherry:{kind:"cherry",size:[6.4,5.8],pal:{spring:["#f7c6d9","#f4b6cc","#fbd8e5"],summer:["#5d9a45"],autumn:["#c4492b","#d0662e","#b23a2a"],winter:["#7d7068"]}},
  pine:{kind:"pine",size:[4.1,5.5],pal:{spring:["#3f6e3c"],summer:["#2f5e34"],autumn:["#3a5f33"],winter:["#9fb3a4","#b9c8bd"]}},
  flower:{pal:{spring:["#f6d84b","#f39ac0","#ffffff"],summer:["#e8455a","#ffffff","#a55bd6"],autumn:["#f2c230","#e7a12a","#f3e2b0"],winter:["#d9d2e6","#a8c7a0"]}}
};
const TREES=[];
function tree(sp,x,z,s=1,src="",y=gH(x,z)){const c=chunk(x,z);const ry=rnd()*6.283,ss=s*(.85+rnd()*.3);
  c.trees.push({sp,x,y:y-.05,z,scale:ss,yaw:ry,j:rnd()});TREES.push(sp);use(x,z,1.2);}
function flowers(x,y,z,w,d,n){const c=chunk(x,z);const l=[];for(let i=0;i<n;i++)l.push(part(G_ICO,"#ffffff",x+(rnd()-.5)*w,y,z+(rnd()-.5)*d,0,0,0,.26,.2,.26));const g=merge(l);c.trees.push({sp:"flower",g,j:rnd()});}

/* ═════════ 소품 원형 (로컬 좌표, 앞 +z) ═════════ */
const P={
 benchN:()=>[box(C.wood,0,.45,-.14,1.6,.05,.12),box(C.wood,0,.45,0,1.6,.05,.12),box(C.wood,0,.45,.14,1.6,.05,.12),box(C.granD,-.6,.21,0,.14,.42,.42),box(C.granD,.6,.21,0,.14,.42,.42)],
 benchB:()=>[box(C.wood,0,.45,.02,1.8,.05,.13),box(C.wood,0,.45,.17,1.8,.05,.13),box(C.wood,0,.45,-.13,1.8,.05,.13),box(C.wood,0,.72,-.24,1.8,.12,.04,0,-.15),box(C.wood,0,.9,-.27,1.8,.12,.04,0,-.15),
   ...[-.8,.8].flatMap(x=>[box(C.dg,x,.22,.12,.06,.44,.06),box(C.dg,x,.22,-.16,.06,.44,.06),box(C.dg,x,.6,-.02,.06,.05,.46),box(C.dg,x,.68,-.25,.05,.5,.05,0,-.15)])],
 bin:()=>[box("#8e969b",0,.42,0,.46,.84,.46),box(C.dg,0,.86,0,.5,.05,.5),box(C.black,0,.72,.235,.3,.1,.01),box(C.dg,0,.03,0,.5,.06,.5)],
 recyGrey:()=>recy("#8e969b"),recyGreen:()=>recy("#3f7a50"),
 water:()=>[cyl(C.steel,0,.45,0,.16,.9),cyl(C.steel,0,.93,0,.27,.08,G_CYL12),cyl("#6f7c83",0,.975,0,.2,.02,G_CYL12),box(C.steel,.36,.35,0,.34,.06,.3),box(C.steel,.36,.2,0,.06,.3,.06),cyl(C.granD,0,.03,0,.55,.06,G_CYL12),box(C.blue,0,.6,.161,.16,.16,.01)],
 atm:()=>[box("#d9dde0",0,1.15,0,1,2.3,.9),box(C.dg,0,2.33,0,1.1,.08,1),box("#22303d",0,1.35,.451,.5,.38,.01),box("#4a5560",0,1,.47,.6,.12,.08),box("#2b6cb0",0,2.05,.451,.9,.22,.01),box(C.conc,0,.03,0,1.2,.06,1.1)],
 post:()=>[box(C.red,0,.7,0,.55,1,.45),part(G_CYL12,C.red,0,1.2,0,0,0,Math.PI/2,.45,.55,.45),box(C.black,0,1.02,.226,.32,.04,.01),box(C.dg,0,.08,0,.6,.16,.5)],
 stamp:()=>[box(C.dg,0,.6,0,.08,1.2,.08),box("#d8432a",0,1.35,0,.5,.45,.35),box("#f2f2ee",0,1.38,.176,.36,.12,.01),box(C.dg,0,1.6,0,.56,.05,.4)],
 grit:()=>[box(C.green,0,.38,0,1,.76,.6),box(C.yel,0,.8,0,1.04,.1,.64),box(C.white,0,.5,.301,.5,.16,.01)],
 hydP:()=>[cyl(C.red,0,.4,0,.13,.8),cyl(C.red,0,.82,0,.15,.06),part(G_ICO,C.red,0,.88,0,0,0,0,.24,.16,.24),cyl("#d8d8d8",.16,.55,0,.05,.1,G_CYL,0,Math.PI/2),cyl("#d8d8d8",-.16,.55,0,.05,.1,G_CYL,0,Math.PI/2)],
 hydU:()=>[box(C.red,0,.012,0,.5,.024,.5),box(C.white,0,.027,0,.3,.006,.3),box(C.dg,.45,.6,0,.05,1.2,.05),box(C.red,.45,1.15,.03,.3,.4,.02),box(C.white,.45,1.15,.041,.2,.08,.005)],
 ext:()=>[box(C.dg,0,.5,0,.06,1,.06),box(C.red,0,1.1,0,.4,.6,.25),box("#f5f5f0",0,1.1,.126,.24,.12,.01)],
 cabGrey:()=>cab("#a5abaf"),cabWhite:()=>cab("#e6e8e6"),
 cctv:()=>[cyl(C.dg,0,2.8,0,.07,5.6,G_CYL6),box(C.dg,0,5.45,.35,.06,.06,.7),box("#eef0f0",0,5.3,.68,.16,.14,.34),cyl(C.dg,0,.15,0,.15,.3,G_CYL6)],
 tel:()=>[box(C.galv,0,1.15,-.42,.95,2.3,.06),box(C.galv,-.45,1.15,0,.05,2.3,.85),box(C.galv,.45,1.15,0,.05,2.3,.85),box(C.dg,0,2.33,0,1.05,.08,.95),box("#3a3f44",0,1.45,-.36,.3,.45,.12),box(C.black,.12,1.4,-.28,.05,.25,.05),box("#d64242",0,2.15,.43,.9,.14,.02)],
 gazebo:()=>{const l=[box(C.woodD,0,.25,0,3.8,.5,3.8),box("#8a6440",0,.52,0,3.6,.04,3.6)];for(const sx of [-1.6,1.6])for(const sz of [-1.6,1.6])l.push(cyl("#7a3b2a",sx,1.85,sz,.12,2.7));
   for(const s of [-1.6,1.6]){l.push(box("#6a3326",0,3.2,s,3.6,.2,.18),box("#6a3326",s,3.2,0,.18,.2,3.6),box("#5b4a3a",0,.85,s,3.2,.06,.06),box("#5b4a3a",s,.85,0,.06,.06,3.2));}
   l.push(part(G_CONE4,"#4b4f55",0,4,0,0,Math.PI/4,0,6.2,1.5,6.2),box("#3a3d42",0,4.72,0,.6,.12,.6));return l;},
 smoke:()=>{const l=[box(C.conc,0,.05,0,3.2,.1,2.6)];for(const sx of [-1.5,1.5])for(const sz of [-1.2,1.2])l.push(box(C.dg,sx,1.3,sz,.08,2.6,.08));
   l.push(box(C.dg,0,2.65,0,3.3,.12,2.7),box(C.glass,0,1.35,-1.2,2.92,2.3,.03),box(C.glass,-1.5,1.35,0,.03,2.3,2.32),box(C.glass,1.5,1.35,0,.03,2.3,2.32),box(C.glass,-.85,1.35,1.2,1.25,2.3,.03),
     box("#eef0f0",.6,2.95,0,1.1,.5,.8),box("#9aa3a8",.6,2.95,.41,.9,.3,.02),box(C.wood,0,.45,-.95,2.6,.05,.35),box(C.dg,-1.1,.22,-.95,.06,.44,.3),box(C.dg,1.1,.22,-.95,.06,.44,.3),box(C.blue,.8,2.25,1.22,1.1,.28,.02));return l;},
 bookret:()=>[box(C.blue,0,.6,0,.8,1.2,.6),box(C.dg,0,1.22,0,.86,.06,.66),box(C.black,0,.98,.301,.5,.05,.01),box(C.dg,0,.04,0,.9,.08,.7)],
 board0:()=>board(0),board1:()=>board(1),boardL:()=>board(2,true),
 bollard:()=>[cyl(C.dg,0,.45,0,.1,.9,G_CYL12),cyl("#f2f2ee",0,.75,0,.105,.06,G_CYL12),cyl(C.dg2,0,.91,0,.11,.03,G_CYL12)],
 liftgate:()=>{const l=[box("#d9b21c",0,.55,0,.38,1.1,.38),box(C.dg,0,1.12,0,.42,.05,.42),box(C.black,0,.6,.191,.2,.3,.005)];for(let i=0;i<7;i++)l.push(box(i%2?C.white:C.red,.12,1.35+i*.48,.0,.08,.5,.06,0,0,-.18));return l;},
 booth:()=>[box("#e7e3da",0,1.2,0,2,2.4,2),box("#3d4c5a",0,1.55,0,2.04,.8,1.6),box("#3d4c5a",0,1.55,0,1.6,.8,2.04),box("#b9b4aa",0,2.5,0,2.4,.15,2.4),box(C.granD,0,.05,0,2.3,.1,2.3)],
 gate:()=>{const l=[box(C.dg,-.1,.85,0,.12,1.7,.12),box(C.dg,2.7,.85,0,.12,1.7,.12)];for(let i=0;i<12;i++)l.push(box(C.dg,.1+i*.2,.8,-.2,.03,1.4,.03));l.push(box(C.dg,1.2,1.5,-.2,2.4,.05,.05),box(C.dg,1.2,.12,-.2,2.4,.05,.05));return l;},
 pagoda:()=>{const l=[];const hx=(r,y,h,c)=>part(new T.CylinderGeometry(r*.25,r,h,6),c,0,y,0);l.push(part(new T.CylinderGeometry(2.3,2.4,.5,6),C.gran,0,.25,0),part(new T.CylinderGeometry(2.1,2.1,.06,6),"#8a6440",0,.53,0));
   for(let i=0;i<6;i++){const a=i/6*6.283;l.push(cyl("#7a3b2a",Math.cos(a)*1.8,1.9,Math.sin(a)*1.8,.11,2.7));}l.push(part(new T.CylinderGeometry(2.05,2.05,.22,6),"#6a3326",0,3.25,0),hx(3.1,3.75,1.0,"#4b4f55"),part(new T.CylinderGeometry(.9,.9,.7,6),"#7a3b2a",0,4.45,0),hx(1.8,5.05,.8,"#4b4f55"),part(G_ICO,"#3a3d42",0,5.5,0,0,0,0,.3,.3,.3));return l;},
 hexa:()=>{const l=[part(new T.CylinderGeometry(1.9,2,.45,6),C.woodD,0,.22,0)];for(let i=0;i<6;i++){const a=i/6*6.283;l.push(cyl("#7a5534",Math.cos(a)*1.6,1.7,Math.sin(a)*1.6,.1,2.5),box("#5b4a3a",Math.cos(a+.52)*1.4,.8,Math.sin(a+.52)*1.4,.06,.06,1.5,-a-.52+Math.PI/2));}
   l.push(part(new T.CylinderGeometry(1.85,1.85,.18,6),"#6e4a2e",0,3,0),part(new T.ConeGeometry(2.7,1.2,6),"#5a5e63",0,3.65,0),part(G_ICO,"#3a3d42",0,4.3,0,0,0,0,.25,.25,.25));return l;},
 pergolaM:()=>{const l=[box(C.conc,0,.05,0,5.2,.1,4.2)];for(const sx of [-2.3,2.3])for(const sz of [-1.8,1.8])l.push(box(C.dg,sx,1.35,sz,.14,2.7,.14));l.push(box(C.dg,0,2.75,0,5,.16,4),box("#c9cdd0",0,2.86,0,5.1,.06,4.1));
   for(const sz of [-1.2,1.2])l.push(box(C.wood,0,.45,sz,3.2,.06,.42),box(C.dg,-1.2,.22,sz,.06,.44,.36),box(C.dg,1.2,.22,sz,.06,.44,.36));return l;},
 statue:()=>{const B="#5d4a33",l=[box(C.gran,0,.6,0,3.6,1.2,2),box(C.granD,0,1.25,0,3.8,.1,2.2),box(C.gran,0,1.85,0,3,1.1,1.5),box(C.granD,0,2.43,0,3.1,.06,1.6)];const y=2.46;
   l.push(part(G_ICO,B,0,y+1.55,0,0,0,0,2.3,1.05,.85),part(G_CYL,B,-.95,y+2.15,0,0,0,-.75,.42,1.3,.42),part(G_ICO,B,-1.45,y+2.6,0,0,0,.4,.85,.45,.42),box("#4a3a28",-1.1,y+2.55,0,.5,.12,.12,0,0,-.75));
   for(const [lx,lz,rx] of [[-.75,.28,.25],[-.75,-.28,-.1],[.8,.28,-.2],[.8,-.28,.15]])l.push(part(G_CYL,B,lx,y+.65,lz,0,0,rx,.2,1.35,.2));
   l.push(part(G_CYL,B,1.15,y+1.45,0,0,0,.9,.14,1.1,.14),part(G_ICO,B,.15,y+2.55,0,0,0,0,.6,1.1,.55),part(G_ICO,B,.1,y+3.3,0,0,0,0,.36,.4,.36),part(G_CONE4,B,.1,y+3.6,0,0,.78,0,.3,.35,.3),
     part(G_CYL,B,.15,y+2.05,.3,0,0,.2,.13,.9,.13),part(G_CYL,B,.15,y+2.05,-.3,0,0,.2,.13,.9,.13),box("#4a3a28",-.35,y+3.1,.32,1.4,.06,.06,0,0,.6));return l;},
 rockFace:()=>{const g=new T.IcosahedronGeometry(.5,2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let f=.88+.18*Math.abs(Math.sin(x*11+y*7+z*5));if(z>.2&&y>-.1&&y<.1)f*=1.12;if(z>.25&&y>.05&&y<.2&&Math.abs(x)<.25)f*=.86;p.setXYZ(i,x*f,y*f,z*f);}g.computeVertexNormals();
   return [part(g,"#8d8880",0,2.1,0,0,0,0,2.4,4.4,2.2),part(G_ICO,"#7d7972",.9,.5,.6,0,0,0,2,1.2,1.8)];},
 rockPig:()=>{const g=new T.IcosahedronGeometry(.5,2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const f=.9+.12*Math.abs(Math.sin(p.getX(i)*8+p.getZ(i)*6));p.setXYZ(i,p.getX(i)*f,p.getY(i)*f,p.getZ(i)*f);}g.computeVertexNormals();
   return [part(g,"#9a958c",0,1,0,0,0,0,4.2,2.2,2.6),part(g,"#948f86",2.2,1.1,0,0,0,0,1.4,1.3,1.4),part(G_ICO,"#8c877e",2.95,1.05,0,0,0,0,.5,.45,.55),part(G_CONE4,"#948f86",1.95,2.05,.45,0,0,.3,.4,.5,.3),part(G_CONE4,"#948f86",1.95,2.05,-.45,0,0,.3,.4,.5,.3)];},
 rock:()=>{const g=new T.IcosahedronGeometry(.5,1);const p=g.attributes.position;for(let i=0;i<p.count;i++){const f=.8+.35*Math.abs(Math.sin(p.getX(i)*9.1+p.getY(i)*5.3+p.getZ(i)*7.7));p.setXYZ(i,p.getX(i)*f,p.getY(i)*f,p.getZ(i)*f);}g.computeVertexNormals();
   return [part(g,"#8f8b84",0,.8,0,0,0,0,3.4,2.4,2.8),part(g,"#a39e95",1.2,.4,.8,0,1,0,1.6,1.1,1.4)];},
 spring:()=>[box(C.gran,0,.6,-.3,2.2,1.2,.4),box(C.granD,0,1.23,-.3,2.3,.06,.5),cyl(C.steel,0,.95,-.05,.03,.45,G_CYL6,Math.PI/2),box(C.granD,0,.2,.25,1,.4,.6),box("#5b8fb0",0,.41,.25,.8,.02,.4),cyl("#e8c21a",.35,.5,.25,.06,.12),box(C.woodD,-.9,.9,.5,.08,1.8,.08),box("#6b4f36",-.9,1.6,.52,.6,.35,.04)],
 fit:()=>[box(C.wood,0,.3,0,.9,.6,.6),box("#2f7d4f",-.9,1,0,.08,2,.08),box("#2f7d4f",.9,1,0,.08,2,.08),box("#2f7d4f",0,1.98,0,1.88,.08,.08),box(C.yel,0,1.6,0,1.7,.05,.05),box(C.granD,0,.02,0,2.2,.04,1.2)],
 picnic:()=>[box(C.wood,0,.74,0,1.8,.06,.8),box(C.wood,0,.45,.62,1.8,.05,.3),box(C.wood,0,.45,-.62,1.8,.05,.3),...[-.7,.7].flatMap(x=>[box(C.woodD,x,.37,.35,.08,.8,.08,0,.45),box(C.woodD,x,.37,-.35,.08,.8,.08,0,-.45),box(C.woodD,x,.42,0,.08,.05,1.5)])],
 air:()=>[box(C.galv,0,.75,0,.35,1.5,.3),box("#2d6db5",0,1.35,.151,.3,.2,.01),cyl(C.black,.22,1,.1,.02,.8),box(C.black,.22,1.45,.1,.06,.18,.12),box(C.conc,0,.03,0,.6,.06,.5)],
 mill:()=>{const l=[];const wh=new T.TorusGeometry(1,.07,6,18);l.push(part(wh,C.woodD,0,1.2,-.2,0,Math.PI/2,0),part(wh,C.woodD,0,1.2,.2,0,Math.PI/2,0));
   for(let i=0;i<10;i++){const a=i/10*6.283;l.push(box(C.wood,Math.cos(a)*.95,1.2+Math.sin(a)*.95,0,.08,.32,.46,0,0,a));}
   l.push(cyl(C.dg,0,1.2,0,.06,.9,G_CYL6,Math.PI/2),box(C.woodD,0,.6,-.55,.15,1.3,.15),box(C.woodD,0,.6,.55,.15,1.3,.15),box(C.woodD,-1.4,2.25,0,2.2,.18,.4),box(C.granD,0,.15,0,2.6,.3,1.4),box("#5b8fb0",0,.31,0,2.2,.02,1));return l;},
 manhole:()=>[cyl("#4a4d50",0,.012,0,.33,.024,G_CYL12),box("#3a3d40",0,.026,0,.5,.006,.05),box("#3a3d40",0,.026,0,.05,.006,.5)],
 charger:()=>[box("#eef0f0",0,1.05,0,.7,2.1,.5),box(C.dg,0,2.13,0,.76,.06,.56),box("#22303d",0,1.4,.251,.36,.3,.01),box(C.green,0,1.85,.251,.6,.12,.01),cyl(C.black,.3,1,.3,.03,.9),box(C.conc,0,.04,0,1,.08,.8)],
 mast:()=>[part(new T.CylinderGeometry(.12,.28,14,6),C.galv,0,7,0),box(C.galv,0,12.5,0,1.2,.08,.08),box("#e6e8e6",.55,12,0,.12,1,.25),box("#e6e8e6",-.55,12,0,.12,1,.25),box(C.conc,0,.15,0,1,.3,1)],
 guide:()=>[box(C.woodD,0,1.1,0,.14,2.2,.14),box(C.wood,.45,1.85,0,.8,.18,.04),box(C.wood,-.42,1.55,0,.75,.18,.04,0,0,0),box(C.woodD,0,2.24,0,.18,.06,.18)],
 mapb:()=>[box(C.dg,-.75,.7,0,.08,1.4,.08),box(C.dg,.75,.7,0,.08,1.4,.08),box(C.dg,0,1.4,-.02,1.6,1.05,.07),box("#e8efe6",0,1.4,.02,1.48,.92,.01),box(C.blue,0,1.84,.025,1.48,.14,.01),box("#7fb6d6",.2,1.3,.026,.3,.2,.004),box("#9cc98a",-.3,1.2,.026,.5,.4,.004)],
 mirror:()=>[cyl(C.dg,0,1.6,0,.05,3.2,G_CYL6),part(new T.TorusGeometry(.42,.05,6,20),C.orange,0,3.05,.12),part(new T.CircleGeometry(.4,20),"#d9e2e6",0,3.05,.13),box(C.dg,0,3.05,.06,.08,.08,.14)],
 deli:()=>[cyl(C.orange,0,.42,0,.04,.76,G_CYL6),cyl("#f4f4ef",0,.6,0,.043,.06,G_CYL6),cyl("#f4f4ef",0,.72,0,.043,.06,G_CYL6),cyl(C.black,0,.02,0,.1,.04,G_CYL6)],
 aframe:()=>{const l=[];for(const s of [-.65,.65]){l.push(box(C.dg,s,.55,.22,.06,1.15,.06,0,-.2),box(C.dg,s,.55,-.22,.06,1.15,.06,0,.2));}for(let i=0;i<6;i++)l.push(box(i%2?C.black:C.yel,-.55+i*.22,1.0,0,.22,.2,.05));l.push(box(C.dg,0,.3,0,1.4,.04,.04));return l;},
 planter:()=>{const l=[box(C.wood,0,.36,0,1,.72,1),box("#4b3a2a",0,.71,0,.88,.03,.88)];for(let i=-2;i<=2;i++){l.push(box(C.woodD,i*.2,.36,.505,.02,.7,.01),box(C.woodD,i*.2,.36,-.505,.02,.7,.01),box(C.woodD,.505,.36,i*.2,.01,.7,.02),box(C.woodD,-.505,.36,i*.2,.01,.7,.02));}return l;},
 dirsign:()=>[box(C.dg,-.55,1.1,0,.08,2.2,.08),box(C.dg,.55,1.1,0,.08,2.2,.08),box(C.blue,0,1.55,-.02,1.2,1.0,.06),box(C.dg,0,2.1,0,1.3,.06,.12),box(C.granD,0,.04,0,1.5,.08,.4)],
 bikeC8:()=>bike(true,8),bikeC12:()=>bike(true,12),bike10:()=>bike(true,10),bikeO:()=>bike(false,8),
 lantern:()=>[cyl(C.dg,0,.2,0,.12,.4,G_CYL6),cyl(C.dg,0,.6,0,.04,.8,G_CYL6),box("#fff3c8",0,1.05,0,.16,.14,.16),box(C.dg,0,1.15,0,.2,.04,.2)]
};
function recy(body){const l=[box(body,0,.6,0,1.5,1.2,.62),box(C.dg,0,1.23,0,1.56,.06,.68),box(C.dg,0,.03,0,1.56,.06,.68)];const cols=["#2f6fd1","#f3c623","#e9e9e9"];
  for(let i=0;i<3;i++){const x=(i-1)*.48;l.push(box(C.black,x,.95,.312,.32,.14,.01),box(cols[i],x,.72,.312,.38,.1,.01));}return l;}
function cab(col){CC.set(col).multiplyScalar(.8);const d="#"+CC.getHexString();return [box(col,0,.65,0,1,1.3,.5),box(d,0,1.32,0,1.06,.05,.56),box(C.conc,0,.05,0,1.2,.1,.7),box(d,0,.7,.251,.02,1,.005)];}
function board(v,lit){const l=[box(C.dg,-.8,1.15,0,.07,2.3,.07),box(C.dg,.8,1.15,0,.07,2.3,.07),box(C.dg,0,1.6,-.02,1.68,1.16,.07),box("#c7a46d",0,1.6,.02,1.56,1.04,.01)];
  const cols=["#ffffff","#fff3c4","#d7ecff","#ffd9d9","#e4f7d6","#f3e3ff","#ffe7c2"];let s=v*7+3;const r=()=>((s=(s*9301+49297)%233280)/233280);
  for(let i=0;i<8;i++){const w=.32+r()*.2,h=.34+r()*.18,x=-.55+(i%4)*.37+(r()-.5)*.06,y=1.82-Math.floor(i/4)*.48+(r()-.5)*.06;l.push(box(cols[Math.floor(r()*7)],x,y,.028,w,h,.004),box(r()<.5?"#1a1a1a":C.red,x,y+h*.3,.031,w*.7,.04,.003));}
  if(lit)l.push(box(C.dg,0,2.33,.15,.06,.06,.3),box("#fff6d5",0,2.28,.3,.5,.04,.08));return l;}
function bike(cov,cap){const n=Math.max(3,Math.round(cap/2)),L=(n-1)*.8,l=[];for(let i=0;i<n;i++){const x=-L/2+i*.8;l.push(box(C.galv,x-.25,.42,0,.05,.84,.05),box(C.galv,x+.25,.42,0,.05,.84,.05),box(C.galv,x,.84,0,.55,.05,.05));}
  if(cov){for(const sx of [-L/2-.5,L/2+.5])for(const sz of [-1,1])l.push(box(C.dg,sx,1.15,sz,.08,2.3,.08));l.push(box("#c5d3da",0,2.32,0,L+1.4,.05,2.4,0,.06),box(C.dg,0,2.28,1.2,L+1.4,.08,.08),box(C.dg,0,2.28,-1.2,L+1.4,.08,.08));}
  const bc=["#2b5aa8","#c23b3b","#e0e0e0","#2f2f2f"];for(let i=0;i<Math.min(3,n);i++){const x=-L/2+(i*2+.5)*.8;const c=bc[i%4];
    l.push(part(G_CYL12,"#222",x,.34,.55,0,0,Math.PI/2,.66,.04,.66),part(G_CYL12,"#222",x,.34,-.5,0,0,Math.PI/2,.66,.04,.66),box(c,x,.6,0,.04,.05,1.0,0,.25),box(c,x,.55,.25,.04,.5,.04,0,.3),box(C.black,x,.88,-.32,.1,.04,.22),box("#555",x,.95,.48,.5,.03,.03));}
  return l;}

/* ═════════ 1) OSM 실제 소품 ═════════ */
const DEF={
 bench:{n:"벤치",r:.9,face:"path",make:(x,z,ry,e)=>put(e==="b"?"benchB":"benchN",P[e==="b"?"benchB":"benchN"],x,z,ry)},
 bin:{n:"쓰레기통(관악구 회색 금속)",r:.35,face:"path",dup:/bin|recy/,make:(x,z,ry)=>put("bin",P.bin,x,z,ry)},
 recy:{n:"분리수거함",r:.8,face:"path",dup:/bin|recy/,make:(x,z,ry,e)=>put(/green/.test(e)?"recyGreen":"recyGrey",/green/.test(e)?P.recyGreen:P.recyGrey,x,z,ry)},
 vend:{n:"자판기",r:.6,face:"path",dup:/vend/,make:(x,z,ry)=>{const v=A.props&&A.props.vendGeo;if(v)put("vendA",()=>[v()],x,z,ry);}},
 bike:{n:"자전거 거치대",r:2.2,face:"path",dup:/bike|rack/,make:(x,z,ry,e)=>{const cov=/c/.test(e),cap=parseInt(e.replace(/\D/g,""))||8;const k=cov?(cap>=12?"bikeC12":cap>=10?"bike10":"bikeC8"):"bikeO";put(k,P[k],x,z,ry);}},
 water:{n:"음수대",r:.5,face:"path",make:(x,z,ry)=>put("water",P.water,x,z,ry)},
 atm:{n:"ATM 부스(상표 없음)",r:.7,face:"path",indoor:true,make:(x,z,ry)=>put("atm",P.atm,x,z,ry)},
 post:{n:"우체통",r:.4,face:"path",make:(x,z,ry)=>put("post",P.post,x,z,ry)},
 stamp:{n:"서울둘레길 스탬프함",r:.4,face:"path",make:(x,z,ry)=>put("stamp",P.stamp,x,z,ry)},
 grit:{n:"제설함",r:.6,face:"path",make:(x,z,ry)=>{put("grit",P.grit,x,z,ry);addFace(textCell("grit","제설함",{bg:"#ffffff",fg:C.green,aspect:.48/.15,ts:40}),.48,.15,x+Math.sin(ry)*.302,Y(x,z)+.5,z+Math.cos(ry)*.302,ry,.003);}},
 hyd:{n:"소화전",r:.3,face:"path",dup:/hyd/,make:(x,z,ry,e)=>put(e==="underground"?"hydU":"hydP",e==="underground"?P.hydU:P.hydP,x,z,ry)},
 ext:{n:"옥외 소화기함",r:.3,face:"path",make:(x,z,ry)=>put("ext",P.ext,x,z,ry)},
 cab:{n:"전기 분전함",r:.6,face:"path",make:(x,z,ry,e)=>put(/white/.test(e)?"cabWhite":"cabGrey",/white/.test(e)?P.cabWhite:P.cabGrey,x,z,ry)},
 cctv:{n:"교통 CCTV",r:.3,face:"road",make:(x,z,ry)=>put("cctv",P.cctv,x,z,ry)},
 flag:{n:"국기봉",r:.6,max:6,o:{padOk:true},make:(x,z,ry)=>{put("flagpole",()=>[box(C.gran,0,.3,0,1.2,.6,1.2),cyl("#e9e9e4",0,4.6,0,.05,8.2,G_CYL6),part(G_ICO,"#d4af37",0,8.8,0,0,0,0,.2,.2,.2)],x,z,ry);
   const y=Y(x,z);addFace(flagCell(),1.95,.98,x+Math.sin(ry+Math.PI/2)*1.0,y+7.9,z+Math.cos(ry+Math.PI/2)*1.0,ry,0,true);}},
 tel:{n:"공중전화",r:.6,face:"path",make:(x,z,ry)=>put("tel",P.tel,x,z,ry)},
 gazebo:{n:"정자, 쉼터",r:2.6,max:5,o:{noWalk:true},make:(x,z,ry,e,id)=>{const k={n10216116829:"pagoda",n13312389791:"hexa",w1469808354:"pergolaM"}[id]||"gazebo";put(k,P[k],x,z,ry);}},
 statue:{n:"낙성대 기마상(대략적 암시)",r:3,max:8,o:{padOk:true,lm:0},face:"path",make:(x,z,ry)=>put("statue",P.statue,x,z,ry)},
 smoke:{n:"흡연부스",r:1.8,max:6,face:"path",make:(x,z,ry)=>{put("smoke",P.smoke,x,z,ry);const c=Math.cos(ry),s=Math.sin(ry);addFace(textCell("smoke","흡연부스",{bg:C.blue,aspect:1/.26,ts:40}),1.0,.26,x+s*1.22+c*.8,Y(x,z)+2.25,z+c*1.22-s*.8,ry,.012,false,true);}},
 bookret:{n:"도서 반납함",r:.6,face:"path",make:(x,z,ry)=>{put("bookret",P.bookret,x,z,ry);addFace(textCell("bookret","도서 반납함",{bg:C.blue,aspect:.7/.18,ts:34}),.7,.18,x+Math.sin(ry)*.302,Y(x,z)+.75,z+Math.cos(ry)*.302,ry,.003,false,true);}},
 board:{n:"게시판",r:.9,face:"path",make:(x,z,ry,e)=>{const k=/L/.test(e)?"boardL":(Math.abs(x*7+z*3)|0)%2?"board1":"board0";put(k,P[k],x,z,ry);}},
 bollard:{n:"볼라드",r:.15,max:2,make:(x,z,ry)=>put("bollard",P.bollard,x,z,ry)},
 liftgate:{n:"차단기",r:.35,max:8,face:"road",make:(x,z,ry)=>put("liftgate",P.liftgate,x,z,ry)},
 booth:{n:"경비 초소",r:1.3,max:8,face:"road",make:(x,z,ry)=>put("booth",P.booth,x,z,ry)},
 gate:{n:"철문(열림)",r:1.4,max:6,face:"road",make:(x,z,ry)=>put("gate",P.gate,x,z,ry)},
 tree:{n:"가로수(OSM natural=tree)",r:.6,max:2.5,o:{spotOk:true},make:(x,z)=>tree("zel",x,z,1)},/*i18n-skip*/
 rock:{n:"이름 있는 바위",r:2,max:6,o:{padOk:true},make:(x,z,ry,e,id)=>{const k=id==="n10609324968"?"rockFace":"rockPig";put(k,P[k],x,z,ry,{dy:-.3});}},
 spring:{n:"약수터",r:1.2,max:6,face:"path",make:(x,z,ry)=>put("spring",P.spring,x,z,ry)},
 fit:{n:"야외 운동기구",r:1.1,face:"path",make:(x,z,ry)=>put("fit",P.fit,x,z,ry)},
 picnic:{n:"피크닉 테이블",r:1.1,face:"path",make:(x,z,ry)=>put("picnic",P.picnic,x,z,ry)},
 air:{n:"흙먼지털이기",r:.4,face:"path",make:(x,z,ry)=>put("air",P.air,x,z,ry)},
 mill:{n:"물레방아",r:1.5,max:5,face:"path",make:(x,z,ry)=>put("mill",P.mill,x,z,ry+Math.PI/2)},
 manhole:{n:"맨홀(인도, 광장)",r:.35,max:0,o:{spotOk:true},make:(x,z,ry)=>put("manhole",P.manhole,x,z,ry,{dy:.004})},
 charger:{n:"전기버스 충전기",r:.8,max:6,face:"road",make:(x,z,ry)=>{put("charger",P.charger,x,z,ry);const c=Math.cos(ry),s=Math.sin(ry);put("charger",P.charger,x+c*1.4,z-s*1.4,ry);}},
 mast:{n:"통신 철탑",r:.8,max:6,make:(x,z,ry)=>put("mast",P.mast,x,z,ry)},
 guide:{n:"등산로 이정표",r:.4,max:4,face:"path",make:(x,z,ry)=>put("guide",P.guide,x,z,ry)},
 mapb:{n:"지역 안내도",r:1,max:5,face:"path",make:(x,z,ry)=>put("mapb",P.mapb,x,z,ry)}
};
function roadFace(x,z){try{const ra=R&&R.roadAt&&R.roadAt(x,z);if(ra&&ra.nx!=null)return Math.atan2(-ra.side*ra.nx,-ra.side*ra.nz);}catch(e){}return facePath(x,z,0);}
const mappedShelters=new Set(window.Sports?.off?[]:G.D.b.filter(b=>b.shelterType==="gazebo").map(b=>"w"+b.osmWay));
const mappedGateNodes=new Set(OSMW.filter(([kind])=>kind==="gatew").flatMap(([, ,points])=>points.map(([x,z])=>x+","+z)));
for(const [ty,ox,oz,id,e] of OSM){yield;if(mappedShelters.has(id)){skip(ty,"전용 쉼터");continue;}const d=DEF[ty];if(!d){skip(ty,"종류 없음");continue;}/*i18n-skip*/
  // The gate ways below supply the jambs. Their centre nodes sit in the open passage.
  if(ty==="gate"&&mappedGateNodes.has(ox+","+oz))continue;
  if(d.dup&&SPOTS.near(ox,oz,3,d.dup)){skip(ty,"중복");continue;}/*i18n-skip*/
  if(d.indoor&&bAt(ox,oz,0)){skip(ty,"실내");continue;}
  if(ty==="manhole"&&onRoad(ox,oz)){skip(ty,"차도(roads 데칼)");continue;}/*i18n-skip*/
  const o=Object.assign({max:d.max==null?3.5:d.max},d.o||{});
  // 12동 쪽은 진입 차로보다 3m 높은 광장이다. 맞은편 철쭉을 피해 차단기와 정산기 자리를 함께 본다.
  const entry=id==="n1789861867"&&R?.roadAt&&free(315.925,292.092,d.r,o)&&free(315.14,291.051,.4,o);
  const p=entry?[315.925,292.092]:near(ox,oz,d.r||.5,o);if(!p){skip(ty,"빈자리 없음");continue;}/*i18n-skip*/
  const ry=d.face==="road"?roadFace(ox,oz):d.face==="path"?facePath(p[0],p[1]):rnd()*6.283;
  try{d.make(p[0],p[1],ry,e,id);}catch(err){skip(ty,"오류");console.warn("REALDETAILS make",ty,err);continue;}/*i18n-skip*/
  if(ty!=="tree")use(p[0],p[1],d.r||.5);mySpot(ty,p[0],p[1]);cnt("osm:"+ty);item(ty,d.n,p[0],p[1],"OSM "+id);}
// OSM 거울(campus.json poi traffic_mirror)
for(const q of D.poi){if(q.t!=="traffic_mirror")continue;yield;const p=near(q.c[0],q.c[1],.3,{max:4});if(!p)continue;put("mirror",P.mirror,p[0],p[1],roadFace(q.c[0],q.c[1]));use(p[0],p[1],.4);cnt("osm:mirror");item("mirror","도로 반사경",p[0],p[1],"OSM highway=traffic_mirror");}/*i18n-skip*/
// OSM 선 울타리, 담: 금속 철망(철망 텍스처), 담(콘크리트), 철문(기둥만)
// A greyscale coverage map keeps distant wire see-through as its diamonds shrink below a pixel.
const LINK=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,64,64);g.strokeStyle="#fff";g.lineWidth=1.1;
  for(let i=-64;i<128;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+64,64);g.stroke();g.beginPath();g.moveTo(i+64,0);g.lineTo(i,64);g.stroke();}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;})();
const FMAT=new T.MeshLambertMaterial({alphaMap:LINK,color:0x667169,transparent:true,depthWrite:false,side:T.DoubleSide});
FMAT.forceSinglePass=true;
function fenceQuad(c,x0,z0,x1,z1,y0,y1,h){const L=Math.hypot(x1-x0,z1-z0);const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute([x0,y0,z0,x1,y1,z1,x1,y1+h,z1,x0,y0,z0,x1,y1+h,z1,x0,y0+h,z0],3));
  const u=L/.45,v=h/.45;g.setAttribute("uv",new T.Float32BufferAttribute([0,0,u,0,u,v,0,0,u,v,0,v],2));g.computeVertexNormals();c.fence.push(g);}
let fenceM=0,wallM=0;
// 줄지어 이어지는 것은 부품 상자(kit-rail.js)가 받으면 바꿔 끼운다. 자리만 알려 주고, 옛 모양은 따로 묶어 두었다가 그때 치운다
const LINES=API.lines={osm:[],logs:[],blocked:(x,z)=>!inB(x,z)||inPad(x,z),gone:false,stairsGone:false};
const stadiumCourts=PADS.filter(p=>p.cluster==="track"&&p.kind==="basketball");
for(const [kind,id,pts] of OSMW){
  if(kind==="gatew"){
    for(const q of [pts[0],pts[pts.length-1]])if(free(q[0],q[1],.15,{max:0,spotOk:true,padOk:true}))put("gpost",()=>[box(C.dg,0,.95,0,.16,1.9,.16),box(C.dg2,0,1.92,0,.2,.05,.2)],q[0],q[1],0);
    cnt("osm:gate-way");continue;
  }
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.5)continue;
    // The two court sidelines share this mapped fence with the running track. Sports owns the net there.
    if(id==="w1469808349"&&stadiumCourts.some(p=>edgeDist(...a,p.P)<.05&&edgeDist(...b,p.P)<.05))continue;
    {const q=LINES.osm[LINES.osm.length-1];if(q&&q[2]===id&&q[1][q[1].length-1]===a)q[1].push(b);else LINES.osm.push([kind,[a,b],id]);}
    const n=Math.max(1,Math.ceil(L/2.5)),ang=Math.atan2(b[0]-a[0],b[1]-a[1]);let prev=null;
    for(let j=0;j<=n;j++){if(j%8===0)yield;const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;const ok=inB(x,z)&&!onRoad(x,z)&&!bAt(x,z,0)&&!inPad(x,z)&&!window.Survey?.cut(kind==="fence"?1:4,x,z);const y=gH(x,z);
      if(ok&&prev){const c=chunk(x,z);(window.SolidLines||=[]).push([prev[0],prev[1],x,z,kind==="fence"?1.75:1.3,1]);if(kind==="fence"){fenceQuad(c,prev[0],prev[1],x,z,prev[2]+.05,y+.05,1.75);c.lines.push(box(C.dg,x,y+.9,z,.06,1.8,.06),box(C.dg,(x+prev[0])/2,(y+prev[2])/2+1.8,(z+prev[1])/2,.04,.04,Math.hypot(x-prev[0],z-prev[1]),ang,-Math.atan2(y-prev[2],Math.hypot(x-prev[0],z-prev[1]))));fenceM++;}
        else{const mx=(x+prev[0])/2,mz=(z+prev[1])/2,my=(y+prev[2])/2,l=Math.hypot(x-prev[0],z-prev[1])+.05;c.parts.push(box("#b4afa6",mx,my+.55,mz,.28,1.3,l,ang),box("#9a958c",mx,my+1.23,mz,.36,.08,l+.02,ang));wallM++;}}
      prev=ok?[x,z,y]:null;}}
  cnt("osm:"+kind);}
item("fence","금속 울타리, 담(OSM barrier=wall/fence)",0,0,"OSM "+OSMW.length+"줄");/*i18n-skip*/

/* ═════════ 2) 대표 장소 ═════════ */
const LM=id=>{try{return window.Landmarks&&Landmarks._dbg&&Landmarks._dbg.LMS.find(s=>s.id===id);}catch(e){return null;}};
function* place(name,fn){yield;try{yield* fn();cnt("place:"+name);}catch(e){console.warn("REALDETAILS place",name,e);skip(name,"오류");}}/*i18n-skip*/

// 2-1) 정문 광장: 사진(main-gate.jpg, CC0) — 진입로와 광장 사이 주황 차선규제봉 줄, 정문 다리 옆 A형 바리케이드, 동쪽 잔디 단풍(벚나무)
yield* place("gate",function*(){const gate=(A&&A.gate)?[A.gate.position.x,A.gate.position.z]:[-230.2,-484.6];
  const GP=[[-247.5,-510.6],[-247.4,-506.7],[-245.5,-484.5],[-244.7,-476.7],[-223.6,-428.8],[-221.0,-424.5],[-218.2,-419.6],[-213.8,-415.4],[-205.2,-410.7],[-205.6,-414.7],[-206.1,-419.2],[-213.4,-494.3],[-213.2,-505.9],[-212.7,-509.9],[-212.2,-514.1],[-216.8,-514.6],[-218.3,-520.0],[-218.8,-526.8],[-237.9,-521.9],[-242.7,-520.1]];
  let nD=0;const step=LOW?4.4:2.2;
  for(let i=0;i<GP.length;i++){const a=GP[i],b=GP[(i+1)%GP.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<2)continue;const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;let nx=-uz,nz=ux;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(pip(mx+nx,mz+nz,GP)){nx=-nx;nz=-nz;}
    for(let t=1;t<L-1;t+=step){const x=a[0]+ux*t-nx*.45,z=a[1]+uz*t-nz*.45;if(Math.hypot(x-gate[0],z-gate[1])>75)continue;if(!onRoad(x+nx*1.6,z+nz*1.6))continue;if(!free(x,z,.12,{pad:.2,spotOk:true}))continue;put("deli",P.deli,x,z,0);use(x,z,.15);nD++;}}
  CNT["gate:차선규제봉"]=nD;/*i18n-skip*/
  let nA=0;for(const [dx,dz] of [[-9,4],[-8,-3],[-10,10],[9,-6]]){if(nA>=3)break;const p=near(gate[0]+dx,gate[1]+dz,.8,{max:3,spotOk:true});if(!p)continue;put("aframe",P.aframe,p[0],p[1],facePath(p[0],p[1]));use(p[0],p[1],.9);nA++;}
  CNT["gate:A형 바리케이드"]=nA;/*i18n-skip*/
  let nT=0;for(let i=0;i<40&&nT<5;i++){const x=-204+rnd()*16,z=-505+rnd()*80;if(Math.hypot(x-gate[0],z-gate[1])<20)continue;if(free(x,z,2.6,{noWalk:true,spotOk:false})){tree("cherry",x,z,1);nT++;}}
  CNT["gate:벚나무"]=nT;item("gateplaza","정문 광장 차선규제봉, 바리케이드, 벚나무",gate[0],gate[1],"photos/main-gate.jpg (CC0, H. Y. Shin 2017)");});/*i18n-skip*/

// 2-2) 자하연: 인문관 쪽 물가에 물 위로 낸 나무 데크 + 물 쪽 나무 난간
yield* place("jaha",function*(){const JA=[[76.3,144.6],[88.3,158.0],[109.2,165.5],[117.0,153.0],[86.4,131.4]];const st=LM("jaha");
  const cx=JA.reduce((s,p)=>s+p[0],0)/JA.length,cz=JA.reduce((s,p)=>s+p[1],0)/JA.length;const level=st?.level??window.Jahayeon?.waterY??(G.hAt(cx,cz)-.03);
  const a=JA[1],b=JA[2],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;let nx=-uz,nz=ux;if(!pip((a[0]+b[0])/2+nx*1.5,(a[1]+b[1])/2+nz*1.5,JA)){nx=-nx;nz=-nz;}// 안쪽(물)
  const ang=Math.atan2(ux,uz),top=Math.max(level+.32,Math.min(gH(a[0],a[1]),gH(b[0],b[1]))+.05),W=2.3,list=[];
  window.Jahayeon?.addDeck?.((a[0]+b[0])/2+nx*(W/2+.05),(a[1]+b[1])/2+nz*(W/2+.05),ux,uz,L-3.2,W,top+.03);
  for(let t=1.6;t<L-1.6;t+=.3){const x=a[0]+ux*t+nx*(W/2+.05),z=a[1]+uz*t+nz*(W/2+.05);list.push(box(((t*10|0)%3)?"#9a6a40":"#8c5f38",x,top,z,W,.06,.285,ang));}
  for(let t=2;t<L-1.6;t+=2)for(const o of [.25,W-.1]){const x=a[0]+ux*t+nx*o,z=a[1]+uz*t+nz*o;list.push(box(C.woodD,x,(top+level-.9)/2,z,.14,top-level+.9,.14,ang));}
  const rs=LOW?2.4:1.6;let prevP=null;for(let t=1.6;t<=L-1.6+.01;t+=rs){const x=a[0]+ux*t+nx*(W-.06),z=a[1]+uz*t+nz*(W-.06);list.push(box(C.woodD,x,top+.5,z,.1,.95,.1,ang));prevP=[x,z];}
  for(const hh of [.55,.95]){const t0=1.6,t1=L-1.6;const x=a[0]+ux*(t0+t1)/2+nx*(W-.06),z=a[1]+uz*(t0+t1)/2+nz*(W-.06);list.push(box(hh>.9?"#7a5132":C.woodD,x,top+hh,z,hh>.9?.12:.06,hh>.9?.06:.05,t1-t0,ang));}
  // 데크 양 끝 진입 쪽 가로 난간(물 쪽 모서리)
  for(const t of [1.6,L-1.6]){const x=a[0]+ux*t+nx*(W/2+.4),z=a[1]+uz*t+nz*(W/2+.4);list.push(box("#7a5132",x,top+.95,z,W-.8,.06,.12,ang));}
  raw(cx,cz,list);use((a[0]+b[0])/2+nx*1.2,(a[1]+b[1])/2+nz*1.2,L/2);
  // 데크 위 벤치 둘(물을 봄)
  for(const t of [L*.33,L*.66]){const x=a[0]+ux*t+nx*.75,z=a[1]+uz*t+nz*.75;put("benchN",P.benchN,x,z,Math.atan2(nx,nz)+Math.PI,{y:top+.03});}
  item("jahadeck","자하연 나무 데크, 난간",(a[0]+b[0])/2,(a[1]+b[1])/2,"landmarks 자하연 면(OSM natural=water) 인문관 쪽 물가, 데크, 난간 형태는 대표 사진 확인 불가로 일반형");});/*i18n-skip*/

// 2-3) 계단 손잡이: 캠퍼스 모든 OSM 계단(landmarks.js 계단 빌더와 같은 규칙으로 디딤판 높이 계산). 넓은 계단(10m)은 가운데 스테인리스 손잡이 추가
const STEP_LIFT=0.14;
function stairPlan(L2,dh){let n;if(L2<12)n=Math.max(2,Math.round(L2/.42));else n=clamp(Math.round(dh/.13),Math.ceil(L2/4.5),Math.floor(L2/.4));n=Math.min(n,70);
  const rise=clamp(dh/n,L2>18?.1:.07,Math.max(dh+.5,L2>18?n*.1:0)/n);return {n,rise,d:L2/n};}
let railRuns=0,railPosts=0;
yield* place("rails",function*(){const inBp=p=>p[0]>X0+2&&p[0]<X1-2&&p[1]>Z0+2&&p[1]<Z1-2;const PS=LOW?4:2.6;const sGH=(R&&R.groundHeight)?R.groundHeight:gH;
  for(const [wi,r] of D.r.entries()){if(r.t!=="steps"||r.tu)continue;
    const count=Number(window.CampusRoadSurvey?.ways[wi]?.step_count)||0;
    const total=r.p.reduce((m,p,j)=>m+(j?Math.hypot(p[0]-r.p[j-1][0],p[1]-r.p[j-1][1]):0),0);
    const runs=window.Landmarks?.exteriorStairRuns?.(r.p,bAt)||r.p.slice(1).map((b,i)=>[r.p[i],b]);
    for(let [a,b] of runs){yield;if(!inBp(a)||!inBp(b))continue;if(window.EngTowers?.ownsStair?.(a,b)||window.Landmarks?.acroStair?.(a,b))continue;
      const animal=window.Roads?.animalStairFor?.(a,b),lectureLot=window.Landmarks?.lectureStair?.(a,b);
      if(animal){a=animal.start;b=animal.end;}else if(lectureLot)a=lectureLot.start;
      const stairGround=lectureLot&&R?.surfaceH?R.surfaceH:sGH;
      const L2=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L2<2.4)continue;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(bAt(mx,mz,0))continue;if(window.LibStair&&LibStair.owns&&LibStair.owns(a,b))continue;// 중도 대계단은 lib-stairs.js(난간벽)
      let ya=animal?.low??stairGround(...a),yb=animal?.high??stairGround(...b);if(ya>yb){[a,b]=[b,a];[ya,yb]=[yb,ya];}const S=animal?.plan||stairPlan(L2,yb-ya),lift=animal?0:STEP_LIFT;const W=animal?.width??lectureLot?.width??window.Landmarks?.lawnStairWidth?.(a,b)??(wi===521?10:window.CampusWalkways.width(r,wi));if(!W)continue;
      const ux=(b[0]-a[0])/L2,uz=(b[1]-a[1])/L2,ry=Math.atan2(ux,uz);const stepTop=t=>ya+lift+Math.min(S.n,Math.floor(t/S.d)+1)*S.rise;const nose=t=>ya+lift+clamp(t/S.d,0,S.n)*S.rise+S.rise*.5;
      const offs=animal?[[0,C.steel]]:W>=10?[[-(W/2-.3),C.dg],[0,C.steel],[W/2-.3,C.dg]]:W>=5?[[-(W/2-.25),C.dg],[W/2-.25,C.dg]]:[[W/2-.2,C.dg]];const c=chunk(mx,mz);
      for(const [o,col] of offs){const px=-uz*o,pz=ux*o;
        // 끝 기둥과 18cm보다 가까운 중간 기둥은 생략한다. 끝에서 되돌아가는 짧은 손잡이도 막는다.
        const ts=[],tip=L2-.35;
        // 900동 앞 콘크리트 보행로는 955번 계단의 낮은 끝에서 약 6m까지 이어진다.
        for(let t=wi===955?6.35:.35;t<tip-.18;t+=PS)ts.push(t);
        ts.push(tip);
        // 계단 선이 차도 가운데까지 이어지기도 한다. 길에 걸친 끝은 계단 쪽으로 물린다.
        // 1m 격자 사이로 나온 아스팔트와 인도도 확인하고, 홀로 남은 기둥은 놓지 않는다.
        let first=0,end=ts.length;
        if(R?.isRoad){
          for(const dir of [1,-1])while(end-first>=2){
            const i=dir===1?first:end-1,t=ts[i],x=a[0]+ux*t+px,z=a[1]+uz*t+pz;
            const edge=R.isRoad(x,z)||R.isSidewalk?.(x,z)||R.roadCoverage?.(x,z)>.1||R.nearAsphalt?.(x,z);
            if(!edge)break;
            if(end-first===2&&(ts[i+dir]-t)*dir>.7)ts[i]+=dir*.35;
            else if(dir===1)first++;else end--;
          }
          if(end-first<2)continue;
        }
        const special=animal||lectureLot||window.Landmarks?.lawnStairWidth(a,b)!=null||wi===521;
        const profile=!special&&window.Landmarks?.profileForSteps(a,b,W,count?Math.max(1,Math.round(count*L2/total)):0,stairGround);
        const rail=t=>profile?profile.height(t,o)+.90:nose(t)+.90;
        let last=null;
        for(let i=first;i<end;i++){const t=ts[i],x=a[0]+ux*t+px,z=a[1]+uz*t+pz,y0=profile?profile.height(t,o):Math.max(stepTop(t),sGH(x,z)),y1=rail(t);
          c.rails.push(box(col,x,(y0+y1)/2,z,.05,Math.max(.05,y1-y0),.05));railPosts++;
          if(last){const run=t-last.t,dy=y1-last.y;
            c.rails.push(box(col,(x+last.x)/2,(y1+last.y)/2,(z+last.z)/2,.055,.055,Math.hypot(run,dy),ry,-Math.atan2(dy,run)));}
          last={t,x,z,y:y1};
        }}
      railRuns++;}}
  CNT["계단 손잡이 줄"]=railRuns;CNT["손잡이 기둥"]=railPosts;});

// 2-3b) 중앙도서관, 관정관 계단 둘레 적송(gwanjeong-snow.jpg: 계단길 옆 소나무)
yield* place("cals-entrance-pine",function*(){if(new URLSearchParams(location.search).get("b200")!=="0")tree("pine",-177.869,480.207,1.04,"200동 현관 돌 화단");});
yield* place("libpines",function*(){let n=0;for(const r of D.r){if(r.t!=="steps"||r.tu)continue;const m=r.p[Math.floor(r.p.length/2)];if(m[0]<20||m[0]>170||m[1]<230||m[1]>380)continue;
    for(let i=1;i<r.p.length&&n<8;i++){
      const a=r.p[i-1],b=r.p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(L<4||window.LibStair?.owns?.(a,b))continue;
      const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
      const apron=window.Landmarks?.acroWidth?.(a,b),W=apron??(L>30?10:L>18?5:2.8);
      for(const sd of [-1,1]){
        const t=L*(.3+rnd()*.4),o=sd*(W/2+2.6);
        const x=a[0]+ux*t-uz*o,z=a[1]+uz*t+ux*o;
        if(!free(x,z,2.2,{noWalk:true,lm:0}))continue;
        // The banks follow the landings, several metres above the coarse DEM.
        const y=apron?window.Landmarks.plazaFloor?.(x,z):null;
        tree("pine",x,z,.95,"",y??gH(x,z));n++;
      }
    }
  }
  CNT["도서관 계단 소나무"]=n;});

// 2-4) 학생회관 앞: 나무 사각 화분(계절 꽃, kyujanggak.jpg 화분 형태) + 지붕 있는 자전거 거치대
yield* place("su",function*(){const su=G.B.find(b=>b.dong==="63");if(!su)return;const door=su.door!=null&&G.NODES[su.door]?G.NODES[su.door]:[su.c[0]+40,su.c[1]];
  const dx=door[0]-su.c[0],dz=door[1]-su.c[1],l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l;for(const q of [[-6,283,4],[10,300,1],[20,270,1],[24,284,2]])use(q[0],q[1],q[2]);// 아크로 대자보 벽, 가로등, 나무
  let n=0;for(const s of [-9,-5.5,5.5,9,13]){if(n>=4)break;const x=door[0]+nx*4.2+nz*s,z=door[1]+nz*4.2-nx*s;if(!free(x,z,.8,{spotOk:false}))continue;put("planter",P.planter,x,z,Math.atan2(nx,nz));flowers(x,Y(x,z)+.82,z,.75,.75,LOW?8:14);use(x,z,.9);n++;}
  CNT["학생회관 화분"]=n;const p=near(door[0]+nx*6-nz*14,door[1]+nz*6+nx*14,2.4,{max:8});if(p){put("bikeC12",P.bikeC12,p[0],p[1],Math.atan2(nx,nz)+Math.PI/2);use(p[0],p[1],2.6);CNT["학생회관 자전거 거치대"]=1;}
  item("su","학생회관 앞 화분, 자전거 거치대",door[0],door[1],"kyujanggak.jpg 화분 형태, 위치는 63동 출입구(campus.json)");});/*i18n-skip*/

// 2-5) 버들골: 잔디 보호 나무 말뚝, 밧줄 울타리(길 쪽 가장자리), 피크닉 테이블, 쓰레기통
yield* place("budle",function*(){const BP=D.a.find(a=>a.n==="버들골");if(!BP)return;const Pp=BP.p;let np=0,pr=null,log=null;const gap=LOW?4.5:3;
  for(let i=0;i<Pp.length;i++){yield;const a=Pp[i],b=Pp[(i+1)%Pp.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<3){pr=null;continue;}const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;let nx=-uz,nz=ux;if(!pip((a[0]+b[0])/2+nx,(a[1]+b[1])/2+nz,Pp)){nx=-nx;nz=-nz;}
    for(let t=0;t<L;t+=gap){const x=a[0]+ux*t+nx*1.4,z=a[1]+uz*t+nz*1.4;const pp=nearestPath(x,z,7);if(!pp||!free(x,z,.12,{spotOk:true,lm:0})){pr=null;continue;}const y=gH(x,z);
      const c=chunk(x,z);c.lines.push(box(C.woodD,x,y+.32,z,.1,.64,.1),box("#5a3d26",x,y+.66,z,.12,.04,.12));np++;if(!pr)LINES.logs.push(log=[]);log.push([x,z]);
      if(pr&&Math.hypot(pr[0]-x,pr[1]-z)<gap+.5){const mx=(x+pr[0])/2,mz=(z+pr[1])/2,hl=Math.hypot(x-pr[0],z-pr[1]);c.lines.push(box("#d8c9a3",mx,(y+pr[2])/2+.5,mz,.025,.025,hl,Math.atan2(x-pr[0],z-pr[1]),-Math.atan2(y-pr[2],hl)));}
      pr=[x,z,y];}}
  CNT["버들골 말뚝"]=np;let nt=0;for(let i=0;i<120&&nt<4;i++){const x=360+rnd()*160,z=310+rnd()*310;if(!pip(x,z,Pp)||edgeDist(x,z,Pp)<8||!free(x,z,1.3,{noWalk:true}))continue;put("picnic",P.picnic,x,z,rnd()*6.28);use(x,z,1.5);nt++;}
  CNT["버들골 피크닉 테이블"]=nt;let nb=0;for(let i=0;i<Pp.length&&nb<3;i+=Math.max(1,Math.floor(Pp.length/4))){const q=Pp[i];const pp=nearestPath(q[0],q[1],12);if(!pp)continue;const p=near(pp[0]+2,pp[1]+2,.4,{max:4});if(!p)continue;put("bin",P.bin,p[0],p[1],facePath(p[0],p[1]));use(p[0],p[1],.5);nb++;}
  CNT["버들골 쓰레기통"]=nb;item("budle","버들골 말뚝 울타리, 피크닉 테이블",440,430,"OSM leisure=park name=버들골(면), 일반형 잔디 보호 울타리");});/*i18n-skip*/

// The Engineering Falls terrace and seats follow the pool and its banks in landmarks.js.
const fallDeck=window.EngineeringFalls?.deckCenter;
if(fallDeck)item("falldeck","공대폭포 관람 데크, 난간",...fallDeck,Landmarks.get("fall").src);

// 2-7) 기숙사(관악사) 삼거리: 도로 반사경, 파란 방향 표지 둘, 느티나무
yield* place("dorm3",function*(){const bs=D.poi.filter(p=>p.t==="bus_stop"&&p.n&&/관악사삼거리/.test(p.n));const c0=bs.length?[bs.reduce((s,p)=>s+p.c[0],0)/bs.length,bs.reduce((s,p)=>s+p.c[1],0)/bs.length]:[502.6,145.4];
  let n=0;for(const [dx,dz] of [[9,-9],[-9,-9],[9,9],[-9,9],[12,0],[-12,0]]){if(n>=1)break;const p=near(c0[0]+dx,c0[1]+dz,.3,{max:3});if(!p)continue;put("mirror",P.mirror,p[0],p[1],Math.atan2(c0[0]-p[0],c0[1]-p[1]));use(p[0],p[1],.4);n++;}
  const k1=textCell("dir-dorm","관악사",{bg:C.blue,aspect:1.08/.34,ts:38,sub:"Gwanak Residence Halls"}),k2=textCell("dir-gate","정문, 셔틀",{bg:C.blue,aspect:1.08/.34,ts:34,sub:"Main Gate, Shuttle"});let ns=0;
  for(const [dx,dz,k] of [[6,-12,k1],[-6,12,k2],[7,10,k1],[-7,-10,k2]]){if(ns>=2)break;const p=near(c0[0]+dx,c0[1]+dz,.4,{max:4});if(!p)continue;const ry=facePath(p[0],p[1]);const y=Y(p[0],p[1]);
    put("dpole",()=>[cyl(C.dg,0,1.4,0,.05,2.8,G_CYL6),box(C.blue,0,2.4,0,1.1,.36,.04)],p[0],p[1],ry);addFace(k,1.08,.34,p[0],y+2.4,p[1],ry,.025,true);use(p[0],p[1],.5);ns++;}
  let nt=0;for(let i=0;i<30&&nt<3;i++){const a=rnd()*6.283,d=14+rnd()*14,x=c0[0]+Math.cos(a)*d,z=c0[1]+Math.sin(a)*d;if(free(x,z,2.4,{noWalk:true})){tree("zel",x,z,1.05);nt++;}}
  CNT["삼거리 반사경"]=n;CNT["삼거리 방향 표지"]=ns;CNT["삼거리 느티나무"]=nt;item("dorm3","관악사 삼거리 반사경, 방향 표지, 느티나무",c0[0],c0[1],"OSM bus_stop 관악사삼거리, 교목 느티나무(lexicon.js)");});/*i18n-skip*/


// 2-8) 규장각 앞 나무 사각 화분 다섯(kyujanggak.jpg: 입구 앞 광장에 나무 화분, 가을엔 국화)
yield* place("kyu",function*(){const b=G.B.find(q=>q.dong==="103")||G.B.find(q=>q.name&&/규장각/.test(q.name));if(!b||b.door==null||!G.NODES[b.door])return;const d=G.NODES[b.door],dx=d[0]-b.c[0],dz=d[1]-b.c[1],l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l;
  let n=0;for(const s of [-8,-4,0,4,8,-12,12]){if(n>=5)break;const x=d[0]+nx*6+nz*s,z=d[1]+nz*6-nx*s;if(!free(x,z,.8))continue;put("planter",P.planter,x,z,Math.atan2(nx,nz));flowers(x,Y(x,z)+.82,z,.75,.75,LOW?8:14);use(x,z,.9);mySpot("planter",x,z);n++;}
  CNT["규장각 화분"]=n;if(n)item("kyu","규장각 앞 나무 화분",d[0],d[1],"photos/kyujanggak.jpg (CC BY-SA 4.0, Ismoon 2019)");});

// 2-9) 건물 출입구 둘레 둥글게 다듬은 회양목(museum.jpg: 표석, 입구 앞 둥근 관목) — 안내판을 세운 주요 건물 + 박물관
const SHRUB=()=>{const g=new T.IcosahedronGeometry(.5,1);return [part(g,"#3f6b35",0,.42,0,0,0,0,1.25,.85,1.25),part(g,"#4a7a3e",.45,.32,.25,0,0,0,.8,.6,.8),part(g,"#36602f",-.4,.3,-.2,0,0,0,.75,.55,.75)];};
yield* place("shrubs",function*(){let n=0;const want=LOW?4:8;for(const dg of ["60","62","63","58","16","70","1","3","301","71","83","61","103"]){yield;const b=G.B.find(q=>q.dong===dg);if(!b||b.door==null||!G.NODES[b.door])continue;
    const d=G.NODES[b.door],dx=d[0]-b.c[0],dz=d[1]-b.c[1],l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l;let k=0;
    // The path mask can miss the diagonal stair at 60. Count eligible
    // slots in the original order so later buildings keep their seed.
    const sides=dg==="60"?[[4,-10.5],[-2.5,8.5],[2,-11],[-2.5,10.5],[-2,-6.5],[10,-3.5],[0,-9],[10,-1.5]]:null;
    let next=0;
    for(const s of [-3.2,3.2,-4.6,4.6,-6,6,-7.4,7.4,-8.8,8.8]){if(k>=want)break;for(const f of [1.6,2.6]){
      let x=d[0]+nx*f+nz*s,z=d[1]+nz*f-nx*s;
      if(!free(x,z,.7,{noWalk:true,pad:.15,lm:0}))continue;
      use(x,z,.75);k++;
      const angle=rnd()*6.28,size=.8+rnd()*.35;
      if(sides){
        let found=false;
        while(next<sides.length){
          const [u,v]=sides[next++];x=d[0]+nx*u+nz*v;z=d[1]+nz*u-nx*v;
          if(free(x,z,.7,{noWalk:true,pad:.15,lm:0})){found=true;break;}
        }
        if(!found)break;
        use(x,z,.75);
      }
      put("shrub",SHRUB,x,z,angle,{s:size,dy:-.05});mySpot("shrub",x,z);n++;break;}}}
  CNT["회양목"]=n;item("shrubs","출입구 둥근 회양목",0,0,"photos/museum.jpg (CC0) 둥근 관목");});/*i18n-skip*/

/* ═════════ 3) 공통 통일 ═════════ */
// 3-1) 주요 건물 앞 파란 안내판(kyujanggak.jpg: 파란 바탕 흰 글씨). 이름은 학교 공식 명칭의 일반형(기업 이름 뺌)
const DIRS=[["60","행정관"],["62","중앙도서관"],["63","학생회관"],["58","경영대학"],["16","사회과학대학"],["70","박물관"],["1","인문대학"],["301","공과대학"],["71","체육관"],["83","멀티미디어강의동"],["900","관악사"],["919","관악사"],["3","인문대학"],["61","기초교육원"]];
let nDir=0;for(const [dg,nm] of DIRS){yield;const b=G.B.find(q=>q.dong===dg);if(!b||b.door==null||!G.NODES[b.door])continue;const d=G.NODES[b.door],dx=d[0]-b.c[0],dz=d[1]-b.c[1],l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l;
  // Keep the post and its separate text face together beside the wide stair.
  const sites=dg==="60"?[[6.5,-3.5],[7,-3],[8,-2]]:[[4,4.5],[4,-4.5],[5.5,6],[5.5,-6],[3,7],[3,-7]];
  let p=null;for(const [f,s] of sites){const x=d[0]+nx*f+nz*s,z=d[1]+nz*f-nx*s;if(free(x,z,.8,{lm:3})){p=[x,z];break;}}if(!p)continue;
  const ry=Math.atan2(nx,nz),y=Y(p[0],p[1]);put("dirsign",P.dirsign,p[0],p[1],ry);const slot=textCell("dong"+dg,nm,{bg:C.blue,band:"#ffffff",num:dg+"동",numFg:C.blue,sub:"서울대학교 관악캠퍼스"});addFace(slot,1.14,.57,p[0],y+1.62,p[1],ry,.012,false,true);YARD.signs.push([slot,p[0],y,p[1],ry]);
  use(p[0],p[1],.9);nDir++;item("dirsign",dg+"동 "+nm+" 안내판",p[0],p[1],"kyujanggak.jpg 파란 안내판 색");}/*i18n-skip*/
CNT["파란 건물 안내판"]=nDir;
// The last direction sign is in place. Later tiles use the road meshes.
PH.clear();SPOTS.clear();USED.clear();

// 3-2) 경고용 점형 블록. 실제 보도 표면에서 네 모서리가 모두 지지되는 타일만 깐다.
const tile=R?.root?cell("warning-tile",(g,w,h)=>{
  g.scale(w/128,h/128);g.fillStyle="#ae903b";g.fillRect(0,0,128,128);
  g.fillStyle="#e9c548";g.fillRect(2,2,124,124);
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const x=16+32*i,y=16+32*j;
    g.fillStyle="#b38f35";g.beginPath();g.arc(x+1,y+2,6,0,Math.PI*2);g.fill();
    g.fillStyle="#f3d35d";g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill();
  }
}):-1;
function* layWarningTiles(){
  let nTac=0;
  const rows=new Map();
  const surfaces=[];
  R.root.traverse(o=>{if(o.isMesh&&/^roads-(sidewalk|asphalt|walkway-.*)$/.test(o.name))surfaces.push(o);});
  const banks=[];let scanned=0;
  for(const cw of R.crossings()){
    if(scanned++%24===0)yield;
    if(cw.tactile===false||tile<0)continue;
    const [tx,tz]=cw.dir;
    for(let i=0;i<2;i++){
      const s=i?1:-1,legacy=cw.length/2+.55,oldX=cw.x-tz*s*legacy,oldZ=cw.z+tx*s*legacy;
      if(!cw.tactile&&(onRoad(oldX,oldZ)||!R.isSidewalk(oldX,oldZ)||bAt(oldX,oldZ)))continue;
      const [bx,bz]=cw.banks[i];
      const len=Math.hypot(bx-cw.x,bz-cw.z),ux=(bx-cw.x)/len,uz=(bz-cw.z)/len;
      const count=Math.floor(Math.min(cw.width,3)/.3),end=cw.tactile?3.75:1.65;
      // 첫 줄과 마지막 줄 사이에서 모서리가 닿을 수 있는 구역만 남긴다.
      const rx=.15*(count*Math.abs(tx)+Math.abs(tz)),rz=.15*(count*Math.abs(tz)+Math.abs(tx));
      banks.push({cw,bx,bz,ux,uz,count,end,triangles:[],
        x0:bx+Math.min(ux*.45,ux*end)-rx,x1:bx+Math.max(ux*.45,ux*end)+rx,
        z0:bz+Math.min(uz*.45,uz*end)-rz,z1:bz+Math.max(uz*.45,uz*end)+rz});
    }
  }
  // 한 도로 조각을 여러 횡단보도가 공유한다. 원본을 한 번만 읽고 가까운 턱에만 면을 나눠 준다.
  const view=window.MemDiet?.batchView||(a=>a.array);
  for(const mesh of surfaces){
    const g=mesh.geometry,bs=g.boundingSphere;
    const near=bs?banks.filter(q=>!(Math.hypot(bs.center.x-q.bx,bs.center.z-q.bz)>bs.radius+5)):banks;
    if(!near.length)continue;
    const p=view(g.attributes.position),ix=view(g.index),walk=mesh.name!=="roads-asphalt";
    // A triangle up to 20 m wide can touch a bank's five metre search
    // box only within 15 m of its centre on each axis. Index the bank in
    // that 16 m cell and its neighbours. Wider faces still test every bank.
    const cells=new Map();
    for(const q of near){
      const i=Math.floor(q.bx/16),j=Math.floor(q.bz/16);
      for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++){
        const k=x*65536+z;
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(q);
      }
    }
    const slice=3*Math.max(1,Math.floor(1024/near.length));
    for(let t=0;t<ix.length;t+=3){
      if(t%slice===0)yield;
      const a=ix[t]*3,b=ix[t+1]*3,c=ix[t+2]*3,ax=p[a],az=p[a+2];
      const x0=Math.min(ax,p[b],p[c]),x1=Math.max(ax,p[b],p[c]);
      const z0=Math.min(az,p[b+2],p[c+2]),z1=Math.max(az,p[b+2],p[c+2]);
      const candidates=x1-x0<=20&&z1-z0<=20?
        cells.get(Math.floor((x0+x1)/32)*65536+Math.floor((z0+z1)/32)):near;
      if(!candidates)continue;
      // 아래 삼각형 안쪽 판정에서 허용하는 오차도 포함한다.
      const ex=.00002*(x1-x0)+1e-6,ez=.00002*(z1-z0)+1e-6;
      let face;
      for(const q of candidates){
        if(x0>q.bx+5||x1<q.bx-5||z0>q.bz+5||z1<q.bz-5)continue;
        if(x0>q.x1+ex||x1<q.x0-ex||z0>q.z1+ez||z1<q.z0-ez)continue;
        if(!face){
          const ux=p[b]-ax,uz=p[b+2]-az,vx=p[c]-ax,vz=p[c+2]-az,area=ux*vz-uz*vx;
          if(!(Math.abs(area)>1e-7))break;
          face={ax,az,ux,uz,vx,vz,area,y:p[a+1],uy:p[b+1]-p[a+1],vy:p[c+1]-p[a+1],walk};
        }
        q.triangles.push(face);
      }
    }
  }
  for(const {cw,bx,bz,ux,uz,count,end,triangles} of banks){
    yield;
    const [tx,tz]=cw.dir;
    const floor=(px,pz)=>{
      let walk=-Infinity,road=-Infinity;
      for(const f of triangles){
        const dx=px-f.ax,dz=pz-f.az,u=(dx*f.vz-dz*f.vx)/f.area,v=(f.ux*dz-f.uz*dx)/f.area;
        if(u<-.00001||v<-.00001||u+v>1.00001)continue;
        const y=f.y+f.uy*u+f.vy*v;
        if(f.walk)walk=Math.max(walk,y);else road=Math.max(road,y);
      }
      return walk>road&&walk>=R.groundHeight(px,pz)-.005?walk:null;
    };
    // At a change in road width the bank can fall one parking bay short of the paved kerb.
    for(let setback=.45;setback<=end+.001;setback+=.3){
      const cx=bx+ux*setback,cz=bz+uz*setback,tiles=[];
      for(let j=0;j<count;j++){
        const d=(j-(count-1)/2)*.3,x=cx+tx*d,z=cz+tz*d;
        const corners=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([i,k])=>{
          const px=x+.15*(i*tx+k*tz),pz=z+.15*(i*tz-k*tx),y=floor(px,pz);
          return y===null?null:[px,y+.009,pz];
        });
        tiles.push(corners.every(Boolean)?corners:null);
      }
      // A row ends at the edge of the paved landing, including on a curved return.
      const center=Math.floor(count/2);if(!tiles[center])continue;
      let lo=center,hi=center;
      while(lo&&tiles[lo-1])lo--;while(hi+1<count&&tiles[hi+1])hi++;
      if(hi-lo<1)continue;
      const c=chunk(cx,cz);
      if(!rows.has(c))rows.set(c,[]);
      for(let j=lo;j<=hi;j++){
        const f=face(tile,.3,.3),pos=f.attributes.position;
        for(const [k,at] of [0,2,1,2,3,1].entries())pos.setXYZ(k,...tiles[j][at]);
        rows.get(c).push(f);
      }
      nTac++;break;
    }
  }
  for(const [c,tiles] of rows){
    yield;
    if(!API.ready)c.faces.push(...tiles);
    else{
      if(!c.f)API.stats.meshes++;
      appendFaces(c,tiles);
    }
  }
  CNT["점자블록"]=nTac;
  if(API.ready){API.stats.chunks=CH.size;lod();}
}
const waitForPaving=R?.root&&window.CampusWalkways&&!CampusWalkways.surfacesReady;
if(R?.root&&!waitForPaving)yield* layWarningTiles();

// 3-3) 건물 벽 남색 동 번호(museum.jpg: 70동 벽 위 모서리) — InstancedMesh 1개, 번호 아틀라스 칸을 인스턴스 속성으로
const [NC,ng]=detailAtlas();const NCOL=12,NROW=32,NW=1024/NCOL,NH=1024/NROW;let nK=0;const NSLOT=new Map();ng.clearRect(0,0,1024,1024);
function numSlot(t){if(NSLOT.has(t))return NSLOT.get(t);if(nK>=NCOL*NROW)return -1;const k=nK++;const x=(k%NCOL)*NW,y=Math.floor(k/NCOL)*NH;ng.fillStyle="#1f2d4d";ng.textAlign="center";ng.textBaseline="middle";
  ng.font=`800 ${t.length>4?20:t.length>3?24:28}px ${FONT}`;SignLettering.line(ng,t,x+NW/2,y+NH/2+1,NW-4);NSLOT.set(t,k);return k;}
const WN=[];
// 전용 모델 건물인지: buildings.js 의 b.custom 표시가 아직 없을 때(느린 기기에서 BUILDINGS 기다림이 시간 초과로 먼저 돌 때)도 구역 모듈에 직접 묻는다
const ownedBy=b=>{try{return !!(b.custom||(window.ZoneArts&&ZoneArts.owns&&ZoneArts.owns(b))||(window.ZoneHumSoc&&!ZoneHumSoc.off&&ZoneHumSoc.owns&&ZoneHumSoc.owns(b))||(window.ZoneEng&&!ZoneEng.off&&ZoneEng.owns&&ZoneEng.owns(b))||(window.ZoneSouth&&!ZoneSouth.off&&ZoneSouth.owns&&ZoneSouth.owns(b))||(window.ZoneNatsci&&ZoneNatsci.owns&&ZoneNatsci.owns(b.dong))||(window.B500&&!B500.off&&B500.owns&&B500.owns(b)));}catch(_){return !!b.custom;}};
for(const b of G.B){yield;if(ownedBy(b))continue;// 전용 모델 건물(buildings.js 가 b.custom 표시)은 높이, 벽이 달라 번호가 뜨거나 묻힌다
  if(!b.inCampus||!b.dong||!/^\d{1,3}(-\d{1,2})?$/.test(b.dong)||b.door==null||!G.NODES[b.door]||!b.p||b.p.length<3||b.collapsed)continue;const top=b.top;if(!(top>-1e4))continue;
  const d=G.NODES[b.door];let best=null,bd=1e9;for(let i=0;i<b.p.length;i++){const a=b.p[i],c=b.p[(i+1)%b.p.length],dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<7)continue;
    const t=clamp(((d[0]-a[0])*dx+(d[1]-a[1])*dz)/(L*L),0,1),dd=Math.hypot(a[0]+dx*t-d[0],a[1]+dz*t-d[1]);if(dd<bd){bd=dd;best={a,c,L,ux:dx/L,uz:dz/L};}}
  if(!best||bd>14)continue;let nx=best.uz,nz=-best.ux;const mx=(best.a[0]+best.c[0])/2,mz=(best.a[1]+best.c[1])/2;if(pip(mx+nx*.6,mz+nz*.6,b.p)){nx=-nx;nz=-nz;}
  const s=best.L-2.4,x=best.a[0]+best.ux*s+nx*.07,z=best.a[1]+best.uz*s+nz*.07,gy=gH(x,z);const y=top-1.7;if(y-gy<4.5)continue;
  const k=numSlot(b.dong);if(k<0)break;WN.push({x,y,z,ry:Math.atan2(nx,nz),k,b});}
let wnIM=null;
if(WN.length){const NG=new T.PlaneGeometry(1.4*NW/NH,1.4);const NT=srgb(new T.CanvasTexture(NC));const NM=new T.MeshLambertMaterial({map:NT,alphaTest:.5,transparent:false});
  NM.onBeforeCompile=sh=>{sh.uniforms.uSlot={value:new T.Vector2(NW/1024,NH/1024)};sh.vertexShader="attribute vec2 aSlot;\nuniform vec2 uSlot;\n"+sh.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = vMapUv*uSlot + aSlot;\n#endif");};
  NM.customProgramCacheKey=()=>"rd-wallnum";const aS=new Float32Array(WN.length*2);wnIM=new T.InstancedMesh(NG,NM,WN.length);
  WN.forEach((w,i)=>{M4.compose(VV.set(w.x,w.y,w.z),QQ.setFromAxisAngle(UP,w.ry),SV.set(1,1,1));wnIM.setMatrixAt(i,M4);aS[i*2]=(w.k%NCOL)*NW/1024;aS[i*2+1]=1-(Math.floor(w.k/NCOL)+1)*NH/1024;});
  NG.setAttribute("aSlot",new T.InstancedBufferAttribute(aS,2));wnIM.computeBoundingSphere&&wnIM.computeBoundingSphere();wnIM.userData.rd=1;root.add(wnIM);window.Labels&&Labels.register("dong",wnIM);
  // buildings.js 가 나중에 b.custom 을 표시하면(위 묻기에 안 걸린 전용 건물) 그 번호는 크기 0으로 숨긴다
  const Z0=new T.Matrix4().makeScale(0,0,0);(function late(n){const BL=window.BUILDINGS;if(!(BL&&(BL.ready||BL.off))&&n<240)return setTimeout(()=>late(n+1),500);
    let hid=0;WN.forEach((w,i)=>{if(w.b.custom){wnIM.setMatrixAt(i,Z0);hid++;}});if(hid){wnIM.instanceMatrix.needsUpdate=true;CNT["벽 동 번호 늦게 숨김"]=hid;}})(0);}
CNT["벽 동 번호"]=WN.length;

// 3-4) 셔틀 노선 가로등을 짙은 회색 LED 등으로 (assets.js InstancedMesh 지오메트리만 교체: 불빛 위치 x 0.65, 높이 4.55 그대로)
yield;
let lampSwap=0;try{const nL=A.stats&&A.stats.lamps;const LG=merge([part(new T.CylinderGeometry(.06,.1,4.7,8),C.dg,0,2.35,0),cyl(C.dg2,0,.2,0,.17,.4,G_CYL12),box(C.dg,.32,4.68,0,.66,.06,.08,0,0,-.08),
    box(C.dg,.66,4.64,0,.6,.09,.26),box("#fff6d5",.66,4.585,0,.5,.02,.2),box(C.dg,0,2.6,.0,.03,.9,.24),cyl(C.dg2,0,4.72,0,.07,.05,G_CYL6)]);
  scene.traverse(o=>{if(lampSwap||!o.isInstancedMesh||o.count!==nL||o.material!==MAT)return;const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const bb=g.boundingBox;if(Math.abs(bb.max.y-4.8)<.25&&bb.max.x>.7&&bb.max.x<.95){o.geometry=LG;g.dispose();lampSwap=o.count;}});
  if(!lampSwap)LG.dispose();}catch(e){console.warn("REALDETAILS lamp",e);}
CNT["가로등 교체"]=lampSwap;

// 3-5) 정류장 쉼터 통일: 짙은 회색 틀, 투명 유리 뒷벽, 옆벽, 회색 지붕, 나무 의자, 파란 노선판 (main-gate.jpg 배경 쉼터의 회색 지붕)
// 3-6) 정류장 쉼터와 셔틀 정류장 기둥을 InstancedMesh 하나씩으로(그리기 호출 37+25 → 2). 원래 메시는 보이지 않게 두고(위치 API, 레이캐스트 그대로)
//      1초마다 원래 메시 행렬을 읽어 옮겨 적는다(placement-fix 같은 늦은 위치 보정도 따라감). ?stopinst=0 예전 방식
//      쉼터(ASSETS.shelters)는 이 모듈보다 늦게 생길 때가 있어(그래서 예전엔 쉼터 교체가 0개였다) 생길 때까지 1초마다 다시 본다.
let shelSwap=0,stopInst=0;const INST=QS.get("stopinst")!=="0",IMS=[];
function instGroup(src){const im=new T.InstancedMesh(src[0].geometry,src[0].material,src.length);im.castShadow=src[0].castShadow;im.receiveShadow=src[0].receiveShadow;im.name="stop-inst";
  im.userData.__pfDone=1;src[0].parent.add(im);for(const m of src)m.visible=false;stopInst+=src.length;IMS.push({im,src});syncInst();CNT["정류장 묶음"]=stopInst;}/*i18n-skip*/
function syncInst(){for(const {im,src} of IMS){let ch=false;const a=im.instanceMatrix.array;src.forEach((m,i)=>{m.updateMatrix();const e=m.matrix.elements,o=i*16;
    for(let k=0;k<16;k++)if(a[o+k]!==e[k]){a.set(e,o);ch=true;break;}});if(ch){im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();}}}
function shelSetup(){const sh=(A.shelters||[]).filter(m=>m&&m.isMesh&&m.parent);if(!sh.length)return false;
  const M0=sh[0].material;if(!(M0===MAT||M0&&M0.vertexColors)||!sh.every(m=>m.material===M0))return true;
  try{const F=C.dg,p=[];
    for(const x of [-1.95,1.95])p.push(box(F,x,1.25,-.62,.1,2.5,.1),box(F,x,1.25,.55,.1,2.5,.1));
    p.push(box("#c9cdd0",0,2.56,-.02,4.3,.1,1.75,0,.04),box(F,0,2.5,.85,4.3,.14,.08),box(F,0,2.5,-.88,4.3,.14,.08),box(C.glass,0,1.35,-.63,3.8,1.9,.02),box(C.glass,-1.95,1.35,-.05,.02,1.9,1.05),
      box(F,0,2.3,-.63,3.9,.06,.06),box(F,0,.4,-.63,3.9,.06,.06),box(C.wood,0,.48,-.32,3.2,.06,.38),box(F,-1.3,.24,-.32,.06,.48,.3),box(F,1.3,.24,-.32,.06,.48,.3),
      box(C.blue,2.15,1.75,.35,.06,.9,.62),box(C.white,2.15,2.05,.35,.07,.16,.62),box(F,2.15,.7,.35,.06,1.4,.08),box(C.conc,0,-.17,-.05,4.4,.46,1.9));// 바닥판은 아래로 두껍게(비탈 인도에서 낮은 쪽이 떠 보이지 않게)
    const SG=merge(p);for(const m of sh){const old=m.geometry;m.geometry=SG;if(old!==SG)old.dispose();shelSwap++;}CNT["쉼터 교체"]=shelSwap;}catch(e){console.warn("REALDETAILS shelter",e);}/*i18n-skip*/
  if(INST&&sh.length>1&&sh.every(m=>m.geometry===sh[0].geometry))try{instGroup(sh);}catch(e){console.warn("REALDETAILS stopinst",e);}
  return true;}
if(INST)try{const po=(G.STOPS||[]).map(s=>s.pole).filter(m=>m&&m.isMesh&&m.parent);
  if(po.length>1&&po.every(m=>m.material===po[0].material)){const pg=po[0].geometry;for(const m of po)if(m.geometry!==pg){m.geometry.dispose();m.geometry=pg;}instGroup(po);}}catch(e){console.warn("REALDETAILS stopinst",e);}
if(!shelSwap&&!shelSetup()){let tries=0;const iv=setInterval(()=>{try{if(shelSetup()||++tries>90)clearInterval(iv);}catch(e){clearInterval(iv);}},1000);}
if(INST)setInterval(()=>{try{syncInst();}catch(e){}},1000);API.stopInst=IMS;
CNT["쉼터 교체"]=shelSwap;CNT["정류장 묶음"]=stopInst;/*i18n-skip*/

/* ───── 덩어리 메시 ───── */
// All sign faces have been drawn before the atlas is uploaded.
yield;
const STEX=srgb(new T.CanvasTexture(SC));const SMAT=new T.MeshLambertMaterial({map:STEX});
function appendFaces(c,faces){
  const parts=faces.map(f=>{f.computeVertexNormals();return f;});
  if(c.f){parts.unshift(c.f.geometry);c.f.geometry=merge(parts,true);}
  else{c.f=new T.Mesh(merge(parts,true),SMAT);c.f.matrixAutoUpdate=false;root.add(c.f);}
}
STEX.needsUpdate=true;const CANS=[];
for(const c of YARD.cells.values()){yield;for(const [k,l] of [["m",c.parts],["q",c.faces]])if(l.length){if(k==="q")for(const f of l)f.computeVertexNormals();const m=c[k]=new T.Mesh(yield* mergeSlices(l,k==="q"),k==="q"?SMAT:MAT);m.name="real-yard";m.receiveShadow=k==="m";m.matrixAutoUpdate=false;root.add(m);}c.parts=c.faces=null;}
YARD.hide=()=>{if(YARD.hidden)return;YARD.hidden=true;for(const c of YARD.cells.values())for(const k of ["m","q"]){const m=c[k];if(m){m.visible=false;m.removeFromParent();m.geometry.dispose();c[k]=null;}}
  for(let i=CANS.length-1;i>=0;i--)if(CANS[i].sp==="flower"){const m=CANS[i].mesh;m.visible=false;m.removeFromParent();m.geometry.dispose();CANS.splice(i,1);}// 화분 꽃도 부품으로
  for(const [k,x,y,z,ry] of YARD.signs){if(k<0)continue;const f=face(k,1.25,.625);M4.compose(VV.set(x+Math.sin(ry)*.0225,y+1.42,z+Math.cos(ry)*.0225),QQ.setFromAxisAngle(UP,ry),SV.set(1,1,1));f.applyMatrix4(M4);appendFaces(chunk(x,z),[f]);}};
for(const c of CH.values()){yield;if(c.parts.length){const m=new T.Mesh(yield* mergeSlices(c.parts),MAT);m.receiveShadow=true;m.castShadow=false;m.matrixAutoUpdate=false;root.add(m);c.m=m;}
  if(c.faces.length)appendFaces(c,c.faces);
  if(c.fence.length){let n=0;for(const g of c.fence)n+=g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0;
    for(const g of c.fence){pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);uv.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count;g.dispose();}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));g.setAttribute("uv",new T.BufferAttribute(uv,2));g.computeBoundingSphere();
    const m=new T.Mesh(g,FMAT);m.matrixAutoUpdate=false;root.add(m);c.fm=m;}
  if(c.trees.length){
    c.cm=new T.Group();root.add(c.cm);
    const flowers=c.trees.filter(t=>t.sp==="flower");
    if(flowers.length){
      let start=0;
      const ranges=flowers.map(t=>{const n=t.g.attributes.position.count;const range={start,n,j:t.j};start+=n;return range;});
      const mesh=new T.Mesh(merge(flowers.map(t=>t.g)),MAT);
      mesh.receiveShadow=true;c.cm.add(mesh);CANS.push({sp:"flower",mesh,ranges});
    }
    for(const sp of ["zel","cherry","pine"]){
      const trees=c.trees.filter(t=>t.sp===sp);if(!trees.length)continue;
      const {kind,size:[width,height]}=TREE[sp];
      const mesh=new T.InstancedMesh(WoodlandTrees.geometry(kind,height,width),WoodlandTrees.material(kind),trees.length);mesh.userData.woodKind=kind;
      trees.forEach((tree,i)=>{
        M4.compose(VV.set(tree.x,tree.y,tree.z),QQ.setFromAxisAngle(UP,tree.yaw),SV.setScalar(tree.scale));
        mesh.setMatrixAt(i,M4);
      });
      mesh.receiveShadow=true;c.cm.add(mesh);CANS.push({sp,mesh,trees});
    }
  }
  for(const [k,l,n] of [["lm",c.lines,"real-lines"],["sm",c.rails,"real-stair-rails"]])if(l.length){const m=c[k]=new T.Mesh(yield* mergeSlices(l),MAT);m.name=n;m.receiveShadow=true;m.matrixAutoUpdate=false;root.add(m);}
  c.parts=c.lines=c.rails=c.faces=c.fence=c.trees=null;}
const away=k=>{for(const c of CH.values())for(const n of k){const m=c[n];if(m){m.visible=false;m.removeFromParent();m.geometry.dispose();c[n]=null;}}};
LINES.hide=()=>{LINES.gone=true;away(["lm","fm"]);};LINES.hideStairs=()=>{LINES.stairsGone=true;away(["sm"]);};

/* ───── 계절: 꽃 색과 잎 색을 바꾼다(겨울 맨가지는 nature-kit.js) ───── */
const monthSeason=()=>{try{const m=new Date(2026,2,2+G.dayIdx()).getMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}catch(e){return "summer";}};
let SEA=null;
function applySeason(s){SEA=s;
  for(const {sp,mesh,trees,ranges} of CANS){
    const pal=TREE[sp].pal[s];mesh.visible=!!pal;if(!pal)continue;
    const pick=j=>pal[Math.floor(j*pal.length)%pal.length];
    if(trees){
      trees.forEach((t,i)=>mesh.setColorAt(i,WoodlandTrees.tint(CC.set(pick(t.j)))));
      mesh.instanceColor.needsUpdate=true;
    }else{
      const colors=mesh.geometry.attributes.color;
      for(const {start,n,j} of ranges){CC.set(pick(j));
        for(let i=start;i<start+n;i++){const fade=.82+.18*((i*7919)%13)/13;colors.setXYZ(i,CC.r*fade,CC.g*fade,CC.b*fade);}}
      colors.needsUpdate=true;
    }
  }
  API.stats.season=s;}
const checkSeason=()=>{const s=document.body.dataset.season||monthSeason();if(s!==SEA)applySeason(s);};
checkSeason();setInterval(()=>{try{checkSeason();}catch(e){}},3000);

/* ───── 거리별 숨김 ───── */
const VIS=LOW?190:280,VISF=LOW?110:170,VISC=LOW?230:330;
function lod(){const c=G.camera.position,Pp=G.P||{x:c.x,z:c.z};const dd=(x,z)=>Math.min(Math.hypot(c.x-x,c.z-z),Math.hypot(Pp.x-x,Pp.z-z))-CHS*.7;
  for(const ch of CH.values()){const d=dd(ch.cx,ch.cz);if(ch.m)ch.m.visible=d<VIS;if(ch.lm)ch.lm.visible=d<VIS;if(ch.sm)ch.sm.visible=d<VIS;if(ch.f)ch.f.visible=d<VISF;if(ch.fm)ch.fm.visible=d<VISF+40;if(ch.cm)ch.cm.visible=d<VISC;}
  if(wnIM)wnIM.visible=c.y-gH(c.x,c.z)<220;}
lod();scene.add(root);setInterval(()=>{try{lod();}catch(e){}},450);
const yardLod=()=>{const c=G.camera.position;for(const q of YARD.cells.values()){const on=Math.hypot(c.x-q.cx,c.z-q.cz)<VIS+CHS*.7;for(const m of [q.m,q.q])if(m)m.visible=on;}};
yardLod();const yardTimer=setInterval(()=>{if(YARD.hidden)clearInterval(yardTimer);else yardLod();},450);

API.list=()=>ITEMS.slice();API.spots=MYSPOTS;API.season=s=>applySeason(s||document.body.dataset.season||monthSeason());API.chunks=CH;
const meshes=[...CH.values()].reduce((a,c)=>a+(c.m?1:0)+(c.f?1:0)+(c.fm?1:0)+(c.cm?.children.length||0),0)+(wnIM?1:0);
API.stats={counts:CNT,skipped:SKIP,items:ITEMS.length,trees:TREES.length,chunks:CH.size,meshes,fenceSeg:fenceM,wallSeg:wallM,signSlots:sK,numSlots:nK,low:LOW,ms:Math.round(performance.now()-tb),season:SEA};
API.ready=true;
if(waitForPaving){
  // The paving event may have fired while static chunks were being assembled.
  const lay=()=>schedule("REALDETAILS crossings",layWarningTiles());
  if(CampusWalkways.surfacesReady)lay();else addEventListener("gwanak:pavedwalkways",lay,{once:true});
}
try{dispatchEvent(new CustomEvent("realdetails:ready",{detail:API.stats}));}catch(e){}
console.log("[REALDETAILS] ready",JSON.stringify({items:ITEMS.length,meshes,ms:API.stats.ms,low:LOW}));
}
})();
