// 자동 플레이 테스트: 실제 입력(키, 클릭)으로 핵심 상호작용을 돌려 보고 실패를 보고한다
const {chromium}=require('playwright');
const URL=(process.argv[2]||'http://localhost:8765/index.html')+'?server=off',OUT=process.argv[3]||'.';
const results=[];const ok=(name,cond,info='')=>{results.push([cond?'PASS':'FAIL',name,info]);};
const waitFor=async(p,fn,ms,arg)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await p.evaluate(fn,arg))return true;await p.waitForTimeout(250);}return false;};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text().slice(0,160))});
const start=async(page,touch=false)=>{
  page.setDefaultTimeout(150000);
  await page.goto(URL,{waitUntil:'commit'});
  await page.waitForFunction(()=>window.__g&&document.getElementById('loading').hidden,null,{timeout:+(process.env.BOOT_TIMEOUT||300000)});
  const button=page.locator('#roleGrid button[data-role=student]');
  if(touch)await button.tap();else await button.click();
  await page.waitForFunction(()=>window.__rpg?.started&&__rpg.role==='student');
};
await start(p);
ok('부팅: 정문에서 새내기로 시작',await p.evaluate(()=>__rpg.started&&__rpg.role==='student'));
await p.evaluate(()=>__g.welcome());
ok('게임 소개 카드',await p.evaluate(()=>!document.getElementById('card').hidden));
await p.keyboard.press('e');ok('E로 소개 카드 닫기',await p.evaluate(()=>document.getElementById('card').hidden));
// 1) 정문 정류장. 시계 배속은 승객이 탄 셔틀의 주행 시간을 바꾸지 않는다.
const pickup=await p.evaluate(()=>{
  const g=__g, gate=g.STOPS[0];
  g.closeCard();g.P.mt=null;
  g.P.x=gate.c[0]+6;g.P.z=gate.c[1]+4;
  for(let i=0;i<180&&!g.boardableBus();i++)g.simStep(.25,true);
  const bus=g.boardableBus();
  if(!bus||bus.stop!==gate)throw Error('정문에서 기다리는 셔틀이 없다');
  // The arrival time and nearby walkers vary. Find a point on foot where
  // E genuinely refers to boarding, without moving anyone or disabling actions.
  for(const gap of [11,8,6.5])for(const radius of [7,11,15,19,22]){
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,x=gate.c[0]+radius*Math.cos(a),z=gate.c[1]+radius*Math.sin(a);
      const near=n=>Math.hypot(n.x-x,n.z-z)<gap;
      if(!g.walkable(x,z)||g.npcs.some(n=>n.vis&&near(n))||g.CATS.some(near))continue;
      g.P.x=x;g.P.z=z;
      if(g.boardableBus()===bus&&!window.Explore?.find?.()&&!window.Vehicles?.actionLabel?.()&&!window.SpecialNPC?.talkTarget)
        return {stop:gate.name,line:bus.line.name,far:g.STOPS[g.STOPS.length-1].name};
    }
  }
  throw Error('정문에서 셔틀에 탈 수 있는 보행 지점을 찾지 못함');
});
const boardHint=await waitFor(p,line=>{
  const hint=document.getElementById('hint');
  return !hint.hidden&&hint.textContent.includes('셔틀 타기')&&hint.textContent.includes(line);
},+(process.env.TAP_TIMEOUT||60000),pickup.line);
const boarding=await p.evaluate(()=>({hint:document.getElementById('hint').textContent,stop:__g.boardableBus()?.stop?.name}));
ok('셔틀이 정류장에 와서 기다림',boardHint&&boarding.stop===pickup.stop,boarding.hint);
if(!boardHint)throw Error('정문 탑승 안내를 기다리는 중 표시된 대상 '+boarding.hint);
await p.keyboard.press('e');
const seated=await p.evaluate(()=>({line:__g.P.riding?.line.name,who:document.getElementById('card').hidden?'':document.getElementById('cwho').textContent}));
ok('E로 셔틀 탑승',seated.line===pickup.line);
ok('목적지 고르기 카드',seated.who.includes('셔틀'));
if(!seated.line||!seated.who.includes('셔틀'))throw Error('셔틀 E 입력 결과 '+JSON.stringify(seated));
const destName=pickup.far;
await p.locator('#cacts button').filter({hasText:destName+' ('}).first().click();
// 셔틀의 실제 정차와 자동 하차를 게임 시간 15초 단위로 진행한다.
const trip=await p.evaluate(n=>{
  const g=__g,s=g.STOPS.find(s=>s.name===n);
  if(!s||!g.P.riding||g.P.busDest!==s)throw Error('셔틀 목적지 선택 실패');
  for(let i=0;i<360&&g.P.riding;i++)g.simStep(.25,true);
  return {arrived:!g.P.riding,d:Math.hypot(g.P.x-s.c[0],g.P.z-s.c[1])};
},destName);
ok('목적지에서 자동 하차',trip.arrived&&trip.d<40,destName+'까지 '+trip.d.toFixed(1)+'m');
if(!trip.arrived)throw Error('승객이 타고 있어 도보 검사 중지');
// 2) 건물 입장과 점심
await p.evaluate(()=>{const g=__g;g.setSpeed(1);g.t=12*60+5;const f=g.FOODS.find(b=>/자하연/.test(b.name))||g.FOODS[0];let best=null,bd=1e9;for(const q of f.p){for(const a of [0,1.57,3.14,4.71]){const x=q[0]+Math.cos(a)*3,z=q[1]+Math.sin(a)*3;if(!g.nearbyBuilding)continue;g.P.x=x;g.P.z=z;const nb=g.nearbyBuilding(4.5);if(nb===f){best=[x,z];break;}}if(best)break;}if(best){g.P.x=best[0];g.P.z=best[1];}window.__food=f.label;});
await p.waitForTimeout(600);
ok('식당 앞에서 입장 안내',await waitFor(p,()=>document.getElementById('hint').innerText.includes('들어가기'),+(process.env.TAP_TIMEOUT||60000)),await p.evaluate(()=>document.getElementById('hint').innerText));
await p.evaluate(()=>{document.getElementById('card').hidden=true;});await p.keyboard.press('e');ok('E로 건물 입장',await p.evaluate(()=>!!__g.P.inside));
const pay0=await p.evaluate(()=>__g.P.pay);
const ate=await p.evaluate(()=>{const b=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.includes('점심'));if(b){b.click();return true;}return false;});
ok('점심 먹기 버튼',ate);ok('식사하면 돈이 줄어듦',await p.evaluate(p0=>__g.P.pay<p0,pay0));
await p.evaluate(()=>{const b=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent==='나가기');b&&b.click();});
ok('나가기',await p.evaluate(()=>!__g.P.inside&&document.getElementById('card').hidden));
const blocked=await p.evaluate(()=>!!__g.buildingAt(__g.P.x,__g.P.z,0));
ok('나간 뒤 건물 안에 갇히지 않음',!blocked);
// 3) NPC 대화
const talked=await p.evaluate(()=>{
  const g=__g;
  g.closeCard();g.setSpeed(0);g.P.mt=null;
  // The lunch fixture set the displayed time directly. Let the next minute
  // dispatch walkers on their actual schedule before looking for a speaker.
  g.skipMinutes(1);
  for(const n of g.npcs){
    if(!n.vis||n.fixed||n.contactActive)continue;
    for(let i=0;i<8;i++){
      const x=n.x+2*Math.cos(i*Math.PI/4),z=n.z+2*Math.sin(i*Math.PI/4);
      const near=a=>Math.hypot(a.x-x,a.z-z)<4;
      if(!g.walkable(x,z)||g.buildingAt(x,z,.5)||g.npcs.some(a=>a!==n&&a.vis&&near(a))||g.CATS.some(near))continue;
      g.P.x=x;g.P.z=z;
      if(!window.Explore?.find?.()&&!window.Vehicles?.actionLabel?.()&&!window.SpecialNPC?.talkTarget)return n.name;
    }
  }
  throw Error('대화할 행인을 찾지 못함');
});
const prompt=await waitFor(p,name=>{
  const hint=document.getElementById('hint');
  return !hint.hidden&&hint.innerText.includes(name)&&hint.innerText.includes('말 걸기');
},+(process.env.TAP_TIMEOUT||60000),talked);
ok('대화 안내에 가까운 NPC 이름 표시',prompt,talked);
await p.keyboard.press('e');
const speaker=await p.evaluate(()=>document.getElementById('card').hidden?'':document.getElementById('cwho').firstChild?.textContent.trim());
ok('E로 안내한 NPC와 대화',speaker===talked,JSON.stringify({talked,speaker}));
if(await p.locator('#card').isVisible())await p.keyboard.press('Escape');
// 4) 같은 시작점에서 시계만 바꾼다. 프레임 간격의 차이는 게임 시각 변화로 보정한다.
const walk=async sp=>{
  await p.evaluate(s=>{const g=__g;g.closeCard();g.P.x=-219;g.P.z=-438;g.P.mt=null;g.setSpeed(s);},sp);
  await p.keyboard.down('w');
  const result=await p.evaluate(async()=>{
    const g=__g,P=g.P,x=P.x,z=P.z,t=g.t;
    // Sample at least 0.25 seconds of movement at TSCALE=10, including high-refresh displays.
    const end=performance.now()+90000;
    while(g.t-t<g.speed*.025&&performance.now()<end)await new Promise(requestAnimationFrame);
    return {d:Math.hypot(P.x-x,P.z-z),minutes:g.t-t,speed:g.speed};
  });
  await p.keyboard.up('w');
  return result;
};
const w1=await walk(1),w4=await walk(4);await p.evaluate(()=>__g.setSpeed(1));
ok('W로 걷기',w1.d>1&&w4.d>1,JSON.stringify([w1,w4]));
const ratio=(w4.d/w4.minutes)/(w1.d/w1.minutes);
ok('시계가 네 배 빠르면 게임 1분 동안 걸은 거리는 약 4분의 1',w1.speed===1&&w4.speed===4&&ratio>.18&&ratio<.32,ratio);
// 5) 부수기. 카메라가 옮겨진 뒤 실제 화면에서 도서관에 닿는 점을 한 번 누른다.
// 빈 중정과 뒤늦게 뜨는 보상 알림 자리는 피해 도서관을 옆에 두고 찾는다.
await p.evaluate(()=>{
  const g=__g,lib=g.BYDONG.get('62');
  const [x,z]=g.freeSpot(lib.c[0]-37,lib.c[1]-39,...lib.c);
  g.P.x=x;g.P.z=z;
  g.setSmash(true);g.camDist=180;g.camPitch=1.04;
  g.camYaw=Math.atan2(x-lib.c[0],z-lib.c[1])+Math.PI/2;
  window.__lib=lib;
});
await p.keyboard.press('2');
const clickTarget=await p.waitForFunction(()=>{
  const g=__g,b=__lib;
  if(!g.SM.on||g.SM.w!==1||!b.mesh.visible)return false;
  const v=new THREE.Vector3(b.c[0],b.top-2,b.c[1]).project(g.camera);
  if(v.z>=1||v.z<=-1)return false;
  const cx=Math.round((v.x+1)*innerWidth/2),cy=Math.round((1-v.y)*innerHeight/2);
  const hits=(x,y)=>y>innerHeight*.33&&y<innerHeight*.8&&document.elementFromPoint(x,y)?.id==='c'&&g.pick(x,y)===b;
  for(const dy of [0,55,-55,110,165])for(const dx of [0,-75,75,-150,150]){
    const x=cx+dx,y=cy+dy;
    if(hits(x,y)&&hits(x-5,y-5)&&hits(x+5,y+5))return [x,y];
  }
  return false;
},null,{timeout:90000,polling:500});
const [px,py]=await clickTarget.jsonValue();
await clickTarget.dispose();
await p.mouse.click(px,py);
const clicked=await p.evaluate(()=>({score:__g.SM.score,library:__g.SM.touched.has(__lib)}));
ok('부수기 클릭으로 점수',clicked.library&&clicked.score>0,JSON.stringify({px,py,...clicked}));
const col=await p.evaluate(()=>{const g=__g;const lib=__lib;let n=0;for(const q of lib.p){if(lib.collapsed)break;g.hitAt({x:q[0],y:lib.ground+2,z:q[1]},2);n++;}for(let i=0;i<30&&!lib.collapsed;i++){const x=lib.bb[0]+Math.random()*(lib.bb[2]-lib.bb[0]),z=lib.bb[1]+Math.random()*(lib.bb[3]-lib.bb[1]);g.hitAt({x,y:lib.ground+2,z},2);n++;}return [lib.collapsed,n,lib.ch&&lib.ch.alive,lib.ch&&lib.ch.total];});
ok('건물 붕괴',col[0],JSON.stringify(col));
await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/play_smash.png'});
ok('무너진 건물은 통과 가능',await p.evaluate(()=>!__g.buildingAt(__lib.c[0],__lib.c[1],0)));
await p.keyboard.press('4');await p.mouse.click(550,350);await p.waitForTimeout(500);
await p.evaluate(()=>__g.smashResult());ok('결과 카드',await p.evaluate(()=>document.getElementById('cwho').innerText.includes('결과')));
const restored=await p.evaluate(()=>{
  // 멀리 있거나 별도 모델로 교체된 건물 본체는 원래부터 숨겨져 있다.
  const touched=[...__g.SM.touched];__g.closeCard();__g.restoreAll();
  return touched.length>0&&touched.every(b=>b.mesh.visible&&!b.ch)&&__g.B.every(b=>!b.collapsed);
});
ok('전부 복구',restored);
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
  let d=Math.floor(g.t/1440)+1;for(let i=0;i<7&&!g.P.tt.some(c=>c.slots.some(s=>s.d===d%7));i++)d++;
  g.t=d*1440+7*60;g.simStep(1,true);const c=g.P.classes[0];if(!c)return {err:"no class",d};
  g.t=d*1440+Math.round(c.h*60)-8;g.simStep(1,true);g.enterBuilding(c.b);const card=document.getElementById('cbody').innerText;
  const btn=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent.includes('수업 듣기'));btn&&btn.click();
  return {st:c.st,room:c.room,b:c.b.label,card:card.includes('동 번호')&&card.includes('지상'),lect:card.includes('강의'),btn:!!btn};});
ok('강의동 카드에 동 번호, 층수, 강의 목록',att.card&&att.lect,JSON.stringify(att));
ok('강의실 건물에 들어가 출석',att.st==="done",JSON.stringify(att));
await p.evaluate(()=>__g.exitBuilding());
const npcClass=await p.evaluate(()=>{const g=__g;
  // Use a new school morning so a late first class cannot exhaust today's remaining lectures.
  let next=g.dayIdx()+1;
  while(next%7>=5)next++;
  g.t=next*1440+7*60;
  const w=g.wday();let checked=0;
  for(const n of g.npcs){const sl=(n.tt||[]).flatMap(c=>c.slots).find(x=>x.d===w);if(!sl)continue;checked++;}
  // 오늘 수업 하나를 골라 그 시간 중간까지 시뮬레이션
  const n=g.npcs.find(n=>!n.fixed&&(n.tt||[]).some(c=>c.slots.some(x=>x.d===w&&x.s>g.t%1440+30)));if(!n)return {checked,err:"none"};
  const sl=n.tt.flatMap(c=>c.slots).filter(x=>x.d===w&&x.s>g.t%1440+30).sort((a,b)=>a.s-b.s)[0];
  const target=Math.floor(g.t/1440)*1440+sl.s+15;while(g.t<target)g.simStep(1,true);
  return {checked,name:n.name,at:n.loc&&n.loc.label,want:sl.b.label,ok:n.loc===sl.b,live:g.nowLectures()};});
ok('NPC가 자기 시간표대로 강의실에 가 있음',npcClass.ok,JSON.stringify(npcClass));
ok('진행 중 강의 수 집계',npcClass.live>0,JSON.stringify(npcClass.live));
// 7) 휴대폰: 화면 탭으로 이동
await p.close();
const m=await b.newPage({viewport:{width:400,height:800},hasTouch:true,isMobile:true});m.on('pageerror',e=>errs.push('mobile pageerror: '+e.message));
await start(m,true);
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
const moved=target && await waitFor(m,t=>Math.hypot(__g.P.x-t.x,__g.P.z-t.z)<9,+(process.env.TAP_TIMEOUT||60000),target);
ok('휴대폰 탭 이동',moved,target?JSON.stringify(target):'탭할 지면이 보이지 않음');
await m.screenshot({path:OUT+'/play_mobile.png'});
ok('콘솔 오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
for(const r of results)console.log(r.join('  '));
console.log(`${results.filter(r=>r[0]==='PASS').length}/${results.length} 통과`);
if(results.some(r=>r[0]==='FAIL'))process.exitCode=1;
}finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
