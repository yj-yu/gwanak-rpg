// 퀘스트 길찾기(quest-nav.js) 테스트: 목표 목록, 경로, 자동 이동이 목표에 다가가는지, 입력하면 취소, 셔틀 제안, 화면 스크린샷
// 실행: NODE_PATH=... flock /tmp/pw.lock node tests/run.js tests/navtest.js /tmp/nav
const {chromium}=require('playwright');const fs=require('fs');
const URL=(process.argv[2]||'http://game.local/index.html')+'?role=skip&server=off&gfx=low',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);console.log(c?'PASS':'FAIL',n,i);};
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1280,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.QuestNav&&document.getElementById('qn-tracker')&&document.getElementById('loading').hidden,null,{timeout:240000});await p.waitForTimeout(2500);
const closeAll=()=>p.evaluate(()=>{try{GameMenu.hideTitle&&GameMenu.hideTitle();}catch(e){}try{GameMenu.close();}catch(e){}document.getElementById('card').hidden=true;document.querySelectorAll('#tour-stamp,#tour-note').forEach(e=>e.hidden=true);});
await closeAll();
const L=await p.evaluate(()=>QuestNav.list().map(i=>({id:i.id,kind:i.kind,title:i.title,d:Math.round(i.d)})));
ok('목표 목록이 생김',L.length>0,JSON.stringify(L.slice(0,5)));
ok('수업 목표 포함',L.some(i=>i.kind==='class'),L.map(i=>i.kind).join(','));
// 등록 API
await p.evaluate(()=>{QuestNav.register(()=>[{id:'test:lib',title:'테스트: 중앙도서관 책 반납',kind:'side',place:'중앙도서관',inside:true,reward:50}],'test');});
const reg=await p.evaluate(()=>{const it=QuestNav.list().find(i=>i.id==='test:lib');return it?{b:!!it.b,label:it.b&&it.b.label}:null;});
ok('register(place 이름) → 건물로 해석',!!(reg&&reg.b),JSON.stringify(reg));
// 추적 + 경로
await p.evaluate(()=>{const g=__g;g.P.x=g.GATE[0]+14;g.P.z=g.GATE[1]-10;QuestNav.track('test:lib');});
await p.waitForFunction(()=>QuestNav.path()?.id==='test:lib'&&__g.scene.getObjectByName('quest-navigation-trail')?.count>5,null,{timeout:20000});
const pa=await p.evaluate(()=>({cur:QuestNav.current()&&QuestNav.current().id,path:QuestNav.path(),rows:document.querySelectorAll('#qn-tracker .qr').length,trail:__g.scene.getObjectByName('quest-navigation-trail').count}));
ok('추적 + astar 경로',pa.cur==='test:lib'&&pa.path&&pa.path.n>3&&pa.path.total>100,JSON.stringify(pa));
ok('추적기 줄 표시',pa.rows>=1,'rows '+pa.rows);
const cross=await p.evaluate(()=>{const g=__g,pp=QuestNav.path(),tb=QuestNav.current().b;let n=0,tot=0;for(let i=1;i<pp.pts.length;i++){const a=pp.pts[i-1],c=pp.pts[i],L=Math.hypot(c[0]-a[0],c[1]-a[1]);for(let d=0;d<L;d+=1.5){const x=a[0]+(c[0]-a[0])*d/L,z=a[1]+(c[1]-a[1])*d/L;tot++;const hb=g.buildingAt(x,z);if(hb&&hb!==tb)n++;}}return {n,tot};});
ok('경로가 건물을 거의 안 가로지름',cross.n<=cross.tot*0.03,JSON.stringify(cross));
ok('바닥 화살표 그려짐',pa.trail>5,'chevrons '+pa.trail);
const shot1=OUT+'/nav_track.png';await p.screenshot({path:shot1});
// 자동 이동
// Exercise the final approach at player speed. Turning up the clock advances
// classes and service schedules, while getting to the library still takes real time.
const left0=await p.evaluate(()=>{
  const g=__g,pts=QuestNav.path().pts,goal=pts[pts.length-1];
  const prev=pts.slice(0,-1).reverse().find(q=>Math.hypot(q[0]-goal[0],q[1]-goal[1])>=28);
  const length=Math.hypot(prev[0]-goal[0],prev[1]-goal[1]);
  g.P.x=goal[0]+(prev[0]-goal[0])*28/length;g.P.z=goal[1]+(prev[1]-goal[1])*28/length;
  g.setSpeed(1);QuestNav.autoTo('test:lib',{bus:false});return QuestNav.path().total;
});await p.waitForTimeout(4000);
const shot2=OUT+'/nav_auto.png';await p.screenshot({path:shot2});
await p.keyboard.press('m');await p.waitForTimeout(1500);const shotM=OUT+'/nav_map.png';await p.screenshot({path:shotM});await p.evaluate(()=>{__ui.closeMap();document.activeElement&&document.activeElement.blur&&document.activeElement.blur();});await p.waitForTimeout(300);
let st=null;for(let i=0;i<30;i++){await p.waitForTimeout(1000);st=await p.evaluate(()=>({auto:QuestNav.auto,left:QuestNav.path()&&QuestNav.path().left,cur:QuestNav.current()&&QuestNav.current().id,x:__g.P.x,z:__g.P.z,fac:__g.facing&&__g.facing.label}));if(!st.auto)break;}
ok('자동 이동으로 목표에 다가감',st&&st.left!=null&&st.left<left0*0.35,`처음 ${Math.round(left0)}m → 남은 ${Math.round(st&&st.left)}m, auto=${JSON.stringify(st&&st.auto)} facing=${st&&st.fac}`);
ok('도착하면 자동 이동 끝',st&&!st.auto,JSON.stringify(st));
// 취소: 자동 이동 중 방향키
await p.evaluate(()=>{__g.setSpeed(4);const g=__g;g.P.x=g.GATE[0]+14;g.P.z=g.GATE[1]-10;QuestNav.autoTo('test:lib',{bus:false});});await p.waitForTimeout(1200);
const a1=await p.evaluate(()=>!!QuestNav.auto);await p.keyboard.down('s');await p.waitForTimeout(700);await p.keyboard.up('s');await p.waitForTimeout(300);
const a2=await p.evaluate(()=>QuestNav.auto);ok('방향키 입력하면 자동 이동 취소',a1&&!a2,`before=${a1} after=${JSON.stringify(a2)}`);
// 셔틀 제안: 정문에서 먼 공대 쪽 목표
await p.evaluate(()=>{__g.setSpeed(1);const g=__g;g.P.x=g.GATE[0]+14;g.P.z=g.GATE[1]-10;const far=g.STOPS[g.STOPS.length-1];QuestNav.trackPoint(far.c[0]+30,far.c[1]+20,'테스트: 공대 쪽');});await p.waitForTimeout(3500);
const bus=await p.evaluate(()=>{const q=document.querySelector('#qn-tracker .qbus');return q?q.innerText.replace(/\n/g,' '):null;});
ok('멀면 셔틀 제안',!!bus,String(bus));
// window.Shuttle(셔틀 스레드 API) 흉내: 더 빠른 셔틀이면 자동 이동이 정류장부터 간다
await p.evaluate(()=>{const g=__g,A=g.STOPS[0],B=g.STOPS[g.STOPS.length-1];window.__shR=window.Shuttle;window.Shuttle={plan:()=>({best:'bus',walkMin:15,busMin:8,waitMin:2,board:{stop:A,x:A.c[0],z:A.c[1]},alight:{stop:B,x:B.c[0],z:B.c[1]}}),nextBus:()=>2,board:()=>false,alightAt:()=>{}};});
await p.waitForTimeout(2600);
const shTxt=await p.evaluate(()=>{const q=document.querySelector('#qn-tracker .qbus');return q?q.innerText.replace(/\n/g,' '):null;});
const shLeg=await p.evaluate(()=>{QuestNav.autoTo();const a=QuestNav.auto;QuestNav.stop();window.Shuttle=window.__shR;return a&&a.leg;});
ok('Shuttle.plan 있으면 HUD에 셔틀/도보 분 + 자동 이동은 셔틀',/셔틀 타면 8분/.test(String(shTxt))&&/걸으면 15분/.test(String(shTxt))&&shLeg==='toStop',shTxt+' leg='+shLeg);
// 총장 순간이동(President.tp 흉내)
await p.evaluate(()=>{window.__prR=window.President;window.President={on:true,tp:(x,z)=>{__g.P.x=x;__g.P.z=z;return true;}};});
await p.locator('#qn-tracker .qr.on .tp').first().waitFor({state:'attached',timeout:15000});
const tp=await p.evaluate(()=>{
  const count=document.querySelectorAll('#qn-tracker .qr .tp').length;
  const target=QuestNav.current();document.querySelector('#qn-tracker .qr.on .tp').click();
  const distance=Math.hypot(__g.P.x-target.gx,__g.P.z-target.gz);
  window.President=window.__prR;return {count,distance};
});
ok('총장이면 ✨ 순간이동 단추',tp.count>0&&tp.distance<3,'buttons '+tp.count+' dist '+tp.distance.toFixed(1));
// 큰 지도 클릭 → 웨이포인트 + 이동 수단 창 → 걷기 출발
await p.evaluate(()=>{__g.setSpeed(1);__ui.openMap();document.activeElement&&document.activeElement.blur();});await p.waitForTimeout(1500);
const box=await p.evaluate(()=>{const r=document.getElementById('ui-mapc').getBoundingClientRect();return [r.left+r.width*0.62,r.top+r.height*0.4];});
await p.mouse.click(box[0],box[1]);await p.waitForTimeout(1200);
const wp=await p.evaluate(()=>({n:QuestNav.waypoints().length,cur:QuestNav.current()&&QuestNav.current().id,pick:!!document.querySelector('#ui-pick:not([hidden]) .qn-pick'),modes:[...document.querySelectorAll('#ui-pick .qn-pick [data-mode]')].map(b=>b.dataset.mode+':'+b.innerText.replace(/\n/g,' ')),taxi:!!window.Taxi}));
ok('지도 클릭 → 웨이포인트 핀 + 이동 수단 창',wp.n===1&&/^wp:/.test(wp.cur)&&wp.pick&&wp.modes.some(m=>/^walk/.test(m)),JSON.stringify(wp));
if(wp.taxi)ok('택시가 있으면 택시 버튼(시간, 요금)',wp.modes.some(m=>/^taxi.*원/.test(m))||!wp.modes.length,JSON.stringify(wp.modes));
await p.keyboard.down('Shift');await p.mouse.click(box[0]-120,box[1]+90);await p.keyboard.up('Shift');await p.waitForTimeout(800);
const wp2=await p.evaluate(()=>QuestNav.waypoints().length);ok('Shift+클릭 → 경유지 추가',wp2===2,'wps '+wp2);
await p.screenshot({path:OUT+'/nav_waypoint.png'});
await p.mouse.click(box[0]-120,box[1]+90,{button:'right'});await p.waitForTimeout(400);
const wp3=await p.evaluate(()=>QuestNav.waypoints().length);ok('오른쪽 클릭 → 핀 지우기',wp3===1,'wps '+wp3);
// Removing a pin closes its action panel. Select the remaining destination again before walking.
await p.waitForTimeout(950);
await p.mouse.click(box[0],box[1]);
await p.locator('#ui-pick:not([hidden]) .qn-pick [data-mode="walk"]').first().click({timeout:10000});
await p.waitForFunction(()=>!__ui.mapOpen,null,{timeout:5000});
const wa=await p.evaluate(()=>({auto:QuestNav.auto,map:__ui.mapOpen}));ok('창의 🚶 걷기 → 지도 닫고 자동 이동',!!wa.auto&&!wa.map,JSON.stringify(wa));
await p.evaluate(()=>{QuestNav.stop();QuestNav.clearWaypoints();});
// 설정 저장
await p.evaluate(()=>QuestNav.set('trail',false));const sv=await p.evaluate(()=>JSON.parse(localStorage.getItem('gwanak.nav.v1')||'{}').trail);await p.evaluate(()=>QuestNav.set('trail',true));
ok('설정 localStorage 저장',sv===false,String(sv));
// H(ui-clean) 존중
const clean=await p.evaluate(()=>{document.body.classList.add('ui-clean');const v=getComputedStyle(document.getElementById('qn-tracker')).display;document.body.classList.remove('ui-clean');return v;});
ok('H 숨김 때 추적기 숨김',clean==='none',clean);
// 휴대폰 크기
await p.setViewportSize({width:390,height:800});await p.evaluate(()=>QuestNav.track('test:lib'));await p.waitForTimeout(2500);
const mob=await p.evaluate(()=>{const t=document.getElementById('qn-tracker');const r=t.getBoundingClientRect();return {fold:t.classList.contains('fold'),w:Math.round(r.width),h:Math.round(r.height),top:Math.round(r.top)};});
ok('휴대폰: 추적기 접힘',mob.fold&&mob.w<=240,JSON.stringify(mob));
const shot3=OUT+'/nav_mobile.png';await p.screenshot({path:shot3});
ok('페이지 오류 없음',!errs.length,errs.slice(0,4).join(' | '));
console.log('shots',shot1,shot2,shot3,OUT+'/nav_map.png');
}catch(e){console.error('TEST ERROR',e.message);process.exitCode=1;}
const passed=results.filter(r=>r[0]==='PASS').length;
if(passed!==results.length)process.exitCode=1;
console.log(passed+'/'+results.length+' PASS');await b.close();})();
