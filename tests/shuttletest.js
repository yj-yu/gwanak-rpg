// 셔틀 점검: 노선(302동 포함 순환), 시간표 정시성, 정류장 대기 시간, 배속별 정류장 건너뜀, 플레이어 대기 시 잠깐 정차, Shuttle.plan/board/alightAt, HUD
// 실행: NODE_PATH=... flock /tmp/pw.lock node tests/run.js tests/shuttletest.js /tmp/sh
const {chromium}=require('playwright');const URL=(process.argv[2]||'http://localhost:8765/index.html')+'?mode=single&server=off&role=student&tut=0&gfx=low',OUT=process.argv[3]||'.';
const results=[];const ok=(name,cond,info='')=>{results.push([cond?'PASS':'FAIL',name,info]);};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.goto(URL,{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.Shuttle?.ready&&window.__rpg?.started&&window.__rpg.role==='student',null,{timeout:120000});
await p.evaluate(()=>{const g=__g;g.closeCard();g.setSpeed(0);g.P.x=-900;g.P.z=-950;g.t=Math.floor(g.t/1440)*1440+9*60;g.simStep(0.01,true);});
// 실제 셔틀 모델을 기다려야 다운로드 실패 시의 대체 모델이 예산 검사를 통과하지 않는다.
await p.waitForFunction(() => window.ASSETS?.ready, null, {timeout:120000});
const fleet = await p.evaluate(() => {
  const geometries = new Set();
  const triangles = __g.buses.map(bus => {
    let count = 0;
    bus.mesh.userData.model.traverseVisible(part => {
      if (!part.isMesh) return;
      const g = part.geometry;
      geometries.add(g);
      count += (g.index?.count ?? g.attributes.position.count) / 3;
    });
    return count;
  });
  return {loaded: ASSETS.stats.glb.includes("bus"), shared: geometries.size, triangles};
});
ok('운행 셔틀은 지오메트리 하나를 공유하고 한 대당 1,000삼각형 미만',
   fleet.loaded && fleet.shared === 1 && fleet.triangles.length > 0 && fleet.triangles.every(n => n > 0 && n < 1000),
   fleet.triangles.join(', '));
// 1) 노선
const R=await p.evaluate(()=>{const L=Shuttle.lines(),S=__g.SH;return {L,closed:S.LINES.map(l=>Math.hypot(l.pts[0][0]-l.pts[l.pts.length-1][0],l.pts[0][1]-l.pts[l.pts.length-1][1])),
  v:S.LINES.map(l=>Math.round(l.v)),stops:Shuttle.stops().length,buses:__g.buses.length,g302:Math.round(S.LINES[0].arr[S.LINES[0].stops.findIndex(s=>s.id==='d302')]*10)/10,
  maxJump:S.LINES.map(l=>{let m=0;for(let i=1;i<l.pts.length;i++)m=Math.max(m,Math.hypot(l.pts[i][0]-l.pts[i-1][0],l.pts[i][1]-l.pts[i-1][1]));return Math.round(m);})};});
const loop=R.L.find(l=>l.id==='loop'),rev=R.L.find(l=>l.id==='rev');
ok('교내순환 노선에 302동 포함',loop&&loop.stops.includes('d302'),loop&&loop.stops.join('>'));
ok('역방향(호암경유) 노선',rev&&rev.stops[0]==='d302'&&rev.stops.includes('hoam'),rev&&rev.stops.join('>'));
ok('노선이 닫힌 순환(끝=시작)',R.closed.every(d=>d<1),R.closed.join(','));
ok('노선 길이, 평균 속도',R.L.every(l=>l.len>3000),'경로 점 간격 최대 '+R.maxJump.join(',')+'m, 길이 '+R.L.map(l=>l.len+'m').join(',')+', 평균속도 '+R.v.join(',')+'m/분');
ok('정문→302동 약 9~11분(실제 막차 10분)',R.g302>=8&&R.g302<=11.5,R.g302+'분');
ok('버스 수 = 4+3',R.buses===7,R.buses+'대, 정류장 '+R.stops+'곳');
// 2) 순환, 302동 도착, 정시성(아무도 없을 때): 0.02분 간격으로 60분
const T=await p.evaluate(()=>{const g=__g,S=g.SH;const seq=g.buses.map(()=>[]),last=g.buses.map(()=>null),deps=[];const t0=g.t;let jump=0;const px=g.buses.map(b=>[b.x,b.z]);
  for(let k=0;k<3000;k++){g.simStep(0.02,true);g.buses.forEach((b,i)=>{jump=Math.max(jump,Math.hypot(b.x-px[i][0],b.z-px[i][1]));px[i]=[b.x,b.z];});g.buses.forEach((b,i)=>{const id=b.stop&&b.wait>0?b.atIdx:null;if(id!==null&&id!==last[i])seq[i].push(id);if(id===null&&last[i]===0&&b.line.id==='loop')deps.push(g.t);last[i]=id;});}
  const bad=[];g.buses.forEach((b,i)=>{const N=b.line.stops.length,s=seq[i];for(let k=1;k<s.length;k++){if(s[k]!==(s[k-1]+1)%N)bad.push(i+':'+s[k-1]+'->'+s[k]);}});
  const ids302=g.buses.map(b=>b.line.stops.findIndex(s=>s.id==='d302'));
  const off=deps.map(t=>{const m=((t%5)+5)%5;return Math.min(m,5-m);});
  return {jump:+jump.toFixed(1),n302:seq.reduce((a,s,i)=>a+s.filter(x=>x===ids302[i]).length,0),laps:seq.map(s=>s.length),bad,dev:Math.max(...off),deps:deps.length,delay:g.buses.map(b=>b.delay)};});
ok('버스가 튀지 않고 연속 이동(0.02분에 15m 이하)',T.jump<15,'최대 '+T.jump+'m');
ok('302동 정류장에 버스가 옴',T.n302>=8,T.n302+'회/60분');
ok('정류장 순서대로 순환(건너뜀 없음, 0.02분 단위)',T.bad.length===0,T.bad.slice(0,5).join(' ')+', 버스별 정차 '+T.laps.join(','));
ok('교내순환 정문 출발이 5분 정각(시간표대로)',T.deps>=10&&T.dev<0.06,'출발 '+T.deps+'회, 최대 오차 '+T.dev.toFixed(3)+'분');
// 3) 정류장 평균 대기 시간(게임 분)
const W=await p.evaluate(()=>{const g=__g,out={};const ids=Shuttle.stops().map(s=>s.id);for(const id of ids)out[id]=[];
  for(let k=0;k<120;k++){g.simStep(0.5,true);for(const id of ids)out[id].push(Shuttle.nextBus(id).min);}
  const r={};for(const id of ids){const a=out[id];r[id]=[+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2),Math.max(...a)];}return r;});
const loopIds=loop.stops;const avgs=Object.entries(W);
ok('교내순환 정류장 평균 대기 ≤3분, 최대 ≤5.5분',loopIds.every(id=>W[id][0]<=3&&W[id][1]<=5.5),loopIds.map(id=>id+' '+W[id][0]+'/'+W[id][1]).join(', '));
ok('모든 정류장 평균 대기 ≤6분',avgs.every(([id,v])=>v[0]<=6),avgs.filter(([id])=>!loopIds.includes(id)).map(([id,v])=>id+' '+v[0]+'/'+v[1]).join(', '));
// 4) 배속 1×, 10×, 60× (초당 60프레임, 그리고 60×는 프레임이 느린 경우도): 버스별 정차 순서, 탑승 하차
for(const [spd,rdt,mins] of [[1,1/60,8],[10,1/60,25],[60,1/60,60],[60,0.1,60]]){
  const r=await p.evaluate(([spd,rdt,mins])=>{const g=__g;const dt=rdt*spd/10;const seq=g.buses.map(()=>[]),last=g.buses.map(()=>null);const n=Math.round(mins/dt);
    for(let k=0;k<n;k++){g.simStep(dt,true);g.buses.forEach((b,i)=>{const id=b.stop&&b.wait>0?b.atIdx:null;if(id!==null&&id!==last[i])seq[i].push(id);last[i]=id;});}
    let bad=0,tot=0;g.buses.forEach((b,i)=>{const N=b.line.stops.length,s=seq[i];for(let k=1;k<s.length;k++){tot++;if(s[k]!==(s[k-1]+1)%N)bad++;}});
    return {bad,tot};},[spd,rdt,mins]);
  if(rdt<0.05)ok(`배속 ${spd}×: 화면상 정차 건너뜀 없음`,r.bad===0,`정차 ${r.tot}회 중 건너뜀 ${r.bad}`);
  // 타고 가다 정확한 정류장에서 내리는지(이벤트 기반)
  const a=await p.evaluate(([spd,rdt])=>{const g=__g,S=g.SH,P=g.P;const b=g.buses[0];const dest=S.stopById('d302');
    P.x=b.x;P.z=b.z;S.boardBus(b,dest,false);const dt=rdt*spd/10;let k=0;while(P.riding&&k<200000){g.simStep(dt,true);k++;}
    const d=Math.hypot(P.x-dest.c[0],P.z-dest.c[1]);const res={d:Math.round(d),riding:!!P.riding,mins:+(k*dt).toFixed(1)};P.riding=null;P.x=-900;P.z=-950;return res;},[spd,rdt]);
  ok(`배속 ${spd}×${rdt>0.05?'(10fps)':''}: 302동에서 정확히 하차`,!a.riding&&a.d<12,`하차 지점 거리 ${a.d}m, 탑승 ${a.mins}분`);}
// 5) 정류장에 사람이 있으면 잠깐 더 기다렸다가, 늦은 만큼 따라잡기
const H=await p.evaluate(()=>{const g=__g,S=g.SH,P=g.P;const st=S.stopById('agr');P.x=st.c[0];P.z=st.c[1];let w=0;while(!g.boardableBus()&&w<20){g.simStep(0.05,true);w+=0.05;}
  const b=g.boardableBus();if(!b)return null;let held=0;while(g.boardableBus()===b&&held<10){g.simStep(0.05,true);held+=0.05;}const d0=b.delay;P.x=-900;P.z=-950;let rec=0;while(b.delay>0&&rec<30){g.simStep(0.1,true);rec+=0.1;}
  return {held:+held.toFixed(2),d0:+d0.toFixed(2),rec:+rec.toFixed(1)};});
ok('정류장에 사람이 있으면 0.3분보다 오래 정차(최대 1~6분)',H&&H.held>0.6&&H.held<=6.5,JSON.stringify(H));
ok('늦은 버스는 시간표를 따라잡음',H&&H.rec<10,H&&('지연 '+H.d0+'분 → '+H.rec+'분 만에 정시'));
// 6) 실제 시간표/증편 표시
const X=await p.evaluate(()=>{const g=__g,S=g.SH,L=S.LINES;const day=Math.floor(g.t/1440)*1440;const wd=d=>d+((7-(Math.floor(d/1440)%7))%7)*1440;// 이번 주 월요일 이후
  const mon=(()=>{let d=day;while(Math.floor(d/1440)%7!==0)d+=1440;return d;})();
  return {d10:S.isRealTrip(L[0],mon+600),d1910:S.isRealTrip(L[0],mon+1150),d1915:S.isRealTrip(L[0],mon+1155),d22:S.isRealTrip(L[0],mon+1320),sat:S.isRealTrip(L[0],mon+5*1440+600),
    r950:S.isRealTrip(L[1],mon+590),r1000:S.isRealTrip(L[1],mon+600),r1710:S.isRealTrip(L[1],mon+1030)};});
ok('시간표 회차/증편 구분',X.d10&&X.d1910&&!X.d1915&&!X.d22&&!X.sat&&X.r950&&!X.r1000&&X.r1710,JSON.stringify(X));
// 7) Shuttle.plan
const PL=await p.evaluate(()=>{const g=__g,S=g.SH;const a=S.stopById('gate').c,z=S.stopById('d302').c;const far=Shuttle.plan(a[0]+20,a[1]+10,z[0]+30,z[1]+20);
  const l=S.stopById('law').c;const near=Shuttle.plan(a[0],a[1],(a[0]+l[0])/2,(a[1]+l[1])/2);
  const h=S.stopById('hoam').c;const hoam=Shuttle.plan(z[0],z[1],h[0],h[1]);return {far,near,hoam};});
ok('plan: 정문→302동은 셔틀',PL.far&&PL.far.best==='bus'&&PL.far.busMin<PL.far.walkMin,PL.far&&`걷기 ${PL.far.walkMin}분 / 셔틀 ${PL.far.busMin}분 (${PL.far.lineName}, ${PL.far.board&&PL.far.board.name}→${PL.far.alight&&PL.far.alight.name}, 대기 ${PL.far.waitMin}) legs ${JSON.stringify(PL.far.legs.map(l=>l.type+':'+l.min))}`);
ok('plan: 가까운 곳은 걷기',PL.near&&PL.near.best==='walk',PL.near&&`걷기 ${PL.near.walkMin}분 / 셔틀 ${PL.near.busMin}`);
ok('plan: 302동→호암 결과',PL.hoam&&PL.hoam.walkMin>0,PL.hoam&&`${PL.hoam.best} 걷기 ${PL.hoam.walkMin} 셔틀 ${PL.hoam.busMin} ${PL.hoam.lineName||''} ${PL.hoam.board?PL.hoam.board.name+'→'+PL.hoam.alight.name:''}`);
// 8) 자동 탑승/하차: plan 정류장으로 가서 board() → alightAt() → 도착
const AB=await p.evaluate(()=>{const g=__g,S=g.SH,P=g.P;const a=S.stopById('gate').c,z=S.stopById('d302').c;const pl=Shuttle.plan(a[0],a[1],z[0]+30,z[1]+20);
  P.x=pl.board.x;P.z=pl.board.z;const t0=g.t;let k=0,ok1=false;while(!P.riding&&k<4000){g.simStep(0.05,true);k++;if(g.boardableBus())ok1=Shuttle.board()||ok1;}
  const line=P.riding&&P.riding.line.id,al=Shuttle.alightAt(pl.alight.stop),st=Shuttle.status();
  g.closeCard();g.setSpeed(1);
  return {boarded:ok1,line,plannedLine:pl.line,al,st,t0,planned:pl.busMin-pl.legs[0].min-pl.legs[pl.legs.length-1].min};});
// HUD는 게임 프레임에서 갱신되므로 고정 시간 대신 실제 탑승 안내가 나타날 때까지 기다린다.
const hint=p.locator('#hint');
const ridingHint=hint.filter({hasText:/다음|곧 출발/}).filter({hasText:/302동/});
async function visibleHint(locator){
  try{await locator.waitFor({state:'visible',timeout:60000});return await locator.innerText();}
  catch(e){
    if(e.name!=='TimeoutError')throw e;
    console.error('셔틀 HUD 대기 시간 초과',await p.evaluate(()=>({
      hintShown:document.getElementById('hint').checkVisibility(),
      hint:document.getElementById('hint').textContent,
      card:document.getElementById('card').hidden?null:document.getElementById('cwho').textContent,
      riding:Shuttle.status()
    })));
    return '';
  }
}
AB.hint=await visibleHint(ridingHint);
Object.assign(AB,await p.evaluate(({st,t0})=>{const g=__g,P=g.P;g.setSpeed(0);
  let j=0;while(P.riding&&j<20000){g.simStep(0.05,true);j++;}const s=g.SH.stopById(st.dest);
  return {arrive:Math.round(Math.hypot(P.x-s.c[0],P.z-s.c[1])),took:+(g.t-t0).toFixed(1)};},AB));
ok('Shuttle.board(): 계획한 노선 탑승',AB.boarded&&AB.line===AB.plannedLine,`${AB.line} / 계획 ${AB.plannedLine}`);
ok('Shuttle.alightAt(), status()',AB.al&&AB.al.ok&&AB.st&&AB.st.dest===('d302'),JSON.stringify(AB.st));
ok('탑승 중 HUD: 다음 정류장, 도착 예정',/다음|곧 출발/.test(AB.hint)&&/302동/.test(AB.hint),AB.hint);
ok('목적지 도착 후 하차, 걸린 시간 ≈ 계획',AB.arrive<12&&Math.abs(AB.took-AB.planned)<2.5,`${AB.arrive}m, 대기+탑승 ${AB.took}분 (계획 ${AB.planned.toFixed(1)}분)`);
// 9) 정류장 HUD
await p.evaluate(()=>{const g=__g,s=g.SH.stopById('pp2');g.P.x=s.c[0]+3;g.P.z=s.c[1]+3;g.closeCard();g.setSpeed(1);});
const stopHint=hint.filter({hasText:/제2파워플랜트/}).filter({hasText:/교내순환/});
const SH=await visibleHint(stopHint);
await p.evaluate(()=>__g.setSpeed(0));
ok('정류장 HUD: 노선별 다음 셔틀',/교내순환/.test(SH)&&/정류장|셔틀 타기/.test(SH),SH);
await p.screenshot({path:OUT+'/shuttle.png'});
// The same trip takes the same real time for both the passenger and the driver.
const motion=await p.evaluate(()=>{
  const g=__g,b=g.buses[0],gate=g.SH.stopById('gate'),dest=g.SH.stopById('d302');
  function reset(speed,time){
    g.setSpeed(speed);g.P.riding=null;g.P.busDest=null;g.P.x=-925;g.P.z=-950;g.t=time-.001;
    Object.assign(b,{sPrev:null,tripClock:null,delay:0,holding:false,holdKey:null,holdUsed:0,holdReq:0,wait:0,_w:0});
    g.simStep(.001,true);
  }
  function trip(speed,driver=false){
    reset(speed,781.1);
    const role=__rpg.role;
    if(driver)__rpg.role='driver';else g.SH.boardBus(b,dest,false);
    const eta=g.SH.busInfo(b).destMin,start=g.t;
    let distance=0,x=b.x,z=b.z;
    for(let k=0;k<240;k++){
      g.simStep(speed/600,false,1/600);
      distance+=Math.hypot(b.x-x,b.z-z);x=b.x;z=b.z;
    }
    const elapsed=g.t-start,remaining=g.SH.busInfo(b).destMin;
    g.simStep(7,true,0); // server synchronizes time without advancing the passenger
    const syncDistance=Math.hypot(b.x-x,b.z-z);
    g.t+=37;
    if(driver)__rpg.role=role;else g.SH.alight(b,'',null);
    g.simStep(0,false,0); // return to the ambient timetable at exactly the same position
    return {speed,distance,elapsed,etaChange:driver?null:eta-remaining,syncDistance,releaseDistance:Math.hypot(b.x-x,b.z-z)};
  }
  const rides=[.25,1,8,60].map(s=>trip(s));rides.push(trip(60,true));
  reset(60,779);g.P.x=gate.c[0]+5;g.P.z=gate.c[1];
  let boarding=0;
  for(let k=0;k<520;k++){
    g.simStep(.1,false,1/600);
    if(b.stop===gate&&b.wait>0)boarding+=1/60;else if(boarding>0)break;
  }
  g.setSpeed(0);return {rides,boarding};
});
ok('셔틀 승객과 기사의 4초 이동 거리와 게임 시각별 도착 예정',
  motion.rides.every(r=>r.distance>30&&Math.abs(r.distance-motion.rides[0].distance)<.001&&
    Math.abs(r.elapsed/r.speed-.4)<.001&&(r.etaChange==null||Math.abs(r.etaChange/r.speed-.4)<.001)),
  motion.rides.map(r=>r.distance.toFixed(3)+'m').join(', '));
ok('서버 시계 보정 및 하차 직후 같은 셔틀 위치',motion.rides.every(r=>r.syncDistance<.001&&r.releaseDistance<.001));
ok('60배 시계에서 기다리는 사람에게 실제 승차 시간 제공',motion.boarding>=3,motion.boarding.toFixed(2)+'초');
ok('페이지 오류 없음',errs.length===0,errs.slice(0,4).join(' | '));
for(const r of results)console.log(r[0],r[1],r[2]?', '+r[2]:'');
const failed=results.some(r=>r[0]==='FAIL');
console.log(failed?'SOME FAILED':'ALL PASS');if(failed)process.exitCode=1;await b.close();})();
