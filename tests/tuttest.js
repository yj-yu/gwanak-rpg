// UI 정리 + 튜토리얼 스모크: HUD 새 요소(행동 줄, 미니맵 패널, 이동 묶음, 알림 센터, 도움말), 튜토리얼 첫 두 단계(걷기, 달리기), 전후 스크린샷
// 실행: node tests/run.js tests/tuttest.js /tmp/tut   (주소에 ?server=off&tut=1 — 자동 테스트에서도 튜토리얼을 켠다)
const {chromium}=require('playwright');const URL=process.argv[2].replace(/\?.*$/,'')+'?server=off&tut=1';const OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,d)=>results.push([c?'PASS':'FAIL',n,d||'']);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errs=[];
const boot=async(p)=>{await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&__g.P&&window.Tutorial&&window.HUD,null,{timeout:240000});await p.waitForTimeout(2500);await p.waitForFunction(()=>{const l=document.getElementById('loading');return !l||l.hidden||getComputedStyle(l).display==='none'||+getComputedStyle(l).opacity===0},null,{timeout:90000}).catch(()=>{});
  await p.evaluate(()=>{try{GameMenu.hideTitle();}catch(_){}try{RPG._.start&&RPG._.start('student');}catch(_){}document.getElementById('card').hidden=true;__g.setSpeed&&__g.setSpeed(1);});await p.waitForTimeout(2000);
  await p.evaluate(()=>{document.getElementById('card').hidden=true;});};
// 데스크톱
{const ctx=await b.newContext({viewport:{width:1280,height:720}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push('desk: '+e.message));
await boot(p);await p.waitForFunction(()=>Tutorial.state().st==='on',null,{timeout:20000}).catch(()=>{});
const h=await p.evaluate(()=>({bar:!!document.getElementById('hx-bar'),mini:!!document.querySelector('#pn-mini #mini'),move:document.querySelectorAll('#hx-move .hx-r').length,bell:!!document.querySelector('#pn-mini .nt-bell'),panels:Panels.list().map(x=>x.id),tut:Tutorial.state(),sug:!!document.getElementById('hx-sug'),miniB:Math.round(document.getElementById('pn-mini').getBoundingClientRect().bottom),trT:Math.round((document.getElementById('qn-tracker')||{getBoundingClientRect:()=>({top:-1})}).getBoundingClientRect().top)}));
ok('건의함 💡 떠 있는 버튼',h.sug);ok('추적기가 미니맵 아래',h.trT>=h.miniB,h.trT+' >= '+h.miniB);
ok('행동 줄, 미니맵 패널, 이동 묶음, 종',h.bar&&h.mini&&h.move===4&&h.bell,JSON.stringify(h));ok('튜토리얼 켜짐(첫 단계 걷기)',h.tut.st==='on'&&h.tut.step==='move',JSON.stringify(h.tut));
await p.evaluate(()=>{document.getElementById('card').hidden=true;});await p.screenshot({path:OUT+'/after_desk.png'});
// 1단계: W로 걷기
await p.keyboard.down('w');await p.waitForTimeout(10000);await p.keyboard.up('w');await p.waitForTimeout(600);
let s=await p.evaluate(()=>Tutorial.state());ok('1단계 걷기 완료 → 달리기',s.done.includes('move')&&s.step==='run',JSON.stringify(s));
// 2단계: Shift+W로 달리기
await p.keyboard.down('Shift');await p.keyboard.down('w');await p.waitForTimeout(9000);await p.keyboard.up('w');await p.keyboard.up('Shift');await p.waitForTimeout(600);
s=await p.evaluate(()=>Tutorial.state());ok('2단계 달리기 완료',s.done.includes('run'),JSON.stringify(s));
await p.screenshot({path:OUT+'/after_desk_tut.png'});
// 알림: 같은 글 묶기, 센터
const n=await p.evaluate(()=>{Notify.dnd(false);document.body.classList.remove('tut-on');for(let i=0;i<3;i++)Notify.push({type:'reward',title:'+5 XP 테스트'});__g.toast('퀘스트: 테스트 부탁');return new Promise(r=>setTimeout(()=>r({stack:document.querySelectorAll('#nt-stack .nt-t').length,grp:(document.querySelector('#nt-stack .nt-t .n:not([hidden])')||{}).textContent||'',unread:Notify.unread}),300));});
ok('알림 묶기(×3), 토스트 3개 이하, 안 읽음',n.stack<=3&&n.grp==='×3'&&n.unread>=2,JSON.stringify(n));
await p.evaluate(()=>Notify.open());await p.waitForTimeout(300);ok('알림 센터 열림',await p.evaluate(()=>Notify.isOpen));await p.keyboard.press('Escape');await p.waitForTimeout(200);ok('Esc로 닫힘',await p.evaluate(()=>!Notify.isOpen));
await p.keyboard.press('F1');await p.waitForTimeout(400);ok('F1 도움말',await p.evaluate(()=>{const h=document.getElementById('hx-help');return h?.role==='dialog'&&!h.hidden&&h.getBoundingClientRect().height>0;}));await p.screenshot({path:OUT+'/after_desk_help.png'});await p.keyboard.press('Escape');
await p.evaluate(()=>HUD.more());await p.waitForTimeout(300);ok('더보기 버튼 수',await p.evaluate(()=>document.querySelectorAll('#hx-more .hx-grid button').length>8));await p.screenshot({path:OUT+'/after_desk_more.png'});
await ctx.close();}
// 휴대폰
{const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push('phone: '+e.message));
await boot(p);await p.evaluate(()=>{__g.enableTouch&&__g.enableTouch();document.getElementById('card').hidden=true;});await p.waitForTimeout(1500);
const m=await p.evaluate(()=>{const r=id=>{const e=document.getElementById(id);if(!e)return null;const q=e.getBoundingClientRect();return [Math.round(q.left),Math.round(q.top),Math.round(q.width),Math.round(q.height)];};return {main:r('hx-main'),bar:r('hx-bar'),mini:r('pn-mini'),joy:r('joy'),scoot:r('hx-scoot')};});
ok('휴대폰 큰 행동 버튼, 아래 줄, 미니맵',m.main&&m.main[2]>=70&&m.bar&&m.bar[3]>=44&&m.mini,JSON.stringify(m));
await p.screenshot({path:OUT+'/after_phone.png'});
await p.tap('#hx-more-btn');await p.waitForTimeout(400);
await p.tap('#hx-more [data-cat="settings"]');
ok('휴대폰 더보기 화면 크기와 학기 수첩',await p.evaluate(()=>{
  const m=document.getElementById('hx-more'),s=m?.querySelector('.hx-scale');
  return m?.role==='dialog'&&s?.getBoundingClientRect().height>0&&s.querySelectorAll('[data-sz]').length===3&&s.querySelectorAll('.hx-row button').length===2;
}));
await p.screenshot({path:OUT+'/after_phone_more.png'});
await ctx.close();}
ok('페이지 오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
for(const x of results)console.log(x.join('  '));await b.close();})();
