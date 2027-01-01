// 관악 여행(tour.js) 자동 테스트: 스탬프, 수첩, 퀴즈, 코스 안내, 관악 게서, 사진 모드, 미션, 구간 기록, 고스트, 계절, 휴대폰 화면
// 실행: node tests/run.js tests/tourtest.js <출력폴더>
const {chromium}=require('playwright');
const URL=(process.argv[2]||'http://localhost:8765/index.html')+'?server=off&gfx=low',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);};
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:1280,height:800}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if((m.type()==='error'&&!/Failed to load resource/.test(m.text()))||/Tour |tour /.test(m.text()))errs.push('console: '+m.text())});p.on('response',r=>{if(r.status()>=400&&!/fonts\./.test(r.url()))errs.push(r.status()+' '+r.url())});
p.setDefaultTimeout(+process.env.TAP_TIMEOUT||160000);
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Tour&&document.getElementById('loading').hidden,null,{timeout:+process.env.BOOT_TIMEOUT||420000});await p.waitForTimeout(800);
// 새 브라우저의 실제 첫 코스를 관찰한다. 코스가 시작된 뒤 Tour.reset()은 쓰지 않는다.
const student=p.locator('#roleGrid button[data-role=student]');
await student.waitFor();
await p.waitForFunction(()=>Tour.S.active==='first');
await student.click();
await p.waitForFunction(()=>window.__rpg?.started&&__rpg.role==='student');
ok('역할을 선택한 뒤에도 첫 명소 안내',await p.evaluate(()=>Tour.S.active==='first'&&__g.P.quests.filter(q=>q.kind==='tour'&&!q.done).length===1));
ok('렌더러 붙잡기',await p.evaluate(()=>!!window.__renderer));
ok('명소 위치 해석',await p.evaluate(()=>Tour.LM.length>0&&Tour.LM.every(l=>Tour.POS[l.id])),await p.evaluate(()=>Object.keys(Tour.POS).length+'/'+Tour.LM.length+' 빠짐:'+Tour.LM.filter(l=>!Tour.POS[l.id]).map(l=>l.id).join(',')));
const dismiss=async page=>{
  for(let i=0;i<4&&await page.locator('#card').isVisible();i++)await page.locator('#cacts button.pri').first().click();
};
await dismiss(p);
ok('상태판 여행 버튼',await p.evaluate(()=>!!document.getElementById('tour-btn')));
// Check the transient notification before waiting for the asynchronously
// produced JPEG. The banner may have timed out by the time the image is saved.
const banner=await p.evaluate(()=>new Promise(resolve=>{
  const q=Tour.POS.jaha;
  const watch=new MutationObserver(()=>{
    const el=document.getElementById('tour-stamp');
    if(!Tour.S.stamps.jaha||!el||el.hidden||!el.offsetWidth||!el.textContent.includes('자하연'))return;
    clearTimeout(timer);watch.disconnect();resolve(true);
  });
  const timer=setTimeout(()=>{ watch.disconnect(); resolve(false); },120000);
  watch.observe(document.body,{childList:true,attributes:true,attributeFilter:['hidden'],subtree:true});
  __g.P.x=q.c[0]+3;__g.P.z=q.c[1]+3;
}));
ok('다가가면 스탬프',await p.evaluate(()=>!!Tour.S.stamps.jaha));
ok('스탬프 알림 표시',banner);
await p.screenshot({path:OUT+'/tour-stamp.png'});
await p.waitForFunction(()=>Tour.S.stamps.jaha?.img?.startsWith('data:image/jpeg') && Tour.S.stamps.jaha.img.length>2000);
ok('스탬프 카드 그림(도착 화면)',await p.evaluate(()=>Tour.S.stamps.jaha.img.length>2000));
// 수첩
await p.keyboard.press('j');await p.waitForTimeout(300);
ok('J로 수첩 열기',await p.evaluate(()=>{const e=document.getElementById('tour-pp');return e&&!e.hidden&&/오늘의 관악/.test(e.textContent);}));
await p.screenshot({path:OUT+'/tour-pp-today.png'});
await p.click('#tour-pp [data-tab=stamps]');await p.waitForTimeout(200);
ok('도감 카드',await p.evaluate(()=>document.querySelectorAll('#tour-pp .pp-card').length>=20),await p.evaluate(()=>document.querySelectorAll('#tour-pp .pp-card').length));
await p.click('#tour-pp [data-lm=jaha]');await p.waitForTimeout(200);
await p.screenshot({path:OUT+'/tour-pp-detail.png'});
await p.click('#tour-pp [data-quiz=jaha][data-v="0"]');await p.waitForTimeout(200);
ok('OX 퀴즈 정답 처리',await p.evaluate(()=>Tour.S.quiz.jaha===true));
ok('첫 판엔 첫 코스 자동 안내',await p.evaluate(()=>Tour.S.active==='first'&&__g.P.quests.some(q=>q.kind==='tour'&&!q.done)));
await p.evaluate(()=>Tour.startRoute(null));
await p.click('#tour-pp [data-tab=routes]');await p.waitForTimeout(150);
await p.click('#tour-pp [data-route=first]');await p.waitForTimeout(150);
ok('코스 안내 → 할 일, 화살표',await p.evaluate(()=>__g.P.quests.some(q=>q.kind==='tour'&&!q.done)),await p.evaluate(()=>JSON.stringify(__g.P.quests.filter(q=>q.kind==='tour').map(q=>q.title))));
await p.screenshot({path:OUT+'/tour-pp-routes.png'});
await p.keyboard.press('Escape');await p.waitForTimeout(150);
ok('수첩을 닫으면 이전 미리보기 해제',await p.evaluate(()=>!document.getElementById('tour-pp').childElementCount));
// 코스 명소 하나 찍으면 다음으로
await p.evaluate(()=>{const q=Tour.POS.station;__g.P.x=q.c[0];__g.P.z=q.c[1];});await p.waitForFunction(()=>!!Tour.S.stamps.station);
ok('코스 다음 명소로 넘어감',await p.evaluate(()=>{const q=__g.P.quests.find(q=>q.kind==='tour'&&!q.done);return !!Tour.S.stamps.station&&q&&q.lm!=='station';}),await p.evaluate(()=>{const q=__g.P.quests.find(q=>q.kind==='tour'&&!q.done);return q&&q.title;}));
// 비컨
ok('빛기둥 보임',await p.evaluate(()=>{let n=0;__g.scene.traverse(o=>{if(o.userData&&o.userData.tourHide&&o.isGroup&&o.visible)n++;});return n>0;}));
// 관악 게서
await p.evaluate(()=>Tour.geo(true));await p.waitForFunction(()=>document.getElementById('tg-img')?.src?.length>5000);
const g1=await p.evaluate(()=>{const im=document.getElementById('tg-img');return im&&im.src.length;});
ok('게서 시작, 풍경 이미지',g1>5000,g1);
const blank=await p.evaluate(async()=>{const im=document.getElementById('tg-img');await im.decode().catch(()=>{});const c=document.createElement('canvas');c.width=64;c.height=40;const g=c.getContext('2d');g.drawImage(im,0,0,64,40);const d=g.getImageData(0,0,64,40).data;let mn=255,mx=0;for(let i=0;i<d.length;i+=4){const v=(d[i]+d[i+1]+d[i+2])/3;mn=Math.min(mn,v);mx=Math.max(mx,v);}return mx-mn;});
ok('풍경이 빈 화면이 아님',blank>30,'밝기 폭 '+blank);
await p.screenshot({path:OUT+'/tour-geo.png'});
const firstMap=await p.locator('#tg-map').elementHandle();
for(let i=0;i<5;i++){
  // 정답 근처를 누르는 대신 지도 가운데를 눌러 본다 (첫 문제는 정답 좌표로)
  if(i===0)await p.evaluate(()=>{const R=Tour.GEO.rounds[0];Tour.GEO.pick(R.c[0]+5,R.c[1]);});
  else{const bx=await p.locator('#tg-map').boundingBox();await p.mouse.click(bx.x+bx.width*0.5,bx.y+bx.height*0.45);}
  await p.waitForTimeout(100);await p.click('#tg-go');await p.waitForTimeout(150);
  if(i===0){ok('정답 근처면 5,000점',await p.evaluate(()=>Tour.GEO.res[0]===5000),await p.evaluate(()=>Tour.GEO.res[0]));await p.screenshot({path:OUT+'/tour-geo-reveal.png'});}
  await p.click('#tg-go');await p.waitForTimeout(500);}
ok('게서 결과, 공유 문구',await p.evaluate(()=>{const s=document.querySelector('.tg-share');return s&&/관악 게서/.test(s.textContent)&&/[🎯🟩🟨🟧🟥]/u.test(s.textContent);}),await p.evaluate(()=>{const s=document.querySelector('.tg-share');return s&&s.textContent;}));
ok('완료한 문제의 지도와 입력 해제',await firstMap.evaluate(c=>!c.isConnected&&!c.width&&!c.height&&!c.onpointermove));
await firstMap.dispose();
ok('게서 결과에서 지도 참조 해제',await p.evaluate(()=>!Tour.GEO.draw&&!Tour.GEO.pick));
await p.screenshot({path:OUT+'/tour-geo-end.png'});
await p.click('#tg-x2');await p.waitForTimeout(150);
ok('게서 종료 후 결과 화면 비우기',await p.evaluate(()=>!document.getElementById('tour-geo').childElementCount));
ok('게서 기록 저장',await p.evaluate(()=>Object.keys(Tour.S.geo.best).length===1));
// 사진 모드 + 미션 (자하연 물가)
// The photo mission checks both distance and framing. Aim from the shore
// and wait until the game camera has actually turned toward the pond.
await p.evaluate(()=>{
  const q=Tour.POS.jaha;
  __g.P.x=q.c[0]+40;__g.P.z=q.c[1]+10;
  __g.camYaw=Math.atan2(40,10);__g.camPitch=.18;
});
await p.waitForFunction(()=>{
  const [x,z]=Tour.POS.jaha.c;
  const point=new THREE.Vector3(x,__g.hAt(x,z)+2,z).project(__g.camera);
  return point.z<1&&Math.abs(point.x)<.65&&Math.abs(point.y)<.75;
});
await p.keyboard.press('o');await p.waitForTimeout(300);
ok('O로 사진 모드',await p.evaluate(()=>document.body.classList.contains('tour-photo')&&getComputedStyle(document.getElementById('hud')).visibility==='hidden'));
await p.screenshot({path:OUT+'/tour-photo.png'});
await p.click('#tp-shot');await p.waitForFunction(()=>!document.getElementById('tp-res')?.hidden&&document.querySelector('#tp-res img')?.src?.length>2000);
ok('찍은 사진 미리보기',await p.evaluate(()=>{const r=document.getElementById('tp-res');return r&&!r.hidden&&r.querySelector('img').src.length>10000;}));
ok('사진 미션 판정 (자하연 물가)',await p.evaluate(()=>!!Tour.S.snap.jaha),await p.evaluate(()=>JSON.stringify(Tour.S.snap)));
await p.screenshot({path:OUT+'/tour-photo-res.png'});
await p.keyboard.press('o');
ok('결과가 떠 있을 때 촬영 화면 유지',await p.evaluate(()=>!document.getElementById('tp-res').hidden&&document.body.classList.contains('tour-photo')));
await p.click('#tp-ok');await p.keyboard.press('o');
await p.locator('#tour-photo').waitFor({state:'hidden'});
ok('계속 찍기 직후 O로 촬영 종료',await p.evaluate(()=>!document.body.classList.contains('tour-photo')&&document.getElementById('tp-res').hidden));
ok('닫은 촬영 결과의 사진과 공유 입력 해제',await p.evaluate(()=>!document.getElementById('tp-res').childElementCount));
await p.waitForFunction(()=>Tour.S.album.length>=1);
ok('사진첩에 담김',await p.evaluate(()=>Tour.S.album.length>=1));
// 구간 기록: 자하연 → 버들골, 최대 12m 간격으로 위치 지정
await p.evaluate(()=>{const q=Tour.POS.jaha;__g.P.x=q.c[0];__g.P.z=q.c[1];});await p.waitForFunction(()=>Tour.SEG.arm?.id==='jaha2budle');
await p.evaluate(async()=>{const a=Tour.POS.jaha.c,b=Tour.POS.budle.c;const d=Math.hypot(b[0]-a[0],b[1]-a[1]);const n=Math.ceil(d/12);for(let i=1;i<=n;i++){__g.P.x=a[0]+(b[0]-a[0])*i/n;__g.P.z=a[1]+(b[1]-a[1])*i/n;await new Promise(r=>requestAnimationFrame(r));}});
await p.waitForFunction(()=>!!Tour.S.seg.jaha2budle);
ok('구간 기록 완주',await p.evaluate(()=>!!Tour.S.seg.jaha2budle),await p.evaluate(()=>JSON.stringify(Tour.S.seg.jaha2budle&&{t:Tour.S.seg.jaha2budle.t,n:Tour.S.seg.jaha2budle.path.length})));
// 같은 구간에 다시 진입해 기록 확인
await p.evaluate(()=>{const q=Tour.POS.jaha;__g.P.x=q.c[0];__g.P.z=q.c[1];});await p.waitForFunction(()=>Tour.SEG.arm?.id==='jaha2budle');
await p.evaluate(async()=>{const a=Tour.POS.jaha.c,b=Tour.POS.budle.c;for(let i=1;i<=6;i++){__g.P.x=a[0]+(b[0]-a[0])*i/30;__g.P.z=a[1]+(b[1]-a[1])*i/30;await new Promise(r=>requestAnimationFrame(r));}});
await p.waitForTimeout(300);
// The best time is displayed on the ghost itself.
ok('두 번째엔 구간 시간이 흐르고 내 기록 이름표가 보임',await p.evaluate(()=>{
  const {run,gm,tag}=Tour.SEG;
  return run?.s.id==='jaha2budle'&&run.t>0&&gm?.visible&&tag?.visible&&tag.parent===gm;
}));
await p.screenshot({path:OUT+'/tour-seg.png'});
await p.evaluate(()=>{__g.P.x+=200;});await p.waitForFunction(()=>!Tour.SEG.run);
ok('순간 이동하면 무효, 고스트도 사라짐',await p.evaluate(()=>!Tour.SEG.run&&!Tour.SEG.gm.visible));
// 깜짝 미션: 바로 띄우고 도착
await dismiss(p);
// Use a new encounter. Its wall-clock deadline also runs while the browser
// encodes screenshots. Record the live prompt and stage arrival in that frame.
const flash=await p.evaluate(async()=>{
  Tour.FL.cur=null;Tour.FL.next=1;
  const until=performance.now()+90000;
  while(performance.now()<until){
    await new Promise(done=>requestAnimationFrame(done));
    const c=Tour.FL.cur,el=document.getElementById('tour-flash');
    if(!c||!el||el.hidden||!el.offsetWidth||!el.textContent.includes(c.name))continue;
    const q=Tour.POS[c.id];
    __g.P.x=q.c[0];__g.P.z=q.c[1];
    return {id:c.id,tp:Tour.S.tp||0,flash:Tour.S.flash||0};
  }
});
ok('깜짝 미션 등장',!!flash,flash?.id);
if(flash){
  await p.waitForFunction(()=>!Tour.FL.cur);
  ok('깜짝 미션 성공 보상',await p.evaluate(b=>Tour.S.flash===b.flash+1&&(Tour.S.tp||0)>b.tp,flash));
  await p.screenshot({path:OUT+'/tour-flash-complete.png'});
}
ok('여행자 등급 포인트',await p.evaluate(()=>Tour.lvBar().lv>=2),await p.evaluate(()=>JSON.stringify(Tour.lvBar())));
// 오늘의 보물: 탐지기 켜고 다가가기
await p.evaluate(()=>{Tour.treasureOn();const t=Tour.TR;__g.P.x=t.x+60;__g.P.z=t.z;});
await p.waitForFunction(()=>document.querySelector('#tour-tr:not([hidden])'));
for(const k of [45,30,18]){
  await p.evaluate(async k=>{
    const t=Tour.TR;__g.P.x=t.x+k;__g.P.z=t.z;
    await new Promise(done=>requestAnimationFrame(done));
  },k);
  await p.waitForTimeout(1500);
}
await p.waitForFunction(()=>document.querySelector('#tour-tr:not([hidden])')?.textContent.includes('뜨거워요'));
ok('보물 탐지기 뜨거워요',await p.evaluate(()=>/뜨거워요/.test(document.getElementById('tour-tr').textContent)),await p.evaluate(()=>document.getElementById('tour-tr').textContent));
await p.screenshot({path:OUT+'/tour-treasure.png'});
await p.evaluate(()=>{const t=Tour.TR;__g.P.x=t.x+2;__g.P.z=t.z;});await p.waitForFunction(()=>Tour.TR.found);
ok('보물 발견',await p.evaluate(()=>Tour.TR.found&&Object.keys(Tour.S.tr||{}).length===1));
// 계절
await p.evaluate(()=>Tour.setSeason('winter'));await p.waitForFunction(()=>document.body.dataset.season==='winter');
ok('겨울: 눈 입자',await p.evaluate(()=>{let n=0;__g.scene.traverse(o=>{if(o.isPoints&&o.visible)n++;});return n>0&&document.body.dataset.season==='winter';}));
await p.screenshot({path:OUT+'/tour-winter.png'});
await p.evaluate(()=>Tour.setSeason('spring'));await p.waitForTimeout(400);await p.screenshot({path:OUT+'/tour-spring.png'});
await p.evaluate(()=>Tour.setSeason('auto'));
// 저장 이어하기
await p.reload({waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Tour&&document.getElementById('loading').hidden,null,{timeout:+process.env.BOOT_TIMEOUT||420000});await p.waitForTimeout(500);
ok('새로고침 뒤에도 스탬프 유지',await p.evaluate(()=>!!Tour.S.stamps.jaha&&!!Tour.S.seg.jaha2budle));
// 하루 미션 진행값
ok('오늘의 관악 진행 기록',await p.evaluate(()=>{const d=Object.values(Tour.S.daily)[0];return d&&Object.keys(d.p).length>=3;}),await p.evaluate(()=>JSON.stringify(Tour.S.daily)));
// 휴대폰
await ctx.close();
const m=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});const mp=await m.newPage();mp.on('pageerror',e=>errs.push('mobile pageerror: '+e.message));
mp.setDefaultTimeout(+process.env.TAP_TIMEOUT||160000);
await mp.goto(URL,{waitUntil:'commit'});await mp.waitForFunction(()=>window.__g&&window.Tour&&document.getElementById('loading').hidden,null,{timeout:+process.env.BOOT_TIMEOUT||420000});await mp.waitForTimeout(1200);
await mp.tap('#roleGrid button[data-role=student]');
await mp.waitForFunction(()=>window.__rpg?.started&&__rpg.role==='student');
await dismiss(mp);
// The mobile action bar exposes the travel notebook through More.
await mp.locator('#hx-bar button#hx-more-btn').tap();
const travel=mp.locator('#hx-more[role="dialog"] .hx-grid button').filter({hasText:'여행'}).first();
await travel.tap();
await mp.locator('#tour-pp:not([hidden])').waitFor();
ok('휴대폰: 더보기에서 여행 열기',await mp.locator('#tour-pp').isVisible());
await mp.locator('#tour-pp [data-tab=stamps]').tap();
await mp.waitForFunction(()=>document.querySelectorAll('#tour-pp .pp-card').length>=20);
ok('휴대폰: 수첩 가로 넘침 없음',await mp.evaluate(()=>{const e=document.querySelector('#tour-pp .pp-box');return e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth+1;}));
await mp.screenshot({path:OUT+'/tour-mobile-pp.png'});
await mp.locator('#tour-pp [data-tab=photo]').tap();
await mp.locator('#pp-photo').waitFor();
ok('휴대폰 사진 미션 거리와 구도',await mp.evaluate(()=>{
  const list=document.querySelector('#tour-pp .pp-ms');
  return list.textContent.includes('80m 안에서 연못을 화면 중앙에')&&list.scrollWidth<=list.clientWidth+1;
}));
await mp.screenshot({path:OUT+'/tour-mobile-missions.png'});
await mp.evaluate(()=>{Tour.close();Tour.geo(false);});
await mp.waitForFunction(()=>document.getElementById('tg-img')?.src?.length>5000);
ok('휴대폰: 게서 화면 맞춤',await mp.evaluate(()=>{const e=document.querySelector('.tg-box');return e&&e.getBoundingClientRect().right<=innerWidth+1&&document.getElementById('tg-map').getBoundingClientRect().height>150;}));
await mp.screenshot({path:OUT+'/tour-mobile-geo.png'});
await mp.locator('#tg-x').tap();
ok('휴대폰에서 중단한 지도와 사진 해제',await mp.evaluate(()=>!Tour.GEO.on&&!Tour.GEO.draw&&!Tour.GEO.pick&&!document.getElementById('tg-map')&&!document.getElementById('tg-img')));
ok('오류 없음',errs.length===0,errs.slice(0,6).join(' | '));
}catch(e){ok('테스트 실행',false,e.stack);}finally{if(b)await b.close();
for(const r of results)console.log(r.join('  '));console.log(`${results.filter(r=>r[0]==='PASS').length}/${results.length} 통과`);if(results.some(r=>r[0]==='FAIL'))process.exitCode=1;}})();
