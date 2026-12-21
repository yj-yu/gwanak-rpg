// 직업(신분) 시스템 스모크 테스트: 정문 검문, 신분 발급, 갈아 끼우기, 새 신분 9종 핵심 행동, 해금, 저장, 불러오기
// 사용: node tests/run.js tests/jobstest.js [출력폴더]   (소프트웨어 GL에서는 부팅이 1~2분 걸린다)
const {chromium}=require('playwright');
const URL=process.argv[2]+'?server=off&title=1&rpg=1',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i)]);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
(async()=>{const b=await chromium.launch({args:ARGS});try{
const ctx=await b.newContext({viewport:{width:1100,height:700}});const p=await ctx.newPage();const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text().slice(0,200));if(m.type()==='warning'&&/RPG/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
p.setDefaultTimeout(150000);await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.RPG&&window.RPG._&&window.RPGJobs&&document.getElementById('loading').hidden,null,{timeout:300000});await p.waitForTimeout(800);
// 1) 새로 시작은 해금된 여섯 신분만 보여 준다.
await p.locator('#gm-title [data-a=new]').click({timeout:180000});
await p.locator('#roleGrid button[data-role=rider]').waitFor({state:'visible',timeout:90000});
const g1=await p.evaluate(()=>({open:document.querySelectorAll('#roleGrid button[data-role]').length,lock:document.querySelectorAll('#roleGrid button[data-lock]').length,q:document.getElementById('cbody').innerText.includes('뭐 하러 관악에 왔나')}));
ok('첫 화면: 정문 검문, 열린 신분 6개만',g1.q&&g1.open===6&&g1.lock===0,g1);
await p.locator('#roleGrid button[data-role=student]').click({timeout:90000});
ok('새내기 한 번에 시작',await p.evaluate(()=>__rpg.started&&__rpg.role==='student'&&!document.getElementById('jsub')));
// 2) 잠긴 신분과 산악회 선택은 시작 후 지갑에서만 보인다.
const wallet=await p.evaluate(()=>{RPGJobs.wallet();return {locked:document.querySelectorAll('#roleGrid button[data-lock]:disabled').length,total:RPGJobs.list().filter(r=>!r.open).length,visitor:!!document.querySelector('#roleGrid [data-lock=visitor]:disabled')};});
ok('지갑: 잠긴 신분이 모두 표시되고 선택 불가',wallet.locked===wallet.total&&wallet.locked>=11&&wallet.visitor,wallet);
await p.evaluate(()=>document.querySelector('#roleGrid button[data-role=hiker]').click());
const g2=await p.evaluate(()=>({subs:document.querySelectorAll('#jsub button').length,t:document.getElementById('cwho').innerText}));
ok('등산객: 신분증 발급 카드와 산악회 3종',g2.subs===3&&/등산 스틱/.test(g2.t),g2);
await p.evaluate(()=>{document.querySelectorAll('#jsub button')[0].click();[...document.querySelectorAll('#cacts button')].find(x=>/갈아 끼운다/.test(x.textContent)).click();});
const r1=await p.evaluate(()=>{const g=__g;g.closeCard();return {role:__rpg.role,slope:g.P.slopeMul,stats:__rpgw.stats};});
ok('등산객: 시작하면 오르막 배율 0.5',r1.role==='hiker'&&r1.slope===0.5&&r1.stats.STA===7,r1);
// 3) 갈아 끼우기: 등산객 → 견학생(잠김) 거부, → 라이더(rpg-jobs.js) → 돌아오기
const sw=await p.evaluate(()=>{__g.closeCard();const lockd=RPGJobs.begin('visitor',{quiet:true});RPG._.xp(300);const lv=__rpg.lv;const okk=RPGJobs.begin('rider',{quiet:true});__g.closeCard();
  return {lockd,okk,role:__rpg.role,lv:__rpg.lv,hikerLv:__rpgid.wallet.hiker&&__rpgid.wallet.hiker.lv,wasLv:lv,spd:__g.P.spdMul,stats:__rpgw.stats.STA};});
ok('지갑: 잠긴 신분은 거부, 라이더는 Lv 1부터(속도 2.2배), 등산객 레벨은 지갑에 보관',sw.lockd===false&&sw.okk===true&&sw.role==='rider'&&sw.lv===1&&sw.hikerLv===sw.wasLv&&sw.wasLv>1&&sw.spd===2.2&&sw.stats===6,sw);
const sw2=await p.evaluate(()=>{RPGJobs.begin('hiker',{quiet:true});__g.closeCard();return {role:__rpg.role,lv:__rpg.lv,spd:__g.P.spdMul};});
ok('지갑: 돌아오면 레벨 그대로, 속도 원래대로',sw2.role==='hiker'&&sw2.lv===sw.wasLv&&sw2.spd===1,sw2);
// 4) 새 신분 핵심 행동 (URL ?jobs=all 없이 테스트용으로 직접 해금)
const all=await p.evaluate(async()=>{const g=__g,J=RPGX._ids,S=__rpgid;for(const c of J.CAT)S.unlocked.add(c.id);const out={};const close=()=>{g.P.inside&&g.exitBuilding();document.getElementById('card').hidden=true;};
  const click=re=>{const b=[...document.querySelectorAll('#cacts button')].find(x=>re.test(x.textContent));if(b){b.click();return true;}return false;};
  const goto=c=>{g.P.x=c[0]+2;g.P.z=c[1]+2;};const door=b=>g.NODES[b.door]||b.c;const wait=async()=>{await new Promise(r=>setTimeout(r,2700));RPG._.R.queue.length=0;g.P.inside&&g.exitBuilding();document.getElementById('card').hidden=true;};
  // 조리원
  RPGJobs.begin('cook',{quiet:true});close();g.t=Math.floor(g.t/1440+1)*1440+12*60;g.simStep(0.5,true);g.enterBuilding(g.SU);out.cookBtn=click(/배식 시작/);for(let i=0;i<6;i++){const bs=[...document.querySelectorAll('#cacts button')];bs[0]&&bs[0].click();}out.cookEnd=document.getElementById('cwho').innerText;out.served=S.s.cook.served>=0&&!!S.s.cook.shift;close();
  // 교환학생
  RPGJobs.begin('exchange',{quiet:true});close();out.exTT=g.P.tt.length;const n=g.npcs.find(n=>/fresh|senior/.test(n.arch));n.vis=true;n.x=g.P.x+2;n.z=g.P.z+2;g.openTalk(n);out.exG=/▒/.test(document.getElementById('cbody').innerText);out.exBtn=click(/언어교환/);out.kor=S.s.exchange.kor;close();
  // 고시생
  RPGJobs.begin('gosi',{quiet:true});close();g.enterBuilding(g.LIB);out.gosiBtn=click(/순공 2시간/);out.prog=S.s.gosi.prog;out.streak=S.s.gosi.streak;close();
  // 동문
  RPGJobs.begin('alum',{quiet:true});close();await wait();J.JOB.alum.tick();out.alumCard=document.getElementById('cwho').innerText;click(/조용히 추억한다/);click(/계속/);out.memo=S.s.alum.memo.length;close();
  // 견학생
  RPGJobs.begin('visitor',{quiet:true});close();await wait();J.JOB.visitor.tick();out.photos=S.s.visitor.photos.length;out.giun=S.s.visitor.giun;
  // 동네 주민
  RPGJobs.begin('resident',{quiet:true});close();g.t=Math.floor(g.t/1440+1)*1440+8*60;g.simStep(0.5,true);await wait();J.JOB.resident.tick();out.resOn=S.s.resident.on;out.dog=S.s.resident.dog;const ja=g.JAHA.p;goto([ja.reduce((s,q)=>s+q[0],0)/ja.length,ja.reduce((s,q)=>s+q[1],0)/ja.length]);J.JOB.resident.tick();out.resIdx=S.s.resident.idx;close();
  // 풍수사
  RPGJobs.begin('pungsu',{quiet:true});close();await wait();J.JOB.pungsu.tick();out.vein=S.s.pungsu.veins.length;out.seal=S.s.pungsu.seal;close();
  // 기존 해금 신분
  RPGJobs.begin('driver',{quiet:true});close();out.driver=__rpg.role;RPGJobs.begin('guard',{quiet:true});close();out.guard=__rpg.role;RPGJobs.begin('duck',{quiet:true});close();out.duck=__rpg.role;RPGJobs.begin('cat',{quiet:true});close();out.cat=__rpg.role;out.catStats=__rpgw.stats.LUK;
  RPG._.renderUI();out.goals=document.querySelectorAll('#rpgGoals li').length;return out;});
ok('조리원: 점심 배식 6명',all.cookBtn&&/배식 끝/.test(all.cookEnd)&&all.served,{b:all.cookBtn,e:all.cookEnd});
ok('교환학생: 시간표, 말이 ▒로 깨짐, 언어교환',all.exTT>0&&all.exG&&all.exBtn&&all.kor>10,{tt:all.exTT,g:all.exG,b:all.exBtn,k:all.kor});
ok('고시생: 도서관 순공으로 진도, 집념',all.gosiBtn&&all.prog>0&&all.streak===1,{p:all.prog,s:all.streak});
ok('동문: 정문에서 "나 때는" 카드',/나 때는/.test(all.alumCard)&&all.memo===1,{c:all.alumCard,m:all.memo});
ok('견학생: 정문 인증샷과 합격 기운',all.photos===1&&all.giun===12,{p:all.photos,g:all.giun});
ok('동네 주민: 강아지 이름, 산책 진행',all.resOn===true&&!!all.dog&&all.resIdx===1,{on:all.resOn,d:all.dog,i:all.resIdx});
ok('풍수사: 지맥 읽기, 봉인 게이지',all.vein===1&&all.seal>0,{v:all.vein,s:all.seal});
ok('셔틀 기사, 지킴이, 오리, 고양이도 지갑으로 전환, 기본 능력치 있음',all.driver==='driver'&&all.guard==='guard'&&all.duck==='duck'&&all.cat==='cat'&&all.catStats===6&&all.goals>0,{d:all.driver,c:all.cat,l:all.catStats});
// 5) 해금 판정, 봉인의 고리
const un=await p.evaluate(()=>{const S=__rpgid,J=RPGX._ids;S.unlocked=new Set(['student','grad','prof','staff','hiker','rider']);S.meta.rides=5;S.meta.study=200;J.checkUnlocks();const a=S.unlocked.has('driver')&&S.unlocked.has('gosi')&&!S.unlocked.has('cook');
  RPGJobs.begin('hiker',{quiet:true});const m0=RPGX.xpMul();return {a,rings:J.ringCount(),m0,list:RPGJobs.list().filter(x=>x.open).length};});
ok('해금: 셔틀 5번 → 기사, 공부 180분 → 고시생. 고리마다 경험치 +3%',un.a&&un.rings>=1&&un.m0>1,un);
// 6) 저장, 불러오기에 지갑이 들어간다
const sv=await p.evaluate(()=>{const g=__g;RPGJobs.begin('gosi',{quiet:true});g.closeCard();const o=RPGSave.collect();const has=!!(o.progress.jobs&&o.progress.jobs.wallet.hiker&&o.progress.jobs.s.gosi);const n=__rpgid.s.gosi.prog;RPGSave.save('1',true);
  __rpgid.wallet={};__rpgid.s={};__rpgid.rings=[];const okk=RPGSave.load('1');g.closeCard();return {has,okk,role:__rpg.role,n:__rpgid.s.gosi&&__rpgid.s.gosi.prog,n0:n,w:Object.keys(__rpgid.wallet).length,pres:RPGSave.presence().sched.length,v:RPGSave.validate(o)};});
ok('저장: 지갑, 신분별 진행이 세이브에 들어가고 불러오면 복원',sv.has&&sv.okk&&sv.role==='gosi'&&sv.n===sv.n0&&sv.n0>0&&sv.w>=8&&sv.pres>0&&sv.v===null,sv);
// 7) 지갑 화면, 같은 사건 다른 풀이, 하루 정산
const ui=await p.evaluate(()=>{const g=__g;document.getElementById('jobBtn').click();const ids=[...document.querySelectorAll('#roleGrid button')].map(b=>b.dataset.role||b.dataset.lock).sort();
  const catalog=RPGJobs.list().map(r=>r.id).sort();
  const w={t:document.getElementById('cwho').innerText,n:ids.length,match:ids.length===catalog.length&&ids.every((id,i)=>id===catalog[i])&&new Set(ids).size===ids.length,rings:!!document.querySelector('.jrings')};g.closeCard();
  const ev=RPG._.EVENTS.find(e=>e.id==='x_lawn');const a=ev.ch.length;RPGJobs.begin('hiker',{quiet:true});g.closeCard();const hk=ev.ch[0][0];RPG._.runEvent(ev);const shown=document.getElementById('cacts').innerText;g.closeCard();return {w,a,hk,shown,slope:g.P.slopeMul};});
ok('지갑 화면: 모든 신분이 한 장씩 표시되고 봉인의 고리가 보임',/신분증 지갑/.test(ui.w.t)&&ui.w.n>=37&&ui.w.match&&ui.w.rings,ui.w);
ok('같은 사건 다른 풀이: 등산객의 잔디광장',/등산로/.test(ui.hk)&&/등산로/.test(ui.shown)&&ui.slope===0.5,ui);
await p.evaluate(()=>{const g=__g;RPGJobs.begin('gosi',{quiet:true});g.closeCard();g.t=(Math.floor(g.t/1440)+1)*1440+8*60;g.simStep(1,true);});
const summary=await p.evaluate(async()=>{
  // Unlock and level-up cards can precede the daily summary.
  const first=performance.now(),seen=[],card=document.getElementById('card');
  while(performance.now()-first<120000){
    await new Promise(requestAnimationFrame);
    if(card.hidden)continue;
    const title=document.getElementById('cwho').innerText;
    if(/하루 정산|결산/.test(title))return {title,seen};
    seen.push(title.slice(0,48));
    const perk=card.querySelector('#perkGrid button');
    if(perk)perk.click();else __g.closeCard();
    if(seen.length>40)break;
  }
  return {title:'',seen,pending:__rpg.queue.length};
});
ok('새 신분도 하루 정산 카드가 뜬다',/하루 정산|결산/.test(summary.title),summary);
await p.screenshot({path:OUT+'/jobs_wallet.png'});
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('테스트 진행 중 예외',false,String(e&&e.stack||e).slice(0,600));}
finally{await b.close();const pass=results.filter(r=>r[0]==='PASS').length;console.log(`${pass}/${results.length} 통과`);if(pass!==results.length)process.exitCode=1;}})();
