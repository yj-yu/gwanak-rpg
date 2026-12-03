// 자동 플레이 테스트: 실제 입력(키, 클릭)으로 핵심 상호작용을 돌려 보고 실패를 보고한다
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(name,cond,info='')=>{results.push([cond?'PASS':'FAIL',name,info]);};
const waitFor=async(p,fn,ms,arg)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await p.evaluate(fn,arg))return true;await p.waitForTimeout(250);}return false;};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text().slice(0,160))});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g,null,{timeout:+(process.env.BOOT_TIMEOUT||240000)});await p.waitForTimeout(800);
ok('부팅: 환영 카드',await p.evaluate(()=>!document.getElementById('card').hidden));
await p.keyboard.press('e');ok('E로 환영 카드 닫기',await p.evaluate(()=>document.getElementById('card').hidden));
// 역할 고르기(RPG), 명물 발견(투어) 같은 팝업 카드가 E/행동 버튼을 먼저 가져가므로 닫고 진행
for(let i=0;i<3;i++){await p.waitForTimeout(300);await p.evaluate(()=>{document.getElementById('card').hidden=true;});}
// 1) 셔틀
await p.evaluate(()=>{const g=__g;const s=g.STOPS[0];g.P.x=s.c[0]+6;g.P.z=s.c[1]+4;g.setSpeed(4);});
const busReady=await waitFor(p,()=>!!__g.boardableBus(),90000);
ok('셔틀이 정류장에 와서 기다림',busReady,await p.evaluate(()=>document.getElementById('hint').innerText));
await p.evaluate(()=>{document.getElementById('card').hidden=true;});
await p.keyboard.press('e');
ok('E로 셔틀 탑승',await p.evaluate(()=>!!__g.P.riding));
ok('목적지 고르기 카드',await p.evaluate(()=>!document.getElementById('card').hidden&&document.getElementById('cwho').innerText.includes('셔틀')));
const destName=await p.evaluate(()=>{const g=__g;const here=g.P.riding.stop;const far=g.STOPS[0]===here?g.STOPS[g.STOPS.length-1]:g.STOPS[0];const btn=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.startsWith(far.name));btn&&btn.click();return far.name;});
const arrived=await waitFor(p,()=>!__g.P.riding,150000);
const dpos=await p.evaluate(n=>{const g=__g;const s=g.STOPS.find(s=>s.name===n);return Math.hypot(g.P.x-s.c[0],g.P.z-s.c[1]);},destName);
ok('목적지에서 자동 하차',arrived&&dpos<40,`${destName}까지 ${dpos.toFixed(1)}m`);
// 2) 건물 입장과 점심
await p.evaluate(()=>{const g=__g;g.setSpeed(1);g.t=12*60+5;const f=g.FOODS.find(b=>/자하연/.test(b.name))||g.FOODS[0];let best=null,bd=1e9;for(const q of f.p){for(const a of [0,1.57,3.14,4.71]){const x=q[0]+Math.cos(a)*3,z=q[1]+Math.sin(a)*3;if(!g.nearbyBuilding)continue;g.P.x=x;g.P.z=z;const nb=g.nearbyBuilding(4.5);if(nb===f){best=[x,z];break;}}if(best)break;}if(best){g.P.x=best[0];g.P.z=best[1];}window.__food=f.label;});
await p.waitForTimeout(600);
ok('식당 앞에서 입장 안내',await waitFor(p,()=>document.getElementById('hint').innerText.includes('들어가기'),5000),await p.evaluate(()=>document.getElementById('hint').innerText));
await p.evaluate(()=>{document.getElementById('card').hidden=true;});await p.keyboard.press('e');ok('E로 건물 입장',await p.evaluate(()=>!!__g.P.inside));
const pay0=await p.evaluate(()=>__g.P.pay);
const ate=await p.evaluate(()=>{const b=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.includes('점심'));if(b){b.click();return true;}return false;});
ok('점심 먹기 버튼',ate);ok('식사하면 돈이 줄어듦',await p.evaluate(p0=>__g.P.pay<p0,pay0));
await p.evaluate(()=>{const b=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent==='나가기');b&&b.click();});
ok('나가기',await p.evaluate(()=>!__g.P.inside&&document.getElementById('card').hidden));
const blocked=await p.evaluate(()=>!!__g.buildingAt(__g.P.x,__g.P.z,0));
ok('나간 뒤 건물 안에 갇히지 않음',!blocked);
// 3) NPC 대화
const talked=await p.evaluate(()=>{const g=__g;const n=g.npcs.find(n=>n.vis)||g.npcs[0];if(!n.vis){/* 밖에 있는 사람이 없으면 하나 불러냄 */}g.P.x=n.x+2;g.P.z=n.z+1;return n.vis;});
await p.waitForTimeout(400);await p.evaluate(()=>{document.getElementById('card').hidden=true;});await p.keyboard.press('e');
ok('E로 NPC 대화',await p.evaluate(()=>!document.getElementById('card').hidden),talked?'':'밖에 있는 NPC 없음');
await p.keyboard.press('Escape');
// 4) 걷기 (키보드)
const p0=await p.evaluate(()=>[__g.P.x,__g.P.z]);await p.evaluate(()=>{__g.P.x=-60;__g.P.z=-300;});await p.keyboard.down('w');await p.waitForTimeout(1500);await p.keyboard.up('w');
ok('W로 걷기',await p.evaluate(()=>Math.hypot(__g.P.x+60,__g.P.z+300)>1));
// 배속: 같은 실제 시간 동안 ×4로 걸으면 ×1보다 훨씬 멀리 간다
{const walk=async sp=>{await p.evaluate(s=>{const g=__g;g.P.x=-60;g.P.z=-300;g.P.mt=null;g.setSpeed(s);},sp);await p.keyboard.down('w');await p.waitForTimeout(1500);await p.keyboard.up('w');return p.evaluate(()=>Math.hypot(__g.P.x+60,__g.P.z+300));};
 const w1=await walk(1),w4=await walk(4);await p.evaluate(()=>__g.setSpeed(1));
 ok('배속 ×4에서 걸음도 빨라짐',w4>w1*2,`×1 ${w1.toFixed(1)}m, ×4 ${w4.toFixed(1)}m`);}
// 5) 부수기
await p.evaluate(()=>{const g=__g;const lib=g.NAMED.find(b=>/^중앙도서관/.test(b.name));{const dv=new THREE.Vector3();g.camera.getWorldDirection(dv);const L=Math.hypot(dv.x,dv.z)||1;const f=g.freeSpot(lib.c[0]-dv.x/L*60,lib.c[1]-dv.z/L*60,lib.c[0],lib.c[1]);g.P.x=f[0];g.P.z=f[1];}/* 카메라가 보는 방향 앞쪽에 건물이 오도록 선다 */g.setSmash(true);window.__lib=lib;});
await p.waitForTimeout(2500);
const scr=await p.evaluate(()=>{const v=new THREE.Vector3(__lib.c[0],(__lib.ground+__lib.top)/2,__lib.c[1]);/* 화면 좌표 */return null;});
// 도서관을 화면 좌표로 바꿔 실제 클릭
const sc=await p.evaluate(()=>{for(const lib of [__lib,...__g.NAMED])for(const fy of [0.2,0.4,0.6]){const v=new THREE.Vector3(lib.c[0],lib.ground+lib.h*fy,lib.c[1]).project(__g.camera);const x=(v.x+1)/2*innerWidth,y=(1-v.y)/2*innerHeight;const el=document.elementFromPoint(x,y);if(el&&el.id==='c'&&v.z<1)return [x,y];}return [550,350];});
await p.keyboard.press('2');for(let i=0;i<4;i++){await p.mouse.click(sc[0],sc[1]);await p.waitForTimeout(200);}
ok('부수기 클릭으로 점수',await p.evaluate(()=>__g.SM.score>0),await p.evaluate(()=>'점수 '+__g.SM.score+' 화면 '+JSON.stringify([innerWidth,innerHeight])),);
const col=await p.evaluate(()=>{const g=__g;const lib=__lib;let n=0;for(const q of lib.p){if(lib.collapsed)break;g.hitAt({x:q[0],y:lib.ground+2,z:q[1]},2);n++;}for(let i=0;i<30&&!lib.collapsed;i++){const x=lib.bb[0]+Math.random()*(lib.bb[2]-lib.bb[0]),z=lib.bb[1]+Math.random()*(lib.bb[3]-lib.bb[1]);g.hitAt({x,y:lib.ground+2,z},2);n++;}return [lib.collapsed,n,lib.ch&&lib.ch.alive,lib.ch&&lib.ch.total];});
ok('건물 붕괴',col[0],JSON.stringify(col));
await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/play_smash.png'});
ok('무너진 건물은 통과 가능',await p.evaluate(()=>!__g.buildingAt(__lib.c[0],__lib.c[1],0)));
await p.keyboard.press('4');await p.mouse.click(550,350);await p.waitForTimeout(500);
await p.evaluate(()=>__g.smashResult());ok('결과 카드',await p.evaluate(()=>document.getElementById('cwho').innerText.includes('결과')));
await p.evaluate(()=>{document.getElementById('card').hidden=true;__g.restoreAll();});
ok('전부 복구',await p.evaluate(()=>__g.B.every(b=>!b.collapsed&&b.mesh.visible)));
await p.evaluate(()=>__g.setSmash(false));
// 6) 하루 시뮬레이션: 시간을 빨리 돌려 오류와 NPC 상태 점검
const sim=await p.evaluate(()=>{const g=__g;let bad=0;for(let i=0;i<1440;i++){g.simStep(1,true);}for(const n of g.npcs){if(!isFinite(n.x)||!isFinite(n.z))bad++;}return {bad,vis:g.npcs.filter(n=>n.vis).length,t:g.t};});
ok('하루 빨리 돌리기: NPC 좌표 정상',sim.bad===0,JSON.stringify(sim));
await p.screenshot({path:OUT+'/play_end.png'});
// 8) 실제 시간표: 강좌 데이터, 건물 정보, 출석, NPC 수업 이동
const tt=await p.evaluate(()=>{const g=__g;g.setMajor("경영대학");const day=Math.floor(g.t/1440);const r={courses:g.COURSES.length,tt:g.P.tt.length,dupeNames:g.P.tt.length-new Set(g.P.tt.map(c=>c.name)).size};
  // 시간 충돌이 없는지
  let clash=0;const sl=g.P.tt.flatMap(c=>c.slots);for(let i=0;i<sl.length;i++)for(let j=i+1;j<sl.length;j++){const a=sl[i],b=sl[j];if(a.d===b.d&&a.s<b.e&&b.s<a.e)clash++;}r.clash=clash;return r;});
ok('실제 강좌 4천 개 이상 로드',tt.courses>4000,JSON.stringify(tt));
ok('내 시간표: 4과목 이상, 시간 충돌 없음',tt.tt>=4&&tt.clash===0&&tt.dupeNames===0,JSON.stringify(tt));
const att=await p.evaluate(()=>{const g=__g;// 다음 평일 아침으로 이동해 첫 수업에 출석
  let d=Math.floor(g.t/1440)+1;while(d%7>4)d++;g.t=d*1440+7*60;g.simStep(1,true);const c=g.P.classes[0];if(!c)return {err:"no class",d};
  g.t=d*1440+Math.round(c.h*60)-8;g.simStep(1,true);g.enterBuilding(c.b);const card=document.getElementById('cbody').innerText;
  const btn=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.includes('수업 듣기'));btn&&btn.click();
  return {st:c.st,room:c.room,b:c.b.label,card:card.includes('동 번호')&&card.includes('지상'),lect:card.includes('강의'),btn:!!btn};});
ok('강의동 카드에 동 번호, 층수, 강의 목록',att.card&&att.lect,JSON.stringify(att));
ok('강의실 건물에 들어가 출석',att.st==="done",JSON.stringify(att));
await p.evaluate(()=>__g.exitBuilding());
const npcClass=await p.evaluate(()=>{const g=__g;const w=g.wday();let checked=0,inRoom=0;
  for(const n of g.npcs){const sl=(n.tt||[]).flatMap(c=>c.slots).find(x=>x.d===w);if(!sl)continue;checked++;}
  // 오늘 수업 하나를 골라 그 시간 중간까지 시뮬레이션
  const n=g.npcs.find(n=>(n.tt||[]).some(c=>c.slots.some(x=>x.d===w&&x.s>g.t%1440+30)));if(!n)return {checked,err:"none"};
  const sl=n.tt.flatMap(c=>c.slots).filter(x=>x.d===w&&x.s>g.t%1440+30).sort((a,b)=>a.s-b.s)[0];
  const target=Math.floor(g.t/1440)*1440+sl.s+15;while(g.t<target)g.simStep(1,true);
  return {checked,name:n.name,at:n.loc&&n.loc.label,want:sl.b.label,ok:n.loc===sl.b,live:g.nowLectures()};});
ok('NPC가 자기 시간표대로 강의실에 가 있음',npcClass.ok,JSON.stringify(npcClass));
ok('진행 중 강의 수 집계',npcClass.live>0,JSON.stringify(npcClass.live));
// 7) 휴대폰: 화면 탭으로 이동
const m=await b.newPage({viewport:{width:400,height:800},hasTouch:true,isMobile:true});m.on('pageerror',e=>errs.push('mobile pageerror: '+e.message));
await m.goto(URL,{waitUntil:'commit'});
await m.waitForFunction(()=>window.__g && document.getElementById('loading').hidden,null,{timeout:+(process.env.BOOT_TIMEOUT||240000)});
await m.evaluate(()=>__g.closeCard());
// 가까운 지면을 화면에 투영해 왼쪽 조이스틱과 HUD를 피한다.
const target=await m.evaluate(()=>{
  const g=__g;
  for(let angle=0;angle<2*Math.PI;angle+=Math.PI/8){
    const x=g.P.x+10*Math.cos(angle), z=g.P.z+10*Math.sin(angle);
    if(!g.walkable(x,z)||g.buildingAt(x,z,1))continue;
    const point=new THREE.Vector3(x,g.hAt(x,z),z).project(g.camera);
    const sx=Math.round((point.x+1)*innerWidth/2), sy=Math.round((1-point.y)*innerHeight/2);
    if(point.z<=-1||point.z>=1||sx<innerWidth/2)continue;
    if(document.elementFromPoint(sx,sy)?.id==='c'&&!g.pick(sx,sy))return {sx,sy,x,z};
  }
  return null;
});
if(target)await m.touchscreen.tap(target.sx,target.sy);
const moved=target && await waitFor(m,t=>Math.hypot(__g.P.x-t.x,__g.P.z-t.z)<9,15000,target);
ok('휴대폰 탭 이동',moved,target?JSON.stringify(target):'탭할 지면이 보이지 않음');
await m.screenshot({path:OUT+'/play_mobile.png'});
ok('콘솔 오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
for(const r of results)console.log(r.join('  '));
console.log(`${results.filter(r=>r[0]==='PASS').length}/${results.length} 통과`);
await b.close();})();
